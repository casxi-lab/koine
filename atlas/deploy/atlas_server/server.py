"""atlas's listeners: the pages (8080), the bundle upload (8081) and, when the server has a hooks secret, GitHub's
deliveries (8082).

Pages: the built site with history-routing fallback to index.html, and the current bundle under
/data/. Every request except GET /api/health must carry the authentik outpost's user header
(X-authentik-username); the network policy lets only the authentik server reach this port, so
the header is what the outpost adds after a login. Data files are served gzip-compressed when
the client accepts it and revalidated by ETag; hashed assets are cached as immutable.

Upload: PUT /api/bundle, with a bearer token compared in constant time. The body is a gzip
tar of the bundle (bundle.py) or, with X-Atlas-Base and X-Atlas-Seq, of what is not the same in it
as in the current one (store.py `receive_part`); an empty body only asks for the server's state, one
with X-Atlas-Activate: <id> makes a kept bundle current again, and one with X-Atlas-Compare: <the
manifest's SHA-256> has the current bundle's files read again from the volume. Every answer to a valid
token names the server's build commit and schema, the current bundle and the kept ones.

Ledger (ledger.py, when the server runs with one, in PostgreSQL): on the upload port POST
/api/ledger/events, POST /api/ledger/lease and GET /api/ledger/wait with the ledger token, which must
differ from the upload token; neither token opens the other's paths. On the pages port GET
/api/ledger/state, the read-only projection, behind the same login as every page. The PostgreSQL driver
is loaded only for a ledger: this module and the pusher use the standard library alone.

Live (live.py): on the pages port GET /api/live, behind the login, which an open page asks again and again;
it is held until the ledger has a new event or a topic changed (the topic `status` is GET /api/status; `github`
and `mac` are signals.py's, `sessions` is sessions.py's, `commands` commands.py's). Read-only, with or without a ledger.

Sessions (sessions.py): on the upload port PUT /api/sessions, with the upload token, what the Mac's collector says of
the sessions there. Kept in memory only.

Usage (usage.py): on the upload port PUT /api/usage/report, with the upload token, what each task's and project's sessions
there have used; on the pages port GET /api/usage, the last such report. It is kept on the volume.

Commands (commands.py, when the server has their token): the owner's signed commands on their way to the Mac. On the pages
port GET and POST /api/commands, on the upload port POST /api/commands/next with that token, which opens nothing else but:

Notifications (push.py, with the commands): the owner's phones that are told of a question. On the pages port GET and POST
/api/push, on the upload port POST /api/push/next.

Inbound (inbound.py): what GitHub says of pull requests, checks, reviews and the head of main, in the run table
on the volume. The hooks port takes POST /github, checked by its signature alone, and nothing else; on the upload
port are POST /api/inbound/rows (the ledger token) and GET /api/inbound/wait (either token). No path of one port
is on another, but for GET /api/health.
"""

import base64
import gzip
import hashlib
import hmac
import json
import os
import re
import shutil
import signal
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from . import commands as commands_mod
from . import inbound as inbound_mod
from . import ledger as ledger_mod
from . import live, signals
from . import push as push_mod
from . import sessions as sessions_mod
from . import usage as usage_mod
from .bundle import CHUNK, MANIFEST, SHA256, Refused, is_data_path
from .store import Store

AUTH_HEADER = "X-authentik-username"
MIN_TOKEN = 32
COMMIT = re.compile(r"[0-9a-f]{40}")
SEQ = re.compile(r"[0-9]{1,15}")
TYPES = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8", ".map": "application/json; charset=utf-8",
    ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".webp": "image/webp",
    ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8",
    ".webmanifest": "application/manifest+json",
}
COMPRESSIBLE = {".html", ".js", ".mjs", ".css", ".json", ".map", ".svg", ".ttf", ".txt", ".webmanifest"}
INLINE_SCRIPT = re.compile(r"<script\b(?![^>]*\bsrc\s*=)[^>]*>(.*?)</script\s*>", re.S | re.I)
DATA_PREFIX = "/data/"
MAX_REPORT = 4096
ASSETS_PREFIX = "/assets/"
LEDGER_POST = ("/api/ledger/events", "/api/ledger/lease")
LEDGER_WAIT = "/api/ledger/wait"
LEDGER_STATE = "/api/ledger/state"
WAIT_DEFAULT, WAIT_MAX = 25, 60
LEASE_BODY = 1024


def log_line(message):
    print(f"{time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())} {message}", file=sys.stderr, flush=True)


def page_csp(index_html):
    """Same-origin policy; the inline scripts of index.html are allowed by their hashes."""
    hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
                      for s in INLINE_SCRIPT.findall(index_html))
    return "; ".join([
        "default-src 'self'",
        f"script-src 'self' {hashes}".rstrip(),
        # React, Radix and the drawer insert style elements and attributes at run time.
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ])


class SiteFile:
    def __init__(self, body, ctype, immutable):
        self.body = body
        self.ctype = ctype
        self.immutable = immutable
        self.etag = 'W/"' + hashlib.sha256(body).hexdigest()[:32] + '"'
        self.gz = None


class Site:
    """The built site (dist/), read once into memory. A data/ directory in it is never served."""

    def __init__(self, root):
        self.root = Path(root)
        if not (self.root / "index.html").is_file():
            raise SystemExit(f"{self.root} has no index.html: build the site first (npx vite build)")
        self.files = {}
        for p in sorted(self.root.rglob("*")):
            rel = p.relative_to(self.root)
            if not p.is_file() or rel.parts[0] == "data" or any(part.startswith(".") for part in rel.parts):
                continue
            url = "/" + rel.as_posix()
            f = SiteFile(p.read_bytes(), TYPES.get(p.suffix.lower(), "application/octet-stream"),
                         url.startswith(ASSETS_PREFIX))
            if p.suffix.lower() in COMPRESSIBLE and len(f.body) > 1024:
                gz = gzip.compress(f.body, 9, mtime=0)
                if len(gz) < len(f.body):
                    f.gz = gz
            self.files[url] = f
        self.index = self.files["/index.html"]
        self.csp = page_csp(self.index.body.decode("utf-8"))
        login = self.files.get("/login.html")
        self.login_csp = page_csp(login.body.decode("utf-8")) if login else None


def accepts_gzip(header):
    for part in (header or "").split(","):
        token, _, params = part.partition(";")
        if token.strip().lower() in ("gzip", "*"):
            q = params.strip().lower()
            return not re.fullmatch(r"q\s*=\s*0(\.0*)?", q)
    return False


def etag_matches(header, etag):
    if not header:
        return False
    if header.strip() == "*":
        return True
    bare = etag.removeprefix("W/")
    return any(t.strip().removeprefix("W/") == bare for t in header.split(","))


class _Base(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "atlas"
    sys_version = ""

    def log_message(self, *args):
        pass

    def extra_headers(self):
        return {}

    def send_response(self, code, message=None):
        self._connection_sent = False
        super().send_response(code, message)

    def send_header(self, keyword, value):
        if keyword.lower() == "connection":
            self._connection_sent = True
        super().send_header(keyword, value)

    def end_headers(self):
        if self.close_connection and not getattr(self, "_connection_sent", False):
            self.send_header("Connection", "close")
        super().end_headers()

    def ignore_body(self):
        """A request whose body is not read must not share its connection with the next one."""
        if self.headers.get("Transfer-Encoding") or self.headers.get("Content-Length", "0").strip() not in ("", "0"):
            self.close_connection = True

    def send(self, code, body=b"", ctype="application/json; charset=utf-8", headers=None, close=False):
        if isinstance(body, str):
            body = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        for k, v in {**self.extra_headers(), **(headers or {})}.items():
            self.send_header(k, v)
        if close:
            self.close_connection = True
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def json(self, code, value, headers=None, close=False):
        self.send(code, json.dumps(value, ensure_ascii=False).encode(), headers={"Cache-Control": "no-store",
                                                                                 **(headers or {})}, close=close)


# Safari fetches the touch icon without the outpost's cookie, so the outpost lets exactly these
# paths through without login (skip_path_regex in homelab); they only ever serve the icon image.
TOUCH_ICONS = ("/apple-touch-icon.png", "/apple-touch-icon-precomposed.png")
# Also outside the login: the web app manifest (fetched without credentials), the login page, which a
# home-screen web app opens to instead of a blank page, and the program that shows a notification, which
# a browser fetches again when the login is over as well. None carries any data.
OPEN_FILES = {"/login": "/login.html", "/manifest.webmanifest": "/manifest.webmanifest", "/push-worker.js": "/push-worker.js"}


def ledger_failure(e, log):
    """The status, answer and headers of a ledger call that raised: a refusal keeps its status (503 with
    Retry-After while the store is not connected); a store error is 503 with Retry-After (507 when the
    disk is full); anything else is a bug, 500. The log names the class only."""
    if isinstance(e, (Refused, ledger_mod.Refused)):
        log(f"ledger refused {e.status} {e}")
        after = getattr(e, "retry_after", None)
        return e.status, {"error": str(e)}, ({"Retry-After": str(after)} if after else {})
    kind = ledger_mod.store_error(e)
    if kind is not None:
        log(f"ledger store error {type(e).__name__}")
        if kind == "full":
            return 507, {"error": "the ledger store failed: the disk is full"}, {}
        return 503, {"error": "the ledger store failed"}, {"Retry-After": str(ledger_mod.RETRY_AFTER)}
    log(f"ledger error {type(e).__name__}")
    return 500, {"error": "internal error"}, {}


def site_status(store):
    """The pusher's last report and the bundle being served, for the site's banner: the answer of GET /api/status
    and the value of the topic `status`."""
    cur = store.current()
    return {"pusher": store.pusher_status(), "current": cur.summary() if cur else None}


def make_pages_handler(site, store, auth_header=AUTH_HEADER, ledger=None, log=log_line, hub=None, commands=None, usage=None, push=None):
    common = {"Content-Security-Policy": site.csp, "Referrer-Policy": "no-referrer",
              "X-Content-Type-Options": "nosniff"}

    class Pages(_Base):
        timeout = 60

        def handle(self):
            try:
                super().handle()
            except (BrokenPipeError, ConnectionResetError):
                pass  # the browser left, as a page does that is closed while it waits: nothing to report

        def extra_headers(self):
            return common

        def json(self, code, value, headers=None, close=False):
            super().json(code, value, {"Cache-Control": "private, no-store", **(headers or {})}, close)

        def do_HEAD(self):
            self.do_GET()

        def do_GET(self):
            self.ignore_body()
            path, query = urlsplit(self.path)[2:4]
            if path == "/api/health":
                return self.json(200, {"ok": True})
            if path in TOUCH_ICONS and TOUCH_ICONS[0] in site.files:
                return self.site_file(site.files[TOUCH_ICONS[0]])
            if path in OPEN_FILES and OPEN_FILES[path] in site.files:
                # The login page carries its own inline script, allowed by its own hash.
                csp = {"Content-Security-Policy": site.login_csp} if path == "/login" else None
                return self.site_file(site.files[OPEN_FILES[path]], csp)
            if not self.headers.get(auth_header):
                return self.json(401, {"error": "login required"})
            path = unquote(path)
            if "\x00" in path or not path.startswith("/"):
                return self.json(400, {"error": "bad path"})
            if path.startswith(DATA_PREFIX):
                return self.data(path[len(DATA_PREFIX):], parse_qs(query, keep_blank_values=True))
            if path == "/api/status":
                return self.json(200, site_status(store))
            if path == live.PATH and hub is not None:
                return self.live_answer() if self.command == "GET" else self.refuse()
            if path == commands_mod.PATH and commands is not None:
                return commands.pages.answer(self)
            if path == push_mod.PATH and push is not None:
                return push.pages.answer(self)
            if path == usage_mod.PAGE and usage is not None:
                return self.usage_report()
            if path == LEDGER_STATE and ledger is not None:
                try:
                    return self.json(200, ledger.state())
                except Exception as e:  # a broken ledger (503) or a bug (500): answer in JSON, never drop
                    code, value, headers = ledger_failure(e, log)
                    return self.json(code, value, headers, close=True)
            if path.startswith("/api/"):
                return self.json(404, {"error": "not found"})
            f = site.files.get(path)
            if f is None:
                if path.startswith(ASSETS_PREFIX) or path in ("/favicon.ico", "/robots.txt"):
                    return self.json(404, {"error": "not found"})
                f = site.index  # history routing: the site resolves the route itself
            return self.site_file(f)

        def do_POST(self):
            path = urlsplit(self.path).path
            for one, its in ((commands, commands_mod.PATH), (push, push_mod.PATH)):
                if one is not None and self.headers.get(auth_header) and path == its:
                    return one.pages.answer(self)
            self.refuse()

        def refuse(self):
            # The body (if any) is not read, so the connection cannot be reused.
            if not self.headers.get(auth_header):
                return self.json(401, {"error": "login required"}, close=True)
            path = unquote(self.path.partition("?")[0])
            allow = ("GET" if hub is not None and path == live.PATH
                     else "GET, HEAD, POST" if commands is not None and path == commands_mod.PATH or push is not None and path == push_mod.PATH
                     else "GET, HEAD")
            self.json(405, {"error": "method not allowed"}, {"Allow": allow}, close=True)

        do_PUT = do_DELETE = do_PATCH = do_OPTIONS = refuse

        def live_answer(self):
            try:
                asked = live.parse(urlsplit(self.path).query)
            except Refused as e:
                return self.json(e.status, {"error": str(e)})
            try:
                body, gz = hub.answer(*asked, accepts_gzip(self.headers.get("Accept-Encoding")))
            except Exception as e:
                if isinstance(e, live.Unread):  # the hub logged it once; every open page asks again meanwhile
                    code, value, headers = ledger_failure(e.why, lambda line: None)
                else:
                    code, value, headers = ledger_failure(e, log)
                if code == 503:
                    # Why is for the log: what a broken ledger says of itself may quote the store's error.
                    value = {"error": "not available now, ask again"}
                    headers = {"Retry-After": str(ledger_mod.RETRY_AFTER), **headers}
                return self.json(code, value, headers, close=True)
            headers = {"Cache-Control": "private, no-store", "Vary": "Accept-Encoding",
                       **({"Content-Encoding": "gzip"} if gz else {})}
            self.send(200, body, headers=headers, close=hub.closed)

        def usage_report(self):
            held = usage.held
            if held is None:
                return self.json(404, {"error": "no usage report yet"})
            headers = {"ETag": held.etag, "Vary": "Accept-Encoding", "Cache-Control": "private, no-cache"}
            if self.revalidate(held.etag, headers):
                return
            if accepts_gzip(self.headers.get("Accept-Encoding")):
                return self.send(200, held.packed, headers={**headers, "Content-Encoding": "gzip"})
            self.send(200, gzip.decompress(held.packed), headers=headers)

        def revalidate(self, etag, headers):
            if etag_matches(self.headers.get("If-None-Match"), etag):
                self.send_response(304)
                for k, v in {**common, **headers}.items():
                    self.send_header(k, v)
                self.end_headers()
                return True
            return False

        def site_file(self, f, extra=None):
            headers = {"ETag": f.etag, "Vary": "Accept-Encoding",
                       "Cache-Control": "private, max-age=31536000, immutable" if f.immutable else "private, no-cache",
                       **(extra or {})}
            if self.revalidate(f.etag, headers):
                return
            body = f.body
            if f.gz is not None and accepts_gzip(self.headers.get("Accept-Encoding")):
                body, headers["Content-Encoding"] = f.gz, "gzip"
            self.send(200, body, f.ctype, headers)

        def data(self, name, query):
            """A file of the current bundle; with `v`, its SHA-256, that one of whichever bundle has it, or a 404; with `from`,
            the SHA-256 of what the page holds, the patch an upload brought for it (patch.py), or a 404."""
            if name != MANIFEST and not is_data_path(name):
                return self.json(404, {"error": "no such data file"})
            if "from" in query:
                step = store.steps.get(name, query["from"][0])
                if step is None or not accepts_gzip(self.headers.get("Accept-Encoding")):
                    return self.json(404, {"error": "no patch from there"})
                return self.send(200, step, "application/octet-stream", {"Content-Encoding": "gzip", "Vary": "Accept-Encoding",
                                                                         "Cache-Control": "private, no-store"})
            if "v" in query:
                if not any(self.stored(b, name, True) for b in store.kept() if b.sha(name) == query["v"][0]):
                    self.json(404, {"error": "no kept bundle has this file"})
                return
            bundle = store.current()
            if bundle is None or bundle.sha(name) is None:
                return self.json(404, {"error": "no such data file" if bundle else "no data bundle yet"})
            if not self.stored(bundle, name, False):
                self.json(503, {"error": "the data changed; reload"}, {"Retry-After": "1"})

        def stored(self, bundle, name, named):
            """Answer with a file of the bundle; False when it is gone, as after a switch that came between. `named`: the
            request names the content, so the answer never changes."""
            etag = f'W/"{bundle.sha(name)}"'
            headers = {"ETag": etag, "Vary": "Accept-Encoding",
                       "Cache-Control": "private, max-age=31536000, immutable" if named else "private, no-cache"}
            # A browser may hold what the volume had before the file was mended: it gets the file once more.
            if bundle.sha(name) not in store.mended and self.revalidate(etag, headers):
                return True
            gz = name in bundle.gzipped and accepts_gzip(self.headers.get("Accept-Encoding"))
            try:
                f = open(bundle.path / (name + ".gz" if gz else name), "rb")
            except FileNotFoundError:
                return False
            with f:
                size = os.fstat(f.fileno()).st_size
                if gz:
                    headers["Content-Encoding"] = "gzip"
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(size))
                for k, v in {**common, **headers}.items():
                    self.send_header(k, v)
                self.end_headers()
                if self.command != "HEAD":
                    shutil.copyfileobj(f, self.wfile, CHUNK)
            return True

    return Pages


def make_upload_handler(store, token, commit, log=log_line, ledger=None, ledger_token=None, inbound=None,
                        contact=lambda: None, sessions=None, commands=None, usage=None, push=None):
    """`contact`: called for each request with a valid token but a report of the sessions or of the usage and those of the
    verifier, as soon as the token is found valid."""
    expected = f"Bearer {token}".encode()
    ledger_expected = f"Bearer {ledger_token}".encode() if ledger is not None else None
    ledger_paths = (*LEDGER_POST, LEDGER_WAIT) if ledger is not None else ()
    inbound_paths = () if inbound is None else inbound_mod.UploadPaths(
        inbound, token, ledger_token if ledger is not None else None, contact)
    # The two of the Mac's collector.
    reports = {**({sessions_mod.PATH: sessions_mod.UploadPath(sessions, token, log)} if sessions is not None else {}),
               **({usage_mod.PATH: usage_mod.UploadPath(usage, token, log)} if usage is not None else {})}

    class Upload(_Base):
        timeout = 120

        def handle(self):
            try:
                super().handle()
            except (BrokenPipeError, ConnectionResetError):
                pass  # the agent left, as one does that stops while it waits for events: nothing to report

        def answer(self, code, value, close=False):
            self.json(code, {"commit": commit, "schema": store.schema, **value, **store.info()}, close=close)

        def do_GET(self):
            self.ignore_body()
            path = urlsplit(self.path).path
            if path == "/api/health":
                return self.json(200, {"ok": True})
            if path == LEDGER_WAIT and ledger is not None:
                return self.ledger_call(self.ledger_wait)
            if path in inbound_paths:
                return inbound_paths.answer(self, path)
            self.refuse()

        def do_POST(self):
            path = urlsplit(self.path).path
            if path in LEDGER_POST and ledger is not None:
                return self.ledger_call(self.ledger_events if path == LEDGER_POST[0] else self.ledger_lease)
            if path in inbound_paths:
                return inbound_paths.answer(self, path)
            if path == commands_mod.NEXT and commands is not None:
                return commands.upload.answer(self)
            if path == push_mod.NEXT and push is not None:
                return push.upload.answer(self)
            self.refuse()

        def refuse(self):
            path = urlsplit(self.path).path
            if path == "/api/bundle":
                return self.json(405, {"error": "method not allowed"}, {"Allow": "PUT"}, close=True)
            if path in ledger_paths:
                allow = "GET" if path == LEDGER_WAIT else "POST"
                return self.json(405, {"error": "method not allowed"}, {"Allow": allow}, close=True)
            if path in inbound_paths:
                return inbound_paths.answer(self, path)
            if path in reports:
                return reports[path].answer(self)
            if path == commands_mod.NEXT and commands is not None:
                return commands.upload.answer(self)
            if path == push_mod.NEXT and push is not None:
                return push.upload.answer(self)
            self.json(404, {"error": "not found"}, close=True)

        do_HEAD = do_DELETE = do_PATCH = do_OPTIONS = refuse

        def ledger_call(self, handler):
            sent = self.headers.get("Authorization", "").encode("utf-8", "surrogateescape")
            if not hmac.compare_digest(sent, ledger_expected):
                return self.json(401, {"error": "a valid ledger token is required"}, {"WWW-Authenticate": "Bearer"},
                                 close=True)
            contact()
            try:
                code, value = handler()
            except Exception as e:  # every ledger path answers in JSON, never drops the connection
                code, value, headers = ledger_failure(e, log)
                return self.json(code, {**value, **ledger.head()}, headers, close=True)
            self.json(code, value)

        def ledger_body(self, limit):
            if "chunked" in self.headers.get("Transfer-Encoding", "").lower():
                raise Refused(411, "Content-Length is required")
            try:
                length = int(self.headers.get("Content-Length", ""))
                if length < 0:
                    raise ValueError
            except ValueError:
                raise Refused(411, "Content-Length is required") from None
            if length > limit:
                raise Refused(413, f"the body is larger than {limit} bytes")
            try:  # strict UTF-8, no BOM, no UTF-16 or UTF-32
                value = ledger_mod.parse_json(self.rfile.read(length))
            except (ValueError, UnicodeDecodeError, RecursionError):
                raise Refused(400, "the body is not UTF-8 JSON with integer numbers") from None
            if not isinstance(value, dict):
                raise Refused(400, "the body is a JSON object")
            return value

        def ledger_events(self):
            limits = ledger.spec.limits
            body = self.ledger_body(limits["batchEvents"] * limits["eventBytes"] + 65536)
            if set(body) - {"events", "rebuild"} or not isinstance(body.get("rebuild", False), bool):
                raise Refused(400, "the body is {\"events\": [...]} with an optional boolean \"rebuild\"")
            status, results = ledger.submit(body.get("events"), bool(body.get("rebuild", False)))
            stored = [r["seq"] for r in results if r.get("status") == 201]
            refused = [r["status"] for r in results if r.get("status", 0) >= 400]
            if stored or refused:
                span = f" seq {stored[0]}–{stored[-1]}" if stored else ""
                tail = f" refused {refused[0]}" if refused else ""
                log(f"ledger stored {len(stored)}{span}{tail}")
            return status, {"results": results, **ledger.head()}

        def ledger_lease(self):
            body = self.ledger_body(LEASE_BODY)
            if set(body) != {"prefix", "mode"}:
                raise Refused(400, "the body is {\"prefix\": ..., \"mode\": ...}")
            return 200, ledger.quote(body["prefix"], body["mode"])

        def ledger_wait(self):
            query = parse_qs(urlsplit(self.path).query, keep_blank_values=True)
            try:
                after = int(query["after"][0])
                timeout = int(query.get("timeout", [str(WAIT_DEFAULT)])[0])
                if after < 0 or not 0 <= timeout <= WAIT_MAX:
                    raise ValueError
            except (KeyError, ValueError):
                raise Refused(400, f"after is a seq ≥ 0 and timeout 0 to {WAIT_MAX} seconds") from None
            return 200, ledger.wait(after, timeout)

        def do_PUT(self):
            path = urlsplit(self.path).path
            if path in reports:
                return reports[path].answer(self)
            if path != "/api/bundle":
                return self.json(404, {"error": "not found"}, close=True)
            sent = self.headers.get("Authorization", "").encode("utf-8", "surrogateescape")
            if not hmac.compare_digest(sent, expected):
                return self.json(401, {"error": "a valid bearer token is required"},
                                 {"WWW-Authenticate": "Bearer"}, close=True)
            contact()
            try:
                code, result = self.handle_put()
            except Refused as e:
                log(f"refused {e.status} {e}")
                return self.answer(e.status, {"error": str(e), **e.more}, close=True)
            except (ConnectionError, TimeoutError) as e:
                log(f"an upload broke off ({type(e).__name__})")
                self.close_connection = True
                return
            except OSError as e:
                log(f"refused 507 {e}")
                return self.answer(507, {"error": f"could not store the bundle: {e.strerror or e}"}, close=True)
            self.answer(code, result)

        def handle_put(self):
            if "chunked" in self.headers.get("Transfer-Encoding", "").lower():
                raise Refused(411, "Content-Length is required")
            try:
                length = int(self.headers.get("Content-Length", ""))
                if length < 0:
                    raise ValueError
            except ValueError:
                raise Refused(411, "Content-Length is required") from None
            report = self.headers.get("X-Atlas-Report")
            if report is not None:
                if report.strip() != "pusher-status":
                    raise Refused(400, "the only report is pusher-status")
                if not 0 < length <= MAX_REPORT:
                    raise Refused(413 if length else 400, f"a report is JSON of 1 to {MAX_REPORT} bytes")
                try:
                    value = json.loads(self.rfile.read(length))
                except (ValueError, UnicodeDecodeError):
                    raise Refused(400, "the report is not JSON") from None
                status = store.set_pusher_status(value)
                log(f"pusher status failures={status['failures']}")
                return 200, {}
            activate = self.headers.get("X-Atlas-Activate")
            if activate is not None:
                if length:
                    raise Refused(400, "an activation has no body")
                result = store.activate(activate.strip())
                log(f"activate {activate.strip()} {'unchanged' if 'unchanged' in result else 'done'}")
                return 200, result
            compare = self.headers.get("X-Atlas-Compare")
            if compare is not None:
                if length:
                    raise Refused(400, "a comparison has no body")
                files = store.digests(compare.strip())
                log(f"compare: read {len(files)} files again")
                return 200, {"files": files}
            base, seq = self.headers.get("X-Atlas-Base"), self.headers.get("X-Atlas-Seq")
            if length == 0 and base is None and seq is None:
                return 200, {}
            generator = self.headers.get("X-Atlas-Generator", "").strip() or None
            if generator is not None and not COMMIT.fullmatch(generator):
                raise Refused(400, "X-Atlas-Generator is not a full commit")
            if base is None and seq is None:
                stored, result = store.receive(self.rfile, length, generator)
                code, what = 201 if stored else 200, "the whole bundle"
            else:
                if not SHA256.fullmatch(base or "") and base != "none" or not SEQ.fullmatch(seq or ""):
                    raise Refused(400, "X-Atlas-Base is a SHA-256 or none, and X-Atlas-Seq a number")
                code, result, whole, patched = store.receive_part(self.rfile, length, None if base == "none" else base, int(seq), generator)
                what = f"{whole} files, {patched} patches"
            if code == 202:
                log(f"upload not whole yet: {what}, body={length}, {len(result['missing'])} files missing")
                return code, result
            cur = store.current()
            done = "stored" if code == 201 else "mended" if "mended" in result else "unchanged"
            log(f"upload {done} {cur.id} seq={store.seq} build={cur.meta.get('buildHead', '')[:12]} files={len(cur.meta['files'])}: {what}, "
                f"body={length} generator={(generator or '-')[:12]}")
            return code, result

    return Upload


def read_token(path):
    token = Path(path).read_text().strip()
    if len(token) < MIN_TOKEN:
        raise SystemExit(f"the token in {path} is shorter than {MIN_TOKEN} characters")
    return token


def make_servers(site, store, token, commit, bind="127.0.0.1", port=8080, upload_port=8081,
                 auth_header=AUTH_HEADER, log=log_line, ledger=None, ledger_token=None, hub=None, inbound=None,
                 hooks_port=8082, mac=None, sessions=None, commands=None, usage=None, push=None):
    """The bound servers (not yet serving): the pages, the upload and, when `inbound` has a secret, the hooks; port
    0 picks a free port. `hub`: a live.Hub, without which there is no /api/live. `inbound`: an inbound.Inbound,
    without which there is no /api/inbound. `mac`: a signals.Mac, told of each contact on the upload port but the
    reports of the sessions and of the usage and the verifier's requests. `sessions`: a sessions.Sessions, without which
    there is no /api/sessions. `commands`: a commands.Service, without which there is no /api/commands on either port.
    `usage`: a usage.Usage, without which there is no /api/usage and no /api/usage/report. `push`: a push.Service, the same
    of /api/push on both. The caller closes all but the last two."""
    if ledger is not None and (not ledger_token or ledger_token == token):
        raise SystemExit("the ledger needs its own token, different from the upload token")
    if hub is not None:
        in_turn = threading.Lock()

        def publish_status():
            with in_turn:  # read and published as one step: of two changes at once, the older value is never the last
                hub.publish("status", site_status(store))

        store.on_change = publish_status
        publish_status()
    servers = (ThreadingHTTPServer((bind, port), make_pages_handler(site, store, auth_header, ledger, log, hub, commands, usage, push)),
               ThreadingHTTPServer((bind, upload_port),
                                   make_upload_handler(store, token, commit, log, ledger, ledger_token, inbound,
                                                       *([mac.contact] if mac is not None else []), sessions=sessions,
                                                       commands=commands, usage=usage, push=push)))
    if inbound is not None and inbound.secret is not None:
        servers += (inbound_mod.hooks_server(_Base, inbound, bind, hooks_port),)
    for s in servers:
        s.daemon_threads = True
    return servers


def open_ledger(pg_file, password_file, token_file, spec_file, upload_token, init=False, schema=None, log=log_line,
                on_fatal=None):
    """The ledger in the PostgreSQL database that the connection string in `pg_file` names (its password in
    `password_file`; schema `schema`, default ledger) and its token, or (None, None) without one."""
    if pg_file is None:
        if token_file is not None or password_file is not None or init or schema is not None:
            raise SystemExit("--ledger-token-file, --ledger-pg-password, --ledger-schema and --ledger-init need --ledger-pg")
        return None, None
    if password_file is None:
        raise SystemExit("--ledger-pg needs --ledger-pg-password")
    if token_file is None:
        raise SystemExit("--ledger-pg needs --ledger-token-file")
    ledger_token = read_token(token_file)
    if ledger_token == upload_token:
        raise SystemExit("the ledger token must differ from the upload token")
    try:
        config = ledger_mod.PgConfig.from_files(pg_file, password_file)
        spec = ledger_mod.load_spec(spec_file or LEDGER_SPEC)
        log(f"ledger store {config.describe()} schema {schema or ledger_mod.DEFAULT_SCHEMA}")
        return ledger_mod.Ledger(config, spec, schema=schema or ledger_mod.DEFAULT_SCHEMA, init=init, log=log,
                                 on_fatal=on_fatal), ledger_token
    except ledger_mod.LedgerError as e:
        raise SystemExit(str(e)) from None


LEDGER_SPEC = Path(__file__).resolve().parent / "ledger_spec.json"


def serve(site_dir, data_dir, bind="127.0.0.1", port=8080, upload_port=8081, token_file=None,
          commit=None, auth_header=AUTH_HEADER, ledger_pg=None, ledger_pg_password=None, ledger_token_file=None,
          ledger_spec=None, ledger_init=False, ledger_schema=None, hooks_secret_file=None, hooks_port=8082,
          hooks_repos=None, commands_token_file=None, site_origins=None):
    if not auth_header:
        raise SystemExit("--auth-header must name the login proxy's user header")
    commit = commit or os.environ.get("ATLAS_COMMIT") or "unknown"
    site, store, token = Site(site_dir), Store(data_dir), read_token(token_file)
    stop = threading.Event()
    # A ledger first reached after the start that fails the checks of the start stops the server, as at the start.
    ledger, ledger_token = open_ledger(ledger_pg, ledger_pg_password, ledger_token_file, ledger_spec, token, ledger_init,
                                       ledger_schema, on_fatal=lambda e: stop.set())
    secret = read_token(hooks_secret_file) if hooks_secret_file is not None else None
    commands_token = read_token(commands_token_file) if commands_token_file is not None else None
    origins = commands_mod.origins_of(commands_token, site_origins, (token, ledger_token, secret))
    inbound = inbound_mod.open_inbound(data_dir, hooks_repos, secret, (token, ledger_token), log_line)
    hub = live.Hub(commit, ledger, log=log_line)
    commands = commands_mod.open_commands(data_dir, commands_token, origins, ledger, hub.publish, log_line) if origins else None
    push = push_mod.open_push(commands, commands_token, origins, ledger, hub.publish, log_line) if origins else None
    github = signals.Github(inbound.runs, hub.publish, inbound.log)
    # Without a ledger there is no agent that asks every minute; the pusher alone may be silent for ten, which says nothing.
    mac = signals.Mac(hub.publish) if ledger is not None else None
    sessions = sessions_mod.Sessions(hub.publish)
    usage = usage_mod.Usage(data_dir, log_line)
    servers = make_servers(site, store, token, commit, bind, port, upload_port, auth_header, ledger=ledger,
                           ledger_token=ledger_token, hub=hub, inbound=inbound, hooks_port=hooks_port, mac=mac,
                           sessions=sessions, commands=commands, usage=usage, push=push)
    for sig in (signal.SIGTERM, signal.SIGINT):
        signal.signal(sig, lambda *_: stop.set())
    for s in servers:
        threading.Thread(target=s.serve_forever, daemon=True).start()
    cur = store.current()
    ledger_note = "off" if not ledger else (f"{ledger.schema} seq {ledger.head()['seq']}" if ledger.connected
                                            else f"{ledger.schema} not connected (503 until the store answers)")
    log_line(f"atlas {commit[:12]} schema {store.schema}: pages on {bind}:{servers[0].server_port}, "
             f"upload on {bind}:{servers[1].server_port}, data {data_dir}, site {len(site.files)} files, "
             f"bundle {cur.id if cur else 'none'}, "
             f"hooks {f'on {bind}:{servers[2].server_port}' if secret else 'off'}, run table {inbound.runs.describe()}, "
             f"commands {commands.describe() if commands is not None else 'off'}, "
             f"ledger {ledger_note}")
    while not stop.wait(1):
        pass
    hub.close()  # first: the waiting pages are answered while the listeners still run, and its thread reads the ledger
    inbound.close()  # likewise those who wait on the run table, the thread of `github` among them
    if commands is not None:
        commands.close()  # and the verifier
    github.close()
    sessions.close()
    if mac is not None:
        mac.close()
    for s in servers:
        s.shutdown()
        s.server_close()
    if ledger is not None:
        ledger.close()
        if ledger.fatal is not None:
            raise SystemExit(str(ledger.fatal))
    log_line("stopped")

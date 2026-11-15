"""The two listeners: the outpost header, response headers, gzip and history fallback on the
pages; token checks, limits, the schema check, atomic switching, retention and re-activation
on the upload."""

import base64
import gzip
import hashlib
import http.client
import json
import os
import tempfile
import threading
import unittest
from pathlib import Path

from atlas_server.server import Site, make_servers
from atlas_server.store import Store

from .helpers import COMMIT, TOKEN, bundle_tar, contents, manifest_for, tar_gz

INLINE = "\n      document.documentElement.setAttribute('data-theme', 'light');\n    "
INDEX = ("<!doctype html><html><head><title>casξ atlas</title>"
         f"<script>{INLINE}</script>"
         '<script type="module" crossorigin src="/assets/index-AbC123.js"></script></head>'
         '<body><div id="root"></div></body></html>')
USER = {"X-authentik-username": "owner"}
ICON = b"\x89PNG\r\n\x1a\n" + b"icon" * 16
LOGIN_SCRIPT = "\n      location.replace('/');\n    "
LOGIN = f"<!doctype html><html><head><title>login</title></head><body><script>{LOGIN_SCRIPT}</script></body></html>"
MANIFEST = '{"name": "casxi atlas", "start_url": "/login?rd=%2F"}'


class Servers:
    """Both listeners on free ports, serving until stop()."""

    def __init__(self, root, store=None, limits=None):
        root = Path(root)
        self.site_dir = root / "site"
        (self.site_dir / "assets").mkdir(parents=True, exist_ok=True)
        (self.site_dir / "data").mkdir(exist_ok=True)
        (self.site_dir / "index.html").write_text(INDEX)
        (self.site_dir / "assets" / "index-AbC123.js").write_text("console.log('atlas');\n" * 200)
        (self.site_dir / "favicon.svg").write_text("<svg xmlns='http://www.w3.org/2000/svg'/>")
        (self.site_dir / "apple-touch-icon.png").write_bytes(ICON)
        (self.site_dir / "login.html").write_text(LOGIN)
        (self.site_dir / "manifest.webmanifest").write_text(MANIFEST)
        (self.site_dir / "data" / "core.json").write_text('{"from": "the site build"}')
        self.store = store or Store(root / "volume", limits=limits)
        self.logs = []
        self.pages, self.upload = make_servers(Site(self.site_dir), self.store, TOKEN, COMMIT, port=0,
                                               upload_port=0, log=self.logs.append)
        for s in (self.pages, self.upload):
            threading.Thread(target=s.serve_forever, daemon=True).start()

    def stop(self):
        for s in (self.pages, self.upload):
            s.shutdown()
            s.server_close()

    def call(self, server, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=30)
        try:
            c.request(method, path, body=body, headers=headers or {})
            r = c.getresponse()
            return r.status, {k.lower(): v for k, v in r.getheaders()}, r.read()
        finally:
            c.close()

    def get(self, path, headers=None, method="GET"):
        return self.call(self.pages, method, path, headers=headers)

    def put(self, body=b"", headers=None, token=TOKEN, path="/api/bundle"):
        h = {"Content-Length": str(len(body)), **({"Authorization": f"Bearer {token}"} if token else {}),
             **(headers or {})}
        status, _, data = self.call(self.upload, "PUT", path, body, h)
        return status, json.loads(data or b"null")


class ServerCase(unittest.TestCase):
    limits = None

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.s = Servers(self.tmp.name, limits=self.limits)

    def tearDown(self):
        self.s.stop()
        self.tmp.cleanup()

    def current_id(self):
        cur = self.s.store.current()
        return cur.id if cur else None


class PagesTest(ServerCase):
    def test_health_needs_no_header(self):
        for server in (self.s.pages, self.s.upload):
            status, _, body = self.s.call(server, "GET", "/api/health")
            self.assertEqual((status, json.loads(body)), (200, {"ok": True}))

    def test_outpost_header_is_required(self):
        for path in ("/", "/roadmap", "/assets/index-AbC123.js", "/data/core.json", "/data/manifest.json",
                     "/favicon.svg", "/api/bundle"):
            with self.subTest(path=path):
                status, headers, body = self.s.get(path)
                self.assertEqual(status, 401)
                self.assertEqual(json.loads(body), {"error": "login required"})
                self.assertEqual(self.s.get(path, {"X-authentik-username": ""})[0], 401)
        self.assertEqual(self.s.get("/", method="HEAD")[0], 401)
        self.assertEqual(self.s.call(self.s.pages, "POST", "/", b"x")[0], 401)
        self.assertEqual(self.s.get("/", USER)[0], 200)

    def test_touch_icon_needs_no_header(self):
        # Safari fetches it without the outpost cookie; only these exact paths, only the icon.
        for path in ("/apple-touch-icon.png", "/apple-touch-icon-precomposed.png"):
            with self.subTest(path=path):
                status, h, body = self.s.get(path)
                self.assertEqual((status, h["content-type"], body), (200, "image/png", ICON))
                self.assertEqual(self.s.get(path, method="HEAD")[0], 200)
        for path in ("/apple-touch-icon.png/", "/apple-touch-icon.png/../data/core.json", "/%61pple-touch-icon.png",
                     "/apple-touch-icon-167x167.png", "/favicon.ico"):
            with self.subTest(path=path):
                self.assertEqual(self.s.get(path)[0], 401)
        self.assertEqual(self.s.call(self.s.pages, "POST", "/apple-touch-icon.png", b"x")[0], 401)

    def test_login_page_and_manifest_need_no_header(self):
        # A home-screen web app opens to the login page instead of the outpost's redirect; the
        # manifest is fetched without credentials. Neither carries data.
        status, h, body = self.s.get("/login?rd=%2Froadmap")
        self.assertEqual((status, h["content-type"], body.decode()), (200, "text/html; charset=utf-8", LOGIN))
        digest = base64.b64encode(hashlib.sha256(LOGIN_SCRIPT.encode()).digest()).decode()
        self.assertIn(f"script-src 'self' 'sha256-{digest}'", h["content-security-policy"])
        self.assertNotIn(base64.b64encode(hashlib.sha256(INLINE.encode()).digest()).decode(), h["content-security-policy"])
        self.assertIn("frame-ancestors 'none'", h["content-security-policy"])
        status, h, body = self.s.get("/manifest.webmanifest")
        self.assertEqual((status, h["content-type"], body.decode()), (200, "application/manifest+json", MANIFEST))
        self.assertNotIn(digest, h["content-security-policy"])
        for path in ("/login.html", "/login/", "/login/x", "/%6Cogin"):
            with self.subTest(path=path):
                self.assertEqual(self.s.get(path)[0], 401)
        self.assertEqual(self.s.call(self.s.pages, "POST", "/login", b"x")[0], 401)

    def test_unread_body_closes_the_connection(self):
        status, headers, _ = self.s.call(self.s.pages, "GET", "/", b"GET /next HTTP/1.1\r\n\r\n",
                                         {**USER, "Content-Length": "24"})
        self.assertEqual((status, headers.get("connection")), (200, "close"))

    def test_other_methods_are_refused(self):
        status, headers, _ = self.s.call(self.s.pages, "PUT", "/api/bundle", b"x", {**USER, "Content-Length": "1"})
        self.assertEqual((status, headers["allow"]), (405, "GET, HEAD"))

    def test_response_headers(self):
        status, h, body = self.s.get("/", USER)
        self.assertEqual(status, 200)
        self.assertIn(b'<div id="root">', body)
        digest = base64.b64encode(hashlib.sha256(INLINE.encode()).digest()).decode()
        csp = h["content-security-policy"]
        self.assertIn(f"script-src 'self' 'sha256-{digest}'", csp)
        for part in ("default-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "connect-src 'self'"):
            self.assertIn(part, csp)
        self.assertNotIn("unsafe-eval", csp)
        self.assertEqual(h["referrer-policy"], "no-referrer")
        self.assertEqual(h["x-content-type-options"], "nosniff")
        self.assertEqual(h["cache-control"], "private, no-cache")
        self.assertEqual(h["content-type"], "text/html; charset=utf-8")
        _, h, _ = self.s.get("/assets/index-AbC123.js", USER)
        self.assertEqual(h["cache-control"], "private, max-age=31536000, immutable")
        self.assertEqual(h["content-type"], "text/javascript; charset=utf-8")
        _, h, _ = self.s.get("/data/core.json", USER)
        self.assertTrue(h["cache-control"].startswith("private"))
        self.assertIn("frame-ancestors 'none'", h["content-security-policy"])

    def test_history_fallback(self):
        index = self.s.get("/", USER)[2]
        for path in ("/roadmap", "/e/krepi/0.1/F00/T00%23D1", "/e/plans/krepi-0.1.md", "/tasks?q=x"):
            with self.subTest(path=path):
                status, h, body = self.s.get(path, USER)
                self.assertEqual((status, body), (200, index))
        for path in ("/assets/missing-123.js", "/api/other", "/favicon.ico"):
            with self.subTest(path=path):
                self.assertEqual(self.s.get(path, USER)[0], 404)

    def test_gzip_and_revalidation(self):
        status, h, body = self.s.get("/assets/index-AbC123.js", {**USER, "Accept-Encoding": "gzip, br"})
        self.assertEqual((status, h["content-encoding"], h["vary"]), (200, "gzip", "Accept-Encoding"))
        self.assertEqual(gzip.decompress(body), (self.s.site_dir / "assets" / "index-AbC123.js").read_bytes())
        status, h2, plain = self.s.get("/assets/index-AbC123.js", {**USER, "Accept-Encoding": "gzip;q=0"})
        self.assertNotIn("content-encoding", h2)
        self.assertEqual(plain, gzip.decompress(body))
        status, _, body = self.s.get("/assets/index-AbC123.js", {**USER, "If-None-Match": h["etag"]})
        self.assertEqual((status, body), (304, b""))

    def test_site_data_directory_is_never_served(self):
        status, _, body = self.s.get("/data/core.json", USER)
        self.assertEqual((status, json.loads(body)), (404, {"error": "no data bundle yet"}))


class UploadTest(ServerCase):
    def test_token_is_required(self):
        body = bundle_tar()
        for token, extra in ((None, {}), ("wrong" * 8, {}), (TOKEN + "x", {}), (TOKEN[:-1], {}),
                             (None, {"Authorization": f"Basic {TOKEN}"}), (None, {"Authorization": TOKEN})):
            with self.subTest(token=token, extra=extra):
                status, answer = self.s.put(body, extra, token=token)
                self.assertEqual(status, 401)
                self.assertEqual(answer, {"error": "a valid bearer token is required"})
        self.assertIsNone(self.current_id())
        self.assertEqual(self.s.logs, [])

    def test_probe_names_commit_and_schema(self):
        status, answer = self.s.put()
        self.assertEqual(status, 200)
        self.assertEqual((answer["commit"], answer["schema"], answer["current"], answer["previous"]),
                         (COMMIT, 1, None, []))

    def test_only_put_on_the_upload_port(self):
        for method in ("GET", "POST", "DELETE", "HEAD"):
            with self.subTest(method=method):
                status, headers, _ = self.s.call(self.s.upload, method, "/api/bundle",
                                                 headers={"Authorization": f"Bearer {TOKEN}"})
                self.assertEqual((status, headers.get("allow")), (405, "PUT"))
        self.assertEqual(self.s.put(path="/api/other")[0], 404)
        self.assertEqual(self.s.call(self.s.upload, "GET", "/")[0], 404)

    def test_upload_and_serve(self):
        files = contents("a")
        status, answer = self.s.put(bundle_tar(files), {"X-Atlas-Generator": COMMIT})
        self.assertEqual(status, 201)
        self.assertEqual((answer["commit"], answer["schema"]), (COMMIT, 1))
        cur = answer["current"]
        self.assertEqual((cur["id"], cur["generator"], cur["files"]), (answer["stored"], COMMIT, len(files)))
        self.assertEqual(cur["buildHead"], "f0b5f3e0e43f89b3c6fa115017535b06ed71307b")
        for name, data in files.items():
            with self.subTest(name=name):
                status, h, body = self.s.get(f"/data/{name}", {**USER, "Accept-Encoding": "gzip"})
                self.assertEqual(status, 200)
                self.assertEqual(h["content-type"], "application/json; charset=utf-8")
                self.assertEqual(gzip.decompress(body) if h.get("content-encoding") == "gzip" else body, data)
                self.assertEqual(h["etag"], f'W/"{hashlib.sha256(data).hexdigest()}"')
                self.assertEqual(self.s.get(f"/data/{name}", {**USER, "If-None-Match": h["etag"]})[0], 304)
        self.assertEqual(self.s.get("/data/core.json", {**USER, "Accept-Encoding": "gzip"})[1]["content-encoding"], "gzip")
        status, h, body = self.s.get("/data/manifest.json", USER)
        self.assertEqual((status, json.loads(body)["schema"]), (200, 1))
        self.assertEqual(self.s.get("/data/docs/missing-0.json", USER)[0], 404)
        self.assertEqual(self.s.get("/data/.atlas-meta.json", USER)[0], 404)
        self.assertEqual(self.s.get("/data/core.json.gz", USER)[0], 404)
        self.assertTrue(any(line.startswith("upload stored ") for line in self.s.logs))
        status, answer = self.s.put(bundle_tar(files), {"X-Atlas-Generator": COMMIT})
        self.assertEqual((status, answer["unchanged"]), (200, cur["id"]))
        # The same data from another generator is a new bundle, so the pusher sees the change.
        status, answer = self.s.put(bundle_tar(files))
        self.assertEqual((status, answer["current"]["generator"]), (201, None))

    def assert_refused_keeps_current(self, status, body, headers=None):
        before = self.current_id()
        got, answer = self.s.put(body, headers)
        self.assertEqual(got, status, answer)
        self.assertEqual((answer["commit"], answer["schema"]), (COMMIT, 1))
        self.assertEqual(self.current_id(), before)
        self.assertEqual(list((Path(self.tmp.name) / "volume" / "staging").iterdir()), [])
        self.assertEqual(json.loads(self.s.get("/data/core.json", USER)[2])["tag"], "a")
        return answer

    def test_refusals_leave_the_served_bundle(self):
        self.assertEqual(self.s.put(bundle_tar(contents("a")))[0], 201)
        files = contents("b")
        tampered = {**files, "core.json": files["core.json"].replace(b'"b"', b'"c"')}
        self.assert_refused_keeps_current(422, tar_gz([("manifest.json", manifest_for(files)), *tampered.items()]))
        answer = self.assert_refused_keeps_current(409, bundle_tar(files, schema=2))
        self.assertIn("schema 2 does not match", answer["error"])
        self.assert_refused_keeps_current(400, tar_gz([("manifest.json", manifest_for(files)), ("../core.json", b"{}")]))
        self.assert_refused_keeps_current(400, b"not a tar")

    def test_content_length_rules(self):
        status, h, _ = self.s.call(self.s.upload, "PUT", "/api/bundle", None,
                                   {"Authorization": f"Bearer {TOKEN}", "Transfer-Encoding": "chunked"})
        self.assertEqual(status, 411)
        status, answer = self.s.put(b"", {"Content-Length": str((64 << 20) + 1)})
        self.assertEqual(status, 413)
        self.assertEqual(answer["commit"], COMMIT)

    def test_busy_store_answers_503(self):
        with self.s.store.lock:
            status, answer = self.s.put(bundle_tar())
        self.assertEqual(status, 503)
        self.assertIsNone(self.current_id())

    def test_retention_and_activation(self):
        ids = []
        for tag in "abcd":
            status, answer = self.s.put(bundle_tar(contents(tag)))
            self.assertEqual(status, 201)
            ids.append(answer["stored"])
        a, b, c, d = ids
        self.assertEqual(self.current_id(), d)
        self.assertEqual([p["id"] for p in self.s.put()[1]["previous"]], [c, b])
        on_disk = sorted(p.name for p in (Path(self.tmp.name) / "volume" / "bundles").iterdir())
        self.assertEqual(on_disk, sorted([b, c, d]))
        status, answer = self.s.put(headers={"X-Atlas-Activate": b})
        self.assertEqual((status, answer["activated"], answer["current"]["id"]), (200, b, b))
        self.assertEqual([p["id"] for p in answer["previous"]], [d, c])
        self.assertEqual(json.loads(self.s.get("/data/core.json", USER)[2])["tag"], "b")
        self.assertEqual(self.s.put(headers={"X-Atlas-Activate": a})[0], 404)
        self.assertEqual(self.s.put(b"x", {"X-Atlas-Activate": c})[0], 400)
        self.assertEqual(self.s.put(headers={"X-Atlas-Activate": b})[1]["unchanged"], b)

    def test_switch_is_atomic_for_readers(self):
        versions = {tag: contents(tag)["core.json"] for tag in "ab"}
        tars = {tag: bundle_tar(contents(tag)) for tag in "ab"}
        self.assertEqual(self.s.put(tars["a"])[0], 201)
        stop, errors, reads = threading.Event(), [], [0]

        def reader():
            while not stop.is_set():
                status, h, body = self.s.get("/data/core.json", USER)
                if status != 200 or body not in versions.values() or \
                        h["etag"] != f'W/"{hashlib.sha256(body).hexdigest()}"':
                    errors.append((status, body[:60]))
                reads[0] += 1

        threads = [threading.Thread(target=reader) for _ in range(4)]
        for t in threads:
            t.start()
        try:
            for i in range(12):
                self.assertIn(self.s.put(tars["b" if i % 2 == 0 else "a"])[0], (200, 201))
        finally:
            stop.set()
            for t in threads:
                t.join()
        self.assertEqual(errors, [])
        self.assertGreater(reads[0], 12)


class SmallLimitsTest(ServerCase):
    limits = {"max_compressed": 2048}

    def test_oversized_upload_is_refused_unread(self):
        noise = json.dumps([os.urandom(3000).hex()]).encode()  # does not compress below the limit
        status, answer = self.s.put(bundle_tar(contents("a") | {"docs/big-0.json": noise}))
        self.assertEqual(status, 413)
        self.assertIsNone(self.current_id())


class RestartTest(unittest.TestCase):
    def test_state_survives_and_leftovers_go(self):
        with tempfile.TemporaryDirectory() as tmp:
            s = Servers(tmp)
            try:
                first = s.put(bundle_tar(contents("a")))[1]["stored"]
                second = s.put(bundle_tar(contents("b")))[1]["stored"]
            finally:
                s.stop()
            volume = Path(tmp) / "volume"
            (volume / "staging" / "interrupted").mkdir()
            (volume / "staging" / "interrupted" / "core.json").write_text("{}")
            (volume / "bundles" / "20991231T000000Z-orphan").mkdir()
            store = Store(volume)
            self.assertEqual((store.current().id, [b.id for b in store.kept()]), (second, [second, first]))
            self.assertEqual(list((volume / "staging").iterdir()), [])
            self.assertFalse((volume / "bundles" / "20991231T000000Z-orphan").exists())


if __name__ == "__main__":
    unittest.main()

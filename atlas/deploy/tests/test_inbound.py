"""What GitHub says (koine/0.4/A00/T00 D1, and the server's part of D2): the hooks port, the run table, the two
paths of the upload port. "Row n" is a row of progress/data/koine-0.4/a00-t00-inbound-cases.tsv.

The payloads are made up after the fields of GitHub's documentation. No case sleeps or measures time to put two
things in order: the clocks stand still until a case moves them, and the server says when it holds a request."""

import ast
import calendar
import contextlib
import hmac
import http.client
import inspect
import json
import os
import re
import signal
import socket
import sqlite3
import tempfile
import threading
import unittest
import uuid
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple
from unittest import mock

from atlas_server import __main__ as cli
from atlas_server import inbound as I
from atlas_server import server
from atlas_server.server import Site, make_servers
from atlas_server.store import Store

from . import pg
from .helpers import COMMIT, TOKEN, bundle_tar
from .test_ledger import LEDGER_TOKEN, TASK, ev, open_ledger_on
from .test_live import Memory, times_out

LIMIT = 10  # seconds for anything awaited here; reached only by a failure
HOOKS_KEY = "s" * 40
REPO, OTHER = "example/one", "example/two"
USER = {"X-authentik-username": "owner"}
A, B, C, D = ("a" * 40, "b" * 40, "c" * 40, "d" * 40)
TEN, ELEVEN, NOON = "2026-12-24T10:00:00Z", "2026-12-24T11:00:00Z", "2026-12-24T12:00:00Z"
NOW = calendar.timegm((2026, 12, 24, 12, 0, 0))
DAY = 86400
NO_LINES = {"additions": None, "deletions": None, "changedFiles": None}
KEPT_NOWHERE = ("a title of its own", "a text of its own", "stranger-login", "stranger-branch")


# --- GitHub's objects ---------------------------------------------------------------------------

def repository(name=REPO):
    return {"id": 1, "name": name.partition("/")[2], "full_name": name, "private": True,
            "owner": {"login": name.partition("/")[0]}, "default_branch": "main"}


def pull(number=1, head=A, state="open", draft=False, merged_at=None, merge=D, updated=TEN, closed=None,
         branch="topic", source=REPO, lines=()):
    """`pull_request` of a delivery. `source`: the repository of its branch, None when that fork is gone. `lines`: how
    many it adds and removes, in how many files, which every delivery has and the REST API's lists do not."""
    return {"id": 900 + number, "number": number, "state": state, "locked": False, "title": KEPT_NOWHERE[0],
            "body": KEPT_NOWHERE[1], "user": {"login": KEPT_NOWHERE[2]}, "created_at": "2026-12-23T00:00:00Z",
            "updated_at": updated, "closed_at": closed, "merged_at": merged_at, "merge_commit_sha": merge,
            "draft": draft, "author_association": "NONE",
            "head": {"label": f"x:{branch}", "ref": branch, "sha": head, "repo": source and repository(source)},
            "base": {"label": "example:main", "ref": "main", "sha": C, "repo": repository()},
            "merged": merged_at is not None, "mergeable": None, "commits": 1,
            **dict(zip(("additions", "deletions", "changed_files"), lines))}


def fork(number=2, head=B, source="stranger/one", **kw):
    return pull(number, head, source=source, branch=KEPT_NOWHERE[3], **kw)


def check(ident=5, head=A, status="queued", conclusion=None, started=TEN, completed=None, name="build"):
    return {"id": ident, "name": name, "head_sha": head, "external_id": "", "status": status, "conclusion": conclusion,
            "started_at": started, "completed_at": completed, "output": {"title": KEPT_NOWHERE[0]},
            "check_suite": {"id": 3, "head_branch": "main", "head_sha": head}, "pull_requests": [],
            "app": {"slug": "github-actions"}}


def push(after=B, before=A, at="2026-12-24T02:00:00-08:00", ref="refs/heads/main", **kw):
    return {"ref": ref, "before": before, "after": after, "created": False, "deleted": False, "forced": False,
            "commits": [], "head_commit": {"id": after, "message": KEPT_NOWHERE[1], "timestamp": at}, **kw}


def review(ident=7, number=1, state="approved", at=TEN, commit=A, association="MEMBER"):
    return {"id": ident, "user": {"login": KEPT_NOWHERE[2]}, "body": KEPT_NOWHERE[1], "state": state,
            "commit_id": commit, "submitted_at": at, "author_association": association,
            "pull_request_url": f"https://api.github.com/repos/{REPO}/pulls/{number}"}


def payload(event, value, repo=REPO, **more):
    body = {"action": "any", "repository": repository(repo), "sender": {"login": KEPT_NOWHERE[2]}, **more}
    if event == "push":
        return {**body, **value}
    return {**body, "review" if event == "pull_request_review" else event: value}


def reviewed(value, of=None):
    """A review's delivery, which brings its pull request."""
    return payload("pull_request_review", value, pull_request=of or pull())


def rest(kind, value, repo=REPO):
    """The row of a backfill for the same object as the REST API gives it, cut to the fields that are used."""
    if kind == "push":
        value = {"sha": value["after"], "commit": {"committer": {"date": I._time(value["head_commit"]["timestamp"])}}}
    elif kind == "pull_request":
        source = value["head"]["repo"]
        value = {**{k: value[k] for k in ("number", "state", "draft", "merged_at", "merge_commit_sha", "updated_at",
                                          "closed_at")},
                 "head": {"sha": value["head"]["sha"], "ref": value["head"]["ref"],
                          "repo": source and {"full_name": source["full_name"]}},
                 "base": {"repo": {"full_name": repo}}}
    elif kind == "check_run":
        value = {k: value[k] for k in ("id", "name", "head_sha", "status", "conclusion", "started_at", "completed_at")}
    else:
        value = {**{k: value[k] for k in ("id", "pull_request_url", "commit_id", "submitted_at", "author_association")},
                 "state": value["state"].upper()}
    return {"kind": kind, "repo": repo, "value": value}


# --- the servers --------------------------------------------------------------------------------

class Clock:
    """A clock that stands still until it is moved, and says when it has been read."""

    def __init__(self, t=0):
        self.t = t
        self.read = threading.Semaphore(0)

    def __call__(self):
        self.read.release()
        return self.t


class Answer(NamedTuple):
    status: int
    headers: dict
    value: object


def signed(body, secret=HOOKS_KEY):
    return "sha256=" + hmac.new(secret.encode(), body, "sha256").hexdigest()


def drain(semaphore):
    while semaphore.acquire(blocking=False):
        pass


class Served:
    """The listeners with a run table, on free ports, serving until stop()."""

    def __init__(self, root, ledger=None, secret=HOOKS_KEY, repos=(REPO, OTHER), waiter=None, mac=None,
                 **options):
        root = Path(root)
        (root / "site").mkdir(exist_ok=True)
        (root / "site" / "index.html").write_text("<!doctype html><title>atlas</title>")
        self.file = root / "volume" / I.FILE
        self.store = Store(root / "volume")
        self.now = Clock(NOW)
        self.clock = Clock()
        self.logs = []
        self.waiting = threading.Semaphore(0)  # released when a request starts to wait on the table
        self.reading = threading.Semaphore(0)  # released when a delivery's body has its turn

        def turn():
            drain(self.clock.read)
            self.reading.release()

        quiet = I.Quiet(self.logs.append, self.clock)
        runs = I.Runs(self.file, now=self.now, clock=self.clock, log=quiet, wait_hook=self.waiting.release,
                      waiter=waiter)
        self.inbound = I.Inbound(runs, repos, secret, quiet, clock=self.clock, read_hook=turn, **options)
        self.runs = runs
        self.servers = make_servers(Site(root / "site"), self.store, TOKEN, COMMIT, port=0, upload_port=0, hooks_port=0,
                                    log=self.logs.append, ledger=ledger, ledger_token=LEDGER_TOKEN if ledger else None,
                                    inbound=self.inbound, mac=mac)
        self.pages, self.upload = self.servers[:2]
        self.hooks = self.servers[2] if len(self.servers) > 2 else None
        self.pool = ThreadPoolExecutor(8)
        self.stopped = False
        for s in self.servers:
            threading.Thread(target=s.serve_forever, args=(0.02,), daemon=True).start()

    def stop(self):
        self.stopped = True
        self.inbound.close()
        for s in self.servers:
            s.shutdown()
            s.server_close()
        self.pool.shutdown()

    def call(self, server, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=LIMIT)
        try:
            c.request(method, path, body, headers or {})
            r = c.getresponse()
            data = r.read()
            h = {k.lower(): v for k, v in r.getheaders()}
            return Answer(r.status, h, json.loads(data) if data and "json" in h["content-type"] else data)
        finally:
            c.close()

    def headers(self, event, body, ident=None, secret=HOOKS_KEY):
        return {"X-GitHub-Event": event, "X-GitHub-Delivery": ident or str(uuid.uuid4()),
                "X-Hub-Signature-256": signed(body, secret), "Content-Type": "application/json"}

    def deliver(self, event, value, ident=None, **headers):
        body = value if isinstance(value, bytes) else json.dumps(value).encode()
        return self.call(self.hooks, "POST", "/github", body, {**self.headers(event, body, ident), **headers})

    def fill(self, *rows, token=LEDGER_TOKEN):
        return self.call(self.upload, "POST", I.ROWS, json.dumps({"rows": rows}).encode(),
                         {"Authorization": f"Bearer {token}"})

    def wait(self, query="", token=TOKEN, method="GET"):
        return self.call(self.upload, method, I.WAIT + query, headers={"Authorization": f"Bearer {token}"})

    def held(self, query, **kw):
        """The request as a future, once the server holds it."""
        drain(self.waiting)
        f = self.pool.submit(self.wait, query, **kw)
        assert self.waiting.acquire(timeout=LIMIT), "the request was not held"
        return f

    @property
    def cursor(self):
        return self.runs.wait()["cursor"]

    @property
    def table(self):
        return self.runs.wait()["table"]

    def rows(self, kind=None):
        """The rows by their last change, without their cursors."""
        found = self.runs.wait(self.table, 0)["rows"]
        return [{k: v for k, v in r.items() if k != "cursor"} for r in found if kind in (None, r["kind"])]

    def one(self, kind):
        row, = self.rows(kind)
        return row

    def asked(self, sql):
        """An answer of the file itself, on a connection of the test's own."""
        with contextlib.closing(sqlite3.connect(self.file)) as db:
            return db.execute(sql).fetchall()

    def deliveries(self):
        return [ident for ident, in self.asked("SELECT id FROM deliveries ORDER BY id")]

    def connect(self, data=b"", server=None):
        c = socket.create_connection(("127.0.0.1", (server or self.hooks).server_port), timeout=LIMIT)
        c.sendall(data)
        return c


def rest_of(c):
    """What the server still sends on a connection until it closes it."""
    got = b""
    with c, contextlib.suppress(ConnectionResetError):
        while data := c.recv(65536):
            got += data
    return got


def head_of(length, signature="sha256=" + "0" * 64, **headers):
    """A delivery's request without its body."""
    lines = {"Host": "atlas", "Content-Length": length, "X-Hub-Signature-256": signature, **headers}
    return ("POST /github HTTP/1.1\r\n" + "".join(f"{k}: {v}\r\n" for k, v in lines.items() if v is not None)
            + "\r\n").encode()


class InboundCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def start(self, **options):
        s = Served(self.root, **options)
        self.addCleanup(lambda: s.stopped or s.stop())
        return s

    def assert_nothing_kept(self, s):
        self.assertEqual((s.cursor, s.rows(), s.deliveries()), (0, [], []))

    def assert_pages_and_uploads_work(self, s):
        self.assertEqual(s.call(s.pages, "GET", "/", headers=USER).status, 200)
        token = {"Authorization": f"Bearer {TOKEN}"}
        self.assertEqual(s.call(s.upload, "PUT", "/api/bundle", bundle_tar(), token).status, 201)
        self.assertEqual(s.call(s.pages, "GET", "/data/core.json", headers=USER).status, 200)


# --- D1: the hooks port -------------------------------------------------------------------------

class Deliveries(InboundCase):
    def test_a_signed_delivery_is_one_row(self):  # row 1
        s = self.start()
        a = s.deliver("pull_request", payload("pull_request", pull()))
        self.assertEqual((a.status, a.value, a.headers["connection"]), (202, {"ok": True, "changed": 1}, "close"))
        self.assertEqual((len(s.rows()), s.cursor, len(s.deliveries())), (1, 1, 1))
        # GitHub's names have no case of their own; the row has the name of the server's list
        self.assertEqual(s.deliver("push", payload("push", push(), repo="Example/ONE")).status, 202)
        self.assertEqual(s.one("push")["repo"], REPO)

    def test_no_wrong_and_malformed_signatures(self):  # rows 2, 3, 4
        s = self.start()
        body = json.dumps(payload("pull_request", pull())).encode()
        right = signed(body)
        answers = []
        for name, sent, data in (
                ("none", None, body), ("another byte", right, body[:-1] + b" "),
                ("another secret", signed(body, "t" * 40), body), ("sha1", "sha1=" + "0" * 40, body),
                ("sha1 in name only", "sha1=" + right[7:], body), ("no name", right[7:], body),
                ("short", right[:-1], body), ("long", right + "0", body), ("not hex", right[:-1] + "g", body),
                ("upper case", "sha256=" + right[7:].upper(), body), ("empty", "", body)):
            with self.subTest(name):
                headers = {k: v for k, v in {**s.headers("pull_request", body), "X-Hub-Signature-256": sent}.items()
                           if v is not None}
                a = s.call(s.hooks, "POST", "/github", data, headers)
                self.assertEqual(a.status, 401)
                answers.append(a.value)
        self.assertEqual(answers, [{"error": I.UNSIGNED}] * len(answers))  # not a word on what was wrong
        self.assert_nothing_kept(s)
        self.assertEqual(s.logs, [f"hooks refused 401 {I.UNSIGNED}"])

    def test_the_body_is_not_read_without_a_signature_of_the_right_form(self):  # rows 2, 4
        s = self.start()
        for signature in (None, "sha1=" + "0" * 40):
            with self.subTest(signature):
                self.assertIn(b" 401 ", rest_of(s.connect(head_of(100, signature))))  # the body was never sent
        self.assertFalse(s.reading.acquire(blocking=False))

    def test_a_repository_or_an_event_outside_the_lists(self):  # rows 5, 6
        s = self.start()
        for event, value in (("pull_request", payload("pull_request", pull(), repo="example/three")),
                             ("issues", payload("issues", {"number": 1})), ("check_suite", payload("check_suite", {})),
                             ("ping", {"zen": "x", "repository": repository("example/three")})):
            with self.subTest(event):
                self.assertEqual(s.deliver(event, value).status, 403)
        self.assert_nothing_kept(s)

    def test_a_body_over_2_mib(self):  # row 7
        s = self.start()
        self.assertEqual(I.MAX_DELIVERY, 2 << 20)
        got = rest_of(s.connect(head_of(I.MAX_DELIVERY + 1)))  # answered though no body was sent
        self.assertIn(b" 413 ", got)
        self.assertFalse(s.reading.acquire(blocking=False))
        self.assert_nothing_kept(s)
        value = payload("pull_request", pull())
        value["pad"] = "x" * (I.MAX_DELIVERY - len(json.dumps({**value, "pad": ""})))
        self.assertEqual(s.deliver("pull_request", value).status, 202)

    def test_requests_without_what_a_delivery_has(self):  # row 8
        s = self.start()
        for headers in ({"Content-Length": None}, {"Content-Length": None, "Transfer-Encoding": "chunked"},
                        {"Transfer-Encoding": "chunked"}, {"Content-Length": "-1"}, {"Content-Length": "1_0"}):
            with self.subTest(headers):
                self.assertIn(b" 411 ", rest_of(s.connect(head_of(10, **headers))))
        good = payload("pull_request", pull())
        for name, body in (("no JSON", b"{"), ("a list", b"[]"), ("empty", b""), ("not UTF-8", b'{"a": "\xff"}'),
                           ("UTF-16", json.dumps(good).encode("utf-16")), ("a form", b"payload=%7B%7D"),
                           ("too deep", b'{"a":' * 100000), ("no repository", b"{}"),
                           ("no object", payload("pull_request", None)), ("no such field", payload("pull_request", {})),
                           ("a wrong type", payload("pull_request", {**pull(), "number": "1"})),
                           ("true for a number", payload("pull_request", {**pull(), "number": True})),
                           ("a number past 2^53", payload("pull_request", {**pull(), "number": 1 << 60})),
                           ("text for a count", payload("pull_request", pull(lines=(1, "2", 3)))),
                           ("less than no lines", payload("pull_request", pull(lines=(-1, 0, 0)))),
                           ("null for a count", payload("pull_request", pull(lines=(1, 0, None)))),
                           ("no commit", payload("pull_request", pull(head="main"))),
                           ("no offset", payload("push", push(at="2026-12-24T10:00:00")))):
            with self.subTest(name):
                event = "push" if name == "no offset" else "pull_request"
                self.assertEqual(s.deliver(event, body).status, 400)
        for ident in (None, "", "1", str(uuid.uuid4()) + "0", "x" * 36):
            with self.subTest(ident=ident):
                body = json.dumps(good).encode()
                headers = {**s.headers("pull_request", body), "X-GitHub-Delivery": ident}
                if ident is None:
                    del headers["X-GitHub-Delivery"]
                self.assertEqual(s.call(s.hooks, "POST", "/github", body, headers).status, 400)
        self.assert_nothing_kept(s)

    def test_a_delivery_that_comes_twice(self):  # row 9
        s = self.start()
        ident = str(uuid.uuid4())
        a = s.deliver("pull_request", payload("pull_request", pull()), ident)
        self.assertEqual(a.value, {"ok": True, "changed": 1})
        before = s.rows()
        for again in (ident, ident.upper()):
            a = s.deliver("pull_request", payload("pull_request", pull(head=B, updated=NOON)), again)
            self.assertEqual((a.status, a.value), (202, {"ok": True, "duplicate": True}))
        self.assertEqual((s.rows(), s.cursor, s.deliveries()), (before, 1, [ident]))

    def test_an_id_is_kept_over_a_restart_and_for_7_days(self):  # row 10
        s = self.start()
        ident = str(uuid.uuid4())
        value = payload("push", push(ref="refs/heads/other"))
        s.deliver("push", value, ident)
        s.stop()
        s = self.start()
        s.now.t = NOW + 7 * DAY - 1
        self.assertEqual(s.deliver("push", value, ident).value, {"ok": True, "duplicate": True})
        s.now.t = NOW + 7 * DAY
        other = str(uuid.uuid4())
        s.deliver("push", value, other)
        self.assertEqual(s.deliveries(), [other])
        self.assertEqual(s.deliver("push", value, ident).value, {"ok": True, "changed": 0})

    def test_ping(self):  # row 11
        s = self.start()
        for value in ({"zen": "x", "hook_id": 1, "hook": {}}, {"zen": "x", "repository": repository()}):
            a = s.deliver("ping", value)
            self.assertEqual((a.status, a.value), (202, {"ok": True}))
        self.assert_nothing_kept(s)

    def test_the_paths_of_the_three_ports_are_apart(self):  # row 12
        s = self.start(ledger=Memory())
        for method in ("GET", "HEAD", "PUT", "DELETE", "PATCH", "OPTIONS", "PROPFIND"):
            with self.subTest(method):
                a = s.call(s.hooks, method, "/github")
                self.assertEqual((a.status, a.headers["allow"]), (405, "POST"))
        self.assertEqual(s.call(s.hooks, "POST", "/api/health").status, 405)
        self.assertEqual(s.call(s.hooks, "GET", "/api/health").value, {"ok": True})
        every = {**USER, "Authorization": f"Bearer {LEDGER_TOKEN}"}
        for method, path in (("GET", "/"), ("GET", "/api/status"), ("GET", "/api/live"), ("PUT", "/api/bundle"),
                             ("POST", "/api/ledger/events"), ("GET", "/api/ledger/state"), ("GET", I.WAIT),
                             ("POST", I.ROWS), ("POST", "/github/"), ("POST", "/GITHUB"), ("POST", "//github/x")):
            with self.subTest(path, port="hooks"):
                self.assertEqual(s.call(s.hooks, method, path, headers=every).status, 404)
        body = json.dumps(payload("pull_request", pull())).encode()
        headers = {**s.headers("pull_request", body), **every}
        self.assertEqual(s.call(s.pages, "POST", "/github", body, headers).status, 405)
        self.assertEqual(s.call(s.upload, "POST", "/github", body, headers).status, 404)
        self.assertIn(b"<title>", s.call(s.pages, "GET", "/github", headers=USER).value)  # the site's own route
        for path in (I.WAIT, I.ROWS):
            self.assertEqual(s.call(s.pages, "GET", path, headers=every).status, 404)
        self.assert_nothing_kept(s)


class Starting(InboundCase):
    """server.serve itself; the row is 13 unless another is named."""

    def setUp(self):
        super().setUp()
        (self.root / "site").mkdir()
        (self.root / "site" / "index.html").write_text("<!doctype html><title>atlas</title>")
        self.token = self.option_file("token", TOKEN)

    def option_file(self, name, value):
        (self.root / name).write_text(value + "\n")
        return self.root / name

    def serve(self, beside=lambda ports: None, **options):
        """Serve until `beside(ports)` returned, on a thread of its own: serve() takes this one for its signals."""
        started, lines, failed = threading.Event(), [], []

        def log(line):
            lines.append(line)
            if line.startswith("atlas "):
                started.set()

        def work():
            started.wait(LIMIT)
            line = next((line for line in lines if line.startswith("atlas ")), None)
            if line is None:
                return  # it did not start, and serve() says why
            try:
                beside([int(p) for p in re.findall(r" on 127\.0\.0\.1:([0-9]+)", line)])
            except BaseException as e:
                failed.append(e)
            finally:
                os.kill(os.getpid(), signal.SIGTERM)

        before = {sig: signal.getsignal(sig) for sig in (signal.SIGTERM, signal.SIGINT)}
        thread = threading.Thread(target=work)
        try:
            with mock.patch.object(server, "log_line", log):
                thread.start()
                server.serve(self.root / "site", self.root / "volume", port=0, upload_port=0, token_file=self.token,
                             commit=COMMIT, hooks_port=0, **options)
        finally:
            for sig, handler in before.items():
                signal.signal(sig, handler)
            started.set()
            thread.join(LIMIT)
        self.assertEqual(failed, [])
        return next(line for line in lines if line.startswith("atlas "))

    def test_without_a_secret_there_is_no_hooks_port(self):
        ports = []
        line = self.serve(ports.extend)
        self.assertEqual(len(ports), 2)
        self.assertIn(", hooks off, run table ", line)
        self.assertTrue((self.root / "volume" / I.FILE).exists())  # the table is there all the same

    def test_with_a_secret_and_those_who_wait_when_it_stops(self):
        waiting, got, real = threading.Event(), {}, I.Runs

        def beside(ports):
            _, upload, hooks = ports
            body = b"{}"
            c = http.client.HTTPConnection("127.0.0.1", hooks, timeout=LIMIT)
            c.request("POST", "/github", body, {"X-GitHub-Event": "ping", "X-GitHub-Delivery": str(uuid.uuid4()),
                                                "X-Hub-Signature-256": signed(body)})
            got["ping"] = c.getresponse().status
            c.close()

            def ask(query):
                c = http.client.HTTPConnection("127.0.0.1", upload, timeout=LIMIT)
                c.request("GET", I.WAIT + query, headers={"Authorization": f"Bearer {TOKEN}"})
                value = json.loads(c.getresponse().read())
                c.close()
                return value

            top = ask("")
            query = f"?table={top['table']}&after=0&timeout=60"
            got["thread"] = threading.Thread(target=lambda: got.update(rows=ask(query)))
            got["thread"].start()
            got["held"] = waiting.wait(LIMIT)

        with mock.patch.object(I, "Runs", lambda *a, **kw: real(*a, wait_hook=waiting.set, **kw)):
            line = self.serve(beside, hooks_secret_file=self.option_file("hooks", HOOKS_KEY), hooks_repos=REPO)
        got["thread"].join(LIMIT)
        self.assertIn(", hooks on 127.0.0.1:", line)
        self.assertEqual((got["ping"], got["held"], got["rows"]["rows"]), (202, True, []))

    def test_refused_options(self):
        good = self.option_file("hooks", HOOKS_KEY)
        with mock.patch.object(server, "open_ledger", lambda *a, **kw: (Memory(), LEDGER_TOKEN)):
            for name, options in (
                    ("short", {"hooks_secret_file": self.option_file("short", "s" * 31), "hooks_repos": REPO}),
                    ("the upload token", {"hooks_secret_file": self.token, "hooks_repos": REPO}),
                    ("the ledger token", {"hooks_secret_file": self.option_file("same", LEDGER_TOKEN),
                                          "hooks_repos": REPO}),
                    ("no list", {"hooks_secret_file": good}),
                    ("an empty list", {"hooks_secret_file": good, "hooks_repos": ""}),
                    ("no owner", {"hooks_repos": "one"}), ("a gap", {"hooks_repos": f"{REPO},,{OTHER}"})):
                with self.subTest(name), mock.patch.object(server, "make_servers") as bound:
                    with self.assertRaises(SystemExit):
                        server.serve(self.root / "site", self.root / "volume", token_file=self.token, **options)
                    bound.assert_not_called()

    def test_the_command_line(self):
        names = inspect.signature(server.serve)
        with mock.patch.object(server, "serve") as serve:
            cli.main(["serve", "--site", "s", "--data", "d", "--token-file", "t", "--hooks-secret-file", "h",
                      "--hooks-port", "9", "--hooks-repos", REPO])
            cli.main(["serve", "--site", "s", "--data", "d", "--token-file", "t"])
        given = [names.bind(*call.args, **call.kwargs).arguments for call in serve.call_args_list]
        self.assertEqual([(g["hooks_secret_file"], g["hooks_port"], g["hooks_repos"]) for g in given],
                         [("h", 9, REPO), (None, 8082, None)])


# --- D2: what is kept ---------------------------------------------------------------------------

class Kept(InboundCase):
    def test_pull_requests(self):  # row 14
        s = self.start()
        row = {"kind": "pull_request", "repo": REPO, "number": 1, "state": "open", "head": A, "branch": "topic",
               "fork": False, "updatedAt": TEN, "closedAt": None, "mergeCommit": None, **NO_LINES}
        soon, later = "2026-12-24T10:01:00Z", "2026-12-24T11:30:00Z"
        for name, value, changed in (
                ("open", pull(), {}),
                ("draft", pull(draft=True, updated=soon), {"state": "draft", "updatedAt": soon}),
                ("closed", pull(state="closed", closed=ELEVEN, updated=ELEVEN),
                 {"state": "closed", "closedAt": ELEVEN, "updatedAt": ELEVEN}),
                ("open again", pull(head=B, updated=later), {"head": B, "updatedAt": later}),
                ("merged", pull(head=B, state="closed", closed=NOON, merged_at=NOON, merge=C, updated=NOON),
                 {"head": B, "state": "merged", "closedAt": NOON, "updatedAt": NOON, "mergeCommit": C})):
            with self.subTest(name):
                self.assertEqual(s.deliver("pull_request", payload("pull_request", value)).value["changed"], 1)
                self.assertEqual(s.one("pull_request"), {**row, **changed})

    def test_how_large_a_pull_request_is(self):  # koine/0.4/A01/T03
        s = self.start(ledger=Memory())

        def kept():
            row = s.one("pull_request")
            return row["head"], *(row[name] for name in I.LINES)

        s.deliver("pull_request", payload("pull_request", pull(lines=(120, 8, 6))))
        self.assertEqual(kept(), (A, 120, 8, 6))
        # The backfill's lists do not say it. While the head is the same, what was said of it stands: that is no change,
        # also when another field did change.
        self.assertEqual(s.fill(rest("pull_request", pull())).value["changed"], 0)
        self.assertEqual(s.fill(rest("pull_request", pull(updated=ELEVEN, draft=True))).value["changed"], 1)
        self.assertEqual(kept(), (A, 120, 8, 6))
        # Of another head it is not known until a delivery says it, and never taken from the head before.
        self.assertEqual(s.fill(rest("pull_request", pull(head=B, updated=NOON, draft=True))).value["changed"], 1)
        self.assertEqual(kept(), (B, None, None, None))
        s.deliver("pull_request", payload("pull_request", pull(head=B, updated=NOON, draft=True, lines=(3, 0, 1))))
        self.assertEqual(kept(), (B, 3, 0, 1))
        # A delivery that an answer of the lists has overtaken: what it says of the size counts, and nothing else of it.
        self.assertEqual(s.fill(rest("pull_request", pull(head=C, updated="2026-12-24T13:00:00Z"))).value["changed"], 1)
        late = pull(head=C, updated=NOON, draft=True, lines=(7, 2, 1))
        self.assertEqual(s.deliver("pull_request", payload("pull_request", late)).value["changed"], 1)
        self.assertEqual(kept(), (C, 7, 2, 1))
        self.assertEqual([s.one("pull_request")[name] for name in ("state", "updatedAt")], ["open", "2026-12-24T13:00:00Z"])
        self.assertEqual(s.deliver("pull_request", payload("pull_request", late)).value["changed"], 0)
        # Late and of the head before: nothing.
        self.assertEqual(s.deliver("pull_request", payload("pull_request", pull(head=B, updated=NOON, lines=(9, 9, 9)))).value["changed"], 0)
        self.assertEqual(kept(), (C, 7, 2, 1))
        # Nor is it kept of a fork's.
        s.deliver("pull_request", payload("pull_request", fork(lines=(5, 5, 5))))
        self.assertEqual({name: s.rows("pull_request")[-1][name] for name in I.LINES}, NO_LINES)

    def test_a_row_of_before_that_was_kept(self):  # koine/0.4/A01/T03: a table of an older server, of the same version
        runs = I.Runs(self.root / "runs.sqlite", now=Clock(NOW))
        self.addCleanup(runs.close)
        runs.fill([I.row_of(I.PULL, REPO, pull())])
        with contextlib.closing(sqlite3.connect(self.root / "runs.sqlite")) as db, db:
            db.execute("UPDATE rows SET value = json_remove(value, '$.additions', '$.deletions', '$.changedFiles')")
        old = runs.open_work()["pulls"][0]
        self.assertNotIn("additions", old)
        cursor = runs.wait()["cursor"]
        runs.fill([I.row_of(I.PULL, REPO, pull())])  # the next backfill does not take it for another one
        self.assertEqual(runs.wait()["cursor"], cursor)
        runs.fill([I.row_of(I.PULL, REPO, pull(lines=(1, 2, 3)))])
        self.assertEqual({name: runs.open_work()["pulls"][0][name] for name in I.LINES},
                         {"additions": 1, "deletions": 2, "changedFiles": 3})

    def test_checks(self):  # row 15
        s = self.start()
        s.deliver("check_run", payload("check_run", check()))
        row = {"kind": "check_run", "repo": REPO, "id": 5, "name": "build", "head": A, "status": "queued",
               "conclusion": None, "startedAt": TEN, "completedAt": None, "origin": "unknown"}
        self.assertEqual(s.one("check_run"), row)
        s.deliver("check_run", payload("check_run", check(status="completed", conclusion="success", completed=ELEVEN)))
        self.assertEqual(s.one("check_run"),
                         {**row, "status": "completed", "conclusion": "success", "completedAt": ELEVEN})

    def test_a_name_that_a_stranger_wrote(self):  # row 15
        s = self.start()
        s.deliver("check_run", payload("check_run", check(name="a\x00\x1b[31mb\u202e\u2028\nc \ud800" + "é" * 300)))
        self.assertEqual(s.one("check_run")["name"], "a[31mbc " + "é" * 192)
        self.assertEqual(len(s.wait(f"?table={s.table}&after=0").value["rows"][0]["name"]), 200)

    def test_the_head_of_main(self):  # row 16
        s = self.start()
        self.assertEqual(s.deliver("push", payload("push", push())).value["changed"], 1)
        row = {"kind": "push", "repo": REPO, "head": B, "committedAt": TEN}
        self.assertEqual(s.rows(), [row])
        for name, value in (("a branch", push(C, ref="refs/heads/topic")), ("a tag", push(C, ref="refs/tags/main")),
                            ("another main", push(C, ref="refs/heads/x/main")),
                            ("main deleted", push("0" * 40, deleted=True, head_commit=None))):
            with self.subTest(name):
                a = s.deliver("push", payload("push", value))
                self.assertEqual((a.status, a.value["changed"]), (202, 0))
        self.assertEqual((s.rows(), s.cursor), ([row], 1))
        s.deliver("push", payload("push", push(C), repo=OTHER))  # each repository has its own
        self.assertEqual([r["repo"] for r in s.rows("push")], [REPO, OTHER])

    def test_reviews(self):  # row 17
        s = self.start()
        row = {"kind": "pull_request_review", "repo": REPO, "number": 1, "id": 7, "state": "approved", "commit": A,
               "submittedAt": TEN, "member": True, "origin": "own"}
        s.deliver("pull_request_review", reviewed(review()))
        self.assertEqual(s.one("pull_request_review"), row)
        s.deliver("pull_request_review", reviewed(review(state="dismissed")))
        self.assertEqual(s.one("pull_request_review"), {**row, "state": "dismissed"})
        for n, (association, member) in enumerate((("OWNER", True), ("COLLABORATOR", True), ("CONTRIBUTOR", False),
                                                   ("FIRST_TIME_CONTRIBUTOR", False), ("NONE", False)), 20):
            with self.subTest(association):
                s.deliver("pull_request_review", reviewed(review(n, association=association)))
                self.assertIs(s.rows("pull_request_review")[-1]["member"], member)

    def test_the_ledger_is_not_written(self):  # row 18
        schema = pg.new_schema()
        ledger = open_ledger_on(schema, init=True)
        self.addCleanup(ledger.close)
        ledger.submit([ev("task.resume", TASK, {"basis": "b"}, expect=0)])
        before = ledger.head(), pg.rows(schema)
        self.assertEqual(before[0]["seq"], 1)
        s = self.start(ledger=ledger)
        with mock.patch.object(ledger, "submit", wraps=ledger.submit) as submit, \
                mock.patch.object(ledger, "quote", wraps=ledger.quote) as quote:
            for event, value in (("pull_request", payload("pull_request", pull())),
                                 ("check_run", payload("check_run", check())), ("push", payload("push", push())),
                                 ("pull_request_review", reviewed(review()))):
                self.assertEqual(s.deliver(event, value).status, 202)
            self.assertEqual(s.fill(rest("pull_request", pull(3))).status, 200)
        submit.assert_not_called()
        quote.assert_not_called()
        self.assertEqual((ledger.head(), pg.rows(schema)), before)
        self.assertEqual({r["kind"] for r in s.rows()}, set(I.KINDS))
        # Nothing here asks anyone to do anything: the file has these tables, and none for commands.
        self.assertEqual(sorted(name for name, in s.asked("SELECT name FROM sqlite_master WHERE type = 'table'")),
                         ["deliveries", "meta", "rows"])

    def test_the_module_does_not_know_the_ledger(self):  # row 18
        found = set()
        for node in ast.walk(ast.parse(Path(I.__file__).read_text())):
            if isinstance(node, ast.ImportFrom) and node.level:
                found.add(node.module)
        self.assertEqual(found, {"bundle"})

    def test_pull_requests_from_forks(self):  # row 19
        s = self.start()
        for n, source in enumerate(("stranger/one", None, "example/one-fork", OTHER), 2):
            with self.subTest(source):
                s.deliver("pull_request", payload("pull_request", fork(n, source=source)))
                row = s.rows("pull_request")[-1]
                self.assertEqual((row["number"], row["fork"], row["branch"]), (n, True, None))
        s.deliver("pull_request", payload("pull_request", pull(9, source="EXAMPLE/One")))
        self.assertEqual((s.rows()[-1]["fork"], s.rows()[-1]["branch"]), (False, "topic"))
        s.deliver("check_run", payload("check_run", check(head=B)))
        s.deliver("pull_request_review", reviewed(review(number=2), fork()))
        # of its own pull requests neither
        kept = " ".join(text for text, in s.asked("SELECT value FROM rows"))
        for text in KEPT_NOWHERE:
            self.assertNotIn(text, kept)

    def test_whose_a_check_is(self):  # row 20
        s = self.start()

        def origins():
            return {r["id"]: r["origin"] for r in s.rows("check_run")}

        s.deliver("pull_request", payload("pull_request", pull(1, A)))
        s.deliver("pull_request", payload("pull_request", fork(2, B)))
        for n, head in enumerate((A, B, C), 1):
            s.deliver("check_run", payload("check_run", check(n, head)))
        # head_branch says `main` in all three, which is a name a stranger may give a branch
        self.assertEqual(origins(), {1: "own", 2: "fork", 3: "unknown"})
        s.deliver("push", payload("push", push(C)))  # what came first is told when the head of main arrives
        self.assertEqual(origins(), {1: "own", 2: "fork", 3: "own"})
        s.deliver("pull_request", payload("pull_request", pull(3, B)))  # both an own head and a fork's
        self.assertEqual(origins(), {1: "own", 2: "own", 3: "own"})
        # The head moves on: the checks of the last one stay its own, also when they end.
        s.deliver("pull_request", payload("pull_request", pull(1, D, updated=ELEVEN)))
        s.deliver("check_run", payload("check_run", check(1, A, "completed", "success", completed=ELEVEN)))
        self.assertEqual(origins(), {1: "own", 2: "own", 3: "own"})
        # another repository's pull request with the same head says nothing
        s.deliver("check_run", payload("check_run", check(4, D), repo=OTHER))
        self.assertEqual(origins()[4], "unknown")

    def test_the_last_checks_of_a_head_that_moved_on(self):  # row 20
        s = self.start()
        for n, kind, first, moved in ((10, "push", push(A), push(B, before=A, at=NOON)),
                                      (20, "pull_request", pull(1, C), pull(1, D, updated=ELEVEN))):
            with self.subTest(kind):
                head = I.row_of(kind, REPO, first).ref
                s.deliver(kind, payload(kind, first))
                s.deliver("check_run", payload("check_run", check(n + 1, head)))
                s.deliver(kind, payload(kind, moved))
                s.deliver("check_run", payload("check_run", check(n + 2, head)))
                s.deliver("check_run", payload("check_run", check(n + 3, head), repo=OTHER))  # it says nothing there
                self.assertEqual({r["id"]: r["origin"] for r in s.rows("check_run") if r["head"] == head},
                                 {n + 1: "own", n + 2: "own", n + 3: "unknown"})

    def test_a_check_or_a_review_before_its_pull_request(self):  # row 20
        for value, origin in ((pull(1, A), "own"), (fork(1, A), "fork")):
            with self.subTest(origin), tempfile.TemporaryDirectory() as tmp:
                s = Served(tmp, ledger=Memory())
                try:
                    s.deliver("check_run", payload("check_run", check(5, A)))
                    s.deliver("check_run", payload("check_run", check(6, B)))
                    s.fill(rest("pull_request_review", review()))  # the backfill's brings no pull request
                    self.assertEqual([r["origin"] for r in s.rows()], ["unknown"] * 3)
                    self.assertEqual(s.deliver("pull_request", payload("pull_request", value)).value["changed"], 3)
                    self.assertEqual({r.get("id"): r.get("origin") for r in s.rows()},
                                     {None: None, 5: origin, 6: "unknown", 7: origin})
                    self.assertEqual(s.cursor, 6)
                finally:
                    s.stop()

    def test_whose_a_review_is(self):  # row 20
        s = self.start(ledger=Memory())

        def origins():
            return {r["id"]: r["origin"] for r in s.rows("pull_request_review")}

        s.deliver("pull_request_review", reviewed(review(1, 2), fork()))  # by the pull request it brings
        s.fill(rest("pull_request", fork(3)), rest("pull_request_review", review(2, 3)),
               rest("pull_request_review", review(3, 4)))
        self.assertEqual(origins(), {1: "fork", 2: "fork", 3: "unknown"})
        s.fill(rest("pull_request_review", review(1, 2)))  # the backfill knows less, and takes nothing back
        self.assertEqual(origins()[1], "fork")


class Versions(InboundCase):
    """Which of two versions of one object stays."""

    def both(self, kind, first, second):
        """The run table's (cursor, row) after `first` and then `second`."""
        runs = I.Runs(self.root / f"{uuid.uuid4()}.sqlite3", now=lambda: NOW)
        self.addCleanup(runs.close)
        for value in (first, second):
            runs.deliver(str(uuid.uuid4()), I.row_of(kind, REPO, value))
        got = runs.wait(runs.wait()["table"], 0)
        return got["cursor"], got["rows"][0]

    def test_an_older_one_changes_nothing(self):  # row 21
        done = {"status": "completed", "conclusion": "success", "completed": ELEVEN}
        for name, kind, newer, older in (
                ("a pull request", "pull_request", pull(head=B, updated=ELEVEN), pull(updated=TEN)),
                ("a review", "pull_request_review", review(state="commented", at=ELEVEN), review(at=TEN)),
                ("a check back in the queue", "check_run", check(status="in_progress"), check(started=ELEVEN)),
                ("a check that waits", "check_run", check(status="in_progress"), check(status="waiting")),
                ("a check that runs again", "check_run", check(**done), check(status="in_progress", started=NOON)),
                ("a check that ended before", "check_run", check(**done),
                 check(status="completed", conclusion="failure", completed=TEN)),
                ("the head of main", "push", push(B, before=A, at=ELEVEN), push(C, before=A, at=TEN)),
                ("merged is for good", "pull_request", pull(state="closed", closed=TEN, merged_at=TEN), pull()),
                ("so is dismissed", "pull_request_review", review(state="dismissed"), review())):
            with self.subTest(name):
                cursor, row = self.both(kind, newer, older)
                self.assertEqual(cursor, 1)
                self.assertEqual(self.both(kind, newer, newer), (1, row))
                self.assertEqual(self.both(kind, older, newer)[1], {**row, "cursor": 2})

    def test_of_one_moment_the_later_to_arrive_stays(self):
        for name, kind, first, second in (
                ("a pull request", "pull_request", pull(), pull(head=B)),
                ("a review", "pull_request_review", review(), review(state="commented")),
                ("a check", "check_run", check(), check(status="waiting")),
                ("the head of main", "push", push(B), push(C))):
            with self.subTest(name):
                for one, two in ((first, second), (second, first)):
                    cursor, row = self.both(kind, one, two)
                    self.assertEqual((cursor, row), (2, {"kind": kind, "cursor": 2, **I.row_of(kind, REPO, two).value}))

    def test_a_push_that_says_which_head_it_moved(self):
        # The new head's commit is older than the last one's: a force push, or a branch made on a slow clock.
        self.assertEqual(self.both("push", push(B, at=NOON), push(C, before=B, at=TEN))[1]["head"], C)

    def test_the_same_head_at_another_time_is_no_change(self):
        cursor, row = self.both("push", push(B, at=TEN), push(B, at=NOON))
        self.assertEqual((cursor, row["committedAt"]), (1, TEN))

    def test_a_pull_request_of_which_only_the_time_changed(self):
        cursor, row = self.both("pull_request", pull(updated=TEN), pull(updated=NOON))
        self.assertEqual((cursor, row["cursor"], row["updatedAt"]), (1, 1, NOON))
        self.assertEqual(self.both("pull_request", pull(updated=NOON), pull(updated=TEN))[1]["updatedAt"], NOON)

    def test_a_delivery_and_the_backfill_give_one_row(self):  # what rows 24 to 29 rest on
        completed = check(status="completed", conclusion="success", completed=ELEVEN)
        merged = pull(state="closed", closed=ELEVEN, merged_at=ELEVEN, merge=C, updated=ELEVEN)
        for name, event, value, brings in (
                ("open", "pull_request", pull(), {}), ("of a fork", "pull_request", fork(), {}),
                ("of a fork that is gone", "pull_request", fork(source=None), {}),
                ("merged", "pull_request", merged, {}),
                ("a check", "check_run", completed, {}), ("the head", "push", push(), {}),
                ("a review", "pull_request_review", review(), {"pull_request": pull()})):
            for delivery_first in (True, False):
                with self.subTest(name, delivery_first=delivery_first), tempfile.TemporaryDirectory() as tmp:
                    s = Served(tmp, ledger=Memory())
                    try:
                        if brings:  # whose it is, the backfill's review learns from the table
                            s.fill(rest("pull_request", pull()))
                        before = s.cursor
                        sides = [lambda: s.deliver(event, payload(event, value, **brings)),
                                 lambda: s.fill(rest(event, value))]
                        first, second = sides if delivery_first else sides[::-1]
                        self.assertIn(first().status, (200, 202))
                        row = s.rows(event)
                        self.assertEqual((len(row), s.cursor), (1, before + 1))
                        self.assertEqual(second().value["changed"], 0)
                        self.assertEqual((s.rows(event), s.cursor), (row, before + 1))
                    finally:
                        s.stop()


class Expiry(InboundCase):
    def test_rows_that_are_deleted_after_30_days(self):
        s = self.start(ledger=Memory())
        s.fill(rest("pull_request", pull(1)), rest("pull_request", pull(2, state="closed", closed=TEN, updated=TEN)),
               rest("push", push()), rest("check_run", check()), rest("pull_request_review", review(9)))
        cursor, table = s.cursor, s.table
        s.now.t = NOW + 29 * DAY
        s.fill(rest("check_run", check(6)), rest("pull_request", pull(1, updated=ELEVEN)))
        self.assertEqual(len(s.rows()), 6)
        s.now.t = NOW + 30 * DAY
        s.fill()
        self.assertEqual({(r["kind"], r.get("number"), r.get("id")) for r in s.rows()},
                         {("pull_request", 1, None), ("push", None, None), ("check_run", None, 6)})
        self.assertEqual((s.cursor, s.table), (cursor + 1, table))  # one for the check, none for what went

    def test_of_those_that_ended_the_pages_read_the_last_day_s_alone(self):
        runs = I.Runs(self.root / "runs.sqlite", now=Clock(NOW))
        self.addCleanup(runs.close)
        runs.fill([I.row_of(I.PULL, REPO, make(n, state="closed", closed=at, updated=at)) for n, at, make in (
            (1, TEN, pull), (2, "2026-12-23T12:00:01Z", pull), (3, "2026-12-23T12:00:00Z", pull),
            (4, "2026-12-01T00:00:00Z", pull), (5, NOON, fork))])
        with mock.patch.object(I.json, "loads", wraps=json.loads) as parsed:
            work = runs.open_work()
        self.assertEqual([p["number"] for p in work["ended"]], [1, 2])
        self.assertEqual((work["pulls"], work["forks"], parsed.call_count), ([], [], 3))  # and the fork's, to know it

    def test_a_pull_request_closed_long_ago_does_not_come_and_go(self):
        s = self.start(ledger=Memory())
        s.now.t = NOW + 40 * DAY
        old = rest("pull_request", pull(2, state="closed", closed=TEN, updated=TEN))
        self.assertEqual((s.fill(old).value["changed"], s.rows()), (0, []))
        # one the table still has as open is closed, though, before it goes
        s.fill(rest("pull_request", pull(2, updated="2026-12-24T09:00:00Z")))
        self.assertEqual(s.fill(old).value["changed"], 1)
        self.assertEqual(s.one("pull_request")["state"], "closed")


# --- the upload port's two paths ----------------------------------------------------------------

class Backfill(InboundCase):
    def test_the_answer_and_one_transaction(self):
        s = self.start(ledger=Memory())
        a = s.fill(rest("check_run", check()), rest("pull_request", pull()), rest("push", push(), repo=OTHER))
        # the check comes after its pull request whatever the order, so it is written once
        self.assertEqual((a.status, a.value), (200, {"table": s.table, "cursor": 3, "changed": 3}))
        self.assertEqual(s.one("check_run")["origin"], "own")
        self.assertEqual(s.fill().value, {"table": s.table, "cursor": 3, "changed": 0})
        bad = rest("pull_request", pull(5))
        del bad["value"]["head"]["sha"]
        a = s.fill(rest("pull_request", pull(4)), bad)
        self.assertEqual((a.status, a.value), (400, {"error": "row 2: head.sha is missing"}))
        self.assertEqual(s.cursor, 3)

    def test_only_the_ledger_token(self):
        s = self.start(ledger=Memory())
        for token in (TOKEN, LEDGER_TOKEN + "x", ""):
            self.assertEqual(s.fill(rest("push", push()), token=token).status, 401)
        a = s.call(s.upload, "GET", I.ROWS, headers={"Authorization": f"Bearer {LEDGER_TOKEN}"})
        self.assertEqual((a.status, a.headers["allow"]), (405, "POST"))
        self.assertEqual(s.cursor, 0)

    def test_limits_and_form(self):
        s = self.start(ledger=Memory())
        self.assertEqual((I.MAX_ROWS, I.MAX_BODY), (500, 1 << 20))
        rows = [rest("check_run", check(n)) for n in range(1, 502)]
        self.assertEqual(s.fill(*rows).status, 413)
        self.assertEqual(s.fill(*rows[:500]).value["changed"], 500)
        head = f"POST {I.ROWS} HTTP/1.1\r\nHost: a\r\nAuthorization: Bearer {LEDGER_TOKEN}\r\n"
        for line, status in ((f"Content-Length: {I.MAX_BODY + 1}", b" 413 "), ("Transfer-Encoding: chunked", b" 411 ")):
            self.assertIn(status, rest_of(s.connect(f"{head}{line}\r\n\r\n".encode(), s.upload)))
        good = rest("push", push())
        for body in (b"", b"[]", b"{}", b'{"rows": {}}', b'{"rows": [], "more": 1}',
                     *(json.dumps({"rows": [row]}).encode() for row in (
                         1, {**good, "x": 1}, {**good, "kind": "issues"}, {**good, "kind": ["push"]},
                         {**good, "value": None}, {**good, "repo": 1}, {**good, "repo": "example/three"},
                         {"kind": "push", "repo": REPO}))):
            with self.subTest(body[:80]):
                a = s.call(s.upload, "POST", I.ROWS, body, {"Authorization": f"Bearer {LEDGER_TOKEN}"})
                self.assertEqual(a.status, 400)
        self.assertEqual(s.cursor, 500)

    def test_before_the_webhook_is_set_up(self):  # the server's part of row 33
        s = self.start(ledger=Memory(), secret=None)
        self.assertIsNone(s.hooks)
        self.assertEqual(s.fill(rest("push", push())).value["changed"], 1)
        self.assertEqual(s.wait(f"?table={s.table}&after=0").value["rows"][0]["head"], B)

    def test_without_a_list_or_without_a_ledger(self):
        s = self.start(ledger=Memory(), secret=None, repos=None)
        self.assertEqual(s.fill(rest("push", push())).status, 404)
        self.assertEqual(s.wait().value, {"table": s.table, "cursor": 0})
        s.stop()
        s = self.start()
        self.assertEqual(s.fill(rest("push", push())).status, 404)
        self.assertEqual(s.wait(token=LEDGER_TOKEN).status, 401)
        self.assertEqual(s.wait().status, 200)

    def test_a_server_without_a_run_table(self):
        (self.root / "index.html").write_text("<!doctype html><title>atlas</title>")
        pages, upload = make_servers(Site(self.root), Store(self.root / "volume"), TOKEN, COMMIT, port=0, upload_port=0)
        threading.Thread(target=upload.serve_forever, args=(0.02,), daemon=True).start()
        try:
            c = http.client.HTTPConnection("127.0.0.1", upload.server_port, timeout=LIMIT)
            c.request("GET", I.WAIT, headers={"Authorization": f"Bearer {TOKEN}"})
            self.assertEqual(c.getresponse().status, 404)
            c.close()
        finally:
            upload.shutdown()
            upload.server_close()
            pages.server_close()


class Waiting(InboundCase):
    def test_rows_that_are_there_and_rows_that_come(self):
        s = self.start(ledger=Memory())
        a = s.wait()
        self.assertEqual((a.status, a.headers["cache-control"]), (200, "no-store"))
        self.assertEqual(a.value, {"table": s.table, "cursor": 0})
        self.assertRegex(s.table, r"^[0-9a-f]{16}$")
        s.deliver("pull_request", payload("pull_request", pull()))
        row = {"kind": "pull_request", "cursor": 1, "repo": REPO, "number": 1, "state": "open", "head": A,
               "branch": "topic", "fork": False, "updatedAt": TEN, "closedAt": None, "mergeCommit": None, **NO_LINES}
        self.assertEqual(s.wait(f"?table={s.table}&after=0").value,
                         {"table": s.table, "cursor": 1, "rows": [row], "more": False})
        held = [s.held(f"?table={s.table}&after=1&timeout=60", token=token) for token in (TOKEN, LEDGER_TOKEN)]
        s.deliver("push", payload("push", push()))
        for f in held:  # every one who waits, not only one of them
            got = f.result(LIMIT).value
            self.assertEqual((got["cursor"], [r["kind"] for r in got["rows"]], got["more"]), (2, ["push"], False))

    def test_the_kinds_asked_for(self):
        s = self.start()
        f = s.held(f"?table={s.table}&after=0&kinds=push,pull_request&timeout=60")
        s.deliver("check_run", payload("check_run", check(1)))
        s.deliver("check_run", payload("check_run", check(2)))
        self.assertFalse(f.done())
        s.deliver("push", payload("push", push()))
        got = f.result(LIMIT).value
        self.assertEqual((got["cursor"], [r["cursor"] for r in got["rows"]]), (3, [3]))
        s.deliver("check_run", payload("check_run", check(3)))
        got = s.wait(f"?table={s.table}&after=3&kinds=push&timeout=0").value  # past the checks it did not ask for
        self.assertEqual(got, {"table": s.table, "cursor": 4, "rows": [], "more": False})

    def test_nothing_new(self):
        waited = []

        def waiter(cond, predicate, timeout):
            waited.append(timeout)
            return predicate()

        s = self.start(waiter=waiter)
        for query in ("", "&timeout=60", "&timeout=0"):
            self.assertEqual(s.wait(f"?table={s.table}&after=0{query}").value,
                             {"table": s.table, "cursor": 0, "rows": [], "more": False})
        self.assertEqual(waited, [25, 60])

    def test_more_than_500_rows(self):
        s = self.start(ledger=Memory())
        for first in (1, 301):
            s.fill(*(rest("check_run", check(n)) for n in range(first, first + 300)))
        got = s.wait(f"?table={s.table}&after=0").value
        self.assertEqual((len(got["rows"]), got["cursor"], got["more"]), (500, 500, True))
        got = s.wait(f"?table={s.table}&after=500").value
        self.assertEqual((len(got["rows"]), got["cursor"], got["more"]), (100, 600, False))

    def test_another_table_or_a_cursor_it_never_had(self):
        s = self.start(waiter=times_out)
        s.deliver("push", payload("push", push()))
        for query in (f"?table={'0' * 16}&after=0", f"?table={s.table}&after=2"):
            self.assertEqual(s.wait(query + "&timeout=60").value, {"table": s.table, "cursor": 1, "reset": True})

    def test_refusals(self):
        s = self.start(ledger=Memory())
        t = f"table={s.table}"
        for query in (f"?{t}", "?after=0", f"?{t}&after=", f"?{t}&after=-1", f"?{t}&after=+1", f"?{t}&after={'9' * 17}",
                      "?table=x&after=0", f"?{t}&after=0&timeout=61", f"?{t}&after=0&timeout=x", f"?{t}&after=0&kinds=",
                      f"?{t}&after=0&kinds=push,issues", f"?{t}&after=0&after=1", f"?{t}&after=0&x=1"):
            with self.subTest(query):
                self.assertEqual(s.wait(query).status, 400)
        self.assertEqual(s.wait(token="x" * 40).status, 401)
        for method in ("POST", "HEAD", "DELETE"):
            a = s.wait(method=method)
            self.assertEqual((a.status, a.headers["allow"]), (405, "GET"))

    def test_a_server_that_stops(self):
        s = self.start(ledger=Memory())
        table = s.table
        s.deliver("push", payload("push", push()))
        held = [s.held(f"?table={table}&after=1&timeout=60") for _ in range(3)]
        s.inbound.close()
        for f in held:  # at once, and the reader goes on from where it was
            a = f.result(LIMIT)
            self.assertEqual(a.value, {"table": table, "cursor": 1, "rows": [], "more": False})
            self.assertEqual(a.headers["connection"], "close")
        for a in (s.wait(), s.fill(rest("push", push(C))), s.deliver("push", payload("push", push(C)))):
            self.assertEqual((a.status, a.headers["retry-after"]), (503, "5"))


# --- a table that fails -------------------------------------------------------------------------

class Failing(InboundCase):
    def assert_refused(self, s, status=503):
        """Both ways to write are refused, with the id not taken; returns the delivery to send again."""
        ident, value = str(uuid.uuid4()), payload("push", push(C, before=B, at=NOON))
        for a in (s.deliver("push", value, ident), s.fill(rest("pull_request", pull(8)))):
            self.assertEqual((a.status, set(a.value)), (status, {"error"}))
        return lambda: s.deliver("push", value, ident)

    def test_a_file_that_is_damaged_at_the_start(self):
        s = self.start(ledger=Memory())
        s.deliver("push", payload("push", push()))
        table = s.table
        s.stop()
        good = s.file.read_bytes()
        with contextlib.closing(sqlite3.connect(self.root / "other.sqlite3")) as db:
            db.execute("CREATE TABLE x (y)")
            db.commit()
        for name, data in (("no database", b"garbage" * 5000), ("half of one", good[:len(good) // 2]),
                           ("another's", (self.root / "other.sqlite3").read_bytes()),
                           ("a column is missing", good.replace(b"TABLE meta (id", b"TABLE meta (ix")),
                           ("its name is no text", good.replace(table.encode(), b"\xff" * len(table))),
                           ("its schema is no text", good.replace(b"CREATE TABLE rows", b"CREATE \xffABLE rows"))):
            with self.subTest(name):
                self.assertNotEqual(data, good)
                s.file.write_bytes(data)
                s = self.start(ledger=Memory())
                self.assertNotEqual(s.table, table)
                self.assertEqual((s.cursor, s.rows()), (0, []))
                self.assertEqual(len([line for line in s.logs if "a new one takes its place" in line]), 1)
                self.assertEqual(s.wait(f"?table={table}&after=1").value,
                                 {"table": s.table, "cursor": 0, "reset": True})
                self.assertEqual(s.deliver("push", payload("push", push())).value["changed"], 1)
                self.assertEqual(s.call(s.pages, "GET", "/", headers=USER).status, 200)
                s.stop()
        self.assert_pages_and_uploads_work(self.start())

    def test_a_good_file_is_kept_over_a_restart(self):
        s = self.start()
        s.deliver("push", payload("push", push()))
        before = s.table, s.cursor, s.rows()
        s.stop()
        s = self.start()
        self.assertEqual((s.table, s.cursor, s.rows(), s.logs), (*before, []))

    def test_a_good_file_that_cannot_be_opened_stays(self):
        s = self.start()
        s.deliver("push", payload("push", push()))
        before = s.table, s.cursor, s.rows()
        s.stop()
        good = s.file.read_bytes()
        for name in ("BUSY", "LOCKED", "FULL", "CANTOPEN", "PERM", "READONLY", "IOERR", "IOERR_SHMSIZE"):
            with self.subTest(name):
                e = sqlite3.OperationalError("not the file's fault")
                e.sqlite_errorcode, e.sqlite_errorname = getattr(sqlite3, f"SQLITE_{name}"), f"SQLITE_{name}"
                with mock.patch.object(I.sqlite3, "connect", side_effect=e):
                    s = self.start()
                self.assertEqual(s.logs, [f"inbound: the run table cannot be opened (SQLITE_{name})"])
                self.assertEqual((s.wait().status, s.file.read_bytes() == good), (503, True))
                s.clock.t += I.RETRY
                self.assertEqual((s.table, s.cursor, s.rows()), before)
                s.stop()

    def test_an_index_that_is_damaged(self):
        s = self.start()
        s.deliver("check_run", payload("check_run", check()))
        table = s.table
        s.stop()
        with contextlib.closing(sqlite3.connect(s.file)) as db:
            size, = db.execute("PRAGMA page_size").fetchone()
            root, = db.execute("SELECT rootpage FROM sqlite_master WHERE name = 'rows_expires'").fetchone()
        data = bytearray(s.file.read_bytes())
        # The index's one page, now with no entry: well formed, and not what the table says.
        data[(root - 1) * size:root * size] = b"\x0a\0\0\0\0" + (size & 0xffff).to_bytes(2, "big") + bytes(size - 7)
        s.file.write_bytes(data)
        s = self.start()
        self.assertNotEqual(s.table, table)
        self.assertEqual(s.deliver("check_run", payload("check_run", check())).value["changed"], 1)

    def test_what_is_answered_is_on_the_disk(self):
        s = self.start()
        settings = [s.runs._db.execute(f"PRAGMA {name}").fetchone()[0] for name in ("journal_mode", "synchronous")]
        self.assertEqual(settings, ["wal", 2])  # 2: FULL

    def test_two_servers_that_make_the_file(self):
        path, first, real = self.root / "both.sqlite3", [], sqlite3.connect

        class Late(sqlite3.Connection):
            """The connection of a server that found no tables, while another one makes them."""

            def execute(self, sql, *args):
                if sql == "BEGIN IMMEDIATE" and not first:
                    first.append(None)
                    first[0] = I.Runs(path)
                return super().execute(sql, *args)

        with mock.patch.object(I.sqlite3, "connect", lambda *args, **kw: real(*args, factory=Late, **kw)):
            second = I.Runs(path)
        with contextlib.closing(first[0]), contextlib.closing(second):
            self.assertEqual(second.wait(), first[0].wait())

    def test_two_servers_on_one_file(self):  # while one takes over from the other
        s = self.start()
        with contextlib.closing(I.Runs(s.file, now=s.now)) as other:
            s.deliver("check_run", payload("check_run", check(1)))
            other.fill([I.row_of("check_run", REPO, check(2))])
            s.deliver("check_run", payload("check_run", check(3)))
        self.assertEqual(s.asked("SELECT key, cursor FROM rows ORDER BY key"), [(1, 1), (2, 2), (3, 3)])
        self.assertEqual([r["id"] for r in s.wait(f"?table={s.table}&after=1").value["rows"]], [2, 3])

    def test_the_log_is_copied_beside_the_commits(self):
        s, go_on, copied, copy = self.start(), threading.Event(), threading.Semaphore(0), I.Runs._copy_log
        self.addCleanup(go_on.set)

        def in_the_file():  # as it is without the log
            with contextlib.closing(sqlite3.connect(f"{s.file.as_uri()}?immutable=1", uri=True)) as db:
                return db.execute("SELECT count(*) FROM rows").fetchone()[0]

        log = Path(f"{s.file}-wal")
        copy(s.runs)  # the empty tables
        with (mock.patch.object(I, "LOGGED", 30),
              mock.patch.object(I.Runs, "_copy_log", lambda runs: (go_on.wait(LIMIT), copy(runs), copied.release()))):
            for n in range(1, 10):
                s.deliver("check_run", payload("check_run", check(n)))
            self.assertFalse(copied.acquire(blocking=False))
            self.assertEqual(in_the_file(), 0)
            for n in (10, 11):  # the copy begins after the first of them, and neither waits for it
                self.assertEqual(s.deliver("check_run", payload("check_run", check(n))).status, 202)
            self.assertEqual((copied.acquire(blocking=False), in_the_file()), (False, 0))
            go_on.set()
            self.assertTrue(copied.acquire(timeout=LIMIT))
        self.assertEqual(in_the_file(), 11)
        size = log.stat().st_size
        s.deliver("check_run", payload("check_run", check(12)))  # begins the log anew
        self.assertEqual((log.stat().st_size, len(s.rows())), (size, 12))

    def test_a_log_that_cannot_be_copied(self):
        s, real, started = self.start(), sqlite3.connect, threading.Semaphore(0)

        def connect(*args, **kw):
            if "uri" not in kw:
                return real(*args, **kw)
            started.release()
            raise sqlite3.OperationalError("unable to open database file")

        with mock.patch.object(I, "LOGGED", 6), mock.patch.object(I.sqlite3, "connect", connect):
            for n in range(1, 5):  # what is stored stays so, and it is tried again
                self.assertEqual(s.deliver("check_run", payload("check_run", check(n))).status, 202)
                self.assertEqual(started.acquire(timeout=LIMIT if n % 2 == 0 else 0), n % 2 == 0)
        self.assertEqual([r["id"] for r in s.rows()], [1, 2, 3, 4])
        s.runs._copy_log()
        self.assertEqual(s.logs[:1], ["inbound: the run table's log was not copied (OperationalError)"])

    def test_how_large_the_log_gets(self):
        # Nothing copies it but SQLite itself, within a commit.
        with mock.patch.object(I, "LOG_PAGES", 100), mock.patch.object(I.Runs, "_copy_log"):
            s, most, log = self.start(), 0, Path(f"{self.root / 'volume' / I.FILE}-wal")
            for n in range(1, 301):
                s.runs.deliver(str(uuid.uuid4()), I.row_of("check_run", REPO, check(n)))
                most = max(most, log.stat().st_size)
        self.assertEqual(len(s.rows()), 300)
        page = 4096 + 24  # with its head in the log
        self.assertTrue(100 * page < most < 120 * page, most / page)
        self.assertEqual(I.LOG_PAGES * page // 10**6, 41)

    def test_a_table_that_is_replaced_while_its_log_is_copied(self):
        # The last connection to a file deletes the log by its name: not when that is another file's by then.
        s, real = self.start(), sqlite3.connect
        s.deliver("check_run", payload("check_run", check(1)))

        class Meanwhile(sqlite3.Connection):
            def execute(self, sql, *args):
                got = super().execute(sql, *args)
                if "checkpoint" in sql:
                    s.runs._release()
                    for suffix in ("-wal", "-shm", ""):
                        Path(f"{s.file}{suffix}").unlink()
                    s.runs._open()
                    s.runs.deliver(str(uuid.uuid4()), I.row_of("check_run", REPO, check(2)))
                return got

        def connect(*args, **kw):
            return real(*args, factory=Meanwhile if "uri" in kw else sqlite3.Connection, **kw)

        with mock.patch.object(I.sqlite3, "connect", connect):
            s.runs._copy_log()
        self.assertEqual(s.asked("SELECT key FROM rows"), [(2,)])

    def test_a_file_that_cannot_be_made(self):
        (self.root / "volume" / I.FILE / "x").mkdir(parents=True)
        s = self.start(ledger=Memory())
        self.assert_refused(s)
        self.assertEqual((s.wait().status, s.wait().headers["retry-after"]), (503, "5"))
        self.assertEqual(s.call(s.hooks, "GET", "/api/health").status, 200)
        self.assert_pages_and_uploads_work(s)
        (self.root / "volume" / I.FILE / "x").rmdir()
        (self.root / "volume" / I.FILE).rmdir()
        self.assertEqual(s.wait().status, 503)  # not tried again before its time
        s.clock.t += I.RETRY
        self.assertEqual(s.wait().status, 200)

    def test_a_write_that_fails_takes_nothing(self):
        s = self.start(ledger=Memory())
        s.deliver("push", payload("push", push()))
        held = s.held(f"?table={s.table}&after=1&timeout=60")
        s.runs._db.execute("PRAGMA query_only = ON")
        again = self.assert_refused(s)
        self.assertEqual(held.result(LIMIT).status, 503)
        self.assert_pages_and_uploads_work(s)
        s.clock.t += I.RETRY
        self.assertEqual(again().value, {"ok": True, "changed": 1})
        self.assertEqual((s.one("push")["head"], s.cursor), (C, 2))

    def test_a_disk_that_is_full(self):
        s = self.start(ledger=Memory())
        s.deliver("push", payload("push", push()))
        pages, = s.runs._db.execute("PRAGMA page_count").fetchone()
        s.runs._db.execute(f"PRAGMA max_page_count = {pages}")
        # more than the pages there are can take
        a = s.fill(*(rest("check_run", check(n, name="x" * 200)) for n in range(1, 501)))
        self.assertEqual((a.status, "disk is full" in a.value["error"]), (507, True))
        self.assertEqual((s.cursor, s.rows("check_run")), (1, []))
        s.runs._db.execute("PRAGMA max_page_count = 1000000")
        self.assertEqual(s.fill(rest("check_run", check())).value["changed"], 1)

    def test_a_file_that_is_damaged_while_it_is_used(self):
        s = self.start()
        s.deliver("push", payload("push", push()))
        table = s.table
        real = s.runs._db

        class Broken:
            """The connection, of which every write finds the file damaged."""
            in_transaction = False

            def execute(self, sql, *args):
                if sql.startswith("BEGIN"):
                    e = sqlite3.DatabaseError("database disk image is malformed")
                    e.sqlite_errorcode, e.sqlite_errorname = sqlite3.SQLITE_CORRUPT, "SQLITE_CORRUPT"
                    raise e
                return real.execute(sql, *args)

            def close(self):
                real.close()

        s.runs._db = Broken()
        self.assertEqual(s.deliver("push", payload("push", push(C))).status, 503)
        self.assertEqual(s.logs, ["inbound: the run table failed (SQLITE_CORRUPT)", f"hooks refused 503 {I.UNUSABLE}"])
        s.file.write_bytes(b"garbage" * 5000)
        s.clock.t += I.RETRY
        self.assertEqual(s.deliver("push", payload("push", push(C))).value["changed"], 1)
        self.assertNotEqual(s.table, table)


# --- several at once ----------------------------------------------------------------------------

class Together(InboundCase):
    """Deliveries that come while another transaction is written are stored in one (`Runs.deliver`)."""

    def gather(self, s, *given, meanwhile=lambda: None):
        """The answers to the deliveries `given`, each (event, value) or (event, value, id): all of them wait for the
        table, in this order, when `meanwhile` is called and the table is let go. Also how many COMMITs that took."""
        came, statements = threading.Semaphore(0), []

        class Coming(deque):
            def append(self, one):
                super().append(one)
                came.release()

        with ThreadPoolExecutor(len(given)) as pool, s.runs._cond:
            s.runs._coming = Coming()
            s.runs._db.set_trace_callback(statements.append)
            answers = []
            for one in given:
                answers.append(pool.submit(s.deliver, *one))
                self.assertTrue(came.acquire(timeout=LIMIT))
            meanwhile()
        return [a.result(LIMIT) for a in answers], statements.count("COMMIT")

    @staticmethod
    def checks(*idents):
        return [("check_run", payload("check_run", check(n))) for n in idents]

    def test_all_that_wait_go_together(self):
        # More than there are places for bodies: a place is given back before the disk is waited for.
        s = self.start()
        held = s.held(f"?table={s.table}&after=0&timeout=60")
        numbers = range(1, I.READERS + 5)
        answers, commits = self.gather(s, *self.checks(*numbers), meanwhile=lambda: self.assertFalse(held.done()))
        self.assertEqual([(a.status, a.value) for a in answers], [(202, {"ok": True, "changed": 1})] * len(numbers))
        self.assertEqual(commits, 1)
        # In the order they came, and nobody is told of a part of them.
        self.assertEqual([(r["id"], r["cursor"]) for r in held.result(LIMIT).value["rows"]], [(n, n) for n in numbers])

    def test_one_alone_waits_for_no_other(self):
        s, statements = self.start(), []
        s.runs._db.set_trace_callback(statements.append)
        for n in range(1, 4):  # each is answered before the next is sent
            self.assertEqual(s.deliver(*self.checks(n)[0]).status, 202)
            self.assertEqual(statements.count("COMMIT"), n)

    def test_an_id_that_came_before(self):
        s, (one, two) = self.start(), [str(uuid.uuid4()) for _ in range(2)]
        new, again = {"ok": True, "changed": 1}, {"ok": True, "duplicate": True}
        first, second = self.checks(1, 2)
        self.assertEqual([(a.status, a.value) for a in self.gather(s, (*first, one), (*first, one))[0]],
                         [(202, new), (202, again)])  # in the same transaction
        self.assertEqual([(a.status, a.value) for a in self.gather(s, (*second, one), (*second, two))[0]],
                         [(202, again), (202, new)])  # in one before
        self.assertEqual((s.cursor, s.deliveries()), (2, sorted((one, two))))

    def test_one_that_fails_takes_back_itself_alone(self):
        s, idents, put = self.start(), [str(uuid.uuid4()) for _ in range(3)], I._Change.put
        given = [(*one, ident) for one, ident in zip(self.checks(1, 2, 3), idents)]

        def fails(change, row):
            put(change, row)
            if row.key == 2:
                raise ValueError("a bug")

        with mock.patch.object(I._Change, "put", fails):
            answers, commits = self.gather(s, *given)
        self.assertEqual(([a.status for a in answers], commits), ([202, 500, 202], 1))
        self.assertEqual(([r["id"] for r in s.rows()], s.cursor), ([1, 3], 2))
        self.assertEqual(s.deliveries(), sorted((idents[0], idents[2])))
        self.assertEqual(s.deliver(*given[1]).value, {"ok": True, "changed": 1})  # sent again, it counts

    def test_one_that_fails_leaves_those_who_wait_waiting(self):
        s, put = self.start(), I._Change.put

        def fails(change, row):
            put(change, row)
            if row.kind == I.CHECK:
                raise ValueError("a bug")

        with mock.patch.object(I._Change, "put", fails):
            answers, _ = self.gather(s, ("push", payload("push", push())), *self.checks(1))
        self.assertEqual([a.status for a in answers], [202, 500])
        held = s.held(f"?table={s.table}&after=1&kinds=check_run&timeout=60")  # it does wait
        s.deliver(*self.checks(2)[0])
        self.assertEqual([r["id"] for r in held.result(LIMIT).value["rows"]], [2])

    def test_one_that_was_left_out_is_not_said_to_be_stored(self):
        with mock.patch.object(I.Runs, "_take"):
            self.assertEqual([a.status for a in self.gather(self.start(), *self.checks(1, 2))[0]], [500, 500])

    def test_a_transaction_that_fails_is_nobodys(self):
        errors = ((sqlite3.SQLITE_IOERR_FSYNC, "SQLITE_IOERR_FSYNC", 503, I.RETRY), (sqlite3.SQLITE_FULL, "SQLITE_FULL", 507, 0))
        # At the end, or at a statement of the second of the three.
        for at, (where, nth) in enumerate((("COMMIT", 1), ("INSERT INTO deliveries", 2))):
            for more, (code, name, status, later) in enumerate(errors):
                with self.subTest(name, where=where):
                    s, at_least = self.start(), 100 * at + 10 * more
                    before = s.cursor, s.rows(), s.deliveries()
                    given = [(*one, str(uuid.uuid4())) for one in self.checks(*(at_least + n for n in (1, 2, 3)))]
                    s.runs._db = self.failing(s.runs._db, where, nth, code, name)
                    self.assertEqual([a.status for a in self.gather(s, *given)[0]], [status] * 3)
                    s.clock.t += later
                    self.assertEqual((s.cursor, s.rows(), s.deliveries()), before)
                    # The next ones are stored as ever, and so are those three when they are sent again.
                    for some in (self.checks(at_least + 4, at_least + 5), given):
                        self.assertEqual([(a.status, a.value) for a in self.gather(s, *some)[0]],
                                         [(202, {"ok": True, "changed": 1})] * len(some))
                    self.assertEqual([r["id"] - at_least for r in s.rows()[-5:]], [4, 5, 1, 2, 3])

    @staticmethod
    def failing(real, where, nth, code, name):
        """The connection `real`, on which the `nth` statement that begins with `where` fails."""
        class Failing:
            seen = 0

            def __getattr__(self, name):
                return getattr(real, name)

            def execute(self, sql, *args):
                self.seen += sql.startswith(where)
                if sql.startswith(where) and self.seen == nth:
                    e = sqlite3.OperationalError("not written")
                    e.sqlite_errorcode, e.sqlite_errorname = code, name
                    raise e
                return real.execute(sql, *args)

        return Failing()

    def test_the_table_closes_while_some_wait(self):
        s = self.start()
        answers, commits = self.gather(s, *self.checks(1, 2, 3), meanwhile=s.runs.close)
        self.assertEqual([(a.status, a.value["error"], a.headers["retry-after"]) for a in answers],
                         [(503, "the server is stopping", "5")] * 3)
        self.assertEqual((commits, s.deliveries()), (0, []))

    def test_two_servers_while_one_takes_over(self):
        s = self.start()
        with contextlib.closing(I.Runs(s.file, now=s.now)) as other:
            def writes(first):
                for n in range(first, first + 20):
                    other.deliver(str(uuid.uuid4()), I.row_of("check_run", REPO, check(n)))

            with ThreadPoolExecutor(1) as pool:
                writing = pool.submit(writes, 100)
                for n in range(1, 21, 5):
                    answers, _ = self.gather(s, *self.checks(*range(n, n + 5)))
                    self.assertEqual({a.status for a in answers}, {202})
                writing.result(LIMIT)
        self.assertEqual([cursor for cursor, in s.asked("SELECT cursor FROM rows ORDER BY cursor")], list(range(1, 41)))


# --- a port that anyone can reach ---------------------------------------------------------------

class Strangers(InboundCase):
    def test_a_body_that_comes_byte_by_byte(self):
        s = self.start()
        c = s.connect(head_of(1000) + b"{")
        self.assertTrue(s.reading.acquire(timeout=LIMIT))
        self.assertTrue(s.clock.read.acquire(timeout=LIMIT))  # it waits for the next bytes, with time left
        s.clock.t += I.READ_SECONDS
        c.sendall(b" ")
        self.assertIn(b" 408 ", rest_of(c))
        self.assertEqual(s.deliver("push", payload("push", push())).status, 202)

    def test_headers_that_come_byte_by_byte(self):
        s = self.start()
        c = s.connect(b"POST /git")
        for _ in range(2):  # when the connection began, and before the first bytes
            self.assertTrue(s.clock.read.acquire(timeout=LIMIT))
        s.clock.t += I.READ_SECONDS
        c.sendall(b"h")
        self.assertEqual(rest_of(c), b"")

    def test_headers_without_an_end(self):
        s = self.start()
        # Each as much as the server takes and not a byte more, so that its answer is not lost in a reset.
        first = b"POST /github HTTP/1.1\r\n"
        lines = b"".join(b"x: " + b"x" * 1019 + b"\r\n" for _ in range(I.MAX_HEAD >> 10))
        self.assertIn(b" 431 ", rest_of(s.connect((first + lines)[:I.MAX_HEAD])))
        self.assertIn(b" 414 ", rest_of(s.connect(b"GET /" + b"x" * ((64 << 10) - 4))))
        self.assertEqual(s.deliver("push", payload("push", push()), **{"X-Other": "x" * 60000}).status, 202)

    def test_what_strangers_can_make_the_server_hold(self):
        s = self.start()
        self.assertEqual((s.hooks._free._value, s.inbound._slots._value), (I.CONNECTIONS, I.READERS))
        self.assertLessEqual(I.CONNECTIONS * I.MAX_HEAD + I.READERS * I.MAX_DELIVERY, 24 << 20)

    def test_too_many_bodies_at_once(self):
        s = self.start(readers=1, slot_seconds=0)
        body = json.dumps(payload("push", push())).encode()
        c = s.connect(head_of(len(body), signed(body), **{"X-GitHub-Event": "push",
                                                          "X-GitHub-Delivery": str(uuid.uuid4())}))
        self.assertTrue(s.reading.acquire(timeout=LIMIT))
        a = s.deliver("push", payload("push", push(C)))
        self.assertEqual((a.status, a.headers["retry-after"]), (503, "5"))
        self.assertEqual(s.call(s.hooks, "POST", "/github", b"x").status, 401)  # which takes no turn
        c.sendall(body)
        self.assertIn(b" 202 ", rest_of(c))
        self.assertEqual(s.deliver("push", payload("push", push(C, at=NOON))).status, 202)

    def test_too_many_connections(self):
        with mock.patch.object(I, "CONNECTIONS", 1):
            s = self.start()
        c = s.connect(b"POST")
        self.assertTrue(s.clock.read.acquire(timeout=LIMIT))
        self.assertEqual(rest_of(s.connect()), b"")
        self.assert_pages_and_uploads_work(s)
        c.close()
        self.assertTrue(s.hooks._free.acquire(timeout=LIMIT))  # given back
        self.assertEqual(s.logs[0], "hooks refused a connection: too many at once")

    def test_the_log_says_the_same_once_a_minute(self):
        s = self.start()
        line = f"hooks refused 401 {I.UNSIGNED}"
        for _ in range(5):
            s.call(s.hooks, "POST", "/github", b"x")
        s.call(s.hooks, "GET", "/x")
        self.assertEqual(s.logs, [line, "hooks refused 404 not found"])
        s.clock.t += 59
        s.call(s.hooks, "POST", "/github", b"x")
        self.assertEqual(len(s.logs), 2)
        s.clock.t += 1
        s.call(s.hooks, "POST", "/github", b"x")
        self.assertEqual(s.logs[2:], [f"{line} (and 5 more since the last such line)"])

    def test_the_log_remembers_no_line_for_longer_than_it_is_to_be_left_out(self):
        logs, clock = [], Clock()
        quiet = I.Quiet(logs.append, clock)
        for n in range(500):  # as those of the owner's commands, each with its number
            quiet(f"cmd-{n} is here")
            quiet("the same")
            clock.t += 1
        self.assertLessEqual(len(quiet._last), I.LOG_EVERY + 2)
        self.assertEqual(sum(1 for line in logs if line.startswith("the same (and 59 more")), 500 // I.LOG_EVERY)

    def test_no_answer_and_no_line_repeats_the_request(self):
        s = self.start()
        mark = "marker-4711"
        line = f"x: {mark}\r\n"
        answers = [rest_of(s.connect(data.encode())) for data in (
            f"{mark}\r\n\r\n", f"GET / {mark}\r\n\r\n", f"GET /{mark} HTTP/1.1\r\n\r\n",
            f"{mark} /github HTTP/1.1\r\n\r\n", f"GET / HTTP/1.1\r\n{line * 101}\r\n",
            f"POST /github HTTP/1.1\r\nX-Hub-Signature-256: {mark}\r\n\r\n")]
        good = payload("pull_request", pull())
        for event, value, headers in (
                (mark, good, {}), ("push", {mark: 1}, {}), ("push", mark.encode(), {}),
                ("pull_request", good, {"X-GitHub-Delivery": mark}),
                ("pull_request", payload("pull_request", pull(), repo=f"example/{mark}"), {}),
                ("pull_request", payload("pull_request", pull(head=mark)), {})):
            a = s.deliver(event, value, **headers)
            self.assertIn(a.status, (400, 403))
            answers.append(json.dumps(a.value).encode())
        self.assertTrue(all(answers))
        self.assertNotIn(mark, " ".join(a.decode() for a in answers) + " ".join(s.logs))

    def test_a_bug_is_answered(self):
        s = self.start()
        with mock.patch.object(I, "row_of", side_effect=RuntimeError("secret detail")):
            a = s.deliver("push", payload("push", push()))
        self.assertEqual((a.status, a.value), (500, {"error": "internal error"}))
        self.assertEqual(s.logs, ["hooks error RuntimeError"])


if __name__ == "__main__":
    unittest.main()

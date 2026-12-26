"""GET /api/live (koine/0.4/A00/T01 D1): a load from the top, a request held until an event or a topic is new, the
range of events kept, the refusals, a ledger that cannot be read, a page that leaves, a server that stops.
The cases of the hub run on a ledger in memory (Memory); those of the store itself (a restart, a store lost
and found again, nothing written) on the temporary PostgreSQL. Nothing sleeps to put two things in order:
the server says when a page waits, when the thread that follows the ledger pauses and when a connection has
ended, and every wait for one of them has a limit."""

import hashlib
import http.client
import json
import os
import re
import signal
import socket
import struct
import sys
import tempfile
import threading
import unittest
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple
from unittest import mock

from atlas_server import ledger as L
from atlas_server import live, server
from atlas_server.server import Site, make_servers
from atlas_server.store import Store

from . import pg
from .helpers import COMMIT, TOKEN, bundle_tar, contents
from .test_ledger import FIXTURES, LEDGER_TOKEN, PSYCOPG, SPEC, TASK, ev, open_ledger_on

USER = {"X-authentik-username": "owner"}
# Seconds for anything awaited here; reached only by a failure. Short enough that a run in which many cases reach
# it still ends, and names them, within the time limit of its CI job.
LIMIT = 10
WAIT = live.WAIT  # the server's own


def setUpModule():
    # The thread looks at its ledger more often than it does in the server, so that a case ends sooner. A page is
    # held far longer than LIMIT: a wait that nothing ends looks at everything once more when its time is up, so
    # with the server's 25 seconds a page that is never woken would still get the right answer, only late.
    for name, value in (("FOLLOW", 0.05), ("WAIT", 3600)):
        changed = mock.patch.object(live, name, value)
        changed.start()
        unittest.addModuleCleanup(changed.stop)


def at(seq):
    return f"2026-12-05T{seq // 3600:02d}:{seq // 60 % 60:02d}:{seq % 60:02d}Z"


class Memory:
    """The public methods of ledger.Ledger that the server and the hub call, over a list of chained events. `fail`
    makes every later read raise; while `shown` is clear, wait() keeps back what it has found, so that the hub
    stays behind the ledger's head; the last `early` events are in the store but not yet in the ledger's head."""

    schema, connected, fatal = "memory", True, None

    def __init__(self, count=0):
        self.spec = SPEC
        self.cond = threading.Condition()
        self.events = []
        self.error = None
        self.early = 0
        self.states = 0  # how many times the projection was asked for
        self.shown = threading.Event()
        self.shown.set()
        self.on_close = lambda: None
        self.append(count)

    def append(self, count=1, tag="b", early=0):
        with self.cond:
            self.early = 0
            for _ in range(count):
                head = self.head()
                e = {**ev("task.resume", TASK, {"basis": f"{tag}{head['seq']}"}, expect=head["seq"]),
                     "at": at(head["seq"] + 1), "seq": head["seq"] + 1, "prev": head["hash"]}
                self.events.append({**e, "hash": L.event_hash(e)})
            self.early = early
            self.cond.notify_all()

    def replace(self, count):
        """Another ledger of `count` events in the place of this one."""
        with self.cond:
            self.events = []
            self.append(count, tag="other")

    def fail(self, error):
        with self.cond:
            self.error = error
            self.cond.notify_all()

    def head(self):
        with self.cond:
            seq = len(self.events) - self.early
            return {"seq": seq, "hash": self.events[seq - 1]["hash"] if seq else SPEC.zero_hash}

    def _read(self, after, limit):
        if self.error is not None:
            raise self.error
        return self.events[after:after + limit]

    def events_after(self, after, limit=500):
        with self.cond:
            return self._read(after, limit)

    def state(self):
        with self.cond:
            self._read(0, 0)
            self.states += 1
            head = self.head()
            return {**head, "projection": L.replay(SPEC, self.events[:head["seq"]])}

    def wait(self, after, timeout, limit=500):
        with self.cond:
            self._read(0, 0)
            self.cond.wait_for(lambda: self.head()["seq"] > after or self.error is not None, timeout)
            head = self.head()["seq"]
            found = {"seq": head, "events": self.events[after:after + limit] if head > after else []}
        self.shown.wait(LIMIT)
        return found

    def close(self):
        self.on_close()


class Answer(NamedTuple):
    status: int
    headers: dict
    value: object


def get(port, query="", headers=USER, method="GET", path="/api/live", body=None):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=LIMIT)
    try:
        c.request(method, path + query, body=body, headers=headers)
        r = c.getresponse()
        data, h = r.read(), {k.lower(): v for k, v in r.getheaders()}
        if h.get("content-encoding") == "gzip":
            one = zlib.decompressobj(31)
            data = one.decompress(data)
            assert one.eof and not one.unused_data, "the body is not one gzip member"
        return Answer(r.status, h, json.loads(data or b"null"))
    finally:
        c.close()


class Live:
    """The two listeners with a hub, on free ports, serving until stop(); `ledger` is closed with them."""

    def __init__(self, root, ledger=None, ready=True, **options):
        root = Path(root)
        (root / "site").mkdir(exist_ok=True)
        (root / "site" / "index.html").write_text("<!doctype html><title>atlas</title>")
        self.ledger = ledger
        self.store = Store(root / "volume")
        self.logs = []
        self.waiting = threading.Semaphore(0)  # released when a page starts to wait
        self.paused = threading.Semaphore(0)  # released when the follower pauses after a failure
        self.pauses = []
        self.back = threading.Event()  # while clear, a pause lasts
        self.ended = threading.Semaphore(0)  # released when a connection's thread has ended
        self.errors = []  # what the listener would have printed a traceback of
        self.stopped = False
        self.hub = live.Hub(COMMIT, ledger, wait_hook=self.waiting.release, pause=self.pause, log=self.logs.append, **options)
        self.pages, self.upload = make_servers(Site(root / "site"), self.store, TOKEN, COMMIT, port=0, upload_port=0,
                                               log=self.logs.append, ledger=ledger, hub=self.hub,
                                               ledger_token=LEDGER_TOKEN if ledger else None)
        connection = self.pages.process_request_thread

        def tracked(request, address):
            try:
                connection(request, address)
            finally:
                self.ended.release()

        self.pages.process_request_thread = tracked
        self.pages.handle_error = lambda request, address: self.errors.append(sys.exc_info()[1])
        self.pool = ThreadPoolExecutor(8)
        for s in (self.pages, self.upload):
            threading.Thread(target=s.serve_forever, args=(0.02,), daemon=True).start()
        if ledger is not None and ready:
            self.until(lambda: self.hub._seq is not None)

    def pause(self, seconds):
        self.pauses.append(seconds)
        self.paused.release()
        self.back.wait(LIMIT)

    def stop(self):
        self.stopped = True
        self.back.set()
        if isinstance(self.ledger, Memory):
            self.ledger.shown.set()
        self.hub.close()
        for s in (self.pages, self.upload):
            s.shutdown()
            s.server_close()
        self.pool.shutdown()
        if self.ledger is not None:
            self.ledger.close()

    def until(self, holds):
        """Wait until `holds()`, which the hub's own changes make true."""
        with self.hub._cond:
            assert self.hub._cond.wait_for(holds, LIMIT), "the hub did not get there"

    def get(self, query="", **kw):
        return get(self.pages.server_port, query, **kw)

    def load(self):
        a = self.get()
        assert a.status == 200, a
        return a.value

    def poll(self, after, mark, **kw):
        return self.get(f"?after={after}&mark={mark}", **kw)

    def held(self, after, mark, **kw):
        """The request as a future, once the server holds it."""
        drain(self.waiting)
        f = self.pool.submit(self.poll, after, mark, **kw)
        assert self.waiting.acquire(timeout=LIMIT), "the request was not held"
        return f

    def put(self, body, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.upload.server_port, timeout=LIMIT)
        try:
            c.request("PUT", "/api/bundle", body, {"Authorization": f"Bearer {TOKEN}", **(headers or {})})
            r = c.getresponse()
            return r.status, json.loads(r.read())
        finally:
            c.close()


def drain(semaphore):
    while semaphore.acquire(blocking=False):
        pass


def seqs(answer):
    return [e["seq"] for e in answer.value["events"]]


def times_out(cond, predicate, timeout):
    """A page's wait in which no time passes and nothing happens."""
    return predicate()


class LiveCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def start(self, ledger=None, **options):
        s = Live(self.tmp.name, ledger, **options)
        self.addCleanup(lambda: self.assertEqual(s.errors, []))
        self.addCleanup(lambda: s.stopped or s.stop())
        return s


class Loading(LiveCase):
    def test_from_the_top(self):
        ledger = Memory(3)
        s = self.start(ledger)
        a = s.get()
        self.assertEqual((a.status, a.headers["cache-control"], a.headers["content-type"]),
                         (200, "private, no-store", "application/json; charset=utf-8"))
        self.assertEqual(set(a.value), {"build", "mark", "topics", "seq", "hash", "at", "spec", "projection"})
        self.assertEqual((a.value["build"], a.value["seq"], a.value["hash"], a.value["at"]),
                         (COMMIT, 3, ledger.events[2]["hash"], at(3)))
        self.assertEqual(a.value["projection"], ledger.state()["projection"])
        self.assertEqual(a.value["spec"], SPEC.data)
        self.assertEqual(a.value["topics"], {"status": s.get(path="/api/status").value})

    def test_an_empty_ledger(self):
        s = self.start(Memory())
        value = s.load()
        self.assertEqual((value["seq"], value["hash"], value["at"]), (0, SPEC.zero_hash, None))
        self.assertEqual(value["projection"], L.empty_projection())
        page = s.held(0, value["mark"])
        s.ledger.append()
        self.assertEqual(seqs(page.result(LIMIT)), [1])

    def test_the_encoding_is_kept_and_the_topics_are_those_of_now(self):
        ledger = Memory(3)
        s = self.start(ledger)
        packed = {**USER, "Accept-Encoding": "gzip"}
        first = s.get(headers=packed)
        self.assertEqual(first.headers["content-encoding"], "gzip")
        s.hub.publish("other", {"n": 1})
        second, plain = s.get(headers=packed), s.get()
        self.assertNotIn("content-encoding", plain.headers)
        self.assertEqual(second.value, plain.value)
        self.assertEqual(second.value["topics"], {**first.value["topics"], "other": {"n": 1}})
        self.assertNotEqual(second.value["mark"], first.value["mark"])
        self.assertEqual(ledger.states, 1)  # one encoding for the three
        ledger.append()
        self.assertEqual((s.get(headers=packed).value["seq"], ledger.states), (4, 2))

    def test_pages_that_load_at_once_share_one_encoding(self):
        ledger = Memory(3)
        s = self.start(ledger)
        pages = [s.pool.submit(s.get) for _ in range(4)]
        self.assertEqual({p.result(LIMIT).value["seq"] for p in pages}, {3})
        self.assertEqual(ledger.states, 1)

    def test_without_a_ledger(self):
        s = self.start()
        value = s.load()
        self.assertEqual(value, {"build": COMMIT, "mark": value["mark"], "topics": {"status": {"pusher": None, "current": None}}})
        page = s.held(999, value["mark"])  # the seq is not looked at
        s.hub.publish("other", 1)
        got = page.result(LIMIT).value
        self.assertEqual(got, {"build": COMMIT, "mark": s.load()["mark"], "events": [], "topics": {"other": 1}})


class BoardPart(LiveCase):
    """A load from the top with `view=board` (atlas_server/board_view.json)."""

    def test_the_two_languages_cut_alike(self):
        def part(events):
            projection, last = L.replay(SPEC, events), events[-live.VIEW["events"]["last"]:]
            return L.jcs({"projection": live.board_projection(projection),
                          "recent": {"after": len(events) - len(last), "events": [live.board_event(e) for e in last]}})

        def read(name):
            return json.loads((FIXTURES / name).read_text(encoding="utf-8"))

        wanted = read("board-view.json")
        self.assertEqual(part(read("events.json")), wanted["events"])
        self.assertEqual(hashlib.sha256(part(read("random.json")["events"]).encode()).hexdigest(), wanted["random"])

    def test_from_the_top_and_then_the_events_whole(self):
        ledger = Memory(3)
        s = self.start(ledger)
        a, whole = s.get("?view=board"), s.load()
        self.assertEqual((a.status, a.headers["cache-control"]), (200, "private, no-store"))
        self.assertEqual({k: v for k, v in a.value.items() if k not in ("projection", "recent")},
                         {k: v for k, v in whole.items() if k != "projection"})
        self.assertEqual(a.value["projection"], live.board_projection(whole["projection"]))
        self.assertEqual(a.value["recent"], {"after": 0, "events": [live.board_event(e) for e in ledger.events]})
        page = s.held(3, a.value["mark"])
        ledger.append()
        self.assertEqual(page.result(LIMIT).value["events"], ledger.events[3:])

    def test_the_answer_without_it_is_what_it_was(self):
        s = self.start(Memory(3))
        s.get("?view=board")
        value = s.load()
        body, gz = s.hub.answer(None, None, False)
        self.assertEqual((json.loads(body), gz), (value, False))
        self.assertEqual(list(json.loads(body)), ["seq", "hash", "at", "spec", "projection", "build", "mark", "topics"])
        self.assertEqual(body, json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode())

    def test_each_part_is_encoded_once_per_seq(self):
        ledger = Memory(3)
        s = self.start(ledger)
        packed = {**USER, "Accept-Encoding": "gzip"}
        first = s.get("?view=board", headers=packed)
        self.assertEqual(first.headers["content-encoding"], "gzip")
        s.hub.publish("other", {"n": 1})
        second = s.get("?view=board")
        self.assertEqual(second.value["topics"], {**first.value["topics"], "other": {"n": 1}})
        self.assertEqual(ledger.states, 1)
        for _ in range(2):  # the two are kept side by side
            s.load()
            s.get("?view=board")
        self.assertEqual(ledger.states, 2)
        ledger.append()
        self.assertEqual((s.get("?view=board").value["seq"], ledger.states), (4, 3))

    def test_the_last_events_also_from_the_store(self):
        ledger = Memory(8)
        s = self.start(ledger, keep=3)  # fewer than the answer has
        with mock.patch.dict(live.VIEW["events"], {"last": 5}):
            got = s.get("?view=board").value["recent"]
        self.assertEqual((got["after"], [e["seq"] for e in got["events"]]), (3, [4, 5, 6, 7, 8]))

    def test_an_empty_ledger_and_none(self):
        value = self.start(Memory()).get("?view=board").value
        self.assertEqual((value["seq"], value["at"], value["recent"]), (0, None, {"after": 0, "events": []}))
        self.assertEqual(value["projection"], L.empty_projection())

    def test_without_a_ledger(self):
        s = self.start()
        self.assertEqual(s.get("?view=board").value, s.load())


class Following(LiveCase):
    def test_events_stored_before_and_during_the_wait(self):
        ledger = Memory(3)
        s = self.start(ledger)
        mark = s.load()["mark"]
        a = s.poll(1, mark)
        self.assertEqual((a.status, a.headers["cache-control"]), (200, "private, no-store"))
        self.assertEqual(a.value, {"build": COMMIT, "mark": mark, "events": ledger.events[1:], "topics": {}})
        pages = [s.held(3, mark) for _ in range(2)]
        ledger.append()
        for page in pages:  # every waiting page, not only one of them
            self.assertEqual(page.result(LIMIT).value,
                             {"build": COMMIT, "mark": mark, "events": ledger.events[3:], "topics": {}})

    def test_nothing_new_is_an_empty_answer_after_25_seconds(self):
        waited = []

        def waiter(cond, predicate, timeout):
            waited.append(timeout)
            return predicate()

        s = self.start(Memory(3), waiter=waiter)
        mark = s.load()["mark"]
        self.assertEqual(s.poll(3, mark).value, {"build": COMMIT, "mark": mark, "events": [], "topics": {}})
        self.assertEqual((waited, WAIT), ([live.WAIT], 25))

    def test_a_topic_that_changes_ends_the_wait(self):
        s = self.start(Memory(3))
        s.hub.publish("other", 1)
        mark = s.load()["mark"]
        pages = [s.held(3, mark) for _ in range(2)]
        s.hub.publish("other", 2)
        for page in pages:
            got = page.result(LIMIT).value
            self.assertEqual((got["events"], got["topics"]), ([], {"other": 2}))  # the changed one only
            self.assertNotEqual(got["mark"], mark)

    def test_a_topic_published_unchanged_wakes_nobody(self):
        s = self.start(Memory(3))
        s.hub.publish("other", {"n": [1]})
        mark = s.load()["mark"]
        page = s.held(3, mark)
        s.hub.publish("other", {"n": [1]})
        self.assertEqual(s.load()["mark"], mark)
        s.ledger.append()
        got = page.result(LIMIT)
        self.assertEqual((seqs(got), got.value["topics"], got.value["mark"]), ([4], {}, mark))

    def test_a_mark_of_another_start_or_unreadable_brings_every_topic(self):
        s = self.start(Memory(3), waiter=times_out)
        s.hub.publish("other", 1)
        now = s.load()
        start, count = now["mark"].split(".")
        for mark in ("0" * 16 + "." + count, start, f"{start}.{int(count) + 1}", f"{start}.-1", "x", "", "%00", "9" * 5000):
            with self.subTest(mark=mark[:30]):
                got = s.poll(3, mark).value
                self.assertEqual((got["topics"], got["mark"], got["events"]), (now["topics"], now["mark"], []))
        self.assertEqual(s.get("?after=3").value["topics"], now["topics"])
        self.assertEqual(s.poll(3, now["mark"]).value["topics"], {})

    def test_more_events_than_one_answer_brings(self):
        ledger = Memory(1101)  # also read from the store in more than one piece
        s = self.start(ledger)
        mark, after, sizes, got = s.load()["mark"], 0, [], []
        while after < 1101:
            events = s.poll(after, mark).value["events"]
            sizes.append(len(events))
            got += events
            after = got[-1]["seq"]
        self.assertEqual(sizes, [500, 500, 101])
        self.assertEqual(got, ledger.events)

    def test_a_long_answer_is_compressed(self):
        s = self.start(Memory(3), waiter=times_out)
        mark, packed = s.load()["mark"], {**USER, "Accept-Encoding": "gzip"}
        a = s.poll(0, mark, headers=packed)
        self.assertEqual((a.headers["content-encoding"], seqs(a)), ("gzip", [1, 2, 3]))
        self.assertNotIn("content-encoding", s.poll(0, mark).headers)
        self.assertNotIn("content-encoding", s.poll(3, mark, headers=packed).headers)  # nothing new: a short one

    def test_the_two_ends_of_what_is_kept(self):
        ledger = Memory(8)
        s = self.start(ledger, keep=5, waiter=times_out)
        reload, mark = {"build": COMMIT, "reload": True}, s.load()["mark"]
        self.assertEqual(seqs(s.poll(3, mark)), [4, 5, 6, 7, 8])  # the earliest kept is 4
        self.assertEqual(s.poll(2, mark).value, reload)
        self.assertEqual(s.poll(8, mark).value["events"], [])
        self.assertEqual(s.poll(9, mark).value, reload)
        ledger.append(2)  # the range moves on with the events
        s.until(lambda: s.hub._seq == 10)
        self.assertEqual(seqs(s.poll(5, mark)), [6, 7, 8, 9, 10])
        self.assertEqual(s.poll(4, mark).value, reload)
        self.assertEqual(live.KEEP, 2000)

    def test_a_page_ahead_of_the_follower_is_not_told_to_reload(self):
        # The load from the top reads the ledger itself; the hub learns of the same event a moment later.
        ledger = Memory(3)
        s = self.start(ledger)
        ledger.shown.clear()
        ledger.append()
        value = s.load()
        self.assertEqual((value["seq"], value["at"], s.hub._seq), (4, at(4), 3))
        page = s.held(4, value["mark"])
        ledger.shown.set()
        ledger.append()
        self.assertEqual(seqs(page.result(LIMIT)), [5])

    def test_an_event_the_store_shows_before_the_ledger_has_it(self):
        # A read of the store may bring an event whose commit the ledger is about to take in: were it given out,
        # the head would seem to have gone back, and the page told to reload.
        ledger = Memory(3)
        s = self.start(ledger)
        mark = s.load()["mark"]
        page = s.held(3, mark)
        ledger.append(2, early=1)
        self.assertEqual(seqs(page.result(LIMIT)), [4])
        page = s.held(4, mark)
        ledger.append(0)  # the ledger has it now
        self.assertEqual(seqs(page.result(LIMIT)), [5])

    def test_a_page_that_asks_before_the_events_are_read(self):
        ledger = Memory(3)
        ledger.shown.clear()
        s = self.start(ledger, ready=False)
        mark = s.load()["mark"]
        page = s.held(1, mark)
        ledger.shown.set()
        self.assertEqual(seqs(page.result(LIMIT)), [2, 3])

    def test_a_ledger_whose_head_went_back(self):
        ledger = Memory(5)
        s = self.start(ledger)
        mark = s.load()["mark"]
        page = s.held(5, mark)
        ledger.replace(3)
        self.assertEqual(page.result(LIMIT).value, {"build": COMMIT, "reload": True})
        self.assertEqual(s.poll(1, mark).value["events"], ledger.events[1:])
        value = s.load()
        self.assertEqual((value["seq"], value["hash"]), (3, ledger.events[2]["hash"]))

    def test_another_ledger_of_more_events(self):
        # The head never went back between two looks: the next event does not follow the last one here.
        ledger = Memory(3)
        s = self.start(ledger)
        ledger.replace(4)
        s.until(lambda: s.hub._seq == 4)
        self.assertEqual(s.poll(0, s.load()["mark"]).value["events"], ledger.events)


class Refusals(LiveCase):
    def test_login_methods_and_parameters(self):
        s = self.start(Memory(3), waiter=times_out)
        for method in ("GET", "HEAD", "POST"):
            with self.subTest(method, login=False):
                self.assertEqual(s.get(headers={}, method=method).status, 401)
        for method in ("HEAD", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"):
            with self.subTest(method):
                a = s.get(method=method)
                self.assertEqual((a.status, a.headers["allow"]), (405, "GET"))
        for query in ("?after=", "?after=-1", "?after=+1", "?after=1.0", "?after=x", "?after=1_0", "?after=%D9%A3",
                      "?after=" + "9" * 5000, "?after=1&after=1", "?after=1&mark=a&mark=a", "?mark=a", "?after=1&timeout=3",
                      "?after", "?x", "?view", "?view=", "?view=x", "?view=board&view=board", "?view=board&after=1", "?view=board&mark=a"):
            with self.subTest(query[:30]):
                a = s.get(query)
                self.assertEqual((a.status, set(a.value)), (400, {"error"}))
        self.assertEqual(s.logs, [])

    def test_there_is_no_such_path_without_a_hub(self):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "index.html").write_text("<!doctype html><title>atlas</title>")
            pages, upload = make_servers(Site(tmp), Store(Path(tmp) / "volume"), TOKEN, COMMIT, port=0, upload_port=0)
            threading.Thread(target=pages.serve_forever, daemon=True).start()
            try:
                self.assertEqual(get(pages.server_port).status, 404)
            finally:
                pages.shutdown()
                pages.server_close()
                upload.server_close()


class Unreadable(LiveCase):
    def test_a_ledger_that_cannot_be_read_and_then_can(self):
        ledger = Memory(3)
        s = self.start(ledger)
        mark = s.load()["mark"]
        errors = ((L.Unavailable("secret detail"), 503), (L.Refused(503, "the ledger is broken: secret detail"), 503),
                  (PSYCOPG.OperationalError("secret detail: the server closed the connection"), 503),
                  (RuntimeError("secret detail"), 500))
        for error, status in errors:
            with self.subTest(type(error).__name__):
                s.pauses.clear()
                s.back.clear()
                pages = [s.held(3, mark) for _ in range(2)]
                ledger.fail(error)
                waited = [page.result(LIMIT) for page in pages]  # at once
                for a in (*waited, s.poll(0, mark), s.poll(9, mark), s.get()):
                    self.assertEqual((a.status, a.headers.get("retry-after")), (status, "5" if status == 503 else None))
                    self.assertEqual(set(a.value), {"error"})
                    self.assertNotIn("secret", a.value["error"])
                drain(s.paused)
                s.back.set()
                for _ in range(3):  # tried again, and logged only when it began
                    self.assertTrue(s.paused.acquire(timeout=LIMIT))
                ledger.fail(None)
                s.until(lambda: s.hub._failure is None)
                self.assertEqual(set(s.pauses), {5})
                self.assertEqual(seqs(s.poll(1, mark)), [2, 3])  # the events kept are still there
        s.stop()
        # Why is in the log for what the ledger says itself, and the class alone for any other error.
        reasons = (": secret detail", ": the ledger is broken: secret detail", "", "")
        self.assertEqual(s.logs, [line for (error, _), why in zip(errors, reasons) for line in (
            f"live: the ledger cannot be read ({type(error).__name__}{why})", "live: the ledger is read again, seq 3")])

    def test_a_store_behind_the_ledgers_head(self):
        # Events the ledger has and the store no longer shows are waited for by the pause, not by reading on and on.
        ledger = Memory(3)
        s = self.start(ledger)
        with mock.patch.object(ledger, "wait", lambda after, timeout, limit=500: {"seq": 4, "events": []}):
            self.assertTrue(s.paused.acquire(timeout=LIMIT))
            a = s.poll(3, "x")
        self.assertEqual((a.status, a.headers["retry-after"]), (503, "5"))
        s.back.set()
        s.until(lambda: s.hub._failure is None)
        self.assertEqual(seqs(s.poll(2, "x")), [3])

    def test_a_projection_that_cannot_be_read_refuses_the_load_only(self):
        # A ledger broken by an event it could not apply still shows its events (ledger.py, `_usable`).
        ledger = Memory(3)
        s = self.start(ledger, waiter=times_out)
        with mock.patch.object(ledger, "state", side_effect=L.Refused(503, "the ledger is broken: secret detail")):
            a = s.get()
        self.assertEqual((a.status, a.headers["retry-after"], a.value), (503, "5", {"error": "not available now, ask again"}))
        self.assertEqual(seqs(s.poll(2, "x")), [3])


class Leaving(LiveCase):
    def test_a_page_that_leaves_while_it_waits_is_no_error(self):
        s = self.start(Memory(3))
        for how, linger in (("closed", None), ("reset", struct.pack("ii", 1, 0))):
            with self.subTest(how):
                mark = s.load()["mark"]
                self.assertTrue(s.ended.acquire(timeout=LIMIT))  # the load's own connection
                drain(s.waiting)
                c = socket.create_connection(("127.0.0.1", s.pages.server_port), timeout=LIMIT)
                c.sendall(f"GET /api/live?after=3&mark={mark} HTTP/1.1\r\nHost: atlas\r\n"
                          "X-authentik-username: owner\r\n\r\n".encode())
                self.assertTrue(s.waiting.acquire(timeout=LIMIT))
                if linger:
                    c.setsockopt(socket.SOL_SOCKET, socket.SO_LINGER, linger)
                c.close()
                s.hub.publish("other", how * 1000)
                self.assertTrue(s.ended.acquire(timeout=LIMIT))
                self.assertEqual(s.errors, [])
        self.assertEqual(seqs(s.poll(2, "x")), [3])


class Status(LiveCase):
    def test_uploads_and_reports_reach_the_waiting_pages(self):
        s = self.start()
        mark = s.load()["mark"]
        report = json.dumps({"failures": 3, "since": "2026-11-15T13:44:42Z", "lastError": "x"}).encode()
        ids = []
        for name, body, headers in (("an upload", bundle_tar(contents("a")), {}),
                                    ("another", bundle_tar(contents("b")), {}),
                                    ("a report", report, {"X-Atlas-Report": "pusher-status"}),
                                    ("an activation", b"", {"X-Atlas-Activate": None})):
            with self.subTest(name):
                page = s.held(0, mark)
                if "X-Atlas-Activate" in headers:
                    headers = {"X-Atlas-Activate": ids[0]}
                status, answer = s.put(body, headers)
                self.assertIn(status, (200, 201))
                got = page.result(LIMIT).value
                self.assertEqual(got["topics"], {"status": s.get(path="/api/status").value})
                self.assertEqual(got["topics"]["status"], {"pusher": answer["pusher"], "current": answer["current"]})
                mark = got["mark"]
                ids.append(answer["current"]["id"])
        self.assertEqual((ids[3], ids[2]), (ids[0], ids[1]))
        # the same bundle again changes nothing
        self.assertEqual(s.put(b"", {"X-Atlas-Activate": ids[0]})[0], 200)
        self.assertEqual(s.load()["mark"], mark)

    def test_of_two_changes_at_once_the_newer_value_is_the_last(self):
        s = self.start()
        values, read, published = ["older", "newer"], threading.Event(), threading.Event()

        def site_status(store):
            value = values.pop(0)
            if value == "older":  # slow to publish what it read: the other change would overtake it here
                read.set()
                published.wait(1)
            return value

        def change():
            s.store.on_change()
            published.set()

        with mock.patch.object(server, "site_status", site_status):
            first = s.pool.submit(change)
            self.assertTrue(read.wait(LIMIT))
            second = s.pool.submit(change)
            first.result(LIMIT)
            second.result(LIMIT)
        self.assertEqual(s.load()["topics"], {"status": "newer"})

    def test_a_notice_that_fails_does_not_fail_the_upload(self):
        s = self.start()

        def broken():
            raise RuntimeError("secret detail")

        s.store.on_change = broken
        with mock.patch("sys.stderr") as err:
            status, answer = s.put(bundle_tar(contents("a")))
            self.assertEqual(status, 201)
            self.assertEqual(s.put(b'{"failures": 1}', {"X-Atlas-Report": "pusher-status"})[0], 200)
        self.assertEqual((s.store.current().id, s.store.pusher_status()["failures"]), (answer["stored"], 1))
        written = "".join(c.args[0] for c in err.write.call_args_list)
        self.assertEqual((written.count("RuntimeError"), written.count("secret")), (2, 0))


class Stopping(LiveCase):
    def test_a_closed_hub_answers_the_waiting_pages(self):
        for ledger in (Memory(3), None):
            with self.subTest(ledger=ledger is not None):
                s = self.start(ledger)
                mark = s.load()["mark"]
                pages = [s.held(3, mark) for _ in range(3)]
                s.hub.close()
                for page in pages:
                    a = page.result(LIMIT)
                    self.assertEqual((a.status, a.headers["connection"]), (200, "close"))
                    self.assertEqual(a.value, {"build": COMMIT, "mark": mark, "events": [], "topics": {}})
                if ledger:
                    self.assertFalse(s.hub._thread.is_alive())
                for a in (s.poll(3, mark), s.get()):  # not held, nor answered at once again and again
                    self.assertEqual((a.status, a.headers["retry-after"], a.headers["connection"]), (503, "5", "close"))
                s.stop()

    def test_a_follower_that_pauses_is_got_back(self):
        # With the pause of the server itself, not the test's.
        ledger = Memory(3)
        failed = threading.Event()
        hub = live.Hub(COMMIT, ledger, log=lambda line: failed.set())
        ledger.fail(L.Unavailable("not connected"))
        self.assertTrue(failed.wait(LIMIT))
        hub.close()
        self.assertFalse(hub._thread.is_alive())

    def test_sigterm_ends_the_waits_and_closes_the_ledger_last(self):
        root = Path(self.tmp.name)
        (root / "site").mkdir()
        (root / "site" / "index.html").write_text("<!doctype html><title>atlas</title>")
        (root / "token").write_text(TOKEN)
        started, waiting, lines, hubs, following, got = threading.Event(), threading.Event(), [], [], [], {}

        def log(line):
            lines.append(line)
            if line.startswith("atlas "):
                started.set()

        def hub(*args, **kw):
            hubs.append(real(*args, wait_hook=waiting.set, **kw))
            return hubs[0]

        def page():  # beside serve(), which takes this thread for its signals
            if not started.wait(LIMIT):
                return
            try:
                port = int(re.search(r"pages on 127\.0\.0\.1:([0-9]+)", lines[-1])[1])
                first = get(port).value
                got["topics"], mark = first["topics"], first["mark"]
                request = threading.Thread(target=lambda: got.update(answer=get(port, f"?after=3&mark={mark}")))
                request.start()
                got["held"] = waiting.wait(LIMIT)
            finally:
                os.kill(os.getpid(), signal.SIGTERM)
            request.join(LIMIT)

        real, ledger = live.Hub, Memory(3)
        ledger.on_close = lambda: following.append(hubs[0]._thread.is_alive())
        before = {sig: signal.getsignal(sig) for sig in (signal.SIGTERM, signal.SIGINT)}
        beside = threading.Thread(target=page)
        try:
            with mock.patch.object(server, "open_ledger", lambda *a, **kw: (ledger, LEDGER_TOKEN)), \
                    mock.patch.object(live, "Hub", hub), mock.patch.object(server, "log_line", log):
                beside.start()
                server.serve(root / "site", root / "volume", port=0, upload_port=0, token_file=root / "token", commit=COMMIT)
        finally:
            for sig, handler in before.items():
                signal.signal(sig, handler)
            started.set()
            beside.join(LIMIT)
        self.assertEqual((got["held"], following, lines[-1]), (True, [False], "stopped"))
        self.assertEqual((got["answer"].status, got["answer"].value["events"]), (200, []))
        # The topics of signals.py and sessions.py are there for the first page, and their threads are gone.
        self.assertEqual((got["topics"]["github"], got["topics"]["mac"]["state"], got["topics"]["sessions"]),
                         ({"state": "empty"}, "unknown", {"state": "unknown"}))
        self.assertEqual({t.name for t in threading.enumerate()} & {"github-topic", "mac-topic", "sessions-topic"}, set())


class Stored(LiveCase):
    """On the ledger in PostgreSQL."""

    def setUp(self):
        super().setUp()
        self.schema = pg.new_schema()

    def store(self, ledger, count=1):
        for _ in range(count):
            seq = ledger.head()["seq"]
            status, results = ledger.submit([ev("task.resume", TASK, {"basis": f"b{seq}"}, expect=seq)])
            self.assertEqual(status, 200, results)

    def test_a_page_reads_on_after_a_restart(self):
        ledger = open_ledger_on(self.schema, init=True)
        s = self.start(ledger)
        self.store(ledger, 3)
        before = s.load()
        self.assertEqual(before["seq"], 3)
        s.stop()
        ledger = open_ledger_on(self.schema)
        s = self.start(ledger, ready=False)
        got = s.poll(3, before["mark"]).value  # the topics once more, and no reload
        self.assertEqual((got["events"], got["topics"]), ([], before["topics"]))
        self.assertNotEqual(got["mark"], before["mark"])
        self.assertEqual(seqs(s.poll(1, got["mark"])), [2, 3])  # events of before the restart
        page = s.held(3, got["mark"])
        self.store(ledger)
        a = page.result(LIMIT)
        self.assertEqual((seqs(a), a.value["events"][0]["prev"]), ([4], before["hash"]))

    def test_a_store_lost_and_found_again(self):
        relay = pg.Relay()
        self.addCleanup(relay.close)
        ledger = open_ledger_on(self.schema, config=relay.config(), init=True)
        s = self.start(ledger)
        self.store(ledger, 2)
        mark = s.load()["mark"]
        page = s.held(2, mark)
        relay.cut()
        with self.assertRaises((L.Refused, PSYCOPG.Error)):  # the ledger learns of it by a write
            self.store(ledger)
        for a in (page.result(LIMIT), s.poll(0, mark), s.get()):
            self.assertEqual((a.status, a.headers.get("retry-after")), (503, "5"), a.value)
        relay.resume()
        s.back.set()
        s.until(lambda: s.hub._failure is None)
        page = s.held(2, mark)
        self.store(ledger)
        self.assertEqual(seqs(page.result(LIMIT)), [3])

    def test_a_store_first_reached_after_the_start(self):
        ledger = open_ledger_on(self.schema, init=True)
        self.store(ledger, 2)
        ledger.close()
        relay = pg.Relay()
        self.addCleanup(relay.close)
        relay.cut()
        s = self.start(open_ledger_on(self.schema, config=relay.config(), log=lambda line: None), ready=False)
        self.assertTrue(s.paused.acquire(timeout=LIMIT))
        for a in (s.get("?after=2"), s.get()):  # not `reload`: the ledger's head is not known yet
            self.assertEqual((a.status, a.headers.get("retry-after")), (503, "5"), a.value)
        relay.resume()
        s.back.set()
        s.until(lambda: s.hub._seq == 2)  # without a write or a load that asks for it
        self.assertEqual(seqs(s.poll(0, "x")), [1, 2])
        self.assertEqual(s.load()["seq"], 2)

    def test_no_request_writes(self):
        ledger = open_ledger_on(self.schema, init=True)
        s = self.start(ledger, waiter=times_out)
        self.store(ledger, 3)
        s.until(lambda: s.hub._seq == 3)
        before = pg.rows(self.schema), ledger.head(), ledger.projection_text()
        value = s.load()
        self.assertEqual({k: value[k] for k in ("seq", "hash", "projection")}, ledger.state())
        self.assertEqual(value["at"], "2026-12-05T05:00:00Z")
        for query in ("", "?after=0", "?after=3", f"?after=3&mark={value['mark']}", "?after=4", "?after=x"):
            for method in ("GET", "HEAD", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"):
                for headers in (USER, {}):
                    body = None
                    if method == "POST":
                        body = json.dumps({"events": [ev("task.resume", TASK, {"basis": "x"}, expect=3)]})
                    self.assertLess(s.get(query, method=method, headers=headers, body=body).status, 500)
        self.assertEqual((pg.rows(self.schema), ledger.head(), ledger.projection_text()), before)


if __name__ == "__main__":
    unittest.main()

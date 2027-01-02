"""The queue of the owner's commands and its two paths (koine/0.4/A02/T00 D3 and D6, the server's part). "Case n" is a row
of progress/data/koine-0.4/a02-t00-cases.tsv; what the verifier makes of a command is atlas/verifier/tests.

The commands are those of tests/fixtures/command/ and invented ones. No case sleeps or measures time: the clocks stand
still until a case moves them, and the server says when it holds a request."""

import contextlib
import hashlib
import inspect
import json
import re
import sqlite3
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from atlas_server import __main__ as cli
from atlas_server import commands as C
from atlas_server import ledger as L
from atlas_server import live, server

from . import pg
from .helpers import COMMIT, ROOT, TOKEN
from .test_ledger import LEDGER_TOKEN, ev, open_ledger_on
from .test_live import Memory
from .test_server import USER, Servers

LIMIT = 10  # seconds for anything awaited here; reached only by a failure
KEY = "v" * 40  # the verifier's token
ORIGINS = ("https://atlas.example", "https://atlas.lab.example")
AT = "2027-01-15T08:30:12Z"
NOW = 1799999999
ASSERTION = {"id": "AAAA", "clientDataJSON": "BBBB", "authenticatorData": "CCCC", "signature": "DDDD"}
REPORT = {"keys": ["AAAA"], "halt": None, "results": [], "held": [], "wait": 0}


def command(n=0, kind="advance", **more):
    """A command's text. Only its form is the server's, so the rest need be nothing the verifier takes."""
    return L.jcs({"format": C.FORMAT, "kind": kind, "at": AT, "nonce": str(n), **more})


def withdrawal(text, n=0, **more):
    """One that takes back the command `text`."""
    return command(n, **{"kind": "withdraw", "target": {"command": number(text)}, "object": digest(text), "body": {}, **more})


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def number(text):
    return f"cmd-20270115T083012Z-{digest(text)[:8]}"


def result(text, status="accepted", **more):
    return {"digest": digest(text), "number": number(text), "status": status, **more}


class Clock:
    """A clock that stands still until it is moved."""

    def __init__(self, t):
        self.t = t

    def __call__(self):
        return self.t


class Behind:
    """A lock of `queue` that the thread "old" gets last: everybody else is served first, until `go`. Not while that thread
    has `queue._order`, within which nobody can pass it."""

    def __init__(self, queue, lock):
        self.queue, self.lock = queue, lock
        self.there, self.go = threading.Event(), threading.Event()

    def __enter__(self):
        if threading.current_thread().name == "old" and not self.queue._order.locked():
            self.there.set()
            self.go.wait(LIMIT)
        return self.lock.__enter__()

    def __exit__(self, *e):
        return self.lock.__exit__(*e)

    def __getattr__(self, name):
        return getattr(self.lock, name)


class CommandsCase(unittest.TestCase):
    ledger = None

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.file = self.root / "volume" / C.FILE
        self.file.parent.mkdir()
        self.now, self.clock, self.logs, self.contacts = Clock(NOW), Clock(100), [], []
        self.pool = ThreadPoolExecutor(8)
        self.addCleanup(self.pool.shutdown)
        self.start()

    def start(self, waiter=None):
        """A server on the volume, as a new process would be; the one before, if there is one, goes on."""
        self.waiting = threading.Semaphore(0)  # released when a request starts to wait
        hub = live.Hub(COMMIT)
        self.queue = C.Commands(self.file, hub.publish, self.logs.append, self.now, self.clock, self.waiting.release, waiter)
        service = C.Service(self.queue, KEY, ORIGINS, self.ledger, self.logs.append)
        s = self.s = Servers(self.root, hub=hub, commands=service, mac=SimpleNamespace(contact=lambda: self.contacts.append(1)))
        stop = contextlib.ExitStack()
        for one in (s.stop, self.queue.close, hub.close):
            stop.callback(one)
        self.addCleanup(stop.close)
        self.stop = stop.close
        return s

    def post(self, body, **headers):
        """A page's request with a command: (status, answer)."""
        body = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
        given = {**USER, "Content-Type": "application/json", "Origin": ORIGINS[0], **{k.replace("_", "-"): v for k, v in headers.items()}}
        status, _, data = self.s.call(self.s.pages, "POST", C.PATH, body, {k: v for k, v in given.items() if v is not None})
        return status, json.loads(data)

    def send(self, text, **more):
        return self.post({"command": text, "assertion": ASSERTION, **more})

    def ask(self, token=KEY, untold=False, **report):
        """A request of the verifier's: (status, answer). `untold`: it says that it leaves something out."""
        body = json.dumps({**REPORT, **report}).encode()
        status, _, data = self.s.call(self.s.upload, "POST", C.NEXT, body, {"Authorization": f"Bearer {token}", **({C.UNTOLD: "launcher"} if untold else {})})
        return status, json.loads(data)

    def given(self, **report):
        """The texts of the commands the verifier is given."""
        status, value = self.ask(**report)
        self.assertEqual(status, 200, value)
        return [one["command"] for one in value["commands"]]

    def held(self, **report):
        """Such a request as a future, once the server holds it."""
        f = self.pool.submit(self.given, wait=25, **report)
        self.assertTrue(self.waiting.acquire(timeout=LIMIT), "the request was not held")
        return f

    def list(self):
        status, _, body = self.s.get(C.PATH, USER)
        self.assertEqual(status, 200)
        return json.loads(body)

    def states(self):
        return [(one["number"], one.get("status")) for one in self.list()["commands"]]

    def topic(self):
        return json.loads(self.s.get("/api/live", USER)[2])["topics"]["commands"]

    def asked(self, sql):
        with contextlib.closing(sqlite3.connect(self.file)) as db:
            return db.execute(sql).fetchall()


class Queue(CommandsCase):
    def test_a_command_there_and_back(self):
        one = command()
        self.ask()
        waits = self.held()
        self.assertEqual(self.send(one, brief="说明\n"), (201, {"number": number(one), "digest": digest(one), "received": C._utc(NOW), "command": one}))
        self.assertEqual(waits.result(LIMIT), [one])  # as soon as it is here
        self.assertEqual(self.topic(), {"open": True, "waiting": 1, "recent": [[number(one), None, 1]]})
        # Given again until its result is here, whole and as it came.
        self.assertEqual(self.ask()[1], {"commands": [{"command": one, "assertion": ASSERTION, "brief": "说明\n"}]})
        self.assertEqual(self.given(results=[result(one, "refused", reason="object-mismatch")]), [])
        self.assertEqual(self.topic(), {"open": True, "waiting": 0, "recent": [[number(one), "refused", 2]]})
        value = self.list()
        self.assertEqual(value["commands"], [{"number": number(one), "digest": digest(one), "received": C._utc(NOW), "command": one,
                                              "status": "refused", "reason": "object-mismatch"}])
        self.assertEqual((value["open"], value["keys"]), (True, ["AAAA"]))
        self.assertNotIn(ASSERTION["signature"], json.dumps(value))  # the signature is given to nobody but the verifier
        self.assertEqual(self.contacts, [])  # and its requests do not say that the agent is there
        self.assertFalse([line for line in self.logs if "说明" in line or KEY in line])

    def test_a_reason_that_is_new_to_it_is_kept_and_shown_as_it_came(self):
        one = command()
        self.ask()
        self.assertEqual(self.send(one)[0], 201)
        self.assertEqual(self.given(results=[result(one, "refused", reason="before-recovery")]), [])
        self.assertEqual([(c["status"], c["reason"]) for c in self.list()["commands"]], [("refused", "before-recovery")])

    def test_case_4_without_an_assertion_it_is_taken_all_the_same(self):
        self.ask()
        for n, assertion in enumerate((None, {}, "yes", {"id": "AAAA"})):
            with self.subTest(assertion):
                self.assertEqual(self.post({"command": command(n), "assertion": assertion})[0], 201)
        self.assertEqual(self.post({"command": command(9)})[0], 201)
        self.assertEqual([one.get("assertion") for one in self.ask()[1]["commands"]], [None, {}, "yes", {"id": "AAAA"}, None])

    def test_case_28_with_nothing_there_it_is_held_for_as_long_as_was_asked(self):
        self.stop()
        waits = []
        self.start(waiter=lambda cond, due, timeout: waits.append((timeout, due())))
        self.assertEqual(self.given(wait=25), [])
        self.assertEqual(waits, [(25, False)])
        self.assertEqual(self.given(wait=25), [])  # and it may ask again at once
        # While it takes nothing it is given nothing, but held as well.
        self.send(command())
        self.assertEqual(self.given(wait=25, halt="clock"), [])
        self.assertEqual(waits, [(25, False)] * 3)

    def test_one_that_waited_too_long_for_its_turn_is_not_taken_later(self):
        self.ask()
        with mock.patch.object(C, "PATIENCE", 0), self.queue._cond:  # as while others are written to a slow disk
            status, value = self.pool.submit(self.send, command()).result(LIMIT)
        self.assertEqual((status, value["why"]), (503, "busy"))
        self.assertEqual(self.states(), [])
        self.assertEqual(self.send(command())[0], 201)

    def test_case_33_a_restart_and_two_servers_at_once(self):
        first, second, third = (command(n) for n in range(3))
        self.ask()
        self.send(first)
        settings = [self.queue._db.execute(f"PRAGMA {name}").fetchone()[0] for name in ("journal_mode", "synchronous")]
        self.assertEqual(settings, ["truncate", 3])  # 3: EXTRA, on the disk before the answer
        self.stop()
        self.start()
        self.assertEqual(self.states(), [(number(first), None)])
        self.assertEqual(self.send(second)[1]["why"], "unknown")  # shut until the verifier has asked this one too
        self.assertEqual(self.given(), [first])
        old, old_queue = self.s, self.queue
        self.start()  # while the other goes on
        self.ask()
        self.send(second)
        self.s = old
        self.assertEqual(self.send(second)[0], 200)
        self.send(third)
        self.assertEqual(self.given(results=[result(first)]), [second, third])
        self.assertEqual(self.given(results=[result(second), result(third)]), [])
        self.assertEqual(self.states(), [(number(one), "accepted") for one in (third, second, first)])
        self.assertEqual(self.asked("SELECT number, status FROM commands ORDER BY seq"), [(number(one), "accepted") for one in (first, second, third)])
        self.assertEqual(old_queue.describe(), "on, 0 waiting")

    def test_case_33_what_another_server_took_meanwhile_is_given(self):
        self.ask()
        old = self.queue
        self.start()  # the verifier asks this one from here on, while a page still reaches the other
        self.ask()
        old.submit(command(), None, None)
        self.assertEqual(self.given(), [command()])
        self.assertEqual(self.topic()["waiting"], 1)

    def test_case_34_again_another_with_its_number_and_too_many(self):
        self.ask()
        one = command()
        self.assertEqual(self.send(one)[0], 201)
        status, row = self.send(one)
        self.assertEqual((status, row["number"]), (200, number(one)))
        self.given(results=[result(one, "waiting")])
        self.assertEqual(self.send(one)[1]["status"], "waiting")  # with what is known of it
        self.assertEqual(self.post({"command": one, "assertion": {**ASSERTION, "signature": "EEEE"}})[0], 409)
        self.assertEqual(self.send(one, brief="x")[0], 409)
        # Two commands whose digests begin alike take some 2^32 tries to find: the file is told of the other one instead.
        other = command(1)
        with contextlib.closing(sqlite3.connect(self.file)) as db:
            db.execute("INSERT INTO commands (number, digest, received, withdraws, command, changed) VALUES (?, ?, 'x', 0, 'x', 9)", (number(other), "0" * 64))
            db.commit()
        self.assertEqual(self.send(other)[0], 409)
        for n in range(2, C.MAX_WAITING + 1):
            self.assertEqual(self.send(command(n))[0], 201)
        more = command(C.MAX_WAITING + 1)
        self.assertEqual(self.send(more)[0], 429)
        self.assertEqual(self.send(command(2))[0], 200)  # one that is here is none more
        self.assertEqual(self.asked("SELECT count(*) FROM commands"), [(C.MAX_WAITING + 1,)])
        self.given(results=[result(command(2))])
        self.assertEqual(self.send(more)[0], 201)

    def test_a_full_queue_is_given_in_parts_and_all_of_its_results_stay(self):
        self.ask()
        texts = [command(n) for n in range(C.MAX_WAITING)]
        for text in texts:
            self.send(text)
        got, results = [], []
        while some := self.given(results=results):
            self.assertLessEqual(len(some), C.BATCH)
            got += some
            results = [result(text) for text in some]
        self.assertEqual(got, texts)
        self.assertEqual(self.states(), [(number(text), "accepted") for text in reversed(texts)])
        # What comes now takes the place of the oldest, once it has a result.
        late = command("late")
        self.send(late)
        self.assertEqual(len(self.states()), C.KEEP + 1)
        self.given(results=[result(late)])
        self.assertEqual(self.states(), [(number(text), "accepted") for text in reversed([*texts[1:], late])])

    def test_a_withdrawal_is_given_before_the_command_it_takes_back(self):
        # OD-D702: which of the two reaches the Mac first counts. All of them came while it was away, and more than are
        # given at once.
        self.ask()
        texts = [command(n, kind="answer") for n in range(C.BATCH + 2)]
        back = command("back", kind="withdraw", object=digest(texts[-1]), target={"command": number(texts[-1])})
        for text in (*texts, back):
            self.send(text)
        first = self.given()
        self.assertEqual(first, [back, *texts[:C.BATCH - 1]])
        self.assertEqual(self.given(results=[result(text) for text in first]), texts[C.BATCH - 1:])

    def test_a_result_is_of_the_whole_digest(self):
        # What carries no signature has a number too, and that is 32 bits of the digest.
        self.ask()
        one = command()
        self.send(one)
        other = {**result(one, "refused", reason="no-assertion"), "digest": digest(one)[:8] + "0" * 56}
        self.assertEqual(self.given(results=[other], held=[{k: v for k, v in other.items() if k != "reason"}]), [one])
        self.assertEqual([row.get("status") for row in self.list()["commands"]], [None, "refused"])

    def test_results_that_change_and_those_of_commands_not_here(self):
        self.ask()
        one, other = command(), command(1)
        self.send(one)
        self.send(other)
        self.given(results=[result(one, "waiting"), result(other)])
        self.given(results=[result(one, answer="koine-20270115T083012Z")])
        self.assertEqual([(row["number"], row["status"], row.get("answer")) for row in self.list()["commands"]],
                         [(number(other), "accepted", None), (number(one), "accepted", "koine-20270115T083012Z")])
        before = self.topic()
        self.assertEqual(before["recent"][0][:2], [number(one), "accepted"])  # by their last change
        self.assertEqual(self.given(results=[result(command(7)), result(other)]), [])
        self.assertEqual(self.topic(), before)
        self.given(results=[result(other, "withdrawn")])
        self.assertEqual(self.topic()["recent"][0][:2], [number(other), "withdrawn"])

    @staticmethod
    def refusal(f):
        try:
            return f()
        except C.Refused as e:
            return e.status, e.more

    def test_a_request_that_was_given_up_and_has_its_turn_last_changes_nothing(self):
        # On a slow disk, where the connection broke and the verifier has asked again meanwhile.
        for lock in ("_order", "_cond"):
            for what, before, old, new, states, topic in (
                    ("its ledger is back", None, {"results": "waiting"}, {"results": "accepted"}, ["accepted"], {"open": True}),
                    ("it was taken back", "accepted", {"results": "accepted"}, {"results": "withdrawn"}, ["withdrawn"], {"open": True}),
                    ("its clock is right again", None, {"halt": "clock"}, {}, [None], {"open": True}),
                    ("it has stopped", None, {}, {"halt": "clock"}, [None], {"open": False, "why": "halted"}),
                    ("the last passkey is revoked", None, {}, {"keys": []}, [None], {"open": False, "why": "no-key"}),
                    ("nothing is held any more", "accepted", {"held": [result(command(9), "accepted")]}, {}, ["accepted"], {"open": True})):
                with self.subTest(what, lock=lock):
                    self.stop()
                    self.file.unlink(missing_ok=True)
                    self.start()
                    self.ask()
                    self.send(command())
                    if before:
                        self.ask(results=[result(command(), before)])
                    old, new = ({**one, **({"results": [result(command(), one["results"])]} if "results" in one else {})} for one in (old, new))
                    behind, said = Behind(self.queue, getattr(self.queue, lock)), []
                    setattr(self.queue, lock, behind)
                    thread = threading.Thread(target=lambda: said.append(self.refusal(lambda: self.queue.next({**REPORT, **old}))), name="old")
                    thread.start()
                    self.assertTrue(behind.there.wait(LIMIT))
                    self.ask(**new)
                    behind.go.set()
                    thread.join(LIMIT)
                    self.assertEqual(said, [(503, {"why": "overtaken"})])  # not a 200, with which its results would count as taken
                    self.assertEqual([one.get("status") for one in self.list()["commands"]], states)
                    self.assertLessEqual(topic.items(), self.topic().items())

    def test_what_the_mac_holds_and_a_lost_volume_does_not(self):
        one, lost = command(), command(1)
        self.ask()
        self.send(one)
        held = [result(one), result(lost)]
        self.given(results=[result(one)], held=held)
        self.assertEqual([row["number"] for row in self.list()["commands"]], [number(one), number(lost)])
        self.assertEqual(self.list()["commands"][1], result(lost))

    def test_a_stop_answers_who_waits(self):
        self.ask()
        waits = self.held()
        self.queue.close()
        self.assertEqual(waits.result(LIMIT), [])
        self.assertEqual(self.send(command())[0], 503)


class File(CommandsCase):
    def test_a_damaged_file_stays_as_it_is_and_the_rest_goes_on(self):
        self.ask()
        self.send(command())
        self.stop()
        garbage = b"garbage" * 5000
        for bad in (garbage, self.file.read_bytes()[:4096] + garbage):
            self.file.write_bytes(bad)
            self.start()
            self.assertEqual(self.topic(), {"open": False, "why": "unusable", "waiting": 0, "recent": []})
            for status, value in (self.ask(), self.send(command(1))):
                self.assertEqual((status, value["why"]), (503, "unusable"))
            self.assertEqual(self.s.get(C.PATH, USER)[0], 503)
            self.assertEqual(self.s.get("/api/status", USER)[0], 200)
            self.assertEqual(self.s.put()[0], 200)
            self.stop()
            self.assertEqual(self.file.read_bytes(), bad)
        self.assertTrue([line for line in self.logs if "stays as it is" in line])

    def test_a_file_that_fails_while_someone_waits_and_is_good_again(self):
        self.ask()
        waits = self.held()
        self.queue._db.execute("PRAGMA query_only = ON")
        self.assertEqual(self.send(command())[0], 503)
        self.assertEqual(waits.result(LIMIT), [])
        self.assertEqual(self.topic()["why"], "unusable")
        self.assertEqual(self.ask()[0], 503)  # not yet
        self.clock.t += C.RETRY
        self.assertEqual(self.given(), [])
        self.assertEqual(self.send(command())[0], 201)

    def test_a_disk_that_is_full(self):
        self.ask()
        self.send(command())
        pages, = self.queue._db.execute("PRAGMA page_count").fetchone()
        self.queue._db.execute(f"PRAGMA max_page_count = {pages}")
        self.assertEqual(self.send(command(1), brief="x" * 30_000)[0], 507)
        self.assertEqual(self.states(), [(number(command()), None)])
        self.assertEqual(self.given(results=[result(command())]), [])  # the results still find room
        self.queue._db.execute("PRAGMA max_page_count = 1000000")
        self.assertEqual(self.send(command(1), brief="x" * 30_000)[0], 201)


class Shut(CommandsCase):
    """Case 53, the server's part: nobody is there to judge a command."""

    def shut(self, withdraw=False, **why):
        """Nothing is taken, and the page is told why; `withdraw`: but for a withdrawal."""
        state = {"open": False, **why, **({"withdraw": True} if withdraw else {})}
        self.assertEqual(self.topic(), {**state, "waiting": 0, "recent": []})
        self.assertEqual({key: value for key, value in self.list().items() if key not in ("keys", "questions", "commands")}, state)
        status, value = self.send(command())
        self.assertEqual((status, value), (503, {"error": C.SHUT, **why}))
        if not withdraw:
            self.assertEqual(self.send(withdrawal(command()))[0], 503)
        self.assertEqual(self.asked("SELECT * FROM commands"), [])

    def test_until_the_verifier_has_asked_with_a_passkey(self):
        self.shut(why="unknown")
        self.ask(keys=[])
        self.shut(why="no-key")
        self.ask(keys=[], halt="files-damaged")
        self.shut(why="halted", halt="files-damaged")
        self.ask()
        self.assertTrue(self.topic()["open"])
        for halt in ("files-damaged", "clock"):
            self.ask(keys=[], halt=halt)  # it cannot read them
            self.shut(withdraw=True, why="halted", halt=halt)
            self.assertEqual(self.list()["keys"], ["AAAA"])
        self.ask(keys=[])  # the last one was revoked
        self.shut(why="no-key")
        self.ask(keys=[], halt="clock")
        self.shut(why="halted", halt="clock")
        self.ask()
        self.assertEqual(self.send(command())[0], 201)

    def test_a_server_that_starts_anew_while_the_verifier_has_stopped(self):
        self.ask(halt="clock")  # its keys can be read still
        self.shut(withdraw=True, why="halted", halt="clock")
        self.assertEqual(self.list()["keys"], ["AAAA"])
        self.assertEqual(self.send(withdrawal(command()))[0], 201)

    def test_after_90_seconds_without_it(self):
        self.ask()
        self.clock.t += C.SILENCE
        with self.queue.presence._cond:
            self.assertEqual(self.queue.presence._look(), 0)
        self.assertTrue(self.topic()["open"])
        self.clock.t += 1
        with self.queue.presence._cond:
            self.queue.presence._look()
        self.shut(withdraw=True, why="silent", last=C._utc(NOW))
        self.assertEqual(self.list()["keys"], ["AAAA"])
        self.ask()
        self.assertTrue(self.topic()["open"])

    def sleeps(self):
        """The Mac is not heard of any more."""
        self.clock.t += C.SILENCE + 1
        with self.queue.presence._cond:
            self.queue.presence._look()

    def test_what_waits_for_a_mac_that_sleeps_or_has_stopped_can_be_taken_back(self):
        # OD-D702: the answer waits, the owner thinks better of it, and the Mac, back again, gets the withdrawal first.
        for n, (why, away) in enumerate((("silent", self.sleeps), ("halted", lambda: self.ask(keys=[], halt="clock")))):
            self.ask()
            answer = command(n, kind="answer")
            back = withdrawal(answer, n)
            self.assertEqual(self.send(answer)[0], 201)
            away()
            self.assertEqual(self.topic()["why"], why)
            self.assertEqual(self.send(command("new", kind="answer"))[0], 503)
            self.assertEqual(self.send(answer)[0], 200)  # it is here: nothing is taken
            self.assertEqual([self.send(back)[0] for _ in range(2)], [201, 200])
            self.assertEqual(self.topic()["waiting"], 2)
            self.assertEqual(self.given(), [back, answer])
            self.given(results=[result(back), result(answer, "refused", reason="withdrawn")])

    def test_one_that_is_here_is_answered_so_whatever_is_taken_now(self):
        # A browser whose connection broke sends a request again itself, and its page hears only the second answer.
        texts = [command(n) for n in range(C.MAX_WAITING)]
        self.ask()
        for text in texts:
            self.send(text, brief="x")
        for why, now in ((None, lambda: None), ("silent", self.sleeps), ("halted", lambda: self.ask(keys=[], halt="clock")),
                         ("no-key", lambda: self.ask(keys=[])), ("unknown", self.start)):
            with self.subTest(why):
                now()
                self.assertEqual(self.topic().get("why"), why)
                status, row = self.send(texts[0], brief="x")
                self.assertEqual((status, row.get("number")), (200, number(texts[0])))
                # Another one, or with another signature or brief, is not here.
                other = {"command": texts[0], "assertion": {**ASSERTION, "signature": "EEEE"}, "brief": "x"}
                self.assertEqual([self.send(command("new"))[0], self.post(other)[0], self.send(texts[0])[0]], [503, 503, 503] if why else [429, 409, 409])

    def test_what_is_taken_meanwhile_is_a_withdrawal_and_nothing_else(self):
        one = command()
        self.ask()
        self.send(one)
        self.sleeps()
        for what, more in {"no command's number": {"target": {"command": "x"}}, "a target of something else": {"target": {"task": "koine/0.4/A02/T00"}},
                           "more in the target": {"target": {"command": number(one), "task": "koine/0.4/A02/T00"}}, "no target": {"target": None},
                           "no digest": {"object": number(one)}, "something in the body": {"body": {"action": "close"}}, "no body": {"body": None},
                           "a key more": {"account": 1}, "another kind": {"kind": "release"}}.items():
            with self.subTest(what):
                self.assertEqual(self.send(withdrawal(one, **more))[0], 503)
        self.assertEqual(self.send(withdrawal(one), brief="x")[0], 503)
        for assertion in (None, "AAAA", [], {}, {"id": None}, {"id": ["AAAA"]}, {**ASSERTION, "id": "BBBB"}):
            with self.subTest(assertion=assertion):  # from somebody who is logged in and has no passkey
                self.assertEqual(self.post({"command": withdrawal(one), "assertion": assertion})[0], 503)
        self.assertEqual(self.states(), [(number(one), None)])
        self.assertEqual(self.send(withdrawal(one))[0], 201)

    def test_what_is_taken_meanwhile_is_within_the_bounds(self):
        self.ask()
        texts = [command(n) for n in range(C.MAX_WAITING)]
        for text in texts:
            self.send(text)
        self.sleeps()
        self.assertEqual(self.send(withdrawal(texts[0]))[0], 429)
        self.assertEqual(self.send(withdrawal(texts[0], x="y" * C.MAX_COMMAND))[0], 413)
        self.assertEqual(self.post({"command": withdrawal(texts[0]), "assertion": {"id": "A" * C.MAX_ASSERTION}})[0], 413)
        self.assertEqual(self.states(), [(number(text), None) for text in reversed(texts)])


class Requests(CommandsCase):
    def nothing_kept(self):
        self.assertEqual(self.asked("SELECT * FROM commands"), [])

    def test_case_58_what_is_refused(self):
        self.ask()
        good = json.dumps({"command": command()}).encode()
        for what, status, body, headers in (
                ("no login", 401, good, {"X_authentik_username": None}), ("an empty login", 401, good, {"X_authentik_username": ""}),
                ("another site", 403, good, {"Origin": "https://evil.example"}), ("a sibling", 403, good, {"Origin": "https://atlas.example.evil.example"}),
                ("another scheme", 403, good, {"Origin": "http://atlas.example"}), ("no referrer", 403, good, {"Origin": "null"}),
                ("no origin", 403, good, {"Origin": None}),
                ("a form", 415, good, {"Content_Type": "text/plain"}), ("no type", 415, good, {"Content_Type": None}),
                ("too large", 413, b" " * (C.MAX_BODY + 1), {}), ("too large by its word", 413, good, {"Content_Length": str(1 << 40)}),
                ("no length", 411, good, {"Transfer_Encoding": "chunked"}),
                ("a long command", 413, json.dumps({"command": command(text="x" * C.MAX_COMMAND)}).encode(), {}),
                ("a long brief", 413, json.dumps({"command": command(), "brief": "长" * C.MAX_BRIEF}).encode(), {}),
                ("a long assertion", 413, json.dumps({"command": command(), "assertion": "x" * C.MAX_ASSERTION}).encode(), {})):
            with self.subTest(what):
                self.assertEqual(self.post(body, **headers)[0], status)
        self.nothing_kept()
        self.assertEqual(self.post(good, Origin=ORIGINS[1], Content_Type="application/json; charset=utf-8")[0], 201)

    def test_what_is_no_command(self):
        self.ask()
        value = {"format": C.FORMAT, "at": AT, "kind": "x"}
        texts = {
            "nothing": "", "a list": "[]", "a number": "1", "a space": command().replace(":", ": ", 1), "a decimal": command(weight=1).replace("1}", "1.0}"),
            "a duplicate key": '{"at":"x",' + command()[1:], "a surrogate": command().replace("advance", "\ud800"), "the format before": command().replace("command/1", "command/0"),
            "no time": L.jcs({**value, "at": "2027-02-30T08:30:12Z"}), "a time that is none": L.jcs({**value, "at": 5}), "deep": "[" * 4000,
        }
        for what, text in texts.items():
            with self.subTest(what):
                self.assertEqual(self.post(json.dumps({"command": text}).encode())[0], 400)
        for what, body in {
            "no JSON": b"{", "no object": b"[]", "no command": b"{}", "a key too many": json.dumps({"command": command(), "number": "x"}).encode(),
            "a command that is no text": json.dumps({"command": value}).encode(), "a brief that is no text": json.dumps({"command": command(), "brief": 5}).encode(),
            "a decimal in the assertion": json.dumps({"command": command(), "assertion": 0.5}).encode(), "no UTF-8": b'{"command": "\xff"}',
            "a surrogate in the brief": json.dumps({"command": command(), "brief": "\ud800"}).encode(), "deep": b'{"command": "x", "assertion": ' + b"[" * 100_000,
        }.items():
            with self.subTest(what):
                self.assertEqual(self.post(body)[0], 400)
        self.nothing_kept()

    def test_every_sample_is_taken_with_its_number(self):
        self.ask()
        for sample in json.loads((ROOT / "tests" / "fixtures" / "command" / "commands.json").read_text(encoding="utf-8"))["samples"]:
            with self.subTest(sample["name"]):
                status, row = self.send(sample["text"])
                self.assertEqual((status, row["number"], row["digest"]), (201, sample["number"], sample["sha256"]))

    def test_the_methods_and_the_other_port(self):
        self.ask()
        for method in ("PUT", "DELETE", "PATCH", "OPTIONS"):  # OPTIONS: so no other site may send JSON here
            status, headers, _ = self.s.call(self.s.pages, method, C.PATH, headers=USER)
            self.assertEqual((status, headers["allow"]), (405, "GET, HEAD, POST"))
        self.assertEqual(self.s.call(self.s.pages, "GET", C.PATH)[0], 401)
        self.assertEqual(self.s.call(self.s.pages, "POST", C.PATH + "/", b"{}", USER)[0], 405)
        self.assertEqual(self.s.call(self.s.pages, "POST", C.NEXT, b"{}", {**USER, "Authorization": f"Bearer {KEY}"})[0], 405)
        auth = {"Authorization": f"Bearer {KEY}"}
        self.assertEqual(self.s.call(self.s.upload, "POST", C.PATH, b"{}", auth)[0], 404)
        for method in ("GET", "HEAD", "PUT", "DELETE"):
            status, headers, _ = self.s.call(self.s.upload, method, C.NEXT, headers=auth)
            self.assertEqual((status, headers["allow"]) if method != "PUT" else (404, "POST"), (405, "POST") if method != "PUT" else (404, "POST"))
        self.nothing_kept()

    def test_the_verifiers_token_and_its_report(self):
        for token in (TOKEN, LEDGER_TOKEN, KEY + "x", ""):
            self.assertEqual(self.ask(token=token)[0], 401)
        self.assertEqual(self.topic()["why"], "unknown")
        self.assertEqual(self.s.put(token=KEY)[0], 401)  # and it opens nothing else
        one = result(command())
        for bad in ({"keys": ["a b"]}, {"keys": "AAAA"}, {"keys": ["AAAA"] * (C.LISTED + 1)}, {"halt": "Why?"}, {"halt": ""}, {"results": [{}]},
                    {"results": [{**one, "digest": "x"}]}, {"results": [{**one, "status": "<b>"}]}, {"results": [{**one, "reason": 5}]},
                    {"results": [{**one, "detail": "x"}]}, {"held": [{**one, "reason": "x"}]}, {"wait": 61}, {"wait": -1}, {"wait": True}, {"more": 1}):
            with self.subTest(bad):
                self.assertEqual(self.ask(**bad)[0], 400)
        self.assertEqual(self.topic()["why"], "unknown")

    def test_the_token_is_tried_with_an_empty_report(self):
        # As deploy/README.md has it (Deployment items, 27): 400 for the right one, 401 for another, and a line in the log is all.
        def tried(token):
            before = self.topic(), {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
            status = self.s.call(self.s.upload, "POST", C.NEXT, b"{}", {"Authorization": f"Bearer {token}"})[0]
            self.assertEqual((self.topic(), {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}), before)
            return status
        self.assertEqual([tried(KEY), tried(KEY + "x"), self.topic()["why"]], [400, 401, "unknown"])
        waits = self.held()
        self.assertEqual([tried(KEY), waits.done()], [400, False])
        self.send(command())
        self.assertEqual(waits.result(LIMIT), [command()])  # the verifier's own request was not taken for given up
        self.assertEqual(sum("commands refused 400" in line for line in self.logs), 2)
        self.assertFalse([line for line in self.logs if KEY in line])

    def test_case_59_the_topic_is_small(self):
        self.ask()
        texts = [command(n) for n in range(2 * C.RECENT)]
        for text in texts:
            self.send(text)
        self.given(results=[result(text, "a" * 32) for text in texts])
        self.ask(halt="b" * 32)
        self.assertEqual(len(self.topic()["recent"]), C.RECENT)
        self.assertLessEqual(len(json.dumps(self.topic())), 1000)


class Asked(CommandsCase):
    """The questions that wait for the owner, from the server's own ledger."""

    class Ledger(Memory):
        def open_decisions(self):
            held = self.state()["projection"]["groups"]["main"]["decisions"]
            return {name: one["seq"] for name, one in held.items() if one["state"] == "open"}

        def add(self, *args, **more):
            head = self.head()
            stored = {**ev(*args, **more), "at": AT, "seq": head["seq"] + 1, "prev": head["hash"]}
            self.events.append({**stored, "hash": L.event_hash(stored)})

    @staticmethod
    def question(text, *options):
        return {"question": text, "options": list(options), "tasks": [], "criteria": [], "asked_by": "a session"}

    def setUp(self):
        self.ledger = self.Ledger()
        super().setUp()

    def test_the_open_ones_as_they_were_last_corrected(self):
        self.assertEqual(self.list()["questions"], [])
        self.ledger.add("decision.open", "OD-D901", self.question("一？", "甲", "乙"))
        self.ledger.add("decision.open", "OD-D902", self.question("二？", "丙"))
        first = {"decision": "OD-D901", "question": "一？", "options": ["甲", "乙"], "earlier": []}
        self.assertEqual(self.list()["questions"], [first, {"decision": "OD-D902", "question": "二？", "options": ["丙"], "earlier": []}])
        self.ledger.add("decision.open", "OD-D902", self.question("二，改过？", "丙", "丁"), corrects=2)
        self.assertEqual(self.list()["questions"][1], {"decision": "OD-D902", "question": "二，改过？", "options": ["丙", "丁"], "earlier": []})
        self.ledger.add("decision.answer", "OD-D902", {"answer": "丙", "answered_by": "负责人", "file": "x", "sha256": "0" * 64})
        self.assertEqual(self.list()["questions"], [first])

    def test_the_rest_goes_on_without_the_ledger(self):
        self.ledger.fail(L.Unavailable("the store is away"))
        self.assertIsNone(self.list()["questions"])
        self.ask()
        self.assertEqual(self.send(command())[0], 201)
        self.ledger.fail(None)
        self.assertEqual(self.list()["questions"], [])

    def test_a_server_without_a_ledger(self):
        self.stop()
        self.ledger = None
        self.start()
        self.assertIsNone(self.list()["questions"])

    def test_the_ledger_in_postgresql(self):
        ledger = open_ledger_on(pg.new_schema(), init=True)
        self.addCleanup(ledger.close)
        for name in ("OD-D901", "OD-D902"):
            self.assertEqual(ledger.submit([ev("decision.open", name, self.question(f"{name}？", "甲"))])[0], 200)
        self.assertEqual(ledger.submit([ev("decision.answer", "OD-D901", {"answer": "甲", "answered_by": "负责人", "file": "x", "sha256": "0" * 64}, expect=1)])[0], 200)
        self.assertEqual(ledger.open_decisions(), {"OD-D902": 2})
        self.assertEqual(C.Questions(ledger)(), [{"decision": "OD-D902", "question": "OD-D902？", "options": ["甲"], "earlier": []}])


class Launcher(CommandsCase):
    """What a verifier with a launcher says besides (koine/0.4/A02/T01, design rows 58, 61 and 62)."""

    SESSION = {"session": "0a1b2c3d", "task": "koine/0.4/A02/T01", "account": 1, "status": "busy", "dialog": False,
               "asked": {"model": "sample-5-5", "effort": "medium", "ultracode": False},
               "actual": {"model": "sample-5-5[1m]", "effort": None, "ultracode": None}, "otherVersion": False, "oldChannel": True}
    SAID = {"answers": True, "sessions": [SESSION], "paused": ["koine/0.4/A02/T01"]}
    # What the launcher's tests, the verifier's and the page's read too.
    REPORTS = json.loads((ROOT / "tests" / "fixtures" / "launcher" / "reports.json").read_text(encoding="utf-8"))

    def topics(self):
        return json.loads(self.s.get("/api/live", USER)[2])["topics"]

    def test_how_far_a_command_is(self):
        one, two = command(1), command(2)
        self.ask()
        self.send(one)
        self.send(two)
        # Every stage there is, those too that no verifier gives yet.
        for stage in ({"at": "queued", "reason": "busy", "since": AT}, {"at": "given"}, {"at": "delivered", "over": True},
                      {"at": "not-done", "reason": "elsewhere", "detail": "2"},
                      *({"at": "not-done", "reason": "not-opened", "detail": file} for file in ("channel.mjs", "mcp.json", "prompt.md", "prompt-ultracode.md")), {"at": "counted"}):
            with self.subTest(stage):
                before = self.topic()
                self.given(launcher=self.SAID, results=[result(one, stage=stage), result(two, "refused", reason="in-hand", of=number(one))])
                rows = {row["number"]: row for row in self.list()["commands"]}
                self.assertEqual((rows[number(one)]["status"], rows[number(one)]["stage"]), ("accepted", stage))
                self.assertEqual((rows[number(two)]["of"], "stage" in rows[number(two)]), (number(one), False))
                self.assertNotEqual(self.topic(), before)  # an open page reads the list again, though the status stays
        changed, before = self.asked("SELECT max(changed) FROM commands"), self.topic()
        self.given(launcher=self.SAID, results=[result(one, stage={"at": "counted"})])
        self.assertEqual((self.asked("SELECT max(changed) FROM commands"), self.topic()), (changed, before))  # the same again is no change
        self.stop()
        self.start()
        self.assertEqual({row["number"]: row.get("stage") for row in self.list()["commands"]}, {number(one): {"at": "counted"}, number(two): None})

    def test_how_far_a_handing_over_is(self):
        """koine/0.4/A03/T01: every row of progress/data/koine-0.4/a03-t01-states.tsv gets there as it was said, with each of its reasons and details."""
        rows = [line.split("\t") for line in (ROOT.parent / "progress/data/koine-0.4/a03-t01-states.tsv").read_text(encoding="utf-8").splitlines()][1:]
        words = lambda cell: re.findall(r"[a-z0-9][a-z0-9-]*", cell.replace("账号", "3")) or [None]
        stages = [{"at": at, **({} if reason is None else {"reason": reason}), **({} if detail is None else {"detail": detail})}
                  for _, at, reasons, details, *_ in rows for reason in words(reasons) for detail in words(details)]
        # The words of a turn that is not its own, and how many notes there are of one number.
        stages += [{"at": "delivered", "detail": "merged"}, {"at": "merged", "detail": "told"}, {"at": "not-followed", "reason": "no-note", "detail": "asked-2"}, {"at": "queued", "reason": "no-note", "detail": "2", "since": AT}]
        self.assertEqual((len(rows), {"at": "not-done", "reason": "elsewhere", "detail": "unread-3"} in stages, {"at": "delivered", "detail": "opening"} in stages), (27, True, True))
        handoff = command(1, "handoff", account=2, target={"stage": "koine/0.4", "session": "0a1b2c3d"}, body={})
        self.ask()
        self.send(handoff)
        for stage in stages:
            with self.subTest(stage):
                self.given(launcher=self.SAID, results=[result(handoff, stage=stage)])
                self.assertEqual([row["stage"] for row in self.list()["commands"]], [stage])

    def test_the_topic_is_its_own(self):
        self.ask()
        before = self.topic()
        self.assertNotIn("launcher", self.topics())
        self.ask(launcher=self.SAID)
        self.assertEqual((self.topics()["launcher"], self.topic()), (self.SAID, before))
        away = {**self.SAID, "answers": False, "since": AT}
        self.ask(launcher=away)
        self.assertEqual((self.topics()["launcher"], self.topic()), (away, before))
        self.ask(launcher=None)  # and a verifier that has none any more
        self.assertIsNone(self.topics()["launcher"])
        self.ask()
        self.assertIsNone(self.topics()["launcher"])

    def test_the_seats_and_the_memory_are_said_as_they_came(self):
        for name in ("counted", "unread", "app", "leads"):
            with self.subTest(name):
                self.assertEqual(self.ask(launcher=self.REPORTS[name])[0], 200)
                self.assertEqual(self.topics()["launcher"], self.REPORTS[name])

    def test_a_report_without_the_launcher_says_nothing_of_it(self):
        self.ask(launcher=self.REPORTS["counted"])
        self.ask()
        # Not that there is none: what was said last stands, as of one that does not answer, and does not change with every report.
        silent = {**self.REPORTS["counted"], "answers": False, "since": C._utc(NOW)}
        self.assertEqual(self.topics()["launcher"], silent)
        self.now.t += 60
        self.ask(untold=True)
        self.assertEqual(self.topics()["launcher"], silent)
        # One that did not answer before has since when.
        away = {**self.SAID, "answers": False, "since": AT}
        self.ask(launcher=away)
        self.ask()
        self.assertEqual(self.topics()["launcher"], away)
        self.ask(launcher=self.SAID)
        self.assertEqual(self.topics()["launcher"], self.SAID)

    def test_a_server_that_has_just_started_and_is_told_that_something_is_left_out(self):
        self.ask()
        self.assertNotIn("launcher", self.topics())  # there never was one
        self.ask(untold=True)
        self.assertEqual(self.topics()["launcher"], {"untold": True})
        self.ask()
        self.assertEqual(self.topics()["launcher"], {"untold": True})
        self.ask(launcher=self.SAID)
        self.assertEqual(self.topics()["launcher"], self.SAID)

    def test_a_report_without_the_launcher_leaves_how_far_a_command_is(self):
        one, two = command(1), command(2)
        self.ask()
        self.send(one)
        self.send(two)
        stage = {"at": "delivered"}
        self.given(launcher=self.SAID, results=[result(one, stage=stage), result(two, "refused", reason="in-hand", of=number(one))])
        rows = lambda: {row["number"]: (row["status"], row.get("stage"), row.get("of")) for row in self.list()["commands"]}
        said = {number(one): ("accepted", stage, None), number(two): ("refused", None, number(one))}
        before = self.topic()
        self.given(results=[result(one), result(two, "refused", reason="in-hand")])
        self.assertEqual((rows(), self.topic()), (said, before))
        # What became of it does not stand still; and a report that has the launcher, or that there is none, says how far it is by leaving it out.
        self.given(results=[result(one, "withdrawn")])
        self.assertEqual(rows()[number(one)], ("withdrawn", None, None))
        for launcher in (self.SAID, None):
            self.given(launcher=self.SAID, results=[result(one, stage=stage)])
            self.given(launcher=launcher, results=[result(one)])
            self.assertEqual(rows()[number(one)], ("accepted", None, None))

    def test_what_a_session_answered(self):
        """koine/0.4/A02/T02, cases 10, 11 and 14."""
        one, two, text = command(1), command(2), "在第 3 步。\n<script>x</script>\u202e"
        said = lambda *talk: {**self.SAID, "talk": [{"number": n, "text": t} for n, t in talk]}
        rows = lambda: {row["number"]: row.get("reply") for row in self.list()["commands"]}
        self.ask(launcher=said())
        self.assertEqual(self.topics()["launcher"], {**self.SAID, "talk": True})
        self.send(one)
        self.send(two)
        before = self.topic()
        # One of a command that is not here stands in the way of no other.
        self.given(launcher=said((number(command(9)), "样例"), (number(one), text)), results=[result(one), result(two)])
        self.assertEqual(rows(), {number(one): text, number(two): None})
        self.assertNotEqual(self.topic(), before)
        self.assertNotIn("script", json.dumps([self.topics(), self.logs]))
        # The first stands, and the same again is no change.
        before = self.topic()
        self.given(launcher=said((number(one), "另一个")))
        self.assertEqual((rows()[number(one)], self.topic()), (text, before))
        self.stop()
        self.start()
        self.assertEqual(rows(), {number(one): text, number(two): None})
        # It goes with its command.
        for n in range(10, 10 + C.KEEP):
            self.ask(launcher=said())
            self.send(command(n))
            self.given(launcher=said(), results=[result(command(n))])
        self.assertNotIn(number(one), rows())
        self.assertEqual(self.asked("SELECT count(*) FROM replies"), [(0,)])

    def test_what_is_no_answer_of_a_session(self):
        self.ask()
        talk = lambda *given: {**self.SAID, "talk": list(given)}
        good = {"number": number(command()), "text": "样例"}
        for fine in (talk(), talk(*[good] * 10), talk({**good, "text": "\N{GRINNING FACE}" * 4000}), talk({**good, "text": "a\n\tb"})):
            self.assertEqual(self.ask(launcher=fine)[0], 200)
        for wrong in (talk(*[good] * 11), talk({**good, "text": "长" * 4001}), talk({**good, "text": ""}), talk({**good, "text": 5}), talk({**good, "text": "a\x07"}), talk({**good, "text": "a\rb"}),
                      talk({**good, "number": "x"}), talk({**good, "more": 1}), talk({"number": good["number"]}), talk("x"), {**self.SAID, "talk": "x"}):
            with self.subTest(wrong=wrong):
                self.assertEqual(self.ask(launcher=wrong)[0], 400)

    # Between the sessions (koine/0.4/A02/T02).

    def notice(self, n=1, rev=1, **more):
        """One of a task's sessions to another's; without its text with `text=None`."""
        value = {"number": f"notice-20270115T08{n // 60:02}{n % 60:02}Z-{n:08x}", "rev": rev, "at": AT, "from": {"task": "koine/0.4/A02/T02", "account": 1, "session": "0a1b2c3d"},
                 "to": {"task": "kalyx/0.3/F06/T01", "account": 2, "session": "0a1b2c3e"}, "state": "delivered", "since": AT, "text": f"样例 {n}", **more}
        return {name: one for name, one in value.items() if one is not None}

    def noticed(self, *given, missed=(), **more):
        return {**self.SAID, "notices": {"list": list(given), "missed": list(missed), **more}}

    def test_the_notices_between_the_sessions(self):
        """Cases 23, 24, 26, 27 and 34."""
        self.ask(launcher=self.noticed())
        self.assertNotIn("notices", self.list())  # where there is none, all is as it was
        self.assertEqual((self.topics()["launcher"], "notices" in self.topic()), (self.SAID, False))
        text = "接口改了。\n<script>x</script>"
        sent = self.notice(text=text, kind="criterion", about="koine/0.4/A02/T02 D3", ledger={"is": "stored", "seq": 41})
        self.assertEqual(self.ask(launcher=self.noticed(sent))[0], 200)
        self.assertEqual(self.list()["notices"], {"list": [sent], "missed": []})
        self.assertNotIn("script", json.dumps([self.topics(), self.logs]))
        # The same again, and an older change of it that comes late, are no change; the receipt is, and does not bring the text.
        before = self.topic()
        self.ask(launcher=self.noticed(sent))
        self.assertEqual(self.topic(), before)
        acked = self.notice(rev=3, text=None, ack={"at": AT, "ledger": {"is": "queued"}})
        self.ask(launcher=self.noticed(acked))
        self.assertNotEqual(self.topic(), before)
        self.ask(launcher=self.noticed(self.notice(rev=2, text=None, state="unknown")))
        self.assertEqual(self.list()["notices"]["list"], [{**acked, "text": text}])
        self.stop()
        self.start()
        self.assertEqual(self.list()["notices"]["list"], [{**acked, "text": text}])
        # One without its text, which this file does not have: nothing is shown of it, and it stands in the way of no other.
        self.assertEqual(self.ask(launcher=self.noticed(self.notice(2, text=None), self.notice(3)))[0], 200)
        self.assertEqual([one["text"] for one in self.list()["notices"]["list"]], ["样例 3", text])
        before, missed = self.topic(), [{"task": "koine/0.4/A02/T02", "n": 191}]
        self.ask(launcher=self.noticed(missed=missed, unread=True))
        self.assertNotEqual(self.topic(), before)
        self.assertEqual({name: value for name, value in self.list()["notices"].items() if name != "list"}, {"missed": missed, "unread": True})
        # A report that says nothing of the launcher says nothing of this either; and no command is there for any of it.
        self.ask()
        self.assertEqual(self.list()["notices"]["missed"], missed)
        self.assertEqual((self.list()["commands"], self.topic()["waiting"]), ([], 0))

    def test_case_26_how_many_notices_are_kept(self):
        other = {"task": "krepi/0.1/F00/T01", "account": 1, "session": "0a1b2c3f"}
        one = command()
        self.ask()
        self.send(one)
        self.given(launcher={**self.noticed(self.notice(1, **{"from": other})), "talk": [{"number": number(one), "text": "样例"}]}, results=[result(one)])
        for n in range(2, 62, 5):
            self.assertEqual(self.ask(launcher=self.noticed(*(self.notice(m) for m in range(n, n + 5))))[0], 200)
        kept = [item["number"] for item in self.list()["notices"]["list"]]
        self.assertEqual(kept, [self.notice(n)["number"] for n in (*range(61, 11, -1), 1)])
        for k in range(1, 5):
            source = {"task": f"krepi/0.1/F00/T{k:02}", "account": 1, "session": "0a1b2c3f"}
            for n in range(100 * k, 100 * k + 50, 5):
                self.ask(launcher=self.noticed(*(self.notice(m, **{"from": source}) for m in range(n, n + 5))))
        kept = self.list()["notices"]["list"]
        self.assertEqual((len(kept), kept[-1]["number"]), (200, self.notice(100)["number"]))
        self.assertEqual([row["reply"] for row in self.list()["commands"]], ["样例"])  # what the owner was answered is not driven out

    def test_what_is_no_notice(self):
        self.ask()
        many, entry = {"type": "batch.phase", "subject": "koine/0.4/A02/T01", "code": "phase-order", "reason": "次序不对"}, lambda **more: {"ledger": {"is": "refused", "code": "not-open", "reason": "没有开着", **more}}
        for good in (self.notice(), self.notice(text="\N{GRINNING FACE}" * 2000), self.notice(to={"task": "kalyx/0.3/F06/T01"}, state="left", why="no-session", since=None), self.notice(**entry()),
                     self.notice(rejected=[many] * 5), self.notice(ack={"at": AT, **entry(), "rejected": [many]}), self.notice(kind="prerequisite", about="koine#2248")):
            with self.subTest(good=good):
                self.assertEqual(self.ask(launcher=self.noticed(good))[0], 200)
        for wrong in (self.notice(number="x"), self.notice(rev=-1), self.notice(rev="1"), self.notice(at="now"), self.notice(state="sent"), self.notice(state=[]), self.notice(why="/a/path"), self.notice(since=5),
                      self.notice(more=1), self.notice(to={"account": 1}), self.notice(to={"task": "x"}), self.notice(to={"task": "a" * 33 + "/0.4/A02/T02"}), self.notice(to={"task": "koine/0." + "4" * 30000 + "/A02/T02"}), self.notice(about="a" * 33 + "/0.4/A02/T02"), self.notice(**{"from": {"task": "koine/0.4/A02/T02", "account": 10}}), self.notice(**{"from": "koine"}),
                      self.notice(to={"task": "koine/0.4/A02/T02", "name": "x"}), self.notice(about="请看 koine"), self.notice(kind="A kind"), self.notice(text="长" * 2001), self.notice(text="a\x07"), self.notice(text=5),
                      self.notice(ledger="stored"), self.notice(**entry(**{"is": "done"})), self.notice(**entry(seq="1")), self.notice(**entry(code="A code")), self.notice(**entry(reason="长" * 201)),
                      self.notice(rejected=[many] * 6), self.notice(rejected=[{**many, "note": "x"}]), self.notice(rejected=5), self.notice(ack={}), self.notice(ack={"at": AT, "text": "x"}), 5):
            with self.subTest(wrong=wrong):
                self.assertEqual(self.ask(launcher=self.noticed(wrong))[0], 400)
        for wrong in (self.noticed(*[self.notice()] * 6), self.noticed(missed=[{"task": "x", "n": 1}]), self.noticed(missed=[{"task": "koine/0.4/A02/T02", "n": -1}]), self.noticed(unread=False), self.noticed(more=1),
                      {**self.SAID, "notices": []}, {**self.SAID, "notices": {"list": []}}):
            with self.subTest(wrong=wrong):
                self.assertEqual(self.ask(launcher=wrong)[0], 400)

    def test_what_the_ledger_does_not_have_of_a_session(self):
        """koine/0.4/A02/T02, cases 46, 51 and 54: in the topic, of each session, in words alone."""
        report, other = {"batch": 2, "phase": "review", "round": 1, "edge": "back", "is": "refused", "code": "batch-not-open"}, {"type": "batch.phase", "code": "phase-order", "task": "koine/0.4/A02/T02"}
        said = lambda **more: {**self.SAID, "sessions": [{**self.SESSION, **more}]}
        self.ask()
        for good in (said(unwritten=[report, {"batch": 2, "phase": "fixing", "is": "queued"}], refused=[other, {"type": "decision.open", "code": "other"}]), said(unwritten=[report] * 5), said()):
            with self.subTest(good=good):
                self.assertEqual(self.ask(launcher=good)[0], 200)
                self.assertEqual(self.topics()["launcher"], good)
        for wrong in (*(said(unwritten=[{**report, **more}]) for more in ({"is": "stored"}, {"is": []}, {"batch": "2"}, {"batch": -1}, {"phase": "改正中"}, {"phase": None}, {"round": 1.5}, {"edge": "x"}, {"edge": []}, {"code": "A code"}, {"reason": "x"})),
                      *(said(refused=[{**other, **more}]) for more in ({"task": "请看"}, {"type": "/a/path"}, {"code": None}, {"reason": "x"})),
                      said(unwritten=[report] * 6), said(refused=[other] * 6), said(unwritten=None), said(unwritten=[5]), said(refused=[{"type": "x"}])):
            with self.subTest(wrong=wrong):
                self.assertEqual(self.ask(launcher=wrong)[0], 400)

    def test_what_is_no_context_and_no_session_that_leads_a_stage(self):
        """koine/0.4/A03/T01, design rows 59, 61 and 62: what they are, test_the_seats_and_the_memory_are_said_as_they_came has."""
        one, other = self.REPORTS["leads"]["leads"]
        said = lambda *leads, **more: {**self.SAID, "sessions": [{**self.SESSION, **more}], "leads": list(leads)}
        self.ask()
        handed = {**other["handed"], "at": AT}
        for good in (said(), said(context=0), said(context=100), said(*[one] * 32), said({**one, "context": 0}), said({name: value for name, value in one.items() if name != "context"}),
                     # Design rows 15 and 42, and state 10: which one it took over from, which took over from it and when, and whether its note says all.
                     said({**one, "from": "0a1b2c3d"}, {**other, "from": "0a1b2c3d", "handed": handed}), said({**one, "note": "whole"}, {**one, "note": "partial"})):
            with self.subTest(good=good):
                self.assertEqual(self.ask(launcher=good)[0], 200)
                self.assertEqual(self.topics()["launcher"], good)
        for wrong in (*(said(context=context) for context in (-1, 101, 79.5, True, "80", None)), *(said({**one, "context": context}) for context in (-1, 101, 79.5, True, "80", None)),
                      *(said({**one, **more}) for more in ({"session": "x"}, {"stage": "koine/0.4/A03/T01"}, {"stage": "Koine 0.4"}, {"stage": None}, {"account": 0}, {"status": "asleep"}, {"status": []}, {"asked": None}, {"actual": {"model": "x"}},
                                                           {"title": "x"}, {"link": "https://x"}, {"task": "koine/0.4/A03/T01"}, {"handed": None}, {"handed": {}}, {"handed": {**other["handed"], "name": "x"}}, {"handed": {**other["handed"], "session": "x"}},
                                                           {"handed": {**handed, "at": "now"}}, {"handed": {**handed, "at": None}}, {"handed": {"at": AT}}, {"from": None}, {"from": "the app"}, {"from": {"session": "0a1b2c3d"}},
                                                           {"note": True}, {"note": []}, {"note": "2027-01-15-project.md"}, {"kept": {"number": number(command())}})),
                      *(said({key: value for key, value in one.items() if key != name}) for name in ("session", "stage", "account", "status", "asked", "actual")),
                      said(*[one] * 33), said(5), {**self.SAID, "leads": None}, {**self.SAID, "leads": {}}):
            with self.subTest(wrong=wrong):
                self.assertEqual(self.ask(launcher=wrong)[0], 400)

    def test_what_is_nothing_of_the_antigravity_app(self):
        """koine/0.4/A02/T04, row 56: what it is, test_the_seats_and_the_memory_are_said_as_they_came has."""
        said, one = self.REPORTS["app"]["antigravity"], self.REPORTS["app"]["antigravity"]["sessions"][1]
        self.ask()
        ask = lambda **more: self.ask(launcher={**self.SAID, "antigravity": {**said, **more}})[0]
        for good in ({"app": "app-closed", "account": None, "sessions": []}, {"account": "other"}, {"accounts": []}, {"sessions": [{**one, "archived": AT, "queued": one["queued"] * 5}] * 50}):
            with self.subTest(good=good):
                self.assertEqual(ask(**good), 200)
        for wrong in ({"app": "closed"}, {"app": []}, {"account": 0}, {"account": True}, {"account": "a name"}, {"accounts": ["1"]}, {"accounts": [1] * 10}, {"accounts": None}, {"more": 1}, {"sessions": None}, {"sessions": [one] * 51}, {"sessions": [5]},
                      *({"sessions": [{**one, **more}]} for more in ({"session": "x"}, {"task": "/a/path"}, {"account": 10}, {"status": "asleep"}, {"status": []}, {"asked": None}, {"actual": "a b"}, {"title": "x"},
                                                                     {"archived": None}, {"archived": "2027-01-15"}, {"archived": True}, {"queued": []}, {"queued": one["queued"] * 6}, {"queued": ["x"]}, {"late": "x"}))):
            with self.subTest(wrong=wrong):
                self.assertEqual(ask(**wrong), 400)
        for wrong in (None, [], {}, {name: value for name, value in said.items() if name != "account"}):
            with self.subTest(wrong=wrong):
                self.assertEqual(self.ask(launcher={**self.SAID, "antigravity": wrong})[0], 400)

    def test_case_39_what_is_no_report(self):
        one, session = command(), self.SESSION
        self.ask()
        self.send(one)
        with_session = lambda **more: {**self.SAID, "sessions": [{**session, **more}]}
        with_seats = lambda total=(1, 6), **accounts: {**self.SAID, "seats": {"total": list(total), "accounts": {name[1:]: two for name, two in accounts.items()}}}
        with_memory = lambda swap=None, programs=(): {**self.SAID, "memory": {"swap": swap, "programs": programs if isinstance(programs, str) else list(programs)}}
        for good in (with_seats(), with_seats(_1=[0, 3], _9=[4, 3]), with_memory(), with_memory("very-tight", [{"name": "a program", "mb": 6656}] * 10), with_memory("unread", "unread"),
                     with_memory(programs=[{"name": name, "mb": 1} for name in ("程序 2.1", "\N{GRINNING FACE}" * 64)]),
                     with_session(status="lost"), with_session(status="stopped", archived=AT, record="unread")):
            with self.subTest(good=good):
                self.assertEqual(self.ask(launcher=good)[0], 200)
        for wrong in (with_seats(total=(1,)), with_seats(total=(-1, 6)), with_seats(total=(True, 6)), with_seats(total=(1.5, 6)), with_seats(total=(1, 10**9)), with_seats(_0=[1, 3]), with_seats(_10=[1, 3]),
                      with_seats(_1=[1]), with_seats(_1=3), {**self.SAID, "seats": []}, {**self.SAID, "seats": {}}, {**self.SAID, "seats": {"total": [1, 6]}}, {**self.SAID, "seats": {"unread": []}},
                      {**self.SAID, "seats": {"unread": [0]}}, {**self.SAID, "seats": {"unread": [1], "total": [1, 6], "accounts": {}}}, with_memory("full"), with_memory([]), with_memory(programs="many"),
                      with_memory(programs=[{"name": "/a/path", "mb": 1}]), with_memory(programs=[{"name": "", "mb": 1}]), with_memory(programs=[{"name": "a", "mb": "1"}]),
                      *(with_memory(programs=[{"name": name, "mb": 1}]) for name in ("a" * 65, "a\nb", "a\x85b", "a\u200bb", "a\u202eb", "a\u2028b", "a\u2029b", "a\U000e0041b")),
                      with_memory(programs=[{"name": "a", "mb": 1, "pid": 5}]), with_memory(programs=[{"name": "a", "mb": 1}] * 11), {**self.SAID, "memory": {"swap": None}}, {**self.SAID, "memory": None},
                      with_session(archived="now"), with_session(record="gone"), with_session(link="x")):
            with self.subTest(launcher=wrong):
                self.assertEqual(self.ask(launcher=wrong)[0], 400)
        for wrong in ([], {}, {**self.SAID, "more": 1}, {**self.SAID, "answers": 1}, {**self.SAID, "since": "now"}, {**self.SAID, "paused": ["x"]},
                      {**self.SAID, "sessions": [session] * 51}, with_session(title="t"), with_session(session="0a1b2c3"), with_session(task="/a/path"),
                      with_session(account=0), with_session(account=True), with_session(status="asleep"), with_session(status=[]), with_session(dialog=0),
                      with_session(asked={}), with_session(actual={**session["actual"], "model": "a b"}), with_session(actual={**session["actual"], "ultracode": 0})):
            with self.subTest(launcher=wrong):
                self.assertEqual(self.ask(launcher=wrong)[0], 400)
        for wrong in ([], {}, {"reason": "busy"}, {"at": "Queued"}, {"at": "queued", "over": False}, {"at": "queued", "since": "x"},
                      {"at": "not-done", "detail": "/a/path"}, {"at": "not-done", "detail": "../x"}, {"at": "given", "until": 5}):
            with self.subTest(stage=wrong):
                self.assertEqual(self.ask(results=[result(one, stage=wrong)])[0], 400)
        self.assertEqual(self.ask(results=[result(one, of="koine")])[0], 400)
        self.assertEqual(self.ask(held=[result(one, stage={"at": "given"})])[0], 400)
        self.assertEqual(self.states(), [(number(one), None)])

    def test_a_file_from_before_and_the_server_from_before(self):
        one, two = command(1), command(2)
        self.stop()
        self.file.unlink()
        names = "number, digest, received, withdraws, command, changed, status"
        old = lambda text: (number(text), digest(text), AT, 0, text, 1, "accepted")
        with contextlib.closing(sqlite3.connect(self.file)) as db:
            db.executescript(C.SCHEMA.replace(", more TEXT", ""))
            db.execute(f"INSERT INTO commands ({names}) VALUES (?, ?, ?, ?, ?, ?, ?)", old(one))
            db.commit()
        self.start()
        self.given(launcher=self.SAID, results=[result(one, stage={"at": "done"})])
        self.assertEqual(self.list()["commands"][0]["stage"], {"at": "done"})
        # The server from before looks at the version and names the columns it writes and reads.
        with contextlib.closing(sqlite3.connect(self.file)) as db:
            self.assertEqual(db.execute("PRAGMA user_version").fetchone(), (1,))
            db.execute(f"INSERT INTO commands ({names}) VALUES (?, ?, ?, ?, ?, ?, ?)", old(two))
            db.commit()
        self.assertEqual(self.states(), [(number(two), "accepted"), (number(one), "accepted")])


class Options(unittest.TestCase):
    def test_case_56_without_a_token_there_is_nothing_of_it(self):
        with tempfile.TemporaryDirectory() as tmp:
            hub = live.Hub(COMMIT)
            s = Servers(tmp, hub=hub)
            try:
                self.assertNotIn("commands", json.loads(s.get("/api/live", USER)[2])["topics"])
                self.assertEqual(s.get(C.PATH, USER)[0], 404)
                status, headers, _ = s.call(s.pages, "POST", C.PATH, b"{}", {**USER, "Content-Type": "application/json", "Origin": ORIGINS[0]})
                self.assertEqual((status, headers["allow"]), (405, "GET, HEAD"))
                self.assertEqual(s.call(s.upload, "POST", C.NEXT, b"{}", {"Authorization": f"Bearer {TOKEN}"})[0], 404)
                self.assertFalse((Path(tmp) / "volume" / C.FILE).exists())
            finally:
                hub.close()
                s.stop()

    def test_case_57_the_token_is_none_of_the_others_and_the_origins_are_given(self):
        self.assertIsNone(C.origins_of(None, None, (TOKEN,)))
        self.assertEqual(C.origins_of(KEY, ",".join(ORIGINS), (TOKEN, None, None)), ORIGINS)
        for token, origins in ((TOKEN, ORIGINS[0]), (LEDGER_TOKEN, ORIGINS[0]), ("s" * 40, ORIGINS[0]), (None, ORIGINS[0]), (KEY, None), (KEY, ""),
                               (KEY, "atlas.example"), (KEY, f"{ORIGINS[0]}/"), (KEY, f"{ORIGINS[0]},"), (KEY, "https://*.example")):
            with self.subTest(token=token, origins=origins), self.assertRaises(SystemExit):
                C.origins_of(token, origins, (TOKEN, LEDGER_TOKEN, "s" * 40))

    def test_case_57_the_server_does_not_start(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(server, "make_servers") as bound:
            root = Path(tmp)
            (root / "site").mkdir()
            (root / "site" / "index.html").write_text("<!doctype html>")
            (root / "token").write_text(TOKEN)
            (root / "short").write_text("v" * 31)
            for name in ("token", "short"):
                with self.subTest(name), self.assertRaises(SystemExit):
                    server.serve(root / "site", root / "volume", token_file=root / "token", commands_token_file=root / name, site_origins=ORIGINS[0])
            bound.assert_not_called()

    def test_the_command_line(self):
        names = inspect.signature(server.serve)
        with mock.patch.object(server, "serve") as serve:
            cli.main(["serve", "--site", "s", "--data", "d", "--token-file", "t", "--commands-token-file", "c", "--site-origins", "o"])
            cli.main(["serve", "--site", "s", "--data", "d", "--token-file", "t"])
        given = [names.bind(*call.args, **call.kwargs).arguments for call in serve.call_args_list]
        self.assertEqual([(g["commands_token_file"], g["site_origins"]) for g in given], [("c", "o"), (None, None)])


if __name__ == "__main__":
    unittest.main()

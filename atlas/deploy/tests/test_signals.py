"""The topics `github` and `mac` of the live channel (koine/0.4/A01/T00 D1): what each says, when it is said, and
that the threads behind them end. Nothing sleeps: the clocks stand still until a case moves them, and the pause
between two readings of the run table lasts until a case ends it."""

import calendar
import tempfile
import threading
import unittest
from pathlib import Path

from atlas_server import inbound as I
from atlas_server import signals as S
from atlas_server.server import LEDGER_POST, LEDGER_WAIT

from .helpers import TOKEN, bundle_tar
from .test_inbound import (A, B, C, D, ELEVEN, LIMIT, NOON, NOW, OTHER, REPO, Clock, Served, check, fork, payload,
                           pull, push)
from .test_ledger import LEDGER_TOKEN
from .test_live import Memory

NONE = {"total": 0, "running": 0, "failed": [], "failures": 0, "cancelled": 0}


def row(event, value, repo=REPO):
    return I.row_of(event, repo, I.delivered(event, payload(event, value, repo)))


def pulls(*values, **kw):
    return [row("pull_request", v, **kw) for v in values]


def checks(*values, **kw):
    return [row("check_run", v, **kw) for v in values]


def ended(ident, conclusion="success", head=A, **kw):
    return check(ident, head, "completed", conclusion, completed=ELEVEN, **kw)


class Topic:
    """A hub's `publish` that keeps what it is given."""

    def __init__(self):
        self.values = []
        self.cond = threading.Condition()

    def __call__(self, name, value):
        with self.cond:
            self.values.append((name, value))
            self.cond.notify_all()

    def take(self, count):
        """The last value, once `count` have come, and no more than these."""
        with self.cond:
            assert self.cond.wait_for(lambda: len(self.values) >= count, LIMIT), "the topic was not published"
            assert len(self.values) == count, self.values
            return self.values[-1][1]


class Followed:
    """The topic `github` over a run table of its own."""

    def __init__(self, file, rows=(), pause=True):
        self.logs, self.clock, self.topic = [], Clock(), Topic()
        self.waiting = threading.Semaphore(0)  # released when the thread starts to wait on the table
        self.paused = threading.Semaphore(0)  # released when it starts to pause
        self.go = threading.Semaphore(0)  # ends a pause
        self.pauses = []
        self.runs = I.Runs(file, now=Clock(NOW), clock=self.clock, wait_hook=self.waiting.release)
        if rows:
            self.runs.fill(rows)
        self.github = S.Github(self.runs, self.topic, self.logs.append, self.pause if pause else None)

    def pause(self, seconds):
        self.pauses.append(seconds)
        self.paused.release()
        self.go.acquire(timeout=LIMIT)

    def after_pause(self):
        """End the pause the thread is in, or comes to."""
        assert self.paused.acquire(timeout=LIMIT), "the thread did not pause"
        self.go.release()

    def close(self):
        self.runs.close()
        self.go.release()
        self.github.close()


class GithubCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.file = Path(self.tmp.name) / "runs.sqlite"

    def follow(self, *rows, **kw):
        f = Followed(self.file, rows, **kw)
        self.addCleanup(f.close)
        return f

    def value(self, *rows):
        """What a server that starts with these rows says."""
        f = Followed(self.file, rows)
        f.close()
        self.file.unlink()
        return f.topic.values[0][1]

    def of_pull(self, *rows):
        return self.value(*pulls(pull()), *rows)["pulls"][0]["checks"]


class Github(GithubCase):
    def test_open_pull_requests_and_heads_of_main_with_their_checks(self):
        value = self.value(
            *pulls(pull(12, B, draft=True, branch="work/b"), pull(3, A, branch="work/a"),
                   pull(4, C, state="closed", closed=NOON), pull(5, C, state="closed", closed=NOON, merged_at=NOON)),
            *pulls(pull(1, D), repo=OTHER), row("push", push(C)),
            *checks(ended(1), check(2, name="test", status="in_progress"), check(3, name="lint"),
                    ended(4, "failure", name="docs"), ended(5, head=C), ended(6, "failure", head=D)))
        self.assertEqual(value, {
            "state": "ok",
            "repos": [{"repo": REPO, "checks": True}, {"repo": OTHER, "checks": False}],
            "pulls": [
                {"repo": REPO, "number": 3, "state": "open", "branch": "work/a",
                 "checks": {**NONE, "total": 4, "running": 2, "failed": ["docs"], "failures": 1}},
                {"repo": REPO, "number": 12, "state": "draft", "branch": "work/b", "checks": NONE},
                {"repo": OTHER, "number": 1, "state": "open", "branch": "topic", "checks": NONE}],
            "mains": [{"repo": REPO, "head": C, "checks": {**NONE, "total": 1}}]})

    def test_what_counts_as_failed(self):
        for conclusion, failed, cancelled in (
                ("success", 0, 0), ("neutral", 0, 0), ("skipped", 0, 0), ("failure", 1, 0), ("timed_out", 1, 0),
                ("startup_failure", 1, 0), ("cancelled", 0, 1), ("stale", 0, 1), ("action_required", 0, 1)):
            with self.subTest(conclusion):
                self.assertEqual(self.of_pull(*checks(ended(1, conclusion))),
                                 {"total": 1, "running": 0, "failed": ["build"] * failed, "failures": failed,
                                  "cancelled": cancelled})

    def test_five_failed_checks_by_name_and_the_count_of_all(self):
        got = self.of_pull(*checks(*(ended(n, "failure", name=f"job {n}") for n in range(7, 0, -1))))
        self.assertEqual((got["failed"], got["failures"]), ([f"job {n}" for n in range(1, 6)], 7))

    def test_of_checks_with_one_name_the_latest_counts(self):
        again = checks(ended(1, "failure"), ended(3), ended(2, "failure"))
        self.assertEqual(self.of_pull(*again), {**NONE, "total": 1})
        self.assertEqual(self.of_pull(*again, *checks(check(4))), {**NONE, "total": 1, "running": 1})
        self.assertEqual(self.of_pull(*again, *checks(ended(4, "failure")))["failures"], 1)

    def test_nothing_of_a_fork(self):
        ours, main = pulls(pull()), row("push", push(C))
        one = self.value(*ours, main, *checks(ended(1)))
        self.assertEqual(self.value(*ours, main, *pulls(fork()), *checks(ended(1), ended(2, "failure", head=B))), one)
        # a check of a commit no pull request of ours names is not known to be ours
        self.assertEqual(self.value(*ours, main, *checks(ended(1), ended(2, "failure", head=D))), one)

    def test_an_empty_table_and_one_that_cannot_be_used(self):
        self.file.mkdir()  # SQLite cannot open it, and it is not damaged either
        f = self.follow()
        self.assertEqual(f.topic.take(1), {"state": "unusable"})
        self.file.rmdir()
        f.clock.t += I.RETRY
        f.after_pause()
        self.assertEqual(f.topic.take(2), {"state": "empty"})
        f.runs.fill(pulls(pull()))
        f.after_pause()
        self.assertEqual(f.topic.take(3)["state"], "ok")
        self.assertEqual((f.pauses[:2], f.logs), ([I.RETRY, S.GAP], []))  # the run table logs it itself

    def test_a_change_is_told_at_once_and_a_burst_in_a_few_readings(self):
        f = self.follow(*pulls(pull()))
        f.after_pause()
        self.assertTrue(f.waiting.acquire(timeout=LIMIT))
        f.runs.fill(checks(check(1, name="job 1")))  # while it waits: no pause before this one
        self.assertEqual(f.topic.take(2)["pulls"][0]["checks"], {**NONE, "total": 1, "running": 1})
        self.assertTrue(f.paused.acquire(timeout=LIMIT))
        for n in range(1, 41):  # while it pauses: 80 changes
            f.runs.fill(checks(check(n, name=f"job {n}")))
            f.runs.fill(checks(ended(n, name=f"job {n}")))
        f.go.release()
        self.assertEqual(f.topic.take(3)["pulls"][0]["checks"], {**NONE, "total": 40})
        f.after_pause()
        self.assertTrue(f.waiting.acquire(timeout=LIMIT))  # nothing was left out: it waits again
        f.topic.take(3)
        self.assertEqual(set(f.pauses), {S.GAP})

    def test_a_pull_request_that_is_closed_goes(self):
        f = self.follow(*pulls(pull()))
        f.after_pause()
        f.runs.fill(pulls(pull(state="closed", updated=NOON, closed=NOON)))
        self.assertEqual(f.topic.take(2)["pulls"], [])

    def test_the_thread_ends_with_the_server(self):
        f = self.follow(*pulls(pull()))
        f.after_pause()
        self.assertTrue(f.waiting.acquire(timeout=LIMIT))
        f.close()  # while it waits on the table
        self.assertFalse(f.github._thread.is_alive())
        f.topic.take(1)  # a table that closed is not one that cannot be used
        f = self.follow(pause=False)  # with the pause of the server itself
        f.close()
        self.assertFalse(f.github._thread.is_alive())


class Mac(unittest.TestCase):
    def setUp(self):
        self.topic, self.now, self.clock = Topic(), Clock(NOW), Clock(1000)
        self.mac = S.Mac(self.topic, self.now, self.clock)
        self.addCleanup(self.mac.close)

    def look(self):
        """Have the thread look at its clock, which a case has moved."""
        with self.mac._cond:
            self.mac._cond.notify_all()

    def test_nothing_is_known_before_the_first_contact(self):
        self.assertEqual(self.topic.take(1), {"state": "unknown", "since": "2026-12-24T12:00:00Z"})
        self.clock.t += 10 * S.SILENCE
        with self.mac._cond:
            self.assertIsNone(self.mac._look())  # nor is it ever offline
        self.topic.take(1)

    def test_a_contact_a_silence_and_a_contact_again(self):
        self.mac.contact()
        self.assertEqual(self.topic.take(2), {"state": "online"})
        self.clock.t += 200
        self.now.t += 200
        self.mac.contact()
        self.topic.take(2)  # a contact while it is online is no news
        self.clock.t += S.SILENCE
        with self.mac._cond:
            self.assertEqual(self.mac._look(), 0)
        self.topic.take(2)
        self.clock.t += 1
        self.now.t = calendar.timegm((2030, 1, 1, 0, 0, 0))  # the time of day may jump; the silence is measured apart
        self.look()
        self.assertEqual(self.topic.take(3), {"state": "offline", "last": "2026-12-24T12:03:20Z"})
        self.mac.contact()
        self.assertEqual(self.topic.take(4), {"state": "online"})

    def test_the_thread_ends_with_the_server(self):
        self.mac.contact()
        self.mac.close()
        self.assertFalse(self.mac._thread.is_alive())


class Contacts(unittest.TestCase):
    def test_which_requests_are_a_contact(self):
        topic = Topic()
        mac = S.Mac(topic, Clock(NOW), Clock())
        self.addCleanup(mac.close)
        told = []
        mac.contact = lambda: told.append(1)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        s = Served(tmp.name, ledger=Memory(3), mac=mac)
        self.addCleanup(lambda: s.stopped or s.stop())
        requests = (("PUT", "/api/bundle", TOKEN, bundle_tar()), ("GET", LEDGER_WAIT + "?after=0", LEDGER_TOKEN, None),
                    *(("POST", path, LEDGER_TOKEN, b"{}") for path in LEDGER_POST),
                    ("POST", I.ROWS, LEDGER_TOKEN, b'{"rows":[]}'), ("GET", I.WAIT, TOKEN, None),
                    ("GET", I.WAIT, LEDGER_TOKEN, None))
        for method, path, token, body in requests:
            with self.subTest(method=method, path=path):
                told.clear()
                wrong = s.call(s.upload, method, path, body, {"Authorization": f"Bearer {token}x"})
                self.assertEqual((wrong.status, told), (401, []))
                self.assertNotEqual(s.call(s.upload, method, path, body, {"Authorization": f"Bearer {token}"}).status, 401)
                self.assertEqual(told, [1])
        told.clear()
        self.assertEqual(s.call(s.upload, "GET", "/api/health").status, 200)
        self.assertEqual(told, [])
        f = s.held(f"?table={s.table}&after={s.cursor}&timeout=60")
        self.assertEqual(told, [1])  # a long poll counts when it starts
        s.stop()
        f.result(LIMIT)


if __name__ == "__main__":
    unittest.main()

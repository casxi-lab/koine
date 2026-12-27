"""The topics `github` and `mac` of the live channel (koine/0.4/A01/T00 D1, koine/0.4/A01/T01 D5; the times and what
ended in the last day: koine/0.4/A01/T02 D2): what each says, when it is said, and that the threads behind them end.
Nothing sleeps: the clocks stand still until a case moves them, and the pause between two readings of the run table
lasts until a case ends it."""

import calendar
import json
import tempfile
import threading
import unittest
from pathlib import Path

from atlas_server import inbound as I
from atlas_server import signals as S
from atlas_server.server import LEDGER_POST, LEDGER_WAIT

from .helpers import TOKEN, bundle_tar
from .test_inbound import (A, B, C, D, ELEVEN, KEPT_NOWHERE, LIMIT, NOON, NOW, OTHER, REPO, TEN, Clock, Served,
                           check, fork, payload, pull, push, review, reviewed)
from .test_ledger import LEDGER_TOKEN
from .test_live import Memory

NONE = {"total": 0, "running": 0, "failed": [], "failures": 0, "cancelled": 0}


def row(event, value, repo=REPO):
    return I.row_of(event, repo, I.delivered(event, payload(event, value, repo)))


def pulls(*values, **kw):
    return [row("pull_request", v, **kw) for v in values]


def checks(*values, **kw):
    return [row("check_run", v, **kw) for v in values]


def reviews(*values):
    return [I.row_of(I.REVIEW, REPO, I.delivered(I.REVIEW, reviewed(v))) for v in values]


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

    def pull(self, *rows):
        return self.value(*pulls(pull()), *rows)["pulls"][0]

    def of_pull(self, *rows):
        return self.pull(*rows)["checks"]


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
                {"repo": REPO, "number": 3, "state": "open", "branch": "work/a", "head": A[:9],
                 "checks": {**NONE, "total": 4, "running": 2, "failed": ["docs"], "failures": 1},
                 "runs": [["docs", "failed"], ["build", "passed"], ["lint", "running"], ["test", "running"]],
                 "at": ELEVEN},
                {"repo": REPO, "number": 12, "state": "draft", "branch": "work/b", "head": B[:9], "checks": NONE,
                 "runs": []},
                {"repo": OTHER, "number": 1, "state": "open", "branch": "topic", "head": D[:9], "checks": NONE,
                 "runs": []}],
            "forks": [],
            "ended": [{"repo": REPO, "number": 4, "state": "closed", "at": NOON},
                      {"repo": REPO, "number": 5, "state": "merged", "at": NOON}],
            "mains": [{"repo": REPO, "head": C, "checks": {**NONE, "total": 1}, "at": ELEVEN}]})

    def test_how_large_one_is_when_a_delivery_has_said_it(self):  # koine/0.4/A01/T03
        self.assertEqual(self.value(*pulls(pull(lines=(120, 8, 6))))["pulls"][0]["lines"], [120, 8, 6])
        self.assertEqual(self.value(*pulls(pull(lines=(0, 0, 0))))["pulls"][0]["lines"], [0, 0, 0])
        self.assertNotIn("lines", self.pull())
        self.assertNotIn("lines", self.value(*pulls(pull(lines=(120, 8))))["pulls"][0])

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

    def test_each_check_by_its_latest_run_those_that_failed_first(self):
        first = checks(ended(1, "failure", name="b"), ended(2, name="a"), ended(3, "failure", name="c"),
                       ended(4, "cancelled", name="d"), ended(5, "skipped", name="e"), ended(6, "neutral", name="f"))
        rest = [["d", "cancelled"], ["e", "skipped"], ["f", "skipped"]]
        self.assertEqual(self.pull(*first)["runs"], [["b", "failed"], ["c", "failed"], ["a", "passed"], *rest])
        again = checks(check(7, name="b"), ended(8, name="c"))
        self.assertEqual(self.pull(*first, *again)["runs"], [["a", "passed"], ["b", "running"], ["c", "passed"], *rest])

    def test_so_many_checks_one_by_one_and_how_many_more(self):
        names = [f"job {n:03}" for n in range(S.RUNS + 2)]
        some = self.pull(*checks(*(ended(n, name=name) for n, name in enumerate(names[:S.RUNS], 1))))
        self.assertEqual((len(some["runs"]), "more" in some), (S.RUNS, False))
        many = self.pull(*checks(*(ended(n, "failure" if name == names[-1] else "success", name=name)
                                   for n, name in enumerate(names, 1))))
        self.assertEqual((many["runs"][0], len(many["runs"]), many["more"]), ([names[-1], "failed"], S.RUNS, 2))

    def test_the_time_of_the_last_change_of_the_checks_that_count(self):
        def failed(ident, at, **kw):
            return check(ident, status="completed", conclusion="failure", completed=at, **kw)

        for name, given, at in (
                ("no check", (), None), ("one that runs has begun", (check(status="in_progress"),), TEN),
                ("one that waits may have no time", (check(started=None),), None),
                ("the last of several, ended or begun", (failed(1, ELEVEN), check(2, name="test", started=NOON)), NOON),
                ("a check that ended by its end", (failed(1, ELEVEN, started=TEN),), ELEVEN),
                ("not that of a run that was run again", (failed(1, NOON), check(2, started=ELEVEN)), ELEVEN)):
            with self.subTest(name):
                self.assertEqual(self.pull(*checks(*given)).get("at"), at)
                self.assertEqual(self.value(row("push", push(A)), *checks(*given))["mains"][0].get("at"), at)

    def test_our_own_that_ended_in_the_last_day_the_last_first(self):
        def closed(n, at, make=pull, **kw):
            return make(n, state="closed", closed=at, updated=at, **kw)

        value = self.value(
            *pulls(pull(1), closed(2, "2026-12-23T12:00:00Z"), closed(3, "2026-12-23T12:00:01Z"), closed(4, NOON),
                   closed(6, ELEVEN, fork)),
            *pulls(closed(5, TEN, merged_at=TEN), repo=OTHER))
        self.assertEqual(value["ended"], [
            {"repo": REPO, "number": 4, "state": "closed", "at": NOON},
            {"repo": OTHER, "number": 5, "state": "merged", "at": TEN},
            {"repo": REPO, "number": 3, "state": "closed", "at": "2026-12-23T12:00:01Z"}])
        self.assertNotIn("moreEnded", value)
        self.assertNotIn("ended", self.value(*pulls(pull(1), closed(2, "2026-12-23T12:00:00Z"), closed(6, NOON, fork))))

    def test_so_many_that_ended_and_how_many_more(self):
        def ended_of(count):
            value = self.value(*pulls(*(pull(n, state="closed", closed=f"2026-12-24T10:{n:02}:00Z")
                                        for n in range(1, count + 1))))
            return [p["number"] for p in value["ended"]], value.get("moreEnded")

        self.assertEqual(ended_of(S.CLOSED), ([*range(S.CLOSED, 0, -1)], None))
        self.assertEqual(ended_of(S.CLOSED + 2), ([*range(S.CLOSED + 2, 2, -1)], 2))

    def test_how_many_of_those_left_out_were_not_merged(self):
        def left_out(*merged):  # of the three that ended first, those with these numbers were merged
            value = self.value(*pulls(*(pull(n, state="closed", closed=at, **({"merged_at": at} if n in merged else {}))
                                        for n in range(1, S.CLOSED + 4) for at in [f"2026-12-24T10:{n:02}:00Z"])))
            return value["moreEnded"], value.get("moreClosed")

        self.assertEqual(left_out(), (3, 3))
        self.assertEqual(left_out(1, 3), (3, 1))
        self.assertEqual(left_out(1, 2, 3), (3, None))

    def test_what_ended_goes_with_the_next_change_and_not_by_itself(self):
        f = self.follow(*pulls(pull(4, state="closed", closed=NOON)))
        f.runs.now.t += 86400
        f.after_pause()
        self.assertTrue(f.waiting.acquire(timeout=LIMIT))
        self.assertEqual(len(f.topic.take(1)["ended"]), 1)  # a page goes by the time itself
        f.runs.fill(pulls(pull(5)))
        self.assertNotIn("ended", f.topic.take(2))

    def test_the_last_review_of_a_member_that_takes_a_side_and_stands(self):
        yes, no = review(7), review(8, state="changes_requested", at=ELEVEN)
        for name, given, said in (
                ("no review", (), None), ("an approval", (yes,), "approved"),
                ("the later one, whatever the order they come in", (no, yes), "changes_requested"),
                ("an approval after it, whose nobody knows", (no, review(9, at=NOON)), "mixed"),
                ("an approval after one that was dismissed", (review(8, state="dismissed", at=ELEVEN), review(9, at=NOON)),
                 "approved"),
                ("of one second the larger id", (yes, {**no, "submitted_at": TEN}), "changes_requested"),
                ("a comment takes no side", (no, review(9, state="commented", at=NOON)), "changes_requested"),
                ("a dismissed one", (review(8, state="dismissed", at=ELEVEN),), None),
                ("one before a dismissed one", (yes, review(8, state="dismissed", at=ELEVEN)), "approved"),
                ("a stranger's", (review(7, association="NONE"),), None)):
            with self.subTest(name):
                self.assertEqual(self.pull(*reviews(*given)).get("review"), said)

    def test_a_review_is_told(self):
        f = self.follow(*pulls(pull()))
        f.after_pause()
        self.assertTrue(f.waiting.acquire(timeout=LIMIT))
        f.runs.fill(reviews(review()))
        self.assertEqual(f.topic.take(2)["pulls"][0]["review"], "approved")

    def test_of_a_fork_its_number_and_counts_and_none_of_its_words(self):
        ours, main, loud = pulls(pull()), row("push", push(C)), "MERGE ME NOW"
        one = self.value(*ours, main, *checks(ended(1)))
        value = self.value(*ours, main, *pulls(fork(draft=True)), *checks(
            ended(1), ended(2, "failure", head=B, name=loud), ended(3, "cancelled", head=B, name=f"{loud} 3"),
            check(4, B, name=f"{loud} 4")))
        self.assertEqual(value, {**one, "forks": [{"repo": REPO, "number": 2, "state": "draft",
                                                   "checks": {"total": 3, "running": 1, "failed": 1, "cancelled": 1}}]})
        for word in (loud, "stranger", *KEPT_NOWHERE):
            self.assertNotIn(word, json.dumps(value))
        # a check of a commit no pull request names is not known to be ours, nor a fork's
        self.assertEqual(self.value(*ours, main, *checks(ended(1), ended(2, "failure", head=D))), one)

    def test_so_many_forks_and_how_many_more(self):
        value = self.value(*pulls(*(fork(n, f"{n:040x}") for n in range(1, I.FORKS + 4))))
        self.assertEqual(([p["number"] for p in value["forks"]], value["moreForks"]), ([*range(1, I.FORKS + 1)], 3))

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

    def test_a_fork_s_pull_request_that_is_closed_goes(self):
        f = self.follow(*pulls(fork()))
        f.after_pause()
        f.runs.fill(pulls(fork(state="closed", updated=NOON, closed=NOON)))
        self.assertEqual((len(f.topic.values[0][1]["forks"]), f.topic.take(2)["forks"]), (1, []))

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
                    ("POST", I.ROWS, LEDGER_TOKEN, b'{"rows":[]}'), ("GET", I.WAIT, LEDGER_TOKEN, None),
                    ("GET", I.WAIT, TOKEN, None))  # the pusher waits there all the time, also when the agent is gone
        for method, path, token, body in requests:
            with self.subTest(method=method, path=path):
                told.clear()
                wrong = s.call(s.upload, method, path, body, {"Authorization": f"Bearer {token}x"})
                self.assertEqual((wrong.status, told), (401, []))
                self.assertNotEqual(s.call(s.upload, method, path, body, {"Authorization": f"Bearer {token}"}).status, 401)
                self.assertEqual(told, [] if (path, token) == (I.WAIT, TOKEN) else [1])
        told.clear()
        self.assertEqual(s.call(s.upload, "GET", "/api/health").status, 200)
        self.assertEqual(told, [])
        f = s.held(f"?table={s.table}&after={s.cursor}&timeout=60", token=LEDGER_TOKEN)
        self.assertEqual(told, [1])  # a long poll counts when it starts
        s.stop()
        f.result(LIMIT)


if __name__ == "__main__":
    unittest.main()

"""The collector of the sessions (atlas_sessions; koine/0.4/A03/T00 D5, koine/0.4/A01/T03 D5 and koine/0.4/A05/T00, DD-608):
what it reads and how often, what it says of a source that fails, what it hides, and what it sends when. The accounts, their directories, their
short names and all that is read there are invented. The commands, the network and the clocks are the cases' own
(`Machine`): nothing sleeps, but for the case of a real command that is killed at its time limit."""

import base64
import contextlib
import http.server
import json
import os
import signal
import socket
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock
from urllib.error import URLError

from atlas_antigravity.app import App
from atlas_pusher.pusher import PushError
from atlas_server import sessions as S
from atlas_sessions import __main__ as command
from atlas_sessions import collector as C
from atlas_sessions import sources
from atlas_sessions.mask import masker, tells

from .helpers import TOKEN
from .test_agy_session import RUNS
from .test_pusher_processes import DEPLOY, GroupTest, read_ids
from .test_sessions_server import ADDRESSES, AT, FIELDS, HOMES, PLAIN, QUESTION, Clock, Served
from .test_sessions_tasks import SaidApp

NOON = 1798200000  # 2026-12-25T12:00:00Z
ONE, TWO = "账号 1", "账号 2"
OTHER = ".claude-someone-example-org"  # the directory of TWO; that of ONE is ~/.claude
GOOGLE, SECOND_GOOGLE = "antigravity/someone@example.org", "antigravity/other.one@example.net"
FIRST, SECOND = "Antigravity 1", "Antigravity 2"
IDENT = "0a1b2c3{}-0000-4000-8000-000000000000"
HEAVY = {
    "version": "2.1.0", "slots": 3, "short_slots": 1, "v1_waiters": [],
    "holders": [{"slot": "2", "since": AT, "pid": "4242", "lease": "L1", "kind": "v2", "state": "running",
                 "cmd": "/Volumes/Disk/projects/calculator/worktrees/koine/kalyx-0.3-x/crates: cargo test --secret"}],
    "queue": [{"need": 2, "class": "short", "since": AT, "pid": 4243, "tag": None, "cmd": "/Users/tester/x: make"}],
    "memory": {"pressure": "2", "swap_used_mib": 4949, "swapouts": "1", "t": 1.5}}


PRIVATE = "umbrella"  # a private repository, and a word that stands in the other keys of a session's file


def pull(repo, number, owner="casxi-lab"):
    return f"https://github.com/{owner}/{repo}/pull/{number}"


def listed(n=1, **more):
    """A session as `claude agents --json` lists it."""
    return {"pid": 4200 + n, "id": "0a1b2c3d", "cwd": "/Users/tester/workshop", "kind": "background",
            "startedAt": 1798199000000, "sessionId": IDENT.format(n), "name": f"Koine 0.4 A0{n}/T00", "status": "busy",
            "state": "working", **more}


class NoSessions:
    """An Antigravity App with somebody signed in and no sessions; more of it is in test_sessions_tasks.py."""
    home = Path("/nonexistent")

    def call(self, method, body, service):
        return {"authResult": {"hasValidAuth": True}, "userStatus": {"email": "someone@example.org"}}


class Machine:
    """A Mac with two accounts, and a collector on it. `answers`: by account (or `heavy`, `sysctl`) what its command
    gives, as (exit code, output, seconds of the processor). `replies`: what the server answers, the last one again and
    again; an exception is raised."""

    def __init__(self, case, heavy=True, usage=None, antigravity=(), shorts={}, app=None):
        tmp = tempfile.TemporaryDirectory()
        case.addCleanup(tmp.cleanup)
        self.home = Path(os.path.realpath(tmp.name)) / "Users" / "tester"
        self.dirs = {ONE: self.home / ".claude", TWO: self.home / OTHER}
        for d in self.dirs.values():
            (d / "sessions").mkdir(parents=True)
            (d / "jobs" / "0a1b2c3d").mkdir(parents=True)
        self.job()
        self.job(account=TWO, n=2)
        self.now, self.clock = Clock(NOON), Clock(1000)
        self.answers = {ONE: self.list(listed(1)), TWO: self.list(listed(2)), "heavy": (0, json.dumps(HEAVY), 0),
                        "sysctl": (0, "2\n", 0)}
        self.app = app or NoSessions()
        self.takes = {}  # seconds a command lasts
        self.replies = [200]
        self.runs, self.sent, self.logs = [], [], []
        self.config = C.Config("https://atlas.example.org", self.home / "state", str(self.home / "bin" / "claude"),
                               {name: str(d) for name, d in self.dirs.items()},
                               str(self.home / "heavy.sh") if heavy else None, usage and str(usage),
                               {f"Antigravity {n}": key for n, key in enumerate(antigravity, 1)}, shorts)
        self.start()

    def start(self):
        user = SimpleNamespace(pw_name="tester")
        with mock.patch.dict(os.environ, {"HOME": str(self.home), "CLAUDE_CODE_SESSION_ID": "x", "CLAUDECODE": "1"}), \
                mock.patch.object(C.pwd, "getpwuid", lambda uid: user):
            self.collector = C.Collector(self.config, run=self.run, put=self.put, token=lambda: TOKEN, now=self.now,
                                         clock=self.clock, log=self.logs.append, app=self.app)

    @staticmethod
    def list(*sessions, cpu=0):
        return 0, json.dumps(sessions), cpu

    def run(self, args, timeout, env=None):
        if args[1:] == ["agents", "--json"]:
            assert args[0] == self.config.claude and timeout == 10
            assert {k for k in env if k.startswith("CLAUDE")} <= {"CLAUDE_CONFIG_DIR"}, env
            key = TWO if env.get("CLAUDE_CONFIG_DIR") == str(self.dirs[TWO]) else ONE
            assert key == TWO or "CLAUDE_CONFIG_DIR" not in env
        else:
            key = "heavy" if args == [self.config.heavy, "--status", "--json"] else "sysctl"
            assert timeout == 5
        self.runs.append((key, self.clock.t))
        self.pass_time(self.takes.get(key, 0))
        return self.answers[key]

    def put(self, url, token, body):
        assert (url, token) == ("https://atlas.example.org/api/sessions", TOKEN)
        reply = self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]
        self.sent.append((self.clock.t, json.loads(body), body))
        if isinstance(reply, Exception):
            raise reply
        return reply

    def pass_time(self, seconds):
        self.clock.t += seconds
        self.now.t += seconds

    def go(self, seconds, wait=None):
        """As many seconds of the collector's life, a step each second, or as long after the last as `wait` makes of what
        that said; the runs in them."""
        before, end = len(self.runs), self.clock.t + seconds
        while self.clock.t < end:
            said = self.collector.step()
            self.pass_time(wait(said) if wait else 1)
        return self.runs[before:]

    def settled(self):
        """Everything read once and reported."""
        self.go(5)
        assert self.sent, "nothing was sent"
        return self

    def times(self, key):
        return [t for k, t in self.runs if k == key]

    def touch(self, account, name="sessions/4201.json"):
        file = self.dirs[account] / name
        file.write_text("{") if not file.exists() else None
        os.utime(file, ns=(0, int(self.clock.t * 10**9)))

    def report(self):
        self.collector.read_all()
        return self.collector.report()

    def account(self, name=ONE):
        return next(a for a in self.report()["accounts"] if a["name"] == name)

    def session(self, **more):
        """What is reported of one session."""
        self.answers[ONE], self.answers[TWO] = self.list(listed(1, **more)), self.list()
        found = self.report()["sessions"]
        assert len(found) == 1, found
        return found[0]

    def file(self, account=ONE, pid=4201, **content):
        text = json.dumps({"sessionId": IDENT.format(1), "bridgeSessionId": "session_01Ab", "token": "t0ken",
                           "statusUpdatedAt": (NOON - 60) * 1000 + 7, **content})
        (self.dirs[account] / "sessions" / f"{pid}.json").write_text(text)

    def job(self, *pulls, account=ONE, n=1, ident=None, **content):
        """The file Claude Code keeps of a session in the background, with all it has beside the pull requests."""
        ident = ident or IDENT.format(n)
        folder = self.dirs[account] / "jobs" / ident[:8]
        folder.mkdir(exist_ok=True)
        file = folder / "state.json"
        file.write_text(json.dumps({
            "state": "working", "detail": f"{PRIVATE} near", "intent": f"{PRIVATE} far", "name": f"{PRIVATE} name",
            "output": {"result": f"{PRIVATE} said", "children": [PRIVATE]}, "cwd": f"/Users/tester/{PRIVATE}",
            "providerEnv": {"KEY": "t0ken"}, "bridgeOwnerAccountUuid": "ffffffff-1111-4000-8000-000000000000",
            "children": [{"id": href.rpartition("/")[2], "href": href, "kind": "pr"} for href in pulls],
            "sessionId": ident, "linkScanPath": f"/Users/tester/{PRIVATE}.jsonl", **content}))
        return file


def usage_file(path, rows=(), snapshots=(), column="live_at"):
    """A database as claude-usage's; `rows`: (account, asked, outcome), `snapshots`: (account, stored, payload)."""
    db = sqlite3.connect(path)
    db.execute(f"CREATE TABLE accounts (account TEXT, email TEXT, {column} INTEGER, live_status TEXT, product TEXT)")
    db.execute("CREATE TABLE snapshots (account TEXT, fetched_at INTEGER, payload TEXT, "
               "PRIMARY KEY (account, fetched_at))")
    db.executemany("INSERT INTO accounts VALUES (?, 'someone@example.org', ?, ?, ?)",
                   [(*row, "antigravity" if row[0].startswith("antigravity/") else "claude") for row in rows])
    db.executemany("INSERT INTO snapshots VALUES (?, ?, ?)", snapshots)
    db.commit()
    return db


def week(used=42, resets="2026-12-27T08:59:59.873+00:00", **more):
    return json.dumps({"five_hour": None, "seven_day": {"utilization": used, "resets_at": resets, **more}})


def quota(gemini=(9.41, "2026-12-27T08:59:59Z"), other=(99.3, "2026-12-26T09:00:00Z"),
          five=(5.08, "2026-12-25T14:46:00Z")):
    """A reading of Antigravity as claude-usage stores it, each as (used, reset); a group that is None is not in it."""
    def window(given):
        return {"utilization": given[0], "resets_at": given[1]}

    return json.dumps({"groups": [
        {"id": name, "name": "x", "description": "x", "seven_day": window(given), "five_hour": window(five)}
        for name, given in (("gemini", gemini), ("3p", other)) if given is not None]})


class Case(unittest.TestCase):
    def machine(self, **kw):
        return Machine(self, **kw)


class Whole(Case, Served):
    """From the files and the commands to the page."""

    def full(self):
        """A machine on which every field has something to say."""
        file = Path(self.volume.parent) / "usage.db"
        asked = (NOON - 60) * 1000
        db = usage_file(file, [(".claude", asked, "ok"), (OTHER, asked, "expired"), (GOOGLE, asked, "ok"),
                               (SECOND_GOOGLE, None, "inactive")],
                        [(".claude", asked, week()), (OTHER, (NOON - 7200) * 1000, week(68.14)), (GOOGLE, asked, quota()),
                         (SECOND_GOOGLE, (NOON - 6 * 86400) * 1000, quota((99.95, "2026-12-22T00:00:00Z")))])
        db.close()
        app = SaidApp(self.volume.parent / "antigravity")
        self.addCleanup(app.close)
        app.address = GOOGLE.partition("/")[2]
        app.add(1, f"Koine 0.4 A03/T05 审查 {PRIVATE}", RUNS, waits="permission")
        m = self.machine(usage=file, antigravity=(GOOGLE, SECOND_GOOGLE), shorts={ONE: "alpha", FIRST: "north-2"},
                         app=App(app.home))
        m.file()
        m.job(pull("koine", 2148), pull(PRIVATE, 77), pull("krepi", 189), pull(PRIVATE, 78, "someone"))
        m.answers[ONE] = m.list(listed(1, status="waiting", state="blocked", waitingFor="input needed",
                                       name=f"tester@example.org {m.dirs[TWO]} tester in {m.home}/x"))
        return m

    def test_every_field_and_no_other(self):
        m = self.full()
        report = json.loads(m.collector.text({**m.report(), "questions": [QUESTION]}))
        lists = {("report", "accounts"): "account", ("report", "sessions"): "session",
                 ("report", "questions"): "question", ("report", "antigravity"): "antigravity",
                 ("tasks", "sessions"): "tasks.session",
                 ("antigravity", "groups"): "antigravity.group", ("heavy", "held"): "heavy.held",
                 ("heavy", "queue"): "heavy.queue", ("question", "items"): "question.item",
                 ("question.item", "options"): "question.option"}
        found = set()

        def walk(part, value):
            for field, one in value.items():
                found.add((part, field))
                if part == "report" and field in ("heavy", "tasks"):
                    walk(field, one)
                for each in one if (part, field) in lists else ():
                    walk(lists[part, field], each)

        walk("report", report)
        self.assertEqual(found, FIELDS)
        self.assertEqual(len(found), 73)

    def test_from_the_collector_through_the_server_to_the_page(self):
        m = self.full()
        m.collector.config = m.config._replace(server=f"http://127.0.0.1:{self.s.upload.server_port}")
        m.collector.put = C.put
        m.go(5)
        self.assertEqual((m.logs, self.s.logs), ([], []))
        topic = self.topic()
        self.assertEqual(topic.pop("state"), "ok")
        report = m.collector.report()
        self.assertEqual({"v": report.pop("v"), **topic}, {"v": 4, **report})
        self.assertEqual(topic["tasks"], {"read": "ok", "readAt": None, "account": FIRST, "left": 0, "sessions": [
            {"project": "koine", "task": "koine/0.4/A03/T05", "role": "review", "status": "waiting",
             "waitingFor": "permission", "since": "2026-12-25T11:50:00Z"}]})
        self.assertEqual(topic["accounts"], [
            {"name": ONE, "short": "alpha", "read": "ok", "week": 42, "resets": "2026-12-27T09:00Z",
             "usageAt": "2026-12-25T11:59:00Z", "usageWhy": None, "lastWeek": None, "lastAt": None,
             "hours": [None] * 48 + [42]},
            {"name": TWO, "short": None, "read": "ok", "week": None, "resets": None, "usageAt": None,
             "usageWhy": "expired", "lastWeek": 68.1, "lastAt": "2026-12-25T10:00:00Z", "hours": None}])
        none = {"week": None, "resets": None, "five": None, "fiveResets": None, "hours": None}
        self.assertEqual(topic["antigravity"], [
            {"name": FIRST, "short": "north-2", "at": "2026-12-25T11:59:00Z", "why": None, "lastAt": None, "groups": [
                {"id": name, "week": used, "resets": resets, "five": 5.1, "fiveResets": "2026-12-25T14:46Z",
                 "lastWeek": None, "hours": [None] * 48 + [used]}
                for name, used, resets in (("gemini", 9.4, "2026-12-27T09:00Z"), ("3p", 99.3, "2026-12-26T09:00Z"))]},
            {"name": SECOND, "short": None, "at": None, "why": "signed-out", "lastAt": "2026-12-19T12:00:00Z",
             "groups": [{**none, "id": "gemini", "lastWeek": 100}, {**none, "id": "3p", "lastWeek": 99.3}]}])
        self.assertEqual(topic["sessions"], [
            {"id": "0a1b2c31", "account": ONE, "name": "<邮箱> <账号目录> <用户> in ~/x", "kind": "background",
             "status": "waiting", "state": "blocked", "waitingFor": "input", "since": "2026-12-25T11:59:00Z",
             "link": "session_01Ab", "pulls": ["koine#2148", "krepi#189"]},
            {"id": "0a1b2c32", "account": TWO, "name": "Koine 0.4 A02/T00", "kind": "background", "status": "busy",
             "state": "working", "waitingFor": None, "since": None, "link": None, "pulls": None}])
        self.assertEqual(topic["heavy"], {
            "slots": 3, "short": 1, "held": [{"slot": "2", "project": "kalyx", "since": AT}],
            "queue": [{"project": None, "need": 2, "short": True, "since": AT}], "pressure": 2, "swapMiB": 4949})

    def test_what_never_leaves_the_mac(self):
        m = self.full()
        m.settled()
        self.assertTrue(m.sent)
        for _, _, body in m.sent:
            for word in (str(m.home), ".claude", OTHER, "someone", "other", "tester", TOKEN, "t0ken", "@", "/Users",
                         "/Volumes", "workshop", "cargo", "4201", "4202", "4242", "cwd", "pid", "token", IDENT.format(1),
                         PRIVATE, "#77", "#78", "ffffffff", "github", "casxi-lab", "children", "intent", "detail"):
                self.assertNotIn(word, body.decode(), word)
        self.assertNotIn(PRIVATE, "\n".join(m.logs))


class Pace(Case):
    def test_a_change_is_read_at_once_and_an_account_at_most_every_4_seconds(self):
        m = self.machine().settled()
        m.go(20)
        m.touch(ONE)
        at = m.clock.t
        self.assertEqual(m.go(1), [(ONE, at)])
        m.touch(ONE)
        m.go(2)
        m.touch(ONE, "jobs/0a1b2c3d/state.json")
        self.assertEqual([t for k, t in m.go(10) if k == ONE], [at + 4])  # both changes in one reading
        self.assertEqual(m.times(TWO), [1001])

    def test_without_a_change_every_60_seconds_and_heavy_every_15(self):
        m = self.machine()
        m.go(130)
        self.assertEqual([m.times(key) for key in (ONE, TWO, "heavy", "sysctl")],
                         [[1000, 1060, 1120], [1001, 1061, 1121], [*range(1002, 1130, 15)], []])

    def test_the_commands_stay_under_a_tenth_of_a_core(self):
        used = {ONE: 0.35, TWO: 0.7, "heavy": 0.18}
        for wait in (None, float):
            with self.subTest(wait):
                m = self.machine()
                m.answers = {key: (*m.answers[key][:2], cpu) for key, cpu in used.items()}
                while m.clock.t < 1300:
                    m.touch(ONE)
                    m.touch(TWO)
                    m.go(1, wait)
                for (key, begun), (_, following) in zip(m.runs, m.runs[1:]):
                    self.assertGreaterEqual(round(following - begun, 6), used[key] / 0.10)
                self.assertLess(sum(used[key] for key, _ in m.runs), 0.10 * 300 + 1)
                self.assertGreater(min(len(m.times(key)) for key in used), 10)  # each has its turn

    def test_and_wait_no_longer_than_that(self):
        m = self.machine()
        m.answers = {key: (*m.answers[key][:2], 0.23) for key in m.answers}
        m.takes = dict.fromkeys(m.answers, 0.8)
        waits = []
        m.go(60, lambda said: waits.append(said) or said)
        self.assertEqual([round(t - 1000, 6) for _, t in m.runs[:3]], [0, 2.3, 4.6])
        m.touch(ONE)
        m.touch(TWO)
        at = m.clock.t
        self.assertEqual([(k, round(t - at, 6)) for k, t in m.go(4, float) if k != "heavy"], [(ONE, 0), (TWO, 2.3)])
        self.assertTrue(all(0 <= w <= 1 for w in waits))
        self.assertLess(len(waits), 60 + 2 * len(m.runs))  # it looks once a second, and does not spin

    def test_a_command_that_fails_is_paid_for_too(self):
        for answer in ((None, "", 0.7), (1, "", 0.7)):
            with self.subTest(answer):
                m = self.machine()
                m.answers[ONE] = answer
                m.go(30)
                self.assertEqual(m.runs[:2], [(ONE, 1000), (TWO, 1007)])

    def test_after_the_mac_has_slept_nothing_old_is_sent(self):
        m = self.machine().settled()
        m.go(20)
        m.sent.clear()
        m.answers[ONE] = m.list(listed(1, name="awake"))
        m.pass_time(8 * 3600)
        woke = m.clock.t
        m.go(10)
        self.assertEqual({key for key, t in m.runs if t >= woke}, {ONE, TWO, "heavy"})
        self.assertEqual((m.sent[0][0], m.sent[0][1]["sessions"][0]["name"]), (woke + 2, "awake"))

    def test_after_a_sleep_within_a_command_neither(self):
        m = self.machine().settled()
        m.go(60)
        m.sent.clear()
        m.answers[TWO] = m.list(listed(2, name="awake"))
        m.touch(ONE)
        m.takes = {ONE: 8 * 3600}
        while m.clock.t < 8 * 3600:
            m.go(1)
        m.takes = {}
        m.go(10)
        self.assertEqual({s["name"] for _, b, _ in m.sent for s in b["sessions"] if s["account"] == TWO}, {"awake"})

    def test_a_step_that_took_long_is_no_sleep(self):
        for seconds, first in ((55, 0), (65, 2)):  # what was read before is sent, or first read anew
            m = self.machine().settled()
            m.sent.clear()
            m.pass_time(seconds - 1)
            begun = m.clock.t
            m.go(4)
            self.assertEqual(m.sent[0][0] - begun, first, seconds)

    def test_nor_the_usage_when_it_cannot_be_read_at_once(self):
        path = Path(self.enterContext(tempfile.TemporaryDirectory()), "usage.db")
        usage_file(path, [(".claude", NOON * 1000, "ok")], [(".claude", NOON * 1000, week())]).close()
        m = self.machine(usage=path).settled()
        self.assertEqual(m.sent[-1][1]["accounts"][0]["week"], 42)
        m.sent.clear()
        m.pass_time(8 * 3600)
        with mock.patch.object(sources, "usage", side_effect=sqlite3.OperationalError("locked")):
            m.go(4)
        self.assertEqual([b["accounts"][0]["usageWhy"] for _, b, _ in m.sent], ["unreadable"])

    def test_commands_that_take_long_do_not_keep_a_report_back(self):
        m = self.machine()
        m.takes = {ONE: 10, TWO: 10}
        m.answers = {**m.answers, ONE: (None, "", 10), TWO: (None, "", 10)}
        m.go(3600)
        self.assertGreater(len(m.sent), 100)
        self.assertEqual({a["read"] for a in m.sent[-1][1]["accounts"]}, {"failed"})

    def test_the_clock_goes_on_in_the_sleep(self):
        with mock.patch.object(C.time, "clock_gettime") as clock:
            C.clock()
        clock.assert_called_once_with(time.CLOCK_MONOTONIC)

    def test_slow_while_the_memory_is_critical(self):
        m = self.machine().settled()
        m.answers["heavy"] = (0, json.dumps({**HEAVY, "memory": {"pressure": "4"}}), 0)
        m.go(15)
        self.assertEqual(m.logs, ["slow: the memory pressure is critical"])
        runs = []
        for _ in range(200):
            m.touch(ONE)
            runs += m.go(1)
        for key in (ONE, TWO, "heavy"):
            times = [t for k, t in runs if k == key]
            self.assertEqual({b - a for a, b in zip(times, times[1:])}, {60}, key)
        m.answers["sysctl"] = (1, "", 0)
        m.answers["heavy"] = (0, json.dumps({**HEAVY, "memory": {}}), 0)  # not known is not over: the kernel is asked
        m.go(120)
        self.assertEqual((len(m.logs), len(m.times("sysctl")) > 0), (1, True))
        m.answers["heavy"] = (0, "no JSON", 0)
        m.go(120)
        self.assertEqual(m.logs[1:], ["heavy.sh: the answer has another shape"])
        m.answers["sysctl"] = (0, "2\n", 0)
        m.go(61)
        self.assertEqual(m.logs[2:], ["no longer slow"])

    def test_slow_once_an_account_does_not_answer_twice(self):
        m = self.machine().settled()
        answer, m.answers[TWO], m.takes[TWO] = m.answers[TWO], (None, "", 0.1), 10
        m.touch(TWO)
        m.go(1)
        self.assertEqual((m.logs, m.collector.slow), ([f"{TWO}: no answer in 10 seconds"], False))
        m.touch(TWO)
        m.go(2)
        self.assertEqual(m.logs[1:], ["slow: an account did not answer twice"])
        at = m.times(TWO)[-1]
        m.answers[TWO], m.takes = answer, {}
        m.touch(TWO)
        self.assertEqual([t for k, t in m.go(60) if k == TWO], [at + 60])
        self.assertEqual(m.logs[2:], [f"{TWO}: works again", "no longer slow"])

    def test_a_machine_that_does_not_say_its_memory_pressure(self):
        m = self.machine(heavy=False)
        m.answers["sysctl"] = (127, "", 0)
        m.settled()
        self.assertEqual((m.sent[0][1]["heavy"], m.collector.slow, m.logs), (None, False, []))


class TimeLimit(GroupTest):
    def test_the_children_of_the_command_are_killed_with_it(self):
        for seconds in (1, 5, 20):  # the shortest in which both of them start
            code, out, used = C.run(self.command(), seconds)
            self.assertEqual((code, out), (None, ""))
            if read_ids(self.pidfile):
                break
        self.assert_all_gone()

    def test_what_a_command_used_until_it_was_killed(self):
        code, _, used = C.run([sys.executable, "-c", "while True: pass"], 2)
        self.assertIsNone(code)
        self.assertGreater(used, 0.05)

    def test_what_a_command_gives(self):
        code, out, used = C.run([sys.executable, "-c", "import os; print(os.getcwd(), 'é'); exit(3)"], 60)
        self.assertEqual((code, out), (3, "/ é\n"))
        self.assertGreater(used, 0)
        self.assertEqual(C.run([str(self.dir / "none")], 5)[:2], (127, ""))
        self.assertEqual(C.run([sys.executable, "-c", "import os; os.write(1, b'\\xff')"], 60)[:2], (127, ""))


class Sessions(Case):
    def test_one_account_that_fails_and_the_other_goes_on(self):
        m = self.machine().settled()
        good = m.answers[ONE]
        odd = "the answer is no list of sessions"
        for answer, why in (((1, "someone@example.org", 0), "exit 1"), ((127, "", 0), "exit 127"), ((0, "{}", 0), odd),
                            ((0, "[", 0), odd)):
            with self.subTest(why):
                m.logs.clear()
                m.answers[ONE] = answer
                m.go(122)  # twice at least
                last = m.sent[-1][1]
                self.assertEqual([a["read"] for a in last["accounts"]], ["failed", "ok"])
                self.assertEqual([s["account"] for s in last["sessions"]], [TWO])
                m.answers[ONE] = good
                m.go(61)
                self.assertEqual(m.logs, [f"{ONE}: {why}", f"{ONE}: works again"])
                self.assertEqual(len(m.sent[-1][1]["sessions"]), 2)

    def test_a_directory_that_is_not_there_is_not_made(self):
        m = self.machine().settled()
        os.rename(m.dirs[TWO], m.home / "away")
        self.assertEqual([t for k, t in m.go(70) if k == TWO], [])
        self.assertEqual(m.sent[-1][1]["accounts"][1]["read"], "failed")
        self.assertEqual(m.logs, [f"{TWO}: its directory is not there"])

    def test_what_a_session_is_said_to_be(self):
        m = self.machine()
        for given, said in (
                ({}, ("background", "busy", "working", None)),
                ({"kind": "interactive"}, ("interactive", "busy", None, None)),  # a state is a background session's
                ({"kind": "remote", "status": "shell"}, ("interactive", "none", None, None)),
                ({"status": None, "state": "stopped"}, ("background", "none", "stopped", None)),
                ({"status": ["busy"], "state": "gone"}, ("background", "none", None, None)),
                ({"waitingFor": "input needed"}, ("background", "busy", "working", None)),
                *(({"status": "waiting", "waitingFor": a}, ("background", "waiting", "working", b)) for a, b in (
                    ("permission prompt", "permission"), ("input needed", "input"), ("sandbox request", "sandbox"),
                    ("worker request", "worker"), ("dialog open", "dialog"), ("a new one", "other"), (None, "other"),
                    ([], "other")))):
            with self.subTest(given):
                s = m.session(**given)
                self.assertEqual((s["kind"], s["status"], s["state"], s["waitingFor"]), said)
        for name, said in ((None, "未命名"), ("", "未命名"), (" \x00", "未命名"), (7, "未命名"), ("x" * 81, "x" * 79 + "…")):
            self.assertEqual(m.session(name=name)["name"], said)

    def test_which_sessions_are_left_out(self):
        m = self.machine()
        m.answers[ONE] = m.list(listed(1), listed(1, name="twice"), listed(2, sessionId=None), listed(3, sessionId="x"),
                                "no object", {})
        self.assertEqual([s["name"] for s in m.report()["sessions"] if s["account"] == ONE], ["Koine 0.4 A01/T00"])
        some = f"some sessions of {ONE}: "
        self.assertEqual(m.logs, [some + "no id, or a status that is not known"])
        # In a terminal: those in the background would each have a file with their pull requests.
        m.answers[ONE] = m.list(*(listed(1, sessionId=f"{n:08x}", kind="interactive") for n in range(200)))
        report = m.report()
        self.assertEqual({s["account"] for s in report["sessions"]}, {ONE})
        self.assertEqual([a["read"] for a in report["accounts"]], ["ok", "failed"])  # and not one without sessions
        self.assertEqual(m.logs[1:], [some + "works again", "the report: more than 200 sessions, the rest left out"])
        m.answers[TWO] = m.list()
        m.answers[ONE] = m.list(*(listed(1, sessionId=f"{n:08x}", kind="interactive") for n in range(201)))
        self.assertEqual([a["read"] for a in m.report()["accounts"]], ["failed", "ok"])  # it has none

    def test_an_account_of_which_nothing_is_understood_has_not_been_read(self):
        m = self.machine()
        renamed = {**listed(1), "session_id": IDENT.format(1)}
        del renamed["sessionId"]
        for answer in ([renamed], ["a", "b"], [listed(1, sessionId=None)] * 2):
            m.answers[ONE] = m.list(*answer)
            self.assertEqual(m.account()["read"], "failed")
        m.answers[ONE] = m.list()
        self.assertEqual(m.account()["read"], "ok")
        self.assertEqual(m.logs, [f"{ONE}: the answer is no list of sessions", f"{ONE}: works again"])

    def test_a_process_whose_status_is_not_known_is_told_of(self):
        for more, said in (({"status": "pondering"}, 1), ({"status": None}, 1), ({"status": None, "pid": None}, 0),
                           ({}, 0)):
            with self.subTest(more):
                m = self.machine()
                self.assertEqual(m.session(**more)["status"], "busy" if not more else "none")
                self.assertEqual(len(m.logs), said)

    def test_the_link_and_the_time_of_the_session_s_own_file(self):
        m = self.machine()
        m.file()
        link, since = "session_01Ab", "2026-12-25T11:59:00Z"
        for content, said in (
                ({}, (link, since)), ({"sessionId": IDENT.format(2)}, (None, None)),
                *(({"bridgeSessionId": odd}, (None, since)) for odd in (None, 7, "https://example.org")),
                *(({"statusUpdatedAt": odd}, (link, None)) for odd in (None, True, -1, 1.5, NOON * 1000 + 1, 10**20))):
            with self.subTest(content):
                m.file(**content)
                m.collector.accounts[0].seen = {}
                s = m.session()
                self.assertEqual((s["link"], s["since"]), said)
        for text in ("", '{"sessionId": ', "[]", "null", "\xff"):
            with self.subTest(text):
                (m.dirs[ONE] / "sessions" / "4201.json").write_text(text, encoding="latin-1")
                m.collector.accounts[0].seen = {}
                self.assertEqual((m.session()["link"], m.session()["since"]), (None, None))
        self.assertIsNone(m.session(pid="../../x")["link"])
        self.assertEqual(m.session(pid=None)["since"], None)

    def test_no_other_key_of_that_file_is_kept(self):
        m, loads, kept = self.machine(), json.loads, []
        m.file(more={"token": "t0ken"})
        with mock.patch.object(sources.json, "loads", lambda *a, **kw: kept.append(loads(*a, **kw)) or kept[-1]):
            sources.session_file(m.dirs[ONE], 4201, IDENT.format(1), NOON)
        self.assertEqual([set(value) for value in kept], [set(sources.FILE_KEYS)])

    def test_since_when_it_is_so(self):
        m = self.machine()
        m.file()
        self.assertEqual(m.session()["since"], "2026-12-25T11:59:00Z")
        m.pass_time(100)
        m.file(statusUpdatedAt=(NOON + 90) * 1000)  # said once more, and nothing changed
        self.assertEqual(m.session()["since"], "2026-12-25T11:59:00Z")
        self.assertEqual(m.session(status="idle")["since"], "2026-12-25T12:01:40Z")
        m.pass_time(100)
        m.answers[ONE] = (1, "", 0)
        m.report()
        self.assertEqual(m.session(status="idle")["since"], "2026-12-25T12:01:40Z")  # one that failed forgets nothing
        self.assertEqual(m.session(status="idle", state="done")["since"], "2026-12-25T12:03:20Z")

    def test_since_when_it_waits(self):
        m, waiting = self.machine(), {"status": "waiting", "waitingFor": "input needed"}
        m.session()
        m.pass_time(100)
        m.file(statusUpdatedAt=(NOON + 90) * 1000)
        self.assertEqual(m.session(**waiting)["since"], "2026-12-25T12:01:30Z")
        m.pass_time(100)
        self.assertEqual(m.session(**waiting, state="blocked")["since"], "2026-12-25T12:01:30Z")
        m.file(statusUpdatedAt=(NOON + 190) * 1000)  # at work in between, for less than a reading
        self.assertEqual(m.session(**waiting, state="blocked")["since"], "2026-12-25T12:03:10Z")
        m.pass_time(100)
        m.file(statusUpdatedAt=None)
        self.assertEqual(m.session(**waiting, state="blocked")["since"], "2026-12-25T12:03:10Z")
        self.assertEqual(m.session(**waiting)["since"], "2026-12-25T12:05:00Z")


UNREAD = "the pull requests of some sessions of"
NO_FILE = "no file of the session, or one of another shape"


class Pulls(Case):
    """The pull requests a session has opened, from the file Claude Code keeps of it (DD-608)."""

    def test_those_in_the_repositories_of_the_projects(self):
        """As krepi#189: another repository than koine, and nothing but the session's file says whose it is."""
        m = self.machine()
        m.job(pull("krepi", 189), pull("koine", 2160))
        self.assertEqual(m.session(name="Krepi 0.1 F04/T00")["pulls"], ["krepi#189", "koine#2160"])
        m.job(*(pull(project, 7) for project in S.PROJECTS))
        self.assertEqual(m.session()["pulls"], [f"{project}#7" for project in S.PROJECTS])
        m.job(pull("Krepi", 189, "Casxi-Lab"), pull("krepi", 189))  # GitHub makes no difference between the two
        self.assertEqual(m.session()["pulls"], ["krepi#189"])
        self.assertEqual(m.logs, [])

    def test_no_other_repository_leaves_the_mac_and_nothing_is_said_of_it(self):
        m = self.machine()
        others = (pull(PRIVATE, 77), pull("krepi", 78, PRIVATE), pull("krepi-notes", 79), pull("krepi", 80, "casxi-lab-2"))
        m.job(*others, pull("krepi", 189))
        m.answers[TWO] = m.list()
        m.settled()
        self.assertEqual(m.sent[-1][1]["sessions"][0]["pulls"], ["krepi#189"])
        m.job(*others)
        m.touch(ONE, "jobs/0a1b2c31/state.json")
        m.go(5)
        said = m.sent[-1][1]["sessions"]
        m.job(children=None)
        m.touch(ONE, "jobs/0a1b2c31/state.json")
        m.go(60)
        # As before the first: an empty list would say that there are others.
        self.assertEqual((said[0]["pulls"], m.sent[-1][1]["sessions"]), (None, said))
        for _, _, body in m.sent:
            for word in (PRIVATE, "#77", "#78", "#79", "#80", "notes"):
                self.assertNotIn(word, body.decode())
        self.assertEqual(m.logs, [])

    def test_what_cannot_be_read_is_not_known_and_never_none(self):
        m = self.machine()
        good = {"id": "189", "href": pull("krepi", 189), "kind": "pr"}
        m.job(pull("krepi", 189))
        m.answers[TWO] = m.list()
        for content in ({"sessionId": IDENT.format(2)}, {"sessionId": None}, {"children": {}}, {"children": "krepi#189"},
                        {"children": 7}, {"children": [good, "krepi#190"]}, {"children": [good, None]}, {"children": [good, []]},
                        *({"children": [good, {**good, **odd}]} for odd in (
                            {"kind": "issue"}, {"kind": None}, {"href": None}, {"href": 7}, {"href": [pull("krepi", 190)]},
                            {"href": ""}, {"href": "krepi#190"}, {"href": pull("krepi", "")}, {"href": pull("krepi", "0190")},
                            {"href": pull("krepi", "190/files")}, {"href": pull("krepi", 190) + "\n"},
                            {"href": pull("krepi", "１９０")}, {"href": f"see {pull('krepi', 190)}"},
                            {"href": "https://github.com/casxi-lab/krepi/issues/190"},
                            {"href": f"https://{PRIVATE}.example.org/casxi-lab/krepi/pull/190"})),
                        *({"children": [{k: v for k, v in good.items() if k != gone}]} for gone in ("href", "kind"))):
            with self.subTest(content):
                m.logs.clear()
                m.job(**content)
                self.assertIsNone(m.session()["pulls"])
                self.assertEqual(m.logs, [f"{UNREAD} {ONE}: {NO_FILE}"])
                m.job(pull("krepi", 189))
                self.assertEqual(m.session()["pulls"], ["krepi#189"])
                self.assertEqual(m.logs[1:], [f"{UNREAD} {ONE}: works again"])

    def test_a_file_that_is_not_there_or_is_no_json(self):
        m = self.machine()
        file = m.job(pull("krepi", 189))
        for text in (b"", b'{"sessionId": ', b"[]", b"null", b"7", b"\xff", b"[" * 100_000):
            with self.subTest(text[:20]):
                file.write_bytes(text)
                self.assertIsNone(m.session()["pulls"])
        file.unlink()
        self.assertIsNone(m.session()["pulls"])
        file.mkdir()
        self.assertIsNone(m.session()["pulls"])
        self.assertEqual(m.logs, [f"{UNREAD} {ONE}: {NO_FILE}"])  # once, and not at each reading
        # The rest of the report goes on.
        m.logs.clear()
        m.settled()
        self.assertEqual((m.sent[-1][1]["accounts"][0]["read"], m.sent[-1][1]["sessions"][0]["name"]),
                         ("ok", "Koine 0.4 A01/T00"))

    def test_before_the_first_it_is_not_known_and_nothing_is_wrong(self):
        """`children` is null until Claude Code has found one. A session in a terminal has no such file."""
        m = self.machine()
        file = m.job(children=None)
        self.assertIsNone(m.session()["pulls"])
        file.unlink()
        self.assertIsNone(m.session(kind="interactive")["pulls"])
        self.assertEqual(m.logs, [])

    def test_no_other_key_of_that_file_is_kept(self):
        m, loads, kept = self.machine(), json.loads, []
        m.job(pull("krepi", 189))
        with mock.patch.object(sources.json, "loads", lambda *a, **kw: kept.append(loads(*a, **kw)) or kept[-1]):
            sources.session_pulls(m.dirs[ONE], IDENT.format(1))
        self.assertEqual(kept, [{"sessionId": IDENT.format(1), "children": [{"href": pull("krepi", 189), "kind": "pr"}]}])

    def test_the_newest_40_of_a_session(self):
        m = self.machine()
        m.job(*(pull("krepi", n) for n in range(1, 60)), pull(PRIVATE, 1))
        self.assertEqual(m.session()["pulls"], [f"krepi#{n}" for n in range(20, 60)])

    def test_one_that_is_opened_is_told_of_at_once(self):
        m = self.machine()
        m.job(pull("krepi", 188))
        m.settled()
        m.go(20)
        m.sent.clear()
        m.job(pull("krepi", 188), pull("krepi", 189))
        m.touch(ONE, "jobs/0a1b2c31/state.json")
        m.go(1)
        self.assertEqual([b["sessions"][0]["pulls"] for _, b, _ in m.sent], [["krepi#188", "krepi#189"]])

    def test_an_older_server_refuses_it_and_is_tried_again(self):
        """The image is changed first (deploy/README.md, Deployment items); else this is what the log says until it is."""
        m = self.machine()
        m.job(pull("krepi", 189))
        m.replies = [400]
        m.go(200)
        self.assertEqual(m.logs, ["version 4 of the report: the server answers 400: version 3, without the sessions of "
                                  "Antigravity, for an hour", "the upload: the server answers 400"])
        m.replies = [200]
        m.go(61)
        self.assertEqual(m.logs[2:], ["the upload: works again"])


HOUR = 3600_000


class Database(Case):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "usage 1?.db"

    def report(self, rows=(), snapshots=(), column="live_at", **kw):
        """The report on a machine with such a database."""
        self.path.unlink(missing_ok=True)
        usage_file(self.path, rows, snapshots, column).close()
        m = self.machine(usage=self.path, **kw)
        self.logs = m.logs
        return m.report()


class Usage(Database):
    NONE = {"week": None, "resets": None, "usageAt": None, "lastWeek": None, "lastAt": None, "hours": None}

    def read(self, rows=(), snapshots=(), **kw):
        """What is said of the usage of ONE by such a database."""
        got = self.report(rows, snapshots, **kw)["accounts"][0]
        self.assertEqual((got.pop("name"), got.pop("short"), got.pop("read")), (ONE, None, "ok"))
        return got

    def test_a_reading(self):
        asked, sunday = (NOON - 900) * 1000, "2026-12-27T09:00Z"
        for payload, used, resets in (
                (week(), 42, sunday), (week(0, None), 0, None), (week(41, utilization_precise=41.96), 42.0, sunday),
                (week(42, utilization_precise=None), 42, sunday), (week(-1), 0, sunday), (week(1000), 1000, sunday),
                (week(100, "2026-12-27T01:00:00.2-08:00"), 100, sunday)):
            with self.subTest(payload):
                got = self.read([(".claude", asked, "ok")],
                                [(".claude", asked - 2 * HOUR, week(7)), (".claude", asked, payload)])
                self.assertEqual(got, {**self.NONE, "week": used, "resets": resets, "usageAt": "2026-12-25T11:45:00Z",
                                       "usageWhy": None, "hours": [None] * 46 + [7, 7, used]})

    def test_the_hours_before_it(self):
        """One point an hour, back from when it was asked: the last reading before it, if that was within 90 minutes."""
        asked = (NOON - 100) * 1000
        got = self.read([(".claude", asked, "ok")], [(".claude", int(asked - back * HOUR), payload) for back, payload in (
            (200, week(1)), (50, week(2)), (48.5, week(3)), (46, week(4)), (43.5, week(-2)), (40, "{}"),
            (0.5, week(50.04)))])
        self.assertEqual(got["hours"], [3, None, 4, 4, None, 0, *[None] * 42, 50])
        self.assertEqual((got["week"], got["lastWeek"]), (50, None))

    def test_90_minutes_without_a_reading(self):
        asked = NOON * 1000
        for before, why, hours in ((90 * 60_000 - 1, None, [None] * 47 + [42, 42]), (90 * 60_000, "old", None)):
            with self.subTest(before):
                got = self.read([(".claude", asked, "ok")], [(".claude", asked - before, week())])
                self.assertEqual((got["usageWhy"], got["hours"], got["lastWeek"], got["lastAt"]),
                                 (why, hours, *((42, "2026-12-25T10:30:00Z") if why else (None, None))))

    def test_why_there_is_none(self):
        now, stored = NOON * 1000, (NOON - 600) * 1000
        good, asked = [(".claude", stored, week())], [(".claude", now, "ok")]
        last, none = (42, "2026-12-25T11:50:00Z"), (None, None)
        for rows, snapshots, why, said in (
                ([(".claude", now - 900_001, "ok")], [(".claude", now - HOUR, week())], "old",
                 (42, "2026-12-25T11:44:59Z")),  # it was read then, and only not stored once more
                ([(".claude", now, "expired")], good, "expired", last),
                ([(".claude", now, "expired")], [], "expired", none),
                ([(".claude", now, "expired")], [(".claude", now - 900 * HOUR, week(3)), *good], "expired", last),
                ([], good, "none", last), ([(OTHER, now, "ok")], good, "none", last), (asked, [], "none", none),
                ([(".claude", None, None)], good, "none", last),
                *(([(".claude", now, odd)], good, "unreadable", last) for odd in ("http_429", "network", "unreadable")),
                ([(".claude", "x", "ok")], good, "unreadable", last),
                *((asked, [(".claude", stored, payload)], "unreadable", none) for payload in (
                    "", "[]", "{}", '{"seven_day": null}', '{"seven_day": {"utilization": 42}}', week(None), week("42"),
                    week(1001), week(float("nan")), week(True))),
                *((asked, [(".claude", stored, week(42, odd))], "unreadable", (42, "2026-12-25T12:00:00Z"))
                  for odd in ("soon", "2026-12-27T09:00:00"))):
            with self.subTest(rows=rows, snapshots=snapshots):
                self.assertEqual(self.read(rows, snapshots),
                                 {**self.NONE, "usageWhy": why, "lastWeek": said[0], "lastAt": said[1]})
                self.assertEqual(self.logs, [])  # it is read, and says that

    def test_a_database_that_cannot_be_read(self):
        good = [(".claude", NOON * 1000, "ok")], [(".claude", NOON * 1000, week())]
        self.assertEqual(self.read(*good, column="asked_at"), {**self.NONE, "usageWhy": "unreadable"})
        self.assertEqual(self.logs, ["the usage: SQLITE_ERROR"])
        self.path.write_text("no database " * 100)
        m = self.machine(usage=self.path)
        self.assertEqual(m.account()["usageWhy"], "unreadable")
        self.path.unlink()
        m.pass_time(60)
        self.assertEqual(m.account()["usageWhy"], "unreadable")
        m.account()
        self.assertEqual(m.logs, ["the usage: SQLITE_NOTADB", "the usage: SQLITE_CANTOPEN"])  # each once
        self.assertFalse(self.path.exists())  # reading does not make it
        db = usage_file(self.path, *good)
        db.execute("BEGIN EXCLUSIVE")
        with mock.patch.object(sources, "LOCKED", 0):
            self.assertEqual(m.account()["usageWhy"], "unreadable")
        db.rollback()
        db.close()
        self.assertEqual((m.account()["week"], m.logs[2:]), (42, ["the usage: SQLITE_BUSY", "the usage: works again"]))

    def test_it_is_opened_for_reading_only(self):
        usage_file(self.path).close()
        with mock.patch.object(sources.sqlite3, "connect", wraps=sqlite3.connect) as connect:
            self.machine(usage=self.path).account()
        db = connect.call_args
        self.assertTrue(db.args[0].endswith("?mode=ro") and db.kwargs["uri"], db)
        with contextlib.closing(sqlite3.connect(*db.args, **db.kwargs)) as opened:
            with self.assertRaisesRegex(sqlite3.OperationalError, "readonly"):
                opened.execute("DELETE FROM accounts")

    def test_one_failure_is_tried_again_before_it_counts(self):
        usage_file(self.path, [(".claude", NOON * 1000, "ok")], [(".claude", NOON * 1000, week())]).close()
        m, reading = self.machine(usage=self.path).settled(), sources.usage
        for failures in (1, 2):
            with self.subTest(failures):
                m.sent.clear()
                m.logs.clear()
                left = [sqlite3.OperationalError("locked")] * failures

                def usage(*args):
                    if left:
                        raise left.pop()
                    return reading(*args)

                with mock.patch.object(sources, "usage", usage):
                    m.go(130)
                weeks = [body["accounts"][0]["week"] for _, body, _ in m.sent]
                self.assertEqual((None in weeks, weeks[-1], len(m.logs)), (failures == 2, 42, 2 * (failures - 1)))

    def test_how_soon_it_is_tried_again(self):
        m = self.machine(usage=self.path)
        usage_file(self.path).close()
        m.settled()
        with mock.patch.object(sources, "usage", side_effect=lambda *a: asked.append(m.clock.t) or fail()):
            asked, fail = [], mock.Mock(side_effect=sqlite3.OperationalError("locked"))
            m.go(130)
        self.assertEqual([b - a for a, b in zip(asked, asked[1:])], [5, 60])

    def test_every_60_seconds(self):
        m = self.machine(usage=self.path)
        with mock.patch.object(sources, "usage", side_effect=lambda *a: {}) as usage:
            m.go(121)
        self.assertEqual(usage.call_count, 3)
        self.assertEqual(self.machine().account()["usageWhy"], "none")  # none is configured


class Quota(Database):
    """The two groups of Antigravity's models."""
    ASKED, STORED = NOON * 1000, (NOON - 600) * 1000

    def read(self, payload=None, outcome="ok", asked=ASKED, stored=STORED, rows=None):
        """What is said of one account of Antigravity with this reading."""
        found = self.report([(GOOGLE, asked, outcome)] if rows is None else rows,
                            [(GOOGLE, stored, payload)] if payload is not None else (), antigravity=(GOOGLE,))
        self.assertEqual([(a["name"], a["short"]) for a in found["antigravity"]], [(FIRST, None)])
        self.assertEqual((found["accounts"][0]["usageWhy"], self.logs), ("none", []))
        S.parse(json.dumps({**found, "at": AT}).encode())  # and the server takes it
        return found["antigravity"][0]

    def week(self, *given):
        """(used, reset) of Gemini's week."""
        group, _ = self.read(quota(given))["groups"]
        return group["week"], group["resets"]

    def five(self, *given):
        group, _ = self.read(quota(five=given))["groups"]
        return group["five"], group["fiveResets"]

    def test_who_there_is(self):
        rows = [(GOOGLE, self.ASKED, "ok"), (SECOND_GOOGLE, None, "inactive")]
        stored = [(GOOGLE, self.STORED, quota((1, None))), (SECOND_GOOGLE, self.STORED, quota((2, None)))]
        for order, said in (((GOOGLE, SECOND_GOOGLE), [(FIRST, 1), (SECOND, 2)]), ((SECOND_GOOGLE,), [(FIRST, 2)]),
                            ((), [])):
            with self.subTest(order):
                found = self.report(rows, stored, antigravity=order)["antigravity"]
                self.assertEqual([(a["name"], a["groups"][0]["week"] or a["groups"][0]["lastWeek"]) for a in found], said)

    def test_a_reading_and_the_hours_before_it(self):
        found = self.report([(GOOGLE, self.ASKED, "ok")], [
            (GOOGLE, self.ASKED - 2 * HOUR, quota((-0.02, None), (99.3, None))), (GOOGLE, self.STORED, quota())],
            antigravity=(GOOGLE,))["antigravity"]
        self.assertEqual(found, [{
            "name": FIRST, "short": None, "at": "2026-12-25T12:00:00Z", "why": None, "lastAt": None, "groups": [
                {"id": name, "week": used, "resets": resets, "five": 5.1, "fiveResets": "2026-12-25T14:46Z",
                 "lastWeek": None, "hours": [None] * 46 + [before, before, used]}
                for name, before, used, resets in (("gemini", 0, 9.4, "2026-12-27T09:00Z"),
                                                   ("3p", 99.3, 99.3, "2026-12-26T09:00Z"))]}])

    def test_a_week_of_which_nothing_is_used(self):
        """It has not begun while its reset is a whole week ahead, however that moves. One that was reset before its time
        keeps the reset it had."""
        at = "2027-01-01T11:00:{}Z"  # 6 days and 23 hours after the reading
        for given, said in (
                ((0, None), (0, None)), ((0.0, "2027-01-01T11:59:59Z"), (0, None)),
                ((-0.3, "2027-01-01T12:00:00Z"), (0, None)),
                ((0, at.format("00")), (0, None)), ((0, "2027-01-01T10:59:59Z"), (0, "2027-01-01T11:00Z")),
                ((0, "2026-12-28T12:00:00Z"), (0, "2026-12-28T12:00Z")),
                ((0.4, "2027-01-01T12:00:00Z"), (0.4, "2027-01-01T12:00Z")), ((3, None), (3, None))):
            with self.subTest(given):
                self.assertEqual(self.week(*given), said)

    def test_five_hours_of_which_nothing_is_used(self):
        for given, said in (((0, "2026-12-25T17:00:00Z"), (0, None)), ((0, "2026-12-25T13:00:00Z"), (0, None)),
                            ((-0.1, None), (0, None)), ((0.3, "2026-12-25T16:59:59Z"), (0.3, "2026-12-25T17:00Z")),
                            ((0.04, "2026-12-25T16:59:59Z"), (0, None)),  # as it is said, 0
                            ((None, None), (None, None)), (("5", None), (None, None)),
                            ((5, "9999-12-31T23:59:59Z"), (None, None))):  # which the server would refuse
            with self.subTest(given):
                self.assertEqual(self.five(*given), said)

    def test_why_there_is_none(self):
        last = {"week": None, "resets": None, "five": None, "fiveResets": None, "hours": None}
        groups = [{**last, "id": "gemini", "lastWeek": 9.4}, {**last, "id": "3p", "lastWeek": 99.3}]
        ten = "2026-12-25T11:50:00Z"
        for outcome, asked, stored, why, at in (
                ("signed_out", None, self.STORED, "signed-out", ten), ("inactive", 1, self.STORED, "signed-out", ten),
                ("app_closed", self.ASKED, self.STORED, "closed", ten),
                ("a new one", self.ASKED, self.STORED, "unreadable", ten),
                (None, None, self.STORED, "none", ten), ("ok", "x", self.STORED, "unreadable", ten),
                ("ok", self.ASKED - 900_001, self.ASKED - HOUR, "old", "2026-12-25T11:44:59Z"),
                ("ok", self.ASKED, self.ASKED - 90 * 60_000, "old", "2026-12-25T10:30:00Z"),
                ("signed_out", None, self.ASKED - 200 * HOUR, "signed-out", "2026-12-17T04:00:00Z")):
            with self.subTest(outcome=outcome, why=why, at=at):
                self.assertEqual(self.read(quota(), outcome, asked, stored), {
                    "name": FIRST, "short": None, "at": None, "why": why, "lastAt": at, "groups": groups})
        nothing = {"name": FIRST, "short": None, "at": None, "lastAt": None, "groups": []}
        for payload, outcome, rows, why in (
                (None, "ok", None, "none"), (None, "signed_out", None, "signed-out"), (None, "ok", [], "none"),
                *((odd, "ok", None, "unreadable") for odd in ("", "[]", "{}", '{"groups": []}', '{"groups": [{"id": "x"}]}',
                                                              quota(None, None), quota((None, None), (1001, None)))),
                ("{}", "app_closed", None, "closed")):
            with self.subTest(payload=payload, outcome=outcome):
                self.assertEqual(self.read(payload, outcome, rows=rows), {**nothing, "why": why})

    def test_15_minutes_and_90_minutes(self):
        for asked, stored, why in ((900_000, 900_000, None), (900_001, 900_001, "old"),
                                   (0, 90 * 60_000 - 1, None), (0, 90 * 60_000, "old")):
            with self.subTest(asked=asked, stored=stored):
                self.assertEqual(self.read(quota(), asked=self.ASKED - asked, stored=self.ASKED - stored)["why"], why)

    def test_a_group_the_reading_does_not_have(self):
        self.assertEqual([g["id"] for g in self.read(quota(None))["groups"]], ["3p"])
        self.assertEqual([g["id"] for g in self.read(quota(other=None), "signed_out")["groups"]], ["gemini"])
        for odd in ("soon", "9999-12-31T23:59:59Z"):  # the latter is a time that the server refuses, with the whole report
            self.assertEqual([g["id"] for g in self.read(quota(gemini=(9, odd)))["groups"]], ["3p"])

    def test_a_database_that_cannot_be_read_or_is_not_there(self):
        found = self.report(column="asked_at", antigravity=(GOOGLE,))["antigravity"]
        self.assertEqual([(a["why"], a["groups"]) for a in found], [("unreadable", [])])
        self.assertEqual(self.logs, ["the usage: SQLITE_ERROR"])
        m = self.machine(antigravity=(GOOGLE,))
        self.assertEqual([a["why"] for a in m.report()["antigravity"]], ["none"])  # none is configured


class Heavy(Case):
    def test_whose_job_it_is(self):
        base = "/Volumes/Disk/projects/calculator"
        for command_, project in (
                (f"{base}/worktrees/krepi/0.1-x/crates/a: cargo test", "krepi"), (f"{base}/repos/kyto: make", "kyto"),
                (f"{base}/worktrees/koine/0.4-a: make", "koine"), (f"{base}/worktrees/koine/kalyx-0.3: make", "kalyx"),
                (f"{base}/worktrees/koine/kalyx: make", "koine"), (f"{base}/worktrees/krepi/koine-x: make", "krepi"),
                (f"{base}/artifacts/koine/kalyx-0.3: make", "koine"), (f"{base}/worktrees/casxi-cas/x: make", None),
                (f"{base}: make -C {base}/repos/kyto", None), ("make", None), (None, None)):
            with self.subTest(command_):
                self.assertEqual(sources.project(command_), project)

    def test_a_failure_leaves_nothing_of_the_last_answer(self):
        m = self.machine().settled()
        self.assertEqual(m.sent[-1][1]["heavy"]["slots"], 3)
        for answer in ((1, "", 0), (None, "", 0), (0, "[]", 0)):
            with self.subTest(answer):
                m.answers["heavy"] = answer
                m.go(16)
                self.assertIsNone(m.sent[-1][1]["heavy"])

    def test_a_slot_whose_holder_is_dead_is_free(self):
        held = HEAVY["holders"][0]
        for state, slots in (("live", 1), ("starting", 1), (None, 1), ("dead", 0), ("dead-left-to-v1", 0)):
            with self.subTest(state):
                value, _ = sources.heavy(json.dumps({**HEAVY, "holders": [{**held, "state": state}]}))
                self.assertEqual(len(value["held"]), slots)

    def test_an_answer_of_another_shape(self):
        held, queued = HEAVY["holders"][0], HEAVY["queue"][0]
        for answer in ("", "[]", "null", *(json.dumps({**HEAVY, **more}) for more in (
                {"slots": "3"}, {"slots": None}, {"memory": None}, {"holders": None},
                {"holders": [{**held, "slot": 2}]}, {"holders": [{**held, "since": None}]},
                {"queue": [{**queued, "need": 0}]}, {"queue": [{"need": 1}]}))):
            with self.subTest(answer):
                m = self.machine()
                m.answers["heavy"] = (0, answer, 0)
                m.settled()
                self.assertIsNone(m.sent[-1][1]["heavy"])
                self.assertEqual((m.logs, len(m.times("sysctl"))), (["heavy.sh: the answer has another shape"], 1))

    def test_a_memory_that_is_not_said(self):
        m = self.machine()
        m.answers["heavy"] = (0, json.dumps({**HEAVY, "memory": {}}), 0)
        m.settled()
        self.assertEqual({k: m.sent[-1][1]["heavy"][k] for k in ("slots", "pressure", "swapMiB")},
                         {"slots": 3, "pressure": None, "swapMiB": None})
        self.assertEqual((m.logs, len(m.times("sysctl"))), ([], 1))


class Mask(unittest.TestCase):
    HOME = "/Users/tester"
    mask = staticmethod(masker([f"{HOME}/.claude", f"{HOME}/{OTHER}", "/srv/profiles/work"], HOME, "tester"))

    def test_what_is_hidden(self):
        jwt = ".".join(base64.urlsafe_b64encode(b'{"alg":"none","n":1}').decode().rstrip("=") for _ in range(3))
        for text, said in (
                ("Koine 0.4 A03/T00", "Koine 0.4 A03/T00"),
                ("请发给a.b+c@mail.example.org。", "请发给<邮箱>。"), ("x@y@example.org", "x@<邮箱>"), ("a@example.org@b", "<邮箱>"),
                ("a\u200b@example.org", "<邮箱>"), ("npm i pkg@1.2.3 @x/y", "npm i pkg@1.2.3 @x/y"),
                (f"{self.HOME}/{OTHER}/projects", "<账号目录>/projects"), (f"~/{OTHER}", "~/<账号目录>"),
                (f"看{OTHER.upper()}里", "看<账号目录>里"), (f"{self.HOME}/.claude/x", "<账号目录>/x"),
                (f"{self.HOME}/.claude-other-example-net/x", "~/<账号目录>/x"), ("someone-example-org 的会话", "<账号目录> 的会话"),
                ("/srv/profiles/work and work", "<账号目录> and <账号目录>"),
                ("example.claude.ai, workshop", "example.claude.ai, workshop"),
                (f"{self.HOME}/notes", "~/notes"), (f"在{self.HOME}的目录", "在~的目录"), (f"{self.HOME}2/x", "~/x"),
                ("/home/someone/x /users/Someone", "~/x ~"), ("/Volumes/Disk/home", "/Volumes/Disk/home"),
                ("Tester说，_tester_，testers", "<用户>说，_<用户>_，testers"), ("-Users-tester-work", "-Users-<用户>-work"),
                ("sk-" + "a1" * 10, "<已隐去>"), ("ghp_" + "a1" * 10, "<已隐去>"), ("gho_" + "a1" * 10, "<已隐去>"),
                ("github_pat_" + "a1" * 10, "<已隐去>"), ("xoxb-" + "1-a" * 7, "<已隐去>"), ("AKIA" + "A1" * 8, "<已隐去>"),
                *((token + "a1" * 20, "<已隐去>") for token in (
                    "AIza", "ya29.", "glpat-", "npm_", "hf_", "sk_live_", "rk_test_", "xapp-1-")),
                ("ASIA" + "A1" * 8, "<已隐去>"), (f"Authorization: Basic {'dGVz' * 3}", "<已隐去>"),
                ("x -----BEGIN OPENSSH PRIVATE KEY-----\nb3Bl\nbnNz", "x <已隐去>"),
                ("x -----BEGIN PGP PRIVATE KEY BLOCK-----\nb3Bl", "x <已隐去>"),
                ('{"Authorization": "Basic dXNlcjpwYXNz"}', '{"<已隐去>'),
                ("\x1b[31mghp_" + "a1" * 10, "<已隐去>"), ("\x1b[1mtester\x1b[0m", "<用户>"),
                *((name, name) for name in ("npm_lifecycle_script_x", "npm_config_registry_url",
                                            "hf_hub_download_files", "sk_test_helper_functions")),
                ("josé.martin@example.net", "<邮箱>"), ("bounce+other=example.net@lists.example.com", "<邮箱>"),
                ("-Users-tester--claude-other-example-net-projects-x", "-Users-<用户><账号目录>"),
                (jwt, "<已隐去>"), (f"Authorization: Bearer {'a1' * 10}", "Authorization: <已隐去>"),
                ("task-management-in-the-kitchen", "task-management-in-the-kitchen"),
                ("a\tb\r\nc\x1b[31m\x00d\ud800", "a b cd")):
            with self.subTest(text):
                self.assertEqual(self.mask(text, 200), said)
                S.PARTS["question.option"]["label"](self.mask(text, 200), "label")  # and the server takes it

    def test_the_same_said_in_another_way(self):
        name = OTHER.removeprefix(".claude-")
        named = (f"-Users-tester--claude-{name}-projects-x", f"projects/-Users-tester--claude-{name}",
                 f"alias claude-{name}",
                 f"%2Eclaude-{name}", f"%252Eclaude-{name}", name.replace("-", "_"), name.replace("-", "."),
                 name.replace("-", "\u2011"), name.replace("-", " "), f"x{name}2", f"claude_{name.upper()}",
                 "ｓｏｍｅｏｎｅ-example-org", "some\u200bone-example-org", "s\u00f3meone-example-org",
                 "someone&#45;example-org", name.replace("-", "%252D"), name.replace("-", "％2D"), name.replace("-", r"\x2d"))
        user = ("%2FUsers%2Ftester%2Fx", "-Users-tester-work", "ｔｅｓｔｅｒ", "te\u034fster", "%74ester", "TESTER_mac",
                "%2Ftester%E7%9A%84", "te\u20ddster", "看ｔｅｓｔｅｒ的目录", "%20tester的")
        token = ("%3Dghp_" + "a1" * 10, "ghp_\u200b" + "a1" * 10, "ｇｈｐ_" + "a1" * 10)
        for text in (*ADDRESSES, *HOMES, *named, *user, *token):
            with self.subTest(text):
                said = self.mask(f"a {text} b", 200)
                self.assertTrue(said == "<已隐去>" or (said[:2], said[-2:]) == ("a ", " b"), said)
                for word in ("someone", "example", "ster", "ｔｅｓ", "a1a1", "brien", "jos", "ｓｏｍｅ"):
                    self.assertNotIn(word, said.casefold())
                S.PARTS["question.option"]["label"](said, "label")
        for text in PLAIN:
            with self.subTest(text):
                self.assertEqual(self.mask(text, 200), text)

    def test_a_text_too_long_to_be_looked_at_whole(self):
        token = "sk-" + "a1" * 3990  # what is hidden before it brings the end of what is looked at into sight
        self.assertEqual(self.mask(f"{token} someone@example.org", 200), "<已隐去> ")

    def test_a_directory_that_is_a_link(self):
        with tempfile.TemporaryDirectory() as tmp:
            real, link = Path(os.path.realpath(tmp), "elsewhere"), Path(tmp, "account")
            real.mkdir()
            link.symlink_to(real)
            self.assertEqual(masker([str(link)], self.HOME, "tester")(f"in {real}/x", 200), "in <账号目录>/x")
            self.assertEqual([tells(name, [str(link)], []) for name in ("elsewhere", "account", "other")], [True, True, False])
            real, link = Path(tmp, ".claude-someone-example-org"), Path(tmp, ".claude-2")
            real.mkdir()
            link.symlink_to(real)
            mask = masker([str(link)], self.HOME, "tester")
            for text, said in (("someone-example-org 的会话", "<账号目录> 的会话"), ("Someone_Example.Org", "<已隐去>")):
                self.assertEqual(mask(text, 200), said)

    def test_an_address_of_antigravity_without_its_signs(self):
        mask = masker([f"{self.HOME}/.claude"], self.HOME, "tester", ["jo.other@example.net"])
        for text, said in (("jo-other-example-net 的会话", "<账号目录> 的会话"), ("Jo_Other Example.Net", "<已隐去>"),
                           ("jo.other@example.net", "<邮箱>"), ("jo-other 的会话", "jo-other 的会话")):
            with self.subTest(text):
                self.assertEqual(mask(text, 200), said)

    def test_a_user_s_name_with_signs_in_it(self):
        for user in ("jo.smith", "jo_smith"):
            mask = masker([f"/Users/{user}/.claude"], f"/Users/{user}", user)
            for text, said in ((f"看 {user} 的", "看 <用户> 的"), ("-Users-jo-smith-Documents-x", "-Users-<用户>-Documents-x"),
                               (f"/Users/{user}/x", "~/x"), ("josmith, jo smithers, banjo smith", "josmith, jo smithers, banjo smith")):
                self.assertEqual(mask(text, 200), said)

    def test_a_short_name_that_says_a_directory_or_an_address(self):
        """What stands before the `@` of an address is its owner's to use, of a directory's name as of Antigravity's."""
        directories = [f"{self.HOME}/.claude", f"{self.HOME}/{OTHER}", "/srv/profiles/work"]
        addresses = ["jo.other@example.net"]
        for name, said in (
                ("alpha", False), ("someone", False), ("someone 2", False), ("someone-example", False), ("jo", False),
                ("other", False), ("example", False), ("someone-example-org", True), ("Someone Example_Org 2", True),
                ("x-someoneexampleorg", True), ("work", True), ("my-Work", True), ("claude", True),
                ("jo-other", False), ("JOOTHER", False), ("jo other 2", False), ("jo-other-example", False),
                ("jo-other-example-net", True), ("JoOther ExampleNet 2", True)):
            with self.subTest(name):
                self.assertIs(tells(name, directories, addresses), said)

    def test_lines_stay_only_where_asked(self):
        self.assertEqual(self.mask("a\r\nb\nc\td", 200, lines=True), "a\nb\nc d")

    def test_an_escape_that_is_cut_in_two_says_nothing_else(self):
        name = "ab" * 34 + " /home/&#8203;"  # `&#82`, all that is left of it, is an R
        said = self.mask(name, 80)
        self.assertEqual(said, "<已隐去>")
        S.PARTS["session"]["name"](said, "name")

    def test_no_text_is_slow(self):
        begun = time.process_time()
        for text in ("a" * 7990 + "中文", "x.y@" * 2500, "-eyJ" * 50_000, "%25" * 3000, "&amp;" * 2000, "\ufdfa" * 8000):
            self.mask(text, 2000)
        self.assertLess(time.process_time() - begun, 5)

    def test_it_is_cut_after_that(self):
        self.assertEqual(self.mask("x" * 200, 200), "x" * 200)
        self.assertEqual(self.mask("x" * 201, 200), "x" * 199 + "…")
        self.assertEqual(self.mask("x" * 8 + " someone@example.org", 13), "x" * 8 + " <邮箱>")
        self.assertEqual(self.mask("x" * 8 + " someone@example.org", 11), "x" * 8 + " <…")


class Upload(Case):
    def test_what_is_new_at_once_and_else_every_30_seconds(self):
        m = self.machine()
        m.go(2)
        self.assertEqual(m.sent, [])  # not before everything was read once
        m.go(68 - 2)
        self.assertEqual([t for t, _, _ in m.sent], [1002, 1032, 1062])
        self.assertEqual([b["at"][-9:] for _, b, _ in m.sent], ["12:00:02Z", "12:00:32Z", "12:01:02Z"])
        m.answers[ONE] = m.list(listed(1, status="idle"))
        m.touch(ONE)
        at = m.clock.t
        m.go(40)
        self.assertEqual([t for t, _, _ in m.sent[3:]], [at, at + 30])
        self.assertEqual(m.sent[3][1]["sessions"][0]["status"], "idle")

    def test_after_a_failure_the_newest_and_the_reading_goes_on(self):
        m = self.machine()
        m.replies = [URLError(ConnectionRefusedError()), 500, 302, TimeoutError(), 413, 503, 200]
        m.go(120)
        m.answers[ONE] = m.list(listed(1, name="newest"))
        m.go(180)
        self.assertEqual([t - 1002 for t, _, _ in m.sent[:8]], [0, 5, 15, 45, 105, 165, 225, 255])
        self.assertEqual([b["sessions"][0]["name"] == "newest" for _, b, _ in m.sent[:7]], [False] * 5 + [True] * 2)
        self.assertEqual(m.logs, [f"the upload: {said}" for said in (
            "it does not get through (ConnectionRefusedError)", "the server answers 500", "the server answers 302",
            "it does not get through (TimeoutError)", "the server answers 413", "the server answers 503", "works again")])
        self.assertEqual(len(m.times(ONE)), 5)
        m.replies, at = [503, 503, 200], m.sent[-1][0] + 30
        m.go(60)
        self.assertEqual([t for t, _, _ in m.sent if t >= at][:3], [at, at + 5, at + 15])  # counted from the start

    def test_a_server_without_the_path(self):
        m = self.machine()
        m.replies = [404, 404, 200]
        m.go(700)
        self.assertEqual([t for t, _, _ in m.sent[:4]], [1002, 1302, 1602, 1632])
        self.assertEqual(m.logs, ["the upload: the server answers 404", "the upload: works again"])

    def test_the_token_is_read_again_after_a_failure(self):
        m = self.machine()
        asked = []
        m.collector.token = lambda: asked.append(1) or TOKEN
        m.replies = [200, 401, 200]
        m.go(70)
        self.assertEqual((len(asked), len(m.sent)), (2, 4))
        m = self.machine()
        m.collector.token = mock.Mock(side_effect=PushError("no upload token"))
        m.go(60)
        self.assertEqual((m.logs, m.sent), (["the upload: no upload token"], []))

    def test_a_server_that_does_not_answer(self):
        with socket.create_server(("127.0.0.1", 0)) as silent, mock.patch.object(C, "UPLOAD", 0.2):
            with self.assertRaises(OSError):  # URLError and TimeoutError are
                C.put(f"http://127.0.0.1:{silent.getsockname()[1]}/", TOKEN, b"{}")

    def test_a_redirect_is_not_followed(self):
        class Moved(http.server.BaseHTTPRequestHandler):
            seen = []

            def do_PUT(self):
                body = self.rfile.read(int(self.headers["Content-Length"]))
                self.seen.append((self.path, self.headers["Authorization"], body))
                self.send_response(int(self.path[1:4]))
                self.send_header("Location", "/elsewhere")
                self.send_header("Content-Length", "0")
                self.end_headers()

            do_GET = do_PUT

            def log_message(self, *args):
                pass

        server = http.server.HTTPServer(("127.0.0.1", 0), Moved)
        threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        codes = (301, 302, 303, 307, 308, 200, 404)
        for code in codes:
            self.assertEqual(C.put(f"http://127.0.0.1:{server.server_port}/{code}", TOKEN, b"{}"), code)
        self.assertEqual(Moved.seen, [(f"/{code}", f"Bearer {TOKEN}", b"{}") for code in codes])


class Command(unittest.TestCase):
    """The config, the lock and the command itself, in a process of its own."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(os.path.realpath(tmp.name))
        self.account = self.dir / OTHER
        self.account.mkdir()
        claude = self.dir / "claude"
        claude.write_text(f"#!/bin/sh\nread -r line && exit 9\necho '{json.dumps([listed(1)])}'\n")
        claude.chmod(0o755)
        (self.dir / "token").write_text(TOKEN)
        self.good = {"server": "http://127.0.0.1:9/", "state": str(self.dir / "state"), "claude": str(claude),
                     "accounts": [{"name": ONE, "dir": str(self.account)}], "heavy": None, "usage": None}
        self.file = self.dir / "config.json"

    def write(self, value=None, mode=0o600):
        self.file.write_text(json.dumps(value or self.good, ensure_ascii=False))
        self.file.chmod(mode)
        return str(self.file)

    def test_a_config(self):
        self.assertEqual(C.load_config(self.write()), C.Config(
            "http://127.0.0.1:9", self.dir / "state", str(self.dir / "claude"), {ONE: str(self.account)}, None, None,
            {}, {}))
        one = self.good["accounts"][0]
        for more, why in (
                ({"extra": 1}, "keys"), ({"server": "http://atlas.example.org"}, "https"), ({"server": None}, "https"),
                ({"claude": "claude"}, "claude is not an absolute"), ({"heavy": 7}, "heavy is not an absolute path"),
                ({"accounts": []}, "1 to 9"), ({"accounts": [{**one, "name": "someone"}]}, "1 to 9"),
                ({"accounts": [{"name": ONE}]}, "1 to 9"), ({"accounts": [{**one, "dir": OTHER}]}, "directory of 账号 1"),
                ({"accounts": [one, one]}, "twice"), ({"accounts": [one, {**one, "name": TWO}]}, "twice")):
            with self.subTest(more):
                with self.assertRaisesRegex(C.ConfigError, why) as caught:
                    C.load_config(self.write({**self.good, **more}))
                self.assertNotIn("someone", str(caught.exception))
        found = C.load_config(self.write({**self.good, "accounts": [{**one, "short": "alpha"}], "antigravity": [
            {"account": GOOGLE}, {"account": SECOND_GOOGLE, "short": "north-2"}]}))
        self.assertEqual(found.antigravity, {FIRST: GOOGLE, SECOND: SECOND_GOOGLE})
        self.assertEqual(found.shorts, {ONE: "alpha", SECOND: "north-2"})
        self.assertEqual(C.load_config(self.write({**self.good, "antigravity": []})).antigravity, {})
        for mode in (0o640, 0o604, 0o666):
            with self.assertRaisesRegex(C.ConfigError, "chmod 600"):
                C.load_config(self.write(mode=mode))
        self.file.write_text("{")
        self.file.chmod(0o600)
        with self.assertRaisesRegex(C.ConfigError, "JSONDecodeError"):
            C.load_config(self.file)

    def test_the_accounts_of_antigravity_in_the_config(self):
        account = {"account": GOOGLE}
        for given in (None, {}, account, [GOOGLE], [{}], [{"account": 7}], [{"account": "someone@example.org"}],
                      [{"account": "antigravity/someone"}], [{**account, "name": FIRST}],
                      [{"account": f"antigravity/{n}someone@example.org"} for n in range(5)]):
            with self.subTest(given):
                with self.assertRaisesRegex(C.ConfigError, "^antigravity is at most 4 of") as caught:
                    C.load_config(self.write({**self.good, "antigravity": given}))
                self.assertNotIn("someone", str(caught.exception))
        with self.assertRaisesRegex(C.ConfigError, "^an account is there twice$"):
            C.load_config(self.write({**self.good, "antigravity": [account, {**account, "short": "alpha"}]}))

    def test_a_short_name_that_is_refused_is_not_repeated(self):
        """By the server's rule, and by what only the collector knows: neither the message nor the log has it."""
        form = ("is not 1 to 20 ASCII letters, digits, spaces, hyphens or underscores with a letter or a digit at "
                "either end")
        says = "says an account's directory or address"
        for text, why in (("quux@mail.example.net", "holds an e-mail address"), ("quux.x", form), ("quux" * 6, form),
                          ("quux-example-net", "ends as an address does"),
                          ("someone example-org2", says), ("other-one ExampleNet", says), (["quux"], "is not text"),
                          (None, "is not text")):
            for name, more in ((ONE, {"accounts": [{**self.good["accounts"][0], "short": text}], "antigravity": [
                    {"account": GOOGLE}, {"account": SECOND_GOOGLE}]}),
                               (SECOND, {"antigravity": [{"account": GOOGLE}, {"account": SECOND_GOOGLE, "short": text}]})):
                with self.subTest(name=name, text=text):
                    with self.assertRaises(C.ConfigError) as caught:
                        C.load_config(self.write({**self.good, **more}))
                    self.assertEqual(str(caught.exception), f"the short name of {name} {why}")
                    lines = []
                    with mock.patch.object(command, "log_line", lines.append), mock.patch.object(command.os, "dup2"):
                        self.assertEqual(command.main(["--config", str(self.file)]), 1)
                    self.assertEqual(lines, [f"the short name of {name} {why}"])

    def test_whose_the_sessions_are_that_the_config_names(self):
        one = {"id": "0a1b2c3d", "project": "kalyx"}
        found = C.load_config(self.write({**self.good, "sessions": [
            one, {"id": IDENT.format(1), "task": "kyto/0.2/V01/T02"}, {"id": "0a1b2c3e-0000", "project": "ktema"}]}))
        self.assertEqual(found.listed, {"0a1b2c3d": ("kalyx", None), IDENT.format(1): ("kyto", "kyto/0.2/V01/T02"),
                                        "0a1b2c3e-0000": ("ktema", None)})
        self.assertEqual(C.load_config(self.write({**self.good, "sessions": []})).listed, {})
        secret = "quux"
        for given in (None, {}, one, ["0a1b2c3d"], [{}], [{"id": "0a1b2c3d"}], [{**one, "id": "0a1b2c3"}], [{**one, "id": "0a1b2c3d4"}],
                      [{**one, "id": "0A1B2C3D"}], [{**one, "id": f"{IDENT.format(1)}0"}], [{**one, "id": 7}], [{**one, "id": secret}],
                      [{**one, "project": secret}], [{**one, "project": "Kalyx"}], [{**one, "project": None}], [{**one, "name": secret}],
                      [{**one, "task": "kalyx/0.3/V01/T02"}], [{"id": "0a1b2c3d", "task": "kalyx/0.3"}],
                      [{"id": "0a1b2c3d", "task": f"{secret}/0.3/V01/T02"}], [{"id": "0a1b2c3d", "task": None}]):
            with self.subTest(given):
                with self.assertRaisesRegex(C.ConfigError, "^sessions are a list of ") as caught:
                    C.load_config(self.write({**self.good, "sessions": given}))
                self.assertNotIn(secret, str(caught.exception))
        for idents in (("0a1b2c3d", "0a1b2c3d"), ("0a1b2c3d-0000", "0a1b2c3d"), ("0a1b2c3d", "0a1b2c30", "0a1b2c3d-00")):
            with self.subTest(idents), self.assertRaisesRegex(C.ConfigError, "^the id of one of the sessions begins with that of another$"):
                C.load_config(self.write({**self.good, "sessions": [{**one, "id": ident} for ident in idents]}))

    def test_one_at_a_time(self):
        state = self.dir / "state"
        with C.lock(state):
            self.assertEqual(state.stat().st_mode & 0o777, 0o700)
            with self.assertRaisesRegex(C.ConfigError, "another collector runs"):
                C.lock(state)
        C.lock(state).close()
        state.chmod(0o755)
        with self.assertRaisesRegex(C.ConfigError, "chmod 700"):
            C.lock(state)

    def start(self, *args):
        env = {**os.environ, "ATLAS_TOKEN_FILE": str(self.dir / "token"), "PYTHONDONTWRITEBYTECODE": "1"}
        p = subprocess.Popen([sys.executable, "-m", "atlas_sessions", "--config", self.write(), *args], cwd=DEPLOY,
                             env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.addCleanup(lambda: (p.kill(), p.communicate()))
        return p

    def test_once(self):
        folder = self.account / "jobs" / IDENT.format(1)[:8]
        folder.mkdir(parents=True)
        (folder / "state.json").write_text(json.dumps({"sessionId": IDENT.format(1), "intent": PRIVATE, "children": [
            {"id": "189", "href": pull("krepi", 189), "kind": "pr"}, {"id": "7", "href": pull(PRIVATE, 7), "kind": "pr"}]}))
        p = self.start("--once")
        out, err = p.communicate("for the command\n", timeout=60)  # which is not to have it
        self.assertEqual((p.returncode, err), (0, ""))
        report = json.loads(out)
        self.assertEqual(S.parse(out.encode()), report)
        self.assertEqual([(s["name"], s["pulls"]) for s in report["sessions"]], [("Koine 0.4 A01/T00", ["krepi#189"])])
        self.assertNotIn(PRIVATE, out)
        self.assertFalse((self.dir / "state").exists())  # it takes no lock, so it runs beside the other one

    def test_until_a_signal(self):
        p = self.start()
        self.assertRegex(p.stderr.readline(), r"^[0-9-]{10}T[0-9:]{8}Z started: 1 accounts$")
        p.send_signal(signal.SIGTERM)
        out, err = p.communicate(timeout=60)
        self.assertEqual((p.returncode, out), (0, ""))
        self.assertTrue(err.endswith(" stopped by SIGTERM\n"), err)

    def test_a_second_one_ends_and_says_so(self):
        with C.lock(self.dir / "state"):
            p = self.start()
            _, err = p.communicate(timeout=60)
        self.assertEqual(p.returncode, 1)
        self.assertTrue(err.endswith(" another collector runs with this state directory\n"), err)

    def test_a_bug_is_logged_without_what_was_read(self):
        lines = []
        with mock.patch.object(command, "log_line", lines.append), mock.patch.object(command.os, "dup2"), \
                mock.patch.object(C.Collector, "read_all", side_effect=KeyError("someone@example.org")):
            self.assertEqual(command.main(["--config", self.write(), "--once"]), 1)
        self.assertRegex(lines[0], r"^failed: KeyError at [a-z]+\.py:[0-9]+$")


if __name__ == "__main__":
    unittest.main()

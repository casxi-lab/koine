"""The tally of the usage (atlas_sessions/tally.py; koine/0.4/A03/T03 D1) and how the collector begins it: what it makes of
claude-usage's database, of the ledger and of koine's history, each of the 43 fields by numbers worked out by hand; that
nothing leaves the Mac which must not; and what becomes of one that hangs, fails or is of another version. The database, the
clone of koine, the accounts and all that is in them are invented, and git talks to a directory beside it. Nothing waits for a
quarter of an hour: the collector's clocks are the cases' own."""

import contextlib
import gzip
import io
import json
import os
import shutil
import signal
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

from atlas_pusher import pusher
from atlas_pusher.pusher import PushError
from atlas_server import usage as U
from atlas_sessions import collector as C
from atlas_sessions import tally as T

from .helpers import TOKEN
from .test_pusher_processes import DEPLOY, GroupTest, alive, gone_within, wait_for
from .test_sessions_collector import GOOGLE, HEAVY, ONE, OTHER, TWO, Machine, usage_file
from .test_sessions_server import Clock
from .test_usage_server import FIELDS, Taken

NOON = 1798200000  # 2026-12-25T12:00:00Z
FROM = 1798012800  # 2026-12-23T08:00:00Z, midnight in Los Angeles
HOUR, DAY = 3600, 86400
HOME = ".claude"  # the directory of ONE; OTHER is that of TWO
IDENT = "0a1b2c{:02d}-1111-4000-8000-000000000000"
TASK, LEAD = "Koine 4.7 A03/T03", "Koine 4.7"  # titles
KEY = "koine/4.7/A03/T03"
OPUS, HAIKU, SONNET = "claude-opus-5-6", "claude-haiku-4-5-20251001", "claude-sonnet-5-6"
# One word for each thing that must not leave the Mac, in the database wherever it has such a thing.
MARKS = {"title": "Zanzibar", "prompt": "Yggdrasil", "summary": "Xanadu", "directory": "Wolverhampton", "address": "someone@example.org",
         "config": "Valhalla"}


def at(text):
    """`25 11:30` in December 2026, or a whole time, UTC, in seconds."""
    return T._ms(text if "T" in text else f"2026-12-{text[:2]}T{text[3:]}:00Z") // 1000


class Mac:
    """claude-usage's database, a clone of koine with its origin, and the collector's config, under `base`."""

    def __init__(self, base, now=NOON, **config):
        self.base, self.now = Path(os.path.realpath(base)), Clock(now)
        self.home = self.base / "Users" / "tester"
        self.repo, self.origin = self.base / "koine", self.base / "koine.git"
        self.database = self.base / "usage.db"
        self.count = self.seq = 0
        db = sqlite3.connect(self.database)
        db.execute("PRAGMA synchronous = OFF")
        db.executescript("""
            CREATE TABLE accounts (account TEXT PRIMARY KEY, email TEXT, host TEXT, config TEXT, live_at INTEGER,
                live_status TEXT, product TEXT NOT NULL DEFAULT 'claude');
            CREATE TABLE messages (account TEXT NOT NULL, msg_id TEXT NOT NULL, session TEXT NOT NULL, cwd TEXT, model TEXT NOT NULL,
                speed TEXT NOT NULL, sidechain INTEGER NOT NULL, ts INTEGER NOT NULL, input INTEGER NOT NULL, output INTEGER NOT NULL,
                cw5 INTEGER NOT NULL, cw1 INTEGER NOT NULL, cr INTEGER NOT NULL, dup INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (account, msg_id)) WITHOUT ROWID;
            CREATE INDEX messages_ts ON messages (ts);
            CREATE INDEX messages_by_session ON messages (session);
            CREATE TABLE sessions (account TEXT NOT NULL, session TEXT NOT NULL, custom_title TEXT, agent_name TEXT, ai_title TEXT,
                first_prompt TEXT, PRIMARY KEY (account, session));
            CREATE TABLE snapshots (account TEXT NOT NULL, fetched_at INTEGER NOT NULL, payload TEXT NOT NULL,
                PRIMARY KEY (account, fetched_at));
            CREATE TABLE prices (model TEXT NOT NULL, speed TEXT NOT NULL, pi REAL, po REAL, pcr REAL, pcw5 REAL, pcw1 REAL,
                PRIMARY KEY (model, speed));""")
        db.executemany("INSERT INTO accounts VALUES (?, ?, 'mac', ?, ?, 'ok', ?)", [
            (HOME, MARKS["address"], f"/Users/{MARKS['config']}/.claude", (now - 300) * 1000, "claude"),
            (OTHER, MARKS["address"], f"/Users/{MARKS['config']}/{OTHER}", (now - 400) * 1000, "claude"),
            (GOOGLE, MARKS["address"], None, None, "antigravity")])
        db.commit()
        self.db = db
        self.config = self.base / "config.json"
        self.given = {
            "server": "http://127.0.0.1:9", "state": str(self.home / "state"), "claude": str(self.home / "claude"),
            "accounts": [{"name": ONE, "dir": str(self.home / HOME)}, {"name": TWO, "dir": str(self.home / OTHER)}],
            "heavy": None, "usage": str(self.database), "antigravity": [{"account": GOOGLE}], **config}

    def close(self):
        self.db.close()

    # the database

    def ask(self, title, when, output=100, account=HOME, side=0, model=OPUS, speed="standard", sent=0, five=0, hour=0, read=0,
            dup=0):
        """One request, of the session with that title in that account; a title that is a number is a session without one."""
        ident = title if isinstance(title, int) else self.title(title, account)
        self.count += 1
        self.db.execute("INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (
            account, f"msg_{self.count}", IDENT.format(ident), f"/Users/tester/{MARKS['directory']}", model, speed, side,
            when if when > 10**11 else when * 1000, sent, output, five, hour, read, dup))
        self.db.commit()

    def title(self, title, account=HOME, agent=None):
        """The number of the session with that title in that account; a new one, when there is none."""
        row = self.db.execute("SELECT session FROM sessions WHERE account = ? AND custom_title IS ?", (account, title)).fetchone()
        if row is not None:
            return int(row[0][6:8])
        number = 10 + self.db.execute("SELECT count(*) FROM sessions").fetchone()[0]
        self.db.execute("INSERT INTO sessions VALUES (?, ?, ?, ?, ?, ?)", (
            account, IDENT.format(number), title, agent, f"Koine 4.7 A01/T00 {MARKS['summary']}", f"Koine 4.7 {MARKS['prompt']}"))
        self.db.commit()
        return number

    def price(self, model, *prices, speed="standard"):
        self.db.execute("INSERT INTO prices VALUES (?, ?, ?, ?, ?, ?, ?)", (model, speed, *prices))
        self.db.commit()

    def read(self, when, used, account=HOME):
        payload = used if isinstance(used, str) else json.dumps({"seven_day": {"utilization": used, "resets_at": None}})
        self.db.execute("INSERT INTO snapshots VALUES (?, ?, ?)", (account, when * 1000, payload))
        self.db.commit()

    # koine

    def clone(self):
        """The clone, empty, and its origin; most cases are about something else and have none."""
        for bare, more in ((self.origin, ("--bare",)), (self.repo, ())):
            self.git("init", "--quiet", "--initial-branch=main", *more, str(bare), cwd=self.base)
        self.git("remote", "add", "origin", str(self.origin))

    def git(self, *args, cwd=None, when=NOON):
        return subprocess.run(["git", *args], cwd=cwd or self.repo, check=True, capture_output=True, text=True, env={
            **{f"GIT_{who}_{what}": value for who in ("AUTHOR", "COMMITTER") for what, value in (
                ("NAME", "t"), ("EMAIL", "t@example.com"), ("DATE", f"@{when} +0000"))},
            "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_NOSYSTEM": "1", "PATH": os.environ["PATH"]}).stdout.strip()

    def commit(self, branch, files, when, message="x"):
        """A commit on that branch of the origin that puts these files (None: takes them away)."""
        work = self.base / f"work-{branch}"
        if not self.origin.exists():
            self.clone()
        if not work.exists():
            self.git("init", "--quiet", f"--initial-branch={branch}", str(work), cwd=self.base)
            self.git("remote", "add", "origin", str(self.origin), cwd=work)
        for name, text in files.items():
            (work / name).parent.mkdir(parents=True, exist_ok=True)
            (work / name).unlink() if text is None else (work / name).write_text(text)
        self.git("add", "--all", cwd=work)
        self.git("commit", "--quiet", "--allow-empty", "-m", message, cwd=work, when=when)
        self.git("push", "--quiet", "origin", branch, cwd=work)

    def export(self, when, *events):
        """An export of the ledger with these more, each (when, type, task, batch, phase)."""
        file = self.base / "work-ledger" / "events" / "2026-12-22.jsonl"
        lines = file.read_text().splitlines() if file.exists() else []
        for then, kind, task, batch, phase in events:
            self.seq += 1
            payload = {"batch": batch, **({"phase": phase} if phase else {})}
            lines.append(json.dumps({"at": T.sources.utc(then), "seq": self.seq, "type": kind, "subject": task, "payload": payload,
                                     "actor": {"label": MARKS["title"]}}, separators=(",", ":")))
        self.commit("ledger", {"events/2026-12-22.jsonl": "\n".join(lines) + "\n",
                               "HEAD.json": json.dumps({"exported_at": T.sources.utc(when), "seq": self.seq})}, when)

    def record(self, when, name, kind="start", task=KEY):
        self.commit("main", {f"progress/history/koine/{name}": f"---\nkind: {kind}\ndate: 2026-12-23\ntask: {task}\n---\n\n# x\n"}, when)

    def fetch(self, *branches):
        """What another program has done in the clone."""
        for branch in branches or ("main", "ledger"):
            self.git("fetch", "--quiet", "--no-write-fetch-head", "origin", f"+refs/heads/{branch}:refs/remotes/origin/{branch}")

    # the tally

    def write(self, **more):
        self.config.write_text(json.dumps({**self.given, **more}, ensure_ascii=False))
        self.config.chmod(0o600)
        return str(self.config)

    def report(self, until=None, **more):
        """The report, by the rules of the server too."""
        report = T.report(C.load_config(self.write(**more)), self.repo, until and until * 1000, self.now)
        assert U.parse(json.dumps(report).encode()) == report
        return report

    def session(self, **more):
        """What is reported of the one session there is."""
        sessions = self.report(**more)["sessions"]
        assert len(sessions) == 1, sessions
        return sessions[0]


def opened(when, batch=1, task=KEY):
    return when, "batch.open", task, batch, None


def phase(when, name, batch=1, task=KEY):
    return when, "batch.phase", task, batch, name


class Case(unittest.TestCase):
    def mac(self, **kw):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        mac = Mac(tmp.name, **kw)
        self.addCleanup(mac.close)
        return mac

    def with_history(self, **kw):
        """A clone with both branches, the task's start record and no event."""
        mac = self.mac(**kw)
        mac.record(FROM + HOUR, "2026-12-23-a03-t03-start.md")
        mac.export(FROM)
        mac.fetch("main")
        return mac


class Fields(Case):
    def test_the_whole_report(self):
        """Each field, by numbers that can be followed: 1,000 tokens of output of Opus 5.6 cost 200 ten-thousandths of a
        dollar, 1,000 of input 40, of cache writes 50 and 80, of cache reads 2."""
        mac = self.mac()
        mac.record(at("23 09:30"), "2026-12-23-a03-t03-start.md")
        mac.export(at("25 11:50"), opened(at("23 10:00")), phase(at("23 10:20"), "review"))
        mac.fetch("main")
        mac.price("claude-opus-5", 5, 25, .5, 6.25, 10)
        task = mac.title(TASK)
        mac.ask(TASK, at("23 09:40"), 1000, sent=1000, five=2000, hour=3000, read=100_000)  # before the first batch
        mac.ask(TASK, at("23 10:05"), 2000, read=150_000)  # opened
        mac.ask(TASK, at("23 10:07"), 500, side=1, model=HAIKU, sent=4000, read=900_000)
        mac.ask(TASK, at("25 11:58"), 3000, read=20_000)  # in review
        mac.ask("Kalyx 4.3 证明", at("24 08:30"), 1000, account=OTHER, model="claude-opus-5")
        mac.ask(77, at("24 09:00"), 50, side=1)
        mac.ask("a walk", at("24 09:30"), 5000)
        mac.ask("another", at("24 09:31"), 5000, account=OTHER, model="claude-nobody-1")
        mac.ask(TASK, at("24 01:00"), 777, account=GOOGLE, model="gemini-4")
        mac.ask(TASK, at("24 02:00"), 9999, dup=1)
        for n in range(11):
            mac.read(at("24 09:00") + n * 300, n)
        report = mac.report(sessions=[{"id": IDENT.format(77)[:13], "project": "krino"}])
        opus = {"account": ONE, "project": "koine", "task": KEY, "work": "main", "stage": None, "listed": False}
        self.assertEqual(report, {
            "v": 1, "at": "2026-12-25T12:00:00Z", "from": "2026-12-23T08:00:00Z", "upTo": "2026-12-25T11:58:00Z",
            "readAt": "2026-12-25T11:55:00Z", "ledgerAt": "2026-12-25T12:00:00Z",
            # The 5,000 tokens of `a walk` cost a tenth of a dollar, while 10 percent were used.
            "accounts": [{"name": ONE, "perPercent": 0.01}, {"name": TWO, "perPercent": None}],
            "sessions": [
                {**opus, "first": "2026-12-23T09:40:00Z", "last": "2026-12-25T11:58:00Z", "context": 150_000, "requests": [3, 1],
                 "tokens": [[1000, 6000, 5000, 270_000], [4000, 500, 0, 900_000]],
                 "cost": [[40, 1200, 340, 540], [40, 25, 0, 900]], "models": [[OPUS, 2120, 0], [HAIKU, 0, 965]],
                 "hours": [[1, 780, 0, 1000, 0], [2, 700, 965, 2000, 500], [51, 640, 0, 3000, 0]],
                 "steps": [[0, "before", 780, 0, 1000, 0], [1, "opened", 700, 965, 2000, 500], [1, "review", 640, 0, 3000, 0]]},
                {"account": TWO, "project": "kalyx", "task": None, "work": "proof", "stage": "4.3", "listed": False,
                 "first": "2026-12-24T08:30:00Z", "last": "2026-12-24T08:30:00Z", "context": 0, "requests": [1, 0],
                 "tokens": [[0, 1000, 0, 0], [0] * 4], "cost": [[0, 250, 0, 0], [0] * 4], "models": [["claude-opus-5", 250, 0]],
                 "hours": [[24, 250, 0, 1000, 0]], "steps": None},
                {"account": ONE, "project": "krino", "task": None, "work": "main", "stage": None, "listed": True,
                 "first": "2026-12-24T09:00:00Z", "last": "2026-12-24T09:00:00Z", "context": 0, "requests": [0, 1],
                 "tokens": [[0] * 4, [0, 50, 0, 0]], "cost": [[0] * 4, [0, 10, 0, 0]], "models": [[OPUS, 0, 10]],
                 "hours": [[25, 0, 10, 0, 50]], "steps": None}],
            # 25 and 2 minutes and two pauses: 10, 2, 10.
            "tasks": [{"task": KEY, "first": "2026-12-23T09:40:00Z", "started": "2026-12-23T09:30:00Z", "batched": True, "active": 22}],
            "projects": [{"project": "koine", "firstTask": "2026-12-23T09:40:00Z", "active": 0},
                         {"project": "kalyx", "firstTask": None, "active": 0},
                         {"project": "krino", "firstTask": None, "active": 0}],
            "others": {"sessions": 2, "cost": 1000},
            "models": [{"model": OPUS, "price": "official", "requests": 5}, {"model": HAIKU, "price": "official", "requests": 1},
                       {"model": "claude-opus-5", "price": "library", "requests": 1},
                       {"model": "claude-nobody-1", "price": "none", "requests": 1}],
            "antigravity": 777})
        found = {("report", field) for field in report}
        for field, part in (("accounts", "account"), ("sessions", "session"), ("tasks", "task"), ("projects", "project"),
                            ("models", "model")):
            found |= {(part, name) for one in report[field] for name in one}
        self.assertEqual(found | {("others", name) for name in report["others"]}, FIELDS)
        self.assertEqual(task, 10)

    def test_a_database_in_which_nothing_was_asked(self):
        mac = self.mac()
        mac.db.execute("DELETE FROM accounts")
        mac.db.commit()
        self.assertEqual(mac.report(), {
            "v": 1, "at": "2026-12-25T12:00:00Z", "from": "2026-12-23T08:00:00Z", "upTo": None, "readAt": None, "ledgerAt": None,
            "accounts": [{"name": ONE, "perPercent": None}, {"name": TWO, "perPercent": None}], "sessions": [], "tasks": [],
            "projects": [], "others": {"sessions": 0, "cost": 0}, "models": [], "antigravity": None})

    def test_how_long_was_worked(self):
        """By the requests of all sessions of a task together; of a pause ten minutes count."""
        mac = self.mac()
        for title, minutes in ((TASK, (0, 4, 34)), (f"{TASK} 证明 a", (2, 8)), (LEAD, (1, 4)), ("Koine", (2,))):
            for minute in minutes:
                mac.ask(title, NOON - HOUR + 60 * minute)
        report = mac.report()
        self.assertEqual([one["active"] for one in report["tasks"]], [18])  # 0, 2, 4, 8 and ten of the 26 to 34
        self.assertEqual([one["active"] for one in report["projects"]], [3])  # 1, 2, 4, and none of a task

    def test_the_context_is_the_largest_of_the_main_session(self):
        mac = self.mac()
        for sent, five, hour, read, side in ((1, 2, 3, 4, 0), (5, 0, 0, 0, 0), (1000, 0, 0, 0, 1)):
            mac.ask(LEAD, NOON - 60, sent=sent, five=five, hour=hour, read=read, side=side)
        self.assertEqual(mac.session()["context"], 10)

    def test_one_session_under_two_accounts_is_two(self):
        mac = self.mac()
        for account in (HOME, OTHER):
            mac.ask(TASK, NOON - 60, account=account)
        mac.db.execute("UPDATE messages SET session = ?", (IDENT.format(10),))
        mac.db.execute("UPDATE sessions SET session = ?", (IDENT.format(10),))
        mac.db.commit()
        self.assertEqual([(one["account"], one["task"]) for one in mac.report()["sessions"]], [(ONE, KEY), (TWO, KEY)])


class Titles(unittest.TestCase):
    """Whose a session is."""

    def whose(self, title, listed={}):
        found = T.whose(IDENT.format(1), title, listed)
        return found and tuple(found)

    def test_each_of_the_nine_projects(self):
        names = "Krepi Kalyx Kosmo Kyto Kamp Krino Koine Kyklo Ktema".split()
        self.assertEqual(sorted(name.lower() for name in names), sorted(T.PROJECTS))
        for name in names:
            with self.subTest(name):
                key = name.lower()
                self.assertEqual(self.whose(f"{name} 4.1 V10/T02"), (key, f"{key}/4.1/V10/T02", "main", None, False))
                self.assertEqual(self.whose(f"{name} 4.1"), (key, None, "main", "4.1", False))
                self.assertEqual(self.whose(name), (key, None, "main", None, False))

    def test_what_a_title_says(self):
        for title, said in (
                (f"{TASK} 证明", ("koine", KEY, "proof", None, False)),
                (f"{TASK} 证明 the second one", ("koine", KEY, "proof", None, False)),
                ("Kalyx 4.3 证明", ("kalyx", None, "proof", "4.3", False)),
                ("Ktema 目标全集研究", ("ktema", None, "research", None, False)),
                ("Ktema 4.1 目标全集研究", ("ktema", None, "research", "4.1", False)),
                *((title, None) for title in (
                    "", "koine 4.7 A03/T03", "Koine 4.7 A03/T03 审查", "Koine 4.7 A03", "Koine 4.7 A3/T03", "Koine 123.4", "Koine 4.7 证明 b",
                    "Koine  4.7", "Koine 4.7 ", "Koine 4.7\n", "My Koine 4.7", "Kosmos 4.7", "Koine 4.７", f"{TASK}\n证明"))):
            with self.subTest(title):
                self.assertEqual(self.whose(title), said)

    def test_the_table_comes_first_and_the_title_says_the_rest(self):
        lead, task = {"0a1b2c01": ("kalyx", None)}, {"0a1b2c01": ("kalyx", "kalyx/4.3/V01/T02")}
        for title, listed, said in (
                ("", lead, ("kalyx", None, "main", None, True)),
                ("a walk", lead, ("kalyx", None, "main", None, True)),
                ("Kalyx 4.3 证明", lead, ("kalyx", None, "proof", "4.3", False)),
                ("Ktema 目标全集研究", lead, ("kalyx", None, "research", None, False)),
                (TASK, lead, ("kalyx", None, "main", "4.7", False)),
                ("", task, ("kalyx", "kalyx/4.3/V01/T02", "main", None, True)),
                ("Kalyx 4.3 证明", task, ("kalyx", "kalyx/4.3/V01/T02", "proof", "4.3", False)),
                (f"{TASK} 证明", task, ("kalyx", "kalyx/4.3/V01/T02", "proof", None, False)),
                ("a walk", {"0a1b2c02": ("kalyx", None)}, None)):
            with self.subTest(title=title, listed=listed):
                self.assertEqual(self.whose(title, listed), said)


class Table(Case):
    def test_a_session_without_a_title_that_the_table_gives_to_a_task(self):
        mac = self.with_history()
        mac.export(FROM, opened(FROM))
        mac.ask(5, NOON - 60)
        one = mac.session(sessions=[{"id": IDENT.format(5), "task": KEY}])
        self.assertEqual((one["project"], one["task"], one["listed"], one["steps"]),
                         ("koine", KEY, True, [[1, "opened", 20, 0, 100, 0]]))
        self.assertEqual(mac.report()["others"], {"sessions": 1, "cost": 20})

    def test_the_agent_s_name_is_the_title_where_there_is_no_other(self):
        mac = self.mac()
        mac.ask(mac.title(None, agent=TASK), NOON - 60)
        mac.ask(mac.title("a walk", agent=TASK), NOON - 60)
        report = mac.report()
        self.assertEqual(([one["task"] for one in report["sessions"]], report["others"]["sessions"]), ([KEY], 1))


class Steps(Case):
    def steps(self, mac, *when, **more):
        for moment in when:
            mac.ask(TASK, moment)
        return [(batch, name) for batch, name, *_ in mac.session(**more)["steps"]]

    def test_a_request_is_in_the_step_that_began_last(self):
        mac = self.with_history()
        mac.export(NOON, opened(NOON - 9000), phase(NOON - 8000, "implementing"), phase(NOON - 7000, "review"),
                   phase(NOON - 6000, "recording"), opened(NOON - 5000, 2), phase(NOON - 4000, "implementing", 2),
                   opened(NOON - 9500, 7, "koine/4.7/A03/T04"))
        for moment, step in ((-9001, (0, "before")), (-9000, (1, "opened")), (-8001, (1, "opened")), (-8000, (1, "implementing")),
                             (-6500, (1, "review")), (-5500, (1, "recording")), (-4500, (2, "opened")), (-1, (2, "implementing"))):
            with self.subTest(moment):
                self.assertEqual(self.steps(mac, NOON + moment), [step])
                mac.db.execute("DELETE FROM messages")

    def test_of_two_at_the_same_second_the_later_event_counts(self):
        mac = self.with_history()
        mac.export(NOON, opened(NOON - 90), phase(NOON - 90, "implementing"), phase(NOON - 80, "verifying"), phase(NOON - 80, "ready"))
        self.assertEqual(self.steps(mac, NOON - 85, NOON - 70), [(1, "implementing"), (1, "ready")])

    def test_a_batch_that_was_opened_before_what_is_counted(self):
        mac = self.with_history()
        mac.export(FROM, opened(FROM - 5 * DAY, 3))
        self.assertEqual(self.steps(mac, FROM + 60), [(3, "opened")])
        self.assertTrue(mac.report()["tasks"][0]["batched"])

    def test_a_task_of_which_the_ledger_has_no_batch(self):
        mac = self.with_history()
        self.assertEqual(self.steps(mac, NOON - 60), [(0, "before")])
        self.assertIs(mac.report()["tasks"][0]["batched"], False)

    def test_the_ledger_is_brought_up_to_date_first_and_nothing_else(self):
        mac = self.with_history()
        mac.fetch()
        mac.commit("other", {"x": "x"}, NOON)
        mac.commit("main", {"x": "x"}, NOON)
        before = mac.git("for-each-ref")
        mac.export(NOON - 60, opened(NOON - 600))
        self.assertEqual(self.steps(mac, NOON - 60), [(1, "opened")])
        after = mac.git("for-each-ref").splitlines()
        self.assertEqual([line.split("\t")[1] for line in set(after) ^ set(before.splitlines())], [T.LEDGER] * 2)
        self.assertFalse((mac.repo / ".git" / "FETCH_HEAD").exists())

    def test_a_ledger_that_cannot_be_fetched(self):
        """What is there already has to do, and `ledgerAt` says how old it is. A lock stays where it is."""
        mac = self.with_history()
        mac.export(NOON - 7000, opened(NOON - 8000))
        mac.fetch()
        mac.export(NOON - 60, phase(NOON - 6000, "review"))
        lock = mac.repo / ".git" / f"{T.LEDGER}.lock"
        mac.ask(TASK, NOON - 60)
        for what in ("a lock", "no origin"):
            with self.subTest(what):
                lock.write_text("") if what == "a lock" else mac.origin.rename(mac.base / "away")
                report = mac.report()
                self.assertEqual(report["ledgerAt"], "2026-12-25T10:03:20Z")
                self.assertEqual([one[:2] for one in report["sessions"][0]["steps"]], [[1, "opened"]])
                if what == "a lock":
                    self.assertTrue(lock.exists())
                    lock.unlink()

    def test_a_fetch_that_hangs_is_ended(self):
        mac = self.with_history()
        mac.fetch()
        mac.git("config", "core.sshCommand", "sleep 5 #")
        mac.git("remote", "set-url", "origin", "ssh://127.0.0.1/koine.git")
        begun = time.monotonic()
        with mock.patch.object(T, "FETCH", 0.4):
            self.assertFalse(T.Checkout(mac.repo).fetch())
        self.assertLess(time.monotonic() - begun, 20)
        self.assertEqual(list((mac.repo / ".git").rglob("*.lock")), [])

    def test_a_fetch_that_hangs_with_the_lock_takes_it_back(self):
        """The real git, which a hook holds up while it has the branch locked."""
        mac = self.with_history()
        mac.fetch()
        mac.export(NOON - 60, phase(NOON - 6000, "review"))
        hooks, there, lock = mac.base / "hooks", mac.base / "there", mac.repo / ".git" / f"{T.LEDGER}.lock"
        hooks.mkdir()
        (hooks / "reference-transaction").write_text(f"#!/bin/sh\n[ \"$1\" = prepared ] || exit 0\ntouch '{there}'\nexec sleep 20\n")
        (hooks / "reference-transaction").chmod(0o755)
        mac.git("config", "core.hooksPath", str(hooks))
        held = []

        class Git(subprocess.Popen):
            def wait(self, timeout=None):
                if timeout != T.FETCH:
                    return super().wait(timeout)
                deadline = time.monotonic() + 15
                while not there.exists() and time.monotonic() < deadline:
                    time.sleep(0.02)
                held.append(lock.exists())
                raise subprocess.TimeoutExpired("git", timeout)

        begun = time.monotonic()
        with mock.patch.object(T.subprocess, "Popen", Git):
            self.assertFalse(T.Checkout(mac.repo).fetch())
        self.assertEqual((held, lock.exists()), ([True], False))
        self.assertLess(time.monotonic() - begun, 18)

    def test_the_last_batch_there_can_be(self):
        mac = self.with_history()
        mac.export(NOON, opened(NOON - 8000, 99), phase(NOON - 7000, "review", 99))
        mac.ask(TASK, NOON - 60)
        self.assertEqual([step[:2] for step in mac.report()["sessions"][0]["steps"]], [[99, "review"]])

    def test_a_ledger_that_cannot_be_read(self):
        """No branch, no clone at all, a file of another shape or a batch or a phase of another ledger: the rest is reported all the same."""
        without = self.mac()
        without.clone()
        broken = self.with_history()
        broken.commit("ledger", {"events/2026-12-22.jsonl": '{"type":"batch.open","at":7}\n'}, NOON)
        others = []
        for what, name, batch in (("another phase", "resting", 1), ("batch 0", "review", 0), ("batch 100", "review", 100),
                                  ("a batch in words", "review", "1"), ("a batch that is true", "review", True), ("no batch", "review", None)):
            newer = self.with_history()
            newer.export(NOON, opened(NOON - 8000), phase(NOON - 7000, name, batch))
            others.append((what, newer, "2026-12-23T09:00:00Z"))
        gone = self.with_history()
        shutil.rmtree(gone.repo)
        for what, mac, started in (("no branch", without, None), ("another shape", broken, "2026-12-23T09:00:00Z"),
                                   *others, ("no clone", gone, None)):
            with self.subTest(what):
                mac.ask(TASK, NOON - 60)
                report = mac.report()
                self.assertEqual((report["ledgerAt"], report["sessions"][0]["steps"]), (None, None))
                self.assertEqual(report["tasks"], [{"task": KEY, "first": "2026-12-25T11:59:00Z", "started": started,
                                                    "batched": None, "active": 0}])
                self.assertEqual(sum(report["sessions"][0]["cost"][0]), 20)


class Started(Case):
    def started(self, mac):
        return mac.report()["tasks"][0]["started"]

    def test_when_its_record_was_written(self):
        mac = self.mac()
        mac.ask(TASK, NOON - 60)
        mac.record(FROM - 40 * DAY, "2026-11-13-a03-t04-start.md", task="koine/4.7/A03/T04")
        mac.record(FROM, "2026-12-23-a03-t03-close.md", "close")
        mac.record(FROM, "2026-12-23-a03-t03-stop-start.md", "stop")
        mac.fetch("main")
        self.assertIsNone(self.started(mac))
        mac.record(NOON - 900, "2026-12-25-a03-t03-single.md", "single")
        mac.fetch("main")
        self.assertEqual(self.started(mac), "2026-12-25T11:45:00Z")
        mac.record(FROM - 30 * DAY, "2026-11-23-a03-t03-start.md")  # also long before what is counted
        mac.fetch("main")
        self.assertEqual(self.started(mac), "2026-11-23T08:00:00Z")

    def test_a_record_that_was_taken_out_and_came_back_was_written_the_first_time(self):
        """Also when both were done on a branch, so that main itself never had it before."""
        mac = self.mac()
        mac.ask(TASK, NOON - 60)
        mac.record(NOON - 2000, "2026-12-25-a03-t04-start.md", task="koine/4.7/A03/T04")
        work = mac.base / "work-main"
        mac.git("checkout", "--quiet", "-b", "side", cwd=work)
        mac.record(NOON - 900, "2026-12-25-a03-t03-start.md")
        mac.commit("main", {"progress/history/koine/2026-12-25-a03-t03-start.md": None}, NOON - 800)
        mac.git("checkout", "--quiet", "main", cwd=work)
        mac.git("merge", "--quiet", "--no-ff", "-m", "x", "side", cwd=work, when=NOON - 750)
        mac.commit("main", {}, NOON - 740)
        mac.fetch("main")
        self.assertIsNone(self.started(mac))
        mac.record(NOON - 700, "2026-12-25-a03-t03-start.md")
        mac.fetch("main")
        self.assertEqual(self.started(mac), "2026-12-25T11:45:00Z")


class Window(Case):
    def test_what_was_asked_before_it_is_not_counted_but_when_a_task_began_is_told(self):
        mac = self.mac()
        mac.ask(TASK, FROM * 1000 - 1, 5000)
        mac.ask(TASK, FROM, 100)
        mac.ask(f"{TASK} 证明", FROM - 9 * DAY)  # a session of the task that has nothing in the window
        mac.ask(f"{TASK} 证明 b", FROM + 60, 200)
        mac.ask("Koine 4.7 A03/T02", FROM - 20 * DAY)  # and one of another task: the project's first
        mac.ask(LEAD, FROM - 30 * DAY)
        report = mac.report()
        self.assertEqual([one["tokens"][0][1] for one in report["sessions"]], [100, 200])
        self.assertEqual(report["sessions"][0]["first"], "2026-12-23T08:00:00Z")
        self.assertEqual([one["first"] for one in report["tasks"]], ["2026-12-14T08:00:00Z"])
        self.assertEqual(report["projects"], [{"project": "koine", "firstTask": "2026-12-03T08:00:00Z", "active": 0}])

    def test_it_goes_60_days_back_at_most_to_the_beginning_of_a_day(self):
        for now, begin in ((NOON, "2026-12-23T08:00:00Z"), (at("2027-02-21T20:00:00Z"), "2026-12-23T08:00:00Z"),
                           (at("2027-02-22T07:59:59Z"), "2026-12-23T08:00:00Z"), (at("2027-02-22T08:00:00Z"), "2026-12-24T08:00:00Z"),
                           (at("2027-05-13T07:00:00Z"), "2027-03-14T08:00:00Z"), (at("2027-05-14T07:00:00Z"), "2027-03-15T07:00:00Z")):
            with self.subTest(begin):
                self.assertEqual(T.sources.utc(T.begins(now * 1000) // 1000), begin)

    def test_after_it_has_moved_on(self):
        now = at("2027-03-01T20:00:00Z")
        mac = self.mac(now=now)
        begin = at("2026-12-31T08:00:00Z")
        for moment in (begin - 1, begin, now):
            mac.ask(TASK, moment)
        report = mac.report()
        self.assertEqual((report["from"], report["tasks"][0]["first"]), ("2026-12-31T08:00:00Z", "2026-12-31T07:59:59Z"))
        self.assertEqual([hour for hour, *_ in report["sessions"][0]["hours"]], [0, 60 * 24 + 12])

    def test_the_days_on_which_the_clocks_change(self):
        """The hours are those that went by since `from`: 23 on 14 March, and on 7 November 25, with which the last of 61
        days has the number 1464."""
        for now, begin, moments, hours in (
                ("2027-04-01T20:00:00Z", "2027-01-31T08:00:00Z", ("2027-03-15T06:59:59Z", "2027-03-15T07:00:00Z"), [1030, 1031]),
                ("2027-11-08T07:59:59Z", "2027-09-08T07:00:00Z", ("2027-11-07T07:00:00Z", "2027-11-08T07:59:59Z"), [1440, 1464])):
            with self.subTest(now):
                mac = self.mac(now=at(now))
                for moment in moments:
                    mac.ask(TASK, at(moment))
                report = mac.report()
                self.assertEqual((report["from"], [hour for hour, *_ in report["sessions"][0]["hours"]]), (begin, hours))

    def test_as_it_was_at_another_time(self):
        """`until`: neither what was asked later, nor a record or an event that came later; the ledger is not fetched, and is
        the first export after that."""
        mac = self.mac()
        then = NOON - 6 * HOUR
        for moment in (then - 60, then + 60):
            mac.ask(TASK, moment)
        for moment, used in ((then - 120, 0), (then - 30, 10), (then + 90, 30)):
            mac.read(moment, used)
        mac.record(then + 5, "2026-12-25-a03-t03-start.md")
        mac.export(then - 300, opened(then - 400))
        mac.export(then + 300, phase(then - 100, "review"))
        mac.export(then + 600, phase(then - 90, "fixing"))
        mac.fetch()
        mac.export(then + 900, phase(then - 80, "ready"))
        report = mac.report(then)
        self.assertEqual((report["upTo"], report["ledgerAt"]), ("2026-12-25T05:59:00Z", "2026-12-25T06:05:00Z"))
        self.assertEqual(report["sessions"][0]["steps"], [[1, "review", 20, 0, 100, 0]])
        self.assertIsNone(report["tasks"][0]["started"])
        self.assertEqual(report["models"], [{"model": OPUS, "price": "official", "requests": 1}])
        self.assertEqual(report["accounts"][0], {"name": ONE, "perPercent": 0})
        self.assertEqual(mac.report(NOON - 1)["ledgerAt"], "2026-12-25T06:10:00Z")  # no later export: the last


class Money(Case):
    def cost(self, model, speed="standard", library=()):
        """(by which prices, the four costs) of a million tokens of each kind, half of the cache writes for an hour."""
        mac = self.mac()
        for name, its, *prices in library:
            mac.price(name, *prices, speed=its)
        mac.ask(LEAD, NOON - 60, 10**6, model=model, speed=speed, sent=10**6, five=10**6, hour=10**6, read=10**6)
        report = mac.report()
        self.assertEqual(report["models"][0]["requests"], 1)
        return report["models"][0]["price"], [cost / 10**4 for cost in report["sessions"][0]["cost"][0]], report["models"][0]["model"]

    def test_the_official_prices(self):
        """Dollars per million tokens, as on Anthropic's list of 2026-12-28."""
        for model, *costs in (("claude-fable-5-2", 8, 40, 26, 0.2), ("claude-mythos-5-2", 8, 40, 26, 0.2), (OPUS, 4, 20, 13, 0.2),
                              (SONNET, 2, 10, 6.5, 0.1), ("claude-sonnet-5-5", 2, 10, 6.5, 0.1), (HAIKU, 1, 5, 3.25, 0.1),
                              ("claude-haiku-4-5", 1, 5, 3.25, 0.1)):
            with self.subTest(model):
                self.assertEqual(self.cost(model), ("official", costs, model))
                fast = [2 * cost for cost in costs] if model in ("claude-fable-5-2", "claude-mythos-5-2", OPUS) else costs
                self.assertEqual(self.cost(model, "fast"), ("official", fast, model))

    def test_they_come_before_the_library_s(self):
        """claude-usage gives a model that it does not know the price of the longest name it begins with."""
        for speed in ("standard", "fast"):
            with self.subTest(speed):
                self.assertEqual(self.cost(OPUS, library=[(OPUS, speed, 5, 25, .5, 6.25, 10)]), ("official", [4, 20, 13, 0.2], OPUS))

    def test_the_library_s_where_there_is_none(self):
        name, prices = "claude-opus-5", (5, 25, .5, 6.25, 10)
        library = [(name, "standard", *prices)]
        self.assertEqual(self.cost(name, library=library), ("library", [5, 25, 16.25, .5], name))
        self.assertEqual(self.cost(name, "fast", library), ("library", [5, 25, 16.25, .5], name))
        self.assertEqual(self.cost(name, "fast", [*library, (name, "fast", 10, 50, 1, 12.5, 20)]), ("library", [10, 50, 32.5, 1], name))
        # Its price is for that name alone, not for others that begin with it.
        self.assertEqual(self.cost("claude-opus-5-1", library=library), ("none", [0] * 4, "claude-opus-5-1"))

    def test_none(self):
        name = "claude-opus-7"
        for library in ((), [(name, "standard", None, None, None, None, None)], [(name, "standard", 1, 2, 3, 4, None)],
                        [(name, "standard", 1, 2, 3, 4, -1)], [(name, "standard", 1, 2, 3, 4, "x")]):
            with self.subTest(library):
                self.assertEqual(self.cost(name, library=library), ("none", [0] * 4, name))

    def test_a_name_that_is_no_model_s_or_says_more(self):
        """Such a request is counted and has no price; it does not keep the report back."""
        for name in ("<synthetic>", "gpt-5", "claude-opus", MARKS["address"], OTHER, "claude-someone-example-org", "claude-opus-5-6[1m]",
                     "claude-opus-5-6-7", "Claude-opus-5-6", ""):
            with self.subTest(name):
                self.assertEqual(self.cost(name, library=[(name, "standard", 1, 1, 1, 1, 1)]), ("none", [0] * 4, "other"))

    def test_a_name_that_is_the_directory_of_an_account(self):
        """This one has the form of a model's name, so that the server alone would take it."""
        name = "claude-me-163-com"
        self.assertTrue(U.MODEL.fullmatch(name))
        mac = self.mac()
        mac.ask(LEAD, NOON - 60, model=name)
        self.assertEqual(mac.report()["models"][0]["model"], name)
        accounts = [{"name": ONE, "dir": str(mac.home / HOME)}, {"name": TWO, "dir": str(mac.home / f".{name}")}]
        self.assertEqual(mac.report(accounts=accounts)["models"], [{"model": "other", "price": "none", "requests": 1}])

    def test_all_others_together(self):
        mac = self.mac()
        for name in ("<synthetic>", "gpt-5", OPUS):
            mac.ask(LEAD, NOON - 60, model=name)
        one = mac.report()
        self.assertEqual(one["models"], [{"model": "other", "price": "none", "requests": 2}, {"model": OPUS, "price": "official", "requests": 1}])
        self.assertEqual((one["sessions"][0]["requests"], one["sessions"][0]["tokens"][0][1]), ([3, 0], 300))

    def test_each_way_of_cutting_has_the_same_sum(self):
        """But for the rounding: half a ten-thousandth for each number that is there."""
        mac = self.with_history()
        mac.export(NOON, *(phase(FROM + n * HOUR, U.PHASES[n % 8], 1 + n // 8) for n in range(1, 48)))
        for n in range(300):
            mac.ask(TASK, FROM + 600 * n, 7 * n % 101, side=n % 3 == 0, model=(OPUS, HAIKU, SONNET)[n % 3], sent=n % 7, five=n % 13,
                    hour=n % 5, read=n * 37 % 1009)
        one = mac.session()
        cost = [sum(side) for side in one["cost"]]
        self.assertGreater(min(cost), 100)
        for rows, skip in ((one["models"], 1), (one["hours"], 1), (one["steps"], 2)):
            for side in (0, 1):
                self.assertLessEqual(abs(sum(row[skip + side] for row in rows) - cost[side]), (len(rows) + 4) / 2)
        for rows, skip in ((one["hours"], 3), (one["steps"], 4)):
            self.assertEqual([sum(row[skip + side] for row in rows) for side in (0, 1)], [side[1] for side in one["tokens"]])


class Percent(Case):
    """How many dollars one percent of a week is worth. 5,000 tokens of output of Opus 5.6 cost 10 cents."""

    def rate(self, readings, asked, now=NOON):
        mac = self.mac(now=now)
        for when, used in readings:
            mac.read(now + when, used)
        for when in asked:
            mac.ask("a walk", now + when, 5000)  # whatever the session is
        return mac.report()["accounts"][0]["perPercent"]

    def test_what_was_used_while_it_rose(self):
        steady = [(-3000, 10), (-2000, 13), (-1000, 15)]
        self.assertEqual(self.rate(steady, (-2999, -2000, -1999, -1000)), 0.08)
        self.assertEqual(self.rate(steady, (-3000, -999)), 0)  # before the first reading, and after the last
        self.assertIsNone(self.rate([(-3000, 10), (-1000, 14.9)], (-2000,)))
        self.assertIsNone(self.rate([], (-2000,)))
        self.assertIsNone(self.rate([(-3000, 10)], (-2000,)))

    def test_a_week_that_begins_anew_and_one_that_is_used_up(self):
        self.assertEqual(self.rate([(-5000, 40), (-4000, 50), (-3000, 2), (-2000, 12)], (-4500, -3500, -2500)), 0.01)
        self.assertEqual(self.rate([(-5000, 80), (-4000, 90), (-3000, 99.5), (-2000, 100)], (-4500, *range(-3500, -2500, 100))), 0.01)
        self.assertEqual(self.rate([(-5000, 80), (-4000, 80), (-3000, 90)], (-4500, -3500)), 0.02)  # a tenth is the least it shows

    def test_the_last_14_days_only(self):
        now = at("2027-02-01T12:00:00Z")
        old = [(-15 * DAY, 0), (-14 * DAY - 60, 50)]
        self.assertEqual(self.rate([*old, (-3000, 60), (-2000, 70)], (-14 * DAY - 90, -10 * DAY, -2500), now), 0.01)

    def test_a_reading_that_does_not_say_it(self):
        for odd in ("{", "{}", '{"seven_day": null}', '{"seven_day": {"utilization": null, "resets_at": null}}',
                    '{"seven_day": {"utilization": "9", "resets_at": null}}'):
            with self.subTest(odd):
                self.assertEqual(self.rate([(-3000, 10), (-2500, odd), (-2000, 20)], (-2700,)), 0.01)


class Database(Case):
    def test_it_is_opened_for_reading_only(self):
        mac = self.mac()
        mac.ask(TASK, NOON - 60)
        before = mac.database.read_bytes()
        mac.database.chmod(0o400)
        mac.report()
        self.assertEqual(mac.database.read_bytes(), before)
        with T.sources.database(mac.database) as db, self.assertRaises(sqlite3.OperationalError):
            db.execute("DELETE FROM messages")

    def test_nothing_is_read_of_a_conversation(self):
        """What SQLite is asked for, column by column."""
        mac = self.mac()
        mac.ask(TASK, NOON - 60)
        seen = set()

        def watch(action, table, column, *_):
            if action == sqlite3.SQLITE_READ:
                seen.add((table, column))
            return sqlite3.SQLITE_OK

        class Watched(sqlite3.Connection):
            def __init__(self, *args, **kw):
                super().__init__(*args, **kw)
                self.set_authorizer(watch)

        connect = sqlite3.connect
        with mock.patch.object(T.sources.sqlite3, "connect", lambda *args, **kw: connect(*args, **kw, factory=Watched)):
            mac.report()
        self.assertEqual({column for table, column in seen if table == "sessions"}, {"account", "session", "custom_title", "agent_name"})
        self.assertEqual({column for table, column in seen if table == "accounts"}, {"live_at"})
        self.assertNotIn(("messages", "cwd"), seen)


class Program(Case):
    """The command, by itself."""

    def run_it(self, mac, *args, status=200, token=lambda: TOKEN, write={}):
        """(its exit, what it prints, its log, what it sent)"""
        sent = []

        def put(url, secret, body, timeout=None, **headers):
            sent.append((url, secret, body, headers))
            if isinstance(status, Exception):
                raise status
            return status

        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = T.main(["--config", mac.write(**write), *args], mac.repo, put, token, mac.now)
        return code, out.getvalue(), [line.partition(" ")[2] for line in err.getvalue().splitlines()], sent

    def one(self):
        mac = self.with_history()
        mac.ask(TASK, NOON - 60)
        return mac

    def test_it_sends_the_report_once(self):
        mac = self.one()
        for args in ((), ("--expect", "1")):
            code, out, log, sent = self.run_it(mac, *args)
            self.assertEqual((code, out, log, len(sent)), (0, "", [], 1))
            url, secret, body, headers = sent[0]
            self.assertEqual((url, secret, headers), ("http://127.0.0.1:9/api/usage/report", TOKEN, {"Content-Encoding": "gzip"}))
            self.assertEqual(U.parse(gzip.decompress(body)), mac.report())

    def test_it_prints_it_and_sends_nothing(self):
        mac = self.one()
        for args in (("--print",), ("--print", "--until", str(NOON * 1000))):
            code, out, log, sent = self.run_it(mac, *args, token=mock.Mock(side_effect=AssertionError))
            self.assertEqual((code, log, sent), (0, [], []))
            self.assertEqual(U.parse(out.encode())["sessions"], mac.report()["sessions"])
        with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            T.main(["--config", str(mac.config), "--until", "1"])

    def test_how_it_ends(self):
        """Each way has an exit of its own, by which the collector knows it."""
        mac = self.one()
        cases = (
            (C.NO_CONFIG, "sessions are a list", {"write": {"sessions": [MARKS["title"]]}}),
            (C.NO_CONFIG, "it has no usage", {"write": {"usage": None}}),
            (C.NO_USAGE, "SQLITE_CANTOPEN", {"write": {"usage": str(mac.base / MARKS["directory"])}}),
            (C.NO_USAGE, "", {"write": {"usage": str(mac.config)}}),
            (C.NO_TOKEN, "", {"token": mock.Mock(side_effect=PushError(MARKS["title"]))}),
            (C.NO_WAY, "ConnectionRefusedError", {"status": ConnectionRefusedError(MARKS["title"])}),
            (C.REFUSED, "400", {"status": 400}), (C.NO_ROUTE, "404", {"status": 404}),
            *((C.OTHER_STATUS, str(status), {"status": status}) for status in (401, 409, 413, 500, 302)))
        for code, said, how in cases:
            with self.subTest(said):
                found, out, log, _ = self.run_it(mac, **how)
                self.assertEqual((found, out, len(log)), (code, "", 1))
                self.assertTrue(log[0].startswith(C.TALLIED[code]))
                self.assertIn(said, log[0])
                for word in MARKS.values():
                    self.assertNotIn(word, log[0])
        self.assertEqual(len({code for code, *_ in cases}), 7)

    def test_a_report_that_breaks_the_rules_is_not_sent(self):
        mac = self.one()
        with mock.patch.object(T, "report", lambda *args: {"v": 1, MARKS["title"]: MARKS["prompt"]}):
            code, _, log, sent = self.run_it(mac)
        self.assertEqual((code, log, sent), (C.NO_FORM, ["what it made is no report, and is not sent: report lacks at"], []))

    def test_another_version_than_the_collector_s_is_not_sent(self):
        mac = self.one()
        with mock.patch.object(T, "report", side_effect=AssertionError):
            code, _, log, sent = self.run_it(mac, "--expect", "2")
        self.assertEqual((code, log, sent), (C.RESTART, [C.TALLIED[C.RESTART]], []))

    def test_a_bug_is_told_of_without_what_was_read(self):
        mac = self.one()
        for raised in (KeyError(MARKS["title"]), ValueError(MARKS["prompt"]), UnicodeDecodeError("utf-8", MARKS["address"].encode(), 0, 1, "x")):
            with self.subTest(type(raised)), mock.patch.object(T, "whose", side_effect=raised):
                code, out, log, sent = self.run_it(mac)
                self.assertEqual((code, out, sent), (C.BROKEN, "", []))
                self.assertRegex(log[0], rf"^failed: {type(raised).__name__} at [a-z]+\.py:[0-9]+$")
                self.assertEqual(len(log), 1)


class Kept(Case, Taken):
    """What must not leave the Mac: in the database, the config, the ledger and the history there is a word for each such
    thing, and none of them is in what the server gets, says, writes down or logs."""

    TITLES = (f"{TASK} 证明 {MARKS['title']} {MARKS['address']}", f"{TASK} 证明 \x1b[31m{MARKS['title']}\u200b/Users/tester\u202e",
              f"{MARKS['title']} {MARKS['address']}", f"Koine 4.7 {MARKS['title']}")

    def words(self, mac):
        return (*MARKS.values(), "someone", "example", "tester", "/Users", ".claude", OTHER, TOKEN, "0a1b2c", "a walk", "目标",
                "证明", str(mac.base), "alpha", "north", "msg_", "t@")

    def test_a_whole_round(self):
        mac = self.with_history(now=NOON)
        mac.given["accounts"][0]["short"] = "alpha"
        for n, title in enumerate(self.TITLES):
            mac.ask(title, NOON - 60 * n - 60)
        mac.ask(3, NOON - 60)
        mac.ask(LEAD, NOON - 60, model=OTHER.strip("."), account=OTHER)
        listed = [{"id": IDENT.format(3)[:8], "project": "kamp"}]
        out, err, sent = io.StringIO(), io.StringIO(), []

        def put(url, token, body, *args, **headers):
            sent.append(body)
            return C.put(url, token, body, *args, **headers)

        config = mac.write(server=f"http://127.0.0.1:{self.s.upload.server_port}", sessions=listed)
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            self.assertEqual(T.main(["--config", config], mac.repo, put, lambda: TOKEN, mac.now), 0)
            # And what the server does not take: the answer is read by nobody, but it is an answer.
            broken = json.loads(gzip.decompress(sent[0]))
            broken["sessions"][0]["task"] = self.TITLES[0]
            status, answer = self.send(broken)
        self.assertEqual(status, 400)
        report = self.page()[2]
        self.assertEqual([one["work"] for one in report["sessions"]], ["proof", "proof", "main", "main"])
        self.assertEqual((report["others"]["sessions"], [one["model"] for one in report["models"]]), (2, [OPUS, "other"]))
        volume = b"".join(f.read_bytes() for f in self.volume.rglob("*") if f.is_file()).decode()
        self.assertIn(KEY, volume)
        for where, text in (("sent", gzip.decompress(sent[0]).decode()), ("answer", json.dumps(answer)), ("volume", volume),
                            ("page", json.dumps(report, ensure_ascii=False)), ("server's log", "\n".join(self.s.logs + self.lines)),
                            ("log", err.getvalue()), ("output", out.getvalue())):
            for word in self.words(mac):
                with self.subTest(where=where, word=word):
                    self.assertNotIn(word, text)


class Child:
    """A tally that ends when the case says so."""

    def __init__(self):
        self.code, self.told = None, []

    def ended(self):
        return self.code

    def ask(self):
        self.told.append("ask")

    def kill(self):
        self.told.append("kill")

    def stop(self):
        self.told.append("stop")


class Begun(unittest.TestCase):
    """When the collector begins a tally, and what it makes of its end."""

    def setUp(self):
        self.children = []

    def machine(self, ends=0, **kw):
        """`ends`: how each tally ends, at once; None: it goes on. An exception: it does not begin."""
        file = Path(tempfile.mkdtemp()) / "usage.db"
        self.addCleanup(shutil.rmtree, file.parent)
        usage_file(file).close()
        m = Machine(self, **{"usage": file, **kw})
        self.ends = ends

        def begin():
            if isinstance(self.ends, Exception):
                raise self.ends
            child = Child()
            child.code, child.at = self.ends, m.clock.t
            self.children.append(child)
            return child

        m.collector.tally = begin
        return m

    def begun(self):
        return [child.at for child in self.children]

    def test_every_quarter_of_an_hour_once_all_else_was_read(self):
        m = self.machine()
        m.go(2 * 900 + 60)
        self.assertEqual(self.begun(), [1002, 1902, 2802])
        self.assertEqual(m.logs, [])

    def test_one_at_a_time_and_from_its_beginning(self):
        m = self.machine(ends=None)
        m.go(100)
        self.assertEqual(self.begun(), [1002])
        self.children[0].code = 0
        m.go(900)
        self.assertEqual(self.begun(), [1002, 1902])

    def test_five_minutes_after_one_that_failed(self):
        for code in C.TALLIED.keys() - {0} | {2, 77, -9}:
            with self.subTest(code):
                self.children.clear()
                m = self.machine(ends=code)
                m.go(800)
                why = C.TALLIED.get(code, f"exit {code}")
                self.assertEqual((self.begun(), m.logs), ([1002, 1303, 1604], [f"the tally: {why}"]))  # said once
                self.ends = 0
                m.go(1200)
                self.assertEqual(self.begun()[3:], [1905, 2805])
                self.assertEqual(m.logs[1:], ["the tally: works again"])

    def test_another_failure_is_said_too(self):
        m = self.machine(ends=C.NO_ROUTE)
        m.go(100)
        self.ends = C.REFUSED
        m.go(600)
        self.assertEqual(m.logs, ["the tally: the server answers 404", "the tally: the server answers 400"])

    def test_one_that_hangs_is_stopped_and_the_sessions_are_reported_meanwhile(self):
        m = self.machine(ends=None)
        m.go(121)
        self.assertEqual(self.children[0].told, [])
        m.go(4)
        self.assertEqual(self.children[0].told, ["ask"])
        m.go(5)  # and a kill may take its time
        self.assertEqual({*self.children[0].told[1:]}, {"kill"})
        self.assertEqual((self.begun(), m.logs), ([1002], []))
        self.children[0].code = -9
        m.go(1)
        self.assertEqual(m.logs, ["the tally: no end in 120 seconds"])
        self.assertEqual([t for t, _, _ in m.sent], [1002, 1032, 1062, 1092, 1122])
        m.go(310)
        self.assertEqual(self.begun(), [1002, 1430])

    def test_one_that_hangs_has_its_time_to_end_however_late_the_collector_looks(self):
        """While its own steps last long, and after the Mac was asleep."""
        for what in ("long steps", "asleep"):
            with self.subTest(what):
                self.children.clear()
                m = self.machine(ends=None)
                m.go(10)
                child, told = self.children[0], []
                child.ask, child.kill = (lambda: told.append(("ask", m.clock.t))), (lambda: told.append(("kill", m.clock.t)))
                if what == "asleep":
                    m.pass_time(3600)
                else:
                    m.takes[ONE] = 10
                m.go(180)
                self.assertEqual([one for one, _ in told[:2]], ["ask", "kill"])
                self.assertGreaterEqual(told[1][1] - told[0][1], C.TALLY_END)

    def test_none_while_the_memory_is_critical(self):
        m = self.machine(heavy=False)
        m.answers["sysctl"] = (0, "4\n", 0)
        m.go(300)
        m.answers["sysctl"] = (0, "2\n", 0)
        m.go(600)
        self.assertEqual(self.begun(), [])  # this one is left out
        m.go(10)
        self.assertEqual(self.begun(), [1902])

    def test_one_that_cannot_be_begun(self):
        m = self.machine(ends=OSError(MARKS["title"]))
        m.go(400)
        self.assertEqual((self.begun(), m.logs), ([], ["the tally: it cannot be started (OSError)"]))
        self.ends = 0
        m.go(300)
        self.assertEqual(len(self.children), 1)

    def test_none_without_a_database_of_the_usage(self):
        m = Machine(self)
        self.assertIsNone(C.Collector(m.config, tally=lambda: 1).tally)
        m.go(100)
        self.assertIsNone(m.collector._tallying)

    def test_none_is_left_when_the_collector_ends(self):
        m = self.machine(ends=None)
        m.collector.close()
        m.go(10)
        m.collector.close()
        self.assertEqual(self.children[0].told, ["stop"])

    def test_none_is_left_when_a_stop_signal_comes_while_it_is_begun(self):
        m = self.machine(ends=None)
        begin = m.collector.tally

        def interrupted():
            pusher._on_stop_signal(signal.SIGTERM, None)
            return begin()

        m.collector.tally = interrupted
        try:
            with self.assertRaises(pusher.Stopped):
                m.go(10)
        finally:
            pusher._STOP["signal"] = None
        m.collector.close()
        self.assertEqual(self.children[0].told, ["stop"])


class Whole(GroupTest):
    """The program in a process of its own: one that does not end, and the group that ends with it."""

    def tally(self, *args, **kw):
        tally = C.Tally(*args, **kw)
        self.started.append(tally.process)
        return tally

    def test_all_that_it_began_ends_with_it(self):
        tally = self.tally("", ["/bin/sh", "-c", 'sleep 120 & echo "$! $$" > "$0.part"; mv "$0.part" "$0"; wait', str(self.pidfile)])
        child, group = wait_for(self.pidfile)
        self.assertIsNone(tally.ended())
        self.assertEqual((group, os.getpgid(child)), (tally.process.pid, group))
        tally.stop()
        self.assertEqual(tally.ended(), -signal.SIGTERM)
        self.assertTrue(gone_within(child, 5))

    def test_one_that_does_not_end_when_it_is_asked(self):
        ready = self.dir / "ready"
        tally = self.tally("", [sys.executable, "-c", "import pathlib, signal, sys, time; signal.signal(signal.SIGTERM, "
                                "signal.SIG_IGN); pathlib.Path(sys.argv[1]).touch(); time.sleep(120)", str(ready)])
        deadline = time.monotonic() + 10
        while not ready.exists() and time.monotonic() < deadline:
            time.sleep(0.02)
        with mock.patch.object(C, "TALLY_END", 0.2):
            tally.stop()
        self.assertEqual(tally.process.wait(10), -signal.SIGKILL)

    def test_a_stop_signal_leaves_it_to_the_collector(self):
        """At once it would be killed with its git, which would leave a lock."""
        tally = self.tally("", self.command())
        wait_for(self.pidfile)
        try:
            with self.assertRaises(pusher.Stopped):
                pusher._on_stop_signal(signal.SIGTERM, None)
        finally:
            pusher._STOP["signal"] = None
        self.assertIsNone(tally.ended())


class Installed(Taken):
    """The collector as launchd runs it, from a clone of koine that has its code: the clone whose ledger it reads is the one it
    is in. By the real clock, so what was asked was asked a moment ago."""

    def setUp(self):
        super().setUp()
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        now = int(time.time())
        self.mac = Mac(tmp.name, now)
        self.addCleanup(self.mac.close)
        self.deploy = self.mac.repo / "atlas" / "deploy"
        for package in ("atlas_pusher", "atlas_server", "atlas_sessions"):
            shutil.copytree(DEPLOY / package, self.deploy / package, ignore=shutil.ignore_patterns("__pycache__"))
        self.mac.export(now - 60, opened(now - 900))
        self.mac.ask(TASK, now - 600)
        for directory in (HOME, OTHER):
            (self.mac.home / directory).mkdir(parents=True)
        for name, says in (("claude", "[]"), ("heavy.sh", json.dumps({**HEAVY, "memory": {"pressure": "1"}}))):
            (self.mac.home / name).write_text(f"#!/bin/sh\necho '{says}'\n")
            (self.mac.home / name).chmod(0o755)
        (self.mac.home / "token").write_text(TOKEN)

    def start(self, path="", **more):
        config = self.mac.write(server=f"http://127.0.0.1:{self.s.upload.server_port}", heavy=str(self.mac.home / "heavy.sh"), **more)
        env = {"PATH": f"{path}{os.environ['PATH']}", "HOME": str(self.mac.home), "PYTHONDONTWRITEBYTECODE": "1",
               "ATLAS_TOKEN_FILE": str(self.mac.home / "token")}
        p = subprocess.Popen([sys.executable, "-m", "atlas_sessions", "--config", config], cwd=self.deploy, env=env,
                             stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.addCleanup(lambda: (p.kill(), p.communicate()))
        return p

    def until(self, there):
        deadline = time.monotonic() + 30
        while not there():
            self.assertLess(time.monotonic(), deadline, "it did not come")
            time.sleep(0.05)

    def stop(self, p):
        """The rest of its log."""
        p.send_signal(signal.SIGTERM)
        out, err = p.communicate(timeout=30)
        self.assertEqual((p.returncode, out), (0, ""))
        return [line.partition(" ")[2] for line in err.splitlines()]


class NewImage(Installed):
    def test_it_begins_one_that_sends_the_report(self):
        p = self.start(sessions=[{"id": "ffffffff", "project": "kamp"}])
        self.until(lambda: self.usage.held and self.topic()["state"] == "ok")
        self.assertEqual(self.stop(p), ["started: 2 accounts", "stopped by SIGTERM"])
        self.assertEqual([(one["task"], [step[:2] for step in one["steps"]]) for one in self.page()[2]["sessions"]],
                         [(KEY, [[1, "opened"]])])

    def test_what_it_prints_goes_nowhere(self):
        """An error that Python itself tells of, with a title in it."""
        program = self.deploy / "atlas_sessions" / "tally.py"
        program.write_text(f"raise KeyError({MARKS['title']!r})\n")
        p = self.start()
        self.assertTrue(p.stderr.readline().endswith(" started: 2 accounts\n"))
        self.assertTrue(p.stderr.readline().endswith(" the tally: it broke off\n"))
        self.assertEqual(self.stop(p), ["stopped by SIGTERM"])

    def test_code_that_is_newer_than_the_collector_that_runs(self):
        """The checkout moves on while the collector goes on with what it has read."""
        go = self.mac.base / "go"
        (self.mac.home / "claude").write_text(f"#!/bin/sh\nwhile [ ! -e '{go}' ]; do sleep 0.05; done\necho '[]'\n")
        p = self.start()
        self.assertTrue(p.stderr.readline().endswith(" started: 2 accounts\n"))
        rules = self.deploy / "atlas_server" / "usage.py"
        rules.write_text(rules.read_text().replace("\nVERSION = 1\n", "\nVERSION = 2\n"))
        go.write_text("")
        self.assertTrue(p.stderr.readline().endswith(f" the tally: {C.TALLIED[C.RESTART]}\n"))
        self.assertEqual((self.stop(p), self.usage.held, self.s.logs), (["stopped by SIGTERM"], None, []))

    def test_git_that_hangs_ends_with_the_collector_and_keeps_no_report_back(self):
        """It ends after its git, which has the time to take back its lock."""
        shims, pidfile, held = self.mac.base / "shims", self.mac.base / "git.pid", self.mac.base / "ledger.lock"
        shims.mkdir()
        (shims / "git").write_text(f"#!/bin/sh\ntrap \"sleep 0.5; rm '{held}'; exit 143\" TERM\ntouch '{held}'\n"
                                   f"echo \"$$ $(ps -o pgid= -p $$)\" > '{pidfile}.part'\nmv '{pidfile}.part' '{pidfile}'\n"
                                   "sleep 120 &\nwait\n")
        (shims / "git").chmod(0o755)
        p = self.start(path=f"{shims}:")
        git, group = wait_for(pidfile, 30)
        self.addCleanup(lambda: alive(git) and os.kill(git, signal.SIGKILL))
        self.assertNotIn(group, (p.pid, git))  # it is the tally's
        self.assertTrue(alive(group))
        self.assertEqual(os.getpriority(os.PRIO_PROCESS, group), min(os.getpriority(os.PRIO_PROCESS, p.pid) + T.NICE, 20))
        self.until(lambda: self.topic()["state"] == "ok")
        self.assertEqual(self.stop(p), ["started: 2 accounts", "stopped by SIGTERM"])
        self.assertFalse(held.exists())
        self.assertTrue(gone_within(git, 5) and gone_within(group, 5))
        self.assertIsNone(self.usage.held)


class OlderImage(Installed):
    def more(self):
        super().more()
        return {}

    def test_it_gets_the_sessions_and_the_tally_is_tried_again_later(self):
        """And the config is as it was before."""
        p = self.start()
        self.assertTrue(p.stderr.readline().endswith(" started: 2 accounts\n"))
        self.assertTrue(p.stderr.readline().endswith(" the tally: the server answers 404\n"))
        self.until(lambda: self.topic()["state"] == "ok")
        self.assertEqual(self.stop(p), ["stopped by SIGTERM"])


if __name__ == "__main__":
    unittest.main()

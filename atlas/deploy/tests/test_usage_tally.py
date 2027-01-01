"""The tally of the usage (atlas_sessions/tally.py; koine/0.4/A03/T03 D1, T04 D3) and how the collector begins it: what it makes of
claude-usage's database, of the ledger and of koine's history, each field of both versions of the report by numbers worked out by
hand; that nothing leaves the Mac which must not; and what becomes of one that hangs, fails or is of another version. The database, the
clone of koine, the accounts and all that is in them are invented, and git talks to a directory beside it. Nothing waits for a
quarter of an hour: the collector's clocks are the cases' own."""

import contextlib
import gzip
import http.client
import io
import json
import os
import shutil
import signal
import socket
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from unittest import mock

from atlas_pusher import pusher
from atlas_pusher.pusher import PushError
from atlas_server import usage as U
from atlas_sessions import collector as C
from atlas_sessions import tally as T

from .helpers import TOKEN
from .test_pusher_processes import DEPLOY, GroupTest, alive, gone_within, wait_for
from .test_sessions_collector import FIRST, GOOGLE, HEAVY, ONE, OTHER, SECOND, SECOND_GOOGLE, TWO, Machine, quota, usage_file
from .test_sessions_server import Clock
from .test_sessions_tasks import SaidApp
from .test_usage_server import FIELDS, Taken

NOON = 1798200000  # 2026-12-25T12:00:00Z
FROM = 1798012800  # 2026-12-23T08:00:00Z, midnight in Los Angeles
HOUR, DAY = 3600, 86400
HOME = ".claude"  # the directory of ONE; OTHER is that of TWO
IDENT = "0a1b2c{:02d}-1111-4000-8000-000000000000"
TASK, LEAD = "Koine 4.7 A03/T03", "Koine 4.7"  # titles
KEY = "koine/4.7/A03/T03"
OPUS, HAIKU, SONNET = "claude-opus-5-6", "claude-haiku-4-5-20251001", "claude-sonnet-5-6"
NEON, THIRD = "gemini-4-neon", "claude-opus-5-5-high"  # of the two groups of Antigravity's models
# One word for each thing that must not leave the Mac, in the database wherever it has such a thing.
MARKS = {"title": "Zanzibar", "prompt": "Yggdrasil", "summary": "Xanadu", "directory": "Wolverhampton", "address": "someone@example.org",
         "config": "Valhalla", "its title": "Ultima", "its prompt": "Thule", "its directory": "Samarkand"}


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
        (self.home / "state").mkdir(0o700, parents=True)  # as the collector has made it
        self.config = self.base / "config.json"
        self.given = {
            "server": "http://127.0.0.1:9", "state": str(self.home / "state"), "claude": str(self.home / "claude"),
            "accounts": [{"name": ONE, "dir": str(self.home / HOME)}, {"name": TWO, "dir": str(self.home / OTHER)}],
            "heavy": None, "usage": str(self.database), "antigravity": [{"account": GOOGLE}], **config}

    def close(self):
        self.db.close()

    # the database

    def ask(self, title, when, output=100, account=HOME, side=0, model=None, speed="standard", sent=0, five=0, hour=0, read=0,
            dup=0):
        """One request, of the session with that title in that account; a title that is a number is a session without one."""
        ident = title if isinstance(title, int) else self.title(title, account)
        there = account.startswith("antigravity/")
        self.count += 1
        self.db.execute("INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (
            account, f"msg_{self.count}", IDENT.format(ident), f"/Users/tester/{MARKS['its directory' if there else 'directory']}",
            (NEON if there else OPUS) if model is None else model, speed, side,
            when if when > 10**11 else when * 1000, sent, output, five, hour, read, dup))
        self.db.commit()

    def title(self, title, account=HOME, agent=None):
        """The number of the session with that title in that account; a new one, when there is none. Antigravity has its titles where
        Claude Code has what a session was about, which here looks like a title too."""
        there = account.startswith("antigravity/")
        row = self.db.execute(f"SELECT session FROM sessions WHERE account = ? AND {'ai' if there else 'custom'}_title IS ?",
                              (account, title)).fetchone()
        if row is not None:
            return int(row[0][6:8])
        number = 10 + self.db.execute("SELECT count(*) FROM sessions").fetchone()[0]
        self.db.execute("INSERT INTO sessions VALUES (?, ?, ?, ?, ?, ?)", (account, IDENT.format(number), *(
            (None, None, title, f"Koine 4.7 {MARKS['its prompt']}") if there else
            (title, agent, f"Koine 4.7 A01/T00 {MARKS['summary']}", f"Koine 4.7 {MARKS['prompt']}"))))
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

    def report(self, until=None, version=2, tell=lambda line: None, **more):
        """The report, by the rules of the server too."""
        report = T.report(C.load_config(self.write(**more)), self.repo, until and until * 1000, self.now, version, tell)
        assert U.parse(json.dumps(report).encode()) == report
        return report

    def there(self, **more):
        """What is reported of the sessions of Antigravity."""
        return self.report(**more)["antigravity"]["sessions"]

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
        report = mac.report(version=1, sessions=[{"id": IDENT.format(77)[:13], "project": "krino"}])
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
        self.assertEqual(found | {("others", name) for name in report["others"]}, FIELDS[1])
        self.assertEqual(task, 10)

    def test_the_whole_report_with_antigravity(self):
        """In ten-thousandths of a dollar 1,000 tokens of input of Gemini 4 Neon cost 30, of output 150, 10,000 of cache reads 15; of
        Opus 5.5 40, 200 and 20."""
        mac = self.mac()
        mac.record(at("23 09:30"), "2026-12-23-a03-t03-start.md")
        mac.export(at("25 11:50"), opened(at("23 10:00")), phase(at("23 10:20"), "review"))
        mac.fetch("main")
        mac.ask(TASK, at("23 09:40"), 1000)
        audit, theirs, alone = f"{TASK} 审查 koine#2150 {MARKS['its title']}", {"account": GOOGLE}, "Kamp 4.1 C01/T01 审查"
        mac.ask(audit, at("23 09:50"), 1000, sent=1000, read=10_000, **theirs)  # before the first batch
        mac.ask(audit, at("23 10:21"), 100, sent=500, read=50_000, side=1, model=THIRD, **theirs)  # in review
        mac.ask(audit, at("23 10:22"), 2000, sent=3000, read=100_000, **theirs)
        mac.ask(audit, at("23 10:23"), 500, model=THIRD, **theirs)
        mac.ask("krino 4.1", at("24 08:30"), 1000, **theirs)  # a session of the project's own
        mac.ask("krino 4.1", at("24 08:34"), 1000, **theirs)
        mac.ask(alone, at("24 09:00"), 1000, account=SECOND_GOOGLE)
        mac.ask("a walk", at("24 09:30"), 4000, **theirs)
        mac.ask(mac.title("Koine 4.7 A03/T03 审查", "antigravity/a.third@example.org"), at("24 09:31"), 6000,
                account="antigravity/a.third@example.org", model="gpt-6-high")
        for n in range(11):  # 4,000 tokens of a walk cost 600 while 10 percent were used
            mac.read(at("24 09:00") + n * 300, quota((n, None), (50, None)), GOOGLE)
        config = {"antigravity": [{"account": GOOGLE}, {"account": SECOND_GOOGLE}]}
        report, first = mac.report(**config), mac.report(version=1, **config)
        of = {"account": FIRST, "project": "koine", "task": KEY, "work": "review", "stage": None, "listed": False}
        self.assertEqual(report["antigravity"], {
            "accounts": [{"name": FIRST, "perPercent": [0.01, None]}, {"name": SECOND, "perPercent": [None, None]}],
            "sessions": [
                {**of, "first": "2026-12-23T09:50:00Z", "last": "2026-12-23T10:23:00Z", "context": 103_000, "requests": [3, 1],
                 "tokens": [[4000, 3500, 110_000], [500, 100, 50_000]], "cost": [[120, 550, 165], [20, 20, 100]],
                 "models": [[NEON, 735, 0], [THIRD, 100, 140]],
                 "hours": [[1, 0, 195, 0, 1000, 0], [2, 0, 540, 0, 2000, 0], [2, 1, 100, 140, 500, 100]],
                 "steps": [[0, "before", 0, 195, 0, 1000, 0], [1, "review", 0, 540, 0, 2000, 0], [1, "review", 1, 100, 140, 500, 100]]},
                {**of, "project": "krino", "task": None, "work": "main", "stage": "4.1", "first": "2026-12-24T08:30:00Z",
                 "last": "2026-12-24T08:34:00Z", "context": 0, "requests": [2, 0], "tokens": [[0, 2000, 0], [0] * 3],
                 "cost": [[0, 300, 0], [0] * 3], "models": [[NEON, 300, 0]], "hours": [[24, 0, 300, 0, 2000, 0]], "steps": None},
                {**of, "account": SECOND, "project": "kamp", "task": "kamp/4.1/C01/T01", "first": "2026-12-24T09:00:00Z",
                 "last": "2026-12-24T09:00:00Z", "context": 0, "requests": [1, 0], "tokens": [[0, 1000, 0], [0] * 3],
                 "cost": [[0, 150, 0], [0] * 3], "models": [[NEON, 150, 0]], "hours": [[25, 0, 150, 0, 1000, 0]],
                 "steps": [[0, "before", 0, 150, 0, 1000, 0]]}],
            "others": {"sessions": 2, "cost": 600},
            "models": [{"model": NEON, "price": "official", "requests": 6}, {"model": THIRD, "price": "official", "requests": 2},
                       {"model": "other", "price": "none", "requests": 1}]})
        # What a review took is no work of the task's own, and one that has nothing else has not begun.
        self.assertEqual(report["tasks"], [
            {"task": KEY, "first": "2026-12-23T09:40:00Z", "started": "2026-12-23T09:30:00Z", "batched": True, "active": 0},
            {"task": "kamp/4.1/C01/T01", "first": None, "started": None, "batched": False, "active": 0}])
        self.assertEqual(report["projects"], [{"project": "koine", "firstTask": "2026-12-23T09:40:00Z", "active": 0},
                                              {"project": "krino", "firstTask": None, "active": 4},
                                              {"project": "kamp", "firstTask": None, "active": 0}])
        # The older version has none of that, but the output of all accounts together.
        self.assertEqual({field: value for field, value in first.items() if value != report[field]}, {
            "v": 1, "tasks": report["tasks"][:1], "projects": report["projects"][:1], "antigravity": 16_600})
        found, there = {("report", field) for field in report}, report["antigravity"]
        for whole, part in ((report, ""), (there, "antigravity.")):
            for name in ("account", "session", "task", "project", "model"):
                found |= {(part + name, key) for one in whole.get(f"{name}s", ()) for key in one}
            found |= {(f"{part}others", key) for key in whole["others"]}
        self.assertEqual(found | {("antigravity", field) for field in there}, FIELDS[2])

    def test_a_database_in_which_nothing_was_asked(self):
        mac = self.mac()
        mac.db.execute("DELETE FROM accounts")
        mac.db.commit()
        nothing, none = {"sessions": 0, "cost": 0}, [None, None]
        first = {
            "v": 1, "at": "2026-12-25T12:00:00Z", "from": "2026-12-23T08:00:00Z", "upTo": None, "readAt": None, "ledgerAt": None,
            "accounts": [{"name": ONE, "perPercent": None}, {"name": TWO, "perPercent": None}], "sessions": [], "tasks": [],
            "projects": [], "others": nothing, "models": [], "antigravity": None}
        self.assertEqual(mac.report(version=1), first)
        self.assertEqual(mac.report(), {**first, "v": 2, "antigravity": {
            "accounts": [{"name": FIRST, "perPercent": none}], "sessions": [], "others": nothing, "models": []}})

    def test_antigravity_without_an_account_in_the_config(self):
        """Then the report has nothing of it, though the database has; the older version still has the sum."""
        mac = self.mac()
        for account, title in ((GOOGLE, f"{TASK} 审查"), (SECOND_GOOGLE, "a walk")):
            mac.ask(title, NOON - 60, 1000, account=account)
        report = mac.report(antigravity=[])
        self.assertEqual((report["antigravity"], report["tasks"], report["projects"]), (None, [], []))
        self.assertEqual(mac.report(version=1, antigravity=[])["antigravity"], 2000)

    def test_the_groups_of_an_hour_and_the_phases_are_in_order(self):
        """Whatever came first, for the server takes no other order of the hours."""
        mac = self.with_history()
        mac.export(NOON, opened(NOON - 9000), *(phase(NOON - 9000 + 900 * n, name) for n, name in enumerate(("review", "fixing", "review"), 1)))
        for n, model in enumerate((THIRD, NEON, THIRD, NEON, THIRD, NEON)):
            mac.ask(f"{TASK} 审查", NOON - 9000 + 450 + 900 * (n // 2) + n, model=model, account=GOOGLE)
        one, = mac.there()
        self.assertEqual([row[:2] for row in one["hours"]], [[49, 0], [49, 1], [50, 0], [50, 1]])
        self.assertEqual([row[:3] for row in one["steps"]], [[1, "opened", 0], [1, "opened", 1], [1, "review", 0], [1, "review", 1],
                                                             [1, "fixing", 0], [1, "fixing", 1]])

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
                *((title, ("koine", KEY, "review", None, False)) for title in (f"{TASK} 审查", f"{TASK} 审查 第 2 轮 B", f"{TASK} 审查3")),
                *((title, ("koine", None, "review", "4.7", False)) for title in ("Koine 4.7 审查", "Koine 4.7 审查 kalyx#3 krepi#4")),
                *((title, None) for title in (
                    "", "koine 4.7 A03/T03", "Koine 审查", "koine 4.7 审查", "Koine  4.7 审查", f"{TASK}审查", f"{TASK}  审查", f"{TASK} 复审查",
                    f"{TASK} 审查\nx", "Koine 4.7审查", "Koine/4.7 审查", "Koine 4.7 A03", "Koine 4.7 A3/T03", "Koine 123.4", "Koine 4.7 证明 b",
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
                (f"{TASK} 审查", task, ("kalyx", "kalyx/4.3/V01/T02", "review", None, False)),
                ("Koine 4.7 审查 x", lead, ("kalyx", None, "review", "4.7", False)),
                ("a walk", {"0a1b2c02": ("kalyx", None)}, None)):
            with self.subTest(title=title, listed=listed):
                self.assertEqual(self.whose(title, listed), said)


class ItsTitles(unittest.TestCase):
    """Whose a session of Antigravity is."""

    def whose(self, title, given=None):
        """`given`: what the table says of it."""
        of, wrong = T.whose_antigravity(IDENT.format(1), title, {"0a1b2c02": ("krepi", None), **({"0a1b2c01": given} if given else {})})
        return of and tuple(of), wrong

    def test_what_a_title_begins_with(self):
        task = ("koine", KEY, "main", None, False)
        review, other, lead = task[:2] + ("review", None, False), task[:2] + ("other", None, False), ("koine", None, "main", "4.7", False)
        for title, said in (
                *((title, task) for title in ("Koine 4.7 A03/T03", "koine/4.7/A03/T03", "KOINE-4.7-A03-T03", "kOiNe 4.7-A03 T03")),
                *((title, review) for title in (
                    f"{TASK} 审查 koine#2150 第 2 轮 B", f"{TASK}审查", "koine/4.7/A03/T03 审查", "koine-4.7-A03-T03审查 kalyx krepi",
                    f"{TASK}-审查", "Koine-4.7-A03-T03-审查-x", "koine/4.7/A03/T03/审查 x")),
                *((title, other) for title in (f"{TASK} 试跑", f"{TASK} ", f"{TASK}  审查", f"{TASK}--审查", f"{TASK}：审查", f"{TASK}\n",
                                                f"{TASK} 复核", f"{TASK} kalyx")),
                ("Koine 4.7", lead), ("koine/4.7", lead), *((title, lead[:2] + ("review", *lead[3:])) for title in (
                    "Koine 4.7 审查", "koine-4.7审查 kalyx#3 krepi#4", "koine/4.7/审查 kalyx#3 krepi#4", "Koine-4.7-审查-kalyx"))):
            with self.subTest(title):
                self.assertEqual(self.whose(title), (said, False))

    def test_each_of_the_nine_projects(self):
        for name in T.PROJECTS:
            with self.subTest(name):
                self.assertEqual(self.whose(f"{name.capitalize()} 4.1 V10/T02 审查 x"),
                                 ((name, f"{name}/4.1/V10/T02", "review", None, False), False))
                self.assertEqual(self.whose(f"PR 1 of {name.upper()}"), ((name, None, "review", None, False), False))

    def test_the_one_project_that_it_names(self):
        def of(project, stage=None):
            return project, None, "review", stage, False

        for title, said in (
                ("看一遍 kalyx#203", of("kalyx")), ("审查kalyx的改动", of("kalyx")), ("My Koine 4.7", of("koine", "4.7")), ("koine", of("koine")),
                ("Koine 4.7 A03", of("koine", "4.7")), ("Koine 4.7 a03/t03 审查", of("koine", "4.7")), (f"{TASK}4 审查", of("koine", "4.7")),
                (f"{TASK}b", of("koine", "4.7")), ("Koine 4.7.1 审查", of("koine")), ("Koine 4.77.1", of("koine")), ("Koine 123.4", of("koine")),
                ("Koine  4.7 审查", of("koine")), ("kalyx and Kalyx 4.3", of("kalyx", "4.3")), ("kalyx_core", of("kalyx")),
                # Every project's records are pull requests of koine: its name with a number says nothing.
                ("koine#2150", None), ("koine#2150 of kalyx", of("kalyx")), ("koine#2150 and koine", of("koine")), ("koine#x", of("koine")),
                ("kalyx or krepi", None), ("Koine 4.7 for kalyx", None), ("", None), ("a walk", None), ("Kosmos, akamp, kampx", None),
                ("Ko\u017fmo 4.7", None), ("\u212arepi 4.7", None)):  # letters that are the same as others only when their case is not looked at
            with self.subTest(title):
                self.assertEqual(self.whose(title), (said, False))

    def test_the_table_comes_first(self):
        lead, task = ("kalyx", None), ("kalyx", "kalyx/4.3/V01/T02")
        for title, given, said in (
                ("", lead, ("kalyx", None, "review", None, True)), ("a walk", task, ("kalyx", task[1], "review", None, True)),
                ("Kalyx 4.3", lead, ("kalyx", None, "review", "4.3", True)),
                ("Kalyx 4.3 V01/T03", task, ("kalyx", task[1], "review", None, True)),
                ("kalyx or krepi", lead, ("kalyx", None, "review", None, True)), ("koine#2150", task, ("kalyx", task[1], "review", None, True)),
                (f"{TASK} for kalyx", lead, ("kalyx", None, "review", None, True))):
            with self.subTest(title=title, given=given):
                self.assertEqual(self.whose(title, given), (said, False))

    def test_but_not_where_the_title_names_another_project(self):
        for title, said in ((f"{TASK} 审查", ("koine", KEY, "review", None, False)), ("Koine 4.7", ("koine", None, "main", "4.7", False)),
                            ("koine 的一条", ("koine", None, "review", None, False))):
            for given in (("kalyx", None), ("kalyx", "kalyx/4.3/V01/T02")):
                with self.subTest(title=title, given=given):
                    self.assertEqual(self.whose(title, given), (said, True))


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


    def test_the_sessions_of_antigravity_have_the_same_table(self):
        mac = self.mac()
        for ident, title in ((3, None), (4, f"{MARKS['its title']} kalyx"), (5, None)):
            mac.db.execute("INSERT INTO sessions VALUES (?, ?, NULL, NULL, ?, ?)", (GOOGLE, IDENT.format(ident), title, MARKS["its prompt"]))
            mac.ask(ident, NOON - 60, account=GOOGLE)
        mac.ask(6, NOON - 60, account=GOOGLE)  # it is not even among the sessions
        told = []
        table = [{"id": IDENT.format(ident), "task": "krepi/4.1/V01/T02"} for ident in (3, 4, 6)]
        report = mac.report(tell=told.append, sessions=table)
        self.assertEqual([(one["project"], one["task"], one["listed"]) for one in report["antigravity"]["sessions"]],
                         [("krepi", "krepi/4.1/V01/T02", True), ("kalyx", None, False), ("krepi", "krepi/4.1/V01/T02", True)])
        self.assertEqual(report["antigravity"]["others"]["sessions"], 1)
        self.assertEqual(told, ["Antigravity: 1 sessions are in the table with another project than their title names, and go by the title"])
        told.clear()
        mac.report(tell=told.append, version=1, sessions=table)
        self.assertEqual(told, [])


class Own(Case):
    """What counts for when a task began and how long was worked on it: Claude Code's sessions but the reviews, and those of
    Antigravity that are the task's or the project's own."""

    def test_a_session_of_antigravity_that_does_the_task(self):
        mac = self.mac()
        for minute, title, account in ((0, TASK, GOOGLE), (4, TASK, HOME), (6, f"{TASK} 审查", GOOGLE), (7, f"{TASK} 试跑", GOOGLE),
                                       (8, TASK, GOOGLE), (1, LEAD, GOOGLE), (3, LEAD, HOME), (4, "Koine 4.7 审查", GOOGLE)):
            mac.ask(title, NOON - HOUR + 60 * minute, account=account)
        report, first = mac.report(), mac.report(version=1)
        self.assertEqual([(one["first"], one["active"]) for one in report["tasks"]], [("2026-12-25T11:00:00Z", 8)])
        self.assertEqual([(one["firstTask"], one["active"]) for one in report["projects"]], [("2026-12-25T11:00:00Z", 2)])
        # The older version has only Claude Code's.
        self.assertEqual([(one["first"], one["active"]) for one in first["tasks"]], [("2026-12-25T11:04:00Z", 0)])
        self.assertEqual([(one["firstTask"], one["active"]) for one in first["projects"]], [("2026-12-25T11:04:00Z", 0)])

    def test_a_review_of_claude_code(self):
        """It counts like one of Antigravity. The older version does not know it, and has it where it was before."""
        mac = self.with_history()
        mac.export(FROM, opened(FROM))
        for minute, title, account in ((0, f"{TASK} 审查 第 1 轮", OTHER), (4, TASK, HOME), (6, f"{TASK} 审查", HOME), (8, TASK, HOME),
                                       (1, "Koine 4.7 审查", HOME), (3, LEAD, HOME), (5, "Kamp 4.1 C01/T01 审查", HOME)):
            mac.ask(title, NOON - HOUR + 60 * minute, account=account)
        report, first = mac.report(), mac.report(version=1)
        U.parse(json.dumps(report).encode())
        self.assertEqual([(one["account"], one["task"], one["work"], one["stage"], one["steps"]) for one in report["sessions"]], [
            (TWO, KEY, "review", None, [[1, "opened", 20, 0, 100, 0]]), (ONE, None, "review", "4.7", None), (ONE, None, "main", "4.7", None),
            (ONE, KEY, "main", None, [[1, "opened", 40, 0, 200, 0]]), (ONE, "kamp/4.1/C01/T01", "review", None, [[0, "before", 20, 0, 100, 0]]),
            (ONE, KEY, "review", None, [[1, "opened", 20, 0, 100, 0]])])
        self.assertEqual([(one["task"], one["first"], one["active"]) for one in report["tasks"]],
                         [(KEY, "2026-12-25T11:04:00Z", 4), ("kamp/4.1/C01/T01", None, 0)])
        self.assertEqual([(one["project"], one["firstTask"], one["active"]) for one in report["projects"]],
                         [("koine", "2026-12-25T11:04:00Z", 0), ("kamp", None, 0)])
        self.assertEqual((report["others"], first["others"]), ({"sessions": 0, "cost": 0}, {"sessions": 4, "cost": 80}))
        U.parse(json.dumps(first).encode())
        self.assertEqual((first["sessions"], first["tasks"], first["projects"]),
                         ([one for one in report["sessions"] if one["work"] == "main"], report["tasks"][:1], report["projects"][:1]))
        listed = {"sessions": [{"id": IDENT.format(10), "task": KEY}]}  # one that the table gives to a task stays one there
        for version, work, said in ((1, "main", True), (2, "review", False)):  # `listed`: that only the table says whose it is
            self.assertEqual([(one["account"], one["task"], one["work"], one["listed"]) for one in mac.report(version=version, **listed)["sessions"]][:1],
                             [(TWO, KEY, work, said)])

    def test_a_task_that_was_only_reviewed(self):
        for title in (f"{TASK} 审查", f"{TASK} 试跑"):
            with self.subTest(title):
                mac = self.mac()
                mac.ask(title, NOON - 120, account=GOOGLE)
                mac.ask(title, NOON - 60, account=GOOGLE)
                report, first = mac.report(), mac.report(version=1)
                self.assertEqual(report["tasks"], [{"task": KEY, "first": None, "started": None, "batched": None, "active": 0}])
                self.assertEqual(report["projects"], [{"project": "koine", "firstTask": None, "active": 0}])
                self.assertEqual((first["tasks"], first["projects"]), ([], []))
                # Its own session, though it was before all that is counted, is one.
                mac.ask(TASK, FROM - DAY)
                self.assertEqual(mac.report()["tasks"][0]["first"], "2026-12-22T08:00:00Z")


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

    def test_it_goes_61_days_back_at_most_to_the_beginning_of_a_day(self):
        """And 60 in the older version."""
        for now, begin, first in (
                (NOON, "2026-12-23T08:00:00Z", None), (at("2027-02-21T20:00:00Z"), "2026-12-23T08:00:00Z", None),
                (at("2027-02-22T07:59:59Z"), "2026-12-23T08:00:00Z", None),
                (at("2027-02-22T08:00:00Z"), "2026-12-23T08:00:00Z", "2026-12-24T08:00:00Z"),
                (at("2027-02-23T07:59:59Z"), "2026-12-23T08:00:00Z", "2026-12-24T08:00:00Z"),
                (at("2027-02-23T08:00:00Z"), "2026-12-24T08:00:00Z", "2026-12-25T08:00:00Z"),
                (at("2027-05-14T07:00:00Z"), "2027-03-14T08:00:00Z", "2027-03-15T07:00:00Z"),
                (at("2027-05-15T07:00:00Z"), "2027-03-15T07:00:00Z", "2027-03-16T07:00:00Z")):
            with self.subTest(begin):
                self.assertEqual([T.sources.utc(T.begins(now * 1000, v) // 1000) for v in (2, 1)], [begin, first or begin])

    def test_after_it_has_moved_on(self):
        """What the month before had on a 31st is there too: on 1 March the whole of 30 and 31 December."""
        now = at("2027-03-01T20:00:00Z")
        for version, begins, days in ((1, "2026-12-31T08:00:00Z", 60), (2, "2026-12-30T08:00:00Z", 61)):
            with self.subTest(version):
                mac, begin = self.mac(now=now), at(begins)
                for account, title in ((HOME, TASK), (GOOGLE, f"{TASK} 审查")):
                    for moment in (begin - 1, begin, now):
                        mac.ask(title, moment, account=account)
                report = mac.report(version=version)
                self.assertEqual((report["from"], report["tasks"][0]["first"]), (begins, T.sources.utc(begin - 1)))
                there = report["antigravity"]["sessions"] if version > 1 else []
                for one in (*report["sessions"], *there):
                    self.assertEqual([hour for hour, *_ in one["hours"]], [0, days * 24 + 12])

    def test_the_days_on_which_the_clocks_change(self):
        """The hours are those that went by since `from`: 23 on 14 March, and on 7 November 25, with which the last of 62
        days has the number 1488, and in the older version that of 61 the number 1464."""
        spring, autumn = ("2027-03-15T06:59:59Z", "2027-03-15T07:00:00Z"), ("2027-11-07T07:00:00Z", "2027-11-08T07:59:59Z")
        for version, now, begin, moments, hours in (
                (1, "2027-04-01T20:00:00Z", "2027-01-31T08:00:00Z", spring, [1030, 1031]),
                (2, "2027-04-01T20:00:00Z", "2027-01-30T08:00:00Z", spring, [1054, 1055]),
                (1, "2027-11-08T07:59:59Z", "2027-09-08T07:00:00Z", autumn, [1440, 1464]),
                (2, "2027-11-08T07:59:59Z", "2027-09-07T07:00:00Z", autumn, [1464, 1488])):
            with self.subTest(version=version, now=now):
                mac = self.mac(now=at(now))
                for account, title in ((HOME, TASK), (GOOGLE, f"{TASK} 审查")):
                    for moment in moments:
                        mac.ask(title, at(moment), account=account)
                report = mac.report(version=version)
                there = report["antigravity"]["sessions"] if version > 1 else []
                for one in (*report["sessions"], *there):
                    self.assertEqual((report["from"], [hour for hour, *_ in one["hours"]]), (begin, hours))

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
        """Dollars per million tokens, as on Anthropic's list of 2026-12-28 and 2026-12-29. The fast mode costs twice as much, where
        there is one."""
        for model, *costs in (("claude-fable-5-2", 8, 40, 26, 0.2), ("claude-mythos-5-2", 8, 40, 26, 0.2), (OPUS, 4, 20, 13, 0.2),
                              ("claude-opus-5-5", 4, 20, 13, 0.2),
                              (SONNET, 2, 10, 6.5, 0.1), ("claude-sonnet-5-5", 2, 10, 6.5, 0.1), (HAIKU, 1, 5, 3.25, 0.1),
                              ("claude-haiku-4-5", 1, 5, 3.25, 0.1)):
            with self.subTest(model):
                self.assertEqual(self.cost(model), ("official", costs, model))
                fast = [2 * cost for cost in costs] if "sonnet" not in model and "haiku" not in model else costs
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


class ItsMoney(Case):
    """What Antigravity's requests cost."""

    def cost(self, model, library=(), **config):
        """(the name, by which prices, dollars for a million tokens each of input, output and cache reads, the group)"""
        mac = self.mac()
        for name, *prices in library:
            mac.price(name, *prices)
        mac.ask(f"{TASK} 审查", NOON - 60, 10**6, model=model, sent=10**6, read=10**6, account=GOOGLE)
        there = mac.report(**config)["antigravity"]
        (used,), (one,) = there["models"], there["sessions"]
        self.assertEqual((used["requests"], one["requests"], one["tokens"][0]), (1, [1, 0], [10**6] * 3))
        self.assertEqual(one["models"], [[used["model"], sum(one["cost"][0]), 0]])
        return used["model"], used["price"], [cost / 10**4 for cost in one["cost"][0]], one["hours"][0][1]

    def test_the_official_prices(self):
        """Dollars per million tokens, as on Google's list of 2026-12-29, and on Anthropic's; how hard it thinks makes no difference."""
        for model, group, *costs in ((NEON, 0, 3, 15, .15), ("gemini-4-neon-control", 0, 3, 15, .15), ("gemini-4-carbon", 0, 4, 20, .2),
                                     ("gemini-4-hydrogen", 0, 1.5, 7.5, .075), ("claude-opus-5-5", 1, 4, 20, .2), (SONNET, 1, 2, 10, .1),
                                     (HAIKU, 1, 1, 5, .1)):
            for effort in ("", "-low", "-medium", "-high", "-xhigh"):
                with self.subTest(model + effort):
                    self.assertEqual(self.cost(model + effort), (model + effort, "official", costs, group))

    def test_none_without_one_whatever_the_library_says(self):
        """The name is reported all the same where it is of the known form, else it is `other`; the group is told by the name as it was."""
        for model, name, group in (("gemini-4-neon-tiered", None, 0), ("gemini-5-pro-high", None, 0), ("gemini-3.5-flash", None, 0),
                                   ("claude-opus-5-high", None, 1), ("gemini-4-neon-turbo", "other", 0), ("gemini-4-neon-", "other", 0),
                                   ("gemini", "other", 1), ("gpt-6-high", "other", 1), ("<synthetic>", "other", 1),
                                   (MARKS["address"], "other", 1),
                                   (f"gemini-4-{MARKS['address']}", "other", 0), ("", "other", 1)):
            with self.subTest(model):
                self.assertEqual(self.cost(model, [(model, 1, 1, 1, 1, 1)]), (name or model, "none", [0] * 3, group))

    def test_a_name_that_says_an_account(self):
        """This one has the form of a model's name, so that the server alone would take it."""
        name = "claude-other-one-12"
        self.assertTrue(U.ANTIGRAVITY_MODEL.fullmatch("claude-other-12"))
        self.assertEqual(self.cost("claude-other-12")[0], "claude-other-12")
        self.assertEqual(self.cost("claude-other-12", antigravity=[{"account": GOOGLE}, {"account": "antigravity/other@12"}],
                                   accounts=[{"name": ONE, "dir": "/x/.claude"}, {"name": TWO, "dir": "/x/.claude-other-12"}])[0], "other")
        self.assertEqual(self.cost(name)[0], "other")

    def test_a_cache_write_is_not_kept_quiet(self):
        """The report has no field for one, as there is none in the database; if one comes, whoever looks is told."""
        mac, told = self.mac(), []
        mac.ask(f"{TASK} 审查", NOON - 60, sent=10, five=5, account=GOOGLE)
        mac.ask(f"{TASK} 审查", NOON - 50, sent=10, account=GOOGLE)
        self.assertEqual(mac.report(tell=told.append)["antigravity"]["sessions"][0]["tokens"][0], [20, 200, 0])
        self.assertEqual(told, ["Antigravity: 1 requests have cache writes, for which the report has no field, and are too low by them"])

    def test_each_way_of_cutting_has_the_same_sum(self):
        mac = self.with_history()
        mac.export(NOON, *(phase(FROM + n * HOUR, U.PHASES[n % 8], 1 + n // 8) for n in range(1, 48)))
        for n in range(300):
            mac.ask(f"{TASK} 审查", FROM + 600 * n, 7 * n % 101, side=n % 5 == 0, model=(NEON, THIRD, "gemini-4-carbon-low")[n % 3], sent=n % 7,
                    read=n * 37 % 1009, account=GOOGLE)
        one, = mac.there()
        cost = [sum(side) for side in one["cost"]]
        self.assertGreater(min(cost), 100)
        for rows, skip in ((one["models"], 1), (one["hours"], 2), (one["steps"], 3)):
            for side in (0, 1):
                self.assertLessEqual(abs(sum(row[skip + side] for row in rows) - cost[side]), (len(rows) + 3) / 2)
        for rows, skip in ((one["hours"], 4), (one["steps"], 5)):
            self.assertEqual([sum(row[skip + side] for row in rows) for side in (0, 1)], [side[1] for side in one["tokens"]])


class ItsPercent(Case):
    """How many dollars one percent of a week of a group of Antigravity's models is worth. 10,000 tokens of output of Gemini 4 Neon
    cost 15 cents, of Opus 5.5 20."""

    def rates(self, readings, asked, now=NOON, third=(), ends=None):
        """`readings`, `third`: (when, how much of the week of Gemini, of the others is used); `asked`: (when, by which model)."""
        mac, third = self.mac(now=now), dict(third)
        for when, used in readings:
            mac.read(now + when, used if isinstance(used, str) else
                     quota((used, ends), (third[when], ends) if when in third else None), GOOGLE)
        for when, *model in asked:
            mac.ask("a walk", now + when, 10_000, model=model[0] if model else NEON, account=GOOGLE)  # whatever the session is
        return mac.report()["antigravity"]["accounts"][0]["perPercent"]

    def rate(self, readings, *asked, **more):
        return self.rates(readings, [(when,) for when in asked], **more)[0]

    def test_from_the_lowest_to_the_highest(self):
        steady = [(-3000, 10), (-2000, 13), (-1000, 15)]
        self.assertEqual(self.rate(steady, -2999, -2000, -1000), 0.09)
        self.assertEqual(self.rate(steady, -3000, -999), 0)  # before the first reading, and after the last
        self.assertIsNone(self.rate([(-3000, 10), (-1000, 14.9)], -2000))
        self.assertIsNone(self.rate([], -2000))
        self.assertIsNone(self.rate([(-3000, 10)], -2000))

    def test_the_readings_go_up_and_down_all_the_time(self):
        """As they do: by some tenths from one to the next. Each rise added up would be 14 percentage points and not 10."""
        jitter = (0, .3, -.2, .1, -.3, .2, 0, -.1, .3, -.2)
        readings = [(-6000 + 100 * n, 20 + n / 5 + (jitter[n % 10] if n % 50 else 0)) for n in range(51)]
        rises = sum(max(0, b - a) for (_, a), (_, b) in zip(readings, readings[1:]))
        self.assertGreater(rises, 13.9)
        # A dollar and a half was used, evenly, and it rose from 20 to 30.
        self.assertAlmostEqual(self.rate(readings, *range(-5950, -950, 500)), 0.15, delta=0.01)
        # One that only goes up and down has not risen, however long.
        flat = [(-6000 + 100 * n, 20 + jitter[n % 10]) for n in range(51)]
        self.assertIsNone(self.rate(flat, *range(-5950, -950, 500)))

    def test_what_little_it_rose_before_it_was_lower_still_does_not_count(self):
        self.assertEqual(self.rate([(-5000, 10), (-4000, 11.5), (-3000, 9.8), (-2000, 19.8)], -4500, -3500, -2500), 0.01)
        self.assertEqual(self.rate([(-5000, 10), (-4000, 11.5), (-3000, 10.2), (-2000, 20)], -4500, -3500, -2500), 0.04)  # .45 by 10

    def test_a_quota_given_anew_begins_another(self):
        for fall, risen in ((2, 20), (40, 20), (1.9, 18.1)):  # to 0 in the middle of a week, with the same end of it; or a little unsteady
            with self.subTest(fall):
                readings = [(-5000, 40), (-4000, 50), (-3000, 50 - fall), (-2000, 60 - fall)]
                self.assertEqual(self.rate(readings, *[-4500] * 20, *[-3500] * 20, *[-2500] * 20, ends="2026-12-27T00:00:00Z"),
                                 round((9 if fall < 2 else 6) / risen, 2))

    def test_the_end_of_the_week(self):
        """Then what it says next is of the new one, also where that is as high."""
        readings, end = [(-5000, 40), (-4000, 46), (-3000, 47), (-2000, 53)], T.sources.utc(NOON - 3500)
        asked = [*[-4500] * 20, *[-3700] * 20, *[-2500] * 20]
        self.assertEqual(self.rate(readings, *asked, ends=end), 0.5)  # 6 dollars by 12
        self.assertEqual(self.rate(readings, *asked), 0.69)  # 9 by 13

    def test_a_time_without_a_reading(self):
        """An hour and a half: while claude-usage runs it stores one every hour at least."""
        for gap, rate in ((5400, 0.5), (5399, 0.45)):  # 6 dollars by 12, or 9 by 20
            with self.subTest(gap):
                self.assertEqual(self.rate([(-gap - 2000, 40), (-gap - 1000, 46), (-1000, 54), (0, 60)],
                                           *[-gap - 1500] * 20, *[-3000] * 20, *[-500] * 20), rate)

    def test_near_the_end_of_the_quota(self):
        """From 99.5 on it does not say how much is used any more."""
        for near in ((99.5, 100, 99.4), (99.7, 99.4)):  # the second never says that it is all used
            with self.subTest(near):
                readings = [(-5000, 80), (-4000, 90), *((-3000 + 1000 * n, used) for n, used in enumerate(near))]
                self.assertEqual(self.rate(readings, *[-4500] * 10, *[-3500] * 9, *[-2500] * 9), 0.15)

    def test_a_model_without_a_price(self):
        """What was used while it rose is then not known; another climb counts, and the other group of models."""
        first, second = [(-5000, 10), (-4000, 20)], [(-3000, 5), (-2000, 15)]
        both = [*first, *second]
        for odd in ("gemini-9-pro", "gemini-4-neon-turbo"):
            self.assertEqual(self.rates(both, [(-4500,), (-4400, odd), *[(-2500,)] * 10]), [0.15, None])
            self.assertIsNone(self.rates(first, [(-4500,), (-4400, odd)])[0])
            self.assertEqual(self.rates(first, [(-4500,), (-5100, odd), (-3900, odd)])[0], 0.01)  # before it, and after it
        self.assertEqual(self.rates(both, [*[(-4500,)] * 10, (-4400, "gpt-6"), *[(-2500,)] * 10]), [0.15, None])

    def test_the_two_groups_have_a_quota_each(self):
        readings, third = [(-3000, 10), (-2000, 20)], [(-3000, 30), (-2000, 40)]
        self.assertEqual(self.rates(readings, [*[(-2500,)] * 10, *[(-2500, THIRD)] * 20], third=third), [0.15, 0.4])
        self.assertEqual(self.rates(readings, [*[(-2500, THIRD)] * 20], third=third), [0, 0.4])
        self.assertEqual(self.rates(readings, [(-2500, "gpt-6"), *[(-2500,)] * 10], third=third), [0.15, None])

    def test_the_last_14_days_only(self):
        now = at("2027-02-01T12:00:00Z")
        old = [(-15 * DAY, 0), (-14 * DAY - 60, 50)]
        self.assertEqual(self.rate([*old, (-3000, 60), (-2000, 70)], -14 * DAY - 90, -10 * DAY, -2500, now=now), 0.01)

    def test_a_reading_below_0_is_0_and_one_that_does_not_say_it_is_none(self):
        self.assertEqual(self.rate([(-3000, -0.4), (-2000, 5)], *[-2500] * 10), 0.3)
        self.assertIsNone(self.rate([(-3000, -0.4), (-2000, 4.8)], *[-2500] * 10))
        for odd in ("{", "{}", '{"groups": []}', '{"groups": [{"id": "gemini", "seven_day": null}]}',
                    *('{"groups": [{"id": "gemini", "seven_day": {"utilization": %s, "resets_at": null}}]}' % x
                      for x in ("null", '"9"', "NaN", "true"))):
            with self.subTest(odd):
                self.assertEqual(self.rate([(-3000, 10), (-2500, odd), (-2000, 20)], *[-2700] * 10), 0.15)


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
            mine = {column for table, column in seen if table == "sessions"}
            seen.clear()
            mac.report(antigravity=[])
        self.assertEqual(mine, {"account", "session", "custom_title", "agent_name", "ai_title"})
        # Without an account of Antigravity nor that one, in which Claude Code has what a session was about.
        self.assertEqual({column for table, column in seen if table == "sessions"}, {"account", "session", "custom_title", "agent_name"})
        self.assertEqual({column for table, column in seen if table == "accounts"}, {"live_at"})
        self.assertNotIn(("messages", "cwd"), seen)

    def test_what_a_session_of_claude_code_was_about_is_never_read(self):
        """The table is one that notes down every row of which that column is asked for."""
        mac, asked = self.mac(), []
        mac.ask("a walk", NOON - 60)
        mac.ask(f"{TASK} 审查", NOON - 60, account=GOOGLE)
        mac.db.executescript("ALTER TABLE sessions RENAME TO kept; CREATE VIEW sessions AS SELECT account, session, custom_title, "
                             "agent_name, noted(account, ai_title) AS ai_title, noted(account, first_prompt) AS first_prompt FROM kept;")

        class Noted(sqlite3.Connection):
            def __init__(self, *args, **kw):
                super().__init__(*args, **kw)
                self.create_function("noted", 2, lambda account, text: (asked.append(account), text)[1])

        connect = sqlite3.connect
        with mock.patch.object(T.sources.sqlite3, "connect", lambda *args, **kw: connect(*args, **kw, factory=Noted)):
            report = mac.report()
        self.assertEqual((asked, len(report["antigravity"]["sessions"]), report["others"]["sessions"]), ([GOOGLE], 1, 1))
        self.assertNotIn("ai_title", T.TITLES)

    def test_a_summary_that_looks_like_a_title_is_none(self):
        """Also one that says exactly what a title would."""
        for summary in (TASK, LEAD, f"{TASK} 审查"):
            with self.subTest(summary):
                mac = self.mac()
                mac.ask(mac.title(None), NOON - 60)
                mac.db.execute("UPDATE sessions SET ai_title = ?", (summary,))
                mac.db.commit()
                report = mac.report()
                self.assertEqual((report["sessions"], report["others"], report["tasks"]), ([], {"sessions": 1, "cost": 20}, []))


class Program(Case):
    """The command, by itself."""

    def run_it(self, mac, *args, status=200, said=b"", token=lambda: TOKEN, write={}):
        """(its exit, what it prints, its log, what it sent). `status`: what the server answers, an exception is raised; or, by the
        version of the report, a dict of them. `said`: what it says to it."""
        sent = []

        def put(url, secret, body):
            sent.append((url, secret, body))
            answer = status[json.loads(gzip.decompress(body))["v"]] if isinstance(status, dict) else status
            if isinstance(answer, Exception):
                raise answer
            return answer, said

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
        for args, version in (((), 2), (("--expect", "2"), 2), (("--expect", "1"), 1)):  # 1: a collector from before it had two
            code, out, log, sent = self.run_it(mac, *args)
            self.assertEqual((code, out, log, len(sent)), (0, "", [], 1))
            url, secret, body = sent[0]
            self.assertEqual((url, secret), ("http://127.0.0.1:9/api/usage/report", TOKEN))
            self.assertEqual(U.parse(gzip.decompress(body)), mac.report(version=version))

    OLDER = "the server does not know version 2 of the report: version 1 is sent"
    OTHER = "the server refuses what is in version 2 of the report: version 1 is sent"
    NOT_IT = b'{"error": "report.v is not one of 1"}'  # as a server says it that has the first version alone

    def test_an_older_server_gets_the_older_version_in_the_same_round(self):
        """And the next round tries the newer one again: nothing is remembered."""
        mac = self.one()
        mac.ask(f"{TASK} 审查", NOON - 60, account=GOOGLE)
        for args in ((), ("--expect", "2"), ()):
            code, out, log, sent = self.run_it(mac, *args, status={2: 400, 1: 200}, said=self.NOT_IT)
            self.assertEqual((code, out, log), (0, "", [self.OLDER]))
            self.assertEqual([U.parse(gzip.decompress(body)) for _, _, body in sent], [mac.report(), mac.report(version=1)])

    def test_a_refusal_for_another_reason_is_told_of_though_the_older_version_is_taken(self):
        """The figures go on, and the collector says that something is wrong. What the server said is not repeated."""
        mac = self.one()
        for said in (f'{{"error": "report.antigravity.models[0].model is not {MARKS["title"]}, nor report.v is not one of 1"}}'.encode(),
                     b'{"error": "report.vx is wrong"}', b'{"error": "report"}', b"", self.NOT_IT[:-2], b"<html>report.v is not one of 1",
                     b"[]", b"null", b'"report.v is"', b'{"error": null}', b'{"error": {"report.v ": 1}}', b"\xff", b"[" * T.ANSWER):
            with self.subTest(said[:60]):
                code, out, log, sent = self.run_it(mac, status={2: 400, 1: 200}, said=said)
                self.assertEqual((code, out, log), (C.REFUSED, "", [self.OTHER, f"{C.TALLIED[C.REFUSED]}: 400"]))
                self.assertEqual([U.parse(gzip.decompress(body))["v"] for _, _, body in sent], [2, 1])

    def test_no_more_is_read_of_a_refusal_than_the_beginning_and_none_is_no_failure(self):
        asked, url = [], "http://127.0.0.1:9/x"

        class Answer(io.BytesIO):
            def read(self, size=-1):
                asked.append(size)
                if isinstance(self.says, Exception):
                    raise self.says
                return self.says[:size]

        for says, found in ((self.NOT_IT, self.NOT_IT), (b"x" * 10**6, b"x" * T.ANSWER), (ConnectionResetError(), b""), (TimeoutError(), b""),
                            (http.client.IncompleteRead(b"x"), b"")):
            answer = Answer()
            answer.says = says
            with self.subTest(repr(says)[:40]), mock.patch.object(
                    urllib.request, "urlopen", side_effect=urllib.error.HTTPError(url, 400, "Bad Request", {}, answer)):
                self.assertEqual(T.put(url, TOKEN, b"x"), (400, found))
                self.assertTrue(answer.closed)
                left = signal.setitimer(signal.ITIMER_REAL, 0)  # else it would end this program while the older version is on its way
                self.assertEqual(left, (0, 0))
        self.assertEqual(set(asked), {T.ANSWER})

    def test_what_is_said_to_a_refusal_has_no_time_of_its_own(self):
        """It is given up at the end of the time that the sending has, also when a little of it comes again and again."""
        with socket.create_server(("127.0.0.1", 0)) as server:
            def answer():
                with server.accept()[0] as peer, contextlib.suppress(OSError):
                    peer.recv(65536)
                    peer.sendall(b"HTTP/1.1 400 Bad Request\r\nContent-Length: 4000\r\n\r\n")
                    for _ in range(100):  # for ten seconds
                        peer.sendall(b"x")
                        time.sleep(0.1)

            thread = threading.Thread(target=answer)
            thread.start()
            self.addCleanup(thread.join)
            before, began = signal.getsignal(signal.SIGALRM), time.monotonic()
            with mock.patch.object(T, "UPLOAD", 1):
                self.assertEqual(T.put(f"http://127.0.0.1:{server.getsockname()[1]}/x", TOKEN, b"x"), (400, b""))
            self.assertLess(time.monotonic() - began, 3)
        self.assertEqual((signal.getsignal(signal.SIGALRM), signal.getitimer(signal.ITIMER_REAL)), (before, (0, 0)))

    def test_the_older_version_does_not_get_through_either(self):
        mac = self.one()
        for answer, code in ((400, C.REFUSED), (404, C.NO_ROUTE), (500, C.OTHER_STATUS), (ConnectionResetError(MARKS["title"]), C.NO_WAY)):
            for said, line in ((self.NOT_IT, self.OLDER), (b"", self.OTHER)):
                with self.subTest(code=code, said=said):
                    found, _, log, sent = self.run_it(mac, status={2: 400, 1: answer}, said=said)
                    self.assertEqual((found, len(log), log[0], len(sent)), (code, 2, line, 2))
                    self.assertTrue(log[1].startswith(C.TALLIED[code]))
        # Only where the server refuses what it got is another one written; and never the newer one after the older.
        for args, answer in (((), 404), ((), 500), ((), 409), ((), 413), (("--expect", "1"), 400)):
            with self.subTest(args=args, answer=answer):
                self.assertEqual(len(self.run_it(mac, *args, status=answer)[3]), 1)

    def test_it_prints_it_and_sends_nothing(self):
        mac = self.one()
        for args in (("--print",), ("--print", "--until", str(NOON * 1000))):
            code, out, log, sent = self.run_it(mac, *args, token=mock.Mock(side_effect=AssertionError))
            self.assertEqual((code, log, sent), (0, [], []))
            self.assertEqual(U.parse(out.encode())["sessions"], mac.report()["sessions"])
        for version in (1, 2):
            out = self.run_it(mac, "--print", "--expect", str(version))[1]
            self.assertEqual(U.parse(out.encode()), mac.report(version=version))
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
            (C.REFUSED, "400", {"args": ("--expect", "1"), "status": 400}), (C.NO_ROUTE, "404", {"status": 404}),
            *((C.OTHER_STATUS, str(status), {"status": status}) for status in (401, 409, 413, 500, 302)))
        for code, said, how in cases:
            with self.subTest(said):
                found, out, log, _ = self.run_it(mac, *how.pop("args", ()), **how)
                self.assertEqual((found, out, len(log)), (code, "", 1))
                self.assertTrue(log[0].startswith(C.TALLIED[code]))
                self.assertIn(said, log[0])
                for word in MARKS.values():
                    self.assertNotIn(word, log[0])
        self.assertEqual(len({code for code, *_ in cases}), 7)

    def test_a_report_that_breaks_the_rules_is_not_sent(self):
        mac = self.one()
        for version in (1, 2):
            with mock.patch.object(T, "report", lambda *args: {"v": version, MARKS["title"]: MARKS["prompt"]}):
                code, _, log, sent = self.run_it(mac, "--expect", str(version))
            self.assertEqual((code, log, sent), (C.NO_FORM, ["what it made is no report, and is not sent: report lacks at"], []))

    def test_a_version_that_is_not_known_here_is_not_sent(self):
        mac = self.one()
        for version in ("3", "0"):
            with mock.patch.object(T, "report", side_effect=AssertionError):
                code, _, log, sent = self.run_it(mac, "--expect", version)
            self.assertEqual((code, log, sent), (C.RESTART, [C.TALLIED[C.RESTART]], []))

    def test_a_bug_is_told_of_without_what_was_read(self):
        mac = self.one()
        mac.ask(f"{TASK} 审查", NOON - 60, account=GOOGLE)
        for raised in (KeyError(MARKS["title"]), ValueError(MARKS["prompt"]), UnicodeDecodeError("utf-8", MARKS["address"].encode(), 0, 1, "x")):
            for name in ("whose", "whose_antigravity"):
                with self.subTest(raised=type(raised), name=name), mock.patch.object(T, name, side_effect=raised):
                    code, out, log, sent = self.run_it(mac)
                    self.assertEqual((code, out, sent), (C.BROKEN, "", []))
                    self.assertRegex(log[0], rf"^failed: {type(raised).__name__} at [a-z]+\.py:[0-9]+$")
                    self.assertEqual(len(log), 1)

    def test_a_title_that_is_no_text_is_not_said_either(self):
        """SQLite's own words for one that is not UTF-8 have it in them."""
        mac = self.one()
        mac.db.execute("INSERT INTO sessions VALUES (?, ?, NULL, NULL, CAST(? AS TEXT), NULL)",
                       (GOOGLE, IDENT.format(9), MARKS["its title"].encode() + b"\xff"))
        mac.db.commit()
        for args in ((), ("--print",)):
            code, out, log, sent = self.run_it(mac, *args)
            self.assertEqual((code, out, sent, len(log)), (C.NO_USAGE, "", [], 1))
            self.assertNotIn(MARKS["its title"], log[0])


class Kept(Case, Taken):
    """What must not leave the Mac: in the database, the config, the ledger and the history there is a word for each such
    thing, and none of them is in what the server gets, says, writes down or logs."""

    TITLES = (f"{TASK} 证明 {MARKS['title']} {MARKS['address']}", f"{TASK} 证明 \x1b[31m{MARKS['title']}\u200b/Users/tester\u202e",
              f"{MARKS['title']} {MARKS['address']}", f"Koine 4.7 {MARKS['title']}")
    THERE = (f"{TASK} 审查 {MARKS['its title']} {MARKS['address']}", f"{TASK} \x1b[31m{MARKS['its title']}\u200b/Users/tester\u202e",
             f"{MARKS['its title']} {MARKS['address']}", f"kalyx {MARKS['its title']}")

    def words(self, mac):
        return (*MARKS.values(), "someone", "example", "tester", "/Users", ".claude", OTHER, TOKEN, "0a1b2c", "a walk", "目标",
                "证明", "审查", str(mac.base), "alpha", "north", "msg_", "t@", "antigravity/", GOOGLE, SECOND_GOOGLE, "other.one")

    def test_a_whole_round(self):
        mac = self.with_history(now=NOON)
        mac.given["accounts"][0]["short"] = "alpha"
        for n, title in enumerate(self.TITLES):
            mac.ask(title, NOON - 60 * n - 60)
        mac.ask(3, NOON - 60)
        mac.ask(LEAD, NOON - 60, model=OTHER.strip("."), account=OTHER)
        for account in (GOOGLE, SECOND_GOOGLE):  # the second one is not in the config
            for n, title in enumerate(self.THERE):
                mac.ask(title, NOON - 60 * n - 60, account=account, model=(NEON, f"gemini-4-{MARKS['address']}")[n % 2])
        wrong = mac.title(f"kalyx {MARKS['its title']} b", GOOGLE)  # and of this one the table says another project
        mac.ask(wrong, NOON - 30, five=1, account=GOOGLE)
        listed = [{"id": IDENT.format(3)[:8], "project": "kamp"}, {"id": IDENT.format(wrong), "project": "kosmo"}]
        out, err, sent = io.StringIO(), io.StringIO(), []

        def put(url, token, body):
            sent.append(body)
            return T.put(url, token, body)

        config = mac.write(server=f"http://127.0.0.1:{self.s.upload.server_port}", sessions=listed)
        answers = []
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            for args in (["--print"], ["--print", "--expect", "1"], ["--expect", "1"], []):
                self.assertEqual(T.main(["--config", config, *args], mac.repo, put, lambda: TOKEN, mac.now), 0)
            # And what the server does not take: the answer is read by nobody, but it is an answer.
            for part, change in (("sessions", {"task": self.TITLES[0]}), ("its sessions", {"task": self.THERE[0]}),
                                 ("its sessions", {self.THERE[0]: 1}), ("its accounts", {"name": GOOGLE}),
                                 ("its models", {"model": f"gemini-4-{MARKS['address']}"})):
                broken = json.loads(gzip.decompress(sent[-1]))
                its, _, name = part.rpartition(" ")
                (broken["antigravity"] if its else broken)[name][0].update(change)
                status, answer = self.send(broken)
                self.assertEqual(status, 400)
                answers.append(answer)
        self.assertEqual(len(sent), 2)
        self.assertIn("1 sessions are in the table", err.getvalue())
        self.assertIn("1 requests have cache writes", err.getvalue())
        report = self.page()[2]
        there = report["antigravity"]
        self.assertEqual([(one["task"], one["work"]) for one in there["sessions"]],
                         [(None, "review"), (KEY, "other"), (KEY, "review"), (None, "review")])
        self.assertEqual((there["others"]["sessions"], [one["model"] for one in there["models"]]), (5, ["other", NEON]))
        self.assertEqual([one["work"] for one in report["sessions"]], ["proof", "proof", "main", "main"])
        self.assertEqual((report["others"]["sessions"], [one["model"] for one in report["models"]]), (2, [OPUS, "other"]))
        volume = b"".join(f.read_bytes() for f in self.volume.rglob("*") if f.is_file()).decode()
        self.assertIn(KEY, volume)
        for where, text in (*((f"sent {n}", gzip.decompress(body).decode()) for n, body in enumerate(sent)),
                            ("answers", json.dumps(answers, ensure_ascii=False)), ("volume", volume),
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
        for package in ("atlas_antigravity", "atlas_pusher", "atlas_server", "atlas_sessions"):
            shutil.copytree(DEPLOY / package, self.deploy / package, ignore=shutil.ignore_patterns("__pycache__"))
        self.mac.export(now - 60, opened(now - 900))
        self.mac.ask(TASK, now - 600)
        for directory in (HOME, OTHER):
            (self.mac.home / directory).mkdir(parents=True)
        for name, says in (("claude", "[]"), ("heavy.sh", json.dumps({**HEAVY, "memory": {"pressure": "1"}}))):
            (self.mac.home / name).write_text(f"#!/bin/sh\necho '{says}'\n")
            (self.mac.home / name).chmod(0o755)
        (self.mac.home / "token").write_text(TOKEN)
        self.addCleanup(SaidApp(self.mac.home / ".gemini" / "antigravity").close)

    def start(self, path="", module="atlas_sessions", **more):
        config = self.mac.write(server=f"http://127.0.0.1:{self.s.upload.server_port}", heavy=str(self.mac.home / "heavy.sh"), **more)
        env = {"PATH": f"{path}{os.environ['PATH']}", "HOME": str(self.mac.home), "PYTHONDONTWRITEBYTECODE": "1",
               "ATLAS_TOKEN_FILE": str(self.mac.home / "token")}
        p = subprocess.Popen([sys.executable, "-m", module, "--config", config], cwd=self.deploy, env=env,
                             stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.addCleanup(lambda: (p.kill(), p.communicate()))
        late = threading.Timer(60, p.kill)  # so that a line which does not come is a failure, and no wait without an end
        late.start()
        self.addCleanup(late.cancel)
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
        said = [p.stderr.readline().partition(" ")[2] for _ in range(2)]
        self.assertEqual(sorted(said), ["the sessions of Antigravity: the rule that reads a title cannot be loaded\n",
                                        "the tally: it broke off\n"])
        self.assertEqual(self.stop(p), ["stopped by SIGTERM"])

    def begun_with(self, version):
        """A collector that knows that version of the report. The checkout moves on while it goes on with what it has read."""
        go, rules = self.mac.base / "go", self.deploy / "atlas_server" / "usage.py"
        (self.mac.home / "claude").write_text(f"#!/bin/sh\nwhile [ ! -e '{go}' ]; do sleep 0.05; done\necho '[]'\n")
        now = rules.read_text()
        self.assertIn("\nVERSION = 2\n", now)
        rules.write_text(now.replace("\nVERSION = 2\n", f"\nVERSION = {version}\n"))
        p = self.start()
        self.assertTrue(p.stderr.readline().endswith(" started: 2 accounts\n"))
        rules.write_text(now)
        go.write_text("")
        return p

    def test_an_older_collector_that_begins_a_newer_tally(self):
        """It asks for the version that it knows, and gets it sent."""
        p = self.begun_with(1)
        self.until(lambda: self.usage.held)
        self.assertEqual((self.page()[2]["v"], [one["task"] for one in self.page()[2]["sessions"]]), (1, [KEY]))
        self.assertEqual((self.stop(p), self.s.logs), (["stopped by SIGTERM"], []))

    def test_a_collector_that_knows_another_version_than_the_code(self):
        p = self.begun_with(7)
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


class ImageBefore(Installed):
    """The checkout is ahead of the image, as it always is for a while."""

    def test_it_gets_the_version_that_it_knows(self):
        """A server that has only the first version: the tally of the new collector is refused, sends that one, and nothing is amiss."""
        with mock.patch.multiple(U, VERSIONS=(1,), VERSION=1), mock.patch.dict(U.PARTS[1]["report"], v=U._one_of((1,))):
            p = self.start(module="atlas_sessions.tally")
            out, err = p.communicate()
        self.assertEqual((p.returncode, out, err.partition(" ")[2]), (0, "", f"{Program.OLDER}\n"))
        self.assertEqual((self.page()[2]["v"], self.s.logs), (1, ["usage refused 400 report.v is not one of 1"]))

    def test_it_refuses_something_else_and_the_log_says_so(self):
        """One that has the second version too, and not yet a word of a model's name. The figures of Claude Code go on."""
        self.mac.ask("a walk", self.mac.now() - 300, account=GOOGLE)
        with mock.patch.dict(U.PARTS[2]["antigravity.model"], model=U._model(U.MODEL)):
            p = self.start()
            self.assertTrue(p.stderr.readline().endswith(" started: 2 accounts\n"))
            self.assertTrue(p.stderr.readline().endswith(" the tally: the server answers 400\n"))
            self.assertEqual(self.stop(p), ["stopped by SIGTERM"])
        self.assertEqual((self.page()[2]["v"], [one["task"] for one in self.page()[2]["sessions"]]), (1, [KEY]))
        self.assertEqual(self.s.logs, ["usage refused 400 report.antigravity.models[0].model is not a model's name or other"])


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

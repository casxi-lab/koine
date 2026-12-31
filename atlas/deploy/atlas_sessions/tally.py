"""Works out what each session of a task or of a project's lead has used, Antigravity's among them, and reports it to the server
(koine/0.4/A03/T03, T04):

    python3 -m atlas_sessions.tally --config <file>                       # once: work it out, send it, end
    python3 -m atlas_sessions.tally --config <file> --print [--until MS]  # print it and send nothing

The collector begins one every quarter of an hour at a low priority and does not wait for it (collector.py, Tally). It ends
with one of the exits there, which say all that the collector is told.

Each report is whole: all requests since `from` in claude-usage's database, one after the other by their times. Only those that
have changed since the last tally are read there, the others in a copy of them (kept.py); the sums are made anew each time, and only
these are in memory for all of them. Which batch and phase a request was in is worked out here, from the branch `ledger` of the
checkout that this file is in, for the page has only the last events of the ledger.

What it reads of the database's table of sessions are the two columns a title of Claude Code is in, and of the rows of Antigravity
alone the one that has theirs. In a row of Claude Code that column is a summary of the conversation, so another query asks for
it, which finds no such row. The first words of each conversation, directories and addresses are never read. A title says which
task or project a session is of, and stays in memory: neither it nor a session's id is in the report, in what is printed or in
an error.

It writes both versions of the report. A server that refuses version 2 gets version 1 at once, and an older collector asks for
that one itself. So it does not matter in which order the three are changed. Only when the server did not refuse the number of the
version, but something in the report, is the exit REFUSED all the same. Neither has the reviews of Claude Code yet: here the titles of
these say nothing, as before (`report`).
"""

import argparse
import bisect
import contextlib
import gzip
import http.client
import json
import os
import re
import signal
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import NamedTuple
from zoneinfo import ZoneInfo

from atlas_pusher.pusher import GIT_ENV, PushError, read_token
from atlas_server import usage
from atlas_server.bundle import Refused
from atlas_server.sessions import GROUPS, PROJECTS

from . import collector, kept, sources
from .collector import (NO_CONFIG, NO_FORM, NO_ROUTE, NO_TOKEN, NO_USAGE, NO_WAY, OTHER_STATUS, REFUSED, RESTART, SENT,
                        TALLIED, ConfigError, failed, hider, load_config, log_line)

REPO = Path(__file__).resolve().parents[3]  # the checkout of koine
ZONE = ZoneInfo("America/Los_Angeles")  # by which the site has its days
START = date(2026, 12, 23)  # from that day on a task has sessions of its own
DAYS = {1: 60, 2: 61}  # by version of the report
RISING = 14 * 24 * sources.HOUR  # how far back it is looked at how much of a week's quota the usage has taken
LEAST = 5  # percentage points it must have risen by for a rate
FALL = 2  # percentage points: an account of Antigravity's of which so much less is used has been given it anew
PAUSE = 600_000  # of the time between two requests no more than this counts as work
NICE = 10  # on top of the collector's own

FETCH = 20  # seconds
FETCH_END = 3  # seconds it has to end when it is asked to, fewer than this program has (collector.py, TALLY_END)
GIT = 60  # seconds for any other command of git
LEDGER, MAIN = "refs/remotes/origin/ledger", "refs/remotes/origin/main"
# What a checkout without these branches, or a file in them of another shape, raises.
UNREAD = (*sources.ODD, subprocess.SubprocessError)

UPLOAD = 60  # seconds, for up to 2 MiB
ANSWER = 4096  # bytes of what the server says to a refusal; more is not read

# Anthropic's prices of 2026-12-28 (of claude-opus-5-5, 2026-12-29) and Google's of 2026-12-29, by the page that each has of the
# prices of its API, in dollars per million tokens: input, output, cache read, and cache write for 5 minutes and for an hour. A
# model that is here is counted by them whatever the database says: claude-usage takes the price of the longest name it knows
# that a model's name begins with, which for claude-opus-5-6 may be claude-opus-5.
OFFICIAL = {
    ("claude-fable-5-2", "standard"): (8, 40, 0.20, 10, 16),
    ("claude-mythos-5-2", "standard"): (8, 40, 0.20, 10, 16),
    ("claude-opus-5-6", "standard"): (4, 20, 0.20, 5, 8),
    ("claude-opus-5-5", "standard"): (4, 20, 0.20, 5, 8),
    ("claude-sonnet-5-6", "standard"): (2, 10, 0.10, 2.5, 4),
    ("claude-sonnet-5-5", "standard"): (2, 10, 0.10, 2.5, 4),
    ("claude-haiku-4-5", "standard"): (1, 5, 0.10, 1.25, 2),
    # The fast mode costs twice as much; the others do not have it.
    ("claude-fable-5-2", "fast"): (16, 80, 0.40, 20, 32),
    ("claude-mythos-5-2", "fast"): (16, 80, 0.40, 20, 32),
    ("claude-opus-5-6", "fast"): (8, 40, 0.40, 10, 16),
    ("claude-opus-5-5", "fast"): (8, 40, 0.40, 10, 16),
    # Of Google's a cache write costs nothing until 2027-01-12. The database does not tell of any.
    ("gemini-4-neon", "standard"): (3, 15, 0.15, 0, 0),
    ("gemini-4-neon-control", "standard"): (3, 15, 0.15, 0, 0),  # which is not on that page: as gemini-4-neon
    ("gemini-4-carbon", "standard"): (4, 20, 0.20, 0, 0),
    ("gemini-4-hydrogen", "standard"): (1.5, 7.5, 0.075, 0, 0),
}
DATED = re.compile(r"-[0-9]{8}$")
EFFORT = re.compile(rf"-(?:{'|'.join(usage.EFFORTS)})$")
# Costs are summed as whole numbers of 10^-12 dollars, a token by a price in 10^-6 of a dollar per million: so what is cut in
# different ways has the same sum, but for the rounding at the end, to 10^-4 dollars.
FINE = 10**6
UNIT = 10**8

_NAMES = "|".join(project.capitalize() for project in PROJECTS)
_STAGE = usage.STAGE.pattern
TASK_TITLE = re.compile(rf"({_NAMES}) ({_STAGE}) ([A-Z][0-9]{{2}}/T[0-9]{{2}})( (?:证明|审查).*)?")
LEAD_TITLE = re.compile(rf"({_NAMES})(?: ({_STAGE}))?( 证明| 目标全集研究|(?<=[0-9]) 审查.*)?")
KINDS = {" 证明": "proof", " 目标全集研究": "research", " 审查": "review"}  # of work, by how what follows begins
# Antigravity's: `Kalyx 4.7 B02/T03 审查 …`, or without the task; the project is in any case, and `/` or `-` may stand for a space.
_ANY = "|".join(PROJECTS)
_ITS_STAGE = rf"[ /-]({_STAGE})(?![0-9]|\.[0-9])"
OPENING = re.compile(rf"(?ai:({_ANY})){_ITS_STAGE}(?:[ /-]([A-Z][0-9]{{2}})[ /-](T[0-9]{{2}})(?![0-9A-Za-z]))?")
REVIEW = re.compile("[ /-]?审查")
# A project's name anywhere, but in `koine#2150`: the records of all projects are pull requests there.
NAMED = re.compile(rf"(?<![A-Za-z])((?ai:{_ANY.replace('koine', 'koine(?!#[0-9])')}))(?![A-Za-z])(?:{_ITS_STAGE})?")
RECORD = re.compile(rf"^task: *[\"'`]?({usage.TASK.pattern})", re.M)
KIND = re.compile(r"^kind: *(?:start|single)\b", re.M)

TITLES = "SELECT account, session, custom_title, agent_name FROM sessions"
ITS_TITLES = "SELECT account, session, ai_title FROM sessions WHERE account LIKE 'antigravity/%'"
ANTIGRAVITY = "antigravity/"  # as an account of it begins


# whose a session is

class Whose(NamedTuple):
    project: str
    task: str | None
    work: str
    stage: str | None
    listed: bool


def whose(ident, title, listed):
    """Whose the session is, by the config's table `listed` and by its title; None when neither says it. The table comes
    first, but what it cannot say, the kind of work and the stage, is the title's."""
    project = task = stage = rest = None
    if m := TASK_TITLE.fullmatch(title):
        project, stage, rest = m[1].lower(), m[2], m[4]
        task = f"{project}/{stage}/{m[3]}"
    elif m := LEAD_TITLE.fullmatch(title):
        project, stage, rest = m[1].lower(), m[2], m[3]
    work = next((kind for word, kind in KINDS.items() if rest and rest.startswith(word)), "main")
    said, titled = project is not None, task
    for beginning, of in listed.items():
        if ident.startswith(beginning):
            project, task = of
    if project is None:
        return None
    return Whose(project, task, work, None if task and titled else stage, not said)  # the task's own number has its stage


def whose_antigravity(ident, title, listed):
    """(the same of a session of Antigravity; whether the table is wrong about it, for it says another project than the one that
    the title names). What the table has are reviews, all of a time in which no title said so. Else it is what the title begins
    with, or a review of the one project that it names."""
    names = {}  # the projects in the title -> the stage right after the name
    for name, stage in NAMED.findall(title):
        names[name.lower()] = names.get(name.lower()) or stage or None
    given = next((of for beginning, of in listed.items() if ident.startswith(beginning)), None)
    wrong = given is not None and len(names) == 1 and given[0] not in names
    if given is not None and not wrong:
        project, task = given
        return Whose(project, task, "review", None if task else names.get(project), True), False
    if m := OPENING.match(title):
        project, stage, rest = m[1].lower(), m[2], title[m.end():]
        work = "main" if not rest else "review" if REVIEW.match(rest) else "other"
        if m[3] is not None:
            return Whose(project, f"{project}/{stage}/{m[3]}/{m[4]}", work, None, False), wrong
        if work != "other":
            return Whose(project, None, work, stage, False), wrong
    if len(names) == 1:
        (project, stage), = names.items()
        return Whose(project, None, "review", stage, False), wrong
    return None, wrong


# the checkout

class Checkout:
    """What is read of koine's own history, in the clone `repo`. But for `fetch` it changes nothing there."""

    def __init__(self, repo):
        self.args = ["git", "-c", "core.quotePath=false", "-C", str(repo)]
        # A connection that has come to a standstill is given up by git itself, in less than FETCH.
        self.env = {**os.environ, **GIT_ENV, "GIT_OPTIONAL_LOCKS": "0",
                    "GIT_HTTP_LOW_SPEED_LIMIT": "1000", "GIT_HTTP_LOW_SPEED_TIME": "15"}

    def git(self, *args):
        return subprocess.run([*self.args, *args], env=self.env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                              stderr=subprocess.DEVNULL, timeout=GIT, check=True).stdout.decode()

    def fetch(self):
        """Bring the branch `ledger` up to date, and nothing else; whether that went well. Many use this clone at once: when
        another git is at it this one fails, and what is there already has to do. No lock is ever removed."""
        try:
            git = subprocess.Popen(
                [*self.args, "-c", "maintenance.auto=false", "-c", "gc.auto=0", "fetch", "--quiet", "--no-write-fetch-head",
                 "--no-tags", "origin", f"+refs/heads/ledger:{LEDGER}"], env=self.env,
                stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError:
            return False
        with git:
            try:
                return git.wait(FETCH) == 0
            except subprocess.TimeoutExpired:
                return False
            finally:
                if git.poll() is None:  # also when this program is asked to end
                    git.terminate()  # which lets it take back its own locks
                    try:
                        git.wait(FETCH_END)
                    except subprocess.TimeoutExpired:
                        git.kill()

    def as_of(self, ref, until):
        """The last commit of `ref`; with `until`, a time in milliseconds, the last one then."""
        then = () if until is None else (f"--before={until // 1000}",)
        return self.git("rev-list", "-1", *then, ref).strip()

    def blobs(self, names):
        """The contents of files, each `<commit>:<path>`, one after another; None for one that is not there."""
        with subprocess.Popen([*self.args, "cat-file", "--batch"], env=self.env, stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as git:
            for name in names:
                git.stdin.write(name.encode() + b"\n")
                git.stdin.flush()
                head = git.stdout.readline().split()
                if not head:
                    raise OSError("git ended")
                if head[-1] == b"missing":
                    yield None
                    continue
                yield git.stdout.read(int(head[-1]))
                git.stdout.read(1)

    def ledger(self, until):
        """(when the ledger that is here was exported; of each task the times of its batches' events and which batch and phase
        began then). `until`: read the first export after that, not the last."""
        commit = self.as_of(LEDGER, None)
        if until is not None:
            commit = (self.git("rev-list", "--reverse", f"--since={until // 1000}", LEDGER).split() or [commit])[0]
        exported = json.loads(self.git("show", f"{commit}:HEAD.json"))["exported_at"]
        files = self.git("ls-tree", "--name-only", commit, "events/").split()
        found = {}
        for text in self.blobs(f"{commit}:{file}" for file in files):
            for line in text.splitlines():
                if b'"batch.open"' in line or b'"batch.phase"' in line:
                    event = json.loads(line)
                    if event["type"] in ("batch.open", "batch.phase"):
                        batch = event["payload"]["batch"]
                        phase = event["payload"]["phase"] if event["type"] == "batch.phase" else "opened"
                        # Else the ledger has another shape than this program knows, and the server would refuse the whole report.
                        if type(batch) is not int or not 1 <= batch <= usage.BATCHES or phase not in usage.PHASES:
                            raise ValueError("a batch or a phase that is not known")
                        found.setdefault(event["subject"], []).append((_ms(event["at"]), event["seq"], batch, phase))
        return sources.utc(_ms(exported) / 1000), {
            task: ([one[0] for one in sorted(events)], [one[2:] for one in sorted(events)]) for task, events in found.items()}

    def started(self, until):
        """When the start record of each task, or its single one, was written: the author's time of the commit that added the
        file, of the first one when it was taken out again in between."""
        commit = self.as_of(MAIN, until)
        added, at = {}, None
        for line in self.git("log", commit, "--full-history", "--no-renames", "--diff-filter=A", "--format=@%at", "--name-only",
                             "--", "progress/history/*-start.md", "progress/history/*-single.md").splitlines():
            if line.startswith("@"):
                at = int(line[1:])
            elif line:
                added[line] = min(at, added.get(line, at))
        found = {}
        for at, text in zip(added.values(), self.blobs(f"{commit}:{file}" for file in added)):
            head = "" if text is None else text.decode("utf-8", "replace").partition("\n---")[0]
            task = RECORD.search(head)
            if task and KIND.search(head):
                found[task[1]] = min(at, found.get(task[1], at))
        return found


def _ms(text):
    return int(datetime.fromisoformat(text.replace("Z", "+00:00")).timestamp() * 1000)


# the prices

class Prices:
    """What a request of a model costs. `library`: claude-usage's own prices, for the models that OFFICIAL does not have.
    `mask`: hides what a model's name must not say."""

    def __init__(self, library, mask):
        self.library = {}
        for model, speed, *prices in library:
            if all(type(p) in (int, float) and 0 <= p < 10**6 for p in prices):  # else it has none
                self.library.setdefault(model, {})[speed] = prices
        self.mask = mask
        self.used = {}  # the name in the report -> [by which prices, how many requests]
        self._known = {}

    def of(self, model, speed):
        """(the name in the report, the five prices)"""
        known = self._known.get((model, speed))
        if known is None:
            name, by, prices = self._find(model, speed)
            known = self._known[model, speed] = name, [round(p * FINE) for p in prices]
            self.used.setdefault(name, [by, 0])
        self.used[known[0]][1] += 1
        return known

    form = usage.MODEL

    def base(self, model):
        """The name by which it is among the official prices."""
        return DATED.sub("", model)

    def _find(self, model, speed):
        if not self.form.fullmatch(model) or self.mask(model, 80) != model:
            return usage.OTHER, "none", [0] * 5
        base = self.base(model)
        if (base, "standard") in OFFICIAL:
            return model, "official", OFFICIAL.get((base, speed)) or OFFICIAL[base, "standard"]
        library = self.library.get(model, {})
        if "standard" in library:
            return model, "library", library.get(speed) or library["standard"]
        return model, "none", [0] * 5

    def report(self):
        return [{"model": model, "price": by, "requests": count} for model, (by, count) in self.used.items()]


class ItsPrices(Prices):
    """The same in Antigravity, whose models are Google's and others', and may have in the name how hard they think. By the
    official prices alone."""

    form = usage.ANTIGRAVITY_MODEL

    def __init__(self, mask):
        super().__init__((), mask)

    def base(self, model):
        return super().base(EFFORT.sub("", model))


def _cost(fine):
    return (fine + UNIT // 2) // UNIT


# the sums

class Session:
    """What a session has used, in all by [the main session, its agents]. `kinds`: how many kinds of token are told apart."""

    def __init__(self, of, account, ts, kinds):
        self.of, self.account, self.first, self.last = of, account, ts, ts
        self.context = 0
        self.requests = [0, 0]
        self.tokens, self.cost = [[0] * kinds, [0] * kinds], [[0] * kinds, [0] * kinds]
        self.models, self.hours, self.steps = {}, {}, {}  # the last two by what a row of them begins with

    def add(self, ts, side, model, tokens, costs, hour, step):
        """A request. `tokens`, `costs`: by kind, what came out is the second. `hour`, `step`: what its row begins with, None
        without one."""
        self.last = ts
        self.requests[side] += 1
        used, paid, cost = self.tokens[side], self.cost[side], sum(costs)
        for n, count in enumerate(tokens):
            used[n] += count
            paid[n] += costs[n]
        if not side:
            self.context = max(self.context, sum(tokens) - tokens[1])
        self.models.setdefault(model, [0, 0])[side] += cost
        for rows, key in ((self.hours, hour), (self.steps, step)):
            if key is not None:
                row = rows.setdefault(key, [0] * 4)
                row[side] += cost
                row[2 + side] += tokens[1]

    def report(self, stepped):
        def cut(rows):
            return [[*key, _cost(a), _cost(b), c, d] for key, (a, b, c, d) in rows.items()]

        return {
            "account": self.account, **self.of._asdict(), "first": sources.utc(self.first // 1000),
            "last": sources.utc(self.last // 1000), "context": self.context, "requests": self.requests, "tokens": self.tokens,
            "cost": [[_cost(c) for c in kinds] for kinds in self.cost],
            "models": [[model, *map(_cost, both)] for model, both in self.models.items()],
            "hours": cut(self.hours), "steps": cut(self.steps) if stepped else None}


class Sums:
    """What was used of Claude Code, or of Antigravity: by session, `found`, and by all the others together. `whose`: the
    function that says of (account, session) whose it is, or None."""

    def __init__(self, names, whose, kinds):
        self.names, self.whose, self.kinds = names, whose, kinds
        self.found, self.strays, self.stray_cost = {}, set(), 0

    def session(self, key, ts, cost):
        """The session with which a request of that cost is counted; None: with the others."""
        one = self.found.get(key)
        if one is None:
            of = self.whose(key)
            if of is None:
                self.strays.add(key)
                self.stray_cost += cost
                return None
            one = self.found[key] = Session(of, self.names[key[0]], ts, self.kinds)
        return one

    def report(self, stepped):
        return [one.report(stepped and one.of.task is not None) for one in self.found.values()]

    def others(self):
        return {"sessions": len(self.strays), "cost": _cost(self.stray_cost)}


class Work:
    """How long was worked on something: the time between its requests, of a pause PAUSE at most."""

    def __init__(self, ts):
        self.last, self.time = ts, 0

    def add(self, ts):
        self.time += min(ts - self.last, PAUSE)
        self.last = ts

    def minutes(self):
        return round(self.time / 60_000)


class Rate:
    """How many dollars a percent of an account's week is worth: what was used while the readings of the week rose, by how much
    they did. `readings`: (when, how much is used), by time."""

    def __init__(self, readings):
        self.times = [at for at, _ in readings]
        self.counts, self.risen, self.spent = [False], 0, 0
        for (_, before), (_, used) in zip(readings, readings[1:]):
            # At the end of a week it falls. Near 100 it no longer says what is used.
            self.counts.append(before <= used < 99.5)
            if self.counts[-1]:
                self.risen += used - before

    def add(self, ts, cost):
        n = bisect.bisect_left(self.times, ts)  # the first reading that has this request in it
        if 0 < n < len(self.times) and self.counts[n]:
            self.spent += cost

    def value(self):
        return round(self.spent / (UNIT * 10**4) / self.risen, 2) if round(self.risen, 6) >= LEAST else None


class Climb:
    """The same of a group of Antigravity's models, whose readings go up and down by some tenths all the time and are taken back
    to 0 in the middle of a week too, so that each rise added up would be much too much. What counts is each climb from its
    lowest reading to its highest, and what was used between the two. It ends where the readings have fallen by FALL, where there
    was none for sources.GAP, where the week ended, and before 99.5. One in which a model without a price was used does not
    count. `readings`: (when, how much is used, when the week ends or None), by time."""

    def __init__(self, readings):
        self.climbs = []  # [when it was lowest, when highest, by how much it rose, what was used or None]
        low = high = last = None  # (when, how much), and of the last one (when, when the week ends)
        for at, used, ends in readings:
            if last and (used >= 99.5 or high[1] - used >= FALL or at - last[0] >= sources.GAP or last[1] and at >= last[1]):
                self._keep(low, high)
                last = None
            if used >= 99.5:
                continue
            if last is None or used < low[1]:  # the little that it had risen by until then is left out, with what was used for it
                low = high = at, used
            elif used > high[1]:
                high = at, used
            last = at, ends
        if last:
            self._keep(low, high)
        self.ends = [climb[1] for climb in self.climbs]

    def _keep(self, low, high):
        if high[1] > low[1]:
            self.climbs.append([low[0], high[0], high[1] - low[1], 0])

    def add(self, ts, cost):
        """`cost` None: of a model without a price."""
        n = bisect.bisect_left(self.ends, ts)  # the first one that ends with this request in it, or after it
        if n < len(self.climbs) and self.climbs[n][0] < ts and self.climbs[n][3] is not None:
            self.climbs[n][3] = None if cost is None else self.climbs[n][3] + cost

    def value(self):
        whole = [(risen, spent) for _, _, risen, spent in self.climbs if spent is not None]
        risen, spent = sum(risen for risen, _ in whole), sum(spent for _, spent in whole)
        return round(spent / (UNIT * 10**4) / risen, 2) if round(risen, 6) >= LEAST else None


def begins(now, version=usage.VERSION):
    """From when on is counted, in milliseconds: the beginning of a day in Los Angeles."""
    day = max(START, datetime.fromtimestamp(now / 1000, ZONE).date() - timedelta(DAYS[version]))
    return int(datetime(day.year, day.month, day.day, tzinfo=ZONE).timestamp() * 1000)


def _place(row):
    """By which the steps of a session of Antigravity are in order: batch, phase, group of models."""
    return row[0], (usage.BEFORE, *usage.PHASES).index(row[1]), row[2]


def _payloads(db, account, begin, end):
    return db.execute("SELECT fetched_at, payload FROM snapshots WHERE account = ? AND fetched_at >= ? AND fetched_at <= ? "
                      "ORDER BY fetched_at", (account, begin, end)).fetchall()


def readings(db, account, begin, end):
    found = []
    for at, payload in _payloads(db, account, begin, end):
        with contextlib.suppress(*sources.ODD):
            used = sources._claude(payload)[0]
            if type(used) in (int, float):
                found.append((at, used))
    return found


def climbs(db, account, begin, end):
    """The Climb of each group of models of an account of Antigravity, in the order of GROUPS."""
    stored = _payloads(db, account, begin, end)

    def found(find):
        for at, payload in stored:
            with contextlib.suppress(*sources.ODD):
                used, ends = find(payload)
                if type(used) in (int, float) and used <= 1000:  # nor is NaN
                    yield at, max(0, used), None if ends is None else sources._seconds(ends) * 1000

    return [Climb(found(sources._google(group, "seven_day"))) for group in GROUPS]


def report(config, repo=REPO, until=None, now=time.time, version=usage.VERSION, tell=lambda line: None, patience=None):
    """The report (atlas_server/usage.py, `PARTS`) of that version. With `until`, a time in milliseconds, as it was then. `tell`
    is given a line for whoever runs it by hand, with numbers alone. `patience`: as kept.Requests has it. Raises sqlite3.Error when
    the database cannot be read."""
    checkout, asked = Checkout(repo), sources.utc(now())
    fetched = until is None and checkout.fetch()
    ledger_at, events, started = None, None, {}
    with contextlib.suppress(*UNREAD):
        ledger_at, events = checkout.ledger(until)
    with contextlib.suppress(*UNREAD):
        started = checkout.started(until)
    if fetched and events is not None:
        ledger_at = asked

    def step(task, ts):
        """In which batch and phase of its task a request was; None when nothing says it."""
        if task is None or events is None:
            return None
        times, steps = events.get(task, ((), ()))
        n = bisect.bisect_right(times, ts)
        return steps[n - 1] if n else (0, usage.BEFORE)

    today = int(now() * 1000)
    end = today if until is None else until
    begin = begins(end, version)
    names = {os.path.basename(directory): name for name, directory in config.accounts.items()}  # as claude-usage has them
    its_names = {key: name for name, key in config.antigravity.items()} if version > 1 else {}  # `its`: Antigravity's
    work, output_there, written = {}, None, 0
    # Its requests are kept from two days before those that are needed today, for the versions begin on different days.
    mask, since = hider(config), begins(today) - 2 * kept.DAY
    with (sources.database(config.usage) as db,
          contextlib.closing(kept.Requests(db, config, mask, today, since, begin, end, patience)) as requests):
        rising = max(begin, end - RISING)
        prices = Prices(db.execute("SELECT model, speed, pi, po, pcr, pcw5, pcw1 FROM prices"), mask)
        its_prices = ItsPrices(mask)
        rates = {account: Rate(readings(db, account, rising, end)) for account in names}
        its_rates = {account: climbs(db, account, rising, end) for account in its_names}

        def titled(ident, title):
            # A server that does not know `review` as the work of a session of Claude Code refuses the whole report. So none is written until
            # the image that knows it runs, and a later change lets version 2 have it; till then such a title is as good as none.
            of = whose(ident, title, config.listed)
            return whose(ident, "", config.listed) if of and of.work == "review" else of

        known = {(account, ident): titled(ident, title or name or "")
                 for account, ident, title, name in db.execute(TITLES) if account in names}
        its_known = {(account, ident): whose_antigravity(ident, title or "", config.listed)
                     for account, ident, title in (db.execute(ITS_TITLES) if its_names else ()) if account in its_names}

        def of_claude(key):
            if key not in known:  # it has no title
                known[key] = whose(key[1], "", config.listed)
            return known[key]

        def of_its(key):
            if key[0] not in its_names:  # an account that the config does not name
                return None
            if key not in its_known:
                its_known[key] = whose_antigravity(key[1], "", config.listed)
            return its_known[key][0]

        claude, its = Sums(names, of_claude, 4), Sums(its_names, of_its, 3)
        first = {}  # request of each session since `begin`
        for account, ident, model, speed, side, ts, sent, output, five, hour, read in requests:
            first.setdefault((account, ident), ts)
            side, at = 1 if side else 0, (ts - begin) // sources.HOUR
            if account in names:
                model, (p_in, p_out, p_read, p_five, p_hour) = prices.of(model, speed)
                tokens = sent, output, five + hour, read
                costs = sent * p_in, output * p_out, five * p_five + hour * p_hour, read * p_read
                rates[account].add(ts, sum(costs))
                one = claude.session((account, ident), ts, sum(costs))
                if one is None:
                    continue
                one.add(ts, side, model, tokens, costs, (at,), step(one.of.task, ts))
                if one.of.work == "review":  # no session of the task's or the project's own
                    continue
            elif account.startswith(ANTIGRAVITY) and its_names:
                group = 0 if model.startswith("gemini-") else 1
                model, (p_in, p_out, p_read, *_) = its_prices.of(model, speed)
                tokens, costs = (sent, output, read), (sent * p_in, output * p_out, read * p_read)
                written += 1 if five or hour else 0
                if account in its_names:
                    its_rates[account][group].add(ts, None if its_prices.used[model][0] == "none" else sum(costs))
                one = its.session((account, ident), ts, sum(costs))
                if one is None:
                    continue
                phase = step(one.of.task, ts)
                one.add(ts, side, model, tokens, costs, (at, group), phase and (*phase, group))
                if one.of.work != "main":  # nor is this
                    continue
            else:
                if account.startswith(ANTIGRAVITY):
                    output_there = (output_there or 0) + output
                continue
            of = one.of.task or one.of.project
            if of not in work:
                work[of] = Work(ts)
            work[of].add(ts)
        # Of every session of a task's own, also those of which nothing was asked since `begin`.
        born = {}
        own = [*((key, of) for key, of in known.items() if of is not None and of.work != "review"),
               *((key, of) for key, (of, _) in its_known.items() if of is not None and of.work == "main")]
        for key, of in own:
            if of.task is not None:
                ts = requests.before(*key)
                ts = first.get(key) if ts is None else ts
                if ts is not None:
                    born[of.task] = min(ts, born.get(of.task, ts))
        up_to, = db.execute("SELECT max(ts) FROM messages WHERE ts <= ?", (end,)).fetchone()
        read_at, = db.execute("SELECT max(live_at) FROM accounts").fetchone()

    def moment(ms):
        return None if ms is None else sources.utc(ms // 1000)

    if wrong := sum(its_known[key][1] for key in (*its.found, *its.strays) if key in its_known):
        tell(f"Antigravity: {wrong} sessions are in the table with another project than their title names, and go by the title")
    if written:
        tell(f"Antigravity: {written} requests have cache writes, for which the report has no field, and are too low by them")
    every = [one.of for sums in (claude, its) for one in sums.found.values()]
    return {
        "v": version, "at": sources.utc(now()), "from": moment(begin), "upTo": moment(up_to), "readAt": moment(read_at),
        "ledgerAt": ledger_at,
        "accounts": [{"name": name, "perPercent": rates[account].value()} for account, name in names.items()],
        "sessions": claude.report(events is not None),
        "tasks": [{"task": task, "first": moment(born.get(task)),
                   "started": sources.utc(started[task]) if task in started else None,
                   "batched": None if events is None else task in events, "active": work[task].minutes() if task in work else 0}
                  for task in dict.fromkeys(of.task for of in every if of.task is not None)],
        "projects": [{"project": project,
                      "firstTask": moment(min((ts for task, ts in born.items() if task.startswith(f"{project}/")), default=None)),
                      "active": work[project].minutes() if project in work else 0}
                     for project in dict.fromkeys(of.project for of in every)],
        "others": claude.others(),
        "models": prices.report(),
        "antigravity": output_there if version == 1 else {
            "accounts": [{"name": name, "perPercent": [climb.value() for climb in its_rates[account]]}
                         for account, name in its_names.items()],
            "sessions": [{**one, "hours": sorted(one["hours"]), "steps": one["steps"] and sorted(one["steps"], key=_place)}
                         for one in its.report(events is not None)],
            "others": its.others(),
            "models": its_prices.report()} if its_names else None}


# the program

class Failed(Exception):
    """It ends with `code`. `more`: said beside it by hand, no value of what was read."""

    def __init__(self, code, more=""):
        super().__init__(TALLIED[code] + (more and f": {more}"))
        self.code = code


def put(url, token, body):
    """(the status that the server answers the gzip `body` with, the beginning of what it says to a refusal). For the rest as
    `collector.put`, which gives the status alone."""
    end = time.monotonic() + UPLOAD
    request = urllib.request.Request(url, data=body, method="PUT", headers={
        "Authorization": f"Bearer {token}", "Content-Type": "application/json", "Content-Encoding": "gzip",
        "User-Agent": "atlas-sessions"})
    try:
        with urllib.request.urlopen(request, timeout=UPLOAD) as answer:
            return answer.status, b""
    except urllib.error.HTTPError as e:
        with e:
            return e.code, beginning(e, end - time.monotonic())


def beginning(answer, seconds):
    """The first bytes of `answer`, ANSWER at most; none when they are not there in so many seconds. The timeout of the request is
    one for each piece of them, so that they alone could take longer than all the rest."""
    def late(*_):
        raise TimeoutError

    before = signal.signal(signal.SIGALRM, late)
    try:
        try:
            signal.setitimer(signal.ITIMER_REAL, max(seconds, 0.001))
            return answer.read(ANSWER)
        finally:
            signal.setitimer(signal.ITIMER_REAL, 0)
    except (OSError, http.client.HTTPException):
        return b""
    finally:
        signal.signal(signal.SIGALRM, before)


def older(answer):
    """Whether a refusal is that of a server that does not know the version of the report: it then names that field. What it says
    is not repeated anywhere."""
    try:
        return json.loads(answer)["error"].startswith("report.v ")
    except sources.ODD:
        return False


def run(args, repo, put, token, now):
    if args.expect not in (None, *usage.VERSIONS):
        raise Failed(RESTART)
    try:
        config = load_config(args.config)
    except ConfigError as e:
        raise Failed(NO_CONFIG, str(e)) from None
    if config.usage is None:
        raise Failed(NO_CONFIG, "it has no usage")

    def write(version):
        try:
            text = json.dumps(report(config, repo, args.until, now, version, log_line, None if args.show else kept.LOOK),
                              ensure_ascii=False, separators=(",", ":"))
        except sqlite3.Error as e:
            raise Failed(NO_USAGE, getattr(e, "sqlite_errorname", type(e).__name__)) from None
        try:
            usage.parse(text.encode())
        except Refused as e:
            raise Failed(NO_FORM, str(e)) from None
        return text

    def send(text):
        try:
            return put(config.server + usage.PATH, secret, gzip.compress(text.encode(), 6))
        except (OSError, ValueError, http.client.HTTPException) as e:
            raise Failed(NO_WAY, type(getattr(e, "reason", e)).__name__) from None

    version = args.expect or usage.VERSION
    text = write(version)
    if args.show:
        print(text)
        return
    try:
        secret = token()
    except (PushError, OSError, subprocess.SubprocessError):
        raise Failed(NO_TOKEN) from None
    status, answer = send(text)
    if status == 400 and version > 1:
        known = not older(answer)
        why = "refuses what is in" if known else "does not know"
        log_line(f"the server {why} version {version} of the report: version 1 is sent")
        status, _ = send(write(1))
        if status == 200 and known:  # the figures go on, but something is wrong
            status = 400
    if status != 200:
        raise Failed({400: REFUSED, 404: NO_ROUTE}.get(status, OTHER_STATUS), str(status))


def main(argv=None, repo=REPO, put=put, token=read_token, now=time.time):
    """`repo`, `put`, `token` and `now` (the time of day) are given by the tests."""
    ap = argparse.ArgumentParser(
        prog="atlas_sessions.tally",
        description="Work out what each task and project has used on this Mac, once, and report it to the atlas server "
                    "(deploy/README.md, Collector).")
    ap.add_argument("--config", required=True, help="the collector's")
    ap.add_argument("--expect", type=int, metavar="V", help="the version of the report that the collector knows: 1 is written as "
                    "that, 2 as without it, and of another nothing is sent")
    ap.add_argument("--print", action="store_true", dest="show", help="print the report and send nothing")
    ap.add_argument("--until", type=int, metavar="MS", help="with --print: as it was then, in milliseconds since 1970; "
                    "the ledger is the first export after that, and is not fetched")
    args = ap.parse_args(argv)
    if args.until is not None and not args.show:
        ap.error("--until is for --print")
    try:
        run(args, repo, put, token, now)
    except Failed as e:
        log_line(str(e))
        return e.code
    except Exception as e:
        log_line(failed(e))
        return collector.BROKEN
    return SENT


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(collector.BROKEN))  # the collector asks it to end: its git goes first
    os.nice(NICE)
    sys.exit(main())

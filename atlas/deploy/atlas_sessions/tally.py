"""Works out what each session of a task or of a project's lead has used, and reports it to the server (koine/0.4/A03/T03):

    python3 -m atlas_sessions.tally --config <file>                       # once: work it out, send it, end
    python3 -m atlas_sessions.tally --config <file> --print [--until MS]  # print it and send nothing

The collector begins one every quarter of an hour at a low priority and does not wait for it (collector.py, Tally). It ends
with one of the exits there, which say all that the collector is told.

Each report is whole: all requests since `from` in claude-usage's database, by one walk over its index of their times. The
requests themselves are not kept in memory, only the sums of each session. Which batch and phase a request was in is worked out
here, from the branch `ledger` of the checkout that this file is in, for the page has only the last events of the ledger.

What it reads of the database's table of sessions are the two columns a title is in. The database also has the first words of
each conversation, a summary of it, directories and addresses: those columns are never read. A title says which task or project a
session is of, and stays in memory: neither it nor a session's id is in the report, in what is printed or in an error.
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
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import NamedTuple
from zoneinfo import ZoneInfo

from atlas_pusher.pusher import GIT_ENV, PushError, read_token
from atlas_server import usage
from atlas_server.bundle import Refused
from atlas_server.sessions import PROJECTS

from . import collector, sources
from .collector import (NO_CONFIG, NO_FORM, NO_ROUTE, NO_TOKEN, NO_USAGE, NO_WAY, OTHER_STATUS, REFUSED, RESTART, SENT,
                        TALLIED, ConfigError, failed, hider, load_config, log_line)

REPO = Path(__file__).resolve().parents[3]  # the checkout of koine
ZONE = ZoneInfo("America/Los_Angeles")  # by which the site has its days
START = date(2026, 12, 23)  # from that day on a task has sessions of its own
DAYS = 60
RISING = 14 * 24 * sources.HOUR  # how far back it is looked at how much of a week's quota the usage has taken
LEAST = 5  # percentage points it must have risen by for a rate
PAUSE = 600_000  # of the time between two requests no more than this counts as work
NICE = 10  # on top of the collector's own

FETCH = 20  # seconds
FETCH_END = 3  # seconds it has to end when it is asked to, fewer than this program has (collector.py, TALLY_END)
GIT = 60  # seconds for any other command of git
LEDGER, MAIN = "refs/remotes/origin/ledger", "refs/remotes/origin/main"
# What a checkout without these branches, or a file in them of another shape, raises.
UNREAD = (*sources.ODD, subprocess.SubprocessError)

UPLOAD = 60  # seconds, for up to 2 MiB

# Anthropic's prices of 2026-12-28 in dollars per million tokens: input, output, cache read, and cache write for 5 minutes and
# for an hour. A model that is here is counted by them whatever the database says: claude-usage takes the price of the longest
# name it knows that a model's name begins with, which for claude-opus-5-6 may be claude-opus-5.
OFFICIAL = {
    ("claude-fable-5-2", "standard"): (8, 40, 0.20, 10, 16),
    ("claude-mythos-5-2", "standard"): (8, 40, 0.20, 10, 16),
    ("claude-opus-5-6", "standard"): (4, 20, 0.20, 5, 8),
    ("claude-sonnet-5-6", "standard"): (2, 10, 0.10, 2.5, 4),
    ("claude-sonnet-5-5", "standard"): (2, 10, 0.10, 2.5, 4),
    ("claude-haiku-4-5", "standard"): (1, 5, 0.10, 1.25, 2),
    # The fast mode, which the others do not have, costs twice as much.
    ("claude-fable-5-2", "fast"): (16, 80, 0.40, 20, 32),
    ("claude-mythos-5-2", "fast"): (16, 80, 0.40, 20, 32),
    ("claude-opus-5-6", "fast"): (8, 40, 0.40, 10, 16),
}
DATED = re.compile(r"-[0-9]{8}$")
# Costs are summed as whole numbers of 10^-12 dollars, a token by a price in 10^-6 of a dollar per million: so what is cut in
# different ways has the same sum, but for the rounding at the end, to 10^-4 dollars.
FINE = 10**6
UNIT = 10**8

_NAMES = "|".join(project.capitalize() for project in PROJECTS)
_STAGE = usage.STAGE.pattern
TASK_TITLE = re.compile(rf"({_NAMES}) ({_STAGE}) ([A-Z][0-9]{{2}}/T[0-9]{{2}})( 证明.*)?")
LEAD_TITLE = re.compile(rf"({_NAMES})(?: ({_STAGE}))?( 证明| 目标全集研究)?")
RECORD = re.compile(rf"^task: *[\"'`]?({usage.TASK.pattern})", re.M)
KIND = re.compile(r"^kind: *(?:start|single)\b", re.M)

REQUESTS = """SELECT account, session, model, speed, sidechain, ts, input, output, cw5, cw1, cr FROM messages
              WHERE ts >= ? AND ts <= ? AND dup = 0 ORDER BY ts"""
FIRST = "SELECT min(ts) FROM messages WHERE account = ? AND session = ? AND ts <= ? AND dup = 0"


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
    project = task = stage = None
    work = "main"
    if m := TASK_TITLE.fullmatch(title):
        project, stage = m[1].lower(), m[2]
        task = f"{project}/{stage}/{m[3]}"
        work = "proof" if m[4] else "main"
    elif m := LEAD_TITLE.fullmatch(title):
        project, stage = m[1].lower(), m[2]
        work = {" 证明": "proof", " 目标全集研究": "research"}.get(m[3], "main")
    said, titled = project is not None, task
    for beginning, of in listed.items():
        if ident.startswith(beginning):
            project, task = of
    if project is None:
        return None
    return Whose(project, task, work, None if task and titled else stage, not said)  # the task's own number has its stage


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

    def _find(self, model, speed):
        if not usage.MODEL.fullmatch(model) or self.mask(model, 80) != model:
            return usage.OTHER, "none", [0] * 5
        base = DATED.sub("", model)
        if (base, "standard") in OFFICIAL:
            return model, "official", OFFICIAL.get((base, speed)) or OFFICIAL[base, "standard"]
        library = self.library.get(model, {})
        if "standard" in library:
            return model, "library", library.get(speed) or library["standard"]
        return model, "none", [0] * 5


def _cost(fine):
    return (fine + UNIT // 2) // UNIT


# the sums

class Session:
    """What a session has used, in all by [the main session, its agents]."""

    def __init__(self, of, account, ts):
        self.of, self.account, self.first, self.last = of, account, ts, ts
        self.context = 0
        self.requests = [0, 0]
        self.tokens, self.cost = [[0] * 4, [0] * 4], [[0] * 4, [0] * 4]
        self.models, self.hours, self.steps = {}, {}, {}

    def report(self, stepped):
        def cut(rows):
            return [[_cost(a), _cost(b), c, d] for a, b, c, d in rows]

        return {
            "account": self.account, **self.of._asdict(), "first": sources.utc(self.first // 1000),
            "last": sources.utc(self.last // 1000), "context": self.context, "requests": self.requests, "tokens": self.tokens,
            "cost": [[_cost(c) for c in kinds] for kinds in self.cost],
            "models": [[model, *map(_cost, both)] for model, both in self.models.items()],
            "hours": [[hour, *row] for hour, row in zip(self.hours, cut(self.hours.values()))],
            "steps": [[*step, *row] for step, row in zip(self.steps, cut(self.steps.values()))] if stepped else None}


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


def begins(now):
    """From when on is counted, in milliseconds: the beginning of a day in Los Angeles."""
    day = max(START, datetime.fromtimestamp(now / 1000, ZONE).date() - timedelta(DAYS))
    return int(datetime(day.year, day.month, day.day, tzinfo=ZONE).timestamp() * 1000)


def readings(db, account, begin, end):
    found = []
    for at, payload in db.execute("SELECT fetched_at, payload FROM snapshots WHERE account = ? AND fetched_at >= ? AND "
                                  "fetched_at <= ? ORDER BY fetched_at", (account, begin, end)):
        with contextlib.suppress(*sources.ODD):
            used = sources._claude(payload)[0]
            if type(used) in (int, float):
                found.append((at, used))
    return found


def report(config, repo=REPO, until=None, now=time.time):
    """The report (atlas_server/usage.py, `PARTS`). With `until`, a time in milliseconds, as it was then. Raises
    sqlite3.Error when the database cannot be read."""
    checkout, asked = Checkout(repo), sources.utc(now())
    fetched = until is None and checkout.fetch()
    ledger_at, events, started = None, None, {}
    with contextlib.suppress(*UNREAD):
        ledger_at, events = checkout.ledger(until)
    with contextlib.suppress(*UNREAD):
        started = checkout.started(until)
    if fetched and events is not None:
        ledger_at = asked

    end = int(now() * 1000) if until is None else until
    begin = begins(end)
    names = {os.path.basename(directory): name for name, directory in config.accounts.items()}  # as claude-usage has them
    found, work, antigravity, others, others_cost = {}, {}, None, set(), 0
    with sources.database(config.usage) as db:
        db.execute("BEGIN")  # one state of it for all that is read
        prices = Prices(db.execute("SELECT model, speed, pi, po, pcr, pcw5, pcw1 FROM prices"), hider(config))
        rates = {account: Rate(readings(db, account, max(begin, end - RISING), end)) for account in names}
        known = {(account, ident): whose(ident, title or name or "", config.listed) for account, ident, title, name in
                 db.execute("SELECT account, session, custom_title, agent_name FROM sessions") if account in names}
        for account, ident, model, speed, side, ts, *tokens in db.execute(REQUESTS, (begin, end)):
            if account not in names:
                if account.startswith("antigravity/"):
                    antigravity = (antigravity or 0) + tokens[1]
                continue
            side = 1 if side else 0
            sent, output, five, hour, read = tokens
            model, (p_in, p_out, p_read, p_five, p_hour) = prices.of(model, speed)
            costs = sent * p_in, output * p_out, five * p_five + hour * p_hour, read * p_read
            cost = sum(costs)
            rates[account].add(ts, cost)
            key = account, ident
            one = found.get(key)
            if one is None:
                if key not in known:  # it has no title
                    known[key] = whose(ident, "", config.listed)
                if known[key] is None:
                    others.add(key)
                    others_cost += cost
                    continue
                one = found[key] = Session(known[key], names[account], ts)
            one.last = ts
            one.requests[side] += 1
            used, paid = one.tokens[side], one.cost[side]
            for n, count in enumerate((sent, output, five + hour, read)):
                used[n] += count
                paid[n] += costs[n]
            if not side:
                one.context = max(one.context, sent + five + hour + read)
            one.models.setdefault(model, [0, 0])[side] += cost
            task = one.of.task
            rows = [one.hours.setdefault((ts - begin) // sources.HOUR, [0] * 4)]
            if task is not None and events is not None:
                times, steps = events.get(task, ((), ()))
                n = bisect.bisect_right(times, ts)
                rows.append(one.steps.setdefault(steps[n - 1] if n else (0, usage.BEFORE), [0] * 4))
            for row in rows:
                row[side] += cost
                row[2 + side] += output
            of = task or one.of.project
            if of not in work:
                work[of] = Work(ts)
            work[of].add(ts)
        # Of every session of a task, also those of which nothing was asked since `begin`.
        born = {}
        for (account, ident), of in known.items():
            if of is not None and of.task is not None:
                ts, = db.execute(FIRST, (account, ident, end)).fetchone()
                if ts is not None:
                    born[of.task] = min(ts, born.get(of.task, ts))
        up_to, = db.execute("SELECT max(ts) FROM messages WHERE ts <= ?", (end,)).fetchone()
        read_at, = db.execute("SELECT max(live_at) FROM accounts").fetchone()

    def moment(ms):
        return None if ms is None else sources.utc(ms // 1000)

    tasks = {one.of.task: None for one in found.values() if one.of.task is not None}
    return {
        "v": usage.VERSION, "at": sources.utc(now()), "from": moment(begin), "upTo": moment(up_to), "readAt": moment(read_at),
        "ledgerAt": ledger_at,
        "accounts": [{"name": name, "perPercent": rates[account].value()} for account, name in names.items()],
        "sessions": [one.report(one.of.task is not None and events is not None) for one in found.values()],
        "tasks": [{"task": task, "first": moment(born[task]),
                   "started": sources.utc(started[task]) if task in started else None,
                   "batched": None if events is None else task in events, "active": work[task].minutes()} for task in tasks],
        "projects": [{"project": project,
                      "firstTask": moment(min((ts for task, ts in born.items() if task.startswith(f"{project}/")), default=None)),
                      "active": work[project].minutes() if project in work else 0}
                     for project in dict.fromkeys(one.of.project for one in found.values())],
        "others": {"sessions": len(others), "cost": _cost(others_cost)},
        "models": [{"model": model, "price": by, "requests": count} for model, (by, count) in prices.used.items()],
        "antigravity": antigravity}


# the program

class Failed(Exception):
    """It ends with `code`. `more`: said beside it by hand, no value of what was read."""

    def __init__(self, code, more=""):
        super().__init__(TALLIED[code] + (more and f": {more}"))
        self.code = code


def run(args, repo, put, token, now):
    if args.expect not in (None, usage.VERSION):
        raise Failed(RESTART)
    try:
        config = load_config(args.config)
    except ConfigError as e:
        raise Failed(NO_CONFIG, str(e)) from None
    if config.usage is None:
        raise Failed(NO_CONFIG, "it has no usage")
    try:
        text = json.dumps(report(config, repo, args.until, now), ensure_ascii=False, separators=(",", ":"))
    except sqlite3.Error as e:
        raise Failed(NO_USAGE, getattr(e, "sqlite_errorname", type(e).__name__)) from None
    try:
        usage.parse(text.encode())
    except Refused as e:
        raise Failed(NO_FORM, str(e)) from None
    if args.show:
        print(text)
        return
    try:
        secret = token()
    except (PushError, OSError, subprocess.SubprocessError):
        raise Failed(NO_TOKEN) from None
    try:
        status = put(config.server + usage.PATH, secret, gzip.compress(text.encode(), 6), UPLOAD, **{"Content-Encoding": "gzip"})
    except (OSError, ValueError, http.client.HTTPException) as e:
        raise Failed(NO_WAY, type(getattr(e, "reason", e)).__name__) from None
    if status != 200:
        raise Failed({400: REFUSED, 404: NO_ROUTE}.get(status, OTHER_STATUS), str(status))


def main(argv=None, repo=REPO, put=collector.put, token=read_token, now=time.time):
    """`repo`, `put`, `token` and `now` (the time of day) are given by the tests."""
    ap = argparse.ArgumentParser(
        prog="atlas_sessions.tally",
        description="Work out what each task and project has used on this Mac, once, and report it to the atlas server "
                    "(deploy/README.md, Collector).")
    ap.add_argument("--config", required=True, help="the collector's")
    ap.add_argument("--expect", type=int, metavar="V", help="send nothing unless this is the report's version")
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

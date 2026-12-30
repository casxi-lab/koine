"""Reads which sessions run under the accounts of this Mac, what each waits for, how much of the weekly usage is left,
Antigravity's too, who holds the heavy-jobs slots, which pull requests a session has opened and what the sessions of
Antigravity do (tasks.py), and reports it to the server (koine/0.4/A03/T00).

It must not slow down the sessions it tells of, on a machine that is often short of memory:

- Each second it looks at the times of the files Claude Code writes when a session's state changes, and opens none.
  Only an account where one changed is asked (`claude agents --json`), at most every GAP seconds; one without a change
  every EVERY seconds.
- One command runs at a time, and after one that took c seconds of the processor the next begins c / SHARE seconds
  after it did: so the commands stay under SHARE of one core, however long they take.
- While the memory pressure is critical, or an account's command does not answer in time, everything is asked at most
  every SLOW seconds.

What each task and project has used is worked out by another program (tally.py, koine/0.4/A03/T03), which it begins every
quarter of an hour and does not wait for.

What it says of a source that fails is that it failed: neither the last reading nor a zero stands in for it. The log
has the accounts' neutral names (`账号 1`, `Antigravity 1`) and no name of a session, path, address or short name of an
account, command line or answer.
"""

import contextlib
import fcntl
import http.client
import json
import os
import pwd
import re
import resource
import signal
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import NamedTuple
from urllib.parse import urlsplit

from atlas_pusher.pusher import _STOP, PushError, Stopped, kill_group, read_token, run_in_group, starting
from atlas_server import sessions as rules
from atlas_server import usage

from . import asked, sources
from .mask import masker, tells
from .tasks import Tasks

LOOK = 1  # seconds between two looks at the times of the files
GAP = 4
EVERY = 60
SLOW = 60
HEAVY_EVERY = 15
USAGE_EVERY = 60
SHARE = 0.10
ANSWER = 10  # seconds an account's command is given
SOON = 5  # seconds the others are given
ASLEEP = 60  # seconds between two looks that say that the Mac has slept: the longest work between two takes 30
CRITICAL = 4  # of the memory pressure's 1, 2 and 4
SYSCTL = "/usr/sbin/sysctl"
MOST = 200  # sessions in a report

AGAIN = 30  # seconds after which a report that says nothing new is sent all the same
RETRY = (5, 10, 30, 60)  # seconds after the first, the second, ... failure in a row
NO_PATH = 300  # seconds after a 404: a server without the path has it only once it is deployed anew
OLDER = 3600  # seconds for which a server that refused a report is sent the version before it
UPLOAD = 10  # seconds an upload is given

TALLY_EVERY = 900  # seconds from the beginning of a tally to that of the next
TALLY_AGAIN = 300  # seconds after one that failed
TALLY_LIMIT = 120  # seconds one is given
TALLY_END = 5  # seconds it has to end when it is asked to, before it is made to
# How a tally says what became of it: by its exit, and nothing else of it is taken. What it prints goes nowhere, for the
# words of an error may have a session's title in them.
SENT, BROKEN = 0, 1  # 1 is also Python's own, of a module that cannot be read
NO_CONFIG, NO_USAGE, NO_FORM, NO_TOKEN, NO_WAY, REFUSED, NO_ROUTE, OTHER_STATUS, RESTART = range(10, 19)
TALLIED = {
    SENT: None,
    BROKEN: "it broke off",
    NO_CONFIG: "the config cannot be used",
    NO_USAGE: "the database of the usage cannot be read",
    NO_FORM: "what it made is no report, and is not sent",
    NO_TOKEN: "there is no upload token",
    NO_WAY: "it does not get through",
    REFUSED: "the server answers 400",
    NO_ROUTE: "the server answers 404",
    OTHER_STATUS: "the server answers neither 200, 400 nor 404",
    RESTART: "its report has another version than this program knows, which is to be started anew",
}
IDENT = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f-]{0,27})?")  # a session's id, or the beginning of one


class ConfigError(Exception):
    pass


class Config(NamedTuple):
    server: str
    state: Path
    claude: str
    accounts: dict  # neutral name -> directory
    heavy: str | None
    usage: str | None
    antigravity: dict = {}  # neutral name -> the account's key in claude-usage's database, which has its address
    shorts: dict = {}  # neutral name -> short name, for those that have one
    listed: dict = {}  # the beginning of a session's id -> (project, task or None), for those whose title says neither


KEYS = ("server", "state", "claude", "accounts", "heavy", "usage")


def load_config(file):
    """The config, a JSON file that only its owner can read: it has the accounts' directories, Antigravity's addresses and
    the short names. No message repeats one of them."""
    def path(value, what):
        value = Path(value).expanduser() if isinstance(value, str) else None
        if value is None or not value.is_absolute():
            raise ConfigError(f"{what} is not an absolute path")
        return str(value)

    try:
        with open(file, encoding="utf-8") as f:
            mode = os.fstat(f.fileno())
            if mode.st_uid != os.getuid() or mode.st_mode & 0o077:
                raise ConfigError("others than its owner may read the config: chmod 600")
            given = json.load(f)
    except (OSError, ValueError) as e:
        raise ConfigError(f"the config cannot be read ({type(e).__name__})") from None
    if not isinstance(given, dict) or not {*KEYS} <= set(given) <= {*KEYS, "antigravity", "sessions"}:
        raise ConfigError(f"the keys of the config are {', '.join(KEYS)}, and antigravity and sessions if wanted")
    server = given["server"]
    url = urlsplit(server) if isinstance(server, str) else None
    # The token travels in a header.
    if url is None or not (url.scheme == "https" or (url.scheme, url.hostname) == ("http", "127.0.0.1")):
        raise ConfigError("server is not an https URL (http only on 127.0.0.1)")
    accounts = given["accounts"]
    if not isinstance(accounts, list) or not 1 <= len(accounts) <= 9 or not all(
            isinstance(a, dict) and {"name", "dir"} <= set(a) <= {"name", "dir", "short"} and isinstance(a["name"], str)
            and rules.ACCOUNT.fullmatch(a["name"]) for a in accounts):
        raise ConfigError('accounts are 1 to 9 of {"name": "账号 1" to "账号 9", "dir": ...}, and "short" if wanted')
    directories = {a["name"]: path(a["dir"], f"the directory of {a['name']}") for a in accounts}
    others = given.get("antigravity", [])
    if not isinstance(others, list) or len(others) > 4 or not all(
            isinstance(a, dict) and {"account"} <= set(a) <= {"account", "short"} and isinstance(a["account"], str)
            and re.fullmatch(r"antigravity/[^@\s]+@[^@\s]+", a["account"]) for a in others):
        raise ConfigError('antigravity is at most 4 of {"account": "antigravity/<address>"}, and "short" if wanted')
    antigravity = {f"Antigravity {n}": a["account"] for n, a in enumerate(others, 1)}
    if any(len({*named.values()}) < len(listed) for named, listed in ((directories, accounts), (antigravity, others))):
        raise ConfigError("an account is there twice")
    shorts = {name: a["short"] for name, a in zip((*directories, *antigravity), (*accounts, *others)) if "short" in a}
    for name, text in shorts.items():
        why = rules.short(text) if isinstance(text, str) else "is not text"
        if why is None and tells(text, directories.values(), [key.partition("/")[2] for key in antigravity.values()]):
            why = "says an account's directory or address"
        if why is not None:
            raise ConfigError(f"the short name of {name} {why}")
    listed = given.get("sessions", [])
    if not isinstance(listed, list) or not all(map(_whose, listed)):
        raise ConfigError('sessions are a list of {"id": the first 8 digits or more of a session\'s id, "project": a project}, '
                          'or with "task": a task, in the place of "project"')
    idents = sorted(one["id"] for one in listed)
    if any(longer.startswith(ident) for ident, longer in zip(idents, idents[1:])):
        raise ConfigError("the id of one of the sessions begins with that of another")
    return Config(server.rstrip("/"), Path(path(given["state"], "state")), path(given["claude"], "claude"), directories,
                  *(None if given[key] is None else path(given[key], key) for key in ("heavy", "usage")),
                  antigravity, shorts,
                  {one["id"]: (one.get("project") or one["task"].partition("/")[0], one.get("task")) for one in listed})


def _whose(one):
    """Whether `one` is an entry of the config's `sessions`."""
    if not isinstance(one, dict) or set(one) not in ({"id", "project"}, {"id", "task"}) or not all(
            isinstance(value, str) for value in one.values()):
        return False
    return bool(IDENT.fullmatch(one["id"]) and (one.get("project") in rules.PROJECTS or usage.TASK.fullmatch(one.get("task", ""))))


def lock(state):
    """The open lock file: one collector at a time. The state directory is made when it is not there."""
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    if state.stat().st_mode & 0o077:
        raise ConfigError("others than its owner may use the state directory: chmod 700")
    (state / asked.FOLDER).mkdir(mode=0o700, exist_ok=True)  # by it the hook knows that somebody reads the questions
    f = open(state / "lock", "w")
    try:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        f.close()
        raise ConfigError("another collector runs with this state directory") from None
    return f


def whose_antigravity(config):
    """The tally's rule that says by a title whose a session of Antigravity is; what the config's table has is said first.
    None when the tally cannot be read: this program goes on without it."""
    try:
        from .tally import whose_antigravity as rule  # it takes much from here
    except Exception:
        return None
    return lambda ident, title: rule(ident, title, config.listed)[0]


def hider(config):
    """The function that hides in a text what is not to leave this Mac (mask.py)."""
    return masker(config.accounts.values(), str(Path.home()), pwd.getpwuid(os.getuid()).pw_name,
                  [key.partition("/")[2] for key in config.antigravity.values()])


def log_line(message):
    print(f"{sources.utc(time.time())} {message}", file=sys.stderr, flush=True)


def failed(e):
    """What the log says of a bug: where it is, and not what it says, which may be what was read."""
    at = e.__traceback__
    while at.tb_next is not None:
        at = at.tb_next
    return f"failed: {type(e).__name__} at {os.path.basename(at.tb_frame.f_code.co_filename)}:{at.tb_lineno}"


def clock():
    """A clock that never goes back and goes on while the Mac sleeps, unlike time.monotonic there: what was read before
    would pass for new after it."""
    return time.clock_gettime(time.CLOCK_MONOTONIC)


def run(args, timeout, env=None):
    """(the exit code, None at the time limit and 127 when there was no command to run; the output; the seconds of the
    processor it took) of a command in a process group of its own, which is killed as a whole at the limit. It runs
    in /, so that no project's settings count."""
    def used():
        children = resource.getrusage(resource.RUSAGE_CHILDREN)
        return children.ru_utime + children.ru_stime

    before = used()
    try:
        done = run_in_group(args, timeout, cwd="/", env=env)
        code, out = done.returncode, done.stdout
    except subprocess.TimeoutExpired:
        code, out = None, ""
    except (OSError, ValueError):  # it cannot be started, or its output is not text
        code, out = 127, ""
    return code, out, used() - before


def _fault(code, timeout):
    """Why a command with this exit gave no answer; None when it gave one."""
    return f"no answer in {timeout} seconds" if code is None else f"exit {code}" if code else None


def put(url, token, body, timeout=None, **headers):
    """The status the server answers with; an OSError or HTTPException when it does not. A redirect is an answer like
    another: urllib follows none of a PUT, which would take the token to wherever it points."""
    request = urllib.request.Request(url, data=body, method="PUT", headers={
        "Authorization": f"Bearer {token}", "Content-Type": "application/json", "User-Agent": "atlas-sessions", **headers})
    try:
        with urllib.request.urlopen(request, timeout=timeout or UPLOAD) as answer:
            return answer.status
    except urllib.error.HTTPError as e:
        with e:
            return e.code


class Tally:
    """The tally of the usage (tally.py) with the config `file`, begun and not waited for, in a process group of its own. Its
    git may be changing a branch of the clone that everybody here uses, and killed it would leave its lock there, at which
    every later one fails. So the group is first asked to end, and a stop signal does not kill it as it does the commands
    (pusher.py, _RUNNING): `Collector.close` ends it."""

    def __init__(self, file, args=()):
        args = args or [sys.executable, "-m", "atlas_sessions.tally", "--config", os.path.abspath(file),
                        "--expect", str(usage.VERSION)]
        self.process = subprocess.Popen(args, cwd=Path(__file__).resolve().parents[1], stdin=subprocess.DEVNULL,
                                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)

    def ended(self):
        """Its exit; None while it runs."""
        return self.process.poll()

    def ask(self):
        """Ask it to end. It does so once its git has ended."""
        if self.process.returncode is None:  # until it is reaped its id is no other's
            with contextlib.suppress(OSError):
                os.killpg(self.process.pid, signal.SIGTERM)

    def kill(self):
        kill_group(self.process)

    def stop(self):
        """Ask it to end, and make it if it does not. Waits for that."""
        self.ask()
        try:
            self.process.wait(TALLY_END)
        except subprocess.TimeoutExpired:
            self.kill()


class Source:
    """Something read by a command, and when it is due again."""

    def __init__(self, read, every):
        self.read = read
        self.every = every
        self.begun = None  # when it was last read, by the clock
        self.changed = None  # since when it is known to have changed after that

    def due(self, slow):
        if self.begun is None:
            return float("-inf")
        if slow:
            return self.begun + SLOW
        return self.begun + self.every if self.changed is None else max(self.changed, self.begun + GAP)


class Account(Source):
    def __init__(self, name, directory, read):
        super().__init__(lambda: read(self), EVERY)
        self.name = name
        self.directory = directory
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("CLAUDE")}
        if Path(directory) != Path.home() / ".claude":
            self.env["CLAUDE_CONFIG_DIR"] = directory
        self.stamps = None
        self.late = 0  # times in a row that the command did not answer in time
        self.seen = {}  # what sources.sessions gave for the next time
        self.sessions = None  # None when they could not be read
        self.read_at = None  # the time of day when they were last asked for
        self.heard = None  # and when they were last read, or since when that was tried
        self.usage = None


class Collector:
    """`run`, `put`, `token`, `now` (the time of day) and `clock` (which never goes back) are given by the tests. `tally`:
    begins a Tally; without it, or without a database of the usage, there is none. `app`: the Antigravity App
    (atlas_antigravity/app.py); without one it is this Mac's."""

    def __init__(self, config, run=run, put=put, token=read_token, now=time.time, clock=clock, log=log_line, tally=None,
                 app=None):
        self.config = config
        self.run = run
        self.put = put
        self.token = token
        self.now = now
        self.clock = clock
        self.log = log
        self.mask = hider(config)
        self.accounts = [Account(name, directory, self._read_account) for name, directory in config.accounts.items()]
        self._try_anew()
        self.slots = Source(self._read_heavy, HEAVY_EVERY)
        self.memory = Source(self._read_pressure, HEAVY_EVERY)
        self.heavy = None
        self.antigravity = {}  # by the neutral name, what is said of its two groups of models
        self.tasks = Tasks(config.antigravity, whose_antigravity(config), now, clock, app) if config.antigravity else None
        self.questions = []
        self._asked = {}  # those of the hook's files, by the file
        self.pressure = None  # the last one read
        self.slow = False
        self._looked = None  # when the last step began
        self._rest = float("-inf")  # no command before this
        self._usage_at = None
        self._usage_read = False  # whether the last time went well
        self._failing = {}  # what the log has been told of, and why it fails
        self._held_token = None
        self._accepted = None  # the last report the server took, and when it was sent
        self._sent = None
        self._failures = 0
        self._retry = float("-inf")
        self._older = float("-inf")  # until when the version before is sent
        self.tally = tally if config.usage else None
        self._tallying = None  # the Tally that runs
        self._tally_at = float("-inf")  # when that one began, else when the next may
        self._tally_asked = None  # when it was asked to end, at its limit

    def step(self):
        """Look, read what is due, one command at most, begin a tally if one is due, and report. Gives the seconds until the
        next step: until the next look, or until another command may run when that is sooner. After a sleep of the Mac what
        was read before is not sent any more: everything is read anew first."""
        before, self._looked = self._looked, self.clock()
        if before is not None and self._looked - before > ASLEEP:
            self._usage_at, self._usage_read = None, False
            for source in (*self.accounts, self.slots, self.memory):
                source.begun = None
            if self.tasks:
                self.tasks.anew()
            self._try_anew()
        for account in self.accounts:
            stamps = sources.stamps(account.directory)
            if stamps != account.stamps and account.changed is None:
                account.changed = self.clock()
            account.stamps = stamps
        if self._usage_at is None or self.clock() >= self._usage_at + USAGE_EVERY:
            self.read_usage()
        source, at = self._next()
        if self.clock() >= at:
            self.read(source)
        self.read_questions()
        self.read_tasks()
        slept = self.clock() - self._looked > ASLEEP  # meanwhile: the next step reads everything anew
        ready = not slept and all(s.begun is not None for s in self._sources())
        self._tally(ready)
        if ready:
            self._upload()
        return min(LOOK, max(0, self._next()[1] - self.clock()))

    def _try_anew(self):
        for account in self.accounts:
            account.heard = self.now()

    def _next(self):
        """The source that is read next, and when it may be."""
        source = min(self._sources(), key=lambda s: s.due(self.slow))
        return source, max(self._rest, source.due(self.slow))

    def read_all(self):
        """One reading of everything."""
        self.read_usage()
        for source in self._sources():
            self.read(source)
        self.read_questions(keep=True)  # another collector may run, and they are its
        self.read_tasks()

    def _sources(self):
        # heavy.sh says the memory pressure too; without that the kernel is asked.
        return [*self.accounts, *([self.slots] if self.config.heavy else []),
                *([self.memory] if self.heavy is None or self.heavy["pressure"] is None else [])]

    def read(self, source):
        source.begun, source.changed = self.clock(), None
        source.read()
        slow = self.pressure == CRITICAL or any(a.late > 1 for a in self.accounts)
        if slow != self.slow:
            self.slow = slow
            why = "the memory pressure is critical" if self.pressure == CRITICAL else "an account did not answer twice"
            self.log(f"slow: {why}" if slow else "no longer slow")

    def _command(self, args, timeout, env=None):
        begun = self.clock()
        code, out, used = self.run(args, timeout, env)
        self._rest = begun + used / SHARE
        return code, out

    def _tell(self, what, why):
        """One line when `what` begins to fail, or fails for another reason (`why`), and one when it no longer does
        (None)."""
        before = self._failing.pop(what, None)
        if why is not None:
            self._failing[what] = why
        if why != before:
            self.log(f"{what}: {why or 'works again'}")

    # what is read

    def _read_account(self, account):
        account.sessions, account.read_at = None, self.now()
        if not os.path.isdir(account.directory):  # the command would make it
            account.late = 0
            return self._tell(account.name, "its directory is not there")
        code, out = self._command([self.config.claude, "agents", "--json"], ANSWER, account.env)
        account.late = account.late + 1 if code is None else 0
        why = _fault(code, ANSWER)
        if why is None:
            try:
                account.sessions, account.seen, partly, unread = sources.sessions(
                    out, account.name, account.directory, account.seen, self.mask, self.now())
                account.heard = account.read_at
                self._tell(f"some sessions of {account.name}",
                           "no id, or a status that is not known" if partly else None)
                self._tell(f"the pull requests of some sessions of {account.name}",
                           "no file of the session, or one of another shape" if unread else None)
            except sources.ODD:
                why = "the answer is no list of sessions"
        self._tell(account.name, why)

    def _read_heavy(self):
        code, out = self._command([self.config.heavy, "--status", "--json"], SOON)
        self.heavy, why = None, _fault(code, SOON)
        if why is None:
            try:
                self.heavy, pressure = sources.heavy(out)
                self.pressure = pressure or self.pressure
            except sources.ODD:
                why = "the answer has another shape"
        self._tell("heavy.sh", why)

    def _read_pressure(self):
        code, out = self._command([SYSCTL, "-n", "kern.memorystatus_vm_pressure_level"], SOON)
        if code == 0 and out.strip() in ("1", "2", "4"):  # another system has no such value
            self.pressure = int(out)

    def read_usage(self):
        self._usage_at = self.clock()
        names, others = {a.name: os.path.basename(a.directory) for a in self.accounts}, self.config.antigravity
        why, before = None, self._usage_read
        try:
            found = (sources.usage(self.config.usage, names.values(), others.values(), self.now())
                     if self.config.usage else {})
            self._usage_read = True
        except sqlite3.Error as e:
            self._usage_read = False
            if before:  # claude-usage was at it, most likely: once more, and the last reading has its time with it
                self._usage_at += SOON - USAGE_EVERY
                return
            found = {**dict.fromkeys(names.values(), sources.no_usage("unreadable")),
                     **dict.fromkeys(others.values(), sources.no_quota("unreadable"))}
            why = getattr(e, "sqlite_errorname", type(e).__name__)
        for account in self.accounts:
            account.usage = found.get(names[account.name], sources.no_usage("none"))
        self.antigravity = {name: found.get(key, sources.no_quota("none")) for name, key in others.items()}
        self._tell("the usage", why)

    def read_questions(self, keep=False):
        self.questions, why = asked.standing(
            self.config.state, self.accounts, self.mask, self.now(), self._asked, keep)
        self._tell("the questions", why)

    def read_tasks(self):
        if self.tasks:
            self.tasks.look(self.slow)
            self._tell("the sessions of Antigravity", self.tasks.why)

    # the tally

    def _tally(self, begin):
        """Look whether the tally that runs has ended, and begin one when it is due and `begin`. Neither waits."""
        at = self.clock()
        if self._tallying is not None:
            code = self._tallying.ended()
            if code is None:
                if self._tally_asked is None and at >= self._tally_at + TALLY_LIMIT:
                    self._tallying.ask()
                    self._tally_asked = at
                elif self._tally_asked is not None and at >= self._tally_asked + TALLY_END:  # however late this look comes
                    self._tallying.kill()
                return
            why = f"no end in {TALLY_LIMIT} seconds" if self._tally_asked is not None else TALLIED.get(code, f"exit {code}")
            self._tallying = self._tally_asked = None
            self._tally_at = self._tally_at + TALLY_EVERY if why is None else at + TALLY_AGAIN
            self._tell("the tally", why)
        if self.tally is None or not begin or at < self._tally_at:
            return
        if self.pressure == CRITICAL:  # this one is left out
            self._tally_at = at + TALLY_EVERY
            return
        try:
            with starting():
                self._tallying, self._tally_at = self.tally(), at
        except OSError as e:
            self._tally_at = at + TALLY_AGAIN
            self._tell("the tally", f"it cannot be started ({type(e).__name__})")
        if _STOP["signal"] is not None:  # it came while the tally was begun, which `close` now knows
            raise Stopped(_STOP["signal"])

    def close(self):
        """Leave no tally behind that would go on."""
        if self._tallying is not None:
            self._tallying.stop()

    # the report

    def report(self, older=False):
        """All that is reported, but for the time; `older`: as the version before. An account whose sessions are not all in it is `failed`. Where every other
        list is so full that the server would refuse the whole, it has no pull requests."""
        accounts, sessions = [], []
        for a in self.accounts:
            sessions += a.sessions or ()
            read = a.sessions is not None and (not a.sessions or len(sessions) <= MOST)
            accounts.append({"name": a.name, "short": self.config.shorts.get(a.name),
                             "read": "ok" if read else "failed", **a.usage})
        self._tell("the report", f"more than {MOST} sessions, the rest left out" if len(sessions) > MOST else None)
        sessions = sessions[:MOST]
        listed = {s["id"] for s in sessions}
        report = {"v": 4,
                  "accounts": accounts,
                  "sessions": sessions,
                  "heavy": self.heavy,
                  "questions": [q for q in self.questions if q["session"] in listed],
                  "antigravity": [{"name": name, "short": self.config.shorts.get(name), **said}
                                  for name, said in self.antigravity.items()],
                  "tasks": self.tasks and self.tasks.said}
        if older or self.clock() < self._older:
            report = {**{key: value for key, value in report.items() if key != "tasks"}, "v": 3}
        full = len(self.text(report).encode()) > rules.MAX_BODY
        self._tell("the pull requests", "the report has no room for them, all left out" if full else None)
        return {**report, "sessions": [{**s, "pulls": None} for s in sessions]} if full else report

    def text(self, report):
        return json.dumps({**report, "at": sources.utc(self.now())}, ensure_ascii=False)

    def _upload(self):
        """Send what is new at once, else a sign of life; after a failure what is newest then."""
        report, at = self.report(), self.clock()
        if at < self._retry or (report == self._accepted and at < self._sent + AGAIN):
            return
        why, wait = None, RETRY[min(self._failures, len(RETRY) - 1)]
        try:
            self._held_token = self._held_token or self.token()
            status = self.put(self.config.server + rules.PATH, self._held_token, self.text(report).encode())
            if status == 400 and report["v"] == 4:
                # A server that does not know this version yet takes the one before at once. One that does not take that
                # either refuses it for another reason.
                report = self.report(older=True)
                status = self.put(self.config.server + rules.PATH, self._held_token, self.text(report).encode())
                if status == 200:
                    self._older = at + OLDER
                    self._tell("version 4 of the report", "the server answers 400: version 3, without the sessions of "
                                                          "Antigravity, for an hour")
            elif status == 200 and report["v"] == 4:
                self._tell("version 4 of the report", None)
            if status != 200:
                why = f"the server answers {status}"
            if status == 404:
                wait = NO_PATH
        except PushError as e:  # there is no token
            why = str(e)
        except (OSError, ValueError, subprocess.SubprocessError, http.client.HTTPException) as e:
            why = f"it does not get through ({type(getattr(e, 'reason', e)).__name__})"
        self._tell("the upload", why)
        if why is None:
            self._accepted, self._sent, self._failures, self._retry = report, at, 0, float("-inf")
        else:
            self._held_token = None  # it may have been changed
            self._failures += 1
            self._retry = self.clock() + wait

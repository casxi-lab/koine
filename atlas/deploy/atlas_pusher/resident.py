"""The pusher that stays (koine/0.4/A00/T02): what launchd starts, `python3 -m atlas_pusher` without an option for one run.

It keeps the bundle in <state>/work/data at what koine's main, its export and the implementation repositories hold, some
seconds after they change, and uploads it as often as the server says. It does what one run does (pusher.py), with the same
mirrors, checkout, checks, failure count and review; what is different:

- When. It is woken by GitHub's pushes, for which it waits at the server (Pushes), and through the socket <state>/wake.sock
  (Bell), and looks by itself: at koine's `main` and `ledger` every LOOK seconds, at the other repositories and the server's
  commit every LOOK_ALL. Woken, it fetches the repository named at once, without asking the remotes or the server first.
  Several wakes while it is busy are one.
- How. A generator that has `extractor/serve.ts` stays too (Generator): it reads again only what changed. One without it is
  run as before, the whole extractor each time, at most every UPLOAD_EVERY.
- Uploads. A bundle is uploaded at the earliest as long after the last upload as the server says, or UPLOAD_EVERY after a
  whole one; of several made meanwhile, the last.
- Every COMPARE_EVERY it has the server read its files again, and sends those that are not right once more (pusher.compare).

Processes and locks. One resident pusher at a time: <state>/resident.lock, for as long as it lives. <state>/lock is held
only while it fetches, generates, uploads or compares. What brings the checkout of this code forward (main-sync, every five minutes)
does so only when it gets this lock at once, and a run by hand takes it too, so it is left free for FREE seconds after each
turn; after one longer than LONG for as long, at most UPLOAD_EVERY, and, when it was not free for SYNC in one piece for
SYNC_EVERY, for SYNC. Both are ten minutes, more than the time between two of those tries, so one falls into the time after a
turn of hours too; and a turn makes one bundle, or two when the first has errors (below): the daily start waits for a turn
of its own. A bundle that waits for its upload goes up before everything is read, whatever that is for, also before its ten
minutes are over, but not so early when the last generator failed or took more than PEAK. <state>/review.lock is held while
the review of the ledger runs, with <state>/lock free but for the updates of the site meanwhile.

The checkout may so go forward while an update or the review runs. Neither reads it: this process has loaded all of its
modules at the start, and the generator and the review run from <state>/atlas, which only prepare_generator moves.

What ends it: a stop signal, as one run (the commands' groups are killed, exit 128 + its number); the volume gone, exit 0;
the file <state>/one-run, after the turn, exit 0: what launchd starts then is one run each time (__main__.py), until the
file is gone. A review that is running is given up for that, as at a stop signal: one goes back because something is wrong
here, and the next run reviews again after its update. A run started before this one has ended finds <state>/lock taken and
leaves, or free, and then does its work between two turns, as a run by hand does;
its own files changed (`code()`, a merge of main), after the turn and the review that is running: it starts itself anew in
the same process (execv), and goes on with the code it has loaded until then. Whatever else ends it, launchd starts it again
within ten minutes. The generator ends with it: its group is killed, and when the pusher itself is killed, its input ends
(serve.ts).

Failures. A failed fetch, generation or upload leaves work/data and the site as they are, is counted and reported as a
failed run is, at most every COUNT_EVERY, and is tried again: a fetch after LOOK, the rest after UPLOAD_EVERY, and a bundle
with errors of the repositories as soon as one of them changes. A generator that ended, gave no answer or gave a wrong one
is started anew the next time; after two such failures in a row the next bundle is made by the one-off command. When
something is due and another process has <state>/lock for LOCKED, that is a failure too.

A generator that stays may be wrong where a new one is not. When a mirror was taken away or cloned anew, it has the old one
open and finds no object in it, so a new one takes its place before the next bundle. And errors in a bundle it did not read
from nothing are not believed: a new one reads everything at the same commits at once, however short memory is, and only
the errors that gives are a failure; without any its bundle is kept, and the log says that the errors were the generator's
own. An error of the repositories may stand for hours, in which the ledger's export moves every few minutes. So the errors
such a reading gave are kept until a bundle has none (`confirmed`, without line numbers, which each export moves): a bundle
that has no others is a failure without another reading, unless the generator is a day old. And new ones are one too within
CONFIRM_EVERY of the end of the last reading, and are read again when that is over.

Memory. The generator holds about 1 GB between two bundles, and stays however long nothing changes. Where memory is short the
system puts that away, and an update takes minutes instead of seconds: it is given GENERATE_TIMEOUT, what changes meanwhile
is one update after it, and the log says how long each took and how short memory was. A generator has two limits. One that
took more than PEAK for a bundle is stopped after it, which counts as a failure of it as above, but not as one of the update:
the bundle is kept. One that held more than HELD between two bundles counts as a day old (below), unless it did so from the
first: another would hold as much. Neither goes by the resident memory, which is small when memory is short, whatever the
process holds: the peak is macOS's footprint (peak_footprint), and what is held is the heap and the buffers outside it. This
process takes some 0.25 GB for the seconds in which it checks the bundle of an upload, whose files it parses, and else 40 MB.

Once a day (RENEW_EVERY), when there is nothing to do, a new generator reads everything at the same commits, and the bundle
must be the one the old one gave: when it is not, the log names the files, and the new one's is kept and uploaded. While
memory is short (memory_pressure, asked every LOOK when one of the two is due) this waits, and so does the review of the
ledger. Both wait for the updates too, but not for ever. When the last review ended REVIEW_BY ago the next goes first
(`review_late`), and runs beside the updates, as always. When the generator is RENEW_BY old the daily start waits no longer,
and an update due by then is made by the new one (`renewal_late`); its bundle, of other commits, is compared with none.
"""

import calendar
import collections
import contextlib
import ctypes
import hashlib
import json
import os
import re
import select
import socket
import subprocess
import sys
import threading
import time
import traceback
import urllib.error
import urllib.request
from pathlib import Path

from . import LOADED, code
from .pusher import (GENERATE_TIMEOUT, GIT_ENV, MANIFEST, ONE_RUN, REAP_TIMEOUT, _RUNNING, _STOP, InvalidBundle, PushError, Ready,
                     Stopped, error_line, kill_group, parse_stamp, read_token, starting, stop_on_signals)

SERVE = Path("extractor") / "serve.ts"
KOINE = "casxi-build"  # its key in the pusher's sources
WAKE = "wake.sock"
HEAP = 2304  # MB: the generator's heap limit (extractor/lib/heap.ts says why it has one)
SAID = 256  # bytes read of a wake
# What waits while memory is short, logged once each time.
RENEWAL_WAITS = "the daily start of the generator is due and waits: memory is short"
REVIEW_WAITS = "the review of the ledger is due and waits: memory is short"
UNCONFIRMED = "the errors are new, but a new generator reads everything for that once an hour at most: they count until then"
# How errors name a line (errorLine and the messages of extractor/sources): a.md:12, line 12, a.md#L12-L14.
LINE = re.compile(r"(\.\w+):\d+\b|\b(lines?) \d+|#L\d+(?:-L\d+)?")


class Failed(PushError):
    """The resident generator gave no bundle; it is started anew the next time."""


class Rejected(PushError):
    """The bundle has errors, for which the one-off command exits 1: of the repositories, or a generator's that stayed."""


def without_lines(errors):
    return {LINE.sub(r"\1\2", error) for error in errors}


class Bell:
    """The wakes: connections to the Unix socket `path`. What one says is no more than a hint which repository changed: its
    key or its name on GitHub; anything else counts as koine. `names`: name -> key."""

    def __init__(self, path, names, clock):
        self.path, self.names, self.clock = path, names, clock
        self.rung, self.guard, self.keys, self.since, self.socket = threading.Event(), threading.Lock(), set(), None, None

    def open(self):
        """Listen; raises OSError when it cannot. Only one pusher does (resident.lock), so a file there is left over."""
        self.path.unlink(missing_ok=True)
        listening = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        try:
            listening.bind(str(self.path))
            os.chmod(self.path, 0o660)
            listening.listen(16)
        except OSError:
            listening.close()
            raise
        self.socket = listening
        threading.Thread(target=self._listen, args=(listening,), name="wake", daemon=True).start()

    def _listen(self, listening):
        while True:
            try:
                caller, _ = listening.accept()
            except OSError:
                return
            at = self.clock()
            with caller:
                if self.socket is not listening:
                    listening.close()
                    return
                caller.settimeout(0.5)
                try:
                    said = caller.recv(SAID).decode("utf-8", "replace").strip()
                except OSError:
                    said = ""
            self.ring(self.names.get(said, KOINE), at)

    def ring(self, key, at):
        with self.guard:
            self.keys.add(key)
            self.since = at if self.since is None else self.since
        self.rung.set()

    def nudge(self):
        """End a wait without a wake (the review ended)."""
        self.rung.set()

    def wait(self, seconds):
        self.rung.wait(seconds)

    def take(self):
        """The keys rung since the last call, and when the first one was."""
        with self.guard:
            self.rung.clear()
            keys, since = self.keys, self.since
            self.keys, self.since = set(), None
        return keys, since

    def close(self):
        if self.socket is None:
            return
        self.socket = None
        # The thread waits in accept, which closing the socket does not end: a last call does.
        with contextlib.suppress(OSError), socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as last:
            last.settimeout(1)
            last.connect(str(self.path))
        with contextlib.suppress(OSError):  # gone with its volume
            self.path.unlink(missing_ok=True)


class _Stay(urllib.request.HTTPRedirectHandler):
    """Follows no redirect: urllib would take the token along, to whatever host the answer names."""

    def redirect_request(self, *args):
        return None


class Pushes:
    """Waits at the server for the pushes GitHub tells it of (GET /api/inbound/wait, deploy/README.md "GitHub's events"), in a
    thread of its own, and calls `ring` with the key of each repository whose main was pushed (`names`: name -> key), or with
    each key when it cannot tell which were. Where the path is not open, a login page or nothing answers; then, as after any
    other failure, it tries again, less and less often. Nothing here is a failure of the pusher, which looks by itself too."""
    PATH = "/api/inbound/wait"
    HOLD = 50  # seconds the server is asked to hold a request that has nothing to answer yet
    AGAIN, MOST = 5, 300  # seconds until the first try after a failure, doubled for each one after it

    def __init__(self, server, token, names, ring, log):
        self.server, self.token, self.names, self.ring, self.log = server, token, names, ring, log
        self.opener, self.over = urllib.request.build_opener(_Stay), threading.Event()
        self.open = None  # whether the last request was answered: only a change of it is logged

    def start(self):
        threading.Thread(target=self._follow, name="pushes", daemon=True).start()

    def stop(self):
        """The thread may be in a request for another minute: it is a daemon, and rings nobody any more."""
        self.over.set()

    def now(self, open, said):
        if open != self.open and not self.over.is_set():
            self.open = open
            self.log(said)

    def _follow(self):
        token = at = None
        wait = self.AGAIN
        while not self.over.is_set():
            try:
                token = token or self.token()
                at, keys = self.ask(token, at)
            except Exception as e:  # whatever it is: without this thread no push would wake the pusher, and nothing would say so
                self.now(False, f"the server does not tell of pushes ({self.why(e)}): it is asked again, every {self.MOST} seconds in the end")
                self.over.wait(wait)
                token, wait = None, min(2 * wait, self.MOST)
                continue
            self.now(True, "the server tells of pushes")
            wait = self.AGAIN
            for key in keys if not self.over.is_set() else ():
                self.ring(key)
            if not keys:
                self.over.wait(1)  # a server that is about to stop answers at once each time

    @staticmethod
    def why(e):
        if isinstance(e, urllib.error.HTTPError):
            e.close()
            return f"it answers {e.code}"
        return "its answer is another page" if isinstance(e, (ValueError, LookupError, TypeError, AttributeError)) else str(e) or type(e).__name__

    def ask(self, token, at):
        """One request from the place `at` on, None for the first: the place after it, and the keys it tells of."""
        query = "" if at is None else f"?table={at[0]}&after={at[1]}&kinds=push&timeout={self.HOLD}"
        request = urllib.request.Request(self.server + self.PATH + query, headers={"Authorization": f"Bearer {token}", "User-Agent": "atlas-pusher"})
        with self.opener.open(request, timeout=self.HOLD + 20) as r:
            answer = json.loads(r.read(8 << 20))
        place = str(answer["table"]), int(answer["cursor"])
        if answer.get("reset") or answer.get("more"):
            return place, sorted(set(self.names.values()))
        found = (self.names.get(row["repo"].rsplit("/", 1)[-1]) for row in answer.get("rows", []))
        return place, sorted({key for key in found if key is not None})


class Generator:
    """`extractor/serve.ts` of a checkout at `commit`, in a process group of its own, as run_in_group's commands. Its log
    goes to `log`, written anew by each."""

    def __init__(self, atlas, commit, env, log, serve=SERVE):
        self.atlas, self.commit, self.env, self.log, self.serve = atlas, commit, env, log, serve
        self.process, self.read = None, b""

    def start(self):
        args = [str(self.atlas / "node_modules" / ".bin" / "tsx"), f"--max-old-space-size={HEAP}", str(self.serve)]
        try:
            with open(self.log, "wb") as log, starting():
                self.process = subprocess.Popen(args, cwd=self.atlas, env=self.env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                                stderr=log, bufsize=0, start_new_session=True)
                _RUNNING.add(self.process)
        except OSError as e:
            raise Failed(f"the resident generator did not start: {e}") from None
        if _STOP["signal"] is not None:
            raise Stopped(_STOP["signal"])

    def ask(self, request, timeout):
        """Send a request and wait for its answer (serve.ts)."""
        try:
            self.process.stdin.write(json.dumps(request).encode() + b"\n")
        except OSError:
            raise self.gone() from None
        deadline, out = time.monotonic() + timeout, self.process.stdout.fileno()
        while b"\n" not in self.read:
            if not select.select([out], [], [], max(0, deadline - time.monotonic()))[0]:
                raise Failed(f"the resident generator gave no answer within {timeout} seconds", detail=self.tail())
            more = os.read(out, 1 << 16)
            if not more:
                raise self.gone()
            self.read += more
        line, self.read = self.read.split(b"\n", 1)
        try:
            answer = json.loads(line)
            if isinstance(answer.get("ok"), bool):
                peak = peak_footprint(self.process.pid)
                if peak is not None and isinstance(answer.get("memory"), dict):
                    answer["memory"]["peak"] = peak
                return answer
        except (ValueError, AttributeError):
            pass
        raise Failed("the resident generator gave no answer that reads", detail=f"{line[:2000]!r}\n\n{self.tail()}")

    def gone(self):
        """The failure of a generator that ended. What is left of its group goes before it is reaped: after that nobody
        could name the group (kill_group)."""
        kill_group(self.process)
        try:
            exited = self.process.wait(timeout=REAP_TIMEOUT)
        except subprocess.TimeoutExpired:
            exited = None
        tail = self.tail()
        line = error_line(tail.splitlines())
        return Failed(f"the resident generator ended (exit {exited}) without an answer{f': {line}' if line else ''}", detail=tail, line=line)

    def tail(self):
        """The end of its log."""
        with contextlib.suppress(OSError):
            return self.log.read_bytes()[-20_000:].decode("utf-8", "replace")
        return ""

    def stop(self):
        p = self.process
        if p is None:
            return
        kill_group(p)
        with contextlib.suppress(subprocess.TimeoutExpired):
            p.wait(timeout=REAP_TIMEOUT)
        _RUNNING.discard(p)
        for f in (p.stdin, p.stdout):
            with contextlib.suppress(OSError):
                f.close()
        self.process = None


def memory_pressure(run=subprocess.run, platform=sys.platform):
    """How short memory is, as macOS says it: 1 not, 2 short, 4 very; 1 where it cannot be asked."""
    if platform != "darwin":
        return 1
    try:
        return int(run(["/usr/sbin/sysctl", "-n", "kern.memorystatus_vm_pressure_level"], capture_output=True, text=True, timeout=10).stdout)
    except (OSError, ValueError, subprocess.SubprocessError):
        return 1


def peak_footprint(group, platform=sys.platform):
    """The most megabytes one process of the group ever took, by macOS's count, in which is what it compressed or swapped out;
    None where it cannot be asked. The peak a process says of itself (getrusage) is of what was in memory at once: while
    memory is short, far less."""
    if platform != "darwin":
        return None
    try:
        lib = ctypes.CDLL("/usr/lib/libproc.dylib")
        pids, most = (ctypes.c_int * 64)(), 0
        for pid in pids[:max(0, lib.proc_listpgrppids(group, pids, ctypes.sizeof(pids)))]:
            info = (ctypes.c_uint64 * 64)()  # struct rusage_info_v4 (sys/resource.h): numbers, after a UUID in the first two
            if lib.proc_pid_rusage(pid, 4, ctypes.byref(info)) == 0:
                most = max(most, info[30])  # ri_lifetime_max_phys_footprint
        return most / 2**20 or None
    except (OSError, AttributeError):
        return None


def megabytes(answer, of, *names):
    """The sum of these figures of an answer's `memory` or `rest` (session.ts MemoryUse); 0 without them."""
    try:
        return sum(float(answer[of][name]) for name in names)
    except (LookupError, TypeError, ValueError):
        return 0


def manifest_digest(root):
    """The SHA-256 of a bundle's manifest, which names every file's; None without one."""
    try:
        return hashlib.sha256((Path(root) / MANIFEST).read_bytes()).hexdigest()
    except OSError:
        return None


def differing(a, b):
    """The files two bundles differ in, the time they were made left out (atlas/ci/incremental.ts `timelessText` leaves out the
    same): it is in core.json and in docs/board.json, which an older bundle does not have."""
    def files(root):
        out = {f["file"]: f["sha256"] for f in json.loads((root / MANIFEST).read_text())["files"]}
        for name in {"core.json", "docs/board.json"} & out.keys():
            out[name] = re.sub(r'"generatedAt": ?"[^"]*"', "", (root / name).read_text(), count=1)
        return out
    x, y = files(Path(a)), files(Path(b))
    return sorted(f for f in x.keys() | y.keys() if x.get(f) != y.get(f))


# The bundle in work/data: what it was made of (`at`, a Ready), the head of each repository it read, what last-push.json
# says of the ledger beside its upload, and its manifest_digest.
Made = collections.namedtuple("Made", "at repos carries manifest schema")


class Resident:
    LOOK = 60  # seconds between two looks at koine's branches
    LOOK_ALL = 600  # and at everything
    UPLOAD_EVERY = 600  # from one whole upload to the next, and from a failed generation or upload to the next try
    COMPARE_EVERY = 3600
    COUNT_EVERY = 540  # seconds a failure is not counted again: one run in ten minutes counted once
    RENEW_EVERY, RENEW_BY = 24 * 3600, 3 * 24 * 3600
    REVIEW_BY = 24 * 3600
    LOCKED = 3600  # seconds another may have the lock before that counts as a failure
    PEAK = 3072  # MB a generator may take: 2,530 at most on a runner of the CI
    HELD = 950  # MB of heap and buffers it may hold between two bundles: 415 to 650 there, of 0.9 to 1.25 GB; so 1.5 GB in all
    CONFIRM_EVERY = 3600  # from the end of a reading for new errors to the start of the next
    FREE = 5  # seconds the lock is left free after a turn
    LONG = 60  # a turn that held it longer leaves it free as long, at most UPLOAD_EVERY
    # And for SYNC when it was not free that long in one piece for SYNC_EVERY: the tries of main-sync are some 5.5 minutes
    # apart on the shared Mac, the longest of 163 waits for one after a run of the pusher took 6.9.
    SYNC, SYNC_EVERY = 600, 1800
    TICK = 1  # seconds of a wait: what is due is read from the clock

    def __init__(self, pusher, clock=time.monotonic, wait=None, execute=os.execv, pressure=memory_pressure, serve=SERVE):
        self.p, self.clock, self.execute, self.pressure, self.serve = pusher, clock, execute, pressure, serve
        names = {url.rsplit("/", 1)[-1].removesuffix(".git"): key for key, url in pusher.sources.items()}
        self.bell = Bell(pusher.state / WAKE, {**{key: key for key in pusher.sources}, **names}, clock)
        self.pushes = Pushes(pusher.server, lambda: read_token(pusher.env), names, lambda key: self.bell.ring(key, clock()), pusher.log)
        self.wait = wait or self.bell.wait
        self.generator = self.answer = None
        self.weight = None  # of the generator: "light", once it held less than HELD, then "grown"; or "heavy" from the first
        self.mirrors = None  # the mirrors the generator started with (pusher.mirrors_id)
        self.why = "the first of this pusher"  # why the next generator is started
        self.seen = None  # what the remotes and the server hold, as far as known (pusher.Seen)
        self.at, self.resident = None, False  # what the mirrors and the checkout hold (Ready), and whether that has SERVE
        self.made, self.pending = None, False  # the bundle in work/data, and whether it is to be uploaded
        self.rung, self.since = set(), None  # the repositories to fetch for the wakes, and when the first came
        self.look_at = self.look_all_at = self.free_at = self.update_at = self.full_at = self.review_at = clock()
        self.ended = self.roomy = clock()  # the end of the last turn, and of the last SYNC seconds without one
        self.locked_at = None  # since when another has the lock while something is due
        self.ask_at, self.short = clock(), False  # when to ask next how short memory is, and the last answer
        self.upload_at = clock() + self.since_upload()
        self.compare_at = clock() + self.COMPARE_EVERY
        self.rejected, self.rejected_until = None, 0  # what a bundle with errors was made of
        self.confirmed, self.confirm_at = None, clock()  # the errors reading everything gave, with its commits; the next time
        self.crashes = 0  # failures of the resident generator in a row
        self.review = self.reviewing = self.review_lock = self.reviewed = None
        self.failed, self.counted, self.said = set(), None, None
        self.told = set()  # what is logged once while it lasts

    # The process ----------------------------------------------------------------------------

    def run(self):
        """Stay until something ends it (above); returns the exit code."""
        p = self.p
        if not p.volume_mounted():
            return 0
        only = p.lock("resident.lock")
        if only is None:
            p.log("another pusher run holds the lock")
            return 0
        try:
            with stop_on_signals():
                try:
                    try:
                        self.bell.open()
                    except OSError as e:
                        p.log(f"nobody can wake the pusher, it looks every {self.LOOK} seconds: {self.bell.path}: {e}")
                    self.pushes.start()
                    changed = self.stay()
                finally:
                    self.close()
        except Stopped as e:
            p.log(f"stopped by {e}; killed the commands it was waiting on")
            return 128 + e.signum
        except Exception as e:  # noqa: BLE001 - launchd starts it again; the log and the site say why it ended
            p.log(f"FAILED {type(e).__name__}: {e}")
            p.record_failure(PushError(f"{type(e).__name__}: {e}", detail=traceback.format_exc()))
            return 1
        finally:
            only.close()
        if changed:
            p.log("the pusher's own files changed; starting anew")
            sys.stdout.flush()
            try:
                self.execute(sys.executable, [sys.executable, *sys.orig_argv[1:]])
            except OSError as e:
                p.log(f"could not start anew ({e}); launchd does")
        return 0

    def stay(self):
        """Turn after turn; returns whether the pusher's files changed, else the volume is gone or one run is asked for."""
        while self.p.volume_mounted():
            if self.p.one_run():
                self.p.log(f"{self.p.state / ONE_RUN} is there: this pusher ends, and what is started next does one run each time")
                return False
            if self.review is None and self.changed():
                return True
            self.step()
            self.wait(self.TICK)
        return False

    def changed(self):
        """Whether the pusher's files are others than those it runs. Read again under the lock, without which the
        checkout may be between two commits."""
        if code() == LOADED:
            return False
        held = self.p.lock()
        if held is None:
            return False
        with held:
            return code() != LOADED

    def close(self):
        """Stop what it started; launchd or the next pusher starts over."""
        if self.review is not None:
            self.review.abandon()
            self.review_lock.close()
            self.review = None
        self.stop_generator("the pusher ends")
        self.pushes.stop()
        self.bell.close()

    def once(self, message):
        """Log a message that would come at every tick, once until `self.told` forgets it."""
        if message not in self.told:
            self.told.add(message)
            self.p.log(message)

    # One turn -------------------------------------------------------------------------------

    def step(self):
        now = self.clock()
        rung, since = self.bell.take()
        if rung:
            self.rung |= rung
            self.since = since if self.since is None else self.since
        # A wake goes first: what it says is fetched without a look.
        if now >= self.look_all_at and (not rung or self.seen is None):
            self.attempt("look", self.look_all)
        elif now >= self.look_at and not rung and self.seen is not None:
            self.attempt("look at koine", self.look_koine)  # not "look": it does not end a failure of the look at everything
        if self.clock() < self.free_at:
            return
        if self.review_late():
            turn, given = self.attempt, ("review", self.start_review)
        elif self.renewal_late() and not self.wanted():  # else the update does it
            turn, given = self.attempt, ("update", self.renew)
        elif self.review_over() or self.update_due() or self.upload_due():
            turn, given = self.turn, ()
        elif self.compare_due():
            turn, given = self.attempt, ("compare", self.compare)
        elif self.renewal_due():
            turn, given = self.attempt, ("update", self.renew)
        elif self.review_due():
            turn, given = self.attempt, ("review", self.start_review)
        else:
            self.unlocked()
            return
        held = self.p.lock()
        if held is None:
            self.once("another pusher run holds the lock")
            self.locked_at = self.clock() if self.locked_at is None else self.locked_at
            if self.clock() - self.locked_at >= self.LOCKED:
                self.attempt("lock", self.locked_out)
            return
        self.unlocked()
        began = self.clock()
        if began - self.ended >= self.SYNC:
            self.roomy = began
        try:
            turn(*given)
        finally:
            held.close()
            self.ended = self.clock()
            self.free_at = self.ended + self.free_for(self.ended - began)

    def locked_out(self):
        raise PushError(f"another process has {self.p.state / 'lock'} for an hour or longer: nothing is fetched, made or uploaded")

    def unlocked(self):
        """Nobody else keeps this pusher from what is due."""
        self.told.discard("another pusher run holds the lock")
        self.failed.discard("lock")
        self.locked_at = None

    def free_for(self, took):
        """How long the lock is left free after a turn that held it `took` seconds."""
        if took < self.LONG:
            return self.FREE
        free = min(took, self.UPLOAD_EVERY)
        return max(free, self.SYNC) if self.ended - self.roomy >= self.SYNC_EVERY else free

    def turn(self):
        """What is due of these, one after another, with the lock held."""
        if self.review_over():
            self.attempt("review", self.end_review)
        if self.update_due():
            self.attempt("update", self.update)
        if self.upload_due():
            self.attempt("upload", self.upload)

    def memory_short(self):
        """Whether memory is short, asked every LOOK at most."""
        now = self.clock()
        if now >= self.ask_at:
            self.ask_at, self.short = now + self.LOOK, self.pressure() != 1
        return self.short

    def attempt(self, what, do):
        try:
            do()
        except (PushError, OSError, subprocess.SubprocessError) as e:
            self.failed.add(what)
            now = self.clock()
            count = self.counted is None or now - self.counted >= self.COUNT_EVERY
            if count or str(e) != self.said:
                self.p.log(f"FAILED {e}")
            self.said = str(e)
            if count:
                self.counted = now
                self.p.record_failure(e)
        else:
            self.failed.discard(what)

    def succeeded(self):
        """After a look or an upload, when nothing is left to do or failing: failures are reported to be over."""
        if not self.failed and self.rejected is None and not self.pending and not self.wanted():
            self.counted = self.said = None
            self.p.record_success()

    # Looks ----------------------------------------------------------------------------------

    def look_all(self):
        # After a failure: koine is looked at meanwhile, and a server that does not answer holds each try up.
        self.look_all_at = self.clock() + (self.LOOK if self.seen is None else self.LOOK_ALL)
        self.seen = self.p.look(read_token(self.p.env), None)
        now = self.clock()
        self.look_at, self.look_all_at = now + self.LOOK, now + self.LOOK_ALL
        at, there = self.at, self.made is not None and not self.wanted()
        if there and self.rejected != (at.heads, at.ledger, at.generator, self.p.review_digest()):
            self.rejected = None  # of commits nobody wants any more
        if there and self.rejected is None:
            self.failed.discard("update")  # what failed is not wanted any more either
            # Another bundle may have been put there since. When not, the one here may still have to go up: what the daily start
            # corrected is of the same commits as what is there. So only an upload ends that; it may be one too many.
            self.pending = self.pending or not self.on_site(self.at)
        self.failed -= {"look", "look at koine"}
        if "patch" not in self.seen.info:
            self.failed.discard("compare")  # an older image, which is not asked for one
        self.succeeded()

    def look_koine(self):
        self.look_at = self.clock() + self.LOOK
        main, ledger = self.p.ls_remotes(self.p.sources[KOINE], "main", "ledger")
        if main is None:
            raise PushError("casxi-build has no main")
        self.seen = self.seen._replace(remote={**self.seen.remote, KOINE: main}, ledger=ledger)

    def on_site(self, at):
        """Whether the site shows the bundle of what `at` holds, by the last answer of the server."""
        heads = {**dict.fromkeys(self.p.sources), **at.heads}
        return self.p.up_to_date(self.seen.info, heads, at.generator) and self.p.carried(self.seen.info, at.ledger)

    # The bundle -----------------------------------------------------------------------------

    def behind(self):
        """The repositories whose mirror is not at what was seen."""
        heads = self.at.heads
        behind = {key for key, head in self.seen.remote.items() if heads.get(key) != head}
        return behind | ({KOINE} if self.seen.ledger != self.at.ledger else set())

    def wanted(self):
        """Whether there is something to fetch, to check out or to generate."""
        if self.seen is None:
            return False
        return self.at is None or bool(self.rung) or self.seen.generator != self.at.generator or bool(self.behind()) or self.stale()

    def stale(self):
        """Whether work/data is not the bundle of what the mirrors and the checkout hold. Without one of this process: a
        resident generator reads everything first, so that the next change finds it warm; for the one-off command it
        counts whether the site has it."""
        at, made = self.at, self.made
        digest = self.p.review_digest()
        if self.rejected == (at.heads, at.ledger, at.generator, digest) and self.clock() < self.rejected_until:
            return False
        if made is None:
            return self.resident or self.pending or not self.on_site(at)
        return (made.at.generator != at.generator or made.at.ledger != at.ledger or made.carries["review"] != digest
                or any(at.heads.get(key) != head for key, head in made.repos.items() if key in self.p.sources))

    def one_off(self):
        """Whether the next bundle is made by the one-off command."""
        return not self.resident or self.crashes >= 2

    def update_due(self):
        now = self.clock()
        if now < self.update_at or not self.wanted() or (self.at is not None and self.one_off() and now < self.full_at):
            return False
        if self.reviewing is not None and self.seen.generator != self.reviewing.generator:
            self.once(f"the server's commit is {self.seen.generator[:12]} now; the site is updated when the review "
                      f"running from atlas {self.reviewing.generator[:12]} ends")
            return False
        return True

    def update(self):
        """Fetch what changed, check the generator out when it is not the one running, and make the bundle."""
        p, seen = self.p, self.seen
        since, began = self.since, self.clock()
        fetch = None if self.at is None else self.rung | self.behind()
        try:
            heads = p.sync_mirrors(seen.remote, fetch)
            ledger, mirrors = p.mirror_ledger(), p.mirrors_id()
        except (PushError, OSError):
            self.update_at = self.clock() + self.LOOK
            raise
        fetched = seen.remote.keys() if fetch is None else fetch
        self.seen = seen = seen._replace(remote={**seen.remote, **{key: heads.get(key) for key in fetched}}, ledger=ledger)
        self.rung, self.since = set(), None
        if KOINE in fetched:
            self.look_at = max(self.look_at, self.clock() + self.LOOK)
        took = self.clock() - began
        self.update_at = self.clock() + self.UPLOAD_EVERY  # until it is made
        cloned = self.generator is not None and self.mirrors != mirrors
        if cloned or self.generator is None or self.generator.commit != seen.generator:
            self.upload_first()
            self.stop_generator("a mirror was taken away or cloned anew" if cloned else "the server has another commit")
            atlas = p.prepare_generator(seen.generator)
        else:
            atlas = self.generator.atlas
        self.at, self.resident = Ready(seen.generator, atlas, heads, ledger), (atlas / self.serve).is_file()
        if self.renewal_late() and self.stale():  # at the new commits at once, not first at the old ones
            self.upload_first()
            self.stop_generator("the daily start")
            p.prepare_generator(seen.generator)
        if cloned or self.stale():
            self.make(*(("the look", began) if since is None else ("the wake", since)), took)
        self.update_at = self.clock()

    def make(self, what, since, took):
        """The bundle of what the mirrors hold, by the resident generator or the one-off command, in place."""
        p, at, one_off = self.p, self.at, self.one_off()
        self.answer, doubted = None, []
        self.update_at = self.clock() + self.UPLOAD_EVERY  # after a failure
        try:
            try:
                root, carries = self.extract(one_off)
            except Rejected as e:
                if not self.doubtful():
                    raise
                doubted = self.answer["errors"]
                p.log(f"{e}; it was not read from nothing, so a new generator reads everything at the same commits")
                self.told.discard(UNCONFIRMED)
                self.upload_first()
                self.stop_generator("the errors of the last one's bundle")
                try:
                    self.at = at = at._replace(atlas=p.prepare_generator(at.generator))
                    root, carries = self.extract(one_off)
                finally:
                    self.confirm_at = self.clock() + self.CONFIRM_EVERY
        except Rejected:
            self.crashes, self.update_at = self.spent(), self.clock()
            if doubted or self.answer.get("mode") == "full":
                self.confirmed = (at.heads, at.ledger, at.generator), without_lines(self.answer["errors"])
            self.rejected = (at.heads, at.ledger, at.generator, p.review_digest())
            self.rejected_until = self.clock() + self.UPLOAD_EVERY
            raise
        except (PushError, OSError):
            if not one_off:
                self.stop_generator("the last one failed")
                self.crashes += 1
            raise
        finally:
            self.full_at = self.clock() + self.UPLOAD_EVERY
        self.rejected = self.confirmed = None
        self.told.discard(UNCONFIRMED)
        manifest = json.loads((root / MANIFEST).read_text())
        self.made = Made(at, {r["key"]: r["head"] for r in manifest["repos"]}, carries, manifest_digest(root),
                         manifest.get("schema"))
        self.pending = self.pending or not self.on_site(at)
        if doubted:
            p.log("the errors of the bundle before were the generator's own: a new one gives none at the same commits; "
                  f"{len(doubted)} error(s): {'; '.join(doubted[:5])}")
        p.log(f"generated in {self.clock() - since:.1f} s from {what} (fetch {took:.1f} s{self.parts()}; memory pressure {self.pressure()}")
        self.crashes = 1 if one_off and self.resident else self.spent()  # after 1, one more failure and it is the one-off command again

    def spent(self):
        """The failures of the generator in a row after a bundle of it: none, or one more when it took more than PEAK. It is
        then stopped."""
        peak = megabytes(self.answer, "memory", "peak")
        if peak <= self.PEAK:
            return 0
        self.p.log(f"the generator took {peak:.0f} MB at its peak, more than {self.PEAK}: it is stopped, and that counts as a failure of it")
        self.stop_generator("the last one took more than its limit")
        return self.crashes + 1

    def weigh(self, held):
        """See what the generator held before this bundle, 0 before its first."""
        if self.weight is None and 0 < held <= self.HELD:
            self.weight = "light"
        elif self.weight in (None, "light") and held > self.HELD:
            self.weight = "grown" if self.weight else "heavy"
            self.p.log(f"the generator held {held:.0f} MB of heap and buffers between two bundles, more than {self.HELD}: "
                       + ("a new one takes its place when there is nothing to do" if self.weight == "grown" else "it did from the first, so it stays"))

    def extract(self, one_off):
        """What p.make gives of `self.at`, by the one-off command or the resident generator, started when there is none."""
        p, at = self.p, self.at
        if not one_off and self.generator is None:
            self.generator = Generator(at.atlas, at.generator, {**p.env, **GIT_ENV, "CASXI_REPOS": str(p.state / "repos")},
                                       p.state / "generator.log", self.serve)
            self.mirrors = p.mirrors_id()
            p.log(f"starting a generator of atlas {at.generator[:12]}, which reads everything: {self.why}")
            self.generator.start()
            self.started, self.weight = self.clock(), None
            self.told.discard(RENEWAL_WAITS)
        return p.make(at, self.reviewed == at.generator, None if one_off else self.generate)

    def doubtful(self):
        """Whether a new generator is to read everything, as the errors of the last answer may be the generator's own."""
        at, (commits, known) = self.at, self.confirmed or (None, set())
        if self.answer.get("mode") == "full" or commits == (at.heads, at.ledger, at.generator):
            return False
        if self.day_old():
            return True
        if without_lines(self.answer["errors"]) <= known:
            return False
        if self.clock() < self.confirm_at:
            self.once(UNCONFIRMED)
            return False
        return True

    def generate(self, _atlas, out, review):
        """The bundle by the resident generator, for p.generate_from."""
        request = {"out": str(out), "last": str(self.p.state / "work" / "data"), **({"review": str(review)} if review else {})}
        answer = self.answer = self.generator.ask(request, GENERATE_TIMEOUT)
        self.weigh(megabytes(answer, "rest", "heap", "external"))
        if answer.get("refused"):
            raise PushError(answer["error"], code=2)
        if not answer["ok"]:
            raise Failed(f"the resident generator failed: {answer.get('error')}", detail=answer.get("detail"), line=answer.get("error"))
        if not isinstance(answer.get("errors"), list):  # the generator is of the server's commit, not of this one
            raise Failed("the resident generator's answer does not say whether there are errors")
        self.judge(answer["errors"])

    def judge(self, errors):
        if errors:
            raise Rejected(f"the bundle has {len(errors)} error(s): {errors[0]}", detail="\n".join(errors), line=errors[0], code=1)

    def parts(self):
        """What the log says of a generation after its fetch."""
        a = self.answer
        if a is None:
            return "): one-off command"
        try:
            return self.read(a)
        except (LookupError, TypeError, ValueError, AttributeError) as e:
            return f"): a report that does not read ({type(e).__name__}: {e})"

    @staticmethod
    def read(a):
        leaves, memory = a["leaves"], a["memory"]
        count = lambda k: sum(leaf[k] for leaf in leaves.values())  # noqa: E731
        why = f" ({': '.join(a[k] for k in ('cause', 'why') if k in a)})" if "cause" in a else ""
        files = "".join(f", {name} {leaves[name]['read']} read and {leaves[name]['reused']} reused" for name in ("doc", "record") if name in leaves)
        rest = f", at rest before {megabytes(a, 'rest', 'heap', 'external'):.0f} MB of heap and buffers" if "rest" in a else ""
        return (f", reading {a['ms'] / 1000:.1f} s, writing {a['write'] / 1000:.1f} s): {a['mode']}{why}; {count('read')} read, "
                f"{count('reused')} reused, {a['compared']} compared{files}; generator {memory['rss']:.0f} MB, peak {memory['peak']:.0f} MB{rest}")

    def stop_generator(self, why):
        """Stop the generator, if there is one. `why`: what the log says when the next one starts."""
        if self.generator is not None:
            self.generator.stop()
            self.generator, self.why = None, why

    # Once a day -----------------------------------------------------------------------------

    def renewal_due(self):
        """Whether the generator is a day old and there is nothing to do."""
        return self.renewable() and not self.wanted() and not self.pending and self.day_old()

    def renewal_late(self):
        """Whether the generator is RENEW_BY old. Not when an update replaces it anyway."""
        return self.renewable() and self.clock() - self.started >= self.RENEW_BY and self.seen.generator == self.at.generator

    def renewable(self):
        """Not beside the review, for the memory of both. Nor while a bundle is rejected: a day-old generator is then replaced
        when the errors come again (`doubtful`)."""
        return self.generator is not None and self.made is not None and self.review is None and self.rejected is None

    def day_old(self):
        """Whether the generator is due to be replaced, by its age or because it has grown over HELD. Not while memory is
        short, unless it is RENEW_BY old: reading everything can then take more than an hour, in which the site gets nothing."""
        age = self.clock() - self.started
        if age < self.RENEW_EVERY and self.weight != "grown":
            return False
        if age < self.RENEW_BY and self.memory_short():
            self.once(RENEWAL_WAITS)
            return False
        return True

    def renew(self):
        """A new generator, which reads everything at the same commits: its bundle against the one there."""
        p, work, what = self.p, self.p.state / "work", "the limit at rest" if self.weight == "grown" else "the daily start"
        self.upload_first()
        since, ours = self.clock(), self.made is not None and manifest_digest(work / "data") == self.made.manifest
        self.stop_generator(what)
        self.update_at = self.clock() + self.UPLOAD_EVERY  # after a failure
        self.at = self.at._replace(atlas=p.prepare_generator(self.at.generator))
        pending = self.pending
        self.make(what, since, 0)
        self.update_at = self.clock()
        try:
            files = differing(work / "last" / "data", work / "data") if ours else []
        except (OSError, ValueError, LookupError) as e:
            files = [f"not compared ({type(e).__name__}: {e})"]
        if files:
            p.log(f"the bundle of a new generator at the same commits differs from the last one, and is kept; {len(files)} file(s): {', '.join(files[:20])}")
        self.pending = pending or bool(files) or not ours

    # Uploads --------------------------------------------------------------------------------

    def since_upload(self):
        """The seconds until the next upload, by last-push.json: when the last one was, and what the server then said."""
        try:
            last = json.loads((self.p.state / "last-push.json").read_text())
            ago, every = self.p.clock() - calendar.timegm(time.strptime(last["time"], "%Y%m%dT%H%M%SZ")), self.between(last.get("every"))
            return min(max(0, every - ago), every)
        except (OSError, ValueError, LookupError, TypeError):
            return 0

    def between(self, every):
        """The seconds from an upload to the next one; `every`: what the server said then, None after a whole bundle."""
        return self.UPLOAD_EVERY if every is None else every

    def waits(self):
        """Whether a bundle waits for its upload. Not one of another schema than the server's when the server has another commit
        too: the update to that takes its place."""
        made, seen = self.made, self.seen
        return self.pending and made is not None and (made.schema == seen.info.get("schema") or made.at.generator == seen.generator)

    def upload_due(self):
        return self.waits() and self.clock() >= self.upload_at

    def upload_first(self):
        """Before everything is read, which can take hours: the bundle that waits, also before its ten minutes are over; not
        so when the last generator failed, as each one may. Nothing waits for the upload when it fails."""
        if self.upload_due() or (self.waits() and not self.crashes):
            self.attempt("upload", self.upload)

    def upload(self):
        p, made = self.p, self.made
        self.upload_at = self.clock() + self.UPLOAD_EVERY  # after a failure too
        root = p.state / "work" / "data"
        if manifest_digest(root) != made.manifest:
            p.log("work/data is not the bundle made last (a run by hand?); making it again")
            self.made, self.pending = None, False
            return
        try:
            p.deliver(root, self.seen.info.get("schema"), made.at.heads, made.at.generator, read_token(p.env), carries=made.carries)
        except InvalidBundle:
            self.stop_generator("the last one's bundle was invalid")
            self.made, self.update_at = None, self.clock() + self.UPLOAD_EVERY  # the next one goes up in its place
            raise
        self.pending = False
        self.upload_at = self.clock() + self.between(p.every)
        self.failed.discard("upload")
        self.succeeded()

    def compare_due(self):
        return self.clock() >= self.compare_at and self.seen is not None and "patch" in self.seen.info

    def compare(self):
        self.compare_at = self.clock() + self.UPLOAD_EVERY  # after a failure
        self.p.compare(read_token(self.p.env))
        self.compare_at = self.clock() + self.COMPARE_EVERY

    # The periodic review of the ledger --------------------------------------------------------

    def review_wanted(self):
        """Whether it is time for the review, as in one run, and none runs."""
        return (self.review is None and self.at is not None and self.clock() >= self.review_at
                and self.p.review_due(self.at.ledger, self.at.generator))

    def review_due(self):
        """Whether the review starts: when there is no update to make, the last one did not fail and memory is not short."""
        if not self.review_wanted() or self.failed - {"review", "look", "lock"} or self.update_due():
            return False
        if parse_stamp(self.p.review_state().get("time")) is not None and self.memory_short():
            self.once(REVIEW_WAITS)
            self.failed.discard("review")  # a start that failed is not due for now
            return False
        return True

    def review_late(self):
        """Whether it starts all the same: the last one ended REVIEW_BY ago, or there was none. Not before an update to another
        commit of the server, which would wait for its end."""
        if not self.review_wanted() or self.seen.generator != self.at.generator:
            return False
        last = self.p.review_state()
        ended = parse_stamp(last.get("time"))
        return not last if ended is None else not 0 <= self.p.clock() - ended < self.REVIEW_BY

    def start_review(self):
        p = self.p
        self.review_at = self.clock() + self.UPLOAD_EVERY  # when it does not start
        at = self.at._replace(atlas=p.prepare_generator(self.at.generator))
        if not p.has_review(at):
            return
        lock = p.lock("review.lock")
        if lock is None:
            return
        review = p.review_thread(at, self.bell.nudge)
        try:
            review.thread.start()
        except RuntimeError as e:
            lock.close()
            raise PushError(f"the review did not start: {e}") from None
        self.review, self.reviewing, self.review_lock = review, at, lock
        self.told.discard(REVIEW_WAITS)

    def review_over(self):
        return self.review is not None and self.review.done.is_set()

    def end_review(self):
        review, at = self.review, self.reviewing
        self.review_lock.close()
        self.review = self.reviewing = self.review_lock = None
        self.told = {m for m in self.told if not m.startswith("the server's commit")}
        self.p.store_review(at, *review.outcome)
        self.reviewed, self.review_at = at.generator, self.clock()

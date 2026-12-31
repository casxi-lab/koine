"""Regenerate the atlas data bundle on a Mac and upload it to the server.

One run (`--once`, `--force`, `--generator`, `--bundle`, `--dry-run`; the pusher launchd starts stays and does the same
again and again, resident.py):

1. Exit quietly unless the Repository volume is mounted: REPOSITORY_ROOT (default
   ~/Documents/Repository) must resolve onto a mounted volume, not the system disk.
2. Ask the server for its build commit, schema and current bundle (an empty PUT with the token).
3. `git ls-remote` casxi-build and the component repositories, and koine's export branch `ledger`.
   If every `main` head, the export, the server's commit and the kept result of the ledger's review
   equal what the served bundle was generated from (its manifest and <state>/last-push.json), go on
   to step 7.
4. Fetch into the pusher's own mirror clones (<state>/repos/<key>), never the shared checkouts or
   worktrees, and remove the mirrors of repositories no longer in SOURCES; check out the server's
   commit in the pusher's own clone of the atlas source (<state>/atlas) and run its extractor there
   with CASXI_REPOS=<state>/repos. The source is casxi-atlas or, since casxi-build ADR-0054, the koine
   repository with the site in `atlas/`; app_dir() finds the site's directory at each commit. The
   extractor is given the result the last review of the ledger left (`--ledger-review`, step 7), so
   its diagnostics are in the bundle and on /quality, which names the export it read (OD-D279
   question 4). A result it refuses (exit 2) is dropped: the bundle goes without, and the review runs
   (at its interval, when this run's own review wrote that result).
5. Check the bundle as the server will (atlas_server.bundle.read_dir), that every file is JSON and
   that its repository heads are the mirrors'. A bundle that fails is never uploaded. A file that is
   the same as in the bundle uploaded last was checked then, and is not read again.
6. PUT what changed since the bundle the server has, with the token from ATLAS_TOKEN_FILE or the
   Keychain item `atlas-upload`: of each changed file a patch (atlas_server/patch.py) from
   <state>/work/sent/data, the bundle uploaded last, or the whole file; in requests of BATCH bytes,
   until the server says that nothing is missing (upload_parts). To a server that does not take that,
   or while there is <state>/whole, the whole bundle goes as one deterministic tar.gz (upload_whole).
7. The periodic review of the ledger takes from 20 minutes to its hour's limit, so the site never
   waits for it (koine DD-506). It runs only now, when it is due: the export or the generator changed
   since the last review, or that one failed, and it ended at least REVIEW_EVERY ago. After an update
   that failed it waits: the next run tries the site first. It is
   `ledger/review/main.ts` of the generator's checkout (koine/0.3/A05/T01 D4), run in a thread on the
   mirror's commits of main and `ledger`, named by hash. Until it ends the main thread repeats steps
   2 to 6 every REVIEW_POLL, from the same checkout; when the server's commit changed, that update
   waits for the review's end. Then the result is kept and steps 2 to 6 run once more, which puts it
   on the site. A review that did not run to its end (an exit other than 0 and 1, a time limit, an
   exception) gives one error `ledger-review-failed` as its result.

The state directory defaults to <root>/projects/calculator/artifacts/atlas-pusher.

A bundle is made in <state>/work/next and moved to <state>/work/data when it is whole; the one before it stays in
<state>/work/last until the next. One process at a time holds <state>/lock while it fetches, generates or uploads, and
<state>/review.lock while its review of the ledger runs from the generator's checkout, which nobody changes meanwhile.

A failed run changes nothing on the server's bundles; the next run tries again. A failed automatic
run adds one to <state>/failures.json, keeps the failing command's whole output in
<state>/last-failure.log and reports the count, the first failure's time and the error line to
the server (PUT with `X-Atlas-Report: pusher-status`), where the site shows a banner after a few
failures in a row; the next successful run reports zero. Each update of the site while a review
runs, and the one after it, counts as a run does.

Every command the pusher waits on (git, npm, the extractor and the review through tsx) runs in a
session and process group of its own (run_in_group). At its time limit, and on any exception while
it is waited on, the whole group gets SIGKILL, so the node process tsx starts goes with it: killing
tsx alone left that process running with ppid 1 and still writing work/data, and SIGTERM does not
stop it (tsx's child only forwards the signal to its parent). Since those groups no longer receive
a signal sent to the pusher's own group, a run that gets SIGTERM, SIGINT, SIGHUP or SIGQUIT
(launchctl bootout, logout, Ctrl-C, Ctrl-\\) kills the groups it is waiting on, the review's
included, waits for the review's thread, logs the signal and exits 128 + its number; it is not
counted as a failure (koine DD-315), and a review killed so leaves no result.
"""

import calendar
import collections
import concurrent.futures
import contextlib
import fcntl
import gzip
import hashlib
import http.client
import io
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import threading
import time
import traceback
import urllib.error
import urllib.request
from pathlib import Path

DEPLOY_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(DEPLOY_DIR))  # atlas_server.bundle holds the rules both sides apply

from atlas_server import patch  # noqa: E402
from atlas_server.bundle import MANIFEST, MAX_PART, MAX_UNPACKED, PATCH, SCHEMA, Refused, parse_manifest, read_dir  # noqa: E402

CHECKOUT = DEPLOY_DIR.parent
TOKEN_ITEM = "atlas-upload"  # Keychain generic password holding the upload token
STATE_DIR = "atlas-pusher"  # under <root>/projects/calculator/artifacts
DEFAULT_SERVER = "https://atlas.lab.erthoaers.com"
# extractor/lib/repos.ts REPO_KEYS with their GitHub remotes (tests/test_pusher.py checks the keys).
SOURCES = {
    "casxi-build": "https://github.com/casxi-lab/koine.git",  # casxi-build, renamed koine (ADR-0054)
    "krepi": "https://github.com/casxi-lab/krepi.git",
    "kalyx": "https://github.com/casxi-lab/kalyx.git",
    "kosmo": "https://github.com/casxi-lab/kosmo.git",
    "kyto": "https://github.com/casxi-lab/kyto.git",
    "kamp": "https://github.com/casxi-lab/kamp.git",
    "krino": "https://github.com/casxi-lab/krino.git",
    "kyklo": "https://github.com/casxi-lab/kyklo.git",
    "casxi-cas": "https://github.com/erthoaers/casxi-cas.git",
    "casxi-system": "https://github.com/erthoaers/casxi-system.git",
}
COMMIT = re.compile(r"[0-9a-f]{40}")
KEEP_TARBALLS = 3
BATCH = 32 << 20  # bytes of files and patches one request carries, unpacked; a file that is larger has one of its own
WASTED = 4  # answers in one upload that bring it no further, before it counts as failed
REVIEW = Path("ledger") / "review" / "main.ts"  # the periodic review, in the site's directory
GIT_ENV = {"GIT_TERMINAL_PROMPT": "0", "LC_ALL": "C"}
GENERATE_TIMEOUT = 3 * 3600  # seconds; short of memory the extractor needs over an hour, and a killed run starts over
REVIEW_TIMEOUT = 3600  # seconds
REVIEW_EVERY = 3 * 3600  # seconds from the end of a review to the start of the next
REVIEW_POLL = 600  # seconds between two looks at the site while a review runs; launchd's interval
STAMP = "%Y-%m-%dT%H:%M:%SZ"
LEFT_LOCK = 900  # seconds; a lock of git's as old as that belongs to no git at work: a checkout is given as long
REAP_TIMEOUT = 30  # seconds to collect the output and exit of a command after its group got SIGKILL
STOP_SIGNALS = (signal.SIGTERM, signal.SIGINT, signal.SIGHUP, signal.SIGQUIT)


class PushError(Exception):
    """A failed run; `detail` is the failing command's whole output, `line` the line in it that states
    the error and `code` its exit, when there are."""

    def __init__(self, message, detail=None, line=None, code=None):
        super().__init__(message)
        self.detail, self.line, self.code = detail, line, code


class InvalidBundle(PushError):
    """A bundle the server would refuse, or one that is not of what the mirrors hold."""


class Stopped(BaseException):
    """The run got one of STOP_SIGNALS. A BaseException, so that no `except Exception` on the way
    (the failure record, the status report) holds it up."""

    def __init__(self, signum):
        super().__init__(signal.Signals(signum).name)
        self.signum = signum


# The commands being waited on (Popen objects, from any thread), and the stop signal once one came.
# Set operations are atomic under the GIL, so the signal handler, which runs in the main thread
# between two bytecodes, needs no lock (taking one the interrupted code holds would deadlock).
_RUNNING = set()
_STOP = {"signal": None, "spawning": False}


def kill_group(p):
    """SIGKILL the process group of `p`, which leads it (start_new_session). Only while `p` is not
    reaped: until then its id cannot be reused, so the group is still the command's."""
    if p.returncode is None:
        try:
            os.killpg(p.pid, signal.SIGKILL)
        except OSError:  # the group is gone already
            pass


def _text(value):
    """Output kept by TimeoutExpired: bytes on POSIX even with text=True."""
    if isinstance(value, bytes):
        return value.decode("utf-8", "replace")
    return value or ""


@contextlib.contextmanager
def starting():
    """For the start of a command and its entry in _RUNNING: a stop signal within the block raises nothing there (its
    caller raises Stopped once it knows the command), unless the start failed. A stop signal while starting raised
    nothing; if the start failed too, the stop must still end the run rather than the failure, which run_cmd turns into a
    PushError."""
    main = threading.current_thread() is threading.main_thread()
    try:
        if main:
            _STOP["spawning"] = True
        yield
    except BaseException as e:
        if _STOP["signal"] is not None and not isinstance(e, Stopped):
            raise Stopped(_STOP["signal"]) from e
        raise
    finally:
        if main:
            _STOP["spawning"] = False


def run_in_group(args, timeout, cwd=None, env=None, stdin=None, end=None):
    """subprocess.run(args, capture_output=True, text=True, timeout=timeout), with the command in a
    session and process group of its own. At the time limit the whole group gets SIGKILL and the
    TimeoutExpired raised carries the output written until then (`stdout`, `stderr`, as text); any
    other exception while it is waited on (KeyboardInterrupt, Stopped) kills the group too and is
    raised again. The command itself is reaped in every case. When starting the command fails
    (OSError) after a stop signal came, Stopped is raised instead, so the stop is not lost to a
    caller that handles the failure. `end`, when given, is called with the command in place of
    kill_group, also on a stop signal, which then does not kill the group by itself."""
    p = None
    try:
        with starting():
            p = subprocess.Popen(args, cwd=cwd, env=env, stdin=stdin, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                 text=True, start_new_session=True)
            if end is None:
                _RUNNING.add(p)
        if _STOP["signal"] is not None:  # it came while the command was started: `p` is known now
            raise Stopped(_STOP["signal"])
        try:
            out, err = p.communicate(timeout=timeout)
        except subprocess.TimeoutExpired:
            (end or kill_group)(p)
            try:
                out, err = p.communicate(timeout=REAP_TIMEOUT)
            except subprocess.TimeoutExpired as late:  # a process outside the group holds the pipes
                out, err = late.stdout, late.stderr
            raise subprocess.TimeoutExpired(args, timeout, output=_text(out), stderr=_text(err)) from None
    except BaseException:
        if p is not None:
            (end or kill_group)(p)
            try:
                p.wait(timeout=REAP_TIMEOUT)
            except subprocess.TimeoutExpired:
                pass  # still in an uninterruptible wait; it exits when that ends
        raise
    finally:
        if p is not None:
            _RUNNING.discard(p)
            for f in (p.stdout, p.stderr):
                if f is not None:
                    f.close()
    return subprocess.CompletedProcess(args, p.returncode, out, err)


def _on_stop_signal(signum, frame):
    """Kill the groups being waited on; raise Stopped in the main thread for the first signal (later
    ones only kill). While the main thread is starting a command, the raise waits until the command
    is in _RUNNING (run_in_group raises it then)."""
    first = _STOP["signal"] is None
    if first:
        _STOP["signal"] = signum
    for p in list(_RUNNING):
        kill_group(p)
    if first and not _STOP["spawning"]:
        raise Stopped(signum)


@contextlib.contextmanager
def stop_on_signals():
    """Within the block, STOP_SIGNALS raise Stopped after killing the commands' groups (main thread
    only; a signal that was ignored, as under nohup, stays ignored). The handlers are restored after."""
    if threading.current_thread() is not threading.main_thread():
        yield
        return
    _STOP["signal"] = None
    previous = {}
    try:
        for s in STOP_SIGNALS:
            if signal.getsignal(s) is not signal.SIG_IGN:
                previous[s] = signal.signal(s, _on_stop_signal)
        yield
    finally:
        for s, handler in previous.items():
            signal.signal(s, handler if handler is not None else signal.SIG_DFL)
        _STOP["signal"] = None


class ReviewThread:
    """A review (`run`, giving run_review's answer) in a thread of its own, so that the main thread
    goes on with the site. The thread only runs the command: `outcome` is for the main thread to keep.
    `then` is called when it ended."""

    def __init__(self, run, then=lambda: None):
        self.run, self.then, self.outcome, self.done = run, then, None, threading.Event()
        # A daemon: a command in an uninterruptible wait must not hold up the pusher's exit.
        self.thread = threading.Thread(target=self._work, name="ledger-review", daemon=True)

    def _work(self):
        try:
            self.outcome = self.run()
        except BaseException as e:  # noqa: BLE001 - it would be lost with the thread
            self.outcome = None, traceback.format_exc(), f"the review did not run to its end: {type(e).__name__}: {e}"
        finally:
            self.done.set()
            self.then()

    def ended(self, seconds):
        """Wait for the end at most `seconds`; a stop signal is raised in the wait (main thread)."""
        return self.done.wait(seconds)

    def abandon(self):
        """Kill the command and wait for the thread, for a pusher that leaves (a stop signal, an exception
        of its own): what the killed command answers is no result. More than once, as the command may
        just be starting. stop_on_signals forgets the signal after this, so the thread must be over."""
        deadline = time.monotonic() + REAP_TIMEOUT
        while not self.done.wait(0.1) and time.monotonic() < deadline:
            for p in list(_RUNNING):
                kill_group(p)


# The line that states an error (a JavaScript or Python exception, git's fatal:), which the last
# lines of a stack trace leave out.
ERROR_LINE = re.compile(r"\b\w*(Error|Exception)\b:|^\s*(error|fatal):", re.I)
MAX_ERROR = 300
ONE_RUN = "one-run"  # <state>/one-run: see Pusher.one_run
ANOTHER = "the server's bundle is another than the last one uploaded: what differs goes up whole"
WHOLE = "whole"  # <state>/whole: every upload is the whole bundle, as to a server that takes nothing else


def error_line(lines):
    return next((line.strip() for line in lines if ERROR_LINE.search(line)), None)


def parse_stamp(text):
    """The seconds since the epoch of a STAMP time, or None for anything else."""
    try:
        return calendar.timegm(time.strptime(text, STAMP))
    except (TypeError, ValueError):
        return None


def app_dir(checkout):
    """The site's directory in a checkout: its root (casxi-atlas, and koine commits imported from
    it) or `atlas/` (the koine repository after the import, casxi-build ADR-0054)."""
    checkout = Path(checkout)
    if (checkout / "package.json").is_file():
        return checkout
    if (checkout / "atlas" / "package.json").is_file():
        return checkout / "atlas"
    raise PushError(f"no package.json at the root or in atlas/ of {checkout}")


def repository_root(env=os.environ):
    return Path(env.get("REPOSITORY_ROOT") or Path(env.get("HOME") or Path.home()) / "Documents" / "Repository")


def volume_mounted(root):
    """Whether `root` resolves to an existing directory on a mounted volume other than the system disk."""
    real = Path(os.path.realpath(root))
    if not real.is_dir():
        return False
    p = real
    while not os.path.ismount(p) and p != p.parent:
        p = p.parent
    return str(p) not in ("/", "/System/Volumes/Data")


def read_token(env=os.environ, run=subprocess.run, platform=sys.platform):
    """The upload token: ATLAS_TOKEN_FILE, else the Keychain item TOKEN_ITEM."""
    path = env.get("ATLAS_TOKEN_FILE")
    if path:
        return Path(path).read_text().strip()
    if platform == "darwin":
        # Not run_in_group: `security` starts no process of its own, so killing it at the time limit
        # leaves nothing behind, and in the pusher's group it still gets a signal sent to that group.
        out = run(["security", "find-generic-password", "-s", TOKEN_ITEM, "-w"],
                  capture_output=True, text=True, timeout=30)
        if out.returncode == 0 and out.stdout.strip():
            return out.stdout.strip()
    raise PushError(f"no upload token: set ATLAS_TOKEN_FILE or add the Keychain item {TOKEN_ITEM!r}")


def default_state(root):
    """The state directory under `root`: projects/calculator/artifacts/atlas-pusher."""
    return Path(root) / "projects" / "calculator" / "artifacts" / STATE_DIR


def pack(root, manifest, out):
    """Write the bundle under `root` as a deterministic gzip tar to `out`; return (bytes, sha256).

    manifest.json comes first so the server checks the schema before anything else.
    """
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_name(out.name + ".part")
    pack_part(root, manifest["files"], sorted(manifest["files"]), {}, tmp, 9)
    with open(tmp, "rb") as f:
        os.fsync(f.fileno())
    os.replace(tmp, out)
    digest = hashlib.sha256()
    with open(out, "rb") as f:
        while chunk := f.read(1 << 20):
            digest.update(chunk)
    return out.stat().st_size, digest.hexdigest()


def pack_part(root, files, names, patches, out, level=6):
    """Write a gzip tar of the manifest under `root` and of the files `names` to `out`, each as its patch in `patches` or whole;
    return its size. Raises InvalidBundle when a whole file is not what the manifest says (`files`)."""
    root = Path(root)
    with open(out, "wb") as raw:
        with gzip.GzipFile(filename="", mode="wb", fileobj=raw, compresslevel=level, mtime=0) as gz:
            with tarfile.open(fileobj=gz, mode="w|", format=tarfile.USTAR_FORMAT) as tf:
                for name in [MANIFEST, *names]:
                    made = patches.get(name)
                    info = tarfile.TarInfo(name if made is None else name + PATCH)
                    info.mtime, info.mode, info.uid, info.gid, info.uname, info.gname = 0, 0o644, 0, 0, "", ""
                    with open(root / name, "rb") if made is None else io.BytesIO(made) as f:
                        info.size = f.seek(0, os.SEEK_END)
                        f.seek(0)
                        read = _Digested(f)
                        try:
                            tf.addfile(info, read)
                        except ValueError as e:  # the server takes no header but plain ustar's (bundle.py `reading`)
                            raise PushError(f"{info.name} has no place in a tar header: {e}") from None
                    if made is None and name != MANIFEST and read.digest.hexdigest() != files[name][1]:
                        raise InvalidBundle(f"{root / name} is not what its manifest says")
    return Path(out).stat().st_size


class _Digested:
    """Reads from `file` and keeps the digest of what was read."""

    def __init__(self, file):
        self.file, self.digest = file, hashlib.sha256()

    def read(self, n):
        data = self.file.read(n)
        self.digest.update(data)
        return data


def check_bundle(root, schema=SCHEMA, heads=None, known=None, each=lambda manifest, name, data: json.loads(data)):
    """Refuse a bundle the server would refuse, or one that is not what the mirrors hold.

    Returns the manifest. `heads` (key -> commit) are the mirrors that were read. The files `known` names with their size and
    SHA-256 are not read (read_dir); `each` reads the others, and raises ValueError for one that is not JSON.
    """
    def read(manifest, name, data):
        try:
            each(manifest, name, data)
        except ValueError as e:
            raise InvalidBundle(f"{name} is not JSON: {e}") from None

    try:
        manifest, _ = read_dir(root, schema, known, read)
    except Refused as e:
        raise InvalidBundle(f"invalid bundle in {root}: {e}") from None
    if not COMMIT.fullmatch(manifest.get("buildHead", "")):
        raise InvalidBundle("the bundle names no casxi-build commit")
    if heads is not None:
        check_heads(manifest, heads)
    return manifest


class Sent(collections.namedtuple("Sent", "root manifest sha")):
    """The bundle uploaded last, in <state>/work/sent/data: its manifest (parse_manifest) and the SHA-256 of that."""

    @property
    def files(self):
        return self.manifest["files"]

    def read(self, name):
        """The bytes of a file, or None when it is not there as it was uploaded."""
        try:
            data = (self.root / name).read_bytes()
        except OSError:
            return None
        return data if (len(data), hashlib.sha256(data).hexdigest()) == self.files.get(name) else None


# How an upload ended: the status and the answer, what the log and last-push.json say of it, and the bundle's manifest.
Done = collections.namedtuple("Done", "status reply how record manifest")


def check_heads(manifest, heads):
    """Refuse a bundle that is not of the mirrors' `heads` (key -> commit)."""
    read = {r["key"]: r["head"] for r in manifest.get("repos", [])}
    if read.get("casxi-build") != heads.get("casxi-build") or manifest.get("buildHead") != heads.get("casxi-build"):
        raise InvalidBundle("the bundle was not generated from the mirrored casxi-build head")
    for key, head in read.items():
        if heads.get(key) != head:
            raise InvalidBundle(f"the bundle read {key} at {head[:12]}, the mirror holds {str(heads.get(key))[:12]}")


# What a look at the server and the remotes gave: the server's answer, the generator's commit, the
# repositories' main heads and the tip of koine's export branch (None without one).
Seen = collections.namedtuple("Seen", "info generator remote ledger")
# What a generation or a review reads: the generator's commit and its site directory, the mirrors'
# main heads and the export's tip in koine's mirror.
Ready = collections.namedtuple("Ready", "generator atlas heads ledger")


class Round:
    """An automatic run: its token and the generator it was given, if any (`--generator`), with what
    its last look (`seen`) and its last fetch and checkout (`ready`) gave, and whether its own review
    has ended (`reviewed`)."""

    def __init__(self, token, given):
        self.token, self.given, self.seen, self.ready, self.reviewed = token, given, None, None, False


class Pusher:
    def __init__(self, server=None, state=None, root=None, sources=None, atlas_source=None,
                 verbose=False, out=sys.stdout, env=os.environ, review_every=REVIEW_EVERY,
                 review_poll=REVIEW_POLL, clock=time.time):
        self.root = Path(root) if root else repository_root(env)
        self.server = (server or env.get("ATLAS_SERVER") or DEFAULT_SERVER).rstrip("/")
        self.state = Path(state) if state else default_state(self.root)
        self.sources = dict(sources or SOURCES)
        self.atlas_source = atlas_source
        self.verbose, self.out, self.env = verbose, out, env
        self.review_every, self.review_poll, self.clock = review_every, review_poll, clock
        self.every = None  # seconds the server wants between the last upload and the next; None after a whole bundle

    # Plumbing -----------------------------------------------------------------------------

    def log(self, message):
        print(f"{time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())} {message}", file=self.out, flush=True)

    def run_cmd(self, args, cwd=None, timeout=900, env=None):
        """Run a command in its own process group (run_in_group); return its stdout. A time limit or
        a non-zero exit raises PushError with the output (at a time limit, what it wrote until then)."""
        try:
            p = run_in_group(args, timeout, cwd=cwd, env={**self.env, **GIT_ENV, **(env or {})})
        except subprocess.TimeoutExpired as e:
            command = ' '.join(str(a) for a in args)
            raise PushError(f"{args[0]} failed: {e}",
                            detail=f"$ {command}\n\n--- stdout until the time limit ---\n{e.stdout}\n"
                                   f"--- stderr until the time limit ---\n{e.stderr}") from None
        except OSError as e:
            raise PushError(f"{args[0]} failed: {e}") from None
        if p.returncode != 0:
            lines = (p.stderr or p.stdout).strip().splitlines()
            tail = lines[-5:]
            first = error_line(lines)
            shown = ([first] if first and first not in (t.strip() for t in tail) else []) + tail
            command = ' '.join(str(a) for a in args)
            raise PushError(f"{' '.join(str(a) for a in args[:3])} exited {p.returncode}: {' / '.join(shown)}",
                            detail=f"$ {command}\n\n--- stdout ---\n{p.stdout}\n--- stderr ---\n{p.stderr}",
                            line=first, code=p.returncode)
        return p.stdout

    def git(self, *args, cwd=None, timeout=900):
        return self.run_cmd(["git", *args], cwd=cwd, timeout=timeout)

    def volume_mounted(self):
        return volume_mounted(self.root)

    def request(self, token, data=b"", headers=None, length=None):
        """PUT /api/bundle; returns (status, JSON answer or None)."""
        h = {"Authorization": f"Bearer {token}", "User-Agent": "atlas-pusher", **(headers or {})}
        if length is not None:
            h["Content-Length"] = str(length)
        req = urllib.request.Request(self.server + "/api/bundle", data=data, headers=h, method="PUT")
        # HTTPException: an answer cut short or without a status line, which is no OSError.
        try:
            try:
                with urllib.request.urlopen(req, timeout=300) as r:
                    return r.status, json.loads(r.read() or b"null")
            except urllib.error.HTTPError as e:
                with e:
                    code, body = e.code, e.read()
        except (OSError, ValueError, http.client.HTTPException) as e:
            raise PushError(f"cannot reach {self.server}: {type(e).__name__ if not str(e) else e}") from None
        try:
            return code, json.loads(body or b"null")
        except ValueError:
            return code, None

    def probe(self, token):
        status, info = self.request(token)
        if status != 200 or not isinstance(info, dict):
            raise PushError(f"{self.server} answered {status} {(info or {}).get('error', '') if isinstance(info, dict) else ''}")
        return info

    # Sources ------------------------------------------------------------------------------

    def ls_remotes(self, url, *branches):
        """The tips of `branches`, None for one that is not there."""
        out = self.git("ls-remote", "--heads", url, *(f"refs/heads/{b}" for b in branches), timeout=120)
        tips = {ref: sha for sha, _, ref in (line.partition("\t") for line in out.splitlines()) if COMMIT.fullmatch(sha)}
        return [tips.get(f"refs/heads/{b}") for b in branches]

    def ls_remote(self, url, branch="main"):
        return self.ls_remotes(url, branch)[0]

    def remote_heads(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            futures = {key: ex.submit(self.ls_remote, url) for key, url in self.sources.items()}
            heads = {key: f.result() for key, f in futures.items()}
        if heads.get("casxi-build") is None:
            raise PushError("casxi-build has no main")
        return heads

    def sync_mirrors(self, heads, only=None):
        """Clone or fetch every source that has a main (of `heads`) into <state>/repos, or those of `only` and what is
        missing there; return the heads the mirrors hold."""
        repos = self.state / "repos"
        repos.mkdir(parents=True, exist_ok=True)
        for d in repos.iterdir():
            if d.name not in self.sources and d.is_dir():
                # No longer tracked (deleted upstream): a generator that still knows the key must
                # find it missing, not read a stale copy that check_bundle would then refuse.
                self.drop_mirror(d)
        mirrored = []
        for key, url in self.sources.items():
            d = repos / key
            if only is not None and key not in only and (d / ".git").is_dir():
                mirrored.append(key)
                continue
            if heads.get(key) is None:
                if d.exists():
                    self.drop_mirror(d)  # gone upstream: the extractor must not read a stale copy
                continue
            if not (d / ".git").is_dir():
                new = self.clone(url)
                self.drop_mirror(d)
                os.rename(new, d)
            else:
                self.drop_left_locks(d)
                if self.git("config", "--get", "remote.origin.url", cwd=d).strip() != url:
                    self.git("remote", "set-url", "origin", url, cwd=d)
                self.git("fetch", "--quiet", "--prune", "--tags", "origin", cwd=d, timeout=1800)
            mirrored.append(key)
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            return dict(zip(mirrored, ex.map(self.mirror_head, mirrored)))

    def clone(self, url):
        """A new clone of `url`, for its place in the state directory. A git that is killed while it clones leaves half a
        repository, at which every later run would fail (koine DD-570): here it is in nobody's way, and the next clone's
        start removes it."""
        new = self.state / "clone"
        if new.exists():
            shutil.rmtree(new)
        self.git("clone", "--quiet", "--no-checkout", url, str(new), timeout=1800)
        return new

    def drop_mirror(self, d):
        """Take away what is at `d`, before another is cloned there or for good. A resident generator, of this process or
        beside this run, still has the old one open, and finds no object in it: `mirrors_id` says so."""
        (self.state / "mirrors-id").write_text(os.urandom(8).hex() + "\n")
        if d.exists():
            shutil.rmtree(d)

    def drop_left_locks(self, d):
        """Take away the locks a git left in its repository `d` when it was killed, at a stop signal or its time limit
        (koine DD-569): every later one fails at them ("Unable to create …/index.lock: File exists"), run after run.
        <state>/lock is held, so no other run is at work here. A git that outlived its pusher (SIGKILL) or tidies up after
        a fetch may be, so a lock younger than LEFT_LOCK stays. Not those of objects/, which stop no fetch or checkout."""
        root = d / ".git"
        for at, dirs, files in os.walk(root):
            if Path(at) == root and "objects" in dirs:
                dirs.remove("objects")
            for f in (Path(at) / name for name in files if name.endswith(".lock")):
                try:
                    age = time.time() - f.stat().st_mtime
                    if age < LEFT_LOCK:
                        continue
                    f.unlink()
                except FileNotFoundError:  # its git ended just now
                    continue
                self.log(f"took away {f.relative_to(self.state)}, which a git that was killed left {age / 60:.0f} minutes ago")

    def mirrors_id(self):
        """Another one after each mirror that any run took away or cloned (None before the first)."""
        try:
            return (self.state / "mirrors-id").read_text()
        except FileNotFoundError:
            return None

    def mirror_head(self, key):
        return self.git("rev-parse", "refs/remotes/origin/main", cwd=self.state / "repos" / key).strip()

    def mirror_ledger(self):
        """The tip of koine's export branch in its mirror: what the extractor reads there (None without one)."""
        return self.git("for-each-ref", "--format=%(objectname)", "refs/remotes/origin/ledger",
                        cwd=self.state / "repos" / "casxi-build").strip() or None

    def default_atlas_source(self):
        try:
            url = self.git("config", "--get", "remote.origin.url", cwd=CHECKOUT).strip()
        except PushError:
            url = ""
        return url or str(CHECKOUT)

    # Generation ---------------------------------------------------------------------------

    def prepare_generator(self, commit):
        """The site directory of the pusher's own checkout at `commit`, with its locked dependencies. While a review
        runs from it (review.lock) it can only be given at the commit it is at."""
        d = self.state / "atlas"
        source = self.atlas_source or self.default_atlas_source()
        if not (d / ".git").is_dir():
            new = self.clone(source)
            shutil.rmtree(d, ignore_errors=True)
            os.rename(new, d)
        else:
            self.drop_left_locks(d)
            self.git("remote", "set-url", "origin", source, cwd=d)
            self.git("fetch", "--quiet", "--prune", "origin", cwd=d, timeout=1800)
        try:
            self.git("cat-file", "-e", f"{commit}^{{commit}}", cwd=d)
        except PushError:
            try:
                self.git("fetch", "--quiet", "origin", commit, cwd=d, timeout=600)
            except PushError:
                raise PushError(f"atlas {commit[:12]} is not in {source}") from None
        reviewing = self.lock("review.lock")
        if reviewing is not None:
            reviewing.close()  # none starts now: that takes <state>/lock, which this run holds
        elif self.git("rev-parse", "HEAD", cwd=d).strip() != commit:
            raise PushError(f"a review of the ledger runs from another commit of the checkout; atlas {commit[:12]} waits for its end")
        self.git("checkout", "--quiet", "--force", "--detach", commit, cwd=d)
        self.git("clean", "-ffdxq", "-e", "node_modules", "-e", ".cache", cwd=d)
        app = app_dir(d)
        lock = hashlib.sha256((app / "package-lock.json").read_bytes()).hexdigest()
        marker = app / "node_modules" / ".atlas-pusher-lock"
        if not marker.is_file() or marker.read_text().strip() != lock:
            self.log(f"npm ci for atlas {commit[:12]}")
            self.run_cmd(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=app, timeout=1800)
            marker.write_text(lock + "\n")
        return app

    def prepare(self, generator, remote, atlas=None):
        """Fetch the mirrors and check the generator out. `atlas`: its checkout, when a review is running
        from there, which is then left as it is."""
        heads = self.sync_mirrors(remote)
        return Ready(generator, atlas or self.prepare_generator(generator), heads, self.mirror_ledger())

    def generate(self, atlas_dir, out_dir, review=None):
        """Run the extractor of `atlas_dir` on the mirrors; the bundle lands in `out_dir` (named data).
        `review`: the periodic review's result file, whose diagnostics join the bundle's. The extractor
        reads the ledger's voided and leased ADR numbers itself at the mirrored main, as the CI entry passes
        them (its `readLedgerAdrs`; koine's DD-260, DD-265, DD-266), so `adr-numbering` takes them as held here too."""
        out_dir.parent.mkdir(parents=True, exist_ok=True)
        extra = ["--ledger-review", str(review)] if review else []
        self.run_cmd([str(atlas_dir / "node_modules" / ".bin" / "tsx"), "extractor/main.ts", "--out", str(out_dir), *extra],
                     cwd=atlas_dir, timeout=GENERATE_TIMEOUT, env={"CASXI_REPOS": str(self.state / "repos")})

    # The periodic review of the ledger -------------------------------------------------------

    def review_state(self):
        """What the last review read and when it ended: {"ledger": tip or None, "generator": commit,
        "file": name, "time": STAMP}, with "failed": its exit, or None, after one that did not run to
        its end; "file" is None, without a time, when the generator had no review."""
        try:
            value = json.loads((self.state / "review" / "state.json").read_text())
            return value if isinstance(value, dict) else {}
        except (OSError, ValueError):
            return {}

    def write_review_state(self, state):
        d = self.state / "review"
        d.mkdir(parents=True, exist_ok=True)
        (d / "state.json").write_text(json.dumps(state, indent=1) + "\n")

    def review_due(self, ledger, generator):
        """Whether the review runs: `ledger` (koine's export branch) or the generator is not what the last
        one read, or that one failed, and it ended at least `review_every` ago (or, by the clock, later
        than now). Without a last one, or one whose time is not known (a state written before it was
        kept), it runs. A generator without the review is asked again when either changes."""
        last = self.review_state()
        if "generator" not in last:
            return True
        changed = last.get("ledger") != ledger or last["generator"] != generator
        if last.get("file") is None:
            return changed
        ended = parse_stamp(last.get("time"))
        return ended is None or ((changed or "failed" in last) and not 0 <= self.clock() - ended < self.review_every)

    def has_review(self, at):
        """Whether the generator holds the review. An older one does not, and may not know
        `--ledger-review` either: it is given no result, and state.json says so (`file` None)."""
        if (at.atlas / REVIEW).is_file():
            return True
        state = {"ledger": at.ledger, "generator": at.generator, "file": None}
        if self.review_state() != state:
            self.log(f"the generator {at.generator[:12]} has no periodic review of the ledger")
            self.write_review_state(state)
        return False

    def kept_review(self):
        """The result file of the last review, to hand the extractor, or None. Without state.json (deleted
        to have a review at once) the file still counts."""
        name = self.review_state().get("file", "review.json")
        return self.state / "review" / name if name and (self.state / "review" / name).is_file() else None

    def drop_review(self, due):
        """Forget the last review's result file, which the extractor refused; with `due` also what it read, so
        that the review is due at once."""
        for path in (self.kept_review(), self.state / "review" / "state.json" if due else None):
            if path is not None:
                path.unlink(missing_ok=True)

    def review_digest(self):
        """The SHA-256 of kept_review(), or None. Only the main thread writes that file, so it is the one
        a generation started next reads."""
        kept = self.kept_review()
        return hashlib.sha256(kept.read_bytes()).hexdigest() if kept else None

    def run_review(self, atlas_dir, out, main, ledger):
        """`ledger/review/main.ts --repo <mirror> --out <out> --main <main> [--ledger <ledger>]` of the
        generator, in its own process group (run_in_group); returns its exit code and output. The two
        commits are named, so that a fetch while it runs does not change what it reads. At the time limit
        the code is None, the error output is the one line saying so, and the output holds what the review
        wrote until then (its stderr after a marker line, so that the error line stays the time limit's)."""
        args = [str(atlas_dir / "node_modules" / ".bin" / "tsx"), str(REVIEW), "--repo", str(self.state / "repos" / "casxi-build"),
                "--out", str(out), "--main", main, *(["--ledger", ledger] if ledger else [])]
        try:
            p = run_in_group(args, REVIEW_TIMEOUT, cwd=atlas_dir, env={**self.env, **GIT_ENV})
        except subprocess.TimeoutExpired as e:
            partial = e.stdout + (f"\n--- stderr until the time limit ---\n{e.stderr}" if e.stderr else "")
            return None, partial, f"the review did not run to its end: {e}"
        except OSError as e:
            return None, "", f"the review did not run to its end: {e}"
        return p.returncode, p.stdout, p.stderr

    def review_thread(self, at, then=lambda: None):
        """The review of what `at` holds, not started; store_review keeps its outcome. `then` is called when it ended."""
        part = self.state / "review" / "review.json.part"
        part.parent.mkdir(parents=True, exist_ok=True)
        part.unlink(missing_ok=True)
        return ReviewThread(lambda: self.run_review(at.atlas, part, at.heads["casxi-build"], at.ledger), then)

    def store_review(self, at, code, out, err):
        """Keep the outcome of the review of `at`: review.json, for the generations from now on, and
        state.json.

        Exit 0 or 1 (error diagnostics) both give the review's result. Any other exit (or none) gives a
        result of one error `ledger-review-failed` saying why, so /quality shows the failure (review 1,
        low 2); the whole output is kept in review/last-failure.log. A failed review (`failed` in
        state.json) runs again once `review_every` passed, so a passing failure does not stay."""
        d = self.state / "review"
        part = d / "review.json.part"
        state = {"ledger": at.ledger, "generator": at.generator, "file": "review.json",
                 "time": time.strftime(STAMP, time.gmtime(self.clock()))}
        if code not in (0, 1) or not part.is_file():
            lines = (err or out).strip().splitlines()
            why = error_line(lines) or " / ".join(line.strip() for line in lines[-3:]) or "no output"
            message = "".join(c if c.isprintable() else " " for c in
                              f"the periodic review (ledger/review/main.ts of {at.generator[:12]}) on the export "
                              f"{str(at.ledger)[:12]} exited {code}: {why}")[:MAX_ERROR + 200]
            # `failed` is there for every failure, None for one without an exit: the extractor tells by the key.
            part.write_text(json.dumps({"ledger": at.ledger, "generator": at.generator, "failed": code, "diagnostics": [
                {"level": "error", "code": "ledger-review-failed", "message": message}]}, indent=1) + "\n")
            (d / "last-failure.log").write_text(f"exit {code}\n--- stdout ---\n{out}\n--- stderr ---\n{err}")
            state["failed"] = code
            self.log(f"ledger review at {str(at.ledger)[:12]}: FAILED {message}")
        else:
            summary = (out.strip().splitlines() or [""])[-1]
            self.log(f"ledger review at {str(at.ledger)[:12]}: exit {code} {summary[:300]}")
        os.replace(part, d / "review.json")
        self.write_review_state(state)

    # Runs ---------------------------------------------------------------------------------

    def one_run(self):
        """Whether <state>/one-run is there. Then the command without an option, which launchd starts, does one run as with
        `--once`, for which nothing of resident.py is loaded, and a resident pusher ends."""
        return (self.state / ONE_RUN).exists()

    def lock(self, name="lock"):
        """The lock <state>/<name>, held until it is closed; None when another holds it."""
        self.state.mkdir(parents=True, exist_ok=True)
        f = open(self.state / name, "w")
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            f.close()
            return None
        return f

    @staticmethod
    def up_to_date(info, heads, generator):
        """Whether the served bundle came from `generator` and the current heads of every tracked
        repository it read. A repository the generator did not read cannot change its output, so
        it is not compared (otherwise one it ignores would regenerate on every run)."""
        cur = info.get("current")
        if not cur or cur.get("generator") != generator:
            return False
        served = {r["key"]: r["head"] for r in cur.get("repos") or []}
        if served.get("casxi-build") is None:
            return False
        return all(heads.get(key) == head for key, head in served.items() if key in heads)

    def carried(self, info, ledger):
        """Whether the served bundle was generated with this export of the ledger and the review result kept
        now, by last-push.json. When that is not about the served bundle, or does not say (an upload with
        `--bundle`, or one before the two were kept), they count as changed: the next upload says it."""
        last = self.last_push()
        if last.get("bundle") is None or last["bundle"] != (info.get("current") or {}).get("id"):
            return False
        return "ledger" in last and last["ledger"] == ledger and "review" in last and last["review"] == self.review_digest()

    def run(self, dry_run=None, bundle=None, generator=None, force=False):
        """One run; returns the exit code. `dry_run` is the tarball path ('' for the default)."""
        if not self.volume_mounted():
            return 0
        held = self.lock()
        if held is None:
            self.log("another pusher run holds the lock")
            return 0
        automatic = dry_run is None and bundle is None
        try:
            with stop_on_signals():
                try:
                    code = self._run(dry_run, bundle, generator, force)
                except (PushError, OSError) as e:
                    self.log(f"FAILED {e}")
                    if automatic:
                        self.record_failure(e)
                    return 1
                else:
                    if automatic and code == 0:
                        self.record_success()
                    return code
        except Stopped as e:
            # Not a failure of the run: nothing is counted or reported, and the next run starts over.
            self.log(f"stopped by {e}; killed the commands it was waiting on")
            return 128 + e.signum
        finally:
            held.close()

    # Failures in a row ----------------------------------------------------------------------

    def read_failures(self):
        try:
            value = json.loads((self.state / "failures.json").read_text())
            return value if isinstance(value, dict) else {}
        except (OSError, ValueError):
            return {}

    def record_failure(self, error):
        """Count it, keep the whole output and report it; never raises."""
        try:
            before = self.read_failures()
            failures = int(before.get("failures") or 0) + 1
            stamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            message = getattr(error, "line", None) or str(error)
            status = {"failures": failures, "since": (before.get("since") if failures > 1 else None) or stamp,
                      "lastError": "".join(c if c.isprintable() else " " for c in message)[:MAX_ERROR]}
            self.state.mkdir(parents=True, exist_ok=True)
            (self.state / "failures.json").write_text(json.dumps(status, indent=1) + "\n")
            (self.state / "last-failure.log").write_text(
                f"{stamp} FAILED {error}\n\n{getattr(error, 'detail', None) or ''}".rstrip() + "\n")
            self.report(status)
        except Exception as e:  # noqa: BLE001 - the run already failed; say why the record did too
            self.log(f"could not record the failure: {e}")

    def record_success(self):
        """After failures, report zero; the count is kept until the server has it."""
        if not (self.state / "failures.json").exists():
            return
        try:
            status = {"failures": 0, "since": None, "lastError": None}
            (self.state / "failures.json").write_text(json.dumps(status, indent=1) + "\n")
            if self.report(status):
                (self.state / "failures.json").unlink()
        except Exception as e:  # noqa: BLE001
            self.log(f"could not record the success: {e}")

    def report(self, status):
        try:
            body = json.dumps(status).encode()
            code, reply = self.request(read_token(self.env), body,
                                       {"Content-Type": "application/json", "X-Atlas-Report": "pusher-status"},
                                       len(body))
        except PushError as e:
            self.log(f"status report failed: {e}")
            return False
        if code != 200:
            self.log(f"status report refused: {code} {(reply or {}).get('error', '') if isinstance(reply, dict) else ''}")
            return False
        return True

    def _run(self, dry_run, bundle, generator, force):
        if dry_run is None and bundle is None:
            return self._automatic(Round(read_token(self.env), generator), force)
        token, schema = None, SCHEMA
        if dry_run is None:
            token = read_token(self.env)
            schema = self.probe(token).get("schema")
        if bundle is not None:
            # A bundle made elsewhere: its generator is unknown unless given, and so is what it read of
            # the ledger, so the next automatic run regenerates with the server's commit.
            return self.deliver(Path(bundle), schema, None, generator, token, dry_run)
        generator = self.checked_generator(generator or self.git("rev-parse", "HEAD", cwd=CHECKOUT).strip())
        at = self.prepare(generator, self.remote_heads())
        # A manual run reviews nothing; it takes the last result along, as an automatic one does.
        root = self.generate_from(at, self.kept_review() if (at.atlas / REVIEW).is_file() else None)
        return self.deliver(root, schema, at.heads, generator, token, dry_run)

    def _automatic(self, r, force):
        """The site first, then the review of the ledger when it is due, beside which the site is kept up
        to date (koine DD-506). Returns 1 when the last update failed (counted by `attempt`), else 0."""
        code = self.attempt(r, force)
        at = r.ready
        # Without `at` the site needed nothing and no review is due. After an update that failed the site comes first
        # again, in the next run: the review's result reaches it with an update only, and where memory is short the
        # review would slow the next try down.
        if code or at is None or not self.review_due(at.ledger, at.generator) or not self.has_review(at):
            return code
        reviewing = self.lock("review.lock")
        if reviewing is None:  # a resident pusher's review: it is that one's to keep
            return code
        try:
            review = self.review_thread(at)
            try:
                review.thread.start()
                while not review.ended(self.review_poll):
                    self.attempt(r, reviewing=at)
            except BaseException:
                review.abandon()
                raise
            self.store_review(at, *review.outcome)
        finally:
            reviewing.close()
        r.reviewed = True
        return self.attempt(r)

    def attempt(self, r, force=False, reviewing=None):
        """One update of the site in an automatic run. A failure is counted and reported here, and the run
        goes on; returns 1 for it, else 0."""
        try:
            if self.update(r, force, reviewing):
                self.record_success()
        except (PushError, OSError) as e:
            self.log(f"FAILED {e}")
            self.record_failure(e)
            return 1
        return 0

    def update(self, r, force=False, reviewing=None):
        """Generate and upload when something the site shows changed: a repository's main, the generator,
        the ledger's export or the result of its review. `reviewing`: the Ready a review is running on,
        whose checkout must stay as it is; returns False when the update has to wait for that review
        because the server's commit is another now, else True."""
        r.seen = seen = self.look(r.token, r.given)
        if not force and self.up_to_date(seen.info, seen.remote, seen.generator) and self.carried(seen.info, seen.ledger):
            if self.verbose:
                self.log(f"up to date: casxi-build {seen.remote['casxi-build'][:12]}, generator {seen.generator[:12]}")
            if reviewing is None and self.review_due(seen.ledger, seen.generator):
                r.ready = self.prepare(seen.generator, seen.remote)  # what the review reads; its failure is this update's
            return True
        if reviewing is not None and seen.generator != reviewing.generator:
            self.log(f"the server's commit is {seen.generator[:12]} now; the site is updated when the review "
                     f"running from atlas {reviewing.generator[:12]} ends")
            return False
        r.ready = at = self.prepare(seen.generator, seen.remote, reviewing.atlas if reviewing is not None else None)
        root, carries = self.make(at, r.reviewed)
        self.deliver(root, seen.info.get("schema"), at.heads, at.generator, r.token, carries=carries)
        return True

    def make(self, at, reviewed, generate=None):
        """The bundle of what `at` holds (generate_from), with the kept result of the review: its directory, and what
        last-push.json says of the ledger beside its upload (`carries`). `reviewed`: whether this pusher's own review
        wrote that result, with this generator."""
        review = self.kept_review() if self.has_review(at) else None
        carries = {"ledger": at.ledger, "review": self.review_digest()}  # read before the extractor reads them
        try:
            root = self.generate_from(at, review, generate)
        except PushError as e:
            if review is None or e.code != 2:
                raise
            # A usage error: another generator may refuse the file an earlier one wrote, or the file is damaged. The site
            # does not wait for the next review to replace it.
            self.log(f"the extractor refused the kept result of the review; generating without it: {e.line or e}")
            root = self.generate_from(at, None, generate)
            # A result this run's own review just wrote would only be written again: the next review keeps its interval.
            self.drop_review(due=not reviewed)
            carries["review"] = None
        return root, carries

    @staticmethod
    def checked_generator(generator):
        if not COMMIT.fullmatch(generator or ""):
            raise PushError(f"the generator {generator!r} is not an atlas commit; give --generator")
        return generator

    def look(self, token, given):
        """Ask the server and the remotes what there is now; `given` is `--generator`."""
        info = self.probe(token)
        generator = self.checked_generator(given or info.get("commit"))
        return Seen(info, generator, self.remote_heads(), self.ls_remote(self.sources["casxi-build"], "ledger"))

    def generate_from(self, at, review, generate=None):
        """Make the bundle of what `at` holds beside the last one, by `generate` (the resident pusher's) or the one-off
        command, and put it in <state>/work/data when it is whole and of the mirrors' heads. On any failure the last one
        stays there."""
        new = self.state / "work" / "next" / "data"
        if generate is None:
            self.log(f"generating with atlas {at.generator[:12]} from casxi-build {at.heads['casxi-build'][:12]}")
        (generate or self.generate)(at.atlas, new, review)
        try:
            check_heads(json.loads((new / MANIFEST).read_text()), at.heads)
        except (OSError, ValueError, LookupError, TypeError, AttributeError) as e:  # no manifest, or not one
            raise InvalidBundle(f"invalid bundle in {new}: {type(e).__name__}: {e}") from None
        return self.put_in_place(new)

    def put_in_place(self, new):
        """Move the bundle `new` to work/data and the one there to work/last. work/data stays a directory of files, not a
        link: others copy it. Stopped between the two moves, it is missing until the next bundle."""
        data, last = self.state / "work" / "data", self.state / "work" / "last" / "data"
        shutil.rmtree(last, ignore_errors=True)
        last.parent.mkdir(parents=True, exist_ok=True)
        if data.exists():
            os.rename(data, last)
        os.rename(new, data)
        return data

    def deliver(self, root, schema, heads, generator, token, dry_run=None, carries=None):
        """Check the bundle in `root` and upload it, or, in a dry run, pack it whole and leave the tarball.
        `carries`: what last-push.json says of the ledger beside the upload (carried)."""
        root, stamp = Path(root), time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
        if dry_run is not None:
            manifest = check_bundle(root, schema, heads)
            target = Path(dry_run) if dry_run else self.state / "dry-run" / f"{stamp}-{manifest['buildHead'][:12]}.tar.gz"
            size, sha = pack(root, manifest, target)
            self.log(f"dry run: wrote {target} ({self.summary(manifest)}, tarball {size} bytes sha256 {sha[:16]})")
            return 0
        done = None
        for _ in range(2):
            # Asked each time: another image, an upload whose answer was lost or a bundle made current by hand shows here.
            info = self.probe(token)
            if "patch" not in info or (self.state / WHOLE).exists():
                break
            done = self.upload_parts(root, schema, heads, generator, token, info, carries)
            if done is not None:
                break
            self.log("the server did not know what a part of a bundle is: asking it again")
        if done is None:
            done = self.upload_whole(root, schema, heads, generator, token, stamp)
        manifest, reply = done.manifest, done.reply
        self.every = None if "tarball" in done.record else reply.get("patch", {}).get("every")
        current, volume = (reply.get("current") or {}).get("id"), reply.get("volume")
        share = 100 * sum(size for size, _ in manifest["files"].values()) / MAX_UNPACKED
        if not (volume and volume["bytes"]):  # an older server, or a file system that does not say
            volume = None
        used = 100 * (1 - volume["free"] / volume["bytes"]) if volume else 0
        self.log(f"uploaded: {'stored' if done.status == 201 else 'unchanged'} {current} ({self.summary(manifest)}, {done.how}; "
                 f"{share:.0f}% of the size a bundle may have{f', the volume {used:.0f}% full' if volume else ''})")
        if max(share, used) > 50:
            self.log(f"more than half: the bundle has {share:.0f}% of the {MAX_UNPACKED >> 20} MiB it may have, and the server's "
                     f"volume is {used:.0f}% full (deploy/README.md, item 19)")
        record = {"time": stamp, "server": self.server, "bundle": current, "seq": reply.get("seq"), "generator": generator,
                  "buildHead": manifest["buildHead"], "repos": manifest.get("repos", []), "every": self.every, **done.record, **(carries or {})}
        part = self.state / "last-push.json.part"
        part.write_text(json.dumps(record, indent=1) + "\n")
        os.replace(part, self.state / "last-push.json")
        self.keep_sent(root, manifest)
        return 0

    @staticmethod
    def summary(manifest):
        return (f"casxi-build {manifest['buildHead'][:12]}, {len(manifest['files'])} files, "
                f"{sum(size for size, _ in manifest['files'].values())} bytes")

    def upload_whole(self, root, schema, heads, generator, token, stamp):
        """Upload the bundle as one tarball, and keep that beside the last ones."""
        manifest = check_bundle(root, schema, heads)
        target = self.state / "bundles" / f"{stamp}-{manifest['buildHead'][:12]}.tar.gz"
        size, sha = pack(root, manifest, target)
        with open(target, "rb") as f:
            status, reply = self.request(token, f, self.upload_headers(generator), size)
        if status not in (200, 201) or not isinstance(reply, dict):
            raise self.refused(status, reply)
        for old in sorted((self.state / "bundles").glob("*.tar.gz"))[:-KEEP_TARBALLS]:
            old.unlink()
        return Done(status, reply, f"tarball {size} bytes sha256 {sha[:16]}",
                    {"tarball": str(target), "bytes": size, "sha256": sha}, manifest)

    @staticmethod
    def upload_headers(generator):
        return {"Content-Type": "application/gzip", **({"X-Atlas-Generator": generator} if COMMIT.fullmatch(generator or "") else {})}

    @staticmethod
    def refused(status, reply):
        return PushError(f"upload refused: {status} {reply.get('error', '') if isinstance(reply, dict) else ''}")

    def upload_parts(self, root, schema, heads, generator, token, info, carries):
        """Upload what is not the same in the server's current bundle (`info`: its answer to a probe). Returns None when the
        server turns out to be one that takes whole bundles alone."""
        sent, server = self.sent(), (info.get("current") or {}).get("manifest")
        last, patches = sent if sent is not None and sent.sha == server else None, {}

        def compare(manifest, name, data):
            old = last.read(name) if last is not None else None
            made = patch.make(name, old, data, self.moved(last, manifest, carries) if old is not None else ())
            if made is not None and len(Path(name + PATCH).name) <= tarfile.LENGTH_NAME:  # else its name has no place in a tar header
                patches[name] = made

        manifest = check_bundle(root, schema, heads, sent.files if sent is not None else None, compare)
        files, sha = manifest["files"], hashlib.sha256((root / MANIFEST).read_bytes()).hexdigest()
        if sha == server and self.upload_headers(generator).get("X-Atlas-Generator") == info["current"].get("generator"):
            return Done(200, info, "it was there already", {"bytes": 0}, manifest)  # the answer to the last upload was lost
        if sent is not None and server not in (None, sent.sha):
            self.log(ANOTHER)
        base, seq, todo = server, info["seq"] + 1, None
        if last is not None:
            todo = [name for name, listed in files.items() if last.files.get(name) != listed]
        if todo is not None and len(self.batch(todo, files, patches)) < len(todo):
            todo = None  # some of it may be there, when an earlier upload broke off: the server says what is missing
        size, requests, whole, patched, wasted = 0, 0, 0, 0, 0
        while True:
            names = self.batch(todo or [], files, patches)
            status, reply, body = self.put_part(token, root, files, names, patches, base, seq, generator)
            size, requests = size + body, requests + 1
            came = [name for name in names if name in patches]
            whole, patched = whole + len(names) - len(came), patched + len(came)
            if status in (200, 201) and isinstance(reply, dict):
                how = f"{whole} files and {patched} patches, {size} bytes in {requests} request{'s' if requests > 1 else ''}"
                return Done(status, reply, how, {"bytes": size}, manifest)
            if not isinstance(reply, dict) or "patch" not in reply:
                if status in (400, 422):
                    return None
                raise self.refused(status, reply)
            before = todo
            if status == 202:
                todo = reply["missing"]
            elif status == 409 and "files" in reply:
                self.log(ANOTHER)
                base, seq, patches = (reply["current"] or {}).get("manifest"), reply["seq"] + 1, {}
                todo = [name for name, (_, listed) in files.items() if reply["files"].get(name) != listed]
            elif status == 422 and set(came) & set(reply.get("files", [])):
                self.log(f"the server cannot make {', '.join(reply['files'][:5])} of its patch: it goes up whole")
                patches = {name: made for name, made in patches.items() if name not in reply["files"]}
                todo = reply["missing"]
            else:
                raise self.refused(status, reply)
            if status == 202 and (before is None or len(todo) < len(before)):
                continue
            wasted += 1
            if wasted > WASTED:
                raise PushError(f"the upload comes no further: {len(todo)} files are missing after {requests} requests")

    @staticmethod
    def batch(names, files, patches):
        """Those of `names` that go into the next request."""
        out, size = [], 0
        for name in names:
            more = len(patches[name]) if name in patches else files[name][0]
            if not out or size + more <= BATCH:
                out.append(name)
                size += more
        return out

    def put_part(self, token, root, files, names, patches, base, seq, generator):
        """One request of an upload in parts: the status, the answer and the size of the body."""
        out = self.state / "work" / "part.tar.gz"
        out.parent.mkdir(parents=True, exist_ok=True)
        try:
            size = pack_part(root, files, names, patches, out)
            if size > MAX_PART:
                raise PushError(f"{', '.join(names[:5])}: {size} bytes compressed, and a request has at most {MAX_PART >> 20} MiB")
            headers = {**self.upload_headers(generator), "X-Atlas-Base": base or "none", "X-Atlas-Seq": str(seq)}
            with open(out, "rb") as f:
                return *self.request(token, f, headers, size), size
        finally:
            out.unlink(missing_ok=True)

    def moved(self, last, manifest, carries):
        """The commits that are others in the bundle of `manifest` than in the last one, as pairs: the repositories' heads, and
        the tip of koine's export, which its tasks name."""
        old, new = ({r["key"]: r["head"] for r in m.get("repos", [])} for m in (last.manifest, manifest))
        old["ledger"], new["ledger"] = self.last_push().get("ledger"), (carries or {}).get("ledger")
        return [(old[key], head) for key, head in new.items() if COMMIT.fullmatch(old.get(key) or "") and COMMIT.fullmatch(head or "")]

    def last_push(self):
        try:
            last = json.loads((self.state / "last-push.json").read_text())
        except (OSError, ValueError):
            return {}
        return last if isinstance(last, dict) else {}

    def sent(self):
        """The bundle uploaded last (Sent), or None without one."""
        root = self.state / "work" / "sent" / "data"
        try:
            data = (root / MANIFEST).read_bytes()
            return Sent(root, parse_manifest(data), hashlib.sha256(data).hexdigest())
        except (OSError, Refused):
            return None

    def keep_sent(self, root, manifest):
        """Keep the bundle in `root`, which the server has now, in work/sent/data: what the next patches are made from. Its files
        are links: the writer puts a new file in the place of an old one and changes none (extractor/write.ts)."""
        new, kept = (self.state / "work" / "sent" / name for name in ("next", "data"))
        shutil.rmtree(new, ignore_errors=True)
        for name in [MANIFEST, *manifest["files"]]:
            (new / name).parent.mkdir(parents=True, exist_ok=True)
            try:
                os.link(root / name, new / name)
            except OSError:  # on another file system (--bundle)
                shutil.copyfile(root / name, new / name)
        shutil.rmtree(kept, ignore_errors=True)
        os.rename(new, kept)

    def compare(self, token):
        """Have the server read the files of its bundle from its volume again, and send it those once more that are not as they
        were uploaded."""
        sent = self.sent()
        if sent is None:
            return
        status, reply = self.request(token, headers={"X-Atlas-Compare": sent.sha})
        if status == 409 or (status == 200 and "files" not in (reply or {})):
            return  # another bundle, which the next upload replaces, or an older server
        if status != 200:
            raise PushError(f"the server did not read its files again: {status} {(reply or {}).get('error', '')}")
        has, generator = reply["files"], reply["current"].get("generator")
        wrong = [name for name, (_, sha) in sent.files.items() if has.get(name) != sha]
        if not wrong and has.get(MANIFEST) == sent.sha:
            self.log(f"compared: the server has its {len(sent.files)} files as they were uploaded")
            return
        todo = wrong
        while True:  # a damaged manifest alone goes with an empty batch
            names = self.batch(todo, sent.files, {})
            status, reply, _ = self.put_part(token, sent.root, sent.files, names, {}, sent.sha, reply["seq"], generator)
            if status != 200 or "mended" not in reply:
                raise self.refused(status, reply)
            todo = [name for name in todo if name not in names]
            if not todo:
                break
        self.log(f"compared: the server's volume did not have {', '.join(wrong[:5]) or MANIFEST} as uploaded; {len(wrong) or 1} file(s) sent again")

    def status(self):
        print(json.dumps(self.probe(read_token(self.env)), indent=1, ensure_ascii=False), file=self.out)
        return 0

    def activate(self, bundle_id):
        status, reply = self.request(read_token(self.env), b"", {"X-Atlas-Activate": bundle_id})
        print(json.dumps(reply, indent=1, ensure_ascii=False), file=self.out)
        return 0 if status == 200 else 1

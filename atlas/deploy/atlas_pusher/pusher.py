"""Regenerate the atlas data bundle on a Mac and upload it to the server.

One run (the launchd agent starts one every 10 minutes):

1. Exit quietly unless the Repository volume is mounted: REPOSITORY_ROOT (default
   ~/Documents/Repository) must resolve onto a mounted volume, not the system disk.
2. Ask the server for its build commit, schema and current bundle (an empty PUT with the token).
3. `git ls-remote` casxi-build and the component repositories. If every `main` head and the
   server's commit equal what the served bundle was generated from, stop.
4. Fetch into the pusher's own mirror clones (<state>/repos/<key>), never the shared checkouts or
   worktrees, and remove the mirrors of repositories no longer in SOURCES; check out the server's commit in the pusher's own clone of the
   atlas source (<state>/atlas) and run its extractor there with CASXI_REPOS=<state>/repos. The
   source is casxi-atlas or, since casxi-build ADR-0054, the koine repository with the site in
   `atlas/`; app_dir() finds the site's directory at each commit.
   When koine's export branch `ledger` moved since the last review (or the generator changed), first
   run the periodic review of the ledger (`ledger/review/main.ts` of that checkout, koine/0.3/A05/T01
   D4) on the mirror; its result file goes to the extractor (`--ledger-review`), so its diagnostics
   are in the bundle and on /quality (OD-D279 question 4). Without a new export the last result is
   given again. A review that cannot run (an exit other than 0 and 1) gives one error
   `ledger-review-failed` instead, and the run goes on; it runs again in the next run that
   generates anyway.
5. Check the bundle as the server will (atlas_server.bundle.read_dir), parse every file as JSON and
   compare its repository heads with the mirrors. A bundle that fails is never uploaded.
6. Pack a deterministic tar.gz (fixed order, times, owners and modes) and PUT it with the token
   from ATLAS_TOKEN_FILE or the Keychain item `atlas-upload`.

The state directory defaults to <root>/projects/calculator/artifacts/atlas-pusher.

A failed run changes nothing on the server's bundles; the next run tries again. A failed automatic
run adds one to <state>/failures.json, keeps the failing command's whole output in
<state>/last-failure.log and reports the count, the first failure's time and the error line to
the server (PUT with `X-Atlas-Report: pusher-status`), where the site shows a banner after a few
failures in a row; the next successful run reports zero.

Every command the pusher waits on (git, npm, the extractor and the review through tsx) runs in a
session and process group of its own (run_in_group). At its time limit, and on any exception while
it is waited on, the whole group gets SIGKILL, so the node process tsx starts goes with it: killing
tsx alone left that process running with ppid 1 and still writing work/data, and SIGTERM does not
stop it (tsx's child only forwards the signal to its parent). Since those groups no longer receive
a signal sent to the pusher's own group, a run that gets SIGTERM, SIGINT, SIGHUP or SIGQUIT
(launchctl bootout, logout, Ctrl-C, Ctrl-\\) kills the groups it is waiting on, logs the signal and
exits 128 + its number; it is not counted as a failure (koine DD-315).
"""

import concurrent.futures
import contextlib
import fcntl
import gzip
import hashlib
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
import urllib.error
import urllib.request
from pathlib import Path

DEPLOY_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(DEPLOY_DIR))  # atlas_server.bundle holds the rules both sides apply

from atlas_server.bundle import MANIFEST, SCHEMA, Refused, read_dir  # noqa: E402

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
REVIEW = Path("ledger") / "review" / "main.ts"  # the periodic review, in the site's directory
GIT_ENV = {"GIT_TERMINAL_PROMPT": "0", "LC_ALL": "C"}
REVIEW_TIMEOUT = 3600  # seconds; the extractor has the same limit (generate)
REAP_TIMEOUT = 30  # seconds to collect the output and exit of a command after its group got SIGKILL
STOP_SIGNALS = (signal.SIGTERM, signal.SIGINT, signal.SIGHUP, signal.SIGQUIT)


class PushError(Exception):
    """A failed run; `detail` is the failing command's whole output and `line` the line in it that
    states the error, when there are."""

    def __init__(self, message, detail=None, line=None):
        super().__init__(message)
        self.detail, self.line = detail, line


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


def run_in_group(args, timeout, cwd=None, env=None):
    """subprocess.run(args, capture_output=True, text=True, timeout=timeout), with the command in a
    session and process group of its own. At the time limit the whole group gets SIGKILL and the
    TimeoutExpired raised carries the output written until then (`stdout`, `stderr`, as text); any
    other exception while it is waited on (KeyboardInterrupt, Stopped) kills the group too and is
    raised again. The command itself is reaped in every case. When starting the command fails
    (OSError) after a stop signal came, Stopped is raised instead, so the stop is not lost to a
    caller that handles the failure."""
    p = None
    main = threading.current_thread() is threading.main_thread()
    try:
        if main:
            _STOP["spawning"] = True  # a stop signal now is raised below, once `p` is known
        try:
            p = subprocess.Popen(args, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                 text=True, start_new_session=True)
            _RUNNING.add(p)
        except BaseException as e:
            # A stop signal while starting raised nothing (above); if the start failed too, the stop
            # must still end the run rather than the failure, which run_cmd turns into a PushError.
            if _STOP["signal"] is not None and not isinstance(e, Stopped):
                raise Stopped(_STOP["signal"]) from e
            raise
        finally:
            if main:
                _STOP["spawning"] = False
        if _STOP["signal"] is not None:
            raise Stopped(_STOP["signal"])
        try:
            out, err = p.communicate(timeout=timeout)
        except subprocess.TimeoutExpired:
            kill_group(p)
            try:
                out, err = p.communicate(timeout=REAP_TIMEOUT)
            except subprocess.TimeoutExpired as late:  # a process outside the group holds the pipes
                out, err = late.stdout, late.stderr
            raise subprocess.TimeoutExpired(args, timeout, output=_text(out), stderr=_text(err)) from None
    except BaseException:
        if p is not None:
            kill_group(p)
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


# The line that states an error (a JavaScript or Python exception, git's fatal:), which the last
# lines of a stack trace leave out.
ERROR_LINE = re.compile(r"\b\w*(Error|Exception)\b:|^\s*(error|fatal):", re.I)
MAX_ERROR = 300


def error_line(lines):
    return next((line.strip() for line in lines if ERROR_LINE.search(line)), None)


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
    root, out = Path(root), Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_name(out.name + ".part")
    with open(tmp, "wb") as raw:
        with gzip.GzipFile(filename="", mode="wb", fileobj=raw, compresslevel=9, mtime=0) as gz:
            with tarfile.open(fileobj=gz, mode="w|", format=tarfile.USTAR_FORMAT) as tf:
                for name in [MANIFEST, *sorted(manifest["files"])]:
                    info = tarfile.TarInfo(name)
                    info.size = (root / name).stat().st_size
                    info.mtime, info.mode, info.uid, info.gid, info.uname, info.gname = 0, 0o644, 0, 0, "", ""
                    with open(root / name, "rb") as f:
                        tf.addfile(info, f)
        raw.flush()
        os.fsync(raw.fileno())
    os.replace(tmp, out)
    digest = hashlib.sha256()
    with open(out, "rb") as f:
        while chunk := f.read(1 << 20):
            digest.update(chunk)
    return out.stat().st_size, digest.hexdigest()


def check_bundle(root, schema=SCHEMA, heads=None):
    """Refuse a bundle the server would refuse, or one that is not what the mirrors hold.

    Returns the manifest. `heads` (key -> commit) are the mirrors that were read.
    """
    try:
        manifest, _ = read_dir(root, schema)
    except Refused as e:
        raise PushError(f"invalid bundle in {root}: {e}") from None
    if not COMMIT.fullmatch(manifest.get("buildHead", "")):
        raise PushError("the bundle names no casxi-build commit")
    for name in [MANIFEST, *manifest["files"]]:
        try:
            with open(Path(root) / name, "rb") as f:
                json.load(f)
        except ValueError as e:
            raise PushError(f"{name} is not JSON: {e}") from None
    if heads is not None:
        read = {r["key"]: r["head"] for r in manifest.get("repos", [])}
        if read.get("casxi-build") != heads.get("casxi-build") or manifest["buildHead"] != heads.get("casxi-build"):
            raise PushError("the bundle was not generated from the mirrored casxi-build head")
        for key, head in read.items():
            if heads.get(key) != head:
                raise PushError(f"the bundle read {key} at {head[:12]}, the mirror holds {str(heads.get(key))[:12]}")
    return manifest


class Pusher:
    def __init__(self, server=None, state=None, root=None, sources=None, atlas_source=None,
                 verbose=False, out=sys.stdout, env=os.environ):
        self.root = Path(root) if root else repository_root(env)
        self.server = (server or env.get("ATLAS_SERVER") or DEFAULT_SERVER).rstrip("/")
        self.state = Path(state) if state else default_state(self.root)
        self.sources = dict(sources or SOURCES)
        self.atlas_source = atlas_source
        self.verbose, self.out, self.env = verbose, out, env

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
                            line=first)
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
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.status, json.loads(r.read() or b"null")
        except urllib.error.HTTPError as e:
            with e:
                body = e.read()
            try:
                return e.code, json.loads(body or b"null")
            except ValueError:
                return e.code, None
        except (OSError, ValueError) as e:
            raise PushError(f"cannot reach {self.server}: {e}") from None

    def probe(self, token):
        status, info = self.request(token)
        if status != 200 or not isinstance(info, dict):
            raise PushError(f"{self.server} answered {status} {(info or {}).get('error', '') if isinstance(info, dict) else ''}")
        return info

    # Sources ------------------------------------------------------------------------------

    def ls_remote(self, url, branch="main"):
        out = self.git("ls-remote", "--heads", url, f"refs/heads/{branch}", timeout=120)
        for line in out.splitlines():
            sha, _, ref = line.partition("\t")
            if ref == f"refs/heads/{branch}" and COMMIT.fullmatch(sha):
                return sha
        return None

    def remote_heads(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            futures = {key: ex.submit(self.ls_remote, url) for key, url in self.sources.items()}
            return {key: f.result() for key, f in futures.items()}

    def sync_mirrors(self, heads):
        """Clone or fetch every source that has a main into <state>/repos; return their heads."""
        repos = self.state / "repos"
        repos.mkdir(parents=True, exist_ok=True)
        for d in repos.iterdir():
            if d.name not in self.sources and d.is_dir():
                # No longer tracked (deleted upstream): a generator that still knows the key must
                # find it missing, not read a stale copy that check_bundle would then refuse.
                shutil.rmtree(d)
        mirrored = {}
        for key, url in self.sources.items():
            d = repos / key
            if heads.get(key) is None:
                if d.exists():
                    shutil.rmtree(d)  # gone upstream: the extractor must not read a stale copy
                continue
            if not (d / ".git").is_dir():
                shutil.rmtree(d, ignore_errors=True)
                self.git("clone", "--quiet", "--no-checkout", url, str(d), timeout=1800)
            else:
                if self.git("config", "--get", "remote.origin.url", cwd=d).strip() != url:
                    self.git("remote", "set-url", "origin", url, cwd=d)
                self.git("fetch", "--quiet", "--prune", "--tags", "origin", cwd=d, timeout=1800)
            mirrored[key] = self.git("rev-parse", "refs/remotes/origin/main", cwd=d).strip()
        return mirrored

    def default_atlas_source(self):
        try:
            url = self.git("config", "--get", "remote.origin.url", cwd=CHECKOUT).strip()
        except PushError:
            url = ""
        return url or str(CHECKOUT)

    # Generation ---------------------------------------------------------------------------

    def prepare_generator(self, commit):
        """The site directory of the pusher's own checkout at `commit`, with its locked dependencies."""
        d = self.state / "atlas"
        source = self.atlas_source or self.default_atlas_source()
        if not (d / ".git").is_dir():
            shutil.rmtree(d, ignore_errors=True)
            self.git("clone", "--quiet", "--no-checkout", source, str(d), timeout=1800)
        else:
            self.git("remote", "set-url", "origin", source, cwd=d)
            self.git("fetch", "--quiet", "--prune", "origin", cwd=d, timeout=1800)
        try:
            self.git("cat-file", "-e", f"{commit}^{{commit}}", cwd=d)
        except PushError:
            try:
                self.git("fetch", "--quiet", "origin", commit, cwd=d, timeout=600)
            except PushError:
                raise PushError(f"atlas {commit[:12]} is not in {source}") from None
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

    def generate(self, atlas_dir, out_dir, review=None):
        """Run the extractor of `atlas_dir` on the mirrors; the bundle lands in `out_dir` (named data).
        `review`: the periodic review's result file, whose diagnostics join the bundle's. The extractor
        reads the ledger's voided and leased ADR numbers itself at the mirrored main, as the CI entry passes
        them (its `readLedgerAdrs`; koine's DD-260, DD-265, DD-266), so `adr-numbering` takes them as held here too."""
        out_dir.parent.mkdir(parents=True, exist_ok=True)
        extra = ["--ledger-review", str(review)] if review else []
        self.run_cmd([str(atlas_dir / "node_modules" / ".bin" / "tsx"), "extractor/main.ts", "--out", str(out_dir), *extra],
                     cwd=atlas_dir, timeout=3600, env={"CASXI_REPOS": str(self.state / "repos")})

    # The periodic review of the ledger -------------------------------------------------------

    def review_state(self):
        """What the last review read: {"ledger": tip or None, "generator": commit, "file": name or None}."""
        try:
            value = json.loads((self.state / "review" / "state.json").read_text())
            return value if isinstance(value, dict) else {}
        except (OSError, ValueError):
            return {}

    def review_due(self, ledger, generator):
        """Whether the review runs: `ledger` (koine's export branch) moved, or the generator changed, since the last one."""
        last = self.review_state()
        return "generator" not in last or last.get("ledger") != ledger or last.get("generator") != generator

    def run_review(self, atlas_dir, out):
        """`ledger/review/main.ts --repo <mirror> --out <out>` of the generator, in its own process group
        (run_in_group); returns its exit code and output. At the time limit the code is None, the error
        output is the one line saying so, and the output holds what the review wrote until then (its
        stderr after a marker line, so that the error line stays the time limit's)."""
        args = [str(atlas_dir / "node_modules" / ".bin" / "tsx"), str(REVIEW), "--repo", str(self.state / "repos" / "casxi-build"), "--out", str(out)]
        try:
            p = run_in_group(args, REVIEW_TIMEOUT, cwd=atlas_dir, env={**self.env, **GIT_ENV})
        except subprocess.TimeoutExpired as e:
            partial = e.stdout + (f"\n--- stderr until the time limit ---\n{e.stderr}" if e.stderr else "")
            return None, partial, f"the review did not run to its end: {e}"
        except OSError as e:
            return None, "", f"the review did not run to its end: {e}"
        return p.returncode, p.stdout, p.stderr

    def review(self, atlas_dir, ledger, generator):
        """Run the review when due; returns the result file to hand the extractor, or None.

        Exit 0 or 1 (error diagnostics) both give the review's result. Any other exit (or none) gives a
        result of one error `ledger-review-failed` saying why, so the run uploads as usual and /quality
        shows the failure (review 1, low 2); the whole output is kept in review/last-failure.log. A failed
        review (`failed` in state.json) runs again in the next run that generates anyway (main or another
        repository moved), so a passing failure does not stay; it adds no run of its own (verification
        1, low 2). A generator without the review (an older server commit) gives none."""
        d = self.state / "review"
        last = self.review_state()
        if not self.review_due(ledger, generator) and "failed" not in last:
            return d / last["file"] if last.get("file") and (d / last["file"]).is_file() else None
        d.mkdir(parents=True, exist_ok=True)
        if not (atlas_dir / REVIEW).is_file():
            self.log(f"the generator {generator[:12]} has no periodic review of the ledger")
            (d / "state.json").write_text(json.dumps({"ledger": ledger, "generator": generator, "file": None}, indent=1) + "\n")
            return None
        part = d / "review.json.part"
        part.unlink(missing_ok=True)
        code, out, err = self.run_review(atlas_dir, part)
        state = {"ledger": ledger, "generator": generator, "file": "review.json"}
        if code not in (0, 1) or not part.is_file():
            lines = (err or out).strip().splitlines()
            why = error_line(lines) or " / ".join(line.strip() for line in lines[-3:]) or "no output"
            message = "".join(c if c.isprintable() else " " for c in
                              f"the periodic review (ledger/review/main.ts of {generator[:12]}) on the export "
                              f"{str(ledger)[:12]} exited {code}: {why}")[:MAX_ERROR + 200]
            part.write_text(json.dumps({"ledger": ledger, "generator": generator, "failed": code, "diagnostics": [
                {"level": "error", "code": "ledger-review-failed", "message": message}]}, indent=1) + "\n")
            (d / "last-failure.log").write_text(f"exit {code}\n--- stdout ---\n{out}\n--- stderr ---\n{err}")
            state["failed"] = code
            self.log(f"ledger review at {str(ledger)[:12]}: FAILED {message}")
        else:
            summary = (out.strip().splitlines() or [""])[-1]
            self.log(f"ledger review at {str(ledger)[:12]}: exit {code} {summary[:300]}")
        os.replace(part, d / "review.json")
        (d / "state.json").write_text(json.dumps(state, indent=1) + "\n")
        return d / "review.json"

    # Runs ---------------------------------------------------------------------------------

    def lock(self):
        self.state.mkdir(parents=True, exist_ok=True)
        f = open(self.state / "lock", "w")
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
                    if automatic:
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
        token = info = None
        schema = SCHEMA
        if dry_run is None:
            token = read_token(self.env)
            info = self.probe(token)
            schema = info.get("schema")
        if bundle is not None:
            # A bundle made elsewhere: its generator is unknown unless given, so the next
            # automatic run regenerates with the server's commit.
            root, heads = Path(bundle), None
        else:
            if info is not None:
                generator = generator or info.get("commit")
            else:
                generator = generator or self.git("rev-parse", "HEAD", cwd=CHECKOUT).strip()
            if not COMMIT.fullmatch(generator or ""):
                raise PushError(f"the generator {generator!r} is not an atlas commit; give --generator")
            remote = self.remote_heads()
            if remote.get("casxi-build") is None:
                raise PushError("casxi-build has no main")
            # koine's export branch: a new export is reviewed again (OD-D279 question 4).
            ledger = self.ls_remote(self.sources["casxi-build"], "ledger")
            due = self.review_due(ledger, generator)
            if info is not None and not force and not due and self.up_to_date(info, remote, generator):
                if self.verbose:
                    self.log(f"up to date: casxi-build {remote['casxi-build'][:12]}, generator {generator[:12]}")
                return 0
            heads = self.sync_mirrors(remote)
            atlas = self.prepare_generator(generator)
            review = self.review(atlas, ledger, generator)
            root = self.state / "work" / "data"
            self.log(f"generating with atlas {generator[:12]} from casxi-build {heads['casxi-build'][:12]}")
            self.generate(atlas, root, review)
        manifest = check_bundle(root, schema, heads)
        stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
        name = f"{stamp}-{manifest['buildHead'][:12]}.tar.gz"
        target = Path(dry_run) if dry_run else (self.state / ("dry-run" if dry_run is not None else "bundles") / name)
        size, sha = pack(root, manifest, target)
        unpacked = sum(s for s, _ in manifest["files"].values())
        summary = (f"casxi-build {manifest['buildHead'][:12]}, {len(manifest['files'])} files, "
                   f"{unpacked} bytes, tarball {size} bytes sha256 {sha[:16]}")
        if dry_run is not None:
            self.log(f"dry run: wrote {target} ({summary})")
            return 0
        headers = {"Content-Type": "application/gzip"}
        if generator and COMMIT.fullmatch(generator):
            headers["X-Atlas-Generator"] = generator
        with open(target, "rb") as f:
            status, reply = self.request(token, f, headers, size)
        if status not in (200, 201) or not isinstance(reply, dict):
            raise PushError(f"upload refused: {status} {(reply or {}).get('error', '') if isinstance(reply, dict) else ''}")
        current = (reply.get("current") or {}).get("id")
        self.log(f"uploaded: {'stored' if status == 201 else 'unchanged'} {current} ({summary})")
        record = {"time": stamp, "server": self.server, "bundle": current, "generator": generator,
                  "buildHead": manifest["buildHead"], "repos": manifest.get("repos", []),
                  "tarball": str(target), "bytes": size, "sha256": sha}
        (self.state / "last-push.json").write_text(json.dumps(record, indent=1) + "\n")
        for old in sorted((self.state / "bundles").glob("*.tar.gz"))[:-KEEP_TARBALLS]:
            old.unlink()
        return 0

    def status(self):
        print(json.dumps(self.probe(read_token(self.env)), indent=1, ensure_ascii=False), file=self.out)
        return 0

    def activate(self, bundle_id):
        status, reply = self.request(read_token(self.env), b"", {"X-Atlas-Activate": bundle_id})
        print(json.dumps(reply, indent=1, ensure_ascii=False), file=self.out)
        return 0 if status == 200 else 1

#!/usr/bin/env python3
"""archive-offload: move the payload of finished cleanup-archive batches into a private
Google Cloud Storage bucket, encrypted with age, and leave a stub in the batch directory.

README.md next to this file is the only usage document; RECOVERY.md is the manual recovery
procedure, DEPLOY.md the installation steps. Standard library only (Python 3.12 or newer);
zstd, age, gcloud, bsdtar and shasum are run as subprocesses.
"""

from __future__ import annotations

import argparse
import base64
import bisect
import calendar
import contextlib
import fcntl
import fnmatch
import glob
import gzip
import hashlib
import io
import json
import os
import plistlib
import random
import re
import secrets as _secrets
import shutil
import stat
import subprocess
import sys
import tarfile
import threading
import time

if sys.version_info < (3, 12):  # pragma: no cover - checked before anything else runs
    sys.stderr.write("archive-offload: Python 3.12 or newer is required\n")
    sys.exit(1)

import tomllib  # noqa: E402  (after the version check)

VERSION = "1.0.3"
TOOL_ID = "archive-offload/" + VERSION
SCRIPT = os.path.realpath(__file__)
HERE = os.path.dirname(SCRIPT)

KiB = 1 << 10
MiB = 1 << 20
GiB = 1 << 30
CHUNK = 1 << 20
TEXT_HEAD = 8 * KiB  # a file with a NUL in these first bytes is binary: not scanned
EMPTY_SHA256 = hashlib.sha256(b"").hexdigest()
RESERVED_ROOT = ("OFFLOADED.md", "offload")
RESERVED_ANY = ("_OFFLOADED.txt",)
PARTS_DIR = ".offload-parts"
IGNORED_NEW = (".DS_Store", "__pycache__")
SCHEMA_STATE = "casxi.archive-offload.state.v1"
SCHEMA_PLAN = "casxi.archive-offload.plan.v1"
SCHEMA_INDEX = "casxi.archive-offload.index.v1"
SCHEMA_MANIFEST = "casxi.archive-offload.manifest.v1"
SCHEMA_RECEIPT = "casxi.archive-offload.v1"
SCHEMA_APPROVAL = "casxi.archive-offload.approval.v1"
SCHEMA_QUESTION = "casxi.archive-offload.question.v1"
SCHEMA_GEN_APPROVAL = "casxi.archive-offload.generation-approval.v1"
SCHEMA_GEN_QUESTION = "casxi.archive-offload.generation-question.v1"
GEN_BINDING = ("batch", "attempt", "object", "old_generation", "new_generation", "sha256")
NAME_SHA_RE = re.compile(r"-([0-9a-f]{64})\.")
HEAVY_NOT_RUN = "the command was NOT run and no slot is held"
SCAN_SIZE_BUDGET_S = 60  # plan stops counting the citation scan's files after this (DD-399)
O_NOFOLLOW_ANY = getattr(os, "O_NOFOLLOW_ANY", 0)
HEX64 = re.compile(r"[0-9a-f]{64}")
KEEP_LABELS = {"K1": "top", "K2": "manifest", "K3": "cited_path", "K3b": "cited_run",
               "K4": "cited_sha", "K5": "link"}
APPROVED_STATES = ("approved", "stubbed", "offloaded", "kept_local")
DONE_STATES = APPROVED_STATES + ("restored",)
# audit --remote checks these (and any batch whose removal has started): an uploaded or
# verified attempt is checked before the owner's question too
AUDITED_STATES = APPROVED_STATES + ("uploaded", "verified")
# the custom role bound on the bucket to the service account (OD-D476): read rights only
READER_PERMISSIONS = ("storage.buckets.get", "storage.buckets.getIamPolicy")
CHOICES = ("delete", "keep_local", "withdraw")
WAIVABLE = ("mentioned_in_state", "cited_sha_missing", "incomplete_docs")
NOT_FOUND_RE = re.compile(r"not found|notfound|\b404\b|no urls matched", re.I)


class Fail(Exception):
    """A refusal or a failure: the message is printed and the exit status is 1."""


class Changed(Fail):
    """The batch changed under the tool: before the approval the attempt is void (plan again);
    after it the attempt stays approved (README.md, States)."""


class HeavyNotRun(Fail):
    """heavy.sh exited 125 with its NOT-run message: the inner step did not run."""


class VerifyFailed(Fail):
    """A read-back or deep check found different bytes: before the approval the attempt is void
    (failed_verify), its objects go to gc-report (plan again); after it the attempt stays
    approved (README.md, States)."""


class BadLogLine(Fail, ValueError):
    """A line of a JSON Lines log that is not a JSON object (read_jsonl). Also a ValueError,
    so the callers that report an unreadable log as a problem (audit) still do."""


# ------------------------------------------------------------------------ small helpers

def now_iso(t: float | None = None) -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() if t is None else t))


def now_stamp(t: float | None = None) -> str:
    return time.strftime("%Y%m%dT%H%M%SZ", time.gmtime(time.time() if t is None else t))


def jdump(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def jpretty(obj) -> bytes:
    return (json.dumps(obj, ensure_ascii=False, sort_keys=True, indent=1) + "\n").encode()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: str) -> tuple[str, int]:
    h = hashlib.sha256()
    n = 0
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    try:
        while True:
            b = os.read(fd, CHUNK)
            if not b:
                break
            h.update(b)
            n += len(b)
    finally:
        os.close(fd)
    return h.hexdigest(), n


def b64(digest: bytes) -> str:
    return base64.b64encode(digest).decode()


def human(n: int) -> str:
    for unit, size in (("GiB", GiB), ("MiB", MiB), ("KiB", KiB)):
        if abs(n) >= size:
            return f"{n / size:.2f} {unit}"
    return f"{n} B"


def say(*parts) -> None:
    print(*parts, flush=True)


def warn(msg: str) -> None:
    print("archive-offload: warning: " + msg, file=sys.stderr, flush=True)


def pathkey(p: str) -> bytes:
    """Sort key: the path's UTF-8 bytes (the tar member order)."""
    return p.encode("utf-8", "surrogateescape")


def fsync_dir(path: str) -> None:
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def write_all(fd: int, data: bytes) -> None:
    view = memoryview(data)
    while view:
        n = os.write(fd, view)
        view = view[n:]


def write_atomic(path: str, data: bytes, mode: int = 0o600, *, tmpdir: str | None = None,
                 exclusive: bool = False) -> None:
    """Write a complete file next to (or in tmpdir on the same volume) and rename it into
    place; with exclusive, never replace an existing file (link, then unlink the temp)."""
    tdir = tmpdir or os.path.dirname(path)
    tmp = os.path.join(tdir, ".tmp-%s-%s" % (os.path.basename(path)[:40], _secrets.token_hex(6)))
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, mode)
    try:
        write_all(fd, data)
        os.fsync(fd)
    finally:
        os.close(fd)
    try:
        os.chmod(tmp, mode)
        if exclusive:
            os.link(tmp, path)
            os.unlink(tmp)
        else:
            os.rename(tmp, path)
    except BaseException:
        with contextlib.suppress(FileNotFoundError):
            os.unlink(tmp)
        raise
    fsync_dir(os.path.dirname(path))
    if tdir != os.path.dirname(path):
        fsync_dir(tdir)


def append_jsonl(path: str, rec: dict, sync: bool = True) -> None:
    fd = os.open(path, os.O_WRONLY | os.O_APPEND | os.O_CREAT | os.O_NOFOLLOW, 0o600)
    try:
        write_all(fd, (jdump(rec) + "\n").encode())
        if sync:
            os.fsync(fd)
    finally:
        os.close(fd)


def read_jsonl(path: str) -> list[dict]:
    """Every line a JSON object (append_jsonl writes each whole, newline included). A line
    that is not one stops the caller with the file, the line, its first byte and what to do;
    nothing is changed here, nothing is skipped (RECOVERY.md, A half-written log line)."""
    try:
        with open(path, "rb") as f:
            data = f.read()
    except FileNotFoundError:
        return []
    out = []
    pos = n = 0
    while pos < len(data):
        end = data.find(b"\n", pos)
        last = end < 0
        line = data[pos:] if last else data[pos:end]
        n += 1
        if line.strip():
            try:
                rec = json.loads(line)
            except ValueError:  # JSONDecodeError, UnicodeDecodeError
                rec = None
            if not isinstance(rec, dict):
                raise BadLogLine(bad_line_message(path, n, pos, last))
            out.append(rec)
        if last:
            break
        pos = end + 1
    return out


def bad_line_message(path: str, n: int, pos: int, last: bool) -> str:
    where = f"{path}: line {n} (from byte {pos}) is not a JSON object"
    if last:
        return (f"{where} and has no newline at its end: a write was cut off (a crash or a "
                "power loss). Nothing was changed. Keep a copy of the file, cut it to its first "
                f"{pos} bytes (head -c {pos}), then run again (RECOVERY.md, A half-written log "
                "line)")
    return (f"{where}. Nothing was changed. It is not a cut-off last line: keep the file as it "
            "is and tell the owner (RECOVERY.md, A half-written log line)")


def gzip_bytes(data: bytes) -> bytes:
    """Deterministic gzip (mtime 0, no file name)."""
    buf = io.BytesIO()
    with gzip.GzipFile(filename="", mode="wb", fileobj=buf, mtime=0, compresslevel=9) as g:
        g.write(data)
    return buf.getvalue()


def mkdir_private(path: str) -> None:
    os.makedirs(path, mode=0o700, exist_ok=True)


def start(cmd: list[str], *, stdin=None, stdout=None, env=None, cwd=None) -> subprocess.Popen:
    """Start a process whose stderr is drained by a thread (never blocks on a full pipe)."""
    p = subprocess.Popen(cmd, stdin=stdin, stdout=stdout, stderr=subprocess.PIPE, env=env,
                         cwd=cwd)
    buf: list[bytes] = []
    t = threading.Thread(target=lambda: buf.append(p.stderr.read()), daemon=True)
    t.start()
    p._ao_err = (t, buf)  # type: ignore[attr-defined]
    return p


def close_pipes(p: subprocess.Popen) -> None:
    """Close the parent's ends of the child's pipes once it has exited and its output has been
    read (DD-318: otherwise they are left to the garbage collector)."""
    for f in (p.stdout, p.stderr):
        if f is not None:
            with contextlib.suppress(OSError, ValueError):
                f.close()


def finish(p: subprocess.Popen) -> tuple[int, str]:
    rc = p.wait()
    t, buf = p._ao_err  # type: ignore[attr-defined]
    t.join()
    close_pipes(p)
    return rc, (buf[0] if buf else b"").decode("utf-8", "replace").strip()


def kill_quietly(*procs) -> None:
    """On an error path: kill and reap, nothing more. The pipes are left to the collector
    (DD-318 closes them in finish only): closing one that another thread still reads waits
    for that read, which a grandchild holding the pipe keeps open as long as it lives."""
    for p in procs:
        if p is None:
            continue
        with contextlib.suppress(Exception):
            if p.poll() is None:
                p.kill()
        with contextlib.suppress(Exception):
            p.wait(timeout=30)


class HashReader:
    """Binary reader that hashes (SHA-256) and counts what passes through it."""

    def __init__(self, raw):
        self.raw = raw
        self.h = hashlib.sha256()
        self.n = 0

    def read(self, size: int = -1) -> bytes:
        b = self.raw.read(size if size is not None and size >= 0 else CHUNK)
        if b:
            self.h.update(b)
            self.n += len(b)
        return b

    def drain(self) -> None:
        while self.read(CHUNK):
            pass


class HashWriter:
    """Binary writer that hashes (SHA-256) and counts what passes through it."""

    def __init__(self, raw):
        self.raw = raw
        self.h = hashlib.sha256()
        self.n = 0

    def write(self, b) -> int:
        self.h.update(b)
        self.n += len(b)
        self.raw.write(b)
        return len(b)

    def flush(self) -> None:
        self.raw.flush()


class FdFeeder:
    """File object over an open fd for tarfile.addfile: full reads, SHA-256 of the bytes."""

    def __init__(self, fd: int):
        self.fd = fd
        self.h = hashlib.sha256()
        self.n = 0

    def read(self, size: int = -1) -> bytes:
        want = size if size is not None and size >= 0 else CHUNK
        out = bytearray()
        while len(out) < want:
            b = os.read(self.fd, want - len(out))
            if not b:
                break
            out += b
        self.h.update(out)
        self.n += len(out)
        return bytes(out)


# ------------------------------------------------------------------------ configuration

def _expand(p: str) -> str:
    return os.path.abspath(os.path.expanduser(p))


def parse_version(text: str) -> tuple[int, ...]:
    return tuple(int(x) for x in text.split("."))


class Config:
    """archive-offload.toml (policy, kept in koine) plus <state>/site.toml (site facts written
    once at setup: the approved recipients_sha256)."""

    def __init__(self, path: str):
        self.path = os.path.realpath(path)
        try:
            with open(self.path, "rb") as f:
                raw = tomllib.load(f)
        except (OSError, tomllib.TOMLDecodeError) as e:
            raise Fail(f"cannot read the configuration {self.path}: {e}")
        if raw.get("schema") != 1:
            raise Fail(f"{self.path}: unknown schema {raw.get('schema')!r}")
        self.raw = raw
        p = raw["paths"]
        self.root = _expand(os.environ.get("REPOSITORY_ROOT") or p["repository_root"])
        self.volume_link = _expand(p["volume_link"])
        self.volume_target = p["volume_target"].rstrip("/")
        self.volume_mount = p["volume_mount"].rstrip("/")
        self.volume_uuid = p["volume_uuid"]
        self.state_rel = p["state_dir"]
        self.state = self._rp(p["state_dir"])
        self.archives = self._rp(p["archives_dir"])
        self.group = p["group"]
        self.categories = list(p["categories"])
        self.heavy = self._rp(p["heavy"])
        self.identity = _expand(p["identity"])
        self.gcs = raw["gcs"]
        self.L = raw["limits"]
        self.Z = raw["compression"]
        self.C = raw["citations"]
        gone = self.C.get("unfetched_repos", [])
        if not isinstance(gone, list) or not all(isinstance(x, str) for x in gone) \
                or set(gone) & set(self.C["k4_repos"]):
            raise Fail(f"{self.path}: citations.unfetched_repos must be a list of repositories, "
                       "none of them in citations.k4_repos")
        self.S = raw["secrets"]
        self.E = raw["eligibility"]
        self.A = raw["audit"]
        self.recipients = os.path.join(self.state, "recipients.txt")
        self.site_path = os.path.join(self.state, "site.toml")
        self._site: dict | None = None
        self._programs: dict[str, str] = {}
        self.versions: dict[str, str] = {}

    def _rp(self, p: str) -> str:
        p = os.path.expanduser(p)
        return p if os.path.isabs(p) else os.path.join(self.root, p)

    def d(self, *parts: str) -> str:
        return os.path.join(self.state, *parts)

    @property
    def site(self) -> dict:
        if self._site is None:
            try:
                with open(self.site_path, "rb") as f:
                    self._site = tomllib.load(f)
            except FileNotFoundError:
                self._site = {}
            except tomllib.TOMLDecodeError as e:
                raise Fail(f"cannot read {self.site_path}: {e}")
        return self._site

    @property
    def tool_cmd(self) -> str:
        """The wrapper's full path as written into stubs (no variable splitting)."""
        return '"$HOME/Documents/Repository/' + self.state_rel + '/bin/archive-offload"'

    def program(self, name: str) -> str:
        """Resolve a program and check its version against the configured range."""
        if name in self._programs:
            return self._programs[name]
        spec = self.raw["programs"].get(name)
        if spec is None:
            raise Fail(f"no [programs.{name}] in the configuration")
        path = os.path.expanduser(spec["path"]) if spec.get("path") else \
            shutil.which(spec.get("name", name))
        if not path or not os.path.isfile(path):
            raise Fail(f"{name}: not found (set [programs.{name}] path)")
        if spec.get("min"):
            try:
                r = subprocess.run([path] + list(spec.get("version_args", ["--version"])),
                                   capture_output=True, timeout=180)
            except (OSError, subprocess.TimeoutExpired) as e:
                raise Fail(f"{name}: cannot read its version: {e}")
            text = (r.stdout + r.stderr).decode("utf-8", "replace")
            m = re.search(spec.get("version_regex", r"(\d+\.\d+(?:\.\d+)?)"), text, re.M)
            if not m:
                raise Fail(f"{name}: no version in {text.strip()[:200]!r}")
            ver = parse_version(m.group(1))
            lo, hi = parse_version(spec["min"]), parse_version(spec["below"])
            if not (lo <= ver < hi):
                raise Fail(f"{name} {m.group(1)} is outside the tested range "
                           f">= {spec['min']}, < {spec['below']} ({path}); run selftest and "
                           f"wave 0 again before widening the range (README.md, Programs)")
            self.versions[name] = m.group(1)
        self._programs[name] = path
        return path


def default_config_path() -> str:
    return os.path.join(HERE, "archive-offload.toml")


# ------------------------------------------------------------------------ preflight

def volume_uuid(mount: str) -> str:
    try:
        r = subprocess.run(["/usr/sbin/diskutil", "info", "-plist", mount], capture_output=True,
                           timeout=60)
        info = plistlib.loads(r.stdout)
        return str(info.get("VolumeUUID", ""))
    except Exception as e:  # noqa: BLE001 - any failure here stops the tool
        raise Fail(f"cannot read the VolumeUUID of {mount}: {e}")


def check_volume(cfg: Config) -> None:
    """Every call: the stable link, the mount, the volume UUID, the repository root on it."""
    try:
        target = os.readlink(cfg.volume_link).rstrip("/")
    except OSError as e:
        raise Fail(f"{cfg.volume_link} is not a link to {cfg.volume_target}: {e}")
    if target != cfg.volume_target:
        raise Fail(f"{cfg.volume_link} points to {target}, not {cfg.volume_target}")
    if not os.path.ismount(cfg.volume_mount):
        raise Fail(f"{cfg.volume_mount} is not mounted")
    try:
        st_root = os.stat(os.path.realpath(cfg.root))
    except OSError as e:
        raise Fail(f"the repository root {cfg.root} is not there: {e}")
    if st_root.st_dev != os.stat(cfg.volume_mount).st_dev:
        raise Fail(f"the repository root {cfg.root} is not on {cfg.volume_mount}")
    got = volume_uuid(cfg.volume_mount)
    if got.upper() != cfg.volume_uuid.upper():
        raise Fail(f"the volume at {cfg.volume_mount} has UUID {got}, not {cfg.volume_uuid}")


def free_bytes(path: str) -> int:
    st = os.statvfs(path)
    return st.f_bavail * st.f_frsize


def need_space(cfg: Config, need: int, what: str) -> None:
    floor = int(cfg.L["min_free_gib"] * GiB)
    have = free_bytes(cfg.state)
    if have < floor or have < need:
        raise Fail(f"not enough free space for {what}: {human(have)} free, need "
                   f"{human(max(need, floor))}")


def preflight(cfg: Config) -> None:
    os.umask(0o077)
    check_volume(cfg)
    for sub in ("", "bin", "locks", "work", "work/tmp", "work/gcloud-tracker", "work/attempts",
                "plans", "state", "log", "questions", "restore", "citations"):
        mkdir_private(cfg.d(sub))
    os.environ["TMPDIR"] = cfg.d("work", "tmp")


def refuse_inside_heavy(cmd: str) -> None:
    if os.environ.get("HEAVY_LEASE"):
        raise Fail(f"HEAVY_LEASE is set: '{cmd}' must not run inside heavy.sh. archive-offload "
                   "takes heavy.sh slots itself for the heavy steps (README.md, heavy.sh).")


def event(cfg: Config, kind: str, key: str | None = None, **kw) -> None:
    rec = {"time": now_iso(), "event": kind, "tool": TOOL_ID}
    if key:
        rec["batch"] = key
    rec.update(kw)
    append_jsonl(cfg.d("log", "events.jsonl"), rec)


# ------------------------------------------------------------------------ batches and state

def batch_key(cfg: Config, cat: str, name: str) -> str:
    return f"{cfg.group}:{cat}/{name}"


def parse_key(cfg: Config, key: str) -> tuple[str, str]:
    m = re.fullmatch(r"([a-z0-9._-]+):([a-z0-9._-]+)/([^/\x00]+)", key or "")
    if not m or m.group(1) != cfg.group or m.group(2) not in cfg.categories \
            or m.group(3) in (".", ".."):
        raise Fail(f"not a batch key of this group: {key!r} (form {cfg.group}:<category>/<batch>,"
                   f" category one of {', '.join(cfg.categories)})")
    return m.group(2), m.group(3)


def keyfs(key: str) -> str:
    return key.replace(":", "--").replace("/", "--")


def batch_name(cfg: Config, key: str) -> str:
    return parse_key(cfg, key)[1]


def batch_path(cfg: Config, key: str) -> str:
    cat, name = parse_key(cfg, key)
    return os.path.join(cfg.archives, cat, name)


def batch_is_dir(cfg: Config, key: str) -> bool:
    """The batch directory itself, never through a link (a batch name that is a link is not a
    batch: it could point anywhere)."""
    try:
        return stat.S_ISDIR(os.lstat(batch_path(cfg, key)).st_mode)
    except FileNotFoundError:
        return False


def batch_real(cfg: Config, key: str) -> str:
    """The batch directory's real path: a real directory (not a link) directly in its
    category directory under the archives, on the volume."""
    raw = batch_path(cfg, key)
    try:
        s = os.lstat(raw)
    except OSError as e:
        raise Fail(f"{key}: {raw}: {e.strerror}")
    if not stat.S_ISDIR(s.st_mode):
        raise Fail(f"{key}: {raw} is not a directory (a link is refused)")
    cat, name = parse_key(cfg, key)
    p = os.path.realpath(raw)
    if p != os.path.join(os.path.realpath(os.path.join(cfg.archives, cat)), name):
        raise Fail(f"{key}: resolves outside its category directory: {p}")
    if not p.startswith(cfg.volume_target + "/"):
        raise Fail(f"{key}: resolves outside {cfg.volume_target}: {p}")
    return p


def real_on_volume(cfg: Config, path: str) -> str:
    """A directory's real path, with no link left on it (DirChain opens its root with
    O_NOFOLLOW_ANY), on the volume."""
    p = os.path.realpath(path)
    if not p.startswith(cfg.volume_target + "/"):
        raise Fail(f"{path} resolves outside {cfg.volume_target}: {p}")
    return p


def object_prefix(cfg: Config, key: str, attempt: str) -> str:
    cat, name = parse_key(cfg, key)
    return f"{cfg.gcs['prefix']}/{cfg.group}/{cat}/{name}/{attempt}"


def list_batches(cfg: Config) -> list[str]:
    out = []
    for cat in cfg.categories:
        d = os.path.join(cfg.archives, cat)
        try:
            with os.scandir(d) as it:
                for e in it:
                    if e.is_dir(follow_symlinks=False) and not e.name.startswith("."):
                        out.append(batch_key(cfg, cat, e.name))
        except FileNotFoundError:
            continue
    return sorted(out)


def state_file(cfg: Config, key: str) -> str:
    return cfg.d("state", keyfs(key) + ".json")


def load_state(cfg: Config, key: str) -> dict | None:
    try:
        with open(state_file(cfg, key), "rb") as f:
            return json.load(f)
    except FileNotFoundError:
        return None


def save_state(cfg: Config, st: dict) -> None:
    st["updated"] = now_iso()
    write_atomic(state_file(cfg, st["batch"]), jpretty(st))


def all_states(cfg: Config) -> list[dict]:
    out = []
    if not os.path.isdir(cfg.d("state")):
        return out
    for name in sorted(os.listdir(cfg.d("state"))):
        if name.endswith(".json") and not name.startswith("."):
            with open(cfg.d("state", name), "rb") as f:
                out.append(json.load(f))
    return out


def attempt_objects(st: dict) -> list[dict]:
    """Every object of the current attempt that has a generation: parts, index, manifest,
    receipt."""
    objs = [{"object": p["object"], "generation": p["generation"], "sha256": p["sha256"],
             "md5_b64": p["md5_b64"], "role": p["role"]}
            for p in st.get("parts", []) if p.get("generation")]
    for k in ("index", "manifest", "receipt"):
        o = st.get(k) or {}
        if o.get("generation"):
            objs.append({"object": o["object"], "generation": o["generation"],
                         "sha256": o["sha256"], "md5_b64": o["md5_b64"], "role": k})
    return objs


def close_attempt(st: dict, status: str) -> None:
    """Move the current attempt into the history with a final status (gc-report reads it)."""
    if st.get("attempt"):
        st.setdefault("history", []).append({
            "attempt": st["attempt"], "status": status, "closed": now_iso(),
            "plan_sha256": (st.get("plan") or {}).get("sha256"),
            "objects": [{"object": o["object"], "generation": o["generation"],
                         "sha256": o["sha256"]} for o in attempt_objects(st)]
            + [{"object": o["object"], "generation": o["generation"], "sha256": None,
                "name_taken": True} for o in st.get("name_taken", [])]})
    for k in ("attempt", "attempt_dir", "parts", "index", "manifest", "receipt", "deep",
              "name_taken", "approval", "question"):
        st.pop(k, None)


# ------------------------------------------------------------------------ restored objects

class GenMap:
    """The old -> new generations that regen recorded (README.md, Restored objects). An object
    the owner restores from soft delete comes back with a new generation (wave 0, item 0.13).
    The generation recorded at upload stays the object's identity (manifest, receipt, approval
    bindings, deletion set); every read of the bucket follows the map to the current one."""

    def __init__(self, lines: list[dict]):
        self.next: dict[tuple[str, str], tuple[str, dict]] = {}
        for r in lines:
            k = (str(r["object"]), str(r["old"]))
            new = str(r["new"])
            have = self.next.get(k)
            if have is not None and have[0] != new:
                raise Fail(f"{k[0]}: generation {k[1]} is mapped to both {have[0]} and {new}; "
                           "neither is read: tell the owner (README.md, Restored objects)")
            if have is None:
                self.next[k] = (new, r)

    def follow(self, obj: str, gen) -> tuple[str, list[dict]]:
        """The current generation and the mapping lines that lead to it."""
        gen = str(gen)
        hops: list[dict] = []
        seen = {gen}
        while (obj, gen) in self.next:
            gen, r = self.next[(obj, gen)]
            if gen in seen:
                raise Fail(f"{obj}: the generation map has a cycle at {gen}; tell the owner")
            seen.add(gen)
            hops.append(r)
        return gen, hops

    def chain(self, obj: str, gen) -> list[str]:
        """The recorded generation and every one it was mapped to."""
        return [str(gen)] + [str(h["new"]) for h in self.follow(obj, gen)[1]]


def generation_lines(path: str) -> list[dict]:
    return [r for r in read_jsonl(path) if r.get("event") == "generation"]


def gen_map(cfg: Config, roots=()) -> GenMap:
    """The state directory's log/generations.jsonl and the generation lines in the
    offload/events.jsonl of the given stubs (a stub holds a copy of its attempt's lines)."""
    lines = generation_lines(cfg.d("log", "generations.jsonl"))
    for root in roots:
        lines += generation_lines(os.path.join(root, "offload", "events.jsonl"))
    return GenMap(lines)


def stub_roots(cfg: Config, key: str) -> list[str]:
    """The batch directory, when it has a stub."""
    p = batch_path(cfg, key)
    return [p] if os.path.isfile(os.path.join(p, "offload", "receipt.json")) else []


def unapproved(hops: list[dict]) -> bool:
    """A mapping line that the owner did not approve (regen records those only for objects
    whose batch has no removal left to do: OD-D499)."""
    return any(not isinstance(h.get("approval"), dict) for h in hops)


# ------------------------------------------------------------------------ locks

class BatchLock:
    """A non-blocking flock per batch under <state>/locks/. The fd is handed to inner steps
    (pass_fds); they check they really inherited it (--internal-lock-fd)."""

    def __init__(self, cfg: Config, key: str):
        self.path = cfg.d("locks", keyfs(key) + ".lock")
        self.fd: int | None = None

    def acquire(self, label: str) -> bool:
        fd = os.open(self.path, os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            os.close(fd)
            return False
        os.ftruncate(fd, 0)
        os.pwrite(fd, (jdump({"pid": os.getpid(), "start": now_iso(), "label": label}) + "\n")
                  .encode(), 0)
        self.fd = fd
        return True

    def release(self) -> None:
        if self.fd is not None:
            os.close(self.fd)
            self.fd = None


def adopt_lock(cfg: Config, key: str, fd: int) -> None:
    """An inner step proceeds only if fd is the batch's lock file and its open file
    description holds the lock (a fresh open of the file cannot lock it)."""
    path = cfg.d("locks", keyfs(key) + ".lock")
    if fd is None:
        raise Fail("this inner step needs --internal-lock-fd (it is started by the tool)")
    try:
        a, b = os.fstat(fd), os.stat(path)
    except OSError as e:
        raise Fail(f"--internal-lock-fd {fd}: {e}")
    if (a.st_dev, a.st_ino) != (b.st_dev, b.st_ino):
        raise Fail(f"--internal-lock-fd {fd} is not the lock of {key}")
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise Fail(f"the lock of {key} is held by another process, not by the inherited fd")
    probe = os.open(path, os.O_RDWR | os.O_NOFOLLOW)
    try:
        fcntl.flock(probe, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        return
    finally:
        os.close(probe)
    raise Fail(f"the inherited fd {fd} does not hold the lock of {key}")


@contextlib.contextmanager
def upload_lock(cfg: Config):
    fd = os.open(cfg.d("locks", "upload.lock"), os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        yield
    finally:
        os.close(fd)


# ------------------------------------------------------------------------ heavy.sh

def run_inner(cfg: Config, step: str, argv: list[str], *, short: bool,
              lock: BatchLock | None) -> None:
    """Run an inner step through heavy.sh (it holds a slot); the batch lock fd is inherited."""
    inner = [sys.executable, "-I", SCRIPT, "--config", cfg.path, step] + argv
    fds: tuple[int, ...] = ()
    if lock is not None:
        inner += ["--internal-lock-fd", str(lock.fd)]
        fds = (lock.fd,)
    cmd = [cfg.heavy, "--normal", "--tag", f"archive-offload {step}"]
    cmd += ["--short"] if short else []
    cmd += ["--"] + inner
    env = {k: v for k, v in os.environ.items() if k != "HEAVY_NESTED"}
    p = subprocess.Popen(cmd, pass_fds=fds, stderr=subprocess.PIPE, env=env)
    lines = []
    with p.stderr:
        for raw in p.stderr:
            line = raw.decode("utf-8", "replace")
            sys.stderr.write(line)
            sys.stderr.flush()
            lines.append(line)
    rc = p.wait()
    if rc == 125 and any(HEAVY_NOT_RUN in ln for ln in lines):
        raise HeavyNotRun(f"heavy.sh did not run '{step}' (exit 125, nothing was done). Fix the "
                          "cause it printed and run again; never run the step outside heavy.sh.")
    if rc != 0:
        raise Fail(f"step '{step}' failed (exit {rc})")


def heavy_status_text(cfg: Config) -> str:
    try:
        r = subprocess.run([cfg.heavy, "--status", "--json"], capture_output=True, timeout=120)
    except (OSError, subprocess.TimeoutExpired) as e:
        raise Fail(f"heavy.sh --status failed: {e}")
    if r.returncode != 0:
        raise Fail(f"heavy.sh --status failed (exit {r.returncode})")
    return r.stdout.decode("utf-8", "replace")


# ------------------------------------------------------------------------ gcloud

class GCS:
    """Every call impersonates the service account; no fallback to the caller's own login."""

    def __init__(self, cfg: Config):
        self.cfg = cfg
        self.gcloud = cfg.program("gcloud")
        self.bucket = cfg.gcs["bucket"]
        self.sa = cfg.gcs["service_account"]

    def env(self) -> dict:
        env = dict(os.environ)
        env.update({
            "CLOUDSDK_STORAGE_PARALLEL_COMPOSITE_UPLOAD_ENABLED": "False",
            "CLOUDSDK_STORAGE_PROCESS_COUNT": "1",
            "CLOUDSDK_STORAGE_THREAD_COUNT": "1",
            "CLOUDSDK_STORAGE_TRACKER_FILES_DIRECTORY": self.cfg.d("work", "gcloud-tracker"),
            "CLOUDSDK_CORE_DISABLE_FILE_LOGGING": "True",
            "CLOUDSDK_CORE_DISABLE_PROMPTS": "1",
            "TMPDIR": self.cfg.d("work", "tmp"),
        })
        return env

    def url(self, obj: str, gen: str | None = None) -> str:
        return f"gs://{self.bucket}/{obj}" + (f"#{gen}" if gen else "")

    def cmd(self, args: list[str], impersonate: bool = True) -> list[str]:
        return [self.gcloud] + args + (
            [f"--impersonate-service-account={self.sa}"] if impersonate else [])

    def run(self, args: list[str], *, impersonate: bool = True, timeout: int = 3600):
        try:
            return subprocess.run(self.cmd(args, impersonate), env=self.env(),
                                  capture_output=True, timeout=timeout)
        except subprocess.TimeoutExpired as e:
            raise Fail(f"gcloud {' '.join(args[:3])} timed out: {e}")

    @staticmethod
    def _norm(d: dict) -> dict:
        meta = d.get("custom_fields") or d.get("metadata") or {}
        return {"name": d.get("name"), "generation": str(d.get("generation")),
                "size": int(d.get("size", -1)), "md5_b64": d.get("md5_hash"),
                "crc32c_b64": d.get("crc32c_hash"), "storage_class": d.get("storage_class"),
                "component_count": d.get("component_count"), "metadata": meta}

    def describe(self, obj: str, gen: str | None = None) -> dict | None:
        r = self.run(["storage", "objects", "describe", self.url(obj, gen), "--format=json"],
                     timeout=600)
        if r.returncode == 0:
            try:
                d = json.loads(r.stdout)
            except json.JSONDecodeError:
                raise Fail(f"gcloud describe {obj}: output is not JSON")
            if isinstance(d, list):
                if len(d) != 1:
                    raise Fail(f"gcloud describe {obj}: {len(d)} results")
                d = d[0]
            return self._norm(d)
        err = r.stderr.decode("utf-8", "replace")
        if NOT_FOUND_RE.search(err):
            return None
        raise Fail(f"gcloud describe {self.url(obj, gen)} failed: {err.strip()[-600:]}")

    def cp_create(self, path: str, obj: str, md5_b64: str, meta: dict) -> tuple[int, str]:
        args = ["storage", "cp", path, self.url(obj), "--if-generation-match=0",
                f"--content-md5={md5_b64}",
                f"--storage-class={self.cfg.gcs['storage_class']}",
                "--custom-metadata=" + ",".join(f"{k}={v}" for k, v in sorted(meta.items()))]
        r = self.run(args, timeout=int(self.cfg.L["upload_timeout_s"]))
        return r.returncode, r.stderr.decode("utf-8", "replace").strip()

    def cat(self, obj: str, gen: str) -> subprocess.Popen:
        if not gen:
            raise Fail(f"refusing to read {obj} without a generation")
        return start(self.cmd(["storage", "cat", self.url(obj, gen)]), stdout=subprocess.PIPE,
                     env=self.env())

    def crc32c(self, path: str) -> str:
        r = self.run(["storage", "hash", "--skip-md5", "--format=json", path],
                     impersonate=False, timeout=7200)
        if r.returncode != 0:
            raise Fail(f"gcloud storage hash {path}: {r.stderr.decode(errors='replace')[-300:]}")
        try:
            d = json.loads(r.stdout)
        except json.JSONDecodeError:
            raise Fail("gcloud storage hash: output is not JSON")
        if isinstance(d, list):
            d = d[0] if d else {}
        v = d.get("crc32c_hash")
        if not v:
            raise Fail("gcloud storage hash: no crc32c_hash in its output")
        return v

    def bucket_describe(self) -> dict:
        r = self.run(["storage", "buckets", "describe", f"gs://{self.bucket}", "--format=json"],
                     timeout=600)
        if r.returncode != 0:
            raise Fail("gcloud storage buckets describe failed (as the service account): "
                       + r.stderr.decode("utf-8", "replace").strip()[-400:])
        return json.loads(r.stdout)

    def bucket_iam(self) -> dict:
        r = self.run(["storage", "buckets", "get-iam-policy", f"gs://{self.bucket}",
                      "--format=json"], timeout=600)
        if r.returncode != 0:
            raise Fail("gcloud storage buckets get-iam-policy failed (as the service account): "
                       + r.stderr.decode("utf-8", "replace").strip()[-400:])
        return json.loads(r.stdout)


def live_note(gcs: GCS, obj: str, gen: str) -> str:
    """For a message about obj#gen not being there: the live generation of the name, if any. An
    object the owner restored from soft delete has a new generation; regen checks it and
    records the mapping (README.md, Restored objects)."""
    try:
        live = gcs.describe(obj)
    except Fail:
        return ""
    if live is None or live["generation"] == str(gen):
        return ""
    return (f" (live generation {live['generation']}: if the owner restored it, the session "
            f"checks and maps it with 'regen --object {obj} --old {gen}'; README.md, Restored "
            "objects)")


def bucket_problems(cfg: Config, gcs: GCS) -> list[str]:
    """The bucket-level assertions (doctor, audit --remote, freeze check). Fails closed: a
    setting that cannot be read is a problem."""
    probs = []
    try:
        d = gcs.bucket_describe()
    except Fail as e:
        return [str(e)]
    want = int(cfg.gcs["soft_delete_seconds"])
    sd = d.get("soft_delete_policy") or {}
    got = sd.get("retentionDurationSeconds", sd.get("retention_duration_seconds"))
    if got is None or int(got) != want:
        probs.append(f"soft delete is {got!r} s, not {want} s")
    if d.get("versioning_enabled"):
        probs.append("object versioning is on")
    fields = [cfg.gcs["retention_field"]] if cfg.gcs.get("retention_field") else \
        ["object_retention", "per_object_retention", "objectRetention"]
    ret = None
    for f in fields:
        if f in d:
            ret = d[f]
            break
    mode = ret.get("mode") if isinstance(ret, dict) else ret
    if mode not in ("Enabled", True, "ENABLED"):
        probs.append(f"per-object retention is not shown as enabled (fields {fields}; record "
                     "the field name at wave 0, item 0.7, in [gcs] retention_field)")
    if d.get("default_storage_class") not in (None, cfg.gcs["storage_class"]):
        probs.append(f"default storage class is {d.get('default_storage_class')}")
    try:
        pol = gcs.bucket_iam()
    except Fail as e:
        probs.append(str(e))
        return probs
    have = set()
    for b in pol.get("bindings", []):
        if b.get("condition"):
            probs.append(f"conditional binding on the bucket: {b.get('role')}")
        for m in b.get("members", []):
            have.add((b["role"], m))
    want_iam = {(b["role"], m) for b in cfg.gcs["bucket_iam"] for m in b["members"]}
    for extra in sorted(have - want_iam):
        probs.append(f"unexpected bucket IAM binding {extra[0]} {extra[1]}")
    for missing in sorted(want_iam - have):
        probs.append(f"missing bucket IAM binding {missing[0]} {missing[1]}")
    return probs


def last_remote_audit(cfg: Config) -> dict | None:
    recs = [r for r in read_jsonl(cfg.d("log", "audit.jsonl")) if r.get("kind") == "remote"]
    return recs[-1] if recs else None


def audited(s: dict) -> bool:
    """A batch whose current attempt audit --remote checks and gc-report protects."""
    return s.get("state") in AUDITED_STATES or bool(s.get("removal_partial"))


def way_on(st: dict) -> str:
    """What to do when the attempt cannot go on (README.md, States and Failures): before the
    approval a new plan; after it plan refuses the batch, so the attempt stays as it is."""
    if st.get("state") in APPROVED_STATES or st.get("removal_partial"):
        return ("the attempt stays approved and protected, and plan refuses the batch: put "
                "back what changed, then run again; if that cannot be done, stop and tell the "
                "owner (README.md, States)")
    return "plan again"


def remote_audit_warning(cfg: Config) -> str | None:
    if not any(audited(s) for s in all_states(cfg)):
        return None
    last = last_remote_audit(cfg)
    limit = int(cfg.A["remote_max_days"])
    if last is None:
        return f"no 'audit --remote' has run yet; it is due at most every {limit} days"
    age = (time.time() - calendar.timegm(time.strptime(last["time"], "%Y-%m-%dT%H:%M:%SZ"))) \
        / 86400
    if age > limit:
        return f"the last 'audit --remote' was {age:.0f} days ago ({last['time']}); due every " \
               f"{limit} days at most"
    return None


# ------------------------------------------------------------------------ age

def recipients_lines(cfg: Config) -> list[str]:
    try:
        with open(cfg.recipients, "rb") as f:
            data = f.read()
    except FileNotFoundError:
        raise Fail(f"{cfg.recipients} is missing (setup, DEPLOY.md)")
    return [ln.strip() for ln in data.decode().splitlines()
            if ln.strip() and not ln.strip().startswith("#")]


def check_recipients(cfg: Config) -> str:
    """The recipients file must be the approved one (site.toml recipients_sha256) and hold
    exactly the configured number of X25519 recipients."""
    want = cfg.site.get("recipients_sha256", "")
    if not HEX64.fullmatch(want or ""):
        raise Fail(f"{cfg.site_path} has no approved recipients_sha256; packing is refused")
    got, _ = sha256_file(cfg.recipients)
    if got != want:
        raise Fail(f"{cfg.recipients} has SHA-256 {got}, not the approved {want}; packing is "
                   "refused")
    lines = recipients_lines(cfg)
    n = int(cfg.Z["recipients"])
    if len(lines) != n or not all(re.fullmatch(r"age1[0-9a-z]{58}", ln) for ln in lines):
        raise Fail(f"{cfg.recipients} must hold exactly {n} age1 X25519 recipients")
    return got


def age_header_stanzas(path: str) -> int:
    """Count the '-> X25519' stanzas in an age v1 file's (plaintext) header."""
    with open(path, "rb") as f:
        head = f.read(64 * KiB)
    lines = head.split(b"\n")
    if not lines or lines[0] != b"age-encryption.org/v1":
        raise Fail(f"{os.path.basename(path)}: not an age v1 file")
    count = 0
    for ln in lines[1:]:
        if ln.startswith(b"---"):
            return count
        if ln.startswith(b"-> "):
            if not ln.startswith(b"-> X25519 "):
                raise Fail(f"{os.path.basename(path)}: unexpected age stanza {ln[:20]!r}")
            count += 1
    raise Fail(f"{os.path.basename(path)}: age header not terminated")


def encrypt_bytes(cfg: Config, data: bytes, out_dir: str, stem: str) -> tuple[str, str, str]:
    """Encrypt a small plaintext (index, manifest, receipt) to <stem>-<sha>.<ext>.age in out_dir
    through an O_EXCL temp file; returns (path, sha256, md5_b64)."""
    age = cfg.program("age")
    tmp = os.path.join(out_dir, f".{stem}.tmp-{_secrets.token_hex(6)}")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    try:
        p = start([age, "-e", "-R", cfg.recipients], stdin=subprocess.PIPE, stdout=fd)
        try:
            p.stdin.write(data)
            p.stdin.close()
        except BrokenPipeError:
            pass
        rc, err = finish(p)
        if rc != 0:
            raise Fail(f"age -e failed for {stem}: {err}")
        os.fsync(fd)
    except BaseException:
        os.close(fd)
        with contextlib.suppress(FileNotFoundError):
            os.unlink(tmp)
        raise
    os.close(fd)
    if age_header_stanzas(tmp) != int(cfg.Z["recipients"]):
        os.unlink(tmp)
        raise Fail(f"{stem}: the age header does not hold exactly {cfg.Z['recipients']} "
                   "X25519 stanzas")
    h, m = hashlib.sha256(), hashlib.md5()
    with open(tmp, "rb") as f:
        for b in iter(lambda: f.read(CHUNK), b""):
            h.update(b)
            m.update(b)
    # the plaintext must come back (local identity)
    back = decrypt_small(cfg, tmp)
    if back != data:
        os.unlink(tmp)
        raise Fail(f"{stem}: decrypting the new file did not give the plaintext back")
    sha = h.hexdigest()
    stem_name, ext = stem.split(".", 1)
    final = os.path.join(out_dir, f"{stem_name}-{sha}.{ext}.age")
    os.chmod(tmp, 0o400)
    os.rename(tmp, final)
    fsync_dir(out_dir)
    return final, sha, b64(m.digest())


def decrypt_small(cfg: Config, path: str) -> bytes:
    r = subprocess.run([cfg.program("age"), "-d", "-i", cfg.identity, path], capture_output=True,
                       timeout=600)
    if r.returncode != 0:
        raise Fail(f"age -d {os.path.basename(path)}: {r.stderr.decode(errors='replace')}")
    return r.stdout


class Decryptor:
    """ciphertext (any binary reader) -> age -d -> zstd -d --long=31 -> tar stream.
    The ciphertext's SHA-256 and MD5 are computed from the same single read."""

    def __init__(self, cfg: Config, src, identity: str | None = None):
        self.age = start([cfg.program("age"), "-d", "-i", identity or cfg.identity],
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        self.zstd = start([cfg.program("zstd"), "-q", "-d", "--long=31", "-c"],
                          stdin=self.age.stdout, stdout=subprocess.PIPE)
        self.age.stdout.close()
        self.sha = hashlib.sha256()
        self.md5 = hashlib.md5()
        self.cipher_bytes = 0
        self.feed_error: BaseException | None = None
        self.thread = threading.Thread(target=self._feed, args=(src,), daemon=True)
        self.thread.start()
        self.tar = HashReader(self.zstd.stdout)

    def _feed(self, src) -> None:
        try:
            while True:
                b = src.read(CHUNK)
                if not b:
                    break
                self.sha.update(b)
                self.md5.update(b)
                self.cipher_bytes += len(b)
                self.age.stdin.write(b)
            self.age.stdin.close()
        except BaseException as e:  # noqa: BLE001 - reported by finish()
            self.feed_error = e
            with contextlib.suppress(Exception):
                self.age.stdin.close()

    def finish(self) -> None:
        self.tar.drain()
        rc_z, err_z = finish(self.zstd)
        rc_a, err_a = finish(self.age)
        self.thread.join()
        if self.feed_error is not None:
            raise Fail(f"reading the ciphertext failed: {self.feed_error}")
        if rc_a != 0:
            raise Fail(f"age -d failed: {err_a}")
        if rc_z != 0:
            raise Fail(f"zstd -d failed: {err_z}")

    def abort(self) -> None:
        kill_quietly(self.zstd, self.age)
        with contextlib.suppress(Exception):
            self.age.stdin.close()
        self.thread.join(timeout=30)


# ------------------------------------------------------------------------ directory access

class DirChain:
    """Open directories below a batch root with openat and O_NOFOLLOW, checking every
    directory's (dev, ino) against the expected values. Keeps only the chain of the current
    directory open (paths are visited in sorted order)."""

    def __init__(self, root: str, expect: dict[str, tuple[int, int]] | None = None):
        self.expect = expect or {}
        # macOS refuses O_NOFOLLOW together with O_NOFOLLOW_ANY (EINVAL); the latter is stricter
        fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | (O_NOFOLLOW_ANY or os.O_NOFOLLOW))
        self._check("", fd)
        self.chain: list[tuple[str, int]] = [("", fd)]

    def _check(self, rel: str, fd: int) -> None:
        exp = self.expect.get(rel)
        if exp is not None:
            st = os.fstat(fd)
            if (st.st_dev, st.st_ino) != tuple(exp):
                os.close(fd)
                raise Changed(f"directory {rel or '.'} is not the planned one (dev/ino differ)")

    def dirfd(self, rel_dir: str) -> int:
        parts = rel_dir.split("/") if rel_dir else []
        keep = 1
        for i, part in enumerate(parts, start=1):
            if keep < len(self.chain) and self.chain[keep][0] == "/".join(parts[:i]):
                keep += 1
            else:
                break
        while len(self.chain) > keep:
            os.close(self.chain.pop()[1])
        for i in range(keep, len(parts) + 1):
            rel = "/".join(parts[:i])
            fd = os.open(parts[i - 1], os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW,
                         dir_fd=self.chain[-1][1])
            self._check(rel, fd)
            self.chain.append((rel, fd))
        return self.chain[-1][1]

    def split(self, rel: str) -> tuple[int, str]:
        d, _, name = rel.rpartition("/")
        return self.dirfd(d), name

    def lstat(self, rel: str) -> os.stat_result | None:
        dfd, name = self.split(rel)
        try:
            return os.stat(name, dir_fd=dfd, follow_symlinks=False)
        except FileNotFoundError:
            return None

    def open_file(self, rel: str) -> int:
        dfd, name = self.split(rel)
        return os.open(name, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=dfd)

    def readlink(self, rel: str) -> str:
        dfd, name = self.split(rel)
        return os.readlink(name, dir_fd=dfd)

    def close(self) -> None:
        while self.chain:
            os.close(self.chain.pop()[1])


def walk_tree(root: str):
    """Yield (rel, name, lstat) for every entry below root, never following links.
    Unreadable directories raise PermissionError with the relative path in filename."""
    stack = [""]
    while stack:
        rel = stack.pop()
        full = os.path.join(root, rel) if rel else root
        try:
            it = os.scandir(full)
        except PermissionError as e:
            e.filename = rel or "."
            raise
        with it:
            for e in it:
                r = f"{rel}/{e.name}" if rel else e.name
                st = e.stat(follow_symlinks=False)
                yield r, e.name, st
                if stat.S_ISDIR(st.st_mode):
                    stack.append(r)


def is_reserved(rel: str) -> bool:
    parts = rel.split("/")
    if parts[0] in RESERVED_ROOT or parts[0] == PARTS_DIR:
        return True
    return any(p in RESERVED_ANY for p in parts)


def is_ignored_new(rel: str) -> bool:
    return any(p in IGNORED_NEW for p in rel.split("/"))


def same_entry(e: dict, st: os.stat_result, *, strict_dir: bool = False) -> bool:
    """Compare an inventory entry with an lstat result. Directories compare type, dev, ino and
    mode (their mtime changes when the stub is written or payload removed)."""
    t = e["t"]
    if t == "d":
        ok = stat.S_ISDIR(st.st_mode)
    elif t == "f":
        ok = stat.S_ISREG(st.st_mode) and st.st_size == e["s"] and st.st_mtime_ns == e["mt"] \
            and st.st_ctime_ns == e["ct"]
    else:
        ok = stat.S_ISLNK(st.st_mode) and st.st_mtime_ns == e["mt"]
    ok = ok and st.st_dev == e["dev"] and st.st_ino == e["ino"] \
        and "%04o" % stat.S_IMODE(st.st_mode) == e["m"]
    if strict_dir and t == "d":
        ok = ok and st.st_mtime_ns == e["mt"]
    return ok


# ------------------------------------------------------------------------ citations (4.4)

def _batch_regexes(cfg: Config):
    cats = "|".join(re.escape(c) for c in cfg.categories)
    stop = r"\s`'\"()<>|\[\]{},;*?，。、；：（）「」『』【】《》！？"
    return re.compile(
        r"(?P<pre>[^\s`'\"()<>|\[\]{}]*?)archives/(?P<cat>" + cats + r")/(?P<name>[^/" + stop +
        r":]+)(?P<sub>(?:/[^" + stop + r"]*)?)")


SUB_TAIL_RE = re.compile(r"(?::\d+(?:[–-]\d+)?)?(?:#.*)?$")
RUN_RE = re.compile(r"(?<![0-9])\d{8}T\d{6}(?:\.\d+)?Z(?![0-9A-Za-z])")
HEXPFX_RE = re.compile(r"(?<![0-9a-fA-F])[0-9a-f]{8,64}(?![0-9a-fA-F])")


def clean_sub(sub: str) -> str:
    sub = SUB_TAIL_RE.sub("", sub)
    sub = sub.strip("/").rstrip(".,:")
    while sub.startswith("./"):
        sub = sub[2:]
    parts = [p for p in sub.split("/") if p not in ("", ".")]
    if ".." in parts:
        return ""
    return "/".join(parts)


class Lines:
    """Line numbers of offsets in a text (bisect over the line starts)."""

    def __init__(self, text: str):
        self.starts = [0] + [m.end() for m in re.finditer("\n", text)]

    def of(self, pos: int) -> int:
        return bisect.bisect_right(self.starts, pos)


def one_line_json(text: str):
    """The value of a text that is one JSON object or array written on one line, else None. An
    object is the tuple of its (key, value) pairs (a key given twice keeps both), an array a
    list."""
    body = text.strip()
    if body[:1] not in ("{", "[") or "\n" in body:
        return None
    try:
        return json.loads(body, object_pairs_hook=tuple)
    except (ValueError, RecursionError):
        return None


def match_batch_refs(cfg: Config, regex, text: str, names, lines: Lines | None = None):
    """Yield (key, sub, lineno) for archive paths in text that name a known batch. A path
    under artifacts/archives/ or another group's archives/ is not one."""
    lines = lines or Lines(text)
    for m in regex.finditer(text):
        pre = m.group("pre")
        if pre.endswith("artifacts/"):
            continue
        g = re.search(r"/projects/([^/]+)/$", pre)
        if g and g.group(1) != cfg.group:
            continue
        key = batch_key(cfg, m.group("cat"), m.group("name").rstrip(".,"))
        if key not in names:
            continue
        yield key, clean_sub(m.group("sub")), lines.of(m.start())


def worktree_names(cfg: Config, key: str) -> list[str]:
    """Directory names at depth 1-2 that look like worktree names (used to find records that
    cite a batch without its path)."""
    root = batch_path(cfg, key)
    deny = set(cfg.C["generic_names"])
    out = set()
    try:
        with os.scandir(root) as it:
            first = [e for e in it if e.is_dir(follow_symlinks=False)]
        for e in first:
            cands = [e.name]
            with contextlib.suppress(OSError):
                with os.scandir(e.path) as it2:
                    cands += [x.name for x in it2 if x.is_dir(follow_symlinks=False)]
            for c in cands:
                if len(c) >= int(cfg.C["min_name_len"]) and ("-" in c or "." in c) \
                        and c not in deny and not c.startswith("."):
                    out.add(c)
    except FileNotFoundError:
        pass
    return sorted(out)


class CitationScan:
    """One pass over the configured sources: artifacts text files, the session memories and
    every repository's origin/main. Collects per batch the file-level citations, the files
    that cite it (by path or worktree name), the run ids, hex prefixes and SHA-256s in those
    files, and the SHA-256s on the citing lines; plus the SHA-256s cited by the K4
    repositories."""

    def __init__(self, cfg: Config, keys: list[str], names: dict[str, list[str]],
                 fetch: bool = True):
        self.cfg = cfg
        self.keys = {k: True for k in keys}
        self.regex = _batch_regexes(cfg)
        self.wt_map: dict[str, list[str]] = {}
        for k, ns in names.items():
            for n in ns:
                self.wt_map.setdefault(n, []).append(k)
        name = r"(?<![\w.-])(" + "|".join(
            re.escape(n) for n in sorted(self.wt_map, key=len, reverse=True)) + ")"
        self.wt_re = re.compile(name + r"(?![\w.-])") if self.wt_map else None
        # for decoded JSON: the letter that runs on from a name there may be \uXXXX in the text,
        # where the name ends at the backslash
        self.wt_decoded_re = re.compile(name + r"(?![0-9A-Za-z_.-])")
        self.fetch = fetch
        self.out = {k: {"paths": {}, "citers": [], "line_shas": {}, "runs": [], "prefixes": [],
                        "state_mentions": []} for k in keys}
        self._runs = {k: set() for k in keys}
        self._pfx = {k: set() for k in keys}
        self.repos: dict[str, str] = {}
        self.k4: set[str] = set()
        self.errors: list[str] = []
        self.sources = 0

    def scan_text(self, where: str, text: str, recent_state: bool = False) -> None:
        self.sources += 1
        hits: dict[str, list[int]] = {}
        lines_ix: Lines | None = None
        if "archives/" in text:
            lines_ix = Lines(text)
            for key, sub, ln in match_batch_refs(self.cfg, self.regex, text, self.keys,
                                                 lines_ix):
                hits.setdefault(key, []).append(ln)
                if sub:
                    self.out[key]["paths"].setdefault(sub, [])
                    if len(self.out[key]["paths"][sub]) < 5:
                        self.out[key]["paths"][sub].append(f"{where}:{ln}")
        if self.wt_re is not None:
            for m in self.wt_re.finditer(text):
                lines_ix = lines_ix or Lines(text)
                ln = lines_ix.of(m.start())
                for key in self.wt_map[m.group(1)]:
                    hits.setdefault(key, []).append(ln)
        if not hits:
            return
        lines = text.split("\n")
        doc = one_line_json(text)
        records = {} if doc is None else self.json_shas(doc)
        runs = set(RUN_RE.findall(text))
        pfx = set(HEXPFX_RE.findall(text))
        for key, lns in hits.items():
            o = self.out[key]
            if len(o["citers"]) < 200:
                o["citers"].append(where)
            self._runs[key] |= runs
            self._pfx[key] |= pfx
            for ln in sorted(set(lns)):
                # one-line JSON is judged by its records; if none of them cites the batch (the
                # text does), by the whole line as any other file
                for sha in records[key] if key in records else HEX64.findall(lines[ln - 1]):
                    o["line_shas"].setdefault(sha, f"{where}:{ln}")
            if recent_state:
                o["state_mentions"].append(where)

    def cited(self, line: str) -> set[str]:
        """The batches a decoded line cites, by path or by worktree name."""
        out = set()
        if "archives/" in line:
            out = {k for k, _, _ in match_batch_refs(self.cfg, self.regex, line, self.keys)}
        if self.wt_re is not None:
            for m in self.wt_decoded_re.finditer(line):
                out.update(self.wt_map[m.group(1)])
        return out

    def json_shas(self, doc) -> dict[str, set[str]]:
        """The SHA-256s that count as on a citing line of one-line JSON (DD-526), for each batch
        it cites. An object or array cites what one of its keys or strings cites. Then all it
        holds counts, at every depth, and the keys and strings of all that holds it; not what
        other objects and arrays beside it hold. A text, a string with newlines before its end,
        has lines of its own: only the citing ones count, unless a key or a string that is no
        text cites the batch beside it, or anything directly in what holds its object does."""
        out: dict[str, set[str]] = {}
        nodes = []  # [the node that holds it, the SHA-256s of its keys and strings, citations]
        todo = [(doc, frozenset(), None)]
        while todo:
            holder, above, parent = todo.pop()
            row, texts, inner = [], [], []
            for k, v in holder if isinstance(holder, tuple) else (("", v) for v in holder):
                if k:
                    row.append(k)
                if isinstance(v, (tuple, list)):
                    inner.append(v)
                elif isinstance(v, str):
                    (texts if "\n" in v.rstrip("\r\n") else row).append(v)
            line = " ".join(row)
            whole = (above | c) if (c := self.cited(line)) else above
            lines = [(self.cited(x), HEX64.findall(x)) for t in texts for x in t.split("\n")]
            by_text = set().union(*(cited for cited, _ in lines))
            here = (whole | by_text) if by_text else whole
            for cited, shas in lines:
                for key in whole | cited if shas else ():
                    out.setdefault(key, set()).update(shas)
            node = [parent, HEX64.findall(line), here]
            nodes.append(node)
            todo += [(v, here, node) for v in inner]
        for parent, shas, cites in reversed(nodes):  # from the inside out
            for key in cites:
                out.setdefault(key, set()).update(shas)
            if parent is not None and not cites <= parent[2]:
                parent[2] = parent[2] | cites
        return out

    def roots(self):
        """The sources in scan order: ("artifacts", dir) and ("memory", dir) for scan_tree,
        ("repo", repository) for scan_repo."""
        cfg = self.cfg
        for pat in cfg.C["artifact_globs"]:
            for top in sorted(glob.glob(os.path.join(cfg.root, pat))):
                if os.path.isdir(top):
                    yield "artifacts", top
        for pat in cfg.C["memory_globs"]:
            for top in sorted(glob.glob(os.path.expanduser(pat))):
                if os.path.isdir(top):
                    yield "memory", top
        for pat in cfg.C["repo_globs"]:
            for repo in sorted(glob.glob(os.path.join(cfg.root, pat))):
                if os.path.exists(os.path.join(repo, ".git")):
                    yield "repo", repo

    def text_files(self, top: str):
        """(name, path, lstat) of every file scan_tree reads under top: regular files up to
        citations.max_text_mib, skipping skip_paths, repository snapshots and skip_dir_names.
        Only lstat; citation_scan_size counts the same files."""
        cfg = self.cfg
        skip_names = set(cfg.C["skip_dir_names"])
        skip_paths = [os.path.realpath(cfg._rp(p)) for p in cfg.C["skip_paths"]]
        maxb = int(cfg.C["max_text_mib"]) * MiB
        for dirpath, dirnames, filenames in os.walk(top, followlinks=False):
            real = os.path.realpath(dirpath)
            if any(real == s or real.startswith(s + "/") for s in skip_paths):
                dirnames[:] = []
                continue
            if dirpath != top and (".git" in filenames or ".git" in dirnames):
                dirnames[:] = []  # a repository snapshot
                continue
            dirnames[:] = sorted(d for d in dirnames if d not in skip_names)
            for fn in sorted(filenames):
                path = os.path.join(dirpath, fn)
                try:
                    st = os.lstat(path)
                except OSError:
                    continue
                if stat.S_ISREG(st.st_mode) and st.st_size <= maxb:
                    yield fn, path, st

    def read_text(self, path: str, size: int) -> bytearray | None:
        """The bytes of a text file whose lstat gave size; None when its first TEXT_HEAD bytes
        hold a NUL, and then nothing more of it is read (DD-402)."""
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
        try:
            data = bytearray()
            while len(data) < TEXT_HEAD and (b := os.read(fd, TEXT_HEAD - len(data))):
                data += b
            if b"\x00" in data:
                return None
            # to the end of the file; one that grows meanwhile is not followed for ever
            while len(data) < size + CHUNK and (b := os.read(fd, CHUNK)):
                data += b
            return data
        finally:
            os.close(fd)

    def scan_tree(self, top: str, label: str) -> None:
        cfg = self.cfg
        recent = time.time() - float(cfg.E["state_recent_days"]) * 86400
        for fn, path, st in self.text_files(top):
            try:
                data = self.read_text(path, st.st_size)
            except OSError:
                continue
            if data is None:
                continue
            rel = os.path.relpath(path, cfg.root)
            is_state = (fn == "STATE.md" or "/handoff/" in "/" + rel) and st.st_mtime > recent
            self.scan_text(f"{label}:{rel}", data.decode("utf-8", "replace"), is_state)

    def git(self, repo: str, args: list[str], timeout: int = 1800) -> subprocess.CompletedProcess:
        env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
        return subprocess.run([self.cfg.program("git"), "-C", repo] + args, capture_output=True,
                              timeout=timeout, env=env)

    def scan_repo(self, repo: str) -> None:
        rel = os.path.relpath(repo, self.cfg.root)
        kept = rel in self.cfg.C.get("unfetched_repos", ())  # its remote is gone
        if self.fetch and not kept:
            r = self.git(repo, ["fetch", "--quiet", "origin"])
            if r.returncode != 0:
                self.errors.append(f"{rel}: git fetch failed: "
                                   f"{r.stderr.decode(errors='replace').strip()[-200:]}")
        r = self.git(repo, ["rev-parse", "--verify", "-q", "origin/main^{commit}"])
        if r.returncode != 0:
            if kept:
                self.errors.append(f"{rel}: no origin/main to scan, and it is never fetched "
                                   "(citations.unfetched_repos)")
            return
        sha = r.stdout.decode().strip()
        self.repos[rel] = sha
        pats = ["archives/(" + "|".join(re.escape(c) for c in self.cfg.categories) + ")/"]
        pats += [re.escape(n) for n in self.wt_map]
        files: set[str] = set()
        for i in range(0, len(pats), 200):
            args = ["grep", "-I", "-l", "-z", "-E"]
            for p in pats[i:i + 200]:
                args += ["-e", p]
            r = self.git(repo, args + [sha, "--"])
            if r.returncode not in (0, 1):
                self.errors.append(f"{rel}: git grep failed")
                continue
            files |= {f.split(":", 1)[1] for f in r.stdout.decode("utf-8", "replace")
                      .split("\0") if f}
        for f in sorted(files):
            r = self.git(repo, ["cat-file", "blob", f"{sha}:{f}"])
            if r.returncode == 0 and len(r.stdout) <= int(self.cfg.C["max_text_mib"]) * MiB:
                self.scan_text(f"git:{rel}@{sha[:12]}:{f}", r.stdout.decode("utf-8", "replace"))
        if rel in self.cfg.C["k4_repos"]:
            r = self.git(repo, ["grep", "-h", "-o", "-I", "-E", "[0-9a-f]{64}", sha, "--"])
            self.k4 |= set(r.stdout.decode().split())

    def run(self) -> dict:
        cfg = self.cfg
        for label, top in self.roots():
            if label == "repo":
                self.scan_repo(top)
            else:
                self.scan_tree(top, label)
        for rel in cfg.C["k4_repos"]:
            if rel not in self.repos:
                self.errors.append(f"K4 repository {rel} was not read")
        for k in self.out:
            self.out[k]["runs"] = sorted(self._runs[k])
            self.out[k]["prefixes"] = sorted(self._pfx[k])
        return {"created": now_iso(), "repos": self.repos, "k4": sorted(self.k4),
                "batches": self.out, "errors": self.errors, "sources": self.sources}


# ------------------------------------------------------------------------ plan (V0)

def is_manifest_name(name: str) -> bool:
    low = name.lower()
    if low == "lake-manifest.json":
        return False
    return (low == "manifest.json" or (fnmatch.fnmatch(low, "*manifest*.json"))
            or name.startswith("MANIFEST") or "SUMS" in name or low.endswith(".sha256")
            or fnmatch.fnmatch(low, "*sha256*.txt") or fnmatch.fnmatch(low, "*sha256*.json"))


SUMS_LINE = re.compile(r"^\\?([0-9a-fA-F]{64}) [ *](.+)$")
PATH_KEYS = ("path", "file", "name", "p", "rel", "relpath", "relative_path", "filename")
SHA_KEYS = ("sha256", "sha256sum", "hash", "h", "digest")


def manifest_rows(name: str, data: bytes) -> tuple[list[tuple[str, str]], bool]:
    """(path, sha256) rows of an existing manifest, and whether it parsed."""
    rows: list[tuple[str, str]] = []
    text = data.decode("utf-8", "replace")
    if name.lower().endswith(".json"):
        try:
            doc = json.loads(text)
        except json.JSONDecodeError:
            return [], False

        def walk(x):
            if isinstance(x, dict):
                pk = next((k for k in PATH_KEYS if isinstance(x.get(k), str)), None)
                sk = next((k for k in SHA_KEYS if isinstance(x.get(k), str)
                           and HEX64.fullmatch(x[k].lower())), None)
                if pk and sk:
                    rows.append((x[pk], x[sk].lower()))
                for k, v in x.items():
                    if isinstance(v, str) and HEX64.fullmatch(v.lower()) and "/" in k:
                        rows.append((k, v.lower()))
                    else:
                        walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        walk(doc)
        return rows, bool(rows)
    for line in text.splitlines():
        m = SUMS_LINE.match(line.strip("\r"))
        if m:
            p = m.group(2)
            if line.startswith("\\"):
                p = p.replace("\\n", "\n").replace("\\\\", "\\")
            rows.append((p, m.group(1).lower()))
    return rows, bool(rows)


def resolve_manifest_path(mdir: str, p: str, files: dict[str, dict]) -> str | None:
    cands = []
    if not p.startswith("/"):
        cands.append(os.path.normpath(os.path.join(mdir, p)) if mdir else os.path.normpath(p))
        cands.append(os.path.normpath(p))
    for c in cands:
        if c in files:
            return c
    parts = [x for x in p.split("/") if x not in ("", ".")]
    for i in range(1, len(parts)):
        c = "/".join(parts[i:])
        if c in files:
            return c
    return None


SECRET_NAME_DEFAULT = ("*.agekey", "*-key.json", "id_*", "kubeconfig*")


def scan_batch(cfg: Config, key: str, cit: dict, k4: set[str], waivers: set[str]) -> tuple[dict,
                                                                                           list]:
    """V0: inventory with SHA-256 of every file (no link followed), existing manifests,
    secrets, the stub set (K1-K5), parts, eligibility. Read-only."""
    root = batch_real(cfg, key)
    name = batch_name(cfg, key)
    held: list[dict] = []
    seen_reasons: dict[str, int] = {}

    def hold(reason: str, detail=None) -> None:
        n = seen_reasons.get(reason, 0)
        seen_reasons[reason] = n + 1
        if n < 20:
            held.append({"reason": reason, "detail": detail})

    rst = os.lstat(root)
    if not stat.S_ISDIR(rst.st_mode):
        raise Fail(f"{key}: not a directory")
    if not os.access(root, os.W_OK | os.X_OK):
        hold("readonly_dir", ".")
    entries: list[dict] = []
    newest = rst.st_mtime_ns
    try:
        for rel, nm, st in walk_tree(root):
            try:
                rel.encode("utf-8")
            except UnicodeEncodeError:
                hold("name_encoding", repr(rel))
                continue
            if "\n" in rel or "\r" in rel:
                hold("name_newline", repr(rel))
                continue
            if is_reserved(rel):
                hold("reserved_name", rel)
            mode = st.st_mode
            if not is_ignored_new(rel):
                newest = max(newest, st.st_mtime_ns)
            e = {"p": rel, "m": "%04o" % stat.S_IMODE(mode), "mt": st.st_mtime_ns,
                 "ct": st.st_ctime_ns, "dev": st.st_dev, "ino": st.st_ino, "s": 0, "h": None,
                 "l": None}
            if stat.S_ISDIR(mode):
                e["t"] = "d"
                if not (mode & stat.S_IWUSR and mode & stat.S_IXUSR and mode & stat.S_IRUSR):
                    hold("readonly_dir", rel)
            elif stat.S_ISREG(mode):
                e["t"] = "f"
                e["s"] = st.st_size
                if st.st_nlink > 1:
                    hold("hardlink", rel)
            elif stat.S_ISLNK(mode):
                e["t"] = "l"
                e["l"] = os.readlink(os.path.join(root, rel))
                try:
                    e["l"].encode("utf-8")
                except UnicodeEncodeError:
                    hold("name_encoding", repr(rel))
            else:
                hold("special_file", rel)
                continue
            entries.append(e)
    except PermissionError as err:
        hold("unreadable", err.filename)
    entries.sort(key=lambda e: pathkey(e["p"]))
    files = {e["p"]: e for e in entries if e["t"] == "f"}
    dirs = {e["p"]: e for e in entries if e["t"] == "d"}
    if "offload" in dirs or "OFFLOADED.md" in files:
        hold("already_offloaded")

    # hash every file; secret scan of text files up to max_text_mib
    name_globs = tuple(cfg.S.get("name_globs", SECRET_NAME_DEFAULT))
    secret_re = re.compile("|".join(cfg.S["patterns"]).encode())
    maxtext = int(cfg.S["max_text_mib"]) * MiB
    expect = {"": (rst.st_dev, rst.st_ino)}
    expect.update({p: (e["dev"], e["ino"]) for p, e in dirs.items()})
    chain = DirChain(root, expect)
    try:
        for e in entries:
            base = e["p"].rsplit("/", 1)[-1]
            if any(fnmatch.fnmatch(base, g) for g in name_globs):
                hold("credential", e["p"])
            if e["t"] != "f":
                continue
            try:
                fd = chain.open_file(e["p"])
            except PermissionError:
                hold("unreadable", e["p"])
                continue
            except Changed as c:
                hold("changed_during_plan", str(c))
                continue
            try:
                st = os.fstat(fd)
                if (st.st_dev, st.st_ino) != (e["dev"], e["ino"]):
                    hold("changed_during_plan", e["p"])
                    continue
                h = hashlib.sha256()
                head = bytearray()
                n = 0
                while True:
                    b = os.read(fd, CHUNK)
                    if not b:
                        break
                    h.update(b)
                    n += len(b)
                    if len(head) <= maxtext:
                        head += b
                st2 = os.fstat(fd)
            finally:
                os.close(fd)
            if n != e["s"] or st2.st_size != e["s"] or st2.st_mtime_ns != e["mt"] \
                    or st2.st_ctime_ns != e["ct"]:
                hold("changed_during_plan", e["p"])
            e["h"] = h.hexdigest()
            if e["s"] <= maxtext and b"\x00" not in head[:8192] and secret_re.search(head):
                hold("credential", e["p"])
    finally:
        chain.close()

    by_sha: dict[str, list[str]] = {}
    for p, e in files.items():
        if e["h"]:
            by_sha.setdefault(e["h"], []).append(p)

    # existing manifests (K2 shapes): every row must match
    manifests = {"checked": [], "unparsed": [], "mismatch": [], "missing": []}
    for p, e in files.items():
        base = p.rsplit("/", 1)[-1]
        if not is_manifest_name(base) or not e["h"]:
            continue
        data = read_rel(root, p, expect)
        rows, ok = manifest_rows(base, data)
        if not ok:
            manifests["unparsed"].append(p)
            continue
        mdir = p.rpartition("/")[0]
        bad = 0
        for mp, msha in rows:
            r = resolve_manifest_path(mdir, mp, files)
            if r is not None:
                if files[r]["h"] != msha:
                    bad += 1
                    if len(manifests["mismatch"]) < 50:
                        manifests["mismatch"].append({"manifest": p, "path": r})
            elif msha not in by_sha:
                bad += 1
                if len(manifests["missing"]) < 50:
                    manifests["missing"].append({"manifest": p, "path": mp})
        manifests["checked"].append({"manifest": p, "rows": len(rows), "bad": bad})
        if bad:
            hold("manifest_mismatch", p)

    # the stub set
    keep: dict[str, str] = {}
    cited_off: list[dict] = []
    offloaded_dirs: list[dict] = []
    L = cfg.L

    def k(p: str, rule: str) -> None:
        keep.setdefault(p, KEEP_LABELS[rule])

    for p, e in files.items():
        depth = p.count("/") + 1
        base = p.rsplit("/", 1)[-1]
        if depth == 1 and e["s"] <= L["k1_top_mib"] * MiB:
            k(p, "K1")
        if p.split("/")[0] in ("scripts", "lists") and depth <= 2 and \
                e["s"] <= L["k1_scripts_mib"] * MiB:
            k(p, "K1")
        if is_manifest_name(base) or (base.startswith("README") and depth <= 3):
            k(p, "K2")
    for p, e in files.items():
        if p.count("/") == 0 and (p.startswith("README") or p.startswith("MANIFEST")) \
                and e["s"] <= L["k1_top_mib"] * MiB:
            text = read_rel(root, p, expect).decode("utf-8", "replace")
            for m in re.finditer(r"`([^`\n]+)`", text):
                c = clean_sub(re.sub(r"^.*?archives/[^/]+/[^/]+/", "", m.group(1).strip()))
                if c in files:
                    k(c, "K1")
    lim_path = L["k3_path_mib"] * MiB
    for sub in sorted(cit.get("paths", {})):
        if sub in files:
            if files[sub]["s"] <= lim_path:
                k(sub, "K3")
            else:
                cited_off.append({"path": sub, "kind": "file", "bytes": files[sub]["s"],
                                  "cited_by": cit["paths"][sub]})
        elif sub in dirs:
            pre = sub + "/"
            mem = [q for q in files if q.startswith(pre)]
            tot = sum(files[q]["s"] for q in mem)
            if tot <= lim_path:
                for q in mem:
                    k(q, "K3")
            else:
                cited_off.append({"path": sub, "kind": "dir", "bytes": tot,
                                  "cited_by": cit["paths"][sub]})
                offloaded_dirs.append({"path": sub, "bytes": tot})
    lim_tok, lim_small = L["k3b_token_mib"] * MiB, L["k3b_file_mib"] * MiB
    runs_in_path: dict[str, list[str]] = {}
    by_pfx8: dict[str, list[str]] = {}
    for q, e in files.items():
        if e["s"] <= lim_small:
            for tok in set(RUN_RE.findall(q)):
                runs_in_path.setdefault(tok, []).append(q)
            if e["h"]:
                by_pfx8.setdefault(e["h"][:8], []).append(q)
    for tok in cit.get("runs", []):
        mem = runs_in_path.get(tok, [])
        if not mem:
            continue
        if sum(files[q]["s"] for q in mem) <= lim_tok:
            for q in mem:
                k(q, "K3b")
        else:
            cited_off.append({"token": tok, "kind": "run", "files": len(mem)})
    for pfx in cit.get("prefixes", []):
        mem = [q for q in by_pfx8.get(pfx[:8], []) if files[q]["h"].startswith(pfx)]
        if not mem:
            continue
        if sum(files[q]["s"] for q in mem) <= lim_tok:
            for q in mem:
                k(q, "K3b")
        else:
            cited_off.append({"token": pfx, "kind": "prefix", "files": len(mem)})
    for p, e in files.items():
        if e["h"] in k4 and e["h"] != EMPTY_SHA256 and e["s"] <= L["k4_mib"] * MiB:
            k(p, "K4")
    for e in entries:
        if e["t"] == "l":
            k(e["p"], "K5")
    missing_sha = sorted(s for s in cit.get("line_shas", {}) if s not in by_sha)
    if missing_sha and "cited_sha_missing" not in waivers:
        hold("cited_sha_missing", missing_sha[:20])

    # parts: stub parts (every directory, every kept entry) first, then payload parts
    cap_b, cap_n = int(L["part_max_mib"]) * MiB, int(L["part_max_members"])
    stub = [e for e in entries if e["t"] == "d" or e["p"] in keep]
    payload = [e for e in entries if e["t"] == "f" and e["p"] not in keep]
    parts: list[dict] = []

    def split(items: list[dict], role: str) -> None:
        cur: list[dict] = []
        cur_b = 0
        for e in items:
            if cur and (cur_b + e["s"] > cap_b or len(cur) + 1 > cap_n):
                parts.append({"role": role, "items": cur})
                cur, cur_b = [], 0
            cur.append(e)
            cur_b += e["s"]
        if cur or (role == "stub" and not parts):
            parts.append({"role": role, "items": cur})

    split(stub, "stub")
    split(payload, "payload")
    exts = tuple(x.lower() for x in cfg.Z["compressed_exts"])
    part_meta = []
    for n, part in enumerate(parts):
        plain = sum(e["s"] for e in part["items"])
        comp = sum(e["s"] for e in part["items"] if e["p"].lower().endswith(exts))
        level = cfg.Z["fast_level"] if plain and comp >= cfg.Z["compressed_fraction"] * plain \
            else cfg.Z["level"]
        for e in part["items"]:
            e["part"] = n
        part_meta.append({"n": n, "role": part["role"], "members": len(part["items"]),
                          "file_bytes": plain, "level": level})
    for e in entries:
        e["keep"] = keep.get(e["p"])
        e.setdefault("part", None)

    total = sum(e["s"] for e in files.values())
    stub_bytes = sum(files[p]["s"] for p in keep if p in files)
    payload_bytes = total - stub_bytes
    cap = max(int(L["stub_cap_min_gib"] * GiB), int(total * L["stub_cap_fraction"]))
    if stub_bytes > cap:
        hold("stub_cap", {"stub_bytes": stub_bytes, "cap": cap})
    if payload_bytes < int(L["min_payload_mib"]) * MiB:
        hold("small_payload", {"payload_bytes": payload_bytes})
    if (time.time_ns() - newest) < int(cfg.E["min_age_days"]) * 86400 * 10 ** 9:
        hold("too_new", {"newest": now_iso(newest / 1e9)})
    top = [e["p"] for e in entries if "/" not in e["p"] and e["t"] == "f"]
    has_doc = any(fnmatch.fnmatch(p, g) for p in top for g in cfg.E["doc_globs"])
    has_result = any(fnmatch.fnmatch(p, g) for p in top for g in cfg.E["result_globs"])
    if not (has_doc and has_result) and "incomplete_docs" not in waivers:
        hold("incomplete_docs", {"doc": has_doc, "result": has_result})
    if cit.get("state_mentions") and "mentioned_in_state" not in waivers:
        hold("mentioned_in_state", cit["state_mentions"][:10])
    by_rule: dict[str, list[int]] = {}
    for p, lab in keep.items():
        r = by_rule.setdefault(lab, [0, 0])
        r[0] += 1
        r[1] += files[p]["s"] if p in files else 0
    plan = {
        "schema": SCHEMA_PLAN, "batch": key, "name": name, "path": root,
        "volume_uuid": cfg.volume_uuid, "root": {"dev": rst.st_dev, "ino": rst.st_ino,
                                                 "m": "%04o" % stat.S_IMODE(rst.st_mode),
                                                 "mt": rst.st_mtime_ns},
        "created": now_iso(), "tool": TOOL_ID,
        "counts": {"files": len(files), "dirs": len(dirs),
                   "links": sum(1 for e in entries if e["t"] == "l"), "bytes": total,
                   "newest_mtime": now_iso(newest / 1e9)},
        "keep": {"files": sum(1 for p in keep if p in files), "bytes": stub_bytes,
                 "by_rule": {k_: {"entries": v[0], "bytes": v[1]} for k_, v in
                             sorted(by_rule.items())}},
        "payload": {"files": len(payload), "bytes": payload_bytes},
        "stub_cap": cap, "parts": part_meta, "cited_but_offloaded": cited_off,
        "offloaded_dirs": offloaded_dirs, "manifests": manifests,
        "citations": {"paths": len(cit.get("paths", {})), "citers": cit.get("citers", [])[:50],
                      "line_shas_missing": missing_sha[:50]},
        "waivers": sorted(waivers), "held": held, "eligible": not held,
    }
    return plan, entries


def read_rel(root: str, rel: str, expect: dict) -> bytes:
    chain = DirChain(root, expect)
    try:
        fd = chain.open_file(rel)
        try:
            out = bytearray()
            while True:
                b = os.read(fd, CHUNK)
                if not b:
                    break
                out += b
            return bytes(out)
        finally:
            os.close(fd)
    finally:
        chain.close()


def inventory_bytes(entries: list[dict]) -> bytes:
    return "".join(jdump(e) + "\n" for e in entries).encode()


def load_plan(cfg: Config, st: dict) -> tuple[dict, list[dict]]:
    """Load the batch's plan and inventory and check both hashes."""
    pl = st["plan"]
    with open(pl["path"], "rb") as f:
        raw = f.read()
    if sha256_bytes(raw) != pl["sha256"]:
        raise Fail(f"{st['batch']}: the plan file changed (SHA-256 differs); {way_on(st)}")
    plan = json.loads(raw)
    inv_path = os.path.join(os.path.dirname(pl["path"]), plan["inventory"]["file"])
    with open(inv_path, "rb") as f:
        inv_gz = f.read()
    if sha256_bytes(inv_gz) != plan["inventory"]["sha256"]:
        raise Fail(f"{st['batch']}: the inventory changed (SHA-256 differs); {way_on(st)}")
    entries = [json.loads(line) for line in gzip.decompress(inv_gz).splitlines() if line]
    return plan, entries


# ------------------------------------------------------------------------ pack (V1)

def sums_text(items: list[dict]) -> bytes:
    """shasum -a 256 -c format, paths relative to the batch directory."""
    out = []
    for e in items:
        if e["t"] != "f":
            continue
        p = e["p"]
        if "\\" in p:
            out.append("\\" + e["h"] + "  " + p.replace("\\", "\\\\"))
        else:
            out.append(e["h"] + "  " + p)
    return ("\n".join(out) + ("\n" if out else "")).encode()


def tarinfo(name: str, e: dict) -> tarfile.TarInfo:
    ti = tarfile.TarInfo(name)
    ti.mode = int(e["m"], 8)
    ti.mtime = e["mt"] // 10 ** 9
    ti.uid = ti.gid = 0
    ti.uname = ti.gname = ""
    if e["t"] == "d":
        ti.type = tarfile.DIRTYPE
    elif e["t"] == "l":
        ti.type = tarfile.SYMTYPE
        ti.linkname = e["l"]
    else:
        ti.type = tarfile.REGTYPE
        ti.size = e["s"]
    return ti


def pack_part(cfg: Config, st: dict, n: int) -> dict:
    """Pack one part: tar (from the plan, every file re-hashed and its lstat compared) -> zstd
    -> age into an O_EXCL temp file; then the local round trip (V1) from one read of the
    ciphertext; then chmod 0400 and rename to part-NNNN-<sha>.tar.zst.age."""
    key = st["batch"]
    plan, entries = load_plan(cfg, st)
    meta = plan["parts"][n]
    items = [e for e in entries if e["part"] == n]
    if len(items) != meta["members"]:
        raise Fail(f"{key}: part {n}: {len(items)} members, the plan says {meta['members']}")
    root = batch_real(cfg, key)
    if os.lstat(root).st_ino != plan["root"]["ino"]:
        raise Changed(f"{key}: the batch directory is not the planned one")
    name = plan["name"]
    check_recipients(cfg)
    adir = st["attempt_dir"]
    sums_name = f"{name}/{PARTS_DIR}/part-{n:04d}.SHA256SUMS"
    sums = sums_text(items)
    plain = sum(e["s"] for e in items)
    need_space(cfg, int(plain * 1.3) + int(cfg.L["pack_headroom_gib"] * GiB), f"part {n}")
    tmp = os.path.join(adir, f".part-{n:04d}.tmp-{_secrets.token_hex(6)}")
    out_fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    zstd = age = None
    expect = {"": (plan["root"]["dev"], plan["root"]["ino"])}
    expect.update({e["p"]: (e["dev"], e["ino"]) for e in entries if e["t"] == "d"})
    try:
        zcmd = [cfg.program("zstd"), "-q", f"-{meta['level']}", f"--long={cfg.Z['long']}",
                f"-T{cfg.Z['threads']}", f"--size-hint={max(plain, 1)}", "-c"]
        zstd = start(zcmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        age = start([cfg.program("age"), "-e", "-R", cfg.recipients], stdin=zstd.stdout,
                    stdout=out_fd)
        zstd.stdout.close()
        hw = HashWriter(zstd.stdin)
        chain = DirChain(root, expect)
        try:
            with tarfile.open(fileobj=hw, mode="w|", format=tarfile.PAX_FORMAT,
                              encoding="utf-8", errors="strict") as tar:
                ti = tarfile.TarInfo(sums_name)
                ti.size, ti.mode, ti.mtime, ti.uname, ti.gname = len(sums), 0o644, 0, "", ""
                tar.addfile(ti, io.BytesIO(sums))
                for e in items:
                    add_member(tar, chain, name, e)
        finally:
            chain.close()
        zstd.stdin.close()
        rc_z, err_z = finish(zstd)
        rc_a, err_a = finish(age)
        if rc_z != 0 or rc_a != 0:
            raise Fail(f"{key}: part {n}: zstd exit {rc_z} {err_z!r}, age exit {rc_a} {err_a!r}")
        os.fsync(out_fd)
    except BaseException:
        kill_quietly(zstd, age)
        os.close(out_fd)
        with contextlib.suppress(FileNotFoundError):
            os.unlink(tmp)
        raise
    os.close(out_fd)
    try:
        if age_header_stanzas(tmp) != int(cfg.Z["recipients"]):
            raise Fail(f"{key}: part {n}: the age header does not hold exactly "
                       f"{cfg.Z['recipients']} X25519 stanzas; the part is void")
        members, cipher = verify_local(cfg, tmp, name, sums_name, sums, items)
        if members["tar_sha256"] != hw.h.hexdigest() or members["tar_bytes"] != hw.n:
            raise Fail(f"{key}: part {n}: the tar stream read back differs from the one written")
    except BaseException:
        with contextlib.suppress(FileNotFoundError):
            os.unlink(tmp)
        raise
    final = os.path.join(adir, f"part-{n:04d}-{cipher['sha256']}.tar.zst.age")
    os.chmod(tmp, 0o400)
    os.rename(tmp, final)
    mem_bytes = members["list"]
    mem_path = os.path.join(adir, f"part-{n:04d}.members.jsonl")
    write_atomic(mem_path, mem_bytes, 0o400)
    fsync_dir(adir)
    return {"n": n, "role": meta["role"], "file": os.path.basename(final),
            "sha256": cipher["sha256"], "md5_b64": cipher["md5_b64"], "bytes": cipher["bytes"],
            "tar_sha256": hw.h.hexdigest(), "plain_bytes": hw.n, "members": len(items),
            "members_file": os.path.basename(mem_path), "members_sha256": sha256_bytes(mem_bytes),
            "level": meta["level"], "packed": now_iso()}


def add_member(tar: tarfile.TarFile, chain: DirChain, name: str, e: dict) -> None:
    rel = e["p"]
    st = chain.lstat(rel)
    if st is None or not same_entry(e, st):
        raise Changed(f"{rel}: changed since the plan (lstat differs or gone)")
    ti = tarinfo(f"{name}/{rel}", e)
    if e["t"] == "l":
        if chain.readlink(rel) != e["l"]:
            raise Changed(f"{rel}: link text changed since the plan")
        tar.addfile(ti)
        return
    if e["t"] == "d":
        tar.addfile(ti)
        return
    fd = chain.open_file(rel)
    try:
        st1 = os.fstat(fd)
        if (st1.st_dev, st1.st_ino) != (e["dev"], e["ino"]):
            raise Changed(f"{rel}: not the planned file (dev/ino)")
        feed = FdFeeder(fd)
        try:
            tar.addfile(ti, feed)
        except OSError as err:
            raise Changed(f"{rel}: read failed while packing: {err}")
        st2 = os.fstat(fd)
    finally:
        os.close(fd)
    st3 = chain.lstat(rel)
    if feed.h.hexdigest() != e["h"] or feed.n != e["s"] or st2.st_size != e["s"] \
            or st2.st_mtime_ns != e["mt"] or st2.st_ctime_ns != e["ct"] or st3 is None \
            or not same_entry(e, st3):
        raise Changed(f"{rel}: changed while packing (hash or lstat differs from the plan)")


def verify_local(cfg: Config, path: str, name: str, sums_name: str, sums: bytes,
                 items: list[dict]) -> tuple[dict, dict]:
    """V1 round trip: one read of the ciphertext feeds SHA-256/MD5 and age -d; every member is
    compared (type, size, SHA-256, link text, mode); the set must equal the plan's; read to
    EOF."""
    want = {f"{name}/{e['p']}": e for e in items}
    got: dict[str, dict] = {}
    first = True
    with open(path, "rb") as src:
        dec = Decryptor(cfg, src)
        try:
            with tarfile.open(fileobj=dec.tar, mode="r|", encoding="utf-8",
                              errors="strict") as tar:
                for m in tar:
                    mname = m.name.rstrip("/")
                    if first:
                        first = False
                        if mname != sums_name or not m.isfile():
                            raise Fail(f"first member is {mname!r}, not {sums_name}")
                        if tar.extractfile(m).read() != sums:
                            raise Fail("the SHA256SUMS member differs")
                        continue
                    e = want.get(mname)
                    if e is None:
                        raise Fail(f"unexpected member {mname!r}")
                    if mname in got:
                        raise Fail(f"member {mname!r} appears twice")
                    got[mname] = check_member(tar, m, e)
            dec.finish()
        except BaseException:
            dec.abort()
            raise
    if first:
        raise Fail("the part is empty")
    if len(got) != len(items):
        missing = [k for k in want if k not in got]
        raise Fail(f"{len(missing)} planned members missing from the part, e.g. {missing[:3]}")
    # the V1 member list: what was read back, in the plan's order
    lines = [jdump(got[f"{name}/{e['p']}"]) for e in items]
    listing = ("\n".join(lines) + "\n").encode() if lines else b""
    return ({"tar_sha256": dec.tar.h.hexdigest(), "tar_bytes": dec.tar.n, "list": listing},
            {"sha256": dec.sha.hexdigest(), "md5_b64": b64(dec.md5.digest()),
             "bytes": dec.cipher_bytes})


def check_member(tar: tarfile.TarFile, m: tarfile.TarInfo, e: dict) -> dict:
    """Compare one member with its index entry; return what was read (p, t, s, h, l)."""
    if "%04o" % (m.mode & 0o7777) != e["m"]:
        raise VerifyFailed(f"{e['p']}: mode {m.mode:o} differs from {e['m']}")
    rec = {"p": e["p"], "t": e["t"], "s": 0, "h": None, "l": None}
    if e["t"] == "d":
        if not m.isdir():
            raise VerifyFailed(f"{e['p']}: not a directory in the part")
    elif e["t"] == "l":
        if not m.issym() or m.linkname != e["l"]:
            raise VerifyFailed(f"{e['p']}: link differs in the part")
        rec["l"] = m.linkname
    else:
        if not m.isreg() or m.size != e["s"]:
            raise VerifyFailed(f"{e['p']}: type or size differs in the part")
        f = tar.extractfile(m)
        h = hashlib.sha256()
        n = 0
        for b in iter(lambda: f.read(CHUNK), b""):
            h.update(b)
            n += len(b)
        if n != e["s"] or h.hexdigest() != e["h"]:
            raise VerifyFailed(f"{e['p']}: content differs in the part")
        rec["s"], rec["h"] = n, h.hexdigest()
    return rec


# ------------------------------------------------------------------------ upload, V2 and V3

def object_meta(st: dict, part: dict | None, kind: str) -> dict:
    meta = {"attempt": st["attempt"], "plan-sha256": st["plan"]["sha256"], "tool": TOOL_ID}
    if part is not None:
        meta.update({"sha256": part["sha256"], "tar-sha256": part["tar_sha256"],
                     "plain-bytes": str(part["plain_bytes"]), "members": str(part["members"]),
                     "part": "%04d" % part["n"]})
    else:
        meta["kind"] = kind
    return meta


def upload_object(cfg: Config, gcs: GCS, st: dict, rec: dict, path: str, meta: dict) -> None:
    """V2: create the object with --if-generation-match=0 and --content-md5. Any failure:
    describe the name; absent -> retry; present and matching -> accept; otherwise name-taken.
    Then describe and record the generation."""
    obj = rec["object"]
    meta = dict(meta, sha256=rec["sha256"])
    tries = int(cfg.L["upload_tries"])
    for attempt in range(1, tries + 1):
        rc, err = gcs.cp_create(path, obj, rec["md5_b64"], meta)
        d = gcs.describe(obj)
        if d is None:
            if rc == 0:
                raise Fail(f"{obj}: gcloud cp exited 0 but the object is not there")
            warn(f"{obj}: upload failed (exit {rc}), object absent; retry {attempt}/{tries}: "
                 f"{err[-300:]}")
            continue
        if d["size"] == rec["bytes"] and d["md5_b64"] == rec["md5_b64"] \
                and d["metadata"].get("sha256") == rec["sha256"]:
            if rc != 0:
                warn(f"{obj}: gcloud cp exited {rc} but the object is there and matches")
            break
        st.setdefault("name_taken", []).append({"object": obj, "generation": d["generation"]})
        way = ("the attempt stays approved and protected: stop and tell the owner (README.md, "
               "Failures)" if st.get("state") in APPROVED_STATES
               else "the attempt is void; plan again")
        raise Fail(f"{obj}: name taken by a different object (generation {d['generation']}); "
                   f"{way}")
    else:
        raise Fail(f"{obj}: upload failed {tries} times")
    problems = []
    if d["storage_class"] != cfg.gcs["storage_class"]:
        problems.append(f"storage class {d['storage_class']}")
    if d.get("component_count"):
        problems.append("composite object")
    if problems:
        st.setdefault("name_taken", []).append({"object": obj, "generation": d["generation"]})
        raise Fail(f"{obj}: {', '.join(problems)}; the attempt is void")
    rec["generation"] = d["generation"]
    rec["crc32c_remote"] = d.get("crc32c_b64")
    rec["uploaded"] = now_iso()


def readback(cfg: Config, gcs: GCS, rec: dict, gen: str | None = None) -> None:
    """V3: stream the object's current generation (the recorded one, or the one regen mapped it
    to; regen passes the new one as gen) and compare SHA-256 and length with the local values
    (gcloud storage cat does not check them itself)."""
    gen = gen or gen_map(cfg).follow(rec["object"], rec["generation"])[0]
    p = gcs.cat(rec["object"], gen)
    h = hashlib.sha256()
    n = 0
    for b in iter(lambda: p.stdout.read(CHUNK), b""):
        h.update(b)
        n += len(b)
    rc, err = finish(p)
    if rc != 0:
        raise Fail(f"V3 {rec['object']}#{gen}: gcloud cat exit {rc}: {err[-300:]}")
    if h.hexdigest() != rec["sha256"] or n != rec["bytes"]:
        raise VerifyFailed(f"V3 {rec['object']}#{gen}: read back {n} bytes with "
                           f"SHA-256 {h.hexdigest()}, expected {rec['bytes']} / {rec['sha256']}")
    rec["v3"] = now_iso()


def ensure_meta_objects(cfg: Config, gcs: GCS) -> None:
    """Upload v1/_meta/: RECOVERY.md, this tool and the recipients file, content-addressed
    (the service account cannot overwrite, so a changed file gets a new name)."""
    pre = cfg.gcs["prefix"] + "/_meta/"
    srcs = [(os.path.join(HERE, "RECOVERY.md"), "RECOVERY-{sha}.md"),
            (SCRIPT, "tool/archive_offload-{sha}.py"),
            (cfg.recipients, "recipients-{sha}.txt")]
    done = read_jsonl(cfg.d("log", "meta-objects.jsonl"))
    have = {r["object"] for r in done}
    for path, pattern in srcs:
        sha, size = sha256_file(path)
        obj = pre + pattern.format(sha=sha)
        if obj in have:
            continue
        with open(path, "rb") as f:
            md5 = b64(hashlib.md5(f.read()).digest())
        rec = {"object": obj, "sha256": sha, "md5_b64": md5, "bytes": size}
        d = gcs.describe(obj)
        if d is None:
            fake = {"attempt": "-", "plan": {"sha256": "-"}}
            upload_object(cfg, gcs, fake, rec, path, object_meta(fake, None, "meta"))
        elif d["md5_b64"] == md5 and d["size"] == size:
            rec["generation"] = d["generation"]
        else:
            raise Fail(f"{obj} exists with different content")
        readback(cfg, gcs, rec)
        append_jsonl(cfg.d("log", "meta-objects.jsonl"), dict(rec, time=now_iso()))


# ------------------------------------------------------------------------ deep check (V4)

def deep_part(cfg: Config, st: dict, n: int) -> dict:
    """V4: download the exact generation, age -d, zstd -d, bsdtar -x, shasum -c, and compare
    byte for byte with the originals on disk; then remove the extracted tree."""
    key = st["batch"]
    plan, entries = load_plan(cfg, st)
    part = st["parts"][n]
    items = [e for e in entries if e["part"] == n]
    need_space(cfg, part["plain_bytes"] + int(cfg.L["restore_headroom_gib"] * GiB),
               f"V4 of part {n}")
    gcs = GCS(cfg)
    work = os.path.join(st["attempt_dir"], f"deep-{n:04d}-{_secrets.token_hex(4)}")
    os.mkdir(work, 0o700)
    try:
        cipher = os.path.join(work, "p.age")
        p = gcs.cat(part["object"], gen_map(cfg).follow(part["object"], part["generation"])[0])
        h = hashlib.sha256()
        fd = os.open(cipher, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        try:
            for b in iter(lambda: p.stdout.read(CHUNK), b""):
                h.update(b)
                write_all(fd, b)
        finally:
            os.close(fd)
        rc, err = finish(p)
        if rc != 0:
            raise Fail(f"V4 part {n}: download exit {rc} ({err[-200:]})")
        if h.hexdigest() != part["sha256"]:
            raise VerifyFailed(f"V4 part {n}: the downloaded generation's SHA-256 differs")
        out = os.path.join(work, "x")
        os.mkdir(out, 0o700)
        # The tar stream passes through this process on its way to bsdtar: bsdtar may stop
        # reading after the end-of-archive blocks, so the rest is drained here (no SIGPIPE in
        # zstd) and the whole stream's SHA-256 is compared with the one recorded at V1.
        with open(cipher, "rb") as src:
            dec = Decryptor(cfg, src)
            t = start([cfg.program("bsdtar"), "-x", "-p", "-f", "-", "-C", out],
                      stdin=subprocess.PIPE)
            try:
                closed = False
                for b in iter(lambda: dec.tar.read(CHUNK), b""):
                    if not closed:
                        try:
                            t.stdin.write(b)
                        except BrokenPipeError:
                            closed = True
                with contextlib.suppress(BrokenPipeError):
                    t.stdin.close()
                rc_t, err_t = finish(t)
                dec.finish()
            except BaseException:
                dec.abort()
                kill_quietly(t)
                raise
        if rc_t != 0:
            raise Fail(f"V4 part {n}: bsdtar exit {rc_t}: {err_t[-300:]}")
        if dec.tar.h.hexdigest() != part["tar_sha256"]:
            raise VerifyFailed(f"V4 part {n}: the tar stream's SHA-256 differs from V1")
        bdir = os.path.join(out, plan["name"])
        sums = os.path.join(bdir, PARTS_DIR, f"part-{n:04d}.SHA256SUMS")
        nfiles = sum(1 for e in items if e["t"] == "f")
        if nfiles == 0:
            # a part of directories and links only: its list is empty, and shasum -c refuses
            # an empty list
            if os.path.getsize(sums) != 0:
                raise VerifyFailed(f"V4 part {n}: the list of a part without files is not empty")
            r_ok = 0
        else:
            r = subprocess.run([cfg.program("shasum"), "-a", "256", "-c",
                                f"{PARTS_DIR}/part-{n:04d}.SHA256SUMS"], cwd=bdir,
                               capture_output=True)
            if r.returncode != 0:
                out_text = (r.stdout + r.stderr).decode(errors="replace")
                raise VerifyFailed(f"V4 part {n}: shasum -c failed: {out_text[-400:]}")
            r_ok = r.stdout.count(b": OK")
            if r_ok != nfiles:
                raise VerifyFailed(f"V4 part {n}: shasum -c checked {r_ok} files, the part "
                                   f"has {nfiles}")
        compare_tree(plan, entries, items, bdir, batch_real(cfg, key))
        return {"n": n, "v4": now_iso(), "shasum_lines": r_ok}
    finally:
        rm_tree(work)


def compare_tree(plan: dict, entries: list[dict], items: list[dict], xdir: str,
                 root: str) -> None:
    """The extracted tree holds exactly the part's members (and the directories leading to
    them), each equal to the original on disk: type, mode, link text, bytes."""
    want = {e["p"]: e for e in items}
    found = set()
    for rel, nm, st in walk_tree(xdir):
        if rel == PARTS_DIR or rel.startswith(PARTS_DIR + "/"):
            continue
        e = want.get(rel)
        if e is None:
            if stat.S_ISDIR(st.st_mode) and any(p.startswith(rel + "/") for p in want):
                continue
            raise VerifyFailed(f"V4: unexpected entry {rel!r} in the extracted part")
        found.add(rel)
    if found != set(want):
        raise VerifyFailed(f"V4: {len(set(want) - found)} members missing after extraction")
    expect = {"": (plan["root"]["dev"], plan["root"]["ino"])}
    expect.update({e["p"]: (e["dev"], e["ino"]) for e in entries if e["t"] == "d"})
    chain = DirChain(root, expect)
    try:
        for rel in sorted(want, key=pathkey):
            e = want[rel]
            xp = os.path.join(xdir, rel)
            xs = os.lstat(xp)
            if "%04o" % stat.S_IMODE(xs.st_mode) != e["m"]:
                raise VerifyFailed(f"V4: {rel}: mode differs after extraction")
            if e["t"] == "d":
                if not stat.S_ISDIR(xs.st_mode):
                    raise VerifyFailed(f"V4: {rel}: not a directory")
                continue
            if e["t"] == "l":
                if not stat.S_ISLNK(xs.st_mode) or os.readlink(xp) != e["l"] \
                        or chain.readlink(rel) != e["l"]:
                    raise VerifyFailed(f"V4: {rel}: link differs")
                continue
            if not stat.S_ISREG(xs.st_mode) or xs.st_size != e["s"]:
                raise VerifyFailed(f"V4: {rel}: type or size differs")
            ofd = chain.open_file(rel)
            try:
                with open(xp, "rb") as xf:
                    while True:
                        a = xf.read(CHUNK)
                        b = os.read(ofd, CHUNK)
                        while len(b) < len(a):
                            more = os.read(ofd, len(a) - len(b))
                            if not more:
                                break
                            b += more
                        if a != b:
                            raise VerifyFailed(f"V4: {rel}: bytes differ from the original")
                        if not a:
                            break
            finally:
                os.close(ofd)
    finally:
        chain.close()


def rm_tree(path: str) -> None:
    def onexc(func, p, exc):
        with contextlib.suppress(OSError):
            os.chmod(os.path.dirname(p), 0o700)
            os.chmod(p, 0o700, follow_symlinks=False)
        func(p)
    if os.path.lexists(path):
        shutil.rmtree(path, onexc=onexc)


# ------------------------------------------------------------------------ index, manifest

def index_bytes(st: dict, plan: dict, entries: list[dict]) -> bytes:
    head = {"schema": SCHEMA_INDEX, "batch": st["batch"], "attempt": st["attempt"],
            "plan_sha256": st["plan"]["sha256"]}
    lines = [jdump(head)]
    for e in entries:
        lines.append(jdump({k: e[k] for k in ("p", "t", "m", "s", "mt", "ct", "dev", "ino", "h",
                                              "l", "part", "keep")}))
    return gzip_bytes(("\n".join(lines) + "\n").encode())


def manifest_doc(cfg: Config, st: dict) -> dict:
    return {
        "schema": SCHEMA_MANIFEST, "batch": st["batch"], "attempt": st["attempt"],
        "plan_sha256": st["plan"]["sha256"], "recipients_sha256": st["recipients_sha256"],
        "parts": [{k: p[k] for k in ("n", "role", "object", "generation", "bytes", "sha256",
                                      "md5_b64", "crc32c_b64", "tar_sha256", "plain_bytes",
                                      "members", "members_sha256")} for p in st["parts"]],
        "index": {k: st["index"][k] for k in ("object", "generation", "sha256", "plain_sha256")},
        "tool": TOOL_ID}


# ------------------------------------------------------------------------ the run pipeline

def start_attempt(cfg: Config, st: dict) -> None:
    st["attempt"] = now_stamp()
    adir = cfg.d("work", "attempts", keyfs(st["batch"]), st["attempt"])
    os.makedirs(adir, mode=0o700)
    st["attempt_dir"] = adir
    st["parts"] = []
    st["recipients_sha256"] = check_recipients(cfg)
    event(cfg, "attempt", st["batch"], attempt=st["attempt"], plan_sha256=st["plan"]["sha256"])


def step_pack(cfg: Config, st: dict, lock: BatchLock) -> None:
    plan, entries = load_plan(cfg, st)
    if not st.get("attempt"):
        start_attempt(cfg, st)
        save_state(cfg, st)
    done = {p["n"] for p in st["parts"]}
    for meta in plan["parts"]:
        n = meta["n"]
        if n in done:
            continue
        res = os.path.join(st["attempt_dir"], f"part-{n:04d}.result.json")
        short = meta["file_bytes"] <= int(cfg.L["short_max_mib"]) * MiB
        say(f"{st['batch']}: packing part {n} ({meta['role']}, {meta['members']} members, "
            f"{human(meta['file_bytes'])})")
        try:
            run_inner(cfg, "_pack", ["--batch", st["batch"], "--part", str(n), "--result", res],
                      short=short, lock=lock)
        except HeavyNotRun:
            raise
        except Fail:
            if os.path.exists(res + ".changed"):
                raise Changed(f"{st['batch']}: the batch changed while packing part {n}; the "
                              "attempt is void; plan again")
            raise
        with open(res, "rb") as f:
            r = json.load(f)
        r["object"] = f"{object_prefix(cfg, st['batch'], st['attempt'])}/{r['file']}"
        st["parts"].append(r)
        st["parts"].sort(key=lambda p: p["n"])
        save_state(cfg, st)
        event(cfg, "packed", st["batch"], attempt=st["attempt"], part=n, sha256=r["sha256"])
    if not st.get("index"):
        data = index_bytes(st, plan, entries)
        ipath = os.path.join(st["attempt_dir"], "index.jsonl.gz")
        if os.path.exists(ipath):
            with open(ipath, "rb") as f:
                if f.read() != data:
                    raise Fail(f"{st['batch']}: an index of this attempt already exists and "
                               "differs")
        else:
            write_atomic(ipath, data, 0o400, exclusive=True)
        enc, sha, md5 = encrypt_bytes(cfg, data, st["attempt_dir"], "index.jsonl.gz")
        st["index"] = {"file": os.path.basename(enc), "sha256": sha, "md5_b64": md5,
                       "bytes": os.path.getsize(enc), "plain_sha256": sha256_bytes(data),
                       "object": f"{object_prefix(cfg, st['batch'], st['attempt'])}/"
                                 f"{os.path.basename(enc)}"}
    st["state"] = "packed"
    save_state(cfg, st)


def step_upload(cfg: Config, st: dict) -> None:
    gcs = GCS(cfg)
    with upload_lock(cfg):
        ensure_meta_objects(cfg, gcs)
        for part in st["parts"]:
            if part.get("generation"):
                continue
            path = os.path.join(st["attempt_dir"], part["file"])
            if cfg.L["crc32c"]:
                part["crc32c_b64"] = gcs.crc32c(path)
            else:
                part["crc32c_b64"] = None
            say(f"{st['batch']}: uploading part {part['n']} ({human(part['bytes'])})")
            try:
                upload_object(cfg, gcs, st, part, path, object_meta(st, part, "part"))
            finally:
                save_state(cfg, st)
            if part.get("crc32c_b64") and part.get("crc32c_remote") and \
                    part["crc32c_b64"] != part["crc32c_remote"]:
                st.setdefault("name_taken", []).append({"object": part["object"],
                                                        "generation": part["generation"]})
                raise Fail(f"{part['object']}: CRC32C differs after upload")
            event(cfg, "uploaded", st["batch"], object=part["object"],
                  generation=part["generation"])
        ix = st["index"]
        if not ix.get("generation"):
            try:
                upload_object(cfg, gcs, st, ix, os.path.join(st["attempt_dir"], ix["file"]),
                              object_meta(st, None, "index"))
            finally:
                save_state(cfg, st)
    st["state"] = "uploaded"
    save_state(cfg, st)


def step_verify(cfg: Config, st: dict, lock: BatchLock, deep: str) -> None:
    gcs = GCS(cfg)
    with upload_lock(cfg):
        for rec in st["parts"] + [st["index"]]:
            if not rec.get("v3"):
                readback(cfg, gcs, rec)
                save_state(cfg, st)
        if not st.get("manifest"):
            doc = manifest_doc(cfg, st)
            data = jpretty(doc)
            mpath = os.path.join(st["attempt_dir"], "manifest.json")
            write_atomic(mpath, data, 0o400, exclusive=True)
            enc, sha, md5 = encrypt_bytes(cfg, data, st["attempt_dir"], "manifest.json")
            st["manifest"] = {"file": os.path.basename(enc), "sha256": sha, "md5_b64": md5,
                              "bytes": os.path.getsize(enc), "plain_sha256": sha256_bytes(data),
                              "object": f"{object_prefix(cfg, st['batch'], st['attempt'])}/"
                                        f"{os.path.basename(enc)}"}
            save_state(cfg, st)
        mf = st["manifest"]
        if not mf.get("generation"):
            try:
                upload_object(cfg, gcs, st, mf, os.path.join(st["attempt_dir"], mf["file"]),
                              object_meta(st, None, "manifest"))
            finally:
                save_state(cfg, st)
        if not mf.get("v3"):
            readback(cfg, gcs, mf)
            save_state(cfg, st)
    picks = deep_selection(cfg, st, deep)
    st.setdefault("deep", {"mode": deep, "parts": picks, "done": []})
    for n in st["deep"]["parts"]:
        if n in st["deep"]["done"]:
            continue
        part = st["parts"][n]
        res = os.path.join(st["attempt_dir"], f"deep-{n:04d}.result.json")
        say(f"{st['batch']}: V4 on part {n}")
        try:
            run_inner(cfg, "_deep", ["--batch", st["batch"], "--part", str(n), "--result", res],
                      short=part["plain_bytes"] <= int(cfg.L["short_max_mib"]) * MiB, lock=lock)
        except HeavyNotRun:
            raise
        except Fail:
            if os.path.exists(res + ".verify-failed"):
                with open(res + ".verify-failed", "rb") as f:
                    raise VerifyFailed(f.read().decode(errors="replace"))
            raise
        st["deep"]["done"].append(n)
        save_state(cfg, st)
    st["state"] = "verified"
    st["question"] = write_question(cfg, st)
    save_state(cfg, st)
    event(cfg, "verified", st["batch"], attempt=st["attempt"], manifest=mf["sha256"])


def deep_selection(cfg: Config, st: dict, mode: str) -> list[int]:
    ns = [p["n"] for p in st["parts"]]
    if mode == "none":
        return []
    if mode == "all" or len(ns) <= int(cfg.L["deep_sample_parts"]):
        return ns
    rng = random.Random(st["attempt"] + st["plan"]["sha256"])
    return sorted(rng.sample(ns, int(cfg.L["deep_sample_parts"])))


def bindings(st: dict) -> dict:
    return {"batch": st["batch"], "attempt": st["attempt"],
            "plan_sha256": st["plan"]["sha256"], "manifest_sha256": st["manifest"]["sha256"],
            "objects": sorted(({"object": o["object"], "generation": o["generation"],
                                "sha256": o["sha256"]} for o in attempt_objects(st)
                               if o["role"] != "receipt"), key=lambda o: o["object"])}


def write_question(cfg: Config, st: dict) -> str:
    plan, _ = load_plan(cfg, st)
    q = {"schema": SCHEMA_QUESTION, "created": now_iso(), "batch": st["batch"],
         "summary": {
             "path": batch_real(cfg, st["batch"]),
             "files": plan["counts"]["files"], "bytes": plan["counts"]["bytes"],
             "payload_files": plan["payload"]["files"], "payload_bytes": plan["payload"]["bytes"],
             "stub_files": plan["keep"]["files"], "stub_bytes": plan["keep"]["bytes"],
             "parts": len(st["parts"]), "cipher_bytes": sum(p["bytes"] for p in st["parts"]),
             "cited_but_offloaded": plan["cited_but_offloaded"],
             "citers": plan["citations"]["citers"], "waivers": plan["waivers"],
             "manifests": {k: len(v) for k, v in plan["manifests"].items()},
             "checks": {"V0": plan["created"], "V1": "all parts",
                        "V3": "all objects", "V4": st.get("deep", {}).get("done", [])},
             "no_seal": "the cloud copies are not sealed; protection is the service account "
                        "without delete, 90-day soft delete and the monthly audit --remote"},
         "approval_template": {"schema": SCHEMA_APPROVAL, "batches": [
             dict(bindings(st), choice=None)]}}
    path = cfg.d("questions", f"{now_stamp()}-{keyfs(st['batch'])}.json")
    write_atomic(path, jpretty(q), exclusive=True)
    return path


def load_approval(path: str) -> tuple[dict, str, dict]:
    with open(path, "rb") as f:
        raw = f.read()
    try:
        doc = json.loads(raw)
    except json.JSONDecodeError as e:
        raise Fail(f"{path}: not JSON: {e}")
    block = doc.get("archive_offload", doc)
    if block.get("schema") != SCHEMA_APPROVAL:
        raise Fail(f"{path}: no '{SCHEMA_APPROVAL}' block")
    out = {}
    for b in block.get("batches", []):
        if b.get("choice") not in CHOICES:
            raise Fail(f"{path}: {b.get('batch')}: choice must be one of {', '.join(CHOICES)}")
        if b["batch"] in out:
            raise Fail(f"{path}: {b['batch']} appears twice")
        out[b["batch"]] = b
    info = {k: doc.get(k) for k in ("answer_id", "number", "answered_before", "asked_by")}
    return out, sha256_bytes(raw), info


def check_keys(cfg: Config, st: dict) -> None:
    """At the approval check and before removal: recipients.txt is still the approved file the
    attempt was packed for, and the working identity still opens the attempt's encrypted
    manifest. Otherwise the parts may open only with the breakglass key: nothing is deleted.
    The way on depends on the state (README.md, States): before the approval a new plan packs
    for the new keys; after it the batch is never planned again."""
    got = check_recipients(cfg)
    if got != st.get("recipients_sha256"):
        way = ("Put back the recipients.txt and site.toml the attempt was packed with, and its "
               "working identity, then run again (the attempt is approved: plan refuses the "
               "batch)." if st.get("state") in APPROVED_STATES
               else "Plan again to pack for the new recipients.")
        raise Fail(f"{st['batch']}: recipients.txt changed since the attempt was packed "
                   f"({st.get('recipients_sha256')} then, {got} now); nothing is deleted. {way}")
    mf = st.get("manifest") or {}
    if not mf.get("file"):
        raise Fail(f"{st['batch']}: the attempt has no manifest yet")
    try:
        back = decrypt_small(cfg, os.path.join(st["attempt_dir"], mf["file"]))
    except Fail as e:
        raise Fail(f"{st['batch']}: the working identity {cfg.identity} does not open the "
                   "attempt's manifest; nothing is deleted. Put back the working identity whose "
                   f"public key is in recipients.txt, then run again ({str(e).strip()[-200:]})")
    if sha256_bytes(back) != mf["plain_sha256"]:
        raise Fail(f"{st['batch']}: the decrypted manifest differs from the local one; nothing "
                   "is deleted")


def unapproved_message(key: str, obj: str, gen: str, cur: str) -> str:
    return (f"{key}: {obj}: generation {gen} is mapped to {cur} without the owner's approval; "
            "this batch's removal is not done, so the mapping needs it (OD-D499; README.md, "
            "Restored objects)")


def approval_check(cfg: Config, st: dict, appr: dict) -> list[dict]:
    """The approval's bindings equal the local state, item by item, and every bound object is
    still there at its recorded generation, or the one regen mapped it to with the owner's
    approval, with its MD5. Anything else stops the batch."""
    want = bindings(st)
    for k in ("attempt", "plan_sha256", "manifest_sha256"):
        if appr.get(k) != want[k]:
            raise Fail(f"{st['batch']}: approval {k} {appr.get(k)!r} differs from {want[k]!r}")
    got = sorted(({"object": o.get("object"), "generation": str(o.get("generation")),
                   "sha256": o.get("sha256")} for o in appr.get("objects", [])),
                 key=lambda o: o["object"] or "")
    if got != want["objects"]:
        raise Fail(f"{st['batch']}: the approval's objects differ from the local state")
    check_keys(cfg, st)
    gcs = GCS(cfg)
    gm = gen_map(cfg, stub_roots(cfg, st["batch"]))
    seen = []
    for o in attempt_objects(st):
        cur, hops = gm.follow(o["object"], o["generation"])
        if unapproved(hops):
            raise Fail(unapproved_message(st["batch"], o["object"], o["generation"], cur)
                       + "; nothing was written or deleted")
        d = gcs.describe(o["object"], cur)
        if d is None:
            raise Fail(f"{st['batch']}: {o['object']}#{cur} is not there (deleted or "
                       f"overwritten){live_note(gcs, o['object'], cur)}. Nothing was written or "
                       "deleted; the owner restores it within the soft-delete period, then run "
                       "again (README.md, Failures).")
        if d["generation"] != cur or d["md5_b64"] != o["md5_b64"]:
            raise Fail(f"{st['batch']}: {o['object']}: generation or MD5 differs")
        # the recorded generation stays the identity (the deletion set compares it)
        rec = {"object": o["object"], "generation": o["generation"], "md5_b64": d["md5_b64"]}
        if cur != o["generation"]:
            rec["live_generation"] = cur
        seen.append(rec)
    return seen


def receipt_doc(cfg: Config, st: dict, plan: dict, approval: dict) -> dict:
    cit = plan.get("citations", {})
    return {
        "schema": SCHEMA_RECEIPT, "created": now_iso(),
        "batch": {"key": st["batch"], "path": plan["path"], "volume_uuid": plan["volume_uuid"],
                  **plan["counts"]},
        "attempt": st["attempt"], "plan_sha256": st["plan"]["sha256"],
        "manifest_sha256": st["manifest"]["sha256"], "manifest_object": st["manifest"]["object"],
        "manifest_generation": st["manifest"]["generation"],
        "index_sha256": st["index"]["plain_sha256"], "index_object": st["index"]["object"],
        "index_generation": st["index"]["generation"],
        "existing_manifests": {k: len(v) for k, v in plan["manifests"].items()},
        "citations": {"repos": st.get("citation_repos", {}), "keep": plan["keep"],
                      "cited_but_offloaded": plan["cited_but_offloaded"],
                      "offloaded_dirs": plan["offloaded_dirs"], "citers": cit.get("citers", [])},
        "tool": TOOL_ID, "programs": cfg.versions,
        "encoding": {"zstd_levels": sorted({p["level"] for p in plan["parts"]}),
                     "long": cfg.Z["long"], "threads": cfg.Z["threads"]},
        "recipients": recipients_lines(cfg), "recipients_sha256": st["recipients_sha256"],
        "bucket": cfg.gcs["bucket"], "service_account": cfg.gcs["service_account"],
        "parts": [{k: p[k] for k in ("n", "role", "object", "generation", "sha256", "md5_b64",
                                      "bytes", "members")} for p in st["parts"]],
        "approval_check": approval["describe"], "approval": {
            "file": approval["file"], "sha256": approval["sha256"], "choice": approval["choice"],
            **approval["info"]},
        "waivers": plan["waivers"]}


def step_approve(cfg: Config, st: dict, appr: dict, appr_path: str, appr_sha: str,
                 info: dict) -> None:
    seen = approval_check(cfg, st, appr)
    st["approval"] = {"file": os.path.abspath(appr_path), "sha256": appr_sha,
                      "choice": appr["choice"], "info": info, "describe": seen,
                      "checked": now_iso()}
    if appr["choice"] == "withdraw":
        event(cfg, "withdrawn", st["batch"], attempt=st["attempt"], approval=appr_sha)
        close_attempt(st, "withdrawn")
        st["state"] = "withdrawn"
        save_state(cfg, st)
        return
    st["state"] = "approved"
    save_state(cfg, st)
    event(cfg, "approved", st["batch"], attempt=st["attempt"], choice=appr["choice"],
          approval=appr_sha)


def step_receipt(cfg: Config, st: dict) -> bytes:
    """The receipt: written once (O_EXCL) in the attempt directory, uploaded byte for byte and
    read back (V3)."""
    plan, _ = load_plan(cfg, st)
    rpath = os.path.join(st["attempt_dir"], "receipt.json")
    if not os.path.exists(rpath):
        write_atomic(rpath, jpretty(receipt_doc(cfg, st, plan, st["approval"])), 0o400,
                     exclusive=True)
    with open(rpath, "rb") as f:
        data = f.read()
    gcs = GCS(cfg)
    rc = st.get("receipt")
    if not rc:
        enc, sha, md5 = encrypt_bytes(cfg, data, st["attempt_dir"], "receipt.json")
        rc = st["receipt"] = {"file": os.path.basename(enc), "sha256": sha, "md5_b64": md5,
                              "bytes": os.path.getsize(enc), "plain_sha256": sha256_bytes(data),
                              "object": f"{object_prefix(cfg, st['batch'], st['attempt'])}/"
                                        f"{os.path.basename(enc)}"}
        save_state(cfg, st)
    if rc["plain_sha256"] != sha256_bytes(data):
        raise Fail(f"{st['batch']}: the receipt in the attempt directory changed")
    with upload_lock(cfg):
        if not rc.get("generation"):
            try:
                upload_object(cfg, gcs, st, rc, os.path.join(st["attempt_dir"], rc["file"]),
                              object_meta(st, None, "receipt"))
            finally:
                save_state(cfg, st)
        if not rc.get("v3"):
            readback(cfg, gcs, rc)
            save_state(cfg, st)
    return data


def offloaded_md(cfg: Config, st: dict, plan: dict) -> bytes:
    key, name = st["batch"], plan["name"]
    tool = cfg.tool_cmd
    rel_batch = os.path.relpath(batch_path(cfg, key), cfg.root)
    rows = "\n".join(f"| {p['n']} | {p['role']} | `{p['object']}` | `{p['generation']}` | "
                     f"`{p['sha256']}` |" for p in st["parts"])
    cited = "\n".join(
        f"| `{c.get('path', c.get('token'))}` | {c['kind']} | {c.get('bytes', '-')} |"
        for c in plan["cited_but_offloaded"]) or "| （无） | | |"
    ix = st["index"]
    p0 = st["parts"][-1]
    return f"""# 本批次的大块负载已外移到 GCS（archive-offload）

本文件由 archive-offload 写入，属于工具的保留名；`README.md` 等原文件一字未改。

- 外移时间（UTC）：{st['approval']['checked']}；批准文件：`{st['approval']['file']}`（SHA-256 `{st['approval']['sha256']}`）。
- 批次：`{key}`；attempt `{st['attempt']}`；plan SHA-256 `{st['plan']['sha256']}`；manifest SHA-256 `{st['manifest']['sha256']}`。
- 桶：`gs://{cfg.gcs['bucket']}`；云端对象不加封，按 generation 取。
- 留盘：{plan['keep']['files']} 个文件（{plan['keep']['bytes']} 字节），另有全部目录与链接；外移后删除：{plan['payload']['files']} 个文件（{plan['payload']['bytes']} 字节），删除明细见 `offload/deleted.jsonl`。
- 索引：`offload/index.jsonl.gz`（云端 `{ix['object']}` generation `{ix['generation']}`）；收据：`offload/receipt.json`。

| 块 | 角色 | 对象 | generation | 密文 SHA-256 |
| --- | --- | --- | --- | --- |
{rows}

## 已引用但外移的文件与目录

| 路径或记号 | 种类 | 字节 |
| --- | --- | --- |
{cited}

## 用工具取回

```
{tool} where {rel_batch}/<相对路径>
{tool} where <SHA-256 或 8 位以上前缀>
{tool} restore --batch {key} --path <相对路径>
{tool} restore --batch {key} --prefix <前缀>/ --dest <目录>
{tool} pin {rel_batch}/<相对路径>
```

原 README 若写了用 bundle 恢复的步骤：先执行 `{tool} restore --batch {key} --prefix bundles/ --dest <目录>`，再从 `<目录>/{name}/bundles/` 下 `git fetch`。

## 不用工具的手工恢复

先 `cd` 到 Repository 盘上新建的临时目录（`mkdir -m 700`），不要用 `/tmp` 或 `~`：一块可达数 GiB 密文加同样多的明文。下面以最后一块为例，其他块照表换对象与 generation。

```
gcloud storage cp 'gs://{cfg.gcs['bucket']}/{p0['object']}#{p0['generation']}' p.age --impersonate-service-account={cfg.gcs['service_account']}
shasum -a 256 p.age        # 必须是 {p0['sha256']}
mkdir NEWDIR && age -d -i <身份文件> p.age | zstd -d --long=31 | tar -xpf - -C NEWDIR
cd NEWDIR/{name} && shasum -a 256 -c {PARTS_DIR}/part-{p0['n']:04d}.SHA256SUMS
```

自己的账号有读权限时去掉 `--impersonate-service-account` 一项。完整步骤见云端 `{cfg.gcs['prefix']}/_meta/` 下的 RECOVERY。

上表与上例中的 generation 是上传时的。对象若被删后由负责人从软删除恢复，generation 会变：工具记下的新旧对照在 `offload/events.jsonl` 的 `generation` 行（本文件不改）；手工取时照 RECOVERY 按名字找到活的 generation，`shasum -a 256` 与名字里的 SHA-256 相同才用。
""".encode()


def offloaded_txt(cfg: Config, st: dict, plan: dict, d: dict) -> bytes:
    parts = sorted({e_part for e_part in d.get("parts", [])})
    return (f"本目录的内容（{d['bytes']} 字节）已由 archive-offload 外移到 GCS，"
            f"见批次根目录的 OFFLOADED.md（块 {', '.join(map(str, parts)) or '见索引'}）。\n"
            f"取回：{cfg.tool_cmd} restore --batch {st['batch']} --prefix {d['path']}/ "
            f"--dest <目录>\n").encode()


def step_stub(cfg: Config, st: dict, receipt: bytes) -> None:
    """Write the stub: OFFLOADED.md, offload/*, _OFFLOADED.txt (reserved names, 0600/0700,
    each written whole and renamed; an existing file must already hold the same bytes)."""
    plan, entries = load_plan(cfg, st)
    root = batch_real(cfg, st["batch"])
    if os.lstat(root).st_ino != plan["root"]["ino"]:
        raise Changed(f"{st['batch']}: the batch directory is not the planned one")
    od = os.path.join(root, "offload")
    if not os.path.lexists(od):
        os.mkdir(od, 0o700)
    if not stat.S_ISDIR(os.lstat(od).st_mode):
        raise Fail(f"{od} is not a directory")
    with open(os.path.join(st["attempt_dir"], "index.jsonl.gz"), "rb") as f:
        index = f.read()
    if sha256_bytes(index) != st["index"]["plain_sha256"]:
        raise Fail(f"{st['batch']}: the index in the attempt directory changed")
    sums = gzip_bytes(sums_text([e for e in entries if e["t"] == "f"]))
    by_part: dict[str, set] = {}
    for e in entries:
        for d in plan["offloaded_dirs"]:
            if e["p"].startswith(d["path"] + "/") and e["part"] is not None:
                by_part.setdefault(d["path"], set()).add(e["part"])
    files = [(os.path.join(od, "receipt.json"), receipt),
             (os.path.join(od, "index.jsonl.gz"), index),
             (os.path.join(od, "SHA256SUMS.gz"), sums),
             (os.path.join(root, "OFFLOADED.md"), offloaded_md(cfg, st, plan))]
    for d in plan["offloaded_dirs"]:
        dd = dict(d, parts=sorted(by_part.get(d["path"], set())))
        files.append((os.path.join(root, d["path"], "_OFFLOADED.txt"),
                      offloaded_txt(cfg, st, plan, dd)))
    for path, data in files:
        if os.path.lexists(path):
            with open(path, "rb") as f:
                if f.read() != data:
                    raise Fail(f"{path} exists with other content; not overwritten")
            continue
        write_atomic(path, data, 0o600, tmpdir=od, exclusive=True)
    # audit --local compares the stub files written here (not the append-only logs)
    st["stub_files"] = {os.path.relpath(path, root): sha256_bytes(data) for path, data in files}
    for nm in ("deleted.jsonl", "pins.jsonl"):
        p = os.path.join(od, nm)
        if not os.path.lexists(p):
            write_atomic(p, b"", 0o600, tmpdir=od, exclusive=True)
    # the receipt names every object but itself (it is written before it is uploaded): the
    # stub's log names the receipt object, so audit --remote finds it without the state file
    rc = st["receipt"]
    append_jsonl(os.path.join(od, "events.jsonl"), {
        "time": now_iso(), "event": "stubbed", "attempt": st["attempt"], "tool": TOOL_ID,
        "receipt": {k: rc[k] for k in ("object", "generation", "sha256", "md5_b64")}})
    # the old -> new generations regen recorded for this attempt before the stub was written:
    # the stub lists them too (OD-D500), as it lists those recorded later
    for r in generation_lines(cfg.d("log", "generations.jsonl")):
        if r.get("batch") == st["batch"] and r.get("attempt") == st["attempt"]:
            append_jsonl(os.path.join(od, "events.jsonl"), r)
    st["state"] = "stubbed"
    save_state(cfg, st)
    event(cfg, "stubbed", st["batch"], attempt=st["attempt"])


# ------------------------------------------------------------------------ freeze check, removal

def deletion_set(cfg: Config, st: dict, plan: dict, entries: list[dict],
                 pins: set[str]) -> dict[str, dict]:
    """(path, type, size, sha256) in a payload part's V1 member list, that part in the manifest
    of the same plan, read back (V3) at its recorded generation, the approval binding that
    (object, generation, sha256); not pinned."""
    appr = st.get("approval") or {}
    if appr.get("choice") != "delete":
        return {}
    approved = {(o["object"], o["generation"]) for o in appr.get("describe", [])}
    with open(os.path.join(st["attempt_dir"], "manifest.json"), "rb") as f:
        mdata = f.read()
    if sha256_bytes(mdata) != st["manifest"]["plain_sha256"]:
        raise Fail(f"{st['batch']}: the manifest in the attempt directory changed")
    manifest = json.loads(mdata)
    if manifest["plan_sha256"] != st["plan"]["sha256"]:
        raise Fail(f"{st['batch']}: the manifest is of another plan")
    in_manifest = {(p["object"], p["generation"], p["sha256"], p["members_sha256"])
                   for p in manifest["parts"]}
    by_path = {e["p"]: e for e in entries}
    out: dict[str, dict] = {}
    for part in st["parts"]:
        if part["role"] != "payload" or not part.get("v3"):
            continue
        if (part["object"], part["generation"], part["sha256"], part["members_sha256"]) \
                not in in_manifest:
            continue
        if (part["object"], part["generation"]) not in approved:
            continue
        mpath = os.path.join(st["attempt_dir"], part["members_file"])
        with open(mpath, "rb") as f:
            mbytes = f.read()
        if sha256_bytes(mbytes) != part["members_sha256"]:
            raise Fail(f"{st['batch']}: the V1 member list of part {part['n']} changed")
        for line in mbytes.splitlines():
            m = json.loads(line)
            e = by_path.get(m["p"])
            if e is None or m["t"] != "f" or e["t"] != "f" or e["keep"] or e["part"] != part["n"]:
                continue
            if (m["s"], m["h"]) != (e["s"], e["h"]) or m["p"] in pins:
                continue
            out[m["p"]] = e
    return out


def read_pins(root: str) -> set[str]:
    return {r["p"] for r in read_jsonl(os.path.join(root, "offload", "pins.jsonl"))}


def stat_key(s: os.stat_result) -> tuple[int, int, int, int, int]:
    return (s.st_dev, s.st_ino, s.st_size, s.st_mtime_ns, s.st_ctime_ns)


def recheck_content(chain: DirChain, e: dict, s: os.stat_result) -> tuple[tuple | None, str]:
    """A payload file whose lstat changed once the stub was written (for example its ctime,
    touched by Spotlight after `--until stub` or between the freeze check and its unlink): it
    may still be removed when it is a plain file of one link whose content equals the index
    (the cloud holds the same bytes). Returns (the stat it was hashed at, "") or (None, why
    not)."""
    if not stat.S_ISREG(s.st_mode) or s.st_nlink != 1 or s.st_size != e["s"]:
        return None, "it is no longer a plain file of the indexed size and one link"
    fd = chain.open_file(e["p"])
    try:
        before = os.fstat(fd)
        h = hashlib.sha256()
        for b in iter(lambda: os.read(fd, CHUNK), b""):
            h.update(b)
        after = os.fstat(fd)
    finally:
        os.close(fd)
    if stat_key(before) != stat_key(after) or stat_key(before) != stat_key(s):
        return None, "it changed while it was hashed"
    if h.hexdigest() != e["h"]:
        return None, "its content differs from the index (this version is not in the cloud)"
    return stat_key(s), ""


def freeze_check(cfg: Config, st: dict, plan: dict, entries: list[dict],
                 dset: dict[str, dict], deleted: set[str], started: bool,
                 rechecked: dict[str, tuple] | None = None,
                 absent: set[str] | None = None,
                 changed: set[str] | None = None) -> list[str]:
    """Before every removal (also a resumed one). Returns the problems; any problem stops.
    Once the stub is written (stubbed) or a removal has started, a payload file whose lstat
    changed but whose content still equals the index is put into rechecked (path -> the stat
    it was hashed at). A payload file of the deletion set that is gone, not logged, after a
    removal had started is put into absent. One that is there but cannot be removed after a
    removal had started (the message says to move it out) is put into changed."""
    probs: list[str] = []
    key = st["batch"]
    root = batch_real(cfg, key)
    try:
        check_keys(cfg, st)
    except Fail as e:
        probs.append(str(e))
    known = {e["p"]: e for e in entries}
    try:
        for rel, nm, s in walk_tree(root):
            if rel in known or is_reserved(rel) or is_ignored_new(rel):
                continue
            probs.append(f"new entry {rel!r}")
            if len(probs) > 20:
                break
    except PermissionError as e:
        probs.append(f"unreadable directory {e.filename}")
    expect = {"": (plan["root"]["dev"], plan["root"]["ino"])}
    expect.update({e["p"]: (e["dev"], e["ino"]) for e in entries if e["t"] == "d"})
    pins = read_pins(root)
    try:
        chain = DirChain(root, expect)
    except (Changed, OSError) as e:
        return probs + [str(e)]
    try:
        for e in entries:
            try:
                s = chain.lstat(e["p"])
            except (Changed, OSError) as err:
                probs.append(f"{e['p']}: {err}")
                continue
            if s is None:
                if e["p"] not in pins and (e["p"] in deleted or (started and e["p"] in dset)):
                    if absent is not None and e["p"] not in deleted:
                        absent.add(e["p"])
                    continue
                probs.append(f"{e['p']}: missing")
                continue
            if e["p"] in pins and e["t"] == "f":
                # a pinned file may have been put back by restore (new inode): its content counts
                if not stat.S_ISREG(s.st_mode):
                    probs.append(f"{e['p']}: pinned, but not a regular file")
                    continue
                fd = chain.open_file(e["p"])
                try:
                    h = hashlib.sha256()
                    for b in iter(lambda: os.read(fd, CHUNK), b""):
                        h.update(b)
                finally:
                    os.close(fd)
                if h.hexdigest() != e["h"]:
                    probs.append(f"{e['p']}: pinned file hash differs")
                continue
            if not same_entry(e, s):
                if (started or st.get("state") == "stubbed") and rechecked is not None \
                        and e["t"] == "f" and e["p"] in dset and e["p"] not in deleted:
                    at, why = recheck_content(chain, e, s)
                    if at is not None:
                        rechecked[e["p"]] = at
                        continue
                    if started:
                        if changed is not None:
                            changed.add(e["p"])
                        probs.append(f"{e['p']}: changed after the removal started: {why}. To "
                                     "keep this version, move it out of the batch, then run "
                                     "again (the indexed version stays in the cloud; 'pin' puts "
                                     "it back)")
                    else:
                        # before any removal a payload file may not be missing: the way to
                        # keep a new version is to move it out and pin the indexed one back
                        probs.append(f"{e['p']}: lstat differs from the index and it was hashed "
                                     f"again: {why}. Put it back as it was; or, to keep this "
                                     "version, move it out of the batch and 'pin' this path "
                                     "(pin puts the indexed version back for good); then run "
                                     "again")
                    continue
                probs.append(f"{e['p']}: lstat differs from the index")
                continue
            if e["t"] == "l" and chain.readlink(e["p"]) != e["l"]:
                probs.append(f"{e['p']}: link text differs")
            if e["t"] == "f" and e["keep"]:
                fd = chain.open_file(e["p"])
                try:
                    h = hashlib.sha256()
                    for b in iter(lambda: os.read(fd, CHUNK), b""):
                        h.update(b)
                finally:
                    os.close(fd)
                if h.hexdigest() != e["h"]:
                    probs.append(f"{e['p']}: stub file hash differs")
            if len(probs) > 50:
                break
    finally:
        chain.close()
    gcs = GCS(cfg)
    try:
        gm = gen_map(cfg, [root])
    except Fail as e:
        return probs + [str(e)]
    for o in attempt_objects(st):
        cur, hops = gm.follow(o["object"], o["generation"])
        if unapproved(hops):
            probs.append(unapproved_message(key, o["object"], o["generation"], cur))
            continue
        d = gcs.describe(o["object"], cur)
        if d is None:
            probs.append(f"{o['object']}#{cur} is not there{live_note(gcs, o['object'], cur)}: "
                         "the owner restores it within the soft-delete period, then run again")
        elif d["md5_b64"] != o["md5_b64"]:
            probs.append(f"{o['object']}#{cur}: MD5 differs")
    probs += [f"bucket: {p}" for p in bucket_problems(cfg, gcs)]
    probs += eligibility_live(cfg, key)
    # new citations of payload paths since the plan
    names = {key: worktree_names(cfg, key)}
    cit = CitationScan(cfg, [key], names).run()
    st["citation_repos_freeze"] = cit["repos"]
    allowed = {c.get("path") for c in plan["cited_but_offloaded"]}
    for sub, where in cit["batches"][key]["paths"].items():
        touched = sub in dset or any(p.startswith(sub + "/") for p in dset)
        if touched and sub not in allowed:
            probs.append(f"new citation of offloaded {sub!r} at {where[0]}: 'pin' the cited "
                         "files (plan refuses a stubbed batch), then run again")
    for err in cit["errors"]:
        probs.append(f"citations: {err}")
    return probs


def eligibility_live(cfg: Config, key: str) -> list[str]:
    """In use right now: an open file or a working directory in the batch (lsof), or a
    heavy.sh slot whose command names its path."""
    probs = []
    root = batch_real(cfg, key)
    forms = {root, batch_path(cfg, key)}
    try:
        r = subprocess.run([cfg.program("lsof"), "-nP", "-F", "pn"], capture_output=True,
                           timeout=int(cfg.E["lsof_timeout_s"]))
    except subprocess.TimeoutExpired:
        return ["lsof timed out"]
    if not r.stdout:
        return [f"lsof printed nothing (exit {r.returncode})"]
    me, pid = os.getpid(), None
    for line in r.stdout.decode("utf-8", "replace").splitlines():
        if line.startswith("p"):
            pid = int(line[1:]) if line[1:].isdigit() else None
        elif line.startswith("n") and pid != me:
            n = line[1:]
            if any(n == f or n.startswith(f + "/") for f in forms):
                probs.append(f"in use: {n} (pid {pid})")
                break
    status = heavy_status_text(cfg)
    if any(f in status for f in forms):
        probs.append("a heavy.sh slot or queued job names this batch's path")
    return probs


def remove_payload(cfg: Config, st: dict) -> dict:
    """The freeze check, then unlink every file of the deletion set after an fstatat
    comparison through O_NOFOLLOW directory fds, logging each to offload/deleted.jsonl; then
    rmdir of index directories that are now empty."""
    key = st["batch"]
    plan, entries = load_plan(cfg, st)
    root = batch_real(cfg, key)
    od = os.path.join(root, "offload")
    pins = read_pins(root)
    dset = deletion_set(cfg, st, plan, entries, pins)
    if not dset and plan["payload"]["files"] > len(pins):
        raise Fail(f"{key}: the deletion set is empty although the plan has "
                   f"{plan['payload']['files']} payload files; nothing deleted")
    logged = {r["p"] for r in read_jsonl(os.path.join(od, "deleted.jsonl"))}
    events = read_jsonl(os.path.join(od, "events.jsonl"))
    # a payload file may be missing only after an earlier removal of this batch had started
    # (a crash between an unlink and its log line); on a first removal it is a change
    started = any(r.get("event") == "removal-start" for r in events)
    # a file an earlier run kept (removal_partial) and that is gone before any later removal
    # has started was moved out by hand, as the stop message says to do with a new version;
    # once a later removal has started, a kept file that is gone may be one that removal
    # unlinked just before a crash took its log line (recovered)
    last_skip = max((i for i, r in enumerate(events) if r.get("event") == "skipped"),
                    default=-1)
    kept = set() if any(r.get("event") == "removal-start" for r in events[last_skip + 1:]) \
        else set((st.get("removal_partial") or {}).get("skipped_paths", []))
    # likewise a file a failed freeze check named (changed_paths: there, but changed after a
    # removal had started, so the message said to move it out) and that is gone, when no
    # removal has started since that check: the tool unlinks nothing before a removal-start
    last_start = max((i for i, r in enumerate(events) if r.get("event") == "removal-start"),
                     default=-1)
    for r in events[last_start + 1:]:
        if r.get("event") == "freeze-check-failed":
            kept.update(r.get("changed_paths") or [])
    rechecked: dict[str, tuple] = {}
    absent: set[str] = set()
    changed: set[str] = set()
    probs = freeze_check(cfg, st, plan, entries, dset, logged, started, rechecked, absent,
                         changed)
    if probs:
        failed = {"time": now_iso(), "event": "freeze-check-failed", "problems": probs[:50]}
        if changed:
            failed["changed_paths"] = sorted(changed, key=pathkey)
        append_jsonl(os.path.join(od, "events.jsonl"), failed)
        raise Fail(f"{key}: freeze check failed; nothing deleted in this run:\n  "
                   + "\n  ".join(probs[:30]))
    df_before = free_bytes(root)
    moved = sorted(absent & kept, key=pathkey)
    expect = {"": (plan["root"]["dev"], plan["root"]["ino"])}
    expect.update({e["p"]: (e["dev"], e["ino"]) for e in entries if e["t"] == "d"})
    skipped = []
    removed = recovered = 0
    dl = os.open(os.path.join(od, "deleted.jsonl"),
                 os.O_WRONLY | os.O_APPEND | os.O_NOFOLLOW)
    chain = None
    try:
        # the moved-out files are logged before this run removes anything, so a crash later in
        # this run cannot make them look like its own unlinks
        for rel in moved:
            e = dset[rel]
            write_all(dl, (jdump({"p": rel, "h": e["h"], "s": e["s"], "t": now_iso(),
                                  "moved_out": True}) + "\n").encode())
        os.fsync(dl)
        logged |= set(moved)
        append_jsonl(os.path.join(od, "events.jsonl"), {"time": now_iso(),
                                                        "event": "removal-start",
                                                        "files": len(dset),
                                                        "moved_out": len(moved)})
        chain = DirChain(root, expect)
        pending = 0
        for rel in sorted(dset, key=pathkey):
            if rel in logged:
                continue
            e = dset[rel]
            dfd, name = chain.split(rel)
            try:
                s = os.stat(name, dir_fd=dfd, follow_symlinks=False)
            except FileNotFoundError:
                write_all(dl, (jdump({"p": rel, "h": e["h"], "s": e["s"], "t": now_iso(),
                                      "recovered": True}) + "\n").encode())
                recovered += 1
                continue
            # the last check: the file is exactly the one planned (or, once the stub was
            # written, the one the freeze check hashed again); anything else is kept
            want = rechecked.get(rel) or (e["dev"], e["ino"], e["s"], e["mt"], e["ct"])
            if not stat.S_ISREG(s.st_mode) or stat_key(s) != tuple(want):
                skipped.append(rel)
                continue
            os.unlink(name, dir_fd=dfd)
            write_all(dl, (jdump({"p": rel, "h": e["h"], "s": e["s"], "t": now_iso()}) + "\n")
                      .encode())
            removed += 1
            pending += 1
            if pending >= int(cfg.L["fsync_every"]):
                os.fsync(dl)
                pending = 0
        os.fsync(dl)
    finally:
        os.close(dl)
        if chain is not None:
            chain.close()
    rmdirs = 0
    if not skipped:
        rmdirs = remove_empty_dirs(cfg, root, entries, expect)
    df_after = free_bytes(root)
    rec = {"time": now_iso(), "event": "removed", "files": removed, "recovered": recovered,
           "moved_out": len(moved), "rechecked": len(rechecked), "skipped": len(skipped),
           "rmdir": rmdirs, "df_before": df_before, "df_after": df_after}
    append_jsonl(os.path.join(od, "events.jsonl"), rec)
    if skipped:
        append_jsonl(os.path.join(od, "events.jsonl"), {"time": now_iso(),
                                                        "event": "skipped", "paths":
                                                        skipped[:200]})
    return dict(rec, skipped_paths=skipped)


def remove_empty_dirs(cfg: Config, root: str, entries: list[dict], expect: dict) -> int:
    cwd_in = set()
    r = subprocess.run([cfg.program("lsof"), "-nP", "-a", "-d", "cwd", "-F", "n"],
                       capture_output=True, timeout=int(cfg.E["lsof_timeout_s"]))
    for line in r.stdout.decode("utf-8", "replace").splitlines():
        if line.startswith("n") and (line[1:] == root or line[1:].startswith(root + "/")):
            cwd_in.add(os.path.relpath(line[1:], root))
    count = 0
    dirs = sorted((e for e in entries if e["t"] == "d"), key=lambda e: pathkey(e["p"]),
                  reverse=True)
    chain = DirChain(root, {"": expect[""]})
    try:
        for e in dirs:
            rel = e["p"]
            if any(c == rel or c.startswith(rel + "/") for c in cwd_in):
                continue
            parent, _, name = rel.rpartition("/")
            try:
                pfd = chain.dirfd(parent)
            except (Changed, OSError):
                continue
            try:
                s = os.stat(name, dir_fd=pfd, follow_symlinks=False)
            except FileNotFoundError:
                continue
            if not stat.S_ISDIR(s.st_mode) or (s.st_dev, s.st_ino) != (e["dev"], e["ino"]):
                continue
            try:
                os.rmdir(name, dir_fd=pfd)
                count += 1
            except OSError:
                continue  # not empty: it holds stub entries or new files
    finally:
        chain.close()
    return count


# ------------------------------------------------------------------------ restore

class Extractor:
    """Place members of one part (tar stream) below dest/<batch>/; never through a link, never
    outside <batch>/, never .offload-parts/; temp files in tmpdir on the same volume, hashed
    while written and linked into place only when they match the index."""

    def __init__(self, dest_root: str, name: str, want: dict[str, dict], tmpdir: str,
                 in_place: bool, journal: str):
        self.dest_root = dest_root
        self.name = name
        self.want = want
        self.tmpdir = tmpdir
        self.in_place = in_place
        self.journal = journal
        self.placed: list[str] = []
        self.verified = 0

    def _dirfd(self, rel_dir: str, create: bool) -> int:
        """Open dest_root/rel_dir component by component without following links; with
        create, make missing directories (0700, logged; restore sets modes at the end)."""
        fd = os.open(self.dest_root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        done: list[str] = []
        for part in [p for p in rel_dir.split("/") if p]:
            done.append(part)
            try:
                nfd = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            except FileNotFoundError:
                if not create:
                    os.close(fd)
                    raise
                os.mkdir(part, 0o700, dir_fd=fd)
                if len(done) > 1:
                    self._log("/".join(done[1:]), "dir")
                nfd = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            except OSError as err:
                os.close(fd)
                raise Fail(f"restore: {rel_dir}: a parent is not a plain directory ({err})")
            os.close(fd)
            fd = nfd
        return fd

    def _log(self, rel: str, kind: str) -> None:
        self.placed.append(rel)
        append_jsonl(self.journal, {"p": rel, "kind": kind}, sync=False)

    def member(self, tar: tarfile.TarFile, m: tarfile.TarInfo) -> None:
        mname = m.name.rstrip("/")
        if mname.startswith("/") or ".." in mname.split("/"):
            raise Fail(f"restore: refusing member {mname!r}")
        if not mname.startswith(self.name + "/"):
            raise Fail(f"restore: member {mname!r} is outside {self.name}/")
        rel = mname[len(self.name) + 1:]
        if rel == PARTS_DIR or rel.startswith(PARTS_DIR + "/"):
            return
        e = self.want.get(rel)
        if e is None:
            return
        parent, _, base = (self.name + "/" + rel).rpartition("/")
        dfd = self._dirfd(parent, create=True)
        try:
            try:
                s = os.stat(base, dir_fd=dfd, follow_symlinks=False)
            except FileNotFoundError:
                s = None
            if e["t"] == "d":
                if s is None:
                    os.mkdir(base, 0o700, dir_fd=dfd)
                    self._log(rel, "dir")
                elif not stat.S_ISDIR(s.st_mode):
                    raise Fail(f"restore: {rel} exists and is not a directory; not overwritten")
                return
            if s is not None:
                self._existing(rel, e, dfd, base, s)
                return
            if e["t"] == "l":
                if not m.issym() or m.linkname != e["l"]:
                    raise Fail(f"restore: {rel}: the link in the part differs from the index")
                os.symlink(e["l"], base, dir_fd=dfd)
                self._log(rel, "link")
                os.utime(base, ns=(e["mt"], e["mt"]), dir_fd=dfd, follow_symlinks=False)
                return
            if not m.isreg() or m.size != e["s"]:
                raise Fail(f"restore: {rel}: the member differs from the index")
            tmp = os.path.join(self.tmpdir, "r-" + _secrets.token_hex(8))
            fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
            h = hashlib.sha256()
            try:
                f = tar.extractfile(m)
                for b in iter(lambda: f.read(CHUNK), b""):
                    h.update(b)
                    write_all(fd, b)
                os.fsync(fd)
            finally:
                os.close(fd)
            try:
                if h.hexdigest() != e["h"]:
                    raise Fail(f"restore: {rel}: SHA-256 differs from the index; not placed")
                os.chmod(tmp, int(e["m"], 8))
                os.utime(tmp, ns=(e["mt"], e["mt"]))
                os.link(tmp, base, dst_dir_fd=dfd)
                self._log(rel, "file")
            finally:
                with contextlib.suppress(FileNotFoundError):
                    os.unlink(tmp)
        finally:
            os.close(dfd)

    def _existing(self, rel: str, e: dict, dfd: int, base: str, s: os.stat_result) -> None:
        ok = False
        if e["t"] == "l":
            ok = stat.S_ISLNK(s.st_mode) and os.readlink(base, dir_fd=dfd) == e["l"]
        elif e["t"] == "f" and stat.S_ISREG(s.st_mode) and s.st_size == e["s"]:
            fd = os.open(base, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=dfd)
            try:
                h = hashlib.sha256()
                for b in iter(lambda: os.read(fd, CHUNK), b""):
                    h.update(b)
            finally:
                os.close(fd)
            ok = h.hexdigest() == e["h"]
        if not ok:
            raise Fail(f"restore: {rel} exists and differs from the index; not overwritten")
        self.verified += 1

    def undo(self) -> None:
        for rel in reversed(self.placed):
            parent, _, base = (self.name + "/" + rel).rpartition("/")
            with contextlib.suppress(OSError):
                dfd = self._dirfd(parent, create=False)
                try:
                    try:
                        os.unlink(base, dir_fd=dfd)
                    except IsADirectoryError:
                        os.rmdir(base, dir_fd=dfd)
                    except PermissionError:
                        os.rmdir(base, dir_fd=dfd)
                finally:
                    os.close(dfd)


def stub_index(cfg: Config, key: str) -> tuple[dict, list[dict], dict]:
    root = batch_real(cfg, key)
    with open(os.path.join(root, "offload", "receipt.json"), "rb") as f:
        receipt = json.load(f)
    with open(os.path.join(root, "offload", "index.jsonl.gz"), "rb") as f:
        raw = f.read()
    if sha256_bytes(raw) != receipt["index_sha256"]:
        raise Fail(f"{key}: offload/index.jsonl.gz does not match the receipt")
    lines = gzip.decompress(raw).splitlines()
    head = json.loads(lines[0])
    return head, [json.loads(x) for x in lines[1:] if x], receipt


def restore_dest(cfg: Config, key: str, dest: str | None) -> str:
    """The directory a restore writes below. Refused before anything is made there: a link (the
    extractor opens it without following links, DD-329) and a place inside the archives."""
    root = os.path.abspath(dest or cfg.d("restore", f"{now_stamp()}-{keyfs(key)}"))
    if os.path.islink(root):
        raise Fail(f"--dest {dest} is a link (to {os.readlink(root)}); nothing was made or "
                   "restored. Give the directory itself, or a new one")
    if os.path.realpath(root).startswith(os.path.realpath(cfg.archives) + "/"):
        raise Fail("--dest must not be inside the archives; use --in-place")
    return root


def restore(cfg: Config, key: str, *, path: str | None, prefix: str | None, all_: bool,
            dest: str | None, in_place: bool, yes_cost: bool, lock: BatchLock | None) -> dict:
    head, entries, receipt = stub_index(cfg, key)
    name = batch_name(cfg, key)
    if all_:
        sel = entries
    elif path is not None:
        p = clean_sub(path)
        sel = [e for e in entries if e["p"] == p]
        if not sel:
            raise Fail(f"{key}: {path} is not in the index")
    else:
        pre = clean_sub(prefix or "")
        sel = [e for e in entries if e["p"] == pre or e["p"].startswith(pre + "/")]
        if not sel:
            raise Fail(f"{key}: nothing in the index under {prefix}")
    # parents of the selection (directory entries) come along
    want = {e["p"]: e for e in sel}
    by_path = {e["p"]: e for e in entries}
    for e in list(sel):
        parts = e["p"].split("/")
        for i in range(1, len(parts)):
            d = "/".join(parts[:i])
            if d in by_path:
                want.setdefault(d, by_path[d])
    plain = sum(e["s"] for e in want.values())
    parts_needed = sorted({e["part"] for e in want.values() if e["part"] is not None})
    pmap = {p["n"]: p for p in receipt["parts"]}
    cipher = sum(pmap[n]["bytes"] for n in parts_needed)
    if cipher > int(cfg.L["restore_confirm_gib"] * GiB) and not yes_cost:
        cost = cipher / GiB * float(cfg.L["retrieval_usd_per_gib"])
        raise Fail(f"restore reads {human(cipher)} of ciphertext (about ${cost:.2f}); "
                   "add --yes-cost")
    need_space(cfg, plain + int(cfg.L["restore_headroom_gib"] * GiB), "the restore")
    if in_place:
        dest_root = os.path.dirname(batch_real(cfg, key))
        tmpdir = cfg.d("work", "restore-tmp")
        journal_dir = cfg.d("work")
    else:
        dest_root = restore_dest(cfg, key, dest)
        mkdir_private(dest_root)
        tmpdir = os.path.join(dest_root, ".archive-offload-tmp")
        journal_dir = dest_root
    mkdir_private(tmpdir)
    for leftover in os.listdir(tmpdir):
        if leftover.startswith("r-"):
            os.unlink(os.path.join(tmpdir, leftover))
    check_case(dest_root, list(want))
    journal = os.path.join(journal_dir, f"RESTORE-{now_stamp()}-{keyfs(key)}.jsonl")
    ex = Extractor(dest_root, name, want, tmpdir, in_place, journal)
    gcs = GCS(cfg)
    gm = gen_map(cfg, stub_roots(cfg, key))
    try:
        for n in parts_needed:
            p = pmap[n]
            # the receipt's generation, or the one regen mapped it to (the receipt is not
            # rewritten: OD-D500)
            gen = gm.follow(p["object"], p["generation"])[0]
            d = gcs.describe(p["object"], gen)
            if d is None:
                raise Fail(f"{p['object']}#{gen} is not there{live_note(gcs, p['object'], gen)}: "
                           "the owner restores it within the soft-delete period (README.md, "
                           "Failures)")
            if d["size"] != p["bytes"] or d["md5_b64"] != p["md5_b64"]:
                raise Fail(f"{p['object']}#{gen}: size or MD5 differs from the receipt")
            src = gcs.cat(p["object"], gen)
            dec = Decryptor(cfg, src.stdout)
            try:
                with tarfile.open(fileobj=dec.tar, mode="r|", encoding="utf-8") as tar:
                    for m in tar:
                        ex.member(tar, m)
                dec.finish()
            except BaseException:
                dec.abort()
                kill_quietly(src)
                raise
            rc, err = finish(src)
            if rc != 0:
                raise Fail(f"gcloud cat {p['object']}: exit {rc}: {err[-200:]}")
            if dec.sha.hexdigest() != p["sha256"]:
                raise Fail(f"{p['object']}#{gen}: ciphertext SHA-256 differs; "
                           "everything placed by this restore is removed again")
        # modes and mtimes of directories last (deepest first)
        for e in sorted((e for e in want.values() if e["t"] == "d"), key=lambda e: pathkey(e["p"]),
                        reverse=True):
            dp = os.path.join(dest_root, name, e["p"])
            if e["p"] in ex.placed or all_:
                with contextlib.suppress(OSError):
                    os.chmod(dp, int(e["m"], 8), follow_symlinks=False)
                    os.utime(dp, ns=(e["mt"], e["mt"]), follow_symlinks=False)
    except BaseException:
        ex.undo()
        raise
    res = {"time": now_iso(), "batch": key, "dest": os.path.join(dest_root, name),
           "placed": len(ex.placed), "verified_existing": ex.verified, "parts": parts_needed,
           "journal": journal}
    write_atomic(os.path.join(journal_dir, f"RESTORE-{now_stamp()}-{keyfs(key)}.json"),
                 jpretty(res))
    return res


def check_case(dest_root: str, rels: list[str]) -> None:
    """Refuse when the destination volume ignores case and the selection has two names that
    differ only in case."""
    name = ".ao-case-probe-" + _secrets.token_hex(4)
    fd = os.open(os.path.join(dest_root, name), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    os.close(fd)
    try:
        insensitive = os.path.lexists(os.path.join(dest_root, name.upper()))
    finally:
        os.unlink(os.path.join(dest_root, name))
    if insensitive:
        seen: dict[str, str] = {}
        for r in rels:
            k = r.casefold()
            if k in seen and seen[k] != r:
                raise Fail(f"the destination is case-insensitive and the index has {seen[k]!r} "
                           f"and {r!r}")
            seen[k] = r


# ------------------------------------------------------------------------ commands

def cmd_version(cfg, args) -> int:
    say(TOOL_ID)
    return 0


def select_batches(cfg: Config, args) -> list[str]:
    if getattr(args, "batch", None):
        for k in args.batch:
            parse_key(cfg, k)
        return list(dict.fromkeys(args.batch))
    if getattr(args, "all", False):
        return list_batches(cfg)
    raise Fail("give --batch KEY (repeatable) or --all")


def not_planned_again(k: str, why: str) -> str:
    """plan's refusal of an approved, stubbed or restored batch, with the way on for its
    state (README.md, States)."""
    if why == "approved":
        hint = "'run' continues the approved attempt; it writes the stub"
    elif why == "kept_local":
        hint = "the local copy stays and the cloud copy is its backup"
    elif why == "restored":
        hint = "the whole batch was restored in place"
    else:
        hint = "'pin' keeps a file, 'restore' brings files back"
    return f"{k}: {why}; not planned again ({hint})"


def cmd_plan(cfg: Config, args) -> int:
    refuse_inside_heavy("plan")
    preflight(cfg)
    for p in ("git", "lsof"):
        cfg.program(p)
    keys = select_batches(cfg, args)
    waivers: dict[str, set[str]] = {}
    for w in args.waive or []:
        reason, _, k = w.partition(":")
        if reason not in WAIVABLE:
            raise Fail(f"--waive {w}: only {', '.join(WAIVABLE)} can be waived")
        parse_key(cfg, k)
        waivers.setdefault(k, set()).add(reason)
    locks: dict[str, BatchLock] = {}
    todo = []
    try:
        for k in keys:
            st = load_state(cfg, k)
            if st and st.get("state") in DONE_STATES:
                say(not_planned_again(k, st["state"]))
                continue
            if not batch_is_dir(cfg, k):
                say(f"{k}: no such batch directory (a link is not a batch)")
                continue
            lk = BatchLock(cfg, k)
            if not lk.acquire("plan"):
                say(f"{k}: locked by another run; skipped")
                continue
            # read again under the lock: a run may have approved the attempt meanwhile; once
            # the stub is written (receipt) the batch is never planned again
            st = load_state(cfg, k)
            why = None
            if st and st.get("state") in DONE_STATES:
                why = st["state"]
            elif (st or {}).get("removal_partial") or os.path.lexists(
                    os.path.join(batch_path(cfg, k), "offload", "receipt.json")):
                why = "stub written"
            if why:
                lk.release()
                say(not_planned_again(k, why))
                continue
            locks[k] = lk
            todo.append(k)
        if not todo:
            return 0
        stamp = now_stamp()
        pdir = cfg.d("plans", stamp)
        os.makedirs(pdir, mode=0o700)
        names = {k: worktree_names(cfg, k) for k in todo}
        cit_file = cfg.d("citations", f"{stamp}.json")
        cit = scan_citations(cfg, names, os.path.join(pdir, "names.json"), cit_file)
        for err in cit["errors"]:
            warn(f"citations: {err}")
        rc = 0
        for k in todo:
            files, size = quick_size(batch_real(cfg, k))
            short = files <= int(cfg.L["short_max_files"]) and size <= \
                int(cfg.L["plan_short_max_gib"]) * GiB
            live = eligibility_live(cfg, k)
            res = os.path.join(pdir, keyfs(k) + ".result.json")
            argv = ["--batch", k, "--citations", cit_file, "--plan-dir", pdir, "--result", res]
            for w in sorted(waivers.get(k, ())):
                argv += ["--waive", w]
            run_inner(cfg, "_plan", argv, short=short, lock=locks[k])
            with open(res, "rb") as f:
                r = json.load(f)
            if live:
                r["held"] = r["held"] + [{"reason": "in_use", "detail": live}]
                r["eligible"] = False
            st = load_state(cfg, k) or {"schema": SCHEMA_STATE, "batch": k, "history": []}
            if st.get("attempt"):
                close_attempt(st, "abandoned")
            st["plan"] = {"path": r["plan_path"], "sha256": r["plan_sha256"], "stamp": stamp}
            st["citation_repos"] = cit["repos"]
            st["reasons"] = r["held"]
            st["state"] = "planned" if r["eligible"] else "held"
            st.pop("last_error", None)
            save_state(cfg, st)
            event(cfg, "planned", k, plan_sha256=r["plan_sha256"], eligible=r["eligible"],
                  held=[h["reason"] for h in r["held"]])
            say(f"{k}: {st['state']}; payload {human(r['payload_bytes'])} in "
                f"{r['payload_files']} files, stub {human(r['stub_bytes'])}, {r['parts']} parts"
                + (f"; held: {', '.join(sorted({h['reason'] for h in r['held']}))}"
                   if r["held"] else ""))
            if r["held"]:
                rc = 3
        return rc
    finally:
        for lk in locks.values():
            lk.release()


def quick_size(root: str) -> tuple[int, int]:
    files = size = 0
    with contextlib.suppress(PermissionError):
        for rel, nm, st in walk_tree(root):
            if stat.S_ISREG(st.st_mode):
                files += 1
                size += st.st_size
    return files, size


class SizeUnknown(Exception):
    """The citation scan's size could not be read."""


def citation_scan_size(cfg: Config, max_files: int, max_bytes: int,
                       budget_s: float = SCAN_SIZE_BUDGET_S) -> tuple[int, int]:
    """Files and bytes the citation scan reads: the files scan_tree reads (lstat only), then
    the blobs of every repository's origin/main as it is before the scan fetches (`git ls-tree
    -l`: no content). Stops counting as soon as either is over its maximum. Raises SizeUnknown
    when a repository has no origin/main or git fails or times out, or after budget_s."""
    scan = CitationScan(cfg, [], {}, fetch=False)
    deadline = time.monotonic() + budget_s
    files = size = 0
    try:
        for label, top in scan.roots():
            if label != "repo":
                for _, _, st in scan.text_files(top):
                    files += 1
                    size += st.st_size
                    if files > max_files or size > max_bytes:
                        return files, size
                    if time.monotonic() > deadline:
                        raise SizeUnknown(f"not counted within {budget_s:g} s")
                continue
            rel = os.path.relpath(top, cfg.root)
            left = deadline - time.monotonic()
            if left <= 0:
                raise SizeUnknown(f"not counted within {budget_s:g} s")
            r = scan.git(top, ["rev-parse", "--verify", "-q", "origin/main^{commit}"],
                         timeout=left)
            if r.returncode != 0:
                raise SizeUnknown(f"{rel} has no origin/main yet")
            sha = r.stdout.decode().strip()
            r = scan.git(top, ["ls-tree", "-r", "-l", "-z", sha],
                         timeout=max(deadline - time.monotonic(), 0.1))
            if r.returncode != 0:
                raise SizeUnknown(f"{rel}: git ls-tree failed (exit {r.returncode})")
            for row in r.stdout.split(b"\0"):
                meta = row.split(b"\t", 1)[0].split()
                if len(meta) == 4 and meta[1] == b"blob":
                    files += 1
                    size += int(meta[3])
            if files > max_files or size > max_bytes:
                return files, size
    except subprocess.TimeoutExpired:
        raise SizeUnknown(f"git did not answer within {budget_s:g} s")
    except (OSError, ValueError) as e:
        raise SizeUnknown(str(e))
    return files, size


def citations_short(cfg: Config) -> bool:
    """The citation scan's lane: heavy.sh --short when its size is within the limits plan
    itself uses (limits.short_max_files, limits.plan_short_max_gib); a normal slot when it is
    over them or its size cannot be read."""
    max_files = int(cfg.L["short_max_files"])
    max_bytes = int(cfg.L["plan_short_max_gib"]) * GiB
    try:
        files, size = citation_scan_size(cfg, max_files, max_bytes)
    except SizeUnknown as e:
        say(f"citation scan: size not read ({e}); a normal heavy.sh slot")
        return False
    if files > max_files or size > max_bytes:
        say(f"citation scan: over {max_files} files or {human(max_bytes)} (counted "
            f"{files} files, {human(size)} before stopping); a normal heavy.sh slot")
        return False
    say(f"citation scan: {files} files, {human(size)}; heavy.sh --short")
    return True


def scan_citations(cfg: Config, names: dict[str, list[str]], names_file: str,
                   out: str) -> dict:
    """The citation scan of the named batches as an inner step through heavy.sh, on the lane
    its size calls for; its result, also kept in out."""
    write_atomic(names_file, jpretty(names))
    short = citations_short(cfg)
    say(f"scanning citations for {len(names)} batch(es)")
    run_inner(cfg, "_citations", ["--names", names_file, "--out", out], short=short, lock=None)
    with open(out, "rb") as f:
        return json.load(f)


def cmd_inner_citations(cfg: Config, args) -> int:
    preflight(cfg)
    with open(args.names, "rb") as f:
        names = json.load(f)
    out = CitationScan(cfg, list(names), names).run()
    write_atomic(args.out, jpretty(out))
    return 0


def cmd_inner_plan(cfg: Config, args) -> int:
    preflight(cfg)
    adopt_lock(cfg, args.batch, args.internal_lock_fd)
    with open(args.citations, "rb") as f:
        cit = json.load(f)
    plan, entries = scan_batch(cfg, args.batch, cit["batches"].get(args.batch, {}),
                               set(cit["k4"]), set(args.waive or []))
    inv = gzip_bytes(inventory_bytes(entries))
    stem = keyfs(args.batch)
    inv_name = stem + ".inventory.jsonl.gz"
    write_atomic(os.path.join(args.plan_dir, inv_name), inv, 0o400, exclusive=True)
    plan["inventory"] = {"file": inv_name, "sha256": sha256_bytes(inv)}
    plan["citations"]["source"] = {"file": args.citations,
                                   "sha256": sha256_file(args.citations)[0],
                                   "repos": cit["repos"]}
    data = jpretty(plan)
    ppath = os.path.join(args.plan_dir, stem + ".plan.json")
    write_atomic(ppath, data, 0o400, exclusive=True)
    write_atomic(args.result, jpretty({
        "plan_path": ppath, "plan_sha256": sha256_bytes(data), "eligible": plan["eligible"],
        "held": plan["held"], "payload_bytes": plan["payload"]["bytes"],
        "payload_files": plan["payload"]["files"], "stub_bytes": plan["keep"]["bytes"],
        "parts": len(plan["parts"])}))
    return 0


def cmd_inner_pack(cfg: Config, args) -> int:
    preflight(cfg)
    adopt_lock(cfg, args.batch, args.internal_lock_fd)
    st = load_state(cfg, args.batch)
    try:
        r = pack_part(cfg, st, args.part)
    except Changed as c:
        write_atomic(args.result + ".changed", str(c).encode())
        raise
    write_atomic(args.result, jpretty(r))
    return 0


def cmd_inner_deep(cfg: Config, args) -> int:
    preflight(cfg)
    adopt_lock(cfg, args.batch, args.internal_lock_fd)
    st = load_state(cfg, args.batch)
    try:
        r = deep_part(cfg, st, args.part)
    except VerifyFailed as v:
        write_atomic(args.result + ".verify-failed", str(v).encode())
        raise
    write_atomic(args.result, jpretty(r))
    return 0


def cmd_inner_remove(cfg: Config, args) -> int:
    preflight(cfg)
    adopt_lock(cfg, args.batch, args.internal_lock_fd)
    st = load_state(cfg, args.batch)
    r = remove_payload(cfg, st)
    write_atomic(args.result, jpretty(r))
    return 0


def cmd_inner_restore(cfg: Config, args) -> int:
    preflight(cfg)
    if args.in_place:
        adopt_lock(cfg, args.batch, args.internal_lock_fd)
    r = restore(cfg, args.batch, path=args.path, prefix=args.prefix, all_=args.all,
                dest=args.dest, in_place=args.in_place, yes_cost=True, lock=None)
    write_atomic(args.result, jpretty(r))
    return 0


STEPS = ("pack", "upload", "verify", "approve", "stub", "remove")


def cmd_run(cfg: Config, args) -> int:
    refuse_inside_heavy("run")
    preflight(cfg)
    for p in ("zstd", "age", "gcloud", "bsdtar", "shasum", "lsof", "git"):
        cfg.program(p)
    approvals, appr_sha, info = ({}, "", {})
    if args.approval:
        approvals, appr_sha, info = load_approval(args.approval)
    keys = list(dict.fromkeys(args.batch or [])) or sorted(
        s["batch"] for s in all_states(cfg)
        if s.get("state") in ("planned", "packed", "uploaded", "verified", "approved",
                              "stubbed"))
    if args.approval and not args.batch:
        keys = [k for k in keys if k in approvals or
                (load_state(cfg, k) or {}).get("state") in ("approved", "stubbed")]
    rc = 0
    for k in keys:
        parse_key(cfg, k)
        lk = BatchLock(cfg, k)
        if not lk.acquire("run"):
            say(f"{k}: locked by another run (or a leftover inner step); skipped")
            rc = max(rc, 3)
            continue
        try:
            rc = max(rc, run_batch(cfg, k, lk, args, approvals.get(k), appr_sha, info))
        finally:
            lk.release()
    return rc


def run_batch(cfg: Config, key: str, lk: BatchLock, args, appr, appr_sha, info) -> int:
    st = load_state(cfg, key)
    if st is None or not st.get("state"):
        say(f"{key}: not planned")
        return 3
    until = args.until

    def stop(step: str) -> bool:
        return until is not None and STEPS.index(until) < STEPS.index(step)

    try:
        if st["state"] in ("held", "changed", "failed", "withdrawn", "restored", "offloaded",
                           "kept_local"):
            say(f"{key}: {st['state']}" + (f" ({st.get('last_error')})" if st.get("last_error")
                                           else ""))
            return 0 if st["state"] in ("offloaded", "kept_local", "restored") else 3
        if st["state"] == "planned":
            step_pack(cfg, st, lk)
        if stop("upload"):
            return 0
        if st["state"] == "packed":
            step_upload(cfg, st)
        if stop("verify"):
            return 0
        if st["state"] == "uploaded":
            step_verify(cfg, st, lk, args.deep)
        if st["state"] == "verified":
            if appr is None:
                say(f"{key}: verified; ask the owner (question file {st.get('question')})")
                return 0
            if stop("approve"):
                return 0
            step_approve(cfg, st, appr, args.approval, appr_sha, info)
            if st["state"] == "withdrawn":
                say(f"{key}: withdrawn; its objects are listed by gc-report")
                return 0
        if st["state"] == "approved":
            if stop("stub"):
                return 0
            receipt = step_receipt(cfg, st)
            if st["approval"]["choice"] == "keep_local":
                st["state"] = "kept_local"
                save_state(cfg, st)
                event(cfg, "kept_local", key, attempt=st["attempt"])
                say(f"{key}: kept local; the cloud copy stays as a backup")
                return 0
            step_stub(cfg, st, receipt)
        if st["state"] == "stubbed":
            if stop("remove"):
                return 0
            plan, _ = load_plan(cfg, st)
            res = os.path.join(st["attempt_dir"], f"remove-{now_stamp()}.result.json")
            # its freeze check scans the citations again, so it is as long as that scan (DD-401)
            short = plan["payload"]["files"] <= int(cfg.L["short_max_files"]) \
                and citations_short(cfg)
            run_inner(cfg, "_remove", ["--batch", key, "--result", res], short=short, lock=lk)
            with open(res, "rb") as f:
                r = json.load(f)
            st = load_state(cfg, key)
            if r["skipped"]:
                # removal has started: the batch stays stubbed, its attempt approved, so
                # audit --remote checks its objects and gc-report never lists them
                st["state"] = "stubbed"
                st["removal_partial"] = {"time": now_iso(), "skipped_paths": r["skipped_paths"]}
                save_state(cfg, st)
                event(cfg, "removal_partial", key, skipped=r["skipped"])
                say(f"{key}: {r['skipped']} files changed during removal and were kept; still "
                    "stubbed. Run again: a kept file whose content still equals the index is "
                    "removed; one that differs stops the run until it is moved out of the batch "
                    f"(README.md, States). First kept: {', '.join(r['skipped_paths'][:5])}")
                return 3
            st.pop("removal_partial", None)
            st["state"] = "offloaded"
            st["removal"] = r
            save_state(cfg, st)
            event(cfg, "offloaded", key, files=r["files"], df_before=r["df_before"],
                  df_after=r["df_after"])
            say(f"{key}: offloaded; removed {r['files']} files; free space "
                f"{human(r['df_before'])} -> {human(r['df_after'])}")
        return 0
    except HeavyNotRun:
        raise
    except VerifyFailed as v:
        st = load_state(cfg, key) or st
        st["last_error"] = str(v)
        if st.get("state") not in APPROVED_STATES:
            close_attempt(st, "failed_verify")
            st["state"] = "failed"
            way = "the attempt is void; plan again"
        else:
            way = (f"the attempt stays {st['state']} and protected; run again, and if it fails "
                   "again stop and tell the owner (README.md, Failures)")
        save_state(cfg, st)
        event(cfg, "failed_verify", key, error=str(v)[:2000])
        say(f"{key}: verification failed: {v}; {way}")
        return 3
    except Changed as c:
        st = load_state(cfg, key) or st
        st["last_error"] = str(c)
        if st.get("state") not in APPROVED_STATES:
            close_attempt(st, "changed")
            st["state"] = "changed"
            way = "the attempt is void; plan again"
        else:
            way = (f"the attempt stays {st['state']} and protected (plan refuses the batch): put "
                   "the batch back as it was, then run again; if that cannot be done, stop and "
                   "tell the owner (README.md, States)")
        save_state(cfg, st)
        event(cfg, "changed", key, error=str(c))
        say(f"{key}: changed: {c}; {way}")
        return 3
    except Fail as f:
        st2 = load_state(cfg, key) or st
        if st.get("name_taken") and not st2.get("name_taken"):
            st2["name_taken"] = st["name_taken"]
        st2["last_error"] = str(f)
        if st2.get("name_taken") and st2.get("state") not in APPROVED_STATES:
            close_attempt(st2, "name_taken")
            st2["state"] = "failed"
        save_state(cfg, st2)
        event(cfg, "error", key, error=str(f)[:2000])
        raise


def cmd_status(cfg: Config, args) -> int:
    check_volume(cfg)
    rows = all_states(cfg)
    if args.json:
        say(json.dumps(rows, ensure_ascii=False, indent=1, sort_keys=True))
        return 0
    for s in rows:
        reasons = ", ".join(sorted({r["reason"] for r in s.get("reasons") or []}))
        say(f"{s['batch']}\t{s.get('state')}\t{s.get('attempt', '-')}"
            + (f"\t{reasons}" if reasons else "")
            + (f"\terror: {s['last_error'][:120]}" if s.get("last_error") else ""))
    last = last_remote_audit(cfg)
    say(f"last audit --remote: {last['time'] + (' ok' if last['ok'] else ' PROBLEMS') if last else 'never'}")
    w = remote_audit_warning(cfg)
    if w:
        warn(w)
    return 0


def parse_archive_ref(cfg: Config, text: str) -> tuple[str, str] | None:
    regex = _batch_regexes(cfg)
    m = regex.search(text)
    if not m:
        return None
    return batch_key(cfg, m.group("cat"), m.group("name")), clean_sub(m.group("sub"))


def receipt_objects(receipt: dict) -> list[dict]:
    """The objects a stub's receipt binds: every object the approval check described (parts,
    index and manifest, with their MD5) and every part."""
    out: dict[tuple[str, str], str | None] = {}
    for o in receipt.get("approval_check", []) + receipt.get("parts", []):
        ref = (o["object"], str(o["generation"]))
        out[ref] = out.get(ref) or o.get("md5_b64")
    return [{"object": ob, "generation": gen, "md5_b64": md5} for (ob, gen), md5 in out.items()]


def stubbed_batches(cfg: Config) -> list[str]:
    out = []
    for k in list_batches(cfg):
        if os.path.isfile(os.path.join(batch_path(cfg, k), "offload", "receipt.json")):
            out.append(k)
    return out


def cmd_where(cfg: Config, args) -> int:
    check_volume(cfg)
    found = 0
    q = args.query
    targets: list[tuple[str, callable]] = []
    if args.glob:
        def pred(key, e, pat=q):
            return fnmatch.fnmatchcase(f"{parse_key(cfg, key)[0]}/{batch_name(cfg, key)}/{e['p']}",
                                       pat) or fnmatch.fnmatchcase(e["p"], pat)
        keys = stubbed_batches(cfg)
    elif re.fullmatch(r"[0-9a-f]{8,64}", q):
        def pred(key, e, pfx=q):
            return bool(e.get("h")) and e["h"].startswith(pfx)
        keys = stubbed_batches(cfg)
    else:
        ref = parse_archive_ref(cfg, q)
        if ref is None:
            raise Fail("give an archives/<category>/<batch>/<path>, a SHA-256 (8+ hex) or --glob")
        key, sub = ref

        def pred(k, e, sub=sub):
            return e["p"] == sub or (sub and e["p"].startswith(sub + "/"))
        keys = [key] if key in stubbed_batches(cfg) else []
        if not keys:
            say(f"{key}: not offloaded (no offload/receipt.json); the file is in place if it "
                "exists")
            return 1
    for k in keys:
        head, entries, receipt = stub_index(cfg, k)
        pmap = {p["n"]: p for p in receipt["parts"]}
        root = batch_path(cfg, k)
        gm = gen_map(cfg, [root])
        for e in entries:
            if not pred(k, e):
                continue
            found += 1
            on_disk = os.path.lexists(os.path.join(root, e["p"]))
            p = pmap.get(e["part"])
            gen = gm.follow(p["object"], p["generation"])[0] if p else None
            say(f"{k}\t{e['p']}\t{e['t']}\t{e.get('h') or e.get('l') or ''}\tpart {e['part']}\t"
                + (f"gs://{receipt['bucket']}/{p['object']}#{gen}" if p else "-")
                + f"\t{'on disk' if on_disk else 'cloud only'}"
                + (f"\tkeep={e['keep']}" if e.get("keep") else ""))
            if found >= args.limit:
                say(f"(stopped at {args.limit} matches; --limit N)")
                return 0
    if not found:
        say("no match in the stub indexes")
        return 1
    return 0


def cmd_restore(cfg: Config, args) -> int:
    refuse_inside_heavy("restore")
    preflight(cfg)
    for p in ("zstd", "age", "gcloud"):
        cfg.program(p)
    if not (args.path or args.prefix or args.all):
        raise Fail("give --path, --prefix or --all")
    if args.in_place and args.dest:
        raise Fail("--dest and --in-place exclude each other")
    if args.dest:
        restore_dest(cfg, args.batch, args.dest)  # before a heavy.sh slot is asked for
    lk = None
    if args.in_place:
        lk = BatchLock(cfg, args.batch)
        if not lk.acquire("restore"):
            raise Fail(f"{args.batch} is locked by another run")
    try:
        head, entries, receipt = stub_index(cfg, args.batch)
        if args.all:
            sel = entries
        elif args.path is not None:
            sel = [e for e in entries if e["p"] == clean_sub(args.path)]
        else:
            pre = clean_sub(args.prefix)
            sel = [e for e in entries if e["p"] == pre or e["p"].startswith(pre + "/")]
        sel_plain = sum(e["s"] for e in sel)
        if sel_plain > int(cfg.L["restore_heavy_gib"] * GiB):
            pn = {p["n"]: p for p in receipt["parts"]}
            cipher = sum(pn[n]["bytes"] for n in {e["part"] for e in sel
                                                   if e["part"] is not None})
            if cipher > int(cfg.L["restore_confirm_gib"] * GiB) and not args.yes_cost:
                cost = cipher / GiB * float(cfg.L["retrieval_usd_per_gib"])
                raise Fail(f"restore reads {human(cipher)} of ciphertext (about ${cost:.2f}); "
                           "add --yes-cost")
            res = cfg.d("work", f"restore-{now_stamp()}.result.json")
            argv = ["--batch", args.batch, "--result", res]
            argv += (["--all"] if args.all else ["--path", args.path] if args.path is not None
                     else ["--prefix", args.prefix])
            argv += ["--in-place"] if args.in_place else []
            argv += ["--dest", args.dest] if args.dest else []
            run_inner(cfg, "_restore", argv, short=False, lock=lk if args.in_place else None)
            with open(res, "rb") as f:
                r = json.load(f)
        else:
            r = restore(cfg, args.batch, path=args.path, prefix=args.prefix, all_=args.all,
                        dest=args.dest, in_place=args.in_place, yes_cost=args.yes_cost, lock=lk)
        if args.in_place and args.all:
            st = load_state(cfg, args.batch) or {"schema": SCHEMA_STATE, "batch": args.batch}
            st["state"] = "restored"
            save_state(cfg, st)
            append_jsonl(os.path.join(batch_real(cfg, args.batch), "offload", "events.jsonl"),
                         {"time": now_iso(), "event": "restored", "placed": r["placed"]})
        event(cfg, "restore", args.batch, **{k: r[k] for k in ("dest", "placed",
                                                                "verified_existing")})
        say(f"restored {r['placed']} entries ({r['verified_existing']} already there and "
            f"verified) under {r['dest']}")
        return 0
    finally:
        if lk:
            lk.release()


def cmd_pin(cfg: Config, args) -> int:
    refuse_inside_heavy("pin")
    preflight(cfg)
    ref = parse_archive_ref(cfg, args.path)
    if ref is None or not ref[1]:
        raise Fail("give archives/<category>/<batch>/<path>")
    key, sub = ref
    root = batch_real(cfg, key)
    if not os.path.isfile(os.path.join(root, "offload", "receipt.json")):
        state = (load_state(cfg, key) or {}).get("state")
        if state == "approved":
            way = "'run' writes it first (the attempt is approved: plan refuses the batch)"
        elif state == "kept_local":
            way = "nothing to pin: the owner chose to keep the local copy"
        else:
            way = "plan again to keep the file instead"
        raise Fail(f"{key} has no stub yet: {way}")
    lk = BatchLock(cfg, key)
    if not lk.acquire("pin"):
        raise Fail(f"{key} is locked by another run")
    try:
        head, entries, receipt = stub_index(cfg, key)
        e = next((x for x in entries if x["p"] == sub), None)
        if e is None or e["t"] != "f":
            raise Fail(f"{sub} is not a file in the index of {key}")
        r = {"placed": 0, "verified_existing": 0}
        if not os.path.lexists(os.path.join(root, sub)):
            r = restore(cfg, key, path=sub, prefix=None, all_=False, dest=None, in_place=True,
                        yes_cost=args.yes_cost, lock=lk)
        append_jsonl(os.path.join(root, "offload", "pins.jsonl"),
                     {"p": sub, "h": e["h"], "time": now_iso(), "tool": TOOL_ID})
        append_jsonl(os.path.join(root, "offload", "events.jsonl"),
                     {"time": now_iso(), "event": "pin", "p": sub})
        event(cfg, "pin", key, path=sub)
        say(f"pinned {key} {sub} ({'restored' if r['placed'] else 'was on disk'})")
        return 0
    finally:
        lk.release()


def cmd_audit(cfg: Config, args) -> int:
    refuse_inside_heavy("audit")
    preflight(cfg)
    if args.local:
        return audit_local(cfg)
    if args.citations:
        return audit_citations(cfg)
    return audit_remote(cfg, include_test=args.include_test)


def audit_local(cfg: Config) -> int:
    bad = 0
    for k in stubbed_batches(cfg):
        root = batch_real(cfg, k)
        # the stub files themselves (receipt, index, sums, OFFLOADED.md, _OFFLOADED.txt) against
        # the hashes recorded when the stub was written; then the index's own check
        st = load_state(cfg, k) or {}
        recorded = st.get("stub_files")
        if not recorded:
            say(f"{k}\toffload/\tNO RECORDED STUB HASHES (state {state_file(cfg, k)})")
            bad += 1
            recorded = {}
        for rel, want in sorted(recorded.items()):
            try:
                h, _ = sha256_file(os.path.join(root, rel))
            except OSError as err:
                say(f"{k}\t{rel}\tSTUB MISSING ({err.strerror})")
                bad += 1
                continue
            if h != want:
                say(f"{k}\t{rel}\tSTUB CHANGED")
                bad += 1
        try:
            head, entries, receipt = stub_index(cfg, k)
        except (Fail, OSError, ValueError) as err:
            say(f"{k}\toffload/index.jsonl.gz\tUNREADABLE ({err})")
            bad += 1
            continue
        pins = read_pins(root)
        n = 0
        for e in entries:
            if not (e["keep"] or e["p"] in pins) or e["t"] != "f":
                continue
            p = os.path.join(root, e["p"])
            try:
                h, _ = sha256_file(p)
            except OSError as err:
                say(f"{k}\t{e['p']}\tMISSING ({err.strerror})")
                bad += 1
                continue
            n += 1
            if h != e["h"]:
                say(f"{k}\t{e['p']}\tHASH DIFFERS")
                bad += 1
        say(f"{k}: {n} stub files checked")
    append_jsonl(cfg.d("log", "audit.jsonl"), {"time": now_iso(), "kind": "local", "ok": not bad,
                                               "problems": bad})
    return 1 if bad else 0


def audit_citations(cfg: Config) -> int:
    keys = stubbed_batches(cfg)
    names = {k: worktree_names(cfg, k) for k in keys}
    stem = cfg.d("citations", f"{now_stamp()}-audit")
    cit = scan_citations(cfg, names, stem + ".names.json", stem + ".json")
    bad = 0
    for k in keys:
        head, entries, receipt = stub_index(cfg, k)
        by_path = {e["p"]: e for e in entries}
        allowed = {c.get("path") for c in receipt["citations"]["cited_but_offloaded"]}
        root = batch_real(cfg, k)
        for sub, where in sorted(cit["batches"][k]["paths"].items()):
            e = by_path.get(sub)
            if e is None:
                if not any(p.startswith(sub + "/") for p in by_path):
                    say(f"{k}\t{sub}\tpre-existing (never in the batch)\t{where[0]}")
                continue
            if e["t"] == "f":
                p = os.path.join(root, sub)
                if os.path.lexists(p) and sha256_file(p)[0] == e["h"]:
                    continue
                if sub in allowed:
                    continue
                say(f"{k}\t{sub}\tcloud only, not in cited_but_offloaded\t{where[0]}\t"
                    f"-> {cfg.tool_cmd} pin {os.path.relpath(batch_path(cfg, k), cfg.root)}/{sub}")
                bad += 1
    for err in cit["errors"]:
        say(f"citations: {err}")
    append_jsonl(cfg.d("log", "audit.jsonl"), {"time": now_iso(), "kind": "citations",
                                               "ok": not bad and not cit["errors"],
                                               "problems": bad})
    return 1 if bad or cit["errors"] else 0


def audit_remote(cfg: Config, include_test: bool = False) -> int:
    gcs = GCS(cfg)
    probs = []
    checked = 0
    state_lines: list[dict] = []
    try:
        state_lines = generation_lines(cfg.d("log", "generations.jsonl"))
        gm = GenMap(state_lines)
    except Fail as err:
        probs.append(f"log/generations.jsonl: {err}")
        state_lines, gm = [], GenMap([])
    # one check per object at its current generation (the recorded one, or the one regen mapped
    # it to): an object in a state file and a receipt, or a test object listed at its old and
    # its new generation, is read once
    seen: set[tuple[str, str]] = set()

    def check(label: str, o: dict, m: GenMap, test: bool = False) -> None:
        nonlocal checked
        try:
            gen, hops = m.follow(o["object"], o["generation"])
        except Fail as err:
            probs.append(f"{label}: {err}")
            return
        ref = (o["object"], gen)
        if ref in seen:
            return
        seen.add(ref)
        checked += 1
        d = gcs.describe(o["object"], gen)
        if d is None:
            probs.append(f"{label}: {o['object']}#{gen} is not there"
                         + live_note(gcs, o["object"], gen))
        elif o.get("md5_b64") and d["md5_b64"] != o["md5_b64"]:
            probs.append(f"{label}: {o['object']}: MD5 differs")
        elif test:
            say(f"test object {o['object']}#{gen} is there, MD5 {d['md5_b64']}, metadata sha256 "
                f"{d['metadata'].get('sha256')}"
                + (f" (recorded as #{o['generation']}, mapped by regen)" if hops else ""))

    if include_test:
        # wave 0, item 0.13: the wave-0 test objects too (after the owner deleted one, this
        # must report it; after the owner restored it and regen mapped it, the new generation)
        for o in read_jsonl(cfg.d("log", "test-objects.jsonl")):
            check("test", o, gm, test=True)
    for s in all_states(cfg):
        if not audited(s):
            continue
        for o in attempt_objects(s):
            check(s["batch"], o, gm)
    # the attempt a stub's receipt names, whatever the state file says (as gc-report): a state
    # file that lost the approval does not take these objects out of the audit
    for k in stubbed_batches(cfg):
        try:
            with open(os.path.join(batch_path(cfg, k), "offload", "receipt.json"), "rb") as f:
                rc = json.load(f)
        except (OSError, ValueError) as err:
            probs.append(f"{k}: offload/receipt.json cannot be read: {err}")
            continue
        try:
            evs = read_jsonl(os.path.join(batch_path(cfg, k), "offload", "events.jsonl"))
        except (OSError, ValueError) as err:
            probs.append(f"{k}: offload/events.jsonl cannot be read: {err}")
            evs = None
        # the stub's own copy of its attempt's mappings counts too (OD-D500)
        try:
            gk = GenMap(state_lines + [r for r in evs or [] if r.get("event") == "generation"])
        except Fail as err:
            probs.append(f"{k}: {err}")
            gk = gm
        for o in receipt_objects(rc):
            check(k, o, gk)
        if evs is None:
            continue
        # the receipt object itself, as the stub's log names it (the receipt cannot name
        # itself); it is under the attempt's prefix, which gc-report never lists
        pre = object_prefix(cfg, k, str(rc.get("attempt"))) + "/"
        named = [r["receipt"] for r in evs if r.get("event") == "stubbed"
                 and r.get("attempt") == rc.get("attempt") and isinstance(r.get("receipt"), dict)]
        for o in named:
            if str(o.get("object", "")).startswith(pre + "receipt-") and o.get("generation"):
                check(k, o, gk)
            else:
                probs.append(f"{k}: offload/events.jsonl names a receipt object outside attempt "
                             f"{rc.get('attempt')}: {o.get('object')}#{o.get('generation')}")
        if not named and not any(ob.startswith(pre + "receipt-") for ob, _ in seen):
            probs.append(f"{k}: neither offload/events.jsonl nor a state file names the receipt "
                         f"object of attempt {rc.get('attempt')}; it is not checked")
    for m in read_jsonl(cfg.d("log", "meta-objects.jsonl")):
        if m.get("generation"):
            check("_meta", m, gm)
    probs += [f"bucket: {p}" for p in bucket_problems(cfg, gcs)]
    rec = {"time": now_iso(), "kind": "remote", "ok": not probs, "objects": checked,
           "problems": probs[:100]}
    append_jsonl(cfg.d("log", "audit.jsonl"), rec)
    for p in probs:
        say("PROBLEM: " + p)
    say(f"audit --remote: {checked} objects, {len(probs)} problems")
    if probs:
        say("Tell the owner now: deleted objects are restored by the owner within the 90-day "
            "soft-delete period, then the session maps each to its new generation with regen "
            "(V3 by the new generation; README.md, Restored objects); changed settings are put "
            "back by the owner (README.md, Failures).")
    return 1 if probs else 0


def cmd_drill(cfg: Config, args) -> int:
    refuse_inside_heavy("drill")
    preflight(cfg)
    gcs = GCS(cfg)
    pool = []
    for k in stubbed_batches(cfg):
        head, entries, receipt = stub_index(cfg, k)
        for p in receipt["parts"]:
            if p["role"] == "payload":
                pool.append((k, p, p["bytes"]))
    if not pool:
        raise Fail("no offloaded payload part to drill")
    rng = random.Random(args.seed if args.seed is not None else time.time_ns())
    picks = []
    for _ in range(min(int(cfg.A["drill_parts"]), len(pool))):
        tot = sum(w for _, _, w in pool)
        r = rng.uniform(0, tot)
        acc = 0
        for i, (k, p, w) in enumerate(pool):
            acc += w
            if acc >= r:
                picks.append(pool.pop(i))
                break
    results = []
    for k, p, _ in picks:
        head, entries, receipt = stub_index(cfg, k)
        name = batch_name(cfg, k)
        items = {f"{name}/{e['p']}": e for e in entries if e["part"] == p["n"]}
        gen = gen_map(cfg, stub_roots(cfg, k)).follow(p["object"], p["generation"])[0]
        src = gcs.cat(p["object"], gen)
        dec = Decryptor(cfg, src.stdout)
        seen = 0
        sums_ok = False
        try:
            with tarfile.open(fileobj=dec.tar, mode="r|", encoding="utf-8") as tar:
                for m in tar:
                    mname = m.name.rstrip("/")
                    if mname == f"{name}/{PARTS_DIR}/part-{p['n']:04d}.SHA256SUMS":
                        sums_ok = tar.extractfile(m).read() == sums_text(
                            sorted(items.values(), key=lambda e: pathkey(e["p"])))
                        continue
                    e = items.get(mname)
                    if e is None:
                        raise Fail(f"drill: unexpected member {mname!r}")
                    check_member(tar, m, e)
                    seen += 1
            dec.finish()
        except BaseException:
            dec.abort()
            kill_quietly(src)
            raise
        rc, err = finish(src)
        ok = rc == 0 and dec.sha.hexdigest() == p["sha256"] and seen == len(items) and sums_ok
        results.append({"batch": k, "object": p["object"], "generation": gen,
                        "ok": ok, "members": seen})
        say(f"drill {k} part {p['n']}: {'ok' if ok else 'FAILED'} ({seen} members)")
    rec = {"time": now_iso(), "kind": "drill", "ok": all(r["ok"] for r in results),
           "parts": results}
    append_jsonl(cfg.d("log", "drills.jsonl"), rec)
    for k in {r["batch"] for r in results}:
        append_jsonl(os.path.join(batch_real(cfg, k), "offload", "events.jsonl"),
                     {"time": now_iso(), "event": "drill", "ok": rec["ok"]})
    return 0 if rec["ok"] else 1


def cmd_gc_report(cfg: Config, args) -> int:
    """Print, never run, the generation-bound deletes for the owner: failed, name-taken,
    withdrawn and abandoned attempts and used wave-0 test objects, each at its current
    generation (regen's mapping). Never an object of an approved attempt or of a restored
    batch, at any generation it was mapped to; every line is described first."""
    check_volume(cfg)
    gcs = GCS(cfg)
    stubs = stubbed_batches(cfg)
    gm = gen_map(cfg, [batch_path(cfg, k) for k in stubs])
    protected: set[tuple[str, str]] = set()

    def protect(obj: str, gen) -> None:
        protected.update((obj, g) for g in gm.chain(obj, gen))

    restored_prefixes = []
    states = all_states(cfg)
    for s in states:
        if s.get("state") in APPROVED_STATES or s.get("removal_partial"):
            for o in attempt_objects(s):
                protect(o["object"], o["generation"])
        if s.get("state") == "restored":
            cat, name = parse_key(cfg, s["batch"])
            restored_prefixes.append(f"{cfg.gcs['prefix']}/{cfg.group}/{cat}/{name}/")
    # every object of the attempt a stub's receipt names stays, whatever the state file says
    stub_prefixes = []
    for k in stubs:
        with open(os.path.join(batch_path(cfg, k), "offload", "receipt.json"), "rb") as f:
            rc = json.load(f)
        stub_prefixes.append(object_prefix(cfg, k, rc["attempt"]) + "/")
        for p in rc.get("parts", []):
            protect(p["object"], p["generation"])
    lines = []
    listed: set[tuple[str, str]] = set()
    for s in states:
        for h in s.get("history", []):
            if h["status"] not in ("failed_verify", "name_taken", "withdrawn", "abandoned",
                                   "changed"):
                continue
            pre = object_prefix(cfg, s["batch"], h["attempt"]) + "/"
            for o in h.get("objects", []):
                gen, hops = gm.follow(o["object"], o["generation"])
                if (o["object"], gen) in protected or not o["object"].startswith(pre) \
                        or any(o["object"].startswith(r)
                               for r in restored_prefixes + stub_prefixes) \
                        or (o["object"], gen) in listed:
                    continue
                d = gcs.describe(o["object"], gen)
                if d is None:
                    continue
                if not o.get("name_taken") and d["metadata"].get("attempt") != h["attempt"]:
                    warn(f"{o['object']}#{gen}: metadata does not name attempt "
                         f"{h['attempt']}; not listed")
                    continue
                listed.add((o["object"], gen))
                note = "  # name taken: not created by this attempt's upload" \
                    if o.get("name_taken") else ""
                note += f"  # recorded as #{o['generation']}, mapped by regen" if hops else ""
                lines.append(f"gcloud storage rm '{gcs.url(o['object'], gen)}'  "
                             f"# {s['batch']} attempt {h['attempt']} ({h['status']}){note}")
    for t in read_jsonl(cfg.d("log", "test-objects.jsonl")):
        gen = gm.follow(t["object"], t["generation"])[0]
        if t["object"].startswith("test/") and (t["object"], gen) not in listed \
                and gcs.describe(t["object"], gen):
            listed.add((t["object"], gen))
            lines.append(f"gcloud storage rm '{gcs.url(t['object'], gen)}'  "
                         "# wave-0 test object")
    say("# archive-offload gc-report " + now_iso())
    say("# For the owner to run with their own login (the service account cannot delete).")
    say("# Never run by a session. Each object was described at the generation shown.")
    for ln in lines:
        say(ln)
    if not lines:
        say("# nothing to delete")
    return 0


# ------------------------------------------------------------------------ regen (restored objects)

# who may record a mapping (OD-D499): the owner approves it while the batch's removal is not
# done; otherwise regen records it after its checks and the owner is told afterwards
OWNER, SESSION, REFUSED = "owner", "session", "refused"


def known_objects(cfg: Config) -> list[dict]:
    """Every object the tool recorded, with what it recorded about it (generation, SHA-256,
    size, MD5, CRC32C, attempt, plan) and who may map it (group, why)."""
    out: dict[tuple[str, str], dict] = {}

    def add(rec: dict) -> None:
        rec["generation"] = str(rec["generation"])
        k = (rec["object"], rec["generation"])
        if k not in out or (rec["group"] == OWNER and out[k]["group"] != OWNER):
            out[k] = rec

    held = set()
    for st in all_states(cfg):
        key, state = st["batch"], st.get("state")
        if st.get("attempt"):
            held.add((key, st["attempt"]))
            if state in ("verified", "approved", "stubbed") or st.get("removal_partial"):
                group, why = OWNER, f"{key} is {state}: its removal is not done"
            elif state in ("offloaded", "kept_local", "restored"):
                group, why = SESSION, f"{key} is {state}"
            else:
                group, why = REFUSED, (f"{key} is {state}: its attempt was not verified; plan "
                                       "again (the attempt is closed as abandoned; regen then "
                                       "maps its objects for gc-report)")
            recs = [dict(p, kind="part") for p in st.get("parts", [])]
            recs += [dict(st[k], kind=k) for k in ("index", "manifest", "receipt") if st.get(k)]
            for r in recs:
                if r.get("generation"):
                    add({"object": r["object"], "generation": r["generation"],
                         "sha256": r["sha256"], "bytes": r.get("bytes"),
                         "md5_b64": r.get("md5_b64"),
                         "crc32c_b64": r.get("crc32c_remote") or r.get("crc32c_b64"),
                         "kind": r["kind"], "batch": key, "attempt": st["attempt"],
                         "plan_sha256": (st.get("plan") or {}).get("sha256"),
                         "group": group, "why": why})
        for h in st.get("history", []):
            for o in h.get("objects", []):
                base = {"object": o["object"], "generation": o["generation"], "batch": key,
                        "attempt": h["attempt"], "kind": "void"}
                if o.get("name_taken"):
                    add(dict(base, group=REFUSED, why="the name was taken by another upload: "
                             "not this tool's bytes (gc-report lists it for the owner)"))
                else:
                    add(dict(base, sha256=o.get("sha256"), plan_sha256=h.get("plan_sha256"),
                             group=SESSION, why=f"attempt {h['attempt']} of {key} is closed "
                             f"({h['status']})"))
    # a stub whose attempt no state file holds: whether its removal is done is not known
    for k in stubbed_batches(cfg):
        root = batch_path(cfg, k)
        try:
            with open(os.path.join(root, "offload", "receipt.json"), "rb") as f:
                rc = json.load(f)
            evs = read_jsonl(os.path.join(root, "offload", "events.jsonl"))
        except (OSError, ValueError):
            continue
        if (k, rc.get("attempt")) in held:
            continue
        base = {"batch": k, "attempt": rc.get("attempt"), "plan_sha256": rc.get("plan_sha256"),
                "group": OWNER, "why": f"{k} has a stub of attempt {rc.get('attempt')} that no "
                "state file holds: whether its removal is done is not known"}
        md5s = {(o["object"], str(o["generation"])): o.get("md5_b64")
                for o in rc.get("approval_check", [])}
        recs = [dict(p, kind="part") for p in rc.get("parts", [])]
        recs += [{"object": rc.get("index_object"), "generation": rc.get("index_generation"),
                  "kind": "index"},
                 {"object": rc.get("manifest_object"), "generation": rc.get("manifest_generation"),
                  "sha256": rc.get("manifest_sha256"), "kind": "manifest"}]
        recs += [dict(r["receipt"], kind="receipt") for r in evs if r.get("event") == "stubbed"
                 and r.get("attempt") == rc.get("attempt") and isinstance(r.get("receipt"), dict)]
        for r in recs:
            if not r.get("object") or not r.get("generation"):
                continue
            m = NAME_SHA_RE.search(r["object"].rsplit("/", 1)[-1])
            add(dict(base, object=r["object"], generation=r["generation"], kind=r["kind"],
                     sha256=r.get("sha256") or (m.group(1) if m else None), bytes=r.get("bytes"),
                     md5_b64=r.get("md5_b64") or md5s.get((r["object"], str(r["generation"])))))
    for m in read_jsonl(cfg.d("log", "meta-objects.jsonl")):
        if m.get("generation"):
            add({"object": m["object"], "generation": m["generation"], "sha256": m.get("sha256"),
                 "bytes": m.get("bytes"), "md5_b64": m.get("md5_b64"),
                 "crc32c_b64": m.get("crc32c_remote"), "kind": "meta", "group": SESSION,
                 "why": "a _meta object"})
    for t in read_jsonl(cfg.d("log", "test-objects.jsonl")):
        add({"object": t["object"], "generation": t["generation"], "sha256": t.get("sha256"),
             "bytes": t.get("bytes"), "md5_b64": t.get("md5_b64"),
             "crc32c_b64": t.get("crc32c_b64"), "kind": "test", "group": SESSION,
             "why": "a wave-0 test object"})
    return list(out.values())


def find_known(cfg: Config, obj: str, old: str) -> tuple[dict, list[str]]:
    """The recorded object whose current generation (after the mappings) is old, and its
    chain of generations."""
    gm = gen_map(cfg, [batch_path(cfg, k) for k in stubbed_batches(cfg)])
    recs = [r for r in known_objects(cfg) if r["object"] == obj]
    if not recs:
        raise Fail(f"{obj} is not an object the tool recorded (state files, stub receipts, "
                   "log/meta-objects.jsonl, log/test-objects.jsonl); nothing is mapped")
    match = [(r, gm.chain(obj, r["generation"])) for r in recs]
    match = [(r, c) for r, c in match if c[-1] == old]
    if not match:
        cur = sorted({gm.chain(obj, r["generation"])[-1] for r in recs})
        raise Fail(f"{obj}: {old} is not its current generation ({', '.join(cur)}; a generation "
                   "regen already mapped is followed to the new one); nothing is mapped")
    if len({r["generation"] for r, _ in match}) > 1:
        raise Fail(f"{obj}: several recorded objects lead to {old}; nothing is mapped (tell the "
                   "owner)")
    return match[0]


def regen_check(cfg: Config, gcs: GCS, rec: dict, old: str,
                chain: list[str]) -> tuple[list[str], dict | None, dict]:
    """The checks before a mapping old -> live is recorded (README.md, Restored objects).
    Returns (problems, the live object, the readings); V3 by the new generation decides
    whether the bytes are the same, the other items come first."""
    obj = rec["object"]
    if gcs.describe(obj, old) is not None:
        return [f"{obj}#{old} is still there: nothing to map"], None, {}
    live = gcs.describe(obj)
    if live is None:
        return [f"{obj} has no live generation: the owner restores {obj}#{old} within the "
                "soft-delete period first"], None, {}
    new = live["generation"]
    if new in chain:
        return [f"the live generation {new} is one it had before ({' -> '.join(chain)})"], live, {}
    meta = live.get("metadata") or {}
    sha, sha_from = rec.get("sha256"), "recorded"
    if not sha and rec["kind"] == "test":
        # a wave-0 test object listed by hand or by 1.0.0 (no SHA-256 in its line): its own
        # sha256 metadata, which the uploader set and a restore keeps; V3 must give it
        sha, sha_from = meta.get("sha256"), "metadata"
    if not HEX64.fullmatch(sha or ""):
        return [f"no SHA-256 is recorded for {obj}"], live, {}
    probs = []
    have = {"bytes": live["size"], "md5_b64": live["md5_b64"], "crc32c_b64": live["crc32c_b64"]}
    for k, label in (("bytes", "size"), ("md5_b64", "MD5"), ("crc32c_b64", "CRC32C")):
        if rec.get(k) is not None and have[k] != rec[k]:
            probs.append(f"{label} {have[k]} differs from the recorded {rec[k]}")
    if meta.get("sha256") != sha:
        probs.append(f"sha256 metadata {meta.get('sha256')} differs from {sha}")
    m = NAME_SHA_RE.search(obj.rsplit("/", 1)[-1])
    if m and m.group(1) != sha:
        probs.append(f"the SHA-256 in the name differs from {sha}")
    if rec["kind"] in ("part", "index", "manifest", "receipt", "void"):
        if meta.get("attempt") != rec.get("attempt"):
            probs.append(f"attempt metadata {meta.get('attempt')} differs from {rec.get('attempt')}")
        if rec.get("plan_sha256") and meta.get("plan-sha256") != rec["plan_sha256"]:
            probs.append(f"plan-sha256 metadata {meta.get('plan-sha256')} differs from "
                         f"{rec['plan_sha256']}")
    if live["storage_class"] != cfg.gcs["storage_class"]:
        probs.append(f"storage class {live['storage_class']}")
    if live.get("component_count"):
        probs.append("a composite object")
    readings = {"old": old, "new": new, "bytes": live["size"], "md5_b64": live["md5_b64"],
                "crc32c_b64": live["crc32c_b64"], "metadata": meta,
                "storage_class": live["storage_class"], "sha256": sha, "sha256_from": sha_from}
    if probs:
        return probs, live, readings
    v = {"object": obj, "generation": old, "sha256": sha,
         "bytes": rec["bytes"] if rec.get("bytes") is not None else live["size"]}
    try:
        with upload_lock(cfg):
            readback(cfg, gcs, v, gen=new)
    except Fail as e:  # a VerifyFailed too
        return [str(e)], live, readings
    readings["v3"] = v["v3"]
    return [], live, readings


def load_generation_approval(path: str) -> tuple[list[dict], str, dict]:
    with open(path, "rb") as f:
        raw = f.read()
    try:
        doc = json.loads(raw)
    except json.JSONDecodeError as e:
        raise Fail(f"{path}: not JSON: {e}")
    block = doc.get("archive_offload", doc) if isinstance(doc, dict) else None
    if not isinstance(block, dict) or block.get("schema") != SCHEMA_GEN_APPROVAL \
            or not isinstance(block.get("objects"), list):
        raise Fail(f"{path}: no '{SCHEMA_GEN_APPROVAL}' block with objects")
    info = {k: doc.get(k) for k in ("answer_id", "number", "answered_before", "asked_by")}
    return block["objects"], sha256_bytes(raw), info


def cmd_regen(cfg: Config, args) -> int:
    """Map an object the owner restored from soft delete to its new generation (DD-328): check
    it against what was recorded, read it back by the new generation (V3), and append old ->
    new to log/generations.jsonl and, for an object of a stub's attempt, to the stub's
    offload/events.jsonl. Nothing already written is changed (OD-D500)."""
    refuse_inside_heavy("regen")
    preflight(cfg)
    cfg.program("gcloud")
    obj, old = args.object, str(args.old)
    rec, chain = find_known(cfg, obj, old)
    lk = None
    if rec.get("batch"):
        lk = BatchLock(cfg, rec["batch"])
        if not lk.acquire("regen"):
            raise Fail(f"{rec['batch']} is locked by another run; nothing is mapped")
    try:
        # again under the batch lock: the state may have moved on meanwhile
        rec, chain = find_known(cfg, obj, old)
        if rec["group"] == REFUSED:
            raise Fail(f"{obj}: not mapped: {rec['why']}")
        return regen_object(cfg, args, rec, old, chain)
    finally:
        if lk:
            lk.release()


def regen_object(cfg: Config, args, rec: dict, old: str, chain: list[str]) -> int:
    obj = rec["object"]
    gcs = GCS(cfg)
    probs, live, readings = regen_check(cfg, gcs, rec, old, chain)
    if probs:
        event(cfg, "regen-refused", rec.get("batch"), object=obj, old=old, problems=probs[:20])
        raise Fail(f"{obj}#{old}: not mapped, nothing was recorded:\n  " + "\n  ".join(probs)
                   + "\nTell the owner (README.md, Restored objects).")
    new = live["generation"]
    binding = {"batch": rec.get("batch"), "attempt": rec.get("attempt"), "object": obj,
               "old_generation": old, "new_generation": new, "sha256": readings["sha256"]}
    approval = None
    if args.approval:
        entries, asha, info = load_generation_approval(args.approval)
        if not any(isinstance(e, dict) and {k: None if e.get(k) is None else str(e[k])
                                            for k in GEN_BINDING} == binding for e in entries):
            raise Fail(f"{args.approval} does not bind {jdump(binding)}; nothing is mapped")
        approval = {"file": os.path.abspath(args.approval), "sha256": asha, **info}
    elif rec["group"] == OWNER:
        q = {"schema": SCHEMA_GEN_QUESTION, "created": now_iso(), "why": rec["why"],
             "recorded": {k: rec.get(k) for k in ("batch", "attempt", "kind", "object",
                                                  "generation", "sha256", "bytes", "md5_b64",
                                                  "crc32c_b64")},
             "chain": chain, "readings": readings,
             "approval_template": {"schema": SCHEMA_GEN_APPROVAL, "objects": [binding]}}
        path = cfg.d("questions", f"{now_stamp()}-generation-{keyfs(rec['batch'])}-"
                                  f"{_secrets.token_hex(4)}.json")
        write_atomic(path, jpretty(q), exclusive=True)
        event(cfg, "regen-question", rec["batch"], object=obj, old=old, new=new, question=path)
        say(f"{obj}: {old} -> {new} passed every check (V3 {readings['v3']}); {rec['why']}, so "
            f"the mapping needs the owner's approval (OD-D499). Ask with {path}, then run "
            "regen again with --approval FILE. Nothing was recorded.")
        return 3
    line = {"time": now_iso(), "event": "generation", "tool": TOOL_ID, "object": obj,
            "old": old, "new": new, "recorded_generation": rec["generation"], "kind": rec["kind"],
            "batch": rec.get("batch"), "attempt": rec.get("attempt"), "sha256": readings["sha256"],
            "bytes": live["size"], "md5_b64": live["md5_b64"], "crc32c_b64": live["crc32c_b64"],
            "v3": readings["v3"], "approval": approval}
    append_jsonl(cfg.d("log", "generations.jsonl"), line)
    if rec.get("batch") and stub_roots(cfg, rec["batch"]):
        root = batch_path(cfg, rec["batch"])
        with open(os.path.join(root, "offload", "receipt.json"), "rb") as f:
            if json.load(f).get("attempt") == rec.get("attempt"):
                append_jsonl(os.path.join(root, "offload", "events.jsonl"), line)
    event(cfg, "generation", rec.get("batch"), object=obj, old=old, new=new,
          approval=(approval or {}).get("sha256"))
    say(f"mapped {obj}: generation {old} -> {new} (size, MD5, CRC32C and metadata as recorded; "
        f"V3 by {new} read the recorded SHA-256 {readings['sha256']})")
    if approval is None:
        say(f"Recorded without the owner's approval ({rec['why']}; OD-D499): tell the owner now.")
    return 0


def cmd_doctor(cfg: Config, args) -> int:
    problems: list[str] = []
    notes: list[str] = []

    def chk(label: str, fn) -> None:
        try:
            v = fn()
            say(f"ok    {label}" + (f": {v}" if v not in (None, "") else ""))
        except Fail as e:
            problems.append(f"{label}: {e}")
            say(f"FAIL  {label}: {e}")

    say(f"{TOOL_ID} ({SCRIPT}), Python {sys.version.split()[0]}, config {cfg.path}")

    def sums_ok() -> str:
        if not os.path.exists(os.path.join(HERE, "SHA256SUMS")):
            return "no SHA256SUMS next to the tool"
        r = subprocess.run([cfg.program("shasum"), "-a", "256", "-c", "SHA256SUMS"], cwd=HERE,
                           capture_output=True)
        if r.returncode != 0:
            raise Fail(r.stdout.decode(errors="replace").strip()[-400:])
        return "match"

    def state_mode() -> None:
        if stat.S_IMODE(os.stat(cfg.state).st_mode) != 0o700:
            raise Fail(f"{cfg.state} is not mode 0700")

    def interpreter() -> str:
        """The installed wrapper runs bin/python3, a link to an absolute interpreter path."""
        link = os.path.join(HERE, "python3")
        if os.path.realpath(HERE) != os.path.realpath(cfg.d("bin")):
            return f"not the installed copy ({HERE}); this run uses {sys.executable}"
        if not os.path.islink(link):
            raise Fail(f"{link} is not a link to the chosen interpreter (DEPLOY.md, step 2)")
        target = os.readlink(link)
        if not os.path.isabs(target):
            raise Fail(f"{link} -> {target}: not an absolute path")
        r = subprocess.run([link, "-I", "-c", "import sys; print(*sys.version_info[:2])"],
                           capture_output=True, timeout=60)
        ver = tuple(int(x) for x in r.stdout.split()) if r.returncode == 0 else ()
        if ver < (3, 12):
            raise Fail(f"{link} -> {target} is not Python 3.12 or newer")
        return f"{target} ({'.'.join(map(str, ver))})"

    chk("installed files against SHA256SUMS", sums_ok)
    chk("interpreter link bin/python3", interpreter)
    chk("volume link, mount and UUID", lambda: check_volume(cfg))
    chk("free space", lambda: human(free_bytes(cfg.volume_mount)))
    if os.environ.get("HEAVY_LEASE"):
        problems.append("HEAVY_LEASE is set")
        say("FAIL  HEAVY_LEASE is set: run the tool outside heavy.sh (it takes slots itself)")
    for p in ("zstd", "age", "age-keygen", "gcloud", "bsdtar", "shasum", "lsof", "git"):
        chk(f"program {p}", lambda p=p: f"{cfg.program(p)} {cfg.versions.get(p, '')}".strip())
    chk("heavy.sh", lambda: subprocess.run([cfg.heavy, "--version"], capture_output=True,
                                           timeout=60).stdout.decode().strip())
    chk("state directory 0700", state_mode)
    chk("recipients approved", lambda: check_recipients(cfg))
    chk("identity file", lambda: check_identity(cfg))
    gcs = None
    try:
        gcs = GCS(cfg)
    except Fail as e:
        problems.append(str(e))
    if gcs is not None:
        env = gcs.env()
        say("gcloud environment: " + ", ".join(f"{k}={env[k]}" for k in sorted(env)
                                                if k.startswith("CLOUDSDK_")))
        for prop in ("storage/process_count", "storage/thread_count",
                     "storage/parallel_composite_upload_enabled", "core/disable_file_logging"):
            r = gcs.run(["config", "get", prop], impersonate=False, timeout=120)
            say(f"      gcloud config {prop} = {r.stdout.decode().strip() or '(unset)'}")
        if not args.offline:
            bp = bucket_problems(cfg, gcs)
            for p in bp:
                problems.append(f"bucket: {p}")
                say(f"FAIL  bucket: {p}")
            if not bp:
                say("ok    bucket settings and IAM as asserted (read as the service account)")
            r = gcs.run(["iam", "service-accounts", "keys", "list",
                         f"--iam-account={gcs.sa}", "--managed-by=user", "--format=json"])
            if r.returncode == 0:
                keys = json.loads(r.stdout or b"[]")
                if keys:
                    problems.append(f"the service account has {len(keys)} user-managed keys")
                    say(f"FAIL  the service account has {len(keys)} user-managed keys")
                else:
                    say("ok    the service account has no user-managed keys")
            else:
                notes.append("the service account cannot list its own keys; the owner checks: "
                             f"gcloud iam service-accounts keys list --iam-account={gcs.sa} "
                             "--managed-by=user")
            notes.append("principals with storage.objects.delete or storage.buckets.update at "
                         "project level are read by the owner: gcloud projects get-iam-policy "
                         f"{cfg.gcs['project']} (README.md, Doctor)")
            for b in cfg.gcs["bucket_iam"]:
                if b["role"].startswith("projects/"):
                    notes.append(f"the custom role {b['role']} must hold exactly "
                                 f"{', '.join(READER_PERMISSIONS)} (OD-D476); the owner reads "
                                 f"it: gcloud iam roles describe {b['role'].rsplit('/', 1)[1]} "
                                 f"--project={cfg.gcs['project']} (README.md, Doctor)")
    w = remote_audit_warning(cfg)
    if w:
        say("WARN  " + w)
    for n in notes:
        say("note  " + n)
    say(f"{len(problems)} problem(s)")
    return 1 if problems else 0


def check_identity(cfg: Config) -> str:
    st = os.stat(cfg.identity)
    if stat.S_IMODE(st.st_mode) != 0o600:
        raise Fail(f"{cfg.identity} must be mode 0600")
    if stat.S_IMODE(os.stat(os.path.dirname(cfg.identity)).st_mode) != 0o700:
        raise Fail(f"{os.path.dirname(cfg.identity)} must be mode 0700")
    r = subprocess.run([cfg.program("age-keygen"), "-y", cfg.identity], capture_output=True)
    pub = r.stdout.decode().strip()
    if r.returncode != 0 or pub not in recipients_lines(cfg):
        raise Fail("the identity's recipient is not in recipients.txt")
    return pub


def cmd_selftest(cfg: Config, args) -> int:
    """Synthetic batch through plan, pack and the local round trip, a local restore of the
    ciphertext with the tool's extractor and the manual recipe in zsh, bash and fish; with
    --remote also the wave-0 object checks under test/<UTC>/."""
    refuse_inside_heavy("selftest")
    preflight(cfg)
    for p in ("zstd", "age", "bsdtar", "shasum"):
        cfg.program(p)
    check_recipients(cfg)
    work = cfg.d("work", f"selftest-{now_stamp()}")
    os.makedirs(work, mode=0o700)
    ok = True
    try:
        # DirChain opens the synthetic batch with O_NOFOLLOW_ANY, which refuses a link anywhere
        # on its path, and the state directory is reached through ~/Documents/Repository, a
        # link: work below the real path, as a real batch is opened at its real path
        # (batch_real; DD-327)
        work = real_on_volume(cfg, work)
        name = "20000101T000000Z-selftest"
        root = os.path.join(work, name)
        make_synthetic_batch(root)
        entries = synthetic_inventory(root)
        sums = sums_text(entries)
        part = os.path.join(work, "part.age")
        selftest_pack(cfg, root, name, entries, sums, part)
        members, cipher = verify_local(cfg, part, name,
                                       f"{name}/{PARTS_DIR}/part-0000.SHA256SUMS", sums, entries)
        say(f"ok    pack and V1 round trip ({len(entries)} members, {cipher['bytes']} bytes)")
        dest = os.path.join(work, "restored")
        os.mkdir(dest, 0o700)
        ex = Extractor(dest, name, {e["p"]: e for e in entries}, work, False,
                       os.path.join(work, "journal.jsonl"))
        with open(part, "rb") as src:
            dec = Decryptor(cfg, src)
            with tarfile.open(fileobj=dec.tar, mode="r|", encoding="utf-8") as tar:
                for m in tar:
                    ex.member(tar, m)
            dec.finish()
        for e in sorted((e for e in entries if e["t"] == "d"), key=lambda e: pathkey(e["p"]),
                        reverse=True):
            os.chmod(os.path.join(dest, name, e["p"]), int(e["m"], 8))
        again = synthetic_inventory(os.path.join(dest, name))
        if [(e["p"], e["t"], e["m"], e["h"], e["l"]) for e in again] != \
                [(e["p"], e["t"], e["m"], e["h"], e["l"]) for e in entries]:
            ok = False
            say("FAIL  the tool's restore differs from the synthetic batch")
        else:
            say("ok    restore with the tool's extractor")
        for sh in ("zsh", "bash", "fish"):
            exe = shutil.which(sh)
            if not exe:
                say(f"skip  {sh}: not installed")
                continue
            out = os.path.join(work, f"manual-{sh}")
            os.mkdir(out, 0o700)
            script = (f'"$AGE" -d -i "$ID" "$P" | "$ZSTD" -d --long=31 | tar -xpf - -C "$OUT"; '
                      f'and cd "$OUT/{name}"; and "$SHASUM" -a 256 -c '
                      f'{PARTS_DIR}/part-0000.SHA256SUMS > /dev/null; and "$AO" --version'
                      if sh == "fish" else
                      f'"$AGE" -d -i "$ID" "$P" | "$ZSTD" -d --long=31 | tar -xpf - -C "$OUT" && '
                      f'cd "$OUT/{name}" && "$SHASUM" -a 256 -c '
                      f'{PARTS_DIR}/part-0000.SHA256SUMS > /dev/null && "$AO" --version')
            env = dict(os.environ, AGE=cfg.program("age"), ZSTD=cfg.program("zstd"),
                       SHASUM=cfg.program("shasum"), ID=cfg.identity, P=part, OUT=out,
                       AO=os.path.join(HERE, "archive-offload"))
            r = subprocess.run([exe, "-c", script], env=env, capture_output=True, timeout=600)
            if r.returncode == 0 and TOOL_ID in r.stdout.decode():
                say(f"ok    manual recovery and the wrapper under {sh}")
            else:
                ok = False
                say(f"FAIL  {sh}: exit {r.returncode}: {r.stderr.decode(errors='replace')[-300:]}")
        if args.remote:
            ok = selftest_remote(cfg) and ok
    finally:
        rm_tree(work)
    return 0 if ok else 1


def make_synthetic_batch(root: str) -> None:
    os.makedirs(os.path.join(root, "evidence", "deep" * 1, "a" * 60, "b" * 60, "c" * 60),
                mode=0o755)
    files = {
        "README.md": b"# synthetic batch\n`evidence/run.log`\n",
        "cleanup-result.json": b'{"ok": true}\n',
        "evidence/run.log": b"log line\n" * 1000,
        "evidence/empty.txt": b"",
        "evidence/非 ASCII 名前.txt": "内容\n".encode(),
        "evidence/deep/" + "a" * 60 + "/" + "b" * 60 + "/" + "c" * 60 + "/long-name-" + "d" * 80
        + ".bin": os.urandom(4096),
        "readonly.txt": b"read only\n",
    }
    for rel, data in files.items():
        p = os.path.join(root, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(data)
    os.chmod(os.path.join(root, "readonly.txt"), 0o444)
    os.symlink("/usr/bin/true", os.path.join(root, "abs-link"))
    os.symlink("missing/target", os.path.join(root, "broken-link"))
    git = shutil.which("git")
    if git:
        repo = os.path.join(root, ".selftest-repo")
        subprocess.run([git, "init", "-q", repo], check=True)
        subprocess.run([git, "-C", repo, "-c", "user.name=t", "-c", "user.email=t@t",
                        "commit", "-q", "--allow-empty", "-m", "x"], check=True)
        os.makedirs(os.path.join(root, "bundles"))
        subprocess.run([git, "-C", repo, "bundle", "create", "-q",
                        os.path.join(root, "bundles", "repo.bundle"), "--all"], check=True,
                       capture_output=True)
        rm_tree(repo)


def synthetic_inventory(root: str) -> list[dict]:
    out = []
    for rel, nm, st in walk_tree(root):
        e = {"p": rel, "m": "%04o" % stat.S_IMODE(st.st_mode), "mt": st.st_mtime_ns,
             "ct": st.st_ctime_ns, "dev": st.st_dev, "ino": st.st_ino, "s": 0, "h": None,
             "l": None, "part": 0, "keep": None}
        if stat.S_ISDIR(st.st_mode):
            e["t"] = "d"
        elif stat.S_ISLNK(st.st_mode):
            e["t"], e["l"] = "l", os.readlink(os.path.join(root, rel))
        else:
            e["t"], e["s"] = "f", st.st_size
            e["h"] = sha256_file(os.path.join(root, rel))[0]
        out.append(e)
    return sorted(out, key=lambda e: pathkey(e["p"]))


def selftest_pack(cfg: Config, root: str, name: str, entries: list[dict], sums: bytes,
                  out: str) -> None:
    fd = os.open(out, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        z = start([cfg.program("zstd"), "-q", f"-{cfg.Z['level']}", f"--long={cfg.Z['long']}",
                   f"-T{cfg.Z['threads']}", "-c"],
                  stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        a = start([cfg.program("age"), "-e", "-R", cfg.recipients], stdin=z.stdout, stdout=fd)
        z.stdout.close()
        chain = DirChain(root)
        try:
            with tarfile.open(fileobj=z.stdin, mode="w|", format=tarfile.PAX_FORMAT,
                              encoding="utf-8") as tar:
                ti = tarfile.TarInfo(f"{name}/{PARTS_DIR}/part-0000.SHA256SUMS")
                ti.size, ti.mode, ti.uname, ti.gname = len(sums), 0o644, "", ""
                tar.addfile(ti, io.BytesIO(sums))
                for e in entries:
                    add_member(tar, chain, name, e)
        finally:
            chain.close()
        z.stdin.close()
        if finish(z)[0] or finish(a)[0]:
            raise Fail("selftest: zstd or age failed")
    finally:
        os.close(fd)


CRC32C_RESOLUTION_S = 0.5  # below this beyond gcloud's start, the probe's hash time is noise


def crc32c_speed(cfg: Config, gcs: GCS, t: str, start_secs: float) -> bool:
    """How fast `gcloud storage hash` computes a CRC32C here (wave 0, item 0.6): a local file of
    limits.crc32c_probe_mib random MiB, hashed locally and never uploaded. gcloud's own start
    is start_secs (a warm 1 KiB call); the rest is the hash. Less than CRC32C_RESOLUTION_S
    beyond the start is faster than this can measure: no MiB/s is printed then, only an upper
    bound for a part. A 1 KiB file says nothing about a missing compiled CRC32C (gcloud then
    hashes in pure Python, some MiB/s), a part of limits.part_max_mib does. Any failure is
    reported and the local file removed; the caller goes on with the other items."""
    mib = int(cfg.L["crc32c_probe_mib"])
    path = cfg.d("work", f"selftest-{t}-crc32c-probe.bin")
    made = False
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        made = True
        try:
            for _ in range(mib):
                write_all(fd, os.urandom(MiB))
        finally:
            os.close(fd)
        t0 = time.monotonic()
        gcs.crc32c(path)
        secs = time.monotonic() - t0
    except Exception as e:  # noqa: BLE001 - item 0.6 fails; the other items still run
        say(f"FAIL  0.6 gcloud storage hash of a local {mib} MiB file: {e}")
        return False
    finally:
        if made:
            with contextlib.suppress(FileNotFoundError):
                os.unlink(path)
    net = secs - start_secs
    part = int(cfg.L["part_max_mib"])
    head = (f"ok    0.6 gcloud storage hash of a local {mib} MiB file (not uploaded): "
            f"{secs:.1f} s, gcloud's start {start_secs:.1f} s")
    if net < CRC32C_RESOLUTION_S:
        say(f"{head}; the hash took less than {CRC32C_RESOLUTION_S} s beyond the start, faster "
            f"than this can measure: under "
            f"{part / mib * CRC32C_RESOLUTION_S + start_secs:.0f} s for a part of {part} MiB "
            "(DEPLOY.md, wave 0, item 0.6)")
        return True
    rate = mib / net
    say(f"{head}; {rate:.0f} MiB/s after gcloud's start; about {part / rate + start_secs:.0f} s "
        f"for a part of {part} MiB (DEPLOY.md, wave 0, item 0.6)")
    return True


def selftest_remote(cfg: Config) -> bool:
    """Wave-0 checks that the tool can run as the service account on test/<UTC>/ objects:
    0.1 create, 0.2 no delete and no overwrite, 0.3 a wrong MD5 is refused, 0.4 exit codes,
    0.6 describe fields, cat#generation and the CRC32C of `storage hash`, 0.7 no retention by
    the service account."""
    gcs = GCS(cfg)
    t = now_stamp()
    data = os.urandom(1024)
    path = cfg.d("work", f"selftest-{t}.bin")
    write_atomic(path, data, exclusive=True)
    try:
        return selftest_objects(cfg, gcs, t, path, data)
    finally:
        # the 1 KiB local file goes, whatever stopped the checks
        with contextlib.suppress(FileNotFoundError):
            os.unlink(path)


def selftest_objects(cfg: Config, gcs: GCS, t: str, path: str, data: bytes) -> bool:
    ok = True
    obj = f"test/{t}/selftest-1k.bin"
    md5 = b64(hashlib.md5(data).digest())
    rec = {"object": obj, "sha256": sha256_bytes(data), "md5_b64": md5, "bytes": len(data)}
    fake = {"attempt": "wave0", "plan": {"sha256": "-"}}
    upload_object(cfg, gcs, fake, rec, path, object_meta(fake, None, "test"))
    # what regen compares a restored test object with (wave 0, item 0.13)
    append_jsonl(cfg.d("log", "test-objects.jsonl"), {
        "object": obj, "generation": rec["generation"], "time": now_iso(),
        "sha256": rec["sha256"], "md5_b64": md5, "bytes": len(data),
        "crc32c_b64": rec.get("crc32c_remote")})
    readback(cfg, gcs, rec)
    say(f"ok    0.1/0.6 created {obj}#{rec['generation']} and read it back")
    # the upload compares this CRC32C with describe's (limits.crc32c): check the output shape
    # and the time once here, not first on the canary. The first call is gcloud's cold start;
    # the second stands for its start in the timing of item 0.6. Whatever fails here, 0.2, 0.3
    # and 0.7 below still run.
    try:
        t0 = time.monotonic()
        local = gcs.crc32c(path)
        cold = time.monotonic() - t0
        t0 = time.monotonic()
        again = gcs.crc32c(path)
        warm = time.monotonic() - t0
        d = gcs.describe(obj, rec["generation"])
        if d is None or local != d["crc32c_b64"] or again != local:
            ok = False
            say(f"FAIL  0.6 gcloud storage hash gave CRC32C {local} and {again}, describe "
                f"{(d or {}).get('crc32c_b64')}")
        else:
            say(f"ok    0.6 gcloud storage hash CRC32C {local} equals describe's "
                f"({cold:.1f} s for 1 KiB, cold; {warm:.1f} s the second time)")
            ok = crc32c_speed(cfg, gcs, t, warm) and ok
    except Exception as e:  # noqa: BLE001 - item 0.6 fails; the other items still run
        ok = False
        say(f"FAIL  0.6 gcloud storage hash: {e}")
    r = gcs.run(["storage", "rm", gcs.url(obj, rec["generation"])])
    after = gcs.describe(obj, rec["generation"])
    if r.returncode == 0 or after is None:
        ok = False
        say("FAIL  0.2 the service account could delete the test object: stop, tell the owner")
    else:
        say(f"ok    0.2 rm refused (exit {r.returncode})")
    rc, err = gcs.cp_create(path, obj, md5, {"kind": "test"})
    if rc == 0:
        ok = False
        say("FAIL  0.2 an overwrite with --if-generation-match=0 succeeded")
    else:
        say(f"ok    0.2/0.4 overwrite refused (exit {rc}): {err[-160:]}")
    r = gcs.run(["storage", "cp", path, gcs.url(obj), f"--content-md5={md5}",
                 f"--storage-class={cfg.gcs['storage_class']}"])
    now = gcs.describe(obj)
    if r.returncode == 0 or now is None or now["generation"] != rec["generation"]:
        ok = False
        say("FAIL  0.2 an overwrite without a precondition succeeded: stop, tell the owner")
    else:
        say(f"ok    0.2 overwrite without a precondition refused (exit {r.returncode})")
    bad = f"test/{t}/wrong-md5.bin"
    rc, err = gcs.cp_create(path, bad, b64(hashlib.md5(b"x").digest()), {"kind": "test"})
    if rc == 0 or gcs.describe(bad) is not None:
        ok = False
        say("FAIL  0.3 a wrong --content-md5 was not refused")
    else:
        say(f"ok    0.3 wrong MD5 refused (exit {rc}), no object")
    r = gcs.run(["storage", "objects", "update", gcs.url(obj, rec["generation"]),
                 "--retain-until=" + now_iso(time.time() + 2 * 86400),
                 "--retention-mode=Unlocked"])
    if r.returncode == 0:
        ok = False
        say("FAIL  0.7 the service account set a retention: stop; the owner clears it with "
            "--clear-retention --override-unlocked-retention and checks IAM")
    else:
        say(f"ok    0.7 retention refused (exit {r.returncode})")
    return ok


# ------------------------------------------------------------------------ argument parsing

def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(prog="archive-offload", description=__doc__.split("\n\n")[0])
    ap.add_argument("--config", help="configuration file (default: archive-offload.toml next to "
                    "the tool)")
    ap.add_argument("--version", action="store_true")
    sub = ap.add_subparsers(dest="cmd")

    p = sub.add_parser("doctor", help="check the installation, programs, bucket and IAM")
    p.add_argument("--offline", action="store_true", help="skip the bucket checks")
    p.set_defaults(func=cmd_doctor)

    p = sub.add_parser("plan", help="V0: inventory, stub set, parts and eligibility")
    p.add_argument("--batch", action="append")
    p.add_argument("--all", action="store_true")
    p.add_argument("--waive", action="append", metavar="REASON:KEY")
    p.set_defaults(func=cmd_plan)

    p = sub.add_parser("run", help="pack, upload, verify; with --approval: stub and remove")
    p.add_argument("--batch", action="append")
    p.add_argument("--approval", metavar="FILE")
    p.add_argument("--until", choices=STEPS)
    p.add_argument("--deep", choices=("none", "sample", "all"), default="sample")
    p.set_defaults(func=cmd_run)

    p = sub.add_parser("status", help="state of every batch the tool knows")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_status)

    p = sub.add_parser("where", help="find a path or SHA-256 in the stub indexes (offline)")
    p.add_argument("query")
    p.add_argument("--glob", action="store_true")
    p.add_argument("--limit", type=int, default=200)
    p.set_defaults(func=cmd_where)

    p = sub.add_parser("restore", help="restore files of an offloaded batch")
    p.add_argument("--batch", required=True)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--path")
    g.add_argument("--prefix")
    g.add_argument("--all", action="store_true")
    p.add_argument("--dest")
    p.add_argument("--in-place", action="store_true")
    p.add_argument("--yes-cost", action="store_true")
    p.set_defaults(func=cmd_restore)

    p = sub.add_parser("pin", help="put a file back in place for good")
    p.add_argument("path")
    p.add_argument("--yes-cost", action="store_true")
    p.set_defaults(func=cmd_pin)

    p = sub.add_parser("audit", help="--local stub hashes, --citations, --remote objects+bucket")
    g = p.add_mutually_exclusive_group(required=True)
    g.add_argument("--local", action="store_true")
    g.add_argument("--citations", action="store_true")
    g.add_argument("--remote", action="store_true")
    p.add_argument("--include-test", action="store_true",
                   help="with --remote: also the wave-0 test objects (DEPLOY.md, 0.13)")
    p.set_defaults(func=cmd_audit)

    p = sub.add_parser("drill", help="read back and decrypt sampled parts")
    p.add_argument("--seed", type=int)
    p.set_defaults(func=cmd_drill)

    p = sub.add_parser("gc-report", help="print (never run) deletes for the owner")
    p.set_defaults(func=cmd_gc_report)

    p = sub.add_parser("regen", help="map an object the owner restored to its new generation")
    p.add_argument("--object", required=True, metavar="NAME")
    p.add_argument("--old", required=True, metavar="GENERATION")
    p.add_argument("--approval", metavar="FILE")
    p.set_defaults(func=cmd_regen)

    p = sub.add_parser("selftest", help="synthetic batch, shells; --remote: wave-0 objects")
    p.add_argument("--remote", action="store_true")
    p.set_defaults(func=cmd_selftest)

    def inner(name, fn, batch=True):
        q = sub.add_parser(name)
        if batch:
            q.add_argument("--batch", required=True)
        q.add_argument("--internal-lock-fd", type=int)
        q.add_argument("--result")
        q.set_defaults(func=fn, inner=True)
        return q

    q = inner("_citations", cmd_inner_citations, batch=False)
    q.add_argument("--names", required=True)
    q.add_argument("--out", required=True)
    q = inner("_plan", cmd_inner_plan)
    q.add_argument("--citations", required=True)
    q.add_argument("--plan-dir", required=True)
    q.add_argument("--waive", action="append")
    q = inner("_pack", cmd_inner_pack)
    q.add_argument("--part", type=int, required=True)
    q = inner("_deep", cmd_inner_deep)
    q.add_argument("--part", type=int, required=True)
    inner("_remove", cmd_inner_remove)
    q = inner("_restore", cmd_inner_restore)
    q.add_argument("--path")
    q.add_argument("--prefix")
    q.add_argument("--all", action="store_true")
    q.add_argument("--dest")
    q.add_argument("--in-place", action="store_true")
    return ap


def main(argv: list[str] | None = None) -> int:
    ap = build_parser()
    args = ap.parse_args(argv)
    if args.version:
        say(TOOL_ID)
        return 0
    if not args.cmd:
        ap.print_help()
        return 2
    try:
        cfg = Config(args.config or default_config_path())
        rc = args.func(cfg, args)
    except HeavyNotRun as e:
        print(f"archive-offload: {e}", file=sys.stderr)
        return 1
    except Fail as e:
        print(f"archive-offload: {e}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("archive-offload: interrupted; run again to continue", file=sys.stderr)
        return 130
    return rc if rc in (0, 1, 2, 3) else 1


if __name__ == "__main__":
    sys.exit(main())

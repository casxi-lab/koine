"""Bundles on the volume: the current one, two previous ones and the upload in progress.

Layout under the data directory (the volume):
    bundles/<id>/          a complete bundle, never changed after it is renamed into place;
                           `<file>.gz` beside each larger file, `.atlas-meta.json` for the upload
    state.json             {"current": id, "previous": [newest first]}, replaced atomically
    pusher-status.json     the pusher's last report of consecutive failures, replaced atomically
    staging/<random>/      the upload being unpacked; cleared at start
    inbound.sqlite3        not this module's: the run table (inbound.py)

A switch is one rename of state.json, so a reader sees either the old bundle or the new one,
never a mix inside a file. Bundles that state.json no longer names are removed after the
switch; at start, bundle directories it does not name (an interrupted switch) are removed too.
Everything here is generated from the sources: losing the volume costs a re-push.
"""

import gzip
import json
import os
import re
import shutil
import sys
import tempfile
import threading
import time
from pathlib import Path

from .bundle import CHUNK, MANIFEST, SCHEMA, Refused, unpack

KEEP_PREVIOUS = 2
META = ".atlas-meta.json"
PUSHER_STATUS = "pusher-status.json"
ISO_TIME = re.compile(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ")
MAX_ERROR = 500
GZIP_MIN = 1024


def now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def check_pusher_status(value):
    """The pusher's report: {"failures": n, "since": time of the first failure, "lastError": text}."""
    if not isinstance(value, dict) or set(value) - {"failures", "since", "lastError"} or "failures" not in value:
        raise Refused(400, "a status report has failures and optionally since and lastError")
    failures = value["failures"]
    if type(failures) is not int or not 0 <= failures <= 1_000_000:
        raise Refused(400, "failures is a count")
    since = value.get("since")
    if since is not None and not (isinstance(since, str) and ISO_TIME.fullmatch(since)):
        raise Refused(400, "since is a UTC time like 2026-11-15T13:44:42Z")
    error = value.get("lastError")
    if error is not None and not (isinstance(error, str) and len(error) <= MAX_ERROR and error.isprintable()):
        raise Refused(400, f"lastError is one printable line of at most {MAX_ERROR} characters")
    return {"failures": failures, "since": since, "lastError": error}


def _write_json(root, path, value):
    fd, tmp = tempfile.mkstemp(dir=root, prefix=".write-")
    try:
        with os.fdopen(fd, "w") as out:
            json.dump(value, out)
            out.flush()
            os.fsync(out.fileno())
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise
    _fsync_dir(root)


def _fsync_dir(path):
    fd = os.open(path, os.O_RDONLY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


class Bundle:
    """One stored bundle, read once into memory: its files, their hashes and the upload metadata."""

    def __init__(self, path):
        self.path = Path(path)
        self.id = self.path.name
        self.meta = json.loads((self.path / META).read_text())
        self.files = {name: (size, sha) for name, (size, sha) in self.meta["files"].items()}
        self.files[MANIFEST] = (self.meta["manifestBytes"], self.meta["manifestSha256"])
        self.gzipped = set(self.meta.get("gzipped", []))

    def summary(self):
        m = self.meta
        return {"id": self.id, "uploadedAt": m["uploadedAt"], "generator": m.get("generator"),
                "generatedAt": m.get("generatedAt"), "buildHead": m.get("buildHead"),
                "repos": m.get("repos", []), "files": len(m["files"]),
                "bytes": sum(size for size, _ in m["files"].values()), "compressedBytes": m["compressedBytes"]}


class Store:
    """The bundles and the pusher's report. `on_change`, when set, is called without arguments after another
    bundle became current or a report was stored, on the thread that did it; an error in it is only logged."""

    def __init__(self, root, schema=SCHEMA, keep=KEEP_PREVIOUS, limits=None):
        self.root = Path(root)
        self.on_change = None
        self.schema, self.keep, self.limits = schema, keep, limits or {}
        self.bundles = self.root / "bundles"
        self.staging = self.root / "staging"
        self.state_file = self.root / "state.json"
        self.status_file = self.root / PUSHER_STATUS
        for d in (self.bundles, self.staging):
            d.mkdir(parents=True, exist_ok=True)
        for leftover in self.staging.iterdir():
            shutil.rmtree(leftover, ignore_errors=True)
        self.lock = threading.Lock()  # one upload or activation at a time
        self.status_lock = threading.Lock()
        try:
            raw = json.loads(self.status_file.read_text())
            received = raw.pop("receivedAt", None)
            self._pusher = {**check_pusher_status(raw), "receivedAt": received}
        except (OSError, ValueError, AttributeError, Refused):
            self._pusher = None
        state = self._read_state()
        named = [i for i in [state.get("current"), *state.get("previous", [])] if i]
        loaded = {}
        for i in named:
            try:
                loaded[i] = Bundle(self.bundles / i)
            except (OSError, ValueError, KeyError):
                pass
        current = state.get("current")
        self._current = loaded.get(current)
        self._previous = [loaded[i] for i in state.get("previous", []) if i in loaded and i != current]
        for d in self.bundles.iterdir():
            if d.name not in loaded:
                shutil.rmtree(d, ignore_errors=True)
        if [b.id for b in self.kept()] != named:
            self._write_state()

    # Reading ------------------------------------------------------------------------------

    def current(self):
        return self._current

    def kept(self):
        return ([self._current] if self._current else []) + self._previous

    def info(self):
        return {"current": self._current.summary() if self._current else None,
                "previous": [b.summary() for b in self._previous], "pusher": self._pusher}

    def pusher_status(self):
        return self._pusher

    def _read_state(self):
        try:
            state = json.loads(self.state_file.read_text())
            return state if isinstance(state, dict) else {}
        except (OSError, ValueError):
            return {}

    def _write_state(self):
        _write_json(self.root, self.state_file, {"current": self._current.id if self._current else None,
                                                 "previous": [b.id for b in self._previous]})

    def set_pusher_status(self, value):
        status = {**check_pusher_status(value), "receivedAt": now_iso()}
        with self.status_lock:
            _write_json(self.root, self.status_file, status)
            self._pusher = status
        self._changed()
        return status

    def _changed(self):
        if self.on_change is None:
            return
        try:
            self.on_change()
        except Exception as e:  # what changed is stored, and stays so
            print(f"{now_iso()} the notice of a change failed ({type(e).__name__})", file=sys.stderr, flush=True)

    # Writing ------------------------------------------------------------------------------

    def _acquire(self):
        if not self.lock.acquire(blocking=False):
            raise Refused(503, "another upload is in progress")

    def receive(self, stream, length, generator=None):
        """Store an uploaded bundle and make it current. Returns (stored, result).

        `stored` is False when the bundle and its generator equal the current ones (nothing changes).
        """
        self._acquire()
        try:
            work = Path(tempfile.mkdtemp(dir=self.staging))
            try:
                manifest, manifest_sha = unpack(stream, length, work, self.schema, **self.limits)
                cur = self._current
                if cur and cur.files[MANIFEST][1] == manifest_sha and cur.meta.get("generator") == generator:
                    return False, {"unchanged": cur.id}
                gzipped = [name for name, (size, _) in sorted(manifest["files"].items())
                           if size >= GZIP_MIN and _compress(work / name)]
                meta = {"uploadedAt": now_iso(), "generator": generator, "compressedBytes": length,
                        "manifestBytes": (work / MANIFEST).stat().st_size, "manifestSha256": manifest_sha,
                        "files": {n: list(v) for n, v in manifest["files"].items()}, "gzipped": gzipped,
                        **{k: manifest[k] for k in ("generatedAt", "buildHead", "repos") if k in manifest}}
                (work / META).write_text(json.dumps(meta, ensure_ascii=False))
                bundle_id = self._new_id(manifest_sha)
                os.replace(work, self.bundles / bundle_id)
                _fsync_dir(self.bundles)
            finally:
                shutil.rmtree(work, ignore_errors=True)
            bundle = Bundle(self.bundles / bundle_id)
            self._switch(bundle)
            return True, {"stored": bundle_id}
        finally:
            self.lock.release()

    def activate(self, bundle_id):
        """Make a kept previous bundle current again."""
        self._acquire()
        try:
            if self._current and self._current.id == bundle_id:
                return {"unchanged": bundle_id}
            for b in self._previous:
                if b.id == bundle_id:
                    self._switch(b)
                    return {"activated": bundle_id}
            raise Refused(404, f"no kept bundle {bundle_id!r}")
        finally:
            self.lock.release()

    def _new_id(self, manifest_sha):
        stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
        bundle_id, n = f"{stamp}-{manifest_sha[:12]}", 1
        while (self.bundles / bundle_id).exists():
            n += 1
            bundle_id = f"{stamp}-{manifest_sha[:12]}-{n}"
        return bundle_id

    def _switch(self, bundle):
        """Make `bundle` current, keep the previous ones up to `keep`, then delete the rest."""
        old = self._current, self._previous
        previous = [b for b in self.kept() if b.id != bundle.id]
        self._current, self._previous = bundle, previous[: self.keep]
        try:
            self._write_state()
        except BaseException:
            self._current, self._previous = old
            raise
        finally:  # of a failed switch too: a reader may have seen the new bundle meanwhile
            self._changed()
        for b in previous[self.keep:]:
            shutil.rmtree(b.path, ignore_errors=True)


def _compress(path):
    """Write `<path>.gz` if it is smaller than the file; return whether it was kept."""
    target = path.with_name(path.name + ".gz")
    with open(path, "rb") as src, open(target, "xb") as raw:
        with gzip.GzipFile(filename="", mode="wb", fileobj=raw, compresslevel=6, mtime=0) as gz:
            shutil.copyfileobj(src, gz, CHUNK)
        raw.flush()
        os.fsync(raw.fileno())
    if target.stat().st_size >= path.stat().st_size:
        target.unlink()
        return False
    return True

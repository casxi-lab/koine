"""Bundles on the volume: the current one, some older ones and the upload in progress.

Layout under the data directory (the volume):
    bundles/<id>/          a complete bundle; `<file>.gz` beside each larger file, `.atlas-meta.json` for the
                           upload. A file that is the same in several bundles is one file with several names
                           (hard links; copies where there can be none), so none is ever changed in place: a new
                           one takes its name
    state.json             {"current": id, "previous": [the last one before it first], "seq": n}, replaced atomically
    pusher-status.json     the pusher's last report of consecutive failures, replaced atomically
    staging/<random>/      the upload that is not whole yet; cleared at start
    inbound.sqlite3        not this module's: the run table (inbound.py)

An upload is the whole bundle in one request (`receive`), or what of it is not the same as in the
current one, in one request or more (`receive_part`). Either way the new bundle is made whole in
staging, moved into place, and current by one rename of state.json, so a reader sees either the old
bundle or the new one, never a mix. `seq` numbers the switches, those back to an older bundle too: a
part names the bundle it is made from and the number its own is to have, so one that comes late,
twice or in the wrong order changes nothing. Of the older bundles stay the two that were current
before and the first upload of each of the last two periods of six hours that have one; the others
are removed after the switch, and at start the directories state.json does not name (an interrupted
switch). Everything here is generated from the sources: losing the volume costs a re-push.
"""

import calendar
import contextlib
import gzip
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import threading
import time
import zlib
from pathlib import Path

from . import patch, turns
from .bundle import (CHUNK, MANIFEST, MAX_FILES, MAX_PART, MAX_UNPACKED, PATCH, SCHEMA, Refused, is_json_start, parse_manifest, reading,
                     unpack)

KEEP_PREVIOUS = 2
KEEP_PERIODS, PERIOD = 2, 6 * 3600  # seconds; the periods begin at 0, 6, 12 and 18 o'clock UTC
EVERY = 0  # seconds the pusher is to leave between two uploads in parts: an open page goes over to each bundle by itself
META = ".atlas-meta.json"
PUSHER_STATUS = "pusher-status.json"
STAMP = "%Y-%m-%dT%H:%M:%SZ"
ISO_TIME = re.compile(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ")
MAX_ERROR = 500
GZIP_MIN = 1024
GZIP_LARGE = 1 << 20  # above it the fast level: the slow one takes four times as long for a fifth less
STEPS = 8 << 20  # bytes of patches kept in memory for the pages
PIECE = 4 << 20  # bytes of a new file that are flushed at once; fewer cost more flushes, more keep a delivery waiting longer
PIECE = int(os.environ.get("ATLAS_TRY_PIECE", 4)) << 20  # TEMPORARY


def now_iso(at=None):
    return time.strftime(STAMP, time.gmtime(at))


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


def _write(path, data):
    with open(path, "wb") as out:
        out.write(data)
        out.flush()
        os.fsync(out.fileno())


def _name(old, new):
    """Give the file `old` the name `new` too; where that cannot be, as on a file system without hard links, make a copy of it."""
    try:
        os.link(old, new)
    except FileNotFoundError:
        raise
    except OSError:
        new.unlink(missing_ok=True)  # never written into: it may be `old` by now
        with open(old, "rb") as src, open(new, "xb") as out:
            shutil.copyfileobj(src, out, CHUNK)
            out.flush()
            os.fsync(out.fileno())


def _fsync_tree(path):
    for d in (path / "docs", path):
        if d.is_dir():
            _fsync_dir(d)


def _fsync_dir(path):
    fd = os.open(path, os.O_RDONLY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


class Bundle:
    """One stored bundle, read once into memory: its files, their hashes and the upload metadata (`seq`: the number of the
    switch that made it current last, None of an older server's)."""

    def __init__(self, path):
        self.path = Path(path)
        self.id = self.path.name
        self.meta = json.loads((self.path / META).read_text())
        self.files = {name: (size, sha) for name, (size, sha) in self.meta["files"].items()}
        self.files[MANIFEST] = (self.meta["manifestBytes"], self.meta["manifestSha256"])
        self.gzipped = set(self.meta.get("gzipped", []))

    def sha(self, name):
        """The SHA-256 its manifest gives a file, None for one it does not have."""
        return self.files.get(name, (0, None))[1]

    def period(self):
        return calendar.timegm(time.strptime(self.meta["uploadedAt"], STAMP)) // PERIOD

    def summary(self):
        m = self.meta
        return {"id": self.id, "manifest": m["manifestSha256"], "uploadedAt": m["uploadedAt"], "generator": m.get("generator"),
                "generatedAt": m.get("generatedAt"), "buildHead": m.get("buildHead"),
                "repos": m.get("repos", []), "files": len(m["files"]),
                "bytes": sum(size for size, _ in m["files"].values()), "compressedBytes": m["compressedBytes"]}


class Steps:
    """The patches the last uploads brought, compressed, for the pages that hold the file from before one: by the file and the
    SHA-256 of what it was. The oldest go when they take more than STEPS bytes."""

    def __init__(self):
        self.kept, self.size = {}, 0

    def add(self, name, old, step):
        """`step`: b"" when it was too large to keep (_Copied)."""
        self.size -= len(self.kept.pop((name, old), b""))
        if not 0 < len(step) <= STEPS:
            return
        self.size += len(step)
        self.kept[name, old] = step
        while self.size > STEPS:
            self.size -= len(self.kept.pop(next(iter(self.kept))))

    def get(self, name, old):
        return self.kept.get((name, old))


class _Copied:
    """Reads on from `file` and keeps what is read, compressed: `line`, which was read before, and the rest; b"" when it is
    more than STEPS."""

    def __init__(self, line, file):
        self.file, self.out, self.kept = file, zlib.compressobj(6, zlib.DEFLATED, 31), bytearray()
        self.keep(line)

    def keep(self, data):
        if self.out is not None:
            self.kept += self.out.compress(data)
            if len(self.kept) > STEPS:
                self.out, self.kept = None, bytearray()

    def read(self, n):
        data = self.file.read(n)
        self.keep(data)
        return data

    def step(self):
        return bytes(self.kept + self.out.flush()) if self.out is not None else b""


class _Flushed:
    """An open file that goes to the disk a piece at a time, each when it is this one's turn (turns.py)."""

    def __init__(self, file, turn):
        self.file, self.turn, self.new = file, turn, 0

    def write(self, data):
        """`data` has PIECE bytes at most, so there are never two pieces to flush."""
        self.file.write(data)
        self.new += len(data)
        if self.new >= PIECE:
            self.flush()

    def flush(self):
        self.turn.after()
        self.file.flush()
        os.fsync(self.file.fileno())
        self.new = 0


@contextlib.contextmanager
def _flushed(path, turn):
    """A new file at `path` to write in the block, all of it on the disk after that."""
    with open(path, "xb") as out:
        file = _Flushed(out, turn)
        yield file
        file.flush()


class _Written:
    """What a new file is written through: the file, its compressed copy, and the digest of it."""

    def __init__(self, out, beside, size):
        self.out, self.beside, self.packed = out, beside, zlib.compressobj(_level(size), zlib.DEFLATED, 31)
        self.digest, self.size, self.first, self.gzipped = hashlib.sha256(), 0, b"", False

    def write(self, data):
        self.first = self.first or bytes(data[:1])
        self.size += len(data)
        whole = memoryview(data)
        for at in range(0, len(whole), PIECE):
            piece = whole[at:at + PIECE]
            self.digest.update(piece)
            self.out.write(piece)
            self.beside.write(self.packed.compress(piece))

    def end(self):
        self.beside.write(self.packed.flush())


@contextlib.contextmanager
def _new_file(path, listed, turn):
    """A new file at `path`, to be written in the block, and its compressed copy at once, so that it need not be read again;
    `gzipped` says afterwards whether that is kept. Nothing of the two stays when they are not what the manifest says
    (`listed`: size and SHA-256), a 422, or when anything raises."""
    path.parent.mkdir(exist_ok=True)
    beside = path.with_name(path.name + ".gz")
    try:
        with _flushed(path, turn) as out, _flushed(beside, turn) as packed:
            file = _Written(out, packed, listed[0])
            yield file
            file.end()
        if (file.size, file.digest.hexdigest()) != listed:
            raise Refused(422, f"{path.name} does not match its size and SHA-256 in the manifest")
        file.gzipped = file.size >= GZIP_MIN and beside.stat().st_size < file.size
        if not file.gzipped:
            beside.unlink()
    except BaseException:
        path.unlink(missing_ok=True)
        beside.unlink(missing_ok=True)
        raise


class _Part:
    """An upload that is not whole yet, in the directory `path`. `of`: what it is of, its manifest's SHA-256, its generator, the
    bundle it is made from and its number. `files`: those that are there and right, and whether each has a compressed copy."""

    def __init__(self, of, path):
        self.of, self.path, self.files, self.steps = of, path, {}, Steps()


class Store:
    """The bundles and the pusher's report. `on_change`, when set, is called without arguments after another
    bundle became current or a report was stored, on the thread that did it; an error in it is only logged.
    `now`: the time of day in seconds. `turn`: the turns.Turns of those who write to the same volume."""

    def __init__(self, root, schema=SCHEMA, keep=KEEP_PREVIOUS, limits=None, now=time.time, turn=None):
        self.root, self.turn = Path(root), turn or turns.Turns()
        self.on_change = None
        self.schema, self.keep, self.limits, self.now = schema, keep, limits or {}, now
        self.bundles = self.root / "bundles"
        self.staging = self.root / "staging"
        self.state_file = self.root / "state.json"
        self.status_file = self.root / PUSHER_STATUS
        for d in (self.bundles, self.staging):
            d.mkdir(parents=True, exist_ok=True)
        self._part, self.steps = None, Steps()
        self._clear()
        self.mended = set()  # the SHA-256 of files that were not right on the volume, and are now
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
        # The two are one attribute, so that a page that reads them sees no bundle missing in the middle of a switch.
        self._held = loaded.get(current), [loaded[i] for i in state.get("previous", []) if i in loaded and i != current]
        # An older server writes a state without `seq`: on from the last number a bundle has.
        self.seq = max([state.get("seq") or 0, *(b.meta.get("seq") or 0 for b in loaded.values())])
        for d in self.bundles.iterdir():
            if d.name not in loaded:
                shutil.rmtree(d, ignore_errors=True)
        if [b.id for b in self.kept()] != named or state.get("seq") != self.seq:
            try:
                self._write_state()
            except OSError as e:  # a full volume: the next switch writes it
                print(f"{now_iso()} state.json is not written ({e.strerror or e})", file=sys.stderr, flush=True)

    # Reading ------------------------------------------------------------------------------

    def current(self):
        return self._held[0]

    def kept(self):
        current, previous = self._held
        return ([current] if current else []) + previous

    def info(self):
        current, previous = self._held
        volume = shutil.disk_usage(self.root)
        return {"current": current.summary() if current else None, "previous": [b.summary() for b in previous], "seq": self.seq,
                "patch": {"every": EVERY}, "volume": {"bytes": volume.total, "free": volume.free}, "pusher": self._pusher}

    def pusher_status(self):
        return self._pusher

    def _read_state(self):
        try:
            state = json.loads(self.state_file.read_text())
            return state if isinstance(state, dict) else {}
        except (OSError, ValueError):
            return {}

    def _write_state(self):
        current, previous = self._held
        _write_json(self.root, self.state_file, {"current": current.id if current else None,
                                                 "previous": [b.id for b in previous], "seq": self.seq})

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

    @contextlib.contextmanager
    def _one(self):
        if not self.lock.acquire(blocking=False):
            raise Refused(503, "another upload is in progress")
        try:
            yield
        finally:
            self.lock.release()

    def _clear(self):
        """Forget the upload that is not whole: staging holds one at most."""
        self._part = None
        for leftover in self.staging.iterdir():
            shutil.rmtree(leftover, ignore_errors=True)

    def receive(self, stream, length, generator=None):
        """Store an uploaded bundle and make it current. Returns (stored, result).

        `stored` is False when the bundle and its generator equal the current ones (nothing changes).
        """
        with self._one():
            self._clear()
            try:
                work = Path(tempfile.mkdtemp(dir=self.staging))
                manifest, manifest_sha = unpack(stream, length, work, self.schema, new=lambda path: _flushed(path, self.turn), **self.limits)
                cur = self.current()
                if cur and cur.sha(MANIFEST) == manifest_sha and cur.meta.get("generator") == generator:
                    return False, {"unchanged": cur.id}
                gzipped = [name for name, (size, _) in sorted(manifest["files"].items())
                           if size >= GZIP_MIN and _compress(work / name, self.turn)]
                return True, {"stored": self._put(work, manifest, manifest_sha, gzipped, generator)}
            finally:
                self._clear()

    def receive_part(self, stream, length, base, seq, generator=None):
        """Take of a new bundle what one request brings: its manifest, and of its files some that are not the same in the
        current bundle, each whole or as a patch of the one there (patch.py). `base`: the SHA-256 of the current bundle's
        manifest, None without a bundle; `seq`: the number the new one is to have, one more than the current. Returns (status,
        result, how many files came whole, how many as a patch):

        - 201: every file is there, and the bundle is current;
        - 202: `missing` names the files that are not there yet. What came stays for the requests that bring them, until one is
          of another bundle or the server starts anew;
        - 200: the bundle is the current one already (`unchanged`). When it says so itself, by `base` and the current number as
          `seq`, its files take the place of those on the volume, in every bundle that has them (`mended`): they were not right
          (`digests`).

        Raises Refused: 409 with the SHA-256 of each current file when `base` or `seq` is another; 422 with `files`, those that
        did not come out right, and `missing`."""
        with self._one():
            try:
                return self._receive_part(stream, length, base, seq, generator)
            except (ConnectionError, TimeoutError):
                raise  # the sender: what came stays
            except OSError:
                self._clear()  # the volume is full: give back what the upload took of it
                raise

    def _receive_part(self, stream, length, base, seq, generator):
        max_files, max_unpacked = self.limits.get("max_files", MAX_FILES), self.limits.get("max_unpacked", MAX_UNPACKED)
        with reading(stream, length, MAX_PART, max_unpacked, max_files, patches=True) as members:
            name, _, file = next(members, (None, 0, None))
            if name != MANIFEST:
                raise Refused(400, "the upload does not begin with manifest.json")
            data = file.read()
            manifest, sha = parse_manifest(data, self.schema, max_files, max_unpacked), hashlib.sha256(data).hexdigest()
            files, cur = manifest["files"], self.current()
            has = cur.sha(MANIFEST) if cur else None
            same = cur is not None and has == sha and cur.meta.get("generator") == generator
            before = same and (base, seq) != (has, self.seq)  # it came already: only looked through
            if not same and (base, seq) != (has, self.seq + 1):
                raise Refused(409, f"the upload is not made from the current bundle, or is not number {self.seq + 1}",
                              files={name: cur.sha(name) for name in cur.meta["files"]} if cur else {})
            if not before and (self._part is None or self._part.of != (sha, generator, base, seq)):
                self._clear()
                self._part = _Part((sha, generator, base, seq), Path(tempfile.mkdtemp(dir=self.staging)))
            part, came, wrong = self._part, {}, []
            for member, size, file in members:
                name = member.removesuffix(PATCH)
                if name in came:
                    raise Refused(400, f"{name} comes whole and as a patch")
                if name not in files:
                    raise Refused(422, f"{name} is not in the manifest")
                if size > files[name][0]:
                    raise Refused(413, f"{member} is larger than the file in the manifest")
                came[name] = member != name
                if before or name in part.files:
                    continue  # an earlier request brought it
                try:
                    if came[name]:
                        self._patched(part, name, files[name], file, size, cur)
                    else:
                        self._whole(part, name, files[name], file)
                except Refused as e:
                    if e.status != 422:
                        raise
                    wrong.append(name)
        if before:
            return 200, {"unchanged": cur.id}, 0, 0
        counts = len(came) - sum(came.values()), sum(came.values())
        if not same:
            self._link(part, files, cur)
        missing = [name for name in files if name not in part.files] if not same else []
        if wrong:
            raise Refused(422, f"{', '.join(wrong[:5])}: not what the manifest says", files=wrong, missing=missing)
        if missing:
            return 202, {"missing": missing}, *counts
        _write(part.path / MANIFEST, data)
        if same:
            self._mend(part, {files[name][1]: name for name in part.files} | {sha: MANIFEST})
            self._clear()
            return 200, {"unchanged": cur.id, "mended": sorted(came)}, *counts
        self._part = None
        for (name, old), step in part.steps.kept.items():
            self.steps.add(name, old, step)  # before a page can hear of the bundle
        gzipped = sorted(name for name, gzipped in part.files.items() if gzipped)
        return 201, {"stored": self._put(part.path, manifest, sha, gzipped, generator)}, *counts

    def _whole(self, part, name, listed, file):
        with _new_file(part.path / name, listed, self.turn) as out:
            shutil.copyfileobj(file, out, CHUNK)
            if not is_json_start(out.first):
                raise Refused(400, f"{name} is not JSON")
        part.files[name] = out.gzipped

    def _patched(self, part, name, listed, file, size, cur):
        """Make the file `name` of the patch `file` of `size` bytes and of the current bundle's file, a piece at a time."""
        line = file.readline(patch.MAX_HEAD + 1)
        head = patch.head(line)
        if head.file != name or size != len(line) + head.text:
            raise Refused(400, f"the patch of {name} is of another file, or of another size than its head says")
        if head.new[0] != listed[0]:
            raise Refused(413, f"the patch of {name} makes {head.new[0]} bytes, not those of the manifest")
        if head.new != listed or cur is None or cur.files.get(name) != head.old:
            raise Refused(422, f"the patch of {name} is between other files")
        try:
            old = open(cur.path / name, "rb")
        except FileNotFoundError:
            raise Refused(422, f"the stored {name} is gone") from None
        copied = _Copied(line, file)
        with old, _new_file(part.path / name, listed, self.turn) as out:
            patch.apply(head, old, copied, out)
        part.files[name] = out.gzipped
        part.steps.add(name, head.old[1], copied.step())

    @staticmethod
    def _link(part, files, cur):
        """Take what is the same in the current bundle from there, with its compressed copy. A file that is gone from the volume
        is not taken, and so is missing."""
        for name, listed in files.items():
            if name in part.files or cur is None or cur.files.get(name) != listed:
                continue
            both = [name, name + ".gz"] if name in cur.gzipped else [name]
            (part.path / name).parent.mkdir(exist_ok=True)
            try:
                for one in both:
                    _name(cur.path / one, part.path / one)
            except FileNotFoundError:
                (part.path / name).unlink(missing_ok=True)
            else:
                part.files[name] = len(both) == 2

    def _mend(self, part, there):
        """Put files of `part` (`there`: their names by SHA-256) in the place of those of the same content in every bundle that is
        kept. Each gets a new file under its name: a page that reads the old one reads on."""
        for b in self.kept():
            for name in b.files:
                source = there.get(b.sha(name))
                if source is None:
                    continue
                for end in ("", ".gz") if name in b.gzipped and part.files.get(source) else ("",):
                    _name(part.path / (source + end), part.path / ".link")
                    (b.path / name).parent.mkdir(exist_ok=True)
                    os.replace(part.path / ".link", b.path / (name + end))
            _fsync_tree(b.path)
        self.mended |= there.keys()

    def _put(self, work, manifest, manifest_sha, gzipped, generator):
        """Name the bundle in `work`, which is whole, move it into place and make it current; returns its id."""
        packed = {name: (work / (name + ".gz")).stat().st_size for name in gzipped}
        meta = {"uploadedAt": now_iso(self.now()), "seq": self.seq + 1, "generator": generator,
                "compressedBytes": sum(packed.get(name, size) for name, (size, _) in manifest["files"].items()),
                "manifestBytes": (work / MANIFEST).stat().st_size, "manifestSha256": manifest_sha,
                "files": {n: list(v) for n, v in manifest["files"].items()}, "gzipped": gzipped,
                **{k: manifest[k] for k in ("generatedAt", "buildHead", "repos") if k in manifest}}
        _write(work / META, json.dumps(meta, ensure_ascii=False).encode())
        _fsync_tree(work)
        path = self.bundles / self._new_id(manifest_sha)
        try:
            os.replace(work, path)
            _fsync_dir(self.bundles)
            self._switch(Bundle(path))
        except BaseException:
            shutil.rmtree(path, ignore_errors=True)
            raise
        return path.name

    def activate(self, bundle_id):
        """Make a kept previous bundle current again. One with a file that is not right any more is refused, with its name."""
        with self._one():
            current, previous = self._held
            if current and current.id == bundle_id:
                return {"unchanged": bundle_id}
            for b in previous:
                if b.id == bundle_id:
                    wrong = [name for name, sha in _digests(b).items() if sha != b.sha(name)]
                    if wrong:
                        raise Refused(422, f"the volume does not have {bundle_id} as it was uploaded: {', '.join(wrong[:5])}", files=wrong)
                    meta = {**b.meta, "seq": self.seq + 1}
                    _write_json(b.path, b.path / META, meta)
                    b.meta = meta
                    self._switch(b)
                    return {"activated": bundle_id}
            raise Refused(404, f"no kept bundle {bundle_id!r}")

    def digests(self, base):
        """The SHA-256 of each file of the current bundle as the volume has it now, its manifest's too, None for one that cannot
        be read or whose compressed copy holds something else; a 409 when its manifest is not `base`."""
        with self._one():
            cur = self.current()
            if cur is None or cur.sha(MANIFEST) != base:
                raise Refused(409, "the current bundle is another")
            return _digests(cur)

    def _new_id(self, manifest_sha):
        stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime(self.now()))
        bundle_id, n = f"{stamp}-{manifest_sha[:12]}", 1
        while (self.bundles / bundle_id).exists():
            n += 1
            bundle_id = f"{stamp}-{manifest_sha[:12]}-{n}"
        return bundle_id

    def _switch(self, bundle):
        """Make `bundle` current, as the next number; keep of the others the last `keep`, and of the last periods with an upload
        the first upload of each; then delete the rest."""
        held, seq = self._held, self.seq
        others = [b for b in self.kept() if b.id != bundle.id]
        first = {b.period(): b.id for b in sorted([bundle, *others], key=lambda b: b.meta["uploadedAt"], reverse=True)}
        stay = {b.id for b in others[:self.keep]} | {first[period] for period in sorted(first)[-KEEP_PERIODS:]}
        self._held, self.seq = (bundle, [b for b in others if b.id in stay]), seq + 1
        try:
            self._write_state()
        except BaseException:
            # When state.json is the new one already, only its flush failed: a start would go by it, so this goes on by it too.
            if self._read_state().get("seq") != self.seq:
                self._held, self.seq = held, seq
                raise
        finally:  # of a failed switch too: a reader may have seen the new bundle meanwhile
            self._changed()
        for b in others:
            if b.id not in stay:
                shutil.rmtree(b.path, ignore_errors=True)


def _digest(path, opened=open):
    """The SHA-256 of a file, or None when it cannot be read."""
    digest = hashlib.sha256()
    try:
        with opened(path, "rb") as f:
            while chunk := f.read(CHUNK):
                digest.update(chunk)
    except (OSError, EOFError, zlib.error):
        return None
    return digest.hexdigest()


def _digests(b):
    """What `Store.digests` says of the bundle `b`."""
    out = {}
    for name in b.files:
        sha = _digest(b.path / name)
        right = name not in b.gzipped or _digest(b.path / (name + ".gz"), gzip.open) == sha
        out[name] = sha if right else None
    return out


def _level(size):
    return 1 if size > GZIP_LARGE else 6


def _compress(path, turn):
    """Write `<path>.gz` if it is smaller than the file; return whether it was kept."""
    target = path.with_name(path.name + ".gz")
    with open(path, "rb") as src, _flushed(target, turn) as raw:
        with gzip.GzipFile(filename="", mode="wb", fileobj=raw, compresslevel=_level(path.stat().st_size), mtime=0) as gz:
            shutil.copyfileobj(src, gz, CHUNK)
    if target.stat().st_size >= path.stat().st_size:
        target.unlink()
        return False
    return True

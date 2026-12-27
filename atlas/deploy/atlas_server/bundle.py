"""The data bundle's rules, shared by the server and the pusher.

A bundle is what the extractor writes (`npm run sync`, extractor/write.ts):

    manifest.json        schema, generation time, repository heads, and the size and SHA-256
                         of every other file
    core.json, timeline.json, backlinks.json
    search.json          the search shards' manifest (an array of search documents in a bundle
                         written before the shards)
    docs/<shard>.json    document text in shards, and the search shards docs/search-<name>.json

An upload carries it as a gzip tar of regular files at exactly these paths, at most
MAX_COMPRESSED bytes on the wire and MAX_UNPACKED bytes of files. Every file must match its
size and SHA-256 in the manifest, and the manifest's schema must equal SCHEMA. Or it carries,
in requests of at most MAX_PART bytes each, what is not the same as in the bundle the server
has (store.py `receive_part`): the manifest first, then files at these paths and patches of
files at `<path>.patch` (patch.py).

The tar is read as a stream, and a member is checked when its header arrives, before its data is
read, so a gzip bomb gets no further than the limits. It is a plain ustar tar, whose headers are
512 bytes each: extended ones (pax, GNU), which may be of any size and say anything of the file
behind them, are refused (`reading`).
"""

import contextlib
import gzip
import hashlib
import io
import json
import os
import re
import tarfile
import zlib
from pathlib import Path

# shared/model.ts `Core.schema` and extractor/write.ts `Manifest.schema`; tests/test_bundle.py
# checks that they agree.
SCHEMA = 1
MAX_COMPRESSED = 128 << 20
MAX_PART = 64 << 20
MAX_UNPACKED = 512 << 20
MAX_FILES = 4096
MAX_MANIFEST = 1 << 20
MANIFEST = "manifest.json"
PATCH = ".patch"
REQUIRED = ("core.json", "timeline.json", "backlinks.json", "search.json")
# Shard names are `<group>-<n>`, lower case (extractor/sources/docs.ts shardGroupOf), and the search
# shards' `search-<name>` (extractor/search-shards.ts); no document shard's group starts with `search`.
PATH = re.compile(r"(?:core|timeline|backlinks|search)\.json|docs/[a-z0-9][a-z0-9-]{0,127}\.json")
SHA256 = re.compile(r"[0-9a-f]{64}")
HEAD = re.compile(r"[0-9a-f]{0,64}")
REPO_KEY = re.compile(r"[A-Za-z0-9._-]{1,64}")
CHUNK = 1 << 20
PIECE = 4 << 20  # bytes of a new file that are flushed at once; fewer cost more flushes, more keep a delivery waiting longer
BLOCK = tarfile.BLOCKSIZE
USTAR = b"ustar\x0000"  # the magic and version of a header, at byte 257; GNU tar has another


class Refused(Exception):
    """A bundle or request the server will not accept; status is the HTTP code to answer with, `more` what the answer
    says beside the message."""

    def __init__(self, status, message, **more):
        super().__init__(message)
        self.status, self.more = status, more


def is_data_path(name):
    """Whether `name` is a file of a bundle other than the manifest."""
    return isinstance(name, str) and PATH.fullmatch(name) is not None


def parse_manifest(data, schema=SCHEMA, max_files=MAX_FILES, max_unpacked=MAX_UNPACKED):
    """Check manifest.json and return it as a dict with `files` mapping name -> (bytes, sha256).

    The schema is checked first, so a manifest of another schema is a 409 whatever its shape.
    """
    if len(data) > MAX_MANIFEST:
        raise Refused(413, f"manifest.json is larger than {MAX_MANIFEST >> 20} MiB")
    try:
        m = json.loads(data)
    except (ValueError, RecursionError):
        raise Refused(400, "manifest.json is not JSON") from None
    if not isinstance(m, dict):
        raise Refused(400, "manifest.json is not an object")
    found = m.get("schema")
    if type(found) is not int:
        raise Refused(400, "manifest.json has no integer schema")
    if found != schema:
        raise Refused(409, f"bundle schema {found} does not match the server's schema {schema}")
    if m.get("fixture"):
        raise Refused(400, "a fixture bundle is never served")
    files = m.get("files")
    if not isinstance(files, list):
        raise Refused(400, "manifest.json has no file list")
    if len(files) > max_files:
        raise Refused(413, f"the manifest lists more than {max_files} files")
    listed = {}
    for f in files:
        if not isinstance(f, dict):
            raise Refused(400, "a manifest entry is not an object")
        name, size, sha = f.get("file"), f.get("bytes"), f.get("sha256")
        if not is_data_path(name):
            raise Refused(400, f"the manifest lists {name!r}, which is not a bundle path")
        if type(size) is not int or size < 0 or not isinstance(sha, str) or not SHA256.fullmatch(sha):
            raise Refused(400, f"the manifest entry for {name} needs integer bytes and a SHA-256")
        if name in listed:
            raise Refused(400, f"the manifest lists {name} twice")
        listed[name] = (size, sha)
    missing = [n for n in REQUIRED if n not in listed]
    if missing:
        raise Refused(400, f"the manifest does not list {', '.join(missing)}")
    if sum(size for size, _ in listed.values()) > max_unpacked:
        raise Refused(413, f"the bundle is larger than {max_unpacked >> 20} MiB unpacked")
    out = {"schema": found, "files": listed}
    generated = m.get("generatedAt")
    if generated is not None:
        if not isinstance(generated, str) or len(generated) > 64:
            raise Refused(400, "generatedAt is not a time")
        out["generatedAt"] = generated
    head = m.get("buildHead")
    if head is not None:
        if not isinstance(head, str) or not HEAD.fullmatch(head):
            raise Refused(400, "buildHead is not a commit")
        out["buildHead"] = head
    repos = m.get("repos")
    if repos is not None:
        if not isinstance(repos, list) or len(repos) > 64:
            raise Refused(400, "repos is not a short list")
        out["repos"] = []
        for r in repos:
            if not (isinstance(r, dict) and isinstance(r.get("key"), str) and REPO_KEY.fullmatch(r["key"])
                    and isinstance(r.get("head"), str) and HEAD.fullmatch(r["head"])
                    and isinstance(r.get("ref", ""), str) and len(r.get("ref", "")) <= 128):
                raise Refused(400, "a repos entry needs a key, a ref and a head")
            out["repos"].append({"key": r["key"], "ref": r.get("ref", ""), "head": r["head"]})
    return out


class _Body:
    """Exactly `length` bytes of a request body; a short body is a 400."""

    def __init__(self, raw, length):
        self.raw, self.remaining = raw, length

    def read(self, n=-1):
        if self.remaining <= 0:
            return b""
        n = self.remaining if n is None or n < 0 else min(n, self.remaining)
        data = self.raw.read(n)
        if not data:
            raise Refused(400, "the body ended before Content-Length")
        self.remaining -= len(data)
        return data

    def drain(self):
        """Read what is left and forget it."""
        with contextlib.suppress(Refused, OSError):
            while self.read(CHUNK):
                pass


class _File(io.RawIOBase):
    """The next `left` bytes of `raw`: one file of the tar."""

    def __init__(self, raw, left):
        self.raw, self.left = raw, left

    def readable(self):
        return True

    def readinto(self, buffer):
        data = self.raw.read(min(len(buffer), self.left))
        if self.left and not data:
            raise EOFError("it ends within a file")
        buffer[:len(data)] = data
        self.left -= len(data)
        return len(data)


@contextlib.contextmanager
def reading(stream, length, max_compressed, max_unpacked, max_files, patches=False):
    """The members of a gzip tar of `length` bytes from `stream`, checked as they come: an iterator of (name, size, file), which
    the block goes through to its end. `patches`: a file may also come as `<path>.patch`.

    The tar is gone through here and not by tarfile, which reads an extended header whole, however large, and lets it say another
    size than the file has: here a header is 512 bytes, and only a regular file's in plain ustar is taken. After a refusal the
    rest is read, so that the sender, who is still sending, gets the answer. Raises Refused; OSError (a full volume) passes
    through."""
    if length > max_compressed:
        raise Refused(413, f"the upload is larger than {max_compressed >> 20} MiB compressed")
    if length <= 0:
        raise Refused(400, "the upload is empty")
    body = _Body(stream, length)
    raw = gzip.GzipFile(fileobj=body, mode="rb")

    def members():
        seen, left = set(), max_unpacked
        while (block := raw.read(BLOCK)) not in (b"", bytes(BLOCK)):
            member = tarfile.TarInfo.frombuf(block, "utf-8", "strict")
            name, size = member.name, member.size
            if len(seen) >= max_files + 1:
                raise Refused(413, f"the upload has more than {max_files} files")
            if member.type not in (tarfile.REGTYPE, tarfile.AREGTYPE):
                raise Refused(400, f"{name!r} is not a regular file")
            if block[257:265] != USTAR or block[124] > 127 or size < 0:  # a size with the high bit is GNU's base 256
                raise Refused(400, f"the header of {name!r} is not plain ustar")
            if name != MANIFEST and not is_data_path(name) and not (patches and is_data_path(name.removesuffix(PATCH))):
                raise Refused(400, f"{name!r} is not a bundle path")
            if name in seen:
                raise Refused(400, f"{name} appears twice")
            if name == MANIFEST and size > MAX_MANIFEST:
                raise Refused(413, f"manifest.json is larger than {MAX_MANIFEST >> 20} MiB")
            if name != MANIFEST:
                left -= size
            if left < 0:
                raise Refused(413, "the bundle unpacks to more than the limit")
            seen.add(name)
            file = io.BufferedReader(_File(raw, size))
            yield name, size, file
            while file.read(CHUNK):
                pass  # what nobody read of it
            if len(raw.read(-size % BLOCK)) != -size % BLOCK:
                raise EOFError("it ends within a file")

    try:
        yield members()
        if len(raw.read(CHUNK)) == CHUNK:  # the zeros at the end of a tar; to the end of the gzip stream, whose CRC this checks
            raise Refused(413, "the upload has more behind its files")
    except (tarfile.TarError, EOFError, zlib.error, gzip.BadGzipFile, ValueError) as e:
        body.drain()
        raise Refused(400, f"the upload is not a gzip tar ({e})") from None
    except Refused:
        body.drain()
        raise
    if body.remaining:
        raise Refused(400, "the upload has data after the gzip stream")


def is_json_start(byte):
    return len(byte) == 1 and byte in b"{["


class _Flushed:
    """A new file of which every PIECE bytes are on the disk before the next are written. What is written to a disk stands in one
    queue there, and a delivery of GitHub's is answered once its commit is on the disk (inbound.py): behind all of core.json it
    would wait longer than GitHub does."""

    def __init__(self, file):
        self.file, self.room = file, PIECE

    def write(self, data):
        data = memoryview(data)
        while len(data) >= self.room:
            piece, data = data[:self.room], data[self.room:]
            self.file.write(piece)
            self.flush()
        self.file.write(data)
        self.room -= len(data)

    def flush(self):
        self.file.flush()
        os.fsync(self.file.fileno())
        self.room = PIECE


@contextlib.contextmanager
def flushed(path):
    """A new file at `path`, to be written in the block; after that all of it is on the disk."""
    with open(path, "xb") as out:
        file = _Flushed(out)
        yield file
        file.flush()


def unpack(stream, length, dest, schema=SCHEMA, max_compressed=MAX_COMPRESSED,
           max_unpacked=MAX_UNPACKED, max_files=MAX_FILES):
    """Unpack a gzip tar bundle of `length` bytes from `stream` into the empty directory `dest`.

    Returns (manifest, manifest SHA-256). Raises Refused; on failure `dest` may hold a part of
    the bundle, which the caller removes. OSError (a full volume) passes through.
    """
    dest = Path(dest)
    seen, manifest = {}, None
    with reading(stream, length, max_compressed, max_unpacked, max_files) as members:
        for name, size, file in members:
            if manifest is not None and name != MANIFEST:
                _check_listed(manifest, name, size)
            seen[name] = _write_member(file, size, dest / name)
            if name == MANIFEST:
                manifest = parse_manifest((dest / name).read_bytes(), schema, max_files, max_unpacked)
                for early in seen:
                    if early != MANIFEST:
                        _check_listed(manifest, early, seen[early][0])
    if manifest is None:
        raise Refused(400, "the upload has no manifest.json")
    for name, (size, sha) in manifest["files"].items():
        if name not in seen:
            raise Refused(422, f"{name} is in the manifest but not in the upload")
        got_size, got_sha, first = seen[name]
        if got_size != size or got_sha != sha:
            raise Refused(422, f"{name} does not match its size and SHA-256 in the manifest")
        if not is_json_start(first):
            raise Refused(400, f"{name} is not JSON")
    return manifest, seen[MANIFEST][1]


def _check_listed(manifest, name, size):
    entry = manifest["files"].get(name)
    if entry is None:
        raise Refused(422, f"{name} is not in the manifest")
    if entry[0] != size:
        raise Refused(422, f"{name} does not match its size in the manifest")


def _write_member(src, size, path):
    """Copy one member to `path` (a new file); return (bytes, sha256, first non-blank byte)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    digest, n, first = hashlib.sha256(), 0, b""
    with flushed(path) as out:
        while True:
            chunk = src.read(CHUNK)
            if not chunk:
                break
            if not first:
                stripped = chunk.lstrip(b" \t\r\n")
                first = stripped[:1]
            digest.update(chunk)
            out.write(chunk)
            n += len(chunk)
    if n != size:
        raise Refused(400, f"{path.name} is truncated")
    return n, digest.hexdigest(), first


def read_dir(root, schema=SCHEMA, known=None, each=lambda manifest, name, data: None):
    """Check a bundle directory as an upload would be checked; return (manifest, manifest SHA-256).

    Every file under `root` must be listed (a stale shard is refused) and match the manifest. A file
    that has the size and SHA-256 `known` says of it ({name: (bytes, sha256)}) is not read; `each` is
    called with the manifest and the name and the bytes of every other.
    """
    root, known = Path(root), known or {}
    try:
        data = (root / MANIFEST).read_bytes()
    except FileNotFoundError:
        raise Refused(400, f"{root} has no manifest.json") from None
    manifest = parse_manifest(data, schema)
    present = sorted(p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_symlink() or not p.is_dir())
    for name in present:
        if name != MANIFEST and name not in manifest["files"]:
            raise Refused(422, f"{name} is not in the manifest")
    for name, listed in manifest["files"].items():
        path = root / name
        if path.is_symlink() or not path.is_file():
            raise Refused(422, f"{name} is in the manifest but not a regular file in {root}")
        if known.get(name) == listed:
            continue
        content = path.read_bytes()
        if (len(content), hashlib.sha256(content).hexdigest()) != listed:
            raise Refused(422, f"{name} does not match its size and SHA-256 in the manifest")
        each(manifest, name, content)
    return manifest, hashlib.sha256(data).hexdigest()

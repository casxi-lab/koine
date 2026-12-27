"""Small bundles, tars and git repositories for the deploy tests."""

import contextlib
import gzip
import hashlib
import io
import json
import subprocess
import tarfile
import tracemalloc
from pathlib import Path

BUILD_HEAD = "f0b5f3e0e43f89b3c6fa115017535b06ed71307b"
COMMIT = "1664344aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
TOKEN = "t" * 40
ROOT = Path(__file__).resolve().parents[2]  # the atlas directory of the checkout


def contents(tag="a"):
    """The files of a small bundle; `tag` makes bundles differ."""
    return {
        "core.json": json.dumps({"schema": 1, "tag": tag, "entities": list(range(400))}).encode(),
        "timeline.json": b'{"commits":[],"events":[]}',
        "backlinks.json": b"{}",
        "search.json": b"[]",
        "docs/plans-0.json": json.dumps({"plans/a.md": "# A " + tag * 600}).encode(),
    }


def manifest_for(files, schema=1, build_head=BUILD_HEAD, repos=None, **extra):
    m = {"schema": schema, "generatedAt": "2026-11-12T04:26:21-08:00", "buildHead": build_head,
         "repos": repos if repos is not None else [{"key": "casxi-build", "ref": "origin/main", "head": build_head}],
         "files": [{"file": n, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()} for n, b in files.items()]}
    m.update(extra)
    return (json.dumps(m, indent=2) + "\n").encode()


def write_bundle(root, files=None, manifest=None, **kw):
    """Write a bundle directory; returns the files written (manifest included)."""
    root = Path(root)
    files = dict(files if files is not None else contents())
    data = manifest if manifest is not None else manifest_for(files, **kw)
    for name, body in {**files, "manifest.json": data}.items():
        (root / name).parent.mkdir(parents=True, exist_ok=True)
        (root / name).write_bytes(body)
    return {**files, "manifest.json": data}


def tar_gz(members):
    """A gzip tar of `members`: (name or TarInfo, bytes) pairs, or TarInfo objects for special entries."""
    raw = io.BytesIO()
    with gzip.GzipFile(fileobj=raw, mode="wb", mtime=0) as gz:
        with tarfile.open(fileobj=gz, mode="w", format=tarfile.USTAR_FORMAT) as tf:
            for m in members:
                if isinstance(m, tarfile.TarInfo):
                    tf.addfile(m)
                    continue
                name, body = m
                info = name if isinstance(name, tarfile.TarInfo) else tarfile.TarInfo(name)
                info.size = len(body)
                tf.addfile(info, io.BytesIO(body))
    return raw.getvalue()


def entry(name, data=b"{}", form=tarfile.USTAR_FORMAT, size=None, **fields):
    """A file as it stands in a tar: its header, with `fields` of TarInfo, and `data` up to a whole block. `size`: what the
    header has in place of the size, 12 bytes."""
    info = tarfile.TarInfo(name)
    info.size = len(data)
    for key, value in fields.items():
        setattr(info, key, value)
    head = bytearray(info.tobuf(form))
    if size is not None:
        head[124:136] = size
        head[148:156] = b"%06o\0 " % (sum(head[:148]) + 8 * 32 + sum(head[156:]))
    return bytes(head) + data + bytes(-len(data) % 512)


END = bytes(2 * tarfile.BLOCKSIZE)  # what a tar ends with
BAD = "docs/bad-0.json"


def bad_tars(files):
    """Uploads that no server may take, by name: the status and the reason they get, and the body. Each has the (name, bytes) pairs
    `files`, which are a good upload, and then what is wrong."""
    pax, gnu = {"form": tarfile.PAX_FORMAT}, {"form": tarfile.GNU_FORMAT}
    large = {"comment": "x" * (8 << 20)}  # some 8 KB compressed
    lie = {"GNU.sparse.realsize": str(400 << 20)}  # tarfile takes the file to be so large, and goes on behind its real end
    empty = entry("x", b"", type=tarfile.XHDTYPE)
    kind, plain, broken = "is not a regular file", "is not plain ustar", "not a gzip tar"
    out = {
        "a pax header": (400, kind, entry(BAD, pax_headers={"comment": "x"}, **pax)),
        "a large pax header": (400, kind, entry(BAD, pax_headers=large, **pax)),
        "a false size, then a large pax header": (400, kind, entry(BAD, pax_headers=lie, **pax) + entry("docs/bad-1.json", pax_headers=large, **pax)),
        "a false size, then 3,000 pax headers": (400, kind, entry(BAD, b"", pax_headers=lie, **pax) + empty * 3000),
        "3,000 pax headers": (400, kind, empty * 3000),
        "a global header": (400, kind, tarfile.TarInfo.create_pax_global_header({"size": str(400 << 20)}) + entry(BAD)),
        "a long name of GNU's": (400, kind, entry(f"docs/{'a' * 120}.json", **gnu)),
        "another header of GNU's": (400, plain, entry(BAD, **gnu)),
        "a sparse file of GNU's": (400, kind, entry(BAD, type=tarfile.GNUTYPE_SPARSE, **gnu)),
        "a sparse file of pax": (400, kind, entry(BAD, pax_headers={"GNU.sparse.major": "1", "GNU.sparse.minor": "0"}, **pax)),
        "a directory": (400, kind, entry("docs", b"", type=tarfile.DIRTYPE)),
        "a directory as it once was": (400, kind, entry("docs/", b"", type=tarfile.AREGTYPE)),
        "a symbolic link": (400, kind, entry(BAD, b"", type=tarfile.SYMTYPE, linkname="/etc/passwd")),
        "a hard link": (400, kind, entry(BAD, b"", type=tarfile.LNKTYPE, linkname="core.json")),
        "a size in base 256": (400, plain, entry(BAD, size=b"\x80" + (2).to_bytes(11, "big"))),
        "a negative size in base 256": (400, plain, entry(BAD, size=(-2).to_bytes(12, "big", signed=True))),
        "a negative size": (400, plain, entry(BAD, size=b"-0000000002\0")),
        "a size that is no number": (400, broken, entry(BAD, size=b"two bytes..\0")),
        "a size of 8 GiB": (413, "more than the limit", entry(BAD, size=b"77777777777\0")),
        "a name that is no UTF-8": (400, broken, entry("docs/\udcff.json")),
        "a wrong checksum": (400, broken, entry(BAD).replace(b"bad", b"bed")),
        "2 MiB of zeros behind the end": (413, "more behind its files", bytes(2 << 20)),
        "2 MiB of something behind the end": (413, "more behind its files", END + b"x" * (2 << 20)),
    }
    good = b"".join(entry(*file) for file in files)
    out = {what: (status, why, good + bad + END) for what, (status, why, bad) in out.items()}
    last = len(entry(*files[-1]))
    for what, size in (("half a header", 256), ("a header and no file", 512), ("half a file", 512 + len(files[-1][1]) // 2),
                       ("a file without the rest of its block", 512 + len(files[-1][1]))):
        out[what] = (400, broken, good[:len(good) - last + size])
    out = {what: (status, why, gzip.compress(tar)) for what, (status, why, tar) in out.items()}
    end = gzip.compress(END)
    out["compressed data that is none"] = (400, broken, gzip.compress(good) + end[:10] + b"\x07" + end[11:])  # a block of no kind there is
    return out


@contextlib.contextmanager
def memory():
    """At the end, the list it gives has the most MiB that Python had more than at the beginning."""
    out = []
    tracemalloc.start()
    try:
        yield out
        out.append(tracemalloc.get_traced_memory()[1] / (1 << 20))
    finally:
        tracemalloc.stop()


def bundle_tar(files=None, manifest=None, **kw):
    files = dict(files if files is not None else contents())
    data = manifest if manifest is not None else manifest_for(files, **kw)
    return tar_gz([("manifest.json", data), *sorted(files.items())])


def git(*args, cwd=None):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True,
                          env={"GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@example.com",
                               "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@example.com",
                               "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_NOSYSTEM": "1",
                               "PATH": "/usr/bin:/bin:/usr/local/bin:/opt/homebrew/bin"}).stdout.strip()


def make_remote(base, name, text="one"):
    """A bare repository with one commit on main, and a work clone to push more; returns (url, work)."""
    bare, work = Path(base) / f"{name}.git", Path(base) / f"{name}-work"
    git("init", "--quiet", "--bare", "--initial-branch=main", str(bare))
    git("init", "--quiet", "--initial-branch=main", str(work))
    commit(work, text)
    git("remote", "add", "origin", str(bare), cwd=work)
    git("push", "--quiet", "origin", "main", cwd=work)
    return str(bare), work


def commit(work, text):
    (Path(work) / "README.md").write_text(text + "\n")
    git("add", "README.md", cwd=work)
    git("commit", "--quiet", "-m", text, cwd=work)
    return git("rev-parse", "HEAD", cwd=work)

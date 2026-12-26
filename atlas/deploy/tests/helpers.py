"""Small bundles, tars and git repositories for the deploy tests."""

import gzip
import hashlib
import io
import json
import subprocess
import tarfile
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
        with tarfile.open(fileobj=gz, mode="w", format=tarfile.PAX_FORMAT) as tf:
            for m in members:
                if isinstance(m, tarfile.TarInfo):
                    tf.addfile(m)
                    continue
                name, body = m
                info = name if isinstance(name, tarfile.TarInfo) else tarfile.TarInfo(name)
                info.size = len(body)
                tf.addfile(info, io.BytesIO(body))
    return raw.getvalue()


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

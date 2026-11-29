"""Check the "path:line" citations of the koine repository's Markdown documents (ADR-0070,
docs/governance/metadata.md#引用的写法).

A line citation names a file of this repository and a line or a range of lines. New ones are pinned to a commit,
repo@commit:path:line (OD-D93); the unpinned ones that the history already holds are listed in KNOWN_LIST and are
not reported. The identification is the one that koine/0.2/G00/T02 froze in its start record (D2):

- files: the Markdown documents that check-docs reads (outside atlas/); the front matter and fenced code blocks are
  blank in their prose (check-docs.py prose()), inline code and table rows are read like other text;
- citation: a path-like token, not preceded by a path character or @, directly followed by ':' and digits, with an
  optional range ('-' or '–' and digits); a bare continuation ':N' after a citation is not a citation of its own;
- this repository's file: the token (after a leading ./) is a file of the repository, from the root or relative to
  the citing file's directory (as a link resolves), or archive/ followed by the token; atlas/ files count;
- not reported: a token directly preceded by [<key>@]<7–40 hex>: (pinned), or by <word>: where the word is not koine
  or casxi-build (another repository's key or an alias such as K: for krepi), or that resolves to no file.

KNOWN_LIST pairs with the citations by (citing file, citation as written), counted, ignoring line numbers: a
citation beyond the count of its pair in the list is an error (write it pinned), and so is an entry beyond the count
of the citations found (stale: the PR that rewrites or deletes a listed citation deletes its entry).
"""
from __future__ import annotations

from collections import defaultdict
from pathlib import Path
import posixpath
import re
import subprocess

RULES_PAGE = "docs/governance/metadata.md"
KNOWN_LIST = "citations-known.tsv"
KNOWN_HEADER = ("file", "cited", "target", "group", "dd", "origin")
GROUPS = ("current", "record")
ARCHIVE = "archive/"
# Directories of a checkout outside git that are not part of the repository (as in check-docs.py).
IGNORED = {".git", ".venv", "artifacts", "work", "__pycache__", "node_modules"}
# The keys of this repository: a citation written koine:path:line or casxi-build:path:line is not pinned.
THIS_REPOSITORY = ("koine", "casxi-build")

TOKEN = re.compile(r"(?<![A-Za-z0-9_./\-@])((?:\.{1,2}/)*[A-Za-z0-9_\-][A-Za-z0-9_./\-]*)(:\d+(?:[-–]\d+)?)")
PINNED = re.compile(r"(?:^|[^A-Za-z0-9_.\-@])(?:([A-Za-z0-9_.\-]+)@)?([0-9a-f]{7,40}):$")
PREFIX = re.compile(r"(?:^|[^A-Za-z0-9_.\-@])([A-Za-z][A-Za-z0-9-]*):$")
FIELD = re.compile(r"[^\t\r\n\\]+")
ORIGIN = re.compile(r"[a-z0-9][a-z0-9-]*")
DD = re.compile(r"-|(?:KD|CD|UD|MD|DD)-\d{2,3}")


def repository_files(root: Path) -> set[str]:
    """The files that a citation may name, as POSIX paths relative to `root`, atlas/ included.

    In a git checkout whose top level is `root`: the tracked files and the untracked files that are not ignored,
    without deleted files. Elsewhere (test fixtures): all files outside the ignored directories."""
    try:
        top = subprocess.run(["git", "-C", str(root), "rev-parse", "--show-toplevel"], capture_output=True,
                             text=True, check=True).stdout.strip()
        in_git = Path(top).resolve() == root.resolve()
    except (OSError, subprocess.CalledProcessError):
        in_git = False
    if in_git:
        listed = subprocess.run(["git", "-C", str(root), "ls-files", "-z", "--cached", "--others",
                                 "--exclude-standard"], capture_output=True, check=True).stdout.decode()
        return {name for name in listed.split("\0") if name and (root / name).is_file()}
    return {path.relative_to(root).as_posix() for path in root.rglob("*")
            if path.is_file() and not IGNORED.intersection(path.relative_to(root).parts)}


def resolve(token: str, source: str, files: set[str]) -> str | None:
    """The repository file that `token`, cited in the file `source`, names, or None."""
    core = token[2:] if token.startswith("./") else token
    if core in files:
        return core
    joined = posixpath.normpath(posixpath.join(posixpath.dirname(source), core))
    if not joined.startswith("../") and joined in files:
        return joined
    if ARCHIVE + core in files:
        return ARCHIVE + core
    return None


def citations(source: str, prose: str, files: set[str]) -> list[tuple[int, str, str]]:
    """The unpinned citations of this repository's files in the prose of `source`, as (line, citation as written,
    target)."""
    found = []
    for number, line in enumerate(prose.splitlines(), 1):
        if ":" not in line:
            continue
        for match in TOKEN.finditer(line):
            target = resolve(match[1], source, files)
            if target is None:
                continue
            before = line[:match.start(1)]
            if PINNED.search(before):
                continue
            prefix = PREFIX.search(before)
            if prefix and prefix[1] not in THIS_REPOSITORY:
                continue
            found.append((number, match[1] + match[2], target))
    return found


def read_known(text: str, errors: list[str]) -> list[tuple[int, dict[str, str]]]:
    """The entries of KNOWN_LIST as (line, row)."""
    lines = text.split("\n")
    if lines and lines[-1] == "":
        lines.pop()
    if not lines or tuple(lines[0].split("\t")) != KNOWN_HEADER:
        errors.append(f"{KNOWN_LIST}:1: the header is {' '.join(KNOWN_HEADER)}, separated by tabs")
        return []
    entries = []
    for number, line in enumerate(lines[1:], 2):
        fields = line.split("\t")
        if len(fields) != len(KNOWN_HEADER) or not all(FIELD.fullmatch(field) for field in fields):
            errors.append(f"{KNOWN_LIST}:{number}: an entry has {len(KNOWN_HEADER)} non-empty fields separated by tabs")
            continue
        row = dict(zip(KNOWN_HEADER, fields))
        if row["group"] not in GROUPS or not DD.fullmatch(row["dd"]) or not ORIGIN.fullmatch(row["origin"]):
            errors.append(f"{KNOWN_LIST}:{number}: group is {' or '.join(GROUPS)}, dd is - or a finding, origin is "
                          "a lowercase token")
            continue
        entries.append((number, row))
    return entries


def validate_citations(root: Path, docs: dict[Path, str],
                       files: set[str] | None = None) -> tuple[list[str], dict[str, int]]:
    """Check the line citations of the documents in `docs` (resolved Markdown paths to their prose) against
    KNOWN_LIST; `files` defaults to repository_files(root)."""
    errors: list[str] = []
    resolved_root = root.resolve()
    if files is None:
        files = repository_files(root)
    # A checkout without the list (a test fixture) lists nothing: every unpinned citation is reported.
    known_path = root / KNOWN_LIST
    entries = read_known(known_path.read_text(encoding="utf-8"), errors) if known_path.is_file() else []
    listed: dict[tuple[str, str], list[int]] = defaultdict(list)
    for number, row in entries:
        listed[(row["file"], row["cited"])].append(number)
    found: dict[tuple[str, str], list[tuple[int, str]]] = defaultdict(list)
    total = 0
    for path in sorted(docs):
        if not path.is_relative_to(resolved_root):
            continue
        source = path.relative_to(resolved_root).as_posix()
        for number, cited, target in citations(source, docs[path], files):
            found[(source, cited)].append((number, target))
            total += 1
    reported = 0
    for key in sorted(found):
        source, cited = key
        for number, target in found[key][len(listed.get(key, [])):]:
            reported += 1
            errors.append(f"{source}:{number}: the line citation {cited} names {target} without a commit; write it "
                          f"pinned, koine@<commit>:{target}{cited[cited.rindex(':'):]} ({RULES_PAGE}#引用的写法)")
    stale = 0
    for key in sorted(listed):
        source, cited = key
        for number in listed[key][len(found.get(key, [])):]:
            stale += 1
            errors.append(f"{KNOWN_LIST}:{number}: {source} no longer holds the listed citation {cited}; delete the "
                          "entry in the PR that rewrites or deletes the citation")
    return errors, {"citations_known": len(entries), "citations_unpinned": total,
                    "citations_unlisted": reported, "citations_stale": stale}

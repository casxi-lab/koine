"""Check the document categories, the frozen list, the archive directory, entry reachability and link targets
of the koine repository.

The rules are written in docs/governance/documents.md (ADR-0055); this module reads two of its tables and
applies them, so the rules page is the only place where they are written:

- the category table: every file of the repository outside atlas/ matches exactly one row. A row matches a
  path when one of its path rules matches and none of its exclusions does; a file in the archive directory
  is matched with the archive prefix removed, so the table holds before and after the migration. A file
  that matches no row or more than one row is an error;
- the frozen list: the frozen material. The lifecycle of a file is archived in the archive directory, frozen
  when it matches the frozen list, and otherwise the default of its category (the YAML field of the four
  document kinds is added by koine/0.1/G00/T01). A path rule of an entry that matches no file, neither at
  its path nor in the archive directory, is an error, and so is a file in the archive directory that is not
  frozen material;
- entry reachability of the files that are not Markdown: such a file is reachable when a Markdown file that
  check-docs.py found reachable from README.md links to it or to a directory that contains it (not the
  repository root), with a Markdown link, a reference definition or an HTML src, srcset or href attribute.
  Markdown files stay with the existing check of check-docs.py (file-to-file Markdown links, an error).
  Unreachable files are warnings until koine/0.1/C00/T03 closes and sets REACHABILITY_ERRORS (its D5);
- link targets: check-docs.py rejects a local link whose path is absolute or leaves the repository
  (outside_repository), so that a link resolves the same in every checkout and in CI.

Path rules are glob patterns matched segment by segment: "*" matches within one path segment, "**" matches
any number of segments (also none) and "[0-9]" one character of a set (fnmatch within a segment).
"""
from __future__ import annotations

from fnmatch import fnmatchcase
from pathlib import Path
import posixpath
import re
import subprocess
from urllib.parse import unquote, urlsplit

RULES_PAGE = "docs/governance/documents.md"
ARCHIVE = "archive/"
# Top-level directories that follow the rules of implementation repositories (ADR-0054 decision 3).
NOT_DOCUMENTS = ("atlas",)
# Directories of a checkout outside git that are not part of the repository (as in check-docs.py).
IGNORED = {".git", ".venv", "artifacts", "work", "__pycache__", "node_modules"}
CATEGORY_HEADER = ["类别", "名称", "路径规则", "不含", "默认生命周期"]
FROZEN_HEADER = ["组", "路径规则", "依据"]
# frozen comes from the frozen list and archived from the archive directory, never from a category.
DEFAULT_LIFECYCLES = ("active", "reference", "legacy")
# Unreachable files that are not Markdown are warnings until koine/0.1/C00/T03 closes (its D5).
REACHABILITY_ERRORS = False

CATEGORY_KEY = re.compile(r"[a-z][a-z0-9-]*")
CODE = re.compile(r"`([^`]+)`")
PATTERN = re.compile(r"[A-Za-z0-9_.*\[\]/-]+")
SEPARATOR = re.compile(r"\|(?:\s*:?-{3,}:?\s*\|)+")
LINK = re.compile(r"\]\(<?([^\s)>]+)>?(?:\s+\"[^\"]*\")?\)")
DEFINITION = re.compile(r"(?m)^\[([^\]]+)\]:\s*<?([^\s>]+)>?")
TAG = re.compile(r"<[A-Za-z][A-Za-z0-9]*\b([^>]*)>")
ATTRIBUTE = re.compile(r"\b(src|srcset|href)\s*=\s*([\"'])(.*?)\2", re.S)


class Rule:
    """One row of the category table."""

    def __init__(self, key: str, line: int, patterns: list[str], exclusions: list[str], default: str):
        self.key = key
        self.line = line
        self.patterns = patterns
        self.exclusions = exclusions
        self.default = default

    def matches(self, path: str) -> bool:
        return matches_any(path, self.patterns) and not matches_any(path, self.exclusions)


def glob_match(path: str, pattern: str) -> bool:
    """Whether the relative POSIX `path` matches the path rule `pattern` (see the module docstring)."""
    def match(parts: list[str], rules: list[str]) -> bool:
        if not rules:
            return not parts
        if rules[0] == "**":
            return any(match(parts[index:], rules[1:]) for index in range(len(parts) + 1))
        return bool(parts) and fnmatchcase(parts[0], rules[0]) and match(parts[1:], rules[1:])
    return match(path.split("/"), pattern.split("/"))


def matches_any(path: str, patterns: list[str]) -> bool:
    return any(glob_match(path, pattern) for pattern in patterns)


def normalise(path: str) -> str:
    """The path that the category table and the frozen list match: the archive prefix removed."""
    return path[len(ARCHIVE):] if path.startswith(ARCHIVE) else path


def cells(line: str) -> list[str] | None:
    """The raw cells of a Markdown table row, or None for a line that is not a row."""
    if not (line.startswith("|") and line.endswith("|")):
        return None
    return [cell.strip() for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def table(text: str, header: list[str]) -> list[tuple[int, list[str]]] | None:
    """The body rows (1-based line number, raw cells) of the first table whose header is `header`."""
    lines = text.splitlines()
    for index, line in enumerate(lines):
        if cells(line) == header and index + 1 < len(lines) and SEPARATOR.fullmatch(lines[index + 1]):
            found = []
            for number in range(index + 3, len(lines) + 1):
                row = cells(lines[number - 1])
                if row is None:
                    break
                found.append((number, row))
            return found
    return None


def patterns(cell: str, label: str, errors: list[str], allow_none: bool) -> list[str]:
    """The backticked glob patterns of a cell, separated by 、; "—" stands for none where `allow_none`."""
    if cell == "—" and allow_none:
        return []
    found = CODE.findall(cell)
    if not found or CODE.sub("", cell).replace("、", "").strip():
        errors.append(f"{label}: write the path rules as backticked patterns separated by 、")
        return []
    for pattern in found:
        segments = pattern.split("/")
        if (not PATTERN.fullmatch(pattern) or pattern.startswith(ARCHIVE) or ".." in segments
                or "" in segments or any("**" in segment and segment != "**" for segment in segments)):
            errors.append(f"{label}: {pattern!r} is not a relative glob pattern outside the archive directory")
    return found


def load_rules(text: str, errors: list[str]) -> tuple[list[Rule], list[tuple[int, str, list[str]]]]:
    """Parse the category table and the frozen list of the rules page."""
    rules: list[Rule] = []
    category_rows = table(text, CATEGORY_HEADER)
    if category_rows is None:
        errors.append(f"{RULES_PAGE}: missing the category table (header {' | '.join(CATEGORY_HEADER)})")
        category_rows = []
    for number, row in category_rows:
        label = f"{RULES_PAGE}:{number}"
        if len(row) != len(CATEGORY_HEADER):
            errors.append(f"{label}: category row has {len(row)} cells, expected {len(CATEGORY_HEADER)}")
            continue
        key, default = row[0].strip("`"), row[4].strip("`")
        if not CATEGORY_KEY.fullmatch(key):
            errors.append(f"{label}: {key!r} is not a category key")
        elif key in {rule.key for rule in rules}:
            errors.append(f"{label}: duplicate category {key}")
        if default not in DEFAULT_LIFECYCLES:
            errors.append(f"{label}: default lifecycle {default!r} is not one of {', '.join(DEFAULT_LIFECYCLES)}")
        rules.append(Rule(key, number, patterns(row[2], label, errors, False), patterns(row[3], label, errors, True),
                          default))
    frozen: list[tuple[int, str, list[str]]] = []
    frozen_rows = table(text, FROZEN_HEADER)
    if frozen_rows is None:
        errors.append(f"{RULES_PAGE}: missing the frozen list (header {' | '.join(FROZEN_HEADER)})")
        frozen_rows = []
    for number, row in frozen_rows:
        label = f"{RULES_PAGE}:{number}"
        if len(row) != len(FROZEN_HEADER):
            errors.append(f"{label}: frozen-list row has {len(row)} cells, expected {len(FROZEN_HEADER)}")
            continue
        frozen.append((number, row[0], patterns(row[1], label, errors, False)))
    return rules, frozen


def categorise(path: str, rules: list[Rule]) -> list[str]:
    """The keys of the category rows that `path` matches (exactly one for a valid table)."""
    normal = normalise(path)
    return [rule.key for rule in rules if rule.matches(normal)]


def is_frozen_material(path: str, frozen: list[tuple[int, str, list[str]]]) -> bool:
    """Whether `path` (at its original place or in the archive directory) is on the frozen list."""
    normal = normalise(path)
    return any(matches_any(normal, entry) for _, _, entry in frozen)


def lifecycle(path: str, rules: list[Rule], frozen: list[tuple[int, str, list[str]]]) -> str | None:
    """The lifecycle of `path` by directory, frozen list and category default (None if uncategorised).

    The YAML field of the four document kinds (koine/0.1/G00/T01) comes before the category default; it is
    not read here."""
    if path.startswith(ARCHIVE):
        return "archived"
    if is_frozen_material(path, frozen):
        return "frozen"
    keys = categorise(path, rules)
    return next(rule.default for rule in rules if rule.key == keys[0]) if len(keys) == 1 else None


def tracked_files(root: Path) -> list[str]:
    """The files of the repository outside atlas/, as sorted POSIX paths relative to `root`.

    In a git checkout whose top level is `root`: the tracked files and the untracked files that are not
    ignored (a new file counts before it is added), without deleted files. Elsewhere (test fixtures): all
    files outside the ignored directories."""
    try:
        top = subprocess.run(["git", "-C", str(root), "rev-parse", "--show-toplevel"], capture_output=True,
                             text=True, check=True).stdout.strip()
        in_git = Path(top).resolve() == root.resolve()
    except (OSError, subprocess.CalledProcessError):
        in_git = False
    if in_git:
        listed = subprocess.run(["git", "-C", str(root), "ls-files", "-z", "--cached", "--others",
                                 "--exclude-standard"], capture_output=True, check=True).stdout.decode()
        names = {name for name in listed.split("\0") if name and (root / name).is_file()}
    else:
        names = {path.relative_to(root).as_posix() for path in root.rglob("*")
                 if path.is_file() and not IGNORED.intersection(path.relative_to(root).parts)}
    return sorted(name for name in names if name.split("/", 1)[0] not in NOT_DOCUMENTS)


def outside_repository(root: Path, source: Path, link_path: str) -> bool:
    """Whether the path of a local link in the file `source` is absolute or leaves `root`.

    Such a link resolves against the local file system, so it can pass in one checkout and fail in another
    or in CI; paths outside the repository are written as inline code (docs/governance/documents.md). A
    relative path leaves the repository when it climbs above the root at any point, also when it comes back
    through the name of the checkout directory (../<checkout>/x.md), which differs between checkouts; it is
    judged on the text, and also after symbolic links are resolved."""
    if link_path.startswith("/"):
        return True
    resolved_root = root.resolve()
    try:
        directory = source.parent.resolve().relative_to(resolved_root).as_posix()
    except ValueError:
        directory = None
    if directory is not None:
        joined = posixpath.normpath(posixpath.join(directory, link_path))
        if joined == ".." or joined.startswith("../"):
            return True
    return not (source.parent / link_path).resolve().is_relative_to(resolved_root)


def link_targets(source: str, body: str) -> list[str]:
    """Repository-relative targets (files or directories) of the local links of one Markdown body:
    Markdown links, reference definitions and HTML src, srcset and href attributes."""
    raw = LINK.findall(body) + [target for _, target in DEFINITION.findall(body)]
    for attributes in TAG.findall(body):
        for name, _, value in ATTRIBUTE.findall(attributes):
            if name == "srcset":
                raw.extend(candidate.split()[0] for candidate in value.split(",") if candidate.split())
            else:
                raw.append(value.strip())
    result = []
    for target in raw:
        parsed = urlsplit(target)
        if parsed.scheme or parsed.netloc or not parsed.path or parsed.path.startswith("/"):
            continue
        resolved = posixpath.normpath(posixpath.join(posixpath.dirname(source), unquote(parsed.path)))
        if resolved not in {".", ".."} and not resolved.startswith("../"):
            result.append(resolved)
    return result


def unreachable_files(files: list[str], bodies: dict[str, str], reachable_markdown: set[str]) -> list[str]:
    """The files that are not Markdown and that no reachable Markdown file links to (directly or through a
    directory that contains them). `bodies` maps Markdown paths to their prose (check-docs.py)."""
    reached: set[str] = set()
    for source in reachable_markdown:
        reached.update(link_targets(source, bodies.get(source, "")))
    others = [path for path in files if not path.endswith(".md")]
    return [path for path in others
            if path not in reached and not any(path.startswith(directory + "/") for directory in reached)]


def validate_documents(root: Path, docs: dict[Path, str], reachable_markdown: set[Path],
                       files: list[str] | None = None) -> tuple[list[str], list[str], dict[str, int]]:
    """Check the category table, the frozen list, the archive directory and entry reachability against the
    repository files.

    `docs` maps resolved Markdown paths to their prose and `reachable_markdown` holds the resolved Markdown
    paths that check-docs.py reached from README.md; `files` defaults to tracked_files(root)."""
    errors: list[str] = []
    warnings: list[str] = []
    page = root / RULES_PAGE
    if not page.is_file():
        return [f"{RULES_PAGE}: missing; it holds the category table and the frozen list"], [], {}
    rules, frozen = load_rules(page.read_text(), errors)
    if files is None:
        files = tracked_files(root)
    counts: dict[str, int] = {"document_files": len(files), "document_categories": len(rules)}
    for path in files:
        keys = categorise(path, rules)
        if not keys:
            errors.append(f"{path}: no document category matches; add a path rule to {RULES_PAGE}#类别表")
        elif len(keys) > 1:
            errors.append(f"{path}: matches more than one document category: {', '.join(keys)}")
        if path.startswith(ARCHIVE) and not is_frozen_material(path, frozen):
            errors.append(f"{path}: the archive directory holds only frozen material ({RULES_PAGE}#冻结清单)")
    # Every path rule of an entry matches a file, so that a misspelt name in a row that lists files is found.
    normalised = [normalise(path) for path in files]
    for number, group, entry in frozen:
        for pattern in entry:
            if not any(glob_match(path, pattern) for path in normalised):
                errors.append(f"{RULES_PAGE}:{number}: frozen-list entry {group} matches no file: {pattern}")
    states = [lifecycle(path, rules, frozen) for path in files]
    counts["document_frozen"] = states.count("frozen")
    counts["document_archived"] = states.count("archived")
    resolved_root = root.resolve()
    bodies = {path.relative_to(resolved_root).as_posix(): body for path, body in docs.items()
              if path.is_relative_to(resolved_root)}
    reachable = {path.relative_to(resolved_root).as_posix() for path in reachable_markdown
                 if path.is_relative_to(resolved_root)}
    unreachable = unreachable_files(files, bodies, reachable)
    counts["document_unreachable"] = len(unreachable)
    for path in unreachable:
        (errors if REACHABILITY_ERRORS else warnings).append(f"{path}: not reachable through links from README.md")
    return errors, warnings, counts

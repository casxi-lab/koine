"""Validate the YAML front matter of koine documents (ADR-0042).

The rules are written in docs/governance/metadata.md; this module implements them. A document's
front matter starts at line 1 with a line "---" and ends at the next line that is exactly "---".
The content is parsed with PyYAML (pinned with hashes in requirements.txt) and must be a mapping
whose "kind" selects the schema: "adr" for ADRs, "proposal" for proposals and a record kind for
history records. Templates carry the front matter of the record they produce and are checked for
their keys only; their values are placeholders, so a value that looks like a concrete identifier
is an error.

Where front matter may appear: ADRs (docs/decisions/NNNN-*.md, not the historical alias), proposals
(docs/proposals/*.md except the frozen cas-*.md records), dated history records in the directories
of RECORD_DIRS and the templates (except the frozen cas-proposal-record.md). Anywhere else it is an
error. Front matter is validated wherever it is present; since the backfill of ADR-0042 decisions 13
and 14 it is required in all of these places: for ADRs numbered ADR_REQUIRED_FROM or higher (every
numbered ADR), for every dated record in RECORD_DIRS, for every proposal and for the templates.
Records dated before REQUIRED_FROM were written before ADR-0042 and keep two legacy shapes that the
backfill did not rewrite (LEGACY_UNCHECKED and LEGACY_STOP_BULLET).

Frozen material moved into the archive directory keeps the identity of its original path (ADR-0055
decision 16, docs/governance/documents.md#归档目录): a file at archive/<original path> is placed by its
original path (original_path), and a path value of this repository that names the original path of such a
file names that file (Context.exists). Files that have not moved are judged as before.

Start records may list the files and sections to read before the work in "context" (ADR-0056,
docs/governance/metadata.md#开工记录): paths of this repository, atlas/ included, which must exist, and files of
other repositories as repo@commit:path whose repo@commit is one of the record's baseline; either may end in a
heading anchor of a Markdown file, and none names lines. The key is optional, left out when nothing is listed, and
used from CONTEXT_FROM on: start records written before that day were not backfilled and do not carry it.

Research, architecture, governance and product pages carry front matter of their own kinds (ADR-0057,
docs/governance/metadata.md#研究架构治理与产品): a file is one of these four kinds when the category table of
docs/governance/documents.md places it in the category of that name and it is not frozen material, which carries
no front matter. Research repeats a few facts of its body that this module compares: date with the date line of the
lead, baseline with the snapshot commits of the lead, and, in the domain documents of the four target groups (the
subdirectories of TARGET_GROUPS), codes with the code sections of the body and with the group's code table
(TARGET_GROUPS). The four kinds need front matter when added on or after FOUR_KINDS_FROM or not committed yet; the
add date is read from git (added_dates), and koine/0.1/C00/T01 backfills the files added before.

check-docs.py replaces the block by empty lines before its body checks (title count, math, links,
tables and identifier references), so those checks do not see the front matter and their line
numbers stay those of the file; this module checks the block instead.
"""
from __future__ import annotations

import datetime
import os
from pathlib import Path
import posixpath
import re
import subprocess
from urllib.parse import unquote

from check_documents import ARCHIVE, RULES_PAGE, categorise, is_frozen_material, load_rules, normalise
from check_krepi_stages import (CANCELLED_HEADING, KALYX, KOINE, KOSMO, KREPI, KYTO, retired as is_retired,
                                retired_exempt, rows, section_span)

try:
    import yaml
except ImportError:  # Reported by validate_metadata with the install command.
    yaml = None

INSTALL = ".venv/bin/python -m pip install --require-hashes -r requirements.txt"
GUIDE = "docs/governance/metadata.md"
DELIMITER = "---"

# Front matter is required for ADRs from this number on. It was 42 (ADR-0042, the first ADR that
# carried it) until the ADR backfill of ADR-0042 decisions 13 and 14 added front matter to ADR-0001–0041;
# since then every numbered ADR needs it. The historical alias DECISION_ALIAS never carries any.
ADR_REQUIRED_FROM = 1
# The day after the merge of ADR-0042 (ADR-0042 decision 11). Until the record backfill it was the
# first file-name date for which records needed front matter; since the backfill every dated record
# needs it, and records dated before this day were written before ADR-0042: only they may keep a
# legacy criteria line (LEGACY_UNCHECKED) or the 已勾选判据：无 bullet (LEGACY_STOP_BULLET).
REQUIRED_FROM = datetime.date(2026, 11, 13)
# The day after the merge of ADR-0056, which added the context key of start records (decisions 1 and 16). It bounds
# the key's use and requires nothing: the key is left out when nothing is listed, and start records dated before
# this day were written without it and are not backfilled, so there the key is an error.
CONTEXT_FROM = datetime.date(2026, 11, 19)
# At most this many context entries (ADR-0056 decision 5); large Markdown files are listed by section anchors.
CONTEXT_LIMIT = 20
# The day after the merge of ADR-0057 (decisions 14 and 16): research, architecture, governance and product files
# added on or after it, or not committed yet, need front matter; the ones added before may lack it until
# koine/0.1/C00/T01 backfills them and extends the requirement to all of them (its D4).
FOUR_KINDS_FROM = datetime.date(2026, 11, 19)
# History directories whose dated records carry front matter (all of them since the record backfill;
# the list of proposals without front matter went with the proposal backfill, ADR-0042 decision 14).
RECORD_DIRS = ("krepi", "kalyx", "kosmo", "kyto", "koine", "kyma", "maintenance")
# Missing "后续变更" notes on revised ADRs were warnings until the ADR backfill added them; since then
# they are errors (ADR-0042 decisions 10 and 14).
LATER_CHANGE_ERRORS = True

# Directories of a checkout that are not part of the repository (as in check-docs.py).
IGNORED = {".git", ".venv", "artifacts", "work", "__pycache__", "node_modules"}
DECISION_ALIAS = "0008-native-runtime-providers.md"
FROZEN_TEMPLATE = "cas-proposal-record.md"
ADR_FILE = re.compile(r"(\d{4})-[a-z0-9.-]+\.md")
DATED_FILE = re.compile(r"(\d{4})-(\d{2})-(\d{2})-[a-z0-9][a-z0-9.-]*\.md")

# casxi-build and casxi-atlas keep their meaning in earlier records; koine is the repository they became (ADR-0054).
REPOS = ("casxi-build", "krepi", "kalyx", "kosmo", "kyto", "kamp", "krino", "kyklo", "kyma", "ktema",
         "casxi-cas", "casxi-system", "casxi-atlas", "koine")
PROJECT_KEYS = ("build", "krepi", "kalyx", "kosmo", "kyto", "koine", "kamp", "krino", "kyklo", "kyma", "ktema",
                "system", "cas")
REPO = "(?:" + "|".join(re.escape(repo) for repo in REPOS) + ")"
PR = re.compile(rf"{REPO}#[1-9]\d*")
COMMIT = re.compile(rf"{REPO}@[0-9a-f]{{7,40}}")
ARTIFACT = re.compile(rf"({REPO})(?:@[0-9a-f]{{7,40}})?:(\S+)")
TAG = re.compile(rf"{REPO}@(?![0-9a-f]{{7,40}}$)[A-Za-z0-9][A-Za-z0-9._/-]*")
# A context entry of a start record (ADR-0056 decisions 2 and 3): a file, optionally followed by # and a heading
# anchor; another repository's file is repo@commit:path. Lines are not named (CONTEXT_LINES).
CONTEXT_OTHER = re.compile(r"([a-z][a-z0-9-]*)(?:@([^:]*))?:(.+)")
CONTEXT_LINES = re.compile(r":\d+(?:[-–]\d+)?$")
CONTEXT_ANCHOR = re.compile(r"[^\s#]+")
HEX_COMMIT = re.compile(r"[0-9a-f]{7,40}")
# The repository keys of this repository: its files are written as repository paths.
THIS_REPOSITORY = ("casxi-build", "koine")
ADR_REF = re.compile(r"ADR-(\d{4})")
FINDING = re.compile(r"(?:KD|CD|UD|MD|DD)-\d{2,3}")
OWNER_DECISION = re.compile(r"OD-[KCUMD]?\d{2}")
CRITERION_KEY = re.compile(r"D[1-9]\d*")
PROPOSAL_ID = re.compile(r"(?:SYS|CAS)-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3}")
COUNT = re.compile(r"(\d+)/(\d+)")
SYSTEM_ID = re.compile(r"system/[MV]\d{2}(?:/T\d{2})?")
CAS_ID = re.compile(r"cas/(?:\d+\.\d+/[FV]\d{2}|[MFP]\d{2})(?:/T\d{2})?")
PROJECTS = (KREPI, KALYX, KOSMO, KYTO, KOINE)

KEY = re.compile(r"[a-z][a-z0-9_]*")
# Plain (unquoted) scalars are ASCII tokens: identifiers, references, paths, dates and numbers.
# Any other string, such as Chinese text or text with spaces, is written in double quotes.
PLAIN = re.compile(r"[A-Za-z0-9_./@#:-]+")
# A template context entry that is a path or a pinned file instead of a placeholder.
PATH_LIKE = re.compile(r"[0-9A-Za-z_.-]/|\.md(?![0-9A-Za-z_])|@[0-9a-f]{7}")
# A template value that looks like a concrete identifier, reference or date instead of a placeholder.
CONCRETE = re.compile(r"(?<![0-9A-Za-z_])(?:[a-z]+/\d+\.\d+/[A-Z]\d{2}|system/[MV]\d{2}|cas/[MFP]\d{2}"
                      r"|ADR-\d{4}|(?:KD|CD|UD|MD|DD)-\d|OD-[A-Z]?\d|D\d+(?![0-9A-Za-z_])|\d{4}-\d{2}-\d{2})"
                      r"|[a-z]#\d|@[0-9a-f]{7}")

# The criteria line of TS-09: the first body line of batch, close, stop and decision records.
CHECKED_LINE = re.compile(r"本批勾选：(D\d+(?:[、–]D\d+)*)(?=$|[。，；（ ])")
UNCHECKED_LINE = re.compile(r"本批未勾选（第 (\d+) 次）")
# Records written before ADR-0042 sometimes say only this; the backfill moves such lines unchanged.
LEGACY_UNCHECKED = "本批未勾选判据"
# Stop records written before ADR-0042 that ticked nothing may say so only in this header bullet,
# without a criteria line; the backfill does not add one (ADR-0042 decision 14), so such a record keeps
# the bullet in place of the line and gives criteria_unchecked (owner, 2026-11-12).
LEGACY_STOP_BULLET = re.compile(r"- 已勾选判据：无(?=$|[。，；（ ])")

ADR_STATUS = ("proposed", "accepted", "superseded", "partially-superseded")
PROPOSAL_STATUS = ("open", "decided", "superseded", "withdrawn")
RELATION_TYPES = ("revises", "reinterprets", "supersedes", "partially-supersedes", "supplements",
                  "refines", "extends", "generalizes", "implements", "within", "applies",
                  "consistent-with", "overlaps", "related")
# Relations whose target ADR names the relating ADR in its "后续变更" header bullet.
NOTED_RELATIONS = ("revises", "reinterprets", "supersedes", "partially-supersedes")
RELATION_KEYS = {"type", "adr", "part"}
# One entry of a plan change's criteria_reopened: the task, the last batch before the change and the
# checked criteria the change reopens (docs/governance/metadata.md, MD-19).
REOPENED_KEYS = {"task", "after_batch", "criteria"}
# Record kinds whose criteria_checked tick criteria of their task.
TICKING_KINDS = ("batch", "close", "stop", "decision")
SAMPLE_EVENTS = ("ordered", "arrived", "unboxed")

# The four document kinds of ADR-0057: their kind is the key of their category in docs/governance/documents.md.
FOUR_KINDS = ("research", "architecture", "governance", "product")
# The directories of the four kinds, for the add dates read from git.
FOUR_KIND_DIRS = ("docs/research", "docs/architecture", "docs/governance", "docs/product")
LIFECYCLES = ("active", "reference", "legacy")
# The target research groups (ADR-0057 decisions 6 and 7): the subdirectory of docs/research/, its project and its
# code table, the section CODE_SECTION_HEADING of a plan page whose rows link each code to its section. The CAS
# target research has no such table: the kalyx target scope takes its codes wholesale from the research and the
# frozen CAS target scope, so its codes are compared with the body only.
TARGET_GROUPS = {
    "cas-target": ("kalyx", None),
    "krepi-target": ("krepi", "plans/krepi-target-codes.md"),
    "kosmo-target": ("kosmo", "plans/kosmo-target-scope.md"),
    "kyto-target": ("kyto", "plans/kyto-target-scope.md"),
}
CODE_SECTION_HEADING = re.compile(r"(?m)^## 代码目录[ \t]*$")
# A code: one or two capital letters and one or two digits (KO01, C01, K01, A1, X8).
CODE = re.compile(r"[A-Z]{1,2}[0-9]{1,2}")
# A code section: a level-2 or level-3 heading whose text starts with a code.
CODE_HEADING = re.compile(r"(#{2,3}) ([A-Z]{1,2}[0-9]{1,2})(?: |$)")
CODE_ROW = re.compile(r"\| \[([A-Z]{1,2}[0-9]{1,2})\]\(<?([^)\s>]+)>?\) \|")
HEADING = re.compile(r"(#{1,6})\s+(.+?)\s*#*\s*$")
# A commit in the lead: @ and 7–40 hexadecimal digits, in backticks or not; followed by ":" it quotes a file
# (repo@commit:path) and stays out of baseline (ADR-0057 decision 9).
LEAD_COMMIT = re.compile(r"@`?([0-9a-f]{7,40})(?![0-9A-Za-z_])`?(:?)")
# The date line: the first non-empty line of the lead starts with a label ending in 日期, a full-width colon and a date.
DATE_LINE = re.compile(r"(?:- )?[^\s：]*日期：(\d{4}-\d{2}-\d{2})")

RECORD_KEYS = {"kind", "date", "date_end", "task", "tasks", "prs", "merges", "artifacts", "adrs", "findings",
               "resolves"}
BATCH_KEYS = {"batch", "criteria_checked", "criteria_unchecked", "criteria_progress"}


class Schema:
    """The keys a kind allows and requires; `criteria` marks the kinds with a TS-09 criteria line."""

    def __init__(self, allowed: set[str], required: set[str], criteria: bool = False):
        self.allowed = allowed | required | {"kind"}
        self.required = required
        self.criteria = criteria


def record(extra: set[str] = frozenset(), required: set[str] = frozenset(), criteria: bool = False) -> Schema:
    return Schema(RECORD_KEYS | extra, {"date"} | set(required), criteria)


SCHEMAS = {
    "adr": Schema({"relations", "delivers", "concludes", "basis"}, {"date", "status", "projects"}),
    "proposal": Schema({"id", "task", "batch", "criteria", "decided_by"}, {"status"}),
    "start": record({"baseline", "denominators", "context"}, {"task", "baseline"}),
    "batch": record(BATCH_KEYS, {"task", "batch"}, True),
    "close": record(BATCH_KEYS | {"closes"}, {"task", "batch", "closes"}, True),
    "stop": record(BATCH_KEYS, {"task", "batch"}, True),
    "decision": record(BATCH_KEYS, {"task", "batch"}, True),
    # tasks is given when the record changes task or milestone rows; a plan change that only changes
    # other parts of a plan (rules, tags) has none (owner, 2026-11-12).
    "plan-change": record({"criteria_reopened"}),
    "owner-pause": record(required={"tasks"}),
    "founding": record({"projects"}, {"projects"}),
    "instantiation": record({"projects"}, {"projects"}),
    "checkpoint": record({"tag", "commit"}, {"tag", "commit"}),
    "sample": record({"sample", "event"}, {"sample", "event"}),
    "maintenance": record(),
    "review": record(),
    "reply": record(),
    "directive": record(),
    "step": record(required={"task"}),
    "integration": record(required={"tasks"}),
    # The four kinds (ADR-0057); the keys that depend on the place inside docs/research/ are checked by check_four_kind.
    "research": Schema({"baseline", "codes", "projects", "lifecycle", "successor"}, {"date"}),
    "architecture": Schema({"lifecycle", "successor"}, {"projects"}),
    "governance": Schema({"lifecycle", "successor"}, {"projects"}),
    "product": Schema({"lifecycle", "successor"}, {"projects"}),
}
RECORD_KINDS = set(SCHEMAS) - {"adr", "proposal"} - set(FOUR_KINDS)


def split_front_matter(text: str) -> tuple[list[str] | None, int]:
    """Return the lines between the delimiters and the number of file lines the block occupies
    (both delimiters included), or (None, 0) when the text has no closed front matter."""
    lines = text.splitlines()
    if not lines or lines[0] != DELIMITER:
        return None, 0
    for index in range(1, len(lines)):
        if lines[index] == DELIMITER:
            return lines[1:index], index + 1
    return None, 0


def blank_front_matter(text: str) -> str:
    """Replace the front matter by as many empty lines, so that body line numbers stay the same."""
    _, size = split_front_matter(text)
    if not size:
        return text
    return "\n" * size + "".join(text.splitlines(keepends=True)[size:])


class Context:
    """Facts of the repository that references are checked against."""

    def __init__(self, root: Path, texts: dict[Path, str], docs: dict[Path, str], rules: list | None = None):
        self.root = root
        self.texts = texts
        self.docs = docs
        self.rules = rules or []
        self.tables: dict[str, dict[str, list[tuple[int, str, str]]]] = {}
        self.defined: set[str] = set()
        self.cancelled: set[str] = set()
        for project in PROJECTS:
            for plan in sorted((root / "plans").glob(f"{project.name}-*.md")):
                text = docs.get(plan.resolve())
                if text is None or not project.stage_file.fullmatch(plan.name):
                    continue
                span = section_span(text, CANCELLED_HEADING)
                for number, cells in rows(text):
                    if cells and project.ident.fullmatch(cells[0]):
                        cancelled = span is not None and span[0] <= number <= span[1]
                        (self.cancelled if cancelled else self.defined).add(cells[0])
        system = docs.get((root / "archive/plans/archive/system.md").resolve(), "")
        self.system = {cells[0] for _, cells in rows(system) if cells and SYSTEM_ID.fullmatch(cells[0])}
        self.adrs: dict[int, Path] = {}
        for path in sorted((root / "docs/decisions").glob("*.md")):
            found = ADR_FILE.fullmatch(path.name)
            if found and path.name != DECISION_ALIAS:
                self.adrs[int(found[1])] = path.resolve()

    def exists(self, value: str) -> bool:
        """Whether `value` is a path of a file in this repository: the file is at that path or, once moved
        into the archive directory, at archive/<value> (ADR-0055 decision 16)."""
        parts = Path(value).parts
        return (bool(parts) and not value.startswith("/") and ".." not in parts and parts[0] not in IGNORED
                and ((self.root / value).is_file() or (self.root / ARCHIVE / value).is_file()))

    def prose(self, value: str) -> str | None:
        """The prose (check-docs.py) of the Markdown file of this repository at `value` or at archive/<value>."""
        for candidate in (self.root / value, self.root / ARCHIVE / value):
            text = self.docs.get(candidate.resolve())
            if text is not None:
                return text
        return None

    def default_lifecycle(self, value: str) -> str | None:
        """The default lifecycle of the category of the path `value` (docs/governance/documents.md#类别表)."""
        keys = categorise(value, self.rules)
        return next((rule.default for rule in self.rules if len(keys) == 1 and rule.key == keys[0]), None)

    def code_table(self, group: str) -> dict[str, list[tuple[int, str, str]]]:
        """The code table of a target group (TARGET_GROUPS): code -> [(line, linked file, anchor)] for the rows of
        the section CODE_SECTION_HEADING that link a code; empty for a group without a table."""
        if group in self.tables:
            return self.tables[group]
        page = TARGET_GROUPS[group][1]
        table: dict[str, list[tuple[int, str, str]]] = {}
        text = (self.prose(page) or "") if page else ""
        lines = text.splitlines()
        span = section_span(text, CODE_SECTION_HEADING) if text else None
        for number in range(span[0], span[1] + 1) if span else ():
            found = CODE_ROW.match(lines[number - 1])
            if found:
                target, _, anchor = found[2].partition("#")
                linked = posixpath.normpath(posixpath.join(posixpath.dirname(page), unquote(target)))
                table.setdefault(found[1], []).append((number, linked, unquote(anchor)))
        self.tables[group] = table
        return table

    def code_owners(self, code: str, group: str) -> list[str]:
        """The projects of the other target groups whose code tables list `code`."""
        return [TARGET_GROUPS[other][0] for other in TARGET_GROUPS if other != group and code in self.code_table(other)]


class Document:
    """One document with front matter and the place it is checked in."""

    def __init__(self, ctx: Context, relative: Path, kind: str, data: dict, template: bool, number: int | None):
        self.ctx = ctx
        self.relative = relative
        self.kind = kind
        self.data = data
        self.template = template
        self.number = number  # the ADR number, for ADRs
        self.errors: list[str] = []

    def error(self, message: str, line: int = 1) -> None:
        self.errors.append(f"{self.relative}:{line}: {message}")

    def history(self) -> bool:
        return "history" in self.relative.parts or "decisions" in self.relative.parts

    # Reference grammar (docs/governance/metadata.md#引用的写法); each returns an error or None.

    def task_ref(self, value, task_only: bool = False) -> str | None:
        if not isinstance(value, str):
            return f"{value!r} is not a task or milestone ID"
        for project in PROJECTS:
            found = project.ident.fullmatch(value)
            if found:
                if task_only and found[5] is None:
                    return f"{value} is a milestone, not a task"
                if value in self.ctx.defined:
                    return None
                if value in self.ctx.cancelled:
                    return None if self.history() else f"cancelled ID {value} is named only in history and ADRs"
                return f"undefined {project.name} stage ID {value}"
        if is_retired(value, KYTO):
            return None if retired_exempt(self.relative) else f"retired ID {value}"
        if task_only and not re.search(r"/T\d{2}$", value):
            return f"{value} is not a task ID"
        if SYSTEM_ID.fullmatch(value):
            return None if value in self.ctx.system else f"undefined archived System ID {value}"
        if CAS_ID.fullmatch(value):
            return None if self.history() else f"archived CAS ID {value} is named only in history and ADRs"
        return f"{value!r} is not a task or milestone ID"

    def adr_ref(self, value) -> str | None:
        found = ADR_REF.fullmatch(value) if isinstance(value, str) else None
        if not found:
            return f"{value!r} is not an ADR reference (ADR-NNNN)"
        return None if int(found[1]) in self.ctx.adrs else f"{value} does not exist"

    def criterion_ref(self, value) -> str | None:
        if not isinstance(value, str) or value.count("#") != 1:
            return f"{value!r} is not a criterion reference (task ID#Dn)"
        task, key = value.split("#")
        if not CRITERION_KEY.fullmatch(key):
            return f"{value!r} is not a criterion reference (task ID#Dn)"
        return self.task_ref(task, task_only=True)

    def artifact_ref(self, value) -> str | None:
        if not isinstance(value, str):
            return f"{value!r} is not an artifact reference"
        found = ARTIFACT.fullmatch(value)
        if found:
            # Another repository's file, or a file of this repository pinned to a commit; current files
            # of this repository (casxi-build, renamed koine by ADR-0054) are written as repository
            # paths, which are checked to exist.
            if found[1] not in ("casxi-build", "koine") or "@" in value.split(":", 1)[0]:
                return None
            return f"{value!r}: write files of this repository as repository paths"
        if self.ctx.exists(value):
            return None
        return f"{value!r} is neither repo@sha:path, repo:path nor an existing file of this repository"

    def document_ref(self, value) -> str | None:
        return None if isinstance(value, str) and self.ctx.exists(value) else f"{value!r} is not an existing file"

    def successor_ref(self, value) -> str | None:
        """One successor of a legacy document (ADR-0057 decision 4): a document of this repository, a file of
        another repository (repo:path, optionally repo@commit:path), a task or a finding."""
        if not isinstance(value, str):
            return f"{value!r} is not a successor"
        if FINDING.fullmatch(value):
            return None
        if any(project.ident.fullmatch(value) for project in PROJECTS):
            return self.task_ref(value, task_only=True)
        if ARTIFACT.fullmatch(value) or self.ctx.exists(value):
            return self.artifact_ref(value)
        return f"{value!r} is neither a document of this repository, repo:path, a task ID nor a finding ID"

    def context_ref(self, value) -> str | None:
        """One entry of a start record's context (ADR-0056 decisions 2 and 3)."""
        if not isinstance(value, str):
            return f"{value!r} is not a context entry (a repository path or repo@commit:path, as a string)"
        target, hashed, anchor = value.partition("#")
        if hashed and not CONTEXT_ANCHOR.fullmatch(anchor):
            return f"{value!r}: the anchor after # is a heading anchor without spaces"
        if CONTEXT_LINES.search(target):
            return f"{value!r}: context names files and sections, not lines"
        other = CONTEXT_OTHER.fullmatch(target)
        if other:
            repo, commit, path = other[1], other[2], other[3]
            if repo not in REPOS:
                return f"{value!r}: {repo} is not a repository key"
            if repo in THIS_REPOSITORY:
                return f"{value!r}: write files of this repository as repository paths"
            if commit is None:
                return f"{value!r}: write another repository's file as repo@commit:path"
            if not HEX_COMMIT.fullmatch(commit):
                return f"{value!r}: the commit is 7–40 lowercase hexadecimal digits"
            baseline = self.data.get("baseline")
            if not isinstance(baseline, list) or f"{repo}@{commit}" not in baseline:
                return f"{value!r}: {repo}@{commit} is not one of baseline"
            if path.startswith("/") or ".." in Path(path).parts or path.endswith("/"):
                return f"{value!r}: the path is a file path inside {repo}"
        else:
            path = target
            if path.startswith("/") or ".." in Path(path).parts:
                return f"{value!r} is not a path inside this repository"
            if path.endswith("/"):
                return f"{value!r} names a directory; list its files"
            if not self.ctx.exists(path):
                return f"{value!r} is not an existing file of this repository"
        if hashed and not path.endswith(".md"):
            return f"{value!r}: anchors are used only with Markdown files"
        return None

    @staticmethod
    def pattern_ref(pattern: re.Pattern, what: str):
        def check(self, value) -> str | None:
            return None if isinstance(value, str) and pattern.fullmatch(value) else f"{value!r} is not {what}"
        return check

    @staticmethod
    def enum_ref(values: tuple[str, ...]):
        def check(self, value) -> str | None:
            return None if value in values else f"{value!r} is not one of {', '.join(values)}"
        return check

    def resolve_ref(self, value) -> str | None:
        if isinstance(value, str) and (FINDING.fullmatch(value) or OWNER_DECISION.fullmatch(value)):
            return None
        return f"{value!r} is neither a finding nor an owner-decision ID"

    # Value shapes.

    def check_list(self, key: str, value, item) -> None:
        if not isinstance(value, list):
            self.error(f"{key} must be a list")
            return
        if not value:
            self.error(f"{key} is empty; a key without content is left out")
        seen = []
        for entry in value:
            if entry in seen:
                self.error(f"{key} lists {entry!r} twice")
            seen.append(entry)
            message = item(self, entry)
            if message:
                self.error(f"{key}: {message}")

    def check_scalar(self, key: str, value, item) -> None:
        message = item(self, value)
        if message:
            self.error(f"{key}: {message}")

    def check_counter(self, key: str, value, positive_int: bool) -> None:
        """A flow mapping from criterion keys to a count (int) or a "k/n" progress string."""
        if not isinstance(value, dict) or not value:
            self.error(f"{key} must be a non-empty mapping of criterion keys")
            return
        for name, count in value.items():
            if not isinstance(name, str) or not CRITERION_KEY.fullmatch(name):
                self.error(f"{key}: {name!r} is not a criterion key")
            if positive_int:
                if type(count) is not int or count < 1:
                    self.error(f"{key}: {name} must map to a positive integer")
            else:
                found = COUNT.fullmatch(count) if isinstance(count, str) else None
                if not found or int(found[1]) > int(found[2]) or int(found[2]) < 1:
                    self.error(f"{key}: {name} must map to \"k/n\" with k at most n")

    def check_reopened(self, value) -> None:
        """criteria_reopened: a list of {task, after_batch, criteria}; each task is one of `tasks`."""
        if not isinstance(value, list) or not value:
            self.error("criteria_reopened must be a non-empty list")
            return
        tasks = self.data.get("tasks") if isinstance(self.data.get("tasks"), list) else []
        for entry in value:
            if not isinstance(entry, dict) or set(entry) != REOPENED_KEYS:
                self.error(f"criteria_reopened entry {entry!r} needs exactly the keys after_batch, criteria, task")
                continue
            problem = self.task_ref(entry["task"], task_only=True)
            if problem:
                self.error(f"criteria_reopened: {problem}")
            elif entry["task"] not in tasks:
                self.error(f"criteria_reopened: {entry['task']} is not one of tasks")
            if type(entry["after_batch"]) is not int or entry["after_batch"] < 1:
                self.error("criteria_reopened: after_batch must be a positive integer")
            keys = entry["criteria"]
            if (not isinstance(keys, list) or not keys or len(set(map(str, keys))) != len(keys)
                    or not all(isinstance(key, str) and CRITERION_KEY.fullmatch(key) for key in keys)):
                self.error(f"criteria_reopened: criteria {keys!r} must be distinct criterion keys (Dn)")

    def check_relations(self, value) -> None:
        if not isinstance(value, list) or not (value or self.template):
            self.error("relations must be a non-empty list")
            return
        for entry in value:
            if not isinstance(entry, dict):
                self.error("relations: each entry is a flow mapping {type, adr, part}")
                continue
            unknown = set(entry) - RELATION_KEYS
            if unknown:
                self.error(f"relations: unknown keys {', '.join(sorted(map(str, unknown)))}")
            if not {"type", "adr"} <= set(entry):
                self.error("relations: each entry has type and adr")
            if self.template:
                continue
            if "type" in entry and entry["type"] not in RELATION_TYPES:
                self.error(f"relations: {entry['type']!r} is not a relation type")
            if "adr" in entry:
                message = self.adr_ref(entry["adr"])
                if message:
                    self.error(f"relations: {message}")
                elif int(entry["adr"][4:]) == self.number:
                    self.error("relations: an ADR does not relate to itself")
            if "part" in entry and not (isinstance(entry["part"], str) and entry["part"].strip()):
                self.error("relations: part is a non-empty string")


def check_value(doc: Document, key: str, value) -> None:
    """Check one value of a non-template document against the field tables of the governance page."""
    lists = {
        "tasks": Document.task_ref, "prs": Document.pattern_ref(PR, "a PR reference (repo#n)"),
        "merges": Document.pattern_ref(COMMIT, "a commit reference (repo@sha)"),
        "baseline": Document.pattern_ref(COMMIT, "a commit reference (repo@sha)"),
        "artifacts": Document.artifact_ref, "adrs": Document.adr_ref, "decided_by": Document.adr_ref,
        "findings": Document.pattern_ref(FINDING, "a finding ID"), "resolves": Document.resolve_ref,
        "criteria_checked": Document.pattern_ref(CRITERION_KEY, "a criterion key (Dn)"),
        "criteria": Document.pattern_ref(CRITERION_KEY, "a criterion key (Dn)"),
        "projects": Document.enum_ref(PROJECT_KEYS), "delivers": Document.criterion_ref,
        "concludes": Document.pattern_ref(OWNER_DECISION, "an owner-decision ID"),
        "basis": Document.document_ref, "successor": Document.successor_ref,
        "codes": Document.pattern_ref(CODE, "a code (letters and digits, such as KO01, C01 or A1)"),
    }
    if key in lists:
        doc.check_list(key, value, lists[key])
    elif key == "context":
        doc.check_list(key, value, Document.context_ref)
        if isinstance(value, list) and len(value) > CONTEXT_LIMIT:
            doc.error(f"context lists {len(value)} entries; at most {CONTEXT_LIMIT}")
    elif key in {"date", "date_end"}:
        if type(value) is not datetime.date:
            doc.error(f"{key} must be an unquoted date YYYY-MM-DD")
    elif key == "task":
        doc.check_scalar(key, value, Document.task_ref)
    elif key in {"batch", "criteria_unchecked"}:
        if type(value) is not int or value < 1:
            doc.error(f"{key} must be a positive integer")
    elif key == "closes":
        if value is not True:
            doc.error("closes must be true")
    elif key == "criteria_progress":
        doc.check_counter(key, value, positive_int=False)
    elif key == "denominators":
        doc.check_counter(key, value, positive_int=True)
    elif key == "status":
        doc.check_scalar(key, value, Document.enum_ref(ADR_STATUS if doc.kind == "adr" else PROPOSAL_STATUS))
    elif key == "relations":
        doc.check_relations(value)
    elif key == "criteria_reopened":
        doc.check_reopened(value)
    elif key == "tag":
        doc.check_scalar(key, value, Document.pattern_ref(TAG, "a tag reference (repo@tag)"))
    elif key == "commit":
        doc.check_scalar(key, value, Document.pattern_ref(COMMIT, "a commit reference (repo@sha)"))
    elif key == "sample":
        if not (isinstance(value, str) and value.strip()):
            doc.error("sample must be a non-empty string")
    elif key == "event":
        doc.check_scalar(key, value, Document.enum_ref(SAMPLE_EVENTS))
    elif key == "lifecycle":
        doc.check_scalar(key, value, Document.enum_ref(LIFECYCLES))
    elif key == "id":
        doc.check_scalar(key, value, Document.pattern_ref(PROPOSAL_ID, "a stable proposal ID"))


def concrete_values(value) -> list[str]:
    """Strings and dates in a template value that are not placeholders."""
    if isinstance(value, datetime.date):
        return [value.isoformat()]
    if isinstance(value, str):
        return [value] if CONCRETE.search(value) else []
    if isinstance(value, list):
        return [found for entry in value for found in concrete_values(entry)]
    if isinstance(value, dict):
        return [found for entry in value.values() for found in concrete_values(entry)]
    return []


def parse(block: list[str], relative: Path) -> tuple[dict | None, list[str]]:
    """Parse the block under the restrictions of the governance page; line numbers are the file's."""
    errors: list[str] = []
    text = "\n".join(block) + "\n"
    for offset, line in enumerate(block, 2):
        for token, what in (("$", "a dollar sign"), ("`", "a backtick"), ("](", "a Markdown link")):
            if token in line:
                errors.append(f"{relative}:{offset}: front matter contains {what}; prose belongs in the body")
    try:
        tokens = list(yaml.scan(text, Loader=yaml.SafeLoader))
    except yaml.YAMLError as error:
        mark = getattr(error, "problem_mark", None)
        line = mark.line + 2 if mark else 1
        return None, errors + [f"{relative}:{line}: front matter is not valid YAML: {getattr(error, 'problem', error)}"]
    spans = []
    block_mappings = 0
    previous = None
    for token in tokens:
        line = token.start_mark.line + 2
        if isinstance(token, (yaml.AnchorToken, yaml.AliasToken, yaml.TagToken, yaml.DirectiveToken,
                              yaml.DocumentStartToken, yaml.DocumentEndToken)):
            name = type(token).__name__.removesuffix("Token").lower()
            errors.append(f"{relative}:{line}: front matter uses a YAML {name}")
        elif isinstance(token, yaml.BlockMappingStartToken):
            block_mappings += 1
            if block_mappings > 1:
                errors.append(f"{relative}:{line}: nested block mappings are not used; write a flow mapping "
                              "where the field table allows one")
        elif isinstance(token, yaml.ScalarToken):
            spans.append((token.start_mark.index, token.end_mark.index))
            key = isinstance(previous, yaml.KeyToken)
            if token.style in ("|", ">"):
                errors.append(f"{relative}:{line}: block scalars are not used; prose belongs in the body")
            elif token.style == "'":
                errors.append(f"{relative}:{line}: quote strings with double quotes")
            elif token.style is None and not key and not PLAIN.fullmatch(token.value):
                errors.append(f"{relative}:{line}: {token.value!r} is not an ASCII token; write it in double quotes")
        previous = token
    for index, char in enumerate(text):
        if char == "#" and not any(start <= index < end for start, end in spans):
            errors.append(f"{relative}:{text.count(chr(10), 0, index) + 2}: front matter contains a YAML comment")
    if errors:
        return None, errors

    class Loader(yaml.SafeLoader):
        """SafeLoader that rejects duplicate keys instead of keeping the last one."""

    def mapping(loader, node, deep=False):
        keys = []
        for key_node, _ in node.value:
            key = loader.construct_object(key_node, deep=deep)
            if key in keys:
                raise yaml.constructor.ConstructorError(None, None, f"duplicate key {key!r}", key_node.start_mark)
            keys.append(key)
        return yaml.SafeLoader.construct_mapping(loader, node, deep)

    Loader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, mapping)
    try:
        data = yaml.load(text, Loader=Loader)
    except yaml.YAMLError as error:
        mark = getattr(error, "problem_mark", None)
        line = mark.line + 2 if mark else 1
        return None, [f"{relative}:{line}: front matter is not valid YAML: {getattr(error, 'problem', error)}"]
    if not isinstance(data, dict):
        return None, [f"{relative}:2: front matter must be a mapping"]
    bad = [key for key in data if not isinstance(key, str) or not KEY.fullmatch(key)]
    if bad:
        return None, [f"{relative}:2: keys are ASCII snake_case: {', '.join(map(repr, bad))}"]
    return data, []


def original_path(relative: Path) -> Path:
    """The path a file had before it moved into the archive directory: `relative` without the leading
    archive/ (ADR-0055 decision 16). Other paths, plans/archive/ and progress/archive/ among them, are
    returned unchanged."""
    return Path(normalise(relative.as_posix()))


def location(relative: Path) -> str:
    """Which kind of document a path is: adr, alias, proposal, record, template, or other. A file in the
    archive directory is placed by its original path."""
    relative = original_path(relative)
    parts = relative.parts
    if parts[:2] == ("docs", "decisions") and len(parts) == 3:
        if relative.name == DECISION_ALIAS:
            return "alias"
        return "adr" if ADR_FILE.fullmatch(relative.name) else "other"
    if parts[:2] == ("docs", "proposals") and len(parts) == 3 and not relative.name.startswith("cas-"):
        return "proposal"
    if (parts[:2] == ("progress", "history") and len(parts) == 4 and parts[2] in RECORD_DIRS
            and DATED_FILE.fullmatch(relative.name)):
        return "record"
    if parts[0] == "templates" and len(parts) == 2 and relative.name != FROZEN_TEMPLATE:
        return "template"
    return "other"


def required(relative: Path, place: str) -> bool:
    """Whether the document at `relative` must carry front matter."""
    if place == "adr":
        return int(relative.name[:4]) >= ADR_REQUIRED_FROM
    return place in {"proposal", "record", "template"}


def document_rules(root: Path) -> tuple[list, list]:
    """The category table and the frozen list of docs/governance/documents.md; empty when the page is missing
    (its errors are reported by check_documents.py)."""
    page = root / RULES_PAGE
    return load_rules(page.read_text(), []) if page.is_file() else ([], [])


def four_kind_place(relative: Path, rules: list, frozen: list) -> str:
    """research, architecture, governance or product for a file the category table places in the category of that
    name, "frozen" for frozen material of these categories (it carries no front matter), else "other". A file in
    the archive directory is placed by its original path."""
    path = original_path(relative).as_posix()
    keys = categorise(path, rules)
    if len(keys) != 1 or keys[0] not in FOUR_KINDS:
        return "other"
    return "frozen" if is_frozen_material(path, frozen) else keys[0]


def added_dates(root: Path) -> tuple[dict[str, datetime.date] | None, set[str], str | None]:
    """The add dates of the committed files of the four kinds (ADR-0057 decision 16), the committed paths and a
    warning.

    The add date of a path is the author date (America/Los_Angeles) of the most recent non-merge commit that added
    it; a path that only merge commits added (in a conflict resolution) takes the date of the most recent merge none
    of whose parents had it. That is git log -c, which lists for a merge only the files that differ from all its
    parents: git log -m compares each parent in turn, so every later merge of a branch that forked before the path
    existed would list it again and move its date. Renames count as additions of the new path. Outside a git
    checkout whose top level is `root` (test fixtures) nothing is read; in a shallow clone the add dates are unknown
    and a warning says so. In both cases the dates are None, and no file of the four kinds is required to carry
    front matter."""
    def git(*args: str) -> str:
        env = dict(os.environ, TZ="America/Los_Angeles")
        return subprocess.run(["git", "-C", str(root), "-c", "core.quotepath=off", *args], capture_output=True,
                              text=True, check=True, env=env).stdout
    try:
        if Path(git("rev-parse", "--show-toplevel").strip()).resolve() != root.resolve():
            return None, set(), None
        if git("rev-parse", "--is-shallow-repository").strip() == "true":
            return None, set(), (f"shallow clone: the add dates of research, architecture, governance and product "
                                 f"files are unknown, so none is required to carry front matter ({GUIDE}#哪里必需)")
        committed = set(git("ls-tree", "-r", "--name-only", "HEAD", "--", *FOUR_KIND_DIRS).splitlines())
        log = git("log", "-c", "--diff-filter=A", "--no-renames", "--name-only", "--no-show-signature", "--no-color",
                  "--date=format-local:%Y-%m-%d", "--format=@%P %ad", "--", *FOUR_KIND_DIRS)
    except (OSError, subprocess.CalledProcessError):
        return None, set(), None
    plain: dict[str, datetime.date] = {}
    merged: dict[str, datetime.date] = {}
    merge, day = False, None
    for line in log.splitlines():
        if line.startswith("@"):
            parts = line[1:].split()
            merge, day = len(parts) > 2, datetime.date.fromisoformat(parts[-1])
        elif line and day is not None:
            (merged if merge else plain).setdefault(line, day)  # the log lists the most recent commit first
    return {**merged, **plain}, committed, None


def four_kind_missing(relative: Path, added: tuple[dict[str, datetime.date] | None, set[str], str | None]) -> str | None:
    """Why a file of the four kinds without front matter must have it, or None (ADR-0057 decision 14): it is not
    committed yet, or git added it on or after FOUR_KINDS_FROM. Without add dates nothing is required."""
    dates, committed, _ = added
    path = relative.as_posix()
    if dates is None:
        return None
    if path not in committed:
        return "the file is not committed yet, and new research, architecture, governance and product files carry it"
    day = dates.get(path)
    if day is not None and day >= FOUR_KINDS_FROM:
        return f"added on {day.isoformat()}, on or after {FOUR_KINDS_FROM.isoformat()}"
    return None


def research_place(path: str) -> tuple[str, str | None]:
    """Where a research path is (ADR-0057 decision 1): ("domain", group) in a target group directory,
    ("foundations", group) for the foundations page of a group, ("topical", None) for the other files of
    docs/research/, and ("unknown", directory) in a directory that is not a target group."""
    parts = path.split("/")
    if len(parts) == 4:
        return ("domain", parts[2]) if parts[2] in TARGET_GROUPS else ("unknown", parts[2])
    group = next((group for group in TARGET_GROUPS if parts[-1] == f"{group}-foundations.md"), None)
    return ("foundations", group) if group else ("topical", None)


def heading_anchors(body: str) -> dict[int, str]:
    """The anchor of the heading on each line of a prose body, computed as check-docs.py computes anchors (GitHub's
    slugs, with -1, -2 … for repeated ones)."""
    seen: dict[str, int] = {}
    found: dict[int, str] = {}
    for number, line in enumerate(body.splitlines(), 1):
        heading = HEADING.fullmatch(line)
        if not heading:
            continue
        text = re.sub(r"<[^>]+>", "", re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", heading[2]))
        slug = re.sub(r"[^\w\- ]", "", text.lower()).replace(" ", "-")
        found[number] = f"{slug}-{seen[slug]}" if seen.get(slug) else slug
        seen[slug] = seen.get(slug, 0) + 1
    return found


def lead_lines(body: str) -> list[tuple[int, str]]:
    """The lead of a prose body: the lines between the title and the first level-2 heading, with line numbers."""
    lines = body.splitlines()
    title = next((index for index, line in enumerate(lines) if line.startswith("# ")), None)
    if title is None:
        return []
    lead = []
    for index in range(title + 1, len(lines)):
        if lines[index].startswith("## "):
            break
        lead.append((index + 1, lines[index]))
    return lead


def check_codes(doc: Document, body: str, group: str) -> None:
    """codes of a target research domain document (ADR-0057 decisions 6 and 7): the code sections of the body, in
    their order; codes of the document's domain only; and the group's code table."""
    codes = doc.data.get("codes")
    if not isinstance(codes, list):
        return
    path = original_path(doc.relative).as_posix()
    prefix = doc.relative.name.split("-", 1)[0].upper()
    project, page = TARGET_GROUPS[group]
    anchors = heading_anchors(body)
    sections = [(number, found[2], anchors.get(number, "")) for number, line in enumerate(body.splitlines(), 1)
                if (found := CODE_HEADING.match(line))]
    listed = [code for code in codes if isinstance(code, str) and CODE.fullmatch(code)]
    for code in listed:
        if not re.fullmatch(rf"{prefix}[0-9]{{1,2}}", code):
            owners = doc.ctx.code_owners(code, group)
            other = f"; {code} is a code of {', '.join(owners)}, and a document lists the codes of its own group" \
                if owners else ""
            doc.error(f"codes: {code} is not a code of this document's domain {prefix}{other}")
    body_codes = [code for _, code, _ in sections]
    seen: set[str] = set()
    for number, code, _ in sections:
        if code in seen:
            doc.error(f"the body has a second code section {code}", number)
        elif code not in listed:
            doc.error(f"the code section {code} is not listed in codes", number)
        seen.add(code)
    for code in listed:
        if code not in body_codes:
            doc.error(f"codes lists {code}, but the body has no code section {code}")
    if set(listed) == set(body_codes) and len(listed) == len(body_codes) and listed != body_codes:
        doc.error(f"codes are listed in the order of the code sections: {', '.join(body_codes)}")
    if page is None:
        return
    table = doc.ctx.code_table(group)
    section = {code: anchor for _, code, anchor in sections}
    for code in dict.fromkeys(listed):
        entries = table.get(code, [])
        if not entries:
            doc.error(f"codes: {code} is missing from the code table of {project} ({page}#代码目录)")
        elif len(entries) > 1:
            doc.error(f"codes: the code table of {project} lists {code} {len(entries)} times "
                      f"({', '.join(f'{page}:{line}' for line, _, _ in entries)})")
        elif entries[0][1:] != (path, section.get(code)):
            line, linked, anchor = entries[0]
            doc.error(f"codes: the code table entry of {code} ({page}:{line}) links {linked}#{anchor}, "
                      f"not the section {code} of this document")
    for code, entries in table.items():
        for line, linked, _ in entries:
            if linked == path and code not in listed:
                doc.error(f"the code table of {project} ({page}:{line}) links {code} to this document, "
                          f"but codes does not list it")


def check_four_kind(doc: Document, body: str) -> None:
    """The rules of the four kinds that depend on the place, the lead and other keys (ADR-0057)."""
    data = doc.data
    path = original_path(doc.relative).as_posix()
    life = data.get("lifecycle")
    if life in LIFECYCLES and life == doc.ctx.default_lifecycle(path):
        doc.error(f"lifecycle: {life} is the default of the category {doc.kind}; leave the key out")
    if life == "legacy" and "successor" not in data:
        doc.error("a legacy document names its successors in successor")
    if "successor" in data and life != "legacy":
        doc.error("successor is given only with lifecycle: legacy")
    if doc.kind != "research":
        return
    role, group = research_place(path)
    if role == "unknown":
        doc.error(f"docs/research/{group}/ is not a target group directory ({', '.join(TARGET_GROUPS)}); "
                  f"a new group is added to the group table of {GUIDE} first")
        return
    if role == "topical" and "projects" not in data:
        doc.error("missing keys for topical research: projects")
    if role != "topical" and "projects" in data:
        doc.error("projects: the directory gives the project of target research; leave the key out")
    if role == "domain" and "codes" not in data:
        doc.error("missing keys for a domain document of a target group: codes")
    elif role == "domain":
        check_codes(doc, body, group)
    elif "codes" in data:
        doc.error("codes is used only in the domain documents of the target groups (docs/research/<group>/)")
    lead = lead_lines(body)
    first = next(((number, line) for number, line in lead if line.strip()), None)
    stated = DATE_LINE.match(first[1]) if first else None
    if stated and type(data.get("date")) is datetime.date and data["date"].isoformat() != stated[1]:
        doc.error(f"date {data['date'].isoformat()} differs from the date line ({stated[1]})")
    snapshots = list(dict.fromkeys(found[1] for _, line in lead for found in LEAD_COMMIT.finditer(line)
                                   if not found[2]))
    baseline = data.get("baseline")
    if snapshots and baseline is None:
        doc.error(f"missing baseline: the lead names the snapshot commits {', '.join(snapshots)}")
    if isinstance(baseline, list):
        written = {entry.split("@", 1)[1] for entry in baseline if isinstance(entry, str) and COMMIT.fullmatch(entry)}
        missing = [sha for sha in snapshots if sha not in written]
        extra = sorted(written - set(snapshots))
        if missing:
            doc.error(f"baseline lacks the snapshot commits of the lead: {', '.join(missing)}")
        if extra:
            doc.error(f"baseline lists {', '.join(extra)}, not a snapshot commit of the lead (a quotation "
                      f"repo@commit:path stays in the text)")


def header_bullet(text: str, label: str) -> str | None:
    """The text of the header bullet `- <label>：` (with its continuation lines) between the H1 and the
    first level-2 heading, or None."""
    lines = blank_front_matter(text).splitlines()
    collected: list[str] | None = None
    seen_title = False
    for line in lines:
        if line.startswith("# "):
            seen_title = True
            continue
        if not seen_title:
            continue
        if line.startswith("## "):
            break
        if line.startswith("- "):
            if collected is not None:
                break
            if line.startswith(f"- {label}："):
                collected = [line]
        elif collected is not None:
            collected.append(line)
    return "\n".join(collected) if collected is not None else None


def later_change_note(text: str, number: int) -> bool:
    """Whether an ADR's "后续变更" header bullet (or closing section) names ADR-`number`."""
    bullet = header_bullet(text, "后续变更") or ""
    section = re.search(r"(?ms)^## 后续变更\s*$(.*?)(?=^## |\Z)", text)
    return f"ADR-{number:04}" in bullet + (section[1] if section else "")


def written_before_metadata(relative: Path) -> bool:
    """Whether a dated record was written before ADR-0042 took effect (dated before REQUIRED_FROM)."""
    found = DATED_FILE.fullmatch(relative.name)
    return bool(found) and datetime.date(int(found[1]), int(found[2]), int(found[3])) < REQUIRED_FROM


def legacy_stop(doc: Document, text: str) -> bool:
    """A stop record written before ADR-0042 whose 已勾选判据 header bullet says 无 (LEGACY_STOP_BULLET)."""
    if doc.kind != "stop" or doc.template or location(doc.relative) != "record":
        return False
    bullet = header_bullet(text, "已勾选判据")
    return written_before_metadata(doc.relative) and bullet is not None and bool(LEGACY_STOP_BULLET.match(bullet))


def check_layout(doc: Document, text: str, size: int) -> None:
    """The lines after the block: an empty line, the criteria line and an empty line for batch, close,
    stop and decision records, then the H1. A stop record written before ADR-0042 may have no criteria
    line when its 已勾选判据 header bullet says 无; it then gives criteria_unchecked."""
    lines = text.splitlines()
    after = lines[size:]
    expected = 4 if SCHEMAS[doc.kind].criteria else 2
    if expected == 4 and after[:1] == [""] and len(after) > 1 and after[1].startswith("# ") and legacy_stop(doc, text):
        if doc.data.get("criteria_unchecked") is None:
            doc.error("the 已勾选判据：无 bullet stands for the criteria line only with criteria_unchecked", size + 1)
        return
    if len(after) < expected or after[0] != "" or not after[expected - 1].startswith("# "):
        layout = ("an empty line, the criteria line, an empty line and the title"
                  if expected == 4 else "an empty line and the title")
        doc.error(f"the front matter is followed by {layout}", size + 1)
        return
    if expected == 2:
        return
    line, number = after[1], size + 2
    if after[2] != "":
        doc.error("the criteria line is followed by an empty line", number + 1)
    if doc.template:
        if not line.startswith(("本批勾选：", "本批未勾选")):
            doc.error("the criteria line starts with 本批勾选： or 本批未勾选", number)
        return
    checked = doc.data.get("criteria_checked")
    unchecked = doc.data.get("criteria_unchecked")
    found = CHECKED_LINE.match(line)
    if found:
        keys = []
        for part in found[1].split("、"):
            first, _, last = part.partition("–")
            low, high = int(first[1:]), int((last or first)[1:])
            if low > high:
                doc.error(f"invalid criteria range {part}", number)
            keys.extend(f"D{n}" for n in range(low, high + 1))
        if (not isinstance(checked, list) or not all(isinstance(key, str) for key in checked)
                or set(keys) != set(checked) or len(keys) != len(set(keys))):
            doc.error(f"the criteria line ticks {', '.join(keys)} but criteria_checked is {checked}", number)
        return
    found = UNCHECKED_LINE.match(line)
    if found:
        if unchecked != int(found[1]):
            doc.error(f"the criteria line says 本批未勾选（第 {found[1]} 次） but criteria_unchecked is {unchecked}",
                      number)
        return
    if line.startswith(LEGACY_UNCHECKED) and written_before_metadata(doc.relative) and unchecked is not None:
        return
    doc.error("the first line after the front matter is the criteria line: 本批勾选：Dk… or 本批未勾选（第 n 次）"
              " (TS-09)", number)


def check_document(ctx: Context, relative: Path, text: str, place: str, data: dict) -> Document:
    kind = data.get("kind")
    template = place == "template"
    allowed = ({"adr": {"adr"}, "proposal": {"proposal"}, "template": set(SCHEMAS)}.get(place)
               or ({place} if place in FOUR_KINDS else RECORD_KINDS))
    if place == "record":
        allowed = ({"maintenance"} if original_path(relative).parts[2] == "maintenance"
                   else RECORD_KINDS - {"maintenance"})
    number = int(relative.name[:4]) if place == "adr" else None
    doc = Document(ctx, relative, kind if isinstance(kind, str) else "", data, template, number)
    if kind is None:
        doc.error("front matter has no kind")
        return doc
    if kind not in allowed:
        doc.error(f"kind {kind!r} is not used here; expected {', '.join(sorted(allowed))}")
        return doc
    schema = SCHEMAS[kind]
    unknown = sorted(set(data) - schema.allowed)
    if unknown:
        doc.error(f"unknown keys for kind {kind}: {', '.join(unknown)}")
    missing = sorted(schema.required - set(data))
    if missing:
        doc.error(f"missing keys for kind {kind}: {', '.join(missing)}")
    if schema.criteria:
        present = [key for key in ("criteria_checked", "criteria_unchecked") if key in data]
        if len(present) != 1 and not (template and present):
            doc.error("exactly one of criteria_checked and criteria_unchecked is given (TS-09)")
    _, size = split_front_matter(text)
    check_layout(doc, text, size)
    if template:
        for key, value in data.items():
            if key == "relations":
                doc.check_relations(value)
            for found in concrete_values(value):
                doc.error(f"{key}: template values are placeholders, not concrete identifiers: {found!r}")
            if key == "context" and isinstance(value, list):
                for entry in value:
                    if isinstance(entry, str) and PATH_LIKE.search(entry) and not CONCRETE.search(entry):
                        doc.error(f"context: template values are placeholders, not paths: {entry!r}")
        return doc
    for key in sorted(set(data) & schema.allowed - {"kind"}):
        check_value(doc, key, data[key])
    if place == "record":
        found = DATED_FILE.fullmatch(relative.name)
        day = datetime.date(int(found[1]), int(found[2]), int(found[3]))
        if type(data.get("date")) is datetime.date and data["date"] != day:
            doc.error(f"date must be the file name's date {day.isoformat()}")
        end = data.get("date_end")
        if type(end) is datetime.date and type(data.get("date")) is datetime.date and end <= data["date"]:
            doc.error("date_end is later than date")
        if kind == "start" and "context" in data and day < CONTEXT_FROM:
            doc.error(f"context is used in start records dated {CONTEXT_FROM.isoformat()} or later; earlier ones "
                      "are not backfilled (ADR-0056)")
    if kind in FOUR_KINDS:
        check_four_kind(doc, ctx.docs.get((ctx.root / relative).resolve(), blank_front_matter(text)))
    if kind == "adr":
        bullet = header_bullet(text, "日期")
        stated = re.search(r"\d{4}-\d{2}-\d{2}", bullet or "")
        if not stated:
            doc.error("the ADR has no 日期 header bullet with a date")
        elif type(data.get("date")) is datetime.date and data["date"].isoformat() != stated[0]:
            doc.error(f"date {data['date'].isoformat()} differs from the 日期 bullet ({stated[0]})")
    if kind == "proposal":
        if data.get("status") == "decided" and not data.get("decided_by"):
            doc.error("a decided proposal names the ADRs in decided_by")
        if data.get("decided_by") and data.get("status") not in {"decided", "superseded"}:
            doc.error("decided_by is given only for decided or superseded proposals")
        if ("batch" in data or "criteria" in data) and "task" not in data:
            doc.error("batch and criteria are given only with task")
    return doc


def validate_metadata(root: Path, texts: dict[Path, str],
                      docs: dict[Path, str]) -> tuple[list[str], list[str], dict[str, int]]:
    """Check the front matter of every Markdown file in `texts` (absolute path to raw text); `docs`
    holds the same files after check-docs.py removed the front matter and fenced code. Returns the
    errors, the warnings and the counts."""
    errors: list[str] = []
    warnings: list[str] = []
    found: list[tuple[Path, Path, str, str, list[str], int]] = []
    rules, frozen = document_rules(root)
    added = None
    for path in sorted(texts):
        relative = path.relative_to(root)
        text = texts[path]
        place = location(relative)
        if place == "other":
            place = four_kind_place(relative, rules, frozen)
        block, size = split_front_matter(text)
        lines = text.splitlines()
        if block is None:
            if lines and lines[0] == DELIMITER:
                errors.append(f"{relative}:1: unclosed front matter")
            elif lines and lines[0].lstrip("\ufeff") == DELIMITER:
                errors.append(f"{relative}:1: front matter starts at line 1 without a byte-order mark")
            elif next((line for line in lines if line.strip()), None) == DELIMITER:
                errors.append(f"{relative}:1: front matter starts at line 1; nothing precedes it")
            elif place in {"adr", "proposal", "record", "template"} and required(relative, place):
                errors.append(f"{relative}:1: missing front matter (ADR-0042; see {GUIDE})")
            elif place in FOUR_KINDS:
                if added is None:
                    added = added_dates(root)
                    if added[2]:
                        warnings.append(added[2])
                message = four_kind_missing(relative, added)
                if message:
                    errors.append(f"{relative}:1: missing front matter: {message} (ADR-0057; see {GUIDE}#哪里必需)")
            continue
        if place == "alias":
            errors.append(f"{relative}:1: the historical decision alias carries no front matter")
            continue
        if place == "frozen":
            errors.append(f"{relative}:1: frozen material carries no front matter ({RULES_PAGE}#冻结清单, ADR-0055)")
            continue
        if place == "other":
            errors.append(f"{relative}:1: front matter is used only in ADRs, proposals other than cas-*.md, "
                          f"dated records in progress/history/{{{','.join(RECORD_DIRS)}}}/, templates and research, "
                          f"architecture, governance and product pages that are not frozen ({GUIDE})")
            continue
        found.append((path, relative, text, place, block, size))
    if found and yaml is None:
        return errors + [f"PyYAML is not installed; run {INSTALL} (ADR-0042)"], warnings, {"metadata": len(found)}
    ctx = Context(root, texts, docs, rules)
    adrs: list[Document] = []
    records: list[Document] = []
    for path, relative, text, place, block, size in found:
        data, parse_errors = parse(block, relative)
        if parse_errors:
            errors.extend(parse_errors)
            continue
        doc = check_document(ctx, relative, text, place, data)
        errors.extend(doc.errors)
        if doc.kind == "adr" and not doc.template and not doc.errors:
            adrs.append(doc)
        if place == "record" and (not doc.errors or doc.kind in TICKING_KINDS):
            records.append(doc)
    for doc in adrs:
        for entry in doc.data.get("relations", []):
            target = ctx.adrs.get(int(entry["adr"][4:]))
            if entry["type"] in NOTED_RELATIONS and target and not later_change_note(texts.get(target, ""), doc.number):
                remedy = ("add the note to its 后续变更 bullet in the same PR" if LATER_CHANGE_ERRORS
                          else "the ADR backfill adds it")
                message = (f"{doc.relative}: {entry['adr']} has no 后续变更 note naming ADR-{doc.number:04} "
                           f"({entry['type']}); {remedy}")
                (errors if LATER_CHANGE_ERRORS else warnings).append(message)
    errors.extend(check_reopened_criteria(records))
    return errors, warnings, {"metadata": len(found)}


def check_reopened_criteria(records: list[Document]) -> list[str]:
    """Cross-record checks of criteria_reopened (MD-19). Batch numbers order a task's records, so
    records of one date stay ordered. A plan change reopens only criteria that a record of the task
    up to after_batch checked; once the task has a close record, every reopened criterion has been
    checked again by a record with a later batch, so the state derived from the records (guardrail
    10) is complete. Ticking records with other errors still count here, so their errors are not
    followed by a misleading "no batch" error; plan changes with other errors are not checked."""
    ticks: dict[str, list[tuple[int, set[str], bool]]] = {}
    for doc in records:
        if doc.kind in TICKING_KINDS and isinstance(doc.data.get("task"), str) and type(doc.data.get("batch")) is int:
            checked = doc.data.get("criteria_checked")
            ticks.setdefault(doc.data["task"], []).append(
                (doc.data["batch"], {key for key in checked if isinstance(key, str)} if isinstance(checked, list) else set(),
                 doc.kind == "close"))
    errors: list[str] = []
    for doc in records:
        if doc.kind != "plan-change" or doc.errors:
            continue
        for entry in doc.data.get("criteria_reopened", []):
            task, after, keys = entry["task"], entry["after_batch"], entry["criteria"]
            own = ticks.get(task, [])
            if not any(batch == after for batch, _, _ in own):
                doc.error(f"criteria_reopened: {task} has no batch {after} record")
                continue
            for key in keys:
                if not any(batch <= after and key in checked for batch, checked, _ in own):
                    doc.error(f"criteria_reopened: no record of {task} up to batch {after} checked {key}")
                elif any(closes for _, _, closes in own) and not any(
                        batch > after and key in checked for batch, checked, _ in own):
                    doc.error(f"criteria_reopened: {task} is closed, but {key}, reopened after batch {after}, "
                              f"was not checked again by a later batch")
        errors.extend(doc.errors)
    return errors

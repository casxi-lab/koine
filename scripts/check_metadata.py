"""Validate the YAML front matter of koine documents (ADR-0042).

The rules are written in docs/governance/metadata.md; this module implements them. A document's
front matter starts at line 1 with a line "---" and ends at the next line that is exactly "---".
The content is parsed with PyYAML (pinned with hashes in requirements.txt) and must be a mapping
whose "kind" selects the schema: "adr" for ADRs, "proposal" for proposals and a record kind for
history records. Templates carry the front matter of the record they produce and are checked for
their keys only.

Since koine/0.3/A01/T00 batch 2 the extractor checks where front matter is required and where it may appear, the
values of the keys (other than the paths of artifacts, basis and context, and relations), the templates' placeholders,
the four kinds' lifecycle, successor, place, lead and codes, and reopened criteria (atlas/extractor/sources/
front-matter.ts; progress/data/koine-0.3/a01-t00-port-map.tsv); this module still places a file (location,
four_kind_place) to choose the kinds it may have. Front matter may appear in ADRs (docs/decisions/NNNN-*.md, not the
historical alias), proposals (docs/proposals/*.md except the frozen cas-*.md records), dated history records in the
directories of RECORD_DIRS, the templates (except the frozen cas-proposal-record.md) and the four kinds' pages.
Records dated before REQUIRED_FROM were written before ADR-0042 and keep two legacy shapes that the
backfill did not rewrite (LEGACY_UNCHECKED and LEGACY_STOP_BULLET).

Frozen material moved into the archive directory keeps the identity of its original path (ADR-0055
decision 16, docs/governance/documents.md#归档目录): a file at archive/<original path> is placed by its
original path (original_path), and a path value of this repository that names the original path of such a
file names that file (Context.exists). Files that have not moved are judged as before.

Start records may list the files and sections to read before the work in "context" (ADR-0056,
docs/governance/metadata.md#开工记录): paths of this repository, atlas/ included, which must exist, and files of
other repositories as repo@commit:path whose repo@commit is one of the record's baseline; either may end in a
heading anchor of a Markdown file. Since ADR-0070 (decision 4, OD-D93) an entry may name lines instead of an anchor,
":line" or ":first–last": another repository's entry as repo@commit:path:lines, an entry of this repository as
koine@commit:path:lines (or casxi-build@…) with that repo@commit one of baseline, the only form in which this
repository's file is pinned. The key is optional, left out when nothing is listed, and used from CONTEXT_FROM on:
start records written before that day were not backfilled and do not carry it.

Dated records from SIZE_FROM on are measured (TS-19, ADR-0073): more than SIZE_WARNING bytes is a warning, more than
SIZE_LIMIT bytes an error; the file is counted whole, front matter included. Earlier records are not measured.

Research, architecture, governance and product pages carry front matter of their own kinds (ADR-0057,
docs/governance/metadata.md#研究架构治理与产品): a file is one of these four kinds when the category table of
docs/governance/documents.md places it in the category of that name and it is not frozen material, which carries
no front matter. This module checks their kind and keys; the facts research repeats from its body (the date line,
the snapshot commits and the codes) are compared by the extractor.

The kinds, the keys each kind allows and requires, the enumerated values, the repository and project keys, the
relation types and the target groups are read from the tables of docs/governance/metadata.md
(read_rules), the page that states them; this module keeps no copy. A table that cannot be read is an error that names
it, and nothing else is checked then.

check-docs.py replaces the block by empty lines before its body checks (title count, math, links,
tables and identifier references), so those checks do not see the front matter and their line
numbers stay those of the file; this module checks the block instead.
"""
from __future__ import annotations

import datetime
from pathlib import Path
import posixpath
import re
from urllib.parse import unquote

from check_documents import ARCHIVE, RULES_PAGE, categorise, is_frozen_material, load_rules, normalise
from check_krepi_stages import TABLE_RULE, cells_of, section_span
# heading_anchors is no longer called here since batch 2; scripts/test_heading_anchors.py reads it from this module
# until batch 3 deletes the module (koine/0.3/A01/T00 D5).
from heading_anchors import heading_anchors  # noqa: F401

try:
    import yaml
except ImportError:  # Reported by validate_metadata with the install command.
    yaml = None

INSTALL = ".venv/bin/python -m pip install --require-hashes -r requirements.txt"
GUIDE = "docs/governance/metadata.md"
DELIMITER = "---"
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
# The day after the merge of ADR-0073 (decisions 1 and 2). Dated records from this day on are measured in bytes of
# the file (UTF-8, front matter included): above SIZE_WARNING a warning, above SIZE_LIMIT an error. Long tables go to
# data files under progress/data/, which are not records. Records dated earlier are not measured and not rewritten.
SIZE_FROM = datetime.date(2026, 12, 2)
SIZE_WARNING = 8 * 1024
SIZE_LIMIT = 16 * 1024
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

# A context entry of a start record (ADR-0056 decisions 2 and 3): a file, optionally followed by # and a heading
# anchor; another repository's file is repo@commit:path. Since ADR-0070 decision 4 an entry may name lines instead
# (CONTEXT_LINES, ":line" or ":first–last"); this repository's file is then pinned, koine@commit:path:lines.
CONTEXT_OTHER = re.compile(r"([a-z][a-z0-9-]*)(?:@([^:]*))?:(.+)")
CONTEXT_LINES = re.compile(r":(\d+)(?:[-–](\d+))?$")
CONTEXT_ANCHOR = re.compile(r"[^\s#]+")
HEX_COMMIT = re.compile(r"[0-9a-f]{7,40}")
# The repository keys of this repository: its files are written as repository paths.
THIS_REPOSITORY = ("casxi-build", "koine")
ADR_REF = re.compile(r"ADR-(\d{4})")

KEY = re.compile(r"[a-z][a-z0-9_]*")
# Plain (unquoted) scalars are ASCII tokens: identifiers, references, paths, dates and numbers.
# Any other string, such as Chinese text or text with spaces, is written in double quotes.
PLAIN = re.compile(r"[A-Za-z0-9_./@#:-]+")

# The criteria line of TS-09: the first body line of batch, close, stop and decision records.
CHECKED_LINE = re.compile(r"本批勾选：(D\d+(?:[、–]D\d+)*)(?=$|[。，；（ ])")
UNCHECKED_LINE = re.compile(r"本批未勾选（第 (\d+) 次）")
# Records written before ADR-0042 sometimes say only this; the backfill moves such lines unchanged.
LEGACY_UNCHECKED = "本批未勾选判据"
# Stop records written before ADR-0042 that ticked nothing may say so only in this header bullet,
# without a criteria line; the backfill does not add one (ADR-0042 decision 14), so such a record keeps
# the bullet in place of the line and gives criteria_unchecked (owner, 2026-11-12).
LEGACY_STOP_BULLET = re.compile(r"- 已勾选判据：无(?=$|[。，；（ ])")


class Schema:
    """The keys a kind allows and requires; `criteria` marks the kinds with a TS-09 criteria line."""

    def __init__(self, allowed: set[str], required: set[str], criteria: bool = False):
        self.allowed = allowed | required | {"kind"}
        self.required = required
        self.criteria = criteria


# The kinds, keys and values of front matter are read from the tables of docs/governance/metadata.md (Y04 of the koine
# target scope; koine/0.2/A00/T01 D4): this module keeps no copy of them. read_rules finds each table by its section
# and header, as atlas/extractor/lib/metadata.ts does, and reports a table it does not find instead of falling back.
TABLE_ROW = re.compile(r"\|.*\|")
# A leading enumeration of a value cell: `a`、`b` 或 `c`, before the explanation that follows it.
ENUMERATION = re.compile(r"`[^`]+`(?:(?:、|\s*或\s*)`[^`]+`)*")
TOKEN = re.compile(r"`([^`]+)`")
# The terms of the 适用 column of the two field tables of the four kinds: the kinds a term names, and whether it names
# the whole kind (a key required for a part of a kind, such as codes of the domain documents, is checked by
# the extractor, atlas/extractor/sources/front-matter.ts, not by the schema).
APPLIES = {"四类": (("research", "architecture", "governance", "product"), True), "研究": (("research",), True),
           "目标研究的域文档": (("research",), False), "专题研究": (("research",), False),
           "架构": (("architecture",), True), "治理": (("governance",), True), "产品": (("product",), True)}


class Rules:
    """What docs/governance/metadata.md lists (read_rules): repository and project keys, the schemas of the kinds,
    the enumerated values, the relation types and keys, the record kinds that tick criteria and the target research
    groups with their code tables, as (project, code table page or None, the anchor of its section or None)."""

    def __init__(self) -> None:
        self.repos: tuple[str, ...] = ()
        self.project_keys: tuple[str, ...] = ()
        self.adr_status: tuple[str, ...] = ()
        self.proposal_status: tuple[str, ...] = ()
        self.relation_types: tuple[str, ...] = ()
        self.noted_relations: tuple[str, ...] = ()
        self.relation_keys: set[str] = set()
        self.relation_required: tuple[str, ...] = ()
        self.reopened_keys: set[str] = set()
        self.ticking_kinds: tuple[str, ...] = ()
        self.sample_events: tuple[str, ...] = ()
        self.four_kinds: tuple[str, ...] = ()
        self.lifecycles: tuple[str, ...] = ()
        self.target_groups: dict[str, tuple[str, str | None, str | None]] = {}
        self.schemas: dict[str, Schema] = {}
        self.record_kinds: set[str] = set()

    def patterns(self) -> None:
        """The reference patterns that name a repository key (PR, commit, artifact and tag references)."""
        repo = "(?:" + "|".join(re.escape(key) for key in self.repos) + ")"
        self.pr = re.compile(rf"{repo}#[1-9]\d*")
        self.commit = re.compile(rf"{repo}@[0-9a-f]{{7,40}}")
        self.artifact = re.compile(rf"({repo})(?:@[0-9a-f]{{7,40}})?:(\S+)")
        self.tag = re.compile(rf"{repo}@(?![0-9a-f]{{7,40}}$)[A-Za-z0-9][A-Za-z0-9._/-]*")


def page_tables(text: str, section: str) -> list[tuple[int, list[str], list[tuple[int, list[str]]]]]:
    """The tables of the level-2 section `section` of a page (with its subsections), as (header line, header cells
    without backticks, rows as (line, cells as written))."""
    span = section_span(text, re.compile(rf"(?m)^##[ \t]+{re.escape(section)}[ \t]*$"))
    if span is None:
        return []
    lines = text.splitlines()
    tables = []
    index, last = span[0] - 1, min(span[1], len(lines))
    while index < last:
        if TABLE_ROW.fullmatch(lines[index]) and index + 1 < last and TABLE_RULE.fullmatch(lines[index + 1]):
            header = [cell.replace("`", "") for cell in cells_of(lines[index])]
            number, body = index + 1, []
            index += 2
            while index < last and TABLE_ROW.fullmatch(lines[index]):
                body.append((index + 1, cells_of(lines[index])))
                index += 1
            tables.append((number, header, body))
        else:
            index += 1
    return tables


def enumeration(cell: str) -> tuple[str, ...]:
    """The values a cell enumerates at its start (`a`、`b` 或 `c`)."""
    found = ENUMERATION.match(cell)
    return tuple(TOKEN.findall(found[0])) if found else ()


def read_rules(text: str) -> tuple[Rules | None, list[str]]:
    """The rules of docs/governance/metadata.md (its prose: front matter and fenced code are empty lines). Returns
    (None, errors) when a table is missing; each error names it."""
    rules = Rules()
    errors: list[str] = []

    def table(section: str, header: list[str], what: str) -> list[tuple[int, list[str]]]:
        found = [body for _, cells, body in page_tables(text, section) if cells == header]
        if not found:
            errors.append(f"{GUIDE}: no {what} table (| {' | '.join(header)} | under ## {section})")
        return found[0] if found else []

    def key(cells: list[str]) -> str:
        return cells[0].replace("`", "").strip() if cells else ""

    def rows_of(body, column: int) -> dict[str, str]:
        return {key(cells): cells[column] for _, cells in body if len(cells) > column}

    # The repository and project keys: the first columns of the two key tables (ADR-0078 decision 5).
    repo_keys = table("引用的写法", ["仓库键", "仓库", "用于"], "repository key")
    rules.repos = tuple(key(cells) for _, cells in repo_keys if key(cells))
    project_keys = table("引用的写法", ["项目键", "项目", "发现编号的前缀", "决定编号的字母", "主线字母", "代码的形状"],
                         "project key")
    rules.project_keys = tuple(key(cells) for _, cells in project_keys if key(cells))

    adr = table("ADR", ["键", "必填", "值"], "ADR key")
    adr_values = rows_of(adr, 2)
    rules.adr_status = enumeration(adr_values.get("status", ""))
    relations = adr_values.get("relations", "")
    entry = relations.split("：", 1)[1] if "：" in relations else ""
    rules.relation_keys = set(TOKEN.findall(entry))
    rules.relation_required = tuple(name for name in TOKEN.findall(entry) if f"可选的 `{name}`" not in entry)
    if adr and not (rules.adr_status and rules.relation_keys):
        errors.append(f"{GUIDE}: the ADR key table gives no values of status or no keys of relations")
    types = table("ADR", ["type", "正文中的说法", "被关系的 ADR 要加注记"], "ADR relation type")
    rules.relation_types = tuple(key(cells) for _, cells in types)
    rules.noted_relations = tuple(key(cells) for _, cells in types if len(cells) > 2 and cells[2] == "是")
    proposal = table("提案", ["键", "必填", "值"], "proposal key")
    rules.proposal_status = enumeration(rows_of(proposal, 2).get("status", ""))
    if proposal and not rules.proposal_status:
        errors.append(f"{GUIDE}: the proposal key table gives no values of status")

    def schema(body) -> tuple[set[str], set[str]]:
        allowed = {key(cells) for _, cells in body} - {"kind"}
        return allowed, {key(cells) for _, cells in body if len(cells) > 1 and cells[1] == "是"} - {"kind"}

    if adr:
        rules.schemas["adr"] = Schema(*schema(adr))
    if proposal:
        rules.schemas["proposal"] = Schema(*schema(proposal))

    kinds = next(((number, cells, body) for number, cells, body in page_tables(text, "历史记录")
                  if cells and cells[0] == "kind"), None)
    if kinds is None:
        errors.append(f"{GUIDE}: no record kind table (| kind | … | under ## 历史记录)")
    common = table("历史记录", ["键", "值"], "common record key")
    some = table("历史记录", ["键", "种类", "值"], "record key by kind")
    by_kind: dict[str, set[str]] = {}
    previous: tuple[str, ...] = ()
    for _, cells in some:
        kinds_cell = cells[1] if len(cells) > 1 else ""
        named = previous if kinds_cell == "同上" else tuple(TOKEN.findall(kinds_cell))
        previous = named
        for kind in named:
            by_kind.setdefault(kind, set()).add(key(cells))
    other = rows_of(some, 2)
    rules.ticking_kinds = tuple(TOKEN.findall(rows_of(some, 1).get("batch", "")))
    rules.sample_events = enumeration(other.get("event", ""))
    braces = re.search(r"`\{([^}`]*)\}`", other.get("criteria_reopened", ""))
    rules.reopened_keys = {name.strip() for name in braces[1].split(",")} if braces else set()
    if some and not (rules.ticking_kinds and rules.sample_events and rules.reopened_keys):
        errors.append(f"{GUIDE}: the table of keys by kind gives no kinds of batch, values of event or keys of "
                      "criteria_reopened")
    if kinds and common:
        header = kinds[1]
        required_column = next((index for index, cell in enumerate(header) if cell.startswith("必填的键")), None)
        optional_column = next((index for index, cell in enumerate(header) if cell == "另可用的键"), None)
        if required_column is None or optional_column is None:
            errors.append(f"{GUIDE}: the record kind table has no 必填的键 or 另可用的键 column")
        else:
            raw_header = cells_of(text.splitlines()[kinds[0] - 1])[required_column]
            base = set(TOKEN.findall(raw_header)) - {"kind"}
            keys = {key(cells) for _, cells in common} - {"kind"}
            found: dict[str, tuple[set[str], set[str]]] = {}
            for number, cells in kinds[2]:
                kind = key(cells)
                required, optional = base.copy(), set(TOKEN.findall(cells[optional_column]))
                for clause in re.sub(r"（[^）]*）", "", cells[required_column]).split("，"):
                    clause = clause.strip()
                    if clause.startswith("同 "):
                        inherited = TOKEN.findall(clause)[:1]
                        if not inherited or inherited[0] not in found:
                            errors.append(f"{GUIDE}:{number}: the required keys of {kind} name a kind not listed "
                                          "above it")
                            continue
                        required |= found[inherited[0]][0]
                        optional |= found[inherited[0]][1]
                    elif clause.startswith("加 "):
                        required |= set(TOKEN.findall(clause))
                    elif "恰有一个" in clause or "时" in clause.split("`", 1)[0]:
                        optional |= set(TOKEN.findall(clause))
                    elif clause != "—":
                        required |= set(TOKEN.findall(clause))
                found[kind] = (required, optional)
                rules.schemas[kind] = Schema(keys | optional | by_kind.get(kind, set()), required,
                                             kind in rules.ticking_kinds)
            rules.record_kinds = set(found)

    fields = [body for _, cells, body in page_tables(text, "研究、架构、治理与产品")
              if cells == ["键", "适用", "必填", "值"]]
    if len(fields) != 2:
        errors.append(f"{GUIDE}: no two field tables (| 键 | 适用 | 必填 | 值 | under ## 研究、架构、治理与产品)")
    else:
        values = rows_of(fields[0] + fields[1], 3)
        rules.four_kinds = enumeration(values.get("kind", ""))
        rules.lifecycles = enumeration(values.get("lifecycle", ""))
        if not (rules.four_kinds and rules.lifecycles):
            errors.append(f"{GUIDE}: the field tables give no values of kind or lifecycle")
        allowed: dict[str, set[str]] = {kind: set() for kind in rules.four_kinds}
        required: dict[str, set[str]] = {kind: set() for kind in rules.four_kinds}
        for number, cells in fields[0] + fields[1]:
            name = key(cells)
            terms = re.split(r"[、与和，,]", cells[1] if len(cells) > 1 else "")
            for term in filter(None, (part.strip() for part in terms)):
                if term not in APPLIES:
                    errors.append(f"{GUIDE}:{number}: 适用 of {name} names {term!r}, which is not a document kind "
                                  f"this check knows ({', '.join(APPLIES)})")
                    continue
                names, whole = APPLIES[term]
                for kind in names:
                    allowed.setdefault(kind, set()).add(name)
                    if whole and len(cells) > 2 and cells[2] == "是":
                        required.setdefault(kind, set()).add(name)
        for kind in rules.four_kinds:
            rules.schemas[kind] = Schema(allowed[kind] - {"kind"}, required[kind] - {"kind"})
    groups = table("研究、架构、治理与产品", ["目录", "项目", "代码表"], "target research group")
    for number, cells in groups:
        directory = re.fullmatch(r"`?docs/research/([^/`]+)/`?", cells[0].strip()) if cells else None
        project = cells[1].replace("`", "").strip() if len(cells) > 1 else ""
        if not directory or not re.fullmatch(r"[a-z]+", project):
            errors.append(f"{GUIDE}:{number}: a target research group row names docs/research/<directory>/ and a "
                          "project key")
            continue
        link = re.search(r"\]\(<?([^)\s>#]+)#([^)\s>]+)>?\)", cells[2] if len(cells) > 2 else "")
        page = posixpath.normpath(posixpath.join(posixpath.dirname(GUIDE), unquote(link[1]))) if link else None
        rules.target_groups[directory[1]] = (project, page, unquote(link[2]) if link else None)
    if errors:
        return None, errors
    rules.patterns()
    return rules, []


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

    def __init__(self, root: Path, texts: dict[Path, str], docs: dict[Path, str], rules: list | None = None,
                 meta: Rules | None = None):
        self.root = root
        self.texts = texts
        self.docs = docs
        self.rules = rules or []
        self.meta = meta or Rules()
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

    # Reference grammar (docs/governance/metadata.md#引用的写法); each returns an error or None. The other references
    # are checked by the extractor (atlas/extractor/sources/front-matter.ts, koine/0.3/A01/T00 batch 2).

    def adr_ref(self, value) -> str | None:
        found = ADR_REF.fullmatch(value) if isinstance(value, str) else None
        if not found:
            return f"{value!r} is not an ADR reference (ADR-NNNN)"
        return None if int(found[1]) in self.ctx.adrs else f"{value} does not exist"

    def artifact_ref(self, value) -> str | None:
        if not isinstance(value, str):
            return f"{value!r} is not an artifact reference"
        found = self.ctx.meta.artifact.fullmatch(value)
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

    def context_ref(self, value) -> str | None:
        """One entry of a start record's context (ADR-0056 decisions 2 and 3, ADR-0070 decision 4)."""
        if not isinstance(value, str):
            return f"{value!r} is not a context entry (a repository path or repo@commit:path, as a string)"
        target, hashed, anchor = value.partition("#")
        if hashed and not CONTEXT_ANCHOR.fullmatch(anchor):
            return f"{value!r}: the anchor after # is a heading anchor without spaces"
        lines = CONTEXT_LINES.search(target)
        if lines:
            if hashed:
                return f"{value!r}: an entry names lines or a section, not both"
            first, last = int(lines[1]), int(lines[2] or lines[1])
            if first < 1 or last < first:
                return f"{value!r}: the lines are a line number or an ascending range"
            target = target[:lines.start()]
        other = CONTEXT_OTHER.fullmatch(target)
        if other:
            repo, commit, path = other[1], other[2], other[3]
            if repo not in self.ctx.meta.repos:
                return f"{value!r}: {repo} is not a repository key"
            if repo in THIS_REPOSITORY and not lines:
                return f"{value!r}: write files of this repository as repository paths; pin a commit only to name lines"
            if commit is None:
                if repo in THIS_REPOSITORY:
                    return f"{value!r}: write lines of this repository's file as {repo}@commit:path:lines"
                return f"{value!r}: write another repository's file as repo@commit:path"
            if not HEX_COMMIT.fullmatch(commit):
                return f"{value!r}: the commit is 7–40 lowercase hexadecimal digits"
            baseline = self.data.get("baseline")
            if not isinstance(baseline, list) or f"{repo}@{commit}" not in baseline:
                return f"{value!r}: {repo}@{commit} is not one of baseline"
            if path.startswith("/") or ".." in Path(path).parts or path.endswith("/"):
                return f"{value!r}: the path is a file path inside {repo}"
            if repo in THIS_REPOSITORY and not self.ctx.exists(path):
                return f"{value!r}: {path} is not an existing file of this repository"
        else:
            path = target
            if path.startswith("/") or ".." in Path(path).parts:
                return f"{value!r} is not a path inside this repository"
            if path.endswith("/"):
                return f"{value!r} names a directory; list its files"
            if lines:
                return (f"{value!r}: write lines of this repository's file as koine@commit:path:lines, the commit one "
                        "of baseline")
            if not self.ctx.exists(path):
                return f"{value!r} is not an existing file of this repository"
        if hashed and not path.endswith(".md"):
            return f"{value!r}: anchors are used only with Markdown files"
        return None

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

    def check_relations(self, value) -> None:
        if not isinstance(value, list) or not (value or self.template):
            self.error("relations must be a non-empty list")
            return
        for entry in value:
            if not isinstance(entry, dict):
                self.error("relations: each entry is a flow mapping {type, adr, part}")
                continue
            unknown = set(entry) - self.ctx.meta.relation_keys
            if unknown:
                self.error(f"relations: unknown keys {', '.join(sorted(map(str, unknown)))}")
            if not set(self.ctx.meta.relation_required) <= set(entry):
                self.error(f"relations: each entry has {' and '.join(self.ctx.meta.relation_required)}")
            if self.template:
                continue
            if "type" in entry and entry["type"] not in self.ctx.meta.relation_types:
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
    """Check the paths of artifacts, basis and context and the relations of a non-template document; the other values
    are checked by the extractor (atlas/extractor/sources/front-matter.ts, koine/0.3/A01/T00 batch 2)."""
    if key == "artifacts":
        doc.check_list(key, value, Document.artifact_ref)
    elif key == "basis":
        doc.check_list(key, value, Document.document_ref)
    elif key == "context":
        doc.check_list(key, value, Document.context_ref)
        if isinstance(value, list) and len(value) > CONTEXT_LIMIT:
            doc.error(f"context lists {len(value)} entries; at most {CONTEXT_LIMIT}")
    elif key == "relations":
        doc.check_relations(value)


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


def document_rules(root: Path) -> tuple[list, list]:
    """The category table and the frozen list of docs/governance/documents.md; empty when the page is missing
    (its errors are reported by check_documents.py)."""
    page = root / RULES_PAGE
    return load_rules(page.read_text(), []) if page.is_file() else ([], [])


def four_kind_place(relative: Path, rules: list, frozen: list, four_kinds: tuple[str, ...]) -> str:
    """research, architecture, governance or product for a file the category table places in the category of that
    name, "frozen" for frozen material of these categories (it carries no front matter), else "other". A file in
    the archive directory is placed by its original path."""
    path = original_path(relative).as_posix()
    keys = categorise(path, rules)
    if len(keys) != 1 or keys[0] not in four_kinds:
        return "other"
    return "frozen" if is_frozen_material(path, frozen) else keys[0]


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


def record_size(relative: Path, text: str) -> tuple[str | None, str | None]:
    """The error or the warning for the size of a dated record (TS-19, ADR-0073 decisions 1 and 2): records dated
    SIZE_FROM or later over SIZE_LIMIT bytes are an error, over SIZE_WARNING bytes a warning; earlier ones pass."""
    found = DATED_FILE.fullmatch(relative.name)
    if not found or datetime.date(int(found[1]), int(found[2]), int(found[3])) < SIZE_FROM:
        return None, None
    size = len(text.encode("utf-8"))
    remedy = ("write one line of evidence per criterion, move long tables and frozen lists to a data file under "
              "progress/data/ and leave run details to the PR (TS-19, ADR-0073; docs/governance/metadata.md#历史记录)")
    if size > SIZE_LIMIT:
        return f"{relative}: the record has {size} bytes, more than {SIZE_LIMIT} (16 KiB); {remedy}", None
    if size > SIZE_WARNING:
        return None, f"{relative}: the record has {size} bytes, more than {SIZE_WARNING} (8 KiB); {remedy}"
    return None, None


def check_layout(doc: Document, text: str, size: int) -> None:
    """The lines after the block: an empty line, the criteria line and an empty line for batch, close,
    stop and decision records, then the H1. A stop record written before ADR-0042 may have no criteria
    line when its 已勾选判据 header bullet says 无; it then gives criteria_unchecked."""
    lines = text.splitlines()
    after = lines[size:]
    expected = 4 if doc.ctx.meta.schemas[doc.kind].criteria else 2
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
    meta = ctx.meta
    allowed = ({"adr": {"adr"}, "proposal": {"proposal"}, "template": set(meta.schemas)}.get(place)
               or ({place} if place in meta.four_kinds else meta.record_kinds))
    if place == "record":
        allowed = ({"maintenance"} if original_path(relative).parts[2] == "maintenance"
                   else meta.record_kinds - {"maintenance"})
    number = int(relative.name[:4]) if place == "adr" else None
    doc = Document(ctx, relative, kind if isinstance(kind, str) else "", data, template, number)
    if kind is None:
        doc.error("front matter has no kind")
        return doc
    if kind not in allowed:
        doc.error(f"kind {kind!r} is not used here; expected {', '.join(sorted(allowed))}")
        return doc
    schema = meta.schemas[kind]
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
        if "relations" in data:
            doc.check_relations(data["relations"])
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
    holds the same files after check-docs.py removed the front matter and fenced code, and GUIDE among them, whose
    tables give the kinds, keys and values (read_rules). Returns the errors, the warnings and the counts. Without
    those tables nothing is checked: their errors are the result when a file has front matter."""
    errors: list[str] = []
    warnings: list[str] = []
    found: list[tuple[Path, Path, str, str, list[str], int]] = []
    page = docs.get((root / GUIDE).resolve())
    meta, meta_errors = (read_rules(page) if page is not None else
                         (None, [f"{GUIDE} is missing: the kinds, keys and values of front matter are read from it"]))
    if meta is None:
        has_blocks = any(text.splitlines()[:1] == [DELIMITER] for text in texts.values())
        return (meta_errors if has_blocks else []), warnings, {"metadata": 0}
    rules, frozen = document_rules(root)
    for path in sorted(texts):
        relative = path.relative_to(root)
        text = texts[path]
        place = location(relative)
        if place == "other":
            place = four_kind_place(relative, rules, frozen, meta.four_kinds)
        block, size = split_front_matter(text)
        lines = text.splitlines()
        if block is None:
            if lines and lines[0] == DELIMITER:
                errors.append(f"{relative}:1: unclosed front matter")
            elif lines and lines[0].lstrip("\ufeff") == DELIMITER:
                errors.append(f"{relative}:1: front matter starts at line 1 without a byte-order mark")
            elif next((line for line in lines if line.strip()), None) == DELIMITER:
                errors.append(f"{relative}:1: front matter starts at line 1; nothing precedes it")
            continue
        # Where front matter is required and used (missing front matter, the alias, frozen material, other files)
        # is checked by the extractor (atlas/extractor/sources/front-matter.ts, koine/0.3/A01/T00 batch 2).
        if place in {"alias", "frozen", "other"}:
            continue
        found.append((path, relative, text, place, block, size))
    if found and yaml is None:
        return errors + [f"PyYAML is not installed; run {INSTALL} (ADR-0042)"], warnings, {"metadata": len(found)}
    ctx = Context(root, texts, docs, rules, meta)
    adrs: list[Document] = []
    for path, relative, text, place, block, size in found:
        data, parse_errors = parse(block, relative)
        if parse_errors:
            errors.extend(parse_errors)
            continue
        doc = check_document(ctx, relative, text, place, data)
        errors.extend(doc.errors)
        if place == "record":
            error, warning = record_size(relative, text)
            errors.extend([error] if error else [])
            warnings.extend([warning] if warning else [])
        if doc.kind == "adr" and not doc.template and not doc.errors:
            adrs.append(doc)
    for doc in adrs:
        for entry in doc.data.get("relations", []):
            target = ctx.adrs.get(int(entry["adr"][4:]))
            if (entry["type"] in meta.noted_relations and target
                    and not later_change_note(texts.get(target, ""), doc.number)):
                remedy = ("add the note to its 后续变更 bullet in the same PR" if LATER_CHANGE_ERRORS
                          else "the ADR backfill adds it")
                message = (f"{doc.relative}: {entry['adr']} has no 后续变更 note naming ADR-{doc.number:04} "
                           f"({entry['type']}); {remedy}")
                (errors if LATER_CHANGE_ERRORS else warnings).append(message)
    return errors, warnings, {"metadata": len(found)}

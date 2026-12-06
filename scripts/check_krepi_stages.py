"""What check-docs still checks of the stages in the krepi stage format while koine/0.3/A01/T01 moves the checks to
the extractor of atlas/.

Five projects use the format, each with its own identifier prefix and streams (Project, STREAMS): krepi, kalyx and kosmo
use F, P and V; kyto uses E, M and H; koine uses G, C, A and X. The judgments of their stage plans and status pages are
diagnostics of the extractor: the identifiers and definition rows, the progress queue, cancellations, version
checkpoints, references and the dependency graph with its guardrails since batch 1 (atlas/extractor/sources/stages.ts),
and the findings registers, the status rows, the milestone rows and "下一步" of the current status pages with their
active slots since batch 2 (atlas/extractor/sources/stage-pages.ts); npm run sync prints the counts check-docs printed
for them (atlas/README.md#use). Where each function went is progress/data/koine-0.3/a01-t01-port-map.tsv. Batch 3 moves
what is left here and deletes the module:

- the retired krepi ID ledger (check_ledger, through validate_stages and its five entries);
- the project table of the progress overview (validate_overview);
- the readers that the Python side of K04 (scripts/parser_facts.py) still calls: rows, is_task, section_span,
  stage_documents, queue_entries, cells_of and finding_tables, with the Project patterns and the column constants.

The krepi ID ledger retired with ADR-0071 (koine/0.2/G00/T01): it stays at LEDGER as reference and
nothing is appended to it. After the retirement it changes only by the migration exceptions
(docs/governance/documents.md#迁移的例外: links and paths rewritten when it or a file it names moves into
archive/) and by pinning its path:line citations (koine@<commit>:path:line, ADR-0070). ledger_normal removes
exactly what those changes touch: (1) the relative targets of Markdown links and link reference
definitions become repository paths, resolved from the page's directory, without a leading archive/ and
with their #anchor; (2) a repository path in backticks or before ":<line>" loses a leading archive/;
(3) a "<repository key>@<7–40 hex digits>:" right before a path is removed. Headings, tables, text, line
numbers and anchors are all compared. Exactly one of LEDGER and archive/LEDGER exists, and the SHA-256 of
its normalised text equals LEDGER_SHA256, the value at the retirement; any other change is an error. A root
without krepi stage plans has no ledger to check.

The project table of the progress overview (OVERVIEW_PAGE, header OVERVIEW_HEADER) is checked against the stage status
pages (validate_overview, docs/governance/tracking.md#工作状态与验证结果): the first link of each row's record cell
names the current stage status page, and the row's work state is PLANNED when every status row of that page is
PLANNED (also when it has none), else IN PROGRESS. Another value, a value other than the derived one, and a first link
that is not a stage status page are errors. The first link is the first of the cell's inline links, reference links,
autolinks and extended autolinks (overview_link); a stage status page is progress/projects/<project>-<x.y>.md with the
stage plan plans/<project>-<x.y>.md of the same name (the owner's answer of 2026-11-28 to DD-141, OD-D90).
"""
from __future__ import annotations

import hashlib
from pathlib import Path
import posixpath
import re
from urllib.parse import unquote, urlsplit

from heading_anchors import RAW_HTML

# Milestone streams of each project: F feature, P performance and V verification work; kyto has E electrical
# design, M mechanical design and H HIL work instead (owner decision of 2026-11-10, plans/kyto.md); koine has
# G governance rules, C corpus work, A tooling and X external documentation (owner decision of 2026-11-17,
# plans/koine.md).
STREAMS = {"krepi": "FPV", "kalyx": "FPV", "kosmo": "FPV", "kyto": "EMH", "koine": "ACGX"}
LETTERS = "".join(sorted(set("".join(STREAMS.values()))))
# Identifiers of every project share one shape; the prefix and stream are checked by the project's own patterns.
IDENT = re.compile(rf"[a-z]+/(\d+)\.(\d+)/([{LETTERS}])(\d{{2}})(?:/T(\d{{2}}))?")
QUEUE_HEADING = re.compile(r"(?m)^##\s+推进队列\s*$")
# The work states and results of a status row, the columns of a task row (Task ID, deliverable, dependencies, criteria,
# exclusions, budget; task-scoping "任务行") and of a milestone row, and the section of cancelled task IDs with its
# columns, as the Python side of K04 (scripts/parser_facts.py) reads them until batch 3 of koine/0.3/A01/T01.
WORK = {"PLANNED", "IN PROGRESS", "BLOCKED", "COMPLETE"}
RESULT = {"NOT RUN", "PASS", "FAILED", "QUALIFIED"}
TASK_COLUMNS = 6
MILESTONE_COLUMNS = 3
# Heading patterns match within their own line, so the section span keeps the line after the heading.
CANCELLED_HEADING = re.compile(r"(?m)^##[ \t]+取消的任务[ \t]*$")
CANCELLED_COLUMNS = 4
# The findings register of a status page (ADR-0056 decisions 7–12 and 17): the section, the disposed table's
# heading, the columns and the rule row of a table (finding_tables, read by scripts/parser_facts.py).
FINDINGS_HEADING = re.compile(r"(?m)^##[ \t]+发现登记[ \t]*$")
DISPOSED_HEADING = re.compile(r"(?m)^###[ \t]+已处置[ \t]*$")
FINDING_HEADER = ("编号", "日期", "状态", "来源", "发现", "建议归属", "承接任务")
TABLE_RULE = re.compile(r"\|(?:\s*:?-{3,}:?\s*\|)+")
# The project table of the progress overview, the two work states of its rows, the links of a record cell and the
# stage status page the first one names (validate_overview). OVERVIEW_LINKS finds, in the order they are written, code
# spans, raw HTML and images (no links), inline links (a link text may hold escaped and balanced brackets, and code
# spans and raw HTML that hold brackets, _link_text; the destination may be wrapped in spaces and followed by a title
# in "", '' or ()), reference links (full, collapsed or shortcut: links only when the page defines the label,
# DEFINITION, indented by up to three spaces and with nothing after its destination and title), autolinks (URI and
# email) and the extended autolinks of GFM (http://, https:// and www.).
OVERVIEW_PAGE = Path("progress/README.md")
OVERVIEW_HEADER = ["Project", "工作状态", "当前权威记录"]
OVERVIEW_STATES = ("PLANNED", "IN PROGRESS")


def _link_text(name: str, depth: int = 3) -> str:
    """The text of a link or an image as CommonMark matches its brackets: a backslash escapes the next character, code
    spans and raw HTML bind more tightly than the brackets (a run of backticks that no run of the same length closes is
    text), and brackets nest in pairs, here up to `depth` deep. The groups of the backtick runs are named after
    `name`."""
    text = ""
    for level in range(depth + 1):
        ticks = f"{name}{level}"
        closer = rf"(?<!`)(?P={ticks})(?!`)"
        code = rf"(?P<{ticks}>`+)(?!`)(?>.*?{closer}|(?!.*{closer}))"
        text = rf"(?:\\.|{code}|(?>{RAW_HTML.pattern})|[^\[\]\\`]" + (rf"|\[{text}\]" if text else "") + ")*"
    return text


OVERVIEW_LINKS = re.compile(
    r"(?P<code>(?<!`)(?P<ticks>`+)(?!`).+?(?<!`)(?P=ticks)(?!`))"
    rf"|(?P<html>{RAW_HTML.pattern})"
    rf"|(?P<image>!\[{_link_text('alt')}\](?:\([^)]*\)|\[[^\]]*\])?)"
    rf"|\[(?P<text>{_link_text('text')})\]"
    r"(?:\(\s*(?P<inline><[^<>\n]*>|[^)\s]*)(?:\s+(?:\"[^\"]*\"|'[^']*'|\([^()]*\)))?\s*\)"
    r"|\[(?P<label>(?:\\.|[^\[\]\\])*)\])?"
    r"|<(?P<auto>[A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*)>"
    r"|<(?P<email>[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*)>"
    r"|(?P<bare>(?<![A-Za-z])https?://[^\s<]+|(?:^|(?<=[\s(*_\[\]~]))www\.[^\s<]+)")
DEFINITION = re.compile(r"(?m)^ {0,3}\[((?:\\.|[^\[\]\\])+)\]:[ \t]*\n?[ \t]*(?:<([^<>\n]*)>|([^\s<][^\s]*))"
                        r"(?:[ \t]+(?:\"[^\"]*\"|'[^']*'|\([^()]*\)))?[ \t]*$")
STATUS_PAGE = re.compile(r"progress/projects/[a-z]+-\d+\.\d+\.md")
# A milestone page of a split stage (ADR-0066 decision 2): <p>-<x.y>-<milestone>.md beside the stage's index page.
MILESTONE_PAGE = re.compile(r"(?P<stage>[a-z]+-\d+\.\d+)-(?P<milestone>[a-z]\d{2})\.md")
# The retired krepi ID ledger (ADR-0071, koine/0.2/G00/T01, OD-D100): its path, the archive directory the migration
# exceptions may move it or the files it names into, and the SHA-256 of ledger_normal() of the page at the retirement.
# LEDGER_SHA256 was computed on the ADR's PR after the last merge of main into it; changing it changes the check, and
# only an ADR the owner approves changes it.
LEDGER = Path("plans/krepi-id-migration.md")
ARCHIVE = "archive/"
LEDGER_SHA256 = "97458c057512751142a97103761a29619691fc0e5865ab67d6ebef697deddaa3"
# The parts of the ledger that ledger_normal() rewrites: inline link destinations and link reference definitions
# (as check-docs reads them), code spans, a repository path before ":<line>" that starts with archive/, and a
# "<repository key>@<commit>:" right before a path.
LEDGER_LINK = re.compile(r"(?P<head>\]\(|^ {0,3}\[(?:\\.|[^\[\]\\])+\]:[ \t]*)(?P<target><[^<>\n]*>|[^\s()<>]+)",
                         re.M)
LEDGER_CODE = re.compile(r"(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)")
LEDGER_LINE_PATH = re.compile(r"(?<![A-Za-z0-9_./\-@])archive/(?=[A-Za-z0-9_./\-]*:\d)")
LEDGER_CODE_PATH = re.compile(r"(?<![A-Za-z0-9_./\-@])archive/")
LEDGER_PIN = re.compile(r"(?<![A-Za-z0-9_.\-@])[a-z][a-z0-9-]*@[0-9a-f]{7,40}:(?=[A-Za-z0-9_./\-])")


class Project:
    """A project whose stages use this format: its name, stage files, identifier patterns and retired ID ledger."""

    def __init__(self, name: str, ledger: Path | None = None):
        self.name = name
        self.streams = STREAMS[name]
        # The project's retired ID ledger, checked against LEDGER_SHA256 (check_ledger).
        self.ledger = ledger
        self.stage_file = re.compile(rf"{name}-(\d+)\.(\d+)\.md")
        # The groups of IDENT, for this project's prefix and streams only.
        self.ident = re.compile(rf"{name}/(\d+)\.(\d+)/([{self.streams}])(\d{{2}})(?:/T(\d{{2}}))?")
        # Identifiers are delimited by ASCII word characters only: Python's \b treats CJK characters as
        # word characters, so an identifier written next to Chinese text would otherwise be cut short or
        # missed.
        self.reference = re.compile(rf"(?<![0-9A-Za-z_]){name}/\d+\.\d+/[{self.streams}]\d{{2}}(?:/T\d{{2}})?"
                                    r"(?![0-9A-Za-z_])")


KREPI = Project("krepi", ledger=LEDGER)
KALYX = Project("kalyx")
KOSMO = Project("kosmo")
KYTO = Project("kyto")
KOINE = Project("koine")


def rows(text: str):
    for number, line in enumerate(text.splitlines(), 1):
        if line.startswith("|") and line.endswith("|"):
            yield number, [cell.strip().strip("`") for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def is_task(ident: str) -> bool:
    return IDENT.fullmatch(ident)[5] is not None


def section_span(text: str, heading: re.Pattern) -> tuple[int, int] | None:
    """Return the (first, last) line numbers of the section under `heading`, which ends at the next
    heading of the same or a higher level."""
    found = heading.search(text)
    if not found:
        return None
    level = len(found[0]) - len(found[0].lstrip("#"))
    rest = text[found.end():]
    following = re.search(r"(?m)^#{1,%d}\s" % level, rest)
    first = text[:found.start()].count("\n") + 1
    last = first + (rest[:following.start()] if following else rest).count("\n") - (1 if following else 0)
    return first, last


def stage_documents(root: Path, docs: dict[Path, str], plan: Path) -> tuple[list[tuple[str | None, Path]],
                                                                       list[tuple[str | None, Path]]]:
    """The plan and status documents of the stage whose plan is `plan` (plans/<p>-<x.y>.md): each a list of (milestone,
    path), first the index page (milestone None; it may be missing from `docs`), then the milestone pages of the stage
    in `docs` (MILESTONE_PAGE; milestone the last segment upper-cased, "F00"), in the order of the milestone rows of the
    index plan and, after those, of the milestone. A stage that is not split has no milestone pages."""
    index = {"plan": plan.resolve(), "state": (root / "progress/projects" / plan.name).resolve()}
    stem = plan.name.removesuffix(".md")
    pages: dict[str, dict[str, Path]] = {"plan": {}, "state": {}}
    for path in docs:
        found = MILESTONE_PAGE.fullmatch(path.name)
        if not found or found["stage"] != stem:
            continue
        for kind in pages:
            if path.parent == index[kind].parent:
                pages[kind][found["milestone"].upper()] = path
    order = [cells[0].rsplit("/", 1)[1] for _, cells in rows(docs.get(index["plan"], ""))
             if cells and IDENT.fullmatch(cells[0]) and not is_task(cells[0])]

    def place(milestone: str) -> tuple[int, str]:
        return (order.index(milestone) if milestone in order else len(order), milestone)

    return tuple([(None, index[kind])] + [(milestone, pages[kind][milestone]) for milestone in
                                          sorted(pages[kind], key=place)] for kind in ("plan", "state"))


def unarchived(path: str) -> str:
    """A repository path without a leading archive/ (the migration exceptions add or remove only that)."""
    return path[len(ARCHIVE):] if path.startswith(ARCHIVE) else path


def ledger_normal(text: str, relative: Path) -> str:
    """The text of the ledger at `relative` without what the migration exceptions and pinning change (see the module
    docstring): relative link targets resolved to repository paths without archive/, archive/ dropped from paths in
    code spans and before ":<line>", and "<key>@<commit>:" before a path removed. Lines are joined by newlines, so a
    page and its prose (check-docs blanks front matter and fences, which the ledger has none of) read the same."""
    directory = relative.parent.as_posix()

    def link(match: re.Match) -> str:
        target = match["target"][1:-1] if match["target"].startswith("<") else match["target"]
        path, hash_, anchor = target.partition("#")
        if not path or urlsplit(target).scheme or path.startswith("/"):
            return match[0]
        return match["head"] + unarchived(posixpath.normpath(posixpath.join(directory, path))) + hash_ + anchor

    def code(match: re.Match) -> str:
        return match[1] + LEDGER_CODE_PATH.sub("", match[2]) + match[1]

    text = "\n".join(text.splitlines())
    text = LEDGER_LINK.sub(link, text)
    text = LEDGER_PIN.sub("", text)
    text = LEDGER_LINE_PATH.sub("", text)
    return LEDGER_CODE.sub(code, text)


def ledger_digest(text: str, relative: Path) -> str:
    """The SHA-256 of ledger_normal(text, relative), the value LEDGER_SHA256 holds for the retired page."""
    return hashlib.sha256(ledger_normal(text, relative).encode()).hexdigest()


def check_ledger(root: Path, docs: dict[Path, str], ledger: Path) -> list[str]:
    """Errors for the retired ID ledger (ADR-0071): exactly one of `ledger` and its path under archive/ exists, and
    its normalised text is the text at the retirement (LEDGER_SHA256)."""
    places = [relative for relative in (ledger, Path(ARCHIVE) / ledger) if (root / relative).resolve() in docs]
    if len(places) != 1:
        found = " and ".join(str(relative) for relative in places) or "neither"
        return [f"{ledger}: the retired krepi ID ledger stays at exactly one of {ledger} and {ARCHIVE}{ledger}, found "
                f"{found} (ADR-0071)"]
    relative = places[0]
    digest = ledger_digest(docs[(root / relative).resolve()], relative)
    if digest == LEDGER_SHA256:
        return []
    return [f"{relative}: the krepi ID ledger is retired since ADR-0071 and may change only by the migration "
            "exceptions (docs/governance/documents.md#迁移的例外) and by pinning its path:line citations; its "
            f"normalised SHA-256 is {digest}, not {LEDGER_SHA256}; see the change with: git diff "
            f"$(git log -1 --format=%H -S {LEDGER_SHA256} -- scripts/check_krepi_stages.py) -- {ledger} "
            f"{ARCHIVE}{ledger}"]


def cells_of(line: str) -> list[str]:
    """The cells of a table row as written, backticks kept."""
    return [cell.strip() for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def finding_tables(text: str) -> list[tuple[int, list[str], bool, list[tuple[int, list[str]]]]]:
    """The tables of the "## 发现登记" section whose header starts with 编号, 日期 and 状态, as (header line, header
    cells, whether the table is under "### 已处置", rows as (line, cells))."""
    span = section_span(text, FINDINGS_HEADING)
    if span is None:
        return []
    lines = text.splitlines()
    disposed = None
    for found in DISPOSED_HEADING.finditer(text):
        number = text[:found.start()].count("\n") + 1
        if span[0] < number <= span[1]:
            disposed = number
            break
    tables = []
    index, last = span[0] - 1, min(span[1], len(lines))
    while index < last:
        if lines[index].startswith("|") and index + 1 < last and TABLE_RULE.fullmatch(lines[index + 1]):
            number, header, body = index + 1, cells_of(lines[index]), []
            index += 2
            while index < last and lines[index].startswith("|") and lines[index].endswith("|"):
                body.append((index + 1, cells_of(lines[index])))
                index += 1
            if tuple(header[:3]) == FINDING_HEADER[:3]:
                tables.append((number, header, disposed is not None and number > disposed, body))
        else:
            index += 1
    return tables


def queue_entries(text: str) -> list[tuple[int, str, str]] | None:
    """Return (line, position, Task ID) rows of the "推进队列" section, which ends at the next level 1 or 2 heading."""
    heading = QUEUE_HEADING.search(text)
    if not heading:
        return None
    rest = text[heading.end():]
    following = re.search(r"(?m)^#{1,2}\s", rest)
    section = rest[:following.start()] if following else rest
    offset = text[:heading.end()].count("\n")
    return [(offset + number, cells[0], cells[1]) for number, cells in rows(section)
            if len(cells) >= 2 and re.fullmatch(r"\d+", cells[0])]


def validate_stages(root: Path, docs: dict[Path, str],
                    project: Project) -> tuple[list[str], dict[str, int]]:
    """The errors of the project's retired ID ledger (check_ledger); a root without the project's stage plans has none
    to check. The other judgments of the stages and their counts are the extractor's (koine/0.3/A01/T01 batches 1 and
    2), so no count is returned."""
    stages = [plan for plan in sorted((root / "plans").glob(f"{project.name}-*.md"))
              if project.stage_file.fullmatch(plan.name)]
    if project.ledger and stages:
        return check_ledger(root, docs, project.ledger), {}
    return [], {}


def validate_krepi_stages(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    return validate_stages(root, docs, KREPI)


def validate_kalyx_stages(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    return validate_stages(root, docs, KALYX)


def validate_kosmo_stages(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    return validate_stages(root, docs, KOSMO)


def validate_kyto_stages(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    return validate_stages(root, docs, KYTO)


def validate_koine_stages(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    return validate_stages(root, docs, KOINE)


def normal_label(label: str) -> str:
    """A link reference label as CommonMark matches it: case-folded, inner whitespace collapsed."""
    return " ".join(label.split()).casefold()


def overview_link(cell: str, definitions: dict[str, str]) -> str | None:
    """The destination of the first link of a record cell (OVERVIEW_LINKS), or None when it has no link."""
    for found in OVERVIEW_LINKS.finditer(cell):
        if found["code"] or found["html"] or found["image"]:
            continue
        if found["auto"] or found["bare"]:
            return found["auto"] or found["bare"]
        if found["email"]:
            return f"mailto:{found['email']}"
        if found["inline"] is not None:
            return found["inline"].removeprefix("<").removesuffix(">")
        label = found["label"] or found["text"]
        if normal_label(label) in definitions:
            return definitions[normal_label(label)]
    return None


def overview_table(root: Path, docs: dict[Path, str]) -> list[tuple[int, list[str], str, Path | None]] | None:
    """The rows of the overview's project table as (line number, cells, target, page): target is the repository path
    that the first link of the record cell names ("" when it names none or another site, and for a row whose cells are
    not those of OVERVIEW_HEADER), page the stage status page it is (with its stage plan) or None. [] without the
    overview, None when the overview has no project table."""
    path = (root / OVERVIEW_PAGE).resolve()
    if path not in docs:
        return []
    lines = docs[path].splitlines()
    header = next((index for index, line in enumerate(lines[:-1])
                   if cells_of(line) == OVERVIEW_HEADER and TABLE_RULE.fullmatch(lines[index + 1])), None)
    if header is None:
        return None
    definitions: dict[str, str] = {}
    for label, angle, url in DEFINITION.findall(docs[path]):
        definitions.setdefault(normal_label(label), url or angle)
    table: list[tuple[int, list[str], str, Path | None]] = []
    for index in range(header + 2, len(lines)):
        line = lines[index]
        if not (line.startswith("|") and line.endswith("|")):
            break
        cells = cells_of(line)
        target, page = "", None
        if len(cells) == len(OVERVIEW_HEADER):
            link = overview_link(cells[2], definitions)
            parsed = urlsplit(link or "")
            target = ("" if not link or parsed.scheme or parsed.netloc else
                      posixpath.normpath(posixpath.join(OVERVIEW_PAGE.parent.as_posix(), unquote(parsed.path))))
            candidate = (root / target).resolve() if STATUS_PAGE.fullmatch(target) else None
            plan = (root / "plans" / posixpath.basename(target)).resolve() if candidate else None
            if candidate in docs and plan in docs:
                page = candidate
        table.append((index + 1, cells, target, page))
    return table


def validate_overview(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    """Check the work state of each row of the overview's project table against the stage status page that the first
    link of its record cell names (docs/governance/tracking.md#工作状态与验证结果)."""
    if (root / OVERVIEW_PAGE).resolve() not in docs:
        return [], {}
    table = overview_table(root, docs)
    if table is None:
        return [f"{OVERVIEW_PAGE}: no project table with the header {' | '.join(OVERVIEW_HEADER)}"], {"overview_rows": 0}
    errors: list[str] = []
    for number, cells, target, page in table:
        where = f"{OVERVIEW_PAGE}:{number}"
        if len(cells) != len(OVERVIEW_HEADER):
            errors.append(f"{where}: a project row has the cells {' | '.join(OVERVIEW_HEADER)}")
            continue
        project, written, _ = cells
        if page is None:
            errors.append(f"{where}: the first link of the record cell of {project} is not a stage status page "
                          "progress/projects/<project>-<stage>.md with the stage plan plans/<project>-<stage>.md")
            continue
        # A split stage's task rows are on its milestone pages (ADR-0066): every status row of the stage is read.
        pages = [path for _, path in stage_documents(root, docs, root / "plans" / page.name)[1]]
        states = [row[1] for path in pages if path in docs for _, row in rows(docs[path])
                  if len(row) >= 2 and IDENT.fullmatch(row[0])]
        derived = "PLANNED" if all(state == "PLANNED" for state in states) else "IN PROGRESS"
        reason = "every status row of it is PLANNED" if derived == "PLANNED" else "it has started work"
        if written not in OVERVIEW_STATES:
            errors.append(f"{where}: {project} is written {written}, but a project row is PLANNED or IN PROGRESS; "
                          f"{target} gives {derived} ({reason})")
        elif written != derived:
            errors.append(f"{where}: {project} is written {written}, but {target} gives {derived} ({reason})")
    return errors, {"overview_rows": len(table)}

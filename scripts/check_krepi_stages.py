"""Validate stage-scoped milestones in the krepi stage format and their progress queues.

Five projects use the format, each with its own identifier prefix, streams, files and counters
(Project): krepi (krepi/<stage>/<stream><nn>), kalyx (kalyx/<stage>/<stream><nn>), kosmo
(kosmo/<stage>/<stream><nn>), kyto (kyto/<stage>/<stream><nn>) and koine (koine/<stage>/<stream><nn>).
The stream letters are registered per project (STREAMS): krepi, kalyx and kosmo use F, P and V; kyto
uses E, M and H; koine uses G, C, A and X.
Below, <p> is the project name; the projects are checked independently, and a reference to
another project's IDs is checked by that project's run.

The rules follow check_cas_stages.py: every stage has a plan (plans/<p>-<stage>.md) and a
status page (progress/projects/<p>-<stage>.md); identifiers belong to the stage of their
file, are defined once, depend only on defined work of the same or an earlier stage, never let
feature or verification work wait for performance work (in projects with a P stream), and have no
dependency cycles. Task rows use the six task-scoping columns (docs/governance/task-scoping.md),
status notes stay within the TS-19 length limit, and each stage's progress queue lists every task
once, after the tasks it depends on (TS-17). Another project's IDs in a dependency cell are not
dependencies; kyto and koine write cross-project prerequisites in the criteria (ADR-0031, ADR-0036,
ADR-0054), so for them such an ID in a dependency cell is an error, reported as retired when the
project retires it.

The dependency graph is also checked against the plan guardrails of the project overview
(plans/<p>.md):
- no task receives more than HANDOFF_LIMIT cross-milestone handoffs (krepi guardrail 2), that is
  task rows of other milestones whose "不含" cell names it (directly or as a member of an ID range),
  counted once per row;
- the dependency depth, counted over unfinished tasks including the task itself with milestone
  references expanded to their tasks, does not exceed the limit that the overview states
  ("链深上限为 N"; krepi guardrail 9); for every BLOCKED task the number of unfinished tasks
  that wait on it, directly or transitively, is reported in the counts
  (<p>_stage_downstream[<Task ID>]) without failing the check.

A stage plan and its status page may be split by milestone (ADR-0066 decisions 2–5; read since DD-176 of
koine/0.2/A01/T02, before koine/0.2/C00/T00 splits krepi 0.1): the stage's own paths stay as index pages, and each
milestone has a plan page plans/<p>-<stage>-<milestone>.md and a status page
progress/projects/<p>-<stage>-<milestone>.md beside them, <milestone> the last segment of its ID in lower case (f00,
v11; MILESTONE_PAGE). A stage reads as its index page and its milestone pages in the order of the milestone rows of the
index plan (stage_documents): the rows of all of them are read together, while the sections (推进队列, 取消的任务, 版本检查点, the SR
rule, 发现登记, 下一步) are read on the index pages only. A milestone page holds the task rows of its milestone only, the plan
page and the status page of a milestone come in pairs, and a milestone page names a milestone that the stage plan
defines.

A stage plan lists cancelled task IDs in its "## 取消的任务" section (four columns: ID, date,
original scope, successor). Those rows are not definitions. A cancelled ID is never defined again,
used as a dependency, queued or given a status row, and outside history and decisions it appears
only in that section and in the project's cancelled-ID tables. A cancellation is registered only in
the stage plan; the one such table is the "### 作废编号" table of the retired krepi ID ledger
plans/krepi-id-migration.md, which keeps the IDs cancelled before the ledger retired (ADR-0071) and
receives no new ones (kalyx, kosmo, kyto and koine have none).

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

A project may retire identifiers that no stage plan defines (Project.retired): for kyto, the IDs of
kyma, which was merged into kyto (ADR-0036), and kyto IDs of any stream other than E, M and H. A
retired ID is named only in the history, decisions, archive, research and proposals directories,
except the kyto proposals there (RETIRED_CURRENT), and in files whose name contains "id-migration"
(RETIRED_EXEMPT, RETIRED_LEDGER); elsewhere it is reported once for each line that names it.

A stage plan may split its tasks into version checkpoints (ADR-0019) in a "## 版本检查点" table whose
rows start with the tag, in order v<stage>.0-dev.1 … v<stage>.0-dev.<n-1> and then v<stage>.0, and
name the tasks (column 3, milestone references standing for all their tasks) and their queue
positions (column 4, "#a–#b" runs). Every task of the
stage belongs to exactly one checkpoint, depends only on tasks of its own or an earlier checkpoint,
and the listed positions are the queue positions of its tasks; the reserved tasks named by the
plan's "**SR：" rule belong to the last checkpoint.

A stage status page keeps its findings register under "## 发现登记": the open entries, then the disposed ones
under "### 已处置", both with the columns of FINDING_HEADER (docs/governance/metadata.md#计划与状态页的表,
ADR-0056). The last column, 承接任务, names the tasks that handle an entry: — or backticked task IDs separated by
、; this project's IDs there are defined and not cancelled, another project's IDs are checked by that project's
run as in running text. Only the closed kalyx 0.1 page (LEGACY_FINDING_HEADER) keeps the six columns of ADR-0042;
every other status page has the 承接任务 column. The 状态 of an entry matches its table (ADR-0070, OD-D94): OPEN only
in the open table, ABSORBED, RESOLVED, TRANSFERRED and DEFERRED only under "### 已处置"; a DEFERRED entry whose
release condition is met and whose handling task the owner named moves back to the open table as OPEN, with that
task in 承接任务. The 日期 cell is a valid YYYY-MM-DD date. An entry dated SEVERITY_FROM or later is a high or medium
finding and starts its 发现 cell with （高） or （中） (TS-08, ADR-0073); a low finding is one line in its record and has
no entry. On a page with the new columns the reserved tasks of the plan's "**SR：" rule
are checked against the first task ID of each "下一步" item (ADR-0056 decision 11): a reserved task that no OPEN
entry names in 承接任务 is idle and starts no item while PLANNED; one IN PROGRESS starts an item; and in the
projects of RESERVED_PRIORITY a PLANNED one that an OPEN entry names, with its dependencies COMPLETE, takes an
active slot ahead of the queue, so it starts an item too. Elsewhere (krepi) such a task waits for its queue
position; that belongs to the complete active-slot computation of the extractor (koine/0.1/A02/T00).

The project table of the progress overview (OVERVIEW_PAGE, header OVERVIEW_HEADER) is checked against the stage status
pages (validate_overview, docs/governance/tracking.md#工作状态与验证结果): the first link of each row's record cell
names the current stage status page, and the row's work state is PLANNED when every status row of that page is
PLANNED (also when it has none), else IN PROGRESS. Another value, a value other than the derived one, and a first link
that is not a stage status page are errors. The first link is the first of the cell's inline links, reference links,
autolinks and extended autolinks (overview_link); a stage status page is progress/projects/<project>-<x.y>.md with the
stage plan plans/<project>-<x.y>.md of the same name (the owner's answer of 2026-11-28 to DD-141, OD-D90).

The current stage status pages that the overview names (with their milestone pages), except those in
UNREWRITTEN_STATUS_PAGES, follow the status-row and "下一步" rules of docs/governance/metadata.md#计划与状态页的表
(koine/0.2/G01/T00, D2 and D3; check_status_page):
- a task row's note names no queue position (QUEUE_POSITION, "第 n 位" with runs and lists);
- a milestone row's work state and result are derived from the work states and results of the milestone's tasks in
  the stage plan (a task without a status row counts as PLANNED): every task PLANNED gives PLANNED, every task COMPLETE
  gives COMPLETE, anything else IN PROGRESS; the result is NOT RUN until every task is COMPLETE, then FAILED when a task
  FAILED, else QUALIFIED when a task is QUALIFIED, else PASS;
- a milestone row's note is "<name>；<N> 个任务" and, for COMPLETE, IN PROGRESS and BLOCKED in this order,
  "；<tasks> <state>" when some task has that state; the tasks are last segments ("T00") separated by 、, a run may be
  written "Ta–Tb", and the sets are compared, not the way they are written; the name names no queue position and no
  task count, and ends before the task count (a whole 成果 as the name may hold ；);
- "下一步" has at most one paragraph of one sentence before its list and nothing after it; every item is one line,
  n. `<Task ID>`（<tags>）：<criteria>；剩余预算 <size>，<cap>，用 <n>。, numbered from 1, with tags from NEXT_TAGS,
  criteria "本批判据待开工记录", "批 n，<keys>" or "<keys>"; a budget with several caps gives the uses in the order of
  the caps, separated by 、 ("L，≤5 PR、完整门 ≤1，用 4、0"); a page has at most N + NEXT_EXTRA items, N being the
  number of active slots that the "## 活动位数" section of the page gives (the one row of its table, T54), else
  INITIAL_SLOTS (ADR-0079 decisions 2 and 3, DD-190 of koine/0.3/A04/T00). The tags of WAIT_TAGS mark the decision
  task koine passes over, so only koine (PASS_OVER_PROJECTS) writes them; no tag names a line, except, until their
  migration, those LINE_TAGS_UNTIL lists.
The pages in UNREWRITTEN_STATUS_PAGES are not reported until the batch that rewrites them removes them there (kalyx 0.2,
kosmo 0.1 and kyto 0.1 in batches 2–4 of koine/0.2/G01/T00, krepi 0.1 in koine/0.2/C00/T00); it is empty since.
"""
from __future__ import annotations

import datetime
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
# An identifier of any project in running text, delimited as in Project.reference; group 1 is the prefix.
ANY_REFERENCE = re.compile(rf"(?<![0-9A-Za-z_])([a-z]+)/\d+\.\d+/[{LETTERS}]\d{{2}}(?:/T\d{{2}})?(?![0-9A-Za-z_])")
QUEUE_HEADING = re.compile(r"(?m)^##\s+推进队列\s*$")
WORK = {"PLANNED", "IN PROGRESS", "BLOCKED", "COMPLETE"}
RESULT = {"NOT RUN", "PASS", "FAILED", "QUALIFIED"}
# Task ID, deliverable, dependencies, criteria, exclusions, budget (task-scoping "任务行").
TASK_COLUMNS = 6
MILESTONE_COLUMNS = 3
# Status notes link to history instead of narrating it (task-scoping TS-19).
STATUS_NOTE_LIMIT = 300
# Guardrail 2: a task that receives more handoffs from other milestones must be split.
HANDOFF_LIMIT = 3
# Guardrail 9: the longest chain of unfinished tasks. The project overview states the limit; an
# owner-approved plan change may change it there and gives the reason in its history record
# (ADR-0018). DEPTH_LIMIT is the 2026-11-03 krepi value, used only when plans/krepi.md is not checked.
DEPTH_LIMIT = 19
DEPTH_TEXT = re.compile(r"链深上限为\s*(\d+)")
# Cancelled task IDs: the stage plan section that defines them, and the sections that may name them.
# Heading patterns match within their own line, so the section span keeps the line after the heading.
CANCELLED_HEADING = re.compile(r"(?m)^##[ \t]+取消的任务[ \t]*$")
CANCELLED_COLUMNS = 4
# Version checkpoints (ADR-0019): tag, title, tasks, queue positions, further requirements.
CHECKPOINT_HEADING = re.compile(r"(?m)^##[ \t]+版本检查点[ \t]*$")
CHECKPOINT_TAG = re.compile(r"v\d+\.\d+\.\d+(?:-dev\.\d+)?")
CHECKPOINT_COLUMNS = 5
POSITIONS = re.compile(r"#(\d+)(?:–#(\d+))?")
RESERVED_RULE = re.compile(r"(?m)^\*\*SR：.*$")
# The findings register of a status page (ADR-0056 decisions 7–12 and 17): the section, the disposed table's
# heading and the columns. ADR-0056 added 承接任务 as the last column; the pages listed in LEGACY_FINDING_HEADER
# may keep the six columns of ADR-0042 decision 16 until koine/0.1/C00/T02 adds the column, and that task removes
# each page here in the same PR. kalyx 0.1 is closed and keeps them.
FINDINGS_HEADING = re.compile(r"(?m)^##[ \t]+发现登记[ \t]*$")
DISPOSED_HEADING = re.compile(r"(?m)^###[ \t]+已处置[ \t]*$")
FINDING_HEADER = ("编号", "日期", "状态", "来源", "发现", "建议归属", "承接任务")
OLD_FINDING_HEADER = FINDING_HEADER[:-1]
LEGACY_FINDING_HEADER = {Path("progress/projects/kalyx-0.1.md")}
TABLE_RULE = re.compile(r"\|(?:\s*:?-{3,}:?\s*\|)+")
# A 承接任务 cell: — or backticked task IDs of any project, separated by 、 without spaces.
ASSIGNEE = rf"`(?:{'|'.join(STREAMS)})/\d+\.\d+/[{LETTERS}]\d{{2}}/T\d{{2}}`"
ASSIGNEES = re.compile(rf"—|{ASSIGNEE}(?:、{ASSIGNEE})*")
# Entries dated SEVERITY_FROM or later (the day after the merge of ADR-0073, as check_metadata.SIZE_FROM) are high or
# medium findings: the 发现 cell starts with （高） or （中）. Low findings are one line in the record and are not
# registered (ADR-0073 decisions 6 and 7); earlier entries are not graded, the data-layer version (0.3) moves them.
SEVERITY_FROM = datetime.date(2026, 12, 2)
SEVERITY = ("（高）", "（中）")
ENTRY_DATE = re.compile(r"([0-9]{4})-([0-9]{2})-([0-9]{2})")
# The states of a findings entry and the table each belongs in (ADR-0070 decisions 14 and 15, OD-D94).
OPEN_STATE = "OPEN"
DISPOSED_STATES = ("ABSORBED", "RESOLVED", "TRANSFERRED", "DEFERRED")
# "下一步" and the task ID that starts each of its numbered items.
NEXT_HEADING = re.compile(r"(?m)^##[ \t]+下一步[ \t]*$")
NEXT_ITEM = re.compile(r"(?m)^\d+\.\s+`([^`]+)`")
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
# The status-row and "下一步" rules of the current stage status pages (koine/0.2/G01/T00, D2 and D3;
# docs/governance/metadata.md#计划与状态页的表). UNREWRITTEN_STATUS_PAGES is the transition constant of that task (D5):
# the current pages not rewritten yet, which are not reported. Each batch of the task removes the page it rewrites
# (kalyx 0.2 in batch 2, kosmo 0.1 in batch 3, kyto 0.1 in batch 4); krepi 0.1 stays until koine/0.2/C00/T00 splits and
# rewrites it in one batch and removes it here. koine/0.2/C00/T00 removed krepi 0.1, the last page: the constant is
# empty.
UNREWRITTEN_STATUS_PAGES: set[Path] = set()
# A queue position in a status note: "第 n 位", with runs and lists ("队列第 1–4 位", "第 24–36、41 位").
QUEUE_POSITION = re.compile(r"第\s*\d+(?:\s*[–-]\s*\d+)?(?:\s*[、，,]\s*\d+(?:\s*[–-]\s*\d+)?)*\s*位")
# The states a milestone note lists, in this order; PLANNED is not written.
NOTE_STATES = ("COMPLETE", "IN PROGRESS", "BLOCKED")
TASK_COUNT = re.compile(r"(\d+) 个任务")
NOTE_TASKS = re.compile(r"T(\d{2})(?:–T(\d{2}))?")
NOTE_SEGMENT = re.compile(r"(?P<tasks>T\d{2}(?:–T\d{2})?(?:、T\d{2}(?:–T\d{2})?)*) "
                          rf"(?P<state>{'|'.join(NOTE_STATES)})")
# A "下一步" item: its tags (the active slot), its criteria (keys as the criteria line of a record writes them) and its
# remaining budget (size, caps and uses; several uses in the order of the caps, with 、). No tag names a line
# (ADR-0079 decisions 1 and 3); WAIT_TAGS mark the one decision task koine passes over when it computes its active
# slots, and only the projects of PASS_OVER_PROJECTS write them: in the others a task waiting on the owner holds its
# slot and is tagged 活动，已开工, what it waits for being in its status row (ADR-0079 decision 3).
NEXT_TAGS = ("活动", "已开工", "未开工", "可执行", "不在活动位", "纯等待负责人决定", "决定后收尾")
WAIT_TAGS = ("纯等待负责人决定", "决定后收尾")
PASS_OVER_PROJECTS = {"koine"}
NEXT_LINE = re.compile(r"[^\s，（）：；]+ ?线")
# Transition (DD-190 of koine/0.3/A04/T00, ADR-0079 decision 14): the current status pages of other projects may name a
# line in a tag until that project's migration in S12 (koine/0.3/C00/T01–T04) rewrites its pages; when the fix merged,
# only kyto's page did ("硬件线"). The migration of a project removes its key here.
LINE_TAGS_UNTIL = {"kyto": "koine/0.3/C00/T02"}
CRITERIA_KEYS = r"D\d+(?:[、–]D\d+)*"
NEXT_SHAPE = re.compile(r"(?P<number>\d+)\. `(?P<task>[^`]+)`(?:（(?P<tags>[^（）]+)）)?："
                        rf"(?:本批判据待开工记录|批 \d+，{CRITERIA_KEYS}|{CRITERIA_KEYS})"
                        r"；剩余预算 (?:XL|[SML])，[^；。]+，用 \d+(?:、\d+)*。")
NEXT_LIST_ITEM = re.compile(r"\d+\.\s")
# TS-17: "下一步" lists at most N + NEXT_EXTRA items, N being the number of active slots of the stage (ADR-0079
# decision 3): the one row of the table under "## 活动位数" (T54 of docs/governance/metadata.md, header SLOTS_HEADER), a
# positive integer, and INITIAL_SLOTS for a page without that section (ADR-0079 decision 2).
NEXT_EXTRA = 2
INITIAL_SLOTS = 3
SLOTS_HEADING = re.compile(r"(?m)^##[ \t]+活动位数[ \t]*$")
SLOTS_HEADER = ["活动位数", "决定", "日期"]
SLOT_COUNT = re.compile(r"[1-9][0-9]*")
# Projects whose reserved task, once an OPEN finding names it and its dependencies are COMPLETE, takes an active slot
# ahead of the queue (the TS-17 cell of koine's column in the task-scoping reading table). In krepi it waits for its
# queue position among the first N runnable entries (ADR-0018 decision 6, TS-17).
RESERVED_PRIORITY = {"koine"}
# Retired IDs stay only where earlier plans are kept, changes are recorded, or dated research and proposals quote
# them: these directories and the files whose name contains RETIRED_LEDGER (the ID migration ledgers).
RETIRED_EXEMPT = {"history", "decisions", "archive", "research", "proposals"}
RETIRED_LEDGER = "id-migration"
# The proposals whose name starts with RETIRED_CURRENT are the current kyto proposals (plans/kyto.md), not exempt.
RETIRED_CURRENT = "kyto-"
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
    """A project whose stages use this format: its identifier prefix, streams, overview and cancelled-ID tables."""

    def __init__(self, name: str, depth_limit: int, depth_rule: str,
                 cancelled_tables: dict[Path, re.Pattern] | None = None, own_dependencies_only: bool = False,
                 retired: tuple[tuple[re.Pattern, str], ...] = (), ledger: Path | None = None):
        self.name = name
        self.streams = STREAMS[name]
        self.overview = Path(f"plans/{name}.md")
        # Used only when the overview is not among the checked documents.
        self.depth_limit = depth_limit
        # How messages name the overview's depth guardrail.
        self.depth_rule = depth_rule
        self.cancelled_tables = cancelled_tables or {}
        # Whether a dependency cell may name only this project's IDs.
        self.own_dependencies_only = own_dependencies_only
        # Patterns of retired IDs and the reason each is retired.
        self.retired = retired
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
        # A range names its first member in full and its last member either by the last segment (T03,
        # V11) or in full with the same parent; either side may be in backticks.
        self.range = re.compile(rf"(?<![0-9A-Za-z_])({name}/\d+\.\d+/[{self.streams}]\d{{2}}(?:/T\d{{2}})?)`?–`?"
                                rf"((?:{name}/\d+\.\d+/(?:[{self.streams}]\d{{2}}/)?)?[{self.streams}T]\d{{2}})"
                                r"(?![0-9A-Za-z_])")


# krepi's cancelled-ID table is the "### 作废编号" section of the retired ledger: it keeps the IDs cancelled before
# the retirement (ADR-0071), and a cancellation since then is registered only in the stage plan.
KREPI = Project("krepi", DEPTH_LIMIT, "guardrail 9",
                {LEDGER: re.compile(r"(?m)^###[ \t]+作废编号[ \t]*$")}, ledger=LEDGER)
# kalyx adopts the krepi task rules; plans/kalyx.md states its depth limit, 12 when kalyx was founded.
KALYX = Project("kalyx", 12, "the depth guardrail")
# kosmo adopts the same rules (ADR-0030); plans/kosmo.md states its depth limit, 12 when kosmo was founded.
KOSMO = Project("kosmo", 12, "the depth guardrail")
# kyto adopts the same rules (ADR-0031); plans/kyto.md states its depth limit, 4 since the owner-approved plan change
# of the 2026-11-10 reinstantiation (reason in progress/history/kyto/2026-11-10-reinstantiation.md; 3 when kyto was
# founded). Its cross-project prerequisites are written in the criteria, not the dependency cell. kyma was merged
# into kyto, and its IDs and the kyto IDs of any stream other than E, M and H are void.
KYTO = Project("kyto", 4, "the depth guardrail", own_dependencies_only=True, retired=(
    (re.compile(r"(?<![0-9A-Za-z_])kyma/\d+\.\d+/[A-Z]\d{2}(?:/T\d{2})?(?![0-9A-Za-z_])"),
     "kyma IDs are void since kyma was merged into kyto (ADR-0036); new IDs: "
     "progress/history/kyto/2026-11-10-reinstantiation.md"),
    (re.compile(rf"(?<![0-9A-Za-z_])kyto/\d+\.\d+/(?![{STREAMS['kyto']}])[A-Z]\d{{2}}(?:/T\d{{2}})?(?![0-9A-Za-z_])"),
     "kyto uses only the E, M and H streams (plans/kyto.md)")))
# koine adopts the same rules (ADR-0054); plans/koine.md states its depth limit, 6 when koine was founded.
# Like kyto it writes cross-project prerequisites in the criteria.
KOINE = Project("koine", 6, "the depth guardrail", own_dependencies_only=True)


def rows(text: str):
    for number, line in enumerate(text.splitlines(), 1):
        if line.startswith("|") and line.endswith("|"):
            yield number, [cell.strip().strip("`") for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def range_members(start: str, end: str) -> list[str] | None:
    """Return the identifiers of the range start–end, or None when the range is invalid."""
    prefix, first = start.rsplit("/", 1)
    if "/" in end:
        parent, end = end.rsplit("/", 1)
        if parent != prefix:
            return None
    if first[0] != end[0] or int(first[1:]) > int(end[1:]):
        return None
    return [f"{prefix}/{first[0]}{number:02}" for number in range(int(first[1:]), int(end[1:]) + 1)]


def references(text: str, project: Project) -> set[str]:
    """Identifiers of `project` named in `text`, with the members of valid ranges expanded."""
    named = set(project.reference.findall(text))
    for start, end in project.range.findall(text):
        named.update(range_members(start, end) or [])
    return named


def retired(ident: str, project: Project) -> bool:
    """Whether `ident` is an ID that `project` retires."""
    return any(pattern.fullmatch(ident) for pattern, _ in project.retired)


def retired_exempt(relative: Path) -> bool:
    """Whether the file at `relative` may name retired IDs."""
    exempt = RETIRED_EXEMPT.intersection(relative.parts)
    if relative.name.startswith(RETIRED_CURRENT):
        exempt.discard("proposals")
    return bool(exempt) or RETIRED_LEDGER in relative.name


def stage_of(ident: str) -> tuple[int, int]:
    match = IDENT.fullmatch(ident)
    return int(match[1]), int(match[2])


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


def outside(text: str, span: tuple[int, int] | None) -> str:
    """The text without the lines of `span`."""
    if span is None:
        return text
    lines = text.splitlines()
    return "\n".join(lines[:span[0] - 1] + lines[span[1]:])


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


def entry_date(cell: str) -> datetime.date | None:
    """The date of a findings entry's 日期 cell written as YYYY-MM-DD, or None when it is not a valid date."""
    found = ENTRY_DATE.fullmatch(cell)
    if not found:
        return None
    try:
        return datetime.date(int(found[1]), int(found[2]), int(found[3]))
    except ValueError:
        return None


def next_step_tasks(text: str) -> set[str]:
    """The task IDs that start the numbered items of the "## 下一步" section."""
    span = section_span(text, NEXT_HEADING)
    if span is None:
        return set()
    return set(NEXT_ITEM.findall("\n".join(text.splitlines()[span[0] - 1:span[1]])))


def check_register(relative: Path, text: str, project: Project, definitions: dict[str, list[str]],
                   cancelled: dict[str, str], errors: list[str]) -> set[str] | None:
    """Check the findings register of a status page. Return the task IDs that an OPEN entry names in its 承接任务
    cell, or None when the page has no register or keeps the old columns (no reserved task is computed then)."""
    tables = finding_tables(text)
    if not tables:
        return None
    first = tables[0][1]
    for number, header, disposed, _ in tables:
        if tuple(header) not in (FINDING_HEADER, OLD_FINDING_HEADER):
            errors.append(f"{relative}:{number}: the findings register has the columns {' | '.join(FINDING_HEADER)}")
            return None
        if header != first:
            errors.append(f"{relative}:{number}: the {'disposed' if disposed else 'open'} findings table has other "
                          "columns than the first one")
            return None
    for _, header, disposed, body in tables:
        for number, cells in body:
            if len(cells) != len(header):
                continue
            state = cells[2]
            if disposed and state not in DISPOSED_STATES:
                errors.append(f"{relative}:{number}: {cells[0]} is {state!r} under ### 已处置, which holds "
                              f"{', '.join(DISPOSED_STATES)}; an entry that is OPEN again (a DEFERRED entry whose "
                              "handling task the owner named) moves back to the open table (ADR-0070)")
            elif not disposed and state != OPEN_STATE:
                errors.append(f"{relative}:{number}: {cells[0]} is {state!r} in the open findings table; a disposed "
                              "entry moves under ### 已处置 (ADR-0070)")
            day = entry_date(cells[1])
            if day is None:
                errors.append(f"{relative}:{number}: {cells[0]} has the 日期 {cells[1]!r}; write a valid date as "
                              "YYYY-MM-DD (docs/governance/metadata.md#计划与状态页的表)")
            elif day >= SEVERITY_FROM and not cells[4].startswith(SEVERITY):
                errors.append(f"{relative}:{number}: {cells[0]} is dated {cells[1]}, on or after "
                              f"{SEVERITY_FROM.isoformat()}, so its 发现 cell starts with （高） or （中）; a low finding "
                              "is one line in its record, not an entry (TS-08, ADR-0073)")
    if tuple(first) == OLD_FINDING_HEADER:
        if relative not in LEGACY_FINDING_HEADER:
            errors.append(f"{relative}:{tables[0][0]}: the findings register lacks the 承接任务 column (ADR-0056); "
                          "only the closed kalyx 0.1 page (LEGACY_FINDING_HEADER) keeps the old columns")
        return None
    assigned: set[str] = set()
    for _, _, _, body in tables:
        for number, cells in body:
            if len(cells) != len(FINDING_HEADER):
                continue
            cell = cells[-1]
            if not ASSIGNEES.fullmatch(cell):
                errors.append(f"{relative}:{number}: 承接任务 of {cells[0]} is — or backticked task IDs separated by 、, "
                              f"not {cell!r}")
                continue
            named = re.findall(r"`([^`]+)`", cell)
            for ident in sorted({ident for ident in named if named.count(ident) > 1}):
                errors.append(f"{relative}:{number}: 承接任务 of {cells[0]} names {ident} twice")
            for ident in sorted(set(named)):
                if not ident.startswith(f"{project.name}/"):
                    continue
                if ident in cancelled:
                    errors.append(f"{relative}:{number}: 承接任务 of {cells[0]} names the cancelled task {ident}")
                elif ident not in definitions:
                    errors.append(f"{relative}:{number}: 承接任务 of {cells[0]} names the undefined task {ident}")
            if cells[2] == "OPEN":
                assigned.update(named)
    return assigned


def note_tasks(text: str) -> set[int] | None:
    """The task numbers a milestone note writes for one state ("T00、T02–T04"), or None when a run goes backwards."""
    numbers: set[int] = set()
    for first, last in NOTE_TASKS.findall(text):
        if last and int(last) < int(first):
            return None
        numbers.update(range(int(first), int(last or first) + 1))
    return numbers


def note_task_text(numbers: set[int]) -> str:
    """The tasks as the rule writes them: runs of three or more as "Ta–Tb", the others one by one, separated by 、."""
    runs: list[list[int]] = []
    for number in sorted(numbers):
        if runs and runs[-1][-1] == number - 1:
            runs[-1].append(number)
        else:
            runs.append([number])
    parts = []
    for run in runs:
        parts.extend([f"T{run[0]:02}–T{run[-1]:02}"] if len(run) >= 3 else [f"T{number:02}" for number in run])
    return "、".join(parts)


def derived_milestone(tasks: list[str], states: dict[str, tuple[str, str]]) -> tuple[str, str]:
    """The work state and result of a milestone from those of its tasks (a task without a status row is PLANNED and
    NOT RUN): PLANNED when every task is, COMPLETE when every task is, else IN PROGRESS; the result is NOT RUN until
    every task is COMPLETE, then FAILED when a task FAILED, else QUALIFIED when a task is, else PASS."""
    rows_of = [states.get(task, ("PLANNED", "NOT RUN")) for task in tasks]
    if all(work == "PLANNED" for work, _ in rows_of):
        return "PLANNED", "NOT RUN"
    if not all(work == "COMPLETE" for work, _ in rows_of):
        return "IN PROGRESS", "NOT RUN"
    results = {result for _, result in rows_of}
    return "COMPLETE", next((result for result in ("FAILED", "QUALIFIED") if result in results), "PASS")


def milestone_note(note: str, tasks: list[str], states: dict[str, tuple[str, str]]) -> str | None:
    """The note after its name that the tasks of a milestone give ("4 个任务；T00 IN PROGRESS"), or None when `note`
    writes it: a name that names no queue position and no task count, the task count, then the tasks of each state of
    NOTE_STATES that some task has, in that order, compared as sets. The name ends before the first segment that is
    the task count, so a whole 成果 written as the name may hold ；."""
    given = {state: {int(task[-2:]) for task in tasks if states.get(task, ("PLANNED",))[0] == state}
             for state in NOTE_STATES}
    given = {state: numbers for state, numbers in given.items() if numbers}
    expected = "；".join([f"{len(tasks)} 个任务"] + [f"{note_task_text(numbers)} {state}"
                                                    for state, numbers in given.items()])
    parts = note.split("；")
    at = next((index for index in range(1, len(parts)) if TASK_COUNT.fullmatch(parts[index])), len(parts))
    name = "；".join(parts[:at])
    count = TASK_COUNT.fullmatch(parts[at]) if at < len(parts) else None
    written: dict[str, set[int] | None] = {}
    for part in parts[at + 1:]:
        found = NOTE_SEGMENT.fullmatch(part)
        if not found or found["state"] in written:
            return expected
        written[found["state"]] = note_tasks(found["tasks"])
    if (not name.strip() or TASK_COUNT.search(name) or QUEUE_POSITION.search(name) or not count
            or int(count[1]) != len(tasks) or written != given or list(written) != list(given)):
        return expected
    return None


def slot_count(relative: Path, text: str, errors: list[str]) -> int:
    """The number of active slots N of a status page (ADR-0079 decision 2): the one row of the SLOTS_HEADER table in
    its "## 活动位数" section (T54), a positive integer; INITIAL_SLOTS without the section, and also, with an error, when
    the section has no such table of one such row."""
    span = section_span(text, SLOTS_HEADING)
    if span is None:
        return INITIAL_SLOTS
    lines = text.splitlines()
    found: list[list[list[str]]] = []
    index, last = span[0], min(span[1], len(lines))
    while index < last:
        if cells_of(lines[index]) == SLOTS_HEADER and index + 1 < last and TABLE_RULE.fullmatch(lines[index + 1]):
            body = []
            index += 2
            while index < last and lines[index].startswith("|") and lines[index].endswith("|"):
                body.append(cells_of(lines[index]))
                index += 1
            found.append(body)
        else:
            index += 1
    if len(found) == 1 and len(found[0]) == 1 and SLOT_COUNT.fullmatch(found[0][0][0]):
        return int(found[0][0][0])
    errors.append(f"{relative}:{span[0]}: 活动位数 is not one row of a {'|'.join(SLOTS_HEADER)} table whose first cell is "
                  f"a positive integer; {INITIAL_SLOTS} is taken (docs/governance/metadata.md#t54-状态页活动位数)")
    return INITIAL_SLOTS


def check_next_steps(relative: Path, text: str, project: Project, errors: list[str]) -> None:
    """Check the "下一步" section of a status page against the rule (D3 of koine/0.2/G01/T00; ADR-0079 decision 3): at
    most one paragraph of at most one sentence before the list, nothing after it, items of NEXT_SHAPE numbered from 1
    with the tags of NEXT_TAGS (WAIT_TAGS only in PASS_OVER_PROJECTS; line names only in LINE_TAGS_UNTIL), and at most
    N + NEXT_EXTRA items, N from the page's "## 活动位数" section (slot_count)."""
    slots = slot_count(relative, text, errors)
    span = section_span(text, NEXT_HEADING)
    if span is None:
        return
    rule = "docs/governance/metadata.md#计划与状态页的表"
    lines = text.splitlines()
    intro: list[str] = []
    items: list[tuple[int, str]] = []
    reported: set[str] = set()
    blank = False
    for number in range(span[0] + 1, min(span[1], len(lines)) + 1):
        line = lines[number - 1]
        if not line.strip():
            blank = True
            continue
        if NEXT_LIST_ITEM.match(line):
            items.append((number, line))
        elif items:
            if "after" not in reported:
                reported.add("after")
                errors.append(f"{relative}:{number}: 下一步 has text after or between its items; each item is one line "
                              f"and the list ends the section ({rule})")
        else:
            if ((blank and intro) or re.match(r"\s*[-*+]\s", line)) and "intro" not in reported:
                reported.add("intro")
                errors.append(f"{relative}:{number}: 下一步 has more than one paragraph before its list; the "
                              f"introduction is at most one sentence of projection ({rule})")
            intro.append(line)
        blank = False
    sentences = [part for part in re.sub(r"`[^`]*`", "", " ".join(intro)).split("。") if part.strip()]
    if len(sentences) > 1:
        errors.append(f"{relative}:{span[0]}: the introduction of 下一步 has {len(sentences)} sentences; it is at most "
                      f"one sentence of projection, the rest belongs in the history records or the plans ({rule})")
    for place, (number, line) in enumerate(items, 1):
        found = NEXT_SHAPE.fullmatch(line)
        if not found:
            errors.append(f"{relative}:{number}: 下一步 item {place} is not n. `<Task ID>`（<tags>）：<criteria>；剩余预算 "
                          f"<size>，<cap>，用 <n>。 ({rule})")
            continue
        if int(found["number"]) != place:
            errors.append(f"{relative}:{number}: 下一步 item {place} is numbered {found['number']}")
        match = project.ident.fullmatch(found["task"])
        if not match or match[5] is None:
            errors.append(f"{relative}:{number}: 下一步 item {place} names {found['task']}, not a {project.name} task")
        tags = found["tags"].split("，") if found["tags"] else []
        for tag in tags:
            if tag in WAIT_TAGS and project.name not in PASS_OVER_PROJECTS:
                errors.append(f"{relative}:{number}: 下一步 item {place} has the tag {tag!r}, which marks the decision task "
                              f"koine passes over; a {project.name} task waiting on the owner holds its slot, tagged "
                              f"活动，已开工, and its status row says what it waits for ({rule})")
            elif tag not in NEXT_TAGS and not (NEXT_LINE.fullmatch(tag) and project.name in LINE_TAGS_UNTIL):
                errors.append(f"{relative}:{number}: 下一步 item {place} has the tag {tag!r}; the tags are "
                              f"{'、'.join(NEXT_TAGS)} ({rule})")
    limit = slots + NEXT_EXTRA
    if len(items) > limit:
        errors.append(f"{relative}:{span[0]}: 下一步 has {len(items)} items, limit {limit} (TS-17)")


def check_status_page(relative: Path, text: str, project: Project, label: str, definitions: dict[str, list[str]],
                      errors: list[str], parts: list[tuple[Path, str]] | None = None) -> None:
    """Check the status rows and "下一步" of a current stage status page (D2 and D3 of koine/0.2/G01/T00): no queue
    position in a task row's note, and each milestone row's work state, result and note as its tasks in the stage plan
    give them. The rows are those of `parts`, the index page and its milestone pages as (relative path, text), when the
    stage is split (ADR-0066), else of the page; "下一步" is that of the page."""
    rule = "docs/governance/metadata.md#计划与状态页的表"
    written: dict[str, tuple[Path, int, str, str, str]] = {}
    for where, body in parts or [(relative, text)]:
        for number, cells in rows(body):
            match = project.ident.fullmatch(cells[0]) if cells else None
            if (match and f"{match[1]}.{match[2]}" == label and len(cells) == 4 and cells[1] in WORK
                    and cells[2] in RESULT):
                written.setdefault(cells[0], (where, number, cells[1], cells[2], cells[3]))
    states = {ident: (work, result) for ident, (_, _, work, result, _) in written.items()}
    for ident, (where, number, work, result, note) in written.items():
        if is_task(ident):
            found = QUEUE_POSITION.search(note)
            if found:
                errors.append(f"{where}:{number}: the note of {ident} names the queue position {found[0]!r}; the "
                              f"progress queue alone orders the tasks (TS-17, {rule})")
            continue
        tasks = sorted(dep for dep in definitions.get(ident, []) if is_task(dep))
        derived = derived_milestone(tasks, states)
        if (work, result) != derived:
            errors.append(f"{where}:{number}: {ident} is {work} {result}, but its tasks give {' '.join(derived)} "
                          f"({rule})")
        expected = milestone_note(note, tasks, states)
        if expected is not None:
            errors.append(f"{where}:{number}: the note of {ident} is {note!r}, but its tasks give "
                          f"<name>；{expected}, the name naming no queue position or task count ({rule})")
    check_next_steps(relative, text, project, errors)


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
    name = project.name
    errors: list[str] = []
    definitions: dict[str, list[str]] = {}
    exclusions: dict[str, set[str]] = {}
    states: dict[str, str] = {}
    queues: dict[str, tuple[Path, list[tuple[int, str, str]]]] = {}
    plans: dict[str, tuple[Path, str]] = {}
    positions: dict[str, dict[str, int]] = {}
    cancelled: dict[str, str] = {}
    allowed: dict[Path, tuple[int, int] | None] = {}
    state_pages: dict[str, tuple[Path, str]] = {}
    # The status rows of each stage: the index status page and its milestone pages, as (relative path, text).
    state_parts: dict[str, list[tuple[Path, str]]] = {}
    page_milestones: list[tuple[str, Path]] = []
    stages: list[str] = []
    for plan in sorted((root / "plans").glob(f"{name}-*.md")):
        found = project.stage_file.fullmatch(plan.name)
        if not found:
            continue
        stage = (int(found[1]), int(found[2]))
        label = f"{found[1]}.{found[2]}"
        stages.append(label)
        documents = dict(zip(("plan", "state"), stage_documents(root, docs, plan)))
        split = {kind: {milestone for milestone, _ in parts if milestone} for kind, parts in documents.items()}
        for kind, other in (("plan", "state"), ("state", "plan")):
            for milestone in sorted(split[kind] - split[other]):
                page = next(path for segment, path in documents[kind] if segment == milestone)
                errors.append(f"{page.relative_to(root)}: the milestone page of {name}/{label}/{milestone} has no "
                              f"{other} page beside the {'status page' if other == 'state' else 'stage plan'} "
                              "(ADR-0066)")
        page_milestones += [(f"{name}/{label}/{milestone}", page.relative_to(root))
                            for milestone, page in documents["plan"][1:] + documents["state"][1:]]
        for kind, segment, path in [(kind, segment, path) for kind, parts in documents.items()
                                    for segment, path in parts]:
            relative = path.relative_to(root)
            if path not in docs:
                errors.append(f"missing {name} stage {kind}: {relative}")
                continue
            index = segment is None
            span = section_span(docs[path], CANCELLED_HEADING) if kind == "plan" and index else None
            if kind == "plan" and index:
                allowed[path] = span
            if kind == "state":
                state_parts.setdefault(label, []).append((relative, docs[path]))
            for number, cells in rows(docs[path]):
                if not cells or not cells[0].startswith(f"{name}/"):
                    continue
                ident = cells[0]
                if not index:
                    match = project.ident.fullmatch(ident)
                    if not match or match[5] is None or f"{match[3]}{match[4]}" != segment:
                        errors.append(f"{relative}:{number}: {ident} is not a task of {name}/{label}/{segment}; a "
                                      "milestone page holds the task rows of its milestone (ADR-0066)")
                        continue
                if span and span[0] <= number <= span[1]:
                    match = project.ident.fullmatch(ident)
                    if (not match or match[5] is None or (int(match[1]), int(match[2])) != stage
                            or len(cells) != CANCELLED_COLUMNS):
                        errors.append(f"{relative}:{number}: invalid {name} stage cancellation row")
                    elif ident in cancelled:
                        errors.append(f"{relative}:{number}: duplicate {name} stage cancellation {ident}")
                    else:
                        cancelled[ident] = f"{relative}:{number}"
                    continue
                match = project.ident.fullmatch(ident)
                if not match:
                    errors.append(f"{relative}:{number}: invalid {name} stage ID {ident}")
                    continue
                if (int(match[1]), int(match[2])) != stage:
                    errors.append(f"{relative}:{number}: {ident} does not belong to stage {label}")
                    continue
                task = match[5] is not None
                if kind == "plan":
                    if ident in definitions:
                        errors.append(f"{relative}:{number}: duplicate {name} stage definition {ident}")
                    if len(cells) != (TASK_COLUMNS if task else MILESTONE_COLUMNS):
                        errors.append(f"{relative}:{number}: invalid {name} stage definition row")
                        continue
                    deps = project.reference.findall(cells[2]) if task else []
                    definitions[ident] = deps
                    if task and project.own_dependencies_only:
                        # A retired ID is reported by the retired-ID check instead: its successor is an ID of
                        # this project, which belongs in the dependency cell.
                        for other in sorted({found[0] for found in ANY_REFERENCE.finditer(cells[2])
                                             if found[1] != name and not retired(found[0], project)}):
                            errors.append(f"{relative}:{number}: {ident} names {other} in its dependency cell; "
                                          "cross-project prerequisites belong in the criteria")
                    if task:
                        exclusions[ident] = references(cells[4], project)
                    # Defensive under the current STREAMS: the projects without a P stream (kyto, koine) have no
                    # F or V stream either, so match[3] in "FV" already fails there.
                    if ("P" in project.streams and match[3] in "FV"
                            and any(IDENT.fullmatch(dep)[3] == "P" for dep in deps)):
                        kind_name = "feature" if match[3] == "F" else "verification"
                        errors.append(f"{ident}: {kind_name} work depends on a performance task")
                else:
                    if ident in states:
                        errors.append(f"{relative}:{number}: duplicate {name} stage state {ident}")
                    if len(cells) != 4 or cells[1] not in WORK or cells[2] not in RESULT:
                        errors.append(f"{relative}:{number}: invalid {name} stage status row")
                        continue
                    states[ident] = cells[1]
                    if len(cells[3]) > STATUS_NOTE_LIMIT:
                        errors.append(f"{relative}:{number}: status note for {ident} has "
                                      f"{len(cells[3])} characters, limit {STATUS_NOTE_LIMIT}")
                    # A finished performance experiment may reject its candidate; a P milestone whose tasks are all
                    # COMPLETE takes FAILED from such a task (derived_milestone).
                    rejected = match[3] == "P" and cells[2] == "FAILED"
                    if cells[1] == "COMPLETE" and cells[2] not in {"PASS", "QUALIFIED"} and not rejected:
                        errors.append(f"{ident}: COMPLETE without a scoped passing result")
            if not index:
                continue
            if kind == "plan":
                plans[label] = (relative, docs[path])
                entries = queue_entries(docs[path])
                if entries is None:
                    errors.append(f"{relative}: missing {name} stage progress queue")
                else:
                    queues[label] = (relative, entries)
            else:
                state_pages[label] = (relative, docs[path])

    for ident in sorted(cancelled.keys() & definitions.keys()):
        errors.append(f"{ident}: cancelled {name} stage ID is defined again ({cancelled[ident]})")
    milestones = {ident for ident in definitions if not is_task(ident)}
    for ident, relative in page_milestones:
        if ident not in milestones:
            errors.append(f"{relative}: milestone page of {ident}, which no milestone row of the stage plan defines "
                          "(ADR-0066)")
    tasks = set(definitions) - milestones
    for ident in tasks:
        parent = ident.rsplit("/", 1)[0]
        if parent not in milestones:
            errors.append(f"{ident}: missing {name} stage parent milestone")
        else:
            definitions[parent].append(ident)
    for ident, deps in definitions.items():
        for dep in deps:
            if dep in cancelled:
                errors.append(f"{ident}: depends on cancelled {name} stage ID {dep}")
            elif dep not in definitions:
                errors.append(f"{ident}: undefined {name} stage dependency {dep}")
            elif stage_of(dep) > stage_of(ident):
                errors.append(f"{ident}: depends on later stage {dep}")
    for ident in sorted(states.keys() - definitions.keys()):
        if ident in cancelled:
            errors.append(f"{ident}: cancelled {name} stage ID has a status row")
        else:
            errors.append(f"undefined {name} stage state ID {ident}")
    for ident in milestones - states.keys():
        errors.append(f"{ident}: {name} stage milestone missing from current status")
    for ident, state in states.items():
        if state == "COMPLETE":
            for dep in definitions.get(ident, []):
                if states.get(dep, "PLANNED") != "COMPLETE":
                    errors.append(f"{ident}: COMPLETE but {name} stage dependency {dep} is not COMPLETE")

    # Cross-milestone handoffs a task receives, one per naming row (guardrail 2).
    received: dict[str, set[str]] = {ident: set() for ident in tasks}
    for source, named in exclusions.items():
        for target in named:
            if target in received and target.rsplit("/", 1)[0] != source.rsplit("/", 1)[0]:
                received[target].add(source)
    for target in sorted(received):
        if len(received[target]) > HANDOFF_LIMIT:
            errors.append(f"{target}: receives {len(received[target])} cross-milestone handoffs, limit "
                          f"{HANDOFF_LIMIT} ({', '.join(sorted(received[target]))})")

    visited: set[str] = set()
    active: list[str] = []
    cyclic = False

    def visit(ident: str) -> None:
        nonlocal cyclic
        if ident in active:
            cyclic = True
            errors.append(f"{name} stage dependency cycle: " + " -> ".join(active[active.index(ident):] + [ident]))
            return
        if ident in visited:
            return
        active.append(ident)
        for dep in definitions.get(ident, []):
            visit(dep)
        active.pop()
        visited.add(ident)

    for ident in definitions:
        visit(ident)

    def task_closure(ident: str) -> set[str]:
        """Tasks a reference stands for: a milestone reference means all of its tasks."""
        if ident not in definitions:
            return set()
        return {ident} if is_task(ident) else {dep for dep in definitions[ident] if is_task(dep)}

    for label, (relative, entries) in queues.items():
        stage_tasks = {ident for ident in tasks if f"{stage_of(ident)[0]}.{stage_of(ident)[1]}" == label}
        position = positions.setdefault(label, {})
        for expected, (number, place, ident) in enumerate(entries, 1):
            if int(place) != expected:
                errors.append(f"{relative}:{number}: queue position {place}, expected {expected}")
            if ident in cancelled:
                errors.append(f"{relative}:{number}: queue entry {ident} is cancelled")
            elif ident not in stage_tasks:
                errors.append(f"{relative}:{number}: queue entry {ident} is not a stage {label} task")
            elif ident in position:
                errors.append(f"{relative}:{number}: duplicate queue entry {ident}")
            else:
                position[ident] = expected
        for ident in sorted(stage_tasks - position.keys()):
            errors.append(f"{ident}: missing from the stage {label} progress queue")
        for ident, place in position.items():
            for dep in definitions[ident]:
                for needed in sorted(task_closure(dep)):
                    if states.get(needed) == "COMPLETE" or needed not in tasks:
                        continue
                    if needed in position:
                        if position[needed] > place:
                            errors.append(f"{ident}: queued before its dependency {needed}")
                    elif stage_of(needed) != stage_of(ident):
                        errors.append(f"{ident}: depends on {needed}, which is neither COMPLETE nor queued")

    # Version checkpoints (ADR-0019): a partition of the stage's tasks, closed under dependencies.
    checkpoint_count = 0
    for label, (relative, text) in plans.items():
        span = section_span(text, CHECKPOINT_HEADING)
        if span is None:
            continue
        section = "\n".join(text.splitlines()[span[0] - 1:span[1]])
        found = [(span[0] + number - 1, cells) for number, cells in rows(section)
                 if cells and CHECKPOINT_TAG.fullmatch(cells[0])]
        checkpoint_count += len(found)
        tags = [f"v{label}.0-dev.{number}" for number in range(1, len(found))] + [f"v{label}.0"]
        if found and [cells[0] for _, cells in found] != tags:
            errors.append(f"{relative}: version checkpoint tags are not {', '.join(tags)} in this order")
        stage_tasks = {ident for ident in tasks if f"{stage_of(ident)[0]}.{stage_of(ident)[1]}" == label}
        owner: dict[str, int] = {}
        for index, (number, cells) in enumerate(found):
            if len(cells) != CHECKPOINT_COLUMNS:
                errors.append(f"{relative}:{number}: invalid version checkpoint row")
                continue
            members = {task for ref in references(cells[2], project) for task in task_closure(ref)} & stage_tasks
            for ident in sorted(members & owner.keys()):
                errors.append(f"{relative}:{number}: {ident} belongs to checkpoints "
                              f"{found[owner[ident]][1][0]} and {cells[0]}")
            owner.update({ident: index for ident in members - owner.keys()})
            places = {place for start, end in POSITIONS.findall(cells[3])
                      for place in range(int(start), int(end or start) + 1)}
            if places != {positions.get(label, {}).get(ident) for ident in members}:
                errors.append(f"{relative}:{number}: queue positions of checkpoint {cells[0]} do not match its tasks")
        for ident in sorted(stage_tasks - owner.keys()):
            errors.append(f"{ident}: missing from the stage {label} version checkpoints")
        for ident, index in sorted(owner.items()):
            for needed in sorted({task for dep in definitions[ident] for task in task_closure(dep)}):
                if owner.get(needed, -1) > index:
                    errors.append(f"{ident}: checkpoint {found[index][1][0]} depends on {needed} of the later "
                                  f"checkpoint {found[owner[needed]][1][0]}")
        rule = RESERVED_RULE.search(text)
        for ident in sorted(references(rule[0], project) & owner.keys() if rule else []):
            if owner[ident] != len(found) - 1:
                errors.append(f"{ident}: reserved task is not in the last version checkpoint")

    # Dependency depth counts unfinished tasks only, including the task itself (guardrail 9).
    depth: dict[str, int] = {}

    def chain(ident: str) -> int:
        if ident not in depth:
            depth[ident] = 0
            below = max((chain(needed) for dep in definitions[ident] for needed in task_closure(dep)), default=0)
            depth[ident] = 0 if states.get(ident) == "COMPLETE" else below + 1
        return depth[ident]

    limit = project.depth_limit
    overview = (root / project.overview).resolve()
    if overview in docs:
        stated = DEPTH_TEXT.search(docs[overview])
        if stated:
            limit = int(stated[1])
        else:
            errors.append(f"{project.overview}: {project.depth_rule} does not state the dependency depth limit "
                          "(链深上限为 N)")
    longest = 0 if cyclic else max((chain(ident) for ident in tasks), default=0)
    if longest > limit:
        critical = [max(sorted(tasks), key=chain)]
        while below := [needed for dep in definitions[critical[-1]] for needed in sorted(task_closure(dep))
                        if depth[needed] > 0]:
            critical.append(max(below, key=chain))
        errors.append(f"{name} stage dependency depth {longest} exceeds the limit {limit}: "
                      + " -> ".join(reversed(critical)))

    # Unfinished tasks that wait on each BLOCKED task, directly or transitively (guardrail 9).
    dependents: dict[str, set[str]] = {ident: set() for ident in tasks}
    for ident in tasks:
        for dep in definitions[ident]:
            for needed in task_closure(dep) - {ident}:
                dependents[needed].add(ident)
    downstream: dict[str, int] = {}
    for ident in sorted(ident for ident in tasks if states.get(ident) == "BLOCKED"):
        waiting: set[str] = set()
        pending = [ident]
        while pending:
            for child in dependents[pending.pop()] - waiting:
                waiting.add(child)
                pending.append(child)
        downstream[ident] = len({child for child in waiting - {ident} if states.get(child) != "COMPLETE"})

    # The status rows and "下一步" of the current stage status page (koine/0.2/G01/T00), the findings register of each
    # status page and, on a page with the 承接任务 column, its reserved tasks against "下一步" (ADR-0056 decisions 11
    # and 14).
    current = current_status_pages(root, docs)
    for label, (relative, text) in state_pages.items():
        if (root / relative).resolve() in current and relative not in UNREWRITTEN_STATUS_PAGES:
            check_status_page(relative, text, project, label, definitions, errors, state_parts.get(label))
        assigned = check_register(relative, text, project, definitions, cancelled, errors)
        rule = RESERVED_RULE.search(plans[label][1]) if label in plans else None
        if assigned is None or rule is None:
            continue
        listed = next_step_tasks(text)
        for ident in sorted(references(rule[0], project) & tasks):
            if f"{stage_of(ident)[0]}.{stage_of(ident)[1]}" != label:
                continue
            state = states.get(ident, "PLANNED")
            ready = all(states.get(needed) == "COMPLETE" for dep in definitions[ident] for needed in task_closure(dep))
            if state == "IN PROGRESS" and ident not in listed:
                errors.append(f"{relative}: reserved task {ident} is IN PROGRESS, but no item of 下一步 starts with it")
            elif state == "PLANNED" and ident not in assigned and ident in listed:
                errors.append(f"{relative}: reserved task {ident} is idle: no OPEN finding names it in 承接任务, so no "
                              "item of 下一步 starts with it (ADR-0056)")
            elif (state == "PLANNED" and ident in assigned and ready and name in RESERVED_PRIORITY
                  and ident not in listed):
                errors.append(f"{relative}: reserved task {ident} is runnable: an OPEN finding names it in 承接任务 and "
                              "its dependencies are COMPLETE, so it takes an active slot and an item of 下一步 "
                              "starts with it (ADR-0056)")

    for relative, heading in project.cancelled_tables.items():
        path = (root / relative).resolve()
        if path in docs:
            allowed[path] = section_span(docs[path], heading)
    # The retired ID ledger (ADR-0071); a root without the project's stage plans has none to check.
    if project.ledger and stages:
        errors.extend(check_ledger(root, docs, project.ledger))
    for path, body in docs.items():
        relative = path.relative_to(root)
        if project.retired and not retired_exempt(relative):
            for number, line in enumerate(body.splitlines(), 1):
                for pattern, reason in project.retired:
                    for ident in sorted(set(pattern.findall(line))):
                        errors.append(f"{relative}:{number}: retired ID {ident}; {reason}")
        if "history" in relative.parts or "decisions" in relative.parts:
            continue
        rest = outside(body, allowed.get(path))
        for ident in sorted(set(project.reference.findall(rest)) & cancelled.keys()):
            errors.append(f"{relative}: cancelled {name} stage ID {ident} is named outside the "
                          "cancelled-task tables")
        for ident in set(project.reference.findall(body)):
            if ident not in definitions and ident not in cancelled:
                errors.append(f"{relative}: undefined {name} stage reference {ident}")
        for start, end in project.range.findall(body):
            members = range_members(start, end)
            if members is None:
                errors.append(f"{relative}: invalid {name} stage ID range {start}–{end}")
                continue
            for ident in members:
                if ident in cancelled:
                    errors.append(f"{relative}: range contains cancelled {name} stage ID {ident}")
                elif ident not in definitions:
                    errors.append(f"{relative}: range contains undefined {name} stage ID {ident}")
    counts = {f"{name}_stages": len(stages), f"{name}_stage_milestones": len(milestones),
              f"{name}_stage_tasks": len(tasks), f"{name}_stage_depth": longest,
              f"{name}_stage_handoffs": max((len(sources) for sources in received.values()), default=0),
              f"{name}_stage_blocked": len(downstream), f"{name}_stage_cancelled": len(cancelled),
              f"{name}_stage_checkpoints": checkpoint_count}
    counts.update({f"{name}_stage_downstream[{ident}]": number for ident, number in downstream.items()})
    return errors, counts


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


def current_status_pages(root: Path, docs: dict[Path, str]) -> set[Path]:
    """The stage status pages that the overview's project rows name (the current stage of each project)."""
    return {page for _, _, _, page in overview_table(root, docs) or [] if page is not None}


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

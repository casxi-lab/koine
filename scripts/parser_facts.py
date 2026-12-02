"""The Python side of the two-parser comparison (koine/0.2/A00/T01, K04 of the koine target scope).

The comparison (atlas/ci/compare.ts, the step "两个解析器的比较" of the job extractor in .github/workflows/check.yml)
reads one koine commit twice: this module reads it with the parsers of check-docs.py, check_krepi_stages.py and
check_metadata.py of the same commit, and atlas/ reads the extractor's bundle of it. Each comparison item is a set
of tuples, and the two sides must give the same set for every item. The 19 items, their tuples and where each side
takes them from are listed in atlas/README.md (Use, "Comparing the two parsers"); ITEMS keeps their order.

This module only reads: it imports the parsing functions of the three check modules and walks their loops without
changing what they judge (validate_stages, finding_tables, validate_overview, Context.code_table, check_codes,
heading_anchors, read_rules). The owner-decision tables have no reader in the checks; they are read here as
docs/governance/metadata.md#计划与状态页的表 writes them, the numbers only and without checks.

Usage: python -I -B scripts/parser_facts.py <koine tree> [--out <file>]

Writes {"items": {<item>: [<tuple>, ...]}} as JSON to the file or to stdout, each tuple a JSON array, in the order the
tree is read; the comparison treats each item as a set. Exit 0 when the tree was read, 1 when it cannot be (no
docs/governance/metadata.md, or a table of that page that read_rules cannot read), 2 on a usage error. Run with -I,
the module puts its own directory first on the import path, so that the check modules are those next to it.
"""
from __future__ import annotations

import json
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

check_docs = __import__("check-docs")
import check_krepi_stages as ks  # noqa: E402
import check_metadata as cm  # noqa: E402

ITEMS = ("stage-milestones", "stage-tasks", "deps", "queue", "cancelled", "work-milestones", "work-tasks",
         "findings", "finding-assignees", "od-open", "od-decided", "overview", "code-table", "research-codes",
         "code-unmatched", "metadata-kinds", "metadata-keys", "metadata-enums", "anchors")
# The projects whose stage plans are compared (koine/0.2/A00/T01 start record, D1): the frozen CAS and kyma are not.
PROJECTS = (ks.KREPI, ks.KALYX, ks.KOSMO, ks.KYTO, ks.KOINE)
OD_SECTION = re.compile(r"(?m)^##[ \t]+待负责人决定[ \t]*$")
OD_OPEN = ["编号", "待决定事项"]
OD_DECIDED = ["编号", "决定日期"]
_CODE = r"[A-Z]{1,2}[0-9]{1,2}"
# The two directions of code-unmatched, by check_codes's messages: a code of codes that the code table does not
# give this file's section for (forward), and a row of the code table that links this file with a code that codes
# lacks (reverse). A code the table lists more than once is in neither: check_codes reports it as such.
FORWARD = re.compile(rf"codes: (?:({_CODE}) is missing from the code table|the code table entry of ({_CODE}) \()")
REVERSE = re.compile(rf"the code table of \S+ \(\S+\) links ({_CODE}) to this document, but codes does not list it")
OVERVIEW_ERROR = re.compile(r"progress/README\.md:(\d+): (.*)")


class Unreadable(Exception):
    """The tree cannot be read (the message says why)."""


def overview_verdict(message: str) -> str | None:
    """The verdict of one error of validate_overview: record-link, state-value, state-stale or None."""
    if "is not a stage status page" in message:
        return "record-link"
    if "but a project row is PLANNED or IN PROGRESS" in message:
        return "state-value"
    if " gives " in message:
        return "state-stale"
    return None


def owner_decisions(text: str) -> tuple[list[str], list[str]]:
    """The numbers of the open and the decided owner decisions of a status page: the first cells of the tables of the
    "## 待负责人决定" section whose header starts with 编号 | 待决定事项 and with 编号 | 决定日期 (the latter under
    "### 已决定"), backticks removed."""
    span = ks.section_span(text, OD_SECTION)
    opened: list[str] = []
    decided: list[str] = []
    if span is None:
        return opened, decided
    lines = text.splitlines()
    header: list[str] | None = None
    for number in range(span[0], min(span[1], len(lines)) + 1):
        line = lines[number - 1]
        if not (line.startswith("|") and line.endswith("|")):
            header = None
            continue
        if ks.TABLE_RULE.fullmatch(line):
            continue
        cells = ks.cells_of(line)
        if header is None:
            header = cells
            continue
        ident = cells[0].strip("`") if cells else ""
        if header[:2] == OD_OPEN:
            opened.append(ident)
        elif header[:2] == OD_DECIDED:
            decided.append(ident)
    return opened, decided


def stage_facts(root: Path, docs: dict[Path, str], facts: dict[str, list]) -> None:
    """The items of the stage plans and their status pages, as validate_stages and finding_tables read them."""
    for project in PROJECTS:
        name = project.name
        for plan in sorted((root / "plans").glob(f"{name}-*.md")):
            found = project.stage_file.fullmatch(plan.name)
            if not found:
                continue
            stage = (int(found[1]), int(found[2]))
            version = f"{name}@{found[1]}.{found[2]}"
            definitions: dict[str, list[str]] = {}
            cancelled: list[str] = []
            states: dict[str, str] = {}
            # A split stage (ADR-0066) reads as its index pages and its milestone pages (validate_stages): the rows of
            # all of them, the sections of the index pages.
            plan_parts, state_parts = ks.stage_documents(root, docs, plan)
            plan_path, state_path = plan_parts[0][1], state_parts[0][1]
            if plan_path in docs:
                text = docs[plan_path]
                span = ks.section_span(text, ks.CANCELLED_HEADING)
                for part, (_, path) in enumerate(plan_parts):
                    for number, cells in ks.rows(docs[path]):
                        if not cells or not cells[0].startswith(f"{name}/"):
                            continue
                        ident = cells[0]
                        match = project.ident.fullmatch(ident)
                        if part == 0 and span and span[0] <= number <= span[1]:
                            if (match and match[5] is not None and (int(match[1]), int(match[2])) == stage
                                    and len(cells) == ks.CANCELLED_COLUMNS and ident not in cancelled):
                                cancelled.append(ident)
                            continue
                        if not match or (int(match[1]), int(match[2])) != stage:
                            continue
                        task = match[5] is not None
                        if len(cells) != (ks.TASK_COLUMNS if task else ks.MILESTONE_COLUMNS) or ident in definitions:
                            continue
                        definitions[ident] = project.reference.findall(cells[2]) if task else []
                        facts["stage-tasks" if task else "stage-milestones"].append([version, ident])
                        for dep in definitions[ident]:
                            facts["deps"].append([ident, dep])
                for _, place, ident in ks.queue_entries(text) or []:
                    facts["queue"].append([version, int(place), ident])
            if state_path in docs:
                text = docs[state_path]
                for _, path in state_parts:
                    for _, cells in ks.rows(docs[path]):
                        if (len(cells) == 4 and project.ident.fullmatch(cells[0]) and cells[1] in ks.WORK
                                and cells[2] in ks.RESULT):
                            # validate_stages lets a second row of one ID override the first (and reports it); the
                            # comparison takes the first, as the extractor keeps it.
                            states.setdefault(cells[0], cells[1])
                for _, header, _, body in ks.finding_tables(text):
                    for _, row in body:
                        if len(row) != len(header):
                            continue
                        facts["findings"].append([version, row[0], row[2].strip("`")])
                        if tuple(header) == ks.FINDING_HEADER:
                            facts["finding-assignees"].append([version, row[0], re.findall(r"`([^`]+)`", row[-1])])
                opened, decided = owner_decisions(text)
                facts["od-open"] += [[name, ident] for ident in opened]
                facts["od-decided"] += [[name, ident] for ident in decided]
            facts["cancelled"] += [[version, ident] for ident in cancelled]
            for ident in definitions:
                kind = "work-tasks" if ks.is_task(ident) else "work-milestones"
                facts[kind].append([ident, states.get(ident, "PLANNED")])


def overview_facts(root: Path, docs: dict[Path, str], facts: dict[str, list]) -> None:
    """validate_overview's errors on progress/README.md, read back as (line, verdict)."""
    errors, _ = ks.validate_overview(root, docs)
    for error in errors:
        found = OVERVIEW_ERROR.match(error)
        verdict = overview_verdict(found[2]) if found else None
        if verdict:
            facts["overview"].append([int(found[1]), verdict])


def code_facts(root: Path, texts: dict[Path, str], docs: dict[Path, str], meta: cm.Rules,
               facts: dict[str, list]) -> None:
    """The code tables, the codes of the target research and check_codes's judgement of the two directions."""
    rules, _ = cm.document_rules(root)
    ctx = cm.Context(root, texts, docs, rules, meta)
    for group, (project, page, _) in meta.target_groups.items():
        if page is None:
            continue
        for code, entries in ctx.code_table(group).items():
            for _, linked, anchor in entries:
                facts["code-table"].append([project, code, linked, anchor])
    for path in sorted(texts):
        relative = path.relative_to(root)
        if relative.parts[:2] != ("docs", "research") or len(relative.parts) != 4:
            continue
        group = relative.parts[2]
        if group not in meta.target_groups or meta.target_groups[group][1] is None:
            continue
        block, _ = cm.split_front_matter(texts[path])
        data, _ = cm.parse(block, relative) if block is not None else (None, [])
        if not isinstance(data, dict) or "codes" not in data:
            continue
        facts["research-codes"].append([relative.as_posix(), data["codes"]])
        doc = cm.Document(ctx, relative, "research", data, False, None)
        cm.check_codes(doc, docs[path], group)
        table = ctx.code_table(group)
        seen: set[tuple[str, str]] = set()
        for message in doc.errors:
            if found := FORWARD.search(message):
                code, direction = found[1] or found[2], "forward"
            elif (found := REVERSE.search(message)) and len(table.get(found[1], [])) == 1:
                code, direction = found[1], "reverse"
            else:
                continue
            if (code, direction) not in seen:
                seen.add((code, direction))
                facts["code-unmatched"].append([relative.as_posix(), code, direction])


def metadata_facts(meta: cm.Rules, facts: dict[str, list]) -> None:
    """The kinds, keys and enumerated values check_metadata.py reads from docs/governance/metadata.md."""
    facts["metadata-kinds"] = [["record-kind", kind] for kind in sorted(meta.record_kinds)]
    keys = [["adr", key] for key in sorted(meta.schemas["adr"].allowed)]
    keys += [["record", key] for key in sorted(set().union(*(meta.schemas[k].allowed for k in meta.record_kinds)))]
    keys += [[kind, key] for kind in meta.four_kinds for key in sorted(meta.schemas[kind].allowed)]
    facts["metadata-keys"] = keys
    enums = [["relation-type", value] for value in meta.relation_types]
    enums += [["repo-key", value] for value in meta.repos]
    enums += [["research-group", f"{group}={project}:{page or '-'}"]
              for group, (project, page, _) in meta.target_groups.items()]
    enums += [["adr-status", value] for value in meta.adr_status]
    enums += [["lifecycle", value] for value in meta.lifecycles]
    enums += [["sample-event", value] for value in meta.sample_events]
    enums += [["project-key", value] for value in meta.project_keys]
    facts["metadata-enums"] = enums


def facts(root: Path) -> dict[str, list]:
    """The tuples of every comparison item for the koine tree at `root`; raises Unreadable."""
    root = root.resolve()
    files = check_docs.documents(root)
    texts = {path.resolve(): path.read_text() for path in files}
    errors: list[str] = []
    docs = {path.resolve(): check_docs.prose(texts[path.resolve()], path.relative_to(root), errors)
            for path in files}
    guide = (root / cm.GUIDE).resolve()
    if guide not in docs:
        raise Unreadable(f"{cm.GUIDE} is missing")
    meta, problems = cm.read_rules(docs[guide])
    if meta is None or problems:
        raise Unreadable("; ".join(problems) or f"{cm.GUIDE} cannot be read")
    out: dict[str, list] = {item: [] for item in ITEMS}
    stage_facts(root, docs, out)
    overview_facts(root, docs, out)
    code_facts(root, texts, docs, meta, out)
    metadata_facts(meta, out)
    for path in sorted(docs):
        found = cm.heading_anchors(docs[path])
        out["anchors"].append([path.relative_to(root).as_posix(), [found[number] for number in sorted(found)]])
    return out


def main(argv: list[str]) -> int:
    usage = "usage: python -I -B scripts/parser_facts.py <koine tree> [--out <file>]"
    if len(argv) not in (1, 3) or (len(argv) == 3 and argv[1] != "--out") or not Path(argv[0]).is_dir():
        print(usage, file=sys.stderr)
        return 2
    try:
        result = facts(Path(argv[0]))
    except Unreadable as e:
        print(f"parser_facts: {argv[0]}: {e}", file=sys.stderr)
        return 1
    text = json.dumps({"items": result}, ensure_ascii=False) + "\n"
    if len(argv) == 3:
        Path(argv[2]).write_text(text)
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

"""Validate CAS proposal records (docs/proposals/cas-*.md) once their content lives in casxi-cas.

A proposal becomes a record when a list item of its header (the lines between the H1 and the next
heading) starts with the casxi-cas location label, whatever its marker, indentation or spacing, so
that a record with a malformed bullet is still checked and fails R1. Full proposals without such an
item are skipped, even when they mention the label elsewhere. Digits in IDs and versions are ASCII
only, and a version is written without a leading zero. Whether the casxi-cas files exist is a
cross-repository question and is not checked; links, anchors, tables and task IDs are checked by
the generic rules of check-docs.py.
"""
from __future__ import annotations

from collections import Counter
from pathlib import Path
import re

LOCATION_LABEL = "casxi-cas 位置（唯一来源）"
HEADER = ("提案 ID / 当前版本", LOCATION_LABEL, "功能 / CAP", "功能任务 / 证明任务",
          "提案工作状态", "迁移说明", "流程依据")
VERSION_COLUMNS = ["版本", "日期", "casxi-cas PR / 合并提交", "审查结论", "历史记录"]
INDEX_COLUMNS = ["需求 ID", "casxi-cas 位置", "功能任务", "证明任务 / 目标"]
# Sections whose content moved to casxi-cas; a record keeps none of them.
REMOVED = ("用户可观察的需求", "需求与非目标", "契约对应", "独立规格与设计", "可证明设计",
           "依赖、变更和证明方案", "依赖、变更与证明方案", "验收与修复规则")

PROPOSAL_ID = re.compile(r"CAS-[A-Z0-9]+-[0-9]{3}")
VERSION = re.compile(r"[1-9][0-9]*")
# The header version follows the row rule and ends there: '/ 2；' and '/ 2。' pass, '/ 2３', '/ 2x' and
# '/ 2.1' do not (\w is Unicode-aware, so it also covers full-width digits and CJK characters).
ID_BULLET = re.compile(r"`([^`]*)`\s*/\s*(" + VERSION.pattern + r")(?!\w|\.\w)")
# Looser than the R1 parse on purpose, so that a near-miss location bullet makes the file a record.
LOCATION_ITEM = re.compile(r"\s*(?:[-*+]|[0-9]+[.)])\s*" + re.escape(LOCATION_LABEL))
LOCATION = re.compile(r"docs/domains/[a-z0-9-]+/[a-z0-9-]+/")
COMMIT = re.compile(r"[0-9a-f]{7,40}|__MERGE__")
REQUIREMENT = re.compile(r"([A-Z]{2,5})-R[0-9]{2}")
CODE_SPAN = re.compile(r"`([^`]*)`")
HEADING = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")
DELIMITER = re.compile(r":?-{3,}:?")


def cells(line: str) -> list[str]:
    return [cell.strip() for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def first_table(lines: list[str], start: int, end: int) -> list[tuple[int, list[str]]]:
    """Return the rows of the first table in lines[start:end] as (line number, cells)."""
    rows: list[tuple[int, list[str]]] = []
    for index in range(start, end):
        line = lines[index]
        if line.startswith("|") and line.endswith("|"):
            rows.append((index + 1, cells(line)))
        elif rows:
            break
    return rows


def section(lines: list[str], title: str) -> tuple[int, int] | None:
    """Return (heading index, end index) of the level-2 section with this exact title."""
    for index, line in enumerate(lines):
        match = HEADING.match(line)
        if match and len(match[1]) == 2 and match[2] == title:
            end = next((later for later in range(index + 1, len(lines))
                        if (heading := HEADING.match(lines[later])) and len(heading[1]) <= 2), len(lines))
            return index, end
    return None


def header(lines: list[str]) -> tuple[int | None, int, int]:
    """Return (H1 index or None, start, end): the header is lines[start:end], from the H1 to the next heading.

    The H1 is found with the same pattern that ends the header, so '#<TAB>Title' is the H1 and not an empty header."""
    title = next((index for index, line in enumerate(lines)
                  if (heading := HEADING.match(line)) and len(heading[1]) == 1), None)
    start = 0 if title is None else title + 1
    end = next((index for index in range(start, len(lines)) if HEADING.match(lines[index])), len(lines))
    return title, start, end


def merge_commits(cell: str) -> list[str]:
    """Return the commits of a 版本 cell: the code spans written after '/', bare as in 'PR #52 / `17b4b19`'
    or as link text as in 'PR #52 / [`17b4b19`](https://github.com/erthoaers/casxi-cas/commit/17b4b19)'."""
    return [span[1] for span in CODE_SPAN.finditer(cell) if re.search(r"/\s*\[?$", cell[:span.start()])]


def table_body(rows: list[tuple[int, list[str]]]) -> list[tuple[int, list[str]]]:
    return [(number, row) for number, row in rows[1:] if not all(DELIMITER.fullmatch(cell) for cell in row)]


def check_record(label: Path, lines: list[str], errors: list[str]) -> dict:
    """Check the rules that concern one record; return the facts compared across records."""
    facts: dict = {"id": None, "location": None, "prefix": None, "requirements": []}
    title, header_start, header_end = header(lines)
    if title is None:
        errors.append(f"{label}: R2 record has no title")
        return facts

    # R1: the header bullets are exactly the template's, in its order.
    bullets: dict[str, tuple[int, str]] = {}
    labels: list[str] = []
    for index in range(header_start, header_end):
        line = lines[index]
        if not line.startswith("- "):
            continue
        name = line[2:].split("：", 1)[0].strip()
        if name in bullets:
            errors.append(f"{label}:{index + 1}: R1 duplicate header bullet {name}")
            continue
        if name not in HEADER:
            errors.append(f"{label}:{index + 1}: R1 unexpected header bullet {name}")
            continue
        bullets[name] = (index + 1, line[2:].split("：", 1)[1] if "：" in line else "")
        labels.append(name)
    for name in HEADER:
        if name not in bullets:
            errors.append(f"{label}: R1 missing header bullet {name}")
    if labels != sorted(labels, key=HEADER.index):
        errors.append(f"{label}: R1 header bullets out of template order: " + "；".join(labels))

    # R2: the proposal ID and the header version. The title is written '# ', as the generic one-title check expects.
    version = None
    heading = HEADING.match(lines[title])[2]
    if not lines[title].startswith("# ") or "：" not in heading:
        errors.append(f"{label}:{title + 1}: R2 title must read '# CAS-<主题>-<序号>：<标题>'")
    if HEADER[0] in bullets:
        number, value = bullets[HEADER[0]]
        match = ID_BULLET.match(value.strip())
        if not match:
            errors.append(f"{label}:{number}: R2 header must give the proposal ID as a code span followed by '/ <version>'")
        else:
            ident, version = match[1], int(match[2])
            if not PROPOSAL_ID.fullmatch(ident):
                errors.append(f"{label}:{number}: R2 invalid proposal ID {ident}")
            elif "：" in heading and heading.split("：", 1)[0].strip() != ident:
                errors.append(f"{label}:{title + 1}: R2 title prefix does not equal the proposal ID {ident}")
            else:
                facts["id"] = (ident, number)

    # R3: the casxi-cas location is a component directory below docs/domains/.
    if LOCATION_LABEL in bullets:
        number, value = bullets[LOCATION_LABEL]
        span = CODE_SPAN.search(value)
        if not span or not value.strip().startswith("`"):
            errors.append(f"{label}:{number}: R3 casxi-cas location must start with a code span")
        elif not LOCATION.fullmatch(span[1]):
            errors.append(f"{label}:{number}: R3 casxi-cas location {span[1]} is not docs/domains/<域>/<组件>/")
        else:
            facts["location"] = (span[1], number)

    # R4: the 版本 table runs 1..N, N is the header version, and each row names its commits.
    found = section(lines, "版本")
    if found is None:
        errors.append(f"{label}: R4 missing section ## 版本")
    else:
        rows = first_table(lines, *found)
        if not rows or rows[0][1] != VERSION_COLUMNS:
            errors.append(f"{label}:{found[0] + 1}: R4 版本 table must have the columns " + " | ".join(VERSION_COLUMNS))
        else:
            versions = []
            for number, row in table_body(rows):
                if not VERSION.fullmatch(row[0]):
                    errors.append(f"{label}:{number}: R4 invalid version {row[0]}")
                    continue
                versions.append(int(row[0]))
                commits = merge_commits(row[2]) if len(row) > 2 else []
                if not commits:
                    errors.append(f"{label}:{number}: R4 version {row[0]} names no casxi-cas commit")
                for commit in commits:
                    if not COMMIT.fullmatch(commit):
                        errors.append(f"{label}:{number}: R4 invalid commit {commit} (7–40 hex digits or __MERGE__)")
            if not versions:
                errors.append(f"{label}:{found[0] + 1}: R4 版本 table lists no version")
            elif versions != list(range(1, len(versions) + 1)):
                errors.append(f"{label}:{found[0] + 1}: R4 版本 rows must run 1..N without gaps, found "
                              + ", ".join(map(str, versions)))
            elif version is not None and versions[-1] != version:
                errors.append(f"{label}:{found[0] + 1}: R4 last version row {versions[-1]}"
                              f" does not equal the header version {version}")

    # R5 and R7: no removed section remains; level-3 headings are unique.
    third: Counter[str] = Counter()
    for index, line in enumerate(lines):
        match = HEADING.match(line)
        if not match:
            continue
        name = " ".join(match[2].split())
        if name in REMOVED:
            errors.append(f"{label}:{index + 1}: R5 removed section {name} remains")
        if len(match[1]) == 3:
            third[name] += 1
            if third[name] == 2:
                errors.append(f"{label}:{index + 1}: R7 duplicate level-3 heading {name}")

    # R6: the requirement index uses one prefix and unique IDs.
    found = section(lines, "需求索引")
    if found is None:
        errors.append(f"{label}: R6 missing section ## 需求索引")
    else:
        rows = first_table(lines, *found)
        if not rows or rows[0][1] != INDEX_COLUMNS:
            errors.append(f"{label}:{found[0] + 1}: R6 需求索引 table must have the columns " + " | ".join(INDEX_COLUMNS))
        else:
            prefixes: set[str] = set()
            seen: set[str] = set()
            for number, row in table_body(rows):
                ident = row[0].strip("`")
                match = REQUIREMENT.fullmatch(ident)
                if not match:
                    errors.append(f"{label}:{number}: R6 invalid requirement ID {ident}")
                    continue
                if ident in seen:
                    errors.append(f"{label}:{number}: R6 duplicate requirement ID {ident}")
                    continue
                seen.add(ident)
                prefixes.add(match[1])
                facts["requirements"].append((ident, number))
            if not seen:
                errors.append(f"{label}:{found[0] + 1}: R6 需求索引 lists no requirement")
            if len(prefixes) > 1:
                errors.append(f"{label}:{found[0] + 1}: R6 requirement IDs use several prefixes: "
                              + ", ".join(sorted(prefixes)))
            elif prefixes:
                facts["prefix"] = (prefixes.pop(), found[0] + 1)
    return facts


def validate_cas_records(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    root = root.resolve()
    proposals = root / "docs/proposals"
    owners: dict[str, dict[str, Path]] = {"id": {}, "location": {}, "prefix": {}, "requirement": {}}
    rules = {"id": "R2 proposal ID", "location": "R3 casxi-cas location",
             "prefix": "R6 requirement prefix", "requirement": "R6 requirement ID"}
    count = 0

    def claim(kind: str, label: Path, value: str, number: int) -> None:
        owner = owners[kind].setdefault(value, label)
        if owner != label:
            errors.append(f"{label}:{number}: {rules[kind]} {value} is already used by {owner}")

    for path in sorted(docs):
        if path.parent != proposals or not re.fullmatch(r"cas-.+\.md", path.name):
            continue
        lines = docs[path].splitlines()
        # The test is on the label, not on label + '：', and accepts any list marker, indentation or spacing, so
        # a record whose location bullet is malformed is still checked and fails R1.
        _, start, end = header(lines)
        if not any(LOCATION_ITEM.match(line) for line in lines[start:end]):
            continue
        count += 1
        label = path.relative_to(root)
        facts = check_record(label, lines, errors)
        for kind in ("id", "location", "prefix"):
            if facts[kind]:
                claim(kind, label, *facts[kind])
        for ident, number in facts["requirements"]:
            claim("requirement", label, ident, number)
    return errors, {"cas_records": count}

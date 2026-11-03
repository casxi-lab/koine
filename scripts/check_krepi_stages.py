"""Validate stage-scoped krepi milestones (krepi/<stage>/<stream><nn>) and their progress queues.

The rules follow check_cas_stages.py: every stage has a plan (plans/krepi-<stage>.md) and a
status page (progress/projects/krepi-<stage>.md); identifiers belong to the stage of their
file, are defined once, depend only on defined work of the same or an earlier stage, never let
feature or verification work wait for performance work, and have no dependency cycles.
krepi task rows use the six task-scoping columns (docs/governance/task-scoping.md), status notes
stay within the TS-19 length limit, and each stage's progress queue lists every task once, after
the tasks it depends on (plans/krepi.md, TS-17).
"""
from __future__ import annotations

from pathlib import Path
import re

STAGE_FILE = re.compile(r"krepi-(\d+)\.(\d+)\.md")
IDENT = re.compile(r"krepi/(\d+)\.(\d+)/([FPV])(\d{2})(?:/T(\d{2}))?")
REFERENCE = re.compile(r"\bkrepi/\d+\.\d+/[FPV]\d{2}(?:/T\d{2})?\b")
RANGE = re.compile(r"\b(krepi/\d+\.\d+/[FPV]\d{2}(?:/T\d{2})?)–([FPVT]\d{2})\b")
QUEUE_HEADING = re.compile(r"(?m)^##\s+推进队列\s*$")
WORK = {"PLANNED", "IN PROGRESS", "BLOCKED", "COMPLETE"}
RESULT = {"NOT RUN", "PASS", "FAILED", "QUALIFIED"}
# Task ID, deliverable, dependencies, criteria, exclusions, budget (task-scoping "任务行").
TASK_COLUMNS = 6
MILESTONE_COLUMNS = 3
# Status notes link to history instead of narrating it (task-scoping TS-19).
STATUS_NOTE_LIMIT = 300


def rows(text: str):
    for number, line in enumerate(text.splitlines(), 1):
        if line.startswith("|") and line.endswith("|"):
            yield number, [cell.strip().strip("`") for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def stage_of(ident: str) -> tuple[int, int]:
    match = IDENT.fullmatch(ident)
    return int(match[1]), int(match[2])


def is_task(ident: str) -> bool:
    return IDENT.fullmatch(ident)[5] is not None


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


def validate_krepi_stages(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    definitions: dict[str, list[str]] = {}
    states: dict[str, str] = {}
    queues: dict[str, tuple[Path, list[tuple[int, str, str]]]] = {}
    stages: list[str] = []
    for plan in sorted((root / "plans").glob("krepi-*.md")):
        found = STAGE_FILE.fullmatch(plan.name)
        if not found:
            continue
        stage = (int(found[1]), int(found[2]))
        label = f"{found[1]}.{found[2]}"
        stages.append(label)
        for kind, path in (("plan", plan.resolve()), ("state", (root / "progress/projects" / plan.name).resolve())):
            relative = path.relative_to(root)
            if path not in docs:
                errors.append(f"missing krepi stage {kind}: {relative}")
                continue
            for number, cells in rows(docs[path]):
                if not cells or not cells[0].startswith("krepi/"):
                    continue
                ident = cells[0]
                match = IDENT.fullmatch(ident)
                if not match:
                    errors.append(f"{relative}:{number}: invalid krepi stage ID {ident}")
                    continue
                if (int(match[1]), int(match[2])) != stage:
                    errors.append(f"{relative}:{number}: {ident} does not belong to stage {label}")
                    continue
                task = match[5] is not None
                if kind == "plan":
                    if ident in definitions:
                        errors.append(f"{relative}:{number}: duplicate krepi stage definition {ident}")
                    if len(cells) != (TASK_COLUMNS if task else MILESTONE_COLUMNS):
                        errors.append(f"{relative}:{number}: invalid krepi stage definition row")
                        continue
                    deps = REFERENCE.findall(cells[2]) if task else []
                    definitions[ident] = deps
                    if match[3] in "FV" and any(IDENT.fullmatch(dep)[3] == "P" for dep in deps):
                        kind_name = "feature" if match[3] == "F" else "verification"
                        errors.append(f"{ident}: {kind_name} work depends on a performance task")
                else:
                    if ident in states:
                        errors.append(f"{relative}:{number}: duplicate krepi stage state {ident}")
                    if len(cells) != 4 or cells[1] not in WORK or cells[2] not in RESULT:
                        errors.append(f"{relative}:{number}: invalid krepi stage status row")
                        continue
                    states[ident] = cells[1]
                    if len(cells[3]) > STATUS_NOTE_LIMIT:
                        errors.append(f"{relative}:{number}: status note for {ident} has "
                                      f"{len(cells[3])} characters, limit {STATUS_NOTE_LIMIT}")
                    # A finished performance experiment may reject its candidate.
                    rejected = match[3] == "P" and task and cells[2] == "FAILED"
                    if cells[1] == "COMPLETE" and cells[2] not in {"PASS", "QUALIFIED"} and not rejected:
                        errors.append(f"{ident}: COMPLETE without a scoped passing result")
            if kind == "plan":
                entries = queue_entries(docs[path])
                if entries is None:
                    errors.append(f"{relative}: missing krepi stage progress queue")
                else:
                    queues[label] = (relative, entries)

    milestones = {ident for ident in definitions if not is_task(ident)}
    tasks = set(definitions) - milestones
    for ident in tasks:
        parent = ident.rsplit("/", 1)[0]
        if parent not in milestones:
            errors.append(f"{ident}: missing krepi stage parent milestone")
        else:
            definitions[parent].append(ident)
    for ident, deps in definitions.items():
        for dep in deps:
            if dep not in definitions:
                errors.append(f"{ident}: undefined krepi stage dependency {dep}")
            elif stage_of(dep) > stage_of(ident):
                errors.append(f"{ident}: depends on later stage {dep}")
    for ident in states.keys() - definitions.keys():
        errors.append(f"undefined krepi stage state ID {ident}")
    for ident in milestones - states.keys():
        errors.append(f"{ident}: krepi stage milestone missing from current status")
    for ident, state in states.items():
        if state == "COMPLETE":
            for dep in definitions.get(ident, []):
                if states.get(dep, "PLANNED") != "COMPLETE":
                    errors.append(f"{ident}: COMPLETE but krepi stage dependency {dep} is not COMPLETE")

    visited: set[str] = set()
    active: list[str] = []
    cyclic = False

    def visit(ident: str) -> None:
        nonlocal cyclic
        if ident in active:
            cyclic = True
            errors.append("krepi stage dependency cycle: " + " -> ".join(active[active.index(ident):] + [ident]))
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
        position: dict[str, int] = {}
        for expected, (number, place, ident) in enumerate(entries, 1):
            if int(place) != expected:
                errors.append(f"{relative}:{number}: queue position {place}, expected {expected}")
            if ident not in stage_tasks:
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

    # Dependency depth counts unfinished tasks only, including the task itself (guardrail 9).
    depth: dict[str, int] = {}

    def chain(ident: str) -> int:
        if ident not in depth:
            depth[ident] = 0
            below = max((chain(needed) for dep in definitions[ident] for needed in task_closure(dep)), default=0)
            depth[ident] = 0 if states.get(ident) == "COMPLETE" else below + 1
        return depth[ident]

    longest = 0 if cyclic else max((chain(ident) for ident in tasks), default=0)

    for path, body in docs.items():
        relative = path.relative_to(root)
        if "history" in relative.parts or "decisions" in relative.parts:
            continue
        for ident in set(REFERENCE.findall(body)):
            if ident not in definitions:
                errors.append(f"{relative}: undefined krepi stage reference {ident}")
        for start, end in RANGE.findall(body):
            prefix, first = start.rsplit("/", 1)
            if first[0] != end[0] or int(first[1:]) > int(end[1:]):
                errors.append(f"{relative}: invalid krepi stage ID range {start}–{end}")
                continue
            for number in range(int(first[1:]), int(end[1:]) + 1):
                ident = f"{prefix}/{first[0]}{number:02}"
                if ident not in definitions:
                    errors.append(f"{relative}: range contains undefined krepi stage ID {ident}")
    return errors, {"krepi_stages": len(stages), "krepi_stage_milestones": len(milestones),
                    "krepi_stage_tasks": len(tasks), "krepi_stage_depth": longest}

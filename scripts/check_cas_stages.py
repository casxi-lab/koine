"""Validate the archived stage-scoped CAS milestones (cas/<stage>/<stream><nn>, stage 0.5).

CAS stage work ended when the CAS was rebuilt in kalyx: the stage plans and status pages are frozen in
archive/plans/archive/cas-<stage>.md and archive/progress/archive/cas-<stage>.md and are still checked so that every
reference to a cas/<stage>/... ID stays defined. The close-out marks work that will not be done as
CANCELLED, so a frozen stage has no open work: every task has a status row, and every status row is
COMPLETE or CANCELLED. A CANCELLED task leaves its milestone, as a cancelled krepi task does, so a
COMPLETE milestone needs each of its tasks COMPLETE or CANCELLED; a CANCELLED task never satisfies an
explicit dependency, so a COMPLETE task still needs all of its dependencies COMPLETE.
"""
from __future__ import annotations

from pathlib import Path
import re

STAGE_FILE = re.compile(r"cas-(\d+)\.(\d+)\.md")
IDENT = re.compile(r"cas/(\d+)\.(\d+)/([FPV])(\d{2})(?:/T(\d{2}))?")
REFERENCE = re.compile(r"\bcas/\d+\.\d+/[FPV]\d{2}(?:/T\d{2})?\b")
RANGE = re.compile(r"\b(cas/\d+\.\d+/[FPV]\d{2}(?:/T\d{2})?)–([FPVT]\d{2})\b")
WORK = {"PLANNED", "IN PROGRESS", "BLOCKED", "COMPLETE", "CANCELLED"}
# Work states a frozen stage may keep.
CLOSED = {"COMPLETE", "CANCELLED"}
PLANS = Path("archive/plans/archive")
STATES = Path("archive/progress/archive")
RESULT = {"NOT RUN", "PASS", "FAILED", "QUALIFIED"}


def rows(text: str):
    for number, line in enumerate(text.splitlines(), 1):
        if line.startswith("|") and line.endswith("|"):
            yield number, [cell.strip().strip("`") for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def stage_of(ident: str) -> tuple[int, int]:
    match = IDENT.fullmatch(ident)
    return int(match[1]), int(match[2])


def validate_cas_stages(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    definitions: dict[str, list[str]] = {}
    states: dict[str, str] = {}
    stages = 0
    for plan in sorted((root / PLANS).glob("cas-*.md")):
        found = STAGE_FILE.fullmatch(plan.name)
        if not found:
            continue
        stages += 1
        stage = (int(found[1]), int(found[2]))
        label = f"{found[1]}.{found[2]}"
        for kind, path in (("plan", plan.resolve()), ("state", (root / STATES / plan.name).resolve())):
            relative = path.relative_to(root)
            if path not in docs:
                errors.append(f"missing CAS stage {kind}: {relative}")
                continue
            for number, cells in rows(docs[path]):
                if not cells or not cells[0].startswith("cas/"):
                    continue
                ident = cells[0]
                match = IDENT.fullmatch(ident)
                if not match:
                    errors.append(f"{relative}:{number}: invalid CAS stage ID {ident}")
                    continue
                if (int(match[1]), int(match[2])) != stage:
                    errors.append(f"{relative}:{number}: {ident} does not belong to stage {label}")
                    continue
                is_task = match[5] is not None
                if kind == "plan":
                    if ident in definitions:
                        errors.append(f"{relative}:{number}: duplicate CAS stage definition {ident}")
                    if len(cells) != (4 if is_task else 3):
                        errors.append(f"{relative}:{number}: invalid CAS stage definition row")
                        continue
                    deps = REFERENCE.findall(cells[2]) if is_task else []
                    definitions[ident] = deps
                    if match[3] in "FV" and any(IDENT.fullmatch(dep)[3] == "P" for dep in deps):
                        kind_name = "feature" if match[3] == "F" else "verification"
                        errors.append(f"{ident}: {kind_name} work depends on a performance task")
                else:
                    if ident in states:
                        errors.append(f"{relative}:{number}: duplicate CAS stage state {ident}")
                    if len(cells) != 4 or cells[1] not in WORK or cells[2] not in RESULT:
                        errors.append(f"{relative}:{number}: invalid CAS stage status row")
                        continue
                    states[ident] = cells[1]
                    # A finished performance experiment may reject its candidate.
                    rejected = match[3] == "P" and is_task and cells[2] == "FAILED"
                    if cells[1] == "COMPLETE" and cells[2] not in {"PASS", "QUALIFIED"} and not rejected:
                        errors.append(f"{ident}: COMPLETE without a scoped passing result")

    if not stages:
        errors.append(f"missing archived CAS stage plans: {PLANS}/cas-<stage>.md")
    milestones = {ident for ident in definitions if IDENT.fullmatch(ident)[5] is None}
    tasks = set(definitions) - milestones
    for ident in tasks:
        parent = ident.rsplit("/", 1)[0]
        if parent not in milestones:
            errors.append(f"{ident}: missing CAS stage parent milestone")
        else:
            definitions[parent].append(ident)
    for ident, deps in definitions.items():
        for dep in deps:
            if dep not in definitions:
                errors.append(f"{ident}: undefined CAS stage dependency {dep}")
            elif stage_of(dep) > stage_of(ident):
                errors.append(f"{ident}: depends on later stage {dep}")
    for ident in states.keys() - definitions.keys():
        errors.append(f"undefined CAS stage state ID {ident}")
    for ident in milestones - states.keys():
        errors.append(f"{ident}: CAS stage milestone missing from current status")
    for ident, state in states.items():
        if state == "COMPLETE":
            # A milestone's only dependencies are its tasks.
            closed = CLOSED if ident in milestones else {"COMPLETE"}
            for dep in definitions.get(ident, []):
                if states.get(dep, "PLANNED") not in closed:
                    errors.append(f"{ident}: COMPLETE but CAS stage dependency {dep} is not COMPLETE")
    # A frozen stage keeps no open work (ADR close-out: unfinished work is CANCELLED).
    for ident in sorted(tasks - states.keys()):
        errors.append(f"{ident}: archived CAS stage task has no status row")
    for ident in sorted(ident for ident, state in states.items() if state not in CLOSED):
        errors.append(f"{ident}: archived CAS stage keeps {states[ident]} work; close it as COMPLETE or CANCELLED")

    visited: set[str] = set()
    active: list[str] = []

    def visit(ident: str) -> None:
        if ident in active:
            errors.append("CAS stage dependency cycle: " + " -> ".join(active[active.index(ident):] + [ident]))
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

    for path, body in docs.items():
        relative = path.relative_to(root)
        if "history" in relative.parts or "decisions" in relative.parts:
            continue
        for ident in set(REFERENCE.findall(body)):
            if ident not in definitions:
                errors.append(f"{relative}: undefined CAS stage reference {ident}")
        for start, end in RANGE.findall(body):
            prefix, first = start.rsplit("/", 1)
            if first[0] != end[0] or int(first[1:]) > int(end[1:]):
                errors.append(f"{relative}: invalid CAS stage ID range {start}–{end}")
                continue
            for number in range(int(first[1:]), int(end[1:]) + 1):
                ident = f"{prefix}/{first[0]}{number:02}"
                if ident not in definitions:
                    errors.append(f"{relative}: range contains undefined CAS stage ID {ident}")
    return errors, {"cas_stage_milestones": len(milestones), "cas_stage_tasks": len(tasks)}

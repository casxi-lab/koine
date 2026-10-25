"""Validate stage-scoped CAS milestones (cas/<stage>/<stream><nn>) used from 0.5 onward."""
from __future__ import annotations

from pathlib import Path
import re

STAGE_FILE = re.compile(r"cas-(\d+)\.(\d+)\.md")
IDENT = re.compile(r"cas/(\d+)\.(\d+)/([FPV])(\d{2})(?:/T(\d{2}))?")
REFERENCE = re.compile(r"\bcas/\d+\.\d+/[FPV]\d{2}(?:/T\d{2})?\b")
RANGE = re.compile(r"\b(cas/\d+\.\d+/[FPV]\d{2}(?:/T\d{2})?)–([FPVT]\d{2})\b")
WORK = {"PLANNED", "IN PROGRESS", "BLOCKED", "COMPLETE"}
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
    for plan in sorted((root / "plans").glob("cas-*.md")):
        found = STAGE_FILE.fullmatch(plan.name)
        if not found:
            continue
        stage = (int(found[1]), int(found[2]))
        label = f"{found[1]}.{found[2]}"
        for kind, path in (("plan", plan.resolve()), ("state", (root / "progress/projects" / plan.name).resolve())):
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
            for dep in definitions.get(ident, []):
                if states.get(dep, "PLANNED") != "COMPLETE":
                    errors.append(f"{ident}: COMPLETE but CAS stage dependency {dep} is not COMPLETE")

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

"""Validate the archived CAS feature/performance plans (0.1-0.4), version table and historical aliases."""
from __future__ import annotations

from collections import Counter
from pathlib import Path
import re

MILESTONE = re.compile(r"cas/[FP]\d{2}")
TASK = re.compile(r"cas/[FP]\d{2}/T\d{2}")
# Unexecuted pre-stage IDs that were renumbered into stage plans.
MIGRATED = re.compile(r"cas/[FV]\d{2}")
STAGE_TARGET = re.compile(r"cas/\d+\.\d+/[FV]\d{2}")
REFERENCE = re.compile(r"\bcas/[A-Z]\d+(?:/[A-Za-z0-9_-]+)*\b")
LEGACY = re.compile(r"cas/M\d{2}(?:/T\d{2})?")
WORK = {"PLANNED", "IN PROGRESS", "BLOCKED", "COMPLETE"}
RESULT = {"NOT RUN", "PASS", "FAILED", "QUALIFIED"}


def rows(text: str):
    for number, line in enumerate(text.splitlines(), 1):
        if line.startswith("|") and line.endswith("|"):
            yield number, [cell.strip().strip("`") for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def validate_cas_tracks(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    definitions: dict[str, list[str]] = {}
    states: dict[str, str] = {}
    for stream, stem in (("F", "cas-features"), ("P", "cas-performance")):
        for kind, relative in (("plan", f"archive/plans/archive/{stem}.md"), ("state", f"archive/progress/archive/{stem}.md")):
            path = (root / relative).resolve()
            if path not in docs:
                errors.append(f"missing CAS {kind}: {relative}")
                continue
            for number, cells in rows(docs[path]):
                if not cells or not cells[0].startswith("cas/"):
                    continue
                ident = cells[0]
                is_task = TASK.fullmatch(ident) is not None
                if not (is_task or MILESTONE.fullmatch(ident)):
                    errors.append(f"{relative}:{number}: invalid CAS ID {ident}")
                    continue
                if not ident.startswith(f"cas/{stream}"):
                    errors.append(f"{relative}:{number}: wrong CAS stream {ident}")
                if kind == "plan":
                    if ident in definitions:
                        errors.append(f"{relative}:{number}: duplicate CAS definition {ident}")
                    expected = 4 if is_task else 3
                    if len(cells) != expected:
                        errors.append(f"{relative}:{number}: invalid CAS definition row")
                        continue
                    deps = REFERENCE.findall(cells[2]) if is_task else []
                    definitions[ident] = deps
                    if stream == "F" and any(dep.startswith("cas/P") for dep in deps):
                        errors.append(f"{ident}: feature delivery depends on a performance task")
                else:
                    if ident in states:
                        errors.append(f"{relative}:{number}: duplicate CAS state {ident}")
                    if len(cells) != 4 or cells[1] not in WORK or cells[2] not in RESULT:
                        errors.append(f"{relative}:{number}: invalid CAS status row")
                        continue
                    states[ident] = cells[1]
                    # A completed finite performance experiment may reject its candidate.
                    rejected_experiment = stream == "P" and is_task and cells[2] == "FAILED"
                    if cells[1] == "COMPLETE" and cells[2] not in {"PASS", "QUALIFIED"} and not rejected_experiment:
                        errors.append(f"{ident}: COMPLETE without a scoped passing result")

    milestones = {ident for ident in definitions if MILESTONE.fullmatch(ident)}
    tasks = set(definitions) - milestones
    for ident in tasks:
        parent = ident.rsplit("/", 1)[0]
        if parent not in milestones:
            errors.append(f"{ident}: missing CAS parent milestone")
        else:
            definitions[parent].append(ident)
    for ident, deps in definitions.items():
        for dep in deps:
            if dep not in definitions:
                errors.append(f"{ident}: undefined CAS dependency {dep}")
    for ident in states.keys() - definitions.keys():
        errors.append(f"undefined CAS state ID {ident}")
    for ident in milestones - states.keys():
        errors.append(f"{ident}: CAS milestone missing from current status")
    for ident, state in states.items():
        if state == "COMPLETE":
            for dep in definitions.get(ident, []):
                if states.get(dep, "PLANNED") != "COMPLETE":
                    errors.append(f"{ident}: COMPLETE but CAS dependency {dep} is not COMPLETE")

    visited: set[str] = set()
    active: list[str] = []
    def visit(ident: str) -> None:
        if ident in active:
            errors.append("CAS dependency cycle: " + " -> ".join(active[active.index(ident):] + [ident]))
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

    aliases: dict[str, list[str]] = {}
    migration = docs.get((root / "archive/plans/cas-id-migration.md").resolve(), "")
    if not migration:
        errors.append("missing CAS migration table")
    migrated: set[str] = set()
    for number, cells in rows(migration):
        if cells and MIGRATED.fullmatch(cells[0]) and len(cells) == 3:
            if cells[0] in definitions or cells[0] in migrated:
                errors.append(f"CAS migration:{number}: renumbered ID {cells[0]} is still defined or duplicated")
            if not STAGE_TARGET.fullmatch(cells[1]):
                errors.append(f"CAS migration:{number}: invalid stage target for {cells[0]}")
            migrated.add(cells[0])
            continue
        if not cells or not LEGACY.fullmatch(cells[0]):
            continue
        ident = cells[0]
        if ident in aliases:
            errors.append(f"CAS migration:{number}: duplicate historical alias {ident}")
        targets = REFERENCE.findall(cells[1]) if len(cells) == 3 else []
        if not targets or any(target not in definitions for target in targets):
            errors.append(f"CAS migration:{number}: undefined or empty alias target for {ident}")
        aliases[ident] = targets
    frozen = {f"cas/M{i:02}" for i in range(31)}
    if set(aliases) != frozen:
        errors.append("CAS migration must preserve all M00-M30 aliases")

    def known(ident: str) -> bool:
        if ident in definitions or ident in aliases or ident in migrated:
            return True
        if "/T" in ident and ident.rsplit("/", 1)[0] in migrated:
            return True
        if LEGACY.fullmatch(ident) and "/T" in ident:
            parent, task = ident.rsplit("/", 1)
            targets = aliases.get(parent, [])
            return len(targets) == 1 and f"{targets[0]}/{task}" in tasks
        return False

    for path, body in docs.items():
        relative = path.relative_to(root)
        if "history" in relative.parts or "decisions" in relative.parts:
            continue
        for ident in set(REFERENCE.findall(body)):
            if not known(ident):
                errors.append(f"{relative}: undefined CAS reference {ident}")
        for start, end in re.findall(r"\b(cas/[FPM]\d{2}(?:/T\d{2})?)–([FPMT]\d{2})\b", body):
            prefix, first = start.rsplit("/", 1)
            if first[0] != end[0] or int(first[1:]) > int(end[1:]):
                errors.append(f"{relative}: invalid CAS ID range {start}–{end}")
                continue
            for number in range(int(first[1:]), int(end[1:]) + 1):
                ident = f"{prefix}/{first[0]}{number:02}"
                if not known(ident):
                    errors.append(f"{relative}: range contains undefined CAS ID {ident}")

    versions = docs.get((root / "archive/plans/archive/cas-versions.md").resolve(), "")
    if not versions:
        errors.append("missing archived CAS version table: archive/plans/archive/cas-versions.md")
    ownership: Counter[str] = Counter()
    version_numbers = []
    for _, cells in rows(versions):
        if cells and (match := re.fullmatch(r"0\.(\d+)\.x", cells[0])):
            version_numbers.append(int(match[1]))
            if len(cells) != 4:
                errors.append("invalid CAS version capability row")
                continue
            ownership.update(REFERENCE.findall(cells[2]))
    expected_features = {ident for ident in milestones if ident.startswith("cas/F")}
    if set(ownership) != expected_features or any(count != 1 for count in ownership.values()):
        errors.append("CAS versions must assign every feature milestone exactly once")
    if not version_numbers or version_numbers != sorted(set(version_numbers)):
        errors.append("CAS minor versions must be unique and numerically increasing")
    return errors, {"cas_milestones": len(milestones), "cas_tasks": len(tasks), "cas_aliases": len(aliases)}

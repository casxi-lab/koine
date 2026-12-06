#!/usr/bin/env python3
"""Validate local Markdown navigation, Casxi planning references, document categories and the "path:line" citations
(check_citations.py).

The front matter of documents is checked by the extractor of atlas/ (atlas/extractor/sources/front-matter.ts,
the extractor job of CI; koine/0.3/A01/T00 batch 3). This script only blanks the block, so that line numbers
stay those of the file. The shape of the TS reading table and the stage plans' reading, dependency graph and guardrail
9 are checked by the extractor too (atlas/extractor/sources/readings.ts and stages.ts; koine/0.3/A01/T01 batch 1), and
so are the findings registers, the status rows and "下一步" of the stage status pages, with the stage counts this
script printed (stage-pages.ts, batch 2); check_krepi_stages.py keeps the retired krepi ID ledger and the progress
overview until batch 3 of that task deletes it.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

from check_cas_records import validate_cas_records
from check_citations import validate_citations
from check_cas_stages import validate_cas_stages
from check_cas_tracks import validate_cas_tracks
from check_documents import RULES_PAGE, outside_repository, validate_documents
from heading_anchors import heading_anchors
from check_krepi_stages import (validate_kalyx_stages, validate_koine_stages, validate_kosmo_stages,
                                 validate_krepi_stages, validate_kyto_stages, validate_overview)
from check_math import check_math


IGNORED = {".git", ".venv", "artifacts", "work", "__pycache__", "node_modules"}
# The line that opens and closes the YAML front matter (docs/governance/metadata.md#块的写法).
DELIMITER = "---"
# Top-level directories that are not documents: atlas/ holds the tracker's code and test fixtures (copies of
# documents), checked by its own tests and English implementation rules (ADR-0054 decision 10).
NOT_DOCUMENTS = {"atlas"}
MILESTONE = re.compile(r"system/[MV]\d{2}")
TASK = re.compile(r"system/[MV]\d{2}/T\d{2}")
REFERENCE = re.compile(r"\bsystem/[MV]\d{2}(?:/T\d{2})?\b")
WORK = {"PLANNED", "IN PROGRESS", "BLOCKED", "COMPLETE"}
RESULT = {"NOT RUN", "PASS", "FAILED", "QUALIFIED"}
# Status notes link to history instead of narrating it (task-scoping TS-19).
STATUS_NOTE_LIMIT = 300


def documents(root: Path) -> list[Path]:
    """The Markdown documents of the repository: not in ignored directories, not under NOT_DOCUMENTS."""
    return sorted(path for path in root.rglob("*.md")
                  if not IGNORED.intersection(parts := path.relative_to(root).parts) and parts[0] not in NOT_DOCUMENTS)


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


def prose(text: str, path: Path, errors: list[str]) -> str:
    """Remove the front matter and fenced examples before parsing links, headings, or identifiers.

    Front matter lines become empty lines, so that line numbers stay those of the file; the block itself
    is checked by the extractor (atlas/extractor/sources/front-matter.ts)."""
    result = []
    fence = None
    _, block = split_front_matter(text)
    for number, line in enumerate(text.splitlines(), 1):
        match = re.match(r"^\s{0,3}(`{3,}|~{3,})(.*)$", line)
        if number <= block:
            result.append("")
        elif match:
            token = match[1]
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence) and not match[2].strip():
                fence = None
            result.append("")
        else:
            result.append(line if fence is None else "")
        if line.rstrip() != line:
            errors.append(f"{path}:{number}: trailing whitespace")
    if fence:
        errors.append(f"{path}: unclosed code fence")
    return "\n".join(result)


def anchors(text: str) -> set[str]:
    """The anchors of a prose body: <a id|name> anchors and GitHub's heading anchors (heading_anchors.py)."""
    return set(re.findall(r'<a\s+[^>]*(?:id|name)=[\"\']([^\"\']+)', text)) | set(heading_anchors(text).values())


def table_rows(text: str):
    for number, line in enumerate(text.splitlines(), 1):
        if line.startswith("|") and line.endswith("|"):
            yield number, [cell.strip().strip("`") for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


# This exact redirect preserves a historical URL after two branches used ADR-0008.
DECISION_ALIAS_NAME = "0008-native-runtime-providers.md"
DECISION_ALIAS_BODY = '# 原生运行时提供者决策的历史入口\n\n此路径保留旧记录中的链接；正式编号为 [ADR-0009](0009-native-runtime-providers.md)。ADR-0008 用于 [内核形式化](0008-kernel-formal-verification.md)。'


def validate_decisions(root: Path, docs: dict[Path, str]) -> list[str]:
    errors = []
    directory = root / "docs/decisions"
    decisions = sorted(directory.glob("*.md"))
    alias = directory / DECISION_ALIAS_NAME
    if alias in decisions:
        target = directory / "0009-native-runtime-providers.md"
        formal = directory / "0008-kernel-formal-verification.md"
        # prose() turned any front matter into empty lines: the two canonical ADRs may carry front matter
        # (ADR-0042), the alias may not.
        if (docs.get(alias.resolve()) != DECISION_ALIAS_BODY
                or not docs.get(target.resolve(), "").lstrip("\n").startswith("# ADR-0009：")
                or not docs.get(formal.resolve(), "").lstrip("\n").startswith("# ADR-0008：")):
            errors.append("historical decision alias must retain its exact redirects and canonical identities")
        decisions.remove(alias)
    if len(decisions) < 7 or [p.name[:4] for p in decisions] != [f"{n:04}" for n in range(1, len(decisions) + 1)]:
        errors.append("decision identities must be unique/contiguous and retain ADR-0001 through ADR-0007")
    return errors


def validate(root: Path, warnings: list[str] | None = None) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    files = documents(root)
    texts = {path.resolve(): path.read_text() for path in files}
    docs = {path.resolve(): prose(texts[path.resolve()], path.relative_to(root), errors) for path in files}
    for path in files:
        errors.extend(f"{path.relative_to(root)}:{number}: {message}"
                      for number, message in check_math(blank_front_matter(texts[path.resolve()])))
    anchor_index = {path: anchors(body) for path, body in docs.items()}
    graph: dict[Path, set[Path]] = {path: set() for path in docs}
    link_count = anchor_count = 0
    for path, body in docs.items():
        label = path.relative_to(root)
        if len(re.findall(r"(?m)^# ", body)) != 1:
            errors.append(f"{label}: expected exactly one document title")
        definitions = dict(re.findall(r"(?m)^\[([^\]]+)\]:\s*<?([^\s>]+)>?", body))
        targets = re.findall(r"\]\(<?([^\s)>]+)>?(?:\s+\"[^\"]*\")?\)", body)
        targets += list(definitions.values())
        for ref in re.findall(r"\]\[([^\]]+)\]", body):
            if ref not in definitions:
                errors.append(f"{label}: undefined reference label [{ref}]")
        for target in targets:
            parsed = urlsplit(target)
            if parsed.scheme or parsed.netloc:
                continue
            link_count += 1
            # A link outside the repository resolves against the local file system: it can pass here and
            # fail in CI (DD-04); such paths are written as inline code (docs/governance/documents.md).
            if parsed.path and outside_repository(root, path, unquote(parsed.path)):
                errors.append(f"{label}: link target {target} is an absolute path or leaves the repository; "
                              f"write it as inline code ({RULES_PAGE}#链接的目标)")
                continue
            resolved = (path.parent / unquote(parsed.path)).resolve() if parsed.path else path
            if not resolved.exists():
                errors.append(f"{label}: missing link target {target}")
                continue
            if resolved in docs:
                graph[path].add(resolved)
            if parsed.fragment and resolved.suffix == ".md":
                anchor_count += 1
                if resolved not in anchor_index:
                    anchor_index[resolved] = anchors(prose(resolved.read_text(), resolved, errors))
                if unquote(parsed.fragment) not in anchor_index[resolved]:
                    errors.append(f"{label}: missing anchor {target}")
        width = None
        for number, line in enumerate(body.splitlines(), 1):
            if line.startswith("|") and line.endswith("|"):
                actual = len(re.split(r"(?<!\\)\|", line)[1:-1])
                if width is not None and actual != width:
                    errors.append(f"{label}:{number}: table has {actual} cells, expected {width}")
                width = actual
            else:
                width = None

    seen = set()
    pending = [(root / "README.md").resolve()]
    while pending:
        node = pending.pop()
        if node in seen:
            continue
        seen.add(node)
        pending.extend(graph.get(node, set()) - seen)
    for path in docs.keys() - seen:
        errors.append(f"{path.relative_to(root)}: not reachable through links from README.md")
    # Categories, the frozen list and the reachability of the other files (docs/governance/documents.md).
    document_errors, document_warnings, document_counts = validate_documents(root, docs, seen)
    errors.extend(document_errors)
    if warnings is not None:
        warnings.extend(document_warnings)

    plan_path = (root / "archive/plans/archive/system.md").resolve()
    state_path = (root / "archive/progress/archive/system.md").resolve()
    if plan_path not in docs or state_path not in docs:
        errors.append("missing archived System plan or state file")
        return errors, {"markdown": len(docs), "links": link_count, "anchors": anchor_count}

    definitions: dict[str, list[str]] = {}
    for number, cells in table_rows(docs[plan_path]):
        if cells and (MILESTONE.fullmatch(cells[0]) or TASK.fullmatch(cells[0])):
            ident = cells[0]
            if ident in definitions:
                errors.append(f"archive/plans/archive/system.md:{number}: duplicate definition {ident}")
            definitions[ident] = REFERENCE.findall(cells[2]) if TASK.fullmatch(ident) else []
    milestone_ids = {ident for ident in definitions if MILESTONE.fullmatch(ident)}
    task_ids = set(definitions) - milestone_ids
    for ident in task_ids:
        parent = ident.rsplit("/", 1)[0]
        if parent not in milestone_ids:
            errors.append(f"{ident}: missing parent milestone")
        else:
            # Closing a milestone requires every task it owns.
            definitions[parent].append(ident)
    for ident, deps in definitions.items():
        for dep in deps:
            if dep not in definitions:
                errors.append(f"{ident}: undefined dependency {dep}")

    visited: set[str] = set()
    active: list[str] = []

    def visit(ident: str) -> None:
        if ident in active:
            errors.append("dependency cycle: " + " -> ".join(active[active.index(ident):] + [ident]))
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

    states: dict[str, str] = {}
    for number, cells in table_rows(docs[state_path]):
        if cells and REFERENCE.fullmatch(cells[0]):
            ident = cells[0]
            if ident in states:
                errors.append(f"archive/progress/archive/system.md:{number}: duplicate state {ident}")
            if ident not in definitions:
                errors.append(f"archive/progress/archive/system.md:{number}: undefined state ID {ident}")
            if len(cells) != 4 or cells[1] not in WORK or cells[2] not in RESULT:
                errors.append(f"archive/progress/archive/system.md:{number}: invalid status row")
                continue
            states[ident] = cells[1]
            if len(cells[3]) > STATUS_NOTE_LIMIT:
                errors.append(f"archive/progress/archive/system.md:{number}: status note for {ident} has "
                              f"{len(cells[3])} characters, limit {STATUS_NOTE_LIMIT}")
            if cells[1] == "COMPLETE" and cells[2] not in {"PASS", "QUALIFIED"}:
                errors.append(f"{ident}: COMPLETE without a passing scoped result")
    for ident in milestone_ids - states.keys():
        errors.append(f"{ident}: milestone missing from current status")
    for ident, state in states.items():
        if state == "COMPLETE":
            for dep in definitions.get(ident, []):
                if states.get(dep, "PLANNED") != "COMPLETE":
                    errors.append(f"{ident}: COMPLETE but dependency {dep} is not COMPLETE")

    for path, body in docs.items():
        relative = path.relative_to(root)
        if "history" in relative.parts or "decisions" in relative.parts or path.name == "id-migration.md":
            continue
        for ident in set(re.findall(r"\bsystem/[MV]\d{2}(?:/[A-Za-z0-9-]+)*", body)):
            if ident not in definitions:
                errors.append(f"{relative}: undefined plan reference {ident}")
        for start, end in re.findall(r"\b(system/[MV]\d{2}(?:/T\d{2})?)–([MVT]\d{2})\b", body):
            prefix, first = start.rsplit("/", 1)
            if first[0] != end[0] or int(first[1:]) > int(end[1:]):
                errors.append(f"{relative}: invalid ID range {start}–{end}")
                continue
            for number in range(int(first[1:]), int(end[1:]) + 1):
                ident = f"{prefix}/{first[0]}{number:02}"
                if ident not in definitions:
                    errors.append(f"{relative}: range contains undefined ID {ident}")
        if relative.parts[:2] in {("docs", "architecture"), ("docs", "governance")}:
            for legacy in set(re.findall(r"\b(?:M05-[0A-H]\d?|M06-[A-F]|SL-\d{2}|RT-\d{2})\b", body)):
                errors.append(f"{relative}: legacy work-package reference {legacy}")

    capability_text = docs.get((root / "docs/product/capabilities.md").resolve(), "")
    capability_ids = [match[1] for _, cells in table_rows(capability_text)
                      if len(cells) == 3 and (match := re.match(r"(CAP-\d{2})\s", cells[0]))]
    capability_ids += re.findall(r"(?m)^- \*\*(CAP-\d{2})\s", capability_text)
    expected = {f"CAP-{number:02}" for number in range(1, len(capability_ids) + 1)}
    if len(capability_ids) < 23 or set(capability_ids) != expected:
        errors.append("capability definitions must be unique/contiguous and retain CAP-01 through CAP-23")
    interface_text = docs.get((root / "docs/architecture/interfaces.md").resolve(), "")
    interface_ids = re.findall(r"(?m)^\| (IF-\d{2})\s", interface_text)
    if len(interface_ids) < 22 or set(interface_ids) != {f"IF-{number:02}" for number in range(1, len(interface_ids) + 1)}:
        errors.append("interface definitions must be unique/contiguous and retain IF-01 through IF-22")
    errors.extend(validate_decisions(root, docs))

    cas_errors, cas_counts = validate_cas_tracks(root, docs)
    errors.extend(cas_errors)
    stage_errors, stage_counts = validate_cas_stages(root, docs)
    errors.extend(stage_errors)
    krepi_errors, krepi_counts = validate_krepi_stages(root, docs)
    errors.extend(krepi_errors)
    kalyx_errors, kalyx_counts = validate_kalyx_stages(root, docs)
    errors.extend(kalyx_errors)
    kosmo_errors, kosmo_counts = validate_kosmo_stages(root, docs)
    errors.extend(kosmo_errors)
    kyto_errors, kyto_counts = validate_kyto_stages(root, docs)
    errors.extend(kyto_errors)
    koine_errors, koine_counts = validate_koine_stages(root, docs)
    errors.extend(koine_errors)
    # The work states of the progress overview's project table (docs/governance/tracking.md).
    overview_errors, overview_counts = validate_overview(root, docs)
    errors.extend(overview_errors)
    record_errors, record_counts = validate_cas_records(root, docs)
    errors.extend(record_errors)
    # Unpinned "path:line" citations of this repository's files outside the known list (ADR-0070).
    citation_errors, citation_counts = validate_citations(root, docs)
    errors.extend(citation_errors)
    return errors, {"markdown": len(docs), "links": link_count, "anchors": anchor_count,
                    "milestones": len(milestone_ids), "tasks": len(task_ids),
                    "capabilities": len(capability_ids), "interfaces": len(interface_ids),
                    **cas_counts, **stage_counts, **krepi_counts, **kalyx_counts, **kosmo_counts,
                    **kyto_counts, **koine_counts, **overview_counts, **record_counts,
                    **document_counts, **citation_counts}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    warnings: list[str] = []
    errors, counts = validate(args.root.resolve(), warnings)
    for warning in warnings:
        print(f"WARNING: {warning}", file=sys.stderr)
    for error in errors:
        print(f"ERROR: {error}", file=sys.stderr)
    print(("FAIL" if errors else "PASS") + ": " + ", ".join(f"{key}={value}" for key, value in counts.items()))
    return bool(errors)


if __name__ == "__main__":
    sys.exit(main())

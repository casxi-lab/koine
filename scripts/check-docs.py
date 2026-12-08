#!/usr/bin/env python3
"""Run the checks of the frozen CAS material on the Markdown documents (check_cas_tracks.py, check_cas_stages.py and
check_cas_records.py) and print their counts.

Every other check of the documents is the extractor's in atlas/ (the extractor job of CI): the front matter
(atlas/extractor/sources/front-matter.ts; koine/0.3/A01/T00 batch 3), the TS reading table and the stage plans, status
pages, findings registers, retired ID ledger and progress overview (readings.ts, stages.ts, stage-pages.ts and
id-ledger.ts; koine/0.3/A01/T01), the links, anchors and math (links.ts and math.ts; koine/0.3/A01/T02 batch 1), the
document categories, the frozen list, the archive directory and entry reachability (documents.ts; batch 2), and the page
shape, the "path:line" citations, the System IDs and the ADR, capability and interface numbering (pages.ts,
citations.ts, system.ts, adrs.ts and plans-catalog.ts; batch 3, which deleted check_citations.py and its tests). What is
left here is the entry: the documents, their prose (front matter and fenced code blank, line numbers kept) and the
counts; the extractor prints the counts this script printed for the checks it took.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import re
import sys

from check_cas_records import validate_cas_records
from check_cas_stages import validate_cas_stages
from check_cas_tracks import validate_cas_tracks


IGNORED = {".git", ".venv", "artifacts", "work", "__pycache__", "node_modules"}
# The line that opens and closes the YAML front matter (docs/governance/metadata.md#块的写法).
DELIMITER = "---"
# Top-level directories that are not documents: atlas/ holds the tracker's code and test fixtures (copies of
# documents), checked by its own tests and English implementation rules (ADR-0054 decision 10).
NOT_DOCUMENTS = {"atlas"}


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


def prose(text: str, path: Path | None = None, errors: list[str] | None = None) -> str:
    """Blank the front matter and fenced examples, so that the checks read the prose with the file's line numbers.

    The judgments of the lines (trailing whitespace, an unclosed fence) are the extractor's (atlas/extractor/sources/
    pages.ts, koine/0.3/A01/T02 batch 3); `path` and `errors` are kept for the callers that pass them and are not used."""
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
    return "\n".join(result)


def validate(root: Path) -> tuple[list[str], dict[str, int]]:
    files = documents(root)
    docs = {path.resolve(): prose(path.read_text(), path.relative_to(root)) for path in files}
    errors: list[str] = []
    cas_errors, cas_counts = validate_cas_tracks(root, docs)
    errors.extend(cas_errors)
    stage_errors, stage_counts = validate_cas_stages(root, docs)
    errors.extend(stage_errors)
    record_errors, record_counts = validate_cas_records(root, docs)
    errors.extend(record_errors)
    return errors, {"markdown": len(docs), **cas_counts, **stage_counts, **record_counts}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    errors, counts = validate(args.root.resolve())
    for error in errors:
        print(f"ERROR: {error}", file=sys.stderr)
    print(("FAIL" if errors else "PASS") + ": " + ", ".join(f"{key}={value}" for key, value in counts.items()))
    return bool(errors)


if __name__ == "__main__":
    sys.exit(main())

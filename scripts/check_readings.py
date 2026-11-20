"""Check the shape of the TS reading table of docs/governance/task-scoping.md (ADR-0059).

The table in the section "读法表" is the one place of the projects' current readings of TS-01–TS-19. This
module checks its shape only, not what the cells say:

- the page has exactly one "## 读法表" section, and the section exactly one table;
- the header is exactly HEADER: the rule column and the five projects, in this order;
- the rows are exactly the labels of ROWS, in this order: no row is missing, repeated or unknown;
- the delimiter row has as many cells as the header (GitHub does not render the table otherwise);
- every row has as many cells as the header, and no cell is empty.

Changing the rows or the columns of the table changes ROWS or HEADER and the tests in the same PR (the
rules page says so in the section). When the rules page does not exist, as in the test fixtures of the
other checks, nothing is checked; in the repository the links to the page fail first.
"""
from __future__ import annotations

from pathlib import Path
import re

RULES_PAGE = "docs/governance/task-scoping.md"
SECTION = "读法表"
HEADER = ["规则", "krepi", "kalyx", "kosmo", "kyto", "koine"]
ROWS = [
    "TS-01", "TS-02", "TS-03", "TS-03 末句", "TS-04", "TS-05", "TS-06",
    "TS-07", "TS-07 第 5 项", "TS-07 第 7 项", "TS-07 第 8 项", "TS-08",
    "TS-09", "TS-10", "TS-11", "TS-12", "TS-13", "TS-14", "TS-15", "TS-16",
    "TS-17", "TS-18", "TS-19",
]

HEADING = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")
SEPARATOR = re.compile(r"^\|(?:\s*:?-{3,}:?\s*\|)+$")


def cells(line: str) -> list[str]:
    """The cells of a table line, split at unescaped pipes and stripped."""
    return [cell.strip() for cell in re.split(r"(?<!\\)\|", line)[1:-1]]


def section_lines(lines: list[str], errors: list[str]) -> list[tuple[int, str]] | None:
    """The numbered lines of the reading table's section, or None when the page has none."""
    starts = [n for n, line in enumerate(lines) if (m := HEADING.match(line)) and len(m[1]) == 2 and m[2] == SECTION]
    if not starts:
        errors.append(f"{RULES_PAGE}: missing section ## {SECTION}")
        return None
    if len(starts) > 1:
        errors.append(f"{RULES_PAGE}:{starts[1] + 1}: more than one section ## {SECTION}")
    body = []
    for n in range(starts[0] + 1, len(lines)):
        if (m := HEADING.match(lines[n])) and len(m[1]) <= 2:
            break
        body.append((n + 1, lines[n]))
    return body


def tables(body: list[tuple[int, str]]) -> list[list[tuple[int, str]]]:
    """The runs of consecutive table lines in a section."""
    runs: list[list[tuple[int, str]]] = []
    previous = None
    for number, line in body:
        if line.startswith("|"):
            if previous is None or number != previous + 1:
                runs.append([])
            runs[-1].append((number, line))
            previous = number
        else:
            previous = None
    return runs


def check_reading_table(text: str) -> list[str]:
    """Errors in the shape of the reading table of the rules page `text`."""
    errors: list[str] = []
    body = section_lines(text.splitlines(), errors)
    if body is None:
        return errors
    runs = tables(body)
    if not runs:
        errors.append(f"{RULES_PAGE}: section ## {SECTION} has no table")
        return errors
    if len(runs) > 1:
        errors.append(f"{RULES_PAGE}:{runs[1][0][0]}: section ## {SECTION} has more than one table")
    table = runs[0]
    number, line = table[0]
    if cells(line) != HEADER:
        errors.append(f"{RULES_PAGE}:{number}: reading table header must be {' | '.join(HEADER)}")
    if len(table) < 2 or not SEPARATOR.match(table[1][1]):
        errors.append(f"{RULES_PAGE}:{number}: reading table has no separator row")
        return errors
    separator = cells(table[1][1])
    if len(separator) != len(HEADER):
        errors.append(f"{RULES_PAGE}:{table[1][0]}: separator row has {len(separator)} cells, expected {len(HEADER)}")
    labels = []
    for number, line in table[2:]:
        row = cells(line)
        label = row[0] if row else ""
        if len(row) != len(HEADER):
            errors.append(f"{RULES_PAGE}:{number}: row {label} has {len(row)} cells, expected {len(HEADER)}")
        for column, cell in zip(HEADER[1:], row[1:]):
            if not cell:
                errors.append(f"{RULES_PAGE}:{number}: row {label} has an empty cell in column {column}")
        if label not in ROWS:
            errors.append(f"{RULES_PAGE}:{number}: unknown row label {label}")
        elif label in labels:
            errors.append(f"{RULES_PAGE}:{number}: duplicate row {label}")
        labels.append(label)
    for label in ROWS:
        if label not in labels:
            errors.append(f"{RULES_PAGE}: reading table is missing row {label}")
    known = [label for label in dict.fromkeys(labels) if label in ROWS]
    if known != [label for label in ROWS if label in known]:
        errors.append(f"{RULES_PAGE}: reading table rows out of order; expected {', '.join(ROWS)}")
    return errors


def validate_readings(root: Path, docs: dict[Path, str]) -> tuple[list[str], dict[str, int]]:
    """Check the reading table when the rules page is among the documents (`docs` maps resolved paths to
    their prose, as in check-docs.py)."""
    page = (root / RULES_PAGE).resolve()
    if page not in docs:
        return [], {}
    text = docs[page]
    body = section_lines(text.splitlines(), [])
    runs = tables(body) if body else []
    rows = max(len(runs[0]) - 2, 0) if runs else 0
    return check_reading_table(text), {"reading_rows": rows}

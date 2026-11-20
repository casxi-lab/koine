"""Regression checks for the shape of the TS reading table in docs/governance/task-scoping.md (ADR-0059),
and for its integration into check-docs."""
from __future__ import annotations

import importlib.util
from pathlib import Path
import tempfile
import unittest

from check_readings import HEADER, ROWS, RULES_PAGE, check_reading_table, validate_readings

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("check_docs", Path(__file__).with_name("check-docs.py"))
_check_docs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_check_docs)


def row(label: str, cells: list[str] | None = None) -> str:
    cells = cells if cells is not None else ["照原文（ADR-0000 决策 1）"] * (len(HEADER) - 1)
    return "| " + " | ".join([label] + cells) + " |"


def page(rows: list[str] | None = None, header: list[str] | None = None, before: str = "", after: str = "") -> str:
    header = header if header is not None else HEADER
    rows = rows if rows is not None else [row(label) for label in ROWS]
    table = ["| " + " | ".join(header) + " |", "|" + " --- |" * len(header)] + rows
    return ("# 任务边界与防扩张规则\n\n## 排序与记录\n\n- **TS-19 记录长度。** 文字。\n\n" + before +
            "## 读法表\n\n导言。\n\n" + "\n".join(table) + "\n" + after)


class Shape(unittest.TestCase):
    def rejects(self, text: str, message: str):
        errors = check_reading_table(text)
        self.assertTrue(any(message in error for error in errors), errors)

    def test_accepts_the_exact_table(self):
        self.assertEqual(check_reading_table(page()), [])

    def test_accepts_text_after_the_table_and_a_later_section(self):
        self.assertEqual(check_reading_table(page(after="\n表后的说明。\n\n## 另一节\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n")), [])

    def test_rejects_a_missing_row(self):
        rows = [row(label) for label in ROWS if label != "TS-07 第 7 项"]
        self.rejects(page(rows), "missing row TS-07 第 7 项")

    def test_rejects_an_extra_or_duplicate_row(self):
        rows = [row(label) for label in ROWS]
        self.rejects(page(rows[:5] + [row("TS-05")] + rows[5:]), "duplicate row TS-05")
        self.rejects(page(rows + [row("TS-20")]), "unknown row label TS-20")

    def test_rejects_rows_out_of_order(self):
        rows = [row(label) for label in ROWS]
        rows[3], rows[4] = rows[4], rows[3]
        self.rejects(page(rows), "rows out of order")

    def test_rejects_a_missing_column(self):
        self.rejects(page(header=HEADER[:-1], rows=[row(label, ["照原文"] * 4) for label in ROWS]),
                     "header must be")
        rows = [row(label) for label in ROWS]
        rows[2] = row(ROWS[2], ["照原文"] * 4)
        self.rejects(page(rows), "has 5 cells, expected 6")
        # A delimiter row narrower than the header: GitHub then shows no table at all.
        separator = "|" + " --- |" * len(HEADER)
        self.rejects(page().replace(separator, "|" + " --- |" * (len(HEADER) - 1), 1),
                     "separator row has 5 cells, expected 6")

    def test_rejects_columns_out_of_order(self):
        header = ["规则", "kalyx", "krepi", "kosmo", "kyto", "koine"]
        self.rejects(page(header=header), "header must be")

    def test_rejects_an_empty_cell(self):
        rows = [row(label) for label in ROWS]
        cells = ["照原文"] * 5
        cells[4] = " "
        rows[10] = row(ROWS[10], cells)
        self.rejects(page(rows), "empty cell")
        self.rejects(page(rows), "TS-07 第 8 项")

    def test_rejects_a_wrong_label(self):
        for wrong in ("TS-7", "TS-07第8项", "TS-07 第 9 项", "**TS-01**"):
            with self.subTest(label=wrong):
                rows = [row(label) for label in ROWS]
                index = ROWS.index("TS-07 第 8 项") if "第" in wrong else 0
                if wrong == "TS-7":
                    index = ROWS.index("TS-07")
                rows[index] = row(wrong)
                self.rejects(page(rows), f"unknown row label {wrong}")

    def test_rejects_a_missing_section_or_table(self):
        self.rejects("# 任务边界与防扩张规则\n\n正文。\n", "missing section")
        self.rejects("# 任务边界与防扩张规则\n\n## 读法表\n\n导言，没有表。\n", "no table")
        self.rejects(page(after="\n" + page().split("## 读法表\n\n导言。\n\n", 1)[1]), "more than one table")
        self.rejects(page(before="## 读法表\n\n旧的一节。\n\n"), "more than one section")

    def test_error_lines_point_into_the_page(self):
        rows = [row(label) for label in ROWS]
        rows[0] = row("TS-00")
        errors = check_reading_table(page(rows))
        text = page(rows)
        line = next(n for n, l in enumerate(text.splitlines(), 1) if l.startswith("| TS-00 |"))
        self.assertTrue(any(error.startswith(f"{RULES_PAGE}:{line}:") for error in errors), errors)


class Repository(unittest.TestCase):
    def test_the_rules_page_has_the_table(self):
        text = (ROOT / RULES_PAGE).read_text(encoding="utf-8")
        self.assertEqual(check_reading_table(text), [])

    def test_without_the_rules_page_nothing_is_checked(self):
        with tempfile.TemporaryDirectory() as temp:
            self.assertEqual(validate_readings(Path(temp), {}), ([], {}))

    def test_check_docs_runs_the_check(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            path = root / RULES_PAGE
            path.parent.mkdir(parents=True)
            rows = [row(label) for label in ROWS if label != "TS-12"]
            path.write_text(page(rows), encoding="utf-8")
            errors, counts = validate_readings(root, {path.resolve(): path.read_text(encoding="utf-8")})
            self.assertTrue(any("missing row TS-12" in error for error in errors), errors)
            self.assertEqual(counts, {"reading_rows": len(ROWS) - 1})
        self.assertIs(_check_docs.validate_readings, validate_readings)


if __name__ == "__main__":
    unittest.main()

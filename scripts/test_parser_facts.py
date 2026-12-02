"""Tests of parser_facts.py, the Python side of the two-parser comparison (koine/0.2/A00/T01, D1 and D2).

The input is the sample tree scripts/fixtures/parsers/tree/: a minimal koine tree whose files are stored with ".txt"
appended (so that check-docs.py does not read them as documents of this repository) and copied without it into a
temporary directory. scripts/fixtures/parsers/expected.json holds the tuples both sides must give for it; atlas/'s test
of the extractor's side (atlas/tests/ci/facts.test.ts) compares the extractor's bundle of the same tree with the same
file (guardrail 8 of plans/koine.md). The tree has at least one tuple for every item, and one sample each of the known
differences of the start record's D3 (K1-K8, R1, R2) and of DD-142 (the reverse of code-unmatched in the three
groups): see the notes in the sample pages.
"""
from __future__ import annotations

import io
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr

import parser_facts

FIXTURE = Path(__file__).resolve().parent / "fixtures" / "parsers"
SUFFIX = ".txt"


def materialise(destination: Path) -> Path:
    """Copy the sample tree to `destination`, each file without its ".txt" suffix; returns `destination`."""
    source = FIXTURE / "tree"
    for path in sorted(source.rglob(f"*{SUFFIX}")):
        target = destination / path.relative_to(source).as_posix().removesuffix(SUFFIX)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
    return destination


def as_sets(items: dict[str, list]) -> dict[str, set[str]]:
    """Each item's tuples as a set of canonical JSON texts."""
    return {item: {json.dumps(t, ensure_ascii=False, sort_keys=True) for t in tuples} for item, tuples in items.items()}


class SampleTree(unittest.TestCase):
    def setUp(self) -> None:
        self.directory = tempfile.TemporaryDirectory()
        self.root = materialise(Path(self.directory.name) / "koine")
        self.expected = json.loads((FIXTURE / "expected.json").read_text())["items"]

    def tearDown(self) -> None:
        self.directory.cleanup()

    def test_expected_covers_every_item(self) -> None:
        self.assertEqual(list(self.expected), list(parser_facts.ITEMS))
        self.assertEqual([item for item, tuples in self.expected.items() if not tuples], [])

    def test_facts_are_the_expected_tuples(self) -> None:
        found = parser_facts.facts(self.root)
        self.assertEqual(list(found), list(parser_facts.ITEMS))
        expected = as_sets(self.expected)
        for item, tuples in as_sets(found).items():
            with self.subTest(item=item):
                self.assertEqual(tuples, expected[item])

    def test_code_unmatched_has_both_directions_in_the_three_groups(self) -> None:
        # DD-142: the reverse of docs/governance/metadata.md#代码 ("与代码表") in the krepi, kosmo and kyto groups.
        found = {tuple(t) for t in parser_facts.facts(self.root)["code-unmatched"]}
        self.assertEqual(found, {
            ("docs/research/krepi-target/ko-objects.md", "KO04", "forward"),
            ("docs/research/krepi-target/ko-objects.md", "KO03", "reverse"),
            ("docs/research/kosmo-target/c-controls.md", "C03", "forward"),
            ("docs/research/kosmo-target/c-controls.md", "C02", "reverse"),
            ("docs/research/kyto-target/s-display.md", "S03", "forward"),
            ("docs/research/kyto-target/s-display.md", "S02", "reverse"),
        })

    def test_a_code_the_table_lists_twice_is_in_neither_direction(self) -> None:
        page = self.root / "plans/krepi-target-codes.md"
        row = "| [KO03](../docs/research/krepi-target/ko-objects.md#ko03-端口) | 端口 | — | — | 0.2 |"
        page.write_text(page.read_text().replace(row, f"{row}\n{row}"))
        found = parser_facts.facts(self.root)
        self.assertNotIn(["docs/research/krepi-target/ko-objects.md", "KO03", "reverse"], found["code-unmatched"])
        self.assertEqual(sum(t[1] == "KO03" for t in found["code-table"]), 2)

    def test_command_line(self) -> None:
        out = Path(self.directory.name) / "facts.json"
        self.assertEqual(parser_facts.main([str(self.root), "--out", str(out)]), 0)
        self.assertEqual(as_sets(json.loads(out.read_text())["items"]), as_sets(self.expected))
        # As the comparison runs it: isolated mode, from another directory, the check modules next to the module.
        script = Path(parser_facts.__file__).resolve()
        isolated = Path(self.directory.name) / "isolated.json"
        run = subprocess.run([sys.executable, "-I", "-B", str(script), str(self.root), "--out", str(isolated)],
                             cwd=self.directory.name, capture_output=True, text=True)
        self.assertEqual((run.returncode, run.stderr), (0, ""))
        self.assertEqual(json.loads(isolated.read_text()), json.loads(out.read_text()))

    def test_usage_and_unreadable_trees(self) -> None:
        with redirect_stderr(io.StringIO()) as err:
            self.assertEqual(parser_facts.main([]), 2)
            self.assertEqual(parser_facts.main([str(self.root), "--output", "x"]), 2)
            self.assertEqual(parser_facts.main([str(self.root / "missing")]), 2)
        self.assertIn("usage:", err.getvalue())
        (self.root / "docs/governance/metadata.md").unlink()
        with redirect_stderr(io.StringIO()) as err:
            self.assertEqual(parser_facts.main([str(self.root)]), 1)
        self.assertIn("docs/governance/metadata.md is missing", err.getvalue())

    def test_a_table_the_rules_cannot_read(self) -> None:
        page = self.root / "docs/governance/metadata.md"
        page.write_text(page.read_text().replace("| 键 | 必填 | 值 |", "| 键名 | 必填 | 值 |", 1))
        with self.assertRaises(parser_facts.Unreadable):
            parser_facts.facts(self.root)


if __name__ == "__main__":
    unittest.main()

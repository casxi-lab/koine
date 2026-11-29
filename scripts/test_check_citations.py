"""Regression checks for the "path:line" citations check (check_citations.py, ADR-0070) and its integration into
check-docs: positive cases (reported), negative cases (not reported) and edges (pinned, anchors, fenced blocks,
tables, stale entries), as the start record of koine/0.2/G00/T02 lists them (D2, 测试)."""
from __future__ import annotations

import importlib.util
from pathlib import Path
import tempfile
import unittest

from check_citations import KNOWN_HEADER, KNOWN_LIST, citations, read_known, validate_citations

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("check_docs", Path(__file__).with_name("check-docs.py"))
_check_docs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_check_docs)

FILES = ("plans/koine-0.2.md", "docs/governance/metadata.md", "README.md", "atlas/slice/main.ts",
         "archive/plans/archive/kyma-0.1.md", "progress/history/koine/2026-11-28-x.md", "progress/projects/a.md")
HEADER = "\t".join(KNOWN_HEADER) + "\n"


def entry(file: str, cited: str, target: str | None = None, group: str = "current", dd: str = "-",
          origin: str = "g00-t02-d2") -> str:
    target = target or cited.rsplit(":", 1)[0]
    return "\t".join([file, cited, target, group, dd, origin]) + "\n"


class Citations(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        for name in FILES:
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("# 页\n\n" + "行\n" * 20)
        self.known = HEADER

    def tearDown(self):
        self.temp.cleanup()

    def run_check(self, body: str, source: str = "progress/projects/a.md"):
        """Write `body` as `source` and the known list, then check the documents as check-docs reads them."""
        (self.root / source).write_text(body)
        (self.root / KNOWN_LIST).write_text(self.known)
        docs = {}
        for path in sorted(self.root.rglob("*.md")):
            if path.relative_to(self.root).parts[0] == "atlas":
                continue
            docs[path.resolve()] = _check_docs.prose(path.read_text(), path.relative_to(self.root), [])
        return validate_citations(self.root, docs)

    def reported(self, body: str, source: str = "progress/projects/a.md") -> list[str]:
        errors, _ = self.run_check(body, source)
        return errors

    def assertReported(self, body: str, cited: str, count: int = 1):
        errors = self.reported("# 页\n\n" + body)
        hits = [error for error in errors if f"the line citation {cited} names" in error]
        self.assertEqual(len(hits), count, errors)

    def assertClean(self, body: str):
        self.assertEqual(self.reported("# 页\n\n" + body), [])

    # Positive cases: an unpinned citation of this repository's file outside the list is an error.

    def test_unpinned_citation_in_prose_is_reported(self):
        errors = self.reported("# 页\n\n见 plans/koine-0.2.md:12。\n")
        self.assertEqual(errors, ["progress/projects/a.md:3: the line citation plans/koine-0.2.md:12 names "
                                  "plans/koine-0.2.md without a commit; write it pinned, "
                                  "koine@<commit>:plans/koine-0.2.md:12 (docs/governance/metadata.md#引用的写法)"])

    def test_inline_code_and_tables_are_read(self):
        self.assertReported("见 `plans/koine-0.2.md:12`。\n", "plans/koine-0.2.md:12")
        self.assertReported("| a | b |\n| --- | --- |\n| `plans/koine-0.2.md:3` | plans/koine-0.2.md:3 |\n",
                            "plans/koine-0.2.md:3", 2)

    def test_ranges_with_either_dash(self):
        self.assertReported("`plans/koine-0.2.md:3-5`、`plans/koine-0.2.md:7–9`\n", "plans/koine-0.2.md:3-5")
        self.assertReported("`plans/koine-0.2.md:7–9`\n", "plans/koine-0.2.md:7–9")

    def test_relative_paths_resolve_like_links(self):
        self.assertReported("`../../plans/koine-0.2.md:4`\n", "../../plans/koine-0.2.md:4")
        self.assertReported("`./plans/koine-0.2.md:4`\n", "./plans/koine-0.2.md:4")

    def test_root_names_this_repository_keys_atlas_and_archive(self):
        # A root file name without a key is read as this repository's file (write krepi@<commit>:README.md:3).
        self.assertReported("`README.md:3`\n", "README.md:3")
        self.assertReported("`koine:plans/koine-0.2.md:3`、`casxi-build:plans/koine-0.2.md:3`\n",
                            "plans/koine-0.2.md:3", 2)
        self.assertReported("`atlas/slice/main.ts:447`\n", "atlas/slice/main.ts:447")
        # A path moved into the archive directory is still this repository's file.
        self.assertReported("`plans/archive/kyma-0.1.md:61`\n", "plans/archive/kyma-0.1.md:61")

    def test_history_records_and_decisions_are_checked_too(self):
        errors = self.reported("# 记录\n\n`plans/koine-0.2.md:3`\n", "progress/history/koine/2026-11-28-x.md")
        self.assertEqual(len(errors), 1, errors)

    # Negative cases: pinned, other repositories, anchors, unresolvable paths, listed citations.

    def test_pinned_citations_are_not_reported(self):
        self.assertClean("`koine@8977aa64:plans/koine-0.2.md:12`、`casxi-build@1234567:plans/koine-0.2.md:3–4`、"
                         "`krepi@abcdef0:README.md:3`、只写提交号 `0123456789abcdef:plans/koine-0.2.md:5`\n")

    def test_continuation_follows_its_citation(self):
        self.assertClean("`koine@8977aa64:plans/koine-0.2.md:12` 与 `:14`\n")

    def test_other_repositories_and_aliases_are_not_reported(self):
        self.assertClean("`krepi:plans/koine-0.2.md:3`、`K:plans/koine-0.2.md:3`、`kyto:README.md:3`\n")

    def test_anchors_and_links_are_not_citations(self):
        self.assertClean("[节](../../plans/koine-0.2.md#推进队列)、`plans/koine-0.2.md#推进队列`、"
                         "[行](https://github.com/casxi-lab/koine/blob/" + "0" * 40 + "/plans/koine-0.2.md#L3)\n")

    def test_unresolvable_paths_are_not_this_repositorys_files(self):
        self.assertClean("`src/lib.rs:10`、`plans/missing.md:3`、`12:30`、`docs/governance/:3`\n")

    def test_fenced_blocks_and_front_matter_are_skipped(self):
        self.assertClean("```text\nplans/koine-0.2.md:3\n```\n\n~~~\n`README.md:4`\n~~~\n")
        errors = self.reported("---\nkind: batch\nnote: plans/koine-0.2.md:3\n---\n\n# 记录\n",
                               "progress/history/koine/2026-11-28-x.md")
        self.assertEqual(errors, [])

    def test_listed_citations_pair_by_file_and_text_not_line(self):
        self.known = HEADER + entry("progress/projects/a.md", "plans/koine-0.2.md:12")
        self.assertClean("`plans/koine-0.2.md:12`\n")
        # The line moved: still paired.
        self.assertClean("\n\n\n更多的行。\n\n`plans/koine-0.2.md:12`\n")

    # Counting and stale entries.

    def test_pairs_are_counted(self):
        self.known = HEADER + entry("progress/projects/a.md", "plans/koine-0.2.md:12")
        errors = self.reported("# 页\n\n`plans/koine-0.2.md:12`\n\n`plans/koine-0.2.md:12`\n")
        self.assertEqual(len(errors), 1, errors)
        self.assertTrue(errors[0].startswith("progress/projects/a.md:5: the line citation"), errors)

    def test_stale_entries_are_reported(self):
        self.known = HEADER + entry("progress/projects/a.md", "plans/koine-0.2.md:12") * 2
        errors = self.reported("# 页\n\n`plans/koine-0.2.md:12`\n")
        self.assertEqual(errors, ["citations-known.tsv:3: progress/projects/a.md no longer holds the listed citation "
                                  "plans/koine-0.2.md:12; delete the entry in the PR that rewrites or deletes the "
                                  "citation"])

    def test_a_renumbered_citation_is_stale_and_new(self):
        # Changing the line number in place (as the krepi status page did) leaves a stale entry and a new citation.
        self.known = HEADER + entry("progress/projects/a.md", "plans/koine-0.2.md:12")
        errors = self.reported("# 页\n\n`plans/koine-0.2.md:13`\n")
        self.assertEqual(len(errors), 2, errors)
        self.assertTrue(any("no longer holds" in error for error in errors), errors)

    def test_counts(self):
        self.known = HEADER + entry("progress/projects/a.md", "plans/koine-0.2.md:12")
        _, counts = self.run_check("# 页\n\n`plans/koine-0.2.md:12`、`plans/koine-0.2.md:14`\n")
        self.assertEqual(counts, {"citations_known": 1, "citations_unpinned": 2, "citations_unlisted": 1,
                                  "citations_stale": 0})

    # The known list itself.

    def test_without_the_known_list_every_citation_is_reported(self):
        self.known = HEADER + entry("progress/projects/a.md", "plans/koine-0.2.md:12")
        (self.root / "progress/projects/a.md").write_text("# 页\n\n`plans/koine-0.2.md:12`\n")
        docs = {(self.root / "progress/projects/a.md").resolve(): "# 页\n\n`plans/koine-0.2.md:12`\n"}
        errors, counts = validate_citations(self.root, docs)
        self.assertEqual(len(errors), 1, errors)
        self.assertEqual(counts["citations_known"], 0)

    def test_the_known_list_format(self):
        for known, fragment in (("file\tcited\n", "the header is file cited target group dd origin"),
                                (HEADER + "a.md\tx:1\n", "an entry has 6 non-empty fields"),
                                (HEADER + "a.md\tx:1\tx\tcurrent\t-\t\n", "an entry has 6 non-empty fields"),
                                (HEADER + entry("a.md", "x:1", group="other"), "group is current or record"),
                                (HEADER + entry("a.md", "x:1", dd="D-1"), "dd is - or a finding"),
                                (HEADER + entry("a.md", "x:1", origin="OD-D87"), "origin is a lowercase token")):
            with self.subTest(known=known):
                errors: list[str] = []
                read_known(known, errors)
                self.assertTrue(any(fragment in error for error in errors), errors)

    def test_citations_returns_line_text_and_target(self):
        found = citations("progress/projects/a.md", "\n`plans/koine-0.2.md:3` 与 `../../README.md:4–5`\n", set(FILES))
        self.assertEqual(found, [(2, "plans/koine-0.2.md:3", "plans/koine-0.2.md"),
                                 (2, "../../README.md:4–5", "README.md")])


class Repository(unittest.TestCase):
    def test_the_committed_known_list_parses(self):
        errors: list[str] = []
        entries = read_known((ROOT / KNOWN_LIST).read_text(encoding="utf-8"), errors)
        self.assertEqual(errors, [])
        self.assertGreater(len(entries), 0)

    def test_check_docs_runs_the_check(self):
        self.assertIs(_check_docs.validate_citations, validate_citations)


if __name__ == "__main__":
    unittest.main()

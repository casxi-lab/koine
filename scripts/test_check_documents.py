"""Regression checks for the document categories, the frozen list, the archive directory, entry reachability
and link targets (docs/governance/documents.md, ADR-0055), and for their integration into check-docs."""
from __future__ import annotations

import importlib.util
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest import mock

import check_documents
from check_documents import (RULES_PAGE, glob_match, lifecycle, link_targets, load_rules, outside_repository,
                             tracked_files, unreachable_files, validate_documents)

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("check_docs", Path(__file__).with_name("check-docs.py"))
_check_docs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_check_docs)

CATEGORIES = """# Rules

| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |
| --- | --- | --- | --- | --- |
| `entry` | 入口页 | `README.md` | — | `active` |
| `plan` | 计划 | `plans/*.md`、`plans/archive/*.md` | `plans/*-old.md` | `active` |
| `record` | 记录 | `progress/history/*/*.md` | — | `reference` |
| `check` | 检查 | `scripts/*.py` | — | `active` |
| `tool` | 工具 | `tools/*/**` | — | `active` |
"""
FROZEN = """
| 组 | 路径规则 | 依据 |
| --- | --- | --- |
| 旧记录 | `progress/history/system/**` | 决策 |
| 旧计划 | `plans/archive/**`、`plans/legacy.md` | 决策 |
"""
# Since koine/0.1/C00/T03 closed (its D5), an unreachable file is an error; the tests of the other checks set
# these errors apart.
UNREACHABLE = ": not reachable through links from README.md"
FILES = ["README.md", "plans/a.md", "plans/legacy.md", "plans/archive/s.md", "progress/history/koine/x.md",
         "progress/history/system/y.md", "scripts/check.py", "tools/heavy/heavy.sh", "tools/heavy/tests/t.sh"]


class Fixture(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()

    def write(self, name: str, text: str = "x\n") -> Path:
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        return path

    def check(self, files, rules=CATEGORIES + FROZEN, docs=None, reachable=None):
        self.write(RULES_PAGE, rules)
        return validate_documents(self.root, docs or {}, reachable or set(), files)

    def structural(self, errors):
        return [error for error in errors if not error.endswith(UNREACHABLE)]

    def assertError(self, errors, message):
        self.assertTrue(any(message in error for error in errors), errors)


class GlobRules(unittest.TestCase):
    def test_single_and_double_star(self):
        for path, pattern, expected in (
            ("plans/a.md", "plans/*.md", True),
            ("plans/archive/a.md", "plans/*.md", False),
            ("tools/heavy/tests/t.sh", "tools/*/**", True),
            ("tools/heavy", "tools/*/**", True),
            ("tools/README.md", "tools/*/**", True),
            ("progress/history/system/x.md", "progress/history/system/**", True),
            ("progress/history/systemx/x.md", "progress/history/system/**", False),
            ("plans/krepi-0.1.md", "plans/*-[0-9]*.md", True),
            ("plans/krepi-id-migration.md", "plans/*-[0-9]*.md", False),
            ("plans/kalyx-target-v0.3.md", "plans/*-[0-9]*.md", False),
            ("README.md", "*.md", True),
            ("docs/README.md", "*.md", False),
        ):
            self.assertEqual(glob_match(path, pattern), expected, (path, pattern))


class RulesPage(unittest.TestCase):
    def test_repository_rules_page_parses(self):
        errors: list[str] = []
        rules, frozen = load_rules((ROOT / RULES_PAGE).read_text(), errors)
        self.assertEqual(errors, [])
        self.assertEqual(len(rules), 21)
        self.assertEqual(len({rule.key for rule in rules}), 21)
        self.assertEqual(len(frozen), 13)
        self.assertTrue(all(entry for _, _, entry in frozen))

    def test_repository_frozen_list_keeps_the_shared_founding_record_in_place(self):
        # The founding record that kyma and kyto share stays in place (ADR-0036 decision 2): it is reference, not
        # frozen material, while the archived kyma plans and state are frozen (ADR-0055 decision 7).
        errors: list[str] = []
        rules, frozen = load_rules((ROOT / RULES_PAGE).read_text(), errors)
        self.assertEqual(errors, [])
        self.assertEqual(lifecycle("progress/history/kyma/2026-11-08-founding.md", rules, frozen), "reference")
        self.assertFalse(check_documents.is_frozen_material("archive/progress/history/kyma/2026-11-08-founding.md",
                                                            frozen))
        self.assertEqual(lifecycle("plans/archive/kyma.md", rules, frozen), "frozen")
        self.assertEqual(lifecycle("progress/archive/kyma-0.1.md", rules, frozen), "frozen")

    def test_separator_row_is_not_a_category(self):
        errors: list[str] = []
        rules, frozen = load_rules(CATEGORIES + FROZEN, errors)
        self.assertEqual(errors, [])
        self.assertEqual([rule.key for rule in rules], ["entry", "plan", "record", "check", "tool"])
        self.assertEqual([group for _, group, _ in frozen], ["旧记录", "旧计划"])

    def test_invalid_rows_are_rejected(self):
        for row, message in (
            ("| `Bad` | 坏 | `x/*.md` | — | `active` |", "'Bad' is not a category key"),
            ("| `entry` | 重复 | `x/*.md` | — | `active` |", "duplicate category entry"),
            ("| `x` | 坏 | `x/*.md` | — | `frozen` |", "default lifecycle 'frozen'"),
            ("| `x` | 坏 | x/*.md | — | `active` |", "backticked patterns separated by 、"),
            ("| `x` | 坏 | `x/*.md` 与 `y/*.md` | — | `active` |", "backticked patterns separated by 、"),
            ("| `x` | 坏 | `../x.md` | — | `active` |", "is not a relative glob pattern"),
            ("| `x` | 坏 | `/x.md` | — | `active` |", "is not a relative glob pattern"),
            ("| `x` | 坏 | `archive/x.md` | — | `active` |", "is not a relative glob pattern"),
            ("| `x` | 坏 | `x/a**/b` | — | `active` |", "is not a relative glob pattern"),
            ("| `x` | 坏 | `x/*.md` | `active` |", "category row has 4 cells, expected 5"),
        ):
            with self.subTest(row=row):
                errors: list[str] = []
                load_rules(CATEGORIES + row + "\n" + FROZEN, errors)
                self.assertTrue(any(message in error for error in errors), errors)
        for text, message in (("# Rules\n", "missing the category table"), (CATEGORIES, "missing the frozen list"),
                              (CATEGORIES + FROZEN + "| 坏 | `x.md` |\n", "frozen-list row has 2 cells")):
            errors = []
            load_rules(text, errors)
            self.assertTrue(any(message in error for error in errors), errors)


class Categories(Fixture):
    def test_every_file_matches_exactly_one_category(self):
        errors, warnings, counts = self.check(FILES)
        self.assertEqual(self.structural(errors), [])
        self.assertEqual(warnings, [])
        self.assertEqual(len(errors), counts["document_unreachable"])
        self.assertEqual(counts["document_unreachable"], 3)
        self.assertEqual(counts["document_files"], len(FILES))
        self.assertEqual(counts["document_categories"], 5)
        self.assertEqual(counts["document_frozen"], 3)
        self.assertEqual(counts["document_archived"], 0)

    def test_unmatched_excluded_and_doubly_matched_files_are_errors(self):
        errors, _, _ = self.check(FILES + ["docs/x.md", "plans/b-old.md"])
        self.assertError(errors, "docs/x.md: no document category matches")
        self.assertError(errors, "plans/b-old.md: no document category matches")
        rules = CATEGORIES + "| `other` | 其他 | `plans/a.md` | — | `active` |\n" + FROZEN
        errors, _, _ = self.check(FILES, rules)
        self.assertError(errors, "plans/a.md: matches more than one document category: plan, other")

    def test_archive_directory_keeps_categories_and_holds_only_frozen_material(self):
        files = [path for path in FILES if path not in {"plans/archive/s.md", "progress/history/system/y.md"}]
        files += ["archive/plans/archive/s.md", "archive/progress/history/system/y.md"]
        errors, _, counts = self.check(files)
        self.assertEqual(self.structural(errors), [])
        self.assertEqual((counts["document_frozen"], counts["document_archived"]), (1, 2))
        errors, _, _ = self.check(files + ["archive/plans/a.md", "archive/README.md"])
        self.assertError(errors, "archive/plans/a.md: the archive directory holds only frozen material")
        self.assertError(errors, "archive/README.md: the archive directory holds only frozen material")

    def test_frozen_entry_without_files_is_an_error(self):
        errors, _, _ = self.check([path for path in FILES if not path.startswith("progress/history/system/")])
        self.assertError(errors, f"{RULES_PAGE}:13: frozen-list entry 旧记录 matches no file")
        # Each path rule of a row counts: a misspelt or missing file in a row that lists files is an error
        # even when the other rules of the row match.
        errors, _, _ = self.check([path for path in FILES if path != "plans/legacy.md"])
        self.assertEqual(self.structural(errors),
                         [f"{RULES_PAGE}:14: frozen-list entry 旧计划 matches no file: plans/legacy.md"])

    def test_lifecycle_order(self):
        errors: list[str] = []
        rules, frozen = load_rules(CATEGORIES + FROZEN, errors)
        for path, expected in (("archive/plans/archive/s.md", "archived"), ("plans/archive/s.md", "frozen"),
                               ("plans/legacy.md", "frozen"), ("plans/a.md", "active"),
                               ("progress/history/koine/x.md", "reference"), ("docs/x.md", None)):
            self.assertEqual(lifecycle(path, rules, frozen), expected, path)

    def test_missing_rules_page(self):
        errors, warnings, counts = validate_documents(self.root, {}, set(), FILES)
        self.assertEqual(errors, [f"{RULES_PAGE}: missing; it holds the category table and the frozen list"])
        self.assertEqual((warnings, counts), ([], {}))

    def test_tracked_files_in_git(self):
        if shutil.which("git") is None:
            self.skipTest("git is not installed")
        def git(*args):
            subprocess.run(["git", "-C", str(self.root), *args], check=True, capture_output=True)
        git("init", "-q")
        for name in ("README.md", "kept.txt", "deleted.txt", "atlas/a.ts", "new.md", "ignored.log",
                     ".venv/x.py"):
            self.write(name)
        self.write(".gitignore", "*.log\n/.venv/\n")
        git("add", "README.md", "kept.txt", "deleted.txt", "atlas/a.ts", ".gitignore")
        (self.root / "deleted.txt").unlink()
        self.assertEqual(tracked_files(self.root), [".gitignore", "README.md", "kept.txt", "new.md"])

    def test_tracked_files_outside_git(self):
        for name in ("README.md", "atlas/a.ts", "work/x.md", "artifacts/y.md", "scripts/__pycache__/z.pyc",
                     "scripts/check.py"):
            self.write(name)
        with mock.patch.object(check_documents.subprocess, "run", side_effect=OSError):
            self.assertEqual(tracked_files(self.root), ["README.md", "scripts/check.py"])


class Reachability(Fixture):
    def test_links_directories_and_html_attributes(self):
        body = ("[脚本](scripts/)\n[工具][t]\n\n[t]: tools/heavy/heavy.sh\n"
                '<img src="assets/a.svg" srcset="assets/b.svg 1x, assets/c.svg 2x">\n'
                '<a href="data/d.tsv">d</a>\n[根](./)\n[外](../x.sh)\n[绝对](/etc/hosts)\n')
        targets = link_targets("README.md", body)
        self.assertEqual(targets, ["scripts", "tools/heavy/heavy.sh", "assets/a.svg", "assets/b.svg",
                                   "assets/c.svg", "data/d.tsv"])
        self.assertEqual(link_targets("docs/a.md", "[上](../scripts/x.py#L1)\n"), ["scripts/x.py"])

    def test_only_reachable_markdown_counts_and_markdown_is_not_judged(self):
        files = ["README.md", "docs/hidden.md", "scripts/a.py", "scripts/sub/b.py", "tools/t.sh", "other.txt",
                 "root.txt"]
        bodies = {"README.md": "[s](scripts)\n[r](./)\n[h](docs/hidden.md)\n", "docs/hidden.md": "[t](../tools/t.sh)\n"}
        self.assertEqual(unreachable_files(files, bodies, {"README.md"}), ["tools/t.sh", "other.txt", "root.txt"])
        self.assertEqual(unreachable_files(files, bodies, {"README.md", "docs/hidden.md"}), ["other.txt", "root.txt"])

    def test_errors_since_the_switch(self):
        readme = self.write("README.md", "[检查](scripts/check.py)\n")
        docs = {readme: "[检查](scripts/check.py)\n"}
        files = FILES
        errors, warnings, counts = self.check(files, docs=docs, reachable={readme})
        self.assertEqual(warnings, [])
        self.assertEqual(sorted(errors), ["tools/heavy/heavy.sh: not reachable through links from README.md",
                                          "tools/heavy/tests/t.sh: not reachable through links from README.md"])
        self.assertEqual(counts["document_unreachable"], 2)
        with mock.patch.object(check_documents, "REACHABILITY_ERRORS", False):
            errors, warnings, _ = self.check(files, docs=docs, reachable={readme})
        self.assertEqual(len(warnings), 2)
        self.assertEqual(errors, [])


class LinkTargets(Fixture):
    def test_outside_repository(self):
        source = self.write("docs/a.md")
        self.assertTrue(outside_repository(self.root, source, "/etc/hosts"))
        self.assertTrue(outside_repository(self.root, source, "/docs/a.md"))
        self.assertTrue(outside_repository(self.root, source, "../../outside.md"))
        self.assertFalse(outside_repository(self.root, source, "../README.md"))
        self.assertFalse(outside_repository(self.root, source, "b.md"))
        self.assertFalse(outside_repository(self.root, source, "../docs/../README.md"))
        # Leaving the root and coming back through the checkout directory's name depends on that name.
        self.assertTrue(outside_repository(self.root, source, f"../../{self.root.name}/README.md"))
        self.assertTrue(outside_repository(self.root, source, f"../../{self.root.name}/docs/../README.md"))

    def test_check_docs_rejects_links_outside_the_repository(self):
        outside = tempfile.TemporaryDirectory()
        self.addCleanup(outside.cleanup)
        target = Path(outside.name).resolve() / "handoff.md"
        target.write_text("# Handoff\n")
        repository = self.root / "repo"
        self.write("repo/README.md", f"# Fixture\n\n- [绝对]({target})\n- [内部](docs/a.md)\n- [越出](../escape.md)\n"
                                     "- [绕回](../repo/docs/a.md)\n")
        self.write("repo/docs/a.md", "# A\n")
        self.write("escape.md", "# Escape\n")
        errors, _ = _check_docs.validate(repository)
        flagged = [error for error in errors if "is an absolute path or leaves the repository" in error]
        self.assertEqual(len(flagged), 3, errors)
        self.assertTrue(any(str(target) in error for error in flagged), errors)
        self.assertTrue(any("../escape.md" in error for error in flagged), errors)
        self.assertTrue(any("../repo/docs/a.md" in error for error in flagged), errors)
        self.assertFalse(any("link target docs/a.md " in error for error in flagged), errors)
        self.assertFalse(any("missing link target" in error and str(target) in error for error in errors), errors)

    def test_check_docs_reports_document_warnings_and_errors(self):
        repository = self.root / "repo"
        self.write("repo/README.md", "# Fixture\n\n- [规则](docs/governance/documents.md)\n")
        self.write("repo/" + RULES_PAGE, "# 规则\n\n" + CATEGORIES.replace("# Rules\n", "") + FROZEN)
        self.write("repo/scripts/check.py")
        self.write("repo/unknown.txt")
        self.write("repo/progress/history/system/y.md", "# Y\n")
        warnings: list[str] = []
        errors, _ = _check_docs.validate(repository, warnings)
        self.assertTrue(any("unknown.txt: no document category matches" in error for error in errors), errors)
        self.assertIn("scripts/check.py: not reachable through links from README.md", errors)


if __name__ == "__main__":
    unittest.main()

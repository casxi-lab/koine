"""Isolated planning checks for functional and verification milestones."""
from __future__ import annotations

import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest import mock
import sys

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("check_docs", ROOT / "scripts/check-docs.py")
CHECK = importlib.util.module_from_spec(SPEC)
sys.path.insert(0, str(ROOT / "scripts"))
try:
    SPEC.loader.exec_module(CHECK)
finally:
    sys.path.pop(0)


class PlanningChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.plan = """# Plan

| ID | Name | Dependency | Contract |
| --- | --- | --- | --- |
| system/M00 | Functional | — | Scope |
| system/M00/T00 | Foundation | — | Scope |
| system/M00/T01 | Consumer | system/V00/T00 | Scope |
| system/V00 | Verification | — | Scope |
| system/V00/T00 | Contract | system/M00/T00 | Scope |
| system/V00/T01 | Refinement | system/V00/T00 | Scope |
"""
        self.state = """# State

| ID | Work | Result | Scope |
| --- | --- | --- | --- |
| system/M00 | IN PROGRESS | QUALIFIED | Scope |
| system/V00 | IN PROGRESS | QUALIFIED | Scope |
"""
        self.write("docs/product/capabilities.md", "# Capabilities\n\n" + "\n".join(
            f"- **CAP-{n:02} Requirement**" for n in range(1, 24)) + "\n")
        self.write("docs/architecture/interfaces.md", "# Interfaces\n\n| ID | Name |\n| --- | --- |\n" +
                   "\n".join(f"| IF-{n:02} | Interface |" for n in range(1, 23)) + "\n")
        for n in range(1, 8):
            self.write(f"docs/decisions/{n:04}-decision.md", f"# Decision {n}\n")
        links = ["archive/plans/archive/system.md", "archive/progress/archive/system.md", "docs/product/capabilities.md",
                 "docs/architecture/interfaces.md"] + [f"docs/decisions/{n:04}-decision.md" for n in range(1, 8)]
        self.write("README.md", "# Fixture\n\n" + "\n".join(f"- [Document]({p})" for p in links) + "\n")

    def write(self, name, text):
        p = self.root / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text)

    def validate(self):
        # The System plan and state live in the archives since the refoundation (ADR-0017 decision 1).
        self.write("archive/plans/archive/system.md", self.plan)
        self.write("archive/progress/archive/system.md", self.state)
        # These fixtures isolate System M/V rules. CAS tracks and stages and the document categories have their
        # own suites in scripts/ (test_cas_tracks.py, test_cas_stages.py and test_check_documents.py); the front
        # matter is checked by the extractor of atlas/; the complete repository check still executes all
        # validators together.
        with mock.patch.object(CHECK, "validate_cas_tracks", return_value=([], {})), \
                mock.patch.object(CHECK, "validate_cas_stages", return_value=([], {})), \
                mock.patch.object(CHECK, "validate_documents", return_value=([], [], {})):
            return CHECK.validate(self.root)

    def rejects(self, message):
        errors, _ = self.validate()
        self.assertTrue(any(message in error for error in errors), errors)

    def test_independent_verification_with_bidirectional_task_dependencies(self):
        errors, counts = self.validate()
        self.assertEqual(errors, [])
        self.assertEqual((counts["milestones"], counts["tasks"]), (2, 4))

    def test_wrong_task_parent_is_rejected_in_both_namespaces(self):
        original = self.plan
        for letter in ("M", "V"):
            with self.subTest(namespace=letter):
                self.plan = original + f"| system/{letter}01/T00 | Orphan | — | Scope |\n"
                self.rejects(f"system/{letter}01/T00: missing parent milestone")

    def test_undefined_dependencies_and_prose_references(self):
        original = self.plan
        for letter in ("M", "V"):
            with self.subTest(namespace=letter):
                self.plan = original.replace("| system/V00/T01 | Refinement | system/V00/T00 |",
                                             f"| system/V00/T01 | Refinement | system/{letter}00/T99 |")
                self.rejects(f"undefined dependency system/{letter}00/T99")
                self.plan = original + f"\nSee system/{letter}02 and system/{letter}00/T98.\n"
                self.rejects(f"undefined plan reference system/{letter}02")
                self.rejects(f"undefined plan reference system/{letter}00/T98")

    def test_cross_namespace_dependency_cycle_is_rejected(self):
        self.plan = self.plan.replace("| system/M00/T00 | Foundation | — |",
                                     "| system/M00/T00 | Foundation | system/V00/T01 |")
        self.rejects("dependency cycle:")

    def test_completed_task_requires_completed_dependency(self):
        self.state += "| system/V00/T01 | COMPLETE | PASS | Scope |\n"
        self.rejects("system/V00/T01: COMPLETE but dependency system/V00/T00 is not COMPLETE")

    def test_completed_verification_milestone_requires_all_owned_tasks(self):
        self.state = self.state.replace("| system/V00 | IN PROGRESS | QUALIFIED |",
                                        "| system/V00 | COMPLETE | PASS |")
        self.rejects("system/V00: COMPLETE but dependency system/V00/T00 is not COMPLETE")

    def test_missing_undefined_duplicate_and_invalid_verification_states(self):
        original = self.state
        cases = [
            (original.replace("| system/V00 | IN PROGRESS | QUALIFIED | Scope |\n", ""),
             "system/V00: milestone missing from current status"),
            (original + "| system/V01 | PLANNED | NOT RUN | Scope |\n", "undefined state ID system/V01"),
            (original + "| system/V00 | PLANNED | NOT RUN | Scope |\n", "duplicate state system/V00"),
            (original.replace("| system/V00 | IN PROGRESS |", "| system/V00 | DONE |"), "invalid status row"),
        ]
        for state, message in cases:
            with self.subTest(message=message):
                self.state = state
                self.rejects(message)

    def test_status_note_length_is_limited(self):
        original = self.state
        self.state = original.replace("| system/V00 | IN PROGRESS | QUALIFIED | Scope |",
                                      "| system/V00 | IN PROGRESS | QUALIFIED | " + "x" * 300 + " |")
        errors, _ = self.validate()
        self.assertEqual(errors, [])
        self.state = original.replace("| system/V00 | IN PROGRESS | QUALIFIED | Scope |",
                                      "| system/V00 | IN PROGRESS | QUALIFIED | " + "x" * 301 + " |")
        self.rejects("status note for system/V00 has 301 characters, limit 300")

    def test_duplicate_verification_definition_is_rejected(self):
        self.plan += "| system/V00/T00 | Duplicate | — | Scope |\n"
        self.rejects("duplicate definition system/V00/T00")

    def test_valid_verification_task_and_milestone_ranges(self):
        self.plan += "| system/V01 | Further verification | — | Scope |\n"
        self.state += "| system/V01 | PLANNED | NOT RUN | Scope |\n"
        self.plan += "\nSee system/V00/T00–T01 and system/V00–V01.\n"
        self.assertEqual(self.validate()[0], [])

    def test_invalid_and_missing_verification_range_members(self):
        original = self.plan
        for text, message in (
            ("system/V00/T01–T00", "invalid ID range"),
            ("system/V00–M01", "invalid ID range"),
            ("system/M00–V01", "invalid ID range"),
            ("system/V00/T00–T02", "range contains undefined ID system/V00/T02"),
            ("system/V00–V01", "range contains undefined ID system/V01"),
            ("system/M00/T00–T02", "range contains undefined ID system/M00/T02"),
        ):
            with self.subTest(text=text):
                self.plan = original + "\n" + text + "\n"
                self.rejects(message)


    def test_exact_historical_decision_redirect(self):
        self.write("docs/decisions/0008-kernel-formal-verification.md", "# ADR-0008：Formal\n")
        self.write("docs/decisions/0009-native-runtime-providers.md", "# ADR-0009：Runtime\n")
        self.write("docs/decisions/" + CHECK.DECISION_ALIAS_NAME, CHECK.DECISION_ALIAS_BODY + "\n")
        root = self.root
        def check():
            docs = {p.resolve(): p.read_text().rstrip("\n") for p in (root / "docs/decisions").glob("*.md")}
            return CHECK.validate_decisions(root, docs)
        self.assertEqual(check(), [])
        alias = root / "docs/decisions" / CHECK.DECISION_ALIAS_NAME
        for text in (CHECK.DECISION_ALIAS_BODY.replace("0009-native", "0008-native"),
                     CHECK.DECISION_ALIAS_BODY + "\nExtra decision body", "# ADR-0008：Duplicate"):
            alias.write_text(text)
            self.assertTrue(any("historical decision alias" in e for e in check()))
        alias.write_text(CHECK.DECISION_ALIAS_BODY)
        target = root / "docs/decisions/0009-native-runtime-providers.md"
        target.write_text("# ADR-0008：Wrong identity")
        self.assertTrue(any("historical decision alias" in e for e in check()))
        target.unlink()
        self.assertTrue(any("historical decision alias" in e for e in check()))

    def test_unknown_decision_alias_cannot_hide_duplicate_identity(self):
        self.write("docs/decisions/0007-other-redirect.md", "# Redirect\n")
        self.rejects("decision identities must be unique")

    def test_links_outside_the_repository_are_rejected(self):
        # DD-04: such a link resolves against the local file system, so it passed locally and failed in CI.
        # A link that leaves the root and comes back through the checkout directory's name is rejected too:
        # that name differs between checkouts.
        with tempfile.TemporaryDirectory() as outside:
            target = Path(outside).resolve() / "handoff.md"
            target.write_text("# Handoff\n")
            readme = (self.root / "README.md").read_text()
            self.write("README.md", readme + f"- [Absolute]({target})\n- [Escape](../{self.root.name}/README.md)\n")
            errors, _ = self.validate()
        flagged = [error for error in errors if "is an absolute path or leaves the repository" in error]
        self.assertEqual(len(flagged), 2, errors)
        self.assertIn(str(target), flagged[0])
        self.assertIn(f"../{self.root.name}/README.md", flagged[1])
        self.assertFalse(any("missing link target" in error for error in errors), errors)


class FrontMatterBlank(unittest.TestCase):
    """split_front_matter and blank_front_matter, which moved here from check_metadata.py (koine/0.3/A01/T00 batch 3):
    the block becomes empty lines, so that the body keeps the line numbers of the file."""

    def test_split_and_blank_keep_line_numbers(self):
        text = "---\nkind: adr\nstatus: accepted\n---\n\n# 标题\n"
        self.assertEqual(CHECK.split_front_matter(text), (["kind: adr", "status: accepted"], 4))
        self.assertEqual(CHECK.split_front_matter("# 标题\n---\n"), (None, 0))
        self.assertEqual(CHECK.split_front_matter("---\nkind: adr\n"), (None, 0))
        blanked = CHECK.blank_front_matter(text)
        self.assertEqual(blanked.splitlines()[5], "# 标题")
        self.assertEqual(blanked.count("\n"), text.count("\n"))
        body = CHECK.prose(text + "```\n# 例\n```\n", Path("x.md"), [])
        self.assertEqual(body.splitlines()[:6], ["", "", "", "", "", "# 标题"])
        self.assertNotIn("# 例", body)

    def test_fixtures_keep_their_line_numbers(self):
        # The three four-kind fixtures of ADR-0057 decision 20 (atlas/tests/fixtures/four-kinds/, where the extractor's
        # tests check their front matter): blanked, each keeps its body lines at the same numbers.
        fixtures = sorted((ROOT / "atlas/tests/fixtures/four-kinds").glob("*.md.txt"))
        self.assertEqual(len(fixtures), 3)
        for path in fixtures:
            with self.subTest(fixture=path.name):
                text = path.read_text()
                block, size = CHECK.split_front_matter(text)
                self.assertIsNotNone(block)
                self.assertEqual(CHECK.blank_front_matter(text).splitlines(), [""] * size + text.splitlines()[size:])


if __name__ == "__main__":
    unittest.main()

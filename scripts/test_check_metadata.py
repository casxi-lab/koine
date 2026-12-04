"""Regression checks for the YAML front matter of koine documents (ADR-0042): accepted and
rejected blocks, kinds, keys, references, the TS-09 criteria line, where front matter is required, and
the check-docs integration."""
from __future__ import annotations

import datetime
import importlib.util
import os
from pathlib import Path
import posixpath
import re
import subprocess
import tempfile
import unittest
from unittest import mock
from urllib.parse import unquote, urlsplit

import check_metadata
from check_metadata import blank_front_matter, split_front_matter, validate_metadata

_spec = importlib.util.spec_from_file_location("check_docs", Path(__file__).with_name("check-docs.py"))
_check_docs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_check_docs)
prose = _check_docs.prose
validate_decisions = _check_docs.validate_decisions
DECISION_ALIAS_BODY = _check_docs.DECISION_ALIAS_BODY

PLAN = """# krepi 0.1

| ID | 名称 | 退出 |
| --- | --- | --- |
| krepi/0.1/F00 | 基座 | 全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F00/T00 | 甲 | — | D1 | — | S |
| krepi/0.1/F00/T01 | 乙 | krepi/0.1/F00/T00 | D1–D4 | — | S |

## 取消的任务

| Task ID | 原交付物 | 取消原因 | 去向 |
| --- | --- | --- | --- |
| krepi/0.1/F00/T02 | 丙 | 合并 | krepi/0.1/F00/T01 |
"""

SYSTEM = """# System 计划归档

| ID | 名称 | 依赖 | 契约 |
| --- | --- | --- | --- |
| system/M05/T05 | 等待 | — | 契约 |
"""


def adr(front: str | None, number: int = 2, date: str = "2026-11-20", later: str = "暂无。") -> str:
    head = f"---\n{front}---\n\n" if front is not None else ""
    return (f"{head}# ADR-{number:04}：第 {number} 份\n\n- 日期：{date}（America/Los_Angeles）。\n"
            f"- 后续变更：{later}\n\n## 决策\n\n1. **甲。** 乙。\n")


def record(front: str | None, line: str | None = "本批勾选：D1", title: str = "# 批次记录：krepi/0.1/F00/T01 批 1") -> str:
    head = f"---\n{front}---\n\n" if front is not None else ""
    criteria = f"{line}\n\n" if line is not None else ""
    return f"{head}{criteria}{title}\n\n- 日期：2026-11-20。\n"


# The value after the ADR backfill (ADR-0042 decision 14); setUp patches it to 2 so that the fixture
# ADR-0001 may stay without front matter.
BACKFILLED_ADR_REQUIRED_FROM = check_metadata.ADR_REQUIRED_FROM

BATCH = "kind: batch\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria_checked: [D1]\n"
ADR_FRONT = "kind: adr\ndate: 2026-11-20\nstatus: accepted\nprojects: [build]\n"
RECORD = "progress/history/krepi/2026-11-20-f00-t01-batch1.md"
START = "progress/history/krepi/2026-11-20-f00-t01-start.md"
START_FRONT = "kind: start\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbaseline: [krepi@1234567, koine@abcdef0]\n"


def start(front: str, title: str = "# 开工记录：krepi/0.1/F00/T01") -> str:
    return record(front, line=None, title=title)


# The rules page: check_metadata.py reads the kinds, keys and values from its tables (koine/0.2/A00/T01 D4). The tests
# copy this repository's page into each temporary repository; RULES is the page without its front matter, for
# repositories without the category table, where a governance page needs none.
RULES_PAGE_TEXT = (Path(__file__).resolve().parents[1] / check_metadata.GUIDE).read_text()
RULES = "".join(RULES_PAGE_TEXT.splitlines(keepends=True)[split_front_matter(RULES_PAGE_TEXT)[1] + 1:])


class Harness(unittest.TestCase):
    """A temporary repository with a stage plan, the System plan archive and ADR-0001; no tests of its own."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.write("plans/krepi-0.1.md", PLAN)
        self.write("archive/plans/archive/system.md", SYSTEM)
        self.write("docs/decisions/0001-first.md", adr(None, 1))
        self.write(check_metadata.GUIDE, RULES)
        for patch in (mock.patch.object(check_metadata, "ADR_REQUIRED_FROM", 2),
                      mock.patch.object(check_metadata, "REQUIRED_FROM", datetime.date(2026, 11, 15)),
                      mock.patch.object(check_metadata, "CONTEXT_FROM", datetime.date(2026, 11, 20))):
            patch.start()
            self.addCleanup(patch.stop)

    def write(self, relative: str, text: str) -> None:
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def run_check(self) -> tuple[list[str], list[str]]:
        texts = {path.resolve(): path.read_text() for path in sorted(self.root.rglob("*.md"))}
        docs = {path: prose(text, path.relative_to(self.root), []) for path, text in texts.items()}
        errors, warnings, _ = validate_metadata(self.root, texts, docs)
        return errors, warnings

    def assertAccepted(self):
        errors, _ = self.run_check()
        self.assertEqual(errors, [])

    def assertRejected(self, fragment: str):
        errors, _ = self.run_check()
        self.assertTrue(any(fragment in error for error in errors), errors)

    def edit_rules(self, old: str, new: str) -> None:
        """Change the copy of the rules page in the temporary repository."""
        path = self.root / check_metadata.GUIDE
        text = path.read_text()
        self.assertIn(old, text)
        path.write_text(text.replace(old, new, 1))


class MetadataChecks(Harness):
    # The block and check-docs.

    def test_documents_skip_atlas_and_node_modules(self):
        # ADR-0054: atlas/ holds the tracker's code and fixtures; node_modules is never a document.
        for relative in ("docs/a.md", "atlas/tests/fixtures/plans/krepi-0.1.md", "atlas/node_modules/x/README.md",
                         "tools/node_modules/y.md", "progress/atlas/b.md"):
            self.write(relative, "# x\n")
        found = [path.relative_to(self.root).as_posix() for path in _check_docs.documents(self.root)]
        self.assertIn("docs/a.md", found)
        self.assertIn("progress/atlas/b.md", found)            # only the top-level atlas/ is excluded
        self.assertFalse([f for f in found if f.startswith("atlas/") or "node_modules" in f], found)

    def test_split_and_blank_keep_line_numbers(self):
        text = "---\nkind: adr\nstatus: accepted\n---\n\n# 标题\n"
        self.assertEqual(split_front_matter(text), (["kind: adr", "status: accepted"], 4))
        self.assertEqual(split_front_matter("# 标题\n---\n"), (None, 0))
        self.assertEqual(split_front_matter("---\nkind: adr\n"), (None, 0))
        blanked = blank_front_matter(text)
        self.assertEqual(blanked.splitlines()[5], "# 标题")
        self.assertEqual(blanked.count("\n"), text.count("\n"))
        body = prose(text + "```\n# 例\n```\n", Path("x.md"), [])
        self.assertEqual(body.splitlines()[:6], ["", "", "", "", "", "# 标题"])
        self.assertNotIn("# 例", body)

    def test_canonical_adrs_may_carry_front_matter_but_not_the_alias(self):
        decisions = {f"{n:04}-d.md": f"# ADR-{n:04}：甲\n" for n in range(1, 8)}
        decisions["0008-kernel-formal-verification.md"] = "---\nkind: adr\n---\n\n# ADR-0008：内核\n"
        decisions["0009-native-runtime-providers.md"] = "---\nkind: adr\n---\n\n# ADR-0009：运行时\n"
        decisions["0008-native-runtime-providers.md"] = DECISION_ALIAS_BODY
        for name, text in decisions.items():
            self.write(f"docs/decisions/{name}", text)
        (self.root / "docs/decisions/0001-first.md").unlink()
        docs = {path.resolve(): prose(path.read_text(), path, []) for path in (self.root / "docs/decisions").glob("*.md")}
        self.assertEqual(validate_decisions(self.root, docs), [])
        alias = (self.root / "docs/decisions/0008-native-runtime-providers.md").resolve()
        docs[alias] = prose("---\nkind: adr\n---\n" + DECISION_ALIAS_BODY, alias, [])
        self.assertEqual(len(validate_decisions(self.root, docs)), 1)

    def test_block_position(self):
        for text, fragment in (("---\nkind: adr\n", "unclosed front matter"),
                               ("﻿---\nkind: adr\n---\n\n# 甲\n", "byte-order mark"),
                               ("\n---\nkind: adr\n---\n\n# 甲\n", "nothing precedes it")):
            with self.subTest(fragment=fragment):
                self.write("docs/decisions/0002-second.md", text)
                self.assertRejected(fragment)

    def test_layout_after_the_block(self):
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT).replace("---\n\n# ADR", "---\n# ADR"))
        self.assertRejected("followed by an empty line and the title")

    def test_restricted_syntax(self):
        cases = (
            ("# 注释\n", "YAML comment"),
            ("note: \"$x$\"\n", "dollar sign"),
            ("note: \"`x`\"\n", "backtick"),
            ("note: \"[a](b.md)\"\n", "Markdown link"),
            ("note: 'x'\n", "double quotes"),
            ("note: |\n  x\n", "block scalars"),
            ("a: &x y\nb: *x\n", "YAML anchor"),
            ("nested:\n  a: b\n", "nested block mappings"),
            ("note: 中文\n", "not an ASCII token"),
            ("note: two words\n", "not an ASCII token"),
            ("status: accepted\n", "duplicate key"),
            ("Bad-Key: x\n", "snake_case"),
            ("note: [a\n", "not valid YAML"),
        )
        for extra, fragment in cases:
            with self.subTest(fragment=fragment):
                self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + extra))
                self.assertRejected(fragment)
        self.write("docs/decisions/0002-second.md", "---\n- a\n- b\n---\n\n# ADR-0002：乙\n")
        self.assertRejected("must be a mapping")

    def test_error_lines_are_file_lines(self):
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + "# 注释\n"))
        errors, _ = self.run_check()
        self.assertIn("docs/decisions/0002-second.md:6: front matter contains a YAML comment", errors)

    def test_missing_pyyaml_names_the_install_command(self):
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT))
        with mock.patch.object(check_metadata, "yaml", None):
            self.assertRejected(check_metadata.INSTALL)

    # ADRs.

    def test_valid_adr(self):
        self.write("docs/decisions/0002-second.md", adr(
            ADR_FRONT + "relations:\n  - {type: supplements, adr: ADR-0001, part: \"决策 1\"}\n"
            "delivers: [krepi/0.1/F00/T01#D2]\nconcludes: [OD-K03]\nbasis: [plans/krepi-0.1.md]\n"))
        self.assertAccepted()

    def test_adr_required_from_its_number(self):
        self.write("docs/decisions/0002-second.md", adr(None))
        self.assertRejected("docs/decisions/0002-second.md:1: missing front matter")
        (self.root / "docs/decisions/0002-second.md").unlink()
        self.assertAccepted()

    def test_every_numbered_adr_requires_front_matter_after_the_backfill(self):
        self.write("docs/decisions/0008-native-runtime-providers.md", DECISION_ALIAS_BODY)
        with mock.patch.object(check_metadata, "ADR_REQUIRED_FROM", BACKFILLED_ADR_REQUIRED_FROM):
            self.assertRejected("docs/decisions/0001-first.md:1: missing front matter")
            self.write("docs/decisions/0001-first.md", adr(ADR_FRONT, 1))
            self.assertAccepted()

    def test_adr_fields(self):
        cases = (
            (ADR_FRONT.replace("2026-11-20", "2026-11-21"), "differs from the 日期 bullet"),
            (ADR_FRONT.replace("2026-11-20", "\"2026-11-20\""), "unquoted date"),
            (ADR_FRONT.replace("accepted", "adopted"), "'adopted' is not one of"),
            (ADR_FRONT.replace("[build]", "[krepi, gui]"), "'gui' is not one of"),
            (ADR_FRONT.replace("status: accepted\n", ""), "missing keys for kind adr: status"),
            (ADR_FRONT + "title: \"甲\"\n", "unknown keys for kind adr: title"),
            (ADR_FRONT.replace("kind: adr\n", ""), "front matter has no kind"),
            (ADR_FRONT.replace("kind: adr", "kind: batch"), "kind 'batch' is not used here"),
            (ADR_FRONT + "relations:\n  - {type: revises, adr: ADR-0009}\n", "ADR-0009 does not exist"),
            (ADR_FRONT + "relations:\n  - {type: revises, adr: ADR-0002}\n", "does not relate to itself"),
            (ADR_FRONT + "relations:\n  - {type: amends, adr: ADR-0001}\n", "'amends' is not a relation type"),
            (ADR_FRONT + "relations:\n  - {type: revises, adr: ADR-0001, what: x}\n", "unknown keys what"),
            (ADR_FRONT + "relations:\n  - {type: revises}\n", "each entry has type and adr"),
            (ADR_FRONT + "delivers: [krepi/0.1/F00#D1]\n", "is a milestone, not a task"),
            (ADR_FRONT + "delivers: [krepi/0.1/F00/T01#X1]\n", "is not a criterion reference"),
            (ADR_FRONT + "concludes: [OD-1]\n", "not an owner-decision ID"),
            (ADR_FRONT + "basis: [plans/missing.md]\n", "is not an existing file"),
            (ADR_FRONT + "basis: []\n", "basis is empty"),
            (ADR_FRONT + "projects: [krepi]\n", "duplicate key"),
        )
        for front, fragment in cases:
            with self.subTest(fragment=fragment):
                self.write("docs/decisions/0002-second.md", adr(front))
                self.assertRejected(fragment)

    def test_later_change_note(self):
        # An error since the ADR backfill; a warning before it.
        self.write("docs/decisions/0002-second.md", adr(
            ADR_FRONT + "relations:\n  - {type: revises, adr: ADR-0001, part: \"决策 1\"}\n"))
        self.assertRejected("ADR-0001 has no 后续变更 note naming ADR-0002 (revises); add the note")
        with mock.patch.object(check_metadata, "LATER_CHANGE_ERRORS", False):
            errors, warnings = self.run_check()
            self.assertEqual(errors, [])
            self.assertEqual(len(warnings), 1)
            self.assertIn("ADR-0001 has no 后续变更 note naming ADR-0002", warnings[0])
        for kind in ("reinterprets", "supersedes", "partially-supersedes"):
            with self.subTest(kind=kind):
                self.write("docs/decisions/0002-second.md", adr(
                    ADR_FRONT + f"relations:\n  - {{type: {kind}, adr: ADR-0001}}\n"))
                self.assertRejected(f"ADR-0001 has no 后续变更 note naming ADR-0002 ({kind})")
        self.write("docs/decisions/0002-second.md", adr(
            ADR_FRONT + "relations:\n  - {type: supplements, adr: ADR-0001}\n"))
        self.assertAccepted()
        self.write("docs/decisions/0002-second.md", adr(
            ADR_FRONT + "relations:\n  - {type: revises, adr: ADR-0001, part: \"决策 1\"}\n"))
        self.write("docs/decisions/0001-first.md", adr(None, 1, later="2026-11-20 ADR-0002 修订决策 1。"))
        self.assertEqual(self.run_check(), ([], []))

    # History records.

    def test_valid_batch_record(self):
        self.write(RECORD, record(BATCH.replace("[D1]", "[D1, D2, D4]") +
                                  "criteria_progress: {D3: \"8/16\"}\nprs: [krepi#43, casxi-build#319]\n"
                                  "merges: [krepi@7b131a5]\nartifacts: [krepi@7b131a5:docs/security.md, "
                                  "plans/krepi-0.1.md]\nadrs: [ADR-0001]\nfindings: [KD-65]\nresolves: [KD-60, OD-K03]\n",
                                  line="本批勾选：D1–D2、D4（另见下文）"))
        self.assertAccepted()

    def test_koine_records_and_prefixes(self):
        # koine (ADR-0054): its own history directory and project key, findings DD- and owner decisions OD-D.
        self.write("plans/koine-0.1.md", "# koine 0.1\n\n| ID | 名称 | 退出 |\n| --- | --- | --- |\n"
                   "| koine/0.1/G00 | 文档模型 | 全部 COMPLETE |\n\n"
                   "| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n"
                   "| koine/0.1/G00/T00 | 甲 | — | D1 | — | S |\n")
        self.write("progress/history/koine/2026-11-20-founding.md",
                   "---\nkind: founding\ndate: 2026-11-20\nprojects: [koine]\n---\n\n# koine 立项\n")
        self.write("progress/history/koine/2026-11-20-g00-t00-batch1.md", record(
            "kind: batch\ndate: 2026-11-20\ntask: koine/0.1/G00/T00\nbatch: 1\ncriteria_checked: [D1]\n"
            "findings: [DD-01]\nresolves: [OD-D01]\nprs: [\"koine#470\"]\nmerges: [koine@0123abc]\n",
            title="# 批次记录：koine/0.1/G00/T00 批 1"))
        self.assertAccepted()
        self.write("progress/history/koine/2026-11-20-g00-t00-batch1.md", record(
            "kind: batch\ndate: 2026-11-20\ntask: koine/0.1/G00/T01\nbatch: 1\ncriteria_checked: [D1]\n",
            title="# 批次记录：koine/0.1/G00/T01 批 1"))
        self.assertRejected("undefined koine stage ID koine/0.1/G00/T01")
        # koine is this repository under its new name: an unpinned koine:path is written as a path.
        self.write("progress/history/koine/2026-11-20-g00-t00-batch1.md", record(
            "kind: batch\ndate: 2026-11-20\ntask: koine/0.1/G00/T00\nbatch: 1\ncriteria_checked: [D1]\n"
            "artifacts: [\"koine:plans/koine-0.1.md\"]\n", title="# 批次记录：koine/0.1/G00/T00 批 1"))
        self.assertRejected("write files of this repository as repository paths")

    def test_owner_decision_ids_take_two_or_three_digits(self):
        # OD-D108: owner-decision IDs take 2–3 digits, as finding IDs do; OD-D104 is one ID, not OD-D10 and 4.
        self.write(RECORD, record(BATCH + "resolves: [OD-D99, OD-D104, OD-K03, OD-108, DD-160]\n"))
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + "concludes: [OD-D104, OD-D99]\n"))
        self.assertAccepted()
        for value in ("OD-D1000", "OD-D1", "OD-X104"):
            with self.subTest(value=value):
                self.write(RECORD, record(BATCH + f"resolves: [{value}]\n"))
                self.assertRejected(f"resolves: '{value}' is neither a finding nor an owner-decision ID")
        self.write(RECORD, record(BATCH))
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + "concludes: [OD-D1000]\n"))
        self.assertRejected("concludes: 'OD-D1000' is not an owner-decision ID")

    def test_criteria_line(self):
        cases = (
            (record(BATCH, line="本批勾选：D2"), "the criteria line ticks D2 but criteria_checked is ['D1']"),
            (record(BATCH, line=None), "an empty line, the criteria line, an empty line and the title"),
            (record(BATCH, line="本批完成 D1"), "the first line after the front matter is the criteria line"),
            (record(BATCH, line="本批勾选：D3–D1"), "invalid criteria range D3–D1"),
            (record(BATCH + "criteria_unchecked: 1\n"), "exactly one of criteria_checked and criteria_unchecked"),
            (record(BATCH.replace("criteria_checked: [D1]\n", "criteria_unchecked: 3\n"), line="本批未勾选（第 2 次）"),
             "criteria_unchecked is 3"),
            (record(BATCH.replace("criteria_checked: [D1]\n", "")), "exactly one of criteria_checked"),
            (record(BATCH.replace("[D1]", "[1]")), "criteria_checked: 1 is not a criterion key"),
        )
        for text, fragment in cases:
            with self.subTest(fragment=fragment):
                self.write(RECORD, text)
                self.assertRejected(fragment)
        self.write(RECORD, record(BATCH.replace("criteria_checked: [D1]\n", "criteria_unchecked: 2\n"),
                                  line="本批未勾选（第 2 次）"))
        self.assertAccepted()

    def test_record_fields(self):
        cases = (
            (BATCH.replace("date: 2026-11-20", "date: 2026-11-19"), "date must be the file name's date 2026-11-20"),
            (BATCH + "date_end: 2026-11-20\n", "date_end is later than date"),
            (BATCH.replace("batch: 1", "batch: 0"), "batch must be a positive integer"),
            (BATCH.replace("krepi/0.1/F00/T01", "krepi/0.1/F09/T00"), "undefined krepi stage ID krepi/0.1/F09/T00"),
            (BATCH + "prs: [\"#43\"]\n", "not a PR reference"),
            (BATCH + "prs: [krepi#43, krepi#43]\n", "lists 'krepi#43' twice"),
            (BATCH + "merges: [build@7b131a5]\n", "not a commit reference"),
            (BATCH + "artifacts: [plans/missing.md]\n", "neither repo@sha:path"),
            (BATCH + "artifacts: [casxi-build:plans/krepi-0.1.md]\n", "write files of this repository as repository paths"),
            (BATCH + "findings: [KD-1]\n", "not a finding ID"),
            (BATCH + "resolves: [X-01]\n", "neither a finding nor an owner-decision ID"),
            (BATCH + "criteria_progress: {D3: \"9/8\"}\n", "k at most n"),
            (BATCH + "denominators: {D3: 8}\n", "unknown keys for kind batch: denominators"),
            (BATCH.replace("kind: batch", "kind: maintenance"), "kind 'maintenance' is not used here"),
        )
        for front, fragment in cases:
            with self.subTest(fragment=fragment):
                self.write(RECORD, record(front))
                self.assertRejected(fragment)

    def test_history_references(self):
        front = "kind: plan-change\ndate: 2026-11-20\ntasks: [krepi/0.1/F00/T02, krepi/0.1/F00, system/M05/T05, cas/0.5/F00/T00, kyma/0.1/E00/T00]\n"
        self.write("progress/history/krepi/2026-11-20-plan-change.md", record(front, line=None, title="# 计划变更"))
        self.assertAccepted()
        self.write("progress/history/krepi/2026-11-20-plan-change.md",
                   record(front.replace("system/M05/T05", "system/M05/T09"), line=None, title="# 计划变更"))
        self.assertRejected("undefined archived System ID system/M05/T09")

    def test_other_kinds(self):
        cases = (
            ("progress/history/krepi/2026-11-20-f00-t01-start.md",
             "kind: start\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbaseline: [krepi@7b131a5, casxi-build@c7bdb98]\n"
             "denominators: {D3: 16}\n", None),
            ("progress/history/krepi/2026-11-20-f00-t01-close.md", BATCH + "closes: true\n", "本批勾选：D1"),
            ("progress/history/kyto/2026-11-20-e00-owner-pause.md",
             "kind: owner-pause\ndate: 2026-11-20\ntasks: [krepi/0.1/F00/T01]\n", None),
            ("progress/history/kalyx/2026-11-20-v0.1.0-checkpoint.md",
             "kind: checkpoint\ndate: 2026-11-20\ntag: kalyx@v0.1.0\ncommit: kalyx@0cd7971\n", None),
            ("progress/history/kyto/2026-11-20-cm5-arrival.md",
             "kind: sample\ndate: 2026-11-20\nsample: \"CM5 8GB\"\nevent: arrived\n", None),
            ("progress/history/maintenance/2026-11-20-x.md", "kind: maintenance\ndate: 2026-11-20\nadrs: [ADR-0001]\n", None),
            ("progress/history/kosmo/2026-11-20-founding.md", "kind: founding\ndate: 2026-11-20\nprojects: [kosmo]\n", None),
        )
        for relative, front, line in cases:
            with self.subTest(relative=relative):
                if "close" in relative:
                    front = front.replace("kind: batch", "kind: close")
                self.write(relative, record(front, line=line, title="# 记录"))
                self.assertAccepted()
                (self.root / relative).unlink()
        self.write("progress/history/krepi/2026-11-20-f00-t01-close.md", record(BATCH.replace("kind: batch", "kind: close")))
        self.assertRejected("missing keys for kind close: closes")

    def test_every_dated_record_requires_front_matter(self):
        # Since the record backfill, whatever the date and in every directory of RECORD_DIRS.
        for relative in ("progress/history/krepi/2026-11-15-new.md", "progress/history/krepi/2026-11-14-old.md",
                         "progress/history/kyma/2026-11-08-founding.md", "progress/history/maintenance/2026-10-09-x.md"):
            with self.subTest(relative=relative):
                self.write(relative, record(None, line=None, title="# 记录"))
                self.assertRejected(f"{relative}:1: missing front matter")
                (self.root / relative).unlink()
        self.write("progress/history/krepi/ledger.md", "# 台账\n")
        self.write("progress/history/system/2026-10-12-x.md", "# System 的记录\n")
        self.assertAccepted()

    def test_legacy_unchecked_line_only_in_backfilled_records(self):
        front = "kind: batch\ndate: 2026-11-10\ntask: krepi/0.1/F00/T01\nbatch: 2\ncriteria_unchecked: 1\n"
        self.write("progress/history/krepi/2026-11-10-f00-t01-batch2.md", record(front, line="本批未勾选判据。"))
        self.assertAccepted()
        self.write(RECORD, record(front.replace("2026-11-10", "2026-11-20"), line="本批未勾选判据。"))
        self.assertRejected("the first line after the front matter is the criteria line")

    def test_legacy_stop_record_may_say_none_in_its_header_bullet(self):
        front = "kind: stop\ndate: 2026-11-10\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria_unchecked: 1\n"
        title = "# 停止记录：krepi/0.1/F00/T01 批 1\n\n- 日期：2026-11-10。\n"
        relative = "progress/history/krepi/2026-11-10-f00-t01-stop.md"
        self.write(relative, f"---\n{front}---\n\n{title}- 已勾选判据：无。批 1 的实现没有提交。\n- 剩余判据：D1。\n")
        self.assertAccepted()
        self.write(relative, f"---\n{front.replace('criteria_unchecked: 1', 'criteria_checked: [D1]')}---\n\n"
                             f"{title}- 已勾选判据：无。\n")
        self.assertRejected("the 已勾选判据：无 bullet stands for the criteria line only with criteria_unchecked")
        cases = (
            # Written under ADR-0042 (dated REQUIRED_FROM or later): the criteria line is required.
            ("progress/history/krepi/2026-11-20-f00-t01-stop.md", front.replace("2026-11-10", "2026-11-20"),
             "- 已勾选判据：无。"),
            # The bullet must say 无.
            (relative, front, "- 已勾选判据：D1。"),
            (relative, front, "- 已勾选判据：无关"),
            # Only stop records.
            ("progress/history/krepi/2026-11-10-f00-t01-batch1.md", front.replace("kind: stop", "kind: batch"),
             "- 已勾选判据：无。"),
        )
        for path, block, bullet in cases:
            with self.subTest(path=path, bullet=bullet):
                (self.root / relative).unlink(missing_ok=True)
                self.write(path, f"---\n{block}---\n\n{title}{bullet}\n")
                self.assertRejected("an empty line, the criteria line, an empty line and the title")
                (self.root / path).unlink()
        self.write(relative, record(front, line="本批未勾选（第 1 次）", title=title + "- 已勾选判据：无。"))
        self.assertAccepted()

    def test_plan_change_tasks_only_when_task_rows_change(self):
        relative = "progress/history/kalyx/2026-11-20-release-each-tag.md"
        self.write(relative, record("kind: plan-change\ndate: 2026-11-20\n", line=None, title="# 计划变更"))
        self.assertAccepted()
        self.write(relative, record("kind: plan-change\ndate: 2026-11-20\ntasks: [krepi/0.1/F09/T00]\n", line=None,
                                    title="# 计划变更"))
        self.assertRejected("undefined krepi stage ID krepi/0.1/F09/T00")
        self.write("progress/history/kyto/2026-11-20-e00-owner-pause.md",
                   record("kind: owner-pause\ndate: 2026-11-20\n", line=None, title="# 暂停"))
        self.assertRejected("missing keys for kind owner-pause: tasks")

    def test_a_task_on_a_milestone_page_is_defined(self):
        # A stage split by milestone defines its tasks on its milestone pages (ADR-0066; DD-176).
        relative = "progress/history/kalyx/2026-11-20-release-each-tag.md"
        self.write(relative, record("kind: plan-change\ndate: 2026-11-20\ntasks: [krepi/0.1/F09/T00]\n", line=None,
                                    title="# 计划变更"))
        self.assertRejected("undefined krepi stage ID krepi/0.1/F09/T00")
        self.write("plans/krepi-0.1-f09.md", "# krepi/0.1/F09 补充\n\n| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n"
                   "| --- | --- | --- | --- | --- | --- |\n| krepi/0.1/F09/T00 | 补充 | — | D1：甲 | — | S |\n")
        self.assertAccepted()

    def test_plan_change_reopens_checked_criteria(self):
        task = "krepi/0.1/F00/T01"
        batch = "kind: batch\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbatch: {n}\ncriteria_checked: [{keys}]\n"
        self.write("progress/history/krepi/2026-11-20-f00-t01-batch1.md",
                   record(batch.format(n=1, keys="D1, D2"), line="本批勾选：D1、D2"))
        change = "progress/history/krepi/2026-11-20-f00-t01-plan-change.md"

        def reopen(entries: str, tasks: str = task) -> None:
            front = f"kind: plan-change\ndate: 2026-11-20\ntasks: [{tasks}]\ncriteria_reopened:\n{entries}"
            self.write(change, record(front, line=None, title="# 计划变更"))

        reopen(f"  - {{task: {task}, after_batch: 1, criteria: [D1]}}\n")
        self.assertAccepted()
        for entries, tasks, fragment in (
            (f"  - {{task: {task}, after_batch: 1, criteria: [D3]}}\n", task,
             f"no record of {task} up to batch 1 checked D3"),
            (f"  - {{task: {task}, after_batch: 2, criteria: [D1]}}\n", task, f"{task} has no batch 2 record"),
            (f"  - {{task: {task}, after_batch: 1, criteria: [D1]}}\n", "krepi/0.1/F00/T00",
             f"{task} is not one of tasks"),
            (f"  - {{task: {task}, criteria: [D1]}}\n", task, "needs exactly the keys"),
            (f"  - {{task: {task}, after_batch: 1, criteria: [D1, D1]}}\n", task, "distinct criterion keys"),
            (f"  - {{task: {task}, after_batch: 0, criteria: [D1]}}\n", task, "after_batch must be a positive integer"),
            (f"  - {{task: {task}, after_batch: 1, criteria: [X1]}}\n", task, "distinct criterion keys"),
            ("  []\n", task, "criteria_reopened must be a non-empty list"),
            ("  - {task: krepi/0.1/F00, after_batch: 1, criteria: [D1]}\n", "krepi/0.1/F00", "is a milestone, not a task"),
        ):
            with self.subTest(fragment=fragment):
                reopen(entries, tasks)
                self.assertRejected(fragment)
        # Only records up to after_batch count as having checked it; decision records tick criteria too.
        decision = "progress/history/krepi/2026-11-20-f00-t01-decision.md"
        self.write(decision, record(batch.format(n=2, keys="D3").replace("kind: batch", "kind: decision"),
                                    line="本批勾选：D3"))
        reopen(f"  - {{task: {task}, after_batch: 1, criteria: [D3]}}\n")
        self.assertRejected(f"no record of {task} up to batch 1 checked D3")
        reopen(f"  - {{task: {task}, after_batch: 2, criteria: [D3]}}\n")
        self.assertAccepted()
        (self.root / decision).unlink()
        # Once the task closes, the reopened criterion must have been checked again by a later batch.
        reopen(f"  - {{task: {task}, after_batch: 1, criteria: [D1]}}\n")
        close = "progress/history/krepi/2026-11-20-f00-t01-close.md"
        self.write(close, record(batch.format(n=2, keys="D3, D4").replace("kind: batch", "kind: close") + "closes: true\n",
                                 line="本批勾选：D3、D4"))
        self.assertRejected(f"{task} is closed, but D1, reopened after batch 1, was not checked again")
        self.write(close, record(batch.format(n=2, keys="D1, D3, D4").replace("kind: batch", "kind: close") + "closes: true\n",
                                 line="本批勾选：D1、D3、D4"))
        self.assertAccepted()

    # The context key of start records (ADR-0056; M1–M14 of docs/proposals/koine-context-ownership.md, adjusted
    # to the owner's answers: the key is left out when nothing is listed, and start records dated before
    # CONTEXT_FROM do not carry it).

    def write_start(self, entries: str, relative: str = START, front: str = START_FRONT) -> None:
        self.write(relative, start(front.replace("date: 2026-11-20", f"date: {relative.split('/')[-1][:10]}")
                                   + entries))

    def test_context_entries(self):
        # M1: both kinds of entries, atlas/ paths of this repository, quoted Chinese and plain English anchors.
        self.write("atlas/extractor/join.ts", "export {};\n")
        self.write_start('context:\n  - plans/krepi-0.1.md\n  - "plans/krepi-0.1.md#取消的任务"\n'
                         '  - atlas/extractor/join.ts\n  - krepi@1234567:docs/formal-verification.md#test-vectors\n'
                         '  - krepi@1234567:src/lib.rs\n')
        self.assertAccepted()

    def test_context_is_optional_from_its_date_and_absent_before(self):
        before = "progress/history/krepi/2026-11-19-f00-t01-start.md"
        # M2: a start record dated before CONTEXT_FROM was written without the key and is not backfilled.
        self.write_start("", relative=before)
        self.assertAccepted()
        self.write_start("context: [plans/krepi-0.1.md]\n", relative=before)
        self.assertRejected(f"{before}:1: context is used in start records dated 2026-11-20 or later")
        (self.root / before).unlink()
        # M3: from CONTEXT_FROM on the key is left out when nothing is listed.
        self.write_start("")
        self.assertAccepted()
        self.write_start("context: [plans/krepi-0.1.md]\n")
        self.assertAccepted()

    def test_record_size_from_its_date(self):
        # ADR-0073 decisions 1 and 2: from SIZE_FROM on the whole file counts (UTF-8, front matter included); more than
        # 8 KiB is a warning, more than 16 KiB an error; records dated earlier are not measured.
        def sized(size: int) -> str:
            text = record(BATCH)
            pad = size - len(text.encode("utf-8"))
            return text + "甲" * (pad // 3) + "x" * (pad % 3)
        cases = ((8192, None), (8193, "warning"), (16384, "warning"), (16385, "error"))
        with mock.patch.object(check_metadata, "SIZE_FROM", datetime.date(2026, 11, 20)):
            for size, outcome in cases:
                with self.subTest(size=size):
                    text = sized(size)
                    self.assertEqual(len(text.encode("utf-8")), size)
                    self.write(RECORD, text)
                    errors, warnings = self.run_check()
                    remedy = ("write one line of evidence per criterion, move long tables and frozen lists to a data "
                              "file under progress/data/ and leave run details to the PR (TS-19, ADR-0073; "
                              "docs/governance/metadata.md#历史记录)")
                    self.assertEqual([e for e in errors if "bytes" in e],
                                     [f"{RECORD}: the record has {size} bytes, more than 16384 (16 KiB); {remedy}"]
                                     if outcome == "error" else [])
                    self.assertEqual(warnings, [f"{RECORD}: the record has {size} bytes, more than 8192 (8 KiB); "
                                                f"{remedy}"] if outcome == "warning" else [])
        with mock.patch.object(check_metadata, "SIZE_FROM", datetime.date(2026, 11, 21)):
            self.write(RECORD, sized(40000))
            errors, warnings = self.run_check()
            self.assertEqual((errors, warnings), ([], []))
        # Templates and ADRs are not records and are not measured.
        (self.root / RECORD).unlink()
        with mock.patch.object(check_metadata, "SIZE_FROM", datetime.date(2000, 1, 1)):
            self.write("templates/batch-record.md", "---\nkind: batch\ndate: \"待填写\"\ntask: \"待填写\"\nbatch: \"待填写\"\n"
                       "criteria_checked: [\"待填写\"]\n---\n\n本批勾选：待填写\n\n# 批次记录\n\n" + "甲" * 6000 + "\n")
            self.write("docs/decisions/0002-second.md", adr(ADR_FRONT) + "乙" * 6000 + "\n")
            errors, warnings = self.run_check()
            self.assertEqual(([e for e in errors if "bytes" in e], warnings), ([], []))

    def test_size_and_severity_take_effect_on_the_same_day(self):
        # ADR-0073 decision 2: both constants are the day after the merge and change together.
        import check_krepi_stages
        self.assertEqual(check_metadata.SIZE_FROM, check_krepi_stages.SEVERITY_FROM)

    def test_context_only_in_start_records(self):
        # M4
        self.write(RECORD, record(BATCH + "context: [plans/krepi-0.1.md]\n"))
        self.assertRejected("unknown keys for kind batch: context")

    def test_context_entries_are_strings_in_a_non_empty_list(self):
        # M5 and M12.
        for entries, fragment in (("context: []\n", "context is empty; a key without content is left out"),
                                  ("context: plans/krepi-0.1.md\n", "context must be a list"),
                                  ("context: [{a: b}]\n", "{'a': 'b'} is not a context entry"),
                                  ("context: [12]\n", "12 is not a context entry"),
                                  ("context: [plans/krepi-0.1.md, plans/krepi-0.1.md]\n",
                                   "context lists 'plans/krepi-0.1.md' twice")):
            with self.subTest(entries=entries):
                self.write_start(entries)
                self.assertRejected(fragment)

    def test_context_paths_of_this_repository(self):
        # M6: the file exists, at its path or moved into the archive directory under its original path.
        self.write_start("context: [plans/missing.md]\n")
        self.assertRejected("context: 'plans/missing.md' is not an existing file of this repository")
        self.write_start("context: [plans/archive/kyma.md]\n")
        self.assertRejected("'plans/archive/kyma.md' is not an existing file")
        self.write("archive/plans/archive/kyma.md", "# kyma 计划归档\n")
        self.assertAccepted()
        # M7: inside the repository, a file rather than a directory.
        for entry, fragment in (("/Volumes/x.md", "is not a path inside this repository"),
                                ("../x.md", "is not a path inside this repository"),
                                ("plans/", "names a directory")):
            with self.subTest(entry=entry):
                self.write_start(f"context: [{entry}]\n")
                self.assertRejected(f"context: '{entry}' {fragment}")
        # M8: this repository's files are not pinned to a commit.
        for entry in ("koine@abcdef0:plans/krepi-0.1.md", "casxi-build@1234567:plans/krepi-0.1.md"):
            with self.subTest(entry=entry):
                self.write_start(f"context: [{entry}]\n")
                self.assertRejected("write files of this repository as repository paths")

    def test_context_files_of_other_repositories(self):
        # M9: repo@commit:path with a known repository key and a commit of baseline.
        for entry, fragment in (("krepi:docs/x.md", "write another repository's file as repo@commit:path"),
                                ("krepi@abcdef0:docs/x.md", "krepi@abcdef0 is not one of baseline"),
                                ("krepi@12345:docs/x.md", "the commit is 7–40 lowercase hexadecimal digits"),
                                ("kalyx@1234567:docs/x.md", "kalyx@1234567 is not one of baseline"),
                                ("atlasx@1234567:docs/x.md", "atlasx is not a repository key")):
            with self.subTest(entry=entry):
                self.write_start(f"context: [{entry}]\n")
                self.assertRejected(fragment)

    def test_context_anchors_and_lines(self):
        # M10: an anchor is non-empty, without spaces, and follows a Markdown file only.
        for entry, fragment in (("plans/krepi-0.1.md#", "the anchor after # is a heading anchor without spaces"),
                                ('"plans/krepi-0.1.md#a b"', "the anchor after # is a heading anchor without spaces"),
                                ("krepi@1234567:src/lib.rs#x", "anchors are used only with Markdown files"),
                                ("requirements.txt#x", "anchors are used only with Markdown files")):
            with self.subTest(entry=entry):
                self.write("requirements.txt", "PyYAML==6.0.3\n")
                self.write_start(f"context: [{entry}]\n")
                self.assertRejected(fragment)

    def test_context_lines(self):
        # M11, as ADR-0070 decision 4 revises it (OD-D93, (a)): an entry may name lines instead of a section; this
        # repository's file is then pinned to the commit of baseline, koine@commit:path:lines.
        for entry in ("krepi@1234567:src/lib.rs:10", "krepi@1234567:src/lib.rs:10-12", '"krepi@1234567:src/lib.rs:10–12"',
                      "koine@abcdef0:plans/krepi-0.1.md:12", '"koine@abcdef0:plans/krepi-0.1.md:3–9"'):
            with self.subTest(entry=entry):
                self.write_start(f"context: [{entry}]\n")
                self.assertAccepted()
        for entry, fragment in (
                ("plans/krepi-0.1.md:12", "write lines of this repository's file as koine@commit:path:lines"),
                ("koine:plans/krepi-0.1.md:12", "write lines of this repository's file as koine@commit:path:lines"),
                ("koine@1234567:plans/krepi-0.1.md:12", "koine@1234567 is not one of baseline"),
                ("casxi-build@abcdef0:plans/krepi-0.1.md:12", "casxi-build@abcdef0 is not one of baseline"),
                ("koine@abcdef0:plans/missing.md:12", "plans/missing.md is not an existing file of this repository"),
                ("koine@abcdef0:plans/krepi-0.1.md", "pin a commit only to name lines"),
                ("krepi:src/lib.rs:10", "write another repository's file as repo@commit:path"),
                ('"krepi@1234567:docs/x.md:10#a"', "an entry names lines or a section, not both"),
                ('"koine@abcdef0:plans/krepi-0.1.md:12#取消的任务"', "an entry names lines or a section, not both"),
                ("krepi@1234567:src/lib.rs:12-10", "the lines are a line number or an ascending range"),
                ("krepi@1234567:src/lib.rs:0", "the lines are a line number or an ascending range")):
            with self.subTest(entry=entry):
                self.write_start(f"context: [{entry}]\n")
                self.assertRejected(fragment)

    def test_context_limit(self):
        # M13: at most 20 entries (ADR-0056 decision 5).
        entries = [f"krepi@1234567:docs/f{number}.md" for number in range(20)]
        self.write_start(f"context: [{', '.join(entries)}]\n")
        self.assertAccepted()
        self.write_start(f"context: [{', '.join(entries + ['krepi@1234567:docs/extra.md'])}]\n")
        self.assertRejected("context lists 21 entries; at most 20")

    def test_template_context_is_a_placeholder(self):
        # M14
        placeholder = 'kind: start\ndate: "待填写"\ntask: "待填写"\nbaseline: ["待填写"]\ndenominators: {Dk: "待填写"}\n'
        self.write("templates/task-start.md", start(placeholder + 'context: ["待填写"]\n', title="# 开工记录"))
        self.assertAccepted()
        for entry, fragment in (("plans/krepi-0.1.md", "context: template values are placeholders, not paths"),
                                ("README.md", "context: template values are placeholders, not paths"),
                                ("krepi@1234567:docs/x.md", "not concrete identifiers")):
            with self.subTest(entry=entry):
                self.write("templates/task-start.md", start(placeholder + f"context: [{entry}]\n", title="# 开工记录"))
                self.assertRejected(fragment)

    def test_the_start_template_of_this_repository_is_valid(self):
        # The committed template carries the context placeholder (ADR-0056 decision 20).
        template = Path(__file__).resolve().parents[1] / "templates/task-start.md"
        self.write("templates/task-start.md", template.read_text())
        self.assertAccepted()

    # Places, proposals and templates.

    def test_front_matter_only_where_allowed(self):
        for relative in ("plans/kyto.md", "progress/projects/krepi-0.1.md", "docs/research/x.md",
                         "docs/proposals/cas-x.md", "progress/history/system/2026-11-20-x.md",
                         "templates/cas-proposal-record.md", "docs/decisions/0008-native-runtime-providers.md"):
            with self.subTest(relative=relative):
                self.write(relative, "---\nkind: maintenance\ndate: 2026-11-20\n---\n\n# 甲\n")
                self.assertRejected(f"{relative}:1:")
                (self.root / relative).unlink()

    def test_proposals(self):
        # Every proposal except the frozen cas-*.md records needs front matter since the proposal backfill.
        self.write("docs/proposals/cas-x.md", "# CAS 提案记录\n")
        self.assertAccepted()
        self.write("docs/proposals/new.md", "# 新提案\n")
        self.assertRejected("docs/proposals/new.md:1: missing front matter")
        good = "kind: proposal\nid: SYS-WAIT-001\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria: [D1, D2]\nstatus: decided\ndecided_by: [ADR-0001]\n"
        self.write("docs/proposals/new.md", f"---\n{good}---\n\n# 新提案\n")
        self.assertAccepted()
        for front, fragment in ((good.replace("decided_by: [ADR-0001]\n", ""), "names the ADRs in decided_by"),
                                (good.replace("status: decided", "status: open"), "only for decided or superseded"),
                                (good.replace("task: krepi/0.1/F00/T01\n", ""), "only with task"),
                                (good.replace("SYS-WAIT-001", "WAIT-1"), "not a stable proposal ID")):
            with self.subTest(fragment=fragment):
                self.write("docs/proposals/new.md", f"---\n{front}---\n\n# 新提案\n")
                self.assertRejected(fragment)

    def test_templates(self):
        self.write("templates/cas-proposal-record.md", "# CAS 提案记录模板\n")
        self.write("templates/step-record.md", "# 步骤记录\n")
        self.assertRejected("templates/step-record.md:1: missing front matter")
        placeholder = "kind: batch\ndate: \"待填写\"\ntask: \"待填写\"\nbatch: \"待填写\"\ncriteria_checked: [\"待填写\"]\ncriteria_unchecked: \"待填写\"\nprs: []\n"
        self.write("templates/step-record.md", record(placeholder, line="本批勾选：待填写", title="# 批次记录"))
        self.assertAccepted()
        for front, fragment in ((placeholder.replace("\"待填写\"\nbatch", "krepi/0.1/F00/T01\nbatch"), "krepi/0.1/F00/T01"),
                                (placeholder.replace("date: \"待填写\"", "date: 2026-11-20"), "'2026-11-20'"),
                                (placeholder + "adrs: [ADR-0001]\n", "'ADR-0001'"),
                                (placeholder.replace("prs: []", "prs: [krepi#4]"), "'krepi#4'"),
                                (placeholder + "findings: [KD-65]\n", "'KD-65'"),
                                (placeholder.replace("task: \"待填写\"\n", ""), "missing keys for kind batch: task"),
                                (placeholder.replace("kind: batch", "kind: memo"), "kind 'memo' is not used here")):
            with self.subTest(fragment=fragment):
                self.write("templates/step-record.md", record(front, line="本批勾选：待填写", title="# 批次记录"))
                self.assertRejected(fragment)
        self.write("templates/step-record.md", record(placeholder, line="判据：待填写", title="# 批次记录"))
        self.assertRejected("the criteria line starts with 本批勾选： or 本批未勾选")

    # The archive directory: frozen material keeps the identity of its original path (ADR-0055 decision 16).

    def test_archived_files_are_placed_by_their_original_path(self):
        location = check_metadata.location
        for relative in ("docs/decisions/0002-second.md", "docs/decisions/0008-native-runtime-providers.md",
                         "docs/proposals/object-wait.md", "docs/proposals/cas-x.md", RECORD,
                         "progress/history/maintenance/2026-11-20-x.md", "progress/history/system/2026-10-26-x.md",
                         "progress/history/roadmap/R01-system-foundation.md", "templates/step-record.md",
                         "templates/cas-proposal-record.md", "plans/archive/system.md", "progress/archive/cas.md"):
            with self.subTest(relative=relative):
                self.assertEqual(location(Path("archive") / relative), location(Path(relative)))
        self.assertEqual(location(Path("archive/docs/proposals/object-wait.md")), "proposal")
        # Only the leading archive/ is removed; plans/archive/ and progress/archive/ keep their own place.
        for relative in ("plans/archive/docs/proposals/x.md", "progress/archive/docs/decisions/0002-x.md",
                         "archive/archive/docs/proposals/x.md", "docs/archive/proposals/x.md", "archive.md"):
            with self.subTest(relative=relative):
                self.assertEqual(location(Path(relative)), "other")

    def test_archived_files_keep_the_front_matter_rules_of_their_original_path(self):
        proposal = "kind: proposal\nstatus: superseded\ndecided_by: [ADR-0001]\n"
        moved = "archive/docs/proposals/object-wait.md"
        self.write(moved, f"---\n{proposal}---\n\n# 等待\n")
        self.assertAccepted()
        # Checked as a proposal: its values, and the front matter it needs.
        self.write(moved, f"---\n{proposal.replace('superseded', 'adopted')}---\n\n# 等待\n")
        self.assertRejected(f"{moved}:1: status: 'adopted' is not one of")
        self.write(moved, "# 等待\n")
        self.assertRejected(f"{moved}:1: missing front matter")
        (self.root / moved).unlink()
        # Frozen material whose original place takes no front matter takes none in the archive either.
        for relative in ("archive/docs/proposals/cas-x.md", "archive/progress/history/system/2026-10-26-x.md",
                         "archive/progress/history/roadmap/R01-system-foundation.md",
                         "archive/templates/cas-proposal-record.md", "archive/plans/archive/kyma.md"):
            with self.subTest(relative=relative):
                self.write(relative, "# 冻结\n")
                self.assertAccepted()
                self.write(relative, "---\nkind: maintenance\ndate: 2026-11-20\n---\n\n# 冻结\n")
                self.assertRejected(f"{relative}:1: front matter is used only in")
                (self.root / relative).unlink()
        # A record keeps the kinds of its original directory.
        maintenance = "archive/progress/history/maintenance/2026-11-20-x.md"
        self.write(maintenance, "---\nkind: maintenance\ndate: 2026-11-20\n---\n\n# 维护\n")
        self.assertAccepted()
        self.write(maintenance, record(BATCH))
        self.assertRejected(f"{maintenance}:1: kind 'batch' is not used here; expected maintenance")

    def test_path_values_name_archived_files_by_their_original_path(self):
        # As the basis values of ADR-0013–0016 name frozen records: after the move they keep the original path.
        frozen = "progress/history/system/2026-10-26-rust-test-rewrite-plan.md"
        proposal = "docs/proposals/object-wait.md"
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + f"basis: [{frozen}]\n"))
        self.write(RECORD, record(BATCH + f"artifacts: [{proposal}]\n"))
        self.write(frozen, "# System 记录\n")
        self.write(proposal, "---\nkind: proposal\nstatus: superseded\ndecided_by: [ADR-0001]\n---\n\n# 等待\n")
        self.assertAccepted()
        for relative in (frozen, proposal):
            target = self.root / "archive" / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            (self.root / relative).rename(target)
        self.assertAccepted()
        for relative in (frozen, proposal):
            (self.root / "archive" / relative).unlink()
        self.assertRejected(f"basis: '{frozen}' is not an existing file")
        self.assertRejected(f"artifacts: '{proposal}' is neither")

    def test_before_the_move_nothing_changes(self):
        # Files at their original paths are judged exactly as without the archive rule, also when an archive
        # directory with other moved files is beside them.
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + "basis: [archive/plans/archive/system.md, plans/missing.md]\n"))
        self.write("docs/proposals/object-wait.md", "# 等待\n")
        self.write("docs/proposals/cas-x.md", "---\nkind: proposal\nstatus: open\n---\n\n# CAS 提案记录\n")
        self.write("progress/history/system/2026-10-26-x.md", "# System 记录\n")
        self.write(RECORD, record(BATCH + "artifacts: [progress/history/system/2026-10-26-x.md, plans/archive/missing.md]\n"))
        self.write("archive/progress/history/cas/2026-10-27-y.md", "# CAS 记录\n")
        self.write("archive/plans/archive/cas.md", "# CAS 计划归档\n")
        errors, warnings = self.run_check()
        with (mock.patch.object(check_metadata, "normalise", lambda path: path),
              mock.patch.object(check_metadata, "ARCHIVE", "no-archive/")):
            self.assertEqual(self.run_check(), (errors, warnings))
        self.assertEqual(len(errors), 4, errors)
        for fragment in ("docs/decisions/0002-second.md:1: basis: 'plans/missing.md' is not an existing file",
                         "docs/proposals/object-wait.md:1: missing front matter",
                         "docs/proposals/cas-x.md:1: front matter is used only in",
                         f"{RECORD}:1: artifacts: 'plans/archive/missing.md' is neither"):
            self.assertTrue(any(error.startswith(fragment) for error in errors), (fragment, errors))


# Research, architecture, governance and product pages (ADR-0057). The rules page places them by category and
# lists the frozen material; it is a governance page itself and, since the backfill of koine/0.1/C00/T01, carries
# front matter. The code tables of krepi and kosmo link codes to research sections.
DOCUMENT_RULES = """---
kind: governance
projects: [build, koine]
---

# 文档类别与生命周期

## 类别表

| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |
| --- | --- | --- | --- | --- |
| `product` | 产品 | `docs/product/*.md` | — | `active` |
| `architecture` | 架构 | `docs/architecture/*.md` | — | `active` |
| `governance` | 治理规则 | `docs/governance/*.md` | — | `active` |
| `research` | 研究 | `docs/research/*.md`、`docs/research/*/*.md` | — | `reference` |
| `proposal` | 提案 | `docs/proposals/*.md` | — | `reference` |

## 冻结清单

| 组 | 路径规则 | 依据 |
| --- | --- | --- |
| CAS 治理页 | `docs/governance/cas-*.md` | ADR-0055 决策 8 |
| CAS 的专题研究 | `docs/research/cas-optimization.md` | ADR-0055 决策 8 |
"""

KREPI_CODES = """# krepi 目标全集：代码目录

## 代码目录

### KO 内核对象

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [KO01](../docs/research/krepi-target/ko-objects.md#ko01-对象接入) | 对象接入 | 0.2 |
| [KO02](../docs/research/krepi-target/ko-objects.md#ko02-线程对象) | 线程对象 | 0.2 |

## 拆分的代码

| 代码 | 名称 | 各部分的落点 |
| --- | --- | --- |
| KO03 | 不在代码目录一节中的行不是代码表 | 0.2：甲 |
"""

KOSMO_SCOPE = """# kosmo 目标全集

## 代码目录

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [C01](../docs/research/kosmo-target/c-controls.md#c01-基础控件集) | 基础控件集 | 0.1 |
"""

KO = "docs/research/krepi-target/ko-objects.md"
KO_FRONT = "kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, casxi-build@d09ad4e]\ncodes: [KO01, KO02]\n"
KO_LEAD = ("整理日期：2026-11-16（America/Los_Angeles）。实现现状依据 krepi 的 `main@ab35317` 与 `casxi-build@d09ad4e`，"
           "引文按 `casxi-build@c7bdb98:plans/kyto.md:55` 核对。本文是候选研究。")
KO_SECTIONS = ("KO01 对象接入", "KO02 线程对象")
CAS = "docs/research/cas-target/j-optimization.md"
CAS_FRONT = "kind: research\ndate: 2026-10-13\nbaseline: [casxi-cas@d87d2bc5]\ncodes: [J1, J2]\n"
CAS_LEAD = "整理日期：2026-10-13（America/Los_Angeles）。本文是候选研究。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。"
CAS_SECTIONS = ("J1 约束非线性规划", "J2 无导数与大规模")


def research(front: str | None, lead: str = KO_LEAD, sections: tuple[str, ...] = KO_SECTIONS,
             title: str = "# krepi 目标域 KO：对象") -> str:
    head = f"---\n{front}---\n\n" if front is not None else ""
    body = "".join(f"### {section}\n\n甲。\n\n" for section in sections)
    # A heading in a code fence is not a code section.
    return f"{head}{title}\n\n{lead}\n\n## 子功能\n\n{body}```text\n### KO09 围栏中的标题\n```\n"


def page(front: str | None, title: str = "# 页") -> str:
    head = f"---\n{front}---\n\n" if front is not None else ""
    return f"{head}{title}\n\n本页写甲。依据 `kalyx@f9ca441`。\n\n## 乙\n\n丙。\n"


class FourKindChecks(Harness):
    def setUp(self):
        super().setUp()
        self.write("docs/governance/documents.md", DOCUMENT_RULES)
        # With the category table the rules page is a governance page and carries its front matter.
        self.write(check_metadata.GUIDE, RULES_PAGE_TEXT)
        self.write("plans/krepi-target-codes.md", KREPI_CODES)
        self.write("plans/kosmo-target-scope.md", KOSMO_SCOPE)

    # F1, F5: accepted blocks.

    def test_valid_blocks_of_the_four_kinds(self):
        self.write(KO, research(KO_FRONT))
        self.write(CAS, research(CAS_FRONT, CAS_LEAD, CAS_SECTIONS, "# CAS 目标域 J：优化"))
        self.write("docs/research/krepi-target-foundations.md",
                   research("kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, casxi-build@d09ad4e]\n",
                            sections=(), title="# krepi 目标研究：共用约定"))
        self.write("docs/research/kernel-notes.md",
                   research("kind: research\ndate: 2026-10-20\nprojects: [krepi]\n", lead="研究日期：2026-10-20。",
                            sections=(), title="# 内核笔记"))
        self.write("docs/architecture/smp.md",
                   page("kind: architecture\nprojects: [krepi]\nlifecycle: legacy\nsuccessor: [krepi:docs/conventions/smp.md]\n"))
        self.write("docs/governance/rules.md", page("kind: governance\nprojects: [krepi, kalyx, kosmo, kyto]\n"))
        self.write("docs/product/capabilities.md", page("kind: product\nprojects: [krepi, kalyx]\n"))
        self.assertAccepted()

    def test_date_line_in_utc_or_missing(self):
        self.write(KO, research(KO_FRONT.replace("2026-11-16", "2026-11-15"),
                                lead=KO_LEAD.replace("2026-11-16（America/Los_Angeles）", "2026-11-15（UTC）")))
        self.assertAccepted()
        self.write(KO, research(KO_FRONT, lead=KO_LEAD.replace("整理日期：2026-11-16（America/Los_Angeles）。", "")))
        self.assertAccepted()

    # F2, F3: kinds, places and keys.

    def test_kind_follows_the_category(self):
        self.write("docs/research/x.md", page("kind: architecture\nprojects: [krepi]\n"))
        self.assertRejected("docs/research/x.md:1: kind 'architecture' is not used here; expected research")
        (self.root / "docs/research/x.md").unlink()
        self.write("docs/notes/x.md", research("kind: research\ndate: 2026-11-16\nprojects: [krepi]\n", sections=()))
        self.assertRejected("docs/notes/x.md:1: front matter is used only in")

    def test_keys_outside_the_field_table(self):
        self.write("docs/architecture/a.md", page("kind: architecture\nprojects: [krepi]\ncodes: [KO01]\n"))
        self.assertRejected("unknown keys for kind architecture: codes")
        self.write("docs/architecture/a.md", page("kind: architecture\nprojects: [krepi]\ndate: 2026-11-16\n"))
        self.assertRejected("unknown keys for kind architecture: date")
        self.write(KO, research(KO_FRONT + "title: \"对象\"\nstatus: open\n"))
        self.assertRejected("unknown keys for kind research: status, title")

    # F4, F6: date and baseline.

    def test_research_date(self):
        self.write(KO, research(KO_FRONT.replace("date: 2026-11-16\n", "")))
        self.assertRejected("missing keys for kind research: date")
        self.write(KO, research(KO_FRONT.replace("date: 2026-11-16", "date: \"2026-11\"")))
        self.assertRejected("date must be an unquoted date")
        self.write(KO, research(KO_FRONT.replace("2026-11-16", "2026-11-17")))
        self.assertRejected(f"{KO}:1: date 2026-11-17 differs from the date line (2026-11-16)")

    def test_baseline_holds_the_snapshot_commits_of_the_lead(self):
        cases = ((KO_FRONT.replace(", casxi-build@d09ad4e", ""), "baseline lacks the snapshot commits of the lead: d09ad4e"),
                 (KO_FRONT.replace("d09ad4e]", "d09ad4e, kosmo@1234567]"), "baseline lists 1234567, not a snapshot commit"),
                 # A quotation repo@commit:path stays in the text (ADR-0057 decision 9).
                 (KO_FRONT.replace("d09ad4e]", "d09ad4e, casxi-build@c7bdb98]"), "baseline lists c7bdb98, not a snapshot"),
                 (KO_FRONT.replace("krepi@ab35317", "krepi:ab35317"), "is not a commit reference"),
                 (KO_FRONT.replace("baseline: [krepi@ab35317, casxi-build@d09ad4e]\n", ""),
                  "missing baseline: the lead names the snapshot commits ab35317, d09ad4e"))
        for front, fragment in cases:
            with self.subTest(fragment=fragment):
                self.write(KO, research(front))
                self.assertRejected(fragment)
        # Without commits in the lead there is no baseline.
        self.write(KO, research(KO_FRONT, lead="整理日期：2026-11-16（America/Los_Angeles）。本文是候选研究。"))
        self.assertRejected("baseline lists ab35317, d09ad4e")

    # F7–F10: lifecycle, successor and projects.

    def test_lifecycle_is_written_only_when_it_differs_from_the_default(self):
        cases = (("docs/research/kernel-notes.md", "kind: research\ndate: 2026-11-16\nprojects: [krepi]\nlifecycle: reference\n",
                  "lifecycle: reference is the default of the category research"),
                 ("docs/architecture/a.md", "kind: architecture\nprojects: [krepi]\nlifecycle: active\n",
                  "lifecycle: active is the default of the category architecture"))
        for relative, front, fragment in cases:
            with self.subTest(relative=relative):
                self.write(relative, research(front, lead="整理日期：2026-11-16。", sections=()))
                self.assertRejected(fragment)
                (self.root / relative).unlink()
        for value in ("frozen", "archived", "retired"):
            with self.subTest(value=value):
                self.write("docs/architecture/a.md", page(f"kind: architecture\nprojects: [krepi]\nlifecycle: {value}\n"))
                self.assertRejected(f"lifecycle: '{value}' is not one of active, reference, legacy")
        self.write("docs/architecture/a.md", page("kind: architecture\nprojects: [krepi]\nlifecycle: reference\n"))
        self.assertAccepted()

    def test_successor_goes_with_legacy(self):
        legacy = "kind: architecture\nprojects: [krepi]\nlifecycle: legacy\n"
        cases = ((legacy, "a legacy document names its successors in successor"),
                 ("kind: architecture\nprojects: [krepi]\nsuccessor: [KD-12]\n", "successor is given only with lifecycle: legacy"),
                 (legacy + "successor: [docs/missing.md]\n", "'docs/missing.md' is neither a document"),
                 (legacy + "successor: [krepi/0.1/F00/T09]\n", "undefined krepi stage ID krepi/0.1/F00/T09"),
                 (legacy + "successor: [koine:docs/governance/documents.md]\n", "write files of this repository as repository paths"))
        for front, fragment in cases:
            with self.subTest(fragment=fragment):
                self.write("docs/architecture/a.md", page(front))
                self.assertRejected(fragment)

    def test_successor_forms(self):
        self.write("archive/docs/proposals/moved.md", "---\nkind: proposal\nstatus: superseded\ndecided_by: [ADR-0001]\n---\n\n# 甲\n")
        self.write("docs/architecture/a.md", page(
            "kind: architecture\nprojects: [krepi]\nlifecycle: legacy\nsuccessor: [krepi:docs/conventions/smp.md, "
            "krepi@abcdef0:docs/security.md, KD-12, krepi/0.1/F00/T01, docs/proposals/moved.md, docs/governance/documents.md]\n"))
        self.assertAccepted()

    def test_projects(self):
        cases = (("docs/architecture/a.md", page("kind: architecture\n"), "missing keys for kind architecture: projects"),
                 ("docs/product/p.md", page("kind: product\nprojects: [nobody]\n"), "'nobody' is not one of"),
                 (KO, research(KO_FRONT + "projects: [krepi]\n"), "the directory gives the project of target research"),
                 ("docs/research/krepi-target-foundations.md",
                  research("kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, casxi-build@d09ad4e]\nprojects: [krepi]\n",
                           sections=()), "the directory gives the project of target research"),
                 ("docs/research/kernel-notes.md", research("kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, "
                                                            "casxi-build@d09ad4e]\n", sections=()),
                  "missing keys for topical research: projects"))
        for relative, text, fragment in cases:
            with self.subTest(fragment=fragment, relative=relative):
                self.write(relative, text)
                self.assertRejected(fragment)
                (self.root / relative).unlink()

    # F11: frozen material.

    def test_frozen_material_carries_no_front_matter(self):
        for relative in ("docs/governance/cas-proof.md", "docs/research/cas-optimization.md",
                         "archive/docs/research/cas-optimization.md"):
            with self.subTest(relative=relative):
                self.write(relative, "# 冻结\n")
                self.assertAccepted()
                self.write(relative, page("kind: governance\nprojects: [cas]\n"))
                self.assertRejected(f"{relative}:1: frozen material carries no front matter")
                (self.root / relative).unlink()

    # F12–F14: where front matter is required. Since the backfill of koine/0.1/C00/T01 (its D4) every file of the four
    # kinds needs it, whenever it was added; frozen material carries none (test_frozen_material_carries_no_front_matter).

    def test_every_file_of_the_four_kinds_requires_front_matter(self):
        missing = ("docs/architecture/old.md", "docs/governance/rules.md", "docs/product/p.md",
                   "docs/research/kernel-notes.md", "docs/research/kosmo-target/c-controls.md")
        for relative in missing:
            self.write(relative, page(None))
        self.write("docs/governance/cas-proof.md", page(None))
        self.write("archive/docs/research/cas-optimization.md", page(None))
        errors, warnings = self.run_check()
        self.assertEqual(sorted(errors), [
            f"{relative}:1: missing front matter (ADR-0057; see docs/governance/metadata.md#哪里必需)" for relative in missing])
        self.assertEqual(warnings, [])

    def test_old_files_with_front_matter_are_checked(self):
        self.write(KO, research(KO_FRONT.replace("codes: [KO01, KO02]", "codes: [KO01]")))
        self.assertRejected("the code section KO02 is not listed in codes")

    # F15: the template.

    def test_template(self):
        template = Path(__file__).resolve().parents[1] / "templates/document.md"
        self.write("templates/document.md", template.read_text())
        self.assertAccepted()
        placeholder = "kind: research\ndate: \"待填写\"\nbaseline: [\"待填写\"]\ncodes: [\"待填写\"]\n"
        for front, fragment in ((placeholder.replace("date: \"待填写\"", "date: 2026-11-20"), "'2026-11-20'"),
                                (placeholder.replace("baseline: [\"待填写\"]", "baseline: [krepi@abcdef0]"), "'krepi@abcdef0'"),
                                (placeholder + "status: \"待填写\"\n", "unknown keys for kind research: status")):
            with self.subTest(fragment=fragment):
                self.write("templates/document.md", page(front, title="# 待填写"))
                self.assertRejected(fragment)

    # Codes (OD-D06: in YAML beside the code tables; ADR-0057 decisions 6 and 7).

    def test_code_missing_from_the_code_table(self):
        self.write(KO, research(KO_FRONT.replace("KO02]", "KO02, KO03]"), sections=KO_SECTIONS + ("KO03 新对象",)))
        self.assertRejected(f"{KO}:1: codes: KO03 is missing from the code table of krepi (plans/krepi-target-codes.md#代码目录)")

    def test_code_table_entry_pointing_elsewhere(self):
        self.write(KO, research(KO_FRONT))
        for link, fragment in (("ko-other.md#ko02-线程对象", "links docs/research/krepi-target/ko-other.md#ko02-线程对象"),
                               ("ko-objects.md#ko01-对象接入", "links docs/research/krepi-target/ko-objects.md#ko01-对象接入")):
            with self.subTest(link=link):
                self.write("plans/krepi-target-codes.md", KREPI_CODES.replace("ko-objects.md#ko02-线程对象", link))
                self.assertRejected(f"codes: the code table entry of KO02 (plans/krepi-target-codes.md:10) {fragment}, "
                                    "not the section KO02 of this document")
        self.write("plans/krepi-target-codes.md", KREPI_CODES.replace(
            "| 线程对象 | 0.2 |\n", "| 线程对象 | 0.2 |\n| [KO02](../docs/research/krepi-target/ko-objects.md#ko02-线程对象) | 重复 | 0.2 |\n"))
        self.assertRejected("codes: the code table of krepi lists KO02 2 times")

    def test_code_section_not_listed(self):
        self.write(KO, research(KO_FRONT.replace("codes: [KO01, KO02]", "codes: [KO01]")))
        errors, _ = self.run_check()
        self.assertIn(f"{KO}:18: the code section KO02 is not listed in codes", errors)
        self.assertIn(f"{KO}:1: the code table of krepi (plans/krepi-target-codes.md:10) links KO02 to this document, "
                      "but codes does not list it", errors)

    def test_codes_follow_the_body(self):
        self.write(KO, research(KO_FRONT, sections=("KO01 对象接入",)))
        self.assertRejected("codes lists KO02, but the body has no code section KO02")
        self.write(KO, research(KO_FRONT.replace("[KO01, KO02]", "[KO02, KO01]")))
        self.assertRejected("codes are listed in the order of the code sections: KO01, KO02")
        self.write(KO, research(KO_FRONT, sections=KO_SECTIONS + ("KO02 线程对象",)))
        self.assertRejected("the body has a second code section KO02")
        for value in ("ko01", "KO-1", "KOB01", "KO001"):
            with self.subTest(value=value):
                self.write(KO, research(KO_FRONT.replace("[KO01, KO02]", f"[KO01, KO02, {value}]")))
                self.assertRejected(f"codes: '{value}' is not a code")

    def test_codes_of_two_projects(self):
        self.write(KO, research(KO_FRONT.replace("KO02]", "KO02, C01]"), sections=KO_SECTIONS + ("C01 基础控件集",)))
        self.assertRejected(f"{KO}:1: codes: C01 is not a code of this document's domain KO; C01 is a code of kosmo, "
                            "and a document lists the codes of its own group")

    def test_codes_only_in_domain_documents(self):
        self.write(KO, research(KO_FRONT.replace("codes: [KO01, KO02]\n", "")))
        self.assertRejected(f"{KO}:1: missing keys for a domain document of a target group: codes")
        (self.root / KO).unlink()
        for relative, extra in (("docs/research/krepi-target-foundations.md", ""),
                                ("docs/research/kernel-notes.md", "projects: [krepi]\n")):
            with self.subTest(relative=relative):
                self.write(relative, research(KO_FRONT + extra))
                self.assertRejected("codes is used only in the domain documents of the target groups")
                (self.root / relative).unlink()
        self.write("docs/research/kalyx-target/x.md", research(KO_FRONT))
        self.assertRejected("docs/research/kalyx-target/ is not a target group directory")

    def test_cas_codes_follow_the_body_only(self):
        # The CAS target research has no code table; its codes are compared with its body (ADR-0057 decision 7).
        cas = lambda front, sections=CAS_SECTIONS: research(front, CAS_LEAD, sections, "# CAS 目标域 J：优化")
        self.write(CAS, cas(CAS_FRONT))
        self.assertAccepted()
        self.write(CAS, cas(CAS_FRONT.replace("[J1, J2]", "[J1, J2, J3]")))
        self.assertRejected("codes lists J3, but the body has no code section J3")
        self.write(CAS, cas(CAS_FRONT.replace("[J1, J2]", "[J1, J2, A1]"), CAS_SECTIONS + ("A1 初等函数补全",)))
        self.assertRejected("codes: A1 is not a code of this document's domain J")


class RulesFromThePage(Harness):
    """D4 of koine/0.2/A00/T01 (Y04): the kinds, keys and values come from the tables of the rules page,
    so a key or value added there alone is known, a table missing there is an error naming it, and check_metadata.py
    keeps none of the 17 key tables it had (progress/data/koine-0.2/a00-t01-d4-tables.tsv)."""

    # The constants of the start commit that listed kinds, keys or values (the D4 list).
    REMOVED = ("REPOS", "PROJECT_KEYS", "ADR_STATUS", "PROPOSAL_STATUS", "RELATION_TYPES", "NOTED_RELATIONS",
               "RELATION_KEYS", "REOPENED_KEYS", "TICKING_KINDS", "SAMPLE_EVENTS", "FOUR_KINDS", "LIFECYCLES",
               "TARGET_GROUPS", "CODE_SECTION_HEADING", "RECORD_KEYS", "BATCH_KEYS", "SCHEMAS")

    def setUp(self):
        super().setUp()
        self.write("docs/governance/documents.md", DOCUMENT_RULES)
        self.write(check_metadata.GUIDE, RULES_PAGE_TEXT)
        self.write("plans/krepi-target-codes.md", KREPI_CODES)

    def test_no_key_tables_in_the_module(self):
        self.assertEqual([name for name in self.REMOVED if hasattr(check_metadata, name)], [])
        self.assertFalse(hasattr(check_metadata, "RECORD_KINDS"))

    def test_the_page_gives_what_the_constants_gave(self):
        rules, errors = check_metadata.read_rules(prose(RULES_PAGE_TEXT, Path(check_metadata.GUIDE), []))
        self.assertEqual(errors, [])
        self.assertEqual(len(rules.repos), 14)
        self.assertEqual(len(rules.project_keys), 13)
        self.assertIn("ktema", rules.project_keys)
        self.assertEqual(rules.adr_status, ("proposed", "accepted", "superseded", "partially-superseded"))
        self.assertEqual(rules.proposal_status, ("open", "decided", "superseded", "withdrawn"))
        self.assertEqual(len(rules.relation_types), 14)
        self.assertEqual(rules.noted_relations, ("revises", "reinterprets", "supersedes", "partially-supersedes"))
        self.assertEqual((rules.relation_keys, rules.relation_required), ({"type", "adr", "part"}, ("type", "adr")))
        self.assertEqual(rules.reopened_keys, {"task", "after_batch", "criteria"})
        self.assertEqual(rules.ticking_kinds, ("batch", "close", "stop", "decision"))
        self.assertEqual(rules.sample_events, ("ordered", "arrived", "unboxed"))
        self.assertEqual(rules.four_kinds, ("research", "architecture", "governance", "product"))
        self.assertEqual(rules.lifecycles, ("active", "reference", "legacy"))
        self.assertEqual(rules.target_groups, {
            "krepi-target": ("krepi", "plans/krepi-target-codes.md", "代码目录"),
            "kosmo-target": ("kosmo", "plans/kosmo-target-scope.md", "代码目录"),
            "kyto-target": ("kyto", "plans/kyto-target-scope.md", "代码目录"),
            "cas-target": ("kalyx", None, None)})
        self.assertEqual(len(rules.record_kinds), 17)
        self.assertEqual(len(rules.schemas), 23)
        close = rules.schemas["close"]
        self.assertEqual(close.required, {"date", "task", "batch", "closes"})
        self.assertTrue(close.criteria)
        self.assertEqual(rules.schemas["plan-change"].required, {"date"})
        self.assertIn("criteria_reopened", rules.schemas["plan-change"].allowed)
        self.assertEqual(rules.schemas["research"].required, {"date"})
        self.assertEqual(rules.schemas["architecture"].required, {"projects"})
        self.assertIn("codes", rules.schemas["research"].allowed)

    def test_a_key_added_to_the_page_alone_is_known(self):
        # An ADR, a history record and an architecture page that use a key the page does not have yet.
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + "reviewers: [KD-12]\n"))
        self.write(RECORD, record(BATCH + "audience: [KD-12]\n"))
        self.write("docs/architecture/a.md", page("kind: architecture\nprojects: [krepi]\nowner: koine\n"))
        errors, _ = self.run_check()
        self.assertEqual(sorted(error.split(": ", 1)[1] for error in errors), [
            "unknown keys for kind adr: reviewers", "unknown keys for kind architecture: owner",
            "unknown keys for kind batch: audience"])
        self.edit_rules("| `basis` | 否 |", "| `reviewers` | 否 | 审阅者 |\n| `basis` | 否 |")
        self.edit_rules("| `resolves` | 本记录解决的发现与负责人决定项 |",
                        "| `resolves` | 本记录解决的发现与负责人决定项 |\n| `audience` | 读者 |")
        self.edit_rules("| `successor` | 四类 |", "| `owner` | 架构 | 否 | 负责的项目 |\n| `successor` | 四类 |")
        self.assertAccepted()

    def test_values_added_to_the_page_alone_are_known(self):
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT.replace("accepted", "deferred")
                                                        .replace("[build]", "[build, kodex]")))
        self.write("docs/architecture/a.md", page("kind: architecture\nprojects: [krepi]\nlifecycle: retired\n"))
        self.write(RECORD, record(BATCH + "prs: [kodex#3]\n"))
        errors, _ = self.run_check()
        self.assertEqual(sorted(error.split(": ", 2)[2].split(" is not ")[0] for error in errors),
                         ["'deferred'", "'kodex#3'", "'kodex'", "'retired'"])
        self.edit_rules("`superseded` 或 `partially-superseded`；", "`superseded`、`partially-superseded` 或 `deferred`；")
        self.edit_rules("| `cas` | CAS（已冻结） | — | — | — | — |\n",
                        "| `cas` | CAS（已冻结） | — | — | — | — |\n| `kodex` | kodex | — | — | — | — |\n")
        self.edit_rules("| `koine` | `casxi-lab/koine` | 协调仓库转移改名之后的 PR 与提交 |\n",
                        "| `koine` | `casxi-lab/koine` | 协调仓库转移改名之后的 PR 与提交 |\n| `kodex` | `casxi-lab/kodex` | — |\n")
        self.edit_rules("`active`、`reference` 或 `legacy`，", "`active`、`reference`、`legacy` 或 `retired`，")
        self.assertAccepted()

    def test_a_group_added_to_the_page_alone_is_known(self):
        relative = "docs/research/kamp-target/ka-apps.md"
        self.write(relative, research(KO_FRONT.replace("codes: [KO01, KO02]", "codes: [KA01]"),
                                      sections=("KA01 应用",)))
        self.assertRejected("docs/research/kamp-target/ is not a target group directory")
        self.edit_rules("| `docs/research/cas-target/` |",
                        "| `docs/research/kamp-target/` | `kamp` | [kamp 代码](../../plans/kamp-codes.md#代码) |\n"
                        "| `docs/research/cas-target/` |")
        self.assertRejected(f"{relative}:1: codes: KA01 is missing from the code table of kamp (plans/kamp-codes.md#代码)")
        self.write("plans/kamp-codes.md", "# kamp 代码\n\n## 代码\n\n| 代码 | 名称 |\n| --- | --- |\n"
                                          "| [KA01](../docs/research/kamp-target/ka-apps.md#ka01-应用) | 应用 |\n")
        self.assertAccepted()

    def test_a_table_the_page_lacks_is_named(self):
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT))
        self.edit_rules("| `type` | 正文中的说法 | 被关系的 ADR 要加注记 |", "| `type` | 说法 | 注记 |")
        self.edit_rules("| 项目键 | 项目 |", "| 项目的键 | 项目 |")
        errors, _ = self.run_check()
        self.assertEqual(errors, [
            "docs/governance/metadata.md: no project key table (| 项目键 | 项目 | 发现编号的前缀 | 决定编号的字母 | 主线字母 | "
            "代码的形状 | under ## 引用的写法)",
            "docs/governance/metadata.md: no ADR relation type table (| type | 正文中的说法 | 被关系的 ADR 要加注记 | "
            "under ## ADR)"])

    def test_without_the_page_nothing_is_checked(self):
        (self.root / check_metadata.GUIDE).unlink()
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + "unknown: x\n"))
        errors, _ = self.run_check()
        self.assertEqual(errors, ["docs/governance/metadata.md is missing: the kinds, keys and values of front "
                                  "matter are read from it"])
        (self.root / "docs/decisions/0002-second.md").unlink()
        for path in self.root.rglob("*.md"):
            if path.read_text().startswith("---\n"):
                path.unlink()
        self.assertEqual(self.run_check(), ([], []))


def git_env(date: str) -> dict[str, str]:
    """An environment for git commands in a test repository: no global or system configuration, fixed identity
    and the given author and committer date."""
    return dict(os.environ, GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_AUTHOR_NAME="t",
                GIT_AUTHOR_EMAIL="t@example.invalid", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.invalid",
                GIT_AUTHOR_DATE=date, GIT_COMMITTER_DATE=date)


class NoAddDates(unittest.TestCase):
    """Since the backfill of koine/0.1/C00/T01 (its D4) the requirement does not read git: in a repository the test
    builds, files of the four kinds without front matter are errors whether committed (before or after the old date
    constant), not committed yet or in a shallow clone, and no warning is given."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve() / "repo"
        self.root.mkdir()

    def git(self, *args: str, date: str = "2026-11-01T12:00:00-08:00") -> None:
        subprocess.run(["git", "-C", str(self.root), *args], env=git_env(date), check=True, capture_output=True)

    def commit(self, relative: str, text: str, date: str, message: str) -> None:
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        self.git("add", relative, date=date)
        self.git("commit", "-q", "-m", message, date=date)

    @staticmethod
    def errors(root: Path) -> tuple[list[str], list[str]]:
        texts = {path.resolve(): path.read_text() for path in sorted(root.rglob("*.md")) if ".git" not in path.parts}
        docs = {path: prose(text, path.relative_to(root), []) for path, text in texts.items()}
        errors, warnings, _ = validate_metadata(root, texts, docs)
        return sorted(errors), warnings

    def test_committed_uncommitted_and_shallow_alike(self):
        self.git("init", "-q", "-b", "main")
        self.commit("docs/governance/documents.md", DOCUMENT_RULES, "2026-11-01T12:00:00-08:00", "docs: add the rules")
        self.commit(check_metadata.GUIDE, RULES_PAGE_TEXT, "2026-11-01T12:00:00-08:00", "docs: add the metadata rules")
        self.commit("docs/research/a.md", "# 甲\n", "2026-11-10T12:00:00-08:00", "docs: add a")
        self.commit("docs/architecture/d.md", "# 丁\n", "2026-11-27T12:00:00-08:00", "docs: add d")
        (self.root / "docs/product").mkdir(parents=True)
        (self.root / "docs/product/e.md").write_text("# 戊\n")
        message = "{}:1: missing front matter (ADR-0057; see docs/governance/metadata.md#哪里必需)"
        self.assertEqual(self.errors(self.root), ([message.format(path) for path in (
            "docs/architecture/d.md", "docs/product/e.md", "docs/research/a.md")], []))
        shallow = self.root.parent / "shallow"
        subprocess.run(["git", "clone", "-q", "--depth", "1", self.root.as_uri(), str(shallow)], env=git_env(
            "2026-11-28T12:00:00-08:00"), check=True, capture_output=True)
        self.assertEqual(self.errors(shallow), ([message.format(path) for path in (
            "docs/architecture/d.md", "docs/research/a.md")], []))


# D5 of koine/0.1/G00/T01 (ADR-0057 decision 20): copies of a research, an architecture and a governance page with
# front matter, kept with the suffix .md.txt so that they are not documents of this repository.
FIXTURES = Path(__file__).resolve().with_name("fixtures") / "four-kinds"
ORIGINAL_PATHS = {"j-optimization.md.txt": "docs/research/cas-target/j-optimization.md",
                  "formula-conversion.md.txt": "docs/architecture/formula-conversion.md",
                  "submodules.md.txt": "docs/governance/submodules.md"}
LINK = re.compile(r"\]\(<?([^\s)>]+)>?(?:\s+\"[^\"]*\")?\)")


class FixtureDocuments(unittest.TestCase):
    """Each fixture is put back at its original path in a temporary repository that holds stubs for the files and
    anchors it links; check-docs then passes, and an error planted in the body is reported at its line in the file."""

    def build(self, relative: str, text: str) -> Path:
        root = Path(tempfile.mkdtemp(dir=self.temp.name)).resolve()
        files: dict[str, str] = {
            relative: text,
            "docs/governance/documents.md": DOCUMENT_RULES,
            "docs/product/capabilities.md": "# 能力\n\n" + "".join(f"- **CAP-{n:02} 能力**\n" for n in range(1, 24)),
            "docs/architecture/interfaces.md": "# 接口\n\n| ID | 名称 |\n| --- | --- |\n" + "".join(
                f"| IF-{n:02} | 接口 |\n" for n in range(1, 23)),
            "archive/plans/archive/system.md": "# System\n\n| ID | 名称 | 依赖 | 契约 |\n| --- | --- | --- | --- |\n"
                                       "| system/M00 | 甲 | — | 乙 |\n",
            "archive/progress/archive/system.md": "# System\n\n| ID | 工作 | 结果 | 说明 |\n| --- | --- | --- | --- |\n"
                                          "| system/M00 | PLANNED | NOT RUN | 甲 |\n",
        }
        anchors: dict[str, set[str]] = {}
        for target in LINK.findall(prose(text, Path(relative), [])):
            parsed = urlsplit(target)
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            linked = posixpath.normpath(posixpath.join(posixpath.dirname(relative), unquote(parsed.path)))
            if linked != relative:
                anchors.setdefault(linked, set()).update({unquote(parsed.fragment)} - {""})
        numbers = [int(name[15:19]) for name in anchors if re.fullmatch(r"docs/decisions/\d{4}-.*\.md", name)]
        for number in range(1, max(numbers + [7]) + 1):
            if not any(name.startswith(f"docs/decisions/{number:04}-") for name in anchors):
                files[f"docs/decisions/{number:04}-stub.md"] = f"# ADR-{number:04}：占位\n"
        for linked, names in anchors.items():
            stub = files.get(linked, "# 占位\n")
            files[linked] = stub + "".join(f'\n<a id="{name}"></a>\n' for name in sorted(names))
        files["README.md"] = "# 临时仓库\n\n" + "".join(f"- [{name}]({name})\n" for name in sorted(files))
        for name, content in files.items():
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content)
        return root

    def check(self, root: Path, relative: str) -> tuple[list[str], dict[str, int]]:
        target = (root / relative).resolve()

        def metadata(root, texts, docs):
            # The stubs are scaffolding: only the fixture's front matter is checked, by the rules of this repository's
            # page, which is not a file of the temporary repository (its links would need stubs too).
            rules = {(root / check_metadata.GUIDE).resolve(): prose(RULES_PAGE_TEXT, Path(check_metadata.GUIDE), [])}
            return validate_metadata(root, {path: text for path, text in texts.items() if path == target},
                                     docs | rules)
        none = mock.MagicMock(return_value=([], {}))
        with (mock.patch.object(_check_docs, "validate_cas_tracks", none),
              mock.patch.object(_check_docs, "validate_cas_stages", none),
              mock.patch.object(_check_docs, "validate_cas_records", none),
              mock.patch.object(_check_docs, "validate_krepi_stages", none),
              mock.patch.object(_check_docs, "validate_kalyx_stages", none),
              mock.patch.object(_check_docs, "validate_kosmo_stages", none),
              mock.patch.object(_check_docs, "validate_kyto_stages", none),
              mock.patch.object(_check_docs, "validate_koine_stages", none),
              mock.patch.object(_check_docs, "validate_documents", mock.MagicMock(return_value=([], [], {}))),
              mock.patch.object(_check_docs, "validate_metadata", metadata)):
            return _check_docs.validate(root)

    def test_fixtures(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.assertEqual(sorted(path.name for path in FIXTURES.iterdir()), sorted(ORIGINAL_PATHS))
        for name, relative in ORIGINAL_PATHS.items():
            with self.subTest(fixture=name):
                text = (FIXTURES / name).read_text()
                block, size = split_front_matter(text)
                self.assertIsNotNone(block)
                lines = text.splitlines()
                # The block becomes empty lines: the body keeps the line numbers of the file.
                blanked = blank_front_matter(text).splitlines()
                self.assertEqual(blanked, [""] * size + lines[size:])
                errors, counts = self.check(self.build(relative, text), relative)
                self.assertEqual(errors, [])
                self.assertEqual(counts["metadata"], 1)
                # An error planted on the first empty line after the title is reported at that line of the file.
                planted = next(number for number in range(size + 2, len(lines) + 1) if not lines[number - 1])
                lines[planted - 1] = "错误 $x$y"
                errors, _ = self.check(self.build(relative, "\n".join(lines) + "\n"), relative)
                self.assertTrue(errors and all(error.startswith(f"{relative}:{planted}: ") for error in errors), errors)


if __name__ == "__main__":
    unittest.main()

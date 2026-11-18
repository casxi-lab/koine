"""Regression checks for the YAML front matter of koine documents (ADR-0042): accepted and
rejected blocks, kinds, keys, references, the TS-09 criteria line, where front matter is required, and
the check-docs integration."""
from __future__ import annotations

import datetime
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest import mock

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


class MetadataChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.write("plans/krepi-0.1.md", PLAN)
        self.write("plans/archive/system.md", SYSTEM)
        self.write("docs/decisions/0001-first.md", adr(None, 1))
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
        # M11: no line numbers; their form is target scope 0.2 Y05.
        for entry in ("plans/krepi-0.1.md:12", "krepi@1234567:src/lib.rs:10", "krepi@1234567:src/lib.rs:10-12"):
            with self.subTest(entry=entry):
                self.write_start(f"context: [{entry}]\n")
                self.assertRejected("context names files and sections, not lines")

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
        self.write("docs/decisions/0002-second.md", adr(ADR_FRONT + "basis: [plans/archive/system.md, plans/missing.md]\n"))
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


if __name__ == "__main__":
    unittest.main()

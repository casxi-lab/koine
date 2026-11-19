"""Regression checks for CAS proposal records: accepted and rejected records for rules R1-R7."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

from check_cas_records import REMOVED, validate_cas_records

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("check_docs", Path(__file__).with_name("check-docs.py"))
_check_docs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_check_docs)
prose = _check_docs.prose


def record(ident="CAS-ALPHA-001", component="alpha", prefix="AL", title="甲组件的规格"):
    return f"""# {ident}：{title}

- 提案 ID / 当前版本：`{ident}` / 2；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/{component}/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；域索引 `docs/domains/cross-cutting/README.md`。
- 功能 / CAP：`cas.core.{component}`（不单独对应 CAP）。
- 功能任务 / 证明任务：cas/0.5/F00/T00；cas/0.5/V00/T00。任务状态只维护在阶段状态页。
- 提案工作状态：IN PROGRESS。
- 迁移说明：版本 1–2 的全文见本文件在 casxi-build 提交 `566c568` 的版本；自 casxi-cas 合并提交 `__MERGE__` 起，这些内容只在 casxi-cas 维护。
- 流程依据：CAS 证明驱动开发规范。

## 需求索引

| 需求 ID | casxi-cas 位置 | 功能任务 | 证明任务 / 目标 |
| --- | --- | --- | --- |
| {prefix}-R01 | `docs/domains/cross-cutting/{component}/requirements.md#{prefix.lower()}-r01` | cas/0.5/F00/T00 | cas/0.5/V00/T00 / `{component}` |
| {prefix}-R02 | `docs/domains/cross-cutting/{component}/requirements.md#{prefix.lower()}-r02` | cas/0.5/F00/T00 | cas/0.5/V00/T00 / `{component}` |

## 证明目标映射

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 目标 `{component}` | 计划 | cas/0.5/V00/T00 | {prefix}-R01、{prefix}-R02 |

## 版本

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-15 | PR #31 / `b401d4b` | 接受 | 规格记录 |
| 2 | 2026-10-19 | PR #52 / `17b4b19`；迁移到 `docs/domains/`（不是新版本）：PR #__PR__ / `__MERGE__` | 接受 | 规格记录 |

## 版本 2 的差异

| 项 | 版本 1 | 版本 2 | 理由 | 类别（语义 / 范围 / 新增 / 文档） |
| --- | --- | --- | --- | --- |
| 例 | 旧 | 新 | 审查裁定 | 语义 |

### 版本 2 的审查

第一次审查 REJECT，修订后接受。

### 版本 2 的决定

| 决定 | 依据（用户决定 / 审查裁定） | casxi-cas 位置 |
| --- | --- | --- |
| 例 | 审查裁定 | `specification.md#design-decisions` |

## 待处理事项

- 无。

## 实施结果引用

结果只在阶段状态页维护。
"""


# A full proposal header, as the CAS proposals had before they shrank to records; {} is the rest of the header.
FULL = "# CAS-FIELD-001：系数域的规格\n\n- 稳定提案 ID / 规格版本：`CAS-FIELD-001` / 2。\n{}\n## 契约对应\n\n## 契约对应\n"


def edit(text, old, new):
    assert old in text, old
    return text.replace(old, new, 1)


class Records(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name).resolve()
        (self.root / "archive/docs/proposals").mkdir(parents=True)

    def tearDown(self):
        self.temporary.cleanup()

    def write(self, text, name="cas-alpha.md", directory="archive/docs/proposals"):
        path = self.root / directory / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def check(self):
        docs = {path.resolve(): prose(path.read_text(), path, []) for path in self.root.rglob("*.md")}
        return validate_cas_records(self.root, docs)

    def errors(self):
        return self.check()[0]

    def assertAccepted(self, count=1):
        errors, counts = self.check()
        self.assertEqual(errors, [])
        self.assertEqual(counts, {"cas_records": count})

    def assertRejected(self, rule, fragment, count=None):
        errors, counts = self.check()
        if count is not None:
            self.assertEqual(counts, {"cas_records": count})
        self.assertTrue(any(f": {rule} " in error and fragment in error for error in errors),
                        f"no {rule} error containing {fragment!r} in {errors}")
        self.assertTrue(all(f": {rule} " in error for error in errors), f"errors beyond {rule}: {errors}")

    def assertNotRecord(self, *names):
        """Every archive/docs/proposals/cas-*.md is checked; each of these lacks the location bullet and fails R1."""
        errors, counts = self.check()
        self.assertEqual(counts, {"cas_records": len(names)})
        for name in names:
            self.assertIn(f"archive/docs/proposals/{name}: R1 missing header bullet casxi-cas 位置（唯一来源）", errors)
        labels = tuple(f"archive/docs/proposals/{name}:" for name in names)
        self.assertTrue(all(error.startswith(labels) for error in errors), f"errors in other files: {errors}")


class Scope(Records):
    def test_template_record_is_accepted(self):
        self.write(record())
        self.assertAccepted()

    def test_full_proposals_are_rejected(self):
        self.write(FULL.format(""), "cas-coefficient-fields.md")
        self.write(FULL.format("") + "\n正文提到 casxi-cas 位置（唯一来源）不使它成为记录。\n", "cas-function-registry.md")
        self.assertNotRecord("cas-coefficient-fields.md", "cas-function-registry.md")

    def test_other_files_are_skipped(self):
        broken = edit(record(), "## 待处理事项", "## 契约对应")
        self.write(FULL.format(""), "object-wait.md")
        self.write(broken, "shared-group-stop.md")
        self.write(broken, "cas-alpha.md", "docs/architecture")
        self.write(FULL.format(""), "cas-alpha.md", "docs/proposals/archive")
        self.assertAccepted(count=0)

    def test_label_outside_a_header_bullet_is_rejected(self):
        for place, text in (
                ("another header bullet", FULL.format("- 迁移计划：合并后改为记录模板，写入 casxi-cas 位置（唯一来源）条目。\n")),
                ("header prose", FULL.format("\n收缩后头部增加 casxi-cas 位置（唯一来源）。\n")),
                ("title", FULL.replace("系数域的规格", "系数域的规格（casxi-cas 位置（唯一来源）待定）", 1).format("")),
                ("bullet after a level-3 heading", FULL.format("\n### 迁移\n\n- casxi-cas 位置（唯一来源）：待定。\n"))):
            with self.subTest(place=place):
                self.write(text, "cas-coefficient-fields.md")
                self.assertNotRecord("cas-coefficient-fields.md")

    def test_deleted_or_misspelled_location_bullet_is_rejected(self):
        location = "- casxi-cas 位置（唯一来源）："
        bullet = next(line for line in record().splitlines() if line.startswith(location))
        for case, text in (
                ("deleted", edit(record(), bullet + "\n", "")),
                *((f"label {label!r}", edit(record(), location, f"- {label}："))
                  for label in ("casxi-cas 位置(唯一来源)", "casxi-cas 位置（唯一来源)", "casxi-cas位置（唯一来源）",
                                "Casxi-cas 位置（唯一来源）", "casxi-cas 位置"))):
            with self.subTest(case=case):
                self.write(text)
                self.assertRejected("R1", "missing header bullet casxi-cas 位置（唯一来源）", count=1)

    def test_file_without_title_or_location_bullet_is_rejected(self):
        for case, text in (("empty", ""), ("prose only", "正文没有标题，也没有头部条目。\n")):
            with self.subTest(case=case):
                self.write(text)
                self.assertRejected("R2", "record has no title", count=1)

    def test_record_with_a_wrong_separator_is_checked(self):
        self.write(edit(record(), "- casxi-cas 位置（唯一来源）：", "- casxi-cas 位置（唯一来源）: "))
        self.assertRejected("R1", "missing header bullet casxi-cas 位置（唯一来源）", count=1)

    def test_location_bullet_with_extra_spacing_is_checked(self):
        self.write(edit(record(), "- casxi-cas 位置（唯一来源）：", "-  casxi-cas 位置（唯一来源）："))
        self.assertAccepted()

    def test_near_miss_records_are_checked(self):
        location = "- casxi-cas 位置（唯一来源）："
        head, rest = record().split("\n## ", 1)
        for case, text, rule, fragment in (
                *((f"location bullet {new!r}", edit(record(), location, new + location[2:]),
                   "R1", "missing header bullet casxi-cas 位置（唯一来源）")
                  for new in ("* ", "+ ", "  - ", "-", "1. ")),
                ("all header bullets with '* '", head.replace("\n- ", "\n* ") + "\n## " + rest,
                 "R1", "missing header bullet 提案 ID / 当前版本"),
                ("H1 '#\\t'", edit(record(), "# CAS-ALPHA-001：", "#\tCAS-ALPHA-001："),
                 "R2", "title must read '# CAS-<主题>-<序号>：<标题>'")):
            with self.subTest(case=case):
                self.write(text)
                self.assertRejected(rule, fragment, count=1)

    def test_repository_records_are_valid(self):
        directory = ROOT / "archive/docs/proposals"
        docs = {path.resolve(): prose(path.read_text(), path, []) for path in directory.glob("*.md")}
        errors, counts = validate_cas_records(ROOT, docs)
        self.assertEqual(errors, [])
        self.assertEqual(counts, {"cas_records": len(list(directory.glob("cas-*.md")))})


class HeaderOrder(Records):
    """R1: the header bullets appear in the template order."""

    def test_continuation_lines_are_accepted(self):
        self.write(edit(record(), "- 提案工作状态：IN PROGRESS。",
                        "- 提案工作状态：IN PROGRESS。\n  - 实现属于 cas/0.5/F00。\n  续行不是新的条目。"))
        self.assertAccepted()

    def test_order(self):
        text = record()
        cap = next(line for line in text.splitlines() if line.startswith("- 功能 / CAP"))
        tasks = next(line for line in text.splitlines() if line.startswith("- 功能任务"))
        self.write(text.replace(cap, "\0").replace(tasks, cap).replace("\0", tasks))
        self.assertRejected("R1", "out of template order")

    def test_missing(self):
        text = record()
        self.write("\n".join(line for line in text.splitlines() if not line.startswith("- 迁移说明")) + "\n")
        self.assertRejected("R1", "missing header bullet 迁移说明")

    def test_unexpected(self):
        self.write(edit(record(), "- 流程依据", "- 相关接口：System 一侧的需求。\n- 流程依据"))
        self.assertRejected("R1", "unexpected header bullet 相关接口")

    def test_duplicate(self):
        self.write(edit(record(), "- 流程依据", "- 提案工作状态：COMPLETE。\n- 流程依据"))
        self.assertRejected("R1", "duplicate header bullet 提案工作状态")


class ProposalId(Records):
    """R2: the ID matches CAS-[A-Z0-9]+-NNN, equals the title prefix and is unique."""

    def test_distinct_ids_are_accepted(self):
        self.write(record())
        self.write(record("CAS-B2-002", "beta", "BT"), "cas-beta.md")
        self.assertAccepted(count=2)

    def test_format(self):
        for ident in ("CAS-alpha-01", "CAS-ALPHA-００１"):
            with self.subTest(ident=ident):
                self.write(record().replace("CAS-ALPHA-001", ident))
                self.assertRejected("R2", f"invalid proposal ID {ident}")

    def test_title_prefix(self):
        self.write(edit(record(), "# CAS-ALPHA-001：", "# CAS-ALPHA-002："))
        self.assertRejected("R2", "title prefix does not equal the proposal ID CAS-ALPHA-001")

    def test_version_endings_are_accepted(self):
        rest = "/ 2；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。"
        for value in ("/ 2", "/ 2。", "/2；", "/ 2 ；说明。"):
            with self.subTest(value=value):
                self.write(edit(record(), rest, value))
                self.assertAccepted()

    def test_version_after_id(self):
        for value in ("CAS-ALPHA-001，版本 2", "`CAS-ALPHA-001` / ２", "`CAS-ALPHA-001` / 2３",
                      "`CAS-ALPHA-001` / 02", "`CAS-ALPHA-001` / 2x", "`CAS-ALPHA-001` / 2.1"):
            with self.subTest(value=value):
                self.write(edit(record(), "`CAS-ALPHA-001` / 2", value))
                self.assertRejected("R2", "code span followed by '/ <version>'")

    def test_title_without_separator(self):
        self.write(edit(record(), "# CAS-ALPHA-001：", "# CAS-ALPHA-001 "))
        self.assertRejected("R2", "title must read '# CAS-<主题>-<序号>：<标题>'")

    def test_missing_title(self):
        self.write(edit(record(), "# CAS-ALPHA-001：甲组件的规格\n", ""))
        self.assertRejected("R2", "record has no title")

    def test_unique_across_records(self):
        self.write(record())
        self.write(record(component="beta", prefix="BT"), "cas-beta.md")
        self.assertRejected("R2", "proposal ID CAS-ALPHA-001 is already used by archive/docs/proposals/cas-alpha.md")


class Location(Records):
    """R3: the location is a code span docs/domains/<域>/<组件>/ and is unique."""

    def test_domain_component_is_accepted(self):
        self.write(record().replace("docs/domains/cross-cutting/alpha/", "docs/domains/units-constants/dimension-system/"))
        self.assertAccepted()

    def test_pattern(self):
        for location in ("docs/conventions/alpha/", "docs/domains/cross-cutting/alpha",
                         "docs/domains/cross-cutting/Alpha/", "docs/domains/cross-cutting/alpha/contract.md"):
            with self.subTest(location=location):
                self.write(edit(record(), "`docs/domains/cross-cutting/alpha/` 的", f"`{location}` 的"))
                self.assertRejected("R3", f"location {location} is not")

    def test_code_span(self):
        self.write(edit(record(), "`docs/domains/cross-cutting/alpha/` 的", "docs/domains/cross-cutting/alpha/ 的"))
        self.assertRejected("R3", "must start with a code span")

    def test_unique_across_records(self):
        self.write(record())
        self.write(record("CAS-BETA-001", "alpha", "BT"), "cas-beta.md")
        self.assertRejected("R3", "location docs/domains/cross-cutting/alpha/ is already used")


class Versions(Records):
    """R4: the 版本 rows run 1..N, N is the header version, commits are hex or __MERGE__."""

    def test_full_hashes_and_several_commits_are_accepted(self):
        self.write(edit(record(), "PR #31 / `b401d4b`", "PR #31 / `b401d4b5a36f0c8e2d1f9a7b6c5d4e3f2a1b0c9d`；复核 PR #32 / `c0ffee1`"))
        self.assertAccepted()

    def test_gap(self):
        self.write(edit(edit(record(), "`CAS-ALPHA-001` / 2", "`CAS-ALPHA-001` / 3"),
                        "| 2 | 2026-10-19 |", "| 3 | 2026-10-19 |"))
        self.assertRejected("R4", "must run 1..N without gaps, found 1, 3")

    def test_version_digits(self):
        for version in ("³", "１", "01", "0"):
            with self.subTest(version=version):
                self.write(edit(record(), "| 1 | 2026-10-15 |", f"| {version} | 2026-10-15 |"))
                self.assertRejected("R4", f"invalid version {version}")

    def test_header_version(self):
        self.write(edit(record(), "`CAS-ALPHA-001` / 2", "`CAS-ALPHA-001` / 3"))
        self.assertRejected("R4", "last version row 2 does not equal the header version 3")

    def test_commit(self):
        for commit in ("HEAD", "b401d4", "B401D4B", "__PR__", "b401d4b5a36f0c8e2d1f9a7b6c5d4e3f2a1b0c9d0"):
            with self.subTest(commit=commit):
                self.write(edit(record(), "/ `b401d4b`", f"/ `{commit}`"))
                self.assertRejected("R4", f"invalid commit {commit}")

    def test_linked_commit_is_accepted(self):
        self.write(edit(record(), "PR #31 / `b401d4b`",
                        "PR #31 / [`b401d4b`](https://github.com/erthoaers/casxi-cas/commit/b401d4b)"))
        self.assertAccepted()

    def test_linked_commit(self):
        for old in ("PR #31 / `b401d4b`", "PR #52 / `17b4b19`"):
            with self.subTest(row=old):
                self.write(edit(record(), old, old.split("`")[0]
                                + "[`HEAD`](https://github.com/erthoaers/casxi-cas/commit/HEAD)"))
                self.assertRejected("R4", "invalid commit HEAD")

    def test_row_without_commit(self):
        self.write(edit(record(), "PR #31 / `b401d4b`", "PR #31"))
        self.assertRejected("R4", "version 1 names no casxi-cas commit")

    def test_columns(self):
        self.write(edit(record(), "| 版本 | 日期 | casxi-cas PR / 合并提交 |", "| 版本 | 日期 | 合并提交 |"))
        self.assertRejected("R4", "版本 table must have the columns")

    def test_missing_section(self):
        self.write(edit(record(), "## 版本\n", "## 版本记录\n"))
        self.assertRejected("R4", "missing section ## 版本")


class RemovedSections(Records):
    """R5: none of the sections that moved to casxi-cas remain."""

    def test_kept_sections_are_accepted(self):
        self.write(edit(record(), "## 待处理事项", "## 版本 2 的设计决定\n\n### 与规格变更清单的出入\n\n"
                        "```text\n## 契约对应\n```\n\n## 待处理事项"))
        self.assertAccepted()

    def test_removed_headings(self):
        for heading in REMOVED:
            for level in ("##", "###"):
                with self.subTest(heading=heading, level=level):
                    self.write(edit(record(), "## 待处理事项", f"{level} {heading}\n\n## 待处理事项"))
                    self.assertRejected("R5", f"removed section {heading} remains")


class RequirementIndex(Records):
    """R6: 需求索引 IDs match [A-Z]{2,5}-RNN, use one prefix and are unique across records."""

    def test_prefix_lengths_are_accepted(self):
        self.write(record(prefix="FP"))
        self.write(record("CAS-BETA-001", "beta", "ABCDE"), "cas-beta.md")
        self.assertAccepted(count=2)

    def test_format(self):
        for ident in ("AL-R1", "A-R01", "ABCDEF-R01", "al-R01", "AL-01", "AL-R０１"):
            with self.subTest(ident=ident):
                self.write(edit(record(), "| AL-R02 |", f"| {ident} |"))
                self.assertRejected("R6", f"invalid requirement ID {ident}")

    def test_one_prefix(self):
        self.write(edit(record(), "| AL-R02 |", "| BT-R02 |"))
        self.assertRejected("R6", "several prefixes: AL, BT")

    def test_duplicate_within_record(self):
        self.write(edit(record(), "| AL-R02 |", "| AL-R01 |"))
        self.assertRejected("R6", "duplicate requirement ID AL-R01")

    def test_unique_across_records(self):
        self.write(record())
        self.write(record("CAS-BETA-001", "beta", "AL"), "cas-beta.md")
        self.assertRejected("R6", "requirement ID AL-R01 is already used by archive/docs/proposals/cas-alpha.md")
        self.assertTrue(any("requirement prefix AL is already used" in error for error in self.errors()))

    def test_empty_index(self):
        text = "\n".join(line for line in record().splitlines() if not line.startswith("| AL-R0")) + "\n"
        self.write(text)
        self.assertRejected("R6", "lists no requirement")

    def test_missing_section(self):
        self.write(edit(record(), "## 需求索引", "## 需求"))
        self.assertRejected("R6", "missing section ## 需求索引")


class LevelThreeHeadings(Records):
    """R7: level-3 headings are unique within a record."""

    def test_per_version_headings_are_accepted(self):
        self.write(edit(record(), "## 待处理事项", "## 版本 3 的差异\n\n### 版本 3 的审查\n\n"
                        "### 版本 3 的决定\n\n## 待处理事项"))
        self.assertAccepted()

    def test_repeated_heading(self):
        self.write(edit(record(), "## 待处理事项", "### 审查\n\n## 版本 3 的差异\n\n### 审查\n\n## 待处理事项"))
        self.assertRejected("R7", "duplicate level-3 heading 审查")


if __name__ == "__main__":
    unittest.main()

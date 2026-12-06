"""Regression checks for what scripts/check_krepi_stages.py still judges: the work states of the progress overview's
project table and the retired ledger. The cases of the plans' reading, the dependency graph and guardrail 9 moved to
the extractor's tests with the checks in batch 1 (atlas/tests/stages/stages.test.ts), and those of each project, the
findings registers, the status rows and "下一步" of the current status pages in batch 2 (atlas/tests/stages/
projects.test.ts, findings.test.ts and status-pages.test.ts; koine/0.3/A01/T01, progress/data/koine-0.3/
a01-t01-port-map.tsv)."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest import mock

import check_krepi_stages
from check_krepi_stages import validate_krepi_stages, validate_overview

_spec = importlib.util.spec_from_file_location("check_docs", Path(__file__).with_name("check-docs.py"))
_check_docs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_check_docs)

ROOT = Path(__file__).resolve().parents[1]
PLAN = 'plans/krepi-0.1.md'
STATE = 'progress/projects/krepi-0.1.md'
OVERVIEW = 'plans/krepi.md'

FIXTURE_PLAN = '''# krepi 0.1

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| krepi/0.1/F00 | 基座 | 本节任务全部 COMPLETE |
| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F00/T00 | 仓库 | — | D1：初始提交 | — | S |
| krepi/0.1/F00/T01 | 工具链 | `krepi/0.1/F00/T00` | D1：固定版本 | — | M |
| krepi/0.1/F00/T02 | CI | `krepi/0.1/F00/T01` | D1：required 检查 | — | M |
| krepi/0.1/V00/T00 | 证明工程 | `krepi/0.1/F00/T01` | D1：布局 | — | M |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | `krepi/0.1/F00/T00` | 仓库 |
| 2 | `krepi/0.1/F00/T01` | 工具链 |
| 3 | `krepi/0.1/V00/T00` | 证明工程 |
| 4 | `krepi/0.1/F00/T02` | CI |

## 取消的任务

| 取消的 ID | 取消日期 | 原范围 | 继任 |
| --- | --- | --- | --- |
| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |
'''

FIXTURE_STATE = '''# krepi 0.1 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |
| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |
| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 队列第 1 位 |
'''

FIXTURE_OVERVIEW = ('# krepi\n\n首个任务为 `krepi/0.1/F00/T00`，基座为 krepi/0.1/F00/T00–T02。\n\n'
                    '9. 链深只计未完成任务、含自身，链深上限为 19。\n')
MIGRATION = 'plans/krepi-id-migration.md'
# The ledger keeps the IDs cancelled before it retired (ADR-0071); its header stands for the retired page's links,
# code-span paths and path:line citations. LEDGER_DIGEST plays LEDGER_SHA256 for it (Fixture.setUp).
FIXTURE_MIGRATION = '''# 旧编号对照

本页已退役，见 [迁移的例外](../docs/governance/documents.md#迁移的例外) 与 [编号规则](krepi.md#里程碑编号)；
目标全集 `plans/krepi-target-scope.md`，所引的行 `plans/krepi-0.1.md:3` 与 plans/krepi.md:5。

## 0.1 计划变更

### 作废编号

| 取消的 ID | 取消日期 | 原范围 | 继任 |
| --- | --- | --- | --- |
| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |

### 新增编号

无。
'''


# The fixture ledger is the retired page of every fixture (ADR-0071).
LEDGER_DIGEST = check_krepi_stages.ledger_digest(FIXTURE_MIGRATION, Path(MIGRATION))


class Fixture:
    """Fixture files written to a temporary root; FILES are (name, body) pairs, validate the checker."""

    FILES: tuple = ()
    validate = None

    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.root = Path(self.directory.name).resolve()
        self.docs = {}
        for name, body in self.FILES:
            self.write(name, body)
        patcher = mock.patch.object(check_krepi_stages, 'LEDGER_SHA256', LEDGER_DIGEST)
        patcher.start()
        self.addCleanup(patcher.stop)

    def tearDown(self):
        self.directory.cleanup()

    def write(self, name, body):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(body)
        self.docs[path.resolve()] = body

    def replace(self, name, old, new):
        path = (self.root / name).resolve()
        self.assertIn(old, self.docs[path])
        self.docs[path] = self.docs[path].replace(old, new, 1)

    def result(self):
        return self.validate(self.root, self.docs)

    def errors(self):
        return self.result()[0]

    def assertError(self, text):
        errors = self.errors()
        self.assertTrue(any(text in error for error in errors), errors)


README = 'progress/README.md'
README_TABLE = '| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n'
# The R-stage table below the project table is not read.
README_STAGES = ('\n## 跨项目阶段\n\n| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |\n| --- | --- | --- | --- |\n'
                 '| R03 串口计算器 | PLANNED | NOT RUN | 开始实际工作后登记联合证据 |\n')
README_FIXTURE = ('# 进度总览\n\n## 已启动项目\n\n' + README_TABLE
                  + '| casξ · kosmo | IN PROGRESS | [kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)；'
                    '[0.1 阶段计划](../plans/kosmo-0.1.md) |\n'
                  + '| casξ · koine | PLANNED | [koine 0.1 状态](projects/koine-0.1.md)；[0.1 阶段计划](../plans/koine-0.1.md) |\n'
                  + README_STAGES)
STATUS_HEADER = '| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n'
# kosmo has started work; every status row of koine is PLANNED, and a finding row is not a status row.
STARTED_PAGE = ('# kosmo 0.1\n\n' + STATUS_HEADER + '| kosmo/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |\n'
                '| kosmo/0.1/F00/T00 | COMPLETE | PASS | D1 勾选 |\n| kosmo/0.1/F00/T01 | PLANNED | NOT RUN | — |\n')
PLANNED_PAGE = ('# koine 0.1\n\n' + STATUS_HEADER + '| koine/0.1/A00 | PLANNED | NOT RUN | CI |\n'
                '| `koine/0.1/A00/T00` | PLANNED | NOT RUN | — |\n\n## 发现登记\n\n'
                '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n'
                '| DD-01 | 2026-11-18 | OPEN | 开工 | 缺漏 | — | — |\n')
# casxi-build@ae0f6469, before casxi-build #467: rows 11 and 12 of the overview wrote kosmo and kyto as PLANNED while
# both status pages had started work. Excerpts of the two rows and of the status rows of the two pages, notes shortened.
REGRESSION_README = ('# 进度总览\n\n## 已启动项目\n\n' + README_TABLE
                     + '| casξ · kosmo | PLANNED | [kosmo 0.1 状态](projects/kosmo-0.1.md)；任务定义见 '
                       '[0.1 阶段计划](../plans/kosmo-0.1.md)，…；任务尚未开工；本地记录，Linear 尚未登记 |\n'
                     + '| casξ · kyto | PLANNED | [kyto 0.1 状态](projects/kyto-0.1.md)；任务定义见 '
                       '[0.1 阶段计划](../plans/kyto-0.1.md)，…；仓库 2026-11-08 建立，2026-11-10 转公开，任务尚未开工；'
                       '本地记录，Linear 尚未登记 |\n')
REGRESSION_KOSMO = ('# kosmo 0.1 阶段：当前状态\n\n' + STATUS_HEADER
                    + '| kosmo/0.1/F01 | IN PROGRESS | NOT RUN | 一行输入与公式转换；2 个任务；T00 COMPLETE |\n'
                    + '| kosmo/0.1/F01/T00 | COMPLETE | PASS | D1–D6 勾选；… |\n'
                    + '| kosmo/0.1/F01/T01 | PLANNED | NOT RUN | 队列第 10 位；dev.1；… |\n')
REGRESSION_KYTO = ('# kyto 0.1 阶段：当前状态\n\n' + STATUS_HEADER
                   + '| kyto/0.1/H00 | IN PROGRESS | NOT RUN | HIL 首版；… |\n'
                   + '| kyto/0.1/H00/T00 | COMPLETE | PASS | D1–D6 勾选；… |\n'
                   + '| kyto/0.1/H00/T02 | BLOCKED | NOT RUN | 停在批 3；… |\n'
                   + '| kyto/0.1/H00/T03 | PLANNED | NOT RUN | 队列第 4 位；… |\n')


# A status page is a page of progress/projects/ with the stage plan of the same name (OD-D90, the answer to DD-141).
STAGE_PLAN = '# 阶段计划\n'
NOT_A_STATUS_PAGE = ('progress/README.md:7: the first link of the record cell of casξ · kosmo is not a stage status '
                     'page progress/projects/<project>-<stage>.md with the stage plan plans/<project>-<stage>.md')


class OverviewStates(Fixture, unittest.TestCase):
    """The work state of each overview row against the stage status page its first link names."""

    FILES = ((README, README_FIXTURE), ('progress/projects/kosmo-0.1.md', STARTED_PAGE),
             ('progress/projects/koine-0.1.md', PLANNED_PAGE), ('plans/kosmo-0.1.md', STAGE_PLAN),
             ('plans/koine-0.1.md', STAGE_PLAN), ('plans/kyto-0.1.md', STAGE_PLAN))
    validate = staticmethod(validate_overview)

    def test_fixture_is_valid(self):
        self.assertEqual(self.result(), ([], {'overview_rows': 2}))

    def test_casxi_build_467_regression(self):
        self.write(README, REGRESSION_README)
        self.write('progress/projects/kosmo-0.1.md', REGRESSION_KOSMO)
        self.write('progress/projects/kyto-0.1.md', REGRESSION_KYTO)
        self.assertEqual(self.result(), ([
            'progress/README.md:7: casξ · kosmo is written PLANNED, but progress/projects/kosmo-0.1.md gives '
            'IN PROGRESS (it has started work)',
            'progress/README.md:8: casξ · kyto is written PLANNED, but progress/projects/kyto-0.1.md gives '
            'IN PROGRESS (it has started work)'], {'overview_rows': 2}))

    def test_started_page_written_planned(self):
        self.replace(README, '| casξ · kosmo | IN PROGRESS |', '| casξ · kosmo | PLANNED |')
        self.assertEqual(self.errors(), ['progress/README.md:7: casξ · kosmo is written PLANNED, but '
                                         'progress/projects/kosmo-0.1.md gives IN PROGRESS (it has started work)'])

    def test_planned_page_written_in_progress(self):
        self.replace(README, '| casξ · koine | PLANNED |', '| casξ · koine | IN PROGRESS |')
        self.assertEqual(self.errors(), ['progress/README.md:8: casξ · koine is written IN PROGRESS, but '
                                         'progress/projects/koine-0.1.md gives PLANNED (every status row of it is '
                                         'PLANNED)'])

    def test_a_third_value_is_an_error(self):
        original = dict(self.docs)
        for value in ('BLOCKED', 'COMPLETE'):
            with self.subTest(value=value):
                self.docs = dict(original)
                self.replace(README, '| casξ · kosmo | IN PROGRESS |', f'| casξ · kosmo | {value} |')
                self.assertEqual(self.errors(), [
                    f'progress/README.md:7: casξ · kosmo is written {value}, but a project row is PLANNED or '
                    'IN PROGRESS; progress/projects/kosmo-0.1.md gives IN PROGRESS (it has started work)'])

    def test_the_first_link_names_a_status_page(self):
        record = '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)；[0.1 阶段计划](../plans/kosmo-0.1.md)'
        original = dict(self.docs)
        for written in ('kosmo 0.1 状态', '[0.1 阶段计划](../plans/kosmo-0.1.md)；[kosmo 0.1 状态](projects/kosmo-0.1.md)',
                        '[kosmo 0.2 状态](projects/kosmo-0.2.md)', '[kosmo 交付计划](../plans/kosmo.md)'):
            with self.subTest(written=written):
                self.docs = dict(original)
                self.replace(README, record, written)
                self.assertEqual(self.errors(), [NOT_A_STATUS_PAGE])

    # D3 of koine/0.2/A00/T01 (progress/data/koine-0.2/a00-t01-d3-differences.tsv).

    def test_k1_a_page_without_status_rows_gives_planned(self):
        # DD-141 (1), answered by OD-D90: such a page gives PLANNED, as "every status row is PLANNED" reads.
        self.write('progress/projects/koine-0.1.md', '# koine 0.1\n\n暂无状态行。\n')
        self.assertEqual(self.errors(), [])
        self.replace(README, '| casξ · koine | PLANNED |', '| casξ · koine | IN PROGRESS |')
        self.assertEqual(self.errors(), ['progress/README.md:8: casξ · koine is written IN PROGRESS, but '
                                         'progress/projects/koine-0.1.md gives PLANNED (every status row of it is '
                                         'PLANNED)'])

    def test_k2_text_after_the_state_is_a_third_value(self):
        self.replace(README, '| casξ · kosmo | IN PROGRESS |', '| casξ · kosmo | IN PROGRESS（试） |')
        self.assertEqual(self.errors(), [
            'progress/README.md:7: casξ · kosmo is written IN PROGRESS（试）, but a project row is PLANNED or '
            'IN PROGRESS; progress/projects/kosmo-0.1.md gives IN PROGRESS (it has started work)'])

    def test_k3_an_autolink_is_the_first_link(self):
        record = '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)'
        original = dict(self.docs)
        for first in ('<https://github.com/casxi-lab/kosmo>', 'https://github.com/casxi-lab/kosmo',
                      '仓库 www.example.com', '[仓库][repo]', '<kosmo@example.com>'):
            with self.subTest(first=first):
                self.docs = dict(original)
                self.replace(README, record, f'{first}；{record}')
                self.replace(README, README_STAGES, README_STAGES + '\n[repo]: https://github.com/casxi-lab/kosmo\n')
                self.assertEqual(self.errors(), [NOT_A_STATUS_PAGE])
        # Code spans, raw HTML, images and undefined labels are no links; the status page after them is the first link.
        for before in ('`<https://x.example>`', '![图](../plans/kosmo-0.1.md)', '[未定义]', 'ahttps://x.example',
                       '<a href="https://github.com/casxi-lab/kosmo">仓库</a>', '<!-- https://x.example -->'):
            with self.subTest(before=before):
                self.docs = dict(original)
                self.replace(README, record, f'{before}；{record}')
                self.assertEqual(self.errors(), [])

    def test_k4_a_reference_link_is_the_first_link(self):
        record = '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)；[0.1 阶段计划](../plans/kosmo-0.1.md)'
        original = dict(self.docs)
        for written in ('[kosmo 0.1 状态][s]；[0.1 阶段计划](../plans/kosmo-0.1.md)',
                        '[KOSMO 0.1 状态][]；[0.1 阶段计划](../plans/kosmo-0.1.md)',
                        '[kosmo  0.1 状态]；[0.1 阶段计划](../plans/kosmo-0.1.md)'):
            with self.subTest(written=written):
                self.docs = dict(original)
                self.replace(README, record, written)
                self.replace(README, README_STAGES, README_STAGES + '\n[s]: projects/kosmo-0.1.md\n'
                                                    '[kosmo 0.1 状态]: <projects/kosmo-0.1.md#下一步>\n')
                self.assertEqual(self.errors(), [])
        self.docs = dict(original)
        self.replace(README, record, '[kosmo 0.1 计划][p]；[kosmo 0.1 状态](projects/kosmo-0.1.md)')
        self.replace(README, README_STAGES, README_STAGES + '\n[p]: ../plans/kosmo-0.1.md\n')
        self.assertEqual(self.errors(), [NOT_A_STATUS_PAGE])
        # The other ways CommonMark writes the same first link: a definition indented by up to three spaces, a link text
        # with escaped or balanced brackets (nested too) or with a code span or raw HTML holding a bracket, spaces
        # around the destination and a title in "", '' or ().
        for written in ('[kosmo 0.1 状态][t]', '[kosmo \\] 状态](projects/kosmo-0.1.md)',
                        '[kosmo [0.1] 状态](projects/kosmo-0.1.md)', '[kosmo [0.1 [甲]] 状态](projects/kosmo-0.1.md)',
                        '[kosmo `]` 状态](projects/kosmo-0.1.md)', '[kosmo `[` 状态](projects/kosmo-0.1.md)',
                        '[<span title="]">kosmo</span>](projects/kosmo-0.1.md)',
                        '[kosmo 0.1 状态]( projects/kosmo-0.1.md )',
                        '[kosmo 0.1 状态](projects/kosmo-0.1.md "kosmo")',
                        "[kosmo 0.1 状态](projects/kosmo-0.1.md 'kosmo')",
                        '[kosmo 0.1 状态](projects/kosmo-0.1.md (kosmo))'):
            with self.subTest(written=written):
                self.docs = dict(original)
                self.replace(README, record, f'{written}；[0.1 阶段计划](../plans/kosmo-0.1.md)')
                self.replace(README, README_STAGES, README_STAGES + '\n   [t]: projects/kosmo-0.1.md\n')
                self.assertEqual(self.errors(), [])
        # A line with more after the destination and its title defines no label; the plan is then the first link.
        self.docs = dict(original)
        self.replace(README, record, '[kosmo 0.1 状态][u]；[0.1 阶段计划](../plans/kosmo-0.1.md)')
        self.replace(README, README_STAGES, README_STAGES + '\n[u]: projects/kosmo-0.1.md "kosmo" 另有文字\n')
        self.assertEqual(self.errors(), [NOT_A_STATUS_PAGE])

    def test_k5_a_status_page_has_its_stage_plan(self):
        # DD-141 (2), answered by OD-D90: only a page with the stage plan of the same name is a stage status page.
        del self.docs[(self.root / 'plans/kosmo-0.1.md').resolve()]
        self.assertEqual(self.errors(), [NOT_A_STATUS_PAGE])
        # A project the extractor reads no other pages of: its page is a status page when its stage plan exists.
        self.write('progress/projects/kamp-0.1.md', '# kamp 0.1\n\n' + STATUS_HEADER
                   + '| kamp/0.1/F00 | IN PROGRESS | NOT RUN | — |\n')
        self.replace(README, '[kosmo 0.1 状态](projects/kosmo-0.1.md#下一步)', '[kamp 0.1 状态](projects/kamp-0.1.md)')
        self.assertEqual(self.errors(), [NOT_A_STATUS_PAGE])
        self.write('plans/kamp-0.1.md', STAGE_PLAN)
        self.assertEqual(self.errors(), [])

    def test_rows_keep_three_cells(self):
        self.replace(README, '| casξ · koine | PLANNED |', '| casξ · koine | PLANNED | — |')
        self.assertError('progress/README.md:8: a project row has the cells Project | 工作状态 | 当前权威记录')

    def test_the_project_table_is_required(self):
        self.replace(README, '| Project | 工作状态 | 当前权威记录 |', '| 项目 | 工作状态 | 当前权威记录 |')
        self.assertEqual(self.result(), (['progress/README.md: no project table with the header '
                                          'Project | 工作状态 | 当前权威记录'], {'overview_rows': 0}))

    def test_without_the_overview_nothing_is_checked(self):
        del self.docs[(self.root / README).resolve()]
        self.assertEqual(self.result(), ([], {}))

    def test_check_docs_runs_the_check(self):
        self.assertIs(_check_docs.validate_overview, validate_overview)


class LedgerRetirement(Fixture, unittest.TestCase):
    """The retired krepi ID ledger (ADR-0071): after the retirement it changes only by the migration exceptions and
    by pinning its path:line citations (koine/0.2/G00/T01 start record, D1)."""

    FILES = ((PLAN, FIXTURE_PLAN), (STATE, FIXTURE_STATE), (OVERVIEW, FIXTURE_OVERVIEW), (MIGRATION, FIXTURE_MIGRATION))
    validate = staticmethod(validate_krepi_stages)
    ARCHIVED = 'archive/' + MIGRATION
    RETIRED = 'plans/krepi-id-migration.md: the krepi ID ledger is retired since ADR-0071'

    def ledger_errors(self):
        return [error for error in self.errors() if 'krepi ID ledger' in error]

    # Changes that the check reports.

    def test_appended_section(self):
        self.replace(MIGRATION, '### 新增编号\n\n无。\n', '### 新增编号\n\n无。\n\n## 0.2 计划变更\n\n无。\n')
        self.assertError(self.RETIRED)

    def test_table_cell_changed(self):
        self.replace(MIGRATION, '| 旧证明目标 | krepi/0.1/V00/T00 |', '| 旧证明目的 | krepi/0.1/V00/T00 |')
        self.assertError(self.RETIRED)

    def test_line_number_changed(self):
        self.replace(MIGRATION, '`plans/krepi-0.1.md:3`', '`plans/krepi-0.1.md:4`')
        self.assertError(self.RETIRED)

    def test_anchor_changed(self):
        self.replace(MIGRATION, 'documents.md#迁移的例外', 'documents.md#冻结清单')
        self.assertError(self.RETIRED)

    def test_link_to_another_file(self):
        self.replace(MIGRATION, '](krepi.md#里程碑编号)', '](krepi-0.1.md#里程碑编号)')
        self.assertError(self.RETIRED)

    def test_line_deleted(self):
        self.replace(MIGRATION, '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |\n', '')
        self.assertError(self.RETIRED)

    def test_message_gives_the_diff_command(self):
        self.replace(MIGRATION, '### 新增编号\n\n无。', '### 新增编号\n\n有。')
        self.assertError(f'git diff $(git log -1 --format=%H -S {LEDGER_DIGEST} -- scripts/check_krepi_stages.py) -- '
                         f'{MIGRATION} {self.ARCHIVED}')

    def test_both_places(self):
        self.write(self.ARCHIVED, FIXTURE_MIGRATION)
        self.assertEqual(self.ledger_errors(), [
            f'{MIGRATION}: the retired krepi ID ledger stays at exactly one of {MIGRATION} and {self.ARCHIVED}, '
            f'found {MIGRATION} and {self.ARCHIVED} (ADR-0071)'])

    def test_neither_place(self):
        del self.docs[(self.root / MIGRATION).resolve()]
        self.assertEqual(self.ledger_errors(), [
            f'{MIGRATION}: the retired krepi ID ledger stays at exactly one of {MIGRATION} and {self.ARCHIVED}, '
            'found neither (ADR-0071)'])

    # Changes that the check admits.

    def test_unchanged(self):
        self.assertEqual(self.errors(), [])

    def test_link_target_moved_into_archive(self):
        self.replace(MIGRATION, '](../docs/governance/documents.md#', '](../archive/docs/governance/documents.md#')
        self.assertEqual(self.errors(), [])

    def test_code_span_path_moved_into_archive(self):
        self.replace(MIGRATION, '`plans/krepi-target-scope.md`', '`archive/plans/krepi-target-scope.md`')
        self.replace(MIGRATION, '`plans/krepi-0.1.md:3`', '`archive/plans/krepi-0.1.md:3`')
        self.replace(MIGRATION, ' plans/krepi.md:5', ' archive/plans/krepi.md:5')
        self.assertEqual(self.errors(), [])

    def test_citations_pinned(self):
        self.replace(MIGRATION, '`plans/krepi-0.1.md:3`', '`koine@0123abcd:plans/krepi-0.1.md:3`')
        self.replace(MIGRATION, ' plans/krepi.md:5', ' koine@0123abcd:plans/krepi.md:5')
        self.assertEqual(self.errors(), [])

    def test_page_moved_into_archive(self):
        # Moved under archive/, its links to files that stay are one ../ longer and same-directory links name
        # plans/ (migration exception 3). The cancelled-ID table at the old path is another check's concern.
        moved = (FIXTURE_MIGRATION.replace('](../docs/', '](../../docs/')
                 .replace('](krepi.md#', '](../../plans/krepi.md#'))
        self.assertNotEqual(moved, FIXTURE_MIGRATION)
        del self.docs[(self.root / MIGRATION).resolve()]
        (self.root / MIGRATION).unlink()
        self.write(self.ARCHIVED, moved)
        self.assertEqual(self.ledger_errors(), [])

    def test_root_without_stage_plans(self):
        for name in (PLAN, MIGRATION):
            del self.docs[(self.root / name).resolve()]
            (self.root / name).unlink()
        self.assertEqual(self.ledger_errors(), [])

    def test_normal_form(self):
        # (1) links resolved from the page's directory without archive/, anchors kept; (2) archive/ dropped from
        # code-span paths and before ":<line>"; (3) "<key>@<commit>:" before a path removed.
        text = ('[a](../../archive/docs/x.md#b) [c](krepi.md) [d](#e) [f](https://example.org/g)\n'
                '`archive/plans/x.md` archive/plans/y.md:3 `koine@0123abcd:plans/z.md:4` 见 archive/ 目录\n')
        self.assertEqual(check_krepi_stages.ledger_normal(text, Path(self.ARCHIVED)),
                         '[a](docs/x.md#b) [c](plans/krepi.md) [d](#e) [f](https://example.org/g)\n'
                         '`plans/x.md` plans/y.md:3 `plans/z.md:4` 见 archive/ 目录')


# A stage split by milestone (ADR-0066 decisions 2–5; DD-176 of koine/0.2/A01/T02): the fixture stage as an index plan
# and status page, and a plan page and a status page per milestone. The overview names the index status page.
SPLIT_PLAN_F00 = 'plans/krepi-0.1-f00.md'
SPLIT_PLAN_V00 = 'plans/krepi-0.1-v00.md'
SPLIT_STATE_F00 = 'progress/projects/krepi-0.1-f00.md'
SPLIT_STATE_V00 = 'progress/projects/krepi-0.1-v00.md'
TASK_HEADER = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n'
SPLIT_FIXTURE_PLAN = '''# krepi 0.1

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| krepi/0.1/F00 | 基座 | 本节任务全部 COMPLETE |
| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |

### krepi/0.1/F00 基座

导言、退出条件与任务表见 [里程碑页](krepi-0.1-f00.md)。

### krepi/0.1/V00 证明

导言、退出条件与任务表见 [里程碑页](krepi-0.1-v00.md)。

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | `krepi/0.1/F00/T00` | 仓库 |
| 2 | `krepi/0.1/F00/T01` | 工具链 |
| 3 | `krepi/0.1/V00/T00` | 证明工程 |
| 4 | `krepi/0.1/F00/T02` | CI |

## 取消的任务

| 取消的 ID | 取消日期 | 原范围 | 继任 |
| --- | --- | --- | --- |
| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |
'''
SPLIT_FIXTURE_PLAN_F00 = ('# krepi/0.1/F00 基座\n\n[krepi 0.1](krepi-0.1.md) 的里程碑页。\n\n' + TASK_HEADER
                          + '| krepi/0.1/F00/T00 | 仓库 | — | D1：初始提交 | — | S |\n'
                          '| krepi/0.1/F00/T01 | 工具链 | `krepi/0.1/F00/T00` | D1：固定版本 | — | M |\n'
                          '| krepi/0.1/F00/T02 | CI | `krepi/0.1/F00/T01` | D1：required 检查 | — | M |\n')
SPLIT_FIXTURE_PLAN_V00 = ('# krepi/0.1/V00 证明\n\n[krepi 0.1](krepi-0.1.md) 的里程碑页。\n\n' + TASK_HEADER
                          + '| krepi/0.1/V00/T00 | 证明工程 | `krepi/0.1/F00/T01` | D1：布局 | — | M |\n')
SPLIT_FIXTURE_STATE = ('# krepi 0.1 状态\n\n' + STATUS_HEADER
                       + '| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座；3 个任务；T00 IN PROGRESS |\n'
                       '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明；1 个任务 |\n\n## 任务\n\n'
                       '- [krepi/0.1/F00 基座](krepi-0.1-f00.md)\n- [krepi/0.1/V00 证明](krepi-0.1-v00.md)\n\n## 下一步\n\n'
                       '按 [推进队列](../../plans/krepi-0.1.md#推进队列) 投影。\n\n'
                       '1. `krepi/0.1/F00/T00`（活动，已开工）：批 1，D1；剩余预算 S，≤1 PR，用 0。\n')
SPLIT_FIXTURE_STATE_F00 = ('# krepi/0.1/F00 基座\n\n[krepi 0.1 状态](krepi-0.1.md) 的里程碑页。\n\n' + STATUS_HEADER
                           + '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 开工 |\n')
SPLIT_FIXTURE_STATE_V00 = ('# krepi/0.1/V00 证明\n\n[krepi 0.1 状态](krepi-0.1.md) 的里程碑页。\n\n' + STATUS_HEADER
                           + '| krepi/0.1/V00/T00 | PLANNED | NOT RUN | 未开工 |\n')
SPLIT_README = ('# 进度总览\n\n' + README_TABLE
                + '| casξ · krepi | IN PROGRESS | [krepi 0.1 状态](projects/krepi-0.1.md)；'
                  '[0.1 阶段计划](../plans/krepi-0.1.md) |\n')


class SplitStages(Fixture, unittest.TestCase):
    """ADR-0066 decisions 2–5 (DD-176 of koine/0.2/A01/T02): the overview of a stage split by milestone. How the pages
    of a split stage are read, and their status rows, are the extractor's tests (atlas/tests/stages/stages.test.ts and
    status-pages.test.ts)."""

    FILES = ((PLAN, SPLIT_FIXTURE_PLAN), (SPLIT_PLAN_F00, SPLIT_FIXTURE_PLAN_F00), (SPLIT_PLAN_V00, SPLIT_FIXTURE_PLAN_V00),
             (STATE, SPLIT_FIXTURE_STATE), (SPLIT_STATE_F00, SPLIT_FIXTURE_STATE_F00),
             (SPLIT_STATE_V00, SPLIT_FIXTURE_STATE_V00), (OVERVIEW, FIXTURE_OVERVIEW), (MIGRATION, FIXTURE_MIGRATION),
             (README, SPLIT_README))
    validate = staticmethod(validate_krepi_stages)

    def test_the_overview_reads_the_milestone_pages(self):
        # Only a task row on a milestone page has started work; the milestone rows of the index page say PLANNED.
        self.replace(STATE, '| krepi/0.1/F00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00 | PLANNED | NOT RUN |')
        self.replace(README, '| casξ · krepi | IN PROGRESS |', '| casξ · krepi | PLANNED |')
        errors, _ = validate_overview(self.root, self.docs)
        self.assertEqual(errors, [f'{README}:5: casξ · krepi is written PLANNED, but progress/projects/krepi-0.1.md '
                                  'gives IN PROGRESS (it has started work)'])


class RepositoryStages(unittest.TestCase):
    """The retired ledger of the repository reads the same in check-docs. That the committed stage plans and status pages
    satisfy the rules ported to the extractor is its test now (atlas/tests/stages/*.test.ts, koine/0.3/A01/T01
    batches 1 and 2); check-docs still runs this module on them until batch 3 deletes it."""

    def test_ledger_reads_the_same_in_check_docs(self):
        # check-docs passes the ledger as prose (front matter and fences blanked); it has neither, so the digest is
        # that of the file.
        text = (ROOT / MIGRATION).read_text()
        prose = _check_docs.prose(text, Path(MIGRATION), [])
        self.assertEqual(check_krepi_stages.ledger_digest(prose, Path(MIGRATION)),
                         check_krepi_stages.ledger_digest(text, Path(MIGRATION)))


if __name__ == '__main__':
    unittest.main()

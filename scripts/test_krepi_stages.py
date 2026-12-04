"""Regression checks for stage-scoped milestones in the krepi stage format (krepi/…, kalyx/…, kosmo/…, kyto/…
and koine/…), for the work states of the progress overview's project table, and for the status rows and "下一步" of
the current stage status pages."""
import datetime
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest import mock

import check_krepi_stages
from check_krepi_stages import (DEPTH_LIMIT, HANDOFF_LIMIT, KALYX, KOINE, KOSMO, KYTO, validate_kalyx_stages,
                                validate_koine_stages, validate_kosmo_stages, validate_krepi_stages,
                                validate_kyto_stages, validate_overview)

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
                    f'9. 链深只计未完成任务、含自身，链深上限为 {DEPTH_LIMIT}。\n')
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


KALYX_PLAN = 'plans/kalyx-0.1.md'
KALYX_STATE = 'progress/projects/kalyx-0.1.md'
KALYX_OVERVIEW = 'plans/kalyx.md'

# The kalyx plan may name krepi tasks (here as a dependency); they are checked by the krepi run only.
KALYX_FIXTURE_PLAN = '''# kalyx 0.1

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| kalyx/0.1/F00 | 工程基座 | 本节任务全部 COMPLETE |
| kalyx/0.1/F01 | 底层概念 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| kalyx/0.1/F00/T00 | 仓库规则 | `krepi/0.1/F00/T00` | D1：规则 | — | M |
| kalyx/0.1/F00/T01 | 答案向量 | `kalyx/0.1/F00/T00` | D1：向量 | — | S |
| kalyx/0.1/F01/T00 | 接口约定 | `kalyx/0.1/F00/T00` | D1：约定 | `kalyx/0.1/F00/T01` | M |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | `kalyx/0.1/F00/T00` | 仓库规则 |
| 2 | `kalyx/0.1/F01/T00` | 接口约定 |
| 3 | `kalyx/0.1/F00/T01` | 答案向量 |

## 取消的任务

| 取消的 ID | 取消日期 | 原范围 | 继任 |
| --- | --- | --- | --- |
| kalyx/0.1/F01/T01 | 2026-11-06 | 旧接口 | `kalyx/0.1/F01/T00` |
'''

KALYX_FIXTURE_STATE = '''# kalyx 0.1 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.1/F00 | IN PROGRESS | NOT RUN | 工程基座 |
| kalyx/0.1/F01 | PLANNED | NOT RUN | 底层概念 |
| kalyx/0.1/F00/T00 | IN PROGRESS | NOT RUN | 队列第 1 位 |
'''

KALYX_FIXTURE_OVERVIEW = ('# kalyx\n\n首个任务为 `kalyx/0.1/F00/T00`，基座为 kalyx/0.1/F00/T00–T01。\n\n'
                          f'链深只计未完成任务、含自身，链深上限为 {KALYX.depth_limit}。\n')

KOSMO_PLAN = 'plans/kosmo-0.1.md'
KOSMO_STATE = 'progress/projects/kosmo-0.1.md'
KOSMO_OVERVIEW = 'plans/kosmo.md'

# The kosmo plan names kalyx and krepi tasks in its exclusions; those runs check them, the kosmo run does not.
KOSMO_FIXTURE_PLAN = '''# kosmo 0.1

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| kosmo/0.1/F00 | 基座与设计规则 | 本节任务全部 COMPLETE |
| kosmo/0.1/F01 | 一行输入 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| kosmo/0.1/F00/T00 | 仓库规则 | — | D1：规则 | `kosmo/0.1/F01/T00` | M |
| kosmo/0.1/F00/T01 | 设计规则 | — | D1：ADR | `krepi/0.1/F00/T00` | M |
| kosmo/0.1/F01/T00 | 编辑结构 | `kosmo/0.1/F00/T00`、`kosmo/0.1/F00/T01` | D1：结构 | `kalyx/0.1/F00/T00` | M |

## 版本检查点

| 版本（标签） | 标题 | 任务 | 队列位次 | 检查点门之外的要求 |
| --- | --- | --- | --- | --- |
| `v0.1.0` | 主机上的一行输入 | `kosmo/0.1/F00`–`kosmo/0.1/F01`（3 项） | #1–#3 | 阶段门 |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | `kosmo/0.1/F00/T00` | 仓库规则 |
| 2 | `kosmo/0.1/F00/T01` | 设计规则 |
| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |
'''

KOSMO_FIXTURE_STATE = '''# kosmo 0.1 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.1/F00 | PLANNED | NOT RUN | 基座与设计规则 |
| kosmo/0.1/F01 | PLANNED | NOT RUN | 一行输入 |
| kosmo/0.1/F00/T00 | PLANNED | NOT RUN | 队列第 1 位 |
'''

KOSMO_FIXTURE_OVERVIEW = ('# kosmo\n\n首个任务为 `kosmo/0.1/F00/T00`，基座为 kosmo/0.1/F00/T00–T01。\n\n'
                          f'链深只计未完成任务、含自身，链深上限为 {KOSMO.depth_limit}。\n')


KYTO_PLAN = 'plans/kyto-0.1.md'
KYTO_STATE = 'progress/projects/kyto-0.1.md'
KYTO_OVERVIEW = 'plans/kyto.md'

# The kyto plan writes a krepi task and the prerequisites between electrical selection and the form, which wait on
# each other, in the criteria (ADR-0036); they are not dependencies, and the krepi run checks the krepi ID.
KYTO_FIXTURE_PLAN = '''# kyto 0.1

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| kyto/0.1/H00 | HIL 首版 | 本节任务全部 COMPLETE |
| kyto/0.1/E00 | 选型 | 本节任务全部 COMPLETE |
| kyto/0.1/M00 | 工具与草模 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| kyto/0.1/H00/T00 | 工具基座 | — | D1：工作区 | `kyto/0.1/H00/T01`–`kyto/0.1/H00/T03` | M |
| kyto/0.1/H00/T01 | 判定规则 | `kyto/0.1/H00/T00` | D1：契约 | — | M |
| kyto/0.1/H00/T02 | 实物驱动 | `kyto/0.1/H00/T01` | D1：驱动 | — | M |
| kyto/0.1/H00/T03 | 自检 | `kyto/0.1/H00/T02` | D1：自检 | — | M |
| kyto/0.1/E00/T00 | 产品屏 | — | D1：提案 | — | M |
| kyto/0.1/E00/T01 | 键盘 | — | D1：提案 | — | M |
| kyto/0.1/E00/T02 | 电源 | — | D1：提案；D5：等 `kyto/0.1/M00/T01` 的形态 ADR | — | M |
| kyto/0.1/M00/T00 | 工具链 | — | D1：提案 | — | M |
| kyto/0.1/M00/T01 | 形态 | — | D1：尺寸取自 `kyto/0.1/E00/T00`–`kyto/0.1/E00/T02`；D3：对照 `krepi/0.1/F01/T04` | — | M |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| P0 | — | 本计划变更 |
| 1 | `kyto/0.1/H00/T00` | 工具基座 |
| 2 | `kyto/0.1/H00/T01` | 判定规则 |
| 3 | `kyto/0.1/H00/T02` | 实物驱动 |
| 4 | `kyto/0.1/H00/T03` | 自检 |
| 5 | `kyto/0.1/E00/T00` | 产品屏 |
| 6 | `kyto/0.1/E00/T01` | 键盘 |
| 7 | `kyto/0.1/E00/T02` | 电源 |
| 8 | `kyto/0.1/M00/T00` | 工具链 |
| 9 | `kyto/0.1/M00/T01` | 形态 |
'''

KYTO_FIXTURE_STATE = '''# kyto 0.1 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyto/0.1/H00 | PLANNED | NOT RUN | HIL 首版 |
| kyto/0.1/E00 | PLANNED | NOT RUN | 选型 |
| kyto/0.1/M00 | PLANNED | NOT RUN | 工具与草模 |
| kyto/0.1/H00/T00 | PLANNED | NOT RUN | 队列第 1 位 |
'''

KYTO_FIXTURE_OVERVIEW = ('# kyto\n\n主线 E 为电气设计、M 为结构设计、H 为 HIL。\n\n'
                         f'链深只计未完成任务、含自身，链深上限为 {KYTO.depth_limit}。\n')


KOINE_PLAN = 'plans/koine-0.1.md'
KOINE_STATE = 'progress/projects/koine-0.1.md'
KOINE_OVERVIEW = 'plans/koine.md'

# koine has the G, C, A and X streams (ADR-0054); like kyto it writes cross-project prerequisites in the criteria.
KOINE_FIXTURE_PLAN = '''# koine 0.1

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| koine/0.1/G00 | 文档模型 | 本节任务全部 COMPLETE |
| koine/0.1/A00 | CI | 本节任务全部 COMPLETE |
| koine/0.1/C00 | 回填与归档 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| koine/0.1/G00/T00 | 类别与生命周期 ADR | — | D1：类别表 | 迁移（`koine/0.1/C00/T00`） | S |
| koine/0.1/A00/T00 | CI | — | D1：工作流；D2：告知 `krepi/0.1/F00/T02` 的会话 | — | S |
| koine/0.1/C00/T00 | 归档迁移 | `koine/0.1/G00/T00` | D1：迁移 | — | M |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| P0 | — | 立项 |
| 1 | `koine/0.1/A00/T00` | CI |
| 2 | `koine/0.1/G00/T00` | 类别与生命周期 |
| 3 | `koine/0.1/C00/T00` | 归档迁移 |
'''

KOINE_FIXTURE_STATE = '''# koine 0.1 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00 | PLANNED | NOT RUN | 文档模型 |
| koine/0.1/A00 | PLANNED | NOT RUN | CI |
| koine/0.1/C00 | PLANNED | NOT RUN | 回填与归档 |
| koine/0.1/A00/T00 | PLANNED | NOT RUN | 队列第 1 位 |
'''

KOINE_FIXTURE_OVERVIEW = f'# koine\n\n链深只计未完成任务、含自身，链深上限为 {KOINE.depth_limit}。\n'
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


class FixtureStages(Fixture, unittest.TestCase):
    """Each rule against a small stage plan, independent of the live planning files."""

    FILES = ((PLAN, FIXTURE_PLAN), (STATE, FIXTURE_STATE), (OVERVIEW, FIXTURE_OVERVIEW),
             (MIGRATION, FIXTURE_MIGRATION))
    validate = staticmethod(validate_krepi_stages)

    def add_milestone(self, milestone, tasks):
        """Add a milestone whose tasks are (dependencies, exclusions) cells, queued after the fixture tasks."""
        self.replace(PLAN, '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n',
                     f'| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n| {milestone} | 补充 | 本节任务全部 COMPLETE |\n')
        rows = ''.join(f'| {milestone}/T{number:02} | 补充 | {deps} | D1：交付 | {excluded} | S |\n'
                       for number, (deps, excluded) in enumerate(tasks))
        self.replace(PLAN, '| D1：布局 | — | M |\n', '| D1：布局 | — | M |\n' + rows)
        queue = ''.join(f'| {5 + number} | `{milestone}/T{number:02}` | 补充 |\n' for number in range(len(tasks)))
        self.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` | CI |\n', '| 4 | `krepi/0.1/F00/T02` | CI |\n' + queue)
        self.replace(STATE, '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n',
                     f'| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n| {milestone} | PLANNED | NOT RUN | 补充 |\n')

    def add_chain(self, length):
        """Add `length` tasks, each depending on the previous one, after krepi/0.1/F00/T02 (depth 3)."""
        previous = ['`krepi/0.1/F00/T02`'] + [f'`krepi/0.1/V01/T{number:02}`' for number in range(length - 1)]
        self.add_milestone('krepi/0.1/V01', [(dep, '—') for dep in previous])

    def block(self, ident):
        self.replace(STATE, '| 队列第 1 位 |\n', f'| 队列第 1 位 |\n| {ident} | BLOCKED | NOT RUN | 等待授权 |\n')

    def expand_verification_dependency(self):
        """Let krepi/0.1/V00/T00 depend on the whole krepi/0.1/F00 milestone, queued after its tasks."""
        self.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/F00` |')
        self.replace(PLAN, '| 3 | `krepi/0.1/V00/T00` | 证明工程 |\n| 4 | `krepi/0.1/F00/T02` | CI |',
                     '| 3 | `krepi/0.1/F00/T02` | CI |\n| 4 | `krepi/0.1/V00/T00` | 证明工程 |')

    def add_checkpoints(self, rows):
        """Add a version checkpoint table of (tag, tasks, positions) rows and mark krepi/0.1/F00/T02 as reserved."""
        table = ''.join(f'| `{tag}` | 版本 | {tasks} | {places} | — |\n' for tag, tasks, places in rows)
        self.replace(PLAN, '## 推进队列\n', '## 版本检查点\n\n| 版本（标签） | 标题 | 任务 | 队列位次 | 要求 |\n'
                     '| --- | --- | --- | --- | --- |\n' + table + '\n**SR：预留任务的规则**（适用 `krepi/0.1/F00/T02`）\n\n'
                     '## 推进队列\n')

    def test_fixture_is_valid(self):
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts, {'krepi_stages': 1, 'krepi_stage_milestones': 2,
                                  'krepi_stage_tasks': 4, 'krepi_stage_depth': 3,
                                  'krepi_stage_handoffs': 0, 'krepi_stage_blocked': 0,
                                  'krepi_stage_cancelled': 1, 'krepi_stage_checkpoints': 0})

    def test_completed_tasks_leave_the_dependency_chain(self):
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |')
        self.assertEqual(self.result()[1]['krepi_stage_depth'], 2)

    def test_milestone_dependency_counts_all_its_tasks_in_depth(self):
        self.expand_verification_dependency()
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_depth'], 4)

    def test_dependency_depth_at_the_limit(self):
        self.add_chain(DEPTH_LIMIT - 3)
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_depth'], DEPTH_LIMIT)

    def test_dependency_depth_over_the_limit(self):
        self.add_chain(DEPTH_LIMIT - 2)
        chain = ['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01', 'krepi/0.1/F00/T02']
        chain += [f'krepi/0.1/V01/T{number:02}' for number in range(DEPTH_LIMIT - 2)]
        self.assertError(f'krepi stage dependency depth {DEPTH_LIMIT + 1} exceeds the limit {DEPTH_LIMIT}: '
                         + ' -> '.join(chain))
        # Finished tasks leave the chain.
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_depth'], DEPTH_LIMIT)

    def test_depth_limit_is_read_from_guardrail_9(self):
        self.add_chain(DEPTH_LIMIT - 2)
        self.replace(OVERVIEW, f'链深上限为 {DEPTH_LIMIT}', f'链深上限为 {DEPTH_LIMIT + 1}')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_depth'], DEPTH_LIMIT + 1)
        self.replace(OVERVIEW, f'链深上限为 {DEPTH_LIMIT + 1}', '链深没有上限')
        self.assertError('plans/krepi.md: guardrail 9 does not state the dependency depth limit')

    def test_cross_milestone_handoffs_within_limit(self):
        target = '`krepi/0.1/F00/T02`'
        # A row naming the task twice counts once.
        self.add_milestone('krepi/0.1/V01', [('—', target)] * (HANDOFF_LIMIT - 1) + [('—', f'{target}；{target}')])
        # Exclusions within the task's own milestone are not handoffs.
        self.replace(PLAN, '| D1：初始提交 | — |', f'| D1：初始提交 | {target} |')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_handoffs'], HANDOFF_LIMIT)

    def test_too_many_cross_milestone_handoffs(self):
        target = '`krepi/0.1/F00/T02`'
        self.add_milestone('krepi/0.1/V01', [('—', target)] * HANDOFF_LIMIT)
        self.replace(PLAN, '| D1：布局 | — |', f'| D1：布局 | {target} |')
        self.assertError(f'krepi/0.1/F00/T02: receives {HANDOFF_LIMIT + 1} cross-milestone handoffs, '
                         f'limit {HANDOFF_LIMIT}')

    def test_blocked_tasks_report_their_downstream_tasks(self):
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS |', '| krepi/0.1/F00/T00 | BLOCKED |')
        self.block('krepi/0.1/F00/T01')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_blocked'], 2)
        self.assertEqual(counts['krepi_stage_downstream[krepi/0.1/F00/T00]'], 3)
        self.assertEqual(counts['krepi_stage_downstream[krepi/0.1/F00/T01]'], 2)

    def test_blocked_downstream_expands_milestone_references(self):
        self.expand_verification_dependency()
        self.block('krepi/0.1/F00/T02')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_downstream[krepi/0.1/F00/T02]'], 1)

    def test_blocked_milestones_and_other_states_are_not_reported(self):
        self.replace(STATE, '| krepi/0.1/V00 | PLANNED |', '| krepi/0.1/V00 | BLOCKED |')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_blocked'], 0)
        self.assertFalse([key for key in counts if key.startswith('krepi_stage_downstream')], counts)

    def test_cancelled_rows_are_not_definitions(self):
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_tasks'], 4)
        self.assertEqual(counts['krepi_stage_cancelled'], 1)

    def test_cancelled_row_has_four_columns(self):
        self.replace(PLAN, '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |',
                     '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 |')
        self.assertError('invalid krepi stage cancellation row')

    def test_cancelled_id_is_not_defined_again(self):
        self.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/V00/T01 | CI')
        self.assertError('krepi/0.1/V00/T01: cancelled krepi stage ID is defined again')

    def test_cancelled_id_is_not_a_dependency(self):
        self.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/V00/T01` |')
        self.assertError('krepi/0.1/V00/T00: depends on cancelled krepi stage ID krepi/0.1/V00/T01')

    def test_cancelled_id_is_not_queued(self):
        self.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` | CI |\n', '| 4 | `krepi/0.1/F00/T02` | CI |\n'
                     '| 5 | `krepi/0.1/V00/T01` | 旧证明目标 |\n')
        self.assertError('queue entry krepi/0.1/V00/T01 is cancelled')

    def test_cancelled_id_has_no_status_row(self):
        self.block('krepi/0.1/V00/T01')
        self.assertError('krepi/0.1/V00/T01: cancelled krepi stage ID has a status row')

    def test_cancelled_id_is_named_only_in_the_cancelled_tables(self):
        self.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 `krepi/0.1/V00/T01`')
        self.assertError('plans/krepi.md: cancelled krepi stage ID krepi/0.1/V00/T01 is named outside '
                         'the cancelled-task tables')

    def test_cancelled_id_outside_the_migration_table(self):
        self.replace(MIGRATION, '### 新增编号\n\n无。', '### 新增编号\n\n继任 krepi/0.1/V00/T01 的任务。')
        self.assertError('plans/krepi-id-migration.md: cancelled krepi stage ID krepi/0.1/V00/T01 is named '
                         'outside the cancelled-task tables')

    def test_cancellation_after_the_retirement_is_only_in_the_stage_plan(self):
        # Since the ledger retired (ADR-0071) a cancellation is registered only in the stage plan; the ledger's
        # table keeps the IDs registered before.
        self.replace(PLAN, '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |\n',
                     '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |\n'
                     '| krepi/0.1/F00/T03 | 2026-11-30 | 旧 CI | `krepi/0.1/F00/T02` |\n')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_cancelled'], 2)
        self.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 `krepi/0.1/F00/T03`')
        self.assertError('plans/krepi.md: cancelled krepi stage ID krepi/0.1/F00/T03 is named outside')

    def test_range_must_not_contain_cancelled_ids(self):
        self.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/V00/T00–T01')
        self.assertError('plans/krepi.md: range contains cancelled krepi stage ID krepi/0.1/V00/T01')

    def test_cancelled_id_next_to_chinese_text(self):
        # Python's \b treats CJK characters as word characters; identifiers are delimited by ASCII only.
        self.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为krepi/0.1/V00/T01作废')
        self.assertError('plans/krepi.md: cancelled krepi stage ID krepi/0.1/V00/T01 is named outside '
                         'the cancelled-task tables')

    def test_undefined_reference_next_to_chinese_text(self):
        self.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 krepi/0.1/F00/T07的')
        self.assertError('undefined krepi stage reference krepi/0.1/F00/T07')

    def test_range_next_to_chinese_text(self):
        self.replace(OVERVIEW, '基座为 krepi/0.1/F00/T00–T02。', '基座为krepi/0.1/V00/T00–T01三行。')
        self.assertError('plans/krepi.md: range contains cancelled krepi stage ID krepi/0.1/V00/T01')

    def test_full_form_range_members_are_checked(self):
        self.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', '`krepi/0.1/V00/T00`–`krepi/0.1/V00/T01`')
        self.assertError('plans/krepi.md: range contains cancelled krepi stage ID krepi/0.1/V00/T01')

    def test_full_form_range_shares_its_parent(self):
        self.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/F00/T00–krepi/0.1/V00/T02')
        self.assertError('invalid krepi stage ID range krepi/0.1/F00/T00–krepi/0.1/V00/T02')

    def test_cancelled_section_without_blank_line_before_next_heading(self):
        row = '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |\n'
        self.replace(PLAN, row, row + '## 附注\n\n无。\n')
        self.assertEqual(self.errors(), [])

    def test_handoffs_count_range_members(self):
        self.add_milestone('krepi/0.1/V01', [('—', 'krepi/0.1/F00/T00–T02')] * (HANDOFF_LIMIT + 1))
        self.assertError(f'krepi/0.1/F00/T01: receives {HANDOFF_LIMIT + 1} cross-milestone handoffs, '
                         f'limit {HANDOFF_LIMIT}')

    def test_history_may_name_cancelled_ids(self):
        self.write('progress/history/krepi/2026-11-03-note.md', '# 记录\n\n取消 krepi/0.1/V00/T01。\n')
        self.assertEqual(self.errors(), [])

    def test_identifier_must_match_its_stage(self):
        self.replace(PLAN, '| krepi/0.1/F00 | 基座', '| krepi/0.2/F00 | 基座')
        self.assertError('does not belong to stage 0.1')

    def test_invalid_identifier(self):
        # krepi, kalyx and kosmo use the F, P and V streams; E, M and H are kyto's.
        self.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/M00/T02 | CI')
        self.replace(PLAN, '| krepi/0.1/V00/T00 | 证明工程', '| krepi/0.1/E00/T00 | 证明工程')
        self.assertError('plans/krepi-0.1.md:12: invalid krepi stage ID krepi/0.1/M00/T02')
        self.assertError('plans/krepi-0.1.md:13: invalid krepi stage ID krepi/0.1/E00/T00')

    def test_duplicate_definition(self):
        self.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/F00/T01 | CI')
        self.assertError('duplicate krepi stage definition krepi/0.1/F00/T01')

    def test_task_rows_have_six_columns(self):
        self.replace(PLAN, '| D1：required 检查 | — | M |', '| D1：required 检查 |')
        self.assertError('invalid krepi stage definition row')

    def test_unknown_dependency(self):
        self.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/V99/T00` |')
        self.assertError('undefined krepi stage dependency krepi/0.1/V99/T00')

    def test_later_stage_dependency_is_rejected(self):
        self.write('plans/krepi-0.2.md', '# 0.2\n\n| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n'
                   '| krepi/0.2/F00 | 后续 | — |\n\n## 推进队列\n')
        self.write('progress/projects/krepi-0.2.md', '# 0.2 状态\n\n| ID | 工作状态 | 验证结果 | 说明 |\n'
                   '| --- | --- | --- | --- |\n| krepi/0.2/F00 | PLANNED | NOT RUN | — |\n')
        self.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.2/F00` |')
        self.assertError('krepi/0.1/V00/T00: depends on later stage krepi/0.2/F00')

    def test_verification_must_not_wait_for_performance(self):
        self.replace(PLAN, '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |',
                     '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n| krepi/0.1/P00 | 性能 | — |')
        self.replace(STATE, '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |',
                     '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n| krepi/0.1/P00 | PLANNED | NOT RUN | 性能 |')
        self.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/P00` |')
        self.assertError('verification work depends on a performance task')

    def test_cycle(self):
        self.replace(PLAN, '| 仓库 | — |', '| 仓库 | `krepi/0.1/F00/T02` |')
        self.assertError('krepi stage dependency cycle')

    def test_missing_state_file(self):
        del self.docs[(self.root / STATE).resolve()]
        self.assertError('missing krepi stage state: progress/projects/krepi-0.1.md')

    def test_missing_milestone_state(self):
        self.replace(STATE, '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n', '')
        self.assertError('krepi/0.1/V00: krepi stage milestone missing from current status')

    def test_undefined_state(self):
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS |', '| krepi/0.1/F00/T09 | IN PROGRESS |')
        self.assertError('undefined krepi stage state ID krepi/0.1/F00/T09')

    def test_invalid_status(self):
        self.replace(STATE, '| krepi/0.1/F00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00 | STARTED | NOT RUN |')
        self.assertError('invalid krepi stage status row')

    def test_status_note_limit(self):
        self.replace(STATE, '| 队列第 1 位 |', '| ' + '记' * 301 + ' |')
        self.assertError('status note for krepi/0.1/F00/T00 has 301 characters, limit 300')

    def test_complete_requires_passing_result(self):
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | NOT RUN |')
        self.assertError('krepi/0.1/F00/T00: COMPLETE without a scoped passing result')

    def test_milestone_completion_requires_all_tasks(self):
        self.replace(STATE, '| krepi/0.1/F00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00 | COMPLETE | PASS |')
        self.assertError('COMPLETE but krepi stage dependency krepi/0.1/F00/T00 is not COMPLETE')

    def test_missing_queue(self):
        self.replace(PLAN, '## 推进队列', '## 顺序')
        self.assertError('missing krepi stage progress queue')

    def test_queue_lists_every_task(self):
        self.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` | CI |\n', '')
        self.assertError('krepi/0.1/F00/T02: missing from the stage 0.1 progress queue')

    def test_queue_rejects_duplicates_and_gaps(self):
        self.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` |', '| 5 | `krepi/0.1/F00/T01` |')
        errors = self.errors()
        self.assertTrue(any('queue position 5, expected 4' in error for error in errors), errors)
        self.assertTrue(any('duplicate queue entry krepi/0.1/F00/T01' in error for error in errors), errors)

    def test_queue_rejects_milestones_and_foreign_ids(self):
        self.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` |', '| 4 | `krepi/0.1/F00` |')
        self.assertError('queue entry krepi/0.1/F00 is not a stage 0.1 task')

    def test_queue_order_follows_dependencies(self):
        self.replace(PLAN, '| 2 | `krepi/0.1/F00/T01` | 工具链 |\n| 3 | `krepi/0.1/V00/T00` |',
                     '| 2 | `krepi/0.1/V00/T00` | 工具链 |\n| 3 | `krepi/0.1/F00/T01` |')
        self.assertError('krepi/0.1/V00/T00: queued before its dependency krepi/0.1/F00/T01')

    def test_completed_dependency_may_follow(self):
        self.replace(PLAN, '| 1 | `krepi/0.1/F00/T00` | 仓库 |\n| 2 | `krepi/0.1/F00/T01` |',
                     '| 1 | `krepi/0.1/F00/T01` | 仓库 |\n| 2 | `krepi/0.1/F00/T00` |')
        self.assertError('krepi/0.1/F00/T01: queued before its dependency krepi/0.1/F00/T00')
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |')
        self.assertEqual(self.errors(), [])

    def test_milestone_dependency_expands_to_its_tasks(self):
        self.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/F00` |')
        self.assertError('krepi/0.1/V00/T00: queued before its dependency krepi/0.1/F00/T02')

    def test_undefined_reference(self):
        self.replace(OVERVIEW, '`krepi/0.1/F00/T00`', '`krepi/0.1/F07/T00`')
        self.assertError('undefined krepi stage reference krepi/0.1/F07/T00')

    def test_history_may_name_retired_ids(self):
        self.write('progress/history/krepi/2026-11-03-note.md', '# 记录\n\nkrepi/0.1/F07/T00\n')
        self.assertEqual(self.errors(), [])

    def test_invalid_range(self):
        self.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/F00/T02–T00')
        self.assertError('invalid krepi stage ID range krepi/0.1/F00/T02–T00')

    def test_range_members_must_exist(self):
        self.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/F00/T00–T03')
        self.assertError('range contains undefined krepi stage ID krepi/0.1/F00/T03')

    CHECKPOINTS = [('v0.1.0-dev.1', '`krepi/0.1/F00/T00`–`krepi/0.1/F00/T01`', '#1–#2'),
                   ('v0.1.0', '`krepi/0.1/V00`、`krepi/0.1/F00/T02`', '#3–#4')]

    def test_version_checkpoints(self):
        self.add_checkpoints(self.CHECKPOINTS)
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['krepi_stage_checkpoints'], 2)

    def test_checkpoints_partition_the_tasks(self):
        self.add_checkpoints([('v0.1.0-dev.1', '`krepi/0.1/F00/T00`–`krepi/0.1/F00/T01`', '#1–#2'),
                              ('v0.1.0', '`krepi/0.1/F00/T01`–`krepi/0.1/F00/T02`', '#2、#4')])
        errors = self.errors()
        self.assertTrue(any('krepi/0.1/F00/T01 belongs to checkpoints v0.1.0-dev.1 and v0.1.0' in error
                            for error in errors), errors)
        self.assertTrue(any('krepi/0.1/V00/T00: missing from the stage 0.1 version checkpoints' in error
                            for error in errors), errors)

    def test_checkpoint_depends_only_on_earlier_checkpoints(self):
        self.add_checkpoints([('v0.1.0-dev.1', '`krepi/0.1/F00/T00`、`krepi/0.1/V00/T00`', '#1、#3'),
                              ('v0.1.0', '`krepi/0.1/F00/T01`–`krepi/0.1/F00/T02`', '#2、#4')])
        self.assertError('krepi/0.1/V00/T00: checkpoint v0.1.0-dev.1 depends on krepi/0.1/F00/T01 of the later '
                         'checkpoint v0.1.0')

    def test_checkpoint_positions_match_the_queue(self):
        self.add_checkpoints([self.CHECKPOINTS[0], ('v0.1.0', '`krepi/0.1/V00/T00`、`krepi/0.1/F00/T02`', '#3')])
        self.assertError('queue positions of checkpoint v0.1.0 do not match its tasks')

    def test_checkpoint_tags_follow_the_stage_version(self):
        self.add_checkpoints([('v0.1.0-dev.2',) + self.CHECKPOINTS[0][1:], ('v0.2.0',) + self.CHECKPOINTS[1][1:]])
        self.assertError('version checkpoint tags are not v0.1.0-dev.1, v0.1.0 in this order')

    def test_reserved_tasks_are_in_the_last_checkpoint(self):
        self.add_checkpoints([('v0.1.0-dev.1', '`krepi/0.1/F00/T00`–`krepi/0.1/F00/T02`', '#1–#2、#4'),
                              ('v0.1.0', '`krepi/0.1/V00/T00`', '#3')])
        self.assertError('krepi/0.1/F00/T02: reserved task is not in the last version checkpoint')

    def test_other_plan_files_are_not_stages(self):
        self.write('plans/krepi-target-scope.md', '# 目标全集\n\n| krepi/0.1/F00/T00 | 承接 |\n')
        self.assertEqual(self.errors(), [])


class KalyxStages(Fixture, unittest.TestCase):
    """kalyx stages follow the same rules under their own prefix, files, depth limit and counters."""

    FILES = ((KALYX_PLAN, KALYX_FIXTURE_PLAN), (KALYX_STATE, KALYX_FIXTURE_STATE),
             (KALYX_OVERVIEW, KALYX_FIXTURE_OVERVIEW))
    validate = staticmethod(validate_kalyx_stages)

    def add_milestone(self, tasks):
        """Add kalyx/0.1/F02 whose tasks are (dependencies, exclusions) cells, queued after the fixture tasks."""
        def after(name, line, added):
            self.replace(name, line, line + added)

        after(KALYX_PLAN, '| kalyx/0.1/F01 | 底层概念 | 本节任务全部 COMPLETE |\n',
              '| kalyx/0.1/F02 | 切片 | 本节任务全部 COMPLETE |\n')
        after(KALYX_PLAN, '| D1：约定 | `kalyx/0.1/F00/T01` | M |\n',
              ''.join(f'| kalyx/0.1/F02/T{number:02} | 切片 | {deps} | D1：交付 | {excluded} | S |\n'
                      for number, (deps, excluded) in enumerate(tasks)))
        after(KALYX_PLAN, '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n',
              ''.join(f'| {4 + number} | `kalyx/0.1/F02/T{number:02}` | 切片 |\n' for number in range(len(tasks))))
        after(KALYX_STATE, '| kalyx/0.1/F01 | PLANNED | NOT RUN | 底层概念 |\n',
              '| kalyx/0.1/F02 | PLANNED | NOT RUN | 切片 |\n')

    def add_chain(self, length):
        """Add `length` tasks, each depending on the previous one, after kalyx/0.1/F00/T01 (depth 2)."""
        previous = ['`kalyx/0.1/F00/T01`'] + [f'`kalyx/0.1/F02/T{number:02}`' for number in range(length - 1)]
        self.add_milestone([(dep, '—') for dep in previous])

    def add_krepi(self):
        for name, body in ((PLAN, FIXTURE_PLAN), (STATE, FIXTURE_STATE), (OVERVIEW, FIXTURE_OVERVIEW),
                           (MIGRATION, FIXTURE_MIGRATION)):
            self.write(name, body)

    def test_fixture_is_valid(self):
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts, {'kalyx_stages': 1, 'kalyx_stage_milestones': 2,
                                  'kalyx_stage_tasks': 3, 'kalyx_stage_depth': 2,
                                  'kalyx_stage_handoffs': 1, 'kalyx_stage_blocked': 0,
                                  'kalyx_stage_cancelled': 1, 'kalyx_stage_checkpoints': 0})

    def test_projects_are_checked_independently(self):
        # Without krepi files the krepi run defines nothing and reports the krepi task the kalyx plan names.
        errors, counts = validate_krepi_stages(self.root, self.docs)
        self.assertEqual(counts['krepi_stage_tasks'], 0)
        self.assertTrue(any('plans/kalyx-0.1.md: undefined krepi stage reference krepi/0.1/F00/T00' in error
                            for error in errors), errors)
        self.add_krepi()
        self.assertEqual(validate_krepi_stages(self.root, self.docs)[0], [])
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['kalyx_stage_tasks'], 3)
        # A kalyx ID named in a krepi page is checked by the kalyx run.
        self.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 `kalyx/0.1/F00/T07`')
        self.assertError('plans/krepi.md: undefined kalyx stage reference kalyx/0.1/F00/T07')

    def test_dependency_depth_at_the_limit(self):
        self.add_chain(KALYX.depth_limit - 2)
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['kalyx_stage_depth'], 12)

    def test_dependency_depth_over_the_limit(self):
        self.add_chain(KALYX.depth_limit - 1)
        chain = ['kalyx/0.1/F00/T00', 'kalyx/0.1/F00/T01']
        chain += [f'kalyx/0.1/F02/T{number:02}' for number in range(KALYX.depth_limit - 1)]
        self.assertError('kalyx stage dependency depth 13 exceeds the limit 12: ' + ' -> '.join(chain))

    def test_depth_limit_is_read_from_the_overview(self):
        self.add_chain(KALYX.depth_limit - 1)
        self.replace(KALYX_OVERVIEW, '链深上限为 12', '链深上限为 13')
        self.assertEqual(self.errors(), [])
        self.replace(KALYX_OVERVIEW, '链深上限为 13', '链深没有上限')
        self.assertError('plans/kalyx.md: the depth guardrail does not state the dependency depth limit')

    def test_default_depth_limit_without_the_overview(self):
        del self.docs[(self.root / KALYX_OVERVIEW).resolve()]
        self.add_krepi()
        # The krepi overview states a higher limit; it does not apply to kalyx.
        self.add_chain(KALYX.depth_limit - 1)
        self.assertError('kalyx stage dependency depth 13 exceeds the limit 12')

    def test_task_rows_have_six_columns(self):
        self.replace(KALYX_PLAN, '| D1：向量 | — | S |', '| D1：向量 |')
        self.assertError('plans/kalyx-0.1.md:11: invalid kalyx stage definition row')

    def test_streams_are_f_p_and_v(self):
        # The E, M and H streams are kyto's, not kalyx's.
        self.replace(KALYX_PLAN, '| kalyx/0.1/F01 | 底层概念', '| kalyx/0.1/E01 | 底层概念')
        self.replace(KALYX_PLAN, '| kalyx/0.1/F00/T01 | 答案向量', '| kalyx/0.1/M00/T01 | 答案向量')
        self.replace(KALYX_PLAN, '| kalyx/0.1/F01/T00 | 接口约定', '| kalyx/0.1/H01/T00 | 接口约定')
        errors = self.errors()
        for number, ident in ((6, 'kalyx/0.1/E01'), (11, 'kalyx/0.1/M00/T01'), (12, 'kalyx/0.1/H01/T00')):
            self.assertTrue(any(f'plans/kalyx-0.1.md:{number}: invalid kalyx stage ID {ident}' in error
                                for error in errors), errors)

    def test_status_note_limit(self):
        self.replace(KALYX_STATE, '| 队列第 1 位 |', '| ' + '记' * 301 + ' |')
        self.assertError('status note for kalyx/0.1/F00/T00 has 301 characters, limit 300')

    def test_cancellation_is_not_a_work_state(self):
        self.replace(KALYX_STATE, '| kalyx/0.1/F01 | PLANNED |', '| kalyx/0.1/F01 | CANCELLED |')
        self.assertError('invalid kalyx stage status row')

    def test_queue_lists_every_task(self):
        self.replace(KALYX_PLAN, '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n', '')
        self.assertError('kalyx/0.1/F00/T01: missing from the stage 0.1 progress queue')

    def test_queue_order_follows_dependencies(self):
        self.replace(KALYX_PLAN, '| 1 | `kalyx/0.1/F00/T00` | 仓库规则 |\n| 2 | `kalyx/0.1/F01/T00` |',
                     '| 1 | `kalyx/0.1/F01/T00` | 仓库规则 |\n| 2 | `kalyx/0.1/F00/T00` |')
        self.assertError('kalyx/0.1/F01/T00: queued before its dependency kalyx/0.1/F00/T00')

    def test_too_many_cross_milestone_handoffs(self):
        self.add_milestone([('—', '`kalyx/0.1/F00/T01`')] * HANDOFF_LIMIT)
        self.assertError(f'kalyx/0.1/F00/T01: receives {HANDOFF_LIMIT + 1} cross-milestone handoffs, '
                         f'limit {HANDOFF_LIMIT}')

    def test_cancelled_id_is_named_only_in_its_section(self):
        self.replace(KALYX_OVERVIEW, '首个任务为 `kalyx/0.1/F00/T00`', '首个任务为kalyx/0.1/F01/T01作废')
        self.assertError('plans/kalyx.md: cancelled kalyx stage ID kalyx/0.1/F01/T01 is named outside '
                         'the cancelled-task tables')

    def test_krepi_cancelled_tables_do_not_admit_kalyx_ids(self):
        self.add_krepi()
        self.replace(MIGRATION, '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |\n',
                     '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |\n'
                     '| kalyx/0.1/F01/T01 | 2026-11-06 | 旧接口 | kalyx/0.1/F01/T00 |\n')
        self.assertError('plans/krepi-id-migration.md: cancelled kalyx stage ID kalyx/0.1/F01/T01 is named outside')

    def test_cancelled_id_is_not_queued_or_given_a_status_row(self):
        self.replace(KALYX_PLAN, '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n',
                     '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n| 4 | `kalyx/0.1/F01/T01` | 旧接口 |\n')
        self.replace(KALYX_STATE, '| 队列第 1 位 |\n',
                     '| 队列第 1 位 |\n| kalyx/0.1/F01/T01 | BLOCKED | NOT RUN | 旧接口 |\n')
        errors = self.errors()
        self.assertTrue(any('queue entry kalyx/0.1/F01/T01 is cancelled' in error for error in errors), errors)
        self.assertTrue(any('kalyx/0.1/F01/T01: cancelled kalyx stage ID has a status row' in error
                            for error in errors), errors)

    def test_later_stages_have_no_identifiers_yet(self):
        # 0.2 and later are written into the target scope without milestone or task IDs.
        self.write('plans/kalyx-target-scope.md',
                   '# 目标全集\n\n| kalyx/0.1/F00/T00 | 承接 |\n\n0.2 的地基为kalyx/0.2/F00。\n')
        self.assertError('plans/kalyx-target-scope.md: undefined kalyx stage reference kalyx/0.2/F00')

    def test_missing_state_file(self):
        del self.docs[(self.root / KALYX_STATE).resolve()]
        self.assertError('missing kalyx stage state: progress/projects/kalyx-0.1.md')


class KosmoStages(Fixture, unittest.TestCase):
    """kosmo stages follow the same rules under their own prefix, files, depth limit and counters."""

    FILES = ((KOSMO_PLAN, KOSMO_FIXTURE_PLAN), (KOSMO_STATE, KOSMO_FIXTURE_STATE),
             (KOSMO_OVERVIEW, KOSMO_FIXTURE_OVERVIEW))
    validate = staticmethod(validate_kosmo_stages)

    def add_milestone(self, tasks):
        """Add kosmo/0.1/F02 whose tasks are (dependencies, exclusions) cells, queued after the fixture tasks."""
        def after(name, line, added):
            self.replace(name, line, line + added)

        after(KOSMO_PLAN, '| kosmo/0.1/F01 | 一行输入 | 本节任务全部 COMPLETE |\n',
              '| kosmo/0.1/F02 | 显示 | 本节任务全部 COMPLETE |\n')
        after(KOSMO_PLAN, '| D1：结构 | `kalyx/0.1/F00/T00` | M |\n',
              ''.join(f'| kosmo/0.1/F02/T{number:02} | 显示 | {deps} | D1：交付 | {excluded} | S |\n'
                      for number, (deps, excluded) in enumerate(tasks)))
        after(KOSMO_PLAN, '| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |\n',
              ''.join(f'| {4 + number} | `kosmo/0.1/F02/T{number:02}` | 显示 |\n' for number in range(len(tasks))))
        self.replace(KOSMO_PLAN, '`kosmo/0.1/F00`–`kosmo/0.1/F01`（3 项） | #1–#3 |',
                     f'`kosmo/0.1/F00`–`kosmo/0.1/F02`（{3 + len(tasks)} 项） | #1–#{3 + len(tasks)} |')
        after(KOSMO_STATE, '| kosmo/0.1/F01 | PLANNED | NOT RUN | 一行输入 |\n',
              '| kosmo/0.1/F02 | PLANNED | NOT RUN | 显示 |\n')

    def add_chain(self, length):
        """Add `length` tasks, each depending on the previous one, after kosmo/0.1/F01/T00 (depth 2)."""
        previous = ['`kosmo/0.1/F01/T00`'] + [f'`kosmo/0.1/F02/T{number:02}`' for number in range(length - 1)]
        self.add_milestone([(dep, '—') for dep in previous])

    def test_fixture_is_valid(self):
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts, {'kosmo_stages': 1, 'kosmo_stage_milestones': 2,
                                  'kosmo_stage_tasks': 3, 'kosmo_stage_depth': 2,
                                  'kosmo_stage_handoffs': 1, 'kosmo_stage_blocked': 0,
                                  'kosmo_stage_cancelled': 0, 'kosmo_stage_checkpoints': 1})

    def test_projects_are_checked_independently(self):
        # The kalyx and krepi runs report the IDs of their projects that the kosmo plan names.
        errors = validate_kalyx_stages(self.root, self.docs)[0]
        self.assertTrue(any('plans/kosmo-0.1.md: undefined kalyx stage reference kalyx/0.1/F00/T00' in error
                            for error in errors), errors)
        errors = validate_krepi_stages(self.root, self.docs)[0]
        self.assertTrue(any('plans/kosmo-0.1.md: undefined krepi stage reference krepi/0.1/F00/T00' in error
                            for error in errors), errors)
        self.assertEqual(self.errors(), [])
        # A kosmo ID named in a kalyx page is checked by the kosmo run.
        self.write(KALYX_OVERVIEW, '# kalyx\n\nIF-03 的约定由kosmo/0.1/F04/T00起草。\n')
        self.assertError('plans/kalyx.md: undefined kosmo stage reference kosmo/0.1/F04/T00')

    def test_dependency_depth_at_the_limit(self):
        self.add_chain(KOSMO.depth_limit - 2)
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['kosmo_stage_depth'], 12)

    def test_dependency_depth_over_the_limit(self):
        self.add_chain(KOSMO.depth_limit - 1)
        self.assertError('kosmo stage dependency depth 13 exceeds the limit 12: kosmo/0.1/F00/T00 -> '
                         'kosmo/0.1/F01/T00 -> kosmo/0.1/F02/T00')

    def test_depth_limit_is_read_from_the_overview(self):
        self.add_chain(KOSMO.depth_limit - 1)
        self.replace(KOSMO_OVERVIEW, '链深上限为 12', '链深上限为 13')
        self.assertEqual(self.errors(), [])
        self.replace(KOSMO_OVERVIEW, '链深上限为 13', '链深没有上限')
        self.assertError('plans/kosmo.md: the depth guardrail does not state the dependency depth limit')

    def test_queue_order_follows_dependencies(self):
        self.replace(KOSMO_PLAN, '| 1 | `kosmo/0.1/F00/T00` | 仓库规则 |\n',
                     '| 1 | `kosmo/0.1/F01/T00` | 仓库规则 |\n')
        self.replace(KOSMO_PLAN, '| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |\n',
                     '| 3 | `kosmo/0.1/F00/T00` | 编辑结构 |\n')
        self.assertError('kosmo/0.1/F01/T00: queued before its dependency kosmo/0.1/F00/T00')

    def test_queue_lists_every_task(self):
        self.replace(KOSMO_PLAN, '| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |\n', '')
        self.assertError('kosmo/0.1/F01/T00: missing from the stage 0.1 progress queue')

    def test_checkpoint_covers_the_stage(self):
        self.add_chain(1)
        self.replace(KOSMO_PLAN, '`kosmo/0.1/F00`–`kosmo/0.1/F02`（4 项） | #1–#4 |',
                     '`kosmo/0.1/F00`–`kosmo/0.1/F01`（3 项） | #1–#3 |')
        self.assertError('kosmo/0.1/F02/T00: missing from the stage 0.1 version checkpoints')

    def test_too_many_cross_milestone_handoffs(self):
        # The fixture's kosmo/0.1/F00/T00 already hands kosmo/0.1/F01/T00 one item.
        self.add_milestone([('—', '`kosmo/0.1/F01/T00`')] * HANDOFF_LIMIT)
        self.assertError(f'kosmo/0.1/F01/T00: receives {HANDOFF_LIMIT + 1} cross-milestone handoffs, '
                         f'limit {HANDOFF_LIMIT}')

    def test_status_note_limit(self):
        self.replace(KOSMO_STATE, '| 队列第 1 位 |', '| ' + '记' * 301 + ' |')
        self.assertError('status note for kosmo/0.1/F00/T00 has 301 characters, limit 300')

    def test_target_scope_is_not_a_stage(self):
        # Later versions are written into the target scope without milestone or task IDs.
        self.write('plans/kosmo-target-scope.md',
                   '# kosmo 目标全集\n\n| kosmo/0.1/F01/T00 | 已实例化 |\n\n设备适配为kosmo/0.2/F00。\n')
        self.assertError('plans/kosmo-target-scope.md: undefined kosmo stage reference kosmo/0.2/F00')

    def test_missing_state_file(self):
        del self.docs[(self.root / KOSMO_STATE).resolve()]
        self.assertError('missing kosmo stage state: progress/projects/kosmo-0.1.md')


class KytoStages(Fixture, unittest.TestCase):
    """kyto stages follow the same rules under their own prefix, streams, files, depth limit and counters."""

    FILES = ((KYTO_PLAN, KYTO_FIXTURE_PLAN), (KYTO_STATE, KYTO_FIXTURE_STATE), (KYTO_OVERVIEW, KYTO_FIXTURE_OVERVIEW))
    validate = staticmethod(validate_kyto_stages)
    # Retired IDs next to Chinese text and in a range.
    RETIRED_TEXT = '# 说明\n\n产品屏原为kyma/0.1/F00/T00–T02之一，形态原为 `kyto/0.1/F00/T01`。\n'

    def add_chain(self, length):
        """Add `length` tasks to kyto/0.1/H00, each depending on the previous one, after kyto/0.1/H00/T03 (depth 4)."""
        previous = ['`kyto/0.1/H00/T03`'] + [f'`kyto/0.1/H00/T{number:02}`' for number in range(4, length + 3)]
        self.replace(KYTO_PLAN, '| — | M |\n\n## 推进队列', '| — | M |\n' + ''.join(
            f'| kyto/0.1/H00/T{number + 4:02} | 试运行 | {dep} | D1：交付 | — | S |\n'
            for number, dep in enumerate(previous)) + '\n## 推进队列')
        self.replace(KYTO_PLAN, '| 9 | `kyto/0.1/M00/T01` | 形态 |\n', '| 9 | `kyto/0.1/M00/T01` | 形态 |\n' + ''.join(
            f'| {10 + number} | `kyto/0.1/H00/T{number + 4:02}` | 试运行 |\n' for number in range(length)))

    def test_fixture_is_valid(self):
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts, {'kyto_stages': 1, 'kyto_stage_milestones': 3,
                                  'kyto_stage_tasks': 9, 'kyto_stage_depth': 4,
                                  'kyto_stage_handoffs': 0, 'kyto_stage_blocked': 0,
                                  'kyto_stage_cancelled': 0, 'kyto_stage_checkpoints': 0})

    def test_projects_are_checked_independently(self):
        # The krepi run reports the krepi task that a kyto criterion names.
        errors = validate_krepi_stages(self.root, self.docs)[0]
        self.assertTrue(any('plans/kyto-0.1.md: undefined krepi stage reference krepi/0.1/F01/T04' in error
                            for error in errors), errors)
        self.assertEqual(self.errors(), [])
        # A kyto ID named in a krepi page is checked by the kyto run.
        self.write(OVERVIEW, '# krepi\n\nPi 5 的实验台工具由kyto/0.1/H00/T07交付。\n')
        self.assertError('plans/krepi.md: undefined kyto stage reference kyto/0.1/H00/T07')

    def test_cross_project_prerequisites_are_not_dependencies(self):
        # Cross-project prerequisites belong in the criteria (ADR-0031, ADR-0036): another project's ID in the
        # dependency cell is reported and not counted as a dependency.
        self.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `krepi/0.1/F01/T04` |')
        errors, counts = self.result()
        self.assertEqual(errors, ['plans/kyto-0.1.md:16: kyto/0.1/E00/T01 names krepi/0.1/F01/T04 in its dependency '
                                  'cell; cross-project prerequisites belong in the criteria'])
        self.assertEqual(counts['kyto_stage_depth'], 4)

    def test_cross_project_range_in_the_dependency_cell(self):
        # A range of another project's tasks in the dependency cell is reported once per named ID.
        self.replace(KYTO_PLAN, '| kyto/0.1/M00/T01 | 形态 | — |',
                     '| kyto/0.1/M00/T01 | 形态 | `krepi/0.1/F01/T04`–`krepi/0.1/F01/T05` |')
        self.assertError('plans/kyto-0.1.md:19: kyto/0.1/M00/T01 names krepi/0.1/F01/T04 in its dependency cell; '
                         'cross-project prerequisites belong in the criteria')
        self.assertError('kyto/0.1/M00/T01 names krepi/0.1/F01/T05 in its dependency cell')

    def test_prerequisites_that_wait_on_each_other_belong_in_the_criteria(self):
        # Electrical selection and the form wait on each other (ADR-0036): in the criteria they do not order the
        # queue; written into the dependency cells they form a cycle.
        self.replace(KYTO_PLAN, '| 7 | `kyto/0.1/E00/T02` | 电源 |\n| 8 | `kyto/0.1/M00/T00` | 工具链 |\n'
                     '| 9 | `kyto/0.1/M00/T01` | 形态 |\n', '| 7 | `kyto/0.1/M00/T01` | 形态 |\n'
                     '| 8 | `kyto/0.1/M00/T00` | 工具链 |\n| 9 | `kyto/0.1/E00/T02` | 电源 |\n')
        self.assertEqual(self.errors(), [])
        self.replace(KYTO_PLAN, '| kyto/0.1/E00/T02 | 电源 | — |', '| kyto/0.1/E00/T02 | 电源 | `kyto/0.1/M00/T01` |')
        self.replace(KYTO_PLAN, '| kyto/0.1/M00/T01 | 形态 | — |', '| kyto/0.1/M00/T01 | 形态 | `kyto/0.1/E00/T02` |')
        self.assertError('kyto stage dependency cycle: kyto/0.1/E00/T02 -> kyto/0.1/M00/T01 -> kyto/0.1/E00/T02')

    def test_dependency_depth_at_the_limit(self):
        # The four HIL tasks form one chain.
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['kyto_stage_depth'], 4)

    def test_dependency_depth_over_the_limit(self):
        self.add_chain(1)
        self.assertError('kyto stage dependency depth 5 exceeds the limit 4: kyto/0.1/H00/T00 -> kyto/0.1/H00/T01 -> '
                         'kyto/0.1/H00/T02 -> kyto/0.1/H00/T03 -> kyto/0.1/H00/T04')

    def test_depth_limit_is_read_from_the_overview(self):
        self.add_chain(1)
        self.replace(KYTO_OVERVIEW, '链深上限为 4', '链深上限为 5')
        self.assertEqual(self.errors(), [])
        self.replace(KYTO_OVERVIEW, '链深上限为 5', '链深没有上限')
        self.assertError('plans/kyto.md: the depth guardrail does not state the dependency depth limit')

    def test_default_depth_limit_without_the_overview(self):
        # The fallback is the limit plans/kyto.md states since the 2026-11-10 reinstantiation.
        del self.docs[(self.root / KYTO_OVERVIEW).resolve()]
        self.assertEqual(self.errors(), [])
        self.add_chain(1)
        self.assertError('kyto stage dependency depth 5 exceeds the limit 4')

    def test_queue_order_follows_dependencies(self):
        self.replace(KYTO_PLAN, '| 1 | `kyto/0.1/H00/T00` | 工具基座 |\n| 2 | `kyto/0.1/H00/T01` | 判定规则 |\n',
                     '| 1 | `kyto/0.1/H00/T01` | 判定规则 |\n| 2 | `kyto/0.1/H00/T00` | 工具基座 |\n')
        self.assertError('kyto/0.1/H00/T01: queued before its dependency kyto/0.1/H00/T00')

    def test_queue_lists_every_task(self):
        self.replace(KYTO_PLAN, '| 9 | `kyto/0.1/M00/T01` | 形态 |\n', '')
        self.assertError('kyto/0.1/M00/T01: missing from the stage 0.1 progress queue')

    def test_task_rows_in_other_tables_are_definitions(self):
        # A table row that starts with a kyto ID in a stage plan is read as a definition, so prerequisite tables
        # start their rows with text.
        self.replace(KYTO_PLAN, '## 推进队列', '| `kyto/0.1/M00/T01` | D1 | 前提 |\n\n## 推进队列')
        self.assertError('invalid kyto stage definition row')

    def test_milestone_needs_a_status_row(self):
        self.replace(KYTO_STATE, '| kyto/0.1/E00 | PLANNED | NOT RUN | 选型 |\n', '')
        self.assertError('kyto/0.1/E00: kyto stage milestone missing from current status')

    def test_missing_state_file(self):
        del self.docs[(self.root / KYTO_STATE).resolve()]
        self.assertError('missing kyto stage state: progress/projects/kyto-0.1.md')

    def test_streams_are_e_m_and_h(self):
        # An F, P or V ID in a dependency cell is no kyto dependency; it is reported as retired.
        self.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `kyto/0.1/F00/T01` |')
        self.assertEqual(self.errors(), ['plans/kyto-0.1.md:16: retired ID kyto/0.1/F00/T01; kyto uses only the E, '
                                         'M and H streams (plans/kyto.md)'])
        # An F, P or V ID is no kyto stage ID.
        self.replace(KYTO_PLAN, '| kyto/0.1/M00/T00 | 工具链', '| kyto/0.1/F00/T00 | 工具链')
        self.assertError('plans/kyto-0.1.md:18: invalid kyto stage ID kyto/0.1/F00/T00')
        self.assertError('plans/kyto-0.1.md:18: retired ID kyto/0.1/F00/T00; kyto uses only the E, M and H streams')

    def test_other_stream_letters_are_retired(self):
        # A letter outside E, M and H, such as the S of the stream set the owner did not choose, is no kyto stream
        # either: the dependency is not counted and the ID is reported.
        self.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `kyto/0.1/S00/T00` |')
        errors, counts = self.result()
        self.assertEqual(errors, ['plans/kyto-0.1.md:16: retired ID kyto/0.1/S00/T00; kyto uses only the E, M and H '
                                  'streams (plans/kyto.md)'])
        self.assertEqual(counts['kyto_stage_depth'], 4)

    def test_retired_ids_outside_the_kept_plans_and_records(self):
        # kyma IDs are void (ADR-0036) and kyto has no F, P or V streams. A file named history is not a history
        # directory.
        self.write('docs/governance/tracking.md', self.RETIRED_TEXT)
        self.write('docs/history.md', self.RETIRED_TEXT)
        self.assertEqual(self.errors(), [
            f'{name}:3: {message}' for name in ('docs/governance/tracking.md', 'docs/history.md') for message in (
                'retired ID kyma/0.1/F00/T00; kyma IDs are void since kyma was merged into kyto (ADR-0036); new IDs: '
                'progress/history/kyto/2026-11-10-reinstantiation.md',
                'retired ID kyto/0.1/F00/T01; kyto uses only the E, M and H streams (plans/kyto.md)')])

    def test_retired_ids_of_each_stream_and_level(self):
        # Milestone and task IDs of the P, V and F streams, and kyma IDs of any stream, each reported once.
        self.write('docs/governance/tracking.md', '# 说明\n\n性能原为kyto/0.1/P00。\n验证原为 `kyto/0.1/V01/T02`、'
                   '`kyto/0.1/V01/T02`。\n基座原为kyto/0.1/F00。\n键盘误写为 kyma/0.1/E00/T01。\n')
        streams = 'kyto uses only the E, M and H streams (plans/kyto.md)'
        self.assertEqual(self.errors(), [
            f'docs/governance/tracking.md:3: retired ID kyto/0.1/P00; {streams}',
            f'docs/governance/tracking.md:4: retired ID kyto/0.1/V01/T02; {streams}',
            f'docs/governance/tracking.md:5: retired ID kyto/0.1/F00; {streams}',
            'docs/governance/tracking.md:6: retired ID kyma/0.1/E00/T01; kyma IDs are void since kyma was merged into '
            'kyto (ADR-0036); new IDs: progress/history/kyto/2026-11-10-reinstantiation.md'])

    def test_retired_ids_in_the_kept_plans_and_records(self):
        # Archived plans, history, decisions, dated research and proposals, and the ID migration ledgers keep the old
        # IDs.
        for name in ('plans/archive/kyma-0.1.md', 'progress/archive/kyma-0.1.md',
                     'progress/history/kyto/2026-11-10-reinstantiation.md', 'docs/decisions/0036-kyma-into-kyto.md',
                     'docs/research/kosmo-target/display.md', 'docs/proposals/kosmo-display-stack.md',
                     'plans/krepi-id-migration.md'):
            self.write(name, self.RETIRED_TEXT)
        self.assertEqual(self.errors(), [])

    def test_current_kyto_proposals_name_no_retired_ids(self):
        # kyto 0.1 writes its current proposals as docs/proposals/kyto-<topic>.md (plans/kyto.md).
        self.write('docs/proposals/kyto-keyboard.md', self.RETIRED_TEXT)
        self.assertEqual(self.errors(), [
            'docs/proposals/kyto-keyboard.md:3: retired ID kyma/0.1/F00/T00; kyma IDs are void since kyma was merged '
            'into kyto (ADR-0036); new IDs: progress/history/kyto/2026-11-10-reinstantiation.md',
            'docs/proposals/kyto-keyboard.md:3: retired ID kyto/0.1/F00/T01; kyto uses only the E, M and H streams '
            '(plans/kyto.md)'])

    def test_retired_kyma_id_in_the_dependency_cell(self):
        # The successor of a kyma task is a kyto task, written in the dependency cell: the ID is reported as retired,
        # not as a cross-project prerequisite.
        self.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `kyma/0.1/F00/T01` |')
        self.assertEqual(self.errors(), [
            'plans/kyto-0.1.md:16: retired ID kyma/0.1/F00/T01; kyma IDs are void since kyma was merged into kyto '
            '(ADR-0036); new IDs: progress/history/kyto/2026-11-10-reinstantiation.md'])


class KoineStages(Fixture, unittest.TestCase):
    """koine stages follow the same rules under their own prefix, the G, C, A and X streams and their counters."""

    FILES = ((KOINE_PLAN, KOINE_FIXTURE_PLAN), (KOINE_STATE, KOINE_FIXTURE_STATE),
             (KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW))
    validate = staticmethod(validate_koine_stages)

    def test_fixture_is_valid(self):
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts, {'koine_stages': 1, 'koine_stage_milestones': 3,
                                  'koine_stage_tasks': 3, 'koine_stage_depth': 2,
                                  # G00/T00 hands the move to C00/T00 in its "不含" cell.
                                  'koine_stage_handoffs': 1, 'koine_stage_blocked': 0,
                                  'koine_stage_cancelled': 0, 'koine_stage_checkpoints': 0})

    def test_streams_are_g_c_a_and_x(self):
        # A row with another stream letter is not a koine ID; an X milestone is.
        self.replace(KOINE_PLAN, '| koine/0.1/C00 | 回填与归档 |', '| koine/0.1/F00 | 回填与归档 |')
        self.assertError('plans/koine-0.1.md:7: invalid koine stage ID koine/0.1/F00')
        self.replace(KOINE_PLAN, '| koine/0.1/F00 | 回填与归档 |', '| koine/0.1/C00 | 回填与归档 |')
        self.replace(KOINE_PLAN, '| koine/0.1/C00 | 回填与归档 | 本节任务全部 COMPLETE |\n',
                     '| koine/0.1/C00 | 回填与归档 | 本节任务全部 COMPLETE |\n'
                     '| koine/0.1/X00 | 外部文档 | 本节任务全部 COMPLETE |\n')
        self.replace(KOINE_STATE, '| koine/0.1/C00 | PLANNED | NOT RUN | 回填与归档 |\n',
                     '| koine/0.1/C00 | PLANNED | NOT RUN | 回填与归档 |\n| koine/0.1/X00 | PLANNED | NOT RUN | 外部文档 |\n')
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts['koine_stage_milestones'], 4)

    def test_cross_project_prerequisites_are_not_dependencies(self):
        self.replace(KOINE_PLAN, '| koine/0.1/A00/T00 | CI | — |', '| koine/0.1/A00/T00 | CI | `krepi/0.1/F00/T02` |')
        self.assertError('koine/0.1/A00/T00 names krepi/0.1/F00/T02 in its dependency cell; '
                         'cross-project prerequisites belong in the criteria')

    def test_queue_follows_dependencies(self):
        self.replace(KOINE_PLAN, '| 2 | `koine/0.1/G00/T00` | 类别与生命周期 |\n| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n',
                     '| 2 | `koine/0.1/C00/T00` | 归档迁移 |\n| 3 | `koine/0.1/G00/T00` | 类别与生命周期 |\n')
        self.assertError('koine/0.1/C00/T00: queued before its dependency koine/0.1/G00/T00')

    def test_projects_are_checked_independently(self):
        # The krepi run reports the krepi task that a koine criterion names; a koine ID in a krepi page is checked
        # by the koine run.
        errors = validate_krepi_stages(self.root, self.docs)[0]
        self.assertTrue(any('plans/koine-0.1.md: undefined krepi stage reference krepi/0.1/F00/T02' in error
                            for error in errors), errors)
        self.assertEqual(self.errors(), [])
        self.write(OVERVIEW, '# krepi\n\n文档的切片由koine/0.1/A01/T01交付。\n')
        self.assertError('plans/krepi.md: undefined koine stage reference koine/0.1/A01/T01')


NEW_HEADER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n'
OLD_HEADER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |\n| --- | --- | --- | --- | --- | --- |\n'


def finding(number, status='OPEN', assignee='—', text='发现', owner='建议', date='2026-11-20'):
    """A findings register row; assignee None leaves out the 承接任务 cell (the columns before ADR-0056)."""
    cells = [number, date, status, '开工', text, owner] + ([] if assignee is None else [assignee])
    return '| ' + ' | '.join(cells) + ' |\n'


def register(rows=(), disposed=(), header=NEW_HEADER, disposed_header=None):
    """A "## 发现登记" section with its "### 已处置" table."""
    return (f'\n## 发现登记\n\n{header}' + ''.join(rows) + '\n### 已处置\n\n' + (disposed_header or header)
            + ''.join(disposed))


def next_steps(*tasks):
    """A "## 下一步" section whose numbered items start with `tasks`."""
    return '\n## 下一步\n\n' + ''.join(f'{number}. `{task}`（活动）：本批判据 D1。\n'
                                         for number, task in enumerate(tasks, 1))


class Findings:
    """Status pages with a findings register (ADR-0056); `page` appends sections to the fixture status page."""

    STATE = None

    def reset(self):
        """Start again from the fixture files."""
        self.tearDown()
        self.setUp()

    def page(self, *sections):
        path = (self.root / self.STATE).resolve()
        self.docs[path] += ''.join(sections)


class KoineFindings(Findings, Fixture, unittest.TestCase):
    """The 承接任务 column and the reserved task of a koine page (S1–S12 of docs/proposals/koine-context-ownership.md,
    S7 as corrected by its review). koine/0.1/A00/T01 is the reserved task where a test adds it."""

    FILES = ((KOINE_PLAN, KOINE_FIXTURE_PLAN), (KOINE_STATE, KOINE_FIXTURE_STATE),
             (KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW))
    STATE = KOINE_STATE
    validate = staticmethod(validate_koine_stages)

    def reserve(self, state='PLANNED', deps='—'):
        """Add the reserved task koine/0.1/A00/T01 (its plan row, queue entry, SR rule and status row)."""
        self.replace(KOINE_PLAN, '| koine/0.1/C00/T00 | 归档迁移 | `koine/0.1/G00/T00` | D1：迁移 | — | M |\n',
                     '| koine/0.1/C00/T00 | 归档迁移 | `koine/0.1/G00/T00` | D1：迁移 | — | M |\n'
                     f'| koine/0.1/A00/T01 | 预留 | {deps} | D1：条目 | — | L |\n')
        self.replace(KOINE_PLAN, '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n',
                     '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n| 4 | `koine/0.1/A00/T01` | 预留 |\n')
        self.replace(KOINE_PLAN, '## 推进队列\n', '**SR：预留任务的规则**（适用 `koine/0.1/A00/T01`）\n\n## 推进队列\n')
        self.replace(KOINE_STATE, '| koine/0.1/A00/T00 | PLANNED | NOT RUN | 队列第 1 位 |\n',
                     '| koine/0.1/A00/T00 | PLANNED | NOT RUN | 队列第 1 位 |\n'
                     f'| koine/0.1/A00/T01 | {state} | NOT RUN | 预留，已处置 0 项 |\n')

    def test_valid_cells(self):
        # S1: —, one task, several tasks and another project's task, in both tables.
        self.page(next_steps('koine/0.1/A00/T00'), register(
            [finding('DD-01'), finding('DD-02', assignee='`koine/0.1/C00/T00`'),
             finding('DD-03', assignee='`koine/0.1/G00/T00`、`krepi/0.1/F00/T02`')],
            [finding('DD-04', 'RESOLVED', '`koine/0.1/A00/T00`'), finding('DD-05', 'RESOLVED')]))
        self.assertEqual(self.errors(), [])

    def test_pages_outside_the_legacy_list_need_the_column(self):
        # S2: koine 0.1 is not in LEGACY_FINDING_HEADER.
        self.page(register([finding('DD-01', assignee=None)], header=OLD_HEADER))
        self.assertError('progress/projects/koine-0.1.md:12: the findings register lacks the 承接任务 column (ADR-0056)')

    def test_both_tables_have_the_same_columns(self):
        # S4
        self.page(register([finding('DD-01')], [finding('DD-02', 'RESOLVED', None)], disposed_header=OLD_HEADER))
        self.assertError('the disposed findings table has other columns than the first one')

    def test_other_columns_are_rejected(self):
        self.page(register(header='| 编号 | 日期 | 状态 | 发现 |\n| --- | --- | --- | --- |\n'))
        self.assertError('the findings register has the columns 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务')

    def test_cell_format(self):
        # S5: spaces, bare IDs, other separators, — with IDs, an empty cell; S6: a milestone and a range.
        for cell in ('`koine/0.1/C00/T00`、 `koine/0.1/G00/T00`', 'koine/0.1/C00/T00',
                     '`koine/0.1/C00/T00`,`koine/0.1/G00/T00`', '—、`koine/0.1/C00/T00`', '', '`koine/0.1/C00`',
                     '`koine/0.1/C00/T00`–`T01`', '`koine/0.1/C00/T00` 等'):
            with self.subTest(cell=cell):
                self.reset()
                self.page(register([finding('DD-01', assignee=cell)]))
                self.assertError(f'承接任务 of DD-01 is — or backticked task IDs separated by 、, not {cell!r}')

    def test_cell_tasks_are_defined(self):
        # S6: an undefined task, a cancelled task and a task named twice.
        self.replace(KOINE_PLAN, '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n',
                     '| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n\n## 取消的任务\n\n| 取消的 ID | 取消日期 | 原范围 | 继任 |\n'
                     '| --- | --- | --- | --- |\n| koine/0.1/C00/T05 | 2026-11-18 | 旧迁移 | `koine/0.1/C00/T00` |\n')
        self.page(register([finding('DD-01', assignee='`koine/0.1/C00/T09`'),
                            finding('DD-02', assignee='`koine/0.1/C00/T05`'),
                            finding('DD-03', assignee='`koine/0.1/C00/T00`、`koine/0.1/C00/T00`')]))
        errors = self.errors()
        for fragment in ('承接任务 of DD-01 names the undefined task koine/0.1/C00/T09',
                         '承接任务 of DD-02 names the cancelled task koine/0.1/C00/T05',
                         '承接任务 of DD-03 names koine/0.1/C00/T00 twice'):
            self.assertTrue(any(fragment in error for error in errors), (fragment, errors))

    def test_runnable_reserved_task_takes_the_active_slot(self):
        # S7, koine: an OPEN finding names the reserved task and its dependencies are COMPLETE.
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T00'), register([finding('DD-01', assignee='`koine/0.1/A00/T01`')]))
        self.assertError('reserved task koine/0.1/A00/T01 is runnable')
        self.reset()
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T01', 'koine/0.1/G00/T00'),
                  register([finding('DD-01', assignee='`koine/0.1/A00/T01`')]))
        self.assertEqual(self.errors(), [])

    def test_reserved_task_waiting_on_a_dependency_is_not_listed(self):
        # S7, koine: the dependency koine/0.1/G00/T00 is not COMPLETE.
        self.reserve(deps='`koine/0.1/G00/T00`')
        self.page(next_steps('koine/0.1/A00/T00'), register([finding('DD-01', assignee='`koine/0.1/A00/T01`')]))
        self.assertEqual(self.errors(), [])

    def test_idle_reserved_task_is_not_listed(self):
        # S8: no OPEN finding names it, yet 下一步 starts an item with it.
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T01'), register([finding('DD-01', assignee='`koine/0.1/C00/T00`')]))
        self.assertError('reserved task koine/0.1/A00/T01 is idle: no OPEN finding names it in 承接任务')
        # Naming it later in an item does not list it.
        self.reset()
        self.reserve()
        self.page('\n## 下一步\n\n1. `koine/0.1/A00/T00`：之后才是 `koine/0.1/A00/T01`。\n', register())
        self.assertEqual(self.errors(), [])

    def test_disposed_findings_leave_the_reserved_task_idle(self):
        # S10: the finding that names it is RESOLVED in the disposed table.
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T01'),
                  register(disposed=[finding('DD-01', 'RESOLVED', '`koine/0.1/A00/T01`')]))
        self.assertError('reserved task koine/0.1/A00/T01 is idle')
        self.reset()
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T00'),
                  register(disposed=[finding('DD-01', 'RESOLVED', '`koine/0.1/A00/T01`')]))
        self.assertEqual(self.errors(), [])

    def test_reserved_task_in_progress_is_listed(self):
        # S12 (the ABSORBED entry under ### 已处置, as ADR-0070 decision 15 requires)
        self.reserve('IN PROGRESS')
        self.page(next_steps('koine/0.1/A00/T00'),
                  register(disposed=[finding('DD-01', 'ABSORBED', '`koine/0.1/A00/T01`')]))
        self.assertError('reserved task koine/0.1/A00/T01 is IN PROGRESS, but no item of 下一步 starts with it')
        self.reset()
        self.reserve('IN PROGRESS')
        self.page(next_steps('koine/0.1/A00/T01'),
                  register(disposed=[finding('DD-01', 'ABSORBED', '`koine/0.1/A00/T01`')]))
        self.assertEqual(self.errors(), [])

    # The 状态 of an entry and its table, and the two cases of reassignment (ADR-0070 decisions 13–15, OD-D94).

    def test_states_match_their_tables(self):
        self.page(next_steps('koine/0.1/A00/T00'), register(
            [finding('DD-01')],
            [finding(f'DD-0{n}', state) for n, state in enumerate(('ABSORBED', 'RESOLVED', 'TRANSFERRED', 'DEFERRED'), 2)]))
        self.assertEqual(self.errors(), [])
        for state in ('ABSORBED', 'RESOLVED', 'TRANSFERRED', 'DEFERRED', 'CLOSED'):
            with self.subTest(state=state):
                self.reset()
                self.page(next_steps('koine/0.1/A00/T00'), register([finding('DD-01', state)]))
                self.assertError(f"DD-01 is '{state}' in the open findings table; a disposed entry moves under ### 已处置")
        for state in ('OPEN', 'CLOSED'):
            with self.subTest(state=state):
                self.reset()
                self.page(next_steps('koine/0.1/A00/T00'), register(disposed=[finding('DD-01', state)]))
                self.assertError(f"DD-01 is '{state}' under ### 已处置, which holds ABSORBED, RESOLVED, TRANSFERRED, "
                                 "DEFERRED")

    def test_new_entries_are_high_or_medium(self):
        # ADR-0073 decisions 6 and 7: entries dated SEVERITY_FROM or later start 发现 with （高） or （中）, in either table;
        # earlier entries are not graded.
        day = check_krepi_stages.SEVERITY_FROM.isoformat()
        before = (check_krepi_stages.SEVERITY_FROM - datetime.timedelta(days=1)).isoformat()
        self.page(next_steps('koine/0.1/A00/T00'), register(
            [finding('DD-01', date=before), finding('DD-02', text='（高）缺陷', date=day)],
            [finding('DD-03', 'RESOLVED', text='（中）漂移', date=day)]))
        self.assertEqual(self.errors(), [])
        for text, disposed in (('文档漂移', False), ('（低）措辞', False), ('漂移（中）', False), ('文档漂移', True)):
            with self.subTest(text=text, disposed=disposed):
                self.reset()
                entry = finding('DD-01', 'RESOLVED' if disposed else 'OPEN', text=text, date=day)
                self.page(next_steps('koine/0.1/A00/T00'), register(*(([], [entry]) if disposed else ([entry],))))
                self.assertError(f'DD-01 is dated {day}, on or after {day}, so its 发现 cell starts with （高） or （中）')
        for cell in ('2026-11-31', '2026-12-5', '2026-12-05（补登）', '`2026-12-05`', '２０２６-１２-０５'):
            with self.subTest(cell=cell):
                self.reset()
                self.page(next_steps('koine/0.1/A00/T00'), register([finding('DD-01', text='（高）缺陷', date=cell)]))
                self.assertError(f"DD-01 has the 日期 {cell!r}; write a valid date as YYYY-MM-DD")

    def test_reassigned_open_entry_stays_open(self):
        # Case (i): another PR writes the new handling task, or —, into an OPEN entry; it stays in the open table.
        for cell in ('`koine/0.1/G00/T00`', '—', '`krepi/0.1/F00/T02`'):
            with self.subTest(cell=cell):
                self.reset()
                self.page(next_steps('koine/0.1/A00/T00'), register(
                    [finding('DD-01', assignee=cell, owner='改归：`koine/0.1/C00/T00` → 新值（OD-D70，实例化记录）')]))
                self.assertEqual(self.errors(), [])

    def test_released_deferred_entry_moves_back_open(self):
        # Case (ii), (B): moved back as OPEN with the named task, the entry makes the named reserved task runnable.
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T00'), register(
            [finding('DD-01', assignee='`koine/0.1/A00/T01`', owner='解除条件已满足：由 `koine/0.1/A00/T01` 承接；移回本表')]))
        self.assertError('reserved task koine/0.1/A00/T01 is runnable')
        # Left under ### 已处置 as DEFERRED (the writing (B) replaces), it neither counts nor passes the state check
        # once it is OPEN there.
        self.reset()
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T00'), register(disposed=[finding('DD-01', 'DEFERRED', '`koine/0.1/A00/T01`')]))
        self.assertEqual(self.errors(), [])
        self.reset()
        self.reserve()
        self.page(next_steps('koine/0.1/A00/T00'), register(disposed=[finding('DD-01', 'OPEN', '`koine/0.1/A00/T01`')]))
        self.assertError("DD-01 is 'OPEN' under ### 已处置")

    def test_old_columns_are_checked_for_states_too(self):
        # kalyx 0.1 keeps the six columns; its states still match their tables.
        self.page(register([finding('DD-01', 'RESOLVED', None)], header=OLD_HEADER))
        with mock.patch.object(check_krepi_stages, 'LEGACY_FINDING_HEADER', {Path(self.STATE)}):
            self.assertError("DD-01 is 'RESOLVED' in the open findings table")


class KrepiFindings(Findings, Fixture, unittest.TestCase):
    """The 承接任务 column on a krepi page: krepi/0.1/F00/T00 is the reserved task (SR rule added in setUp)."""

    FILES = ((PLAN, FIXTURE_PLAN), (STATE, FIXTURE_STATE), (OVERVIEW, FIXTURE_OVERVIEW), (MIGRATION, FIXTURE_MIGRATION))
    STATE = STATE
    validate = staticmethod(validate_krepi_stages)

    def setUp(self):
        super().setUp()
        self.replace(PLAN, '## 推进队列\n', '**SR：预留任务的规则**（适用 `krepi/0.1/F00/T00`）\n\n## 推进队列\n')
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 队列第 1 位 |',
                     '| krepi/0.1/F00/T00 | PLANNED | NOT RUN | 预留，已处置 0 项 |')

    def test_legacy_pages_accept_both_headers(self):
        # S3: koine/0.1/C00/T02 added the column to krepi 0.1 and took it out of LEGACY_FINDING_HEADER, so the old
        # header is an error there; a page of the list (kalyx 0.1 only, here the fixture page in its place) accepts both.
        self.page(register([finding('KD-01', assignee=None)], header=OLD_HEADER))
        self.assertError('progress/projects/krepi-0.1.md:11: the findings register lacks the 承接任务 column (ADR-0056)')
        with mock.patch.object(check_krepi_stages, 'LEGACY_FINDING_HEADER', {Path(STATE)}):
            self.assertEqual(self.errors(), [])
            self.reset()
            self.page(register([finding('KD-01')]))
            self.assertEqual(self.errors(), [])

    def test_runnable_krepi_reserved_task_waits_for_its_position(self):
        # S7, krepi: whether it is in the active slot depends on the runnable entries before it.
        self.page(next_steps('krepi/0.1/F00/T01'), register([finding('KD-01', assignee='`krepi/0.1/F00/T00`')]))
        self.assertEqual(self.errors(), [])

    def test_example_in_the_text_does_not_assign(self):
        # S9, the regression of KD-189: the text names the reserved task only as an example.
        row = finding('KD-189', text='重跑之后仍未通过，例如由 `krepi/0.1/F00/T00` 重验', assignee='—',
                      owner='负责人决定；`krepi/0.1/F00/T00` 只是例句')
        self.page(next_steps('krepi/0.1/F00/T01'), register([row]))
        self.assertEqual(self.errors(), [])
        self.reset()
        self.page(next_steps('krepi/0.1/F00/T00'), register([row]))
        self.assertError('reserved task krepi/0.1/F00/T00 is idle')

    def test_old_header_is_not_computed(self):
        # S11: the reserved task of a page with the old header (a page of LEGACY_FINDING_HEADER; the fixture page
        # stands in for kalyx 0.1) is not checked.
        self.page(next_steps('krepi/0.1/F00/T00'), register([finding('KD-01', assignee=None)], header=OLD_HEADER))
        with mock.patch.object(check_krepi_stages, 'LEGACY_FINDING_HEADER', {Path(STATE)}):
            self.assertEqual(self.errors(), [])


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

    FILES = FixtureStages.FILES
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


# The status rows and "下一步" of a current stage status page (koine/0.2/G01/T00, D2 and D3;
# docs/governance/metadata.md#计划与状态页的表). The overview names progress/projects/koine-0.2.md as koine's current page.
ROWS_PLAN = 'plans/koine-0.2.md'
ROWS_STATE = 'progress/projects/koine-0.2.md'
ROWS_FIXTURE_PLAN = '''# koine 0.2

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| koine/0.2/G00 | 复核与写法（决策）：三份 ADR | 本节任务全部 COMPLETE |
| koine/0.2/A00 | 门 | 本节任务全部 COMPLETE |
| koine/0.2/C00 | 大页面的拆分 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| koine/0.2/G00/T00 | 拆分 ADR | — | D1：ADR | — | M |
| koine/0.2/G00/T01 | 编号 ADR | — | D1：ADR | — | M |
| koine/0.2/G00/T02 | 引文 ADR | — | D1：ADR | — | M |
| koine/0.2/A00/T00 | 抽取器 | — | D1：读法 | — | M |
| koine/0.2/A00/T01 | 比较 | `koine/0.2/A00/T00` | D1：比较 | — | M |
| koine/0.2/C00/T00 | 拆分 | `koine/0.2/G00/T00` | D1：拆分 | — | M |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | `koine/0.2/G00/T00` | 拆分 ADR |
| 2 | `koine/0.2/A00/T00` | 抽取器 |
| 3 | `koine/0.2/G00/T01` | 编号 ADR |
| 4 | `koine/0.2/G00/T02` | 引文 ADR |
| 5 | `koine/0.2/A00/T01` | 比较 |
| 6 | `koine/0.2/C00/T00` | 拆分 |
'''
ROWS_FIXTURE_STATE = '''# koine 0.2 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.2/G00 | COMPLETE | PASS | 复核与写法（决策）；3 个任务；T00–T02 COMPLETE |
| koine/0.2/A00 | IN PROGRESS | NOT RUN | 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |
| koine/0.2/C00 | PLANNED | NOT RUN | 大页面的拆分；1 个任务 |

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.2/G00/T00 | COMPLETE | PASS | D1 勾选 |
| koine/0.2/G00/T01 | COMPLETE | PASS | D1 勾选 |
| koine/0.2/G00/T02 | COMPLETE | PASS | D1 勾选 |
| koine/0.2/A00/T00 | COMPLETE | PASS | D1 勾选 |
| koine/0.2/A00/T01 | IN PROGRESS | NOT RUN | 开工；判据未勾选；预算 M，≤2 批，用 0 |

## 下一步

按 [推进队列](../../plans/koine-0.2.md#推进队列) 与 TS-17 投影，活动位是前 3 个可执行条目；P0 不是任务。

1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 批，用 0。
2. `koine/0.2/C00/T00`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤2 个 `atlas/` 的 PR，用 0。
'''
ROWS_README = ('# 进度总览\n\n' + README_TABLE
               + '| casξ · koine | IN PROGRESS | [koine 0.2 状态](projects/koine-0.2.md)；'
                 '[0.2 阶段计划](../plans/koine-0.2.md) |\n')
ROWS_RULE = '(docs/governance/metadata.md#计划与状态页的表)'
KOSMO_ROW = '| casξ · kosmo | IN PROGRESS | [kosmo 0.2 状态](projects/kosmo-0.2.md) |\n'


class StatusRows(Fixture, unittest.TestCase):
    """D2 of koine/0.2/G01/T00: no queue position in a task row's note; a milestone row's work state, result and note
    as its tasks give them."""

    FILES = ((ROWS_PLAN, ROWS_FIXTURE_PLAN), (ROWS_STATE, ROWS_FIXTURE_STATE), (KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW),
             (README, ROWS_README))
    validate = staticmethod(validate_koine_stages)

    def note_error(self, ident, note, expected):
        return (f"{ROWS_STATE}:{self.line(ident)}: the note of {ident} is {note!r}, but its tasks give "
                f"<name>；{expected}, the name naming no queue position or task count {ROWS_RULE}")

    def line(self, ident):
        text = self.docs[(self.root / ROWS_STATE).resolve()]
        return next(number for number, line in enumerate(text.splitlines(), 1) if line.startswith(f'| {ident} |'))

    def test_fixture_is_valid(self):
        self.assertEqual(self.errors(), [])

    def test_only_current_pages_outside_the_transition_constant_are_checked(self):
        self.replace(ROWS_STATE, '| 开工；判据未勾选；', '| 队列第 5 位；判据未勾选；')
        self.assertEqual(len(self.errors()), 1)
        # A page of the transition constant is not reported until its batch removes it (koine/0.2/G01/T00 D5).
        with mock.patch.object(check_krepi_stages, 'UNREWRITTEN_STATUS_PAGES', {Path(ROWS_STATE)}):
            self.assertEqual(self.errors(), [])
        # Nor is a page the overview does not name: a closed stage, or a root without the overview.
        self.replace(README, '[koine 0.2 状态](projects/koine-0.2.md)', '[koine 0.1 状态](projects/koine-0.1.md)')
        self.assertEqual(self.errors(), [])
        del self.docs[(self.root / README).resolve()]
        self.assertEqual(self.errors(), [])

    def test_the_constant_lists_the_pages_not_yet_rewritten(self):
        # Batches 2-4 of koine/0.2/G01/T00 rewrote kalyx 0.2, kosmo 0.1 and kyto 0.1 and removed them; koine/0.2/C00/T00
        # split and rewrote krepi 0.1 and removed it, the last page (its D3).
        self.assertEqual(check_krepi_stages.UNREWRITTEN_STATUS_PAGES, set())

    def test_a_task_note_names_no_queue_position(self):
        original = dict(self.docs)
        for note, position in (('队列第 5 位', '第 5 位'), ('推进队列第 5–7、11 位', '第 5–7、11 位'),
                               ('第 24–36、41 位已关闭', '第 24–36、41 位')):
            with self.subTest(note=note):
                self.docs = dict(original)
                self.replace(ROWS_STATE, '| 开工；判据未勾选；', f'| {note}；判据未勾选；')
                self.assertEqual(self.errors(), [
                    f"{ROWS_STATE}:{self.line('koine/0.2/A00/T01')}: the note of koine/0.2/A00/T01 names the queue "
                    f"position {position!r}; the progress queue alone orders the tasks (TS-17, "
                    "docs/governance/metadata.md#计划与状态页的表)"])
        # A batch or an ordinal of something else is not a position.
        self.docs = dict(original)
        self.replace(ROWS_STATE, '| 开工；判据未勾选；', '| 开工；第 2 批；负责人第 118 项；判据未勾选；')
        self.assertEqual(self.errors(), [])

    def test_the_milestone_work_state_is_derived(self):
        self.replace(ROWS_STATE, '| koine/0.2/A00 | IN PROGRESS |', '| koine/0.2/A00 | PLANNED |')
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:6: koine/0.2/A00 is PLANNED NOT RUN, but its tasks give "
                                         f"IN PROGRESS NOT RUN {ROWS_RULE}"])

    def test_every_task_planned_or_complete(self):
        self.replace(ROWS_STATE, '| koine/0.2/G00 | COMPLETE | PASS |', '| koine/0.2/G00 | IN PROGRESS | NOT RUN |')
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:5: koine/0.2/G00 is IN PROGRESS NOT RUN, but its tasks give "
                                         f"COMPLETE PASS {ROWS_RULE}"])
        self.replace(ROWS_STATE, '| koine/0.2/G00 | IN PROGRESS | NOT RUN |', '| koine/0.2/G00 | COMPLETE | PASS |')
        self.replace(ROWS_STATE, '| koine/0.2/C00 | PLANNED |', '| koine/0.2/C00 | IN PROGRESS |')
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:7: koine/0.2/C00 is IN PROGRESS NOT RUN, but its tasks give "
                                         f"PLANNED NOT RUN {ROWS_RULE}"])

    def test_a_task_without_a_status_row_is_planned(self):
        # C00/T00 has no status row: C00 is PLANNED; were it IN PROGRESS, the row would say so.
        self.assertEqual(self.errors(), [])
        self.replace(ROWS_STATE, '| koine/0.2/A00/T01 | IN PROGRESS | NOT RUN | 开工；判据未勾选；预算 M，≤2 批，用 0 |\n', '')
        self.replace(ROWS_STATE, '| 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |', '| 门；2 个任务；T00 COMPLETE |')
        self.assertEqual(self.errors(), [])

    def test_the_result_is_derived(self):
        # QUALIFIED when a task is QUALIFIED and none FAILED; NOT RUN until every task is COMPLETE.
        self.replace(ROWS_STATE, '| koine/0.2/G00/T01 | COMPLETE | PASS |',
                     '| koine/0.2/G00/T01 | COMPLETE | QUALIFIED |')
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:5: koine/0.2/G00 is COMPLETE PASS, but its tasks give "
                                         f"COMPLETE QUALIFIED {ROWS_RULE}"])
        self.replace(ROWS_STATE, '| koine/0.2/G00 | COMPLETE | PASS |', '| koine/0.2/G00 | COMPLETE | QUALIFIED |')
        self.assertEqual(self.errors(), [])
        self.replace(ROWS_STATE, '| koine/0.2/A00 | IN PROGRESS | NOT RUN |', '| koine/0.2/A00 | IN PROGRESS | PASS |')
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:6: koine/0.2/A00 is IN PROGRESS PASS, but its tasks give "
                                         f"IN PROGRESS NOT RUN {ROWS_RULE}"])

    def test_the_note_writes_the_tasks_of_each_state(self):
        # Sets are compared: a run, single tasks and mixed writing name the same tasks.
        original = dict(self.docs)
        for tasks in ('T00、T01、T02', 'T00、T01–T02', 'T02、T00、T01'):
            with self.subTest(tasks=tasks):
                self.docs = dict(original)
                self.replace(ROWS_STATE, '；T00–T02 COMPLETE |', f'；{tasks} COMPLETE |')
                self.assertEqual(self.errors(), [])
        bad = {
            '门；2 个任务；T00 COMPLETE；T01 已开工': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；3 个任务；T00 COMPLETE；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；2 个任务；T00 COMPLETE': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；2 个任务；T01 IN PROGRESS；T00 COMPLETE': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；2 个任务；T00 COMPLETE；T01 IN PROGRESS；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；2 个任务；T00 COMPLETE；T01 IN PROGRESS；T02 PLANNED': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；2 个任务（T01 由计划变更新建）；T00 COMPLETE；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；队列第 2、5 位；2 个任务；T00 COMPLETE；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门（队列第 2 位）；2 个任务；T00 COMPLETE；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '2 个任务；T00 COMPLETE；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门，2 个任务；T00 COMPLETE；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
            '门；2 个任务；T01–T00 COMPLETE；T01 IN PROGRESS': '2 个任务；T00 COMPLETE；T01 IN PROGRESS',
        }
        for note, expected in bad.items():
            with self.subTest(note=note):
                self.docs = dict(original)
                self.replace(ROWS_STATE, '| 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |', f'| {note} |')
                self.assertEqual(self.errors(), [self.note_error('koine/0.2/A00', note, expected)])

    def test_the_name_may_be_the_whole_outcome(self):
        # The name is the stage plan's 成果, usually the part before its first colon; the check does not read its text,
        # so a whole 成果 with ； passes (kosmo/0.1/F00 keeps its own), and it still names no queue position.
        note = '门：CI；抽取器；比较；2 个任务；T00 COMPLETE；T01 IN PROGRESS'
        self.replace(ROWS_STATE, '| 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |', f'| {note} |')
        self.assertEqual(self.errors(), [])
        bad = '门：CI；队列第 2 位；2 个任务；T00 COMPLETE；T01 IN PROGRESS'
        self.replace(ROWS_STATE, f'| {note} |', f'| {bad} |')
        self.assertEqual(self.errors(), [self.note_error('koine/0.2/A00', bad,
                                                         '2 个任务；T00 COMPLETE；T01 IN PROGRESS')])

    def test_runs_of_three_and_blocked_tasks(self):
        # Five G00 tasks: T00 COMPLETE, T01 IN PROGRESS, T02–T04 BLOCKED; the rule writes the run, a mixed writing of
        # the same set passes (the check compares sets), and the derived note names BLOCKED after IN PROGRESS.
        self.replace(ROWS_PLAN, '| koine/0.2/G00/T02 | 引文 ADR | — | D1：ADR | — | M |\n',
                     '| koine/0.2/G00/T02 | 引文 ADR | — | D1：ADR | — | M |\n'
                     '| koine/0.2/G00/T03 | 读法 ADR | — | D1：ADR | — | M |\n'
                     '| koine/0.2/G00/T04 | 线数 ADR | — | D1：ADR | — | M |\n')
        self.replace(ROWS_PLAN, '| 6 | `koine/0.2/C00/T00` | 拆分 |\n',
                     '| 6 | `koine/0.2/C00/T00` | 拆分 |\n| 7 | `koine/0.2/G00/T03` | 读法 ADR |\n'
                     '| 8 | `koine/0.2/G00/T04` | 线数 ADR |\n')
        self.replace(ROWS_STATE, '| koine/0.2/G00/T01 | COMPLETE | PASS | D1 勾选 |\n',
                     '| koine/0.2/G00/T01 | IN PROGRESS | NOT RUN | 批 1 |\n')
        self.replace(ROWS_STATE, '| koine/0.2/G00/T02 | COMPLETE | PASS | D1 勾选 |\n',
                     '| koine/0.2/G00/T02 | BLOCKED | NOT RUN | 停在批 1 |\n'
                     '| koine/0.2/G00/T03 | BLOCKED | NOT RUN | 停 |\n'
                     '| koine/0.2/G00/T04 | BLOCKED | NOT RUN | 停 |\n')
        expected = '5 个任务；T00 COMPLETE；T01 IN PROGRESS；T02–T04 BLOCKED'
        self.replace(ROWS_STATE, '| koine/0.2/G00 | COMPLETE | PASS | 复核与写法（决策）；3 个任务；T00–T02 COMPLETE |',
                     f'| koine/0.2/G00 | IN PROGRESS | NOT RUN | 复核与写法（决策）；{expected} |')
        self.assertEqual(self.errors(), [])
        self.replace(ROWS_STATE, '；T02–T04 BLOCKED |', '；T02、T03–T04 BLOCKED |')
        self.assertEqual(self.errors(), [])
        self.replace(ROWS_STATE, '；T01 IN PROGRESS；T02、T03–T04 BLOCKED |', '；T01 IN PROGRESS；T02、T03 BLOCKED |')
        note = '复核与写法（决策）；5 个任务；T00 COMPLETE；T01 IN PROGRESS；T02、T03 BLOCKED'
        self.assertEqual(self.errors(), [self.note_error('koine/0.2/G00', note, expected)])

    def test_note_task_text_writes_runs_of_three(self):
        self.assertEqual(check_krepi_stages.note_task_text({0, 1}), 'T00、T01')
        self.assertEqual(check_krepi_stages.note_task_text({0, 1, 2, 4}), 'T00–T02、T04')
        self.assertEqual(check_krepi_stages.note_task_text({0, 2, 3, 4, 7, 8}), 'T00、T02–T04、T07、T08')


class PerformanceMilestone(Fixture, unittest.TestCase):
    """A P milestone whose tasks are all COMPLETE and one FAILED is COMPLETE FAILED, as its rejected task is (the
    exception of the COMPLETE rule reads for the milestone as for the task); in other streams both are reported."""

    PLAN_TEXT = '''# kosmo 0.2

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| kosmo/0.2/P00 | 性能实验 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| kosmo/0.2/P00/T00 | 实验甲 | — | D1：测量 | — | S |
| kosmo/0.2/P00/T01 | 实验乙 | — | D1：测量 | — | S |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | `kosmo/0.2/P00/T00` | 实验甲 |
| 2 | `kosmo/0.2/P00/T01` | 实验乙 |
'''
    STATE_TEXT = '''# kosmo 0.2 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.2/P00 | COMPLETE | FAILED | 性能实验；2 个任务；T00、T01 COMPLETE |
| kosmo/0.2/P00/T00 | COMPLETE | PASS | D1 勾选 |
| kosmo/0.2/P00/T01 | COMPLETE | FAILED | 候选被否决 |
'''
    FILES = (('plans/kosmo-0.2.md', PLAN_TEXT), ('progress/projects/kosmo-0.2.md', STATE_TEXT),
             (KOSMO_OVERVIEW, f'# kosmo\n\n链深上限为 {KOSMO.depth_limit}。\n'),
             (README, '# 进度总览\n\n' + README_TABLE + KOSMO_ROW))
    validate = staticmethod(validate_kosmo_stages)

    def test_failed_milestone(self):
        self.assertEqual(self.errors(), [])
        self.replace('progress/projects/kosmo-0.2.md', '| kosmo/0.2/P00 | COMPLETE | FAILED |',
                     '| kosmo/0.2/P00 | COMPLETE | PASS |')
        self.assertEqual(self.errors(), ['progress/projects/kosmo-0.2.md:5: kosmo/0.2/P00 is COMPLETE PASS, but its '
                                         f'tasks give COMPLETE FAILED {ROWS_RULE}'])
        # The exception is the performance stream's: an F milestone and task COMPLETE / FAILED are still reported.
        for name in ('plans/kosmo-0.2.md', 'progress/projects/kosmo-0.2.md'):
            path = (self.root / name).resolve()
            self.docs[path] = self.docs[path].replace('kosmo/0.2/P00', 'kosmo/0.2/F00')
        self.replace('progress/projects/kosmo-0.2.md', '| kosmo/0.2/F00 | COMPLETE | PASS |',
                     '| kosmo/0.2/F00 | COMPLETE | FAILED |')
        self.assertEqual(self.errors(), ['kosmo/0.2/F00: COMPLETE without a scoped passing result',
                                         'kosmo/0.2/F00/T01: COMPLETE without a scoped passing result'])


class NextSteps(Fixture, unittest.TestCase):
    """D3 of koine/0.2/G01/T00: the shape and number of the items of "下一步"."""

    FILES = StatusRows.FILES
    validate = staticmethod(validate_koine_stages)

    def line(self, text):
        page = self.docs[(self.root / ROWS_STATE).resolve()]
        return next(number for number, line in enumerate(page.splitlines(), 1) if line.startswith(text))

    def test_fixture_is_valid(self):
        self.assertEqual(self.errors(), [])

    def test_items_may_leave_out_the_tags_and_name_criteria_keys(self):
        self.replace(ROWS_STATE, '`koine/0.2/A00/T01`（活动，已开工）：批 1，D1；', '`koine/0.2/A00/T01`：D1–D3、D5；')
        self.assertEqual(self.errors(), [])
        self.replace(ROWS_STATE, '`koine/0.2/A00/T01`：D1–D3、D5；', '`koine/0.2/A00/T01`（纯等待负责人决定）：批 2，D4；')
        self.assertEqual(self.errors(), [])

    def test_a_section_without_items_or_an_introduction(self):
        self.replace(ROWS_STATE, '按 [推进队列](../../plans/koine-0.2.md#推进队列) 与 TS-17 投影，活动位是前 3 个可执行条目；P0 不是任务。\n\n', '')
        self.assertEqual(self.errors(), [])
        page = self.docs[(self.root / ROWS_STATE).resolve()]
        self.write(ROWS_STATE, page[:page.index('\n1. ')] + '\n')
        self.assertEqual(self.errors(), [])

    def test_the_introduction_is_one_sentence(self):
        self.replace(ROWS_STATE, '可执行条目；P0 不是任务。', '可执行条目。P0 不是任务。')
        self.assertEqual(self.errors(), [
            f"{ROWS_STATE}:{self.line('## 下一步')}: the introduction of 下一步 has 2 sentences; it is at most one "
            f"sentence of projection, the rest belongs in the history records or the plans {ROWS_RULE}"])

    def test_the_introduction_is_one_paragraph(self):
        original = dict(self.docs)
        for added in ('\n负责人另行指定的经过见历史记录', '- 负责人另行指定的经过见历史记录'):
            with self.subTest(added=added):
                self.docs = dict(original)
                self.replace(ROWS_STATE, '；P0 不是任务。\n', f'；P0 不是任务。\n{added}\n')
                errors = self.errors()
                self.assertIn(f"{ROWS_STATE}:{self.line(added.strip())}: 下一步 has more than one paragraph before its "
                              f"list; the introduction is at most one sentence of projection {ROWS_RULE}", errors)

    def test_nothing_after_the_list(self):
        page = self.docs[(self.root / ROWS_STATE).resolve()]
        after = '活动位只有上列两项。'
        self.write(ROWS_STATE, page + f'\n{after}\n')
        self.assertEqual(self.errors(), [
            f"{ROWS_STATE}:{self.line(after)}: 下一步 has text after or between its items; each item is one line and "
            f"the list ends the section {ROWS_RULE}"])
        between = '   开工前先写开工记录。'
        self.write(ROWS_STATE, page.replace('，用 0。\n2.', f'，用 0。\n{between}\n2.'))
        self.assertEqual(self.errors(), [
            f"{ROWS_STATE}:{self.line(between)}: 下一步 has text after or between its items; each item is one line and "
            f"the list ends the section {ROWS_RULE}"])

    def test_the_shape_of_an_item(self):
        original = dict(self.docs)
        item = '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 批，用 0。'
        for written in ('1. `koine/0.2/A00/T01`（活动，已开工）：批 1（抽取器的读法），D1；剩余预算 M，≤2 批，用 0。',
                        '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；预算 M，≤2 批，用 0 个。',
                        '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 ≤2 PR。',
                        '1. `koine/0.2/A00/T01`（活动，已开工）：批 1 → D1；剩余预算 M，≤2 批，用 0。',
                        '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1 的 N5 部分；剩余预算 M，≤2 批，用 0。',
                        '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 批，用 0。另见记录。'):
            with self.subTest(written=written):
                self.docs = dict(original)
                self.replace(ROWS_STATE, item, written)
                self.assertEqual(self.errors(), [
                    f"{ROWS_STATE}:{self.line('1. ')}: 下一步 item 1 is not n. `<Task ID>`（<tags>）：<criteria>；剩余预算 "
                    f"<size>，<cap>，用 <n>。 {ROWS_RULE}"])

    def test_a_budget_with_two_caps_gives_both_uses(self):
        # A budget of several caps (a kalyx task: PRs and full gate runs) gives the uses in the order of the caps.
        item = '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 批，用 0。'
        written = '1. `koine/0.2/A00/T01`（活动，已开工）：批 4，D5、D6；剩余预算 L，≤5 PR、完整门 ≤1，用 4、0。'
        self.replace(ROWS_STATE, item, written)
        self.assertEqual(self.errors(), [])
        original = dict(self.docs)
        for wrong in ('用 4、。', '用 4，0。', '用 4、0 个。', '用 4/0。', '用 、0。'):
            with self.subTest(wrong=wrong):
                self.docs = dict(original)
                self.replace(ROWS_STATE, written, written.replace('用 4、0。', wrong))
                self.assertEqual(self.errors(), [
                    f"{ROWS_STATE}:{self.line('1. ')}: 下一步 item 1 is not n. `<Task ID>`（<tags>）：<criteria>；剩余预算 "
                    f"<size>，<cap>，用 <n>。 {ROWS_RULE}"])

    def test_tags_numbers_and_tasks(self):
        self.replace(ROWS_STATE, '（活动，已开工）', '（活动，IN PROGRESS）')
        self.assertEqual(self.errors(), [
            f"{ROWS_STATE}:{self.line('1. ')}: 下一步 item 1 has the tag 'IN PROGRESS'; the tags are "
            f"活动、已开工、未开工、可执行、不在活动位、纯等待负责人决定、决定后收尾 {ROWS_RULE}"])
        self.replace(ROWS_STATE, '（活动，IN PROGRESS）', '（活动，已开工）')
        self.replace(ROWS_STATE, '\n2. `koine/0.2/C00/T00`', '\n3. `koine/0.2/C00/T00`')
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:{self.line('3. ')}: 下一步 item 2 is numbered 3"])
        self.replace(ROWS_STATE, '\n3. `koine/0.2/C00/T00`', '\n2. `koine/0.2/C00`')
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:{self.line('2. ')}: 下一步 item 2 names koine/0.2/C00, not a "
                                         "koine task"])

    def test_at_most_five_items(self):
        # kosmo lists at most five items, without lines.
        items = ''.join(f'{number}. `kosmo/0.2/P00/T0{number % 2}`（活动）：D1；剩余预算 S，1 PR，用 0。\n'
                        for number in range(1, 7))
        self.write('plans/kosmo-0.2.md', PerformanceMilestone.PLAN_TEXT)
        self.write('progress/projects/kosmo-0.2.md', PerformanceMilestone.STATE_TEXT + '\n## 下一步\n\n' + items)
        self.write(KOSMO_OVERVIEW, f'# kosmo\n\n链深上限为 {KOSMO.depth_limit}。\n')
        self.replace(README, '| casξ · koine |', KOSMO_ROW + '| casξ · koine |')
        errors = validate_kosmo_stages(self.root, self.docs)[0]
        self.assertEqual(errors, ['progress/projects/kosmo-0.2.md:9: 下一步 has 6 items, limit 5 (TS-17)'])


# DD-190 of koine/0.3/A04/T00 (ADR-0079 decisions 2 and 3): "下一步" lists at most N + 2 items, N being the one row of
# the "## 活动位数" table of the page (T54), else 3; no tag names a line, except kyto's until its migration
# (LINE_TAGS_UNTIL); 纯等待负责人决定 and 决定后收尾 are koine's; other projects may list the runnable items next after
# the active slots, tagged 可执行，不在活动位.
def slots_section(count, decision='—'):
    """A "## 活动位数" section of one row (T54), placed before "## 下一步"."""
    return f'## 活动位数\n\n| 活动位数 | 决定 | 日期 |\n| --- | --- | --- |\n| {count} | {decision} | 2026-12-04 |\n\n'


def stage_pages(project, stream, count, items, slots=''):
    """A stage plan and a current status page of `project` 0.2: one milestone of `count` PLANNED tasks queued in order,
    the "下一步" items as (task number, tags), and `slots` (a "## 活动位数" section or nothing) before "下一步"."""
    tasks = [f'{project}/0.2/{stream}00/T{number:02}' for number in range(count)]
    plan = (f'# {project} 0.2\n\n| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n'
            f'| {project}/0.2/{stream}00 | 成果 | 本节任务全部 COMPLETE |\n\n'
            '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n'
            + ''.join(f'| {task} | 交付 | — | D1：交付 | — | S |\n' for task in tasks)
            + '\n## 推进队列\n\n| 位次 | Task ID | 目标 |\n| --- | --- | --- |\n'
            + ''.join(f'| {place} | `{task}` | 目标 |\n' for place, task in enumerate(tasks, 1)))
    state = (f'# {project} 0.2 状态\n\n' + STATUS_HEADER
             + f'| {project}/0.2/{stream}00 | PLANNED | NOT RUN | 成果；{count} 个任务 |\n'
             + ''.join(f'| {task} | PLANNED | NOT RUN | 未开工 |\n' for task in tasks) + '\n' + slots
             + '## 下一步\n\n按推进队列投影（TS-17）。\n\n'
             + ''.join(f'{place}. `{tasks[number]}`（{tags}）：本批判据待开工记录；剩余预算 S，1 PR，用 0。\n'
                       for place, (number, tags) in enumerate(items, 1)))
    return plan, state


KOSMO_02 = 'progress/projects/kosmo-0.2.md'
KYTO_02 = 'progress/projects/kyto-0.2.md'


class ActiveSlotCount(Fixture, unittest.TestCase):
    """DD-190 of koine/0.3/A04/T00: the number of items of "下一步" by the page's 活动位数, and its tags without lines."""

    FILES = StatusRows.FILES
    validate = staticmethod(validate_koine_stages)

    def line(self, name, text):
        page = self.docs[(self.root / name).resolve()]
        return next(number for number, line in enumerate(page.splitlines(), 1) if line.startswith(text))

    def koine_items(self, count, tags='活动，未开工', slots=''):
        """Give the koine fixture page `count` "下一步" items (its six tasks in turn) and `slots` before "下一步"."""
        page = self.docs[(self.root / ROWS_STATE).resolve()]
        tasks = ['koine/0.2/G00/T00', 'koine/0.2/A00/T00', 'koine/0.2/G00/T01', 'koine/0.2/G00/T02', 'koine/0.2/A00/T01',
                 'koine/0.2/C00/T00']
        items = ''.join(f'{place}. `{tasks[(place - 1) % 6]}`（{tags}）：本批判据待开工记录；剩余预算 M，≤2 批，用 0。\n'
                        for place in range(1, count + 1))
        head = page[:page.index('## 活动位数' if '## 活动位数' in page else '## 下一步')]
        self.write(ROWS_STATE, head + slots + page[page.index('## 下一步'):page.index('\n1. ') + 1] + items)

    def other(self, project, stream, validate, overview, count, items, slots=''):
        """The errors of a current `project` 0.2 page (stage_pages) named by the overview."""
        plan, state = stage_pages(project, stream, count, items, slots)
        self.write(f'plans/{project}-0.2.md', plan)
        self.write(f'progress/projects/{project}-0.2.md', state)
        self.write(f'plans/{project}.md', overview)
        self.replace(README, '| casξ · koine |',
                     f'| casξ · {project} | IN PROGRESS | [{project} 0.2 状态](projects/{project}-0.2.md) |\n| casξ · koine |')
        return validate(self.root, self.docs)[0]

    def kosmo(self, count, items, slots=''):
        return self.other('kosmo', 'F', validate_kosmo_stages, f'# kosmo\n\n链深上限为 {KOSMO.depth_limit}。\n', count, items, slots)

    def kyto(self, count, items, slots=''):
        return self.other('kyto', 'E', validate_kyto_stages, KYTO_FIXTURE_OVERVIEW, count, items, slots)

    def test_without_the_section_three_slots_and_two_more(self):
        # koine lists its items without lines: at most 3 + 2 without "## 活动位数".
        self.koine_items(5)
        self.assertEqual(self.errors(), [])
        self.koine_items(6)
        self.assertEqual(self.errors(), [f"{ROWS_STATE}:{self.line(ROWS_STATE, '## 下一步')}: 下一步 has 6 items, limit 5 "
                                         "(TS-17)"])

    def test_the_section_gives_the_number_of_slots(self):
        # koine 0.3 writes 4 (ADR-0079 decision 14): six items; the owner may set any positive number.
        for count, listed in ((4, 6), (1, 3), (6, 8)):
            with self.subTest(count=count):
                self.koine_items(listed, slots=slots_section(count))
                self.assertEqual(self.errors(), [])
                self.koine_items(listed + 1, slots=slots_section(count, 'OD-D999'))
                self.assertEqual(self.errors(), [
                    f"{ROWS_STATE}:{self.line(ROWS_STATE, '## 下一步')}: 下一步 has {listed + 1} items, limit {listed} "
                    "(TS-17)"])

    def test_a_section_without_one_row_of_a_positive_integer(self):
        written = slots_section(4)
        for wrong in (written.replace('| 4 |', '| 0 |'), written.replace('| 4 |', '| 四 |'),
                      written.replace('| 4 |', '| 4（OD-D999） |'),
                      written.replace('2026-12-04 |\n', '2026-12-04 |\n| 5 | — | 2026-12-05 |\n'),
                      written.replace('| 活动位数 | 决定 | 日期 |', '| 活动位数 | 日期 |'), '## 活动位数\n\n4\n\n'):
            with self.subTest(wrong=wrong):
                self.koine_items(6, slots=wrong)
                heading = self.line(ROWS_STATE, '## 活动位数')
                self.assertEqual(self.errors(), [
                    f"{ROWS_STATE}:{heading}: 活动位数 is not one row of a 活动位数|决定|日期 table whose first cell is a "
                    "positive integer; 3 is taken (docs/governance/metadata.md#t54-状态页活动位数)",
                    f"{ROWS_STATE}:{self.line(ROWS_STATE, '## 下一步')}: 下一步 has 6 items, limit 5 (TS-17)"])

    def test_no_tag_names_a_line(self):
        for tags in ('A 线，活动，已开工', '数据线，活动，未开工', '灵活线，活动，未开工', 'G/C 线，纯等待负责人决定'):
            with self.subTest(tags=tags):
                self.koine_items(2, tags=tags)
                line = tags.split('，')[0]
                self.assertEqual(self.errors(), [
                    f"{ROWS_STATE}:{self.line(ROWS_STATE, f'{place}. ')}: 下一步 item {place} has the tag {line!r}; the tags "
                    f"are 活动、已开工、未开工、可执行、不在活动位、纯等待负责人决定、决定后收尾 {ROWS_RULE}" for place in (1, 2)])

    def test_items_outside_the_active_slots(self):
        # Other projects may list the two runnable items next after the slots (ADR-0079 decision 3, kosmo's reply).
        items = [(0, '活动，已开工'), (1, '活动，未开工'), (2, '活动，未开工'), (3, '可执行，不在活动位'), (4, '可执行，不在活动位')]
        self.assertEqual(self.kosmo(6, items), [])
        errors = self.kosmo(6, items + [(5, '可执行，不在活动位')])
        self.assertEqual(errors, [f"{KOSMO_02}:{self.line(KOSMO_02, '## 下一步')}: 下一步 has 6 items, limit 5 (TS-17)"])

    def test_the_waiting_tags_are_koine_s(self):
        # In kosmo a task waiting on the owner holds its slot, tagged 活动，已开工; its status row says what it waits for.
        for tag in ('纯等待负责人决定', '决定后收尾'):
            with self.subTest(tag=tag):
                errors = self.kosmo(3, [(0, tag), (1, '活动，未开工'), (2, '活动，未开工')])
                self.assertEqual(errors, [
                    f"{KOSMO_02}:{self.line(KOSMO_02, '1. ')}: 下一步 item 1 has the tag {tag!r}, which marks the decision task "
                    f"koine passes over; a kosmo task waiting on the owner holds its slot, tagged 活动，已开工, and its "
                    f"status row says what it waits for {ROWS_RULE}"])
                self.reset_docs()
                self.koine_items(2, tags=tag)
                self.assertEqual(self.errors(), [])
                self.reset_docs()

    def test_kyto_names_its_line_until_its_migration(self):
        # The transition: kyto 0.1 wrote "硬件线" when the fix merged; koine/0.3/C00/T02 rewrites it (LINE_TAGS_UNTIL).
        items = [(0, '硬件线，活动，已开工'), (1, '活动，未开工'), (2, '活动，未开工')]
        self.assertEqual(self.kyto(3, items), [])
        self.reset_docs()
        self.assertEqual(self.kosmo(3, items)[0].split(';')[0],
                         f"{KOSMO_02}:{self.line(KOSMO_02, '1. ')}: 下一步 item 1 has the tag '硬件线'")
        self.reset_docs()
        with mock.patch.object(check_krepi_stages, 'LINE_TAGS_UNTIL', {}):
            self.assertEqual(self.kyto(3, items)[0].split(';')[0],
                             f"{KYTO_02}:{self.line(KYTO_02, '1. ')}: 下一步 item 1 has the tag '硬件线'")

    def test_a_kyto_page_with_the_section(self):
        items = [(number, '活动，未开工') for number in range(4)] + [(4, '可执行，不在活动位'), (5, '可执行，不在活动位')]
        self.assertEqual(self.kyto(6, items, slots_section(4, 'OD-M99')), [])
        self.reset_docs()
        errors = self.kyto(6, items)
        self.assertEqual(errors, [f"{KYTO_02}:{self.line(KYTO_02, '## 下一步')}: 下一步 has 6 items, limit 5 (TS-17)"])

    def reset_docs(self):
        self.tearDown()
        self.setUp()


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
    """ADR-0066 decisions 2–5 (DD-176 of koine/0.2/A01/T02): a stage split by milestone reads as its index pages and its
    milestone pages, with the counts of the same stage unsplit (FixtureStages)."""

    FILES = ((PLAN, SPLIT_FIXTURE_PLAN), (SPLIT_PLAN_F00, SPLIT_FIXTURE_PLAN_F00), (SPLIT_PLAN_V00, SPLIT_FIXTURE_PLAN_V00),
             (STATE, SPLIT_FIXTURE_STATE), (SPLIT_STATE_F00, SPLIT_FIXTURE_STATE_F00),
             (SPLIT_STATE_V00, SPLIT_FIXTURE_STATE_V00), (OVERVIEW, FIXTURE_OVERVIEW), (MIGRATION, FIXTURE_MIGRATION),
             (README, SPLIT_README))
    validate = staticmethod(validate_krepi_stages)

    def setUp(self):
        super().setUp()
        # The fixture's status page is current and rewritten: its status rows and "下一步" are checked.
        patcher = mock.patch.object(check_krepi_stages, 'UNREWRITTEN_STATUS_PAGES', set())
        patcher.start()
        self.addCleanup(patcher.stop)

    def remove(self, name):
        del self.docs[(self.root / name).resolve()]

    def test_split_stage_reads_as_the_unsplit_one(self):
        errors, counts = self.result()
        self.assertEqual(errors, [])
        self.assertEqual(counts, {'krepi_stages': 1, 'krepi_stage_milestones': 2, 'krepi_stage_tasks': 4,
                                  'krepi_stage_depth': 3, 'krepi_stage_handoffs': 0, 'krepi_stage_blocked': 0,
                                  'krepi_stage_cancelled': 1, 'krepi_stage_checkpoints': 0})

    def test_stage_documents_follow_the_milestone_rows(self):
        plan, state = check_krepi_stages.stage_documents(self.root, self.docs, self.root / PLAN)
        self.assertEqual([(m, p.relative_to(self.root).as_posix()) for m, p in plan],
                         [(None, PLAN), ('F00', SPLIT_PLAN_F00), ('V00', SPLIT_PLAN_V00)])
        self.assertEqual([(m, p.relative_to(self.root).as_posix()) for m, p in state],
                         [(None, STATE), ('F00', SPLIT_STATE_F00), ('V00', SPLIT_STATE_V00)])
        # The milestone rows of the index plan give the order, not the file names.
        rows = '| krepi/0.1/F00 | 基座 | 本节任务全部 COMPLETE |\n| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n'
        self.replace(PLAN, rows, ''.join(reversed(rows.splitlines(keepends=True))))
        plan, _ = check_krepi_stages.stage_documents(self.root, self.docs, self.root / PLAN)
        self.assertEqual([m for m, _ in plan], [None, 'V00', 'F00'])

    def test_a_task_on_a_milestone_page_is_defined(self):
        self.remove(SPLIT_PLAN_V00)
        self.assertError('queue entry krepi/0.1/V00/T00 is not a stage 0.1 task')

    def test_a_milestone_page_holds_the_task_rows_of_its_milestone(self):
        row = '| krepi/0.1/F00/T02 | CI | `krepi/0.1/F00/T01` | D1：required 检查 | — | M |\n'
        self.replace(SPLIT_PLAN_F00, row, '')
        self.replace(SPLIT_PLAN_V00, '| krepi/0.1/V00/T00 |', row + '| krepi/0.1/V00/T00 |')
        self.assertError(f'{SPLIT_PLAN_V00}:7: krepi/0.1/F00/T02 is not a task of krepi/0.1/V00; a milestone page holds '
                         'the task rows of its milestone (ADR-0066)')
        # A milestone row belongs to the index page.
        self.replace(SPLIT_STATE_V00, '| krepi/0.1/V00/T00 |', '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n'
                     '| krepi/0.1/V00/T00 |')
        self.assertError(f'{SPLIT_STATE_V00}:7: krepi/0.1/V00 is not a task of krepi/0.1/V00')

    def test_milestone_pages_come_in_pairs(self):
        self.remove(SPLIT_STATE_V00)
        self.assertError(f'{SPLIT_PLAN_V00}: the milestone page of krepi/0.1/V00 has no state page beside the status '
                         'page (ADR-0066)')
        self.write(SPLIT_STATE_V00, SPLIT_FIXTURE_STATE_V00)
        self.remove(SPLIT_PLAN_F00)
        self.assertError(f'{SPLIT_STATE_F00}: the milestone page of krepi/0.1/F00 has no plan page beside the stage '
                         'plan (ADR-0066)')

    def test_a_milestone_page_names_a_defined_milestone(self):
        self.write('plans/krepi-0.1-f01.md', '# krepi/0.1/F01 补充\n')
        self.write('progress/projects/krepi-0.1-f01.md', '# krepi/0.1/F01 补充\n')
        self.assertError('plans/krepi-0.1-f01.md: milestone page of krepi/0.1/F01, which no milestone row of the stage '
                         'plan defines (ADR-0066)')
        self.assertError('progress/projects/krepi-0.1-f01.md: milestone page of krepi/0.1/F01')
        # The pages of another stage are not this stage's.
        self.remove('plans/krepi-0.1-f01.md')
        self.remove('progress/projects/krepi-0.1-f01.md')
        self.write('plans/krepi-0.2-f00.md', '# 另一阶段的里程碑页\n')
        self.assertEqual(self.errors(), [])

    def test_sections_are_read_on_the_index_page(self):
        start, end = SPLIT_FIXTURE_PLAN.index('## 推进队列'), SPLIT_FIXTURE_PLAN.index('## 取消的任务')
        queue = SPLIT_FIXTURE_PLAN[start:end]
        self.replace(PLAN, queue, '')
        self.docs[(self.root / SPLIT_PLAN_F00).resolve()] += '\n' + queue
        self.assertError(f'{PLAN}: missing krepi stage progress queue')

    def test_status_rows_on_milestone_pages_are_checked(self):
        self.replace(SPLIT_STATE_F00, '| 开工 |', '| 队列第 1 位 |')
        self.assertEqual(self.errors(), [f"{SPLIT_STATE_F00}:7: the note of krepi/0.1/F00/T00 names the queue position "
                                         f"'第 1 位'; the progress queue alone orders the tasks (TS-17, "
                                         f"docs/governance/metadata.md#计划与状态页的表)"])
        # The milestone row on the index page is derived from the task rows on the milestone page.
        self.replace(SPLIT_STATE_F00, '| IN PROGRESS | NOT RUN | 队列第 1 位 |', '| COMPLETE | PASS | D1 勾选 |')
        self.assertError(f'{STATE}:5: the note of krepi/0.1/F00 is')

    def test_the_overview_reads_the_milestone_pages(self):
        # Only a task row on a milestone page has started work; the milestone rows of the index page say PLANNED.
        self.replace(STATE, '| krepi/0.1/F00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00 | PLANNED | NOT RUN |')
        self.replace(README, '| casξ · krepi | IN PROGRESS |', '| casξ · krepi | PLANNED |')
        errors, _ = validate_overview(self.root, self.docs)
        self.assertEqual(errors, [f'{README}:5: casξ · krepi is written PLANNED, but progress/projects/krepi-0.1.md '
                                  'gives IN PROGRESS (it has started work)'])


class RepositoryStages(unittest.TestCase):
    """The committed krepi, kalyx, kosmo, kyto and koine stage plans and status pages satisfy the same rules."""

    def check(self, plan, validate, key):
        if not (ROOT / plan).exists():
            self.skipTest(f'{plan} does not exist')
        # The overview names the current stage status pages, whose status rows and "下一步" are checked too.
        files = sorted(ROOT.glob('plans/*.md')) + sorted(ROOT.glob('progress/projects/*.md')) + [ROOT / README]
        docs = {path.resolve(): path.read_text() for path in files}
        errors, counts = validate(ROOT, docs)
        self.assertEqual(errors, [])
        self.assertGreater(counts[key], 0)

    def test_current_stage_files_are_valid(self):
        self.check(PLAN, validate_krepi_stages, 'krepi_stage_tasks')

    def test_ledger_reads_the_same_in_check_docs(self):
        # check-docs passes the ledger as prose (front matter and fences blanked); it has neither, so the digest is
        # that of the file.
        text = (ROOT / MIGRATION).read_text()
        prose = _check_docs.prose(text, Path(MIGRATION), [])
        self.assertEqual(check_krepi_stages.ledger_digest(prose, Path(MIGRATION)),
                         check_krepi_stages.ledger_digest(text, Path(MIGRATION)))

    def test_current_kalyx_stage_files_are_valid(self):
        self.check(KALYX_PLAN, validate_kalyx_stages, 'kalyx_stage_tasks')

    def test_current_kosmo_stage_files_are_valid(self):
        self.check(KOSMO_PLAN, validate_kosmo_stages, 'kosmo_stage_tasks')

    def test_current_kyto_stage_files_are_valid(self):
        self.check(KYTO_PLAN, validate_kyto_stages, 'kyto_stage_tasks')

    def test_current_koine_stage_files_are_valid(self):
        self.check(KOINE_PLAN, validate_koine_stages, 'koine_stage_tasks')


if __name__ == '__main__':
    unittest.main()

"""Regression checks for stage-scoped krepi milestones (krepi/<stage>/<stream><nn>)."""
from pathlib import Path
import tempfile
import unittest

from check_krepi_stages import DEPTH_LIMIT, HANDOFF_LIMIT, validate_krepi_stages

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
FIXTURE_MIGRATION = '''# 旧编号对照

## 0.1 计划变更

### 作废编号

| 取消的 ID | 取消日期 | 原范围 | 继任 |
| --- | --- | --- | --- |
| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |

### 新增编号

无。
'''


class FixtureStages(unittest.TestCase):
    """Each rule against a small stage plan, independent of the live planning files."""

    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.root = Path(self.directory.name).resolve()
        self.docs = {}
        for name, body in ((PLAN, FIXTURE_PLAN), (STATE, FIXTURE_STATE), (OVERVIEW, FIXTURE_OVERVIEW),
                           (MIGRATION, FIXTURE_MIGRATION)):
            self.write(name, body)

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

    def result(self):
        return validate_krepi_stages(self.root, self.docs)

    def errors(self):
        return self.result()[0]

    def assertError(self, text):
        errors = self.errors()
        self.assertTrue(any(text in error for error in errors), errors)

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
        self.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/M00/T02 | CI')
        self.assertError('invalid krepi stage ID krepi/0.1/M00/T02')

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


class RepositoryStages(unittest.TestCase):
    """The committed krepi stage plans and status pages satisfy the same rules."""

    def test_current_stage_files_are_valid(self):
        if not (ROOT / PLAN).exists():
            self.skipTest(f'{PLAN} does not exist')
        files = sorted(ROOT.glob('plans/*.md')) + sorted(ROOT.glob('progress/projects/*.md'))
        docs = {path.resolve(): path.read_text() for path in files}
        errors, counts = validate_krepi_stages(ROOT, docs)
        self.assertEqual(errors, [])
        self.assertGreater(counts['krepi_stage_tasks'], 0)


if __name__ == '__main__':
    unittest.main()

"""Regression checks for stage-scoped krepi milestones (krepi/<stage>/<stream><nn>)."""
from pathlib import Path
import tempfile
import unittest

from check_krepi_stages import validate_krepi_stages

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
'''

FIXTURE_STATE = '''# krepi 0.1 状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |
| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |
| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 队列第 1 位 |
'''

FIXTURE_OVERVIEW = '# krepi\n\n首个任务为 `krepi/0.1/F00/T00`，基座为 krepi/0.1/F00/T00–T02。\n'


class FixtureStages(unittest.TestCase):
    """Each rule against a small stage plan, independent of the live planning files."""

    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.root = Path(self.directory.name).resolve()
        self.docs = {}
        for name, body in ((PLAN, FIXTURE_PLAN), (STATE, FIXTURE_STATE), (OVERVIEW, FIXTURE_OVERVIEW)):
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
                                  'krepi_stage_tasks': 4, 'krepi_stage_depth': 3})

    def test_completed_tasks_leave_the_dependency_chain(self):
        self.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |')
        self.assertEqual(self.result()[1]['krepi_stage_depth'], 2)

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

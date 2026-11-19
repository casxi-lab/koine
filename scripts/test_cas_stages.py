"""Regression checks for the archived stage-scoped CAS milestones (cas/<stage>/<stream><nn>)."""
from pathlib import Path
import re
import tempfile
import unittest

from check_cas_stages import validate_cas_stages

ROOT = Path(__file__).resolve().parents[1]
FILES = ('archive/plans/archive/cas-0.5.md', 'archive/progress/archive/cas-0.5.md', 'archive/plans/archive/cas.md', 'archive/plans/cas-id-migration.md')


def set_state(text, ident, work, result=None):
    """Replace the work state (and the result) of the status row of `ident`, whatever they are."""
    found = re.search(rf'(?m)^\| {re.escape(ident)} \| [^|]+ \| ([^|]+) \|', text)
    if not found:
        raise AssertionError(f'no status row for {ident}')
    row = f'| {ident} | {work} | {result or found[1].strip()} |'
    return text[:found.start()] + row + text[found.end():]


@unittest.skipUnless((ROOT / FILES[0]).exists(), f'{FILES[0]} does not exist')
class CasStages(unittest.TestCase):
    """The archived 0.5 stage plan and status page, and edits that break them."""

    def setUp(self):
        self.docs = {(ROOT / name).resolve(): (ROOT / name).read_text() for name in FILES}

    def replace(self, name, old, new):
        path = (ROOT / name).resolve()
        self.assertIn(old, self.docs[path])
        self.docs[path] = self.docs[path].replace(old, new, 1)

    def set_state(self, ident, work, result=None):
        path = (ROOT / FILES[1]).resolve()
        self.docs[path] = set_state(self.docs[path], ident, work, result)

    def errors(self):
        return validate_cas_stages(ROOT, self.docs)[0]

    def test_current_stage_plan_is_valid(self):
        self.assertEqual(self.errors(), [])

    def test_identifier_must_match_its_stage(self):
        self.replace(FILES[0], '| cas/0.5/F00 | 公开接口', '| cas/0.6/F00 | 公开接口')
        self.assertTrue(any('does not belong to stage 0.5' in error for error in self.errors()))

    def test_duplicate_definition(self):
        path = ROOT / FILES[0]
        row = next(line for line in self.docs[path].splitlines() if line.startswith('| cas/0.5/F00 |'))
        self.docs[path] += '\n' + row + '\n'
        self.assertTrue(any('duplicate CAS stage definition' in error for error in self.errors()))

    def test_unknown_dependency(self):
        self.replace(FILES[0], '| `cas/0.5/V00/T00` |', '| `cas/0.5/V99/T00` |')
        self.assertTrue(any('undefined CAS stage dependency cas/0.5/V99/T00' in error for error in self.errors()))

    def test_verification_must_not_wait_for_performance(self):
        self.replace(FILES[0], '| `cas/0.5/V00/T00` |', '| `cas/0.5/P00` |')
        self.assertTrue(any('verification work depends on a performance task' in error for error in self.errors()))

    def test_self_cycle(self):
        self.replace(FILES[0], '| `cas/0.5/F00/T00`、`cas/0.5/V01/T00` |', '| `cas/0.5/F00/T01` |')
        self.assertTrue(any('CAS stage dependency cycle' in error for error in self.errors()))

    def test_missing_milestone_state(self):
        path = ROOT / FILES[1]
        self.docs[path] = '\n'.join(line for line in self.docs[path].splitlines() if not line.startswith('| cas/0.5/F00 |'))
        self.assertTrue(any('cas/0.5/F00: CAS stage milestone missing from current status' in error for error in self.errors()))

    def test_invalid_status(self):
        self.set_state('cas/0.5/F00', 'STARTED')
        self.assertTrue(any('invalid CAS stage status row' in error for error in self.errors()))

    def test_completion_requires_all_tasks(self):
        self.set_state('cas/0.5/F00/T00', 'IN PROGRESS')
        self.assertTrue(any('cas/0.5/F00: COMPLETE but CAS stage dependency cas/0.5/F00/T00 is not COMPLETE' in error
                            for error in self.errors()))

    def test_archived_stage_keeps_no_open_work(self):
        self.set_state('cas/0.5/F01/T06', 'PLANNED')
        self.assertTrue(any('cas/0.5/F01/T06: archived CAS stage keeps PLANNED work' in error
                            for error in self.errors()))

    def test_invalid_range(self):
        self.docs[ROOT / FILES[2]] += '\ncas/0.5/F05–F01\n'
        self.assertTrue(any('invalid CAS stage ID range' in error for error in self.errors()))

    def test_undefined_reference(self):
        self.docs[ROOT / FILES[2]] += '\ncas/0.5/F99\n'
        self.assertTrue(any('undefined CAS stage reference cas/0.5/F99' in error for error in self.errors()))

    def test_later_stage_dependency_is_rejected(self):
        self.docs[ROOT / FILES[0]] = self.docs[ROOT / FILES[0]].replace('| `cas/0.5/V00/T00` |', '| `cas/0.6/F00` |', 1)
        self.assertTrue(any('undefined CAS stage dependency cas/0.6/F00' in error for error in self.errors()))


PLAN = 'archive/plans/archive/cas-0.5.md'
STATE = 'archive/progress/archive/cas-0.5.md'

FIXTURE_PLAN = '''# CAS 0.5（归档）

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| cas/0.5/F00 | 接口 | 本节任务全部 COMPLETE |
| cas/0.5/V00 | 证明 | 本节任务全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 |
| --- | --- | --- | --- |
| cas/0.5/F00/T00 | 清理 | — | 接口清理 |
| cas/0.5/F00/T01 | 迁移 | `cas/0.5/F00/T00` | 调用者迁移 |
| cas/0.5/V00/T00 | 规格 | `cas/0.5/F00/T00` | 独立规格 |
| cas/0.5/V00/T01 | 复用 | `cas/0.5/V00/T00` | 结论复用 |
'''

FIXTURE_STATE = '''# CAS 0.5 状态（归档）

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/F00 | COMPLETE | PASS | 接口 |
| cas/0.5/V00 | COMPLETE | QUALIFIED | T01 取消后按 T00 结案 |
| cas/0.5/F00/T00 | COMPLETE | PASS | — |
| cas/0.5/F00/T01 | COMPLETE | PASS | — |
| cas/0.5/V00/T00 | COMPLETE | QUALIFIED | — |
| cas/0.5/V00/T01 | CANCELLED | QUALIFIED | 被 kalyx 重建取代 |
'''


class FrozenStages(unittest.TestCase):
    """CANCELLED rows and the close-out rules against a small archived stage."""

    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.root = Path(self.directory.name).resolve()
        self.docs = {}
        self.write(PLAN, FIXTURE_PLAN)
        self.write(STATE, FIXTURE_STATE)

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

    def set_state(self, ident, work, result=None):
        path = (self.root / STATE).resolve()
        self.docs[path] = set_state(self.docs[path], ident, work, result)

    def result(self):
        return validate_cas_stages(self.root, self.docs)

    def assertError(self, text):
        errors = self.result()[0]
        self.assertTrue(any(text in error for error in errors), errors)

    def test_fixture_is_valid(self):
        # cas/0.5/V00 is COMPLETE although cas/0.5/V00/T01 is CANCELLED: a cancelled task leaves its milestone.
        self.assertEqual(self.result(), ([], {'cas_stage_milestones': 2, 'cas_stage_tasks': 4}))

    def test_cancelled_milestone_with_any_result(self):
        self.set_state('cas/0.5/V00', 'CANCELLED', 'NOT RUN')
        self.set_state('cas/0.5/V00/T01', 'CANCELLED', 'NOT RUN')
        self.assertEqual(self.result()[0], [])

    def test_cancelled_dependency_does_not_complete_a_task(self):
        self.replace(PLAN, '| 迁移 | `cas/0.5/F00/T00` |', '| 迁移 | `cas/0.5/V00/T01` |')
        self.assertError('cas/0.5/F00/T01: COMPLETE but CAS stage dependency cas/0.5/V00/T01 is not COMPLETE')

    def test_open_task_prevents_milestone_completion(self):
        self.set_state('cas/0.5/V00/T01', 'IN PROGRESS')
        self.assertError('cas/0.5/V00: COMPLETE but CAS stage dependency cas/0.5/V00/T01 is not COMPLETE')

    def test_archived_stage_keeps_no_open_work(self):
        for state in ('PLANNED', 'IN PROGRESS', 'BLOCKED'):
            self.set_state('cas/0.5/V00', state)
            self.assertError(f'cas/0.5/V00: archived CAS stage keeps {state} work')

    def test_every_task_has_a_status_row(self):
        self.replace(STATE, '| cas/0.5/V00/T01 | CANCELLED | QUALIFIED | 被 kalyx 重建取代 |\n', '')
        self.assertError('cas/0.5/V00/T01: archived CAS stage task has no status row')

    def test_cancelled_is_a_work_state_only(self):
        self.set_state('cas/0.5/V00/T01', 'CANCELLED', 'CANCELLED')
        self.assertError('invalid CAS stage status row')

    def test_stage_plans_are_read_from_the_archive(self):
        self.write('plans/cas-0.6.md', '# CAS 0.6\n\n| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n'
                   '| cas/0.6/F00 | 后续 | — |\n')
        self.assertError('plans/cas-0.6.md: undefined CAS stage reference cas/0.6/F00')

    def test_missing_archived_stage(self):
        (self.root / PLAN).unlink()
        del self.docs[(self.root / PLAN).resolve()]
        self.assertError('missing archived CAS stage plans: archive/plans/archive/cas-<stage>.md')

    def test_missing_archived_state(self):
        del self.docs[(self.root / STATE).resolve()]
        self.assertError('missing CAS stage state: archive/progress/archive/cas-0.5.md')


if __name__ == '__main__':
    unittest.main()

"""Regression checks for stage-scoped CAS milestones (cas/<stage>/<stream><nn>)."""
from pathlib import Path
import unittest

from check_cas_stages import validate_cas_stages

ROOT = Path(__file__).resolve().parents[1]
FILES = ('plans/cas-0.5.md', 'progress/projects/cas-0.5.md', 'plans/cas.md', 'plans/cas-id-migration.md')


class CasStages(unittest.TestCase):
    def setUp(self):
        self.docs = {(ROOT / name).resolve(): (ROOT / name).read_text() for name in FILES}

    def replace(self, name, old, new):
        path = (ROOT / name).resolve()
        self.assertIn(old, self.docs[path])
        self.docs[path] = self.docs[path].replace(old, new, 1)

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
        self.replace(FILES[1], '| cas/0.5/F00 | PLANNED | NOT RUN |', '| cas/0.5/F00 | STARTED | NOT RUN |')
        self.assertTrue(any('invalid CAS stage status row' in error for error in self.errors()))

    def test_completion_requires_all_tasks(self):
        self.replace(FILES[1], '| cas/0.5/F00 | PLANNED | NOT RUN |', '| cas/0.5/F00 | COMPLETE | PASS |')
        self.assertTrue(any('COMPLETE but CAS stage dependency cas/0.5/F00/T00' in error for error in self.errors()))

    def test_invalid_range(self):
        self.docs[ROOT / FILES[2]] += '\ncas/0.5/F05–F01\n'
        self.assertTrue(any('invalid CAS stage ID range' in error for error in self.errors()))

    def test_undefined_reference(self):
        self.docs[ROOT / FILES[2]] += '\ncas/0.5/F99\n'
        self.assertTrue(any('undefined CAS stage reference cas/0.5/F99' in error for error in self.errors()))

    def test_later_stage_dependency_is_rejected(self):
        self.docs[ROOT / FILES[0]] = self.docs[ROOT / FILES[0]].replace('| `cas/0.5/V00/T00` |', '| `cas/0.6/F00` |', 1)
        self.assertTrue(any('undefined CAS stage dependency cas/0.6/F00' in error for error in self.errors()))


if __name__ == '__main__':
    unittest.main()

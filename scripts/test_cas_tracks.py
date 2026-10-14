"""Regression checks for CAS migration, separate ownership, verification streams and scoped results."""
from pathlib import Path
import unittest

from check_cas_tracks import validate_cas_tracks

ROOT = Path(__file__).resolve().parents[1]
FILES = ('plans/cas-features.md', 'plans/cas-performance.md',
         'progress/projects/cas-features.md', 'progress/projects/cas-performance.md',
         'plans/cas-id-migration.md', 'plans/cas-versions.md',
         'plans/cas-verification.md', 'progress/projects/cas-verification.md')


class CasTracks(unittest.TestCase):
    def setUp(self):
        self.docs = {(ROOT / name).resolve(): (ROOT / name).read_text() for name in FILES}

    def replace(self, name, old, new):
        path = (ROOT / name).resolve()
        self.assertIn(old, self.docs[path])
        self.docs[path] = self.docs[path].replace(old, new, 1)

    def errors(self):
        return validate_cas_tracks(ROOT, self.docs)[0]

    def test_current_migration_and_rejected_experiments_are_valid(self):
        self.assertEqual(self.errors(), [])
        self.assertIn('| cas/P03/T02 | COMPLETE | FAILED |', self.docs[ROOT / FILES[3]])

    def test_duplicate_definition(self):
        path = ROOT / FILES[0]
        row = next(line for line in self.docs[path].splitlines() if line.startswith('| cas/F00 |'))
        self.docs[path] += '\n' + row + '\n'
        self.assertTrue(any('duplicate CAS definition' in error for error in self.errors()))

    def test_cross_track_state_is_rejected(self):
        self.replace(FILES[2], '| cas/F00 |', '| cas/P00 |')
        self.assertTrue(any('wrong CAS stream' in error for error in self.errors()))

    def test_unknown_dependency(self):
        self.replace(FILES[0], '| `cas/F00/T00` |', '| `cas/F99/T00` |')
        self.assertTrue(any('undefined CAS dependency' in error for error in self.errors()))

    def test_self_cycle(self):
        self.replace(FILES[0], '| `cas/F00/T00` |', '| `cas/F00/T01` |')
        self.assertTrue(any('CAS dependency cycle' in error for error in self.errors()))

    def test_feature_must_not_wait_for_optimization(self):
        self.replace(FILES[0], '| `cas/F00/T00` |', '| `cas/P00` |')
        self.assertTrue(any('depends on a performance task' in error for error in self.errors()))

    def test_incomplete_child_prevents_closure(self):
        self.replace(FILES[2], '| cas/F00/T01 | COMPLETE | PASS |', '| cas/F00/T01 | IN PROGRESS | NOT RUN |')
        self.assertTrue(any('COMPLETE but CAS dependency cas/F00/T01' in error for error in self.errors()))

    def test_failed_feature_cannot_be_accepted(self):
        self.replace(FILES[2], '| cas/F00/T01 | COMPLETE | PASS |', '| cas/F00/T01 | COMPLETE | FAILED |')
        self.assertTrue(any('COMPLETE without a scoped passing result' in error for error in self.errors()))

    def test_missing_milestone_state(self):
        path = ROOT / FILES[2]
        self.docs[path] = '\n'.join(line for line in self.docs[path].splitlines() if not line.startswith('| cas/F00 |'))
        self.assertTrue(any('milestone missing from current status' in error for error in self.errors()))

    def test_missing_legacy_mapping(self):
        path = ROOT / FILES[4]
        self.docs[path] = '\n'.join(line for line in self.docs[path].splitlines() if not line.startswith('| cas/M30 |'))
        self.assertTrue(any('all M00-M30 aliases' in error for error in self.errors()))

    def test_unknown_legacy_task(self):
        self.docs[ROOT / FILES[4]] += '\nUnknown cas/M00/T99\n'
        self.assertTrue(any('undefined CAS reference cas/M00/T99' in error for error in self.errors()))

    def test_invalid_range(self):
        self.docs[ROOT / FILES[0]] += '\ncas/F03–F01\n'
        self.assertTrue(any('invalid CAS ID range' in error for error in self.errors()))

    def test_version_cannot_drop_a_feature(self):
        self.replace(FILES[5], 'cas/F17、cas/F18、cas/F19', 'cas/F17、cas/F19')
        self.assertTrue(any('assign every feature milestone exactly once' in error for error in self.errors()))

    def test_versions_use_integer_order(self):
        self.replace(FILES[5], '| 0.1.x |', '| 0.9.x |')
        self.replace(FILES[5], '| 0.2.x |', '| 0.10.x |')
        self.replace(FILES[5], '| 0.3.x |', '| 0.11.x |')
        self.replace(FILES[5], '| 0.4.x |', '| 0.12.x |')
        self.replace(FILES[5], '| 0.5.x |', '| 0.13.x |')
        self.assertEqual(self.errors(), [])
        self.replace(FILES[5], '| 0.10.x |', '| 0.8.x |')
        self.assertTrue(any('numerically increasing' in error for error in self.errors()))

    def test_invalid_identifier(self):
        self.replace(FILES[0], '| cas/F00/T00 |', '| cas/F00/T0 |')
        self.assertTrue(any('invalid CAS ID' in error for error in self.errors()))

    def test_verification_state_must_stay_in_its_stream(self):
        self.replace(FILES[7], '| cas/V00 |', '| cas/F00 |')
        self.assertTrue(any('wrong CAS stream' in error for error in self.errors()))

    def test_verification_milestone_needs_state(self):
        path = ROOT / FILES[7]
        self.docs[path] = '\n'.join(line for line in self.docs[path].splitlines() if not line.startswith('| cas/V00 |'))
        self.assertTrue(any('cas/V00: CAS milestone missing from current status' in error for error in self.errors()))

    def test_verification_must_not_wait_for_optimization(self):
        self.replace(FILES[6], '| `cas/V00/T00` |', '| `cas/P00` |')
        self.assertTrue(any('verification depends on a performance task' in error for error in self.errors()))

    def test_verification_dependency_must_exist(self):
        self.replace(FILES[6], '| `cas/V00/T00` |', '| `cas/V99/T00` |')
        self.assertTrue(any('undefined CAS dependency cas/V99/T00' in error for error in self.errors()))

    def test_feature_may_wait_for_a_verification_specification(self):
        self.assertIn('`cas/V01/T00`', self.docs[ROOT / FILES[0]])
        self.assertEqual(self.errors(), [])

    def test_invalid_status(self):
        self.replace(FILES[2], '| cas/F00 | COMPLETE | PASS |', '| cas/F00 | FINISHED | PASS |')
        self.assertTrue(any('invalid CAS status row' in error for error in self.errors()))


if __name__ == '__main__':
    unittest.main()

// The projects the extractor reads (extractor/lib/projects.ts, koine/0.3/A02/T02 D2): the project key table of the spec
// fixture (tests/lib/spec-setup.ts) read into the lists, the one list of the readings that table does not give
// (PROJECT_RULES; OD-D355, OD-D360, OD-D361), and ktema, a key of the table that is no project.

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { foundedProjects, isFounded, mayNameOthers, NO_PROJECTS, PROJECT_RULES, projectNames, ruleHas } from '../../extractor/lib/projects.ts';
import { parseTableSpec, tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { vocab } from '../../extractor/lib/vocab.ts';
import { SPEC_PAGE_TEXT } from './spec-setup.ts';

const ctx = parseCtx('0'.repeat(40));

describe('the projects of the key table', () => {
  const n = projectNames();

  it('are its keys but ktema, in its order; the founded ones are those with stream letters (OD-D356)', () => {
    expect(n.all).toEqual(['build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'kyma', 'koine', 'system', 'cas']);
    expect(n.founded).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'koine']);
    expect(foundedProjects()).toBe(n.founded);
    expect([isFounded('koine'), isFounded('kyma'), isFounded('krino'), isFounded('ktema')]).toEqual([true, false, false, false]);
    expect(n.notProjects).toEqual(['ktema']);
  });

  it('add the archived and frozen projects whose old paths and IDs history still has (lib/legacy.ts)', () => {
    expect(n.staged).toEqual([...n.founded, 'kyma']);
    expect(n.paged).toEqual([...n.founded, 'kyma', 'cas', 'system']);
    expect(n.withStages).toEqual([...n.founded, 'kyma', 'cas']);
    expect(n.streams).toEqual({ krepi: 'FPV', kalyx: 'FPV', kosmo: 'FPV', kyto: 'EMH', koine: 'GCAX', kyma: 'EMHF' });
  });

  it('are none without a spec', () => {
    expect(withTableSpec(undefined, () => projectNames())).toBe(NO_PROJECTS);
  });

  it('follow the table: a project founded later is read as founded, in the table\'s order', () => {
    const text = SPEC_PAGE_TEXT.replace('| `kyklo` | kyklo | — | — | — | — | — |', '| `kyklo` | kyklo | `ZD` | `Z` | `E`、`C` | `[A-Z]{1}[0-9]{2}` | 否 |');
    expect(text).not.toBe(SPEC_PAGE_TEXT);
    const spec = parseTableSpec(text, ctx).spec!;
    expect(foundedProjects(spec)).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'kyklo', 'koine']);
    expect(projectNames(spec).streams.kyklo).toBe('EC');
    expect(vocab(spec).ids.staged).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'kyklo', 'koine', 'kyma']);
    // The run's spec is the fixture's again outside.
    expect(foundedProjects()).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'koine']);
  });
});

describe('mayNameOthers: whose dependency cells may name another project\'s work', () => {
  it('is 是 in the last column of the project\'s row; 否, —, no row and no spec are the stricter reading (OD-D355, 0.4\'s DD-538)', () => {
    expect(['krepi', 'kalyx', 'kosmo', 'kyto', 'koine', 'kyklo', 'kzeta'].map(p => mayNameOthers(p))).toEqual([true, true, true, false, false, false, false]);
    expect(withTableSpec(undefined, () => mayNameOthers('krepi'))).toBe(false);
  });
});

describe('PROJECT_RULES: the readings the key table does not give, in one place', () => {
  it('gives koine\'s three readings of its TS-17 cell to koine only', () => {
    for (const rule of ['reservedFirst', 'passOver', 'noteWaits'] as const) {
      expect(PROJECT_RULES[rule]).toEqual(['koine']);
      expect(foundedProjects().filter(p => ruleHas(rule, p))).toEqual(['koine']);
    }
  });

  it('names ktema a key of the table that is no project: no entity is its, and a run says so once (OD-D361)', () => {
    expect(PROJECT_RULES.notProjects).toEqual(['ktema']);
    expect(tableSpec()!.projectKeys.some(k => k.key === 'ktema')).toBe(true);
    expect(vocab(tableSpec()).projects).not.toContain('ktema');
    expect(vocab(tableSpec()).untypedProjects).toEqual(['ktema']);
  });
});

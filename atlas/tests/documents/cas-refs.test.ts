// The references of the current pages to the frozen CAS IDs (extractor/sources/cas.ts: `cas-ref-undefined`,
// `cas-range-invalid`, `cas-range-undefined`; koine/0.3/A01/T03 batch 1), moved from the reference checks of
// scripts/check_cas_tracks.py and check_cas_stages.py with their messages, and the definitions read from the frozen files
// as those checks read them. The describe names are the Python test classes whose cases on references moved here
// (progress/data/koine-0.3/a01-t03-port-map.tsv maps them); their cases that edited a frozen file are the lock's
// (frozen-lock.test.ts).
//
// Inputs: the frozen files at this checkout (locked by progress/data/koine-0.3/a01-t03-frozen-lock.tsv) for the
// definitions; the references of the start commit's current pages (the frozen denominator
// progress/data/koine-0.3/a01-t03-cas-refs.tsv) and invented pages for the references.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { readTsv } from '../../extractor/lib/tsv.ts';
import { CAS_MIGRATION, CAS_PLANS, casCountLine, casDefinitions, casMentions, casReferencesJudged, checkCasReferences } from '../../extractor/sources/cas.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const ctx = parseCtx('0'.repeat(40));
const STAGE_PLAN = 'archive/plans/archive/cas-0.5.md';
/** The frozen files that define IDs, as at this checkout. */
const FROZEN: Record<string, string> = Object.fromEntries([...CAS_PLANS, CAS_MIGRATION, STAGE_PLAN].map(p => [p, readFileSync(join(ROOT, p), 'utf8')]));

/** The definitions of the frozen files and `extra` (path → text), and the diagnostics of every page. */
function check(pages: Record<string, string>, extra: Record<string, string> = {}) {
  const docs = new Map(Object.entries({ ...FROZEN, ...extra, ...pages }));
  return checkCasReferences(docs, casDefinitions(docs, [...docs.keys()]), ctx);
}
/** `code path:line message` of every diagnostic. */
const found = (pages: Record<string, string>, extra: Record<string, string> = {}) =>
  check(pages, extra).map(d => `${d.code} ${d.src?.path}:${d.src?.line} ${d.message}`);
const PAGE = 'docs/governance/cas-sample.md';

describe('definitions', () => {
  it("reads the frozen files' definitions in the counts check-docs printed", () => {
    const docs = new Map(Object.entries(FROZEN));
    expect(casCountLine(casDefinitions(docs, [...docs.keys()]), 26))
      .toBe('cas_milestones=49, cas_tasks=207, cas_aliases=31, cas_stage_milestones=23, cas_stage_tasks=141, cas_locked=26');
  });

  it('reads a definition as the checkers did: its cell count, its stage, the plans in the archive only', () => {
    const plan = (rows: string[]) => ['# CAS 0.6', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', ...rows, ''].join('\n');
    const extra = {
      'archive/plans/archive/cas-0.6.md': plan(['| `cas/0.6/F00` | 成果 | — |', '| cas/0.5/F99 | 别的阶段 | — |', '| cas/0.6/F01/T00 | 少一格 | — |', '| cas/0.6/F02 | 多 | 一 | 格 |']),
      // test_cas_stages.FrozenStages.test_stage_plans_are_read_from_the_archive: a stage plan outside archive/ defines nothing.
      'plans/cas-0.7.md': plan(['| cas/0.7/F00 | 后续 | — |']),
    };
    expect(found({ [PAGE]: 'cas/0.6/F00 cas/0.5/F99 cas/0.6/F01/T00 cas/0.6/F02 cas/0.7/F00\n' }, extra)).toEqual([
      `cas-ref-undefined ${PAGE}:1 undefined CAS stage reference cas/0.5/F99`,
      `cas-ref-undefined ${PAGE}:1 undefined CAS stage reference cas/0.6/F01/T00`,
      `cas-ref-undefined ${PAGE}:1 undefined CAS stage reference cas/0.6/F02`,
      `cas-ref-undefined ${PAGE}:1 undefined CAS stage reference cas/0.7/F00`,
      'cas-ref-undefined plans/cas-0.7.md:5 undefined CAS stage reference cas/0.7/F00',
    ]);
  });
});

describe('the start commit', () => {
  it('reads the 279 references of its 23 current pages, every one defined', () => {
    // The frozen denominator: the references and ranges the two checkers read on the current pages of the start commit.
    const rows = readTsv(readFileSync(join(ROOT, 'progress/data/koine-0.3/a01-t03-cas-refs.tsv'), 'utf8')).table.rows.map(r => r.fields);
    const pages: Record<string, string> = {};
    for (const [path, , , ref] of rows) pages[path] = `${pages[path] ?? `# ${path}\n`}${ref}\n`;
    expect(rows).toHaveLength(279);
    expect(Object.keys(pages)).toHaveLength(23);
    const read = Object.entries(pages).flatMap(([path, text]) => casMentions(text).map(m => [path, m.check, m.kind, m.text].join('\t')));
    expect(read.sort()).toEqual(rows.map(r => r.join('\t')).sort());
    expect(found(pages)).toEqual([]);
  });
});

describe('the six kinds', () => {
  it('reports each once on the sample, with the messages of check_cas_tracks and check_cas_stages', () => {
    const sample = [
      '# CAS references', '',
      '- An undefined reference: cas/F99.',
      '- An invalid range: cas/F03–F01.',
      '- A range with an undefined ID: cas/F50–F51.',
      '- An undefined stage reference: cas/0.5/F99.',
      '- An invalid stage range: cas/0.5/F05–F01.',
      '- A stage range with an undefined ID: cas/0.5/F11–F12.', '',
    ].join('\n');
    // The checkers' messages on the same page (the path in front is the source's here).
    expect(found({ [PAGE]: sample })).toEqual([
      `cas-ref-undefined ${PAGE}:3 undefined CAS reference cas/F99`,
      `cas-range-invalid ${PAGE}:4 invalid CAS ID range cas/F03–F01`,
      `cas-range-undefined ${PAGE}:5 range contains undefined CAS ID cas/F51`,
      `cas-ref-undefined ${PAGE}:6 undefined CAS stage reference cas/0.5/F99`,
      `cas-range-invalid ${PAGE}:7 invalid CAS stage ID range cas/0.5/F05–F01`,
      `cas-range-undefined ${PAGE}:8 range contains undefined CAS stage ID cas/0.5/F12`,
    ]);
    expect(check({ [PAGE]: sample }).every(d => d.level === 'error')).toBe(true);
  });
});

describe('CasTracks', () => {
  it('test_unknown_legacy_task: an alias task its target lacks', () => {
    expect(found({ [PAGE]: 'Unknown cas/M00/T99; known cas/M00 and cas/M05/T01 (cas/F03/T01).\n' })).toEqual([
      `cas-ref-undefined ${PAGE}:1 undefined CAS reference cas/M00/T99`,
    ]);
  });

  it('test_invalid_range: a range that runs backwards or changes kind', () => {
    expect(found({ [PAGE]: 'cas/F03–F01\ncas/F03/T00–F04\n' })).toEqual([
      `cas-range-invalid ${PAGE}:1 invalid CAS ID range cas/F03–F01`,
      `cas-range-invalid ${PAGE}:2 invalid CAS ID range cas/F03/T00–F04`,
    ]);
  });

  it('test_renumbered_ids_stay_known: renumbered IDs and the tasks under them', () => {
    expect(found({ [PAGE]: 'Historical cas/F45 and cas/V03, cas/F45/T02, cas/F41–F50.\n' })).toEqual([]);
  });
});

describe('CasStages', () => {
  it('test_invalid_range', () => {
    expect(found({ [PAGE]: 'cas/0.5/F05–F01\n' })).toEqual([`cas-range-invalid ${PAGE}:1 invalid CAS stage ID range cas/0.5/F05–F01`]);
  });

  it('test_undefined_reference', () => {
    expect(found({ [PAGE]: 'cas/0.5/F99\n' })).toEqual([`cas-ref-undefined ${PAGE}:1 undefined CAS stage reference cas/0.5/F99`]);
  });
});

describe('the pages and their text', () => {
  it('judges the current pages only: not archive/, history or decisions', () => {
    for (const path of ['archive/docs/x.md', 'progress/history/koine/x.md', 'docs/decisions/0001-x.md', 'archive/plans/archive/cas.md']) {
      expect(casReferencesJudged(path), path).toBe(false);
      expect(found({ [path]: 'cas/F99\n' }), path).toEqual([]);
    }
    for (const path of ['docs/research/cas-target/a.md', 'plans/kalyx-target-scope.md', 'README.md', 'docs/archived.md']) expect(casReferencesJudged(path), path).toBe(true);
  });

  it('reports a reference once per page at its first line, a range at each place', () => {
    expect(found({ [PAGE]: 'x\ncas/F99\ncas/F99 cas/F98–F99\ncas/F98–F99\n', 'plans/other.md': 'cas/F99\n' })).toEqual([
      `cas-ref-undefined ${PAGE}:2 undefined CAS reference cas/F99`,
      `cas-ref-undefined ${PAGE}:3 undefined CAS reference cas/F98`,
      `cas-range-undefined ${PAGE}:3 range contains undefined CAS ID cas/F98`,
      `cas-range-undefined ${PAGE}:3 range contains undefined CAS ID cas/F99`,
      `cas-range-undefined ${PAGE}:4 range contains undefined CAS ID cas/F98`,
      `cas-range-undefined ${PAGE}:4 range contains undefined CAS ID cas/F99`,
      'cas-ref-undefined plans/other.md:1 undefined CAS reference cas/F99',
    ]);
  });

  it("reads check-docs's prose: front matter and fenced code are not read", () => {
    expect(found({ [PAGE]: '---\nx: cas/F99\n---\n\n```\ncas/F99\n```\n\n~~~~\ncas/F98\n~~~~\n' })).toEqual([]);
  });

  it("reads Python's word boundaries and Unicode digits", () => {
    expect(found({
      [PAGE]: [
        // A word character right before or after: no reference (Python backtracks to no match).
        'xcas/F99 cas/F99x cas/F99中 中cas/F98',
        // A reference that ends in "-" ends before it, unless a word character follows (\b after "-").
        'cas/F01/T02- cas/F01/T97-x',
        // Unicode digits are \d.
        'cas/F０１ cas/0.５/F01 cas/F０３–F０１',
        // _ is a word character; a hyphen is no range, and the reference ends before it (its segments start with "/").
        'cas/F97_ cas/F96-F97',
      ].join('\n'),
    })).toEqual([
      `cas-ref-undefined ${PAGE}:2 undefined CAS reference cas/F01/T97-x`,
      `cas-ref-undefined ${PAGE}:3 undefined CAS reference cas/F０１`,
      `cas-ref-undefined ${PAGE}:3 undefined CAS reference cas/F０３`,
      `cas-range-invalid ${PAGE}:3 invalid CAS ID range cas/F０３–F０１`,
      `cas-ref-undefined ${PAGE}:3 undefined CAS stage reference cas/0.５/F01`,
      `cas-ref-undefined ${PAGE}:4 undefined CAS reference cas/F96`,
    ]);
  });
});

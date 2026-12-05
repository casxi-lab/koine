// The extractor's side of the two-parser comparison (ci/facts.ts) and the comparison itself. The
// extractor runs on koine's sample tree scripts/fixtures/parsers/tree/ (a git repository made here,
// tests/ci/parsers-fixture.ts) and its bundle must give the tuples of scripts/fixtures/parsers/expected.json,
// the file koine's scripts/test_parser_facts.py compares the Python side with. No network, no
// repository other than the invented one.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { allSame, compareFacts, comparisonLines, emptyFacts, extractorFacts, ITEMS, metadataRules, parsePythonFacts, tupleText, type Facts } from '../../ci/facts.ts';
import type { Core, Diagnostic, Entity } from '../../shared/model.ts';
import { tempDir } from '../lib/temp-repo.ts';
import { expectedText, extractSample, sampleFiles, sampleRepo } from './parsers-fixture.ts';

const tmp = tempDir('facts');
let core: Core;
let code = -1;
let rules: ReturnType<typeof metadataRules>;
const expected = parsePythonFacts(expectedText()) as Facts;

beforeAll(async () => {
  const repo = join(tmp.dir, 'koine');
  const rev = sampleRepo(repo);
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    ({ code, core } = await extractSample(repo, rev, join(tmp.dir, 'data')));
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
  }
  rules = metadataRules(sampleFiles()['docs/governance/metadata.md'], rev);
});

afterAll(() => tmp.remove());

/** Each item's tuples as a sorted list of canonical texts. */
const texts = (f: Facts) => Object.fromEntries(ITEMS.map(i => [i, f[i].map(tupleText).sort()]));

describe('the extractor on the sample tree', () => {
  it('writes a bundle, and the page gives every table the metadata items read', () => {
    expect(code).toBe(0);
    expect(rules.diagnostics).toEqual([]);
  });

  it('gives the tuples of expected.json for every item', () => {
    expect('problem' in expected).toBe(false);
    expect(ITEMS.filter(i => expected[i].length === 0)).toEqual([]);
    const found = extractorFacts(core.entities, core.diagnostics, rules.rules);
    expect(texts(found)).toEqual(texts(expected));
    expect(allSame(compareFacts(expected, found))).toBe(true);
  });
});

describe('extractorFacts', () => {
  const src = (path: string, line?: number) => ({ repo: 'casxi-build', path, sha: 'x', ...(line ? { line } : {}) });
  const diag = (code: string, message: string, path: string, line?: number): Diagnostic => ({ level: 'warning', code, message, src: src(path, line) });
  const groups = { researchGroups: [
    { dir: 'docs/research/kyto-target/', project: 'kyto' as const, codeTable: { path: 'plans/kyto-target-scope.md', anchor: '代码目录' } },
    { dir: 'docs/research/krepi-target/', project: 'krepi' as const, codeTable: { path: 'plans/krepi-target-codes.md', anchor: '代码目录' } },
  ] };

  it('takes stages from the five projects\' stage plans only, and their status pages', () => {
    const es = [
      { id: 'kyto/0.1/H00', kind: 'milestone', project: 'kyto', version: 'kyto@0.1', work: 'PLANNED', src: src('plans/kyto-0.1.md') },
      { id: 'cas/0.5/F00', kind: 'milestone', project: 'cas', version: 'cas@0.5', work: 'PLANNED', src: src('archive/plans/archive/cas-0.5.md') },
      { id: 'kyto/0.1/H00/T00', kind: 'task', project: 'kyto', version: 'kyto@0.1', work: 'COMPLETE', deps: ['kyto/0.1/H00/T09', 'krepi/0.1/F00/T04'], queue: 1, src: src('plans/kyto-0.1.md') },
      { id: 'kyto/0.1/H00/T09', kind: 'task', project: 'kyto', version: 'kyto@0.1', work: 'CANCELLED', src: src('plans/kyto-0.1.md') },
      { id: 'MD-01', kind: 'finding', project: 'kyto', version: 'kyto@0.1', number: 'MD-01', state: 'open', present: true, assignees: [], src: src('progress/projects/kyto-0.1.md') },
      { id: 'MD-02', kind: 'finding', project: 'kyto', version: 'kyto@0.1', number: 'MD-02', state: 'open', present: false, src: src('progress/projects/kyto-0.1.md') },
      { id: 'CD-01', kind: 'finding', project: 'cas', version: 'cas@0.5', number: 'CD-01', state: 'open', present: true, src: src('archive/progress/archive/cas-0.5.md') },
      { id: 'OD-M01', kind: 'owner-decision', project: 'kyto', number: 'OD-M01', present: true, stateSource: 'table', src: src('progress/projects/kyto-0.1.md') },
      { id: 'OD-M02', kind: 'owner-decision', project: 'kyto', number: 'OD-M02', present: true, stateSource: 'prose', src: src('progress/projects/kyto-0.1.md') },
      { id: 'OD-M03', kind: 'owner-decision', project: 'kyto', number: 'OD-M03', present: true, stateSource: 'decided-table', src: src('progress/projects/kyto-0.2.md') },
    ] as unknown as Entity[];
    // A stage plan the bundle has, whose milestones and tasks were not read: its status page counts.
    const empty = [
      { id: 'plans/koine-0.9.md', kind: 'doc', project: 'koine', src: src('plans/koine-0.9.md') },
      { id: 'DD-90', kind: 'finding', project: 'koine', version: 'koine@0.9', number: 'DD-90', state: 'deferred', present: true, src: src('progress/projects/koine-0.9.md') },
    ] as unknown as Entity[];
    expect(extractorFacts(empty, [], {}).findings).toEqual([['koine@0.9', 'DD-90', 'DEFERRED']]);
    const f = extractorFacts(es, [], {});
    expect(f['stage-milestones']).toEqual([['kyto@0.1', 'kyto/0.1/H00']]);
    expect(f['stage-tasks']).toEqual([['kyto@0.1', 'kyto/0.1/H00/T00']]);
    expect(f.cancelled).toEqual([['kyto@0.1', 'kyto/0.1/H00/T09']]);
    expect(f.deps).toEqual([['kyto/0.1/H00/T00', 'kyto/0.1/H00/T09']]);
    expect(f.queue).toEqual([['kyto@0.1', 1, 'kyto/0.1/H00/T00']]);
    expect(f['work-tasks']).toEqual([['kyto/0.1/H00/T00', 'COMPLETE']]);
    expect(f.findings).toEqual([['kyto@0.1', 'MD-01', 'OPEN']]);
    expect(f['finding-assignees']).toEqual([['kyto@0.1', 'MD-01', []]]);
    // OD-M03's page is the status page of a stage without a plan.
    expect([f['od-open'], f['od-decided']]).toEqual([[['kyto', 'OD-M01']], []]);
  });

  it('reads the overview verdicts by their diagnostics', () => {
    const ds = [
      diag('readme-record-link', 'x', 'progress/README.md', 9),
      diag('readme-state-stale', 'x', 'progress/README.md', 13),
      diag('readme-no-stage-table', 'x', 'progress/README.md'),
    ];
    expect(extractorFacts([], ds, groups).overview).toEqual([[9, 'record-link'], [13, 'state-stale']]);
  });

  it('takes the ADR status, the lifecycles and the sample events from the page, as it gives them', () => {
    const enums = (r: Parameters<typeof extractorFacts>[2]) => extractorFacts([], [], r)['metadata-enums'].map(t => t.join(' '))
      .filter(t => /^(adr-status|lifecycle|sample-event) /.test(t));
    expect(enums(rules.rules)).toEqual([
      'adr-status proposed', 'adr-status accepted', 'adr-status superseded', 'adr-status partially-superseded',
      'lifecycle active', 'lifecycle reference', 'lifecycle legacy',
      'sample-event ordered', 'sample-event arrived', 'sample-event unboxed',
    ]);
    // A value the page takes out is gone; one outside the model's types is still compared (the
    // extractor reports it as an error and writes it nowhere). Without the page there are none.
    const page = sampleFiles()['docs/governance/metadata.md']
      .replace('`ordered`、`arrived` 或 `unboxed`', '`ordered` 或 `returned`');
    expect(enums(metadataRules(page, 'x').rules).filter(t => t.startsWith('sample-event'))).toEqual(['sample-event ordered', 'sample-event returned']);
    expect(enums({})).toEqual([]);
  });
});

describe('the comparison', () => {
  const sides = (): [Facts, Facts] => [emptyFacts(), emptyFacts()];

  it('is the same when the sets are equal, in any order and with duplicates', () => {
    const [a, b] = sides();
    a.deps = [['t1', 'd1'], ['t2', 'd2'], ['t1', 'd1']];
    b.deps = [['t2', 'd2'], ['t1', 'd1']];
    a.anchors = [['f', ['a1', 'a2']]];
    b.anchors = [['f', ['a1', 'a2']]];
    const c = compareFacts(a, b);
    expect(allSame(c)).toBe(true);
    expect(c.find(i => i.item === 'deps')).toMatchObject({ python: 2, extractor: 2 });
    expect(comparisonLines(c).at(-1)).toBe('items that differ: 0 of 16');
    expect(comparisonLines(c)).toHaveLength(17);
  });

  it('lists the tuples only one side gives, item by item, and counts the items that differ', () => {
    const [a, b] = sides();
    a.queue = [['kyto@0.1', 1, 'kyto/0.1/H00/T00'], ['kyto@0.1', 2, 'kyto/0.1/H00/T01']];
    b.queue = [['kyto@0.1', 1, 'kyto/0.1/H00/T00'], ['kyto@0.1', 3, 'kyto/0.1/H00/T01']];
    b.overview = [[7, 'record-link']];
    // A list inside a tuple is compared in order.
    a.anchors = [['f', ['a1', 'a2']]];
    b.anchors = [['f', ['a2', 'a1']]];
    const c = compareFacts(a, b);
    expect(allSame(c)).toBe(false);
    const lines = comparisonLines(c);
    expect(lines).toContain('queue: python 2, extractor 2, only python 1, only extractor 1');
    expect(lines).toContain('overview: python 0, extractor 1, only python 0, only extractor 1');
    expect(lines).toContain('stage-tasks: python 0, extractor 0, only python 0, only extractor 0');
    expect(lines.slice(16)).toEqual([
      '  queue: only python: ["kyto@0.1",2,"kyto/0.1/H00/T01"]',
      '  queue: only extractor: ["kyto@0.1",3,"kyto/0.1/H00/T01"]',
      '  overview: only extractor: [7,"record-link"]',
      '  anchors: only python: ["f",["a1","a2"]]',
      '  anchors: only extractor: ["f",["a2","a1"]]',
      'items that differ: 3 of 16',
    ]);
  });

  it('reads the Python side\'s output and says why it cannot', () => {
    expect(parsePythonFacts(expectedText())).toMatchObject({ deps: expected.deps });
    expect(parsePythonFacts('{')).toMatchObject({ problem: expect.stringMatching(/^not JSON/) });
    expect(parsePythonFacts('{"facts": {}}')).toEqual({ problem: 'no "items" object' });
    const data = JSON.parse(expectedText()) as { items: Record<string, unknown> };
    delete data.items.anchors;
    data.items.deps = [1, 2];
    data.items.extra = [];
    expect(parsePythonFacts(JSON.stringify(data))).toEqual({ problem: 'items missing or not lists of tuples: deps, anchors; unknown items: extra' });
  });

  it('writes tuples as canonical JSON', () => {
    expect(tupleText(['a', 1, ['b'], { z: 1, a: 2 }])).toBe('["a",1,["b"],{"a":2,"z":1}]');
    expect(readFileSync(join(tmp.dir, 'data', 'core.json'), 'utf8').length).toBeGreaterThan(0);
  });
});

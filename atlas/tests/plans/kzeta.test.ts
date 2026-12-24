// A new project founded by one row of the project key table and its own pages, with no change to atlas/ (koine/0.3/A02/T02
// D4): the fixture project kzeta (tests/fixtures/kzeta/: its delivery plan, stage plan, status page, start record, target
// scope with L07's split codes, a proposal, its rows of the repository map and of the progress overview). An invented
// koine (tests/lib/temp-repo.ts) commits the pages the extractor needs to give no error (tests/lib/spec-setup.ts), then a
// founding commit as a founding PR writes it: the key table's kzeta row, T30's kzeta column and the reading table's, and
// the fixture's pages. A whole run of the extractor on the founding commit (`npm run sync -- --ref … --diff-list …`)
// reads kzeta's project, versions, milestones, tasks, criteria, record and target scope; the active slots and 下一步,
// the reading table, the gate and the diff list run on it; no error. Then the slice of a kzeta task, and the site:
// kzeta's label, role, lane and colour. Later commits show that the checks report on kzeta's pages (a key table row
// without its T30 column, a 下一步 out of the slots, a code not of kzeta's shape) and found kamp, a repository-only
// project of shared/config.ts, too.

import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BUILD } from '../../extractor/lib/context.ts';
import { readTsv } from '../../extractor/lib/tsv.ts';
import { sync } from '../../extractor/main.ts';
import { ROWS } from '../../extractor/sources/readings.ts';
import { DIFF_LIST_COLUMNS } from '../../extractor/diff-list.ts';
import { slice } from '../../slice/main.ts';
import type { Core, Criterion, Diagnostic, Entity, Milestone, Project, ScopeItem, Task, Version } from '../../shared/model.ts';
import type { Slice } from '../../shared/slice.ts';
import {
  documentsPageInRepos, FROZEN_LOCK_ENV_IN_REPOS, FROZEN_PAGE_RULES, frozenPagesInRepos, readmeLinking, SPEC_PAGE_IN_REPOS,
} from '../lib/spec-setup.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const FIXTURE = new URL('../fixtures/kzeta/', import.meta.url).pathname;
/** shared/config.ts and the site's buildAtlas, loaded where a test draws the site (a computed path, as tests/site does). */
const siteModules = async () => ({
  config: await import('../../shared/config.ts'),
  atlas: (await import(/* @vite-ignore */ new URL('../../src/data/atlas.ts', import.meta.url).pathname)) as { buildAtlas(core: Core): unknown },
});
/** The fixture's pages: path in the repository → text. */
const PAGES: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else out[relative(FIXTURE, p)] = readFileSync(p, 'utf8');
    }
  };
  walk(FIXTURE);
  return out;
})();

/** kzeta's row of the project key table: a key, finding prefix, decision letter and stream letters no other row has. */
const KEY_ROW = '| `kzeta` | kzeta | `YD` | `Y` | `N`、`W` | `[A-Z]{1}[0-9]{2}` | 否 |';
const AFTER = '| `kyklo` | kyklo | — | — | — | — | — |';
/** The founded projects with kzeta, in the key table's order (it comes after kyto, kamp, krino and kyklo). */
const FOUNDED = ['krepi', 'kalyx', 'kosmo', 'kyto', 'kzeta', 'koine'];
const T30_ROW = (p: string) => `| ${p} | 文字 | 是 | 不空 |`;

/** The spec page with kzeta's key table row, and T30 with its column after kyto's when `column`. */
function specWithKzeta(column: boolean): string {
  expect(SPEC_PAGE_IN_REPOS.split(AFTER).length).toBe(2);
  const keyed = SPEC_PAGE_IN_REPOS.replace(AFTER, `${AFTER}\n${KEY_ROW}`);
  return column ? keyed.replace(`${T30_ROW('kyto')}\n`, `${T30_ROW('kyto')}\n${T30_ROW('kzeta')}\n`) : keyed;
}
/** The rules page with its reading table (T30's header: the rule column and `projects`). */
const readingPage = (projects: readonly string[]) => [
  '# 任务边界与防扩张规则', '', '## 读法表', '', '导言。', '',
  `| 规则 | ${projects.join(' | ')} |`, `|${' --- |'.repeat(projects.length + 1)}`,
  ...ROWS.map(l => `| ${l} | ${projects.map(() => '照原文').join(' | ')} |`), '',
].join('\n');

const tmp = tempDir('kzeta');
const repos = join(tmp.dir, 'repos');
const koine = join(repos, BUILD);
const ENV = () => ({ ...process.env, ...FROZEN_LOCK_ENV_IN_REPOS, CASXI_REPOS: repos, ATLAS_CACHE: 'off' });
const files = new Set<string>();
/** Commit `added` with a README.md that links every file committed so far. */
const commit = (added: Record<string, string>, message: string, date: string) => {
  for (const p of Object.keys(added)) files.add(p);
  return commitFiles(koine, { ...added, 'README.md': readmeLinking(files) }, message, date);
};
let FOUNDING = '';

/** A run of the extractor on `rev`: its exit code, its bundle and its diff list. */
async function run(rev: string, out: string): Promise<{ code: number; core: Core; list: string }> {
  const list = join(tmp.dir, `${out}.tsv`);
  const spies = (['log', 'warn', 'error'] as const).map(m => vi.spyOn(console, m).mockImplementation(() => undefined));
  try {
    const code = await sync(['--ref', `${BUILD}=${rev}`, '--out', join(tmp.dir, out, 'data'), '--diff-list', list], ENV());
    const core = JSON.parse(readFileSync(join(tmp.dir, out, 'data', 'core.json'), 'utf8')) as Core;
    return { code, core, list: readFileSync(list, 'utf8') };
  } finally {
    for (const s of spies) s.mockRestore();
  }
}

beforeAll(() => {
  mkdirSync(repos, { recursive: true });
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  commit({
    'docs/governance/metadata.md': SPEC_PAGE_IN_REPOS,
    'docs/governance/documents.md': documentsPageInRepos({ governance: ['docs/governance/metadata.md'], frozen: FROZEN_PAGE_RULES }),
    'docs/governance/task-scoping.md': readingPage(FOUNDED.filter(p => p !== 'kzeta')),
    ...frozenPagesInRepos(),
  }, 'koine before kzeta', '2026-12-08T20:00:00Z');
  FOUNDING = commit({
    'docs/governance/metadata.md': specWithKzeta(true),
    'docs/governance/task-scoping.md': readingPage(FOUNDED),
    ...PAGES,
  }, 'found kzeta', '2026-12-09T20:00:00Z');
  git(koine, 'update-ref', 'refs/remotes/origin/main', FOUNDING);
});
afterAll(() => tmp.remove());

const of = <K extends Entity['kind']>(core: Core, kind: K) => core.entities.filter((e): e is Extract<Entity, { kind: K }> => e.kind === kind && e.project === 'kzeta');
const diagLine = (d: Diagnostic) => `${d.level} ${d.code} ${d.message}`;

describe('kzeta founded by a row of the key table and its pages (D4)', () => {
  let r: Awaited<ReturnType<typeof run>>;
  beforeAll(async () => {
    r = await run(FOUNDING, 'founding');
  }, 120_000);

  it('runs with no error diagnostic', () => {
    expect(r.code).toBe(0);
    expect(r.core.diagnostics.filter(d => d.level === 'error').map(diagLine)).toEqual([]);
    expect(r.core.ids?.staged).toEqual([...FOUNDED, 'kyma']);
  });

  it('writes kzeta among the founded projects of the bundle, in the key table\'s order', () => {
    expect(r.core.ids?.founded).toEqual(FOUNDED);
  });

  it('reads its project, versions, milestones, tasks, criteria and record', () => {
    const [project] = of(r.core, 'project') as Project[];
    expect([project.id, project.displayName, project.role, project.state, project.currentVersion, project.versions]).toEqual([
      'kzeta', 'casξ · kzeta', '虚构的绘图项目', 'active', 'kzeta@0.1', ['kzeta@0.1', 'kzeta@0.2'],
    ]);
    expect((of(r.core, 'version') as Version[]).map(v => [v.id, v.instantiated])).toEqual([['kzeta@0.1', true], ['kzeta@0.2', false]]);
    expect((of(r.core, 'milestone') as Milestone[]).map(m => m.id)).toEqual(['kzeta/0.1/N00', 'kzeta/0.1/W00']);
    expect((of(r.core, 'task') as Task[]).map(t => [t.id, t.work, t.activeComputed ?? false])).toEqual([
      ['kzeta/0.1/N00/T00', 'IN PROGRESS', true], ['kzeta/0.1/N00/T01', 'PLANNED', false],
      ['kzeta/0.1/N00/T02', 'PLANNED', true], ['kzeta/0.1/W00/T00', 'PLANNED', false],
    ]);
    expect((of(r.core, 'criterion') as Criterion[]).map(c => c.id)).toEqual([
      'kzeta/0.1/N00/T00#D1', 'kzeta/0.1/N00/T00#D2', 'kzeta/0.1/N00/T01#D1', 'kzeta/0.1/N00/T01#D2', 'kzeta/0.1/N00/T02#D1', 'kzeta/0.1/W00/T00#D1',
    ]);
    const record = r.core.entities.find(e => e.kind === 'record' && e.src?.path === 'progress/history/kzeta/2026-12-09-n00-t00-start.md');
    expect(record).toMatchObject({ project: 'kzeta', recordKind: 'start', tasks: ['kzeta/0.1/N00/T00'] });
  });

  it('reads its target scope by L02 and L07: codes, landings, split parts and instantiation ids', () => {
    const items = of(r.core, 'scope-item') as ScopeItem[];
    expect(items.map(i => [i.id, i.code, i.versions])).toEqual([['scope:kzeta:N01', 'N01', ['kzeta@0.1']], ['scope:kzeta:N02', 'N02', ['kzeta@0.1', 'kzeta@0.2']]]);
    expect(items[0].cells?.landing?.[0].instantiatedAs).toEqual(['kzeta/0.1/N00/T00']);
    expect(items[1].cells?.split?.map(p => [p.name, p.versions, p.instantiatedAs ?? null])).toEqual([
      ['二维', ['kzeta@0.1'], ['kzeta/0.1/W00']], ['三维', ['kzeta@0.2'], null],
    ]);
  });

  it('checks the active slots and 下一步 of its current stage and its column of the reading table: nothing to report', () => {
    const codes = r.core.diagnostics.map(d => d.code);
    for (const code of ['active-slot-mismatch', 'next-step-shape', 'reading-table', 'reading-columns']) expect(codes, code).not.toContain(code);
    expect(r.core.diagnostics.filter(d => d.level === 'warning' && d.code !== 'repo-missing').map(diagLine)).toEqual([
      'warning plan-missing plans/roadmap.md is missing', 'warning readme-no-stage-table progress/README.md has no R-stage table',
      // the invented README.md links every file, the two archived pages of the frozen IDs too
      ...['plans', 'progress'].map((d, i) => `warning doc-frozen-basis README.md:${3 + i}: links to archive/${d}/archive/system.md (archived) without a pinned commit; pin it (https://github.com/casxi-lab/koine/blob/<commit>/<path>, or koine@<commit>:<path>)`),
    ]);
  });

  it('gives no row of the diff list: its pages are written as the spec says from the start', () => {
    const { table, problems } = readTsv(r.list, undefined, new Set(['inferred', 'value']));
    expect(problems).toEqual([]);
    expect(table.header).toEqual([...DIFF_LIST_COLUMNS]);
    expect(table.rows.map(x => x.fields)).toEqual([]);
  });

  it('slices a kzeta task', async () => {
    const out = await slice(['kzeta/0.1/N00/T01', '--json', '--data', join(tmp.dir, 'founding', 'data')], ENV());
    expect(out.code).toBe(0);
    const s = JSON.parse(out.stdout) as Slice;
    expect(s.task).toBe('kzeta/0.1/N00/T01');
    expect(s.keptBytes).toBeGreaterThan(0);
  });

  it('is drawn on the site with its label, role, lane and colour (D5)', async () => {
    const { config: { ACTIVE_PROJECTS, configureProjects, NEW_SLOTS, PROJECT }, atlas: { buildAtlas } } = await siteModules();
    try {
      buildAtlas(r.core);
      expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'kzeta']);
      expect(PROJECT.kzeta).toEqual({
        id: 'kzeta', label: 'kzeta', role: '虚构的绘图项目', lane: 5, ...NEW_SLOTS[0], repo: { owner: 'casxi-lab', name: 'kzeta' },
      });
      // Its key as label, as the five's (OD-D429), not the displayName its plan's line 3 gives the entity.
      expect(r.core.entities.find((e): e is Project => e.kind === 'project' && e.id === 'kzeta')?.displayName).toBe('casξ · kzeta');
      expect(PROJECT.krino.lane).toBe(6);
    } finally {
      configureProjects(undefined);
    }
  });
});

describe('the checks on kzeta\'s pages report what is wrong (D4)', () => {
  it('a key table row without its T30 column is an error at T30, and the reading table is checked against T30', async () => {
    const without = commit({ 'docs/governance/metadata.md': specWithKzeta(false) }, 'kzeta without its T30 column', '2026-12-09T21:00:00Z');
    const r = await run(without, 'without-column');
    const errors = r.core.diagnostics.filter(d => d.level === 'error');
    expect(errors.filter(d => d.code === 'reading-columns').map(d => d.message)).toEqual([
      'docs/governance/metadata.md: the project columns of T30 (krepi, kalyx, kosmo, kyto, koine) must be the founded projects of the project key table, in its order (krepi, kalyx, kosmo, kyto, kzeta, koine)',
    ]);
    // T30 without kzeta: the reading table's kzeta column is one too many.
    const table = errors.filter(d => d.code === 'reading-table').map(d => d.message);
    expect(table[0]).toBe('docs/governance/task-scoping.md:7: reading table header must be 规则 | krepi | kalyx | kosmo | kyto | koine');
    expect(new Set(errors.map(d => d.code))).toEqual(new Set(['reading-columns', 'reading-table']));
  }, 120_000);

  it('a 下一步 that lists a task out of the slots, and a code not of kzeta\'s shape, the gate on the lines a commit adds', async () => {
    const status = PAGES['progress/projects/kzeta-0.1.md'], scope = PAGES['plans/kzeta-target-scope.md'];
    const listed = '2. `kzeta/0.1/N00/T02`（活动，未开工）：D1；剩余预算 S，1 PR，用 0。';
    expect(status.split(listed).length).toBe(2);
    const wrong = commit({
      'docs/governance/metadata.md': specWithKzeta(true),
      'progress/projects/kzeta-0.1.md': status.replace(listed, '2. `kzeta/0.1/N00/T01`（活动，未开工）：D1、D2；剩余预算 M，≤2 PR，用 0。'),
      'plans/kzeta-target-scope.md': scope.replace('| N02 | 绘图 | 0.1、0.2 |\n', '| N02 | 绘图 | 0.1、0.2 |\n| NX1 | 形状不对 | 0.2 |\n'),
    }, 'kzeta pages with two mistakes', '2026-12-09T22:00:00Z');
    const r = await run(wrong, 'wrong');
    // The cross-check of 下一步 with the slots is a warning, from both ends; the gate's an error.
    expect(r.core.diagnostics.filter(d => d.code === 'active-slot-mismatch').map(d => `${d.level} ${d.message}`).sort()).toEqual([
      'warning kzeta/0.1/N00/T01: 下一步 says in an active slot, TS-17 over the queue gives not active',
      'warning kzeta/0.1/N00/T02: TS-17 over the queue gives an active slot, but 下一步 does not list it',
    ]);
    expect(r.core.diagnostics.filter(d => d.level === 'error' && d.code === 'spec-cell-value').map(d => d.message)).toEqual([
      'plans/kzeta-target-scope.md: L02: column 代码 (代码): "NX1" is not a code of kzeta',
    ]);
    expect(r.core.diagnostics.find(d => d.code === 'spec-cell-value')?.src).toMatchObject({ path: 'plans/kzeta-target-scope.md', line: 11 });
  }, 120_000);

  it('kamp, a repository-only project of config.ts, founded too: it takes lane 5 and slot 6 before kzeta (OD-D359)', async () => {
    const KAMP_ROW = '| `kamp` | kamp | — | — | — | — | — |';
    const founded = ['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'kzeta', 'koine'];
    const spec = specWithKzeta(true).replace(KAMP_ROW, '| `kamp` | kamp | `QD` | `Q` | `P` | `[A-Z]{1}[0-9]{2}` | 否 |')
      .replace(`${T30_ROW('kyto')}\n`, `${T30_ROW('kyto')}\n${T30_ROW('kamp')}\n`);
    const both = commit({
      'docs/governance/metadata.md': spec, 'docs/governance/task-scoping.md': readingPage(founded),
      'progress/projects/kzeta-0.1.md': PAGES['progress/projects/kzeta-0.1.md'], 'plans/kzeta-target-scope.md': PAGES['plans/kzeta-target-scope.md'],
    }, 'found kamp too', '2026-12-09T23:00:00Z');
    const r = await run(both, 'kamp');
    expect(r.core.diagnostics.filter(d => d.level === 'error').map(diagLine)).toEqual([]);
    expect(r.core.ids?.founded).toEqual(founded);
    const { config: { ACTIVE_PROJECTS, configureProjects, NEW_SLOTS, PROJECT }, atlas: { buildAtlas } } = await siteModules();
    try {
      buildAtlas(r.core);
      expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'kamp', 'kzeta']);
      // kamp: no entity of its own in this koine (no plan, no row of the repository map): no role; its key as label, as
      // every founded project's (OD-D429).
      expect([PROJECT.kamp.label, PROJECT.kamp.role, PROJECT.kamp.lane, PROJECT.kamp.color]).toEqual(['kamp', '', 5, NEW_SLOTS[0].color]);
      expect([PROJECT.kzeta.label, PROJECT.kzeta.lane, PROJECT.kzeta.color]).toEqual(['kzeta', 6, NEW_SLOTS[1].color]);
      expect([PROJECT.krino.lane, PROJECT.kyklo.lane, PROJECT.build.lane]).toEqual([7, 7, 8]);
    } finally {
      configureProjects(undefined);
    }
  }, 120_000);
});

// The diff list (extractor/diff-list.ts; koine/0.3/A02/T00 D3, inventory no 82–100): the rows of plans and the
// target scope, their classes, and the TSV. Records and proposals give no rows: what has front matter is read from
// it only (koine/0.3/A02/T01; tests/records/head-only.test.ts has the misreadings the list named, no 89–96).

import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { readTsv } from '../../extractor/lib/tsv.ts';
import { BUILD } from '../../extractor/lib/context.ts';
import { sync } from '../../extractor/main.ts';
import { sampleRepo } from '../lib/sample-tree.ts';
import { tempDir } from '../lib/temp-repo.ts';
import {
  DIFF_LIST_COLUMNS, diffListCounts, diffListTsv, mentionCounts, planRows, relation, scopeRows,
  type DiffRow,
} from '../../extractor/diff-list.ts';
import { UNMIGRATED_PAGES } from '../../extractor/spec-gate.ts';
import type { Edge, Entity, Project, ScopeItem, Task, Version } from '../../shared/model.ts';

const SHA = '0'.repeat(40);
const H = 'progress/history';

describe('relation', () => {
  it('compares two readings as sets', () => {
    expect([relation(['a'], ['a']), relation(['a', 'b'], ['a']), relation(['a'], ['a', 'b']), relation(['a'], ['b']), relation(['a'], undefined), relation([], undefined)])
      .toEqual(['equal', 'field-lacks', 'text-lacks', 'conflict', 'field-lacks', 'equal']);
  });
});

describe('plans (no 82: S02\'s columns of the current stages\' plans and the project table)', () => {
  const version = { id: 'krepi@0.1', kind: 'version', project: 'krepi', instantiated: true, phase: 'active',
    queueChanges: [{ key: 'P0', text: '拆页', src: { repo: 'casxi-build', path: 'plans/krepi-0.1.md', line: 3 } }, { key: 'P1', text: '加列', src: { repo: 'casxi-build', path: 'plans/krepi-0.1.md', line: 1 } }] } as unknown as Version;
  const task = (id: string, line: number, more: Partial<Task>) => ({ id, kind: 'task', project: 'krepi', version: 'krepi@0.1', budget: { raw: '' }, src: { repo: 'casxi-build', path: 'plans/krepi-0.1.md', line }, ...more }) as unknown as Task;
  const done = { id: 'krepi@0.0', kind: 'version', project: 'krepi', instantiated: true, phase: 'done' } as unknown as Version;
  const entities: Entity[] = [version, done,
    task('krepi/0.1/V00/T08', 10, { reserved: { runnable: false }, budget: { raw: 'M；≤3 PR', size: 'M', prLimit: 3 } }),
    task('krepi/0.1/V00/T09', 11, { queueReserved: false, budget: { raw: 'L，≤5 PR', size: 'L', prLimit: 5, head: { size: 'L', limit: 5, atMost: true, unit: 'PR' } } }),
    task('krepi/0.1/V00/T10', 12, { budget: { raw: 'S，3 批', size: 'S', batchLimit: 2, head: { size: 'S', limit: 3, atMost: false, unit: '批' } } }),
    { ...task('krepi/0.0/V00/T00', 13, { reserved: { runnable: false } }), version: 'krepi@0.0' } as Task,
    { id: 'kyma', kind: 'project', displayName: 'casξ · kyma', frozenAt: { day: '2026-11-10' }, repo: { owner: 'casxi-lab', name: 'kyma' }, src: { repo: 'casxi-build', path: 'docs/governance/repositories.md', line: 25 } } as unknown as Project,
    { id: 'krepi', kind: 'project', displayName: 'casξ · krepi', repo: { owner: 'casxi-lab', name: 'krepi' }, repos: ['krepi'] } as unknown as Project,
  ];
  const src = (line: number) => ({ repo: 'casxi-build', path: 'plans/krepi-0.1.md', sha: SHA, line });
  const edges: Edge[] = [
    { from: 'krepi/0.1/V00/T08#D2', to: 'kyto/0.1/H00/T02#D1', kind: 'criterion-prereq', structured: true, src: src(10) },
    { from: 'krepi/0.1/V00/T09#D1', to: 'kalyx/0.2/F00/T00', kind: 'criterion-prereq', structured: true, src: src(30) },
    { from: 'krepi/0.1/V00/T10#D1', to: 'koine/0.3/A02/T00#D1', kind: 'criterion-prereq', structured: true, src: src(12) },
    { from: 'krepi/0.1/V00/T10#D1', to: 'koine/0.3/A02/T00#D1', kind: 'criterion-prereq', structured: true, src: src(31) },
  ];
  const lines = new Map([['plans/krepi-0.1.md', ['- P1：加列', '', '| P0 | — | — | — | — | 拆页 |']], ['progress/README.md', ['| Project |', '| casξ · krepi | IN PROGRESS |']]]);

  it('预留, 预算, P items and 前提 of the current stages, 日期 and 仓库 of the project table', () => {
    const rows = planRows(entities, edges, lines);
    expect(rows.map(r => [r.subject, r.field, r.inferred, r.value, r.class, r.location])).toEqual([
      ['krepi/0.1/V00/T08', '预留', ['是'], undefined, 'a', 'plans/krepi-0.1.md:10'],
      ['krepi/0.1/V00/T08', '预算', ['上限=≤3', '规模=M'], undefined, 'a', 'plans/krepi-0.1.md:10'],
      ['krepi/0.1/V00/T10', '预算', ['上限=≤2', '规模=S'], ['上限=3', '单位=批', '规模=S'], 'c', 'plans/krepi-0.1.md:12'],
      ['krepi@0.1 P0', 'P 项', ['P0'], undefined, 'a', 'plans/krepi-0.1.md:3'],
      ['krepi/0.1/V00/T08#D2', '前提', ['前提 kyto/0.1/H00/T02#D1'], undefined, 'a', 'plans/krepi-0.1.md:10'],
      ['krepi/0.1/V00/T09#D1', '前提', [], ['前提 kalyx/0.2/F00/T00'], 'b', 'plans/krepi-0.1.md:30'],
      ['project:kyma', '日期', ['2026-11-10'], undefined, 'a', 'docs/governance/repositories.md:25'],
      ['project:kyma', '仓库', ['kyma'], undefined, 'a', 'docs/governance/repositories.md:25'],
    ]);
    // The project table is koine's whatever the row's project; the rest by the project's migration task.
    expect(rows.map(r => r.task)).toEqual([...Array(6).fill('koine/0.3/C00/T04'), 'koine/0.3/C00/T00', 'koine/0.3/C00/T00']);
  });
});

describe('a prerequisite of a whole task (0.3\'s DD-396): the table writes it in the row of a criterion', () => {
  // The two rows of the diff list the migration left (no 1540, 1542): the criteria text locks a tag for the task, the
  // prerequisite table has the same lock in the task's `#D1` row (docs/governance/metadata.md#t06-阶段计划前提表).
  const version = { id: 'krepi@0.1', kind: 'version', project: 'krepi', instantiated: true, phase: 'active' } as unknown as Version;
  const task = (id: string, line: number) => ({ id, kind: 'task', project: 'krepi', version: 'krepi@0.1', budget: { raw: '' }, src: { repo: 'casxi-build', path: 'plans/krepi-0.1-f04.md', line } }) as unknown as Task;
  const edge = (from: string, to: string, kind: 'locks' | 'criterion-prereq', path: string, line: number): Edge =>
    ({ from, to, kind, structured: true, src: { repo: 'casxi-build', path, sha: SHA, line } });
  const entities: Entity[] = [version, task('krepi/0.1/F04/T07', 33), task('krepi/0.1/F06/T01', 34), task('krepi/0.1/F06/T02', 35)];
  const edges = [
    edge('krepi/0.1/F04/T07', 'kalyx@v0.1.0', 'locks', 'plans/krepi-0.1-f04.md', 33),
    edge('krepi/0.1/F04/T07#D1', 'kalyx@v0.1.0', 'locks', 'plans/krepi-0.1.md', 222),
    // Only the text's: another tag than the table's, and one of a task the table does not list.
    edge('krepi/0.1/F06/T01', 'kalyx@v0.3.0', 'locks', 'plans/krepi-0.1-f04.md', 34),
    edge('krepi/0.1/F06/T01#D1', 'kalyx@v0.2.0', 'locks', 'plans/krepi-0.1.md', 223),
    edge('krepi/0.1/F06/T02', 'kalyx@v0.3.0', 'locks', 'plans/krepi-0.1-f04.md', 35),
  ];

  it('is given by the table when a criterion of the task has it, and still missing when none has', () => {
    expect(planRows(entities, edges, new Map()).filter(r => r.field === '前提').map(r => [r.subject, r.inferred, r.value, r.class])).toEqual([
      ['krepi/0.1/F04/T07#D1', [], ['锁定 kalyx@v0.1.0'], 'b'],
      ['krepi/0.1/F06/T01', ['锁定 kalyx@v0.3.0'], undefined, 'a'],
      ['krepi/0.1/F06/T01#D1', [], ['锁定 kalyx@v0.2.0'], 'b'],
      ['krepi/0.1/F06/T02', ['锁定 kalyx@v0.3.0'], undefined, 'a'],
    ]);
  });
});

describe('the target scope (no 82: the three cells; part names once every page is migrated)', () => {
  // No page is left in UNMIGRATED_PAGES since koine/0.3/C00/T04 batch 4 (the code's page here, plans/krepi-target-v0.2.md,
  // left it then, as plans/krepi-target-codes.md did in batch 3): a part name holding 「名称」 of an entry is the part's
  // name on every page and gives no row 拆分（部分名）; the branch for a page not migrated is no longer reached.
  const item = (id: string, more: Partial<ScopeItem>) => ({ id, kind: 'scope-item', name: id.split(':')[2], prerequisites: [], src: { repo: 'casxi-build', path: 'plans/krepi-target-v0.2.md', line: 22 }, ...more }) as unknown as ScopeItem;
  const v = (n: string) => ({ kind: 'version' as const, text: n, versions: [`krepi@${n}`] });

  it('old fields against cells; a part name holding 「名称」 of an entry gives no row now that no page is left unmigrated', () => {
    const entry = item('scope:krepi:线程、等待、上调与用户拷贝', { project: 'krepi', src: { repo: 'casxi-build', path: 'plans/krepi-target-v0.2.md', sha: SHA, line: 30 } });
    const code = item('scope:krepi:KO08', {
      project: 'krepi', level: 'code', items: [entry.id], versions: ['krepi@0.2', 'krepi@0.7'],
      cells: {
        landing: [{ items: [v('0.2'), v('0.7')], versions: ['krepi@0.2', 'krepi@0.7'] }],
        split: [{ items: [v('0.2')], name: '转授两种情形的复核（「线程、等待、上调与用户拷贝」本版）', versions: ['krepi@0.2'] }, { items: [v('0.7')], name: '其余', versions: ['krepi@0.7'] }],
        versions: ['krepi@0.2', 'krepi@0.7'],
      },
    });
    const kyto = item('scope:kyto:S01', { project: 'kyto', level: undefined, code: 'S01', src: { repo: 'casxi-build', path: 'plans/kyto-target-scope.md', sha: SHA, line: 136 },
      cells: { landing: [{ items: [{ kind: 'version', text: '0.1', versions: ['kyto@0.1'] }], versions: ['kyto@0.1'], instantiatedAs: ['kyto/0.1/E00/T00'] }], versions: ['kyto@0.1'] } });
    const rows = scopeRows([entry, code, kyto]);
    expect(UNMIGRATED_PAGES.size).toBe(0);
    expect(rows.map(r => [r.subject, r.field, r.inferred, r.value, r.class, r.task])).toEqual([
      ['scope:krepi:KO08', '所挂条目', [entry.id], undefined, 'a', 'koine/0.3/C00/T04'],
      ['scope:kyto:S01', '版本', [], ['kyto@0.1'], 'b', 'koine/0.3/C00/T02'],
      ['scope:kyto:S01', '实例化编号', [], ['kyto/0.1/E00/T00'], 'b', 'koine/0.3/C00/T02'],
    ]);
    expect(rows.filter(r => (r.note ?? '').includes('UNMIGRATED_PAGES'))).toEqual([]);
    // The same on the code catalogue page (migrated in koine/0.3/C00/T04 batch 3).
    expect(scopeRows([entry, { ...code, src: { repo: 'casxi-build', path: 'plans/krepi-target-codes.md', sha: SHA, line: 22 } }]).map(r => r.field)).toEqual(['所挂条目']);
  });
});

describe('mentions by project (no 100) and the TSV (no 82, 84)', () => {
  it('counts the mentions of each project\'s entries, with the project\'s name and without', () => {
    const items = [{ id: 'scope:krepi:内存对象 v2', name: '内存对象 v2', project: 'krepi' }, { id: 'scope:kyto:外壳首版', name: '外壳首版', project: 'kyto' }] as ScopeItem[];
    const shards = { a: { 'docs/x.md': 'krepi「内存对象 v2」与「内存对象 v2」；kyto 目标全集「外壳首版」\n「外壳首版」' } };
    expect(mentionCounts(shards, items)).toEqual([
      'krepi  mentions 2 (with the project\'s name 1, without 1) of 1 entries',
      'kyto   mentions 2 (with the project\'s name 1, without 1) of 1 entries',
    ]);
  });

  it('writes the columns of the start record in the data files\' dialect, and counts by source and project', () => {
    const rows: DiffRow[] = [
      { source: 'plan', project: 'koine', location: 'p.md:3', subject: 'p.md', field: '前提', inferred: ['DD-1', 'a;b'], class: 'b', task: 'koine/0.3/C00/T00', note: 'x\ty' },
      { source: 'scope', project: 'krepi', location: 'q.md:1', subject: '-', field: '状态', inferred: [], value: ['已实例化'], class: 'a', note: '' },
    ];
    const tsv = diffListTsv(rows);
    expect(tsv.split('\n')[0]).toBe(DIFF_LIST_COLUMNS.join('\t'));
    expect(tsv.split('\n')[1]).toBe('plan\tkoine\tp.md:3\tp.md\t前提\tDD-1;a\\;b\t-\tb\tkoine/0.3/C00/T00\tx\\ty');
    const { table, problems } = readTsv(tsv, undefined, new Set(['inferred', 'value']));
    expect(problems).toEqual([]);
    expect(table.rows).toHaveLength(2);
    expect(tsv.split('\n')[2]).toBe('scope\tkrepi\tq.md:1\t\\-\t状态\t-\t已实例化\ta\t-\t-');
    expect(diffListCounts(rows)).toEqual(['rows 2: a 1, b 1, c 0', 'by source:', '  plan       a 0, b 1, c 0, total 1', '  scope      a 1, b 0, c 0, total 1',
      'by project:', '  koine      a 0, b 1, c 0, total 1', '  krepi      a 1, b 0, c 0, total 1']);
  });
});

describe('npm run sync -- --diff-list (no 82, 84)', () => {
  it('writes the list of the commit read and leaves the bundle as it is; a file in no directory is a usage error', { timeout: 120_000 }, async () => {
    const tmp = tempDir('diff-list');
    const path = `${H}/kalyx/2026-11-20-f00-t00-batch1.md`;
    const record = '---\nkind: batch\ndate: 2026-11-20\ntask: kalyx/0.2/F00/T00\nbatch: 1\n---\n\n本批勾选：D1\n\n# 批次记录：kalyx/0.2/F00/T00 批 1\n';
    const spies = (['log', 'warn', 'error'] as const).map(m => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      const repo = join(tmp.dir, 'koine'), repos = join(tmp.dir, 'repos');
      const rev = sampleRepo(repo, { [path]: record });
      mkdirSync(repos);
      symlinkSync(repo, join(repos, BUILD), 'dir');
      const env = { ...process.env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' };
      const run = (out: string, more: string[] = []) => sync(['--ref', `${BUILD}=${rev}`, '--out', join(tmp.dir, out, 'data'), ...more], env);
      const plain = await run('a');
      const list = join(tmp.dir, 'list.tsv');
      expect(await run('b', ['--diff-list', list])).toBe(plain);
      const core = (x: string) => {
        const c = JSON.parse(readFileSync(join(tmp.dir, x, 'data', 'core.json'), 'utf8')) as Record<string, unknown>;
        return [c.entities, c.edges, c.diagnostics];
      };
      expect(core('b')).toEqual(core('a'));
      const { table, problems } = readTsv(readFileSync(list, 'utf8'), undefined, new Set(['inferred', 'value']));
      expect(problems).toEqual([]);
      expect(table.header).toEqual([...DIFF_LIST_COLUMNS]);
      // The record ticks D1 in its text only: it gives no row, its front matter being all that is read of it.
      expect(table.rows.map(r => r.fields).filter(f => f[3] === path || !['plan', 'scope'].includes(f[0]))).toEqual([]);
      expect(spies[0].mock.calls.map(c => String(c[0])).some(l => l.includes(`diff list (koine/0.3/A02/T00 D3) of casxi-build ${rev.slice(0, 7)} → ${list}:`))).toBe(true);
      expect(await run('c', ['--diff-list', join(tmp.dir, 'none', 'list.tsv')])).toBe(2);
      expect(String(spies[2].mock.calls.at(-1)?.[0])).toMatch(/--diff-list .*: not a file in a directory that exists/);
    } finally {
      for (const s of spies) s.mockRestore();
      tmp.remove();
    }
  });
});

// koine's active slots by line (TS-17, koine's reading in the task-scoping reading table): one slot
// per line, and a task's line is the 线 cell of its 推进队列 row. koine 0.3 writes three lines there
// (A1, A2, G/C), two of them for the A stream; 0.1 and 0.2 write A and G/C, which is also the line
// the stream letter gives where the queue has no such column. The stage plans and status pages are
// invented; they are read by sources/plans-stage.ts and sources/status.ts, and the join computes the
// slots and cross-checks 下一步 (active-slot-mismatch). Other projects keep TS-17's first three.

import { describe, expect, it } from 'vitest';
import type { Entity, Project, Task, Version } from '../../shared/model.ts';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { join, type JoinInput } from '../../extractor/join.ts';
import { parseStagePlan } from '../../extractor/sources/plans-stage.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';

// ---------------------------------------------------------------------------------------------
// Stage plans

interface Row { id: string; line?: string; deps?: string }

const TABLE = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |';

/** A stage plan: milestones from the task ids, a task table per milestone, the queue in row order. */
function plan(project: string, stage: string, rows: Row[], opts: { lineColumn?: boolean; reserved?: string } = {}): string {
  const lineColumn = opts.lineColumn ?? true;
  const ms = [...new Set(rows.map(r => r.id.split('/').slice(0, 3).join('/')))];
  const out = [`# ${project} ${stage}`, '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', ...ms.map(m => `| ${m} | 成果 | 全部完成 |`), ''];
  for (const m of ms) {
    out.push(`## ${m} 任务`, '', TABLE);
    for (const r of rows.filter(x => x.id.startsWith(`${m}/`))) out.push(`| ${r.id} | 交付 | ${r.deps ? `\`${r.deps}\`` : '—'} | D1：做 | — | M |`);
    out.push('');
  }
  if (opts.reserved) out.push(`**SR：预留任务的规则**（适用 \`${opts.reserved}\`）`, '');
  out.push('## 推进队列', '', lineColumn ? '| 位次 | Task ID | 线 | 目标 |' : '| 位次 | Task ID | 目标 |', lineColumn ? '| --- | --- | --- | --- |' : '| --- | --- | --- |');
  rows.forEach((r, i) => out.push(lineColumn ? `| ${i + 1} | \`${r.id}\` | ${r.line ?? '—'} | 目标 ${i + 1} |` : `| ${i + 1} | \`${r.id}\` | 目标 ${i + 1} |`));
  return `${out.join('\n')}\n`;
}

// koine 0.3: the data line A1, the ledger line A2 and the G/C line; A04/T00 is the reserved row.
const G0 = 'koine/0.3/G00/T00', G1 = 'koine/0.3/G00/T01', D0 = 'koine/0.3/A00/T00', D1 = 'koine/0.3/A00/T01';
const L0 = 'koine/0.3/A05/T00', L1 = 'koine/0.3/A05/T01', R = 'koine/0.3/A04/T00';
const THREE: Row[] = [
  { id: G0, line: 'G/C' }, { id: D0, line: 'A1' }, { id: G1, line: 'G/C' }, { id: D1, line: 'A1', deps: D0 },
  { id: L0, line: 'A2' }, { id: L1, line: 'A2', deps: L0 }, { id: R, line: 'A1' },
];

// ---------------------------------------------------------------------------------------------
// Status pages

const REGISTER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |';

/** A status page: task rows (PLANNED unless given), 下一步 items as written, OPEN findings naming tasks. */
function page(project: string, stage: string, ids: string[], work: Record<string, string>, next: string[], open: Record<string, string> = {}): string {
  return [
    `# ${project} ${stage}`, '', '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
    ...ids.map(id => `| ${id} | ${work[id] ?? 'PLANNED'} | NOT RUN | 说明 |`), '',
    '## 下一步', '', '按推进队列投影。', '', ...next.map((n, i) => `${i + 1}. ${n}`), '',
    '## 发现登记', '', REGISTER, ...Object.entries(open).map(([f, t]) => `| ${f} | 2026-12-03 | OPEN | 计划变更 | （中）发现 | 归预留行 | \`${t}\` |`), '',
    '### 已处置', '', REGISTER, '',
  ].join('\n');
}

/** A 下一步 item: `<id>`（<注>）：<本批判据>；剩余预算 M，≤3 批，用 0。 */
const item = (id: string, note: string) => `\`${id}\`（${note}）：本批判据待开工记录；剩余预算 M，≤3 批，用 0。`;

// ---------------------------------------------------------------------------------------------
// The join

function run(project: 'koine' | 'krepi', stage: string, planText: string, pageText: string) {
  const ctx = parseCtx(SHA);
  const p = parseStagePlan(planText, `plans/${project}-${stage}.md`, ctx)!;
  const sp = parseStatusPage(pageText, sourceRef('casxi-build', SHA, `progress/projects/${project}-${stage}.md`));
  const version: Version = {
    id: `${project}@${stage}`, kind: 'version', title: `${project} ${stage}`, project, version: stage, order: 0, phase: 'active', instantiated: true,
    checkpoints: [], milestones: p.milestones.map(m => m.id), scopeItems: [], stages: [], src: ctx.src(`plans/${project}.md`, 1),
  };
  const proj = {
    id: project, kind: 'project', title: project, project, displayName: project, role: '', state: 'active', versions: [version.id],
    currentVersion: version.id, repo: { owner: 'casxi-lab', name: project },
  } as Project;
  const empty = { entities: [], edges: [], diagnostics: [] };
  const input: JoinInput = {
    generatedAt: '2026-12-03T10:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: SHA, ref: 'origin/main', url: '' }],
    plans: { entities: [proj, version, ...p.milestones, ...p.tasks] as Entity[], edges: p.edges, diagnostics: [] },
    status: {
      entities: sp.findings, edges: [], diagnostics: [], status: Object.fromEntries(sp.status), archived: {}, next: {}, nextItems: sp.next,
      active: [], checkpoints: {}, pages: [sp.page], projects: [], stages: [],
    },
    adrs: { ...empty, adrs: [] },
    records: empty,
    docs: { part: empty, shards: {}, backlinks: {}, searchDocs: [] },
    components: { part: empty, events: [], repos: [] },
    timeline: { timeline: { commits: [], events: [], burnup: {} }, part: empty, statusHistory: {}, pathTimes: {}, registerTimes: {} },
    diagnostics: [],
  };
  const out = join(input);
  const tasks = out.core.entities.filter((e): e is Task => e.kind === 'task');
  return {
    parsed: p,
    computed: tasks.filter(t => t.activeComputed).map(t => t.id),
    mismatches: out.core.diagnostics.filter(d => d.code === 'active-slot-mismatch').map(d => d.message),
    errors: [...p.diagnostics, ...sp.diagnostics].filter(d => d.level === 'error').map(d => `${d.code}: ${d.message}`),
  };
}

const ids = (rows: Row[]) => rows.map(r => r.id);
const koine03 = (work: Record<string, string>, next: string[], open: Record<string, string> = {}) =>
  run('koine', '0.3', plan('koine', '0.3', THREE, { reserved: R }), page('koine', '0.3', ids(THREE), work, next, open));

// ---------------------------------------------------------------------------------------------

describe('koine lines from the 线 column of the queue', () => {
  it('reads each task\'s line from its queue row', () => {
    const { parsed, errors } = koine03({}, []);
    expect(errors).toEqual([]);
    expect(parsed.tasks.map(t => [t.id, t.queue, t.queueLine])).toEqual([
      [G0, 1, 'G/C'], [G1, 3, 'G/C'], [D0, 2, 'A1'], [D1, 4, 'A1'], [L0, 5, 'A2'], [L1, 6, 'A2'], [R, 7, 'A1'],
    ]);
  });

  it('three lines: the data and ledger lines each have a slot, one of them not yet started', () => {
    const work = { [D0]: 'IN PROGRESS' };
    const next = [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，已开工'), item(L0, '台账线，活动，未开工')];
    const r = koine03(work, next);
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([D0, L0, G0].sort());
  });

  it('three lines: neither A line started', () => {
    const next = [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，未开工'), item(L0, '台账线，活动，未开工')];
    const r = koine03({}, next);
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([D0, L0, G0].sort());
  });

  it('a 下一步 that lists one A line only is reported for the other', () => {
    const r = koine03({ [D0]: 'IN PROGRESS' }, [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，已开工')]);
    expect(r.mismatches).toEqual([`${L0}: TS-17 over the queue gives an active slot, but 下一步 does not list it`]);
  });

  it('the runnable reserved row takes the data line\'s slot; the ledger line keeps its own', () => {
    const next = [item(G0, 'G/C 线，活动，未开工'), item(R, '数据线，活动，未开工'), item(L0, '台账线，活动，未开工')];
    const r = koine03({}, next, { 'DD-01': R });
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([R, L0, G0].sort());
    // Idle (no OPEN row names it): the data line's first item takes the slot.
    const idle = koine03({}, [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，未开工'), item(L0, '台账线，活动，未开工')]);
    expect(idle.mismatches).toEqual([]);
    expect(idle.computed.sort()).toEqual([D0, L0, G0].sort());
  });
});

describe('readings that stay as they were', () => {
  // koine 0.1 and 0.2: the 线 column writes A and G/C, the lines the stream letter gives.
  const TWO: Row[] = [
    { id: 'koine/0.2/G00/T00', line: 'G/C' }, { id: 'koine/0.2/A00/T00', line: 'A' }, { id: 'koine/0.2/A00/T01', line: 'A' },
    { id: 'koine/0.2/G00/T01', line: 'G/C' }, { id: 'koine/0.2/A01/T00', line: 'A' },
  ];

  it('koine 0.2: one A slot and one G/C slot', () => {
    for (const lineColumn of [true, false]) {
      const next = [item('koine/0.2/G00/T00', 'G/C 线，活动，未开工'), item('koine/0.2/A00/T00', 'A 线，活动，已开工')];
      const r = run('koine', '0.2', plan('koine', '0.2', TWO, { lineColumn }), page('koine', '0.2', ids(TWO), { 'koine/0.2/A00/T00': 'IN PROGRESS' }, next));
      expect(r.errors).toEqual([]);
      expect(r.computed.sort()).toEqual(['koine/0.2/A00/T00', 'koine/0.2/G00/T00']);
      expect(r.mismatches).toEqual([]);
    }
  });

  it('a koine queue without the column: the two A streams share the A line', () => {
    const next = [item(G0, 'G/C 线，活动，未开工'), item(D0, 'A 线，活动，已开工'), item(L0, 'A 线，活动，未开工')];
    const r = run('koine', '0.3', plan('koine', '0.3', THREE, { lineColumn: false, reserved: R }), page('koine', '0.3', ids(THREE), { [D0]: 'IN PROGRESS' }, next));
    expect(r.computed.sort()).toEqual([D0, G0].sort());
    expect(r.mismatches).toEqual([`${L0}: 下一步 says in an active slot, TS-17 over the queue gives not active`]);
  });

  it('krepi: the first three runnable tasks of the queue, lines or not', () => {
    const T = (n: number) => `krepi/0.1/F00/T0${n}`;
    const rows: Row[] = [{ id: T(0), line: 'X' }, { id: T(1), line: 'X' }, { id: T(2), line: 'Y' }, { id: T(3), line: 'Y' }];
    const next = [T(0), T(1), T(2)].map(id => item(id, '活动，未开工'));
    for (const lineColumn of [true, false]) {
      const r = run('krepi', '0.1', plan('krepi', '0.1', rows, { lineColumn }), page('krepi', '0.1', ids(rows), {}, next));
      expect(r.computed.sort()).toEqual([T(0), T(1), T(2)]);
      expect(r.mismatches).toEqual([]);
    }
  });
});

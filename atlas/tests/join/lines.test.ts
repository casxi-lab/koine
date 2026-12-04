// koine's active slots by line (TS-17, koine's reading in the task-scoping reading table): one slot
// per line, and a task's line is the 线 cell of its 推进队列 row. koine 0.3 writes three lines there
// (A1, A2, G/C), two of them for the A stream; 0.1 and 0.2 write A and G/C, which is also the line
// the stream letter gives where the queue has no such column. koine 0.3 also has the flex line
// (ADR-0077): one more slot, for the first runnable item of the queue that holds no line's slot. The
// stage plans and status pages are invented (koine 0.3's queue copies the real one); they are read by
// sources/plans-stage.ts and sources/status.ts, and the join computes the slots and cross-checks
// 下一步 (active-slot-mismatch). Other projects keep TS-17's first three.

import { describe, expect, it } from 'vitest';
import type { Entity, Project, Task, Version } from '../../shared/model.ts';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { join, type JoinInput } from '../../extractor/join.ts';
import { parseStagePlan } from '../../extractor/sources/plans-stage.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';

// ---------------------------------------------------------------------------------------------
// Stage plans

interface Row { id: string; line?: string; deps?: string | string[] }

const TABLE = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |';

/** A stage plan: milestones from the task ids, a task table per milestone, the queue in row order. */
function plan(project: string, stage: string, rows: Row[], opts: { lineColumn?: boolean; reserved?: string } = {}): string {
  const lineColumn = opts.lineColumn ?? true;
  const ms = [...new Set(rows.map(r => r.id.split('/').slice(0, 3).join('/')))];
  const out = [`# ${project} ${stage}`, '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', ...ms.map(m => `| ${m} | 成果 | 全部完成 |`), ''];
  for (const m of ms) {
    out.push(`## ${m} 任务`, '', TABLE);
    for (const r of rows.filter(x => x.id.startsWith(`${m}/`))) {
      const deps = r.deps === undefined ? [] : typeof r.deps === 'string' ? [r.deps] : r.deps;
      out.push(`| ${r.id} | 交付 | ${deps.length ? deps.map(d => `\`${d}\``).join('、') : '—'} | D1：做 | — | M |`);
    }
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

/** A status page: task rows (PLANNED unless given, with a note), 下一步 items as written, OPEN findings naming tasks. */
function page(
  project: string, stage: string, ids: string[], work: Record<string, string>, next: string[], open: Record<string, string> = {},
  notes: Record<string, string> = {},
): string {
  return [
    `# ${project} ${stage}`, '', '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
    ...ids.map(id => `| ${id} | ${work[id] ?? 'PLANNED'} | ${work[id] === 'COMPLETE' ? 'PASS' : 'NOT RUN'} | ${notes[id] ?? '说明'} |`), '',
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

  // koine 0.3 also has the flex line (ADR-0077): in these cases it takes G1 (3rd), or D0 (2nd) when
  // the reserved row holds the data line; the flex line itself is tested below.
  const FLEX = '灵活线，活动，未开工';

  it('three lines: the data and ledger lines each have a slot, one of them not yet started', () => {
    const work = { [D0]: 'IN PROGRESS' };
    const next = [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，已开工'), item(L0, '台账线，活动，未开工'), item(G1, FLEX)];
    const r = koine03(work, next);
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([D0, L0, G0, G1].sort());
  });

  it('three lines: neither A line started', () => {
    const next = [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，未开工'), item(L0, '台账线，活动，未开工'), item(G1, FLEX)];
    const r = koine03({}, next);
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([D0, L0, G0, G1].sort());
  });

  it('a 下一步 that lists one A line only is reported for the other', () => {
    const r = koine03({ [D0]: 'IN PROGRESS' }, [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，已开工'), item(G1, FLEX)]);
    expect(r.mismatches).toEqual([`${L0}: TS-17 over the queue gives an active slot, but 下一步 does not list it`]);
  });

  it('the runnable reserved row takes the data line\'s slot; the ledger line keeps its own', () => {
    const next = [item(G0, 'G/C 线，活动，未开工'), item(R, '数据线，活动，未开工'), item(L0, '台账线，活动，未开工'), item(D0, FLEX)];
    const r = koine03({}, next, { 'DD-01': R });
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([R, L0, G0, D0].sort());
    // Idle (no OPEN row names it): the data line's first item takes the slot.
    const idle = koine03({}, [item(G0, 'G/C 线，活动，未开工'), item(D0, '数据线，活动，未开工'), item(L0, '台账线，活动，未开工'), item(G1, FLEX)]);
    expect(idle.mismatches).toEqual([]);
    expect(idle.computed.sort()).toEqual([D0, L0, G0, G1].sort());
  });
});

// koine 0.3's 推进队列 as plans/koine-0.3.md writes it at koine db5c805c: each task with its 线 cell
// and its 验收依赖, in queue order; A04/T00 is the reserved row (SR).
const K = (s: string) => `koine/0.3/${s}`;
const C00_DEPS = 'A00/T02 A01/T01 A01/T02 A02/T00', C01_DEPS = 'A01/T01 A01/T02 A03/T01 A05/T01 A05/T02';
const Q03: Row[] = ([
  ['G00/T00', 'G/C', ''], ['A00/T00', 'A1', ''], ['G00/T05', 'G/C', ''], ['A00/T01', 'A1', 'A00/T00'],
  ['G00/T01', 'G/C', 'G00/T00 G00/T05'], ['A01/T00', 'A1', 'A00/T00 G00/T00'], ['A05/T00', 'A2', 'G00/T00 G00/T05'],
  ['G00/T02', 'G/C', 'G00/T00'], ['A00/T02', 'A1', 'A00/T01 A01/T00 G00/T00 G00/T01 G00/T02'],
  ['G00/T03', 'G/C', 'G00/T00 G00/T05'], ['A05/T01', 'A2', 'A05/T00 A00/T01 G00/T01'],
  ['A05/T02', 'A2', 'A05/T00 A01/T00 G00/T03'], ['A03/T01', 'A2', 'A05/T00 G00/T03'], ['G00/T04', 'G/C', 'G00/T01'],
  ['G01/T00', 'G/C', ''], ['A01/T01', 'A1', 'A01/T00'], ['A01/T02', 'A1', 'A01/T00 G00/T05'], ['C01/T00', 'G/C', C01_DEPS],
  ['A01/T03', 'A1', 'A01/T00 A01/T01 A01/T02'], ['A02/T00', 'A1', 'A00/T00 A01/T00 G00/T01 G00/T02'],
  ['C00/T00', 'G/C', C00_DEPS], ['C00/T01', 'G/C', C00_DEPS], ['C00/T02', 'G/C', C00_DEPS], ['C00/T03', 'G/C', C00_DEPS],
  ['C00/T04', 'G/C', C00_DEPS], ['C01/T01', 'G/C', C01_DEPS], ['C01/T02', 'G/C', C01_DEPS], ['C01/T03', 'G/C', C01_DEPS],
  ['C01/T04', 'G/C', C01_DEPS], ['A03/T00', 'A2', 'A00/T02 A02/T00 G00/T04 A05/T00 A05/T01'],
  ['A02/T01', 'A1', 'C00/T00 C00/T01 C00/T02 C00/T03 C00/T04 C01/T00 C01/T01 C01/T02 C01/T03 C01/T04'],
  ['A04/T00', 'A1', ''],
] as const).map(([id, line, deps]) => ({ id: K(id), line, ...(deps ? { deps: deps.split(' ').map(K) } : {}) }));

const q03 = (work: Record<string, string>, next: string[], open: Record<string, string> = {}, notes: Record<string, string> = {}) =>
  run('koine', '0.3', plan('koine', '0.3', Q03, { reserved: K('A04/T00') }), page('koine', '0.3', ids(Q03), work, next, open, notes));
const done = (...xs: string[]) => Object.fromEntries(xs.map(x => [K(x), 'COMPLETE']));
const WAITS = 'ADR 送审，纯等待负责人决定';

describe('the flex line of koine 0.3 (ADR-0077 decisions 2, 3 and 5)', () => {
  it('now: the reserved row holds the data line, the flex line takes A00/T00 (2nd)', () => {
    const next = [item(K('G00/T00'), 'G/C 线，活动，未开工'), item(K('A04/T00'), '数据线，活动，已开工'), item(K('A00/T00'), '灵活线，活动，未开工')];
    const r = q03({ [K('A04/T00')]: 'IN PROGRESS' }, next, { 'DD-185': K('A04/T00') });
    expect([r.errors, r.parsed.tasks.length]).toEqual([[], 32]);
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([K('A00/T00'), K('A04/T00'), K('G00/T00')]);
  });

  it('the reserved row idle: the data line takes A00/T00, started or not, the flex line G00/T05 (3rd)', () => {
    for (const started of [false, true]) {
      const next = [
        item(K('G00/T00'), 'G/C 线，活动，未开工'), item(K('A00/T00'), `数据线，活动，${started ? '已开工' : '未开工'}`), item(K('G00/T05'), '灵活线，活动，未开工'),
      ];
      const r = q03(started ? { [K('A00/T00')]: 'IN PROGRESS' } : {}, next, {}, { [K('A04/T00')]: '预留，已处置 2 项' });
      expect(r.mismatches).toEqual([]);
      expect(r.computed.sort()).toEqual([K('A00/T00'), K('G00/T00'), K('G00/T05')]);
    }
  });

  it('G00/T00 waits purely on the owner: passed over, the G/C line takes G00/T05, the flex line G01/T00 (15th)', () => {
    for (const g01 of ['PLANNED', 'IN PROGRESS']) {
      const work = { [K('G00/T00')]: 'IN PROGRESS', [K('G00/T05')]: 'IN PROGRESS', [K('A00/T00')]: 'IN PROGRESS', [K('G01/T00')]: g01 };
      const next = [
        item(K('G00/T00'), 'G/C 线，纯等待负责人决定'), item(K('G00/T05'), 'G/C 线，活动，已开工'), item(K('A00/T00'), '数据线，活动，已开工'),
        item(K('G01/T00'), `灵活线，活动，${g01 === 'PLANNED' ? '未开工' : '已开工'}`),
      ];
      const r = q03(work, next, {}, { [K('G00/T00')]: WAITS });
      expect(r.mismatches).toEqual([]);
      expect(r.computed.sort()).toEqual([K('A00/T00'), K('G00/T00'), K('G00/T05'), K('G01/T00')]);
    }
  });

  it('another finding for the reserved row: A00/T00 goes on in the flex line, G01/T00 yields, and comes back once the row is idle', () => {
    const work = { [K('G00/T00')]: 'IN PROGRESS', [K('G00/T05')]: 'IN PROGRESS', [K('A00/T00')]: 'IN PROGRESS', [K('G01/T00')]: 'BLOCKED' };
    const notes = { [K('G00/T00')]: WAITS, [K('G01/T00')]: '不在活动位，按 TS-18 记 BLOCKED，解除条件“预留行处置 DD-186”' };
    const head = [item(K('G00/T00'), 'G/C 线，纯等待负责人决定'), item(K('G00/T05'), 'G/C 线，活动，已开工')];
    // The finding is open: the data line goes to the reserved row; G01/T00, after its batch, is in no slot.
    const open = q03(work, [...head, item(K('A04/T00'), '数据线，活动，未开工'), item(K('A00/T00'), '灵活线，活动，已开工')], { 'DD-186': K('A04/T00') }, notes);
    expect(open.mismatches).toEqual([]);
    expect(open.computed.sort()).toEqual([K('A00/T00'), K('A04/T00'), K('G00/T00'), K('G00/T05')]);
    // The row handled it: A00/T00 is back on the data line, and the flex line takes G01/T00 though it is BLOCKED (TS-18).
    const idle = q03(work, [...head, item(K('A00/T00'), '数据线，活动，已开工'), item(K('G01/T00'), '灵活线，活动，已开工')], {}, notes);
    expect(idle.mismatches).toEqual([]);
    expect(idle.computed.sort()).toEqual([K('A00/T00'), K('G00/T00'), K('G00/T05'), K('G01/T00')]);
  });

  it('two decision tasks waiting on the owner: only the first is passed over, the second holds its line\'s slot', () => {
    const next = (first: string) => [
      item(K('G00/T00'), `G/C 线，${first}`), item(K('G00/T05'), 'G/C 线，活动，已开工'), item(K('A00/T00'), '数据线，活动，已开工'), item(K('G01/T00'), '灵活线，活动，未开工'),
    ];
    const work = { [K('G00/T00')]: 'IN PROGRESS', [K('G00/T05')]: 'IN PROGRESS', [K('A00/T00')]: 'IN PROGRESS' };
    for (const first of ['纯等待负责人决定', '决定后收尾']) {
      const note = first === '决定后收尾' ? '负责人已决定，决定后收尾' : WAITS;
      const r = q03(work, next(first), {}, { [K('G00/T00')]: note, [K('G00/T05')]: 'ADR 送审，等负责人决定' });
      expect(r.mismatches).toEqual([]);
      expect(r.computed.sort()).toEqual([K('A00/T00'), K('G00/T00'), K('G00/T05'), K('G01/T00')]);
    }
    // The first closed: the second is now the one passed over; G00/T02 (8th) takes the G/C line.
    const after = q03(
      { ...work, ...done('G00/T00') },
      [item(K('G00/T05'), 'G/C 线，纯等待负责人决定'), item(K('G00/T02'), 'G/C 线，活动，未开工'), item(K('A00/T00'), '数据线，活动，已开工'), item(K('G01/T00'), '灵活线，活动，未开工')],
      {}, { [K('G00/T05')]: WAITS },
    );
    expect(after.mismatches).toEqual([]);
    expect(after.computed.sort()).toEqual([K('A00/T00'), K('G00/T02'), K('G00/T05'), K('G01/T00')]);
  });

  it('queue rule 5: A00/T02 takes the data line, the flex line G00/T04 (14th); A01/T01 yields, and the flex line takes it on', () => {
    const closed = done('G00/T00', 'G00/T05', 'G00/T01', 'G00/T02', 'A00/T00', 'A00/T01', 'A01/T00');
    const notes = { [K('A01/T01')]: '为推进队列排序第 5 条让出活动位，按 TS-18 记 BLOCKED，解除条件“koine/0.3/A00/T02 关闭”' };
    const lines = [item(K('G00/T03'), 'G/C 线，活动，未开工'), item(K('A00/T02'), '数据线，活动，未开工'), item(K('A05/T00'), '台账线，活动，未开工')];
    const r = q03({ ...closed, [K('A01/T01')]: 'BLOCKED' }, [...lines, item(K('G00/T04'), '灵活线，活动，未开工')], {}, notes);
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([K('A00/T02'), K('A05/T00'), K('G00/T03'), K('G00/T04')]);
    // G00/T04 and G01/T00 closed: the first runnable item outside the lines' slots is A01/T01 (16th), BLOCKED only by TS-18.
    const on = q03({ ...closed, ...done('G00/T04', 'G01/T00'), [K('A01/T01')]: 'BLOCKED' }, [...lines, item(K('A01/T01'), '灵活线，活动，已开工')], {}, notes);
    expect(on.mismatches).toEqual([]);
    expect(on.computed.sort()).toEqual([K('A00/T02'), K('A01/T01'), K('A05/T00'), K('G00/T03')]);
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

  it('koine 0.3: a 线 cell of — takes the stream letter\'s line, an unknown value is a line of its own', () => {
    // Nothing is runnable beyond the lines' slots, so the flex line has nothing to add here.
    const rows: Row[] = [
      { id: G0, line: 'G/C' }, { id: D0, line: '—' }, { id: G1, line: '—', deps: G0 }, { id: D1, line: 'A3' },
      { id: L0, line: 'A2' }, { id: L1, line: 'A2', deps: L0 }, { id: R, line: 'A1' },
    ];
    const next = [item(G0, 'G/C 线，活动，未开工'), item(D0, 'A 线，活动，未开工'), item(D1, 'A3 线，活动，未开工'), item(L0, '台账线，活动，未开工')];
    const r = run('koine', '0.3', plan('koine', '0.3', rows, { reserved: R }), page('koine', '0.3', ids(rows), {}, next));
    expect(r.parsed.tasks.map(t => [t.id, t.queueLine])).toEqual([[G0, 'G/C'], [G1, undefined], [D0, undefined], [D1, 'A3'], [L0, 'A2'], [L1, 'A2'], [R, 'A1']]);
    expect(r.mismatches).toEqual([]);
    expect(r.computed.sort()).toEqual([D0, D1, L0, G0].sort());
  });
});

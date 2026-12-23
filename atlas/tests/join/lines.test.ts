// Active slots by N (TS-17; ADR-0079 decisions 2 and 3; DD-190 of koine/0.3/A04/T00), which replace
// koine's lines (this file tested the lines before; the batch records of koine/0.3/A04/T00 list it).
// Every project's active slots are the first N runnable items of its 推进队列, N being the one row of
// the table in the `## 活动位数` section of its stage status page (T54), else 3. koine adds its
// reading: a runnable reserved row takes a slot ahead of the queue, and one decision task whose
// status note says 纯等待负责人决定 or 决定后收尾 is listed without a slot; in the other projects a task
// waiting on the owner holds its slot. The stage plans and status pages are invented (koine 0.3's
// queue copies the one of plans/koine-0.3.md at koine b5951c82, its 线 column included); they are
// read by sources/plans-stage.ts and sources/status.ts, and the join computes the slots and
// cross-checks 下一步 (active-slot-mismatch).

import { describe, expect, it } from 'vitest';
import type { Entity, Project, ProjectId, Task, Version } from '../../shared/model.ts';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { join, type JoinInput } from '../../extractor/join.ts';
import { parseStagePlan } from '../../extractor/sources/plans-stage.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';
import { pageSlots } from '../../extractor/old-reading/slots.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';

// ---------------------------------------------------------------------------------------------
// Stage plans

interface Row { id: string; line?: string; deps?: string | string[] }

const TABLE = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |';

/** A stage plan: milestones from the task ids, a task table per milestone, the queue in row order. */
function plan(project: string, stage: string, rows: Row[], opts: { lineColumn?: boolean; reserved?: string } = {}): string {
  const lineColumn = opts.lineColumn ?? false;
  const ms = [...new Set(rows.map(r => r.id.split('/').slice(0, 3).join('/')))];
  const out = [`# ${project} ${stage}`, '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', ...ms.map(m => `| ${m} | 成果 | 全部完成 |`), ''];
  for (const m of ms) {
    out.push(`## ${m} 任务`, '', TABLE);
    for (const r of rows.filter(x => x.id.startsWith(`${m}/`))) {
      const deps = r.deps === undefined ? [] : typeof r.deps === 'string' ? [r.deps] : r.deps;
      out.push(`| ${r.id} | 交付 | ${deps.length ? deps.map(d => `\`${d}\``).join('、') : '—'} | D1：做 | — | M，≤3 PR |`);
    }
    out.push('');
  }
  // The 线 column is of before the migration (no 预留 column beside it), the 预留 column of after it (T04).
  const column = opts.reserved ? { name: '预留', of: (r: Row) => (r.id === opts.reserved ? '是' : '—') } : lineColumn ? { name: '线', of: (r: Row) => r.line ?? '—' } : undefined;
  out.push('## 推进队列', '', column ? `| 位次 | Task ID | ${column.name} | 目标 |` : '| 位次 | Task ID | 目标 |', column ? '| --- | --- | --- | --- |' : '| --- | --- | --- |');
  rows.forEach((r, i) => out.push(`| ${i + 1} | \`${r.id}\` | ${column ? `${column.of(r)} | ` : ''}目标 ${i + 1} |`));
  return `${out.join('\n')}\n`;
}

// ---------------------------------------------------------------------------------------------
// Status pages

const REGISTER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |';

/** The `## 活动位数` section (T54): one row, or the lines given as they are. */
const slotSection = (slots: number | string) => [
  '## 活动位数', '',
  ...(typeof slots === 'number' ? ['| 活动位数 | 决定 | 日期 |', '| --- | --- | --- |', `| ${slots} | — | 2026-12-04 |`] : [slots]), '',
];

interface PageOpts {
  open?: Record<string, string>;
  notes?: Record<string, string>;
  /** The 活动位数 section: a number for one row, a string for the section's body as written; none when absent. */
  slots?: number | string;
}

/** A status page: task rows (PLANNED unless given, with a note), the 活动位数 section, 下一步 as written, OPEN findings naming tasks. */
function page(project: string, stage: string, ids: string[], work: Record<string, string>, next: string[], opts: PageOpts = {}): string {
  return [
    `# ${project} ${stage}`, '', '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
    ...ids.map(id => `| ${id} | ${work[id] ?? 'PLANNED'} | ${work[id] === 'COMPLETE' ? 'PASS' : 'NOT RUN'} | ${opts.notes?.[id] ?? '说明'} |`), '',
    ...(opts.slots !== undefined ? slotSection(opts.slots) : []),
    '## 下一步', '', '按推进队列投影。', '', ...next.map((n, i) => `${i + 1}. ${n}`), '',
    '## 发现登记', '', REGISTER, ...Object.entries(opts.open ?? {}).map(([f, t]) => `| ${f} | 2026-12-04 | OPEN | 计划变更 | （中）发现 | 归预留行 | \`${t}\` |`), '',
    '### 已处置', '', REGISTER, '',
  ].join('\n');
}

/** A 下一步 item: `<id>`（<注>）：<本批判据>；剩余预算 M，≤3 批，用 0。 */
const item = (id: string, note: string) => `\`${id}\`（${note}）：本批判据待开工记录；剩余预算 M，≤3 批，用 0。`;

// ---------------------------------------------------------------------------------------------
// The join

function run(project: ProjectId, stage: string, planText: string, pageText: string, ledgerSlots?: JoinInput['ledgerSlots']) {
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
    generatedAt: '2026-12-04T10:00:00-08:00',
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
    ...(ledgerSlots ? { ledgerSlots } : {}),
  };
  const out = join(input);
  const tasks = out.core.entities.filter((e): e is Task => e.kind === 'task');
  return {
    queueLines: p.tasks.filter(t => t.queueLine !== undefined).length,
    slots: sp.page.slots,
    /** The version's row of 活动位数 as written (T54; koine/0.3/A02/T00 no 31–33). */
    activeSlots: (out.core.entities.find(e => e.id === version.id) as Version | undefined)?.activeSlots,
    computed: tasks.filter(t => t.activeComputed).map(t => t.id).sort(),
    mismatches: out.core.diagnostics.filter(d => d.code === 'active-slot-mismatch').map(d => d.message),
    warnings: [...p.diagnostics, ...sp.diagnostics].filter(d => d.level !== 'info').map(d => `${d.code}: ${d.message}`),
  };
}

const ids = (rows: Row[]) => rows.map(r => r.id);
const sorted = (xs: string[]) => [...xs].sort();

// ---------------------------------------------------------------------------------------------
// A queue for each of the other four projects: the first task COMPLETE, the fourth waits on the
// third (a dependency not COMPLETE), so the runnable items are the 2nd, 3rd, 5th, 6th, 7th, 8th.

function queueOf(project: ProjectId, stage: string, stream: string) {
  const T = (n: number) => `${project}/${stage}/${stream}00/T0${n}`;
  const rows: Row[] = [0, 1, 2, 3, 4, 5, 6, 7].map(n => ({ id: T(n), ...(n === 3 ? { deps: T(2) } : {}) }));
  return { T, rows, runnable: [1, 2, 4, 5, 6, 7].map(T) };
}

/** 下一步 for the first `slots` runnable items, then up to two more outside the slots (ADR-0079 decision 3). */
function nextFor(runnable: string[], slots: number, started: string[] = []): string[] {
  const tag = (id: string) => (started.includes(id) ? '活动，已开工' : '活动，未开工');
  return [...runnable.slice(0, slots).map(id => item(id, tag(id))), ...runnable.slice(slots, slots + 2).map(id => item(id, '可执行，不在活动位'))];
}

function other(project: ProjectId, stage: string, stream: string, slots: number | undefined, opts: { work?: Record<string, string>; notes?: Record<string, string>; listed?: number } = {}) {
  const q = queueOf(project, stage, stream);
  const work = { [q.T(0)]: 'COMPLETE', ...(opts.work ?? {}) };
  const started = Object.entries(work).filter(([, w]) => w === 'IN PROGRESS').map(([id]) => id);
  const next = nextFor(q.runnable, opts.listed ?? slots ?? 3, started);
  return {
    q,
    r: run(project, stage, plan(project, stage, q.rows), page(project, stage, ids(q.rows), work, next, { ...(slots !== undefined ? { slots } : {}), notes: opts.notes ?? {} })),
  };
}

// ---------------------------------------------------------------------------------------------
// koine 0.3's 推进队列 at koine b5951c82: each task with its 线 cell and its 验收依赖, in queue order;
// A04/T00 is the reserved row (SR).

const K = (s: string) => `koine/0.3/${s}`;
const C00_DEPS = 'A00/T02 A01/T01 A01/T02 A02/T00', C01_DEPS = 'A01/T01 A01/T02 A03/T01 A05/T01 A05/T02';
const Q03: Row[] = ([
  ['G00/T00', 'G/C', ''], ['A00/T00', 'A1', ''], ['G00/T05', 'G/C', ''], ['A00/T01', 'A1', 'A00/T00'],
  ['G00/T01', 'G/C', 'G00/T00 G00/T05'], ['A01/T00', 'A1', 'A00/T00 G00/T00'], ['A05/T00', 'A2', 'G00/T00 G00/T05'],
  ['G00/T02', 'G/C', 'G00/T00'], ['A00/T02', 'A1', 'A00/T01 A01/T00 G00/T00 G00/T01 G00/T02'],
  ['G00/T03', 'G/C', 'G00/T00 G00/T05'], ['A05/T01', 'A2', 'A05/T00 A00/T01 G00/T01'],
  ['A05/T02', 'A2', 'A05/T00 A01/T00 G00/T03'], ['A03/T01', 'A2', 'A05/T00 G00/T03'], ['G00/T04', 'G/C', 'G00/T01'],
  ['G01/T00', 'G/C', ''], ['A01/T01', 'A1', 'A01/T00'], ['A01/T02', 'A1', 'A01/T00 G00/T05'], ['C00/T05', 'G/C', ''],
  ['C01/T00', 'G/C', `${C01_DEPS} C00/T05`], ['A01/T03', 'A1', 'A01/T00 A01/T01 A01/T02'],
  ['A02/T00', 'A1', 'A00/T00 A01/T00 G00/T01 G00/T02'],
  ['C00/T00', 'G/C', C00_DEPS], ['C00/T01', 'G/C', C00_DEPS], ['C00/T02', 'G/C', C00_DEPS], ['C00/T03', 'G/C', C00_DEPS],
  ['C00/T04', 'G/C', C00_DEPS], ['C01/T01', 'G/C', C01_DEPS], ['C01/T02', 'G/C', C01_DEPS], ['C01/T03', 'G/C', C01_DEPS],
  ['C01/T04', 'G/C', C01_DEPS], ['A03/T00', 'A2', 'A00/T02 A02/T00 G00/T04 A05/T00 A05/T01'],
  ['A02/T01', 'A1', 'C00/T00 C00/T01 C00/T02 C00/T03 C00/T04 C01/T00 C01/T01 C01/T02 C01/T03 C01/T04'],
  ['A04/T00', 'A1', ''],
] as const).map(([id, line, deps]) => ({ id: K(id), line, ...(deps ? { deps: deps.split(' ').map(K) } : {}) }));

const done = (...xs: string[]) => Object.fromEntries(xs.map(x => [K(x), 'COMPLETE']));
const WAITS = 'ADR 送审，纯等待负责人决定';
// koine 0.3 on main b5951c82: G00/T00, G00/T02 and G01/T00 COMPLETE; G00/T05 waits purely on the owner;
// A00/T00 started; the reserved row A04/T00 handles DD-190 and DD-192 (batch 3).
const NOW = {
  work: { ...done('G00/T00', 'G00/T02', 'G01/T00'), [K('G00/T05')]: 'IN PROGRESS', [K('A00/T00')]: 'IN PROGRESS', [K('A04/T00')]: 'IN PROGRESS' },
  notes: { [K('G00/T05')]: WAITS, [K('A04/T00')]: '预留，批 3 处置 DD-190、DD-192' },
  open: { 'DD-190': K('A04/T00'), 'DD-192': K('A04/T00') },
};
// G00/T05 decided and closed: G00/T01 (5th), A05/T00 (7th) and G00/T03 (10th) become runnable.
const DECIDED = { ...NOW, work: { ...NOW.work, ...done('G00/T05') }, notes: { [K('A04/T00')]: NOW.notes[K('A04/T00')] } };

function q03(state: { work: Record<string, string>; notes: Record<string, string>; open: Record<string, string> }, next: string[], slots?: number | string, columns: { lineColumn?: boolean; reserved?: string } = { reserved: K('A04/T00') }) {
  return run('koine', '0.3', plan('koine', '0.3', Q03, columns),
    page('koine', '0.3', ids(Q03), state.work, next, { open: state.open, notes: state.notes, ...(slots !== undefined ? { slots } : {}) }));
}

// ---------------------------------------------------------------------------------------------

describe('N from the 活动位数 section (T54)', () => {
  it('five projects, each its first N runnable items', () => {
    // krepi 4, kalyx 2, kosmo 5, kyto 1: the first N runnable items of each queue; 下一步 lists them and two more.
    for (const [project, stage, stream, n] of [['krepi', '0.1', 'F', 4], ['kalyx', '0.2', 'F', 2], ['kosmo', '0.1', 'F', 5], ['kyto', '0.1', 'E', 1]] as const) {
      const { q, r } = other(project, stage, stream, n);
      expect([project, r.slots, r.computed, r.mismatches, r.warnings]).toEqual([project, n, sorted(q.runnable.slice(0, n)), [], []]);
    }
    // koine 0.3, N = 4 as its page writes it, G00/T05 decided: the reserved row, then A00/T00, G00/T01 and A05/T00.
    const r = q03(DECIDED, [item(K('A04/T00'), '活动，已开工'), item(K('A00/T00'), '活动，已开工'), item(K('G00/T01'), '活动，未开工'), item(K('A05/T00'), '活动，未开工')], 4);
    expect([r.slots, r.computed, r.mismatches]).toEqual([4, sorted([K('A04/T00'), K('A00/T00'), K('G00/T01'), K('A05/T00')]), []]);
  });

  it('without the section: the initial value 3', () => {
    for (const [project, stage, stream] of [['krepi', '0.1', 'F'], ['kalyx', '0.2', 'F'], ['kosmo', '0.1', 'F'], ['kyto', '0.1', 'E']] as const) {
      const { q, r } = other(project, stage, stream, undefined);
      expect([project, r.slots, r.computed, r.mismatches, r.activeSlots]).toEqual([project, undefined, sorted(q.runnable.slice(0, 3)), [], undefined]);
    }
  });

  it('the row on the version: N, the decision that set it (none for —) and the day (koine/0.3/A02/T00 no 31–33)', () => {
    expect(other('krepi', '0.1', 'F', 4).r.activeSlots).toEqual({ count: 4, day: '2026-12-04' });
    const q = queueOf('kalyx', '0.2', 'F');
    // A decision number of a letter no row of the key table has, nor a project's founding row would (krino's F).
    const body = '| 活动位数 | 决定 | 日期 |\n| --- | --- | --- |\n| 2 | OD-Z12 | 2026-12-06 |';
    const r = run('kalyx', '0.2', plan('kalyx', '0.2', q.rows), page('kalyx', '0.2', ids(q.rows), { [q.T(0)]: 'COMPLETE' }, nextFor(q.runnable, 2), { slots: body }));
    expect([r.slots, r.activeSlots, r.mismatches]).toEqual([2, { count: 2, decision: 'OD-Z12', day: '2026-12-06' }, []]);
  });

  it('the owner changes N: 下一步 written for the old N is reported', () => {
    // krepi from 3 to 2: the third item listed as active is no longer in a slot.
    const { q, r } = other('krepi', '0.1', 'F', 2, { listed: 3 });
    expect(r.computed).toEqual(sorted(q.runnable.slice(0, 2)));
    expect(r.mismatches).toEqual([`${q.runnable[2]}: 下一步 says in an active slot, TS-17 over the queue gives not active`]);
    // kalyx from 3 to 4: the fourth runnable item takes a slot that 下一步 lists outside the slots.
    const up = other('kalyx', '0.2', 'F', 4, { listed: 3 });
    expect(up.r.mismatches).toEqual([`${up.q.runnable[3]}: 下一步 says not in an active slot, TS-17 over the queue gives active`]);
  });

  it('a section without one row of a positive integer: the initial value (the stage checks report the section)', () => {
    const body = '| 活动位数 | 决定 | 日期 |\n| --- | --- | --- |';
    for (const written of [`${body}\n| 0 | — | 2026-12-04 |`, `${body}\n| 四 | — | 2026-12-04 |`, `${body}\n| 4 | — | 2026-12-04 |\n| 5 | — | 2026-12-05 |`, '4']) {
      const q = queueOf('kosmo', '0.1', 'F');
      const work = { [q.T(0)]: 'COMPLETE' };
      const r = run('kosmo', '0.1', plan('kosmo', '0.1', q.rows), page('kosmo', '0.1', ids(q.rows), work, nextFor(q.runnable, 3), { slots: written }));
      expect([r.slots, r.computed, r.mismatches]).toEqual([undefined, sorted(q.runnable.slice(0, 3)), []]);
      // The error slot-count-unparsed is the stage checks' on a current page (sources/stage-pages.ts, tests/stages/next-steps.test.ts).
      expect(r.warnings).toEqual([]);
    }
  });
});

describe('waiting on the owner', () => {
  it('kosmo: a task whose status row says it waits on the owner still holds its slot', () => {
    // kosmo's reading (TS-07 item 8): a decision or co-signing task waiting on the owner stays IN PROGRESS in its slot,
    // whatever its status row says — the two phrases koine passes over included.
    for (const note of ['批 1 合并；ADR-0040 送审，等负责人决定', 'ADR-0040 送审，纯等待负责人决定', '负责人已决定，决定后收尾']) {
      const q = queueOf('kosmo', '0.1', 'F');
      const { r } = other('kosmo', '0.1', 'F', undefined, { work: { [q.T(1)]: 'IN PROGRESS' }, notes: { [q.T(1)]: note } });
      expect([note, r.computed, r.mismatches]).toEqual([note, sorted(q.runnable.slice(0, 3)), []]);
    }
  });

  it('kosmo with N = 2: the task waiting on the owner is one of the two', () => {
    const q = queueOf('kosmo', '0.1', 'F');
    const { r } = other('kosmo', '0.1', 'F', 2, { work: { [q.T(1)]: 'IN PROGRESS' }, notes: { [q.T(1)]: 'ADR-0040 送审，纯等待负责人决定' } });
    expect([r.computed, r.mismatches]).toEqual([sorted(q.runnable.slice(0, 2)), []]);
  });

  it('koine now: N = 4, the reserved row, G00/T05 passed over, A00/T00 and C00/T05; the fourth slot is empty', () => {
    const next = [item(K('G00/T05'), '纯等待负责人决定'), item(K('A04/T00'), '活动，已开工'), item(K('C00/T05'), '活动，未开工'), item(K('A00/T00'), '活动，已开工')];
    const r = q03(NOW, next, 4);
    expect([r.computed, r.mismatches]).toEqual([sorted([K('A00/T00'), K('A04/T00'), K('C00/T05'), K('G00/T05')]), []]);
  });

  it('koine: N = 5 and N = 2 after G00/T05 closed', () => {
    const four = [item(K('A04/T00'), '活动，已开工'), item(K('A00/T00'), '活动，已开工'), item(K('G00/T01'), '活动，未开工'), item(K('A05/T00'), '活动，未开工')];
    const five = q03(DECIDED, [...four, item(K('G00/T03'), '活动，未开工')], 5);
    expect([five.computed, five.mismatches]).toEqual([sorted([K('A04/T00'), K('A00/T00'), K('G00/T01'), K('A05/T00'), K('G00/T03')]), []]);
    const two = q03(DECIDED, four.slice(0, 2), 2);
    expect([two.computed, two.mismatches]).toEqual([sorted([K('A04/T00'), K('A00/T00')]), []]);
  });

  it('koine: the 线 column of a queue of before koine/0.3/C00/T00 is read (Task.queueLine, 33 cells) but gives no slot (ADR-0079 decision 14)', () => {
    const [lines, none] = [true, false].map(lineColumn => q03(DECIDED, [], 4, { lineColumn }));
    expect([lines.queueLines, none.queueLines]).toEqual([33, 0]);
    // No row is marked reserved: the first four runnable items of the queue, and the started A04/T00.
    expect([lines.computed, none.computed]).toEqual(Array(2).fill(sorted([K('A00/T00'), K('G00/T01'), K('A05/T00'), K('G00/T03'), K('A04/T00')])));
  });

  it('koine: only the first decision task waiting on the owner is passed over, a second holds a slot', () => {
    // G00/T02 (8th) back at its ADR, also written 纯等待负责人决定: it takes the third slot of N = 3, C00/T05 none.
    const state = {
      ...NOW, work: { ...NOW.work, [K('G00/T02')]: 'IN PROGRESS' }, notes: { ...NOW.notes, [K('G00/T02')]: WAITS },
    };
    const next = [item(K('G00/T05'), '纯等待负责人决定'), item(K('A04/T00'), '活动，已开工'), item(K('A00/T00'), '活动，已开工'), item(K('G00/T02'), '活动，已开工')];
    const r = q03(state, next, 3);
    expect([r.computed, r.mismatches]).toEqual([sorted([K('A00/T00'), K('A04/T00'), K('G00/T02'), K('G00/T05')]), []]);
  });
});

describe('the one function for every project (koine/0.3/A03/T01 D2, no 79; OD-D289 question 4)', () => {
  it('a switched project\'s slots come from the ledger (the export: a sample until koine/0.3/A05/T02 D3), unchecked against its page; the others\' from their pages, checked as before', () => {
    const { q, r } = other('kalyx', '0.2', 'F', 2);
    expect([r.computed, r.mismatches]).toEqual([sorted(q.runnable.slice(0, 2)), []]);
    // The same page with kalyx switched: the ledger's slots (here a sample: the 5th and 6th) are the computed ones; 下一步, which a
    // switched page no longer has, is not checked against them.
    const sample = (v: string) => (v === 'kalyx@0.2' ? pageSlots('kalyx', '0.2', [{ id: q.T(5), queue: 1, work: 'PLANNED', deps: [] }, { id: q.T(6), queue: 2, work: 'PLANNED', deps: [] }], () => undefined, { slots: 2 }) : undefined);
    const switched = run('kalyx', '0.2', plan('kalyx', '0.2', q.rows), page('kalyx', '0.2', ids(q.rows), { [q.T(0)]: 'COMPLETE' }, nextFor(q.runnable, 2), { slots: 2 }), sample);
    expect([switched.computed, switched.mismatches]).toEqual([[q.T(5), q.T(6)], []]);
  });
});

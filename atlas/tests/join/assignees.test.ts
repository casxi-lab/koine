// The 承接任务 column of the findings register and the reserved rows it makes runnable, as the
// scenarios S1–S12 of the repository's scripts/test_krepi_stages.py (its KoineFindings and
// KrepiFindings cases) state them for the check script: the cells are read by sources/status.ts,
// the reserved rows come from the stage plan's SR line (sources/plans-stage.ts) and the join
// computes whether they are runnable. The join compares the active slots with 下一步 (the warning
// active-slot-mismatch); whether 下一步 lists a reserved row is the stage checks' alone (the error reserved-next-step,
// sources/stage-pages.ts; koine/0.3/A02/T01 D6, 0.3's DD-503) where they judge it, as are the cells themselves, the script's
// judgments that koine/0.3/A01/T01 batch 2 moved (sources/stage-pages.ts, errors finding-assignee-format and
// finding-assignee-unknown, tests/stages/findings.test.ts), so the reader and the join only read them;
// where the script's rule is one the extractor does not apply (the pages of LEGACY_FINDING_HEADER,
// S2 and S4), the test says what the extractor reads instead. Every page, plan and entity is invented.

import { describe, expect, it } from 'vitest';
import type { Diagnostic, Entity, Milestone, Project, SourceRef, Task, Version } from '../../shared/model.ts';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { join, type JoinInput } from '../../extractor/join.ts';
import type { LedgerView, TaskRow } from '../../extractor/lib/ledger-view.ts';
import { parseStagePlan } from '../../extractor/sources/plans-stage.ts';
import { parseStatusPage, type FindingX, type NextItem, type StatusInfo, type StatusPageInfo } from '../../extractor/sources/status.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const KOINE_PAGE = 'progress/projects/koine-0.1.md';
const KREPI_PAGE = 'progress/projects/krepi-0.1.md';
const at = (path: string, line?: number): SourceRef => ({ repo: 'casxi-build', path, sha: SHA, ...(line ? { line } : {}) });

// ---------------------------------------------------------------------------------------------
// Pages, as the script's fixtures write them

const NEW_HEADER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const OLD_HEADER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |\n| --- | --- | --- | --- | --- | --- |\n';

function row(id: string, state = 'OPEN', assignee: string | null = '—', owner = '交负责人决定'): string {
  return `| ${id} | 2026-11-18 | ${state} | 开工 | 发现 ${id} | ${owner} |${assignee === null ? '' : ` ${assignee} |`}\n`;
}

function statusPage(open: string[], disposed: string[] = [], header = NEW_HEADER, disposedHeader = header, next = ''): string {
  return `# 状态\n\n${next}\n## 发现登记\n\n${header}${open.join('')}\n### 已处置\n\n${disposedHeader}${disposed.join('')}`;
}

const parsePage = (text: string, path = KOINE_PAGE) => parseStatusPage(text, sourceRef('casxi-build', SHA, path));
const codes = (ds: Diagnostic[], prefix = 'finding-assignee') => ds.filter(d => d.code.startsWith(prefix)).map(d => d.message);

// ---------------------------------------------------------------------------------------------
// Join inputs

function project(id: 'koine' | 'krepi'): Project {
  return { id, kind: 'project', title: id, project: id, displayName: `casξ · ${id}`, role: '', state: 'active', versions: [`${id}@0.1`], currentVersion: `${id}@0.1`, repo: { owner: 'casxi-lab', name: id } } as Project;
}
function version(id: 'koine' | 'krepi', milestones: string[]): Version {
  return { id: `${id}@0.1`, kind: 'version', title: `${id} 0.1`, project: id, version: '0.1', order: 0, phase: 'active', instantiated: true, checkpoints: [], milestones, scopeItems: [], stages: [], src: at(`plans/${id}.md`, 1) };
}
function milestone(id: string, tasks: string[]): Milestone {
  const [p, , m] = id.split('/');
  return { id, kind: 'milestone', title: m, project: p as never, version: `${p}@0.1`, stream: m[0], number: m.slice(1), outcome: '', closeCondition: '', tasks, work: 'PLANNED', result: 'NOT RUN', statusHistory: [], src: at(`plans/${p}-0.1.md`, 5) };
}
function task(id: string, queue: number, over: Partial<Task> = {}): Task {
  const [p, , m] = id.split('/');
  return {
    id, kind: 'task', title: id, project: p as never, version: `${p}@0.1`, milestone: id.split('/').slice(0, 3).join('/'), stream: m[0],
    deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '—', budget: { raw: 'M' }, queue, work: 'PLANNED', result: 'NOT RUN',
    statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at(`plans/${p}-0.1.md`, 20 + queue), ...over,
  };
}
function finding(id: string, page: string, over: Partial<FindingX> = {}): FindingX {
  const p = page.includes('koine') ? 'koine' : 'krepi';
  return { id, kind: 'finding', title: id, project: p, version: `${p}@0.1`, number: id, text: '', owner: '', state: 'open', stateSource: 'column', ownerTasks: [], present: true, src: at(page, 30), ...over };
}
const assigned = (ids: string[]) => ({ assignees: ids, ownerTasks: ids });
function next(taskId: string, ordinal: number, page: string): NextItem {
  return { task: taskId, ordinal, raw: `\`${taskId}\`：…`, tags: [], tagsRaw: '', body: '…', src: at(page, 10 + ordinal) };
}
function pageInfo(page: string, column: boolean): StatusPageInfo {
  const p = page.includes('koine') ? 'koine' : 'krepi';
  return { path: page, project: p, stage: '0.1', version: `${p}@0.1`, archived: false, sections: [], assigneeColumn: column };
}

function input(tasks: Task[], findings: FindingX[], items: NextItem[], pages: StatusPageInfo[]): JoinInput {
  const status: Record<string, StatusInfo> = {};
  for (const t of tasks) status[t.id] = { id: t.id, kind: 'task', work: t.work, result: 'NOT RUN', ...(t.note ? { note: t.note } : {}), page: pages[0].path, src: at(pages[0].path, 40) };
  const projects = [...new Set(tasks.map(t => t.project))] as ('koine' | 'krepi')[];
  const plans: Entity[] = projects.flatMap(p => {
    const own = tasks.filter(t => t.project === p);
    const ms = [...new Set(own.map(t => t.milestone))];
    return [project(p), version(p, ms), ...ms.map(m => milestone(m, own.filter(t => t.milestone === m).map(t => t.id))), ...own];
  });
  const empty = { entities: [], edges: [], diagnostics: [] };
  return {
    generatedAt: '2026-11-20T10:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: SHA, ref: 'origin/main', url: '' }],
    plans: { entities: plans, edges: [], diagnostics: [] },
    status: { entities: findings, edges: [], diagnostics: [], status, archived: {}, next: {}, nextItems: items, active: [], checkpoints: {}, pages, projects: [], stages: [] },
    adrs: { ...empty, adrs: [] },
    records: empty,
    docs: { part: empty, shards: {}, backlinks: {}, searchDocs: [] },
    components: { part: empty, events: [], repos: [] },
    timeline: { timeline: { commits: [], events: [], burnup: {} }, part: empty, statusHistory: {}, pathTimes: {}, registerTimes: {} },
    diagnostics: [],
  };
}

const slotWarnings = (inp: JoinInput) => join(inp).core.diagnostics.filter(d => d.code === 'active-slot-mismatch').map(d => d.message);

// koine: A00/T00 (queue 1), the reserved row A00/T01 (queue 4); G00/T00 holds the G/C slot.
const A0 = 'koine/0.1/A00/T00', A1 = 'koine/0.1/A00/T01', G0 = 'koine/0.1/G00/T00', C0 = 'koine/0.1/C00/T00';
function koineTasks(reserved: Partial<Task> = {}): Task[] {
  return [
    task(A0, 1), task(G0, 2), task(C0, 3, { deps: [G0] }),
    task(A1, 4, { note: '预留，已处置 0 项', reserved: { runnable: false }, ...reserved }),
  ];
}
const koine = (reserved: Partial<Task>, findings: FindingX[], listed: string[]) =>
  input(koineTasks(reserved), findings, listed.map((id, i) => next(id, i + 1, KOINE_PAGE)), [pageInfo(KOINE_PAGE, true)]);

// ---------------------------------------------------------------------------------------------

describe('the 承接任务 cells (S1–S6)', () => {
  it('S1: reads —, one task, several tasks and another project\'s task, in both tables', () => {
    const p = parsePage(statusPage(
      [row('DD-01'), row('DD-02', 'OPEN', `\`${C0}\``), row('DD-03', 'OPEN', `\`${G0}\`、\`krepi/0.1/F00/T02\``)],
      [row('DD-04', 'RESOLVED', `\`${A0}\``), row('DD-05', 'RESOLVED')]));
    expect(p.findings.map(f => [f.id, f.assignees, f.ownerTasks])).toEqual([
      ['DD-01', [], []], ['DD-02', [C0], [C0]], ['DD-03', [G0, 'krepi/0.1/F00/T02'], [G0, 'krepi/0.1/F00/T02']],
      ['DD-04', [A0], [A0]], ['DD-05', [], []],
    ]);
    expect(p.page.assigneeColumn).toBe(true);
    expect(p.diagnostics.map(d => d.code)).toEqual([]);
  });

  // The header is the table spec's (T14, docs/governance/metadata.md#表类型); the older six columns are
  // read only on a page that is not current (a closed stage's, archived, or a version in history).
  const legacyPage = (text: string, path = KOINE_PAGE) => parseStatusPage(text, sourceRef('casxi-build', SHA, path), { legacy: true });

  it('S2: a koine page with the old columns is read as the old register only when the page is not current', () => {
    const text = statusPage([row('DD-01', 'OPEN', null, `\`${C0}\` 承接`)], [], OLD_HEADER);
    const current = parsePage(text);
    expect(current.findings).toEqual([]);
    expect(current.diagnostics.map(d => d.code)).toEqual(['table-header-drift', 'table-header-drift']);
    const p = legacyPage(text);
    expect(p.findings.map(f => [f.id, f.assignees, f.ownerTasks])).toEqual([['DD-01', undefined, [C0]]]);
    expect(p.page.assigneeColumn).toBe(false);
    expect(p.diagnostics.map(d => d.code)).toEqual([]);
  });

  it('S3: a krepi page is read with the new header, and with the old one when it is not current', () => {
    for (const [header, assignee, want] of [[OLD_HEADER, null, undefined], [NEW_HEADER, '—', []]] as const) {
      const p = legacyPage(statusPage([row('KD-01', 'OPEN', assignee)], [], header), KREPI_PAGE);
      expect(p.findings[0].assignees).toEqual(want);
      expect(p.diagnostics.map(d => d.code)).toEqual([]);
    }
    expect(parsePage(statusPage([row('KD-01', 'OPEN', '—')]), KREPI_PAGE).findings[0].assignees).toEqual([]);
  });

  it('S4: two tables with other columns are each read by their own header (a page that is not current)', () => {
    const text = statusPage([row('DD-01', 'OPEN', `\`${C0}\``)], [row('DD-02', 'RESOLVED', null, `\`${A0}\` 已处置`)], NEW_HEADER, OLD_HEADER);
    const p = legacyPage(text);
    expect(p.findings.map(f => [f.id, f.assignees, f.ownerTasks])).toEqual([['DD-01', [C0], [C0]], ['DD-02', undefined, [A0]]]);
    // The first table decides the page.
    expect(p.page.assigneeColumn).toBe(true);
    // A current page reads the table with the spec's header only.
    expect(parsePage(text).findings.map(f => f.id)).toEqual(['DD-01']);
  });

  it('a header the spec does not give is no findings table: it is not read, and said so', () => {
    const p = parsePage(statusPage([], [], '| 编号 | 日期 | 状态 | 发现 | 建议归属 | 承接 |\n| --- | --- | --- | --- | --- | --- |\n'));
    expect(p.findings).toEqual([]);
    expect(p.diagnostics.map(d => d.code)).toEqual(['table-header-drift', 'table-header-drift']);
  });

  it('S5, S6: spaces, bare ids, other separators, — with ids, an empty cell, a milestone, a range, a task named twice', () => {
    const cells = [
      `\`${C0}\`、 \`${G0}\``, C0, `\`${C0}\`,\`${G0}\``, `—、\`${C0}\``, '', '`koine/0.1/C00`', `\`${C0}\`–\`T01\``, `\`${C0}\` 等`,
    ];
    for (const cell of cells) {
      const p = parsePage(statusPage([row('DD-01', 'OPEN', cell)]));
      // The stage checks report the cell (finding-assignee-format); the reader does not repeat it.
      expect(codes(p.diagnostics)).toEqual([]);
      // A cell that is not well formed names no task: it makes no reserved row runnable.
      expect(p.findings[0].assignees).toEqual([]);
    }
    const twice = parsePage(statusPage([row('DD-03', 'OPEN', `\`${C0}\`、\`${C0}\``)]));
    expect(codes(twice.diagnostics)).toEqual([]);
    expect(twice.findings[0].assignees).toEqual([]);
  });

  it('S6 and the cross-project check: an undefined task and a cancelled one, of this project or another', () => {
    const tasks = [...koineTasks(), task('koine/0.1/C00/T05', 9, { work: 'CANCELLED' }), task('krepi/0.1/F00/T02', 1)];
    const fs = [
      finding('DD-01', KOINE_PAGE, assigned(['koine/0.1/C00/T09'])), finding('DD-02', KOINE_PAGE, assigned(['koine/0.1/C00/T05'])),
      finding('DD-03', KOINE_PAGE, assigned(['krepi/0.1/F00/T02', 'kyto/0.1/E09/T09'])), finding('DD-04', KOINE_PAGE, assigned([C0])),
      // A row deleted from the page is not checked.
      finding('DD-05', KOINE_PAGE, { ...assigned(['koine/0.1/C00/T08']), present: false }),
    ];
    const out = join(input(tasks, fs, [next(A0, 1, KOINE_PAGE), next(G0, 2, KOINE_PAGE)], [pageInfo(KOINE_PAGE, true)]));
    // The stage checks report them: koine's IDs as finding-assignee-unknown, kyto's as kyto's undefined reference
    // (stage-reference-undefined); the join does not repeat it.
    expect(codes(out.core.diagnostics)).toEqual([]);
  });
});

describe('reserved rows (S7–S12)', () => {
  it('takes the reserved rows from the 预留 column of the stage plan\'s queue, not from its SR line or 预留 in a status note', () => {
    const plan = [
      '# koine 0.1', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| koine/0.1/A00 | 工具 | 全部完成 |', '',
      '## koine/0.1/A00 工具', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      '| koine/0.1/A00/T00 | 工具 | — | D1：做 | — | M |', '| koine/0.1/A00/T01 | 预留 | — | D1：条目 | — | L |', '| koine/0.1/A00/T02 | 预留以外 | — | D1：做 | — | S |', '',
      '**SR：预留任务的规则**（适用 `koine/0.1/A00/T02`）', '',
      '## 推进队列', '', '| 位次 | Task ID | 预留 | 目标 |', '| --- | --- | --- | --- |',
      '| 1 | `koine/0.1/A00/T00` | — | 工具 |', '| 2 | `koine/0.1/A00/T02` | — | 其余 |', '| 3 | `koine/0.1/A00/T01` | 是 | 预留 |', '',
    ].join('\n');
    const p = parseStagePlan(plan, 'plans/koine-0.1.md', parseCtx(SHA))!;
    expect(p.tasks.map(t => [t.id, t.reserved])).toEqual([[A0, undefined], [A1, { runnable: false }], ['koine/0.1/A00/T02', undefined]]);
    expect(parseStagePlan(plan.replace('| 是 |', '| — |'), 'plans/koine-0.1.md', parseCtx(SHA))!.tasks.every(t => t.reserved === undefined)).toBe(true);
    // A task whose note says 预留 but that the queue does not mark is not a reserved row.
    const tasks = koineTasks({ reserved: undefined });
    const out = join(input(tasks, [], [next(A0, 1, KOINE_PAGE), next(G0, 2, KOINE_PAGE)], [pageInfo(KOINE_PAGE, true)]));
    expect((out.core.entities.find(e => e.id === A1) as Task).reserved).toBeUndefined();
  });

  it('S7, koine: an OPEN row names it and its dependencies are COMPLETE: it takes a slot ahead of the queue, 下一步 must list it', () => {
    // No 活动位数 section: 3 slots, the reserved row's and those of A0 and G0 (ADR-0079 decision 2).
    const fs = [finding('DD-01', KOINE_PAGE, assigned([A1]))];
    // Not listed: reserved-next-step says it (tests/stages/bundle.test.ts).
    expect(slotWarnings(koine({}, fs, [A0, G0]))).toEqual([]);
    expect((join(koine({}, fs, [A0, G0])).core.entities.find(e => e.id === A1) as Task).activeComputed).toBe(true);
    expect(slotWarnings(koine({}, fs, [A1, A0, G0]))).toEqual([]);
    const out = join(koine({}, fs, [A1, A0, G0]));
    expect((out.core.entities.find(e => e.id === A1) as Task).reserved).toEqual({ runnable: true });
    expect((out.core.entities.find(e => e.id === 'koine@0.1') as Version).assigneeColumn).toBe(true);
  });

  it('S7, koine: a dependency is not COMPLETE: not runnable, not listed', () => {
    const fs = [finding('DD-01', KOINE_PAGE, assigned([A1]))];
    expect(slotWarnings(koine({ deps: [G0] }, fs, [A0, G0]))).toEqual([]);
  });

  it('S8: no OPEN row names it, yet 下一步 starts an item with it', () => {
    const fs = [finding('DD-01', KOINE_PAGE, assigned([C0]))];
    expect(slotWarnings(koine({}, fs, [A1, A0, G0]))).toEqual([]);   // reserved-next-step says it
    // An item names it later: the item is the first task's (the page parser takes the first id).
    const p = parsePage(statusPage([], [], NEW_HEADER, NEW_HEADER, `## 下一步\n\n1. \`${A0}\`：之后才是 \`${A1}\`。\n`));
    expect(p.next.map(n => n.task)).toEqual([A0]);
    expect(slotWarnings(koine({}, fs, [A0, G0]))).toEqual([]);
  });

  it('S9: with the column, 建议归属 that names it only as an example does not make it runnable (krepi, KD-189)', () => {
    const T0 = 'krepi/0.1/F00/T00', T1 = 'krepi/0.1/F00/T01';
    const tasks = [task(T0, 1, { reserved: { runnable: false } }), task(T1, 2)];
    const kd189 = finding('KD-189', KREPI_PAGE, { ...assigned([]), owner: `负责人决定；\`${T0}\` 只是例句` });
    const run = (listed: string[]) => slotWarnings(input(tasks, [kd189], listed.map((id, i) => next(id, i + 1, KREPI_PAGE)), [pageInfo(KREPI_PAGE, true)]));
    expect(run([T1])).toEqual([]);
    expect(run([T0, T1])).toEqual([]);
  });

  it('S7, krepi: a runnable reserved row waits for its queue position among the first three runnable tasks', () => {
    const T = (n: number) => `krepi/0.1/F00/T0${n}`;
    const fs = [finding('KD-01', KREPI_PAGE, assigned([T(4)]))];
    const run = (queue: number, listed: string[]) => slotWarnings(input(
      [task(T(1), 1), task(T(2), 2), task(T(3), 3), task(T(4), queue, { reserved: { runnable: false } })], fs,
      listed.map((id, i) => next(id, i + 1, KREPI_PAGE)), [pageInfo(KREPI_PAGE, true)]));
    expect(run(4, [T(1), T(2), T(3)])).toEqual([]);
    expect(run(0, [T(1), T(2)])).toEqual([`${T(4)}: TS-17 over the queue gives an active slot, but 下一步 does not list it`]);
  });

  it('S10: the row that names it is RESOLVED in the disposed table', () => {
    const fs = [finding('DD-01', KOINE_PAGE, { ...assigned([A1]), state: 'resolved', resolvedTable: true })];
    expect(slotWarnings(koine({}, fs, [A1, A0, G0]))).toEqual([]);
    expect(slotWarnings(koine({}, fs, [A0, G0]))).toEqual([]);
  });

  it('S11: on a page without the column (krepi until it gets one) the reading before the column applies', () => {
    const T0 = 'krepi/0.1/F00/T00', T1 = 'krepi/0.1/F00/T01';
    const tasks = [task(T0, 1, { reserved: { runnable: false } }), task(T1, 2)];
    // An open finding that names it in 建议归属 (ownerTasks, no assignees) makes it runnable.
    const fs = [finding('KD-01', KREPI_PAGE, { stateSource: 'column', ownerTasks: [T0] })];
    const out = join(input(tasks, fs, [next(T0, 1, KREPI_PAGE), next(T1, 2, KREPI_PAGE)], [pageInfo(KREPI_PAGE, false)]));
    expect((out.core.entities.find(e => e.id === T0) as Task).reserved).toEqual({ runnable: true });
    // Idle, and listed: no warning on such a page (the check script does not check it either).
    const idle = join(input(tasks, [], [next(T0, 1, KREPI_PAGE), next(T1, 2, KREPI_PAGE)], [pageInfo(KREPI_PAGE, false)]));
    expect(idle.core.diagnostics.filter(d => d.code === 'active-slot-mismatch').map(d => d.message)).toEqual([]);
  });

  it('S12: an IN PROGRESS reserved row is listed', () => {
    const fs = [finding('DD-01', KOINE_PAGE, { ...assigned([A1]), state: 'absorbed' })];
    // Not listed, in a slot by the queue or not: reserved-next-step's.
    expect(slotWarnings(koine({ work: 'IN PROGRESS' }, fs, [A0, G0]))).toEqual([]);
    expect(slotWarnings(koine({ work: 'IN PROGRESS' }, fs, [A1, A0, G0]))).toEqual([]);
    expect(slotWarnings(koine({ work: 'IN PROGRESS', deps: [G0] }, fs, [A0, G0]))).toEqual([]);
    expect(slotWarnings(koine({ work: 'IN PROGRESS', deps: [G0] }, fs, [A0, A1, G0]))).toEqual([]);
  });

  it('a reserved row 下一步 tags: idle and tagged active is reserved-next-step\'s; what else differs from the slots is the join\'s (0.3\'s DD-503)', () => {
    /** The warnings with the reserved A1 first in 下一步, tagged in a slot or not. */
    const tagged = (over: Partial<Task>, fs: FindingX[], active: boolean) =>
      slotWarnings(input(koineTasks(over), fs, [{ ...next(A1, 1, KOINE_PAGE), active }, next(A0, 2, KOINE_PAGE), next(G0, 3, KOINE_PAGE)], [pageInfo(KOINE_PAGE, true)]));
    const named = [finding('DD-01', KOINE_PAGE, assigned([A1]))];
    expect(tagged({}, [], true)).toEqual([]);
    // runnable and in a slot, but tagged out of it; runnable but for a dependency, and tagged in one; stopped, and tagged in one
    expect(tagged({}, named, false)).toEqual([`${A1}: 下一步 says not in an active slot, TS-17 over the queue gives active`]);
    expect(tagged({ deps: [G0] }, named, true)).toEqual([`${A1}: 下一步 says in an active slot, TS-17 over the queue gives not active`]);
    expect(tagged({ work: 'BLOCKED', note: '停止（TS-07 第 6 项）' }, named, true)).toEqual([`${A1}: 下一步 says in an active slot, TS-17 over the queue gives not active`]);
  });

  it('a page without the column has no reserved-next-step: the join says that 下一步 does not list a runnable reserved row', () => {
    const T0 = 'krepi/0.1/F00/T00', T1 = 'krepi/0.1/F00/T01';
    const tasks = [task(T0, 1, { reserved: { runnable: false } }), task(T1, 2)];
    const fs = [finding('KD-01', KREPI_PAGE, { ownerTasks: [T0] })];
    expect(slotWarnings(input(tasks, fs, [next(T1, 1, KREPI_PAGE)], [pageInfo(KREPI_PAGE, false)]))).toEqual([`${T0}: TS-17 over the queue gives an active slot, but 下一步 does not list it`]);
  });

  it('a switched project: a reserved row the export gives a slot, or none, against its state is reserved-next-step\'s alone (0.3\'s DD-503)', () => {
    /** A1 as its row gives it (`work`) and as T56 does. */
    const run = (work: Task['work'], row: Pick<TaskRow, 'work' | 'slot'>) => {
      const stage = { project: 'koine', stage: '0.1', since: '0.1', dir: 'snapshot/koine-0.1', tasks: new Map([[A1, { verdict: 'NOT RUN', checked: [], pending: [], ...row }]]) } as const;
      const ledger: LedgerView = {
        rows: [{ project: 'koine', stage: '0.1', state: '台账' }], switched: new Map([['koine', stage]]), files: [], claims: [], merged: new Set(), lowTaken: new Map(), backSince: new Map(), diagnostics: [],
      };
      const core = join({ ...koine({ work }, [], []), ledger }).core;
      const a1 = core.entities.find(e => e.id === A1) as Task;
      return [a1.work, a1.active, core.diagnostics.filter(d => d.code === 'active-slot-mismatch').map(d => d.message)];
    };
    expect(run('PLANNED', { work: 'PLANNED', slot: true })).toEqual(['PLANNED', true, []]);      // idle: no OPEN finding names it
    expect(run('IN PROGRESS', { work: 'BLOCKED', slot: false })).toEqual(['BLOCKED', false, []]);
  });

  it('a column row of another stage\'s page does not make it runnable', () => {
    const fs = [finding('DD-01', KOINE_PAGE, { ...assigned([A1]), version: 'koine@0.2' })];
    expect((join(koine({}, fs, [A0, G0])).core.entities.find(e => e.id === A1) as Task).reserved).toEqual({ runnable: false });
  });
});

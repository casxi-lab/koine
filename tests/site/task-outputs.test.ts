// Task page outputs (src/views/task/model.ts), after the attribution fixes in the extractor:
// - a record's own PRs and the PRs it only mentions are kept apart (HistoryRecord.prs /
//   mentionedPrs): the batch timeline shows mentions under 提及, the 产出 list under 另提及;
// - ADRs are credited from Task.adrs / adrLinks and 交付 only, never from every record of the task
//   (a record about several tasks, a planning record);
// - PR budget use reads Task.budgetUse: the record's own figure wins, the scope says which PRs count;
// - counters are never summed, and a low-confidence counter is text without a meter;
// - a finding whose 建议归属 names the task only to reject it is 已拒绝, not owned.

import { describe, expect, it } from 'vitest';
import type { Core, Entity } from '../../shared/model.ts';

interface AtlasLike { get(id: string | undefined): Entity | undefined }
const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): AtlasLike }>;
const atlasAtModule = () => import(/* @vite-ignore */ site('views/atlasAt.ts')) as Promise<{ atlasAt(a: AtlasLike, day?: string): AtlasLike }>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...a: any[]) => any;
const model = () => import(/* @vite-ignore */ site('views/task/model.ts')) as Promise<Record<string, Fn>>;

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const T = 'krepi/0.1/F04/T08';
const OTHER = 'krepi/0.1/F04/T09';
const START = 'progress/history/krepi/2026-11-11-f04-t08-start.md';
const B2 = 'progress/history/krepi/2026-11-12-f04-t08-batch2.md';
const CLOSE = 'progress/history/krepi/2026-11-12-f04-t08-close.md';
const SHARED = 'progress/history/krepi/2026-11-05-f04-decisions.md';

const rec = (id: string, x: Record<string, unknown>) =>
  e({ id, kind: 'record', title: id, project: 'krepi', dir: 'krepi', recordKind: 'batch', tasks: [T], checked: [], progress: {}, closes: false, prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [], fromFrontMatter: true, confidence: 'front-matter', ...x });
const pr = (id: string, mergedAt?: string) => e({ id, kind: 'pr', title: id, repo: id.split('#')[0], number: Number(id.split('#')[1]), tasks: [], records: [], url: '', mergedAt });
const adr = (n: number, x: Record<string, unknown> = {}) => {
  const id = `ADR-${String(n).padStart(4, '0')}`;
  return e({ id, kind: 'adr', number: n, title: id, status: 'accepted', projects: ['krepi'], delivers: [], concludes: [], decisions: [], basis: [], relations: [], inbound: [], amendedBy: [], header: [], statusText: '', fromFrontMatter: false, day: '2026-11-11', ...x });
};

function core(): Core {
  const task = e({
    id: T, kind: 'task', project: 'krepi', title: 'T08', version: 'krepi@0.1', milestone: 'krepi/0.1/F04', stream: 'F',
    deliverable: '', deps: [], depsRaw: '', criteria: [`${T}#D1`, `${T}#D2`, `${T}#D5`], excludes: '',
    budget: { raw: 'M；≤3 PR', size: 'M', prLimit: 3 }, work: 'COMPLETE', result: 'PASS',
    statusHistory: [{ t: '2026-11-11T09:00:00-08:00', commit: 'a', work: 'IN PROGRESS' }, { t: '2026-11-12T18:00:00-08:00', commit: 'b', work: 'COMPLETE' }],
    records: [START, SHARED, B2, CLOSE],
    batches: [{ n: 2, record: B2, day: '2026-11-12', kind: 'batch', checked: ['D2'], progress: { D5: '21/28、1/4', D1: '3/5、1/2' }, prs: ['krepi#44'], merges: [], closes: false, findings: [] }],
    prs: ['casxi-build#326', 'krepi#43', 'krepi#44', 'krepi#45', 'casxi-build#343'],
    adrs: ['ADR-0040'],
    adrLinks: [{ adr: 'ADR-0040', via: ['record', 'same-pr'], record: START }],
    budgetUse: {
      scope: 'components', used: 3, prs: ['krepi#43', 'krepi#44', 'krepi#45'],
      stated: { used: 3, limit: 3, text: '用 3 个', record: CLOSE },
    },
    findings: [], artifacts: [],
  });
  const other = e({ ...(task as object), id: OTHER, title: 'T09', criteria: [], records: [SHARED], batches: [], prs: [], adrs: [], adrLinks: [], budgetUse: undefined });
  return {
    schema: 1, generatedAt: '2026-11-12T20:00:00-08:00', repos: [], diagnostics: [],
    entities: [
      task, other,
      e({ id: `${T}#D1`, kind: 'criterion', task: T, key: 'D1', title: 'D1', text: '', progress: [] }),
      e({ id: `${T}#D2`, kind: 'criterion', task: T, key: 'D2', title: 'D2', text: '', progress: [] }),
      e({ id: `${T}#D5`, kind: 'criterion', task: T, key: 'D5', title: 'D5', text: '', progress: [
        { record: B2, batch: 2, done: 21, total: 28, day: '2026-11-12', text: '21/28、1/4' },
      ] }),
      rec(START, { recordKind: 'start', day: '2026-11-11', addedAt: '2026-11-11T09:00:00-08:00', prs: ['casxi-build#326'], mentionedPrs: ['casxi-build#320', 'krepi#42'], adrs: ['ADR-0040'], citedAdrs: ['ADR-0036'] }),
      // A decision record about several tasks: its ADR belongs to the other task.
      rec(SHARED, { recordKind: 'decision', tasks: [T, OTHER], day: '2026-11-05', addedAt: '2026-11-05T09:00:00-08:00', adrs: ['ADR-0022'] }),
      rec(B2, { day: '2026-11-12', addedAt: '2026-11-12T10:00:00-08:00', batch: 2, prs: ['krepi#44'], mentionedPrs: ['casxi-build#333', 'krepi#44'] }),
      rec(CLOSE, { recordKind: 'close', day: '2026-11-12', addedAt: '2026-11-12T18:00:00-08:00', prs: ['krepi#45'], closes: true, budgetStated: { used: 3, limit: 3, text: '用 3 个' } }),
      ...['casxi-build#320', 'casxi-build#326', 'casxi-build#333', 'casxi-build#343', 'krepi#42'].map(id => pr(id, '2026-11-10T10:00:00-08:00')),
      pr('krepi#43', '2026-11-11T12:00:00-08:00'), pr('krepi#44', '2026-11-12T09:00:00-08:00'), pr('krepi#45', '2026-11-12T17:00:00-08:00'),
      adr(40, { created: { t: '2026-11-11T09:00:00-08:00', commit: 'a' } }),
      adr(22, { day: '2026-11-05' }),
      adr(36, { day: '2026-11-10' }),
      adr(37, { day: '2026-11-11', delivers: [`${T}#D5`] }),
      e({ id: 'KD-114', kind: 'finding', project: 'krepi', number: 'KD-114', title: 'KD-114', text: '', owner: '`F04/T08` 开工时拒绝', state: 'open', stateSource: 'column', ownerTasks: [], rejectedBy: [T], present: true }),
      e({ id: 'KD-140', kind: 'finding', project: 'krepi', number: 'KD-140', title: 'KD-140', text: '', owner: '`F04/T08`', state: 'open', stateSource: 'column', ownerTasks: [T], present: true }),
    ],
    edges: [],
  } as Core;
}

describe('PRs a record owns and PRs it mentions', () => {
  it('keeps a node’s own PRs under PR and the rest under 提及', async () => {
    const m = await model();
    expect(m.nodePrs({ prs: ['casxi-build#326'], mentionedPrs: ['casxi-build#320', 'krepi#42'] }, undefined))
      .toEqual({ own: ['casxi-build#326'], mentioned: ['casxi-build#320', 'krepi#42'] });
    // A batch node lists the batch's PRs; a mention that is also one of them is not repeated.
    expect(m.nodePrs({ prs: ['krepi#44'], mentionedPrs: ['casxi-build#333', 'krepi#44'] }, { prs: ['krepi#44'] }))
      .toEqual({ own: ['krepi#44'], mentioned: ['casxi-build#333'] });
  });

  it('另提及 lists the records’ mentioned PRs that are not the task’s', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await model();
    const atlas = buildAtlas(core());
    expect(m.mentionedPrs(atlas, atlas.get(T)).sort()).toEqual(['casxi-build#320', 'casxi-build#333', 'krepi#42']);
  });
});

describe('ADRs credited to a task', () => {
  it('credits Task.adrs and 交付 only, labelled by how they are the task’s', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await model();
    const atlas = buildAtlas(core());
    const rows = m.adrRows(atlas, atlas.get(T)) as { adr: { id: string }; via: string[]; delivers: string[]; record?: string }[];
    expect(rows.map(r => [r.adr.id, r.via.join('+'), r.delivers.join(',')])).toEqual([
      ['ADR-0037', 'delivers', 'D5'],
      ['ADR-0040', 'record+same-pr', ''],
    ]);
    expect(rows[1].record).toBe(START);
    // ADR-0022 (the shared decision record's) and the cited ADR-0036 are only mentions.
    expect(m.recordAdrMentions(atlas, atlas.get(T), rows)).toEqual(['ADR-0022', 'ADR-0036']);
  });

  it('as of a past day, ADRs added later are not credited', async () => {
    const { buildAtlas } = await atlasModule();
    const { atlasAt } = await atlasAtModule();
    const m = await model();
    const at = atlasAt(buildAtlas(core()), '2026-11-10');
    // The task had not started on 11-10 (its first status row is 11-11): absent.
    expect(at.get(T)).toBeUndefined();
    const at11 = atlasAt(buildAtlas(core()), '2026-11-11');
    expect((m.adrRows(at11, at11.get(T)) as { adr: { id: string } }[]).map(r => r.adr.id)).toEqual(['ADR-0037', 'ADR-0040']);
  });
});

describe('PR budget use', () => {
  it('reads Task.budgetUse; the record’s own figure wins', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await model();
    const atlas = buildAtlas(core());
    const b = m.budgetUse(atlas, atlas.get(T));
    expect([b.scope, b.used, b.counted, b.cap, b.full, b.stated?.record]).toEqual(['components', 3, 3, 3, true, CLOSE]);
  });

  it('a stated figure different from the merged PRs, in a casxi-build-only budget', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await model();
    const c = core();
    const t = c.entities.find(x => x.id === T) as unknown as Record<string, unknown>;
    // kosmo F04/T02: "1 批（只改 casxi-build）", two casxi-build PRs merged, the close says 用 1.
    t.budget = { raw: 'S；1 批（只改 casxi-build）', size: 'S' };
    t.budgetUse = { scope: 'build', used: 2, prs: ['casxi-build#326', 'casxi-build#343'], stated: { used: 1, text: '预算：S，1 批，用 1', record: CLOSE } };
    const atlas = buildAtlas(c);
    const b = m.budgetUse(atlas, atlas.get(T));
    expect([b.scope, b.used, b.counted, b.cap]).toEqual(['build', 1, 2, undefined]);
  });

  it('as of a day before the close, the stated figure is not known yet', async () => {
    const { buildAtlas } = await atlasModule();
    const { atlasAt } = await atlasAtModule();
    const m = await model();
    const at = atlasAt(buildAtlas(core()), '2026-11-11');
    const b = m.budgetUse(at, at.get(T));
    expect([b.used, b.counted, b.stated]).toEqual([1, 1, undefined]);
  });
});

describe('criterion counters', () => {
  it('never sums several counters', async () => {
    const m = await model();
    expect(m.parseFraction('8/16')).toEqual({ done: 8, total: 16 });
    expect(m.parseFraction('7/28、1/4')).toEqual({ done: 7, total: 28, several: true });
    expect(m.parseFraction('—')).toBeUndefined();
  });

  it('prefers the joined Criterion.progress; low confidence and ambiguous raw text are text only', async () => {
    const m = await model();
    const c = { progress: [{ record: 'r1', batch: 1, done: 21, total: 28, text: '21/28、1/4' }, { record: 'r2', batch: 2, done: 90, total: 128, text: '90/128', confidence: 'low' }] };
    expect(m.counterOf(c, 'r1', 1, '21/28、1/4')).toEqual({ done: 21, total: 28, text: '21/28、1/4', textOnly: false });
    expect(m.counterOf(c, 'r2', 2, '90/128')).toEqual({ text: '90/128', textOnly: true });
    expect(m.counterOf({ progress: [] }, 'r3', 3, '3/5、1/2')).toEqual({ text: '3/5、1/2', textOnly: true });
    expect(m.counterOf({ progress: [] }, 'r3', 3, '3/5')).toEqual({ done: 3, total: 5, text: '3/5', textOnly: false });
  });

  it('matrix cells and rows follow the same rule', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await model();
    const atlas = buildAtlas(core());
    const rows = m.criterionRows(atlas, atlas.get(T)) as { c: { key: string }; cells: { state: string; done?: number; total?: number; textOnly?: boolean }[]; textOnly: boolean; ratio: number }[];
    const d5 = rows.find(r => r.c.key === 'D5')!;
    expect([d5.cells[0].state, d5.cells[0].done, d5.cells[0].total, !!d5.cells[0].textOnly]).toEqual(['progress', 21, 28, false]);
    const d1 = rows.find(r => r.c.key === 'D1')!;
    expect([d1.cells[0].state, d1.cells[0].textOnly, d1.cells[0].done]).toEqual(['progress', true, undefined]);
  });
});

describe('findings a task rejected', () => {
  it('are 已拒绝, not owned', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await model();
    const atlas = buildAtlas(core());
    const rows = m.findingRows(atlas, atlas.get(T)) as { f: { id: string }; relations: string[] }[];
    expect(rows.map(r => [r.f.id, r.relations.join('+')])).toEqual([['KD-114', 'rejected'], ['KD-140', 'owned']]);
  });
});

describe('dependency groups at the task’s criteria', () => {
  it('list prerequisites waiting on a criterion and supplies a criterion states', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await model();
    const c = core();
    c.edges = [
      // Another task's criterion waits on this task's D2 (kyto E00 D5 → krepi F01/T04 D4 in the bundle).
      { from: `${OTHER}#D5`, to: `${T}#D2`, kind: 'criterion-prereq', structured: true },
      // A 消费方 table row: this task's D5 supplies another task.
      { from: `${T}#D5`, to: OTHER, kind: 'cross-ref', structured: true, supplies: true, label: '最迟：开工之前' },
    ] as Core['edges'];
    const atlas = buildAtlas(c);
    const g = m.depGroups(atlas, atlas.get(T)) as Record<string, { other: string; via?: string; localKey?: string; edge: { supplies?: boolean } }[]>;
    expect(g.prereqIn.map(r => [r.other, r.via, r.localKey])).toEqual([[OTHER, 'D5', 'D2']]);
    expect(g.crossRefOut.map(r => [r.other, r.via, !!r.edge.supplies])).toEqual([[OTHER, 'D5', true]]);
  });
});

// 判据 × 批次 matrix (src/views/task/model.ts): ticks read outside a batch criteria line
// (Criterion.checked.via: the start record's results, a decision record's per-section line, a
// directive record's own line) get a column of their own record, or fold into that record's batch
// column, so the 累计 row reaches the header count (data-adrs-records-5: krepi/0.1/F00/T00 showed
// "6/6 全部已勾选" over a matrix that ended at 2/6).

import { describe, expect, it } from 'vitest';
import type { Core, Entity } from '../../shared/model.ts';

// The site's atlas index (src/data/atlas.ts has no runtime path-alias imports).
interface AtlasLike { get(id: string | undefined): Entity | undefined }
const atlasModule = () =>
  import(/* @vite-ignore */ new URL('../../src/data/atlas.ts', import.meta.url).pathname) as Promise<{ buildAtlas(core: Core): AtlasLike }>;

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;

interface ColumnLike { key: string; record: string; day?: string; batch?: { n: number; kind: string }; recordKind?: string; checked: string[]; stated: Record<string, string> }
interface RowLike { c: { key: string }; checked: boolean; cells: { col: ColumnLike; state: string; via?: string }[] }
const taskModel = () =>
  import(/* @vite-ignore */ site('views/task/model.ts')) as Promise<{
    matrixColumns(atlas: AtlasLike, task: Entity): ColumnLike[];
    criterionRows(atlas: AtlasLike, task: Entity): RowLike[];
    cumulativeTicks(rows: RowLike[], cols: ColumnLike[]): { key: string; ticked: number; total: number }[];
  }>;

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const T = 'krepi/0.1/F00/T00';
const START = 'progress/history/krepi/2026-11-03-f00-t00-start.md';
const DECIDE = 'progress/history/krepi/2026-11-03-f00-decisions.md';
const B1 = 'progress/history/krepi/2026-11-03-f00-t00-batch1.md';
const CLOSE = 'progress/history/krepi/2026-11-04-f00-t00-close.md';

const record = (id: string, recordKind: string, day: string, addedAt: string) =>
  e({ id, kind: 'record', title: id, recordKind, day, addedAt, tasks: [T], checked: [], progress: {}, prs: [], adrs: [], findings: [], resolves: [], merges: [], baseline: [], artifacts: [], amendedBy: [], closes: false, fromFrontMatter: false, confidence: 'high', dir: 'krepi' });

function core(): Core {
  const crit = (n: number, checked?: Record<string, unknown>) =>
    e({ id: `${T}#D${n}`, kind: 'criterion', task: T, key: `D${n}`, title: `D${n}`, text: '', progress: [], ...(checked ? { checked } : {}) });
  const entities: Entity[] = [
    e({
      id: T, kind: 'task', project: 'krepi', title: T, version: 'krepi@0.1', milestone: 'krepi/0.1/F00', work: 'COMPLETE',
      criteria: [1, 2, 3, 4, 5, 6].map(n => `${T}#D${n}`), records: [START, DECIDE, B1, CLOSE],
      batches: [
        { n: 1, record: B1, day: '2026-11-03', kind: 'batch', checked: ['D1'], progress: {}, prs: [], merges: [], closes: false, findings: [] },
        { n: 2, record: CLOSE, day: '2026-11-04', kind: 'close', checked: ['D6'], progress: {}, prs: [], merges: [], closes: true, findings: [] },
      ],
      statusHistory: [], deps: [], adrs: [], prs: [], findings: [], artifacts: [],
    }),
    crit(1, { batch: 1, record: B1, day: '2026-11-03', prs: [] }),
    // Results the start record already obtained (no batch).
    crit(2, { record: START, day: '2026-11-03', prs: [], via: 'start-results', confidence: 'medium' }),
    crit(3, { record: START, day: '2026-11-03', prs: [], via: 'start-results', confidence: 'medium' }),
    // A decision record's per-section criteria line, the same day, added after batch 1.
    crit(4, { record: DECIDE, day: '2026-11-03', prs: [], via: 'section-line', confidence: 'high' }),
    // Stated in the close record's summary: folds into the close batch's column.
    crit(5, { record: CLOSE, day: '2026-11-04', prs: [], via: 'close-summary', confidence: 'low' }),
    crit(6, { batch: 2, record: CLOSE, day: '2026-11-04', prs: [] }),
    record(START, 'start', '2026-11-03', '2026-11-03T09:00:00-08:00'),
    record(B1, 'batch', '2026-11-03', '2026-11-03T12:00:00-08:00'),
    record(DECIDE, 'decision', '2026-11-03', '2026-11-03T15:00:00-08:00'),
    record(CLOSE, 'close', '2026-11-04', '2026-11-04T10:00:00-08:00'),
  ];
  return { schema: 1, generatedAt: '2026-11-12T00:00:00-08:00', repos: [], entities, edges: [], diagnostics: [] };
}

describe('criteria matrix columns', () => {
  it('adds a column for each record that ticks outside a batch, in time order', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await taskModel();
    const atlas = buildAtlas(core());
    const cols = m.matrixColumns(atlas, atlas.get(T)!);
    // start (before batch 1), batch 1, decision record (added after batch 1 on the same day), close.
    expect(cols.map(c => c.batch ? `b${c.batch.n}` : c.recordKind)).toEqual(['start', 'b1', 'decision', 'b2']);
    expect(cols[0].checked).toEqual(['D2', 'D3']);
    expect(cols[0].stated).toEqual({ D2: 'start-results', D3: 'start-results' });
    // The close-summary tick is folded into the close batch's column.
    expect(cols[3].checked).toEqual(['D6', 'D5']);
    expect(cols[3].stated).toEqual({ D5: 'close-summary' });
  });

  it('the cumulative row reaches the number of ticked criteria', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await taskModel();
    const atlas = buildAtlas(core());
    const task = atlas.get(T)!;
    const rows = m.criterionRows(atlas, task);
    const cols = rows[0].cells.map(c => c.col);
    const cum = m.cumulativeTicks(rows, cols);
    expect(cum.map(c => [c.ticked, c.total])).toEqual([[2, 2], [1, 3], [1, 4], [2, 6]]);
    expect(cum[cum.length - 1].total).toBe(rows.filter(r => r.checked).length);
    // D2 is ticked in the start column (with how it was read) and shown as done afterwards.
    const d2 = rows.find(r => r.c.key === 'D2')!;
    expect(d2.cells.map(c => c.state)).toEqual(['checked', 'done', 'done', 'done']);
    expect(d2.cells[0].via).toBe('start-results');
    const d6 = rows.find(r => r.c.key === 'D6')!;
    expect(d6.cells.map(c => c.state)).toEqual(['none', 'none', 'none', 'checked']);
    expect(d6.cells[3].via).toBeUndefined();
  });

  it('a task without batches still gets the record column of its ticks', async () => {
    const { buildAtlas } = await atlasModule();
    const m = await taskModel();
    const c = core();
    const t = c.entities.find(x => x.id === T) as unknown as { batches: unknown[] };
    t.batches = [];
    for (const x of c.entities) {
      const cr = x as unknown as { kind: string; checked?: { batch?: number; record: string; via?: string } };
      if (cr.kind === 'criterion' && cr.checked?.batch !== undefined) cr.checked = { record: B1, via: 'record-line' };
    }
    const atlas = buildAtlas(c);
    const cols = m.matrixColumns(atlas, atlas.get(T)!);
    expect(cols.map(x => x.recordKind)).toEqual(['start', 'batch', 'decision', 'close']);
    expect(cols.flatMap(x => x.checked).sort()).toEqual(['D1', 'D2', 'D3', 'D4', 'D5', 'D6']);
  });
});

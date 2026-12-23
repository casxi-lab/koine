// The single record of an S task (ADR-0083; koine/0.3/A03/T00 batch 2) as the extractor reads it: its kind from the
// YAML head only, its keys, criteria and denominators in the record entity and its task's start and close in the join
// (inventory no 28); the two stages front-matter.ts tells apart by the head (no 34); its size counted by part (no 35);
// and the helpers of shared/single.ts they read it with. The records are invented; the rules are koine's own
// docs/governance/metadata.md, whose kind table has single (T22).

import { describe, expect, it } from 'vitest';
import type { HistoryRecord, Task } from '../../shared/model.ts';
import { join } from '../../extractor/join.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules, withMetadataRules } from '../../extractor/lib/metadata.ts';
import { recordSizeLines, SIZE_FROM } from '../../extractor/sources/front-matter.ts';
import { parseRecord } from '../../extractor/sources/records.ts';
import { draftStage, FREEZE_HEADING, partSizes, sameDirectory, sectionOf, singlePath } from '../../shared/single.ts';
import { check, REAL_PAGE } from './front-matter-harness.ts';

const ctx = parseCtx('0'.repeat(40));
const RULES = parseMetadataRules(REAL_PAGE, ctx).rules;
const T = 'krepi/0.1/F00/T01';
const PATH = 'progress/history/krepi/2026-12-20-f00-t01-single.md';

/** The start side of the head (the draft stage). */
const START_SIDE = ['kind: single', 'date: 2026-12-20', `task: ${T}`, 'baseline: [krepi@abcdef12]', 'denominators: {D2: 4}', 'context: [plans/krepi-0.1.md]'];
/** The close side the completion adds. */
const CLOSE_SIDE = ['date_end: 2026-12-22', 'frozen: koine@0123abcd', 'batch: 1', 'criteria_checked: [D1, D2]', 'criteria_progress: {D2: 4/4}', 'closes: true', 'result: PASS', 'budget_used: 1'];
const FROZEN = [FREEZE_HEADING, '', '- Task ID / 日期与时区：krepi/0.1/F00/T01，2026-12-20', '', '### 冻结判据', '', 'D1：甲。', ''];

/** A single record: the head lines, then the criteria line when completed, the title, 冻结 and (completed) the second section. */
function single(head: string[], completed: boolean, frozenBody: string[] = FROZEN): string {
  return [
    '---', ...head, '---', '',
    ...(completed ? ['本批勾选：D1、D2', ''] : []),
    `# 单份记录：${T}`, '',
    ...frozenBody,
    ...(completed ? ['## 本批的改动', '', '- 日期：2026-12-22。', ''] : []),
  ].join('\n');
}
const draft = () => single(START_SIDE, false);
const complete = () => single([...START_SIDE, ...CLOSE_SIDE], true);

describe('shared/single.ts', () => {
  it('tells the draft stage from the head: a single record without any of frozen, batch, criteria_checked and closes', () => {
    expect(draftStage({ kind: 'single', task: T, baseline: [] })).toBe(true);
    for (const k of ['frozen', 'batch', 'criteria_checked', 'closes']) expect(draftStage({ kind: 'single', [k]: k === 'closes' ? true : 1 }), k).toBe(false);
    expect(draftStage({ kind: 'start', task: T })).toBe(false);
    expect(draftStage(undefined)).toBe(false);
  });

  it('knows a single record\'s path and the same history directory, from the file name only', () => {
    expect(singlePath(PATH)).toBe(true);
    expect(singlePath('progress/history/krepi/2026-12-20-f00-t01-start.md')).toBe(false);
    expect(singlePath('progress/history/krepi/sub/2026-12-20-x-single.md')).toBe(false);
    expect(singlePath('templates/single-record.md')).toBe(false);
    expect(sameDirectory(PATH, 'progress/history/krepi/2026-12-21-f00-t01-start.md')).toBe(true);
    expect(sameDirectory(PATH, 'progress/history/koine/2026-12-21-f00-t01-start.md')).toBe(false);
    expect(sameDirectory('progress/history/krepi/2026-12-20-f00-t01-start.md', 'progress/history/krepi/2026-12-21-f00-t01-start.md')).toBe(false);
  });

  it('cuts the section 冻结 to the next heading of its level and counts the two parts, which add up to the file', () => {
    const text = complete();
    // Its lines up to the next heading of level 2: the subsection 冻结判据 and the empty line before 本批的改动 too.
    expect(sectionOf(text, FREEZE_HEADING)).toBe(FROZEN.join('\n'));
    const parts = partSizes(text)!;
    expect(parts.frozen).toBe(Buffer.byteLength(`${FROZEN.join('\n')}\n`));
    expect(parts.frozen + parts.rest).toBe(Buffer.byteLength(text));
    // The section as the last lines of a file without a final newline.
    const end = `# x\n\n${FREEZE_HEADING}\n\n甲`;
    expect(partSizes(end)).toEqual({ frozen: Buffer.byteLength(`${FREEZE_HEADING}\n\n甲`), rest: Buffer.byteLength('# x\n\n') });
    expect(partSizes('# x\n')).toBeUndefined();
  });
});

describe('the extractor reads a single record from its head (inventory no 28)', () => {
  it('reads kind single from the head, with its keys, criteria and denominators; no title rule derives it', () => {
    const { record: r, diagnostics } = parseRecord(PATH, complete(), ctx, { rules: RULES });
    expect(r).toBeDefined();
    expect([r!.recordKind, r!.fieldConfidence.kind, r!.task, r!.day, r!.dayEnd, r!.batch, r!.checked, r!.closes]).toEqual(['single', 'front-matter', T, '2026-12-20', '2026-12-22', 1, ['D1', 'D2'], true]);
    expect([r!.denominators, r!.baseline, r!.result, r!.budgetUsed, r!.progress]).toEqual([{ D2: { total: 4 } }, ['krepi@abcdef12'], 'PASS', 1, { D2: '4/4' }]);
    expect(r!.extra.context?.map(c => c.path)).toEqual(['plans/krepi-0.1.md']);
    // Before batch 2 the head's kind was an info and the record the title's reading (decision); no warning now.
    expect(diagnostics.filter(d => d.level !== 'info').map(d => `${d.code} ${d.message}`)).toEqual([]);
    expect(diagnostics.filter(d => /kind single/.test(d.message)).map(d => d.message)).toEqual([]);
    // The draft stage: the start side only, no batch and no criteria.
    const d = parseRecord(PATH, draft(), ctx, { rules: RULES }).record!;
    expect([d.recordKind, d.task, d.batch, d.checked, d.closes, d.denominators]).toEqual(['single', T, undefined, [], false, { D2: { total: 4 } }]);
    // The kind is the head's alone (0.3's DD-445): the title of a close record does not make it one, and no reading of the
    // text is left to differ from the head.
    const titled = parseRecord(PATH, complete().replace(/^# .*$/m, `# 关闭记录：${T}`), ctx, { rules: RULES });
    expect([titled.record!.recordKind, titled.diagnostics]).toEqual(['single', []]);
  });

  it('joins a completed single record as its task\'s start (its date) and close (date_end), batch 1 a close batch', () => {
    const r = parseRecord(PATH, complete(), ctx, { rules: RULES }).record!;
    const out = joined(r, 'COMPLETE');
    const t = out.core.entities.find(e => e.id === T) as Task;
    expect([t.started, t.closed, t.records]).toEqual(['2026-12-20', '2026-12-22', [PATH]]);
    expect(t.batches.map(b => [b.n, b.kind, b.checked, b.closes])).toEqual([[1, 'close', ['D1', 'D2'], true]]);
    expect((out.core.entities.find(e => e.id === PATH) as HistoryRecord).recordKind).toBe('single');
    // Without date_end it closed on its date; in the draft stage it started and has no batch.
    const same = parseRecord(PATH, complete().replace('date_end: 2026-12-22\n', ''), ctx, { rules: RULES }).record!;
    expect((joined(same, 'COMPLETE').core.entities.find(e => e.id === T) as Task).closed).toBe('2026-12-20');
    const d = parseRecord(PATH, draft(), ctx, { rules: RULES }).record!;
    const dj = joined(d, 'IN PROGRESS');
    const td = dj.core.entities.find(e => e.id === T) as Task;
    expect([td.started, td.closed, td.batches]).toEqual(['2026-12-20', undefined, []]);
    // No info that its batch is unnumbered (review 1 R1-3): the draft stage has none yet. Another batch kind without one has it.
    const unnumbered = (r: HistoryRecord) => joined(r, 'IN PROGRESS').core.diagnostics.filter(x => x.code === 'join-batch-unnumbered').map(x => x.message);
    expect(dj.core.diagnostics.filter(x => x.code === 'join-batch-unnumbered')).toEqual([]);
    expect(unnumbered({ ...d, recordKind: 'stop' })).toEqual([`${PATH}: stop record of ${T} has no batch number; not listed as a batch`]);
  });
});

describe('front matter by stage (inventory no 34) and size by part (no 35)', () => {
  const required = (text: string) => check({ [PATH]: text }, { page: REAL_PAGE })
    .filter(d => d.src?.path === PATH && d.level === 'error').map(d => `${d.code} ${d.message.replace(/^[^:]+:[0-9]+: /, '')}`);

  it('the draft stage: the start side only, no close-side key required and no criteria line yet', () => {
    expect(required(draft())).toEqual([]);
  });

  it('the reviewable stage: once one close-side key is there, the others and the criteria line are required', () => {
    expect(required(complete())).toEqual([]);
    // frozen alone: the record is complete, batch, criteria_checked and closes are missing.
    const half = single([...START_SIDE, 'frozen: koine@0123abcd'], false);
    expect(required(half)).toEqual([
      'front-matter-required missing keys for kind single: batch, closes, criteria_checked',
      'front-matter-key exactly one of criteria_checked and criteria_unchecked is given (TS-09)',
      'record-criteria-line the front matter is followed by an empty line, the criteria line, an empty line and the title',
    ]);
  });

  it('counts a single record\'s two parts apart: over 16 KiB whole, each part under it, no error', () => {
    const pad = (n: number) => `${'甲'.repeat(Math.floor(n / 3))}${'x'.repeat(n % 3)}`;
    const big = (frozen: number, rest: number) => single([...START_SIDE, ...CLOSE_SIDE].map(l => l.replace('2026-12-20', SIZE_FROM)), true,
      [...FROZEN.slice(0, -1), pad(frozen), '']).replace('- 日期：2026-12-22。', `- 日期：2026-12-22。${pad(rest)}`);
    const path = PATH.replace('2026-12-20', SIZE_FROM);
    const sized = (text: string) => check({ [path]: text }, { page: REAL_PAGE }).filter(d => d.code === 'record-size');
    const both = big(9000, 9000);
    expect(Buffer.byteLength(both)).toBeGreaterThan(16384);
    const parts = partSizes(both)!;
    expect([parts.frozen > 8192 && parts.frozen <= 16384, parts.rest > 8192 && parts.rest <= 16384]).toEqual([true, true]);
    // Each part over 8 KiB: an info for each, no error.
    expect(sized(both).map(d => [d.level, d.message.replace(/^[^:]+:1: /, '').replace(/ has [0-9]+ bytes.*$/, '')])).toEqual([
      ['info', 'the single record\'s section 冻结'], ['info', 'the rest of the single record (its head, the criteria line, the title and the other sections)'],
    ]);
    expect(recordSizeLines(sized(both))).toEqual([`${path}: ${parts.frozen} bytes (section 冻结)`, `${path}: ${parts.rest} bytes (the rest)`].sort());
    // One part over 16 KiB: an error naming it.
    const over = big(17000, 100);
    const o = sized(over);
    expect(o.map(d => d.level)).toEqual(['error']);
    expect(o[0].message).toBe(`${path}:1: the single record's section 冻结 has ${partSizes(over)!.frozen} bytes, more than 16384 (16 KiB), the two parts counted apart (ADR-0083 decision 17); `
      + 'write one line of evidence per criterion, move long tables and frozen lists to a data file under progress/data/ and leave run details to the PR (TS-19, ADR-0073; docs/governance/metadata.md#历史记录)');
    // Another kind of the same size is counted whole.
    const batch = both.replace('kind: single', 'kind: batch').replace(`${FREEZE_HEADING}\n`, '## 冻结前\n');
    expect(check({ [path.replace('-single', '-batch1')]: batch }, { page: REAL_PAGE }).filter(d => d.code === 'record-size').map(d => d.level)).toEqual(['error']);
  });
});

/** The join of joinInput, the page's rules the run's (its criteria-line kinds, single among them). */
const joined = (r: HistoryRecord, work: Task['work']) => withMetadataRules(RULES, () => join(joinInput(r, work)));

/** The join's input for one task of krepi 0.1 with `r` its only record and `work` its status. */
function joinInput(r: HistoryRecord, work: Task['work']) {
  const SHA = '0'.repeat(40);
  const at = (path: string, line?: number) => ({ repo: 'casxi-build', path, sha: SHA, ...(line ? { line } : {}) });
  const task: Task = {
    id: T, kind: 'task', title: 'T1', project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F00', stream: 'F', deliverable: 'x', deps: [], depsRaw: '—',
    criteria: [`${T}#D1`, `${T}#D2`], excludes: '—', budget: { raw: 'S' }, queue: 1, work: 'PLANNED', result: 'NOT RUN', statusHistory: [], records: [], batches: [],
    prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', 9),
  };
  const entity = (x: object) => x as unknown as Task;
  return {
    generatedAt: '2026-12-23T10:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: SHA, ref: 'origin/main', url: 'https://github.com/casxi-lab/koine' }],
    plans: {
      entities: [
        entity({ id: 'krepi', kind: 'project', title: 'krepi', project: 'krepi', displayName: 'casξ · krepi', role: '内核', state: 'active', versions: ['krepi@0.1'], repo: { owner: 'casxi-lab', name: 'krepi' } }),
        entity({ id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', version: '0.1', order: 0, phase: 'active', instantiated: true, checkpoints: [], milestones: ['krepi/0.1/F00'], scopeItems: [], stages: [], src: at('plans/krepi.md', 10) }),
        entity({ id: 'krepi/0.1/F00', kind: 'milestone', title: 'F00', project: 'krepi', version: 'krepi@0.1', stream: 'F', number: '00', outcome: '', closeCondition: '', tasks: [T], work: 'PLANNED', result: 'NOT RUN', statusHistory: [], src: at('plans/krepi-0.1.md', 5) }),
        task,
      ],
      edges: [], diagnostics: [],
    },
    status: {
      entities: [], edges: [], diagnostics: [], archived: {}, next: {}, nextItems: [], active: [], checkpoints: {}, pages: [], projects: [], stages: [],
      status: { [T]: { id: T, kind: 'task' as const, work, result: work === 'COMPLETE' ? 'PASS' as const : 'NOT RUN' as const, page: 'progress/projects/krepi-0.1.md', src: at('progress/projects/krepi-0.1.md', 40) } },
    },
    adrs: { entities: [], edges: [], diagnostics: [], adrs: [] },
    records: { entities: [r], edges: [], diagnostics: [] },
    docs: { part: { entities: [], edges: [], diagnostics: [] }, shards: {}, backlinks: {}, searchDocs: [] },
    components: { part: { entities: [], edges: [], diagnostics: [] }, events: [], repos: [] },
    timeline: { timeline: { commits: [], events: [], burnup: {} }, part: { entities: [], edges: [], diagnostics: [] }, statusHistory: {}, pathTimes: {}, registerTimes: {} },
    diagnostics: [],
  } as unknown as Parameters<typeof join>[0];
}

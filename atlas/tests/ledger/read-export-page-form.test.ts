// A switched project's rendered page read as its status page writes it (koine/0.3/A05/T02 inventory no 75): the export
// writes the page's relative links relative to snapshot/<project>-<stage>/status.md (`../history/…` becomes
// `../../progress/history/…`, 12 characters more a link), so the extractor counts a status note's characters and
// resolves its links with the links rebased to the status page's place, progress/projects/<project>-<stage>.md. Before
// it did, a note of 300 characters with five links was an error after the cutover (stage-status-note) and a 记入 link to
// a heading of the page named the snapshot (join-dangling-ref).
//
// The cell texts the ledger took from sessions, as the export writes them into that page (koine/0.3/A05/T06 D1 (d), D4;
// 0.3's DD-407): a pipe escaped, so the row is as wide as its header; an `origin` that links a record not merged yet is
// refused by the writing tool's preview (here the local one), so no such link reaches the page (join-dangling-ref).

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Answer } from '../../ledger/agent/agent.ts';
import { KoineMain } from '../../ledger/agent/koine-main.ts';
import { localAgent } from '../../ledger/write/local.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { Core, OwnerDecision } from '../../shared/model.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { withTableSpec } from '../../extractor/lib/spec.ts';
import { gitReplayIO } from '../../extractor/timeline.ts';
import { extractSample } from '../lib/sample-tree.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { ReadRepo, TS } from './fixture-read.ts';

const LIMIT = { timeout: 300_000 };

const bundle = async (r: ReadRepo, rev: string): Promise<Core> => (await extractSample(r.work, rev, path.join(mkdtempSync(path.join(tmpdir(), 'rp-')), 'data'))).core;
/** The stage-status-note errors without their place (the page and line differ across the cutover). */
const notes = (c: Core) => c.diagnostics.filter(d => d.code === 'stage-status-note').map(d => [d.level, d.message.replace(/^\S+:\d+: /, '')]);
const dangling = (c: Core) => c.diagnostics.filter(d => d.code === 'join-dangling-ref').map(d => d.message).sort();

/** `text` filled with 甲 to `length` characters. */
const fill = (text: string, length: number) => text + '甲'.repeat(length - [...text].length);
const links = (n: number) => Array.from({ length: n }, (_, i) => `[记录 ${i + 1}](../history/koine/2026-12-05-g00-t04-start.md)`).join('、');

/**
 * The samples with three changes on koine's page, exported, then koine's cutover: a note of 300 characters with five
 * links (360 in the snapshot), one of 301 with one link (313 in the snapshot), and OD-D274's 记入 linking the page's own
 * heading as koine's live page does; the bundles before and after the cutover.
 */
async function setUp(r: ReadRepo): Promise<{ before: Core; after: Core }> {
  const page = r.read('progress/projects/koine-0.3.md');
  const at300 = fill(`批 1 勾选 D1，纯等待负责人决定；${links(5)}；`, 300);
  const at301 = fill(`已开工，未勾选；${links(1)}；`, 301);
  const changed = page
    .replace(/(\| koine\/0\.3\/G00\/T04 \| IN PROGRESS \| NOT RUN \| )[^\n]*( \|)\n/, `$1${at300}$2\n`)
    .replace(/(\| koine\/0\.3\/A05\/T01 \| IN PROGRESS \| NOT RUN \| )[^\n]*( \|)\n/, `$1${at301}$2\n`)
    .replace(/(\| OD-D274 \|[^\n]*\.md#负责人的决定\))( \|)/, '$1、[活动位数](#活动位数)$2');
  expect([changed.includes(at300), changed.includes(at301), changed.includes('、[活动位数](#活动位数) |')]).toEqual([true, true, true]);
  const a = r.merge({ 'progress/projects/koine-0.3.md': changed });
  await r.exportAt(a);
  // the export writes the links relative to its snapshot
  expect(r.git('show', 'ledger:snapshot/koine-0.3/status.md')).toContain('](../../progress/history/koine/2026-12-05-g00-t04-start.md)');
  const c = r.cutover('koine');
  return { before: await bundle(r, a), after: await bundle(r, c) };
}

describe('the rendered page is read as the status page writes it (no 75)', () => {
  const r = new ReadRepo();
  let set: Promise<{ before: Core; after: Core }>;
  beforeAll(() => {
    set = setUp(r);
  });
  afterAll(() => r.remove());

  it('counts a status note as the page writes it (stage-status-note)', LIMIT, async () => {
    const { before, after } = await set;
    const over = [['error', 'status note for koine/0.3/A05/T01 has 301 characters, limit 300']];
    expect(notes(before)).toEqual(over);
    expect(notes(after)).toEqual(over);
    // the error points into the export, at the rendered page
    expect(after.diagnostics.find(d => d.code === 'stage-status-note')?.src?.path).toBe('snapshot/koine-0.3/status.md');
  });

  it('resolves a link to the page\'s own heading to the status page (decidedBy, join-dangling-ref)', LIMIT, async () => {
    const { before, after } = await set;
    const od = (x: Core) => x.entities.find(e => e.id === 'OD-D274') as OwnerDecision;
    expect(od(before).decidedBy).toEqual(['progress/history/koine/2026-12-05-a05-t00-close.md', 'progress/projects/koine-0.3.md']);
    expect(od(after).decidedBy).toEqual(od(before).decidedBy);
    expect(dangling(after).filter(m => m.includes('snapshot/'))).toEqual([]);
    expect(dangling(after)).toEqual(dangling(before));
  });

  it('replays the rendered page as the page writes it: a note it records is the page\'s (status history)', LIMIT, async () => {
    await set;
    const blob = r.git('rev-parse', 'ledger:snapshot/koine-0.3/status.md').trim();
    // without the parse cache, which keeps a page by its blob and would answer for an earlier reading (review 1 M-2)
    vi.stubEnv('ATLAS_CACHE', 'off');
    try {
      const snap = await withTableSpec(TS, () => gitReplayIO(new GitRepo(r.work, 'casxi-build')).page(blob, 'snapshot/koine-0.3/status.md'));
      const note = snap.rows.find(x => x.id === 'koine/0.3/G00/T04')?.note;
      expect([...(note ?? '')].length).toBe(300);
      expect(note).toContain('](../history/koine/2026-12-05-g00-t04-start.md)');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

/** The ledger after koine's cutover at `c`: the cutover event and DD's lease (main group), then `more`. */
const afterCutover = (c: string, more: EventDraft[] = []): EventDraft[] => [
  { type: 'cutover', project: 'koine', subject: 'koine', payload: { stage: '0.3', commit: c, deadline: '2027-01-06' } },
  { type: 'id.lease', project: 'koine', subject: 'DD', payload: { from: 290, to: 300 }, mode: 'ledger' },
  ...more,
];
/** A finding the ledger registered on koine 0.3 after the cutover, with the cells given. */
const finding = (id: string, cells: { origin?: string; text?: string }): EventDraft => ({
  type: 'finding.open', project: 'koine', subject: id, mode: 'ledger',
  payload: { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: cells.origin ?? '`koine/0.3/A05/T01` 批 2（koine#2，合并前登记）', text: cells.text ?? '样例', suggestion: '样例', assignees: [] },
});

describe('the cell texts the export writes into the rendered page (DD-407; koine/0.3/A05/T06 D1 (d), D4)', () => {
  const repos: ReadRepo[] = [];
  afterAll(() => repos.forEach(x => x.remove()));

  it('a pipe in a finding the ledger registered: the export escapes it, and the extractor reads the row as wide as its header (table-row-width; design row 6)', LIMIT, async () => {
    const x = new ReadRepo();
    repos.push(x);
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    // DD-405's first registration (seq 6609), the event made here, not previewed (KD-239: the cell keeps its escapes)
    const text = '`overviewRow` 只认迁移之前的变体（`| casξ · <项目> | 见台账 |`）；已转义的照所写：`a\\|b`';
    await x.exportAt(a, afterCutover(c, [finding('DD-290', { text })]));
    const wide = (await bundle(x, c)).diagnostics.filter(d => d.code === 'table-row-width');
    expect.soft(wide.map(d => [d.level, d.src?.path, d.message])).toEqual([]);
    const row = x.git('show', 'ledger:snapshot/koine-0.3/status.md').split('\n').find(l => l.startsWith('| DD-290 |'));
    expect(row).toContain('| （中）`overviewRow` 只认迁移之前的变体（`\\| casξ · <项目> \\| 见台账 \\|`）；已转义的照所写：`a\\|b` |');
  });

  it('an origin that links a record not merged yet: the local preview refuses it, naming the cell, so the export holds no such link (join-dangling-ref; design rows 8, 21)', LIMIT, async () => {
    const x = new ReadRepo();
    repos.push(x);
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const { events } = await x.exportAt(a, afterCutover(c));
    // DD-404's first registration (seq 6608): its record's path, before the record's pull request merged
    const record = 'progress/history/koine/2026-12-08-a05-t01-batch2.md';
    const draft = finding('DD-290', { origin: `\`koine/0.3/A05/T01\` [批 2](/${record}#发现)（批 2 写作者）` });
    const answer = await localPreview(x, c, events, { type: draft.type, subject: draft.subject, payload: draft.payload });
    expect.soft(answer.outcomes?.[0]).toMatchObject({
      status: 'refused', code: 'cell-origin', reason: expect.stringContaining(`payload.origin (T14 来源), cell-origin: a link the rendered page resolves to ${record}, which is not a file of koine's main`),
    });
    // what the preview let through is exported (a refused draft: none)
    await x.exportAt(a, afterCutover(c, answer.ok ? [draft] : []));
    const dangling = (await bundle(x, c)).diagnostics.filter(d => d.code === 'join-dangling-ref' && d.message.includes(record));
    expect(dangling.map(d => [d.level, d.message])).toEqual([]);
    // the same finding citing the pull request instead (as the corrections of seq 6613–6615 wrote it) passes and reads clean
    const cited = finding('DD-291', { origin: '`koine/0.3/A05/T01` 批 2 批次记录（koine#2，合并前登记；记录合并后由其 `findings` 记入）' });
    expect((await localPreview(x, c, events, { type: cited.type, subject: cited.subject, payload: cited.payload })).ok).toBe(true);
  });
});

/**
 * The writing tool's local preview (ledger/write/local.ts: the ledger agent's code, with the pages and the files of main
 * at `rev` as KoineMain reads them) of `draft` on `events`, from a koine worktree.
 */
async function localPreview(r: ReadRepo, rev: string, events: LedgerEvent[], draft: Record<string, unknown>): Promise<Answer> {
  const pages = await new KoineMain(r.work).read(rev);
  return localAgent({ pages, events }, '/w', () => '2026-12-09T10:00:00Z').handle({ op: 'preview', actor: { session: 'project', label: 'calculator-1' }, events: [draft] }, '/w/koine/0.3-a05-t06');
}

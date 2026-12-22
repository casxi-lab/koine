// The timeline of a stage split by milestone (ADR-0066 decision 5; DD-176 of koine/0.2/A01/T02): a commit that
// changes only a milestone page counts for the stage, and the split itself moves rows without
// adding or removing tasks. SYNTHETIC history in the shape of timeline.test.ts's.

import { beforeAll, describe, expect, it } from 'vitest';
import type { GitChange, GitCommit } from '../../extractor/lib/git.ts';
import { ZERO_SHA } from '../../extractor/lib/git.ts';
import { parseStatusSnapshot, replayHistory, timelineEntities, type RecordHead, type Replay, type ReplayIO } from '../../extractor/timeline.ts';
import { parseRecordHead } from '../../extractor/old-reading/timeline.ts';

const PAGE = 'progress/projects/krepi-0.1.md';
const PAGE_F00 = 'progress/projects/krepi-0.1-f00.md';
const PLAN = 'plans/krepi-0.1.md';
const PLAN_F00 = 'plans/krepi-0.1-f00.md';
const T00 = 'krepi/0.1/F00/T00', T01 = 'krepi/0.1/F00/T01', M00 = 'krepi/0.1/F00';
const row = (id: string, work: string, result: string) => `| ${id} | ${work} | ${result} | — |`;
const table = (rows: string[]) => ['| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', ...rows];
const page = (rows: string[]) => ['# krepi 0.1 阶段：当前状态', '', '## 里程碑', '', ...table(rows), ''].join('\n');
const milestonePage = (rows: string[]) => ['# krepi/0.1/F00 基座', '', '[krepi 0.1 阶段：当前状态](krepi-0.1.md) 的里程碑页。', '', ...table(rows), ''].join('\n');
const blob = (n: number) => n.toString(16).padStart(40, 'b');
const sha = (n: number) => n.toString(16).padEnd(40, 'c');

const texts = new Map<string, string>([
  // Before the split: milestone and task rows on one page.
  [blob(1), page([row(M00, 'IN PROGRESS', 'NOT RUN'), row(T00, 'COMPLETE', 'PASS'), row(T01, 'PLANNED', 'NOT RUN')])],
  // The split: the index page keeps the milestone row, the milestone page holds the task rows.
  [blob(2), page([row(M00, 'IN PROGRESS', 'NOT RUN')])],
  [blob(3), milestonePage([row(T00, 'COMPLETE', 'PASS'), row(T01, 'PLANNED', 'NOT RUN')])],
  // Only the milestone page changes.
  [blob(4), milestonePage([row(T00, 'COMPLETE', 'PASS'), row(T01, 'IN PROGRESS', 'NOT RUN')])],
  [blob(10), '# krepi 0.1 阶段里程碑\n'],
]);
const io: ReplayIO = {
  async page(b) { return parseStatusSnapshot(texts.get(b) ?? ''); },
  async head(b): Promise<RecordHead> { return parseRecordHead(texts.get(b) ?? ''); },
};
const change = (status: GitChange['status'], path: string, b: string, oldBlob = ZERO_SHA): GitChange => ({
  status, path, blob: b, oldBlob, mode: '100644', oldMode: status === 'A' ? '000000' : '100644',
});
function commitOf(n: number, iso: string, changes: GitChange[], pr?: { number: number; branch: string; title: string }): GitCommit {
  return {
    sha: sha(n), parents: pr ? [sha(n - 1), sha(100 + n)] : n > 1 ? [sha(n - 1)] : [], t: iso, ct: Date.parse(iso) / 1000,
    author: 'A', authorEmail: 'a@example.org', subject: pr ? `Merge pull request #${pr.number} from o/${pr.branch}` : `docs: commit ${n}`,
    body: pr?.title ?? '', ...(pr ? { pr: { number: pr.number, owner: 'o', branch: pr.branch, title: pr.title } } : {}),
    changes,
  };
}

// The PR titles and branches name no project: the pages they change tell it.
const LOG: GitCommit[] = [
  commitOf(1, '2026-12-01T10:00:00-08:00', [change('A', PLAN, blob(10)), change('A', PAGE, blob(1))]),
  commitOf(2, '2026-12-02T10:00:00-08:00', [
    change('M', PLAN, blob(10), blob(10)), change('A', PLAN_F00, blob(10)), change('M', PAGE, blob(2), blob(1)), change('A', PAGE_F00, blob(3)),
  ], { number: 2, branch: 'docs/split', title: 'docs: split the pages' }),
  commitOf(3, '2026-12-02T11:00:00-08:00', [change('M', PAGE_F00, blob(4), blob(3))], { number: 3, branch: 'docs/row', title: 'docs: a row' }),
  commitOf(4, '2026-12-02T12:00:00-08:00', [change('M', PLAN_F00, blob(10), blob(10))], { number: 4, branch: 'docs/plan', title: 'docs: a task row' }),
];

describe('replayHistory (a stage split by milestone)', () => {
  let r: Replay;
  beforeAll(async () => { r = await replayHistory(LOG, io, { lastDay: '2026-12-02' }); });
  const at = (n: number) => r.events.filter(e => e.commit === sha(n)).map(e => `${e.kind} ${e.entity}${e.from ? ` ${e.from}` : ''}${e.to ? ` → ${e.to}` : ''}`);

  it('moves rows to the milestone pages without adding or removing tasks, with one plan change', () => {
    expect(at(2)).toEqual(['plan-changed krepi@0.1']);
    expect(r.statusHistory[T00].map(c => c.commit)).toEqual([sha(1)]);
  });

  it('counts a commit that changes only a milestone page for the stage', () => {
    expect(at(3)).toEqual([`task-status ${T01} PLANNED / NOT RUN → IN PROGRESS / NOT RUN`]);
    expect(at(4)).toEqual(['plan-changed krepi@0.1']);
    const prs = timelineEntities(r, { key: 'casxi-build', url: 'https://github.com/o/casxi-build' }).entities.filter(e => e.kind === 'pr');
    expect(prs.map(p => [p.id, (p as { project?: string }).project])).toEqual([
      ['casxi-build#2', 'krepi'], ['casxi-build#3', 'krepi'], ['casxi-build#4', 'build'],
    ]);
    expect(r.events.find(e => e.commit === sha(4))).toMatchObject({ project: 'krepi', pr: 'casxi-build#4' });
    expect(new Set(r.events.map(e => e.id)).size).toBe(r.events.length);
  });
});

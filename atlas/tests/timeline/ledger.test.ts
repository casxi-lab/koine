// The replay of a switched project (koine/0.3/A05/T02 D3; inventory no 30, 59, 113–122): from the commit whose ledger
// effectivity table switches it, its current stage is read from the rendered page of the export as it was at each
// commit's time (ReplayIO.ledger), held as one more tracked page; the pointer page holds no rows. So the cutover adds or
// removes nothing, a change the ledger exported between two commits shows at the next one, a stage closed after the
// switch keeps its last rendered page, and a rollback reads the page again. SYNTHETIC history in the shape of
// timeline.test.ts's; the export is a stand-in of the `ledger` branch.

import { beforeAll, describe, expect, it } from 'vitest';
import type { GitChange, GitCommit } from '../../extractor/lib/git.ts';
import { ZERO_SHA } from '../../extractor/lib/git.ts';
import type { LedgerState } from '../../extractor/lib/ledger-view.ts';
import { parseStatusSnapshot, recordHead, replayHistory, type LedgerHistory, type RecordHead, type Replay, type ReplayIO } from '../../extractor/timeline.ts';

const PAGE = 'progress/projects/koine-0.3.md';
const RENDERED = 'snapshot/koine-0.3/status.md';
const TRACKING = 'docs/governance/tracking.md';
const PLAN = 'plans/koine-0.3.md';
const M = 'koine/0.3/G00', T03 = 'koine/0.3/G00/T03', T04 = 'koine/0.3/G00/T04';
const row = (id: string, work: string, result: string) => `| ${id} | ${work} | ${result} | — |`;
const table = (rows: string[]) => ['| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', ...rows];
const page = (title: string, rows: string[]) => [`# ${title}`, '', '## 任务', '', ...table(rows), ''].join('\n');
const blob = (n: number) => n.toString(16).padStart(40, 'b');
const sha = (n: number) => n.toString(16).padEnd(40, 'c');
const ledgerSha = (n: number) => n.toString(16).padEnd(40, 'e');
const iso = (h: number) => `2026-12-07T${String(h).padStart(2, '0')}:00:00-08:00`;
const ct = (h: number) => Date.parse(iso(h)) / 1000;

const texts = new Map<string, string>([
  [blob(1), page('koine 0.3', [row(M, 'IN PROGRESS', 'NOT RUN'), row(T03, 'COMPLETE', 'PASS'), row(T04, 'IN PROGRESS', 'NOT RUN')])],
  [blob(2), '# koine 0.3（指向页）\n\n## 任务\n\n本节的内容在 atlas 台账。\n'],
  // the page rendered back by the rollback
  [blob(3), page('koine 0.3', [row(M, 'COMPLETE', 'PASS'), row(T03, 'COMPLETE', 'PASS'), row(T04, 'COMPLETE', 'PASS')])],
  // the rendered pages of the export: as the page at the cutover, then T04 COMPLETE, then a row it cannot read
  [blob(11), page('koine 0.3（由台账生成，非权威）', [row(M, 'IN PROGRESS', 'NOT RUN'), row(T03, 'COMPLETE', 'PASS'), row(T04, 'IN PROGRESS', 'NOT RUN')])],
  [blob(12), page('koine 0.3（由台账生成，非权威）', [row(M, 'COMPLETE', 'PASS'), row(T03, 'COMPLETE', 'PASS'), row(T04, 'COMPLETE', 'PASS')])],
  // the export's 13:00 page: one fault of each kind the replay judges a page version for (no 113–122)
  [blob(13), [page('koine 0.3（由台账生成，非权威）', [
    row(M, 'COMPLETE', 'PASS'), row(T03, 'COMPLETE', 'PASS'), row(T04, 'DONE', 'SOMEHOW'), row(T03, 'COMPLETE', 'PASS'), '| 不是编号 | PLANNED | NOT RUN | — |', `| ${T04} | PLANNED |`,
  ]).trimEnd(), '', '## 待负责人决定', '', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |',
  '| OD-D290 | 甲 | 乙 | 丙 |', '| OD-D290 | 甲 | 乙 | 丙 |', '| X-1 | 甲 | 乙 | 丙 |', '',
  '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |',
  '| DD-200 | 2026-11-30 | OPEN | 样例 | （中）甲 | 乙 | — |', '| DD-200 | 2026-11-30 | OPEN | 样例 | （中）重复 | 乙 | — |',
  '| D-1 | 2026-11-30 | OPEN | 样例 | （中）编号 | 乙 | — |', '| DD-201 | 2026-11-30 | 搁置 | 样例 | （中）状态 | 乙 | — |', ''].join('\n')],
  [blob(20), '# koine 0.3 阶段里程碑\n'],
  // tracking.md versions: the blob names the effectivity table it holds
  [blob(30), 'none'], [blob(31), 'koine 0.3 台账'], [blob(32), 'koine 0.4 台账'], [blob(33), 'koine 0.4 已回退'],
]);
/** The export: the rendered page of koine 0.3 by the time each ledger commit was written. */
const EXPORTS = [{ h: 9, blob: blob(11), commit: ledgerSha(1) }, { h: 10, blob: blob(12), commit: ledgerSha(2) }, { h: 13, blob: blob(13), commit: ledgerSha(3) }];
const ledger: LedgerHistory = {
  async rows(b) {
    const m = /^(\w+) (\d+\.\d+) (台账|已回退)$/.exec(texts.get(b) ?? '');
    return m ? [{ project: m[1], stage: m[2], state: m[3] as LedgerState }] : [];
  },
  async page(project, stage, at) {
    if (project !== 'koine' || stage !== '0.3') return undefined;
    const e = EXPORTS.filter(x => ct(x.h) <= at).at(-1);
    return e ? { blob: e.blob, commit: e.commit } : undefined;
  },
};
const io: ReplayIO = {
  async page(b) { return parseStatusSnapshot(texts.get(b) ?? ''); },
  async head(b): Promise<RecordHead> { return recordHead(texts.get(b) ?? ''); },
  ledger,
};
const change = (status: GitChange['status'], path: string, b: string, oldBlob = ZERO_SHA): GitChange => ({
  status, path, blob: b, oldBlob, mode: '100644', oldMode: status === 'A' ? '000000' : '100644',
});
function commitOf(n: number, h: number, changes: GitChange[]): GitCommit {
  return {
    sha: sha(n), parents: n > 1 ? [sha(n - 1), sha(100 + n)] : [], t: iso(h), ct: ct(h), author: 'A', authorEmail: 'a@example.org',
    subject: `Merge pull request #${n} from o/b${n}`, body: `docs: ${n}`, pr: { number: n, owner: 'o', branch: `b${n}`, title: `docs: ${n}` }, changes,
  };
}

const LOG: GitCommit[] = [
  commitOf(1, 8, [change('A', PLAN, blob(20)), change('A', PAGE, blob(1)), change('A', TRACKING, blob(30))]),
  // the cutover: the table switches koine at 0.3, the page becomes a pointer page
  commitOf(2, 9, [change('M', TRACKING, blob(31), blob(30)), change('M', PAGE, blob(2), blob(1))]),
  // a commit that changes no page: the export wrote T04 COMPLETE at 10:00
  commitOf(3, 11, [change('A', 'progress/history/koine/2026-12-07-g00-t04-close.md', blob(20))]),
  // the next stage: the table names 0.4; 0.3 keeps its last rendered page (the export's 13:00 one is not read)
  commitOf(4, 14, [change('M', TRACKING, blob(32), blob(31)), change('A', 'plans/koine-0.4.md', blob(20))]),
  // the rollback: 已回退, the page rendered back
  commitOf(5, 15, [change('M', TRACKING, blob(33), blob(32)), change('M', PAGE, blob(3), blob(2))]),
];

describe('replayHistory of a switched project (no 30, 59, 113–122)', () => {
  let r: Replay;
  beforeAll(async () => { r = await replayHistory(LOG, io, { lastDay: '2026-12-07' }); });

  it('the cutover, the next stage and the rollback add or remove nothing', () => {
    expect(r.events.filter(e => e.kind === 'task-removed' || e.kind === 'task-added').map(e => [e.commit, e.kind, e.entity])).toEqual([
      [sha(1), 'task-added', T03], [sha(1), 'task-added', T04],
    ]);
  });

  it('a change the export wrote between two commits shows at the next one, read from the rendered page', () => {
    expect(r.events.filter(e => e.kind === 'task-status' || e.kind === 'milestone-status').map(e => [e.commit, e.entity, e.from, e.to])).toEqual([
      [sha(1), M, undefined, 'IN PROGRESS / NOT RUN'],
      [sha(3), M, 'IN PROGRESS / NOT RUN', 'COMPLETE / PASS'], [sha(3), T04, 'IN PROGRESS / NOT RUN', 'COMPLETE / PASS'],
    ]);
    expect(r.statusHistory[T04].map(c => [c.commit, c.work])).toEqual([[sha(1), 'IN PROGRESS'], [sha(3), 'COMPLETE']]);
  });

  it('the rows are the rendered page\'s while switched, and the page\'s again after the rollback', () => {
    expect(r.rows.get(T04)?.page).toBe(PAGE);
    expect(r.pages.has(RENDERED)).toBe(false);
  });

  it('a rendered page\'s version is judged as a page\'s, its source the ledger commit it was read at (no 113–122)', async () => {
    // switched to the end: the export's 13:00 page (a row it cannot read) is read at the next commit
    const kept = await replayHistory([...LOG.slice(0, 3), commitOf(4, 14, [change('A', 'progress/history/koine/x.md', blob(20))])], io, { lastDay: '2026-12-07' });
    expect(kept.rows.get(T04)?.page).toBe(RENDERED);
    const judged = kept.diagnostics.filter(d => d.src?.path === RENDERED);
    expect([...new Set(judged.map(d => d.code))].sort()).toEqual([
      'finding-bad-id', 'finding-duplicate', 'finding-state-vocabulary', 'od-bad-id', 'od-duplicate', 'status-row-duplicate', 'status-row-id', 'status-vocabulary', 'table-row-width',
    ]);
    expect(judged.filter(d => d.code === 'status-vocabulary').map(d => d.message)).toEqual([`${T04}: 工作状态 "DONE" is not in the vocabulary`, `${T04}: 验证结果 "SOMEHOW" is not in the vocabulary`]);
    expect(new Set(judged.map(d => d.src?.sha))).toEqual(new Set([ledgerSha(3)]));
  });
});

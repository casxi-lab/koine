// The tasks and project of a koine PR before and after koine's switch to the ledger (koine/0.3/A02/T01 D2, D3): before it
// its title and branch name them (old-reading/, reason pr-before-switch); from the commit that switches koine in the
// effectivity table on, they are those of the records the PR adds, after a rollback too (OD-D653). A record without front
// matter is read by its H1 before the switch only. SYNTHETIC history in the shape of ledger.test.ts's.

import { beforeAll, describe, expect, it } from 'vitest';
import type { GitChange, GitCommit } from '../../extractor/lib/git.ts';
import { ZERO_SHA } from '../../extractor/lib/git.ts';
import type { LedgerState } from '../../extractor/lib/ledger-view.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { parseStatusSnapshot, recordHead, replayHistory, snapshotColumns, type LedgerHistory, type Replay, type ReplayIO } from '../../extractor/timeline.ts';

const PAGE = 'progress/projects/koine-0.3.md', TRACKING = 'docs/governance/tracking.md';
const T03 = 'koine/0.3/G00/T03', T04 = 'koine/0.3/G00/T04';
const RECORDS = 'progress/history/koine';
const row = (id: string) => `| ${id} | IN PROGRESS | NOT RUN | — |`;
const blob = (n: number) => n.toString(16).padStart(40, 'b');
const sha = (n: number) => n.toString(16).padEnd(40, 'c');

const KOSMO_PAGE = 'progress/projects/kosmo-0.2.md';

const FINDINGS = ['# koine 0.3', '', '## 发现登记', '', '| 编号 | 日期 | 发现 | 建议归属 |', '| --- | --- | --- | --- |', '| DD-01 | 2026-12-07 | x | 已处置 |', ''].join('\n');

const texts = new Map<string, string>([
  [blob(1), ['# koine 0.3', '', '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', row('koine/0.3/G00'), row(T03), row(T04), ''].join('\n')],
  [blob(2), '# koine 0.3 阶段里程碑\n'],
  // a record whose front matter names T03 and whose H1 names T04; one with an H1 only
  [blob(3), `---\nkind: batch\ntask: ${T03}\n---\n\n# 批次记录：${T04} 批 1\n`],
  [blob(4), `# 批次记录：${T04} 批 1\n`],
  [blob(5), `---\nkind: maintenance\n---\n\n# 维护记录：${T04}\n`],
  // tracking.md versions: the row of koine in the effectivity table each holds
  [blob(30), 'none'], [blob(31), 'koine 0.3 台账'], [blob(32), 'koine 0.3 已回退'],
  [blob(33), 'koine 0.4 台账'], [blob(34), 'koine 0.4 已回退'],
  // a page whose findings' states only 建议归属 words
  [blob(40), FINDINGS],
]);
const ledger: LedgerHistory = {
  async rows(b) {
    const m = /^(\w+) (\d+\.\d+) (台账|已回退)$/.exec(texts.get(b) ?? '');
    return m ? [{ project: m[1], stage: m[2], state: m[3] as LedgerState }] : [];
  },
  async page() { return undefined; },
};
const io: ReplayIO = { async page(b) { return parseStatusSnapshot(texts.get(b) ?? ''); }, async head(b) { return recordHead(texts.get(b) ?? ''); }, ledger };
const add = (path: string, b: string): GitChange => ({ status: 'A', path, blob: b, oldBlob: ZERO_SHA, mode: '100644', oldMode: '000000' });
const edit = (path: string, b: string, old: string): GitChange => ({ status: 'M', path, blob: b, oldBlob: old, mode: '100644', oldMode: '100644' });
/** The merge of PR `n`, whose title and branch name `task` of koine 0.3. */
function pr(n: number, task: string, changes: GitChange[]): GitCommit {
  const t = `2026-12-07T${String(7 + n).padStart(2, '0')}:00:00-08:00`, title = `docs(${task}): x`, branch = `koine/0.3-${task.split('/').slice(2).join('-').toLowerCase()}`;
  return {
    sha: sha(n), parents: n > 1 ? [sha(n - 1), sha(100 + n)] : [], t, ct: Date.parse(t) / 1000, author: 'A', authorEmail: 'a@example.org',
    subject: `Merge pull request #${n} from o/${branch}`, body: title, pr: { number: n, owner: 'o', branch, title }, changes,
  };
}
const LOG = [
  pr(1, T04, [add('plans/koine-0.3.md', blob(2)), add(PAGE, blob(1)), add(TRACKING, blob(30))]),
  pr(2, T04, [add(`${RECORDS}/2026-12-07-g00-t04-batch1.md`, blob(4))]),
  // the switch itself, and what follows it: no record, a record of another task than the title's, a record with an H1 only
  pr(3, T04, [edit(TRACKING, blob(31), blob(30))]),
  pr(4, T04, [add('README.md', blob(2))]),
  pr(5, T04, [add(`${RECORDS}/2026-12-07-g00-t03-batch1.md`, blob(3))]),
  pr(6, T04, [add(`${RECORDS}/2026-12-07-g00-t04-batch2.md`, blob(4))]),
  // the rollback
  pr(7, T04, [edit(TRACKING, blob(32), blob(31))]),
];
// The switch (no record), another project's status page with a koine record, an edited record, a maintenance record, a
// proposal: `undefined` is left to the join, which gives the project of the PR's tasks.
const PROJECTS = [
  ...LOG.slice(0, 3),
  pr(4, T04, [add(KOSMO_PAGE, blob(2)), add(`${RECORDS}/2026-12-07-g00-t03-batch1.md`, blob(3))]),
  pr(5, T04, [edit(`${RECORDS}/2026-12-07-g00-t04-batch1.md`, blob(3), blob(4))]),
  pr(6, T04, [add('progress/history/maintenance/2026-12-07-x.md', blob(5))]),
  pr(7, T04, [add('docs/proposals/kyto-x.md', blob(2))]),
];

describe('the tasks of koine\'s PRs around the switch', () => {
  const old = new OldReading();
  let r: Replay;
  beforeAll(async () => { r = await replayHistory(LOG, io, { lastDay: '2026-12-07', old }); });
  const tasks = (n: number) => r.prs.find(p => p.commit.pr!.number === n)!.tasks;

  it('before the switch: the title\'s', () => {
    expect([tasks(1), tasks(2)]).toEqual([[T04], [T04]]);
  });

  it('from the switch on: those of the records it adds, by their front matter, and none by its title', () => {
    expect([3, 4, 5, 6].map(tasks)).toEqual([[], [], [T03], []]);
    expect(r.prs.filter(p => p.commit.pr!.number >= 3 && p.commit.pr!.number <= 6).map(p => p.recordTasks)).toEqual([[], [], [T03], []]);
  });

  it('its project is its records\' task\'s, else that of the records it changes, never the title\'s', async () => {
    const p = await replayHistory(PROJECTS, io, { lastDay: '2026-12-07', old: new OldReading() });
    expect(p.prs.map(x => x.project)).toEqual(['koine', 'koine', undefined, 'koine', 'koine', 'build', undefined]);
  });

  it('after a rollback: none by its title either, as while switched', () => {
    expect(tasks(7)).toEqual([]);
  });

  it('a page of the stage the project switched at, after its row moved on: not read by its wording while switched or rolled back (OD-D653); after a second switch at 0.4 that stage is closed before the switch', async () => {
    // the columns alone, as the extractor reads a page: the wording is left to the leave the replay asks for
    const columns: ReplayIO = { ...io, async page(b) { return snapshotColumns(texts.get(b) ?? ''); } };
    const read = async (rows: number[]) => {
      const at = new OldReading();
      await replayHistory([
        pr(1, T04, [add(TRACKING, blob(31))]),
        ...rows.map((b, i) => pr(i + 2, T04, [edit(TRACKING, blob(b), blob([31, ...rows][i]))])),
        pr(rows.length + 2, T04, [add(PAGE, blob(40))]),
      ], columns, { lastDay: '2026-12-07', old: at });
      return at.counts().filter(c => c.name === 'proseFindingState').map(c => c.reason);
    };
    expect([await read([33]), await read([33, 34]), await read([33, 34, 33])]).toEqual([[], [], ['before-switch']]);
    // the page before any switch has the wording to read
    const none = new OldReading();
    await replayHistory([pr(1, T04, [add(PAGE, blob(40))])], columns, { lastDay: '2026-12-07', old: none });
    expect(none.counts().map(c => c.name)).toContain('proseFindingState');
  });

  it('counts the calls of the old reading by reason: the PRs before the switch, the record with an H1 only, none after the rollback', () => {
    const files = (name: string) => old.counts().filter(c => c.name === name).map(c => [c.reason, [...c.files.keys()]]);
    expect(files('inferPrTasks')).toEqual([['pr-before-switch', ['casxi-build#1', 'casxi-build#2']]]);
    // the same leaves are the join's to mark the tasks the title gave (TimelineResult.prPermits, D4)
    expect([...r.prPermits].map(([pr, permit]) => [pr, permit.reason])).toEqual([['casxi-build#1', 'pr-before-switch'], ['casxi-build#2', 'pr-before-switch']]);
    expect(files('parseRecordHead')).toEqual([['before-switch', [`${RECORDS}/2026-12-07-g00-t04-batch1.md`]]]);
  });
});

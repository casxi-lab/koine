// The replay a session goes on with (extractor/lib/replay-state.ts; koine/0.4/A00/T02): from whatever commit it goes on, it
// gives what the replay of the whole history gives, the counts of the old reading and the order of everything included; and
// it replays everything when the log, the tables or what the export gave the commits read have changed. SYNTHETIC history
// in the shape of ledger.test.ts's and switch.test.ts's, with every kind of event: a stage's page with tasks, findings and
// owner decisions, records, an ADR renamed, the cutover to the export, the next stage and a rollback.

import { describe, expect, it } from 'vitest';
import type { GitChange, GitCommit } from '../../extractor/lib/git.ts';
import { ZERO_SHA } from '../../extractor/lib/git.ts';
import type { LedgerState } from '../../extractor/lib/ledger-view.ts';
import { LeafMemory, withMemory } from '../../extractor/lib/memory.ts';
import { OldReading, type OldReadingCount, type Permit } from '../../extractor/old-reading/index.ts';
import { recordHead, replayHistory, snapshotColumns, type Replay, type ReplayIO } from '../../extractor/timeline.ts';

const PAGE = 'progress/projects/koine-0.3.md', TRACKING = 'docs/governance/tracking.md', RECORDS = 'progress/history/koine';
const M = 'koine/0.3/G00', T = (n: number) => `koine/0.3/G00/T0${n}`;
const blob = (n: number) => n.toString(16).padStart(40, 'b');
const sha = (n: number) => n.toString(16).padEnd(40, 'c');
const ct = (n: number) => 1_765_100_000 + n * 40_000;

const table = (head: string, rows: string[]) => [`| ${head} |`, `|${' --- |'.repeat(head.split('|').length)}`, ...rows.map(r => `| ${r} |`), ''];
const page = (tasks: [string, string, string][], findings: string[] = [], decisions: string[] = []) => [
  '# koine 0.3', '', '## 任务', '', ...table('ID | 工作状态 | 验证结果 | 说明', tasks.map(([id, work, result]) => `${id} | ${work} | ${result} | —`)),
  ...(findings.length > 0 ? ['## 发现登记', '', ...table('编号 | 日期 | 发现 | 建议归属', findings)] : []),
  ...(decisions.length > 0 ? ['## 待负责人决定', '', ...table('编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理', decisions)] : []),
].join('\n');
const TEXTS = new Map<string, string>([
  [blob(1), page([[M, 'IN PROGRESS', 'NOT RUN'], [T(3), 'PLANNED', 'NOT RUN'], [T(4), 'IN PROGRESS', 'NOT RUN']], ['DD-01 | 2026-12-07 | x | 已处置'], ['OD-D290 | 甲 | 乙 | 丙'])],
  // a cell that does not read, a finding whose words change, another decision
  [blob(2), page([[M, 'IN PROGRESS', 'NOT RUN'], [T(3), 'COMPLETE', 'PASS'], [T(4), '??', 'NOT RUN'], [T(5), 'PLANNED', 'NOT RUN']], ['DD-01 | 2026-12-07 | x | 待定', 'DD-02 | 2026-12-07 | y | 已处置'], ['OD-D291 | 甲 | 乙 | 丙'])],
  [blob(3), '# koine 0.3（指向页）\n'],
  [blob(4), page([[M, 'COMPLETE', 'PASS'], [T(3), 'COMPLETE', 'PASS'], [T(4), 'COMPLETE', 'PASS']])],
  [blob(5), `---\nkind: batch\ntask: ${T(3)}\n---\n\n# 批次记录：${T(4)} 批 1\n`],
  [blob(6), `# 批次记录：${T(4)} 批 1\n`],
  [blob(7), '# ADR-0100：某事\n'],
  // tracking.md versions, and the rendered pages of the export
  [blob(30), 'none'], [blob(31), 'koine 0.3 台账'], [blob(32), 'koine 0.4 台账'], [blob(33), 'koine 0.4 已回退'],
  [blob(40), page([[M, 'IN PROGRESS', 'NOT RUN'], [T(3), 'COMPLETE', 'PASS'], [T(4), 'DONE', 'NOT RUN']])],
  [blob(41), page([[M, 'IN PROGRESS', 'NOT RUN'], [T(3), 'COMPLETE', 'PASS'], [T(4), 'COMPLETE', 'PASS']])],
]);
/** The commits of the export: after which commit of koine each was written, and the page of koine 0.3 in it. */
const EXPORTS = [{ after: 4, blob: blob(40), commit: 'e1' }, { after: 7, blob: blob(41), commit: 'e2' }];
const io = (exports: typeof EXPORTS): ReplayIO => ({
  async page(b) { return snapshotColumns(TEXTS.get(b) ?? ''); },
  async head(b) { return recordHead(TEXTS.get(b) ?? ''); },
  ledger: {
    async rows(b) {
      const m = /^(\w+) (\d+\.\d+) (台账|已回退)$/.exec(TEXTS.get(b) ?? '');
      return m ? [{ project: m[1], stage: m[2], state: m[3] as LedgerState }] : [];
    },
    async page(_project, stage, at) {
      const e = stage === '0.3' ? exports.filter(x => ct(x.after) <= at).at(-1) : undefined;
      return e && { blob: e.blob, commit: e.commit };
    },
  },
});

const change = (status: GitChange['status'], path: string, b: number, old = 0, oldPath?: string): GitChange => ({
  status, path, blob: b > 0 ? blob(b) : ZERO_SHA, oldBlob: old > 0 ? blob(old) : ZERO_SHA, mode: '100644', oldMode: old > 0 ? '100644' : '000000', ...(oldPath !== undefined ? { oldPath } : {}),
});
/** The commit `n`, the merge of a pull request unless `plain`. */
const commitOf = (n: number, changes: GitChange[], plain = false): GitCommit => {
  const title = `docs(${T(4)}): ${n}`, branch = 'koine/0.3-g00-t04';
  return {
    sha: sha(n), parents: n > 1 ? [sha(n - 1)] : [], t: new Date(ct(n) * 1000).toISOString(), ct: ct(n), author: 'A', authorEmail: 'a@example.org',
    subject: plain ? `plain ${n}` : `Merge pull request #${n} from o/${branch}`, body: title, ...(plain ? {} : { pr: { number: n, owner: 'o', branch, title } }), changes,
  };
};
const ADR = 'docs/decisions/0100-koine-x.md';
const LOG = [
  commitOf(1, [change('A', 'plans/koine-0.3.md', 3), change('A', PAGE, 1), change('A', TRACKING, 30), change('A', ADR, 7)]),
  commitOf(2, [change('M', PAGE, 2, 1), change('A', `${RECORDS}/2026-12-07-g00-t04-batch1.md`, 6)]),
  commitOf(3, [change('M', ADR, 6, 7)], true),
  // the cutover: the page points to the export
  commitOf(4, [change('M', TRACKING, 31, 30), change('M', PAGE, 3, 2)]),
  commitOf(5, [change('A', `${RECORDS}/2026-12-07-g00-t03-batch1.md`, 5), change('R', 'docs/b.md', 7, 7, 'docs/a.md')]),
  commitOf(6, [change('A', 'README.md', 3)], true),
  commitOf(7, [change('M', 'README.md', 4, 3)]),
  commitOf(8, [change('M', TRACKING, 32, 31), change('A', 'plans/koine-0.4.md', 3)]),
  // the rollback: the page holds the rows again
  commitOf(9, [change('M', TRACKING, 33, 32), change('M', PAGE, 4, 3), change('R', 'docs/decisions/0100-koine-y.md', 6, 6, ADR)]),
  commitOf(10, [change('D', 'docs/b.md', 0, 7), change('M', PAGE, 2, 4)]),
];

/** A replay and the calls of the old reading as plain values, in their order. */
function plain(r: Replay, counter: OldReadingCount[]): unknown {
  const permits = (m: Map<string, Permit>) => [...m].map(([id, p]) => [id, p.reason, p.file, p.project]);
  const { rowPermits, prPermits, statePermits, prs, pages, rows, ...rest } = r;
  const all = {
    ...rest, pages: [...pages], rows: [...rows], prs: prs.map(p => ({ ...p, stages: [...p.stages] })),
    permits: [rowPermits, prPermits, statePermits].map(permits), calls: new OldReading([], counter).counts().map(c => ({ ...c, files: [...c.files] })),
  };
  // The text has the order of the keys too, of every part.
  return structuredClone({ ...all, text: JSON.stringify(all) });
}
const OPTS = { lastDay: '2025-12-20' };
async function whole(log: GitCommit[], exports = EXPORTS): Promise<unknown> {
  const counter: OldReadingCount[] = [];
  return plain(await replayHistory(log, io(exports), { ...OPTS, old: new OldReading([], counter) }), counter);
}

/** A run of a session that replays `log`: what it gives, and how many commits it did not read. */
async function run(memory: LeafMemory, log: GitCommit[], { exports = EXPORTS, fingerprint = 'tables' } = {}): Promise<[unknown, number]> {
  const counter: OldReadingCount[] = [], old = new OldReading([], counter);
  memory.start(0);
  memory.open({ fingerprint, old, counter, oldWith: own => new OldReading([], own) });
  const r = await withMemory(memory, () => replayHistory(log, io(exports), { ...OPTS, old }));
  const from = memory.report().leaves.replay.reused;
  memory.end();
  const out = plain(r, counter);
  // What later code does with the result, and with the leaves it gives, is not in what is kept.
  const calls = counter.length;
  for (const p of r.prPermits.values()) p.count('later');
  expect(counter.length).toBe(calls + (r.prPermits.size > 0 ? 1 : 0));
  for (const c of r.commits) c.title = 'changed';
  r.events.length = 0;
  for (const h of Object.values(r.statusHistory)) h.length = 0;
  return [out, from];
}

describe('a replay that goes on', () => {
  it('has a history of every kind of event', async () => {
    const r = await replayHistory(LOG, io(EXPORTS), OPTS);
    expect(new Set(r.events.map(e => e.kind)).size).toBeGreaterThan(9);
    expect([r.rowPermits.size > 0, r.prPermits.size > 0, r.statePermits.size > 0, r.diagnostics.length > 0, r.plain.length]).toEqual([true, true, true, true, 2]);
  });

  it('gives what the whole replay gives, from every commit to every later one, and on from there', async () => {
    const want = new Map(await Promise.all(LOG.map(async (_, i) => [i + 1, await whole(LOG.slice(0, i + 1))] as const)));
    for (let a = 1; a < LOG.length; a++) {
      for (let b = a; b <= LOG.length; b++) {
        const memory = new LeafMemory();
        await run(memory, LOG.slice(0, a));
        expect(await run(memory, LOG.slice(0, b)), `${a} to ${b}`).toEqual([want.get(b), a]);
        expect(await run(memory.fork(), LOG), `${a} to ${b} and on`).toEqual([want.get(LOG.length), b]);
      }
    }
  });

  it('goes on when the export has gone forward, and replays everything when that changes what a commit read', async () => {
    const memory = new LeafMemory(), first = { exports: EXPORTS.slice(0, 1) };
    await run(memory, LOG.slice(0, 6), first);
    const late = memory.fork();
    expect(await run(memory, LOG.slice(0, 8))).toEqual([await whole(LOG.slice(0, 8)), 6]);
    await run(late, LOG.slice(0, 7), first);
    // The second export is of a time the seventh commit is not before.
    expect(await run(late, LOG.slice(0, 8))).toEqual([await whole(LOG.slice(0, 8)), 0]);
  });

  it('replays everything of another history, with other tables and with other options', async () => {
    const memory = new LeafMemory();
    await run(memory, LOG.slice(0, 5));
    const other = [...LOG.slice(0, 4), LOG[5]];
    expect(await run(memory.fork(), other)).toEqual([await whole(other), 0]);
    expect((await run(memory.fork(), LOG, { fingerprint: 'other tables' }))[1]).toBe(0);
    expect((await run(memory.fork(), LOG.slice(0, 3)))[1]).toBe(0);
    expect((await run(memory, LOG))[1]).toBe(5);
  });
});

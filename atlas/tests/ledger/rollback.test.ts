// The rollback (koine/0.3/A05/T02 D5, inventory no 127, 129–131; no 128 runs on the test service,
// test-service.test.ts): ledger/rollback/ on the importer's samples (fixture-read.ts), each project exported while in
// its shadow period, then switched (its pointer pages), then rendered back from the ledger. The five samples rendered
// back equal their pages before the cutover line by line once the differences of writing (no 19: white space, links
// rebased to the root, backticks) and the floor line are taken out; the floor is the largest number the ledger ever
// leased, voided included, and the second step writes nothing while the page gives a lower one; the records merged from
// the cutover on are linked from its status page. Review 1's M-3 to M-6 (koine/0.3/A05/T02 batch 3). The second step
// asks the agent only once the socket's peer reads as the agent's user, through the writing tool's client (DD-335),
// and with a native module that cannot be loaded it is a usage error that sends nothing (DD-337).

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { ledgerSlots } from '../../extractor/page-slots.ts';
import { reachedDocuments } from '../../extractor/sources/documents.ts';
import { rulesFromTexts, tableProblems } from '../../extractor/spec-gate.ts';
import { parseMd } from '../../parse/md.ts';
import type { Answer } from '../../ledger/agent/agent.ts';
import { KoineMain } from '../../ledger/agent/koine-main.ts';
import { PEERCRED_PATH, type ReadPeer } from '../../ledger/agent/socket.ts';
import { linkFacts } from '../../extractor/sources/links.ts';
import { normalCell } from '../../ledger/import/compare.ts';
import { linkTargets, toRoot } from '../../ledger/import/links.ts';
import { GitTree } from '../../ledger/import/tree.ts';
import { AddOrder, PlanCache, readPlan } from '../../ledger/plan.ts';
import { prepare, readExport, rollback, RollbackError, submit } from '../../ledger/rollback/main.ts';
import { FLOOR_LINE, RECORDS_LINE, rollbackFloors, voidDrafts } from '../../ledger/rollback/rollback.ts';
import { AgentUnreachable, NoAnswer, PeerMismatch } from '../../ledger/write/client.ts';
import { localAgent } from '../../ledger/write/local.ts';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import { activeSlots } from '../../shared/ledger/next.ts';
import { replay, slotsOf, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { branchFiles, chain, commitBranch, type EventDraft } from '../lib/ledger-branch.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { tempDirs } from '../lib/temp-dirs.ts';
import { spec } from './agent-fixture.ts';
import { CLOSE, CLOSE_TEXT, closeEvents, exportKoine, koineEvent, koinePlan, openFinding, planWithG00T05, pointerPage, ReadRepo, sinceCutover, STAGES, tracking, UNDONE } from './fixture-read.ts';

/**
 * Where `loadPeercred` loads the native module from: where it is asked, or, while a case sets `missing` (DD-337), a
 * path where nothing is built, as in a checkout that never ran `npm run -s native:build`; while a case sets `standIn`,
 * that reading instead of the module, for a case of step 2's command line that is not about the module and must run
 * where it is not built, as in such a checkout.
 */
const native = vi.hoisted(() => ({ missing: undefined as string | undefined, standIn: undefined as ReadPeer | undefined }));
vi.mock('../../ledger/agent/socket.ts', async importOriginal => {
  const real = await importOriginal<typeof import('../../ledger/agent/socket.ts')>();
  return { ...real, loadPeercred: (file: string) => native.standIn ?? real.loadPeercred(native.missing ?? file) };
});

const LIMIT = { timeout: 300_000 };
const temp = tempDirs();
const repos: ReadRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.remove();
});
const repo = (...a: ConstructorParameters<typeof ReadRepo>) => {
  const r = new ReadRepo(...a);
  repos.push(r);
  return r;
};
const SHADOW = Object.fromEntries(Object.entries(STAGES).map(([p, s]) => [p, [s, '影子'] as const]));

/** The items of 下一步 a page writes, without their numbers. */
const pageItems = (text: string) => (/\n## 下一步\n([\s\S]*?)\n## /.exec(text)?.[1] ?? '').split('\n').flatMap(l => /^\d+\. (.*)$/.exec(l)?.[1] ?? []);
const dayOf = (text: string) => /^- 更新时间：(\d{4}-\d{2}-\d{2})/m.exec(text)?.[1] ?? '2026-12-07';

/** A page's lines with the differences of writing taken out (no 19), the floor line dropped. */
function normal(text: string, page: string): string[] {
  return text.split('\n').filter(l => !l.startsWith(FLOOR_LINE)).map(l => (l.trimStart().startsWith('|')
    ? l.trim().replace(/^\||\|$/g, '').split('|').map(c => normalCell(c, page)).join(' | ')
    : toRoot(l.trim(), page).replace(/`/g, '')));
}

/**
 * `lines` (normal's) with the notes of the task rows (T09's 说明) taken out: the page rendered back writes a stage's task
 * table from the claims and the events once the plan at --rev gives its tasks (koine/0.3/A05/T06 D3, design row 16),
 * not the notes the page wrote; the milestone rows, derived from those tasks as a page writes them, stay.
 */
const withoutTaskNotes = (lines: readonly string[]) => lines.map(l => (/^[a-z]+\/\d+\.\d+\/[A-Z]\d{2}\/T\d{2} \| /.test(l) ? l.split(' | ').slice(0, 3).join(' | ') : l));

/** The lines where two pages differ: `-<line>` the original's, `+<line>` the rendered one's, by place. */
function differences(a: readonly string[], b: readonly string[]): string[] {
  const out: string[] = [];
  for (let n = 0; n < Math.max(a.length, b.length); n++) if (a[n] !== b[n]) out.push(`${n + 1}: -${a[n] ?? '∅'} +${b[n] ?? '∅'}`);
  return out;
}

/** A finding the page gives RESOLVED with no record resolving it (等补记录), written OPEN at the end of 发现登记. */
function reopen(page: string, id: string): string {
  const lines = page.split('\n');
  const at = lines.findIndex(l => l.startsWith(`| ${id} |`));
  const row = lines[at].replace(' | RESOLVED | ', ' | OPEN | ');
  lines.splice(at, 1);
  const h = lines.indexOf('## 发现登记');
  let end = lines.findIndex((l, n) => n > h && l.startsWith('|'));
  while (lines[end + 1]?.startsWith('|')) end++;
  lines.splice(end + 1, 0, row);
  return lines.join('\n');
}

/** krepi's milestone page as its cutover leaves it: the title and one sentence (metadata.md#指向页). */
const milestonePointer = (text: string) => `${text.split('\n')[0]}\n\n本里程碑的任务在 atlas 台账（指向页）。\n`;

/** The ledger's `cutover` events, naming each project's cutover merge commit. */
const cutoverDrafts = (cutovers: Record<string, string>): EventDraft[] =>
  Object.entries(cutovers).map(([p, c]) => ({ type: 'cutover', project: p, subject: p, payload: { stage: STAGES[p], commit: c, deadline: '2027-01-06' } }));

/**
 * The samples made consistent (the two 等补记录 findings OPEN, so the import holds what the pages say), exported in the
 * shadow period, then each project's cutover pull request (with `extra`'s files of the project); the ledger's
 * `cutover` events name them. Returns the repository, the commit of the samples and each project's pages before its
 * cutover. The overview is the samples' (T16 before the migration, `Project|工作状态|当前权威记录`), or `o.overview`; a
 * cutover writes its project's 工作状态 见台账 in either header.
 */
async function switched(drafts: (r: ReadRepo, cutovers: Record<string, string>) => EventDraft[] = () => [], extra: Record<string, Record<string, string>> = {}, o: { overview?: string } = {}): Promise<{ r: ReadRepo; a: string; original: Map<string, string>; cutovers: Record<string, string> }> {
  const r = repo(SHADOW);
  const a = r.merge({
    'progress/projects/koine-0.3.md': reopen(r.read('progress/projects/koine-0.3.md'), 'DD-201'),
    'progress/projects/krepi-0.1.md': reopen(r.read('progress/projects/krepi-0.1.md'), 'KD-05'),
    ...(o.overview !== undefined ? { 'progress/README.md': o.overview } : {}),
  });
  const original = new Map<string, string>();
  for (const p of r.git('ls-files', 'progress/projects').split('\n').filter(f => Object.entries(STAGES).some(([x, s]) => f.startsWith(`progress/projects/${x}-${s}`)))) original.set(p, r.read(p));
  const cutovers: Record<string, string> = {};
  const rows: Record<string, readonly [string, string]> = { ...SHADOW };
  for (const p of Object.keys(STAGES)) {
    rows[p] = [STAGES[p], '台账'];
    const page = `progress/projects/${p}-${STAGES[p]}.md`;
    const milestones = [...original.keys()].filter(f => f !== page && f.startsWith(`progress/projects/${p}-`));
    // 工作状态 is the second cell before the migration, the third after it (状态 before it; T16)
    const readme = r.read('progress/README.md').replace(new RegExp(`(\\| casξ · ${p} \\| (?:[^|]+ \\| )?)IN PROGRESS( \\|)`), '$1见台账$2');
    cutovers[p] = r.merge({ 'docs/governance/tracking.md': tracking(rows), 'progress/README.md': readme, [page]: pointerPage(p, STAGES[p]), ...Object.fromEntries(milestones.map(m => [m, milestonePointer(original.get(m)!)])), ...extra[p] });
  }
  await r.exportAt(a, [...cutoverDrafts(cutovers), ...drafts(r, cutovers)]);
  return { r, a, original, cutovers };
}

describe('the rollback renders the status page back to the current format (no 127, 131)', () => {
  it('each of the five samples equals its pages before the cutover, but for the writing, the floor line and koine\'s task notes', LIMIT, async () => {
    const { r, original } = await switched();
    const rev = r.git('rev-parse', 'HEAD').trim();
    const seen: string[] = [];
    for (const [p, stage] of Object.entries(STAGES)) {
      const page = `progress/projects/${p}-${stage}.md`;
      const res = await prepare({ repo: r.work, rev, project: p, day: dayOf(original.get(page)!), nextItems: () => pageItems(original.get(page)!) });
      // the task notes are the ledger's where the plan at --rev gives the stage (koine/0.3/A05/T06 D3): koine's alone, the
      // samples' plan giving no other stage; the other four's are compared as written (review 1, R1-6)
      const lines = (text: string, file: string) => (p === 'koine' ? withoutTaskNotes(normal(text, file)) : normal(text, file));
      for (const [file, text] of res.files) {
        if (!file.startsWith('progress/projects/')) continue;
        seen.push(file);
        expect(differences(lines(original.get(file)!, file), lines(text, file)), `${file}:\n${text}`).toEqual([]);
        // the floor line is there, once
        if (file === page) expect(text.split('\n').filter(l => l.startsWith(FLOOR_LINE)).length).toBe(1);
      }
    }
    expect(seen.sort()).toEqual([...original.keys()].sort());
  });

  it('the command writes the pages, the effectivity row 已回退 and the overview\'s row; it refuses a project not switched', LIMIT, async () => {
    const { r, original } = await switched();
    const out = temp('rb');
    expect(await rollback(['--project', 'kyto', '--repo', r.work, '--day', '2026-12-02', '--out', out])).toBe(0);
    const read = (p: string) => readFileSync(path.join(out, p), 'utf8');
    expect(read('docs/governance/tracking.md')).toContain('| kyto | 0.1 | 已回退 |');
    expect(read('docs/governance/tracking.md')).toContain('| koine | 0.3 | 台账 |');
    // the samples' overview is T16 before the migration: read by its header as the one of now is (DD-405), kyto's row
    // alone back to IN PROGRESS, the rest as written
    expect(read('progress/README.md')).toBe(r.read('progress/README.md').replace('| casξ · kyto | 见台账 |', '| casξ · kyto | IN PROGRESS |'));
    // the title without （指向页）, the head of the page before the cutover, 下一步 from nextSteps (the sample plan has
    // no kyto stage: none)
    const kyto = read('progress/projects/kyto-0.1.md');
    expect(kyto.startsWith('# kyto 0.1 阶段：当前状态\n\n- 更新时间：2026-12-02（America/Los_Angeles）。\n')).toBe(true);
    expect(pageItems(kyto)).toEqual([]);
    expect(pageItems(original.get('progress/projects/kyto-0.1.md')!).length).toBeGreaterThan(0);
    // usage, and a row not 台账
    expect(await rollback(['--repo', r.work])).toBe(2);
    expect(await rollback(['--project', 'kyto', '--submit', 's'])).toBe(2);
    const rolled = r.merge({ 'docs/governance/tracking.md': read('docs/governance/tracking.md') });
    expect(await rollback(['--project', 'kyto', '--repo', r.work, '--rev', rolled])).toBe(3);
  });

  it('keeps an exception section the pointer page added while the project was switched, after the template\'s (review 1 M-4)', LIMIT, async () => {
    const added = ['## 版本检查点', '', '| 检查点 | 提交 | 记录 |', '| --- | --- | --- |', '| 0.3.1 | `abcdef12` | [记录](../history/koine/2026-12-08-a05-t01-batch1.md) |'];
    const { r } = await switched(() => [], { koine: { 'progress/projects/koine-0.3.md': `${pointerPage('koine', '0.3')}\n${added.join('\n')}\n` } });
    const rev = r.git('rev-parse', 'HEAD').trim();
    const page = (await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] })).files.get('progress/projects/koine-0.3.md')!;
    const headings = page.split('\n').filter(l => /^#{2,3} /.test(l));
    expect(headings.at(-1)).toBe('## 版本检查点');
    expect(page.endsWith(`\n${added.join('\n')}\n`)).toBe(true);
  });

  it('a task\'s work state is the active-slot function\'s, as T56 gives it: an idle reserved row is PLANNED, not the projection\'s IN PROGRESS (DD-356)', LIMIT, async () => {
    const { r } = await switched();
    const reserved = 'koine/0.3/A05/T01';
    const page = 'progress/projects/koine-0.3.md';
    const rows = (text: string) => new Map(text.split('\n').filter(l => /^\| koine\/0\.3\/[A-Z]\d{2}\/T\d{2} \|/.test(l)).map(l => [l.split(' | ')[0].slice(2), l.split(' | ')[1]]));
    const render = async () => (await prepare({ repo: r.work, rev: r.git('rev-parse', 'HEAD').trim(), project: 'koine', day: '2026-12-07', nextItems: () => [] })).files.get(page)!;
    // started on the page before the cutover and in the projection, no batch in flight
    const before = await render();
    expect(rows(before).get(reserved)).toBe('IN PROGRESS');
    // the plan at --rev makes it the reserved row of an SR rule that no OPEN finding names: idle, so PLANNED (next.ts)
    r.merge({ 'plans/koine-0.3.md': koinePlan('', reserved) });
    const after = await render();
    expect(rows(after).get(reserved)).toBe('PLANNED');
    // the other rows as before; the rest of the page the same, but for A05's milestone row, derived from its tasks
    // (koine/0.3/A05/T06 D3): A05/T01 no longer IN PROGRESS
    expect([...rows(after)].filter(([id]) => id !== reserved)).toEqual([...rows(before)].filter(([id]) => id !== reserved));
    expect(before).toContain('| koine/0.3/A05 | IN PROGRESS | NOT RUN | 台账；3 个任务；T00 COMPLETE；T01 IN PROGRESS |');
    expect(after).toBe(before.replace(`| ${reserved} | IN PROGRESS |`, `| ${reserved} | PLANNED |`)
      .replace('| koine/0.3/A05 | IN PROGRESS | NOT RUN | 台账；3 个任务；T00 COMPLETE；T01 IN PROGRESS |', '| koine/0.3/A05 | IN PROGRESS | NOT RUN | 台账；3 个任务；T00 COMPLETE |'));
  });

  it('the work states take N of the stage at --rev, as T56 does: a later slots.set of another stage is not this one\'s (DD-233; review 1 of koine#1330, M-1)', LIMIT, async () => {
    const started = 'koine/0.3/A05/T01';
    // after the cutover, a slots.set of koine 0.2 (one slot): the last N written, not 0.3's (the import's 6)
    const { r } = await switched(() => [{ type: 'slots.set', project: 'koine', subject: 'koine', payload: { slots: 1, decision: 'OD-D274', date: '2026-12-07', stage: '0.2' }, mode: 'ledger' }]);
    // the plan at --rev queues A05/T02 (not started) before the started A05/T01, so that one slot would leave A05/T01 out
    const plan = koinePlan().replace(/\| 4 \| `koine\/0\.3\/A05\/T01` \|(.*)\n\| 5 \| `koine\/0\.3\/A05\/T02` \|/, '| 4 | `koine/0.3/A05/T02` |$1\n| 5 | `koine/0.3/A05/T01` |');
    expect(plan).not.toBe(koinePlan());
    const rev = r.merge({ 'plans/koine-0.3.md': plan });
    const { events } = await readExport(r.work);
    const g = replay(spec, events).groups.main;
    expect(slotsOf(g, 'koine')?.slots).toBe(1);
    const planStage = (await readPlan(new GitTree(r.work, rev), new PlanCache(), new Map(), undefined, new AddOrder(r.work))).stages.find(s => s.project === 'koine' && s.stage === '0.3')!;
    // the stage's own N leaves A05/T01 in a slot (T56); the last N written would leave it out, BLOCKED
    const t56 = ledgerSlots(spec, planStage, events);
    expect(t56.tasks.get(started)!.work).toBe('IN PROGRESS');
    expect(activeSlots(planStage, ledgerFacts(spec, g, 'koine', factsIndex(spec, events)), spec).tasks.get(started)!.work).toBe('BLOCKED');
    // each task's work state on the page rendered back is T56's
    const page = (await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] })).files.get('progress/projects/koine-0.3.md')!;
    const rows = new Map(page.split('\n').filter(l => /^\| koine\/0\.3\/[A-Z]\d{2}\/T\d{2} \|/.test(l)).map(l => [l.split(' | ')[0].slice(2), l.split(' | ')[1]]));
    expect([...rows.keys()].sort()).toEqual(planStage.tasks.map(t => t.id).sort());
    for (const [id, work] of rows) expect(work, id).toBe(t56.tasks.get(id)!.work);
  });
});

describe('the floor and the voids (no 129, 128\'s drafts)', () => {
  it('the floor line gives each prefix the largest number the ledger leased, voided included; the voids are the unused tails', LIMIT, async () => {
    const { r } = await switched(() => [
      // after the cutover, in ledger mode: two leases of OD-D, a decision asked in the first, the second voided
      { type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from: 301, to: 310 }, mode: 'ledger' },
      { type: 'decision.open', project: 'koine', subject: 'OD-D303', payload: { question: '甲', options: ['乙'], tasks: [], criteria: [], asked_by: 'koine' }, mode: 'ledger' },
      { type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from: 311, to: 320 }, mode: 'ledger' },
      { type: 'id.void', project: 'koine', subject: 'OD-D', payload: { from: 315, to: 320 }, mode: 'ledger' },
      // and a stop the session wrote after the cutover: the task table is the ledger's
      { type: 'task.stop', project: 'koine', subject: 'koine/0.3/A05/T01', payload: { reason: '甲', until: null }, mode: 'ledger' },
    ]);
    const rev = r.git('rev-parse', 'HEAD').trim();
    const res = await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] });
    const page = res.files.get('progress/projects/koine-0.3.md')!;
    expect(page).toMatch(/^\| koine\/0\.3\/A05\/T01 \| BLOCKED \| NOT RUN \| /m);
    const line = page.split('\n').find(l => l.startsWith(FLOOR_LINE))!;
    expect(line).toContain('`OD-D` 320');
    expect(line).toMatch(/`DD` \d+/);
    // the voids: 304–310 (after OD-D303) and 311–314 (no number used); 315–320 is void already
    const g = replay(spec, (await readExport(r.work)).events).groups.main;
    expect(voidDrafts(spec, g, 'koine').filter(d => d.subject === 'OD-D').map(d => [d.payload.from, d.payload.to])).toEqual([[304, 310], [311, 314]]);
    expect(voidDrafts(spec, g, 'kyto')).toEqual([]);
  });

  it('the second step writes nothing while the status page gives a floor lower than the ledger\'s (a lease after the first step; review 1 M-5)', LIMIT, async () => {
    const lease = (from: number, to: number): EventDraft => ({ type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from, to }, mode: 'ledger' });
    const { r, a, cutovers } = await switched(() => [lease(301, 310)]);
    const rev = r.git('rev-parse', 'HEAD').trim();
    // the rollback pull request, merged: the page's floor of OD-D is 310
    r.merge(Object.fromEntries((await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] })).files));
    const o = { repo: r.work, project: 'koine', socket: path.join(r.dir, 'no-agent.sock'), agentUid: process.getuid!(), commit: 'c'.repeat(40) };
    const args = ['--project', 'koine', '--repo', r.work, '--submit', o.socket, '--agent-user', String(o.agentUid), '--commit', o.commit];
    // there is no --cwd: step 2 runs in the session's worktree (koine/0.3/A05/T03 D3)
    expect(await rollback([...args, '--cwd', r.work])).toBe(2);
    expect(await rollback([...args, `--cwd=${r.work}`])).toBe(2);
    // the floor is the ledger's: on to the agent (there is none here)
    const reached = await submit(o).catch((e: unknown) => e);
    expect(reached).toBeInstanceOf(Error);
    expect(reached).not.toBeInstanceOf(RollbackError);
    // the session leased again before the pull request merged: the page is lower, and nothing is written
    await r.exportAt(a, [...cutoverDrafts(cutovers), lease(301, 310), lease(311, 320)]);
    await expect(submit(o)).rejects.toThrow(/floor lower than the ledger's \(`OD-D` 310 < 320\)/);
    // the command line loads the native module before it reads (DD-337): a stand-in, so the floor is reached unbuilt too;
    // exit 3 is also the code of an agent that is not there, so what it says tells the floor's refusal (DD-341's PR, koine#1224 verify 2 L2)
    native.standIn = () => ({ uid: o.agentUid, gid: 0, pid: 1 });
    const errors: string[] = [];
    const said = vi.spyOn(console, 'error').mockImplementation((...x: unknown[]) => void errors.push(x.join(' ')));
    try {
      expect(await rollback(args)).toBe(3);
      expect(errors.join('\n')).toMatch(/^ledger:rollback: progress\/projects\/koine-0\.3\.md at HEAD gives a floor lower than the ledger's \(`OD-D` 310 < 320\)/);
    } finally {
      native.standIn = undefined;
      said.mockRestore();
    }
  });
});

describe('an export with events of a project the checkout does not know (0.4\'s DD-529; koine/0.4/A05/T01)', () => {
  it('DD-529: both steps read it: the first writes what it writes without them, the second goes on to the agent', LIMIT, async () => {
    const { r } = await switched();
    const rev = r.git('rev-parse', 'HEAD').trim();
    const first = async () => (await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] })).files;
    const without = await first();
    // kyklo, founded on the ledger after `rev`, whose key table gives it no main lines: its lease and a batch of its task
    const { events } = await readExport(r.work);
    const last = events.at(-1)!;
    const founded = chain([
      { type: 'id.lease', project: 'kyklo', subject: 'YD', payload: { from: 1, to: 5 } },
      { type: 'batch.open', project: 'kyklo', subject: 'kyklo/0.1/G00/T00', payload: { batch: 1, criteria: ['D1'] } },
    ], last.seq + 1, last.hash as string);
    commitBranch(r.work, branchFiles([...events, ...founded], {}), '2026-12-07T12:00:00Z');
    expect((await readExport(r.work)).events).toHaveLength(events.length + 2);
    expect(await first()).toEqual(without);
    r.merge(Object.fromEntries(without));
    await expect(submit({ repo: r.work, project: 'koine', socket: path.join(r.dir, 'no-agent.sock'), agentUid: process.getuid!(), commit: 'c'.repeat(40) })).rejects.toThrow(AgentUnreachable);
  });
});

describe('DD-335: the second step sends only to the agent\'s user, as the writing tool does (DD-203)', () => {
  const built = existsSync(PEERCRED_PATH);
  /**
   * A stand-in for the agent on a socket, run by this process's user: it records each request and answers it stored,
   * or with what `answers` gives, or, when that is false, ends the connection without an answer.
   */
  async function standIn(dir: string, answers: (request: Record<string, unknown>) => boolean | Record<string, unknown> = () => true) {
    const sock = path.join(dir, 'agent.sock');
    const seen: Record<string, unknown>[] = [];
    const server = net.createServer(c => {
      let buf = '';
      c.setEncoding('utf8');
      c.on('error', () => undefined);
      c.on('data', (x: string) => {
        buf += x;
        const nl = buf.indexOf('\n');
        if (nl === -1) return;
        const request = JSON.parse(buf.slice(0, nl)) as Record<string, unknown>;
        seen.push(request);
        const answer = answers(request);
        if (answer) c.end(`${JSON.stringify(answer === true ? { ok: true, outcomes: [{ status: 'stored' }], rejected: [] } : answer)}\n`);
        else c.end();
      });
    });
    await new Promise<void>(resolve => server.listen(sock, resolve));
    return { sock, seen, close: () => new Promise<void>(resolve => server.close(() => resolve())) };
  }
  /** koine's rollback pull request merged: the row reads 已回退 and the page gives the ledger's floor. */
  async function rolledBack(drafts?: Parameters<typeof switched>[0]): Promise<ReadRepo> {
    const { r } = await switched(drafts);
    const rev = r.git('rev-parse', 'HEAD').trim();
    r.merge(Object.fromEntries((await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] })).files));
    return r;
  }
  const rollbacks = (seen: readonly Record<string, unknown>[]) => seen.filter(q => (q.events as { type: string }[])[0]?.type === 'rollback');
  const firstTypes = (seen: readonly Record<string, unknown>[]) => seen.map(q => (q.events as { type: string }[])[0]?.type);

  it.skipIf(!built)('another uid: disconnected, nothing sent, exit 4; the agent\'s uid, from the option or the environment: sent as before', LIMIT, async () => {
    const r = await rolledBack();
    const agent = await standIn(r.dir);
    try {
      const uid = process.getuid!();
      const o = { repo: r.work, project: 'koine', socket: agent.sock, commit: 'c'.repeat(40) };
      const args = ['--project', 'koine', '--repo', r.work, '--submit', agent.sock, '--commit', o.commit];
      // the stand-in runs as this process's user: with another uid named the agent's, it is not the agent
      const other = await submit({ ...o, agentUid: uid + 1 }).catch((e: unknown) => e);
      expect(agent.seen).toEqual([]);
      expect(other).toBeInstanceOf(PeerMismatch);
      expect((other as Error).message).toMatch(/runs as uid \d+, not the ledger agent's \d+; disconnected, nothing was sent/);
      expect(await rollback([...args, '--agent-user', String(uid + 1)], undefined, {})).toBe(4);
      expect(await rollback(args, undefined, { ATLAS_LEDGER_AGENT_USER: String(uid + 1) })).toBe(4);
      expect(agent.seen).toEqual([]);
      // the agent's uid: the rollback goes
      expect(await rollback([...args, '--agent-user', String(uid)], undefined, {})).toBe(0);
      expect(rollbacks(agent.seen)).toHaveLength(1);
      expect(agent.seen[0]).toMatchObject({ op: 'submit', actor: { session: 'project', label: 'ledger:rollback' }, events: [{ type: 'rollback', subject: 'koine', payload: { stage: '0.3', commit: o.commit } }] });
      expect(await rollback(args, undefined, { ATLAS_LEDGER_AGENT_USER: String(uid) })).toBe(0);
      expect(rollbacks(agent.seen)).toHaveLength(2);
    } finally {
      await agent.close();
    }
  });

  it('a peer that cannot be read, or of another uid, is sent nothing; no agent\'s user, or no such user, is a usage error', LIMIT, async () => {
    const r = await rolledBack();
    const agent = await standIn(r.dir);
    try {
      const o = { repo: r.work, project: 'koine', socket: agent.sock, agentUid: process.getuid!(), commit: 'c'.repeat(40) };
      const unread = await submit({ ...o, readPeer: () => { throw new Error('EVERSION'); } }).catch((e: unknown) => e);
      expect(agent.seen).toEqual([]);
      expect(unread).toBeInstanceOf(PeerMismatch);
      expect((unread as Error).message).toMatch(/cannot be read: EVERSION; nothing was sent/);
      const other = await submit({ ...o, readPeer: () => ({ uid: o.agentUid + 1, gid: 0, pid: 1 }) }).catch((e: unknown) => e);
      expect(other).toBeInstanceOf(PeerMismatch);
      expect(agent.seen).toEqual([]);
      const args = ['--project', 'koine', '--repo', r.work, '--submit', agent.sock, '--commit', o.commit];
      expect(await rollback(args, undefined, {})).toBe(2);
      expect(await rollback([...args, '--agent-user', 'no-such-user-dd335'], undefined, {})).toBe(2);
      expect(await rollback(['--project', 'koine', '--repo', r.work, '--agent-user', '0'], undefined, {})).toBe(2);
      expect(agent.seen).toEqual([]);
    } finally {
      await agent.close();
    }
  });

  it('a failure after the rollback was written says that the rollback was written, and the voids were not, or were sent and not answered (review 1 of koine#1207; DD-427)', LIMIT, async () => {
    // a lease koine never used: after the rollback, step 2 has its tail to void
    const r = await rolledBack(() => [{ type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from: 301, to: 310 }, mode: 'ledger' }]);
    // the stand-in answers the rollback and gives the voids no answer
    const agent = await standIn(r.dir, q => (q.events as { type: string }[])[0]?.type === 'rollback');
    try {
      const uid = process.getuid!();
      const o = { repo: r.work, project: 'koine', socket: agent.sock, agentUid: uid, commit: 'c'.repeat(40) };
      const unanswered = await submit({ ...o, readPeer: () => ({ uid, gid: 0, pid: 1 }) }).catch((e: unknown) => e);
      expect(unanswered).toBeInstanceOf(NoAnswer);
      expect((unanswered as Error).message).toMatch(/^the rollback was written; no answer: the ledger agent on \S+ gave no answer\. The request was sent, and the agent may have taken it: .*:\n(?: {2}id\.void \S+, id \S+\n)* {2}id\.void OD-D, id rollback-koine-0\.3-c{12}-OD-D-301-310\n/);
      expect((unanswered as Error).message).not.toMatch(/the voids were not|nothing was written/);
      expect(firstTypes(agent.seen)).toEqual(['rollback', 'id.void']);
      // the voids' connection has a peer of another uid: they are not sent
      let peers = 0;
      const other = await submit({ ...o, readPeer: () => ({ uid: peers++ === 0 ? uid : uid + 1, gid: 0, pid: 1 }) }).catch((e: unknown) => e);
      expect(other).toBeInstanceOf(PeerMismatch);
      expect((other as Error).message).toMatch(/^the rollback was written, the voids were not: the process on \S+ runs as uid \d+, not the ledger agent's \d+; disconnected, nothing was sent$/);
      expect(firstTypes(agent.seen)).toEqual(['rollback', 'id.void', 'rollback']);
      // before the rollback is written, nothing was
      const first = await submit({ ...o, readPeer: () => ({ uid: uid + 1, gid: 0, pid: 1 }) }).catch((e: unknown) => e);
      expect((first as Error).message).not.toMatch(/the rollback was written/);
    } finally {
      await agent.close();
    }
  });

  it('DD-427: a rollback sent and not answered is not "nothing was written": exit 5, its id, and step 2 run again sends the same ids; not reached, exit 3 as before', LIMIT, async () => {
    const r = await rolledBack();
    const agent = await standIn(r.dir, () => false);
    const errors: string[] = [];
    const said = vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => void errors.push(a.join(' ')));
    native.standIn = () => ({ uid: process.getuid!(), gid: 0, pid: 1 });
    try {
      const args = (sock: string) => ['--project', 'koine', '--repo', r.work, '--submit', sock, '--agent-user', String(process.getuid!()), '--commit', 'c'.repeat(40)];
      for (const _ of [1, 2]) expect(await rollback(args(agent.sock), undefined, {})).toBe(5);
      expect(agent.seen.map(q => (q.events as { id: string }[]).map(e => e.id))).toEqual([['rollback-koine-0.3-cccccccccccc'], ['rollback-koine-0.3-cccccccccccc']]);
      expect(errors[0]).toContain('gave no answer. The request was sent, and the agent may have taken it: these may be stored, or wait in its queue:\n  rollback koine, id rollback-koine-0.3-cccccccccccc\n');
      expect(errors[0]).toContain('Found: it is written, and step 2 run again leaves it out and sends the rest. Not found, and nothing waiting: run step 2 again, which gives the events the same ids; an id the ledger holds is refused, not stored again.');
      expect(errors[0]).not.toContain('nothing was written');
      expect(await rollback(args(path.join(r.dir, 'none.sock')), undefined, {})).toBe(3);
      expect(errors.at(-1)).toMatch(/^ledger:rollback: nothing was written: the ledger agent's socket \S+ does not answer: ENOENT; nothing was sent$/);
    } finally {
      native.standIn = undefined;
      said.mockRestore();
      await agent.close();
    }
  });

  it('DD-528: a request the agent refused unread (peer-cwd-timeout) is sent again, as by the writing tool, with nothing printed; refused so each time, the error says that nothing was written', LIMIT, async () => {
    const r = await rolledBack();
    const unread = { ok: false, code: 'peer-cwd-timeout', reason: 'silent' };
    let times = 2;
    const agent = await standIn(r.dir, () => (times-- > 0 ? unread : true));
    const errors: string[] = [];
    const said = vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => void errors.push(a.join(' ')));
    try {
      const uid = process.getuid!();
      const waited: number[] = [];
      const o = { repo: r.work, project: 'koine', socket: agent.sock, agentUid: uid, commit: 'c'.repeat(40), readPeer: () => ({ uid, gid: 0, pid: 1 }), sleep: async (ms: number) => waited.push(ms) };
      expect(await submit(o)).toMatchObject({ rollback: { ok: true } });
      expect([agent.seen.length, waited]).toEqual([3, [2000, 4000]]);
      expect(errors).toEqual([]);
      times = 99;
      await expect(submit(o)).rejects.toThrow('the agent refused the rollback: {"ok":false,"code":"peer-cwd-timeout","reason":"silent; sent 6 times and never read by the agent: this submit wrote nothing"}');
      expect(firstTypes(agent.seen)).toEqual(Array(9).fill('rollback'));
    } finally {
      said.mockRestore();
      await agent.close();
    }
  });

  it('DD-337: the native module that cannot be loaded (not built): a usage error, exit 2, that says how to build it; no stack, nothing sent', LIMIT, async () => {
    const r = await rolledBack();
    const agent = await standIn(r.dir);
    const errors: string[] = [];
    const said = vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => void errors.push(a.join(' ')));
    native.missing = path.join(r.dir, 'not-built', 'peercred.node');
    try {
      const args = ['--project', 'koine', '--repo', r.work, '--submit', agent.sock, '--agent-user', String(process.getuid!()), '--commit', 'c'.repeat(40)];
      expect(await rollback(args, undefined, {})).toBe(2);
      expect(errors.join('\n')).toMatch(/^ledger:rollback: the native module atlas\/native\/peercred cannot be loaded \(.*peercred\.node.*\): build it with `npm run -s native:build` in atlas\/; nothing was sent$/);
      expect(errors.join('\n')).not.toMatch(/\n\s+at /);
      expect(agent.seen).toEqual([]);
    } finally {
      native.missing = undefined;
      said.mockRestore();
      await agent.close();
    }
  });
});

describe('the findings and the decisions the ledger took after the cutover (DD-240)', () => {
  it('are on the page rendered back, from the projection: registered, changed, resolved, asked and answered; 记入 from what merged since', LIMIT, async () => {
    const at = '2026-12-08T20:00:00Z';
    const record = 'progress/history/koine/2026-12-08-a05-t01-batch2.md';
    const ev = (type: string, subject: string, payload: Record<string, unknown>, o: Partial<EventDraft> = {}): EventDraft => ({ type, project: 'koine', subject, payload, mode: 'ledger', ...o });
    const answer = (text: string) => ({ answer: text, answered_by: 'owner', file: 'owner-answers.json', sha256: 'a'.repeat(64) });
    const { r } = await switched(() => [
      ev('id.lease', 'DD', { from: 232, to: 240 }),
      // a finding registered after the cutover, an imported one graded and assigned again, another resolved by a record
      ev('finding.open', 'DD-232', { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: '`koine/0.3/A05/T01` 批 2', text: '切换后登记的发现', suggestion: '由 `koine/0.3/A05/T02` 承接', assignees: ['koine/0.3/A05/T02'] }),
      ev('finding.grade', 'DD-224', { severity: '高', basis: 'OD-D290' }),
      ev('finding.assign', 'DD-224', { assignees: ['koine/0.3/A05/T01'], basis: 'OD-D290' }),
      ev('claim.confirm', 'DD-200', { claim: 'finding', record, values: { resolves: ['DD-200'] }, commit: 'c'.repeat(40) }, { source: 'reconciler' }),
      // the imported open decision answered; one asked and answered; one asked
      ev('decision.answer', 'OD-D290', answer('批准'), { at }),
      ev('id.lease', 'OD-D', { from: 291, to: 300 }),
      ev('decision.open', 'OD-D291', { question: '甲还是乙', options: ['甲', '乙'], tasks: ['koine/0.3/A05/T01'], criteria: ['koine/0.3/A05/T01#D1'], asked_by: 'koine' }),
      ev('decision.answer', 'OD-D291', answer('甲'), { at }),
      ev('decision.open', 'OD-D292', { question: '丙', options: ['丁（推荐）', '戊'], tasks: ['koine/0.3/A05/T01'], criteria: [], asked_by: 'koine' }),
      // krepi's 已决定 is written newest first
      ev('decision.answer', 'OD-K62', answer('3,300 s'), { project: 'krepi', at }),
    ]);
    // what merged since the cutover: the record that resolves OD-D290 and an ADR that concludes OD-D291
    r.merge({
      [record]: '---\nkind: batch\ndate: 2026-12-08\ntask: koine/0.3/A05/T01\nbatch: 2\ncriteria_checked: []\nresolves: [OD-D290, DD-200]\n---\n\n# 批 2\n',
      'docs/decisions/0100-koine-sample.md': '---\nkind: adr\nstatus: accepted\ndate: 2026-12-08\nconcludes: [OD-D291]\n---\n\n# ADR-0100：样例\n',
    });
    const res = await prepare({ repo: r.work, rev: r.git('rev-parse', 'HEAD').trim(), project: 'koine', day: '2026-12-08', nextItems: () => [] });
    const page = res.files.get('progress/projects/koine-0.3.md')!;
    const rows = (heading: string) => (new RegExp(`\n${heading}\n\n(?:[^|#\n][^\n]*\n+)*((?:\\|[^\n]*\n)+)`).exec(page)?.[1] ?? '').split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| 编号') && !l.startsWith('| ---'));
    expect(rows('## 待负责人决定')).toEqual(['| OD-D292 | 丙 | `koine/0.3/A05/T01` | 丁（推荐）；戊 |']);
    expect(rows('### 已决定').slice(2)).toEqual([
      '| OD-D290 | 2026-12-08 | 批准 | [2026-12-08-a05-t01-batch2](../history/koine/2026-12-08-a05-t01-batch2.md) |',
      '| OD-D291 | 2026-12-08 | 甲 | [ADR-0100](../../docs/decisions/0100-koine-sample.md) |',
    ]);
    // the imported rows in the page's order (DD-201 the samples' 等补记录, OPEN at the end), then the ledger's
    expect(rows('## 发现登记')).toEqual([
      '| DD-224 | 2026-12-06 | OPEN | `koine/0.3/A05/T01` [批 1](../history/koine/2026-12-04-a05-t00-start.md#发现) | （高）对账器首次启动的补读不带“待判的关闭” | 由 `koine/0.3/A05/T02` 批 1 以计划变更纳入 | `koine/0.3/A05/T01` |',
      '| DD-201 | 2026-12-03 | OPEN | `koine/0.3/A05/T00` 开工 | （中）没有记录列出它的处置 | 已改 | — |',
      '| DD-232 | 2026-12-08 | OPEN | `koine/0.3/A05/T01` 批 2 | （中）切换后登记的发现 | 由 `koine/0.3/A05/T02` 承接 | `koine/0.3/A05/T02` |',
    ]);
    // DD-200, resolved in the ledger, goes to 已处置 after its imported rows
    expect(rows('### 已处置').map(l => l.split(' | ').slice(0, 3).join(' | '))).toEqual(['| DD-214 | 2026-12-05 | ABSORBED', '| DD-210 | 2026-12-04 | RESOLVED', '| DD-205 | 2026-12-04 | DEFERRED', '| DD-200 | 2026-11-30 | RESOLVED']);
    // a table the page wrote newest first takes the ledger's rows at its top (krepi's 已决定); OD-K62, which nothing merged
    // since records, is recorded by the rollback pull request's record (--record; DD-406)
    const rollbackRecord = { path: 'progress/history/krepi/2026-12-09-rollback.md', text: '---\nkind: plan-change\ndate: 2026-12-09\nresolves: [OD-K62]\n---\n\n# 回退\n' };
    const krepi = (await prepare({ repo: r.work, rev: r.git('rev-parse', 'HEAD').trim(), project: 'krepi', day: '2026-12-08', nextItems: () => [], record: rollbackRecord })).files.get('progress/projects/krepi-0.1.md')!;
    const decided = krepi.split('\n### 已决定\n')[1].split('\n').filter(l => /^\| OD-/.test(l)).map(l => l.split(' | ').slice(0, 3).join(' | '));
    expect(decided).toEqual(['| OD-K62 | 2026-12-08 | 3,300 s', '| OD-K61 | 2026-12-01 | 第 349 项：照推荐', '| OD-K60 | 2026-11-30 | 第 340 项：照推荐']);
    expect(krepi.split('\n## 待负责人决定\n')[1].split('\n### ')[0]).not.toContain('OD-K62');
  });
});

describe('the numbers of ADR after a rollback, once the ledger leased them (OD-D331; DD-243)', () => {
  const lease = (project: string, n: number): EventDraft => ({ type: 'id.lease', project, subject: 'ADR', payload: { from: n, to: n }, mode: 'ledger' });
  const leases = [lease('koine', 100), lease('kyto', 101), lease('koine', 102), lease('koine', 103)];

  it('the floor line gives ADR the larger of the ledger\'s largest and main\'s, for every project to take ADR numbers in git from', LIMIT, async () => {
    const { r } = await switched(() => leases);
    // koine's ADR-0100 merged; its 0102 and 0103, and kyto's 0101, are in pull requests not merged
    r.merge({ 'docs/decisions/0100-koine-sample.md': '# ADR-0100：甲\n' });
    const floorOf = async (project: string) => {
      const res = await prepare({ repo: r.work, rev: r.git('rev-parse', 'HEAD').trim(), project, day: '2026-12-08', nextItems: () => [] });
      return { line: res.files.get(`progress/projects/${project}-${STAGES[project]}.md`)!.split('\n').find(l => l.startsWith(FLOOR_LINE))!, voids: res.voids };
    };
    const koine = await floorOf('koine');
    expect(koine.line).toContain('`ADR` 103');
    expect(koine.line).toContain('各项目都照它在 git 上取号，OD-D331');
    // the voids the second step will write: koine's 0102 and 0103, one per lease (0100 is on main, 0101 is kyto's)
    expect(koine.voids).toBe(2);
    // main holds a larger number than the ledger leased: the floor is main's
    r.merge({ 'docs/decisions/0120-git-sample.md': '# ADR-0120：乙\n' });
    expect((await floorOf('koine')).line).toContain('`ADR` 120');
    expect((await floorOf('kyto')).line).toContain('`ADR` 120');
    // the second step compares the page with the ledger's floor alone (no lease of ADR after a rollback)
    const g = replay(spec, (await readExport(r.work)).events).groups.main;
    expect(rollbackFloors(spec, g, 'koine').get('ADR')).toBe(103);
    expect(rollbackFloors(spec, g, 'koine', 120).get('ADR')).toBe(120);
  });

  it('krino\'s floor line does not take the others back to git for ADR numbers, while that of each of the five still does (koine/0.3/A05/T11 D2; OD-D661)', LIMIT, async () => {
    const own = [
      { type: 'id.lease', project: 'krino', subject: 'FD', payload: { from: 6, to: 10 }, mode: 'ledger' },
      { type: 'id.lease', project: 'krino', subject: 'ADR', payload: { from: 104, to: 104 }, mode: 'ledger' },
    ];
    const row = (state: string) => tracking({ ...Object.fromEntries(Object.entries(STAGES).map(([p, s]) => [p, [s, '台账'] as const])), krino: ['0.1', state] });
    const overview = (r: ReadRepo) => r.read('progress/README.md').replace(/^(\| casξ · kyto \| )(.*)$/m, '$1$2\n| casξ · krino | 见台账 | [krino 0.1 状态](projects/krino-0.1.md) |');
    let since = '';
    const { r, a, cutovers } = await switched(q => {
      // krino joins last: its pointer page, its rows of the table and of the overview, in one merge
      since = q.merge({ 'docs/governance/tracking.md': row('台账'), 'progress/README.md': overview(q), 'progress/projects/krino-0.1.md': pointerPage('krino', '0.1') });
      return [...leases, { type: 'cutover', project: 'krino', subject: 'krino', payload: { stage: '0.1', commit: since, deadline: '2027-01-06' } }, ...own];
    });
    const rev = r.git('rev-parse', 'HEAD').trim();
    const lineOf = async (project: string, stage: string) => (await prepare({ repo: r.work, rev, project, day: '2026-12-23', nextItems: () => [] })).files
      .get(`progress/projects/${project}-${stage}.md`)!.split('\n').find(l => l.startsWith(FLOOR_LINE))!;
    const krino = await lineOf('krino', '0.1');
    expect(krino).toContain('`FD` 10');
    expect(krino).not.toContain('`ADR`');
    expect(krino).not.toContain('各项目都照它在 git 上取号');
    expect(krino).toContain('ADR 号不因本项目回退而改在 git 上取');
    for (const [p, stage] of Object.entries(STAGES)) {
      const line = await lineOf(p, stage);
      expect(line, p).toContain('`ADR` 104');
      // the sentence of the five, word for word as before krino
      expect(line.slice(line.indexOf('（')), p).toBe('（台账中分配过的最大号，含作废；回退之后在 git 上取号从下一个起，ADR-0076 决策 13；`ADR` 另取 main 上的最大号中较大的一个，各项目都照它在 git 上取号，OD-D331）。');
    }
    // the others go on leasing ADR numbers after krino's first step: krino's page is not below the ledger for that, and
    // the second step goes on to the agent (there is none here)
    r.merge(Object.fromEntries((await prepare({ repo: r.work, rev, project: 'krino', day: '2026-12-23', nextItems: () => [] })).files));
    await r.exportAt(a, [...cutoverDrafts(cutovers), ...leases, { type: 'cutover', project: 'krino', subject: 'krino', payload: { stage: '0.1', commit: since, deadline: '2027-01-06' } }, ...own, lease('koine', 105)]);
    const step2 = submit({ repo: r.work, project: 'krino', socket: path.join(r.dir, 'no-agent.sock'), agentUid: process.getuid!(), readPeer: () => ({ uid: process.getuid!(), gid: 0, pid: 1 }), commit: 'c'.repeat(40) });
    await expect(step2).rejects.toThrow(AgentUnreachable);
  });

  it('voids the ADR numbers the project leased that main holds no file of, in main; another project\'s stay leased', LIMIT, async () => {
    const { r, a, cutovers } = await switched(() => leases);
    r.merge({ 'docs/decisions/0100-koine-sample.md': '# ADR-0100：甲\n' });
    const { events } = await readExport(r.work);
    const g = replay(spec, events).groups.main;
    const projects = new Map(events.map(e => [e.seq, e.project]));
    const input = { adrOnMain: new Set([99, 100]), projectAt: (seq: number) => projects.get(seq) };
    const adr = (project: string) => voidDrafts(spec, g, project, input).filter(d => d.subject === 'ADR').map(d => [d.payload.from, d.payload.to]);
    expect(adr('koine')).toEqual([[102, 102], [103, 103]]);
    expect(adr('kyto')).toEqual([[101, 101]]);
    expect(adr('krepi')).toEqual([]);
    // the rollback, then koine's voids, as the second step writes them (shadow: the row reads 已回退): they act on main
    const back: EventDraft = { type: 'rollback', project: 'koine', subject: 'koine', payload: { stage: '0.3', commit: 'c'.repeat(40) }, mode: 'shadow' };
    const voids = voidDrafts(spec, g, 'koine', input).map(d => ({ ...d, project: 'koine', mode: 'shadow' }));
    const after = await r.exportAt(a, [...cutoverDrafts(cutovers), ...leases, back, ...voids]);
    const segments = replay(spec, after.events).groups.main.leases.ADR.segments.map(s => [s.from, s.to, s.state]);
    expect(segments).toEqual([[100, 100, 'leased'], [101, 101, 'leased'], [102, 102, 'void'], [103, 103, 'void']]);
  });
});

describe('the records merged while the project was switched (no 130)', () => {
  it('are linked from the status page rendered back, the cutover pull request\'s own included; a record merged before the cutover is not listed', LIMIT, async () => {
    const record = (name: string) => `---\nkind: batch\ndate: 2026-12-08\ntask: koine/0.3/A05/T01\nbatch: 1\n---\n\n# ${name}\n`;
    // the cutover pull request adds a record of its own (one batch, one pull request, one record; review 1 M-3)
    const { r, cutovers } = await switched(() => [], { koine: { 'progress/history/koine/2026-12-07-c01-t00-batch1.md': record('丁') } });
    r.merge({ 'README.md': '# koine\n\n[进度总览](progress/README.md)\n', 'progress/history/koine/2026-12-08-a05-t01-batch1.md': record('甲'), 'progress/history/kyto/2026-12-08-x.md': record('乙') });
    r.merge({ 'progress/history/koine/2026-12-09-a05-t01-batch2.md': record('丙'), 'atlas/README.md': '改\n' });
    const rev = r.git('rev-parse', 'HEAD').trim();
    const res = await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-09', nextItems: () => [] });
    expect(res.since).toBe(cutovers.koine);
    expect(res.records).toEqual(['progress/history/koine/2026-12-07-c01-t00-batch1.md', 'progress/history/koine/2026-12-08-a05-t01-batch1.md', 'progress/history/koine/2026-12-09-a05-t01-batch2.md']);
    const page = res.files.get('progress/projects/koine-0.3.md')!;
    const line = page.split('\n').find(l => l.startsWith(RECORDS_LINE))!;
    // each linked from the status page (入口可达: the overview links the status page, the status page the record)
    expect(linkTargets(line, 'progress/projects/koine-0.3.md')).toEqual(res.records);
    expect(page).not.toContain('2026-12-05-a05-t00-close.md)、');
    // 入口可达 as the extractor judges it (extractor/sources/documents.ts, koine/0.3/A01/T02): with the row 已回退 the
    // records no longer count as reached through the table; the pointer page does not reach them, the page rendered back does
    const reached = (files: Record<string, string>) => {
      const c = r.merge(files);
      const md = r.git('ls-tree', '-r', '--name-only', c).split('\n').filter(f => f.endsWith('.md'));
      const facts = new Map(md.map(f => [f, linkFacts(r.git('show', `${c}:${f}`))]));
      const rows = r.git('show', `${c}:docs/governance/tracking.md`);
      const ledger = new Map(Object.entries(STAGES).filter(([p, st]) => rows.includes(`| ${p} | ${st} | 台账 |`)));
      return reachedDocuments(facts, ledger);
    };
    const back = res.files.get('docs/governance/tracking.md')!;
    const pointer = reached({ 'docs/governance/tracking.md': back });
    expect(res.records.filter(x => pointer.has(x))).toEqual([]);
    const rolled = reached(Object.fromEntries(res.files));
    expect(res.records.filter(x => rolled.has(x))).toEqual(res.records);
    // kyto, still 台账, reaches its record through the table
    expect(rolled.has('progress/history/kyto/2026-12-08-x.md')).toBe(true);
    // without one, no records line
    const kalyx = await prepare({ repo: r.work, rev, project: 'kalyx', day: '2026-12-09', nextItems: () => [] });
    expect(kalyx.files.get('progress/projects/kalyx-0.2.md')!.includes(RECORDS_LINE)).toBe(false);
  });
});

/** The files a command wrote under `out`, path → text (paths from the repository root). */
function writtenUnder(out: string): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else files[path.relative(out, p).split(path.sep).join('/')] = readFileSync(p, 'utf8');
    }
  };
  walk(out);
  return files;
}

/**
 * The extractor's gate on tables and cells (extractor/spec-gate.ts) for a current status page of koine 0.3, with the spec
 * and the document categories of its own tests (tests/fixtures/spec-gate/): the problems of its T13 rows (已决定).
 */
function decidedProblems(page: string): string[] {
  const fix = (f: string) => readFileSync(new URL(`../fixtures/spec-gate/${f}`, import.meta.url), 'utf8');
  const readme = ['# 进度总览', '', '## 已启动项目', '', '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |', '| casξ · koine | IN PROGRESS | [koine 0.3 状态](projects/koine-0.3.md) |', ''].join('\n');
  const rules = rulesFromTexts({ spec: fix('metadata.md'), documents: fix('documents.md'), readme }, [], parseCtx('0'.repeat(40)))!;
  return tableProblems('progress/projects/koine-0.3.md', parseMd(page), rules, false).filter(p => p.message.startsWith('T13')).map(p => `${p.line} ${p.code} ${p.message}`);
}

describe('the rollback\'s overview row and 记入 (DD-405, DD-406; koine/0.3/A05/T06 D1 (b), (c), D3)', () => {
  it('the overview of T16\'s header now (with 状态): the project\'s 工作状态 goes back to IN PROGRESS, 状态 as written, and the extractor says nothing of the row (DD-405)', LIMIT, async () => {
    // the overview as main has it (the test service's seed, T16 with 状态 and the columns after it)
    const overview = readFileSync(new URL('../fixtures/test-service/seed/progress/README.md', import.meta.url), 'utf8');
    const { r } = await switched(() => [], {}, { overview });
    const before = r.read('progress/README.md');
    expect(before).toContain('| casξ · koine | 进行 | 见台账 |');
    const out = temp('rb');
    expect(await rollback(['--project', 'koine', '--repo', r.work, '--day', '2026-12-09', '--out', out])).toBe(0);
    const files = writtenUnder(out);
    // the rollback pull request merged: the extractor on its overview row (readme-state-value)
    const c = r.merge(files);
    const core = (await extractSample(r.work, c, path.join(temp('rbx'), 'data'))).core;
    const line = files['progress/README.md'].split('\n').findIndex(l => l.startsWith('| casξ · koine |')) + 1;
    const said = core.diagnostics.filter(d => d.code === 'readme-state-value' && d.src?.path === 'progress/README.md' && d.src.line === line);
    expect(said.map(d => [d.level, d.code, d.message])).toEqual([]);
    expect(files['progress/README.md']).toBe(before.replace('| casξ · koine | 进行 | 见台账 |', '| casξ · koine | 进行 | IN PROGRESS |'));
  });

  it('a row whose 工作状态 does not read 见台账 stops the first step, writing nothing (DD-405)', LIMIT, async () => {
    const { r } = await switched();
    const rev = r.merge({ 'progress/README.md': r.read('progress/README.md').replace('| casξ · kosmo | 见台账 |', '| casξ · kosmo | IN PROGRESS |') });
    await expect(prepare({ repo: r.work, rev, project: 'kosmo', day: '2026-12-09', nextItems: () => [] })).rejects.toThrow(/progress\/README\.md at [0-9a-f]{8}: kosmo's row has no 工作状态 reading 见台账/);
  });

  it('a decision the ledger answered after the cutover that nothing merged since records: 记入 links the rollback pull request\'s record (--record), as T13 takes it (DD-406)', LIMIT, async () => {
    const answer = { answer: '甲', answered_by: 'owner', file: 'owner-answers.json', sha256: 'a'.repeat(64) };
    const { r } = await switched(() => [
      { type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from: 291, to: 300 }, mode: 'ledger' },
      { type: 'decision.open', project: 'koine', subject: 'OD-D291', payload: { question: '甲还是乙', options: ['甲（推荐）', '乙'], tasks: [], criteria: [], asked_by: 'koine' }, mode: 'ledger' },
      { type: 'decision.answer', project: 'koine', subject: 'OD-D291', payload: answer, mode: 'ledger', at: '2026-12-08T20:00:00Z' },
    ]);
    const rev = r.git('rev-parse', 'HEAD').trim();
    // the rollback pull request's plan change resolves it (it is in the pull request, not merged: read beside --rev)
    const record = { path: 'progress/history/koine/2026-12-09-rollback-plan-change.md', text: '---\nkind: plan-change\ndate: 2026-12-09\ntasks: []\nresolves: [OD-D291]\n---\n\n# 计划变更记录：回退\n' };
    const page = (await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-09', nextItems: () => [], record })).files.get('progress/projects/koine-0.3.md')!;
    expect(decidedProblems(page)).toEqual([]);
    expect(page.split('\n').filter(l => l.startsWith('| OD-D291 |'))).toEqual(['| OD-D291 | 2026-12-08 | 甲 | [2026-12-09-rollback-plan-change](../history/koine/2026-12-09-rollback-plan-change.md) |']);

    // the command: --record read from the worktree of --out; without it, or with a record that does not list the
    // decision, the first step stops (exit 3) and writes nothing; a path outside the project's records is a usage error
    const errors: string[] = [];
    const said = vi.spyOn(console, 'error').mockImplementation(m => void errors.push(String(m)));
    try {
      const out = temp('rb');
      expect(await rollback(['--project', 'koine', '--repo', r.work, '--day', '2026-12-09', '--out', out])).toBe(3);
      expect(errors.at(-1)).toMatch(/the ledger answered OD-D291 after the cutover, and no record or ADR merged since records them: list them in the resolves of a record the rollback pull request adds under progress\/history\/koine\/ \(for koine its plan change; for another project one of its own, a decision record for one\)/);
      expect(readdirSync(out)).toEqual([]);
      expect(await rollback(['--project', 'koine', '--repo', r.work, '--day', '2026-12-09', '--record', record.path, '--out', out])).toBe(3);
      expect(errors.at(-1)).toMatch(/--record progress\/history\/koine\/2026-12-09-rollback-plan-change\.md: .* does not read \(ENOENT\)/);
      mkdirSync(path.join(out, 'progress/history/koine'), { recursive: true });
      writeFileSync(path.join(out, record.path), record.text.replace('resolves: [OD-D291]', 'resolves: [OD-D292]'));
      expect(await rollback(['--project', 'koine', '--repo', r.work, '--day', '2026-12-09', '--record', record.path, '--out', out])).toBe(3);
      expect(errors.at(-1)).toMatch(/2026-12-09-rollback-plan-change\.md does not list OD-D291 in resolves/);
      expect(await rollback(['--project', 'koine', '--repo', r.work, '--record', 'progress/history/krepi/x.md'])).toBe(2);
      expect(await rollback(['--project', 'koine', '--submit', 's', '--commit', 'a'.repeat(40), '--record', record.path])).toBe(2);
      writeFileSync(path.join(out, record.path), record.text);
      expect(await rollback(['--project', 'koine', '--repo', r.work, '--day', '2026-12-09', '--record', record.path, '--out', out])).toBe(0);
      const written = readFileSync(path.join(out, 'progress/projects/koine-0.3.md'), 'utf8');
      expect(written.split('\n').filter(l => l.startsWith('| OD-D291 |'))).toEqual(page.split('\n').filter(l => l.startsWith('| OD-D291 |')));
    } finally {
      said.mockRestore();
    }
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

describe('a cell text the rollback renders into a page of git (DD-407; koine/0.3/A05/T06 D1 (d), D4)', () => {
  it('a line citation without a commit in a finding the ledger registered: the local preview refuses it, naming the cell, so the rollback renders none into the status page (citation-unpinned; design row 7)', LIMIT, async () => {
    const { r, a, cutovers } = await switched();
    const rev = r.git('rev-parse', 'HEAD').trim();
    const lease: EventDraft = { type: 'id.lease', project: 'koine', subject: 'DD', payload: { from: 290, to: 300 }, mode: 'ledger' };
    const base = [...cutoverDrafts(cutovers), lease];
    const { events } = await r.exportAt(a, base);
    // as DD-406's first registration wrote it: the status page's line, unpinned
    const draft = { type: 'finding.open', subject: 'DD-290', payload: {
      stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: '`koine/0.3/A05/T01` 批 2（koine#2，合并前登记）',
      text: '回退渲染的“已决定”中“记入”写“—”（`progress/projects/koine-0.3.md:17`）', suggestion: '回退 PR 随附的记录以 resolves 记入', assignees: [],
    } };
    const answer = await localPreview(r, rev, events, draft);
    expect.soft(answer.outcomes?.[0]).toMatchObject({
      status: 'refused', code: 'cell-citation',
      reason: expect.stringContaining('payload.text (T14 发现), cell-citation: the line citation progress/projects/koine-0.3.md:17 names progress/projects/koine-0.3.md without a commit'),
    });
    // what the preview let through is exported (a refused draft: none), and the rollback renders it back
    const passed: EventDraft[] = answer.ok ? [{ type: draft.type, project: 'koine', subject: draft.subject, payload: draft.payload, mode: 'ledger' }] : [];
    await r.exportAt(a, [...base, ...passed]);
    const res = await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-09', nextItems: () => [] });
    const c = r.merge(Object.fromEntries(res.files));
    const core = (await extractSample(r.work, c, path.join(temp('rbc'), 'data'))).core;
    const unpinned = core.diagnostics.filter(d => d.code === 'citation-unpinned' && d.message.includes('the line citation progress/projects/koine-0.3.md:17 '));
    expect(unpinned.map(d => [d.level, d.src?.path, d.message.slice(0, 80)])).toEqual([]);
  });
});

/** A commit of `files` on `base`, on a branch of its own (main stays where it is), as the head of a pull request is read. */
function commitOn(r: ReadRepo, base: string, files: Record<string, string>): string {
  r.git('checkout', '-q', '-b', `pr-at-${base.slice(0, 8)}`, base);
  r.write(files);
  r.git('add', '-A');
  r.git('commit', '-q', '--no-verify', '-m', 'the rollback pull request');
  const head = r.git('rev-parse', 'HEAD').trim();
  r.git('checkout', '-q', 'main');
  return head;
}

describe('the milestone and task tables of the page rendered back (DD-408; koine/0.3/A05/T06 D1 (e), D3)', () => {
  it('after a close record merges and a plan change adds a task to its milestone, the milestone row is derived from the tasks of the plan at --rev and every task has a row, its note from the claims and the events (stage-milestone-state, stage-milestone-note; design rows 9, 15, 16)', LIMIT, async () => {
    const { r, a, cutovers } = await switched();
    const page = 'progress/projects/koine-0.3.md';
    // the extractor on the rollback pull request: what it says of the milestone rows of koine's page
    const said = async (rev: string, files: Map<string, string>) => {
      const core = (await extractSample(r.work, commitOn(r, rev, Object.fromEntries(files)), path.join(temp('rbe'), 'data'))).core;
      return core.diagnostics.filter(d => d.code.startsWith('stage-milestone-') && d.src?.path === page).map(d => [d.level, d.code, d.message.replace(/^\S+:\d+: /, '')]);
    };
    const g00 = (text: string) => text.split('\n').filter(l => /^\| koine\/0\.3\/G00(\/T\d{2})? \|/.test(l));
    const link = `[2026-12-08-g00-t04-close](../history/koine/2026-12-08-g00-t04-close.md)`;
    // 1. G00/T04's close record merges after the cutover and the reconciler confirms it: both tasks of G00 COMPLETE. Each
    // note: the criteria checked, the batch (T56's: the plan's records give G00/T03 batch 2) and the last merged record
    const m1 = r.merge({ [CLOSE]: CLOSE_TEXT });
    await r.exportAt(a, [...cutoverDrafts(cutovers), ...closeEvents(m1)]);
    const first = (await prepare({ repo: r.work, rev: m1, project: 'koine', day: '2026-12-08', nextItems: () => [] })).files;
    expect.soft(await said(m1, first)).toEqual([]);
    expect.soft(g00(first.get(page)!)).toEqual([
      '| koine/0.3/G00 | COMPLETE | PASS | 决策；2 个任务；T03、T04 COMPLETE |',
      '| koine/0.3/G00/T03 | COMPLETE | PASS | D1、D2 勾选；批 2；[2026-12-05-g00-t03-close](../history/koine/2026-12-05-g00-t03-close.md) |',
      `| koine/0.3/G00/T04 | COMPLETE | PASS | D1、D2 勾选；${link} |`,
    ]);
    // 2. a plan change adds G00/T05: G00 is IN PROGRESS again, of three tasks, and the new task has its row
    const m2 = r.merge({ 'plans/koine-0.3.md': planWithG00T05() });
    const second = (await prepare({ repo: r.work, rev: m2, project: 'koine', day: '2026-12-08', nextItems: () => [] })).files;
    expect.soft(await said(m2, second)).toEqual([]);
    expect(g00(second.get(page)!)).toEqual([
      '| koine/0.3/G00 | IN PROGRESS | NOT RUN | 决策；3 个任务；T03、T04 COMPLETE |',
      '| koine/0.3/G00/T03 | COMPLETE | PASS | D1、D2 勾选；批 2；[2026-12-05-g00-t03-close](../history/koine/2026-12-05-g00-t03-close.md) |',
      `| koine/0.3/G00/T04 | COMPLETE | PASS | D1、D2 勾选；${link} |`,
      '| koine/0.3/G00/T05 | PLANNED | NOT RUN | 未开工 |',
    ]);
  });
});

/**
 * koine/0.3/A04/T07 (D1 (iv), (v); D3): the rollback pull request, and those after it, against the checks of the page it
 * restores. A finding registered before the cutover names pull requests with bare numbers, as pages wrote them before
 * the gate; the budget cell of an active task holds a note in parentheses with two links relative to plans/, the limit
 * of the full gate and the clause of TS-07; the ledger took a low and a medium finding (the second names a bare
 * number) while koine was in 台账.
 */
describe('the rollback pull request and those after it pass the checks of the restored page (koine/0.3/A04/T07 D3; 0.3\'s DD-467, DD-376)', () => {
  const PAGE = 'progress/projects/koine-0.3.md';
  const CELL = 'M，≤3 个 `atlas/` 的 PR（PR 1 新增；见 [关闭记录](../progress/history/koine/2026-12-05-g00-t03-close.md)、[交付计划](koine.md#任务行与执行)），完整门 ≤2 次；用尽按 TS-07 停止';
  const plan = koinePlan().replace(new RegExp(`^(\\| ${UNDONE} \\|.*\\| )M；≤3 个 PR \\|$`, 'm'), `$1${CELL} |`);
  /** `page` with `line` added after the last row of the findings table under `heading`. */
  const added = (page: string, heading: string, line: string): string => {
    const t = page.split('\n');
    let at = t.findIndex((l, n) => n > t.indexOf(heading) && l.startsWith('|'));
    while (t[at + 1]?.startsWith('|')) at++;
    t.splice(at + 1, 0, line);
    return t.join('\n');
  };
  const run = async (r: ReadRepo, rev: string) => (await extractSample(r.work, rev, path.join(temp('rb'), 'data'))).core.diagnostics;
  const said = (ds: Awaited<ReturnType<typeof run>>, ...codes: string[]) => ds.filter(d => codes.includes(d.code)).map(d => [d.level, d.code, d.src?.path, d.src?.line]);
  /** koine switched, exported with `events` after sinceCutover's (its decision left out: nothing records it), and its rollback merged with `files`. */
  async function rolledBack(events: EventDraft[] = [], files: Record<string, string> = {}): Promise<{ r: ReadRepo; rev: string; text: string }> {
    const r = repo({ koine: ['0.3', '影子'] }, { 'plans/koine-0.3.md': plan });
    const a = r.merge({ [PAGE]: r.read(PAGE).replace('导出的快照没有写阶段目录的去留', '导出的快照没有写阶段目录的去留（PR #12、kalyx #60）') });
    const c = r.cutover('koine');
    await exportKoine(r, a, c, '0.3', [...sinceCutover(c).filter(d => !d.type.startsWith('decision.')), ...events]);
    const res = await prepare({ repo: r.work, rev: c, project: 'koine', day: '2026-12-08' });
    return { r, text: res.files.get(PAGE)!, rev: r.merge({ ...Object.fromEntries(res.files), ...files }) };
  }

  it('(iv) the lines the rollback restores are no new bare references, on the page of the project rolled back alone', LIMIT, async () => {
    // another project's page and a document changed in the same pull request are judged as before
    const kyto = 'progress/projects/kyto-0.1.md';
    const { r, rev, text } = await rolledBack([], { 'docs/z.md': '# z\n\n见 PR #99。\n', [kyto]: `${readFileSync(new URL(`../fixtures/import/${kyto}`, import.meta.url), 'utf8').trimEnd()}\n\n见 PR #98。\n` });
    expect(text).toContain('（PR #12、kalyx #60）');
    expect(text).toContain('见 PR #7');
    expect(said(await run(r, rev), 'gate-bare-pr', 'gate-bare-main')).toEqual([
      ['error', 'gate-bare-pr', 'docs/z.md', 3], ['error', 'gate-bare-pr', kyto, r.read(kyto).trimEnd().split('\n').length],
    ]);
  });

  it('(iv) 下一步 gives the size, the limit of the first clause and the use of a budget, not the other clauses and links of the plan\'s cell', LIMIT, async () => {
    const { r, rev, text } = await rolledBack();
    expect(said(await run(r, rev), 'next-step-shape', 'link-target-missing').filter(([, , page]) => page === PAGE)).toEqual([]);
    expect(pageItems(text)).toContain(`\`${UNDONE}\`（活动，已开工）：D1、D2；剩余预算 M，≤3 个 \`atlas/\` 的 PR，用 0。`);
  });

  it('(v) a low finding the ledger took while the project was in 台账 is no finding-severity while the row reads 已回退: in the rollback, after it, disposed; one taken in git after it, or low before the cutover, is', LIMIT, async () => {
    // DD-234: registered 中 and regraded 低; DD-235: registered 低, then 中 (its row says so); DD-224, on the page before the
    // cutover, regraded 低 while the project was in 台账: not registered then, so judged (the task row does not take it in)
    const grade = (id: string, severity: string) => koineEvent('finding.grade', id, { severity, basis: 'koine#1' });
    const { r, rev, text } = await rolledBack([openFinding('DD-234', '中', '改判的发现'), grade('DD-234', '低'), openFinding('DD-235', '低', '改判的发现'), grade('DD-235', '中'), grade('DD-224', '低')]);
    for (const [id, severity] of [['DD-232', '低'], ['DD-234', '低'], ['DD-235', '中'], ['DD-224', '低']]) expect(text).toMatch(new RegExp(`^\\| ${id} \\|.*\\| （${severity}）`, 'm'));
    const line = text.split('\n').find(l => l.startsWith('| DD-232 '))!;
    const moved = added(text.replace(`${line}\n`, ''), '### 已处置', line.replace(' | OPEN | ', ' | DEFERRED | '));
    const inGit = added(moved, '## 发现登记', `| DD-241 | 2026-12-09 | OPEN | \`${UNDONE}\` 批 3 | （低）回退之后在 git 上新登的低级发现 | 样例 | — |`);
    const pages: [string, string, string][] = [['the rollback', text, rev], ['the next one', text, r.merge({ 'docs/x.md': '# x\n' })], ['disposed', moved, r.merge({ [PAGE]: moved })], ['taken in git', inGit, r.merge({ [PAGE]: inGit })]];
    const got: [string, string[]][] = [];
    for (const [what, page, at] of pages) {
      const ds = (await run(r, at)).filter(d => d.code === 'finding-severity' && d.src?.path === PAGE);
      got.push([what, ds.map(d => /^\| (\S+) \|/.exec(page.split('\n')[d.src!.line! - 1])![1]).sort()]);
    }
    expect(got).toEqual([['the rollback', ['DD-224']], ['the next one', ['DD-224']], ['disposed', ['DD-224']], ['taken in git', ['DD-224', 'DD-241']]]);
  });
});

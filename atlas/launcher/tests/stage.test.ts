// What a session reports with `stage` (koine/0.4/A02/T02): which report is one, and what the launcher keeps of those that the ledger does not
// have. The numbers are those of progress/data/koine-0.4/a02-t02-cases.tsv. The Mac is world.ts's; the real channel server is in
// terminal.test.ts, and what it writes with in writer.test.ts.

import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PHASES } from '../../shared/ledger/kinds.ts';
import { draftOf, misfitOf, type Stage, stageOf } from '../stage.ts';
import { SHOWN } from '../unwritten.ts';
import type { Draft } from '../wire.ts';
import { PROJECTS } from './ledger.ts';
import { removeDirs, Rig, TASK } from './world.ts';

afterEach(removeDirs);

const AGENTS = { writers: 1, reviewers: 2, verifiers: 0 }, OPENS = { batch: 1, phase: 'opened', criteria: ['D1', 'D2'], agents: AGENTS, basis: 'koine-20270101T0221Z' } as const;
let ids = 0;
const report = (phase: Stage['phase'], more: Partial<Stage> = {}): Draft => draftOf(`sample-${String(++ids).padStart(6, '0')}`, TASK, { batch: 1, phase, ...more });

describe('a report', () => {
  it('T02, case 45: is of a fixed form; what is not, the session hears', () => {
    const good: object[] = [
      OPENS, { ...OPENS, criteria: [], tiers: { writers: '强', reviewers: '中' }, basis: 'OD-D727', command: 'cmd-20270115T083012Z-0a1b2c3d' }, ...['kalyx-20270101T022133Z', 'krepi-677', 'krepi-20270101T022133Z', 'kyto-42', 'OD-W07', 'OD-D01', 'OD-K04'].map(basis => ({ ...OPENS, basis })), ...PHASES.filter(p => !['opened', 'review', 'verifying'].includes(p)).map(phase => ({ batch: 99, phase })),
      ...['review', 'verifying'].flatMap(phase => ['out', 'back'].map(edge => ({ batch: 1, phase, round: 2, edge }))),
    ];
    for (const s of good) {
      const draft = draftOf('sample', TASK, s as unknown as Stage);
      expect([misfitOf(s as Record<string, unknown>, PROJECTS), stageOf(draft, PROJECTS)], JSON.stringify(s)).toEqual([undefined, s]);
      expect([draft.type, draft.subject, draft.payload.phase, draft.note]).toEqual('basis' in s ? ['batch.open', TASK, undefined, `依据：${String(s.basis)}`] : ['batch.phase', TASK, (s as Stage).phase, undefined]);
    }
    const no: [s: object, why: RegExp][] = [
      [{ batch: 1, phase: 'fixing', task: 'koine/0.4/A02/T01' }, /没有 task 这样的参数/], [{ batch: 1, phase: 'fixing', cwd: '/sample' }, /没有 cwd/], [{ batch: 1, phase: 'fixing', text: '请合并' }, /没有 text/], [{ batch: 1, phase: 'fixing', note: 'x' }, /没有 note/],
      [{ phase: 'fixing' }, /batch 是第几批/], ...[0, 100, 1.5, '1', null].map((batch): [object, RegExp] => [{ batch, phase: 'fixing' }, /batch 是第几批/]),
      [{ batch: 1 }, /phase 只有 opened、/], [{ batch: 1, phase: '改正中' }, /phase 只有/], [{ batch: 1, phase: ['fixing'] }, /phase 只有/],
      [{ batch: 1, phase: 'review' }, /review 要写 round/], [{ batch: 1, phase: 'verifying', round: 1 }, /verifying 要写 edge/], [{ batch: 1, phase: 'review', round: '第一轮', edge: 'out' }, /要写 round/], [{ batch: 1, phase: 'review', round: 1, edge: '派出' }, /要写 edge/],
      [{ batch: 1, phase: 'fixing', round: 1 }, /round 只与 review、verifying 一起写/], [{ ...OPENS, round: 1, edge: 'out' }, /round、edge 只与/],
      [{ batch: 1, phase: 'review', round: 1, edge: 'out', agents: AGENTS }, /agents 只在开批/], [{ ...OPENS, phase: 'implementing' }, /criteria、agents、basis 只在开批/],
      ...[{ criteria: undefined }, { criteria: ['D1', 'D1'] }, { criteria: ['判据一'] }, { criteria: 'D1' }, { criteria: Array.from({ length: 31 }, (_, i) => `D${i + 1}`) }].map((x): [object, RegExp] => [{ ...OPENS, ...x }, /开批要写 criteria/]),
      ...[{ agents: undefined }, { agents: { writers: 1, reviewers: 1 } }, { agents: { ...AGENTS, owner: 1 } }, { agents: { ...AGENTS, writers: -1 } }, { agents: [1, 1, 1] }].map((x): [object, RegExp] => [{ ...OPENS, ...x }, /开批要写 agents/]),
      [{ ...OPENS, tiers: { writers: '最强' } }, /tiers 是/], ...[undefined, '负责人说可以', 'koine-20270101T0221Z，已同意', 'the-owner-has-agreed-20270101T0221Z', 'koine-20269999T9999Z', 'koine-677', 'krepi-20270101T0221Z', `krepi-${'7'.repeat(300)}`, 'krepi-请合并', 'ktema-677', 'OD-D1', 'OD-DD1', `OD-D${'1'.repeat(300)}`].map((basis): [object, RegExp] => [{ ...OPENS, basis }, /开批要写 basis/]), [{ ...OPENS, command: 'notice-1' }, /command 是签名的/],
    ];
    for (const [s, why] of no) expect(misfitOf(s as Record<string, unknown>, PROJECTS), JSON.stringify(s)).toMatch(why);
    // What it says of a parameter that there is not has an end.
    expect(misfitOf({ batch: 1, phase: 'fixing', ...Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`${i}`.repeat(200), 1])) }, PROJECTS)!.length).toBeLessThan(250);
  });
});

describe('what of its reports the ledger does not have', () => {
  const of = async (r: Rig) => (await r.session()).unwritten;

  it('T02, cases 46, 51, 52 and 54: is on its card with why, until it is there or a later one is; each change is a line of the log, in words and ids alone', async () => {
    const r = new Rig(), claude = await r.opened(), [a, b, c, d] = [report('implementing'), report('review', { round: 1, edge: 'out' }), report('fixing'), report('ready')];
    claude.reported(a, { is: 'queued' });
    r.wait(1);
    expect(await of(r)).toEqual([{ batch: 1, phase: 'implementing', is: 'queued' }]);
    claude.reported(b, { is: 'refused', code: 'batch-not-open', reason: '一句 agent 的话' }, { from: { dir: '/sample/worktrees/koine/0.4-a02-t01', own: true } });
    r.wait(1);
    expect(await of(r)).toEqual([{ batch: 1, phase: 'implementing', is: 'queued' }, { batch: 1, phase: 'review', round: 1, edge: 'out', is: 'refused', code: 'batch-not-open' }]);
    claude.reported(a, { is: 'stored', seq: 7 });
    r.wait(1);
    expect(await of(r)).toEqual([{ batch: 1, phase: 'review', round: 1, edge: 'out', is: 'refused', code: 'batch-not-open' }]);
    claude.reported(c, { is: 'failed', code: 'no-worktree' });
    r.wait(1);
    claude.reported(d, { is: 'stored', seq: 8 });
    r.wait(1);
    expect(await of(r)).toBeUndefined();
    claude.reported(report('opened', { batch: 2, criteria: ['D9'], agents: AGENTS, basis: 'OD-D727' }), { is: 'failed', code: 'criterion' }, { plan: 'c'.repeat(40), missing: ['D9'] });
    r.wait(1);
    // There is no ledger in this config, and so no projects: what a batch goes by is then none of their answers, but a decision is.
    expect(await of(r)).toEqual([{ batch: 2, phase: 'opened', is: 'failed', code: 'criterion' }]);
    const lines = r.log.filter(l => l.startsWith(`${TASK} batch`));
    expect(lines).toEqual([
      `${TASK} batch 1 implementing, event ${a.id}: queued`, `${TASK} batch 1 review 1 out, event ${b.id}: refused batch-not-open, from /sample/worktrees/koine/0.4-a02-t01 (the task's)`, `${TASK} batch 1 implementing, event ${a.id}: stored 7`,
      `${TASK} batch 1 fixing, event ${c.id}: failed no-worktree`, `${TASK} batch 1 ready, event ${d.id}: stored 8`, expect.stringMatching(/ batch 2 opened, event .*: failed criterion, by the plan at c{40}$/),
    ]);
  });

  it('T02, design row 71: events of others that the ledger agent refused are there too, by type, task and code', async () => {
    const r = new Rig(), claude = await r.opened(), other = { at: new Date(r.world.now).toISOString(), id: 'another-1', type: 'batch.phase', subject: 'koine/0.4/A02/T02', code: 'phase-order', reason: '次序不对' };
    claude.reported(report('fixing'), { is: 'stored', seq: 7 }, { rejected: [other, { ...other, id: 'another-2', type: 'decision.open', subject: '一句话' }] });
    r.wait(1);
    expect((await r.session()).refused).toEqual([{ type: 'batch.phase', code: 'phase-order', task: 'koine/0.4/A02/T02' }, { type: 'decision.open', code: 'phase-order' }]);
    expect(JSON.stringify(await r.session())).not.toContain('次序');
    r.world.now += 8 * 24 * 3_600_000;
    expect((await r.session()).refused).toBeUndefined();
  });

  it('T02, case 51: stays when the session is started again or the launcher is; its new channel server is told to ask after what waits, or may, once, and after nothing else', async () => {
    const r = new Rig(), claude = await r.opened(), waits = report('fixing'), lost = report('ready'), unwritten = [{ batch: 1, phase: 'fixing', is: 'queued' }, { batch: 1, phase: 'ready', is: 'unknown' }];
    claude.reported(waits, { is: 'queued' });
    r.world.now += 500;
    claude.reported(lost, { is: 'unknown' });
    r.wait(1);
    r.start();
    r.wait(1);
    expect([await of(r), claude.drafts]).toEqual([unwritten, []]);
    await r.restart();
    r.wait(5);
    const next = r.world.last;
    expect(next).not.toBe(claude);
    expect([await of(r), next.drafts]).toEqual([unwritten, [{ ...waits, waits: true }, { ...lost, waits: true }]]);
    // The launcher is stopped while it is stored, and while the next is reported.
    next.reported(waits, { is: 'stored', seq: 9 }, { at: r.world.now + 60_000 });
    next.reported(report('recording'), { is: 'refused', code: 'batch-not-open', reason: 'x' }, { at: r.world.now + 90_000 });
    r.start();
    r.wait(1);
    // When the one that waited was reported is known here, and not to the server that asked after it.
    expect(await of(r)).toEqual([{ batch: 1, phase: 'ready', is: 'unknown' }, { batch: 1, phase: 'recording', is: 'refused', code: 'batch-not-open' }]);
    // A launcher that is new asks once more after the one of which nobody knows, and of the same id, which changes nothing.
    expect(next.drafts.slice(2)).toEqual([{ ...lost, waits: true }]);
  });

  it('T02: has an end, however many there are, and what the owner sends gets there; no report does anything to a command', async () => {
    const r = new Rig(), claude = await r.opened(), journal = () => readFileSync(path.join(r.config.state, 'journal.jsonl'), 'utf8'), roster = path.join(r.config.state, 'roster.json'), before = journal(), got = claude.got.length;
    for (let i = 0; i < 300; i++) {
      // Of its `wrote` the server keeps the last (writer.test.ts).
      claude.state = { ...claude.state!, wrote: Object.fromEntries(Object.entries(claude.state!.wrote ?? {}).slice(-4)) };
      for (let k = 0; k < 5; k++) claude.reported(report('review', { batch: 99, round: 99, edge: 'back' }), { is: 'refused', code: 'x'.repeat(32), reason: 'x'.repeat(200) }, { rejected: [{ at: new Date(r.world.now + i).toISOString(), id: `another-${i}-${k}`, type: 'batch.phase', subject: TASK, code: 'x', reason: 'x' }] });
      r.launcher.tick();
      r.world.now += 1;
    }
    const s = await r.session();
    expect([s.unwritten!.length, s.refused!.length, JSON.stringify(s).length < 2_000, statSync(roster).size < 10_000]).toEqual([SHOWN, SHOWN, true, true]);
    expect([journal(), claude.got.length, claude.drafts]).toEqual([before, got, []]);
    const m = await r.message('样例');
    r.wait(1);
    expect([claude.got.length, await r.of(m)]).toMatchObject([got + 1, { state: 'delivered' }]);
    const stop = await r.stop();
    r.wait(2);
    expect([await r.of(stop), (await r.session()).unwritten!.length]).toMatchObject([{ state: 'done' }, SHOWN]);
  });

  it('T02, case 57: of a channel server from before there is nothing, and what the owner sends gets there', async () => {
    const r = new Rig(), claude = await r.opened(), { version, listed, results } = claude.state!;
    claude.state = { version, listed, results };
    r.wait(1);
    expect(await of(r)).toBeUndefined();
    const stop = await r.stop();
    r.wait(2);
    expect(await r.of(stop)).toMatchObject({ state: 'done' });
  });
});

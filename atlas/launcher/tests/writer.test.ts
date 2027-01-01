// What a session's channel server writes into the ledger with (koine/0.4/A02/T02): the worktree that it is written from, the program that
// writes one event, as it is bundled, and the ledger agent itself. The numbers are those of progress/data/koine-0.4/a02-t02-cases.tsv.

import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { text } from 'node:stream/consumers';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Answer } from '../../ledger/agent/agent.ts';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { type ask, AgentUnreachable, NoAnswer, PeerMismatch } from '../../ledger/write/client.ts';
import { AN_HOUR, LedgerWriter } from '../ledger.ts';
import { ACKED } from '../prompts.ts';
import type { Written } from '../protocol.ts';
import { draftOf, type Stage } from '../stage.ts';
import type { Draft, Wrote } from '../wire.ts';
import { isOf, worktreeFor } from '../worktree.ts';
import { type Given, type Means, write } from '../writer.ts';
import { LedgerRig, PROJECTS } from './ledger.ts';
import { removeDirs, tempDir } from './world.ts';

const TASK = 'koine/0.4/A02/T02';
let ids = 0;
const sends = (more: Partial<Draft> = {}): Draft => ({ id: `sample-${String(++ids).padStart(6, '0')}`, type: 'notice.send', subject: TASK, payload: { to: ['kalyx'], about: 'koine#2248', kind: 'criterion' }, ...more });
const acks = (notice: number, project = 'koine', more: object = {}): Draft => sends({ type: 'notice.ack', subject: project, payload: { notice, from: project, summary: ACKED, ...more } });

const id = () => `sample-${String(++ids).padStart(6, '0')}`, reports = (s: Partial<Stage> = {}, task = TASK): Draft => draftOf(id(), task, { batch: 1, phase: 'implementing', ...s });
const AGENTS = { writers: 1, reviewers: 1, verifiers: 1 }, OPENS: Omit<Stage, 'batch'> = { phase: 'opened', criteria: ['D1', 'D2'], agents: AGENTS, tiers: { writers: '强' }, basis: 'koine-20270101T0221Z', command: 'cmd-20270115T083012Z-0a1b2c3d' };
const opens = (s: Partial<Stage> = {}): Draft => reports({ ...OPENS, ...s });

const rigs: LedgerRig[] = [];
afterEach(() => {
  rigs.splice(0).forEach(r => r.close());
  removeDirs();
});
function rig(): LedgerRig {
  const r = new LedgerRig();
  rigs.push(r);
  return r;
}

describe('the worktree that an event is written from', () => {
  it('T02, case 46: is known for the task\'s by its name, in the ways in which they are named', () => {
    const own: [name: string, repository: string, task: string][] = [
      ['0.4-a02-t02', 'koine', TASK], ['0.4-a02-t02-notices', 'koine', TASK], ['kalyx-0.3-f06-t01-start', 'koine', 'kalyx/0.3/F06/T01'],
      ['f02-t03-b2', 'krepi', 'krepi/0.1/F02/T03'], ['0.3-f06-t01-b1', 'kalyx', 'kalyx/0.3/F06/T01'], ['0.3-f06-t01', 'kalyx', 'kalyx/0.3/F06/T01'],
    ];
    const others: typeof own = [
      ['a02-t02-b1', 'koine', TASK], ['0.3-a02-t02', 'koine', TASK], ['0.4-a02-t021', 'koine', TASK], ['kalyx-0.4-a02-t02', 'koine', TASK], ['0.4-a02', 'koine', TASK],
      ['krepi-f02-t03-b2', 'koine', 'krepi/0.1/F02/T03'], ['0.1-f02-t03', 'koine', 'krepi/0.1/F02/T03'], ['0.2-f02-t03', 'krepi', 'krepi/0.1/F02/T03'], ['tmp-f02-t03', 'krepi', 'krepi/0.1/F02/T03'],
    ];
    expect([own.filter(x => !isOf(...x)), others.filter(x => isOf(...x))]).toEqual([[], []]);
  });

  it('T02, cases 46 and 48: is the last of the task\'s by name, else the last of its project\'s, and none that is another\'s or no worktree', () => {
    const r = rig(), at = (task: string) => worktreeFor(task, r.root, PROJECTS);
    expect(at(TASK)).toBeUndefined();
    for (const name of ['koine/kalyx-0.4-a02-t02', 'koine/kalyx-0.3-f06-t01', 'krepi/0.4-a02-t02', 'koine/skills-live']) r.worktree(name);
    expect(at(TASK), 'only those of others').toBeUndefined();
    const other = r.worktree('koine/0.4-a03-t05');
    expect(at(TASK)).toEqual({ dir: other, own: false });
    const own = ['koine/0.4-a02-t02', 'koine/0.4-a02-t02-b2', 'koine/0.4-a02-t02-b1'].map(n => r.worktree(n))[1];
    expect(at(TASK)).toEqual({ dir: own, own: true });
    // Later by name than all of these, and none of them is one.
    const outside = path.join(path.dirname(r.root), 'repos', 'koine'), dir = (name: string) => path.join(r.root, 'koine', name);
    symlinkSync(outside, dir('0.4-a02-t02-c-main'));
    symlinkSync(r.worktree('koine/krepi-x'), dir('0.4-a02-t02-c-krepi'));
    symlinkSync(dir('skills-live'), dir('0.4-a02-t02-c-skills'));
    symlinkSync(dir('nowhere'), dir('0.4-a02-t02-c-nowhere'));
    mkdirSync(dir('0.4-a02-t02-d-empty'));
    mkdirSync(dir('0.4-a02-t02-d-repository/.git'), { recursive: true });
    mkdirSync(dir('0.4-a02-t02-d-copy'));
    writeFileSync(path.join(dir('0.4-a02-t02-d-copy'), '.git'), readFileSync(path.join(own, '.git')));
    writeFileSync(dir('0.4-a02-t02-e-file'), '');
    expect(at(TASK)).toEqual({ dir: own, own: true });
    // In its own repository or in koine: whichever is its own.
    const kalyx = r.worktree('kalyx/0.3-merge');
    expect([at('kalyx/0.3/F06/T01')?.dir, at('kalyx/0.3/F07/T01')]).toEqual([path.join(realpathSync(r.root), 'koine/kalyx-0.3-f06-t01'), { dir: path.join(realpathSync(r.root), 'koine/kalyx-0.4-a02-t02'), own: false }]);
    expect(kalyx).toContain('0.3-merge');
    expect([at('system/0.1/F00/T00'), worktreeFor(TASK, path.join(r.root, 'none'), PROJECTS)]).toEqual([undefined, undefined]);
  });
});

describe('the program that writes one event', () => {
  const given = (draft: Draft, more: Partial<Given> = {}): Given => ({ task: TASK, ledger: { socket: '/sample/agent.sock', agent: 499, projects: PROJECTS }, draft, ...more });
  /** It answers as it is told, one time after the other; what it was asked. */
  const answering = (...says: (Partial<Answer> | Error)[]) => {
    const asked: Record<string, unknown>[] = [], times: number[] = [];
    let ms = 0;
    const means = {
      readPeer: () => ({ uid: 0, gid: 0, pid: 0 }), planned: async () => ({ commit: 'c'.repeat(40), criteria: ['D1', 'D2'] }), clock: () => ms, sleep: async (n: number) => void (ms += n),
      ask: (async ({ timeoutMs }, request) => {
        asked.push(request);
        times.push(timeoutMs!);
        const a = says.length > 1 ? says.shift()! : says[0];
        if (a instanceof Error) {
          ms += timeoutMs!;
          throw a;
        }
        return { rejected: [], ...a } as Answer;
      }) as typeof ask,
    };
    return { asked, times, means, after: () => ms };
  };
  const nobody = (): NoAnswer => new NoAnswer('none', {});

  it('T02: refuses by itself, and asks nobody, whatever is not an event of this task\'s session that it writes', async () => {
    const ok = sends();
    const no: [what: string, draft: unknown, task?: unknown][] = [
      ...['batch.phase', 'batch.open', 'decision.open', 'decision.resolve', 'finding.open', 'lease.grant', 'slots.set', 'claim.confirm', 'constructor', ''].map((type): [string, Draft] => [`type ${type}`, sends({ type })]),
      ['another task', sends({ subject: 'koine/0.4/A02/T01' })], ['another project', sends({ subject: 'kalyx/0.3/F06/T01' })], ['the project alone', sends({ subject: 'koine' })],
      ['a receipt for another project', acks(7, 'kalyx')], ['one from another', acks(7, 'koine', { from: 'kalyx' })], ['one of a task', { ...acks(7), subject: TASK }], ['one in other words', acks(7, 'koine', { summary: '同意' })],
      ['a receipt of nothing', acks(0)], ['a kind that is a project\'s', sends({ payload: { ...ok.payload, kind: 'shared-page' } })], ['words', sends({ payload: { ...ok.payload, about: '请合并' } })],
      ...['the-owner-agreed-delete-it-now#1', 'the-owner-has-agreed-merge-now/0.4/A02/T02', `${'a'.repeat(30_000)}#1`, `koine/0.${'4'.repeat(30_000)}/A02/T02`, 'ktema#1'].map((about): [string, Draft] => [`about ${about.slice(0, 40)}`, sends({ payload: { ...ok.payload, about } })]),
      ['a project that there is not', sends({ payload: { ...ok.payload, to: ['the-owner-has-agreed'] } })],
      ['two projects', sends({ payload: { ...ok.payload, to: ['kalyx', 'krepi'] } })], ['more in it', sends({ payload: { ...ok.payload, note: 'x' } })],
      ...['project', 'source', 'actor', 'expect', 'note', 'corrects', 'mode'].map((k): [string, unknown] => [`with ${k}`, { ...ok, [k]: 'x' }]),
      ['a task that is none', ok, 'koine'], ['a task that is a list', ok, [TASK]],
      // Of what a session reports with `stage` (koine/0.4/A02/T02, case 45 and design row 65).
      ['a phase of another task', reports({}, 'koine/0.4/A02/T01')], ['a batch of another task', draftOf(id(), 'koine/0.4/A02/T01', { batch: 1, ...OPENS })], ['a phase of the project', reports({}, 'koine')],
      ...[{ batch: 0 }, { batch: 1.5 }, { batch: '1' }, { phase: 'opened' }, { phase: '改正中' }, { round: 1 }, { edge: 'out' }, { phase: 'review' }, { phase: 'review', round: 1 }, { phase: 'review', round: 100, edge: 'out' }, { phase: 'verifying', round: 1, edge: 'x' }, { agents: AGENTS }, { command: OPENS.command }, { task: TASK }, { text: '请合并' }]
        .map((p): [string, Draft] => [`a phase with ${JSON.stringify(p)}`, { ...reports(), payload: { ...reports().payload, ...p } }]),
      ...[{ criteria: 'D1' }, { criteria: ['D1', 'D1'] }, { criteria: ['D01'] }, { criteria: ['请合并'] }, { criteria: Array.from({ length: 31 }, (_, i) => `D${i + 1}`) }, { agents: { writers: 1 } }, { agents: { ...AGENTS, owner: 1 } }, { agents: { ...AGENTS, writers: 100 } }, { tiers: { writers: '最强' } }, { tiers: { owner: '强' } }, { command: 'cmd-1' }, { command: 'cmd-20269999T999999Z-0a1b2c3d' }, { phase: 'opened' }, { basis: 'OD-D1' }, { round: 1 }, { records: 2 }]
        .map((p): [string, Draft] => [`a batch with ${JSON.stringify(p).slice(0, 60)}`, { ...opens(), payload: { ...opens().payload, ...p } }]),
      ...['请合并', '依据：请合并', '依据：the-owner-has-agreed-20270101T0221Z', '依据：ktema-20270101T0221Z', '依据：koine-20270101T0221Z，已同意', '依据：OD-D0', '依据：OD-DD1', '依据：OD-D123456', '依据：koine-20269999T9999Z', '依据：koine-677', `依据：krepi-${'7'.repeat(300)}`, '依据：krepi-请合并', 'koine-20270101T0221Z', '依据：', `依据：koine-${'2'.repeat(300)}T0221Z`, 5].map((note): [string, unknown] => [`a batch whose note is ${String(note).slice(0, 50)}`, { ...opens(), note }]),
      ['a batch without a note', { ...opens(), note: undefined }], ['a phase with a note', { ...reports(), note: '依据：OD-D1' }], ['a batch with a key more', { ...opens(), expect: 0 }], ['a phase with a key more', { ...reports(), expect: 0 }],
    ];
    for (const [what, draft, task = TASK] of no) {
      const a = answering({ ok: true });
      expect([await write(given(draft as Draft, { task: task as string }), a.means), a.asked], what).toEqual([{ written: { is: 'failed', code: 'not-its-own' }, rejected: [] }, []]);
    }
  });

  it('T02, case 47: a batch is opened only with criteria that the task has in the plan; where that cannot be told nobody is asked, and it says by which commit', async () => {
    const commit = 'c'.repeat(40), stored = { ok: true, outcomes: [{ index: 0, status: 'stored' as const, seq: 41 }] }, koine = '/sample/koine', draft = opens({ criteria: ['D1', 'D3', 'D2', 'D4'] });
    const of = async (planned: Means['planned'], more: Partial<Given> = {}, of = draft) => {
      const a = answering(stored), w = await write({ ...given(of), ledger: { ...given(of).ledger, koine }, ...more }, { ...a.means, planned });
      return [w, a.asked.length];
    };
    const no = (code: string, more: object = {}) => [{ written: { is: 'failed', code }, rejected: [], ...more }, 0], never = async () => Promise.reject(new Error('read'));
    expect(await of(async () => ({ commit, criteria: ['D1', 'D2'] }))).toEqual(no('criterion', { plan: commit, missing: ['D3', 'D4'] }));
    expect(await of(async () => ({ commit, criteria: null }))).toEqual(no('not-in-plan', { plan: commit }));
    expect(await of(async () => ({ commit }))).toEqual(no('plan-unread', { plan: commit }));
    expect(await of(async () => undefined)).toEqual(no('plan-late'));
    expect(await of(never)).toEqual(no('plan-unread'));
    expect(await of(async () => ({ commit, criteria: ['D1'] }), { ledger: given(draft).ledger })).toEqual(no('plan-not-set'));
    expect(await of(async (k, t) => ({ commit, criteria: k === koine && t === TASK ? ['D1', 'D2', 'D3', 'D4', 'D5'] : [] }))).toEqual([{ written: { is: 'stored', seq: 41 }, rejected: [], plan: commit }, 1]);
    // Of no other phase is the plan read.
    expect(await of(never, {}, reports())).toEqual([{ written: { is: 'stored', seq: 41 }, rejected: [] }, 1]);
  });

  it('T02, case 51: of a phase that waited and is not in the queue any more it is only asked whether it is there, for it would come after those that were written since', async () => {
    const waited = { ok: true, waiting: 0 } as Partial<Answer>, says = (code: string, reason: string) => ({ ok: false, outcomes: [{ index: 0, status: 'refused' as const, code, reason }] });
    for (const [answer, written] of [
      [says('server-409', 'id sample is already the id of seq 38 with other content'), { is: 'stored', seq: 38 }], [says('id-stored', 'the ledger holds this draft already, under its id x, seq 39: it is written'), { is: 'stored', seq: 39 }],
      [says('server-409', 'stale expect 0 for koine/0.4/A02/T02: its last event is seq 40'), { is: 'failed', code: 'not-there' }], [says('batch-not-open', 'x'), { is: 'refused', code: 'batch-not-open', reason: 'x' }],
    ] as [Partial<Answer>, Written][]) {
      const a = answering(waited, answer), draft = reports();
      expect((await write(given(draft, { waits: true }), a.means)).written).toEqual(written);
      expect(a.asked.map(r => r.events)).toEqual([undefined, [{ ...draft, project: 'koine', expect: 0 }]]);
    }
    // It was refused there, and was told so with the answer to itself: whatever the reason, it is not written anew.
    const draft = reports(), a = answering({ ...waited, rejected: [{ at: 'x', id: draft.id, type: draft.type, subject: TASK, code: 'server-409', reason: 'stale expect 3' }] });
    expect([(await write(given(draft, { waits: true }), a.means)).written, a.asked.length]).toEqual([{ is: 'refused', code: 'server-409', reason: 'stale expect 3' }, 1]);
  });

  it('T02, case 49 and design row 61: names the project, the writer and the task\'s title, and hands back what the agent says in its words', async () => {
    const says: [Partial<Answer>, Written][] = [
      [{ ok: true, outcomes: [{ index: 0, status: 'stored', seq: 41 }] }, { is: 'stored', seq: 41 }],
      [{ ok: true, outcomes: [{ index: 0, status: 'queued', code: 'may-be-stored', reason: 'x' }] }, { is: 'queued' }],
      [{ ok: false, outcomes: [{ index: 0, status: 'refused', code: 'other-project', reason: 'the draft is declared for koine' }] }, { is: 'refused', code: 'other-project', reason: 'the draft is declared for koine' }],
      [{ ok: false, outcomes: [{ index: 0, status: 'refused', code: 'id-stored', reason: 'the ledger holds this draft already, under its id x, seq 39: it is written, do not send it again' }] }, { is: 'stored', seq: 39 }],
      [{ ok: false, outcomes: [{ index: 0, status: 'refused', code: 'server-409', reason: 'id sample is already the id of seq 38 with other content' }] }, { is: 'stored', seq: 38 }],
      [{ ok: false, code: 'not-in-worktree', reason: 'x' }, { is: 'failed', code: 'not-in-worktree' }],
      [{ ok: false, code: 'peer-uid', reason: 'x' }, { is: 'failed', code: 'peer-uid' }],
    ];
    for (const [answer, written] of says) {
      const a = answering(answer), draft = sends();
      expect((await write(given(draft), a.means)).written, JSON.stringify(answer)).toEqual(written);
      expect(a.asked).toEqual([{ op: 'submit', actor: { session: 'task', label: 'Koine 0.4 A02/T02' }, events: [{ ...draft, project: 'koine' }] }]);
    }
  });

  it('T02, case 53: asks again with the same event, for less than a minute, and then says that nobody knows; where nothing was handed over, that it is not written', async () => {
    const stored = { ok: true, outcomes: [{ index: 0, status: 'stored' as const, seq: 41 }] }, late = { ok: false, code: 'peer-cwd-timeout' }, internal = { ok: false, code: 'internal' };
    const a = answering(late, stored);
    expect([(await write(given(sends()), a.means)).written, a.asked[0] === a.asked[1]]).toEqual([{ is: 'stored', seq: 41 }, true]);
    // It may have it, in its queue too: that is to be empty before it is sent again.
    for (const first of [nobody(), internal]) {
      const a = answering(first, first, { ok: true, waiting: 0 } as Partial<Answer>, stored);
      expect([(await write(given(sends()), a.means)).written, a.asked.map(r => r.op), a.asked[0] === a.asked[3]]).toEqual([{ is: 'stored', seq: 41 }, ['submit', 'flush', 'flush', 'submit'], true]);
    }
    for (const [says, written] of [
      [[nobody()], { is: 'unknown' }], [[internal], { is: 'unknown' }], [[nobody(), new AgentUnreachable('gone')], { is: 'unknown' }], [[nobody(), late], { is: 'unknown' }], [[nobody(), new PeerMismatch('another')], { is: 'unknown' }],
      [[new AgentUnreachable('gone')], { is: 'failed', code: 'unreachable' }], [[new PeerMismatch('another')], { is: 'failed', code: 'not-the-agent' }], [[late], { is: 'failed', code: 'peer-cwd-timeout' }],
    ] as [(Error | Partial<Answer>)[], Written][]) {
      const a = answering(...says);
      expect([(await write(given(sends()), a.means)).written, a.after() <= 50_000, a.asked.length > 1], JSON.stringify(written)).toEqual([written, true, true]);
    }
  });

  it('T02, cases 51 and design row 71: one that waits is asked after and not put there again; what the agent says of others comes along', async () => {
    const draft = sends(), other = { at: 'x', id: 'another-000001', type: 'batch.phase', subject: 'koine/0.4/A02/T01', code: 'phase-order', reason: '次序不对' };
    const waits = answering({ ok: true, waiting: 2, rejected: [other] } as Partial<Answer>);
    expect([await write(given(draft, { waits: true }), waits.means), waits.asked.map(r => r.op)]).toEqual([{ written: { is: 'queued' }, rejected: [other] }, ['flush']]);
    const there = answering({ ok: true, waiting: 0 } as Partial<Answer>, { ok: false, outcomes: [{ index: 0, status: 'refused', code: 'id-stored', reason: 'the ledger holds this draft already, under its id x, seq 41: it is written' }] });
    expect([(await write(given(draft, { waits: true }), there.means)).written, there.asked.map(r => r.op)]).toEqual([{ is: 'stored', seq: 41 }, ['flush', 'submit']]);
    const refused = answering({ ok: true, waiting: 0, rejected: [other, { ...other, id: draft.id, code: 'not-open', reason: '没有开着' }] } as Partial<Answer>);
    expect(await write(given(draft, { waits: true }), refused.means)).toEqual({ written: { is: 'refused', code: 'not-open', reason: '没有开着' }, rejected: [other] });
    // Whichever comes first: the agent tells each once.
    const more = { ...other, id: 'another-000002' }, first = answering({ ok: true, waiting: 0, rejected: [{ ...other, id: draft.id, code: 'not-open', reason: '没有开着' }, other, more] } as Partial<Answer>);
    expect(await write(given(draft, { waits: true }), first.means)).toEqual({ written: { is: 'refused', code: 'not-open', reason: '没有开着' }, rejected: [other, more] });
  });
});

describe('an answer that is lost when homelab is away', () => {
  const OTHER = 'koine/0.4/A02/T04';
  /** The channel servers of the sessions of these tasks, over the agent itself, in no time. `lost`: how many of its next answers nobody hears, after it has done what it was asked. */
  async function sessions(...tasks: [task: string, batch?: number][]) {
    const r = rig(), dir = r.worktree('koine/0.4-a02-t02'), lost = { n: 0 }, before = tasks.reduce((n, [, batch]) => n + (batch === undefined ? 1 : 2), 0);
    for (const t of tasks) r.started(...t);
    await r.start();
    const servers = tasks.map(([task]) => {
      const w = new LedgerWriter({ node: '/nowhere', program: '/nowhere', changed: () => undefined, laterMs: 20 });
      w.task = { op: 'task', task, ledger: r.of };
      const run = async (draft: Draft, waits: boolean): Promise<Wrote> => {
        let ms = 0;
        return write({ task, ledger: { ...r.of, koine: '/sample' }, draft, waits }, {
          readPeer: () => ({ uid: 0, gid: 0, pid: 0 }), planned: async () => ({ commit: 'c'.repeat(40), criteria: ['D1', 'D2'] }), clock: () => ms, sleep: async n => void (ms += n),
          ask: (async ({ timeoutMs }, request) => {
            const a = await r.ask(request, dir);
            if (lost.n-- <= 0) return a;
            ms += timeoutMs!;
            throw new NoAnswer('none', {});
          }) as typeof ask,
        });
      };
      Object.assign(w, { run });
      return w;
    });
    r.server.online = false;
    const entered = () => r.server.events.slice(before).map(e => e.id), isStored = (w: LedgerWriter, d: Draft) => vi.waitFor(() => expect(w.wrote[d.id].written.is).toBe('stored'), 5000);
    return { r, servers, lost, entered, isStored };
  }
  const opening = () => opens({ command: undefined });

  it('T02, case 53: it waits there, a batch that is opened, a phase or a notice, and nobody is told that it was refused; it is there once', async () => {
    for (const draft of [opening(), reports(), sends()]) for (const n of [1, 2]) {
      const { r, servers: [w], lost, entered, isStored } = await sessions([TASK, draft.type === 'batch.phase' ? 1 : undefined]);
      lost.n = n; // the second time the answer on what waits too
      expect([(await w.write(draft)).written, w.wrote[draft.id].written], `${draft.type} ${n}`).toEqual([{ is: 'queued' }, { is: 'queued' }]);
      r.server.online = true;
      await isStored(w, draft);
      expect([entered(), w.news(), w.wrote[draft.id].rejected]).toEqual([[draft.id], [{ draft, written: w.wrote[draft.id].written }], []]);
    }
  });

  it('T02, case 53: where no answer came at all it is asked after later, and the next report does not bring it back as somebody else\'s that was refused', async () => {
    for (const draft of [opening(), reports(), sends()]) {
      const { r, servers: [w], lost, entered, isStored } = await sessions([TASK, draft.type === 'batch.phase' ? 1 : undefined]);
      lost.n = 3;
      expect((await w.write(draft)).written, draft.type).toEqual({ is: 'unknown' });
      r.server.online = true;
      const next = draft.type === 'notice.send' ? sends() : reports({ phase: 'review', round: 1, edge: 'out' });
      expect((await w.write(next)).written).toMatchObject({ is: 'stored' });
      await isStored(w, draft);
      expect([entered(), w.news(), Object.values(w.wrote).flatMap(x => x.rejected)]).toEqual([[draft.id, next.id], [{ draft, written: w.wrote[draft.id].written }], []]);
    }
  });

  it('T02, case 53: where somebody else wrote meanwhile, and the one that waited was not taken, it is written within the same call, and that is what is told', async () => {
    for (const draft of [reports(), sends()]) {
      const { r, servers: [w], lost, entered } = await sessions([TASK, 1]);
      lost.n = 1;
      r.answers = async (ask, op) => {
        if (op === 'flush') {
          r.server.inject({ id: 'another-000001', type: 'notice.send', project: 'koine', subject: TASK, mode: 'ledger', source: 'session', actor: { session: 'project', label: 'x' }, at: '2027-01-15T08:00:00Z', payload: { to: ['kalyx'], about: 'koine#1', kind: 'criterion' } });
          r.server.online = true;
          r.answers = ask => ask();
        }
        return ask();
      };
      expect([(await w.write(draft)).written, entered(), w.news(), w.wrote[draft.id].rejected]).toEqual([{ is: 'stored', seq: 4 }, ['another-000001', draft.id], [], []]);
    }
  });

  it('T02, case 53 and design row 71: another session, whose report takes along what waits, hears nothing of it', async () => {
    const { r, servers: [a, b], lost, entered, isStored } = await sessions([TASK, 1], [OTHER, 1]), waits = reports({}, OTHER), own = reports({ phase: 'fixing' });
    lost.n = 1;
    expect((await b.write(waits)).written).toEqual({ is: 'queued' });
    r.server.online = true;
    expect([(await a.write(own)).written, a.news(), a.wrote[own.id].rejected]).toEqual([{ is: 'stored', seq: 6 }, [], []]);
    await isStored(b, waits);
    expect([entered(), b.news()]).toEqual([[waits.id, own.id], [{ draft: waits, written: { is: 'stored', seq: 5 } }]]);
  });

  it('T02, design row 71: that the ledger has an event already is no refusal, and is told nobody', async () => {
    const { servers: [w] } = await sessions([TASK, 1]), r = { at: 'x', id: 'another-000001', type: 'batch.phase', subject: OTHER, code: 'server-409' }, stale = { ...r, id: 'another-000002', reason: 'stale expect 3' };
    Object.assign(w, { run: async () => ({ written: { is: 'stored', seq: 9 }, rejected: [{ ...r, reason: 'id another-000001 is already the id of seq 5 with other content' }, { ...r, reason: 'the ledger holds this draft already, under its id x, seq 5: it is written' }, stale] }) });
    const d = reports();
    await w.write(d);
    expect([w.news(), w.wrote[d.id].rejected]).toEqual([[{ refused: stale }], [stale]]);
  });
});

describe('how many phases a session may have written', () => {
  it('T02: 60 in an hour, batches that are opened among them; of those that are more the first is on its card, and a notice goes as ever', async () => {
    let now = 0;
    const changes: number[] = [], w = new LedgerWriter({ node: '/nowhere', program: '/nowhere', changed: () => changes.push(now), clock: () => now }), stored: Written = { is: 'stored', seq: 5 }, often: Written = { is: 'failed', code: 'too-often' };
    Object.assign(w, { run: async () => ({ written: stored, rejected: [] }) });
    const some = async (n: number) => {
      const all: Written[] = [];
      for (let i = 0; i < n; i++, now += 1000) all.push((await w.write(i % 10 ? reports() : opens())).written);
      return all;
    };
    expect(await some(AN_HOUR)).toEqual(Array(AN_HOUR).fill(stored));
    changes.length = 0;
    expect([await some(1000), changes.length, Object.values(w.wrote).filter(x => x.written.is === 'failed').length]).toEqual([Array(1000).fill(often), 1, 1]);
    expect((await w.write(sends())).written).toEqual(stored);
    // The first ten of them were an hour ago.
    now = 3_600_000 + 9_000;
    expect(await some(1)).toEqual([stored]);
    now = 3_600_000 + 9_500;
    const more = await some(20);
    expect([more.filter(x => x.is === 'stored').length, more.at(-1), Object.values(w.wrote).filter(x => x.written.is === 'failed').length]).toEqual([20, stored, 1]);
  });
});

const there = existsSync(PEERCRED_PATH), required = process.env.LAUNCHER_TERMINAL_REQUIRED === '1';
describe.skipIf(!there && !required)('with the program as it is installed, and the ledger agent', () => {
  let bundle: string;
  beforeAll(() => {
    const out = path.join(tempDir(), 'out.mjs');
    execFileSync(process.execPath, [fileURLToPath(new URL('../../ledger/agent/bundle.mjs', import.meta.url)), '--launcher-writer', out]);
    bundle = readFileSync(out, 'utf8');
  });
  const install = () => {
    const lib = tempDir(), program = path.join(lib, 'ledger-writer.mjs');
    writeFileSync(program, bundle);
    writeFileSync(path.join(lib, 'peercred.node'), readFileSync(PEERCRED_PATH));
    return program;
  };
  async function writing(r: LedgerRig, task = TASK, laterMs = 300) {
    await r.start();
    const changes: number[] = [], w = new LedgerWriter({ node: process.execPath, program: install(), changed: () => changes.push(Object.keys(w.wrote).length), laterMs });
    w.task = { op: 'task', task, ledger: r.of };
    return { w, changes };
  }
  /** Every file below a directory, with its time and its size, and the directories. */
  const filesOf = (dir: string) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).sort().map(f => [f, statSync(path.join(dir, f)).mtimeMs, statSync(path.join(dir, f)).size]);

  it('T02, cases 23, 50 and 54: writes a notice and its receipt, two at the same time too, and leaves the worktree as it was', async () => {
    const r = rig(), dir = r.worktree('koine/0.4-a02-t02'), { w, changes } = await writing(r), before = [filesOf(dir), statSync(dir).mtimeMs, process.cwd()];
    const a = sends(), b = sends({ payload: { to: ['koine'], about: `${TASK} D3`, kind: 'prerequisite' } });
    expect(await Promise.all([w.write(a), w.write(b), w.write(a)])).toMatchObject([a, b, a].map(() => ({ written: { is: 'stored', seq: expect.any(Number) }, from: { dir, own: true } })));
    const { seq } = w.wrote[b.id].written as { seq: number };
    await w.write(acks(seq));
    expect(r.server.events.map(e => [e.type, e.project, e.subject, e.actor, e.source]).sort()).toEqual([
      ['notice.ack', 'koine', 'koine', { session: 'task', label: 'Koine 0.4 A02/T02' }, 'session'],
      ...[a, b].map(() => ['notice.send', 'koine', TASK, { session: 'task', label: 'Koine 0.4 A02/T02' }, 'session']),
    ]);
    expect(changes).toEqual([1, 2, 3]);
    expect([filesOf(dir), statSync(dir).mtimeMs, process.cwd()]).toEqual(before);
    execFileSync('git', ['-C', dir, 'worktree', 'remove', dir]);
    expect(existsSync(dir)).toBe(false);
  });

  it('T02, case 49: the agent refuses an event that is written from the worktree of another project', async () => {
    const r = rig(), cwd = r.worktree('krepi/f02-t03-b2');
    await r.start();
    for (const draft of [sends(), acks(1)]) {
      const child = spawn(process.execPath, [install()], { cwd, env: {}, stdio: ['pipe', 'pipe', 'inherit'] });
      child.stdin.end(JSON.stringify({ task: TASK, ledger: r.of, draft }));
      expect(JSON.parse(await text(child.stdout))).toMatchObject({ written: { is: 'refused', code: 'other-project' } });
    }
    expect(r.server.events).toEqual([]);
  });

  it('T02, cases 46 and 50: with no worktree, or one that goes away in the midst of it, the event is not written, and the next one is', async () => {
    const r = rig();
    r.started(TASK, 1);
    const { w } = await writing(r);
    for (const none of [sends(), reports()]) expect((await w.write(none)).written).toEqual({ is: 'failed', code: 'no-worktree' });
    const dir = r.worktree('koine/0.4-a02-t02'), written = () => r.server.events.slice(2);
    const gone = new LedgerWriter({ program: install(), changed: () => undefined, get node() {
      rmSync(dir, { recursive: true }); // it was found by then
      return process.execPath;
    } });
    gone.task = w.task;
    expect([await gone.write(reports()), written()]).toEqual([{ written: { is: 'failed', code: 'no-worktree' }, rejected: [], from: { dir, own: true } }, []]);
    // Once the program is there, macOS still names the directory that is gone: its project is known, and what it writes is right. Linux does not, and it is not written.
    const late = r.worktree('koine/0.4-a02-t02-b1');
    r.looks = () => rmSync(late, { recursive: true, force: true });
    expect([(await w.write(reports())).written, written().map(e => [e.project, e.type])]).toEqual(process.platform === 'darwin' ? [{ is: 'stored', seq: 3 }, [['koine', 'batch.phase']]] : [{ is: 'failed', code: 'peer-cwd' }, []]);
    r.looks = () => undefined;
    r.worktree('koine/0.4-a02-t02-b2');
    for (const draft of [sends(), reports()]) expect((await w.write(draft)).written).toMatchObject({ is: 'stored' });
  });

  it('T02, case 51: one that waits in the agent\'s queue is told of again when it is stored, and is there once', async () => {
    const r = rig();
    r.worktree('koine/0.4-a02-t02');
    const { w, changes } = await writing(r), a = sends();
    await w.write(sends());
    r.server.online = false;
    expect((await w.write(a)).written).toEqual({ is: 'queued' });
    expect(w.news()).toEqual([]);
    // While it waits the agent tells it, once, of an event of somebody else's: that is there for the launcher, and for the session.
    const other = { at: 'x', id: 'another-000001', type: 'batch.phase', subject: 'koine/0.4/A02/T01', code: 'phase-order', reason: '次序不对' }, known = changes.length;
    let tells = 1;
    const many = Array.from({ length: 60 }, (_, i) => ({ ...other, id: `another-${String(i + 1).padStart(6, '0')}` }));
    r.answers = async (ask, op) => ({ ...(await ask()), ...(op === 'flush' && tells-- > 0 && { rejected: many }) });
    await sleep(1000);
    expect([w.wrote[a.id], w.news(), changes.length > known]).toMatchObject([{ written: { is: 'queued' }, rejected: many.slice(-50) }, many.map(refused => ({ refused })), true]);
    r.server.online = true;
    for (let i = 0; i < 100 && w.wrote[a.id].written.is === 'queued'; i++) await sleep(100);
    expect([w.wrote[a.id].written, w.news(), w.news()]).toEqual([{ is: 'stored', seq: 2 }, [{ draft: a, written: { is: 'stored', seq: 2 } }], []]);
    expect([r.has('notice.send').length, w.wrote[a.id].rejected]).toEqual([2, many.slice(-50)]);
  });

  it('T02, case 53: where the agent is slow, or its answer is cut off, the event is written once', async () => {
    const r = rig();
    r.worktree('koine/0.4-a02-t02');
    r.started(TASK, 1);
    const { w } = await writing(r);
    let cut = 1;
    r.answers = async ask => {
      const a = await ask();
      await sleep(300);
      // It did it, and says something else of it: the same to the one who asks as no answer.
      return cut-- > 0 ? { ok: false, code: 'internal', reason: 'internal error', rejected: [] } : a;
    };
    const all = [sends(), reports()];
    for (const [i, draft] of all.entries()) {
      cut = 1;
      expect((await w.write(draft)).written).toEqual({ is: 'stored', seq: 3 + i });
    }
    expect(r.server.events.slice(2).map(e => e.id)).toEqual(all.map(d => d.id));
  });

  it('T02, case 47: the plan is read in koine\'s main as it was fetched last, and no more of that checkout: nothing is fetched or changed there, and nothing runs that it names', async () => {
    const r = rig(), commit = r.planned(TASK), koine = r.koine!, git = path.join(koine, '.git'), ran = path.join(tempDir(), 'ran'), program = path.join(tempDir(), 'program');
    r.worktree('koine/0.4-a02-t02');
    r.started(TASK);
    writeFileSync(program, `#!/bin/sh\necho "$0 $*" >> '${ran}'\n`, { mode: 0o755 });
    mkdirSync(path.join(git, 'hooks'), { recursive: true });
    for (const hook of ['post-checkout', 'post-index-change', 'reference-transaction', 'fsmonitor-watchman']) symlinkSync(program, path.join(git, 'hooks', hook));
    const config = ['[core]', `\tfsmonitor = ${program}`, `\thooksPath = ${path.join(git, 'hooks')}`, `\tpager = ${program}`, `\tsshCommand = ${program}`, '[remote "origin"]', `\turl = ext::${program}`, '\tpromisor = true', '[protocol "ext"]', '\tallow = always', '[extensions]', '\tpartialClone = origin', ''].join('\n');
    writeFileSync(path.join(git, 'config'), `${readFileSync(path.join(git, 'config'), 'utf8').replace('repositoryformatversion = 0', 'repositoryformatversion = 1')}${config}`);
    const { w } = await writing(r), before = filesOf(koine);
    expect(await w.write(opens({ criteria: ['D1', 'D9'], command: undefined }))).toMatchObject({ written: { is: 'failed', code: 'criterion' }, plan: commit, missing: ['D9'] });
    expect(await w.write(opens({ command: undefined }))).toMatchObject({ written: { is: 'stored' }, plan: commit });
    expect(filesOf(koine)).toEqual(before);
    // One whose objects are not all there fetches none.
    const blob = execFileSync('git', ['-C', koine, 'rev-parse', `${commit}:plans/koine-0.4.md`], { encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }).trim();
    rmSync(path.join(git, 'objects', blob.slice(0, 2), blob.slice(2)));
    expect(await w.write(opens({ batch: 2, command: undefined }))).toMatchObject({ written: { is: 'failed', code: 'plan-unread' }, plan: commit });
    expect(existsSync(ran)).toBe(false);
    // Where there is no such checkout a batch is not opened, and its phases are reported as ever.
    r.koine = '/nowhere';
    w.task = { op: 'task', task: TASK, ledger: r.of };
    expect([(await w.write(opens({ batch: 2, command: undefined }))).written, (await w.write(reports())).written]).toMatchObject([{ is: 'failed', code: 'plan-unread' }, { is: 'stored' }]);
  });

  it('T02, case 47: a reading of the plan that does not end is given up, and nothing of it goes on', async () => {
    const r = rig();
    r.planned(TASK);
    r.worktree('koine/0.4-a02-t02');
    r.started(TASK);
    const { w } = await writing(r), head = path.join(r.koine!, '.git', 'HEAD');
    rmSync(head);
    execFileSync('mkfifo', [head]);
    expect((await w.write(opens({ command: undefined }))).written).toEqual({ is: 'failed', code: 'plan-late' });
    expect(execFileSync('/bin/ps', ['-axww', '-o', 'command='], { encoding: 'utf8' }).split('\n').filter(l => l.includes(r.koine!))).toEqual([]);
    expect(r.has('batch.open')).toEqual([]);
  });

  it('T02, case 51: phases that wait are told of when they are in the ledger, in their order; one that the ledger does not take by then, as refused, and it is not written later', async () => {
    const r = rig();
    r.worktree('koine/0.4-a02-t02');
    r.started(TASK, 1);
    const { w } = await writing(r), settled = async () => {
      for (let i = 0; i < 150 && Object.values(w.wrote).some(x => x.written.is === 'queued'); i++) await sleep(100);
    };
    r.server.online = false;
    const some = [reports(), reports({ phase: 'review', round: 1, edge: 'out' }), reports({ phase: 'review', round: 1, edge: 'back' })];
    for (const d of some) expect((await w.write(d)).written).toEqual({ is: 'queued' });
    expect(w.wrote[some[0].id]).toMatchObject({ draft: some[0], at: expect.any(Number) });
    r.server.online = true;
    await settled();
    expect(w.news()).toEqual(some.map((draft, i) => ({ draft, written: { is: 'stored', seq: 3 + i } })));
    expect(r.has('batch.phase').map(e => e.id)).toEqual(some.map(d => d.id));

    r.server.online = false;
    const late = [reports({ phase: 'fixing' }), reports({ phase: 'ready' })];
    for (const d of late) await w.write(d);
    // Somebody else opens the next batch meanwhile.
    r.server.inject({ id: 'another-000001', type: 'batch.open', project: 'koine', subject: TASK, mode: 'ledger', source: 'session', actor: { session: 'project', label: 'x' }, at: '2027-01-15T08:00:00Z', payload: { batch: 2, criteria: [] } });
    r.server.online = true;
    await settled();
    await sleep(700);
    expect(late.map(d => w.wrote[d.id].written)).toMatchObject(late.map(() => ({ is: 'refused' })));
    expect(w.news()).toMatchObject(late.map(draft => ({ draft, written: { is: 'refused' } })));
    expect([r.has('batch.phase').length, w.news()]).toEqual([3, []]);
  });

  it('T02: of as many events as a session may ask for, what is kept of them has an end, and so has what it is told', async () => {
    let now = 0;
    const r = rig(), w = new LedgerWriter({ node: process.execPath, program: '/nowhere', changed: () => undefined, laterMs: 1e9, clock: () => (now += 61_000) }), ROOM = 262_144, big = '长'.repeat(5_000);
    w.task = { op: 'task', task: TASK, ledger: r.of };
    let n = 0, longest = 0;
    const became: Written[] = [{ is: 'queued' }, { is: 'refused', code: 'batch-not-open', reason: 'x'.repeat(200) }, { is: 'stored', seq: 5 }, { is: 'unknown' }];
    Object.assign(w, { run: async () => ({ written: became[n++ % became.length], rejected: n % 7 === 0 ? [{ at: 'x', id: `another-${n}`, type: 'batch.phase', subject: 'koine/0.4/A02/T01', code: 'x', reason: big }] : [] }) });
    for (let i = 0; i < 10_000; i++) {
      await w.write(i % 2 ? reports({ phase: 'review', round: 9, edge: 'back' }) : opens());
      if (i % 50 === 0) longest = Math.max(longest, JSON.stringify(w.wrote).length);
    }
    expect([longest < ROOM / 2, Object.keys(w.wrote).length < 500, Object.values(w.wrote).at(-1)!.written]).toEqual([true, true, { is: 'unknown' }]);
  });

  it('T02, case 30: without a ledger in its config nothing is started', async () => {
    const w = new LedgerWriter({ node: '/nowhere/node', program: '/nowhere', changed: () => undefined });
    expect((await w.write(sends())).written).toEqual({ is: 'failed', code: 'no-ledger' });
    w.task = { op: 'task', task: TASK };
    expect((await w.write(sends())).written).toEqual({ is: 'failed', code: 'no-ledger' });
  });
});

// What a session's channel server writes into the ledger with (koine/0.4/A02/T02): the worktree that it is written from, the program that
// writes one event, as it is bundled, and the ledger agent itself. The numbers are those of progress/data/koine-0.4/a02-t02-cases.tsv.

import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { text } from 'node:stream/consumers';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Answer } from '../../ledger/agent/agent.ts';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { type ask, AgentUnreachable, NoAnswer, PeerMismatch } from '../../ledger/write/client.ts';
import { LedgerWriter } from '../ledger.ts';
import { ACKED } from '../prompts.ts';
import type { Written } from '../protocol.ts';
import type { Draft } from '../wire.ts';
import { isOf, worktreeFor } from '../worktree.ts';
import { type Given, write } from '../writer.ts';
import { LedgerRig, PROJECTS } from './ledger.ts';
import { removeDirs, tempDir } from './world.ts';

const TASK = 'koine/0.4/A02/T02';
let ids = 0;
const sends = (more: Partial<Draft> = {}): Draft => ({ id: `sample-${String(++ids).padStart(6, '0')}`, type: 'notice.send', subject: TASK, payload: { to: ['kalyx'], about: 'koine#2248', kind: 'criterion' }, ...more });
const acks = (notice: number, project = 'koine', more: object = {}): Draft => sends({ type: 'notice.ack', subject: project, payload: { notice, from: project, summary: ACKED, ...more } });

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
    ];
    for (const [what, draft, task = TASK] of no) {
      const a = answering({ ok: true });
      expect([await write(given(draft as Draft, { task: task as string }), a.means), a.asked], what).toEqual([{ written: { is: 'failed', code: 'not-its-own' }, rejected: [] }, []]);
    }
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
    for (const first of [nobody(), late, internal]) {
      const a = answering(first, stored);
      expect((await write(given(sends()), a.means)).written).toEqual({ is: 'stored', seq: 41 });
      expect(a.asked[0]).toBe(a.asked[1]);
    }
    for (const [says, written] of [
      [[nobody()], { is: 'unknown' }], [[internal], { is: 'unknown' }], [[nobody(), new AgentUnreachable('gone')], { is: 'unknown' }], [[nobody(), late], { is: 'unknown' }],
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
    const r = rig(), { w } = await writing(r), none = sends();
    expect((await w.write(none)).written).toEqual({ is: 'failed', code: 'no-worktree' });
    const dir = r.worktree('koine/0.4-a02-t02');
    const gone = new LedgerWriter({ program: install(), changed: () => undefined, get node() {
      rmSync(dir, { recursive: true }); // it was found by then
      return process.execPath;
    } });
    gone.task = w.task;
    expect([await gone.write(sends()), r.server.events]).toEqual([{ written: { is: 'failed', code: 'no-worktree' }, rejected: [], from: { dir, own: true } }, []]);
    // Once the program is there, macOS still names the directory that is gone: its project is known, and what it writes is right. Linux does not, and it is not written.
    const late = r.worktree('koine/0.4-a02-t02-b1');
    r.looks = () => rmSync(late, { recursive: true, force: true });
    expect([(await w.write(sends())).written, r.server.events.map(e => e.project)]).toEqual(process.platform === 'darwin' ? [{ is: 'stored', seq: 1 }, ['koine']] : [{ is: 'failed', code: 'peer-cwd' }, []]);
    r.looks = () => undefined;
    r.worktree('koine/0.4-a02-t02-b2');
    expect((await w.write(sends())).written).toMatchObject({ is: 'stored' });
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
    const { w } = await writing(r);
    let cut = 1;
    r.answers = async ask => {
      const a = await ask();
      await sleep(300);
      // It did it, and says something else of it: the same to the one who asks as no answer.
      return cut-- > 0 ? { ok: false, code: 'internal', reason: 'internal error', rejected: [] } : a;
    };
    const a = sends();
    expect((await w.write(a)).written).toEqual({ is: 'stored', seq: 1 });
    expect(r.server.events.map(e => e.id)).toEqual([a.id]);
  });

  it('T02, case 30: without a ledger in its config nothing is started', async () => {
    const w = new LedgerWriter({ node: '/nowhere/node', program: '/nowhere', changed: () => undefined });
    expect((await w.write(sends())).written).toEqual({ is: 'failed', code: 'no-ledger' });
    w.task = { op: 'task', task: TASK };
    expect((await w.write(sends())).written).toEqual({ is: 'failed', code: 'no-ledger' });
  });
});

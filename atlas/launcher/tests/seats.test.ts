// How many sessions there may be, and the memory (seats.ts, memory.ts), on a Mac without processes (world.ts). The numbers are those
// of progress/data/koine-0.4/a02-t01-cases.tsv.

import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Config } from '../config.ts';
import type { SessionReport, TaskFact } from '../protocol.ts';
import { at, removeDirs, Rig, START } from './world.ts';

afterEach(removeDirs);

const task = (n: number) => `koine/0.4/B01/T0${n}`, title = (n: number) => `Koine 0.4 B01/T0${n}`;
/** A rig with a third account, in which no session is opened. */
function rig(seats: Partial<Config['seats']> = {}): Rig {
  const r = new Rig();
  r.config.accounts[3] = path.join(path.dirname(r.config.accounts[1]), '3');
  mkdirSync(path.join(r.config.accounts[3], 'sessions'), { recursive: true });
  Object.assign(r.config.seats, { closed: [3], ...seats });
  return r;
}
const known = (r: Rig, state: TaskFact['state']): TaskFact => ({ state, at: at(Math.floor((r.world.now - START) / 1000)), read: r.world.now, ...(state === 'complete' && { by: 41 }) });
const seats = async (r: Rig, facts: Record<string, TaskFact> = {}) => {
  r.wait(10);
  return (await r.sync([], facts)).seats;
};
const open = (r: Rig, n: number, account = 1) => r.do('dispatch', { target: { task: task(n) }, account });

describe('how many there may be', () => {
  it('case 53: opens none when all seats are taken, or those of the account, and says which', async () => {
    const r = rig({ total: 3, account: 2 });
    for (const n of [1, 2]) expect((await open(r, n)).answer).toEqual({ ok: true, state: 'received' });
    expect((await open(r, 3)).answer).toEqual({ ok: true, state: 'not-done', reason: 'full', detail: 'account' });
    expect((await open(r, 3, 2)).answer).toEqual({ ok: true, state: 'received' });
    expect((await open(r, 4, 2)).answer).toEqual({ ok: true, state: 'not-done', reason: 'full', detail: 'total' });
    expect(r.world.claudes).toHaveLength(3);
  });

  it('case 54: an account in which none is opened takes no dispatch, and is not among those that are told', async () => {
    const r = rig();
    expect((await open(r, 1, 3)).answer).toEqual({ ok: true, state: 'not-done', reason: 'not-allowed', detail: 'account' });
    rmSync(r.config.accounts[1], { recursive: true }); // it is looked at all the same whether there is a session in it
    expect((await open(r, 1, 2)).answer).toMatchObject({ reason: 'elsewhere', detail: 'unread-1' });
  });

  it('case 55: counts the tasks that have a session, each by its row of the design', async () => {
    const r = rig();
    expect(await seats(r)).toEqual({ total: [0, 6], accounts: { 1: [0, 3], 2: [0, 3] } });

    // Row 71: its own one counts, stopped too.
    await open(r, 1);
    r.wait(1);
    expect(await seats(r)).toEqual({ total: [1, 6], accounts: { 1: [1, 3], 2: [0, 3] } });
    r.world.last.finish('做了');
    r.world.last.die();
    r.wait(1);
    expect((await r.session()).status).toBe('stopped');
    expect(await seats(r)).toEqual({ total: [1, 6], accounts: { 1: [1, 3], 2: [0, 3] } });

    // Row 73: and one that it did not open, by the names it had too, and with a word after the task; and no other, nor one that reviews (DD-617).
    r.foreign(2, `${title(2)} 证明`);
    r.foreign(2, 'Sample', { formerNames: [{ name: title(3), until: 1, sessionId: 'a' }] });
    for (const name of ['Koine 0.4', 'Sample', '测试 Koine 0.4 B01/T09', `${title(9)} 审查 第 1 轮`]) r.foreign(2, name);
    r.world.others.delete(r.foreign(2, title(8)));
    expect(await seats(r)).toEqual({ total: [3, 6], accounts: { 1: [1, 3], 2: [2, 3] } });

    // Row 74: a task with several is one, and one in each account where it has any.
    for (const [n, name] of [[2, title(1)], [2, `${title(2)} 复核`], [1, title(2)]] as const) r.foreign(n, name);
    expect(await seats(r)).toEqual({ total: [3, 6], accounts: { 1: [2, 3], 2: [3, 3] } });

    // Row 72: what the ledger has as closed or cancelled is none, whosever session it is; the rest is one, that of which nothing is known too.
    expect(await seats(r, { [task(1)]: known(r, 'cancelled'), [task(2)]: known(r, 'complete'), [task(3)]: known(r, 'open') })).toEqual({ total: [1, 6], accounts: { 1: [0, 3], 2: [1, 3] } });
    expect(await seats(r)).toEqual({ total: [3, 6], accounts: { 1: [2, 3], 2: [3, 3] } });

    // Row 73: a title that is of no task is none. A session of its own is there all the same.
    expect(await seats(r, { [task(2)]: known(r, 'none') })).toEqual({ total: [2, 6], accounts: { 1: [1, 3], 2: [2, 3] } });
    r.world.others.clear();
    expect(await seats(r, { [task(1)]: known(r, 'none') })).toEqual({ total: [1, 6], accounts: { 1: [1, 3], 2: [0, 3] } });
  });

  it('case 55: names to the verifier every task that it counts', async () => {
    const r = rig();
    await open(r, 1);
    r.foreign(3, 'Sample', { formerNames: [{ name: title(3), until: 1, sessionId: 'a' }] });
    r.foreign(1, 'Kalyx 0.3 F01/T02 证明');
    r.foreign(1, 'Kalyx 0.3');
    r.foreign(1, 'Kalyx 0.3 F01/T04 审查');
    r.wait(10);
    expect((await r.sync()).tasks).toEqual([task(1), 'kalyx/0.3/F01/T02', task(3)]);
  });

  it('case 55: gives no number while an account cannot be read, for it would be too small', async () => {
    const r = rig();
    await open(r, 1);
    writeFileSync(r.fileOf(3, r.foreign(3, title(2))), '{');
    expect(await seats(r)).toEqual({ unread: [3] });
  });

  it('case 55: a task that has a session already has its seat, however many there are', async () => {
    const r = rig({ total: 1, account: 1 }), claude = await r.opened();
    expect((await r.do('dispatch')).answer).toEqual({ ok: true, state: 'sending' });
    claude.finish('做了');
    r.world.last.die();
    r.wait(1);
    expect((await r.do('advance')).answer).toEqual({ ok: true, state: 'received' });
    r.wait(1);
    expect((await r.restart()).answer.ok).toBe(true);
    r.wait(2);
    expect(r.world.last).toMatchObject({ id: claude.id, alive: true });
    expect((await open(r, 2)).answer).toMatchObject({ reason: 'full', detail: 'total' });
  });

  it('case 56: of two that come at once, with one seat left, one is opened; the other ends, and says what is full', async () => {
    const r = rig({ total: 2 });
    r.foreign(2, title(5));
    const both = [await r.sign('dispatch', 0, { target: { task: task(1) } }), await r.sign('dispatch', 0, { target: { task: task(2) }, account: 2 })];
    const answers = await Promise.all(both.map(c => r.give(c)));
    expect(answers.map(a => ('state' in a ? [a.state, a.reason, a.detail].filter(Boolean).join(' ') : a)).sort()).toEqual(['not-done full total', 'received']);
    r.wait(30);
    expect(r.world.running()).toHaveLength(1);
  });

  it('case 57: goes by the numbers in the config from the next start on', async () => {
    const r = rig({ total: 1 });
    await open(r, 1);
    expect((await open(r, 2)).answer).toMatchObject({ reason: 'full', detail: 'total' });
    r.config.seats = { total: 2, account: 2, closed: [] };
    r.start();
    expect((await open(r, 2)).answer).toEqual({ ok: true, state: 'received' });
  });
});

describe('case 58: the memory', () => {
  const told = async (r: Rig) => (await r.sync()).memory;

  it.each([
    [8192, 6144, null, []], [8193, 6145, 'tight', [{ name: 'sample', mb: 6144 }]], [10_240, 6400, 'tight', [{ name: 'sample', mb: 6656 }]], [10_241, 9000, 'very-tight', [{ name: 'sample', mb: 9216 }]],
    [undefined, undefined, 'unread', 'unread'],
  ] as const)('of %s MB swapped out and a program of %s MB says %s and %j, and opens a session all the same', async (swap, mb, says, programs) => {
    const r = new Rig();
    r.world.swap = swap;
    r.world.programs = mb === undefined ? undefined : { sample: mb, another: 6144, 'and one': 20 };
    expect(await told(r)).toEqual({ swap: says, programs });
    expect((await r.do('dispatch')).answer).toEqual({ ok: true, state: 'received' });
  });

  it('is read once a minute, the largest programs first', async () => {
    const r = new Rig();
    expect(await told(r)).toEqual({ swap: null, programs: [] });
    r.world.swap = 9000;
    r.world.programs = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`p${i}`, 7168 + 512 * i]));
    r.wait(59);
    expect(await told(r)).toEqual({ swap: null, programs: [] });
    r.wait(1);
    const { swap, programs } = await told(r);
    expect([swap, (programs as { name: string }[]).map(p => p.name)]).toEqual(['tight', ['p11', 'p10', 'p9', 'p8', 'p7', 'p6', 'p5', 'p4', 'p3', 'p2']]);
    // Such a name could be read as another one.
    r.world.programs = { 'a\u202egpj.b': 9216, 'a\u200bb': 9216, 'a\u2028b': 9216, 程序: 9216 };
    r.wait(60);
    expect((await told(r)).programs).toEqual([{ name: '程序', mb: 9216 }]);
  });
});

describe('what the site is told', () => {
  const of = JSON.parse(readFileSync(new URL('../../tests/fixtures/launcher/reports.json', import.meta.url), 'utf8'));
  /** But for what is another each time. */
  const told = async (r: Rig) => {
    const { sessions, paused, seats, memory } = await r.sync(), by = ({ task }: SessionReport) => of.counted.sessions.findIndex((s: SessionReport) => s.task === task);
    return { answers: true, sessions: sessions.sort((a, b) => by(a) - by(b)).map((s, i) => ({ ...s, session: `0a00000${i + 1}` })), paused, seats, memory };
  };

  it('is in the words and keys that the other three read (tests/fixtures/launcher/)', async () => {
    const r = new Rig(), done = async (over: object) => {
      await r.do('dispatch', over);
      r.wait(1);
      r.world.last.finish('做了');
      r.wait(1);
      return r.world.last;
    };
    await done({ target: { task: 'krepi/0.1/F04/T00' } });
    while (r.world.now < START + 11 * 60_000) {
      r.wait(60);
      await r.sync([], { 'krepi/0.1/F04/T00': known(r, 'complete') });
    }
    r.wait(60);
    (await done({})).uses(42.7);
    const paused = { task: 'koine/0.4/A02/T02' }, two = await done({ target: paused, body: { workspace: 'shared', model: 'sample-6', effort: 'low' } });
    await r.do('pause', { target: paused });
    const three = await done({ target: { task: 'kalyx/0.3/F01/T02' }, account: 2 });
    for (const c of [two, three]) {
      c.die();
      rmSync(path.join(c.account, 'projects', '-sample', `${c.id}.jsonl`));
    }
    symlinkSync('/no such directory', path.join(r.config.accounts[1], 'projects', '-gone'));
    r.foreign(2, 'Kosmo 0.1 F08/T01 证明');
    r.foreign(2, 'Koine 0.4 A02/T01');
    [r.world.swap, r.world.programs] = [9000, { node: 700, 'sample-server': 6400 }];
    r.wait(61);
    const { archived } = of.counted.sessions[3];
    const said = await told(r);
    expect(said).toEqual({ ...of.counted, sessions: of.counted.sessions.map((s: SessionReport) => (s.archived ? { ...s, archived: said.sessions[3].archived } : s)) });
    expect([said.sessions[3].archived, archived].every(t => /^2027-01-15T08:4[0-9]:[0-9]{2}Z$/.test(t!))).toBe(true);

    const none = new Rig();
    rmSync(none.config.accounts[2], { recursive: true });
    none.world.swap = none.world.programs = undefined;
    expect(await told(none)).toEqual(of.unread);
  });
});

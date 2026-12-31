// Putting a session away whose task is closed (launcher.ts, `putAway`), and one whose record is gone, on a Mac without processes
// (world.ts). The numbers are those of progress/data/koine-0.4/a02-t01-cases.tsv.

import { copyFileSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Journal } from '../journal.ts';
import type { TaskFact } from '../protocol.ts';
import { at, type Claude, removeDirs, Rig, START, Stopped, TASK } from './world.ts';

afterEach(removeDirs);

const known = (r: Rig, over: Partial<TaskFact> = {}): Record<string, TaskFact> => ({ [TASK]: { state: 'complete', at: at(Math.floor((r.world.now - START) / 1000)), read: r.world.now, by: 41, ...over } });
/** Let minutes go by, and tell it at each what the ledger says. */
async function minutes(r: Rig, n: number, facts: ((r: Rig) => Record<string, TaskFact>) | null = known, each?: () => void): Promise<void> {
  for (let i = 0; i < n; i++) {
    if (facts) await r.sync([], facts(r));
    each?.();
    r.wait(60);
  }
}
const lines = (r: Rig) => readFileSync(path.join(r.config.state, 'journal.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));

describe('a session whose task is closed', () => {
  it('case 59: is left alone until it has been idle for ten minutes, and is stopped and put away then', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.set('idle');
    await minutes(r, 9);
    await r.sync([], known(r));
    r.wait(59);
    expect(claude.alive).toBe(true);
    r.wait(2);
    expect(claude.alive).toBe(false);
    expect(await r.session()).toMatchObject({ session: claude.name, status: 'stopped', archived: expect.stringMatching(/^2027-01-15T08:4[0-9]:[0-9]{2}Z$/) });
    // It has no seat, and nobody is asked of its task any more. The journal says of it what nobody has signed.
    expect(await r.sync()).toMatchObject({ seats: { total: [0, 6] }, tasks: [] });
    expect(lines(r).at(-1)).toMatchObject({ what: 'archived', session: claude.id, task: TASK, account: 1, by: 41, read: expect.any(String) });
    // The next process reads all that again, and has it in the same place.
    r.start();
    expect(await r.session()).toMatchObject({ status: 'stopped', archived: expect.any(String) });
  });

  // What it does each minute; but for one it is in a state from the first on, and its file says that it has been since.
  it.each<[string, ((r: Rig) => Record<string, TaskFact>) | null, ((c: Claude, first: boolean) => unknown)?]>([
    ['is not closed', r => known(r, { state: 'open' })],
    ['is cancelled', r => known(r, { state: 'cancelled' })],
    ['is one of which the ledger was not asked', null],
    ['was closed by nothing that the agent vouches for', r => known(r, { by: undefined })],
    ['was read by nobody knows when', r => known(r, { read: undefined })],
    ['was read more than ten minutes ago, whatever the clock on the wall says', r => known(r, { read: r.world.now - 10 * 60_000 - 1 })],
    ['has a command in the background', known, (c, first) => first && c.set('shell')],
    ['is at work', known, (c, first) => first && c.set('busy')],
    ['waits for a word', known, (c, first) => first && c.set('waiting')],
    ['had something to do meanwhile', known, c => (c.set('busy'), c.set('idle'))],
    ['cannot be read', known, c => writeFileSync(path.join(c.account, 'sessions', `${c.pid}.json`), '{')],
    ['lets go of its channel server', known, c => (c.state = undefined)],
    ['is another conversation since', known, (c, first) => first && c.set('idle', 'the one after /clear')],
  ])('case 60: is not put away when it %s', async (_, facts, does) => {
    const r = new Rig(), claude = await r.opened();
    claude.set('idle');
    let first = true;
    // Each a little before ten minutes are over.
    for (let i = 0; i < 3; i++) await minutes(r, 9, facts, does && (() => (does(claude, first), (first = false))));
    expect([claude.alive, (await r.sync()).sessions[0].archived]).toEqual([true, undefined]);
  });

  it('case 60: nor by what was read ten minutes before, though it was idle long enough', async () => {
    const r = new Rig(), claude = await r.opened();
    await r.sync([], known(r));
    r.world.now += 5 * 60_000;
    claude.set('idle'); // it was at work until now
    r.world.ahead = -6 * 60_000; // a clock on the wall that was set back does not make it any younger
    await minutes(r, 12, null);
    expect(claude.alive).toBe(true);
    await minutes(r, 1);
    expect(claude.alive).toBe(false);
  });

  it('case 60: nor while a command waits there or is under way', async () => {
    const r = new Rig(), claude = await r.opened(), c = await r.do('advance');
    r.wait(1);
    expect(await r.of(c)).toEqual({ state: 'delivered' });
    claude.state = { ...claude.state!, results: {} };
    claude.set('shell');
    await minutes(r, 1);
    expect(await r.of(c)).toMatchObject({ state: 'delivered', over: true });
    await minutes(r, 12);
    expect(claude.alive).toBe(true);
  });

  it('case 60: a launcher that has just started measures those ten minutes itself', async () => {
    const r = new Rig(), claude = await r.opened();
    await minutes(r, 9);
    r.start();
    await minutes(r, 9);
    expect(claude.alive).toBe(true);
    await minutes(r, 2);
    expect(claude.alive).toBe(false);
  });

  it('case 60: one that does not end is not put away', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.ignores = 'everything';
    await minutes(r, 13);
    expect(await r.session()).toMatchObject({ status: 'unread' });
    expect(r.launcher.roster.sessions[0].archived).toBeUndefined();
    expect(await r.sync([], known(r, { state: 'open', by: undefined }))).toMatchObject({ seats: { total: [1, 6] } });
  });

  it('case 60: a launcher that is stopped while it puts one away leaves it as it is, or put away', async () => {
    const seen = new Set<string>();
    for (const when of ['before', 'after'] as const) {
      for (let left = 0; ; left++) {
        const r = new Rig(), claude = await r.opened();
        await minutes(r, 9);
        await r.sync([], known(r));
        r.wait(55);
        r.world.fuse = { left, when };
        let cut = false;
        try {
          r.wait(10);
        } catch (e) {
          if (!(e instanceof Stopped)) throw e;
          cut = true;
        }
        if (!cut) break;
        r.world.fuse = undefined;
        r.start();
        r.wait(1);
        const [{ status, archived }] = (await r.sync()).sessions;
        expect([claude.alive, status, archived === undefined], `${when} ${left}`).toEqual(claude.alive ? [true, 'idle', true] : [false, 'stopped', false]);
        seen.add(status);
      }
    }
    expect([...seen].sort()).toEqual(['idle', 'stopped']);
  });

  it('case 61: opens again for a restart, as the conversation it was, has no seat, does nothing by itself, and is not put away again', async () => {
    const r = new Rig(), claude = await r.opened();
    await minutes(r, 11);
    r.config.seats.total = 1;
    await r.do('dispatch', { target: { task: 'koine/0.4/A02/T02' }, account: 2 });
    r.wait(1);
    r.world.last.finish('做了');
    const c = await r.restart({ target: { session: claude.name } });
    r.wait(2);
    const again = r.world.last;
    expect(again).toMatchObject({ id: claude.id, resumed: true, got: [{ kind: 'dispatcher', number: c.number, text: '刚按签名重新打开。这个任务已经关闭，不要自己接着做：负责人有话会自己说。' }] });
    again.finish('做了');
    await minutes(r, 25);
    expect(again.alive).toBe(true);
    const { sessions, seats } = await r.sync();
    expect(sessions.find(s => s.session === claude.name)).toMatchObject({ status: 'idle' });
    expect(sessions.find(s => s.session === claude.name)).not.toHaveProperty('archived');
    expect(seats).toMatchObject({ total: [1, 1] });
    // Stopped, it is not put away again either, and still has none.
    await r.stop({ target: { session: claude.name } });
    r.wait(2);
    expect((await r.sync()).seats).toMatchObject({ total: [1, 1] });
  });

  it('case 61: is still put away where it could not be opened', async () => {
    const r = new Rig(), claude = await r.opened();
    await minutes(r, 11);
    r.foreign(2, 'Sample', { sessionId: claude.id });
    expect(await r.of(await r.restart())).toEqual({ state: 'not-done', reason: 'elsewhere', detail: '2' });
    expect(await r.session()).toMatchObject({ status: 'stopped', archived: expect.any(String) });
  });
});

describe('a journal', () => {
  it('of before there were such lines is read, and one that has them', async () => {
    const r = new Rig();
    await r.opened();
    const before = lines(r).length;
    await minutes(r, 11);
    const { place } = r.launcher.journal;
    r.launcher.close();
    expect(new Journal(r.config.state, Date.now).place).toEqual(place);
    expect(place.lines).toBe(before + 1);
  });
});

describe('a session whose record is gone', () => {
  const record = (c: Claude, dir = '-sample') => path.join(c.account, 'projects', dir, `${c.id}.jsonl`);
  async function stopped(): Promise<[Rig, Claude]> {
    const r = new Rig(), claude = await r.opened();
    claude.die();
    r.wait(1);
    return [r, claude];
  }

  it('says so, is opened by nothing, and leaves the roster when the owner stops it', async () => {
    const [r, claude] = await stopped();
    rmSync(record(claude));
    r.wait(60);
    expect(await r.session()).toMatchObject({ status: 'lost' });
    for (const kind of ['advance', 'dispatch', 'restart'] as const) {
      const c = kind === 'restart' ? await r.restart() : await r.do(kind);
      r.wait(1);
      expect(await r.of(c), kind).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'record' });
    }
    expect(r.world.running()).toEqual([]);
    expect(await r.sync()).toMatchObject({ seats: { total: [1, 6] } });
    expect(await r.of(await r.stop())).toEqual({ state: 'done' });
    expect(await r.sync()).toMatchObject({ sessions: [], seats: { total: [0, 6] } });
    expect(lines(r).find(l => l.what === 'dropped')).toMatchObject({ session: claude.id, task: TASK, account: 1 });
    // The task has none now, and gets a new one.
    r.world.now += 2000;
    expect((await r.do('dispatch')).answer).toEqual({ ok: true, state: 'received' });
    expect(r.world.last.resumed).toBe(false);
  });

  it.each<[string, (r: Rig, c: Claude) => void, 'there' | 'unread']>([
    ['in the directory of another workspace', (_, c) => (mkdirSync(path.join(c.account, 'projects', '-another')), renameSync(record(c), record(c, '-another'))), 'there'],
    ['copied to another, and gone here', (_, c) => (mkdirSync(path.join(c.account, 'projects', '-another')), copyFileSync(record(c), record(c, '-another')), rmSync(record(c))), 'there'],
    ['in an account that is not there', (_, c) => renameSync(c.account, `${c.account}-away`), 'unread'],
    ['where there are no records at all', (_, c) => rmSync(path.join(c.account, 'projects'), { recursive: true }), 'unread'],
    ['where there is no directory of any', (_, c) => rmSync(path.join(c.account, 'projects', '-sample'), { recursive: true }), 'unread'],
    ['behind a link to a volume that is not there', (_, c) => (rmSync(record(c)), symlinkSync('/Volumes/no such volume', path.join(c.account, 'projects', '-linked'))), 'unread'],
  ])('is not taken for one when it is %s', async (_, does, is) => {
    const [r, claude] = await stopped();
    does(r, claude);
    r.wait(60);
    expect(await r.session()).toMatchObject({ status: 'stopped', ...(is === 'unread' && { record: 'unread' }) });
    // And no stop takes it from the roster.
    await r.stop();
    r.wait(1);
    expect((await r.sync()).sessions).toHaveLength(1);
    if (is === 'unread' && _ !== 'in an account that is not there') expect(await r.of(await r.restart({ signed: (r.world.now - START) / 1000 + 1 }))).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'record-unread' });
  });

  it('is looked for once more when the stop comes', async () => {
    const [r, claude] = await stopped();
    renameSync(record(claude), `${record(claude)}-away`);
    r.wait(60);
    expect(await r.session()).toMatchObject({ status: 'lost' });
    renameSync(`${record(claude)}-away`, record(claude));
    expect(await r.of(await r.stop())).toEqual({ state: 'done' });
    expect((await r.sync()).sessions).toHaveLength(1);
  });

  it('has nothing to be stopped for while it runs: a restart leaves it as it is', async () => {
    const r = new Rig(), claude = await r.opened();
    rmSync(record(claude));
    expect(await r.of(await r.restart())).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'record' });
    expect(claude.alive).toBe(true);
  });

  it('stays put away when it is, and is not opened', async () => {
    const r = new Rig(), claude = await r.opened();
    await minutes(r, 11);
    rmSync(record(claude));
    r.wait(60);
    expect(await r.session()).toMatchObject({ status: 'lost', archived: expect.any(String) });
    expect(await r.of(await r.restart())).toEqual({ state: 'not-done', reason: 'not-opened', detail: 'record' });
    expect(await r.session()).toMatchObject({ status: 'lost', archived: expect.any(String) });
  });
});

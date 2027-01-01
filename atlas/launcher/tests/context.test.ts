// How full the context of a session is, as the launcher gives it on, and that it does nothing for it (koine/0.4/A03/T01). The numbers are those of
// progress/data/koine-0.4/a03-t01-cases.tsv.

import { afterEach, describe, expect, it } from 'vitest';
import { readRequest, type SyncAnswer } from '../protocol.ts';
import { removeDirs, Rig, TASK } from './world.ts';

afterEach(removeDirs);

const OTHER = 'kalyx/0.3/F01/T02';

describe('what it says of the context', () => {
  it('case 27: the share that Claude Code gives, down to the whole and no more than 100; what is no such number is no reading, nor does what was read before stand', async () => {
    const r = new Rig(), claude = await r.opened(), read = async () => {
      r.wait(11);
      return (await r.session()).context;
    };
    expect(await read()).toBeUndefined(); // as before its first answer
    for (const [used, is] of [[0, 0], [79.99, 79], [80, 80], [100, 100], [104.2, 100]]) {
      claude.uses(used);
      expect(await read(), String(used)).toBe(is);
    }
    const none: [string, () => void][] = [
      ...[null, -1, '80', true, [80]].map((used): [string, () => void] => [`used_percentage ${JSON.stringify(used)}`, () => claude.uses(used)]),
      // The tokens are there, and nothing is worked out from them: where it compacts they do not say.
      ['no share', () => claude.line({ context_window: { context_window_size: 1_000_000, total_input_tokens: 900_000 } })], ['no context_window', () => claude.line({ context_window: null })],
      ['no JSON', () => claude.line({}, '{"context_window":{"used_percentage":80')], ['an empty file', () => claude.line({}, '')],
    ];
    for (const [what, write] of none) {
      claude.uses(50);
      expect(await read(), what).toBe(50);
      write();
      expect(await read(), what).toBeUndefined();
    }
  });

  it('a session that is stopped has none, and one that is started again has none of the process before it', async () => {
    const r = new Rig(), first = await r.opened();
    first.uses(95);
    r.wait(11);
    expect((await r.session()).context).toBe(95);
    await r.stop();
    r.wait(2);
    expect(await r.session()).toMatchObject({ status: 'stopped' });
    expect(await r.session()).not.toHaveProperty('context');
    // What the first process wrote is there again when the second one comes up, and that has not written anything.
    r.world.boots = c => {
      const { now } = r.world;
      c.ready();
      r.world.now -= 60_000;
      first.uses(95);
      r.world.now = now;
    };
    await r.restart();
    r.wait(11);
    const said = await r.session();
    expect(said).toMatchObject({ status: 'busy', actual: { model: null, effort: null } });
    expect(said).not.toHaveProperty('context');
    r.world.last.uses(7);
    r.wait(11);
    expect((await r.session()).context).toBe(7);
  });

  it('where another conversation goes on in it, what the status line says is of that one', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.uses(30);
    r.wait(11);
    expect((await r.session()).context).toBe(30);
    claude.set('idle', 'the one after /clear');
    claude.uses(91);
    r.wait(11);
    expect(await r.session()).toMatchObject({ status: 'other' });
    expect(await r.session()).not.toHaveProperty('context');
  });

  it('design rows 61 and 62: who asks for the sessions that lead a stage is answered as ever, and has none: there are none yet', async () => {
    const r = new Rig(), ask = { op: 'sync', tasks: {}, done: [], commands: [] };
    await r.opened();
    const { process: _, ...plain } = (await r.launcher.handle(ask)) as SyncAnswer, { process: __, ...asked } = (await r.launcher.handle({ ...ask, leads: true })) as SyncAnswer;
    expect(asked).toEqual(plain);
    expect(asked).not.toHaveProperty('leads');
    expect([readRequest({ ...ask, leads: [] }), readRequest({ ...ask, leads: false })]).toEqual(Array(2).fill('leads is only asked for'));
  });
});

describe('what it does for it: nothing', () => {
  it('case 26: a session that is full is left as it is for 24 hours where nobody signs anything', async () => {
    const r = new Rig(), claude = await r.opened(), { got, keys } = claude, before = [got.length, keys.length];
    claude.uses(100);
    for (let minute = 0; minute < 24 * 60; minute++) {
      r.world.now += 59_500;
      r.wait(0.5);
    }
    expect(await r.session()).toMatchObject({ status: 'idle', context: 100 });
    expect([r.world.claudes.length, r.world.running().length, r.world.terminated]).toEqual([1, 1, []]);
    expect([got.length, keys.length]).toEqual(before);
  });

  it('case 36: one at 99 is sent an advance, and beside it a session is opened for another task, in the same account', async () => {
    const r = new Rig(), claude = await r.opened();
    claude.uses(99);
    r.wait(11);
    expect((await r.session()).context).toBe(99);
    const advance = await r.do('advance');
    r.wait(1);
    expect(await r.of(advance)).toEqual({ state: 'delivered' });
    expect(claude.got.at(-1)).toMatchObject({ kind: 'owner-command', number: advance.number });
    const dispatch = await r.do('dispatch', { target: { task: OTHER } });
    r.wait(1);
    expect(await r.of(dispatch)).toEqual({ state: 'delivered' });
    expect((await r.sync()).sessions.map(s => [s.task, s.account, s.context])).toEqual([[OTHER, 1, undefined], [TASK, 1, 99]]);
  });
});

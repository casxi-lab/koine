// What the verifier has carried out (../carry.ts; koine/0.4/A02/T01, design rows 36 to 57), with the real launcher on a Mac that is an
// object (chain.ts). "Case n" is a row of progress/data/koine-0.4/a02-t01-cases.tsv. The same with a real server, a real ledger agent and
// sockets between all of them is whole.test.ts.

import { copyFileSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FRESH_MS, WHEN } from '../../launcher/protocol.ts';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import type { TaskNow } from '../../ledger/plan.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify } from '../../shared/command/digest.ts';
import { STAGES, type StageName } from '../../shared/command/stages.ts';
import { readKeys, saveKeys } from '../keys.ts';
import type { Kept, State } from '../state.ts';
import { type Report, Unavailable, Verifier } from '../verifier.ts';
import { BASIS, Chain, TASK } from './chain.ts';
import { removeDirs, Rig, tempDir } from './rig.ts';

afterEach(() => {
  removeDirs();
  removeMac();
});

const OPEN = { action: 'open-batch', batch: 2, basis: BASIS, agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } };
const act = (action: string) => ({ body: { action, basis: BASIS } });
const startOf = (task: string) => ({ brief: `${task}：开工\n`, target: { task }, account: 2 });
const stateOf = (c: Chain): State => (c.v.verifier as unknown as { state: State }).state;
const revokeKey = (c: Chain): void => saveKeys(c.v.dir, readKeys(c.v.dir)!.map(k => ({ ...k, revoked: new Date(c.v.now).toISOString() })));

describe('there and back', () => {
  it('a dispatch opens a session, an advance is said in it, and what the session reports is told', async () => {
    const c = new Chain();
    c.says({ step: { kind: 'start' } });
    const d = await c.sign('dispatch');
    expect(d).toMatchObject({ status: 'accepted', stage: { at: 'queued' } });
    await c.carry();
    expect(await c.of(d)).toBe('given');
    await c.wait(1);
    expect(await c.of(d)).toBe('delivered');
    c.mac.world.last.finish('做了');
    await c.wait(1);
    expect(await c.of(d)).toBe('done');

    c.says({ step: { kind: 'open-batch', batch: 2 } });
    const a = await c.sign('advance', { body: OPEN });
    await c.wait(2);
    expect(await c.of(a)).toBe('delivered');
    c.mac.world.last.finish('停住了');
    await c.wait(1);
    expect(await c.of(a)).toBe('not-followed stuck');
    expect([c.got(d), c.got(a)]).toEqual([1, 1]);
    // The log has numbers, kinds and stages, and nothing that was signed.
    expect(c.v.log).toEqual([
      'the launcher answers', ...['given', 'delivered', 'done'].map(x => `${d.number} dispatch: ${x}`), ...['given', 'delivered', 'not-followed stuck'].map(x => `${a.number} advance: ${x}`),
    ]);
  });

  it('is over when the ledger has what was asked for, whether the session reports or not', async () => {
    const c = await new Chain().opened(), a = await c.sign('advance');
    await c.wait(2);
    c.v.ledger.done.add(a.number);
    await c.wait(16);
    expect([await c.of(a), c.mac.world.last.status]).toEqual(['done', 'busy']);
    // Also where the launcher has already given up on it; and while the ledger cannot be asked, that is not said yet.
    const b = await c.sign('advance');
    c.mac.world.last.finish('做了', a.number);
    await c.wait(3);
    c.v.ledger.down = true;
    c.mac.world.last.finish();
    await c.wait(15);
    expect(await c.of(b)).toBe('delivered');
    c.v.ledger.down = false;
    c.v.ledger.done.add(b.number);
    await c.wait(1);
    expect(await c.of(b)).toBe('done');
    const d = await c.sign('advance');
    await c.wait(2);
    c.mac.world.last.finish();
    await c.wait(15);
    expect(await c.of(d)).toBe('no-report');
  });
});

describe('what the launcher is told of the tasks', () => {
  const tasks = (c: Chain, n: number) => Array.from({ length: n }, (_, i) => (c.mac.foreign(2, `Koine 0.4 B${String(i % 90 + 10)}/T${String(Math.floor(i / 90)).padStart(2, '0')}`), `koine/0.4/B${i % 90 + 10}/T${String(Math.floor(i / 90)).padStart(2, '0')}`));

  it('is what the ledger says of every one that it has named, asked for no more than the agent takes at once', async () => {
    const c = await new Chain().opened(), names = tasks(c, 450), asked: string[][] = [], { ledger } = c.v, { tasks: ask } = ledger;
    ledger.tasks = async (of, ...more) => (asked.push(of), ask.call(ledger, of, ...more));
    for (const n of names) c.says({ state: 'complete', by: 41 }, n);
    c.says({}, names[7]);
    await c.wait(30);
    expect(asked.every(of => of.length <= 200)).toBe(true);
    expect(new Set(asked.flat())).toEqual(new Set([TASK, ...names]));
    expect(c.v.verifier.launcher!.seats).toEqual({ total: [2, 6], accounts: { 1: [1, 3], 2: [1, 3] } });
  });

  it('with the time before it was asked, by the clock of the machine; and what cannot be asked stands as of then', async () => {
    const c = await new Chain().opened(), given: Record<string, unknown>[] = [], { sync } = c.wire;
    c.wire.sync = async r => (given.push(r.tasks), sync.call(c.wire, r));
    c.says({ state: 'complete', by: 41 });
    c.mac.world.ahead = 3600_000;
    // It takes a while to answer, and what it says is of before.
    const asked: number[] = [], { ledger } = c.v, { tasks: ask } = ledger;
    ledger.tasks = async (...of) => (asked.push(c.mac.world.now), (c.mac.world.now += 4000), ask.apply(ledger, of));
    await c.wait(20);
    expect(asked).toContain((given.at(-1)![TASK] as { read: number }).read);
    ledger.tasks = ask;
    const { read, at } = given.at(-1)![TASK] as { read: number; at: string };
    expect(given.at(-1)).toEqual({ [TASK]: { state: 'complete', by: 41, at: expect.any(String), read: expect.any(Number) } });
    expect([c.mac.world.now - read < 17_000, Date.parse(at) - read]).toEqual([true, expect.closeTo(3600_000, -4)]);
    c.v.ledger.down = true;
    await c.wait(40);
    expect((given.at(-1)![TASK] as { read: number }).read - read).toBeLessThan(16_000);
  });

  it('is there before the first dispatch of a verifier that has just started: a seat that is free is not said to be taken', async () => {
    const c = new Chain(), other = 'koine/0.4/B01/T01';
    c.mac.config.seats.total = 1;
    c.mac.foreign(2, 'Koine 0.4 B01/T01');
    c.says({ state: 'complete', by: 41 }, other);
    c.says({ step: { kind: 'start' } });
    c.restart('verifier');
    const d = await c.sign('dispatch');
    await c.wait(2);
    expect(await c.of(d)).toBe('delivered');
    // While the ledger cannot be asked it waits for that.
    const e = new Chain();
    e.mac.foreign(2, 'Koine 0.4 B01/T01');
    e.says({ step: { kind: 'start' } });
    e.v.ledger.down = true;
    const f = await e.sign('dispatch');
    await e.wait(3);
    expect(await e.of(f)).toMatch(/ledger|waiting/);
    expect(e.wire.given).toEqual([]);
    // Also where it can be asked of this task, and not of the others that have a session.
    const g = new Chain(), { ledger } = g.v, { tasks: ask } = ledger;
    g.mac.config.seats.total = 1;
    g.mac.foreign(2, 'Koine 0.4 B01/T01');
    g.says({ state: 'complete', by: 41 }, other);
    g.says({ step: { kind: 'start' } });
    let asked = 0;
    ledger.tasks = async (of, ...more) => (of.includes(other) ? ((asked += 1), 'main-old') : ask.call(ledger, of, ...more));
    const h = await g.sign('dispatch');
    await g.wait(10);
    expect([await g.of(h), g.wire.given, asked]).toEqual(['queued ledger', [], 1]);
    ledger.tasks = ask;
    await g.wait(40);
    expect(await g.of(h)).toBe('delivered');
  });

  it('is asked for once more when a start comes and the launcher names one that is new, though the ledger was asked just now', async () => {
    const c = await new Chain().opened(), closed = 'koine/0.4/B01/T07', next = 'koine/0.4/B01/T09';
    c.mac.config.seats.total = 2;
    c.says({ state: 'complete', by: 9 }, closed);
    c.says({ step: { kind: 'start' } }, next);
    await c.wait(16);
    // He opens an old one in the app, whose task is closed, and signs a start at once.
    c.mac.foreign(2, 'Koine 0.4 B01/T07');
    const d = await c.sign('dispatch', startOf(next));
    await c.carry();
    expect([await c.of(d), c.v.verifier.launcher!.seats]).toEqual(['given', { total: [1, 2], accounts: { 1: [1, 3], 2: [0, 3] } }]);
    await c.wait(2);
    expect(await c.of(d)).toBe('delivered');
  });

  it.each(['before', 'after'] as const)('and when the launcher cannot be told that, the start waits, and does not go by what it said before: cut off %s it is there', async when => {
    const c = await new Chain().opened(), closed = 'koine/0.4/B01/T07', next = 'koine/0.4/B01/T09';
    c.mac.config.seats.total = 2;
    c.says({ state: 'complete', by: 9 }, closed);
    c.says({ step: { kind: 'start' } }, next);
    await c.wait(16);
    c.mac.foreign(2, 'Koine 0.4 B01/T07');
    const d = await c.sign('dispatch', startOf(next)), { length } = c.wire.given;
    let asked = 0;
    c.wire.cut = op => (op === 'sync' && ++asked === 2 ? when : undefined);
    await c.carry();
    expect([asked, await c.of(d), c.wire.given.length]).toEqual([2, 'queued launcher', length]);
    await c.wait(2);
    expect(await c.of(d)).toBe('delivered');
  });

  it('is asked for anew of a task that the launcher names again after it had named none', async () => {
    const c = new Chain(), closed = 'koine/0.4/B01/T07', next = 'koine/0.4/B01/T09', { others } = c.mac.world;
    c.mac.config.seats.total = 1;
    c.says({ state: 'complete', by: 9 }, closed);
    c.says({ step: { kind: 'start' } }, next);
    c.mac.foreign(2, 'Koine 0.4 B01/T07');
    await c.wait(16);
    others.clear();
    await c.wait(16);
    c.mac.foreign(2, 'Koine 0.4 B01/T07');
    const d = await c.sign('dispatch', startOf(next));
    await c.wait(2);
    expect(await c.of(d)).toBe('delivered');
  });

  it.each(['has just started', 'has asked it before'])('is not waited for by a stop, a restart, a pause or a resume, also when a start is there too, of a verifier that %s', async when => {
    for (const kind of ['stop', 'restart', 'pause', 'resume'] as const) {
      const c = await new Chain().opened(), { ledger } = c.v, { tasks: ask, held } = ledger, next = 'koine/0.4/B01/T09';
      c.says({ step: { kind: 'start' } }, next);
      if (kind === 'resume') {
        await c.sign('pause');
        await c.wait(2);
        c.mac.world.last.finish('停住了');
      }
      await c.wait(16);
      if (when === 'has just started') c.restart('verifier');
      c.mac.foreign(2, 'Koine 0.4 B01/T07');
      const d = await c.sign('dispatch', startOf(next)), s = await c.sign(kind), at = c.mac.world.now, given: number[] = [], { do: give } = c.wire;
      c.wire.do = async r => (given.push(c.mac.world.now), give.call(c.wire, r));
      const slow = async () => {
        c.mac.world.now += 20_000;
        throw new Unavailable('slow');
      };
      Object.assign(ledger, { tasks: slow, ...(kind !== 'pause' && { held: slow }) });
      await c.carry();
      // What a pause was signed for is looked at first, as before.
      expect([given.length, given[0] - at], kind).toEqual([1, kind === 'pause' ? 20_000 : 0]);
      expect(await c.of(s), kind).toBe('given');
      expect(await c.of(d), kind).toBe('queued ledger');
      Object.assign(ledger, { tasks: ask, held });
    }
  });
});

describe('what is looked at before a command is handed over', () => {
  /** Each step of the ledger's that the owner can sign for, and a state of the task in which it does not hold. */
  const ACTIONS: [string, Partial<Command>, Parameters<Chain['says']>[0], Parameters<Chain['says']>[0]][] = [
    ['dispatch', {}, { step: { kind: 'start' } }, { step: { kind: 'open-batch', batch: 1 } }],
    ['dispatch of a reserved task', {}, { step: { kind: 'start-reserved' } }, { step: { kind: 'not-runnable' } }],
    ['open-batch', { body: OPEN }, { step: { kind: 'open-batch', batch: 2 } }, { step: { kind: 'open-batch', batch: 3 } }],
    ['write-stop', act('write-stop'), { step: { kind: 'write-stop' } }, { step: { kind: 'open-batch', batch: 2 } }],
    ['close', act('close'), { step: { kind: 'close' } }, { step: { kind: 'close-pending' } }],
    ['plan-change', act('plan-change'), { step: { kind: 'in-flight', batch: 1 } }, { state: 'complete', step: { kind: 'complete' } }],
    ['notify', act('notify'), { step: { kind: 'in-flight', batch: 1 } }, { state: 'cancelled', step: { kind: 'cancelled' } }],
    ['unblock', act('unblock'), { halted: true, step: { kind: 'unblock' } }, { step: { kind: 'close' } }],
  ];
  for (const [what, more, holds, not] of ACTIONS) {
    it(`cases 15 and 28: ${what} is sent while what it was signed for holds, and ends when it does not, also when it holds again`, async () => {
      const c = await new Chain().opened(), kind = what.startsWith('dispatch') ? 'dispatch' : 'advance';
      c.says(holds);
      const a = await c.sign(kind, more);
      await c.wait(2);
      expect([await c.of(a), c.got(a)]).toEqual(['delivered', 1]);
      const b = await c.sign(kind, more);
      expect(b).toMatchObject({ status: 'refused', reason: 'in-hand', of: a.number });
      c.mac.world.last.finish('做了');
      await c.wait(1);
      c.mac.world.last.set('busy');
      const d = await c.sign(kind, more);
      await c.wait(2);
      expect(await c.of(d)).toBe('queued busy');
      c.says(not);
      await c.wait(31);
      expect(await c.of(d)).toBe('not-done premise');
      c.says(holds);
      c.mac.world.last.finish();
      await c.wait(35);
      expect([await c.of(d), c.got(d)]).toEqual(['not-done premise', 0]);
    });
  }

  it('case 15: it is looked at again right before, however short the wait was', async () => {
    const c = await new Chain().opened();
    c.mac.world.last.set('busy');
    const a = await c.sign('advance');
    await c.wait(1);
    c.says({ halted: true, step: { kind: 'unblock' } });
    c.mac.world.last.finish();
    await c.wait(1);
    expect([await c.of(a), c.got(a), c.wire.given.length]).toEqual(['not-done premise', 0, 1]);
  });

  it('waits, and says for what and since when, while the ledger cannot be asked, the agent is too old for that, or has not read that main or that plan', async () => {
    const c = await new Chain().opened(), { ledger } = c.v;
    const waits: [string, () => void][] = [
      ['agent-old', () => (ledger.cannot = 'agent-old')], ['main-old', () => (ledger.cannot = 'main-old')], ['plan-unread', () => ((ledger.cannot = undefined), ledger.now.set(TASK, { state: 'open', halted: false }))],
    ];
    waits[0][1]();
    const a = await c.sign('advance');
    for (const [why, begin] of waits) {
      begin();
      const since = new Date(c.v.now).toISOString().slice(0, 19);
      await c.wait(40);
      expect(await c.of(a)).toBe(`queued ${why}`);
      const all = (await c.v.verifier.reports()) as Report[], r = all.find(x => x.digest === a.digest)!;
      expect([r.stage!.since! >= `${since}Z`, r.stage!.since! <= new Date(c.v.now).toISOString()]).toEqual([true, true]);
      for (const x of all) await c.v.verifier.delivered(x);
      expect(await c.v.verifier.reports()).toEqual([]); // the site has it, and a wait that goes on is no news
    }
    ledger.down = true;
    await c.wait(31);
    expect(await c.of(a)).toBe('queued ledger');
    ledger.down = false;
    c.says({ step: { kind: 'close' } });
    await c.wait(31);
    expect([await c.of(a), c.got(a)]).toEqual(['delivered', 1]);
    // Each once in the log.
    expect(c.v.log.filter(l => l.includes('queued'))).toEqual(['agent-old', 'main-old', 'plan-unread', 'ledger'].map(w => `${a.number} advance: queued ${w}`));
  });

  it('asks again every half a minute while the ledger cannot say, and at once of a command that is new; a stop does not wait for that', async () => {
    for (const cannot of ['main-old', 'agent-old', 'plan-unread'] as const) {
      const c = await new Chain().opened(), { ledger } = c.v, { tasks } = ledger, asked: string[] = [];
      ledger.tasks = async names => (asked.push(...(names.length === 1 ? names : [])), tasks.call(ledger, names));
      if (cannot === 'plan-unread') for (const task of [TASK, 'koine/0.4/A02/T00']) c.says({}, task);
      else ledger.cannot = cannot;
      await c.sign('advance', { target: { task: 'koine/0.4/A02/T00' }, brief: 'koine/0.4/A02/T00：关闭任务\n' });
      await c.wait(60);
      const of = (task: string) => asked.filter(n => n === task).length;
      expect(of('koine/0.4/A02/T00'), cannot).toBe(2);
      asked.length = 0;
      const b = await c.sign('advance', { body: OPEN });
      await c.wait(1);
      expect([await c.of(b), of(TASK) > 0], cannot).toEqual([`queued ${cannot}`, true]);
      const s = await c.sign('stop');
      await c.wait(2);
      expect([await c.of(s), c.mac.world.running()], cannot).toEqual(['done', []]);
    }
  });

  it('says one reason while two hold a command up: that of the ledger, until that is over', async () => {
    for (const cannot of ['ledger', 'agent-old', 'plan-unread'] as const) {
      const c = await new Chain().opened(), { ledger } = c.v;
      c.mac.world.last.set('busy');
      const a = await c.sign('advance');
      if (cannot === 'ledger') ledger.down = true;
      else if (cannot === 'agent-old') ledger.cannot = cannot;
      else c.says({});
      await c.wait(1);
      const lines = c.v.log.length, since = new Set<string | undefined>();
      let news = 0;
      for (let i = 0; i < 300; i++) {
        c.mac.wait(2);
        const r = (await c.v.verifier.carry()) as { news: boolean };
        if (r.news) news++;
        for (const x of (await c.v.verifier.reports()) as Report[]) {
          if (x.digest === a.digest) since.add(`${x.stage?.reason} ${x.stage?.since}`);
          await c.v.verifier.delivered(x);
        }
      }
      expect([await c.of(a), c.v.log.length - lines, news, since.size], cannot).toEqual([`queued ${cannot}`, 0, 0, 1]);
      Object.assign(ledger, { down: false, cannot: undefined });
      c.says({ step: { kind: 'close' } });
      await c.wait(31);
      expect(await c.of(a), cannot).toBe('queued busy');
      c.mac.world.last.finish();
      await c.wait(2);
      expect(await c.of(a), cannot).toBe('delivered');
    }
  });

  it('case 28: what waited while the session was at work has a turn of its own, and what is taken back meanwhile is not sent', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    claude.set('busy');
    const a = await c.sign('advance');
    await c.wait(5);
    expect([await c.of(a), (await c.withdraw(a.command)).status, await c.of(a)]).toEqual(['queued busy', 'accepted', 'withdrawn queued busy'.replace(' queued busy', '')]);
    const b = await c.sign('advance');
    await c.wait(5);
    claude.finish();
    await c.wait(2);
    expect([c.got(a), c.got(b), await c.of(b), claude.queue]).toEqual([0, 1, 'delivered', []]);
  });

  it('waits while the task is told to pause, and goes on after 继续', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    const p = await c.sign('pause');
    await c.wait(1);
    claude.finish('做了');
    const a = await c.sign('advance');
    await c.wait(5);
    expect([await c.of(p), await c.of(a), c.v.verifier.launcher!.paused]).toEqual(['done', 'queued paused', [TASK]]);
    const r = await c.sign('resume');
    await c.wait(1);
    claude.finish('做了');
    await c.wait(3);
    expect([await c.of(r), await c.of(a), c.v.verifier.launcher!.paused]).toEqual(['done', 'delivered', []]);
  });

  it('cases 22 and 26: what the ledger says is used, or whose passkey is revoked, before it was handed over, never is', async () => {
    for (const [why, says] of [
      ['handed', (c, n) => void c.v.ledger.became.set(n, 'used')],
      ['voided key-revoked', c => revokeKey(c)],
      ['handed', (c, n) => { // done already, by whatever command: the guards do not make it void
        c.v.ledger.done.add(n);
        c.v.ledger.keepsAll = 'command-done';
        revokeKey(c);
      }],
      ['withdrawn', (c, n) => void c.v.ledger.became.set(n, 'withdrawn')],
    ] as [string, (c: Chain, number: string) => void][]) {
      const c = await new Chain().opened();
      c.mac.world.last.set('busy');
      const a = await c.sign('advance');
      await c.wait(2);
      says(c, a.number);
      c.mac.world.last.finish();
      await c.wait(40);
      expect([await c.of(a), c.got(a), c.wire.given.length], why).toEqual([why, 0, 1]);
    }
  });

  it('case 27: revoked right before it is handed over it is not sent, and right after it was the site is told what became of it', async () => {
    for (const after of [false, true]) {
      const c = await new Chain().opened(), a = await c.sign('advance'), { ledger } = c.v;
      // The last that is asked before it is handed over is what the task's state is.
      const { tasks } = ledger;
      if (!after) ledger.tasks = async names => (revokeKey(c), tasks.call(ledger, names));
      else c.wire.cut = op => (op === 'do' && revokeKey(c), undefined);
      await c.carry();
      ledger.tasks = tasks;
      await c.wait(3);
      expect([await c.of(a), c.got(a)]).toEqual(after ? ['delivered', 1] : ['voided key-revoked', 0]);
      if (!after) continue;
      c.mac.world.last.finish('做了');
      await c.wait(1);
      expect(await c.of(a)).toBe('done');
    }
  });

  it('what is about a whole stage is not sent anywhere: the owner hands it on, and can still take it back in the ledger', async () => {
    const c = await new Chain().opened();
    for (const action of ['gate', 'plan-change', 'notify']) {
      const a = await c.sign('advance', { target: { stage: 'koine/0.4' }, ...act(action), brief: '样例\n' });
      await c.wait(1);
      expect(await c.of(a)).toBe('relayed');
      expect(await c.withdraw(a.command)).toMatchObject({ status: 'accepted' });
      expect(await c.of(a)).toBe('withdrawn relayed');
    }
    expect(c.wire.given).toHaveLength(1);
  });

  it('a brief that does not begin with the task that was signed is not taken: the session would read another one', async () => {
    const c = new Chain();
    c.says({ step: { kind: 'start' } });
    for (const brief of ['koine/0.4/A02/T00：开工\n', `${TASK}：关闭任务\n`, `\n${TASK}：开工\n`]) expect(await c.sign('dispatch', { brief })).toMatchObject({ status: 'refused', reason: 'object-mismatch' });
    expect(await c.sign('advance', { brief: 'koine/0.4/A02/T00：关闭任务\n' })).toMatchObject({ status: 'refused', reason: 'object-mismatch' });
  });

  it('what is handed back is looked at again from the start, and one that the launcher does not understand waits for another launcher', async () => {
    const c = await new Chain().opened(), a = await c.sign('advance'), answers = [{ ok: false, code: 'wait', why: 'busy' }, { ok: false, code: 'late' }, { ok: true, state: 'not-sent' }, { ok: false, code: 'bad-request', reason: 'x' }];
    const real = c.wire.do.bind(c.wire);
    let asked = 0;
    c.wire.do = async r => (answers.length > 0 ? (asked++, answers.shift() as never) : real(r));
    const said: string[] = [];
    for (let i = 0; i < 4; i++) {
      await c.wait(1);
      said.push(await c.of(a));
    }
    await c.wait(5);
    expect([said, asked]).toEqual([['queued busy', 'queued launcher', 'queued', 'queued launcher-old'], 4]);
    c.restart('launcher');
    await c.wait(2);
    expect([await c.of(a), c.got(a)]).toEqual(['delivered', 1]);
  });
});

describe('at most once', () => {
  it('case 17: the same command given twice, and again after either program has started anew, is said once', async () => {
    const c = await new Chain().opened(), { command, brief } = await c.command('advance');
    const { brief: _, ...d } = await c.v.delivery(command), give = () => c.v.receive({ ...d, brief });
    const first = await give();
    await give();
    await c.wait(2);
    for (const which of ['verifier', 'launcher', 'verifier'] as const) {
      c.restart(which);
      await give();
      await c.wait(2);
    }
    expect(c.mac.world.last.got).toHaveLength(2);
    expect(await c.of(first)).toBe('delivered');
  });

  it('case 18: when the answer to it is cut off, only its result is asked for', async () => {
    const c = await new Chain().opened(), a = await c.sign('advance');
    c.wire.cut = op => (op === 'do' ? 'after' : undefined);
    await c.carry();
    expect(await c.of(a)).toBe('given');
    c.mac.wait(2);
    c.mac.world.last.finish('做了');
    c.mac.wait(1);
    await c.wait(1);
    expect([await c.of(a), c.got(a), c.wire.given.length]).toEqual(['done', 1, 2]);
  });

  it('case 19: cut off before the launcher had it, it goes back and is looked at from the start: sent when nothing has changed, and not when it was taken back, its passkey was revoked or what it was signed for has changed', async () => {
    for (const [what, change, ends] of [
      ['nothing', () => undefined, 'delivered'], ['withdrawn', (c, a) => c.withdraw(a.command), 'withdrawn'], ['revoked', c => revokeKey(c), 'voided key-revoked'],
      ['premise', c => c.says({ step: { kind: 'in-flight', batch: 3 } }), 'not-done premise'],
    ] as [string, (c: Chain, a: { command: Command }) => unknown, string][]) {
      const c = await new Chain().opened(), a = await c.sign('advance');
      c.wire.cut = op => (op === 'do' ? 'before' : undefined);
      await c.carry();
      expect(await c.of(a), what).toBe('given');
      // As long as it may still arrive, nobody knows, and a withdrawal waits for that.
      const w = await change(c, a);
      if (what === 'withdrawn') expect(w).toMatchObject({ status: 'waiting' });
      await c.wait(9);
      await c.v.verifier.tick();
      expect(await c.of(a), what).toBe('given');
      c.wire.cut = () => undefined;
      await c.wait(2);
      await c.v.verifier.tick();
      await c.wait(3);
      expect([await c.of(a), c.got(a)], what).toEqual([ends, what === 'nothing' ? 1 : 0]);
    }
  });

  it('case 19: at once when it is another process of the launcher\'s that answers', async () => {
    const c = await new Chain().opened(), a = await c.sign('advance');
    c.wire.cut = op => (op === 'do' ? 'before' : undefined);
    await c.carry();
    c.wire.cut = () => undefined;
    c.restart('launcher');
    await c.wait(2);
    expect([await c.of(a), c.got(a)]).toEqual(['delivered', 1]);
  });

  it('case 20: one that reaches a launcher that hung only after it was taken back and another was signed is not taken', async () => {
    const c = await new Chain().opened(), a = await c.sign('advance');
    c.wire.holds = true;
    await c.carry();
    c.wire.holds = false;
    const w = await c.withdraw(a.command);
    expect(w).toMatchObject({ status: 'waiting' });
    await c.wait(11);
    await c.v.verifier.tick();
    expect(await c.of(a)).toBe('withdrawn');
    const b = await c.sign('advance');
    expect(await c.wire.late!()).toEqual({ ok: false, code: 'late' });
    await c.wait(2);
    expect([c.got(a), c.got(b), await c.of(b)]).toEqual([0, 1, 'delivered']);
  });

  it('case 20: that the launcher has not received it counts from when it was asked, not from when its answer came', async () => {
    const c = await new Chain().opened(), { world } = c.mac, a = await c.sign('advance');
    c.wire.holds = true;
    await c.carry();
    c.wire.holds = false;
    expect(await c.withdraw(a.command)).toMatchObject({ status: 'waiting' });
    world.now = stateOf(c).entries.get(a.digest)!.stage!.until! - 1;
    // It answers `sync`, takes what had come before that, and its answer is there only a moment later.
    const { sync } = c.wire;
    c.wire.sync = async r => {
      const said = await sync.call(c.wire, r);
      await c.wire.late!();
      world.now += 5;
      return said;
    };
    await c.carry();
    c.wire.sync = sync;
    await c.v.verifier.tick();
    expect(await c.of(a)).toBe('given');
    await c.wait(2);
    await c.v.verifier.tick();
    expect([await c.of(a), c.got(a), (await c.withdraw(a.command)).reason]).toEqual(['delivered', 1, 'already-started']);
  });

  it('cases 19 and 20: what came back once and is handed over again is not back by what the launcher says of the first time: it is not sent once it was taken back, its passkey revoked, or what it was signed for has changed', async () => {
    for (const [change, ends] of [
      [(c, a) => c.withdraw(a.command), 'withdrawn'], [c => revokeKey(c), 'voided key-revoked'], [c => c.says({ halted: true, step: { kind: 'unblock' } }), 'not-done premise'],
    ] as [(c: Chain, a: { command: Command }) => unknown, string][]) {
      const c = await new Chain().opened(), { world } = c.mac, a = await c.sign('advance');
      // The launcher is stopped when it has written down that it has it, and the next one gives it back.
      world.fuse = { left: 2, when: 'before' };
      await c.carry();
      world.fuse = undefined;
      c.restart('launcher');
      c.mac.wait(1);
      c.wire.holds = true;
      await c.carry();
      c.wire.holds = false;
      expect(await c.of(a), ends).toBe('given');
      c.restart('verifier');
      world.now += 1000;
      await change(c, a);
      const said = async () => {
        await c.carry();
        await c.v.verifier.tick();
        return c.of(a);
      };
      // It may still get there. When it does, that is what became of it; when it does not in time, the change holds.
      expect(await said(), ends).toBe('given');
      world.now += 9001;
      expect([await said(), await c.wire.late!()], ends).toEqual([ends, { ok: false, code: 'late' }]);
      await c.wait(2);
      expect([await c.of(a), c.got(a)], ends).toEqual([ends, 0]);
    }
  });

  it('what the launcher had, and says it never received, is unknown: both its files are from before that, and the verifier has started anew', async () => {
    // It had been sent; or the session was still being opened for it, and it had only been received.
    for (const had of ['sending', 'received'] as const) {
      const c = await new Chain().opened(), { state } = c.mac.config, keep = tempDir(), files = ['journal.jsonl', 'roster.json'];
      if (had === 'received') {
        c.mac.world.last.die();
        c.mac.world.boots = () => undefined;
      }
      await c.wait(1);
      for (const f of files) copyFileSync(path.join(state, f), path.join(keep, f));
      const a = await c.sign('advance'), times = had === 'sending' ? 1 : 0;
      await c.carry();
      c.mac.launcher.tick();
      expect([await c.of(a), stateOf(c).entries.get(a.digest)!.stage!.had, c.got(a)]).toEqual(['given', had, times]);
      for (const f of files) copyFileSync(path.join(keep, f), path.join(state, f));
      if (had === 'received') c.mac.world.last.die();
      c.mac.world.boots = x => x.ready();
      c.restart('launcher');
      c.restart('verifier');
      if (had === 'sending') c.mac.world.last.finish('做了');
      await c.wait(5);
      expect([await c.of(a), c.got(a)], had).toEqual(['unknown', times]);
    }
  });

  it('what the launcher gives back after it had received it this time is back at once', async () => {
    const c = await new Chain().opened();
    c.mac.world.last.die();
    c.mac.world.boots = () => undefined;
    await c.wait(1);
    const a = await c.sign('advance');
    await c.wait(1);
    expect(await c.of(a)).toBe('given');
    // A restart of the session, which was being opened for it.
    await c.sign('restart');
    await c.wait(2);
    expect(await c.of(a)).toBe('queued busy');
  });

  it('case 21: a launcher that was stopped after it had written that it has it gives it back; one that was to send it goes by the session\'s record; neither locks the task', async () => {
    // Received, and the session still has to be opened: the brief is gone with the process.
    const c = await new Chain().opened();
    c.mac.world.last.die();
    await c.wait(1);
    c.mac.world.boots = () => undefined;
    const a = await c.sign('advance');
    await c.carry();
    expect(await c.of(a)).toBe('given');
    c.restart('launcher');
    c.mac.world.boots = x => x.ready();
    await c.wait(3);
    expect([await c.of(a), c.got(a)]).toEqual(['delivered', 1]);
    c.mac.world.last.finish('做了');
    await c.wait(1);
    // Written that it is to be sent, and stopped before or after it was.
    for (const when of ['before', 'after'] as const) {
      const b = await c.sign('advance'), sent = c.mac.world.last.got.length;
      // The lines: that it was received (journal and roster), that it is to be sent (the same), and then the session gets it.
      c.mac.world.fuse = { left: 4, when };
      await c.carry();
      expect([c.wire.program === undefined, c.mac.world.last.got.length - sent], when).toEqual([true, when === 'after' ? 1 : 0]);
      c.mac.world.fuse = undefined;
      c.restart('launcher');
      await c.wait(15);
      expect([await c.of(b), c.got(b)], when).toEqual(when === 'after' ? ['delivered', 1] : ['unknown', 0]);
      if (when === 'after') c.mac.world.last.finish('做了');
      await c.wait(1);
      const next = await c.sign('advance');
      await c.wait(2);
      expect(await c.of(next), when).toBe('delivered');
      c.mac.world.last.finish('做了');
      await c.wait(1);
    }
  });

  it('case 23: nor where the verifier starts again and asks twice, for a start that waits', async () => {
    const c = await new Chain().opened(), next = 'koine/0.4/B01/T09', a = await c.sign('advance');
    c.wire.cut = op => (op === 'do' ? 'after' : undefined);
    await c.carry();
    c.wire.cut = () => undefined;
    expect([await c.of(a), c.got(a)]).toEqual(['given', 1]);
    c.mac.world.last.finish();
    rmSync(path.join(c.mac.config.state, 'journal.jsonl'));
    for (const which of ['launcher', 'verifier'] as const) c.restart(which);
    c.says({ step: { kind: 'start' } }, next);
    const d = await c.sign('dispatch', startOf(next));
    await c.wait(5);
    expect([await c.of(d), await c.of(a), c.got(a)]).toEqual(['delivered', 'unknown', 1]);
  });

  it('case 23: when the launcher\'s journal is gone, another one, an older copy, or that grown past where it was, nobody knows, and nothing is done again; the next is taken', async () => {
    for (const what of ['gone', 'another', 'old', 'grown'] as const) {
      for (const cut of [undefined, 'before', 'after'] as const) {
        const c = await new Chain().opened(), journal = path.join(c.mac.config.state, 'journal.jsonl'), roster = path.join(c.mac.config.state, 'roster.json');
        const then = [readFileSync(journal, 'utf8'), readFileSync(roster, 'utf8')];
        const a = await c.sign('advance');
        c.wire.cut = op => (op === 'do' ? cut : undefined);
        await c.carry();
        c.wire.cut = () => undefined;
        if (cut !== 'before') await c.wait(1);
        const sent = c.got(a);
        if (what === 'gone' || what === 'another') rmSync(journal);
        else writeFileSync(journal, then[0]);
        if (what === 'another') rmSync(roster);
        else if (what !== 'gone') writeFileSync(roster, then[1]);
        c.restart('launcher');
        if (what === 'grown') {
          for (let i = 0; i < 6; i++) await c.mac.do('pause', { target: { task: 'koine/0.4/A02/T00' } });
          expect(readFileSync(journal, 'utf8').split('\n').length).toBeGreaterThan(then[0].split('\n').length + 5);
        }
        await c.wait(1);
        const at = `${what}, ${cut ?? 'answered'}`;
        // It never had it, and what is there now has all that there was: so it can say so.
        if (cut === 'before' && (what === 'old' || what === 'grown')) {
          await c.wait(2);
          expect([await c.of(a), c.got(a)], at).toEqual(['delivered', 1]);
          continue;
        }
        expect(await c.of(a), at).toBe('unknown');
        await c.wait(15);
        expect([await c.of(a), c.got(a), c.wire.given.filter(g => g.command.includes(a.command.nonce)).length], at).toEqual(['unknown', sent, cut === 'before' ? 0 : 1]);
        expect(await c.sign('advance'), at).toMatchObject({ status: 'accepted' });
      }
    }
  });

  it('case 16: whatever the ledger says of it, one that is over stays as it is, is never handed over again, and costs no more lines', async () => {
    const over = (Object.keys(STAGES) as StageName[]).filter(n => STAGES[n].over);
    expect(over).toHaveLength(8);
    for (const at of [...over, 'delivered'] as StageName[]) {
      for (const ledger of ['stands', 'used', 'withdrawn', 'voided'] as const) {
        const c = await new Chain().opened(), a = await c.sign('advance'), s = stateOf(c), e = s.entries.get(a.digest)!;
        // `delivered` as it is; the others, of which some come only with later tasks, as if the launcher had said so.
        if (at === 'delivered') await c.wait(2);
        else s.setStage(e, { at } as Kept);
        c.v.ledger.became.set(a.number, ledger);
        if (ledger === 'voided') revokeKey(c);
        const given = c.wire.given.length, size = () => ['nonces', 'audit'].map(f => statSync(path.join(c.v.dir, `${f}.jsonl`)).size);
        const seen: unknown[] = [];
        for (let i = 0; i < 3; i++) {
          await c.v.verifier.tick();
          await c.wait(20);
          seen.push([await c.of(a), size()]);
        }
        // What a batch was opened with is done, whatever its session says of it.
        const end = at === 'delivered' && ledger === 'used' ? 'done' : at, what = `${at}, ${ledger}`, status = { stands: '', used: 'handed ', withdrawn: 'withdrawn ', voided: 'voided key-revoked ' }[ledger];
        expect(seen[0], what).toEqual([`${status}${end}`, expect.anything()]);
        expect([seen[1], seen[2]], what).toEqual([seen[0], seen[0]]);
        expect(c.wire.given.length, what).toBe(given);
        // Nor does a start of the verifier's change it.
        c.restart('verifier');
        await c.v.verifier.tick();
        await c.wait(1);
        expect(await c.of(a), what).toBe(`${status}${end}`);
      }
    }
  });

  it('case 25: a second command for the task is refused, with the number of the first, until that one is over', async () => {
    const waits: Partial<Record<string, (c: Chain) => Promise<Report & { number: string; command: Command }>>> = {
      waiting: async c => ((c.v.ledger.down = true), c.sign('advance')),
      queued: async c => (c.mac.world.last.set('busy'), c.sign('advance')),
      given: async c => {
        c.wire.cut = op => (op === 'do' ? 'before' : undefined);
        const a = await c.sign('advance');
        await c.carry();
        return a;
      },
      delivered: async c => {
        const a = await c.sign('advance');
        await c.wait(2);
        return a;
      },
    };
    for (const [at, make] of Object.entries(waits)) {
      const c = await new Chain().opened(), a = await make!(c);
      expect(await c.of(a), at).toContain(at);
      for (const kind of ['advance', 'dispatch']) expect(await c.sign(kind), at).toMatchObject({ status: 'refused', reason: 'in-hand', of: a.number });
      // Of another task it is no matter, nor to what is no command for the session's next turn.
      expect((await c.sign('advance', { target: { task: 'koine/0.4/A02/T00' }, brief: 'koine/0.4/A02/T00：关闭任务\n' })).status, at).toBe(at === 'waiting' ? 'waiting' : 'accepted');
      expect((await c.sign('pause')).status, at).toBe('accepted');
    }
    for (const at of (Object.keys(STAGES) as StageName[]).filter(n => STAGES[n].over)) {
      const c = await new Chain().opened(), a = await c.sign('advance'), s = stateOf(c);
      s.setStage(s.entries.get(a.digest)!, { at } as Kept);
      expect(await c.sign('advance'), at).toMatchObject({ status: 'accepted' });
    }
    for (const status of ['withdrawn', 'voided', 'handed', 'refused'] as const) {
      const c = await new Chain().opened(), a = await c.sign('advance');
      stateOf(c).decide(a.digest, { status });
      expect(await c.sign('advance'), status).toMatchObject({ status: 'accepted' });
    }
  });

  it('case 25: one whose turn is over with only a command in the background left does not hold back the next, which ends it', async () => {
    const c = await new Chain().opened(), a = await c.sign('advance'), claude = c.mac.world.last;
    await c.wait(2);
    claude.set('shell');
    await c.wait(12);
    expect(await c.of(a)).toBe('delivered over');
    const b = await c.sign('advance');
    await c.wait(3);
    expect([await c.of(a), await c.of(b), c.got(a), c.got(b)]).toEqual(['no-report', 'delivered', 1, 1]);
  });

  it('cases 25 and 31: two dispatches of a task are never both under way: the verifier refuses the second, and says of which it is', async () => {
    const c = new Chain();
    c.says({ step: { kind: 'start' } });
    c.mac.world.boots = () => undefined;
    const a = await c.sign('dispatch');
    expect(await c.sign('dispatch', { later: 5 })).toMatchObject({ status: 'refused', reason: 'in-hand', of: a.number });
    await c.wait(2);
    const s = await c.sign('stop');
    await c.wait(20);
    expect([await c.of(a), await c.of(s), c.mac.world.running()]).toEqual(['not-done session-stopped', 'done', []]);
    c.mac.world.boots = x => x.ready();
    const b = await c.sign('dispatch');
    await c.wait(2);
    expect([await c.of(b), c.mac.world.running().length]).toEqual(['delivered', 1]);
  });
});

describe('a program that is stopped anywhere', () => {
  /** One advance to a session at rest, which does it and says so; what goes wrong is the case's. Started again, it all goes on. */
  async function through(kind: 'advance' | 'dispatch' | 'message' | 'stop', break_: (c: Chain) => void, mend: (c: Chain) => void) {
    const c = await new Chain().opened(), site = new Set<string>();
    if (kind === 'dispatch') c.says({ step: { kind: 'start' } });
    const { command, brief } = await c.command(kind), { brief: _, ...d } = await c.v.delivery(command), { number } = await identify(command);
    break_(c);
    const give = async () => {
      const r = await c.v.verifier.receive({ ...d, ...(brief === undefined ? {} : { brief }) });
      return 'halt' in r ? undefined : r;
    };
    const round = async () => {
      const { world } = c.mac, claude = world.last;
      await give();
      await c.v.verifier.tick();
      try {
        c.wire.program?.tick();
      } catch (e) {
        c.wire.stopped(e);
      }
      await c.v.verifier.carry();
      if (kind === 'message' && claude.got.at(-1)?.number === number && claude.told.at(-1) !== '') claude.reply('样例');
      else if (claude.status === 'busy') claude.finish('做了');
      // The site has it from the report that follows, and the launcher is told so in the next round.
      const talk = c.v.verifier.launcher?.talk ?? [];
      talk.forEach(t => site.add(JSON.stringify(t)));
      c.v.verifier.replied(talk.map(t => t.number));
      world.now += 1000;
    };
    for (let i = 0; i < 6; i++) await round();
    mend(c);
    for (let i = 0; i < 14; i++) await round();
    const r = (await give())!, got = c.mac.world.claudes.flatMap(x => x.got).filter(m => m.number === r.number).length;
    const [open] = c.mac.world.running();
    const next = await c.sign('advance');
    // koine/0.4/A02/T02: what it answered is at the site once, and nowhere else any more.
    if (kind === 'message' && got === 1) expect([[...site], c.mac.launcher.talk.replies]).toEqual([[JSON.stringify({ number, text: '样例' })], []]);
    return { c, r, got, running: c.mac.world.running().length, open, next };
  }

  for (const kind of ['advance', 'dispatch', 'message', 'stop'] as const) {
    it(`the verifier, before and after each line that it writes: ${kind}`, async () => {
      let lines = 0;
      for (const when of ['before', 'after'] as const) {
        for (let n = 1; ; n++) {
          let left = n;
          const { r, got, running, next } = await through(kind, c => {
            c.v.append = (fd, text) => writeFileSync(fd, text);
            c.restart('verifier');
            c.v.append = (fd, text) => {
              left--;
              if (left === 0 && when === 'before') throw new Error('stopped');
              if (left >= 0) writeFileSync(fd, text);
              if (left <= 0) throw new Error('stopped');
            };
          }, c => {
            c.v.append = undefined;
            c.restart('verifier');
          });
          const at = `${when} line ${n}: ${JSON.stringify(r)}`;
          expect(r.status === 'accepted' ? r.stage?.at : r.status, at).toBe('done');
          expect([got, running], at).toEqual(kind === 'stop' ? [0, 0] : [1, 1]);
          expect(next.status, at).toBe('accepted');
          if (left > 0) break; // it was never reached: every line had its turn
          lines = Math.max(lines, n);
        }
      }
      expect(lines).toBeGreaterThan(7);
    });

    it(`the launcher, before and after each thing that it does: ${kind}`, async () => {
      let steps = 0;
      const ends = new Set<string>();
      for (const when of ['before', 'after'] as const) {
        for (let n = 0; ; n++) {
          let used = true;
          const { r, got, running, next } = await through(kind, c => void (c.mac.world.fuse = { left: n, when }), c => {
            used = c.mac.world.fuse!.left < 0;
            c.mac.world.fuse = undefined;
            c.restart('launcher');
          });
          const at = `${when} step ${n}: ${JSON.stringify(r)}, ${got} times`;
          ends.add(`${r.stage?.at} ${got}`);
          if (kind === 'stop') expect([r.stage?.at, running], at).toEqual(['done', 0]);
          else expect(['done 1', 'unknown 0'], at).toContain(`${r.stage?.at} ${got}`);
          expect(next.status, at).toBe('accepted');
          if (!used) break;
          steps = Math.max(steps, n);
        }
      }
      expect(steps).toBeGreaterThan(3);
      if (kind !== 'stop') expect([...ends].sort()).toEqual(['done 1', 'unknown 0']);
    });

    it(`the way between them, at each request, on its way there and back, with a start of the verifier's too: ${kind}`, async () => {
      for (const cut of ['before', 'after'] as const) {
        for (const again of [false, true]) {
          for (let n = 1; n <= 8; n++) {
            let asked = 0;
            const { r, got, running, next } = await through(kind, c => {
              c.wire.cut = () => (++asked === n ? cut : undefined);
            }, c => {
              c.wire.cut = () => undefined;
              if (again) c.restart('verifier');
            });
            const at = `${cut} request ${n}: ${JSON.stringify(r)}`;
            expect([r.stage?.at, got, running, next.status], at).toEqual(['done', ...(kind === 'stop' ? [0, 0] : [1, 1]), 'accepted']);
          }
        }
      }
    });
  }
});

describe('stop, restart, 先停一下 and 继续', () => {
  it('case 30: a stop and a restart are done at once though the session is at work, and a stop also while the ledger cannot be asked', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    claude.set('busy');
    const r = await c.sign('restart');
    expect(r).toMatchObject({ status: 'accepted' });
    expect(c.v.ledger.written.some(e => e.command.kind === 'restart')).toBe(false);
    await c.wait(3);
    expect([claude.alive, c.mac.world.running().length, await c.of(r)]).toEqual([false, 1, 'done']);
    c.v.ledger.down = true;
    c.mac.world.last.set('busy');
    const s = await c.sign('stop');
    expect(s).toMatchObject({ status: 'accepted' });
    await c.wait(3);
    expect([c.mac.world.running(), await c.of(s)]).toEqual([[], 'done']);
  });

  it('case 31: a stop ends what waits for the session, which does not come up again for it; only what was signed after the stop goes on', async () => {
    for (const [first, second, running] of [['advance', 'stop', 0], ['stop', 'advance', 1], ['both', 'at once', 0]] as const) {
      const c = await new Chain().opened();
      c.mac.world.last.set('busy');
      const a = await c.sign('advance', first === 'stop' ? { later: 1 } : {}), s = await c.sign('stop', first === 'advance' ? { later: 1 } : {});
      expect(await c.of(a)).toBe('queued');
      await c.wait(30);
      expect([c.mac.world.running().length, await c.of(s), await c.of(a), c.got(a)], `${first}, ${second}`).toEqual([running, 'done', ...(running ? ['delivered', 1] : ['not-done session-stopped', 0])]);
    }
  });

  it('a stop, a restart and 先停一下 are handed over before what came before them', async () => {
    for (const kind of ['stop', 'restart', 'pause']) {
      const c = await new Chain().opened(), given = c.wire.given.length;
      const a = await c.sign('advance'), b = await c.sign(kind, { later: 1 });
      await c.wait(3);
      expect(c.wire.given.slice(given).map(g => (JSON.parse(g.command) as Command).kind)[0], kind).toBe(kind);
      expect([await c.of(b), c.got(a)], kind).toEqual([kind === 'pause' ? 'delivered' : 'done', 0]);
    }
  });

  it('case 32: with no launcher for five minutes none of the four is done when it comes, and an advance waits on', async () => {
    const c = await new Chain().opened();
    const a = await c.sign('advance');
    c.wire.program = undefined;
    const four = [await c.sign('stop'), await c.sign('restart'), await c.sign('pause'), await c.sign('resume')];
    await c.wait(60);
    expect(await c.of(four[0])).toBe('queued launcher');
    expect(c.v.verifier.launcher).toMatchObject({ answers: false, since: expect.stringMatching(/Z$/) });
    c.mac.world.now += FRESH_MS;
    await c.wait(1);
    c.restart('launcher');
    await c.wait(3);
    for (const x of four) expect(await c.of(x)).toBe('not-done no-launcher');
    expect([await c.of(a), c.mac.world.terminated, c.mac.world.running().length, c.v.verifier.launcher!.answers]).toEqual(['delivered', [], 1, true]);
  });

  it('case 32: also when the verifier itself was away, and not when it was the session that could not be told', async () => {
    const c = await new Chain().opened();
    c.wire.program = undefined;
    const s = await c.sign('stop');
    c.mac.world.now += FRESH_MS + 1000;
    c.restart('verifier');
    c.restart('launcher');
    await c.wait(1);
    expect(await c.of(s)).toBe('not-done too-late');
    expect(c.mac.world.running()).toHaveLength(1);
  });

  it('case 33: a pause is said to a session at work, at once, and again after that turn, and what came of it is told', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    claude.set('busy');
    const p = await c.sign('pause');
    await c.wait(1);
    claude.absorb();
    await c.wait(1);
    expect([await c.of(p), claude.status, c.got(p)]).toEqual(['delivered merged', 'busy', 1]);
    claude.finish('做了');
    await c.wait(1);
    expect([await c.of(p), c.got(p)]).toEqual(['delivered', 2]);
    claude.finish();
    await c.wait(1);
    expect([await c.of(p), c.got(p)]).toEqual(['done', 2]);
  });

  it('cases 34 and 35: one in whose turn the session says nothing is said once more and then over, and so is one that the other took the place of', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, { answers } = claude;
    claude.answers = () => undefined;
    const p = await c.sign('pause');
    await c.wait(1);
    claude.finish();
    await c.wait(12);
    expect([await c.of(p), c.got(p)]).toEqual(['delivered', 2]);
    claude.finish();
    await c.wait(12);
    expect([await c.of(p), c.got(p)]).toEqual(['no-report', 2]);
    claude.answers = answers;
    const r = await c.sign('resume');
    await c.wait(1);
    const q = await c.sign('pause');
    await c.wait(2);
    expect([await c.of(r), c.v.verifier.launcher!.paused]).toEqual(['done', [TASK]]);
    const u = await c.sign('resume');
    await c.wait(2);
    expect([await c.of(q), c.v.verifier.launcher!.paused]).toEqual(['no-report superseded', []]);
    claude.absorb();
    await c.wait(1);
    expect(await c.of(u)).toBe('delivered merged');
  });

  it('a pause does not wait for the ledger, but is not said to a task that it knows to be over', async () => {
    const c = await new Chain().opened();
    c.v.ledger.down = true;
    const p = await c.sign('pause');
    await c.wait(2);
    expect(await c.of(p)).toBe('delivered');
    c.v.ledger.down = false;
    c.mac.world.last.finish('做了');
    c.says({ state: 'complete' });
    const q = await c.sign('pause');
    await c.wait(1);
    expect(await c.of(q)).toBe('not-done premise');
    // One of which no plan knows has its session all the same.
    c.says({ state: 'none' });
    const r = await c.sign('pause');
    await c.wait(2);
    expect(await c.of(r)).toBe('delivered');
  });

  it('does not tell the launcher of a state of a task that it does not know: a stop still gets there', async () => {
    const c = await new Chain().opened();
    c.says({ state: 'parked' as TaskNow['state'] });
    await c.wait(20);
    c.mac.world.last.set('busy');
    const s = await c.sign('stop');
    await c.wait(3);
    expect([await c.of(s), c.mac.world.running()]).toEqual(['done', []]);
  });

  it('is void here, its passkey revoked before it was handed over, and the ledger is not asked', async () => {
    const c = await new Chain().opened();
    c.wire.program = undefined;
    const s = await c.sign('stop');
    revokeKey(c);
    c.v.ledger.down = true;
    await c.wait(1);
    expect(await c.of(s)).toBe('voided key-revoked');
    c.restart('launcher');
    await c.wait(1);
    expect(c.mac.world.running()).toHaveLength(1);
  });
});

describe('what is taken', () => {
  it('case 37: each kind knows when it is to be sent; those that nobody carries out yet are not taken, nor a dispatch with a level or an admission', async () => {
    expect(['message', 'handoff', 'answer', 'permission', 'pause', 'stop'].map(k => WHEN[k])).toEqual(['soon', 'soon', 'now', 'now', 'now', 'process']);
    const c = await new Chain().opened(), session = c.mac.world.last.name;
    const others: [string, Partial<Command>][] = [
      ['permission', { target: { session, request: 'abcde' }, body: { decision: 'allow' }, object: '1'.repeat(64) }],
      ['release', { target: { command: 'cmd-20270115T083000Z-00000000' }, object: '1'.repeat(64) }], ['set', { target: { project: 'koine' }, body: { level: 'P1', weight: 1 } }],
      ['dispatch', { body: { workspace: 'shared', level: 'P0' } }], ['dispatch', { body: { workspace: 'shared', admission: 'override' } }],
    ];
    for (const [kind, more] of others) expect(await c.sign(kind, more), kind).toMatchObject({ status: 'refused', reason: 'not-enabled' });
    expect(c.wire.given).toHaveLength(1);
  });

  it('case 38: an advance from before there was a launcher is not carried out, and is to be signed again; it can be taken back in the ledger', async () => {
    const v = new Rig(), old = await v.command({ at: '2027-01-15T08:30:10Z' });
    expect(await v.send(old)).toMatchObject({ status: 'accepted' });
    const c = new Chain({ v, long: false });
    c.says({ step: { kind: 'close' } });
    await c.wait(1);
    const [r] = (await v.verifier.reports()) as Report[];
    expect(r).toMatchObject({ status: 'accepted', stage: { at: 'not-done', reason: 'before-launcher' } });
    // By the clocks of two devices, up to half a minute after it.
    expect(await c.of(await c.sign('advance'))).toBe('queued');
    await c.wait(1);
    expect(v.lines('nonces').filter(l => l.launcher)).toHaveLength(1);
    expect((await c.withdraw(old)).status).toBe('accepted');
    await c.wait(30);
    const b = await c.sign('advance');
    await c.wait(1);
    expect(await c.of(b)).not.toContain('before-launcher');
    c.restart('verifier');
    expect(v.lines('nonces').filter(l => l.launcher)).toHaveLength(1);
  });

  it('case 38: nor one that came while the config named no launcher for a time', async () => {
    const c = await new Chain().opened();
    c.v.launcher = undefined;
    c.restart('verifier');
    const a = await c.sign('advance');
    expect(a).not.toHaveProperty('stage');
    await c.v.verifier.tick();
    c.v.launcher = c.wire;
    c.restart('verifier');
    await c.wait(2);
    expect([await c.of(a), c.got(a)]).toEqual(['not-done before-launcher', 0]);
    const b = await c.sign('advance');
    await c.wait(2);
    expect(await c.of(b)).toBe('delivered');
  });

  it('case 39: when the config names no launcher any more, what waited is not its any more, also when it names one again; what it had goes on', async () => {
    const c = await new Chain().opened(), T00 = 'koine/0.4/A02/T00', told = async () => {
      const reports = (await c.v.verifier.reports()) as Report[];
      for (const r of reports) await c.v.verifier.delivered(r);
      return reports.map(({ number: _, ...r }) => r);
    };
    c.mac.world.last.set('busy');
    c.v.ledger.cannot = 'main-old';
    const b = await c.sign('dispatch', { target: { task: 'koine/0.4/A03/T00' }, brief: 'koine/0.4/A03/T00：开工\n' });
    await c.wait(1);
    c.v.ledger.cannot = undefined;
    const a = await c.sign('advance', act('plan-change'));
    c.says({ step: { kind: 'start' } }, T00);
    const d = await c.sign('dispatch', { target: { task: T00 }, brief: `${T00}：开工\n` });
    c.wire.cut = op => (op === 'do' ? 'after' : undefined);
    await c.carry();
    c.wire.cut = () => undefined;
    expect([await c.of(b), await c.of(a), await c.of(d)]).toEqual(['queued main-old', 'queued busy', 'given']);
    await told();

    const marks = () => c.v.lines('nonces').filter(l => 'launcher' in l).map(l => l.launcher);
    c.v.launcher = undefined;
    c.restart('verifier');
    // The site is told of the two as if there had never been one, once; of the other it knows how far it was.
    expect(await told()).toEqual([b, a].map(({ digest }) => ({ digest, status: 'accepted' })));
    expect([await told(), await c.of(d), marks()]).toEqual([[], 'given', [true, false]]);
    // That one can not be taken back now: nobody asks the launcher whether it has it.
    expect((await c.withdraw(d.command)).status).toBe('waiting');
    c.restart('verifier');
    c.mac.world.last.finish();
    c.mac.wait(3600);
    c.says({ step: { kind: 'start' } }, 'koine/0.4/A03/T00');
    c.v.launcher = c.wire;
    c.restart('verifier');
    await c.wait(3);
    expect([await c.of(a), await c.of(b), await c.of(d), c.got(a), c.got(b), c.got(d), marks()]).toEqual(['not-done before-launcher removed', 'not-done before-launcher removed', 'delivered', 0, 0, 1, [true, false]]);
  });

  it('tells the site once how a command stands, also of one that came back and was then taken back, and of one that is over when there is no launcher any more', async () => {
    const c = await new Chain().opened(), told = async () => {
      const reports = (await c.v.verifier.reports()) as Report[];
      for (const r of reports) await c.v.verifier.delivered(r);
      return reports.map(r => [r.status, r.stage?.at]);
    };
    c.mac.world.fuse = { left: 2, when: 'before' };
    const a = await c.sign('advance');
    await c.carry();
    c.mac.world.fuse = undefined;
    c.restart('launcher');
    c.mac.world.last.set('busy');
    await c.wait(1);
    expect(await c.of(a)).toBe('queued busy');
    await c.withdraw(a.command);
    expect((await told()).slice(-2)).toEqual([['withdrawn', undefined], ['accepted', undefined]]);
    expect(await told()).toEqual([]);
    const b = await c.sign('advance');
    c.mac.world.last.finish();
    await c.wait(2);
    c.mac.world.last.finish('做了');
    await c.wait(1);
    c.v.launcher = undefined;
    c.restart('verifier');
    expect([await c.of(b), await told(), await told()]).toEqual(['done', [['accepted', 'done']], []]);
  });

  it('gives the site no more sessions than that takes: those that are open, and of the others the ones that were spoken to last', async () => {
    const c = await new Chain().opened(), { sessions } = c.mac.launcher.roster, [open] = sessions;
    const { run: _, ...stopped } = open, id = (i: number) => `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`;
    sessions.unshift(...Array.from({ length: 60 }, (_, i) => ({ ...stopped, id: id(i), task: 'koine/0.4/A01/T00' })));
    for (const i of [7, 3]) c.mac.launcher.journal.write({ what: 'received', digest: `${i}`.repeat(64), number: `cmd-${i}`, kind: 'advance', signed: '2027-01-15T08:30:00Z', session: id(i) });
    await c.wait(1);
    const said = c.v.verifier.launcher!.sessions;
    expect([said.length, said.slice(0, 3).map(s => s.session)]).toEqual([50, [open.id.slice(0, 8), id(3).slice(0, 8), id(7).slice(0, 8)]]);
  });

  it('then those that are put away, the last first', async () => {
    const c = await new Chain().opened(), { sessions } = c.mac.launcher.roster, [open] = sessions, { run: _, ...stopped } = open;
    const id = (i: number) => `0000000${i}-0000-4000-8000-000000000000`;
    sessions.unshift(...[[1, '2027-01-15T08:31:00Z'], [2, undefined], [3, '2027-01-15T08:33:00Z'], [4, '2027-01-15T08:32:00Z']].map(([i, archived]) => ({ ...stopped, id: id(i as number), task: 'koine/0.4/A01/T00', archived: archived as string | undefined })));
    await c.wait(1);
    expect(c.v.verifier.launcher!.sessions.map(s => s.session)).toEqual([open.id.slice(0, 8), ...[2, 3, 4, 1].map(i => id(i).slice(0, 8))]);
  });

  it('design row 40: the start of a task by an advance, as an older page signs it, is not carried out: no account was named', async () => {
    const c = new Chain();
    c.says({ step: { kind: 'start' } });
    const a = await c.sign('advance', { body: { action: 'start', basis: BASIS, agents: OPEN.agents, tiers: OPEN.tiers } });
    await c.wait(1);
    expect([await c.of(a), c.wire.given]).toEqual(['not-done no-account', []]);
  });

  it('case 39: with a launcher and no ledger it does not start; and with neither the new kinds are refused as before', async () => {
    const c = new Chain(), { v } = c;
    v.verifier.close();
    expect(() => new Verifier({ config: v.config, launcher: c.wire })).toThrow('there is a launcher and no ledger');
    const r = new Rig();
    for (const [kind, more] of [['dispatch', { account: 1, target: { task: TASK }, body: { workspace: 'shared' }, object: '1'.repeat(64) }], ['pause', { target: { task: TASK }, body: {} }], ['stop', { target: { session: '0a1b2c3d' }, body: {} }]] as [string, Partial<Command>][]) {
      const said = await r.send(await r.command({ kind, ...more }));
      expect(Object.keys(said).sort()).toEqual(['digest', 'number', 'reason', 'status']);
      expect(said).toMatchObject({ status: 'refused', reason: 'not-enabled' });
    }
  });

  it('case 40: one that came to nothing can be taken back in the ledger, which does not change what is said of it; or another is signed', async () => {
    const c = await new Chain().opened();
    c.says({ step: { kind: 'open-batch', batch: 3 } });
    const a = await c.sign('advance', { body: OPEN });
    await c.wait(1);
    expect(await c.of(a)).toBe('not-done premise');
    const b = await c.sign('advance', { body: { ...OPEN, batch: 3 } });
    expect(b.status).toBe('accepted');
    expect((await c.withdraw(a.command)).status).toBe('accepted');
    expect([await c.of(a), c.v.ledger.became.get(a.number)]).toEqual(['withdrawn not-done premise', 'withdrawn']);
    // One that was sent cannot be, and that is said so.
    await c.wait(2);
    expect(await c.withdraw(b.command)).toMatchObject({ status: 'refused', reason: 'already-started' });
  });

  it('case 40: a batch that is opened on one that was not sent uses it, and what is said of it stands', async () => {
    const c = await new Chain().opened();
    c.says({ step: { kind: 'open-batch', batch: 3 } });
    const a = await c.sign('advance', { body: OPEN });
    await c.wait(1);
    c.v.ledger.became.set(a.number, 'used');
    await c.v.verifier.tick();
    expect(await c.of(a)).toBe('handed not-done premise');
  });
});

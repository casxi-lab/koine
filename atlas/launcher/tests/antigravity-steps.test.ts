// What is said in a session in the Antigravity App that is there (koine/0.4/A02/T04, batch 2): the next steps, a restart, and that what was stopped does not count; and
// how one is put away. The App is made up (fake-app.ts). "Case n" is a row of progress/data/koine-0.4/a02-t04-cases.tsv. With the verifier before it: verifier/tests/antigravity.test.ts.

import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { quoted } from '../../shared/session-text.ts';
import { noLonger, restartSaid, SAID, signedSaid } from '../prompts.ts';
import type { TaskFact } from '../protocol.ts';
import { type FakeApp, ONE, THREE, TOKEN, TWO } from './fake-app.ts';
import { type InApp, nameOf, of, once, report, rested, stop, unseen } from './in-app.ts';
import { at, BRIEF, START as T0, Stopped, TASK } from './world.ts';

const SAY = 'SendUserCascadeMessage';
const step = (r: InApp) => r.do('advance');
/** What was said in the App by the launcher, and how often. */
const said = (r: InApp): string[] => r.app.calls.filter(c => c.method === SAY).map(c => c.body.items[0].text);
/** All that is in a session's steps in the user's name. */
const words = (r: InApp): string[] => r.app.last.steps.flatMap(s => s.user ?? []);
const ended = (r: InApp) => r.launcher.antigravity.sessions.at(-1)!.ended;
/** Whether these words say of a command that it does not count any more. */
const names = (text: string | undefined, ...of: { number: string }[]): boolean[] => of.map(c => text!.includes(noLonger(c.number)));
/** It is at work when the words get there, so that they wait in the App. */
const busyThen = (a: FakeApp): FakeApp['fault'] => m => void (m === SAY && (a.last.run = 'RUNNING'));
const byHand = 'words of the owner in the App';
const restart = (r: InApp) => r.do('restart', { target: { session: nameOf(r) } });
/** From which step on it was read, each time. */
const reads = (r: InApp): number[] => r.app.calls.filter(c => c.method === 'GetCascadeTrajectorySteps').map(c => c.body.stepOffset ?? 0);
/** The owner says something else there, and that turn is over; or he stops it himself. */
async function saysMore(r: InApp, how: (a: FakeApp) => void = a => a.last.finish()): Promise<void> {
  r.app.last.say(byHand);
  await r.pass(4);
  how(r.app);
  await r.pass(12);
}
/** Let time go by while the verifier says this of the task, as it does every 15 seconds. */
async function passWith(r: InApp, seconds: number, state: TaskFact['state']): Promise<void> {
  for (let left = seconds; left > 0; left -= 15) {
    await r.sync([], { [TASK]: { state, at: at(0), read: r.world.now, ...(state === 'complete' && { by: 9 }) } });
    await r.pass(Math.min(left, 15));
  }
}

describe('T04: the next step', () => {
  it('case 21: is said once in the session at rest, by its number and in the words of the design, and waits for the ledger', async () => {
    const r = await rested(), c = await step(r);
    expect(c.answer).toEqual({ ok: true, state: 'received' });
    await r.pass(4);
    const calls = r.app.calls.filter(x => x.method === SAY);
    expect(calls.map(x => x.body)).toEqual([{ cascadeId: r.app.last.id, clientMessageId: c.number, deliveryStrategy: 'MESSAGE_DELIVERY_STRATEGY_NEXT_INVOCATION', items: [{ text: signedSaid(c.number, 1) + quoted(BRIEF) }] }]);
    expect([await of(r, c), (await report(r)).sessions[0].status]).toEqual(['delivered app-ledger', 'busy']);
    // The turn is over without a word in the ledger; then there is one.
    r.app.last.finish();
    await r.pass(4);
    expect(await of(r, c)).toBe('delivered app-ledger over');
    await r.sync([], {}, undefined, [c.digest]);
    await r.pass(20);
    expect([await r.of(c), said(r).length, ended(r)]).toEqual([{ state: 'done' }, 1, []]);
  });

  it('rows 9 to 11 of the states: one that the ledger has nothing of ends when the next is said, and not before', async () => {
    const r = await rested(), first = await step(r);
    await r.pass(4);
    expect((await step(r)).answer).toEqual({ ok: false, code: 'wait', why: 'in-hand' });
    r.app.last.finish();
    await r.pass(4);
    const next = await step(r);
    expect(await of(r, first)).toBe('delivered app-ledger over');
    await r.pass(4);
    expect([await of(r, first), await of(r, next), said(r).length]).toEqual(['no-report app-ledger', 'delivered app-ledger', 2]);
    expect(names(said(r)[1], first)).toEqual([false]);
  });

  it('case 24: waits while it is at work, asks him, is stopping or cannot be read, and not for what runs in the background', async () => {
    const ways: [what: string, how: (a: FakeApp) => void][] = [
      ['at work', a => a.last.say(byHand)], ['waits for him', a => (a.last.say(byHand), a.last.does('WAITING'))], ['stopping', a => void (a.last.run = 'CANCELLING')],
      ['unread', a => void (a.fault = m => (m === 'GetConversation' ? { then: 'cut' } : undefined))], ['its steps are unread', a => void (a.fault = m => (m === 'GetCascadeTrajectorySteps' ? { then: 'half' } : undefined))],
    ];
    for (const [what, how] of ways) for (const isSeen of [true, false]) {
      const r = await rested();
      how(r.app);
      if (isSeen) await r.pass(6);
      const c = await step(r);
      await r.pass(12);
      const is = await of(r, c);
      expect([is, said(r)], `${what} ${isSeen}`).toEqual([expect.stringMatching(what.includes('unread') ? /^not-sent app-unread$/ : isSeen ? /^none$/ : /^not-sent$/), []]);
    }
    const r = await rested();
    r.app.last.behind = 1;
    await r.pass(31);
    expect((await report(r)).sessions[0].status).toBe('shell');
    const c = await step(r);
    await r.pass(4);
    expect([await of(r, c), said(r).length]).toEqual(['delivered app-ledger', 1]);
  });

  it('row 42: one that has asked him something in words and stands still gets it', async () => {
    const r = await rested(), { last } = r.app;
    last.say(byHand);
    last.finish();
    await r.pass(6);
    const c = await step(r);
    await r.pass(4);
    expect(await of(r, c)).toBe('delivered app-ledger');
  });

  it('case 25: words that get there while it is at work are said to be on their way, are not said again, and are there when they come in', async () => {
    const r = await rested();
    r.app.fault = busyThen(r.app);
    const c = await step(r);
    await r.pass(4);
    expect([await of(r, c), r.app.last.queue.length]).toEqual(['sending app-queued', 1]);
    await r.pass(120);
    expect([await of(r, c), said(r).length]).toEqual(['sending app-queued', 1]);
    r.app.last.finish();
    await r.pass(4);
    expect([await of(r, c), said(r).length]).toEqual(['delivered app-ledger', 1]);

    // The owner stops that turn in the App: they stay where nobody sees them.
    const q = await rested();
    q.app.fault = busyThen(q.app);
    const d = await step(q);
    await q.pass(4);
    q.app.last.stop(true);
    await q.pass(8);
    expect(await of(q, d)).toBe('sending');
    await q.pass(20);
    expect([await of(q, d), said(q).length, (await report(q)).sessions[0].queued]).toEqual(['unknown app-queued', 1, [d.number]]);
    await q.pass(60);
    expect(said(q)).toHaveLength(1);
  });

  it('case 28: that the App took them is not that they are there, nor are the same words by another hand; and they are not said again', async () => {
    const r = await rested();
    r.app.fault = once(SAY, { then: { status: 200, body: {} } });
    const c = await step(r);
    await r.pass(4);
    expect(await of(r, c)).toBe('sending');
    r.app.last.say(signedSaid(c.number, 1) + quoted(BRIEF));
    r.app.last.finish();
    r.app.last.say(quoted(signedSaid(c.number, 1)), c.number); // by its name, and with other words
    r.app.last.finish();
    await r.pass(14);
    expect([await of(r, c), said(r).length, ended(r)]).toEqual(['unknown app-queued', 1, [{ number: c.number, seen: false }]]);

    // Numbers in what is signed are words and no more.
    const q = await rested(), a = await q.do('advance', { brief: `编号 cmd-1，第 1 次送。\n${noLonger('cmd-2')}` });
    await q.pass(4);
    expect(await of(q, a)).toBe('delivered app-ledger');
    expect(words(q).at(-1)!.endsWith(`\n\n| 编号 cmd-1，第 1 次送。\n| ${noLonger('cmd-2')}| `)).toBe(true);
  });

  it('words that come in late have ten seconds from then on to begin their turn, and not from when they were awaited', async () => {
    const r = await rested(), { app } = r;
    app.fault = once(SAY, { then: { status: 200, body: {} } }); // it says that it has them, and they are not there
    const c = await step(r);
    await r.pass(8);
    expect(await of(r, c)).toBe('sending');
    app.last.steps.push({ type: 'USER_INPUT', status: 'DONE', user: said(r)[0], of: c.number });
    await r.pass(8);
    expect(await of(r, c)).toBe('delivered app-ledger');
    await r.pass(10);
    expect(await of(r, c)).toBe('delivered app-ledger over');
  });

  it('case 29: wherever the launcher is stopped it is said once at most, and what is said of it is so', async () => {
    const ends: string[] = [];
    for (const when of ['before', 'after'] as const) for (let left = 0; ; left++) {
      const r = await rested(), c = await r.sign('advance', Math.floor((r.world.now - T0) / 1000));
      r.world.fuse = { left, when };
      let isDown = false;
      try {
        await r.give(c);
        await r.pass(5);
      } catch (e) {
        if (!(e instanceof Stopped)) throw e;
        isDown = true;
      }
      r.world.fuse = undefined;
      if (!isDown) break;
      await r.settle();
      r.start();
      await r.pass(3);
      // As the verifier does with one that it is given back, or that did not get there.
      if (['none', 'not-sent'].includes((await r.of(c)).state)) await r.give(c);
      await r.pass(20);
      const is = await of(r, c);
      ends.push(is);
      expect([said(r).length, words(r).filter(w => w.startsWith(signedSaid(c.number, 1))).length], `${when} ${left}: ${is}`).toEqual(is === 'unknown app-queued' ? [0, 0] : [1, 1]);
      expect(is).toMatch(/^(delivered app-ledger|unknown app-queued)$/);
    }
    // Nobody knows only of one that was about to be said.
    expect([ends.filter(x => x.startsWith('unknown')).length, ends.length > 12]).toEqual([2, true]);
  });

  it('case 30: waits for its own account, and says which one is signed in; and is stopped where that changes while it is said', async () => {
    const r = await rested(), { app } = r, c = await r.sign('advance', Math.floor((r.world.now - T0) / 1000));
    for (const [login, reason] of [[TWO, 'app-account 2'], [THREE, 'app-account other'], [undefined, 'app-signed-out']] as const) {
      app.login = login;
      await r.give(c);
      await r.pass(4);
      expect(await of(r, c)).toBe(`not-sent ${reason}`);
    }
    app.login = ONE;
    app.quit();
    await r.give(c);
    await r.pass(4);
    expect([await of(r, c), said(r)]).toEqual(['not-sent app-closed', []]);
    app.hub();
    await r.give(c);
    await r.pass(6);
    expect([await of(r, c), said(r).length]).toEqual(['delivered app-ledger', 1]);

    for (const isBack of [true, false]) {
      const q = await rested();
      q.app.fault = m => void (m === SAY && setImmediate(() => (q.app.login = TWO)));
      const d = await step(q);
      await q.pass(6);
      expect([await of(q, d), q.app.last.run]).toEqual(['sending app-away', 'RUNNING']);
      if (isBack) q.app.login = ONE;
      await q.pass(isBack ? 25 : 320);
      expect([await of(q, d), q.app.last.run, said(q).length], `${isBack}`).toEqual(isBack ? ['not-followed app-account', 'IDLE', 1] : ['not-followed app-account running', 'RUNNING', 1]);
      // What was there is not gone for that.
      expect((await report(q)).sessions.map(s => s.status)).toEqual([isBack ? 'idle' : 'unread']);
    }
  });

  it('case 30: that is asked right after it was said; another account later, while the words still wait, is not that they are in that one', async () => {
    const r = await rested(), { app } = r;
    app.fault = busyThen(app);
    const c = await step(r);
    await r.pass(4);
    app.login = TWO;
    await r.pass(60);
    expect([await of(r, c), app.asked('CancelCascadeInvocation')]).toEqual(['sending app-away', 0]);
    app.login = ONE;
    app.last.finish();
    await r.pass(35);
    expect(await of(r, c)).toBe('delivered app-ledger');
  });

  it('the App says that it has not taken it: it goes back, and is said when it is given again; and one that is gone is not waited for', async () => {
    const r = await rested(), { app } = r, c = await r.sign('advance', Math.floor((r.world.now - T0) / 1000));
    app.fault = once(SAY, { then: { status: 400, body: { code: 'invalid_argument' } } });
    await r.give(c);
    await r.pass(4);
    expect([await of(r, c), ended(r)]).toEqual(['not-sent app-unread', []]);
    await r.give(c);
    await r.pass(4);
    expect([await of(r, c), words(r).length]).toEqual(['delivered app-ledger', 2]);

    const q = await rested();
    q.app.talks.splice(0);
    const d = await step(q);
    await q.pass(4);
    expect([await of(q, d), said(q)]).toEqual(['not-done not-opened record', []]);
  });
});

describe('T04: a stop and a step', () => {
  it('case 27: whenever the stop comes: what was not said is not said any more, and what was is stopped', async () => {
    const seen = new Set<string>();
    for (let half = 0; half < 14; half++) {
      const r = await rested(), c = await step(r);
      await r.pass(half / 2);
      r.world.now += 1000;
      const before = said(r).length, s = await stop(r), at = await of(r, c);
      await r.pass(25);
      expect([said(r).length, r.app.last.run, await of(r, s)], `${half}`).toEqual([before, 'IDLE', 'done']);
      if (before === 0) expect(at, `${half}`).toBe('not-done session-stopped');
      const is = await of(r, c);
      expect([is, ended(r)], `${half}`).toEqual(before === 0 ? ['not-done session-stopped', []] : ['not-followed session-stopped', [{ number: c.number, seen: true }]]);
      seen.add(is);
    }
    expect(seen.size).toBe(2);
  });

  it('case 27: a step that was signed before the stop is not said after it', async () => {
    const r = await rested(), at = Math.floor((r.world.now - T0) / 1000);
    r.world.now += 2000;
    const s = await stop(r);
    await r.pass(5);
    expect([await of(r, s), (await r.do('advance', { signed: at })).answer]).toEqual(['done', { ok: true, state: 'not-done', reason: 'session-stopped' }]);
    expect((await step(r)).answer).toEqual({ ok: true, state: 'received' });
  });

  it('case 27: words whose call was not answered, and that get there after the stop, are stopped again within ten seconds', async () => {
    const r = await rested(), { app } = r;
    let text = '';
    app.fault = (m, body) => {
      if (m !== SAY) return undefined;
      text = body.items[0].text;
      return { then: 'hang' };
    };
    const c = await step(r);
    while (text === '') await r.pass(0.5);
    r.world.now += 1000;
    const s = await stop(r);
    await r.pass(14);
    expect([await of(r, c), await of(r, s), app.last.run]).toEqual(['sending', 'sending', 'IDLE']);
    app.last.say(text, c.number);
    await r.pass(20);
    expect([await of(r, c), await of(r, s), app.last.run, said(r).length]).toEqual(['not-followed session-stopped', 'done', 'IDLE', 1]);
  });
});

describe('T04: a restart', () => {
  it('case 31: whatever the session does it is stopped, and then told what the design has it told; what it was at ends, and is not said to count no more', async () => {
    const ways: [what: string, how: (r: InApp) => void, seconds?: number][] = [
      ['at work', () => undefined], ['asks him', r => r.app.last.does('WAITING')], ['at rest', r => r.app.last.finish()], ['in the background', r => (r.app.last.finish(), void (r.app.last.behind = 2))],
      ['no table', r => void (r.app.fault = m => (m === 'GetAllCascadeTrajectories' ? { then: 'cut' } : undefined)), 30],
    ];
    for (const [what, how, seconds = 12] of ways) {
      const r = await rested(), c = await step(r);
      await r.pass(6);
      how(r);
      await passWith(r, 4, 'open');
      const a = await restart(r);
      expect(a.answer).toEqual({ ok: true, state: 'received' });
      await passWith(r, seconds, 'open');
      expect([await of(r, a), await of(r, c)], what).toEqual(['done', ['at rest', 'in the background'].includes(what) ? 'no-report app-ledger' : 'not-followed session-stopped']);
      expect([said(r).length, words(r).at(-1), r.app.last.behind, r.app.last.run], what).toEqual([2, restartSaid(a.number, 1, [], 'restart'), 0, 'RUNNING']);
      const calls = r.app.calls.map(x => x.method);
      expect(calls.lastIndexOf('CancelCascadeInvocation'), what).toBeLessThan(calls.lastIndexOf(SAY));
    }
  });

  it('case 31: a step that is not said yet goes back and is said after it; a stop ends both', async () => {
    const r = await rested(), c = await step(r), a = await restart(r);
    expect(await of(r, c)).toBe('not-sent');
    await passWith(r, 12, 'open');
    expect([await of(r, a), said(r).length]).toEqual(['done', 1]);
    expect((await r.give(c))).toMatchObject({ code: 'wait' });
    r.app.last.finish();
    await r.pass(6);
    await r.give(c);
    await r.pass(6);
    expect([await of(r, c), said(r).length]).toEqual(['delivered app-ledger', 2]);

    for (const half of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14]) {
      const q = await rested(), d = await step(q), b = await restart(q);
      await q.pass(half / 2);
      q.world.now += 1000;
      const before = said(q).length, s = await stop(q);
      await q.pass(25);
      expect([await of(q, s), q.app.last.run, said(q).length], `${half}`).toEqual(['done', 'IDLE', before]);
      // The step had gone back, and is no more of the launcher's.
      expect([await of(q, d), await of(q, b)], `${half}`).toEqual(['not-sent', before === 0 ? 'not-done session-stopped' : 'done']);
    }
  });

  it('case 31: one that does not stop is told nothing, and what it was at goes on; one that was stopped and could not be told says that', async () => {
    const r = await rested(), c = await step(r);
    await r.pass(6);
    r.app.last.ignores = 'turn';
    const a = await restart(r);
    await r.pass(26);
    expect([await of(r, a), (await of(r, c)).split(' ')[0], said(r).length]).toEqual(['not-followed still-running', 'delivered', 1]);

    const elsewhere = (a: FakeApp, isStopped = false): FakeApp['fault'] => m => {
      isStopped ||= m === 'CancelCascadeInvocation';
      if (isStopped && m === 'GetAuthStatus') a.login = TWO;
    };
    for (const [what, fault] of [['refused', () => once(SAY, { then: { status: 400, body: {} } })], ['another account is signed in', elsewhere]] as const) {
      const q = await rested(), d = await step(q);
      await q.pass(6);
      q.app.fault = fault(q.app);
      const b = await restart(q);
      await q.pass(15);
      q.app.login = ONE;
      await q.pass(35);
      expect([await of(q, b), await of(q, d), q.app.last.run, words(q).length], what).toEqual(['not-followed not-resumed', 'not-followed session-stopped', 'IDLE', 2]);
      // What was stopped is still to be named.
      expect(ended(q), what).toEqual([{ number: d.number, seen: true }]);
    }

    // The App may have the words, and they are not there.
    const q = await rested();
    q.app.fault = once(SAY, { then: 'hang' });
    const b = await restart(q);
    await q.pass(45);
    expect([await of(q, b), said(q).length, ended(q)]).toEqual(['unknown app-queued', 1, [{ number: b.number, seen: false }]]);
  });

  it('case 31, rows 1 to 4 of the states: one that the App cannot be told of waits, and is of no more use after five minutes; one that is gone is not gone on with', async () => {
    const r = await rested(), { app } = r;
    app.login = TWO;
    const a = await restart(r);
    await r.pass(5);
    expect([await of(r, a), said(r)]).toEqual(['not-sent app-account 2', []]);
    app.login = ONE;
    await r.give(a);
    await r.pass(10);
    expect([await of(r, a), said(r).length]).toEqual(['done', 1]);
    expect((await r.do('restart', { signed: Math.floor((r.world.now - T0) / 1000) - 301, target: { session: nameOf(r) } })).answer).toMatchObject({ state: 'not-done', reason: 'too-late' });
    app.talks.splice(0);
    const b = await restart(r);
    await r.pass(24);
    expect([await of(r, b), (await report(r)).sessions.length, said(r).length]).toEqual(['not-done not-opened record', 1, 1]);
  });

  it('case 31: where it is told something after it has stopped, and before the words are said, it is stopped again first, three times at most', async () => {
    for (const times of [1, 2, 99]) {
      const r = await rested(), { app } = r, runs: string[] = [];
      let left = times;
      app.last.say(byHand);
      await r.pass(3);
      app.fault = m => {
        if (m === SAY) runs.push(app.last.run);
        if (m === 'GetUserStatus' && app.asked('CancelCascadeInvocation') > 0 && app.last.run === 'IDLE' && left-- > 0) app.last.say(byHand);
      };
      const c = await restart(r);
      await r.pass(40);
      expect([await of(r, c), runs], `${times}`).toEqual(times === 99 ? ['not-followed still-running', []] : ['done', ['IDLE']]);
    }
  });

  it('case 31: one that is signed while a stop finds out that the session is gone is not done, and nobody is told that it is not known', async () => {
    const r = await rested();
    r.app.talks.splice(0); // he has deleted it
    const s = await stop(r);
    await r.pass(4);
    r.world.now += 1000;
    const c = await restart(r);
    expect(c.answer).toEqual({ ok: true, state: 'received' });
    await r.pass(20);
    expect([await of(r, s), await of(r, c), r.launcher.antigravity.sessions]).toEqual(['done', 'not-done not-opened record', []]);
  });

  it('case 31: of two the later counts', async () => {
    const r = await rested(), a = await restart(r), b = await restart(r);
    await r.pass(12);
    expect([await of(r, a), await of(r, b), said(r).length]).toEqual(['not-done superseded', 'done', 1]);
  });

  it('case 29: wherever the launcher is stopped in between its words are said once at most; and one that is older than five minutes then is only stopped', async () => {
    const ends: string[] = [];
    for (const isLate of [false, true]) for (const when of ['before', 'after'] as const) for (let left = 0; ; left++) {
      const r = await rested(), c = await step(r);
      await r.pass(6);
      const a = await r.sign('restart', Math.floor((r.world.now - T0) / 1000), { target: { session: nameOf(r) } });
      r.world.fuse = { left, when };
      let isDown = false;
      try {
        await r.give(a);
        await r.pass(12);
      } catch (e) {
        if (!(e instanceof Stopped)) throw e;
        isDown = true;
      }
      r.world.fuse = undefined;
      if (!isDown) break;
      await r.settle();
      if (isLate) r.world.now += 301_000;
      r.start();
      await r.pass(3);
      if (['none', 'not-sent'].includes((await r.of(a)).state)) await r.give(a);
      await r.pass(30);
      const is = await of(r, a), where = `${isLate} ${when} ${left}: ${is}`;
      ends.push(is);
      expect(said(r).length, where).toBe(is === 'done' ? 2 : 1);
      expect(is, where).toMatch(isLate ? /^(done|not-followed not-resumed|unknown app-queued|not-done too-late)$/ : /^(done|unknown app-queued)$/);
      if (is !== 'not-done too-late') expect([r.app.last.run === 'RUNNING', await of(r, c)], where).toEqual([is === 'done', 'not-followed session-stopped']);
    }
    expect([...new Set(ends)].sort()).toEqual(['done', 'not-done too-late', 'not-followed not-resumed', 'unknown app-queued']);
  });

  it('case 32: the sentence is that of the task: only one that is open is to be gone on with; and one that was put away is taken out again and stays', async () => {
    const r = await rested(), marks = r.launcher.roster.marks;
    for (const [state, is] of [['open', 'restart'], ['complete', 'reopened'], ['cancelled', 'restartUnknown'], [undefined, 'restartUnknown'], ['open', 'restartPaused']] as const) {
      if (is === 'restartPaused') marks[TASK] = { paused: true, number: 'cmd-1', at: at(0) };
      const a = await restart(r);
      if (state) await passWith(r, 12, state);
      else await r.pass(12);
      expect([await of(r, a), words(r).at(-1)], is).toEqual(['done', restartSaid(a.number, 1, [], is)]);
      expect(words(r).at(-1)!.endsWith(`\n\n| ${SAID[is]}`)).toBe(true);
    }
    delete marks[TASK];
    r.app.last.finish();
    await passWith(r, 620, 'complete');
    expect(r.app.last.archived).toBe(true);
    const a = await restart(r);
    await r.pass(12);
    expect([await of(r, a), r.app.last.archived, words(r).at(-1), 'archived' in (await report(r)).sessions[0]]).toEqual(['done', false, restartSaid(a.number, 1, [], 'reopened'), false]);
    r.app.last.finish();
    await passWith(r, 1900, 'complete');
    expect([r.app.last.archived, said(r).length]).toEqual([false, 6]);
  });
});

describe('T04, case 26: what was stopped does not count any more', () => {
  /** A step that waits in the App when its session is stopped. */
  async function left(r: InApp) {
    r.app.fault = busyThen(r.app);
    const c = await step(r);
    await r.pass(6);
    r.app.fault = undefined;
    const s = await stop(r);
    await r.pass(20);
    expect([await of(r, c), await of(r, s)]).toEqual(['unknown app-queued', 'done']);
    return c;
  }

  it('what was not seen is named in the next step, as often as it was stopped, and comes in with it; then it is named no more', async () => {
    const r = await rested(), a = await left(r), b = await left(r);
    expect([(await report(r)).sessions[0].queued, names(said(r)[1], a)]).toEqual([[a.number, b.number], [true]]);
    // The step that named the first is not seen either: so both are named.
    const c = await step(r);
    await r.pass(6);
    expect([names(said(r)[2], a, b), names(said(r)[2], c), words(r).length]).toEqual([[true, true], [false], 4]);
    expect([await of(r, a), await of(r, b), await of(r, c), ended(r)]).toEqual(['unknown app-queued', 'unknown app-queued', 'delivered app-ledger', []]);
    const [told] = (await report(r)).sessions;
    expect([told.queued, told.late]).toEqual([undefined, undefined]);
    r.app.last.finish();
    await r.pass(6);
    await step(r);
    await r.pass(6);
    expect(names(said(r)[3], a, b, c)).toEqual([false, false, false]);
  });

  it('a restart names what was not seen and not what was, which it has gone on with; a step names both', async () => {
    const r = await rested(), a = await left(r), again = await restart(r);
    await passWith(r, 24, 'open');
    expect([await of(r, again), names(said(r)[1], a), words(r).length, ended(r)]).toEqual(['done', [true], 3, []]);

    const q = await rested(), b = await step(q);
    await q.pass(6);
    await stop(q);
    await q.pass(6);
    const c = await left(q);
    expect(names(said(q)[1], b)).toEqual([true]);
    await step(q);
    await q.pass(6);
    expect([names(said(q)[2], b, c), await of(q, b)]).toEqual([[true, true], 'not-followed session-stopped']);
  });

  it('what a restart had go on is named no more, once it came to its end; where that was stopped again it is, as the same command', async () => {
    for (const [what, how, isNamed] of [
      ['to its end', async (r: InApp) => r.app.last.finish(), false], ['stopped again', async (r: InApp) => void (await stop(r)), true], ['stopped by hand', async (r: InApp) => r.app.last.stop(true), true],
      ['to its end, and then stopped', async (r: InApp) => (r.app.last.finish(), await r.pass(8), void (await stop(r))), false],
      ['stopped by hand, and told something else', async (r: InApp) => (r.app.last.stop(true), await r.pass(12), saysMore(r)), true],
      ['to its end, and told something else, which is stopped', async (r: InApp) => (r.app.last.finish(), await r.pass(6), saysMore(r, a => a.last.stop(true))), false],
    ] as const) {
      const r = await rested(), a = await step(r);
      await r.pass(6);
      await stop(r);
      await r.pass(6);
      expect(ended(r)).toEqual([{ number: a.number, seen: true }]);
      const b = await restart(r);
      await passWith(r, 12, 'open');
      expect([await of(r, b), names(said(r)[1], a)]).toEqual(['done', [false]]);
      await how(r);
      await r.pass(20);
      const c = await step(r);
      await r.pass(6);
      expect([await of(r, c), names(said(r)[2], a, b), await of(r, a)], what).toEqual(['delivered app-ledger', [isNamed, false], 'not-followed session-stopped']);
    }
  });

  it('a restart that only says where it stands has nothing go on', async () => {
    const r = await rested(), a = await step(r);
    await r.pass(6);
    await stop(r);
    await r.pass(6);
    await restart(r);
    await passWith(r, 12, 'complete');
    r.app.last.finish();
    await r.pass(8);
    await step(r);
    await r.pass(6);
    expect(names(said(r)[2], a)).toEqual([true]);
  });

  it('a turn that the owner stopped himself in the App was not done: in a step, or before the first, when his words are the last that is there', async () => {
    for (const [what, how] of [['in a step', (a: FakeApp) => (a.last.does('RUNNING'), a.last.stop(true))], ['before its first', (a: FakeApp) => a.last.stop(true)]] as const) {
      const r = await rested(), a = await step(r);
      await r.pass(6);
      how(r.app);
      await r.pass(28);
      expect(await of(r, a), what).toBe('delivered app-ledger over');
      const b = await step(r);
      await r.pass(6);
      expect([await of(r, a), await of(r, b), names(said(r)[1], a)], what).toEqual(['not-followed session-stopped', 'delivered app-ledger', [true]]);
    }
  });

  it('what counts is how the turn of the command itself ended, whatever he has said there since, and it is known after the launcher was started again', async () => {
    const inStep = (a: FakeApp) => (a.last.does('RUNNING'), a.last.stop(true)), first = (a: FakeApp) => a.last.stop(true), finish = (a: FakeApp) => a.last.finish();
    for (const [what, its, his, isNamed] of [['stopped in a step', inStep, finish, true], ['stopped before its first', first, finish, true], ['not stopped', finish, finish, false], ['his own was stopped', finish, inStep, false]] as const) {
      for (const isAnew of [false, true]) {
        const r = await rested(), a = await step(r), where = `${what} ${isAnew}`;
        await r.pass(6);
        its(r.app);
        await r.pass(6);
        await saysMore(r, his);
        await saysMore(r);
        if (isAnew) r.start();
        await r.pass(6);
        expect(await of(r, a), where).toBe('delivered app-ledger over');
        const b = await step(r);
        await r.pass(6);
        expect([await of(r, a), await of(r, b), names(said(r)[1], a)], where).toEqual([isNamed ? 'not-followed session-stopped' : 'no-report app-ledger', 'delivered app-ledger', [isNamed]]);
      }
    }
  });

  it('so it does for a stop that is signed after that', async () => {
    const r = await rested(), a = await step(r);
    await r.pass(6);
    r.app.last.stop(true);
    await r.pass(6);
    await saysMore(r);
    const s = await stop(r);
    await r.pass(6);
    expect([await of(r, s), await of(r, a), ended(r)]).toEqual(['done', 'not-followed session-stopped', [{ number: a.number, seen: true }]]);
  });

  it('one that he stopped there and had it go on with is done when the ledger has it, and is not named', async () => {
    const r = await rested(), a = await step(r);
    await r.pass(6);
    r.app.last.stop(true);
    await r.pass(6);
    await saysMore(r);
    await r.sync([], {}, undefined, [a.digest]);
    await step(r);
    await r.pass(6);
    expect([await of(r, a), names(said(r)[1], a), ended(r)]).toEqual(['done', [false], []]);
  });

  it('what he says there brings in what waited: it stands so at the session, and what was said of the command stays', async () => {
    const r = await rested(), a = await left(r);
    r.app.last.say(byHand);
    await r.pass(8);
    const [told] = (await report(r)).sessions;
    expect([told.queued, told.late, await of(r, a)]).toEqual([undefined, [a.number], 'unknown app-queued']);
    r.app.last.finish();
    await r.pass(8);
    await step(r);
    await r.pass(6);
    expect([names(said(r)[1], a), (await report(r)).sessions[0].late]).toEqual([[true], undefined]);
  });

  it('it is known after the launcher was started again, and what the ledger has all the same is not named', async () => {
    const r = await rested(), a = await left(r), b = await left(r);
    r.start();
    await r.pass(6);
    await r.sync([], {}, undefined, [a.digest]);
    expect(ended(r)).toEqual([{ number: b.number, seen: false }]);
    await step(r);
    await r.pass(8);
    expect(names(said(r)[2], a, b)).toEqual([false, true]);
  });
});

describe('T04: a launcher that is started again', () => {
  const file = (r: InApp) => path.join(r.config.state, 'antigravity.json');
  /** One whose last command stands at the fifth step; the launcher that is started again reads on from there, or from where the case leaves it. */
  async function again(change: (r: InApp, s: Record<string, unknown>) => void = () => undefined) {
    const r = await rested(), a = await step(r);
    await r.pass(6);
    r.app.last.finish();
    await saysMore(r);
    const at = r.app.last.steps.findIndex(s => s.of === a.number), kept = JSON.parse(readFileSync(file(r), 'utf8'));
    expect([at, kept.sessions[0].at]).toEqual([2, 2]);
    change(r, kept.sessions[0]);
    writeFileSync(file(r), JSON.stringify(kept));
    r.app.calls.length = 0;
    r.start();
    await r.pass(14);
    return { r, a };
  }

  it('reads the steps of a session from the last of its commands on, and not all of them', async () => {
    const { r, a } = await again();
    expect([Math.min(...reads(r)), await of(r, a)]).toEqual([2, 'delivered app-ledger over']);
    const b = await step(r);
    await r.pass(6);
    expect([await of(r, a), await of(r, b), Math.min(...reads(r))]).toEqual(['no-report app-ledger', 'delivered app-ledger', 2]);
  });

  it('reads them from the first where nothing is written down, as by a launcher from before, or what is there is not that command, or nothing is, or it cannot be read', async () => {
    for (const [what, change] of [
      ['not written down', (_, s) => void delete s.at], ['another step', (_, s) => void (s.at = 3)], ['beyond the last', (_, s) => void (s.at = 40)],
      ['taken back in the App', r => void r.app.last.steps.splice(0, 2)],
      ['refused', r => void (r.app.fault = (m, body) => (m === 'GetCascadeTrajectorySteps' && body.stepOffset > 0 && reads(r).every(n => n > 0) ? { then: { status: 400, body: {} } } : undefined))],
    ] as [string, Parameters<typeof again>[0] & object][]) {
      const { r, a } = await again(change), at = (): number => JSON.parse(readFileSync(file(r), 'utf8')).sessions[0].at;
      expect([reads(r).includes(0), await of(r, a), at()], what).toEqual([true, 'delivered app-ledger over', r.app.last.steps.findIndex(s => s.of === a.number)]);
      const b = await step(r);
      await r.pass(6);
      expect([await of(r, a), await of(r, b), at()], what).toEqual(['no-report app-ledger', 'delivered app-ledger', r.app.last.steps.findIndex(s => s.of === b.number)]);
    }
  });

  it('goes back to where it was where the first step cannot be read either', async () => {
    const { r, a } = await again(r => void (r.app.fault = (m, body) => (m === 'GetCascadeTrajectorySteps' && (body.stepOffset === 0 || reads(r).length < 2) ? { then: 'cut' } : undefined)));
    expect([reads(r).slice(0, 3), await of(r, a)]).toEqual([[2, 0, 2], 'delivered app-ledger over']);
  });
});

describe('T04: one whose task is closed is put away', () => {
  const ARCHIVE = 'UpdateConversation', calls = (r: InApp) => r.app.calls.filter(c => c.method === ARCHIVE).map(c => c.body);
  const lines = (r: InApp) => readFileSync(path.join(r.config.state, 'journal.jsonl'), 'utf8').split('\n').filter(l => l.includes('"archived"')).map(l => JSON.parse(l) as object);

  it('case 34: in the App, once it was at rest for ten minutes, and when that was is written down; it is asked for no more, and stands last in the report', async () => {
    const r = await rested(), { app } = r, [s] = r.launcher.antigravity.sessions;
    await passWith(r, 570, 'complete');
    expect([app.last.archived, s.archived]).toEqual([false, undefined]);
    await passWith(r, 60, 'complete');
    expect([app.last.archived, calls(r), s.archived]).toEqual([true, [{ conversationId: app.last.id, annotations: { archived: true } }], expect.stringMatching(/^2027-01-15T08:4\d:\d\dZ$/)]);
    expect(lines(r)).toEqual([expect.objectContaining({ what: 'archived', session: s.id, task: TASK, account: 1, by: 9 })]);
    // The site is told since when (batch 3).
    expect((await report(r)).sessions).toEqual([{ session: s.id.slice(0, 8), task: TASK, account: 1, status: 'idle', asked: s.model, actual: s.model, archived: s.archived }]);
    expect((await r.sync()).tasks).toEqual([]);
    app.calls.length = 0;
    await r.pass(60);
    expect(app.calls.map(c => c.method).filter(m => !['GetAuthStatus', 'GetUserStatus'].includes(m))).toEqual([]);
    // The next launcher knows it, too.
    r.start();
    await r.pass(60);
    expect([(await report(r)).sessions.map(x => x.status), app.asked('GetConversation')]).toEqual([['idle'], 0]);
    await r.do('dispatch', { body: { workspace: 'antigravity' }, target: { task: 'koine/0.4/A02/T02' } });
    await r.pass(6);
    expect((await report(r)).sessions.map(x => x.task)).toEqual(['koine/0.4/A02/T02', TASK]);
    // Should a step come for it after all, it is followed to its end; and then it is asked for no more again.
    const late = await step(r);
    await r.pass(6);
    expect([await of(r, late), (await report(r)).sessions.map(x => x.status)]).toEqual(['delivered app-ledger', ['busy', 'busy']]);
    await r.sync([], {}, undefined, [late.digest]);
    app.talks[0].finish();
    await r.pass(6);
    expect((await report(r)).sessions.map(x => x.status)).toEqual(['busy', 'idle']);
    // A stop of it is done as of any other, and it stays put away.
    const c = await stop(r, s.id.slice(0, 8));
    await r.pass(6);
    expect([await of(r, c), app.talks[0].archived]).toEqual(['done', true]);
  });

  it('case 34: not while its task is not known to be closed, by an event that the agent vouches for', async () => {
    for (const state of ['open', 'cancelled', 'none'] as const) {
      const r = await rested();
      await passWith(r, 900, state);
      expect(calls(r), state).toEqual([]);
    }
    const r = await rested();
    for (let i = 0; i < 60; i++) {
      await r.sync([], { [TASK]: { state: 'complete', at: at(0), read: r.world.now } }); // it does not say by which
      await r.pass(15);
    }
    expect(calls(r)).toEqual([]);
  });

  it('case 34: what runs in the background, what is done there and what cannot be read has the ten minutes begin anew', async () => {
    const table = (a: FakeApp, then: 'cut' | undefined) => void (a.fault = m => (m === 'GetAllCascadeTrajectories' && then ? { then } : undefined));
    const ways: [what: string, how: (a: FakeApp) => void, back: (a: FakeApp) => void][] = [
      ['in the background', a => void (a.last.behind = 1), a => void (a.last.behind = 0)], ['at work', a => a.last.say(byHand), a => a.last.finish()], ['not read', a => void (a.fault = m => (m === 'GetConversation' ? { then: 'cut' } : undefined)), a => void (a.fault = undefined)],
      ['another account', a => void (a.login = TWO), a => void (a.login = ONE)], ['no App', a => a.quit(), a => a.hub()],
    ];
    for (const [what, how, back] of ways) {
      const r = await rested();
      await passWith(r, 480, 'complete');
      how(r.app);
      await passWith(r, 60, 'complete');
      back(r.app);
      await passWith(r, 540, 'complete');
      expect(calls(r), what).toEqual([]);
      await passWith(r, 135, 'complete');
      expect(calls(r), what).toHaveLength(1);
    }
    // A turn so short that nobody saw it is in its steps.
    const r = await rested();
    await passWith(r, 480, 'complete');
    r.app.last.say(byHand);
    r.app.last.finish();
    await passWith(r, 300, 'complete');
    expect(calls(r)).toEqual([]);
    await passWith(r, 600, 'complete');
    expect(calls(r)).toHaveLength(1);

    // Whether something is in the background is not known from the start: nothing counts until it is.
    const q = await rested();
    q.start();
    table(q.app, 'cut');
    await passWith(q, 900, 'complete');
    expect(calls(q)).toEqual([]);
    table(q.app, undefined);
    await passWith(q, 560, 'complete');
    expect(calls(q)).toEqual([]);
    await passWith(q, 120, 'complete');
    expect(calls(q)).toHaveLength(1);
  });

  it('case 34: nor where that is so only right before, or where it is told something while it is put away; and a step that the ledger has nothing of ends with it', async () => {
    const ways: [what: string, how: (a: FakeApp) => FakeApp['fault'], calls: number][] = [
      ['at work', a => m => void (m === 'GetAllCascadeTrajectories' && (a.last.run = 'RUNNING')), 0], ['in the background', a => m => void (m === 'GetAllCascadeTrajectories' && (a.last.behind = 1)), 0], ['another account', a => m => void (m === 'GetAllCascadeTrajectories' && (a.login = TWO)), 0],
      ['at work as it is done', a => (m, b) => void (m === ARCHIVE && b.annotations.archived && a.last.say(byHand)), 2],
    ];
    for (const [what, how, n] of ways) {
      const r = await rested();
      await passWith(r, 585, 'complete');
      r.app.fault = how(r.app);
      await passWith(r, 45, 'complete');
      expect([calls(r).length, r.app.last.archived, r.launcher.antigravity.sessions[0].archived, lines(r)], what).toEqual([n, false, undefined, []]);
    }
    const r = await rested(), c = await step(r);
    await r.pass(6);
    await passWith(r, 1200, 'complete');
    expect(calls(r)).toEqual([]);
    r.app.last.finish();
    await passWith(r, 660, 'complete');
    expect([calls(r).length, await of(r, c)]).toEqual([1, 'no-report app-ledger']);
  });

  it('wherever the launcher is stopped while it does that, the session is put away, once the next one has waited as long', async () => {
    for (const when of ['before', 'after'] as const) for (let left = 0; ; left++) {
      const r = await rested();
      await passWith(r, 600, 'complete');
      r.world.fuse = { left, when };
      const isDown = await passWith(r, 15, 'complete').then(() => false, e => {
        if (!(e instanceof Stopped)) throw e;
        return true;
      });
      r.world.fuse = undefined;
      await r.settle();
      if (!isDown) break;
      r.start();
      await passWith(r, 645, 'complete');
      expect([r.app.last.archived, r.launcher.antigravity.sessions[0].archived !== undefined], `${when} ${left}`).toEqual([true, true]);
    }
  });
});

describe('T04: what was left of the first batch', () => {
  it('row 43: a session that was at work when the table was read is not said to have something in the background once it is at rest; what it has is known soon', async () => {
    const r = await rested(), { app } = r, seen = new Set<string>(), status = async () => (await report(r)).sessions[0].status;
    // Whenever the table is read, and however long the turn lasts.
    for (let i = 0; i < 12; i++) {
      app.last.say(byHand);
      await r.pass(3 + i * 2);
      app.last.finish();
      for (let j = 0; j < 14; j++) {
        await r.pass(0.5);
        seen.add(await status());
      }
    }
    // And it comes to rest right after the table has said that it is at work.
    let reads = 0;
    app.fault = m => void (m === 'GetAllCascadeTrajectories' && app.last.run === 'RUNNING' && reads++ === 0 && setImmediate(() => app.last.finish()));
    app.last.say(byHand);
    for (let i = 0; i < 200 && reads === 0; i++) await r.pass(0.5);
    expect(reads).toBe(1);
    for (let i = 0; i < 14; i++) {
      await r.pass(0.5);
      seen.add(await status());
    }
    app.fault = undefined;
    expect([...seen].sort()).toEqual(['busy', 'idle']);
    app.last.say(byHand);
    await r.pass(10);
    app.last.finish();
    app.last.behind = 1;
    await r.pass(14);
    expect(await status()).toBe('shell');
    // And a stop of it leaves it at rest.
    await stop(r);
    await r.pass(6);
    expect(await status()).toBe('idle');
  });

  it('row 56: of more than 50 sessions those that had a command last are told, and those that are put away last', async () => {
    const r = await rested(), { sessions } = r.launcher.antigravity, [own] = sessions;
    for (let i = 0; i < 60; i++) sessions.push({ id: randomUUID(), task: `koine/0.4/A03/T${String(i).padStart(2, '0')}`, account: 1, model: own.model, by: '', unsure: true, had: [], ended: [], ...(i < 15 && { archived: at(i) }) });
    const told = (await report(r)).sessions.map(s => s.task);
    expect([told.length, told[0], told.slice(0, 46).includes('koine/0.4/A03/T14'), told.includes('koine/0.4/A03/T59')]).toEqual([50, TASK, false, true]);
  });
});

describe('T04: nothing is said there that nobody signed', () => {
  it('case 36: of the launcher\'s own accord nothing is, whatever happens, and what it says with a restart says whose words it is', async () => {
    const r = await rested(), { app } = r;
    app.last.say(byHand);
    await r.pass(8);
    app.last.stop(true);
    r.start();
    await r.pass(20);
    await stop(r);
    await r.pass(8);
    await passWith(r, 700, 'complete');
    r.start();
    await r.pass(30);
    expect([said(r), app.last.archived]).toEqual([[], true]);
    await restart(r);
    await r.pass(12);
    expect(said(r)).toHaveLength(1);
    expect(said(r)[0]).toMatch(/^负责人在 atlas 网站上签了“重启”：.*最后那句话也是程序写的.*它不带来新的任务，也不准许什么。\n/);
  });

  it('case 33: while the App does not answer for 30 seconds, a step and a stop go on in Claude Code', async () => {
    const r = await rested();
    await r.do('dispatch', { target: { task: 'koine/0.4/A02/T02' } });
    r.wait(1);
    r.world.last.finish('做了');
    r.wait(1);
    r.app.fault = () => ({ then: 'hang' });
    const own = await step(r), other = await r.do('advance', { target: { task: 'koine/0.4/A02/T02' } });
    await r.pass(3);
    expect([await of(r, own), await of(r, other), r.app.hangs.size > 0]).toEqual(['received', 'delivered', true]);
    const s = await r.stop();
    await r.pass(3);
    expect([await of(r, s), r.world.running()]).toEqual(['done', []]);
    await r.pass(45);
    expect([await of(r, own), said(r)]).toEqual(['not-sent app-unread', []]);
  });
});

describe('T04: what nobody is to see', () => {
  it('cases 42, 43 and 45: nor is the token, an address or an id of the App anywhere of a step, a restart, a stop and a session that is put away, however each ends', async () => {
    const r = await rested(), { app } = r, seen: unknown[] = [], id = app.last.id;
    const all = async () => seen.push(await r.sync([...r.launcher.journal.commands.keys()]), await report(r));
    const bad = { status: 500, body: { code: 'internal', message: `${TOKEN} ${ONE} ${id}` } }, odd = { status: 200, body: { [TOKEN]: ONE, id, steps: id, state: id, trajectorySummaries: id } };
    for (const then of ['hang', 'cut', 'half', bad, { ...bad, status: 400 }, { ...bad, status: 404 }, odd] as const) for (const method of [SAY, 'GetConversation', 'GetCascadeTrajectorySteps', 'CancelCascadeInvocation']) {
      app.fault = m => (m === method ? { then } : undefined);
      const c = [await step(r)];
      await r.pass(4);
      c.push(await restart(r));
      await r.pass(10);
      await all();
      r.start();
      await r.pass(25);
      app.fault = undefined;
      c.push(await stop(r));
      await r.pass(25);
      await all();
      expect(await of(r, c[2])).toBe('done');
    }
    app.login = TWO;
    await step(r);
    await r.pass(40);
    await all();
    app.login = ONE;
    for (const then of ['cut', bad, undefined] as const) {
      app.fault = m => (m === 'UpdateConversation' && then ? { then } : undefined);
      await passWith(r, 700, 'complete');
      await all();
    }
    expect(app.last.archived).toBe(true);
    await restart(r);
    await r.pass(12);
    await all();
    unseen(r, seen);
    expect([said(r).length > 20, r.log.some(l => l.includes(`${SAY}: unreadable`)), r.log.some(l => l.includes('UpdateConversation: unreadable'))]).toEqual([true, true, true]);
  });
});

describe('T04, case 48: the App is taken out of the config', () => {
  it('a step and a restart that are under way then are not said to be done, and what comes after is refused; with the App back all goes on', async () => {
    const r = await rested(), { antigravity: app } = r.config, without = async () => {
      delete r.config.antigravity;
      r.start();
      r.app.calls.length = 0;
      await r.pass(2);
    };
    const ways: [what: string, c: () => ReturnType<typeof step>, seconds: number, is: string][] = [
      ['a step that is not said', () => step(r), 0.5, 'not-sent'], ['a step that was', () => step(r), 6, 'delivered app-ledger'], ['a restart before its words', () => restart(r), 0.5, 'not-done app-unset'], ['a restart', () => restart(r), 12, 'done'],
    ];
    for (const [what, sign, seconds, is] of ways) {
      const c = await sign();
      await r.pass(seconds);
      const before = await of(r, c);
      await without();
      expect([(await of(r, c)).replace('sending', before), r.app.calls], what).toEqual([is, []]);
      for (const again of [step, restart, (q: InApp) => stop(q)]) expect((await again(r)).answer, what).toEqual({ ok: true, state: 'not-done', reason: 'app-unset' });
      expect(r.launcher.antigravity.sessions.length).toBe(1);
      r.config.antigravity = app;
      r.start();
      await r.pass(6);
      const s = await stop(r);
      await r.pass(6);
      expect([await of(r, s), r.app.last.run, (await of(r, c)).split(' ')[0]], what).toEqual(['done', 'IDLE', is === 'delivered app-ledger' ? 'not-followed' : is.split(' ')[0]]);
      r.world.now += 1000;
    }
    // Words that may be there: a restart whose end nobody can see any more.
    r.app.fault = once(SAY, { then: 'hang' });
    const c = await restart(r);
    while (r.app.hangs.size === 0) await r.pass(0.5);
    await without();
    expect([await of(r, c), ended(r).at(-1)]).toEqual(['unknown app-queued', { number: c.number, seen: false }]);
  });

  it('row 65: a launcher from before the App finds no line in the journal that it does not know', async () => {
    const r = await rested();
    await step(r);
    await r.pass(6);
    await restart(r);
    await r.pass(12);
    await stop(r);
    await r.pass(6);
    await passWith(r, 660, 'complete');
    const lines = readFileSync(path.join(r.config.state, 'journal.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l) as Record<string, unknown>).filter(l => l.what !== undefined);
    expect([...new Set(lines.map(l => l.what))].sort()).toEqual(['archived', 'received', 'result', 'sending']);
  });
});

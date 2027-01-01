// What is said in a session in the Antigravity App that is there (koine/0.4/A02/T04, batch 2): the next steps, a restart, and that what was stopped does not count; and
// how one is put away. The App is made up (fake-app.ts). "Case n" is a row of progress/data/koine-0.4/a02-t04-cases.tsv. With the verifier before it: verifier/tests/antigravity.test.ts.

import { describe, expect, it } from 'vitest';
import { quoted } from '../../shared/session-text.ts';
import { noLonger, signedSaid } from '../prompts.ts';
import type { FakeApp } from './fake-app.ts';
import { ONE, THREE, TWO } from './fake-app.ts';
import { type InApp, nameOf, of, once, report, rested, stop } from './in-app.ts';
import { BRIEF, START as T0, Stopped } from './world.ts';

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

  it('case 29: wherever the launcher is stopped it is said once at most, and what is said of it is so', async () => {
    const ends: string[] = [];
    for (const when of ['before', 'after'] as const) for (let left = 1; ; left++) {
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

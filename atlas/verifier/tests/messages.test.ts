// A message of the owner's through the verifier and the launcher, and what its session answers on its way back (koine/0.4/A02/T02). The
// numbers are those of progress/data/koine-0.4/a02-t02-cases.tsv. That neither program sends one twice, wherever it is stopped, is in
// carry.test.ts with the other kinds. Since OD-D731 (koine/0.4/A02/T04, batch 2) one is said at once: those cases have a part of their own.

import { afterEach, describe, expect, it } from 'vitest';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { commandText } from '../../shared/command/command.ts';
import { type Report, Unavailable } from '../verifier.ts';
import { Chain, TASK } from './chain.ts';
import { removeDirs, Rig } from './rig.ts';

afterEach(() => {
  removeDirs();
  removeMac();
});

/** What the site would have of the sessions' answers with the next report. */
const talk = (c: Chain) => c.v.verifier.launcher!.talk;

describe('a message', () => {
  it('case 1: gets there, is answered, and the answer goes with the report until the site has it; the ledger has nothing of it, and no log a word', async () => {
    const c = await new Chain().opened(), { ledger } = c.v, asked = ledger.written.length, m = await c.sign('message', { body: { text: '停在哪里？' } });
    expect(m).toMatchObject({ status: 'accepted', stage: { at: 'queued' } });
    await c.wait(2);
    const claude = c.mac.world.last, since = expect.stringMatching(/^2027-01-15T08:3\d:\d\dZ$/);
    expect(c.report(m).stage).toEqual({ at: 'delivered', since });
    claude.reply('在第 3 步。');
    expect((await c.v.verifier.carry()) as object).toMatchObject({ news: false });
    c.mac.wait(1);
    // It is news, which ends the request that hangs at the site.
    expect((await c.v.verifier.carry()) as object).toMatchObject({ news: true });
    expect([claude.told, c.report(m).stage, talk(c)]).toEqual([[''], { at: 'done', reason: 'replied', since }, [{ number: m.number, text: '在第 3 步。' }]]);
    // The site did not take it, and the verifier is started again.
    c.restart('verifier');
    await c.wait(1);
    expect([talk(c), c.mac.launcher.talk.replies.length]).toEqual([[{ number: m.number, text: '在第 3 步。' }], 1]);
    c.v.verifier.replied([m.number]);
    expect([talk(c), c.mac.launcher.talk.replies.length]).toEqual([[], 1]);
    await c.wait(1);
    expect([talk(c), c.mac.launcher.talk.replies, c.got(m)]).toEqual([[], [], 1]);
    expect(ledger.written.length).toBe(asked);
    expect([...c.v.log, ...c.mac.log].filter(l => /停在|第 3 步/.test(l))).toEqual([]);
    // What he signed is in the audit log, and of the answer the Mac keeps nothing.
    expect(['停在哪里', '第 3 步'].map(x => JSON.stringify(c.v.lines('audit')).includes(x))).toEqual([true, false]);
  });

  it('case 2, since OD-D731: waits while the session has another conversation, and is taken back while it waits', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    claude.set('busy', '0a1b2c3d-0000-4000-8000-000000000000');
    const [a, b] = [await c.sign('message'), await c.sign('message')];
    await c.wait(3);
    expect([await c.of(a), c.got(a)]).toEqual(['queued busy', 0]);
    expect(await c.withdraw(a.command)).toMatchObject({ status: 'accepted' });
    claude.set('busy');
    await c.wait(3);
    expect([await c.of(a), c.got(a), c.got(b)]).toEqual(['withdrawn', 0, 1]);
  });

  it('case 3: is for its session, and not for its task: that is told to pause, or closed, or the ledger is away, and it gets there all the same', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, asked: string[][] = [], { ledger } = c.v, { tasks } = ledger;
    await c.sign('pause');
    await c.wait(1);
    claude.finish('做了');
    await c.wait(1);
    ledger.tasks = async (of, ...more) => (asked.push(of), tasks.call(ledger, of, ...more));
    ledger.down = true;
    const a = await c.sign('message'), step = await c.sign('advance');
    await c.wait(2);
    expect([await c.of(a), c.got(a), c.got(step)]).toEqual(['delivered', 1, 0]);
    expect(asked.flat().filter(t => t !== TASK)).toEqual([]);
    claude.reply('样例');
    claude.finish();
    ledger.down = false;
    c.says({ state: 'complete', by: 41 });
    await c.wait(20);
    const b = await c.sign('message');
    await c.wait(2);
    expect(await c.of(b)).toBe('delivered');
    // One that is not in the roster is none.
    const none = await c.sign('message', { target: { session: '00000000' } });
    await c.wait(2);
    expect(await c.of(none)).toBe('not-done not-mine');
  });

  it('case 4, since OD-D731: a step waits for a message that is not answered yet, and a message for nothing; the same one again changes nothing', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    const { command } = await c.command('message'), d = await c.v.delivery(command), m = { ...(await c.v.receive(d)), command };
    const [step, other] = [await c.sign('advance'), await c.sign('message')], got = () => [m, step, other].map(x => c.got(x as { number: string }));
    await c.wait(2);
    expect(got()).toEqual([1, 0, 1]);
    expect(await c.v.receive(d)).toMatchObject({ status: 'accepted', stage: { at: 'delivered' } });
    expect(await c.of(step)).toBe('queued busy');
    claude.reply('样例', (m as unknown as { number: string }).number);
    claude.finish(); // and the turn of the other one begins
    await c.wait(3);
    expect([got(), await c.of(step)]).toEqual([[1, 0, 1], 'queued busy']);
    claude.reply('样例', other.number);
    claude.finish();
    await c.wait(3);
    expect(got()).toEqual([1, 1, 1]);
  });

  it('case 4: a step that is done in the background is asked about, and is still reported', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, step = await c.sign('advance');
    await c.wait(2);
    claude.finish();
    claude.set('shell');
    await c.wait(12);
    const m = await c.sign('message', { body: { text: '到哪一步了？' } });
    await c.wait(3);
    claude.reply('在等 CI。', m.number);
    await c.wait(1);
    claude.finish('做了', step.number);
    await c.wait(3);
    expect([await c.of(m), await c.of(step), c.got(m), c.got(step)]).toEqual(['done replied', 'done', 1, 1]);
  });

  it('case 2: in a session that was cleared it waits for the restart, and gets there after it', async () => {
    const c = await new Chain().opened();
    c.mac.world.last.set('idle', '0a1b2c3d-0000-4000-8000-000000000000');
    const m = await c.sign('message');
    await c.wait(5);
    expect([await c.of(m), c.got(m)]).toEqual(['queued busy', 0]);
    await c.sign('restart');
    await c.wait(5);
    c.mac.world.last.finish();
    await c.wait(5);
    expect([await c.of(m), c.got(m)]).toEqual(['delivered', 1]);
  });

  it('case 5: is refused where it is not signed, or another was, or too old, or not one; and the log has each', async () => {
    const c = await new Chain().opened(), one = async () => (await c.command('message')).command;
    const [unsigned, other, twice, old] = [await one(), await one(), await one(), await one()], signed = await c.v.delivery(other);
    await c.v.receive(signed);
    const refused: [string, Parameters<Rig['receive']>[0], string][] = [
      ['not signed', { command: commandText(unsigned) }, 'no-assertion'], ['with the signature of another', { ...signed, command: commandText(unsigned) }, 'challenge'],
      ['the same nonce', await c.v.delivery({ ...twice, body: { text: '另一条' }, nonce: other.nonce }), 'nonce-used'], ['not of the form', { ...(await c.v.delivery(unsigned)), command: commandText(unsigned).replace('"text"', '"texts"') }, 'malformed'],
    ];
    for (const [what, d, reason] of refused) expect(await c.v.receive(d), what).toMatchObject({ status: 'refused', reason });
    c.mac.world.now += 301_000;
    expect(await c.v.send(old)).toMatchObject({ status: 'refused', reason: 'expired' });
    expect(c.v.lines('audit').filter(l => l.status === 'refused').map(l => l.reason)).toEqual([...refused.map(r => r[2]), 'expired']);
    await c.wait(3);
    expect(c.mac.world.last.got.length).toBe(2);
    // Without a launcher it is refused as it was before.
    const v = new Rig();
    expect(await v.send(await v.command({ kind: 'message', target: { session: '0a1b2c3d' }, body: { text: '样例' } }))).toMatchObject({ status: 'refused', reason: 'not-enabled' });
  });

  it('design row 13: what came beside it unsigned, as a brief does, goes no further', async () => {
    const c = await new Chain().opened(), { command } = await c.command('message');
    await c.v.receive({ ...(await c.v.delivery(command)), brief: '另一段话' });
    await c.wait(1);
    expect(c.wire.given.at(-1)).not.toHaveProperty('brief');
    expect(c.mac.world.last.got.at(-1)!.text).toMatch(/\n\n\| 你停在哪里？$/);
  });

  it('cases 8 and 9: what came of it is as the launcher says, and one that is answered late is answered', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, a = await c.sign('message');
    for (let i = 0; i < 2; i++) {
      await c.wait(2);
      claude.finish();
    }
    await c.wait(2);
    expect([await c.of(a), c.got(a)]).toEqual(['no-report', 2]);
    claude.reply('晚了一点', a.number);
    await c.wait(1);
    expect(talk(c)).toEqual([{ number: a.number, text: '晚了一点' }]);
    const b = await c.sign('message');
    await c.wait(2);
    const s = await c.sign('stop');
    await c.wait(3);
    expect([await c.of(b), await c.of(s), c.report(b).stage?.since]).toEqual(['not-followed session-stopped', 'done', expect.any(String)]);
  });

  it('case 10: a launcher that is away, or knows nothing of answers, loses none', async () => {
    const c = await new Chain().opened(), { sync } = c.wire, m = await c.sign('message');
    await c.wait(2);
    c.mac.world.last.reply('样例');
    c.mac.wait(1);
    c.wire.cut = op => (op === 'sync' ? 'after' : undefined);
    await c.carry();
    c.restart('launcher');
    c.wire.cut = () => undefined;
    c.wire.sync = async r => {
      const { talk: _, ...a } = await sync.call(c.wire, { ...r, talk: undefined, notices: undefined });
      return a;
    };
    await c.wait(1);
    expect([c.v.verifier.launcher!.answers, talk(c)]).toEqual([true, undefined]);
    c.wire.sync = sync;
    await c.wait(1);
    expect(talk(c)).toEqual([{ number: m.number, text: '样例' }]);
    // The site has it, and the launcher does not hear so: it is not told to the site again, and the launcher is told once it is there.
    c.v.verifier.replied([m.number]);
    c.wire.sync = async () => {
      throw new Unavailable('away');
    };
    await c.wait(2);
    expect(talk(c)).toEqual([]);
    c.wire.sync = sync;
    await c.wait(1);
    expect([talk(c), c.mac.launcher.talk.replies]).toEqual([[], []]);
    const reports = (await c.v.verifier.reports()) as Report[];
    expect(reports.find(r => r.digest === m.digest)).toMatchObject({ status: 'accepted', stage: { at: 'done', reason: 'replied' } });
  });
});

// The numbers here are those of the eight cases of OD-D731; what the launcher does of them alone is in launcher/tests/messages.test.ts.
describe('a message is said at once', () => {
  it('1 and 3: the session is at work, and two are on their way in the next round; the site hears of each that it is there, and its answer by its number', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    claude.set('busy');
    const [a, b] = [await c.sign('message', { body: { text: '第一条' } }), await c.sign('message', { body: { text: '第二条' } })];
    await c.carry();
    expect([c.got(a), c.got(b), await c.of(a)]).toEqual([1, 1, 'given']);
    claude.absorb();
    await c.wait(1);
    expect([await c.of(a), await c.of(b)]).toEqual(['delivered merged', 'delivered merged']);
    claude.reply('答第二条', b.number);
    await c.wait(1);
    expect([await c.of(a), await c.of(b), talk(c)]).toEqual(['delivered merged', 'done replied', [{ number: b.number, text: '答第二条' }]]);
  });

  it('1: of one that came into another turn the site hears that it did, and no more of it when it is said again after that; and where it was so each time, that is the end of it, until an answer comes', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    claude.set('busy');
    const m = await c.sign('message');
    await c.carry();
    claude.absorb();
    await c.wait(1200);
    const { since } = c.report(m).stage!;
    expect([c.got(m), c.report(m).stage]).toEqual([1, { at: 'delivered', detail: 'merged', since: expect.any(String) }]);
    claude.yields();
    await c.wait(2);
    expect([c.got(m), c.report(m).stage]).toEqual([2, { at: 'delivered', since }]);
    // The launcher is another one, with no text to say it with again.
    const n = await c.sign('message');
    await c.carry();
    claude.absorb();
    await c.wait(1);
    c.restart('launcher');
    await c.wait(2);
    expect([c.got(n), await c.of(n)]).toEqual([1, 'merged']);
    claude.reply('晚了一点', n.number);
    await c.wait(1);
    expect(talk(c)).toEqual([{ number: n.number, text: '晚了一点' }]);
  });

  it('5: a launcher that was away for ten minutes, and a session that is stopped: it gets there; a pause that was signed with it does not', async () => {
    const c = await new Chain().opened();
    c.mac.world.last.die();
    await c.wait(1);
    c.wire.program = undefined;
    const [m, pause] = [await c.sign('message'), await c.sign('pause')];
    await c.wait(600);
    expect([await c.of(m), await c.of(pause)]).toEqual(['queued launcher', 'not-done no-launcher']);
    c.restart('launcher');
    await c.wait(4);
    expect([await c.of(m), c.got(m), c.mac.world.last.resumed]).toEqual(['delivered', 1, true]);
  });

  it('6: a step that was signed before it goes on waiting, until the message is answered and the session at rest', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    claude.set('busy');
    const step = await c.sign('advance');
    await c.wait(2);
    const m = await c.sign('message');
    await c.wait(2);
    expect([c.got(step), c.got(m), await c.of(step)]).toEqual([0, 1, 'queued busy']);
    claude.absorb();
    claude.reply('样例', m.number);
    await c.wait(3);
    expect([c.got(step), await c.of(m)]).toEqual([0, 'done replied']);
    claude.finish();
    await c.wait(2);
    expect([c.got(step), await c.of(step)]).toEqual([1, 'delivered']);
  });

  it('7: with a launcher from before it waits for the session, as it did, and is asked for once; nothing is lost, and nothing said twice', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, { do: now } = c.wire, asked: string[] = [];
    // It takes one at rest, and when no other is under way.
    c.wire.do = async r => {
      const { kind } = JSON.parse(r.command) as { kind: string };
      asked.push(kind);
      const isOpen = c.mac.launcher.journal.open().length > 0, { status } = claude;
      return kind === 'message' && (isOpen || status !== 'idle') ? { ok: false, code: 'wait', why: isOpen ? 'in-hand' : 'busy' } : now.call(c.wire, r);
    };
    claude.set('busy');
    const [a, b] = [await c.sign('message'), await c.sign('message')], got = () => [c.got(a), c.got(b)];
    await c.wait(30);
    expect([asked, got(), await c.of(a), await c.of(b)]).toEqual([['message'], [0, 0], 'queued busy', 'queued busy']);
    claude.finish();
    await c.wait(3);
    expect([got(), await c.of(a), await c.of(b)]).toEqual([[1, 0], 'delivered', 'queued busy']);
    claude.reply('样例', a.number);
    claude.finish();
    await c.wait(3);
    expect([got(), await c.of(a), await c.of(b), asked]).toEqual([[1, 1], 'done replied', 'delivered', ['message', 'message', 'message']]);
    // The new one is put in its place.
    c.wire.do = now;
    c.restart('launcher');
    claude.reply('样例', b.number);
    await c.wait(2);
    const d = await c.sign('message');
    await c.wait(1);
    expect([c.got(d), await c.of(b)]).toEqual([1, 'done replied']);
  });

  it('7: one that is refused as the session was cleared that very moment does not make its launcher one from before', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, { sync } = c.wire;
    claude.set('busy');
    c.wire.sync = async r => {
      const a = await sync.call(c.wire, r);
      claude.set('busy', '0a1b2c3d-0000-4000-8000-000000000000');
      return a;
    };
    const m = await c.sign('message');
    await c.carry();
    expect([c.wire.given.length, c.got(m), await c.of(m)]).toEqual([2, 0, 'queued busy']);
    c.wire.sync = sync;
    claude.set('busy');
    await c.carry();
    expect(c.got(m)).toBe(1);
  });

  it('4: since when it is there stands, where the launcher was started again after it was said once more', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, m = await c.sign('message');
    await c.wait(1);
    claude.finish();
    claude.set('shell');
    await c.wait(2);
    const since = c.report(m).stage!.since;
    expect([await c.of(m), since]).toEqual(['delivered over', expect.any(String)]);
    claude.take = x => void claude.got.push(x); // it does not get into the record
    c.mac.wait(600);
    c.restart('launcher');
    await c.wait(1);
    expect([c.got(m), await c.of(m), c.report(m).stage!.since]).toEqual([2, 'delivered', since]);
  });

  it('4: that it is said once more changes nothing of what the site hears of it, nor for a verifier that is started again', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, m = await c.sign('message');
    await c.wait(1);
    claude.finish();
    await c.wait(1);
    expect([c.got(m), await c.of(m)]).toEqual([2, 'delivered']);
    c.restart('verifier');
    await c.wait(1);
    expect([c.got(m), await c.of(m), c.report(m).stage?.since]).toEqual([2, 'delivered', expect.any(String)]);
  });

  it('8: an agent is in the background all the while: ten minutes after its own turn it is said again, and ten minutes later the site hears that there is no answer, and that the session is at work', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, m = await c.sign('message');
    await c.carry();
    claude.yields();
    await c.wait(590);
    expect([c.got(m), await c.of(m)]).toEqual([1, 'delivered']);
    await c.wait(15);
    claude.yields();
    expect([c.got(m), await c.of(m)]).toEqual([2, 'delivered']);
    await c.wait(605);
    expect([c.got(m), await c.of(m), c.report(m).stage?.since]).toEqual([2, 'no-report busy', expect.any(String)]);
    claude.reply('晚了一点', m.number);
    await c.wait(1);
    expect([talk(c), c.got(m)]).toEqual([[{ number: m.number, text: '晚了一点' }], 2]);
  });
});

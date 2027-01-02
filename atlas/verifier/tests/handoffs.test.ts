// How a signed handing over gets from the verifier to the launcher and what the site is told of it, through both programs (koine/0.4/A03/T01). The numbers are those of
// progress/data/koine-0.4/a03-t01-cases.tsv. What the launcher does is in launcher/tests/handoffs.test.ts.

import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { removeDirs as removeMacs, tempDir } from '../../launcher/tests/world.ts';
import type { Claude } from '../../launcher/tests/world.ts';
import type { Command } from '../../shared/command/command.ts';
import { sessionNameOf } from '../../shared/session-names.ts';
import { readKeys, saveKeys } from '../keys.ts';
import { Chain } from './chain.ts';
import { removeDirs } from './rig.ts';

afterEach(() => {
  removeDirs();
  removeMacs();
});

const S = 'koine/0.4';
type Signed = Awaited<ReturnType<Chain['sign']>>;

/** The chain, with a launcher that hands stages over. */
class Stages extends Chain {
  readonly notes = tempDir();
  constructor() {
    super();
    this.mac.config.handoffs = { dir: this.notes, workspace: 'shared' };
  }
  handoff = (session: string, more: Partial<Command> & { later?: number } = {}): Promise<Signed> => this.sign('handoff', { target: { stage: S, session: session.slice(0, 8) }, account: 2, body: {}, ...more });
  note({ number }: { number: string }, file = '2027-01-15-project.md', stage = S): void {
    const dir = path.join(this.notes, stage.replace('/', '-'));
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, file), `交接命令：${number}\n`);
  }
  /** A session of the app that leads the stage in account 1. */
  ofApp(stage = S): { id: string; close: () => void } {
    const id = randomUUID(), pid = this.mac.foreign(1, sessionNameOf(stage), { sessionId: id });
    appendFileSync(path.join(this.mac.config.accounts[1], 'projects', '-sample', `${id}.jsonl`), '{"type":"mode"}\n');
    return { id, close: () => void this.mac.world.others.delete(pid) };
  }
  /** One of the launcher's own in account 1 that has taken over from one of the app and has nothing to do. */
  async lead(stage = S): Promise<Claude> {
    const app = this.ofApp(stage), c = await this.handoff(app.id, { account: 1, target: { stage, session: app.id.slice(0, 8) } });
    app.close();
    this.note(c, undefined, stage);
    await this.wait(3);
    await this.takes(c);
    if ((await this.of(c)) !== 'done') throw new Error(await this.of(c));
    rmSync(path.join(this.notes, stage.replace('/', '-')), { recursive: true });
    return this.mac.world.last;
  }
  async takes({ number }: { number: string }): Promise<void> {
    const { last } = this.mac.world;
    last.reply('1. 照做。', number);
    await this.wait(1);
    last.finish('做了', number);
    await this.wait(2);
  }
}

describe('a handing over, from the signature to its end', () => {
  it('D1: is said to the old session, waits for that, and goes on to the new one; the site is told each step, and none twice', async () => {
    const c = new Stages(), old = await c.lead(), h = await c.handoff(old.id), steps: string[] = [], look = async (seconds: number) => {
      for (let i = 0; i < seconds; i++) {
        await c.wait(1);
        const now = await c.of(h);
        if (now !== steps.at(-1)) steps.push(now);
      }
    };
    await look(3);
    c.note(h);
    old.finish('做了', h.number);
    await look(20);
    const next = c.mac.world.last;
    next.reply('1. 照做。', h.number);
    next.finish('做了', h.number);
    await look(3);
    expect(steps.filter(s => s !== 'given sending' && s !== 'given')).toEqual(['delivered asked', 'delivered handed', 'delivered opening', 'delivered told', 'done']);
    expect([c.got(h), old.alive, c.mac.world.running()]).toEqual([2, false, [next]]);
    const { launcher } = c.v.verifier;
    expect([launcher!.leads!.map(l => [l.session, l.handed?.session, l.from]), launcher!.talk!.at(-1)]).toMatchObject([[[next.name, undefined, old.name], [old.name, next.name, expect.any(String)]], { number: h.number, text: '1. 照做。' }]);
  });

  it('case 1, states rows 3 and 4: of one of the app it says what it waits for, since when, and goes on by itself', async () => {
    const c = new Stages(), app = c.ofApp(), h = await c.handoff(app.id);
    await c.wait(2);
    expect(await c.of(h)).toBe('queued old-open');
    const since = c.report(h).stage!.since;
    await c.wait(100);
    // It is asked for twice a minute, and has waited since the first time.
    expect([await c.of(h), c.report(h).stage!.since, c.wire.given.length]).toEqual(['queued old-open', since, 4]);
    app.close();
    await c.wait(31);
    expect(await c.of(h)).toBe('queued no-note');
    for (const file of ['2027-01-15-project.md', '2027-01-14-project.md']) c.note(h, file);
    await c.wait(31);
    expect(await c.of(h)).toBe('queued no-note 2');
    rmSync(path.join(c.notes, 'koine-0.4', '2027-01-14-project.md'));
    await c.wait(32);
    expect([await c.of(h), c.got(h)]).toEqual(['delivered told', 1]);
  });

  it('states row 2: a second one of the stage waits until the first is at its end, and no message waits with it', async () => {
    const c = new Stages(), old = await c.lead(), first = await c.handoff(old.id);
    await c.wait(1);
    const second = await c.handoff(old.id, { later: 1 });
    await c.wait(40);
    expect([await c.of(first), await c.of(second)]).toEqual(['delivered asked', 'queued handing']);
    // A message is said at once all the while.
    old.finish();
    old.set('busy');
    const m = await c.sign('message', { target: { session: old.name } });
    await c.wait(1);
    expect(c.got(m)).toBe(1);
    old.absorb();
    old.finish('停住了', first.number);
    await c.wait(32);
    expect([await c.of(first), c.got(second)]).toEqual(['not-followed stuck asked', 1]);
  });

  it('case 13: a message before it and one after, signed in this order, each is said once as its own turn and done; a restart is refused at once', async () => {
    const c = new Stages(), old = await c.lead(), to = { target: { session: old.name } }, turns: string[] = [];
    old.set('busy');
    const all = [await c.sign('message', to), await c.handoff(old.id, { later: 1 }), await c.sign('message', { ...to, later: 2 })];
    await c.wait(1);
    const restart = await c.sign('restart', { ...to, later: 3 });
    await c.wait(1);
    expect(await c.of(restart)).toBe('not-done handing');
    old.absorb();
    for (let i = 0; i < 3; i++) {
      old.finish();
      await c.wait(2);
      const { number } = old.got.at(-1)!;
      turns.push(number);
      if (number !== all[1].number) old.reply('样例', number);
      else (c.note(all[1]), old.reports('做了', number));
      await c.wait(1);
    }
    old.finish();
    await c.wait(16);
    expect([turns, all.map(x => c.got(x)), await Promise.all(all.map(x => c.of(x)))]).toEqual([all.map(x => x.number), [2, 3, 2], ['done replied', 'delivered told', 'done replied']]);
    expect([old.alive, c.mac.world.running().length]).toEqual([false, 1]);
  });

  it('case 19: two sessions without a task are not of one: where a launcher says one message at a time in each, that in the one does not keep back that in the other', async () => {
    const c = new Stages(), koine = await c.lead(), krepi = await c.lead('krepi/0.1'), { do: takes } = c.wire, message = (s: Claude) => c.sign('message', { target: { session: s.name } });
    const first = await message(koine);
    await c.wait(1);
    let asked = 0;
    c.wire.do = async r => (asked++ === 0 ? { ok: false, code: 'wait', why: 'busy' } : takes.call(c.wire, r));
    const other = await message(krepi);
    await c.wait(3);
    expect([await c.of(first), await c.of(other), c.got(other), asked]).toEqual(['delivered', 'delivered', 1, 2]);
  });

  it('case 13: a stop that is signed meanwhile ends it', async () => {
    const c = new Stages(), old = await c.lead(), h = await c.handoff(old.id);
    await c.wait(2);
    const stop = await c.sign('stop', { target: { session: old.name }, later: 1 });
    await c.wait(3);
    expect([await c.of(stop), await c.of(h), old.alive, c.mac.world.running()]).toEqual(['done', 'not-followed session-stopped asked', false, []]);
  });
});

describe('what the verifier lets through', () => {
  it('case 22: none without a signature, none of a key that is revoked, none that is a day old, none that was taken back; and one that was carried out is not carried out again', async () => {
    const c = new Stages(), old = await c.lead(), sent = c.wire.given.length, app = c.ofApp();
    app.close();
    const good = await c.command('handoff', { target: { stage: S, session: old.name }, account: 2, body: {} }), signed = await c.v.delivery(good.command);
    const forged = await c.v.receive({ ...signed, command: signed.command.replace(old.name, '00000000') });
    expect([forged.status, c.wire.given.length]).toEqual(['refused', sent]);

    const back = new Stages(), runs = back.ofApp(), taken = await back.handoff(runs.id);
    await back.wait(2);
    await back.withdraw(taken.command);
    runs.close();
    back.note(taken);
    await back.wait(40);
    expect([(await back.of(taken)).split(' ')[0], back.mac.world.claudes]).toEqual(['withdrawn', []]);

    const revoked = new Stages(), stays = revoked.ofApp(), h = await revoked.handoff(stays.id);
    await revoked.wait(2);
    saveKeys(revoked.v.dir, readKeys(revoked.v.dir)!.map(k => ({ ...k, revoked: new Date(revoked.v.now).toISOString() })));
    stays.close();
    revoked.note(h);
    await revoked.wait(40);
    expect([await revoked.of(h), revoked.mac.world.claudes]).toEqual(['voided key-revoked', []]);

    const day = new Stages(), open = day.ofApp(), waits = await day.handoff(open.id);
    await day.wait(2);
    day.mac.world.now += 86_400_000;
    await day.wait(1);
    expect([await day.of(waits), day.mac.world.claudes]).toEqual(['not-done too-old', []]);
    // Nor does it wait for a launcher that is not there.
    day.wire.program = undefined;
    const alone = await day.handoff(open.id);
    await day.wait(2);
    expect(await day.of(alone)).toBe('queued launcher');
    day.mac.world.now += 86_400_000;
    await day.wait(1);
    expect(await day.of(alone)).toBe('not-done too-old');

    const once = new Stages(), first = await once.lead(), one = await once.handoff(first.id);
    await once.wait(2);
    once.note(one);
    first.finish('做了', one.number);
    await once.wait(16);
    await once.takes(one);
    const { length } = once.mac.world.claudes, again = await once.v.receive((await once.v.delivery(one.command)));
    for (const which of ['verifier', 'launcher'] as const) once.restart(which);
    await once.wait(40);
    expect([again.status === 'accepted' || again.status === 'handed', await once.of(one), once.mac.world.claudes.length, once.got(one)]).toEqual([true, 'done', length, 2]);
  });

  it('either of the two may be started anew at any step, and the site is told of no step back', async () => {
    const c = new Stages(), old = await c.lead(), h = await c.handoff(old.id), both = async () => {
      for (const which of ['launcher', 'verifier'] as const) c.restart(which);
      await c.wait(2);
      return c.of(h);
    };
    await c.wait(2);
    const steps = [await both()];
    c.note(h);
    old.finish('做了', h.number);
    await c.wait(1);
    steps.push(await both());
    c.mac.world.boots = () => undefined;
    await c.wait(14);
    steps.push(await c.of(h));
    c.mac.world.boots = n => n.ready();
    steps.push(await both());
    await c.wait(3);
    steps.push(await both());
    await c.takes(h);
    steps.push(await both());
    expect([steps, c.got(h), c.mac.world.running().length]).toEqual([['delivered asked', 'delivered handed', 'delivered opening', expect.stringMatching(/^delivered (opening|told)$/), 'delivered told', 'done'], 2, 1]);
  });
});

describe('case 23: one of the two is from before', () => {
  it('an older launcher says that it does not know this kind; a stop that is signed meanwhile gets there and is done, and there are no `leads`; once the new one is there it goes on', async () => {
    const c = new Stages();
    await c.opened();
    const task = c.mac.world.last, { do: takes, sync } = c.wire, app = c.ofApp();
    c.wire.sync = async ({ leads: _, ...r }) => sync.call(c.wire, r);
    c.wire.do = async r => (JSON.parse(r.command).kind === 'handoff' ? { ok: false, code: 'bad-request', reason: 'handoff is carried out by nobody yet' } : takes.call(c.wire, r));
    const h = await c.handoff(app.id);
    await c.wait(3);
    const stop = await c.sign('stop', { target: { session: task.name } });
    await c.wait(3);
    expect([await c.of(h), await c.of(stop), task.alive, 'leads' in c.v.verifier.launcher!]).toEqual(['queued launcher-old', 'done', false, false]);
    [c.wire.do, c.wire.sync] = [takes, sync];
    c.restart('launcher');
    app.close();
    c.note(h);
    await c.wait(4);
    expect([await c.of(h), c.v.verifier.launcher!.leads!.length]).toEqual(['delivered told', 1]);
  });

  it('a verifier from before asks for no `leads`, and is given none', async () => {
    const c = new Stages();
    await c.lead();
    const a = await c.mac.launcher.handle({ op: 'sync', tasks: {}, done: [], commands: [] });
    expect('leads' in a).toBe(false);
  });
});

it('a journal that is gone, and `leads.json` with it: nobody knows, and nothing is done again', async () => {
  const c = new Stages(), old = await c.lead(), h = await c.handoff(old.id);
  await c.wait(2);
  for (const f of ['journal.jsonl', 'leads.json', 'roster.json']) rmSync(path.join(c.mac.config.state, f), { force: true });
  c.restart('launcher');
  await c.wait(5);
  expect([(await c.of(h)).split(' ')[0], old.alive, c.got(h), c.mac.world.claudes.length]).toEqual(['unknown', true, 1, 1]);
  expect(readFileSync(path.join(c.mac.config.state, 'journal.jsonl'), 'utf8')).not.toContain('handoff');
});

// A command for a session in the Antigravity App on its whole way (koine/0.4/A02/T04): the verifier and the launcher are the real ones, and the App is made up
// (launcher/tests/fake-app.ts). "Case n" is a row of progress/data/koine-0.4/a02-t04-cases.tsv. The launcher alone: launcher/tests/antigravity.test.ts.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { noLonger, SAID, signedSaid } from '../../launcher/prompts.ts';
import { FakeApp, MODEL, ONE, THREE, TOKEN, TWO } from '../../launcher/tests/fake-app.ts';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { httpServer } from '../../ledger/agent/server.ts';
import { quoted } from '../../shared/session-text.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify } from '../../shared/command/digest.ts';
import { BASIS, Chain, START_BRIEF, TASK } from './chain.ts';
import { Programs } from './programs.ts';
import { removeDirs } from './rig.ts';

const LIMIT = { timeout: 20_000, interval: 10 };
const ends: (() => unknown)[] = [];
afterEach(async () => {
  for (const end of ends.splice(0).reverse()) await end();
  removeDirs();
  removeMac();
});

const START = { body: { workspace: 'antigravity' } };
async function fakeApp(): Promise<FakeApp> {
  const app = await FakeApp.start();
  ends.push(() => app.close());
  return app;
}
type InApp = Chain & { app: FakeApp };
/** The start of the task can be signed. */
async function chain(): Promise<InApp> {
  const app = await fakeApp(), c = new Chain({ app });
  c.says({ step: { kind: 'start' } });
  return Object.assign(c, { app });
}
/** And was: its session is at work. */
async function opened(): Promise<InApp & { start: Awaited<ReturnType<Chain['sign']>> }> {
  const c = await chain(), start = await c.sign('dispatch', START);
  await c.wait(8);
  expect(await c.of(start)).toBe('delivered app-ledger');
  return Object.assign(c, { start });
}

describe('T04: from the signature to the App', () => {
  it('case 9: a start opens one conversation, as it was signed, and is done when the ledger has it', async () => {
    const c = await opened(), { app, start } = c;
    expect([app.opens, app.last.title, app.last.model, app.last.tags]).toEqual([1, 'Koine 0.4 A02/T01', MODEL, [`atlas-${start.digest.slice(0, 32)}`]]);
    expect(app.last.steps[0].user).toBe(signedSaid(start.number, 1) + quoted(START_BRIEF));
    expect(c.v.verifier.launcher).toMatchObject({ sessions: [], antigravity: { app: 'on', account: 1, accounts: [1, 2], sessions: [{ task: TASK, account: 1, status: 'busy' }] } });
    app.last.finish();
    await c.wait(5);
    expect(await c.of(start)).toBe('delivered app-ledger over');
    c.v.ledger.done.add(start.number);
    await c.wait(20);
    expect([await c.of(start), app.opens]).toEqual(['done', 1]);
  });

  it('case 10: one whose premise has changed while it waited is not opened', async () => {
    const c = await chain();
    c.says({ step: undefined });
    const d = await c.sign('dispatch', START);
    await c.wait(3);
    expect(await c.of(d)).toBe('queued plan-unread');
    c.says({ step: { kind: 'close' } });
    await c.wait(35);
    expect([await c.of(d), c.app.opens, c.wire.given]).toEqual(['not-done premise', 0, []]);
  });

  it('case 11: the same command given twice by the server, and again after a start of each program, opens one', async () => {
    const c = await chain(), { command, brief } = await c.command('dispatch', START), { digest } = await identify(command);
    const give = async () => {
      const { brief: _, ...d } = await c.v.delivery(command);
      return c.v.receive({ ...d, brief });
    };
    await Promise.all([give(), give()]);
    for (const which of [undefined, 'launcher', 'verifier', 'launcher', 'verifier'] as const) {
      if (which) c.restart(which);
      await give();
      await c.wait(8);
      await give();
      await c.wait(2);
    }
    expect([c.app.opens, c.app.talks.length, await c.of({ digest })]).toEqual([1, 1, 'delivered app-ledger']);
  });

  it('case 12: and wherever its answer to the verifier is lost', async () => {
    for (const when of ['before', 'after'] as const) for (const nth of [1, 2, 3, 4]) {
      const c = await chain();
      let n = 0;
      c.wire.cut = () => (++n === nth ? when : undefined);
      const d = await c.sign('dispatch', START);
      await c.wait(25);
      expect([c.app.opens, await c.of(d)], `${when} ${nth}`).toEqual([1, 'delivered app-ledger']);
    }
  });

  it('case 15: a start is not held up by, nor taken for one of, the session of Claude Code in the account of the same number', async () => {
    const c = await chain(), claude = await c.sign('dispatch');
    await c.wait(2);
    c.v.ledger.done.add(claude.number);
    await c.wait(20);
    expect([await c.of(claude), c.v.verifier.launcher!.sessions.map(s => [s.account, s.status])]).toEqual(['done', [[1, 'busy']]]);
    const d = await c.sign('dispatch', START);
    await c.wait(1);
    expect([await c.of(d), c.app.opens]).toEqual(['not-done elsewhere 1', 0]);
  });
});

const OPEN = { body: { action: 'open-batch', batch: 1, basis: BASIS, agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } }, brief: `${TASK}：开第 1 批\n` };
/** The task is started, its session is at rest, and its first batch can be opened. */
async function started(): Promise<Awaited<ReturnType<typeof opened>>> {
  const c = await opened();
  c.app.last.finish();
  c.v.ledger.done.add(c.start.number);
  await c.wait(20);
  expect(await c.of(c.start)).toBe('done');
  c.says({ step: { kind: 'open-batch', batch: 1 } });
  return c;
}
/** What was said in the App after the start, by the number it was said with. */
const said = (app: FakeApp): string[] => app.calls.filter(x => x.method === 'SendUserCascadeMessage').map(x => x.body.clientMessageId as string);

describe('T04: the next step, from the signature to the App', () => {
  it('case 21: to open the first batch comes into the session once, and is done when the ledger has it', async () => {
    const c = await started(), { app } = c, open = await c.sign('advance', OPEN);
    await c.wait(8);
    expect([await c.of(open), said(app), app.last.steps.at(-1)!.user]).toEqual(['delivered app-ledger', [open.number], signedSaid(open.number, 1) + quoted(OPEN.brief)]);
    c.v.ledger.done.add(open.number);
    await c.wait(20);
    expect([await c.of(open), said(app).length]).toEqual(['done', 1]);
  });

  it('case 22: signed while the session is at work it waits here, and nothing of it is in the App; taken back then, it never is; and else it is said once at rest', async () => {
    const c = await started(), { app } = c;
    app.last.say('words of the owner in the App');
    await c.wait(8);
    const first = await c.sign('advance', OPEN);
    await c.wait(60);
    expect([await c.of(first), said(app), app.last.queue]).toEqual(['queued busy', [], []]);
    await c.withdraw(first.command);
    app.last.finish();
    await c.wait(20);
    expect([await c.of(first), said(app)]).toEqual(['withdrawn', []]);

    app.last.say('words of the owner in the App');
    await c.wait(8);
    const second = await c.sign('advance', OPEN);
    await c.wait(40);
    const { journal } = c.mac.launcher;
    expect([await c.of(second), journal.commands.get(second.digest)]).toEqual(['queued busy', undefined]);
    app.last.finish();
    await c.wait(40);
    expect([await c.of(second), said(app)]).toEqual(['delivered app-ledger', [second.number]]);
  });

  it('case 23: a turn that is over while the ledger has nothing is said as that, and is done when it has', async () => {
    for (const isFirst of [true, false]) {
      const c = await started(), open = await c.sign('advance', OPEN);
      await c.wait(8);
      if (isFirst) c.v.ledger.done.add(open.number);
      c.app.last.finish();
      await c.wait(isFirst ? 20 : 8);
      expect(await c.of(open), `${isFirst}`).toBe(isFirst ? 'done' : 'delivered app-ledger over');
      c.v.ledger.done.add(open.number);
      await c.wait(20);
      expect(await c.of(open), `${isFirst}`).toBe('done');
    }
  });

  it('case 30: waits for its account, with the reason and as long as it takes; what it was signed for is looked at again before it is said', async () => {
    for (const isStill of [true, false]) {
      const c = await started(), { app } = c;
      app.login = TWO;
      await c.wait(35);
      const open = await c.sign('advance', OPEN);
      await c.wait(5);
      expect(await c.of(open)).toBe('queued app-account 2');
      await c.wait(400);
      expect([await c.of(open), said(app)]).toEqual(['queued app-account 2', []]);
      // While nothing can be said nothing is handed over, and the launcher's journal does not grow.
      const { lines } = c.mac.launcher.journal.place;
      await c.wait(120);
      expect(c.mac.launcher.journal.place.lines).toBe(lines);
      if (!isStill) c.says({ step: { kind: 'close' } });
      app.login = ONE;
      await c.wait(60);
      expect([await c.of(open), said(app)], `${isStill}`).toEqual(isStill ? ['delivered app-ledger', [open.number]] : ['not-done premise', []]);
    }
  });

  it('row 36: nor is one named that he has stopped in the App, which the ledger has since the launcher was asked last', async () => {
    const c = await started(), { app } = c, open = await c.sign('advance', OPEN);
    await c.wait(8);
    app.last.does('RUNNING');
    app.last.stop(true);
    await c.wait(12);
    expect(await c.of(open)).toBe('delivered app-ledger over');
    c.says({ step: { kind: 'open-batch', batch: 2 } });
    const next = await c.sign('advance', { ...OPEN, body: { ...OPEN.body, batch: 2 } });
    c.v.ledger.done.add(open.number);
    // The next round is long in coming, each time.
    for (let i = 0; i < 4; i++) {
      await c.carry();
      await c.mac.pass(8);
    }
    expect([await c.of(open), said(app), app.last.steps.at(-1)!.user!.includes(noLonger(open.number))]).toEqual(['done', [open.number, next.number], false]);
  });

  it('row 36: what was stopped and is in the ledger all the same is not said to count no more; what is not is', async () => {
    for (const isDone of [true, false]) {
      const c = await started(), { app } = c, open = await c.sign('advance', OPEN);
      await c.wait(8);
      const s = await c.sign('stop');
      await c.wait(8);
      expect([await c.of(open), await c.of(s)]).toEqual(['not-followed session-stopped', 'done']);
      if (isDone) c.v.ledger.done.add(open.number);
      c.says({ step: { kind: 'open-batch', batch: 2 } });
      const next = await c.sign('advance', { ...OPEN, body: { ...OPEN.body, batch: 2 } });
      await c.wait(12);
      expect([await c.of(next), said(app), app.last.steps.at(-1)!.user!.includes(noLonger(open.number)), await c.of(open)], `${isDone}`).toEqual(['delivered app-ledger', [open.number, next.number], !isDone, 'not-followed session-stopped']);
    }
  });
});

describe('T04: a step that the launcher cannot say', () => {
  const refuses: FakeApp['fault'] = m => (m === 'SendUserCascadeMessage' ? { then: { status: 400, body: {} } } : undefined), there = (app: FakeApp) => app.last.steps.flatMap(s => s.of ?? []);
  /** Until something is handed over again, so many seconds at most; how many it took. */
  async function until(c: InApp, most: number): Promise<number> {
    const before = c.wire.given.length;
    for (let i = 1; i <= most; i++) {
      await c.wait(1);
      if (c.wire.given.length > before) return i;
    }
    return Infinity;
  }

  it('is given again after longer and longer, for five minutes at most, where the App does not take it, with the reason as before', async () => {
    const c = await started(), { app } = c;
    app.fault = refuses;
    const open = await c.sign('advance', OPEN), took: number[] = [];
    await c.wait(4);
    expect(await c.of(open)).toBe('queued app-unread');
    for (let i = 0; i < 7; i++) took.push(await until(c, 400));
    await c.wait(4);
    [10, 20, 40, 80, 160, 300, 300].forEach((n, i) => expect(Math.abs(took[i] - n), `${took}`).toBeLessThanOrEqual(5));
    expect([await c.of(open), there(app)]).toEqual(['queued app-unread', []]);
    // Something else is waited for in between, and then it is this again.
    app.last.say('words of the owner in the App');
    await c.wait(12);
    expect(await c.of(open)).toBe('queued busy');
    app.last.finish();
    await c.wait(25);
    expect([await c.of(open), there(app)]).toEqual(['queued app-unread', []]);
    app.fault = undefined;
    expect(await until(c, 310)).toBeLessThanOrEqual(305);
    await c.wait(6);
    expect([await c.of(open), there(app)]).toEqual(['delivered app-ledger', [open.number]]);
  });

  it('is not done where it was not signed for that any more, and that is seen long before it would be given again', async () => {
    const c = await started();
    c.app.fault = refuses;
    const open = await c.sign('advance', OPEN);
    await c.wait(4);
    for (let i = 0; i < 4; i++) await until(c, 400);
    await c.wait(4); // the next time is in 160 seconds
    c.says({ step: { kind: 'open-batch', batch: 2 } });
    await c.wait(50);
    expect(await c.of(open)).toBe('not-done premise');
  });

  it('is not waited with where the launcher tells of the App itself what was in its way, and that it is over', async () => {
    for (const [what, breaks, mends] of [['closed', (a: FakeApp) => a.quit(), (a: FakeApp) => a.hub()], ['another account', (a: FakeApp) => void (a.login = TWO), (a: FakeApp) => void (a.login = ONE)]] as const) {
      const c = await started(), { app } = c;
      app.fault = refuses;
      const open = await c.sign('advance', OPEN);
      await c.wait(4);
      for (let i = 0; i < 4; i++) await until(c, 400);
      await c.wait(4); // the next time is in 160 seconds
      app.fault = undefined;
      breaks(app);
      await c.wait(35);
      expect(await c.of(open), what).toBe(what === 'closed' ? 'queued app-closed' : 'queued app-account 2');
      mends(app);
      expect(await until(c, 60), what).toBeLessThanOrEqual(35);
      await c.wait(6);
      expect([await c.of(open), there(app)], what).toEqual(['delivered app-ledger', [open.number]]);
    }
  });
});

describe('T04: a restart and what comes after, from the signature to the App', () => {
  it('cases 31 and 32: a step that waits for the session is said after the restart, which says what its task allows; and one that the App cannot be told of ends after five minutes', async () => {
    const c = await started(), { app } = c;
    app.last.say('words of the owner in the App');
    await c.wait(8);
    const open = await c.sign('advance', OPEN), again = await c.sign('restart');
    await c.wait(12);
    expect([await c.of(open), await c.of(again), said(app)]).toEqual(['queued busy', 'done', [again.number]]);
    expect(app.last.steps.at(-1)!.user!.endsWith(`\n\n| ${SAID.restart}`)).toBe(true);
    app.last.finish();
    await c.wait(40);
    expect([await c.of(open), said(app)]).toEqual(['delivered app-ledger', [again.number, open.number]]);
    app.login = undefined;
    const late = await c.sign('restart');
    await c.wait(5);
    expect(await c.of(late)).toBe('queued app-signed-out');
    await c.wait(300);
    expect([await c.of(late), said(app).length]).toEqual(['not-done app-signed-out', 2]);
  });

  it('case 34: a session is put away ten minutes after the ledger has its task as complete; a restart takes it out, and it is told to do nothing by itself', async () => {
    const c = await started(), { app } = c;
    await c.wait(660);
    expect(app.last.archived).toBe(false);
    c.says({ state: 'complete', by: 9 });
    await c.wait(20);
    expect(app.last.archived).toBe(true);
    const again = await c.sign('restart');
    await c.wait(12);
    expect([await c.of(again), app.last.archived, app.last.steps.at(-1)!.user!.endsWith(`\n\n| ${SAID.reopened}`)]).toEqual(['done', false, true]);
  });
});

describe('T04: what the site is told while it is under way', () => {
  it('rows 1 to 4 and 16 of the states: a stop that the App cannot be told waits, with the reason, is tried again every ten seconds, and ends with it after five minutes', async () => {
    const c = await opened(), { app } = c;
    for (const [how, reason] of [[() => app.quit(), 'app-closed'], [() => void (app.login = undefined), 'app-signed-out'], [() => void (app.login = TWO), 'app-account 2'], [() => void (app.login = THREE), 'app-account other']] as const) {
      how();
      const given = c.wire.given.length, s = await c.sign('stop');
      await c.wait(5);
      expect(await c.of(s)).toBe(`queued ${reason}`);
      const { since } = c.report(s).stage!;
      await c.wait(285);
      expect([await c.of(s), c.report(s).stage!.since].join()).toMatch(new RegExp(`^(queued ${reason},${since}|given.*)$`));
      await c.wait(15);
      expect([await c.of(s), app.last.run]).toEqual([`not-done ${reason}`, 'RUNNING']);
      expect(c.wire.given.length - given).toBeLessThanOrEqual(31);
      expect(c.wire.given.length - given).toBeGreaterThanOrEqual(22); // not after longer and longer, as a step
      app.login = ONE;
      app.hub();
    }
    const s = await c.sign('stop');
    await c.wait(6);
    expect([await c.of(s), await c.of(c.start), app.last.run]).toEqual(['done', 'not-followed session-stopped', 'IDLE']);
  });

  it('row 23 of the states: one that the App may have heard is not taken back, and not said to be done', async () => {
    const c = await opened(), { app } = c;
    app.fault = m => (m === 'CancelCascadeInvocation' ? { done: true, then: 'hang' } : undefined);
    const s = await c.sign('stop');
    await c.wait(2);
    app.quit();
    await c.wait(200);
    expect(await c.of(s)).toBe('given');
    await c.wait(110);
    expect(await c.of(s)).toBe('not-followed app-unread');
  });

  it('rows 6 to 8 of the states, case 13: that it is being opened and stopped then, that it may wait in the App, and that the App is awaited', async () => {
    const c = await chain(), { app } = c;
    app.keeps = true;
    app.fault = m => (m === 'CreateConversation' ? { done: true, then: 'hang' } : undefined);
    const d = await c.sign('dispatch', START);
    await c.wait(4);
    const s = await c.sign('stop');
    await c.wait(2);
    expect([await c.of(d), await c.of(s)]).toEqual(['given', 'given app-opening']);
    app.quit();
    await c.wait(20);
    expect([await c.of(d), await c.of(s)]).toEqual(['given app-away', 'given app-opening']);
    app.hub();
    app.last.run = 'RUNNING';
    await c.wait(90);
    expect([await c.of(d), await c.of(s), app.opens, app.last.run]).toEqual(['unknown app-queued', 'done', 1, 'IDLE']);

    const q = await chain();
    q.app.keeps = true;
    const e = await q.sign('dispatch', START);
    await q.wait(3);
    q.app.last.run = 'RUNNING';
    await q.wait(3);
    expect(await q.of(e)).toBe('given app-queued');
    q.app.last.say('words of the owner');
    q.app.last.finish();
    await q.wait(3);
    expect((await q.of(e)).slice(0, 20)).toBe('delivered app-ledger');
  });

  it('cases 14 and 38: what is refused is over at once, and says why', async () => {
    const c = await opened();
    c.says({ step: { kind: 'start' } });
    c.v.ledger.done.add(c.start.number);
    await c.wait(20);
    const claude = await c.sign('dispatch'), pause = await c.sign('pause');
    await c.wait(2);
    expect([await c.of(claude), await c.of(pause), c.mac.world.claudes.length]).toEqual(['not-done elsewhere antigravity-1', 'not-done app-cannot', 0]);
  });

  it('case 47: a launcher from before it: what is for Claude Code goes on, and a start for the App is refused', async () => {
    const c = new Chain(); // without the App in its config it is as one from before
    c.says({ step: { kind: 'start' } });
    const d = await c.sign('dispatch', START);
    await c.wait(3);
    expect([await c.of(d), c.v.verifier.launcher!.antigravity]).toEqual(['not-done not-allowed workspace', undefined]);
    await c.sign('dispatch');
    await c.wait(3);
    expect(c.v.verifier.launcher!.sessions).toHaveLength(1);
  });

  it('case 47: with it a step and a restart of a session of Claude Code are done as ever, and a message waits for the session to be at rest', async () => {
    const c = new Chain(), { sync, do: takes } = c.wire, refused: boolean[] = [];
    // It knows neither key, so that the verifier asks again without them (../launcher.ts; launcher.test.ts has that), and takes a message at rest alone.
    c.wire.sync = async ({ antigravity, leads, ...r }) => (refused.push(antigravity === true && leads === true), sync.call(c.wire, r));
    c.wire.do = async r => (JSON.parse(r.command).kind === 'message' && c.mac.world.last.status !== 'idle' ? { ok: false, code: 'wait', why: 'busy' } : takes.call(c.wire, r));
    await c.opened();
    const claude = c.mac.world.last, step = await c.sign('advance');
    await c.wait(2);
    const m = await c.sign('message');
    await c.wait(5);
    expect([await c.of(step), c.got(step), await c.of(m), c.got(m)]).toEqual(['delivered', 1, 'queued busy', 0]);
    claude.finish('做了');
    await c.wait(3);
    expect([await c.of(step), await c.of(m), c.got(m)]).toEqual(['done', 'delivered', 1]);
    claude.reply('样例');
    claude.finish();
    await c.wait(2);
    const again = await c.sign('restart');
    await c.wait(5);
    expect([await c.of(m), await c.of(again), c.mac.world.claudes.length, c.mac.world.last.resumed]).toEqual(['done replied', 'done', 2, true]);
    // And a step in the session that was opened anew.
    c.mac.world.last.finish();
    await c.wait(12);
    c.says({ step: { kind: 'open-batch', batch: 1 } });
    const next = await c.sign('advance', OPEN);
    await c.wait(3);
    c.mac.world.last.finish('做了');
    await c.wait(2);
    expect([await c.of(next), c.got(next), c.v.verifier.launcher!.antigravity, refused.every(Boolean)]).toEqual(['done', 1, undefined, true]);
  });
});

/** All that is in the files of a directory. */
const filesIn = (dir: string): string => (readdirSync(dir, { recursive: true }) as string[]).map(f => path.join(dir, f)).filter(f => statSync(f).isFile()).map(f => readFileSync(f, 'latin1')).join('\n');

describe('T04: with the atlas server and its ledger', () => {
  it('cases 9 and 43: from the server to the App and back; and of the token, the addresses and the ids of the App nothing is in a command, the verifier\'s files, the server\'s or the ledger\'s', async () => {
    const app = await fakeApp(), w = new Programs(undefined, app), { c } = w;
    ends.push(() => w.end());
    await w.start();
    const page = async (method: string, url: string, body?: unknown): Promise<any> => {
      const res = await fetch(w.server.pages + url, { method, headers: { 'X-authentik-username': 'test', origin: w.server.commands!.origin, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      expect(res.status, url).toBeLessThan(300);
      return res.json();
    };
    await vi.waitFor(async () => expect(await page('GET', '/api/commands')).toMatchObject({ open: true }), LIMIT);
    const sent: Command[] = [], stage = async (number: string) => (await page('GET', '/api/commands')).commands.find((x: { number: string }) => x.number === number)?.stage;
    const sign = async (kind: string, more: Parameters<Chain['command']>[1] = {}) => {
      const { command, brief } = await c.command(kind, more), { brief: _, ...d } = await c.v.delivery(command);
      sent.push(command);
      await page('POST', '/api/commands', { ...d, ...(brief === undefined ? {} : { brief }) });
      return (await identify(command)).number;
    };
    const until = (number: string, what: object) => vi.waitFor(async () => expect(await stage(number)).toMatchObject(what), LIMIT);
    const d = await sign('dispatch', START);
    await until(d, { at: 'delivered', reason: 'app-ledger' });
    const live = (await page('GET', '/api/live')).topics.launcher;
    expect(live).toMatchObject({ sessions: [], antigravity: { account: 1, sessions: [{ task: TASK, status: 'busy' }] } });

    await until(await sign('pause'), { at: 'not-done', reason: 'app-cannot' });
    app.login = THREE;
    const s = await sign('stop');
    await until(s, { at: 'queued', reason: 'app-account', detail: 'other' });
    app.fault = (_, body) => ({ then: { status: 500, body: { code: 'internal', message: JSON.stringify([TOKEN, ONE, body]) } } });
    await w.launcher();
    await until(s, { reason: 'app-unread' });
    app.fault = undefined;
    app.login = ONE;
    await until(s, { at: 'done' });
    await w.merged();
    expect(app.opens).toBe(1);
    // The next step, the answer to which is lost, and a restart whose first is no answer.
    app.fault = (m, body) => (m === 'SendUserCascadeMessage' ? { done: true, then: { status: 500, body: { code: 'internal', message: JSON.stringify([TOKEN, ONE, body]) } } } : undefined);
    const open = await sign('advance', OPEN);
    await until(open, { at: 'delivered', reason: 'app-ledger' });
    app.fault = (m, body) => (m === 'GetConversation' ? { then: { status: 200, body: { state: [TOKEN, ONE, body] } } } : undefined);
    expect(await w.agent.session('batch.open', TASK, { batch: 1, criteria: ['D1'], agents: OPEN.body.agents, tiers: OPEN.body.tiers, command: open })).toMatchObject({ ok: true });
    await until(open, { at: 'done' });
    const again = await sign('restart');
    await vi.waitFor(() => expect(app.calls.filter(x => x.method === 'CancelCascadeInvocation').length).toBeGreaterThan(1), LIMIT);
    app.fault = undefined;
    await until(again, { at: 'done' });
    expect(said(app)).toEqual([open, again]);

    const events = JSON.stringify((await httpServer(w.server.upload, w.server.ledgerToken).after(0)).events);
    const all = { commands: JSON.stringify(sent), verifier: filesIn(c.v.dir), server: filesIn(w.dir), agent: filesIn(w.agent.dir), events, live: JSON.stringify(await page('GET', '/api/live')), logs: [...w.log, ...c.v.log, ...c.mac.log, ...w.agent.log].join('\n') };
    expect([all.verifier.includes(d), all.server.includes(d), all.events.includes(d)]).toEqual([true, true, true]);
    for (const [where, text] of Object.entries(all)) for (const mark of [TOKEN, 'mark-', 'Mark-', ...app.talks.map(t => t.id)]) expect(text.includes(mark), `${where}: ${mark}`).toBe(false);
  });
});

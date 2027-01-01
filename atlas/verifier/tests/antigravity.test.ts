// A command for a session in the Antigravity App on its whole way (koine/0.4/A02/T04): the verifier and the launcher are the real ones, and the App is made up
// (launcher/tests/fake-app.ts). "Case n" is a row of progress/data/koine-0.4/a02-t04-cases.tsv. The launcher alone: launcher/tests/antigravity.test.ts.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signedSaid } from '../../launcher/prompts.ts';
import { FakeApp, MODEL, ONE, THREE, TOKEN, TWO } from '../../launcher/tests/fake-app.ts';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { httpServer } from '../../ledger/agent/server.ts';
import { quoted } from '../../shared/session-text.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify } from '../../shared/command/digest.ts';
import { Chain, START_BRIEF, TASK } from './chain.ts';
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

    const events = JSON.stringify((await httpServer(w.server.upload, w.server.ledgerToken).after(0)).events);
    const all = { commands: JSON.stringify(sent), verifier: filesIn(c.v.dir), server: filesIn(w.dir), agent: filesIn(w.agent.dir), events, live: JSON.stringify(await page('GET', '/api/live')), logs: [...w.log, ...c.v.log, ...c.mac.log, ...w.agent.log].join('\n') };
    expect([all.verifier.includes(d), all.server.includes(d), all.events.includes(d)]).toEqual([true, true, true]);
    for (const [where, text] of Object.entries(all)) for (const mark of [TOKEN, 'mark-', 'Mark-', ...app.talks.map(t => t.id)]) expect(text.includes(mark), `${where}: ${mark}`).toBe(false);
  });
});

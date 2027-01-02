// The whole way of what the owner signs, from the page (koine/0.4/A02/T01, case 72), at both sizes: the built site as the atlas server gives
// it, a passkey on a virtual authenticator, and the server, the ledger, its agent, the verifier and the launcher as they are
// (verifier/tests/programs.ts). The Claude Codes are objects, which do what the case says. With real ones it is tried by hand.
// How far its batch is the session reports through a channel server as the launcher installs it, beside that object (koine/0.4/A02/T02, cases 42, 43 and 47).
// Two things are not as he does them: the passkey is written into the registration as it is, and not enrolled (verifier/tests/enrol.test.ts has that); and
// the start record, which the session writes, is written by the test for it.
//
// It needs what the ledger's tests need (README, Local PostgreSQL), `npm ci` in verifier/ and launcher/, `npm run native:build`, and the site
// (`npm run build`). Without a PostgreSQL it is skipped, but for ATLAS_E2E_WHOLE: the job `whole` of the workflow has that.

import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { procOf } from '../ledger/agent/proc.ts';
import { listen, loadNative, PEERCRED_PATH } from '../ledger/agent/socket.ts';
import { ATLAS, git, install, Reporter } from '../ledger/live-bench.ts';
import { type LocalServer, TEST_PG } from '../ledger/local-server.ts';
import type { Command } from '../shared/command/command.ts';
import { stagePlanText } from '../tests/ledger/plan-fixture.ts';
import { COMMIT, ofKoine, putBundle, tellSessions } from './koine.ts';
import { expect, test } from './quiet.ts';
import { passkey } from './signing.ts';

/** What the case uses of the stand-in for the Antigravity App (launcher/tests/fake-app.ts), for the same reason as below. */
interface FakeApp { talks: { title: string; finish(): void; steps: { user?: string }[] }[]; asked(method: string): number; close(): Promise<void> }
interface Claude { id: string; name: string; resumed: boolean; got: { number: string; text: string }[]; finish(result?: string): void }
/** What the case uses of `Programs`. Its own type would bring the verifier into the type check of atlas/, which goes without the verifier's dependencies. */
interface Programs {
  dir: string;
  log: string[];
  server: LocalServer;
  agent: { agent: { refresh(): Promise<unknown>; handle(request: unknown, dir?: string): Promise<unknown>; d: { worktrees: string } }; signed(): { payload: Record<string, unknown> }[]; session(type: string, subject: string, payload: Record<string, unknown>): Promise<{ ok: boolean }> };
  c: { mac: { log: string[]; world: { claudes: Claude[]; running(): Claude[] } } };
  start(): Promise<unknown>;
  merged(): Promise<void>;
  end(): Promise<void>;
}

const TASK = 'koine/0.4/A02/T01', SOON = { timeout: 40_000 };

/** The channel server of the task's session, which writes from a worktree of the task by the plan of a checkout of koine; and how to end it. */
async function reporter({ agent: { agent } }: Programs): Promise<[Reporter, () => void]> {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'whole-'))), koine = join(dir, 'koine'), worktrees = join(dir, 'w'), socket = join(dir, 's'), native = loadNative(PEERCRED_PATH), { cwd, info } = procOf(native);
  for (const d of ['docs/governance', 'plans']) mkdirSync(join(koine, d), { recursive: true });
  writeFileSync(join(koine, 'docs/governance/metadata.md'), readFileSync(join(ATLAS, '../docs/governance/metadata.md')));
  writeFileSync(join(koine, 'plans/koine-0.4.md'), stagePlanText('koine', '0.4', [{ id: TASK }]));
  git('init', '-q', koine);
  git('-C', koine, 'add', '-A');
  git('-C', koine, 'commit', '-q', '-m', 'x');
  git('-C', koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git('-C', koine, 'worktree', 'add', '-q', '--detach', join(worktrees, 'koine/0.4-a02-t01'));
  agent.d.worktrees = worktrees;
  const server = await listen({ path: socket, owner: process.getuid!(), readPeer: native.peercred, mode: 0o600, peer: { started: pid => info(pid).start, cwd: async pid => cwd(pid) }, handle: (r, at) => agent.handle(r, at) });
  const made = new Reporter(install(join(dir, 'lib')), join(dir, 'c')), end = () => {
    made.stop();
    server.close();
    rmSync(dir, { recursive: true });
  };
  return [await made.start(join(dir, 'c'), TASK, { socket, agent: process.getuid!(), worktrees, projects: ['koine'], koine }, native.peercred), end];
}

/** The programs, with a passkey that this browser has; `app`: the Mac has the Antigravity App, which is a stand-in. */
async function programs(page: Page, app?: FakeApp): Promise<Programs> {
  const { key: pub, id } = await passkey(page), { x, y } = pub.export({ format: 'jwk' });
  const cose = Buffer.concat([Buffer.from('a5010203262001215820', 'hex'), Buffer.from(x!, 'base64url'), Buffer.from('225820', 'hex'), Buffer.from(y!, 'base64url')]);
  const key = { name: 'k1', id, publicKey: cose.toString('base64url'), backupEligible: false, label: 'test', added: new Date().toISOString() };
  const made = (await import(new URL('../verifier/tests/programs.ts', import.meta.url).href)) as { Programs: new (o: object, app?: FakeApp) => Programs };
  return new made.Programs({ key, site: join(ATLAS, 'dist'), commit: COMMIT }, app);
}
/** All of them are started, and their site has one task, which can be; `hush` ends what tells it of the Mac's sessions. */
async function site(page: Page, way: Programs) {
  await way.start();
  await putBundle(way.server, way.dir, core => ofKoine(core, TASK));
  const hush = await tellSessions(way.server, way.dir);
  // As the login before the server says it.
  await page.setExtraHTTPHeaders({ 'X-authentik-username': 'test' });
  const { origin } = way.server.commands!, open = (path: string) => page.goto(origin + path), confirmation = page.getByTestId('confirm');
  return {
    hush, open, confirmation, card: page.getByTestId('sign-card'), acts: page.getByTestId('next-acts'), press: () => confirmation.getByRole('button', { name: '签名并发送' }).click(),
    /** The owner's commands in the ledger, in the order they came there. */
    signed: async () => {
      await way.agent.agent.refresh();
      return way.agent.signed().map(e => e.payload.command as Command);
    },
    says: async (number: string, what: string) => {
      await open('/commands');
      await expect(page.locator(`[data-command="${number}"]`)).toContainText(what, SOON);
    },
  };
}

test.use({ contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure' });

test('one signature starts a task in a session, one opens its batch there, and it is stopped, opened again and restarted (case 72)', async ({ page, isMobile }) => {
  test.skip(!process.env[TEST_PG] && !process.env.ATLAS_E2E_WHOLE, 'needs the temporary PostgreSQL of the ledger\'s tests');
  test.setTimeout(240_000);
  const way = await programs(page), { world } = way.c.mac;
  let hush = () => {}, end = () => {};
  try {
    const { open, card, confirmation, acts, press, signed, says, ...its } = await site(page, way);
    hush = its.hush;
    /** Read it once more and sign it. The one session gets it, its `nth`, as he was shown it: its number. */
    const signs = async (nth: number) => {
      await card.getByRole('button', { name: '看一遍再签' }).click();
      const shown = await confirmation.locator('[data-cell="brief"]').innerText();
      await press();
      await expect.poll(() => world.claudes.map(c => c.got.length), SOON).toEqual([nth]);
      const { number, text } = world.claudes[0].got[nth - 1];
      expect(text).toContain(shown);
      return number;
    };

    // 开工: the account is his to choose, and a session is opened there. The task's page says that it has one now.
    await open(`/e/${TASK}`);
    await acts.getByRole('button', { name: '开工' }).click(SOON);
    await card.getByText('Claude Code 1 · alpha').click();
    const start = await signs(1), [claude] = world.claudes;
    await expect(acts.locator('[data-cell="own"]')).toContainText('忙', SOON);
    await says(start, '送到了，等会话回报');
    await way.merged();
    claude.finish('做了');
    await says(start, '照做了');

    // 开第 1 批: into the same session, which writes the batch with the number of the command.
    await open(`/e/${TASK}`);
    await acts.getByRole('button', { name: '开第 1 批' }).click(SOON);
    const batch = await signs(2);
    await expect(acts.getByTestId('signed')).toContainText('送到了，等会话回报', SOON);
    const { agents, tiers } = (await signed()).at(-1)!.body, [session, stop] = await reporter(way), opens = { batch: 1, phase: 'opened', agents, tiers, command: batch, basis: 'OD-D727' };
    end = stop;
    await session.stage({ ...opens, criteria: ['D1', 'D9'] });
    await session.stage({ ...opens, criteria: ['D1'] });
    claude.finish('做了');
    await says(batch, '照做了');

    // The board stays open while the session goes on.
    await open('/board');
    if (isMobile) await page.locator('[data-lane="koine"] [data-cell="fold"]').tap(SOON);
    const cell = page.locator(`[data-card="${TASK}"] [data-cell="phase"]`);
    await expect(cell).toContainText('开了批', SOON);
    for (const [phase, word] of [[{ phase: 'implementing' }, '实现中'], [{ phase: 'review', round: 1, edge: 'out' }, '第 1 轮审查']] as const) {
      await session.stage({ batch: 1, ...phase });
      await expect(cell).toContainText(word, SOON);
    }
    expect(session.reports.map(r => r.said.replace(/seq \d+/, 'seq'))).toEqual([
      expect.stringMatching(/^第 1 批 opened。台账：没有写成，计划里这个任务没有这样的判据：D9。/), ...['opened', 'implementing', 'review 第 1 轮 out'].map(s => `第 1 批 ${s}。台账：记进了（seq）`),
    ]);

    // 停止, 重启 of what is stopped, 重启 of what runs: the same conversation each time, and one process at most.
    await open('/sessions');
    const one = page.locator(`[data-session="${claude.name}"]`);
    /** What is opened again is told so, and is at work until it has read that. */
    const act = async (name: string, processes: number, status: string) => {
      await one.getByRole('button', { name }).click(SOON);
      await press();
      await expect.poll(() => [world.claudes.length, world.running().length], SOON).toEqual([processes, status === 'stopped' ? 0 : 1]);
      if (status !== 'stopped') {
        const back = world.claudes.at(-1)!;
        await expect.poll(() => back.got.length, SOON).toBe(1);
        back.finish();
      }
      await expect(one).toHaveAttribute('data-status', status, SOON);
    };
    await act('停止', 1, 'stopped');
    await act('重启', 2, 'idle');
    await act('重启', 3, 'idle');
    expect(world.claudes.map(c => [c.id, c.resumed])).toEqual([[claude.id, false], [claude.id, true], [claude.id, true]]);
    await open('/commands');
    await expect(page.locator('[data-command]').filter({ hasText: '照做了' })).toHaveCount(5, SOON);

    // What the ledger has of it are the two that it counts, and each came to the session once.
    expect((await signed()).map(c => c.kind)).toEqual(['dispatch', 'advance']);
    const got = world.claudes.flatMap(c => c.got.map(m => m.number));
    expect([start, batch].map(number => got.filter(n => n === number).length)).toEqual([1, 1]);
  } catch (e) {
    console.log([...way.log, ...way.c.mac.log].join('\n'));
    throw e;
  } finally {
    hush();
    end();
    await way.end();
  }
});

test('one signature starts a task in the Antigravity App, one opens its batch there, and it is stopped (koine/0.4/A02/T04, case 9)', async ({ page }) => {
  test.skip(!process.env[TEST_PG] && !process.env.ATLAS_E2E_WHOLE, 'needs the temporary PostgreSQL of the ledger\'s tests');
  test.setTimeout(240_000);
  const { FakeApp: Stand } = (await import(new URL('../launcher/tests/fake-app.ts', import.meta.url).href)) as { FakeApp: { start(): Promise<FakeApp> } };
  const app = await Stand.start(), way = await programs(page, app);
  let hush = () => {};
  try {
    const { open, card, confirmation, acts, press, signed, says, ...its } = await site(page, way);
    hush = its.hush;
    /** Read it once more and sign it; what the App's one session was told, its `nth`, is what he was shown. */
    const signs = async (nth: number) => {
      await card.getByRole('button', { name: '看一遍再签' }).click();
      const shown = await confirmation.locator('[data-cell="brief"]').innerText();
      await press();
      const told = () => app.talks.map(t => t.steps.flatMap(s => s.user ?? []));
      await expect.poll(() => told().map(t => t.length), SOON).toEqual([nth]);
      // Each line of what was signed has a mark before it there.
      const text = told()[0][nth - 1];
      expect(text.replace(/^\| /gm, '')).toContain(shown);
      return /编号 (\S+)，第 1 次送/.exec(text)![1];
    };

    await open(`/e/${TASK}`);
    await acts.getByRole('button', { name: '开工' }).click(SOON);
    await expect(card.getByRole('radio', { name: /^Antigravity 2/ })).toBeDisabled();
    // Shut until the site has heard who is signed in.
    const account = card.getByRole('radio', { name: /^Antigravity 1/ });
    await expect(account).toBeEnabled(SOON);
    await account.check();
    const start = await signs(1);
    await expect(acts.locator('[data-cell="own"]')).toContainText(/Antigravity 1.*忙/, SOON);
    await expect(acts.getByRole('button', { name: '先停一下' })).toBeDisabled();
    await way.merged();
    await says(start, '照做了');
    app.talks[0].finish();

    await open(`/e/${TASK}`);
    await expect(acts.locator('[data-cell="own"]')).toContainText('空闲', SOON);
    await acts.getByRole('button', { name: '开第 1 批' }).click(SOON);
    const batch = await signs(2), { agents, tiers } = (await signed()).at(-1)!.body;
    expect(await way.agent.session('batch.open', TASK, { batch: 1, criteria: ['D1'], agents, tiers, command: batch })).toMatchObject({ ok: true });
    await says(batch, '照做了');

    await open('/sessions');
    const one = page.locator('#controlled [data-product="antigravity"]');
    await expect(one).toHaveAttribute('data-status', 'busy', SOON);
    await one.getByRole('button', { name: '停止' }).click();
    await press();
    await expect(one).toHaveAttribute('data-status', 'idle', SOON);
    await open('/commands');
    await expect(page.locator('[data-command]').filter({ hasText: '照做了' })).toHaveCount(3, SOON);

    expect((await signed()).map(c => [c.kind, c.body.workspace])).toEqual([['dispatch', 'antigravity'], ['advance', undefined]]);
    expect(['CreateConversation', 'SendUserCascadeMessage'].map(app.asked)).toEqual([1, 1]);
    expect(way.c.mac.world.claudes).toEqual([]);
  } catch (e) {
    console.log([...way.log, ...way.c.mac.log].join('\n'));
    throw e;
  } finally {
    hush();
    await way.end();
    await app.close();
  }
});

// The whole way of what the owner signs, from the page (koine/0.4/A02/T01, case 72), at both sizes: the built site as the atlas server gives
// it, a passkey on a virtual authenticator, and the server, the ledger, its agent, the verifier and the launcher as they are
// (verifier/tests/programs.ts). The Claude Codes are objects, which do what the case says. With real ones it is tried by hand.
// Two things are not as he does them: the passkey is written into the registration as it is, and not enrolled (verifier/tests/enrol.test.ts has that); and
// the start record and `batch.open`, which the sessions write, are written by the test for them.
//
// It needs what the ledger's tests need (README, Local PostgreSQL), `npm ci` in verifier/ and launcher/, `npm run native:build`, and the site
// (`npm run build`). Without a PostgreSQL it is skipped, but for ATLAS_E2E_WHOLE: the job `whole` of the workflow has that.

import { join } from 'node:path';
import { ATLAS } from '../ledger/live-bench.ts';
import { type LocalServer, TEST_PG } from '../ledger/local-server.ts';
import type { Command } from '../shared/command/command.ts';
import { COMMIT, ofKoine, putBundle, tellSessions } from './koine.ts';
import { expect, test } from './quiet.ts';
import { passkey } from './signing.ts';

interface Claude { id: string; name: string; resumed: boolean; got: { number: string; text: string }[]; finish(result?: string): void }
/** What the case uses of `Programs`. Its own type would bring the verifier into the type check of atlas/, which goes without the verifier's dependencies. */
interface Programs {
  dir: string;
  log: string[];
  server: LocalServer;
  agent: { agent: { refresh(): Promise<unknown> }; signed(): { payload: Record<string, unknown> }[]; session(type: string, subject: string, payload: object): Promise<{ ok: boolean }> };
  c: { mac: { log: string[]; world: { claudes: Claude[]; running(): Claude[] } } };
  start(): Promise<unknown>;
  merged(): Promise<void>;
  end(): Promise<void>;
}

const TASK = 'koine/0.4/A02/T01', SOON = { timeout: 40_000 };

test.use({ contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure' });

test('one signature starts a task in a session, one opens its batch there, and it is stopped, opened again and restarted (case 72)', async ({ page }) => {
  test.skip(!process.env[TEST_PG] && !process.env.ATLAS_E2E_WHOLE, 'needs the temporary PostgreSQL of the ledger\'s tests');
  test.setTimeout(240_000);
  const { key: pub, id } = await passkey(page), { x, y } = pub.export({ format: 'jwk' });
  const cose = Buffer.concat([Buffer.from('a5010203262001215820', 'hex'), Buffer.from(x!, 'base64url'), Buffer.from('225820', 'hex'), Buffer.from(y!, 'base64url')]);
  const key = { name: 'k1', id, publicKey: cose.toString('base64url'), backupEligible: false, label: 'test', added: new Date().toISOString() };
  const made = (await import(new URL('../verifier/tests/programs.ts', import.meta.url).href)) as { Programs: new (o: object) => Programs };
  const way = new made.Programs({ key, site: join(ATLAS, 'dist'), commit: COMMIT }), { world } = way.c.mac;
  let hush = () => {};
  try {
    await way.start();
    await putBundle(way.server, way.dir, core => ofKoine(core, TASK));
    hush = await tellSessions(way.server, way.dir);
    // As the login before the server says it.
    await page.setExtraHTTPHeaders({ 'X-authentik-username': 'test' });
    const { origin } = way.server.commands!, open = (path: string) => page.goto(origin + path);
    const card = page.getByTestId('sign-card'), confirmation = page.getByTestId('confirm'), acts = page.getByTestId('next-acts');
    const press = () => confirmation.getByRole('button', { name: '签名并发送' }).click();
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
    /** The owner's commands in the ledger, in the order they came there. */
    const signed = async () => {
      await way.agent.agent.refresh();
      return way.agent.signed().map(e => e.payload.command as Command);
    };
    const says = async (number: string, what: string) => {
      await open('/commands');
      await expect(page.locator(`[data-command="${number}"]`)).toContainText(what, SOON);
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
    const { agents, tiers } = (await signed()).at(-1)!.body;
    expect(await way.agent.session('batch.open', TASK, { batch: 1, criteria: ['D1'], agents, tiers, command: batch })).toMatchObject({ ok: true });
    claude.finish('做了');
    await says(batch, '照做了');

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
    await way.end();
  }
});

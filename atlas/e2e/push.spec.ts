// The owner's phones that are told of a question (koine/0.4/A02/T03, cases 52 and 53), at both sizes: the built site as the atlas server gives it, and with that its login, its
// rules for what a page may load and the files that need no login; the ledger and its agent (verifier/tests/programs.ts); the loop that sends, with a push service of
// this machine (verifier/tests/phones.ts). What that gets is given to the browser as if the service had brought it, and the browser shows it. Two things are stand-ins,
// for a test has neither: a registration with a push service, and the press on a notification.
//
// A notification is shown by the whole Chromium alone, not by its headless shell. So the workflow's job `whole` runs this and the shards do not (ci.txt, at the end); it
// needs what whole.spec.ts does.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';
import { ATLAS } from '../ledger/live-bench.ts';
import { type LocalServer, TEST_PG } from '../ledger/local-server.ts';
import { COMMIT, ofKoine, putBundle } from './koine.ts';
import { expect, test } from './quiet.ts';

const TASK = 'koine/0.4/A02/T03', SOON = { timeout: 20_000 };
/** What is used of the verifier's: their own types would bring it into the type check of atlas/, which goes without its dependencies. */
interface Programs { dir: string; log: string[]; server: LocalServer; agent: { asks(q: { decision: string }): Promise<unknown> }; start(): Promise<unknown>; end(): Promise<void> }
interface Endpoint { endpoint: string; p256dh: string; auth: string }
interface Service { got: { url: string; body: Buffer }[]; answers: () => number; reach: object; start(): Promise<Service>; stop(): void }
type Push = (o: object, signal: AbortSignal) => Promise<void>;
/** What a browser has; the types here are Node's. */
declare const self: any;
const from = async <T>(file: string) => (await import(new URL(`../verifier/${file}.ts`, import.meta.url).href)) as T;

test.use({ channel: 'chromium', contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure' });

/** As the push services would register this browser: the registration is kept in its storage, as the browser keeps one. */
async function stands(context: BrowserContext, phones: readonly Endpoint[]): Promise<void> {
  await context.addInitScript(given => {
    const at = (name: string) => localStorage.getItem(`test:${name}`);
    const made = () => {
      if (at('phone') === null) return null;
      const { endpoint, p256dh, auth } = given[Number(at('phone'))], key = Uint8Array.from(JSON.parse(at('key')!) as number[]).buffer;
      return { endpoint, options: { applicationServerKey: key }, toJSON: () => ({ endpoint, keys: { p256dh, auth } }), unsubscribe: async () => (localStorage.removeItem('test:phone'), true) };
    };
    Object.assign(self.PushManager.prototype, {
      getSubscription: async () => made(),
      subscribe: async (o: { applicationServerKey: Uint8Array }) => {
        if (at('phone') === null) {
          localStorage.setItem('test:phone', String(Number(at('next') ?? 0)));
          localStorage.setItem('test:next', String(Number(at('next') ?? 0) + 1));
          localStorage.setItem('test:key', JSON.stringify([...o.applicationServerKey]));
        }
        return made();
      },
    });
  }, phones as Endpoint[]);
}

/** The site with a verifier's loop beside it, and how to end all that. */
async function site() {
  const { Programs } = await from<{ Programs: new (o: object) => Programs }>('tests/programs'), { Phone, PushService } = await from<{ Phone: new (e: string) => Endpoint & { open(b: Buffer): string }; PushService: new () => Service }>('tests/phones');
  const { makeKeys, sendPushes } = await from<{ makeKeys: (dir: string, again: boolean) => unknown; sendPushes: Push }>('pushes');
  const key = { name: 'k1', id: 'AAAA', publicKey: 'AAAA', backupEligible: false, label: 'test', added: '2027-01-15T08:00:00Z' };
  const way = new Programs({ key, site: join(ATLAS, 'dist'), commit: COMMIT }), service = await new PushService().start(), dir = mkdtempSync(join(tmpdir(), 'push-')), stop = new AbortController(), clock = { now: Date.now };
  let pushes = Promise.resolve();
  const end = async () => {
    stop.abort();
    await pushes;
    service.stop();
    await way.end();
    rmSync(dir, { recursive: true });
  };
  try {
    await way.start();
    await putBundle(way.server, way.dir, core => ofKoine(core, TASK));
    const { commands, upload } = way.server, state = join(dir, 'state');
    mkdirSync(state, { mode: 0o700 });
    makeKeys(state, false);
    writeFileSync(join(dir, 'push.json'), '{"task":0,"others":0}');
    pushes = sendPushes({ config: { state, origins: [commands!.origin] }, file: join(dir, 'config.json'), server: upload, token: commands!.token, log: (l: string) => void way.log.push(l), now: () => clock.now(), reach: service.reach }, stop.signal);
    const phones = Array.from({ length: 8 }, (_, i) => new Phone(`https://web.push.apple.com/sample-${i}`));
    /** What the service got as the nth, opened. */
    const nth = (n: number) => phones.find(p => p.endpoint === service.got[n].url)!.open(service.got[n].body);
    return { way, service, phones, origin: commands!.origin, clock, nth, end };
  } catch (e) {
    await end();
    throw e;
  }
}
type Site = Awaited<ReturnType<typeof site>>;

const here = (page: Page) => page.locator('#phones [data-cell="here"]');
/** As the login before the server says it. */
const LOGIN = { 'X-authentik-username': 'test' };
async function opened(page: Page, { origin, phones }: Site): Promise<void> {
  await stands(page.context(), phones);
  await page.context().grantPermissions(['notifications'], { origin });
  await page.setExtraHTTPHeaders(LOGIN);
  await page.goto(`${origin}/commands`);
}
/** Skipped without a PostgreSQL, but for the job that has one. */
const needs = () => test.skip(!process.env[TEST_PG] && !process.env.ATLAS_E2E_WHOLE, 'needs the temporary PostgreSQL of the ledger\'s tests');

test('koine/0.4/A02/T03, case 52: a phone turns its notifications on, and what is sent is shown there, without the login and with nothing of the site, and opens 待你决定', async ({ page, context }) => {
  needs();
  test.setTimeout(120_000);
  const at = await site(), { service, origin } = at;
  try {
    await opened(page, at);
    await expect(here(page)).toHaveAttribute('data-here', 'off', SOON);
    await page.getByRole('button', { name: '打开通知' }).click();
    await expect(here(page)).toHaveText('这台手机的通知：开着', SOON);
    await expect(page.getByRole('button', { name: '打开通知' })).toHaveCount(0);
    await page.getByText('登记了 1 台').click();
    await page.getByRole('button', { name: '发一条测试' }).click();
    await expect(page.locator('#phones [data-cell="all"]')).toContainText('通知已经发给 1 台', SOON);
    await expect(page.getByRole('button', { name: '发一条测试' })).toBeEnabled(SOON);
    at.clock.now = () => Date.parse('2027-01-15T08:00:01Z'); // when the agent of the tests asks
    await at.way.agent.asks({ decision: 'OD-D990' });
    await expect.poll(() => service.got.length, SOON).toBe(2);

    const cdp = await context.newCDPSession(page), ids: string[] = [];
    cdp.on('ServiceWorker.workerRegistrationUpdated', e => ids.push(...e.registrations.map(r => r.registrationId)));
    await cdp.send('ServiceWorker.enable');
    await expect.poll(() => ids.length).toBeGreaterThan(0);
    // Chromium forgets a notification that is not on the screen yet when somebody asks which there are: so nobody asks before it has been shown. The site never asks.
    const [worker] = context.serviceWorkers(), did = () => worker.evaluate(() => self.did as number);
    await worker.evaluate(() => {
      const show = self.registration.showNotification.bind(self.registration);
      self.did = 0;
      self.registration.showNotification = async (...a: unknown[]) => (await show(...a), void (self.did += 1));
    });
    const brings = async (n: number) => {
      const had = await did();
      await cdp.send('ServiceWorker.deliverPushMessage', { origin, registrationId: ids.at(-1)!, data: at.nth(n) });
      await expect.poll(did, SOON).toBe(had + 1);
    };
    const shown = () => page.evaluate(async () => (await (await self.navigator.serviceWorker.ready).getNotifications()).map((n: { title: string; body: string }) => [n.title, n.body]));
    await brings(0);
    await expect.poll(shown, SOON).toEqual([['atlas', '测试通知']]);
    // The login is over.
    await page.setExtraHTTPHeaders({});
    expect(await page.evaluate(async () => (await fetch('/api/push')).status)).toBe(401);
    await brings(1);
    await expect.poll(async () => (await shown()).toSorted(), SOON).toEqual([['atlas', '测试通知'], ['koine', '有一道题']]);

    const pressed = await worker.evaluate(async () => {
      const opened: string[] = [];
      Object.defineProperty(self.clients, 'openWindow', { value: async (url: string) => void opened.push(url) });
      const notification = (await self.registration.getNotifications()).find((n: { title: string }) => n.title === 'koine');
      self.dispatchEvent(new self.NotificationEvent('notificationclick', { notification }));
      return { opened, left: (await self.registration.getNotifications()).length as number, fetched: performance.getEntriesByType('resource').map(r => r.name) };
    });
    expect(pressed).toEqual({ opened: [`${origin}/decisions`], left: 1, fetched: [] });
    await page.setExtraHTTPHeaders(LOGIN);
    await page.goto(pressed.opened[0]);
    await expect(page.getByRole('heading', { level: 1, name: '待你决定' })).toBeVisible(SOON);
  } catch (e) {
    console.log(at.way.log.join('\n'));
    throw e;
  } finally {
    await at.end();
  }
});

test('koine/0.4/A02/T03, case 53: what a phone lacks, and that it is told no more, has a sentence each, and no button that does nothing', async ({ page, browser }) => {
  needs();
  test.setTimeout(120_000);
  const at = await site(), { service, origin } = at;
  const press = (name: string) => page.getByRole('button', { name, exact: true }).click();
  try {
    await opened(page, at);
    for (const [what, lacks, word] of [
      ['home-screen', () => void Object.defineProperty(self.navigator, 'standalone', { value: false }), '要先把网站加到主屏幕，从那里打开，才能打开通知'],
      ['no-push', () => void Reflect.deleteProperty(self, 'PushManager'), '这个浏览器没有推送，打不开通知'],
      ['denied', () => void Object.defineProperty(self.Notification, 'permission', { get: () => 'denied' }), '这台手机不许这个网站发通知'],
    ] as const) {
      const other = await browser.newContext({ extraHTTPHeaders: LOGIN }), its = await other.newPage();
      await its.addInitScript(lacks);
      await its.goto(`${origin}/commands`);
      await expect(here(its), what).toHaveAttribute('data-here', what, SOON);
      await expect(here(its), what).toContainText(word);
      await expect(its.locator('#phones').getByRole('button')).toHaveCount(0);
      await other.close();
    }

    // He is asked, and refuses.
    const other = await browser.newContext({ extraHTTPHeaders: LOGIN }), its = await other.newPage();
    await its.addInitScript(() => {
      let permission = 'default';
      Object.defineProperty(self.Notification, 'permission', { get: () => permission });
      self.Notification.requestPermission = async () => (permission = 'denied');
    });
    await its.goto(`${origin}/commands`);
    await its.getByRole('button', { name: '打开通知' }).click();
    await expect(here(its)).toContainText('这台手机不许这个网站发通知', SOON);
    await expect(its.locator('#phones').getByRole('button')).toHaveCount(0);
    await other.close();

    // What the page reads meanwhile does not come: it is on all the same.
    await page.route('**/api/push', async r => {
      if (r.request().method() !== 'GET') return r.continue();
      await new Promise(resolve => setTimeout(resolve, 1000));
      await r.abort();
    });
    await press('打开通知');
    await expect(here(page)).toHaveAttribute('data-here', 'on', SOON);
    await expect(page.locator('#phones')).toContainText('没有读到', SOON);
    await expect(here(page)).toHaveAttribute('data-here', 'on');
    await page.unroute('**/api/push');
    // The registration is gone from the phone.
    await page.evaluate(() => localStorage.removeItem('test:phone'));
    await page.reload();
    await expect(here(page)).toHaveText('这台要重新打开通知', SOON);
    await press('重新打开通知');
    await expect(here(page)).toHaveAttribute('data-here', 'on', SOON);
    await expect(page.getByText('登记了 1 台')).toBeVisible();
    // The push service knows it no more; then it does not know the key.
    await page.getByText('登记了 1 台').click();
    for (const [status, word] of [[410, '这台要重新打开通知'], [403, '通知停了：推送的钥匙不对']] as const) {
      service.answers = () => status;
      await press('发一条测试');
      await expect(here(page)).toHaveText('这台要重新打开通知', SOON);
      await expect(page.locator('#phones')).toContainText(word);
      await expect(page.getByRole('button', { name: '发一条测试' })).toHaveCount(0);
      service.answers = () => 201;
      await press('重新打开通知');
      await expect(here(page)).toHaveAttribute('data-here', 'on', SOON);
    }
    service.answers = () => 413;
    await press('发一条测试');
    await expect(page.locator('[data-phone]')).toContainText('通知没有发成：推送服务答 413', SOON);
    await expect(page.locator('[data-phone]')).toContainText(`从 ${new URL(origin).host} 打开`);
    // At another page of the site it says that it is still there.
    const seen = () => page.evaluate(async () => ((await (await fetch('/api/push')).json()) as { phones: { seen: string }[] }).phones[0].seen), before = await seen();
    await page.goto(`${origin}/decisions`);
    await expect.poll(async () => (await seen()) > before, SOON).toBe(true);

    await page.goto(`${origin}/commands`);
    await press('去掉');
    await expect(here(page)).toHaveAttribute('data-here', 'off', SOON);
    await expect(page.locator('[data-phone]')).toHaveCount(0);
    expect(await page.evaluate(() => [localStorage.getItem('test:phone'), localStorage.getItem('atlas:phone')])).toEqual([null, null]);
  } catch (e) {
    console.log(at.way.log.join('\n'));
    throw e;
  } finally {
    await at.end();
  }
});

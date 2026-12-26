// The page on its live channel (src/data/live.ts): the live strip of the top bar and the mark on the
// refresh button. The case answers GET /api/live (./channel.ts). The ledger is the samples' (tests/fixtures/ledger/).

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { replay, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import type { Core } from '../shared/model.ts';
import { after, BUILD, Channel, mark } from './channel.ts';
import { expect, test } from './quiet.ts';

const read = <T>(file: string) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')) as T;
const spec = read<LedgerSpec>('tests/fixtures/ledger/spec.json');
const events = read<LedgerEvent[]>('tests/fixtures/ledger/events.json');
let coreCache: Core | undefined;
const core = () => (coreCache ??= read<Core>('public/data/core.json'));
/** The commit of koine's main the bundle was made from, as the strip shows it. */
const main = () => core().repos.find(r => r.key === 'casxi-build')!.head.slice(0, 7);

const OTHER_BUILD = 'b'.repeat(40);
/** The answer to a load from the top at `seq`. */
const top = (seq: number, o: Record<string, unknown> = {}) => ({
  build: BUILD, mark: mark(1), topics: {}, seq, hash: events[seq - 1].hash, at: events[seq - 1].at, spec, projection: replay(spec, events.slice(0, seq)), ...o,
});
/** The answer that brings the events after `from` up to `to`. */
const more = (from: number, to: number, o: Record<string, unknown> = {}) => ({ build: BUILD, mark: mark(1), events: events.slice(from, to), topics: {}, ...o });

/** The page after its first load from the top, at event 70; `seq`: the number the server gives for it. */
async function follow(page: Page, path = '/', seq = 70) {
  const channel = new Channel();
  await channel.open(page);
  await page.goto(path);
  await (await channel.asked('')).fulfill({ json: top(70, { seq }) });
  const strip = page.getByTestId('live-strip').filter({ visible: true });
  await expect(strip.getByTestId('live-strip-seq')).toHaveText(String(seq));
  // The request for the last events, which the strip does not use. Those of another `seq` do not fit: the page goes on without.
  await (await channel.asked(after(Math.max(0, seq - 500)))).fulfill({ json: more(0, 70) });
  return { channel, strip, button: page.getByTestId('refresh-button').filter({ visible: true }) };
}

test('the strip shows the seq, the time and main\'s commit, and follows a new event', async ({ page, isMobile }) => {
  const { channel, strip } = await follow(page);
  await expect(strip).toHaveAccessibleName(`台账 70 · 该条事件 2026-12-04 21:09 · main ${main()} · 实时`);
  await expect(strip).toHaveAttribute('title', `台账 70 · 该条事件 2026-12-04 21:09 · main ${main()} · 实时`);
  const time = strip.getByTestId('live-strip-time');
  await expect(time).toBeVisible();
  await expect(time).toHaveText('2026-12-04 21:09');
  await expect(strip.getByTestId('live-strip-main')).toHaveText(`main ${main()}`);
  await expect(strip.getByTestId('live-strip-main')).toBeVisible();
  // On a phone there is width for the time of day; its date is in the name.
  await expect(time.getByText('2026-12-04')).toBeVisible({ visible: !isMobile });
  await expect(strip.getByTestId('live-strip-dot')).toBeVisible();

  await (await channel.asked(after(70))).fulfill({ json: more(70, 72) });
  await expect(strip.getByTestId('live-strip-seq')).toHaveText('72');
  await expect(time).toHaveText('2026-12-04 21:11');
  await expect(strip).toHaveAccessibleName(`台账 72 · 该条事件 2026-12-04 21:11 · main ${main()} · 实时`);
  await channel.asked(after(72)); // and waits for the next one
});

test('on a phone the strip is one line under the name while the channel is up', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the strip of a desktop has the room it takes');
  const { strip } = await follow(page, '/', 14569);
  await expect(strip.getByText('台账')).toBeVisible();
  await expect(strip.getByTestId('live-strip-main')).toHaveText(`main ${main()}`);
  await expect(strip.getByTestId('live-strip-main').getByText('main')).toBeVisible();
  const middles = await Promise.all(['seq', 'time', 'main'].map(async part => {
    const box = (await strip.getByTestId(`live-strip-${part}`).boundingBox())!;
    return box.y + box.height / 2;
  }));
  expect(Math.max(...middles) - Math.min(...middles), 'the seq, the time and the commit are on one line').toBeLessThan(4);
});

test('an interruption is marked and what was read stays; then the page goes on from there', async ({ page }) => {
  const { channel, strip } = await follow(page);
  const word = strip.getByText('已中断');
  await expect(word).toHaveCount(0);
  await (await channel.asked(after(70))).abort('connectionreset');
  await expect(word).toBeVisible();
  await expect(strip).toHaveAttribute('data-phase', 'retrying');
  await expect(strip.getByTestId('live-strip-seq')).toHaveText('70');
  await expect(strip).toHaveAccessibleName(/^台账 70 · .* · 已中断（自 .*）/);
  // Still interrupted while the server cannot answer.
  await (await channel.asked(after(70))).fulfill({ status: 503, headers: { 'retry-after': '5' }, json: { error: 'not available now, ask again' } });
  const again = await channel.asked(after(70));
  await expect(word).toBeVisible();
  await again.fulfill({ json: more(70, 73) });
  await expect(strip.getByTestId('live-strip-seq')).toHaveText('73');
  await expect(word).toHaveCount(0);
  await expect(strip).toHaveAttribute('data-phase', 'live');
});

test('in the background the page asks nothing; back in front it goes on from there', async ({ page }) => {
  const { channel, strip } = await follow(page);
  const hide = (hidden: boolean) =>
    page.evaluate(`(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => ${hidden} });
      document.dispatchEvent(new Event('visibilitychange'));
    })()`);
  await channel.asked(after(70)); // never answered
  const count = channel.count;
  await hide(true);
  await page.waitForTimeout(1500);
  expect(channel.count).toBe(count);
  // The page has one request at a time: that it asks again says that it had ended the one before.
  await hide(false);
  await (await channel.asked(after(70))).fulfill({ json: more(70, 71) });
  await expect(strip.getByTestId('live-strip-seq')).toHaveText('71');
  expect(channel.count).toBeLessThanOrEqual(count + 2);
});

test('an expired login is said, and the page stays', async ({ page }) => {
  const { channel, strip } = await follow(page);
  await (await channel.asked(after(70))).fulfill({ status: 401, json: { error: 'login required' } });
  await expect(strip.getByText('登录过期')).toBeVisible();
  await expect(strip.getByTestId('live-strip-seq')).toHaveText('70');
  expect(new URL(page.url()).pathname).toBe('/');
});

test('a new bundle, then a new version of the site, mark the refresh button', async ({ page }) => {
  const { channel, strip, button } = await follow(page);
  await expect(button).toHaveAccessibleName('刷新');
  const status = { pusher: null, current: { id: 'b', uploadedAt: '2099-01-01T08:00:00Z', generatedAt: '2099-01-01T00:00:00-08:00' } };
  await (await channel.asked(after(70))).fulfill({ json: more(70, 70, { mark: mark(2), topics: { status } }) });
  await expect(button).toHaveAccessibleName('刷新（有新数据）');
  // The server restarts with another version: the page loads from the top and says that it is an old one.
  await (await channel.asked(after(70, 2))).fulfill({ json: more(70, 71, { build: OTHER_BUILD }) });
  await (await channel.asked('')).fulfill({ json: top(72, { build: OTHER_BUILD }) });
  await expect(strip.getByTestId('live-strip-seq')).toHaveText('72');
  await expect(button).toHaveAccessibleName('刷新（有新版本）');
  // A click loads the page again, whatever /api/status says of the data (the dev server's says nothing).
  const reloaded = page.waitForRequest(/\/data\/(core|docs\/board)\.json/); // a phone's first file is the second
  await button.click();
  await reloaded;
  await (await channel.asked('')).fulfill({ json: top(72, { build: OTHER_BUILD }) });
  await expect(button).toHaveAccessibleName('刷新');
});

test('without a ledger on the server the strip shows the seq the bundle was read at', async ({ page }) => {
  // The dev server's own answer (vite.config.ts): no ledger.
  test.skip(!core().ledger, 'the bundle read no ledger');
  let asked = 0;
  page.on('request', r => {
    if (new URL(r.url()).pathname.endsWith('/api/live')) asked++;
  });
  await page.goto('/');
  const strip = page.getByTestId('live-strip').filter({ visible: true });
  await expect(strip).toHaveAttribute('data-phase', 'live');
  await expect(strip.getByTestId('live-strip-seq')).toHaveText(String(core().ledger!.seq));
  await expect(strip).toHaveAccessibleName(`台账 ${core().ledger!.seq}（数据包所读） · main ${main()}`);
  await expect(strip.getByTestId('live-strip-dot')).toHaveCount(0);
  // It holds the page's second request, as the server does: the page does not ask on and on.
  await page.waitForTimeout(1500);
  expect(asked).toBe(2);
});

interface Box { left: number; right: number; top: number; bottom: number }

test('at every width the bar keeps its height and its buttons, and shows the seq, the time and main\'s commit', async ({ page, isMobile }) => {
  // The longest strip (an expired login, a seq of six digits) beside the longest 截至 button (a past day).
  const { channel, strip } = await follow(page, '/tasks?asof=2026-11-08', 123456);
  await (await channel.asked(after(123456))).fulfill({ status: 401, json: { error: 'login required' } });
  await expect(strip).toHaveAttribute('data-phase', 'expired');
  // The insets are those of a phone on its side, whose cutout takes from both ends of the bar (.safe-x).
  await page.addStyleTag({ content: '.safe-x { padding-inline: var(--inset) !important; }' });
  // The last width is the one the pages themselves are laid out for (playwright.config.ts).
  const widths = isMobile ? [[320], [360], [390]] : [[768], [800], [812, 50], [844, 50], [852, 59], [874, 62], [1023], [1024], [1280], [1440]];
  for (const [width, inset = 0] of widths) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(`document.documentElement.style.setProperty('--inset', '${inset}px')`);
    const seen = (await page.evaluate(`(() => {
      const box = e => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { left, right, top, bottom }; };
      const shown = q => [...document.querySelectorAll('header > div:first-child ' + q)].filter(e => e.getClientRects().length > 0);
      const doc = document.documentElement;
      return {
        bar: box(document.querySelector('header > div:first-child')),
        buttons: shown('button').map(box),
        strip: box(shown('[data-testid="live-strip"]')[0]),
        parts: ['seq', 'time', 'main'].map(name => box(shown('[data-testid="live-strip-' + name + '"]')[0])),
        overflow: doc.scrollWidth - doc.clientWidth,
      };
    })()`)) as { bar: Box; buttons: Box[]; strip: Box; parts: Box[]; overflow: number };
    const at = `at ${width} px, inset ${inset}: ${JSON.stringify(seen)}`;
    if (width === widths.at(-1)![0]) expect(seen.overflow, `the page scrolls sideways ${at}`).toBeLessThanOrEqual(1);
    expect(seen.bar.bottom - seen.bar.top, `the bar's height ${at}`).toBe(56);
    // Search, refresh and 截至; on a desktop also the theme (three segments), which a phone has in its 更多 sheet.
    expect(seen.buttons, `the buttons ${at}`).toHaveLength(isMobile ? 3 : 6);
    const boxes = [...seen.buttons, seen.strip].sort((a, b) => a.left - b.left);
    expect(boxes[0].left, `inside the window ${at}`).toBeGreaterThanOrEqual(0);
    expect(boxes.at(-1)!.right, `inside the window ${at}`).toBeLessThanOrEqual(width);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i - 1].right, `side by side ${at}`).toBeLessThanOrEqual(boxes[i].left + 0.5);
    // Whole, and on one of the strip's two lines: what does not fit there is cut off.
    for (const [i, part] of seen.parts.entries()) {
      const whole = `the whole ${['seq', 'time', 'commit'][i]} ${at}`;
      expect(part.left, whole).toBeGreaterThanOrEqual(seen.strip.left - 0.5);
      expect(part.right, whole).toBeLessThanOrEqual(seen.strip.right + 0.5);
      expect(part.top, whole).toBeGreaterThanOrEqual(seen.strip.top - 0.5);
      expect(part.bottom, whole).toBeLessThanOrEqual(seen.strip.bottom + 0.5);
    }
    expect(seen.strip.top, `inside the bar ${at}`).toBeGreaterThanOrEqual(seen.bar.top);
    expect(seen.strip.bottom, `inside the bar ${at}`).toBeLessThanOrEqual(seen.bar.bottom + 0.5);
  }
});

// Roadmap (版本路线图): canvas and list render without console errors at desktop and phone sizes,
// light and dark; the ranks honour the dependency semantics; hover, selection, edge list,
// search, toggles and "as of" work. Screenshots: <output folder>/screens/roadmap-<name>-<project>-<theme>.png.

import type { Page } from '@playwright/test';
import { expect, quiet, test } from './quiet.ts';

const THEMES = ['light', 'dark'] as const;

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', r => {
    if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push(`request: ${r.url()} ${r.failure()?.errorText}`);
  });
  return errors;
}

async function settle(page: Page) {
  await quiet(page);
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.evaluate('document.fonts.ready.then(() => undefined)');
}

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate(`(() => {
    const main = document.querySelector('main');
    const doc = document.documentElement;
    return { main: main.scrollWidth - main.clientWidth, doc: doc.scrollWidth - doc.clientWidth };
  })()`)) as { main: number; doc: number };
  expect(overflow.main, 'main content wider than the viewport').toBeLessThanOrEqual(1);
  expect(overflow.doc, 'page scrolls sideways').toBeLessThanOrEqual(1);
}

async function shot(page: Page, name: string, theme: string, fullPage = false) {
  const project = test.info().project.name;
  await page.screenshot({ path: `${test.info().project.outputDir}/screens/roadmap-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

const rankOf = async (page: Page, sel: string) => Number(await page.locator(sel).first().getAttribute('data-rank'));

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  test(`canvas renders with ranks, hover and panel (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(`/roadmap?view=graph&theme=${theme}`);
    await settle(page);
    const canvas = page.getByTestId('roadmap-canvas');
    await expect(canvas).toBeVisible();
    await expect(canvas.locator('.react-flow__node')).not.toHaveCount(0);
    expect(await canvas.locator('[data-card]').count()).toBeGreaterThan(20);

    // Dependency semantics on the real bundle.
    expect(await rankOf(page, '[data-card="system"]')).toBe(0);
    expect(await rankOf(page, '[data-card="kosmo@0.4"]')).toBe(await rankOf(page, '[data-card="krepi@0.2"]'));
    expect(await rankOf(page, '[data-card="kalyx@0.3"]')).toBeLessThan(await rankOf(page, '[data-unit="krepi@v0.1.0"]'));
    expect(await rankOf(page, '[data-unit="krepi@v0.1.0-dev.4"]')).toBeLessThan(await rankOf(page, '[data-unit="krepi@v0.1.0"]'));
    expect(await canvas.locator('[data-unit^="krepi@v0.1.0"]').count()).toBe(5);
    expect(await canvas.locator('[data-unit^="kosmo@v0.1.0"]').count()).toBe(2);
    await expect(canvas.locator('[data-testid="roadmap-edge-badge"]').first()).toBeVisible();

    await noSidewaysScroll(page);
    await shot(page, 'canvas', theme);

    if (!isMobile) {
      // Hover a card: the rest dims.
      await canvas.locator('[data-card="kalyx@0.1"] [data-testid="roadmap-card"]').hover();
      await expect(canvas.locator('[data-card][data-dim="1"]').first()).toBeAttached();
      await expect(canvas.locator('[data-card="kalyx@0.1"]')).not.toHaveAttribute('data-dim', '1');
      await shot(page, 'hover', theme);
      // Hover an edge badge on screen: tooltip.
      const onScreen = (await page.evaluate(`(() => {
        const c = document.querySelector('.rm-flow').getBoundingClientRect();
        const all = [...document.querySelectorAll('[data-testid="roadmap-edge-badge"]')];
        return all.findIndex(b => {
          const r = b.getBoundingClientRect();
          const x = r.x + r.width / 2, y = r.y + r.height / 2;
          return x > c.left + 10 && x < c.right - 10 && y > c.top + 60 && y < c.bottom - 10 && document.elementFromPoint(x, y)?.closest('[data-testid="roadmap-edge-badge"]') === b;
        });
      })()`)) as number;
      expect(onScreen).toBeGreaterThanOrEqual(0);
      await canvas.locator('[data-testid="roadmap-edge-badge"]').nth(onScreen).hover();
      await expect(page.getByTestId('roadmap-edge-tooltip')).toBeVisible();
      await page.mouse.move(5, 5);
    }

    // Select krepi 0.1: summary (side panel on desktop, sheet on phones).
    await canvas.locator('[data-card="krepi@0.1"] [data-testid="roadmap-card"]').click();
    await expect(page).toHaveURL(/sel=krepi%400\.1/);
    const summary = page.getByTestId('roadmap-summary');
    await expect(summary).toBeVisible();
    await expect(summary.getByText('前提（它等）')).toBeVisible();
    await expect(summary.getByTestId('summary-open-version')).toHaveAttribute('href', '/e/krepi%400.1');
    // krepi@0.1 is the graph's default scope, so its link carries no `v`.
    await expect(summary.getByTestId('summary-open-graph')).toHaveAttribute('href', '/graph');
    await page.waitForTimeout(400);
    await shot(page, 'panel', theme);
    await noSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test(`list mode and sheet (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    // Phones default to the list.
    await page.goto(`/roadmap?theme=${theme}${isMobile ? '' : '&view=list'}`);
    await settle(page);
    const list = page.getByTestId('roadmap-list');
    await expect(list).toBeVisible();
    await expect(list.locator('[data-rank-section]')).not.toHaveCount(0);
    await expect(list.getByText('冻结来源')).toBeVisible();
    expect(await list.locator('[data-testid="roadmap-edge-chip"]').count()).toBeGreaterThan(10);
    await noSidewaysScroll(page);
    await shot(page, 'list', theme);
    await shot(page, 'list-full', theme, true);

    await list.locator('[data-card="kosmo@0.4"] [data-testid="roadmap-list-card"]').click();
    const summary = page.getByTestId('roadmap-summary');
    await expect(summary).toBeVisible();
    await expect(summary.getByText('配对', { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(400);
    await shot(page, 'sheet', theme);
    expect(errors).toEqual([]);
  });
}

test('edge list, search, toggles and as-of', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);

  // Edge list.
  await page.getByTestId('roadmap-edges-button').click();
  const edgeList = page.getByTestId('roadmap-edge-list');
  await expect(edgeList).toBeVisible();
  const rows = edgeList.getByTestId('roadmap-edge-row');
  expect(await rows.count()).toBeGreaterThan(10);
  await expect(rows.first()).toContainText('原文');
  await page.waitForTimeout(400);
  await shot(page, 'edges', 'light');
  await rows.nth(2).locator('button').first().click();
  await expect(page).toHaveURL(/edge=/);
  if (isMobile) await page.keyboard.press('Escape');
  else await page.getByRole('button', { name: '关闭' }).click();
  await expect(edgeList).toHaveCount(0);

  // Search dims non-matching cards and keeps the query in the URL.
  await page.getByTestId('roadmap-search').fill('CM5');
  await expect(page).toHaveURL(/q=CM5/);
  await expect(page.getByTestId('roadmap-match-count')).not.toHaveText('0 个');
  await expect(page.locator('[data-card][data-dim="1"]').first()).toBeAttached();
  await page.getByTestId('roadmap-search').fill('');

  // Toggle: hide uninstantiated versions.
  const before = await page.locator('.react-flow [data-card]').count();
  await page.getByTestId('roadmap-options').click();
  await page.getByTestId('option-future').click();
  await expect(page).toHaveURL(/future=0/);
  await page.keyboard.press('Escape');
  await expect.poll(() => page.locator('.react-flow [data-card]').count()).toBeLessThan(before);

  // Merging checkpoints creates cycles: the warning chip lists the dropped constraint.
  await page.goto('/roadmap?view=graph&theme=light&seg=0');
  await settle(page);
  await expect(page.getByTestId('roadmap-cycle-chip')).toBeVisible();
  await page.getByTestId('roadmap-cycle-chip').click();
  await expect(page.getByTestId('roadmap-dropped')).toBeVisible();
  await shot(page, 'cycles', 'light');
  await page.keyboard.press('Escape');

  // Keyboard: a focused card opens with Enter; Escape closes it again.
  if (!isMobile) {
    await page.goto('/roadmap?view=graph&theme=light');
    await settle(page);
    await page.locator('[data-card="kalyx@0.2"] [data-testid="roadmap-card"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/sel=kalyx%400\.2/);
    await expect(page.getByTestId('roadmap-summary')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).not.toHaveURL(/sel=/);
  }

  // Shared URL state: list mode filtered by a search.
  await page.goto('/roadmap?view=list&q=kalyx&theme=light');
  await settle(page);
  const cards = page.getByTestId('roadmap-list').locator('[data-card]');
  expect(await cards.count()).toBeGreaterThan(5);
  await expect(page.getByTestId('roadmap-list').locator('[data-card="kalyx@1.0+"]')).toBeVisible();
  await expect(page.getByTestId('roadmap-list').locator('[data-card="kyto@0.2+"]')).toHaveCount(0);
  await expect(page.getByTestId('roadmap-search')).toHaveValue('kalyx');

  // As of an earlier day: banner, and states re-evaluated (kalyx 0.1 was instantiated on 11-06).
  await page.goto('/roadmap?view=list&theme=dark');
  await settle(page);
  await page.getByTestId('as-of').filter({ visible: true }).first().click();
  await page.locator('input[type="date"]').fill('2026-11-05');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('roadmap-asof')).toContainText('2026-11-05');
  await expect(page.locator('[data-card="kalyx@0.1"]').first()).toContainText('远期');
  await shot(page, 'asof', 'dark');
  expect(errors).toEqual([]);
});

// ---- Review fixes: touch gestures on cards (ux-mobile-1), a readable opening view (ux-desktop-6),
// as-of states of predecessors (data-timeline-2/3), the change layer (coverage-5, coverage-6).

// Browser-side helpers are strings: this config type-checks the specs without the DOM library.
const cardAt = (page: Page, x: number, y: number) =>
  page.evaluate(`document.elementFromPoint(${x}, ${y})?.closest('[data-card]')?.getAttribute('data-card') ?? null`) as Promise<string | null>;

const viewport = async (page: Page) => {
  const t = (await page.locator('.react-flow__viewport').getAttribute('style')) ?? '';
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/.exec(t)!;
  return { x: Number(m[1]), y: Number(m[2]), zoom: Number(m[3]) };
};

test('touch: pinch and pan that start on a card or an edge move the canvas; a tap still selects', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'touch gestures (phone project)');
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number; id: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const card = (await page.locator('[data-card="krepi@0.1"]').first().boundingBox())!;
  const cx = card.x + card.width / 2;
  const cy = Math.min(card.y + 80, 700);
  // The fingers start on the card's click overlay.
  expect(await cardAt(page, cx, cy)).toBe('krepi@0.1');

  const z0 = (await viewport(page)).zoom;
  await touch('touchStart', [{ x: cx - 20, y: cy, id: 1 }, { x: cx + 20, y: cy, id: 2 }]);
  for (let k = 1; k <= 10; k++) {
    const d = 20 + 6 * k;
    await touch('touchMove', [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }]);
    await page.waitForTimeout(25);
  }
  await touch('touchEnd', []);
  await expect.poll(async () => (await viewport(page)).zoom).toBeGreaterThan(z0 * 1.3);

  const v1 = await viewport(page);
  const c2 = (await page.locator('[data-card="krepi@0.1"]').first().boundingBox())!;
  const px = Math.min(Math.max(c2.x + 40, 40), 340);
  const py = Math.min(Math.max(c2.y + 60, 520), 700);
  await touch('touchStart', [{ x: px, y: py, id: 5 }]);
  for (let k = 1; k <= 8; k++) {
    await touch('touchMove', [{ x: px - 6 * k, y: py - 12 * k, id: 5 }]);
    await page.waitForTimeout(20);
  }
  await touch('touchEnd', []);
  await expect.poll(async () => (await viewport(page)).y).toBeLessThan(v1.y - 40);
  // Neither gesture selected the card.
  expect(new URL(page.url()).searchParams.get('sel')).toBeNull();

  // A pan that starts on an edge (a point on a drawn route, outside any card) moves the canvas too.
  const onEdge = (await page.evaluate(`(() => {
    const canvas = document.querySelector('[data-testid="roadmap-canvas"]').getBoundingClientRect();
    for (const p of document.querySelectorAll('path[data-edge]')) {
      const len = p.getTotalLength();
      const m = p.getScreenCTM();
      for (let f = 0.1; f < 0.9; f += 0.05) {
        const q = p.getPointAtLength(len * f);
        const x = q.x * m.a + q.y * m.c + m.e;
        const y = q.x * m.b + q.y * m.d + m.f;
        if (x < canvas.left + 20 || x > canvas.right - 80 || y < canvas.top + 80 || y > canvas.bottom - 140) continue;
        const el = document.elementFromPoint(x, y);
        if (el && !el.closest('[data-card]') && !el.closest('button')) return { x, y };
      }
    }
    return null;
  })()`)) as { x: number; y: number } | null;
  expect(onEdge).not.toBeNull();
  const v2 = await viewport(page);
  await touch('touchStart', [{ x: onEdge!.x, y: onEdge!.y, id: 6 }]);
  for (let k = 1; k <= 8; k++) {
    await touch('touchMove', [{ x: onEdge!.x - 4 * k, y: onEdge!.y - 10 * k, id: 6 }]);
    await page.waitForTimeout(20);
  }
  await touch('touchEnd', []);
  await expect.poll(async () => (await viewport(page)).y).toBeLessThan(v2.y - 30);

  // A tap without movement selects a card (a point on screen on some card's overlay).
  const spot = (await page.evaluate(`(() => {
    const c = document.querySelector('.rm-flow').getBoundingClientRect();
    for (let y = c.top + 80; y < c.bottom - 90; y += 20)
      for (let x = c.left + 20; x < c.right - 70; x += 20) {
        const el = document.elementFromPoint(x, y);
        if (el && el.matches('[data-testid="roadmap-card"]')) return { x, y };
      }
    return null;
  })()`)) as { x: number; y: number } | null;
  expect(spot).not.toBeNull();
  const [tx, ty] = [spot!.x, spot!.y];
  const target = await cardAt(page, tx, ty);
  expect(target).not.toBeNull();
  await touch('touchStart', [{ x: tx, y: ty, id: 7 }]);
  await page.waitForTimeout(50);
  await touch('touchEnd', []);
  await expect(page).toHaveURL(new RegExp(`sel=${encodeURIComponent(target!).replace(/[.@]/g, m => (m === '.' ? '\\.' : '%40'))}`));
  expect(errors).toEqual([]);
});

/** A point on screen over some card's click overlay, away from the canvas edges and the legend. */
const cardSpot = (page: Page) =>
  page.evaluate(`(() => {
    const c = document.querySelector('.rm-flow').getBoundingClientRect();
    for (let y = c.top + 90; y < c.bottom - 120; y += 20)
      for (let x = c.left + 40; x < c.right - 140; x += 20) {
        const el = document.elementFromPoint(x, y);
        if (el && el.matches('[data-testid="roadmap-card"]')) return { x, y, card: el.closest('[data-card]').getAttribute('data-card') };
      }
    return null;
  })()`) as Promise<{ x: number; y: number; card: string } | null>;

test('mouse: a click on a card selects it even with a few px of jitter; a drag pans without selecting', async ({ page, isMobile }) => {
  // ux-mobile-1 left cards pannable (no `nopan`), so a mouse press on a card starts a pan; React
  // Flow's 1 px click distance swallowed clicks that moved at all (RoadmapCanvas CLICK_SLOP).
  test.skip(isMobile, 'mouse (desktop project)');
  const errors = watchErrors(page);
  for (const d of [0, 2, 5]) {
    await page.goto('/roadmap?view=graph&theme=light');
    await settle(page);
    const spot = (await cardSpot(page))!;
    expect(spot).not.toBeNull();
    await page.mouse.move(spot.x, spot.y);
    await page.mouse.down();
    if (d) await page.mouse.move(spot.x + d, spot.y + Math.round(d / 2), { steps: 2 });
    await page.mouse.up();
    await expect.poll(() => new URL(page.url()).searchParams.get('sel'), { message: `jitter ${d} px` }).toBe(spot.card);
  }
  // A real drag pans the canvas and selects nothing.
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  const spot = (await cardSpot(page))!;
  const v0 = await viewport(page);
  await page.mouse.move(spot.x, spot.y);
  await page.mouse.down();
  await page.mouse.move(spot.x - 40, spot.y - 60, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await viewport(page)).y).toBeLessThan(v0.y - 40);
  await page.waitForTimeout(300);
  expect(new URL(page.url()).searchParams.get('sel')).toBeNull();
  // A jittered click on an edge badge opens the edge.
  const badge = (await page.evaluate(`(() => {
    const c = document.querySelector('.rm-flow').getBoundingClientRect();
    for (const b of document.querySelectorAll('[data-testid="roadmap-edge-badge"]')) {
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x > c.left + 40 && x < c.right - 140 && y > c.top + 70 && y < c.bottom - 120 && b.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null;
  })()`)) as { x: number; y: number } | null;
  if (badge) {
    await page.mouse.move(badge.x, badge.y);
    await page.mouse.down();
    await page.mouse.move(badge.x + 3, badge.y + 2, { steps: 2 });
    await page.mouse.up();
    await expect(page).toHaveURL(/panel=edges&edge=/);
  }
  // No tap dots for a mouse: it clicks the edge path itself.
  expect(await page.locator('[data-testid="roadmap-edge-tap"]:visible').count()).toBe(0);
  expect(errors).toEqual([]);
});

test('touch: edges without a number badge open from a tap dot; pans and pinches still start there', async ({ page, context, isMobile }) => {
  // Within-lane version sequences have no badge, and on touch screens the edge paths take no
  // touches (ux-mobile-1): each gets a tap dot at its label point that does not cover a card.
  test.skip(!isMobile, 'touch (phone project)');
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  const canvas = page.getByTestId('roadmap-canvas');
  const paths = await canvas.locator('path[data-edge]').count();
  const badges = await canvas.locator('[data-testid="roadmap-edge-badge"]').count();
  const dots = canvas.locator('[data-testid="roadmap-edge-tap"]');
  expect(await dots.count()).toBe(paths - badges);
  expect(await dots.count()).toBeGreaterThan(0);
  const overlaps = await page.evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-testid="roadmap-card"]')].map(el => el.getBoundingClientRect());
    return [...document.querySelectorAll('[data-testid="roadmap-edge-tap"]')].filter(b => {
      const r = b.getBoundingClientRect();
      return cards.some(q => r.left < q.right - 0.5 && r.right > q.left + 0.5 && r.top < q.bottom - 0.5 && r.bottom > q.top + 0.5);
    }).map(b => b.getAttribute('data-edge-tap'));
  })()`);
  expect(overlaps).toEqual([]);
  const dot = (await page.evaluate(`(() => {
    const c = document.querySelector('.rm-flow').getBoundingClientRect();
    for (const b of document.querySelectorAll('[data-testid="roadmap-edge-tap"]')) {
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x > c.left + 20 && x < c.right - 80 && y > c.top + 70 && y < c.bottom - 140 && b.contains(document.elementFromPoint(x, y))) return { x, y, id: b.getAttribute('data-edge-tap') };
    }
    return null;
  })()`)) as { x: number; y: number; id: string } | null;
  expect(dot).not.toBeNull();
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number; id: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  // A pan that starts on the dot moves the canvas and opens nothing.
  const v0 = await viewport(page);
  await touch('touchStart', [{ x: dot!.x, y: dot!.y, id: 1 }]);
  for (let k = 1; k <= 8; k++) {
    await touch('touchMove', [{ x: dot!.x - 4 * k, y: dot!.y - 10 * k, id: 1 }]);
    await page.waitForTimeout(20);
  }
  await touch('touchEnd', []);
  await expect.poll(async () => (await viewport(page)).y).toBeLessThan(v0.y - 30);
  expect(new URL(page.url()).searchParams.get('edge')).toBeNull();
  // A pinch that starts on it zooms the canvas, not the page.
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  const z0 = (await viewport(page)).zoom;
  await touch('touchStart', [{ x: dot!.x - 6, y: dot!.y, id: 2 }, { x: dot!.x + 6, y: dot!.y, id: 3 }]);
  for (let k = 1; k <= 10; k++) {
    await touch('touchMove', [{ x: dot!.x - 6 - 8 * k, y: dot!.y, id: 2 }, { x: dot!.x + 6 + 8 * k, y: dot!.y, id: 3 }]);
    await page.waitForTimeout(20);
  }
  await touch('touchEnd', []);
  await expect.poll(async () => (await viewport(page)).zoom).toBeGreaterThan(z0 * 1.3);
  expect(await page.evaluate('visualViewport.scale')).toBe(1);
  // A tap opens the edge.
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  await touch('touchStart', [{ x: dot!.x, y: dot!.y, id: 4 }]);
  await page.waitForTimeout(50);
  await touch('touchEnd', []);
  await expect.poll(() => new URL(page.url()).searchParams.get('edge')).toBe(dot!.id);
  expect(new URL(page.url()).searchParams.get('panel')).toBe('edges');
  // The edge list, which numbers cross-project edges only, shows the opened edge above the table.
  await expect(page.getByTestId('roadmap-edge-opened').locator(`[data-edge="${dot!.id}"]`)).toBeVisible();
  await shot(page, 'edge-dot', 'light');
  expect(errors).toEqual([]);
});

test('the canvas opens at a readable zoom on the work in progress', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  const { zoom } = await viewport(page);
  expect(zoom).toBeGreaterThanOrEqual(isMobile ? 0.6 : 0.75);
  // Card titles stay readable.
  const title = page.locator('[data-card="krepi@0.1"] .text-\\[15px\\]').first();
  expect((await title.boundingBox())!.height).toBeGreaterThanOrEqual(isMobile ? 11 : 14);
  // In-progress work is on screen: an active card or segment inside the canvas, below the lane headers.
  const canvas = (await page.getByTestId('roadmap-canvas').boundingBox())!;
  const [top, bottom, left, right] = [canvas.y, canvas.y + canvas.height, canvas.x, canvas.x + canvas.width];
  const visible = (await page.evaluate(`[...document.querySelectorAll('.react-flow [data-card]')].filter(el => {
    if (!String(el.className).includes('border-good')) return false;
    const r = el.getBoundingClientRect();
    return r.bottom > ${top} + 60 && r.top < ${bottom} - 60 && r.right > ${left} && r.left < ${right};
  }).length`)) as number;
  expect(visible).toBeGreaterThan(0);
  if (!isMobile) {
    // The legend collapses to a button (remembered) and expands again.
    await page.getByTestId('roadmap-legend-collapse').click();
    await expect(page.getByTestId('roadmap-legend')).toHaveCount(0);
    await page.reload();
    await settle(page);
    await page.getByTestId('roadmap-legend-expand').click();
    await expect(page.getByTestId('roadmap-legend')).toBeVisible();
  }
  await shot(page, 'opening', 'light');
  expect(errors).toEqual([]);
});

test('as of a past day: predecessors show that day’s state', async ({ page }) => {
  const errors = watchErrors(page);
  // kyma did not exist yet on 11-05 (立项 11-08).
  await page.goto('/roadmap?view=list&theme=light&asof=2026-11-05');
  await settle(page);
  const kyma = page.locator('[data-card="kyma"]').first();
  await expect(kyma).toContainText('尚未立项');
  await expect(kyma).not.toContainText('进行中');
  // casxi-cas on 11-04, the day before its freeze: live, 81 of 94 tasks complete.
  await page.goto('/roadmap?view=list&theme=light&asof=2026-11-04');
  await settle(page);
  const cas = page.locator('[data-card="cas"]').first();
  await expect(cas).toContainText('进行中');
  await expect(cas.getByTestId('frozen-counts')).toContainText('81/94');
  await expect(cas).not.toContainText('已冻结');
  // kyma on 11-09: three planned tasks, not frozen yet.
  await page.goto('/roadmap?view=list&theme=light&asof=2026-11-09');
  await settle(page);
  await expect(page.locator('[data-card="kyma"]').first()).toContainText('已计划');
  await expect(page.locator('[data-card="kyma"]').first().getByTestId('frozen-counts')).toContainText('0/3');
  await shot(page, 'asof-predecessors', 'light');
  expect(errors).toEqual([]);
});

test('change layer: badges, 只看变化, notes and the timeline link for a period', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  // A fixed day range that is no preset (presets are relative to today).
  const period = 'from=2026-11-05&to=2026-11-11';
  await page.goto(`/roadmap?view=graph&theme=light&${period}`);
  await settle(page);
  const canvas = page.getByTestId('roadmap-canvas');
  await expect(canvas.locator('[data-testid="change-badge"]').first()).toBeAttached();
  await expect(canvas.locator('[data-card="krepi@0.1"] [data-change="changed"]').first()).toHaveText(/变\s*\d+/);
  await expect(canvas.locator('[data-card="kyto@0.1"] [data-change="new"]').first()).toBeAttached();
  // Checkpoint segments carry their own count.
  await expect(canvas.locator('[data-unit="krepi@v0.1.0-dev.1"] [data-change="unit"]')).toHaveText(/变\s*\d+/);
  await expect(page.getByTestId('roadmap-changes-trigger')).toHaveAttribute('data-period', /11月5日/);

  // 只看变化: unchanged cards fade (kalyx 1.0+ has no events).
  if (isMobile) {
    await page.getByTestId('roadmap-changes-trigger').click();
    await page.getByTestId('only-changes-switch').click();
    await page.keyboard.press('Escape');
  } else await page.getByTestId('only-changes-button').click();
  await expect(page).toHaveURL(/only=1/);
  await expect(canvas.locator('[data-card="kalyx@1.0+"]')).toHaveAttribute('data-quiet', '1');
  await expect(canvas.locator('[data-card="krepi@0.1"]')).not.toHaveAttribute('data-quiet', '1');
  await shot(page, 'changes-only', 'light');

  // The summary lists the period's changes and links to the timeline for that period and project.
  await page.goto(`/roadmap?view=graph&theme=light&${period}&sel=krepi%400.1`);
  await settle(page);
  const notes = page.getByTestId('summary-changes');
  await expect(notes).toBeVisible();
  await expect(notes.getByTestId('summary-change').first()).toBeVisible();
  await expect(notes.getByTestId('summary-changes-breakdown')).toContainText('任务状态变化');
  const href = (await notes.getByTestId('summary-changes-link').getAttribute('href'))!;
  const u = new URL(href, 'http://x');
  expect(u.pathname).toBe('/timeline');
  expect([u.searchParams.get('from'), u.searchParams.get('to'), u.searchParams.get('proj')]).toEqual(['2026-11-05', '2026-11-11', 'krepi']);
  await shot(page, 'changes-summary', 'light');

  // Period controls: a preset replaces the range (timeline URL style).
  if (isMobile) await page.keyboard.press('Escape');
  await page.getByTestId('roadmap-changes-trigger').click();
  await page.getByTestId('roadmap-changes-popover').getByRole('radio', { name: isMobile ? '30 天' : '最近 30 天' }).click();
  await expect(page).toHaveURL(/p=30d/);
  await expect(page).not.toHaveURL(/from=/);
  await page.keyboard.press('Escape');

  // List mode with 只看变化 hides unchanged cards and shows each card's note.
  await page.goto(`/roadmap?view=list&theme=light&${period}&only=1`);
  await settle(page);
  const list = page.getByTestId('roadmap-list');
  await expect(list.locator('[data-card="kalyx@1.0+"]')).toHaveCount(0);
  await expect(list.locator('[data-card="krepi@0.1"]').first()).toBeVisible();
  await expect(list.getByTestId('list-change-note').first()).toBeVisible();
  // The layer can be switched off.
  await page.goto(`/roadmap?view=graph&theme=light&chg=0`);
  await settle(page);
  await expect(page.locator('[data-testid="change-badge"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// ---- Integration fixes: target-scope prerequisites (coverage-3), the two-way wait of kyto 0.1 and
// krepi 0.1 (data-plans-3), cards not stretched over rows, the fit overview and the legend strip
// (ux-desktop-6), frozen cards as of a past day (data-timeline-2), the phone canvas drawer with snap
// points (ux-mobile-5).

const SCOPE_EDGE = '[data-edge^="version-prereq~scope:"]';
const canvasEdges = (page: Page) => page.getByTestId('roadmap-canvas').locator(`path${SCOPE_EDGE}`);

for (const theme of THEMES) {
  test(`target-scope prerequisites: drawn as 示意, in the legend and the edge list (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(`/roadmap?view=graph&theme=${theme}`);
    await settle(page);
    // On by default, drawn on the canvas.
    expect(await canvasEdges(page).count()).toBeGreaterThan(5);
    await page.getByTestId('roadmap-canvas').hover({ position: { x: 4, y: 4 } }).catch(() => undefined);
    await shot(page, 'scope-on', theme);

    // The edge list has them, with the 示意 flag; those against the ranks say so.
    await page.getByTestId('roadmap-edges-button').click();
    const list = page.getByTestId('roadmap-edge-list');
    const rows = list.locator(`[data-testid="roadmap-edge-row"]${SCOPE_EDGE}`);
    await expect.poll(() => rows.count()).toBeGreaterThan(5);
    await expect(rows.first()).toContainText('目标全集前提');
    await expect(rows.first()).toContainText('示意');
    await expect(list.getByTestId('roadmap-edge-against').first()).toBeAttached();
    await page.waitForTimeout(300);
    await shot(page, 'scope-list', theme);
    if (isMobile) await page.getByTestId('sheet-close').click();
    else await page.getByRole('button', { name: '关闭' }).click();
    await expect(list).toHaveCount(0);

    // The legend toggles them (URL keeps the choice).
    if (isMobile) await page.getByTestId('roadmap-legend').getByRole('button', { name: '图例' }).click();
    await page.getByTestId('legend-scope').click();
    await expect(page).toHaveURL(/edges=seq%2Cpair%2Cprereq%2Clock%2Ccrit(&|$)/);
    await expect(canvasEdges(page)).toHaveCount(0);
    if (isMobile) await page.getByTestId('roadmap-legend').getByRole('button', { name: '图例' }).click();
    await page.mouse.move(2, 2);
    await shot(page, 'scope-off', theme);
    expect(errors).toEqual([]);
  });
}

test('target-scope prerequisites rank only when the option asks for it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'ranks are the same on both sizes');
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  const before = await rankOf(page, '[data-card="krepi@0.2"]');
  await page.getByTestId('roadmap-options').click();
  await page.getByTestId('option-scoperank').click();
  await expect(page).toHaveURL(/scoperank=1/);
  await page.keyboard.press('Escape');
  // krepi 0.2 waits on kyto 0.2 items: with the option it moves below them.
  await expect.poll(() => rankOf(page, '[data-card="krepi@0.2"]')).toBeGreaterThan(before);
  expect(await rankOf(page, '[data-card="krepi@0.2"]')).toBeGreaterThan(await rankOf(page, '[data-card="kyto@0.2"]'));
  expect(errors).toEqual([]);
});

test('kyto 0.1 and krepi 0.1 wait on each other: milestone blocks, the task waited on, the summary', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light&sel=kyto%400.1');
  await settle(page);
  const canvas = page.getByTestId('roadmap-canvas');
  const kyto = canvas.locator('[data-card="kyto@0.1"]');
  // H00 above krepi dev.1 (which waits on it); E00 and M00 below krepi v0.1.0 (they wait on F01/T04 there).
  expect(await rankOf(page, '[data-unit="kyto/0.1/H00"]')).toBeLessThan(await rankOf(page, '[data-unit="krepi@v0.1.0-dev.1"]'));
  expect(await rankOf(page, '[data-unit="kyto/0.1/E00+kyto/0.1/M00"]')).toBeGreaterThan(await rankOf(page, '[data-unit="krepi@v0.1.0"]'));
  // Two framed blocks with a dashed gap that names the task waited on.
  await expect(kyto).toHaveAttribute('data-blocks', '2');
  await expect(kyto.getByTestId('roadmap-gap')).toContainText('krepi/0.1/F01/T04');
  await expect(kyto).toContainText('双向等待');
  await expect(canvas.locator('[data-card="krepi@0.1"]')).toContainText('双向等待');
  // The summary explains the split, segment by segment.
  const split = page.getByTestId('summary-split');
  await expect(split).toContainText('与 krepi 0.1 双向等待');
  const rows = page.getByTestId('summary-split-row');
  await expect(rows.first()).toContainText('H00');
  await expect(rows.first()).toContainText('krepi 0.1 · v0.1.0-dev.1 等它');
  await expect(rows.last()).toContainText('判据等 krepi/0.1/F01/T04');
  await page.waitForTimeout(300);
  await shot(page, 'kyto-split', 'light');
  // krepi 0.1's side: both directions listed, and no claim of a dropped constraint (there is no cycle).
  await page.goto('/roadmap?view=graph&theme=light&sel=krepi%400.1');
  await settle(page);
  await expect(page.getByTestId('summary-split')).toContainText('不成环');
  await expect(page.getByTestId('summary-split')).not.toContainText('被忽略');
  await expect(page.getByTestId('summary-split-row').filter({ hasText: 'kyto/0.1/H00' })).toHaveCount(1);
  await expect(page.getByTestId('summary-split-row').filter({ hasText: 'krepi/0.1/F01/T04' })).toHaveCount(1);
  // The list names the rank of the previous segment.
  await page.goto('/roadmap?view=list&theme=light');
  await settle(page);
  await expect(page.locator('[data-unit="kyto/0.1/E00+kyto/0.1/M00"]').first()).toContainText(/接第 \d+ 层/);
  expect(errors).toEqual([]);
});

test('cards are not stretched; the fit view is a readable overview; the legend never covers the canvas', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  const { zoom } = await viewport(page);
  // kosmo 0.1: its last segment holds just its content, not the rest of the row.
  const last = (await page.locator('[data-unit="kosmo@v0.1.0"]').first().boundingBox())!;
  expect(last.height / zoom).toBeLessThanOrEqual(80);
  const flow = (await page.locator('.rm-flow').boundingBox())!;
  if (!isMobile) {
    // The legend is a strip under the canvas, not over it.
    const legend = (await page.getByTestId('roadmap-legend').boundingBox())!;
    expect(legend.y).toBeGreaterThanOrEqual(flow.y + flow.height - 1);
  }
  // 适应全图: compact faces with large type.
  await page.getByRole('button', { name: '适应全图' }).click();
  await expect(page.locator('.rm-flow')).toHaveClass(/rm-zfar/);
  await page.waitForTimeout(400);
  const fit = await viewport(page);
  const title = page.locator('[data-card="krepi@0.2"] .rm-far-title').first();
  await expect(title).toBeVisible();
  const px = parseFloat((await page.evaluate(`getComputedStyle(document.querySelector('[data-card="krepi@0.2"] .rm-far-title')).fontSize`)) as string);
  expect(px * fit.zoom).toBeGreaterThanOrEqual(11);
  if (!isMobile) {
    // The whole map is on screen, below the lane headers.
    const top = (await page.locator('[data-card="system"]').boundingBox())!;
    const bottom = (await page.locator('[data-card="kyto@1.0+"]').boundingBox())!;
    expect(top.y).toBeGreaterThanOrEqual(flow.y + 40);
    expect(bottom.y + bottom.height).toBeLessThanOrEqual(flow.y + flow.height + 1);
  }
  await page.mouse.move(2, 2);
  await shot(page, 'fit', 'light');
  // Back to the readable faces when zoomed in.
  await page.getByRole('button', { name: '回到顶部' }).click();
  await expect(page.locator('.rm-flow')).not.toHaveClass(/rm-zfar/);
  expect(errors).toEqual([]);
});

for (const theme of THEMES) {
  test(`as of 2026-11-05 on the canvas: frozen cards show that day's state (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/roadmap?view=graph&theme=${theme}&asof=2026-11-05`);
    await settle(page);
    const canvas = page.getByTestId('roadmap-canvas');
    await expect(page.getByTestId('roadmap-asof')).toContainText('2026-11-05');
    // kyma did not exist yet; casxi-system and casxi-cas were frozen by then.
    await expect(canvas.locator('[data-card="kyma"]')).toContainText('尚未立项');
    await expect(canvas.locator('[data-card="cas"]')).toContainText('已冻结');
    await expect(canvas.locator('[data-card="system"]')).toContainText('已冻结');
    await page.mouse.move(2, 2);
    await shot(page, 'asof-1105', theme);
    // The day before the freeze, casxi-cas is live on the canvas too.
    await page.goto(`/roadmap?view=graph&theme=${theme}&asof=2026-11-04`);
    await settle(page);
    await expect(page.getByTestId('roadmap-canvas').locator('[data-card="cas"]')).toContainText('进行中');
    expect(errors).toEqual([]);
  });
}

test('phone canvas: the summary drawer opens low without an overlay, the card stays visible, it snaps up and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the bottom drawer is the phone layout');
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);
  await page.locator('[data-card="krepi@0.1"] [data-testid="roadmap-card"]').tap();
  await expect(page).toHaveURL(/sel=krepi%400\.1/);
  const drawer = page.getByTestId('sheet-snap');
  await expect(drawer).toHaveAttribute('data-snap', 'low');
  await page.waitForTimeout(700);
  const vh = page.viewportSize()!.height;
  const box = (await drawer.boundingBox())!;
  expect(box.y).toBeGreaterThan(vh * 0.5);
  expect(box.y).toBeLessThan(vh * 0.7);
  // No overlay: the canvas above stays usable, and the selected card is above the drawer.
  await expect(page.locator('[data-vaul-overlay]')).toHaveCount(0);
  const card = (await page.locator('[data-card="krepi@0.1"]').boundingBox())!;
  expect(card.y).toBeLessThan(box.y - 20);
  await shot(page, 'drawer-low', 'light');
  // The handle snaps it up; the close button closes it.
  await page.getByTestId('sheet-snap-handle').tap();
  await expect(drawer).toHaveAttribute('data-snap', 'high');
  await page.waitForTimeout(700);
  expect((await drawer.boundingBox())!.y).toBeLessThan(vh * 0.2);
  await shot(page, 'drawer-high', 'light');
  await page.getByTestId('sheet-close').tap();
  await expect(page).not.toHaveURL(/sel=/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});

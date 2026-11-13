// Roadmap (版本路线图): canvas and list render without console errors at desktop and phone sizes,
// light and dark; the ranks honour the dependency semantics; hover, selection, edge list,
// search, toggles and "as of" work. Screenshots: <output folder>/screens/roadmap-<name>-<project>-<theme>.png.

import { expect, test, type Page } from '@playwright/test';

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
  await page.waitForLoadState('networkidle');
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
      // Hover an edge badge: tooltip.
      await canvas.locator('[data-testid="roadmap-edge-badge"]').first().hover();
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
  expect(await rows.count()).toBeGreaterThan(15);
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

  // A tap without movement selects it.
  const c3 = (await page.locator('[data-card="kosmo@0.1"] [data-testid="roadmap-card"]').first().boundingBox())!;
  const tx = Math.min(Math.max(c3.x + 30, 20), 370);
  const ty = Math.min(Math.max(c3.y + 30, 480), 740);
  const target = await cardAt(page, tx, ty);
  await touch('touchStart', [{ x: tx, y: ty, id: 7 }]);
  await page.waitForTimeout(50);
  await touch('touchEnd', []);
  await expect(page).toHaveURL(new RegExp(`sel=${encodeURIComponent(target!).replace(/[.@]/g, m => (m === '.' ? '\\.' : '%40'))}`));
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

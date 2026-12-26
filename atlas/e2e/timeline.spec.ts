// Timeline page (/timeline) and the global as-of control: period presets and URL state, the
// histogram brush, summary cards filtering the feed, grouping, the virtualized feed, burn-up
// charts (tooltip, table view), compare A → B, the PR range, the entity history sheet, and as-of
// time travel (URL ?asof=, banner, reset, survives navigation). The events of the fixture bundle are few and
// old, so that the cases of the default period and of a long feed are served more of them (`busy`). What the
// live channel adds to the feed is in progress-board.spec.ts. No console errors; no sideways
// scroll; screenshots at desktop and phone sizes in light and dark:
// <output folder>/screens/timeline-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import type { ChangeEvent, Timeline } from '../shared/model.ts';
import { dayOf } from '../src/lib/format.ts';
import { expect, quiet, test } from './quiet.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

function timeline(): Timeline {
  return JSON.parse(readFileSync(`${ROOT}public/data/timeline.json`, 'utf8')) as Timeline;
}

/** Serve the bundle's timeline with 400 more events of its entities, one every ten minutes until now. */
async function busy(page: Page) {
  const kinds: Pick<ChangeEvent, 'kind' | 'entity' | 'project' | 'title' | 'from' | 'to' | 'marks'>[] = [
    { kind: 'task-status', entity: 'krepi/0.1/F00/T01', project: 'krepi', title: 'krepi/0.1/F00/T01：关闭', from: 'IN PROGRESS / NOT RUN', to: 'COMPLETE / PASS', marks: ['task-closed'] },
    { kind: 'finding-added', entity: 'KD-72', project: 'krepi', title: '登记发现 KD-72：样例', to: 'open' },
    { kind: 'task-status', entity: 'kalyx/0.2/F03/T01', project: 'kalyx', title: 'kalyx/0.2/F03/T01：开工', from: 'PLANNED / NOT RUN', to: 'IN PROGRESS / NOT RUN' },
  ];
  await page.route('**/data/timeline.json', async route => {
    const response = await route.fetch();
    const served = (await response.json()) as Timeline;
    const more = Array.from({ length: 400 }, (_, i): ChangeEvent => {
      const t = new Date(Date.now() - (400 - i) * 600_000).toISOString();
      return { ...kinds[i % kinds.length], id: `busy:${i}`, t, day: dayOf(t), commit: 'b'.repeat(40) };
    });
    await route.fulfill({ response, json: { ...served, events: [...served.events, ...more] } });
  });
}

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

async function shot(page: Page, name: string, theme: string, fullPage = true) {
  const project = test.info().project.name;
  await page.screenshot({ path: `${test.info().project.outputDir}/screens/timeline-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

const search = (page: Page) => new URL(page.url()).searchParams;

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  test(`default period, cards, feed (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await busy(page);
    await page.goto(`/timeline?theme=${theme}`);
    await settle(page);
    await expect(page.getByTestId('activity-histogram')).toBeVisible();
    await expect(page.getByTestId('summary-cards')).toBeVisible();
    await expect(page.getByTestId('period-label')).toContainText('天');
    await expect(page.getByTestId('event-row').first()).toBeVisible();
    // Virtualized: far fewer rows in the DOM than events in the period.
    const total = Number((await page.getByTestId('feed-count').innerText()).replace(/[^\d]/g, ''));
    expect(total).toBeGreaterThan(50);
    expect(await page.getByTestId('event-row').count()).toBeLessThan(total);
    await noSidewaysScroll(page);
    await shot(page, 'default', theme, false);
    // The feed is virtualized (a full-page shot would be mostly empty): scroll to it instead.
    await page.evaluate(`(() => { const el = document.querySelector('[data-testid="event-feed"]'); window.scrollBy(0, el.getBoundingClientRect().top - 64); })()`);
    await page.evaluate('window.scrollBy(0, 600)');
    await expect(page.getByTestId('feed-sticky-header')).toBeVisible();
    await shot(page, 'feed', theme, false);
    expect(errors).toEqual([]);
  });

  test(`burn-up charts and table (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(`/timeline?theme=${theme}&p=all&tab=burnup`);
    await settle(page);
    const versions = Object.keys(timeline().burnup);
    await expect(page.getByTestId('burnup-card')).toHaveCount(versions.length);
    const card = page.locator('[data-testid="burnup-card"][data-version="krepi@0.1"]');
    await expect(card).toBeVisible();
    if (!isMobile) {
      // Centre the card: it can land under the sticky bars.
      await page.evaluate(`document.querySelector('[data-testid="burnup-card"][data-version="krepi@0.1"]').scrollIntoView({ block: 'center' })`);
      const box = (await card.locator('svg.block').first().boundingBox())!;
      // Near the right end of the plot, short of the margin its end labels take: before krepi 0.1 was
      // instantiated the tooltip says 尚未实例化.
      await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
      await expect(card.getByText('范围（任务总数）').first()).toBeVisible();
      await shot(page, 'burnup-hover', theme, false);
    }
    await noSidewaysScroll(page);
    await shot(page, 'burnup', theme);
    await page.getByRole('radio', { name: '表' }).click();
    await expect(card.locator('table')).toBeVisible();
    await expect(page).toHaveURL(/bv=table/);
    await shot(page, 'burnup-table', theme, false);
    expect(errors).toEqual([]);
  });

  test(`compare A → B (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/timeline?theme=${theme}&tab=compare&ca=2026-11-04&cb=2026-11-12`);
    await settle(page);
    await expect(page.getByTestId('compare')).toBeVisible();
    await expect(page.getByTestId('compare-row').first()).toBeVisible();
    await expect(page.getByTestId('compare-closed')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'compare', theme);
    expect(errors).toEqual([]);
  });

  test(`as-of time travel (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/timeline?theme=${theme}&asof=2026-11-08`);
    await settle(page);
    const banner = page.getByTestId('as-of-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('2026-11-08');
    // The period ends at the as-of day.
    await expect(page.getByTestId('period-label')).toContainText('11月8日');
    await shot(page, 'asof', theme, false);
    // Navigation keeps ?asof= (links do not carry it; the control re-stamps the URL).
    await page.goto(`/tasks?theme=${theme}&asof=2026-11-08`);
    await settle(page);
    await expect(page.getByTestId('as-of-banner')).toBeVisible();
    await page.getByTestId('as-of-reset').click();
    await expect(page.getByTestId('as-of-banner')).toHaveCount(0);
    expect(search(page).get('asof')).toBeNull();
    expect(errors).toEqual([]);
  });
}

test('presets, brush and URL state', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=light');
  await settle(page);
  await page.getByRole('radio', { name: isMobile ? '全部' : '全部' }).click();
  await expect(page).toHaveURL(/p=all/);
  await page.getByRole('radio', { name: '今天' }).click();
  await expect(page).toHaveURL(/p=today/);
  // Brush: drag across the middle of the histogram.
  const plot = page.locator('[data-testid="activity-histogram"] rect[role="slider"]');
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.up();
  await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/);
  const from = search(page).get('from')!, to = search(page).get('to')!;
  expect(from < to).toBe(true);
  // Keyboard: → moves the selection one day.
  await plot.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => search(page).get('from')).not.toBe(from);
  // Group chips (the histogram legend) filter projects.
  await page.getByRole('radio', { name: '全部' }).click();
  await expect(page).toHaveURL(/p=all/);
  // The address changes before the page is drawn again, and until then a click still builds on the old one.
  await expect(page.getByRole('radio', { name: '全部' })).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('group-krepi').click();
  await expect(page).toHaveURL(/proj=krepi/);
  await expect(page.getByTestId('event-row').first()).toHaveAttribute('data-project', 'krepi');
  // Rows of other projects leave with an exit animation; wait until only krepi rows remain.
  await expect.poll(async () => [...new Set(await page.getByTestId('event-row').evaluateAll(rows => rows.map(r => r.getAttribute('data-project'))))])
    .toEqual(['krepi']);
  // Reload keeps the state.
  await page.reload();
  await settle(page);
  await expect(page.getByTestId('group-krepi')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('summary card filters the feed; grouping; history sheet', async ({ page }) => {
  const errors = watchErrors(page);
  await busy(page);
  await page.goto('/timeline?theme=light&p=30d');
  await settle(page);
  await page.getByTestId('metric-task-closed').click();
  await expect(page).toHaveURL(/m=task-closed/);
  const rows = page.getByTestId('event-row');
  await expect(page.getByTestId('feed-count')).toContainText('/');
  await expect(rows.first()).toBeVisible();
  await expect.poll(() => rows.evaluateAll(els => [...new Set(els.map(e => e.getAttribute('data-kind')))])).toEqual(['task-status']);
  await page.getByRole('radio', { name: '按项目' }).click();
  await expect(page).toHaveURL(/g=project/);
  await expect(page.getByTestId('feed-group-header').first()).toBeVisible();
  await page.getByTestId('event-history').first().click();
  await expect(page.getByTestId('history-sheet')).toBeVisible();
  await expect(page.getByTestId('entity-timeline-item').first()).toBeVisible();
  await expect(page).toHaveURL(/focus=/);
  await shot(page, 'history', 'light', false);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('history-sheet')).toHaveCount(0);
  // Kind filter + text search.
  await page.getByTestId('metric-task-closed').click();
  await page.getByTestId('feed-search').fill('kalyx');
  await expect(page).toHaveURL(/q=kalyx/);
  await expect(page.getByTestId('feed-count')).toContainText('/');
  await page.getByRole('radio', { name: '按类型' }).click();
  await expect(page).toHaveURL(/g=kind/);
  await expect(page.getByRole('radio', { name: '按类型' })).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('event-feed').scrollIntoViewIfNeeded();
  await shot(page, 'filtered', 'light', false);
  expect(errors).toEqual([]);
});

test('casxi-build PR range', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=dark&pra=313&prb=313');
  await settle(page);
  await expect(page.getByTestId('period-label')).toContainText('#313');
  await expect(page.getByTestId('period-label')).not.toContainText('#314');
  await expect(page.getByTestId('event-row').first()).toBeVisible();
  await page.getByTestId('custom-trigger').click();
  await expect(page.getByTestId('pr-from')).toHaveValue('313');
  await shot(page, 'custom', 'dark', false);
  await page.getByTestId('pr-to').fill('314');
  await page.getByTestId('pr-apply').click();
  await expect(page).toHaveURL(/pra=313&prb=314/);
  await expect(page.getByTestId('period-label')).toContainText('#314');
  await page.getByTestId('since-trigger').click();
  await page.getByTestId('since-item').first().click();
  await expect(page).toHaveURL(/since=/);
  expect(errors).toEqual([]);
});

test('as-of control sets the URL and the banner', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=light');
  await settle(page);
  const trigger = page.getByTestId('as-of').locator('visible=true').first();
  await trigger.click();
  await expect(page.getByTestId('as-of-panel')).toBeVisible();
  await shot(page, 'asof-panel', 'light', false);
  await page.getByTestId('as-of-input').fill('2026-11-06');
  await expect(page).toHaveURL(/asof=2026-11-06/);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('as-of-banner')).toContainText('2026-11-06');
  // In-site navigation keeps the as-of day.
  if (!isMobile) {
    await page.getByRole('link', { name: '任务' }).first().click();
    await expect(page).toHaveURL(/\/tasks\?.*asof=2026-11-06/);
  }
  expect(errors).toEqual([]);
});

// ---- Touch, popover placement and back navigation (review: ux-mobile-2, ux-mobile-11,
// ux-desktop-4 / ux-mobile-3 for the feed).

test('touch: a horizontal drag across the histogram selects a period', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'touch gesture (phone project)');
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=light&p=30d');
  await settle(page);
  const plot = page.locator('[data-testid="activity-histogram"] rect[role="slider"]');
  const box = (await plot.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const y = box.y + box.height * 0.7;
  const at = (f: number) => ({ x: box.x + box.width * f, y, id: 1 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(0.2)] });
  for (let k = 1; k <= 12; k++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(0.2 + (0.3 * k) / 12)] });
    await page.waitForTimeout(30);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // The browser did not take the drag as a page pan: the brush set a day range.
  await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/);
  expect(search(page).get('from')! < search(page).get('to')!).toBe(true);
  expect(errors).toEqual([]);
});

test('the 自某事件以来 popover keeps clear of the bottom navigation', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'bottom navigation (phone project)');
  await page.goto('/timeline?theme=light');
  await settle(page);
  const trigger = page.getByTestId('since-trigger');
  await expect(trigger).toContainText('自某事件以来');
  await trigger.click();
  const pop = page.getByTestId('since-popover');
  await expect(pop).toBeVisible();
  await page.waitForTimeout(300);
  const p = (await pop.boundingBox())!;
  const nav = (await page.getByRole('navigation', { name: '主导航' }).boundingBox())!;
  expect(p.y + p.height).toBeLessThanOrEqual(nav.y);
  // Its list scrolls inside: the last group is reachable.
  await pop.getByTestId('since-item').last().scrollIntoViewIfNeeded();
  const last = (await pop.getByTestId('since-item').last().boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(nav.y);
  await shot(page, 'since-popover', 'light', false);
});

test('browser back from an entity restores the feed position', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await busy(page);
  await page.goto('/timeline?theme=light&p=30d');
  await settle(page);
  // Where it stops is a little off: the rows above are measured on the way.
  const target = isMobile ? 9000 : 6000;
  // Browser-side code as strings: this config type-checks the specs without the DOM library.
  const scrollY = () => page.evaluate('Math.round(window.scrollY)') as Promise<number>;
  await page.evaluate(`window.scrollTo(0, ${target})`);
  await page.waitForTimeout(600);
  const before = await scrollY();
  expect(before).toBeGreaterThan(target - 300);
  // The first entity link of the feed in view, and the row under the top bar.
  const href = await page.evaluate(`(() => {
    const links = [...document.querySelectorAll('[data-testid="feed-list"] a[href^="/e/"]')];
    const a = links.find(l => {
      const r = l.getBoundingClientRect();
      return r.top > 140 && r.bottom < window.innerHeight - 120;
    });
    a?.setAttribute('data-e2e-target', '1');
    return a?.getAttribute('href') ?? null;
  })()`);
  expect(href).toBeTruthy();
  const rowAt = () => page.evaluate(`document.elementFromPoint(window.innerWidth / 2, 220)?.closest('[data-index]')?.getAttribute('data-index') ?? null`);
  const rowBefore = await rowAt();
  await page.locator('[data-e2e-target="1"]').click();
  await page.waitForURL(u => u.pathname.startsWith('/e/'));
  // The feed is there until the entity's page is.
  await expect(page.getByTestId('event-feed')).toHaveCount(0);
  await settle(page);
  // Off the link, whose hover card would cover the row read below.
  await page.mouse.move(0, 0);
  await page.goBack();
  await expect(page).toHaveURL(/\/timeline\?/);
  await expect.poll(scrollY, { timeout: 5000 }).toBe(before);
  // Still there a moment later (the list does not jump back to the top once laid out).
  await page.waitForTimeout(1200);
  expect(await scrollY()).toBe(before);
  expect(await rowAt()).toBe(rowBefore);
  expect(errors).toEqual([]);
});

const leadingInt = async (page: Page, testId: string) => Number((await page.getByTestId(testId).innerText()).replace(/,/g, '').match(/\d+/)?.[0]);

test('开工 and 关闭 count the extractor’s marks; compare counts rows listed closed as 关闭', async ({ page }) => {
  // registers package: ChangeEvent.marks are the starts and closes (a row listed already started with
  // its record counts; a reopen or a history import does not).
  const errors = watchErrors(page);
  const tl = timeline();
  const from = '2026-11-02', to = '2026-11-05';
  const marked = (mark: 'task-started' | 'task-closed') => tl.events.filter(e => e.day >= from && e.day <= to && e.marks?.includes(mark)).length;
  const starts = marked('task-started');
  const closes = marked('task-closed');
  expect(Math.min(starts, closes), 'a start and a close in the period').toBeGreaterThan(0);
  await page.goto(`/timeline?from=${from}&to=${to}`);
  await settle(page);
  expect(await leadingInt(page, 'metric-task-started')).toBe(starts);
  expect(await leadingInt(page, 'metric-task-closed')).toBe(closes);
  // Filtering by 开工 lists the marked events, each with its 开工 pill.
  await page.getByTestId('metric-task-started').click();
  await expect(page).toHaveURL(/m=task-started/);
  const rows = page.getByTestId('event-row');
  await expect(rows).toHaveCount(starts);
  for (let i = 0; i < starts; i++) await expect(rows.nth(i).getByTestId('event-mark')).toContainText('开工');
  // A row first listed already COMPLETE with its record counts as 关闭 in the compare view.
  const added = tl.events.find(e => e.kind === 'task-added' && e.marks?.includes('task-closed'));
  if (added) {
    const id = added.subject ?? added.entity;
    const prev = new Date(Date.parse(`${added.day}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    await page.goto(`/timeline?tab=compare&ca=${prev}&cb=${added.day}`);
    await settle(page);
    await page.getByTestId('compare-closed').click();
    await expect(page.locator(`[data-testid="compare-row"] [data-entity="${id}"]`).first()).toBeVisible();
    await shot(page, 'compare-listed-closed', 'light', false);
  }
  expect(errors).toEqual([]);
});

test('phone: the feed’s history button has a 44 px touch target', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await busy(page);
  await page.goto('/timeline');
  await settle(page);
  const btn = page.getByTestId('event-history').first();
  await expect(btn).toBeVisible();
  const size = (await page.evaluate(`(() => {
    const b = document.querySelector('[data-testid="event-history"]');
    const r = b.getBoundingClientRect();
    const a = getComputedStyle(b, '::after');
    const hit = a.content !== 'none' && a.position === 'absolute' ? { w: parseFloat(a.width) || 0, h: parseFloat(a.height) || 0 } : { w: 0, h: 0 };
    return { w: Math.max(r.width, hit.w), h: Math.max(r.height, hit.h) };
  })()`)) as { w: number; h: number };
  expect(size.h).toBeGreaterThanOrEqual(44);
  expect(size.w).toBeGreaterThanOrEqual(44);
});

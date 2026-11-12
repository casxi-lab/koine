// /graph — the dependency graph: milestone and task levels, critical chain, details (side panel /
// bottom sheet), hover, focus, keyboard, scope controls, table view, grouping, and the embeddable
// NeighborhoodGraph (dev harness /graph?preview=hood). No console errors, no sideways scroll, at
// 1440×900 and 390×844, light and dark. Screenshots: <output folder>/screens/graph-<name>-<project>-<theme>.png.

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

/** Load a graph URL and wait until the layout ran and the viewport is placed. */
async function open(page: Page, path: string, theme: string) {
  await page.goto(`${path}${path.includes('?') ? '&' : '?'}theme=${theme}`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

async function ready(page: Page) {
  await expect(page.locator('[data-testid="graph-canvas"][data-ready="1"]').first()).toBeVisible({ timeout: 20_000 });
  // A scope change keeps the previous frame (dimmed) until its layout arrives.
  await expect(page.getByTestId('graph-layout-busy')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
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

async function shot(page: Page, name: string, theme: string) {
  const project = test.info().project.name;
  const file = `graph-${name}-${project}-${theme}.png`;
  await page.screenshot({ path: `${test.info().project.outputDir}/screens/${file}`, animations: 'disabled' });
}

const searchParam = (page: Page, key: string) => new URL(page.url()).searchParams.get(key);

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  test(`milestone level renders with chain and legend (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await open(page, '/graph', theme);
    await ready(page);
    await expect(page.getByTestId('graph-milestone').first()).toBeVisible();
    expect(await page.getByTestId('graph-milestone').count()).toBeGreaterThanOrEqual(15);
    const chip = page.getByTestId('graph-chain-chip').first();
    await expect(chip).toHaveText(/关键链\s*\d+\s*级/);
    const len = Number((await chip.textContent())!.match(/(\d+)/)![1]);
    expect(len, 'krepi 0.1 critical chain length').toBeGreaterThanOrEqual(10);
    expect(len).toBeLessThanOrEqual(20);
    if (!isMobile) await expect(page.getByTestId('graph-mini-legend')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'ms', theme);
    expect(errors).toEqual([]);
  });

  test(`task level renders compound milestones, stubs and queue (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, '/graph?level=task', theme);
    await ready(page);
    expect(await page.locator('[data-testid="graph-task"]').count()).toBeGreaterThan(20);
    expect(await page.getByTestId('graph-group').count()).toBeGreaterThan(10);
    await expect(page.getByTestId('graph-stub').first()).toBeAttached();
    await noSidewaysScroll(page);
    await shot(page, 'task', theme);
    expect(errors).toEqual([]);
  });

  test(`selecting a task opens its details (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await open(page, '/graph?level=task&sel=krepi/0.1/F04/T08', theme);
    await ready(page);
    const detail = isMobile ? page.getByRole('dialog') : page.getByTestId('graph-detail');
    await expect(detail).toBeVisible();
    await expect(detail.getByTestId('graph-detail-task')).toBeVisible();
    await expect(detail.getByTestId('graph-open-entity')).toHaveAttribute('href', '/e/krepi/0.1/F04/T08');
    await expect(detail.getByText('完成判据')).toBeVisible();
    await page.waitForTimeout(300);
    await shot(page, 'detail', theme);
    expect(errors).toEqual([]);
  });
}

test('click selects, hover highlights, double-click focuses', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await open(page, '/graph?level=task', 'light');
  await ready(page);
  const node = page.locator('[data-testid="graph-task"][data-entity="krepi/0.1/F04/T08"]');
  await expect(node).toBeAttached();
  // Bring it into view through the table's "在图中" action-free path: select by URL, then click.
  await page.goto('/graph?level=task&sel=krepi/0.1/F04/T08&theme=light');
  await ready(page);
  if (!isMobile) {
    await node.hover();
    await expect(page.getByTestId('graph-tooltip')).toBeVisible();
    await shot(page, 'hover', 'light');
    await page.getByTestId('graph-detail').getByRole('button', { name: '关闭详情' }).click();
    await expect(page.getByTestId('graph-detail')).toHaveCount(0);
    await node.click();
    await expect.poll(() => searchParam(page, 'sel')).toBe('krepi/0.1/F04/T08');
    await node.dblclick();
    await expect.poll(() => searchParam(page, 'focus')).toBe('krepi/0.1/F04/T08');
  } else {
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: '聚焦' }).tap();
    await expect.poll(() => searchParam(page, 'focus')).toBe('krepi/0.1/F04/T08');
  }
  await ready(page);
  await expect(page.getByTestId('graph-focus-bar')).toBeVisible();
  await expect.poll(() => page.locator('[data-testid="graph-task"]').count()).toBeLessThan(30);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  await shot(page, 'focus', 'light');
  await page.getByTestId('graph-unfocus').click();
  await expect.poll(() => searchParam(page, 'focus')).toBeNull();
  expect(errors).toEqual([]);
});

test('keyboard: Enter selects a focused node, F focuses, Escape clears', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard navigation is checked on desktop');
  const errors = watchErrors(page);
  await open(page, '/graph?level=task', 'light');
  await ready(page);
  const wrapper = page.locator('.react-flow__node-task').first();
  await wrapper.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('graph-detail')).toBeVisible();
  const sel = searchParam(page, 'sel');
  expect(sel).toBeTruthy();
  await page.keyboard.press('Escape');
  await expect.poll(() => searchParam(page, 'sel')).toBeNull();
  await page.locator(`.react-flow__node[data-id="${sel}"]`).focus();
  await page.keyboard.press('f');
  await expect.poll(() => searchParam(page, 'focus')).toBe(sel);
  expect(errors).toEqual([]);
});

test('edge and chain details', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await open(page, '/graph?sel=edge:depends|krepi/0.1/F03|krepi/0.1/F04', 'light');
  await ready(page);
  const detail = isMobile ? page.getByRole('dialog') : page.getByTestId('graph-detail');
  await expect(detail.getByTestId('graph-detail-edge')).toBeVisible();
  expect(await detail.locator('li').count()).toBeGreaterThan(1);
  await shot(page, 'edge', 'light');
  if (isMobile) await page.keyboard.press('Escape');
  else await detail.getByRole('button', { name: '关闭详情' }).click();
  await page.getByTestId('graph-chain-chip').first().click();
  const chain = (isMobile ? page.getByRole('dialog') : page.getByTestId('graph-detail')).getByTestId('graph-detail-chain');
  await expect(chain).toBeVisible();
  const len = Number((await page.getByTestId('graph-chain-chip').first().textContent())!.match(/(\d+)/)![1]);
  await expect(chain.locator('ol > li')).toHaveCount(len);
  await shot(page, 'chain', 'light');
  expect(errors).toEqual([]);
});

test('scope: versions, level, grouping and toggles live in the URL', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await open(page, '/graph', 'light');
  await ready(page);
  if (isMobile) {
    await page.getByTestId('graph-scope-button').tap();
    const sheet = page.getByTestId('graph-scope-sheet');
    await expect(sheet).toBeVisible();
    await shot(page, 'scope-sheet', 'light');
    await sheet.locator('[data-testid="graph-version-option"][data-version="kalyx@0.2"]').tap();
    await expect.poll(() => searchParam(page, 'v')).toBe('krepi@0.1,kalyx@0.2');
    await sheet.getByTestId('graph-toggle-done').tap();
    await expect.poll(() => searchParam(page, 'done')).toBe('0');
    await page.keyboard.press('Escape');
  } else {
    await page.getByTestId('graph-version-picker').click();
    await page.locator('[data-testid="graph-version-option"][data-version="kalyx@0.2"]').click();
    await expect.poll(() => searchParam(page, 'v')).toBe('krepi@0.1,kalyx@0.2');
    await page.keyboard.press('Escape');
    await page.getByTestId('graph-toggle-done').click();
    await expect.poll(() => searchParam(page, 'done')).toBe('0');
  }
  await ready(page);
  await expect(page.getByTestId('graph-summary')).toContainText('kalyx 0.2');
  expect(await page.getByTestId('graph-chain-chip').count()).toBe(2);
  await page.waitForTimeout(300);
  await shot(page, 'multi', 'light');
  expect(errors).toEqual([]);
});

for (const theme of THEMES) {
  test(`checkpoint swimlanes and table view (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, '/graph?group=checkpoint', theme);
    await ready(page);
    await expect(page.getByText('v0.1.0-dev.1').first()).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'checkpoint', theme);
    await open(page, '/graph?level=task&view=table', theme);
    const table = page.getByTestId('graph-table');
    await expect(table).toBeVisible();
    expect(await table.locator('[role="row"][data-entity]').count()).toBeGreaterThan(10);
    await noSidewaysScroll(page);
    await shot(page, 'table', theme);
    expect(errors).toEqual([]);
  });

  test(`NeighborhoodGraph embeds a task, a milestone and a version (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const [name, id] of [['hood-task', 'krepi/0.1/F04/T08'], ['hood-version', 'kyto@0.1']] as const) {
      await open(page, `/graph?preview=hood&id=${encodeURIComponent(id)}`, theme);
      await ready(page);
      const hood = page.getByTestId('neighborhood-graph');
      await expect(hood).toBeVisible();
      expect(await hood.locator('.react-flow__node').count()).toBeGreaterThan(2);
      await expect(hood.getByTestId('neighborhood-open-graph')).toHaveAttribute('href', /^\/graph\?/);
      await noSidewaysScroll(page);
      await shot(page, name, theme);
    }
    await open(page, `/graph?preview=hood&id=${encodeURIComponent('krepi/0.1/F03')}`, theme);
    await ready(page);
    await page.locator('[data-testid="neighborhood-graph"] [data-testid="graph-task"]').first().click();
    await expect(page).toHaveURL(/\/e\/krepi\/0\.1\//);
    expect(errors).toEqual([]);
  });
}

test('collapse a milestone at task level', async ({ page, isMobile }) => {
  test.skip(isMobile, 'collapse buttons are checked on desktop');
  const errors = watchErrors(page);
  await open(page, '/graph?level=task&focus=krepi/0.1/F05&up=1&down=1', 'light');
  await ready(page);
  await page.getByRole('button', { name: /^折叠 F05$/ }).click();
  await expect.poll(() => searchParam(page, 'c')).toBe('krepi/0.1/F05');
  await ready(page);
  await expect(page.locator('[data-testid="graph-milestone"][data-entity="krepi/0.1/F05"]')).toBeVisible();
  await page.getByRole('button', { name: /^展开 F05$/ }).click();
  await expect.poll(() => searchParam(page, 'c')).toBeNull();
  expect(errors).toEqual([]);
});

test('as of a past day: node states and the critical chain of that day', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '/graph?asof=2026-11-08', 'light');
  await ready(page);
  await expect(page.getByTestId('graph-asof')).toContainText('2026-11-08');
  // On 11-08 the chain still started at F02/T04 (17 levels, as the plan says); today it is shorter.
  await expect(page.getByTestId('graph-chain-chip').first()).toContainText('17');
  await open(page, '/graph?level=task&asof=2026-11-08&focus=krepi/0.1/F03/T09', 'light');
  await ready(page);
  await expect(page.locator('[data-testid="graph-task"][data-entity="krepi/0.1/F03/T09"]')).toHaveAttribute('data-work', 'PLANNED');
  await noSidewaysScroll(page);
  await shot(page, 'asof', 'light');
  expect(errors).toEqual([]);
});

test('entity pages embed the neighbourhood (collapsed on phones)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  for (const [path, section] of [['/e/krepi/0.1/F04/T08', '#deps'], ['/e/krepi/0.1/F03', '#deps'], ['/e/kalyx%400.2', '#graph']] as const) {
    await open(page, path, 'light');
    const box = page.locator(`main ${section}`);
    if (isMobile) {
      await box.getByTestId('neighborhood-expand').click();
    }
    await expect(box.getByTestId('neighborhood-graph')).toBeVisible();
    await ready(page);
    expect(await box.locator('.react-flow__node').count()).toBeGreaterThan(2);
    await expect(box.getByTestId('neighborhood-open-graph')).toHaveAttribute('href', /^\/graph\?/);
    await noSidewaysScroll(page);
  }
  expect(errors).toEqual([]);
});

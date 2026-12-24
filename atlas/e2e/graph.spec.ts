// /graph — the dependency graph: milestone and task levels, critical chain, details (side panel /
// bottom sheet), hover, focus, keyboard, scope controls, table view, grouping, and the embeddable
// NeighborhoodGraph (dev harness /graph?preview=hood). No console errors, no sideways scroll, at
// 1440×900 and 390×844, light and dark. Screenshots: <output folder>/screens/graph-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type { Core, Task, Version } from '../shared/model.ts';

const THEMES = ['light', 'dark'] as const;
const ROOT = fileURLToPath(new URL('..', import.meta.url));
let coreCache: Core | undefined;
function core(): Core {
  coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
  return coreCache;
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
    const milestones = (core().entities.find(e => e.id === 'krepi@0.1') as Version).milestones;
    await expect(page.getByTestId('graph-milestone')).toHaveCount(milestones.length);
    // The unfinished tasks F00/T02, F01/T00 and F01/T01 follow one another.
    await expect(page.getByTestId('graph-chain-chip').first()).toHaveText(/关键链\s*3\s*级/);
    if (!isMobile) await expect(page.getByTestId('graph-mini-legend')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'ms', theme);
    expect(errors).toEqual([]);
  });

  test(`task level renders compound milestones, stubs and queue (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, '/graph?level=task', theme);
    await ready(page);
    const tasks = core().entities.filter(e => e.kind === 'task' && e.version === 'krepi@0.1');
    await expect(page.getByTestId('graph-task')).toHaveCount(tasks.length);
    await expect(page.getByTestId('graph-group')).toHaveCount(new Set(tasks.map(t => (t as Task).milestone)).size);
    await expect(page.getByTestId('graph-stub').first()).toBeAttached();
    await noSidewaysScroll(page);
    await shot(page, 'task', theme);
    expect(errors).toEqual([]);
  });

  test(`selecting a task opens its details (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await open(page, '/graph?level=task&sel=krepi/0.1/F00/T03', theme);
    await ready(page);
    const detail = isMobile ? page.getByRole('dialog') : page.getByTestId('graph-detail');
    await expect(detail).toBeVisible();
    await expect(detail.getByTestId('graph-detail-task')).toBeVisible();
    await expect(detail.getByTestId('graph-open-entity')).toHaveAttribute('href', '/e/krepi/0.1/F00/T03');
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
  const node = page.locator('[data-testid="graph-task"][data-entity="krepi/0.1/F00/T03"]');
  await expect(node).toBeAttached();
  // Bring it into view through the table's "在图中" action-free path: select by URL, then click.
  await page.goto('/graph?level=task&sel=krepi/0.1/F00/T03&theme=light');
  await ready(page);
  if (!isMobile) {
    await node.hover();
    await expect(page.getByTestId('graph-tooltip')).toBeVisible();
    await shot(page, 'hover', 'light');
    await page.getByTestId('graph-detail').getByRole('button', { name: '关闭详情' }).click();
    await expect(page.getByTestId('graph-detail')).toHaveCount(0);
    await node.click();
    await expect.poll(() => searchParam(page, 'sel')).toBe('krepi/0.1/F00/T03');
    await node.dblclick();
    await expect.poll(() => searchParam(page, 'focus')).toBe('krepi/0.1/F00/T03');
  } else {
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: '聚焦' }).tap();
    await expect.poll(() => searchParam(page, 'focus')).toBe('krepi/0.1/F00/T03');
    // The drawer closes, so the focused graph is what the reader sees.
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await ready(page);
  await expect(page.getByTestId('graph-focus-bar')).toBeVisible();
  // The task and the two before it; the other three of the version are left out.
  await expect(page.getByTestId('graph-task')).toHaveCount(3);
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
  await open(page, '/graph?sel=edge:depends|krepi/0.1/F00|krepi/0.1/F01', 'light');
  await ready(page);
  const detail = isMobile ? page.getByRole('dialog') : page.getByTestId('graph-detail');
  await expect(detail.getByTestId('graph-detail-edge')).toBeVisible();
  expect(await detail.locator('li').count()).toBeGreaterThan(0);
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
  const summary = page.getByTestId('graph-summary');
  await open(page, '/graph', 'light');
  await ready(page);
  if (isMobile) {
    await page.getByTestId('graph-scope-button').tap();
    const sheet = page.getByTestId('graph-scope-sheet');
    await expect(sheet).toBeVisible();
    await shot(page, 'scope-sheet', 'light');
    await sheet.locator('[data-testid="graph-version-option"][data-version="kalyx@0.2"]').tap();
    await expect.poll(() => searchParam(page, 'v')).toBe('krepi@0.1,kalyx@0.2');
    await expect(summary).toContainText('kalyx 0.2');
    await sheet.getByTestId('graph-toggle-done').tap();
    await expect.poll(() => searchParam(page, 'done')).toBe('0');
    await page.keyboard.press('Escape');
  } else {
    await page.getByTestId('graph-version-picker').click();
    await page.locator('[data-testid="graph-version-option"][data-version="kalyx@0.2"]').click();
    await expect.poll(() => searchParam(page, 'v')).toBe('krepi@0.1,kalyx@0.2');
    await expect(summary).toContainText('kalyx 0.2');
    await page.keyboard.press('Escape');
    await page.getByTestId('graph-toggle-done').click();
    await expect.poll(() => searchParam(page, 'done')).toBe('0');
  }
  await ready(page);
  await expect(summary).toContainText('kalyx 0.2');
  expect(searchParam(page, 'v'), 'the second choice keeps the first').toBe('krepi@0.1,kalyx@0.2');
  // Only krepi 0.1 has a chain: no task of kalyx 0.2 waits for another.
  await expect(page.getByTestId('graph-chain-chip')).toHaveCount(1);
  await page.waitForTimeout(300);
  await shot(page, 'multi', 'light');
  expect(errors).toEqual([]);
});

for (const theme of THEMES) {
  test(`checkpoint swimlanes and table view (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, '/graph?group=checkpoint', theme);
    await ready(page);
    await expect(page.getByText('未分检查点').first()).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'checkpoint', theme);
    await open(page, '/graph?level=task&view=table', theme);
    const table = page.getByTestId('graph-table');
    await expect(table).toBeVisible();
    for (const t of core().entities.filter(e => e.kind === 'task' && e.version === 'krepi@0.1')) {
      await expect(table.locator(`[role="row"][data-entity="${t.id}"]`)).toBeAttached();
    }
    await noSidewaysScroll(page);
    await shot(page, 'table', theme);
    expect(errors).toEqual([]);
  });

  test(`NeighborhoodGraph embeds a task, a milestone and a version (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    // The graph opens at krepi@0.1 (DEFAULT_VERSIONS), so the link of that version has no parameters.
    for (const [name, id, href] of [['hood-task', 'krepi/0.1/F00/T02', /^\/graph\?/], ['hood-version', 'krepi@0.1', '/graph']] as const) {
      await open(page, `/graph?preview=hood&id=${encodeURIComponent(id)}`, theme);
      await ready(page);
      const hood = page.getByTestId('neighborhood-graph');
      await expect(hood).toBeVisible();
      expect(await hood.locator('.react-flow__node').count()).toBeGreaterThan(1);
      await expect(hood.getByTestId('neighborhood-open-graph')).toHaveAttribute('href', href);
      await noSidewaysScroll(page);
      await shot(page, name, theme);
    }
    await open(page, `/graph?preview=hood&id=${encodeURIComponent('krepi/0.1/F00')}`, theme);
    await ready(page);
    await page.locator('[data-testid="neighborhood-graph"] [data-testid="graph-task"]').first().click();
    await expect(page).toHaveURL(/\/e\/krepi\/0\.1\//);
    expect(errors).toEqual([]);
  });
}

test('collapse a milestone at task level', async ({ page, isMobile }) => {
  test.skip(isMobile, 'collapse buttons are checked on desktop');
  const errors = watchErrors(page);
  await open(page, '/graph?level=task&focus=krepi/0.1/F00&up=1&down=1', 'light');
  await ready(page);
  await page.getByRole('button', { name: /^折叠 F00$/ }).click();
  await expect.poll(() => searchParam(page, 'c')).toBe('krepi/0.1/F00');
  await ready(page);
  await expect(page.locator('[data-testid="graph-milestone"][data-entity="krepi/0.1/F00"]')).toBeVisible();
  await page.getByRole('button', { name: /^展开 F00$/ }).click();
  await expect.poll(() => searchParam(page, 'c')).toBeNull();
  expect(errors).toEqual([]);
});

test('as of a past day: node states and the critical chain of that day', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, '/graph?asof=2026-11-04', 'light');
  await ready(page);
  await expect(page.getByTestId('graph-asof')).toContainText('2026-11-04');
  // On 11-04 the chain still started at F00/T01; today that task is complete and the chain is 3 long.
  await expect(page.getByTestId('graph-chain-chip').first()).toHaveText(/关键链\s*4\s*级/);
  await open(page, '/graph?level=task&asof=2026-11-04&focus=krepi/0.1/F00/T02', 'light');
  await ready(page);
  // In progress since 11-06.
  await expect(page.locator('[data-testid="graph-task"][data-entity="krepi/0.1/F00/T02"]')).toHaveAttribute('data-work', 'PLANNED');
  await noSidewaysScroll(page);
  await shot(page, 'asof', 'light');
  expect(errors).toEqual([]);
});

test('entity pages embed the neighbourhood (collapsed on phones)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  // The link of krepi@0.1 has no parameters: the graph opens at it (DEFAULT_VERSIONS).
  for (const [path, section, href] of [['/e/krepi/0.1/F00/T02', '#deps', /^\/graph\?/], ['/e/krepi/0.1/F00', '#deps', /^\/graph\?/], ['/e/krepi%400.1', '#graph', '/graph']] as const) {
    await open(page, path, 'light');
    const box = page.locator(`main ${section}`);
    if (isMobile) {
      await box.getByTestId('neighborhood-expand').click();
    }
    await expect(box.getByTestId('neighborhood-graph')).toBeVisible();
    await ready(page);
    expect(await box.locator('.react-flow__node').count()).toBeGreaterThan(1);
    await expect(box.getByTestId('neighborhood-open-graph')).toHaveAttribute('href', href);
    await noSidewaysScroll(page);
  }
  expect(errors).toEqual([]);
});

// ------------------------------------------------------------------------------------------------
// Review fixes: readable opening zoom (ux-desktop-6), task counts like the rest of the site
// (ux-desktop-12, ux-mobile-10, coverage-9), archived relations (data-plans-6), the phone drawer
// (ux-mobile-5).

/** Current zoom of the page canvas. */
const zoomOf = (page: Page) =>
  page.evaluate(`(() => {
    const vp = document.querySelector('[data-testid="graph-canvas"] .react-flow__viewport');
    return Number(/scale\\(([\\d.]+)\\)/.exec(vp.style.transform)[1]);
  })()`) as Promise<number>;

/** Number of nodes carrying an active-slot mark that are on the visible part of the canvas. */
const activeInView = (page: Page) =>
  page.evaluate(`(() => {
    const c = document.querySelector('[data-testid="graph-canvas"]').getBoundingClientRect();
    return [...document.querySelectorAll('.react-flow__node')].filter(n => {
      if (!/活动位/.test(n.textContent)) return false;
      const r = n.getBoundingClientRect();
      return r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom;
    }).length;
  })()`) as Promise<number>;

/** Number of nodes that are not wholly on the visible part of the canvas. */
const cutOff = (page: Page) =>
  page.evaluate(`(() => {
    const c = document.querySelector('[data-testid="graph-canvas"]').getBoundingClientRect();
    return [...document.querySelectorAll('.react-flow__node')].filter(n => {
      const r = n.getBoundingClientRect();
      return r.left < c.left || r.right > c.right || r.top < c.top || r.bottom > c.bottom;
    }).length;
  })()`) as Promise<number>;

test('opens at a readable zoom on the work in hand; the fit button shows compact nodes', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  for (const [path, name] of [['/graph', 'open-ms'], ['/graph?level=task', 'open-task']] as const) {
    await open(page, path, 'light');
    await ready(page);
    // 12 px node titles read at 11 px or more.
    expect(await zoomOf(page), path).toBeGreaterThanOrEqual(0.9);
    expect(await activeInView(page), `${path}: an active-slot node on screen`).toBeGreaterThan(0);
    await shot(page, name, 'light');
  }
  await page.getByTestId('graph-fit').click();
  await expect.poll(() => cutOff(page), { message: 'nodes cut off after 适配视图' }).toBe(0);
  // The few nodes of the fixture bundle are readable when they all fit: zoom out to the compact
  // form, at the milestone level, whose ids are the ones that grow.
  await open(page, '/graph', 'light');
  await ready(page);
  await expect(async () => {
    if (await zoomOf(page) >= 0.8) await page.getByRole('button', { name: '缩小' }).click();
    await expect(page.getByTestId('graph-canvas')).toHaveClass(/g-zfar/, { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  const z = await zoomOf(page);
  expect(z).toBeLessThan(0.8);
  // Compact milestone ids grow as the zoom shrinks: 11 px or more on screen.
  const px = ((await page.evaluate(`parseFloat(getComputedStyle(document.querySelector('.g-far-ms-id')).fontSize)`)) as number) * z;
  if (!isMobile) expect(px).toBeGreaterThanOrEqual(11);
  await shot(page, 'fit', 'light');
  expect(errors).toEqual([]);
});

test('the header counts tasks like the rest of the site and names archived relations', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  const v = core().entities.find(e => e.id === 'krepi@0.1') as Version;
  const cancelled = core().entities.filter((e): e is Task => e.kind === 'task' && e.version === v.id && e.work === 'CANCELLED').length;
  await open(page, '/graph', 'light');
  await ready(page);
  const count = page.getByTestId('graph-task-count');
  await expect(count).toContainText(`${v.counts!.total} 任务`);
  if (cancelled) await expect(count).toContainText(`另 ${cancelled} 个已取消`);
  else await expect(count).not.toContainText('已取消');
  // Relations into the archived kyma plan are not drawn; the header says how many were left out.
  // Since data-plans-6 the extractor itself leaves them out, so a current bundle may have none.
  const isKyma = (id: string) => id === 'kyma' || id.startsWith('kyma/') || id.startsWith('kyma@');
  const kyma = core().entities.some(e => e.id === 'kyma@0.1') && core().edges.some(e => e.kind !== 'sequence' && isKyma(e.from) !== isKyma(e.to));
  if (kyma && !isMobile) await expect(page.getByTestId('graph-archived')).toContainText('kyma 0.1');
  await expect(page.locator('[data-testid="graph-task"][data-entity^="kyma/"], [data-testid="graph-stub"][data-entity^="kyma/"]')).toHaveCount(0);
  await open(page, '/graph?level=task', 'light');
  await ready(page);
  await expect(page.locator('[data-entity^="kyma/"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('phone: the detail drawer closes, has touch-sized actions, and 聚焦 shows its effect', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the bottom drawer is the phone layout');
  const errors = watchErrors(page);
  await open(page, '/graph?sel=krepi/0.1/F00', 'light');
  await ready(page);
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  const close = sheet.getByTestId('graph-detail-close');
  expect((await close.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  for (const b of await sheet.getByTestId('graph-detail-actions').first().locator(':scope > *').all()) {
    expect((await b.boundingBox())!.height, (await b.innerText()).trim()).toBeGreaterThanOrEqual(44);
  }
  await shot(page, 'drawer', 'light');
  await close.tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => searchParam(page, 'sel')).toBeNull();

  await open(page, '/graph?sel=krepi/0.1/F00', 'light');
  await ready(page);
  const before = await page.locator('.react-flow__node').count();
  await page.getByRole('dialog').getByRole('button', { name: '聚焦' }).tap();
  await expect.poll(() => searchParam(page, 'focus')).toBe('krepi/0.1/F00');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await ready(page);
  await expect.poll(() => page.locator('.react-flow__node').count()).toBeLessThan(before);
  await expect(page.getByTestId('graph-focus-bar')).toBeVisible();
  await shot(page, 'focus-phone', 'light');
  expect(errors).toEqual([]);
});

// ---- Canvas drawer with snap points (ux-mobile-5, shared Sheet): on phones the detail drawer opens
// at 40 % with no overlay, so the selected node and its neighbours stay visible above it and the
// graph stays usable; the handle snaps it to 88 %.

test('phone: the detail drawer opens low without an overlay, keeps the node in view and snaps up', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the bottom drawer is the phone layout');
  const errors = watchErrors(page);
  await open(page, '/graph?sel=krepi/0.1/F00', 'light');
  await ready(page);
  const drawer = page.getByTestId('sheet-snap');
  await expect(drawer).toHaveAttribute('data-snap', 'low');
  await page.waitForTimeout(700);
  const vh = page.viewportSize()!.height;
  const top = (await drawer.boundingBox())!.y;
  expect(top).toBeGreaterThan(vh * 0.5);
  expect(top).toBeLessThan(vh * 0.7);
  await expect(page.locator('[data-vaul-overlay]')).toHaveCount(0);
  // The selected node is on screen above the drawer.
  const node = (await page.locator('.react-flow__node[data-id="krepi/0.1/F00"]').boundingBox())!;
  expect(node.y).toBeGreaterThan(0);
  expect(node.y + Math.min(node.height, 60)).toBeLessThan(top);
  await shot(page, 'drawer-low', 'light');
  // The handle snaps it up; the close button closes it.
  await page.getByTestId('sheet-snap-handle').tap();
  await expect(drawer).toHaveAttribute('data-snap', 'high');
  await page.waitForTimeout(700);
  expect((await drawer.boundingBox())!.y).toBeLessThan(vh * 0.2);
  await page.getByTestId('graph-detail-close').tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The 关键链 chip in the header has a 44 px touch target (its invisible hit area; ux-mobile-9).
  const chip = (await page.evaluate(`(() => {
    const b = document.querySelector('[data-testid="graph-chain-chip"]');
    if (!b) return null;
    const a = getComputedStyle(b, '::after');
    return Math.max(b.getBoundingClientRect().height, a.position === 'absolute' ? parseFloat(a.height) || 0 : 0);
  })()`)) as number | null;
  if (chip !== null) expect(chip).toBeGreaterThanOrEqual(44);
  expect(errors).toEqual([]);
});

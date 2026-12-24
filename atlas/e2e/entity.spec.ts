// Entity pages for ADRs, decisions, findings, owner decisions, records, documents, PRs and the
// small kinds (stage, capability, interface, scope item, sample, tag, commit), on real ids: they
// render without console errors or sideways scroll (desktop 1440×900, phone 390×844, light and
// dark), show the facts the owner asked for, keep view state in the URL, and keep wide document
// tables inside their own scroll box.
// Screenshots: <output folder>/screens/entity-<name>[-<section>]-<project>-<theme>.png — the top of
// the page (viewport) and, for long pages, each listed section scrolled to the top.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import type { Core } from '../shared/model.ts';
import { expect, quiet, test } from './quiet.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

let coreCache: Core | undefined;
function core(): Core {
  coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
  return coreCache;
}

/** Real ids per kind; the first of each kind that exists in the bundle is used. */
function pick(kind: string, preferred: string[]): string | undefined {
  const es = core().entities;
  for (const id of preferred) if (es.some(e => e.id === id && e.kind === kind)) return id;
  return es.find(e => e.kind === kind)?.id;
}

interface PageCase {
  name: string;
  id: string | undefined;
  /** Section ids to screenshot (scrolled to the top of the viewport). */
  sections?: string[];
  /** Section headings that must be on the page. */
  expectText?: string[];
}

const PAGES: PageCase[] = [
  { name: 'adr', id: pick('adr', ['ADR-0036']), sections: ['decisions', 'relations', 'links', 'history', 'mentions', 'source'], expectText: ['决策', '关系'] },
  { name: 'adr0037', id: pick('adr', ['ADR-0037']), sections: ['decisions', 'relations'] },
  { name: 'adr0034', id: pick('adr', ['ADR-0034']), sections: ['links', 'later'] },
  { name: 'adr0008', id: pick('adr', ['docs/decisions/0008-native-runtime-providers.md']) },
  { name: 'decision', id: pick('decision', ['ADR-0036#15']), sections: ['context', 'mentions'] },
  { name: 'finding', id: pick('finding', ['CD-01']), expectText: ['建议归属', '生命周期'] },
  { name: 'finding-removed', id: pick('finding', ['CD-04']) },
  { name: 'finding-open', id: pick('finding', ['KD-72']), sections: ['mentions'] },
  { name: 'od', id: pick('owner-decision', ['OD-K05']), expectText: ['问题', '推荐'] },
  { name: 'od-decided', id: pick('owner-decision', ['OD-K26']) },
  { name: 'record', id: pick('record', ['progress/history/krepi/2026-11-10-f03-t07-batch1.md']), sections: ['source'] },
  { name: 'record-start', id: pick('record', ['progress/history/kalyx/2026-11-06-f00-t00-start.md']) },
  { name: 'doc', id: pick('doc', ['plans/krepi-0.1.md']), sections: ['defines', 'source'] },
  { name: 'doc-status', id: pick('doc', ['progress/projects/krepi-0.1.md']), sections: ['defines'] },
  { name: 'pr', id: pick('pr', ['casxi-build#295']), sections: ['events'] },
  { name: 'pr-big', id: pick('pr', ['casxi-build#267']), sections: ['files', 'events'] },
  { name: 'pr-component', id: pick('pr', ['krepi#2']) },
  { name: 'stage', id: pick('stage', ['R03']) },
  { name: 'capability', id: pick('capability', ['CAP-13']) },
  { name: 'interface', id: pick('interface', ['IF-12']) },
  { name: 'scope', id: pick('scope-item', ['scope:krepi:线程、等待、上调与用户拷贝']) },
  { name: 'scope-inst', id: pick('scope-item', ['scope:kalyx:BC-TERMX']) },
  { name: 'scope-relations', id: pick('scope-item', ['scope:kyto:HIL 的 CM5 板型']), sections: ['prereq', 'relations'] },
  { name: 'finding-rejected', id: pick('finding', ['KD-61']), sections: ['owner'] },
  { name: 'sample', id: pick('sample', ['sample:kyto:1']) },
  { name: 'tag', id: pick('tag', ['tag:kalyx/v0.1.0']) },
  { name: 'commit', id: pick('commit', ['krepi@0f2fc85', 'casxi-build@0164816']) },
  { name: 'commit-build', id: pick('commit', ['casxi-build@6572deb']) },
];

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
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0, { timeout: 20_000 });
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

// Screenshots go to <output folder>/screens (ATLAS_E2E_OUT, see playwright.config.ts).
const screenPath = (name: string, theme: string) => `${test.info().project.outputDir}/screens/entity-${name}-${test.info().project.name}-${theme}.png`;

async function shot(page: Page, name: string, theme: string) {
  await page.screenshot({ path: screenPath(name, theme), animations: 'disabled' });
}

/** Scroll a section to the top (under the sticky bars) and take a viewport screenshot. */
async function sectionShot(page: Page, name: string, section: string, theme: string) {
  if ((await page.locator(`[id="${section}"]`).count()) === 0) return;
  // String form: the e2e tsconfig has no DOM library.
  await page.evaluate(`(() => {
    const n = document.getElementById(${JSON.stringify(section)});
    const top = n.getBoundingClientRect().top + window.scrollY - (window.innerWidth >= 1024 ? 72 : 120);
    window.scrollTo({ top: Math.max(0, top) });
  })()`);
  await page.waitForTimeout(250);
  await shot(page, `${name}-${section}`, theme);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  for (const c of PAGES) {
    test(`${c.name} renders (${theme})`, async ({ page }) => {
      test.skip(!c.id, `no ${c.name} entity in the bundle`);
      const errors = watchErrors(page);
      await page.goto(`${entityPath(c.id!)}?theme=${theme}`);
      await settle(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      for (const t of c.expectText ?? []) await expect(page.locator('main h2', { hasText: t }).first()).toBeVisible();
      await noSidewaysScroll(page);
      await shot(page, c.name, theme);
      for (const s of c.sections ?? []) await sectionShot(page, c.name, s, theme);
      await noSidewaysScroll(page);
      expect(errors).toEqual([]);
    });
  }
}

// ------------------------------------------------------------------------------------------------
// Behaviour (light theme only)

test('ADR decision deep link scrolls to the decision and the tag filter lives in the URL', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${entityPath('ADR-0036')}#d15`);
  await settle(page);
  const card = page.locator('[id="d15"]');
  await expect(card).toBeVisible();
  await expect(card).toBeInViewport();
  const tag = page.getByRole('group', { name: '按来源标注筛选' }).getByRole('button').nth(1);
  if (await tag.count()) {
    await tag.click();
    await expect(page).toHaveURL(/[?&]tag=/);
  }
  expect(errors).toEqual([]);
});

test('ADR relation graph shows the neighbourhood with a legend', async ({ page }) => {
  await page.goto(entityPath('ADR-0036'));
  await settle(page);
  const graph = page.getByTestId('adr-graph');
  await graph.scrollIntoViewIfNeeded();
  await expect(graph.locator('[data-entity]').first()).toBeVisible();
  await expect(page.getByText('改变对方').first()).toBeVisible();
});

test('the stage plan keeps its tables short: clamped cells, own scroll box, row expands', async ({ page }) => {
  const errors = watchErrors(page);
  // The longest milestone page of the krepi 0.1 plan (split by milestone, ADR-0066): its task rows are the dense ones.
  await page.goto(entityPath('plans/krepi-0.1-v00.md'));
  await settle(page);
  await expect(page.locator('main .md table').first()).toBeVisible();
  // The plan was 676 lines of dense text; unclamped, its task rows alone made the page ~87,000 px tall.
  const tallest = (await page.evaluate(`Math.max(...[...document.querySelectorAll('main .md tr')].map(r => r.getBoundingClientRect().height))`)) as number;
  expect(tallest, 'tallest table row').toBeLessThan(340);
  const height = (await page.evaluate('document.documentElement.scrollHeight')) as number;
  expect(height, 'document page height').toBeLessThan(test.info().project.name === 'mobile' ? 70_000 : 45_000);
  await noSidewaysScroll(page);
  const toggle = page.locator('main .md .md-cell-toggle').first();
  await toggle.scrollIntoViewIfNeeded();
  await expect(toggle).toHaveText('展开本行');
  await toggle.click();
  await expect(toggle).toHaveText('收起本行');
  expect(errors).toEqual([]);
});

test('a highlighted source line opens its row and scrolls to it', async ({ page }) => {
  const task = core().entities.find(e => e.id === 'krepi/0.1/F03/T07');
  test.skip(!task?.src?.line, 'task without a source line');
  // The task row is on its milestone page since the split (plans/krepi-0.1-f03.md), the document its source names.
  await page.goto(`${entityPath(task!.src!.path)}?lines=${task!.src!.line}`);
  await settle(page);
  const hl = page.locator('main .md tr.md-hl').first();
  await expect(hl).toBeInViewport();
  await expect(hl.locator('.md-cell-clamped')).toHaveCount(0);
});

test('finding page shows its lifecycle and owner tasks', async ({ page }) => {
  await page.goto(entityPath('CD-01'));
  await settle(page);
  // Registered open by casxi-build#215, absorbed by #243, still on the page.
  const steps = page.getByRole('list', { name: '生命周期' }).locator('li');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(1)).toContainText('已吸收');
  await expect(steps.nth(2)).toContainText('仍在状态页');
  await expect(page.locator('main [data-entity="kalyx/0.2/F01/T03"]').first()).toBeVisible();
});

test('owner decision title names the question', async ({ page }) => {
  await page.goto(entityPath('OD-K05'));
  await settle(page);
  await expect(page.locator('main h1')).toContainText('Linear');
  await expect(page.locator('main').getByText('恢复同步').first()).toBeVisible();
});

test('PR page lists its files and the changes it made', async ({ page }) => {
  await page.goto(entityPath('casxi-build#295'));
  await settle(page);
  await expect(page.locator('[id="files"]')).toContainText('0036-kyma-into-kyto-and-hil.md');
  await expect(page.locator('[id="events"] [data-entity="ADR-0036"]').first()).toBeVisible();
});

test('finding and owner-decision pages as of a past day', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  // CD-01 was registered on 11-06 and absorbed on 11-08: on 11-07 it was still open.
  await page.goto('/e/CD-01?theme=light&asof=2026-11-07');
  await expect(page.locator('main h1').first()).toBeVisible();
  const stamp = page.getByTestId('asof-stamp');
  await expect(stamp).toContainText('2026-11-07');
  await expect(stamp).toContainText('现在');
  await expect(page.locator('main #lifecycle')).toContainText('仍在状态页');
  await expect(page.locator('main #lifecycle')).not.toContainText('改为');
  // Before it was registered, the page says so.
  await page.goto('/e/CD-01?theme=light&asof=2026-11-05');
  await expect(page.getByTestId('asof-absent')).toContainText('尚未登记');
  await noSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('ADR page lists the owner decisions it concludes, from both sides', async ({ page }) => {
  // data-adrs-records-10: ADR-0024's own text names no OD in a parsed phrasing, but the register
  // records OD-K06, OD-K09 and OD-K10 as decided by it.
  await page.goto(entityPath('ADR-0024'));
  await settle(page);
  const list = page.getByTestId('adr-concluded-ods');
  await list.scrollIntoViewIfNeeded();
  for (const od of ['OD-K06', 'OD-K09', 'OD-K10']) await expect(list.locator(`[data-od="${od}"]`)).toBeVisible();
  // Marked 据待决登记 only when the ADR's own text does not conclude it (the join now reads both sides).
  const concludes = (core().entities.find(e => e.id === 'ADR-0024') as { concludes?: string[] } | undefined)?.concludes ?? [];
  if (concludes.includes('OD-K06')) await expect(list.locator('[data-od="OD-K06"]')).not.toContainText('据待决登记');
  else await expect(list.locator('[data-od="OD-K06"]')).toContainText('据待决登记');
});

test('wide document tables can take the rail’s width (宽版)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the rail exists on wide screens only');
  // ux-desktop-8: the status page's registers are wider than the 804 px column.
  await page.goto(entityPath('progress/projects/krepi-0.1.md'));
  await settle(page);
  const toggle = page.getByTestId('doc-wide');
  await expect(toggle).toBeVisible();
  const width = () => page.locator('main .md').first().evaluate(el => el.clientWidth);
  const before = await width();
  await toggle.click();
  await expect(page).toHaveURL(/[?&]wide=1/);
  await expect(page.locator('[data-layout="wide"]')).toBeVisible();
  await expect(page.getByRole('complementary', { name: '本页导航' })).toBeHidden();
  // The section strip stands in for the rail.
  await expect(page.getByRole('navigation', { name: '本页章节' })).toBeVisible();
  expect(await width()).toBeGreaterThan(before + 150);
  await noSidewaysScroll(page);
  await page.getByTestId('doc-wide').click();
  await expect(page).not.toHaveURL(/[?&]wide=1/);
});

test('phone: a heading reached from 目录 clears the sticky bars', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the section strip and the 目录 sheet are phone layouts');
  // ux-mobile-4: the floating 目录 button is there while the document is on screen, and the
  // heading it jumps to sits below the top bar and the section strip.
  await page.goto(entityPath('plans/krepi-0.1.md'));
  await settle(page);
  await page.locator('main .md h2').nth(3).scrollIntoViewIfNeeded();
  const fab = page.getByTestId('doc-toc-fab');
  await expect(fab).toBeVisible();
  for (const n of [3, 12]) {
    await page.getByTestId('doc-toc-fab').click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('button').nth(n).click();
    await expect(sheet).toBeHidden();
    await page.waitForFunction('location.hash.length > 1');
    await page.waitForTimeout(700);
    const pos = (await page.evaluate(`(() => {
      const h = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      const strip = document.querySelector('nav[aria-label="本页章节"]');
      return { top: h.getBoundingClientRect().top, stripBottom: strip.getBoundingClientRect().bottom };
    })()`)) as { top: number; stripBottom: number };
    expect(pos.top, 'heading below the sticky strip').toBeGreaterThanOrEqual(pos.stripBottom - 1);
    expect(pos.top, 'heading near the top').toBeLessThan(pos.stripBottom + 80);
  }
});

// Long documents for the deep-link case: the 700 KB krepi ID ledger (dense tables; its late headings are in
// its last chunk, near the end of the page), the krepi plan and status page, the krepi target scope. One
// that is missing or shorter than LONG_BYTES (a page split into smaller ones) is skipped.
const LONG_DOCS = ['plans/krepi-id-migration.md', 'plans/krepi-0.1.md', 'progress/projects/krepi-0.1.md', 'plans/krepi-target-scope.md'];
const LONG_BYTES = 150_000;

for (const id of LONG_DOCS) {
  test(`long documents mount progressively and deep links still land (${id})`, async ({ page }) => {
    test.setTimeout(90_000);
    // ux-mobile-6: a long document renders in chunks; a link to a heading lands on it and stays there, for a
    // heading in the middle and a late one (in a chunk near the end of the page), each a fresh page load.
    const doc = core().entities.find(e => e.id === id) as { bytes?: number; headings?: { depth: number; anchor: string }[] } | undefined;
    const h2 = doc?.headings?.filter(h => h.depth === 2) ?? [];
    test.skip(h2.length < 3 || (doc?.bytes ?? 0) < LONG_BYTES, 'document missing, short or with few headings');
    for (const h of [h2[Math.floor(h2.length / 2)], h2[h2.length - 2]]) {
      await page.goto('about:blank');
      await page.goto(`${entityPath(id)}#${encodeURIComponent(h.anchor)}`);
      await settle(page);
      const chunks = page.locator('main .md-chunks');
      await expect(chunks).toHaveAttribute('data-chunks', /^[2-9]|\d\d/);
      const heading = page.locator(`[id="${h.anchor}"]`);
      await expect(heading).toBeInViewport();
      // Every chunk mounts in the end, and the heading is still on screen.
      await expect.poll(async () => (await chunks.getAttribute('data-rendered')) === (await chunks.getAttribute('data-chunks'))).toBe(true);
      await expect(heading).toBeInViewport();
    }
    // Off-screen chunks are skipped by the browser until they come near the viewport.
    expect(await page.evaluate(`getComputedStyle(document.querySelector('main .md-chunk:not(.md-chunk-target)')).contentVisibility`)).toBe('auto');
  });
}

test('long documents stay responsive under 4× CPU throttling', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'one run is enough (Chromium CPU throttling)');
  test.setTimeout(120_000);
  // ux-mobile-6: on this dev server the krepi plan had a 3 s long task and ADR-0037 one of 5.5 s
  // before the documents mounted progressively; since the plan's split by milestone the krepi target
  // scope stands in for it. The bound is loose (shared machines); it catches a return to
  // whole-document rendering, not small regressions.
  await page.goto('/');
  await settle(page);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(`window.__longTasks = [];
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__longTasks.push(e.duration); }).observe({ type: 'longtask', buffered: true });`);
  for (const id of ['plans/krepi-target-scope.md', 'ADR-0037']) {
    await page.goto(entityPath(id));
    await expect(page.locator('main .md').first()).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(3000);
    const longest = (await page.evaluate('Math.max(0, ...window.__longTasks)')) as number;
    expect(longest, `${id}: longest task (ms)`).toBeLessThan(2000);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
});

test('finding page lists the tasks that rejected it as 已拒绝', async ({ page }) => {
  // Finding.rejectedBy: krepi/0.1/F03/T06 rejected KD-52 at its start; krepi/0.1/F03/T04 absorbed it.
  const f = core().entities.find(e => e.id === 'KD-52') as { rejectedBy?: string[] } | undefined;
  test.skip(!f?.rejectedBy?.length, 'no rejectedBy in the bundle');
  await page.goto(entityPath('KD-52'));
  await settle(page);
  const rejected = page.getByTestId('finding-rejected');
  await expect(rejected).toContainText('已拒绝');
  for (const t of f!.rejectedBy!) await expect(rejected.locator(`a[href="${entityPath(t)}"]`).first()).toBeVisible();
  // They are not owner tasks.
  await expect(page.locator('#owner').getByText('已拒绝', { exact: true }).first()).toBeVisible();
});

test('a scope item lists what it waits for and what waits for it, with the clauses', async ({ page }) => {
  // edges package / coverage-3: target-scope relations (Edge.targetScope) on the item's page.
  const id = 'scope:kyto:HIL 的 CM5 板型';
  test.skip(!core().entities.some(e => e.id === id), 'no such scope item');
  const edges = core().edges.filter(e => !e.aggregate && (e.from === id || e.to === id));
  await page.goto(entityPath(id));
  await settle(page);
  const rel = page.getByTestId('scope-relations');
  await expect(rel).toBeVisible();
  const waits = edges.filter(e => e.from === id && e.kind === 'version-prereq');
  const waited = edges.filter(e => e.to === id && e.kind === 'version-prereq');
  await expect(rel.locator('[data-group="waits"] li')).toHaveCount(waits.length);
  await expect(rel.locator('[data-group="waited"] li')).toHaveCount(waited.length);
  await expect(rel.locator('[data-group="waits"]')).toContainText('等待');
  await expect(rel.locator('[data-group="waited"]')).toContainText('被等待');
  // The 前提 clause 「HIL 首版」 points at its item.
  await expect(page.locator('#prereq').getByTestId('prereq-targets').locator('[data-entity="scope:kyto:HIL 首版"]')).toBeVisible();
  // The mentions note no longer claims no document names it.
  await expect(page.locator('main')).not.toContainText('没有其他文档按名称链接这一条');
});

test('a decided owner decision says where its question was read', async ({ page }) => {
  const od = core().entities.find(e => e.kind === 'owner-decision' && (e as { fromRow?: unknown }).fromRow && (e as { question?: string }).question);
  test.skip(!od, 'no OwnerDecision.fromRow in the bundle');
  await page.goto(entityPath(od!.id));
  await settle(page);
  await expect(page.getByTestId('od-from-row')).toContainText('最后一版');
});

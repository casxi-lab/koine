// Entity pages for ADRs, decisions, findings, owner decisions, records, documents, PRs and the
// small kinds (stage, capability, interface, scope item, sample, tag, commit): they render without
// console errors or sideways scroll (desktop 1440×900, phone 390×844, light and dark), show the
// facts the owner asked for, keep view state in the URL, and keep wide document tables inside their
// own scroll box. The ids are those of the fixture bundle (scripts/write-fixture-bundle.ts).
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

/** The first of `preferred` in the bundle, else its first entity of the kind (on another bundle). */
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
  { name: 'adr-amended', id: pick('adr', ['ADR-0021']), sections: ['links', 'relations'] },
  { name: 'decision', id: pick('decision', ['ADR-0036#2']), sections: ['context', 'mentions'] },
  { name: 'finding', id: pick('finding', ['KD-73']), expectText: ['建议归属', '生命周期'] },
  { name: 'finding-open', id: pick('finding', ['KD-72']), sections: ['mentions'] },
  { name: 'od', id: pick('owner-decision', ['OD-K05']), expectText: ['问题', '推荐'] },
  { name: 'od-decided', id: pick('owner-decision', ['OD-K04']) },
  { name: 'record', id: pick('record', ['progress/history/krepi/2026-11-05-f00-t01-close.md']), sections: ['source'] },
  { name: 'record-start', id: pick('record', ['progress/history/krepi/2026-11-03-f00-t01-start.md']) },
  { name: 'doc', id: pick('doc', ['plans/krepi-0.1.md']), sections: ['defines', 'source'] },
  { name: 'doc-status', id: pick('doc', ['progress/projects/krepi-0.1.md']), sections: ['defines'] },
  { name: 'pr', id: pick('pr', ['casxi-build#313']), sections: ['files', 'events'] },
  { name: 'pr-component', id: pick('pr', ['krepi#12']) },
  { name: 'stage', id: pick('stage', ['R02']) },
  { name: 'capability', id: pick('capability', ['CAP-03']) },
  { name: 'interface', id: pick('interface', ['IF-02']) },
  { name: 'scope', id: pick('scope-item', ['scope:kalyx:RAT-INTERVAL']) },
  { name: 'scope-inst', id: pick('scope-item', ['scope:kalyx:RAT-BOUND']) },
  { name: 'scope-relations', id: pick('scope-item', ['scope:krepi:延迟测量']), sections: ['prereq', 'relations'] },
  { name: 'finding-rejected', id: pick('finding', ['KD-71']), sections: ['owner'] },
  { name: 'sample', id: pick('sample', ['sample:kyto:1']) },
  { name: 'tag', id: pick('tag', ['tag:krepi/v0.0.1']) },
  { name: 'commit', id: pick('commit', ['krepi@1a2b3c4']) },
  { name: 'commit-build', id: core().entities.find(e => e.kind === 'commit' && e.repo === 'casxi-build')?.id },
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
  await page.goto(`${entityPath('ADR-0036')}#d2`);
  await settle(page);
  const card = page.locator('[id="d2"]');
  await expect(card).toBeVisible();
  await expect(card).toBeInViewport();
  await page.getByRole('group', { name: '按来源标注筛选' }).getByRole('button', { name: '设计定' }).click();
  await expect(page).toHaveURL(/[?&]tag=/);
  await expect(page.getByTestId('decision-card')).toHaveCount(1);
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
  await page.goto(entityPath('plans/krepi-0.1.md'));
  await settle(page);
  await expect(page.locator('main .md table').first()).toBeVisible();
  // The deliverable of F00/T03 is a paragraph: unclamped, its row alone is taller than this on a phone.
  const tallest = (await page.evaluate(`Math.max(...[...document.querySelectorAll('main .md tr')].map(r => r.getBoundingClientRect().height))`)) as number;
  expect(tallest, 'tallest table row').toBeLessThan(340);
  await noSidewaysScroll(page);
  const toggle = page.locator('main .md .md-cell-toggle').first();
  await toggle.scrollIntoViewIfNeeded();
  await expect(toggle).toHaveText('展开本行');
  await toggle.click();
  await expect(toggle).toHaveText('收起本行');
  expect(errors).toEqual([]);
});

test('a highlighted source line opens its row and scrolls to it', async ({ page }) => {
  // A task whose row has a clamped cell; its source names the document and the line.
  const task = core().entities.find(e => e.id === 'krepi/0.1/F00/T03');
  await page.goto(`${entityPath(task!.src!.path)}?lines=${task!.src!.line}`);
  await settle(page);
  const hl = page.locator('main .md tr.md-hl').first();
  await expect(hl).toBeInViewport();
  await expect(hl.locator('.md-cell').first()).toBeVisible();
  await expect(hl.locator('.md-cell-clamped')).toHaveCount(0);
});

test('finding page shows its lifecycle and owner tasks', async ({ page }) => {
  await page.goto(entityPath('KD-71'));
  await settle(page);
  // Registered open on 11-06, absorbed on 11-09, still on the page.
  const steps = page.getByRole('list', { name: '生命周期' }).locator('li');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(1)).toContainText('已吸收');
  await expect(steps.nth(2)).toContainText('仍在状态页');
  await expect(page.locator('main [data-entity="krepi/0.1/F01/T00"]').first()).toBeVisible();
});

test('owner decision title names the question', async ({ page }) => {
  await page.goto(entityPath('OD-K05'));
  await settle(page);
  await expect(page.locator('main h1')).toContainText('托管服务');
  await expect(page.locator('main').getByText('先用托管服务').first()).toBeVisible();
});

test('PR page lists its files and the changes it made', async ({ page }) => {
  await page.goto(entityPath('casxi-build#313'));
  await settle(page);
  await expect(page.locator('[id="files"]')).toContainText('0036-hardware-direction.md');
  await expect(page.locator('[id="events"] [data-entity="ADR-0036"]').first()).toBeVisible();
});

test('finding and owner-decision pages as of a past day', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  // KD-71 was registered on 11-06 and absorbed on 11-09: on 11-07 it was still open.
  await page.goto('/e/KD-71?theme=light&asof=2026-11-07');
  await expect(page.locator('main h1').first()).toBeVisible();
  const stamp = page.getByTestId('asof-stamp');
  await expect(stamp).toContainText('2026-11-07');
  await expect(stamp).toContainText('现在');
  await expect(page.locator('main #lifecycle')).toContainText('仍在状态页');
  await expect(page.locator('main #lifecycle')).not.toContainText('改为');
  // Before it was registered, the page says so.
  await page.goto('/e/KD-71?theme=light&asof=2026-11-05');
  await expect(page.getByTestId('asof-absent')).toContainText('尚未登记');
  await noSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('ADR page lists the owner decisions it concludes, from both sides', async ({ page }) => {
  // data-adrs-records-10: what the ADR's own text concludes, and what the register records as
  // decided by it; marked 据待决登记 only when the text does not say so.
  await page.goto(entityPath('ADR-0030'));
  await settle(page);
  const list = page.getByTestId('adr-concluded-ods');
  await list.scrollIntoViewIfNeeded();
  await expect(list.locator('[data-od="OD-K04"]')).toBeVisible();
  await expect(list.locator('[data-od="OD-K04"]')).not.toContainText('据待决登记');
  await page.goto(entityPath('OD-K04'));
  await settle(page);
  await expect(page.locator('main [data-entity="ADR-0030"]').first()).toBeVisible();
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
  for (const name of ['F00 工具链与检查门', '里程碑']) {
    await page.getByTestId('doc-toc-fab').click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('button', { name }).click();
    await expect(sheet).toBeHidden();
    // The hash names this round's heading, not the one before.
    await expect.poll(() => page.evaluate('document.getElementById(decodeURIComponent(location.hash.slice(1)))?.textContent ?? ""')).toContain(name);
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

// Documents for the deep-link case: long enough to render in chunks (src/views/entity/docChunks.ts).
const LONG_DOCS = ['plans/krepi-target-scope.md'];
const LONG_BYTES = 100_000;

for (const id of LONG_DOCS) {
  test(`long documents mount progressively and deep links still land (${id})`, async ({ page }) => {
    test.setTimeout(90_000);
    // ux-mobile-6: a long document renders in chunks; a link to a heading lands on it and stays there, for a
    // heading in the middle and a late one (in a chunk near the end of the page), each a fresh page load.
    const doc = core().entities.find(e => e.id === id) as { bytes?: number; headings?: { depth: number; anchor: string }[] } | undefined;
    const h2 = doc?.headings?.filter(h => h.depth === 2) ?? [];
    expect(h2.length, 'headings').toBeGreaterThanOrEqual(3);
    expect(doc?.bytes ?? 0, 'bytes').toBeGreaterThan(LONG_BYTES);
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

test('finding page lists the tasks that rejected it as 已拒绝', async ({ page }) => {
  // Finding.rejectedBy: krepi/0.1/F00/T02 left KD-71 out at its start; krepi/0.1/F01/T00 took it.
  const f = core().entities.find(e => e.id === 'KD-71') as { rejectedBy?: string[] } | undefined;
  expect(f?.rejectedBy ?? []).not.toEqual([]);
  await page.goto(entityPath('KD-71'));
  await settle(page);
  const rejected = page.getByTestId('finding-rejected');
  await expect(rejected).toContainText('已拒绝');
  for (const t of f!.rejectedBy!) await expect(rejected.locator(`a[href="${entityPath(t)}"]`).first()).toBeVisible();
  // They are not owner tasks.
  await expect(page.locator('#owner').getByText('已拒绝', { exact: true }).first()).toBeVisible();
});

test('a scope item lists what it waits for and what waits for it, with the clauses', async ({ page }) => {
  // edges package / coverage-3: target-scope relations (Edge.targetScope) on the item's page.
  const id = 'scope:krepi:延迟测量';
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
  // The 前提 clause points at the item it names.
  await expect(page.locator('#prereq').getByTestId('prereq-targets').locator('[data-entity="scope:kalyx:RAT-BOUND"]')).toBeVisible();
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

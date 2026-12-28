// Smoke test: every route renders without console errors, nothing scrolls the page sideways, in
// light and dark, at desktop (1440×900) and phone (390×844) sizes. Screenshots go to
// <output folder>/screens/<name>-<project>-<theme>.png for review (test-results/ unless
// ATLAS_E2E_OUT names another folder, see playwright.config.ts).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import type { Core, Entity } from '../shared/model.ts';
import { sample } from '../tests/fixtures/usage/sample.ts';
import { expect, quiet, test } from './quiet.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

const ROUTES: [name: string, path: string][] = [
  ['overview', '/'],
  ['board-page', '/board'],
  ['roadmap', '/roadmap'],
  ['graph', '/graph'],
  ['timeline', '/timeline'],
  ['tasks', '/tasks'],
  ['adrs', '/adrs'],
  ['findings', '/findings'],
  ['decisions', '/decisions'],
  ['decision-list', '/decisions/list'],
  ['docs', '/docs'],
  ['prs', '/prs'],
  ['sessions', '/sessions'],
  ['usage', '/usage'],
  ['commands', '/commands'],
  ['quality', '/quality'],
  ['not-found', '/no-such-page'],
];

/** Same encoding as src/data/href.ts (kept local: the e2e program does not resolve site aliases). */
const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

function core(): Core {
  return JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
}

/**
 * A task with source lines (excerpt + highlight), a whole document (full text + headings), and an
 * entity whose id needs escaping in the URL ("#" in criteria and decisions).
 */
function sampleEntities(): [name: string, entity: Entity][] {
  const entities = core().entities;
  const task = entities.find(e => e.kind === 'task' && e.src?.line) ?? entities.find(e => e.kind === 'task');
  const isStagePlan = (e: Entity) => e.kind === 'doc' && 'contentShard' in e && (e as { docKind?: string }).docKind === 'stage-plan';
  const doc = entities.find(e => isStagePlan(e) && e.id === 'plans/krepi-0.1.md') ?? entities.find(isStagePlan)
    ?? entities.find(e => 'contentShard' in e);
  const hashed = entities.find(e => e.kind === 'criterion' || e.kind === 'decision');
  const out: [string, Entity][] = [];
  if (task) out.push(['entity-task', task]);
  if (doc) out.push(['entity-doc', doc]);
  if (hashed) out.push(['entity-hashed', hashed]);
  return out;
}

/** Text of a document entity from its shard (the bundle on disk). */
function docText(e: Entity): string {
  const shard = (e as { contentShard?: string }).contentShard ?? '';
  const file = `${ROOT}public/data/docs/${shard.endsWith('.json') ? shard : `${shard}.json`}`;
  return (JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>)[e.id] ?? '';
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', r => {
    // Aborted module preloads during navigation are not failures.
    if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push(`request: ${r.url()} ${r.failure()?.errorText}`);
  });
  return errors;
}

async function settle(page: Page) {
  await quiet(page);
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  await expect(page.locator('main h1').first()).toBeVisible();
  // Fonts and KaTeX layout. (String expressions: the e2e program has no DOM lib.)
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

/** Full-page screenshot; overlays (palette, hover card, sheet) are taken at viewport size. */
async function shot(page: Page, name: string, theme: string, fullPage = true) {
  const { name: project, outputDir } = test.info().project;
  await page.screenshot({ path: `${outputDir}/screens/${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

/** The entity id of the chip the page hit-tests at (x, y): what a tap there would open. */
async function chipAt(page: Page, x: number, y: number): Promise<string | null> {
  return (await page.evaluate(
    `document.elementFromPoint(${x}, ${y})?.closest('a[data-entity]')?.getAttribute('data-entity') ?? null`,
  )) as string | null;
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  for (const [name, path] of ROUTES) {
    test(`${name} renders (${theme})`, async ({ page }) => {
      const errors = watchErrors(page);
      // Asked of the deploy server alone, which has it from the Mac; without an answer the console has a 404.
      if (name === 'usage') await page.route(url => url.pathname.endsWith('/api/usage'), route => route.fulfill({ json: sample }));
      await page.goto(`${path}?theme=${theme}`);
      await settle(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await noSidewaysScroll(page);
      await shot(page, name, theme);
      expect(errors).toEqual([]);
    });
  }

  test(`entity pages render (${theme})`, async ({ page }) => {
    const samples = sampleEntities();
    expect(samples.length).toBeGreaterThan(0);
    for (const [name, e] of samples) {
      const errors = watchErrors(page);
      await page.goto(`${entityPath(e.id)}?theme=${theme}`);
      await settle(page);
      await expect(page.locator('main h1').first()).toContainText(e.title);
      if (name === 'entity-task') await expect(page.locator('main .md-hl').first()).toBeVisible();
      if (name === 'entity-doc') {
        await expect(page.locator('main .md h2').first()).toBeVisible();
        // Relative links to other Markdown files are rewritten to in-site entity routes.
        if (e.id === 'plans/krepi-0.1.md') {
          const text = docText(e);
          if (text.includes('](../progress/projects/krepi-0.1.md)')) {
            await expect(page.locator('main .md a[href="/e/progress/projects/krepi-0.1.md"]')).not.toHaveCount(0);
          }
          // A link to an ADR file opens the ADR entity that owns the file (keeping an anchor if any).
          const adr = /\]\(\.\.\/docs\/decisions\/(\d{4})-[^)#]*\.md(#[^)]*)?\)/.exec(text);
          expect(adr, 'the krepi 0.1 plan links an ADR file').not.toBeNull();
          await expect(page.locator(`main .md a[href^="/e/ADR-${adr![1]}${adr![2] ? '#' : ''}"]`)).not.toHaveCount(0);
        }
      }
      if (name === 'entity-hashed') expect(new URL(page.url()).pathname).toContain('%23');
      await noSidewaysScroll(page);
      await shot(page, name, theme);
      expect(errors).toEqual([]);
    }
  });
}

test('command palette searches and opens an entity', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/?theme=light');
  await settle(page);
  if (isMobile) await page.getByTestId('search-button-mobile').tap();
  else await page.keyboard.press('ControlOrMeta+k');
  const input = page.getByTestId('palette-input');
  await expect(input).toBeVisible();
  await input.fill('krepi');
  await expect(page.getByTestId('palette-item').first()).toBeVisible();
  await shot(page, 'palette', 'light', false);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/e\//);
  await settle(page);
  await page.goto('/?theme=dark');
  await settle(page);
  if (isMobile) await page.getByTestId('search-button-mobile').tap();
  else await page.keyboard.press('/');
  await page.getByTestId('palette-input').fill('调度');
  await expect(page.getByTestId('palette-item').first()).toBeVisible();
  await shot(page, 'palette', 'dark', false);
  expect(errors).toEqual([]);
});

test('entity chip previews on hover and opens on tap', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/tasks?theme=light');
  await settle(page);
  // Task ids are entity chips: the id column of the table (desktop), the head of each card (phone).
  const chip = page.locator(isMobile ? '[data-testid="task-card"] a[data-entity]' : '[data-testid="task-table"] [role="cell"] a[data-entity]').first();
  await expect(chip).toBeVisible();
  const id = (await chip.getAttribute('data-entity'))!;
  expect(id).toBeTruthy();
  if (!isMobile) {
    await chip.hover();
    const preview = page.getByTestId('entity-preview');
    await expect(preview).toBeVisible();
    await expect(preview).toContainText(id);
    const open = preview.getByRole('link', { name: '打开' });
    await expect(open).toBeVisible();
    await shot(page, 'hovercard', 'light', false);
    await open.click();
  } else {
    // Touch: no hover card. The chip stays small but its hit area is at least 44 px tall.
    const box = (await chip.boundingBox())!;
    expect(box.height).toBeLessThan(30);
    const x = box.x + box.width / 2;
    const top = box.y + box.height / 2 - 21;
    const bottom = box.y + box.height / 2 + 21;
    expect(await chipAt(page, x, top), 'tap just above the chip').toBe(id);
    expect(await chipAt(page, x, bottom), 'tap just below the chip').toBe(id);
    await page.touchscreen.tap(x, top);
  }
  // The chip's own entity page opened (URL objects keep the path encoded as entityPath does).
  await expect(page).toHaveURL(url => url.pathname === entityPath(id));
  await settle(page);
  await expect(page.locator('main h1').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('as-of strip sits in the top bar, not over the page', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/tasks?theme=light&asof=2026-11-08');
  await settle(page);
  const strip = page.getByTestId('as-of-banner');
  await expect(strip).toBeVisible();
  await expect(strip).toContainText('2026-11-08');
  // Inside the sticky header, and the page starts below it.
  await expect(page.locator('header [data-testid="as-of-banner"]')).toHaveCount(1);
  const s = (await strip.boundingBox())!;
  const main = (await page.locator('main').boundingBox())!;
  expect(main.y).toBeGreaterThanOrEqual(s.y + s.height - 1);
  const reset = page.getByTestId('as-of-reset');
  if (isMobile) expect((await reset.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await noSidewaysScroll(page);
  await shot(page, 'asof-strip', 'light', false);
  await reset.click();
  await expect(strip).toHaveCount(0);
  await expect(page).not.toHaveURL(/asof=/);
  expect(errors).toEqual([]);
});

test('segmented control: names and phone size', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/?theme=light');
  await settle(page);
  if (!isMobile) {
    // Icon-only segments take their title as the accessible name.
    await expect(page.getByRole('radiogroup', { name: '主题' }).getByRole('radio', { name: '浅色' })).toHaveAttribute('aria-checked', 'true');
    expect(errors).toEqual([]);
    return;
  }
  await page.getByRole('button', { name: '更多' }).tap();
  const group = page.getByRole('dialog').getByRole('radiogroup', { name: '主题' });
  // Text segments keep their visible text as the name (no aria-label from the title).
  const light = group.getByRole('radio', { name: '浅色' });
  await expect(light).toBeVisible();
  await expect(light).not.toHaveAttribute('aria-label', /.*/);
  expect((await light.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(errors).toEqual([]);
});

test('mobile "更多" sheet lists the remaining pages', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone navigation only');
  const errors = watchErrors(page);
  await page.goto('/?theme=light');
  await settle(page);
  await page.getByRole('button', { name: '更多' }).tap();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('link', { name: '数据质量' })).toBeVisible();
  await shot(page, 'more-sheet', 'light', false);
  await sheet.getByRole('link', { name: 'ADR' }).tap();
  await expect(page).toHaveURL(/\/adrs$/);
  expect(errors).toEqual([]);
});

test('bottom nav: 更多 is the current cell on the pages its sheet lists', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone navigation only');
  // ux-mobile-8.
  const more = page.getByTestId('bottom-nav-more');
  for (const path of ['/findings', '/tasks', '/quality', '/timeline', '/roadmap']) {
    await page.goto(path);
    await settle(page);
    await expect(more).toHaveAttribute('aria-current', 'page');
  }
  for (const path of ['/', '/decisions', '/board']) {
    await page.goto(path);
    await settle(page);
    await expect(more).not.toHaveAttribute('aria-current', /.*/);
  }
});

test('touch targets of small controls reach 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch screens only');
  // ux-mobile-9: the 截至 button of the 更多 sheet; every button on the overview, a task, a version
  // and an ADR page (with its invisible hit area); heading anchors in documents.
  await page.goto('/');
  await settle(page);
  await page.getByRole('button', { name: '更多' }).tap();
  const asOf = page.getByRole('dialog').getByTestId('as-of');
  expect((await asOf.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.keyboard.press('Escape');
  for (const path of ['/', entityPath('krepi/0.1/F01/T00'), entityPath('krepi@0.1'), entityPath('ADR-0036')]) {
    await page.goto(path);
    await settle(page);
    const small = (await page.evaluate(`[...document.querySelectorAll('main button')].map(b => {
      const r = b.getBoundingClientRect();
      if (!r.height) return null;
      const a = getComputedStyle(b, '::after');
      const hit = a.content !== 'none' && a.position === 'absolute' ? parseFloat(a.height) || 0 : 0;
      return Math.max(r.height, hit) < 44 ? (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 24) : null;
    }).filter(Boolean)`)) as string[];
    expect(small, `buttons under 44 px on ${path}`).toEqual([]);
  }
  const anchor = (await page.evaluate(`(() => {
    const a = document.querySelector('main .md h2 > .md-anchor');
    const s = a && getComputedStyle(a, '::after');
    return s ? { w: parseFloat(s.width), h: parseFloat(s.height) } : null;
  })()`)) as { w: number; h: number } | null;
  expect(anchor?.w ?? 0).toBeGreaterThanOrEqual(44);
  expect(anchor?.h ?? 0).toBeGreaterThanOrEqual(44);
});

test('muted text meets WCAG AA on the surfaces, light and dark', async ({ page }) => {
  // ux-desktop-10: --ink-3 carries dates, counts and hints at 10–13 px.
  for (const theme of THEMES) {
    await page.goto(`/?theme=${theme}`);
    await settle(page);
    const ratios = (await page.evaluate(`(() => {
      const css = getComputedStyle(document.documentElement);
      const hex = v => css.getPropertyValue(v).trim();
      const lum = h => {
        const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      return [ratio(hex('--ink-3'), hex('--surface')), ratio(hex('--ink-3'), hex('--plane'))];
    })()`)) as number[];
    for (const r of ratios) expect(r, `${theme} muted text contrast`).toBeGreaterThanOrEqual(4.5);
  }
});

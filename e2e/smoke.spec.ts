// Smoke test: every route renders without console errors, nothing scrolls the page sideways, in
// light and dark, at desktop (1440×900) and phone (390×844) sizes. Screenshots go to
// test-results/screens/<name>-<project>-<theme>.png for review.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type { Core, Entity } from '../shared/model.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

const ROUTES: [name: string, path: string][] = [
  ['overview', '/'],
  ['roadmap', '/roadmap'],
  ['graph', '/graph'],
  ['timeline', '/timeline'],
  ['tasks', '/tasks'],
  ['adrs', '/adrs'],
  ['findings', '/findings'],
  ['decisions', '/decisions'],
  ['docs', '/docs'],
  ['prs', '/prs'],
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
  await page.waitForLoadState('networkidle');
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
  const project = test.info().project.name;
  await page.screenshot({ path: `${ROOT}test-results/screens/${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  for (const [name, path] of ROUTES) {
    test(`${name} renders (${theme})`, async ({ page }) => {
      const errors = watchErrors(page);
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
  await page.locator('[data-entity]').first().click();
  await expect(page).toHaveURL(/\/e\//);
  await settle(page);
  const chip = page.locator('main a[data-entity]').first();
  await expect(chip).toBeVisible();
  if (!isMobile) {
    await chip.hover();
    const preview = page.getByTestId('entity-preview');
    await expect(preview).toBeVisible();
    await expect(preview.getByRole('link', { name: '打开' })).toBeVisible();
    await shot(page, 'hovercard', 'light', false);
  }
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

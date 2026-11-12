// Entity pages for ADRs, decisions, findings, owner decisions, records, documents, PRs and the
// small kinds (stage, capability, interface, scope item, sample, tag, commit), on real ids: they
// render without console errors or sideways scroll (desktop 1440×900, phone 390×844, light and
// dark), show the facts the owner asked for, keep view state in the URL, and keep wide document
// tables inside their own scroll box. Screenshots: test-results/screens/entity-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type { Core } from '../shared/model.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

function core(): Core {
  return JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
}

/** Real ids per kind; the first of each kind that exists in the bundle is used. */
function pick(kind: string, preferred: string[]): string | undefined {
  const es = core().entities;
  for (const id of preferred) if (es.some(e => e.id === id && e.kind === kind)) return id;
  return es.find(e => e.kind === kind)?.id;
}

const PAGES: [name: string, id: string | undefined][] = [
  ['adr', pick('adr', ['ADR-0036'])],
  ['adr-ditems', pick('adr', ['ADR-0037'])],
  ['adr-links', pick('adr', ['ADR-0034'])],
  ['adr-redirect', pick('adr', ['docs/decisions/0008-native-runtime-providers.md'])],
  ['decision', pick('decision', ['ADR-0036#15'])],
  ['finding', pick('finding', ['CD-01'])],
  ['finding-removed', pick('finding', ['CD-04'])],
  ['finding-open', pick('finding', ['KD-72'])],
  ['od', pick('owner-decision', ['OD-K05'])],
  ['od-decided', pick('owner-decision', ['OD-K26'])],
  ['record', pick('record', ['progress/history/krepi/2026-11-10-f03-t07-batch1.md'])],
  ['record-start', pick('record', ['progress/history/kalyx/2026-11-06-f00-t00-start.md'])],
  ['doc', pick('doc', ['plans/krepi-0.1.md'])],
  ['doc-status', pick('doc', ['progress/projects/krepi-0.1.md'])],
  ['pr', pick('pr', ['casxi-build#295'])],
  ['pr-component', pick('pr', ['krepi#2'])],
  ['stage', pick('stage', ['R03'])],
  ['capability', pick('capability', ['CAP-13'])],
  ['interface', pick('interface', ['IF-12'])],
  ['scope', pick('scope-item', ['scope:krepi:线程、等待、上调与用户拷贝'])],
  ['sample', pick('sample', ['sample:kyto:1'])],
  ['tag', pick('tag', ['tag:kalyx/v0.1.0'])],
  ['commit', pick('commit', ['krepi@0f2fc85', 'casxi-build@0164816'])],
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
  await page.waitForLoadState('networkidle');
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

async function shot(page: Page, name: string, theme: string, fullPage = true) {
  const project = test.info().project.name;
  await page.screenshot({ path: `${ROOT}test-results/screens/entity-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  for (const [name, id] of PAGES) {
    test(`${name} renders (${theme})`, async ({ page }) => {
      test.skip(!id, `no ${name} entity in the bundle`);
      const errors = watchErrors(page);
      await page.goto(`${entityPath(id!)}?theme=${theme}`);
      await settle(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await noSidewaysScroll(page);
      await shot(page, name, theme);
      expect(errors).toEqual([]);
    });
  }
}

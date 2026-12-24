// List pages (/tasks, /adrs, /findings, /decisions, /docs, /prs, /quality): render without console
// errors and without sideways scroll at desktop (1440×900) and phone (390×844) sizes, light and
// dark; filters, sort and grouping write the URL and survive a reload; lists are virtualized;
// charts have tooltips and table views; the ADR network selects and opens ADRs.
// Screenshots: <output folder>/screens/lists-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import type { Core, Entity } from '../shared/model.ts';
import { expect, quiet, test } from './quiet.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

let coreCache: Core | undefined;
function core(): Core {
  coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
  return coreCache;
}
const countKind = (k: string) => core().entities.filter(e => e.kind === k).length;

/** Copies of each kind of `longBundle`: enough for lists several screens long. */
const COPIES = 160;
/** The bundle with `COPIES` more tasks, findings and PRs, copies of its own under ids of their own. */
function longBundle(): Core {
  const own = (k: string) => core().entities.filter(e => e.kind === k);
  const copy = (k: string, rename: (e: Entity, n: number) => object) =>
    Array.from({ length: COPIES }, (_, i) => {
      const e = own(k)[i % own(k).length];
      return { ...e, ...rename(e, 1000 + i) } as Entity;
    });
  return {
    ...core(),
    entities: [
      ...core().entities,
      ...copy('task', (e, n) => ({ id: `${e.id.slice(0, e.id.lastIndexOf('/'))}/T${n}` })),
      ...copy('finding', (_, n) => ({ id: `KD-${n}`, number: `KD-${n}` })),
      ...copy('pr', (e, n) => ({ id: `${e.id.slice(0, e.id.lastIndexOf('#'))}#${n}`, number: n })),
    ],
  };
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

async function shot(page: Page, name: string, theme: string) {
  const project = test.info().project.name;
  const file = `lists-${name}-${project}-${theme}.png`;
  await page.screenshot({ path: `${test.info().project.outputDir}/screens/${file}`, animations: 'disabled' });
}

const isMobile = () => test.info().project.name === 'mobile';
const search = (page: Page) => new URL(page.url()).searchParams;

test.use({ contextOptions: { reducedMotion: 'reduce' } });


test('scroll probe', async ({ page }) => {
  await page.route('**/data/core.json', route => route.fulfill({ json: longBundle() }));
  await page.addInitScript(`(() => {
    const w = window; w.__scroll = [];
    const own = w.scrollTo.bind(w);
    w.scrollTo = (...a) => { w.__scroll.push([Math.round(performance.now()), 'scrollTo', JSON.stringify(a), w.scrollY, (new Error().stack || '').split('\\n').slice(2, 4).map(l => l.trim().replace(/https?:\\/\\/[^/]+/, '').slice(0, 90)).join(' | ')]); return own(...a); };
    for (const t of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'click']) w.addEventListener(t, () => w.__scroll.push([Math.round(performance.now()), 'input', t, w.scrollY]), true);
    let last = -1;
    w.addEventListener('scroll', () => { if (w.scrollY !== last) { last = w.scrollY; w.__scroll.push([Math.round(performance.now()), 'scroll', last]); } }, true);
  })()`);
  const mark = `(() => {
    document.querySelector('[data-e2e-target]')?.removeAttribute('data-e2e-target');
    const a = [...document.querySelectorAll('main [data-index] a[href^="/e/"]')]
      .find(a => { const r = a.getBoundingClientRect(); return r.top > 200 && r.bottom < innerHeight - 100 && r.width > 0; });
    a?.setAttribute('data-e2e-target', '');
    return !!a;
  })()`;
  await page.goto('/tasks');
  await settle(page);
  await page.evaluate('window.scrollTo(0, 3000)');
  await page.waitForTimeout(300);
  await expect.poll(() => page.evaluate(mark)).toBe(true);
  const y = (await page.evaluate('Math.round(window.scrollY)')) as number;
  await page.evaluate("window.__scroll.push([Math.round(performance.now()), 'TEST click entity'])");
  await page.locator('[data-e2e-target]').click();
  await expect(page).toHaveURL(/\/e\//);
  await expect(page.locator('[data-e2e-target]')).toHaveCount(0);
  await settle(page);
  await page.evaluate("window.__scroll.push([Math.round(performance.now()), 'TEST click tasks', location.pathname, document.querySelector('main h1')?.textContent])");
  await page.locator('nav a[href="/tasks"]').first().click();
  await expect(page).toHaveURL(/\/tasks$/);
  let ok = true;
  await expect.poll(() => page.evaluate('Math.round(window.scrollY)'), { timeout: 5000 }).toBe(y).catch(() => { ok = false; });
  if (!ok) {
    const log = (await page.evaluate('window.__scroll')) as unknown[][];
    console.log(`PROBE-FAIL y=${y} now=${await page.evaluate('window.scrollY')}\n${log.map(l => 'PROBE ' + JSON.stringify(l)).join('\n')}`);
  }
  expect(ok).toBe(true);
});

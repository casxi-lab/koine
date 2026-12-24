// ⌘K palette (src/components/CommandPalette.tsx, src/data/search.ts): Enter opens the top hit of
// the query on screen, never an item left highlighted from an earlier query (review finding
// ux-desktop-1); entities the query names rank first (ux-desktop-5); archived documents only with
// the toggle on; legacy documents marked; the text shards are fetched only once the palette opens,
// counted under the input until all are in, and one that cannot be read leaves the others' text
// (koine/0.3/A04/T05). Desktop only: the keyboard paths are the subject.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { isCjkTerm, tokenize } from '../extractor/lib/search-terms.ts';
import type { Core, SearchDoc, SearchManifest } from '../shared/model.ts';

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
  return errors;
}

/** Open the palette and wait until its index answers queries. */
async function openPalette(page: Page) {
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByTestId('palette-input')).toBeVisible();
  await expect(page.getByLabel('正在建立索引')).toHaveCount(0, { timeout: 20_000 });
}

/** The highlighted item's value (an entity id for hits). */
const highlighted = (page: Page) => page.locator('[cmdk-item][data-selected="true"]').getAttribute('data-value');
const items = (page: Page) => page.getByTestId('palette-item');

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard paths are checked on desktop');
  await page.goto('/');
  await expect(page.locator('main h1').first()).toBeVisible();
});

test('Enter opens the top hit of the current query, not a stale highlight', async ({ page }) => {
  const errors = watchErrors(page);
  await openPalette(page);
  await expect(page.getByTestId('palette-text')).toHaveCount(0, { timeout: 20_000 });
  // At once: typed key by key, the hits of a shorter query could still be replaced after the arrows below.
  await page.getByTestId('palette-input').fill('KD-7');
  await expect(items(page).first()).toBeVisible();
  // Move the highlight down the list of "KD-7" to its last hit, a document that names the findings.
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  const stale = await highlighted(page);
  expect(stale).not.toBe('KD-72');
  // Then type the rest and press Enter at once, before the results of "KD-72" could be read.
  await page.keyboard.type('2');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/e\/KD-72$/);
  expect(errors).toEqual([]);
});

test('the highlight follows the results; arrows still choose', async ({ page }) => {
  const errors = watchErrors(page);
  await openPalette(page);
  // The text shards are in: no hit moves between reading the list and choosing from it.
  await expect(page.getByTestId('palette-text')).toHaveCount(0, { timeout: 20_000 });
  // At once: the hits of each shorter query would put the highlight back on the first one.
  await page.getByTestId('palette-input').fill('F01/T00');
  await expect(items(page).first()).toHaveAttribute('data-value', 'krepi/0.1/F01/T00');
  await expect.poll(() => highlighted(page)).toBe(await items(page).first().getAttribute('data-value'));
  const second = await items(page).nth(1).getAttribute('data-value');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => highlighted(page)).toBe(second);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/e/${second!.replace(/[#@]/g, c => encodeURIComponent(c))}$`));
  expect(errors).toEqual([]);
});

test('entities the query names come first', async ({ page }) => {
  const errors = watchErrors(page);
  const cases: [string, string][] = [
    ['F01/T00', 'krepi/0.1/F01/T00'],
    ['krepi F01/T00', 'krepi/0.1/F01/T00'],
    ['kalyx 0.2', 'kalyx@0.2'],
    ['ADR-36', 'ADR-0036'],
    ['PR 313', 'casxi-build#313'],
    ['kd72', 'KD-72'],
  ];
  for (const [query, id] of cases) {
    await openPalette(page);
    await page.getByTestId('palette-input').fill(query);
    await expect.poll(() => items(page).first().getAttribute('data-value'), { message: query }).toBe(id);
    await expect.poll(() => highlighted(page), { message: query }).toBe(id);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('palette-input')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

// ---- Lifecycles (koine's docs/governance/documents.md#生命周期): frozen and archived documents are
// searched only with the toggle beside the input, which is off by default.

test('archived documents are found only with the toggle on', async ({ page }) => {
  const errors = watchErrors(page);
  const archived = core().entities.find(e => e.kind === 'doc' && (e as { lifecycle?: string }).lifecycle === 'archived');
  expect(archived, 'the bundle has an archived document').toBeDefined();
  const id = archived!.id;
  const listed = async () => (await items(page).evaluateAll(els => els.map(el => el.getAttribute('data-value')))).includes(id);
  await openPalette(page);
  const toggle = page.getByTestId('palette-frozen');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('palette-input').fill(id);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('palette-input')).toBeFocused();
  // Named by its id, it comes first once included, and goes when the toggle is off again.
  await expect.poll(() => items(page).first().getAttribute('data-value')).toBe(id);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(listed).toBe(false);
  // From the keyboard: Tab reaches the toggle, and Enter or Space presses it; neither opens a hit.
  const url = page.url();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => items(page).first().getAttribute('data-value')).toBe(id);
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(listed).toBe(false);
  await expect(page.getByTestId('palette')).toBeVisible();
  await expect(toggle).toBeFocused();
  expect(page.url()).toBe(url);
  expect(errors).toEqual([]);
});

// A legacy document (written for a frozen project, waiting for its successor) is searched like a
// current one, and its hit carries the `legacy` mark; no other hit does. The fixture bundle has one.

test('a legacy document is found by its title and only its hit is marked legacy', async ({ page }) => {
  const errors = watchErrors(page);
  const lifecycleOf = (e: unknown) => (e as { lifecycle?: string }).lifecycle;
  const legacy = core().entities.filter(e => e.kind === 'doc' && lifecycleOf(e) === 'legacy');
  expect(legacy.length, 'the bundle has a legacy document').toBeGreaterThan(0);
  const doc = legacy[0];
  const legacyIds = new Set(legacy.map(e => e.id));
  await openPalette(page);
  await page.getByTestId('palette-input').fill(doc.title);
  const hit = page.locator(`[cmdk-item][data-value="${doc.id}"]`);
  await expect(hit).toBeVisible();
  await expect(hit.getByTestId('palette-legacy')).toHaveText('legacy');
  const marks = await items(page).evaluateAll(els =>
    els.map(el => [el.getAttribute('data-value'), el.querySelector('[data-testid="palette-legacy"]') !== null] as const));
  expect(marks.length).toBeGreaterThan(0);
  for (const [id, marked] of marks) expect(marked, id ?? '').toBe(legacyIds.has(id ?? ''));
  expect(errors).toEqual([]);
});

// ---- Warm-up (ux-desktop-5, shell; koine/0.3/A04/T05, OD-D571): the palette chunk and its index of
// ids and titles load on idle once the atlas is ready, so the first ⌘K neither waits for the chunk nor
// drops keys; the text shards are fetched only once the palette opens.

/** The bundle's search manifest and shards, or undefined for an older bundle (search.json an array). */
function searchShards(): { manifest: SearchManifest; docs: SearchDoc[][] } | undefined {
  const read = (file: string) => JSON.parse(readFileSync(`${ROOT}public/data/${file}`, 'utf8')) as unknown;
  const manifest = read('search.json') as SearchManifest | SearchDoc[];
  if (Array.isArray(manifest)) return undefined;
  return { manifest, docs: manifest.shards.map(s => read(s.file) as SearchDoc[]) };
}

/**
 * A word (a CJK bigram) in the text of one to three search documents and in no id or title, one of
 * those documents in the first or the last shard of the manifest that has such a word, an entity
 * shown by default (not a frozen or archived document): its hits come from the text alone.
 */
function textOnlyWord(from: 'first' | 'last'): { word: string; id: string; file: string } | undefined {
  const bundle = searchShards();
  if (!bundle) return undefined;
  const heads = new Set<string>();
  for (const x of [...core().entities, ...bundle.docs.flat()]) for (const t of tokenize(`${x.id} ${x.title}`)) heads.add(t.toLowerCase());
  const uses = new Map<string, number>();
  for (const d of bundle.docs.flat()) for (const t of new Set(tokenize(d.text))) uses.set(t, (uses.get(t) ?? 0) + 1);
  const shown = new Set(core().entities.filter(e => !['frozen', 'archived'].includes((e as { lifecycle?: string }).lifecycle ?? '')).map(e => e.id));
  const shards = bundle.manifest.shards.map((s, i) => ({ file: s.file, docs: bundle.docs[i] }));
  for (const { file, docs } of from === 'last' ? shards.reverse() : shards) {
    for (const d of docs) {
      if (!shown.has(d.id)) continue;
      const word = tokenize(d.text).find(t => isCjkTerm(t) && Array.from(t).length === 2 && !heads.has(t) && (uses.get(t) ?? 0) <= 3);
      if (word) return { word, id: d.id, file };
    }
  }
  return undefined;
}

const SEARCH_DATA = /\/data\/(?:search\.json|docs\/search-[^/]*\.json)$/;
const searchWorkers = (page: Page) => page.workers().filter(w => /search/.test(w.url())).length;

test('the palette module and its index of ids and titles load on idle; the text shards only on ⌘K', async ({ page }) => {
  const errors = watchErrors(page);
  const pick = textOnlyWord('last');
  expect(pick, 'a word found by text only').toBeDefined();
  const requests: string[] = [];
  page.on('request', r => requests.push(new URL(r.url()).pathname));
  // Its shard waits until released, so the text that is still missing can be seen.
  let release = () => {};
  const held = new Promise<void>(resolve => (release = resolve));
  await page.route(u => u.pathname.endsWith(`/data/${pick!.file}`), async route => {
    await held;
    await route.continue();
  });
  await page.goto('/timeline');
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect.poll(() => requests.some(u => /CommandPalette/.test(u)), { timeout: 15_000 }).toBe(true);
  // The worker builds the index of ids and titles; it requests neither the manifest nor a shard.
  await expect.poll(() => searchWorkers(page), { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(1500);
  expect(requests.filter(u => SEARCH_DATA.test(u))).toEqual([]);
  expect(await page.getByTestId('palette-input').count()).toBe(0);
  // The first ⌘K answers at once with ids and titles, and fetches the manifest, then the shards.
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByTestId('palette-input')).toBeVisible();
  await expect(page.getByLabel('正在建立索引')).toHaveCount(0, { timeout: 5_000 });
  const named = core().entities.find(e => e.kind === 'task')!;
  await page.getByTestId('palette-input').fill(named.id);
  await expect.poll(() => items(page).first().getAttribute('data-value')).toBe(named.id);
  const status = page.getByTestId('palette-text');
  await expect(status).toContainText('正在载入正文索引');
  await expect.poll(() => requests.filter(u => SEARCH_DATA.test(u))[0]).toMatch(/\/data\/search\.json$/);
  // A word of the held shard's text finds its document only once that shard is in; then the line goes.
  await page.getByTestId('palette-input').fill(pick!.word);
  await page.waitForTimeout(800);
  expect(await page.locator(`[cmdk-item][data-value="${pick!.id}"]`).count()).toBe(0);
  await expect(status).toBeVisible();
  release();
  await expect(page.locator(`[cmdk-item][data-value="${pick!.id}"]`)).toBeVisible({ timeout: 20_000 });
  await expect(status).toHaveCount(0, { timeout: 20_000 });
  // Every shard was requested once, in the manifest's order.
  const files = searchShards()!.manifest.shards.map(s => `/data/${s.file}`);
  expect(requests.filter(u => SEARCH_DATA.test(u)).slice(1).map(u => u.slice(u.indexOf('/data/')))).toEqual(files);
  expect(errors).toEqual([]);
});

test('a text shard that cannot be read is counted; the others give their text', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  const lost = textOnlyWord('last');
  const kept = textOnlyWord('first');
  expect(kept, 'a word found by text only').toBeDefined();
  expect(lost?.file, 'the words are of two shards').not.toBe(kept?.file);
  await page.route(u => u.pathname.endsWith(`/data/${lost!.file}`), route => route.fulfill({ status: 404, body: '' }));
  await page.goto('/');
  await expect(page.locator('main h1').first()).toBeVisible();
  await openPalette(page);
  const input = page.getByTestId('palette-input');
  await input.fill(kept!.word);
  await expect(page.locator(`[cmdk-item][data-value="${kept!.id}"]`)).toBeVisible({ timeout: 20_000 });
  const status = page.getByTestId('palette-text');
  await expect(status).toHaveText('1 片正文索引没有取到：其中的条目只按编号与标题搜索', { timeout: 20_000 });
  // The lost shard's document is found by its id, not by its text.
  await input.fill(lost!.word);
  await page.waitForTimeout(800);
  expect(await page.locator(`[cmdk-item][data-value="${lost!.id}"]`).count()).toBe(0);
  await input.fill(lost!.id);
  await expect(page.locator(`[cmdk-item][data-value="${lost!.id}"]`)).toBeVisible();
  expect(errors).toEqual([]);
});

// ---- First keystrokes (verify ux, regression of the results-6 key buffer): what is typed right
// after ⌘K, before the palette's input has focus, waits in a hidden typeahead input and is taken
// over with the caret at the end. It used to become the input's initial value, which Radix then
// selected, so the next key replaced it ("KD-61" became "D-61").

/** Hold the palette chunk back so the keys arrive before the palette exists. */
async function holdPalette(page: Page, ms: number) {
  await page.route(/CommandPalette/, async route => {
    await new Promise(r => setTimeout(r, ms));
    await route.continue();
  });
}

const FAST = ['KD-61', 'krepi/0.1/F00/T04', '调度'];

for (const mode of ['loading', 'warm'] as const) {
  test(`fast typing right after ⌘K is kept, caret at the end, the next key appends (${mode})`, async ({ page }) => {
    const errors = watchErrors(page);
    let loaded = false;
    page.on('requestfinished', r => {
      if (/CommandPalette/.test(r.url())) loaded = true;
    });
    if (mode === 'loading') await holdPalette(page, 1200);
    for (const q of FAST) {
      loaded = false;
      await page.goto('/decisions');
      await expect(page.locator('main h1').first()).toBeVisible();
      if (mode === 'warm') {
        // The idle warm-up has loaded the palette module (the palette itself mounts on ⌘K).
        await expect.poll(() => loaded, { timeout: 15_000 }).toBe(true);
        await page.waitForTimeout(300);
      }
      await page.keyboard.press('ControlOrMeta+k');
      // Slow enough that the keys span the palette's mount while it loads.
      await page.keyboard.type(q, { delay: mode === 'loading' ? 120 : 20 });
      const input = page.getByTestId('palette-input');
      await expect(input, q).toHaveValue(q, { timeout: 15_000 });
      await expect(input).toBeFocused();
      const caret = await input.evaluate(el => {
        const i = el as unknown as { selectionStart: number | null; selectionEnd: number | null };
        return [i.selectionStart, i.selectionEnd];
      });
      expect(caret, q).toEqual([q.length, q.length]);
      await page.keyboard.type('x');
      await expect(input).toHaveValue(`${q}x`);
    }
    expect(errors).toEqual([]);
  });
}

test('Enter typed before the palette mounts opens the top hit of what was typed', async ({ page }) => {
  const errors = watchErrors(page);
  await holdPalette(page, 1200);
  await page.goto('/decisions');
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('KD-72');
  await page.keyboard.press('Enter');
  expect(await page.getByTestId('palette-input').count()).toBe(0);
  await expect(page).toHaveURL(/\/e\/KD-72$/, { timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('Esc before the palette mounts closes it; focus never stays in the hidden typeahead', async ({ page }) => {
  const errors = watchErrors(page);
  await holdPalette(page, 1200);
  await page.goto('/decisions');
  await expect(page.locator('main h1').first()).toBeVisible();
  const focused = () => page.evaluate(`document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName`) as Promise<string | undefined>;
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('abc');
  await page.keyboard.press('Escape');
  expect(await focused()).not.toBe('palette-typeahead');
  // The chunk arrives later: the palette stays closed.
  await page.waitForTimeout(1600);
  await expect(page.getByTestId('palette-input')).toHaveCount(0);
  // "/" opens it again (focus is not in a text field), empty.
  await page.keyboard.press('/');
  const input = page.getByTestId('palette-input');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  // Closing gives focus back to what had it: the search button that opened it.
  await page.keyboard.press('Escape');
  await expect(input).toHaveCount(0);
  await page.getByTestId('search-button').click();
  await page.keyboard.type('KD');
  await expect(input).toHaveValue('KD');
  await page.keyboard.press('Escape');
  await expect(input).toHaveCount(0);
  await expect.poll(focused).toBe('search-button');
  expect(errors).toEqual([]);
});

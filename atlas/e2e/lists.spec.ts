// List pages (/tasks, /adrs, /findings, /decisions, /docs, /prs, /quality): render without console
// errors and without sideways scroll at desktop (1440×900) and phone (390×844) sizes, light and
// dark; filters, sort and grouping write the URL and survive a reload; lists are virtualized;
// charts have tooltips and table views; the ADR network selects and opens ADRs.
// Screenshots: <output folder>/screens/lists-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import type { Core, Entity } from '../shared/model.ts';
import { expect, quiet, rest, test } from './quiet.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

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

// ------------------------------------------------------------------------------------------------

for (const theme of THEMES) {
  test(`tasks: table, filters, group (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/tasks?theme=${theme}`);
    await settle(page);
    const total = countKind('task');
    await expect(page.getByTestId('task-count')).toContainText(`/ ${total}`);
    const list = page.getByTestId(isMobile() ? 'task-cards' : 'task-table');
    await expect(list).toBeVisible();
    // (That only the rows near the screen are in the DOM is checked on a longer list below.)
    const rendered = await list.locator(isMobile() ? '[data-testid="task-card"]' : '[role="row"][data-index]').count();
    expect(rendered).toBeGreaterThan(5);
    expect(rendered).toBeLessThanOrEqual(total);
    await noSidewaysScroll(page);
    await shot(page, 'tasks', theme);

    // Filter by project + work state through the URL and check the result survives a reload.
    await page.goto(`/tasks?theme=${theme}&p=krepi&w=PLANNED&group=milestone`);
    await settle(page);
    const n = Number((await page.getByTestId('task-count').innerText()).match(/显示 (\d+)/)?.[1]);
    const expected = core().entities.filter(e => e.kind === 'task' && e.project === 'krepi' && (e as { work: string }).work === 'PLANNED').length;
    expect(n).toBe(expected);
    await noSidewaysScroll(page);
    await shot(page, 'tasks-grouped', theme);

    // Text search writes ?q= (debounced).
    await page.getByTestId('task-search').fill('F01');
    await expect.poll(() => search(page).get('q')).toBe('F01');
    if (!isMobile()) {
      // Sort by clicking a header.
      await page.getByRole('button', { name: '按工作状态排序' }).click();
      await expect.poll(() => search(page).get('sort')).toBe('work');
    } else {
      await page.getByTestId('filter-open').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await shot(page, 'tasks-sheet', theme);
      await page.keyboard.press('Escape');
    }
    expect(errors).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`findings: charts, filters, sheet (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/findings?theme=${theme}`);
    await settle(page);
    await expect(page.getByTestId('finding-count')).toContainText(`/ ${countKind('finding')}`);
    await expect(page.getByTestId('findings-matrix')).toBeVisible();
    await expect(page.getByTestId('findings-trend')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'findings', theme);
    // Matrix cell → filters.
    await page.getByTestId('findings-matrix').getByRole('button', { name: /krepi · 未处置/ }).click();
    await expect.poll(() => search(page).get('s')).toBe('open');
    expect(search(page).get('p')).toBe('krepi');
    // Trend chart: hover shows the crosshair tooltip; the table view lists the days.
    const trend = page.getByTestId('findings-trend');
    const box = await trend.getByRole('img').boundingBox();
    if (box && !isMobile()) {
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
      await expect(trend.getByRole('status')).toBeVisible();
    }
    await trend.getByRole('radio', { name: '表' }).click();
    await expect(trend.locator('table')).toBeVisible();
    // Row → sheet.
    const first = page.locator(isMobile() ? '[data-testid="finding-card"]' : '[data-testid="finding-table"] [role="row"][data-index]').first();
    await first.click();
    await expect(page.getByTestId('finding-sheet')).toBeVisible();
    await expect.poll(() => search(page).get('sel')).toMatch(/^[A-Z]{2}-\d+$/);
    await shot(page, 'findings-sheet', theme);
    expect(errors).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`decisions: cards, state and project filters (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/decisions/list?theme=${theme}`);
    await settle(page);
    const ods = core().entities.filter(e => e.kind === 'owner-decision') as { state: string; project: string }[];
    await expect(page.getByTestId('od-count')).toContainText(`/ ${ods.length}`);
    await expect(page.getByTestId('od-card')).toHaveCount(ods.length);
    await noSidewaysScroll(page);
    await shot(page, 'decisions', theme);
    // State filter → URL; open ones only.
    await page.getByRole('radio', { name: /待决定/ }).click();
    await expect.poll(() => search(page).get('st')).toBe('open');
    await expect(page.getByTestId('od-card')).toHaveCount(ods.filter(o => o.state === 'open').length);
    // Project tile toggles the project filter.
    await page.getByTestId('od-projects').getByRole('button').first().click();
    await expect.poll(() => search(page).get('p')).not.toBeNull();
    await page.reload();
    await settle(page);
    const p = search(page).get('p')!;
    await expect(page.getByTestId('od-card')).toHaveCount(ods.filter(o => o.state === 'open' && o.project === p).length);
    // Group by decided-by.
    await page.goto(`/decisions/list?theme=${theme}&group=by&st=decided`);
    await settle(page);
    await expect(page.getByTestId('od-card').first()).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'decisions-by', theme);
    expect(errors).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`prs: table, filters, activity brush (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/prs?theme=${theme}`);
    await settle(page);
    const prs = core().entities.filter(e => e.kind === 'pr') as { repo: string; mergedAt?: string; project?: string }[];
    await expect(page.getByTestId('pr-count')).toContainText(`/ ${prs.length}`);
    const list = page.getByTestId(isMobile() ? 'pr-cards' : 'pr-table');
    await expect(list).toBeVisible();
    const rendered = await list.locator(isMobile() ? '[data-testid="pr-card"]' : '[role="row"][data-index]').count();
    expect(rendered).toBeGreaterThan(5);
    expect(rendered).toBeLessThanOrEqual(prs.length);
    await expect(page.getByTestId('pr-activity')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'prs', theme);

    // URL state: repo filter + date range survive a reload and match the bundle.
    await page.goto(`/prs?theme=${theme}&r=krepi&from=2026-11-05&to=2026-11-09`);
    await settle(page);
    const day = (t?: string) => (t ? new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }) : '');
    const expected = prs.filter(p => p.repo === 'krepi' && day(p.mergedAt) >= '2026-11-05' && day(p.mergedAt) <= '2026-11-09').length;
    await expect(page.getByTestId('pr-count')).toContainText(`显示 ${expected} /`);
    await noSidewaysScroll(page);
    // A click on the histogram selects one day.
    const slider = page.getByTestId('pr-activity').getByRole('slider');
    await slider.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const box = await slider.boundingBox();
    if (box) {
      // Before the current selection (11-05 … 11-09): a click selects that one day.
      await page.mouse.click(box.x + box.width * 0.1, box.y + box.height * 0.6);
      await expect.poll(() => {
        const s = search(page);
        return s.get('from') !== '2026-11-05' && s.get('from') === s.get('to');
      }).toBe(true);
    }
    // Table view of the chart.
    await page.getByTestId('pr-activity').getByRole('radio', { name: '表' }).click();
    await expect(page.getByTestId('pr-activity').locator('table')).toBeVisible();
    if (isMobile()) {
      await page.getByTestId('filter-open').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await shot(page, 'prs-sheet', theme);
      await page.keyboard.press('Escape');
    } else {
      await page.getByRole('button', { name: '合并时间筛选' }).click();
      await expect(page.getByRole('option', { name: '最近 7 天' })).toBeVisible();
      await shot(page, 'prs-range', theme);
      await page.getByRole('option', { name: '最近 7 天' }).click();
      await expect.poll(() => search(page).get('to')).toBeNull();
    }
    expect(errors).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`docs: tree, filter, records grouped (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/docs?theme=${theme}`);
    await settle(page);
    await expect(page.getByTestId('doc-count')).toContainText('份历史记录');
    const tree = page.getByTestId('doc-tree');
    await expect(tree).toBeVisible();
    await expect(tree.getByText('docs/', { exact: true })).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'docs', theme);
    // Fold a directory (URL state).
    await tree.getByRole('button', { name: '折叠 docs', exact: true }).click();
    await expect.poll(() => search(page).get('fold')).toBe('docs');
    // Text filter: matching files with their directories, opened.
    await page.getByTestId('doc-search').fill('krepi-0.1');
    await expect.poll(() => search(page).get('q')).toBe('krepi-0.1');
    await expect(tree.getByText('krepi 0.1 阶段计划')).toBeVisible();
    await tree.getByText('krepi 0.1 阶段计划').click();
    await expect(page).toHaveURL(/\/e\/plans\/krepi-0\.1\.md/);
    // Records tab, filtered by project and kind.
    await page.goto(`/docs?theme=${theme}&tab=records&p=krepi&rk=close`);
    await settle(page);
    const recs = core().entities.filter(e => e.kind === 'record') as { project?: string; recordKind: string }[];
    const n = recs.filter(r => r.project === 'krepi' && r.recordKind === 'close').length;
    await expect(page.getByTestId('record-count')).toContainText(`显示 ${n} / ${recs.length}`);
    await noSidewaysScroll(page);
    await page.goto(`/docs?theme=${theme}&tab=records`);
    await settle(page);
    await noSidewaysScroll(page);
    await shot(page, 'docs-records', theme);
    expect(errors).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`quality: diagnostics, record confidence, unresolved refs (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/quality?theme=${theme}`);
    await settle(page);
    const diags = core().diagnostics;
    await expect(page.getByTestId('quality-summary')).toContainText(`诊断 ${diags.length}`);
    await expect(page.getByTestId('diag-group').first()).toBeVisible();
    const codes = new Set(diags.map(d => `${d.level}|${d.code}`)).size;
    await expect(page.getByTestId('diag-group')).toHaveCount(codes);
    await noSidewaysScroll(page);
    await shot(page, 'quality', theme);
    // Expand an info group: its messages carry source links.
    const g = page.locator('[data-testid="diag-group"][data-code="ledger-claim-rejected"]');
    await g.getByRole('button').first().click();
    await expect(g.locator('li').first()).toBeVisible();
    await expect(g.getByRole('link', { name: /在 GitHub 打开/ }).first()).toBeVisible();
    // Records section through the tile; low-confidence tile sets the filter.
    await page.getByTestId('tile-low').click();
    await expect.poll(() => search(page).get('conf')).toBe('low');
    const low = core().entities.filter(e => e.kind === 'record' && (e as { confidence: string }).confidence === 'low').length;
    await expect(page.getByTestId('conf-count')).toContainText(`显示 ${low} /`);
    await expect(page.getByTestId('conf-matrix')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'quality-records', theme);
    // Unresolved references.
    await page.getByTestId('tile-refs').click();
    await expect.poll(() => search(page).get('sec')).toBe('refs');
    await expect(page.getByTestId('ns-summary')).toBeVisible();
    await page.getByTestId('ns-summary').locator('tbody tr').first().click();
    await expect.poll(() => search(page).get('ns')).not.toBeNull();
    await noSidewaysScroll(page);
    await shot(page, 'quality-refs', theme);
    expect(errors).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`adrs: list, relation network, relation table (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/adrs?theme=${theme}`);
    await settle(page);
    const adrs = core().entities.filter(e => e.kind === 'adr') as { id: string; status: string; projects: string[]; relations: { to: string }[] }[];
    await expect(page.getByTestId('adr-count')).toContainText(`/ ${adrs.length}`);
    await expect(page.getByTestId(isMobile() ? 'adr-cards' : 'adr-table')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'adrs', theme);
    // Project filter through the URL.
    await page.goto(`/adrs?theme=${theme}&p=kalyx`);
    await settle(page);
    await expect(page.getByTestId('adr-count')).toContainText(`显示 ${adrs.filter(a => a.projects.includes('kalyx')).length} /`);

    // Network: every non-alias ADR is a node; an edge is drawn per related pair.
    await page.goto(`/adrs?theme=${theme}&view=graph`);
    await settle(page);
    const net = page.getByTestId('adr-network');
    await expect(net).toBeVisible();
    const drawn = adrs.filter(a => a.status !== 'redirect');
    const nodes = drawn.length;
    const pairs = new Set(drawn.flatMap(a => a.relations.filter(r => drawn.some(b => b.id === r.to)).map(r => `${a.id}>${r.to}`))).size;
    await expect(net.locator('.react-flow__node-adr')).toHaveCount(nodes);
    expect(pairs, 'related ADRs in the bundle').toBeGreaterThan(0);
    await expect(net.locator('.adr-edge')).toHaveCount(pairs);
    await page.waitForTimeout(600);
    await noSidewaysScroll(page);
    await shot(page, 'adrs-graph', theme);
    // Select an ADR: URL, detail panel (sheet on phones), its relations are labelled.
    await net.locator('.react-flow__node[data-id="ADR-0036"]').click();
    await expect.poll(() => search(page).get('sel')).toBe('ADR-0036');
    const detail = page.getByTestId('adr-detail');
    await expect(detail).toBeVisible();
    await page.waitForTimeout(500);
    await shot(page, 'adrs-graph-selected', theme);
    // "Only its relations" from the detail.
    await page.getByTestId('adr-focus').click();
    await expect.poll(() => search(page).get('focus')).toBe('1');
    await expect.poll(() => net.locator('.react-flow__node-adr').count()).toBeLessThan(nodes);
    if (isMobile()) await page.keyboard.press('Escape');
    // Layout switch and focus.
    await page.goto(`/adrs?theme=${theme}&view=graph&lay=time&sel=ADR-0036&focus=1`);
    await settle(page);
    await expect(net.locator('.react-flow__node-band').first()).toBeAttached();
    const focusN = await net.locator('.react-flow__node-adr').count();
    expect(focusN).toBeLessThan(nodes);
    expect(focusN).toBeGreaterThan(1);
    if (isMobile()) await page.keyboard.press('Escape');
    await page.goto(`/adrs?theme=${theme}&view=graph&lay=time`);
    await settle(page);
    await page.waitForTimeout(600);
    await shot(page, 'adrs-time', theme);
    await page.goto(`/adrs?theme=${theme}&view=graph&lay=layers`);
    await settle(page);
    await page.waitForTimeout(600);
    await shot(page, 'adrs-layers', theme);
    // Switching layout in place morphs the same nodes.
    await page.getByRole('radio', { name: '环形' }).click();
    await expect.poll(() => search(page).get('lay')).toBe('circle');
    await expect(net.locator('.react-flow__node-adr')).toHaveCount(nodes);
    await page.waitForTimeout(700);
    await shot(page, 'adrs-circle', theme);
    // Legend toggles a relation class.
    await page.getByTestId('weight-legend').getByRole('button').nth(2).click();
    await expect.poll(() => search(page).get('hw')).toBe('context');
    // Keyboard: focus a node, Enter selects it, Escape clears.
    if (!isMobile()) {
      await page.goto(`/adrs?theme=${theme}&view=graph`);
      await settle(page);
      await net.locator('.react-flow__node[data-id="ADR-0030"]').focus();
      await page.keyboard.press('Enter');
      await expect.poll(() => search(page).get('sel')).toBe('ADR-0030');
      await page.keyboard.press('Escape');
      await expect.poll(() => search(page).get('sel')).toBeNull();
      // Hover: tooltip and the node's relations isolated and labelled.
      await net.locator('.react-flow__node[data-id="ADR-0021"]').hover();
      await expect(net.getByRole('status')).toContainText('ADR-0021');
      await shot(page, 'adrs-hover', theme);
    }
    // Double-click opens the ADR page.
    if (!isMobile()) {
      await page.goto(`/adrs?theme=${theme}&view=graph`);
      await settle(page);
      await net.locator('.react-flow__node[data-id="ADR-0021"]').dblclick();
      await expect(page).toHaveURL(/\/e\/ADR-0021/);
    }
    // Relation table (table view of the network).
    await page.goto(`/adrs?theme=${theme}&view=relations`);
    await settle(page);
    await expect(page.getByTestId('relations-count')).toContainText(`${adrs.reduce((s, a) => s + a.relations.length, 0)} 条关系`);
    await noSidewaysScroll(page);
    await shot(page, 'adrs-relations', theme);
    expect(errors).toEqual([]);
  });
}

test('as-of day scopes the registers', async ({ page }) => {
  const errors = watchErrors(page);
  const asof = '2026-11-06';
  const day = (t?: string) => (t ? new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }) : '');
  const ents = core().entities as unknown as { kind: string; mergedAt?: string; addedIn?: { t: string }; day?: string; status?: string }[];
  await page.goto(`/prs?asof=${asof}`);
  await settle(page);
  const prs = ents.filter(e => e.kind === 'pr' && e.mergedAt && day(e.mergedAt) <= asof).length;
  await expect(page.getByTestId('pr-count')).toContainText(`/ ${prs} 项`);
  await expect(page.getByTestId('pr-count')).toContainText(`截至 ${asof}`);
  await page.goto(`/decisions/list?asof=${asof}`);
  await settle(page);
  const ods = ents.filter(e => e.kind === 'owner-decision' && (!e.addedIn || day(e.addedIn.t) <= asof)).length;
  await expect(page.getByTestId('od-count')).toContainText(`/ ${ods} 项`);
  await page.goto(`/adrs?asof=${asof}`);
  await settle(page);
  const adrs = ents.filter(e => e.kind === 'adr' && e.day && e.day <= asof).length;
  await expect(page.getByTestId('adr-count')).toContainText(`/ ${adrs} 份`);
  await page.goto(`/findings?asof=${asof}`);
  await settle(page);
  await expect(page.getByTestId('finding-count')).toContainText(`截至 ${asof}`);
  expect(errors).toEqual([]);
});

// ------------------------------------------------------------------------------------------------
// Review fixes: the 阻塞 filter (data-registers-2), the list position on back (ux-desktop-4,
// ux-mobile-3), ids in narrow cells (ux-desktop-7).

test('the overview 阻塞 tile opens exactly the blocked tasks', async ({ page }) => {
  const errors = watchErrors(page);
  const tasks = core().entities.filter(e => e.kind === 'task') as { work: string; version: string }[];
  // The tile and the list share one scope: BLOCKED rows of the active projects' current versions (the active projects
  // the bundle's founded ones, Core.ids.founded, as the site takes them).
  const founded = core().ids?.founded ?? [];
  expect(founded.length).toBeGreaterThan(0);
  const current = new Set(
    (core().entities.filter(e => e.kind === 'project' && founded.includes(e.id)) as { currentVersion?: string }[])
      .map(p => p.currentVersion).filter(Boolean),
  );
  const blocked = tasks.filter(t => t.work === 'BLOCKED' && current.has(t.version)).length;
  await page.goto('/');
  await settle(page);
  await rest(page);
  const tile = page.locator('[data-kpi="blocked"]');
  await expect(tile).toHaveAttribute('href', /\/tasks\?blocked=1&v=/);
  await expect(tile).toContainText(String(blocked));
  await expect(tile).toContainText(`${current.size} 个当前版本`);
  await tile.click();
  await expect(page).toHaveURL(/\/tasks\?blocked=1/);
  await settle(page);
  await expect(page.getByTestId('task-count')).toContainText(`显示 ${blocked} /`);
  await expect(page.getByTestId('blocked-scope')).toContainText(`所选 ${current.size} 个版本`);
  // The same tile as of a past day still matches the list (both evaluate that day's states).
  await page.goto('/?asof=2026-11-05');
  await settle(page);
  const pastTile = page.locator('[data-kpi="blocked"]');
  const pastValue = Number((await pastTile.innerText()).split('\n').map(l => l.trim()).find(l => /^\d+$/.test(l)));
  await pastTile.click();
  await expect(page).toHaveURL(/\/tasks\?blocked=1.*asof=2026-11-05|\/tasks\?.*asof=2026-11-05.*blocked=1/);
  await settle(page);
  await expect(page.getByTestId('task-count')).toContainText(`显示 ${pastValue} /`);
  // Waiting on 验收依赖 is a filter of its own (it used to share the 阻塞 flag).
  await page.goto('/tasks?wait=1');
  await settle(page);
  const waiting = Number((await page.getByTestId('task-count').innerText()).match(/显示 (\d+)/)?.[1]);
  expect(waiting).toBeGreaterThan(blocked);
  // The current-version tile counts without cancelled tasks; the list says how many it shows.
  const v = core().entities.find(e => e.id === 'krepi@0.1') as { counts: { total: number } } | undefined;
  if (v) {
    const cancelled = tasks.filter(t => t.version === 'krepi@0.1' && t.work === 'CANCELLED').length;
    await page.goto('/tasks?v=krepi%400.1');
    await settle(page);
    await expect(page.getByTestId('task-count')).toContainText(`显示 ${v.counts.total + cancelled} /`);
    if (cancelled) await expect(page.getByTestId('task-count')).toContainText(`含已取消 ${cancelled}`);
  }
  expect(errors).toEqual([]);
});

test('back from an entity keeps the position of a long list', async ({ page }) => {
  const errors = watchErrors(page);
  await page.route('**/data/core.json', route => route.fulfill({ json: longBundle() }));
  // An entity link of a row on screen (once the rows of this position are rendered); the same
  // entity can be linked from rows above, so the link is marked and clicked where it is.
  const mark = `(() => {
    document.querySelector('[data-e2e-target]')?.removeAttribute('data-e2e-target');
    const a = [...document.querySelectorAll('main [data-index] a[href^="/e/"]')]
      .find(a => { const r = a.getBoundingClientRect(); return r.top > 200 && r.bottom < innerHeight - 100 && r.width > 0; });
    a?.setAttribute('data-e2e-target', '');
    return !!a;
  })()`;
  // To the entity page, until it is shown: the URL changes first, and the list stays on screen while the page
  // loads. A click on the side bar's link to the list before that replaces the entity in the history, and the
  // list then opens at its top.
  const openMarked = async () => {
    await page.locator('[data-e2e-target]').click();
    await expect(page).toHaveURL(/\/e\//);
    await expect(page.locator('[data-e2e-target]')).toHaveCount(0);
    await settle(page);
  };
  for (const route of ['/tasks', '/findings', '/prs']) {
    await page.goto(route);
    await settle(page);
    await page.evaluate('window.scrollTo(0, 3000)');
    // (Cards measured as they render can move the position, on a phone by a few hundred pixels.)
    await expect.poll(() => page.evaluate('Math.round(window.scrollY)'), { message: route }).toBeGreaterThan(2500);
    // Until it holds still: the same position three times, 200 ms apart.
    const seen: number[] = [];
    await expect.poll(async () => {
      seen.push((await page.evaluate('Math.round(window.scrollY)')) as number);
      return new Set(seen.slice(-3)).size === 1 && seen.length > 2;
    }, { message: `${route}: the position holds still`, intervals: [200] }).toBe(true);
    await expect.poll(() => page.evaluate(mark), { message: `${route}: a row link on screen` }).toBe(true);
    // Virtualized: only the rows near the screen are in the DOM.
    expect(await page.locator('main [data-index]').count(), `${route}: rows in the DOM`).toBeLessThan(COPIES / 2);
    const y = (await page.evaluate('Math.round(window.scrollY)')) as number;
    expect(y).toBeGreaterThan(2500);
    await openMarked();
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${route}$`));
    await expect.poll(() => page.evaluate('Math.round(window.scrollY)'), { message: route }).toBe(y);
    // It stays there once late content settles.
    await page.waitForTimeout(800);
    expect(await page.evaluate('Math.round(window.scrollY)'), route).toBe(y);
    await shot(page, `back${route.replace('/', '-')}`, 'light');
  }
  // A link back to the list (the side bar) opens it where the reader left it too, as the shell's
  // scroll restoration (keyed by path and query) does for every other page.
  if (!isMobile()) {
    await page.goto('/tasks');
    await settle(page);
    await page.evaluate('window.scrollTo(0, 3000)');
    await page.waitForTimeout(300);
    await expect.poll(() => page.evaluate(mark)).toBe(true);
    const y = (await page.evaluate('Math.round(window.scrollY)')) as number;
    await openMarked();
    await page.locator('nav a[href="/tasks"]').first().click();
    await expect(page).toHaveURL(/\/tasks$/);
    await expect.poll(() => page.evaluate('Math.round(window.scrollY)')).toBe(y);
  }
  expect(errors).toEqual([]);
});

test('id cells keep the distinguishing end of the id', async ({ page }) => {
  test.skip(isMobile(), 'the tables are the desktop layout');
  const errors = watchErrors(page);
  // PR numbers: the repository is a column of its own.
  await page.goto('/prs');
  await settle(page);
  const numbers = await page.locator('[data-testid="pr-table"] [role="row"][data-index] [data-row-link] > span[aria-hidden]').allInnerTexts();
  expect(numbers.length).toBeGreaterThan(5);
  for (const n of numbers) expect(n).toMatch(/^#\d+$/);
  // Task ids in the source and owner columns: the project is a column; ids of other projects give
  // up their middle. No id is cut at its end, on any screen of the list.
  await page.goto('/findings');
  await settle(page);
  const cut = new Set<string>();
  const height = (await page.evaluate('document.documentElement.scrollHeight')) as number;
  for (let y = 0; y < height; y += 800) {
    await page.evaluate(`window.scrollTo(0, ${y})`);
    await page.waitForTimeout(50);
    const found = (await page.evaluate(`(() => [...document.querySelectorAll('[data-testid="finding-table"] [role="cell"] a[data-entity] *')]
      .filter(el => el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && !(el.closest('[data-middle-id]') && el === el.closest('[data-middle-id]').firstElementChild))
      .map(el => el.closest('a').getAttribute('data-entity')))()`)) as string[];
    for (const id of found) cut.add(id);
  }
  expect([...cut]).toEqual([]);
  await page.goto('/findings?q=KD-7');
  await settle(page);
  await shot(page, 'findings-ids', 'light');
  expect(errors).toEqual([]);
});

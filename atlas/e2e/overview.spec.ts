// Overview (/), project pages and version pages, without a ledger (with one: board.spec.ts): render without console errors
// or sideways scroll (desktop 1440×900, phone 390×844, light and dark), show the facts the brief
// asks for (the 7-day window and the headline figures of the overview; version tracks, milestones,
// relations, burn-up, scope items), link through to the entity pages and keep view state in the URL.
// Frozen projects and versions, which the fixture bundle does not have, are in tests/site (format-asof, marks-phase,
// overview-total, project-version). Screenshots: <output folder>/screens/overview-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import type { Core, Entity, EntityKind, Finding, Timeline } from '../shared/model.ts';
import { serveCore } from './channel.ts';
import { expect, quiet, rest, test } from './quiet.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let coreCache: Core | undefined;
function core(): Core {
  coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
  return coreCache;
}

/** An entity of the bundle. */
const one = <K extends EntityKind>(id: string, kind: K) => core().entities.find(e => e.id === id && e.kind === kind) as Extract<Entity, { kind: K }>;

const THEMES = ['light', 'dark'] as const;

const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

const PAGES: [name: string, path: string][] = [
  ['home', '/'],
  ['home-asof', '/?asof=2026-11-08'],
  ['home-asof-1105', '/?asof=2026-11-05'],
  ['home-30d', '/?p=30d'],
  ['project-krepi', entityPath('krepi')],
  ['project-kalyx', entityPath('kalyx')],
  ['version-krepi01', entityPath('krepi@0.1')],
  ['version-krepi02', entityPath('krepi@0.2')],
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

/** The page as it stays, the overview with the rest that a phone loads when asked (its first screen is in phone.spec.ts). */
async function settle(page: Page) {
  await quiet(page);
  await expect(page.locator('main h1').first()).toBeVisible();
  await rest(page);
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

async function shot(page: Page, name: string, theme: string, fullPage = true) {
  const project = test.info().project.name;
  await page.screenshot({ path: `${test.info().project.outputDir}/screens/overview-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  for (const [name, path] of PAGES) {
    test(`${name} renders (${theme})`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${path}${path.includes('?') ? '&' : '?'}theme=${theme}`);
      await settle(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await noSidewaysScroll(page);
      await shot(page, name, theme);
      expect(errors).toEqual([]);
    });
  }
}

// The logo draws a stripe per founded project from the first page on. The shell is drawn before the bundle is read
// (src/main.tsx does not wait for it) and the founded projects come from the bundle (shared/config.ts
// configureProjects), so the stripes follow the bundle once it is in, with no navigation. The bundle is served with one
// more founded project, one no style is written for, as founding it would add (OD-D359).
test('logo draws a stripe per founded project on the first page', async ({ page }) => {
  const errors = watchErrors(page);
  const founded = core().ids?.founded ?? [];
  expect(founded.length).toBeGreaterThan(0);
  const added = 'demo';
  await serveCore(page, served => ({ ...served, ids: { ...served.ids!, founded: [...founded, added] } }));
  await page.goto('/');
  await settle(page);
  // The sidebar's logo and the top bar's (one of them is hidden at each size); the stripes are the spans of the bar in its mark.
  const logos = page.locator('a[aria-label="atlas 总览"]');
  await expect(logos).toHaveCount(2);
  for (const logo of await logos.all()) await expect(logo.locator('span[aria-hidden] > span > span')).toHaveCount(founded.length + 1);
  // Its label is its key, as the five's (OD-D429).
  await expect(page.getByText(/ 的当前版本$/).first()).toContainText(`、${added} 的当前版本`);
  expect(errors).toEqual([]);
});

test('7-day panel links into the timeline and keeps its view in the URL', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  const week = page.getByTestId('week');
  await expect(week.locator('[data-metric="task-closed"]')).toHaveAttribute('href', /\/timeline\?p=7d&m=task-closed/);
  await expect(week.locator('[data-col]')).toHaveCount(7);
  await week.getByRole('radio', { name: '表格' }).click();
  await expect(page).toHaveURL(/[?&]wk=table/);
  await expect(page.getByTestId('week-table')).toBeVisible();
  await page.reload();
  await settle(page);
  await expect(page.getByTestId('week-table')).toBeVisible();
});

test('project card opens the project, version and task pages', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  const card = page.locator('[data-project-card="kalyx"]');
  await card.getByRole('link', { name: 'kalyx', exact: true }).click();
  await settle(page);
  await expect(page).toHaveURL(/\/e\/kalyx$/);
  await expect(page.locator('main h1')).toContainText('kalyx');
});

test('project page shows the version track, current milestones and registers', async ({ page }) => {
  const errors = watchErrors(page);
  const { versions, currentVersion } = one('krepi', 'project');
  await page.goto(entityPath('krepi'));
  await settle(page);
  const track = page.getByTestId('version-track');
  await expect(track.locator('[data-track-node]')).toHaveCount(versions.length);
  await expect(track.locator('[data-current="true"]')).toHaveAttribute('data-track-node', currentVersion!);
  // The unfinished milestones by default; 全部 in the URL shows all.
  await page.locator('#current').getByRole('radio', { name: /全部/ }).click();
  await expect(page).toHaveURL(/[?&]ms=all/);
  await expect(page.locator('#current [data-milestone]')).toHaveCount(one(currentVersion!, 'version').milestones.length);
  await expect(page.getByTestId('project-adrs').locator('li').first()).toBeVisible();
  await expect(page.locator('#registers')).toBeVisible();
  expect(errors).toEqual([]);
});

test('version page: the stream of the milestones and the burn-up table are kept in the URL', async ({ page }) => {
  // The bundle has the milestones of one stream only; it is served with one of another.
  await page.route('**/data/core.json', async route => {
    const response = await route.fetch();
    const served = (await response.json()) as Core;
    await route.fulfill({ response, json: { ...served, entities: served.entities.map(e => (e.id === 'krepi/0.1/F01' ? { ...e, stream: 'V' } : e)) } });
  });
  await page.goto(entityPath('krepi@0.1'));
  await settle(page);
  const stream = page.locator('#milestones').getByRole('radio', { name: 'V' });
  await stream.click();
  // Drawn, not only in the URL: the next choice is added to the parameters the page was last drawn with.
  await expect(stream).toBeChecked();
  await page.locator('#burnup').getByRole('radio', { name: '表格' }).click();
  await expect(page).toHaveURL(/[?&]bv=table/);
  await page.reload();
  await settle(page);
  await expect(page.getByTestId('burnup-table')).toBeVisible();
  await expect(page.locator('#milestones [data-milestone]')).toHaveCount(1);
  await expect(page.locator('#milestones [data-milestone="krepi/0.1/F01"]')).toBeVisible();
});

test('future version lists its target-scope items and relations', async ({ page }) => {
  await page.goto(entityPath('krepi@0.2'));
  await settle(page);
  await expect(page.locator('main h1')).toHaveText('krepi 0.2');
  await expect(page.getByTestId('scope-items').locator('[data-scope]')).toHaveCount(one('krepi@0.2', 'version').scopeItems.length);
  await expect(page.locator('[data-relation="sequence:in:krepi@0.1"]')).toBeVisible();
});

test('as-of day re-evaluates the overview and the version page', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?asof=2026-11-08');
  await settle(page);
  await expect(page.getByTestId('freshness')).toContainText('2026-11-08');
  // kalyx 0.2 closed the first of its two tasks on 11-09.
  const progress = page.locator('[data-project-card="kalyx"]').getByRole('img', { name: /已完成 \d+ \/ 共 \d+/ }).first();
  await expect(progress).toHaveAttribute('aria-label', /已完成 0 \/ 共 2/);
  await expect(page.getByTestId('week')).toContainText('11月2日 – 11月8日');
  await page.goto('/');
  await settle(page);
  await expect(progress).toHaveAttribute('aria-label', /已完成 1 \/ 共 2/);
  await page.goto(`${entityPath('krepi@0.1')}?asof=2026-11-08`);
  await settle(page);
  await expect(page.locator('#burnup')).toBeVisible();
  expect(errors).toEqual([]);
});

test('KPI tiles link to exactly the tasks they count', async ({ page }) => {
  // data-registers-2: 阻塞 opened a list of 116 tasks (the list's 待依赖 flag); 完成 included cancelled rows.
  // Of now 在做 and 阻塞 are the board's; on a past day, which the board has not, they too are lists of tasks.
  const past = '/?asof=2026-11-08';
  for (const [at, key] of [['/', 'done'], ['/', 'total'], [past, 'done'], [past, 'total'], [past, 'progress'], [past, 'blocked']]) {
    await page.goto(at);
    await settle(page);
    const tile = page.locator(`[data-kpi="${key}"]`), shown = tile.locator('[data-cell="value"]');
    const value = Number(await shown.locator('.sr-only').innerText()), of = (await shown.innerText()).match(/\/(\d+)/)?.[1];
    expect(value).toBeGreaterThan(0);
    await tile.click();
    await expect(page).toHaveURL(url => url.pathname === '/tasks' && !!url.searchParams.get('v'));
    await expect(page.getByTestId('task-count')).toContainText(`显示 ${of ?? value} /`);
  }
  await page.goto('/');
  await settle(page);
  for (const key of ['progress', 'blocked']) await expect(page.locator(`[data-kpi="${key}"]`)).toHaveAttribute('href', '/board');
});

// 总计完成: every version of the active projects (closed, current and later ones with task rows),
// cancelled rows left out, frozen and repo-only projects left out; with an as-of day, that day's
// counts. Expected values from the bundle: versions' counts now, the burn-up series on a past day. The active projects
// are the bundle's founded ones (Core.ids.founded, the key table's), as the site takes them (shared/config.ts).
const active = () => core().ids?.founded ?? [];
const COUNTED = ['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE'];
let timelineCache: Timeline | undefined;
function timeline(): Timeline {
  timelineCache ??= JSON.parse(readFileSync(`${ROOT}public/data/timeline.json`, 'utf8')) as Timeline;
  return timelineCache;
}
type Tally = { total: number; complete: number };
function totalOf(day?: string) {
  const byId = new Map(core().entities.map(e => [e.id, e as unknown as { versions?: string[]; counts?: Tally; phase?: string }]));
  const at = (id: string): Tally | undefined => {
    if (!day) return byId.get(id)?.counts;
    const series = timeline().burnup[id] ?? [];
    return [...series].reverse().find(p => p.day <= day);
  };
  const out = { complete: 0, total: 0, versions: [] as string[], projects: [] as string[] };
  for (const p of active()) {
    const vs = (byId.get(p)?.versions ?? []).filter(v => (at(v)?.total ?? 0) > 0);
    for (const v of vs) {
      out.complete += at(v)!.complete;
      out.total += at(v)!.total;
    }
    out.versions.push(...vs);
    if (vs.length) out.projects.push(p);
  }
  return out;
}

test('总计完成 sums every version of the active projects and lists exactly their tasks', async ({ page }) => {
  const errors = watchErrors(page);
  expect(active().length).toBeGreaterThan(0);
  const want = totalOf();
  // Beside 当前版本完成, which stays.
  await page.goto('/');
  await settle(page);
  const tiles = page.locator('[data-kpi]');
  await expect(tiles.nth(0)).toHaveAttribute('data-kpi', 'done');
  await expect(tiles.nth(1)).toHaveAttribute('data-kpi', 'total');
  await expect(tiles.nth(0)).toContainText('当前版本完成');
  const tile = page.locator('[data-kpi="total"]');
  await expect(tile).toContainText('总计完成');
  await expect(tile).toContainText(`${want.complete}/${want.total}`);
  await expect(tile).toContainText(`${want.projects.length} 个项目 ${want.versions.length} 个版本的任务合计（不含已取消）`);
  await expect(tile.getByRole('img', { name: new RegExp(`已完成 ${want.complete} / 共 ${want.total}`) })).toBeVisible();
  // At least the current versions: 总计 is never below 当前版本.
  const done = Number((await tiles.nth(0).innerText()).match(/\/(\d+)/)?.[1]);
  expect(want.total).toBeGreaterThanOrEqual(done);
  // The link: exactly the counted versions in the four counted states.
  const url = new URL((await tile.getAttribute('href'))!, 'http://x');
  expect(url.pathname).toBe('/tasks');
  expect(url.searchParams.get('v')!.split(',').sort()).toEqual([...want.versions].sort());
  expect(url.searchParams.get('w')!.split(',')).toEqual(COUNTED);
  await tile.click();
  await expect(page).toHaveURL(/\/tasks\?v=/);
  await settle(page);
  await expect(page.getByTestId('task-count')).toContainText(`显示 ${want.total} /`);
  await expect(page.getByTestId('task-count')).not.toContainText('含已取消');
  // (That closed versions are counted and frozen projects' are not: tests/site/overview-total.test.ts.)
  expect(errors).toEqual([]);
});

test('总计完成 as of a past day counts that day and its list agrees', async ({ page }) => {
  const errors = watchErrors(page);
  const day = '2026-11-05';
  const want = totalOf(day);
  await page.goto(`/?asof=${day}`);
  await settle(page);
  const tile = page.locator('[data-kpi="total"]');
  await expect(tile).toContainText(`${want.complete}/${want.total}`);
  await expect(tile).toContainText(`${want.projects.length} 个项目 ${want.versions.length} 个版本的任务合计`);
  const url = new URL((await tile.getAttribute('href'))!, 'http://x');
  expect(url.searchParams.get('v')!.split(',').sort()).toEqual([...want.versions].sort());
  await tile.click();
  await expect(page).toHaveURL(new RegExp(`/tasks\\?.*asof=${day}`));
  await settle(page);
  await expect(page.getByTestId('task-count')).toContainText(`显示 ${want.total} /`);
  expect(errors).toEqual([]);
});

test('version page: a past day with the findings registered by then; its owner decisions', async ({ page }) => {
  const day = '2026-11-08';
  const findings = core().entities.filter((e): e is Finding => e.kind === 'finding' && e.version === 'krepi@0.1');
  const then = findings.filter(f => f.day! <= day);
  expect(then.length).toBeLessThan(findings.length);
  await page.goto(`${entityPath('krepi@0.1')}?asof=${day}`);
  await settle(page);
  await expect(page.locator('[data-kpi="findings"]')).toContainText(`本版登记 ${then.length}`);
  await expect(page.locator('#slots')).toContainText('当日进行中与阻塞');
  await page.goto(entityPath('krepi@0.1'));
  await settle(page);
  await expect(page.locator('[data-kpi="findings"]')).toContainText(`本版登记 ${findings.length}`);
  await expect(page.locator('#decisions [data-od="OD-K05"]')).toBeVisible();
});

test('change sections choose their period like the timeline', async ({ page }) => {
  // coverage-6: the overview, project and version 变化 sections take the timeline's period
  // (presets, since, custom days, casxi-build PR ranges) from the same URL parameters.
  const errors = watchErrors(page);
  await page.goto('/?p=30d');
  await settle(page);
  const week = page.getByTestId('week');
  await expect(week.getByTestId('week-title')).toHaveText('最近 30 天');
  await expect(week.getByTestId('page-period')).toBeVisible();
  await expect(week.locator('[data-metric="task-closed"]')).toHaveAttribute('href', /\/timeline\?p=30d&m=task-closed/);
  expect(await week.locator('[data-col]').count()).toBeGreaterThan(20);
  const total = Number(await week.getByTestId('week-total').innerText());
  await expect(page.locator('[data-kpi="findings"]')).toContainText('30 天内');
  // The timeline counts the same events for the same period.
  await page.goto('/timeline?p=30d');
  await settle(page);
  await expect(page.getByTestId('period-label')).toContainText(`${total} 个事件`.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  // Picking a preset on the overview rewrites the URL.
  await page.goto('/');
  await settle(page);
  await page.getByTestId('week').getByRole('radio', { name: /今天/ }).click();
  await expect(page).toHaveURL(/[?&]p=today/);
  await expect(page.getByTestId('week-title')).toHaveText('今天');
  // Project and version pages.
  await page.goto(`${entityPath('kalyx')}?p=all`);
  await settle(page);
  await expect(page.locator('[data-kpi="week"]')).toContainText('全部变化');
  await expect(page.locator('#events').getByTestId('page-period')).toBeVisible();
  await expect(page.locator('#events')).toContainText('全部');
  await page.goto(`${entityPath('krepi@0.1')}?p=30d`);
  await settle(page);
  await expect(page.locator('#events')).toContainText('最近 30 天');
  await expect(page.locator('#events a[href*="p=30d"]').first()).toBeVisible();
  await page.locator('#events').scrollIntoViewIfNeeded();
  await shot(page, 'version-events-30d', 'light', false);
  expect(errors).toEqual([]);
});

test('version relations: a summary opens into the edges it counts', async ({ page }) => {
  // The bundle is served with the summaries the extractor makes of its own edges between two versions: of a task's
  // criterion, and of target-scope items, which say what is planned (Edge.targetScope).
  const summary = { structured: true, aggregate: { count: 1, structured: 1 } };
  await page.route('**/data/core.json', async route => {
    const response = await route.fetch();
    const served = (await response.json()) as Core;
    const edges = [
      ...served.edges,
      { ...summary, from: 'krepi@0.1', to: 'kalyx@0.2', kind: 'criterion-prereq' },
      { ...summary, from: 'krepi@0.2', to: 'kalyx@0.2', kind: 'version-prereq', targetScope: true },
    ];
    await route.fulfill({ response, json: { ...served, edges } });
  });
  for (const [version, relation, end, planned] of [
    ['krepi@0.1', 'criterion-prereq:out:kalyx@0.2', 'kalyx/0.2/F03/T00', 0],
    ['krepi@0.2', 'version-prereq:out:kalyx@0.2', 'scope:kalyx:RAT-BOUND', 1],
  ] as const) {
    await page.goto(entityPath(version));
    await settle(page);
    const row = page.locator(`[data-relation="${relation}"]`);
    await expect(row.getByTestId('relation-target-scope')).toHaveCount(planned);
    await row.getByRole('button', { name: /1 条/ }).click();
    const details = row.getByTestId('relation-details');
    await expect(details.locator('li')).toHaveCount(1);
    await expect(details.locator(`[data-entity="${end}"]`)).toBeVisible();
  }
});

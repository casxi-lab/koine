// Overview (/), project pages and version pages on the real bundle: render without console errors
// or sideways scroll (desktop 1440×900, phone 390×844, light and dark), show the facts the brief
// asks for (freshness, project cards with slots, R stages, the 7-day window, registers; version
// tracks, milestones, checkpoints, relations, burn-up, scope items), link through to the entity
// pages and keep view state in the URL. Screenshots: <output folder>/screens/overview-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import type { Core, Project, Timeline } from '../shared/model.ts';
import { expect, quiet, test } from './quiet.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let coreCache: Core | undefined;
function core(): Core {
  coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
  return coreCache;
}

const THEMES = ['light', 'dark'] as const;

const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

const PAGES: [name: string, path: string][] = [
  ['home', '/'],
  ['home-asof', '/?asof=2026-11-08'],
  ['home-asof-1105', '/?asof=2026-11-05'],
  ['home-30d', '/?p=30d'],
  ['version-cas05-asof', `${entityPath('cas@0.5')}?asof=2026-11-04`],
  ['project-krepi', entityPath('krepi')],
  ['project-kalyx', entityPath('kalyx')],
  ['project-kyto', entityPath('kyto')],
  ['project-system', entityPath('system')],
  ['project-kamp', entityPath('kamp')],
  ['project-build', entityPath('build')],
  ['version-krepi01', entityPath('krepi@0.1')],
  ['version-kalyx01', entityPath('kalyx@0.1')],
  ['version-kosmo01', entityPath('kosmo@0.1')],
  ['version-krepi02', entityPath('krepi@0.2')],
  ['version-kosmo06', entityPath('kosmo@0.6')],
  ['version-kyto02', entityPath('kyto@0.2+')],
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

test('overview shows freshness, project cards, stages and registers', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page);
  const fresh = page.getByTestId('freshness');
  await expect(fresh).toContainText('casxi-build');
  await expect(fresh.locator('a[href*="/commit/"]').first()).toHaveText(/^[0-9a-f]{7}$/);

  for (const p of ['krepi', 'kosmo', 'kalyx', 'kyto']) {
    const card = page.locator(`[data-project-card="${p}"]`);
    await expect(card).toBeVisible();
    await expect(card.getByRole('img', { name: /已完成 \d+ \/ 共 \d+/ }).first()).toBeVisible();
  }
  // krepi's active slots with their 下一步 text, and the blocked F00/T04.
  const krepi = page.locator('[data-project-card="krepi"]');
  await expect(krepi.locator('[data-slot]').first()).toBeVisible();
  await expect(krepi.locator('[data-slot="krepi/0.1/F00/T04"]')).toBeVisible();

  await expect(page.locator('[data-stage]')).toHaveCount(7);
  await expect(page.locator('[data-frozen]')).toHaveCount(3);
  await expect(page.locator('[data-od]').first()).toBeVisible();
  await expect(page.locator('[data-findings="krepi"]')).toBeVisible();
  await expect(page.locator('[data-pr]').first()).toBeVisible();
  await expect(page.locator('[data-kpi]')).toHaveCount(7);
  expect(errors).toEqual([]);
});

// The logo draws a stripe per founded project from the first page on. The shell is drawn before the bundle is read
// (src/main.tsx does not wait for it) and the founded projects come from the bundle (shared/config.ts
// configureProjects), so the stripes follow the bundle once it is in, with no navigation. The bundle is served with one
// more founded project, a repository-only one of its projects, as founding it would add (OD-D359).
test('logo draws a stripe per founded project on the first page', async ({ page }) => {
  const errors = watchErrors(page);
  const founded = core().ids?.founded ?? [];
  expect(founded.length).toBeGreaterThan(0);
  const added = core().entities.find((e): e is Project => e.kind === 'project' && e.state === 'repo-only' && !founded.includes(e.id));
  expect(added, 'a repository-only project in the bundle').toBeDefined();
  await page.route('**/data/core.json', async route => {
    const response = await route.fetch();
    const served = (await response.json()) as Core;
    await route.fulfill({ response, json: { ...served, ids: { ...served.ids, founded: [...founded, added!.id] } } });
  });
  await page.goto('/');
  await settle(page);
  // The sidebar's logo and the top bar's (one of them is hidden at each size); the stripes are the spans of its bar.
  const logos = page.locator('a[aria-label="atlas 总览"]');
  await expect(logos).toHaveCount(2);
  for (const logo of await logos.all()) await expect(logo.locator('span.absolute > span')).toHaveCount(founded.length + 1);
  // Its label is its key, as the five's (OD-D429), not its entity's displayName.
  await expect(page.getByText(/ 的当前版本$/).first()).toContainText(`、${added!.id} 的当前版本`);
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
  await page.goto(entityPath('krepi'));
  await settle(page);
  const track = page.getByTestId('version-track');
  const nodes = track.locator('[data-track-node]');
  await expect(nodes).toHaveCount(6); // casxi-system + krepi 0.1–0.5
  await expect(nodes.first()).toHaveAttribute('data-track-node', 'system');
  await expect(track.locator('[data-current="true"]')).toHaveAttribute('data-track-node', 'krepi@0.1');
  // Open milestones by default; 全部 in the URL shows all 19.
  const cards = page.locator('#current [data-milestone]');
  const open = await cards.count();
  await page.locator('#current').getByRole('radio', { name: /全部/ }).click();
  await expect(page).toHaveURL(/[?&]ms=all/);
  await expect(cards).toHaveCount(19);
  expect(open).toBeLessThanOrEqual(19); // krepi 0.1 has no completed milestone yet
  await expect(page.getByTestId('project-adrs').locator('li').first()).toBeVisible();
  await expect(page.locator('#registers')).toBeVisible();
  expect(errors).toEqual([]);
});

test('frozen project names its freeze point and successor', async ({ page }) => {
  await page.goto(entityPath('cas'));
  await settle(page);
  await expect(page.locator('main')).toContainText('冻结于');
  await expect(page.locator('main')).toContainText('f2d2fba');
  await expect(page.locator('main a[href="/e/kalyx"]').first()).toBeVisible();
});

test('version page: stream filter, relation details, burn-up table and scope filter', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(entityPath('krepi@0.1'));
  await settle(page);
  await expect(page.locator('#milestones [data-milestone]')).toHaveCount(19);
  await page.locator('#milestones').getByRole('radio', { name: /^V/ }).click();
  await expect(page).toHaveURL(/[?&]stream=V/);
  await expect(page.locator('#milestones [data-milestone]')).toHaveCount(12); // V00–V11

  // The kyto 0.1 → krepi 0.1 criterion-level summary expands into exactly its edges.
  const sum = core().edges.find(e => e.aggregate && e.kind === 'criterion-prereq' && e.from === 'kyto@0.1' && e.to === 'krepi@0.1');
  if (sum) {
    const agg = page.locator('[data-relation="criterion-prereq:in:kyto@0.1"]');
    await agg.getByRole('button', { name: new RegExp(`${sum.aggregate!.count} 条`) }).click();
    await expect(agg.getByTestId('relation-details').locator('li')).toHaveCount(sum.aggregate!.count);
  }

  await page.locator('#burnup').getByRole('radio', { name: '表格' }).click();
  await expect(page).toHaveURL(/[?&]bv=table/);
  await expect(page.getByTestId('burnup-table')).toBeVisible();

  await page.goto(entityPath('kosmo@0.1'));
  await settle(page);
  const scope = page.getByTestId('scope-items');
  await expect(scope.locator('[data-scope]').first()).toBeVisible();
  expect(await scope.locator('[data-scope]').count()).toBeLessThan(76);
  await scope.getByRole('button', { name: /显示全部 76 个条目/ }).click();
  await expect(page).toHaveURL(/[?&]sall=1/);
  await scope.getByPlaceholder(/筛选/).fill('Wayland');
  await expect(page).toHaveURL(/[?&]sq=Wayland/);
  await expect(scope.locator('[data-scope]').first()).toContainText(/Wayland/);
  expect(errors).toEqual([]);
});

test('future version lists its target-scope items and relations', async ({ page }) => {
  await page.goto(entityPath('kosmo@0.4'));
  await settle(page);
  await expect(page.locator('main h1')).toHaveText('kosmo 0.4');
  await expect(page.getByTestId('scope-items').locator('[data-scope]').first()).toBeVisible();
  await expect(page.locator('[data-relation="pairs:out:krepi@0.2"]')).toBeVisible();
});

test('as-of day re-evaluates the overview and the version page', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?asof=2026-11-08');
  await settle(page);
  await expect(page.getByTestId('freshness')).toContainText('2026-11-08');
  const krepi = page.locator('[data-project-card="krepi"]');
  await expect(krepi.getByRole('img', { name: /已完成 \d+ \/ 共 \d+/ }).first()).not.toHaveAttribute('aria-label', /已完成 20 \/ 共 84/);
  await expect(page.getByTestId('week')).toContainText('11月2日 – 11月8日');
  await page.goto(`${entityPath('krepi@0.1')}?asof=2026-11-08`);
  await settle(page);
  await expect(page.locator('#burnup')).toBeVisible();
  expect(errors).toEqual([]);
});

/** "今天", "昨天", "n 天前" or the date: a day measured from the as-of day (src/lib/format.ts relativeAt). */
function relDayFrom(day: string, asOf: string): string {
  const n = Math.round((Date.parse(`${asOf}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);
  return n === 0 ? '今天' : n === 1 ? '昨天' : n > 1 && n < 14 ? `${n} 天前` : day;
}
const laDay = (t: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));

test('KPI tiles link to exactly the tasks they count', async ({ page }) => {
  // data-registers-2: 阻塞 opened a list of 116 tasks (the list's 待依赖 flag); 完成 included cancelled rows.
  await page.goto('/');
  await settle(page);
  for (const key of ['blocked', 'progress', 'done', 'total']) {
    const tile = page.locator(`[data-kpi="${key}"]`);
    // The tile reads "<label>\n<value>[/<total>]\n<note>".
    const lines = (await tile.innerText()).split('\n').map(l => l.trim()).filter(Boolean);
    const value = Number(lines.find(l => /^\d+(\/\d+)?$/.test(l))?.split('/')[0] ?? lines.find(l => /^\d+$/.test(l)));
    const suffix = (await tile.innerText()).match(/\/(\d+)/)?.[1];
    const expected = key === 'done' || key === 'total' ? Number(suffix) : value;
    const href = (await tile.getAttribute('href'))!;
    expect(href).toMatch(/[?&]v=/);
    await page.goto(href);
    await expect(page.getByTestId('task-count')).toContainText(`显示 ${expected} /`);
    await page.goto('/');
    await settle(page);
  }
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
  const byId = new Map(core().entities.map(e => [e.id, e as unknown as { phase?: string; counts?: Tally }]));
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
  // A closed version is counted, and the list shows its tasks.
  const closed = want.versions.filter(v => byId.get(v)?.phase === 'done');
  for (const v of closed) {
    await page.goto(`/tasks?v=${encodeURIComponent(v)}&w=${COUNTED.map(encodeURIComponent).join(',')}`);
    await settle(page);
    await expect(page.getByTestId('task-count')).toContainText(`显示 ${byId.get(v)!.counts!.total} /`);
  }
  // A frozen or archived project's versions are not, though they have counted rows.
  const frozen = core().entities
    .filter(e => e.kind === 'project' && ['frozen', 'archived'].includes((e as unknown as { state: string }).state))
    .flatMap(e => (e as unknown as { versions: string[] }).versions)
    .filter(v => (byId.get(v)?.counts?.total ?? 0) > 0);
  expect(frozen.length).toBeGreaterThan(0);
  expect(url.searchParams.get('v')!.split(',').filter(v => frozen.includes(v))).toEqual([]);
  expect(errors).toEqual([]);
});

test('总计完成 as of a past day counts that day and its list agrees', async ({ page }) => {
  const errors = watchErrors(page);
  const day = '2026-11-20';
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

test('as-of day: predecessors and relative times follow that day', async ({ page }) => {
  // data-timeline-2: kyma did not exist on 11-05; casxi-cas was frozen only on 11-05.
  await page.goto('/?asof=2026-11-05');
  await settle(page);
  // Listed as not founded yet (its first source is 11-08), not as 已归档.
  await expect(page.locator('[data-frozen="kyma"]')).toHaveAttribute('data-frozen-at', 'absent');
  await expect(page.locator('[data-frozen="kyma"]')).toContainText('尚未立项');
  await expect(page.locator('[data-frozen="kyma"]')).not.toContainText('已归档');
  await expect(page.locator('[data-frozen="cas"]')).toHaveAttribute('data-frozen-at', 'yes');
  // Live from its first rows until frozen: kyma 0.1 was 已计划 on 11-09.
  await page.goto('/?asof=2026-11-09');
  await settle(page);
  await expect(page.locator('[data-frozen="kyma"]')).toHaveAttribute('data-frozen-at', 'not-yet');
  await expect(page.locator('[data-frozen="kyma"]')).toContainText('当日尚未归档');
  await page.goto('/?asof=2026-11-05');
  await settle(page);
  // data-timeline-5: times count from the as-of day, as on the task pages.
  const times = page.locator('[data-project-card] time[datetime], [data-testid="owner-decisions"] time[datetime], [data-testid="prs"] time[datetime]');
  expect(await times.count()).toBeGreaterThan(5);
  for (const t of await times.all()) {
    const at = (await t.getAttribute('datetime'))!;
    await expect(t).toHaveText(new RegExp(relDayFrom(laDay(at), '2026-11-05')));
  }
  await page.goto('/?asof=2026-11-04');
  await settle(page);
  await expect(page.locator('[data-frozen="cas"]')).toHaveAttribute('data-frozen-at', 'not-yet');
  await expect(page.locator('[data-frozen="cas"]')).toContainText('当日尚未冻结');
});

test('version page: cancelled and frozen counts, as-of findings, ADRs and owner decisions', async ({ page }) => {
  // data-registers-10: frozen cas 0.5 is 81 complete and 60 cancelled of 141, not 81/81.
  await page.goto(entityPath('cas@0.5'));
  await settle(page);
  const tasks = page.locator('[data-kpi="tasks"]');
  await expect(tasks).toContainText('/141');
  await expect(tasks).toContainText('其中 60 项已取消');
  await expect(page.getByRole('img', { name: /另有已取消 60/ }).first()).toBeVisible();
  // ux-desktop-13: the subtitle is plain text, not Markdown source.
  await expect(page.getByTestId('version-theme')).not.toContainText('](');
  // data-timeline-3: on 11-04 casxi-cas was live: 81 of 94 rows complete, in progress.
  await page.goto(`${entityPath('cas@0.5')}?asof=2026-11-04`);
  await settle(page);
  await expect(page.locator('[data-kpi="tasks"]')).toContainText('81');
  await expect(page.locator('[data-kpi="tasks"]')).toContainText('/94');
  await expect(page.locator('main header').first()).toContainText('进行中');
  // data-timeline-4: findings registered by 11-05, not the latest register.
  await page.goto(`${entityPath('krepi@0.1')}?asof=2026-11-05`);
  await settle(page);
  await expect(page.locator('[data-kpi="findings"]')).toContainText('本版登记 27');
  // coverage-4: ADRs and owner decisions of the version.
  await page.goto(entityPath('kosmo@0.1'));
  await settle(page);
  await page.locator('#decisions').getByRole('button', { name: /已决定/ }).click();
  await expect(page.locator('#decisions [data-od="OD-U20"]')).toBeVisible();
  await page.goto(entityPath('krepi@0.1'));
  await settle(page);
  await expect(page.locator('#adrs [data-adr]').first()).toBeVisible();
  await expect(page.locator('#decisions [data-od="OD-K08"]')).toBeVisible();
});

test('project page: state as on the status page, README drift noted', async ({ page }) => {
  // data-registers-11 / ux-desktop-13: progress/README.md says kosmo is PLANNED; its 0.1 has started.
  await page.goto(entityPath('kosmo'));
  await settle(page);
  await expect(page.getByTestId('readme-state-stale')).toContainText('计划中');
  await expect(page.locator('main header').first()).toContainText('进行中');
  await expect(page.locator('#current')).not.toContainText('](');
  // data-timeline-2 (project page): kyma did not exist on 11-05; casxi-cas was live on 11-04.
  await page.goto(`${entityPath('kyma')}?asof=2026-11-05`);
  await settle(page);
  await expect(page.locator('main header').first()).toContainText('当日尚未立项');
  await page.goto(`${entityPath('cas')}?asof=2026-11-04`);
  await settle(page);
  await expect(page.locator('main header').first()).toContainText('进行中');
  await expect(page.locator('main header').first()).toContainText('当日尚未冻结');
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

test('frozen version as of a day before its freeze reads its phase then', async ({ page }) => {
  // data-timeline-3 via Version.phaseHistory: cas 0.5 on 11-04 is 进行中, not 已冻结 0/0; kyma 0.1
  // on 11-05 had no rows yet.
  await page.goto(`${entityPath('cas@0.5')}?asof=2026-11-04`);
  await settle(page);
  const header = page.locator('main header').first();
  await expect(header).toContainText('进行中');
  await expect(header).not.toContainText('已冻结');
  await expect(page.locator('[data-kpi="tasks"]')).not.toContainText('0/0');
  await page.goto(`${entityPath('cas@0.5')}?asof=2026-11-06`);
  await settle(page);
  await expect(page.locator('main header').first()).toContainText('已冻结');
  await page.goto(`${entityPath('kyma@0.1')}?asof=2026-11-09`);
  await settle(page);
  await expect(page.locator('main header').first()).toContainText('已计划');
});

test('version relations: timing clauses apart, target-scope summaries marked and expandable', async ({ page }) => {
  // edges package: Edge.timing ("krepi 0.1 期间") says when a version runs, not what it waits for;
  // Edge.targetScope summaries are planned intent, expanded by the items' versions.
  const timing = core().edges.find(e => e.timing && e.from === 'kosmo@0.1');
  if (timing) {
    await page.goto(entityPath('kosmo@0.1'));
    await settle(page);
    const rel = page.locator('#relations');
    await expect(rel).toContainText('时点（并行进行，不是前提）');
    await expect(rel.locator(`[data-relation="version-prereq:out:${timing.to}"]`)).toContainText('在它期间进行');
  }
  const scope = core().edges.find(e => e.aggregate && e.targetScope && e.from === 'krepi@0.2');
  if (scope) {
    await page.goto(entityPath('krepi@0.2'));
    await settle(page);
    const row = page.locator(`[data-relation="${scope.kind}:out:${scope.to}"]`).filter({ has: page.getByTestId('relation-target-scope') }).first();
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: new RegExp(`${scope.aggregate!.count} 条`) }).click();
    await expect(row.getByTestId('relation-details').locator('li')).toHaveCount(scope.aggregate!.count);
    await row.scrollIntoViewIfNeeded();
    await shot(page, 'version-scope-summary', 'light', false);
  }
});

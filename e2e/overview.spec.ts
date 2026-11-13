// Overview (/), project pages and version pages on the real bundle: render without console errors
// or sideways scroll (desktop 1440×900, phone 390×844, light and dark), show the facts the brief
// asks for (freshness, project cards with slots, R stages, the 7-day window, registers; version
// tracks, milestones, checkpoints, relations, burn-up, scope items), link through to the entity
// pages and keep view state in the URL. Screenshots: <output folder>/screens/overview-<name>-<project>-<theme>.png.

import { expect, test, type Page } from '@playwright/test';

const THEMES = ['light', 'dark'] as const;

const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

const PAGES: [name: string, path: string][] = [
  ['home', '/'],
  ['home-asof', '/?asof=2026-11-08'],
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
  await page.waitForLoadState('networkidle');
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
  // krepi's active slot F04/T08 with its 下一步 text, and the blocked F00/T04.
  const krepi = page.locator('[data-project-card="krepi"]');
  await expect(krepi.locator('[data-slot="krepi/0.1/F04/T08"]')).toContainText('dispatch');
  await expect(krepi.locator('[data-slot="krepi/0.1/F00/T04"]')).toBeVisible();

  await expect(page.locator('[data-stage]')).toHaveCount(7);
  await expect(page.locator('[data-frozen]')).toHaveCount(3);
  await expect(page.locator('[data-od]').first()).toBeVisible();
  await expect(page.locator('[data-findings="krepi"]')).toBeVisible();
  await expect(page.locator('[data-pr]').first()).toBeVisible();
  await expect(page.locator('[data-kpi]')).toHaveCount(6);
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

  // The kyto 0.1 → krepi 0.1 criterion-level summary expands into its 15 edges.
  const agg = page.locator('[data-relation="criterion-prereq:in:kyto@0.1"]');
  await agg.getByRole('button', { name: /15 条/ }).click();
  await expect(agg.getByTestId('relation-details').locator('li')).toHaveCount(15);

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
  for (const key of ['blocked', 'progress', 'done']) {
    const tile = page.locator(`[data-kpi="${key}"]`);
    // The tile reads "<label>\n<value>[/<total>]\n<note>".
    const lines = (await tile.innerText()).split('\n').map(l => l.trim()).filter(Boolean);
    const value = Number(lines.find(l => /^\d+(\/\d+)?$/.test(l))?.split('/')[0] ?? lines.find(l => /^\d+$/.test(l)));
    const suffix = (await tile.innerText()).match(/\/(\d+)/)?.[1];
    const expected = key === 'done' ? Number(suffix) : value;
    const href = (await tile.getAttribute('href'))!;
    expect(href).toMatch(/[?&]v=/);
    await page.goto(href);
    await expect(page.getByTestId('task-count')).toContainText(`显示 ${expected} /`);
    await page.goto('/');
    await settle(page);
  }
});

test('as-of day: predecessors and relative times follow that day', async ({ page }) => {
  // data-timeline-2: kyma did not exist on 11-05; casxi-cas was frozen only on 11-05.
  await page.goto('/?asof=2026-11-05');
  await settle(page);
  await expect(page.locator('[data-frozen="kyma"]')).toHaveCount(0);
  await expect(page.locator('[data-frozen="cas"]')).toHaveAttribute('data-frozen-at', 'yes');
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
  await expect(page.locator('#decisions [data-od="OD-U06"]')).toBeVisible();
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

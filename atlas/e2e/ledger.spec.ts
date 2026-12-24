// What the site shows of the ledger (koine/0.3/A05/T02 D3; ADR-0076 decision 15), on whatever bundle the run has: the
// ledger group of /quality (which export the periodic review read, and its six items, each with its diagnostics), the source mark of an entity page (`main@` and
// the commit, or `台账#seq` for a switched project's fact), and, when the bundle read a switched project (the fixture
// bundle's kalyx 0.2 does), the criteria's 待证 and 驳回 and the task's `台账#seq`.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Core, Criterion, Task } from '../shared/model.ts';
import { LEDGER_QUALITY } from '../shared/ledger-quality.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let coreCache: Core | undefined;
const core = (): Core => (coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core);
const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

test('quality: the ledger group lists its six items with their diagnostics', async ({ page }) => {
  await page.goto('/quality');
  await page.getByTestId('tile-ledger').click();
  const section = page.getByTestId('ledger-quality');
  await expect(section).toBeVisible();
  await expect(section.getByTestId('ledger-item')).toHaveCount(LEDGER_QUALITY.length);
  for (const { code, label } of LEDGER_QUALITY) {
    const n = core().diagnostics.filter(d => d.code === code).length;
    const item = section.locator(`[data-testid="ledger-item"][data-code="${code}"]`);
    await expect(item.locator('h2')).toContainText(`${label}${n}`);
    await expect(item.getByTestId('diag-group')).toHaveCount(n > 0 ? new Set(core().diagnostics.filter(d => d.code === code).map(d => d.level)).size : 0);
  }
  const { ledger, ledgerReview: r } = core();
  await expect(section.getByTestId('ledger-review')).toContainText(
    !r ? '没有带定时复核的结果' : r.failed ? '定时复核没有跑完' : r.ledger ? `seq ${r.seq}（ledger@${r.ledger.slice(0, 7)}` : '还没有台账的导出');
  if (ledger && r?.ledger && !r.failed) await expect(section.getByTestId('ledger-review')).toContainText(`本页其余诊断读的是 seq ${ledger.seq}`);
});

test('an entity page marks the source of its facts', async ({ page }) => {
  const adr = core().entities.find(e => e.kind === 'adr' && e.src?.sha);
  test.skip(!adr, 'the bundle has no ADR with a source');
  await page.goto(entityPath(adr!.id));
  await expect(page.getByTestId('source-mark').first()).toHaveText(`main@${adr!.src!.sha.slice(0, 7)}`);
});

test('a switched project\'s task: its source 台账#seq and the criteria\'s 待证 and 驳回', async ({ page }) => {
  const task = core().entities.find((e): e is Task => e.kind === 'task' && e.ledger?.seq !== undefined);
  const criteria = core().entities.filter((e): e is Criterion => e.kind === 'criterion' && !!e.ledger && e.task === task?.id);
  test.skip(!core().ledger || !task || criteria.length === 0, 'the bundle read no switched project with claims');
  await page.goto(entityPath(task!.id));
  await expect(page.getByTestId('source-mark').first()).toHaveText(`台账#${task!.ledger!.seq}`);
  for (const c of criteria) {
    await expect(page.locator(`#criterion-${c.key} [data-testid="criterion-ledger"]`).first()).toContainText(c.ledger!.state === 'pending' ? '待证' : '驳回');
  }
});

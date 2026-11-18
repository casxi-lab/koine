// A finding whose 来源 is a PR only (the register's `casxi-build#314`) shows that PR as a link, in the
// table (desktop) and on the cards (phone), and the link opens the PR (the `#` is encoded).

import { expect, test } from '@playwright/test';

test('findings: a source that is only a PR links to it', async ({ page }) => {
  // kyto's register names a PR as the source of most rows.
  await page.goto('/findings?p=kyto');
  await expect(page.locator('main [role="row"][data-index], main [data-index]').first()).toBeVisible();
  const pr = page.locator('main [data-testid="finding-source-pr"] a[href*="/e/casxi-build%23"]').first();
  test.skip((await pr.count()) === 0 && (await page.locator('main').getByText('casxi-build#', { exact: false }).count()) === 0,
    'the bundle has no PR-only sources (6-column registers)');
  await expect(pr).toBeVisible();
  // No raw source text with Markdown backticks is left in the list.
  await expect(page.locator('main').getByText('`casxi-build#', { exact: false })).toHaveCount(0);
  const href = (await pr.getAttribute('href'))!;
  expect(href).toMatch(/\/e\/casxi-build%23\d+$/);
  const n = href.match(/%23(\d+)$/)![1];
  await pr.click();
  await expect(page).toHaveURL(new RegExp(`/e/casxi-build%23${n}$`));
  // The PR's own page: it links to that PR on GitHub.
  await expect(page.locator(`main a[href$="/casxi-build/pull/${n}"]`).first()).toBeAttached();
});

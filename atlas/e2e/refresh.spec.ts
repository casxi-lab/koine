// The refresh button reads GET /api/status (served by the deploy server, stubbed here): newer data
// on the server reloads the page, the same data says so, an expired login goes to the login page,
// a failed read says so; a dot marks newer data that the banner's read on load already saw.

import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const ROOT = new URL('../', import.meta.url).pathname;
const loadedAt = () => (JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as { generatedAt: string }).generatedAt;
const NEWER = '2099-01-01T00:00:00-08:00';
const status = (generatedAt: string) => ({ pusher: null, current: { id: 'b', uploadedAt: '2099-01-01T08:00:00Z', generatedAt } });

async function open(page: Page, answer: Parameters<Page['route']>[1]) {
  await page.route('**/api/status', answer);
  await page.goto('/');
  await expect(page.locator('main h1').first()).toBeVisible();
  return page.getByTestId('refresh-button').filter({ visible: true });
}

test('the same data: says it is current', async ({ page }) => {
  const button = await open(page, route => route.fulfill({ json: status(loadedAt()) }));
  await expect(button).toHaveAccessibleName('刷新');
  await button.click();
  await expect(page.getByTestId('refresh-note')).toContainText('已是最新数据');
});

test('newer data: marked, and the click reloads the page', async ({ page }) => {
  const button = await open(page, route => route.fulfill({ json: status(NEWER) }));
  await expect(button).toHaveAccessibleName('刷新（有新数据）');
  const reloaded = page.waitForRequest(/\/data\/(core|docs\/board)\.json/); // a phone's first file is the second
  await button.click();
  await reloaded;
  await expect(page.locator('main h1').first()).toBeVisible();
});

test('an expired login goes to the login page with this page', async ({ page }) => {
  const button = await open(page, route => route.fulfill({ json: status(loadedAt()) }));
  await page.unroute('**/api/status');
  await page.route('**/api/status', route => route.fulfill({ status: 302, headers: { location: '/outpost.goauthentik.io/start' } }));
  await button.click();
  await expect(page).toHaveURL(/\/login\?rd=%2F/);
});

test('a failed read says so', async ({ page }) => {
  const button = await open(page, route => route.fulfill({ status: 503, json: { error: 'down' } }));
  await button.click();
  await expect(page.getByTestId('refresh-note')).toContainText('刷新失败');
  await expect(button).toBeEnabled();
});

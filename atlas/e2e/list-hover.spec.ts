// A hovered list row turns grey as one: the sticky first cell paints its own background (the
// scrolled columns pass under it), so it must fade with the row's transition, not jump ahead of it.
// Browser-side code as a string: the e2e TypeScript project has no DOM types.

import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'no-preference' });

for (const path of ['/tasks', '/adrs']) {
  test(`list ${path}: the sticky first cell fades with its row on hover`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'hover is a pointer state');
    await page.goto(path);
    const row = page.locator('[role="row"][data-index="3"]');
    await expect(row).toBeVisible();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(300);
    const box = (await row.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
    // Mid-transition (150 ms): both colours are still changing, and equal.
    await page.waitForTimeout(40);
    const [sticky, plain] = (await page.evaluate(`(() => {
      const r = document.querySelector('[role="row"][data-index="3"]');
      const sticky = [...r.children].find(c => getComputedStyle(c).position === 'sticky');
      return [sticky ? getComputedStyle(sticky).backgroundColor : null, getComputedStyle(r).backgroundColor];
    })()`)) as [string | null, string];
    expect(sticky, 'the list has a sticky first column').toBeTruthy();
    expect(sticky).toBe(plain);
  });
}

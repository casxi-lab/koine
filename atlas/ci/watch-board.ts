// The board page as somebody has it open, for the measurement from a delivery to the page (deploy/measure_site.py;
// koine/0.4/A00/T03 D5): `tsx ci/watch-board.ts` starts headless Chromium with a desktop's window, reads the server's address
// from its input, opens the board there behind the login header, and prints a line each time the top bar names another commit
// of main (src/shell/LiveStrip.tsx): the milliseconds since 1970 and the commit, shortened as there. That is when the document
// says so, about a frame before the screen does. It ends with its input.

import { createInterface } from 'node:readline';
import { chromium } from '@playwright/test';

// A string: this program has no DOM types.
const OBSERVE = `(() => {
  let last;
  const look = () => {
    const at = Date.now();
    const bar = [...document.querySelectorAll('[data-testid="live-strip"]')].find(e => e.getClientRects().length > 0);
    const commit = /[0-9a-f]{7,40}/.exec(bar?.querySelector('[data-testid="live-strip-main"]')?.textContent ?? '')?.[0];
    if (commit && commit !== last) window.said(at, (last = commit));
  };
  addEventListener('DOMContentLoaded', () => new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true }));
})()`;

const browser = await chromium.launch();
try {
  for await (const address of createInterface({ input: process.stdin })) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { 'X-authentik-username': 'measure' } });
    page.on('pageerror', e => console.error(String(e)));
    await page.exposeFunction('said', (at: number, commit: string) => console.log(`${at}\t${commit}`));
    await page.addInitScript(OBSERVE);
    await page.goto(`${address}/board`);
  }
} finally {
  await browser.close();
}

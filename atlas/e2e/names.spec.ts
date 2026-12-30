// Where the long short names of the accounts break (src/components/Names.tsx; koine/0.4/A01/T03): on 会话与用量, the board,
// the overview, 待你决定, the page of a task and 用量统计, on a phone 360, 375 and 390 px wide and on a desktop 1240, 1400 and
// 1440 px wide, six accounts with short names of 18 characters, the longest that are in use, all invented. A short name
// stands in one line where the block it is in is wide enough for it, and else breaks after its hyphen and nowhere else; what
// stands before it, Claude Code 3 ·, never breaks; and no page scrolls sideways, nor says 账号 3, which is an account's name in
// the report, to who reads it or hears it (DD-611). On 会话与用量 what stands in the columns beside them keeps to its own, and in the lists of the accounts
// that can be used a number and its short name stay together. How a sentence is cut into names is tested in
// tests/site/sessions.test.ts.
// Screenshots: <output folder>/screens/names-<page>-<width>.png.

import type { Page } from '@playwright/test';
import type { SessionsTopic } from '../src/board/sessions.ts';
import { published } from '../tests/fixtures/sessions/sample.ts';
import { NOW as USED, wide } from '../tests/fixtures/usage/sample.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { openWith } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const CLAUDE = ['alphabet-exampleco', 'northwind-examples', 'gammaray-testhouse', 'deltawing-fakemail'], ANTIGRAVITY = ['someoneelse-sample', 'antimatter-example'], SHORT = [...CLAUDE, ...ANTIGRAVITY];
const NOW = Date.parse('2026-12-25T12:00:00Z'); // when the report was sent

/** The report as it was sent at `now`, in which one account of Claude's cannot be read, each account with a long short name. */
function sessionsAt(now: number): SessionsTopic {
  const report = published(2, now);
  return { ...report, accounts: report.accounts.map((a, i) => ({ ...a, short: CLAUDE[i] })), antigravity: report.antigravity!.map((a, i) => ({ ...a, short: ANTIGRAVITY[i] })) };
}
const ev = (task: string, type: string, payload: Record<string, unknown>): EventDraft => ({ type, project: 'kalyx', subject: `kalyx/0.2/F03/${task}`, payload, at: new Date(NOW - 60_000).toISOString() });
const confirm = (task: string, claim: string, values: Record<string, unknown> = {}) =>
  ev(task, 'claim.confirm', { claim, record: `progress/history/kalyx/2026-12-24-${claim}.md`, values, commit: 'c'.repeat(40) });
const events = chain([
  confirm('T00', 'start'), confirm('T00', 'close', { result: 'PASS' }),
  confirm('T01', 'start'), ev('T01', 'batch.open', { batch: 2, criteria: [] }), ev('T01', 'batch.phase', { batch: 2, phase: 'review', round: 1 }),
]);

/** Each short name and each Claude Code 3 · that is drawn on the page, by its lines, and by how much the block it is in is wider than it, with the mark after it. */
interface Drawn { text: string; lines: string[]; room: number }
const drawn = (page: Page) => page.evaluate(`(() => {
  const names = ${JSON.stringify(SHORT)}, range = document.createRange(), found = [];
  /** The characters of a text that are drawn, each with its box. */
  const boxes = node => [...node.data].flatMap((c, i) => {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const box = range.getClientRects()[0];
    return box && box.width > 0 ? [[c, box]] : [];
  });
  const walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, text = node.data, lines = [];
    if (!names.some(n => text.includes(n)) && !/^(?:(?:Claude Code|Antigravity) \\d+(?: ·)?|\\d+ ·)$/.test(text)) continue;
    let top;
    for (const [c, box] of boxes(node)) {
      if (top === undefined || Math.abs(box.top - top) > 3) lines.push('');
      top = box.top;
      lines[lines.length - 1] += c;
    }
    if (lines.length === 0) continue;
    const width = [...node.parentElement.childNodes].filter(n => n.nodeType === 3).flatMap(boxes).reduce((sum, [, box]) => sum + box.width, 0);
    // The block the name stands in, not the box of the short name itself.
    let block = node.parentElement.closest('.inline-block') ?? node.parentElement;
    do block = block.parentElement; while (getComputedStyle(block).display.startsWith('inline'));
    const css = getComputedStyle(block);
    found.push({ text, lines, room: block.getBoundingClientRect().width - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - width });
  }
  return found;
})()`) as Promise<Drawn[]>;

/** What the page writes, or says to who hears it, of an account by its name in the report. */
const raw = (page: Page) => page.evaluate(`[...document.querySelectorAll('body *')].flatMap(e => [
  ...[...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data), ...['aria-label', 'aria-valuetext', 'aria-description', 'title'].map(a => e.getAttribute(a) ?? ''),
]).filter(text => /账号 ?\\d/.test(text))`) as Promise<string[]>;

/** The cells of the sessions that something in them leaves, and those of a project, a status or a button that take more than a line. */
const spilt = (page: Page) => page.evaluate(`[...document.querySelectorAll('[data-session] [data-cell]')].flatMap(cell => {
  const box = cell.getBoundingClientRect(), right = box.right - parseFloat(getComputedStyle(cell).paddingRight);
  const inner = [...cell.querySelectorAll('*')].filter(e => !e.closest('.sr-only')).map(e => e.getBoundingClientRect());
  const range = document.createRange(), tops = new Set();
  const walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); for (const r of range.getClientRects()) tops.add(Math.round(r.top)); }
  const says = cell.dataset.cell + ' ' + cell.textContent;
  return [
    ...(inner.some(r => r.right > right + 1) ? [says + ' leaves its cell'] : []),
    ...(['project', 'status', 'app'].includes(cell.dataset.cell) && tops.size > 1 ? [says + ' is broken'] : []),
  ];
})`) as Promise<string[]>;

/** The sessions with an account after which the dot before its status begins a line. */
const dotted = (page: Page) => page.evaluate(`[...document.querySelectorAll('[data-cell="session"]')].flatMap(cell => {
  const name = cell.querySelector('[data-name]'), range = document.createRange(), walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
  let last, begins = false;
  while (name && walk.nextNode()) {
    const node = walk.currentNode;
    if (name.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING) continue;
    for (let i = 0; i < node.data.length; i++) {
      range.setStart(node, i); range.setEnd(node, i + 1);
      const box = range.getClientRects()[0];
      if (!box || box.width === 0 || node.data[i] === ' ') continue;
      if (node.data[i] === '·' && last !== undefined && box.top - last > 6) begins = true;
      last = box.top;
    }
  }
  return begins ? [cell.textContent] : [];
})`) as Promise<string[]>;

/** The accounts that can be used, list by list: how far down each stands, whether its short name stands lower than its number, and by how much the line is wider than both. */
const usable = (page: Page) => page.locator('[data-testid="quota-next"] li, [data-testid="quota-many"] li, [data-testid="quota-usable"]').evaluateAll(lists => lists.map(list =>
  [...list.querySelectorAll('[data-name]')].map(name => {
    const [number, short] = [...name.children].map(c => c.getClientRects()[0]);
    return { text: name.textContent, top: Math.round(number.top), lower: short.top - number.top > 6, room: name.closest('li > span, p')!.getBoundingClientRect().width - number.width - short.width - 5 };
  })));

const PAGES: [name: string, path: string, seen: string[]][] = [
  ['sessions', '/sessions', SHORT],
  ['board', '/board', CLAUDE.slice(0, 2)],
  ['overview', '/', CLAUDE.slice(0, 3)],
  ['todo', `/decisions#${encodeURIComponent('krepi/0.1/F00/T02')}`, CLAUDE.slice(0, 1)],
  ['task', '/e/kalyx/0.2/F03/T01', CLAUDE.slice(1, 2)],
  ['usage', '/usage?by=account', [...CLAUDE.slice(0, 3), ...ANTIGRAVITY]],
];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const [name, path, seen] of PAGES) {
  test(`${name}: a long short name breaks only where it does not fit, and there after its hyphen`, async ({ page, isMobile }) => {
    // 用量统计 has a report of its own, of another day.
    const now = name === 'usage' ? USED : NOW, sessions = sessionsAt(now);
    await page.clock.setFixedTime(now);
    await page.route(url => url.pathname.endsWith('/api/usage'), route => route.fulfill({ json: wide }));
    for (const width of isMobile ? [360, 375, 390] : [1240, 1400, 1440]) {
      await page.setViewportSize({ width, height: isMobile ? 812 : 900 });
      // The same address with a hash again would be the same page.
      await openWith(page, path.replace('#', `?width=${width}#`), { events, topics: { sessions } });
      await quiet(page);
      // On a phone what does not wait for the owner is behind a button.
      if (isMobile && name === 'overview') await page.getByTestId('now').locator('[data-cell="others"]').tap();
      if (isMobile && name === 'board') await page.locator('[data-lane="kalyx"] [data-cell="fold"]').tap();
      // What each account had used, in a box beside the axis.
      if (!isMobile && name === 'sessions') await page.getByRole('slider', { name: /^额度读数线/ }).focus();

      await expect.poll(async () => (await drawn(page)).map(d => d.text), `the names at ${width}`).toEqual(expect.arrayContaining(seen));
      for (const { text, lines, room } of await drawn(page)) {
        const at = `${text} at ${width}, room ${room}: ${lines.join(' | ')}`;
        const short = SHORT.find(n => text.includes(n));
        // Every page writes the short name by itself, in the box that Names gives it.
        if (short) expect(text, at).toBe(short);
        if (!short || room >= 1) expect(lines, at).toEqual([text]);
        else if (room <= -1) expect(lines, at).toEqual(short.split(/(?<=-)/));
      }
      if (name === 'sessions') {
        await expect(page.getByTestId('sessions-table'), `a table at ${width}`).toHaveCount(width < 1400 ? 0 : 1);
        await expect(page.locator('[data-session] [data-cell="app"] a').first()).toBeVisible();
        expect(await spilt(page), `the sessions at ${width}`).toEqual([]);
        // How much is used stands in the first line of its account, however long the name and the state are.
        expect(await page.locator('#quota [data-account]').evaluateAll(all => all.flatMap(one => {
          const name = one.querySelector('[data-cell="name"] span')!.getBoundingClientRect(), week = one.querySelector('[data-cell="week"]')?.getBoundingClientRect();
          return week && week.top > name.bottom ? [one.getAttribute('data-account')] : [];
        })), `the figures at ${width}`).toEqual([]);
        // In a list of accounts the number goes with its short name; in the narrow column beside the axis each has its own line.
        const lists = (await usable(page)).filter(list => list.length > 0);
        expect(lists.length, `lists of accounts at ${width}`).toBeGreaterThan(0);
        expect(lists.flat().filter(n => n.lower && n.room > 0), `parted at ${width}`).toEqual([]);
        if (width >= 1400) for (const list of lists) expect(new Set(list.map(n => n.top)).size, `${list.map(n => n.text).join(' ')} at ${width}`).toBe(list.length);
      }
      expect(await dotted(page), `a line that begins with a dot at ${width}`).toEqual([]);
      expect(await raw(page), `the names of the report at ${width}`).toEqual([]);
      const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
      expect(overflow, `sideways at ${width}`).toBeLessThanOrEqual(1);
      await page.screenshot({ path: `${test.info().project.outputDir}/screens/names-${name}-${width}.png`, fullPage: true, animations: 'disabled' });
    }
  });
}

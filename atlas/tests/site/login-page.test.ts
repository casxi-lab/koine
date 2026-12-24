// The login page's script (public/login.html), run in a context of its own (node:vm) with a made-up location, document,
// window and fetch: where it goes when the session is valid, and where the two login links come back to, for each `rd`.
// Every address is read with the URL parser from the page's own, as a browser reads it, so what is compared is the page
// reached, however the script writes it.

import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const ORIGIN = 'https://atlas.example';
const HOME = `${ORIGIN}/`;
const html = readFileSync(new URL('../../public/login.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);

/** The page opened at `/login` with this query: the address it goes to (none when the session has expired) and those of the login links. */
async function open(search: string, session: 'valid' | 'expired' = 'valid') {
  const page = `${ORIGIN}/login${search}`;
  const elements: Record<string, { href?: string; textContent?: string; hidden?: boolean }> = { login: {}, here: {}, status: {}, actions: { hidden: true } };
  const went: string[] = [];
  const at = new URL(page);
  vm.runInNewContext(scripts[0], {
    URL, URLSearchParams,
    location: { origin: at.origin, protocol: at.protocol, search, replace: (to: string) => { went.push(new URL(to, page).href); } },
    document: { getElementById: (id: string) => elements[id], addEventListener: () => {} },
    window: { addEventListener: () => {} },
    fetch: async () => (session === 'valid' ? { type: 'basic', ok: true } : { type: 'opaqueredirect', ok: false }),
  });
  await new Promise(done => setImmediate(done));
  const back = (href: string) => {
    const start = new URL(href, page);
    expect(start.origin + start.pathname).toBe(`${ORIGIN}/outpost.goauthentik.io/start`);
    return new URL(start.searchParams.get('rd')!).href;
  };
  return { went, links: [back(elements.login.href!), back(elements.here.href!)], offered: elements.actions.hidden === false };
}
const withRd = (rd: string) => `?rd=${encodeURIComponent(rd)}`;

describe('the login page', () => {
  it('has one script', () => {
    expect(scripts).toHaveLength(1);
  });

  it.each([
    ['a tab, which the URL parser drops', '/\t/other.example/x'],
    ['a line feed', '/\n/other.example/x'],
    ['a carriage return', '/\r/other.example/x'],
    ['a backslash after a tab, which it reads as a slash', '/\t\\other.example/x'],
    ['a backslash', '/\\other.example/x'],
    ['two slashes', '//other.example/x'],
    ['an address of another site', 'https://other.example/x'],
    ['the same host by another scheme', 'http://atlas.example/x'],
    ['the same host at another port', `${ORIGIN}:8443/x`],
    ['a blob: address, whose origin is that of the address in it', `blob:${ORIGIN}/0f1e2d3c`],
    ['a script', 'javascript:alert(1)'],
    ['a data: address', 'data:text/html,x'],
    ['what is no address', 'https://'],
  ])('goes to the front page for %s', async (_, rd) => {
    expect(await open(withRd(rd))).toEqual({ went: [HOME], links: [HOME, HOME], offered: false });
  });

  it.each([
    ['a path', '/roadmap', '/roadmap'],
    ['a path with a query and an anchor', '/e/krepi/0.1/F00/T00?tab=records&q=a%20b#D1', '/e/krepi/0.1/F00/T00?tab=records&q=a%20b#D1'],
    ['a query outside ASCII', '/search?q=判据', '/search?q=%E5%88%A4%E6%8D%AE'],
    ['a path that opens with two slashes once read', '/.//other.example', '//other.example'],
    ['an address of this site', `${ORIGIN}/tasks?p=koine#x`, '/tasks?p=koine#x'],
  ])('goes on to %s', async (_, rd, path) => {
    const to = ORIGIN + path;
    expect(await open(withRd(rd))).toEqual({ went: [to], links: [to, to], offered: false });
  });

  it('goes to the front page without rd, and with an empty one', async () => {
    for (const search of ['', '?rd=', '?x=1']) expect(await open(search), search).toEqual({ went: [HOME], links: [HOME, HOME], offered: false });
  });

  it('stays, and offers the login, when the session has expired', async () => {
    const to = `${ORIGIN}/roadmap`;
    expect(await open(withRd('/roadmap'), 'expired')).toEqual({ went: [], links: [to, to], offered: true });
  });
});

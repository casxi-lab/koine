// What this browser keeps of itself as one of the owner's phones, and how it stands by that (koine/0.4/A02/T03; ../../src/views/commands/phone.ts). The browser and the site are
// the test's: a registration has another address each time, and the site answers as deploy/atlas_server/push.py does. In a real browser: e2e/push.spec.ts.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Here, PhoneRow, Phones } from '../../src/board/phones.ts';

interface Module {
  ask(body?: object): Promise<Phones>;
  look(phones: Phones): Promise<Here>;
  open(key: string, again: boolean): Promise<Phones>;
  remove(id: string): Promise<Phones>;
  confirm(): Promise<void>;
}
const MODULE = '../../src/views/commands/phone.ts'; // a computed path: vitest.config.ts
const { ask, confirm, look, open, remove } = (await import(MODULE)) as Module;
const POINT = Buffer.alloc(65, 4), KEY = POINT.toString('base64url'), AT = '2027-01-15T08:30:12Z';
type Row = PhoneRow & { endpoint: string };
let cells: Map<string, string>, subscription: { endpoint: string } | null, rows: Row[], refuses: number, asked: object[], made: number;

const makes = () => {
  const endpoint = `https://web.push.apple.com/sample-${++made}`;
  return { endpoint, options: { applicationServerKey: new Uint8Array(POINT).buffer }, toJSON: () => ({ endpoint, keys: { p256dh: 'p', auth: 'a' } }), unsubscribe: async () => ((subscription = null), true) };
};
/** As the site does. */
async function site(_: string, { body }: RequestInit): Promise<object> {
  const given = body === undefined ? undefined : (JSON.parse(body as string) as { phone?: { endpoint: string }; instead?: string; seen?: string; remove?: string; endpoint?: string });
  if (given && refuses) return { status: refuses, type: 'basic' };
  if (given) asked.push(given);
  let id: string | null = null;
  if (given?.phone) {
    const { endpoint } = given.phone;
    id = String(made).padStart(16, '0');
    rows = [...rows.filter(r => r.id !== given.instead && r.endpoint !== endpoint), { id, service: 'Apple', origin: 'https://atlas.example', opened: AT, seen: AT, endpoint }];
  } else if (given) id = rows.find(r => r.id === (given.seen ?? given.remove) && (given.remove || r.endpoint === given.endpoint))?.id ?? null;
  if (given?.remove) rows = rows.filter(r => r.id !== given.remove);
  return { status: 200, json: async () => ({ key: KEY, phones: rows.map(({ endpoint: _, ...r }) => r), ...(given && { id }) }) };
}
const stands = async () => look(await ask());

beforeEach(() => {
  [cells, subscription, rows, refuses, asked, made] = [new Map(), null, [], 0, [], 0];
  const registration = { pushManager: { getSubscription: async () => subscription, subscribe: async () => (subscription ??= makes()) } };
  const Notification = { permission: 'granted', requestPermission: async () => 'granted' };
  const localStorage = { getItem: (k: string) => cells.get(k) ?? null, setItem: (k: string, v: string) => void cells.set(k, v), removeItem: (k: string) => void cells.delete(k) };
  vi.stubGlobal('window', { localStorage, PushManager: {}, Notification });
  vi.stubGlobal('Notification', Notification);
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => registration, register: async () => registration, ready: Promise.resolve(registration) } });
  vi.stubGlobal('fetch', site);
});

describe('this browser as a phone', () => {
  it('A02/T03, case 53: has to be opened again where the browser got another address and the site did not take that, and is told once it did', async () => {
    await open(KEY, false);
    expect(await stands()).toBe('on');
    subscription = null;
    expect(await stands()).toBe('lost');
    refuses = 503;
    await expect(open(KEY, true)).rejects.toThrow('站点答 503');
    refuses = 0;
    expect([subscription, rows[0].endpoint]).toEqual([expect.objectContaining({ endpoint: 'https://web.push.apple.com/sample-2' }), 'https://web.push.apple.com/sample-1']);
    expect(await stands()).toBe('lost');
    await open(KEY, true);
    expect([await stands(), rows.map(r => r.endpoint)]).toEqual(['on', ['https://web.push.apple.com/sample-3']]);
  });

  it('A02/T03, case 53: so it has where the browser got another address by itself, also once it has said that it is still there', async () => {
    await open(KEY, false);
    await confirm();
    expect(asked.at(-1)).toEqual({ seen: rows[0].id, endpoint: rows[0].endpoint });
    subscription = makes();
    await confirm();
    expect([await stands(), rows.map(r => r.endpoint)]).toEqual(['lost', ['https://web.push.apple.com/sample-1']]);
  });

  it('has nothing left once it is taken away, and takes what it cannot read for nothing', async () => {
    await open(KEY, false);
    await remove(rows[0].id);
    expect([cells.size, subscription, await stands()]).toEqual([0, null, 'off']);
    subscription = makes();
    asked = [];
    for (const odd of ['0123456789abcdef', '1234567890123456', 'null', '[]']) {
      cells.set('atlas:phone', odd);
      expect(await stands(), odd).toBe('off');
      await confirm();
    }
    expect(asked).toEqual([]);
  });

  it('A02/T03, case 53: says what the site\'s refusal of it means, where it is opened and nowhere else', async () => {
    for (const [status, word] of [[400, '这个浏览器用的推送服务不在能发的三家里'], [409, '已经登记满 10 台，先去掉一台'], [507, '网站的磁盘满了'], [401, '登录过期了']] as const) {
      refuses = status;
      await expect(open(KEY, false)).rejects.toThrow(word);
      await expect(ask({ test: 'x' })).rejects.toThrow(status === 401 ? word : `站点答 ${status}`);
    }
    expect(cells.size).toBe(0);
  });
});

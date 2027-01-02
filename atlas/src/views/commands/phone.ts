// This browser as one of the owner's phones (koine/0.4/A02/T03, design rows 58, 61 and 65): whether it can be told of a question, and is; and GET
// and POST /api/push (deploy/atlas_server/push.py). In the browser is kept which phone it is there, and the address that the site has of it, once the site has
// said so: a browser can have got another one since, and nothing comes to that.

import type { Here, Phones } from '@/board/phones';
import { readStorage, writeStorage } from '@/lib/storage';
import { base64url } from '@shared/command/digest';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/'), API = `${BASE}api/push`, WORKER = `${BASE}push-worker.js`;
const CELL = 'atlas:phone';
function kept(): { id?: string; endpoint?: string } {
  try {
    return (JSON.parse(readStorage(CELL) ?? '{}') as object | null) ?? {};
  } catch {
    return {};
  }
}
export const ownId = (): string | undefined => kept().id;

/** Ask the site, or send it something: how all phones stand then, and the `id` of the one that it was about (null: it is not there). `says`: what a status means there. */
export async function ask(body?: object, says: Readonly<Record<number, string>> = {}): Promise<Phones & { id?: string | null }> {
  // `manual`: an expired login is a redirect of the login proxy to another host.
  const res = await fetch(API, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(30_000), ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
  if (res.status !== 200) throw new Error(res.type === 'opaqueredirect' || res.status === 401 ? '登录过期了' : says[res.status] ?? `站点答 ${res.status}`);
  return (await res.json()) as Phones;
}

const subscribed = async (): Promise<PushSubscription | null | undefined> => (await navigator.serviceWorker.getRegistration(WORKER))?.pushManager.getSubscription();
const isOf = (s: PushSubscription, key: string) => s.options.applicationServerKey !== null && base64url(new Uint8Array(s.options.applicationServerKey)) === key;

export async function look({ key, phones }: Phones): Promise<Here> {
  // iOS alone says whether the site was opened from the home screen, and has no push where it was not.
  if ((navigator as { standalone?: boolean }).standalone === false) return 'home-screen';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'no-push';
  if (Notification.permission === 'denied') return 'denied';
  const { id, endpoint } = kept(), row = phones.find(p => p.id === id);
  if (!id) return 'off';
  const s = Notification.permission === 'granted' ? await subscribed() : undefined;
  return s && s.endpoint === endpoint && row && !row.state && (key === null || isOf(s, key)) ? 'on' : 'lost';
}

const REFUSED = { 400: '这个浏览器用的推送服务不在能发的三家里', 409: '已经登记满 10 台，先去掉一台', 507: '网站的磁盘满了' };
/** Have it told, or told again, which needs a registration that the push service has not seen yet. The browser asks him only at once upon his press. */
export async function open(key: string, again: boolean): Promise<Phones> {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('没有准许通知');
  await navigator.serviceWorker.register(WORKER);
  const { pushManager } = await navigator.serviceWorker.ready, before = await pushManager.getSubscription();
  if (before && (again || !isOf(before, key))) await before.unsubscribe();
  const s = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)) });
  const { endpoint, keys } = s.toJSON(), id = ownId();
  const value = await ask({ phone: { endpoint, p256dh: keys?.p256dh, auth: keys?.auth }, ...(id && { instead: id }) }, REFUSED);
  writeStorage(CELL, JSON.stringify({ id: value.id, endpoint }));
  return value;
}

/** Tell one no more; this browser then has nothing left of it either. */
export async function remove(id: string): Promise<Phones> {
  const value = await ask({ remove: id });
  if (id === ownId()) {
    writeStorage(CELL, null);
    await (await subscribed())?.unsubscribe();
  }
  return value;
}

/** Each time the site is opened: this phone is still one. If it is not, the page 命令 says so (`look`). */
export async function confirm(): Promise<void> {
  const s = await subscribed(), id = ownId();
  if (s && id) await ask({ seen: id, endpoint: s.endpoint });
}

// What the page 命令 says of the owner's phones that are told of a question (koine/0.4/A02/T03; the words are those of
// progress/data/koine-0.4/a02-t03-states.tsv, rows 14 to 17). That a push service has taken a notification does not say that the phone
// showed it.

import type { Said } from './command.ts';

/** A phone as GET /api/push gives it (deploy/atlas_server/push.py), and how the verifier says that it stands. */
export interface PhoneRow {
  id: string;
  service: string;
  /** The address of the site that it was opened from. */
  origin: string;
  opened: string;
  seen: string;
  testing?: true;
  sent?: string;
  failed?: { at: string; why: string };
  state?: 'reopen' | 'refused';
}
/** `key`: of the verifier, by which a phone knows it; null while none asks. */
export interface Phones { key: string | null; phones: PhoneRow[] }

/** How this browser stands: what it lacks, or whether it is told. `lost`: it was, and is no more. */
export type Here = 'home-screen' | 'no-push' | 'denied' | 'off' | 'on' | 'lost';

export const HERE: Readonly<Record<Here, Said>> = {
  'home-screen': { tone: 'wait', word: '要先把网站加到主屏幕，从那里打开，才能打开通知', next: '在 Safari 里点“分享”，再点“添加到主屏幕”。' },
  'no-push': { tone: 'wait', word: '这个浏览器没有推送，打不开通知', next: 'iPhone 要 iOS 16.4 或更新的。' },
  denied: { tone: 'bad', word: '这台手机不许这个网站发通知', next: '到系统设置的“通知”里准许，再回到这一页。' },
  off: { tone: 'wait', word: '这台手机的通知：没有打开' },
  on: { tone: 'good', word: '这台手机的通知：开着' },
  lost: { tone: 'bad', word: '这台要重新打开通知' },
};
/** Where there is something to press, what it says. */
export const OPENS: Readonly<Partial<Record<Here, string>>> = { off: '打开通知', lost: '重新打开通知' };

const WHY: Readonly<Record<string, string>> = { 'a-day': '满 24 小时还没有发出去', 'no-answer': '推送服务连不上，或没有答', unfit: '登记的地址或钥匙不对，去掉以后再打开一次' };

/** What is wrong with one, if anything is. */
export function phoneSaid({ state, failed }: PhoneRow, when: (t: string) => string): Said | undefined {
  if (state) return HERE.lost;
  return failed && { tone: 'bad', word: `通知没有发成：${WHY[failed.why] ?? `推送服务答 ${failed.why}`}`, next: when(failed.at) };
}

/** Of all of them: that the key is wrong, or to how many the last notification went. Each has its own second for the same one. */
export function phonesSaid(phones: readonly PhoneRow[], when: (t: string) => string): Said | undefined {
  if (phones.length > 0 && phones.every(p => p.state === 'refused')) return { tone: 'bad', word: '通知停了：推送的钥匙不对', next: '每台重新打开通知就恢复。' };
  const sent = phones.flatMap(p => p.sent ?? []).sort(), last = sent.at(-1);
  return last === undefined ? undefined : { tone: 'good', word: `通知已经发给 ${sent.filter(t => Date.parse(last) - Date.parse(t) < 60_000).length} 台`, next: `${when(last)}，推送服务收下了；手机显示了没有，它不说。` };
}

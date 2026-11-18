// Calendar-day arithmetic on "YYYY-MM-DD" strings (zone-free: a Day is already a project-zone
// calendar day) and Chinese date labels.

import type { Day, Time } from '@shared/model';
import { PROJECT_TZ, dayOf } from '@/lib/format';

const MS_DAY = 86_400_000;
const noon = (d: Day) => Date.parse(`${d}T12:00:00Z`);

export function addDays(d: Day, n: number): Day {
  return new Date(noon(d) + n * MS_DAY).toISOString().slice(0, 10);
}

/** Whole days from a to b (b − a). */
export function diffDays(a: Day, b: Day): number {
  return Math.round((noon(b) - noon(a)) / MS_DAY);
}

/** Every day from `from` to `to`, inclusive. */
export function dayRange(from: Day, to: Day): Day[] {
  const out: Day[] = [];
  const n = diffDays(from, to);
  for (let i = 0; i <= n; i++) out.push(addDays(from, i));
  return out;
}

/** 0 = Sunday … 6 = Saturday. */
export const weekday = (d: Day) => new Date(noon(d)).getUTCDay();

/** Monday of the week that contains `d` (weeks start on Monday). */
export function weekStart(d: Day): Day {
  return addDays(d, -((weekday(d) + 6) % 7));
}

export const today = (): Day => dayOf(new Date());

export const minDay = (a: Day, b: Day) => (a < b ? a : b);
export const maxDay = (a: Day, b: Day) => (a > b ? a : b);
export const clampDay = (d: Day, lo: Day, hi: Day) => minDay(maxDay(d, lo), hi);

const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/** "11月12日" */
export function md(d: Day): string {
  return `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;
}

/** "11月12日 周四" */
export function mdw(d: Day): string {
  return `${md(d)} ${WEEKDAY[weekday(d)]}`;
}

/** "11-12" (axis ticks). */
export const shortDay = (d: Day) => d.slice(5);

/** "11月5日 – 11月12日" (year added when the range crosses years or is not this year). */
export function rangeLabel(from: Day, to: Day, now: Day = today()): string {
  const y = (d: Day) => (d.slice(0, 4) !== now.slice(0, 4) ? `${d.slice(0, 4)}年` : '');
  if (from === to) return `${y(from)}${mdw(from)}`;
  return `${y(from)}${md(from)} – ${from.slice(0, 4) !== to.slice(0, 4) ? y(to) : ''}${md(to)}`;
}

const hm = new Intl.DateTimeFormat('zh-CN', { timeZone: PROJECT_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** "20:07" in the project time zone. */
export function timeOfDay(t: Time): string {
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? '' : hm.format(d);
}

/** "11月11日 20:07" */
export function dayTime(t: Time): string {
  return `${md(dayOf(t))} ${timeOfDay(t)}`;
}

/** Relative phrase for a day ("今天", "昨天", "3 天前", "11月2日"). */
export function relDay(d: Day, now: Day = today()): string {
  const n = diffDays(d, now);
  if (n === 0) return '今天';
  if (n === 1) return '昨天';
  if (n === -1) return '明天';
  if (n > 1 && n < 7) return `${n} 天前`;
  return md(d);
}

export const fmtInt = (n: number) => n.toLocaleString('zh-CN');

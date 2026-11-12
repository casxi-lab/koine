// Formatting helpers (dates in the project's time zone, compact numbers, Markdown → plain text).

import type { Day, Time } from '@shared/model';

export const PROJECT_TZ = 'America/Los_Angeles';

const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: PROJECT_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('zh-CN', {
  timeZone: PROJECT_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
});

/** Calendar day of a timestamp in America/Los_Angeles ("YYYY-MM-DD"). */
export function dayOf(t: Time | Date): Day {
  return dayFmt.format(typeof t === 'string' ? new Date(t) : t);
}

/** "2026-11-11 20:07" in the project time zone. */
export function formatTime(t?: Time): string {
  if (!t) return '—';
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return t;
  return timeFmt.format(d).replace(/\//g, '-');
}

/** Relative day phrase in Chinese ("今天", "3 天前"), falling back to the date. */
export function relativeDay(day: Day, today: Day = dayOf(new Date())): string {
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`);
  const n = Math.round(ms / 86400000);
  if (Number.isNaN(n)) return day;
  if (n === 0) return '今天';
  if (n === 1) return '昨天';
  if (n > 1 && n < 14) return `${n} 天前`;
  return day;
}

export function shortSha(sha?: string): string {
  return sha ? sha.slice(0, 7) : '';
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Markdown source → short plain text for previews (hover cards, titles). Not a renderer: drops
 * emphasis, link targets, code ticks and `<br>`; keeps the words.
 */
export function mdToPlain(md: string | undefined, max = 0): string {
  if (!md) return '';
  let s = md
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1$2')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/^#+\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (max > 0 && s.length > max) s = `${s.slice(0, max - 1).trimEnd()}…`;
  return s;
}

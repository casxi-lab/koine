// The time axis of the weekly quotas on 会话与用量 (koine/0.4/A01/T03 D4) as shapes and words with their places: the last 2 days
// and the next 7, a lane for each quota. Pure: the page gives the width and the time and draws what comes back, so that the
// places can be looked at and tested without it. A lane is the week it is in as a band, what was used as a line whose upper
// edge is 100 %, where the pace of the last 24 hours leads broken and that of the last 6 dotted, and a bar where the quota is
// given anew. What was not read has no line (15, 16), and the words say so.

import { DAY, HOUR, WEEK, type Course } from '../../shared/usage/forecast.ts';
import { dayOf, PROJECT_TZ } from '../lib/format.ts';
import { about, courseText, lead, sixText, when, type Line, type Room } from './usage.ts';

export interface Plot { now: number; from: number; to: number; width: number; narrow: boolean }
/** On a phone a day less of what was. */
export const plotOf = (now: number, width: number, narrow: boolean): Plot => ({ now, from: now - (narrow ? 1 : 2) * DAY, to: now + WEEK, width, narrow });
export const xOf = ({ from, to, width }: Plot, t: number): number => ((Math.min(to, Math.max(from, t)) - from) / (to - from)) * width;

/**
 * `band`: the week it is in, and what there is to see of the one before; `next`: the next one. `read`: what was used, `area`: under it.
 * `day`, `six`: where the two paces lead. `out`: about here it is used up; `maybe`: only by the pace of the last 6 hours, or of a week that has just begun to be used.
 */
export type Look = 'band' | 'next' | 'area' | 'read' | 'day' | 'six' | 'reset' | 'out' | 'maybe' | 'now';
export interface Mark { look: Look; d: string }
export interface Label { x: number; y: number; text: string; at: 'start' | 'middle' | 'end'; /** Beside another one that matters more. */ soft?: boolean }
export interface Lane { height: number; marks: Mark[]; labels: Label[] }

const px = (v: number): string => String(Math.round(v * 10) / 10);
const box = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${px(x + r)},${px(y)}h${px(w - 2 * r)}a${r},${r} 0 0 1 ${r},${r}v${px(h - 2 * r)}a${r},${r} 0 0 1 ${-r},${r}h${px(2 * r - w)}a${r},${r} 0 0 1 ${-r},${-r}v${px(2 * r - h)}a${r},${r} 0 0 1 ${r},${-r}z`;
/** About how wide a text of 11 px is. */
export const widthOf = (text: string): number => [...text].reduce((n, c) => n + (c > '\u2e7f' ? 11 : 6.4), 0);

/** The places of one quota; the upper edge is 100 %. */
export function laneOf(line: Line, plot: Plot): Lane {
  const { f, reading } = line, { now, from, width, narrow } = plot;
  const top = narrow ? 9 : 13, high = narrow ? 30 : 52, bottom = top + high;
  const x = (t: number) => xOf(plot, t), y = (used: number) => bottom - 1 - (Math.min(100, used) / 100) * (high - 2);
  const marks: Mark[] = [], labels: Label[] = [], lane: Lane = { height: narrow ? 56 : 78, marks, labels };
  const add = (look: Look, d: string) => marks.push({ look, d });
  const bar = (at: number, over = 3) => `M${px(at)},${top - over}V${bottom + over}`;
  const mid = top + high / 2 + 4, here = x(now);
  const say = (text: string, at: number, height: number, side: Label['at'] = 'start', soft = false) => labels.push({ x: at, y: height, text, at: side, ...(soft ? { soft } : {}) });
  /** To the right of a place; where that is too narrow to its left, `low`. */
  const beside = (place: number, height: number, low: number, texts: readonly string[]) => {
    const right = place + 10 + Math.max(...texts.map(widthOf)) <= width;
    texts.forEach((text, i) => say(text, right ? place + 10 : place - 10, (right ? height : low) + 16 * i, right ? 'start' : 'end', i > 0));
  };
  const { state, day, six } = f, { resets } = reading;
  if (state === 'signed-out' || state === 'unread') {
    if (!narrow) say(courseText(f, now), here + 10, mid, 'start', true);
    return lane;
  }

  const end = resets === null ? here : x(resets);
  if (resets !== null) {
    const start = resets - WEEK;
    if (start > from) {
      if (x(start) > 9) add('band', box(0, top, x(start) - 1, high, 4));
      add('reset', bar(x(start)));
    }
    const left = start > from ? x(start) + 1 : 0;
    if (end - left > 10) add('band', box(left, top, end - 1 - left, high, 4));
    // Antigravity's next week begins when it is used, nobody knows when.
    if (line.group === 'claude' && width - end > 14) add('next', box(end + 2.5, top + 0.5, width - end - 3, high - 1, 4));
  }
  for (const run of runsOf(line, from)) {
    const points = run.map(p => `${px(x(p.at))},${px(y(p.used))}`);
    if (points.length > 1) add('area', `M${points.join('L')}V${bottom}H${px(x(run[0].at))}z`);
    add('read', `M${points.join('L')}${points.length > 1 ? '' : 'h0.1'}`);
  }
  const course = (look: 'day' | 'six', { pace, out, end: used }: Course) => {
    const until = out ?? resets;
    if (until === null || (out === undefined && used === undefined) || x(until) - here < 4 || (look === 'six' && pace === 0)) return;
    add(look, `M${px(here + 2)},${px(y(f.used!))}L${px(x(until))},${px(y(out === undefined ? used! : 100))}`);
  };
  if (six) course('six', six);
  if (day) course('day', day);
  if (resets !== null) add('reset', bar(end));
  const used = (look: 'out' | 'maybe', at: number) => add(look, `M${px(x(at) - 5.5)},${top - 8}h11l-5.5,8.5z`);
  if (day?.out !== undefined) used(state === 'new' ? 'maybe' : 'out', day.out);
  if (six?.out !== undefined && state !== 'runs-out') used('maybe', six.out);

  if (narrow) {
    add('now', bar(here));
    const foot = bottom + 14, date = resets === null ? '' : when(resets, now);
    if (resets === null || resets <= now) say('现在', here, foot, 'middle');
    else if (end - here < 70) say(`现在，${date} 重置`, here - 11, foot);
    else {
      say('现在', here, foot, 'middle');
      say(`${date} 重置`, Math.min(end + 11, width), foot, 'end');
    }
    return lane;
  }
  const low = bottom - 7;
  /** For the words about the last 6 hours: beside the upper edge, or under the line where that is near it. */
  const upper = f.used !== undefined && y(f.used) < top + 22 ? top + 28 : top + 12;
  switch (state) {
    case 'plain': {
      if (resets === null) say('重置时间没有读数', here + 10, mid);
      else beside(end, mid, mid, [`${when(resets, now)} 重置`]);
      break;
    }
    case 'gone': {
      const text = courseText(f, now);
      if (resets === null || end - here > widthOf(text) + 20) say(text, here + 10, mid);
      else beside(end, mid, mid, [text]);
      break;
    }
    case 'runs-out': {
      const more = sixText(f, now);
      beside(x(day!.out!), more ? mid - 7 : mid, more ? low - 16 : low, [`${about(day!.out!, now)} 用完`, ...(more ? [more] : [])]);
      break;
    }
    case 'near':
    case 'lasts': {
      const text = lead(day!, now)!, over = y(day!.end!) - 9;
      if (end - here <= widthOf(text) + 24) beside(end, mid, mid, [text]);
      else say(text, end - 9, six || over < top + 11 ? low : over, 'end');
      if (six?.out !== undefined) beside(x(six.out), upper, low, [sixText(f, now)!]);
      break;
    }
    case 'new': {
      const quick = sixText(f, now), slow = day && lead(day, now);
      if (quick) beside(six!.out === undefined ? here : x(six!.out), upper, upper, [quick]);
      if (slow) {
        const text = `近 24 小时：${slow}`, over = day.end === undefined ? 0 : y(day.end) - 6;
        if (day.out !== undefined) beside(x(day.out), low, low, [text]);
        else if (end - here > widthOf(text) + 24) say(text, end - 9, over < top + 24 ? low : over, 'end');
        else beside(end, low, low, [text]);
      }
      if (!quick && !slow) say(courseText(f, now), here + 10, mid);
      break;
    }
    default: say(courseText(f, now), here + 10, mid);
  }
  return lane;
}

/** What was read, hour by hour, in parts: a new one begins after an hour that was not, and where the quota was given anew (2). */
function runsOf({ reading: { hours, at } }: Line, from: number): { at: number; used: number }[][] {
  const runs: { at: number; used: number }[][] = [];
  if (!hours || at === null) return runs;
  let before: number | null = null;
  hours.forEach((used, i) => {
    const t = at - (hours.length - 1 - i) * HOUR;
    if (t > from - HOUR) {
      if (used !== null) {
        if (before === null || Math.round((before - used) * 10) >= 30 || runs.length === 0) runs.push([]);
        runs.at(-1)!.push({ at: t, used });
      }
      before = used;
    }
  });
  return runs;
}

const WEEKDAY = new Intl.DateTimeFormat('zh-CN', { timeZone: PROJECT_TZ, weekday: 'narrow' });
/** The days on the axis: where each begins, and as much of it as is on the axis. The word of today is beside the line of now, not under it. */
export interface AxisDay { begins?: number; middle: number; text: string; today: boolean }
export function daysOf(plot: Plot): AxisDay[] {
  const { now, from, to } = plot, today = dayOf(new Date(now));
  const cuts: number[] = [from];
  // Hour by hour, for a day of the site's time zone may have 23 or 25.
  for (let t = Math.ceil(from / HOUR) * HOUR; t < to; t += HOUR) if (dayOf(new Date(t)) !== dayOf(new Date(t - HOUR))) cuts.push(t);
  return cuts.flatMap((t, i): AxisDay[] => {
    const a = xOf(plot, t), b = xOf(plot, cuts[i + 1] ?? to), day = dayOf(new Date(t));
    const wide = b - a, said = day === today ? '今天' : `${day.slice(5)}${wide < 54 ? '' : ` ${WEEKDAY.format(new Date(t))}`}`;
    const middle = (a + b) / 2, here = xOf(plot, now), clear = widthOf(said) / 2 + 4;
    return [{ ...(i === 0 ? {} : { begins: a }), middle: Math.abs(middle - here) < clear ? here + clear : middle, text: wide < 36 ? '' : said, today: day === today }];
  });
}

/** What a part of the strip of usable accounts says in its width: which they are, how many, or nothing. */
export function roomLabel({ count, short }: Room, all: number, width: number): string {
  const full = count === 0 ? '没有能用的' : count === all ? `${count} 个都能用` : `${count} 个：${short}`;
  return [full, `${count} 个`, String(count), ''].find(text => widthOf(text) + 10 <= width) ?? '';
}

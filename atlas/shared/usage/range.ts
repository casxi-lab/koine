// Which stretch of time the usage is counted of (koine/0.4/A03/T04 D1, D2): the ones that can be chosen, the stretch before each of them, one step
// back and on, and what they are called. The rules and their cases are the frozen list progress/data/koine-0.4/a03-t04-ranges.tsv. Pure:
// the reader's clock is given, and ./tally.ts adds up what is in them.
//
// - Days, weeks, months and the hours one chooses are those of Los Angeles. A day there may have 23 or 25 hours, so nothing here goes from one
//   day to another by 24. An hour that the clocks leave out stands for the next full one, one that they show twice for the first. So where
//   7 天, 30 天 or 近 24 小时 begins with the second of the two, which it does in one hour of a year, a step back comes to a stretch that ends with
//   the first, an hour too early; nothing is done about it.
// - `now` is the reader's clock, `counted` the last moment that the report knows. A stretch that ends later is counted up to that moment, and the one
//   before it up to the same place of its own, so that the two are as long as each other. How far back that is, is told by the
//   stretch as it is meant and not by what of it is over.
// - What comes out are hours of the report, 0 being where it begins: a stretch may begin before that, and may end within an hour.

import { DAY, HOUR } from './forecast.ts';

/** As they are offered. */
export const TIMES = ['today', 'week', 'd7', 'd30', 'month', 'all'] as const;
export type Time = (typeof TIMES)[number] | 'h24';
/**
 * One of `TIMES`; `h24`, which only an older address asks for; a day, `2026-12-24`; or from one hour to another, `2026-12-24T09/2026-12-26T24`,
 * without the second one up to now. Midnight is 24 o'clock where something ends. Each stretch is written in one way alone (`rangeOf`).
 */
export type Range = Time | (string & {});
export const TIME_NAME: Readonly<Record<Time | 'custom', string>> = {
  today: '今天', week: '本周', d7: '7 天', d30: '30 天', month: '本月', all: '全部', h24: '近 24 小时', custom: '自定义',
};

// --- the clocks of Los Angeles ------------------------------------------------------------------

const CLOCKS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
/** What they show at `t`, as the time at which those of Greenwich do: so days and hours can be added to it. */
function shownAt(t: number): number {
  const part = Object.fromEntries(CLOCKS.formatToParts(t).map(p => [p.type, Number(p.value)]));
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second) + (t % 1000);
}
/** When they show that. */
function timeOf(shown: number): number {
  const at = [shown - DAY, shown + DAY].map(t => shown - (shownAt(t) - t)).filter(t => shownAt(t) === shown);
  return at.length > 0 ? Math.min(...at) : timeOf(floor(shown, HOUR) + HOUR);
}
const floor = (t: number, unit: number): number => Math.floor(t / unit) * unit;
const dayText = (shown: number): string => new Date(shown).toISOString().slice(0, 10);
const mondayOf = (day: number): number => day - ((new Date(day).getUTCDay() + 6) % 7) * DAY;
/** The first of the month that is `more` after that of a day. */
const firstOf = (day: number, more = 0): number => Date.UTC(new Date(day).getUTCFullYear(), new Date(day).getUTCMonth() + more, 1);

// --- a stretch as it is written -----------------------------------------------------------------

/** Of this century alone: a year that is still being typed is none. */
const STAMP = /^(20\d\d-\d\d-\d\d)T(\d\d)$/, DATE = /^\d{4}-\d\d-\d\d$/;
function readStamp(stamp: string): number | undefined {
  const [, day, hour] = STAMP.exec(stamp) ?? [], at = Date.parse(`${day}T00:00:00Z`);
  return !Number.isNaN(at) && dayText(at) === day && Number(hour) <= 24 ? at + Number(hour) * HOUR : undefined;
}
const pad = (n: number): string => String(n).padStart(2, '0');
const writeStamp = (shown: number, end = false): string =>
  (end && shown % DAY === 0 ? `${dayText(shown - DAY)}T24` : `${dayText(shown)}T${pad(new Date(shown).getUTCHours())}`);
const between = (from: number, to: number): Range => {
  const [a, b] = [shownAt(from), shownAt(to)];
  return a % DAY === 0 && b === a + DAY ? dayText(a) : `${writeStamp(a)}/${writeStamp(b, true)}`;
};

/** From one hour to another, or up to now. undefined: that is no such time, or it does not begin before it ends. */
export function rangeOf(from: string, to?: string): Range | undefined {
  const [a, b] = [from, to].map(s => (s === undefined ? undefined : readStamp(s)));
  if (a === undefined || (to !== undefined && b === undefined)) return undefined;
  const begin = timeOf(a);
  if (b === undefined) return `${writeStamp(shownAt(begin))}/`;
  return timeOf(b) > begin ? between(begin, timeOf(b)) : undefined;
}
export const dayRange = (day: string): Range | undefined => rangeOf(`${day}T00`, `${day}T24`);
/** Its two ends as they were chosen; undefined of the ones that go with the clock. */
export function endsOf(range: Range): { from: string; to?: string } | undefined {
  if (DATE.test(range)) return { from: `${range}T00`, to: `${range}T24` };
  const [from, to] = range.split('/');
  return to === undefined ? undefined : { from, ...(to ? { to } : {}) };
}

// --- and as it is counted -----------------------------------------------------------------------

/** All in milliseconds since 1970. */
export interface Clock {
  /** Where the report begins. */
  zero: number;
  now: number;
  counted: number;
}
/** What a report says of the time up to which it knows of every request. */
export interface Dated { from: string; at: string; readAt: string | null }
export const countedOf = ({ at, readAt }: Pick<Dated, 'at' | 'readAt'>): number => Math.min(Date.parse(at), readAt === null ? Infinity : Date.parse(readAt));
/** A clock that is behind the report is wrong: then it is as late as that. */
export const clockOf = (report: Dated, now: number): Clock => ({ zero: Date.parse(report.from), now: Math.max(now, countedOf(report)), counted: countedOf(report) });

export interface Chosen {
  time: Time | 'custom';
  from: number;
  /** undefined: it ends now. */
  to?: number;
  /** How far it is counted: to its end, or to the last moment that the report knows. Not after `from`: nothing of it has come yet. */
  until: number;
  /** None of all the time, nor of one that has not begun. */
  before?: Before;
}
/** The stretch before it. Where a month has more days than the one that is chosen, those are in it, and nothing is set against them. */
export interface Before {
  from: number;
  until: number;
  /** Where in it that is which stands against an hour of the chosen one: later or the same for a later one, so that what is between two is counted
   * once. Against the end of what is counted so far stands no less than its own, so that nothing of it is left over. */
  back: (hour: number) => number;
}

/** How far it is to the one before it. */
interface Shift { by: 'hours' | 'days' | 'months'; n: number }
/** The same as times. */
interface Shape { time: Time | 'custom'; from: number; to?: number; shift?: Shift }

function shapeOf(range: Range, { zero, now }: Clock): Shape {
  const day = floor(shownAt(now), DAY), hour = floor(now, HOUR);
  const today: Shape = { time: 'today', from: timeOf(day), shift: { by: 'days', n: 1 } }, last = (time: Time, n: number): Shape => ({ time, from: hour - n * HOUR, shift: { by: 'hours', n } });
  switch (range) {
    case 'today': return today;
    case 'week': return { time: 'week', from: timeOf(mondayOf(day)), shift: { by: 'days', n: 7 } };
    case 'month': return { time: 'month', from: timeOf(firstOf(day)), shift: { by: 'months', n: 1 } };
    case 'h24': return last('h24', 24);
    case 'd7': return last('d7', 168);
    case 'd30': return last('d30', 720);
  }
  const ends = endsOf(range);
  if (!ends) return { time: 'all', from: zero };
  const a = readStamp(ends.from)!, from = timeOf(a);
  // Up to now is up to the end of the hour that is not over, so that the one before it ends where this one begins.
  if (ends.to === undefined) return { time: 'custom', from, ...(from <= hour ? { shift: { by: 'hours', n: (hour - from) / HOUR + 1 } } : {}) };
  const b = readStamp(ends.to)!, to = timeOf(b);
  if (a === day && b === day + DAY) return today;
  const shift: Shift = a % DAY !== 0 || b % DAY !== 0 ? { by: 'hours', n: (to - from) / HOUR } : a === firstOf(a) && b === firstOf(a, 1) ? { by: 'months', n: 1 } : { by: 'days', n: (b - a) / DAY };
  return { time: 'custom', from, to, shift };
}
/** Where one of its ends is, a stretch further on or back. */
function moved(t: number, { by, n }: Shift, on: 1 | -1): number {
  if (by === 'hours') return t + on * n * HOUR;
  const shown = shownAt(t);
  return timeOf(by === 'days' ? shown + on * n * DAY : firstOf(shown, on));
}

export function chosenOf(range: Range, clock: Clock): Chosen {
  const { time, from, to, shift } = shapeOf(range, clock), until = Math.min(to ?? Infinity, clock.counted), hourOf = (t: number) => (t - clock.zero) / HOUR;
  const chosen: Chosen = { time, from: hourOf(from), ...(to === undefined ? {} : { to: hourOf(to) }), until: hourOf(until) };
  if (!shift) return chosen;
  // A month goes back day for day: against a day that the one before it does not have stands its end.
  const first = shownAt(from), back = (t: number): number => {
    if (shift.by !== 'months') return moved(t, shift, -1);
    const shown = firstOf(first, -1) + (shownAt(t) - first);
    return shown < first ? timeOf(shown) : from;
  };
  const over = until === to, end = hourOf(over ? from : Math.max(back(from), back(until)));
  return {
    ...chosen,
    before: {
      from: hourOf(back(from)), until: end,
      // The end of the first of two such hours goes back to where that one began: what is over of it would stand against nothing.
      back(hour) { const at = hourOf(back(Math.round(clock.zero + hour * HOUR))); return !over && hour >= chosen.until ? Math.max(at, Math.ceil(end)) : at; },
    },
  };
}

/** Which of the times someone chose. The date of today is counted as 今天 (`chosenOf`), but it has two ends that were written, or are being written
 * now, and means the same day tomorrow. */
export const pickedOf = (range: Range): Time | 'custom' => (endsOf(range) ? 'custom' : (range as Time));
/** The same stretch with its ends written, up to now where it goes on: what one begins with who wants to write them. */
export const customOf = (range: Range, clock: Clock): Range => (endsOf(range) ? range : `${writeStamp(shownAt(shapeOf(range, clock).from))}/`);
/** An end for one that goes on up to now: that of the hour that is not over. */
export const endOf = ({ now }: Clock): string => writeStamp(shownAt(floor(now, HOUR) + HOUR), true);

// --- one step back and on -----------------------------------------------------------------------

export interface Stepped {
  range: Range;
  /** What ends now, and was stepped back from: with the present one is at that again. */
  was?: Range;
}
/** Those that are named by how long they are. */
const LAST: Readonly<Record<number, Time>> = { 24: 'h24', 168: 'd7', 720: 'd30' };
/** undefined: there is no earlier one of which the report has anything, or no later one. `was`: that of the step before, if there was one. */
export function stepOf(range: Range, on: 1 | -1, clock: Clock, was?: Range): Stepped | undefined {
  const { time, from, to, shift: own } = shapeOf(range, clock), hour = floor(clock.now, HOUR);
  if (!own) return undefined;
  // What was stepped back from some hours goes on by hours, though at midnight it looks like whole days.
  const shift: Shift = to !== undefined && was !== undefined && shapeOf(was, clock).shift?.by === 'hours' ? { by: 'hours', n: (to - from) / HOUR } : own;
  if (on < 0) return from <= clock.zero ? undefined : { range: between(moved(from, shift, -1), from), ...withWas(to !== undefined ? was : time === 'custom' ? range : time) };
  if (to === undefined || to > clock.now) return undefined;
  const [begin, end] = [from, to].map(t => moved(t, shift, 1));
  if (shift.by === 'hours' ? end < hour : end <= clock.now) return { range: between(begin, end), ...withWas(was) };
  const shown = shownAt(begin), named = shift.by === 'months' ? 'month' : shift.by === 'hours' ? LAST[shift.n] : shift.n === 1 ? 'today' : shift.n === 7 && shown === mondayOf(shown) ? 'week' : undefined;
  return { range: was ?? named ?? between(begin, end) };
}
const withWas = (was: Range | undefined) => (was === undefined ? {} : { was });

// --- in words -----------------------------------------------------------------------------------

/** 12-24, and with its year where that is not this one. */
const dateOf = (shown: number, now: number): string => dayText(shown).slice(dayText(shown).slice(0, 4) === dayText(now).slice(0, 4) ? 5 : 0);
const clockText = (shown: number): string => new Date(shown).toISOString().slice(11, 16);
/** What the clocks show at its two ends, in two parts. */
function partsOf(a: number, b: number | undefined, now: number): [string, string] {
  const date = dateOf(a, now), at = `${date} ${clockText(a)}`;
  if (b === undefined) return [a % DAY === 0 ? date : at, '至现在'];
  if (a % DAY === 0 && b % DAY === 0) {
    if (b === a + DAY) return [`${date} 周${'日一二三四五六'[new Date(a).getUTCDay()]}`, '全天'];
    if (a === firstOf(a) && b === firstOf(a, 1)) return [`${dayText(a).slice(0, 4) === dayText(now).slice(0, 4) ? '' : `${dayText(a).slice(0, 4)} 年 `}${new Date(a).getUTCMonth() + 1} 月`, '整月'];
    return [date, `至 ${dateOf(b - DAY, now)}`];
  }
  const [day, hour] = b % DAY === 0 ? [b - DAY, '24:00'] : [floor(b, DAY), clockText(b)];
  return [at, `至 ${day === floor(a, DAY) ? '' : `${dateOf(day, now)} `}${hour}`];
}
/** 12-22 10:00 至现在; 12-24 周四; 12-20 至 12-24; 11 月. `lines`: the same in two, for where there is little room. */
export function wordsOf(range: Range, clock: Clock): { text: string; lines: [string, string] } {
  const { from, to } = shapeOf(range, clock), begin = shownAt(from);
  // The date of today is counted up to now, and is written as every other day.
  const lines = partsOf(begin, DATE.test(range) ? begin + DAY : to === undefined ? undefined : shownAt(to), shownAt(clock.now));
  return { text: joined(lines), lines };
}
const joined = ([a, b]: [string, string]): string => (b === '全天' || b === '整月' ? a : `${a} ${b}`);
/** The same of two hours of the report: 12-27 00:00 至 08:03. */
export function stretchText({ from, until }: { from: number; until: number }, clock: Clock): string {
  const [a, b] = [from, until].map(h => shownAt(Math.round(clock.zero + h * HOUR)));
  return joined(partsOf(a, b, shownAt(clock.now)));
}

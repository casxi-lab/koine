// What a reading of a weekly quota says of the rest of its week (koine/0.4/A01/T03 D4): the state it is in, when it is used
// up at the pace of the last 24 hours and of the last 6, which accounts have room left and until when, and what comes in
// the next days. The rules and their cases are the frozen list progress/data/koine-0.4/a01-t03-quota.tsv, by whose numbers
// the comments go. Pure, of numbers and times alone: the time is given, and the words are the page's. All times are
// milliseconds since 1970, all shares percent of the week's quota.

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;
/** A reading older than this says nothing of now (15), as the collector has it too. */
const OLD = 15 * 60_000;
/** From here on the quota is as good as used up, from there it is getting short (9). */
const GONE = 98, NEAR = 80;
/** In how many of the last 24 hours it has to be used before a pace is worth the name (14). */
const ENOUGH = 12;
/** How many of the last 6 hours have to be read (3). */
const READ = 3;
/** Points by which a reading falls when the quota was given anew; less is a reading that wavers (2). */
const DROP = 3;
const QUARTER = 15 * 60_000;

export type Why = 'expired' | 'signed-out' | 'closed' | 'unreadable' | 'old' | 'none';

/** A reading of one week's quota, as the collector reports it (deploy/README.md, Collector). */
export interface Reading {
  /** What is used; null: not known now. */
  used: number | null;
  resets: number | null;
  /** When that was read. */
  at: number | null;
  /** What was used 48, 47, … 0 hours before `at`, null where that is not known. Not there at all: the collector is older and does not say. */
  hours?: readonly (number | null)[] | null;
  why?: Why | null;
  /** The last reading before it could not be read any more. */
  last?: Past | null;
}
export interface Past { used: number; at: number }

/** The first of these that holds, in this order (7). `plain`: what an older collector says, of which nothing is worked out (28). */
export type State = 'signed-out' | 'unread' | 'reset' | 'plain' | 'unused' | 'gone' | 'new' | 'runs-out' | 'near' | 'lasts';

/** Where a pace leads (5): to the end of the quota before it is given anew, or to so much at that time. */
export interface Course {
  /** Points an hour. */
  pace: number;
  /** To the quarter of an hour. */
  out?: number;
  /** Absent where it runs out, and where nothing says when the week ends. */
  end?: number;
}

export interface Forecast {
  state: State;
  /** Absent of `signed-out`, `unread` and `reset`: what was used before the quota was given anew is not what is used now, and stands in `last`. */
  used?: number;
  /** When that was read; of `reset` the reading before it. */
  at?: number;
  /** Absent also once that time is past. */
  resets?: number;
  /** How much of the week is over (10). */
  even?: number;
  why?: Why;
  last?: Past;
  /** At the pace of the last 24 hours. */
  day?: Course;
  /** At that of the last 6: only where it leads elsewhere (6), and of a `new` week wherever it is known. Its pace is 0 when nothing was used in them. */
  six?: Course;
  /** In how many of the last 24 hours it was used (4), and how many of them are known. */
  busy?: number;
  known?: number;
  /** How many of the last 6 are known. */
  known6?: number;
}

/** What a reading says at `now`. */
export function forecast(reading: Reading, now: number): Forecast {
  const { used, at, resets, hours, why } = reading;
  if (why === 'signed-out') return { state: 'signed-out', why, ...lastOf(reading.last) };
  if (used === null || at === null) return { state: 'unread', why: why ?? 'none', ...lastOf(reading.last) };
  if (now - at > OLD) return { state: 'unread', why: 'old', last: { used, at } };
  const read = { used, at };
  if (resets !== null && resets <= now) return { state: 'reset', at, last: read };
  const week = { ...read, ...(resets === null ? {} : { resets, even: Math.min(100, Math.max(0, (1 - (resets - now) / WEEK) * 100)) }) };
  if (!hours) return { state: 'plain', ...week };
  if (used === 0 && resets === null) return { state: 'unused', ...week };
  if (used >= GONE) return { state: 'gone', ...week };

  const rises = risesOf(hours);
  const day = rises.slice(-24).filter(r => r !== null), six = rises.slice(-6).filter(r => r !== null);
  const paceOf = (of: readonly number[]) => of.reduce((a, b) => a + b, 0) / of.length;
  const busy = day.filter(r => r > 0).length;
  const now24 = day.length > 0 ? paceOf(day) : undefined, now6 = six.length >= READ ? paceOf(six) : undefined;
  const course = (pace: number): Course => courseOf(pace, used, at, resets);
  const isNew = busy < ENOUGH;
  const known = {
    ...week, busy, known: day.length, known6: six.length, ...(now24 === undefined ? {} : { day: course(now24) }),
    ...(now6 !== undefined && (isNew || (now24 !== undefined && farApart(endOf(now24, used, at), endOf(now6, used, at), resets, now))) ? { six: course(now6) } : {}),
  };
  return { state: isNew ? 'new' : known.day?.out !== undefined ? 'runs-out' : used >= NEAR ? 'near' : 'lasts', ...known };
}

const lastOf = (last: Past | null | undefined) => (last ? { last } : {});

/**
 * How much each of the 48 hours used, null where one of its ends is not known (1, 2). Only what goes beyond the highest
 * reading since the quota was given counts, so one that wavers adds nothing up. It reckons in tenths, as the readings are.
 */
export function risesOf(hours: readonly (number | null)[]): (number | null)[] {
  let last: number | null = null, top = 0;
  return hours.map((h, i) => {
    if (h === null) return null;
    const tenths = Math.round(h * 10), anew = last === null || last - tenths >= DROP * 10;
    const rise = anew ? 0 : Math.max(0, tenths - top);
    [last, top] = [tenths, anew ? tenths : Math.max(top, tenths)];
    return i > 0 && hours[i - 1] !== null ? rise / 10 : null;
  }).slice(1);
}

const endOf = (pace: number, used: number, at: number): number => (pace > 0 ? at + ((100 - used) / pace) * HOUR : Infinity);

function courseOf(pace: number, used: number, at: number, resets: number | null): Course {
  const out = endOf(pace, used, at), until = resets ?? Infinity;
  if (out < until) {
    const nearest = Math.round(out / QUARTER) * QUARTER;
    return { pace, out: nearest < until ? nearest : Math.floor(out / QUARTER) * QUARTER };
  }
  return { pace, ...(resets === null ? {} : { end: used + (pace * (resets - at)) / HOUR }) };
}

/** Whether both are worth a word (6): at least 3 hours between them, and a quarter of what is left until the later one. */
export function farApart(a: number, b: number, resets: number | null, now: number): boolean {
  const [first, later] = a < b ? [a, b] : [b, a];
  if (first >= (resets ?? Infinity)) return false;
  return later === Infinity || (later - first >= 3 * HOUR && later - first >= (later - now) / 4);
}

/** Whether something is left of an account's week at `t` (11): of a `new` one nobody can say how long, and it counts. */
export function hasRoom(f: Forecast, t: number): boolean {
  if (f.state === 'signed-out' || f.state === 'unread') return false;
  if (f.resets !== undefined && t >= f.resets) return true;
  return f.state !== 'gone' && !(f.state === 'runs-out' && t >= f.day!.out!);
}

/** From `from` until `to` these have room left, by their places in the list. */
export interface Span { from: number; to: number; who: number[] }
export function spansOf(list: readonly Forecast[], now: number, until: number): Span[] {
  const cuts = [now, ...comingOf(list).map(c => c.at).filter(t => t > now && t < until), until];
  const spans: Span[] = [];
  cuts.slice(0, -1).forEach((from, i) => {
    const who = list.flatMap((f, n) => (hasRoom(f, from) ? [n] : [])), last = spans.at(-1);
    if (last && last.who.join() === who.join()) last.to = cuts[i + 1];
    else spans.push({ from, to: cuts[i + 1], who });
  });
  return spans;
}

/** What happens to them next, the first first: a week's quota is given anew, or used up before that. Of a `new` one the latter is not said. */
export interface Coming { at: number; who: number; what: 'out' | 'reset' }
export function comingOf(list: readonly Forecast[]): Coming[] {
  return list.flatMap((f, who): Coming[] => [
    ...(f.state === 'runs-out' ? [{ at: f.day!.out!, who, what: 'out' as const }] : []),
    ...(f.resets !== undefined ? [{ at: f.resets, who, what: 'reset' as const }] : []),
  ]).sort((a, b) => a.at - b.at || a.who - b.who);
}

/** What is known of a week's quota at `t`: read by then, or worked out at the pace of the last 24 hours; `unsaid`: not worked out. */
export type Known = { what: 'read' | 'course'; used: number } | { what: 'unread' | 'unsaid' | 'next' };
export function usedAt({ hours }: Reading, f: Forecast, t: number, now: number): Known {
  if (f.at === undefined) return { what: 'unread' };
  if (t <= f.at) {
    if (!hours) return { what: 'unsaid' };
    const used = hours[hours.length - 1 - Math.ceil((f.at - t) / HOUR)] ?? null;
    return used === null ? { what: 'unread' } : { what: 'read', used };
  }
  if (f.used === undefined) return { what: 'unread' };
  if (t <= now) return { what: 'read', used: f.used };
  if (f.resets !== undefined && t >= f.resets) return { what: 'next' };
  if (!f.day) return { what: 'unsaid' };
  return { what: 'course', used: Math.min(100, f.used + (f.day.pace * (t - f.at)) / HOUR) };
}

/** Antigravity's other window, of 5 hours: how it stands, without a course (8, 9). */
export type Five = 'unused' | 'reset' | 'near' | 'lasts';
export function fiveOf(used: number, resets: number | null, now: number): Five {
  if (used === 0 && resets === null) return 'unused';
  return resets !== null && resets <= now ? 'reset' : used >= NEAR ? 'near' : 'lasts';
}

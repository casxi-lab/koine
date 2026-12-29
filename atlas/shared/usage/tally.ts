// How much the sessions of the tasks and of the projects have used (koine/0.4/A03/T03): the report of the Mac's tally
// (deploy/README.md, Collector; its fields are listed in progress/data/koine-0.4/a03-t03-upload-fields.tsv, and what its second form has
// besides in a03-t04-upload-fields.tsv), filtered by time, project, account and kind of session and added up, in one of three units. Pure, of
// the report alone: which hours a stretch of time has is ./range.ts, and the words are the page's (src/board/usage-page.ts), so that another
// reader can use the same figures.
//
// - Costs are whole ten-thousandths of a dollar, and are added as such; only what comes out is divided.
// - The report counts its hours from `from`, the beginning of a day in Los Angeles. A day there may have 23 or 25 of them, so
//   which day an hour is of is asked of the calendar and never worked out by 24.
// - A share of an account's week is its cost by what a percent of its week is worth (`perPercent`). Of an account for which
//   that is not known there is no such figure: it is named, and is not in the sum.
// - Before a project opened its first session for a task, its tasks were done in the project's own session. What that one used
//   until then (`before`) is of both, so the shares of the two kinds of session leave it out. A project without such a
//   session has no such part, and neither have the sessions that found a project.
// - What a task used in each phase of its batches has no times (`steps`): it is of the whole task, or of an account's part of it.
// - What a task takes is told by the tasks that the report has from their beginning (`headOf`), and by no others.
// - The stretch before the one that is chosen is set against it cell by cell (`setAgainst`): what was used in it is put on the hours of the chosen
//   one, so that every sum here is one of it too. Of the hour in which it ends it has the same part as is over of the one that is counted now,
//   for the report has no less than hours. Where the report does not reach back there is no figure, which is not 0.

import { HOUR } from './forecast.ts';
import { countedOf, type Before } from './range.ts';

/** The forms of a report that are known here; the server's are VERSIONS of deploy/atlas_server/usage.py. */
export const VERSIONS: readonly number[] = [1, 2];

/** Of the main session, and of the agents it sent out. */
export type Pair = [main: number, agents: number];
/** By kind of token. */
export type Kinds = [input: number, output: number, cacheWrite: number, cacheRead: number];

export interface UsageSession {
  account: string;
  project: string;
  /** null: a session of the project. */
  task: string | null;
  work: 'main' | 'proof' | 'research';
  stage: string | null;
  /** Its title does not say whose it is; the Mac's own list does. */
  listed: boolean;
  first: string;
  last: string;
  /** The most the main session has had before it in one request. */
  context: number;
  requests: Pair;
  tokens: [Kinds, Kinds];
  cost: [Kinds, Kinds];
  models: [model: string, main: number, agents: number][];
  hours: [hour: number, main: number, agents: number, mainOutput: number, agentsOutput: number][];
  steps: [batch: number, phase: string, main: number, agents: number, mainOutput: number, agentsOutput: number][] | null;
}
/** A session of Antigravity: its `tokens` and `cost` have no cache write. `group`: of its models, 0 of Gemini, 1 the others. */
export interface AntigravitySession extends Omit<UsageSession, 'work' | 'tokens' | 'cost' | 'hours' | 'steps'> {
  work: 'main' | 'review' | 'other';
  tokens: [AntigravityKinds, AntigravityKinds];
  cost: [AntigravityKinds, AntigravityKinds];
  hours: [hour: number, group: number, main: number, agents: number, mainOutput: number, agentsOutput: number][];
  steps: [batch: number, phase: string, group: number, main: number, agents: number, mainOutput: number, agentsOutput: number][] | null;
}
export type AntigravityKinds = [input: number, output: number, cacheRead: number];
export interface AntigravityUsage {
  /** `perPercent` by group. */
  accounts: { name: string; perPercent: [gemini: number | null, others: number | null] }[];
  sessions: AntigravitySession[];
  others: { sessions: number; cost: number };
  models: { model: string; price: 'official' | 'none'; requests: number }[];
}
/** What a report of either form has. */
interface Common {
  /** When it was worked out. */
  at: string;
  from: string;
  /** The last request in the Mac's database, and when that last read the accounts. */
  upTo: string | null;
  readAt: string | null;
  ledgerAt: string | null;
  accounts: { name: string; perPercent: number | null }[];
  sessions: UsageSession[];
  /** `first`: when the first of its own sessions was opened; null where it has none, and only a review of it was found. `active` in minutes. */
  tasks: { task: string; first: string | null; started: string | null; batched: boolean | null; active: number }[];
  projects: { project: string; firstTask: string | null; active: number }[];
  others: { sessions: number; cost: number };
  models: { model: string; price: 'official' | 'library' | 'none'; requests: number }[];
}
/** `antigravity`: the tokens that came out of all of it, whosever they are; null where the database has none. */
export interface ReportV1 extends Common { v: 1; antigravity: number | null }
/** `antigravity`: null where the config of the Mac's program names no account of it. Nothing of it is in the sums here yet. */
export interface ReportV2 extends Common { v: 2; antigravity: AntigravityUsage | null }
export type UsageReport = ReportV1 | ReportV2;

/** What a session used in a part of its time. */
export interface Used { session: UsageSession; cost: Pair; output: Pair }
/** An hour of a session. */
export interface Entry extends Used {
  hour: number;
  day: string;
  /** Of a project's session, when that project had none for a task yet. */
  before: boolean;
}
/** A phase of a batch, the batch 0 before the first one was opened. */
export interface Step extends Used { batch: number; phase: string }
export interface Tally {
  report: UsageReport;
  from: number;
  /** The hour from which on a project's own session is no longer `before`, of each project that has had one for a task. */
  opened: ReadonlyMap<string, number>;
  /** The last moment up to which it knows of every request. */
  counted: number;
  /** The day of each hour from `from` to the one of `counted`, which is not over. */
  dayAt: readonly string[];
  days: readonly string[];
  entries: readonly Entry[];
}

const CALENDAR = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });

export function tallyOf(report: UsageReport): Tally {
  const from = Date.parse(report.from), hourOf = (t: string) => (Date.parse(t) - from) / HOUR, counted = countedOf(report);
  // A request may be a little later than `counted`: its hour is there too.
  const length = Math.max(1, Math.ceil((counted - from) / HOUR), ...report.sessions.map(s => (s.hours.at(-1)?.[0] ?? 0) + 1));
  const dayAt = Array.from({ length }, (_, hour) => CALENDAR.format(from + hour * HOUR));
  // The hour in which the first one was opened counts as before it.
  const opened = new Map(report.projects.flatMap(p => (p.firstTask === null ? [] : [[p.project, Math.ceil(hourOf(p.firstTask))] as const])));
  return {
    report, from, opened, counted, dayAt, days: [...new Set(dayAt)],
    entries: report.sessions.flatMap(session => session.hours.map(([hour, main, agents, mainOutput, agentsOutput]): Entry => ({
      session, hour, day: dayAt[hour], before: session.task === null && session.work !== 'research' && hour < (opened.get(session.project) ?? 0),
      cost: [main, agents], output: [mainOutput, agentsOutput],
    }))),
  };
}

/** What the sessions of a task used in each phase of its batches; nothing of those that the report has none of. */
export const stepsOf = (sessions: readonly UsageSession[]): Step[] => sessions.flatMap(session =>
  (session.steps ?? []).map(([batch, phase, main, agents, mainOutput, agentsOutput]): Step => ({ session, batch, phase, cost: [main, agents], output: [mainOutput, agentsOutput] })));

// --- what is counted ----------------------------------------------------------------------------

/** Some hours, `to` excluded. */
export interface Span { from: number; to: number }
/** Both kinds of session, or one of them. */
export type Source = 'all' | 'main' | 'agents';
/** Those hours, of these projects and these accounts: of all where none is named. A span may begin before the report and end after it. */
export interface Filter extends Partial<Span> { projects?: readonly string[]; accounts?: readonly string[]; source?: Source }

export function pick({ entries }: Tally, { from = 0, to = Infinity, projects = [], accounts = [], source = 'all' }: Filter): Entry[] {
  const among = (list: readonly string[], x: string) => list.length === 0 || list.includes(x);
  return sideOf(entries.filter(({ hour, session: s }) => hour >= from && hour < to && among(projects, s.project) && among(accounts, s.account)), source);
}
/** Of each what the one kind used, without those of which that is nothing. */
export function sideOf<E extends Used>(entries: E[], source: Source): E[] {
  if (source === 'all') return entries;
  const side = ([main, agents]: Pair): Pair => (source === 'main' ? [main, 0] : [0, agents]);
  return entries.flatMap(e => { const cost = side(e.cost), output = side(e.output); return cost.some(Boolean) || output.some(Boolean) ? [{ ...e, cost, output }] : []; });
}

// --- and added up -------------------------------------------------------------------------------

/** The cost of its main sessions and of their agents, then the output of both, of each account, in whole numbers. */
export type Sum = Map<string, [number, number, number, number]>;

export function sumOf(entries: Iterable<Used>): Sum {
  const sum: Sum = new Map();
  for (const e of entries) add(sum, e);
  return sum;
}
/** A sum for each key; what has none is left out. */
export function sumBy<E extends Used, K>(entries: Iterable<E>, keyOf: (e: E) => K | undefined): Map<K, Sum> {
  const sums = new Map<K, Sum>();
  for (const e of entries) {
    const key = keyOf(e);
    if (key === undefined) continue;
    let sum = sums.get(key);
    if (!sum) sums.set(key, (sum = new Map()));
    add(sum, e);
  }
  return sums;
}
function add(sum: Sum, { session: { account }, cost, output }: Used): void {
  let own = sum.get(account);
  if (!own) sum.set(account, (own = [0, 0, 0, 0]));
  own[0] += cost[0];
  own[1] += cost[1];
  own[2] += output[0];
  own[3] += output[1];
}

/** `cost`: dollars by the price list; `week`: percent of the week of one account, more than 100 of several; `output`: tokens. */
export type Unit = 'cost' | 'week' | 'output';
export interface Amount {
  main: number;
  agents: number;
  total: number;
  /** The accounts whose part is not in it, for nothing says how much of their week it is. */
  unread: string[];
}

export const dollars = (cost: number): number => cost / 10_000;
/** What a percent of the week of an account is worth, in dollars. */
export function worthOf({ report }: Tally, account: string): number | undefined {
  const worth = report.accounts.find(a => a.name === account)?.perPercent;
  return worth ? worth : undefined;
}

/** A sum in a unit; undefined where nothing was used, which is not the same as 0. */
export function amountOf(tally: Tally, sum: Sum | undefined, unit: Unit): Amount | undefined {
  if (!sum || sum.size === 0) return undefined;
  const both: Pair = [0, 0], unread: string[] = [];
  if (unit === 'week') {
    for (const [account, [main, agents]] of sum) {
      const worth = worthOf(tally, account);
      if (worth === undefined) unread.push(account);
      else [main, agents].forEach((cost, i) => (both[i] += dollars(cost) / worth));
    }
  } else {
    const at = unit === 'cost' ? 0 : 2;
    for (const own of sum.values()) for (const i of [0, 1]) both[i] += own[at + i];
    if (unit === 'cost') for (const i of [0, 1]) both[i] = dollars(both[i]);
  }
  return { main: both[0], agents: both[1], total: both[0] + both[1], unread: unread.sort() };
}

// --- what the page asks -------------------------------------------------------------------------

export const isTask = ({ session }: Entry): boolean => session.task !== null;

export interface Totals {
  all?: Amount;
  tasks?: Amount;
  /** Of the projects' own sessions, and what of it was used `before` (above), by which projects, and what after it. */
  leads?: Amount;
  before?: Amount;
  later?: Amount;
  mixed: string[];
  /** The kinds of which something was used, but how much of the unit cannot be said: of the projects' own sessions, what was not `before`. */
  mute: ('tasks' | 'leads')[];
  /** The tasks' part of what can be told apart, 0 to 1; undefined where nothing can, or where one of the two is mute. */
  share?: number;
  /** How many tasks, and how many sessions of how many projects. */
  count: { tasks: number; sessions: number; projects: number };
}
export function totalsOf(tally: Tally, entries: readonly Entry[], unit: Unit): Totals {
  const of = (test: (e: Entry) => boolean) => amountOf(tally, sumOf(entries.filter(test)), unit);
  const own = entries.filter(e => !isTask(e)), early = own.filter(e => e.before);
  const tasks = of(isTask), leads = of(e => !isTask(e)), before = of(e => e.before);
  const later = of(e => !isTask(e) && !e.before), apart = (tasks?.total ?? 0) + (later?.total ?? 0);
  const mute = ([['tasks', tasks], ['leads', later]] as const).flatMap(([kind, a]) => (unit !== 'output' && a?.total === 0 ? [kind] : []));
  return {
    all: of(() => true), tasks, leads, before, later, mixed: [...new Set(early.map(e => e.session.project))], mute,
    ...(apart > 0 && mute.length === 0 ? { share: (tasks?.total ?? 0) / apart } : {}),
    count: { tasks: new Set(entries.flatMap(e => e.session.task ?? [])).size, sessions: new Set(own.map(e => e.session)).size, projects: new Set(own.map(e => e.session.project)).size },
  };
}

/** A part of a column of one kind of session: what a project used, and how much of it `before`. */
export interface Part { project: string; amount: Amount; before: number }
/** A day, or an hour of one. */
export interface Day extends Cell { tasks: Part[]; leads: Part[] }
/** What every project used in each cell, in the order of `projects`. */
export function daysOf(tally: Tally, entries: readonly Entry[], cells: readonly Cell[], unit: Unit, projects: readonly string[]): Day[] {
  const at = placesOf(cells), keyOf = (e: Entry) => (at.has(e.hour) ? `${at.get(e.hour)} ${isTask(e)} ${e.session.project}` : undefined);
  const sums = sumBy(entries, keyOf), early = sumBy(entries, e => (e.before ? keyOf(e) : undefined));
  const parts = (cell: number, task: boolean) => projects.flatMap((project): Part[] => {
    const key = `${cell} ${task} ${project}`, amount = amountOf(tally, sums.get(key), unit);
    return amount ? [{ project, amount, before: amountOf(tally, early.get(key), unit)?.total ?? 0 }] : [];
  });
  return cells.map((cell, i) => ({ ...cell, tasks: parts(i, true), leads: parts(i, false) }));
}

/** What each project or each account used, of both kinds of session. */
export interface Share { key: string; all?: Amount; tasks?: Amount; leads?: Amount }
export function sharesOf(tally: Tally, entries: readonly Entry[], unit: Unit, by: 'project' | 'account', keys: readonly string[]): Share[] {
  const of = (test: (e: Entry) => boolean) => sumBy(entries, e => (test(e) ? e.session[by] : undefined));
  const all = of(() => true), tasks = of(isTask), leads = of(e => !isTask(e));
  return keys.map(key => ({ key, all: amountOf(tally, all.get(key), unit), tasks: amountOf(tally, tasks.get(key), unit), leads: amountOf(tally, leads.get(key), unit) }));
}

/** What belongs to no task and to no project: of all that was used, 0 to 1. */
export function strayOf({ report, entries }: Tally): { sessions: number; cost: number; share: number; /** More than a hundredth. */ much: boolean } {
  const { sessions, cost } = report.others, all = cost + entries.reduce((n, e) => n + e.cost[0] + e.cost[1], 0);
  return { sessions, cost: dollars(cost), share: all > 0 ? cost / all : 0, much: cost * 100 > all };
}

/** The projects' own sessions or a task's, put together. */
export interface Detail {
  /** By their first request. */
  sessions: UsageSession[];
  entries: Entry[];
  accounts: string[];
  first: string;
  last: string;
  requests: Pair;
  tokens: Kinds;
  /** In dollars. */
  cost: Kinds;
  /** In dollars, the dearest first. */
  models: { model: string; cost: number }[];
  context: number;
}
export function detailOf({ entries }: Tally, sessions: readonly UsageSession[]): Detail {
  const own = new Set(sessions), kinds = (of: 'tokens' | 'cost') => [0, 1, 2, 3].map(k => sessions.reduce((n, s) => n + s[of][0][k] + s[of][1][k], 0));
  const models = new Map<string, number>();
  for (const s of sessions) for (const [model, main, agents] of s.models) models.set(model, (models.get(model) ?? 0) + main + agents);
  const by = [...sessions].sort((a, b) => (a.first < b.first ? -1 : a.first > b.first ? 1 : 0));
  return {
    sessions: by, entries: entries.filter(e => own.has(e.session)), accounts: [...new Set(sessions.map(s => s.account))].sort(),
    first: by[0].first, last: sessions.reduce((t, s) => (s.last > t ? s.last : t), by[0].last),
    requests: [0, 1].map(i => sessions.reduce((n, s) => n + s.requests[i], 0)) as Pair,
    tokens: kinds('tokens') as Kinds, cost: kinds('cost').map(dollars) as Kinds,
    models: [...models].map(([model, cost]) => ({ model, cost: dollars(cost) })).sort((a, b) => b.cost - a.cost),
    context: Math.max(...sessions.map(s => s.context)),
  };
}

/** A column of a chart along the time. */
export interface Cell extends Span { day: string }
/** Each hour of a span its own cell, or the days they are of, of which the first and the last may not be whole; of the hours that the report has. */
export function cellsIn({ dayAt }: Tally, span: Span, by: 'hour' | 'day'): Cell[] {
  // An index below 0 would count from the end.
  const from = Math.max(0, span.from), to = Math.min(dayAt.length, Math.ceil(span.to));
  if (from >= to) return [];
  if (by === 'hour') return Array.from({ length: to - from }, (_, i) => ({ from: from + i, to: from + i + 1, day: dayAt[from + i] }));
  return [...new Set(dayAt.slice(from, to))].map(day => ({ from: Math.max(from, dayAt.indexOf(day)), to: Math.min(to, dayAt.lastIndexOf(day) + 1), day }));
}
/** The hours from the first to the last of `entries`, or their whole days. */
export function cellsOf(tally: Tally, entries: readonly Entry[], by: 'hour' | 'day'): Cell[] {
  const { dayAt } = tally, hours = entries.map(e => e.hour), from = Math.min(...hours), last = Math.max(...hours);
  return cellsIn(tally, by === 'hour' ? { from, to: last + 1 } : { from: dayAt.indexOf(dayAt[from]), to: dayAt.lastIndexOf(dayAt[last]) + 1 }, by);
}
/** In which cell each hour is. */
const placesOf = (cells: readonly Span[]): Map<number, number> => new Map(cells.flatMap((c, i) => Array.from({ length: Math.max(0, c.to - c.from) }, (_, h) => [c.from + h, i] as const)));
/** What was used in each cell. */
export function courseOf(tally: Tally, entries: readonly Entry[], cells: readonly Cell[], unit: Unit): (Amount | undefined)[] {
  const at = placesOf(cells), sums = sumBy(entries, e => at.get(e.hour));
  return cells.map((_, i) => amountOf(tally, sums.get(i), unit));
}

// --- the stretch before it -----------------------------------------------------------------------

/** What was used in the stretch before the chosen one, by the same filter; `source` and the lists as in `Filter`. */
export function pickBefore(tally: Tally, filter: Omit<Filter, 'from' | 'to'>, { from, until }: Before): Entry[] {
  // Rounded only when all is added: a part of whole ten-thousandths is not one.
  const last = Math.floor(until), part = until - last, of = ([main, agents]: Pair): Pair => [main * part, agents * part];
  return pick(tally, { ...filter, from, to: Math.ceil(until) }).map(e => (part > 0 && e.hour === last ? { ...e, cost: of(e.cost), output: of(e.output) } : e));
}
/** The hours that stand against a cell. Nothing can be said of them where the report has not all of them; `none`: there are none, for the month has no such day, or the day no such hour. */
export type Facing = { from: number; until: number } | 'unread' | 'none';
export interface Against {
  /** Each on the first hour of the cell that it stands against: whatever adds up by cell adds these up. */
  entries: Entry[];
  /** Against no cell: of the days that a month has more than the one after it. */
  over: Entry[];
  cells: Facing[];
}
export function setAgainst(entries: readonly Entry[], { until, back }: Before, cells: readonly Cell[]): Against {
  const spans = cells.map(c => ({ from: back(c.from), to: back(c.to) })), at = placesOf(spans), found: Against = {
    entries: [], over: [],
    cells: spans.map(({ from, to }): Facing => (to <= from ? 'none' : from < 0 || from >= until ? 'unread' : { from, until: Math.min(to, until) })),
  };
  for (const e of entries) {
    const cell = cells[at.get(e.hour) ?? -1];
    if (cell) found.entries.push({ ...e, hour: cell.from, day: cell.day });
    else found.over.push(e);
  }
  return found;
}

/** What a project's own sessions used in each cell, and what of it `before`. */
export interface Lane { project: string; all: Amount; early?: Amount; cells: (Amount | undefined)[]; before: (Amount | undefined)[] }
/** Of the projects whose own sessions are among `entries`, in the order of `projects`. */
export function lanesOf(tally: Tally, entries: readonly Entry[], cells: readonly Cell[], unit: Unit, projects: readonly string[]): Lane[] {
  return projects.flatMap((project): Lane[] => {
    const own = entries.filter(e => !isTask(e) && e.session.project === project), before = own.filter(e => e.before), all = amountOf(tally, sumOf(own), unit);
    return all ? [{ project, all, early: amountOf(tally, sumOf(before), unit), cells: courseOf(tally, own, cells, unit), before: courseOf(tally, before, cells, unit) }] : [];
  });
}

/**
 * Whether the report has a task from its beginning. `lead`: it was begun in the project's session, before it had one of its own; `cut`: its
 * own began before the report does. `whole`: neither, and it is known when it was begun. Of one without a session of its own nothing is said.
 */
export interface Head { lead: boolean; cut: boolean; whole: boolean }
export function headOf({ from }: Tally, { first, started }: Pick<UsageReport['tasks'][number], 'first' | 'started'>): Head {
  if (first === null) return { lead: false, cut: false, whole: false };
  const at = Date.parse(first), lead = started !== null && Date.parse(started) < at, cut = at < from;
  return { lead, cut, whole: started !== null && !lead && !cut };
}

/** The middle one, of an even number the mean of the two in the middle; undefined of none. */
export function medianOf(values: readonly number[]): number | undefined {
  const by = [...values].sort((a, b) => a - b), at = by.length / 2;
  return by.length === 0 ? undefined : (by[Math.ceil(at) - 1] + by[Math.floor(at)]) / 2;
}

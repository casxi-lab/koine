// What 用量统计 (/usage, koine/0.4/A03/T03 D2) says of the usage: every sentence of the page, its filters as the address has them, and the
// rows of its table, which are the figures of shared/usage/tally.ts beside what the site knows of each task. What a task used by batch and
// phase, and what one takes, is ./usage-steps.ts, the projects' own sessions along the time ./usage-leads.ts. What a task is
// called, how it stands and at which batch it is come from the functions of the board (./columns.ts, ./live-atlas.ts), and an account's name from the
// topic `sessions`; none of it is in the report. Pure; the time is given.
//
// What is not known is said, and is never 0: a report that no longer comes, an account whose week cannot be told, a model without a
// price, a task whose batches the ledger does not have.

import { ACTIVE_PROJECTS, PROJECT } from '../../shared/config.ts';
import { currentBatch } from '../../shared/ledger/next.ts';
import type { EntityId, Md, Work } from '../../shared/model.ts';
import { HOUR } from '../../shared/usage/forecast.ts';
import {
  amountOf, detailOf, dollars, headOf, pick, sharesOf, strayOf, sumBy, sumOf, worthOf, type Amount, type Cell, type Day, type Detail, type Entry, type Filter, type Head, type Range, type Tally, type Totals, type Unit, type UsageReport, type UsageSession,
} from '../../shared/usage/tally.ts';
import type { Atlas } from '../data/atlas.ts';
import type { UsageState } from '../data/usage.ts';
import { dayOf, formatTime, plainTitle } from '../lib/format.ts';
import { numberOf } from './board.ts';
import { COLUMNS, columnsOf, type Column } from './columns.ts';
import { closingRecord } from './gate.ts';
import { liveAtlas } from './live-atlas.ts';
import { planOf } from './plan.ts';
import { accountName, type SessionsTopic } from './sessions.ts';
import { inProgress, type BoardLive } from './steps.ts';

// --- words --------------------------------------------------------------------------------------

/** 12-24 08:05 */
export const time = (t: string | number): string => formatTime(typeof t === 'number' ? new Date(t).toISOString() : t).slice(5);
const clock = (t: string): string => time(t).slice(-5);
const today = (now: number): string => dayOf(new Date(now));
const dayBefore = (day: string): string => new Date(Date.parse(day) - 86_400_000).toISOString().slice(0, 10);
/** 今天, 昨天, 12-24 */
export const dayText = (day: string, now: number): string => (day === today(now) ? '今天' : day === dayBefore(today(now)) ? '昨天' : day.slice(5));
/** A space after a word that ends in a figure or a Latin letter, before a Chinese one: `12-24 用得最多`. */
export const led = (text: string): string => (/[0-9A-Za-z]$/.test(text) ? `${text} ` : text);
export const projectText = (project: string): string => PROJECT[project]?.label ?? project;

export const whole = (v: number): string => Math.round(v).toLocaleString('en-US');
const short = (v: number): string => (v < 9.95 ? v.toFixed(1) : whole(v));
/** 567 万输出 token, 812 输出 token. */
const tokens = (v: number): string => `${led(valueText(v, 'output'))}输出 token`;
/** How many accounts a percent of 100 or more comes to: 1, 2.3. */
const weeks = (percent: number): string => String(Number((percent / 100).toFixed(1)));

export const UNIT: Readonly<Record<Unit, { word: string; title: string; column: string }>> = {
  cost: { word: '金额', title: '照官方 API 价折算的金额，不是实付', column: '折算金额' },
  week: { word: '占周额度', title: '约占一个号一周额度的百分之几', column: '约占一个号一周' },
  output: { word: '输出 token', title: '输出的 token 数', column: '输出 token' },
};

/** $2,345; 约 12%, 约 2.3 个号; 567 万. */
export function valueText(v: number, unit: Unit): string {
  if (unit === 'output') return v >= 1e8 ? `${(v / 1e8).toFixed(2)} 亿` : v >= 1e4 ? `${v < 1e5 ? (v / 1e4).toFixed(1) : whole(v / 1e4)} 万` : whole(v);
  if (v === 0) return unit === 'cost' ? '$0' : '0%';
  if (unit === 'week') return v < 0.05 ? '不到 0.1%' : v >= 99.5 ? `约 ${weeks(v)} 个号` : `约 ${short(v)}%`;
  return v < 0.05 ? '不到 $0.1' : `$${short(v)}`;
}
/** Of what was used: nothing, or something without a price or without a percent of a week. */
export function amountText(a: Amount | undefined, unit: Unit): string {
  if (!a) return '没有';
  if (a.total > 0 || unit === 'output') return valueText(a.total, unit);
  return a.unread.length > 0 ? '没有读数' : '没有折算';
}
/** 37%; a part that is not all, or not nothing, is not rounded to that. undefined: there is nothing to have a part of. */
export function shareText(part: number, all: number): string | undefined {
  if (!(all > 0)) return undefined;
  const r = part / all;
  return r > 0.995 && r < 1 ? '99% 以上' : r > 0 && r < 0.005 ? '不到 1%' : `${Math.round(r * 100)}%`;
}
/** 占 37%, 占不到 1%. */
export const takes = (part: number, all: number): string => `占${(shareText(part, all) ?? '—').replace(/^(?=\d)/, ' ')}`;
/** 约合 2.3 个号各用满一周. */
export const weeksText = (percent: number): string => (percent >= 99.5 ? `约合 ${weeks(percent)} 个号${weeks(percent) === '1' ? '' : '各'}用满一周` : `约占一个号一周额度的 ${percent < 0.05 ? '0.1% 不到' : `${short(percent)}%`}`);

/** `账号 3 · north-2` by the number, as every page has it. */
export type NameOf = (account: string) => string;
export function namesOf(live: BoardLive): NameOf {
  const topic = live.topics.sessions as SessionsTopic | undefined;
  const names = new Map(topic && topic.state !== 'unknown' ? topic.accounts.map(a => [a.name, accountName(a)]) : []);
  return account => names.get(account) ?? account;
}
/** What a figure leaves out: 不含账号 3 · north-2. */
export const withoutText = (a: Amount | undefined, nameOf: NameOf): string | undefined => (a && a.unread.length > 0 && a.total > 0 ? `不含${a.unread.map(nameOf).join('、')}` : undefined);

/** ，不含账号 3 of several amounts. */
export function withoutOf(amounts: readonly Amount[], nameOf: NameOf): string {
  const unread = [...new Set(amounts.flatMap(a => a.unread))].sort();
  return unread.length > 0 && amounts.some(a => a.total > 0) ? `，不含${unread.map(nameOf).join('、')}` : '';
}


/** claude-opus-5-6-fast → Opus 5.6 fast */
export function modelText(model: string): string {
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,3}))?(?:-\d{8})?(?:-([a-z]+))?$/.exec(model);
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ''}${m[4] ? ` ${m[4]}` : ''}` : model === 'other' ? '别的模型' : model;
}

// --- the filters, as the address has them -------------------------------------------------------

export const STATES = ['all', 'done', 'open'] as const;
export type StateFilter = (typeof STATES)[number];
export const STATE_FILTER: Readonly<Record<StateFilter, string>> = { all: '全部', done: '做完', open: '没做完' };
export const SORTS = ['name', 'project', 'state', 'account', 'amount', 'agents', 'batches', 'hours'] as const;
export type SortKey = (typeof SORTS)[number];
/** Words go up first, numbers down. */
const UP: readonly SortKey[] = ['name', 'project', 'state', 'account'];
export const COLUMN: Readonly<Record<SortKey, string>> = { name: '任务', project: '项目', state: '状态', account: '账号', amount: '', agents: '其中子代理占', batches: '批数', hours: '活动小时' };
export const columnText = (key: SortKey, unit: Unit): string => COLUMN[key] || UNIT[unit].column;

export interface View extends Filter {
  unit: Unit;
  state: StateFilter;
  sort: { key: SortKey; desc: boolean };
  by: 'project' | 'account';
  /** The columns of the projects' own sessions; undefined: not chosen (`stepOf`). */
  step?: 'hour' | 'day';
  /** The task whose figures are open. */
  task?: EntityId;
}
const DEFAULT: View = { range: 'all', unit: 'cost', state: 'all', sort: { key: 'amount', desc: true }, by: 'project' };
/** The names in the address. A day stands there as its date, an account as its number. */
const PARAM = { range: 'time', project: 'project', account: 'account', unit: 'unit', state: 'state', sort: 'sort', by: 'by', step: 'step', task: 'task' } as const;
const numberIn = (account: string): string => account.replace(/^账号 /, '');

const one = <T extends string>(list: readonly T[], value: string | null): T | undefined => list.find(x => x === value);
/** What an address asks for; what is not known here counts as not chosen. `known`: whether there is such a task. */
export function viewOf(params: URLSearchParams, tally: Tally, known: (task: EntityId) => boolean): View {
  const get = (key: keyof typeof PARAM) => params.get(PARAM[key]);
  const range = get('range'), sort = get('sort') ?? '', key = one(SORTS, sort.replace(/^-/, '')), task = get('task');
  const step = one(['hour', 'day'], get('step')), project = one(projectsOf(tally), get('project')), account = tally.report.accounts.find(a => numberIn(a.name) === get('account'))?.name;
  return {
    range: range !== null && (range === 'h24' || range === 'd7' || tally.days.includes(range)) ? range : 'all',
    ...(project ? { project } : {}), ...(account ? { account } : {}),
    unit: one(['week', 'output'], get('unit')) ?? DEFAULT.unit, state: one(STATES, get('state')) ?? DEFAULT.state,
    sort: key ? { key, desc: sort.startsWith('-') } : DEFAULT.sort, by: one(['account'], get('by')) ?? DEFAULT.by,
    ...(step ? { step } : {}), ...(task && known(task) ? { task } : {}),
  };
}
/** The address with some of it changed; what is as it is without an address is left out of it, and what is not the page's own stays. */
export function withView(params: URLSearchParams, change: Partial<View>): URLSearchParams {
  const next = new URLSearchParams(params), text = (key: keyof View, v: Partial<View>): string | undefined =>
    (key === 'sort' ? v.sort && `${v.sort.desc ? '-' : ''}${v.sort.key}` : key === 'account' ? v.account && numberIn(v.account) : (v[key] as string | undefined));
  for (const key of Object.keys(change) as (keyof View)[]) {
    const value = text(key, change);
    if (value === undefined || value === text(key, DEFAULT)) next.delete(PARAM[key]);
    else next.set(PARAM[key], value);
  }
  return next;
}
/** The order after a click on a column's head. */
export const sortedBy = ({ key, desc }: View['sort'], next: SortKey): View['sort'] => (key === next ? { key, desc: !desc } : { key: next, desc: !UP.includes(next) });

/** The projects that can be chosen, in the site's order: those in progress and those of the report. */
export const projectsOf = ({ report }: Tally): string[] => [...ACTIVE_PROJECTS, ...report.projects.map(p => p.project).filter(p => !ACTIVE_PROJECTS.includes(p)).sort()];
export const accountsOf = ({ report }: Tally): string[] => report.accounts.map(a => a.name).sort();

/** The times that can be chosen: the last 7 days one by one, and an earlier one while it is chosen, which the chart of the days leads to. */
export function rangesOf({ days }: Tally, chosen: Range, now: number): { value: Range; label: string }[] {
  const last = days.slice(-7).reverse();
  return [
    { value: 'all', label: '全部' }, { value: 'h24', label: '近 24 小时' }, { value: 'd7', label: '近 7 天' },
    ...[...last, ...(days.includes(chosen) && !last.includes(chosen) ? [chosen] : [])].map(day => ({ value: day, label: dayText(day, now) })),
  ];
}
/** 从 12-21 起; 近 7 天; 今天到 08:05 为止. */
export function rangeText({ days, report }: Tally, range: Range, now: number): string {
  if (range === 'all') return `从 ${days[0].slice(5)} 起`;
  if (range === 'h24') return '近 24 小时';
  if (range === 'd7') return '近 7 天';
  return range === days.at(-1) ? `${led(dayText(range, now))}到 ${clock(report.at)} 为止` : dayText(range, now);
}
export const whose = ({ project, account }: Filter, nameOf: NameOf): string => [project && projectText(project), account && nameOf(account)].flatMap(x => (x ? [`${x}，`] : [])).join('');

// --- the whole, and by day ----------------------------------------------------------------------

/** Before a project had a session for a task of its own, in words. */
const MIXED = '开出第一个任务会话之前，任务也在项目会话里做';
const several = (projects: readonly string[]): string => (projects.length > 3 ? `${projects.length} 个项目在` : `${projects.map(projectText).join('、')} 在`);

/** What there is to say of all that is chosen: how much, by which kind of session, the day and the project with the most. */
export function leadText(tally: Tally, view: View, totals: Totals, days: readonly Day[], nameOf: NameOf, now: number): string {
  const { unit } = view, { all, tasks, leads, before, later, mixed, mute, share } = totals, of = led(`${whose(view, nameOf)}${rangeText(tally, view.range, now)}`);
  if (!all) return `${of}没有用量。`;
  if (all.total === 0 && unit !== 'output') {
    return all.unread.length > 0 ? `${of}有用量，说不出占周额度多少：${all.unread.map(nameOf).join('、')} 没有折合的数。` : `${of}有用量，但没有折算：用到的模型没有价。`;
  }
  const said = [unit === 'week' ? `${of}一共${weeksText(all.total)}` : `${of}一共 ${unit === 'output' ? tokens(all.total) : valueText(all.total, unit)}`];
  const kinds = mute.length > 0 ? mute.map(k => (k === 'tasks' ? `任务会话${amountText(tasks, unit)}` : `项目会话${leads!.total > 0 ? '后来的一段' : ''}${amountText(later, unit)}`)).join('，')
    // Where both have put out nothing, there is nothing to have a share of.
    : !tasks ? '都是项目会话' : share === undefined ? '' : !later ? '都是任务会话' : `任务会话${takes(share, 1)}，项目会话${takes(1 - share, 1)}`;
  if (!leads || !before || before.total === 0) said.push(...(kinds ? [kinds] : []));
  else {
    const early = `${several(mixed)}${MIXED}，两种分不开`;
    said.push(share === undefined ? `${kinds && `${kinds}；`}${early}` : `${early}；不算那一段（${valueText(before.total, unit)}，项目会话里${takes(before.total, leads.total)}），${kinds}`);
  }
  // The first of 24 hours are a part of a day.
  const day = view.range === 'all' || view.range === 'd7' ? mostOf(days, dayTotal) : undefined;
  const project = view.project ? undefined : mostOf(sharesOf(tally, pick(tally, view), unit, 'project', projectsOf(tally)), s => s.all?.total ?? 0);
  const most = [
    ...(day ? [`${led(dayText(day.day, now))}用得最多，${takes(dayTotal(day), all.total)}`] : []),
    ...(project ? [`项目里 ${projectText(project.key)} 最多，${takes(project.all!.total, all.total)}`] : []),
  ];
  if (most.length > 0) said.push(most.join('；'));
  const without = withoutText(all, nameOf);
  if (without) said.push(`${without}，它没有折合的数`);
  return `${said.join('。')}。`;
}
/** The one with the most, where more than one has any. */
export function mostOf<T>(list: readonly T[], of: (x: T) => number): T | undefined {
  const used = list.filter(x => of(x) > 0);
  return used.length > 1 ? used.reduce((a, b) => (of(b) > of(a) ? b : a)) : undefined;
}

/** The first four cells under it: the word, the figure, and what it is made of; the fifth is `takenTile` of ./usage-steps.ts. */
export interface Tile { key: string; word: string; value: string; note: string }
export function tilesOf(tally: Tally, entries: readonly Entry[], { unit }: View, totals: Totals, nameOf: NameOf): Tile[] {
  const { all, tasks, leads, share, count, before } = totals, week = amountOf(tally, sumOf(entries), 'week'), without = withoutText(week, nameOf);
  const weeks = !week ? '' : week.total === 0 ? (week.unread.length > 0 ? '占周额度多少没有读数' : '') : unit === 'week' ? '一个号用满一周是 100%' : weeksText(week.total);
  /** Of both kinds, where there are both and they can be told apart. */
  const part = (of: number) => (share === undefined || !tasks || !leads ? '' : `，${takes(of, 1)}${before && before.total > 0 ? '（分不开的一段不算）' : ''}`);
  const agents = (a: Amount | undefined) => a && shareText(a.agents, a.total);
  const each = [agents(tasks) && `任务会话里 ${agents(tasks)}`, agents(leads) && `项目会话里 ${agents(leads)}`].filter(Boolean);
  return [
    { key: 'all', word: '一共', value: amountText(all, unit), note: [weeks, without].filter(Boolean).join('，') },
    { key: 'tasks', word: '任务会话', value: amountText(tasks, unit), note: tasks ? `${count.tasks} 个任务${part(share ?? 0)}` : '没有用量' },
    { key: 'leads', word: '项目会话', value: amountText(leads, unit), note: leads ? `${count.projects} 个项目，开过 ${count.sessions} 个会话${part(1 - (share ?? 0))}` : '没有用量' },
    { key: 'agents', word: '其中子代理占', value: agents(all) ?? '—', note: each.length > 0 ? each.join('，') : !all ? '没有用量' : unit === 'output' ? '没有输出' : amountText(all, unit) },
  ];
}
export const KINDS = [['tasks', '任务会话'], ['leads', '项目会话']] as const;
export type Kind = (typeof KINDS)[number][0];
export const kindTotal = (day: Day, kind: Kind): number => day[kind].reduce((n, p) => n + p.amount.total, 0);
/** What the parts of one kind come to, as words: of one day, or of several. */
export function kindText(days: readonly Day[], kind: Kind, unit: Unit): string {
  const amounts = days.flatMap(d => d[kind].map(p => p.amount)), of = (key: 'main' | 'agents' | 'total') => amounts.reduce((n, a) => n + a[key], 0);
  return amountText(amounts.length > 0 ? { main: of('main'), agents: of('agents'), total: of('total'), unread: amounts.flatMap(a => a.unread) } : undefined, unit);
}
const dayTotal = (day: Day): number => kindTotal(day, 'tasks') + kindTotal(day, 'leads');

/** What there is to know before reading the two charts. */
export function daysNote(tally: Tally, { range }: View, days: readonly Day[]): string {
  const { report, dayAt } = tally, [first, last] = [days[0]?.day, days.at(-1)?.day], said = ['两张图用同一把尺，颜色是项目'];
  const skipped = dayAt.length - 24 - dayAt.indexOf(first);
  if (range === 'h24' && skipped > 0) said.push(`${first.slice(5)} 从 ${clock(new Date(tally.from + (dayAt.length - 24) * HOUR).toISOString())} 算起`);
  if (last === tally.days.at(-1)) said.push(`${last?.slice(5)} 只到 ${clock(report.at)}`);
  if (days.some(d => d.leads.some(p => p.before > 0))) said.push(`画淡的一段：这个项目${MIXED}`);
  return `${said.join('；')}。`;
}

/** What a column of a chart, or a row of its table, says. */
export interface Line { key: string; label: string; value: string; project?: string; tone?: 'main' | 'agents' }
export interface Reading { title: string; lines: Line[] }
export const EARLY = '其中还没有任务会话时';
/** What of one kind of session on a day was used while its project had none for a task yet; undefined where nothing was. */
export function earlyText(day: Day, kind: Kind, unit: Unit): string | undefined {
  const early = day[kind].reduce((n, p) => n + p.before, 0);
  return early > 0 ? valueText(early, unit) : undefined;
}
export function readDay(tally: Tally, day: Day, kind: Kind, unit: Unit): Reading {
  const parts = day[kind], early = earlyText(day, kind, unit), word = KINDS.find(([k]) => k === kind)![1];
  return {
    title: `${day.day.slice(5)}，${word}${day.day === tally.days.at(-1) ? `，到 ${clock(tally.report.at)} 为止` : ''}`,
    lines: [
      { key: 'all', label: '合计', value: kindText([day], kind, unit) },
      ...parts.map((p): Line => ({ key: p.project, label: projectText(p.project), value: amountText(p.amount, unit), project: p.project })),
      ...(early ? [{ key: 'before', label: EARLY, value: early }] : []),
    ],
  };
}
/** The same as one sentence, for a screen reader. */
export const spoken = ({ title, lines }: Reading): string => `${title}：${lines.map(l => `${l.label} ${l.value}`).join('；')}`;

// --- the tasks ----------------------------------------------------------------------------------

/**
 * How a task stands, by its column on the board; one that stands in none by its state in the ledger, else in the bundle.
 * `late`: the ledger has it as not begun, and it has had a batch; `fresh`: only its session was opened.
 */
export type Standing = 'yours' | 'active' | 'blocked' | 'late' | 'fresh' | 'done' | 'cancelled' | 'unknown';
export const STANDING: Readonly<Record<Standing, string>> = {
  yours: '等你', active: '在做', blocked: '阻塞', late: '仍写没开工', fresh: '刚开始', done: '做完', cancelled: '已取消', unknown: '没有查到',
};
const ORDER = Object.keys(STANDING);
const BY_COLUMN: Readonly<Partial<Record<Column, Standing>>> = { yours: 'yours', active: 'active', blocked: 'blocked', done: 'done' };
const BY_WORK: Readonly<Partial<Record<Work, Standing>>> = { 'IN PROGRESS': 'active', BLOCKED: 'blocked', COMPLETE: 'done', CANCELLED: 'cancelled' };

export interface TaskFacts {
  title: Md;
  number: string;
  standing: Standing;
  /** The last one that was opened. */
  batches: number;
  /** Whether the ledger has a batch of it, as the site reads it now; the report may have read it before that one was opened. */
  opened?: boolean;
  /** When the record that closed it was merged. */
  closedAt?: string;
}
export type FactOf = (id: EntityId) => TaskFacts;
/** What the site knows of the tasks. */
export function factsOf(atlas: Atlas, live: BoardLive, now: number): FactOf {
  const at = liveAtlas(atlas, live), tasks = live.projection?.groups.main.tasks ?? {};
  const column = new Map(columnsOf(atlas, live, now).flatMap(lane => COLUMNS.flatMap(c => lane.columns[c].map(card => [card.task, c] as const))));
  return id => {
    const [project, stage] = id.split('/'), x = Object.hasOwn(tasks, id) ? tasks[id] : undefined, t = at.getAs(id, 'task');
    const batches = currentBatch(planOf(atlas, project, stage), id, x?.batch) ?? 0;
    // A task may be newer than the bundle.
    const work: Work | undefined = t?.work ?? (x && (x.closed ? 'COMPLETE' : inProgress(x) ? 'IN PROGRESS' : 'PLANNED'));
    const standing = BY_COLUMN[column.get(id) ?? 'start'] ?? (work ? BY_WORK[work] ?? (batches > 0 ? 'late' : 'fresh') : 'unknown');
    const closedAt = closingRecord(atlas, id)?.addedAt;
    return { title: t?.title ?? id, number: numberOf(atlas, project, id), standing, batches, ...(x?.batch ? { opened: true } : {}), ...(closedAt ? { closedAt } : {}) };
  };
}

export interface Row extends TaskFacts {
  task: EntityId;
  project: string;
  /** Of the whole task, as are its batches and its hours. */
  accounts: string[];
  amount: Amount;
  /** Minutes. */
  active: number;
  head: Head;
}
/** The tasks with something used in what is chosen, by the table's order; `state` is not looked at. */
export function rowsOf(tally: Tally, entries: readonly Entry[], { unit, sort }: View, factOf: FactOf): Row[] {
  const known = new Map(tally.report.tasks.map(t => [t.task, t])), projects = projectsOf(tally), accounts = new Map<string, Set<string>>();
  for (const { task, account } of tally.report.sessions) if (task) accounts.set(task, (accounts.get(task) ?? new Set()).add(account));
  const rows = [...sumBy(entries, e => e.session.task ?? undefined)].map(([task, sum]): Row => ({
    ...factOf(task), task, project: task.split('/')[0], accounts: [...accounts.get(task)!].sort(),
    amount: amountOf(tally, sum, unit)!, active: known.get(task)?.active ?? 0, head: headIn(tally, known.get(task)),
  }));
  const share = ({ amount: a }: Row) => (a.total > 0 ? a.agents / a.total : -1), text = (a: string, b: string) => a.localeCompare(b, 'zh');
  const by: Record<SortKey, (a: Row, b: Row) => number> = {
    name: (a, b) => text(a.title, b.title), project: (a, b) => projects.indexOf(a.project) - projects.indexOf(b.project),
    state: (a, b) => ORDER.indexOf(a.standing) - ORDER.indexOf(b.standing), account: (a, b) => text(a.accounts.join(), b.accounts.join()),
    amount: (a, b) => a.amount.total - b.amount.total, agents: (a, b) => share(a) - share(b), batches: (a, b) => a.batches - b.batches, hours: (a, b) => a.active - b.active,
  };
  return rows.sort((a, b) => (sort.desc ? -1 : 1) * by[sort.key](a, b) || b.amount.total - a.amount.total || (a.task < b.task ? -1 : 1));
}
export const headIn = (tally: Tally, task: UsageReport['tasks'][number] | undefined): Head => (task ? headOf(tally, task) : { lead: false, cut: false, whole: false });
export const HALF = '从半路算起';
/** Whether something of it was used that is not among its figures. */
export const isHalf = ({ lead, cut }: Head): boolean => lead || cut;
export const inState = (rows: readonly Row[], state: StateFilter): Row[] => rows.filter(r => state === 'all' || (r.standing === 'done') === (state === 'done'));
export const hoursText = (minutes: number): string => (minutes / 60).toFixed(1);

/** What is above the table: which one has the most, and how much of all the first ten have. */
export function tableText(tally: Tally, rows: readonly Row[], view: View, nameOf: NameOf, now: number): string {
  if (rows.length === 0) {
    if (view.project && !tally.report.sessions.some(s => s.project === view.project && s.task)) return `${projectText(view.project)} 还没有任务会话。`;
    return `${whose(view, nameOf)}${led(rangeText(tally, view.range, now))}没有${view.state === 'done' ? '做完的' : view.state === 'open' ? '没做完的' : ''}任务的用量。`;
  }
  const by = [...rows].sort((a, b) => b.amount.total - a.amount.total), all = by.reduce((n, r) => n + r.amount.total, 0);
  if (rows.length === 1 || all === 0) return '';
  const ten = rows.length >= 20 ? `；最多的 10 个占了 ${shareText(by.slice(0, 10).reduce((n, r) => n + r.amount.total, 0), all)}` : '';
  return `最多的是“${plainTitle(by[0].title)}”，${amountText(by[0].amount, view.unit)}${ten}。`;
}
/** What is below it: how its columns are counted, and the states that need a word. */
export function tableNotes(tally: Tally, rows: readonly Row[], { range, account, unit }: View): string[] {
  const has = (s: Standing) => rows.some(r => r.standing === s), [half, lead, cut] = [isHalf, (h: Head) => h.lead, (h: Head) => h.cut].map(of => rows.filter(r => of(r.head)).length);
  const kinds = [lead > 0 && `${lead} 个先在项目会话里做了一段，那一段算在项目会话里`, cut > 0 && `${cut} 个的会话开在 ${time(tally.from)} 以前，那以前的没有算`];
  return [
    ...(half > 0 ? [`“${HALF}”的 ${half} 个：${kinds.filter(Boolean).join('；')}。`] : []),
    '活动小时：一个任务各会话的请求按时刻排，隔 10 分钟以上的空当按 10 分钟算。',
    ...(range !== 'all' || account ? ['批数与活动小时是整个任务的，不随时间与账号变。'] : []),
    ...(unit === 'week' ? ['100% 是一个号一周的全部额度。'] : []),
    ...(has('late') ? ['“仍写没开工”：已经做过一批，台账里的状态还是没开工。'] : []),
    ...(has('fresh') ? ['“刚开始”：会话已经开了，台账里还没写开工。'] : []),
    ...(has('unknown') ? ['“没有查到”：计划与台账里都没有这个编号。'] : []),
  ];
}

// --- one task -----------------------------------------------------------------------------------

/** Its figures, of the whole task whatever is chosen; undefined where no session of its own was found. */
export function taskDetail(tally: Tally, task: EntityId): Detail | undefined {
  const own = tally.report.sessions.filter(s => s.task === task);
  return own.length > 0 ? detailOf(tally, own) : undefined;
}
/** Why there is nothing of it: it was closed before the report begins, or no session was found. */
export function nothingText({ report }: Tally, atlas: Atlas, task: EntityId): string {
  const closed = closingRecord(atlas, task)?.addedAt, from = time(report.from).slice(0, 5);
  return closed && Date.parse(closed) < Date.parse(report.from) ? `它在 ${dayOf(closed)} 关闭，这份数从 ${from} 起，不含它。` : `从 ${from} 起，没有查到做这个任务的会话。`;
}
export function detailText(tally: Tally, task: EntityId, { entries, first, last }: Detail): string {
  const cost = amountOf(tally, sumOf(entries), 'cost'), agents = cost && shareText(cost.agents, cost.total);
  const minutes = tally.report.tasks.find(t => t.task === task)?.active ?? 0;
  return `${time(first)} 至 ${time(last)}，活动 ${hoursText(minutes)} 小时。${agents ? `子代理用掉 ${agents}。` : ''}`;
}
/** Why its figures are not all of it, where they are not. */
export function headText(tally: Tally, task: EntityId): string {
  const { lead, cut } = headIn(tally, tally.report.tasks.find(t => t.task === task));
  return [lead && '开工早于它自己的第一个会话：先在项目会话里做了一段，那一段算在项目会话里。', cut && `它的会话开在 ${time(tally.from)} 以前，那以前的没有算。`].filter(Boolean).join('');
}
/** The four cells of a task: in every unit, and the requests. */
export function detailTiles(tally: Tally, d: Detail, nameOf: NameOf): Tile[] {
  const sum = sumOf(d.entries), of = (unit: Unit) => amountText(amountOf(tally, sum, unit), unit);
  return [
    { key: 'cost', word: '折算金额', value: of('cost'), note: '' },
    { key: 'week', word: '占一个号一周', value: of('week'), note: withoutText(amountOf(tally, sum, 'week'), nameOf) ?? '' },
    { key: 'output', word: '输出 token', value: of('output'), note: '' },
    { key: 'requests', word: '请求', value: whole(d.requests[0] + d.requests[1]), note: `主会话 ${whole(d.requests[0])}` },
  ];
}
export const requestsText = ([main, agents]: Detail['requests']): string => `主会话 ${whole(main)} 次，子代理 ${whole(agents)} 次`;

/** In the order in which they weigh in the price, the dearest token first. `at`: its place in the report. */
export const TOKENS = [{ at: 1, word: '输出' }, { at: 2, word: '缓存写入' }, { at: 3, word: '缓存读取' }, { at: 0, word: '输入' }] as const;
export interface TokenRow { word: string; tokens: string; cost: string; share: string; /** 0 to 1. */ part: number }
export function tokenRows({ tokens, cost }: Detail): TokenRow[] {
  const all = cost.reduce((a, b) => a + b, 0);
  return TOKENS.map(({ at, word }) => ({
    word, tokens: valueText(tokens[at], 'output'), cost: tokens[at] > 0 && cost[at] === 0 ? (all > 0 ? '不到 $0.1' : '没有折算') : valueText(cost[at], 'cost'), share: shareText(cost[at], all) ?? '—', part: all > 0 ? cost[at] / all : 0,
  }));
}
export function tokensText({ tokens, cost }: Detail): string {
  const most = (of: readonly number[]) => TOKENS.reduce((a, b) => (of[b.at] > of[a.at] ? b : a)).word, [many, dear] = [most(tokens), most(cost)];
  if (cost.every(c => c === 0)) return `数量最多的是${many}。`;
  return many === dear ? `${many}数量最多，也最花钱。` : `数量最多的是${many}，最花钱的是${dear}。`;
}
export function modelsText({ models }: Detail): string {
  const all = models.reduce((n, m) => n + m.cost, 0);
  return models.map(m => `${modelText(m.model)} ${m.cost > 0 ? `${valueText(m.cost, 'cost')}${models.length > 1 ? `（${shareText(m.cost, all)}）` : ''}` : '没有折算'}`).join('，');
}

const WORK: Readonly<Record<UsageSession['work'], string>> = { main: '', proof: '证明', research: '立项研究' };
const workText = ({ task, work, stage }: UsageSession): string => WORK[work] || (task === null ? `项目会话${stage ? ` ${stage}` : ''}` : '');
export interface SessionLine { key: string; name: string; /** What else it was. */ note: string; account: string; when: string; value: string }
/** Its sessions by when they began; without a title, for the report has none. */
export const sessionLines = (tally: Tally, d: Detail, unit: Unit, nameOf: NameOf): SessionLine[] => {
  const sums = sumBy(d.entries, e => e.session);
  return d.sessions.map((s, i) => ({
    key: `${i}`, name: `第 ${i + 1} 个`, note: [workText(s), s.listed && '标题认不出，照对照表认的'].filter(Boolean).join('；'), account: nameOf(s.account),
    when: time(s.first) === time(s.last) ? time(s.first) : `${time(s.first)} 至 ${time(s.last)}`, value: amountText(amountOf(tally, sums.get(s), unit), unit),
  }));
};
/** What a column of the course says: 12-24 08:00. */
export const readCell = (tally: Tally, cell: Cell, a: Amount | undefined, unit: Unit): Reading =>
  ({ title: cellTitle(tally, cell), lines: [{ key: 'all', label: '合计', value: amountText(a, unit) }, ...splitLines(a, unit)] });
export function cellTitle(tally: Tally, { from, to, day }: Cell): string {
  const at = (hour: number) => time(tally.from + hour * HOUR), late = tally.dayAt.indexOf(day) < from;
  return `${to - from === 1 ? `${at(from)} 起一小时` : `${day.slice(5)}${late ? `，从 ${at(from).slice(-5)} 起` : ''}`}${to === tally.dayAt.length ? `，到 ${clock(tally.report.at)} 为止` : ''}`;
}
export const splitLines = (a: Amount | undefined, unit: Unit, project?: string): Line[] => (a && (a.total > 0 || unit === 'output') ? [
  { key: 'main', label: '主会话', value: valueText(a.main, unit), tone: 'main', project }, { key: 'agents', label: '子代理', value: valueText(a.agents, unit), tone: 'agents', project },
] : []);

// --- what there is to know of the report --------------------------------------------------------

/** Nothing can be shown; `way`: what the reader can do. undefined while the first reading is under way. */
export function missingOf({ read }: Pick<UsageState, 'read'>): { title: string; text: string; way?: 'login' | 'reload' | 'again' } | undefined {
  switch (read) {
    case 'login': return { title: '登录过期了', text: '重新登录以后会回到这一页。', way: 'login' };
    case 'empty': return { title: '还没有收到用量', text: 'Mac 上的采集程序还没有传来第一份；它每 15 分钟算一次。' };
    case 'absent': return { title: '网站的服务还是旧的一版', text: '它还没有用量统计这一项，换成新的一版以后就有。' };
    case 'newer': return { title: '网站要更新', text: '收到的一份是新的格式，这一页还不认得。刷新以后还是这样，就等网站换成新的一版。', way: 'reload' };
    case 'failed': return { title: '现在读不到用量', text: '连不上网站的服务，或它的回答读不出来。每 10 分钟会再试一次。', way: 'again' };
    default: return undefined;
  }
}
const FAILED: Readonly<Partial<Record<UsageState['read'], string>>> = {
  login: '登录过期了', empty: '网站的服务现在没有这份数', absent: '网站的服务换成了旧的一版', newer: '网站要更新，新的一份这一页还不认得', failed: '现在读不到新的一份',
};

/** What stands above the figures: that they are of an earlier time, and that much of the usage is in none of them. */
export function notesOf({ read, at }: Pick<UsageState, 'read' | 'at'>, tally: Tally, now: number): string[] {
  // What has not come since then can only be told from the last answer there was, not from the time it is now.
  const { report } = tally, made = Date.parse(report.at), asked = at ?? now, stray = strayOf(tally), part = stray.share * 100;
  return [
    ...(FAILED[read] ? [`${FAILED[read]}，下面是${at === undefined ? '以前' : ` ${time(at)} `}读到的一份。`] : []),
    ...(asked - made >= HOUR ? [`数停在 ${time(report.at)}：Mac 上的采集程序从那以后没有再传来。`] : []),
    ...(report.readAt === null ? ['说不出用量的库读到什么时候，最近的用量可能不在里面。']
      : made - Date.parse(report.readAt) >= HOUR ? [`用量的库停在 ${time(report.readAt)}：那以后的用量不在里面。`] : []),
    ...(stray.much ? [`没有对上任务或项目的有 ${valueText(stray.cost, 'cost')}，${part < 1.05 ? '刚过全部的 1%' : `占全部的 ${part.toFixed(1)}%`}，不在下面的数里。`] : []),
  ];
}
/** What was read, under the title. */
export const readText = ({ report }: Tally): string => (report.upTo === null ? '库里还没有请求。' : `读到 ${time(report.upTo)}。`);

/** 这些数怎么来的, line by line. */
export function footOf(tally: Tally, nameOf: NameOf): { word: string; text: string }[] {
  const { report } = tally, stray = strayOf(tally), models = (price: string) => report.models.filter(m => m.price === price);
  const names = (of: UsageReport['models']) => of.map(m => modelText(m.model)).join('、');
  const [official, library, none] = [models('official'), models('library'), models('none')], free = none.reduce((n, m) => n + m.requests, 0);
  const worths = report.accounts.flatMap(a => worthOf(tally, a.name) ?? []), blind = report.accounts.filter(a => worthOf(tally, a.name) === undefined).map(a => nameOf(a.name));
  const [low, high] = [Math.min(...worths), Math.max(...worths)].map(v => valueText(v, 'cost'));
  const mixed = [...new Set(tally.entries.filter(e => e.before).map(e => e.session.project))];
  const bare = report.tasks.filter(t => t.batched === false).length, listed = report.sessions.filter(s => s.listed), listedCost = dollars(tally.entries.filter(e => e.session.listed).reduce((n, e) => n + e.cost[0] + e.cost[1], 0));
  return [
    { word: '时间', text: `从 ${time(report.from)} 起${report.upTo ? `，读到 ${time(report.upTo)}` : ''}，${time(report.at)} 算的。日子与时刻都按洛杉矶时间；开着这一页时每 10 分钟再读一次。` },
    {
      word: '任务会话与项目会话',
      text: `会话的标题写了任务编号的，算那个任务的；只写了项目的，算项目会话。${mixed.length > 0 ? `${several(mixed)}${MIXED}，两种分不开，所以占比不算那一段。` : ''}`,
    },
    {
      word: '金额',
      text: [
        '照官方 API 价折算，不是实付的钱',
        official.length > 0 && `${names(official)} 照官方价目`, library.length > 0 && `${names(library)} 照用量看板的价`, free > 0 && `${led(names(none))}没有价，${whole(free)} 次请求没有折算`,
        '各数各自取整，加起来可能差一点',
        report.models.some(m => /^claude-haiku-5-5\b/.test(m.model)) && 'Haiku 5.5 一次输入超过 10 万 token 的另有一档价，没有分开算',
      ].filter(Boolean).join('。') + '。',
    },
    {
      word: '占周额度',
      text: worths.length === 0 ? '要照每个账号每用掉 1% 折合多少金额换算，现在没有折合的数，说不出来。'
        : `照每个账号近 14 天每用掉 1% 折合多少金额换算（${low === high ? low : `${low} 至 ${high}`}），是约数；100% 是一个号一周的全部额度。${blind.length > 0 ? `${blind.join('、')} 没有折合的数，不算在内。` : ''}`,
    },
    {
      word: '没有对上的',
      text: `${stray.sessions > 0 ? `${stray.sessions} 个会话没有对上任务或项目，一共 ${stray.cost > 0 ? valueText(stray.cost, 'cost') : '没有折算'}，不在上面任何一个数里。` : '会话都对上了任务或项目。'}${listed.length > 0 ? `另有 ${listed.length} 个会话的标题认不出，共 ${valueText(listedCost, 'cost')}，是照对照表认的，已经算在里面。` : ''}`,
    },
    {
      word: '按批、按阶段',
      text: report.ledgerAt === null ? '台账这一次没有读到，所以各任务的批与阶段都没有。'
        : `照台账写下的时刻切，写入常比实际晚几分钟，是约数。台账读到 ${time(report.ledgerAt)}。${bare > 0 ? `${bare} 个任务没有批次数据：台账里没有它们的批，例如接入台账以前做的，或还没有开批。` : ''}`,
    },
    { word: 'Antigravity', text: `它的用量不在这里${report.antigravity === null ? '，这段时间也没有读到' : `：同一段时间有 ${tokens(report.antigravity)}，分不出是哪个项目的`}。` },
  ];
}

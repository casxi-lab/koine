// What 用量统计 (/usage, koine/0.4/A03/T03 D2) says of the usage: every sentence of the page, its filters as the address has them, and the
// rows of its table, which are the figures of shared/usage/tally.ts beside what the site knows of each task. Which stretch of time that is, and the
// one before it, is shared/usage/range.ts; what is said of the two is here. What a task used by batch and phase, and what one takes, is
// ./usage-steps.ts, the projects' own sessions along the time ./usage-leads.ts. What a task is
// called, how it stands and at which batch it is come from the functions of the board (./columns.ts, ./live-atlas.ts), and an account's name from the
// topic `sessions`; none of it is in the report. Pure; the time is given.
//
// What is not known is said, and is never 0: a report that no longer comes, an account whose week cannot be told, a model without a
// price, a task whose batches the ledger does not have.
//
// What Antigravity used is in all of it (T04 D4, D5), but a percent of its weeks is not added to one of Claude Code's: `forView` says whose weeks the
// page counts, and `asideText` what the others come to. Without a session of Antigravity, or a review by Claude Code, in the report nothing here speaks
// of a product.

import { ACTIVE_PROJECTS, PROJECT } from '../../shared/config.ts';
import { currentBatch } from '../../shared/ledger/next.ts';
import type { EntityId, Md, Work } from '../../shared/model.ts';
import { HOUR } from '../../shared/usage/forecast.ts';
import { chosenOf, clockOf, dayRange, endsOf, pickedOf, stretchText, rangeOf, TIME_NAME, TIMES, wordsOf, type Before, type Chosen, type Clock, type Range } from '../../shared/usage/range.ts';
import {
  accountsIn, amountOf, antigravityOf, cellsIn, courseOf, detailOf, dollars, EACH_PRODUCT, hasAntigravity, headOf, isOwn, isTask, ofQuota, pick, productOf, QUOTAS, setAgainst, sharesOf, strayOf, sumBy, sumOf, worthOf,
  type Amount, type Cell, type Day, type Detail, type Entry, type Facing, type Filter, type Head, type Pair, type Product, type ProductDetail, type Quota, type Session, type Source, type Span, type Sum, type Tally, type Totals, type Unit, type UsageReport,
} from '../../shared/usage/tally.ts';
import type { Atlas } from '../data/atlas.ts';
import type { UsageState } from '../data/usage.ts';
import { dayOf, formatTime, plainTitle } from '../lib/format.ts';
import { numberOf, spaced } from './board.ts';
import { COLUMNS, columnsOf, type Column } from './columns.ts';
import { closingRecord } from './gate.ts';
import { liveAtlas } from './live-atlas.ts';
import { planOf } from './plan.ts';
import { accountName, type SessionsTopic } from './sessions.ts';
import { inProgress, type BoardLive } from './steps.ts';

// --- words --------------------------------------------------------------------------------------

/** 12-24 08:05 */
export const time = (t: string | number): string => formatTime(typeof t === 'number' ? new Date(t).toISOString() : t).slice(5);
const clock = (t: string | number): string => time(t).slice(-5);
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
export const tokens = (v: number): string => `${led(valueText(v, 'output'))}输出 token`;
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
/** Of what was used: nothing, or something without a price or without a percent of a week. Of an account of Antigravity there are
 * readings, or none, but too few to tell. */
export function amountText(a: Amount | undefined, unit: Unit): string {
  if (!a) return '没有';
  if (a.total > 0 || unit === 'output') return valueText(a.total, unit);
  return a.unread.length === 0 ? '没有折算' : isIts(a.unread[0]) ? '说不准' : '没有读数';
}
const isIts = (account: string): boolean => productOf(account) === 'antigravity';
/** 37%; a part that is not all, or not nothing, is not rounded to that. undefined: there is nothing to have a part of. */
export function shareText(part: number, all: number): string | undefined {
  if (!(all > 0)) return undefined;
  const r = part / all;
  return r > 0.995 && r < 1 ? '99% 以上' : r > 0 && r < 0.005 ? '不到 1%' : `${Math.round(r * 100)}%`;
}
/** The agents' part, 64%; nothing where one kind of session alone is counted, for then it is all or nothing. */
export const partText = (a: Pick<Amount, 'agents' | 'total'> | undefined, source: Source): string | undefined => (a && source === 'all' ? shareText(a.agents, a.total) : undefined);
/** 占 37%, 占不到 1%. */
export const takes = (part: number, all: number): string => `占${(shareText(part, all) ?? '—').replace(/^(?=\d)/, ' ')}`;
/** 约合 2.3 个号各用满一周. */
export const weeksText = (percent: number): string => (percent >= 99.5 ? `约合 ${weeks(percent)} 个号${weeks(percent) === '1' ? '' : '各'}用满一周` : `约占一个号一周额度的 ${percent < 0.05 ? '0.1% 不到' : `${short(percent)}%`}`);

/** `Claude Code 3 · north-2` by the name that the report has, 账号 3, as every page writes it. */
export type NameOf = (account: string) => string;
export function namesOf(live: BoardLive): NameOf {
  const topic = live.topics.sessions as SessionsTopic | undefined;
  const names = new Map(topic && topic.state !== 'unknown' ? [...topic.accounts, ...(topic.antigravity ?? [])].map(a => [a.name, accountName(a)]) : []);
  return account => names.get(account) ?? accountName({ name: account });
}
/** What a figure leaves out: 不含 Claude Code 3 · north-2. */
export const withoutText = (a: Amount | undefined, nameOf: NameOf): string | undefined => (a && a.unread.length > 0 && a.total > 0 ? `不含${spaced(a.unread.map(nameOf).join('、'))}` : undefined);

/** ，不含 Claude Code 3 of several amounts. */
export function withoutOf(amounts: readonly Amount[], nameOf: NameOf): string {
  const unread = [...new Set(amounts.flatMap(a => a.unread))].sort();
  return unread.length > 0 && amounts.some(a => a.total > 0) ? `，不含${spaced(unread.map(nameOf).join('、'))}` : '';
}

/** claude-opus-5-6-fast → Opus 5.6 fast; gemini-4-neon-control → Gemini 4 Neon Control */
export function modelText(model: string): string {
  if (model.startsWith('gemini-')) return model.split('-').map(w => `${w[0].toUpperCase()}${w.slice(1)}`).join(' ');
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,3}))?(?:-\d{8})?(?:-([a-z]+))?$/.exec(model);
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ''}${m[4] ? ` ${m[4]}` : ''}` : model === 'other' ? '别的模型' : model;
}

// --- the two products ---------------------------------------------------------------------------

export const PRODUCTS = ['all', 'claude', 'antigravity'] as const satisfies readonly ('all' | Product)[];
export const PRODUCT: Readonly<Record<'all' | Product, string>> = { all: '全部', claude: 'Claude Code', antigravity: 'Antigravity' };
/** Whose weeks a percent is of. */
export const QUOTA: Readonly<Record<Quota, string>> = { claude: 'Claude Code', gemini: 'Gemini 一组', '3p': 'Claude 与 GPT 一组' };

/** The same figures, in which a percent of a week is one of Claude Code's, or, where Antigravity alone is chosen, of its models of Gemini. */
export const forView = (tally: Tally, { product, accounts }: Pick<View, 'product' | 'accounts'>): Tally =>
  ofQuota(tally, product === 'antigravity' || (accounts.length > 0 && accounts.every(isIts)) ? 'gemini' : 'claude');
/** The same for what is of a whole task, or of a whole project, which follows nothing that is chosen (`uncut`): Claude Code's wherever that was used. */
export const forWhole = (tally: Tally, { entries }: Detail): Tally => ofQuota(tally, entries.some(e => e.quota === 'claude') ? 'claude' : 'gemini');
/** Which part of the usage is counted: 子代理, Antigravity, Antigravity 的子代理, and in percent of a week the one quota. undefined where it is all of it. */
export function partOf(tally: Tally, { product, accounts, source, unit }: Pick<View, 'product' | 'accounts' | 'source' | 'unit'>): string | undefined {
  // Accounts of Claude Code that are named say so themselves.
  const week = unit === 'week' && hasAntigravity(tally) && !(product === 'all' && accounts.length > 0 && !accounts.some(isIts));
  const of = week ? (tally.quota === 'claude' ? PRODUCT.claude : `Antigravity 的 ${QUOTA[tally.quota]}`) : product === 'all' ? undefined : PRODUCT[product];
  return source === 'all' ? of : of ? `${led(of)}的${SOURCE[source]}` : SOURCE[source];
}
/** Behind what is of a whole task, or of a whole project, whatever is chosen. */
export const uncut = (tally: Tally): string => `不随时间、${hasAntigravity(tally) ? '产品、' : ''}来源与账号变`;
/** What some of it comes to, of either product: in percent of a week that of each quota by itself, with its name where it is not the one that the page counts. */
export function eachText(tally: Tally, sum: Sum, unit: Unit, nameOf: NameOf): string {
  const own = amountOf(tally, sum, unit);
  if (unit !== 'week') return amountText(own, unit);
  const all = [...(own ? [partlyText(own, nameOf)] : []), ...othersOf(tally, sum, nameOf)];
  return all.length > 0 ? all.join('，') : '没有';
}
/** Gemini 一组约 1.2%（不含 Antigravity 2）: of each quota but the one that is counted, where any of it was used. */
const othersOf = (tally: Tally, sum: Sum, nameOf: NameOf): string[] =>
  QUOTAS.flatMap(quota => { const a = quota === tally.quota ? undefined : amountOf(tally, sum, 'week', quota); return a ? [`${led(QUOTA[quota])}${partlyText(a, nameOf)}`] : []; });
/** A percent of a week, with the accounts that are not in it. */
function partlyText(a: Amount, nameOf: NameOf): string {
  const without = withoutText(a, nameOf);
  return `${amountText(a, 'week')}${without ? `（${without}）` : ''}`;
}

/** In percent of a week: what was used of the quotas of Antigravity that are not counted; it is said where Claude Code alone is chosen too. */
export const asideOf = (tally: Tally, view: View, span: Span): Entry[] =>
  (view.unit === 'week' ? pick(tally, { ...view, ...span, unit: undefined, product: view.product === 'claude' ? 'all' : view.product }).filter(e => isAside(tally, e.quota)) : []);
const isAside = (tally: Tally, quota: Quota): boolean => quota !== 'claude' && quota !== tally.quota;
const groupText = (tally: Tally, sum: Sum, nameOf: NameOf): string => QUOTAS.filter(q => isAside(tally, q)).map(quota => {
  const a = amountOf(tally, sum, 'week', quota);
  return `${QUOTA[quota]}${a ? partlyText(a, nameOf) : '没有用量'}`;
}).join('，');
/** That in a sentence; undefined where there is nothing of it. */
export const asideText = (tally: Tally, aside: readonly Entry[], nameOf: NameOf): string | undefined =>
  (aside.length === 0 ? undefined : `${tally.quota === 'claude' ? 'Antigravity 另算，不与上面的相加' : '另算，不与上面的相加'}：${groupText(tally, sumOf(aside), nameOf)}。`);
/** The same of each account, whichever is chosen, under the table of the accounts, which has none of them; nor has it those of Claude Code where it goes by the
 * weeks of the others. */
export function asideAccounts(tally: Tally, view: View, span: Span, nameOf: NameOf): string | undefined {
  const aside = asideOf(tally, { ...view, accounts: [] }, span), each = accountsIn(aside.map(e => e.session)).map(name => `${led(nameOf(name))}的 ${groupText(tally, sumOf(aside.filter(e => e.session.account === name)), nameOf)}`);
  const said = [each.length > 0 && `另算：${each.join('；')}。`, view.unit === 'week' && tally.quota !== 'claude' && view.product === 'all' && 'Claude Code 的账号另算，这里不列。'];
  return said.filter(Boolean).join('') || undefined;
}
/** The tasks that the table does not have for that, by how they stand; `all`: those that it has, of every state. Of a time, an account or a kind of session that is
 * chosen, and of Antigravity alone, it is not said of all that they used. */
export function apartText(tally: Tally, all: readonly Row[], aside: readonly Entry[], { state, range, accounts, source }: View, factOf: FactOf): string | undefined {
  const there = new Set(all.map(r => r.task)), left = aside.filter(e => isTask(e) && !there.has(e.session.task!) && isIn(state, factOf(e.session.task!).standing)), n = new Set(left.map(e => e.session.task)).size;
  if (n === 0) return undefined;
  const only = `只有 Antigravity ${left.every(e => e.session.work === 'review') ? '审查' : '的会话'}`;
  if (tally.quota !== 'claude') return `另有 ${n} 个任务在所选的范围里只用了 ${QUOTA['3p']}，这里不列。`;
  return range !== 'all' || accounts.length > 0 || source !== 'all' ? `另有 ${n} 个任务在所选的范围里${only}，这里不列。` : `另有 ${n} 个任务${only}，没有 Claude Code 的用量，这里不列。`;
}

type Besides = NonNullable<Totals['beside'][Kind]>['by'];
/** What a product did beside the sessions that did the work: 审查 where that is all it did, as it is with Claude Code. */
const besideWord = (kind: Kind, { product, reviews }: Besides[number]): string => `${PRODUCT[product]} ${reviews ? '审查' : kind === 'tasks' ? '审查与别的会话' : '会话'}`;
/** Before that, where nobody knows for which task it was. */
const LOOSE: Readonly<Record<Kind, string>> = { tasks: '', leads: '只认得出项目的 ' };
/** Claude Code 审查和 Antigravity 审查 */
const joined = (words: readonly string[]): string => words.map((w, i) => (i > 0 ? spaced(w) : w)).join('和');
/** 其中 $14 是 Antigravity 审查, of each product by itself; nothing where there is none, or nothing else. */
export function besideText(beside: Totals['beside'], kind: Kind, unit: Unit): string | undefined {
  const of = beside[kind];
  if (!of) return undefined;
  const each = of.by.map(b => ({ word: besideWord(kind, b), value: amountText(b.amount, unit), told: b.amount.total > 0 || unit === 'output' }));
  if (of.alone) return `都是${spaced(LOOSE[kind] + joined(each.map(({ word, value }) => (each.length > 1 ? `${word}（${value}）` : word))))}`;
  return `其中${spaced(each.map(({ word, value, told }) => (told ? `${value}${/[!-~]$/.test(value) ? ' ' : ''}是${spaced(LOOSE[kind] + word)}` : `有${spaced(LOOSE[kind] + word)}，${value}`)).join('，'))}`;
}
/** The same of some sessions, in a word; `other`: what it is called where it is not all reviews. */
export const besideWords = (sessions: readonly Session[], other: string): string => joined(EACH_PRODUCT.flatMap(product => {
  const its = sessions.filter(s => !isOwn(s) && productOf(s.account) === product);
  return its.length === 0 ? [] : [`${PRODUCT[product]} ${its.every(s => s.work === 'review') ? '审查' : other}`];
}));
/** Whose reviews are among them: Claude Code 与 Antigravity; nothing where there are none. `its`: Antigravity is named whether or not it has one there. */
const reviewers = (sessions: readonly Session[], its = false): string =>
  EACH_PRODUCT.filter(p => (its && p === 'antigravity') || sessions.some(s => s.work === 'review' && productOf(s.account) === p)).map(p => PRODUCT[p]).join(' 与 ');
/** A review is no agent of the session that asked for it. */
const ALONE = '的审查是单独开的会话，算主会话';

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

export const SOURCES = ['all', 'main', 'agents'] as const satisfies readonly Source[];
export const SOURCE: Readonly<Record<Source, string>> = { all: '全部', main: '主会话', agents: '子代理' };

export interface View extends Required<Pick<Filter, 'product' | 'projects' | 'accounts' | 'source'>> {
  range: Range;
  /** The stretch before it stands against it, where there is one. */
  compare: boolean;
  unit: Unit;
  state: StateFilter;
  sort: { key: SortKey; desc: boolean };
  by: 'project' | 'account';
  /** The columns of the projects' own sessions; undefined: not chosen (`stepOf`). */
  step?: 'hour' | 'day';
  /** The task whose figures are open. */
  task?: EntityId;
}
const DEFAULT: View = { range: 'all', product: 'all', projects: [], accounts: [], source: 'all', compare: false, unit: 'cost', state: 'all', sort: { key: 'amount', desc: true }, by: 'project' };
/** 1 of 账号 1, a1 of Antigravity 1. */
const numberIn = (account: string): string => account.replace(/^账号 /, '').replace(/^Antigravity /, 'a');

/** The names in the address, in the order in which they stand there: what is chosen has one address, however it came to be chosen. */
const NAMES = ['time', 'from', 'to', 'product', 'source', 'project', 'account', 'cmp', 'unit', 'state', 'sort', 'by', 'step', 'task'] as const;
type Named = Partial<Record<(typeof NAMES)[number], string | undefined>>;
const but = <T extends string>(value: T, usual: T): T | undefined => (value === usual ? undefined : value);
/** What stands there of each part of the view: nothing of one that is as it is without an address. */
const WRITTEN: { [K in keyof View]-?: (value: View[K]) => Named } = {
  range(range) {
    const ends = dayRange(range) === undefined ? endsOf(range) : undefined;
    return ends ? { time: 'custom', from: ends.from, to: ends.to } : { time: but(range, DEFAULT.range), from: undefined, to: undefined };
  },
  product: product => ({ product: but(product, DEFAULT.product) }),
  source: source => ({ source: but(source, DEFAULT.source) }),
  projects: projects => ({ project: projects.join(',') || undefined }),
  // An account stands there as its number.
  accounts: accounts => ({ account: accounts.map(numberIn).join(',') || undefined }),
  compare: compare => ({ cmp: compare ? '1' : undefined }),
  unit: unit => ({ unit: but(unit, DEFAULT.unit) }),
  state: state => ({ state: but(state, DEFAULT.state) }),
  sort: ({ key, desc }) => ({ sort: but(`${desc ? '-' : ''}${key}`, `-${DEFAULT.sort.key}`) }),
  by: by => ({ by: but(by, DEFAULT.by) }),
  step: step => ({ step }),
  task: task => ({ task }),
};

const one = <T extends string>(list: readonly T[], value: string | null): T | undefined => list.find(x => x === value);
/** Those of all that are chosen, in their order. All of them are the same as none. */
const some = (all: readonly string[], chosen: (x: string) => boolean): string[] => {
  const list = all.filter(chosen);
  return all.length > 1 && list.length === all.length ? [] : list;
};
/** These projects, or these accounts, in place of the ones that are chosen. */
export const having = (of: 'projects' | 'accounts', list: readonly string[]): Partial<View> => (of === 'projects' ? { projects: list } : { accounts: list });
/** Another product, without the accounts of the one that is not. */
export const havingProduct = (tally: Tally, product: View['product'], { accounts }: View): Partial<View> => ({ product, accounts: some(accountsOf(tally, product), a => accounts.includes(a)) });
/** After a click on one of several. */
export const toggled = (all: readonly string[], chosen: readonly string[], x: string): string[] => some(all, y => chosen.includes(y) !== (x === y));

function rangeIn(params: URLSearchParams): Range {
  const time = params.get('time') ?? '', from = params.get('from');
  if (time === 'custom') return (from !== null && rangeOf(from, params.get('to') ?? undefined)) || DEFAULT.range;
  return one([...TIMES, 'h24'], time) ?? dayRange(time) ?? DEFAULT.range;
}
/** What an address asks for; what is not known here counts as not chosen. `known`: whether there is such a task. */
export function viewOf(params: URLSearchParams, tally: Tally, known: (task: EntityId) => boolean): View {
  const get = (name: keyof Named) => params.get(name), list = (name: keyof Named) => get(name)?.split(',') ?? [];
  const sort = get('sort') ?? '', key = one(SORTS, sort.replace(/^-/, '')), task = get('task'), step = one(['hour', 'day'], get('step'));
  const product = (hasAntigravity(tally) && one(PRODUCTS, get('product'))) || DEFAULT.product;
  return {
    range: rangeIn(params), product, source: one(SOURCES, get('source')) ?? DEFAULT.source,
    projects: some(projectsOf(tally), p => list('project').includes(p)), accounts: some(accountsOf(tally, product), a => list('account').includes(numberIn(a))),
    compare: get('cmp') === '1', unit: one(['week', 'output'], get('unit')) ?? DEFAULT.unit, state: one(STATES, get('state')) ?? DEFAULT.state,
    sort: key ? { key, desc: sort.startsWith('-') } : DEFAULT.sort, by: one(['account'], get('by')) ?? DEFAULT.by,
    ...(step ? { step } : {}), ...(task && known(task) ? { task } : {}),
  };
}
/** The address with some of it changed; what is as it is without an address is left out of it, and what is not the page's own stays. */
export function withView(params: URLSearchParams, change: Partial<View>): URLSearchParams {
  const own = new Map(NAMES.map(name => [name, params.get(name) ?? undefined]));
  for (const key of Object.keys(change) as (keyof View)[]) {
    const written = (WRITTEN[key] as (value: unknown) => Named)(change[key]);
    for (const name of Object.keys(written) as (keyof Named)[]) own.set(name, written[name]);
  }
  return new URLSearchParams([...[...params].filter(([name]) => !own.has(name as keyof Named)), ...[...own].flatMap(([name, value]) => (value === undefined ? [] : [[name, value]]))]);
}
/** The one address of what one asks for: without what the page does not know, and in its own order. */
export const plainAddress = (params: URLSearchParams, view: View): URLSearchParams => withView(params, { step: undefined, task: undefined, ...view });
/** The order after a click on a column's head. */
export const sortedBy = ({ key, desc }: View['sort'], next: SortKey): View['sort'] => (key === next ? { key, desc: !desc } : { key: next, desc: !UP.includes(next) });

/** The projects that can be chosen, in the site's order: those in progress and those that have a session. */
export const projectsOf = ({ sessions }: Tally): string[] => [...ACTIVE_PROJECTS, ...[...new Set(sessions.map(s => s.project))].filter(p => !ACTIVE_PROJECTS.includes(p)).sort()];
/** Those of a product, or of both, Claude Code's first; Antigravity's only where it has a session. */
export function accountsOf(tally: Tally, product: View['product'] = 'all'): string[] {
  const names = (of: Product, accounts: readonly { name: string }[] = []) => (product === 'all' || product === of ? accounts.map(a => a.name).sort() : []);
  return [...names('claude', tally.report.accounts), ...names('antigravity', hasAntigravity(tally) ? antigravityOf(tally.report)?.accounts : [])];
}

/** What 清除全部筛选 takes away; the time is not among it. */
export const CLEARED: Partial<View> = { product: 'all', source: 'all', projects: [], accounts: [] };
/** How many kinds of filter are set, the time not counted. */
export const filtersOf = ({ product, source, projects, accounts }: View): number => [product !== 'all', source !== 'all', projects.length > 0, accounts.length > 0].filter(Boolean).length;
/** Whether something is chosen that a whole task, or a whole project, does not follow. */
export const isPart = ({ range, product, source, accounts }: View): boolean => range !== 'all' || product !== 'all' || source !== 'all' || accounts.length > 0;
/** The one project that is chosen, where it is one. */
export const onlyProject = ({ projects }: Pick<View, 'projects'>): string | undefined => (projects.length === 1 ? projects[0] : undefined);

// --- the stretch of time ------------------------------------------------------------------------

/** The stretch that is chosen, as the page counts and draws it. */
export interface Stretch {
  chosen: Chosen;
  clock: Clock;
  /** The hours that the report has of it. */
  span: Span;
  /** The columns of the two charts of the days: the hours of less than two days, for which a day is not worth a column. */
  by: 'hour' | 'day';
  cells: Cell[];
}
export function stretchOf(tally: Tally, range: Range, now: number): Stretch {
  const clock = clockOf(tally.report, now), chosen = chosenOf(range, clock), { from, to = Infinity, until } = chosen;
  const span = { from: Math.max(0, from), to: Math.min(tally.dayAt.length, to) }, by = until - from < 48 ? 'hour' : 'day';
  return { chosen, clock, span, by, cells: cellsIn(tally, span, by) };
}
/** Up to when there are figures: to when the database was read, and where nobody knows that to the last request that is in it; undefined without one. */
const countedTo = ({ report: { upTo, readAt }, counted }: Tally): number | undefined => (readAt !== null ? counted : upTo === null ? undefined : Date.parse(upTo));
/** Of the last column, which is not over: ，到 08:03 为止. Nothing where the figures end before it. */
function toText(tally: Tally, { from, to }: Span): string {
  const end = countedTo(tally);
  return to === tally.dayAt.length && end !== undefined && end >= tally.from + from * HOUR ? `，到 ${clock(end)} 为止` : '';
}
/** Where the report begins: 12-21. */
const beginning = ({ days }: Tally): string => days[0].slice(5);
/** The times that can be chosen, each with where it begins; `h24` alone while it is chosen, for only an older address asks for it. */
export function timesOf({ report }: Tally, range: Range, now: number): { value: Chosen['time']; label: string; note: string }[] {
  const clock = clockOf(report, now), time = pickedOf(range), of = (value: Chosen['time']) => ({ value, label: TIME_NAME[value], note: value === 'custom' ? (time === 'custom' ? wordsOf(range, clock).text : '自己选开始和结束') : wordsOf(value, clock).text });
  return [...(time === 'h24' ? [of('h24')] : []), ...TIMES.map(of), of('custom')];
}
/** Why two ends that someone writes are none, the second one left out for now; undefined where they are. */
export function noEnds(from: string, to: string | undefined, clock: Clock): string | undefined {
  const open = rangeOf(from);
  if (!open || (to !== undefined && !rangeOf(to))) return '日期没有写全';
  if (to !== undefined) return rangeOf(from, to) ? undefined : '起要早于止';
  return chosenOf(open, clock).before ? undefined : '起要早于现在';
}
/** Why the time before cannot stand against the one that is chosen; undefined where it can. */
export const noBefore = ({ time, before }: Chosen): string | undefined => (before ? undefined : time === 'all' ? '“全部”没有上一时段可比' : '这一段还没有开始，没有上一时段可比');

/** A stretch in a sentence: 从 12-21 起; 近 7 天; 今天到 08:03 为止. */
export function rangeText(tally: Tally, range: Range, now: number): string {
  const { time: name, from } = chosenOf(range, clockOf(tally.report, now)), said = rangeWord(tally, range, now), to = countedTo(tally);
  if (name === 'all') return said;
  return `${name === 'today' && to !== undefined && dayOf(new Date(to)) === today(now) ? `${said}到 ${clock(to)} 为止` : said}${from < 0 ? `（数从 ${beginning(tally)} 起）` : ''}`;
}
function rangeWord(tally: Tally, range: Range, now: number): string {
  const clock = clockOf(tally.report, now), { time: name } = chosenOf(range, clock);
  if (name === 'all') return `从 ${beginning(tally)} 起`;
  if (name === 'custom') return dayRange(range) ? dayText(range, now) : wordsOf(range, clock).text;
  return `${/^\d/.test(TIME_NAME[name]) ? '近 ' : ''}${TIME_NAME[name]}`;
}
/** Whether there are no figures of it: none has come yet, or all of it is before the report. What has nothing then was not `not used`. */
export const isGap = ({ from, until }: Chosen): boolean => until <= Math.max(0, from);
/** Why there are none; undefined where there are. */
export function gapText(tally: Tally, range: Range, now: number): string | undefined {
  const chosen = chosenOf(range, clockOf(tally.report, now)), said = led(rangeWord(tally, range, now)), to = countedTo(tally);
  if (!isGap(chosen)) return undefined;
  return chosen.until <= chosen.from ? `${said}的数还没有到${to === undefined ? '' : `，数到 ${time(to)}`}` : `${said}没有数，数从 ${beginning(tally)} 起`;
}
/** Whose usage it is, before the rest of a sentence. */
export function whose(tally: Tally, view: View, nameOf: NameOf): string {
  const { projects, accounts } = view, part = partOf(tally, view), names = (list: readonly string[], of: (x: string) => string, word: string) => (list.length > 3 ? `${list.length} 个${word}` : list.map(of).join('、'));
  return [names(projects, projectText, '项目'), names(accounts, nameOf, '账号'), part && `只算${spaced(part)}`].flatMap(x => (x ? [`${x}，`] : [])).join('');
}

// --- the whole, and by day ----------------------------------------------------------------------

/** Before a project had a session for a task of its own, in words. */
const MIXED = '开出第一个任务会话之前，任务也在项目会话里做';
const several = (projects: readonly string[]): string => (projects.length > 3 ? `${projects.length} 个项目在` : `${projects.map(projectText).join('、')} 在`);

/** What there is to say of all that is chosen: how much, by which kind of session, the day and the project with the most. */
export function leadText(tally: Tally, view: View, totals: Totals, days: readonly Day[], nameOf: NameOf, now: number): string {
  const { unit } = view, { all, tasks, leads, before, later, beside, mixed, mute, share } = totals, of = led(`${whose(tally, view, nameOf)}${rangeText(tally, view.range, now)}`);
  if (!all) return `${gapText(tally, view.range, now) ?? `${of}没有用量`}。`;
  if (all.total === 0 && unit !== 'output') {
    const names = led(all.unread.map(nameOf).join('、'));
    return all.unread.length === 0 ? `${of}有用量，但没有折算：用到的模型没有价。` : isIts(all.unread[0]) ? `${of}有用量，占周额度多少说不准：${names}的读数不够。` : `${of}有用量，说不出占周额度多少：${names}没有折合的数。`;
  }
  // Of what is of no session of its own, the word is another.
  const word = (kind: Kind) => (beside[kind]?.alone ? led(LOOSE[kind] + joined(beside[kind]!.by.map(b => besideWord(kind, b)))) : kind === 'tasks' ? '任务会话' : '项目会话');
  const said = [unit === 'week' ? `${of}一共${weeksText(all.total)}` : `${of}一共 ${unit === 'output' ? tokens(all.total) : valueText(all.total, unit)}`];
  const kinds = mute.length > 0 ? mute.map(k => (k === 'tasks' ? `${word(k)}${amountText(tasks, unit)}` : `${word(k)}${leads!.total > 0 ? '后来的一段' : ''}${amountText(later, unit)}`)).join('，')
    // Where both have put out nothing, there is nothing to have a share of.
    : !tasks ? `都是${spaced(word('leads'))}` : share === undefined ? '' : !later ? `都是${spaced(word('tasks'))}` : `${word('tasks')}${takes(share, 1)}，${word('leads')}${takes(1 - share, 1)}`;
  if (!leads || !before || before.total === 0) said.push(...(kinds ? [kinds] : []));
  else {
    const early = `${several(mixed)}${MIXED}，两种分不开`;
    said.push(share === undefined ? `${kinds && `${kinds}；`}${early}` : `${early}；不算那一段（${valueText(before.total, unit)}，项目会话里${takes(before.total, leads.total)}），${kinds}`);
  }
  const { by, span } = stretchOf(tally, view.range, now), day = by === 'day' && days.length > 2 ? mostOf(days, dayTotal) : undefined;
  const project = onlyProject(view) ? undefined : mostOf(sharesOf(tally, pick(tally, { ...view, ...span }), unit, 'project', projectsOf(tally)), s => s.all?.total ?? 0);
  const most = [
    ...(day ? [`${led(dayText(day.day, now))}用得最多，${takes(dayTotal(day), all.total)}`] : []),
    ...(project ? [`项目里 ${projectText(project.key)} 最多，${takes(project.all!.total, all.total)}`] : []),
  ];
  if (most.length > 0) said.push(most.join('；'));
  const without = withoutText(all, nameOf);
  if (without) said.push(`${without}，它${isIts(all.unread[0]) ? '的读数不够' : '没有折合的数'}`);
  return `${said.join('。')}。`;
}
/** The one with the most, where more than one has any. */
export function mostOf<T>(list: readonly T[], of: (x: T) => number): T | undefined {
  const used = list.filter(x => of(x) > 0);
  return used.length > 1 ? used.reduce((a, b) => (of(b) > of(a) ? b : a)) : undefined;
}

/** What became of a figure since the stretch before: `up` has an arrow, which is said in a word too. */
export interface Change { up?: boolean; text: string }
/** The same as the figure of the stretch before, or why the two are not compared. */
function changeOf(tally: Tally, { from, until, before }: Chosen, now: Amount | undefined, then: Amount | undefined, unit: Unit, nameOf: NameOf): Change | undefined {
  if (!before) return undefined;
  if (from < 0) return { text: `数从 ${beginning(tally)} 起，不算涨跌` };
  if (until <= from) return { text: '还没有数，不算涨跌' };
  if (before.from < 0) return { text: `上一时段的数不全（从 ${beginning(tally)} 起才有），不算涨跌` };
  if (!then) return { text: '上一时段没有记录' };
  // Something was used, and nobody can say how much that is.
  const mute = (a: Amount | undefined) => a?.total === 0 && unit !== 'output';
  if (mute(then)) return { text: `上一时段${amountText(then, unit)}，不算涨跌` };
  if (mute(now)) return { text: `这一段${amountText(now, unit)}，不算涨跌` };
  if (then.total === 0) return { text: '上一时段没有记录' };
  // An account without a reading is in neither of the two.
  const blind = [...new Set([...(now?.unread ?? []), ...then.unread])].sort(), value = valueText(then.total, unit);
  const was = `，上一时段${/^[$\d]/.test(value) ? ' ' : ''}${value}${blind.length > 0 ? `，都不含${spaced(blind.map(nameOf).join('、'))}` : ''}`, times = (now?.total ?? 0) / then.total, by = Math.abs(times - 1);
  if (by < 0.005) return { text: `持平${was}` };
  return { up: times > 1, text: `${times >= 10 ? `${whole(times)} 倍` : times > 1 ? `${whole(by * 100)}%` : shareText(by, 1)}${was}` };
}

/** The first four cells under it: the word, the figure, and what it is made of; the fifth is `takenTile` of ./usage-steps.ts. */
export interface Tile { key: string; word: string; value: string; note: string; change?: Change }
/** Of a cell of which there are no figures (`isGap`). */
export const NO_FIGURE = { value: '—', note: '没有数' };
/** `then`: the same of the stretch before, where it stands against this one. */
export function tilesOf(tally: Tally, entries: readonly Entry[], view: View, chosen: Chosen, totals: Totals, nameOf: NameOf, then?: Totals): Tile[] {
  const { unit, source } = view;
  const { all, tasks, leads, share, count, before, beside } = totals, week = amountOf(tally, sumOf(entries), 'week'), without = withoutText(week, nameOf);
  // Where there is something of Antigravity too, it is said whose weeks those are.
  const quota = unit !== 'week' && entries.some(e => isIts(e.session.account)) ? led(QUOTA[tally.quota]) : '';
  const weeks = !week ? '' : week.total === 0 ? (week.unread.length > 0 ? `${quota}占周额度多少${amountText(week, 'week')}` : '') : unit === 'week' ? '一个号用满一周是 100%' : `${quota}${weeksText(week.total)}`;
  /** Of both kinds, where there are both and they can be told apart. */
  const part = (of: number) => (share === undefined || !tasks || !leads ? '' : `，${takes(of, 1)}${before && before.total > 0 ? '（分不开的一段不算）' : ''}`);
  const agents = (a: Amount | undefined) => partText(a, source), each = [agents(tasks) && `任务会话里 ${agents(tasks)}`, agents(leads) && `项目会话里 ${agents(leads)}`].filter(Boolean);
  const since = (key: 'all' | 'tasks' | 'leads') => { const change = then && changeOf(tally, chosen, totals[key], then[key], unit, nameOf); return change ? { change } : {}; };
  // Of the agents alone there is nothing of the reviews, which is said where they would be in the figures but for that.
  const reviewed = reviewers((source === 'agents' ? pick(tally, { ...view, source: 'main', from: chosen.from, to: chosen.to }) : entries).map(e => e.session));
  const alone = reviewed ? `；${reviewed} ${ALONE}${source === 'agents' ? '，不在里面' : ''}` : '', both = (...notes: (string | undefined)[]) => notes.filter(Boolean).join('；');
  const gap = isGap(chosen), of = (a: Amount | undefined, note: string, none = '没有用量') => (!a && gap ? NO_FIGURE : { value: amountText(a, unit), note: a ? note : none });
  return [
    { key: 'all', word: '一共', ...of(all, [weeks, without].filter(Boolean).join('，'), ''), ...since('all') },
    { key: 'tasks', word: '任务会话', ...of(tasks, both(`${count.tasks} 个任务${part(share ?? 0)}`, besideText(beside, 'tasks', unit))), ...since('tasks') },
    {
      key: 'leads', word: '项目会话', ...since('leads'),
      ...of(leads, beside.leads?.alone ? `${besideText(beside, 'leads', unit)}${part(1 - (share ?? 0))}` : both(`${count.projects} 个项目，开过 ${count.sessions} 个会话${part(1 - (share ?? 0))}`, besideText(beside, 'leads', unit))),
    },
    { key: 'agents', word: '其中子代理占', value: agents(all) ?? '—', note: !all && gap ? NO_FIGURE.note : `${!all ? '没有用量' : source !== 'all' ? `只算${SOURCE[source]}` : agents(all) ? each.join('，') : unit === 'output' ? '没有输出' : amountText(all, unit)}${alone}` },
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
export function daysNote(tally: Tally, { by, cells, chosen }: Stretch, days: readonly Day[]): string {
  const { dayAt, counted, report: { readAt } } = tally, to = countedTo(tally), [first, last] = [cells[0], cells.at(-1)], said = ['两张图用同一把尺，颜色是项目'];
  if (chosen.from < 0) said.push(`数从 ${beginning(tally)} 起，以前的没有画`);
  else if (by === 'day' && first && dayAt.indexOf(first.day) < first.from) said.push(`${first.day.slice(5)} 从 ${clock(tally.from + first.from * HOUR)} 算起`);
  if (last?.to === dayAt.length && tally.from + last.to * HOUR > counted && to !== undefined) said.push(readAt === null ? `读到 ${time(to)}` : `${by === 'day' ? `${last.day.slice(5)} ` : '最后一根'}只到 ${clock(to)}`);
  if (days.some(d => d.leads.some(p => p.before > 0))) said.push(`画淡的一段：这个项目${MIXED}`);
  return `${said.join('；')}。`;
}

// --- the stretch before it ----------------------------------------------------------------------

/** What was used in the stretch before, set against the cells of a chart. */
export interface Opposed {
  cells: Facing[];
  /** Against each cell. */
  course: (Amount | undefined)[];
  /** Against none (`overText`). */
  over?: Amount;
}
/** `earlier`: all of it (`pickBefore`), of which `of` says what the chart is of. */
export function opposedOf(tally: Tally, earlier: readonly Entry[], before: Before, cells: readonly Cell[], unit: Unit, of: (e: Entry) => boolean): Opposed {
  const { entries, over, cells: facing } = setAgainst(earlier.filter(of), before, cells);
  return { cells: facing, course: courseOf(tally, entries, cells, unit), over: amountOf(tally, sumOf(over), unit) };
}
/** How high its line is over each cell: undefined where nothing is known, and the line breaks off. undefined where that is so of all: there is none. */
export const lineOf = ({ cells, course }: Opposed): (number | undefined)[] | undefined =>
  (cells.some(c => typeof c !== 'string') ? cells.map((c, i) => (typeof c === 'string' ? undefined : course[i]?.total ?? 0)) : undefined);
/** What was used against a cell, or why nothing can be said of it. */
const facingText = (facing: Facing, a: Amount | undefined, by: 'hour' | 'day', unit: Unit): string =>
  (facing === 'none' ? `没有这一${by === 'day' ? '天' : '小时'}` : facing === 'unread' ? '没有数' : amountText(a, unit));
/** A line of a reading: what was used against a cell, and when that was. */
export function facingLine(tally: Tally, { cells, course }: Opposed, cell: number, by: 'hour' | 'day', unit: Unit, clock: Clock): Line {
  const facing = cells[cell], at = (hour: number) => time(tally.from + hour * HOUR), dayAt = (hour: number) => at(hour).slice(0, 5);
  const when = ({ from, until }: Exclude<Facing, string>): string => {
    if (by === 'hour') return until - from > 1 ? stretchText({ from, until }, clock) : at(from);
    // A day of it may begin an hour before or after midnight, where the clocks were changed since then; and one of some hours is of two days.
    const middle = (from + until) / 2, edge = Math.min(1, middle - from);
    return dayAt(from + edge) === dayAt(until - edge) ? dayAt(middle) : stretchText({ from, until }, clock);
  };
  return { key: 'previous', label: `上一时段${typeof facing === 'string' ? '' : ` ${when(facing)}`}`, value: facingText(facing, course[cell], by, unit) };
}
/** Under a chart: what its line is, from when to when, and what one has to know to read it; `drawn`: whether there is one. */
export function lineNotes(tally: Tally, { chosen, clock }: Stretch, opposed: Opposed, by: 'hour' | 'day'): { when: string; notes: string[]; drawn: boolean } | undefined {
  const { before } = chosen;
  if (!before || before.until <= before.from) return undefined;
  const none = opposed.cells.filter(c => c === 'none').length;
  return {
    when: stretchText(before, clock), drawn: lineOf(opposed) !== undefined,
    notes: [
      ...(before.from < 0 ? [before.until <= 0 ? `数从 ${beginning(tally)} 起，上一时段没有数，没有线` : `数从 ${beginning(tally)} 起，以前的没有线`] : []),
      ...(before.until > 0 && !Number.isInteger(before.until) ? ['它的最后一个小时按比例折算，是约数'] : []),
      ...(none > 0 && by === 'day' ? [`上月没有对应的 ${none} 天，线在那里断开`] : []),
    ],
  };
}
/** The days that the month before has more: they stand against none, and are in its sum. undefined where there are none. */
export function overDays({ chosen: { to, until, before }, clock }: Stretch): string | undefined {
  if (!before || to === undefined || until < to || before.back(to) >= before.until) return undefined;
  return stretchText({ from: before.back(to), until: before.until }, clock).replace(/ 周.$/, '');
}
/** What was used on them, as a word or a figure. */
export const overText = ({ chosen: { to, before } }: Stretch, { over }: Opposed, unit: Unit): string => (before!.back(to!) < 0 ? '没有数' : amountText(over, unit));

/** What a column of a chart, or a row of its table, says. */
export interface Line { key: string; label: string; value: string; project?: string; tone?: 'main' | 'agents' }
export interface Reading { title: string; lines: Line[] }
export const EARLY = '其中还没有任务会话时';
/** What of one kind of session on a day was used while its project had none for a task yet; undefined where nothing was. */
export function earlyText(day: Day, kind: Kind, unit: Unit): string | undefined {
  const early = day[kind].reduce((n, p) => n + p.before, 0);
  return early > 0 ? valueText(early, unit) : undefined;
}
/** `opposed`: what stands against it of the same kind of session. */
export function readDay(tally: Tally, day: Day, kind: Kind, unit: Unit, by: 'hour' | 'day' = 'day', previous?: Line): Reading {
  const parts = day[kind], early = earlyText(day, kind, unit), word = KINDS.find(([k]) => k === kind)![1];
  return {
    title: by === 'hour' ? `${cellTitle(tally, day)}，${word}` : `${day.day.slice(5)}，${word}${toText(tally, day)}`,
    lines: [
      { key: 'all', label: '合计', value: kindText([day], kind, unit) },
      ...(previous ? [previous] : []),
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
  /** No session of its own was found, but only what was done beside one: reviews, or other things too. */
  bare?: 'review' | 'other';
}
/** The tasks with something used in what is chosen, by the table's order; `state` is not looked at. Of one kind of session alone none has a part of
 * the agents (`partText`), and by that they stand as by the amount. */
export function rowsOf(tally: Tally, entries: readonly Entry[], { unit, sort, source }: Pick<View, 'unit' | 'sort' | 'source'>, factOf: FactOf): Row[] {
  const known = new Map(tally.report.tasks.map(t => [t.task, t])), projects = projectsOf(tally);
  const own = new Map<string, Session[]>();
  for (const s of tally.sessions) if (s.task) own.set(s.task, [...(own.get(s.task) ?? []), s]);
  const rows = [...sumBy(entries, e => e.session.task ?? undefined)].flatMap(([task, sum]): Row[] => {
    const amount = amountOf(tally, sum, unit), sessions = own.get(task)!, bare = bareOf(sessions);
    return amount ? [{ ...factOf(task), task, project: task.split('/')[0], accounts: accountsIn(sessions), amount, active: known.get(task)?.active ?? 0, head: headIn(tally, known.get(task)), ...(bare ? { bare } : {}) }] : [];
  });
  const share = ({ amount: a }: Row) => (source === 'all' && a.total > 0 ? a.agents / a.total : -1), text = (a: string, b: string) => a.localeCompare(b, 'zh');
  const by: Record<SortKey, (a: Row, b: Row) => number> = {
    name: (a, b) => text(a.title, b.title), project: (a, b) => projects.indexOf(a.project) - projects.indexOf(b.project),
    state: (a, b) => ORDER.indexOf(a.standing) - ORDER.indexOf(b.standing), account: (a, b) => text(a.accounts.join(), b.accounts.join()),
    amount: (a, b) => a.amount.total - b.amount.total, agents: (a, b) => share(a) - share(b), batches: (a, b) => a.batches - b.batches, hours: (a, b) => a.active - b.active,
  };
  return rows.sort((a, b) => (sort.desc ? -1 : 1) * by[sort.key](a, b) || b.amount.total - a.amount.total || (a.task < b.task ? -1 : 1));
}
export const headIn = (tally: Tally, task: UsageReport['tasks'][number] | undefined): Head => (task ? headOf(tally, task) : { lead: false, cut: false, whole: false });
const bareOf = (sessions: readonly Session[]): Row['bare'] => (sessions.some(isOwn) ? undefined : sessions.every(s => s.work === 'review') ? 'review' : 'other');
export const BARE = '没有查到自己的会话';
/** What there is of one, or of some. */
const onlyText = (sessions: readonly Session[]): string => `只有 ${besideWords(sessions, '审查或别的会话')}`;
export const HALF = '从半路算起';
/** Whether something of it was used that is not among its figures. */
export const isHalf = ({ lead, cut }: Head): boolean => lead || cut;
const isIn = (state: StateFilter, standing: Standing): boolean => state === 'all' || (standing === 'done') === (state === 'done');
export const inState = (rows: readonly Row[], state: StateFilter): Row[] => rows.filter(r => isIn(state, r.standing));
export const hoursText = (minutes: number): string => (minutes / 60).toFixed(1);
/** Of a task without a session of its own nothing says how long anybody worked on it. */
export const activeText = ({ bare, active }: Pick<Row, 'bare' | 'active'>): string => (bare ? '—' : hoursText(active));

/** What is above the table: which one has the most, and how much of all the first ten have. */
export function tableText(tally: Tally, rows: readonly Row[], view: View, nameOf: NameOf, now: number): string {
  if (rows.length === 0) {
    const project = onlyProject(view), gap = gapText(tally, view.range, now);
    if (project && !tally.sessions.some(s => s.project === project && s.task)) return `${projectText(project)} 还没有任务会话。`;
    return gap ? `${gap}。` : `${whose(tally, view, nameOf)}${led(rangeText(tally, view.range, now))}没有${view.state === 'done' ? '做完的' : view.state === 'open' ? '没做完的' : ''}任务的用量。`;
  }
  const by = [...rows].sort((a, b) => b.amount.total - a.amount.total), all = by.reduce((n, r) => n + r.amount.total, 0);
  if (rows.length === 1 || all === 0) return '';
  const ten = rows.length >= 20 ? `；最多的 10 个占了 ${shareText(by.slice(0, 10).reduce((n, r) => n + r.amount.total, 0), all)}` : '';
  return `最多的是“${plainTitle(by[0].title)}”，${amountText(by[0].amount, view.unit)}${ten}。`;
}
/** What is below it: how its columns are counted, and the states that need a word. */
export function tableNotes(tally: Tally, rows: readonly Row[], view: View): string[] {
  const has = (s: Standing) => rows.some(r => r.standing === s), [half, lead, cut] = [isHalf, (h: Head) => h.lead, (h: Head) => h.cut].map(of => rows.filter(r => of(r.head)).length);
  const bare = rows.filter(r => r.bare), of = (some: readonly Row[]) => { const tasks = new Set(some.map(r => r.task)); return tally.sessions.filter(s => s.task !== null && tasks.has(s.task)); };
  const others = reviewers(of(rows), rows.some(r => r.accounts.some(isIts)));
  const kinds = [lead > 0 && `${lead} 个先在项目会话里做了一段，那一段算在项目会话里`, cut > 0 && `${cut} 个的会话开在 ${time(tally.from)} 以前，那以前的没有算`];
  return [
    ...(half > 0 ? [`“${HALF}”的 ${half} 个：${kinds.filter(Boolean).join('；')}。`] : []),
    ...(bare.length > 0 ? [`“${BARE}”的 ${bare.length} 个：${onlyText(of(bare))}，算做完一个任务要多少时不算它们。`] : []),
    `活动小时：一个任务各会话的请求按时刻排，隔 10 分钟以上的空当按 10 分钟算${others ? `；只看它自己的会话，不看 ${others} 的审查` : ''}。`,
    ...(isPart(view) ? [`批数与活动小时是整个任务的，${uncut(tally)}。`] : []),
    ...(view.source !== 'all' ? [`只算${SOURCE[view.source]}时，说不出子代理占多少。`] : []),
    ...(view.unit === 'week' ? ['100% 是一个号一周的全部额度。'] : []),
    ...(has('late') ? ['“仍写没开工”：已经做过一批，台账里的状态还是没开工。'] : []),
    ...(has('fresh') ? ['“刚开始”：会话已经开了，台账里还没写开工。'] : []),
    ...(has('unknown') ? ['“没有查到”：计划与台账里都没有这个编号。'] : []),
  ];
}

// --- one task -----------------------------------------------------------------------------------

/** Its figures, of the whole task whatever is chosen; undefined where no session was found. */
export function taskDetail(tally: Tally, task: EntityId): Detail | undefined {
  const all = tally.sessions.filter(s => s.task === task);
  return all.length > 0 ? detailOf(tally, all) : undefined;
}
/** Why there is nothing of it: it was closed before the report begins, or none was found. */
export function nothingText({ report }: Tally, atlas: Atlas, task: EntityId): string {
  const closed = closingRecord(atlas, task)?.addedAt, from = time(report.from).slice(0, 5);
  return closed && Date.parse(closed) < Date.parse(report.from) ? `它在 ${dayOf(closed)} 关闭，这份数从 ${from} 起，不含它。` : `从 ${from} 起，没有查到做这个任务的会话。`;
}
/** From when to when and how long go by the sessions that did it, which is said where there is something beside them: the course has that too, and may begin earlier.
 * The agents' part is one of all the money, in every unit. */
export function detailText(tally: Tally, task: EntityId, { sessions, entries, first, last }: Detail): string {
  const bare = bareOf(sessions), reviewed = reviewers(sessions), when = `${time(first)} 至 ${time(last)}`, cost = amountOf(tally, sumOf(entries), 'cost'), agents = cost && shareText(cost.agents, cost.total);
  const minutes = tally.report.tasks.find(t => t.task === task)?.active ?? 0;
  return bare ? `${BARE}，${onlyText(sessions)}：${when}。`
    : `${sessions.every(isOwn) ? '' : '自己的会话从 '}${when}，活动 ${hoursText(minutes)} 小时。${agents ? `子代理用掉 ${agents}${reviewed ? `（${reviewed} 审查算主会话）` : ''}。` : ''}`;
}
/** Whether it has a session of its own: 没有查到自己的会话 where it has none. */
export const bareText = ({ sessions }: Detail): string | undefined => (bareOf(sessions) ? BARE : undefined);
/** Why its figures are not all of it, where they are not. */
export function headText(tally: Tally, task: EntityId): string {
  const { lead, cut } = headIn(tally, tally.report.tasks.find(t => t.task === task));
  return [lead && '开工早于它自己的第一个会话：先在项目会话里做了一段，那一段算在项目会话里。', cut && `它的会话开在 ${time(tally.from)} 以前，那以前的没有算。`].filter(Boolean).join('');
}
/** The four cells of a task: in every unit, and the requests. Neither the requests nor the weeks of the two products are added. */
export function detailTiles(tally: Tally, d: Detail, nameOf: NameOf): Tile[] {
  const sum = sumOf(d.entries), of = (unit: Unit) => amountText(amountOf(tally, sum, unit), unit), week = amountOf(tally, sum, 'week'), [first, second] = d.by, all = ([main, agents]: Pair) => whole(main + agents);
  const both = d.accounts.some(isIts) && [`${week ? '只算' : '没有用'}${spaced(QUOTA[tally.quota])}`, withoutText(week, nameOf), othersOf(tally, sum, nameOf).join('，')].filter(Boolean).join('；');
  return [
    { key: 'cost', word: '折算金额', value: of('cost'), note: '' },
    { key: 'week', word: '占一个号一周', value: week ? of('week') : '—', note: both || (withoutText(week, nameOf) ?? '') },
    { key: 'output', word: '输出 token', value: of('output'), note: '' },
    { key: 'requests', word: '请求', value: all(first.requests), note: second ? `${PRODUCT[first.product]} 的，主会话 ${whole(first.requests[0])}；${PRODUCT[second.product]} 另有 ${all(second.requests)} 次` : `主会话 ${whole(first.requests[0])}` },
  ];
}
/** In percent of a week: why a task has no course, no batches and no peers there; undefined where it has. */
export const noWeekText = (tally: Tally, { entries }: Detail, unit: Unit): string | undefined =>
  (unit === 'week' && !entries.some(e => e.quota === tally.quota) ? `占周额度时这里只画 ${led(QUOTA[tally.quota])}的，它没有用。看走势与各批，把“单位”换成金额或输出 token。` : undefined);
/** What is drawn of one that used both products; undefined where that is all of it. */
export const weekText = (tally: Tally, { entries }: Detail, unit: Unit): string | undefined =>
  (unit === 'week' && entries.some(e => e.quota !== tally.quota) ? `占周额度时下面只画 ${led(QUOTA[tally.quota])}的。` : undefined);
/** Of each product by itself, with its name where there are two. */
const ofEach = (by: readonly ProductDetail[], text: (p: ProductDetail) => string): string => by.map(p => `${by.length > 1 ? `${PRODUCT[p.product]} ` : ''}${text(p)}`).join('；');
export const requestsText = ({ by }: Detail): string => ofEach(by, ({ requests: [main, agents] }) => `主会话 ${whole(main)} 次，子代理 ${whole(agents)} 次`);
export const contextText = ({ by }: Detail): string => ofEach(by, ({ context }) => `主会话最大到 ${valueText(context, 'output')} token`);

/** In the order in which they weigh in the price, the dearest token first. `at`: its place in the report, by product; Antigravity does not tell of what it wrote to the cache. */
export const TOKENS: readonly { word: string; at: Readonly<Partial<Record<Product, number>>> }[] = [
  { word: '输出', at: { claude: 1, antigravity: 1 } }, { word: '缓存写入', at: { claude: 2 } }, { word: '缓存读取', at: { claude: 3, antigravity: 2 } }, { word: '输入', at: { claude: 0, antigravity: 0 } },
];
export interface TokenRow { word: string; tokens: string; cost: string; share: string; /** 0 to 1. */ part: number }
export function tokenRows({ product, tokens, cost }: ProductDetail): TokenRow[] {
  const all = cost.reduce((a, b) => a + b, 0);
  return TOKENS.map(({ at: { [product]: at }, word }) => (at === undefined ? { word, tokens: '没有这一项', cost: '—', share: '—', part: 0 } : {
    word, tokens: valueText(tokens[at], 'output'), cost: tokens[at] > 0 && cost[at] === 0 ? (all > 0 ? '不到 $0.1' : '没有折算') : valueText(cost[at], 'cost'), share: shareText(cost[at], all) ?? '—', part: all > 0 ? cost[at] / all : 0,
  }));
}
export function tokensText({ product, tokens, cost }: ProductDetail): string {
  const kinds = TOKENS.flatMap(({ word, at: { [product]: at } }) => (at === undefined ? [] : [{ word, at }])), most = (of: readonly number[]) => kinds.reduce((a, b) => (of[b.at] > of[a.at] ? b : a)).word, [many, dear] = [most(tokens), most(cost)];
  if (cost.every(c => c === 0)) return `数量最多的是${many}。`;
  return many === dear ? `${many}数量最多，也最花钱。` : `数量最多的是${many}，最花钱的是${dear}。`;
}
export function modelsText({ models }: Detail): string {
  const all = models.reduce((n, m) => n + m.cost, 0);
  return models.map(m => `${modelText(m.model)} ${m.cost > 0 ? `${valueText(m.cost, 'cost')}${models.length > 1 ? `（${shareText(m.cost, all)}）` : ''}` : '没有折算'}`).join('，');
}

const WORK: Readonly<Partial<Record<Session['work'], string>>> = { proof: '证明', research: '立项研究' };
const workText = (s: Session): string => WORK[s.work] ?? (s.task !== null ? '' : isOwn(s) ? `项目会话${s.stage ? ` ${s.stage}` : ''}` : s.stage ? `${s.stage} 版` : '');
export interface SessionLine { key: string; name: string; /** What else it was. */ note: string; account: string; when: string; value: string }
const LISTED = '照对照表认的';
/** Its sessions by when they began; without a title, for the report has none. Those of its own, and by themselves what was done beside them; `told`: that the
 * list told them all apart is said once, of all of them. */
export const sessionLines = (tally: Tally, d: Detail, unit: Unit, nameOf: NameOf, of: (s: Session) => boolean = isOwn, told = false): SessionLine[] => {
  const sums = sumBy(d.entries, e => e.session);
  return d.sessions.filter(of).map((s, i) => ({
    key: `${i}`, name: `第 ${i + 1} 个`, note: [workText(s), s.listed && !told && (isOwn(s) ? `标题认不出，${LISTED}` : LISTED)].filter(Boolean).join('；'), account: nameOf(s.account),
    when: time(s.first) === time(s.last) ? time(s.first) : `${time(s.first)} 至 ${time(s.last)}`, value: eachText(tally, sums.get(s) ?? new Map(), unit, nameOf),
  }));
};
/** What was done beside those sessions, the reviews of each product in one line and all else, which is Antigravity's, in another: how many, how much, and which part of all that is (`of`: 这个任务). */
export interface BesideLine { key: 'claude' | 'review' | 'other'; word: string; count: number; /** What is so of each of them. */ note?: string; value: string; /** Not of the weeks, which are not added. */ share?: string; sessions: SessionLine[] }
export function besideLines(tally: Tally, d: Detail, unit: Unit, nameOf: NameOf, of: string): BesideLine[] {
  const all = amountOf(tally, sumOf(d.entries), unit), loose = d.sessions[0].task === null ? '只认得出项目的 ' : '';
  const keyOf = (s: Session) => (isOwn(s) ? undefined : productOf(s.account) === 'claude' ? 'claude' : s.work);
  return (['claude', 'review', 'other'] as const).flatMap((key): BesideLine[] => {
    const listed = d.sessions.every(s => keyOf(s) !== key || s.listed), sessions = sessionLines(tally, d, unit, nameOf, s => keyOf(s) === key, listed), sum = sumOf(d.entries.filter(e => keyOf(e.session) === key)), own = amountOf(tally, sum, unit);
    const share = unit === 'week' || !own || !all ? undefined : shareText(own.total, all.total);
    return sessions.length === 0 ? [] : [{ key, word: `${loose}${key === 'claude' ? PRODUCT.claude : PRODUCT.antigravity} ${key === 'other' ? '别的会话' : '审查'}`, count: sessions.length, ...(listed ? { note: LISTED } : {}), value: eachText(tally, sum, unit, nameOf), ...(share ? { share: `占${of}${spaced(share)}` } : {}), sessions }];
  });
}
/** What a column of the course says: 12-24 08:00. */
export const readCell = (tally: Tally, cell: Cell, a: Amount | undefined, unit: Unit): Reading =>
  ({ title: cellTitle(tally, cell), lines: [{ key: 'all', label: '合计', value: amountText(a, unit) }, ...splitLines(a, unit)] });
export function cellTitle(tally: Tally, cell: Cell): string {
  const { from, to, day } = cell, at = (hour: number) => time(tally.from + hour * HOUR), late = tally.dayAt.indexOf(day) < from;
  return `${to - from === 1 ? `${at(from)} 起一小时` : `${day.slice(5)}${late ? `，从 ${at(from).slice(-5)} 起` : ''}`}${toText(tally, cell)}`;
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
/** Up to when it was read; undefined where there is no request in it. */
const readTo = (tally: Tally): string | undefined => (tally.report.upTo === null ? undefined : time(countedTo(tally)!));
/** What was read, under the title. */
export function readText(tally: Tally): string {
  const to = readTo(tally);
  return to ? `读到 ${to}。` : '库里还没有请求。';
}

/** When the prices of the Mac's program were taken from the page that each of the two has of them (OFFICIAL of deploy/atlas_sessions/tally.py). */
export const PRICED = { anthropic: '2026-12-28', opus55: '2026-12-29', google: '2026-12-29' } as const;
/** Whose prices those of these models are, and of which day. */
function pricesText(models: readonly { model: string; price: string }[]): string[] {
  const of = (...begin: string[]) => models.filter(m => m.price === 'official' && begin.some(b => m.model.startsWith(b))).map(m => m.model), names = (list: readonly string[]) => list.map(modelText).join('、');
  // That one may have an effort behind its name, by which its price does not go.
  const claude = of('claude-'), opus = of('claude-opus-5-5'), control = of('gemini-4-neon-control'), gemini = of('gemini-').filter(m => !control.includes(m));
  return [
    ...(claude.length > 0 ? [`${names(claude)} 照 Anthropic 公布的价，${PRICED.anthropic} 取的${opus.length > 0 ? `（${names(opus)} 是 ${PRICED.opus55}）` : ''}`] : []),
    ...(gemini.length > 0 ? [`${names(gemini)} 照 Google 公布的价，${PRICED.google} 取的`] : []),
    ...(control.length > 0 ? [`${names(control)} 价格页上没有，照 Gemini 4 Neon 的价`] : []),
  ];
}
/** What there is to know of the figures of Antigravity: what it does not tell, by which prices they are, and how its sessions were told apart. */
function antigravityText(tally: Tally): string {
  const { report } = tally, from = `从 ${time(report.from).slice(0, 5)} 起`, its = antigravityOf(report);
  if (report.v === 1) return `它的用量不在这里${report.antigravity === null ? '，这段时间也没有读到' : `：同一段时间有 ${tokens(report.antigravity)}，分不出是哪个项目的`}。`;
  if (its === null) return '采集程序的配置里没有它的账号，它的用量不在这里。';
  const { sessions, others, models } = its, free = models.reduce((n, m) => n + (m.price === 'none' ? m.requests : 0), 0), listed = sessions.filter(s => s.listed).length;
  const unpriced = free > 0 ? [`${whole(free)} 次请求的模型没有价，只计次数`] : [];
  if (sessions.length === 0) return [others.sessions === 0 ? `${from}没有用量` : `${from}的会话都没有对上任务或项目`, ...unpriced].join('。') + '。';
  const { tokens: [input, output, read], cost: costs } = detailOf(tally, sessions).by[0], cost = costs.reduce((a, b) => a + b, 0);
  return [
    `${from}输入 ${valueText(input, 'output')}、输出 ${valueText(output, 'output')}、缓存读取 ${valueText(read, 'output')} token，没有缓存写入这一项；${cost > 0 ? `折算 ${valueText(cost, 'cost')}` : '没有折算'}，已经算在上面的数里`,
    ...pricesText(models),
    'Google 从 2027-01-12 起另收缓存写入，这里没有这一项，那以后的数偏低',
    ...unpriced,
    `对上了的 ${sessions.length} 个会话，${listed === 0 ? '都是照标题认的' : listed === sessions.length ? '都是照对照表认的' : `${listed} 个是照对照表认的，其余照标题`}`,
  ].join('。') + '。';
}
/** By group of models what a percent of its week is worth: the least and the most of its accounts, and of which it cannot be told. */
function groupWorths(tally: Tally, nameOf: NameOf): string {
  const accounts = antigravityOf(tally.report)!.accounts.map(a => a.name);
  return (['gemini', '3p'] as const).map(quota => {
    const worths = accounts.flatMap(a => worthOf(tally, a, quota) ?? []), blind = accounts.filter(a => worthOf(tally, a, quota) === undefined);
    return `${QUOTA[quota]}${worths.length === 0 ? '说不准' : ` ${rangeOfWorth(worths)}${blind.length > 0 ? `（${led(blind.map(nameOf).join('、'))}说不准）` : ''}`}`;
  }).join('，');
}
const rangeOfWorth = (worths: readonly number[]): string => { const [low, high] = [Math.min(...worths), Math.max(...worths)].map(v => valueText(v, 'cost')); return low === high ? low : `${low} 至 ${high}`; };

/** 这些数怎么来的, line by line. */
export function footOf(tally: Tally, nameOf: NameOf): { word: string; text: string }[] {
  const { report } = tally, both = hasAntigravity(tally), models = (price: string) => report.models.filter(m => m.price === price);
  const names = (of: UsageReport['models']) => of.map(m => modelText(m.model)).join('、');
  const [official, library, none] = [models('official'), models('library'), models('none')], free = none.reduce((n, m) => n + m.requests, 0);
  const worths = report.accounts.flatMap(a => worthOf(tally, a.name) ?? []), blind = report.accounts.filter(a => worthOf(tally, a.name) === undefined).map(a => nameOf(a.name));
  const mixed = [...new Set(tally.entries.filter(e => e.before).map(e => e.session.project))];
  const to = readTo(tally), shown = new Set(tally.sessions.map(s => s.task)), bare = report.tasks.filter(t => t.batched === false && shown.has(t.task)).length, listed = report.sessions.filter(s => s.listed), told = new Set<Session>(listed);
  const listedCost = dollars(tally.entries.filter(e => told.has(e.session)).reduce((n, e) => n + e.cost[0] + e.cost[1], 0));
  const by = reviewers(report.sessions, both);
  const others = { claude: report.others, antigravity: antigravityOf(report)?.others ?? { sessions: 0, cost: 0 } }, stray = strayOf(tally);
  const left = ({ sessions, cost }: UsageReport['others']) => `${sessions} 个会话没有对上任务或项目，一共 ${cost > 0 ? valueText(dollars(cost), 'cost') : '没有折算'}`;
  return [
    { word: '时间', text: `从 ${time(report.from)} 起${to ? `，读到 ${to}` : ''}，${time(report.at)} 算的。日子与时刻都按洛杉矶时间；开着这一页时每 10 分钟再读一次。` },
    {
      word: '任务会话与项目会话',
      text: `会话的标题写了任务编号的，算那个任务的；只写了项目的，算项目会话。${by ? `${by} 给一个任务做的审查，算那个任务的；只认得出项目的，和项目会话放在一起。` : ''}${mixed.length > 0 ? `${several(mixed)}${MIXED}，两种分不开，所以占比不算那一段。` : ''}`,
    },
    {
      word: '金额',
      text: [
        '照官方 API 价折算，不是实付的钱',
        both && '两家的金额与输出 token 加在一起，请求、输入与缓存读取各写各的',
        ...(both ? pricesText(official) : [official.length > 0 && `${names(official)} 照官方价目`]), library.length > 0 && `${names(library)} 照用量看板的价`, free > 0 && `${led(names(none))}没有价，${whole(free)} 次请求没有折算`,
        '各数各自取整，加起来可能差一点',
        report.models.some(m => /^claude-haiku-5-5\b/.test(m.model)) && 'Haiku 5.5 一次输入超过 10 万 token 的另有一档价，没有分开算',
      ].filter(Boolean).join('。') + '。',
    },
    {
      word: '占周额度',
      text: (worths.length === 0 ? '要照每个账号每用掉 1% 折合多少金额换算，现在没有折合的数，说不出来。'
        : `照每个账号近 14 天每用掉 1% 折合多少金额换算（${rangeOfWorth(worths)}），是约数；100% 是一个号一周的全部额度。${blind.length > 0 ? `${blind.join('、')} 没有折合的数，不算在内。` : ''}`)
        + (both ? `Antigravity 给每个账号的 Gemini 模型、Claude 与 GPT 模型各一份一周的额度，照同样的办法换算，每 1% 折合：${groupWorths(tally, nameOf)}。近 14 天升了不到 5 个百分点的，说不准。两家的、两组的都不相加。` : ''),
    },
    {
      word: '没有对上的',
      text: `${stray.sessions === 0 ? '会话都对上了任务或项目。' : !both && others.antigravity.sessions === 0 ? `${left(others.claude)}，不在上面任何一个数里。`
        : `${(['claude', 'antigravity'] as const).map(p => `${PRODUCT[p]} ${others[p].sessions > 0 ? `有 ${left(others[p])}` : '的会话都对上了'}`).join('；')}。没有对上的不在上面任何一个数里。`}${listed.length > 0 ? `另有 ${listed.length} 个${both ? ' Claude Code 的' : ''}会话的标题认不出，共 ${valueText(listedCost, 'cost')}，是照对照表认的，已经算在里面。` : ''}`,
    },
    {
      word: '按批、按阶段',
      text: report.ledgerAt === null ? '台账这一次没有读到，所以各任务的批与阶段都没有。'
        : `照台账写下的时刻切，写入常比实际晚几分钟，是约数。台账读到 ${time(report.ledgerAt)}。${bare > 0 ? `${bare} 个任务没有批次数据：台账里没有它们的批，例如接入台账以前做的，或还没有开批。` : ''}`,
    },
    { word: 'Antigravity', text: antigravityText(tally) },
  ];
}

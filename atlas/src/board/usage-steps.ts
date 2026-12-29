// What 用量统计 says of the batches and the phases of the tasks, and of what a task takes (koine/0.4/A03/T03 D3, D4): each beside the figures
// of ./usage-page.ts, whose words it uses. A phase begins when the ledger says so, which is some minutes after it did, so all of it
// is 约数. What was used between the opening of a batch and its first phase is of no phase that anybody could name: it stands by itself.
//
// Without batches in the ledger there are no figures and no 0, but the reason. What a task takes is told by the tasks that were done and that
// the report has from their beginning. Pure.

import { PHASES } from '../../shared/ledger/kinds.ts';
import type { EntityId, Md } from '../../shared/model.ts';
import { HOUR } from '../../shared/usage/forecast.ts';
import { chosenOf, clockOf } from '../../shared/usage/range.ts';
import { amountOf, headOf, medianOf, pick, pickSteps, sumBy, sumOf, type Amount, type Detail, type Filter, type Sum, type Tally, type Unit } from '../../shared/usage/tally.ts';
import { plainTitle } from '../lib/format.ts';
import { spaced } from './board.ts';
import { PHASE_NAME } from './task.ts';
import {
  amountText, bareText, HALF, headIn, isGap, isHalf, led, mostOf, NO_FIGURE, partOf, projectText, shareText, takes, time, uncut, UNIT, valueText, whole, withoutOf, withoutText, type FactOf, type NameOf, type Reading, type Row, type TaskFacts, type Tile, type View,
} from './usage-page.ts';

// --- by batch and by phase ----------------------------------------------------------------------

/** The phases in their order, by the names of the page of a task; the first two are no phase of a batch. */
const PHASE_WORD: Readonly<Record<string, string>> = { ...PHASE_NAME, before: '开批之前', opened: '开了批，还没写阶段' };
const STEPS = ['before', ...PHASES];
/** The one of which nobody can say which phase it was. */
export const VAGUE = 'opened';

/** Why nothing can be said of the batches of a task; undefined where it can. */
export function noBatchText({ report }: Tally, task: EntityId, { standing, batches, opened }: Pick<TaskFacts, 'standing' | 'batches' | 'opened'>): string | undefined {
  const batched = report.tasks.find(t => t.task === task)?.batched ?? null;
  if (batched) return undefined;
  if (batched === null || report.ledgerAt === null) return '没有批次数据：台账这一次没有读到，所以各任务的批与阶段都没有。';
  if (opened) return `没有批次数据：这份数读台账时（${time(Date.parse(report.ledgerAt))}）它还没有开批，下一份里会有。`;
  if (batches > 0) return `没有批次数据：做过 ${batches} 批，台账里没有这几批，例如接入台账以前做的，不知道各用了多少。`;
  if (['done', 'cancelled', 'unknown'].includes(standing)) return '没有批次数据：台账里没有它的批，例如接入台账以前做的。';
  return '还没有开批，用量都在开批之前。';
}
/** What was used in a part of a task's batches: 第 2 批, 审查. `part`: of all, 0 to 1. */
export interface PartLine { key: string; word: string; amount: Amount; value: string; /** — where nobody can say how much it is. */ share: string; part: number }
function partLines(tally: Tally, sums: ReadonlyMap<string, Sum>, unit: Unit, words: readonly (readonly [key: string, word: string])[]): PartLine[] {
  const amounts = words.flatMap(([key, word]) => { const amount = amountOf(tally, sums.get(key), unit); return amount ? [{ key, word, amount }] : []; });
  const all = amounts.reduce((n, a) => n + a.amount.total, 0);
  return amounts.map(a => ({ ...a, value: amountText(a.amount, unit), share: (a.amount.total > 0 || unit === 'output' ? shareText(a.amount.total, all) : undefined) ?? '—', part: all > 0 ? a.amount.total / all : 0 }));
}
/** What a task used in each batch, or in each phase of all of them, whatever is chosen on the page. */
export function partsOf(tally: Tally, { steps }: Detail, unit: Unit, by: 'batch' | 'phase'): PartLine[] {
  const numbers = [...new Set(steps.map(s => s.batch))].sort((a, b) => a - b);
  return partLines(tally, sumBy(steps, s => (by === 'batch' ? String(s.batch) : s.phase)), unit, by === 'batch' ? numbers.map(n => [String(n), n === 0 ? PHASE_WORD.before : `第 ${n} 批`] as const) : STEPS.map(p => [p, PHASE_WORD[p]] as const));
}
export function partsText(tally: Tally, lines: readonly PartLine[], filtered: boolean, nameOf: NameOf): string {
  const most = mostOf(lines, l => l.part), without = withoutOf(lines.map(l => l.amount), nameOf);
  return `${most ? `${/^第/.test(most.word) ? most.word : `“${most.word}”`}用得最多，${takes(most.part, 1)}。` : ''}约数${filtered ? `，是整个任务的，${uncut(tally)}` : ''}${without}。`;
}

const STAGES: readonly (readonly [key: string, word: string, phases: readonly string[]])[] = [
  ['before', PHASE_WORD.before, ['before']], [VAGUE, PHASE_WORD[VAGUE], [VAGUE]], ['implementing', PHASE_WORD.implementing, ['implementing']], ['review', PHASE_WORD.review, ['review']],
  ['merging', '改正、核对、等合并', ['fixing', 'verifying', 'awaiting-owner', 'ready']], ['recording', PHASE_WORD.recording, ['recording']],
];
/**
 * What the tasks of the table used in each of six stages, all together, or why that cannot be said: of a phase the report has no times, so
 * of a time that is chosen there is nothing. undefined without a task.
 */
export function stagesOf(tally: Tally, rows: readonly Row[], view: View, nameOf: NameOf): { lines: PartLine[]; text: string } | undefined {
  const { range, product, accounts, source, unit } = view;
  if (rows.length === 0) return undefined;
  if (range !== 'all') return { lines: [], text: '选了时间就分不出阶段：阶段只有整个任务的数，没有按小时的。' };
  const { report } = tally;
  if (report.ledgerAt === null) return { lines: [], text: '台账这一次没有读到，说不出花在哪个阶段。' };
  const shown = new Set(rows.map(r => r.task)), batched = new Set(report.tasks.filter(t => t.batched && shown.has(t.task)).map(t => t.task)), left = rows.length - batched.size;
  if (batched.size === 0) return { lines: [], text: `这 ${rows.length} 个任务都没有批次数据，说不出花在哪个阶段。` };
  const steps = pickSteps(tally, { product, accounts, source, unit }).filter(s => batched.has(s.session.task!));
  const lines = partLines(tally, sumBy(steps, s => STAGES.find(([, , phases]) => phases.includes(s.phase))?.[0]), unit, STAGES.map(([key, word]) => [key, word] as const));
  const said = ['约数', ...(lines.some(l => l.key === VAGUE) ? ['斜线的一段分不清是哪个阶段'] : []), ...(steps.some(s => s.phase === 'awaiting-owner') ? ['等你批准也算在“等合并”里'] : []), ...(left > 0 ? [`另有 ${left} 个任务没有批次数据，不算在内`] : [])];
  return { lines, text: `${said.join('；')}${withoutOf(lines.map(l => l.amount), nameOf)}。` };
}

// --- what a task takes --------------------------------------------------------------------------

/** The tasks that are done and that the report has from their beginning, each with all that it used, and how many could not be counted. */
export interface Whole {
  tasks: { task: EntityId; title: Md; total: number }[];
  /** Used an account of which nothing says how much of its week that is. */
  blind: number;
  /** Used models without a price alone. */
  free: number;
  /** Nobody can say when it was begun. */
  vague: number;
  /** Used nothing of the one kind of session, or of the one product, that is asked for. */
  without: number;
}
/**
 * Those that were done between these hours and used one of the accounts: each with all that it used, or, of one kind of session or one product, with all of
 * that; one that has used nothing of it is `without`. One of which only a review was found is none of them. When one was done is told by the record that
 * closed it, which the site may not have yet: of all the time, which has no hours here, that is no matter, for it was begun in it.
 */
export function wholeOf(tally: Tally, factOf: FactOf, { product, projects = [], accounts = [], source, ...span }: Filter, unit: Unit): Whole {
  const found: Whole = { tasks: [], blind: 0, free: 0, vague: 0, without: 0 }, [from, to] = [span.from, span.to].map(h => (h === undefined ? undefined : tally.from + h * HOUR));
  const all = sumBy(tally.entries, e => e.session.task ?? undefined), sums = sumBy(pick(tally, { product, source, unit }), e => e.session.task ?? undefined);
  for (const t of tally.report.tasks) {
    const whole = all.get(t.task), head = headOf(tally, t);
    if (!whole || t.first === null || isHalf(head) || (projects.length > 0 && !projects.includes(t.task.split('/')[0])) || (accounts.length > 0 && ![...whole.values()].some(p => accounts.includes(p.account)))) continue;
    const { standing, closedAt, title } = factOf(t.task), at = closedAt === undefined ? NaN : Date.parse(closedAt), amount = amountOf(tally, sums.get(t.task), unit);
    if (standing !== 'done' || !(from === undefined || (at >= from && at < (to ?? Infinity)))) continue;
    if (!head.whole) found.vague++;
    else if (!amount) found.without++;
    else if (amount.unread.length > 0) found.blind++;
    else if (amount.total === 0 && unit !== 'output') found.free++;
    else found.tasks.push({ task: t.task, title, total: amount.total });
  }
  return found;
}
/** Which ones it does not count, and why; `part`: what is counted of each (`partOf`). */
const leftText = ({ quota }: Tally, { blind, free, vague, without }: Omit<Whole, 'tasks'>, part = ''): string[] => [
  ...(without > 0 ? [`另有 ${without} 个没有用${spaced(part)}，不算`] : []),
  ...(blind > 0 ? [quota === 'claude' ? `另有 ${blind} 个用过没有读数的账号，不算` : `另有 ${blind} 个占多少说不准，不算`] : []), ...(free > 0 ? [`另有 ${free} 个没有折算，不算`] : []), ...(vague > 0 ? [`另有 ${vague} 个不知道什么时候开工，不算`] : []),
];

/** What a task takes: the middle one of those that were done in the time, of which the report has the beginning too. Of fewer than 5 it says nothing,
 * and only where there is a figure how the tasks are counted that it is of. */
export function takenTile(tally: Tally, factOf: FactOf, view: View, now: number): Tile {
  const { range, product, projects, accounts, source, unit } = view, part = partOf(tally, { ...view, accounts: [] }), chosen = chosenOf(range, clockOf(tally.report, now)), { from, to } = chosen, tile = { key: 'taken', word: '做完一个任务' };
  if (isGap(chosen)) return { ...tile, ...NO_FIGURE };
  const { tasks, ...left } = wholeOf(tally, factOf, { product, projects, accounts, source, ...(range === 'all' ? {} : { from, to }) }, unit), n = tasks.length, enough = n >= 5, when = range === 'all' ? '' : '这段时间';
  const said = enough ? `${when && `${when}做完、`}从头算起的 ${n} 个，中位数` : n > 0 ? `${when}从头算起又做完的只有 ${n} 个，太少，不算` : `${when}没有从头算起又做完的`;
  // Neither the time nor an account cuts a task; of one kind of session, or of one product, it is that one's part of the whole task.
  const among = accounts.length > 0 ? `用过${accounts.length > 1 ? '所选账号之一' : '这个账号'}的，` : '', cuts = [accounts.length > 0 && '账号', when && '时间'].filter(Boolean).join('与');
  const over = part === undefined ? `${among}算整个任务${among ? '' : '，不按时间切'}` : `${among}不按${cuts}切`;
  return {
    ...tile, value: enough ? valueText(medianOf(tasks.map(t => t.total))!, unit) : '—',
    note: [said, ...(enough && part !== undefined ? [source === 'all' ? `只算它们用 ${led(part)}的部分` : `只算它们的${spaced(part)}`] : []), ...(enough && cuts ? [over] : []), ...leftText(tally, left, part)].join('；'),
  };
}

/** A task beside those of its project that are done and whole, the least first; `text` alone where they are too few, or it has no figure. */
export interface Peers { text: string; note: string; dots: { task: EntityId; title: string; total: number; own: boolean }[]; me: number; median: number }
export function peersOf(tally: Tally, task: EntityId, detail: Detail, factOf: FactOf, unit: Unit, nameOf: NameOf): Peers {
  const project = task.split('/')[0], { tasks, ...left } = wholeOf(tally, factOf, { projects: [project] }, unit), n = tasks.length, facts = factOf(task), bare = bareText(detail);
  const own = amountOf(tally, sumOf(detail.entries), unit), median = medianOf(tasks.map(t => t.total)), none = { note: '', dots: [], me: 0, median: 0 };
  const others = leftText(tally, left, partOf(tally, { product: 'all', accounts: [], source: 'all', unit })).map(l => `；${l}`).join('');
  if (bare) return { ...none, text: `${bare}，不拿来比。` };
  if (n < 3 || !median) return { ...none, text: `${n > 0 ? `${projectText(project)} 从头算起又做完的只有 ${n} 个，不拿来比` : `${projectText(project)} 还没有从头算起又做完的任务，不拿来比`}${others}。` };
  if (!own || (own.total === 0 && unit !== 'output')) return { ...none, text: `它${own ? amountText(own, unit) : '没有用量'}，比不了。` };
  const times = own.total / median, half = isHalf(headIn(tally, tally.report.tasks.find(t => t.task === task))), without = withoutText(own, nameOf);
  const more = [half && `它${HALF}，实际更多`, without && `它的数${without}`, !['done', 'cancelled'].includes(facts.standing) && '它还没做完，会再涨'].filter(Boolean);
  const among = tasks.some(t => t.task === task), dots = [...tasks.map(t => ({ ...t, title: plainTitle(t.title), own: t.task === task })), ...(among ? [] : [{ task, title: plainTitle(facts.title), total: own.total, own: true }])];
  return {
    text: `是 ${projectText(project)} 做完的 ${n} 个任务中位数（${valueText(median, unit)}）的 ${times < 0.05 ? '不到 0.1' : times < 9.95 ? times.toFixed(1) : whole(times)} 倍。${more.length > 0 ? `${more.join('；')}。` : ''}`,
    note: `一个点是 ${projectText(project)} 一个从头算起又做完的任务，共 ${n} 个；${among ? '' : '另加'}实心的是这一个${others}。`,
    dots: dots.sort((a, b) => a.total - b.total), me: own.total, median,
  };
}
export const readDot = ({ title, total, own }: Peers['dots'][number], unit: Unit): Reading => ({ title: own ? `这一个：${title}` : title, lines: [{ key: 'all', label: UNIT[unit].column, value: valueText(total, unit) }] });

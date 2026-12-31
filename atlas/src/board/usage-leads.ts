// What 用量统计 says of the projects' own sessions along the time (koine/0.4/A03/T03 D5): a line for each project, all on one scale, by the hour or by the
// day, with the part pale that was used before the project had a session for a task, for in it is what those tasks used. The words
// are those of ./usage-page.ts, the places ./usage-chart.ts. A review of a project, or what else Antigravity did for it, and nobody knows for which task, stands with them (T04 D4). Pure.

import { HOUR } from '../../shared/usage/forecast.ts';
import { stretchText, type Range } from '../../shared/usage/range.ts';
import { amountOf, cellsIn, detailOf, isOwn, isTask, productOf, sumOf, type Amount, type Cell, type Detail, type Entry, type Lane, type Source, type Tally, type Totals } from '../../shared/usage/tally.ts';
import {
  amountText, besideText, besideWords, cellTitle, EARLY, gapText, hoursText, isPart, led, mostOf, onlyProject, partText, projectText, rangeText, splitLines, takes, time, tokens, uncut, valueText, whose, withoutOf, type Line, type NameOf, type Reading, type Stretch, type View,
} from './usage-page.ts';

/** As many hours as can be seen: 7 days, and the hour that is not over. */
const MOST = 7 * 24 + 1;
/** By the hour where that can be seen, unless the address says otherwise; `why`: why it cannot. */
export function stepOf(tally: Tally, { span }: Pick<Stretch, 'span'>, { range, step }: { range: Range; step?: View['step'] }): { by: 'hour' | 'day'; why?: string } {
  if (span.to - span.from <= MOST) return { by: step ?? 'hour' };
  return { by: 'day', why: `${range === 'all' ? '“全部”' : '这一段'}有 ${cellsIn(tally, span, 'day').length} 天，按小时画不下，只能按天；要按小时，上面的“时间”选不超过 7 天的。` };
}
/** Without how many projects, where of one there may be no such session, but only what was done for it beside one. */
export function leadsTitle(lanes: readonly Lane[], view: View, beside: Totals['beside'] = {}): string {
  const project = onlyProject(view);
  return project ? `${projectText(project)} 的项目会话` : lanes.length > 0 && !beside.leads ? `${lanes.length} 个项目的项目会话，按时间` : '项目会话，按时间';
}
/** What there is to say of them: who has the most, how much of it was used while the tasks were done there too, when it was the busiest after that, and
 * how much of it was done beside them (`beside`, of `totalsOf`). */
export function leadsText(tally: Tally, lanes: readonly Lane[], cells: readonly Cell[], course: readonly (Amount | undefined)[], view: View, nameOf: NameOf, now: number, beside: Totals['beside'] = {}): string {
  const { unit, source } = view, project = onlyProject(view), sum = (of: (l: Lane) => number) => lanes.reduce((n, l) => n + of(l), 0), all = sum(l => l.all.total), early = sum(l => l.early?.total ?? 0);
  if (lanes.length === 0) return `${gapText(tally, view.range, now) ?? `${whose(tally, view, nameOf)}${led(rangeText(tally, view.range, now))}没有项目会话的用量`}。`;
  const without = withoutOf(lanes.map(l => l.all), nameOf);
  if (all === 0) {
    const none = unit === 'output' ? '没有输出' : amountText(lanes.find(l => l.all.unread.length > 0)?.all ?? lanes[0].all, unit);
    return none === '说不准' ? '有用量，占周额度多少说不准。' : `有用量，但${none}。`;
  }
  const most = mostOf(lanes, l => l.all.total), mixed = lanes.filter(l => (l.early?.total ?? 0) > 0), agents = partText({ agents: sum(l => l.all.agents), total: all }, source);
  const later = course.map((a, i) => Math.max(0, (a?.total ?? 0) - sum(l => l.before[i]?.total ?? 0))), busy = mostOf(later.map((v, i) => ({ v, i })), x => x.v);
  return [
    most && `${projectText(most.project)} 最多，${takes(most.all.total, all)}`,
    early > 0 && `画淡的一段（${valueText(early, unit)}，占其中${takes(early, all).slice(1)}）是${project ? '它' : mixed.length === 1 ? ` ${projectText(mixed[0].project)} ` : '各项目'}开出第一个任务会话之前用的，里面混有做任务的用量，有多少没有查到`,
    busy && `${early > 0 ? '不算这一段，' : ''}最忙的${cells[busy.i].to - cells[busy.i].from === 1 ? `一个小时从 ${time(tally.from + cells[busy.i].from * HOUR)} 起` : `一天是 ${cells[busy.i].day.slice(5)}`}，${valueText(busy.v, unit)}`,
    besideText(beside, 'leads', unit),
    agents ? `子代理用掉 ${agents}${without}` : without && `这些数${without.slice(1)}`,
  ].filter(Boolean).join('。') + '。';
}
/** What they used in the stretch before, where they used nothing in the chosen one and so have no chart to show it in; undefined where that is nothing too. */
export function beforeText(tally: Tally, { chosen: { before }, clock }: Stretch, earlier: readonly Entry[], { unit }: View, nameOf: NameOf): string | undefined {
  const a = amountOf(tally, sumOf(earlier.filter(e => !isTask(e))), unit);
  if (!before || !a) return undefined;
  const value = unit === 'output' ? tokens(a.total) : amountText(a, unit), used = a.total > 0 || unit === 'output' ? `用了${/^[$\d]/.test(value) ? ' ' : ''}${value}` : `${value === '说不准' ? '占周额度多少' : ''}${value}`;
  return `上一时段（${stretchText(before, clock)}${before.from < 0 ? `，数从 ${tally.days[0].slice(5)} 起` : ''}）${used}${withoutOf([a], nameOf)}。`;
}
/** What there is to know of a project's line: 子代理 64% · 还没有任务. When it opened its first session for a task stands here by the day alone: by the hour it is at the upright line. */
export function laneText(tally: Tally, entries: readonly Entry[], { project, all }: Lane, cells: readonly Cell[], by: 'hour' | 'day', source: Source): string {
  const first = tally.opened.get(project), at = by === 'day' ? openedAt(tally, project, cells)?.at : undefined;
  const own = entries.filter(e => !isTask(e) && e.session.project === project), research = own.filter(e => e.session.work === 'research').length, its = own.filter(e => !isOwn(e.session)), agents = partText(all, source);
  return [agents && `子代理 ${agents}`, first === undefined && '还没有任务', at && `${at} 起有任务会话`, first !== undefined && first <= 0 && cells[0].from === 0 && '一开始就有任务会话', research > 0 && (research === own.length ? '立项研究' : '含立项研究'), its.length > 0 && `${its.length === own.length ? '只有' : '含'} ${besideWords(its.map(e => e.session), '会话')}`].filter(Boolean).join(' · ');
}
/** When a project opened its first session for a task: `hour` is where the pale part ends. undefined where that is not within what is shown. */
export function openedAt(tally: Tally, project: string, cells: readonly Cell[]): { hour: number; at: string } | undefined {
  const hour = tally.opened.get(project), at = tally.report.projects.find(p => p.project === project)?.firstTask;
  return hour !== undefined && at && hour > cells[0].from && hour <= cells.at(-1)!.to ? { hour, at: time(at) } : undefined;
}
/** What all the lines say of one column. `previous`: what stands against all of them together. */
export function readLanes(tally: Tally, cell: Cell, i: number, lanes: readonly Lane[], course: readonly (Amount | undefined)[], { unit, source }: Pick<View, 'unit' | 'source'>, previous?: Line): Reading {
  const early = lanes.reduce((n, l) => n + (l.before[i]?.total ?? 0), 0), one = lanes.length === 1 ? lanes[0].project : undefined;
  return {
    title: cellTitle(tally, cell),
    lines: [
      { key: 'all', label: '合计', value: amountText(course[i], unit) },
      ...(previous ? [previous] : []),
      ...(early > 0 ? [{ key: 'before', label: EARLY, value: valueText(early, unit) }] : []),
      ...(one ? [] : lanes.flatMap(({ project, cells }): Line[] => (cells[i] ? [{ key: project, label: projectText(project), value: amountText(cells[i], unit), project }] : []))),
      ...(source === 'all' ? splitLines(course[i], unit, one) : []),
    ],
  };
}
/** What a project's own sessions used in all, with what was done for it beside them and for no task that is known, whatever is chosen. */
export function wholeProject(tally: Tally, project: string): Detail | undefined {
  const all = tally.sessions.filter(s => s.project === project && s.task === null);
  return all.length > 0 ? detailOf(tally, all) : undefined;
}
export function wholeText(tally: Tally, project: string, { sessions }: Detail, view: View): { title: string; text: string } {
  const minutes = tally.report.projects.find(p => p.project === project)?.active ?? 0, own = sessions.filter(isOwn).length, theirs = sessions.filter(s => s.work === 'review' && productOf(s.account) === 'claude').length, its = sessions.length - own - theirs, all = `从 ${time(tally.from).slice(0, 5)} 起的全部${isPart(view) ? `，${uncut(tally)}` : ''}。`;
  const beside = [theirs > 0 && `Claude Code 的 ${theirs} 个审查`, its > 0 && `Antigravity 的 ${its} 个会话`].filter(Boolean).join('和 ');
  if (own === 0) return { title: `${projectText(project)} 没有查到项目会话`, text: `${all}只有 ${beside}，认得出是这个项目的，认不出是哪个任务的。` };
  return {
    title: `${projectText(project)} 的${own > 1 ? ` ${own} 个项目会话合起来` : '项目会话，整段的细账'}`,
    text: `${all}${beside ? `连同 ${beside}，认得出是这个项目的，认不出是哪个任务的。` : ''}活动 ${hoursText(minutes)} 小时，${beside ? '只看它自己的会话，' : ''}隔 10 分钟以上的空当按 10 分钟算。`,
  };
}

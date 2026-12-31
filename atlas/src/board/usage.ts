// What 会话与用量 says of the weekly quotas (koine/0.4/A01/T03 D4): the accounts in their three groups, each with what its
// reading says of the rest of its week (shared/usage/forecast.ts), and every sentence about them. Pure; the time is given.
// The rules are progress/data/koine-0.4/a01-t03-quota.tsv, by whose numbers the comments go, and what the page has is
// a01-t03-pages.tsv. What was not read says so with its reason: it is told neither as used up nor as left.

import { ACTIVE_PROJECTS, PROJECT } from '../../shared/config.ts';
import {
  comingOf, DAY, fiveOf, forecast, hasRoom, HOUR, spansOf, usedAt, WEEK, type Course, type Forecast, type Reading, type State,
} from '../../shared/usage/forecast.ts';
import { dayOf, formatTime } from '../lib/format.ts';
import { spaced } from './board.ts';
import { accountName, type AccountReading, type AntigravityReading, type GroupReading, type SessionsView } from './sessions.ts';

export type GroupId = 'claude' | GroupReading['id'];
/** One quota of one account. */
export interface Line {
  /** Its own among all. */
  key: string;
  group: GroupId;
  name: string;
  short?: string | null;
  reading: Reading;
  f: Forecast;
  /** How Antigravity's other quota stands, the one of 5 hours. */
  five?: string;
  /** Of a Claude account: what its sessions work on. */
  work?: string;
}
export interface Group { id: GroupId; name: string; lines: Line[] }

const GROUP: Readonly<Record<GroupId, string>> = { claude: 'Claude Code', gemini: 'Antigravity：Gemini', '3p': 'Antigravity：Claude 与 GPT' };
/** After the account's name where the groups are not apart. */
const MODELS: Readonly<Record<GroupId, string>> = { claude: '', gemini: '（Gemini）', '3p': '（Claude 与 GPT）' };

const ms = (t: string | null | undefined): number | null => (t ? Date.parse(t) : null);
const lastOf = (used: number | null | undefined, at: string | null | undefined): Reading['last'] => (typeof used === 'number' && at ? { used, at: Date.parse(at) } : null);

/** The groups with their accounts, in the order of the report; Antigravity's only where the collector is set to read it. */
export function usageOf(view: SessionsView, now: number): Group[] {
  const google = view.antigravity ?? [];
  return [
    { id: 'claude', name: GROUP.claude, lines: view.accounts.map(a => claudeLine(view, a, now)) },
    ...(google.length > 0 ? (['gemini', '3p'] as const).map(id => ({ id, name: GROUP[id], lines: google.map(a => googleLine(a, id, now)) })) : []),
  ];
}
/** How much of the week each Claude account has used, by its name in the report (账号 3); of one that was not read nothing. */
export const weekTexts = (view: SessionsView, now: number): Map<string, string> => new Map(view.accounts.flatMap((a): [string, string][] => {
  const { used, resets } = claudeLine(view, a, now).f;
  return used === undefined ? [] : [[a.name, `本周用了 ${percent(used)}${resets === undefined ? '' : `，${when(resets, now)} 重置`}`]];
}));
/** Whether the report is of a collector that says neither what was used in the last days nor Antigravity (28). */
export const isOld = (view: SessionsView): boolean => view.missing === undefined && view.antigravity === undefined;

function claudeLine(view: SessionsView, a: AccountReading, now: number): Line {
  const reading: Reading = { used: a.week, resets: ms(a.resets), at: ms(a.usageAt), hours: a.hours, why: a.usageWhy, last: lastOf(a.lastWeek, a.lastAt) };
  return { key: a.name, group: 'claude', name: a.name, short: a.short, reading, f: forecast(reading, now), work: workOf(view, accountName(a)) };
}
function googleLine(a: AntigravityReading, id: GroupReading['id'], now: number): Line {
  const g = a.groups.find(x => x.id === id);
  const reading: Reading = {
    // A reading that does not have the group cannot be told.
    used: g?.week ?? null, resets: ms(g?.resets), at: ms(a.at), hours: g?.hours ?? null, why: a.why ?? (g ? null : 'unreadable'), last: lastOf(g?.lastWeek, a.lastAt),
  };
  const f = forecast(reading, now);
  return { key: `${a.name} ${id}`, group: id, name: a.name, short: a.short, reading, f, ...(g && f.at !== undefined ? { five: fiveText(g, now) } : {}) };
}

/** `在做：krepi 2、kosmo 1`: the projects by the names of its sessions, with how many each has. One that leads a project only gives out work. */
function workOf(view: SessionsView, account: string): string {
  if (view.unread.includes(account)) return '会话读不到';
  const rows = [...view.yours, ...view.others].filter(r => r.account === account && !r.leads && !r.closed);
  const said = ACTIVE_PROJECTS.map(p => [p, rows.filter(r => r.project === p).length] as const).filter(([, n]) => n > 0).map(([p, n]) => `${PROJECT[p]?.label ?? p} ${n}`);
  return said.length > 0 ? `在做：${said.join('、')}` : '没有任务会话';
}

/** 43%; what is not quite nothing or all of it is not rounded to that. */
export function percent(v: number): string {
  const whole = Math.round(v);
  if (whole === 0 && v > 0) return `${Math.max(0.1, Math.round(v * 10) / 10)}%`;
  return whole === 100 && v < 100 ? `${Math.floor(v * 10 + 1e-6) / 10}%` : `${whole}%`;
}

const BESIDE: Readonly<Record<number, string | undefined>> = { [-1]: '昨天', 0: '今天', 1: '明天' };
/** 今天 14:15, 明天 09:00, 12-28 14:15: in the site's time zone. */
export function when(t: number, now: number): string {
  const [day, clock] = formatTime(new Date(t).toISOString()).split(' ');
  const ahead = Math.round((Date.parse(day) - Date.parse(dayOf(new Date(now)))) / DAY);
  return `${BESIDE[ahead] ?? (Math.abs(ahead) > 300 ? day : day.slice(5))} ${clock}`;
}
/** A time that was worked out. */
export const about = (t: number, now: number): string => `约${spaced(when(t, now))}`;

/** How much longer: 4 天 23 小时. */
function left(time: number): string {
  const minutes = Math.max(0, Math.floor(time / 60_000)), hours = Math.floor(minutes / 60), days = Math.floor(hours / 24);
  if (hours < 1) return `${minutes} 分钟`;
  return days < 1 ? `${hours} 小时` : `${days} 天${hours % 24 > 0 ? ` ${hours % 24} 小时` : ''}`;
}

/** The states in words (7), and how each is to be taken. */
export const STATE: Readonly<Record<State, { word: string; level: 'good' | 'warn' | 'bad' | 'none' }>> = {
  'signed-out': { word: '没有登录', level: 'none' }, unread: { word: '没有读数', level: 'warn' }, reset: { word: '刚重置，等新读数', level: 'none' },
  plain: { word: '', level: 'none' }, unused: { word: '没有在用', level: 'none' }, gone: { word: '几乎用完', level: 'bad' },
  new: { word: '刚开始用，还说不准', level: 'none' }, 'runs-out': { word: '会提前用完', level: 'warn' }, near: { word: '接近上限', level: 'warn' }, lasts: { word: '够用到重置', level: 'good' },
};

/** When the quota is given anew and how long that is; of a week that is not known to go on, nothing. */
export function resetText({ state, resets }: Forecast, now: number): string | undefined {
  if (['signed-out', 'unread', 'reset', 'unused'].includes(state)) return undefined;
  return resets === undefined ? '重置时间没有读数' : `${when(resets, now)} 重置 · 还有 ${left(resets - now)}`;
}

/** Where a pace leads to; undefined where nothing says when the week ends and nothing is used. */
export const lead = ({ out, end }: Course, now: number): string | undefined =>
  (out !== undefined ? `${about(out, now)} 用完` : end !== undefined ? `到重置时约 ${percent(end)}` : undefined);
/** What the pace of the last 6 hours leads to, where that is worth a word (6). Of an hour that was not read it is not said that nothing was used in it. */
export function sixText({ six, known6 = 0 }: Forecast, now: number): string | undefined {
  if (!six) return undefined;
  const to = lead(six, now);
  return six.pace === 0 ? (known6 < 6 ? `近 6 小时里读得到的 ${known6} 个小时没有用` : '近 6 小时没有用') : to && `照近 6 小时，${to}`;
}

/** What is to come of it, in a sentence that stands by itself. */
export function courseText(f: Forecast, now: number): string {
  const { state, day, resets } = f, to = day && lead(day, now), six = sixText(f, now), and = six ? `；${six}` : '';
  switch (state) {
    case 'signed-out': return '没有登录，不推算';
    case 'unread': return '没有读数，不推算';
    case 'plain': return '不推算';
    case 'gone': return `几乎用完${resets === undefined ? '' : `，等${spaced(when(resets, now))} 重置`}`;
    case 'new': return [STATE.new.word, [to && `照近 24 小时的速度，${to}`, six].filter(Boolean).join('；')].filter(Boolean).join('：');
    case 'runs-out': return `照近 24 小时的速度，${to}${and}`;
    case 'near': return `接近上限，${to}${and}`;
    case 'lasts': return `照近 24 小时的速度，够用到重置，那时约 ${percent(day!.end!)}${and}`;
    default: return STATE[state].word;
  }
}

/** Why nothing can be said yet of a week that has just begun to be used (14, 27). */
export function fewText({ state, busy = 0, known = 0 }: Forecast): string | undefined {
  if (state !== 'new') return undefined;
  if (known < 12) return known === 0 ? '近 24 小时里没有别的读数' : `近 24 小时里只有 ${known} 个小时读得到`;
  if (known < 24) return busy === 0 ? `近 24 小时里读得到的 ${known} 个小时没有用` : `近 24 小时里读得到 ${known} 个小时，其中 ${busy} 个小时在用`;
  return busy === 0 ? '近 24 小时没有用' : `近 24 小时里只有 ${busy} 个小时在用`;
}

const WHY: Readonly<Record<NonNullable<Reading['why']>, string>> = {
  expired: '登录过期了，用这个号运行一次就恢复', 'signed-out': '没有登录', closed: 'Antigravity 的 App 没有开', unreadable: '用量读不出来', old: '读数太旧', none: '还没有读过',
};
/** Why there is no reading, and what was read last (15, 16, 22); undefined where there is one. */
export function unreadText({ state, why, last }: Forecast, now: number): string | undefined {
  const then = last && `已用 ${percent(last.used)}，${when(last.at, now)}`;
  if (state === 'signed-out') return then ? `上次登录时读到${then}，不算现在的` : '没有以前的读数';
  if (state === 'reset') return then && `重置前读到${then}`;
  if (state !== 'unread') return undefined;
  const none = !why || why === 'none';
  return `${none && then ? '没有新的读数' : WHY[why ?? 'none']}${then ? `；上一次读到${then}` : ''}`;
}

function fiveText({ five, fiveResets }: GroupReading, now: number): string {
  if (five === null) return '5 小时额度：没有读数';
  const resets = ms(fiveResets), used = `已用 ${percent(five)}${resets === null ? '' : `，${when(resets, now)} 重置`}`;
  return `5 小时额度：${{ unused: '没有在用', reset: '刚重置，等新读数', near: `接近上限，${used}`, lasts: used }[fiveOf(five, resets, now)]}`;
}

/** The whole group in a line: `1 个几乎用完，1 个约明天 14:15 用完，2 个够用到重置`; those that run out in the order in which they do. */
export function groupText({ lines }: Group, now: number): string {
  const of = (state: State) => lines.filter(l => l.f.state === state);
  const said = ([['unread', '没有读数'], ['gone', '几乎用完'], ['runs-out', ''], ['near', '接近上限'], ['lasts', '够用到重置'], ['new', '还说不准'], ['reset', '刚重置'], ['unused', '没有在用'], ['signed-out', '没有登录']] as const)
    .flatMap(([state, word]) => (state === 'runs-out' ? of(state).sort((a, b) => a.f.day!.out! - b.f.day!.out!).map(l => `1 个${lead(l.f.day!, now)}`) : of(state).length > 0 ? [`${of(state).length} 个${word}`] : []));
  return said.join('，') || (lines.length === 0 ? '没有读数' : '');
}

/** How old the readings are at most, of those that count. */
export function freshText(groups: readonly Group[], now: number): string | undefined {
  const at = groups.flatMap(g => g.lines.flatMap(l => l.f.at ?? []));
  return at.length > 0 ? `读数是 ${Math.max(1, Math.ceil((now - Math.min(...at)) / 60_000))} 分钟以内的` : undefined;
}

/** What happens in the next days, the first first (接下来几天). */
export interface Next { key: string; time: string; what: string; more?: string }
export function nextOf(groups: readonly Group[], now: number): Next[] {
  const lines = groups.flatMap(g => g.lines), claude = lines.filter(l => l.group === 'claude');
  return comingOf(lines.map(l => l.f)).map(({ at, who, what }): Next => {
    const l = lines[who], room = claude.filter(x => hasRoom(x.f, at)), mine = l.group === 'claude';
    const more = what === 'out' ? [sixText(l.f, now), mine && (room.length > 0 ? `还能用${spaced(namesOf(room))}` : '读到的账号都用完了')]
      : l.f.state === 'gone' || l.f.state === 'runs-out' ? [`又能用了${mine ? `，这时能用 ${room.length} 个` : ''}`] : [];
    const said = more.filter(Boolean).join('；');
    return {
      key: `${l.key} ${what}`, time: what === 'out' ? about(at, now) : when(at, now), what: `${accountName(l)}${MODELS[l.group] || ' '}${what === 'out' ? '用完' : '重置'}`, ...(said ? { more: said } : {}),
    };
  });
}

/** `Claude Code 1 · alpha、4 · delta`. */
const namesOf = ([first, ...others]: readonly Line[]): string => [accountName(first), ...others.map(numberOf)].join('、');
const numberOf = (l: Line): string => accountName(l).replace(/^Claude Code /, '');

/** Which Claude accounts have room left, from now for 7 days, part by part. */
export interface Room { from: number; to: number; time: string; count: number; names: string; /** The numbers and the short names alone, for a narrow place. */ short: string }
export function roomsOf(groups: readonly Group[], now: number): Room[] {
  const lines = groups[0].lines, list = lines.map(l => l.f);
  const outs = new Set(comingOf(list).filter(c => c.what === 'out').map(c => c.at));
  return spansOf(list, now, now + WEEK).map(({ from, to, who }, i): Room => {
    const of = who.map(n => lines[n]);
    return { from, to, time: i === 0 ? '现在' : `${outs.has(from) ? about(from, now) : when(from, now)} 起`, count: of.length, names: of.length > 0 ? namesOf(of) : '', short: of.map(numberOf).join('、') };
  });
}
const unreadIn = (groups: readonly Group[]): number => groups[0].lines.filter(l => l.f.state === 'unread').length;

/** How many can be used now and from when it is another number; of accounts none of which was read, that nobody can say. */
export function roomText(groups: readonly Group[], now: number): string {
  const unread = unreadIn(groups), all = groups[0].lines.length;
  if (unread === all) return 'Claude 账号都没有读数，说不出现在能用几个';
  const [first, next] = roomsOf(groups, now);
  return [
    `现在能用 ${first.count} 个 Claude 账号${first.count > 0 ? `：${first.names}` : ''}`, ...(next ? [`${next.time} ${next.count} 个`] : []),
    ...(unread > 0 ? [`${unread} 个没有读数，不算在内`] : []),
  ].join('；');
}
/** By what the count is reckoned, in a line. */
export const ROOM_NOTE = '照各自近 24 小时的速度推算，没有算活转过来';
/** What the count leaves out, sentence by sentence. */
export function roomNotes(groups: readonly Group[]): string[] {
  return [
    '一个号用完以后，它的活会转到别的号，别的号会用得更快，这里没有算。',
    ...groups[0].lines.filter(l => l.f.state === 'new').map(l => `${accountName(l)} ${fewText(l.f)}，也算在能用的里面，但说不准。`),
    ...(unreadIn(groups) > 0 ? ['没有读数的不算在内。'] : []),
  ];
}

/** The hours the reader goes through: the whole ones of the last 2 days and the next 7, and between them now (0). */
export const FIRST = -48, LAST = 168;
export const hourAt = (step: number, now: number): number => (step === 0 ? now : ((step < 0 ? Math.ceil : Math.floor)(now / HOUR) + step) * HOUR);
/** The step whose hour is nearest to `t`. */
export const stepAt = (t: number, now: number): number => {
  const near = Math.round((t - now) / HOUR);
  const [first] = [near - 1, near, near + 1].sort((a, b) => Math.abs(hourAt(a, now) - t) - Math.abs(hourAt(b, now) - t));
  return Math.min(LAST, Math.max(FIRST, first));
};

/** What each account had used at an hour, or will have at the pace of the last 24. */
export interface Readout { time: string; rows: { key: string; name: string; value: string }[] }
export function readoutOf(groups: readonly Group[], step: number, now: number): Readout {
  const t = hourAt(step, now);
  return {
    time: step === 0 ? `现在，${when(t, now)}` : `${when(t, now)}${step > 0 ? '，推算' : ''}`,
    rows: groups.flatMap(g => g.lines.map(l => ({ key: l.key, name: lineName(l), value: valueAt(l, t, now) }))),
  };
}
/** `Claude Code 3 · north-2`, `Antigravity 1 · alpha（Gemini）`: where the groups are not apart. */
export const lineName = (l: Line): string => `${accountName(l)}${MODELS[l.group]}`;
function valueAt({ reading, f }: Line, t: number, now: number): string {
  const known = usedAt(reading, f, t, now);
  switch (known.what) {
    case 'read': return percent(known.used);
    case 'course': return `${known.used >= 100 ? '用完' : `约 ${percent(known.used)}`}${f.state === 'new' ? '，说不准' : ''}`;
    case 'next': return '新的一周';
    case 'unread': return f.state === 'signed-out' ? '没有登录' : f.state === 'reset' && t > f.at! ? '等新读数' : '没有读数';
    case 'unsaid': return f.state === 'gone' || f.state === 'unused' ? STATE[f.state].word : '不推算';
  }
}

// The overview's 异常条 (koine/0.4/A01/T00 D2, koine/0.4/A01/T03 D1): the six things that are wrong now, a project's session that is
// to be handed over before it cannot go on (koine/0.4/A03/T01), and what cannot be seen from here, which is never told as nothing
// wrong. Pure: the time is given.

import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { EntityId } from '../../shared/model.ts';
import type { Atlas } from '../data/atlas.ts';
import { RECENT } from '../data/live.ts';
import { formatTime } from '../lib/format.ts';
import type { Source } from './board.ts';
import { ciOf, failedText, githubOf, repoName } from './github.ts';
import type { leadAlerts } from './handoff.ts';
import { launcherOf, type LauncherNow } from './launcher.ts';
import { accountName, accountOf, sessionsOf, type SessionsView } from './sessions.ts';
import { eventsOf, lastEvent, type BoardLive } from './steps.ts';
import { lineName, unreadText, usageOf, type Line } from './usage.ts';

/** The classes of alerts, in the order they are shown: first what makes all the rest old, then what has its time and waits for the owner alone. */
export const ALERT_KINDS = ['mac', 'updates', 'handoff', 'reject', 'ci', 'quota', 'export'] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

export interface AlertItem {
  /** What it is, and what a phone need not show whole. */
  text: string;
  detail?: string;
  /** Where it leads: an entity's page, another page of the site, or an address outside it. */
  entity?: EntityId;
  to?: string;
  href?: string;
  source?: Source;
}
export interface Alert {
  kind: AlertKind;
  /** The line for all of them, when there are several. */
  title: string;
  items: AlertItem[];
}
export interface Alerts {
  alerts: Alert[];
  /** What this page does not know, each a few words. */
  unseen: string[];
  /** That it takes `leadAlerts` to say all of it, which was not given. */
  asks?: true;
}

/** What `failingUpdates` (src/data/pusher.ts) says of the topic `status`: null below its threshold. */
export interface FailedUpdates { failures: number; since: string | null; error: string | null }

/** The Mac's silence after which the server says `offline`, and the page that it has heard nothing yet (SILENCE in deploy/atlas_server/signals.py). */
const SILENCE = 300_000;

type MacTopic = { state: 'unknown'; since: string } | { state: 'online' } | { state: 'offline'; last: string };

/** What is wrong at `now` (milliseconds); while the channel is interrupted, at its last answer. `handoffs`: ./handoff.ts, once it is loaded. */
export function alertsOf(atlas: Atlas, live: BoardLive, updates: FailedUpdates | null, now: number, handoffs?: typeof leadAlerts): Alerts {
  const at = live.heard ?? now, view = sessionsOf(atlas, live), groups = usageOf(view, at), lines = groups.flatMap(g => g.lines), launcher = launcherOf(live);
  const alerts: Alert[] = [];
  const unseen: string[] = [];
  const add = (kind: AlertKind, title: string, items: AlertItem[]) => {
    if (items.length > 0) alerts.push({ kind, title, items });
  };

  const mac = live.topics.mac as MacTopic | undefined;
  if (mac?.state === 'offline') add('mac', '', [{ text: `这台 Mac 已 ${span(at, mac.last)}没有联系服务器，对账与上站都停着` }]);
  else if (mac?.state !== 'online') {
    const waited = mac ? at - Date.parse(mac.since) : 0;
    unseen.push(mac && waited > SILENCE ? `服务启动 ${span(at, mac.since)}，还没有收到 Mac 的联系` : '还不知道 Mac 在不在线');
  }

  // While the Mac is silent every account is, for the one reason that is told already.
  if (mac?.state !== 'offline') {
    const unread = quotas(view, lines, at);
    add('quota', `${unread.length} 个号的额度读不到`, unread);
  }

  const asks = mayEnd(view, launcher, lines) && !handoffs, leads = handoffs?.(view, launcher, groups, at, (live.topics.commands as { why?: string } | undefined)?.why === 'silent') ?? [];
  add('handoff', `${leads.length} 个项目会话该交接了`, leads);
  if (asks) unseen.push('还没有算出项目会话要不要交接');

  add('export', '台账导出落后于 main', atlas.core.diagnostics.filter(d => d.code === 'ledger-export-lag').map(d => ({
    text: '台账导出落后于 main，刚合并的记录可能还没有对账', to: '/quality', source: { src: d.src },
  })));

  const rejected = rejections(atlas, live);
  add('reject', `对账驳回 ${rejected.length} 处`, rejected);
  if (!live.projection) unseen.push('还没有读到台账');
  else if (!live.recent && live.projection.seq > 0) unseen.push('还没有读到最近的事件，对账驳回与可以关闭的任务可能不全');
  else if (live.recent && live.recent.after > 0 && !rejected.some(i => i.text.includes(LOOKED))) unseen.push(`对账驳回${LOOKED}`);

  const { topic, missing } = githubOf(live);
  if (missing) unseen.push(missing);
  if (topic) {
    const failed = [
      ...topic.mains.map(m => ({ repo: m.repo, checks: m.checks, where: `${repoName(m.repo)} 的 main`, href: `https://github.com/${m.repo}/commit/${m.head}` })),
      ...topic.pulls.filter(p => p.state === 'open').map(p => ({ repo: p.repo, checks: p.checks, where: `${repoName(p.repo)}#${p.number}`, href: `https://github.com/${p.repo}/pull/${p.number}` })),
    ].filter(c => ciOf(c.checks, true).state === 'failed');
    add('ci', `CI 没过 ${failed.length} 处`, failed.map(c => ({ text: `CI 没过：${c.where}（${failedText(c.checks)}）`, href: c.href })));
    // A main of which nothing failed has not passed when some of its checks were cancelled, or none has run.
    const blind = topic.repos.filter(r => !r.checks);
    const rest = topic.mains.filter(m => !blind.some(r => r.repo === m.repo) && m.checks.failures === 0);
    const cut = rest.filter(m => m.checks.cancelled > 0), none = rest.filter(m => m.checks.total === 0);
    if (cut.length > 0) unseen.push(`${named(cut)}的 main 有${cut.length === 1 ? ` ${cut[0].checks.cancelled} 项` : ''}检查没跑完`);
    if (none.length > 0) unseen.push(`${named(none)}的 main 上还没有检查`);
    if (blind.length > 0) unseen.push(`${named(blind)}的 CI 读不到`);
  }

  if (updates) add('updates', '', [{ text: `数据更新连续失败 ${updates.failures} 次${updates.since ? `，自 ${formatTime(updates.since)}` : ''}`, detail: updates.error ?? undefined }]);
  alerts.sort((a, b) => ALERT_KINDS.indexOf(a.kind) - ALERT_KINDS.indexOf(b.kind));
  return { alerts, unseen, ...(asks && { asks }) };
}

/** Whether a project's session has a number by which it may have to be handed over: how full its context is, or a quota that is used up, or will be before it is given anew. */
function mayEnd(view: SessionsView, launcher: LauncherNow, lines: readonly Line[]): boolean {
  const ends = (account: string) => lines.some(l => accountName(l) === account && (l.f.state === 'gone' || (l.f.day?.out ?? l.f.six?.out) !== undefined));
  return ((launcher.is === 'on' && launcher.leads) || []).some(l => l.context !== undefined || ends(accountOf(view, l.account))) || [...view.yours, ...view.others].some(r => r.leads && !r.app && ends(r.account));
}

/** Why a quota that was to be read has no reading. That an account is signed out, its app shut or it was never read is no fault. */
const FAULTS: readonly string[] = ['expired', 'unreadable', 'old'];

/** The accounts whose quota cannot be read, each once, though one of Antigravity's has two; none that the Mac has not told of. */
function quotas(view: SessionsView, all: readonly Line[], at: number): AlertItem[] {
  if (view.silent) return [];
  const lines = all.filter(l => l.f.state === 'unread' && FAULTS.includes(l.f.why ?? ''));
  return lines.filter((l, i) => lines.findIndex(o => o.name === l.name) === i).map(l => {
    // What was read of one of the two last is not what was read of the account.
    const both = lines.filter(o => o.name === l.name).length > 1, name = both ? accountName(l) : lineName(l);
    return { text: `${name}${name.endsWith('）') ? '' : ' '}的额度读不到：${unreadText(both ? { ...l.f, last: undefined } : l.f, at)}`, to: '/sessions' };
  });
}

/** How current the board is, when it is not: from when it is, or that there is no ledger to read. */
export function noteOf(live: BoardLive, now: number): string | undefined {
  if (live.phase === 'connecting') return undefined;
  if (!live.projection) return '读不到台账，只列数据包里还开着的决定';
  return cutOff(live, now);
}

/** From when what is held is, while the channel is interrupted. */
export function cutOff(live: Pick<BoardLive, 'phase' | 'heard'>, now: number): string | undefined {
  if (live.heard === null) return undefined;
  const [day, time] = formatTime(new Date(live.heard).toISOString()).split(' ');
  const today = formatTime(new Date(now).toISOString()).startsWith(day);
  return `${live.phase === 'expired' ? '登录过期，' : ''}已中断，照 ${today ? '' : `${day} `}${time} 的数据`;
}

/** `kalyx `, `kalyx、krepi `, `kalyx 等 3 个仓库`: what a 的 follows. */
const named = (of: { repo: string }[]): string => (of.length > 2 ? `${repoName(of[0].repo)} 等 ${of.length} 个仓库` : `${of.map(x => repoName(x.repo)).join('、')} `);

/** How far back a rejection is found that the projection does not keep. */
const LOOKED = `只看最近 ${RECENT} 条事件`;

/** What a rejected claim was about: 开工, 关闭, … */
export const CLAIM: Record<string, string> = { start: '开工', checked: '勾选', unchecked: '未勾选次数', progress: '进度', close: '关闭', finding: '处置', merged: '合并' };

/**
 * The claims the reconciler rejected and nobody has made again: the criteria the projection holds as rejected, of tasks
 * not closed; and of the recent events each `claim.reject` with no later claim of the same kind on the same subject. The
 * second kind says how far back it looks: an older one is not found. Each says why, in the reconciler's own words.
 */
function rejections(atlas: Atlas, live: BoardLive): AlertItem[] {
  const out = new Map<string, AlertItem>();
  const add = (subject: EntityId, claim: string, what: string, seq: number, reason: unknown) => {
    const e = atlas.get(subject);
    const why = typeof reason === 'string' && reason ? reason : '驳回的原因没有读到';
    out.set(`${subject} ${claim}`, { text: `对账驳回：${e?.kind === 'task' ? e.title : subject} 的${what}`, detail: `${subject} · ${why}`, entity: e?.id, source: { ledger: { seq } } });
  };
  for (const e of eventsOf(live.recent)) {
    const { claim } = e.payload;
    if (typeof claim !== 'string') continue;
    if (e.type !== 'claim.reject' || settledBefore(live, e)) out.delete(`${e.subject} ${claim}`);
    else add(e.subject, claim, `${CLAIM[claim] ?? claim}（${LOOKED}）`, e.seq, e.payload.reason);
  }
  for (const [id, x] of Object.entries(live.projection?.groups.main.tasks ?? {})) {
    if (x.closed || x.rejected.length === 0) continue;
    const e = lastEvent(live.recent, id, y => y.type === 'claim.reject' && y.payload.claim === 'checked');
    add(id, 'checked', ` ${x.rejected.join('、')}`, e?.seq ?? x.seq, e?.payload.reason);
  }
  return [...out.values()];
}

/** The states of a finding that is still to be settled; the board's part of the ledger has these alone (deploy/atlas_server/board_view.json). */
const UNSETTLED: readonly string[] = ['OPEN', 'DEFERRED'];

/**
 * Whether a rejected disposition leaves nothing to put right (DD-587): the finding was not assigned to the task whose record
 * lists it, for it had been settled already, by whichever disposition. Listing it again has no effect; the finding stays as it is.
 */
function settledBefore({ projection }: BoardLive, { subject, payload }: LedgerEvent): boolean {
  if (payload.claim !== 'finding' || typeof payload.reason !== 'string' || !payload.reason.startsWith('not-assigned')) return false;
  const findings = projection?.groups.main.findings;
  return !!findings && !(Object.hasOwn(findings, subject) && UNSETTLED.includes(findings[subject].state));
}

/** The time from `t` until `now`: `12 分钟`, `3 小时`, `2 天`. */
export function span(now: number, t: string): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(t)) / 60_000));
  return minutes < 60 ? `${minutes} 分钟` : minutes < 2880 ? `${Math.floor(minutes / 60)} 小时` : `${Math.floor(minutes / 1440)} 天`;
}

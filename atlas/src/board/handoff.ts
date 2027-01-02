// What is said of a session that comes to its end (koine/0.4/A03/T01, design rows 63 to 71): that a project's session is to be handed over,
// and of a task's until when it has to wait, since that one is not. The rules are ../../shared/usage/handoff.ts's; the quota is the one that the
// page has worked out (./usage.ts), so that two places name one time. Words and no more: nothing is signed here, and nothing goes by them.
// 会话与用量 has all of it, the overview the projects' sessions alone, which loads this only once it has one to ask about (./alerts.ts).

import type { LeadReport, SessionReport } from '../../launcher/protocol.ts';
import { isReview } from '../../shared/session-names.ts';
import { reasonsOf, type Reason, type Session } from '../../shared/usage/handoff.ts';
import type { AlertItem } from './alerts.ts';
import { stands, type LauncherNow } from './launcher.ts';
import { accountName, accountOf, isRowOf, type SessionRow, type SessionsView } from './sessions.ts';
import { about, when, type Group } from './usage.ts';

/** Where on 会话与用量 a project's session stands: the card of one of the launcher's, the row of one of the app. By the first eight characters of its id. */
export const leadId = (session: string): string => `lead-${session}`;

/** `koine 0.4 项目会话`, as the row of one in the app has it. */
export const leadTitle = ({ stage }: Pick<LeadReport, 'stage'>): string => `${stage.replace('/', ' ')} 项目会话`;
/** A session of the app has no reading, and one that was not read is not at 0. */
export const contextText = (context?: number): string => (context === undefined ? '上下文没有读数' : `上下文用了 ${context}%`);

function reasonText(r: Reason, now: number): string {
  if (r.what === 'context') return `${contextText(r.used)}，到 100% 会自动压缩`;
  const resets = r.resets === null ? '重置时间没有读数' : `${when(r.resets, now)} 重置`;
  return r.out ? `额度${about(r.out.at, now)} 用完${r.out.by === 'six' ? '（照近 6 小时的速度）' : ''}，${resets}` : `额度几乎用完，${resets}`;
}
function hintOf(s: Session, now: number): string | undefined {
  const reasons = reasonsOf(s, now).map(r => reasonText(r, now)).join('；');
  if (!reasons) return undefined;
  return s.is === 'lead' ? `该交接了：${reasons}。照现在的做法交接。` : `${reasons}。任务会话不交接，到时停着等。`;
}
/** `account`: as the pages write it. Antigravity's quotas are of other accounts. */
const quotaOf = (groups: readonly Group[], account: string) => groups.find(g => g.id === 'claude')?.lines.find(l => accountName(l) === account)?.f ?? null;

/** Of a session of the launcher's. */
export const cardHint = (s: SessionReport | LeadReport, view: Pick<SessionsView, 'accounts'>, groups: readonly Group[], now: number): string | undefined => hintOf({
  is: 'stage' in s ? 'lead' : 'task', runs: !stands(s), handed: 'stage' in s && s.handed !== undefined, context: s.context ?? null, quota: quotaOf(groups, accountOf(view, s.account)),
}, now);

/** What a row says of how far its session can go on; `id`: where a link leads to one that leads a project. */
export interface RowSaid { id?: string; context?: string; hint?: string }
/** Of a row of the Mac's report: of one of the launcher's its card says it, and of one of Antigravity, or that does not run any more, there is nothing to say. */
export function rowSaid(r: SessionRow, l: LauncherNow, groups: readonly Group[], now: number): RowSaid {
  if (r.app || r.ended || r.halted || (l.is === 'on' && [...l.sessions, ...(l.leads ?? [])].some(s => isRowOf(r, s)))) return {};
  // That one was handed over nobody says but its name, and then it is not read as one that leads.
  const hint = hintOf({ is: r.leads ? 'lead' : r.task && !isReview(r) ? 'task' : 'other', runs: true, handed: false, context: null, quota: quotaOf(groups, r.account) }, now);
  return { ...(r.leads && { id: leadId(r.key.slice(r.key.lastIndexOf(' ') + 1)) }), context: contextText(), ...(hint && { hint }) };
}

/**
 * The projects' sessions that are to be handed over, each with the way to where it stands. `silent`: the verifier does not ask any more, so what the launcher said last,
 * that it answers too, is of then; nobody has said so since.
 */
export function leadAlerts(view: SessionsView, l: LauncherNow, groups: readonly Group[], now: number, silent = false): AlertItem[] {
  // On 会话与用量 it stands above the cards that what they say is of then. The quota is of now, for another program reads it.
  const away = silent ? 'Mac 没有来取命令' : l.is === 'on' && !l.answers ? '调度程序现在没有答话' : undefined, was = away ? `${away}，会话的情况是它之前报的。` : '';
  const own = ((l.is === 'on' && l.leads) || []).map(s => ({ title: leadTitle(s), hint: cardHint(s, view, groups, now), id: leadId(s.session), was }));
  const rows = [...view.yours, ...view.others].filter(r => r.leads).map(r => ({ title: r.title, ...rowSaid(r, l, groups, now), was: '' }));
  return [...own, ...rows].flatMap(({ title, hint, id, was }) => (hint ? [{ text: `${title}${hint}${was}`, to: `/sessions#${id}` }] : []));
}

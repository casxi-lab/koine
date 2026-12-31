// What the owner can sign where a launcher carries it out (koine/0.4/A02/T01, design rows 63 to 69 and actions.tsv): for each step
// whether it opens a session, goes into the one that the launcher has, or is his to take to a session of the app; which accounts may
// have a new one; and what stands beside the sessions of the launcher's. Pure functions of the live channel. The launcher judges all
// of it again: what is not known here is said to be so, and he can sign.

import type { SessionReport, Tuning } from '../../launcher/protocol.ts';
import type { Command } from '../../shared/command/command.ts';
import { leadName } from '../../shared/ledger/advance.ts';
import type { EntityId } from '../../shared/model.ts';
import type { Act, AdvanceStep } from './command.ts';
import type { LauncherNow } from './launcher.ts';
import { accountName, leadOn, type SessionLine, type SessionRow, type SessionsView } from './sessions.ts';
import { eventsOf, type BoardLive } from './steps.ts';

/** An account that a session can be opened in: `seats`, how many tasks it has of how many it may, or why it takes no more (`shut`). */
export interface Choice { account: number; name: string; seats?: string; shut?: true }

type AppSession = NonNullable<SessionLine['session']>;
export type Way =
  /** No launcher: the owner signs, and hands it on himself. */
  | { by: 'hand' }
  /** Opens a session, or goes on with `own`, which is where it is. */
  | { by: 'dispatch'; choices: Choice[]; own?: SessionReport; note?: string; twin?: string }
  /** Into the session that the launcher has. `twin`: that the app has another one of the task, which the launcher does not look for then. */
  | { by: 'session'; own: SessionReport; twin?: string }
  /** To a session that is not the launcher's, by the owner. `app`: that one, or where it has none (`leads`) the session that leads the stage. */
  | { by: 'copy'; why: string; app?: AppSession; leads?: true }
  /** Signed, and then handed to the session that leads the stage, whose name is `lead`. */
  | { by: 'lead'; lead: string; app?: AppSession }
  /** Not now. */
  | { by: 'none'; why: string; paused?: true };

const number = (name: string): number => Number(/^账号 (\d+)$/.exec(name)?.[1]);
/** An account of the launcher's, which knows its number alone, as every page writes it. */
export const accountOf = (view: Pick<SessionsView, 'accounts'>, n: number): string => accountName(view.accounts.find(a => number(a.name) === n) ?? { name: `账号 ${n}` });

/** The accounts to choose from: how many each has is there once the launcher says it, and not before. */
export function choicesOf(view: Pick<SessionsView, 'accounts'>, seats: Extract<LauncherNow, { is: 'on' }>['seats']): Choice[] {
  const all = seats && seats.total[0] >= seats.total[1];
  return view.accounts.filter(a => number(a.name) > 0).map((a): Choice => {
    const account = number(a.name), own = seats?.accounts[account];
    if (!seats) return { account, name: accountName(a) };
    const shut = !own ? '不开' : all ? `合计满了 ${seats.total.join('／')}` : own[0] >= own[1] ? `满了 ${own.join('／')}` : undefined;
    return { account, name: accountName(a), seats: shut ?? own!.join('／'), ...(shut ? { shut: true } : {}) };
  });
}

const STATUS: Readonly<Record<SessionReport['status'], string>> = {
  stopped: '停着', opening: '正在打开', idle: '空闲', shell: '空闲，后台有命令在跑', busy: '忙', waiting: '在等你', unread: '读不到它的状态', other: '里面换了一个对话（/clear）',
};
export const statusOf = (s: SessionReport): string => (Object.hasOwn(STATUS, s.status) ? STATUS[s.status] : s.status);
/** A command can be sent there now, or it is opened again for one. */
const isFree = (s: SessionReport): boolean => s.status === 'stopped' || s.status === 'idle' || s.status === 'shell';

/** The launcher's own sessions are in the Mac's report as well (`claude agents --json` lists every one): a row's key ends with the same eight characters. */
const isRowOf = (r: SessionRow, s: Pick<SessionReport, 'session'>): boolean => r.key.endsWith(` ${s.session}`);
/** What the Mac's report has of a session of the launcher's: nothing while it is stopped. */
export const rowOfOwn = (view: SessionsView, s: Pick<SessionReport, 'session'>): SessionRow | undefined => [...view.yours, ...view.others].find(r => isRowOf(r, s));
/** The report without those of the launcher's that do not wait for the owner: they stand in a list of their own. */
export const withoutOwn = (l: LauncherNow, rows: SessionRow[]): SessionRow[] => (l.is === 'on' ? rows.filter(r => !l.sessions.some(s => isRowOf(r, s))) : rows);

/** Those of the app whose name has the task. */
const elsewhere = (view: SessionsView, task: EntityId, own: readonly SessionReport[]): SessionRow[] =>
  [...view.yours, ...view.others].filter(r => r.task === task && !r.beside && !own.some(s => isRowOf(r, s)));

/** How a step is had done now. */
export function wayOf(l: LauncherNow, view: SessionsView, s: Pick<AdvanceStep, 'subject' | 'action'>): Way {
  if (l.is !== 'on') return { by: 'hand' };
  const [project, stage] = s.subject.split('/'), lead = leadOn(view, project, stage);
  if (s.action === 'gate') return { by: 'lead', lead: leadName(project, stage), ...(lead ? { app: lead } : {}) };
  if (l.paused.includes(s.subject)) return { by: 'none', paused: true, why: '你叫它先停一下，签了“继续”才接着来' };
  const own = l.sessions.find(x => x.task === s.subject), others = elsewhere(view, s.subject, l.sessions), [other] = others;
  const twin = others.length > 0 ? { twin: `App 里还有${others.length > 1 ? ` ${others.length} ` : '一'}个会话也在做它：${[...new Set(others.map(r => r.account))].join('、')}` } : {};
  if (own && s.action !== 'start') return { by: 'session', own, ...twin };
  if (own) return isFree(own) ? { by: 'dispatch', own, choices: [], ...twin } : { by: 'none', why: `调度程序已经为它开了会话，现在${statusOf(own)}` };
  if (other) return { by: 'copy', why: '它在 App 的会话里做，那个会话不归调度程序管', app: { name: other.name ?? other.title, account: other.account, status: other.status, ...(other.href ? { href: other.href } : {}) } };
  const part = view.missing !== undefined || view.unread.length > 0 || view.apart !== undefined;
  if (s.action === 'start') {
    const choices = choicesOf(view, l.seats);
    if (choices.length === 0) return { by: 'none', why: '账号还没有读到，选不了开在哪里' };
    return { by: 'dispatch', choices, ...(part ? { note: '有的会话读不到，不知道有没有一个已经在做它' } : {}) };
  }
  return { by: 'copy', why: part ? '没有读到它的会话，有的账号现在读不到' : '这个任务现在没有会话', leads: true, ...(lead ? { app: lead } : {}) };
}

/**
 * The number of the command that he signed for this very step, by the ledger, which a page that is loaded again has too: it stands, neither
 * taken back nor used, and nothing has come of the task since. Of one before the last events (500 at most) nothing is known.
 */
export function signedFor(live: BoardLive, { target, action, batch, last }: Pick<AdvanceStep, 'target' | 'action' | 'batch' | 'last'>): string | undefined {
  const held = live.projection?.groups.main.commands ?? {};
  return eventsOf(live.recent).findLast(e => {
    if (e.type !== 'owner.command' || e.seq <= last || !Object.hasOwn(held, e.subject) || held[e.subject].state !== 'stands') return false;
    const c = e.payload.command as Command | undefined, asked = c?.kind === 'dispatch' ? { action: 'start' } : c?.kind === 'advance' ? (c.body as { action: string; batch?: number }) : undefined;
    return asked?.action === action && asked.batch === batch && c!.target.task === target.task && c!.target.stage === target.stage;
  })?.subject;
}

/** What can be signed of a task besides its step, or of the session it has: pausing goes with a session, going on also without. */
export function actsOf(l: LauncherNow, task: EntityId): { own?: SessionReport; paused: boolean; acts: Act[] } {
  if (l.is !== 'on') return { paused: false, acts: [] };
  const own = l.sessions.find(s => s.task === task), paused = l.paused.includes(task);
  return { ...(own ? { own } : {}), paused, acts: paused ? ['resume'] : own ? ['pause'] : [] };
}
/** What can be signed of a session: one that is stopped is not stopped again. */
export const sessionActs = (s: SessionReport): Act[] => (s.status === 'stopped' ? ['restart'] : ['stop', 'restart']);

/** Why nothing goes to a session or its process now: the launcher does not answer, and these are not done once they are five minutes old. */
export const awayText = (l: LauncherNow, when: (t: string) => string): string | undefined =>
  (l.is === 'on' && !l.answers ? `调度程序${l.since ? `从 ${when(l.since)} 起` : ''}没有答话` : undefined);

const word = (v: string | boolean | null, on = '开', off = '关'): string => (v === null ? '没有读到' : typeof v === 'boolean' ? (v ? on : off) : v);
/** What the session was to run with, and, where it is not the same, what it runs with. */
export function tuningOf({ asked, actual }: Pick<SessionReport, 'asked' | 'actual'>): { name: string; asked: string; actual?: string }[] {
  const NAME: Readonly<Record<keyof Tuning, string>> = { model: '模型', effort: '推理等级', ultracode: 'ultracode' };
  return (Object.keys(NAME) as (keyof Tuning)[]).filter(k => asked[k] !== null || actual[k] !== null)
    .map(k => ({ name: NAME[k], asked: word(asked[k]), ...(actual[k] !== null && asked[k] !== null && actual[k] !== asked[k] ? { actual: word(actual[k]) } : {}) }));
}
/** What is to be seen to with a session. */
export const careOf = (s: SessionReport): string[] => [
  ...(s.dialog ? ['停在一个没有见过的对话框，到 Mac 上看一眼'] : []),
  ...(s.otherVersion ? ['Claude Code 换了版本，启动时的对话框可能认不全'] : []),
  ...(s.oldChannel ? ['送消息的 channel 还是旧的一版，重启会话就换上'] : []),
];

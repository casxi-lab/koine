// The Antigravity App as the pages have it (koine/0.4/A02/T04, design rows 26, 29, 51 and 58 to 62 of progress/data/koine-0.4/a02-t04-design.tsv): in which of its
// accounts a session can be opened and why in no other, what is not done in a session there, what can be signed of one, and what is said of it. Pure functions of the
// launcher's report (./launcher.ts). What cannot be read is said to be so, never that there is no session, nor that one is at rest.
//
// The launcher is asked for the same again when it has the command, and refuses what is shut here (`app-cannot`): a page alone keeps nobody from signing.

import type { AppReport, AppSession } from '../../launcher/protocol.ts';
import { isReview } from '../../shared/session-names.ts';
import { OTHER_NAME, type Other } from '../../shared/ledger/other.ts';
import type { Choice } from './acts.ts';
import type { Act } from './command.ts';
import { appOf, type LauncherNow } from './launcher.ts';
import { appAccountOf, type SessionRow, type SessionsView } from './sessions.ts';

type View = Pick<SessionsView, 'antigravity'>;

// --- the accounts -------------------------------------------------------------------------------

/** Why the App does nothing for anybody. */
export const APP_IS: Readonly<Record<Exclude<AppReport['app'], 'on'>, string>> = { 'app-closed': 'Mac 上的 Antigravity 没有开', 'app-signed-out': 'Antigravity 没有登录', 'app-unread': '读不到 Antigravity' };

/** Why nothing is done in this account of the App's now; undefined: it is the one that is signed in. A launcher that does not answer says nothing of now. */
export function appShut(l: LauncherNow, view: View, account: number): string | undefined {
  const app = appOf(l);
  if (!app || (l.is === 'on' && !l.answers)) return '调度程序没有答话，不知道 App 登录的是谁';
  if (app.app !== 'on') return Object.hasOwn(APP_IS, app.app) ? APP_IS[app.app] : APP_IS['app-unread'];
  if (app.account === account) return undefined;
  return app.account === null ? '读不到 App 登录的是谁' : app.account === 'other' ? 'App 现在登录的是 Mac 的配置里没有的账号' : `App 现在登录的是 ${appAccountOf(view, app.account)}`;
}

/** How many sessions the launcher has there: the App has no bound, so that there is none to say, and they are in no number of Claude Code's (OD-D719). */
function openedText(app: AppReport, account: number): string {
  const its = app.sessions.filter(s => s.account === account && !s.archived && s.status !== 'lost'), unsure = its.filter(s => s.status === 'unsure').length;
  return `调度程序开着 ${its.length - unsure} 个${unsure > 0 ? `，可能还有 ${unsure} 个` : ''}`;
}

/** The App's accounts to choose from, those that the Mac's config has; undefined where it has no App. */
export function appChoices(l: LauncherNow, view: View): Choice[] | undefined {
  const app = appOf(l);
  return app?.accounts.map((account): Choice => {
    const why = appShut(l, view, account);
    return { app: true, account, name: appAccountOf(view, account), seats: openedText(app, account), ...(why !== undefined ? { shut: true, why } : {}) };
  });
}

// --- what is not done there ---------------------------------------------------------------------

/** Buttons that are there and shut, with why beside them: shown, and not only under the pointer (views/commands/Barred.tsx). */
export interface Barred { names: string[]; why: string }

type NotThere = Extract<Act, 'pause' | 'resume'> | 'message' | Exclude<Other, 'unblock'>;
const UNHEARD = 'Antigravity 的会话收不到中途的话，要停就签停止', UNSEEN = '做没做看不出来，到 App 里说';
const NOT_THERE: Readonly<Record<NotThere, readonly [name: string, why: string]>> = {
  pause: ['先停一下', UNHEARD], resume: ['继续', UNHEARD], message: ['发消息', '这一版不做，到 App 里说'], 'plan-change': [OTHER_NAME['plan-change'], UNSEEN], notify: [OTHER_NAME.notify, UNSEEN],
};

/** Why this is not signed for a task or a session (`about`), for its session is in the App; undefined: it is not, or this is done there. No other command takes its place. One that is put away is not the task's any more (`inAppOf`). */
export const barredIn = (l: LauncherNow, what: string, about: string): string | undefined =>
  (Object.hasOwn(NOT_THERE, what) && appOf(l)?.sessions.some(s => s.session === about || (s.task === about && !s.archived)) ? NOT_THERE[what as NotThere][1] : undefined);

/** The shut ones among these buttons of a task or of a session (`about`), where that is in the App, those with the same reason together; none of any other. */
export function barredOf(l: LauncherNow, about: string, whats: readonly string[] = ['pause', 'resume', 'message']): Barred[] {
  const out: Barred[] = [];
  for (const what of whats) {
    const why = barredIn(l, what, about), name = why !== undefined ? NOT_THERE[what as NotThere][0] : '';
    if (why === undefined) continue;
    const same = out.find(b => b.why === why);
    if (same) same.names.push(name);
    else out.push({ names: [name], why });
  }
  return out;
}

// --- its sessions -------------------------------------------------------------------------------

/**
 * The launcher's session among those of the Mac's report, which says of the App's what each does and not which it is: of those of its task in its account the first is taken for it.
 * Of one that is gone, or of which nobody can tell whether it was opened, none is, nor of one that is put away, which the report leaves out: what is there then is told of as another one.
 */
export const rowInApp = (rows: readonly SessionRow[], s: AppSession): SessionRow | undefined =>
  (s.status === 'lost' || s.status === 'unsure' || s.archived ? undefined : rows.find(r => r.app !== undefined && r.task === s.task && !r.beside && !isReview(r) && isIn(r, s.account)));
/** The report may not know which account it is. */
const isIn = ({ account }: SessionRow, n: number): boolean => [String(n), undefined].includes(/^Antigravity (\d+)/.exec(account)?.[1]);

/** As the words of a command have them (`Roster` in ./stages.ts), beside those of Claude Code. */
export const appRoster = (l: LauncherNow): { session: string; task: string; account: number; status: AppSession['status']; app: true }[] =>
  (appOf(l)?.sessions ?? []).map(({ session, task, account, status }) => ({ session, task, account, status, app: true }));

/** How the App is, in one line above its sessions: what is said of them hangs on it. */
export function appLine(l: LauncherNow, view: View): string | undefined {
  const app = appOf(l);
  if (!app) return undefined;
  const on = typeof app.account === 'number' ? app.account : undefined, shut = appShut(l, view, on ?? 0);
  return shut ? `${shut}${l.is === 'on' && l.answers ? '：会话在做什么读不到，开工现在开不了' : ''}` : `App 现在登录的是 ${appAccountOf(view, on!)}，${openedText(app, on!)}`;
}

/** What can be signed of one: of one that is not there to be gone on with a stop takes it from the launcher's list. */
export const appActs = ({ status, archived }: AppSession): Act[] => (['opening', 'unsure', 'lost'].includes(status) ? ['stop'] : archived ? ['restart'] : ['stop', 'restart']);

/** Why one of them cannot be signed now; undefined: it can. */
export const cannotInApp = (s: AppSession, act: 'stop' | 'restart'): string | undefined =>
  (appActs(s).includes(act) ? undefined : act === 'stop' ? '它归档了，没有什么可停的' : s.status === 'opening' ? '它还在开' : s.status === 'unsure' ? '不知道它开没开出来' : 'App 里没有它了');

/** Of one of which nobody can tell whether it was opened: somebody may have signed in to another account just then. */
export const ELSEWHERE = '也可能在另一个账号里，换登录看一眼';
const STAYS = '它派出的 swarm 停不停，没有试过。', CLOSED = '任务已经关闭：它不会自己接着做。';
/** What comes of a stop or a restart, told before it is signed; `closed`: its task is. */
export function comesInApp(act: 'stop' | 'restart', { status, archived }: AppSession, closed = false): readonly string[] {
  if (act === 'restart') return [archived ? '从归档里拿出来，再送一句话，以后不再自动归档。' : '先停下，再送一句话让它接着做：正在做的一步会断。', ...(closed || archived ? [CLOSED] : ['还没有送进去的推进，那句话送到之后再送。'])];
  if (status === 'unsure') return ['只从名下去掉，不去动 App。', `先到 App 里看过，确实没有它的会话，再签。${ELSEWHERE}。`];
  if (status === 'lost') return ['App 里没有它了，只从名下去掉。', ...(closed ? [] : ['这个任务回到没有会话的样子，可以重新开工。'])];
  return [status === 'opening' ? '它正在开：开出来就停。' : '忙着也照停：正在做的一步会断，后台的命令也停掉。', STAYS, '停了会话还在，不占位子，以后还能推进。', '还没有送进去的命令当场了结，要做就重新签。'];
}

/** That what is signed for one would wait, and for what: the App is asked when the command is there, so he can sign. A launcher that does not answer is told of by itself (`awayText`). */
export function waitsInApp(l: LauncherNow, view: View, s: AppSession, what: 'step' | 'stop' | 'restart'): string | undefined {
  if (l.is !== 'on' || !l.answers || ['unsure', 'lost'].includes(s.status)) return undefined;
  const shut = appShut(l, view, s.account);
  if (shut) return `${shut}：${what === 'stop' ? '先直接停；停不成就排着，满 5 分钟不做' : `签了先排着，${what === 'step' ? '好了自己接着送' : '满 5 分钟就不做了'}`}`;
  return what === 'step' && ['busy', 'waiting', 'stopping', 'opening', 'unread'].includes(s.status) ? `它现在${appWaits(s.status)}：签了先排着，空下来就送进去` : undefined;
}
const appWaits = (status: AppSession['status']): string => (status === 'busy' ? '在忙' : status === 'waiting' ? '停着等你答它' : status === 'unread' ? '读不到状态' : status === 'opening' ? '正在开' : '正在停');

/** What he can do of one that may still wait in the App: it has no other way out of there. */
export const notCounted = (number: string): string => `先签重启，或在 App 里说话时写明编号 ${number} 不再算数：不写，它会跟着你那句话一起出来照做`;

/** What is to be seen to with one; `over`: its task is. */
export const careInApp = (s: AppSession, over = false): string[] => [
  ...(s.status === 'unsure' ? [`可能开出来了，到 App 里看；${ELSEWHERE}。确实没有，就签“停止”，把它从名下去掉`] : []),
  ...(s.status === 'lost' ? [`App 里没有它了：签“停止”，把它从名下去掉${over ? '' : '，它的任务就能再开一个新的'}`] : []),
  ...(s.status === 'waiting' ? ['停着等你答它，到 App 里答'] : []),
  ...(s.queued ? [`停过的话可能还排在 App 里：${notCounted(s.queued.join('、'))}`] : []),
  ...(s.late ? [`停过的那一条后来进了会话：编号 ${s.late.join('、')}`] : []),
];

/** The model that it was to have and, where it is not the same, the one that is read back; as `tuningOf` has it of Claude Code. */
export const modelInApp = ({ asked, actual }: AppSession): { name: string; asked: string; actual?: string }[] => [{ name: '模型', asked, ...(actual !== null && actual !== asked ? { actual } : {}) }];

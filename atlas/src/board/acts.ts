// What the owner can sign where a launcher carries it out (koine/0.4/A02/T01, design rows 63 to 69 and actions.tsv): for each step
// whether it opens a session, goes into the one that the launcher has, or is his to take to a session of the app; which accounts may
// have a new one; and what stands beside the sessions of the launcher's. Pure functions of the live channel. The launcher judges all
// of it again: what is not known here is said to be so, and he can sign.

import type { AppSession, Memory, SessionReport, Tuning } from '../../launcher/protocol.ts';
import type { Command } from '../../shared/command/command.ts';
import { leadName } from '../../shared/ledger/advance.ts';
import type { EntityId } from '../../shared/model.ts';
import { isReview } from '../../shared/session-names.ts';
import type { Atlas } from '../data/atlas.ts';
import { appChoices, barredIn, ELSEWHERE, rowInApp } from './antigravity.ts';
import type { Act, AdvanceStep } from './command.ts';
import { appOf, inAppOf, ownOf, stands, statusOf, type LauncherNow } from './launcher.ts';
import { accountName, accountNumber as number, accountOf, ANTIGRAVITY, appAccountOf, isRowOf, leadOn, type SessionLine, type SessionRow, type SessionsView } from './sessions.ts';
import { eventsOf, type BoardLive } from './steps.ts';

/**
 * An account that a session can be opened in: `seats`, how many tasks it has of how many it may, or why it takes no more (`shut`). `app`: one of the Antigravity App
 * (./antigravity.ts), whose `account` is another one than Claude Code's of that number. `why`: of one that is shut, where `seats` does not say it.
 */
export interface Choice { account: number; name: string; app?: true; seats?: string; shut?: true; why?: string }
/** Which of them it is, for the number alone does not say that. */
export const choiceKey = ({ app, account }: Pick<Choice, 'app' | 'account'>): string => `${app ? 'antigravity' : 'claude'} ${account}`;
/** The accounts as they are listed: where there is an App the two products one under the other, each with its name, and without one a list that has none. */
export const choiceGroups = ({ choices, apps }: { choices: Choice[]; apps?: Choice[] }): { title?: string; choices: Choice[] }[] => (apps ? [{ title: 'Claude Code', choices }, { title: 'Antigravity', choices: apps }].filter(g => g.choices.length > 0) : [{ choices }]);
/** What he has chosen, as it is now: he may have chosen it before it was shut. */
export const chosenOf = (w: { choices: Choice[]; apps?: Choice[] }, key: string | undefined): Choice | undefined => [...w.choices, ...(w.apps ?? [])].find(c => choiceKey(c) === key);
/**
 * Why nothing can be opened any more in the account that he has chosen, while he reads what he is to sign: it was shut, or the Mac names it no more. Of one of
 * Claude Code's that has no seat left by then nothing is said: the launcher judges that.
 */
export function shutSince(w: Way, key: string | undefined): string | undefined {
  if (w.by !== 'dispatch' || w.own || key === undefined) return undefined;
  const c = chosenOf(w, key);
  if (!c) return `${key.replace('antigravity', 'Antigravity').replace('claude', 'Claude Code')} 现在选不了：Mac 没有说有它`;
  return c.why !== undefined ? `${c.name} 现在开不了：${c.why}` : undefined;
}

/** A session in the app to go to. */
type Place = NonNullable<SessionLine['session']>;
export type Way =
  /** No launcher: the owner signs, and hands it on himself. */
  | { by: 'hand' }
  /** Opens a session, or goes on with `own`, which is where it is. `apps`: the accounts of the Antigravity App, where the Mac has one. */
  | { by: 'dispatch'; choices: Choice[]; apps?: Choice[]; own?: SessionReport; note?: string; twin?: string }
  /** Into the session that the launcher has. `twin`: that the app has another one of the task, which the launcher does not look for then. */
  | { by: 'session'; own: SessionReport; twin?: string }
  /** The same, into the one that it has in the Antigravity App. */
  | { by: 'app'; inApp: AppSession; twin?: string }
  /** To a session that is not the launcher's, by the owner. `app`: that one, or where it has none (`leads`) the session that leads the stage. */
  | { by: 'copy'; why: string; app?: Place; leads?: true }
  /** Signed, and then handed to the session that leads the stage, whose name is `lead`. */
  | { by: 'lead'; lead: string; app?: Place }
  /** Not now. `inApp`: its session, where that is what is in the way. */
  | { by: 'none'; why: string; paused?: true; inApp?: AppSession };

type On = Extract<LauncherNow, { is: 'on' }>;
type Seated = On['seats'];
/** The accounts to choose from: how many each has is there once the launcher says it, and not before. */
export function choicesOf(view: Pick<SessionsView, 'accounts'>, seats: Seated): Choice[] {
  return view.accounts.filter(a => number(a.name) > 0).map((a): Choice => {
    const account = number(a.name);
    if (!seats) return { account, name: accountName(a) };
    if ('unread' in seats) return { account, name: accountName(a), seats: '读不到', shut: true };
    const own = seats.accounts[account], all = seats.total[0] >= seats.total[1];
    const shut = !own ? '不开' : all ? `合计满了 ${seats.total.join('／')}` : own[0] >= own[1] ? `满了 ${own.join('／')}` : undefined;
    return { account, name: accountName(a), seats: shut ?? own!.join('／'), ...(shut ? { shut: true } : {}) };
  });
}

/** Why no account can be chosen though none is full, and of the page of sessions how many seats are taken. */
export const seatsUnread = (view: Pick<SessionsView, 'accounts'>, seats: Seated): string | undefined =>
  (seats && 'unread' in seats ? `${seats.unread.map(n => accountOf(view, n)).join('、')} 的会话读不出来，数不出用了几个位子，开不了新的` : undefined);
export function seatsText(view: Pick<SessionsView, 'accounts'>, seats: Seated): string | undefined {
  if (!seats || 'unread' in seats) return seatsUnread(view, seats);
  return `位子：合计 ${seats.total.join('／')}${Object.entries(seats.accounts).map(([n, of]) => `，${accountOf(view, Number(n))} ${of.join('／')}`).join('')}`;
}

/** That the memory runs short, or cannot be read: it is told beside what is signed, and keeps nothing from being opened (OD-D684). */
export function memoryText(m: Memory | undefined): string | undefined {
  if (!m) return undefined;
  // Claude Code's own file is called by its version.
  const large = m.programs === 'unread' ? [] : m.programs.map(({ name, mb }) => `${/^\d+\.\d+\.\d+$/.test(name) ? 'Claude Code ' : ''}${name} ${mb / 1024} GB`);
  const said = [
    m.swap === 'tight' ? 'Mac 内存紧：交换区用了 8 GB 以上' : m.swap === 'very-tight' ? 'Mac 内存很紧：交换区用了 10 GB 以上' : m.swap === 'unread' ? 'Mac 的交换区用了多少，读不到' : undefined,
    large.length > 0 ? `占内存多的：${large.join('、')}` : m.programs === 'unread' ? '哪个程序占内存多，读不到' : undefined,
  ].filter(Boolean);
  return said.length > 0 ? `${said.join('；')}。照样能开` : undefined;
}

/** A command can be sent there now, or it is opened again for one. */
const isFree = (s: SessionReport): boolean => s.status === 'stopped' || s.status === 'idle' || s.status === 'shell';

/** What the Mac's report has of a session of the launcher's: nothing while it is stopped. */
export const rowOfOwn = (view: SessionsView, s: Pick<SessionReport, 'session'>): SessionRow | undefined => [...view.yours, ...view.others].find(r => isRowOf(r, s));
/** The report without those of the launcher's that do not wait for the owner: they stand in a list of their own. */
export function withoutOwn(l: LauncherNow, rows: SessionRow[]): SessionRow[] {
  const inApp = new Set(appOf(l)?.sessions.map(s => rowInApp(rows, s)));
  return l.is === 'on' ? rows.filter(r => !inApp.has(r) && ![...l.sessions, ...(l.leads ?? [])].some(s => isRowOf(r, s))) : rows;
}

/** Those of the app whose name has the task, but for one that reviews: that is none of its sessions for the launcher either. */
const elsewhere = (view: SessionsView, task: EntityId, own: readonly SessionReport[]): SessionRow[] =>
  [...view.yours, ...view.others].filter(r => r.task === task && !r.beside && !isReview(r) && !own.some(s => isRowOf(r, s)));
/** Those of them that the launcher sees running: it looks at the processes of Claude Code alone. */
const running = (rows: readonly SessionRow[]): SessionRow[] => rows.filter(r => !r.app && !r.ended);

/**
 * What keeps the launcher from opening a session of the task, a new one or its own again: another that is open in the app, for one task goes on in
 * one session (DD-614). One that runs is sent to all the same, and is not started anew.
 */
export function openBeside(l: LauncherNow, view: SessionsView, task: EntityId): string | undefined {
  const others = l.is === 'on' ? running(elsewhere(view, task, l.sessions)) : [];
  return others.length > 0 ? `App 里开着它的会话：${[...new Set(others.map(r => `${r.account} 的“${r.name ?? r.title}”`))].join('、')}。先把那边的停掉，这里才打开` : undefined;
}
/** Of one that stands: the Mac's report has a process of this very conversation, which may have ended since. It keeps nothing from being signed, and the launcher looks for itself. */
export const openStill = (view: SessionsView, s: SessionReport): string | undefined => {
  const row = stands(s) ? rowOfOwn(view, s) : undefined;
  return row && `刚才还有这同一个对话在 App 里开着（${row.account}）：真的还开着，签了也不会打开`;
};

/** Why a message to a session of the launcher's cannot be signed now. That the launcher does not answer is none: it waits for it. */
export function deafText(l: LauncherNow, view: SessionsView, session: string): string | undefined {
  const barred = barredIn(l, 'message', session);
  if (barred) return barred;
  const s = l.is === 'on' && l.talk ? l.sessions.find(x => x.session === session) : undefined;
  if (!s) return '没有这个会话了';
  if (s.status === 'lost') return statusOf(s);
  return s.oldChannel ? '先重启这个会话：它送消息的程序是旧的一版，答不了' : stands(s) ? openBeside(l, view, s.task) : undefined;
}

/** Of `untold`. */
export const UNTOLD = '还没有听到调度程序做到哪里，十分钟里会再说一次。听到之前不能签，签过的也不要自己转交';

const twinsOf = (others: readonly SessionRow[]): string => `App 里还有${others.length > 1 ? ` ${others.length} ` : '一'}个会话也在做它：${[...new Set(others.map(r => r.account))].join('、')}`;
/** To one that is not the launcher's. There is no way to a single one in Antigravity, only to its front page. */
const toApp = (l: LauncherNow, r: SessionRow, why: string): Way => {
  const href = r.href ?? (r.app && appOf(l) ? ANTIGRAVITY : undefined);
  return { by: 'copy', why, app: { name: r.name ?? r.title, account: r.account, status: r.status, ...(href ? { href } : {}) } };
};
const NOT_ITS = '它在 App 的会话里做，那个会话不归调度程序管';

/** The same where the launcher has the task's session in the Antigravity App: a step goes there, if it is one that is done there, and no second session is opened. */
function wayInApp(l: On, view: SessionsView, s: Pick<AdvanceStep, 'subject' | 'action'>, inApp: AppSession): Way {
  const barred = barredIn(l, s.action, s.subject), where = appAccountOf(view, inApp.account), rows = elsewhere(view, s.subject, []), its = rowInApp(rows, inApp), others = rows.filter(r => r !== its);
  if (barred) return { by: 'none', why: barred, inApp };
  if (inApp.status === 'lost') return { by: 'none', why: '它的会话在 App 里没有了：到会话页签“停止”，把它从名下去掉，再开一个新的', inApp };
  if (inApp.status === 'unsure') {
    if (others.length > 0) return toApp(l, others[0], others[0].app ? '调度程序开的那一个，不知道开没开出来；Antigravity 里有它的会话，多半就是' : NOT_ITS);
    if (s.action !== 'start') return { by: 'none', why: `不知道它的会话开没开出来，可能在 ${where} 里：到会话页看`, inApp };
    // The launcher looks through that account again before it opens another. Of what is in any other it can see nothing.
    const why = `${where} 里可能已经有它的会话`, shut = (c: Choice): Choice => (c.app && c.account === inApp.account ? c : { ...c, shut: true, why });
    return { by: 'dispatch', choices: choicesOf(view, l.seats).map(shut), apps: appChoices(l, view)!.map(shut), note: `${why}，不知道开没开出来：再签先查一遍，有就不开。${ELSEWHERE}` };
  }
  if (s.action === 'start') return { by: 'none', why: inApp.status === 'opening' ? `正在 ${where} 里开它的会话` : '它已经有会话，签重启让它接着做', inApp };
  return { by: 'app', inApp, ...(others.length > 0 ? { twin: twinsOf(others) } : {}) };
}

/** How a step is had done now. */
export function wayOf(l: LauncherNow, view: SessionsView, s: Pick<AdvanceStep, 'subject' | 'action'>): Way {
  if (l.is === 'untold') return { by: 'none', why: UNTOLD };
  if (l.is !== 'on') return { by: 'hand' };
  const [project, stage] = s.subject.split('/'), lead = leadOn(view, project, stage);
  if (s.action === 'gate') return { by: 'lead', lead: leadName(project, stage), ...(lead ? { app: lead } : {}) };
  const inApp = inAppOf(l, s.subject), barred = barredIn(l, 'resume', s.subject);
  // The mark is of before it had its session in the App, where no 继续 is taken.
  if (l.paused.includes(s.subject)) return barred ? { by: 'none', why: `它标着“先停一下”，推进排着不送。${barred}` } : { by: 'none', paused: true, why: '你叫它先停一下，签了“继续”才接着来' };
  if (inApp) return wayInApp(l, view, s, inApp);
  const own = ownOf(l, s.subject), others = elsewhere(view, s.subject, l.sessions), other = running(others)[0] ?? others[0];
  if (own?.status === 'lost') return { by: 'none', why: '它的会话记录没有了，续不起来：到会话页签“停止”，让出位子，再开一个新的' };
  const beside = own && stands(own) ? openBeside(l, view, s.subject) : undefined;
  if (beside) return toApp(l, other, `它自己的会话停着；${beside}。或者把说明交给 App 里的那一个`);
  const still = own && openStill(view, own);
  const twin = still ? { twin: still } : others.length > 0 ? { twin: twinsOf(others) } : {};
  if (own && s.action !== 'start') return { by: 'session', own, ...twin };
  if (own) return isFree(own) ? { by: 'dispatch', own, choices: [], ...twin } : { by: 'none', why: `调度程序已经为它开了会话，现在${statusOf(own)}` };
  if (other) return toApp(l, other, NOT_ITS);
  const part = view.missing !== undefined || view.unread.length > 0 || view.apart !== undefined;
  if (s.action === 'start') {
    const choices = choicesOf(view, l.seats), apps = appChoices(l, view);
    if (choices.length === 0 && !apps) return { by: 'none', why: '账号还没有读到，选不了开在哪里' };
    const note = seatsUnread(view, l.seats) ?? (part ? '有的会话读不到，不知道有没有一个已经在做它' : undefined);
    return { by: 'dispatch', choices, ...(apps ? { apps } : {}), ...(note ? { note } : {}) };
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
  const own = ownOf(l, task), paused = l.paused.includes(task);
  return { ...(own ? { own } : {}), paused, acts: barredIn(l, 'pause', task) ? [] : paused ? ['resume'] : own ? ['pause'] : [] };
}
/** What can be signed of a session: one that is stopped is not stopped again, but where that gives its seat back, for it cannot be opened any more. */
export const sessionActs = (s: SessionReport): Act[] => (s.status === 'lost' ? (s.archived ? [] : ['stop']) : s.status === 'stopped' ? ['restart'] : ['stop', 'restart']);

/** Of a task that is over, how: its session has no seat then, whatever the launcher has done of it. */
export function endOf(atlas: Atlas, live: Pick<BoardLive, 'projection'>, task: EntityId): 'closed' | 'cancelled' | undefined {
  if (live.projection?.groups.main.tasks[task]?.closed) return 'closed';
  return atlas.getAs(task, 'task')?.work === 'CANCELLED' ? 'cancelled' : undefined;
}
/** The launcher's sessions, each with whether it has a seat, by what the ledger says of its task: not where that is not read. */
export const seated = (atlas: Atlas, live: Pick<BoardLive, 'projection'>, sessions: readonly SessionReport[]): (SessionReport & { seat: boolean })[] =>
  sessions.map(s => ({ ...s, seat: live.projection !== undefined && !s.archived && endOf(atlas, live, s.task) === undefined }));

const SEAT = '停了仍占一个位子。', BREAKS = '会话停下再开，回到原来的对话；正在做的一步会断。';
const COMES: Readonly<Record<Act, readonly string[]>> = {
  stop: ['忙着也照停：正在做的一步会断。', SEAT, '还没有送进去的命令当场了结，要做就重新签。'],
  restart: [BREAKS, '还没有送进去的推进，开好之后再送。'],
  pause: ['请会话写好续作文件再停，不是马上断开。', '会话正忙时，可能要等它正在做的这一轮做完才停得住；要它马上停，签“停止”。', '标着的时候，推进与派工排着不送，签了“继续”才接着来。', '只是一个标记，任务的状态不变。'],
  resume: ['去掉“先停一下”，让会话接着做。', '会话正忙时，可能要等它正在做的这一轮做完才接着做。', '排着的推进再看一遍前提，然后才送。'],
};
/** What comes of each, told before it is signed: of a session that has no seat, that cannot be opened any more, that was put away, or whose task is closed. */
export function comesOf(act: Act, s?: SessionReport & { seat: boolean }, end?: ReturnType<typeof endOf>): readonly string[] {
  if (act === 'stop' && s?.status === 'lost') return end ? ['从调度程序的名册里拿掉。'] : ['从调度程序的名册里拿掉，位子让出来。', '这个任务回到没有会话的样子，可以重新开工或续作。'];
  if (act === 'stop' && !s?.seat) return COMES.stop.filter(t => t !== SEAT);
  if (act !== 'restart' || !s || !(s.archived || end === 'closed')) return COMES[act];
  return [stands(s) ? '回到原来的对话，不占位子。' : BREAKS, `任务已经关闭：它不会自己接着做${s.archived ? '，空闲了也不会再自动停掉' : ''}。`];
}

/** Those that are put away, the last first, and the others. */
export const putAway = <S extends Pick<SessionReport, 'archived'>>(sessions: readonly S[]): [away: S[], rest: S[]] => [sessions.filter(s => s.archived), sessions.filter(s => !s.archived)];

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
/** What is to be seen to with a session; `end`, of its task. */
export const careOf = (s: SessionReport, end?: ReturnType<typeof endOf>): string[] => [
  ...(s.status === 'lost' && !s.archived ? [end ? '签“停止”，把它从名册里拿掉' : '签“停止”让出位子，它的任务就能再开一个新的'] : []),
  ...(s.record ? ['读不到它的会话记录还在不在，不知道续不续得起来'] : []),
  ...(s.dialog ? ['停在一个没有见过的对话框，到 Mac 上看一眼'] : []),
  ...(s.otherVersion ? ['Claude Code 换了版本，启动时的对话框可能认不全'] : []),
  ...(s.oldChannel ? ['送消息的 channel 还是旧的一版，重启会话就换上'] : []),
];

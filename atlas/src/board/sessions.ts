// The page 会话与用量 (koine/0.4/A03/T00): the topic `sessions` of the live channel (deploy/README.md, Topics), which a program
// on the Mac reads from the four accounts, beside what the ledger says of the tasks the sessions work on. Pure. A source that
// was not read says so and never reads as zero or as idle.
//
// Whom a session waits for is the first that holds of (the start record's table, D1):
// 1. it stands at a prompt: the owner, who alone can answer it, in the app;
// 2. its task waits for the owner, as the overview has it (`YOURS`, and a batch in `awaiting-owner`);
// 3. its task has another reason to wait in the ledger;
// 4. it stands still and an open decision names its task: the owner;
// 5. it stands still and its task is in progress: the agents that review or verify, until they have answered; else the
//    session that leads the project, to which a task's session hands whatever it cannot do itself. The ledger has no
//    value for this;
// 6. a session of no task is blocked: the owner;
// 7. nobody.
// What a session itself says it waits for comes from its conversation and is not read; the question it asks with the
// question tool is, for a hook passes that on (deploy/README.md, Questions of a session).
//
// The sessions of Antigravity stand among them (koine/0.4/A03/T05). Of those the report has no title: it says which task,
// and whether the session does the task, leads the project, reviews or does something else. One that reviews or does
// something else beside the task waits for nobody but at a prompt of its own, and is not the session of the task.

import type { EntityId, Md, ProjectId, Time } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { recordMerged } from '../../shared/ledger/next.ts';
import type { LedgerEvent, TaskState } from '../../shared/ledger/projection.ts';
import { isReview, readSessionName, sessionNameOf } from '../../shared/session-names.ts';
import { shownWait } from '../../shared/ledger/wait.ts';
import type { Atlas } from '../data/atlas.ts';
import { formatTime } from '../lib/format.ts';
import { span } from './alerts.ts';
import { AGENTS, board, edgeOf, placeText, RESUMES, WAIT, YOURS } from './board.ts';
import type { PullLine } from './github.ts';
import { appStatusOf, inAppOf, ownOf, pausedOn, statusOf as stateOf, type LauncherNow } from './launcher.ts';
import { promptOf, type Need } from './prompts.ts';
import { decisionsNaming, eventsOf, inProgress, lastEvent, stagesOf, timeOf, type BoardLive } from './steps.ts';

export interface AccountReading {
  name: string;
  /** What its owner calls it, who wrote it in the collector's configuration. */
  short?: string | null;
  read: 'ok' | 'failed';
  /** The weekly window, used, in percent; null: no reading, and `usageWhy` says why. */
  week: number | null;
  resets: string | null;
  usageAt: string | null;
  usageWhy: 'expired' | 'unreadable' | 'old' | 'none' | null;
  /** What was used when it was read last, while it cannot be read, and when that was. */
  lastWeek?: number | null;
  lastAt?: string | null;
  /** What was used 48, 47, … 0 hours before `usageAt`. A report of an older collector has not the field, nor the other new ones. */
  hours?: (number | null)[] | null;
}
/** An account of Antigravity: the quotas of its two groups of models, each of a week and of 5 hours. Its sessions are in `TasksReading`. */
export interface AntigravityReading {
  name: string;
  short: string | null;
  at: string | null;
  why: 'signed-out' | 'closed' | 'unreadable' | 'old' | 'none' | null;
  lastAt: string | null;
  groups: GroupReading[];
}
export interface GroupReading {
  id: 'gemini' | '3p';
  week: number | null;
  resets: string | null;
  five: number | null;
  fiveResets: string | null;
  lastWeek: number | null;
  hours: (number | null)[] | null;
}
export interface SessionReading {
  id: string;
  account: string;
  name: string;
  kind: 'interactive' | 'background';
  status: 'busy' | 'waiting' | 'idle' | 'none';
  state: 'working' | 'blocked' | 'done' | 'failed' | 'stopped' | null;
  waitingFor: 'permission' | 'input' | 'sandbox' | 'worker' | 'dialog' | 'other' | null;
  since: string | null;
  link: string | null;
  /** The pull requests it opened in the projects' repositories, `krepi#189`, the newest 40; null: none to tell of, or not known. A report of an older collector has not the field. */
  pulls?: string[] | null;
}
/** A session of Antigravity. */
export interface TaskReading {
  project: ProjectId;
  task: EntityId | null;
  role: 'task' | 'lead' | 'review' | 'other';
  status: 'busy' | 'waiting' | 'idle' | 'unknown';
  waitingFor: 'permission' | 'input' | 'other' | null;
  since: string | null;
}
/** Those of the account that is signed in to the App: no other's can be read. `left`: how many more there are. */
export interface TasksReading {
  read: 'ok' | 'closed' | 'signed-out' | 'unreadable';
  /** While they cannot be read, when they were last. */
  readAt: string | null;
  account: string | null;
  sessions: TaskReading[];
  left: number;
}
export interface HeavyReading {
  slots: number;
  short: number;
  held: { slot: string; project: string | null; since: string }[];
  queue: { project: string | null; need: number; short: boolean; since: string }[];
  pressure: 1 | 2 | 4 | null;
  swapMiB: number | null;
}
/** One question of those a session asks at once. The answer is given in the app and is not read. */
export interface Asked { question: string; multi: boolean; options: { label: string; description: string }[] }
export interface QuestionReading { session: string; at: string; items: Asked[] }
interface Parts {
  accounts: AccountReading[]; sessions: SessionReading[]; heavy: HeavyReading | null; questions: QuestionReading[];
  /** Absent from a report of an older collector. */
  antigravity?: AntigravityReading[];
  /** Absent as well; null: the Mac has no account of Antigravity. */
  tasks?: TasksReading | null;
}
export type SessionsTopic = { state: 'unknown' } | ({ state: 'ok' } & Parts) | ({ state: 'silent'; last: string } & Parts);

/** Since when something waits. `ledger`: by an event of the ledger; `atLeast`: longer, it began before the events the site holds. */
export interface Since { at: string; ledger?: boolean; atLeast?: boolean }

/** Whom a session waits for: the owner, the session that leads its project, or something else. */
export type Who = 'you' | 'lead' | 'other';

export interface SessionRow {
  key: string;
  /** As every page writes it (`accountName`). */
  account: string;
  /** The task's title, 项目会话, or the session's own name. */
  title: Md;
  /** The session's name where the title is not it. */
  name?: string;
  project?: ProjectId;
  /** The task it works on; without one it is 不属于任务. */
  task?: EntityId;
  /** What its name says after the task's number. */
  note?: string;
  leads: boolean;
  /** It reviews, or does something else beside the session of the task. */
  beside?: boolean;
  /** Where it runs when that is not Claude Code: there is no link to it. */
  app?: 'Antigravity';
  /** Claude Code says nothing of how it is: most have no process any more. */
  ended?: true;
  /** It was stopped or broke off, and has done nothing since, though Claude Code still says how it is. */
  halted?: true;
  /** The ledger, or the bundle, has its task closed. */
  closed?: boolean;
  status: '忙' | '等输入' | '停着' | '出错停下' | '空闲' | '没有读数';
  /** Since when it has that status. */
  since?: string;
  who?: Who;
  /** One sentence: 等你批准一个操作. */
  waits?: string;
  /** What the owner has to do, where the session itself waits for him and no reason of the ledger says it. */
  need?: Need;
  /** What it asks, where a hook on the Mac passed it on. */
  asks?: Asked[];
  /** Since when it waits for the owner, where that is known: by the ledger when the ledger has the reason. */
  waited?: Since;
  /** The session in the app. */
  href?: string;
}

export interface SessionsView {
  /** Why nothing can be shown; the rest is then empty. */
  missing?: string;
  /** When the page was cut off, and why: from then on it hears of nothing. */
  cut?: { at: string; why: string };
  /** When the Mac reported last, once it no longer does. The ledger is still heard of. */
  silent?: string;
  /** The accounts whose sessions could not be read: those shown are not all. */
  unread: string[];
  /** Why the sessions of Antigravity are not all here. */
  apart?: string;
  /** Those that wait for the owner, the longest first. */
  yours: SessionRow[];
  /** The others: by project, the leading session first, then by name. */
  others: SessionRow[];
  accounts: AccountReading[];
  antigravity?: AntigravityReading[];
  heavy: HeavyReading | null;
}

/** The front page of Antigravity's Remote Control (antigravity.google/docs/remote-control): the way to a session itself has its id, which stays on the Mac. */
export const ANTIGRAVITY = 'https://antigravity.google.com/';

const TASK = /^[a-z]+\/\d+\.\d+\/[A-Z]\d{2}\/T\d{2}$/;

/**
 * An account as every page writes it: Claude Code 3 · north-2; without a short name Claude Code 3. The report calls it 账号 3, and so do
 * the config of the Mac's program, the ledger and an address of 用量统计 (OD-D723); one of Antigravity has one name, Antigravity 1. A space
 * within a short name is a no-break one, so that ./names.ts sees where it ends; how a line breaks at a name is the component Names'
 * (src/components/Names.tsx).
 */
export const accountName = ({ name, short }: { name: string; short?: string | null }): string => {
  const shown = name.replace(/^账号 /, 'Claude Code ');
  return short ? `${shown} · ${short.replaceAll(' ', '\u00a0')}` : shown;
};
export const accountNumber = (name: string): number => Number(/^账号 (\d+)$/.exec(name)?.[1]);
/** An account of the launcher's, which knows its number alone, as every page writes it. */
export const accountOf = (view: Pick<SessionsView, 'accounts'>, n: number): string => accountName(view.accounts.find(a => accountNumber(a.name) === n) ?? { name: `账号 ${n}` });
/** One of Antigravity's, whose number says nothing of Claude Code's. */
export const appAccountOf = (view: Pick<SessionsView, 'antigravity'>, n: number): string => accountName(view.antigravity?.find(a => a.name === `Antigravity ${n}`) ?? { name: `Antigravity ${n}` });

/** The launcher's own sessions are in the Mac's report as well (`claude agents --json` lists every one): a row's key ends with the same eight characters. */
export const isRowOf = (r: Pick<SessionRow, 'key'>, { session }: { session: string }): boolean => r.key.endsWith(` ${session}`);

const statusOf = (s: SessionReading): SessionRow['status'] => {
  if (s.status === 'waiting') return '等输入';
  if (s.state === 'failed') return '出错停下';
  if (s.state === 'blocked' || s.state === 'stopped') return '停着';
  if (s.state === 'done') return '空闲';
  return s.status === 'none' ? '没有读数' : s.status === 'busy' ? '忙' : '空闲';
};

const WHY: Record<Exclude<TasksReading['read'], 'ok'>, string> = { closed: 'App 没有开', 'signed-out': 'App 没有登录', unreadable: '原因在采集程序的日志里' };
function apartOf({ tasks, antigravity }: Parts): string | undefined {
  if (tasks === undefined) return antigravity?.length ? 'Antigravity 的会话没有读数：Mac 上传的报告里没有这一项，多半是采集程序还是旧的一版。' : undefined;
  if (!tasks) return undefined;
  if (tasks.read === 'ok') return tasks.left > 0 ? `Antigravity 还有 ${tasks.left} 个会话没有列出来。` : undefined;
  return `Antigravity 的会话现在读不到：${WHY[tasks.read]}；${tasks.readAt ? `上一次读到是 ${formatTime(tasks.readAt)}` : '采集程序起来以后还没有读到过'}。`;
}

const BESIDE = { review: '审查', other: '其他' } as const;
/** The sessions of Antigravity as those of Claude Code are read. The name is how the title of such a session begins; the title itself stays on the Mac. */
function rowsOf({ tasks, antigravity }: Parts, atlas: Atlas, factOf: (id: EntityId) => TaskFact | undefined): SessionRow[] {
  if (!tasks) return [];
  const known = antigravity?.find(a => a.name === tasks.account);
  const account = tasks.account ? accountName(known ?? { name: tasks.account }) : 'Antigravity，认不出是哪个账号', seen = new Map<string, number>();
  return tasks.sessions.map(s => {
    const [, stage, milestone, number] = s.task?.split('/') ?? [];
    const whose = `${s.project[0].toUpperCase()}${s.project.slice(1)}`, does = s.role === 'review' || s.role === 'other' ? BESIDE[s.role] : undefined;
    const name = [s.task ? `${whose} ${stage} ${milestone}/${number}` : whose, s.role === 'lead' ? '项目会话' : does].filter(Boolean).join(' ');
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    const row = rowOf({
      id: `${name} ${n}`, account: 'Antigravity', name, link: null, since: s.since, waitingFor: s.waitingFor, state: null, kind: 'interactive', status: s.status === 'unknown' ? 'none' : s.status,
    }, atlas, factOf, { project: s.project, ...(s.task ? { task: s.task } : {}), ...(does ? { note: does } : {}), leads: s.role === 'lead' }, !!does);
    return { ...row, ended: undefined, account, app: 'Antigravity', ...(s.waitingFor === 'other' ? { waits: '在等，读不出等什么' } : {}) };
  });
}

/** What the page shows of the channel's snapshot. */
export function sessionsOf(atlas: Atlas, live: BoardLive): SessionsView {
  const topic = live.topics.sessions as SessionsTopic | undefined;
  const none = { unread: [], yours: [], others: [], accounts: [], heavy: null };
  const cut = live.heard !== null;
  if (!topic) {
    if (live.phase === 'expired') return { ...none, missing: '登录过期了，读不到会话状态。' };
    const unheard = !cut && live.phase === 'retrying';
    return { ...none, missing: unheard ? '现在连不上网站的服务，读不到会话状态。' : '会话状态还没有接上：网站的服务还是旧的一版，或没有实时通道。' };
  }
  if (topic.state === 'unknown') return { ...none, missing: '还没有收到会话状态：Mac 上的采集程序没有在运行，或刚起来。' };

  const facts = taskFacts(atlas, live);
  const asked = new Map(topic.questions.map(q => [q.session, q.items]));
  const names = new Map(topic.accounts.map(a => [a.name, accountName(a)]));
  const rows = [
    ...topic.sessions.map(s => ({ ...rowOf(s, atlas, facts), account: names.get(s.account) ?? accountName({ name: s.account }), ...(s.waitingFor === 'input' && asked.has(s.id) ? { asks: asked.get(s.id) } : {}) })),
    ...rowsOf(topic, atlas, facts),
  ];
  const since = (r: SessionRow) => r.waited?.at ?? '9', apart = apartOf(topic);
  const yours = rows.filter(r => r.who === 'you').sort((a, b) => cmp(since(a), since(b)) || cmp(a.key, b.key));
  const others = rows.filter(r => r.who !== 'you').sort((a, b) =>
    order(a.project) - order(b.project) || Number(b.leads) - Number(a.leads) || cmp(a.name ?? a.title, b.name ?? b.title) || cmp(a.key, b.key));
  return {
    ...(cut ? { cut: { at: new Date(live.heard!).toISOString(), why: live.phase === 'expired' ? '登录过期了' : '和网站的连接断了' } } : {}),
    ...(topic.state === 'silent' ? { silent: topic.last } : {}),
    unread: topic.accounts.filter(a => a.read === 'failed').map(accountName), ...(apart ? { apart } : {}), yours, others,
    accounts: topic.accounts, ...(topic.antigravity ? { antigravity: topic.antigravity } : {}), heavy: topic.heavy,
  };
}

interface Wait { who: Who; text: string; since?: Since }
/** `agents`: whom its session has sent out and not heard of. */
interface TaskFact { closed: boolean; begun: boolean; decisions: string[]; asked?: Since; wait?: Wait; agents?: string }
/** The event that began each of the owner's reasons. */
const BEGAN: Record<string, string> = { 'owner-decision': 'wait.set', 'owner-pause': 'task.pause', stopped: 'task.stop' };

/** What the ledger says of a task, of the tasks it holds or the bundle's plans have. */
function taskFacts(atlas: Atlas, live: BoardLive): (id: EntityId) => TaskFact | undefined {
  const g = live.projection?.groups.main;
  const naming = g ? decisionsNaming(atlas, g) : new Map<string, string[]>();
  const stages = new Map(stagesOf(atlas, live).map(s => [`${s.project}/${s.stage}`, s]));
  const first = timeOf(live.recent, eventsOf(live.recent)[0]?.seq), paused = pausedOn(live);
  const last = (subject: string, test: (e: LedgerEvent) => boolean): Since | undefined => {
    const at = timeOf(live.recent, lastEvent(live.recent, subject, test)?.seq);
    return at ? { at, ledger: true } : first ? { at: first, ledger: true, atLeast: true } : undefined;
  };
  return id => {
    const x = g && Object.hasOwn(g.tasks, id) ? g.tasks[id] : undefined;
    if (!x) {
      // Of a project that is not switched, or without a ledger, the bundle alone says how far a task is.
      const t = atlas.getAs(id, 'task');
      return t && { closed: t.work === 'COMPLETE', begun: t.work === 'IN PROGRESS', decisions: naming.get(id) ?? [] };
    }
    const stage = stages.get(id.split('/').slice(0, 2).join('/'));
    const wait = stage?.next.tasks.get(id)?.slot.wait ?? shownWait(x, { inSlot: true, stopUntil: null });
    const flies = inProgress(x) && x.batch !== null && !(stage && recordMerged(stage.plan, id, x.batch));
    // A start that is proposed counts: its session is at work, and the record with it waits for its merge.
    const decisions = naming.get(id) ?? [];
    // One that corrects the registration is no other question.
    const asked = decisions.map(d => last(d, e => e.type === 'decision.open' && !e.corrects)).sort((a, b) => cmp(a?.at ?? '', b?.at ?? ''))[0];
    return {
      closed: x.closed, begun: !x.closed && x.start !== 'none', decisions, asked, wait: x.closed ? undefined : waitOf(x, flies, wait, paused.includes(id), test => last(id, test)),
      agents: flies && edgeOf(live.recent, id, x) !== 'back' ? AGENTS[x.phase ?? ''] : undefined,
    };
  };
}

function waitOf(x: TaskState, flies: boolean, wait: { reason: string; on: string | null } | null | undefined, paused: boolean, since: (test: (e: LedgerEvent) => boolean) => Since | undefined): Wait | undefined {
  if (wait && YOURS.includes(wait.reason)) {
    const text = wait.reason === 'owner-pause' ? '你叫停了这个任务' : wait.reason === 'stopped' ? '任务停下了，等你处置' : `等你定${wait.on ? `：${wait.on}` : ''}`;
    return { who: 'you', text, since: since(e => e.type === BEGAN[wait.reason]) };
  }
  if (flies && x.phase === 'awaiting-owner') return { who: 'you', text: '等你批准合并', since: since(e => e.type === 'batch.phase') };
  if (paused) return { who: 'you', text: `等${RESUMES.waits}` };
  if (!wait) return undefined;
  const { reason, on } = wait;
  if (reason === 'merge') return { who: 'other', text: `等合并${on ? ` ${on}` : ''}` };
  if (on && TASK.test(on)) return { who: 'other', text: `等 ${on} 做完` };
  if (reason === 'not-in-slot') return { who: 'other', text: '不在活动位上' };
  const what = WAIT[reason] ?? reason;
  return { who: 'other', text: `等${/^[!-~]/.test(what) ? ' ' : ''}${what}${on ? `：${on}` : ''}` };
}

/** `said`: what its name says; of one of Antigravity the report says it. */
function rowOf(s: SessionReading, atlas: Atlas, factOf: (id: EntityId) => TaskFact | undefined, said = readSessionName(s.name, ACTIVE_PROJECTS), beside = false): SessionRow {
  const fact = said?.task ? factOf(said.task) : undefined;
  const task = fact ? said!.task : undefined;
  const status = statusOf(s);
  const still = s.status !== 'waiting' && (s.state === 'blocked' || s.state === 'done' || (s.state === null && s.status === 'idle'));
  let who: Who | undefined;
  let waits: string | undefined;
  let need: Need | undefined;
  let waited: Since | undefined = s.since ? { at: s.since } : undefined;
  const prompt = promptOf(s);
  if (prompt) [who, waits, need] = ['you', prompt.waits, prompt.need];
  else if (beside) waits = undefined;
  else if (fact?.wait) ({ who, text: waits, since: waited } = fact.wait);
  else if (fact && !fact.closed && still && fact.decisions.length > 0) [who, waits, waited] = ['you', `等你回答 ${fact.decisions.join('、')}`, fact.asked];
  else if (fact?.begun && still) [who, waits] = fact.agents ? ['other', `等${fact.agents}`] : ['lead', '等项目会话'];
  else if (!fact && s.state === 'blocked') [who, waits, need] = ['you', '停下了，等你处理', 'settle'];
  else if (fact?.closed) waits = '任务已关闭';
  const title = task ? atlas.getAs(task, 'task')?.title ?? task : said?.leads ? `${said.project} ${said.stage ? `${said.stage} ` : ''}项目会话` : s.name;
  return {
    key: `${s.account} ${s.id}`, account: s.account, title, project: said?.project, task, leads: !!said?.leads, status, who, waits,
    ...(beside ? { beside } : {}), ...(s.status === 'none' ? { ended: true as const } : {}), ...(s.status === 'idle' && (s.state === 'stopped' || s.state === 'failed') ? { halted: true as const } : {}), ...(need ? { need } : {}), ...(fact?.closed ? { closed: true } : {}), ...(task && said?.note ? { note: said.note } : {}), ...(who === 'you' && waited ? { waited } : {}),
    ...(title === s.name ? {} : { name: s.name }), ...(s.since ? { since: s.since } : {}), ...(s.link ? { href: `https://claude.ai/code/${s.link}` } : {}),
  };
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const order = (p: ProjectId | undefined): number => (p && ACTIVE_PROJECTS.includes(p) ? ACTIVE_PROJECTS.indexOf(p) : ACTIVE_PROJECTS.length);

/** Of when what the page shows is: what comes from the ledger, and what comes from the Mac. */
export interface Times { ledger: number; mac: number }
export function timesOf(view: SessionsView, clock: number): Times {
  const ledger = view.cut ? Date.parse(view.cut.at) : clock;
  return { ledger, mac: view.silent ? Date.parse(view.silent) : ledger };
}
/** What there is to know before reading: of when it is, and what is not in it. */
export function notesOf(view: SessionsView): string[] {
  return [
    ...(view.cut ? [`${view.cut.why}，下面是 ${formatTime(view.cut.at)} 的样子。`] : []),
    ...(view.silent ? [`Mac 上的采集程序${view.cut ? '在那之前就' : ''}没有再上传，从那里读来的都是 ${formatTime(view.silent)} 的样子。`] : []),
    ...(view.unread.length > 0 ? [`${view.unread.join('、')} 的会话现在读不到，下面不全。`] : []),
    ...(view.apart ? [view.apart] : []),
  ];
}
/** 等了 82 分钟, 刚刚; while the Mac is silent, of what a session waits for by itself, 到 13:45 等了 15 分钟. */
export function waitedText(w: Since, { ledger, mac }: Times): string {
  const until = !w.ledger && mac !== ledger ? `到 ${formatTime(new Date(mac).toISOString()).slice(-5)} ` : '';
  const now = w.ledger ? ledger : mac;
  if (!until && !w.atLeast && now - Date.parse(w.at) < 60_000) return '刚刚';
  return `${until}等了 ${span(now, w.at)}${w.atLeast ? '以上' : ''}`;
}

/** For how long a session has what it has, 忙 12 分钟; without a time, and of one that was not read, the word alone. */
export const statusText = ({ status, since }: Pick<SessionRow, 'status' | 'since'>, now: number): string =>
  (!since || status === '没有读数' ? status : now - Date.parse(since) < 60_000 ? `${status} 不到 1 分钟` : `${status} ${span(now, since)}`);

/** Who works on a task, by the names of the sessions the Mac reports; an event of the ledger does not say it. */
export interface SessionLine {
  /** `own`: a session whose name has the task. `none`: all were read, and none has. `unread`: it is not known. */
  kind: 'own' | 'none' | 'unread';
  /** Of `none` that not all of Antigravity's were read: one of them may have it. */
  apart?: true;
  /** Of `none` the session that leads the project's stage, where there is one. */
  session?: { name: string; account: string; /** 忙, and with a clock also for how long. */ status: string; href?: string };
  /** How many more have the task in their name. */
  more: number;
  /** When the Mac reported last, once it no longer does. */
  last?: Time;
}

const lineIn = (view: SessionsView, clock?: number) => (r: SessionRow): NonNullable<SessionLine['session']> => ({
  name: r.name ?? r.title, account: r.account, status: clock === undefined ? r.status : statusText(r, timesOf(view, clock).mac), ...(r.href ? { href: r.href } : {}),
});
const busiest = (rows: SessionRow[]) => rows.sort((a, b) => Number(b.status === '忙') - Number(a.status === '忙'));
/** The session that leads a stage, where one that was read does. */
export function leadOn(view: SessionsView, project: string, stage: string, clock?: number): SessionLine['session'] {
  const [lead] = busiest([...view.yours, ...view.others].filter(r => r.leads && r.project === project && readSessionName(r.name ?? r.title, ACTIVE_PROJECTS)?.stage === stage));
  return lead && lineIn(view, clock)(lead);
}

/** Which session works on a task, no one that reviews it, and at `clock` for how long it has done what it does. While not all sessions were read, one of the task may be there; the one that leads the stage is still named when only Antigravity's were not, whose App is often shut. */
export function sessionOn(view: SessionsView, task: EntityId, clock?: number): SessionLine {
  const last = view.silent ? { last: view.silent } : {};
  const own = busiest([...view.yours, ...view.others].filter(r => r.task === task && !r.beside && !isReview(r)));
  if (own.length > 0) return { kind: 'own', session: lineIn(view, clock)(own[0]), more: own.length - 1, ...last };
  if (view.missing !== undefined || view.unread.length > 0) return { kind: 'unread', more: 0 };
  const [project, stage] = task.split('/');
  const lead = leadOn(view, project, stage, clock);
  if (view.apart !== undefined && !lead) return { kind: 'unread', more: 0 };
  return { kind: 'none', ...(view.apart === undefined ? {} : { apart: true }), ...(lead ? { session: lead } : {}), more: 0, ...last };
}

/** The same, also while the session that the launcher has of the task is stopped, which the Mac's report does not have; nor has it one in Antigravity while that App is shut, or another account is signed in. */
export function sessionLine(l: LauncherNow, view: SessionsView, task: EntityId, clock?: number): SessionLine {
  const line = sessionOn(view, task, clock), own = ownOf(l, task), inApp = inAppOf(l, task);
  if (line.kind === 'own' || !(own ?? inApp)) return line;
  return { kind: 'own', session: { name: sessionNameOf(task), ...(own ? { account: accountOf(view, own.account), status: stateOf(own) } : { account: appAccountOf(view, inApp!.account), status: appStatusOf(inApp!) }) }, more: 0 };
}

/** How far the task of a session is, by its row of the board: the batch and its phase, and the pull requests with their checks. */
export interface Step { text: string; pulls: PullLine[]; /** They cannot be read. */ unread: boolean }
export function stepOf(atlas: Atlas, live: BoardLive, { task, project, closed }: SessionRow): Step | undefined {
  if (!task || closed) return undefined;
  const rows = board(atlas, live).projects.get(project!)?.rows, row = rows?.find(r => r.task === task);
  if (row) return { text: placeText(row), pulls: row.pulls, unread: row.unread };
  return { text: !live.projection ? '台账没有读数' : rows ? '台账里没有在做' : '还没有接入台账', pulls: [], unread: false };
}

/** What the system says of its memory. */
export const pressureText = (p: HeavyReading['pressure']): string => (p === null ? '没有读数' : p === 1 ? '正常' : p === 2 ? '偏紧' : '很紧');

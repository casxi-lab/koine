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

import type { EntityId, Md, ProjectId, Time } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { recordMerged } from '../../shared/ledger/next.ts';
import type { LedgerEvent, TaskState } from '../../shared/ledger/projection.ts';
import { readSessionName } from '../../shared/session-names.ts';
import { shownWait } from '../../shared/ledger/wait.ts';
import type { Atlas } from '../data/atlas.ts';
import { formatTime } from '../lib/format.ts';
import { span } from './alerts.ts';
import { AGENTS, edgeOf, WAIT, YOURS } from './board.ts';
import { promptOf, type Need } from './prompts.ts';
import { decisionsNaming, eventsOf, inProgress, lastEvent, stagesOf, timeOf, type BoardLive } from './steps.ts';

export interface AccountReading {
  name: string;
  read: 'ok' | 'failed';
  /** The weekly window, used, in percent; null: no reading, and `usageWhy` says why. */
  week: number | null;
  resets: string | null;
  usageAt: string | null;
  usageWhy: 'expired' | 'unreadable' | 'old' | 'none' | null;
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
interface Parts { accounts: AccountReading[]; sessions: SessionReading[]; heavy: HeavyReading | null; questions: QuestionReading[] }
export type SessionsTopic = { state: 'unknown' } | ({ state: 'ok' } & Parts) | ({ state: 'silent'; last: string } & Parts);

/** Since when something waits. `ledger`: by an event of the ledger; `atLeast`: longer, it began before the events the site holds. */
export interface Since { at: string; ledger?: boolean; atLeast?: boolean }

/** Whom a session waits for: the owner, the session that leads its project, or something else. */
export type Who = 'you' | 'lead' | 'other';

export interface SessionRow {
  key: string;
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
  /** Those that wait for the owner, the longest first. */
  yours: SessionRow[];
  /** The others: by project, the leading session first, then by name. */
  others: SessionRow[];
  accounts: AccountReading[];
  heavy: HeavyReading | null;
}

const TASK = /^[a-z]+\/\d+\.\d+\/[A-Z]\d{2}\/T\d{2}$/;

const statusOf = (s: SessionReading): SessionRow['status'] => {
  if (s.status === 'waiting') return '等输入';
  if (s.state === 'failed') return '出错停下';
  if (s.state === 'blocked' || s.state === 'stopped') return '停着';
  if (s.state === 'done') return '空闲';
  return s.status === 'none' ? '没有读数' : s.status === 'busy' ? '忙' : '空闲';
};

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
  const rows = topic.sessions.map(s => ({ ...rowOf(s, atlas, facts), ...(s.waitingFor === 'input' && asked.has(s.id) ? { asks: asked.get(s.id) } : {}) }));
  const since = (r: SessionRow) => r.waited?.at ?? '9';
  const yours = rows.filter(r => r.who === 'you').sort((a, b) => cmp(since(a), since(b)) || cmp(a.key, b.key));
  const others = rows.filter(r => r.who !== 'you').sort((a, b) =>
    order(a.project) - order(b.project) || Number(b.leads) - Number(a.leads) || cmp(a.name ?? a.title, b.name ?? b.title) || cmp(a.key, b.key));
  return {
    ...(cut ? { cut: { at: new Date(live.heard!).toISOString(), why: live.phase === 'expired' ? '登录过期了' : '和网站的连接断了' } } : {}),
    ...(topic.state === 'silent' ? { silent: topic.last } : {}),
    unread: topic.accounts.filter(a => a.read === 'failed').map(a => a.name), yours, others, accounts: topic.accounts, heavy: topic.heavy,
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
  const first = timeOf(live.recent, eventsOf(live.recent)[0]?.seq);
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
      closed: x.closed, begun: !x.closed && x.start !== 'none', decisions, asked, wait: x.closed ? undefined : waitOf(x, flies, wait, test => last(id, test)),
      agents: flies && edgeOf(live.recent, id, x) !== 'back' ? AGENTS[x.phase ?? ''] : undefined,
    };
  };
}

function waitOf(x: TaskState, flies: boolean, wait: { reason: string; on: string | null } | null | undefined, since: (test: (e: LedgerEvent) => boolean) => Since | undefined): Wait | undefined {
  if (wait && YOURS.includes(wait.reason)) {
    const text = wait.reason === 'owner-pause' ? '你叫停了这个任务' : wait.reason === 'stopped' ? '任务停下了，等你处置' : `等你定${wait.on ? `：${wait.on}` : ''}`;
    return { who: 'you', text, since: since(e => e.type === BEGAN[wait.reason]) };
  }
  if (flies && x.phase === 'awaiting-owner') return { who: 'you', text: '等你批准合并', since: since(e => e.type === 'batch.phase') };
  if (!wait) return undefined;
  const { reason, on } = wait;
  if (reason === 'merge') return { who: 'other', text: `等合并${on ? ` ${on}` : ''}` };
  if (on && TASK.test(on)) return { who: 'other', text: `等 ${on} 做完` };
  if (reason === 'not-in-slot') return { who: 'other', text: '不在活动位上' };
  const what = WAIT[reason] ?? reason;
  return { who: 'other', text: `等${/^[!-~]/.test(what) ? ' ' : ''}${what}${on ? `：${on}` : ''}` };
}

function rowOf(s: SessionReading, atlas: Atlas, factOf: (id: EntityId) => TaskFact | undefined): SessionRow {
  const said = readSessionName(s.name, ACTIVE_PROJECTS);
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
  else if (fact?.wait) ({ who, text: waits, since: waited } = fact.wait);
  else if (fact && !fact.closed && still && fact.decisions.length > 0) [who, waits, waited] = ['you', `等你回答 ${fact.decisions.join('、')}`, fact.asked];
  else if (fact?.begun && still) [who, waits] = fact.agents ? ['other', `等${fact.agents}`] : ['lead', '等项目会话'];
  else if (!fact && s.state === 'blocked') [who, waits, need] = ['you', '停下了，等你处理', 'settle'];
  else if (fact?.closed) waits = '任务已关闭';
  const title = task ? atlas.getAs(task, 'task')?.title ?? task : said?.leads ? `${said.project} ${said.stage} 项目会话` : s.name;
  return {
    key: `${s.account} ${s.id}`, account: s.account, title, project: said?.project, task, leads: !!said?.leads, status, who, waits,
    ...(need ? { need } : {}), ...(task && said?.note ? { note: said.note } : {}), ...(who === 'you' && waited ? { waited } : {}),
    ...(title === s.name ? {} : { name: s.name }), ...(s.since ? { since: s.since } : {}), ...(s.link ? { href: `https://claude.ai/code/${s.link}` } : {}),
  };
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const order = (p: ProjectId | undefined): number => (p && ACTIVE_PROJECTS.includes(p) ? ACTIVE_PROJECTS.indexOf(p) : ACTIVE_PROJECTS.length);

const WHY: Record<NonNullable<AccountReading['usageWhy']>, string> = {
  expired: '这个账号的登录过期了', unreadable: '用量读不出来', old: '读数太旧', none: '还没有读过',
};
const FRESH = 15 * 60_000;
/** The reading of the usage as it counts at `now`: one of more than 15 minutes ago is none, whoever kept it that long. */
export const usageNow = (a: AccountReading, now: number): AccountReading =>
  a.week !== null && a.usageAt !== null && now - Date.parse(a.usageAt) > FRESH ? { ...a, week: null, resets: null, usageWhy: 'old' } : a;
export const usageWhy = (a: AccountReading): string => WHY[a.usageWhy ?? 'none'];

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
  ];
}
/** 等了 82 分钟, 刚刚; while the Mac is silent, of what a session waits for by itself, 到 13:45 等了 15 分钟. */
export function waitedText(w: Since, { ledger, mac }: Times): string {
  const until = !w.ledger && mac !== ledger ? `到 ${formatTime(new Date(mac).toISOString()).slice(-5)} ` : '';
  const now = w.ledger ? ledger : mac;
  if (!until && !w.atLeast && now - Date.parse(w.at) < 60_000) return '刚刚';
  return `${until}等了 ${span(now, w.at)}${w.atLeast ? '以上' : ''}`;
}

/** How full the weekly window is: from 80 % it is getting short, from 95 % it is nearly gone. */
export const usageLevel = (week: number): 'fine' | 'short' | 'gone' => (week >= 95 ? 'gone' : week >= 80 ? 'short' : 'fine');

/** Who works on a task, by the names of the sessions the Mac reports; an event of the ledger does not say it. */
export interface SessionLine {
  /** `own`: a session whose name has the task. `none`: all were read, and none has. `unread`: it is not known. */
  kind: 'own' | 'none' | 'unread';
  /** Of `none` the session that leads the project's stage, where there is one. */
  session?: { name: string; account: string; status: SessionRow['status']; href?: string };
  /** How many more have the task in their name. */
  more: number;
  /** When the Mac reported last, once it no longer does. */
  last?: Time;
}

/** Which session works on a task. While one account could not be read, a session of the task may be there. */
export function sessionOn(view: SessionsView, task: EntityId): SessionLine {
  const all = [...view.yours, ...view.others];
  const busiest = (rows: SessionRow[]) => rows.sort((a, b) => Number(b.status === '忙') - Number(a.status === '忙'));
  const lineOf = ({ name, title, account, status, href }: SessionRow) => ({ name: name ?? title, account, status, ...(href ? { href } : {}) });
  const last = view.silent ? { last: view.silent } : {};
  const own = busiest(all.filter(r => r.task === task));
  if (own.length > 0) return { kind: 'own', session: lineOf(own[0]), more: own.length - 1, ...last };
  if (view.missing !== undefined || view.unread.length > 0) return { kind: 'unread', more: 0 };
  const [project, stage] = task.split('/');
  const lead = busiest(all.filter(r => r.leads && r.project === project && readSessionName(r.name ?? r.title, ACTIVE_PROJECTS)?.stage === stage))[0];
  return { kind: 'none', ...(lead ? { session: lineOf(lead) } : {}), more: 0, ...last };
}

/** What the system says of its memory. */
export const pressureText = (p: HeavyReading['pressure']): string => (p === null ? '没有读数' : p === 1 ? '正常' : p === 2 ? '偏紧' : '很紧');

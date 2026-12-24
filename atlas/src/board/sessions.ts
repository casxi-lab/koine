// The page 会话与用量 (koine/0.4/A03/T00): the topic `sessions` of the live channel (deploy/README.md, Topics), which a program
// on the Mac reads from the four accounts, beside what the ledger says of the tasks the sessions work on. Pure. A source that
// was not read says so and never reads as zero or as idle.
//
// Whom a session waits for is the first that holds of (the start record's table, D1):
// 1. it stands at a prompt: the owner, who alone can answer it, in the app;
// 2. its task waits for the owner, as the overview has it (`YOURS`, and a batch in `awaiting-owner`);
// 3. its task has another reason to wait in the ledger;
// 4. it stands still and an open decision names its task: the owner;
// 5. it stands still and its task is in progress: the session that leads the project, to which a task's session hands
//    whatever it cannot do itself. The ledger has no value for this;
// 6. a session of no task is blocked: the owner;
// 7. nobody.
// What a session itself says it waits for comes from its conversation and is not read; the question it asks with the
// question tool is, for a hook passes that on (deploy/README.md, Questions of a session).

import type { EntityId, Md, ProjectId } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { recordMerged } from '../../shared/ledger/next.ts';
import type { TaskState } from '../../shared/ledger/projection.ts';
import { readSessionName } from '../../shared/session-names.ts';
import { shownWait } from '../../shared/ledger/wait.ts';
import type { Atlas } from '../data/atlas.ts';
import { WAIT, YOURS } from './board.ts';
import { decisionsNaming, inProgress, stagesOf, type BoardLive } from './steps.ts';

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
export interface Asked { header: string; question: string; multi: boolean; options: { label: string; description: string }[] }
export interface QuestionReading { session: string; at: string; items: Asked[] }
interface Parts { accounts: AccountReading[]; sessions: SessionReading[]; heavy: HeavyReading | null; questions: QuestionReading[] }
export type SessionsTopic = { state: 'unknown' } | ({ state: 'ok' } & Parts) | ({ state: 'silent'; last: string } & Parts);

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
  leads: boolean;
  /** 忙, 等输入, 停着, 空闲, 没有读数 */
  status: '忙' | '等输入' | '停着' | '空闲' | '没有读数';
  who?: Who;
  /** One sentence: 等你批准一个操作. */
  waits?: string;
  /** What it asks, where a hook on the Mac passed it on. */
  asks?: Asked[];
  since?: string;
  /** The session in the app. */
  href?: string;
}

export interface SessionsView {
  /** Why nothing can be shown; the rest is then empty. */
  missing?: string;
  /** From when what is shown is, when it is not of now: the Mac no longer reports, or the page is cut off. */
  stale?: { at?: string; why: string };
  /** The accounts whose sessions could not be read: those shown are not all. */
  unread: string[];
  /** Those that wait for the owner, the longest first. */
  yours: SessionRow[];
  /** The others: by project, the leading session first, then by name. */
  others: SessionRow[];
  accounts: AccountReading[];
  heavy: HeavyReading | null;
}

const PROMPT: Record<NonNullable<SessionReading['waitingFor']>, string> = {
  permission: '等你批准一个操作', input: '等你回答问题', sandbox: '等你放行一个受限的操作', worker: '等你批准子代理的操作',
  dialog: '有一个对话框等你点', other: '停在一个提示上，等你处理',
};
const TASK = /^[a-z]+\/\d+\.\d+\/[A-Z]\d{2}\/T\d{2}$/;

const statusOf = (s: SessionReading): SessionRow['status'] => {
  if (s.status === 'waiting') return '等输入';
  if (s.state === 'blocked' || s.state === 'failed' || s.state === 'stopped') return '停着';
  if (s.status === 'none') return '没有读数';
  return s.status === 'busy' && s.state !== 'done' ? '忙' : '空闲';
};

/** What the page shows of the channel's snapshot. */
export function sessionsOf(atlas: Atlas, live: BoardLive): SessionsView {
  const topic = live.topics.sessions as SessionsTopic | undefined;
  const none = { unread: [], yours: [], others: [], accounts: [], heavy: null };
  const cut = live.heard !== null;
  if (!topic) {
    const unheard = !cut && (live.phase === 'retrying' || live.phase === 'expired');
    return { ...none, missing: unheard ? '现在连不上网站的服务，读不到会话状态。' : '会话状态还没有接上：网站的服务还是旧的一版，或没有实时通道。' };
  }
  if (topic.state === 'unknown') return { ...none, missing: '还没有收到会话状态：Mac 上的采集程序没有在运行，或刚起来。' };

  const facts = taskFacts(atlas, live);
  const asked = new Map(topic.questions.map(q => [q.session, q.items]));
  const rows = topic.sessions.map(s => ({ ...rowOf(s, atlas, facts), ...(asksNow(s) && asked.has(s.id) ? { asks: asked.get(s.id) } : {}) }));
  const since = (r: SessionRow) => r.since ?? '9';
  const yours = rows.filter(r => r.who === 'you').sort((a, b) => cmp(since(a), since(b)) || cmp(a.key, b.key));
  const others = rows.filter(r => r.who !== 'you').sort((a, b) =>
    order(a.project) - order(b.project) || Number(b.leads) - Number(a.leads) || cmp(a.name ?? a.title, b.name ?? b.title) || cmp(a.key, b.key));
  const stale = topic.state === 'silent' ? { at: topic.last, why: 'Mac 上的采集程序没有再上传' }
    : cut ? { at: new Date(live.heard!).toISOString(), why: live.phase === 'expired' ? '登录过期了' : '和网站的连接断了' } : undefined;
  return { stale, unread: topic.accounts.filter(a => a.read === 'failed').map(a => a.name), yours, others, accounts: topic.accounts, heavy: topic.heavy };
}

interface TaskFact { closed: boolean; begun: boolean; decisions: string[]; wait?: { who: Who; text: string } }

/** What the ledger says of a task, of the tasks it holds or the bundle's plans have. */
function taskFacts(atlas: Atlas, live: BoardLive): (id: EntityId) => TaskFact | undefined {
  const g = live.projection?.groups.main;
  const naming = g ? decisionsNaming(g) : new Map<string, string[]>();
  const stages = new Map(stagesOf(atlas, live).map(s => [`${s.project}/${s.stage}`, s]));
  return id => {
    const x = g && Object.hasOwn(g.tasks, id) ? g.tasks[id] : undefined;
    if (!x) {
      // Of a project that is not switched, or without a ledger, the bundle alone says how far a task is.
      const t = atlas.getAs(id, 'task');
      return t && { closed: t.work === 'COMPLETE', begun: t.work === 'IN PROGRESS', decisions: naming.get(id) ?? [] };
    }
    const stage = stages.get(id.split('/').slice(0, 2).join('/'));
    const wait = stage?.next.tasks.get(id)?.slot.wait ?? shownWait(x, { inSlot: true, stopUntil: null });
    const flies = inProgress(x) && !x.stopped && !x.paused && x.batch !== null && !(stage && recordMerged(stage.plan, id, x.batch));
    // A start that is proposed counts: its session is at work, and the record with it waits for its merge.
    return { closed: x.closed, begun: !x.closed && x.start !== 'none', decisions: naming.get(id) ?? [], wait: x.closed ? undefined : waitOf(x, flies, wait) };
  };
}

function waitOf(x: TaskState, flies: boolean, wait: { reason: string; on: string | null } | null | undefined): TaskFact['wait'] {
  if (wait && YOURS.includes(wait.reason)) {
    const text = wait.reason === 'owner-pause' ? '你叫停了这个任务' : wait.reason === 'stopped' ? '任务停下了，等你处置' : `等你定${wait.on ? `：${wait.on}` : ''}`;
    return { who: 'you', text };
  }
  if (flies && x.phase === 'awaiting-owner') return { who: 'you', text: '等你批准合并' };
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
  if (s.status === 'waiting') [who, waits] = ['you', PROMPT[s.waitingFor ?? 'other']];
  else if (fact?.wait) ({ who, text: waits } = fact.wait);
  else if (fact && !fact.closed && still && fact.decisions.length > 0) [who, waits] = ['you', `等你回答 ${fact.decisions.join('、')}`];
  else if (fact?.begun && still) [who, waits] = ['lead', '等项目会话'];
  else if (!fact && s.state === 'blocked') [who, waits] = ['you', '停下了，等你处理'];
  else if (fact?.closed) waits = '任务已关闭';
  const title = task ? atlas.getAs(task, 'task')?.title ?? task : said?.leads ? `${said.project} ${said.stage} 项目会话` : s.name;
  return {
    key: `${s.account} ${s.id}`, account: s.account, title, project: said?.project, task, leads: !!said?.leads, status, who, waits,
    ...(title === s.name ? {} : { name: s.name }), ...(s.since ? { since: s.since } : {}), ...(s.link ? { href: `https://claude.ai/code/${s.link}` } : {}),
  };
}

/** Whether a session stands at a prompt that can be a question: a request to permit something is none. */
const asksNow = (s: SessionReading): boolean => s.status === 'waiting' && s.waitingFor !== 'sandbox' && s.waitingFor !== 'worker';

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const order = (p: ProjectId | undefined): number => (p && ACTIVE_PROJECTS.includes(p) ? ACTIVE_PROJECTS.indexOf(p) : ACTIVE_PROJECTS.length);

const WHY: Record<NonNullable<AccountReading['usageWhy']>, string> = {
  expired: '这个账号的登录过期了', unreadable: '用量读不出来', old: '读数太旧', none: '还没有读过',
};
export const usageWhy = (a: AccountReading): string => WHY[a.usageWhy ?? 'none'];

/** How full the weekly window is: from 80 % it is getting short, from 95 % it is nearly gone. */
export const usageLevel = (week: number): 'fine' | 'short' | 'gone' => (week >= 95 ? 'gone' : week >= 80 ? 'short' : 'fine');

/** What the system says of its memory. */
export const pressureText = (p: HeavyReading['pressure']): string => (p === null ? '没有读数' : p === 1 ? '正常' : p === 2 ? '偏紧' : '很紧');

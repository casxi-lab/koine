// 待你决定 as one list (koine/0.4/A01/T03 D3), of which every page takes its number: what the owner himself has to do
// (`mine`), what the project's session does without him (`lead`), and the questions that can wait (`later`). Pure functions
// of the bundle and the live channel. `mine` is the first group of the board's cards (askGroup, ./board.ts) and the sessions
// that wait for him in the app (./sessions.ts); what the ledger and a session both say of one task is one thing, once.
// What no source says is left out or said to be so: no time is made up, and nothing unread reads as none.

import type { EntityId, Md, ProjectId } from '../../shared/model.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import { mdToPlain } from '../lib/format.ts';
import { askGroup, board, type Ask, type AskKind, type Source } from './board.ts';
import type { Need } from './prompts.ts';
import { sessionOn, sessionsOf, type SessionRow, type Since } from './sessions.ts';
import { eventsOf, lastEvent, timeOf, type BoardLive } from './steps.ts';

export const NEEDS = ['approve', 'settle', 'answer'] as const satisfies readonly Need[];
export const NEED: Readonly<Record<Need, string>> = { approve: '授权', settle: '处置', answer: '回答' };

export interface Todo {
  /** Its own among all: a task may wait for an approval and for an answer. */
  key: string;
  /** What an address names it by: the number of the task or the decision, else the session. */
  ref: string;
  need: Need;
  project?: ProjectId;
  /** The task or the decision; absent for a session that works on none. */
  id?: EntityId;
  title: Md;
  /** Where a session alone asks, in the app: the first of its questions in its own words, which a page has for the title, and how many more there are. */
  asked?: { text: string; more: number };
  batch?: number;
  /** One sentence: why it waits for the owner. */
  why: string;
  /** The tasks that wait for it: of a decision those it holds up, else the task itself. */
  tasks: EntityId[];
  /** Since when; absent where nothing says it. */
  since?: Since;
  /** Where the ledger or the bundle says it; absent where a session alone does. */
  source?: Source;
  ask?: Ask;
  /** The sessions that wait for him over it. */
  sessions: SessionRow[];
  /** Where he can answer in the app: the session that asks, else the one that works on the task, else the one that leads the stage. */
  app?: { name: string; href: string };
}
export interface Todos { mine: Todo[]; lead: Ask[]; later: Ask[] }

const NEED_OF: Partial<Record<AskKind, Need>> = { approve: 'approve', stopped: 'settle', answer: 'answer' };
/** The event that began each of the ledger's reasons; one that corrects a question is no other question. */
const BEGAN: Partial<Record<AskKind, (e: LedgerEvent) => boolean>> = {
  approve: e => e.type === 'batch.phase' && e.payload.phase === 'awaiting-owner',
  stopped: e => e.type === 'task.stop',
  answer: e => (e.type === 'decision.open' && !e.corrects) || e.type === 'wait.set',
};

const held = new WeakMap<BoardLive, { atlas: Atlas; todos: Todos }>();

/** The three lists of what the channel holds; kept for its last answer, which several components ask for. */
export function todosOf(atlas: Atlas, live: BoardLive): Todos {
  const last = held.get(live);
  if (last?.atlas === atlas) return last.todos;
  const todos = build(atlas, live);
  held.set(live, { atlas, todos });
  return todos;
}

/** How many wait for the owner, the one number of every page; undefined without a ledger, which alone says that there are no more. */
export const owing = (atlas: Atlas, live: BoardLive): number | undefined => (live.projection ? todosOf(atlas, live).mine.length : undefined);

function build(atlas: Atlas, live: BoardLive): Todos {
  const { asks } = board(atlas, live);
  const mine = asks.filter(a => askGroup(a) === 1).map((a): Todo => {
    const since = sinceOf(live, a);
    return {
      key: `${a.kind} ${a.id}`, ref: a.id, need: NEED_OF[a.kind]!, project: a.project, id: a.id, title: a.title, ...(a.batch === undefined ? {} : { batch: a.batch }),
      why: whyOf(atlas, live, a), tasks: a.tasks ?? [a.id], ...(since ? { since } : {}), source: a.source, ask: a, sessions: [],
    };
  });
  const view = sessionsOf(atlas, live);
  for (const row of view.yours) {
    if (!row.need) continue; // the ledger's reason, which has its card
    const item = row.task && (mine.find(t => t.id === row.task) ?? mine.find(t => t.tasks.includes(row.task!)));
    if (item) item.sessions.push(row);
    else {
      mine.push({
        key: `session ${row.key}`, ref: row.task ?? row.key, need: row.need, ...(row.project ? { project: row.project } : {}), ...(row.task ? { id: row.task } : {}), title: row.title,
        ...(row.asks?.[0] ? { asked: { text: row.asks[0].question, more: row.asks.length - 1 } } : {}),
        why: row.asks?.[0] ? `${mdToPlain(row.title)}；会话在 App 里问的，还没有记进台账` : row.waits!, tasks: row.task ? [row.task] : [], ...(row.waited ? { since: row.waited } : {}), sessions: [row],
      });
    }
  }
  for (const t of mine) {
    const asking = t.sessions.find(s => s.href), on = asking || !t.tasks[0] ? undefined : sessionOn(view, t.tasks[0]).session;
    if (asking) t.app = { name: asking.name ?? asking.title, href: asking.href! };
    else if (on?.href) t.app = { name: on.name, href: on.href };
  }
  mine.sort(longestFirst);
  return { mine, lead: asks.filter(a => [2, 3].includes(askGroup(a))), later: asks.filter(a => askGroup(a) === 4) };
}

/** The longest first, and before it what began at a time that nothing says. */
function longestFirst(a: Todo, b: Todo): number {
  const known = ({ since }: Todo) => Number(!!since && !since.atLeast);
  const at = ({ since }: Todo) => (since ? Date.parse(since.at) : 0);
  const seq = ({ source }: Todo) => source?.ledger?.seq ?? Number.MAX_SAFE_INTEGER;
  return known(a) - known(b) || at(a) - at(b) || seq(a) - seq(b);
}

/** Since when a card waits: by the event that began it; where that is older than the events the page holds, at least since the first of these. */
function sinceOf({ recent }: BoardLive, a: Ask): Since | undefined {
  if (!a.source.ledger) return a.at ? { at: a.at, ledger: true } : undefined;
  const at = timeOf(recent, lastEvent(recent, a.id, BEGAN[a.kind])?.seq);
  if (at) return { at, ledger: true };
  const first = timeOf(recent, eventsOf(recent)[0]?.seq);
  return first ? { at: first, ledger: true, atLeast: true } : undefined;
}

export const UNREAD = '没有读数';
/** The stop of a task: until when it is to stand still only this event says, and only while it is among the last. */
export const stopOf = (live: BoardLive, task: EntityId): LedgerEvent | undefined => lastEvent(live.recent, task, e => e.type === 'task.stop');
export const textOf = (x: unknown): string | undefined => (typeof x === 'string' && x !== '' ? x : undefined);

function whyOf(atlas: Atlas, live: BoardLive, a: Ask): string {
  if (a.kind === 'approve') return `第 ${a.batch} 批审查过了，合并要你批准`;
  if (a.kind === 'stopped') return `停下了，在等：${textOf(stopOf(live, a.id)?.payload.until) ?? UNREAD}`;
  const [first, ...more] = a.tasks ?? [];
  if (first) return `${mdToPlain(atlas.getAs(first, 'task')?.title) || first}${more.length > 0 ? ` 等 ${more.length + 1} 个任务` : ''}在等这个回答`;
  return a.note ?? '在等你的决定';
}

/** `可以过阶段门 1、可以关闭 1、可以开批 2、可以开工 4`: what the project's session can do, by kind. */
export function leadText(lead: readonly Ask[]): string {
  const WORD: Partial<Record<AskKind, string>> = { gate: '可以过阶段门', close: '可以关闭', 'open-batch': '可以开批', start: '可以开工' };
  return Object.entries(WORD).map(([kind, word]) => [word, lead.filter(a => a.kind === kind).length] as const).filter(([, n]) => n > 0).map(([word, n]) => `${word} ${n}`).join('、');
}

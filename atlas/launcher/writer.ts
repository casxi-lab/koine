// Writing one event of a session's into the ledger (koine/0.4/A02/T02, design rows 59 to 72), in a process of its own that lives for it alone
// (writer-main.ts): the channel server of the session starts it with an empty environment in a worktree of the project, for the
// ledger agent recognises the project by the directory of the process that asks it. It reads and writes no file there.
//
// It writes for the task that it is told and for no other, and only what is on the list here: whatever else it is given it refuses by itself,
// before it connects, and does not leave it to the agent. What the agent answers it hands back in the agent's words.
//
// Without an answer nobody knows whether the event is written, or waits in the agent's queue. So that is looked at first, and once it is empty the same
// event is sent again, by whose id the ledger has it once at most, for not quite a minute; then it is `unknown`, and nobody is to write it anew.
//
// A batch is opened with criteria that the task has in the plan, which no guard looks at (row 66): they are looked up first (criteria.ts), and
// where that cannot be done nothing is written.
//
// Before the questions of a session are written (koine/0.4/A02/T03, design rows 10 and 14) a number is wanted for each, which is a draft of its own here,
// `TAKES`: the agent judges them together, and gives a number for each or none. That is asked once: with its answer the numbers are lost, and are asked for
// no second time.

import { setTimeout as delay } from 'node:timers/promises';
import type { Answer, Outcome } from '../ledger/agent/agent.ts';
import { isInner } from '../ledger/inner.ts';
import { ask, type ClientOptions, NoAnswer, PeerMismatch } from '../ledger/write/client.ts';
import { AT_ONCE, type Asked, problemOf } from '../shared/ask.ts';
import { sessionNameOf } from '../shared/session-names.ts';
import { ACKED } from './prompts.ts';
import type { Written } from './protocol.ts';
import type { Planned } from './criteria.ts';
import { isStage, stageOf } from './stage.ts';
import { ABOUT, type Draft, isNoted, isOfOne, refusalOf, TAKES, TASK, type Wrote } from './wire.ts';

/** What it is given, as JSON on its standard input. `waits`: see `Write` in wire.ts. */
export interface Given {
  task: string;
  /** `projects`: those that there are. `koine`: see `LedgerOf` in wire.ts. */
  ledger: { socket: string; agent: number; projects: string[]; koine?: string };
  draft: Draft;
  waits?: boolean;
}

const keys = (v: object) => Object.keys(v).sort().join();
const ofBatch = (d: Draft, task: string, _: string, projects: readonly string[]) => d.subject === task && stageOf(d, projects) !== undefined;
/** A question of the task's own session, as shared/ask.ts makes it of what the session gave. */
const isAsked = (p: unknown, task: string): boolean => {
  const { question, options, tasks, criteria, asked_by } = p as Asked, areTexts = (v: unknown) => Array.isArray(v) && v.every(x => typeof x === 'string');
  return keys(p as object) === 'asked_by,criteria,options,question,tasks' && typeof question === 'string' && areTexts(options) && areTexts(criteria) && areTexts(tasks) && tasks.join() === task && asked_by === sessionNameOf(task)
    && criteria.every(c => c.startsWith(`${task}#`) && /^D[1-9][0-9]?$/.test(c.slice(task.length + 1))) && problemOf({ question, options }, isInner) === undefined;
};
/** The events that it writes, and what is right in each for the session of `task`. Of a question's number the ledger's guards judge, and `TAKES` is no event. */
const TYPES: Readonly<Record<string, (d: Draft, task: string, project: string, projects: readonly string[]) => boolean>> = {
  'notice.send': ({ subject, payload: p }, task, _, projects) =>
    subject === task && keys(p) === 'about,kind,to' && isNoted(p.kind) && typeof p.about === 'string' && ABOUT.test(p.about) && isOfOne(p.about, projects)
    && Array.isArray(p.to) && p.to.length === 1 && projects.includes(p.to[0] as string),
  'notice.ack': ({ subject, payload: p }, _, project) => subject === project && keys(p) === 'from,notice,summary' && p.from === project && Number.isSafeInteger(p.notice) && (p.notice as number) > 0 && p.summary === ACKED,
  'batch.open': ofBatch,
  'batch.phase': ofBatch,
  'decision.open': ({ subject, payload }, task) => /^OD-[A-Z][0-9]{2,}$/.test(subject) && isAsked(payload, task),
  [TAKES]: ({ subject, payload: p }, task) => subject === task && keys(p) === 'questions' && Array.isArray(p.questions) && p.questions.length > 0 && p.questions.length <= AT_ONCE && p.questions.every(q => isAsked(q, task)),
};
/** Whether it is an event that the session of the task may have written here. */
export function mayWrite(task: unknown, d: Draft, projects: readonly string[]): boolean {
  return typeof task === 'string' && TASK.test(task) && keys(d) === (d.type === 'batch.open' ? 'id,note,payload,subject,type' : 'id,payload,subject,type') && typeof d.id === 'string' && Object.hasOwn(TYPES, d.type) && TYPES[d.type](d, task, projectOf(task), projects);
}
const projectOf = (task: string) => task.slice(0, task.indexOf('/'));

/** How long it asks in all, one time, and how long it waits before the next. */
const ALL_MS = 50_000, ONE_MS = 20_000, NEXT_MS = 2_000;
export interface Means {
  readPeer: ClientOptions['readPeer'];
  /** The criteria of a task, in the plan that the checkout has (criteria.ts); none when that takes too long. */
  planned: (koine: string, task: string) => Promise<Planned | undefined>;
  /** For tests: the asking and the time. */
  ask?: typeof ask;
  sleep?: (ms: number) => Promise<unknown>;
  clock?: () => number;
}

/** What a refusal says of the event; undefined: that it is to be asked again. */
function refusal(code: string, reason: string): Written | undefined {
  const w = refusalOf({ code, reason });
  return w.is === 'refused' && code === 'server-409' ? undefined : w;
}
/** The agent's refusals of the one who asks: none is of the event, and with each nothing was written. Some pass. */
const PASSING = new Set(['peer-cwd-timeout', 'not-read-back', 'key-not-in-use']);

export async function write({ task, ledger, draft, waits }: Given, m: Means): Promise<Omit<Wrote, 'from'>> {
  const rejected: Wrote['rejected'] = [], read: Pick<Wrote, 'plan' | 'missing'> = {}, over = (written: Written) => ({ written, rejected, ...read });
  if (!mayWrite(task, draft, ledger.projects)) return over({ is: 'failed', code: 'not-its-own' });
  if (draft.type === TAKES) return take({ task, ledger, questions: draft.payload.questions as Asked[] }, m);
  const clock = m.clock ?? (() => performance.now()), sleep = m.sleep ?? delay, until = clock() + ALL_MS, left = () => until - clock();
  const actor = { session: 'task', label: sessionNameOf(task) }, event = { ...draft, project: projectOf(task) };
  let submit = { op: 'submit', actor, events: [event as typeof event & { expect?: number }] };
  if (draft.type === 'batch.open' && !waits) {
    const why = await lacks(ledger.koine, task, draft.payload.criteria as string[], read, m);
    if (why) return over({ is: 'failed', code: why });
  }
  /** One of a batch's phases that waited since an earlier call; and, once it waits no more, that it is only asked whether it is there. */
  const isLate = waits === true && isStage(draft.type);
  let isAsked = false;
  /** Whether it may be in the agent's queue: that has to be empty before it is sent, or it would be there twice. */
  let mayWait = waits === true;
  /** What is said when the time is over. */
  let last = { is: 'failed', code: 'unreachable' } as Written;
  const lost = () => {
    last = { is: 'unknown' };
    mayWait = true;
  };
  const say = async (request: Record<string, unknown>): Promise<Answer | undefined> => {
    try {
      const a = await (m.ask ?? ask)({ socket: ledger.socket, agentUid: ledger.agent, readPeer: m.readPeer, timeoutMs: Math.max(1, Math.min(ONE_MS, left())) }, request);
      // It failed on the request and does not say how far it had come.
      if (!a.ok && a.code === 'internal') lost();
      return a;
    } catch (e) {
      if (e instanceof PeerMismatch && last.is !== 'unknown') last = { is: 'failed', code: 'not-the-agent' };
      else if (e instanceof NoAnswer && request.op === 'submit') lost();
      return undefined;
    }
  };
  for (let isFirst = true; ; isFirst = false) {
    if (!isFirst) {
      if (left() <= NEXT_MS) return over(last);
      await sleep(NEXT_MS);
    }
    const a = await say(mayWait ? { op: 'flush', actor } : submit), now = of(a?.outcomes?.[0]);
    // All of them first, for the agent tells each once.
    rejected.push(...(a?.rejected ?? []).filter(r => r.id !== draft.id));
    // What became of it now, before what the agent has to tell of it from before.
    if (now && now.is !== 'refused') return over(now);
    for (const r of (a?.rejected ?? []).filter(r => r.id === draft.id)) {
      const own = isLate ? refusalOf(r) : refusal(r.code, r.reason);
      if (own) return over(own);
    }
    if (!a) continue;
    if (mayWait && a.ok) {
      if ((a.waiting ?? 0) > 0) return over({ is: 'queued' });
      mayWait = false;
      // It was stored, or refused, which the agent may have told somebody else, or never got there. One of a batch's phases that waited since an earlier
      // call is not to be written now: it would come after those that were written since, and the board go back to it. So the ledger is asked with what no
      // event of a batch expects: of an id that it has it says so first (deploy/atlas_server/ledger.py), and else it refuses. All others are sent
      // again: one that is there is not written twice.
      if (isLate) {
        isAsked = true;
        submit = { ...submit, events: [{ ...event, expect: 0 }] };
      }
      continue;
    }
    if (isAsked && a.outcomes?.[0]?.code === 'server-409' && refusalOf({ code: '', reason: a.outcomes[0].reason! }).is === 'refused') return over({ is: 'failed', code: 'not-there' });
    if (now) return over(now);
    const code = a.outcomes?.[0]?.code ?? a.code ?? 'no-outcome';
    if (last.is !== 'unknown') last = { is: 'failed', code };
    if (!a.outcomes && !PASSING.has(code) && code !== 'internal') return over(last);
  }
}
/** A number for each of these questions, or none. */
async function take({ task, ledger, questions }: Pick<Given, 'task' | 'ledger'> & { questions: Asked[] }, m: Means): Promise<Omit<Wrote, 'from'>> {
  const clock = m.clock ?? (() => performance.now()), until = clock() + ALL_MS, left = () => until - clock(), read: Pick<Wrote, 'plan' | 'missing'> = {}, over = (written: Written, more: Partial<Wrote> = {}) => ({ written, rejected: [], ...read, ...more });
  let prefix: string | undefined;
  const criteria = [...new Set(questions.flatMap(q => q.criteria.map(c => c.slice(task.length + 1))))], planned: Means['planned'] = async (...of) => {
    const plan = await m.planned(...of);
    prefix = plan?.decisions;
    return plan && criteria.length === 0 ? { ...plan, criteria: [] } : plan;
  };
  const why = await lacks(ledger.koine, task, criteria, read, { ...m, planned });
  // Without a criterion the plan is read for the letter of the project's decisions alone.
  if (why && criteria.length > 0) return over({ is: 'failed', code: why });
  if (prefix === undefined) return over({ is: 'failed', code: 'keys-unread' });
  const request = { op: 'take', actor: { session: 'task', label: sessionNameOf(task) }, prefix, events: questions.map(payload => ({ type: 'decision.open', payload })) };
  for (;;) {
    let a: Answer | undefined, code = 'unreachable';
    try {
      a = await (m.ask ?? ask)({ socket: ledger.socket, agentUid: ledger.agent, readPeer: m.readPeer, timeoutMs: Math.max(1, Math.min(ONE_MS, left())) }, request);
    } catch (e) {
      if (e instanceof NoAnswer) return over({ is: 'unknown' });
      if (e instanceof PeerMismatch) code = 'not-the-agent';
    }
    const { rejected = [] } = a ?? {}, no = a?.outcomes?.[0];
    if (a?.ok) return over({ is: 'stored' }, { numbers: a.numbers, rejected });
    if (a?.code === 'internal') return over({ is: 'unknown' }, { rejected });
    if (a && !PASSING.has(code = no?.code ?? a.code!)) return over({ is: 'refused', code, reason: (no ?? a).reason! }, { rejected, ...(no && { index: no.index }) });
    if (left() <= NEXT_MS) return over({ is: 'failed', code });
    await (m.sleep ?? delay)(NEXT_MS);
  }
}
/** Why a batch is not opened with these criteria; undefined: the task has them all. What was read, and what is missing there, goes into `read`. */
async function lacks(koine: string | undefined, task: string, criteria: readonly string[], read: Pick<Wrote, 'plan' | 'missing'>, m: Means): Promise<string | undefined> {
  if (koine === undefined) return 'plan-not-set';
  try {
    const plan = await m.planned(koine, task);
    if (!plan) return 'plan-late';
    read.plan = plan.commit;
    if (!plan.criteria) return plan.criteria === null ? 'not-in-plan' : 'plan-unread';
    const missing = criteria.filter(c => !plan.criteria!.includes(c));
    if (missing.length === 0) return undefined;
    read.missing = missing;
    return 'criterion';
  } catch {
    return 'plan-unread';
  }
}

/** What an outcome of the agent's says of the event; undefined: that it is to be asked again. */
function of(o: Outcome | undefined): Written | undefined {
  if (o?.status === 'stored') return { is: 'stored', seq: o.seq };
  if (o?.status === 'queued') return { is: 'queued' };
  return o?.status === 'refused' && !PASSING.has(o.code!) ? refusal(o.code!, o.reason!) : undefined;
}

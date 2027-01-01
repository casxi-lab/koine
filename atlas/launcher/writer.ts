// Writing one event of a session's into the ledger (koine/0.4/A02/T02, design rows 59 to 72), in a process of its own that lives for it alone
// (writer-main.ts): the channel server of the session starts it with an empty environment in a worktree of the project, for the
// ledger agent recognises the project by the directory of the process that asks it. It reads and writes no file there.
//
// It writes for the task that it is told and for no other, and only what is on the list here: whatever else it is given it refuses by itself,
// before it connects, and does not leave it to the agent. What the agent answers it hands back in the agent's words.
//
// Without an answer nobody knows whether the event is written. So it is asked again with the same event, by whose id the ledger has it once at
// most, for not quite a minute; then it is `unknown`, and nobody is to write it anew.

import { setTimeout as delay } from 'node:timers/promises';
import type { Answer, Outcome } from '../ledger/agent/agent.ts';
import { ask, type ClientOptions, NoAnswer, PeerMismatch } from '../ledger/write/client.ts';
import { sessionNameOf } from '../shared/session-names.ts';
import { ACKED } from './prompts.ts';
import type { Written } from './protocol.ts';
import { ABOUT, type Draft, isNoted, isOfOne, TASK, type Wrote } from './wire.ts';

/** What it is given, as JSON on its standard input. `waits`: see `Write` in wire.ts. */
export interface Given {
  task: string;
  /** `projects`: those that there are. */
  ledger: { socket: string; agent: number; projects: string[] };
  draft: Draft;
  waits?: boolean;
}

const keys = (v: object) => Object.keys(v).sort().join();
/** The events that it writes, and what is right in each for the session of `task`. None of them takes a new number. */
const TYPES: Readonly<Record<string, (d: Draft, task: string, project: string, projects: readonly string[]) => boolean>> = {
  'notice.send': ({ subject, payload: p }, task, _, projects) =>
    subject === task && keys(p) === 'about,kind,to' && isNoted(p.kind) && typeof p.about === 'string' && ABOUT.test(p.about) && isOfOne(p.about, projects)
    && Array.isArray(p.to) && p.to.length === 1 && projects.includes(p.to[0] as string),
  'notice.ack': ({ subject, payload: p }, _, project) => subject === project && keys(p) === 'from,notice,summary' && p.from === project && Number.isSafeInteger(p.notice) && (p.notice as number) > 0 && p.summary === ACKED,
};
/** Whether it is an event that the session of the task may have written here. */
export function mayWrite(task: unknown, d: Draft, projects: readonly string[]): boolean {
  return typeof task === 'string' && TASK.test(task) && keys(d) === 'id,payload,subject,type' && typeof d.id === 'string' && Object.hasOwn(TYPES, d.type) && TYPES[d.type](d, task, projectOf(task), projects);
}
const projectOf = (task: string) => task.slice(0, task.indexOf('/'));

/** How long it asks in all, one time, and how long it waits before the next. */
const ALL_MS = 50_000, ONE_MS = 20_000, NEXT_MS = 2_000;
export interface Means {
  readPeer: ClientOptions['readPeer'];
  /** For tests: the asking and the time. */
  ask?: typeof ask;
  sleep?: (ms: number) => Promise<unknown>;
  clock?: () => number;
}

/** Of the server's refusal of an id that it has: this very event is there. And where the agent says so itself (ledger/agent/agent.ts `held`). */
const HELD = /^id .*?(?:seq (\d+) )?with other content$|^the ledger holds this draft already, .*seq (\d+):/;
/** What a refusal says of the event; undefined: that it is to be asked again. */
function refusal(code: string, reason: string): Written | undefined {
  const held = HELD.exec(reason), seq = held?.[1] ?? held?.[2];
  if (held) return { is: 'stored', ...(seq !== undefined && { seq: Number(seq) }) };
  return code === 'server-409' ? undefined : { is: 'refused', code, reason };
}
/** The agent's refusals of the one who asks: none is of the event, and with each nothing was written. Some pass. */
const PASSING = new Set(['peer-cwd-timeout', 'not-read-back', 'key-not-in-use']);

export async function write({ task, ledger, draft, waits }: Given, m: Means): Promise<Pick<Wrote, 'written' | 'rejected'>> {
  const rejected: Wrote['rejected'] = [], over = (written: Written) => ({ written, rejected });
  if (!mayWrite(task, draft, ledger.projects)) return over({ is: 'failed', code: 'not-its-own' });
  const clock = m.clock ?? (() => performance.now()), sleep = m.sleep ?? delay, until = clock() + ALL_MS, left = () => until - clock();
  const actor = { session: 'task', label: sessionNameOf(task) }, submit = { op: 'submit', actor, events: [{ ...draft, project: projectOf(task) }] };
  /** What is said when the time is over. */
  let last = { is: 'failed', code: 'unreachable' } as Written;
  const say = async (request: Record<string, unknown>): Promise<Answer | undefined> => {
    try {
      const a = await (m.ask ?? ask)({ socket: ledger.socket, agentUid: ledger.agent, readPeer: m.readPeer, timeoutMs: Math.max(1, Math.min(ONE_MS, left())) }, request);
      // It failed on the request and does not say how far it had come.
      if (!a.ok && a.code === 'internal') last = { is: 'unknown' };
      return a;
    } catch (e) {
      if (e instanceof PeerMismatch) last = { is: 'failed', code: 'not-the-agent' };
      else if (e instanceof NoAnswer && request.op === 'submit') last = { is: 'unknown' };
      return undefined;
    }
  };
  for (let isFirst = true; ; isFirst = false) {
    if (!isFirst) {
      if (left() <= NEXT_MS) return over(last);
      await sleep(NEXT_MS);
    }
    // One in the agent's queue is not sent again before that is empty: it would be there twice.
    const a = await say(waits ? { op: 'flush', actor } : submit);
    // All of them first, for the agent tells each once.
    rejected.push(...(a?.rejected ?? []).filter(r => r.id !== draft.id));
    for (const r of (a?.rejected ?? []).filter(r => r.id === draft.id)) {
      const own = refusal(r.code, r.reason);
      if (own) return over(own);
    }
    if (!a) continue;
    if (waits && a.ok) {
      if ((a.waiting ?? 0) > 0) return over({ is: 'queued' });
      waits = false;
      continue;
    }
    const said = of(a.outcomes?.[0]);
    if (said) return over(said);
    const code = a.outcomes?.[0]?.code ?? a.code ?? 'no-outcome';
    if (last.is !== 'unknown') last = { is: 'failed', code };
    if (!a.outcomes && !PASSING.has(code) && code !== 'internal') return over(last);
  }
}
/** What an outcome of the agent's says of the event; undefined: that it is to be asked again. */
function of(o: Outcome | undefined): Written | undefined {
  if (o?.status === 'stored') return { is: 'stored', seq: o.seq };
  if (o?.status === 'queued') return { is: 'queued' };
  return o?.status === 'refused' && !PASSING.has(o.code!) ? refusal(o.code!, o.reason!) : undefined;
}

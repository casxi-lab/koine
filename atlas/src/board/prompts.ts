// The sessions that stand at a prompt in the app (koine/0.4/A01/T03 D3), by the topic `sessions` of the live channel: what
// the owner has to do there, and on which task. The ledger does not have it: a session that asks for a permission or puts a
// question writes no event. Apart from ./sessions.ts, which reads the ledger too, so that ./board.ts can use it.

import type { EntityId } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { readSessionName } from '../../shared/session-names.ts';
import type { SessionReading, SessionsTopic } from './sessions.ts';
import type { BoardLive } from './steps.ts';

/** What the owner has to do: to approve, to settle what stands still, or to answer. */
export type Need = 'approve' | 'settle' | 'answer';

export interface Prompt {
  need: Need;
  /** One sentence for the session: 等你批准一个操作. */
  waits: string;
  /** Whom a task with such a session waits for, as 在等… has it. */
  whom: string;
}
const PROMPT: Record<NonNullable<SessionReading['waitingFor']>, Prompt> = {
  permission: { need: 'approve', waits: '等你批准一个操作', whom: '你批准一个操作' },
  input: { need: 'answer', waits: '等你回答问题', whom: '你回答问题' },
  sandbox: { need: 'approve', waits: '等你放行一个受限的操作', whom: '你放行一个操作' },
  worker: { need: 'approve', waits: '等你批准子代理的操作', whom: '你批准子代理的操作' },
  dialog: { need: 'answer', waits: '有一个对话框等你点', whom: '你点一个对话框' },
  other: { need: 'settle', waits: '停在一个提示上，等你处理', whom: '你处理一个提示' },
};

/** The prompt a session stands at; undefined: at none. */
export const promptOf = (s: { status: string; waitingFor: SessionReading['waitingFor'] }): Prompt | undefined => (s.status === 'waiting' ? PROMPT[s.waitingFor ?? 'other'] : undefined);

/** The prompt that a session of each task stands at, the one that has stood longest; of a silent Mac, as it said last. */
export function promptsOn({ topics }: Pick<BoardLive, 'topics'>): Map<EntityId, Prompt> {
  const topic = topics.sessions as SessionsTopic | undefined;
  const out = new Map<EntityId, Prompt>();
  if (!topic || topic.state === 'unknown') return out;
  const claude = topic.sessions.map(s => ({ ...s, task: readSessionName(s.name, ACTIVE_PROJECTS)?.task }));
  for (const s of [...claude, ...(topic.tasks?.sessions ?? [])].sort((a, b) => (a.since ?? '').localeCompare(b.since ?? ''))) {
    const prompt = promptOf(s), task = prompt && s.task;
    if (prompt && task && !out.has(task)) out.set(task, prompt);
  }
  return out;
}

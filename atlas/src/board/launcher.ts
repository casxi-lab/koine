// The program on the Mac that carries out what the owner signs (../../launcher), as the topic `launcher` of the live channel has it
// (koine/0.4/A02/T01): whether there is one, its sessions, and the tasks that are told to pause. Where there is none, and never
// was, every page is as it was before: nothing new is offered or said. Small, for the overview reads it too.

import type { SessionReport } from '../../launcher/protocol.ts';
import type { BoardLive } from './steps.ts';

/** What the verifier said last of the launcher (LauncherReport of ../../verifier/carry.ts). */
export interface LauncherTopic {
  answers: boolean;
  /** Since when it does not. */
  since?: string;
  sessions: SessionReport[];
  paused: string[];
  /** How many tasks have a session, and how many may: together, and in each account that may have one. No server gives it yet. */
  seats?: { total: [number, number]; accounts: Readonly<Record<string, [number, number]>> };
}

/** `none`: there never was one, or the site takes no commands. `removed`: there was. `unread`: the Mac has not said it since the site was started. */
export type LauncherNow = { is: 'none' | 'removed' | 'unread' } | ({ is: 'on' } & LauncherTopic);

const NONE = { is: 'none' } as const, REMOVED = { is: 'removed' } as const, UNREAD = { is: 'unread' } as const;
const on = new WeakMap<object, LauncherNow>();

export function launcherOf({ topics }: Pick<BoardLive, 'topics'>): LauncherNow {
  const commands = topics.commands as { why?: string } | undefined, topic = topics.launcher as LauncherTopic | null | undefined;
  if (!commands) return NONE;
  if (topic === undefined) return commands.why === 'unknown' ? UNREAD : NONE;
  if (topic === null) return REMOVED;
  if (!on.has(topic)) on.set(topic, { is: 'on', ...topic });
  return on.get(topic)!;
}

const NOBODY: readonly string[] = [];
/** The tasks that the owner has told to pause: a mark of the launcher's, of which the ledger knows nothing. */
export const pausedOn = (live: Pick<BoardLive, 'topics'>): readonly string[] => {
  const l = launcherOf(live);
  return l.is === 'on' ? l.paused : NOBODY;
};

/** What the pages work out of the launcher whom a task waits for; the same text, the same answer. */
export const launcherKey = (live: Pick<BoardLive, 'topics'>): string => (launcherOf(live).is === 'on' ? `on ${pausedOn(live).join()}` : '');

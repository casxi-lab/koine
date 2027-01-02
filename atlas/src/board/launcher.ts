// The program on the Mac that carries out what the owner signs (../../launcher), as the topic `launcher` of the live channel has it
// (koine/0.4/A02/T01): whether there is one, its sessions, and the tasks that are told to pause. Where there is none, and never
// was, every page is as it was before: nothing new is offered or said. Small, for the overview reads it too.

import type { AppReport, AppSession, LeadReport, Memory, Seats, SessionReport } from '../../launcher/protocol.ts';
import type { BoardLive } from './steps.ts';

/** What the verifier said last of the launcher (LauncherReport of ../../verifier/carry.ts). */
export interface LauncherTopic {
  answers: boolean;
  /** Since when it does not. */
  since?: string;
  sessions: SessionReport[];
  paused: string[];
  /** How many tasks have a session, and how many may; or the accounts whose sessions cannot be read, so that nobody can count. */
  seats?: Seats | { unread: number[] };
  memory?: Memory;
  /** Its sessions can answer a message (koine/0.4/A02/T02). */
  talk?: true;
  /** Its sessions that lead a project's stage (koine/0.4/A03/T01). */
  leads?: LeadReport[];
  /** The Antigravity App and its sessions there, where its config has one (koine/0.4/A02/T04). They are not among `sessions`: an account of the same number is another one. */
  antigravity?: AppReport;
}

/**
 * `none`: there never was one, or the site takes no commands. `removed`: there was. `unread`: the Mac has not said it since the site was started.
 * `untold`: the Mac has said since that there is something to tell of it, and not what: what is under way nobody here can say.
 */
export type LauncherNow = { is: 'none' | 'removed' | 'unread' | 'untold' } | ({ is: 'on' } & LauncherTopic);
/** Whether what the owner signs is carried out, though it may not be known here how that stands. */
export const carries = (l: LauncherNow): boolean => l.is === 'on' || l.is === 'untold';

const NONE = { is: 'none' } as const, REMOVED = { is: 'removed' } as const, UNREAD = { is: 'unread' } as const, UNTOLD = { is: 'untold' } as const;
const on = new WeakMap<object, LauncherNow>();

export function launcherOf({ topics }: Pick<BoardLive, 'topics'>): LauncherNow {
  const commands = topics.commands as { why?: string } | undefined, topic = topics.launcher as LauncherTopic | { untold: true } | null | undefined;
  if (!commands) return NONE;
  if (topic === undefined) return commands.why === 'unknown' ? UNREAD : NONE;
  if (topic === null) return REMOVED;
  if ('untold' in topic) return UNTOLD;
  if (!on.has(topic)) on.set(topic, { is: 'on', ...topic });
  return on.get(topic)!;
}

const STATUS: Readonly<Record<SessionReport['status'], string>> = {
  stopped: '停着', lost: '会话记录没有了，续不起来', opening: '正在打开', idle: '空闲', shell: '空闲，后台有命令在跑', busy: '忙', waiting: '在等你', unread: '读不到它的状态', other: '里面换了一个对话（/clear）',
};
export const statusOf = (s: Pick<SessionReport, 'status' | 'archived'>): string => (s.archived && s.status === 'lost' ? '会话记录已经清掉，不能再打开' : Object.hasOwn(STATUS, s.status) ? STATUS[s.status] : s.status);
/** Nothing of it runs. */
export const stands = ({ status }: Pick<SessionReport, 'status'>): boolean => status === 'stopped' || status === 'lost';
/** Whether a message can be signed: the launcher that is there gives the answers on, too. */
export const canTalk = (l: LauncherNow): boolean => l.is === 'on' && l.talk === true;
/** The session that the task has. One that is put away is of a task that is over, and stands in a list of its own. */
export const ownOf = (l: LauncherNow, task: string): SessionReport | undefined => (l.is === 'on' ? l.sessions.find(s => s.task === task && !s.archived) : undefined);

/** The Antigravity App as the launcher has it; none where its config has none. */
export const appOf = (l: LauncherNow): AppReport | undefined => (l.is === 'on' ? l.antigravity : undefined);
/** The session that the task has there, as `ownOf` has it of Claude Code. Of a task that is started anew it is the new one, and not the one of which nobody could tell whether it was opened. */
export function inAppOf(l: LauncherNow, task: string): AppSession | undefined {
  const its = appOf(l)?.sessions.filter(s => s.task === task && !s.archived) ?? [];
  return its.find(s => s.status !== 'unsure') ?? its[0];
}
const IN_APP: Readonly<Record<AppSession['status'], string>> = {
  opening: '正在开', unsure: '可能开出来了', idle: '空闲', shell: '空闲，后台有命令在跑', busy: '忙', waiting: '在等你', stopping: '正在停', lost: '会话没有了', unread: '读不到它的状态',
};
/** One that is put away is asked for no more: that it was at rest then is not said of now. */
export const appStatusOf = ({ status, archived }: Pick<AppSession, 'status' | 'archived'>): string => (archived && status === 'idle' ? '归档了' : Object.hasOwn(IN_APP, status) ? IN_APP[status] : status);

const NOBODY: readonly string[] = [];
/** The tasks that the owner has told to pause: a mark of the launcher's, of which the ledger knows nothing. */
export const pausedOn = (live: Pick<BoardLive, 'topics'>): readonly string[] => {
  const l = launcherOf(live);
  return l.is === 'on' ? l.paused : NOBODY;
};

/** What the pages work out of the launcher whom a task waits for; the same text, the same answer. */
export const launcherKey = (live: Pick<BoardLive, 'topics'>): string => (carries(launcherOf(live)) ? `on ${pausedOn(live).join()}` : '');

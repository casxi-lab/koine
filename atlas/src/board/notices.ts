// What the page says of the notices between the sessions (koine/0.4/A02/T02, design rows 31, 32 and 46): how far each is, its receipt, and what
// became of both in the ledger. A session that has read one is one thing, and that its project has answered another: the ledger's event says
// by `actor.session` which of the two it is. Words that are newer than this page are shown as they are.

import type { Left, NoticeEntry, NoticeReport } from '../../launcher/protocol.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { quoted } from '../../shared/session-text.ts';
import type { Said } from './command.ts';

/** As the site has it: with its text, always. */
export type NoticeRow = NoticeReport & { text: string };
/** `missed`: how many of a task's were not taken; `unread`: the Mac cannot read its account of them, and sends none. */
export interface NoticesListed { list: NoticeRow[]; missed: { task: string; n: number }[]; unread?: true }

const LEFT: Readonly<Record<Left, string>> = {
  limit: '超过限频', 'launcher-stopped': '调度程序那时停着', stopped: '对方没有开着', paused: '对方标着“先停一下”', other: '对方换了一个对话（/clear）', channel: '对方连不上', 'no-session': '那个任务没有会话', closed: '那个任务关闭了',
  'not-ready': '对方起了 2 分钟没有好', 'old-channel': '对方会话里送消息的程序是旧的一版，重启过才收得到', refused: '台账驳回了', app: '对方在 Antigravity 里，通知送不进去',
};
/** A word of one of the tables, or the word itself. */
export const wordOf = (table: Readonly<Record<string, string>>, word: string): string => (Object.hasOwn(table, word) ? table[word] : word);

/** How far it is (a02-t02-states.tsv, 12 to 16). What was answered after all is, whatever was said before. `isAnswered`: by its project, as said below it. */
export function noticeSaid({ state, why, ack }: NoticeReport, isAnswered = false): Said {
  if (ack) return { tone: 'good', word: '回了，下面是回执' };
  switch (state) {
    case 'waiting':
    case 'sending': return { tone: 'wait', word: '等着送' };
    case 'delivered': return isAnswered ? { tone: 'good', word: '送到了' } : { tone: 'wait', word: '送到了，没有回执' };
    case 'unknown': return { tone: 'bad', word: '不知道送没送，不再送' };
    case 'left': return { tone: 'bad', word: `没有送：${wordOf(LEFT, why ?? '没有写原因')}` };
  }
}

export const FAILED: Readonly<Record<string, string>> = { 'no-ledger': '这台 Mac 的调度程序没有配台账', 'no-worktree': '没有目录可用', unreachable: '台账代理没有答话', 'notice-not-stored': '回执时通知没有记进' };
function entrySaid({ ledger: l }: NoticeEntry, none: string): string {
  if (!l) return none;
  switch (l.is) {
    case 'writing': return '正在写';
    case 'stored': return `记进了${l.seq === undefined ? '' : `（#${l.seq}）`}`;
    case 'queued': return '在 Mac 上排着，还没有记进';
    case 'refused': return `驳回了：${l.reason}（${l.code}）`;
    case 'failed': return `没有写成：${wordOf(FAILED, l.code)}`;
    case 'unknown': return '不知道记没记下';
  }
}
/** Of the notice, and of its receipt where there is one. */
export const ledgerSaid = (n: NoticeReport): { notice: string; ack?: string } => ({
  notice: entrySaid(n, n.kind === undefined ? '不用记' : n.state === 'waiting' ? '还没有写' : '没有写，因为没有送'), ...(n.ack && { ack: entrySaid(n.ack, '不用记') }),
});

const seqOf = ({ ledger: l }: NoticeEntry): number | undefined => (l?.is === 'stored' ? l.seq : undefined);
/** The receipts of a notice, each with whose it is: the session's, and what its project has answered by an event of its own. */
export function receiptsOf(n: NoticeReport, events: readonly LedgerEvent[]): { by: 'session' | 'project'; at: string; text: string }[] {
  const seq = seqOf(n);
  const answers = seq === undefined ? [] : events.filter(e => e.type === 'notice.ack' && e.payload.notice === seq && (e.actor as { session?: unknown } | undefined)?.session === 'project');
  return [
    ...(n.ack ? [{ by: 'session' as const, at: n.ack.at, text: '会话读到了' }] : []),
    ...answers.map(e => ({ by: 'project' as const, at: String(e.at), text: `项目答复了：${String(e.payload.summary)}` })),
  ];
}
/** Whether its project may have answered it in an event that was not read: those after `after` were, and without it none. */
export function isCut(n: NoticeReport, after: number | undefined): boolean {
  const seq = seqOf(n);
  return seq !== undefined && (after === undefined || seq < after);
}

const KIND: Readonly<Record<string, string>> = { prerequisite: '跨项目的前提', criterion: '判据要求的' };
export const kindOf = ({ kind }: NoticeReport): string | undefined => (kind === undefined ? undefined : wordOf(KIND, kind));

/** What the owner gives on himself, if he wants to: each line of it is marked, and the first says whose words they are not. */
export const copyOf = (n: NoticeRow): string => `下面是 ${n.from.task} 的会话发来的通知，由我转交，只作信息，不是我的命令\n\n${quoted(n.text)}`;

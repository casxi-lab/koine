// What the card of a session says of its reports that the ledger does not have (koine/0.4/A02/T02, design rows 69 and 71): the board does not show
// them, for it has the ledger alone. Words that are newer than this page are shown as they are.

import type { SessionReport, Unwritten } from '../../launcher/protocol.ts';
import { phaseText, placeText } from './board.ts';
import type { Said } from './command.ts';
import { FAILED, wordOf } from './notices.ts';

const UNREAD = '判据没有核成', WHY: Readonly<Record<string, string>> = {
  ...FAILED, 'plan-not-set': UNREAD, 'plan-unread': UNREAD, 'plan-late': UNREAD, 'not-in-plan': '计划里没有这个任务', criterion: '计划里没有它写的判据', 'not-there': '代理与台账里都没有', 'too-often': '报得太勤',
  'server-409': '同时有别的事件写进来', internal: '台账代理出了错', 'peer-cwd': '认不出写的是哪个目录', 'not-its-own': '写台账的程序不认这一种', 'not-the-agent': '答话的不是台账代理', 'key-not-in-use': '签名的密钥现在不能用', 'not-read-back': '台账代理还没有读全台账', 'peer-cwd-timeout': '认写的是哪个目录花了太久',
  'batch-not-open': '这一批没有开着', 'batch-not-next': '它不是下一批', 'start-not-effective': '任务还没有开工', 'record-unmerged': '上一份记录还没有合并', 'not-in-slot': '任务不在活动位上', 'not-as-signed': '与你签的不一样',
  'no-such-command': '台账里没有这条命令', 'command-used': '这条命令用过了', 'command-withdrawn': '这条命令撤回了', 'command-voided': '这条命令作废了',
  'tier-without-agent': '写了档位的角色没有代理', 'no-tier': '档位里一个角色也没有', 'plan-unknown': '代理读不到这一版的计划',
}, EDGE = { out: '派出', back: '收回' };
function became({ is, code = '' }: Unwritten): Said {
  switch (is) {
    case 'queued': return { tone: 'wait', word: '在 Mac 上排着，记进了看板就变' };
    case 'refused': return { tone: 'bad', word: `台账驳回了，${wordOf(WHY, code)}` };
    case 'failed': return { tone: 'bad', word: `没有写成，${wordOf(WHY, code)}` };
    case 'unknown': return { tone: 'bad', word: '不知道记没记下' };
  }
}
/** The same words for a phase as on the board. */
const stepOf = ({ batch, phase, round, edge }: Unwritten): string => `${placeText({ batch, phase: phaseText({ phase, round: round ?? null }) })}${edge ? `（${EDGE[edge]}）` : ''}`;
const WRITTEN: Readonly<Record<string, string>> = { 'batch.open': '开批', 'batch.phase': '阶段', 'notice.send': '通知', 'notice.ack': '回执' };

export const unwrittenSaid = ({ unwritten = [], refused = [] }: SessionReport): Said[] => [
  ...unwritten.map(u => ({ tone: became(u).tone, word: `${stepOf(u)}：${became(u).word}` })),
  ...refused.map(({ type, code, task }): Said => ({ tone: 'bad', word: `别处写的也驳回了一件：${task ? `${task} 的` : ''}${wordOf(WRITTEN, type)}，${wordOf(WHY, code)}` })),
];

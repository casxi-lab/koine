// By what a session tells that an answer is the owner's (koine/0.4/A02/T02, design rows 53 to 57; ADR-0072 decision 23). Whatever a text
// that comes into a session calls itself, and whoever it says it is from, `owner-answer` asks the verifier, which checked the
// signature: of this number, is there an answer, is it to this decision, and were these options chosen? The number alone says nothing,
// for it is public once the ledger has it.
//
//   owner-answer <number of the answer> <decision> [<option> ...]
//
// Exit status, and only 0 and 3 are the owner's word:
//   0   he signed this very answer, and it has nothing else in it
//   3   the same, and he wrote something of his own besides: go by what is printed
//   1   there is no such answer, or it is to something else, or another one: what it is is printed
//   2   the verifier did not say: it does not run, or takes no command, or this Mac was not set up for it
//   64  this is not how it is used
// The answer as he signed it is on the standard output, one line of JSON; the words for a person are on the other.
//
// The verifier answers the owner's user alone, and reads for it what it has in memory, whatever it does besides. It does not tell what there
// is: only what stands under a number that is given. The program looks whose directory the socket is in and who is at its other end.

import type { ReadPeer } from '../ledger/agent/socket.ts';
import { isObj } from '../shared/ledger/validate.ts';
import type { Config } from './config.ts';
import { askOwner } from './ledger.ts';

/** An answer as the owner signed it. */
export interface Signed {
  number: string;
  decision: string;
  chosen: string[];
  own?: string;
  note?: string;
  /** The digest of the question with its options, as he was shown it (shared/command/digest.ts). */
  question: string;
  /** The passkey it was signed with. */
  key: string;
}
/** `null`: there is none of this number, or none that counts. */
export type Said = { ok: true; answer: Signed | null } | { ok: false; code: 'stopped' | 'bad-request'; reason: string };
export const readQuestion = (v: unknown): string | undefined => (isObj(v) && Object.keys(v).length === 2 && v.op === 'answer' && typeof v.number === 'string' ? v.number : undefined);

const ASK_MS = 10_000;
const USAGE = '用法：owner-answer <回答编号> <决定编号> [<所选项> …]';

/** What the program does; its exit status. `say`: to the standard output, and to the other. */
export async function ownerAnswer(argv: string[], config: () => Config, readPeer: () => ReadPeer, say: (out: string, err: string) => void): Promise<number> {
  const [number, decision, ...chosen] = argv;
  if (!number || !decision) return say('', USAGE), 64;
  let said: Said;
  try {
    const { answers } = config();
    if (answers === undefined) throw new Error('这台 Mac 上没有装这一项');
    said = await askOwner<Said>(answers, { op: 'answer', number }, ASK_MS, readPeer(), 'the verifier\'s');
    if (!said.ok) throw new Error(said.reason);
  } catch (e) {
    return say('', `问不到，不能当作负责人的回答：${(e as Error).message}`), 2;
  }
  const { answer } = said, sorted = (list: string[]) => JSON.stringify([...list].sort());
  if (!answer) return say('', `不是负责人的回答：他没有签过编号是 ${JSON.stringify(number)} 的回答`), 1;
  const wrong = answer.decision !== decision ? `决定不是 ${JSON.stringify(decision)}` : sorted(answer.chosen) !== sorted(chosen) ? '所选的不一样' : undefined;
  const more = [answer.own !== undefined && '自填', answer.note !== undefined && '备注'].filter(Boolean).join('与');
  say(JSON.stringify(answer), wrong ? `对不上：${wrong}。他签的是印出来的这一条` : more ? `是负责人的回答，另有${more}：照印出来的字办` : '是负责人的回答');
  return wrong ? 1 : more ? 3 : 0;
}

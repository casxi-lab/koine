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
// The answer as he signed it is on the standard output, one line of JSON; the words for a person are on the other. Among those are, since koine/0.4/A02/T03 (design rows 44 and 45), the
// question and its options as he was shown them, written as JSON so that nothing in them reads as a line of this program's, and that his passkey is revoked since, where it is.
//
// A session that the site has not opened gets no answer put into it. It has one looked for (design rows 70 and 71):
//
//   owner-answer wait <decision> [--for <minutes>]
//
// which asks every five seconds whether he has signed an answer to that decision, and ends with 0 once he has, or had, and with 4 when the time is over, 25 minutes if nothing is said;
// with 2 when the verifier did not say so at the end, or never will. What he has answered in a session, and somebody has written down, it does not see.
//
// `owner-answer merge ...` is in merge.ts.
//
// The verifier answers the owner's user alone, and reads for it what it has in memory, whatever it does besides. It does not tell what there
// is: only what stands under a number that is given, or what the answer to a decision is, which the ledger has for everybody, and with the approval of a merge the numbers of what he has signed since. The program looks whose directory the socket is in and who is at its other end.

import { setTimeout as sleep } from 'node:timers/promises';
import type { ReadPeer } from '../ledger/agent/socket.ts';
import { isCommit, isPull, readMerge } from '../shared/ask-merge.ts';
import { isObj } from '../shared/ledger/validate.ts';
import type { Shown } from './answers-out.ts';
import type { Config } from './config.ts';
import { askOwner } from './ledger.ts';
import { type Instead, type Later, mergeAnswer, type Since } from './merge.ts';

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
/** `null`: there is none of this number, or none that counts. `asked`: what it was an answer to, `null` where that was not kept, and none where there is no launcher, for then nothing is; `revoked`: its passkey counts no more. The other three are of a request with a PR (merge.ts). */
export type Said = { ok: true; answer: Signed | null; asked?: Shown | null; revoked?: true; instead?: Instead; later?: Later; since?: Since[] } | { ok: false; code: 'stopped' | 'bad-request'; reason: string };
/** What is asked for: the answer with this number, or the one to this decision; or the first with what else there is to say of it as the approval of a merge (`op` is `merge`). */
export type Wanted = { number: string; pr?: undefined } | { number: string; pr: string; head: string } | { decision: string; pr?: undefined };
export function readQuestion(v: unknown): Wanted | undefined {
  if (!isObj(v)) return undefined;
  const { op, number, decision, pr, head } = v, count = Object.keys(v).length;
  if (op === 'merge') return count === 4 && typeof number === 'string' && isPull(pr) && isCommit(head) ? { number, pr, head } : undefined;
  return op !== 'answer' || count !== 2 ? undefined : typeof number === 'string' ? { number } : typeof decision === 'string' ? { decision } : undefined;
}

const ASK_MS = 10_000, AGAIN_MS = 5_000, MINUTES = 25, MOST_MINUTES = 24 * 60;
const USAGE = '用法：owner-answer <回答编号> <决定编号> [<所选项> …]，或 owner-answer wait <决定编号> [--for <分钟>]，或 owner-answer merge <回答编号> <决定编号> <所有者/仓库#编号> <提交号>';
type Say = (out: string, err: string) => void;

/** The words for a person about what was asked and by which passkey he answered. */
const shown = ({ asked, revoked }: Said & { ok: true }): string => [
  ...(asked ? [`题面：${JSON.stringify(asked.question)}`, ...asked.options.map((o, i) => `选项 ${i + 1}：${JSON.stringify(o)}`)] : asked === null ? ['没有题面可比：验签器收下这一条的时候还没有记题面'] : []), ...(revoked ? ['通行密钥已吊销'] : []),
  ...(asked && readMerge(asked) ? ['这一题是要他批准合并的：合并之前用 owner-answer merge 核对，这里没有核对全'] : []),
].join('\n');

/** Who is asked, and how; throws where this Mac was not set up for it. */
function asking(config: () => Config, readPeer: () => ReadPeer): (of: Wanted) => Promise<Said> {
  const { answers } = config();
  if (answers === undefined) throw new Error('这台 Mac 上没有装这一项');
  const peer = readPeer();
  return of => askOwner<Said>(answers, { op: of.pr === undefined ? 'answer' : 'merge', ...of }, ASK_MS, peer, 'the verifier\'s');
}

/** What the program does; its exit status. `say`: to the standard output, and to the other. `pause` and `clock` are for tests; `test` gives the repository of a trial (launcher/merge-test.ts). */
export async function ownerAnswer(argv: string[], config: () => Config, readPeer: () => ReadPeer, say: Say, pause: (ms: number) => Promise<unknown> = sleep, clock = () => performance.now(), test = (): string | undefined => undefined): Promise<number> {
  const [number, decision, ...chosen] = argv;
  if (number === 'wait') return waitFor(argv.slice(1), config, readPeer, say, pause, clock);
  if (number === 'merge') {
    if (argv.length !== 5 || argv.includes('')) return say('', USAGE), 64;
    return mergeAnswer(argv.slice(1), async of => {
      const said = await asking(config, readPeer)(of);
      if (said.ok) return said;
      throw new Error(said.code === 'bad-request' ? '在跑的验签器是旧的一版，不认这种核对' : said.reason);
    }, test, say);
  }
  if (!number || !decision) return say('', USAGE), 64;
  let said: Said;
  try {
    said = await asking(config, readPeer)({ number });
    if (!said.ok) throw new Error(said.reason);
  } catch (e) {
    return say('', `问不到，不能当作负责人的回答：${(e as Error).message}`), 2;
  }
  const { answer } = said, sorted = (list: string[]) => JSON.stringify([...list].sort());
  if (!answer) return say('', `不是负责人的回答：他没有签过编号是 ${JSON.stringify(number)} 的回答`), 1;
  const wrong = answer.decision !== decision ? `决定不是 ${JSON.stringify(decision)}` : sorted(answer.chosen) !== sorted(chosen) ? '所选的不一样' : undefined;
  const more = [answer.own !== undefined && '自填', answer.note !== undefined && '备注'].filter(Boolean).join('与');
  const about = shown(said);
  if (about) say('', about);
  say(JSON.stringify(answer), wrong ? `对不上：${wrong}。他签的是印出来的这一条` : more ? `是负责人的回答，另有${more}：照印出来的字办` : '是负责人的回答');
  return wrong ? 1 : more ? 3 : 0;
}

/** Until he has answered a decision, or the time is over: one short question after the other, so that a verifier that was away for a while is asked again when it is back. */
async function waitFor(argv: string[], config: () => Config, readPeer: () => ReadPeer, say: Say, pause: (ms: number) => Promise<unknown>, clock: () => number): Promise<number> {
  const [decision, flag, minutes = String(MINUTES), ...more] = argv, isUsed = flag === undefined ? argv.length === 1 : flag === '--for' && argv.length === 3;
  if (!decision || !isUsed || more.length > 0 || !/^[1-9][0-9]{0,3}$/.test(minutes) || Number(minutes) > MOST_MINUTES) return say('', USAGE), 64;
  const until = clock() + Number(minutes) * 60_000, none = (why: string) => (say('', `问不到，不知道他答了没有：${why}`), 2);
  let ask: ReturnType<typeof asking>;
  try {
    ask = asking(config, readPeer);
  } catch (e) {
    return none((e as Error).message);
  }
  for (;;) {
    const said = await ask({ decision }).catch((e: Error) => e), why = said instanceof Error ? said.message : said.ok ? undefined : said.reason;
    if (!(said instanceof Error) && said.ok && said.answer) {
      const about = shown(said);
      if (about) say('', about);
      return say(JSON.stringify(said.answer), `他答了 ${decision}：照印出来的字办`), 0;
    }
    // One that is older than this question does not learn it.
    if (!(said instanceof Error) && !said.ok && said.code === 'bad-request') return none(said.reason);
    if (clock() + AGAIN_MS > until) return why === undefined ? (say('', `等了 ${minutes} 分钟，他还没有签 ${decision} 的回答。还要等，就再起一次`), 4) : none(why);
    await pause(AGAIN_MS);
  }
}

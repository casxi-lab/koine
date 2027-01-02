// By what a session tells that the owner has approved the merge of one PR at one commit (koine/0.4/A02/T03, design rows 40 to 43, 46 and 49):
//
//   owner-answer merge <number of the answer> <decision> <owner/repository#number> <commit>
//
// Exit status as in answers.ts, and 0 only where all of it holds: he signed this answer, to this decision; the question is to the letter the one that `ask_merge` makes of this PR and this commit, and
// its repository is listed; he chose 批准合并 and nothing else; the passkey is not revoked; he has signed no other answer on the same PR and commit at that second or later, nor any that still waits
// for the ledger, for of what that one is about nothing is known yet; and he has not wanted this one back, by a withdrawal or by another answer to the same question, neither of which
// is taken, nor is it from before a recovery, after which the verifier does not know that. 2 also where the verifier has no question to compare: it took the answer before it kept them, or is an older one and does not know this request.
//
// The verifier says what there is, and the program judges it. It merges nothing and runs nothing: it prints commands that take this commit and no other, and what the session is to read back.
// What the owner says in a conversation it does not see, nor what he has signed and the verifier has not fetched yet. Both are said where it is used.

import { type Merge, isCommit, isListed, isPull, readMerge, YES } from '../shared/ask-merge.ts';
import { signedAnswerNumber } from '../shared/command/numbers.ts';
import type { Shown } from './answers-out.ts';
import type { Said, Signed } from './answers.ts';
import { commandOf } from './carry.ts';
import type { Entry, Status } from './state.ts';

/** What a number is that is no accepted answer's, where it is something, and why it was refused. */
export interface Instead { is: 'command' | Exclude<Status, 'accepted' | 'handed'>; reason?: string }
type Chosen = Pick<Signed, 'chosen' | 'own' | 'note'>;
/**
 * What else there is that stands in the way. `withdrawn`: he has signed a withdrawal of this answer, which came to nothing, as it does once an answer is taken. Of other answers of his those count that were
 * signed in the same second or later. `again`: to a question that is answered and not taken, for whatever `reason`, with what he chose where that is not the same approval, be it this question or another on
 * the same PR and commit; `same`: on the same PR and commit; `unread`:
 * its question was not kept; `waiting`: for the ledger. `number` is the command's where it has no answer's. `recovered`: this answer is from before a recovery of the verifier's, and what was not taken
 * before that is gone.
 */
export interface Later extends Partial<Chosen> { is: 'withdrawn' | 'again' | 'same' | 'recovered' | 'unread' | 'waiting'; number: string; decision?: string; at?: string; reason?: string }

/**
 * What he has signed since an answer for a session to read, a message or a pause, but for what he took back; and a stop, until it is carried out: it may have been taken and come to
 * nothing since, as where the launcher was away. `reason`: why it was not taken, so that no session has seen it. What is in it the verifier does not say.
 */
export interface Since { is: 'message' | 'pause' | 'stop'; number: string; to: string; reason?: string }
export function sinceOf(e: Entry, entries: readonly Entry[]): Since[] {
  const signed = commandOf(e)!.at;
  return entries.flatMap(o => {
    const c = commandOf(o), to = c?.target.session ?? c?.target.task;
    if (!c || to === undefined || (o.kind !== 'message' && o.kind !== 'pause' && !(o.kind === 'stop' && o.stage?.at !== 'done')) || [o.status, o.reason].includes('withdrawn') || c.at < signed) return [];
    return [{ is: o.kind, number: o.number, to, ...(o.reason && { reason: o.reason }) }];
  });
}

/** What stands under this number, which may be a command's, or the one that an answer would have had. */
export function insteadOf(number: string, entries: readonly Entry[]): Instead | undefined {
  const project = number.slice(0, Math.max(number.lastIndexOf('-'), 0)), isNot = (e: Entry) => e.kind === 'answer' && e.status !== 'accepted';
  const e = entries.find(e => e.number === number) ?? entries.find(e => isNot(e) && signedAnswerNumber(project, commandOf(e)?.at ?? '') === number);
  return e && (isNot(e) ? { is: e.status as Instead['is'], ...(e.reason && { reason: e.reason }) } : { is: 'command' });
}

const isApproval = ({ chosen }: Pick<Chosen, 'chosen'>): boolean => chosen.length === 1 && chosen[0] === YES;
/** Of a PR the number has to be at its end: #231 is not named by #2313. */
const names = (text: string, pr: string): boolean => text.split(pr).slice(1).some(rest => !/^\d/.test(rest));
/** What stands most in the way of `e`, by when they were signed and not by when they came. `shown`: the question of an accepted answer; `recovered`: what was signed before then came before a recovery. */
export function laterThan(e: Entry, entries: readonly Entry[], shown: (e: Entry) => Shown | undefined, { pr, head }: Pick<Merge, 'pr' | 'head'>, recovered?: number): Later | undefined {
  const signed = commandOf(e)!;
  // Whoever asked it, and in whatever words: one that names both is about this.
  const isAbout = (q: string): boolean => names(q, pr) && q.includes(head);
  const all = entries.flatMap((o): Later[] => {
    const c = commandOf(o), it = { number: o.answer ?? o.number, decision: c?.target.decision, at: c?.at, reason: o.reason };
    // It names this answer, so neither the clocks matter nor why it came to nothing.
    if (o.kind === 'withdraw') return o.object === e.digest ? [{ is: 'withdrawn', ...it }] : [];
    if (o === e || o.kind !== 'answer' || (c && c.at < signed.at)) return [];
    if (o.status !== 'accepted' && o.status !== 'waiting') {
      const first = it.decision === undefined ? undefined : entries.find(a => a.kind === 'answer' && a.status === 'accepted' && commandOf(a)?.target.decision === it.decision);
      if (!first || (first !== e && !isAbout(JSON.stringify(shown(first) ?? '')))) return [];
      const { chosen, own, note } = c!.body as unknown as Chosen;
      return isApproval({ chosen }) && own === undefined && note === undefined ? [] : [{ is: 'again', ...it, chosen, own, note }];
    }
    const q = o.status === 'accepted' ? shown(o) : undefined, text = q && JSON.stringify(q);
    if (text && !isAbout(text)) return [];
    return [{ is: text ? 'same' : o.status === 'waiting' ? 'waiting' : 'unread', ...it }];
  });
  if (recovered !== undefined && Date.parse(signed.at) < recovered) all.push({ is: 'recovered', number: e.answer! });
  return (['withdrawn', 'again', 'same', 'recovered', 'unread', 'waiting'] as const).flatMap(is => all.filter(l => l.is === is))[0];
}

const INSTEAD: Record<Instead['is'], string> = {
  command: '这是一条命令的编号，不是回答的', waiting: '它还在等台账，没有记下，过一会儿再核对', tried: '它只是试签的，没有写进台账', refused: '验签器没有收它', voided: '它作废了', withdrawn: '它撤回了',
};
const text = JSON.stringify;
const wrote = ({ own, note }: Pick<Chosen, 'own' | 'note'>): string => [own !== undefined && `自填 ${text(own)}`, note !== undefined && `备注 ${text(note)}`].filter(Boolean).join('，');

const sinceSaid = (since: Since[]): string =>
  `他签了这一条以后，又从网站签过：${since.map(({ is, number, to, reason }) => `${is === 'pause' ? `给 ${to} 的“先停一下”` : `给会话 ${to} 的${is === 'stop' ? '“停止”' : '消息'}`} ${number}${reason ? `（没有收下，会话看不到：${reason}）` : ''}`).join('、')}。你的会话编号是 $CLAUDE_CODE_SESSION_ID 的前 8 位。给你的每一条都先看过：说不合的，停下；还没有看到的，先停，看到以后再核对一次，几分钟还没有来就停下来问他；没有收下的，停下来问他写了什么。不是给你的，不用管`;

/** What to merge with. Nothing in it is somebody's text: of the PR and the commit the form is known. */
function commands({ pr, head }: Merge): string[] {
  const [repository, n] = pr.split('#');
  return [
    `项目另有合并办法的，照项目的；合的必须是这个提交 ${head}：命令里写提交号，不写分支名，不用会打开自动合并的命令。没有另外办法的，照下面两条里合适的一条，整行照抄。答了错的就是没有合，停下来，不换办法。合之前看一眼 PR 要合进去的分支，与问的时候不同，就另问一次。`,
    '有合并队列的：',
    `gh api graphql -f query='mutation($id:ID!,$oid:GitObjectID!){enqueuePullRequest(input:{pullRequestId:$id,expectedHeadOid:$oid}){mergeQueueEntry{position state}}}' -f id="$(gh pr view ${n} -R ${repository} --json id --jq .id)" -f oid=${head}`,
    '没有合并队列的（409 是提交变了，要另问一次；405 是现在还不许合，如检查没有过）：',
    `gh api -X PUT repos/${repository}/pulls/${n}/merge -f sha=${head}`,
    `合进去以后回读（有队列的等队列合完），印出来正好是 MERGED ${head} 才算做了，不同就停下报告：`,
    `gh pr view ${n} -R ${repository} --json state,headRefOid --jq '.state+" "+.headRefOid'`,
    '这里不看他说的话：他在对话里说的、从网站发消息来说的“不合并”，要你自己看；他签了、验签器还没有从网站取到的，这里也没有。合并之前看见有相反的话就停下来，正在做事时送进来的也算。',
  ];
}

/** What the program does with `merge`; its exit status. `ask` throws where the verifier did not say; `test` gives the repository of a trial. */
export async function mergeAnswer(argv: string[], ask: (of: { number: string; pr: string; head: string }) => Promise<Said & { ok: true }>, test: () => string | undefined, say: (out: string, err: string) => void): Promise<number> {
  const [number, decision, pr, head] = argv, no = (why: string, out = '') => (say(out, `不能照它合并：${why}`), 1);
  if (!isPull(pr)) return no(`PR 要写全，如 casxi-lab/koine#2313，写的是 ${text(pr)}`);
  if (!isListed(pr, test())) return no(`${pr} 的仓库不在名单里`);
  if (!isCommit(head)) return no(`提交号要写全，40 位小写十六进制，写的是 ${text(head)}`);
  let said: Said & { ok: true };
  try {
    said = await ask({ number, pr, head });
  } catch (e) {
    return say('', `问不到，先不合：${(e as Error).message}`), 2;
  }
  const { answer, asked, revoked, later, instead, since = [] } = said;
  if (!answer) return no(`他没有签过编号是 ${text(number)} 的回答${instead ? `。${INSTEAD[instead.is]}${instead.reason ? `（${instead.reason}）` : ''}` : ''}`);
  const out = text(answer), { chosen } = answer;
  if (answer.decision !== decision) return no(`这个编号答的是 ${answer.decision}，不是 ${text(decision)}`, out);
  if (!asked) return say(out, '没有题面可比，先不合：验签器收下这一条的时候还没有记题面。另问一次'), 2;
  const m = readMerge(asked);
  if (!m) return no(`题面不是 ask_merge 写的那一种。题面：${text(asked.question)}，选项：${text(asked.options)}`, out);
  if (m.pr !== pr) return no(`他签的是 ${m.pr}，不是 ${pr}`, out);
  if (m.head !== head) return no(`他签的是提交 ${m.head}，不是 ${head}`, out);
  if (!isApproval(answer)) return no(`他选的是 ${text(chosen)}，不是只有“${YES}”`, out);
  if (revoked) return no('签它的通行密钥已吊销。停下来问他', out);
  if (later) {
    if (later.is === 'withdrawn') return no(`他签过撤回这一条：命令 ${later.number}，${later.at} 签的，没有撤成${later.reason ? `（${later.reason}）` : ''}。停下来问他`, out);
    if (later.is === 'again') {
      const words = wrote(later);
      return no(`${later.decision} 他又签了一次，不比这一条早：命令 ${later.number}，${later.at} 签的，选的是 ${text(later.chosen)}${words && `，${words}`}。没有记进台账（${later.reason}）。停下来问他`, out);
    }
    if (later.is === 'recovered') return no('说不准：他签了这一条以后，验签器恢复过，那以前他又签了什么、撤回过没有，已经看不到。另问一次', out);
    const which = `${later.number}（${later.decision}，${later.at} 签的）`;
    if (later.is === 'same') return no(`同一个 PR、同一个提交，他另签了一条，不比这一条早：回答 ${which}。核对那一条`, out);
    if (later.is === 'unread') return no(`说不准：他另签了一条，不比这一条早，没有记它的题面：回答 ${which}。另问一次`, out);
    return no(`说不准：他另签了一条回答，不比这一条早，还在等台账：命令 ${which}，已经等了 ${Math.max(0, Math.round((Date.now() - Date.parse(later.at ?? '')) / 1000))} 秒。过一会儿再核对；几分钟以后还这样，就停下来问他`, out);
  }
  const more = wrote(answer);
  say(out, [`是负责人的批准：合并 ${pr}，只合提交 ${head}`, `理由，是会话写的：${text(m.why)}`, ...(more ? [`他另写了字：${more}。先照它办；它说不合、或要先做别的，就先不合，办完再核对一次`] : []), ...(since.length > 0 ? [sinceSaid(since)] : []), ...commands(m)].join('\n'));
  return more ? 3 : 0;
}

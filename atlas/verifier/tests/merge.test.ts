// Whether an answer of the owner's approves the merge of one PR at one commit (../merge.ts; koine/0.4/A02/T03, D3). The numbers are those of progress/data/koine-0.4/a02-t03-cases.tsv. What the
// tool makes of a PR, a commit and a reason is in launcher/tests/ask-merge.test.ts; the cases with a real session and a real repository are walked by hand.

import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { type Ask, askedOf } from '../../shared/ask.ts';
import { askOfMerge, type Merge } from '../../shared/ask-merge.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify } from '../../shared/command/digest.ts';
import { ownerAnswer, type Said } from '../answers.ts';
import { ANSWERS } from '../answers-out.ts';
import { saveKeys } from '../keys.ts';
import { recover } from '../recover.ts';
import { Asking } from './asking.ts';
import { Chain, TASK } from './chain.ts';
import { Passkey } from './passkey.ts';
import { AT, removeDirs, Rig, tempDir } from './rig.ts';

afterEach(() => {
  vi.restoreAllMocks();
  removeDirs();
  removeMac();
});

const readPeer = loadPeercred(PEERCRED_PATH), HEAD = 'a1b2c3d4'.repeat(5), PR = 'casxi-lab/koine#2313', WHY = '提问箱第三批：检查过了，复核过了', THIS: Merge = { pr: PR, head: HEAD, why: WHY };
const NUMBER = 'koine-20270115T083012Z', D = 'OD-D999', LATER = '2027-01-15T08:30:20Z', GOOD = [NUMBER, D, PR, HEAD], LATER_NUMBER = 'koine-20270115T083020Z';

/** A verifier that has a launcher, so that it keeps the questions; `signs`: he answers the question to merge this, or another one, and how it was judged. */
class Approving {
  readonly chain = new Chain();
  readonly r = this.chain.v;
  async signs(of: Merge | Ask = THIS, body: Command['body'] = { chosen: ['批准合并'] }, at = AT, decision = D, project = 'koine', by?: Passkey): Promise<Command> {
    const { question, options } = askedOf('pr' in of ? askOfMerge(of) : of, TASK), { questions } = this.r.ledger, before = questions.get(decision)?.answeredBy;
    const c = await this.r.answer({ decision, project, question, options }, { body, at });
    // `answer` asks it anew, and in the ledger one that is answered stays so.
    if (before !== undefined) questions.get(decision)!.answeredBy = before;
    const d = await this.r.delivery(c);
    if (by) d.assertion = await by.signsCommand(c);
    this.was = await this.r.receive(d);
    return c;
  }
  was?: Awaited<ReturnType<Rig['send']>>;
  checks = (argv: string[] = GOOD, test?: string) => check(q => this.r.verifier.answered(q), argv, test);
}
async function check(says: (q: unknown) => Said, argv: string[] = GOOD, test?: string, how = ['merge']): Promise<{ code: number; out: any; err: string }> {
  const dir = tempDir(), said = { out: '', err: '' };
  chmodSync(dir, 0o750);
  const socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0], server = await listen({ path: socket, owner: process.getuid!(), readPeer, handle: async q => says(q) });
  try {
    const code = await ownerAnswer([...how, ...argv], () => ({ answers: socket }) as never, () => readPeer, (out, err) => void Object.assign(said, { out, err: [said.err, err].filter(Boolean).join('\n') }), undefined, undefined, () => test);
    return { code, out: said.out && JSON.parse(said.out), err: said.err };
  } finally {
    server.close();
  }
}
const approved = async (...a: Parameters<Approving['signs']>) => {
  const t = new Approving();
  await t.signs(...a);
  expect(t.was).toMatchObject({ status: 'accepted', answer: NUMBER });
  return t;
};
/** What no run that does not approve may print. */
const COMMAND = /gh |PUT|enqueue/;

describe('owner-answer merge', () => {
  it('A02/T03, design row 41: 0 where he has approved this PR at this commit, and it says why he was asked', async () => {
    const { code, out, err } = await (await approved()).checks();
    expect([code, out]).toEqual([0, { number: NUMBER, decision: D, chosen: ['批准合并'], question: expect.any(String), key: 'k1' }]);
    expect(err.split('\n').slice(0, 2)).toEqual([`是负责人的批准：合并 ${PR}，只合提交 ${HEAD}`, `理由，是会话写的：${JSON.stringify(WHY)}`]);
  });

  it('A02/T03, case 34: 1 for a number that is none, and it says what it is: made up, a command\'s, another question\'s, only tried, refused, or one that waits', async () => {
    const t = await approved(), { r } = t, step = await r.command();
    await r.send(step);
    expect(await t.checks(['koine-20270115T083999Z', ...GOOD.slice(1)])).toEqual({ code: 1, out: '', err: '不能照它合并：他没有签过编号是 "koine-20270115T083999Z" 的回答' });
    expect((await t.checks([(await identify(step)).number, ...GOOD.slice(1)])).err).toMatch(/这是一条命令的编号，不是回答的$/);
    expect(await t.checks([NUMBER, 'OD-D998', PR, HEAD])).toMatchObject({ code: 1, out: { decision: D }, err: '不能照它合并：这个编号答的是 OD-D999，不是 "OD-D998"' });
    // To a question that is answered by then; by the number of its command, and by that which the answer would have had.
    const again = await r.command({ kind: 'answer', at: LATER, target: { decision: D }, body: { chosen: ['批准合并'] }, object: 'a'.repeat(64) });
    expect(await r.send(again)).toMatchObject({ status: 'refused', reason: 'question-answered' });
    for (const number of [(await identify(again)).number, LATER_NUMBER]) expect(await t.checks([number, ...GOOD.slice(1)])).toMatchObject({ code: 1, out: '', err: expect.stringMatching(/验签器没有收它（question-answered）$/) });
    r.ledger.down = true;
    await t.signs(THIS, undefined, '2027-01-15T08:30:21Z', 'OD-D998');
    expect(t.was).toMatchObject({ status: 'waiting' });
    expect(await t.checks(['koine-20270115T083021Z', 'OD-D998', PR, HEAD])).toMatchObject({ code: 1, err: expect.stringContaining('它还在等台账') });

    const trial = new Rig(undefined, true), { question, options } = askedOf(askOfMerge(THIS), TASK);
    expect(await trial.send(await trial.answer({ question, options }))).toMatchObject({ status: 'tried' });
    expect(await check(q => trial.verifier.answered(q))).toMatchObject({ code: 1, err: expect.stringContaining('它只是试签的，没有写进台账') });
  });

  it('A02/T03, case 35: 1 for another PR, another owner\'s, a commit that differs in one digit, and what has not the form of either', async () => {
    const t = await approved(), no = async (pr: string, head: string, why: string, test?: string) => expect(await t.checks([NUMBER, D, pr, head], test), `${pr} ${head}`).toMatchObject({ code: 1, err: expect.stringContaining(why) });
    await no('casxi-lab/koine#2314', HEAD, `他签的是 ${PR}，不是 casxi-lab/koine#2314`);
    await no('casxi-lab/krepi#2313', HEAD, `他签的是 ${PR}`);
    await no('someone/koine#2313', HEAD, '不在名单里');
    await no('someone/koine#2313', HEAD, `他签的是 ${PR}，不是 someone/koine#2313`, 'someone/koine');
    await no(PR, `${HEAD.slice(0, 39)}5`, `他签的是提交 ${HEAD}`);
    for (const pr of ['casxi-lab/koine#02313', 'koine#2313', 'casxi-lab/koine/2313', `${PR} `, `${PR}\n`]) await no(pr, HEAD, 'PR 要写全');
    await no('casxi-lab/Koine#2313', HEAD, '不在名单里');
    for (const head of [HEAD.toUpperCase(), HEAD.slice(0, 12), `${HEAD}0`, `${HEAD}\n`]) await no(PR, head, '提交号要写全');
  });

  it('A02/T03, case 35: a question of a repository that is not listed is none, though the verifier took the answer; with merge-test.json it is', async () => {
    const t = await approved({ ...THIS, pr: 'someone/sample#1' }), argv = [NUMBER, D, 'someone/sample#1', HEAD];
    expect([(await t.checks(argv)).code, (await t.checks(argv, 'someone/other')).code, (await t.checks(argv, 'someone/sample')).code]).toEqual([1, 1, 0]);
  });

  it('A02/T03, case 35: 1 for any choice but 批准合并 alone; 3 where he has written something besides, which is printed before what to merge with', async () => {
    for (const body of [{ chosen: ['不合并'] }, { chosen: ['批准合并', '不合并'] }, { chosen: [], own: '合吧' }, { chosen: ['不合并'], note: '等下周' }]) {
      const { code, err } = await (await approved(THIS, body)).checks();
      expect([code, err]).toEqual([1, `不能照它合并：他选的是 ${JSON.stringify(body.chosen)}，不是只有“批准合并”`]);
    }
    const { code, err } = await (await approved(THIS, { chosen: ['批准合并'], own: '先等 CI', note: '不急' })).checks();
    expect([code, err.split('\n')[2]]).toEqual([3, '他另写了字：自填 "先等 CI"，备注 "不急"。先照它办；它说不合、或要先做别的，就先不合，办完再核对一次']);
  });

  it('A02/T03, case 35: 1 for a question that the tool has not made, also where a session has written one like it with ask', async () => {
    const { question, options } = askOfMerge(THIS), other = askOfMerge({ ...THIS, pr: 'casxi-lab/krepi#5' }).question;
    const like = (q: string, more: Partial<Ask> = {}): Ask => ({ question: q, options, multiple: false, ...more }), withWhy = (why: string) => like(question.replace(WHY, () => why));
    for (const [what, q] of Object.entries({
      'another word in it': like(question.replace('只合这个提交', '只合这次提交')), 'something before it': like(`急：${question}`), 'nothing of the kind': like('合并吗？'), 'a longer commit': like(question.replace(HEAD, `${HEAD}0`)),
      'several options may be chosen': like(question, { multiple: true }), 'the options the other way round': like(question, { options: [...options].reverse() }), 'an option more': like(question, { options: [...options, { label: '以后再说' }] }),
      'another such sentence in the reason': withWhy(`小改。${other}`), 'a part of it': withWhy('他说过批准 合并'), 'a reason that is too long': withWhy('字'.repeat(301)), 'none': withWhy(''), 'a line more': withWhy('一行\n又一行'), 'a character that is not seen': withWhy('前\u202e后'),
    })) {
      const { code, err } = await (await approved(q)).checks();
      expect([code, err], what).toEqual([1, expect.stringMatching(/^不能照它合并：题面不是 ask_merge 写的那一种。题面："/)]);
    }
    expect((await (await approved(withWhy('字'.repeat(300)))).checks()).code).toBe(0);
  });

  it('A02/T03, case 36: 1 once he has signed another answer on the same PR and commit, whatever it says; by when they were signed and not by when they came', async () => {
    for (const isFirst of [true, false]) {
      const t = new Approving(), yes = () => t.signs(), no = () => t.signs({ ...THIS, why: '另问一次' }, { chosen: ['不合并'] }, LATER, 'OD-D998');
      for (const comes of isFirst ? [yes, no] : [no, yes]) await comes();
      expect(await t.checks()).toMatchObject({ code: 1, out: { number: NUMBER }, err: `不能照它合并：同一个 PR、同一个提交，他另签了一条，不比这一条早：回答 ${LATER_NUMBER}（OD-D998，${LATER} 签的）。核对那一条` });
    }
    // The later of the two counts, also where that is the approval.
    const t = new Approving();
    await t.signs(THIS, undefined, LATER);
    await t.signs(THIS, { chosen: ['不合并'] }, AT, 'OD-D998');
    expect((await t.checks([LATER_NUMBER, D, PR, HEAD])).code).toBe(0);
    // In one second neither is later. In one project they would have one number, and the second would be refused.
    const s = await approved();
    await s.signs(THIS, { chosen: ['不合并'] }, AT, 'OD-K999', 'krepi');
    expect(s.was).toMatchObject({ status: 'accepted' });
    expect((await s.checks()).code).toBe(1);
  });

  it('A02/T03, case 36: an answer on another PR or another commit is not in its way; one that names both in other words is', async () => {
    const t = await approved();
    await t.signs({ ...THIS, pr: 'casxi-lab/koine#2314' }, { chosen: ['不合并'] }, LATER, 'OD-D998');
    await t.signs({ ...THIS, head: 'f'.repeat(40) }, { chosen: ['不合并'] }, '2027-01-15T08:30:21Z', 'OD-D997');
    await t.signs({ ...THIS, pr: `${PR}0` }, { chosen: ['不合并'] }, '2027-01-15T08:30:23Z', 'OD-D995');
    expect((await t.checks()).code).toBe(0);
    await t.signs({ question: `${PR} 的 ${HEAD} 先放着？`, options: [{ label: '放着' }, { label: '合' }], multiple: false }, { chosen: ['放着'] }, '2027-01-15T08:30:22Z', 'OD-D996');
    expect(await t.checks()).toMatchObject({ code: 1, err: expect.stringContaining('OD-D996') });
  });

  it('A02/T03, case 36: 1 while a later answer waits for the ledger, and it says which and since when; no other command does that, nor an earlier answer, nor one that was refused', async () => {
    const t = await approved(), { r } = t;
    r.ledger.down = true;
    await r.send(await r.command({ at: LATER }));
    await t.signs(THIS, { chosen: ['不合并'] }, '2027-01-15T08:30:11Z', 'OD-D997');
    expect([t.was, (await t.checks()).code]).toMatchObject([{ status: 'waiting' }, 0]);
    const c = await t.signs({ question: '别的事', options: [{ label: '甲' }, { label: '乙' }], multiple: false }, { chosen: ['甲'] }, LATER, 'OD-D998');
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse(LATER) + 42_000);
    expect(await t.checks()).toMatchObject({ code: 1, err: `不能照它合并：说不准：他另签了一条回答，不比这一条早，还在等台账：命令 ${(await identify(c)).number}（OD-D998，${LATER} 签的），已经等了 42 秒。过一会儿再核对；几分钟以后还这样，就停下来问他` });
    // It was refused, or taken and is about something else.
    for (const is of ['refused', 'accepted']) {
      const t = await approved(), { ledger, verifier } = t.r;
      ledger.down = true;
      await t.signs({ question: '别的事', options: [{ label: '甲' }, { label: '乙' }], multiple: false }, { chosen: ['甲'] }, LATER, 'OD-D998');
      expect((await t.checks()).code).toBe(1);
      ledger.down = false;
      if (is === 'refused') ledger.questions.get('OD-D998')!.answeredBy = 'x';
      await verifier.tick();
      expect(t.r.last).toMatchObject({ status: is });
      expect((await t.checks()).code, is).toBe(0);
    }
  });

  it('A02/T03, case 36: 1 once he has signed something else to the same question, though that is refused; not where he has approved twice, nor for one he had signed before', async () => {
    for (const [body, says] of [[{ chosen: ['不合并'] }, '["不合并"]'], [{ chosen: ['批准合并'], own: '等下周' }, '["批准合并"]，自填 "等下周"'], [{ chosen: ['批准合并'], note: '等下周' }, '["批准合并"]，备注 "等下周"']] as const) {
      const t = await approved(), c = await t.signs(THIS, body as never, LATER);
      expect(t.was).toMatchObject({ status: 'refused', reason: 'question-answered' });
      expect(await t.checks()).toMatchObject({ code: 1, out: { number: NUMBER }, err: `不能照它合并：OD-D999 他又签了一次，不比这一条早：命令 ${(await identify(c)).number}，${LATER} 签的，选的是 ${says}。没有记进台账（question-answered）。停下来问他` });
      // It is so too after the verifier has started anew.
      t.r.start();
      expect((await t.checks()).code).toBe(1);
    }
    const t = await approved();
    await t.signs(THIS, undefined, LATER);
    await t.signs(THIS, { chosen: ['不合并'] }, '2027-01-15T08:30:11Z');
    expect([t.was, (await t.checks()).code]).toMatchObject([{ status: 'refused', reason: 'question-answered' }, 0]);
    // To another question it is none of this one's.
    await t.signs({ ...THIS, pr: 'casxi-lab/koine#2314' }, undefined, LATER, 'OD-D998');
    await t.signs({ ...THIS, pr: 'casxi-lab/koine#2314' }, { chosen: ['不合并'] }, '2027-01-15T08:30:22Z', 'OD-D998');
    expect([t.was, (await t.checks()).code]).toMatchObject([{ status: 'refused', reason: 'question-answered' }, 0]);
  });

  it('A02/T03, case 36: 1 where the same merge was asked about twice, he approved both, and then signed something else to the first, which is refused', async () => {
    const t = new Approving();
    await t.signs(THIS, undefined, '2027-01-15T08:30:11Z', 'OD-D998');
    await t.signs();
    expect((await t.checks()).code).toBe(0);
    await t.signs(THIS, undefined, LATER, 'OD-D998');
    expect([t.was, (await t.checks()).code]).toMatchObject([{ status: 'refused' }, 0]);
    await t.signs(THIS, { chosen: ['不合并'] }, '2027-01-15T08:30:21Z', 'OD-D998');
    expect([t.was, await t.checks()]).toMatchObject([{ status: 'refused' }, { code: 1, err: expect.stringContaining('OD-D998 他又签了一次') }]);
  });

  it('A02/T03, design row 41: what he has sent since to a session, or told a task to pause, is said before what to merge with, also where it was not taken; not what was before, or taken back', async () => {
    const t = new Approving(), { r, chain } = t, now = () => new Date(r.now).toISOString().replace(/\.\d+/, '');
    const sends = async (kind: string, target: Command['target']) => {
      chain.mac.world.now += 1000;
      const c = await r.command({ kind, at: now(), target, body: kind === 'message' ? { text: '别合' } : {} });
      expect(await r.send(c)).toMatchObject({ status: 'accepted' });
      return { c, number: (await identify(c)).number };
    };
    const lines = async () => (await t.checks([t.was!.answer!, D, PR, HEAD])).err.split('\n'), plain = /^项目另有合并办法的/;
    await sends('message', { session: '0a0a0a0a' });
    chain.mac.world.now += 1000;
    await t.signs(THIS, undefined, now());
    expect((await lines())[2]).toMatch(plain);
    const { c } = await sends('message', { session: '9f9f9f9f' });
    expect((await lines())[2]).toContain('给会话 9f9f9f9f 的消息');
    expect(await r.send(await r.withdrawal(c, { at: now() }))).toMatchObject({ status: 'accepted' });
    expect((await lines())[2]).toMatch(plain);
    const first = await sends('message', { session: '1a2b3c4d' }), pause = await sends('pause', { task: TASK });
    // It comes late, with a verifier that was away: an answer is taken then, and a message is not.
    const late = await r.command({ kind: 'message', at: now(), target: { session: '1a2b3c4d' }, body: { text: '别合' } });
    const stop = await r.command({ kind: 'stop', at: now(), target: { session: '1a2b3c4d' }, body: {} });
    // Nobody was there to carry this one out.
    const open = await sends('stop', { session: '7e7e7e7e' });
    chain.mac.world.now += 400_000;
    for (const c of [late, stop]) expect(await r.send(c)).toMatchObject({ status: 'refused', reason: 'expired' });
    const said = await lines();
    expect(said[2]).toBe(`他签了这一条以后，又从网站签过：给会话 1a2b3c4d 的消息 ${first.number}、给 ${TASK} 的“先停一下” ${pause.number}、给会话 7e7e7e7e 的“停止” ${open.number}、给会话 1a2b3c4d 的消息 ${(await identify(late)).number}（没有收下，会话看不到：expired）、给会话 1a2b3c4d 的“停止” ${(await identify(stop)).number}（没有收下，会话看不到：expired）。你的会话编号是 $CLAUDE_CODE_SESSION_ID 的前 8 位。给你的每一条都先看过：说不合的，停下；还没有看到的，先停，看到以后再核对一次，几分钟还没有来就停下来问他；没有收下的，停下来问他写了什么。不是给你的，不用管`);
    expect(said[3]).toMatch(plain);
  });

  it('A02/T03, design row 41: a stop that was taken and came to nothing, for the launcher was away, is said too; not one by which the session was stopped', async () => {
    for (const isAway of [true, false]) {
      const t = await new Asking().begin(), [q] = await t.asked(askOfMerge(THIS));
      if (isAway) t.wire.program = undefined;
      await t.wait(2);
      const c = await t.answer(q, { chosen: ['批准合并'] });
      await t.wait(10);
      const s = await t.sign('stop');
      await t.wait(isAway ? 400 : 3);
      if (isAway) t.restart('launcher');
      await t.wait(4);
      const line = `给会话 ${t.c.id.slice(0, 8)} 的“停止” ${(await identify(s.command)).number}。`, { code, err } = await check(x => t.v.verifier.answered(x), [t.report(c).answer!, q.decision, PR, HEAD]);
      expect([s.status, await t.of(s), code, err.includes(line), err.includes('他签了这一条以后')]).toEqual(['accepted', isAway ? 'not-done no-launcher' : 'done', 0, isAway, isAway]);
    }
  });

  it('A02/T03, case 36: 1 once he has signed a withdrawal of it, though an answer that is taken stands, also while the ledger has not said so', async () => {
    for (const isDown of [false, true]) {
      const t = new Approving(), c = await t.signs(), other = await t.signs({ question: '别的事', options: [{ label: '甲' }, { label: '乙' }], multiple: false }, { chosen: ['甲'] }, LATER, 'OD-D998');
      expect(await t.r.send(await t.r.withdrawal(other))).toMatchObject({ status: 'refused', reason: 'answer-stands' });
      expect((await t.checks()).code).toBe(0);
      t.r.ledger.down = isDown;
      const w = await t.r.withdrawal(c);
      expect(await t.r.send(w)).toMatchObject(isDown ? { status: 'waiting' } : { status: 'refused', reason: 'answer-stands' });
      expect(await t.checks()).toMatchObject({ code: 1, out: { number: NUMBER }, err: `不能照它合并：他签过撤回这一条：命令 ${(await identify(w)).number}，${w.at} 签的，没有撤成${isDown ? '' : '（answer-stands）'}。停下来问他` });
    }
  });

  it('A02/T03, case 36: 1 whatever the reason is for which what he signed after it came to nothing: a clock that is ahead, or a passkey that was revoked by then', async () => {
    const no = { chosen: ['不合并'] }, fast = (t: Approving) => new Date(t.r.now + 40_000).toISOString().replace(/\.\d+/, '');
    const again = await approved(), back = new Approving(), c = await back.signs();
    await again.signs(THIS, no, fast(again));
    expect([again.was, await again.checks()]).toMatchObject([{ status: 'refused', reason: 'early' }, { code: 1, err: expect.stringContaining('没有记进台账（early）') }]);
    expect([await back.r.send(await back.r.withdrawal(c, { at: fast(back) })), await back.checks()]).toMatchObject([{ status: 'refused', reason: 'early' }, { code: 1, err: expect.stringContaining('没有撤成（early）') }]);

    const t = await approved(), second = new Passkey(), keys = (more = {}) => saveKeys(t.r.dir, [t.r.passkey.key(), { ...second.key('k2'), ...more }]);
    keys();
    t.r.ledger.down = true;
    await t.signs(THIS, no, LATER, D, 'koine', second);
    keys({ revoked: LATER });
    t.r.ledger.down = false;
    await t.r.verifier.tick();
    expect([t.r.last, await t.checks()]).toMatchObject([{ status: 'voided', reason: 'key-revoked' }, { code: 1, err: expect.stringContaining('没有记进台账（key-revoked）') }]);
  });

  it('A02/T03, case 36: 1 for what he signed before a recovery, be it right before it, after which nobody knows what was not taken; what he signs after it counts', async () => {
    const recovers = async ({ r }: Approving) => {
      r.verifier.close();
      const terminal = { tty: true, say: () => undefined, close: async () => undefined, ask: async (q: string) => /手打 (\d{4})/.exec(q)?.[1] ?? /keep \d{4}/.exec(q)![0] };
      expect(await recover(r.config as never, terminal as never, () => r.now, r.ledger as never)).toBe(0);
      r.start();
      await r.verifier.tick();
    };
    // His clock may be ahead, so that it seems signed after that.
    const soon = new Approving();
    await soon.signs(THIS, undefined, new Date(soon.r.now + 20_000).toISOString().replace(/\.\d+/, ''));
    const number = soon.was!.answer!;
    await recovers(soon);
    expect(await soon.checks([number, D, PR, HEAD])).toMatchObject({ code: 1, err: expect.stringContaining('验签器恢复过') });

    const t = new Approving(), c = await t.signs(), back = await t.r.withdrawal(c, { at: LATER });
    await t.r.send(back);
    await recovers(t);
    expect(await t.checks()).toMatchObject({ code: 1, out: { number: NUMBER }, err: '不能照它合并：说不准：他签了这一条以后，验签器恢复过，那以前他又签了什么、撤回过没有，已经看不到。另问一次' });
    t.chain.mac.world.now += 120_000;
    await t.signs(THIS, undefined, new Date(t.r.now).toISOString().replace(/\.\d+/, ''), 'OD-D998');
    expect((await t.checks([t.was!.answer!, 'OD-D998', PR, HEAD])).code).toBe(0);
    // One that comes only now is refused as one from before it, and is known.
    expect([await t.r.send(back), await t.checks()]).toMatchObject([{ reason: 'before-recovery' }, { code: 1, err: expect.stringContaining('没有撤成（before-recovery）') }]);
  });

  it('A02/T03, case 36: 1 where the question of a later answer was not kept', async () => {
    const t = await approved(), file = path.join(t.r.dir, ANSWERS), kept = readFileSync(file, 'utf8');
    await t.signs({ question: '别的事', options: [{ label: '甲' }, { label: '乙' }], multiple: false }, { chosen: ['甲'] }, LATER, 'OD-D998');
    expect((await t.checks()).code).toBe(0);
    writeFileSync(file, kept);
    t.r.start();
    expect(await t.checks()).toMatchObject({ code: 1, err: expect.stringMatching(new RegExp(`说不准.*没有记它的题面：回答 ${LATER_NUMBER}`)) });
  });

  it('A02/T03, case 36: 1 once the passkey that signed it is revoked', async () => {
    const t = await approved();
    saveKeys(t.r.dir, [{ ...t.r.passkey.key(), revoked: AT }]);
    expect(await t.checks()).toMatchObject({ code: 1, err: expect.stringContaining('通行密钥已吊销') });
  });

  it('A02/T03, design rows 41 and 44: who checks it as any other answer, or waits for one, is told to check it as a merge; the exit status is as it was', async () => {
    const other: Ask = { question: '别的事', options: [{ label: '甲' }, { label: '乙' }], multiple: false }, told = '合并之前用 owner-answer merge 核对';
    for (const [of, chosen] of [[THIS, '批准合并'], [other, '甲']] as const) {
      const t = await approved(of, { chosen: [chosen] });
      for (const [how, argv] of [[[], [NUMBER, D, chosen]], [['wait'], [D]]]) {
        const { code, err } = await check(q => t.r.verifier.answered(q), argv, undefined, how);
        expect([code, err.includes(told)]).toEqual([0, of === THIS]);
      }
    }
  });

  it('A02/T03, case 37: the commands take the approved commit and no other, can be run as they are printed, and come after the word that a project may have its own way', async () => {
    const { err } = await (await approved({ ...THIS, why: '`touch x` $(touch x) "\' gh pr merge' })).checks(), lines = err.split('\n').slice(2), commands = lines.filter(l => l.startsWith('gh '));
    expect(lines[0]).toMatch(new RegExp(`^项目另有合并办法的，照项目的；合的必须是这个提交 ${HEAD}：.*合之前看一眼 PR 要合进去的分支，与问的时候不同，就另问一次。$`));
    expect(lines.join('\n')).not.toMatch(/gh pr merge|--auto|touch/);
    const dir = tempDir();
    writeFileSync(path.join(dir, 'gh'), `#!${process.execPath}\nconst a = process.argv.slice(2); require('fs').appendFileSync('ran', JSON.stringify(a) + '\\n'); if (a.includes('.id')) console.log('PR_node');\n`, { mode: 0o755 });
    for (const c of commands) execFileSync('/bin/sh', ['-c', c], { cwd: dir, env: { PATH: `${dir}:/usr/bin:/bin` } });
    expect(readFileSync(path.join(dir, 'ran'), 'utf8').trim().split('\n').map(l => JSON.parse(l))).toEqual([
      ['pr', 'view', '2313', '-R', 'casxi-lab/koine', '--json', 'id', '--jq', '.id'],
      ['api', 'graphql', '-f', expect.stringMatching(/^query=mutation\(.*enqueuePullRequest\(input:\{pullRequestId:\$id,expectedHeadOid:\$oid\}\)/), '-f', 'id=PR_node', '-f', `oid=${HEAD}`],
      ['api', '-X', 'PUT', 'repos/casxi-lab/koine/pulls/2313/merge', '-f', `sha=${HEAD}`],
      ['pr', 'view', '2313', '-R', 'casxi-lab/koine', '--json', 'state,headRefOid', '--jq', '.state+" "+.headRefOid'],
    ]);
    expect(err).toContain(`正好是 MERGED ${HEAD} 才算做了`);
    expect(lines.at(-1)).toMatch(/他在对话里说的、从网站发消息来说的“不合并”.*还没有从网站取到.*正在做事时送进来的也算/);
  });

  it('A02/T03, case 38: 2 where the verifier does not run, is an older one, or took the answer before it kept the questions', async () => {
    const t = await approved();
    expect(await ownerAnswer(['merge', ...GOOD], () => ({ answers: path.join(tempDir(), 's') }) as never, () => readPeer, () => undefined)).toBe(2);
    expect(await ownerAnswer(['merge', ...GOOD], () => ({}) as never, () => readPeer, () => undefined)).toBe(2);
    expect(await check(() => ({ ok: false, code: 'bad-request', reason: 'x' }))).toEqual({ code: 2, out: '', err: '问不到，先不合：在跑的验签器是旧的一版，不认这种核对' });
    rmSync(path.join(t.r.dir, ANSWERS));
    t.r.start();
    expect(await t.checks()).toMatchObject({ code: 2, out: { number: NUMBER }, err: expect.stringContaining('没有题面可比') });
    rmSync(path.join(t.r.dir, 'keys.json'));
    await t.r.verifier.tick();
    expect(await t.checks()).toMatchObject({ code: 2, out: '', err: expect.stringContaining('takes no command') });
  });

  it('A02/T03, design row 41: prints nothing to merge with unless it ends with 0 or 3, wants four arguments, and the verifier takes no other request', async () => {
    const t = await approved(THIS, { chosen: ['不合并'] });
    for (const argv of [GOOD, ['koine-1', ...GOOD.slice(1)], [NUMBER, D, PR, 'x']]) expect((await t.checks(argv)).err).not.toMatch(COMMAND);
    for (const argv of [[], GOOD.slice(0, 3), [...GOOD, '批准合并'], ['', ...GOOD.slice(1)]]) expect(await t.checks(argv)).toMatchObject({ code: 64, err: expect.stringMatching(/^用法：/) });
    const q = { op: 'merge', number: NUMBER, pr: PR, head: HEAD };
    for (const no of [{ ...q, pr: undefined }, { ...q, head: 'x' }, { ...q, more: 1 }, { op: 'merge', number: NUMBER }, { ...q, op: 'answer' }]) expect(t.r.verifier.answered(no)).toMatchObject({ ok: false, code: 'bad-request' });
    // What is asked without `merge` has nothing more in it than before.
    expect(Object.keys(t.r.verifier.answered({ op: 'answer', number: NUMBER }))).toEqual(['ok', 'answer', 'asked']);
  });

  it('A02/T03, design row 40: as it is installed it looks for merge-test.json beside its config', () => {
    const base = tempDir(), etc = path.join(base, 'etc'), bundle = path.join(base, 'verifier.mjs');
    mkdirSync(etc);
    execFileSync(process.execPath, [fileURLToPath(new URL('../../ledger/agent/bundle.mjs', import.meta.url)), '--verifier', bundle]);
    writeFileSync(path.join(etc, 'config.json'), JSON.stringify({ state: base }), { mode: 0o644 });
    const run = () => spawnSync(process.execPath, [bundle, '--config', path.join(etc, 'config.json'), 'owner-answer', 'merge', NUMBER, D, 'someone/sample#1', HEAD], { encoding: 'utf8' });
    expect(run()).toMatchObject({ status: 1, stdout: '', stderr: '不能照它合并：someone/sample#1 的仓库不在名单里\n' });
    writeFileSync(path.join(etc, 'merge-test.json'), '"someone/sample"', { mode: 0o644 });
    // It goes on to the verifier, which this config does not have.
    expect(run()).toMatchObject({ status: 2, stderr: '问不到，先不合：这台 Mac 上没有装这一项\n' });
  });
});

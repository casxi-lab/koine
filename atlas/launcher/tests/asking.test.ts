// What becomes of `ask` on the way from the tool to the ledger (koine/0.4/A02/T03): the form of what it is called with, the program that takes the numbers and writes,
// and the ledger agent itself. The numbers are those of progress/data/koine-0.4/a02-t03-cases.tsv. The agent's own part is in tests/ledger/ask.test.ts.

import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { NoAnswer } from '../../ledger/write/client.ts';
import { type Ask, askedOf } from '../../shared/ask.ts';
import { askedSaid, isAsk, misfitOf } from '../ask.ts';
import { criteriaOf } from '../criteria.ts';
import { type Draft, TAKES } from '../wire.ts';
import { type Means, write } from '../writer.ts';
import { LedgerRig } from './ledger.ts';
import { removeDirs } from './world.ts';

const TASK = 'koine/0.4/A02/T03', OPTIONS = [{ label: '服务端' }, { label: '页面' }];
const ask = (more: object = {}): Ask => ({ question: '先做哪一半？', options: OPTIONS, multiple: false, ...more });

const rigs: LedgerRig[] = [], env = { ...process.env };
afterEach(() => {
  rigs.splice(0).forEach(r => r.close());
  Object.assign(process.env, env); // criteria.ts leaves git's alone
  removeDirs();
});

describe('what ask is called with', () => {
  it('A02/T03, case 4: none or five, options that are not right, and anything more are not taken, and it is said which question and why', () => {
    const labels = (...all: string[]) => all.map(label => ({ label })), why = (...questions: unknown[]) => misfitOf({ questions }, TASK);
    expect([why(), why(...Array(5).fill(ask())), misfitOf({}, TASK), misfitOf({ questions: '先做哪一半？' }, TASK)]).toEqual(Array(4).fill('一次问 1 到 4 题'));
    expect(why(ask(), ask({ options: labels('一') }))).toBe('第 2 题的选项要 2 到 6 项');
    expect(why(ask({ options: labels(...'一二三四五六七') }))).toBe('第 1 题的选项要 2 到 6 项');
    expect(why(ask({ recommended: '页面' }))).toBe('第 1 题的第 2 个选项是推荐的，要放在第一项');
    expect(why(ask({ recommended: '没有的' }))).toBe('第 1 题的 recommended 不是哪一项的 label');
    expect(why(ask({ options: labels('一', '二', '一') }))).toBe('第 1 题的第 3 个选项和前面的一项重复');
    // The same name with another description is another line in the ledger, and nobody could say which of them was recommended.
    expect(why(ask({ options: [{ label: '一', description: '甲' }, { label: '一', description: '乙' }] }))).toBe('第 1 题的第 2 个选项和前面的一项重复');
    for (const more of ['tasks', 'asked_by', 'header']) expect(why(ask({ [more]: 'x' }))).toBe(`第 1 题没有 ${more} 这一项，只有 question、options、multiple、recommended、criteria`);
    expect(misfitOf({ questions: [ask()], task: TASK }, TASK)).toBe('ask 只要一项：questions。没有 task；是哪个任务、谁问的，由程序认');
    for (const q of [ask({ multiple: undefined }), ask({ options: ['一', '二'] }), ask({ options: [{ label: '一', preview: 'x' }, { label: '二' }] }), 7]) expect(why(q)).toMatch(/^第 1 题要有 question、options/);
    for (const criteria of [['D1', 'D1'], [`${TASK}#D1`], ['x']]) expect(why(ask({ criteria }))).toMatch(/^第 1 题的 criteria 只写自己任务的判据键/);
    expect(why(ask(), ask({ multiple: true, recommended: '服务端', criteria: ['D1'] }))).toBeUndefined();
  });

  it('A02/T03, case 5: 600 characters are taken and one more is not; of what may not be public it is said what it is', () => {
    const why = (question: string) => misfitOf({ questions: [ask({ question })] }, TASK);
    expect([why('字'.repeat(600)), why('字'.repeat(601))]).toEqual([undefined, '第 1 题的题面太长，至多 600 个字']);
    expect([why('先做\n哪一半'), why('发给 someone@example.com 吗'), why('删 /Users/someone/a 吗')]).toEqual(['第 1 题的题面里有换行，写成一行', '第 1 题的题面里有邮箱，去掉：台账是公开的', '第 1 题的题面里有本机路径，去掉：台账是公开的']);
    expect(misfitOf({ questions: [ask({ options: [{ label: '一' }, { label: '二', description: '~/x' }] })] }, TASK)).toBe('第 1 题的第 2 个选项里有本机路径，去掉：台账是公开的');
  });

  it('A02/T03, states 2 to 5: says of each question what became of it, and that one may stop and wait', () => {
    const said = (...a: Parameters<typeof askedSaid>[0][]) => a.map(x => askedSaid(x, w => `<${w.is}>`));
    expect(said([{ number: 'OD-D1', ledger: { is: 'stored', seq: 7 } }], [{ number: 'OD-D1', ledger: { is: 'queued' } }, { number: 'OD-D2', ledger: { is: 'stored' } }])).toEqual([
      { text: '<stored>，编号 OD-D1\n网站上看得到。停下等回答，不用轮询：他签了就送进来。', isError: false },
      { text: '第 1 题。台账：在代理里排着，编号 OD-D1 已经留下\n第 2 题。<stored>，编号 OD-D2\n网站上看得到。停下等回答，不用轮询：他签了就送进来。', isError: false },
    ]);
    const refused = { is: 'refused', code: 'x', reason: 'y' } as const;
    expect(said([{ number: 'OD-D1', ledger: { is: 'stored' } }, { number: 'OD-D2', ledger: refused }, { number: 'OD-D3' }], [{ ledger: refused }, { ledger: refused, no: true }], [{ number: 'OD-D1', ledger: { is: 'unknown' } }], [{ ledger: { is: 'unknown' } }])).toEqual([
      { text: '第 1 题。<stored>，编号 OD-D1\n第 2 题。<refused>\n第 3 题。没有写：前面的一题没有写成\n网站上看得到。停下等回答，不用轮询：他签了就送进来。', isError: true },
      { text: '第 2 题。<refused>\n几题都没有登记。', isError: true },
      { text: '台账：不知道记没记下，不要重问，编号 OD-D1', isError: true },
      { text: '<unknown>', isError: true },
    ]);
  });

  it('A02/T03: its form is the same for the launcher, which ends a connection on what is none', () => {
    expect([ask(), ask({ recommended: '服务端', criteria: ['D1'] }), ask({ multiple: 1 }), ask({ tasks: [TASK] }), undefined].map(isAsk)).toEqual([true, true, false, false, false]);
  });
});

describe('the numbers of the questions, and their events', () => {
  let ids = 0;
  const id = () => `sample-${String(++ids).padStart(6, '0')}`;
  /** The program as it asks the agent from the task's worktree; `numbers` for these questions, and then `opens` each. */
  async function rig(...tasks: string[]) {
    const r = new LedgerRig();
    rigs.push(r);
    if (tasks.length > 0) r.planned(...tasks);
    await r.start();
    const dir = r.worktree('koine/0.4-a02-t03'), means = { readPeer: () => ({ uid: 0, gid: 0, pid: 0 }), planned: criteriaOf, ask: (async (_, request) => r.ask(request, dir)) as Means['ask'], sleep: async () => undefined };
    const has = (draft: Omit<Draft, 'id'>, more: Partial<Means> = {}, of = TASK, ledger = r.of) => write({ task: of, ledger, draft: { id: id(), ...draft } }, { ...means, ...more });
    const numbers = (questions: Ask[], more: Partial<Means> = {}, of = TASK) => has({ type: TAKES, subject: of, payload: { questions: questions.map(q => askedOf(q, of)) } }, more, of);
    const opens = (number: string, q: Ask, of = TASK) => has({ type: 'decision.open', subject: number, payload: { ...askedOf(q, of) } }, {}, of);
    return { r, means, numbers, opens, has };
  }

  it('A02/T03, cases 1 and 9: a number for each, by the letter of the project, and each question is in the ledger as its session\'s', async () => {
    const { r, numbers, opens } = await rig(TASK), q = [ask(), ask({ question: '哪几项？', multiple: true }), ask({ recommended: '服务端' }), ask({ options: [{ label: '服务端', description: '两天' }, { label: '页面' }], criteria: ['D2'] })];
    const took = await numbers(q);
    expect(took).toMatchObject({ written: { is: 'stored' }, numbers: ['OD-D01', 'OD-D02', 'OD-D03', 'OD-D04'], plan: expect.any(String) });
    for (const [i, n] of took.numbers!.entries()) expect((await opens(n, q[i])).written).toMatchObject({ is: 'stored' });
    expect(r.has('decision.open').map(e => [e.subject, e.payload])).toEqual(took.numbers!.map((n, i) => [n, askedOf(q[i], TASK)]));
    expect(r.has('decision.open').every(e => JSON.stringify(e.actor) === '{"session":"task","label":"Koine 0.4 A02/T03"}')).toBe(true);
    // There was no lease: the agent had one in its own name.
    expect(r.has('id.lease').map(e => e.actor)).toEqual([{ session: 'project', label: 'ledger-agent' }]);
  });

  it('A02/T03, case 14: nothing is taken where the criterion is not in the plan, or the plan or the key table cannot be read', async () => {
    const { r, numbers, has } = await rig(TASK), LATE = 'koine/0.4/A02/T09';
    expect(await numbers([ask(), ask({ criteria: ['D9'] })])).toMatchObject({ written: { is: 'failed', code: 'criterion' }, missing: ['D9'] });
    expect((await numbers([ask({ criteria: ['D1'] })], {}, LATE)).written).toEqual({ is: 'failed', code: 'not-in-plan' });
    expect((await numbers([ask()], { planned: async () => ({ commit: 'c', criteria: ['D1'] }) })).written).toEqual({ is: 'failed', code: 'keys-unread' });
    expect((await numbers([ask({ criteria: ['D1'] })], { planned: async () => undefined })).written).toEqual({ is: 'failed', code: 'plan-late' });
    // With a criterion it is this that was not checked; without one it is the key table that is missing.
    const unset = (...questions: Ask[]) => has({ type: TAKES, subject: TASK, payload: { questions: questions.map(q => askedOf(q, TASK)) } }, {}, TASK, { ...r.of, koine: undefined });
    expect([(await unset(ask())).written, (await unset(ask({ criteria: ['D1'] }))).written]).toEqual([{ is: 'failed', code: 'keys-unread' }, { is: 'failed', code: 'plan-not-set' }]);
    // Without a criterion it does not matter whether the plan can be read, only the key table.
    expect((await numbers([ask()], { planned: async () => ({ commit: 'c', decisions: 'OD-D' }) })).written).toEqual({ is: 'stored' });
    expect((await numbers([ask({ criteria: ['D1'] })], { planned: async () => ({ commit: 'c', decisions: 'OD-D' }) })).written).toEqual({ is: 'failed', code: 'plan-unread' });
    rmSync(r.koine!, { recursive: true });
    expect([(await numbers([ask()])).written, (await numbers([ask({ criteria: ['D1'] })])).written]).toEqual([{ is: 'failed', code: 'keys-unread' }, { is: 'failed', code: 'plan-unread' }]);
    expect(r.has('decision.open')).toEqual([]);
  });

  it('A02/T03, case 8: where the answer with the numbers is lost it is not asked for again, and where the agent was not reached it is', async () => {
    const { r, means, numbers } = await rig(TASK);
    let asked = 0;
    expect((await numbers([ask()], { ask: (async (...a) => (asked++, await means.ask!(...a), Promise.reject(new NoAnswer('none', {})))) as Means['ask'] })).written).toEqual({ is: 'unknown' });
    expect(asked).toBe(1);
    expect(await numbers([ask()], { ask: (async (...a) => (asked++ < 3 ? Promise.reject(new Error('nobody')) : means.ask!(...a))) as Means['ask'] })).toMatchObject({ written: { is: 'stored' }, numbers: ['OD-D02'] });
    expect(r.has('decision.open')).toEqual([]);
  });

  it('A02/T03, case 13: of two the one that is over the limit is named, and no number is used for either', async () => {
    const { numbers, opens } = await rig(TASK);
    for (let i = 0; i < 7; i++) {
      const q = ask({ question: `第 ${i} 题` }), { numbers: n } = await numbers([q]);
      await opens(n![0], q);
    }
    expect(await numbers([ask(), ask({ question: '另一题' })])).toMatchObject({ written: { is: 'refused', code: 'ask-too-many-open' }, index: 1 });
    expect((await numbers([ask()])).numbers).toEqual(['OD-D08']);
  });

  it('A02/T03, design row 73: an agent from before this refuses, and the session hears why', async () => {
    const { numbers } = await rig(TASK), old = { ok: false, code: 'not-project-session', reason: 'only a project session takes numbers', rejected: [] };
    expect((await numbers([ask()], { ask: (async () => old) as unknown as Means['ask'] })).written).toEqual({ is: 'refused', code: 'not-project-session', reason: old.reason });
  });

  it('A02/T03, design row 5: what is not as this program makes it of a question is written by nobody', async () => {
    const { r, has } = await rig(TASK), good = askedOf(ask(), TASK);
    for (const payload of [{ ...good, tasks: ['koine/0.4/A02/T04'] }, { ...good, tasks: [TASK, 'koine/0.4/A02/T04'] }, { ...good, asked_by: 'Koine 0.4' }, { ...good, criteria: ['koine/0.4/A02/T04#D1'] }, { ...good, background: 'x' }, { ...good, question: 'someone@example.com' }]) {
      expect((await has({ type: 'decision.open', subject: 'OD-D01', payload })).written).toEqual({ is: 'failed', code: 'not-its-own' });
      expect((await has({ type: TAKES, subject: TASK, payload: { questions: [payload] } })).written).toEqual({ is: 'failed', code: 'not-its-own' });
    }
    expect(r.has('decision.open')).toEqual([]);
  });

  it('A02/T03, design row 14: reads nothing but the main of koine\'s checkout', async () => {
    const { r } = await rig(TASK);
    expect(execFileSync('git', ['-C', r.koine!, 'ls-files'], { encoding: 'utf8' })).toBe('');
    expect(await criteriaOf(r.koine!, TASK)).toEqual({ commit: expect.stringMatching(/^[0-9a-f]{40}$/), criteria: ['D1', 'D2'], decisions: 'OD-D' });
  });
});

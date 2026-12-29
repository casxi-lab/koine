// The open pull requests of /prs (src/board/pulls.ts; koine/0.4/A01/T01 D5), on the samples of tests/fixtures/board/: whose a
// pull request is and its name, its checks one by one, where its review is, whether it can be merged (never where something
// cannot be read), whom it waits for, which one carries the claims that wait for a merge, the order, those of
// forks, and what is said when a source is missing.

import { describe, expect, it } from 'vitest';
import type { Checks, GithubTopic, TopicPull } from '../../src/board/github.ts';
import { openPulls, type OpenPulls, type PullRow } from '../../src/board/pulls.ts';
import { columnsOf } from '../../src/board/columns.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { event, github, NOW } from '../fixtures/board/sample.ts';
import { T, taskCore, taskLive } from '../fixtures/board/task-sample.ts';
import { session, topic as sessions } from '../fixtures/sessions/sample.ts';

const atlas = buildAtlas(taskCore);
const checks = (o: Partial<Checks> = {}): Checks => ({ total: 9, running: 0, failed: [], failures: 0, cancelled: 0, ...o });
const koine = (number: number, branch: string, o: Partial<TopicPull> = {}): TopicPull => ({ repo: 'casxi-lab/koine', number, state: 'open', branch, checks: checks(), ...o });
const branchOf = (n: number, end: string) => `0.4-x00-t${String(n).padStart(2, '0')}${end}`;
/** The pull request with the code of the batch the n-th task of the sample's X00 is at. */
const forTask = (n: number, o: Partial<TopicPull> = {}, number = 2000 + n) => koine(number, `koine/${branchOf(n, n === 0 ? '-b2' : '-b1')}`, o);
/** One with a record of it. */
const docsOf = (n: number, name: string, o: Partial<TopicPull> = {}, number = 3000 + n) => koine(number, `docs/koine-${branchOf(n, `-${name}`)}`, o);

const read = (topic: Partial<GithubTopic>, events: readonly EventDraft[] = [], o: Partial<BoardLive> = {}): OpenPulls =>
  openPulls(atlas, taskLive({ topics: { github: { ...github, ...topic } }, ...o }, events));
const rows = (pulls: TopicPull[], events?: readonly EventDraft[], o?: Partial<BoardLive>): PullRow[] => read({ pulls }, events, o).rows;
const row = (p: TopicPull, events?: readonly EventDraft[], o?: Partial<BoardLive>): PullRow => rows([p], events, o)[0];

const recordOf = (n: number, name: string) => `progress/history/koine/2026-12-24-x00-t${String(n).padStart(2, '0')}-${name}.md`;
const propose = (subject: string, claim: string, record: string, values: Record<string, unknown> = {}) => event('claim.propose', subject, { claim, record, values });
const finding = (id: string) => event('finding.open', id, { stage: 'koine/0.4', date: '2026-12-24', severity: '低', origin: '样例', text: '样例', suggestion: '样例', assignees: [T(0)] });
/** The words of what a merge makes effective, the note first. */
const effects = (w: PullRow) => (w.effects ? [...(w.effects.note ? [w.effects.note] : []), ...w.effects.list.map(c => c.text)] : undefined);
const waits = (task: string, on: string, reason = 'merge') => event('wait.set', task, { reason, criteria: ['D1'], on, until: '合并' });

describe('whose it is', () => {
  it('has the name of its task; without a task its branch, and the project that one names', () => {
    expect(row(forTask(0))).toMatchObject({ label: 'koine#2000', href: 'https://github.com/casxi-lab/koine/pull/2000', repo: 'casxi-build', task: T(0), title: '进度与推进卡', project: 'koine' });
    // The start of a task that has no row on the overview yet.
    expect(row(forTask(14)).title).toBe('开工待证');
    const other = row(koine(1, 'docs/kosmo-0.1-readme'));
    expect([other.task, other.title, other.project]).toEqual([undefined, 'docs/kosmo-0.1-readme', 'kosmo']);
  });

  it('is with the task its branch names, though another waits for it; with none where several wait and no branch says', () => {
    const p = forTask(0);
    expect(row(p, [waits(T(2), 'koine#2000')]).task).toBe(T(0));
    const component: TopicPull = { ...p, repo: 'casxi-lab/krepi', number: 12, branch: 'work' };
    expect(row(component, [waits(T(2), 'krepi#12')]).task).toBe(T(2));
    expect(row(component, [waits(T(2), 'krepi#12'), waits(T(3), 'krepi#12')])).toMatchObject({ title: 'work', project: 'koine' });
  });
});

describe('whose it is by the session that opened it (DD-608)', () => {
  const component: TopicPull = { ...koine(189, 'feat/system-call-table'), repo: 'casxi-lab/krepi' };
  const K = 'krepi/0.1/F00', opened = (pulls: string[] | null, ...names: string[]) => ({ ...sessions, sessions: names.map(name => session(name, { pulls })) });
  const read = (p: TopicPull, topic: unknown, events: readonly EventDraft[] = []) => row(p, events, { topics: { github: { ...github, pulls: [p] }, sessions: topic } });

  it('has its task with all that the ledger says of it, where neither a branch nor a wait does', () => {
    const w = read(component, opened(['krepi#189'], 'Krepi 0.1 F00/T04'));
    expect(w).toMatchObject({ label: 'krepi#189', task: `${K}/T04`, title: '页表', project: 'krepi', batch: 1, review: [{ text: '第 1 批 · 审查过了' }], whom: { who: 'you', text: '你' } });
    expect(w.effects).toBeUndefined(); // it carries no record
    const before = read(component, undefined);
    expect([before.task, before.title, before.review, before.whom]).toEqual([undefined, 'feat/system-call-table', [{ text: '没有对上任务，不知道' }], undefined]);
    for (const topic of [opened(null, 'Krepi 0.1 F00/T04'), opened(['krepi#189'], 'Krepi 0.1'), { ...sessions, sessions: [session('Krepi 0.1 F00/T04')] }, { state: 'unknown' }]) expect(read(component, topic)).toEqual(before);
  });

  it('is with that task though others wait for it, and with the one its branch names before that', () => {
    const both = [waits(T(2), 'krepi#189'), waits(T(3), 'krepi#189')];
    expect(read(component, opened(['krepi#189'], 'Krepi 0.1 F00/T04'), both).task).toBe(`${K}/T04`);
    expect(read(component, opened(['krepi#189'], 'Krepi 0.1 F00/T04', 'Krepi 0.1 F00/T04 证明'), both.slice(1)).task).toBe(`${K}/T04`);
    expect(read(forTask(0), opened(['koine#2000'], 'Krepi 0.1 F00/T04')).task).toBe(T(0));
  });

  it('is, of two whose sessions opened it, with the one that waits for it, as before; with none of them that is said', () => {
    const two = opened(['krepi#189'], 'Krepi 0.1 F00/T04', 'Krepi 0.1 F00/T02');
    expect(read(component, two, [waits(`${K}/T04`, 'krepi#189')])).toMatchObject({ task: `${K}/T04`, title: '页表' });
    const w = read(component, two), several = '对上了几个任务，分不清是哪一个';
    expect([w.task, w.title, w.review, w.merge.can]).toEqual([undefined, 'feat/system-call-table', [{ text: several }], false]);
    // One in koine's repository has a cell for what its merge brings, which says the same.
    expect(read(koine(1, 'fix/x'), opened(['koine#1'], 'Krepi 0.1 F00/T04', 'Krepi 0.1 F00/T02')).effects).toEqual({ note: several, list: [] });
    expect(read(koine(1, 'fix/x'), undefined).effects).toEqual({ note: '没有对上任务，不知道', list: [] });
  });
});

describe('the cells', () => {
  it('has the checks one by one as the server orders them, and how many more there are', () => {
    const runs: TopicPull['runs'] = [['vitest', 'failed'], ['build', 'passed']];
    expect(row(forTask(0, { runs, more: 3 }))).toMatchObject({ runs, more: 3 });
    expect(row(forTask(0))).toMatchObject({ runs: [], more: 0 });
  });

  it('says where the review of the batch is, with the batch, the round and the event', () => {
    const said = (n: number) => row(forTask(n)).review.map(c => c.text).join();
    expect([1, 2, 0, 3, 4, 5, 6, 7].map(said)).toEqual([
      '第 1 批 · 还没有审查', '第 1 批 · 还没有审查', '第 2 批 · 第 2 轮审查', '第 1 批 · 改正中（第 1 轮）', '第 1 批 · 核对中（第 1 轮）',
      '第 1 批 · 审查过了（第 1 轮）', '第 1 批 · 审查过了（第 1 轮）', '第 1 批 · 审查过了（第 1 轮）',
    ]);
    const live = taskLive();
    const last = live.recent!.events.findLast(e => e.subject === T(0) && e.type === 'batch.phase')!;
    expect(row(forTask(0)).review).toEqual([{ text: '第 2 批 · 第 2 轮审查', from: { ledger: { seq: last.seq } } }]);
    // With no batch going on nothing in the ledger is about its review; without a task that is not known.
    for (const p of [docsOf(14, 'start'), forTask(9)]) expect(row(p).review).toEqual([{ text: '台账里没有它的审查' }]);
    expect(row(koine(1, 'fix/x')).review).toEqual([{ text: '没有对上任务，不知道' }]);
  });

  it('says of a task that is paused or stopped where its review stands, and it is not over', () => {
    const said = (n: number, ...events: EventDraft[]) => {
      const { review, merge } = row(forTask(n), events);
      return [review.map(c => c.text).join(), merge.can, merge.text];
    };
    const pause = event('task.pause', T(0), { decision: 'OD-D01', record: recordOf(0, 'decision') }), stop = event('task.stop', T(0), { rule: 5, record: recordOf(0, 'stop'), until: '负责人决定' });
    expect(said(0, pause)).toEqual(['已暂停：第 2 批 · 第 2 轮审查', false, '检查过了，任务停着']);
    expect(said(0, stop)).toEqual(['停下了：第 2 批 · 第 2 轮审查', false, '检查过了，任务停着']);
    expect(said(12)).toEqual(['已暂停：第 1 批 · 还没有审查', false, '检查过了，任务停着']);
    expect(row(forTask(0), [stop]).merge.from).toEqual({ ledger: { seq: taskLive().projection!.seq + 1 } });
  });

  it('does not take the review of one batch for another\'s: the next one\'s code may be open while the last one\'s record is', () => {
    const said = (pulls: TopicPull[], events?: EventDraft[]) => Object.fromEntries(rows(pulls, events).map(w => [w.label, [w.review.map(c => c.text).join(), w.merge.can, w.merge.text]]));
    const none = '台账里没有它的审查', unknown = '检查过了，审查不知道', over = ['第 1 批 · 审查过了（第 1 轮）', true, '可以合并'];
    // T07's batch 1 is at its record.
    const record = docsOf(7, 'b1');
    expect(said([record, koine(1, `koine/${branchOf(7, '-b2')}`)])).toEqual({ 'koine#3007': over, 'koine#1': [`第 2 批还没有开，${none}`, false, unknown] });
    // A branch without a number: the code of that batch is merged by now, so that this is not its.
    const page = koine(2, `koine/${branchOf(7, '-page')}`);
    expect(said([record, page])).toEqual({ 'koine#3007': over, 'koine#2': [`第 1 批已经在写记录，${none}`, false, unknown] });
    expect(said([page])['koine#2'][2]).toBe(unknown);
    // The ledger may be a step behind the pull request of the record, or the batch have documents alone and be under review.
    const [six, code] = [docsOf(6, 'batch1'), koine(3, `koine/${branchOf(6, '-page')}`)];
    expect(said([six, code])).toEqual({ 'koine#3006': over, 'koine#3': [`第 1 批的 PR 是另一个，${none}`, false, unknown] });
    // Else it is taken for that batch's, also beside a record without a number, one in another repository and another task's.
    expect(said([code])).toEqual({ 'koine#3': over });
    expect(said([code, docsOf(6, 'single')])).toEqual({ 'koine#3': over, 'koine#3006': over });
    expect(said([code, { ...koine(12, 'work'), repo: 'casxi-lab/kalyx' }], [waits(T(6), 'kalyx#12')])['koine#3']).toEqual(over);
    expect(said([code, koine(9, `koine/${branchOf(5, '-page')}`)])).toEqual({ 'koine#3': over, 'koine#9': over });
    // Two with code and no number: either may be the one, but for a draft beside one that is ready.
    const which = ['这个任务有几个开着的 PR，分不清审查的是哪一个', false, unknown];
    expect(said([code, koine(4, `koine/${branchOf(6, '-more')}`)])).toEqual({ 'koine#3': which, 'koine#4': which });
    const more = koine(4, `koine/${branchOf(6, '-more')}`, { state: 'draft' });
    expect(said([code, more])).toEqual({ 'koine#3': over, 'koine#4': [which[0], false, '还是草稿'] });
    expect(said([{ ...code, state: 'draft' }, more])['koine#3'][0]).toBe(which[0]);
    expect(said([koine(5, `koine/${branchOf(0, '-b1')}`)])['koine#5'][0]).toBe('第 1 批已经过了，这里只看在途的一批');
    // Another project's pull requests in koine are records, whatever their branch; a component's is code.
    const K = 'krepi/0.1/F00/T04', at = (phase: string) => event('batch.phase', K, { batch: 1, phase });
    const component: TopicPull = { ...koine(12, 'work'), repo: 'casxi-lab/kalyx' }, own = koine(6, 'krepi-0.1-f00-t04-close');
    const repos = { repos: ['koine', 'kalyx'].map(r => ({ repo: `casxi-lab/${r}`, checks: true })) };
    const of = (phase: string) => read({ ...repos, pulls: [own, component] }, [at(phase), waits(K, 'kalyx#12')]).rows.map(w => [w.label, w.merge.can, w.merge.text]);
    expect(of('recording').sort()).toEqual([['kalyx#12', false, unknown], ['koine#6', true, '可以合并']]);
    expect(of('ready').sort()).toEqual([['kalyx#12', true, '可以合并'], ['koine#6', true, '可以合并']]);
  });

  it('adds what a review on GitHub says', () => {
    expect(row(forTask(5, { review: 'approved' })).review.map(c => [c.text, c.from === 'GitHub'])).toEqual([['第 1 批 · 审查过了（第 1 轮）', false], ['GitHub 上已批准', true]]);
    const alone = (review: TopicPull['review']) => row(koine(1, 'fix/x', { review })).review.map(c => c.text);
    expect(alone('changes_requested')).toEqual(['没有对上任务，不知道', 'GitHub 上有人要求改动']);
    expect(alone('mixed')).toEqual(['没有对上任务，不知道', 'GitHub 上有人要求过改动，后来有人批准']);
  });

  it('can be merged when it is no draft, its checks passed, nobody asks for changes and the review of its batch is over, and else says why not', () => {
    const merge = (o: Partial<TopicPull>) => {
      const { can, text, from } = row(forTask(6, o)).merge;
      expect(from).toBe('GitHub');
      return [can, text];
    };
    expect(merge({})).toEqual([true, '可以合并']);
    expect(merge({ review: 'approved' })).toEqual([true, '可以合并']);
    expect(merge({ state: 'draft' })).toEqual([false, '还是草稿']);
    expect(merge({ checks: checks({ failed: ['build'], failures: 1, running: 2 }) })).toEqual([false, '检查没过']);
    expect(merge({ checks: checks({ running: 2 }) })).toEqual([false, '检查还在跑']);
    expect(merge({ checks: checks({ total: 0 }) })).toEqual([false, '检查还没开始']);
    expect(merge({ checks: checks({ cancelled: 2 }) })).toEqual([false, 'CI 没跑完：取消了 2 项']);
    expect(merge({ review: 'changes_requested' })).toEqual([false, 'GitHub 上有人要求改动']);
    expect(merge({ review: 'mixed' })).toEqual([false, '检查过了，要求过的改动撤回没有，看不出']);
    // What conflicts with main has the code scanning's checks alone.
    const scan: TopicPull['runs'] = [['Analyze (python)', 'passed'], ['CodeQL', 'passed']];
    expect(merge({ checks: checks({ total: 2 }), runs: scan })).toEqual([false, '只跑了代码扫描，别的检查没有跑']);
    expect(merge({ checks: checks({ total: 2, running: 1 }), runs: scan })).toEqual([false, '检查还在跑']);
    expect(merge({ checks: checks({ total: 3 }), runs: [...scan, ['check', 'passed']] })).toEqual([true, '可以合并']);
    // The batch of its task has to be through its review too, whatever GitHub says, and that is the ledger's to say.
    const of = (n: number, o?: Partial<TopicPull>) => row(forTask(n, o)).merge;
    for (const n of [1, 2, 0, 3, 4]) expect(of(n, { review: 'approved' })).toMatchObject({ can: false, text: '检查过了，这一批的审查还没过', from: { ledger: {} } });
    for (const n of [5, 6]) expect(of(n)).toMatchObject({ can: true, text: '可以合并' });
    // With no batch going on the review is not known, that of a start record as that of code; nor is it without a task.
    for (const p of [docsOf(14, 'start'), docsOf(9, 'plan'), forTask(9), forTask(14), koine(1, 'fix/x')]) expect(row(p).merge).toEqual({ can: false, text: '检查过了，审查不知道' });
    // GitHub gives no checks of krepi, and of a repository the topic does not name nothing is known.
    for (const repo of ['casxi-lab/krepi', 'casxi-lab/new']) expect(merge({ repo })).toEqual([false, 'CI 读不到']);
  });

  it('waits for the first that holds of the owner, its checks, the agents that review it, and its session, in the words of the board', () => {
    const whom = (p: TopicPull, ...events: EventDraft[]) => row(p, events).whom;
    const live = taskLive();
    const seq = (type: string, subject: string) => live.recent!.events.findLast(e => e.type === type && e.subject === subject)!.seq;
    const failed = { checks: checks({ failed: ['build'], failures: 1 }) }, running = { checks: checks({ running: 2 }) };
    // The four, each alone.
    expect(whom(forTask(5))).toEqual({ who: 'you', text: '你', from: { ledger: { seq: seq('batch.phase', T(5)) } } });
    for (const o of [failed, running]) expect(whom(forTask(6, o))).toEqual({ who: 'ci', text: 'CI', from: 'GitHub' });
    expect(whom(forTask(0))).toEqual({ who: 'review', text: '审查代理', from: { ledger: { seq: seq('batch.phase', T(0)) } } });
    expect(whom(forTask(4))).toMatchObject({ who: 'review', text: '核对代理' });
    for (const n of [1, 2, 3, 6, 7]) expect(whom(forTask(n)), T(n)).toEqual({ who: 'session', text: '会话' });
    // Several of them.
    expect(whom(forTask(5, failed))?.who).toBe('you');
    expect(whom(forTask(0, failed))?.who).toBe('ci');
    // The agents have answered: the session goes on.
    expect(whom(forTask(0), event('batch.phase', T(0), { batch: 2, phase: 'review', round: 2, edge: 'back' }))).toEqual({ who: 'session', text: '会话' });
    // What it waits for elsewhere; its own merge is the session's.
    expect(whom(forTask(6), waits(T(6), 'koine#1'))).toEqual({ who: 'session', text: 'koine#1' });
    expect(whom(forTask(6), waits(T(6), 'koine#2006'))).toEqual({ who: 'session', text: '会话' });
  });

  it('waits for the owner as its task does: his approval, his answer, what he paused or has to settle, and what a session asks in the app', () => {
    const whom = (p: TopicPull, ...events: EventDraft[]) => row(p, events).whom;
    const live = taskLive(), next = { from: { ledger: { seq: live.projection!.seq + 1 } } };
    // The approval of one batch is not the next one's; of two that may be the one each waits.
    expect(whom(koine(1, `koine/${branchOf(5, '-b2')}`))).toEqual({ who: 'session', text: '会话' });
    expect(rows([4, 6].map(n => koine(n, `koine/${branchOf(5, `-part${n}`)}`))).map(w => w.whom?.who)).toEqual(['you', 'you']);
    expect(whom(koine(1, 'docs/krepi-0.1-f00-t01-start'))).toMatchObject({ who: 'you', text: '你' });
    const question = { ...event('decision.open', 'OD-D90', { question: '用哪一种？', options: ['甲', '乙'], tasks: [T(2)], criteria: [], asked_by: 'koine' }), project: 'koine' };
    expect(whom(forTask(2), question)).toEqual({ who: 'you', text: '你回答 OD-D90', ...next });
    expect(whom(forTask(2), question, { ...event('decision.answer', 'OD-D90', {}), project: 'koine' })?.who).toBe('session');
    expect(whom(forTask(6), event('task.pause', T(6), { decision: 'OD-D01', record: recordOf(6, 'decision') }))).toEqual({ who: 'you', text: '你', ...next });
    expect(whom(forTask(6), event('task.stop', T(6), { rule: 5, record: recordOf(6, 'stop'), until: '负责人决定' }))).toEqual({ who: 'you', text: '你', ...next });
    // A session asks: of a task in progress, and of one whose start is not merged yet and has no row.
    const asking = { ...sessions, sessions: ['T01', 'T14'].map(t => session(`Koine 0.4 X00/${t}`, { status: 'waiting', waitingFor: 'permission' })) };
    const asked = (p: TopicPull) => openPulls(atlas, taskLive({ topics: { github: { ...github, pulls: [p] }, sessions: asking } })).rows[0].whom;
    for (const p of [forTask(1), docsOf(14, 'start')]) expect(asked(p)).toEqual({ who: 'you', text: '你批准一个操作' });
  });

  it('says nothing of whom it waits for where that is not known, but that its checks run or failed', () => {
    const running = { checks: checks({ running: 2 }) };
    expect(row(koine(1, 'fix/x')).whom).toBeUndefined();
    expect(row(koine(1, 'fix/x', running)).whom?.who).toBe('ci');
    // Without the ledger it may be the owner.
    for (const p of [forTask(0), forTask(0, running)]) expect(row(p, [], { projection: null, spec: null, recent: null }).whom).toBeUndefined();
  });

  it('has the batch it is of, and what its task has used of its budget as the board has it', () => {
    const live = taskLive(), cards = columnsOf(atlas, live, NOW).flatMap(l => Object.values(l.columns).flat());
    for (const n of [0, 1, 4, 5, 6]) {
      const card = cards.find(c => c.task === T(n))!, { batch, budget, whom } = row(forTask(n));
      expect([batch, budget], T(n)).toEqual([card.batch, card.budget]);
      if (whom!.who !== 'session') expect(whom!.text).toBe(card.waits);
    }
    expect([row(forTask(0)).batch, row(forTask(0)).budget]).toEqual([2, 'PR 1/≤4']);
    // By its branch, though the task is at another; without a number there, of the batch in flight, where it is that one's.
    expect(row(koine(1, `koine/${branchOf(5, '-b2')}`)).batch).toBe(2);
    expect(row(koine(1, `koine/${branchOf(6, '-page')}`)).batch).toBe(1);
    expect(row(koine(2, `koine/${branchOf(7, '-page')}`)).batch).toBeUndefined();
    expect(row(koine(1, 'fix/x'))).not.toHaveProperty('budget');
  });
});

describe('合并后生效', () => {
  it('has the start, the criteria and the close that wait for the merge, with their event', () => {
    const live = taskLive();
    const seq = (n: number) => live.recent!.events.findLast(e => e.type === 'claim.propose' && e.subject === T(n))!.seq;
    expect(row(forTask(0)).effects).toEqual({ list: [{ text: '勾选 D3', from: { ledger: { seq: seq(0) } } }] });
    expect(row(forTask(14)).effects).toEqual({ list: [{ text: '开工', from: { ledger: { seq: seq(14) } } }] });
    expect(row(forTask(15)).effects).toEqual({ list: [{ text: '关闭', from: { ledger: { seq: seq(15) } } }] });
    expect(effects(row(forTask(1)))).toEqual(['没有待生效的']);
  });

  it('has the findings\' claims with the record they are in, and none of another task\'s', () => {
    const [b2, close] = [recordOf(0, 'batch2'), recordOf(0, 'close')];
    const of = (id: string, how: string, record: string) => [finding(id), propose(id, 'finding', record, { [how]: [id] })];
    const claimed = [
      ...of('DD-02', 'resolves', b2), ...of('DD-03', 'resolves', b2), ...of('DD-04', 'absorbs', b2), ...of('DD-05', 'defers', b2), ...of('DD-06', 'rejects', b2),
      ...of('DD-07', 'resolves', recordOf(1, 'batch1')),
      propose(T(0), 'checked', close, { criteria_checked: ['D4', 'D5', 'D6'] }), propose(T(0), 'close', close, { result: 'PASS' }), ...of('DD-08', 'resolves', close),
    ];
    const first = '勾选 D3；处置发现 DD-02、DD-03；吸收发现 DD-04；推迟发现 DD-05；不接发现 DD-06';
    expect(effects(row(forTask(0), claimed))).toEqual([first, '勾选 D4–D6；关闭；处置发现 DD-08']);
    expect(effects(row(forTask(1), claimed))).toEqual(['处置发现 DD-07']);
    // Judged, they go.
    const judged = event('claim.confirm', T(0), { claim: 'checked', record: b2, values: { criteria_checked: ['D3'] }, commit: 'c'.repeat(40) });
    const refused = event('claim.reject', T(0), { claim: 'close', record: close, values: { result: 'PASS' }, reason: '样例' });
    expect(effects(row(forTask(0), [...claimed, judged, refused]))).toEqual([first.replace('勾选 D3；', ''), '勾选 D4–D6；处置发现 DD-08']);
  });

  it('has a criterion that another task\'s record ticks on the pull request of that one', () => {
    const others = propose(T(1), 'checked', recordOf(1, 'batch1'), { criteria_others: [`${T(0)}#D4`] });
    const [mine, its] = [forTask(0), forTask(1)];
    expect(rows([mine, its], [others]).map(w => [w.label, effects(w)]).sort()).toEqual([['koine#2000', ['勾选 D3']], ['koine#2001', [`勾选别的任务的 ${T(0)}#D4`]]]);
    // Claimed anew by a record of its own, it is that one's.
    const again = propose(T(0), 'checked', recordOf(0, 'batch2'), { criteria_checked: ['D4'] });
    expect(rows([mine, its], [others, again]).map(w => [w.label, effects(w)]).sort()).toEqual([['koine#2000', ['勾选 D3、D4']], ['koine#2001', ['没有待生效的']]]);
  });

  it('takes from the projection what the last events do not reach back to, but for a close', () => {
    const events = [finding('DD-02'), propose('DD-02', 'finding', recordOf(0, 'batch2'), { resolves: ['DD-02'] })];
    const without = { recent: null };
    expect(effects(row(forTask(0), events, without))).toEqual(['勾选 D3', '处置发现 DD-02']); // the record of the criterion is not known
    expect(effects(row(forTask(14), [], without))).toEqual(['开工']);
    expect(effects(row(forTask(15), [], without))).toEqual(['没有待生效的']);
    expect(read({}, [], without).unseen).toBe('还没有读到最近的事件，“合并后生效”可能不全');
    const all = taskLive().recent!.events;
    expect(read({}, [], { recent: { after: 5, events: all.slice(5) } }).unseen).toBe('“合并后生效”里的关闭只看最近 500 条事件');
    expect(read({}).unseen).toBeUndefined();
  });

  it('is on the one pull request of koine\'s that carries the record, and says when it cannot tell which', () => {
    const [code, docs] = [forTask(0), koine(3000, 'docs/koine-0.4-x00-t00-batch2')];
    const list = (pulls: TopicPull[], events?: EventDraft[]) => Object.fromEntries(rows(pulls, events).map(w => [w.label, effects(w)]));
    const several = '这个任务有几个开着的 PR，分不清是哪一个：';
    // A task of koine's own: its records' branch is the one `docs/…`.
    expect(list([code, docs])).toEqual({ 'koine#2000': ['没有待生效的'], 'koine#3000': ['勾选 D3'] });
    expect(list([code, forTask(0, {}, 2100)])).toEqual({ 'koine#2000': [several, '勾选 D3'], 'koine#2100': [several, '勾选 D3'] });
    // Another project's: each of its branches in koine is.
    const K = 'krepi/0.1/F00/T04';
    const claimed = [propose(K, 'checked', 'progress/history/krepi/2026-12-24-f00-t04-batch1.md', { criteria_checked: ['D1'] })];
    const [one, two] = [koine(3001, 'docs/krepi-0.1-f00-t04-batch1'), koine(3002, 'docs/krepi-0.1-f00-t04-plan')];
    expect(list([one], claimed)).toEqual({ 'koine#3001': ['勾选 D1'] });
    expect(list([one, two], claimed)).toEqual({ 'koine#3001': [several, '勾选 D1'], 'koine#3002': [several, '勾选 D1'] });
    // A component's carries no record, also beside the one that does.
    expect(list([one, { ...code, repo: 'casxi-lab/krepi', number: 12, branch: 'work' }], [...claimed, waits(K, 'krepi#12')])).toEqual({ 'koine#3001': ['勾选 D1'], 'krepi#12': undefined });
    expect(list([koine(1, 'fix/x')])).toEqual({ 'koine#1': ['没有对上任务，不知道'] });
  });
});

it('has the owner\'s first, then what is wrong, what can be merged, what has to wait, and the drafts; by repository and number', () => {
  const failed = checks({ failed: ['build'], failures: 1 });
  const pulls = [
    koine(9, 'a', { state: 'draft', checks: failed }), koine(10, 'b', { checks: checks({ running: 1 }) }), docsOf(7, 'b1', {}, 100), forTask(6, {}, 20), koine(8, 'e', { review: 'changes_requested' }),
    koine(7, 'f', { checks: failed }), forTask(5, { state: 'draft' }), { ...koine(1, 'g'), repo: 'casxi-lab/krepi' }, { ...koine(3, 'h'), repo: 'casxi-lab/kalyx' },
  ];
  const repos = ['koine', 'kalyx'].map(r => ({ repo: `casxi-lab/${r}`, checks: true }));
  expect(read({ pulls, repos }).rows.map(w => w.label)).toEqual(['koine#2005', 'koine#7', 'koine#8', 'koine#20', 'koine#100', 'kalyx#3', 'koine#10', 'krepi#1', 'koine#9']);
});

it('has of a fork\'s pull request its number and its checks in numbers, and no task', () => {
  const counts = { total: 9, running: 0, failed: 0, cancelled: 0 };
  const forks: GithubTopic['forks'] = [
    { repo: 'casxi-lab/koine', number: 1900, state: 'open', checks: { ...counts, failed: 2, running: 1 } }, { repo: 'casxi-lab/koine', number: 1901, state: 'draft', checks: { ...counts, running: 4 } },
    { repo: 'casxi-lab/koine', number: 1902, state: 'open', checks: counts }, { repo: 'casxi-lab/krepi', number: 13, state: 'open', checks: counts },
  ];
  const got = read({ pulls: [], forks, moreForks: 2 }, [waits(T(2), 'koine#1900')]);
  expect(got.rows).toEqual([]);
  expect(got.moreForks).toBe(2);
  expect(got.forks[0]).toEqual({ label: 'koine#1900', href: 'https://github.com/casxi-lab/koine/pull/1900', repo: 'casxi-build', project: 'koine', draft: false, ci: { state: 'failed', text: 'CI 没过 2 项' } });
  expect(got.forks.map(f => [f.label, f.project, f.draft, f.ci.text]).slice(1)).toEqual([
    ['koine#1901', 'koine', true, 'CI 在跑 5/9'], ['koine#1902', 'koine', false, 'CI 通过'], ['krepi#13', 'krepi', false, 'CI 读不到'],
  ]);
  expect(read({}).forks).toEqual([]); // an older server's topic has no such key
});

it('says why there is nothing, which is not that no pull request is open; without the ledger nothing of it is told', () => {
  const missing = (o: Partial<BoardLive>) => openPulls(atlas, taskLive(o)).missing;
  expect(missing({ topics: {} })).toBe('PR 与 CI 还没有接上');
  expect(missing({ topics: { github: { state: 'empty' } } })).toBe('PR 与 CI 还没有接上');
  expect(missing({ topics: { github: { state: 'unusable' } } })).toBe('PR 与 CI 现在读不到');
  expect(missing({ topics: {}, phase: 'retrying' })).toBe('PR 与 CI 现在读不到');
  expect(read({ pulls: [] })).toMatchObject({ rows: [], forks: [] });
  expect(read({ pulls: [] }).missing).toBeUndefined();
  const alone = read({ pulls: [forTask(0)] }, [], { projection: null, spec: null, recent: null });
  expect(alone.rows[0]).toMatchObject({ title: 'koine/0.4-x00-t00-b2', review: [{ text: '读不到台账' }], merge: { can: false, text: '检查过了，审查读不到' }, effects: { note: '读不到台账', list: [] } });
  expect(alone.unseen).toBe('还没有读到台账，任务、审查与“合并后生效”都看不到');
});

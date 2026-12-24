// The open pull requests of /prs (src/board/pulls.ts; koine/0.4/A01/T01 D5), on the samples of tests/fixtures/board/: whose a
// pull request is and its name, its checks one by one, where its review is, whether it can be merged (never where something
// cannot be read), whether it waits for the owner, which one carries the claims that wait for a merge, the order, those of
// forks, and what is said when a source is missing.

import { describe, expect, it } from 'vitest';
import type { Checks, GithubTopic, TopicPull } from '../../src/board/github.ts';
import { openPulls, type OpenPulls, type PullRow } from '../../src/board/pulls.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { event, github } from '../fixtures/board/sample.ts';
import { T, taskCore, taskLive } from '../fixtures/board/task-sample.ts';

const atlas = buildAtlas(taskCore);
const checks = (o: Partial<Checks> = {}): Checks => ({ total: 9, running: 0, failed: [], failures: 0, cancelled: 0, ...o });
const koine = (number: number, branch: string, o: Partial<TopicPull> = {}): TopicPull => ({ repo: 'casxi-lab/koine', number, state: 'open', branch, checks: checks(), ...o });
/** A pull request on the branch of the n-th task of the sample's X00. */
const forTask = (n: number, o: Partial<TopicPull> = {}, number = 2000 + n) => koine(number, `koine/0.4-x00-t${String(n).padStart(2, '0')}-b1`, o);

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

describe('the cells', () => {
  it('has the checks one by one as the server orders them, and how many more there are', () => {
    const runs: TopicPull['runs'] = [['vitest', 'failed'], ['build', 'passed']];
    expect(row(forTask(0, { runs, more: 3 }))).toMatchObject({ runs, more: 3 });
    expect(row(forTask(0))).toMatchObject({ runs: [], more: 0 });
  });

  it('says where the review of the batch is, with its round and its event', () => {
    const said = (n: number) => row(forTask(n)).review.map(c => c.text).join();
    expect([1, 2, 0, 3, 4, 5, 6, 7].map(said)).toEqual([
      '还没有审查', '还没有审查', '第 2 轮审查', '改正中（第 1 轮）', '核对中（第 1 轮）', '审查过了（第 1 轮）', '审查过了（第 1 轮）', '审查过了（第 1 轮）',
    ]);
    const live = taskLive();
    const last = live.recent!.events.findLast(e => e.subject === T(0) && e.type === 'batch.phase')!;
    expect(row(forTask(0)).review).toEqual([{ text: '第 2 轮审查', from: { ledger: { seq: last.seq } } }]);
    // No batch going on, paused, or no task: nothing in the ledger is about its review.
    for (const p of [forTask(14), forTask(9), forTask(12), koine(1, 'fix/x')]) expect(row(p).review).toEqual([{ text: '台账里没有它的审查' }]);
  });

  it('adds what a review on GitHub says', () => {
    expect(row(forTask(5, { review: 'approved' })).review.map(c => [c.text, c.from === 'GitHub'])).toEqual([['审查过了（第 1 轮）', false], ['GitHub 上已批准', true]]);
    expect(row(koine(1, 'fix/x', { review: 'changes_requested' })).review).toEqual([{ text: 'GitHub 上有人要求改动', from: 'GitHub' }]);
  });

  it('can be merged when it is no draft, its checks passed, nobody asks for changes and the review of its batch is over, and else says why not', () => {
    const merge = (o: Partial<TopicPull>) => {
      const { can, text } = row(koine(1, 'fix/x', o)).merge;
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
    // The batch of its task has to be through its review too, whatever GitHub says; with none going on there is nothing to wait for.
    const of = (n: number, o?: Partial<TopicPull>) => row(forTask(n, o)).merge;
    for (const n of [1, 2, 0, 3, 4]) expect(of(n, { review: 'approved' })).toMatchObject({ can: false, text: '检查过了，这一批的审查还没过' });
    for (const n of [5, 6, 7, 14]) expect(of(n)).toMatchObject({ can: true, text: '可以合并' });
    // GitHub gives no checks of krepi, and of a repository the topic does not name nothing is known.
    for (const repo of ['casxi-lab/krepi', 'casxi-lab/new']) expect(merge({ repo })).toEqual([false, 'CI 读不到']);
  });

  it('waits for the owner to approve, to answer a question that names its task, or to decide', () => {
    const you = (p: TopicPull, ...events: EventDraft[]) => row(p, events).you;
    const live = taskLive();
    const seq = (type: string, subject: string) => live.recent!.events.findLast(e => e.type === type && e.subject === subject)!.seq;
    expect(you(forTask(5))).toEqual({ text: '在等你批准', from: { ledger: { seq: seq('batch.phase', T(5)) } } });
    expect(you(koine(1, 'docs/krepi-0.1-f00-t01-start'))).toEqual({ text: '在等你决定', from: { ledger: { seq: seq('wait.set', 'krepi/0.1/F00/T01') } } });
    const question = { ...event('decision.open', 'OD-D90', { question: '用哪一种？', options: ['甲', '乙'], tasks: [T(2)], criteria: [], asked_by: 'koine' }), project: 'koine' };
    expect(you(forTask(2), question)).toEqual({ text: '在等你回答 OD-D90', from: { ledger: { seq: live.projection!.seq + 1 } } });
    expect(you(forTask(2), question, { ...event('decision.answer', 'OD-D90', {}), project: 'koine' })).toBeUndefined();
    for (const n of [0, 6, 13]) expect(you(forTask(n)), T(n)).toBeUndefined();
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
    koine(9, 'a', { state: 'draft', checks: failed }), koine(10, 'b', { checks: checks({ running: 1 }) }), koine(100, 'c'), koine(20, 'd'), koine(8, 'e', { review: 'changes_requested' }),
    koine(7, 'f', { checks: failed }), forTask(5, { state: 'draft' }), { ...koine(1, 'g'), repo: 'casxi-lab/krepi' }, { ...koine(3, 'h'), repo: 'casxi-lab/kalyx' },
  ];
  const repos = ['koine', 'kalyx'].map(r => ({ repo: `casxi-lab/${r}`, checks: true }));
  expect(read({ pulls, repos }).rows.map(w => w.label)).toEqual(['koine#2005', 'koine#7', 'koine#8', 'kalyx#3', 'koine#20', 'koine#100', 'koine#10', 'krepi#1', 'koine#9']);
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
  expect(alone.rows[0]).toMatchObject({ title: 'koine/0.4-x00-t00-b1', review: [{ text: '读不到台账' }], merge: { can: false, text: '检查过了，审查读不到' }, effects: { note: '读不到台账', list: [] } });
  expect(alone.unseen).toBe('还没有读到台账，任务、审查与“合并后生效”都看不到');
});

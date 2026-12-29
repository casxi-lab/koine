// The overview's board (src/board/board.ts, live-atlas.ts; koine/0.4/A01/T00 D1, D2) on the sample of
// tests/fixtures/board/sample.ts: each class of 待你决定 with its words, group, order and source, one card for one thing; the
// columns of a row, whom it waits for by each rule; the pull requests that belong to no row; the figures laid over the
// bundle. Alerts are in board-alerts.test.ts.

import { describe, expect, it } from 'vitest';
import { validateEvent } from '../../shared/ledger/validate.ts';
import { ASK_KINDS, askGroup, board, type Ask, type Row } from '../../src/board/board.ts';
import { checksText, ciOf, linesText, passedOf, SQUARES, squaresOf, type Checks } from '../../src/board/github.ts';
import { liveAtlas } from '../../src/board/live-atlas.ts';
import type { SessionReading, SessionsTopic } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { confirm, core, event, github, live, MAIN, open, phase, spec, started, stored, drafts, timeAt } from '../fixtures/board/sample.ts';
import { published, session, topic } from '../fixtures/sessions/sample.ts';

const atlas = buildAtlas(core);
const K = 'krepi/0.1/F00', A = 'koine/0.4/A00', B = 'koine/0.4/A01';

const asks = (l: BoardLive) => board(atlas, l).asks;
const cards = (l: BoardLive, id: string) => asks(l).filter(a => a.id === id).map(a => a.word);
const row = (l: BoardLive, id: string): Row => {
  const found = [...board(atlas, l).projects.values()].flatMap(p => p.rows ?? []).filter(r => r.task === id);
  expect(found, id).toHaveLength(1);
  return found[0];
};
/** The row of a task after the sample and these events. */
const after = (id: string, ...more: EventDraft[]) => row(live({}, more), id);

it('the events of the sample have the form the server takes', () => {
  expect(stored(drafts).flatMap(e => validateEvent(spec, e, true) ?? [])).toEqual([]);
});

describe('待你决定', () => {
  const all = asks(live());
  const brief = (a: Ask) => [a.word, a.project, a.id, a.title, a.batch, a.source.ledger?.seq ?? a.source.src?.path];

  const groups = (l: BoardLive) => [1, 2, 3, 4].map(g => asks(l).filter(a => askGroup(a) === g));

  it('has each class, in four groups, with its words, its title and the event or the page it is from', () => {
    const [holding, passing, beginning, waiting] = groups(live()).map(cs => cs.map(brief));
    // What holds up work in progress: the longest first, whatever its class; without an event last.
    expect(holding).toEqual([
      ['要你回答', 'krepi', `${K}/T01`, '首测的板子', undefined, 9],
      ['要你回答', 'krepi', 'OD-K01', '启动时先开哪几个核？', undefined, 35],
      ['等你批准合并', 'krepi', `${K}/T02`, '启动流程', 1, 36],
      ['停下了，等你处置', 'krepi', `${K}/T03`, '串口输出', 1, 38],
      ['等你批准合并', 'krepi', `${K}/T04`, '页表', 1, 39],
      ['要你回答', 'kosmo', 'OD-U01', '窗口的标题栏多高？', undefined, 'progress/projects/kosmo-0.1.md'],
    ]);
    expect(passing).toEqual([
      ['可以过阶段门', 'kalyx', 'kalyx@0.3', 'kalyx 0.3 的任务都关闭了', undefined, 34],
      ['可以关闭', 'koine', `${A}/T01`, '导出的门', undefined, 17],
    ]);
    // No task in progress waits for it.
    expect(waiting).toEqual([['要你回答（不急）', 'krepi', 'OD-K02', '页的大小用多少？', undefined, 37]]);
    expect(beginning).toEqual([
      ['可以开第 2 批', 'koine', `${A}/T02`, '入站的行', 2, 19],
      ['可以开工', 'koine', 'koine/0.4/G00/T00', '处置夹具的发现', undefined, 'plans/koine-0.4.md'],
      ['可以开工', 'koine', `${B}/T00`, '总览的看板', undefined, 7],
    ]);
    expect(all.map(brief)).toEqual([...holding, ...passing, ...beginning, ...waiting]);
    expect(new Set(all.map(a => a.kind))).toEqual(new Set(ASK_KINDS));
  });

  it('puts many old questions after everything else', () => {
    // They name a task that has not begun.
    const old = [3, 4, 5, 6, 7, 8].map(n => event('decision.open', `OD-K0${n}`, { question: `旧问题 ${n}`, options: ['甲'], tasks: [`${B}/T03`], criteria: [], asked_by: 'krepi-1' }));
    const [holding, passing, beginning, waiting] = groups(live({}, old));
    expect(waiting.map(a => a.id)).toEqual(['OD-K02', 'OD-K03', 'OD-K04', 'OD-K05', 'OD-K06', 'OD-K07', 'OD-K08']);
    expect(holding.map(brief)).toEqual(groups(live())[0].map(brief));
    expect(asks(live({}, old))).toEqual([...holding, ...passing, ...beginning, ...waiting]);
  });

  it('counts a question as holding up only a task that has a row', () => {
    const word = (l: BoardLive, id: string, of = atlas) => board(of, l).asks.find(a => a.id === id)!.word;
    // One that has not begun, whether the wait names the decision or not.
    const wait = (on: string) => event('wait.set', `${B}/T03`, { reason: 'owner-decision', criteria: [], on, until: '回答' });
    expect(word(live({}, [wait('OD-K02')]), 'OD-K02')).toBe('要你回答（不急）');
    expect(word(live({}, [wait('时间线的样子')]), `${B}/T03`)).toBe('要你回答（不急）');
    // One cancelled after its start.
    const named = live({}, [event('decision.open', 'OD-D09', { question: '推进卡放哪里？', options: ['甲'], tasks: [`${B}/T01`], criteria: [], asked_by: 'koine-1' })]);
    const cancelled = buildAtlas({ ...core, entities: core.entities.map(e => (e.id === `${B}/T01` ? { ...e, work: 'CANCELLED' } as typeof e : e)) });
    expect([word(named, 'OD-D09'), word(named, 'OD-D09', cancelled)]).toEqual(['要你回答', '要你回答（不急）']);
  });

  it('says when each came up, where an event says it', () => {
    for (const a of all) expect(a.at).toBe(a.source.ledger ? timeAt(a.source.ledger.seq) : a.id === 'OD-U01' ? '2026-12-22T08:00:00-08:00' : undefined);
    // Without the last events there is no time and no guess of one; the source is the last event of the subject. Nor is
    // it known whether a close is claimed already.
    const bare = asks(live({ recent: null }));
    expect(bare.map(a => a.word)).toEqual(all.map(a => a.word).filter(w => w !== '可以关闭'));
    expect(row(live({ recent: null }), `${A}/T01`)).toMatchObject({ phase: '等数据更新', you: false, waits: '会话' });
    expect(bare.filter(a => a.at !== undefined).map(a => a.id)).toEqual(['OD-U01']);
    expect(bare.find(a => a.id === `${K}/T03`)!.source).toEqual({ ledger: { seq: 38 } });
  });

  it('takes the more exact event for the source, not the last one of the task', () => {
    const l = live({}, [event('notice.send', `${K}/T04`, { to: ['kalyx'], about: 'koine#1844', kind: 'pre-merge' })]);
    expect(l.projection!.groups.main.tasks[`${K}/T04`].seq).toBe(42);
    expect(asks(l).find(a => a.id === `${K}/T04`)!.source).toEqual({ ledger: { seq: 39 } });
  });

  it('shows one card for one thing', () => {
    // OD-K01 names a task whose merge waits for the owner as well: two things, for the question may be another one.
    expect([...cards(live(), `${K}/T02`), ...cards(live(), 'OD-K01')]).toEqual(['等你批准合并', '要你回答']);
    // A stopped task that a decision names has the question alone, and so has a wait whose `on` is an open decision,
    // which then holds up that task without naming it.
    const named = event('decision.open', 'OD-K03', { question: '停下的怎么办？', options: ['续做'], tasks: [`${K}/T03`], criteria: [], asked_by: 'krepi-1' });
    expect(cards(live({}, [named]), `${K}/T03`)).toEqual([]);
    const waits = event('wait.set', `${K}/T01`, { reason: 'owner-decision', criteria: [], on: 'OD-K02', until: '回答' });
    expect(cards(live({}, [waits]), `${K}/T01`)).toEqual([]);
    expect([...cards(live(), 'OD-K02'), ...cards(live({}, [waits]), 'OD-K02')]).toEqual(['要你回答（不急）', '要你回答']);
    // Stopped while its merge waits: stopped alone.
    const stopped = event('task.stop', `${K}/T04`, { rule: 1, record: 'progress/history/krepi/2026-12-24-stop.md', until: '负责人决定' });
    expect(cards(live({}, [stopped]), `${K}/T04`)).toEqual(['停下了，等你处置']);
  });

  it('is the owner\'s where it holds up work: no batch to open, no task to begin or to close, no question that can wait', () => {
    expect(all.filter(a => askGroup(a) === 1)).toHaveLength(6);
    expect([...new Set(all.slice(0, 6).map(a => a.kind))].sort()).toEqual(['answer', 'approve', 'stopped']);
    expect(all.length).toBeGreaterThan(6);
  });

  it('has the pull requests of a merge that waits for approval, with their checks, or says why there are none', () => {
    const merging = (l: BoardLive) => asks(l).filter(a => a.kind === 'approve').map(a => [a.id, a.pulls?.map(p => [p.label, p.ci.text]), a.noPulls]);
    expect(merging(live())).toEqual([[`${K}/T02`, [], '没找到对应的 PR'], [`${K}/T04`, [['koine#1844', 'CI 通过']], '没找到对应的 PR']]);
    expect(merging(live({ topics: {} })).map(m => m.slice(1))).toEqual([[[], 'PR 与 CI 还没有接上'], [[], 'PR 与 CI 还没有接上']]);
    expect(all.filter(a => a.kind !== 'approve' && (a.pulls || a.noPulls))).toEqual([]);
  });

  it('has of a decision the tasks in progress that wait for it, whether it names them or they name it', () => {
    const of = (l: BoardLive, id: string) => asks(l).find(a => a.id === id)!.tasks;
    // OD-U01 names two, of which one has begun.
    expect([of(live(), 'OD-K01'), of(live(), 'OD-U01'), of(live(), 'OD-K02')]).toEqual([[`${K}/T02`], ['kosmo/0.1/F00/T00'], undefined]);
    const waits = event('wait.set', `${K}/T01`, { reason: 'owner-decision', criteria: [], on: 'OD-K02', until: '回答' });
    expect(of(live({}, [waits]), 'OD-K02')).toEqual([`${K}/T01`]);
  });

  it('says what a wait for the owner is on, and how many tasks a decision names', () => {
    expect(all.find(a => a.id === `${K}/T01`)!.note).toBe('等板子的型号，直到负责人回答');
    expect(all.find(a => a.id === 'OD-U01')!.note).toBe('涉及 2 个任务');
    expect(all.find(a => a.id === 'OD-K01')!.note).toBeUndefined();
  });

  it('a decision neither the bundle nor the last events tell of has its number alone', () => {
    expect(asks(live({ recent: null })).find(a => a.id === 'OD-K02')!.title).toBe('OD-K02');
  });

  it('an answered decision, a closing record that waits for its merge and a pause of the owner\'s ask for nothing', () => {
    const answer = event('decision.answer', 'OD-K02', { answer: '16 KB', answered_by: '负责人', file: 'a.json', sha256: 'a'.repeat(64) });
    expect(cards(live({}, [answer]), 'OD-K02')).toEqual([]);
    const closing = event('claim.propose', `${A}/T01`, { claim: 'close', record: 'progress/history/koine/2026-12-24-close.md', values: {} });
    expect(cards(live({}, [closing]), `${A}/T01`)).toEqual([]);
    expect(after(`${A}/T01`, closing)).toMatchObject({ phase: '等关闭生效', you: false });
    const pause = event('task.pause', `${A}/T02`, { decision: 'OD-D02', record: 'progress/history/koine/2026-12-24-pause.md' });
    expect(cards(live({}, [pause]), `${A}/T02`)).toEqual([]);
  });

  it('without a projection has the open decisions of the bundle, of every project', () => {
    const off = board(atlas, { phase: 'off', heard: null, projection: null, spec: null, recent: null, topics: {} });
    expect(off.asks.map(a => [a.word, a.id, a.source.src?.sha])).toEqual([['要你回答', 'OD-U01', MAIN], ['要你回答（不急）', 'OD-K01', MAIN]]);
    expect(off.projects.size).toBe(0);
  });
});

describe('a row', () => {
  it('is there for each task started and not closed, the owner\'s first, then those with failed checks, then the queue\'s order', () => {
    const { projects } = board(atlas, live());
    const ids = (p: string) => projects.get(p)!.rows!.map(r => r.task);
    expect(ids('krepi')).toEqual([`${K}/T01`, `${K}/T02`, `${K}/T03`, `${K}/T04`]);
    // None waits for the owner; the checks of the first failed.
    expect(ids('koine')).toEqual([`${B}/T02`, `${A}/T01`, `${A}/T02`, `${B}/T01`, `${B}/T04`]);
    expect(ids('kalyx')).toEqual(['kalyx/0.2/F03/T01']); // of an earlier stage
    expect(projects.get('kosmo')!.rows).toBeNull(); // not switched
  });

  it('is there for a task with a single record from its first batch on, though its start stays pending', () => {
    const id = `${B}/T04`;
    expect(live().projection!.groups.main.tasks[id]).toMatchObject({ start: 'pending', work: 'PLANNED' });
    expect(row(live(), id)).toMatchObject({ batch: 1, phase: '开了批', you: false, waits: '会话' });
    expect(after(id, phase(id, 1, 'review', 1))).toMatchObject({ phase: '第 1 轮审查', you: false, waits: '审查代理' });
    expect(cards(live({}, [phase(id, 1, 'review', 1)]), id)).toEqual([]);
    expect(after(id, phase(id, 1, 'awaiting-owner'))).toMatchObject({ phase: '等你批准', you: true, waits: '你' });
    expect(cards(live({}, [phase(id, 1, 'awaiting-owner')]), id)).toEqual(['等你批准合并']);
    // Proposed alone, it has not begun.
    const proposed = event('claim.propose', `${B}/T00`, { claim: 'start', record: 'progress/history/koine/2026-12-24-start.md', values: {} });
    expect(board(atlas, live({}, [proposed])).projects.get('koine')!.rows!.map(r => r.task)).not.toContain(`${B}/T00`);
  });

  it('is not there for a task cancelled after its start', () => {
    const plan = buildAtlas({ ...core, entities: core.entities.map(e => (e.id === `${B}/T01` ? { ...e, work: 'CANCELLED' } as typeof e : e)) });
    const { rows, rest } = board(plan, live()).projects.get('koine')!;
    expect(rows!.map(r => r.task)).toEqual([`${B}/T02`, `${A}/T01`, `${A}/T02`, `${B}/T04`]);
    expect(rest.map(l => l.label)).toContain('koine#1843');
  });

  it('has its number without the project, and with the stage where that is not the one the project is at', () => {
    expect([`${B}/T01`, 'kalyx/0.2/F03/T01'].map(id => row(live(), id).number)).toEqual(['A01/T01', '0.2/F03/T01']);
  });

  it('has the batch the task is at of those its records plan; without a plan the batch alone', () => {
    const batch = (id: string) => [row(live(), id).batch, row(live(), id).batches];
    expect(batch(`${B}/T01`)).toEqual([2, 2]);
    expect(batch(`${A}/T02`)).toEqual([1, 3]);
    expect(batch(`${K}/T04`)).toEqual([1, undefined]);
    expect(batch(`${K}/T01`)).toEqual([undefined, undefined]);
  });

  it('has the phase of the batch in flight', () => {
    const at = (name: string, round?: number) => after(`${B}/T01`, phase(`${B}/T01`, 2, name, round)).phase;
    expect(row(live(), `${B}/T01`).phase).toBe('第 2 轮审查');
    expect(after(`${B}/T00`, started(`${B}/T00`), open(`${B}/T00`, 1)).phase).toBe('开了批');
    expect(['implementing', 'fixing', 'verifying', 'awaiting-owner', 'ready', 'recording'].map(p => at(p)))
      .toEqual(['实现中', '改正中', '核对中', '等你批准', '可以合并', '写记录']);
  });

  it('without a batch in flight has the next step', () => {
    expect([`${A}/T01`, `${A}/T02`, `${K}/T03`].map(id => row(live(), id).phase)).toEqual(['可以关闭', '可以开第 2 批', '停下了']);
    const waits = event('wait.set', `${A}/T02`, { reason: 'prerequisite', criteria: [], on: `${B}/T01`, until: '关闭' });
    expect(after(`${A}/T02`, waits)).toMatchObject({ phase: '等前提', you: false, waits: 'A01/T01', on: `${B}/T01` });
    // Several: the first, and how many.
    const more = event('wait.set', `${A}/T02`, { reason: 'prerequisite', criteria: [], on: `${B}/T01#D1、${K}/T01`, until: '关闭' });
    expect(after(`${A}/T02`, more)).toMatchObject({ waits: 'A01/T01#D1 等 2 项', on: `${B}/T01#D1、${K}/T01` });
    // Stopped or paused in a batch: not the phase it was in.
    expect(after(`${B}/T01`, event('task.pause', `${B}/T01`, { decision: 'OD-D02', record: 'progress/history/koine/2026-12-24-pause.md' }))).toMatchObject({ phase: '已暂停', waits: '你' });
    // Its start record has merged since the bundle was made.
    expect(after(`${B}/T00`, started(`${B}/T00`)).phase).toBe('等数据更新');
  });

  it('waits for the owner by each of the rules', () => {
    const you = (r: Row) => [r.you, r.waits];
    expect(you(row(live(), `${K}/T02`))).toEqual([true, '你回答 OD-K01']); // an open decision
    expect(you(row(live(), `${K}/T01`))).toEqual([true, '你']); // owner-decision
    expect(you(row(live(), `${K}/T03`))).toEqual([true, '你']);
    expect(you(row(live(), `${K}/T04`))).toEqual([true, '你']); // the phase awaiting-owner
    expect(you(after(`${B}/T01`, event('task.pause', `${B}/T01`, { decision: 'OD-D02', record: 'progress/history/koine/2026-12-24-pause.md' })))).toEqual([true, '你']); // owner-pause
  });

  it('waits for the project\'s session where a batch can be opened or the task closed, though each has its card (DD-575)', () => {
    expect([`${A}/T01`, `${A}/T02`].map(id => { const { you, waits, phase: at } = row(live(), id); return [at, you, waits]; }))
      .toEqual([['可以关闭', false, '项目会话'], ['可以开第 2 批', false, '项目会话']]);
    expect([`${A}/T01`, `${A}/T02`].map(id => cards(live(), id))).toEqual([['可以关闭'], ['可以开第 2 批']]);
    // The next step is to open a batch as well, but the wait is for the owner.
    expect(row(live(), `${K}/T01`)).toMatchObject({ phase: '可以开第 1 批', you: true, waits: '你' });
  });

  it('else for what its wait is on, else by its phase', () => {
    const waits = (r: Row) => [r.you, r.waits];
    expect(waits(row(live(), `${B}/T02`))).toEqual([false, 'koine#1842']);
    expect(waits(row(live(), `${B}/T01`))).toEqual([false, '审查代理']);
    expect(waits(row(live(), 'kalyx/0.2/F03/T01'))).toEqual([false, '核对代理']);
    expect(waits(after(`${B}/T01`, phase(`${B}/T01`, 2, 'ready')))).toEqual([false, '合并']);
    expect(waits(after(`${B}/T01`, phase(`${B}/T01`, 2, 'fixing')))).toEqual([false, '会话']);
    // Agents that have answered are waited for no longer, though the session has not written the next phase.
    const edge = (name: string, edge: string) => event('batch.phase', `${B}/T01`, { batch: 2, phase: name, round: 2, edge });
    expect(waits(after(`${B}/T01`, edge('review', 'out')))).toEqual([false, '审查代理']);
    for (const name of ['review', 'verifying']) expect(waits(after(`${B}/T01`, edge(name, 'back')))).toEqual([false, '会话']);
  });

  it('has the pull request its wait names or its branch does, with the words for the checks', () => {
    const pulls = (id: string) => row(live(), id).pulls.map(p => [p.label, p.ci.text, p.href]);
    expect(pulls(`${B}/T02`)).toEqual([['koine#1842', 'CI 没过：build 等 2 项', 'https://github.com/casxi-lab/koine/pull/1842']]);
    expect(pulls(`${B}/T01`)).toEqual([['koine#1843', 'CI 在跑 7/9', 'https://github.com/casxi-lab/koine/pull/1843']]);
    expect(pulls(`${K}/T04`)).toEqual([['koine#1844', 'CI 通过', 'https://github.com/casxi-lab/koine/pull/1844']]);
    // Not that none is open: one may be, with a branch that does not say the task.
    expect(row(live(), `${A}/T01`)).toMatchObject({ pulls: [], noPulls: '没找到对应的 PR', unread: false });
  });

  it('those of no row stand by the project their branch or repository names', () => {
    const { projects } = board(atlas, live());
    const rest = (p: string) => projects.get(p)!.rest.map(l => [l.label, l.draft, l.ci.text]);
    expect(rest('kosmo')).toEqual([['koine#1848', false, 'CI 通过']]); // not switched
    expect(rest('koine')).toEqual([['koine#1846', true, 'CI 没过：build']]);
    expect(rest('kalyx')).toEqual([['koine#1845', false, '检查还没开始']]);
    expect(rest('krepi')).toEqual([['koine#1847', false, 'CI 通过'], ['krepi#12', false, 'CI 读不到']]);
    // One of a task that is closed by now has no row either.
    const closed = live({}, [confirm(`${B}/T01`, 'checked', { criteria_checked: ['D1', 'D2'] }), confirm(`${B}/T01`, 'close', { result: 'PASS' })]);
    expect(board(atlas, closed).projects.get('koine')!.rest.map(l => l.label)).toEqual(['koine#1843', 'koine#1846']);
  });

  it('never reads missing checks as passed', () => {
    for (const [value, words] of [[undefined, 'PR 与 CI 还没有接上'], [{ state: 'empty' }, 'PR 与 CI 还没有接上'], [{ state: 'unusable' }, 'PR 与 CI 现在读不到']] as const) {
      const l = live({ topics: { github: value } });
      expect(row(l, `${B}/T02`)).toMatchObject({ pulls: [], noPulls: words, unread: true });
      expect([...board(atlas, l).projects.values()].flatMap(p => p.rest)).toEqual([]);
    }
    const none = { total: 0, running: 0, failed: [], failures: 0, cancelled: 0 };
    expect(ciOf({ ...none, total: 9 }, true)).toEqual({ state: 'passed', text: 'CI 通过' });
    expect(ciOf({ ...none, total: 9 }, false).state).toBe('unknown');
    expect(ciOf(none, true)).toEqual({ state: 'unknown', text: '检查还没开始' });
    expect(ciOf({ ...none, total: 3, cancelled: 1 }, true)).toEqual({ state: 'unknown', text: 'CI 没跑完：取消了 1 项' });
  });
});

describe('the pull requests that the sessions opened (DD-608)', () => {
  /** krepi#189: of another repository than koine, its branch does not say the task, and no wait names it. */
  const component = { repo: 'casxi-lab/krepi', number: 189, state: 'open' as const, branch: 'feat/system-call-table', checks: { total: 0, running: 0, failed: [], failures: 0, cancelled: 0 } };
  const with189 = { ...github, pulls: [...github.pulls, component] };
  const read = (sessions?: SessionsTopic, more: EventDraft[] = []) => live({ topics: { github: with189, ...(sessions ? { sessions } : {}) } }, more);
  const opened = (...sessions: SessionReading[]): SessionsTopic => ({ ...topic, sessions });
  const labels = (l: BoardLive, id: string) => row(l, id).pulls.map(p => p.label);
  const rest = (l: BoardLive, project: string) => board(atlas, l).projects.get(project)!.rest.map(p => p.label);

  it('are those of the task the session\'s title says, and of no other row', () => {
    const before = read(), l = read(opened(session('Krepi 0.1 F00/T02', { pulls: ['krepi#189'] })));
    expect([labels(before, `${K}/T02`), rest(before, 'krepi')]).toEqual([[], ['koine#1847', 'krepi#12', 'krepi#189']]);
    expect([labels(l, `${K}/T02`), rest(l, 'krepi')]).toEqual([['krepi#189'], ['koine#1847', 'krepi#12']]);
    expect(row(l, `${K}/T02`).pulls[0]).toMatchObject({ href: 'https://github.com/casxi-lab/krepi/pull/189', ci: { text: 'CI 读不到' } });
    // Whatever words follow the number: the session that writes the proofs of a task works on it.
    expect(labels(read(opened(session('krepi 0.1 f00/t02 证明', { pulls: ['krepi#189'] }))), `${K}/T02`)).toEqual(['krepi#189']);
    // What the Mac said last holds while it is silent: who opened a pull request does not change.
    expect(labels(read({ ...topic, state: 'silent', last: '2026-12-24T11:00:00Z', sessions: [session('Krepi 0.1 F00/T02', { pulls: ['krepi#189'] })] }), `${K}/T02`)).toEqual(['krepi#189']);
  });

  it('are found in a report as the server takes it', () => {
    expect(labels(read(published(3)), `${K}/T02`)).toEqual(['koine#1844', 'krepi#189']);
  });

  it('are there once, whichever of the three say so', () => {
    const l = read(opened(
      session('Koine 0.4 A01/T02', { pulls: ['koine#1842'] }), // its wait names it
      session('Koine 0.4 A01/T01', { pulls: ['koine#1843', 'koine#1843'] }), // its branch does
      session('Krepi 0.1 F00/T02', { pulls: ['krepi#189'] }), session('Krepi 0.1 F00/T02 证明', { pulls: ['krepi#189'] }),
    ));
    expect([`${B}/T02`, `${B}/T01`, `${K}/T02`].map(id => labels(l, id))).toEqual([['koine#1842'], ['koine#1843'], ['krepi#189']]);
  });

  it('are with each task where the three say different ones', () => {
    const l = read(opened(session('Krepi 0.1 F00/T02', { pulls: ['koine#1842', 'koine#1843', 'krepi#189'] }), session('Krepi 0.1 F00/T04', { pulls: ['krepi#189'] })));
    expect(labels(l, `${K}/T02`)).toEqual(['koine#1842', 'koine#1843', 'krepi#189']);
    expect([`${B}/T02`, `${B}/T01`, `${K}/T04`].map(id => labels(l, id))).toEqual([['koine#1842'], ['koine#1843'], ['koine#1844', 'krepi#189']]);
  });

  it('are left where they were when the title says no task in hand, or nothing is known', () => {
    const said = (l: BoardLive) => [...board(atlas, l).projects.values()];
    const before = said(read()), pulls = ['krepi#189'];
    for (const name of ['Krepi 0.1', 'Krepi 0.1 证明', 'repository-90', 'Krepi 0.1 F09/T09', 'Ktema 0.1 F00/T02']) {
      expect(said(read(opened(session(name, { pulls })))), name).toEqual(before);
    }
    // One of a task that is closed by now has no row to stand in.
    expect(rest(read(opened(session('Krepi 0.1 F00/T00', { pulls }))), 'krepi')).toEqual(['koine#1847', 'krepi#12', 'krepi#189']);
    // One that is not open any more, or is of no repository the site hears of.
    expect(said(read(opened(session('Krepi 0.1 F00/T02', { pulls: ['krepi#188', 'kyto#189', 'koine#189'] }))))).toEqual(before);
    // Not known (null), from a collector that does not tell of them, with nothing heard from one, and from no such server.
    expect(said(read(opened(session('Krepi 0.1 F00/T02', { pulls: null }))))).toEqual(before);
    expect(said(read(opened(session('Krepi 0.1 F00/T02'))))).toEqual(before);
    expect(said(read({ state: 'unknown' }))).toEqual(before);
  });
});

describe('the squares of the checks', () => {
  const checks = (total: number, more: Partial<Checks> = {}): Checks => ({ total, running: 0, failed: [], failures: 0, cancelled: 0, ...more });
  const count = (c: Checks) => squaresOf(c).reduce<Record<string, number>>((n, k) => ({ ...n, [k]: (n[k] ?? 0) + 1 }), {});

  it('are one for each, and of many never more than there is room for', () => {
    expect(squaresOf(checks(4, { running: 1, failures: 1 }))).toEqual(['passed', 'passed', 'running', 'failed']);
    expect(squaresOf(checks(0))).toEqual([]);
    for (const total of [12, 13, 20, 25, 100]) for (const failures of [0, 1, 7, 12]) expect(squaresOf(checks(total, { failures })), `${total}, ${failures}`).toHaveLength(SQUARES);
    expect(count(checks(25, { failures: 12 }))).toEqual({ passed: 6, failed: 6 });
  });

  it('show each kind there is, and so one that failed among a hundred', () => {
    expect(count(checks(100, { failures: 1 }))).toEqual({ passed: 11, failed: 1 });
    expect(count(checks(40, { running: 1, cancelled: 1, failures: 1 }))).toEqual({ passed: 9, running: 1, cancelled: 1, failed: 1 });
  });

  it('are said in words with every number, and those that failed by name', () => {
    const c = checks(20, { running: 1, failures: 1, failed: ['vitest'] });
    expect([passedOf(c), checksText(c)]).toEqual([18, '20 项检查：18 项通过，1 项在跑，1 项没过：vitest']);
    expect(checksText(checks(9, { cancelled: 2, failures: 3, failed: ['build', 'vitest'] }))).toBe('9 项检查：4 项通过，2 项取消了，3 项没过：build、vitest 等');
  });
});

it('a pull request has its commit and how large it is where the server gives them', () => {
  const pulls = github.pulls.map(p => (p.number === 1844 ? { ...p, head: 'a1b2c3d4e', lines: [120, 8, 6] as [number, number, number] } : p));
  const line = (l: BoardLive) => row(l, `${K}/T04`).pulls[0];
  expect(line(live({ topics: { github: { ...github, pulls } } }))).toMatchObject({ head: 'a1b2c3d4e', lines: [120, 8, 6], checks: { total: 9 } });
  expect(linesText([120, 8, 6])).toBe('+120 −8，6 个文件');
  const none = line(live());
  expect(none).not.toHaveProperty('head');
  expect(none).not.toHaveProperty('lines');
  // Checks that GitHub does not give are not counted as none.
  expect(board(atlas, live()).projects.get('krepi')!.rest.find(l => l.label === 'krepi#12')).not.toHaveProperty('checks');
});

describe('the board', () => {
  it('is worked out again when an answer changes what it reads, and only then', () => {
    const l = live();
    const b = board(atlas, l);
    expect(board(atlas, { ...l, topics: { ...l.topics, status: 1 } })).toBe(b);
    expect(board(atlas, { ...l, topics: { github: { ...github, pulls: [] } } })).not.toBe(b);
    const c = board(atlas, l);
    expect(board(atlas, { ...l, topics: { ...l.topics, sessions: { state: 'unknown' } } })).not.toBe(c); // the sessions that ask are in its rows
    expect(board(atlas, live())).not.toBe(b);
  });
});

describe('the ledger\'s states over the bundle', () => {
  const at = liveAtlas(atlas, live());
  const counts = (id: string) => at.getAs(id, 'version')!.counts;

  it('are the tasks\' of the switched projects', () => {
    expect(at.getAs(`${B}/T00`, 'task')!.work).toBe('PLANNED');
    expect(at.getAs(`${K}/T03`, 'task')!.work).toBe('BLOCKED');
    expect(at.getAs('kalyx/0.3/V00/T00', 'task')).toMatchObject({ work: 'COMPLETE', result: 'PASS' });
    expect(at.getAs('kosmo/0.1/F00/T00', 'task')).toBe(atlas.getAs('kosmo/0.1/F00/T00', 'task'));
    expect(at.ofKind('task').find(t => t.id === `${K}/T03`)!.work).toBe('BLOCKED');
    expect(atlas.getAs(`${K}/T03`, 'task')!.work).toBe('IN PROGRESS'); // the bundle's own is as it was
  });

  it('and the counts of their versions and checkpoints, which agree with the rows, a single record\'s task with them', () => {
    expect(counts('krepi@0.1')).toEqual({ total: 5, complete: 1, inProgress: 3, blocked: 1, planned: 0 });
    expect(counts('kosmo@0.1')).toBe(atlas.getAs('kosmo@0.1', 'version')!.counts);
    expect(at.getAs('krepi@v0.1.0-dev.1', 'checkpoint')!.counts).toEqual({ total: 3, complete: 1, inProgress: 1, blocked: 1, planned: 0 });
    const { projects } = board(atlas, live());
    for (const [project, stage] of [['krepi', '0.1'], ['koine', '0.4'], ['kalyx', '0.2']] as const) {
      const c = counts(`${project}@${stage}`)!;
      expect(c.inProgress + c.blocked, project).toBe(projects.get(project)!.rows!.length);
    }
    expect(at.getAs(`${B}/T04`, 'task')!.work).toBe('IN PROGRESS');
  });

  it('and the milestones, whose state follows from their tasks\'', () => {
    const ms = (id: string, a = at) => { const { work, result, counts } = a.getAs(id, 'milestone')!; return [work, result, counts!.complete, counts!.total]; };
    expect(ms(K)).toEqual(['IN PROGRESS', 'NOT RUN', 1, 5]);
    expect(ms('kalyx/0.3/V00')).toEqual(['COMPLETE', 'PASS', 1, 1]);
    expect(ms('koine/0.4/G00')).toEqual(['PLANNED', 'NOT RUN', 0, 1]);
    expect(at.getAs('kosmo/0.1/F00', 'milestone')).toBe(atlas.getAs('kosmo/0.1/F00', 'milestone'));
    expect(at.ofKind('milestone').find(m => m.id === K)!.work).toBe('IN PROGRESS');
    const closed = (result: string) => liveAtlas(atlas, live({}, [confirm('koine/0.4/G00/T00', 'start'), confirm('koine/0.4/G00/T00', 'close', { result })]));
    expect(ms('koine/0.4/G00', closed('QUALIFIED'))).toEqual(['COMPLETE', 'QUALIFIED', 1, 1]);
    // One cancelled does not count.
    const plan = buildAtlas({ ...core, entities: core.entities.map(e => (e.id.startsWith(`${K}/T0`) && e.id !== `${K}/T00` ? { ...e, work: 'CANCELLED' } as typeof e : e)) });
    expect(ms(K, liveAtlas(plan, live()))).toEqual(['COMPLETE', 'PASS', 1, 1]);
  });

  it('without a projection it is the bundle itself', () => {
    expect(liveAtlas(atlas, { ...live(), projection: null })).toBe(atlas);
  });
});

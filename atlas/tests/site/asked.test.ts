// The questions that a task's session asks itself, as the site has them (koine/0.4/A02/T03, batch 1): in which order, who has asked, and how far an answer is. The numbers are
// those of progress/data/koine-0.4/a02-t03-cases.tsv and of its states.

import { describe, expect, it } from 'vitest';
import { askedOf } from '../../shared/ask.ts';
import type { Stage } from '../../shared/command/stages.ts';
import { questionAbout, rowSaid } from '../../src/board/command.ts';
import { askerOf } from '../../src/board/steps.ts';
import { todosOf, together } from '../../src/board/todo.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { core, event, live } from '../fixtures/board/sample.ts';

const atlas = buildAtlas(core), ONE = 'krepi/0.1/F00/T02', TWO = 'krepi/0.1/F00/T04', THREE = 'koine/0.4/A01/T00';
/** Asked by the session of the task itself, or by that of its project. */
const asks = (decision: string, task: string, own = true) => event('decision.open', decision, { ...askedOf({ question: `${decision}？`, options: [{ label: '甲' }, { label: '乙' }], multiple: false }, task), ...(!own && { asked_by: 'Krepi 0.1' }) });

describe('the questions that the sessions ask themselves', () => {
  it('A02/T03, case 3: those of a project stand together, and those of a task, the project first that has waited longest', () => {
    const of = (id: string, project?: string, ...tasks: string[]) => ({ id, project, tasks }), ids = (...list: ReturnType<typeof of>[]) => together(list, x => x).map(x => x.id);
    expect(ids(of('a', 'krepi', ONE), of('b', 'krepi', TWO), of('c', 'koine', THREE), of('d', 'krepi', ONE), of('e', 'krepi', TWO), of('f'), of('g', 'koine', THREE), of('h'))).toEqual(['a', 'd', 'b', 'e', 'c', 'g', 'f', 'h']);
    expect(ids()).toEqual([]);
  });

  it('A02/T03, case 3: on both pages, from the ledger', () => {
    const l = live({}, [asks('OD-K11', ONE), asks('OD-K12', TWO), asks('OD-D11', THREE), asks('OD-K13', ONE), asks('OD-K14', TWO)]), asked = ['OD-K11', 'OD-K12', 'OD-D11', 'OD-K13', 'OD-K14'];
    const todo = together(todosOf(atlas, l).mine, t => t).map(t => t.ref).filter(r => asked.includes(r)), commands = together(asked, id => questionAbout(atlas, l, id));
    expect(commands).toEqual(['OD-K11', 'OD-K13', 'OD-K12', 'OD-K14', 'OD-D11']);
    expect(todo.filter(r => r !== 'OD-D11')).toEqual(['OD-K11', 'OD-K13', 'OD-K12', 'OD-K14']);
  });

  it('A02/T03, row 19: says whose session has asked, and nothing of one that the project\'s has', () => {
    const task = { session: 'task', label: 'Krepi 0.1 F00/T02' }, l = live({}, [asks('OD-K11', ONE), asks('OD-K12', ONE, false)]), by = (session: object) => ({ ...l.recent!, events: l.recent!.events.map(e => (e.type === 'decision.open' ? { ...e, actor: session } : e)) });
    expect([askerOf(by(task), 'OD-K11'), askerOf(by(task), 'OD-K12'), askerOf(by({ session: 'project' }), 'OD-K11'), askerOf(by(task), 'OD-K99'), askerOf(null, 'OD-K11')]).toEqual([ONE, undefined, undefined, undefined, undefined]);
    expect(questionAbout(atlas, { ...l, recent: by(task) }, 'OD-K11')).toMatchObject({ project: 'krepi', tasks: [ONE], by: ONE });
  });

  it('A02/T03, row 20 and states 6 to 13: says how far an answer is, and of one without that what it said before', () => {
    const said = (stage?: Stage) => rowSaid({ digest: 'x', number: 'cmd-x', status: 'accepted', answer: 'koine-20270115T083012Z', ...(stage && { stage }) } as Parameters<typeof rowSaid>[0], { kind: 'answer' } as Parameters<typeof rowSaid>[1]);
    expect(said()).toMatchObject({ tone: 'good', word: '已进台账，回答号 koine-20270115T083012Z' });
    const words: [Stage, string][] = [
      [{ at: 'given' }, '台账记下了，正在交给会话'], [{ at: 'queued', reason: 'session-stopped' }, '等会话能收：它停着，重新打开了就送'], [{ at: 'queued', reason: 'launcher' }, '等会话能收：调度程序没有答话'],
      [{ at: 'queued', reason: 'not-opened', detail: 'volume' }, '等会话能收：会话没有开成，存储盘没有挂上'], [{ at: 'queued', reason: 'newer' }, '等会话能收：newer'], [{ at: 'delivered' }, '送到会话了，还没有回执'],
      [{ at: 'delivered', detail: 'merged' }, '送进去了；它正在做的这一轮做完以后才会照做'], [{ at: 'queued', reason: 'session-stopped', detail: 'still-running' }, '等会话能收：签过“停止”，它没有停下来；给它签“重启”或发一条消息，就送'],
      [{ at: 'queued', reason: 'session-stopped', detail: 'newer' }, '等会话能收：它停着，重新打开了就送'], [{ at: 'queued', reason: 'no-turn' }, '等会话能收：四次都夹在别的回合里，没有轮到它；给会话签“重启”，重启好了就再送'],
      [{ at: 'queued', reason: 'old-channel' }, '等会话能收：它里面送消息的程序是旧的一版；给会话签“重启”，重启好了就送'],
      [{ at: 'merged', reason: 'key-revoked' }, '夹在别的回合里送进去过，可能没有照做；不会再送：通行密钥已吊销'], [{ at: 'merged', reason: 'not-opened', detail: 'record' }, '夹在别的回合里送进去过，可能没有照做；不会再送：会话没有开成，会话记录没有了，续不起来'], [{ at: 'done' }, '会话读到了'],
      [{ at: 'no-report' }, '送到了两次，没有回执'], [{ at: 'no-report', detail: 'once' }, '送到了，没有回执'], [{ at: 'no-report', reason: 'closed' }, '送到了，没有回执，会话已经收起来'], [{ at: 'not-done', reason: 'not-asked' }, '台账记下了；问这一题的会话不是网站开的，要它自己去看台账'],
      ...([['closed', '任务关闭了'], ['cleared', '换了对话'], ['key-revoked', '通行密钥已吊销']] as const).map(([reason, why]): [Stage, string] => [{ at: 'not-done', reason }, `台账记下了，没有送到会话：${why}`]),
      [{ at: 'unknown' }, '不知道送没送到会话，不会再送'],
    ];
    for (const [stage, word] of words) expect(said(stage), word).toMatchObject({ word, next: expect.stringContaining('回答号 koine-20270115T083012Z，已经算数，不能撤。') });
  });
});

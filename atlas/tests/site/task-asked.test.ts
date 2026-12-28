// The page of a task says that a session asks in the app in the words of the board and of the page of the pull requests
// (src/board/task.ts, columns.ts, pulls.ts; koine/0.4/A01/T03 D5, D6), and changes with the sessions, without any event.

import { expect, it } from 'vitest';
import { columnsOf } from '../../src/board/columns.ts';
import { openPulls } from '../../src/board/pulls.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { taskBoard } from '../../src/board/task.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { github, NOW } from '../fixtures/board/sample.ts';
import { T, taskCore, taskLive } from '../fixtures/board/task-sample.ts';
import { session, topic } from '../fixtures/sessions/sample.ts';

const atlas = buildAtlas(taskCore), TASK = T(2);
const pull = { repo: 'casxi-lab/koine', number: 2002, state: 'open' as const, branch: 'koine/0.4-x00-t02-b1', checks: { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 } };
const live = taskLive();
/** The same ledger, with the task's session at work or at a prompt. */
const withSession = (asks: boolean): BoardLive => ({
  ...live, topics: { github: { ...github, pulls: [pull] }, sessions: { ...topic, sessions: [session('Koine 0.4 X00/T02', asks ? { status: 'waiting', state: 'blocked', waitingFor: 'permission', since: '2026-12-24T11:30:00Z' } : {})] } },
});
/** Whom it waits for on the page of the task, the board and the page of pull requests. */
const three = (l: BoardLive) => [
  taskBoard(atlas, l, TASK)!.progress!.whom!.waits, columnsOf(atlas, l, NOW).flatMap(x => Object.values(x.columns).flat()).find(c => c.task === TASK)!.waits, openPulls(atlas, l).rows[0].whom!.text,
];

it('says on all three pages that its session asks, also where the ledger is the same as before', () => {
  expect(three(withSession(false))).toEqual(['会话', '会话', '会话']);
  expect(three(withSession(true))).toEqual(['你批准一个操作', '你批准一个操作', '你批准一个操作']);
  expect(taskBoard(atlas, withSession(true), TASK)!.progress!.whom!.you).toBe(true);
  expect(three(withSession(false))).toEqual(['会话', '会话', '会话']);
});

it('says so too of a task whose start waits for the merge of its record', () => {
  const START = T(14);
  const both = (asks: boolean) => {
    const l: BoardLive = { ...live, topics: { github, sessions: { ...topic, sessions: [session('Koine 0.4 X00/T14', asks ? { status: 'waiting', state: 'blocked', waitingFor: 'permission', since: '2026-12-24T11:30:00Z' } : {})] } } };
    return [taskBoard(atlas, l, START)!.progress!.whom!.waits, columnsOf(atlas, l, NOW).flatMap(x => Object.values(x.columns).flat()).find(c => c.task === START)!.waits];
  };
  expect(both(false)).toEqual(['会话', '会话']);
  expect(both(true)).toEqual(['你批准一个操作', '你批准一个操作']);
});

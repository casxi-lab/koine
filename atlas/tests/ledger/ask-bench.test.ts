// The arithmetic of `live:bench --ask` (ledger/ask-bench.ts; koine/0.4/A02/T03, case 2). The reading itself is taken by hand, with a browser.

import { expect, it } from 'vitest';
import { numberIn, taskOf, tasksFor, timesOf } from '../../ledger/ask-bench.ts';
import { OPEN } from '../../shared/ask.ts';

it('A02/T03, case 2: no task has more questions than may wait for an answer, and no two sessions have the same', () => {
  const tasks = tasksFor(5, 20), asked = Array.from({ length: 5 }, (_, k) => Array.from({ length: 20 }, (_, n) => taskOf(tasks, 5, k, n)));
  expect([tasks.length, new Set(tasks).size, tasks[0], tasks[14]]).toEqual([15, 15, 'koine/0.4/A09/T01', 'koine/0.4/A09/T15']);
  for (const t of tasks) expect(asked.flat().filter(x => x === t).length).toBeLessThanOrEqual(OPEN);
  expect(new Set(asked.flatMap(a => [...new Set(a)])).size).toBe(asked.flatMap(a => [...new Set(a)]).length);
});

it('A02/T03, case 2: a question is there when the page has its number; one that was not written, or never shown, has no time', () => {
  const said = (number: string) => `台账：记进了（seq 7），编号 ${number}\n网站上看得到。`;
  expect(timesOf([{ start: 100, told: 9, said: said('OD-D01') }, { start: 200, told: 9, said: said('OD-D02') }, { start: 300, told: 9, said: '几题都没有登记。' }], { 'OD-D01': 1100 }).map(q => q.ms)).toEqual([1000, null, null]);
  expect([numberIn(said('OD-D101')), numberIn('台账：不知道记没记下，不要重问')]).toEqual(['OD-D101', undefined]);
});

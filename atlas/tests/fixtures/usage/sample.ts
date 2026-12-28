// A report of the usage, all of it invented (koine/0.4/A03/T03): its accounts, sessions and money are nobody's. The tasks are those of the
// fixture bundle (scripts/write-fixture-bundle.ts), and one that it does not have. It begins on 2026-12-21 at midnight in Los
// Angeles and was worked out on 12-28 at 08:05; NOW is a few minutes later.

import { HOUR } from '../../../shared/usage/forecast.ts';
import type { Kinds, UsageReport, UsageSession } from '../../../shared/usage/tally.ts';

export const FROM = '2026-12-21T08:00:00Z';
export const AT = '2026-12-28T16:05:00Z';
export const NOW = Date.parse('2026-12-28T16:12:00Z');
/** The hours from `FROM` to `hour` o'clock of a day in December, and that as a time. */
export const h = (day: number, hour = 0): number => (day - 21) * 24 + hour;
export const t = (hours: number, from = FROM): string => new Date(Date.parse(from) + hours * HOUR).toISOString();

/** Of 1,000 parts, by kind of token: input, output, written to and read from the cache. */
const COST = [2, 300, 410, 288], TOKENS = [2, 10, 88, 900];
/** Whole numbers with the sum `all`; what the rounding leaves over is of the last kind. */
const split = (all: number, by: readonly number[]): Kinds => {
  const first = by.slice(0, 3).map(p => Math.round((all * p) / 1000));
  return [...first, all - first.reduce((a, b) => a + b, 0)] as Kinds;
};
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

type Given = Partial<Omit<UsageSession, 'hours' | 'cost' | 'tokens' | 'models'>> & Pick<UsageSession, 'project'> & {
  hours: [number, number, number][];
  /** Which model the main session and its agents asked, and one that a tenth of the agents' money went to. */
  model?: string;
  helper?: string;
};
/** A session by its hours, of which each is [hour, dollars of the main session, dollars of its agents]. */
export function session({ hours, model = 'claude-opus-5-6', helper, ...given }: Given): UsageSession {
  const rows = hours.map(([hour, main, agents]): UsageSession['hours'][number] => [hour, main * 10_000, agents * 10_000, Math.round(main * 9_000), Math.round(agents * 12_000)]);
  const cost = [1, 2].map(i => sum(rows.map(r => r[i]))), output = [3, 4].map(i => sum(rows.map(r => r[i])));
  return {
    account: '账号 1', task: null, work: 'main', stage: '0.1', listed: false, first: t(hours[0][0] + 0.2), last: t(hours.at(-1)![0] + 0.9), context: 212_000,
    requests: [Math.round(cost[0] / 8_000), Math.round(cost[1] / 2_000)],
    models: helper ? [[model, cost[0], cost[1] * 0.9], [helper, 0, cost[1] * 0.1]] : [[model, cost[0], cost[1]]], steps: null,
    tokens: [split(output[0] * 100, TOKENS), split(output[1] * 100, TOKENS)], cost: [split(cost[0], COST), split(cost[1], COST)], hours: rows, ...given,
  };
}

/** A report of these sessions; what is not given follows from them. */
export function reportOf(sessions: UsageSession[], given: Partial<UsageReport> = {}): UsageReport {
  const tasks = [...new Set(sessions.flatMap(s => s.task ?? []))], projects = [...new Set(sessions.map(s => s.project))];
  const first = (own: UsageSession[]) => own.map(s => s.first).sort()[0], minutes = (own: UsageSession[]) => sum(own.map(s => s.hours.length)) * 50;
  return {
    v: 1, at: AT, from: FROM, upTo: '2026-12-28T16:03:20Z', readAt: '2026-12-28T16:03:20Z', ledgerAt: '2026-12-28T16:00:00Z',
    accounts: [{ name: '账号 1', perPercent: 30 }, { name: '账号 2', perPercent: 60 }, { name: '账号 3', perPercent: null }],
    sessions,
    tasks: tasks.map(task => ({ task, first: first(sessions.filter(s => s.task === task)), started: null, batched: true, active: minutes(sessions.filter(s => s.task === task)) })),
    projects: projects.map(project => {
      const own = sessions.filter(s => s.project === project), of = own.filter(s => s.task);
      return { project, firstTask: of.length > 0 ? first(of) : null, active: minutes(own.filter(s => !s.task)) };
    }),
    others: { sessions: 0, cost: 0 }, models: [{ model: 'claude-opus-5-6', price: 'official', requests: 100 }], antigravity: 1_250_000, ...given,
  };
}

/** `n` hours from `from` on, `main` and `agents` dollars at first and then by turns more and less. */
const run = (from: number, n: number, main: number, agents: number): [number, number, number][] =>
  Array.from({ length: n }, (_, i) => [from + i, main * [1, 1.5, 0.5, 2][i % 4], agents * [1, 2, 3, 0.5, 0][i % 5]]);

const sessions = [
  // krepi did its tasks in its own session until 12-22 10:30, kalyx until 12-21 06:10.
  session({ project: 'krepi', account: '账号 1', hours: [...run(h(21, 1), 14, 2, 5), ...run(h(22, 8), 6, 1, 3), ...run(h(24, 9), 4, 1, 1), ...run(h(27, 20), 3, 1, 0)] }),
  session({ project: 'krepi', account: '账号 1', task: 'krepi/0.1/F00/T00', first: '2026-12-22T18:30:00Z', hours: run(h(22, 10), 9, 1, 4) }),
  session({
    project: 'krepi', account: '账号 1', task: 'krepi/0.1/F00/T02', hours: run(h(23, 8), 13, 4, 14), context: 384_000, helper: 'claude-haiku-5-5',
  }),
  session({ project: 'krepi', account: '账号 2', task: 'krepi/0.1/F00/T02', work: 'proof', hours: run(h(24, 3), 7, 2, 9) }),
  session({ project: 'krepi', account: '账号 2', task: 'krepi/0.1/F00/T03', hours: run(h(25, 9), 5, 1, 2) }),
  session({ project: 'krepi', account: '账号 1', task: 'krepi/0.1/F01/T00', hours: run(h(28, 6), 2, 1, 2) }),
  session({ project: 'krepi', account: '账号 1', task: 'krepi/0.1/F01/T01', hours: run(h(27, 9), 3, 0.5, 1) }),
  session({ project: 'kalyx', account: '账号 2', stage: '0.2', hours: [...run(h(21, 2), 9, 3, 8), ...run(h(23, 10), 6, 2, 3), ...run(h(26, 9), 5, 1, 2)] }),
  session({ project: 'kalyx', account: '账号 2', stage: '0.2', task: 'kalyx/0.2/F03/T00', first: '2026-12-21T14:10:00Z', hours: run(h(21, 6), 12, 2, 9) }),
  session({ project: 'kalyx', account: '账号 3', stage: '0.2', task: 'kalyx/0.2/F03/T01', hours: run(h(26, 10), 8, 2, 6), model: 'claude-sonnet-5' }),
  session({ project: 'kosmo', account: '账号 1', task: 'kosmo/0.1/F08/T01', hours: run(h(24, 14), 6, 1, 5) }),
  // Its title does not say whose it is.
  session({ project: 'kosmo', account: '账号 1', listed: true, hours: [...run(h(23, 21), 5, 1, 2), ...run(h(25, 13), 4, 1, 1)] }),
  // Neither has had a session for a task: what they used is not `before` anything.
  session({ project: 'koine', account: '账号 2', stage: '0.4', hours: [...run(h(22, 9), 7, 1, 4), ...run(h(27, 8), 6, 1, 3)] }),
  session({ project: 'kyklo', account: '账号 1', work: 'research', hours: run(h(21, 5), 8, 2, 7) }),
];

/** With 0.9 % of all in sessions that belong to no task and to no project. */
export const sample: UsageReport = reportOf(sessions, {
  projects: [
    { project: 'krepi', firstTask: '2026-12-22T18:30:00Z', active: 1_350 }, { project: 'kalyx', firstTask: '2026-12-21T14:10:00Z', active: 1_000 },
    { project: 'kosmo', firstTask: '2026-12-24T22:12:00Z', active: 450 }, { project: 'koine', firstTask: null, active: 650 }, { project: 'kyklo', firstTask: null, active: 400 },
  ],
  others: { sessions: 3, cost: 110_000 },
  models: [
    { model: 'claude-haiku-5-5', price: 'official', requests: 61 }, { model: 'claude-opus-5-6', price: 'official', requests: 5_210 },
    { model: 'claude-sonnet-5', price: 'library', requests: 340 }, { model: 'other', price: 'none', requests: 7 },
  ],
});
/** The same with more than 1 % in them. */
export const stray: UsageReport = { ...sample, others: { sessions: 5, cost: 180_000 } };

// A report of the usage, all of it invented (koine/0.4/A03/T03): its accounts, sessions and money are nobody's. The tasks are those of the
// fixture bundle (scripts/write-fixture-bundle.ts), and one that it does not have. It begins on 2026-12-21 at midnight in Los
// Angeles and was worked out on 12-28 at 08:05; NOW is a few minutes later.

import { HOUR } from '../../../shared/usage/forecast.ts';
import type { AntigravityKinds, AntigravitySession, Kinds, ReportV1, ReportV2, UsageSession } from '../../../shared/usage/tally.ts';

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

/** The same session with what it used in each phase of its batches, each [batch, phase, of 1,000 parts how many]; what is left is of the last. */
export function phased(s: UsageSession, parts: [batch: number, phase: string, part: number][]): UsageSession {
  const all = [sum(s.cost[0]), sum(s.cost[1]), sum(s.hours.map(r => r[3])), sum(s.hours.map(r => r[4]))], left = [...all];
  const steps = parts.map(([batch, phase, part], i): NonNullable<UsageSession['steps']>[number] => {
    const [a, b, c, d] = all.map((v, k) => (i === parts.length - 1 ? left[k] : Math.round((v * part) / 1000)));
    [a, b, c, d].forEach((v, k) => { left[k] -= v; });
    return [batch, phase, a, b, c, d];
  });
  return { ...s, steps };
}

/** A report of these sessions; what is not given follows from them. */
export function reportOf(sessions: UsageSession[], given: Partial<ReportV1> = {}): ReportV1 {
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

/** Of a task without a batch in the ledger: all of it was before one. */
const bare = (s: UsageSession): UsageSession => phased(s, [[0, 'before', 1000]]);

const sessions = [
  // krepi did its tasks in its own session until 12-22 10:30, kalyx until 12-21 06:10.
  session({ project: 'krepi', account: '账号 1', hours: [...run(h(21, 1), 14, 2, 5), ...run(h(22, 8), 6, 1, 3), ...run(h(24, 9), 4, 1, 1), ...run(h(27, 20), 3, 1, 0)] }),
  bare(session({ project: 'krepi', account: '账号 1', task: 'krepi/0.1/F00/T00', first: '2026-12-22T18:30:00Z', hours: run(h(22, 10), 9, 1, 4) })),
  phased(session({
    project: 'krepi', account: '账号 1', task: 'krepi/0.1/F00/T02', hours: run(h(23, 8), 13, 4, 14), context: 384_000, helper: 'claude-haiku-5-5',
  }), [[0, 'before', 100], [1, 'opened', 150], [1, 'implementing', 350], [1, 'review', 150], [1, 'fixing', 50], [2, 'opened', 100], [2, 'implementing', 100]]),
  phased(session({ project: 'krepi', account: '账号 2', task: 'krepi/0.1/F00/T02', work: 'proof', hours: run(h(24, 3), 7, 2, 9) }), [[1, 'awaiting-owner', 200], [2, 'review', 500], [2, 'recording', 300]]),
  bare(session({ project: 'krepi', account: '账号 2', task: 'krepi/0.1/F00/T03', hours: run(h(25, 9), 5, 1, 2) })),
  bare(session({ project: 'krepi', account: '账号 1', task: 'krepi/0.1/F01/T00', hours: run(h(28, 6), 2, 1, 2) })),
  bare(session({ project: 'krepi', account: '账号 1', task: 'krepi/0.1/F01/T01', hours: run(h(27, 9), 3, 0.5, 1) })),
  session({ project: 'kalyx', account: '账号 2', stage: '0.2', hours: [...run(h(21, 2), 9, 3, 8), ...run(h(23, 10), 6, 2, 3), ...run(h(26, 9), 5, 1, 2)] }),
  phased(session({ project: 'kalyx', account: '账号 2', stage: '0.2', task: 'kalyx/0.2/F03/T00', first: '2026-12-21T14:10:00Z', hours: run(h(21, 6), 12, 2, 9) }), [[0, 'before', 100], [1, 'implementing', 500], [1, 'ready', 200], [1, 'recording', 200]]),
  phased(session({ project: 'kalyx', account: '账号 3', stage: '0.2', task: 'kalyx/0.2/F03/T01', hours: run(h(26, 10), 8, 2, 6), model: 'claude-sonnet-5' }), [[0, 'before', 200], [1, 'opened', 100], [1, 'implementing', 300], [2, 'review', 400]]),
  bare(session({ project: 'kosmo', account: '账号 1', task: 'kosmo/0.1/F08/T01', hours: run(h(24, 14), 6, 1, 5) })),
  // Its title does not say whose it is.
  session({ project: 'kosmo', account: '账号 1', listed: true, hours: [...run(h(23, 21), 5, 1, 2), ...run(h(25, 13), 4, 1, 1)] }),
  // Neither has had a session for a task: what they used is not `before` anything.
  session({ project: 'koine', account: '账号 2', stage: '0.4', hours: [...run(h(22, 9), 7, 1, 4), ...run(h(27, 8), 6, 1, 3)] }),
  session({ project: 'kyklo', account: '账号 1', work: 'research', hours: run(h(21, 5), 8, 2, 7) }),
];

/** When each task was begun by its record, and whether the ledger has batches of it: krepi's T00 was begun in the project's session. */
const BEGUN: Record<string, [started: string | null, batched: boolean]> = {
  'krepi/0.1/F00/T00': ['2026-12-21T20:00:00Z', false], 'krepi/0.1/F00/T02': ['2026-12-23T16:40:00Z', true], 'krepi/0.1/F00/T03': ['2026-12-25T17:30:00Z', false],
  'krepi/0.1/F01/T00': [null, false], 'krepi/0.1/F01/T01': [null, false],
  'kalyx/0.2/F03/T00': ['2026-12-21T14:30:00Z', true], 'kalyx/0.2/F03/T01': ['2026-12-26T18:40:00Z', true], 'kosmo/0.1/F08/T01': ['2026-12-24T22:30:00Z', false],
};
const begun = (report: ReportV1): ReportV1 => ({ ...report, tasks: report.tasks.map(x => ({ ...x, started: BEGUN[x.task]?.[0] ?? null, batched: BEGUN[x.task]?.[1] ?? null })) });

/** With 0.9 % of all in sessions that belong to no task and to no project. */
export const sample: ReportV1 = begun(reportOf(sessions, {
  projects: [
    { project: 'krepi', firstTask: '2026-12-22T18:30:00Z', active: 1_350 }, { project: 'kalyx', firstTask: '2026-12-21T14:10:00Z', active: 1_000 },
    { project: 'kosmo', firstTask: '2026-12-24T22:12:00Z', active: 450 }, { project: 'koine', firstTask: null, active: 650 }, { project: 'kyklo', firstTask: null, active: 400 },
  ],
  others: { sessions: 3, cost: 110_000 },
  models: [
    { model: 'claude-haiku-5-5', price: 'official', requests: 61 }, { model: 'claude-opus-5-6', price: 'official', requests: 5_210 },
    { model: 'claude-sonnet-5', price: 'library', requests: 340 }, { model: 'other', price: 'none', requests: 7 },
  ],
}));
/** The same with more than 1 % in them. */
export const stray: ReportV1 = { ...sample, others: { sessions: 5, cost: 180_000 } };

/** A session of Antigravity by its hours, of which each is [hour, group of models, dollars, and those of its agents, where it has any]. */
export function there({ hours, ...given }: Partial<Omit<AntigravitySession, 'hours' | 'cost' | 'tokens'>> & Pick<AntigravitySession, 'project'> & { hours: [number, number, number, number?][] }): AntigravitySession {
  const [all, agents] = [2, 3].map(at => sum(hours.map(x => x[at] ?? 0))), of = (kinds: AntigravityKinds): [AntigravityKinds, AntigravityKinds] => [kinds.map(v => all * v) as AntigravityKinds, kinds.map(v => agents * v) as AntigravityKinds];
  return {
    account: 'Antigravity 1', task: null, work: 'review', stage: '0.1', listed: false, first: t(hours[0][0] + 0.2), last: t(hours.at(-1)![0] + 0.9), context: 160_000,
    requests: [Math.round(all * 5), Math.round(agents * 5)], models: [['gemini-4-neon', all * 10_000, agents * 10_000]], steps: null,
    tokens: of([100_000, 20_000, 3_000_000]), cost: of([3_000, 3_000, 4_000]),
    hours: hours.map(([hour, group, main, sent = 0]): AntigravitySession['hours'][number] => [hour, group, main * 10_000, sent * 10_000, main * 20_000, sent * 20_000]), ...given,
  };
}
/** A report with a review by Claude Code of each task that Antigravity reviewed in `second`, and of the project: $5, $3 and $2. */
export const reviewed = (report: ReportV2): ReportV2 => ({
  ...report, sessions: [...report.sessions,
    session({ project: 'krepi', account: '账号 2', task: 'krepi/0.1/F00/T02', work: 'review', stage: null, hours: [[h(24, 11), 5, 0]] }),
    session({ project: 'krepi', account: '账号 2', task: 'krepi/0.1/F00/T01', work: 'review', stage: null, hours: [[h(25, 11), 3, 0]] }),
    session({ project: 'krino', account: '账号 2', work: 'review', hours: [[h(26, 11), 2, 0]] })],
});
/** A task of krino that Antigravity did, and of which the bundle does not know. */
export const H00 = 'krino/0.1/H00/T00';
/** `sample` in the second form of a report: reviews of a task that has sessions of its own, of one that has none, and of a project that has none. */
export const second: ReportV2 = {
  ...sample, v: 2, tasks: [...sample.tasks, { task: 'krepi/0.1/F00/T01', first: null, started: null, batched: false, active: 0 }], projects: [...sample.projects, { project: 'krino', firstTask: null, active: 0 }],
  antigravity: {
    accounts: [{ name: 'Antigravity 1', perPercent: [12, null] }],
    sessions: [there({ project: 'krepi', task: 'krepi/0.1/F00/T02', stage: null, hours: [[h(24, 9), 0, 8], [h(24, 10), 0, 6]] }), there({ project: 'krepi', task: 'krepi/0.1/F00/T01', stage: null, hours: [[h(25, 9), 0, 4]] }), there({ project: 'krino', hours: [[h(26, 9), 1, 2]] })],
    others: { sessions: 2, cost: 30_000 }, models: [{ model: 'gemini-4-neon', price: 'official', requests: 100 }],
  },
};
/**
 * `sample` with all that a session of Antigravity can be, $52 of two accounts, each with a reading for one group of models: reviews of a task and something else
 * for it ($18), a review of a task that has no session of its own ($4), a task that Claude Code did too ($5) and one that it did not ($18), and of
 * krino a project's session from before that one and after it ($4, $1), and a review of nobody knows which task ($2).
 */
export const wide: ReportV2 = {
  ...second,
  tasks: [...second.tasks, { task: H00, first: t(h(27, 9) + 0.2), started: t(h(27, 9) + 0.3), batched: true, active: 100 }],
  projects: second.projects.map(p => (p.project === 'krino' ? { ...p, firstTask: t(h(27, 9) + 0.2), active: 90 } : p)),
  antigravity: {
    ...second.antigravity!, accounts: [{ name: 'Antigravity 1', perPercent: [12, null] }, { name: 'Antigravity 2', perPercent: [null, 5] }],
    sessions: [
      { ...second.antigravity!.sessions[0], steps: [[1, 'review', 0, 140_000, 0, 280_000, 0]] },
      there({ project: 'krepi', task: 'krepi/0.1/F00/T02', account: 'Antigravity 2', stage: null, listed: true, hours: [[h(24, 11), 0, 3]] }),
      there({ project: 'krepi', task: 'krepi/0.1/F00/T02', work: 'other', stage: null, listed: true, hours: [[h(24, 12), 0, 1]] }),
      ...second.antigravity!.sessions.slice(1),
      there({ project: 'krepi', task: 'krepi/0.1/F00/T03', work: 'main', hours: [[h(25, 14), 0, 5]] }),
      there({ project: 'krino', account: 'Antigravity 2', work: 'main', hours: [[h(26, 8), 1, 4], [h(28, 7), 1, 1]] }),
      there({ project: 'krino', task: H00, work: 'main', hours: [[h(27, 9), 0, 10, 6], [h(27, 10), 1, 2]], steps: [[1, 'implementing', 0, 100_000, 60_000, 200_000, 120_000], [1, 'review', 1, 20_000, 0, 40_000, 0]] }),
    ],
  },
};

/** The same with more tasks of kalyx, which the bundle does not have: of 40, 120 and 300 dollars, of 80 on an account without a reading, and one whose session
 * was opened before the report begins, so that nothing of the project's own is from before its first task. */
export const MORE = ['T00', 'T01', 'T02', 'T03', 'T04'].map(n => `kalyx/0.2/F04/${n}`);
export const many: ReportV1 = (() => {
  const one = (i: number, account: string, day: number, main: number, agents: number, first?: string) =>
    phased(session({ project: 'kalyx', account, stage: '0.2', task: MORE[i], hours: [[h(day, 10), main, agents], [h(day, 11), main, agents]], ...(first ? { first } : {}) }), [[0, 'before', 300], [1, 'implementing', 700]]);
  const more = [one(0, '账号 1', 22, 5, 15), one(1, '账号 1', 23, 10, 50), one(2, '账号 2', 24, 30, 120), one(3, '账号 3', 25, 10, 30), one(4, '账号 1', 21, 20, 80, '2026-12-21T07:10:00Z')];
  const projects = sample.projects.map(p => (p.project === 'kalyx' ? { ...p, firstTask: '2026-12-21T07:10:00Z' } : p)), days = [22, 23, 24, 25, 21];
  const report = reportOf([...sessions, ...more], { projects, others: sample.others, models: sample.models });
  return { ...report, tasks: report.tasks.map(x => sample.tasks.find(y => y.task === x.task) ?? { ...x, started: t(h(days[MORE.indexOf(x.task)], 10) + 0.5), batched: true }) };
})();

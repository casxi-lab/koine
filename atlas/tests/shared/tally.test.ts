// The sums of the usage (shared/usage/tally.ts, koine/0.4/A03/T03 D2), a case at least for each rule: the filters, the three units, the shares, what a
// project's session used before the first one for a task, the days of Los Angeles, and what belongs to nobody. Every number is invented.

import { describe, expect, it } from 'vitest';
import { amountOf, cellsIn, cellsOf, courseOf, daysIn, daysOf, detailOf, headOf, hoursOf, lanesOf, medianOf, pick, sharesOf, stepsOf, strayOf, sumBy, sumOf, tallyOf, totalsOf, type Filter, type UsageReport } from '../../shared/usage/tally.ts';
import { AT, h, phased, reportOf, sample, session, t } from '../fixtures/usage/sample.ts';

const T1 = 'krepi/0.1/F00/T00', T2 = 'kalyx/0.2/F03/T00';
/** krepi's session ran before and after its first one for a task, kalyx has none for a task, kyklo's founds the project. */
const report = reportOf([
  session({ project: 'krepi', hours: [[h(21, 9), 10, 30], [h(21, 23), 1, 0], [h(22, 0), 2, 3], [h(28, 8), 4, 0]] }),
  session({ project: 'krepi', task: T1, first: t(h(21, 22) + 0.5), hours: [[h(21, 22), 5, 15], [h(22, 3), 0, 20]] }),
  session({ project: 'kalyx', account: '账号 2', hours: [[h(21, 9), 6, 4]] }),
  session({ project: 'kyklo', account: '账号 3', work: 'research', hours: [[h(21, 10), 7, 0]] }),
]);
const tally = tallyOf(report), of = (f: Partial<Filter> = {}) => pick(tally, { range: 'all', ...f });
const total = (f: Partial<Filter> = {}, unit: Parameters<typeof amountOf>[2] = 'cost') => amountOf(tally, sumOf(of(f)), unit)?.total;

describe('the filters', () => {
  it('take the hours of a range, one project and one account', () => {
    expect(total()).toBe(107);
    expect([total({ project: 'krepi' }), total({ project: 'kalyx' }), total({ project: 'koine' })]).toEqual([90, 10, undefined]);
    expect([total({ account: '账号 1' }), total({ account: '账号 2' }), total({ project: 'krepi', account: '账号 2' })]).toEqual([90, 10, undefined]);
  });
  it('know a day by its date, and today by what is over of it', () => {
    expect(tally.days).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']);
    expect([total({ range: '2026-12-21' }), total({ range: '2026-12-22' }), total({ range: '2026-12-23' }), total({ range: '2026-12-28' })]).toEqual([78, 25, undefined, 4]);
    expect(hoursOf(tally, '2026-12-28')).toEqual({ from: h(28), to: h(28, 9) }); // 08:05
    expect(total({ range: '2026-12-20' })).toBeUndefined();
  });
  it('take the last 24 hours, and the last 7 days with today', () => {
    expect(hoursOf(tally, 'h24')).toEqual({ from: h(27, 9), to: h(28, 9) });
    expect(daysIn(tally, 'h24')).toEqual(['2026-12-27', '2026-12-28']);
    expect(hoursOf(tally, 'd7')).toEqual({ from: h(22), to: h(28, 9) });
    expect([total({ range: 'h24' }), total({ range: 'd7' })]).toEqual([4, 29]);
  });
  it('take all there is of a report that is younger than that', () => {
    const young = tallyOf({ ...report, at: t(3.2), sessions: [session({ project: 'krepi', hours: [[1, 1, 0]] })] });
    for (const range of ['all', 'h24', 'd7']) expect(hoursOf(young, range)).toEqual({ from: 0, to: 4 });
    expect(young.days).toEqual(['2026-12-21']);
  });
});

describe('the units', () => {
  it('adds the money in whole ten-thousandths', () => {
    const cents = tallyOf(reportOf([session({ project: 'krepi', hours: Array.from({ length: 10 }, (_, i): [number, number, number] => [i, 0.1, 0.2]) })]));
    expect(amountOf(cents, sumOf(cents.entries), 'cost')).toEqual({ main: 1, agents: 2, total: 3, unread: [] }); // 0.1 ten times is not 1 in floats
  });
  it('takes each account by what a percent of its own week is worth, and names those of which it is not known', () => {
    // 90 of account 1 by 30, 10 of account 2 by 60; 7 of account 3 are not in it.
    expect(amountOf(tally, sumOf(of()), 'week')).toEqual({ main: 22 / 30 + 6 / 60, agents: 68 / 30 + 4 / 60, total: expect.closeTo(90 / 30 + 10 / 60, 9), unread: ['账号 3'] });
    expect(amountOf(tally, sumOf(of({ account: '账号 3' })), 'week')).toEqual({ main: 0, agents: 0, total: 0, unread: ['账号 3'] });
    const none = tallyOf({ ...report, accounts: [{ name: '账号 1', perPercent: 0 }] });
    expect(amountOf(none, sumOf(none.entries), 'week')).toMatchObject({ total: 0, unread: ['账号 1', '账号 2', '账号 3'] }); // by 0, or not in the list
  });
  it('counts the tokens that came out', () => {
    expect(amountOf(tally, sumOf(of({ project: 'krepi' })), 'output')).toEqual({ main: 22 * 9_000, agents: 68 * 12_000, total: 1_014_000, unread: [] });
  });
  it('tells nothing used from what has no price', () => {
    const free = tallyOf(reportOf([session({ project: 'krepi', hours: [[2, 0, 0]] })]));
    expect(amountOf(free, sumOf(free.entries), 'cost')).toEqual({ main: 0, agents: 0, total: 0, unread: [] });
    expect(amountOf(free, sumOf([]), 'cost')).toBeUndefined();
  });
});

describe('before the first session for a task', () => {
  it('is of the project sessions alone, of a project that has had one, the hour of its opening among it', () => {
    // It was opened at 22:30: 22 o'clock is before it, 23 is not.
    expect(tally.entries.filter(e => e.before).map(e => [e.session.project, e.hour])).toEqual([['krepi', h(21, 9)]]);
    const later = tallyOf({ ...report, projects: report.projects.map(p => (p.project === 'krepi' ? { ...p, firstTask: t(h(21, 23) + 0.1) } : p)) });
    expect(later.entries.filter(e => e.before).map(e => e.hour)).toEqual([h(21, 9), h(21, 23)]);
  });
  it('is no part of the shares, which are of what can be told apart', () => {
    const { tasks, leads, before, mixed, share, count } = totalsOf(tally, of(), 'cost');
    expect([tasks?.total, leads?.total, before?.total, mixed]).toEqual([40, 67, 40, ['krepi']]);
    expect(share).toBeCloseTo(40 / (40 + 67 - 40), 9);
    expect(count).toEqual({ tasks: 1, sessions: 3, projects: 3 });
  });
  it('leaves no share where it is all there is, and a whole one where it is not', () => {
    expect(totalsOf(tally, of({ range: '2026-12-21', project: 'krepi' }).filter(e => e.before), 'cost').share).toBeUndefined();
    expect(totalsOf(tally, of({ project: 'kalyx' }), 'cost')).toMatchObject({ share: 0, mixed: [] });
    expect(totalsOf(tally, of({ project: 'kalyx' }), 'cost').before).toBeUndefined();
    expect(totalsOf(tally, of({ range: '2026-12-23' }), 'cost')).toMatchObject({ all: undefined, count: { tasks: 0, sessions: 0, projects: 0 } });
  });
  it('is not that of a project that founds another', () => {
    const both = tallyOf(reportOf([session({ project: 'kyklo', work: 'research', hours: [[1, 5, 0]] }), session({ project: 'kyklo', hours: [[2, 3, 0]] }), session({ project: 'kyklo', task: 'kyklo/0.1/F00/T00', hours: [[30, 1, 0]] })]));
    expect(both.entries.map(e => e.before)).toEqual([false, true, false]);
  });
});

describe('by day, project, account and task', () => {
  it('gives each day what every project used, and how much of it before', () => {
    const [first, second, , ...rest] = daysOf(tally, of(), 'all', 'cost', ['krepi', 'kalyx', 'kyklo']);
    expect(first).toMatchObject({
      day: '2026-12-21', tasks: [{ project: 'krepi', amount: { total: 20 }, before: 0 }],
      leads: [{ project: 'krepi', amount: { total: 41 }, before: 40 }, { project: 'kalyx', amount: { total: 10 }, before: 0 }, { project: 'kyklo', amount: { total: 7 }, before: 0 }],
    });
    expect([second.tasks[0].amount.total, second.leads[0].amount.total, rest.length, rest[0].tasks]).toEqual([20, 5, 5, []]);
  });
  it('gives each project and each account both kinds', () => {
    expect(sharesOf(tally, of(), 'cost', 'project', ['kalyx', 'krepi', 'koine']).map(s => [s.key, s.all?.total, s.tasks?.total, s.leads?.total])).toEqual([['kalyx', 10, undefined, 10], ['krepi', 90, 40, 50], ['koine', undefined, undefined, undefined]]);
    expect(sharesOf(tally, of(), 'cost', 'account', ['账号 1']).map(s => s.all?.total)).toEqual([90]);
  });
  it('puts the sessions of a task together', () => {
    const own = [
      session({ project: 'kalyx', account: '账号 2', task: T2, work: 'proof', hours: [[30, 1, 1]], context: 9 }),
      session({ project: 'kalyx', task: T2, hours: [[h(21, 20), 2, 6], [h(22, 2), 1, 0]], context: 700, helper: 'claude-haiku-5-5' }),
    ];
    const both = tallyOf(reportOf([...own, ...report.sessions])), d = detailOf(both, own);
    expect([d.sessions.map(s => s.work), d.accounts, d.first, d.last, d.context]).toEqual([['main', 'proof'], ['账号 1', '账号 2'], own[1].first, own[0].last, 700]);
    expect(d.models).toEqual([{ model: 'claude-opus-5-6', cost: 10.4 }, { model: 'claude-haiku-5-5', cost: 0.6 }]);
    expect(d.cost.reduce((a, b) => a + b, 0)).toBeCloseTo(11, 9);
    expect(d.tokens.reduce((a, b) => a + b, 0)).toBe((4 * 9_000 + 7 * 12_000) * 100);
    const hours = cellsOf(both, d.entries, 'hour');
    expect([hours.length, hours[0], hours.at(-1)]).toEqual([11, { from: 20, to: 21, day: '2026-12-21' }, { from: 30, to: 31, day: '2026-12-22' }]);
    expect(courseOf(both, d.entries, hours, 'cost').map(a => a?.total)).toEqual([8, ...Array(5).fill(undefined), 1, ...Array(3).fill(undefined), 2]);
    expect(courseOf(both, d.entries, cellsOf(both, d.entries, 'day'), 'cost').map(a => a?.total)).toEqual([8, 3]);
  });
});

describe('along the time', () => {
  it('has a cell for each hour of a range, or for the part of each day that is in it', () => {
    const { from, to } = hoursOf(tally, 'h24');
    expect(cellsIn(tally, { from, to }, 'hour')).toHaveLength(24);
    expect(cellsIn(tally, { from, to }, 'day')).toEqual([{ from: h(27, 9), to: h(28), day: '2026-12-27' }, { from: h(28), to: h(28, 9), day: '2026-12-28' }]);
  });
  it('gives each project its own line, of its own sessions alone, and what of it was before its first task', () => {
    const cells = cellsIn(tally, hoursOf(tally, 'all'), 'day'), [krepi, kalyx, kyklo, ...rest] = lanesOf(tally, of(), cells, 'cost', ['krepi', 'kalyx', 'koine', 'kyklo']);
    expect([krepi, kalyx, kyklo].map(l => [l.project, l.all.total, l.early?.total])).toEqual([['krepi', 50, 40], ['kalyx', 10, undefined], ['kyklo', 7, undefined]]);
    expect([krepi.cells.map(a => a?.total), krepi.before.map(a => a?.total), rest]).toEqual([[41, 5, ...Array(5).fill(undefined), 4], [40, ...Array(7).fill(undefined)], []]);
    expect([...tally.opened]).toEqual([['krepi', h(21, 23)]]);
  });
});

describe('the batches and the beginning of a task', () => {
  it('adds up the parts of its sessions, and has none of a session without them', () => {
    const own = [phased(session({ project: 'krepi', task: T1, hours: [[1, 10, 20]] }), [[0, 'before', 200], [1, 'review', 800]]), phased(session({ project: 'krepi', task: T1, hours: [[2, 1, 0]] }), [[1, 'review', 1000]]), session({ project: 'krepi', hours: [[1, 5, 5]] })];
    expect(stepsOf(own).map(s => [s.batch, s.phase, s.cost])).toEqual([[0, 'before', [20_000, 40_000]], [1, 'review', [80_000, 160_000]], [1, 'review', [10_000, 0]]]);
    const both = tallyOf(reportOf(own)), by = sumBy(stepsOf(own), s => s.phase);
    expect(['before', 'review'].map(p => amountOf(both, by.get(p), 'cost')?.total)).toEqual([6, 25]);
  });
  it('takes a task for whole that was begun in its own session, after the report began', () => {
    const head = (first: string, started: string | null) => headOf(tally, { first, started });
    expect(head(t(5), t(5.5))).toEqual({ lead: false, cut: false, whole: true });
    expect(head(t(5), t(5))).toMatchObject({ whole: true });
    expect(head(t(5), t(4.9))).toEqual({ lead: true, cut: false, whole: false });
    expect(head(t(-1), t(2))).toEqual({ lead: false, cut: true, whole: false });
    expect(head(t(5), null)).toEqual({ lead: false, cut: false, whole: false });
  });
  it('knows the middle one', () => expect([[], [3], [9, 1, 5], [4, 1, 100, 2]].map(medianOf)).toEqual([undefined, 3, 5, 3]));
});

it('knows the days on which the clocks change', () => {
  // In 2027 they go forward on 03-14, which has 23 hours, and back on 11-07, which has 25.
  for (const [from, change, hours] of [['2027-03-13T08:00:00Z', '2027-03-14', 23], ['2027-11-06T07:00:00Z', '2027-11-07', 25]] as const) {
    const at = t(24 + hours + 1.5, from), last: [number, number, number][] = [[23, 1, 0], [24, 2, 0], [24 + hours - 1, 4, 0], [24 + hours, 8, 0]];
    const both = tallyOf({ ...reportOf([session({ project: 'krepi', hours: last })]), from, at } satisfies UsageReport);
    expect(hoursOf(both, change)).toEqual({ from: 24, to: 24 + hours });
    expect(daysOf(both, both.entries, 'all', 'cost', ['krepi']).map(d => d.leads[0].amount.total)).toEqual([1, 6, 8]);
  }
});

describe('what belongs to no task and to no project', () => {
  // 991 and 9, 989 and 11, 990 and 10 of 1,000.
  it.each([[991, 9, false], [989, 11, true], [990, 10, false]])('%d beside %d', (known, cost, much) => {
    const { share, ...rest } = strayOf(tallyOf(reportOf([session({ project: 'krepi', hours: [[1, known, 0]] })], { others: { sessions: 2, cost: cost * 10_000 } })));
    expect(rest).toEqual({ sessions: 2, cost, much });
    expect(share).toBeCloseTo(cost / 1000, 9);
  });
  it('is nothing of nothing', () => expect(strayOf(tallyOf(reportOf([])))).toEqual({ sessions: 0, cost: 0, share: 0, much: false }));
});

it('makes the sample as its words say', () => {
  const s = tallyOf(sample);
  expect([s.report.at, s.days.length, s.entries.every(e => e.day !== undefined)]).toEqual([AT, 8, true]);
  expect(strayOf(s).much).toBe(false);
});

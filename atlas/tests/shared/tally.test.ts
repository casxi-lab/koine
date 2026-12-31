// The sums of the usage (shared/usage/tally.ts, koine/0.4/A03/T03 D2), a case at least for each rule: the filters, the three units, the shares, what a
// project's session used before the first one for a task, the days of Los Angeles, the stretch before the chosen one (koine/0.4/A03/T04 D2), Antigravity
// beside Claude Code (D4, D5), and what belongs to nobody. Every number is invented.

import { describe, expect, it } from 'vitest';
import { HOUR } from '../../shared/usage/forecast.ts';
import { chosenOf, clockOf, type Range } from '../../shared/usage/range.ts';
import {
  amountOf, cellsIn, cellsOf, courseOf, daysOf, detailOf, hasAntigravity, headOf, isTask, lanesOf, medianOf, ofQuota, pick, pickBefore, pickSteps, QUOTAS, setAgainst, sharesOf, strayOf, sumBy, sumOf, tallyOf, totalsOf,
  type Cell, type Entry, type Filter, type Tally, type Unit, type UsageReport,
} from '../../shared/usage/tally.ts';
import { AT, H00, h, NOW, phased, reportOf, reviewed, sample, second, session, t, there, wide } from '../fixtures/usage/sample.ts';

const T1 = 'krepi/0.1/F00/T00', T2 = 'kalyx/0.2/F03/T00';
/** krepi's session ran before and after its first one for a task, kalyx has none for a task, kyklo's founds the project. */
const report = reportOf([
  session({ project: 'krepi', hours: [[h(21, 9), 10, 30], [h(21, 23), 1, 0], [h(22, 0), 2, 3], [h(28, 8), 4, 0]] }),
  session({ project: 'krepi', task: T1, first: t(h(21, 22) + 0.5), hours: [[h(21, 22), 5, 15], [h(22, 3), 0, 20]] }),
  session({ project: 'kalyx', account: '账号 2', hours: [[h(21, 9), 6, 4]] }),
  session({ project: 'kyklo', account: '账号 3', work: 'research', hours: [[h(21, 10), 7, 0]] }),
]);
const tally = tallyOf(report), of = (f: Filter = {}) => pick(tally, f), day = (d: number): Filter => ({ from: h(d), to: h(d + 1) });
const total = (f: Filter = {}, unit: Parameters<typeof amountOf>[2] = 'cost') => amountOf(tally, sumOf(of(f)), unit)?.total;
const whole = (x: Tally) => cellsIn(x, { from: 0, to: x.dayAt.length }, 'day');

describe('the filters', () => {
  it('take some hours, projects and accounts, and all of them where none is named', () => {
    expect([total(), total({ projects: [], accounts: [], source: 'all' })]).toEqual([107, 107]);
    expect([total({ projects: ['krepi'] }), total({ projects: ['kalyx'] }), total({ projects: ['koine'] })]).toEqual([90, 10, undefined]);
    expect([total({ accounts: ['账号 1'] }), total({ accounts: ['账号 2'] }), total({ projects: ['krepi'], accounts: ['账号 2'] })]).toEqual([90, 10, undefined]);
    expect([total(day(21)), total(day(22)), total(day(23)), total(day(28))]).toEqual([78, 25, undefined, 4]);
  });
  it('take several of a kind, which is the sum of each, and one of each kind together', () => {
    expect([total({ projects: ['krepi', 'kyklo'] }), total({ projects: ['kyklo', 'krepi', 'kalyx'] }), total({ accounts: ['账号 2', '账号 3'] })]).toEqual([97, 107, 17]);
    expect([total({ projects: ['krepi', 'kalyx'], accounts: ['账号 2', '账号 3'] }), total({ ...day(21), projects: ['krepi', 'kyklo'] })]).toEqual([10, 68]);
  });
  it('take one kind of session, and leave out an hour in which it used nothing', () => {
    expect([total({ source: 'main' }), total({ source: 'agents' })]).toEqual([35, 72]);
    const main = of({ source: 'main', projects: ['krepi'] });
    expect([main.map(e => [e.hour, e.cost[1], e.output[1]]), of({ projects: ['krepi'] }).length]).toEqual([[h(21, 9), h(21, 23), h(22), h(28, 8), h(21, 22)].map(x => [x, 0, 0]), 6]);
    expect(totalsOf(tally, of({ source: 'main', from: h(22, 3), to: h(22, 4) }), 'cost')).toMatchObject({ all: undefined, count: { tasks: 0 } });
    expect(amountOf(tally, sumOf(of({ source: 'agents' })), 'output')).toEqual({ main: 0, agents: 72 * 12_000, total: 72 * 12_000, unread: [] });
    // What is chosen changes no entry of the report.
    expect(total()).toBe(107);
  });
  it('take what there is of a span that begins before the report and ends after it', () => {
    expect([total({ from: -200, to: h(22) }), total({ from: h(22), to: 10_000 }), total({ from: -200, to: 0 })]).toEqual([78, 29, undefined]);
    expect(tally.days).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']);
  });
  it('go as far as it was read, and an hour further only for a request that is there', () => {
    // It was worked out at 08:05 of what was read up to 05:10, or at a full hour.
    const read = (readAt: string | null, extra: UsageReport['sessions'] = []) => tallyOf({ ...reportOf(extra), at: AT, readAt } satisfies UsageReport).dayAt.length;
    expect([read(null), read(t(h(28, 5) + 1 / 6)), read(t(h(28, 5))), read(t(h(28, 5) + 1 / 6), [session({ project: 'krepi', hours: [[h(28, 6), 1, 0]] })])]).toEqual([h(28, 9), h(28, 6), h(28, 5), h(28, 7)]);
    expect(tallyOf({ ...report, at: t(3.2), sessions: [] }).days).toEqual(['2026-12-21']);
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
    expect(amountOf(tally, sumOf(of({ accounts: ['账号 3'] })), 'week')).toEqual({ main: 0, agents: 0, total: 0, unread: ['账号 3'] });
    const none = tallyOf({ ...report, accounts: [{ name: '账号 1', perPercent: 0 }] });
    expect(amountOf(none, sumOf(none.entries), 'week')).toMatchObject({ total: 0, unread: ['账号 1', '账号 2', '账号 3'] }); // by 0, or not in the list
  });
  it('counts the tokens that came out', () => {
    expect(amountOf(tally, sumOf(of({ projects: ['krepi'] })), 'output')).toEqual({ main: 22 * 9_000, agents: 68 * 12_000, total: 1_014_000, unread: [] });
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
    expect(totalsOf(tally, of({ ...day(21), projects: ['krepi'] }).filter(e => e.before), 'cost').share).toBeUndefined();
    expect(totalsOf(tally, of({ projects: ['kalyx'] }), 'cost')).toMatchObject({ share: 0, mixed: [] });
    expect(totalsOf(tally, of({ projects: ['kalyx'] }), 'cost').before).toBeUndefined();
    expect(totalsOf(tally, of(day(23)), 'cost')).toMatchObject({ all: undefined, count: { tasks: 0, sessions: 0, projects: 0 } });
  });
  it('is not that of a project that founds another', () => {
    const both = tallyOf(reportOf([session({ project: 'kyklo', work: 'research', hours: [[1, 5, 0]] }), session({ project: 'kyklo', hours: [[2, 3, 0]] }), session({ project: 'kyklo', task: 'kyklo/0.1/F00/T00', hours: [[30, 1, 0]] })]));
    expect(both.entries.map(e => e.before)).toEqual([false, true, false]);
  });
});

describe('by day, project, account and task', () => {
  it('gives each day what every project used, and how much of it before', () => {
    const [first, second, , ...rest] = daysOf(tally, of(), whole(tally), 'cost', ['krepi', 'kalyx', 'kyklo']);
    expect(first).toMatchObject({
      day: '2026-12-21', tasks: [{ project: 'krepi', amount: { total: 20 }, before: 0 }],
      leads: [{ project: 'krepi', amount: { total: 41 }, before: 40 }, { project: 'kalyx', amount: { total: 10 }, before: 0 }, { project: 'kyklo', amount: { total: 7 }, before: 0 }],
    });
    expect([second.tasks[0].amount.total, second.leads[0].amount.total, rest.length, rest[0].tasks]).toEqual([20, 5, 5, []]);
  });
  it('gives an hour the same way', () => {
    const hours = daysOf(tally, of(), cellsIn(tally, { from: h(21, 22), to: h(22) }, 'hour'), 'cost', ['krepi']);
    expect(hours.map(d => [d.day, d.from, d.tasks.map(p => p.amount.total), d.leads.map(p => [p.amount.total, p.before])])).toEqual([['2026-12-21', 22, [20], []], ['2026-12-21', 23, [], [[1, 0]]]]);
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
    expect([d.sessions.map(s => s.work), d.accounts, d.first, d.last, d.by.map(p => [p.product, p.context])]).toEqual([['main', 'proof'], ['账号 1', '账号 2'], own[1].first, own[0].last, [['claude', 700]]]);
    expect(d.models).toEqual([{ model: 'claude-opus-5-6', cost: 10.4 }, { model: 'claude-haiku-5-5', cost: 0.6 }]);
    expect(d.by[0].cost.reduce((a, b) => a + b, 0)).toBeCloseTo(11, 9);
    expect(d.by[0].tokens.reduce((a, b) => a + b, 0)).toBe((4 * 9_000 + 7 * 12_000) * 100);
    const hours = cellsOf(both, d.entries, 'hour');
    expect([hours.length, hours[0], hours.at(-1)]).toEqual([11, { from: 20, to: 21, day: '2026-12-21' }, { from: 30, to: 31, day: '2026-12-22' }]);
    expect(courseOf(both, d.entries, hours, 'cost').map(a => a?.total)).toEqual([8, ...Array(5).fill(undefined), 1, ...Array(3).fill(undefined), 2]);
    expect(courseOf(both, d.entries, cellsOf(both, d.entries, 'day'), 'cost').map(a => a?.total)).toEqual([8, 3]);
  });
});

describe('along the time', () => {
  it('has a cell for each hour of a range, or for the part of each day that is in it', () => {
    const from = h(27, 9), to = h(28, 9);
    expect(cellsIn(tally, { from, to }, 'hour')).toHaveLength(24);
    expect(cellsIn(tally, { from, to }, 'day')).toEqual([{ from: h(27, 9), to: h(28), day: '2026-12-27' }, { from: h(28), to: h(28, 9), day: '2026-12-28' }]);
  });
  it('has none beyond the report, and none at all of a span that is not in it', () => {
    // 30 days, of a report of eight: an hour below 0 is no hour, not one from the end.
    expect(cellsIn(tally, { from: -536, to: h(28, 9) }, 'day')).toEqual(whole(tally));
    expect(cellsIn(tally, { from: -3, to: 2 }, 'hour').map(c => c.from)).toEqual([0, 1]);
    expect(cellsIn(tally, { from: h(28), to: h(31) }, 'day')).toEqual([{ from: h(28), to: h(28, 9), day: '2026-12-28' }]);
    for (const span of [{ from: -264, to: -240 }, { from: -5, to: 0 }, { from: h(29), to: h(30) }, { from: 5, to: 5 }]) for (const by of ['hour', 'day'] as const) expect(cellsIn(tally, span, by)).toEqual([]);
  });
  it('gives each project its own line, of its own sessions alone, and what of it was before its first task', () => {
    const cells = whole(tally), [krepi, kalyx, kyklo, ...rest] = lanesOf(tally, of(), cells, 'cost', ['krepi', 'kalyx', 'koine', 'kyklo']);
    expect([krepi, kalyx, kyklo].map(l => [l.project, l.all.total, l.early?.total])).toEqual([['krepi', 50, 40], ['kalyx', 10, undefined], ['kyklo', 7, undefined]]);
    expect([krepi.cells.map(a => a?.total), krepi.before.map(a => a?.total), rest]).toEqual([[41, 5, ...Array(5).fill(undefined), 4], [40, ...Array(7).fill(undefined)], []]);
    expect([...tally.opened]).toEqual([['krepi', h(21, 23)]]);
  });
});

describe('the batches and the beginning of a task', () => {
  it('adds up the parts of its sessions, and has none of a session without them', () => {
    const own = [phased(session({ project: 'krepi', task: T1, hours: [[1, 10, 20]] }), [[0, 'before', 200], [1, 'review', 800]]), phased(session({ project: 'krepi', task: T1, hours: [[2, 1, 0]] }), [[1, 'review', 1000]]), session({ project: 'krepi', hours: [[1, 5, 5]] })];
    const both = tallyOf(reportOf(own)), { steps } = detailOf(both, own), by = sumBy(steps, s => s.phase);
    expect(steps.map(s => [s.batch, s.phase, s.cost])).toEqual([[0, 'before', [20_000, 40_000]], [1, 'review', [80_000, 160_000]], [1, 'review', [10_000, 0]]]);
    expect([steps, pickSteps(both, { source: 'agents' }).map(s => s.cost)]).toEqual([both.steps, [[0, 40_000], [0, 160_000]]]);
    expect(['before', 'review'].map(p => amountOf(both, by.get(p), 'cost')?.total)).toEqual([6, 25]);
  });
  it('takes a task for whole that was begun in its own session, after the report began', () => {
    const head = (first: string | null, started: string | null) => headOf(tally, { first, started });
    expect(head(t(5), t(5.5))).toEqual({ lead: false, cut: false, whole: true });
    expect(head(t(5), t(5))).toMatchObject({ whole: true });
    expect(head(t(5), t(4.9))).toEqual({ lead: true, cut: false, whole: false });
    expect(head(t(-1), t(2))).toEqual({ lead: false, cut: true, whole: false });
    expect(head(t(5), null)).toEqual({ lead: false, cut: false, whole: false });
    // It has none of its own.
    expect(head(null, t(5))).toEqual({ lead: false, cut: false, whole: false });
  });
  it('knows the middle one', () => expect([[], [3], [9, 1, 5], [4, 1, 100, 2]].map(medianOf)).toEqual([undefined, 3, 5, 3]));
});

it('knows the days on which the clocks change', () => {
  // In 2027 they go forward on 03-14, which has 23 hours, and back on 11-07, which has 25.
  for (const [from, change, hours] of [['2027-03-13T08:00:00Z', '2027-03-14', 23], ['2027-11-06T07:00:00Z', '2027-11-07', 25]] as const) {
    const at = t(24 + hours + 1.5, from), last: [number, number, number][] = [[23, 1, 0], [24, 2, 0], [24 + hours - 1, 4, 0], [24 + hours, 8, 0]];
    const both = tallyOf({ ...reportOf([session({ project: 'krepi', hours: last })]), from, at } satisfies UsageReport);
    expect(whole(both).find(c => c.day === change)).toMatchObject({ from: 24, to: 24 + hours });
    expect(daysOf(both, both.entries, whole(both), 'cost', ['krepi']).map(d => d.leads[0].amount.total)).toEqual([1, 6, 8]);
  }
});

describe('the stretch before', () => {
  /** A dollar in each hour, and in each second one two of the agents; and one of a task in each third one. */
  const steady = (from: string, at: string, readAt?: string) => {
    const hours = Math.ceil((Date.parse(readAt ?? at) - Date.parse(from)) / HOUR), each = Array.from({ length: hours }, (_, i): [number, number, number] => [i, 1, i % 2 === 0 ? 2 : 0]);
    return tallyOf({ ...reportOf([session({ project: 'krepi', hours: each }), session({ project: 'krepi', task: T1, account: '账号 2', hours: each.filter(([i]) => i % 3 === 0) })]), from, at, readAt: readAt ?? at } satisfies UsageReport);
  };
  const against = (on: Tally, range: Range, now: number, by: 'hour' | 'day', filter: Filter = {}) => {
    const { from, to, before } = chosenOf(range, clockOf(on.report, now)), columns = cellsIn(on, { from, to: to ?? Infinity }, by), earlier = pickBefore(on, filter, before!);
    return { columns, earlier, ...setAgainst(earlier, before!, columns) };
  };
  const cost = (entries: readonly Entry[]) => entries.reduce((n, e) => n + e.cost[0] + e.cost[1], 0) / 10_000;
  const each = (on: Tally, entries: readonly Entry[], cells: readonly Cell[]) => courseOf(on, entries, cells, 'cost').map(a => a?.total ?? 0);

  // Of an ordinary week, over both days on which the clocks change, at the end of a month that is longer, and in its middle.
  it.each<[text: string, from: string, now: string]>([
    ['December', '2026-10-01T07:00:00Z', '2026-12-28T16:03:20Z'],
    ['the short day', '2026-12-01T08:00:00Z', '2027-03-14T17:14:00Z'],
    ['a week after it', '2026-12-01T08:00:00Z', '2027-03-21T17:14:00Z'],
    ['the last of March', '2026-12-01T08:00:00Z', '2027-03-31T17:14:00Z'],
    ['the long day', '2027-09-01T07:00:00Z', '2027-11-07T17:14:00Z'],
    ['the hour that comes twice', '2027-09-01T07:00:00Z', '2027-11-07T09:30:00Z'],
    ['the first time that it comes', '2027-09-01T07:00:00Z', '2027-11-07T08:30:00Z'],
    ['the day after it', '2027-09-01T07:00:00Z', '2027-11-08T17:14:00Z'],
    ['early on a Monday', '2027-09-01T07:00:00Z', '2027-11-08T08:21:00Z'],
  ])('loses nothing and counts nothing twice: %s', (_, from, at) => {
    const on = steady(from, at), now = Date.parse(at) + 9 * 60_000, clock = clockOf(on.report, now), tomorrow = new Date(Date.parse(on.days.at(-1)!) + 24 * HOUR).toISOString().slice(0, 10);
    for (const range of ['today', 'week', 'd7', 'd30', 'month', 'h24', on.days.at(-2)!, `${on.days.at(-5)}T00/${on.days.at(-3)}T24`, `${on.days.at(-5)}T07/${on.days.at(-4)}T16`, `${on.days.at(-4)}T07/`, `${on.days.at(-1)}T00/${tomorrow}T24`]) {
      const { before } = chosenOf(range, clock);
      expect(before!.from).toBeGreaterThanOrEqual(0);
      // By hand, of what the two sessions were given: the last hour by as much of it as is counted.
      const byHand = Array.from({ length: Math.ceil(before!.until) - before!.from }, (__, i) => before!.from + i).reduce((n, i) => n + (1 + (i % 2 === 0 ? 2 : 0)) * (i % 3 === 0 ? 2 : 1) * Math.min(1, before!.until - i), 0);
      for (const by of ['hour', 'day'] as const) {
        const { columns, entries, over, earlier } = against(on, range, now, by);
        expect([range, by, cost(earlier)]).toEqual([range, by, expect.closeTo(byHand, 6)]);
        expect([over, each(on, entries, columns).reduce((a, b) => a + b, 0)]).toEqual([[], expect.closeTo(byHand, 6)]);
      }
    }
  });
  it('has of its last hour the part that is over of the one that is counted now', () => {
    const on = steady('2026-12-21T08:00:00Z', '2026-12-28T16:15:00Z'), now = Date.parse('2026-12-28T16:20:00Z');
    const { columns, entries, cells, earlier } = against(on, 'today', now, 'hour');
    // It was read up to 08:15. 07:00 is an odd hour of the report, 08:00 an even one, and of its $3 it has a quarter.
    expect([each(on, entries, columns).slice(-2), cells.at(-1), earlier.find(e => e.hour === h(27, 8))!.cost]).toEqual([[1, 0.75], { from: h(27, 8), until: h(27, 8.25) }, [2500, 5000]]);
    // The money of an hour is a whole number, a part of it need not be: it is rounded where it is written, not here.
    const odd = tallyOf({ ...reportOf([session({ project: 'krepi', hours: [[h(27, 8), 0.0001, 0.0002]] })]), at: t(h(28, 8.25)), readAt: null });
    expect(pickBefore(odd, {}, chosenOf('today', clockOf(odd.report, now)).before!)[0].cost).toEqual([0.25, 0.5]);
  });
  it('is of the same projects, accounts and kind of session', () => {
    const on = steady('2026-12-21T08:00:00Z', '2026-12-28T16:00:00Z'), now = Date.parse('2026-12-28T16:20:00Z'), sum = (f: Filter) => cost(against(on, '2026-12-24', now, 'day', f).earlier);
    expect([sum({}), sum({ source: 'main' }), sum({ source: 'agents' }), sum({ accounts: ['账号 2'] }), sum({ projects: ['kalyx'] })]).toEqual([64, 32, 32, 16, 0]);
    expect(against(on, '2026-12-24', now, 'day').entries.filter(isTask).every(e => e.day === '2026-12-24')).toBe(true);
  });
  it('says nothing of a cell for which the report does not reach back, or not to its beginning', () => {
    // From 12-21 on, and 7 days from 08:00: against the first ones there is nothing, and against today what began on 12-21 at 00:00.
    const { cells } = setAgainst([], chosenOf('d7', clockOf(tally.report, NOW)).before!, cellsIn(tally, { from: h(21, 8), to: h(28, 9) }, 'day'));
    expect([cells.slice(0, 7), cells[7]]).toEqual([Array(7).fill('unread'), { from: 0, until: expect.closeTo(8 + 200 / 3600, 6) }]);
    const late = setAgainst([], chosenOf('2026-12-22T09/', clockOf(tally.report, NOW)).before!, cellsIn(tally, { from: h(22, 9), to: h(28, 9) }, 'day'));
    expect(late.cells[0]).toBe('unread');
    expect(setAgainst([], chosenOf('2026-12-22', clockOf(tally.report, NOW)).before!, cellsIn(tally, { from: h(22), to: h(23) }, 'hour')).cells[0]).toEqual({ from: 0, until: 1 });
  });
  it('puts the days that a month has more beside the others, and has none against those that it has less', () => {
    const on = steady('2027-01-29T08:00:00Z', '2027-05-10T16:14:00Z'), now = Date.parse('2027-05-10T16:20:00Z');
    const april = against(on, '2027-04-01T00/2027-04-30T24', now, 'day'), sum = each(on, april.entries, april.columns);
    const march = pick(on, { from: on.dayAt.indexOf('2027-03-01'), to: on.dayAt.indexOf('2027-04-01') });
    expect([sum.length, new Set(april.over.map(e => e.day)), cost(april.earlier)]).toEqual([30, new Set(['2027-03-31']), cost(march)]);
    expect(sum.reduce((a, b) => a + b, 0) + cost(april.over)).toBeCloseTo(cost(march), 6);
    expect(cost(april.over)).toBeGreaterThan(0);
    const short = against(on, '2027-03-01T00/2027-03-31T24', now, 'day');
    expect([short.over, short.cells.map(c => (typeof c === 'string' ? c : 'read'))]).toEqual([[], [...Array(28).fill('read'), 'none', 'none', 'none']]);
  });
  it('has none against the hour that the day before did not have, and one against both of an hour that comes twice', () => {
    const spring = steady('2027-01-29T08:00:00Z', '2027-03-16T16:14:00Z'), autumn = steady('2027-09-01T07:00:00Z', '2027-11-09T17:14:00Z');
    const after = against(spring, '2027-03-15', Date.parse('2027-03-16T16:20:00Z'), 'hour'), twice = against(autumn, '2027-11-07', Date.parse('2027-11-09T17:20:00Z'), 'hour');
    expect([after.cells.length, after.cells.map(String).indexOf('none')]).toEqual([24, 2]);
    // The first 01:00 has nothing against it, the second one all of it: so it is in the sum once.
    expect([twice.cells.length, twice.cells.map(String).flatMap((c, i) => (c === 'none' ? [i] : []))]).toEqual([25, [1]]);
  });
});

describe('Antigravity beside Claude Code', () => {
  const T02 = 'krepi/0.1/F00/T02', T01 = 'krepi/0.1/F00/T01', T03 = 'krepi/0.1/F00/T03', both = tallyOf(wide), alone = tallyOf(sample);
  const sum = (f: Filter = {}, unit: Unit = 'cost', on = both) => amountOf(on, sumOf(pick(on, f)), unit), its: Filter = { product: 'antigravity' };
  const near = (v: number) => expect.closeTo(v, 6), taskOf = (task: string, on = both) => detailOf(on, on.sessions.filter(s => s.task === task));

  it('is one sum with it in money and in tokens that came out, and each product has its own part of that', () => {
    expect([sum(its)!.total, sum(its)!.agents, sum(its, 'output')!.total]).toEqual([52, 6, 52 * 20_000]);
    for (const unit of ['cost', 'output'] as const) {
      expect(sum({ product: 'claude' }, unit)).toEqual(sum({}, unit, alone));
      expect(sum({}, unit)!.total).toBeCloseTo(sum({}, unit, alone)!.total + sum(its, unit)!.total, 6);
    }
    expect([sum({ ...its, accounts: ['Antigravity 2'] })!.total, sum({ product: 'claude', accounts: ['Antigravity 2'] }), sum({ ...its, projects: ['krino'] })!.total, sum({ ...its, source: 'agents' })!.total]).toEqual([8, undefined, 25, 6]);
  });
  it('is never added to it in percent of a week, nor one group of models to the other', () => {
    const [claude, gemini, others] = QUOTAS.map(quota => { const on = ofQuota(both, quota); return [sum({ unit: 'week' }, 'week', on), sum({}, 'week', on)]; });
    // Whatever is among the entries, the sum is of the one quota.
    expect(claude).toEqual(Array(2).fill(sum({}, 'week', alone)));
    // $40 at $12 a percent, and $3 of an account of which nobody can say; $5 at $5, and $4 of one.
    expect(gemini).toEqual(Array(2).fill({ main: near(34 / 12), agents: near(6 / 12), total: near(40 / 12), unread: ['Antigravity 2'] }));
    expect(others).toEqual(Array(2).fill({ main: near(1), agents: 0, total: near(1), unread: ['Antigravity 1'] }));
  });
  it('has no 0 percent where the readings are too few, and nothing at all where it was not used', () => {
    const on = ofQuota(both, 'gemini'), of = (f: Filter) => sum({ ...f, unit: 'week' }, 'week', on);
    expect(of({ accounts: ['Antigravity 2'] })).toEqual({ main: 0, agents: 0, total: 0, unread: ['Antigravity 2'] });
    expect([of({ accounts: ['账号 1'] }), of({ projects: ['koine'] })]).toEqual([undefined, undefined]);
  });
  it('gives a task all that was done for it, with what is not added up by product', () => {
    const [own, all, bare] = [taskOf(T02, alone), taskOf(T02), taskOf(T01)], cost = (d: typeof all) => amountOf(both, sumOf(d.entries), 'cost')!.total;
    expect([cost(all) - cost(own), all.sessions.map(s => s.work), all.accounts]).toEqual([near(18), ['main', 'proof', 'review', 'review', 'other'], ['账号 1', '账号 2', 'Antigravity 1', 'Antigravity 2']]);
    // It took as long as its own sessions, not as its reviews.
    expect([all.first, all.last]).toEqual([own.first, own.last]);
    expect([all.by[0], all.by.length]).toEqual([own.by[0], 2]);
    expect(all.by[1]).toEqual({ product: 'antigravity', requests: [90, 0], tokens: [1_800_000, 360_000, 54_000_000], cost: [near(5.4), near(5.4), near(7.2)], context: 160_000 });
    expect([cost(bare), bare.first, bare.by.map(p => p.product), taskOf(T03).sessions.map(s => s.account)]).toEqual([4, t(h(25, 9) + 0.2), ['antigravity'], ['账号 2', 'Antigravity 1']]);
  });
  it('counts the sessions that did the work, and says what was done beside them', () => {
    const now = totalsOf(both, both.entries, 'cost'), was = totalsOf(alone, alone.entries, 'cost');
    expect([now.tasks!.total - was.tasks!.total, now.leads!.total - was.leads!.total]).toEqual([near(45), near(7)]);
    expect(now.count).toEqual({ tasks: was.count.tasks + 2, sessions: was.count.sessions + 1, projects: was.count.projects + 1 });
    expect(now.beside).toMatchObject({ tasks: { alone: false, by: [{ product: 'antigravity', amount: { total: 22 }, reviews: false }] }, leads: { alone: false, by: [{ product: 'antigravity', amount: { total: 2 }, reviews: true }] } });
    expect([was.beside, totalsOf(tallyOf(second), pick(tallyOf(second), { projects: ['krino'] }), 'cost')]).toMatchObject([{}, { count: { sessions: 0, projects: 0 }, beside: { leads: { alone: true } } }]);
  });
  it('has a review by Claude Code beside them too, by itself, and no session of its own in it', () => {
    const was = totalsOf(both, both.entries, 'cost'), on = tallyOf(reviewed(wide)), now = totalsOf(on, on.entries, 'cost'), [own, all] = [taskOf(T02), taskOf(T02, on)];
    expect([now.tasks!.total - was.tasks!.total, now.leads!.total - was.leads!.total, now.before, now.count.sessions]).toEqual([near(8), near(2), was.before, was.count.sessions]);
    expect(now.beside).toMatchObject({
      tasks: { alone: false, by: [{ product: 'claude', amount: { total: 8 }, reviews: true }, { product: 'antigravity', amount: { total: 22 }, reviews: false }] },
      leads: { alone: false, by: [{ product: 'claude', amount: { total: 2 }, reviews: true }, { product: 'antigravity', amount: { total: 2 }, reviews: true }] },
    });
    expect([all.sessions.length - own.sessions.length, all.first, all.last]).toEqual([1, own.first, own.last]);
  });
  it('has of a project what its own session used before its first task, and a review is none of that', () => {
    const [krino] = lanesOf(both, both.entries, whole(both), 'cost', ['krino']);
    expect([krino.all.total, krino.early?.total, krino.cells.map(a => a?.total ?? 0), both.opened.get('krino')]).toEqual([7, 4, [0, 0, 0, 0, 0, 6, 0, 1], h(27, 10)]);
  });
  it('has its phases beside the others, each of its quota', () => {
    const of = (f: Filter, on = both) => pickSteps(on, f).map(s => [s.session.task, s.phase, s.quota]);
    expect(of(its)).toEqual([[T02, 'review', 'gemini'], [H00, 'implementing', 'gemini'], [H00, 'review', '3p']]);
    expect([of({ ...its, unit: 'week' }), of({ unit: 'week' }, ofQuota(both, '3p')), of({ product: 'claude' })]).toEqual([[], [[H00, 'review', '3p']], pickSteps(alone, {}).map(s => [s.session.task, s.phase, s.quota])]);
  });
  it.each(['all', 'claude', 'antigravity'] as const)('stands in the stretch before cell by cell as in all of it: %s', product => {
    const on = ofQuota(both, product === 'antigravity' ? 'gemini' : 'claude'), clock = clockOf(on.report, NOW);
    for (const range of ['today', '2026-12-27', '2026-12-26T00/2026-12-27T24', '2026-12-25T07/2026-12-26T16']) for (const unit of ['cost', 'week', 'output'] as const) for (const by of ['hour', 'day'] as const) {
      const { from, to, before } = chosenOf(range, clock), cells = cellsIn(on, { from, to: to ?? Infinity }, by), earlier = pickBefore(on, { product, unit }, before!), { entries, over } = setAgainst(earlier, before!, cells);
      expect([range, unit, by, over, courseOf(on, entries, cells, unit).reduce((n, a) => n + (a?.total ?? 0), 0)]).toEqual([range, unit, by, [], near(amountOf(on, sumOf(earlier), unit)?.total ?? 0)]);
      if (product === 'all' && unit !== 'week') expect(earlier.length).toBe((['claude', 'antigravity'] as const).reduce((n, p) => n + pickBefore(on, { product: p, unit }, before!).length, 0));
    }
  });
  it('is not there where the report has none of it by session, and then all is as it was', () => {
    for (const report of [sample, { ...second, antigravity: null }, { ...second, antigravity: { ...second.antigravity!, sessions: [] } }]) {
      const on = tallyOf(report);
      expect([hasAntigravity(on), on.entries.length, on.quota]).toEqual([false, alone.entries.length, 'claude']);
    }
    expect(hasAntigravity(both)).toBe(true);
  });
});

describe('what belongs to no task and to no project', () => {
  // 991 and 9, 989 and 11, 990 and 10 of 1,000.
  it.each([[991, 9, false], [989, 11, true], [990, 10, false]])('%d beside %d', (known, cost, much) => {
    const { share, ...rest } = strayOf(tallyOf(reportOf([session({ project: 'krepi', hours: [[1, known, 0]] })], { others: { sessions: 2, cost: cost * 10_000 } })));
    expect(rest).toEqual({ sessions: 2, cost, much });
    expect(share).toBeCloseTo(cost / 1000, 9);
  });
  it('is much where that of the two products is, and that of neither alone', () => {
    const of = (claude: number, antigravity: number) => strayOf(tallyOf({ ...second, sessions: [session({ project: 'krepi', hours: [[1, 500, 0]] })], others: { sessions: 2, cost: claude * 10_000 }, antigravity: { ...second.antigravity!, sessions: [there({ project: 'krepi', hours: [[2, 0, 490]] })], others: { sessions: 3, cost: antigravity * 10_000 } } }));
    expect([of(6, 0).much, of(0, 6).much, of(6, 6)]).toEqual([false, false, { sessions: 5, cost: 12, share: expect.closeTo(12 / 1_002, 9), much: true }]);
  });
  it('is nothing of nothing', () => expect(strayOf(tallyOf(reportOf([])))).toEqual({ sessions: 0, cost: 0, share: 0, much: false }));
});

it('makes the sample as its words say', () => {
  const s = tallyOf(sample);
  expect([s.report.at, s.days.length, s.entries.every(e => e.day !== undefined)]).toEqual([AT, 8, true]);
  expect(strayOf(s).much).toBe(false);
});

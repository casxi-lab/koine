// The rules and the cases of progress/data/koine-0.4/a01-t03-quota.tsv (koine/0.4/A01/T03 D4), each case named after its row,
// and both sides of each limit. The numbers are invented; the time is given.

import { describe, expect, it } from 'vitest';
import { comingOf, DAY, farApart, fiveOf, forecast, hasRoom, HOUR, risesOf, spansOf, usedAt, type Course, type Forecast, type Reading } from '../../shared/usage/forecast.ts';

const NOW = Date.parse('2026-12-25T12:00:00Z');
const H = (hours: number) => NOW + hours * HOUR;
const time = (t: number | undefined) => t && new Date(t).toISOString().slice(5, 16);

/** The 49 readings that end with `used`, from what each hour before it used, the last first; before these it was used at the same pace as in the last of them. */
function hoursOf(used: number, rises: readonly number[]): number[] {
  const out = [used];
  for (let i = 0; out.length < 49; i++) out.push(Math.max(0, Math.round((out[i] - (rises[i] ?? rises.at(-1)!)) * 10) / 10));
  return out.reverse();
}
const every = (n: number, rise: number) => Array.from({ length: n }, () => rise);
/** A reading of now. `rises` as above; null: only the last hours are known, as many as `known` says. */
function reading(used: number, resets: number | null, rises: readonly number[], more: Partial<Reading> = {}): Reading {
  return { used, resets, at: NOW, hours: hoursOf(used, rises), why: null, last: null, ...more };
}
const only = (hours: readonly (number | null)[], known: number) => hours.map((h, i) => (i < 48 - known ? null : h));
/** Where the two courses lead: to a time, or to so much; `none`: nothing was used in the last 6 hours. */
const said = (r: Reading) => {
  const { state, day, six, busy } = forecast(r, NOW);
  const lead = (c: Course | undefined) => (c?.out ? time(c.out) : c?.end && Math.round(c.end * 10) / 10);
  return { state, day: lead(day), six: six?.pace === 0 ? 'none' : lead(six), busy };
};

describe('五种之一 照自己的速度', () => {
  it('writes one time, for the two paces lead to much the same', () => {
    // 6 in the last 6 hours, 21.6 in the 24.
    const r = reading(41.7, H(120), [...every(6, 1), ...every(15, 0.9), ...every(3, 0.7), 0.9]);
    const f = forecast(r, NOW);
    expect(f.day!.pace).toBeCloseTo(0.9, 9);
    expect(f.state).toBe('runs-out');
    expect((f.day!.out! - NOW) / HOUR).toBe(64.75); // 58.3 / 0.9 = 64.8, to the quarter; 2 days and 17 hours
    expect(f.six).toBeUndefined(); // 58.3 hours: 6.5 apart, and a quarter of the later is 16.2
  });
});

describe('五种之二 差得多，两个都写', () => {
  it('writes both', () => {
    const r = reading(76.2, H(120), [...every(5, 2), 1.7, ...every(16, 0.6), 0.5, 0, 0.6]); // 11.7 in the last 6 hours, 21.8 in the 24
    const f = forecast(r, NOW);
    expect([f.state, f.day!.pace.toFixed(2), f.six!.pace.toFixed(2)]).toEqual(['runs-out', '0.91', '1.95']);
    expect([time(f.day!.out), time(f.six!.out)]).toEqual(['12-26T14:15', '12-26T00:15']); // 26.2 and 12.2 hours from now
  });
  it('at least 3 hours, and at least a quarter of what is left until the later one', () => {
    for (const [first, later, said] of [
      [8, 11, true], [8.01, 11, false], [9, 12, true], [9.1, 12, false], [0, 2.99, false], [30, 40, true], [30.1, 40, false], [90, 100, false],
    ] as const) {
      expect(farApart(H(first), H(later), H(120), NOW), `${first} ${later}`).toBe(said);
      expect(farApart(H(later), H(first), H(120), NOW)).toBe(said);
    }
  });
  it('and not when neither comes before the week ends', () => {
    expect(farApart(H(121), H(300), H(120), NOW)).toBe(false);
    expect(farApart(H(121), Infinity, H(120), NOW)).toBe(false);
    expect(farApart(H(119), H(300), H(120), NOW)).toBe(true);
    expect(farApart(H(119), Infinity, H(120), NOW)).toBe(true);
    expect(farApart(Infinity, Infinity, null, NOW)).toBe(false);
  });
});

describe('五种之三 刚开始用', () => {
  it('cannot tell yet, and both courses are there for the small print', () => {
    const r = reading(5.3, H(144), [1.1, 1, 1.1, 1, 1.1, 0]); // 5 hours, 5.3 in all
    const f = forecast(r, NOW);
    expect([f.state, f.busy, f.known]).toEqual(['new', 5, 24]);
    expect([Math.round(f.day!.end!), time(f.six!.out)]).toEqual([37, '12-29T23:15']); // 5.3 + 144 × 5.3/24; 94.7 / 0.883 = 107.2 hours
    expect(hasRoom(f, H(1000))).toBe(true);
  });
  it('until it was used in 12 of the last 24 hours', () => {
    const r = (busy: number) => said(reading(30, H(144), [...every(busy, 0.1), 0]));
    expect([r(11).state, r(11).busy, r(12).state, r(12).busy]).toEqual(['new', 11, 'lasts', 12]);
  });
  it('and it runs out at no time that would be said for sure', () => {
    const r = reading(60, H(144), [...every(5, 5), 0]); // 25 in 5 hours: at the pace of the 24 it would run out in 38 hours
    const f = forecast(r, NOW);
    expect([f.state, f.day!.out! < f.resets!]).toEqual(['new', true]);
    expect(comingOf([f]).map(c => c.what)).toEqual(['reset']);
    expect(hasRoom(f, H(100))).toBe(true);
  });
});

describe('五种之四 没有读数', () => {
  const last = { used: 68.1, at: H(-8) };
  it('says why, and what was read last', () => {
    for (const why of ['expired', 'closed', 'unreadable', 'old', 'none'] as const) {
      expect(forecast({ used: null, resets: null, at: null, hours: null, why, last }, NOW)).toEqual({ state: 'unread', why, last });
    }
    expect(forecast({ used: null, resets: null, at: null }, NOW)).toEqual({ state: 'unread', why: 'none' });
  });
  it('is what a reading becomes after 15 minutes, and nothing is worked out from it', () => {
    const r = reading(50, H(100), [0.5]);
    expect(forecast(r, NOW + 15 * 60_000).state).toBe('lasts');
    expect(forecast(r, NOW + 15 * 60_000 + 1)).toEqual({ state: 'unread', why: 'old', last: { used: 50, at: NOW } });
  });
  it('counts for no account that has room, and has no line', () => {
    const r: Reading = { used: null, resets: null, at: null, hours: null, why: 'expired', last };
    const f = forecast(r, NOW);
    expect([hasRoom(f, NOW), hasRoom(f, H(1000)), comingOf([f]), usedAt(r, f, H(-20), NOW)]).toEqual([false, false, [], { what: 'unread' }]);
  });
});

describe('五种之五 没有登录', () => {
  it('is a state of its own', () => {
    const last = { used: 100, at: H(-150) };
    expect(forecast({ used: null, resets: null, at: null, hours: null, why: 'signed-out', last }, NOW)).toEqual({ state: 'signed-out', why: 'signed-out', last });
    expect(forecast({ used: null, resets: null, at: null, why: 'signed-out' }, NOW)).toEqual({ state: 'signed-out', why: 'signed-out' });
  });
});

describe('另有', () => {
  it('够用到重置', () => {
    const r = said(reading(28.8, H(144), [0.2]));
    expect([r.state, r.day, r.six]).toEqual(['lasts', 57.6, undefined]); // 28.8 + 144 × 0.2
  });
  it('几乎用完, from 98', () => {
    expect(forecast(reading(99.6, H(42), [0.1]), NOW)).toEqual({ state: 'gone', used: 99.6, at: NOW, resets: H(42), even: 75 });
    expect([98, 97.9].map(used => forecast(reading(used, H(144), [1]), NOW).state)).toEqual(['gone', 'runs-out']);
  });
  it('接近上限, from 80', () => {
    const r = said(reading(85, H(24), Array.from({ length: 24 }, (_, i) => (i % 2 ? 0.1 : 0)))); // 1.2 in 24 hours
    expect([r.state, r.day, r.six]).toEqual(['near', 86.2, undefined]);
    expect([80, 79.9].map(used => forecast(reading(used, H(24), [0.1]), NOW).state)).toEqual(['near', 'lasts']);
    expect([100, 80, 79.9].map(used => fiveOf(used, H(2), NOW))).toEqual(['near', 'near', 'lasts']);
  });
  it('没有在用, three cases, as the collector tells of them', () => {
    // Without a reset, or with one that is always 7 days ahead, which the collector leaves out; and so of the 5 hours.
    const f = forecast(reading(0, null, [0]), NOW);
    expect(f).toEqual({ state: 'unused', used: 0, at: NOW });
    expect([hasRoom(f, NOW), comingOf([f])]).toEqual([true, []]);
    expect([fiveOf(0, null, NOW), fiveOf(0.3, H(4), NOW), fiveOf(12, H(0), NOW)]).toEqual(['unused', 'lasts', 'reset']);
  });
  it('一周中间归零', () => {
    // Given anew 4 hours ago, before its time, and used until then: 19 hours of the 24.
    const hours = [...hoursOf(60, [0.5]).slice(5), 0, 0, 0, 0, 0];
    expect(said({ ...reading(0, H(72), [0]), hours })).toEqual({ state: 'lasts', day: 28.5, six: undefined, busy: 19 });
  });
  it('刚重置，等新读数', () => {
    const r = reading(98.5, H(0) + 60_000, [1]);
    expect(forecast(r, NOW).state).toBe('gone');
    expect(forecast(r, NOW + 60_000)).toEqual({ state: 'reset', at: NOW, last: { used: 98.5, at: NOW } }); // nothing that is used now, no part of the week, no course
    const f = forecast(r, NOW + 60_000);
    expect([hasRoom(f, NOW + 60_000), usedAt(r, f, H(-1), NOW + 60_000), usedAt(r, f, H(1), NOW + 60_000)]).toEqual([true, { what: 'read', used: 97.5 }, { what: 'unread' }]);
  });
  it('只有一个在重置之前', () => {
    const r = reading(50, H(100), [...every(6, 1.5), ...every(18, 0.1), 0.1]); // 9 + 1.8 in 24 hours: 0.45 an hour; 1.5 in the last 6
    expect(said(r)).toEqual({ state: 'lasts', day: 95, six: '12-26T21:15', busy: 24 }); // 50 / 1.5 = 33.3 hours
  });
  it('近 6 小时没有用', () => {
    const r = reading(70, H(120), [...every(6, 0), ...every(18, 1)]); // 18 in 24 hours: 30 / 0.75 = 40 hours
    expect(said(r)).toEqual({ state: 'runs-out', day: '12-27T04:00', six: 'none', busy: 18 });
  });
  it('归零之后再涨', () => {
    expect(risesOf([60, 0, 5])).toEqual([0, 5]);
    expect(risesOf([60, 57, 60])).toEqual([0, 3]); // 3 points down are a new quota
    expect(risesOf([60, 57.1, 60, 60.2])).toEqual([0, 0, 0.2]); // and less is not
    expect(risesOf([42.3, 39.3, 40])).toEqual([0, 0.7]); // in tenths, where 42.3 − 39.3 is 3
  });
  it('抖动', () => {
    const wavers = Array.from({ length: 49 }, (_, i) => (i % 2 ? 39.6 : 40));
    expect(risesOf(wavers).every(r => r === 0)).toBe(true);
    expect(forecast({ ...reading(40, H(100), [0]), hours: wavers }, NOW)).toMatchObject({ busy: 0, day: { pace: 0 } });
  });
  it('读数不够', () => {
    const r = reading(30, H(100), [0.5]);
    const eight = forecast({ ...r, hours: only(r.hours!, 8) }, NOW);
    expect([eight.state, eight.known, eight.known6, eight.busy, eight.day!.pace, eight.six!.pace]).toEqual(['new', 8, 6, 8, 0.5, 0.5]);
    // Of the last 6 hours 2 are known, or 3: 0.5 before, 3 an hour in the last ones.
    const six = (known: number) => {
      const hours = hoursOf(30, [...every(known, 3), 0.5]).map((h, i) => (i < 48 - known && i > 41 ? null : h));
      return forecast({ ...r, hours }, NOW).six;
    };
    expect([six(2), six(3)?.pace]).toEqual([undefined, 3]);
    expect(forecast({ ...r, hours: every(49, 0).map((_, i) => (i === 48 ? 30 : null)) }, NOW)).toMatchObject({ state: 'new', known: 0, busy: 0 });
  });
  it('旧版的报告', () => {
    for (const used of [30, 99.6, 0]) {
      const f = forecast({ used, resets: H(84), at: NOW }, NOW);
      expect(f).toEqual({ state: 'plain', used, at: NOW, resets: H(84), even: 50 });
      expect(usedAt({ used, resets: H(84), at: NOW }, f, H(10), NOW)).toEqual({ what: 'unsaid' });
    }
    expect(forecast({ used: 30, resets: H(-1), at: NOW }, NOW).state).toBe('reset');
    expect(forecast({ used: null, resets: null, at: null, why: 'expired' }, NOW).state).toBe('unread');
  });
});

describe('规则', () => {
  it('涨了多少: what is not known counts neither for the rise nor for the hours', () => {
    expect(risesOf([10, null, 14, 15, null, null, 2, 3])).toEqual([null, null, 1, null, null, null, 1]);
    expect(risesOf([10, 12, null, 11, 12.5])).toEqual([2, null, null, 0.5]); // 12 stands as the highest
  });
  it('用完的时刻: to the quarter of an hour, never one that is past the reset', () => {
    const at = (resets: number) => forecast(reading(50, resets, [2]), NOW).day; // 25 hours
    expect(at(H(26))).toEqual({ pace: 2, out: H(25) });
    expect(at(H(25))).toEqual({ pace: 2, end: 100 });
    const late = reading(50.2, H(24.95), [2]); // 24.9 hours: the nearest quarter is 25, which is past it
    expect(forecast(late, NOW).day!.out).toBe(H(24.75));
  });
  it('均匀进度的刻度: of the 7 days before the reset, and none without one', () => {
    expect([168, 84, 0.5].map(h => forecast(reading(10, H(h), [0.1]), NOW).even!.toFixed(1))).toEqual(['0.0', '50.0', '99.7']);
    expect(forecast(reading(10, H(169), [0.1]), NOW).even).toBe(0);
    expect(forecast(reading(10, null, [0.1]), NOW)).not.toHaveProperty('even');
  });
  it('没有重置时刻而在用的: it runs out at some time, and what is left at the end nothing says', () => {
    expect(forecast(reading(50, null, [0.5]), NOW)).toMatchObject({ state: 'runs-out', day: { pace: 0.5, out: H(100) } });
    expect(forecast(reading(50, null, [0]), NOW).day).toEqual({ pace: 0 });
  });
});

describe('还能用几个 Claude 账号, and what comes', () => {
  const list: Forecast[] = [
    forecast(reading(99.2, H(48), [0.1]), NOW), // nearly gone: from its reset on
    forecast(reading(50, H(100), [1]), NOW), // runs out in 50 hours
    forecast(reading(5, H(144), [1, 1, 1, 1, 1, 0]), NOW), // new
    forecast({ used: null, resets: null, at: null, why: 'expired' }, NOW),
    forecast(reading(30, H(150), [0.1]), NOW), // lasts
  ];
  it('one span after another', () => {
    expect(list.map(f => f.state)).toEqual(['gone', 'runs-out', 'new', 'unread', 'lasts']);
    expect(spansOf(list, NOW, NOW + 7 * DAY)).toEqual([
      { from: NOW, to: H(48), who: [1, 2, 4] }, { from: H(48), to: H(50), who: [0, 1, 2, 4] }, { from: H(50), to: H(100), who: [0, 2, 4] },
      { from: H(100), to: H(168), who: [0, 1, 2, 4] },
    ]);
    expect(spansOf([], NOW, H(168))).toEqual([{ from: NOW, to: H(168), who: [] }]);
  });
  it('the first first; of one that is not read nothing', () => {
    expect(comingOf(list).map(c => [(c.at - NOW) / HOUR, c.who, c.what])).toEqual([
      [48, 0, 'reset'], [50, 1, 'out'], [100, 1, 'reset'], [144, 2, 'reset'], [150, 4, 'reset'],
    ]);
  });
});

describe('at a time', () => {
  it('what was read, what the pace leads to, and the next week', () => {
    const r = reading(50, H(100), [1], { at: NOW - 60_000 });
    const f = forecast(r, NOW);
    const at = (t: number) => usedAt(r, f, t, NOW);
    expect([at(H(-1)), at(H(-2) - 60_000), at(H(-2)), at(NOW)]).toEqual([
      { what: 'read', used: 49 }, { what: 'read', used: 48 }, { what: 'read', used: 48 }, { what: 'read', used: 50 }]);
    expect((at(H(10)) as { used: number }).used).toBeCloseTo(60, 1);
    expect([at(H(60)), at(H(100)), at(H(-49))]).toEqual([{ what: 'course', used: 100 }, { what: 'next' }, { what: 'unread' }]);
    expect(usedAt(reading(99, H(100), [1]), forecast(reading(99, H(100), [1]), NOW), H(10), NOW)).toEqual({ what: 'unsaid' });
  });
});

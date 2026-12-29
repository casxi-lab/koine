// The stretches of time that the usage is counted of (shared/usage/range.ts, koine/0.4/A03/T04 D1, D2): a case at least for each line of the frozen list
// progress/data/koine-0.4/a03-t04-ranges.tsv, the days on which the clocks change, months of different length, and a report that stands
// still or has not come so far. Every moment is written as the clocks of Los Angeles show it.

import { describe, expect, it } from 'vitest';
import { HOUR } from '../../shared/usage/forecast.ts';
import { chosenOf, clockOf, customOf, dayRange, endOf, endsOf, pickedOf, rangeOf, stepOf, stretchText, wordsOf, type Clock, type Range } from '../../shared/usage/range.ts';

/** A moment by the clocks there; of an hour that they show twice the first, `again` the second. */
const LA = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles', dateStyle: 'short', timeStyle: 'short' });
const show = (t: number): string => LA.format(t);
function at(text: string, again = false): number {
  const found = [7, 8].map(behind => Date.parse(`${text.replace(' ', 'T')}:00Z`) + behind * HOUR).filter(t => show(t) === text);
  if (found.length === 0) throw new Error(`the clocks never show ${text}`);
  return found[again ? found.length - 1 : 0];
}
/** The reader has the report some minutes after it was worked out, and neither is at a full hour. */
const clock = (now: string | number, counted: string | number, from = '2026-10-01 00:00'): Clock => {
  const iso = (t: string | number) => new Date(typeof t === 'number' ? t : at(t)).toISOString();
  return clockOf({ from: iso(from), at: iso(counted), readAt: iso(counted) }, typeof now === 'number' ? now : at(now));
};
const shown = (c: Clock, hour: number | undefined): string => (hour === undefined ? 'now' : show(Math.round(c.zero + hour * HOUR)));
/** From, to, and how far it is counted; then the stretch before. */
function spans(range: Range, c: Clock): string[] {
  const { from, to, until, before } = chosenOf(range, c);
  return [...[from, to, until].map(h => shown(c, h)), ...(before ? [before.from, before.until].map(h => shown(c, h)) : [])];
}
/** One step back, and on again from there. */
function backAndOn(range: Range, c: Clock): (Range | undefined)[] {
  const back = stepOf(range, -1, c);
  return [back?.range, back && stepOf(back.range, 1, c, back.was)?.range];
}

const MONDAY = clock('2026-12-28 08:12', '2026-12-28 08:03');

describe('each stretch that can be chosen', () => {
  it.each<[range: Range, spans: string[], back: Range, on: Range]>([
    ['today', ['2026-12-28 00:00', 'now', '2026-12-28 08:03', '2026-12-27 00:00', '2026-12-27 08:03'], '2026-12-27', 'today'],
    ['week', ['2026-12-28 00:00', 'now', '2026-12-28 08:03', '2026-12-21 00:00', '2026-12-21 08:03'], '2026-12-21T00/2026-12-27T24', 'week'],
    ['d7', ['2026-12-21 08:00', 'now', '2026-12-28 08:03', '2026-12-14 08:00', '2026-12-21 08:03'], '2026-12-14T08/2026-12-21T08', 'd7'],
    // The clocks were put back on 11-01 between the two.
    ['d30', ['2026-11-28 08:00', 'now', '2026-12-28 08:03', '2026-10-29 09:00', '2026-11-28 08:03'], '2026-10-29T09/2026-11-28T08', 'd30'],
    ['month', ['2026-12-01 00:00', 'now', '2026-12-28 08:03', '2026-11-01 00:00', '2026-11-28 08:03'], '2026-11-01T00/2026-11-30T24', 'month'],
    ['h24', ['2026-12-27 08:00', 'now', '2026-12-28 08:03', '2026-12-26 08:00', '2026-12-27 08:03'], '2026-12-26T08/2026-12-27T08', 'h24'],
    // A day, some days and a month, from midnight to midnight.
    ['2026-12-24', ['2026-12-24 00:00', '2026-12-25 00:00', '2026-12-25 00:00', '2026-12-23 00:00', '2026-12-24 00:00'], '2026-12-23', '2026-12-24'],
    ['2026-12-20T00/2026-12-23T24', ['2026-12-20 00:00', '2026-12-24 00:00', '2026-12-24 00:00', '2026-12-16 00:00', '2026-12-20 00:00'], '2026-12-16T00/2026-12-19T24', '2026-12-20T00/2026-12-23T24'],
    ['2026-11-01T00/2026-11-30T24', ['2026-11-01 00:00', '2026-12-01 00:00', '2026-12-01 00:00', '2026-10-01 00:00', '2026-11-01 00:00'], '2026-10-01T00/2026-10-31T24', '2026-11-01T00/2026-11-30T24'],
    // From an hour to an hour, and up to now, which is as many hours as up to the end of this one.
    ['2026-12-26T09/2026-12-27T15', ['2026-12-26 09:00', '2026-12-27 15:00', '2026-12-27 15:00', '2026-12-25 03:00', '2026-12-26 09:00'], '2026-12-25T03/2026-12-26T09', '2026-12-26T09/2026-12-27T15'],
    ['2026-12-26T09/', ['2026-12-26 09:00', 'now', '2026-12-28 08:03', '2026-12-24 09:00', '2026-12-26 08:03'], '2026-12-24T09/2026-12-26T09', '2026-12-26T09/'],
  ])('%s', (range, expected, back, on) => {
    expect(spans(range, MONDAY)).toEqual(expected);
    expect(backAndOn(range, MONDAY)).toEqual([back, on]);
  });
  it('all: from where the report begins, with nothing before it and no step', () => {
    expect(spans('all', MONDAY)).toEqual(['2026-10-01 00:00', 'now', '2026-12-28 08:03']);
    expect([stepOf('all', -1, MONDAY), stepOf('all', 1, MONDAY)]).toEqual([undefined, undefined]);
  });
  it('the day that is today is the same as today', () => {
    expect(spans('2026-12-28', MONDAY)).toEqual(spans('today', MONDAY));
    expect([chosenOf('2026-12-28', MONDAY).time, stepOf('2026-12-28', 1, MONDAY), backAndOn('2026-12-28', MONDAY)]).toEqual(['today', undefined, ['2026-12-27', 'today']]);
    expect(chosenOf('2026-12-27', MONDAY).time).toBe('custom');
  });
  it('one that goes on beyond now is counted up to the report, and the one before it to the same place', () => {
    expect(spans('2026-12-25T00/2026-12-30T24', MONDAY)).toEqual(['2026-12-25 00:00', '2026-12-31 00:00', '2026-12-28 08:03', '2026-12-19 00:00', '2026-12-22 08:03']);
    expect(spans('2026-12-26T09/2026-12-29T09', MONDAY)).toEqual(['2026-12-26 09:00', '2026-12-29 09:00', '2026-12-28 08:03', '2026-12-23 09:00', '2026-12-25 08:03']);
    expect(spans('2026-12-01T00/2026-12-31T24', MONDAY)).toEqual(['2026-12-01 00:00', '2027-01-01 00:00', '2026-12-28 08:03', '2026-11-01 00:00', '2026-11-28 08:03']);
    for (const range of ['2026-12-25T00/2026-12-30T24', '2026-12-26T09/2026-12-29T09']) {
      expect(stepOf(range, 1, MONDAY)).toBeUndefined();
      expect(backAndOn(range, MONDAY)[1]).toBe(range);
    }
  });
});

describe('at a full hour', () => {
  const sharp = clock('2026-12-28 08:00', '2026-12-28 08:00');
  it('the stretches begin in that hour and end with the one before it', () => {
    expect(spans('today', sharp)).toEqual(['2026-12-28 00:00', 'now', '2026-12-28 08:00', '2026-12-27 00:00', '2026-12-27 08:00']);
    expect(spans('d7', sharp)).toEqual(['2026-12-21 08:00', 'now', '2026-12-28 08:00', '2026-12-14 08:00', '2026-12-21 08:00']);
    expect(spans('2026-12-26T09/', sharp)).toEqual(['2026-12-26 09:00', 'now', '2026-12-28 08:00', '2026-12-24 09:00', '2026-12-26 08:00']);
    expect(backAndOn('d7', sharp)).toEqual(['2026-12-14T08/2026-12-21T08', 'd7']);
  });
});

describe('early on a Monday', () => {
  const c = clock('2026-12-28 00:30', '2026-12-28 00:21');
  it('has a week, a day and 7 days that begin where they are to', () => {
    expect(spans('week', c)).toEqual(['2026-12-28 00:00', 'now', '2026-12-28 00:21', '2026-12-21 00:00', '2026-12-21 00:21']);
    expect(spans('today', c)).toEqual(['2026-12-28 00:00', 'now', '2026-12-28 00:21', '2026-12-27 00:00', '2026-12-27 00:21']);
    expect(spans('d7', c)).toEqual(['2026-12-21 00:00', 'now', '2026-12-28 00:21', '2026-12-14 00:00', '2026-12-21 00:21']);
  });
  it('comes back to what it stepped back from, though both look like whole days now', () => {
    expect(backAndOn('week', c)).toEqual(['2026-12-21T00/2026-12-27T24', 'week']);
    expect(backAndOn('d7', c)).toEqual(['2026-12-14T00/2026-12-20T24', 'd7']);
    expect(backAndOn('h24', c)).toEqual(['2026-12-26', 'h24']);
    expect(backAndOn('today', c)).toEqual(['2026-12-27', 'today']);
    // By an address alone, which does not say what it was stepped back from, it goes on by what it looks like.
    expect(stepOf('2026-12-14T00/2026-12-20T24', 1, c)?.range).toBe('2026-12-21T00/2026-12-27T24');
    expect(stepOf('2026-12-21T00/2026-12-27T24', 1, c)?.range).toBe('week');
  });
  it('has nothing of the new day while the report ends on the old one', () => {
    const behind = clock('2026-12-28 00:10', '2026-12-27 23:55');
    for (const range of ['today', 'week', '2026-12-28']) {
      const { from, until, before } = chosenOf(range, behind);
      expect([until < from, before!.until]).toEqual([true, before!.from]);
    }
    expect(spans('d7', behind)).toEqual(['2026-12-21 00:00', 'now', '2026-12-27 23:55', '2026-12-14 00:00', '2026-12-20 23:55']);
    expect(spans('month', behind)).toEqual(['2026-12-01 00:00', 'now', '2026-12-27 23:55', '2026-11-01 00:00', '2026-11-27 23:55']);
  });
});

describe('months of different length', () => {
  it('begin anew on the first', () => {
    const c = clock('2026-12-01 10:20', '2026-12-01 10:14');
    expect(spans('month', c)).toEqual(['2026-12-01 00:00', 'now', '2026-12-01 10:14', '2026-11-01 00:00', '2026-11-01 10:14']);
    expect(backAndOn('month', c)).toEqual(['2026-11-01T00/2026-11-30T24', 'month']);
  });
  it('end with the last day of the one before, where that has no such day', () => {
    const c = clock('2027-03-31 10:20', '2027-03-31 10:14', '2027-01-29 00:00'), { before } = chosenOf('month', c);
    expect(spans('month', c)).toEqual(['2027-03-01 00:00', 'now', '2027-03-31 10:14', '2027-02-01 00:00', '2027-03-01 00:00']);
    // Day for day, and against the last three none.
    const against = (day: string) => shown(c, before!.back((at(day) - c.zero) / HOUR));
    expect(['2027-03-01 00:00', '2027-03-15 07:00', '2027-03-28 23:00', '2027-03-29 00:00', '2027-03-31 00:00'].map(against)).toEqual(['2027-02-01 00:00', '2027-02-15 07:00', '2027-02-28 23:00', '2027-03-01 00:00', '2027-03-01 00:00']);
  });
  it('a whole one has the whole one before it, with a day more or with three less', () => {
    const c = clock('2027-05-10 09:20', '2027-05-10 09:14', '2027-01-29 00:00');
    expect(spans('2027-04-01T00/2027-04-30T24', c)).toEqual(['2027-04-01 00:00', '2027-05-01 00:00', '2027-05-01 00:00', '2027-03-01 00:00', '2027-04-01 00:00']);
    // The end of April stands against the end of 03-30: 03-31 is the day too many.
    const april = chosenOf('2027-04-01T00/2027-04-30T24', c);
    expect(shown(c, april.before!.back(april.to!))).toBe('2027-03-31 00:00');
    expect(spans('2027-03-01T00/2027-03-31T24', c)).toEqual(['2027-03-01 00:00', '2027-04-01 00:00', '2027-04-01 00:00', '2027-02-01 00:00', '2027-03-01 00:00']);
    expect(backAndOn('2027-04-01T00/2027-04-30T24', c)).toEqual(['2027-03-01T00/2027-03-31T24', '2027-04-01T00/2027-04-30T24']);
    expect(stepOf('2027-04-01T00/2027-04-30T24', 1, c)).toEqual({ range: 'month' });
  });
});

describe('on the days on which the clocks change', () => {
  const spring = '2027-01-29 00:00', autumn = '2027-09-01 00:00';
  // 2027-03-14 has 23 hours, 2027-11-07 has 25: on that day, on the next one and a week later.
  it.each<[now: string, from: string, today: string[], d7: string[]]>([
    ['2027-03-14 10', spring, ['2027-03-14 00:00', '2027-03-13 00:00', '2027-03-13 10:14'], ['2027-03-07 09:00', '2027-02-28 09:00', '2027-03-07 09:14']],
    ['2027-03-15 10', spring, ['2027-03-15 00:00', '2027-03-14 00:00', '2027-03-14 10:14'], ['2027-03-08 09:00', '2027-03-01 09:00', '2027-03-08 09:14']],
    ['2027-03-21 10', spring, ['2027-03-21 00:00', '2027-03-20 00:00', '2027-03-20 10:14'], ['2027-03-14 10:00', '2027-03-07 09:00', '2027-03-14 10:14']],
    ['2027-11-07 09', autumn, ['2027-11-07 00:00', '2027-11-06 00:00', '2027-11-06 09:14'], ['2027-10-31 10:00', '2027-10-24 10:00', '2027-10-31 10:14']],
    ['2027-11-08 09', autumn, ['2027-11-08 00:00', '2027-11-07 00:00', '2027-11-07 09:14'], ['2027-11-01 10:00', '2027-10-25 10:00', '2027-11-01 10:14']],
    ['2027-11-14 09', autumn, ['2027-11-14 00:00', '2027-11-13 00:00', '2027-11-13 09:14'], ['2027-11-07 09:00', '2027-10-31 10:00', '2027-11-07 09:14']],
  ])('%s o’clock: a day is one of the calendar, 7 days are 168 hours', (now, from, today, d7) => {
    const c = clock(`${now}:20`, `${now}:14`, from), of = (range: Range) => { const [a, , , ...before] = spans(range, c); return [a, ...before]; };
    expect(of('today')).toEqual(today);
    expect(of('d7')).toEqual(d7);
    const hours = chosenOf('d7', c);
    expect([hours.until - hours.from, hours.before!.until - hours.before!.from].map(h => h.toFixed(3))).toEqual(['168.233', '168.233']);
  });
  it('a week and some hours go over the change', () => {
    const c = clock('2027-03-21 10:20', '2027-03-21 10:14', spring);
    expect(spans('week', c)).toEqual(['2027-03-15 00:00', 'now', '2027-03-21 10:14', '2027-03-08 00:00', '2027-03-14 10:14']);
    // 48 hours by the clock's hands, 47 by its ticks; then as many days, of which one is short.
    expect(spans('2027-03-13T06/2027-03-15T06', c)).toEqual(['2027-03-13 06:00', '2027-03-15 06:00', '2027-03-15 06:00', '2027-03-11 07:00', '2027-03-13 06:00']);
    expect(spans('2027-03-13T00/2027-03-15T24', c)).toEqual(['2027-03-13 00:00', '2027-03-16 00:00', '2027-03-16 00:00', '2027-03-10 00:00', '2027-03-13 00:00']);
    expect(spans('2027-03-14', c)).toEqual(['2027-03-14 00:00', '2027-03-15 00:00', '2027-03-15 00:00', '2027-03-13 00:00', '2027-03-14 00:00']);
  });
  it('an hour that is left out is the next one, and of one that comes twice it is the first', () => {
    expect([rangeOf('2027-03-14T02', '2027-03-14T05'), rangeOf('2027-03-14T02', '2027-03-14T03'), rangeOf('2027-03-14T02')]).toEqual(['2027-03-14T03/2027-03-14T05', undefined, '2027-03-14T03/']);
    const c = clock('2027-11-10 10:20', '2027-11-10 10:14', autumn), { from, to } = chosenOf('2027-11-07T01/2027-11-07T03', c);
    expect([from + c.zero / HOUR, to! - from]).toEqual([at('2027-11-07 01:00') / HOUR, 3]);
    // 02:30 of the day after stands against 03:00, for which the clocks were put forward.
    const early = clock('2027-03-15 02:40', '2027-03-15 02:30', spring);
    expect(spans('today', early).slice(3)).toEqual(['2027-03-14 00:00', '2027-03-14 03:00']);
    // Both of the hours from 01:00 on stand against the one of the day before, which is counted with the second.
    const twice = clock(at('2027-11-07 01:40', true), at('2027-11-07 01:30', true), autumn), { before, from: midnight } = chosenOf('today', twice);
    expect([1, 2, 3].map(h => before!.back(midnight + h) - before!.from)).toEqual([1, 1, 2]);
    expect(before!.until - before!.from).toBe(1.5);
    // In the first of the two the end of it stands against the end of what is counted, or half an hour would stand against nothing.
    const first = clock('2027-11-07 01:40', '2027-11-07 01:30', autumn), once = chosenOf('today', first), written = chosenOf('2027-11-06T00/2027-11-08T24', first);
    for (const { from: begin, before: then } of [once, written]) expect([then!.back(once.from + 2) - then!.from, then!.until - then!.from, then!.back(begin)]).toEqual([begin === once.from ? 2 : 26, begin === once.from ? 1.5 : 25.5, then!.from]);
  });
});

describe('a report that stands still, and a clock that does', () => {
  it('the earlier of the two moments is the one up to which it is counted', () => {
    const c = clockOf({ from: '2026-10-01T07:00:00Z', at: '2026-12-28T16:05:00Z', readAt: '2026-12-28T13:10:00Z' }, at('2026-12-28 08:12'));
    expect(spans('today', c)).toEqual(['2026-12-28 00:00', 'now', '2026-12-28 05:10', '2026-12-27 00:00', '2026-12-27 05:10']);
    // The days begin by the reader's clock all the same.
    expect(spans('d7', c)).toEqual(['2026-12-21 08:00', 'now', '2026-12-28 05:10', '2026-12-14 08:00', '2026-12-21 05:10']);
    expect(clockOf({ from: '2026-10-01T07:00:00Z', at: '2026-12-28T16:05:00Z', readAt: null }, 0).counted).toBe(at('2026-12-28 08:05'));
  });
  it('a clock behind the report is taken to be as late as that', () => {
    const c = clock('2026-12-27 23:50', '2026-12-28 00:04');
    expect(spans('today', c).slice(0, 3)).toEqual(['2026-12-28 00:00', 'now', '2026-12-28 00:04']);
  });
});

describe('one step back, and on', () => {
  it('is not taken to where the report has nothing', () => {
    const c = clock('2026-12-28 08:12', '2026-12-28 08:03', '2026-12-21 00:00');
    expect([stepOf('2026-12-22', -1, c)?.range, stepOf('2026-12-21', -1, c), stepOf('month', -1, c), stepOf('week', -1, c)?.range]).toEqual(['2026-12-21', undefined, undefined, '2026-12-21T00/2026-12-27T24']);
  });
  it('several times over, and an hour later', () => {
    const first = stepOf('d7', -1, MONDAY)!, second = stepOf(first.range, -1, MONDAY, first.was)!;
    expect([first, second]).toEqual([{ range: '2026-12-14T08/2026-12-21T08', was: 'd7' }, { range: '2026-12-07T08/2026-12-14T08', was: 'd7' }]);
    // The hour that was over then is not the last one now.
    const later = clock('2026-12-28 09:01', '2026-12-28 08:48'), on = stepOf(first.range, 1, later, first.was)!;
    expect([on, stepOf(on.range, 1, later, on.was)]).toEqual([{ range: '2026-12-21T08/2026-12-28T08', was: 'd7' }, { range: 'd7' }]);
    const next = clock('2026-12-29 00:05', '2026-12-28 23:58');
    expect([stepOf('2026-12-27', 1, next, 'today'), stepOf('2026-12-28', 1, next, 'today')]).toEqual([{ range: '2026-12-28', was: 'today' }, { range: 'today' }]);
  });
  it('by an address alone comes to the one that is as long', () => {
    expect([['2026-12-14T08/2026-12-21T08', 'd7'], ['2026-10-29T09/2026-11-28T08', 'd30'], ['2026-12-26T08/2026-12-27T08', 'h24'], ['2026-12-27', 'today'], ['2026-12-22T00/2026-12-25T24', '2026-12-26T00/2026-12-29T24']].filter(([range, on]) => stepOf(range, 1, MONDAY)?.range !== on)).toEqual([]);
  });
});

describe('two ends that someone writes', () => {
  it('have to be hours, the first before the second', () => {
    expect([rangeOf('2026-12-24T09', '2026-12-24T09'), rangeOf('2026-12-24T10', '2026-12-24T09'), rangeOf('2026-12-24T24', '2026-12-25T00')]).toEqual([undefined, undefined, undefined]);
    expect(['2026-02-30T09', '2026-12-24T25', '2026-12-24', 'T09', '0202-12-24T09', ''].map(x => rangeOf(x))).toEqual(Array(6).fill(undefined));
    expect([dayRange('2026-02-30'), dayRange('2026-12-24'), dayRange('all')]).toEqual([undefined, '2026-12-24', undefined]);
  });
  it('are written in one way, midnight as the end of a day where something ends', () => {
    expect(rangeOf('2026-12-24T00', '2026-12-26T00')).toBe('2026-12-24T00/2026-12-25T24');
    expect([rangeOf('2026-12-24T00', '2026-12-25T00'), rangeOf('2026-12-23T24', '2026-12-24T24')]).toEqual(['2026-12-24', '2026-12-24']);
    for (const range of ['2026-12-24', '2026-12-24T09/2026-12-26T24', '2026-12-24T09/']) {
      const { from, to } = endsOf(range)!;
      expect(rangeOf(from, to)).toBe(range);
    }
    expect([endsOf('d7'), endsOf('all'), endsOf('2026-12-24')]).toEqual([undefined, undefined, { from: '2026-12-24T00', to: '2026-12-24T24' }]);
  });
  it('begin as what was chosen before', () => {
    expect(['today', 'd7', 'all', '2026-12-28', '2026-12-24', '2026-12-26T09/'].map(r => customOf(r, MONDAY))).toEqual(['2026-12-28T00/', '2026-12-21T08/', '2026-10-01T00/', '2026-12-28', '2026-12-24', '2026-12-26T09/']);
    // The date of today is counted as 今天, and is still a time that someone wrote.
    expect(['today', 'h24', 'all', '2026-12-28', '2026-12-24', '2026-12-26T09/'].map(pickedOf)).toEqual(['today', 'h24', 'all', 'custom', 'custom', 'custom']);
  });
  it('get an end at that of the hour that is not over', () => {
    expect([endOf(MONDAY), endOf(clock('2026-12-28 23:40', '2026-12-28 23:31')), rangeOf('2026-12-28T00', endOf(MONDAY))]).toEqual(['2026-12-28T09', '2026-12-28T24', '2026-12-28T00/2026-12-28T09']);
  });
  it('may lie in what is to come, and then have nothing before them where they go on for ever', () => {
    expect(chosenOf('2026-12-29T00/2026-12-30T24', MONDAY)).toMatchObject({ until: (at('2026-12-28 08:03') - MONDAY.zero) / HOUR });
    expect([chosenOf('2026-12-28T08/', MONDAY).before === undefined, chosenOf('2026-12-28T09/', MONDAY).before, stepOf('2026-12-28T09/', -1, MONDAY)]).toEqual([false, undefined, undefined]);
  });
});

it('says from when to when', () => {
  const said = (range: Range, c = MONDAY) => wordsOf(range, c).text;
  expect(['today', 'week', 'd7', 'month', 'all', 'h24'].map(r => said(r))).toEqual(['12-28 至现在', '12-28 至现在', '12-21 08:00 至现在', '12-01 至现在', '10-01 至现在', '12-27 08:00 至现在']);
  expect(['2026-12-24', '2026-12-20T00/2026-12-23T24', '2026-11-01T00/2026-11-30T24', '2026-12-26T09/', '2026-12-26T09/2026-12-27T24', '2026-12-26T09/2026-12-26T15'].map(r => said(r))).toEqual([
    '12-24 周四', '12-20 至 12-23', '11 月', '12-26 09:00 至现在', '12-26 09:00 至 12-27 24:00', '12-26 09:00 至 15:00',
  ]);
  expect(['2026-12-24', '2026-12-28', '2026-11-01T00/2026-11-30T24', 'd7'].map(r => wordsOf(r, MONDAY).lines)).toEqual([['12-24 周四', '全天'], ['12-28 周一', '全天'], ['11 月', '整月'], ['12-21 08:00', '至现在']]);
  // In the next year it has its own.
  const january = clock('2027-01-04 08:12', '2027-01-04 08:03');
  expect([said('2026-12-24', january), said('2026-12-01T00/2026-12-31T24', january), said('2026-12-30T09/', january)]).toEqual(['2026-12-24 周四', '2026 年 12 月', '2026-12-30 09:00 至现在']);
  expect(['today', 'd7', '2026-12-24'].map(r => stretchText(chosenOf(r, MONDAY).before!, MONDAY))).toEqual(['12-27 00:00 至 08:03', '12-14 08:00 至 12-21 08:03', '12-23 周三']);
});

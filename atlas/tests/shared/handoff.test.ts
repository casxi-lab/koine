// When a session is to be handed over, and when one of a task has to wait (shared/usage/handoff.ts; koine/0.4/A03/T01): the rows of
// progress/data/koine-0.4/a03-t01-hints.tsv, each case named after its row, and both sides of each limit; the cases are those of
// a03-t01-cases.tsv. Those on the context are in tests/site/handoff.test.ts too, with their words. The numbers are invented; the time is given.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { forecast, HOUR, type Forecast, type Reading } from '../../shared/usage/forecast.ts';
import { reasonsOf, type Reason, type Session } from '../../shared/usage/handoff.ts';

const NOW = Date.parse('2026-12-25T12:00:00Z'), H = (hours: number) => NOW + hours * HOUR;
/** What is said of a session's quota, and of a task's just the same (17), or nothing; its times in hours from now. */
function said(quota: Forecast, more: Partial<Session> = {}): { out?: number; by?: string; resets: number | null } | undefined {
  const of = (is: 'lead' | 'task'): Reason[] => reasonsOf({ is, runs: true, handed: false, context: null, quota, ...more }, NOW), [lead, task] = [of('lead'), of('task')];
  expect(task).toEqual(lead);
  expect(lead.length).toBeLessThan(2);
  const [r] = lead, from = (t: number) => (t - NOW) / HOUR;
  return r?.what === 'quota' ? { ...(r.out && { out: from(r.out.at), by: r.out.by }), resets: r.resets === null ? null : from(r.resets) } : undefined;
}
/** A forecast: used up in so many hours at the pace of the last 24 and of the last 6, given anew in so many. */
const f = (state: Forecast['state'], { day, six, resets }: { day?: number; six?: number; resets?: number } = {}): Forecast => ({
  state, ...(resets !== undefined && { resets: H(resets) }), ...(day !== undefined && { day: { pace: 1, out: H(day) } }), ...(six !== undefined && { six: { pace: 1, out: H(six) } }),
});

describe('case 30: the quota is used up, or will be', () => {
  it('row 4: used up, with 3 hours or more until it is given anew; the hours count from now', () => {
    for (const resets of [3, 4, 100]) expect(said(f('gone', { resets }))).toEqual({ resets });
  });
  it('row 5: used up, with less than 3 hours until then', () => {
    for (const resets of [0.1, 2.99]) expect(said(f('gone', { resets }))).toBeUndefined();
  });
  it('row 6: used up within 24 hours, and 3 or more before it is given anew: by the earlier of the two paces', () => {
    for (const [day, resets] of [[0.25, 100], [24, 27], [10, 13]]) expect(said(f('runs-out', { day, resets }))).toEqual({ out: day, by: 'day', resets });
    expect(said(f('runs-out', { day: 20, six: 8, resets: 100 }))).toEqual({ out: 8, by: 'six', resets: 100 });
    expect(said(f('runs-out', { day: 8, six: 20, resets: 100 }))).toEqual({ out: 8, by: 'day', resets: 100 });
  });
  it('row 7: used up later than that at both paces, or at the one that there is', () => {
    for (const q of [{ day: 24.25, six: 40 }, { day: 40, six: 24.25 }, { day: 24.25 }, { six: 24.25 }]) for (const resets of [100, undefined]) expect(said(f('runs-out', { ...q, resets }))).toBeUndefined();
  });
  it('row 8: used up within 24 hours, and given anew less than 3 later', () => {
    for (const state of ['runs-out', 'lasts', 'near'] as const) {
      expect(said(f(state, { day: 10, resets: 12.75 }))).toBeUndefined();
      expect(said(f(state, { day: 20, six: 10, resets: 12.75 }))).toBeUndefined();
    }
  });
  it('row 9: only at the pace of the last 6 hours', () => {
    for (const state of ['runs-out', 'lasts', 'near'] as const) for (const day of [30, undefined]) expect(said(f(state, { day, six: 24, resets: 27 }))).toEqual({ out: 24, by: 'six', resets: 27 });
  });
  it('row 10: it lasts at the pace of the last 6 hours as well, or is used up later than in 24', () => {
    for (const state of ['lasts', 'near'] as const) for (const six of [undefined, 24.25, 60]) expect(said(f(state, { six, resets: 100 }))).toBeUndefined();
  });
  it('row 11: when it is given anew was not read', () => {
    expect(said(f('gone'))).toEqual({ resets: null });
    expect(said(f('runs-out', { day: 24 }))).toEqual({ out: 24, by: 'day', resets: null });
    expect(said(f('runs-out', { day: 30, six: 5 }))).toEqual({ out: 5, by: 'six', resets: null });
  });
  it('the times are those that the forecast gives of a reading, none is another', () => {
    const reading = (used: number, resets: number | null, pace: (hour: number) => number): Reading => {
      const hours = [used];
      for (let i = 0; i < 48; i++) hours.unshift(Math.max(0, hours[0] - pace(i)));
      return { used, resets: resets === null ? null : H(resets), at: NOW, hours };
    };
    const one = forecast(reading(80, 72, () => 1), NOW), two = forecast(reading(80, 72, i => (i < 6 ? 2 : 0.5)), NOW), three = forecast(reading(99, null, () => 1), NOW);
    expect([one.state, two.state, three.state]).toEqual(['runs-out', 'runs-out', 'gone']);
    const reasons = (quota: Forecast) => reasonsOf({ is: 'lead', runs: true, handed: false, context: null, quota }, NOW);
    expect(reasons(one)).toEqual([{ what: 'quota', out: { at: one.day!.out, by: 'day' }, resets: one.resets }]);
    expect(reasons(two)).toEqual([{ what: 'quota', out: { at: two.six!.out, by: 'six' }, resets: two.resets }]);
    expect(two.six!.out!).toBeLessThan(two.day!.out!);
    expect(reasons(three)).toEqual([{ what: 'quota', resets: null }]);
  });
});

describe('case 31: what nobody can go by', () => {
  it('row 12: a week that has just begun to be used, however fast the last hours were', () => {
    for (const resets of [100, undefined]) expect(said(f('new', { day: 5, six: 1, resets }))).toBeUndefined();
  });
  it('row 13: a quota without a reading, and one that was just given anew, is not in use, or of which nothing is worked out', () => {
    for (const state of ['unread', 'signed-out', 'reset', 'plain', 'unused'] as const) expect(said(f(state, { resets: 100 }))).toBeUndefined();
    expect(reasonsOf({ is: 'lead', runs: true, handed: false, context: null, quota: null }, NOW)).toEqual([]);
  });
});

describe('case 32: of whom something is said', () => {
  const full = { context: 100, quota: f('gone', { resets: 100 }) }, of = (more: Partial<Session>) => reasonsOf({ is: 'lead', runs: true, handed: false, ...full, ...more }, NOW).map(r => r.what);
  it('row 16: none that is stopped, or was handed over', () => {
    expect([of({}), of({ runs: false }), of({ handed: true })]).toEqual([['context', 'quota'], [], []]);
  });
  it('rows 17 and 18: of a task\'s session the quota alone', () => {
    expect([of({ is: 'task' }), of({ is: 'task', quota: null })]).toEqual([['quota'], []]);
  });
  it('row 19: none that is neither', () => expect(of({ is: 'other' })).toEqual([]));
});

/** The atlas's own folder, and a file without what is only said in it. */
const ATLAS = fileURLToPath(new URL('../..', import.meta.url)), codeOf = (file: string) => readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm, '');

it('case 33: no pace is worked out a second time: of the forecast it takes what came out, by its type, and two lengths of time', () => {
  const code = codeOf(path.join(ATLAS, 'shared/usage/handoff.ts'));
  expect([...code.matchAll(/^import .*$/gm)].map(m => m[0])).toEqual(["import { DAY, HOUR, type Forecast } from './forecast.ts';"]);
  expect(code).not.toMatch(/\bimport\(|\bhours\b|\bReading\b|\bpace\b|\bused\b(?!: (?:number|context))/);
});

it('case 35: neither the launcher nor the verifier has anything of shared/usage/, nor has what they import', () => {
  const files = (dir: string): string[] => readdirSync(path.join(ATLAS, dir), { withFileTypes: true }).flatMap(e => (
    e.isDirectory() ? (['node_modules', 'tests'].includes(e.name) ? [] : files(`${dir}/${e.name}`)) : /\.(?:ts|mjs|js)$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  const seen = new Map<string, string | undefined>([...files('launcher'), ...files('verifier')].map(f => [f, undefined]));
  expect(seen.size).toBeGreaterThan(20);
  for (const [file] of seen) { // what is put in on the way is gone through too
    // Part of neither program: it times them together with the site, and has the page's words.
    const isBench = file === 'verifier/bench.ts';
    for (const [, name] of codeOf(path.join(ATLAS, file)).matchAll(/\b(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const to = path.posix.join(path.posix.dirname(file), name);
      expect(existsSync(path.join(ATLAS, to)), `${file} imports ${name}`).toBe(true);
      if (!seen.has(to) && (!isBench || to.startsWith('shared/usage/'))) seen.set(to, file);
    }
  }
  expect([...seen.keys()]).toContain('shared/session-text.ts'); // it does find what they import elsewhere
  expect([...seen].filter(([f]) => f.startsWith('shared/usage/')).map(([f, by]) => `${by} imports ${f}`)).toEqual([]);
});

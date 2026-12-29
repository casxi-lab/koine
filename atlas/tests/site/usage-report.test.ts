// How the page 用量统计 comes by its report (src/data/usage.ts, koine/0.4/A03/T03 D2), against a server that is a function: each way a reading can end,
// what stays of the last one, and when it is asked for.

import { expect, it, vi } from 'vitest';
import { createUsage, EVERY } from '../../src/data/usage.ts';
import { sample, second } from '../fixtures/usage/sample.ts';

type Answer = Response | Error | { type: 'opaqueredirect' };
const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response => new Response(status === 304 ? null : JSON.stringify(body), { status, headers });
const whole = (tag = 'W/"a"', body: unknown = sample) => json(body, 200, { etag: tag });

/** A server that gives these answers one after the other, and the store that asks it. */
function setup(...answers: Answer[]) {
  let now = 1_000, seen = true;
  const watching = new Set<() => void>(), timers = new Set<() => void>(), left = [...answers];
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => {
    const a = left.shift();
    if (!a || a instanceof Error) throw a ?? new Error('nothing left');
    return a as Response;
  });
  const usage = createUsage({
    fetch, url: '/api/usage', now: () => (now += 1_000),
    every(ms, run) {
      expect(ms).toBe(EVERY);
      timers.add(run);
      return () => timers.delete(run);
    },
    visible: { get: () => seen, subscribe: cb => (watching.add(cb), () => void watching.delete(cb)) },
  });
  return { usage, fetch, timers, watching, tick: () => timers.forEach(f => f()), show: (v: boolean) => { seen = v; watching.forEach(f => f()); }, tagOf: (n: number) => (fetch.mock.calls[n][1].headers as Record<string, string>)['if-none-match'] };
}
const settled = () => new Promise(done => setTimeout(done));

it('is asked for only while the page is open, every ten minutes and when it comes back to the front, and one at a time', async () => {
  const { usage, fetch, timers, watching, tick, show, tagOf } = setup(whole(), json(null, 304), json(null, 304), whole('W/"b"', { ...sample, at: '2026-12-28T16:20:00Z' }));
  expect([fetch.mock.calls.length, usage.get()]).toEqual([0, { report: null, read: 'none' }]);
  const close = usage.open();
  tick(); // the first is still under way
  await settled();
  expect([fetch.mock.calls.length, tagOf(0)]).toEqual([1, undefined]);
  expect(fetch.mock.calls[0]).toMatchObject(['/api/usage', { redirect: 'manual', cache: 'no-store' }]);
  tick();
  await settled();
  expect([fetch.mock.calls.length, tagOf(1)]).toEqual([2, 'W/"a"']);
  show(false);
  tick(); // in the background nothing is asked
  await settled();
  expect(fetch).toHaveBeenCalledTimes(2);
  show(true);
  await settled();
  expect(fetch).toHaveBeenCalledTimes(3);
  tick();
  await settled();
  expect([usage.get().report?.at, tagOf(3)]).toEqual(['2026-12-28T16:20:00Z', 'W/"a"']);
  close();
  expect([timers.size, watching.size]).toEqual([0, 0]);
});

it('gives the same report again when nothing is new, so that nothing is worked out twice', async () => {
  const { usage } = setup(whole(), json(null, 304));
  await usage.refresh();
  const { report, at } = usage.get();
  await usage.refresh();
  expect(usage.get().report).toBe(report);
  expect([usage.get().read, usage.get().at! > at!]).toEqual(['ok', true]);
});

it.each<[string, Answer, string]>([
  ['a login that has expired, by the proxy', { type: 'opaqueredirect' }, 'login'],
  ['a login that has expired, by the server', json({ error: 'login required' }, 401), 'login'],
  ['no report yet', json({ error: 'no usage report yet' }, 404), 'empty'],
  ['a server that does not know the path', json({ error: 'not found' }, 404), 'absent'],
  ['a report of another form', whole('W/"c"', { ...sample, v: 3 }), 'newer'],
  ['a server that fails', json({ error: 'x' }, 500), 'failed'],
  ['a page in its place', new Response('<!doctype html>', { status: 200 }), 'failed'],
  ['something else in its place', whole('W/"d"', []), 'failed'],
  ['no network', new Error('offline'), 'failed'],
])('tells %s, with what was read before and without it', async (_name, answer, read) => {
  const twice = () => (answer instanceof Response ? answer.clone() : answer);
  const without = setup(twice());
  await without.usage.refresh();
  expect(without.usage.get()).toEqual({ report: null, read });
  const { usage } = setup(whole(), twice());
  await usage.refresh();
  const held = usage.get();
  await usage.refresh();
  expect(usage.get()).toEqual({ ...held, read }); // the report and its time stay
});

it('takes either form of a report, the one after the other, for the server may be changed while the page is open', async () => {
  const { usage } = setup(whole(), whole('W/"b"', second), whole('W/"c"'));
  for (const report of [sample, second, sample]) {
    await usage.refresh();
    expect(usage.get()).toMatchObject({ read: 'ok', report });
  }
});

it('does not take a form it does not know for a known one when nothing is new', async () => {
  const { usage, tagOf } = setup(whole('W/"c"', { ...sample, v: 3 }), json(null, 304), whole('W/"e"'));
  await usage.refresh();
  await usage.refresh();
  expect([usage.get(), tagOf(1)]).toEqual([{ report: null, read: 'newer' }, 'W/"c"']);
  await usage.refresh();
  expect(usage.get()).toMatchObject({ read: 'ok', report: { v: 1 } });
});

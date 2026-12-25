// The pure parts of the reading of the page of pull requests (ledger/pulls-bench.ts; koine/0.4/A01/T01 D5): the events it
// sends, and the arithmetic of what came of them. Its pauses and arrivals are ledger/live-bench.ts's (live.test.ts).

import { describe, expect, it } from 'vitest';
import { pauses } from '../../ledger/live-bench.ts';
import { steps, summary } from '../../ledger/pulls-bench.ts';
import { ciOf } from '../../src/board/github.ts';

const NOW = '2026-12-24T08:00:00Z';
const all = steps(40);
/** The object each event is about, with the event's action. */
const sent = all.map(s => {
  const body = s.body(NOW) as { action: string } & Record<string, Record<string, any>>;
  return { action: body.action, ...body[s.kind] } as Record<string, any>;
});
const checks = sent.filter((_, i) => all[i].kind === 'check_run');
const pulls = sent.filter((_, i) => all[i].kind === 'pull_request');

describe('the events of the reading (ledger/pulls-bench.ts)', () => {
  it('half of them pull requests and half checks, and a pause longer than the server holds a request comes before both kinds', () => {
    expect(all.map(s => s.seq)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
    expect([checks.length, pulls.length]).toEqual([20, 20]);
    const after = pauses(20261224, 40).flatMap((ms, i) => (ms > 25_000 ? [all[i].kind] : []));
    expect(after.sort()).toEqual(['check_run', 'check_run', 'pull_request', 'pull_request']);
    expect(steps(3)).toHaveLength(3);
  });

  it('no two are looked for by the same, but for the head without checks, which has some in between', () => {
    const looks = all.map(s => JSON.stringify(s.look));
    const again = looks.filter((l, i) => looks.indexOf(l) !== i);
    expect(new Set(again).size).toBe(1);
    expect(again[0]).toContain('data-ci=\\"unknown\\"');
    // the page's own words for a pull request whose checks have not begun
    expect(all[2].look.text).toBe(ciOf({ total: 0, running: 0, failed: [], failures: 0, cancelled: 0 }, true).text);
  });

  it('a check has a larger id when it runs again, and is of the head the row has by then', () => {
    const [created, completed, again] = checks;
    expect([created, completed, again].map(c => [c.name, c.status, c.conclusion])).toEqual([
      ['a1', 'in_progress', null], ['a1', 'completed', 'failure'], ['a1', 'completed', 'success'],
    ]);
    expect(completed.id).toBe(created.id);
    expect(again.id).toBeGreaterThan(completed.id);
    let head = checks[0].head_sha as string;
    for (const x of sent) {
      if (x.action === 'synchronize') head = x.head.sha;
      if (x.head_sha !== undefined) expect(x.head_sha).toBe(head);
    }
    expect(new Set(checks.map(c => c.id)).size).toBe(15); // of each round three: the first is sent twice
  });

  it('a pull request that is closed was opened before, as a draft; the one looked at stays open', () => {
    const open = new Set<number>();
    for (const p of pulls) {
      if (p.action === 'opened') open.add(p.number);
      expect([p.action, p.draft, p.state]).toEqual([p.action, p.action === 'opened', p.action === 'closed' ? 'closed' : 'open']);
      expect(p.action === 'synchronize' || open.has(p.number)).toBe(true);
      if (p.action === 'closed') open.delete(p.number);
      expect(open.size).toBeLessThan(2);
    }
    expect(pulls.filter(p => p.action === 'synchronize').every(p => !pulls.some(o => o.action === 'closed' && o.number === p.number))).toBe(true);
  });

  it('the reading of all events and of each kind; one that did not arrive is counted, and has no part in the times', () => {
    const events = [10, 20, 30, null].flatMap(ms => [{ kind: 'pull_request' as const, ms }, { kind: 'check_run' as const, ms: ms === null ? 50 : ms + 5 }]);
    expect(summary(events)).toEqual({
      count: 8, missing: 1, p50: 25, p95: 50, max: 50,
      pull_request: { count: 4, missing: 1, p50: 20, p95: 30, max: 30 }, check_run: { count: 4, missing: 0, p50: 25, p95: 50, max: 50 },
    });
  });
});

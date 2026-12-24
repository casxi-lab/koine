// The pure parts of the project and version pages (src/views/overview): the README's stale word for a project's state, the
// groups of a version's relations, the last day of a burn-up beside the ledger's counts, and the words beside a figure.

import { describe, expect, it } from 'vitest';
import type { Diagnostic, Edge, StatusCounts } from '../../shared/model.ts';

const page = <T>(file: string) => import(/* @vite-ignore */ new URL(`../../src/views/overview/${file}`, import.meta.url).pathname) as Promise<T>;

it('the README line that disagrees with a project\'s status page, in the words of the page', async () => {
  const { readmeDrift } = await page<{ readmeDrift(ds: Diagnostic[], project: string): { label: string; src?: Diagnostic['src'] } | undefined }>('ProjectPage.tsx');
  const src = { repo: 'casxi-build', path: 'progress/README.md', sha: '1'.repeat(40), line: 12 };
  const stale: Diagnostic = { level: 'error', code: 'readme-state-stale', message: 'progress/README.md shows kosmo as PLANNED, but kosmo 0.1 has started work', src };
  expect(readmeDrift([stale], 'kosmo')).toEqual({ label: '计划中', src });
  expect(readmeDrift([stale], 'krepi')).toBeUndefined();
  expect(readmeDrift([{ ...stale, code: 'table-header-drift' }], 'kosmo')).toBeUndefined();
});

it('the relations of a version: a clause that says when it runs is no prerequisite', async () => {
  const { versionRelations } = await page<{ versionRelations(out: Edge[], into: Edge[]): { kind: string; rows: { dir: string; other: string }[] }[] }>('Relations.tsx');
  const edge = (kind: Edge['kind'], from: string, to: string, more: Partial<Edge> = {}): Edge => ({ kind, from, to, structured: true, ...more });
  const V = 'kosmo@0.1';
  const out = [edge('criterion-prereq', V, 'kalyx@0.2'), edge('version-prereq', V, 'krepi@0.1', { timing: 'during' }), edge('version-prereq', V, 'kalyx@0.1'), edge('adr', V, 'kosmo@0.9')];
  const into = [edge('version-prereq', 'kyto@0.1', V), edge('sequence', 'kosmo@0.0', V)];
  expect(versionRelations(out, into).map(g => [g.kind, ...g.rows.map(r => `${r.dir} ${r.other}`)])).toEqual([
    ['sequence', 'in kosmo@0.0'], ['version-prereq', 'in kyto@0.1', 'out kalyx@0.1'], ['timing', 'out krepi@0.1'], ['criterion-prereq', 'out kalyx@0.2'],
  ]);
});

it('the blocked tasks beside those in progress: a task with a row may be blocked too', async () => {
  const { blockedNote } = await page<{ blockedNote(blocked: string[], begun: string[]): string }>('model.ts');
  expect(blockedNote([], ['a'])).toBe('没有阻塞');
  expect(blockedNote(['a'], ['a', 'b'])).toBe('其中阻塞 1');
  expect(blockedNote(['a', 'c'], ['a', 'b'])).toBe('其中阻塞 1，另有阻塞 1');
  expect(blockedNote(['a', 'c'], [])).toBe('另有阻塞 2');
});

it('the cancelled tasks count in the total of a frozen version alone', async () => {
  const { cancelledIn } = await page<{ cancelledIn(s: { phase: string; cancelled: number }): number }>('model.ts');
  expect([cancelledIn({ phase: 'frozen', cancelled: 60 }), cancelledIn({ phase: 'active', cancelled: 3 })]).toEqual([60, 0]);
});

describe('the burn-up beside the ledger\'s counts', () => {
  const counts = (complete: number): StatusCounts => ({ total: 6, complete, inProgress: 1, blocked: 1, planned: 4 - complete });
  const points = [1, 2].map(n => ({ day: `2026-11-0${n}`, total: 6, complete: n, inProgress: 1, blocked: 1 }));

  it('is taken to today where they have moved on, and else left as it is', async () => {
    const { burnupNow } = await page<{ burnupNow(ps: typeof points, then: StatusCounts | undefined, now: StatusCounts | undefined, day: string): typeof points }>('model.ts');
    expect(burnupNow(points, counts(2), counts(3), '2026-11-04')).toEqual([...points, { day: '2026-11-04', total: 6, complete: 3, inProgress: 1, blocked: 1 }]);
    expect(burnupNow(points, counts(2), counts(3), '2026-11-02').map(p => p.complete)).toEqual([1, 3]);
    expect(burnupNow(points, counts(2), counts(2), '2026-11-04')).toBe(points);
    expect(burnupNow(points, counts(2), undefined, '2026-11-04')).toBe(points);
  });
});

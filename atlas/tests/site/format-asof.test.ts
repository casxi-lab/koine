// Site formatting (src/lib/format.ts):
// - relative times under as-of are measured from the as-of day, by calendar days, the way the task
//   page measures (data-timeline-5: one event read "7 天前" on the overview and "今天" on the task page);
// - the owner-decision body after its title never starts with stray punctuation (ux-desktop-11).
// And the version tallies of src/views/overview/versionAt.ts (data-timeline-3, data-registers-10).

import { describe, expect, it } from 'vitest';
import type { StatusChange, Work } from '../../shared/model.ts';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const format = () =>
  import(/* @vite-ignore */ site('lib/format.ts')) as Promise<{
    relativeAt(t: string | undefined, asOf?: string, now?: number): string;
    questionTail(rest: string): string;
  }>;
interface Counts { total: number; complete: number; inProgress: number; blocked: number; planned: number }
interface TaskLike { work: Work; statusHistory: StatusChange[] }
const versionAt = () =>
  import(/* @vite-ignore */ site('views/overview/versionAt.ts')) as Promise<{
    tallyTasks(tasks: TaskLike[], day?: string): { counts: Counts; cancelled: number; rows: number };
    versionFromTasks(v: { phase: string; counts?: Counts }, project: { frozenAt?: { day: string } } | undefined, tasks: TaskLike[], day?: string): { counts?: Counts; phase: string; cancelled: number };
  }>;

describe('relative times', () => {
  it('measure from the as-of day by calendar days', async () => {
    const f = await format();
    // An event on the as-of day itself is 今天, whatever the clock says now.
    expect(f.relativeAt('2026-11-05T10:00:00-08:00', '2026-11-05')).toBe('今天');
    expect(f.relativeAt('2026-11-04T23:30:00-08:00', '2026-11-05')).toBe('昨天');
    expect(f.relativeAt('2026-10-27T09:00:00-08:00', '2026-11-05')).toBe('9 天前');
    // Without an as-of day: from now.
    const now = Date.parse('2026-11-12T12:00:00-08:00');
    expect(f.relativeAt('2026-11-05T10:00:00-08:00', undefined, now)).toBe('7 天前');
    expect(f.relativeAt('2026-11-12T09:00:00-08:00', undefined, now)).toBe('3 小时前');
  });

  it('owner-decision body without leading punctuation', async () => {
    const f = await format();
    expect(f.questionTail('；最迟在 `krepi/0.1/F04/T04`（队列第 74 位）开工之前决定')).toBe('最迟在 `krepi/0.1/F04/T04`（队列第 74 位）开工之前决定');
    expect(f.questionTail('。触发条件见 [仓库内部布局](../../plans/krepi.md)')).toBe('触发条件见 [仓库内部布局](../../plans/krepi.md)');
    expect(f.questionTail('（原 OD-06）：是否引入 Nix')).toBe('是否引入 Nix');
  });
});

const T = (day: string) => `${day}T12:00:00-08:00`;
const task = (...h: [string, Work][]): TaskLike => ({ work: h[h.length - 1][1], statusHistory: h.map(([d, w]) => ({ t: T(d), commit: d, work: w })) });

describe('version tallies from task histories', () => {
  // casxi-cas 0.5: frozen 2026-11-05, cancellations on 11-06.
  const tasks = [
    task(['2026-10-01', 'COMPLETE']),
    task(['2026-10-01', 'COMPLETE']),
    task(['2026-10-01', 'IN PROGRESS'], ['2026-11-06', 'CANCELLED']),
    task(['2026-10-01', 'BLOCKED'], ['2026-11-06', 'CANCELLED']),
  ];
  const frozenV = { phase: 'frozen', counts: { total: 2, complete: 2, inProgress: 0, blocked: 0, planned: 0 } };
  const cas = { frozenAt: { day: '2026-11-05' } };

  it('a frozen version on a day it was live counts its rows and reads as active', async () => {
    const m = await versionAt();
    const at = m.versionFromTasks(frozenV, cas, tasks, '2026-11-04');
    expect(at.counts).toEqual({ total: 4, complete: 2, inProgress: 1, blocked: 1, planned: 0 });
    expect(at.phase).toBe('active');
    expect(at.cancelled).toBe(0);
  });

  it('from the freeze day on it is frozen, and its cancelled rows are counted apart', async () => {
    const m = await versionAt();
    expect(m.versionFromTasks(frozenV, cas, tasks, '2026-11-05').phase).toBe('frozen');
    const later = m.versionFromTasks(frozenV, cas, tasks, '2026-11-07');
    expect(later.counts).toEqual({ total: 2, complete: 2, inProgress: 0, blocked: 0, planned: 0 });
    expect(later.cancelled).toBe(2);
    const latest = m.versionFromTasks(frozenV, cas, tasks, undefined);
    expect(latest).toEqual({ counts: frozenV.counts, phase: 'frozen', cancelled: 2 });
  });

  it('before its rows existed a frozen version is future (kyma before 2026-11-08)', async () => {
    const m = await versionAt();
    const kyma = [task(['2026-11-08', 'PLANNED'])];
    const v = { phase: 'frozen', counts: { total: 1, complete: 0, inProgress: 0, blocked: 0, planned: 1 } };
    expect(m.versionFromTasks(v, { frozenAt: { day: '2026-11-10' } }, kyma, '2026-11-05')).toEqual({ counts: undefined, phase: 'future', cancelled: 0 });
    expect(m.versionFromTasks(v, { frozenAt: { day: '2026-11-10' } }, kyma, '2026-11-09').phase).toBe('planned');
  });
});

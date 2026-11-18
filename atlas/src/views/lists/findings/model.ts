// Findings register model: rows, the state × project matrix and the daily unsettled / settled
// series (from each finding's stateHistory; a row deleted from the status page counts as settled).

import type { Day, Finding, FindingState, Time } from '@shared/model';
import { dayOfTime } from '@/data/asof';
import { mdToPlain } from '@/lib/format';
import { FINDING_STATE_ORDER, FINDING_UNSETTLED } from '../bits';

export interface FindingRow {
  id: string;
  f: Finding;
  excerpt: string;
  hay: string;
  /** Sort key of the number ("KD-7" < "KD-72"). */
  num: number;
}

export function buildFindingRows(findings: Finding[]): FindingRow[] {
  return findings.map(f => {
    const excerpt = mdToPlain(f.text, 260);
    return {
      id: f.id,
      f,
      excerpt,
      num: Number(/(\d+)$/.exec(f.number)?.[1] ?? 0),
      hay: `${f.id} ${mdToPlain(f.text)} ${mdToPlain(f.owner)} ${f.sourceTask ?? ''} ${f.sourcePr ?? ''} ${f.ownerTasks.join(' ')}`.toLowerCase(),
    };
  });
}

export type FindingSortKey = 'number' | 'day' | 'state' | 'source' | 'project';
export const FINDING_SORT_KEYS: FindingSortKey[] = ['number', 'day', 'state', 'source', 'project'];

export function compareFindings(key: FindingSortKey): (a: FindingRow, b: FindingRow) => number {
  const byNum = (a: FindingRow, b: FindingRow) => a.f.number.split('-')[0].localeCompare(b.f.number.split('-')[0]) || a.num - b.num;
  switch (key) {
    case 'number': return byNum;
    case 'day': return (a, b) => (a.f.day ?? '').localeCompare(b.f.day ?? '') || byNum(a, b);
    case 'state': return (a, b) => FINDING_STATE_ORDER.indexOf(a.f.state) - FINDING_STATE_ORDER.indexOf(b.f.state) || Number(b.f.present) - Number(a.f.present) || byNum(a, b);
    case 'source': return (a, b) => (a.f.sourceTask ?? a.f.sourcePr ?? '~').localeCompare(b.f.sourceTask ?? b.f.sourcePr ?? '~', undefined, { numeric: true }) || byNum(a, b);
    case 'project': return byNum;
  }
}

/** Counts per project × state. */
export function stateMatrix(rows: FindingRow[]): { projects: string[]; states: FindingState[]; cell: Map<string, number>; max: number } {
  const cell = new Map<string, number>();
  const projects = new Set<string>();
  const states = new Set<FindingState>();
  for (const r of rows) {
    projects.add(r.f.project);
    states.add(r.f.state);
    const k = `${r.f.project}|${r.f.state}`;
    cell.set(k, (cell.get(k) ?? 0) + 1);
  }
  return {
    projects: [...projects],
    states: FINDING_STATE_ORDER.filter(s => states.has(s)),
    cell,
    max: Math.max(1, ...cell.values()),
  };
}

const addDay = (d: Day, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

function dayOfAdded(f: Finding): Day | undefined {
  return f.addedIn ? dayOfTime(f.addedIn.t) : f.day;
}

function stateOn(day: Day, history: { t: Time; state: string }[]): string | undefined {
  let s: string | undefined;
  for (const h of history) {
    if (dayOfTime(h.t) > day) break;
    s = h.state;
  }
  return s;
}

/** Daily counts of registered findings that are unsettled (open / awaiting owner / deferred) or settled. */
export function findingTrend(findings: Finding[], lastDay: Day): { days: Day[]; unsettled: number[]; settled: number[] } {
  const added = findings.map(dayOfAdded).filter((d): d is Day => !!d).sort();
  if (added.length === 0) return { days: [], unsettled: [], settled: [] };
  const days: Day[] = [];
  for (let d = added[0]; d <= lastDay && days.length < 2000; d = addDay(d, 1)) days.push(d);
  const hist = findings.map(f => [...(f.stateHistory ?? [])].sort((a, b) => Date.parse(a.t) - Date.parse(b.t)));
  const unsettled: number[] = [];
  const settled: number[] = [];
  for (const day of days) {
    let u = 0, s = 0;
    findings.forEach((f, i) => {
      const a = dayOfAdded(f);
      if (!a || a > day) return;
      const st = stateOn(day, hist[i]) ?? (hist[i].length ? undefined : f.state);
      if (st === undefined) return;
      if (st !== 'deleted' && FINDING_UNSETTLED.has(st as FindingState)) u++;
      else s++;
    });
    unsettled.push(u);
    settled.push(s);
  }
  return { days, unsettled, settled };
}

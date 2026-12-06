// The effectivity table (台账生效表, T55, in koine's docs/governance/tracking.md) and the mode the
// agent fills in (三种模式; inventory row 58): a project the table does not hold takes only the
// importer's `derived` events (sessions preview only); 影子 and 已回退 are `shadow`, 台账 is
// `ledger`. The table is read with the table spec of the same metadata.md, so its columns are the
// spec's (ADR-0078 decision 23); koine-main.ts reads both pages from main.

import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec, plainAt, typedTables, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { parseMd } from '../../parse/md.ts';

const STATES: readonly string[] = ['影子', '台账', '已回退'];

export interface EffectivityRow { project: string; stage: string; state: LedgerState }

/** Project key → state, from the texts of tracking.md and metadata.md. */
export function parseEffectivity(tracking: string, metadata: string): Map<string, LedgerState> {
  return new Map(effectivityRows(tracking, metadata).map(r => [r.project, r.state]));
}

function tableSpecOf(metadata: string): TableSpec {
  const { spec } = parseTableSpec(metadata, parseCtx('0'.repeat(40)));
  if (!spec) throw new Error('metadata.md gives no table spec');
  return spec;
}

/** The rows of the effectivity table: project, its current stage (阶段) and state. */
export function effectivityRows(tracking: string, metadata: string): EffectivityRow[] {
  return rowsWith(tracking, tableSpecOf(metadata));
}

/**
 * effectivityRows for many commits (the reconciler reads the table on each commit's first parent,
 * koine/0.3/A05/T01 review 1, H1): metadata.md's table spec is parsed once per text, and the rows
 * are kept per tracking.md text.
 */
export function effectivityReader(): (tracking: string, metadata: string) => EffectivityRow[] {
  let meta: string | undefined;
  let spec: TableSpec | undefined;
  const byTracking = new Map<string, EffectivityRow[]>();
  return (tracking, metadata) => {
    if (metadata !== meta || !spec) {
      spec = tableSpecOf(metadata);
      meta = metadata;
      byTracking.clear();
    }
    let rows = byTracking.get(tracking);
    if (!rows) {
      rows = rowsWith(tracking, spec);
      if (byTracking.size >= 64) byTracking.clear();
      byTracking.set(tracking, rows);
    }
    return rows;
  };
}

function rowsWith(tracking: string, spec: TableSpec): EffectivityRow[] {
  const doc = parseMd(tracking);
  const section = doc.section('台账生效表');
  if (!section) throw new Error('tracking.md has no 台账生效表 section');
  const found = withTableSpec(spec, () => typedTables(doc.tables(section), 'T55'))[0];
  if (!found) throw new Error('tracking.md has no T55 table under 台账生效表');
  const out: EffectivityRow[] = [];
  for (const row of found.t.rows) {
    const project = (plainAt(found.b, row, 0) ?? '').trim();
    const stage = (plainAt(found.b, row, 1) ?? '').trim();
    const state = (plainAt(found.b, row, 2) ?? '').trim();
    if (!STATES.includes(state)) throw new Error(`tracking.md: ${project} has state ${JSON.stringify(state)}`);
    if (!/^[0-9]+\.[0-9]+$/.test(stage)) throw new Error(`tracking.md: ${project} has stage ${JSON.stringify(stage)}`);
    out.push({ project, stage, state: state as LedgerState });
  }
  return out;
}

/** The mode of an event from `source` for a project in `state`; undefined: not written (sessions only preview). */
export function modeFor(state: LedgerState | undefined, source: string): 'derived' | 'shadow' | 'ledger' | undefined {
  if (source === 'importer') return state === '台账' ? undefined : 'derived';
  if (state === undefined) return undefined;
  return state === '台账' ? 'ledger' : 'shadow';
}

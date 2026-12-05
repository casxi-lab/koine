// The effectivity table (台账生效表, T55, in koine's docs/governance/tracking.md) and the mode the
// agent fills in (三种模式; inventory row 58): a project the table does not hold takes only the
// importer's `derived` events (sessions preview only); 影子 and 已回退 are `shadow`, 台账 is
// `ledger`. The table is read from main (the agent's checkout of koine, `origin/main`), with the
// table spec of main's metadata.md, so its columns are the spec's (ADR-0078 decision 23).

import { execFileSync } from 'node:child_process';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec, plainAt, typedTables, withTableSpec } from '../../extractor/lib/spec.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { parseMd } from '../../parse/md.ts';

const STATES: readonly string[] = ['影子', '台账', '已回退'];

/** Project key → state, from the texts of tracking.md and metadata.md. */
export function parseEffectivity(tracking: string, metadata: string): Map<string, LedgerState> {
  const { spec } = parseTableSpec(metadata, parseCtx('0'.repeat(40)));
  if (!spec) throw new Error('metadata.md gives no table spec');
  const doc = parseMd(tracking);
  const section = doc.section('台账生效表');
  if (!section) throw new Error('tracking.md has no 台账生效表 section');
  const found = withTableSpec(spec, () => typedTables(doc.tables(section), 'T55'))[0];
  if (!found) throw new Error('tracking.md has no T55 table under 台账生效表');
  const out = new Map<string, LedgerState>();
  for (const row of found.t.rows) {
    const project = (plainAt(found.b, row, 0) ?? '').trim();
    const state = (plainAt(found.b, row, 2) ?? '').trim();
    if (!STATES.includes(state)) throw new Error(`tracking.md: ${project} has state ${JSON.stringify(state)}`);
    out.set(project, state as LedgerState);
  }
  return out;
}

/** The table on main of the koine checkout at `repo` (the agent's user reads it through git). */
export function mainEffectivity(repo: string): Map<string, LedgerState> {
  const show = (p: string) => execFileSync('git', ['-c', `safe.directory=${repo}`, '-C', repo, 'show', `origin/main:${p}`], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return parseEffectivity(show('docs/governance/tracking.md'), show('docs/governance/metadata.md'));
}

/** The mode of an event from `source` for a project in `state`; undefined: not written (sessions only preview). */
export function modeFor(state: LedgerState | undefined, source: string): 'derived' | 'shadow' | 'ledger' | undefined {
  if (source === 'importer') return state === '台账' ? undefined : 'derived';
  if (state === undefined) return undefined;
  return state === '台账' ? 'ledger' : 'shadow';
}

// The events of an import against the ledger as it is (koine/0.3/A05/T02 D1 and D2): only what
// differs is written, so a first import writes every fact and a later one (the continuous mirror)
// only the facts that changed, the rows that went (`removed: true`), a prefix's floor that rose,
// the replay's events of the new commits and the importer's claims the ledger lacks (只发差异事件).
// A whole import (`whole`) writes the findings' rows after the replay of the old records, so their
// dispositions do not change a row's state from the page's (DD-384; koine/0.3/A05/T07 D2).
// Ids are the commit's and a digest of the content (`ig-` genesis, `ic-` importer claims; the replay's
// are `im-`), so the same import computed again writes nothing new (the agent skips an id it holds
// with the same content). A decided `decision.row`'s answer file (`file`, `sha256`; koine/0.3/A05/T03
// D1) is read outside git, so the same commit gives the same import only with the same files; the
// mirror's rebuild compares the facts with those two items aside (`answersAside`, `asideId`; its d1
// no 40), and the next commit mirrored writes the file as it is then.

import { createHash } from 'node:crypto';
import { factKey, genesisFacts } from '../../shared/ledger/genesis.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import type { ReconcileDraft } from '../reconcile/decide.ts';
import type { GenesisDraft, ImportedProject, ImporterClaim } from './importer.ts';

/** A draft for Agent.runInternal: source and mode its own. */
export interface WriteDraft {
  id: string;
  type: string;
  project: string;
  subject: string;
  mode: 'derived';
  source: 'importer' | 'reconciler';
  payload: Record<string, unknown>;
  note?: string;
}

const digest = (v: unknown) => createHash('sha256').update(jcs(v)).digest('hex').slice(0, 16);
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The value that removes a fact: its key and `removed: true`. */
function removal(fact: string, key: string): Record<string, unknown> {
  if (fact === 'task.stop' || fact === 'task.pause' || fact === 'wait.set') return { task: key, removed: true };
  if (fact === 'slots.set') return { removed: true };
  if (fact === 'section.intro') return { section: key, removed: true };
  return { id: key, removed: true };
}

export interface WriteInput {
  spec: LedgerSpec;
  commit: string;
  /** The projects read at the commit (their facts are compared whole: a fact not read any more is removed). */
  projects: readonly ImportedProject[];
  facts: readonly GenesisDraft[];
  replay: readonly (ReconcileDraft & { source: 'reconciler' })[];
  claims: readonly ImporterClaim[];
  /**
   * Projects whose pages are not read at the commit (the cutover pull request's merge, whose status page is the pointer
   * page; mirror.ts `readHere`, DD-264): their facts read there (the floors) are compared, none of theirs is removed.
   */
  unread?: readonly string[];
  /** Compare a decision.row without its answer file's two items (the mirror's rebuild, koine/0.3/A05/T03 D1). */
  answersAside?: boolean;
  /**
   * A whole import (the import at the start, a project imported whole at a later commit, one cut short and
   * written whole; the command): the findings' rows (`finding.row`) come after the replay's events
   * (DD-384; koine/0.3/A05/T07 D2). The replay of the records merged before the import then confirms an
   * old `resolves`, `absorbs` or `defers` before the row exists, which changes nothing, so a row not
   * RESOLVED on the page keeps the page's state (ADR-0082 decision 18), as when the mirror writes a row
   * the ledger lacks after the records were replayed; a row RESOLVED on the page has RESOLVED in its fact
   * where a record's `resolves` gives it, else OPEN (等补记录). Without it (the mirror's commits) the order
   * is as before, so a record merged after the import disposes a row as the reconciler's would.
   */
  whole?: boolean;
}

/** The two items a decided decision.row takes from its answer file (koine/0.3/A05/T03 D1). */
export const ANSWER_ITEMS = ['file', 'sha256'] as const;

/** A fact's value with a decision.row's answer file aside. */
export function withoutAnswer(fact: unknown, value: Record<string, unknown>): Record<string, unknown> {
  if (fact !== 'decision.row') return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => !(ANSWER_ITEMS as readonly string[]).includes(k)));
}

/**
 * An event's or a draft's id with a decision.row's answer file aside: a genesis `ig-` id of a decision.row is
 * computed again without the two items; any other id is itself (the rebuild's comparison, koine/0.3/A05/T03 D1).
 */
export function asideId(e: { id?: unknown; type: string; project?: unknown; payload?: unknown }): string {
  const id = String(e.id ?? '');
  const m = /^ig-([0-9a-f]{12})-/.exec(id);
  if (!m || e.type !== 'genesis' || !isObj(e.payload) || e.payload.fact !== 'decision.row' || !isObj(e.payload.value)) return id;
  return `ig-${m[1]}-${digest({ project: e.project, ...e.payload, value: withoutAnswer('decision.row', e.payload.value) })}`;
}

/**
 * What to write, in order: the genesis facts that differ, the replay's events, the importer's claims the ledger lacks;
 * in a whole import (`whole`), the findings' rows after the replay's events (DD-384).
 */
export function importDrafts(w: WriteInput, events: readonly LedgerEvent[]): WriteDraft[] {
  const c12 = w.commit.slice(0, 12);
  const facts: WriteDraft[] = [];
  const held = genesisFacts(w.spec, events);
  for (const p of w.projects) {
    const now = held.get(p.project) ?? new Map();
    const seen = new Set<string>();
    for (const f of w.facts.filter(x => x.project === p.project)) {
      const key = factKey(f.fact, f.value) ?? '';
      const k = `${f.fact}\u0000${key}`;
      seen.add(k);
      const was = now.get(k);
      if (f.fact === 'id.floor') {
        if (was && typeof was.value.max === 'number' && (f.value.max as number) <= was.value.max) continue;
      } else if (was && (w.answersAside ? jcs(withoutAnswer(f.fact, was.value)) === jcs(withoutAnswer(f.fact, f.value)) : jcs(was.value) === jcs(f.value))) {
        continue;
      }
      const payload = { fact: f.fact, value: f.value, source: f.source };
      facts.push({ id: `ig-${c12}-${digest({ project: p.project, ...payload })}`, type: 'genesis', project: p.project, subject: p.project, mode: 'derived', source: 'importer', payload });
    }
    if (w.unread?.includes(p.project)) continue;
    for (const [k, was] of now) {
      if (seen.has(k) || was.fact === 'id.floor') continue;
      const payload = { fact: was.fact, value: removal(was.fact, was.key), source: `koine@${w.commit.slice(0, 8)}:${p.page}:1` };
      facts.push({ id: `ig-${c12}-${digest({ project: p.project, ...payload })}`, type: 'genesis', project: p.project, subject: p.project, mode: 'derived', source: 'importer', payload });
    }
  }
  // A whole import: the findings' rows after the replay, whose old dispositions then find no row (DD-384).
  const late = (d: WriteDraft) => w.whole === true && d.payload.fact === 'finding.row';
  const out = facts.filter(d => !late(d));
  for (const d of w.replay) out.push({ ...d, mode: 'derived', source: 'reconciler' });
  out.push(...facts.filter(late));
  // The importer's claims the ledger does not hold yet (by subject, claim and values).
  const have = new Set(events.filter(e => e.type === 'claim.confirm' && e.source === 'importer' && isObj(e.payload))
    .map(e => jcs({ subject: e.subject, claim: e.payload.claim, values: e.payload.values })));
  for (const c of w.claims) {
    const k = jcs({ subject: c.subject, claim: c.claim, values: c.values });
    if (have.has(k)) continue;
    have.add(k);
    const payload = { claim: c.claim, record: c.record, values: c.values, commit: c.commit };
    out.push({ id: `ic-${c12}-${digest({ project: c.project, subject: c.subject, ...payload })}`, type: 'claim.confirm', project: c.project, subject: c.subject, mode: 'derived', source: 'importer', payload, note: `导入：${c.source}`.slice(0, 300) });
  }
  return out;
}

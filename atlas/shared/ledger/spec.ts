// The ledger spec: kinds.ts made into one JSON value with what the table spec of metadata.md gives
// (ledger/spec-json.ts builds it). validate.ts, projection.ts and the Python server
// (atlas/deploy/atlas_server/ledger.py) all read this value, never kinds.ts directly, so the two
// languages interpret one form.

import type { KindDef, LedgerType } from './kinds.ts';

export interface LedgerSpec {
  version: 1;
  limits: { eventBytes: number; batchEvents: number; noteChars: number; idChars: number };
  /** Regular expressions (anchored) by name: the fixed ones of kinds.ts and the ones built from the project key table. */
  shapes: Record<string, string>;
  envelope: Record<string, [LedgerType, boolean]>;
  kinds: Record<string, KindDef>;
  modes: string[];
  phases: string[];
  waitReasons: Record<string, { written: boolean; blocked: boolean }>;
  /** Lease prefix (finding prefix, or `OD-` and the decision letter) → project key. */
  prefixes: Record<string, string>;
  /** The work states and the verdict a projected task takes, from the spec's enumerations. */
  work: { planned: string; active: string; blocked: string; complete: string; verdict: string };
}

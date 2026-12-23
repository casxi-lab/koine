// The ledger spec: kinds.ts made into one JSON value with what the table spec of metadata.md gives
// (ledger/spec-json.ts builds it). validate.ts, projection.ts and the Python server
// (atlas/deploy/atlas_server/ledger.py) all read this value, never kinds.ts directly, so the two
// languages interpret one form.

import { SHARED_PREFIX_PROJECTS, type KindDef, type LedgerType } from './kinds.ts';

export interface LedgerSpec {
  version: 1;
  limits: { eventBytes: number; batchEvents: number; noteChars: number; depth: number };
  /** The server's keys of a stored event, and the `prev` of the first event. */
  chainKeys: string[];
  zeroHash: string;
  /** The pattern of the finding kinds (`finding.open` … `finding.note`). */
  findingKind: string;
  /** The events that act on the main group whatever their mode. */
  mainEvents: { type: string; fact?: string }[];
  /** Regular expressions (anchored) by name: the fixed ones of kinds.ts and the ones built from the project key table. */
  shapes: Record<string, string>;
  envelope: Record<string, [LedgerType, boolean]>;
  kinds: Record<string, KindDef>;
  modes: string[];
  phases: string[];
  waitReasons: Record<string, { written: boolean; blocked: boolean }>;
  /** The project keys, in the order of the project key table. */
  projects: string[];
  /** Lease prefix (finding prefix, or `OD-` and the decision letter) → project key. */
  prefixes: Record<string, string>;
  /** Lease prefix → the numbers one `id.lease` takes (编号与租约, 大小); a prefix without a size is not leased. */
  leaseSizes: Record<string, number>;
  /** Lease prefixes no one project holds (`ADR`): leased by any project, each segment under its lease event's project. */
  sharedPrefixes: string[];
  /** The work states and the verification result a projected task takes, from the spec's enumerations. */
  work: { planned: string; active: string; blocked: string; complete: string; result: string };
  /** The finding states a projected finding takes and the severity only the importer writes, from the spec's enumerations (发现状态, 严重度). */
  finding: { open: string; absorbed: string; resolved: string; transferred: string; deferred: string; unclassified: string };
}

/** Whether `prefix` is a shared lease prefix (`ADR`). */
export const isSharedPrefix = (spec: LedgerSpec, prefix: unknown): boolean => typeof prefix === 'string' && (spec.sharedPrefixes ?? []).includes(prefix);

/**
 * The projects of SHARED_PREFIX_PROJECTS that do not read 台账, `state` giving a project's state in the
 * effectivity table: with none, the numbers of the shared prefixes (ADR) come from the ledger, else they
 * are taken in git. The one reading of the guard of `id.lease` (guards.ts), the importer's floor of ADR
 * (ledger/import/importer.ts), CI's step 台账引用 (ci/ledger-refs.ts) and the writing tool's check of a
 * record's numbers (ledger/write/record.ts).
 */
export function sharedInGit(state: (project: string) => string | undefined): string[] {
  return SHARED_PREFIX_PROJECTS.filter(p => state(p) !== '台账');
}

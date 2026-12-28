// The ledger spec (shared/ledger/spec.ts) from the definition in shared/ledger/kinds.ts and the
// table spec of koine's docs/governance/metadata.md (extractor/lib/spec.ts): the project keys, the
// finding prefixes, the decision letters, the main lines that make a task number, and the work
// states and verification result, which atlas does not copy (ADR-0078 decision 23). `npm run ledger:spec`
// writes it for the server image (scripts/write-ledger-spec.ts).

import { ANSWER_NUMBERS, ANY_ANSWER_NUMBER, ANY_DECISION, CHAIN_KEYS, citedAnswer, ENVELOPE, FINDING_KIND, FIXED_SHAPES, KINDS, LEASE_SIZES, LEASE_STARTS, LIMITS, MAIN_EVENTS, MODES, PHASES, SHARED_PREFIXES, WAIT_REASONS, ZERO_HASH } from '../shared/ledger/kinds.ts';
import type { KindDef, LedgerType } from '../shared/ledger/kinds.ts';
import { replay, type LedgerEvent, type Projection } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import type { TableSpec } from '../extractor/lib/spec.ts';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alt = (xs: readonly string[]) => `(?:${xs.map(esc).join('|')})`;

/** The enumeration member named `name`, which the spec must give. */
function member(spec: TableSpec, valueType: string, name: string): string {
  if (!spec.enumeration(valueType).includes(name)) throw new Error(`the table spec's ${valueType} has no ${name}`);
  return name;
}

/**
 * The kinds with the claims' `result` made one of `results` (the spec's verification results but NOT
 * RUN) and, when given, the findings' `severity` one of `severities` (the spec's 严重度).
 */
export function kindsWithResults(results: readonly string[], severities?: readonly string[]): Record<string, KindDef> {
  const kinds = JSON.parse(JSON.stringify(KINDS)) as Record<string, KindDef>;
  for (const k of ['claim.propose', 'claim.confirm', 'claim.reject']) {
    const payload = kinds[k].payload as { t: 'obj'; fields: Record<string, [LedgerType, boolean]> };
    const values = payload.fields.values[0] as { t: 'obj'; fields: Record<string, [LedgerType, boolean]> };
    values.fields.result = [{ t: 'enum', of: [...results] }, false];
  }
  if (severities) {
    for (const k of ['finding.open', 'finding.grade']) {
      const payload = kinds[k].payload as { t: 'obj'; fields: Record<string, [LedgerType, boolean]> };
      payload.fields.severity = [{ t: 'enum', of: [...severities] }, true];
    }
  }
  return kinds;
}

/** The lease sizes: LEASE_SIZES', and LEASE_STARTS for a founded project's prefixes it does not name (a frozen project's have none). */
function leaseSizesOf(founded: readonly { findingPrefix?: string; decisionLetter?: string }[]): Record<string, number> {
  const out: Record<string, number> = { ...LEASE_SIZES };
  for (const k of founded) {
    if (k.findingPrefix) out[k.findingPrefix] ??= LEASE_STARTS.finding;
    if (k.decisionLetter) out[`OD-${k.decisionLetter}`] ??= LEASE_STARTS.decision;
  }
  return out;
}

export function ledgerSpec(spec: TableSpec): LedgerSpec {
  const keys = spec.projectKeys;
  if (keys.length === 0) throw new Error('the table spec gives no project keys');
  const staged = keys.filter(k => k.streams.length > 0);
  const task = staged.length
    ? `(?:${staged.map(k => `${esc(k.key)}/[0-9]+\\.[0-9]+/[${k.streams.join('')}][0-9]{2}`).join('|')})/T[0-9]{2}`
    : '(?!)';
  const findings = keys.filter(k => k.findingPrefix).map(k => k.findingPrefix!);
  const letters = keys.filter(k => k.decisionLetter).map(k => k.decisionLetter!);
  const prefixes: Record<string, string> = {};
  for (const k of keys) {
    if (k.findingPrefix) prefixes[k.findingPrefix] = k.key;
    if (k.decisionLetter) prefixes[`OD-${k.decisionLetter}`] = k.key;
  }
  const unknown = Object.keys(LEASE_SIZES).filter(p => !Object.hasOwn(prefixes, p) && !SHARED_PREFIXES.includes(p));
  if (unknown.length > 0) throw new Error(`lease sizes for prefixes the table spec does not give: ${unknown.join(', ')}`);
  const answer = [...new Set([...Object.keys(ANSWER_NUMBERS), ...staged.map(k => k.key)])].map(citedAnswer).join('|');
  return {
    version: 1,
    limits: { ...LIMITS },
    chainKeys: [...CHAIN_KEYS],
    zeroHash: ZERO_HASH,
    findingKind: FINDING_KIND,
    mainEvents: MAIN_EVENTS,
    shapes: {
      ...FIXED_SHAPES,
      project: `^${alt(keys.map(k => k.key))}$`,
      task: `^${task}$`,
      criterionRef: `^${task}#D[1-9][0-9]*$`,
      progressKey: `^(?:D[1-9][0-9]*|${task}#D[1-9][0-9]*)$`,
      finding: `^${alt(findings)}-[0-9]+$`,
      decision: `^OD-${alt(letters)}[0-9]+$`,
      prefix: `^${alt([...Object.keys(prefixes), ...SHARED_PREFIXES].sort())}$`,
      // A finding's stage (T61 `stage`: the project key, `/` and the version) and a finding event's basis
      // where the table names its kinds: a decision, an answer's number (any founded project's: citedAnswer), a
      // record or a pull request (`仓库键#编号`).
      projectStage: `^${alt(keys.map(k => k.key))}/[0-9]+\\.[0-9]+$`,
      basis: `^(?:OD-${alt(letters)}[0-9]+|${answer}|progress/history/[a-z][a-z0-9-]*/[^/]+\\.md|[a-z][a-z0-9-]*#[0-9]+)$`,
      answer: `^(?:${answer})$`,
    },
    envelope: ENVELOPE,
    kinds: kindsWithResults(spec.enumeration('验证结果').filter(r => r !== member(spec, '验证结果', 'NOT RUN')), spec.enumeration('严重度')),
    modes: [...MODES],
    phases: [...PHASES],
    waitReasons: WAIT_REASONS,
    projects: keys.map(k => k.key),
    prefixes,
    leaseSizes: leaseSizesOf(staged),
    sharedPrefixes: [...SHARED_PREFIXES],
    work: {
      planned: member(spec, '工作状态', 'PLANNED'),
      active: member(spec, '工作状态', 'IN PROGRESS'),
      blocked: member(spec, '工作状态', 'BLOCKED'),
      complete: member(spec, '工作状态', 'COMPLETE'),
      result: member(spec, '验证结果', 'NOT RUN'),
    },
    finding: {
      open: member(spec, '发现状态', 'OPEN'),
      absorbed: member(spec, '发现状态', 'ABSORBED'),
      resolved: member(spec, '发现状态', 'RESOLVED'),
      transferred: member(spec, '发现状态', 'TRANSFERRED'),
      deferred: member(spec, '发现状态', 'DEFERRED'),
      unclassified: member(spec, '严重度', '未分级'),
    },
  };
}

/**
 * The spec the server's image carries (scripts/write-ledger-spec.ts): the same, but that the shapes built from the
 * project key table read any project key, prefix and decision letter of the right form. Which projects and prefixes
 * there are, the ledger agent judges by main's key table before it signs (the only writer), and CI by the export; so
 * a project founded after the image was built is stored without a new image. The kinds, the enumerations and the
 * limits are the commit's: a change of those still needs one. `prefixes` stays the page's; the server adds the ones it
 * meets (deploy/atlas_server/ledger.py `apply_event`).
 */
export function serverSpec(spec: LedgerSpec): LedgerSpec {
  const project = '[a-z][a-z0-9-]*';
  const task = `${project}/[0-9]+\\.[0-9]+/[A-Z][0-9]{2}/T[0-9]{2}`;
  return {
    ...spec,
    shapes: {
      ...spec.shapes,
      project: `^${project}$`,
      task: `^${task}$`,
      criterionRef: `^${task}#D[1-9][0-9]*$`,
      progressKey: `^(?:D[1-9][0-9]*|${task}#D[1-9][0-9]*)$`,
      finding: '^[A-Z]{2}-[0-9]+$',
      decision: ANY_DECISION,
      prefix: `^(?:[A-Z]{2}|OD-[A-Z]|${spec.sharedPrefixes.map(esc).join('|')})$`,
      projectStage: `^${project}/[0-9]+\\.[0-9]+$`,
      basis: `^(?:OD-[A-Z][0-9]+|${ANY_ANSWER_NUMBER}|progress/history/[a-z][a-z0-9-]*/[^/]+\\.md|[a-z][a-z0-9-]*#[0-9]+)$`,
      answer: `^${ANY_ANSWER_NUMBER}$`,
    },
  };
}

/**
 * The projection of the exported events for a reader whose key table may be older than they are: a worktree or a pull
 * request that has not taken in main since a project was founded, whose events the branch already holds (its tasks are of
 * no shape the strict spec knows, and the replay would stop at the first event of one). `spec` is the reader's own; what
 * it then asks of the projection it asks of its own projects.
 */
export const replayExport = (spec: LedgerSpec, events: readonly LedgerEvent[]): Projection => replay(serverSpec(spec), events);

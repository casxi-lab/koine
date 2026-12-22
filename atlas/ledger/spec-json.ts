// The ledger spec (shared/ledger/spec.ts) from the definition in shared/ledger/kinds.ts and the
// table spec of koine's docs/governance/metadata.md (extractor/lib/spec.ts): the project keys, the
// finding prefixes, the decision letters, the main lines that make a task number, and the work
// states and verification result, which atlas does not copy (ADR-0078 decision 23). `npm run ledger:spec`
// writes it for the server image (scripts/write-ledger-spec.ts).

import { ANSWER_NUMBERS, CHAIN_KEYS, ENVELOPE, FINDING_KIND, FIXED_SHAPES, KINDS, LEASE_SIZES, LIMITS, MAIN_EVENTS, MODES, PHASES, SHARED_PREFIXES, WAIT_REASONS, ZERO_HASH } from '../shared/ledger/kinds.ts';
import type { KindDef, LedgerType } from '../shared/ledger/kinds.ts';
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
      // where the table names its kinds: a decision, an answer's number (any project's: ANSWER_NUMBERS), a
      // record or a pull request (`仓库键#编号`).
      projectStage: `^${alt(keys.map(k => k.key))}/[0-9]+\\.[0-9]+$`,
      basis: `^(?:OD-${alt(letters)}[0-9]+|${Object.values(ANSWER_NUMBERS).join('|')}|progress/history/[a-z][a-z0-9-]*/[^/]+\\.md|[a-z][a-z0-9-]*#[0-9]+)$`,
    },
    envelope: ENVELOPE,
    kinds: kindsWithResults(spec.enumeration('验证结果').filter(r => r !== member(spec, '验证结果', 'NOT RUN')), spec.enumeration('严重度')),
    modes: [...MODES],
    phases: [...PHASES],
    waitReasons: WAIT_REASONS,
    projects: keys.map(k => k.key),
    prefixes,
    leaseSizes: { ...LEASE_SIZES },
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

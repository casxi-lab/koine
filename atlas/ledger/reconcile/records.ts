// What a merged record claims (koine's docs/governance/metadata.md, 宣称与证据键; koine/0.3/A05/T01
// D1 and D2, the inventory's rows 17–34): the claims the reconciler compares with the ledger's
// pending ones, read from the record's YAML head only (共用判据 AT: no fact is read from the body).
//
// | claim      | evidence                                                         | kinds                         |
// | start      | `kind: start` or `kind: single`, and `task`                       | start, single                 |
// | checked    | `criteria_checked` (a start record's is batch 0), `criteria_others` | start, batch, close, stop, decision, single, plan-change (others only) |
// | unchecked  | `criteria_unchecked`                                              | batch, close, stop, decision  |
// | progress   | `criteria_progress`, its denominator from the latest `denominators` | batch, close, stop, decision, single |
// | close      | `closes: true` and `result`                                       | close, single                 |
// | finding    | `resolves`, `absorbs`, `rejects`, `defers` (one claim per number;  | by the key tables             |
// |            | `rejects` with the record's `task`, which the projection takes out |                               |
// |            | of the finding's assignees: 开工时拒绝, ADR-0082 decision 3)        |                               |
// | merged     | the record's path and merge commit (`record.merged`)              | every record                  |
//
// A single record (`kind: single`, ADR-0083 decision 4; koine/0.3/A03/T00 inventory no 30) is the evidence of its task's
// start, its checks (batch 1, every criterion) and its COMPLETE at once, and of the counts and dispositions its keys
// carry as the key tables give it them (`criteria_progress`, `absorbs`, `rejects`, `defers`; the table above).
//
// A plan change's `criteria_reopened` is no claim (由记录推出、不立宣称): the reconciler confirms the
// record for each task it names (`claim: merged`, the entry in `values`), and the projection reads
// that as the reopen (start record, D1, 设计定). Decision numbers in `resolves` and an ADR's
// `concludes` say where a decision is recorded (T57's `recorded_in`, DD-222).
//
// When the record was already on the first parent (a later change: an appended section, a backfill
// of its head), only what is new is claimed: list items not there before, and, for a record whose
// file-name date is not before the new keys' effective day, a scalar value that changed. A record
// dated before that day (an old record, OD-D279 question 2; every record while the day is not yet
// written) claims only new checks (`criteria_checked`, `criteria_others`: ADR-0081 decision 27)
// and new items of its list keys (追加的一节).
//
// A record's project is its history directory's; a maintenance record's is the project of the
// numbers it lists (its findings and decisions; ADR-0082 decision 6: one project, the prefixes
// alike), and koine's when it lists none or numbers of several projects (设计定: the maintenance
// directory is koine's; the guard refuses the dispositions of a record of several, review 1 H3).

import { jcs } from '../../shared/ledger/jcs.ts';
import { ANY_DECISION } from '../../shared/ledger/kinds.ts';
import { ownerOf } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';

export type Claim = 'start' | 'checked' | 'unchecked' | 'progress' | 'close' | 'finding';

export interface ClaimDraft {
  subject: string;
  claim: Claim;
  values: Record<string, unknown>;
}

export interface ReopenEntry {
  task: string;
  entry: Record<string, unknown>;
}

export interface RecordReading {
  path: string;
  kind?: string;
  task?: string;
  /** The record's `batch` (a start record's is 0). */
  batch?: number;
  /** The record's history directory (`progress/history/<dir>/`). */
  dir: string;
  /** The record's project: the directory's, or a maintenance record's by its numbers (see above). */
  project: string;
  /** A maintenance record's: the projects of the numbers it lists, sorted. */
  owners?: string[];
  claims: ClaimDraft[];
  reopen: ReopenEntry[];
  /** A plan change's `tasks`. */
  tasks: string[];
  /** Denominators the record freezes: task → criterion key → count. */
  denominators: Record<string, Record<string, number>>;
  /** Decision numbers in `resolves` (where the decision is recorded, DD-222). */
  decisions: string[];
  /** The numbers the record registers (`findings`). */
  findings: string[];
}

export type Head = Record<string, unknown>;

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined);

/** The YAML head of a record's text; undefined when it has none, or it does not parse to a mapping. */
export function readHead(text: string | undefined): Head | undefined {
  if (text === undefined) return undefined;
  const fm = splitFrontMatter(text);
  return fm.data;
}

/** The day a record's file name starts with (`progress/history/<dir>/<YYYY-MM-DD>-…`). */
export function fileDay(path: string): string | undefined {
  return /^progress\/history\/[^/]+\/([0-9]{4}-[0-9]{2}-[0-9]{2})-/.exec(path)?.[1];
}

/** Whether a record is old (OD-D279 question 2): dated before the new keys' effective day, or any record while the day is not written. */
export function isOld(path: string, effectiveDay: string | undefined): boolean {
  if (effectiveDay === undefined) return true;
  const day = fileDay(path);
  return day === undefined || day < effectiveDay;
}

// The kinds each disposition key is read from (metadata.md, the two key tables).
const FINDING_KEYS: Record<string, string[] | 'all'> = {
  resolves: 'all',
  absorbs: ['start', 'plan-change', 'single'],
  rejects: ['start', 'single'],
  defers: ['start', 'batch', 'close', 'decision', 'plan-change', 'single'],
};
const BATCH_KINDS = new Set(['batch', 'close', 'stop', 'decision']);
/** The kinds whose record is the evidence of the task's start; of its COMPLETE. */
const START_KINDS = new Set(['start', 'single']);
const CLOSE_KINDS = new Set(['close', 'single']);

/** Whether a record's head is the evidence of `task`'s start, whether or not it is new on main. */
export const startsTask = (head: Head | undefined, task: string): boolean => typeof head?.kind === 'string' && START_KINDS.has(head.kind) && head.task === task;

/** The task a criterion reference names, and its criterion key. */
export function splitRef(spec: LedgerSpec, ref: string): { task: string; crit: string } | undefined {
  const i = ref.lastIndexOf('#');
  if (i === -1) return undefined;
  const task = ref.slice(0, i);
  return new RegExp(spec.shapes.task).test(task) ? { task, crit: ref.slice(i + 1) } : undefined;
}

/** Everything a head claims, as if the record were new. */
function claimsOf(spec: LedgerSpec, head: Head): Omit<RecordReading, 'path' | 'dir' | 'project' | 'owners'> {
  const kind = str(head.kind);
  const taskShape = new RegExp(spec.shapes.task);
  const task = str(head.task) !== undefined && taskShape.test(head.task as string) ? (head.task as string) : undefined;
  const claims: ClaimDraft[] = [];
  const reopen: ReopenEntry[] = [];
  const denominators: Record<string, Record<string, number>> = {};
  const findingShape = new RegExp(spec.shapes.finding);
  const decisionShape = new RegExp(ANY_DECISION);

  if (kind !== undefined && START_KINDS.has(kind) && task) claims.push({ subject: task, claim: 'start', values: {} });

  // Checks: a start record's are batch 0; batch kinds and the single record; a plan change carries only other tasks' (a backfill, ADR-0081 decision 27).
  const checked = strList(head.criteria_checked);
  const others = strList(head.criteria_others);
  if (task && (kind === 'start' || kind === 'single' || (kind !== undefined && BATCH_KINDS.has(kind))) && (checked.length > 0 || others.length > 0)) {
    claims.push({ subject: task, claim: 'checked', values: { criteria_checked: checked, ...(others.length > 0 ? { criteria_others: others } : {}) } });
  } else if (others.length > 0 && (kind === 'plan-change' || (kind !== undefined && BATCH_KINDS.has(kind)))) {
    // Without a task: one claim per task the references name, on that task.
    const byTask = new Map<string, string[]>();
    for (const ref of others) {
      const r = splitRef(spec, ref);
      if (r) byTask.set(r.task, [...(byTask.get(r.task) ?? []), r.crit]);
    }
    for (const [t, crits] of byTask) claims.push({ subject: t, claim: 'checked', values: { criteria_checked: crits } });
  }

  if (task && kind !== undefined && (BATCH_KINDS.has(kind) || kind === 'single')) {
    if (typeof head.criteria_unchecked === 'number' && kind !== 'single') claims.push({ subject: task, claim: 'unchecked', values: { criteria_unchecked: head.criteria_unchecked } });
    if (isObj(head.criteria_progress)) {
      const progress = Object.fromEntries(Object.entries(head.criteria_progress).filter(([, v]) => typeof v === 'string'));
      if (Object.keys(progress).length > 0) claims.push({ subject: task, claim: 'progress', values: { criteria_progress: progress } });
    }
  }
  if (task && kind !== undefined && CLOSE_KINDS.has(kind) && head.closes === true && str(head.result)) claims.push({ subject: task, claim: 'close', values: { result: head.result } });

  const decisions: string[] = [];
  for (const [key, kinds] of Object.entries(FINDING_KEYS)) {
    if (kinds !== 'all' && (kind === undefined || !kinds.includes(kind))) continue;
    for (const id of strList(head[key])) {
      if (findingShape.test(id)) claims.push({ subject: id, claim: 'finding', values: { [key]: [id], ...(key === 'rejects' && task ? { task } : {}) } });
      else if (key === 'resolves' && decisionShape.test(id)) decisions.push(id);
    }
  }

  if (kind === 'plan-change' && Array.isArray(head.criteria_reopened)) {
    for (const e of head.criteria_reopened) {
      if (isObj(e) && typeof e.task === 'string' && taskShape.test(e.task)) reopen.push({ task: e.task, entry: e });
    }
  }

  // Frozen denominators: keys are the record's task's criteria, or criterion references (plan changes, DD-205).
  if (isObj(head.denominators)) {
    for (const [k, n] of Object.entries(head.denominators)) {
      if (typeof n !== 'number') continue;
      const r = splitRef(spec, k);
      const t = r?.task ?? task;
      const c = r?.crit ?? k;
      if (t && /^D[1-9][0-9]*$/.test(c)) (denominators[t] ??= {})[c] = n;
    }
  }

  const batch = kind === 'start' ? 0 : typeof head.batch === 'number' ? head.batch : undefined;
  return {
    kind, task, batch, claims, reopen, denominators, decisions,
    tasks: strList(head.tasks).filter(t => taskShape.test(t)),
    findings: strList(head.findings),
  };
}

const MAINTENANCE = 'maintenance';

/** The record's project, and for a maintenance record the projects of the numbers it lists. */
function projectOf(spec: LedgerSpec, dir: string, all: Omit<RecordReading, 'path' | 'dir' | 'project' | 'owners'>): { project: string; owners?: string[] } {
  if (dir !== MAINTENANCE) return { project: dir };
  const numbers = [...all.claims.filter(c => c.claim === 'finding').map(c => c.subject), ...all.decisions];
  const owners = [...new Set(numbers.map(n => ownerOf(spec, n)).filter((p): p is string => p !== undefined))].sort();
  return { project: owners.length === 1 ? owners[0] : 'koine', owners };
}

const keyOf = (c: ClaimDraft) => `${c.subject}\u0000${c.claim}`;

/**
 * What a record changed or added in a merge claims. `before`: its head on the first parent (undefined
 * for a new record); `old`: dated before the new keys' effective day (isOld).
 */
export function readRecord(spec: LedgerSpec, path: string, head: Head, before?: Head, old = false): RecordReading {
  const dir = path.split('/')[2] ?? '';
  const now = claimsOf(spec, head);
  const who = projectOf(spec, dir, now);
  if (!before) return { path, dir, ...who, ...now };
  const was = claimsOf(spec, before);
  const prev = new Map(was.claims.map(c => [keyOf(c), c]));
  const claims: ClaimDraft[] = [];
  for (const c of now.claims) {
    const p = prev.get(keyOf(c));
    if (c.claim === 'checked') {
      // New criteria only (a backfill's checks, an appended section's).
      const had = new Set([...strList(p?.values.criteria_checked)]);
      const hadOthers = new Set(strList(p?.values.criteria_others));
      const crit = strList(c.values.criteria_checked).filter(x => !had.has(x));
      const others = strList(c.values.criteria_others).filter(x => !hadOthers.has(x));
      if (crit.length > 0 || others.length > 0) claims.push({ ...c, values: { criteria_checked: crit, ...(others.length > 0 ? { criteria_others: others } : {}) } });
    } else if (c.claim === 'finding') {
      if (!p) claims.push(c); // a list item not there before
    } else if (!old && (!p || jcs(p.values) !== jcs(c.values))) {
      claims.push(c);
    }
  }
  const hadReopen = new Set(was.reopen.map(r => jcs(r.entry)));
  return {
    path, dir, ...who, ...now, claims,
    reopen: old ? [] : now.reopen.filter(r => !hadReopen.has(jcs(r.entry))),
    decisions: now.decisions.filter(d => !was.decisions.includes(d)),
  };
}

/**
 * The decision numbers an ADR's head concludes (`concludes`), where it may be recorded (DD-222, OD-D287): of any letter
 * (ANY_DECISION), those `_spec`'s key table does not have yet too, as claimsOf reads a record's `resolves`.
 */
export function adrConcludes(_spec: LedgerSpec, head: Head | undefined): string[] {
  const decisionShape = new RegExp(ANY_DECISION);
  return strList(head?.concludes).filter(d => decisionShape.test(d));
}

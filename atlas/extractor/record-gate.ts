// The gate on records and data files (koine/0.3/A00/T02 D2, D3): the parts of the spec gate
// (spec-gate.ts) that read the front matter of dated records and the TSV data files of
// progress/data/. Same mechanism and effective day (SPEC_GATE_FROM): only what a commit adds or
// changes, from that day on. The frozen readings are the start record's
// (progress/history/koine/2026-12-05-a00-t02-start.md, D2 and D3).
//
// - Records (D2): a dated record of a record directory of progress/history/ whose file name's day is
//   not before the effective day, when the commit adds or changes any of its lines:
//   - the keys ADR-0081 made required from the effective day (`spec-record-required`): those the
//     必填的键 cell of the kind table (T22) adds in its bracket after 自生效日起另加 (start
//     `batches`, batch `budget_used`, close `budget_used` and `result`), and `reviews` where that cell
//     names it, read as OD-D257 question 3 decided: batch, close and single records always
//     (REVIEWS_ALWAYS), stop and decision records (REVIEWS_WHEN) when `merges` is not empty or the
//     task's budget unit is 批 (the first clause of its task row's budget cell; when that page's T02
//     is in the transition constant the unit is not read and only `merges` counts);
//   - the values of the keys ADR-0081 added or widened and of `review_limits` (`spec-record-value`),
//     by the key tables' shapes, `reviews` taking 审查角色 and 审查结论; the two declaration keys are D3's; of
//     `answers` and `commands` the shape (shared/command/numbers.ts; ADR-0122, koine/0.4/A02/T00), and that a
//     record of maintenance/ has no `commands`: whether the ledger holds the numbers is not judged here;
//   - DD-206 (`spec-record-unmentioned`): when a line of `absorbs`, `rejects` or `defers` is added or
//     changed, each finding they list occurs in the body, in a file of this repository the body
//     links, or in a data file `artifacts` lists, in any section.
//   A key's lines run from its line to the next top-level key, so an item added to a block list is a
//   change of its key. The keys and values the extractor already checked (sources/front-matter.ts)
//   are not judged again.
// - A single record (ADR-0083; koine/0.3/A03/T00 inventory no 33 and 34): in its draft stage
//   (shared/single.ts draftStage) the keys required from the effective day and `reviews` are not judged
//   (the close side's); past it, it is compared with the commit its `frozen` names (`spec-record-frozen`):
//   the commit is in the history of the commit read (the draft pull request merges with a merge commit,
//   decision 7), the record is there, its section 冻结 reads byte for byte as there, the keys of the start
//   side (`baseline`, `denominators`, `context`, `absorbs`, `rejects`, `defers`) have the same values, and
//   each data file the head there declares in `artifact_sha256` (the frozen data files) is declared with the
//   same SHA-256 and reads the same at the commit read (decision 3). Judged whenever the record is added
//   or changed, so in the merge queue too.
// - A single record dated before S05's effective day (`spec-record-single-early`; ADR-0083 decision 20; koine/0.3/A03/T00
//   inventory no 37, batch 3): its head's kind is `single` or its file name ends `-single.md` (the ledger's reading,
//   koine#1411 review 1 R1-2), and its file name's day is before SINGLE_FROM (shared/single.ts), in either stage,
//   whenever the record is added or changed (`singleEarlyProblems`). The project's row of the effectivity table is not
//   read (decision 13: the writing tool judges it; one written by hand is the review's).
// - Declarations (D3, `spec-record-declaration`): when a line of `artifact_rows` or `artifact_sha256`
//   of such a record is added or changed, each path is in `artifacts`, a data file of this repository
//   that exists at the commit read, with that many data rows (the header aside) and that SHA-256 of
//   the whole file.
// - Data files (D3): a TSV of progress/data/<dir>/: the dialect (lib/tsv.ts, `spec-data-dialect`) and
//   the header equal to the 列 cell of its row in the directory README's file table (T39,
//   `spec-data-header`); a new file whole, also by the general column names' value types
//   (`spec-data-value`: `task`, `tasks`, `id` defined, `date`, `sha256`, `path`, `location`, `count`,
//   `rows`, “—” being a value; any other column is text); a changed file, or one renamed from a file
//   of the first parent, by its header and the dialect of its added and changed lines only (OD-D280,
//   kept by OD-D283: the value types only judge new files, so frozen evidence and the files still
//   maintained are not held by the general column names, plan change
//   progress/history/koine/2026-12-06-a00-t02-d3-plan-change.md). A row of a README's file table that
//   is added or changed is compared with its file's line 1 (`spec-data-register`). Files the commit
//   does not change are not judged.

import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { parsePage } from './lib/memory.ts';
import { splitFrontMatter } from '../parse/frontmatter.ts';
import type { Day } from '../shared/model.ts';
import { numberListProblem } from '../shared/command/numbers.ts';
import { jcs } from '../shared/ledger/jcs.ts';
import { draftStage, FREEZE_HEADING, sectionLines, sectionOf, singleEnding, START_SIDE_KEYS } from '../shared/single.ts';
import { enumeration } from './lib/spec.ts';
import { isDataFile, readTsv, tsvItems, tsvValue } from './lib/tsv.ts';
import { projectPattern } from './lib/projects.ts';
import { recordDirs } from './sources/front-matter.ts';
import { budgetUnit, cellProblem, structureOnly, type GateRules, type SpecProblem } from './spec-gate.ts';

/** What the record checks read from the spec page beyond lib/spec.ts. */
export interface RecordRules {
  /** The keys a kind requires from the effective day: those its 必填的键 cell (T22) adds after 自生效日起另加. */
  requiredFrom: ReadonlyMap<string, readonly string[]>;
  /** The kinds whose 必填的键 cell names `reviews`. */
  reviewKinds: ReadonlySet<string>;
  /** The values of `result` (the enumeration its 值 cell starts with, T24). */
  results: readonly string[];
}

/**
 * The kinds that require `reviews` in every record: batch and close records (OD-D257 question 3, the
 * start record's D2), and single records, whose T22 row writes `reviews` as a close record's
 * (“同批次记录”; ADR-0083 decision 2: a reviewed single record adds `reviews`, decision 22: the gate
 * reads the single record's required keys from the spec). koine's page defines `single` since
 * koine#948.
 */
export const REVIEWS_ALWAYS: ReadonlySet<string> = new Set(['batch', 'close', 'single']);

/**
 * The kinds that require `reviews` when `merges` is not empty or the task's budget unit is 批 (OD-D257
 * question 3). A kind whose 必填的键 cell names `reviews` and that is in neither set is not judged on
 * it: the tests read koine's page and fail on such a kind, so that its reading is decided first.
 */
export const REVIEWS_WHEN: ReadonlySet<string> = new Set(['stop', 'decision']);

const unticked = (s: string) => s.replace(/`/g, '').trim();

/** Read the record rules from the spec page's text (`spec`: the table spec of the same text). */
export function readRecordRules(specText: string, spec: GateRules['spec']): RecordRules {
  const requiredFrom = new Map<string, string[]>(), reviewKinds = new Set<string>();
  let results: string[] = [];
  for (const t of parsePage(specText).tables()) {
    if (spec.is('T22', t.headers)) {
      const kindAt = spec.index('T22', 0, t.headers), requiredAt = spec.index('T22', 2, t.headers);
      for (const row of t.rows) {
        const kind = unticked(row.plain[kindAt] ?? '');
        const cell = row.cells[requiredAt] ?? '';
        for (const bracket of cell.matchAll(/（([^（）]*)）/g)) {
          for (const clause of bracket[1].split('；')) {
            if (/^\s*自生效日起另加/.test(clause)) requiredFrom.set(kind, [...(requiredFrom.get(kind) ?? []), ...[...clause.matchAll(/`([^`]+)`/g)].map(m => m[1])]);
          }
        }
        if (/`reviews`/.test(cell)) reviewKinds.add(kind);
      }
    } else if (spec.is('T24', t.headers)) {
      const keyAt = spec.index('T24', 0, t.headers), valueAt = spec.index('T24', 2, t.headers);
      for (const row of t.rows) if (unticked(row.plain[keyAt] ?? '') === 'result') results = [...enumeration(row.cells[valueAt] ?? '')];
    }
  }
  return { requiredFrom, reviewKinds, results };
}

/** A dated record of a record directory (recordDirs), and its file name's day. */
const datedRecord = () => projectPattern('dated-record', () => new RegExp(`^progress/history/(?:${recordDirs().join('|')})/(\\d{4}-\\d{2}-\\d{2})-[a-z0-9][a-z0-9.-]*\\.md$`));

/**
 * The file name's day of a dated record of a record directory, or undefined (gate.ts's `recordDay` is
 * that of any file under progress/history/, archived ones too).
 */
export function datedRecordDay(path: string): Day | undefined {
  return datedRecord().exec(path)?.[1] as Day | undefined;
}

/**
 * The file lines of each top-level key of a front matter block (the block starts on line 2 and its
 * closing `---` is on `end`): from the key's line to the line before the next top-level key or the
 * closing line, so a block list's items and a flow mapping's continued lines belong to their key.
 */
function keyRanges(raw: string, end: number): Map<string, { from: number; to: number }> {
  const out = new Map<string, { from: number; to: number }>();
  let last: { from: number; to: number } | undefined;
  raw.split('\n').forEach((l, i) => {
    const m = /^([a-z][a-z0-9_]*):/.exec(l);
    if (!m) return;
    if (last) last.to = i + 1;
    last = { from: i + 2, to: end - 1 };
    if (!out.has(m[1])) out.set(m[1], last);
  });
  return out;
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const shown = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));
const HEX64 = /^[0-9a-f]{64}$/;
const CRITERION_KEY = /^D[1-9]\d*$/;

/** The reference shapes the key tables use, from the spec's key tables. */
function shapes(r: GateRules) {
  const repos = r.spec.repoKeys.map(k => k.key).join('|');
  const prefixes = r.spec.projectKeys.flatMap(p => (p.findingPrefix ? [p.findingPrefix] : [])).join('|');
  const projects = r.spec.projectKeys.map(p => p.key).join('|');
  return {
    pr: new RegExp(`^(?:${repos})#[1-9]\\d*$`),
    commit: new RegExp(`^(?:${repos})@[0-9a-f]{7,40}$`),
    finding: new RegExp(`^(?:${prefixes})-\\d{2,4}$`),
    criterion: new RegExp(`^(?:${projects})/\\d+\\.\\d+/[A-Z]\\d{2}/T\\d{2}#D[1-9]\\d*$`),
  };
}

/** Why the value of a key of NEW_KEYS is not of its shape (`rr`: the record rules), or undefined. */
export function newKeyProblem(key: string, value: unknown, r: GateRules, rr: RecordRules): string | undefined {
  const s = shapes(r);
  const list = (item: (v: unknown) => string | undefined): string | undefined => {
    if (!Array.isArray(value) || value.length === 0) return 'must be a non-empty list';
    for (const v of value) {
      const why = item(v);
      if (why) return why;
    }
    return new Set(value.map(v => JSON.stringify(v))).size === value.length ? undefined : 'lists an entry twice';
  };
  const pattern = (re: RegExp, what: string) => (v: unknown) => (typeof v === 'string' && re.test(v) ? undefined : `${shown(v)} is not ${what}`);
  switch (key) {
    case 'batches': {
      if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0) return 'must be a non-empty mapping of batch numbers to criterion key lists';
      for (const [n, keys] of Object.entries(value)) {
        if (!/^[1-9]\d*$/.test(n)) return `${n} is not a batch number (a positive integer)`;
        if (!Array.isArray(keys) || !keys.every(k => typeof k === 'string' && CRITERION_KEY.test(k)) || new Set(keys).size !== keys.length) return `batch ${n} must map to a list of distinct criterion keys (Dn), [] for none`;
      }
      return undefined;
    }
    case 'review_limits': {
      if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0) return 'must be a non-empty mapping of batch numbers to review rounds';
      for (const [n, rounds] of Object.entries(value)) {
        if (!/^[1-9]\d*$/.test(n)) return `${n} is not a batch number (a positive integer)`;
        if (!isInt(rounds) || rounds < 1) return `batch ${n} must map to its number of review rounds (a positive integer)`;
      }
      return undefined;
    }
    case 'budget_used':
    case 'gate_runs_used':
      return isInt(value) && value >= 0 ? undefined : `${shown(value)} is not a non-negative integer`;
    case 'budget_prs':
      return list(pattern(s.pr, 'a PR reference (repo#n)'));
    case 'absorbs':
    case 'rejects':
    case 'defers':
      return list(pattern(s.finding, 'a finding number'));
    case 'criteria_others':
      return list(v => {
        const why = pattern(s.criterion, 'a criterion reference (task ID#Dn)')(v);
        if (why) return why;
        const task = String(v).split('#')[0];
        return r.defs.tasks.has(task) ? undefined : `${task} is not defined in a stage plan`;
      });
    case 'result':
      return typeof value === 'string' && rr.results.includes(value) ? undefined : `${shown(value)} is not one of ${rr.results.join(', ')}`;
    case 'reviews':
      return list(v => reviewProblem(v, r, s));
    case 'answers':
    case 'commands':
      return numberListProblem(key, value, r.spec.projectKeys.map(p => p.key));
    default:
      return undefined;
  }
}

/** The keys of an entry of `reviews` (metadata.md#历史记录, 审查). */
const REVIEW_KEYS = ['round', 'role', 'lens', 'commit', 'draft_sha256', 'verdict', 'sha256', 'pr'];

function reviewProblem(v: unknown, r: GateRules, s: ReturnType<typeof shapes>): string | undefined {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return `${shown(v)} is not a mapping`;
  const e = v as Record<string, unknown>;
  const other = Object.keys(e).filter(k => !REVIEW_KEYS.includes(k));
  if (other.length > 0) return `an entry has the keys ${other.join(', ')}, which reviews does not`;
  if (!isInt(e.round) || e.round < 1) return 'an entry\'s round must be a positive integer';
  const roles = r.spec.enumeration('审查角色'), verdicts = r.spec.enumeration('审查结论');
  if (typeof e.role !== 'string' || !roles.includes(e.role)) return `an entry's role ${shown(e.role)} is not one of ${roles.join(', ')}`;
  if (typeof e.verdict !== 'string' || !verdicts.includes(e.verdict)) return `an entry's verdict ${shown(e.verdict)} is not one of ${verdicts.join(', ')}`;
  if ((e.commit === undefined) === (e.draft_sha256 === undefined)) return 'an entry has exactly one of commit and draft_sha256';
  if (e.commit !== undefined && !(typeof e.commit === 'string' && s.commit.test(e.commit))) return `an entry's commit ${shown(e.commit)} is not a commit reference (repo@sha)`;
  if (e.draft_sha256 !== undefined && !(typeof e.draft_sha256 === 'string' && HEX64.test(e.draft_sha256))) return 'an entry\'s draft_sha256 is not 64 lowercase hexadecimal digits';
  if (!(typeof e.sha256 === 'string' && HEX64.test(e.sha256))) return 'an entry\'s sha256 is not 64 lowercase hexadecimal digits';
  if (e.lens !== undefined && !(typeof e.lens === 'string' && e.lens.trim() !== '')) return 'an entry\'s lens is not a name';
  if (e.pr !== undefined && !(typeof e.pr === 'string' && s.pr.test(e.pr))) return `an entry's pr ${shown(e.pr)} is not a PR reference (repo#n)`;
  return undefined;
}

/** The keys whose values D2 judges: those ADR-0081 added or widened, the declaration keys aside, `review_limits`, and ADR-0122's two. */
export const NEW_KEYS = ['batches', 'review_limits', 'budget_used', 'budget_prs', 'gate_runs_used', 'reviews', 'absorbs', 'rejects', 'defers', 'criteria_others', 'result', 'answers', 'commands'];

/** The files of this repository a record's body links (relative links resolved from its directory; anchors dropped). */
function linkedFiles(path: string, body: string): string[] {
  const out = new Set<string>();
  for (const m of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    const url = m[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('#')) continue;
    const file = url.split('#')[0];
    if (!file) continue;
    let dec = file;
    try {
      dec = decodeURIComponent(file);
    } catch {
      // keep it as written
    }
    const joined = posix.normalize(posix.join(posix.dirname(path), dec));
    if (!joined.startsWith('../')) out.add(joined);
  }
  return [...out];
}

/** Whether `id` occurs in `text` as a whole number (`DD-21` not in `DD-212`). */
const mentions = (text: string, id: string) => new RegExp(`(?<![A-Za-z0-9-])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![0-9])`).test(text);

/** The budget unit of a task's row (the first clause of its budget cell), or undefined when it cannot be read. */
function taskUnit(task: unknown, r: GateRules): string | undefined {
  if (typeof task !== 'string') return undefined;
  const plan = r.defs.taskPlans.get(task);
  if (!plan || structureOnly(plan.path, 'T02', r.currentStatus)) return undefined;
  return budgetUnit(unticked(plan.budget), r);
}

export interface RecordInput {
  path: string;
  text: string;
  /** The added and changed lines (undefined: every line). */
  lines?: ReadonlySet<number>;
  /** A file of this repository at the commit read. */
  read: (path: string) => Promise<string | undefined>;
  /**
   * The commit a single record's `frozen` names (the reference without its repository key): undefined when it names
   * none of the repository; else whether it is in the history of the commit read, and its files. Absent: not judged.
   */
  frozenAt?: (ref: string) => Promise<FrozenCommit | undefined>;
}

/** The commit a single record's `frozen` names (RecordInput.frozenAt). */
export interface FrozenCommit {
  commit: string;
  /** In the history of the commit read (an ancestor of it, or it). */
  inHistory: boolean;
  read: (path: string) => Promise<string | undefined>;
}

/**
 * The problems of a dated record from `from` on (D2, and the declarations of D3): see the head of this
 * module. Undefined front matter, kinds and keys outside the tables are the extractor's to report.
 */
export async function recordProblems(input: RecordInput, from: Day, r: GateRules): Promise<SpecProblem[]> {
  const out: SpecProblem[] = [];
  const day = datedRecordDay(input.path);
  if (!day || day < from || !r.records) return out;
  if (input.lines && input.lines.size === 0) return out;
  const fm = splitFrontMatter(input.text);
  const data = fm.data;
  if (!data || typeof data.kind !== 'string') return out;
  const rr = r.records;
  const kind = data.kind;
  // A single record in its draft stage is judged on its start side only (ADR-0083 decision 8).
  const draft = draftStage(data);
  const ranges = keyRanges(fm.raw ?? '', fm.endLine ?? 1);
  const at = new Map([...ranges].map(([k, v]) => [k, v.from]));
  // A key is changed when any of its lines is (M1 of batch 2's review: a block list's added item too).
  const changed = (key: string) => {
    const range = ranges.get(key);
    if (!range) return false;
    if (!input.lines) return true;
    for (let l = range.from; l <= range.to; l++) if (input.lines.has(l)) return true;
    return false;
  };
  // Required from the effective day (the close side's of a single record in its draft stage are not).
  for (const key of draft ? [] : rr.requiredFrom.get(kind) ?? []) {
    if (data[key] === undefined) out.push({ code: 'spec-record-required', line: 1, message: `a ${kind} record from ${from} on has no ${key} (ADR-0081, required from the effective day)` });
  }
  if (rr.reviewKinds.has(kind) && data.reviews === undefined && !draft) {
    const merges = Array.isArray(data.merges) && data.merges.length > 0;
    const unit = taskUnit(data.task, r);
    if (REVIEWS_ALWAYS.has(kind)) out.push({ code: 'spec-record-required', line: 1, message: `a ${kind} record from ${from} on has no reviews (OD-D257 question 3, ADR-0083: batch, close and single records always)` });
    else if (REVIEWS_WHEN.has(kind) && (merges || unit === '批')) out.push({ code: 'spec-record-required', line: 1, message: `a ${kind} record from ${from} on has no reviews, and ${merges ? 'merges is not empty' : 'its task\'s budget unit is 批'} (OD-D257 question 3)` });
  }
  // The values of the new keys.
  for (const key of NEW_KEYS) {
    if (data[key] === undefined) continue;
    const why = newKeyProblem(key, data[key], r, rr);
    if (why) out.push({ code: 'spec-record-value', line: at.get(key) ?? 1, message: `${key}: ${why}` });
  }
  if (data.commands !== undefined && input.path.startsWith('progress/history/maintenance/')) {
    out.push({ code: 'spec-record-value', line: at.get('commands') ?? 1, message: 'commands: no advance leads to a maintenance record, which does not have this key' });
  }
  // DD-206: each finding of absorbs, rejects and defers occurs in the body, a linked file or a data file of artifacts.
  const listed = ['absorbs', 'rejects', 'defers'].filter(k => changed(k) && Array.isArray(data[k]));
  if (listed.length > 0) {
    const artifacts = Array.isArray(data.artifacts) ? data.artifacts.filter((a): a is string => typeof a === 'string' && isDataFile(a)) : [];
    const texts = [fm.body];
    for (const f of [...linkedFiles(input.path, fm.body), ...artifacts]) {
      const t = await input.read(f);
      if (t !== undefined) texts.push(t);
    }
    for (const key of listed) {
      for (const id of data[key] as unknown[]) {
        if (typeof id === 'string' && !texts.some(t => mentions(t, id))) {
          out.push({ code: 'spec-record-unmentioned', line: at.get(key) ?? 1, message: `${key}: ${id} occurs neither in the body, nor in a file of this repository the body links, nor in a data file of artifacts (DD-206)` });
        }
      }
    }
  }
  // A single record past its draft stage, against the commit `frozen` names (ADR-0083 decision 3).
  if (kind === 'single' && !draft && input.frozenAt) out.push(...await frozenProblems(input, data, at));
  // D3: the declarations.
  for (const key of ['artifact_rows', 'artifact_sha256']) {
    if (!changed(key)) continue;
    const value = data[key];
    if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0) {
      out.push({ code: 'spec-record-declaration', line: at.get(key)!, message: `${key} must be a non-empty mapping of data file paths` });
      continue;
    }
    const artifacts = Array.isArray(data.artifacts) ? data.artifacts : [];
    for (const [path, declared] of Object.entries(value)) {
      const why = await declarationProblem(key, path, declared, artifacts, input.read);
      if (why) out.push({ code: 'spec-record-declaration', line: at.get(key)!, message: `${key}: ${path}: ${why}` });
    }
  }
  return out;
}

/**
 * A single record dated before S05's effective day `singleFrom` (SINGLE_FROM; `spec-record-single-early`, see the head of
 * this module): a record whose head's kind is `single` or whose file name ends `-single.md` (the path the ledger's guards
 * and the reconciler tell a single record by, shared/single.ts), and whose file name's day, the freeze day, is before it.
 * A task that started before the effective day writes a start and a close record (ADR-0083 decision 20).
 */
export function singleEarlyProblems(path: string, text: string, singleFrom: Day): SpecProblem[] {
  const day = datedRecordDay(path);
  if (!day || day >= singleFrom || (!singleEnding(path) && splitFrontMatter(text).data?.kind !== 'single')) return [];
  return [{ code: 'spec-record-single-early', line: 1, message: `a single record is written from S05's effective day on, ${singleFrom} (ADR-0083 decision 20; SINGLE_FROM): this one is dated ${day}; a task started before that day writes a start and a close record (metadata.md 单份记录)` }];
}

const same = (a: unknown, b: unknown) => (a === undefined || b === undefined ? a === b : jcs(a) === jcs(b));
const isMap = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * A single record against the commit its `frozen` names (ADR-0083 decision 3; inventory no 33, `spec-record-frozen`):
 * the section 冻结, the keys of the start side and the frozen data files are as there. `at`: each key's line.
 */
async function frozenProblems(input: RecordInput, data: Record<string, unknown>, at: ReadonlyMap<string, number>): Promise<SpecProblem[]> {
  const out: SpecProblem[] = [];
  const ref = data.frozen;
  if (typeof ref !== 'string') return out; // its shape is the front matter checks' (a commit reference)
  const line = at.get('frozen') ?? 1;
  const say = (message: string, l = line) => out.push({ code: 'spec-record-frozen', line: l, message: `${message} (ADR-0083 decision 3: from frozen on, the section 冻结, the start side's keys and the frozen data files are not changed; a value to correct is written in the second section)` });
  const commit = await input.frozenAt!(ref.replace(/^[a-z][a-z-]*@/, ''));
  if (!commit) {
    out.push({ code: 'spec-record-frozen', line, message: `frozen ${ref} names no commit of the repository read` });
    return out;
  }
  if (!commit.inHistory) out.push({ code: 'spec-record-frozen', line, message: `frozen ${ref} is not in the history of the commit read: the draft pull request is merged with a merge commit, not squashed, so that frozen is on main (ADR-0083 decision 7)` });
  const then = await commit.read(input.path);
  if (then === undefined) {
    out.push({ code: 'spec-record-frozen', line, message: `${input.path} is not at frozen ${ref}: frozen names the commit of the draft pull request that holds the section 冻结` });
    return out;
  }
  const was = sectionOf(then, FREEZE_HEADING);
  const now = sectionLines(input.text, FREEZE_HEADING);
  if (was === undefined) say(`${input.path} at frozen ${ref} has no section 冻结`);
  else if (now === undefined) say('the record has no section 冻结');
  else if (now.lines.slice(now.first, now.end).join('\n') !== was) say(`the section 冻结 differs from frozen ${ref}'s`, now.first + 1);
  const head = splitFrontMatter(then).data ?? {};
  for (const key of START_SIDE_KEYS) {
    if (!same(head[key], data[key])) say(`${key} differs from frozen ${ref}'s`, at.get(key) ?? line);
  }
  // The frozen data files: those the head at frozen declares in artifact_sha256.
  const frozenSums = isMap(head.artifact_sha256) ? head.artifact_sha256 : {};
  const sums = isMap(data.artifact_sha256) ? data.artifact_sha256 : {};
  for (const [path, sum] of Object.entries(frozenSums)) {
    if (!same(sums[path], sum)) say(`artifact_sha256: ${path} is a data file frozen with ${String(sum).slice(0, 12)}… at ${ref}; the head gives ${sums[path] === undefined ? 'none' : `${String(sums[path]).slice(0, 12)}…`}`, at.get('artifact_sha256') ?? line);
    const [a, b] = [await commit.read(path), await input.read(path)];
    if (a !== b) say(`${path}, a data file frozen at ${ref}, ${b === undefined ? 'is not at the commit read' : 'differs there from the commit read'}`, at.get('artifact_sha256') ?? line);
  }
  return out;
}

async function declarationProblem(key: string, path: string, declared: unknown, artifacts: readonly unknown[], read: RecordInput['read']): Promise<string | undefined> {
  if (!artifacts.includes(path)) return 'is not in artifacts';
  if (!isDataFile(path)) return 'is not a data file of this repository (progress/data/<dir>/*.tsv, citations-known.tsv, extractor-warnings.tsv)';
  const text = await read(path);
  if (text === undefined) return 'does not exist at the commit read';
  if (key === 'artifact_rows') {
    if (!isInt(declared) || declared < 0) return `${shown(declared)} is not a non-negative integer`;
    const rows = text.split('\n').filter((l, i, all) => !(i === all.length - 1 && l === '')).length - 1;
    return rows === declared ? undefined : `declares ${declared} data rows, the file has ${rows}`;
  }
  if (!(typeof declared === 'string' && HEX64.test(declared))) return `${shown(declared)} is not 64 lowercase hexadecimal digits`;
  const sha = createHash('sha256').update(text, 'utf8').digest('hex');
  return sha === declared ? undefined : `declares SHA-256 ${declared.slice(0, 12)}…, the file's is ${sha.slice(0, 12)}…`;
}

// ---- data files ----

/** One row of a data directory's file table (T39): the file it links and its columns. */
export interface Registered {
  line: number;
  file: string;
  columns: string[];
  lists: Set<string>;
}

/** The rows of the file table of a data directory's README (T39) at `dir` (`progress/data/<dir>`). */
export function registeredFiles(readme: string, dir: string, r: GateRules): Registered[] {
  const out: Registered[] = [];
  for (const t of parsePage(readme).tables()) {
    if (!r.spec.is('T39', t.headers)) continue;
    const fileAt = r.spec.index('T39', 0, t.headers), colsAt = r.spec.index('T39', 2, t.headers);
    for (const row of t.rows) {
      const link = row.links.find(l => l.cell === fileAt);
      if (!link) continue;
      const file = posix.normalize(posix.join(dir, link.url.split('#')[0]));
      const columns: string[] = [], lists = new Set<string>();
      for (const m of (row.cells[colsAt] ?? '').matchAll(/`([^`]+)`(（列表）)?/g)) {
        columns.push(m[1]);
        if (m[2]) lists.add(m[1]);
      }
      out.push({ line: row.line, file, columns, lists });
    }
  }
  return out;
}

/** The value types of the general column names of data files (metadata.md#数据文件, 通用列名). */
const GENERAL: Record<string, string> = { task: '任务编号', tasks: '任务编号', id: 'id', date: '日期', sha256: 'sha256', path: '路径', location: 'location', count: '整数', rows: '整数' };

/** Why a value of a general column is not of its type, or undefined (other columns are text). */
function generalProblem(column: string, value: string, r: GateRules): string | undefined {
  const vt = GENERAL[column];
  if (!vt) return undefined;
  // “—” is a value, not empty (metadata.md#数据文件): no general column takes it.
  if (value === '—') return '"—" is a value, not empty (an empty value is written -)';
  if (vt === 'sha256') return HEX64.test(value) ? undefined : `"${value}" is not 64 lowercase hexadecimal digits`;
  if (vt === 'location') return /^(?:[a-z][a-z0-9-]*@[0-9a-f]{7,40}:)?[^\s:]+:\d+(?:[-–]\d+)?$/.test(value) ? undefined : `"${value}" is not path:line or repo@commit:path:line`;
  if (vt === 'id') {
    const findings = cellProblem('发现编号', value, value, false, { id: 'data', column, note: '', rules: r, links: 0 });
    const decisions = cellProblem('决定编号', value, value, false, { id: 'data', column, note: '', rules: r, links: 0 });
    if (findings && decisions) return `"${value}" is neither a finding nor a decision number`;
    return r.defs.findings.has(value) || r.defs.decisions.has(value) ? undefined : `${value} is not defined (no finding or owner decision of that number)`;
  }
  return cellProblem(vt, value, value, false, { id: 'data', column, note: '', rules: r, links: 0 });
}

/**
 * The problems of a data file at `path` (D3): `text` its content, `register` its row in the README's
 * file table (undefined: none), `lines` the added and changed lines (undefined: a new file, every line,
 * the general columns' value types too; given: a changed file, the dialect of those lines and the
 * header only, OD-D280).
 */
export function dataFileProblems(path: string, text: string, register: Registered | undefined, r: GateRules, lines?: ReadonlySet<number>): SpecProblem[] {
  const out: SpecProblem[] = [];
  const lists = new Set([...(register?.lists ?? []), 'tasks']);
  const { table, problems } = readTsv(text, lines, lists);
  for (const p of problems) out.push({ code: 'spec-data-dialect', line: p.line, message: p.problem });
  if (!register) out.push({ code: 'spec-data-header', line: 1, message: `${path} has no row in the file table of ${posix.dirname(path)}/README.md` });
  else if (register.columns.join('\t') !== table.header.join('\t')) {
    out.push({ code: 'spec-data-header', line: 1, message: `the header is ${table.header.join(' ')}, the README's file table registers ${register.columns.join(' ')}` });
  }
  // OD-D280: the general columns' value types only in a new file.
  for (const row of lines ? [] : table.rows) {
    table.header.forEach((column, i) => {
      const f = row.fields[i];
      if (f === undefined || f === '-') return;
      for (const item of lists.has(column) ? tsvItems(f) : [f]) {
        const value = tsvValue(item) ?? item;
        const why = generalProblem(column, value, r);
        if (why) out.push({ code: 'spec-data-value', line: row.line, message: `column ${column}: ${why}` });
      }
    });
  }
  return out;
}

/** The problems of the rows of a README file table in `lines` (D3): each against its file's line 1. */
export async function registerProblems(readme: string, dir: string, r: GateRules, read: RecordInput['read'], lines?: ReadonlySet<number>): Promise<SpecProblem[]> {
  const out: SpecProblem[] = [];
  for (const reg of registeredFiles(readme, dir, r)) {
    if (lines && !lines.has(reg.line)) continue;
    const text = await read(reg.file);
    if (text === undefined) {
      out.push({ code: 'spec-data-register', line: reg.line, message: `${reg.file} does not exist` });
      continue;
    }
    const header = (text.replace(/^﻿/, '').split('\n')[0] ?? '').split('\t');
    if (header.join('\t') !== reg.columns.join('\t')) out.push({ code: 'spec-data-register', line: reg.line, message: `registers ${reg.columns.join(' ')} for ${reg.file}, whose line 1 is ${header.join(' ')}` });
  }
  return out;
}

/** The data directory of a path under progress/data/ (`progress/data/<dir>`), or undefined. */
export function dataDir(path: string): string | undefined {
  return /^(progress\/data\/[^/]+)\/[^/]+$/.exec(path)?.[1];
}

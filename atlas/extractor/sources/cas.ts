// The checks of the frozen CAS material that koine/0.3/A01/T03 batch 1 moved from scripts/check_cas_tracks.py,
// check_cas_stages.py and check_cas_records.py (progress/data/koine-0.3/a01-t03-port-map.tsv names each Python function
// and test and where it went): the owner's "both" (OD-D314 question 2). The frozen files those checks read are locked by
// their SHA-256, and the one judgment that looks at current pages, whether their `cas/…` IDs are defined, is ported with
// the definitions read from the frozen files. Every judgment is an error; the codes:
//
// - `frozen-digest`: the lock FROZEN_LOCK (progress/data/koine-0.3/a01-t03-frozen-lock.tsv, 26 files at the start
//   commit, OD-D318 question 1) is not at the commit read, its own SHA-256 is not the pinned FROZEN_LOCK_SHA256, or it
//   cannot be read (its header, a path, a SHA-256); a locked file is missing or its SHA-256 is not the locked one; or a
//   file the three checks would read by their reading rules is not in the lock: a CAS proposal record (a Markdown
//   document `archive/docs/proposals/cas-*.md`, check_cas_records), a stage plan (`archive/plans/archive/cas-<n>.<n>.md`)
//   and the status page of a stage plan (`archive/progress/archive/` with the plan's name; check_cas_stages; a status
//   page without its plan was never read).
//   This replaces every judgment of the three checks on the frozen files themselves (their shape, states,
//   dependencies, versions and the records' rules R1–R7): the files are as they were when the checks passed on them.
//   The pin keeps the lock itself as it was frozen: one change cannot edit a locked file and its row of the lock, nor
//   delete the lock and write it again from the files as they are. Its messages ask to undo the change (UNCHANGED).
// - `cas-ref-undefined`, `cas-range-invalid`, `cas-range-undefined`: on the current pages, the checkers' references
//   and ID ranges, with their messages (without the path in front, which the source gives): check_cas_tracks's
//   `cas/<stream><nn>…` (`undefined CAS reference`, `invalid CAS ID range`, `range contains undefined CAS ID`) and
//   check_cas_stages's `cas/<stage>/…` (`undefined CAS stage reference`, `invalid CAS stage ID range`, `range contains
//   undefined CAS stage ID`). A reference is reported once per document (the checkers' set), at its first line; a range
//   at each place. The current pages are the Markdown documents outside archive/ and outside any `history` or
//   `decisions` directory (OD-D314 question 2): narrower than the checkers, which also read the archived pages outside
//   history (the 26 locked files hold their references as they were; the other archived pages are watched by the
//   warning doc-frozen-edited of sources/docs.ts only).
//
// The definitions are read from the frozen files at the commit read, as the checkers read them, with the tables of the
// parse layer (S06; a cell is its text without the backticks at its ends): the feature and performance plans
// (`archive/plans/archive/cas-features.md`, `cas-performance.md`: rows whose first cell is a milestone `cas/[FP]nn` with
// three cells or a task `cas/[FP]nn/Tnn` with four), the ID migration page (`archive/plans/cas-id-migration.md`: the
// renumbered IDs `cas/[FV]nn` of rows with three cells, and the aliases `cas/Mnn[/Tnn]` with the IDs of their second
// cell), and the stage plans (`archive/plans/archive/cas-<n>.<n>.md`: rows whose first cell is an ID of that stage, a
// milestone with three cells or a task with four). A tracks reference is known when it is defined, an alias or
// renumbered, a task of a renumbered milestone, or a task `cas/Mnn/Tnn` of an alias with one target that defines that
// task; a stage reference when it is defined. The references are read in the lines of check-docs's prose
// (lib/prose.ts) with Python's \b and \d (lib/py.ts; a tracks reference may end in "-", after which \b wants a word
// character).
//
// The overlap with the two warnings of sources/docs.ts is kept. `doc-frozen-edited` reports a change of the content of
// any frozen file in the first-parent history beyond the migration exception, and stops the check job only when not
// registered; the lock is an error, only for its files, without exceptions. So an edit of a locked file beyond the
// exception gives both, and an edit within it (link paths only), a move or a deletion gives `frozen-digest` alone.
// `doc-frozen-basis` reports a link of an active or legacy document to a frozen or archived file without a pinned
// commit, which the lock does not judge.
//
// `checkFrozenLock`, `casDefinitions` and `checkCasReferences` are pure; `extractCas` reads koine at the commit of the
// run, not a head read as history (checked by the checker of its time) nor a run without a table spec (like the other
// checks moved from check-docs). The pin is a parameter of both: a run on an invented repository, whose lock is its
// own, gives that lock's SHA-256 (the tests; FROZEN_LOCK_PIN_ENV for a whole run), and every other run checks the lock
// against FROZEN_LOCK_SHA256.

import { createHash } from 'node:crypto';
import type { Diagnostic } from '../../shared/model.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { parsePage, remember } from '../lib/memory.ts';
import { checkDocsProse } from '../lib/prose.ts';
import { PY_B, PY_E, PY_WORD, pyInt, pyStrip } from '../lib/py.ts';
import { historyRun, tableSpec } from '../lib/spec.ts';
import { readTsv, tsvValue } from '../lib/tsv.ts';

/** The lock: the frozen files and their SHA-256 at the start commit of koine/0.3/A01/T03. */
export const FROZEN_LOCK = 'progress/data/koine-0.3/a01-t03-frozen-lock.tsv';
/**
 * The SHA-256 of the lock itself, as the start record that froze it gives it (its `artifact_sha256`). The lock and this
 * value change together, only with a decision ADR (ADR-0086 decision 3).
 */
export const FROZEN_LOCK_SHA256 = 'f0cabc086e435cd61716a362d532a96548e1bea9dfa83ed66150660a195bc58b';
/**
 * The variable of the environment that gives a whole run on an invented repository its lock's SHA-256 (the tests). The
 * check job's entry (ci/main.ts) does not pass it on, so the gate always checks against FROZEN_LOCK_SHA256.
 */
export const FROZEN_LOCK_PIN_ENV = 'ATLAS_FROZEN_LOCK_SHA256';
const LOCK_HEADER = ['path', 'sha256', 'role', 'checks'];
/**
 * The end of the messages on the lock, a locked file, a missing one or one the lock lacks: the change is undone. The
 * frozen material's text is changed by no one (ADR-0055 decisions 4 and 12, the migration exception aside).
 */
const UNCHANGED = 'neither the frozen files nor the lock are changed (ADR-0055 decisions 4 and 12; the lock and its pinned SHA-256'
  + ' change only with a decision ADR, ADR-0086 decision 3)';

export const CAS_PLANS = ['archive/plans/archive/cas-features.md', 'archive/plans/archive/cas-performance.md'] as const;
export const CAS_MIGRATION = 'archive/plans/cas-id-migration.md';
const STAGE_PLANS = 'archive/plans/archive/';
const STAGE_STATES = 'archive/progress/archive/';
const PROPOSALS = 'archive/docs/proposals/';

const D = '\\p{Nd}';
/** Python's \b anywhere: between a word character and one that is not. */
const PY_BOUNDARY = `(?:(?<=[${PY_WORD}])(?![${PY_WORD}])|(?<![${PY_WORD}])(?=[${PY_WORD}]))`;
const MILESTONE = new RegExp(`^cas/[FP]${D}{2}$`, 'u');
const TASK = new RegExp(`^cas/[FP]${D}{2}/T${D}{2}$`, 'u');
const MIGRATED = new RegExp(`^cas/[FV]${D}{2}$`, 'u');
const LEGACY = new RegExp(`^cas/M${D}{2}(?:/T${D}{2})?$`, 'u');
const TRACK_REFERENCE = new RegExp(`${PY_B}cas/[A-Z]${D}+(?:/[A-Za-z0-9_-]+)*${PY_BOUNDARY}`, 'gu');
const TRACK_RANGE = new RegExp(`${PY_B}(cas/[FPM]${D}{2}(?:/T${D}{2})?)–([FPMT]${D}{2})${PY_E}`, 'gu');
const STAGE_FILE = new RegExp(`^cas-(${D}+)\\.(${D}+)\\.md$`, 'u');
const STAGE_ID = new RegExp(`^cas/(${D}+)\\.(${D}+)/[FPV]${D}{2}(/T${D}{2})?$`, 'u');
const STAGE_REFERENCE = new RegExp(`${PY_B}cas/${D}+\\.${D}+/[FPV]${D}{2}(?:/T${D}{2})?${PY_E}`, 'gu');
const STAGE_RANGE = new RegExp(`${PY_B}(cas/${D}+\\.${D}+/[FPV]${D}{2}(?:/T${D}{2})?)–([FPVT]${D}{2})${PY_E}`, 'gu');
/** A proposal record's name (check_cas_records: `cas-.+\.md`, Python's . being [^\n]). */
const RECORD_NAME = /^cas-[^\n]+\.md$/u;

/** A cell as the checkers' rows() gave it: stripped, without the backticks at its ends. */
const cellOf = (cell: string | undefined) => pyStrip(cell ?? '').replace(/^`+|`+$/g, '');

/** The rows of the tables of `text` as (line, cells). */
function rowsOf(text: string): { line: number; cells: string[] }[] {
  return parsePage(text).tables().flatMap(t => t.rows.map(r => ({ line: r.line, cells: r.cells.map(cellOf) })));
}

/** The name of a path (after its last "/") and its directory with the "/". */
const split = (path: string) => [path.slice(0, path.lastIndexOf('/') + 1), path.slice(path.lastIndexOf('/') + 1)] as const;

/** The stage plans of `files` (`archive/plans/archive/cas-<n>.<n>.md`), sorted. */
function stagePlans(files: readonly string[]): string[] {
  return files.filter(p => { const [dir, name] = split(p); return dir === STAGE_PLANS && STAGE_FILE.test(name); }).sort();
}

/** The IDs the frozen files define (see the head of this module). */
export interface CasDefinitions {
  /** check_cas_tracks's definitions: milestones and tasks of the feature and performance plans. */
  milestones: Set<string>;
  tasks: Set<string>;
  /** The historical aliases `cas/Mnn[/Tnn]` and their targets. */
  aliases: Map<string, string[]>;
  /** The renumbered IDs. */
  migrated: Set<string>;
  /** check_cas_stages's definitions. */
  stageMilestones: Set<string>;
  stageTasks: Set<string>;
}

/** The definitions in the Markdown documents `docs` (path → text) among `files` (every file of the commit). */
export function casDefinitions(docs: ReadonlyMap<string, string>, files: readonly string[]): CasDefinitions {
  const defs: CasDefinitions = { milestones: new Set(), tasks: new Set(), aliases: new Map(), migrated: new Set(), stageMilestones: new Set(), stageTasks: new Set() };
  for (const plan of CAS_PLANS) {
    for (const { cells } of rowsOf(docs.get(plan) ?? '')) {
      const id = cells[0] ?? '';
      if (!id.startsWith('cas/')) continue;
      if (MILESTONE.test(id) && cells.length === 3) defs.milestones.add(id);
      else if (TASK.test(id) && cells.length === 4) defs.tasks.add(id);
    }
  }
  for (const { cells } of rowsOf(docs.get(CAS_MIGRATION) ?? '')) {
    const id = cells[0] ?? '';
    if (MIGRATED.test(id) && cells.length === 3) defs.migrated.add(id);
    else if (LEGACY.test(id)) defs.aliases.set(id, cells.length === 3 ? [...cells[1].matchAll(TRACK_REFERENCE)].map(m => m[0]) : []);
  }
  for (const plan of stagePlans(files)) {
    // The stage of the file's name; a row of another stage defines nothing.
    const f = STAGE_FILE.exec(split(plan)[1])!;
    for (const { cells } of rowsOf(docs.get(plan) ?? '')) {
      const id = cells[0] ?? '';
      const m = STAGE_ID.exec(id);
      if (!m || pyInt(m[1]) !== pyInt(f[1]) || pyInt(m[2]) !== pyInt(f[2])) continue;
      if (m[3] === undefined && cells.length === 3) defs.stageMilestones.add(id);
      else if (m[3] !== undefined && cells.length === 4) defs.stageTasks.add(id);
    }
  }
  return defs;
}

/** The counts as one line in the keys check-docs printed, and the locked files (`cas_milestones=…, …, cas_locked=…`). */
export function casCountLine(d: CasDefinitions, locked: number): string {
  return `cas_milestones=${d.milestones.size}, cas_tasks=${d.tasks.size}, cas_aliases=${d.aliases.size}, `
    + `cas_stage_milestones=${d.stageMilestones.size}, cas_stage_tasks=${d.stageTasks.size}, cas_locked=${locked}`;
}

/** Whether the references of `path` are judged: a current page, not in archive/, a `history` or a `decisions` directory. */
export function casReferencesJudged(path: string): boolean {
  const parts = path.split('/');
  return parts[0] !== 'archive' && !parts.includes('history') && !parts.includes('decisions');
}

/** A reference or an ID range of a document, as one of the two checkers read it. */
export interface CasMention {
  /** check_cas_tracks (`cas/<stream><nn>…`) or check_cas_stages (`cas/<stage>/…`). */
  check: 'tracks' | 'stages';
  kind: 'ref' | 'range';
  /** The reference, or the range as written (`start–end`). */
  text: string;
  line: number;
  /** A range's two ends. */
  start?: string;
  end?: string;
}

const MENTIONS = [
  { check: 'tracks', reference: TRACK_REFERENCE, range: TRACK_RANGE },
  { check: 'stages', reference: STAGE_REFERENCE, range: STAGE_RANGE },
] as const;

/**
 * The references and ranges of a document's text, in the lines of check-docs's prose, in line order: a reference once
 * per checker (the checkers' set), at its first line; a range at each place.
 */
export function casMentions(text: string): CasMention[] {
  const out: CasMention[] = [];
  const seen = { tracks: new Set<string>(), stages: new Set<string>() };
  checkDocsProse(text).lines.forEach((t, i) => {
    if (!t.includes('cas/')) return;
    const line = i + 1;
    for (const m of MENTIONS) {
      for (const [id] of t.matchAll(m.reference)) {
        if (seen[m.check].has(id)) continue;
        seen[m.check].add(id);
        out.push({ check: m.check, kind: 'ref', text: id, line });
      }
      for (const [, start, end] of t.matchAll(m.range)) out.push({ check: m.check, kind: 'range', text: `${start}–${end}`, line, start, end });
    }
  });
  return out;
}

/** The reference and range checks of the current pages among `docs` (see the head of this module). */
export function checkCasReferences(docs: ReadonlyMap<string, string>, defs: CasDefinitions, ctx: ParseCtx): Diagnostic[] {
  const out: Diagnostic[] = [];
  const error = (code: string, message: string, path: string, line: number) => out.push(diag('error', code, message, ctx.src(path, line)));
  const tracks = new Set([...defs.milestones, ...defs.tasks]);
  const stages = new Set([...defs.stageMilestones, ...defs.stageTasks]);
  const known = (check: CasMention['check'], id: string): boolean => {
    if (check === 'stages') return stages.has(id);
    if (tracks.has(id) || defs.aliases.has(id) || defs.migrated.has(id)) return true;
    const cut = id.lastIndexOf('/');
    if (id.includes('/T') && defs.migrated.has(id.slice(0, cut))) return true;
    if (LEGACY.test(id) && id.includes('/T')) {
      const targets = defs.aliases.get(id.slice(0, cut)) ?? [];
      return targets.length === 1 && defs.tasks.has(`${targets[0]}/${id.slice(cut + 1)}`);
    }
    return false;
  };
  const words = { tracks: ['CAS', 'CAS ID'], stages: ['CAS stage', 'CAS stage ID'] } as const;
  for (const path of [...docs.keys()].sort()) {
    if (!casReferencesJudged(path)) continue;
    const text = docs.get(path)!;
    for (const m of remember('cas-mentions', text, () => casMentions(text))) {
      const [name, id] = words[m.check];
      if (m.kind === 'ref') {
        if (!known(m.check, m.text)) error('cas-ref-undefined', `undefined ${name} reference ${m.text}`, path, m.line);
        continue;
      }
      const cut = m.start!.lastIndexOf('/');
      const prefix = m.start!.slice(0, cut), first = m.start!.slice(cut + 1);
      const from = pyInt(first.slice(1)), to = pyInt(m.end!.slice(1));
      if (first[0] !== m.end![0] || from > to) {
        error('cas-range-invalid', `invalid ${id} range ${m.text}`, path, m.line);
        continue;
      }
      for (let n = from; n <= to; n++) {
        const each = `${prefix}/${first[0]}${String(n).padStart(2, '0')}`;
        if (!known(m.check, each)) error('cas-range-undefined', `range contains undefined ${id} ${each}`, path, m.line);
      }
    }
  }
  return out;
}

export interface FrozenLockInput {
  /** The lock's text at the commit read; undefined when it is not there. */
  lock?: string;
  /** The SHA-256 the lock must have: FROZEN_LOCK_SHA256 unless given (an invented repository's own lock). */
  pin?: string;
  /** Every file of the commit read. */
  files: readonly string[];
  /** The Markdown documents of the commit read (the reading rules of the proposal records name documents only). */
  docs: ReadonlySet<string>;
  /** The text of a file of the commit read, or undefined when it is not there. */
  text(path: string): Promise<string | undefined>;
}

/**
 * The SHA-256 of a file read as text: the hash of its UTF-8 encoding. The locked files are valid UTF-8 without U+FFFD
 * (the tests check it), so it is the hash of the bytes exactly when the bytes are the locked ones: other valid bytes
 * encode back as they are, and invalid ones decode with U+FFFD, which the locked text lacks.
 */
export const textSha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');

/** The lock's check of the files of the commit read (see the head of this module); the number of locked files too. */
export async function checkFrozenLock(input: FrozenLockInput, ctx: ParseCtx): Promise<{ diagnostics: Diagnostic[]; locked: number }> {
  const diagnostics: Diagnostic[] = [];
  const error = (message: string, path: string, line?: number) => diagnostics.push(diag('error', 'frozen-digest', message, ctx.src(path, line)));
  if (input.lock === undefined) {
    error(`missing; it lists the frozen CAS files and their SHA-256; restore it: ${UNCHANGED}`, FROZEN_LOCK);
    return { diagnostics, locked: 0 };
  }
  // The lock itself (DD-261): checked against the pin before its rows are read; its rows are judged all the same.
  if (textSha256(input.lock) !== (input.pin ?? FROZEN_LOCK_SHA256)) {
    error(`changed: its SHA-256 differs from the pinned one (FROZEN_LOCK_SHA256 of atlas/extractor/sources/cas.ts); restore it: ${UNCHANGED}`, FROZEN_LOCK);
  }
  const { table, problems } = readTsv(input.lock, undefined, new Set(['checks']));
  for (const p of problems) error(`cannot be read: ${p.problem}`, FROZEN_LOCK, p.line || undefined);
  if (table.header.join('\t') !== LOCK_HEADER.join('\t')) error(`cannot be read: the header is not ${LOCK_HEADER.join(', ')}`, FROZEN_LOCK, 1);
  const locked = new Map<string, { sha256: string; line: number }>();
  for (const row of table.rows) {
    const path = tsvValue(row.fields[0] ?? '-'), sha256 = row.fields[1] ?? '';
    if (path === undefined || !/^[0-9a-f]{64}$/.test(sha256) || locked.has(path)) {
      error(`cannot be read: ${path === undefined ? 'no path' : locked.has(path) ? `${path} is locked twice` : `${path} has no SHA-256 of 64 lower-case hexadecimal digits`}`, FROZEN_LOCK, row.line);
      continue;
    }
    locked.set(path, { sha256, line: row.line });
  }
  const files = new Set(input.files);
  for (const [path, { sha256, line }] of locked) {
    const text = files.has(path) ? await input.text(path) : undefined;
    if (text === undefined) error(`locked file is missing: ${path}; restore it: ${UNCHANGED}`, FROZEN_LOCK, line);
    else if (textSha256(text) !== sha256) error(`frozen file changed: its SHA-256 differs from the locked one; restore it: ${UNCHANGED}`, path);
  }
  // The files the lock's reading rules (those of the three checks) cover and the lock lacks.
  const extra = (path: string, what: string, rule: string) => {
    if (!locked.has(path)) error(`${what}, a file the lock's reading rules cover (${rule}), is not in ${FROZEN_LOCK}; remove it: ${UNCHANGED}`, path);
  };
  for (const path of [...input.files].sort()) {
    const [dir, name] = split(path);
    if (dir === PROPOSALS && RECORD_NAME.test(name) && input.docs.has(path)) extra(path, 'a CAS proposal record', `${PROPOSALS}cas-*.md`);
  }
  for (const plan of stagePlans(input.files)) {
    extra(plan, 'a CAS stage plan', `${STAGE_PLANS}cas-<n>.<n>.md`);
    const state = STAGE_STATES + split(plan)[1];
    if (files.has(state)) extra(state, 'the status page of a CAS stage plan', `${STAGE_STATES}, with the plan's name`);
  }
  return { diagnostics, locked: locked.size };
}

/**
 * The checks on koine at the commit of the run, with the files and documents sources/links.ts read there, and their
 * counts (casCountLine; none on a head read as history or in a run without a table spec); `pin` is the SHA-256 the lock
 * must have (FROZEN_LOCK_SHA256 unless given).
 */
export async function extractCas(ctx: ExtractCtx, links: { files: readonly string[]; docs: ReadonlyMap<string, string> }, pin?: string): Promise<{ part: Part; counts: string[] }> {
  const part = emptyPart();
  if (historyRun() || !tableSpec()) return { part, counts: [] };
  const lock = await checkFrozenLock({
    ...await ctx.snap.readText(FROZEN_LOCK).then(t => (t === undefined ? {} : { lock: t })),
    ...(pin !== undefined ? { pin } : {}),
    files: links.files,
    docs: new Set(links.docs.keys()),
    text: path => (links.docs.has(path) ? Promise.resolve(links.docs.get(path)) : ctx.snap.readText(path)),
  }, ctx);
  const defs = casDefinitions(links.docs, links.files);
  part.diagnostics.push(...lock.diagnostics, ...checkCasReferences(links.docs, defs, ctx));
  return { part, counts: [casCountLine(defs, lock.locked)] };
}

// The checks of the System IDs (`system/M01`, `system/V02/T03`) that koine/0.3/A01/T02 batch 3 moved from
// scripts/check-docs.py (validate, its visit and table_rows; progress/data/koine-0.3/a01-t02-port-map.tsv names each
// Python function and test and where it went): the definitions in the archived System plan and their states on the
// archived System status page, both frozen material, and the references of the current pages to them. Every judgment is
// an error, as the checker's were, with the checker's message (without the path and line in front, which the source
// gives); the codes:
//
// - `system-plan-missing`: archive/plans/archive/system.md or archive/progress/archive/system.md is not at the commit
//   read. The checker returned then and judged nothing after it (no capability, interface, ADR, citation or CAS
//   check); here nothing is skipped: the checks below run with what there is (port map row 8).
// - Definitions, the rows of the plan's milestone tables (T01, and the plan's old header in lib/legacy.ts) and task
//   tables (T02) whose first cell is a milestone or a task ID: `system-definition-duplicate` (an ID defined twice),
//   `system-parent-missing` (a task whose milestone is not defined), `system-dep-undefined` (an ID of a task's
//   验收依赖 that is not defined), `system-dep-cycle` (a cycle of dependencies, a milestone depending on its tasks).
// - States, the rows of the status page's status-row tables (T08, T09, and their old headers) whose first cell is an
//   ID: `system-state-duplicate`, `system-state-undefined`, `system-status-row` (not as many cells as the header, or a
//   work state or result that is not one of the spec's 工作状态 and 验证结果), `system-status-note` (a note over
//   STATUS_NOTE_LIMIT characters, TS-19), `system-status-unpassed` (COMPLETE without PASS or QUALIFIED),
//   `system-milestone-missing` (a defined milestone without a state), `system-complete-dependency` (COMPLETE with a
//   dependency, or for a milestone a task, that is not COMPLETE).
// - References in the Markdown documents outside history records, ADRs and the ID migration pages (any `history` or
//   `decisions` directory, a file `id-migration.md`): `system-reference-undefined` (a `system/…` reference to no
//   definition, once per document), `system-range-invalid` and `system-range-undefined` (an ID range `start–end` whose
//   ends differ in kind or run backwards, or that holds an ID with no definition), and in docs/architecture/ and
//   docs/governance/ `system-legacy-reference` (an old work-package code, M05-…, M06-…, SL-nn or RT-nn).
//
// The tables are read as the spec says first, then by the old headers (lib/legacy.ts, as frozen material is: the
// koine/0.3/A01/T02 start record, D1), and their rows as the parse layer reads them (S06); a cell is its raw text
// without the backticks at its ends, as the checker's table_rows gave it. The checker read every line that starts and
// ends with "|", of any table. The references are read in the lines of check-docs's prose (lib/prose.ts), with Python's
// \b and \d (lib/py.ts). The checker's messages without a file or line (a missing parent, a cycle) are at the row that
// defines the ID here.
//
// Whether these frozen IDs stay checked this way or are locked by a digest is for koine/0.3/A01/T03's ADR (ADR-0074
// decision 5). `checkSystem` is pure; `extractSystem` reads koine at the commit of the run, not a head read as history
// (checked by the checker of its time) nor a run without a table spec (no T01, T02, T08 or T09).

import type { MdRow } from '../../parse/md.ts';
import type { Diagnostic } from '../../shared/model.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { parsePage, remember } from '../lib/memory.ts';
import { checkDocsProse } from '../lib/prose.ts';
import { PY_B, PY_E, pyInt } from '../lib/py.ts';
import { cellAt, historyRun, tableSpec, typedTables } from '../lib/spec.ts';
import { STATUS_NOTE_LIMIT } from './stage-pages.ts';

export const SYSTEM_PLAN = 'archive/plans/archive/system.md';
export const SYSTEM_STATE = 'archive/progress/archive/system.md';

const D = '\\p{Nd}';
const MILESTONE = new RegExp(`^system/[MV]${D}{2}$`, 'u');
const TASK = new RegExp(`^system/[MV]${D}{2}/T${D}{2}$`, 'u');
const REFERENCE = `${PY_B}system/[MV]${D}{2}(?:/T${D}{2})?${PY_E}`;
const ANY_REFERENCE = new RegExp(`${PY_B}system/[MV]${D}{2}(?:/[A-Za-z0-9-]+)*`, 'gu');
const RANGE = new RegExp(`${PY_B}(system/[MV]${D}{2}(?:/T${D}{2})?)–([MVT]${D}{2})${PY_E}`, 'gu');
const LEGACY = new RegExp(`${PY_B}(?:M05-[0A-H]${D}?|M06-[A-F]|SL-${D}{2}|RT-${D}{2})${PY_E}`, 'gu');
/** The results with which a COMPLETE row passes (T09's 验证结果 column). */
const PASSING = new Set(['PASS', 'QUALIFIED']);

/** A cell as the checker's table_rows gave it: trimmed, without the backticks at its ends. */
const unticked = (cell: string | undefined) => (cell ?? '').trim().replace(/^`+|`+$/g, '');

/** Whether the references of `path` are judged: not in a `history` or `decisions` directory, not an ID migration page. */
export function systemReferencesJudged(path: string): boolean {
  const parts = path.split('/');
  return !parts.includes('history') && !parts.includes('decisions') && parts[parts.length - 1] !== 'id-migration.md';
}

/**
 * What the prose of a page writes of System IDs, line by line in its order: the references, the two ends of the ranges
 * and, with `legacy`, the references to the old work packages; lines that write none are left out.
 */
const systemLines = (text: string, legacy: boolean) => remember('system-lines', [legacy ? 'legacy' : '', text], () => checkDocsProse(text).lines.flatMap((line, i) => {
  if (!line.includes('system/') && !legacy) return [];
  const found = {
    line: i + 1, ids: [...line.matchAll(ANY_REFERENCE)].map(m => m[0]), ranges: [...line.matchAll(RANGE)].map(m => [m[1], m[2]] as const),
    codes: legacy ? [...line.matchAll(LEGACY)].map(m => m[0]) : [],
  };
  return found.ids.length + found.ranges.length + found.codes.length > 0 ? [found] : [];
}));

export interface SystemInput {
  /** The Markdown documents at the commit read (the plan and the status page among them): path → text. */
  docs: ReadonlyMap<string, string>;
  /** The spec's 工作状态 and 验证结果. */
  work: ReadonlySet<string>;
  result: ReadonlySet<string>;
}

/** The checker's counts (the keys check-docs printed). */
export interface SystemCounts {
  milestones: number;
  tasks: number;
}

/** The checks of the System IDs in `input` (see the head of this module). */
export function checkSystem(input: SystemInput, ctx: ParseCtx): { diagnostics: Diagnostic[]; counts: SystemCounts } {
  const diagnostics: Diagnostic[] = [];
  const error = (code: string, message: string, path: string, line?: number) => diagnostics.push(diag('error', code, message, ctx.src(path, line)));
  const plan = input.docs.get(SYSTEM_PLAN), state = input.docs.get(SYSTEM_STATE);
  if (plan === undefined || state === undefined) error('system-plan-missing', 'missing archived System plan or state file', plan === undefined ? SYSTEM_PLAN : SYSTEM_STATE);

  // The definitions, in the plan's order; a task's dependencies are the IDs of its third cell, a milestone's its tasks.
  const definitions = new Map<string, string[]>();
  const lines = new Map<string, number>();
  for (const { t } of plan === undefined ? [] : typedTables(parsePage(plan).tables(), ['T01', 'T02'], true)) {
    for (const row of t.rows) {
      const id = unticked(row.cells[0]);
      if (!MILESTONE.test(id) && !TASK.test(id)) continue;
      if (definitions.has(id)) error('system-definition-duplicate', `duplicate definition ${id}`, SYSTEM_PLAN, row.line);
      definitions.set(id, TASK.test(id) ? [...unticked(row.cells[2]).matchAll(new RegExp(REFERENCE, 'gu'))].map(m => m[0]) : []);
      if (!lines.has(id)) lines.set(id, row.line);
    }
  }
  const milestones = new Set([...definitions.keys()].filter(id => MILESTONE.test(id)));
  const tasks = [...definitions.keys()].filter(id => !milestones.has(id));
  for (const id of tasks) {
    const parent = id.slice(0, id.lastIndexOf('/'));
    if (!milestones.has(parent)) error('system-parent-missing', `${id}: missing parent milestone`, SYSTEM_PLAN, lines.get(id));
    // Closing a milestone requires every task it owns.
    else definitions.get(parent)!.push(id);
  }
  for (const [id, deps] of definitions) {
    for (const dep of deps) if (!definitions.has(dep)) error('system-dep-undefined', `${id}: undefined dependency ${dep}`, SYSTEM_PLAN, lines.get(id));
  }
  const visited = new Set<string>();
  const active: string[] = [];
  const visit = (id: string) => {
    if (active.includes(id)) {
      const cycle = [...active.slice(active.indexOf(id)), id];
      error('system-dep-cycle', `dependency cycle: ${cycle.join(' -> ')}`, SYSTEM_PLAN, lines.get(id));
      return;
    }
    if (visited.has(id)) return;
    active.push(id);
    for (const dep of definitions.get(id) ?? []) visit(dep);
    active.pop();
    visited.add(id);
  };
  for (const id of definitions.keys()) visit(id);

  // The states.
  const states = new Map<string, { work: string; line: number }>();
  for (const { t, b } of state === undefined ? [] : typedTables(parsePage(state).tables(), ['T08', 'T09'], true)) {
    for (const row of t.rows as MdRow[]) {
      const id = unticked(row.cells[0]);
      if (!new RegExp(`^(?:${REFERENCE})$`, 'u').test(id)) continue;
      const at = (code: string, message: string) => error(code, message, SYSTEM_STATE, row.line);
      if (states.has(id)) at('system-state-duplicate', `duplicate state ${id}`);
      if (!definitions.has(id)) at('system-state-undefined', `undefined state ID ${id}`);
      const work = unticked(cellAt(b, row, 1)), result = unticked(cellAt(b, row, 2));
      if (row.cells.length !== t.headers.length || !input.work.has(work) || !input.result.has(result)) {
        at('system-status-row', 'invalid status row');
        continue;
      }
      states.set(id, { work, line: row.line });
      const length = [...unticked(cellAt(b, row, 3))].length;
      if (length > STATUS_NOTE_LIMIT) at('system-status-note', `status note for ${id} has ${length} characters, limit ${STATUS_NOTE_LIMIT}`);
      if (work === 'COMPLETE' && !PASSING.has(result)) at('system-status-unpassed', `${id}: COMPLETE without a passing scoped result`);
    }
  }
  for (const id of milestones) if (!states.has(id)) error('system-milestone-missing', `${id}: milestone missing from current status`, SYSTEM_PLAN, lines.get(id));
  for (const [id, s] of states) {
    if (s.work !== 'COMPLETE') continue;
    for (const dep of definitions.get(id) ?? []) {
      if (states.get(dep)?.work !== 'COMPLETE') error('system-complete-dependency', `${id}: COMPLETE but dependency ${dep} is not COMPLETE`, SYSTEM_STATE, s.line);
    }
  }

  // The references.
  for (const path of [...input.docs.keys()].sort()) {
    if (!systemReferencesJudged(path)) continue;
    const legacyPage = path.startsWith('docs/architecture/') || path.startsWith('docs/governance/');
    const seen = new Set<string>(), seenLegacy = new Set<string>();
    for (const { line, ids, ranges, codes } of systemLines(input.docs.get(path)!, legacyPage)) {
      for (const id of ids) {
        if (definitions.has(id) || seen.has(id)) continue;
        seen.add(id);
        error('system-reference-undefined', `undefined plan reference ${id}`, path, line);
      }
      for (const [start, end] of ranges) {
        const cut = start.lastIndexOf('/');
        const prefix = start.slice(0, cut), first = start.slice(cut + 1);
        const from = pyInt(first.slice(1)), to = pyInt(end.slice(1));
        if (first[0] !== end[0] || from > to) {
          error('system-range-invalid', `invalid ID range ${start}–${end}`, path, line);
          continue;
        }
        for (let n = from; n <= to; n++) {
          const id = `${prefix}/${first[0]}${String(n).padStart(2, '0')}`;
          if (!definitions.has(id)) error('system-range-undefined', `range contains undefined ID ${id}`, path, line);
        }
      }
      for (const code of codes) {
        if (seenLegacy.has(code)) continue;
        seenLegacy.add(code);
        error('system-legacy-reference', `legacy work-package reference ${code}`, path, line);
      }
    }
  }
  return { diagnostics, counts: { milestones: milestones.size, tasks: tasks.length } };
}

/** The counts as one line in the keys check-docs printed (`milestones=…, tasks=…`). */
export function systemCountLine(c: SystemCounts): string {
  return `milestones=${c.milestones}, tasks=${c.tasks}`;
}

/**
 * The checks on koine at the commit of the run, with the documents sources/links.ts read there, and their counts
 * (systemCountLine; none on a head read as history or in a run without a table spec).
 */
export async function extractSystem(ctx: ExtractCtx, links: { docs: ReadonlyMap<string, string> }): Promise<{ part: Part; counts: string[] }> {
  const part = emptyPart();
  const spec = tableSpec();
  if (historyRun() || !spec) return { part, counts: [] };
  const result = checkSystem({ docs: links.docs, work: new Set(spec.enumeration('工作状态')), result: new Set(spec.enumeration('验证结果')) }, ctx);
  part.diagnostics.push(...result.diagnostics);
  return { part, counts: [systemCountLine(result.counts)] };
}

// Slice command (`npm run slice -- <task-id>`): the mandatory layer of the context one task needs,
// read from an existing bundle. It never runs the extractor and never writes to the bundle.
//
// The layer is a list of segments, each a run of consecutive lines of one document as written,
// with its repository, path, first and last line and commit; the kinds and their order are in
// shared/slice.ts (SegmentKind): the task's plan row, the shared-criteria blocks it names, its
// status row, its last three records, the owner decisions and findings that are its, and its
// dependencies' rows and records. The layer's size is the UTF-8 bytes of the segments' lines,
// each with its newline; over CAP, segments are kept in order while they fit, the first that does
// not fit is cut after its last whole line within the cap (dropped when not even one line fits)
// and every later one is dropped.
//
// Output is text, or with --json one Slice of shared/slice.ts. Exit code 0 with a slice (a
// truncated one too), 1 when the argument is not a task of the bundle (one line on standard error,
// nothing on standard output), 2 on a usage error or when there is no bundle (core.json or a text
// shard it needs missing, unreadable, not JSON or not of a bundle's shape, or without a line the
// layer quotes).
//
// The bundle is the directory given by --data, else the ATLAS_DATA_OUT environment variable, else
// public/data (where `npm run sync` writes it), as for the query command; relative paths are
// resolved from the cwd. It reads core.json and the shards under docs/ that hold the documents it
// quotes.

import { parseArgs } from 'node:util';
import type { Doc, DocShard, Entity, EntityId, HistoryRecord, Task } from '../shared/model.ts';
import { parseWorkId, scanRefs } from '../shared/ids.ts';
import type { DependencyPart, SegmentKind, Slice, SliceSegment } from '../shared/slice.ts';
import { buildAtlas, isDoc, type Atlas } from '../src/data/atlas.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { dataDir, isCore, isObject, NoBundleError, readBundleFile } from '../query/main.ts';

/** The cap of the mandatory layer, in bytes. */
export const CAP = 65_536;

const USAGE = 'usage: npm run slice -- <task-id> [--data <dir>] [--json]';

/** The options of `npm run slice`. */
export interface SliceOptions {
  /** The task id. */
  task: string;
  /** `--data <dir>`, as given. */
  data?: string;
  json: boolean;
}

/** A command line `parseSliceArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run slice`; throws UsageError. */
export function parseSliceArgs(argv: readonly string[]): SliceOptions {
  let parsed: { values: { data?: string; json?: boolean }; positionals: string[] };
  try {
    parsed = parseArgs({
      args: [...argv],
      options: { data: { type: 'string' }, json: { type: 'boolean' } },
      strict: true,
      allowPositionals: true,
    });
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const [task, ...extra] = parsed.positionals;
  if (task === undefined) throw new UsageError('missing task id');
  if (extra.length > 0) throw new UsageError(`unexpected argument ${extra[0]}`);
  return { task, ...(parsed.values.data !== undefined ? { data: parsed.values.data } : {}), json: parsed.values.json ?? false };
}

// ------------------------------------------------------------------------------------------------
// Document text

/** The lines of a document's text in the bundle (Doc.contentShard); throws NoBundleError. */
export type LinesOf = (doc: Doc) => Promise<string[]>;

const isShard = (v: unknown): v is DocShard => isObject(v) && Object.values(v).every(t => typeof t === 'string');

/** Lines from the shards of the bundle in `dir`, each shard read once. */
export function shardLines(dir: string): LinesOf {
  const shards = new Map<string, Promise<DocShard>>();
  const lines = new Map<EntityId, string[]>();
  return async doc => {
    const done = lines.get(doc.id);
    if (done) return done;
    const file = `docs/${doc.contentShard}.json`;
    let shard = shards.get(doc.contentShard);
    if (!shard) {
      shard = readBundleFile(dir, file, isShard, 'an object of texts');
      shards.set(doc.contentShard, shard);
    }
    const text = (await shard)[doc.id];
    if (text === undefined) throw new NoBundleError(`no bundle in ${dir}: ${file} has no text for ${doc.id}`);
    const out = text.split('\n');
    lines.set(doc.id, out);
    return out;
  };
}

// ------------------------------------------------------------------------------------------------
// Segments

/** A segment before the cap: its lines and what it is. */
export interface Draft extends Omit<SliceSegment, 'bytes' | 'cut' | 'keptBytes' | 'keptEndLine' | 'text'> {
  lines: string[];
}

const encoder = new TextEncoder();
/** UTF-8 bytes of a line with its newline. */
const lineBytes = (line: string) => encoder.encode(line).length + 1;

/** The task's row in a table: the first line whose first cell is the id (backticked or not). */
function rowOf(lines: string[], id: EntityId): number | undefined {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const row = new RegExp(`^\\|\\s*\`?${escaped}\`?\\s*\\|`);
  const i = lines.findIndex(l => row.test(l));
  return i < 0 ? undefined : i + 1;
}

/** The cells of a table row, split on unescaped `|`. */
const cells = (row: string) => row.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim());

/** The first line of the table that line `n` (1-based) is in: its header. */
function headerOf(lines: string[], n: number): string {
  let i = n - 1;
  while (i > 0 && lines[i - 1].startsWith('|')) i--;
  return lines[i];
}

/** Task ids in a 承接任务 cell (backticked ids separated by 、, or —). */
const tasksIn = (cell: string) =>
  [...new Set(scanRefs(cell, { bareNumbers: false }).filter(r => r.kind === 'work' && parseWorkId(r.id)?.isTask).map(r => r.id))];

/** A shared-criteria block: its first and last line (1-based). */
interface Block { line: number; endLine: number }

const BLOCK_STARTS: { re: RegExp; oneLine: boolean }[] = [
  { re: /^\*\*([A-Z]{2})：/, oneLine: false },          // **AT：…** and what follows, to the next block
  { re: /^- \*\*共用判据 ([A-Z]{2})（/, oneLine: true },  // - **共用判据 CS（…）**：…
  { re: /^- \*\*(CP-[A-Z0-9]+)[ 。]/, oneLine: true },   // - **CP-1 候选。** …
];

/** The blocks of the plan's 共用判据 section by code. */
function sharedBlocks(doc: Doc, lines: string[]): Map<string, Block> {
  const blocks = new Map<string, Block>();
  const k = doc.headings.findIndex(h => h.depth === 2 && h.text.trim() === '共用判据');
  if (k < 0) return blocks;
  const first = doc.headings[k].line + 1;
  const next = doc.headings.slice(k + 1).find(h => h.depth <= 2);
  const last = next ? next.line - 1 : lines.length;
  const starts: { n: number; code: string; oneLine: boolean }[] = [];
  for (let n = first; n <= last; n++) {
    for (const { re, oneLine } of BLOCK_STARTS) {
      const m = re.exec(lines[n - 1]);
      if (m) starts.push({ n, code: m[1], oneLine });
    }
  }
  starts.forEach((s, i) => {
    let end = s.oneLine ? s.n : (starts[i + 1]?.n ?? last + 1) - 1;
    while (end > s.n && lines[end - 1].trim() === '') end--;
    if (!blocks.has(s.code)) blocks.set(s.code, { line: s.n, endLine: end });
  });
  return blocks;
}

/** The shared-criteria codes a row names, in the order it names them (ranges expanded). */
export function sharedRefs(row: string): string[] {
  const found: { at: number; codes: string[] }[] = [];
  for (const m of row.matchAll(/共用判据\s*([A-Z]{2})(?![A-Za-z0-9-])/g)) found.push({ at: m.index, codes: [m[1]] });
  for (const m of row.matchAll(/(?<![A-Za-z0-9-])(CP-[A-Z]?)(\d+)(?:–(CP-[A-Z]?)(\d+))?(?![A-Za-z0-9])/g)) {
    const [, prefix, from, toPrefix, to] = m;
    const codes = [`${prefix}${from}`];
    if (to !== undefined && toPrefix === prefix && Number(to) >= Number(from)) {
      for (let i = Number(from) + 1; i <= Number(to); i++) codes.push(`${prefix}${i}`);
    } else if (to !== undefined) {
      codes.push(`${toPrefix}${to}`);
    }
    found.push({ at: m.index, codes });
  }
  for (const m of row.matchAll(/(?<![A-Za-z0-9-])(CP-[A-Z])(?![A-Za-z0-9-])/g)) found.push({ at: m.index, codes: [m[1]] });
  found.sort((a, b) => a.at - b.at);
  return [...new Set(found.flatMap(f => f.codes))];
}

/** Builds the segments of one task's layer from a loaded bundle. */
class Slicer {
  constructor(private readonly atlas: Atlas, private readonly linesOf: LinesOf, private readonly dir: string) {}

  private broken(what: string): never {
    throw new NoBundleError(`no bundle in ${this.dir}: ${what}`);
  }

  private doc(path: string, whose: string): Doc {
    const doc = this.atlas.fileAt(path)?.doc;
    if (!doc) this.broken(`${whose} names ${path}, which is not a document of the bundle`);
    return doc;
  }

  private sha(doc: Doc): string {
    const repo = doc.src?.repo ?? 'casxi-build';
    const head = this.atlas.repos.get(repo)?.head;
    if (!head) this.broken(`${doc.id} is in ${repo}, which is not a repository of the bundle`);
    return head;
  }

  /** A draft of lines `line`–`endLine` of `doc`. */
  private async draft(kind: SegmentKind, id: string, doc: Doc, line: number, endLine: number, extra: Partial<Draft> = {}): Promise<Draft> {
    const lines = await this.linesOf(doc);
    if (line < 1 || endLine > lines.length) this.broken(`${doc.path} has no line ${endLine > lines.length ? endLine : line} (for ${id})`);
    return {
      kind, id, ...extra, repo: doc.src?.repo ?? 'casxi-build', path: doc.path, sha: this.sha(doc), line, endLine,
      lines: lines.slice(line - 1, endLine),
    };
  }

  /** The task's plan row. */
  private async planRow(kind: SegmentKind, task: Task, extra: Partial<Draft> = {}): Promise<Draft | undefined> {
    if (!task.src?.line) return undefined;
    const doc = this.doc(task.src.path, task.id);
    return this.draft(kind, task.id, doc, task.src.line, task.src.endLine ?? task.src.line, extra);
  }

  /** The task's row on its version's status page. */
  private async statusRow(kind: SegmentKind, task: Task, extra: Partial<Draft> = {}): Promise<Draft | undefined> {
    const version = this.atlas.getAs(task.version, 'version');
    if (!version?.statusPage) return undefined;
    const doc = this.atlas.docs.get(version.statusPage) ?? this.broken(`${version.id} names the status page ${version.statusPage}, which is not a document of the bundle`);
    const n = rowOf(await this.linesOf(doc), task.id);
    return n === undefined ? undefined : this.draft(kind, task.id, doc, n, n, extra);
  }

  /** A record's quoted line: its criteria line, else its first H1. */
  private async recordLine(kind: SegmentKind, id: EntityId, extra: Partial<Draft> = {}): Promise<Draft | undefined> {
    const r = this.atlas.get(id);
    if (!r || r.kind !== 'record' || !isDoc(r)) this.broken(`the record ${id} is not a record of the bundle`);
    const rec = r as HistoryRecord & Doc;
    const n = rec.criteriaLine ?? rec.headings.find(h => h.depth === 1)?.line;
    if (n === undefined) return undefined;
    const record = { kind: rec.recordKind, ...(rec.day !== undefined ? { day: rec.day } : {}), bytes: rec.bytes };
    return this.draft(kind, id, rec, n, n, { ...extra, record });
  }

  async segments(task: Task): Promise<Draft[]> {
    const out: Draft[] = [];
    const push = (d: Draft | undefined) => { if (d) out.push(d); };

    // 1, 2: the plan row and the shared-criteria blocks it names.
    const row = await this.planRow('task-row', task);
    push(row);
    if (row) {
      const plan = this.doc(task.src!.path, task.id);
      const blocks = sharedBlocks(plan, await this.linesOf(plan));
      for (const code of sharedRefs(row.lines.join('\n'))) {
        const b = blocks.get(code);
        if (b) push(await this.draft('shared-criteria', code, plan, b.line, b.endLine));
      }
    }
    // 3: the status row.
    push(await this.statusRow('status-row', task));
    // 4: the last three records.
    for (const id of task.records.slice(-3)) push(await this.recordLine('record', id));
    // 5: owner decisions naming the task.
    for (const od of this.atlas.ofKind('owner-decision')) {
      if (!od.present || !od.src?.line || !od.tasks.includes(task.id)) continue;
      push(await this.draft('owner-decision', od.id, this.doc(od.src.path, od.id), od.src.line, od.src.line));
    }
    // 6: findings the task owns.
    for (const f of this.atlas.ofKind('finding')) {
      if (!f.present || !f.src?.line) continue;
      const doc = this.doc(f.src.path, f.id);
      const lines = await this.linesOf(doc);
      if (f.src.line > lines.length) this.broken(`${doc.path} has no line ${f.src.line} (for ${f.id})`);
      const header = cells(headerOf(lines, f.src.line));
      let owners: EntityId[];
      let via: 'column' | 'owner-tasks';
      if (header.at(-1) === '承接任务') {
        const c = cells(lines[f.src.line - 1]);
        owners = c.length === header.length ? tasksIn(c.at(-1)!) : [];
        via = 'column';
      } else {
        owners = f.ownerTasks;
        via = 'owner-tasks';
      }
      if (owners.includes(task.id)) push(await this.draft('finding', f.id, doc, f.src.line, f.src.line, { via }));
    }
    // 7: dependencies.
    for (const id of task.deps) {
      const dep = this.atlas.getAs(id, 'task');
      if (!dep) continue;
      const part = (p: DependencyPart): Partial<Draft> => ({ dependency: dep.id, part: p });
      push(await this.planRow('dependency', dep, part('row')));
      push(await this.statusRow('dependency', dep, part('status')));
      for (const r of dep.records) push(await this.recordLine('dependency', r, part('record')));
    }
    return out;
  }
}

/** Keep the drafts in order within CAP bytes (see the head of this file). */
export function applyCap(drafts: readonly Draft[]): SliceSegment[] {
  let used = 0;
  let full = false;
  return drafts.map(({ lines, ...d }): SliceSegment => {
    const sizes = lines.map(lineBytes);
    const bytes = sizes.reduce((s, b) => s + b, 0);
    if (!full && used + bytes <= CAP) {
      used += bytes;
      return { ...d, bytes, keptBytes: bytes, text: lines.map(l => `${l}\n`).join('') };
    }
    let keep = 0;
    let kept = 0;
    if (!full) {
      while (keep < lines.length && used + kept + sizes[keep] <= CAP) kept += sizes[keep++];
      full = true;
    }
    if (keep === 0) return { ...d, bytes, cut: 'dropped', keptBytes: 0, text: '' };
    used += kept;
    return { ...d, bytes, cut: 'truncated', keptBytes: kept, keptEndLine: d.line + keep - 1, text: lines.slice(0, keep).map(l => `${l}\n`).join('') };
  });
}

/** The slice of `task` from a loaded bundle. */
export async function sliceTask(atlas: Atlas, task: Task, linesOf: LinesOf, dir: string): Promise<Slice> {
  const segments = applyCap(await new Slicer(atlas, linesOf, dir).segments(task));
  const bytes = segments.reduce((s, x) => s + x.bytes, 0);
  const keptBytes = segments.reduce((s, x) => s + x.keptBytes, 0);
  return { task: task.id, title: task.title, cap: CAP, bytes, keptBytes, truncated: bytes > keptBytes, segments };
}

// ------------------------------------------------------------------------------------------------
// Text output

const range = (a: number, b: number) => (a === b ? `${a}` : `${a}-${b}`);
const where = (s: SliceSegment) => `${s.repo} ${s.path}:${range(s.line, s.endLine)} @${s.sha.slice(0, 7)}`;

/** The segment's name: its kind and, but for a task's own rows and records, what it is. */
function label(s: SliceSegment): string {
  switch (s.kind) {
    case 'task-row':
    case 'status-row':
    case 'record':
      return s.kind;
    case 'dependency':
      return `dependency ${s.dependency} ${s.part}`;
    default:
      return `${s.kind} ${s.id}`;
  }
}

const recordNote = (s: SliceSegment) => (s.record ? `; ${s.record.kind} record${s.record.day ? ` ${s.record.day}` : ''}, file ${s.record.bytes} bytes` : '');

/**
 * The text output: the task, the byte counts, then each kept segment as a line starting `=== `
 * (its name, source and bytes) followed by its lines as written; dropped segments are listed at
 * the end, one per line.
 */
export function formatText(slice: Slice): string {
  const out = [`${slice.task}  ${slice.title}`];
  const cut = slice.segments.filter(s => s.cut === 'truncated').length;
  const dropped = slice.segments.filter(s => s.cut === 'dropped');
  out.push(`bytes  ${slice.bytes} in ${slice.segments.length} segments, cap ${slice.cap}${slice.truncated
    ? `: over the cap, kept ${slice.keptBytes}; ${cut} truncated, ${dropped.length} dropped (listed at the end)` : ''}`);
  for (const s of slice.segments) {
    if (s.cut === 'dropped') continue;
    const size = s.cut === 'truncated' ? `truncated: lines ${range(s.line, s.keptEndLine!)} kept, ${s.keptBytes} of ${s.bytes} bytes` : `${s.bytes} bytes`;
    out.push(`=== ${label(s)}  ${where(s)}  ${size}${recordNote(s)}`, ...s.text.split('\n').slice(0, -1));
  }
  for (const s of dropped) out.push(`dropped  ${label(s)}  ${where(s)}  ${s.bytes} bytes${recordNote(s)}`);
  return `${out.join('\n')}\n`;
}

// ------------------------------------------------------------------------------------------------
// Entry point

/** What a run writes and its exit code. */
export interface SliceRun {
  code: number;
  stdout: string;
  stderr: string;
}

/** `npm run slice` with `argv` (the arguments after the script) and `env`. */
export async function slice(argv: readonly string[], env: Readonly<Record<string, string | undefined>> = process.env): Promise<SliceRun> {
  let opts: SliceOptions;
  try {
    opts = parseSliceArgs(argv);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n${USAGE}\n` };
  }
  const dir = dataDir(opts.data, env);
  try {
    const core = await readBundleFile(dir, 'core.json', isCore, 'an object with the lists repos, entities, edges and diagnostics');
    const atlas = buildAtlas(core);
    const e: Entity | undefined = atlas.get(opts.task);
    if (!e) return { code: 1, stdout: '', stderr: `unknown task: ${opts.task}\n` };
    if (e.kind !== 'task') return { code: 1, stdout: '', stderr: `not a task: ${opts.task} is a ${e.kind}\n` };
    const s = await sliceTask(atlas, e, shardLines(dir), dir);
    return { code: 0, stdout: opts.json ? `${JSON.stringify(s, null, 2)}\n` : formatText(s), stderr: '' };
  } catch (e) {
    if (!(e instanceof NoBundleError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n` };
  }
}

// Run only as the entry point (tests import slice and its helpers).
if (isEntryPoint(import.meta.url)) {
  const run = await slice(process.argv.slice(2));
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  process.exitCode = run.code;
}

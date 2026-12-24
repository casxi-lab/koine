// The owner's answer files the import fills the decided decisions from (koine/0.3/A05/T03 D1; OD-D375,
// OD-D381, OD-D389; koine's docs/governance/metadata.md, 负责人的回答文件). The reading is frozen row by
// row in koine's progress/data/koine-0.3/a05-t03-d1.tsv ("no n" below).
//
// - Answer files are not in git: they are in the project group's artifacts directory (`artifacts/`
//   beside the worktrees), and the import reads only the directories it is given, each this level only
//   or recursively, in the order given (no 1, 3); given none, it reads none and fills nothing (no 2).
//   A path met through several given directories is read once, through the first (no 5). Symbolic
//   links are not followed.
// - The directories and files are read one after the other, asynchronously (DD-469): the agent reads them in its own
//   process, some directories hold tens of thousands below them, and a synchronous reading kept its event loop, and so
//   the sessions' requests, waiting to its end.
// - A file is read when its name is `owner-answers-*.json` and does not end in `.v<n>.json` (the
//   versions a rewrite left beside it; no 4), and it is a regular file (lstat, then opened without
//   following a link) of at most MAX_ANSWER_BYTES. An entry so named that is not read, and a directory
//   that does not list, is listed in answer-files.tsv with why (no 18): `unreadable: <code>`, a symbolic
//   link, a newline in the name, not a regular file, too large. Each but the symbolic link may hold an
//   answer the import cannot see, so a decision that would be filled from a file read through the same
//   directory given is `undecidable` instead: the file read may not be the latest (no 15).
// - Each file is classified in this order (no 16): a file whose SHA-256 is the `source_sha256` of a row
//   of the conversion manifest (koine's progress/data/koine-0.3/c00-t05-converted.tsv, read at the
//   commit) is an original koine/0.3/C00/T05 converted, `converted-source` (no 12); then the copies by
//   `answer_id`: an id the manifest has must have that row's `output_sha256`, wherever the file lies
//   (else `sha-mismatch`), and of the files that have it the one at `converted/<output>` counts, the
//   rest as no 9 has it (no 11); files with another id and the same bytes count once (the first
//   directory given, then the smallest path), the rest `duplicate` (no 9), and files with the same id,
//   not in the manifest, and different bytes are all `conflict` (no 10); last, whether the file keeps
//   metadata.md's key table (no 6), every key that does not named in its reason (nonconformance, by
//   which the writing tool judges the file of a `decision.answer` too: koine/0.4/A05/T03 D4).
// - What a file names: the decided decisions among the ids of its `number` (a list, or a whole string
//   in a file that does not conform; no 7, 8, 13); `duplicate` and `converted-source` name none.
// - Each decided decision's result is the first that holds of `nonconforming`, `conflict`,
//   `sha-mismatch`, `no-file`, `filled` (one conforming file), `latest` (several, the latest certain)
//   and `undecidable` (no 16); only `filled` and `latest` fill T57's `answer_file` and `sha256` (the
//   file's path in the artifacts directory and the SHA-256 of all its bytes; no 14, 15).
// - The latest of several (OD-D381; no 15): each `answered_before` read as an interval by what it
//   writes: to the second or the minute that second or minute, short of the minute the whole span
//   written (`13:0x` ten minutes, `14:xx` an hour), a date alone that day widened by a day on either
//   side; the one whose interval starts last is the latest when it starts no earlier than every other
//   ends; one that does not read (`原文无`, or any other form) makes the decision undecidable.
//   A time is in UTC (`Z`), or in Pacific time (`PST`, `PDT`; `PT` and `America/Los_Angeles` by the
//   United States' rule since 2007), as the converted files carry it (设计定): the hour the clocks go
//   back is read as both of its hours, and one in the hour they go forward does not read.
// Nothing is read from a file's prose: only the keys of the table, as values.

import { createHash } from 'node:crypto';
import { constants, realpathSync, statSync, type Dirent, type Stats } from 'node:fs';
import { lstat, open, readdir, type FileHandle } from 'node:fs/promises';
import path from 'node:path';
import { nthSunday } from '../../shared/ledger/projection.ts';
import { tsvTable } from '../export/tsv.ts';

/** A directory given, relative to the artifacts directory (`/`-separated), and whether it is read recursively. */
export interface AnswerDir { dir: string; recursive: boolean }
/** What the import reads answer files from: the artifacts directory (absolute) and the directories given in it. */
export interface AnswerSource { artifacts: string; dirs: readonly AnswerDir[] }

/** A file read: the directory it was read through (as the report writes it), its path relative to the artifacts directory, its bytes. */
export interface ReadFile { dir: string; order: number; path: string; bytes: Buffer }

/**
 * An entry not read, met through a directory given (as the report writes it): a file named as an answer file,
 * or a directory that does not list (its path ends in `/`), and why. `uncertain`: it may hold an answer the
 * import cannot see (all but a symbolic link, which is not followed by design).
 */
export interface Unread { dir: string; order: number; path: string; reason: string; uncertain: boolean }

/** What the directories given hold: the files read, the entries not read (each path once), and the directories given (their order) an uncertain entry was met through. */
export interface AnswerRead { files: ReadFile[]; unread: Unread[]; uncertain: number[] }

/** The conversion manifest at the commit: each answer id's output and its SHA-256, and the originals' SHA-256. */
export interface Manifest { outputs: Map<string, { output: string; sha256: string }>; sources: Set<string> }

/** What the import reads besides the pages: the files and the manifest. */
export interface AnswerInput extends AnswerRead { given: AnswerDir[]; manifest: Manifest }

export type Copy = '-' | 'duplicate' | 'conflict' | 'sha-mismatch' | 'converted-source';
/** The results, in the order the first that holds is taken (no 16). */
export const RESULTS = ['nonconforming', 'conflict', 'sha-mismatch', 'no-file', 'filled', 'latest', 'undecidable'] as const;
export type AnswerResult = (typeof RESULTS)[number];

/** One row of answer-files.tsv (no 18). */
export interface FileRow {
  dir: string; order: number; path: string; sha256: string; conforming: boolean; copy: Copy; reason: string;
  answer_id: string | null; number: string[]; answeredBefore: unknown;
}
/** One row of answers.tsv (no 17). */
export interface DecisionRow { project: string; decision: string; result: AnswerResult; file: string | null; sha256: string | null; others: string[]; reason: string }
export interface AnswerReport { given: AnswerDir[]; files: FileRow[]; unread: Unread[]; decisions: DecisionRow[] }

/** The manifest's path at the commit, and where its outputs are in the artifacts directory (koine's progress/data/koine-0.3/README.md). */
export const MANIFEST = 'progress/data/koine-0.3/c00-t05-converted.tsv';
export const CONVERTED = 'doc-governance-2026-11-17/koine-03/answer-files/converted';

/** The largest answer file read, in bytes; a larger one is listed, not read (the largest given now is about 15 KB). */
export const MAX_ANSWER_BYTES = 1024 * 1024;

const NAME = /^owner-answers-.+\.json$/s;
const OLD_VERSION = /\.v[0-9]+\.json$/;
const TOOLS = ['AskUserQuestion', '对话'];
/** The keys a converted file's `source` has, each a text that is not empty (metadata.md, 负责人的回答文件). */
const SOURCE = ['path', 'locator', 'sha256'];
/** The text a converted file writes where its original had no value (metadata.md, 原文没有的值). */
export const NONE = '原文无';

const sha256 = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** The code of a file system error (EACCES, ENOENT, …). */
const codeOf = (e: unknown): string => (isObj(e) && typeof e.code === 'string' ? e.code : 'error');

/** A directory given that is not one in the artifacts directory (the command's usage error, exit 2). */
export class AnswerDirError extends Error {}

/** `p` relative to `root`, `/`-separated; undefined when it is not inside it. */
function inside(root: string, p: string): string | undefined {
  const rel = path.relative(root, p);
  if (rel === '') return '';
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return undefined;
  return rel.split(path.sep).join('/');
}

/**
 * The directories given, checked (no 1): each a directory inside the artifacts directory, given relative
 * to it or absolute; written relative to it. Throws AnswerDirError otherwise, saying why (not there, or
 * the error that kept it from being read).
 */
export function resolveDirs(artifacts: string, dirs: readonly AnswerDir[]): AnswerSource {
  let root: string;
  try {
    root = realpathSync(artifacts);
  } catch (e) {
    const code = codeOf(e);
    throw new AnswerDirError(code === 'ENOENT' ? `the artifacts directory ${artifacts} does not exist` : `the artifacts directory ${artifacts} cannot be read: ${code}`);
  }
  const out: AnswerDir[] = [];
  for (const d of dirs) {
    const abs = path.resolve(root, d.dir);
    let real: string;
    try {
      real = realpathSync(abs);
    } catch (e) {
      const code = codeOf(e);
      throw new AnswerDirError(code === 'ENOENT' || code === 'ENOTDIR' ? `${d.dir} is not a directory in ${root}` : `${d.dir} in ${root} cannot be read: ${code}`);
    }
    const rel = inside(root, real);
    if (rel === undefined || !statSync(real).isDirectory()) throw new AnswerDirError(`${d.dir} is not a directory in the artifacts directory ${root}`);
    out.push({ dir: rel === '' ? '.' : rel, recursive: d.recursive });
  }
  return { artifacts: root, dirs: out };
}

/** How the report writes a directory given: its path, with `/**` when read recursively. */
export const dirLabel = (d: AnswerDir): string => (d.recursive ? `${d.dir}/**` : d.dir);

/**
 * One file named as an answer file: its bytes, or why it is not read and whether it may hold an answer.
 * lstat first (only a regular file of at most MAX_ANSWER_BYTES), then opened without following a link and
 * without waiting (a FIFO), and checked again on the open file, so a file swapped between the two is not
 * followed or waited on.
 */
async function readOne(full: string, name: string): Promise<{ bytes: Buffer } | { reason: string; uncertain: boolean }> {
  if (/[\n\r]/.test(name)) return { reason: 'a newline in the name: not read', uncertain: true };
  let st: Stats;
  try {
    st = await lstat(full);
  } catch (e) {
    return { reason: `unreadable: ${codeOf(e)}`, uncertain: true };
  }
  if (st.isSymbolicLink()) return { reason: 'a symbolic link: not followed', uncertain: false };
  const large = { reason: `larger than ${MAX_ANSWER_BYTES} bytes: not read`, uncertain: true };
  if (!st.isFile()) return { reason: 'not a regular file', uncertain: true };
  if (st.size > MAX_ANSWER_BYTES) return large;
  let file: FileHandle;
  try {
    file = await open(full, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  } catch (e) {
    return { reason: `unreadable: ${codeOf(e)}`, uncertain: true };
  }
  try {
    const now = await file.stat();
    if (!now.isFile()) return { reason: 'not a regular file', uncertain: true };
    const buf = Buffer.allocUnsafe(Math.min(now.size, MAX_ANSWER_BYTES) + 1);
    const chunks: Buffer[] = [];
    let n = 0;
    for (;;) {
      const { bytesRead: k } = await file.read(buf, 0, buf.length, null);
      if (k === 0) break;
      n += k;
      if (n > MAX_ANSWER_BYTES) return large;
      chunks.push(Buffer.from(buf.subarray(0, k)));
    }
    return { bytes: Buffer.concat(chunks, n) };
  } catch (e) {
    return { reason: `unreadable: ${codeOf(e)}`, uncertain: true };
  } finally {
    await file.close();
  }
}

/**
 * The answer files of the directories given, in the order given; a path met again is not read again (no 1,
 * 4, 5). A directory that does not list and an entry named as an answer file that is not read are listed
 * (`unread`, each path once) and do not stop the reading; `uncertain` holds each directory given (its order)
 * through which an entry that may hold an answer was met. One read at a time, in the order the result lists them; the
 * process goes on with its other work between two of them.
 */
export async function readAnswerFiles(src: AnswerSource): Promise<AnswerRead> {
  const read = new Set<string>();
  const missed = new Map<string, Unread>();
  const files: ReadFile[] = [];
  const uncertain = new Set<number>();
  for (const [order, d] of src.dirs.entries()) {
    const label = dirLabel(d);
    const miss = (rel: string, reason: string, unsure: boolean) => {
      if (unsure) uncertain.add(order);
      if (!missed.has(rel)) missed.set(rel, { dir: label, order, path: rel, reason, uncertain: unsure });
    };
    const walk = async (abs: string): Promise<void> => {
      let entries: Dirent[];
      try {
        entries = await readdir(abs, { withFileTypes: true });
      } catch (e) {
        miss(`${inside(src.artifacts, abs) || '.'}/`, `unreadable: ${codeOf(e)}`, true);
        return;
      }
      for (const e of entries.sort((a, b) => byCode(a.name, b.name))) {
        const full = path.join(abs, e.name);
        if (e.isDirectory()) {
          if (d.recursive) await walk(full);
          continue;
        }
        if (!NAME.test(e.name) || OLD_VERSION.test(e.name)) continue;
        const rel = inside(src.artifacts, full)!;
        if (read.has(rel)) continue;
        const before = missed.get(rel);
        if (before) {
          if (before.uncertain) uncertain.add(order);
          continue;
        }
        const got = await readOne(full, e.name);
        if ('bytes' in got) {
          read.add(rel);
          files.push({ dir: label, order, path: rel, bytes: got.bytes });
        } else {
          miss(rel, got.reason, got.uncertain);
        }
      }
    };
    await walk(path.resolve(src.artifacts, d.dir));
  }
  return { files, unread: [...missed.values()], uncertain: [...uncertain].sort((a, b) => a - b) };
}

/** The entries that may hold an answer and were not read, said in one line; undefined when there is none (the mirror's alarm). */
export function notRead(r: { unread: readonly Unread[] } | undefined): string | undefined {
  const u = r?.unread.filter(x => x.uncertain) ?? [];
  if (u.length === 0) return undefined;
  return `${u.length} ${u.length === 1 ? 'entry' : 'entries'} of the answer directories not read, first ${u[0].path} (${u[0].reason})`;
}

/** The conversion manifest (its header names the columns); empty when it is not at the commit. */
export function parseManifest(text: string | undefined): Manifest {
  const m: Manifest = { outputs: new Map(), sources: new Set() };
  if (text === undefined) return m;
  const lines = text.split('\n').filter(l => l !== '');
  const head = lines[0]?.split('\t') ?? [];
  const col = (n: string) => head.indexOf(n);
  const [id, out, outSha, srcSha] = ['answer_id', 'output', 'output_sha256', 'source_sha256'].map(col);
  if ([id, out, outSha, srcSha].includes(-1)) throw new Error(`${MANIFEST} lacks answer_id, output, output_sha256 or source_sha256`);
  for (const l of lines.slice(1)) {
    const c = l.split('\t');
    if (c[srcSha] && c[srcSha] !== '-') m.sources.add(c[srcSha]);
    if (c[out] && c[out] !== '-') m.outputs.set(c[id], { output: c[out], sha256: c[outSha] });
  }
  return m;
}

/**
 * Why a parsed file does not keep the key table of 负责人的回答文件 (no 6): each key that does not, joined
 * by `; `; '' when it keeps it. A key in `answers` is named with its item, and an option's with the option's,
 * both counted from 1. Each option has `label` and `description`; `原文无` stands for a value only in a
 * converted file (`source`; metadata.md, 原文没有的值).
 */
export function nonconformance(j: unknown): string {
  if (!isObj(j)) return 'not an object';
  // A `source` that lacks a key makes no converted file, or an empty one would let 原文无 pass everywhere (DD-541).
  const { source } = j;
  const lacking = isObj(source) ? SOURCE.filter(k => typeof source[k] !== 'string' || source[k] === '') : [];
  const converted = isObj(source) && lacking.length === 0;
  const none = (v: unknown) => v === NONE && !converted;
  const why = new Set<string>();
  for (const k of ['answer_id', 'task', 'tool', 'asked_by', 'answered_before']) {
    if (typeof j[k] !== 'string') why.add(`${k} missing or not text`);
    else if (k === 'tool') {
      if (!TOOLS.includes(j.tool as string) && !(converted && j.tool === NONE)) why.add('tool');
    } else if (none(j[k])) why.add(`${k} 原文无 outside a converted file`);
  }
  const n = j.number;
  if (!(n === '-' || (Array.isArray(n) && n.every(x => typeof x === 'string')))) why.add('number not a list or -');
  const a = j.answers;
  if (!Array.isArray(a) || a.length === 0) why.add('answers not a list');
  else {
    for (const [i, q] of (a as unknown[]).entries()) {
      const item = `answers item ${i + 1}`;
      if (!isObj(q)) {
        why.add(`${item} not an object`);
        continue;
      }
      const lacks = ['header', 'question', 'options', 'answer'].filter(k => !Object.hasOwn(q, k));
      if (lacks.length > 0) why.add(`${item} lacks ${lacks.join(', ')}`);
      for (const k of ['header', 'question', 'answer']) if (none(q[k])) why.add(`${item} ${k} 原文无 outside a converted file`);
      if (!Array.isArray(q.options)) {
        if (Object.hasOwn(q, 'options')) why.add(`${item} options not a list`);
        continue;
      }
      for (const [n, o] of (q.options as unknown[]).entries()) {
        const option = `${item} options item ${n + 1}`;
        if (!isObj(o)) {
          why.add(`${option} not an object with label and description`);
          continue;
        }
        const bare = ['label', 'description'].filter(k => typeof o[k] !== 'string');
        if (bare.length > 0) why.add(`${option} lacks ${bare.join(', ')}`);
        for (const k of ['label', 'description']) if (none(o[k])) why.add(`${option} ${k} 原文无 outside a converted file`);
      }
    }
  }
  if (lacking.length > 0) why.add(`source lacks ${lacking.join(', ')}`);
  return [...why].join('; ');
}

/** The ids a file's `number` reads as: the items of a list, or a whole string other than `-` (no 7, 8). */
function idsOf(j: unknown): string[] {
  if (!isObj(j)) return [];
  const n = j.number;
  if (Array.isArray(n)) return n.filter((x): x is string => typeof x === 'string');
  return typeof n === 'string' && n !== '-' ? [n] : [];
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/**
 * A Pacific local time (ms, as if UTC) of `width` ms in UTC, by the United States' rule since 2007:
 * daylight time (UTC−7) from the second Sunday of March, 02:00, to the first Sunday of November, 02:00
 * daylight time, else standard time (UTC−8). The hour the clocks go back (01:00–01:59 that Sunday of
 * November) is there twice: it reads as from the first to the end of the second. The hour they go forward
 * (02:00–02:59 that Sunday of March) is not there: undefined.
 */
function pacific(local: number, width: number): { from: number; to: number } | undefined {
  const y = new Date(local).getUTCFullYear();
  const forward = Date.UTC(y, 2, nthSunday(y, 3, 2), 2);
  const back = Date.UTC(y, 10, nthSunday(y, 11, 1), 1);
  if (local >= forward && local < forward + HOUR) return undefined;
  if (local >= back && local < back + HOUR) return { from: local + 7 * HOUR, to: local + 8 * HOUR + width };
  const from = local + (local >= forward + HOUR && local < back ? 7 : 8) * HOUR;
  return { from, to: from + width };
}

const DATE_ONLY = /^([0-9]{4})-([0-9]{2})-([0-9]{2})(?: (?:UTC|PST|PDT|PT|America\/Los_Angeles))?$/;
const TIME = /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}|[0-9]x|xx)(?::([0-9]{2}))?(Z| PST| PDT| PT| America\/Los_Angeles)$/;

/** A real calendar time (ms, as if UTC), or undefined. */
function real(y: number, mo: number, d: number, h = 0, mi = 0, s = 0): number | undefined {
  const t = Date.UTC(y, mo - 1, d, h, mi, s);
  const b = new Date(t);
  return b.getUTCFullYear() === y && b.getUTCMonth() === mo - 1 && b.getUTCDate() === d && b.getUTCHours() === h && b.getUTCMinutes() === mi && b.getUTCSeconds() === s ? t : undefined;
}

/** `answered_before` read as an interval [from, to) in ms (no 15, the task row's reading); undefined when it does not read. */
export function answeredInterval(v: unknown): { from: number; to: number } | undefined {
  if (typeof v !== 'string') return undefined;
  let m = DATE_ONLY.exec(v);
  if (m) {
    const t = real(Number(m[1]), Number(m[2]), Number(m[3]));
    return t === undefined ? undefined : { from: t - DAY, to: t + 2 * DAY };
  }
  m = TIME.exec(v);
  if (!m) return undefined;
  const [y, mo, d, h] = [1, 2, 3, 4].map(i => Number(m![i]));
  const min = m[5];
  if (m[6] !== undefined && /x/.test(min)) return undefined;
  const width = m[6] !== undefined ? 1000 : min === 'xx' ? HOUR : min.endsWith('x') ? 600_000 : 60_000;
  const local = real(y, mo, d, h, Number(min.replace(/x/g, '0')), Number(m[6] ?? 0));
  if (local === undefined) return undefined;
  const zone = m[7].trim();
  if (zone === 'PT' || zone === 'America/Los_Angeles') return pacific(local, width);
  const from = zone === 'Z' ? local : zone === 'PST' ? local + 8 * HOUR : local + 7 * HOUR;
  return { from, to: from + width };
}

/** Each file's row: SHA-256, conformance and its copy class (no 6–12, in the order of no 16). */
export function classify(files: readonly ReadFile[], manifest: Manifest): FileRow[] {
  const rows: FileRow[] = files.map(f => {
    let j: unknown;
    let reason: string;
    try {
      j = JSON.parse(f.bytes.toString('utf8'));
      reason = nonconformance(j);
    } catch {
      j = undefined;
      reason = 'not JSON';
    }
    const aid = isObj(j) && typeof j.answer_id === 'string' ? j.answer_id : null;
    return {
      dir: f.dir, order: f.order, path: f.path, sha256: sha256(f.bytes), conforming: reason === '', copy: '-' as Copy, reason, answer_id: aid,
      number: idsOf(j), answeredBefore: isObj(j) ? j.answered_before : undefined,
    };
  });
  // An original C00/T05 converted (no 12).
  for (const r of rows) if (manifest.sources.has(r.sha256)) r.copy = 'converted-source';
  // The copies by answer id (no 9–11).
  const groups = new Map<string, FileRow[]>();
  for (const r of rows) {
    if (r.answer_id === null || r.copy !== '-') continue;
    groups.set(r.answer_id, [...(groups.get(r.answer_id) ?? []), r]);
  }
  const first = (a: FileRow, b: FileRow) => a.order - b.order || byCode(a.path, b.path);
  for (const [aid, rs] of groups) {
    const want = manifest.outputs.get(aid);
    if (want) {
      // An id of the manifest (no 11): the bytes must be its output's; of those that are, the one at converted/<output> counts, then no 9.
      const canon = `${CONVERTED}/${want.output}`;
      for (const r of rs) if (r.sha256 !== want.sha256) r.copy = 'sha-mismatch';
      const good = rs.filter(r => r.sha256 === want.sha256).sort((a, b) => Number(a.path !== canon) - Number(b.path !== canon) || first(a, b));
      for (const r of good.slice(1)) r.copy = 'duplicate';
    } else if (new Set(rs.map(r => r.sha256)).size > 1) {
      for (const r of rs) r.copy = 'conflict';
    } else {
      for (const r of [...rs].sort(first).slice(1)) r.copy = 'duplicate';
    }
  }
  return rows.sort((a, b) => byCode(a.path, b.path));
}

/** Decision ids in number order within a prefix. */
function byDecision(a: string, b: string): number {
  const x = /^(.*?)([0-9]+)$/.exec(a), y = /^(.*?)([0-9]+)$/.exec(b);
  if (x && y && x[1] === y[1]) return Number(x[2]) - Number(y[2]);
  return byCode(a, b);
}

/**
 * The report: each file's row and each decided decision's result (no 13–17). `decided`: the decided
 * decisions' ids the import writes, with their projects. A decision that would be filled (`filled` or
 * `latest`) from files one of which was read through a directory given in which an entry that may hold an
 * answer was not read (`uncertain`) is `undecidable`: that entry may be a later answer to it (no 15).
 */
export function answerReport(input: AnswerInput, decided: ReadonlyMap<string, string>): AnswerReport {
  const files = classify(input.files, input.manifest);
  const unsure = new Set(input.uncertain);
  // What each file names: its class, by decision (duplicate and converted-source name none).
  const named = new Map<string, { kind: 'ok' | 'nonconforming' | 'conflict' | 'sha-mismatch'; f: FileRow }[]>();
  for (const f of files) {
    if (f.copy === 'duplicate' || f.copy === 'converted-source') continue;
    const kind = f.copy === 'conflict' || f.copy === 'sha-mismatch' ? f.copy : f.conforming ? 'ok' : 'nonconforming';
    for (const id of new Set(f.number)) if (decided.has(id)) named.set(id, [...(named.get(id) ?? []), { kind, f }]);
  }
  const decisions: DecisionRow[] = [];
  for (const [id, project] of decided) {
    const hits = (named.get(id) ?? []).sort((a, b) => byCode(a.f.path, b.f.path));
    const row = (result: AnswerResult, file: FileRow | undefined, others: FileRow[], reason: string): DecisionRow => ({
      project, decision: id, result, file: file?.path ?? null, sha256: file?.sha256 ?? null, others: others.map(o => o.path), reason,
    });
    const bad = (['nonconforming', 'conflict', 'sha-mismatch'] as const).find(k => hits.some(h => h.kind === k));
    if (bad) {
      const at = hits.find(h => h.kind === bad)!.f;
      const why = bad === 'nonconforming' ? at.reason
        : bad === 'conflict' ? `answer_id ${at.answer_id}: the files of this answer differ in bytes`
          : `answer_id ${at.answer_id}: not the output_sha256 of ${MANIFEST}`;
      decisions.push(row(bad, at, hits.filter(h => h.f !== at).map(h => h.f), why));
      continue;
    }
    const ok = hits.map(h => h.f);
    if (ok.length === 0) {
      decisions.push(row('no-file', undefined, [], 'no answer file read names it'));
      continue;
    }
    const shaky = ok.find(f => unsure.has(f.order));
    if (shaky) {
      decisions.push(row('undecidable', undefined, ok, `${shaky.dir} has entries not read (answer-files.tsv): the latest is not certain`));
      continue;
    }
    if (ok.length === 1) {
      decisions.push(row('filled', ok[0], [], ''));
      continue;
    }
    const iv = ok.map(f => answeredInterval(f.answeredBefore));
    const unread = ok.find((_, i) => iv[i] === undefined);
    if (unread) {
      decisions.push(row('undecidable', undefined, ok, `answered_before does not read: ${unread.path}`));
      continue;
    }
    let b = 0;
    for (let i = 1; i < ok.length; i++) if (iv[i]!.from > iv[b]!.from) b = i;
    const certain = ok.every((_, i) => i === b || iv[b]!.from >= iv[i]!.to);
    if (certain) decisions.push(row('latest', ok[b], ok.filter((_, i) => i !== b), ''));
    else decisions.push(row('undecidable', undefined, ok, `the latest of ${ok.length} is not certain`));
  }
  decisions.sort((a, b) => byCode(a.project, b.project) || byDecision(a.decision, b.decision));
  return { given: input.given, files, unread: [...input.unread].sort((a, b) => byCode(a.path, b.path)), decisions };
}

/** The two items each filled decision takes (no 14, 15): the file's path in the artifacts directory and its SHA-256. */
export function answerFills(report: AnswerReport): Map<string, { file: string; sha256: string }> {
  const out = new Map<string, { file: string; sha256: string }>();
  for (const d of report.decisions) if ((d.result === 'filled' || d.result === 'latest') && d.file && d.sha256) out.set(d.decision, { file: d.file, sha256: d.sha256 });
  return out;
}

/** What the import reads besides the pages, at a commit (`read`: the commit's tree); undefined when no directory is given (no 2). */
export async function answerInput(src: AnswerSource | undefined, tree: { read(p: string): Promise<string | undefined> }): Promise<AnswerInput | undefined> {
  if (!src || src.dirs.length === 0) return undefined;
  return { given: [...src.dirs], ...(await readAnswerFiles(src)), manifest: parseManifest(await tree.read(MANIFEST)) };
}

/** answers.tsv (no 17). */
export function answersTsv(r: AnswerReport): string {
  return tsvTable(['project', 'decision', 'result', 'file', 'sha256', 'others', 'reason'],
    r.decisions.map(d => [d.project, d.decision, d.result, d.file, d.sha256, d.others, d.reason]));
}

/** answer-files.tsv (no 18): the files read, and the entries not read (no SHA-256, `conforming` no, the reason why), by path. */
export function answerFilesTsv(r: AnswerReport): string {
  const rows: { path: string; cells: (string | string[] | null)[] }[] = [
    ...r.files.map(f => ({ path: f.path, cells: [f.dir, f.path, f.sha256, f.conforming ? 'yes' : 'no', f.copy === '-' ? '' : f.copy, f.reason, f.answer_id, f.number] })),
    ...r.unread.map(u => ({ path: u.path, cells: [u.dir, u.path, null, 'no', '', u.reason, null, []] })),
  ];
  return tsvTable(['dir', 'path', 'sha256', 'conforming', 'copy', 'reason', 'answer_id', 'number'], rows.sort((a, b) => byCode(a.path, b.path)).map(x => x.cells));
}

/**
 * summary.json's `answers` (no 19): the directories and how each is read, the files read, those that
 * conform, the entries not read (`unread`), the copies, the counts by project and result; none given,
 * 未给目录 and 0.
 */
export function answersSummary(r: AnswerReport | undefined, projects: readonly string[], artifacts?: string): Record<string, unknown> {
  const results = Object.fromEntries(projects.map(p => [p, Object.fromEntries(RESULTS.map(k => [k, 0]))])) as Record<string, Record<string, number>>;
  if (!r) return { given: '未给目录', files: 0, conforming: 0, results };
  for (const d of r.decisions) {
    results[d.project] ??= Object.fromEntries(RESULTS.map(k => [k, 0]));
    results[d.project][d.result]++;
  }
  const copies: Record<string, number> = {};
  for (const f of r.files) if (f.copy !== '-') copies[f.copy] = (copies[f.copy] ?? 0) + 1;
  return {
    ...(artifacts ? { artifacts } : {}), given: r.given.map(d => ({ dir: d.dir, recursive: d.recursive })),
    files: r.files.length, conforming: r.files.filter(f => f.conforming).length, unread: r.unread.length, copies, results,
  };
}

/**
 * The agent's config `import` (no 3): `artifacts` (absolute; default `artifacts/` beside `worktrees`) and
 * `answers`, a list of `{ dir, recursive }` (dir relative to the artifacts directory, or absolute); the
 * directories are checked at the start. Undefined when there is no `import` or no directory in it.
 */
export function importAnswersConfig(c: unknown, worktrees: string): AnswerSource | undefined {
  if (c === undefined) return undefined;
  if (!isObj(c)) throw new Error('import is not an object');
  if (c.artifacts !== undefined && (typeof c.artifacts !== 'string' || !path.isAbsolute(c.artifacts))) throw new Error('import.artifacts is not an absolute path');
  if (c.answers !== undefined && !Array.isArray(c.answers)) throw new Error('import.answers is not a list');
  const dirs: AnswerDir[] = [];
  for (const a of (c.answers ?? []) as unknown[]) {
    if (!isObj(a) || typeof a.dir !== 'string' || (a.recursive !== undefined && typeof a.recursive !== 'boolean')) throw new Error('an item of import.answers is not { dir, recursive }');
    dirs.push({ dir: a.dir, recursive: a.recursive === true });
  }
  if (dirs.length === 0) return undefined;
  return resolveDirs(typeof c.artifacts === 'string' ? c.artifacts : path.resolve(worktrees, '..', 'artifacts'), dirs);
}

// Query command (`npm run query -- <command> <id-or-path>`): answers about one entity, read from an
// existing bundle. It never runs the extractor and never writes to the bundle.
//
//   entity       the entity itself
//   neighbors    its edges and the entities at their other ends (--edge <kind>..., --direction)
//   backlinks    the documents and entities that mention it (backlinks.json)
//   diagnostics  the extractor's diagnostics on its file or lines (--level <level>..., --code <code>...)
//
// and, for the projects its arguments name (all of them without one):
//
//   board        the current version, the inputs of the active slots, the findings and the owner decisions, each value
//                with where it comes from (--class <class>...; query/board.ts)
//
// The argument is an entity id or a koine path; paths are resolved by the site's Atlas.fileAt
// (src/data/atlas.ts), so an archived file is also found under its original path. Output is text,
// or with --json one object of the types in shared/query.ts. Exit code 0 when the argument names
// an entity (whatever the answer holds), 1 when it names nothing (one line on standard error,
// nothing on standard output), 2 on a usage error (an unknown edge kind or level included) or when
// there is no bundle (a file it reads is missing, unreadable, not JSON or not of a bundle's shape; for
// `board`, one without the marks of where a value comes from, Core.origins),
// 3 on any other failure, such as an entity or edge of the bundle without a field it reads (nothing
// on standard output; the message on one line, then the stack trace, on standard error).
//
// The bundle is the directory given by --data, else the ATLAS_DATA_OUT environment variable, else
// public/data (where `npm run sync` writes it); relative paths are resolved from the cwd. Only
// core.json is read, and backlinks.json for `backlinks`.

import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Backlinks, Core, Diagnostic, EdgeKind, Entity, EntityId, SourceRef } from '../shared/model.ts';
import type {
  Backlink, BacklinksAnswer, DiagnosticScope, DiagnosticsAnswer, EdgeDirection, EntityAnswer, EntityRef, Neighbor,
  BoardClass, EntityCommand, NeighborsAnswer, QueryAnswer, QueryCommand,
} from '../shared/query.ts';
import { board, boardText, NoOriginsError, UnknownProjectError } from './board.ts';
// The site's index over core.json. Its only import is a type import from '@shared/model', which
// tsconfig.node.json maps to shared/*.ts (NodeNext needs the extension) so that this file is
// type-checked; at run time the type import is erased, so tsx needs no alias.
import { buildAtlas, isDoc, type Atlas } from '../src/data/atlas.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

type Level = Diagnostic['level'];

// Records over the union types, so the compiler checks that every value is listed.
const COMMAND_SET: Record<QueryCommand, true> = { entity: true, neighbors: true, backlinks: true, diagnostics: true, board: true };
const CLASS_SET: Record<BoardClass, true> = { versions: true, slots: true, findings: true, decisions: true };
/** The edge kinds of core.json (`mentions` exist only as backlinks). */
const EDGE_KIND_SET: Record<Exclude<EdgeKind, 'mentions'>, true> = {
  depends: true, 'criterion-prereq': true, handoff: true, 'cross-ref': true, pairs: true,
  'version-prereq': true, locks: true, sequence: true, adr: true, delivers: true, concludes: true, basis: true,
};
const LEVEL_SET: Record<Level, true> = { error: true, warning: true, info: true };
const DIRECTIONS = ['out', 'in', 'both'] as const;

export const COMMANDS = Object.keys(COMMAND_SET) as QueryCommand[];
export const EDGE_KINDS = Object.keys(EDGE_KIND_SET) as EdgeKind[];
export const LEVELS = Object.keys(LEVEL_SET) as Level[];
export const CLASSES = Object.keys(CLASS_SET) as BoardClass[];

const USAGE = [
  'usage: npm run query -- <command> <id-or-path> [--data <dir>] [--json]',
  '  entity       <id-or-path>',
  '  neighbors    <id-or-path> [--edge <kind>]... [--direction out|in|both]',
  '  backlinks    <id-or-path>',
  '  diagnostics  <id-or-path> [--level error|warning|info]... [--code <code>]...',
  '  board        [<project>]... [--class versions|slots|findings|decisions]...',
].join('\n');

/** The options of `npm run query`. */
export interface QueryOptions {
  command: QueryCommand;
  /** The id or path to look up; empty for `board`. */
  arg: string;
  /** The project keys of `board`; empty for all. */
  projects: string[];
  /** `--data <dir>`, as given. */
  data?: string;
  json: boolean;
  /** `--edge` (neighbors); empty for every kind. */
  edges: EdgeKind[];
  /** `--direction` (neighbors). */
  direction: EdgeDirection | 'both';
  /** `--level` (diagnostics); empty for every level. */
  levels: Level[];
  /** `--code` (diagnostics); empty for every code. */
  codes: string[];
  /** `--class` (board); empty for the four. */
  classes: BoardClass[];
}

/** A command line `parseQueryArgs` rejects; the message says why. */
export class UsageError extends Error {}

const isOneOf = <T extends string>(set: Record<T, true>, v: string): v is T => Object.hasOwn(set, v);

/** Parse the command line of `npm run query`; throws UsageError. */
export function parseQueryArgs(argv: readonly string[]): QueryOptions {
  let parsed: {
    values: { data?: string; json?: boolean; edge?: string[]; direction?: string; level?: string[]; code?: string[]; class?: string[] };
    positionals: string[];
  };
  try {
    parsed = parseArgs({
      args: [...argv],
      options: {
        data: { type: 'string' },
        json: { type: 'boolean' },
        edge: { type: 'string', multiple: true },
        direction: { type: 'string' },
        level: { type: 'string', multiple: true },
        code: { type: 'string', multiple: true },
        class: { type: 'string', multiple: true },
      },
      strict: true,
      allowPositionals: true,
    });
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const { values, positionals } = parsed;
  const [command, ...rest] = positionals;
  if (command === undefined) throw new UsageError('missing command');
  if (!isOneOf(COMMAND_SET, command)) throw new UsageError(`unknown command ${command} (known: ${COMMANDS.join(', ')})`);
  const isBoard = command === 'board';
  const [arg, ...extra] = isBoard ? [''] : rest;
  if (arg === undefined) throw new UsageError(`${command}: missing id or path`);
  if (extra.length > 0) throw new UsageError(`${command}: unexpected argument ${extra[0]}`);
  const onlyFor = (option: string, given: boolean, owner: QueryCommand) => {
    if (given && command !== owner) throw new UsageError(`--${option} is an option of ${owner}, not of ${command}`);
  };
  onlyFor('edge', values.edge !== undefined, 'neighbors');
  onlyFor('direction', values.direction !== undefined, 'neighbors');
  onlyFor('level', values.level !== undefined, 'diagnostics');
  onlyFor('code', values.code !== undefined, 'diagnostics');
  onlyFor('class', values.class !== undefined, 'board');
  const edges: EdgeKind[] = [];
  for (const kind of values.edge ?? []) {
    if (kind === 'mentions') throw new UsageError('--edge mentions: mentions are not edges of core.json; use the backlinks command');
    if (!isOneOf(EDGE_KIND_SET, kind)) throw new UsageError(`--edge ${kind}: unknown edge kind (known: ${EDGE_KINDS.join(', ')})`);
    edges.push(kind);
  }
  const direction = values.direction ?? 'both';
  if (!(DIRECTIONS as readonly string[]).includes(direction)) throw new UsageError(`--direction ${direction}: expected out, in or both`);
  const levels: Level[] = [];
  for (const level of values.level ?? []) {
    if (!isOneOf(LEVEL_SET, level)) throw new UsageError(`--level ${level}: expected ${LEVELS.join(', ')}`);
    levels.push(level);
  }
  const classes: BoardClass[] = [];
  for (const c of values.class ?? []) {
    if (!isOneOf(CLASS_SET, c)) throw new UsageError(`--class ${c}: expected ${CLASSES.join(', ')}`);
    classes.push(c);
  }
  return {
    command, arg, projects: isBoard ? rest : [], classes, ...(values.data !== undefined ? { data: values.data } : {}), json: values.json ?? false,
    edges, direction: direction as QueryOptions['direction'], levels, codes: values.code ?? [],
  };
}

/** Bundle directory: `--data <dir>`, else ATLAS_DATA_OUT, else public/data (relative paths from the cwd). */
export function dataDir(data: string | undefined, env: Readonly<Record<string, string | undefined>>): string {
  if (data) return resolve(data);
  if (env.ATLAS_DATA_OUT) return resolve(env.ATLAS_DATA_OUT);
  return resolve(ROOT, 'public/data');
}

/** A bundle file that cannot be read or parsed, or is not of a bundle's shape (exit code 2). */
export class NoBundleError extends Error {}

/** The exit code of a failure that is neither a usage error, nor a missing bundle, nor an argument that names nothing. */
export const OTHER_FAILURE = 3;

/**
 * The run of a command that failed otherwise (exit code 3; 0.1's DD-96): nothing on standard
 * output; on standard error, the exception's message on one line, then its stack trace. The query,
 * slice and candidates commands end so, rather than with Node's status 1 for an exception.
 */
export function otherFailure(e: unknown): { code: number; stdout: string; stderr: string } {
  const message = e instanceof Error ? e.message : String(e);
  const stack = e instanceof Error && e.stack !== undefined ? `${e.stack}\n` : '';
  return { code: OTHER_FAILURE, stdout: '', stderr: `${message.replace(/\s*\n\s*/g, ' ')}\n${stack}` };
}

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** The top level only: enough for the indexes and the answers not to fail on another JSON file. */
export const isCore = (v: unknown): v is Core =>
  isObject(v) && Array.isArray(v.repos) && Array.isArray(v.entities) && Array.isArray(v.edges) && Array.isArray(v.diagnostics);
const isBacklinks = (v: unknown): v is Backlinks => isObject(v) && Object.values(v).every(Array.isArray);

/** Read and parse one file of the bundle in `dir`; throws NoBundleError. */
export async function readBundleFile<T>(dir: string, file: string, is: (v: unknown) => v is T, shape: string): Promise<T> {
  let text: string;
  try {
    text = await readFile(join(dir, file), 'utf8');
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    throw new NoBundleError(`no bundle in ${dir}: ${file} ${code === 'ENOENT' ? 'is missing' : `cannot be read (${code ?? (e as Error).message})`}; run npm run sync`);
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (e) {
    throw new NoBundleError(`no bundle in ${dir}: ${file} is not JSON (${(e as Error).message})`);
  }
  if (!is(value)) throw new NoBundleError(`no bundle in ${dir}: ${file} is not ${shape}`);
  return value;
}

/** The entity an id or path names: a path as the site's Atlas.fileAt resolves it, else an id. */
export function lookup(atlas: Atlas, arg: string): Entity | undefined {
  const file = atlas.fileAt(arg);
  return file?.entity ?? file?.doc ?? atlas.get(arg);
}

function ref(atlas: Atlas, id: EntityId): EntityRef {
  const e = atlas.get(id);
  return e ? { id, kind: e.kind, title: e.title } : { id };
}

/** The source whose diagnostics count as the entity's (DiagnosticScope in shared/query.ts). */
export function diagnosticScope(e: Entity): DiagnosticScope | undefined {
  const src = e.src;
  if (!src) return undefined;
  if (isDoc(e)) return { repo: src.repo, path: e.path };
  if (src.line === undefined) return { repo: src.repo, path: src.path };
  return { repo: src.repo, path: src.path, line: src.line, endLine: src.endLine ?? src.line };
}

const inScope = (s: DiagnosticScope, d: SourceRef | undefined) =>
  !!d && d.repo === s.repo && d.path === s.path &&
  (s.line === undefined || (d.line !== undefined && d.line >= s.line && d.line <= (s.endLine ?? s.line)));

/** Answer one query on a loaded bundle (`backlinks` is needed by that command only). */
export function answer(opts: QueryOptions & { command: EntityCommand }, atlas: Atlas, e: Entity, backlinks?: Backlinks): QueryAnswer {
  const base = { input: opts.arg, id: e.id };
  switch (opts.command) {
    case 'entity':
      return { command: 'entity', ...base, entity: e } satisfies EntityAnswer;
    case 'neighbors': {
      const wanted = (k: EdgeKind) => opts.edges.length === 0 || opts.edges.includes(k);
      const neighbors: Neighbor[] = [];
      if (opts.direction !== 'in') {
        for (const edge of atlas.edgesFrom.get(e.id) ?? []) if (wanted(edge.kind)) neighbors.push({ direction: 'out', edge, neighbor: ref(atlas, edge.to) });
      }
      if (opts.direction !== 'out') {
        for (const edge of atlas.edgesTo.get(e.id) ?? []) if (wanted(edge.kind)) neighbors.push({ direction: 'in', edge, neighbor: ref(atlas, edge.from) });
      }
      return { command: 'neighbors', ...base, direction: opts.direction, kinds: opts.edges, neighbors } satisfies NeighborsAnswer;
    }
    case 'backlinks': {
      const list: Backlink[] = (backlinks?.[e.id] ?? []).map(b => ({ from: ref(atlas, b.from), ...(b.line !== undefined ? { line: b.line } : {}) }));
      return { command: 'backlinks', ...base, backlinks: list } satisfies BacklinksAnswer;
    }
    case 'diagnostics': {
      const scope = diagnosticScope(e);
      const diagnostics = scope
        ? atlas.core.diagnostics.filter(d => inScope(scope, d.src)
          && (opts.levels.length === 0 || opts.levels.includes(d.level))
          && (opts.codes.length === 0 || opts.codes.includes(d.code)))
        : [];
      return { command: 'diagnostics', ...base, ...(scope ? { scope } : {}), levels: opts.levels, codes: opts.codes, diagnostics } satisfies DiagnosticsAnswer;
    }
  }
}

// ------------------------------------------------------------------------------------------------
// Text output

const MAX_TEXT = 160;
const oneLine = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > MAX_TEXT ? `${t.slice(0, MAX_TEXT - 1)}…` : t;
};
const lineRange = (s: { line?: number; endLine?: number }) =>
  s.line === undefined ? '' : `:${s.line}${s.endLine !== undefined && s.endLine !== s.line ? `-${s.endLine}` : ''}`;
const where = (s: SourceRef) => `${s.repo} ${s.path}${lineRange(s)}${s.sha ? ` @${s.sha.slice(0, 7)}` : ''}`;
const heading = (e: Entity) => `${e.id}  ${e.kind}  ${e.title}`;
const refText = (r: EntityRef) => (r.kind ? `${r.id}  ${r.kind}  ${r.title ?? ''}`.trimEnd() : r.id);

/** Two-column rows, the first column padded to its widest cell. */
function columns(rows: [string, string][]): string[] {
  const w = Math.max(0, ...rows.map(([k]) => k.length));
  return rows.map(([k, v]) => `${k.padEnd(w)}  ${v}`.trimEnd());
}

/** The entity's source, then its fields that are a string, a number, a boolean or a list of
 *  strings, one per line (long text cut); the other fields are in the --json output only. */
function entityText(e: Entity): string[] {
  const rows: [string, string][] = [];
  if (e.src) rows.push(['source', where(e.src)]);
  for (const [k, v] of Object.entries(e)) {
    if (k === 'id' || k === 'kind' || k === 'title' || k === 'src') continue;
    if (typeof v === 'string') {
      if (v !== '') rows.push([k, oneLine(v)]);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      rows.push([k, String(v)]);
    } else if (Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string')) {
      rows.push([k, oneLine(v.join(', '))]);
    }
  }
  return columns(rows);
}

/** The text output of an answer: a line naming the entity (id, kind, title), then the answer. */
export function formatText(a: QueryAnswer, e: Entity): string {
  const out = [heading(e)];
  switch (a.command) {
    case 'entity':
      out.push(...entityText(a.entity));
      break;
    case 'neighbors': {
      if (a.neighbors.length === 0) out.push('no edges');
      const w = Math.max(0, ...a.neighbors.map(n => n.edge.kind.length));
      for (const n of a.neighbors) {
        out.push(`${n.direction.padEnd(3)}  ${n.edge.kind.padEnd(w)}  ${refText(n.neighbor)}${n.edge.label ? `  [${oneLine(n.edge.label)}]` : ''}`);
      }
      break;
    }
    case 'backlinks':
      if (a.backlinks.length === 0) out.push('no backlinks');
      out.push(...columns(a.backlinks.map(b => [`${b.from.id}${b.line !== undefined ? `:${b.line}` : ''}`, b.from.title ?? ''])));
      break;
    case 'diagnostics':
      out.push(a.scope ? `scope  ${a.scope.repo} ${a.scope.path}${lineRange(a.scope)}` : 'scope  none (the entity has no source)');
      if (a.diagnostics.length === 0) out.push('no diagnostics');
      for (const d of a.diagnostics) out.push(`${d.level.padEnd(7)}  ${d.code}  ${d.src ? `${d.src.path}${lineRange(d.src)}` : '-'}  ${oneLine(d.message)}`);
      break;
  }
  return `${out.join('\n')}\n`;
}

// ------------------------------------------------------------------------------------------------
// Entry point

/** What a run writes and its exit code. */
export interface QueryRun {
  code: number;
  stdout: string;
  stderr: string;
}

/** `npm run query` with `argv` (the arguments after the script) and `env`; any other failure is exit code 3. */
export async function query(argv: readonly string[], env: Readonly<Record<string, string | undefined>> = process.env): Promise<QueryRun> {
  try {
    return await runQuery(argv, env);
  } catch (e) {
    return otherFailure(e);
  }
}

async function runQuery(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): Promise<QueryRun> {
  let opts: QueryOptions;
  try {
    opts = parseQueryArgs(argv);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n${USAGE}\n` };
  }
  const dir = dataDir(opts.data, env);
  try {
    const core = await readBundleFile(dir, 'core.json', isCore, 'an object with the lists repos, entities, edges and diagnostics');
    const { command } = opts;
    if (command === 'board') {
      const b = board(core, opts.projects, opts.classes);
      return { code: 0, stdout: opts.json ? `${JSON.stringify(b, null, 2)}\n` : boardText(b), stderr: '' };
    }
    const atlas = buildAtlas(core);
    const e = lookup(atlas, opts.arg);
    if (!e) return { code: 1, stdout: '', stderr: `unknown id or path: ${opts.arg}\n` };
    const backlinks = command === 'backlinks' ? await readBundleFile(dir, 'backlinks.json', isBacklinks, 'an object of lists') : undefined;
    const a = answer({ ...opts, command }, atlas, e, backlinks);
    return { code: 0, stdout: opts.json ? `${JSON.stringify(a, null, 2)}\n` : formatText(a, e), stderr: '' };
  } catch (e) {
    if (e instanceof UnknownProjectError) return { code: 1, stdout: '', stderr: `${e.message}\n` };
    if (!(e instanceof NoBundleError || e instanceof NoOriginsError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n` };
  }
}

// Run only as the entry point (tests import query and its helpers).
if (isEntryPoint(import.meta.url)) {
  const run = await query(process.argv.slice(2));
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  process.exitCode = run.code;
}

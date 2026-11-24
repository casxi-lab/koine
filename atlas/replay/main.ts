// Replay command (`npm run replay -- --work <dir>`): how well the slice command covers what start
// records cite. For every task of krepi, kalyx, kosmo, kyto and koine that has both a start and a
// close record at the replay commit C, it finds A, the oldest commit of C's history that adds the
// task's start record, and S, A's first parent ("before the start"); runs the extractor at S with
// the other repositories pinned, into the work directory; slices the task there with the slice
// command (slice/main.ts, called as it is: its reading is what is measured); and judges each document
// the start record cites, read at C, against that slice. The figures (shared/replay.ts) are per
// project and for the five together: the recall, the pairs by status and coverage, the slice's
// bytes and the must-read (the bytes kept plus the routine documents' bytes at S).
//
// Options: `--ref casxi-build=<rev>` is C (default origin/main, else main); `--ref <key>=<rev>`
// pins another repository (default its origin/main, else main, at the start of the run); `--work
// <dir>` holds the bundles (`bundles/<S>-<pins>/data`, reused when S and the pinned commits are the
// same) and the extractor's parse cache (`cache/`, as ATLAS_CACHE); `--json` writes one Replay.
// Nothing else is written. Repositories are found as the extractor finds them (CASXI_REPOS, else
// under REPOSITORY_ROOT) and read with read-only git only (GIT_OPTIONAL_LOCKS=0, nothing fetched).
//
// Exit code 0 with the figures; 1 when koine cannot be read at C, a `--ref` revision does not
// resolve, or a bundle at some S cannot be made (the extractor fails, or the slice command finds no
// bundle there); 2 on a usage error. Standard error gets one line per bundle as the run goes; the
// output has no time, no local path and not the revisions as given, so the same C and pinned
// commits give it byte for byte. `env` is also the extractor's environment (PATH included).
//
// The citation forms and the coverage rules follow the inventory's replay prototype pair by pair
// (its regular expressions, Python's `\b` and `\d` included), so that its figures can be compared.

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, openSync, closeSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { EntityId } from '../shared/model.ts';
import type {
  CitationForm, Coverage, CoverageCounts, PairCounts, PairStatus, Replay, ReplayExcluded, ReplayPair, ReplayProject, ReplayRepo,
  ReplayStats, ReplayTask, Share, Spread,
} from '../shared/replay.ts';
import type { PointerKind, SegmentKind, Slice } from '../shared/slice.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { splitFrontMatter } from '../extractor/lib/frontmatter.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { isRepo, REPO_KEYS, repoDir } from '../extractor/lib/repos.ts';
import { slice } from '../slice/main.ts';

/** The environment a run reads (where the repositories are). */
export type Env = Readonly<Record<string, string | undefined>>;

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const EXTRACTOR = join(ROOT, 'extractor', 'main.ts');
const BUILD = 'casxi-build';

/** The projects replayed, in output order, and the implementation projects among them. */
export const PROJECTS: readonly ReplayProject[] = ['krepi', 'kalyx', 'kosmo', 'kyto', 'koine'];
const IMPLEMENTATION = new Set(['krepi', 'kalyx', 'kosmo', 'kyto']);

/** The routine reading at S: these files, the project's delivery plan, the stage's plan and status
 *  page, and every file under these directories. */
export const ROUTINE_FILES = ['AGENTS.md', 'CONTRIBUTING.md', 'README.md', 'progress/WORKSPACE.md', 'progress/README.md'];
export const ROUTINE_DIRS = ['docs/governance/', 'templates/'];

const USAGE = 'usage: npm run replay -- [--ref casxi-build=<revision>] [--ref <repository>=<revision>]... --work <dir> [--json]';

// ------------------------------------------------------------------------------------------------
// Options

/** The options of `npm run replay`. */
export interface ReplayOptions {
  /** `--ref <key>=<rev>`, at most once per repository key; `casxi-build` is C. */
  revs: Record<string, string>;
  /** `--work <dir>`, resolved from the cwd. */
  work: string;
  json: boolean;
}

/** A command line `parseReplayArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run replay`; throws UsageError. */
export function parseReplayArgs(argv: readonly string[]): ReplayOptions {
  let values: { ref?: string[]; work?: string; json?: boolean };
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: { ref: { type: 'string', multiple: true }, work: { type: 'string' }, json: { type: 'boolean' } },
      strict: true,
      allowPositionals: false,
    }));
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const revs: Record<string, string> = {};
  for (const spec of values.ref ?? []) {
    const eq = spec.indexOf('=');
    const key = spec.slice(0, Math.max(eq, 0)), rev = eq < 0 ? '' : spec.slice(eq + 1);
    if (key === '' || rev === '') throw new UsageError(`--ref ${spec}: expected <repository>=<revision>`);
    if (!(REPO_KEYS as readonly string[]).includes(key)) throw new UsageError(`--ref ${spec}: unknown repository ${key} (known: ${REPO_KEYS.join(', ')})`);
    if (Object.hasOwn(revs, key)) throw new UsageError(`--ref ${spec}: ${key} is given more than once`);
    revs[key] = rev;
  }
  if (values.work === undefined || values.work === '') throw new UsageError('missing --work <dir>');
  return { revs, work: resolve(values.work), json: values.json ?? false };
}

// ------------------------------------------------------------------------------------------------
// A commit's files

/** The paths, ADR numbers and file names a citation is resolved against. */
export interface Paths {
  has(path: string): boolean;
  /** The first path (in path order) of `docs/decisions/<n>-…` but `…native-runtime-providers…`. */
  adr(n: string): string | undefined;
  /** The `.md` paths with this file name. */
  named(name: string): readonly string[];
}

/** The files (blobs) of one commit, with their sizes, read with `git ls-tree -r -l`. */
export class Tree implements Paths {
  private readonly adrs = new Map<string, string>();
  private readonly names = new Map<string, string[]>();
  private readonly texts = new Map<string, Promise<string | undefined>>();

  constructor(readonly repo: GitRepo, readonly sha: string, readonly sizes: ReadonlyMap<string, number>) {
    for (const p of [...sizes.keys()].sort(byCode)) {
      const m = /^docs\/decisions\/(\p{Nd}{4})-/u.exec(p);
      if (m && !p.includes('native-runtime-providers') && !this.adrs.has(m[1])) this.adrs.set(m[1], p);
      if (p.endsWith('.md')) {
        const name = posix.basename(p);
        this.names.set(name, [...(this.names.get(name) ?? []), p]);
      }
    }
  }

  static async read(repo: GitRepo, sha: string): Promise<Tree> {
    const sizes = new Map<string, number>();
    for (const rec of (await repo.run(['ls-tree', '-r', '-l', '-z', '--full-tree', '--end-of-options', sha])).split('\0')) {
      if (rec === '') continue;
      const tab = rec.indexOf('\t');
      const [, type, , size] = rec.slice(0, tab).split(/ +/);
      if (type === 'blob') sizes.set(rec.slice(tab + 1), size === '-' ? 0 : Number(size));
    }
    return new Tree(repo, sha, sizes);
  }

  has(path: string): boolean {
    return this.sizes.has(path);
  }

  adr(n: string): string | undefined {
    return this.adrs.get(n);
  }

  named(name: string): readonly string[] {
    return this.names.get(name) ?? [];
  }

  /** The file's text, or undefined when it is not a file of the commit. */
  text(path: string): Promise<string | undefined> {
    let t = this.texts.get(path);
    if (!t) {
      t = this.has(path) ? this.repo.readFile(this.sha, path) : Promise.resolve(undefined);
      this.texts.set(path, t);
    }
    return t;
  }
}

/** Code-point order, as Python sorts strings. */
function byCode(a: string, b: string): number {
  const x = [...a], y = [...b];
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

/** A koine document's original path: an archived file by its path outside `archive/`. */
export const original = (path: string) => (path.startsWith('archive/') ? path.slice('archive/'.length) : path);

// ------------------------------------------------------------------------------------------------
// Citation forms

const LINK = /\]\(([^)\s]+)\)/g;
const TICK = /`([A-Za-z0-9_./-]+\.md)(?::\p{Nd}+(?:[–-]\p{Nd}+)?)?`/gu;
const ADR = /ADR-(\p{Nd}{4})/gu;
/** `<repository>@<commit>:<path>` after no letter, number or `_` (Python's `\b`). */
const AT_COMMIT = /(?<![\p{L}\p{N}_])(krepi|kalyx|kosmo|kyto)@([0-9a-f]{7,40}):([A-Za-z0-9_./-]*[A-Za-z0-9_-])/gu;
/** A GitHub blob link into one of the four repositories: repository, revision, path. */
const BLOB = /https:\/\/github\.com\/casxi-lab\/(krepi|kalyx|kosmo|kyto)\/blob\/([^/\s)]+)\/([A-Za-z0-9_./-]*[A-Za-z0-9_-])/gu;
/** A backticked `.md` path with a `/` (an implementation repository's file in its project's records). */
const REPO_TICK = /`([A-Za-z0-9_.-]+\/[A-Za-z0-9_./-]*\.md)(?::\p{Nd}+(?:[–-]\p{Nd}+)?)?`/gu;
/** A backticked path ending `contract.md` (reading B of contract pointers). */
const CONTRACT_TICK = /`([A-Za-z0-9_./-]*contract\.md)`/g;
const FENCE = /^\s*(```|~~~)/u;

/** Python's `posixpath.normpath(posixpath.join(dir, target))`. */
function joinPath(dir: string, target: string): string {
  if (target.startsWith('/')) return target;
  const p = posix.normalize(dir === '' || dir === '.' ? target : `${dir}/${target}`);
  return p.length > 1 ? p.replace(/\/+$/, '') : p;
}

/**
 * The koine files `text` cites (the `text` form): inline links resolved from `dir`, backticked
 * `.md` paths (a bare file name when exactly one `.md` file has it) and `ADR-NNNN`, each a file of
 * `paths`.
 */
export function koineRefs(text: string, dir: string, paths: Paths): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(LINK)) {
    const t = m[1];
    if (/^[a-z]+:/.test(t) || t.startsWith('#')) continue;
    const p = joinPath(dir, t.split('#')[0]);
    if (paths.has(p)) out.add(p);
  }
  for (const m of text.matchAll(TICK)) {
    const t = m[1];
    if (paths.has(t)) out.add(t);
    else if (!t.includes('/') && paths.named(t).length === 1) out.add(paths.named(t)[0]);
  }
  for (const m of text.matchAll(ADR)) {
    const p = paths.adr(m[1]);
    if (p !== undefined) out.add(p);
  }
  return out;
}

/** The text without fenced code blocks (the fence lines included). */
export function stripFences(text: string): string {
  const out: string[] = [];
  let fence = false;
  for (const line of text.split('\n')) {
    if (FENCE.test(line)) {
      fence = !fence;
      continue;
    }
    if (!fence) out.push(line);
  }
  return out.join('\n');
}

/** The implementation repositories' files `text` cites (the `commit` form), `<repo>@<commit>:<path>` first. */
export function repoRefs(text: string): { repo: string; commit: string; path: string }[] {
  return [...text.matchAll(AT_COMMIT), ...text.matchAll(BLOB)].map(m => ({ repo: m[1], commit: m[2], path: m[3] }));
}

/** The backticked `.md` paths with a `/` in `body` outside code blocks (the `backtick` form, before the koine check). */
export function backtickRefs(body: string): string[] {
  return [...stripFences(body).matchAll(REPO_TICK)].map(m => m[1]);
}

// ------------------------------------------------------------------------------------------------
// Tasks

const RECORD = /^progress\/history\/(krepi|kalyx|kosmo|kyto|koine)\/\p{Nd}{4}-\p{Nd}{2}-\p{Nd}{2}-.*\.md$/u;
const TASK_ID = /^(krepi|kalyx|kosmo|kyto|koine)\/[^/]+\//;

/** A record's front matter, as the extractor parses it (lib/frontmatter.ts). */
function front(text: string): { data: Record<string, unknown>; body: string } {
  const fm = splitFrontMatter(text);
  return { data: fm.data ?? {}, body: fm.body };
}

const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** The history records of the five projects at a commit with a `task`, by task: path and kind, in path order. */
export async function taskRecords(tree: Tree): Promise<Map<EntityId, { path: string; kind: string }[]>> {
  const out = new Map<EntityId, { path: string; kind: string }[]>();
  for (const path of [...tree.sizes.keys()].filter(p => RECORD.test(p)).sort(byCode)) {
    const { data } = front((await tree.text(path)) ?? '');
    const task = str(data.task);
    if (!task) continue;
    out.set(task, [...(out.get(task) ?? []), { path, kind: str(data.kind) ?? '' }]);
  }
  return out;
}

/** A task to replay: its id, its start record (the first by path) and its records' paths at C. */
export interface Candidate {
  task: EntityId;
  start: string;
  records: string[];
}

/** The tasks with both a start and a close record, by task id. */
export function closedTasks(records: ReadonlyMap<EntityId, readonly { path: string; kind: string }[]>): Candidate[] {
  return [...records.keys()].sort(byCode).flatMap(task => {
    const rs = records.get(task)!;
    const kinds = new Set(rs.map(r => r.kind));
    if (!kinds.has('start') || !kinds.has('close')) return [];
    const start = rs.filter(r => r.kind === 'start').map(r => r.path).sort(byCode)[0];
    return [{ task, start, records: rs.map(r => r.path) }];
  });
}

/** The routine documents of a task at S. */
export function routineFiles(tree: Tree, task: EntityId): string[] {
  const [project, version] = task.split('/');
  const fixed = new Set([...ROUTINE_FILES, `plans/${project}.md`, `plans/${project}-${version}.md`, `progress/projects/${project}-${version}.md`]);
  return [...tree.sizes.keys()].filter(p => fixed.has(p) || ROUTINE_DIRS.some(d => p.startsWith(d))).sort(byCode);
}

// ------------------------------------------------------------------------------------------------
// Pairs

/** One document a start record cites, before its status: koine's by the path at C (`at`). */
interface Cited {
  repo: string;
  path: string;
  form: CitationForm;
  at?: string;
  commit?: string;
}

/** Every document the start record `text` at `start` (of `task`) cites, read at C, each once. */
export function citations(text: string, start: string, task: EntityId, treeC: Paths): Cited[] {
  const cited = new Map<string, Cited>();
  const add = (c: Cited) => {
    const k = `${c.repo}\0${c.path}`;
    if (!cited.has(k)) cited.set(k, c);
  };
  for (const p of [...koineRefs(text, posix.dirname(start), treeC)].sort(byCode)) add({ repo: BUILD, path: original(p), form: 'text', at: p });
  const { data, body } = front(text);
  for (const entry of strings(data.context)) {
    let path = entry.split('#')[0];
    if (path.startsWith('./')) path = path.slice(2);
    if (path.split('/')[0].includes('@')) continue;
    const at = treeC.has(path) ? path : treeC.has(`archive/${path}`) ? `archive/${path}` : undefined;
    if (at !== undefined) add({ repo: BUILD, path: original(at), form: 'context', at });
  }
  for (const r of repoRefs(text)) add({ repo: r.repo, path: r.path, form: 'commit', commit: r.commit });
  const project = task.split('/')[0];
  if (IMPLEMENTATION.has(project)) {
    const re = new RegExp(`^${project}@([0-9a-f]{7,40})$`);
    const commit = strings(data.baseline).map(b => re.exec(b.trim())?.[1]).find(c => c !== undefined);
    for (const t of backtickRefs(body)) {
      if (treeC.has(t) || treeC.has(`archive/${t}`)) continue;
      add({ repo: project, path: t, form: 'backtick', ...(commit !== undefined ? { commit } : {}) });
    }
  }
  const rank = (r: string) => (r === BUILD ? '' : r);
  return [...cited.values()].sort((a, b) => byCode(rank(a.repo), rank(b.repo)) || byCode(a.path, b.path));
}

/** The implementation repositories at their pinned heads: whether a cited file existed before the start. */
export class RepoReader {
  private readonly repos = new Map<string, GitRepo | undefined>();
  private readonly reach = new Map<string, Promise<boolean>>();
  private readonly files = new Map<string, Promise<boolean>>();

  constructor(private readonly heads: ReadonlyMap<string, string>, private readonly env: Env) {}

  private repo(key: string): GitRepo | undefined {
    if (!this.repos.has(key)) {
      const dir = repoDir(key, this.env as NodeJS.ProcessEnv);
      this.repos.set(key, this.heads.has(key) && isRepo(dir) ? new GitRepo(dir, key) : undefined);
    }
    return this.repos.get(key);
  }

  /** `unreadable` without a commit or a reachable one; else `counted` when the path is there, `own` when not. */
  async status(key: string, commit: string | undefined, path: string): Promise<PairStatus> {
    const repo = this.repo(key);
    const head = this.heads.get(key);
    if (!repo || head === undefined || commit === undefined) return 'unreadable';
    const rk = `${key}\0${commit}`;
    let r = this.reach.get(rk);
    if (!r) {
      r = repo.resolveRef(commit).then(async sha => sha !== undefined && (await repo.tryRun(['merge-base', '--is-ancestor', commit, head])) !== undefined);
      this.reach.set(rk, r);
    }
    if (!(await r)) return 'unreadable';
    const fk = `${rk}\0${path}`;
    let f = this.files.get(fk);
    if (!f) {
      f = path.includes('\n') ? Promise.resolve(false) : repo.readObject(`${commit}:${path}`).then(o => o !== undefined);
      this.files.set(fk, f);
    }
    return (await f) ? 'counted' : 'own';
  }

  close(): void {
    for (const r of this.repos.values()) r?.close();
  }
}

/** The pairs of one task, with their status (their coverage comes from `judge`). */
export async function taskPairs(
  c: Candidate, text: string, treeC: Paths, treeS: Paths, routine: ReadonlySet<string>, repos: RepoReader,
): Promise<ReplayPair[]> {
  const own = new Set(c.records);
  const out: ReplayPair[] = [];
  for (const x of citations(text, c.start, c.task, treeC)) {
    let status: PairStatus;
    if (x.repo === BUILD) {
      const atS = treeS.has(x.path) ? x.path : treeS.has(`archive/${x.path}`) ? `archive/${x.path}` : undefined;
      status = own.has(x.at!) || atS === undefined ? 'own' : routine.has(atS) ? 'routine' : 'counted';
    } else {
      status = await repos.status(x.repo, x.commit, x.path);
    }
    out.push({ task: c.task, repo: x.repo, path: x.path, form: x.form, ...(x.commit !== undefined ? { commit: x.commit } : {}), status });
  }
  return out;
}

/**
 * Set the coverage of the counted pairs of one task from its slice at S (`paths`: S's files, for
 * the citations in the segments' text). See shared/replay.ts (Coverage, ReplayPair.coveredB).
 */
export function judge(pairs: ReplayPair[], s: Slice, paths: Paths): void {
  const key = (repo: string, path: string) => `${repo}\0${path}`;
  const segment = new Map<string, SegmentKind>();
  const named = new Set<string>(), unfenced = new Set<string>(), ticks = new Set<string>();
  const namedBy = new Map<string, Set<SegmentKind>>();
  for (const g of s.segments) {
    if (g.cut === 'dropped') continue;
    const k = key(g.repo, original(g.path));
    if (!segment.has(k)) segment.set(k, g.kind);
    const plain = stripFences(g.text);
    if (g.repo === BUILD) {
      const dir = posix.dirname(g.path);
      for (const p of koineRefs(g.text, dir, paths)) {
        const pk = key(BUILD, original(p));
        named.add(pk);
        namedBy.set(pk, (namedBy.get(pk) ?? new Set()).add(g.kind));
      }
      for (const p of koineRefs(plain, dir, paths)) unfenced.add(key(BUILD, original(p)));
    }
    for (const r of repoRefs(g.text)) named.add(key(r.repo, r.path));
    for (const r of repoRefs(plain)) unfenced.add(key(r.repo, r.path));
    for (const m of plain.matchAll(CONTRACT_TICK)) ticks.add(m[1]);
  }
  const pointer = new Map<string, PointerKind>();
  for (const p of s.pointers) {
    const k = p.kind === 'adr' || p.kind === 'architecture' || p.kind === 'research' ? key(BUILD, original(p.path))
      : p.kind === 'contract' || p.kind === 'component' ? key(p.repo, p.path) : undefined;
    if (k !== undefined && !pointer.has(k)) pointer.set(k, p.kind);
  }
  for (const pair of pairs) {
    if (pair.status !== 'counted') continue;
    const k = key(pair.repo, pair.path);
    let coverage: Coverage;
    let kind: SegmentKind | PointerKind | undefined;
    if (segment.has(k)) [coverage, kind] = ['segment', segment.get(k)];
    else if (pointer.has(k)) [coverage, kind] = ['pointer', pointer.get(k)];
    else coverage = named.has(k) ? 'named' : 'uncovered';
    pair.coverage = coverage;
    if (kind !== undefined) pair.kind = kind;
    pair.coveredB = coverage === 'segment' || (coverage === 'pointer'
      && (unfenced.has(k) || (kind === 'contract' && [...ticks].some(t => pair.path === t || pair.path.endsWith(`/${t}`)))));
    if (pair.repo === BUILD) pair.namedBy = [...(namedBy.get(k) ?? [])].sort(byCode);
  }
}

// ------------------------------------------------------------------------------------------------
// Bundles

/** The tsx command line runner, to run the extractor as `npm run sync` does. */
const TSX_CLI = createRequire(import.meta.url).resolve('tsx/cli');

/** What a bundle directory's `sync.json` holds once its bundle is written: the commits it read. */
interface BundleStamp {
  s: string;
  repos: { key: string; head: string }[];
}

/**
 * The bundle of koine at `s` with the other repositories at `pins`, under `work`: reused when its
 * `sync.json` says it was made with the same commits, else made by the extractor (its output in
 * `sync.log`). Returns the data directory, or why it could not be made.
 */
export async function bundleAt(work: string, s: string, pins: readonly ReplayRepo[], env: Env): Promise<{ data: string; reused: boolean } | { error: string }> {
  const stamp: BundleStamp = { s, repos: pins.map(p => ({ key: p.key, head: p.head })) };
  const id = createHash('sha256').update(pins.map(p => `${p.key}=${p.head}`).join('\n')).digest('hex').slice(0, 12);
  const dir = join(work, 'bundles', `${s}-${id}`);
  const data = join(dir, 'data');
  const stampFile = join(dir, 'sync.json');
  try {
    if (JSON.stringify(JSON.parse(readFileSync(stampFile, 'utf8'))) === JSON.stringify(stamp)) return { data, reused: true };
  } catch { /* missing or unreadable: make it */ }
  mkdirSync(dir, { recursive: true });
  const log = openSync(join(dir, 'sync.log'), 'w');
  const args = [TSX_CLI, EXTRACTOR, '--ref', `${BUILD}=${s}`, ...pins.flatMap(p => ['--ref', `${p.key}=${p.head}`]), '--out', data];
  const code = await new Promise<number | null>(done => {
    const child = spawn(process.execPath, args, { cwd: ROOT, env: { ...env, ATLAS_CACHE: join(work, 'cache') }, stdio: ['ignore', log, log] });
    child.on('error', () => done(null));
    child.on('close', c => done(c));
  });
  closeSync(log);
  if (code !== 0) return { error: `the extractor exited ${code ?? 'without starting'} at ${BUILD}@${s} (log: ${join(dir, 'sync.log')})` };
  writeFileSync(stampFile, `${JSON.stringify(stamp, null, 1)}\n`);
  return { data, reused: false };
}

// ------------------------------------------------------------------------------------------------
// Figures

const zeroPairs = (): PairCounts => ({ counted: 0, own: 0, routine: 0, unreadable: 0 });
const zeroCoverage = (): CoverageCounts => ({ segment: 0, pointer: 0, named: 0, uncovered: 0 });
const isCovered = (p: ReplayPair) => p.coverage === 'segment' || p.coverage === 'pointer';

export function share(covered: number, counted: number): Share {
  return { covered, counted, percent: counted > 0 ? Math.round((covered * 10_000) / counted) / 100 : null };
}

/** Median (the mean of the middle two for an even count) and maximum. */
export function spread(values: readonly number[]): Spread {
  if (values.length === 0) return { median: null, max: null };
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return { median: v.length % 2 === 1 ? v[mid] : (v[mid - 1] + v[mid]) / 2, max: v[v.length - 1] };
}

/** The figures of a set of tasks (and their pairs). */
export function stats(project: ReplayProject | 'total', tasks: readonly ReplayTask[], excluded: number, pairs: readonly ReplayPair[]): ReplayStats {
  const ids = new Set(tasks.map(t => t.task));
  const mine = pairs.filter(p => ids.has(p.task));
  const counts = zeroPairs(), coverage = zeroCoverage();
  for (const p of mine) {
    counts[p.status]++;
    if (p.coverage) coverage[p.coverage]++;
  }
  const counted = mine.filter(p => p.status === 'counted');
  const part = (sel: ReplayPair[]) => share(sel.filter(isCovered).length, sel.length);
  const must = spread(tasks.map(t => t.mustRead));
  const top = tasks.find(t => t.mustRead === must.max);
  return {
    project, tasks: tasks.length, excluded, pairs: counts, coverage,
    recall: part(counted), recallB: share(counted.filter(p => p.coveredB).length, counted.length),
    koine: part(counted.filter(p => p.repo === BUILD)), repos: part(counted.filter(p => p.repo !== BUILD)),
    bytes: spread(tasks.map(t => t.bytes)), keptBytes: spread(tasks.map(t => t.keptBytes)), truncated: tasks.filter(t => t.truncated).length,
    mustRead: { ...must, ...(top ? { task: top.task } : {}) },
  };
}

/** One task's line: its slice's bytes, the must-read (bytes kept plus `routineBytes`) and its pairs' counts. */
export function taskFigures(c: Candidate, added: string, s: string, sl: Slice, pairs: readonly ReplayPair[], routineBytes: number): ReplayTask {
  const counts = zeroPairs(), coverage = zeroCoverage();
  for (const p of pairs) {
    counts[p.status]++;
    if (p.coverage) coverage[p.coverage]++;
  }
  return {
    task: c.task, project: c.task.split('/')[0] as ReplayProject, start: c.start, records: c.records.length, added, s,
    bytes: sl.bytes, keptBytes: sl.keptBytes, truncated: sl.truncated, routineBytes, mustRead: sl.keptBytes + routineBytes,
    pairs: counts, coverage, coveredB: pairs.filter(p => p.coveredB).length,
  };
}

// ------------------------------------------------------------------------------------------------
// The run

/** What a run gives: the figures, or why there are none (exit code 1). */
export type Outcome = { replay: Replay } | { error: string };

/** The repositories read: koine at C and the others' pinned heads. */
export interface Heads {
  koine: GitRepo;
  c: ReplayRepo;
  pins: ReplayRepo[];
  unread: string[];
}

/** Open koine at C and resolve the other repositories' heads, or say why not. */
export async function openHeads(revs: Readonly<Record<string, string>>, env: Env): Promise<Heads | { error: string }> {
  const dir = repoDir(BUILD, env as NodeJS.ProcessEnv);
  if (!isRepo(dir)) return { error: `koine cannot be read: there is no git checkout at ${dir}` };
  const koine = new GitRepo(dir, BUILD);
  const head = async (repo: GitRepo, key: string): Promise<ReplayRepo | { error: string } | undefined> => {
    const rev = revs[key];
    if (rev !== undefined) {
      const sha = await repo.resolveRef(rev);
      return sha ? { key, head: sha } : { error: `${key}: ${JSON.stringify(rev)} does not resolve to a commit` };
    }
    const h = await repo.resolveHead();
    return h ? { key, head: h.sha } : undefined;
  };
  const c = await head(koine, BUILD);
  if (!c || 'error' in c) {
    koine.close();
    return { error: c ? `koine cannot be read: ${c.error}` : 'koine cannot be read: neither origin/main nor main resolves' };
  }
  const pins: ReplayRepo[] = [];
  const unread: string[] = [];
  for (const key of REPO_KEYS.filter(k => k !== BUILD)) {
    const d = repoDir(key, env as NodeJS.ProcessEnv);
    if (!isRepo(d)) {
      if (revs[key] !== undefined) {
        koine.close();
        return { error: `${key}: there is no git checkout at ${d} to read ${JSON.stringify(revs[key])} in` };
      }
      unread.push(key);
      continue;
    }
    const repo = new GitRepo(d, key);
    const h = await head(repo, key);
    repo.close();
    if (h && 'error' in h) {
      koine.close();
      return { error: h.error };
    }
    if (h) pins.push(h);
    else unread.push(key);
  }
  return { koine, c, pins, unread };
}

/**
 * Replay `candidates` (tasks of the records at C) with the bundles under `work`. `progress` gets
 * one line per bundle.
 */
export async function measure(heads: Heads, treeC: Tree, candidates: readonly Candidate[], work: string, env: Env, progress: (line: string) => void): Promise<Outcome> {
  const { koine, pins } = heads;
  const repos = new RepoReader(new Map(pins.filter(p => IMPLEMENTATION.has(p.key)).map(p => [p.key, p.head])), env);
  try {
    const tasks: ReplayTask[] = [];
    const excluded: ReplayExcluded[] = [];
    const pairs: ReplayPair[] = [];
    const project = (t: EntityId) => t.split('/')[0] as ReplayProject;
    // A and S of each candidate, grouped by S in task order.
    const byS = new Map<string, { c: Candidate; added: string }[]>();
    for (const c of candidates) {
      const base = { task: c.task, project: project(c.task), start: c.start };
      if (!TASK_ID.test(c.task)) {
        excluded.push({ ...base, reason: 'the task id is not of krepi, kalyx, kosmo, kyto or koine' });
        continue;
      }
      const added = (await koine.run(['log', '--diff-filter=A', '--format=%H', heads.c.head, '--', c.start])).split('\n').filter(l => l !== '').at(-1);
      if (added === undefined) {
        excluded.push({ ...base, reason: 'no commit of the history adds the start record' });
        continue;
      }
      const s = await koine.resolveRef(`${added}^`);
      if (s === undefined) {
        excluded.push({ ...base, added, reason: 'the commit that adds the start record has no parent' });
        continue;
      }
      byS.set(s, [...(byS.get(s) ?? []), { c, added }]);
    }
    let n = 0;
    for (const [s, group] of byS) {
      n++;
      const started = performance.now();
      const b = await bundleAt(work, s, pins, env);
      if ('error' in b) return { error: b.error };
      progress(`bundle ${n}/${byS.size} ${s.slice(0, 8)} ${b.reused ? 'reused' : `made in ${((performance.now() - started) / 1000).toFixed(1)} s`}`);
      const treeS = await Tree.read(koine, s);
      for (const { c, added } of group) {
        const run = await slice([c.task, '--json', '--data', b.data], env);
        if (run.code === 1) {
          excluded.push({ task: c.task, project: project(c.task), start: c.start, added, s, reason: run.stderr.trim() });
          continue;
        }
        if (run.code !== 0) return { error: `the slice command found no bundle at ${BUILD}@${s}: ${run.stderr.trim()}` };
        const sl = JSON.parse(run.stdout) as Slice;
        const routine = routineFiles(treeS, c.task);
        const mine = await taskPairs(c, (await treeC.text(c.start)) ?? '', treeC, treeS, new Set(routine), repos);
        judge(mine, sl, treeS);
        pairs.push(...mine);
        tasks.push(taskFigures(c, added, s, sl, mine, routine.reduce((sum, p) => sum + treeS.sizes.get(p)!, 0)));
      }
    }
    const order = (a: { task: string }, b: { task: string }) => byCode(a.task, b.task);
    tasks.sort(order);
    excluded.sort(order);
    const rank = new Map(tasks.map((t, i) => [t.task, i]));
    pairs.sort((a, b) => rank.get(a.task)! - rank.get(b.task)!);
    const projects = PROJECTS.map(p => stats(p, tasks.filter(t => t.project === p), excluded.filter(e => e.project === p).length, pairs));
    const total = stats('total', tasks, excluded.length, pairs);
    const krepi = projects[0].mustRead;
    return {
      replay: {
        repos: [heads.c, ...pins], unread: heads.unread, projects, total,
        summary: { recall: total.recall, krepiMustRead: { max: krepi.max, ...(krepi.task ? { task: krepi.task } : {}) } },
        tasks, excluded, pairs,
      },
    };
  } finally {
    repos.close();
  }
}

// ------------------------------------------------------------------------------------------------
// Text output

const pct = (s: Share) => `${s.percent === null ? '-' : `${s.percent.toFixed(2)}%`} (${s.covered}/${s.counted})`;
const num = (v: number | null) => (v === null ? '-' : String(v));
const pairText = (c: PairCounts) => `pairs counted ${c.counted}, own ${c.own}, routine ${c.routine}, unreadable ${c.unreadable}`;

function statsLine(s: ReplayStats): string {
  const c = s.coverage;
  return [
    `${s.project === 'total' ? 'total' : `project  ${s.project}`}  tasks ${s.tasks}, excluded ${s.excluded}`,
    pairText(s.pairs),
    `coverage segment ${c.segment}, pointer ${c.pointer}, named ${c.named}, uncovered ${c.uncovered}`,
    `recall A ${pct(s.recall)}, B ${pct(s.recallB)}; koine ${pct(s.koine)}, repositories ${pct(s.repos)}`,
    `bytes median ${num(s.bytes.median)}, max ${num(s.bytes.max)}, truncated ${s.truncated}`,
    `kept median ${num(s.keptBytes.median)}, max ${num(s.keptBytes.max)}`,
    `must-read median ${num(s.mustRead.median)}, max ${num(s.mustRead.max)}${s.mustRead.task ? ` (${s.mustRead.task})` : ''}`,
  ].join('  ');
}

/**
 * The text output: a line with C and the pinned commits; one line per project and one for the
 * five together; the two summary values; one line per task, then one per excluded task.
 */
export function formatText(r: Replay): string {
  const [c, ...pins] = r.repos;
  const out = [`replay  ${c.key}@${c.head}  pinned ${pins.map(p => `${p.key}@${p.head}`).join(' ') || '-'}${r.unread.length ? `  not read ${r.unread.join(' ')}` : ''}`];
  out.push(...r.projects.map(statsLine), statsLine(r.total));
  out.push(`summary  recall ${pct(r.summary.recall)}, the five projects, reading A`);
  out.push(`summary  krepi must-read max ${num(r.summary.krepiMustRead.max)} bytes${r.summary.krepiMustRead.task ? ` (${r.summary.krepiMustRead.task})` : ''}`);
  for (const t of r.tasks) {
    out.push([
      `task  ${t.task}  ${t.start}  added ${t.added.slice(0, 8)}  s ${t.s.slice(0, 8)}`,
      `bytes ${t.bytes}, kept ${t.keptBytes}${t.truncated ? ' (truncated)' : ''}, routine ${t.routineBytes}, must-read ${t.mustRead}`,
      pairText(t.pairs), `covered A ${t.coverage.segment + t.coverage.pointer}, B ${t.coveredB}`,
    ].join('  '));
  }
  for (const e of r.excluded) {
    out.push(`excluded  ${e.task}  ${e.start}${e.added ? `  added ${e.added.slice(0, 8)}` : ''}${e.s ? `  s ${e.s.slice(0, 8)}` : ''}  ${e.reason}`);
  }
  return `${out.join('\n')}\n`;
}

// ------------------------------------------------------------------------------------------------
// Entry point

/** What a run writes and its exit code. */
export interface ReplayRun {
  code: number;
  stdout: string;
  stderr: string;
}

/** `npm run replay` with `argv` (the arguments after the script) and `env`; `progress` gets the bundle lines. */
export async function replay(argv: readonly string[], env: Env = process.env, progress: (line: string) => void = () => {}): Promise<ReplayRun> {
  let opts: ReplayOptions;
  try {
    opts = parseReplayArgs(argv);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n${USAGE}\n` };
  }
  const heads = await openHeads(opts.revs, env);
  if ('error' in heads) return { code: 1, stdout: '', stderr: `${heads.error}\n` };
  try {
    const treeC = await Tree.read(heads.koine, heads.c.head);
    const candidates = closedTasks(await taskRecords(treeC));
    mkdirSync(opts.work, { recursive: true });
    const out = await measure(heads, treeC, candidates, opts.work, env, progress);
    if ('error' in out) return { code: 1, stdout: '', stderr: `${out.error}\n` };
    return { code: 0, stdout: opts.json ? `${JSON.stringify(out.replay, null, 2)}\n` : formatText(out.replay), stderr: '' };
  } finally {
    heads.koine.close();
  }
}

// Run only as the entry point (tests import replay and its helpers).
if (isEntryPoint(import.meta.url)) {
  const run = await replay(process.argv.slice(2), process.env, line => process.stderr.write(`${line}\n`));
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  process.exitCode = run.code;
}

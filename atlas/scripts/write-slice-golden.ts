// Writes the slice command's golden samples under tests/fixtures/slice/, which
// tests/slice/golden.test.ts compares the command with:
//
//   npm run slice:golden -- --data <bundle data dir>      (default: $ATLAS_DATA_OUT, else public/data)
//
// From a real bundle it cuts a small one into tests/fixtures/slice/data/: core.json with every
// repository and only the entities the slices of GOLDEN read (the tasks, their versions, the records
// quoted, the owner decisions and findings that are theirs, their dependencies and the versions of
// those, the latest start records, the start-record template, and the ADRs and documents of the
// pointers; for a task that names components, also those components, the sections taken of them,
// its criteria and its own records, which the slice reads the anchors from again); and the text
// shards of the documents quoted and the status pages read, in which each document keeps only the
// lines the slices quote, its headings, the lines where its 共用判据 blocks start and, of the own
// records, the lines that write an anchor of a component file; a status page (progress/projects/)
// keeps the whole of each table one of whose lines is kept, since the slice finds a task's row
// only inside its table (parse/md.ts). Every other line is emptied, so line numbers do not change.
// Then it writes each task's text and JSON slice of the cut bundle as <task id with / as ->.txt and
// .json.
//
// Slices are taken as the test takes them, with CASXI_REPOS an empty directory, so nothing is read
// through git: the contracts' sizes are unknown, and the component sections are pointers. Before anything is written, the cut bundle's slices
// are checked to be byte for byte those of the real bundle; the command exits 1 when they are not,
// and leaves tests/fixtures/slice/ as it was. The real bundle is only read. Exit code 2: a usage
// error or no bundle.

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Core, Doc, DocShard, EntityId, Task } from '../shared/model.ts';
import type { Slice } from '../shared/slice.ts';
import type { TaskRefs } from '../extractor/component-refs.ts';
import { parseMd } from '../parse/md.ts';
import { buildAtlas, isDoc, type Atlas } from '../src/data/atlas.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { dataDir, isCore, isObject, NoBundleError, readBundleFile } from '../query/main.ts';
import { componentRefs, shardLines, sharedSection, slice } from '../slice/main.ts';

/** The golden tasks: one closed task of each implementation project. */
export const GOLDEN = ['krepi/0.1/F01/T06', 'kalyx/0.2/V01/T00', 'kosmo/0.1/F00/T03', 'kyto/0.1/M00/T00'] as const;

/** The directory of the cut bundle (data/) and the golden files. */
export const FIXTURE = fileURLToPath(new URL('../tests/fixtures/slice/', import.meta.url));

/** The golden file of a task's slice: its text or JSON output. */
export const goldenFile = (task: string, ext: 'txt' | 'json') => join(FIXTURE, `${task.replaceAll('/', '-')}.${ext}`);

/** The environment golden slices are taken in: an empty repository directory. */
export const goldenEnv = (emptyRepos: string) => ({ CASXI_REPOS: emptyRepos });

/** A task's text and JSON slice of the bundle in `dir`; throws with the command's message unless it exits 0. */
async function outputs(task: string, dir: string, env: Record<string, string>): Promise<{ text: string; json: string }> {
  const json = await slice([task, '--data', dir, '--json'], env);
  const text = await slice([task, '--data', dir], env);
  for (const r of [json, text]) if (r.code !== 0) throw new Error(`slice ${task} exited ${r.code}: ${r.stderr.trim()}`);
  return { text: text.stdout, json: json.stdout };
}

/** What the slices read: entities, and per document the lines kept. */
class Reads {
  readonly entities = new Set<EntityId>();
  /** Documents whose text the slices read, by id: the lines kept and whether it is a plan whose
   *  共用判据 block starts are kept. */
  readonly docs = new Map<EntityId, { keep: Set<number>; plan: boolean }>();

  constructor(private readonly atlas: Atlas) {}

  private text(doc: Doc) {
    let d = this.docs.get(doc.id);
    if (!d) {
      d = { keep: new Set(doc.headings.map(h => h.line)), plan: false };
      this.docs.set(doc.id, d);
    }
    this.entities.add(doc.id);
    return d;
  }

  private version(id: EntityId | undefined) {
    const v = this.atlas.getAs(id, 'version');
    if (!v) return;
    this.entities.add(v.id);
    const page = v.statusPage ? this.atlas.docs.get(v.statusPage) : undefined;
    if (page) this.text(page);           // its rows are searched even when the task has none
  }

  /** Everything one slice of `task` reads; `refs`: what its row and own records name (componentRefs). */
  add(task: Task, s: Slice, refs: TaskRefs) {
    this.entities.add(task.id);
    this.version(task.version);
    for (const id of task.deps) {
      const dep = this.atlas.getAs(id, 'task');
      if (!dep) continue;
      this.entities.add(dep.id);
      this.version(dep.version);
    }
    const start = task.records.filter(id => this.atlas.getAs(id, 'record')?.recordKind === 'start').at(-1);
    if (start) this.entities.add(start);
    const template = this.atlas.fileAt('templates/task-start.md')?.doc;
    if (template) this.entities.add(template.id);
    // The components it names, read again from its criteria and own records (the lines with an anchor kept).
    if (task.components?.length) {
      for (const c of task.components) this.entities.add(c.component);
      for (const id of task.criteria) if (this.atlas.get(id)) this.entities.add(id);
      for (const id of task.records) {
        const r = this.atlas.getAs(id, 'record');
        if (!r || r.task !== task.id || !isDoc(r)) continue;
        const d = this.text(r);
        for (const a of refs.anchors) if (a.record === r.id && a.line !== undefined) d.keep.add(a.line);
      }
    }
    for (const seg of s.segments) {
      if (seg.kind === 'component') {
        this.entities.add(seg.id);
        continue;
      }
      if (seg.kind === 'context' && seg.read === 'git') continue;
      const doc = this.atlas.fileAt(seg.path)?.doc;
      if (!doc) throw new Error(`${task.id}: no document at ${seg.path}`);
      const d = this.text(doc);
      for (let n = seg.line; n <= seg.endLine; n++) d.keep.add(n);
      if (seg.kind === 'record' || seg.kind === 'owner-decision' || seg.kind === 'finding' || (seg.kind === 'dependency' && seg.part === 'record')) {
        this.entities.add(seg.id);
      }
      if (seg.kind === 'task-row' || seg.kind === 'shared-criteria') d.plan = true;
    }
    // The pointers' titles and sizes come from their entities.
    for (const p of s.pointers) {
      if (p.kind === 'component') this.entities.add(p.id);
      if (p.repo !== 'casxi-build') continue;
      const e = p.kind === 'context' ? this.atlas.fileAt(p.path)?.doc : this.atlas.get(p.id);
      if (e) this.entities.add(e.id);
    }
  }

  /** The cut text of a document: kept lines as written, other lines empty. */
  cut(doc: Doc, lines: string[]): string {
    const d = this.docs.get(doc.id)!;
    const keep = new Set(d.keep);
    if (d.plan) for (const b of sharedSection(doc, lines)?.starts ?? []) keep.add(b.n);
    return cutText(doc.id, lines, keep);
  }
}

/**
 * `lines` with the lines of `keep` as written and the others emptied; a status page (path under
 * progress/projects/) also keeps the whole of each table that holds a kept line.
 */
export function cutText(path: string, lines: string[], keep: ReadonlySet<number>): string {
  const all = new Set(keep);
  if (path.startsWith('progress/projects/')) {
    for (const t of parseMd(lines.join('\n')).tables()) {
      let held = false;
      for (let n = t.line; n <= t.endLine && !held; n++) held = keep.has(n);
      if (held) for (let n = t.line; n <= t.endLine; n++) all.add(n);
    }
  }
  return lines.map((l, i) => (all.has(i + 1) ? l : '')).join('\n');
}

const isShard = (v: unknown): v is DocShard => isObject(v) && Object.values(v).every(t => typeof t === 'string');

/** Cut the bundle in `dir` to what the golden slices read; returns the cut core and shards. */
async function cutBundle(dir: string, env: Record<string, string>): Promise<{ core: Core; shards: Map<string, DocShard> }> {
  const core = await readBundleFile(dir, 'core.json', isCore, 'an object with the lists repos, entities, edges and diagnostics');
  const atlas = buildAtlas(core);
  const reads = new Reads(atlas);
  const linesOf = shardLines(dir);
  for (const id of GOLDEN) {
    const task = atlas.getAs(id, 'task');
    if (!task) throw new NoBundleError(`no bundle in ${dir}: ${id} is not a task of it`);
    reads.add(task, JSON.parse((await outputs(id, dir, env)).json) as Slice, await componentRefs(atlas, task, linesOf));
  }
  const shards = new Map<string, DocShard>();
  const source = new Map<string, Promise<DocShard>>();
  for (const id of [...reads.docs.keys()].sort()) {
    const doc = atlas.docs.get(id);
    if (!doc || !isDoc(doc)) throw new Error(`${id} is not a document of the bundle`);
    let shard = source.get(doc.contentShard);
    if (!shard) {
      shard = readBundleFile(dir, `docs/${doc.contentShard}.json`, isShard, 'an object of texts');
      source.set(doc.contentShard, shard);
    }
    const text = (await shard)[doc.id];
    if (text === undefined) throw new NoBundleError(`no bundle in ${dir}: docs/${doc.contentShard}.json has no text for ${doc.id}`);
    const out = shards.get(doc.contentShard) ?? {};
    out[doc.id] = reads.cut(doc, text.split('\n'));
    shards.set(doc.contentShard, out);
  }
  const entities = core.entities.filter(e => reads.entities.has(e.id));
  return { core: { schema: core.schema, generatedAt: core.generatedAt, repos: core.repos, entities, edges: [], diagnostics: [] }, shards };
}

/** JSON as a bundle has it, but one repository, entity or document text per line (for diffs). */
const lines = (items: string[]) => (items.length > 0 ? `\n${items.join(',\n')}\n` : '');
const coreJson = (c: Core) => `{"schema":${c.schema},"generatedAt":${JSON.stringify(c.generatedAt)},\n"repos":[${lines(c.repos.map(r => JSON.stringify(r)))}],\n`
  + `"entities":[${lines(c.entities.map(e => JSON.stringify(e)))}],\n"edges":[],"diagnostics":[]}\n`;
const shardJson = (s: DocShard) => `{${lines(Object.entries(s).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, text]) => `${JSON.stringify(id)}:${JSON.stringify(text)}`))}}\n`;

/** Write the cut bundle into `dir` (data/ below it). */
async function writeCut(dir: string, cut: { core: Core; shards: Map<string, DocShard> }) {
  await mkdir(join(dir, 'data', 'docs'), { recursive: true });
  await writeFile(join(dir, 'data', 'core.json'), coreJson(cut.core));
  for (const [name, shard] of cut.shards) await writeFile(join(dir, 'data', 'docs', `${name}.json`), shardJson(shard));
}

/** `npm run slice:golden` with `argv`; returns the exit code. */
export async function writeGolden(argv: readonly string[], env: Readonly<Record<string, string | undefined>> = process.env): Promise<number> {
  let data: string | undefined;
  try {
    const parsed = parseArgs({ args: [...argv], options: { data: { type: 'string' } }, strict: true, allowPositionals: false });
    data = parsed.values.data;
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\nusage: npm run slice:golden -- [--data <dir>]\n`);
    return 2;
  }
  const dir = dataDir(data, env);
  const scratch = await mkdtemp(join(tmpdir(), 'atlas-slice-golden-'));
  try {
    await mkdir(join(scratch, 'repos'));
    const genv = goldenEnv(join(scratch, 'repos'));
    const cut = await cutBundle(dir, genv);
    await writeCut(join(scratch, 'cut'), cut);
    const files: [string, string][] = [];
    for (const id of GOLDEN) {
      const real = await outputs(id, dir, genv);
      const mine = await outputs(id, join(scratch, 'cut', 'data'), genv);
      if (mine.json !== real.json || mine.text !== real.text) {
        process.stderr.write(`slice:golden: the cut bundle's slice of ${id} differs from the bundle's; nothing written\n`);
        return 1;
      }
      files.push([goldenFile(id, 'txt'), mine.text], [goldenFile(id, 'json'), mine.json]);
    }
    await rm(FIXTURE, { recursive: true, force: true });
    await writeCut(FIXTURE, cut);
    for (const [path, text] of files) await writeFile(path, text);
    process.stdout.write(`slice:golden: ${GOLDEN.length} slices of ${dir} (${cut.core.entities.length} entities, ${[...cut.shards.values()].reduce((n, s) => n + Object.keys(s).length, 0)} documents) written to ${FIXTURE}\n`);
    return 0;
  } catch (e) {
    if (!(e instanceof NoBundleError)) throw e;
    process.stderr.write(`${e.message}\n`);
    return 2;
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (isEntryPoint(import.meta.url)) process.exitCode = await writeGolden(process.argv.slice(2));

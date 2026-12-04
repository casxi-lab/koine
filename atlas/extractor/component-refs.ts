// Which components (Component, sources/contracts.ts) a task names: Task.components, and the info
// diagnostics component-ref-unresolved and task-component-none. Pure; join.ts calls it per task.
//
// Sources, in this order: the task row's 交付物 and D1…Dn (Task.deliverable, Criterion.text; 不含
// is work handed elsewhere and is not read); then each of the task's own records (HistoryRecord.task
// is the task, whatever its kind) in the order of Task.records: the record's `artifacts`, its text
// (front matter masked, fenced code blocks skipped), its `context` key.
//
// Forms (ComponentRef.form):
// - 'at': `<repo>@<commit>:<path>` with <repo> one of krepi, kalyx, kosmo, kyto (the commit may be
//   backticked); 'url': a GitHub `blob` or `tree` link into one of them;
// - 'path': a backticked path with at least one `/` (no space, no `@`), read in the repository of the
//   task's project in its row and in the repository of the record's directory
//   (`progress/history/<project>/`) in a record; a koine record has none. A path the record quotes
//   from another repository (a frozen tree) is read as the record's repository's all the same;
// - 'artifact', 'context': the entries of those keys that name one of the four repositories;
// - 'name', the row only: `<name> 组件` or `` `<name>` 组件`` where <name> is, in any case, a
//   component name of the task's repository other than `architecture`, or `` `<dir>` 组件`` with a
//   directory path.
//
// A path (its `#anchor`, a leading `./` and trailing `/` dropped) resolves at the head read when it
// is a component file, a component directory or a path inside one; else, read as the end of a path,
// when exactly one component file or directory ends with `/<path>`. A file name without a
// directory is no reference. Where the commit is written ('at', 'url', a pinned artifact), the head
// is read all the same. Within a cell or a line, references count in the order they are written.
//
// A path that does not resolve is reported when its file name, after a directory, is one of the
// four or it is `docs/architecture.md`, and for a backticked `<dir>` 组件 (not a `.md` file):
// component-ref-unresolved, one per place, at the task row or at the record's line. A task of
// krepi, kalyx, kosmo or kyto that names none is task-component-none, at its row. Both are info:
// records are history (a file moved since, a path of another repository), and a component a
// PLANNED task is to create does not exist yet. References into a repository the extractor did not
// read, and the tasks of such a repository, are left out of both.
//
// The references written with `#anchor` that name a component file (TaskRefs.anchors) are what the
// slice command takes sections by (slice/main.ts, the `component` segments); the join does not
// use them. The anchor is read as GitHub writes it (percent-escapes decoded) without the characters
// at its end that no GitHub anchor has (sectionAnchor: `#scope,` and `#scope。` name `scope`).

import type { Artifact, Component, ComponentRef, ContextEntry, Criterion, EntityId, SourceRef, Task, TaskComponent } from '../shared/model.ts';
import { frontMatterSpan } from '../parse/frontmatter.ts';
import { normalizeFragment } from '../parse/slug.ts';
import { CONTRACT_FILES, CONTRACT_REPOS } from './sources/contracts.ts';

const REPOS: ReadonlySet<string> = new Set(CONTRACT_REPOS);

const PATH = String.raw`[0-9A-Za-z_][0-9A-Za-z_./-]*`;
const AT = new RegExp(String.raw`(?<![0-9A-Za-z_.-])(krepi|kalyx|kosmo|kyto)@\x60?[0-9a-f]{7,40}\x60?:(${PATH})(#[^\s\x60)\]]*)?`, 'g');
const URL_REF = new RegExp(String.raw`https://github\.com/[0-9A-Za-z_.-]+/(krepi|kalyx|kosmo|kyto)/(?:blob|tree)/[^/\s)]+/(${PATH})(#[^\s)\]]*)?`, 'g');
const CODE = /`([^`\n]+)`/g;
const CODE_PATH = new RegExp(String.raw`^${PATH}(?:#\S*)?$`);
const NAME = /(`?)([0-9A-Za-z_./-]+)\1[ \t]*组件/g;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

/** Where the components of the repositories read are: files, directories and names. */
export interface ComponentIndex {
  /** Repositories read (references into others are left out). */
  read: ReadonlySet<string>;
  /** `<repo>\0<path>` of each component file → component. */
  files: Map<string, EntityId>;
  /** `<repo>\0<dir>` of each component directory (not `architecture`) → component. */
  dirs: Map<string, EntityId>;
  /** Per repository, the component files and directories, for the suffix rule. */
  paths: Map<string, [path: string, id: EntityId][]>;
  /** Per repository, lower-case name → component (`architecture` left out). */
  names: Map<string, Map<string, EntityId>>;
}

/** Index the components (Component entities) of the repositories `read`. */
export function componentIndex(components: readonly Pick<Component, 'id' | 'repo' | 'name' | 'path' | 'documents'>[], read: Iterable<string>): ComponentIndex {
  const index: ComponentIndex = { read: new Set(read), files: new Map(), dirs: new Map(), paths: new Map(), names: new Map() };
  for (const c of components) {
    const paths = index.paths.get(c.repo) ?? index.paths.set(c.repo, []).get(c.repo)!;
    for (const f of c.documents) {
      index.files.set(`${c.repo}\u0000${f.path}`, c.id);
      paths.push([f.path, c.id]);
    }
    const repoLevel = c.documents.some(f => f.doc === 'architecture');
    if (!repoLevel) {
      index.dirs.set(`${c.repo}\u0000${c.path}`, c.id);
      paths.push([c.path, c.id]);
      const names = index.names.get(c.repo) ?? index.names.set(c.repo, new Map()).get(c.repo)!;
      if (!names.has(c.name.toLowerCase())) names.set(c.name.toLowerCase(), c.id);
    }
  }
  return index;
}

/** The path a reference names: without its `#anchor`, a leading `./` and trailing slashes. */
export function refPath(raw: string): string {
  let p = raw.split('#', 1)[0];
  if (p.startsWith('./')) p = p.slice(2);
  return p.replace(/\/+$/, '');
}

/** The component `path` names in `repo` at the head read, or undefined. */
export function resolveComponent(index: ComponentIndex, repo: string, raw: string): EntityId | undefined {
  const p = refPath(raw);
  if (p === '') return undefined;
  const exact = index.files.get(`${repo}\u0000${p}`) ?? index.dirs.get(`${repo}\u0000${p}`);
  if (exact) return exact;
  for (const [key, id] of index.dirs) {
    const [r, dir] = key.split('\u0000');
    if (r === repo && p.startsWith(`${dir}/`)) return id;
  }
  const hits = new Set<EntityId>();
  for (const [path, id] of index.paths.get(repo) ?? []) if (path.endsWith(`/${p}`)) hits.add(id);
  return hits.size === 1 ? [...hits][0] : undefined;
}

/**
 * The component file `path` names in `repo` at the head read (as resolveComponent reads it, but a
 * file only), or undefined: the path is a component file, or exactly one component file or
 * directory ends with `/<path>` and it is a file.
 */
export function resolveFile(index: ComponentIndex, repo: string, raw: string): string | undefined {
  const p = refPath(raw);
  const id = resolveComponent(index, repo, raw);
  if (!id) return undefined;
  if (index.files.get(`${repo}\u0000${p}`) === id) return p;
  const ends = (index.paths.get(repo) ?? []).filter(([path]) => path.endsWith(`/${p}`));
  return ends.length === 1 && index.files.get(`${repo}\u0000${ends[0][0]}`) === id ? ends[0][0] : undefined;
}

/**
 * The heading anchor a reference writes after its first `#`: percent-escapes decoded
 * (parse/slug.ts normalizeFragment), then without the characters at its end that no GitHub anchor
 * has (an anchor holds letters, marks, numbers, `-` and `_` only), such as a sentence's `,`, `.`,
 * `；` or `。`. Undefined without a `#` or when nothing is left.
 */
export function sectionAnchor(raw: string): string | undefined {
  const k = raw.indexOf('#');
  if (k < 0) return undefined;
  const a = normalizeFragment(raw.slice(k + 1)).replace(/[^\p{L}\p{M}\p{N}_-]+$/u, '');
  return a === '' ? undefined : a;
}

/** Whether an unresolved path is reported: a directory and one of the four file names, or `docs/architecture.md`. */
export function namesContractFile(raw: string): boolean {
  const p = raw.split('#', 1)[0].replace(/\/+$/, '');
  if (!p.includes('/')) return false;
  return p === 'docs/architecture.md' || Object.hasOwn(CONTRACT_FILES, p.slice(p.lastIndexOf('/') + 1));
}

/** One reference written in a text: its form, repository and path as written, line and column. */
export interface TextRef {
  form: 'at' | 'url' | 'path' | 'name';
  repo: string;
  path: string;
  line: number;
  column: number;
  /** 'name': written in backticks. */
  backticked?: boolean;
}

/**
 * The references a text writes, line by line and in the order written, outside fenced code blocks.
 * `repo`: the repository backticked paths and names are read in (none: neither is read); `names`:
 * whether `… 组件` names are read (the task row).
 */
export function textRefs(text: string, opts: { repo?: string; names?: boolean } = {}): TextRef[] {
  const out: TextRef[] = [];
  let fence: { char: string; length: number } | undefined;
  text.split('\n').forEach((raw, i) => {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    const n = i + 1;
    const f = FENCE.exec(line);
    if (fence) {
      if (f && f[1][0] === fence.char && f[1].length >= fence.length && f[2].trim() === '') fence = undefined;
      return;
    }
    if (f && !(f[1][0] === '`' && f[2].includes('`'))) {
      fence = { char: f[1][0], length: f[1].length };
      return;
    }
    const refs: TextRef[] = [];
    const spans: [number, number][] = [];
    for (const m of line.matchAll(AT)) {
      spans.push([m.index, m.index + m[0].length]);
      refs.push({ form: 'at', repo: m[1], path: m[2] + (m[3] ?? ''), line: n, column: m.index });
    }
    for (const m of line.matchAll(URL_REF)) {
      spans.push([m.index, m.index + m[0].length]);
      refs.push({ form: 'url', repo: m[1], path: m[2] + (m[3] ?? ''), line: n, column: m.index });
    }
    if (opts.repo) {
      for (const m of line.matchAll(CODE)) {
        const start = m.index + 1;
        if (spans.some(([a, b]) => a <= start && start < b)) continue;
        const c = m[1].trim();
        if (c.includes('@') || c.includes(' ') || !c.includes('/') || !CODE_PATH.test(c)) continue;
        refs.push({ form: 'path', repo: opts.repo, path: c, line: n, column: m.index });
      }
      if (opts.names) {
        for (const m of line.matchAll(NAME)) {
          refs.push({ form: 'name', repo: opts.repo, path: m[2], line: n, column: m.index, ...(m[1] ? { backticked: true } : {}) });
        }
      }
    }
    out.push(...refs.map((r, k) => ({ r, k })).sort((a, b) => a.r.column - b.r.column || a.k - b.k).map(x => x.r));
  });
  return out;
}

/** A reference that names no component: the message's parts and where it is. */
export interface UnresolvedRef {
  repo: string;
  path: string;
  form: ComponentRef['form'];
  /** `row D3`, `record <id>`, `context of <id>`. */
  where: string;
  src?: SourceRef;
}

/** One of the task's own records, with its text (undefined when the bundle has none). */
export interface OwnRecord {
  id: EntityId;
  dir: string;
  artifacts: readonly Pick<Artifact, 'repo' | 'path'>[];
  context?: readonly ContextEntry[];
  src?: SourceRef;
  text?: string;
}

/** A reference written with `#anchor` that names a component file (the slice command's anchors). */
export interface AnchorRef {
  component: EntityId;
  repo: string;
  /** The component file, as the head read has it. */
  path: string;
  /** The anchor (sectionAnchor). */
  anchor: string;
  /** Where it is written: the row, or a record (its text at `line`, its artifacts or its context key). */
  source: ComponentRef['source'];
  record?: EntityId;
  line?: number;
}

export interface TaskRefs {
  components: TaskComponent[];
  unresolved: UnresolvedRef[];
  /** A task of a repository read that names no component. */
  none: boolean;
  /** The references that name a component file with `#anchor`, in the order written. */
  anchors: AnchorRef[];
}

/** The text with its front matter replaced by blank lines (line numbers kept), and the lines it spanned. */
function maskFrontMatter(text: string): { body: string; endLine: number } {
  const span = frontMatterSpan(text);
  if (!span) return { body: text, endLine: 0 };
  return { body: '\n'.repeat(span.endLine) + text.slice(span.bodyStart), endLine: span.endLine };
}

/** The first front matter line (1..endLine) of `text` that holds `needle`. */
function frontMatterLine(text: string | undefined, endLine: number, needle: string): number | undefined {
  if (!text || endLine === 0) return undefined;
  const lines = text.split('\n');
  for (let n = 1; n <= endLine && n <= lines.length; n++) if (lines[n - 1].includes(needle)) return n;
  return undefined;
}

const at = (src: SourceRef | undefined, line?: number): SourceRef | undefined =>
  src ? { repo: src.repo, path: src.path, sha: src.sha, ...(line !== undefined ? { line } : {}) } : undefined;

/** The components `task` names and the references that name none (see the module comment). */
export function taskComponents(
  task: Pick<Task, 'id' | 'project' | 'deliverable' | 'src'>,
  criteria: readonly Pick<Criterion, 'key' | 'text'>[],
  records: readonly OwnRecord[],
  index: ComponentIndex,
): TaskRefs {
  const order: EntityId[] = [];
  const refs = new Map<EntityId, Map<string, ComponentRef>>();
  const unresolved: UnresolvedRef[] = [];
  const anchors: AnchorRef[] = [];
  const hit = (id: EntityId, ref: ComponentRef) => {
    let m = refs.get(id);
    if (!m) {
      m = new Map();
      refs.set(id, m);
      order.push(id);
    }
    const k = `${ref.source}\u0000${ref.cell ?? ref.record ?? ''}\u0000${ref.form}`;
    if (!m.has(k)) m.set(k, ref);
  };
  const take = (repo: string, path: string, ref: ComponentRef, where: string, src: SourceRef | undefined, report = namesContractFile(path)) => {
    if (!index.read.has(repo)) return;
    const id = resolveComponent(index, repo, path);
    if (id) {
      hit(id, ref);
      const anchor = sectionAnchor(path);
      const file = anchor === undefined ? undefined : resolveFile(index, repo, path);
      if (anchor !== undefined && file !== undefined) {
        anchors.push({
          component: id, repo, path: file, anchor, source: ref.source,
          ...(ref.record !== undefined ? { record: ref.record } : {}), ...(ref.line !== undefined ? { line: ref.line } : {}),
        });
      }
    } else if (report) unresolved.push({ repo, path, form: ref.form, where, ...(src ? { src } : {}) });
  };
  const own = REPOS.has(task.project) ? task.project : undefined;

  // The row: 交付物, then D1…Dn.
  const cells: [string, string][] = [['deliverable', task.deliverable], ...criteria.map(c => [c.key, c.text] as [string, string])];
  for (const [cell, text] of cells) {
    for (const r of textRefs(text, own ? { repo: own, names: true } : {})) {
      const ref: ComponentRef = { source: 'row', cell, form: r.form };
      const where = `row ${cell}`;
      if (r.form !== 'name') {
        take(r.repo, r.path, ref, where, task.src);
      } else if (r.path.includes('/')) {
        if (r.backticked) take(r.repo, r.path, ref, where, task.src, !r.path.endsWith('.md'));
      } else if (index.read.has(r.repo)) {
        const id = index.names.get(r.repo)?.get(r.path.toLowerCase());
        if (id) hit(id, ref);
      }
    }
  }

  // The task's own records.
  for (const rec of records) {
    const { body, endLine } = rec.text !== undefined ? maskFrontMatter(rec.text) : { body: '', endLine: 0 };
    for (const a of rec.artifacts) {
      if (!REPOS.has(a.repo)) continue;
      take(a.repo, a.path, { source: 'record', record: rec.id, form: 'artifact' }, `artifacts of ${rec.id}`, at(rec.src, frontMatterLine(rec.text, endLine, a.path)));
    }
    const repo = REPOS.has(rec.dir) ? rec.dir : undefined;
    for (const r of textRefs(body, repo ? { repo } : {})) {
      take(r.repo, r.path, { source: 'record', record: rec.id, form: r.form, line: r.line }, `record ${rec.id}`, at(rec.src, r.line));
    }
    for (const c of rec.context ?? []) {
      if (!REPOS.has(c.repo)) continue;
      take(c.repo, c.path + (c.anchor ? `#${c.anchor}` : ''), { source: 'context', record: rec.id, form: 'context' }, `context of ${rec.id}`,
        at(rec.src, frontMatterLine(rec.text, endLine, c.entry)));
    }
  }

  const components = order.map(id => ({ component: id, refs: [...refs.get(id)!.values()] }));
  return { components, unresolved, none: components.length === 0 && own !== undefined && index.read.has(own), anchors };
}

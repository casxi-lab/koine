// Contract-type documents of the implementation repositories krepi, kalyx, kosmo and kyto, as
// components and sections (shared/model.ts Component, Section). Not the component repositories of
// sources/components.ts: a component here is a directory of documents inside one of them.
//
// At the head the extractor reads for the repository (origin/main, or the `--ref` revision), every
// file whose path is `docs/architecture.md` or whose name is `contract.md`, `requirements.md`,
// `specification.md` or `proof.md` is read. The directory holding one of the four names is a
// component named by its last segment (krepi `docs/domains/<domain>/<component>/`, kalyx
// `docs/components/<component>/`, kyto `docs/bench/`); `docs/architecture.md` is the
// repository-level component `architecture`. Components are taken in path order; one whose name an
// earlier component of the same repository has is named by its path (warning
// `component-name-duplicate`).
//
// Each ATX heading of a file (a line that opens with at most three spaces and one to six `#`: the
// parse layer's `atxLine`, parse/md.ts; not in a code block or the front matter; inside a list item
// too, when its line opens that way) is a section, from its line to the line before the next ATX
// heading of the same or a higher level, else to the last line. Its bytes are the UTF-8 bytes of
// those lines, each with its newline (a last line without one counts one too). Setext headings
// and headings whose line does not open that way (after a quote mark or a list marker) are not
// sections and end none; their anchors still count for repeats, as on GitHub. The slice command's
// heading anchors end at the next heading of any of these kinds, so the two agree where every
// heading of a file is an ATX line.
//
// Read only: one `git ls-tree` per repository and the blobs through the `git cat-file --batch`
// reader (lib/git.ts), both with GIT_OPTIONAL_LOCKS=0; no fetch, and nothing written to the
// objects, refs, index or working tree. The text does not go into the bundle: Component and
// Section carry the head read (`src.sha`), where git gives it back.

import { createHash } from 'node:crypto';
import type { Component, ComponentFile, ContractDoc, EntityId, ProjectId, RepoInfo, Section } from '../../shared/model.ts';
import { diag, emptyPart, sourceRef, type ExtractCtx, type Part } from '../lib/context.ts';
import type { GitRepo } from '../lib/git.ts';
import { ofBlob } from '../lib/memory.ts';
import { parseMd } from '../../parse/md.ts';

/** The implementation repositories whose contract-type documents are read, in display order. */
export const CONTRACT_REPOS = ['krepi', 'kalyx', 'kosmo', 'kyto'] as const;

const PROJECT: Readonly<Record<string, ProjectId>> = { krepi: 'krepi', kalyx: 'kalyx', kosmo: 'kosmo', kyto: 'kyto' };

/** The four file names and their kinds. */
export const CONTRACT_FILES: Readonly<Record<string, ContractDoc>> = {
  'contract.md': 'contract', 'requirements.md': 'requirements', 'specification.md': 'specification', 'proof.md': 'proof',
};

/** The repository-level document: the component `architecture`. */
export const ARCHITECTURE = 'docs/architecture.md';

/** Order of a component's files. */
export const DOC_ORDER: readonly ContractDoc[] = ['contract', 'requirements', 'specification', 'proof', 'architecture'];

/** The kind of a contract-type file, or undefined for any other path. */
export function contractDoc(path: string): ContractDoc | undefined {
  if (path === ARCHITECTURE) return 'architecture';
  return CONTRACT_FILES[path.slice(path.lastIndexOf('/') + 1)];
}

/** The component of a contract-type file: its directory (`.` at the root), or the file itself for `docs/architecture.md`. */
export function componentPath(path: string): string {
  if (path === ARCHITECTURE) return ARCHITECTURE;
  const slash = path.lastIndexOf('/');
  return slash < 0 ? '.' : path.slice(0, slash);
}

/** A component's name before duplicates are resolved: `architecture`, else the last segment of its directory. */
export function componentName(path: string): string {
  return path === ARCHITECTURE ? 'architecture' : path.slice(path.lastIndexOf('/') + 1);
}

/** One section of a document (Section without the ids and source). */
export interface ContractSection {
  depth: number;
  title: string;
  anchor: string;
  line: number;
  endLine: number;
  bytes: number;
}

/** The sections of one document (pure). */
export function contractSections(data: Buffer | string): ContractSection[] {
  const buf = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
  // Bytes of each line with its newline; a last line without one counts one as well.
  const lineBytes: number[] = [];
  let start = 0;
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] === 0x0a) {
      lineBytes.push(i - start + 1);
      start = i + 1;
    }
  }
  if (start < buf.length) lineBytes.push(buf.length - start + 1);
  const doc = parseMd(buf.toString('utf8'));
  const atx = doc.headings.filter(h => h.atxLine);
  return atx.map((h, k) => {
    const next = atx.slice(k + 1).find(x => x.depth <= h.depth);
    const endLine = next ? next.line - 1 : lineBytes.length;
    let bytes = 0;
    for (let n = h.line; n <= endLine; n++) bytes += lineBytes[n - 1] ?? 0;
    return { depth: h.depth, title: h.text, anchor: h.anchor, line: h.line, endLine, bytes };
  });
}

/** The components and sections of one repository at `info.head` (read-only git). */
export async function readContracts(repo: GitRepo, info: Pick<RepoInfo, 'key' | 'head'>): Promise<Part> {
  const part = emptyPart();
  const key = info.key;
  const project = PROJECT[key];
  // Files only (`lsTree` lists blobs): symbolic links (mode 120000) are not documents.
  const files = (await repo.lsTree(info.head)).filter(e => e.mode !== '120000' && contractDoc(e.path) !== undefined);
  const groups = new Map<string, { path: string; doc: ContractDoc; blob: string }[]>();
  for (const e of files) {
    const cpath = componentPath(e.path);
    const list = groups.get(cpath) ?? groups.set(cpath, []).get(cpath)!;
    list.push({ path: e.path, doc: contractDoc(e.path)!, blob: e.blob });
  }
  const paths = [...groups.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  // What each blob gives, all but its path (lib/memory.ts).
  const blobs = new Map(await Promise.all(files.map(async e => [e.blob, await ofBlob('contract', e.blob, async () => {
    const obj = await repo.readObject(e.blob);
    return obj?.type === 'blob' ? obj.data : undefined;
  }, data => ({ bytes: data.length, sha256: createHash('sha256').update(data).digest('hex'), sections: contractSections(data) }))] as const)));
  const names = new Set<string>();
  for (const cpath of paths) {
    let name = componentName(cpath);
    if (names.has(name)) {
      part.diagnostics.push(diag('warning', 'component-name-duplicate',
        `${key}: the component ${cpath} has the name ${name} of an earlier one; it is named ${cpath}`, sourceRef(key, info.head, cpath)));
      name = cpath;
    }
    names.add(name);
    const id: EntityId = `component:${key}/${name}`;
    const domain = /^docs\/domains\/([^/]+)\/[^/]+$/.exec(cpath)?.[1];
    const list = groups.get(cpath)!.sort((a, b) => DOC_ORDER.indexOf(a.doc) - DOC_ORDER.indexOf(b.doc) || (a.path < b.path ? -1 : 1));
    const out: ComponentFile[] = [];
    const sections: Section[] = [];
    for (const f of list) {
      const read = blobs.get(f.blob);
      if (!read) {
        part.diagnostics.push(diag('warning', 'contract-read-failed', `${key}: ${f.path} (${f.blob}) cannot be read`, sourceRef(key, info.head, f.path)));
        continue;
      }
      out.push({ path: f.path, doc: f.doc, bytes: read.bytes, sha256: read.sha256 });
      for (const s of read.sections) {
        sections.push({
          id: `section:${key}:${f.path}#${s.anchor}`, kind: 'section', title: s.title, ...(project ? { project } : {}),
          component: id, doc: f.doc, depth: s.depth, anchor: s.anchor, line: s.line, endLine: s.endLine, bytes: s.bytes,
          src: sourceRef(key, info.head, f.path, s.line, s.endLine, s.anchor),
        } as Section);
      }
    }
    const component = {
      id, kind: 'component', title: `${key} ${name}`, ...(project ? { project } : {}), repo: key, name, path: cpath,
      ...(domain ? { domain } : {}), documents: out, sections: sections.map(s => s.id), src: sourceRef(key, info.head, cpath),
    } as Component;
    part.entities.push(component, ...sections);
  }
  return part;
}

/** What extractContracts returns: the entities and diagnostics, and the repositories it read. */
export interface ContractsPart extends Part {
  /** Keys of the implementation repositories read (those the context has a head for and that could be read). */
  repos: string[];
}

/** Components and sections of every implementation repository the context has (missing ones were reported by createContext). */
export async function extractContracts(ctx: Pick<ExtractCtx, 'repos' | 'infos'>, keys: readonly string[] = CONTRACT_REPOS): Promise<ContractsPart> {
  const out: ContractsPart = { ...emptyPart(), repos: [] };
  const results = await Promise.all(keys.map(async key => {
    const repo = ctx.repos[key];
    const info = ctx.infos.find(i => i.key === key);
    if (!repo || !info) return undefined;
    try {
      return { key, read: true, part: await readContracts(repo, info) };
    } catch (e) {
      return { key, read: false, part: { ...emptyPart(), diagnostics: [diag('warning', 'contract-read-failed', `${key}: ${(e as Error).message}`)] } };
    }
  }));
  for (const r of results) {
    if (!r) continue;
    if (r.read) out.repos.push(r.key);
    out.entities.push(...r.part.entities);
    out.edges.push(...r.part.edges);
    out.diagnostics.push(...r.part.diagnostics);
  }
  return out;
}

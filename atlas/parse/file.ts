// The parse layer's entry for one file: pure functions of a path and its content, no I/O.
//
// `parseFile` gives the facts of atlas/shared/parse.ts. Markdown is read by lib/md.ts (unified with
// remark-parse, remark-gfm and remark-math, so GFM tables, autolinks and math), the front matter by
// lib/frontmatter.ts (the `yaml` package, YAML 1.2 core schema), anchors by lib/slug.ts
// (github-slugger). `parseFileCached` keeps the facts in the blob cache (lib/cache.ts).

import { createHash } from 'node:crypto';
import { cached } from '../extractor/lib/cache.ts';
import { parseMd } from '../extractor/lib/md.ts';
import {
  PARSE_VERSION,
  type FileFacts,
  type MarkdownFacts,
  type ParsedFile,
  type ParsedFrontMatter,
  type ParsedKind,
  type ParsedRow,
  type TsvFacts,
} from '../shared/parse.ts';

/** Which facts a path gets: `.md` anywhere; `.tsv` at the top level or under `progress/data/`. */
export function fileKind(path: string): ParsedKind {
  if (path.endsWith('.md')) return 'markdown';
  if (path.endsWith('.tsv') && (!path.includes('/') || path.startsWith('progress/data/'))) return 'tsv';
  return 'other';
}

/** Git's blob id (SHA-1 of `blob <size>\0<content>`), as `git hash-object` prints it. */
export function blobId(content: Uint8Array): string {
  return createHash('sha1').update(`blob ${content.byteLength}\0`).update(content).digest('hex');
}

const encoder = new TextEncoder();
// A byte order mark is kept, as Buffer#toString keeps it (the metadata rules forbid one before the front matter).
const decoder = new TextDecoder('utf-8', { ignoreBOM: true });

function bytesOf(content: string | Uint8Array): Uint8Array {
  return typeof content === 'string' ? encoder.encode(content) : content;
}

/** Facts of a Markdown text. */
export function markdownFacts(text: string): MarkdownFacts {
  const doc = parseMd(text);
  const out: MarkdownFacts = { kind: 'markdown', headings: [], sections: [], tables: [], links: [], listItems: [] };

  const fm = doc.frontMatter;
  let frontMatter: ParsedFrontMatter | undefined;
  if (fm.raw !== undefined || fm.error !== undefined) {
    frontMatter = {};
    if (fm.endLine !== undefined) frontMatter.endLine = fm.endLine;
    if (fm.data !== undefined) frontMatter.data = fm.data;
    if (fm.error !== undefined) frontMatter.error = fm.error;
    if (fm.errorLine !== undefined) frontMatter.errorLine = fm.errorLine;
    if (fm.warnings !== undefined) frontMatter.warnings = fm.warnings;
  }

  const headingIndex = new Map(doc.headings.map((h, i) => [h, i]));
  out.headings = doc.headings.map(h => ({
    depth: h.depth, text: h.text, raw: h.raw, line: h.line, endLine: h.endLine, anchor: h.anchor,
    // An ATX heading is one line; a setext heading has its underline on a line of its own.
    setext: h.endLine > h.line,
  }));

  const sections = doc.allSections();
  const sectionIndex = new Map(sections.map((s, i) => [s, i]));
  out.sections = sections.map(s => ({
    heading: headingIndex.get(s.heading)!,
    line: s.line,
    endLine: s.endLine,
    ...(s.parent ? { parent: sectionIndex.get(s.parent)! } : {}),
  }));

  out.tables = doc.tables().map(t => {
    const header: ParsedRow = {
      line: t.line,
      cells: t.headersRaw.map((raw, i) => ({ raw, plain: t.headers[i] ?? '' })),
    };
    return {
      line: t.line,
      endLine: t.endLine,
      ...(t.section ? { section: sectionIndex.get(t.section)! } : {}),
      header,
      rows: t.rows.map(r => ({ line: r.line, cells: r.cells.map((raw, i) => ({ raw, plain: r.plain[i] ?? '' })) })),
    };
  });

  out.links = doc.links().map(l => ({
    url: l.url, text: l.text, raw: l.raw, ...(l.title !== undefined ? { title: l.title } : {}), line: l.line,
  }));

  out.listItems = doc.listItems(undefined, { nested: true }).map(i => ({
    line: i.line, endLine: i.endLine, raw: i.raw, text: i.text, marker: i.marker, ordered: i.ordered,
    ...(i.number !== undefined ? { number: i.number } : {}),
    ...(i.checked !== undefined ? { checked: i.checked } : {}),
    depth: i.depth,
  }));
  if (!frontMatter) return out;
  const { kind, ...rest } = out;
  return { kind, frontMatter, ...rest };
}

/** Facts of a TSV text: the first line is the header, each later non-blank line a row. */
export function tsvFacts(text: string): TsvFacts {
  const lines = text.split('\n').map(l => (l.endsWith('\r') ? l.slice(0, -1) : l));
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  const out: TsvFacts = { kind: 'tsv', header: [], rows: [] };
  if (lines.length === 0) return out;
  out.header = lines[0].split('\t');
  for (let n = 1; n < lines.length; n++) {
    if (lines[n] === '') continue;
    out.rows.push({ line: n + 1, cells: lines[n].split('\t') });
  }
  return out;
}

/** Facts of `content` read as a file of `kind` (pure; `content` is UTF-8 when a string). */
export function factsOf(kind: ParsedKind, content: string | Uint8Array): FileFacts {
  if (kind === 'other') return { kind: 'other' };
  const text = typeof content === 'string' ? content : decoder.decode(content);
  return kind === 'markdown' ? markdownFacts(text) : tsvFacts(text);
}

/** The parse layer's entry for one file (pure): `tracked` is the caller's to say. */
export function parseFile(path: string, content: string | Uint8Array, tracked = true): ParsedFile {
  const bytes = bytesOf(content);
  return { path, blob: blobId(bytes), bytes: bytes.byteLength, tracked, ...factsOf(fileKind(path), bytes) };
}

/** Cache key version of a file's facts: the parse layer's version and the kind. */
export const cacheVersion = (kind: ParsedKind) => `parse-${PARSE_VERSION}:${kind}`;

/**
 * parseFile through the blob cache (lib/cache.ts, namespace `parse`; ATLAS_CACHE moves or disables
 * it). `onParse` is called when the facts were computed rather than read from the cache.
 */
export async function parseFileCached(
  path: string, content: string | Uint8Array, tracked = true, onParse?: () => void,
): Promise<ParsedFile> {
  const bytes = bytesOf(content);
  const blob = blobId(bytes);
  const kind = fileKind(path);
  const facts = kind === 'other'
    ? { kind: 'other' as const }
    : await cached<FileFacts>('parse', blob, cacheVersion(kind), () => {
      onParse?.();
      return factsOf(kind, bytes);
    });
  return { path, blob, bytes: bytes.byteLength, tracked, ...facts };
}

// Document text: on-demand shard loading, front matter handling and section extraction.

import type { Doc, EntityId } from '@shared/model';
import type { Atlas } from './atlas';
import { atlasResource, shardResource } from './bundle';

/** Text of a document (by doc id, entity id with a source document, or repository path). */
export async function getDocText(idOrPath: EntityId): Promise<string | undefined> {
  const atlas = await atlasResource.load();
  const doc = resolveDoc(atlas, idOrPath);
  if (!doc) return undefined;
  const shard = await shardResource(doc.contentShard).load();
  return shard[doc.id];
}

export function resolveDoc(atlas: Atlas, idOrPath: EntityId): Doc | undefined {
  return atlas.docFor(idOrPath) ?? atlas.docByPath.get(idOrPath);
}

export const splitLines = (text: string) => text.split(/\r?\n/);

/**
 * Blank out a leading YAML front matter block (lines keep their numbers). Returns the body and the
 * block's raw lines (without the fences) when present.
 */
export function stripFrontMatter(text: string): { body: string; frontMatter?: string; endLine?: number } {
  if (!text.startsWith('---\n') && !text.startsWith('---\r\n')) return { body: text };
  const lines = splitLines(text);
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---') {
      end = i;
      break;
    }
  }
  if (end < 0) return { body: text };
  const frontMatter = lines.slice(1, end).join('\n');
  for (let i = 0; i <= end; i++) lines[i] = '';
  return { body: lines.join('\n'), frontMatter, endLine: end + 1 };
}

export interface LineRange { start: number; end: number }

/**
 * Lines to show for a fact at `line..endLine` of a document: the enclosing section (from the
 * nearest heading above to the next heading of the same or higher level). When that section is
 * very long, the window narrows to the surrounding blank-line-delimited blocks (a whole table or
 * list stays intact) plus `margin` blocks of context.
 */
export function sectionRange(
  text: string,
  headings: Doc['headings'] | undefined,
  line: number,
  endLine = line,
  maxLines = 400,
): LineRange {
  const lines = splitLines(text);
  const total = lines.length;
  const hs = headings?.length ? headings : scanHeadings(lines);
  let start = 1;
  let end = total;
  let depth = 7;
  for (const h of hs) {
    if (h.line <= line) {
      start = h.line;
      depth = h.depth;
    }
  }
  for (const h of hs) {
    if (h.line > Math.max(line, start) && h.depth <= depth) {
      end = h.line - 1;
      break;
    }
  }
  end = Math.max(end, Math.min(endLine, total));
  if (end - start + 1 <= maxLines) return { start, end };

  // Narrow to the block(s) holding the fact plus one block of context on each side.
  const blank = (n: number) => n < 1 || n > total || lines[n - 1].trim() === '';
  const blockStart = (n: number) => {
    while (n > start && !blank(n - 1)) n--;
    return n;
  };
  const blockEnd = (n: number) => {
    while (n < end && !blank(n + 1)) n++;
    return n;
  };
  let a = blockStart(line);
  let b = blockEnd(Math.max(endLine, line));
  let p = a - 1;
  while (p > start && blank(p)) p--;
  if (p >= start && !blank(p)) a = blockStart(p);
  let q = b + 1;
  while (q < end && blank(q)) q++;
  if (q <= end && !blank(q)) b = blockEnd(q);
  return { start: Math.max(start, a), end: Math.min(end, b) };
}

/** Fallback ATX heading scan (outside fenced code) when the Doc has no headings list. */
function scanHeadings(lines: string[]): Doc['headings'] {
  const out: Doc['headings'] = [];
  let fence = false;
  lines.forEach((l, i) => {
    if (/^\s*(```|~~~)/.test(l)) fence = !fence;
    if (fence) return;
    const m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l);
    if (m) out.push({ depth: m[1].length, text: m[2], anchor: '', line: i + 1 });
  });
  return out;
}

export function sliceLines(text: string, range: LineRange): string {
  return splitLines(text).slice(range.start - 1, range.end).join('\n');
}

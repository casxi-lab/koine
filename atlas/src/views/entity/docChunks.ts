// Chunks of a long document for progressive rendering (DocBody): the text is cut right before
// level-2 and level-3 headings into pieces of at least `minChars` characters, so each piece is a
// complete run of blocks (a heading line always ends a list, a table or a paragraph, and is never
// inside a code fence: the headings come from the extractor's syntax tree). Line numbers stay
// those of the document (a chunk renders with lineOffset = start - 1).
//
// No runtime path-alias imports: tests/site loads this module directly.

import type { Doc } from '@shared/model';

export interface DocChunk {
  /** First and last line (1-based, inclusive). */
  start: number;
  end: number;
  chars: number;
}

/** Documents shorter than this render in one piece. */
export const CHUNK_FROM_CHARS = 40_000;

export function docChunks(lines: string[], headings: Doc['headings'], minChars = 12_000): DocChunk[] {
  const total = lines.reduce((n, l) => n + l.length + 1, 0);
  if (total < CHUNK_FROM_CHARS || lines.length === 0) return [{ start: 1, end: lines.length, chars: total }];
  const cuts = [...new Set(headings.filter(h => (h.depth === 2 || h.depth === 3) && h.line > 1 && h.line <= lines.length).map(h => h.line))].sort((a, b) => a - b);
  const out: DocChunk[] = [];
  let start = 1;
  let chars = 0;
  let next = 0;
  for (let line = 1; line <= lines.length; line++) {
    if (next < cuts.length && cuts[next] === line) {
      next++;
      if (chars >= minChars) {
        out.push({ start, end: line - 1, chars });
        start = line;
        chars = 0;
      }
    }
    chars += lines[line - 1].length + 1;
  }
  out.push({ start, end: lines.length, chars });
  // A short tail joins the chunk before it.
  if (out.length > 1 && out[out.length - 1].chars < minChars / 3) {
    const tail = out.pop()!;
    const last = out[out.length - 1];
    last.end = tail.end;
    last.chars += tail.chars;
  }
  return out;
}

/** Index of the chunk holding a line (the last chunk for lines past the end). */
export function chunkOf(chunks: DocChunk[], line: number): number {
  const i = chunks.findIndex(c => line >= c.start && line <= c.end);
  return i < 0 ? chunks.length - 1 : i;
}

/**
 * Class names of the chunks. The browser skips an off-screen `md-chunk` and holds it at a
 * placeholder height (content-visibility, src/index.css); the chunk holding `target`, the line a
 * deep link points at, is `md-chunk md-chunk-target` and laid out at once. The scroll to a deep
 * link can come while the browser still skips that chunk, and then misses: in the last chunk the
 * page ends too soon below the heading and the scroll stops at its end, elsewhere it lands far off.
 */
export function chunkClasses(chunks: DocChunk[], target: number | undefined): string[] {
  const t = target === undefined ? -1 : chunkOf(chunks, target);
  return chunks.map((_, i) => (i === t ? 'md-chunk md-chunk-target' : 'md-chunk'));
}

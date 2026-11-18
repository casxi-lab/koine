// Progressive rendering of long documents (src/views/entity/docChunks.ts, ux-mobile-6): the text
// is cut only right before level-2/3 headings, into chunks of at least the minimum size, keeping
// document line numbers; short documents stay in one piece.

import { describe, expect, it } from 'vitest';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
interface Chunk { start: number; end: number; chars: number }
const mod = () =>
  import(/* @vite-ignore */ site('views/entity/docChunks.ts')) as Promise<{
    docChunks(lines: string[], headings: { depth: number; text: string; anchor: string; line: number }[], minChars?: number): Chunk[];
    chunkOf(chunks: Chunk[], line: number): number;
    CHUNK_FROM_CHARS: number;
  }>;

function doc(sections: number, bodyChars: number) {
  const lines: string[] = ['# Title', ''];
  const headings = [{ depth: 1, text: 'Title', anchor: 'title', line: 1 }];
  for (let i = 0; i < sections; i++) {
    lines.push(`## S${i}`);
    headings.push({ depth: 2, text: `S${i}`, anchor: `s${i}`, line: lines.length });
    lines.push('', 'x'.repeat(bodyChars), '');
  }
  return { lines, headings };
}

describe('document chunks', () => {
  it('keeps a short document in one piece', async () => {
    const m = await mod();
    const { lines, headings } = doc(3, 100);
    expect(m.docChunks(lines, headings)).toEqual([{ start: 1, end: lines.length, chars: expect.any(Number) }]);
  });

  it('cuts right before headings, covers every line once, in order', async () => {
    const m = await mod();
    const { lines, headings } = doc(20, 5000);
    const chunks = m.docChunks(lines, headings, 12_000);
    expect(chunks.length).toBeGreaterThan(3);
    expect(chunks[0].start).toBe(1);
    expect(chunks[chunks.length - 1].end).toBe(lines.length);
    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i].start).toBe(chunks[i - 1].end + 1);
      expect(lines[chunks[i].start - 1]).toMatch(/^## /);
    }
    for (const c of chunks.slice(0, -1)) expect(c.chars).toBeGreaterThanOrEqual(12_000);
    // The chunk of a heading's line holds it.
    const h = headings[15];
    const i = m.chunkOf(chunks, h.line);
    expect(h.line).toBeGreaterThanOrEqual(chunks[i].start);
    expect(h.line).toBeLessThanOrEqual(chunks[i].end);
  });
});

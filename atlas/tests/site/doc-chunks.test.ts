// Progressive rendering of long documents (src/views/entity/docChunks.ts, ux-mobile-6): the text
// is cut only right before level-2/3 headings, into chunks of at least the minimum size, keeping
// document line numbers; short documents stay in one piece; the chunk a deep link points into is
// laid out at once, the others may be skipped while off screen.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
interface Chunk { start: number; end: number; chars: number }
const mod = () =>
  import(/* @vite-ignore */ site('views/entity/docChunks.ts')) as Promise<{
    docChunks(lines: string[], headings: { depth: number; text: string; anchor: string; line: number }[], minChars?: number): Chunk[];
    chunkOf(chunks: Chunk[], line: number): number;
    chunkClasses(chunks: Chunk[], target: number | undefined): string[];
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

  it('lays out the chunk a deep link points into, and only that one', async () => {
    // The scroll to a deep link can come while the browser still skips the target's chunk at its
    // placeholder height; near the end of the page it then stops short of the heading.
    const css = readFileSync(site('index.css'), 'utf8');
    expect(css).toMatch(/\.md-chunks > \.md-chunk \{[^}]*content-visibility: auto;/);
    expect(css).toMatch(/\.md-chunks > \.md-chunk\.md-chunk-target \{[^}]*content-visibility: visible;/);
    const m = await mod();
    const { lines, headings } = doc(40, 5000);
    const chunks = m.docChunks(lines, headings, 12_000);
    // A late heading, as in the end-to-end case: its chunk is near the end of the page.
    const late = headings.filter(h => h.depth === 2).at(-2)!;
    const i = m.chunkOf(chunks, late.line);
    expect(i).toBeGreaterThanOrEqual(chunks.length - 2);
    const classes = m.chunkClasses(chunks, late.line);
    expect(classes).toHaveLength(chunks.length);
    expect(classes[i]).toBe('md-chunk md-chunk-target');
    expect(classes.filter((_, j) => j !== i)).toEqual(Array(chunks.length - 1).fill('md-chunk'));
    // A highlighted line (?lines=) in an earlier chunk; no deep link: none is laid out at once.
    expect(m.chunkClasses(chunks, chunks[1].start + 2)[1]).toBe('md-chunk md-chunk-target');
    expect(m.chunkClasses(chunks, undefined)).toEqual(Array(chunks.length).fill('md-chunk'));
  });
});

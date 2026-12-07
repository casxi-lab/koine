// 0.2 DD-147 (koine/0.3/A01/T02 D2, batch 1): the link and anchor checks read headings and anchors with the parse layer
// only (extractor/sources/links.ts; scripts/heading_anchors.py is deleted). The checker read only ATX headings at the
// start of a line and made their text itself, so for five kinds of heading the anchor GitHub gives was "missing", and
// for the first three the one the checker computed was accepted: emphasis with "_", an HTML entity, a reference link in
// a heading, setext headings, and headings in a block quote, a list item or after one to three spaces. Each case links
// the page at GitHub's anchors, and the first three at the checker's too (it saw no heading of the last two kinds, so it
// had no anchor of its own there). The same pages run through check-docs.py at the start commit (koine@92369afa) judged
// every link the other way (the PR of batch 1 cites the output); the parse layer's side of the samples is
// tests/parse/file.test.ts (koine/0.3/A00/T00).

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { checkLinks } from '../../extractor/sources/links.ts';

const ctx = parseCtx('0'.repeat(40));

/** The diagnostics of README.md linking `page.md` at each of `anchors`, one link per paragraph (lines 3, 5, 7, …). */
function judged(page: string, anchors: string[]) {
  const readme = `# R\n\n${anchors.map(a => `[a](page.md#${a})`).join('\n\n')}\n`;
  const docs = new Map([['README.md', readme], ['page.md', page]]);
  return checkLinks({ docs, files: new Set(docs.keys()), others: new Map() }, ctx).diagnostics.map(d => [d.code, d.src?.line, d.message]);
}
const missing = (line: number, anchor: string) => ['link-anchor-missing', line, `missing anchor page.md#${anchor}`];

describe('0.2 DD-147: the anchors of five kinds of heading', () => {
  it('emphasis with _', () => {
    // GitHub's anchor, then the checker's (it kept the underscores).
    expect(judged('# P\n\n## a _b_ c\n', ['a-b-c', 'a-_b_-c'])).toEqual([missing(5, 'a-_b_-c')]);
  });

  it('an HTML entity', () => {
    // The checker slugged "&amp;" as written.
    expect(judged('# P\n\n## a &amp; b\n', ['a--b', 'a-amp-b'])).toEqual([missing(5, 'a-amp-b')]);
  });

  it('a reference link in a heading', () => {
    // The checker kept the label of a reference link.
    expect(judged('# P\n\n## see [the page][ref]\n\n[ref]: https://example.com/page\n', ['see-the-page', 'see-the-pageref']))
      .toEqual([missing(5, 'see-the-pageref')]);
  });

  it('setext headings', () => {
    // The checker saw no heading here.
    expect(judged('# P\n\nSetext two\n----------\n\nSetext one\n==========\n', ['setext-two', 'setext-one'])).toEqual([]);
  });

  it('headings in a block quote, a list item and after up to three spaces', () => {
    // The checker saw none of the three; four spaces make indented code, no heading, on both sides.
    const page = '# P\n\n   ## Indented\n\n    ## Code\n\n> ## In a quote\n\n- ## In a list item\n';
    expect(judged(page, ['in-a-quote', 'in-a-list-item', 'indented', 'code'])).toEqual([missing(9, 'code')]);
  });
});

// The checks of a document's shape (extractor/sources/pages.ts) that koine/0.3/A01/T02 batch 3 moved from
// scripts/check-docs.py: the two judgments of prose() and the title count and table width of validate, which no Python
// test covered (progress/data/koine-0.3/a01-t02-port-map.tsv rows 4 and 8). The messages are the checker's, without
// the path in front; the readings that differ from the checker's are those the port map lists, each with a case here.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import { tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { checkPages, extractPages, pageFacts } from '../../extractor/sources/pages.ts';
import { commitFiles, initRepo, tempDir } from '../lib/temp-repo.ts';

const ctx = parseCtx('0'.repeat(40));
const cacheBefore = process.env.ATLAS_CACHE;
beforeAll(() => {
  process.env.ATLAS_CACHE = 'off';
});
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
});

/** The diagnostics of one document `text` at `path`, as `line code message`. */
const judged = (text: string, path = 'docs/a.md') =>
  checkPages(new Map([[path, pageFacts(text)]]), ctx).map(d => `${d.src?.line ?? '-'} ${d.code} ${d.message}`);

describe('prose: the lines', () => {
  it('reports a line that ends in whitespace, front matter and fenced code included', () => {
    expect(judged('# T\n\nok\nspace \ntab\t\n')).toEqual(['4 doc-trailing-whitespace trailing whitespace', '5 doc-trailing-whitespace trailing whitespace']);
    expect(judged('---\nkind: x \n---\n\n# T\n\n```\ncode \n```\n')).toEqual(['2 doc-trailing-whitespace trailing whitespace', '8 doc-trailing-whitespace trailing whitespace']);
    // Python's str.rstrip(): an ideographic space, a no-break space and a form feed are whitespace too.
    expect(judged('# T\n\na　\nb \n')).toEqual(['3 doc-trailing-whitespace trailing whitespace', '4 doc-trailing-whitespace trailing whitespace']);
  });

  it('reports a fence left open: backticks or tildes, closed by a fence of the same character at least as long with nothing after it', () => {
    expect(judged('# T\n\n```\nx\n')).toEqual(['- doc-unclosed-fence unclosed code fence']);
    expect(judged('# T\n\n~~~~\nx\n~~~\n')).toEqual(['- doc-unclosed-fence unclosed code fence']);
    expect(judged('# T\n\n```\nx\n``` not a close\n')).toEqual(['- doc-unclosed-fence unclosed code fence']);
    expect(judged('# T\n\n````\n```\n````\n')).toEqual([]);
    expect(judged('# T\n\n   ```\nx\n```\n')).toEqual([]);
  });
});

describe('validate: the title count', () => {
  it('takes the headings of depth 1: none or two are the error, at the second', () => {
    expect(judged('text\n')).toEqual(['- doc-title-count expected exactly one document title']);
    expect(judged('# A\n\n# B\n')).toEqual(['3 doc-title-count expected exactly one document title']);
    expect(judged('# A\n\n## B\n\n```\n# not a title\n```\n')).toEqual([]);
    expect(judged('---\ntitle: x\n---\n\n# A\n')).toEqual([]);
  });

  it('reads the headings as the parse layer does (port map row 8)', () => {
    // A setext heading of depth 1 is a title; the checker counted only lines that start with "# ".
    expect(judged('# A\n\nB\n===\n')).toEqual(['3 doc-title-count expected exactly one document title']);
    // A heading in a block quote or a list item is a title; the checker did not count it.
    expect(judged('# A\n\n> # B\n')).toEqual(['3 doc-title-count expected exactly one document title']);
    expect(judged('# A\n\n- # B\n')).toEqual(['3 doc-title-count expected exactly one document title']);
    // "# " in an HTML block is no heading; the checker counted it.
    expect(judged('# A\n\n<div>\n# B\n</div>\n')).toEqual([]);
    // "#" alone and "#" before a tab open headings; the checker wanted "# ".
    expect(judged('#\tA\n')).toEqual([]);
  });
});

describe('validate: the table width', () => {
  it('reports a row whose number of cells, as written, is not the header\'s', () => {
    expect(judged('# T\n\n| a | b |\n| --- | --- |\n| 1 | 2 | 3 |\n| 1 |\n| 1 | 2 |\n')).toEqual([
      '5 doc-table-width table has 3 cells, expected 2',
      '6 doc-table-width table has 1 cells, expected 2',
    ]);
    // An escaped pipe and a pipe in code: GFM splits at the latter, as the checker did.
    expect(judged('# T\n\n| a | b |\n| --- | --- |\n| x \\| y | z |\n| `p|q` | r |\n')).toEqual(['6 doc-table-width table has 3 cells, expected 2']);
  });

  it('reads the tables as the parse layer does (port map row 8)', () => {
    // A row that does not end with "|" is a row of the table; the checker read only lines that start and end with it.
    expect(judged('# T\n\n| a | b |\n| --- | --- |\n| 1 | 2 | 3\n')).toEqual(['5 doc-table-width table has 3 cells, expected 2']);
    // Each row against the header; the checker compared a line with the one before it (and so reported a run once).
    expect(judged('# T\n\n| a | b |\n| --- | --- |\n| 1 | 2 | 3 |\n| 1 | 2 | 3 |\n')).toEqual([
      '5 doc-table-width table has 3 cells, expected 2',
      '6 doc-table-width table has 3 cells, expected 2',
    ]);
    // A delimiter row of another width makes no table; the checker reported its line.
    expect(judged('# T\n\n| a | b |\n| --- | --- | --- |\n')).toEqual([]);
    // Tables in block quotes and list items are read; in code they are not.
    expect(judged('# T\n\n> | a | b |\n> | --- | --- |\n> | 1 |\n\n```\n| a | b |\n| --- | --- |\n| 1 |\n```\n')).toEqual(['5 doc-table-width table has 1 cells, expected 2']);
  });
});

describe('the run', () => {
  it('judges the documents of the commit read, not a head read as history', async () => {
    const tmp = tempDir('pages');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      const rev = commitFiles(dir, { 'README.md': '# R\n', 'docs/a.md': 'no title \n', 'atlas/x.md': 'no title \n' }, 'first');
      const run = async (history: boolean) => {
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') }, revs: { 'casxi-build': rev } });
        try {
          return await withTableSpec(tableSpec(), async () => {
            const docs = new Map([['README.md', '# R\n'], ['docs/a.md', 'no title \n']]);
            return (await extractPages(opened.ctx!, docs)).diagnostics.map(d => `${d.src?.path}:${d.src?.line ?? '-'} ${d.code}`);
          }, history);
        } finally {
          opened.close();
        }
      };
      expect(await run(false)).toEqual(['docs/a.md:1 doc-trailing-whitespace', 'docs/a.md:- doc-title-count']);
      expect(await run(true)).toEqual([]);
    } finally {
      tmp.remove();
    }
  });
});

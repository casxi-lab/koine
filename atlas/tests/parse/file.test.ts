// The parse layer's entry for one file (parse/file.ts) on the samples in tests/fixtures/parse/:
// results as GFM and github-slugger give them (what GitHub renders and anchors), and YAML 1.2.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { cachePath } from '../../extractor/lib/cache.ts';
import { blobId, cacheVersion, fileKind, parseFile, parseFileCached } from '../../parse/file.ts';
import { PARSE_VERSION, type MarkdownFacts, type TsvFacts } from '../../shared/parse.ts';
import { tempDir } from '../lib/temp-repo.ts';

const sample = (name: string) => readFileSync(new URL(`../fixtures/parse/${name}`, import.meta.url));
const md = (name: string) => parseFile(name, sample(name)) as MarkdownFacts & { blob: string };

describe('kinds and blobs', () => {
  it('parses .md anywhere and .tsv at the top or under progress/data/', () => {
    expect(['a.md', 'docs/x/y.md', 'x.tsv', 'progress/data/koine-0.3/x.tsv', 'atlas/x.tsv', 'progress/x.tsv', 'a.md.txt', 'README'].map(fileKind))
      .toEqual(['markdown', 'markdown', 'tsv', 'tsv', 'other', 'other', 'other', 'other']);
  });

  it('gives git blob ids', () => {
    // `printf 'a\n' | git hash-object --stdin` and the empty blob.
    expect(blobId(new TextEncoder().encode('a\n'))).toBe('78981922613b2afb6025042ff6bd878ac1994e85');
    expect(blobId(new Uint8Array())).toBe('e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
    expect(parseFile('a.bin', new Uint8Array([0, 1, 2]))).toEqual({
      path: 'a.bin', blob: blobId(new Uint8Array([0, 1, 2])), bytes: 3, tracked: true, kind: 'other',
    });
  });
});

describe('headings (0.2 DD-147: the five kinds)', () => {
  const h = md('headings.md').headings;
  const at = (line: number) => h.find(x => x.line === line)!;
  it('reads emphasis with _ as its rendered text', () => {
    expect(at(3)).toMatchObject({ text: 'a b c', raw: 'a _b_ c', anchor: 'a-b-c', setext: false });
  });

  it('reads an HTML entity as the character it stands for', () => {
    expect(at(5)).toMatchObject({ text: 'a & b', raw: 'a &amp; b', anchor: 'a--b', setext: false });
  });

  it('reads a reference link in a heading as its link text', () => {
    expect(at(7)).toMatchObject({ text: 'see the page', raw: 'see [the page][ref]', anchor: 'see-the-page', setext: false });
  });

  it('reads setext headings, with their underline line', () => {
    expect([at(11), at(14)].map(x => [x.depth, x.text, x.line, x.endLine, x.setext, x.anchor])).toEqual([
      [2, 'Setext two', 11, 12, true, 'setext-two'],
      [1, 'Setext one', 14, 15, true, 'setext-one'],
    ]);
  });

  it('reads headings in a block quote and in a list item; indented code outside a container is not one', () => {
    expect([at(17), at(19)].map(x => [x.depth, x.text, x.anchor])).toEqual([[2, 'In a quote', 'in-a-quote'], [2, 'In a list item', 'in-a-list-item']]);
    expect(h.some(x => x.line === 23)).toBe(false);
  });

  it('gives every heading in document order, with its anchor', () => {
    expect(h.map(x => [x.depth, x.text, x.line, x.endLine, x.setext])).toEqual([
      [1, 'Headings', 1, 1, false],
      [2, 'a b c', 3, 3, false],
      [2, 'a & b', 5, 5, false],
      [2, 'see the page', 7, 7, false],
      [2, 'Setext two', 11, 12, true],
      [1, 'Setext one', 14, 15, true],
      [2, 'In a quote', 17, 17, false],
      [2, 'In a list item', 19, 19, false],
    ]);
    expect(h.map(x => x.anchor)).toEqual(['headings', 'a-b-c', 'a--b', 'see-the-page', 'setext-two', 'setext-one', 'in-a-quote', 'in-a-list-item']);
  });

  it('opens sections at headings of the top level only', () => {
    expect(md('headings.md').sections).toEqual([
      { heading: 0, line: 1, endLine: 12 },
      { heading: 1, line: 3, endLine: 3, parent: 0 },
      { heading: 2, line: 5, endLine: 5, parent: 0 },
      { heading: 3, line: 7, endLine: 9, parent: 0 },
      { heading: 4, line: 11, endLine: 12, parent: 0 },
      { heading: 5, line: 14, endLine: 23 },
    ]);
  });
});

describe('tables', () => {
  const [t] = md('tables.md').tables;
  it('gives the header and the rows with their lines and section; a short row keeps the cells it has', () => {
    expect(t).toMatchObject({ line: 3, endLine: 7, section: 0 });
    expect(t.header).toEqual({ line: 3, cells: [{ raw: 'Kind', plain: 'Kind' }, { raw: 'Cell', plain: 'Cell' }] });
    expect(t.rows.map(r => [r.line, r.cells.length])).toEqual([[5, 2], [6, 2], [7, 1]]);
    expect(t.rows[2].cells).toEqual([{ raw: 'short', plain: 'short' }]);
  });

  it('keeps an escaped pipe in its cell', () => {
    expect(t.rows[0]).toEqual({ line: 5, cells: [{ raw: 'escaped', plain: 'escaped' }, { raw: 'a \\| b', plain: 'a | b' }] });
  });

  it('keeps an escaped pipe in inline code in its cell, as a pipe in the code', () => {
    expect(t.rows[1]).toEqual({ line: 6, cells: [{ raw: 'code', plain: 'code' }, { raw: '`c \\| d`', plain: 'c | d' }] });
  });
});

describe('links (0.2 DD-150: the two kinds)', () => {
  const links = md('links.md').links;
  it('reads an e-mail autolink as a mailto: link', () => {
    expect(links[0]).toEqual({ url: 'mailto:kosmo@example.com', text: 'kosmo@example.com', raw: 'kosmo@example.com', line: 3 });
  });

  it('reads a defined shortcut reference inside brackets as the first link there', () => {
    expect(links.slice(1)).toEqual([{ url: 'https://example.com/s', text: 's', raw: '[s]', line: 5 }]);
  });

  it('resolves reference links through their definitions', () => {
    expect(md('headings.md').links).toEqual([{ url: 'https://example.com/page', text: 'the page', raw: '[the page][ref]', line: 7 }]);
  });
});

describe('front matter: YAML 1.2, where YAML 1.1 (PyYAML) reads otherwise', () => {
  const fm = md('yaml.md').frontMatter!;
  it('reads the block of the sample', () => {
    expect(fm).toEqual({
      endLine: 7,
      data: { date: '2026-12-03', yes_word: 'yes', no_word: 'no', mode: 755, octal: 12 },
      dates: ['date'],
    });
  });

  it('keeps a date as a string (YAML 1.1: a date)', () => {
    expect(fm.data!.date).toBe('2026-12-03');
  });

  // docs/governance/metadata.md#块的写法: an unquoted date is a date under both readings, a quoted one a
  // string under both; `dates` keeps what YAML 1.1 judges by type ("the date is written without quotes").
  it('lists the keys of the dates written without quotes, as YAML 1.1 reads them (D3)', () => {
    const fmOf = (block: string) => (parseFile('a.md', `---\n${block}---\n`) as MarkdownFacts).frontMatter!;
    const a = fmOf('date: 2026-12-03\ndate_end: "2026-12-04"\nkind: start\n');
    expect(a.data).toEqual({ date: '2026-12-03', date_end: '2026-12-04', kind: 'start' });
    expect(a.dates).toEqual(['date']);
    // Not a calendar day: YAML 1.1 rejects the block (a date out of range); 1.2 reads a string that is no date.
    expect(fmOf("date: 2026-02-30\n").dates).toBeUndefined();
    expect(fmOf("date: 2026-2-3\n").dates).toBeUndefined();
    // A date in a list or in a quoted scalar is not one of `dates`; neither is a single-quoted one.
    expect(fmOf("baseline: [2026-12-03]\nnote: '2026-12-03'\n").dates).toBeUndefined();
  });

  it('judges yes, no and a leading zero as YAML 1.2 does, where 1.1 judges otherwise (D3)', () => {
    const fmOf = (block: string) => (parseFile('a.md', `---\n${block}---\n`) as MarkdownFacts).frontMatter!;
    // `closes: yes` is true in 1.1 but a string in 1.2: not the boolean a close record's `closes` is.
    expect(fmOf('closes: yes\n').data!.closes).toBe('yes');
    expect(fmOf('closes: true\n').data!.closes).toBe(true);
    // `batch: 010` is 8 in 1.1 (octal) but 10 in 1.2; `0o10` is 8 in 1.2 but a string in 1.1.
    expect(fmOf('batch: 010\n').data!.batch).toBe(10);
    expect(fmOf('batch: 0o10\n').data!.batch).toBe(8);
  });

  it('keeps yes and no as strings (YAML 1.1: true and false)', () => {
    expect([fm.data!.yes_word, fm.data!.no_word]).toEqual(['yes', 'no']);
  });

  it('reads 0755 as decimal 755 and 0o14 as octal 12 (YAML 1.1: octal 493 and the string "0o14")', () => {
    expect([fm.data!.mode, fm.data!.octal]).toEqual([755, 12]);
  });

  it('gives the file line of a parse error', () => {
    // File line 3 holds the repeated key.
    expect((parseFile('a.md', '---\na: 1\na: 2\n---\n') as MarkdownFacts).frontMatter).toEqual({
      endLine: 4, error: 'Map keys must be unique', errorLine: 3,
    });
  });

  it('reports an unterminated block and forbidden features', () => {
    expect((parseFile('a.md', '---\nkind: start\n') as MarkdownFacts).frontMatter).toEqual({
      error: 'front matter is not terminated by a `---` line', errorLine: 1,
    });
    expect((parseFile('a.md', '---\na: &x 1\nb: *x\n---\n') as MarkdownFacts).frontMatter).toMatchObject({
      endLine: 4, data: { a: 1, b: 1 }, warnings: ['anchor', 'alias'],
    });
    expect((parseFile('a.md', '# no front matter\n') as MarkdownFacts).frontMatter).toBeUndefined();
  });
});

describe('list items', () => {
  it('gives markers, numbers, task boxes and nesting', () => {
    expect(md('yaml.md').listItems.map(i => [i.line, i.marker, i.number, i.checked, i.depth, i.raw])).toEqual([
      [11, '-', undefined, undefined, 0, 'one\n- one.a'],
      [12, '-', undefined, undefined, 1, 'one.a'],
      [13, '-', undefined, true, 0, 'two'],
      [15, '1.', 1, undefined, 0, 'first'],
      [16, '2)', 2, undefined, 0, 'second'],
    ]);
  });
});

describe('TSV', () => {
  it('reads the header and the non-blank rows with their lines', () => {
    expect(parseFile('progress/data/rows.tsv', sample('rows.tsv'))).toMatchObject({
      kind: 'tsv',
      header: ['code', 'source', 'finding'],
      rows: [
        { line: 2, cells: ['repo-missing', '-', 'DD-116'] },
        { line: 4, cells: ['active-slot-mismatch', 'casxi-build:progress/projects/koine-0.3.md', 'DD-185'] },
      ],
    } satisfies Partial<TsvFacts>);
    expect(parseFile('x.tsv', '')).toMatchObject({ kind: 'tsv', header: [], rows: [] });
  });
});

describe('the cached entry', () => {
  const tmp = tempDir('parse-cache');
  const saved = process.env.ATLAS_CACHE;
  process.env.ATLAS_CACHE = join(tmp.dir, 'cache');
  afterAll(() => {
    if (saved === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = saved;
    tmp.remove();
  });

  it('computes the facts once per blob and parse-layer version, and returns what parseFile returns', async () => {
    let parsed = 0;
    const content = sample('tables.md');
    const first = await parseFileCached('a/t.md', content, false, () => parsed++);
    const second = await parseFileCached('b/other-name.md', content, true, () => parsed++);
    expect(parsed).toBe(1);
    expect(first).toEqual(parseFile('a/t.md', content, false));
    expect(second).toEqual(parseFile('b/other-name.md', content, true));
    expect(cacheVersion('markdown')).toBe(`parse-${PARSE_VERSION}:markdown`);
    expect(existsSync(cachePath('parse', first.blob, cacheVersion('markdown'))!)).toBe(true);
    // The same bytes read as another kind are another entry; files of kind other are not cached.
    await parseFileCached('progress/data/t.tsv', content, true, () => parsed++);
    await parseFileCached('t.txt', content, true, () => parsed++);
    expect(parsed).toBe(2);
  });
});

describe('encoding', () => {
  it('keeps a byte order mark, so a block after it is not front matter', () => {
    const f = parseFile('a.md', new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('---\na: 1\n---\n# T\n')])) as MarkdownFacts;
    expect(f.frontMatter).toBeUndefined();
  });
});

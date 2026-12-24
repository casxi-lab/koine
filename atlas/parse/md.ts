// Markdown helpers on unified + remark-parse + remark-gfm + remark-math.
//
// Parse once per text (`parseMd`), then ask the returned `MdDoc` for headings, sections, tables,
// links, header bullets and list items. Everything carries 1-based line numbers of the original
// text, and every "raw" string is sliced from the source by node positions, so `<br>`, backticks,
// `$…$` and links stay exactly as written (parsers need raw Markdown; `plain` fields hold the
// rendered text). A YAML front matter block (parse/frontmatter.ts) is masked with blank lines before
// parsing, so line numbers stay those of the file and the block never turns into a setext heading.
//
// Table cells are split by GFM, which splits on every unescaped `|` (also inside code spans and
// math), like casxi-build's checker (`re.split(r"(?<!\\)\|", line)`). Rows keep the cells they
// have: a short row has fewer cells than the header, a long row more (compare with
// `headers.length` to report drift).

import type { Nodes, Root } from 'mdast';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { frontMatterSpan, splitFrontMatter, type FrontMatter } from './frontmatter.ts';
import { createSlugger } from './slug.ts';
import { remarkSyntax } from './syntax.ts';
import { headingText, plainOf } from './text.ts';

export { headingText, plainOf };

const processor = unified().use(remarkParse).use(remarkSyntax).freeze();

/** One heading (any depth, also inside containers), in document order. */
export interface MdHeading {
  depth: number;
  /** Plain heading text (what GitHub renders and slugs). */
  text: string;
  /** Raw Markdown of the heading content (without the `#` marks). */
  raw: string;
  line: number;
  endLine: number;
  /** GitHub anchor, with `-1`, `-2` suffixes for repeated headings. */
  anchor: string;
  /** A setext heading (text over a `===` or `---` line): it spans two or more lines. */
  setext: boolean;
  /**
   * An ATX heading that opens its line: at most three spaces before its `#`, so not after a quote
   * mark or a list marker on the same line.
   */
  atxLine: boolean;
}

/** A link (inline, autolink, or reference resolved through its definition). */
export interface MdLink {
  url: string;
  /** Plain link text. */
  text: string;
  title?: string;
  line: number;
  /** Raw Markdown of the whole link. */
  raw: string;
}

export interface MdRow {
  line: number;
  /** Raw Markdown of each cell, trimmed, without the separating pipes. */
  cells: string[];
  /** Plain text of each cell (`<br>` becomes a newline, markup is dropped). */
  plain: string[];
  /** Links in the row; `cell` is the index of the cell that holds the link. */
  links: (MdLink & { cell: number })[];
}

export interface MdTable {
  line: number;
  endLine: number;
  /** Plain header texts. */
  headers: string[];
  /** Raw header cells. */
  headersRaw: string[];
  rows: MdRow[];
  /** Heading texts of the enclosing sections, outermost first (empty before the first heading). */
  sectionPath: string[];
  /** Innermost enclosing section. */
  section?: MdSection;
  /** Index of the first header equal to `h` (string, after trimming) or matching it (RegExp); -1 when absent. */
  col(h: string | RegExp): number;
  /** Raw cell of `row` under header `h`; undefined when the header or the cell is missing. */
  get(row: MdRow, h: string | RegExp): string | undefined;
  /** Plain cell of `row` under header `h`. */
  getPlain(row: MdRow, h: string | RegExp): string | undefined;
}

export interface MdListItem {
  line: number;
  endLine: number;
  /** Raw item text without the marker; continuation lines dedented by the marker width. */
  raw: string;
  /** Plain text (blocks joined by newlines). */
  text: string;
  /** The marker as written: "-", "*", "1.", "2)". */
  marker: string;
  ordered: boolean;
  /** Number of an ordered item (list start + index). */
  number?: number;
  /** Task-list state (`- [x]`), when present. */
  checked?: boolean;
  /** 0 for items of a top-level list, 1 for their sub-items, … */
  depth: number;
}

export interface HeaderBullet {
  /** Plain label before the first full-width colon `：` ("" when the item has no colon). */
  label: string;
  /** Raw label as written (e.g. `**性质**`). */
  labelRaw: string;
  /** Raw value after the colon (leading whitespace trimmed), with continuation lines and nested sub-bullets (dedented). */
  value: string;
  line: number;
  endLine: number;
}

/**
 * A run of the text from index `start` of line `line` to index `end` (exclusive) of line `endLine`:
 * lines 1-based, indices 0-based in the line's text (UTF-16 code units, as `MdDoc.lines` holds it).
 */
export interface MdRange {
  line: number;
  start: number;
  endLine: number;
  end: number;
}

/** A block of the top level of the document. */
export interface MdBlock {
  /** The mdast node type: `heading`, `paragraph`, `table`, `list`, `blockquote`, `code`, `html`, … */
  type: string;
  line: number;
  endLine: number;
}

export type SectionMatch = string | RegExp;
export type TableQuery = {
  /** A section (by heading text, RegExp or object) the table must be inside, at any depth. */
  inSection?: SectionMatch | MdSection;
  /** Headers the table must have (all of them, any order, exact plain text) or a predicate. */
  headers: string[] | ((headers: string[]) => boolean);
};

/** A heading and the lines it governs: up to the next heading of the same or a higher level. */
export class MdSection {
  readonly children: MdSection[] = [];
  /** Last non-blank line of the section (set once the following heading is known). */
  endLine = 0;

  constructor(
    private readonly doc: MdDoc,
    readonly heading: MdHeading,
    readonly parent: MdSection | undefined,
  ) {}

  get depth(): number { return this.heading.depth; }
  get title(): string { return this.heading.text; }
  get anchor(): string { return this.heading.anchor; }
  /** Line of the heading. */
  get line(): number { return this.heading.line; }
  /** First line after the heading. */
  get bodyLine(): number { return this.heading.endLine + 1; }
  /** Heading titles from the outermost section down to this one. */
  get path(): string[] {
    const out: string[] = [];
    for (let s: MdSection | undefined = this; s; s = s.parent) out.unshift(s.title);
    return out;
  }
  /** Raw text of the section, heading included. */
  get raw(): string { return this.doc.slice(this.line, this.endLine); }
  /** Raw text after the heading (may be empty). */
  get body(): string { return this.bodyLine <= this.endLine ? this.doc.slice(this.bodyLine, this.endLine) : ''; }
  contains(line: number): boolean { return line >= this.line && line <= this.endLine; }
}

function matches(text: string, m: SectionMatch): boolean {
  return typeof m === 'string' ? text.trim() === m.trim() : m.test(text);
}

/** Plain text of a raw Markdown fragment (for example a table cell). */
export function plainText(rawMd: string): string {
  return plainOf(processor.parse(rawMd)).trim();
}

/** Visit every node in document order (parents before children). */
function walk(node: Nodes, fn: (n: Nodes) => void): void {
  fn(node);
  if ('children' in node) for (const c of node.children as Nodes[]) walk(c, fn);
}

/**
 * walk, with the start line of the node or, for a node without a source position, of its nearest
 * ancestor that has one: remark-gfm's literal-autolink transform inserts links without positions
 * (`（www.example.com` after full-width punctuation, which the tokenizer does not take as a link).
 */
function walkLines(node: Nodes, fn: (n: Nodes, line: number) => void, line = 0): void {
  const own = node.position?.start.line ?? line;
  fn(node, own);
  if ('children' in node) for (const c of node.children as Nodes[]) walkLines(c, fn, own);
}

const MARKER = /^([-*+]|\d{1,9}[.)])([ \t]+|(?=\n|$))/;
const TASK_BOX = /^\[[ xX]\][ \t]+/;
const HTML_ANCHOR = /<a\s+[^>]*(?:id|name)=["']([^"']+)/g;

export class MdDoc {
  /** The text as given (front matter included). */
  readonly text: string;
  /** Original lines (1-based line n is lines[n - 1]). */
  readonly lines: string[];
  /** Line of the front matter's closing `---` (the block spans lines 1 to it); 0 without a block. */
  readonly frontMatterEnd: number;
  readonly headings: MdHeading[] = [];
  /** Heading anchors plus explicit `<a id|name="…">` anchors. */
  readonly anchors = new Set<string>();

  private readonly source: string;
  private tree?: Root;
  private fm?: FrontMatter;
  private top: MdSection[] = [];
  private flat: MdSection[] = [];
  private tablesCache?: MdTable[];
  private definitions = new Map<string, { url: string; title?: string }>();

  constructor(text: string) {
    this.text = text;
    this.lines = text.split('\n').map(l => (l.endsWith('\r') ? l.slice(0, -1) : l));
    const span = frontMatterSpan(text);
    this.frontMatterEnd = span ? span.endLine : 0;
    this.source = span ? '\n'.repeat(span.endLine) + text.slice(span.bodyStart) : text;
    this.index();
  }

  /** The parsed tree (front matter masked as blank lines): parsed on first use, and again after `dropTree`. */
  get root(): Root {
    return (this.tree ??= processor.parse(this.source));
  }

  /**
   * Let go of the tree, much the largest part of a document, for a document that is kept: the headings, sections and
   * tables are made from it first, and what else is asked of the document parses its text again.
   */
  dropTree(): void {
    this.tables();
    this.tree = undefined;
  }

  /** Front matter split (parsed on first use). */
  get frontMatter(): FrontMatter {
    return (this.fm ??= splitFrontMatter(this.text));
  }

  /** Plain text of the first H1, if any. */
  get title(): string | undefined {
    return this.headings.find(h => h.depth === 1)?.text;
  }

  /** Raw source of a node of `root`. */
  rawOf(node: Nodes): string {
    const p = node.position;
    return p ? this.source.slice(p.start.offset, p.end.offset) : '';
  }

  /** Line `n` (1-based) of the original text; "" when out of range. */
  textOfLine(n: number): string {
    return this.lines[n - 1] ?? '';
  }

  /** Raw lines `line`..`endLine` (inclusive) of the original text. */
  slice(line: number, endLine: number): string {
    return this.lines.slice(Math.max(0, line - 1), Math.max(0, endLine)).join('\n');
  }

  /** Top-level sections (usually the H1). */
  sections(): MdSection[] {
    return this.top;
  }

  /** All sections in document order. */
  allSections(): MdSection[] {
    return this.flat;
  }

  /** First section whose heading text equals `match` (or matches the RegExp), optionally at `depth`. */
  section(match: SectionMatch, depth?: number): MdSection | undefined {
    return this.flat.find(s => (depth === undefined || s.depth === depth) && matches(s.title, match));
  }

  /** Innermost section containing `line`. */
  sectionAt(line: number): MdSection | undefined {
    let found: MdSection | undefined;
    for (const s of this.flat) {
      if (s.line > line) break;
      if (s.contains(line)) found = s;
    }
    return found;
  }

  /** Tables in document order, optionally only those inside `within`. */
  tables(within?: MdSection): MdTable[] {
    const all = (this.tablesCache ??= this.buildTables());
    return within ? all.filter(t => within.contains(t.line)) : all;
  }

  findTables(q: TableQuery): MdTable[] {
    const want = q.headers;
    const headerOk = typeof want === 'function'
      ? want
      : (hs: string[]) => want.every(w => hs.some(h => h.trim() === w.trim()));
    const inSection = q.inSection;
    return this.tables().filter(t => {
      if (inSection !== undefined) {
        if (inSection instanceof MdSection) {
          if (!inSection.contains(t.line)) return false;
        } else if (!t.sectionPath.some(p => matches(p, inSection))) return false;
      }
      return headerOk(t.headers);
    });
  }

  findTable(q: TableQuery): MdTable | undefined {
    return this.findTables(q)[0];
  }

  /**
   * Where the document's links point, as written: each inline link and autolink, and each reference
   * definition (`[x]: url`; a reference link names no destination of its own), in document order.
   */
  destinations(): { url: string; line: number; definition: boolean }[] {
    const out: { url: string; line: number; definition: boolean }[] = [];
    walkLines(this.root, (n, line) => {
      if (n.type === 'link' || n.type === 'definition') out.push({ url: n.url, line, definition: n.type === 'definition' });
    });
    return out;
  }

  /** Links in document order, optionally only those inside `within` (a section or a line range). */
  links(within?: MdSection | { line: number; endLine: number }): MdLink[] {
    const out: MdLink[] = [];
    walkLines(this.root, (n, line) => {
      const link = this.linkOf(n, line);
      if (link && (!within || (link.line >= within.line && link.line <= within.endLine))) out.push(link);
    });
    return out;
  }

  /**
   * The `- 标签：值` bullets between the H1 and the first H2 (the header block of ADRs, records,
   * status pages and proposals). Items of every list in that region, in order.
   */
  headerBullets(): HeaderBullet[] {
    const h1 = this.root.children.findIndex(n => n.type === 'heading' && n.depth === 1);
    const out: HeaderBullet[] = [];
    for (let i = h1 + 1; i < this.root.children.length; i++) {
      const n = this.root.children[i];
      if (n.type === 'heading' && n.depth <= 2) break;
      if (n.type !== 'list') continue;
      for (const item of n.children) {
        const { raw } = this.itemRaw(item);
        const colon = raw.indexOf('：');
        const firstBreak = raw.indexOf('\n');
        const inFirstLine = colon !== -1 && (firstBreak === -1 || colon < firstBreak);
        const labelRaw = inFirstLine ? raw.slice(0, colon).trim() : '';
        let value = inFirstLine ? raw.slice(colon + 1) : raw;
        // `**标签：**值`: the colon sits inside the bold span; drop the closing marks from the value.
        const open = /^(\*\*|__)/.exec(labelRaw)?.[1];
        if (open && !labelRaw.slice(2).includes(open) && value.startsWith(open)) value = value.slice(2);
        value = value.trimStart();
        out.push({
          label: inFirstLine ? plainText(labelRaw).replace(/^[*_]+|[*_]+$/g, '').trim() : '',
          labelRaw,
          value,
          line: item.position!.start.line,
          endLine: item.position!.end.line,
        });
      }
    }
    return out;
  }

  /**
   * Items of the lists that start inside `within` (the whole document when omitted). Only
   * top-level lists (not lists nested in other blocks) are considered; `nested: true` adds their
   * sub-items (depth ≥ 1) after each parent item.
   */
  listItems(within?: MdSection, opts: { nested?: boolean } = {}): MdListItem[] {
    const out: MdListItem[] = [];
    const visitList = (list: Extract<Nodes, { type: 'list' }>, depth: number) => {
      const start = list.start ?? 1;
      list.children.forEach((item, i) => {
        const { raw, marker } = this.itemRaw(item);
        out.push({
          line: item.position!.start.line,
          endLine: item.position!.end.line,
          raw,
          text: plainOf(item).trim(),
          marker,
          ordered: list.ordered === true,
          number: list.ordered ? start + i : undefined,
          checked: item.checked ?? undefined,
          depth,
        });
        if (opts.nested) {
          for (const c of item.children) if (c.type === 'list') visitList(c, depth + 1);
        }
      });
    };
    for (const n of this.root.children) {
      if (n.type !== 'list') continue;
      if (within && !within.contains(n.position!.start.line)) continue;
      visitList(n, 0);
    }
    return out;
  }

  /**
   * The blocks of the top level of the document (headings, paragraphs, tables, lists, block quotes,
   * code, …), in order, each with its first and last line.
   */
  blocks(): MdBlock[] {
    return this.root.children.map(n => ({ type: n.type, line: n.position!.start.line, endLine: n.position!.end.line }));
  }

  /**
   * The fenced code blocks (```` ``` ```` or `~~~`, at any depth), each from its opening fence line to
   * its closing one; a block left open runs to the end of its container.
   */
  fencedCode(): { line: number; endLine: number }[] {
    const out: { line: number; endLine: number }[] = [];
    walk(this.root, n => {
      if (n.type !== 'code' || !n.position) return;
      const at = n.position.start.offset ?? 0;
      if (/^(`{3}|~{3})/.test(this.source.slice(at, at + 3))) {
        out.push({ line: n.position.start.line, endLine: n.position.end.line });
      }
    });
    return out;
  }

  /**
   * The lines of the blocks of these types at any depth (`code`: fenced and indented code blocks;
   * `blockquote`: block quotes), each block from its first line to its last: a fenced block with its
   * fences, a block quote with its lazy continuation lines.
   */
  blockLines(...types: ('code' | 'blockquote')[]): Set<number> {
    const want = new Set<string>(types);
    const out = new Set<number>();
    walk(this.root, n => {
      if (!want.has(n.type) || !n.position) return;
      for (let l = n.position.start.line; l <= n.position.end.line; l++) out.add(l);
    });
    return out;
  }

  /** The inline code spans (at any depth, table cells too), each with its backticks, in document order. */
  codeSpans(): MdRange[] {
    const starts: number[] = [0];
    for (let i = 0; i < this.source.length; i++) if (this.source[i] === '\n') starts.push(i + 1);
    // An offset of `source` as a line and an index in it (after the front matter, its lines are the text's).
    const at = (offset: number): [number, number] => {
      let lo = 0, hi = starts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (starts[mid] <= offset) lo = mid;
        else hi = mid - 1;
      }
      return [lo + 1, offset - starts[lo]];
    };
    const out: MdRange[] = [];
    walk(this.root, n => {
      if (n.type !== 'inlineCode' || n.position?.start.offset === undefined || n.position.end.offset === undefined) return;
      const [line, start] = at(n.position.start.offset), [endLine, end] = at(n.position.end.offset);
      out.push({ line, start, endLine, end });
    });
    return out;
  }

  // ---- internals ----

  private index(): void {
    const slug = createSlugger();
    walk(this.root, n => {
      if (n.type === 'definition') {
        const id = n.identifier.toLowerCase();
        if (!this.definitions.has(id)) this.definitions.set(id, { url: n.url, title: n.title ?? undefined });
      } else if (n.type === 'html') {
        for (const m of n.value.matchAll(HTML_ANCHOR)) this.anchors.add(m[1]);
      } else if (n.type === 'heading') {
        const text = headingText(n);
        const first = n.children[0]?.position, last = n.children[n.children.length - 1]?.position;
        const raw = first && last ? this.source.slice(first.start.offset, last.end.offset) : '';
        const start = n.position!.start;
        const setext = n.position!.end.line > start.line;
        const before = this.textOfLine(start.line).slice(0, start.column - 1);
        const h: MdHeading = {
          depth: n.depth, text, raw, line: start.line, endLine: n.position!.end.line, anchor: slug(text),
          setext, atxLine: !setext && / {0,3}/.exec(before)?.[0] === before,
        };
        this.headings.push(h);
        this.anchors.add(h.anchor);
      }
    });

    // Sections from top-level headings only.
    const stack: MdSection[] = [];
    const close = (s: MdSection, nextLine: number) => {
      let end = nextLine - 1;
      while (end > s.heading.endLine && this.textOfLine(end).trim() === '') end--;
      s.endLine = end;
    };
    const tops = new Set(this.root.children.filter(c => c.type === 'heading').map(c => c.position!.start.line));
    for (const h of this.headings) {
      if (!tops.has(h.line)) continue;
      while (stack.length > 0 && stack[stack.length - 1].depth >= h.depth) close(stack.pop()!, h.line);
      const parent = stack[stack.length - 1];
      const s = new MdSection(this, h, parent);
      (parent ? parent.children : this.top).push(s);
      this.flat.push(s);
      stack.push(s);
    }
    const lastLine = this.lines.length + 1;
    while (stack.length > 0) close(stack.pop()!, lastLine);
  }

  /** `line`: the node's own start line, or its nearest positioned ancestor's (see walkLines). */
  private linkOf(n: Nodes, line: number): MdLink | undefined {
    if (n.type === 'link') {
      return { url: n.url, text: plainOf(n).trim(), title: n.title ?? undefined, line, raw: this.rawOf(n) || plainOf(n) };
    }
    if (n.type === 'linkReference') {
      const def = this.definitions.get(n.identifier.toLowerCase());
      if (!def) return undefined;
      return { url: def.url, text: plainOf(n).trim(), title: def.title, line, raw: this.rawOf(n) || plainOf(n) };
    }
    return undefined;
  }

  /** Raw text of a list item without its marker (and task box), continuation lines dedented. */
  private itemRaw(item: Extract<Nodes, { type: 'listItem' }>): { raw: string; marker: string } {
    const text = this.rawOf(item);
    const m = MARKER.exec(text);
    if (!m) return { raw: text, marker: '' };
    // Continuation lines are indented to the item's content column: item column + marker width.
    const width = item.position!.start.column - 1 + m[1].length + (m[2].length > 0 ? m[2].length : 1);
    let rest = text.slice(m[0].length);
    if (item.checked !== null && item.checked !== undefined) rest = rest.replace(TASK_BOX, '');
    const indent = ' '.repeat(width);
    const lines = rest.split('\n');
    const raw = [lines[0], ...lines.slice(1).map(l => (l.startsWith(indent) ? l.slice(width) : l.replace(/^[ \t]+/, '')))].join('\n');
    return { raw: raw.replace(/\s+$/, ''), marker: m[1] };
  }

  private buildTables(): MdTable[] {
    const out: MdTable[] = [];
    walk(this.root, n => {
      if (n.type !== 'table') return;
      const [head, ...body] = n.children;
      if (!head) return;
      const rowOf = (r: typeof head): MdRow => {
        const cells: string[] = [], plain: string[] = [], links: MdRow['links'] = [];
        r.children.forEach((c, i) => {
          cells.push(this.cellRaw(c, i === r.children.length - 1));
          plain.push(plainOf(c).trim());
          walkLines(c, (x, line) => {
            const l = this.linkOf(x, line);
            if (l) links.push({ ...l, cell: i });
          });
        });
        return { line: r.position!.start.line, cells, plain, links };
      };
      const h = rowOf(head);
      const line = n.position!.start.line;
      const section = this.sectionAt(line);
      out.push(makeTable({
        line,
        endLine: n.position!.end.line,
        headers: h.plain,
        headersRaw: h.cells,
        rows: body.map(rowOf),
        sectionPath: section ? section.path : [],
        section,
      }));
    });
    return out;
  }

  /** Raw cell content: the node's source without the separating pipes, trimmed. */
  private cellRaw(cell: Nodes, last: boolean): string {
    let s = this.rawOf(cell);
    if (s.startsWith('|')) s = s.slice(1);
    if (last) {
      const t = s.replace(/[ \t]+$/, '');
      if (t.endsWith('|') && !t.endsWith('\\|')) s = t.slice(0, -1);
    }
    return s.trim();
  }
}

function makeTable(t: Omit<MdTable, 'col' | 'get' | 'getPlain'>): MdTable {
  const col = (h: string | RegExp) => t.headers.findIndex(x => (typeof h === 'string' ? x.trim() === h.trim() : h.test(x)));
  return {
    ...t,
    col,
    get: (row, h) => {
      const i = col(h);
      return i === -1 ? undefined : row.cells[i];
    },
    getPlain: (row, h) => {
      const i = col(h);
      return i === -1 ? undefined : row.plain[i];
    },
  };
}

/** Parse Markdown once; see MdDoc for the helpers. */
export function parseMd(text: string): MdDoc {
  return new MdDoc(text);
}

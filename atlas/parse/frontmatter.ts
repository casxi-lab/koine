// YAML front matter (koine's docs/governance/metadata.md#块的写法).
//
// The block starts at line 1 with `---` and ends at the next line that is exactly `---`. Its
// content is YAML parsed with the `yaml` package (YAML 1.2 core schema: `2026-11-11` stays a string,
// `yes` stays a string, `0755` is decimal; PyYAML's 1.1 scalars are not reproduced). Dates are
// normalised to "YYYY-MM-DD" strings. The one 1.1 type the metadata rules rely on, a date written
// without quotes, is kept beside the value: `dates` lists the top-level keys whose value is a plain
// (unquoted) scalar `YYYY-MM-DD` that is a calendar day, which YAML 1.1 reads as a date; a quoted
// one is a string in both (docs/governance/metadata.md#块的写法). Parse errors never throw: they come
// back in `error`.

import { isAlias, isMap, isNode, isScalar, parseDocument, Scalar, visit } from 'yaml';

export interface FrontMatter {
  /** The parsed mapping; absent when there is no block or it does not parse to a mapping. */
  data?: Record<string, unknown>;
  /** Why the block was rejected (parse error, not a mapping, unterminated block). */
  error?: string;
  /** File line (1-based) of the first parse error, when known. */
  errorLine?: number;
  /** Features docs/governance/metadata.md#块的写法 forbids but YAML accepts (anchors, aliases, tags, comments). */
  warnings?: string[];
  /** Top-level keys whose value is a date written without quotes (YAML 1.1's date), in block order. */
  dates?: string[];
  /** Text after the closing `---` line (the whole text when there is no block). */
  body: string;
  /** File line (1-based) where `body` starts. */
  bodyLine: number;
  /** YAML source between the two `---` lines. */
  raw?: string;
  /** File line of the closing `---` (the block spans lines 1..endLine). */
  endLine?: number;
}

export interface FrontMatterSpan {
  /** Offset where the YAML content starts (after the first line). */
  rawStart: number;
  /** Offset where the closing `---` line starts. */
  rawEnd: number;
  /** Offset of the first character after the closing line (and its newline). */
  bodyStart: number;
  /** File line of the closing `---`. */
  endLine: number;
}

const OPEN = /^---\r?\n/;
const CLOSE = /^---\r?$/m;

/**
 * Locate the block without parsing it. Returns undefined when the text does not start with a
 * `---` line; `null` when it starts with one but no closing line follows.
 */
export function frontMatterSpan(text: string): FrontMatterSpan | null | undefined {
  const open = OPEN.exec(text);
  if (!open) return undefined;
  const rawStart = open[0].length;
  const close = CLOSE.exec(text.slice(rawStart));
  if (!close) return null;
  const rawEnd = rawStart + close.index;
  let bodyStart = rawEnd + close[0].length;
  if (text[bodyStart] === '\n') bodyStart += 1;
  const endLine = countLines(text, rawEnd) + 1;
  return { rawStart, rawEnd, bodyStart, endLine };
}

/** Number of newlines in text[0, end). */
function countLines(text: string, end: number): number {
  let n = 0;
  for (let i = text.indexOf('\n'); i !== -1 && i < end; i = text.indexOf('\n', i + 1)) n++;
  return n;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Whether `s` is `YYYY-MM-DD` and a calendar day (as YAML 1.1's timestamp constructor requires). */
export function isCalendarDay(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** Dates (should a schema produce Date objects) become "YYYY-MM-DD"; everything else is kept. */
function normalise(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (Array.isArray(value)) return value.map(normalise);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalise(v)]));
  }
  if (typeof value === 'string' && DAY.test(value)) return value;
  return value;
}

export function splitFrontMatter(text: string): FrontMatter {
  const span = frontMatterSpan(text);
  if (span === undefined) return { body: text, bodyLine: 1 };
  if (span === null) return { body: text, bodyLine: 1, error: 'front matter is not terminated by a `---` line', errorLine: 1 };

  const raw = text.slice(span.rawStart, span.rawEnd);
  const body = text.slice(span.bodyStart);
  const bodyLine = span.endLine + 1;
  const base = { body, bodyLine, raw, endLine: span.endLine };

  const doc = parseDocument(raw, { prettyErrors: false, uniqueKeys: true });
  if (doc.errors.length > 0) {
    const first = doc.errors[0];
    // `raw` starts on file line 2 (after the opening `---`); linePos is only filled with prettyErrors.
    const offset = first.pos?.[0];
    const line = first.linePos?.[0]?.line
      ?? (offset !== undefined ? raw.slice(0, offset).split('\n').length : undefined);
    return { ...base, error: first.message.split('\n')[0], errorLine: line !== undefined ? line + 1 : undefined };
  }
  const value: unknown = doc.toJS({ maxAliasCount: 100 });
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return { ...base, error: 'front matter is not a mapping' };
  }

  const warnings: string[] = [];
  if (doc.commentBefore || doc.comment) warnings.push('comment');
  visit(doc, (_key, node) => {
    if (isAlias(node)) warnings.push('alias');
    else if (isNode(node)) {
      if (node.anchor) warnings.push('anchor');
      if (node.tag) warnings.push(`tag ${node.tag}`);
      if ((node as { commentBefore?: string | null }).commentBefore || (node as { comment?: string | null }).comment) warnings.push('comment');
    }
  });
  if (/^\s*#/m.test(raw) && !warnings.includes('comment')) warnings.push('comment');

  const dates: string[] = [];
  if (isMap(doc.contents)) {
    for (const pair of doc.contents.items) {
      const v = pair.value;
      if (isScalar(pair.key) && isScalar(v) && v.type === Scalar.PLAIN && typeof v.source === 'string' && isCalendarDay(v.source)) dates.push(String(pair.key.value));
    }
  }
  const data = normalise(value) as Record<string, unknown>;
  return {
    ...base, data,
    ...(warnings.length > 0 ? { warnings: [...new Set(warnings)] } : {}),
    ...(dates.length > 0 ? { dates } : {}),
  };
}

/** A YAML construct of a block that docs/governance/metadata.md#块的写法 restricts, at its file line (the block starts on line 2). */
export interface BlockNode {
  what: 'alias' | 'anchor' | 'tag' | 'nested-block-map' | 'block-scalar' | 'single-quoted' | 'plain' | 'comment';
  line: number;
  /** The source text of a plain scalar that is not a key. */
  source?: string;
}

/**
 * The restricted constructs of a block's YAML source `raw`, in document order and then its comments
 * (a `#` outside every scalar), for sources/front-matter.ts. `raw` is expected to parse.
 */
export function blockNodes(raw: string): BlockNode[] {
  const doc = parseDocument(raw, { prettyErrors: false, uniqueKeys: true, keepSourceTokens: true });
  const lineOf = (offset: number) => raw.slice(0, offset).split('\n').length + 1;
  const out: BlockNode[] = [];
  const spans: [number, number][] = [];
  visit(doc, (key, node) => {
    if (isAlias(node)) {
      out.push({ what: 'alias', line: lineOf(node.range?.[0] ?? 0) });
      return;
    }
    if (!isNode(node)) return;
    const line = lineOf(node.range?.[0] ?? 0);
    if (node.anchor) out.push({ what: 'anchor', line });
    if (node.tag) out.push({ what: 'tag', line });
    if (isMap(node) && !node.flow && node !== doc.contents) out.push({ what: 'nested-block-map', line });
    if (isScalar(node)) {
      spans.push([node.range?.[0] ?? 0, node.range?.[1] ?? 0]);
      if (node.type === Scalar.BLOCK_LITERAL || node.type === Scalar.BLOCK_FOLDED) out.push({ what: 'block-scalar', line });
      else if (node.type === Scalar.QUOTE_SINGLE) out.push({ what: 'single-quoted', line });
      else if (node.type === Scalar.PLAIN && key !== 'key') {
        out.push({ what: 'plain', line, source: typeof node.source === 'string' ? node.source : String(node.value) });
      }
    }
  });
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '#' && !spans.some(([a, b]) => a <= i && i < b)) out.push({ what: 'comment', line: lineOf(i) });
  }
  return out;
}

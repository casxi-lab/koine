// Search terms, shared by the extractor (the search shards, extractor/search.ts) and the site's
// index (src/data/search.ts, which runs it in a Web Worker). Dependency-free and browser-safe.
//
// Tokens: Latin/digit words, lower-cased (IDs split on their separators, so "F00/T02" finds
// "krepi/0.1/F00/T02"), and CJK character bigrams (Chinese has no spaces); a CJK run of one
// character is a unigram, matched at query time as a prefix of bigrams.
//
// `compactTerms` rewrites a text so that `tokenize` yields the same set of terms from fewer bytes:
// every word once, in order of first appearance, and every CJK run cut down to the stretches that
// add bigrams not seen before. The index matches on terms (MiniSearch, AND over query terms), so
// matching is unchanged; only term frequencies (ranking) differ.

/** One CJK character (kana, CJK unified ideographs and extension A, compatibility ideographs, Hangul). */
export const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿가-힯]/;
/** A CJK run or a Latin/digit word. */
export const TOKEN = /[぀-ヿ㐀-䶿一-鿿豈-﫿가-힯]+|[\p{L}\p{N}]+/gu;

export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const m of text.toLowerCase().matchAll(TOKEN)) {
    const w = m[0];
    if (CJK.test(w[0])) {
      const chars = Array.from(w);
      if (chars.length === 1) out.push(w);
      for (let i = 0; i + 1 < chars.length; i++) out.push(chars[i] + chars[i + 1]);
    } else {
      out.push(w);
    }
  }
  return out;
}

export const isCjkTerm = (t: string): boolean => CJK.test(t);

/** UTF-8 length of a string (tokens hold no characters JSON would escape). */
export function utf8Length(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) {
      n += 4;
      i++;
    } else n += 3;
  }
  return n;
}

/** The terms a text has yielded so far (words, bigrams and single-character runs). */
export class TermSet {
  private readonly words = new Set<string>();
  private readonly grams = new Set<string>();
  private readonly unigrams = new Set<string>();

  /** Add the terms of `text`; returns the pieces that carried new terms (see `compactTerms`). */
  add(text: string): string[] {
    const out: string[] = [];
    for (const m of text.toLowerCase().matchAll(TOKEN)) {
      const w = m[0];
      if (!CJK.test(w[0])) {
        if (!this.words.has(w)) {
          this.words.add(w);
          out.push(w);
        }
        continue;
      }
      const chars = Array.from(w);
      if (chars.length === 1) {
        if (!this.unigrams.has(w)) {
          this.unigrams.add(w);
          out.push(w);
        }
        continue;
      }
      // Stretches of consecutive new bigrams: chars[from..i] yields exactly bigrams from..i-1.
      let from = -1;
      for (let i = 0; i + 1 < chars.length; i++) {
        const g = chars[i] + chars[i + 1];
        const fresh = !this.grams.has(g);
        if (fresh) this.grams.add(g);
        if (fresh && from < 0) from = i;
        if (!fresh && from >= 0) {
          out.push(chars.slice(from, i + 1).join(''));
          from = -1;
        }
      }
      if (from >= 0) out.push(chars.slice(from).join(''));
    }
    return out;
  }
}

/** The pieces of `text` that carry terms the texts of `exclude` do not (see TermSet.add). */
export function termPieces(text: string, exclude: readonly (string | undefined)[] = []): string[] {
  const set = new TermSet();
  for (const x of exclude) if (x) set.add(x);
  return set.add(text);
}

/** Bytes of pieces joined by single spaces. */
export function piecesBytes(pieces: readonly string[]): number {
  return pieces.reduce((n, p, i) => n + utf8Length(p) + (i > 0 ? 1 : 0), 0);
}

/** The part of a text's limit its beginning takes (selectPieces). */
export const LEAD = 0.35;

/** More than the units of any text (PieceChoice); a df times it, plus a unit's place, is exact in a double. */
const UNITS = 2 ** 24;

/** Room for the units of one text: their dfs, and whether each is kept. Used within one call. */
const scratch = { dfs: new Float64Array(0), keep: new Uint8Array(0) };

/** Where a unit of a stretch stands: it has a unit of the same stretch before it, after it. */
const LEFT = 1, RIGHT = 2;
/** From here on the code of a unit that is a whole piece: its cost is added. */
const WORD = 4;

/**
 * The choice `selectPieces` makes for one text that is over its limit. A unit is what is kept or left out: a whole piece,
 * or a bigram of a stretch (`stretchOf`). For a text of a session (extractor/session.ts) the choice is made again in
 * every run, as the dfs change with every document; what does not change is kept here:
 * - of each unit after the lead, its cost (`codes`);
 * - the order the units had last, by df and then in text order. No two units are equal in it, so there is one order for
 *   given dfs, wherever sorting starts from: from the last one there are few to move;
 * - the units kept last and the text they gave, given again when the same units are kept.
 * So the text is that of a new choice with the same dfs, and there is no case in which it must be thrown away.
 */
export class PieceChoice {
  /** The leading pieces, all kept: how many, how many units they have, and their bytes. */
  private readonly lead: { pieces: number; units: number; bytes: number };
  /** Of each unit after the lead: LEFT and RIGHT, or WORD and its cost, at most one more than the limit. */
  private readonly codes: Uint16Array | Uint32Array;
  private order?: Uint16Array | Uint32Array;
  private kept?: { units: Uint8Array; text: string };

  /** `pieces` make more than `limit` bytes. */
  constructor(pieces: readonly string[], private readonly limit: number, lead: number) {
    let bytes = 0, i = 0, units = 0;
    for (; i < pieces.length; i++) {
      const n = utf8Length(pieces[i]) + (i > 0 ? 1 : 0);
      if (bytes + n > limit * lead) break;
      bytes += n;
      units += (stretchOf(pieces[i])?.length ?? 2) - 1;
    }
    this.lead = { pieces: i, units, bytes };
    const codes: number[] = [];
    for (const p of pieces.slice(i)) {
      const chars = stretchOf(p);
      if (chars) for (let k = 0, n = chars.length - 1; k < n; k++) codes.push((k > 0 ? LEFT : 0) | (k + 1 < n ? RIGHT : 0));
      else codes.push(WORD + Math.min(utf8Length(p) + 1, limit + 1));
    }
    this.codes = limit + 1 + WORD < 2 ** 16 ? Uint16Array.from(codes) : Uint32Array.from(codes);
  }

  /** The bytes this holds, about. */
  get size(): number {
    return this.codes.byteLength + (this.order?.byteLength ?? 0) + (this.kept?.units.byteLength ?? 0) + (this.kept?.text.length ?? 0);
  }

  /** The kept pieces joined by spaces, for `df` of a unit's place; `pieces` gives the pieces the choice was made for. */
  text(df: (place: number) => number, pieces: () => readonly string[]): string {
    const { codes, lead, limit } = this;
    const n = codes.length;
    if (scratch.keep.length < n) Object.assign(scratch, { dfs: new Float64Array(2 * n), keep: new Uint8Array(2 * n) });
    const { dfs, keep } = scratch;
    for (let u = 0; u < n; u++) dfs[u] = df(lead.units + u);
    const order = this.order = sorted(this.order, n, dfs);
    keep.fill(0, 0, n);
    let bytes = lead.bytes;
    for (let j = 0; j < n; j++) {
      const u = order[j], code = codes[u];
      let cost: number;
      if (code >= WORD) cost = code - WORD;
      else {
        const left = (code & LEFT) !== 0 && keep[u - 1] === 1, right = (code & RIGHT) !== 0 && keep[u + 1] === 1;
        // A new stretch: two characters and a space; extending one: a character; joining two: one space less.
        cost = left && right ? -1 : left || right ? 3 : 7;
      }
      if (bytes + cost > limit) continue;
      bytes += cost;
      keep[u] = 1;
    }
    const last = this.kept;
    if (last && last.units.every((k, u) => k === keep[u])) return last.text;
    const text = this.joined(pieces(), keep);
    this.kept = { units: keep.slice(0, n), text };
    return text;
  }

  /** The lead and the units of `keep`: bigrams kept from one stretch are joined again where adjacent. */
  private joined(pieces: readonly string[], keep: Uint8Array): string {
    const out = pieces.slice(0, this.lead.pieces);
    let u = 0;
    for (const p of pieces.slice(this.lead.pieces)) {
      const chars = stretchOf(p);
      if (!chars) {
        if (keep[u++] === 1) out.push(p);
        continue;
      }
      const n = chars.length - 1;
      for (let a = 0; a < n; a++) {
        if (keep[u + a] !== 1) continue;
        let b = a;
        while (b + 1 < n && keep[u + b + 1] === 1) b++;
        out.push(chars.slice(a, b + 2).join(''));
        a = b;
      }
      u += n;
    }
    // The costs are those of CJK characters, of three bytes: a stretch with one of four may be longer.
    while (out.length > 0 && piecesBytes(out) > this.limit) out.pop();
    return out.join(' ');
  }
}

/**
 * The characters of a piece that is a stretch, of which bigrams are kept or left out; undefined for one that is kept or
 * left out whole. Not only CJK runs are: the range of CJK that begins with U+8C48 has the surrogates in it, so a word whose
 * first character is beyond the BMP (`𝔽₇`) passes for one, here as in `tokenize` and `TermSet`.
 */
function stretchOf(piece: string): string[] | undefined {
  if (piece.length < 2 || !CJK.test(piece[0])) return undefined;
  const chars = Array.from(piece);
  return chars.length > 1 ? chars : undefined;
}

/**
 * The terms of the units of a piece, whose dfs `PieceChoice` asks for. They are those `tokenize` gives, but for a stretch
 * that has a character of another script after a CJK one, which `tokenize` takes apart there.
 */
export function unitTerms(piece: string): string[] {
  const chars = stretchOf(piece);
  return chars ? chars.slice(1).map((c, k) => chars[k] + c) : [piece];
}

/** The numbers below `n` by `dfs`, then by themselves; `last` is an order of them to start from. */
function sorted(last: Uint16Array | Uint32Array | undefined, n: number, dfs: Float64Array): Uint16Array | Uint32Array {
  if (last) {
    // An insertion sort: as many moves as there are pairs out of order. Too many of them, and it is no gain.
    let left = 8 * n;
    for (let j = 1; j < n && left >= 0; j++) {
      const u = last[j], d = dfs[u];
      let i = j - 1;
      for (; i >= 0 && (dfs[last[i]] > d || (dfs[last[i]] === d && last[i] > u)); i--) last[i + 1] = last[i];
      last[i + 1] = u;
      left -= j - 1 - i;
    }
    if (left >= 0) return last;
  }
  const keys = new Float64Array(n);
  for (let u = 0; u < n; u++) keys[u] = dfs[u] * UNITS + u;
  keys.sort();
  const out = last ?? (n <= 2 ** 16 ? new Uint16Array(n) : new Uint32Array(n));
  for (let j = 0; j < n; j++) out[j] = keys[j] % UNITS;
  return out;
}

/**
 * `pieces` (in text order, from `termPieces`) cut to at most `limit` UTF-8 bytes when joined: the
 * leading pieces up to `lead` × `limit`, then the other terms rarest first by `df` (the number of
 * documents that contain the term; ties in text order), put back in text order. Bigrams kept from
 * one CJK stretch are re-joined where adjacent, so the pieces yield exactly the kept terms.
 * Rare terms are what a search for one document types; common ones match many documents anyway,
 * and the site's partial matching (two thirds of the query terms) covers a dropped common one.
 * `df` is given the term and its place among those of `pieces` (`pieces.flatMap(unitTerms)`).
 */
export function selectPieces(pieces: readonly string[], limit: number, df: (term: string, place: number) => number, lead = LEAD): string[] {
  if (piecesBytes(pieces) <= limit) return [...pieces];
  const terms = pieces.flatMap(unitTerms);
  const text = new PieceChoice(pieces, limit, lead).text(place => df(terms[place], place), () => pieces);
  return text === '' ? [] : text.split(' ');
}

/**
 * `text` as space-separated pieces that yield its terms once each, skipping the terms of
 * `exclude` (texts indexed in other fields or other documents) and stopping before `limit` UTF-8
 * bytes. Pieces keep the order of first appearance, so a limit keeps the start of the text.
 */
export function compactTerms(text: string, opts: { exclude?: readonly (string | undefined)[]; limit?: number } = {}): string {
  const limit = opts.limit ?? Infinity;
  const out: string[] = [];
  let bytes = 0;
  for (const piece of termPieces(text, opts.exclude)) {
    const n = utf8Length(piece) + (out.length > 0 ? 1 : 0);
    if (bytes + n > limit) break;
    bytes += n;
    out.push(piece);
  }
  return out.join(' ');
}

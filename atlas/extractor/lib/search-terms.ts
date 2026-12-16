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

/**
 * `pieces` (in text order, from `termPieces`) cut to at most `limit` UTF-8 bytes when joined: the
 * leading pieces up to `lead` × `limit`, then the other terms rarest first by `df` (the number of
 * documents that contain the term; ties in text order), put back in text order. Bigrams kept from
 * one CJK stretch are re-joined where adjacent, so the pieces yield exactly the kept terms.
 * Rare terms are what a search for one document types; common ones match many documents anyway,
 * and the site's partial matching (two thirds of the query terms) covers a dropped common one.
 */
export function selectPieces(pieces: readonly string[], limit: number, df: (term: string) => number, lead = 0.35): string[] {
  if (piecesBytes(pieces) <= limit) return [...pieces];
  const chars = pieces.map(p => Array.from(p));
  const isRun = chars.map(c => c.length > 1 && CJK.test(c[0]));
  // keep[i][k]: bigram k of a run, or the whole piece (k = 0) otherwise.
  const keep = chars.map((c, i) => new Array<boolean>(isRun[i] ? c.length - 1 : 1).fill(false));
  let bytes = 0;
  let i = 0;
  for (; i < pieces.length; i++) {
    const n = utf8Length(pieces[i]) + (i > 0 ? 1 : 0);
    if (bytes + n > limit * lead) break;
    bytes += n;
    keep[i].fill(true);
  }
  const units: { piece: number; pos: number; df: number; order: number }[] = [];
  for (let j = i; j < pieces.length; j++) {
    if (isRun[j]) for (let k = 0; k + 1 < chars[j].length; k++) units.push({ piece: j, pos: k, df: df(chars[j][k] + chars[j][k + 1]), order: units.length });
    else units.push({ piece: j, pos: 0, df: df(pieces[j]), order: units.length });
  }
  units.sort((a, b) => a.df - b.df || a.order - b.order);
  for (const u of units) {
    let cost: number;
    if (isRun[u.piece]) {
      const k = keep[u.piece];
      const left = u.pos > 0 && k[u.pos - 1], right = u.pos + 1 < k.length && k[u.pos + 1];
      // A new stretch: two characters and a space; extending one: a character; joining two: one space less.
      cost = left && right ? -1 : left || right ? 3 : 7;
    } else {
      cost = utf8Length(pieces[u.piece]) + 1;
    }
    if (bytes + cost > limit) continue;
    bytes += cost;
    keep[u.piece][u.pos] = true;
  }
  const out: string[] = [];
  pieces.forEach((p, j) => {
    const k = keep[j];
    if (!isRun[j]) {
      if (k[0]) out.push(p);
      return;
    }
    for (let a = 0; a < k.length; a++) {
      if (!k[a]) continue;
      let b = a;
      while (b + 1 < k.length && k[b + 1]) b++;
      out.push(chars[j].slice(a, b + 2).join(''));
      a = b;
    }
  });
  while (out.length > 0 && piecesBytes(out) > limit) out.pop();
  return out;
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

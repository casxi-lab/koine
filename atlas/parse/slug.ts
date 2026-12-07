// GitHub-compatible heading anchors.
//
// GitHub lowercases the rendered heading text, drops punctuation and symbols (keeping letters,
// numbers, marks, `-`, `_` and spaces), turns spaces into `-` and appends `-1`, `-2`, … to repeated
// slugs within one document. github-slugger implements exactly that; feed it the heading's plain
// text (code spans keep their content, link and emphasis markup is gone, HTML is dropped), which is
// what parse/md.ts passes. These are the only heading anchors of koine's checks: the link and anchor
// checks of the extractor (extractor/sources/links.ts) read them since koine/0.3/A01/T02 batch 1,
// which deleted koine's scripts/heading_anchors.py, the checker's own copy of the algorithm.

import GithubSlugger, { slug as githubSlug } from 'github-slugger';

/** Anchor of one heading text, without duplicate tracking. */
export function slug(text: string): string {
  return githubSlug(text);
}

/**
 * Stateful slugger for one document: call it once per heading in document order and it returns
 * the anchor GitHub gives that heading (with `-1`, `-2` suffixes for repeats). Use a new one per
 * document.
 */
export function createSlugger(): (text: string) => string {
  const slugger = new GithubSlugger();
  return (text: string) => slugger.slug(text);
}

/** Anchors of a document's headings, in order (duplicates suffixed). */
export function headingAnchors(texts: readonly string[]): string[] {
  const next = createSlugger();
  return texts.map(next);
}

/** Decode a URL fragment (`#02-%E5%89%8D…` or `#02-前…`) to the form `slug` returns. */
export function normalizeFragment(fragment: string): string {
  const f = fragment.startsWith('#') ? fragment.slice(1) : fragment;
  try {
    return decodeURIComponent(f);
  } catch {
    return f;
  }
}

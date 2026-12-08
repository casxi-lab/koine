// Python's readings of text that the checks moved from koine's scripts/ keep, so that they judge as the checker did
// (koine/0.3/A01/T01, koine/0.3/A01/T02): str.splitlines(), str.isspace(), str.isalnum(), str.strip(),
// posixpath.normpath, urllib.parse's urlsplit and unquote, repr() of a str, and the order sorted() gives strings.
// Python's \s, \w and \d in regular expressions on str are PY_SPACE, PY_WORD and \p{Nd}; its . is [^\n], and its \b
// lies between a character of PY_WORD and one that is not (PY_B before a word, PY_E after one).
//
// One approximation: str.isalnum() holds for letters (\p{L}) and for characters with a numeric value; pyIsAlnum takes
// \p{N} for the latter, which differs only for the few characters of category N without a numeric value and the CJK
// ideographs with one (which are letters anyway).

/** Python's \s on str: the characters for which str.isspace() holds (a regular expression class body). */
export const PY_SPACE = '\\t\\n\\v\\f\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
/** Python's \w on str: str.isalnum() (as pyIsAlnum approximates it) and the underscore (a class body, with the u flag). */
export const PY_WORD = '\\p{L}\\p{N}_';
/** Python's \b before a word character and after one (lookarounds, with the u flag). */
export const PY_B = `(?<![${PY_WORD}])`;
export const PY_E = `(?![${PY_WORD}])`;
/**
 * int() of a run of Python's \d (\p{Nd}): Unicode gives the decimal digits in runs of ten from 0 to 9, so a digit's
 * value is its offset in its run modulo ten.
 */
export function pyInt(digits: string): number {
  let n = 0;
  for (const c of digits) {
    const cp = c.codePointAt(0)!;
    let start = cp;
    while (start > 0 && DECIMAL.test(String.fromCodePoint(start - 1))) start--;
    n = n * 10 + ((cp - start) % 10);
  }
  return n;
}
const DECIMAL = /^\p{Nd}$/u;
/** The separators of Python's str.splitlines(). */
const PY_LINE_BREAK = /\r\n|[\n\v\f\r\x1c-\x1e\x85\u2028\u2029]/u;
const SPACE = new RegExp(`^[${PY_SPACE}]$`, 'u');
const ALNUM = /^[\p{L}\p{N}]$/u;
const LEADING_SPACE = new RegExp(`^[${PY_SPACE}]+`, 'u');
const TRAILING_SPACE = new RegExp(`[${PY_SPACE}]+$`, 'u');
/** A URL scheme as urlsplit takes one: an ASCII letter, then letters, digits, "+", "-" and ".", before the first ":". */
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/;
/** What urlsplit strips from the start of a URL (WHATWG C0 control or space) and removes anywhere (tab, CR, LF). */
const C0_OR_SPACE = /^[\x00-\x20]+/;
const UNSAFE = /[\t\r\n]/g;
const PERCENT_RUN = /(?:%[0-9A-Fa-f]{2})+/g;
const utf8 = new TextDecoder('utf-8', { fatal: false, ignoreBOM: true });

/** Python's str.splitlines(): no empty last line for a final separator. */
export function pySplitlines(text: string): string[] {
  const lines = text.split(PY_LINE_BREAK);
  if (lines.length > 0 && lines.at(-1) === '') lines.pop();
  return lines;
}

/** Python's posixpath.normpath. */
export function pyNormpath(path: string): string {
  if (path === '') return '.';
  const initial = path.startsWith('/') ? (path.startsWith('//') && !path.startsWith('///') ? 2 : 1) : 0;
  const out: string[] = [];
  for (const comp of path.split('/')) {
    if (comp === '' || comp === '.') continue;
    if (comp !== '..' || (initial === 0 && out.length === 0) || (out.length > 0 && out.at(-1) === '..')) out.push(comp);
    else if (out.length > 0) out.pop();
  }
  const joined = '/'.repeat(initial) + out.join('/');
  return joined === '' ? '.' : joined;
}

/** str.isspace() of one character (a code point). */
export function pyIsSpace(c: string): boolean {
  return SPACE.test(c);
}

/** str.isalnum() of one character (a code point; see the approximation above). */
export function pyIsAlnum(c: string): boolean {
  return ALNUM.test(c);
}

/** str.isascii(): every character below U+0080 (true for ""). */
export function pyIsAscii(s: string): boolean {
  return /^[\x00-\x7f]*$/.test(s);
}

/** str.strip() without arguments. */
export function pyStrip(s: string): string {
  return pyLstrip(s).replace(TRAILING_SPACE, '');
}

/** str.lstrip() without arguments. */
export function pyLstrip(s: string): string {
  return s.replace(LEADING_SPACE, '');
}

/** str.rstrip() without arguments. */
export function pyRstrip(s: string): string {
  return s.replace(TRAILING_SPACE, '');
}

/** The order of Python's sorted() on str: by code points (JavaScript's < compares UTF-16 code units). */
export function pyCompare(a: string, b: string): number {
  const x = Array.from(a), y = Array.from(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

/** The parts urllib.parse.urlsplit gives a URL (Python 3.14). */
export interface PyUrl {
  scheme: string;
  netloc: string;
  path: string;
  query: string;
  fragment: string;
}

/**
 * urllib.parse.urlsplit: leading C0 controls and spaces stripped and tab, CR and LF removed; a scheme before the first
 * ":" when the text before it is one; a network location after "//" up to the next "/", "?" or "#"; then the fragment
 * after the first "#" and the query after the first "?".
 */
export function pyUrlsplit(url: string): PyUrl {
  let rest = url.replace(C0_OR_SPACE, '').replace(UNSAFE, '');
  let scheme = '', netloc = '', query = '', fragment = '';
  const colon = rest.indexOf(':');
  if (colon > 0 && SCHEME.test(rest.slice(0, colon))) {
    scheme = rest.slice(0, colon).toLowerCase();
    rest = rest.slice(colon + 1);
  }
  if (rest.startsWith('//')) {
    let end = rest.length;
    for (const c of '/?#') {
      const i = rest.indexOf(c, 2);
      if (i !== -1 && i < end) end = i;
    }
    netloc = rest.slice(2, end);
    rest = rest.slice(end);
  }
  const hash = rest.indexOf('#');
  if (hash !== -1) {
    fragment = rest.slice(hash + 1);
    rest = rest.slice(0, hash);
  }
  const question = rest.indexOf('?');
  if (question !== -1) {
    query = rest.slice(question + 1);
    rest = rest.slice(0, question);
  }
  return { scheme, netloc, path: rest, query, fragment };
}

/**
 * repr() of a str, as messages with `{value!r}` wrote it: single quotes, double quotes when the text has a single quote
 * and no double one; backslashes, the quote, tab, line feed and carriage return escaped, other control characters (C0,
 * DEL, C1) as `\xNN`. One approximation: the other characters str.isprintable() rejects (separators and format
 * characters) stay as they are.
 */
export function pyRepr(s: string): string {
  const quote = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = quote;
  for (const c of s) {
    const code = c.codePointAt(0)!;
    if (c === '\\' || c === quote) out += `\\${c}`;
    else if (c === '\t') out += '\\t';
    else if (c === '\n') out += '\\n';
    else if (c === '\r') out += '\\r';
    else if (code < 0x20 || (code >= 0x7f && code < 0xa0)) out += `\\x${code.toString(16).padStart(2, '0')}`;
    else out += c;
  }
  return out + quote;
}

/** urllib.parse.unquote: each run of %XX escapes decoded as UTF-8, an invalid sequence replaced by U+FFFD. */
export function pyUnquote(s: string): string {
  if (!s.includes('%')) return s;
  return s.replace(PERCENT_RUN, run => {
    const bytes = new Uint8Array(run.length / 3);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(run.slice(3 * i + 1, 3 * i + 3), 16);
    return utf8.decode(bytes);
  });
}

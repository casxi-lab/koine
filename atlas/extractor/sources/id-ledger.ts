// The lock of the retired krepi ID ledger (ADR-0071, koine/0.2/G00/T01, OD-D100) that koine/0.3/A01/T01 batch 3 moved
// from scripts/check_krepi_stages.py (unarchived, ledger_normal, ledger_digest and check_ledger;
// progress/data/koine-0.3/a01-t01-port-map.tsv names each Python function and test and where it went). The judgment
// and LEDGER_SHA256 are the checker's, unchanged (ADR-0071 decision 3); sources/stages.ts runs it for krepi when krepi
// has a stage plan. Both judgments are errors, with the checker's messages:
//
// - `ledger-place`: exactly one of LEDGER and archive/LEDGER is a document.
// - `ledger-retired`: the SHA-256 of its normalised text is LEDGER_SHA256, the value at the retirement.
//
// After the retirement the ledger changes only by the migration exceptions (docs/governance/documents.md#迁移的例外:
// links and paths rewritten when it or a file it names moves into archive/) and by pinning its path:line citations
// (koine@<commit>:path:line, ADR-0070). ledgerNormal removes exactly what those changes touch: (1) the relative targets
// of Markdown links and link reference definitions become repository paths, resolved from the page's directory,
// without a leading archive/ and with their #anchor; (2) a repository path in backticks or before ":<line>" loses a
// leading archive/; (3) a "<repository key>@<7–40 hex digits>:" right before a path is removed. Headings, tables,
// text, line numbers and anchors are all compared. The text is the page's prose as check-docs passed it (ledgerProse,
// its prose(): front matter and fenced code blanked, lines split as Python's str.splitlines() does and joined without
// the last separator), so that the digest is the checker's for every text, the last lines and indented fences too
// (review 1 of batch 3, M1). The regular expressions match as the checker's did: Python's \s, \d and . are spelled out
// (PY_SPACE, \p{Nd}, [^\n]).

import { createHash } from 'node:crypto';

/** The retired ledger and the directory the migration exceptions may move it or the files it names into. */
export const LEDGER = 'plans/krepi-id-migration.md';
export const ARCHIVE = 'archive/';
/**
 * The SHA-256 of ledgerNormal() of the page at the retirement, computed on the PR of ADR-0071 after the last merge of
 * main into it; changing it changes the check, and only an ADR the owner approves changes it.
 */
export const LEDGER_SHA256 = '97458c057512751142a97103761a29619691fc0e5865ab67d6ebef697deddaa3';
/** This module, which holds LEDGER_SHA256 (the message's git log -S finds the commit that wrote it here). */
const MODULE = 'atlas/extractor/sources/id-ledger.ts';

/** Python's \s on str: the characters for which str.isspace() holds. */
const PY_SPACE = '\\t\\n\\v\\f\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
/** The separators of Python's str.splitlines(). */
const PY_LINE_BREAK = /\r\n|[\n\v\f\r\x1c-\x1e\x85\u2028\u2029]/u;
// The parts of the ledger that ledgerNormal() rewrites: inline link destinations and link reference definitions (as
// check-docs reads them), code spans, a repository path before ":<line>" that starts with archive/, and a
// "<repository key>@<commit>:" right before a path.
const LEDGER_LINK = new RegExp(`(?<head>\\]\\(|^ {0,3}\\[(?:\\\\[^\\n]|[^\\[\\]\\\\])+\\]:[ \\t]*)(?<target><[^<>\\n]*>|[^${PY_SPACE}()<>]+)`, 'gmu');
const LEDGER_CODE = /(?<!`)(`+)(?!`)([^\n]+?)(?<!`)\1(?!`)/gu;
const LEDGER_LINE_PATH = /(?<![A-Za-z0-9_./\-@])archive\/(?=[A-Za-z0-9_./\-]*:\p{Nd})/gu;
const LEDGER_CODE_PATH = /(?<![A-Za-z0-9_./\-@])archive\//gu;
const LEDGER_PIN = /(?<![A-Za-z0-9_.\-@])[a-z][a-z0-9-]*@[0-9a-f]{7,40}:(?=[A-Za-z0-9_./\-])/gu;
/** A URL scheme, as Python's urlsplit takes one: an ASCII letter, then letters, digits, "+", "-" and ".", then ":". */
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
/** A fence line of check-docs's prose(): up to three whitespace characters, a run of backticks or tildes, the rest. */
const FENCE = new RegExp(`^[${PY_SPACE}]{0,3}(\`{3,}|~{3,})([^\\n]*)$`, 'u');
/** Text that Python's str.strip() leaves empty. */
const BLANK = new RegExp(`^[${PY_SPACE}]*$`, 'u');
/** The line that opens and closes the YAML front matter. */
const DELIMITER = '---';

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

/**
 * The prose of a page as scripts/check-docs.py's prose() made it, which check_krepi_stages.py read the ledger from: the
 * lines of str.splitlines(); the front matter (a first line `---` up to the next line that is exactly `---`) and fenced
 * code (from a fence line to one of the same character, at least as long, with only whitespace after it, or to the end)
 * become empty lines; joined by newlines, without one after the last line.
 */
export function ledgerProse(text: string): string {
  const lines = pySplitlines(text);
  let block = 0;
  if (lines.length > 0 && lines[0] === DELIMITER) {
    const close = lines.indexOf(DELIMITER, 1);
    if (close !== -1) block = close + 1;
  }
  let fence: string | undefined;
  return lines.map((line, i) => {
    const m = FENCE.exec(line);
    if (i < block) return '';
    if (m) {
      if (fence === undefined) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length && BLANK.test(m[2])) fence = undefined;
      return '';
    }
    return fence === undefined ? line : '';
  }).join('\n');
}

/** A repository path without a leading archive/ (the migration exceptions add or remove only that). */
export function unarchived(path: string): string {
  return path.startsWith(ARCHIVE) ? path.slice(ARCHIVE.length) : path;
}

/**
 * The text of the ledger at `relative` without what the migration exceptions and pinning change (see the head of this
 * module): relative link targets resolved to repository paths without archive/, archive/ dropped from paths in code
 * spans and before ":<line>", and "<key>@<commit>:" before a path removed. Lines are joined by newlines.
 */
export function ledgerNormal(text: string, relative: string): string {
  const cut = relative.lastIndexOf('/');
  const directory = cut === -1 ? '.' : relative.slice(0, cut);
  let out = pySplitlines(text).join('\n');
  out = out.replace(LEDGER_LINK, (whole: string, head: string, target: string) => {
    const bareTarget = target.startsWith('<') ? target.slice(1, -1) : target;
    const at = bareTarget.indexOf('#');
    const path = at === -1 ? bareTarget : bareTarget.slice(0, at);
    const rest = at === -1 ? '' : bareTarget.slice(at);
    // urlsplit reads the scheme after leading C0 controls and spaces, with tabs and line breaks removed.
    if (!path || SCHEME.test(bareTarget.replace(/^[\x00-\x20]+/, '').replace(/[\t\r\n]/g, '')) || path.startsWith('/')) return whole;
    const joined = directory === '' ? path : directory.endsWith('/') ? directory + path : `${directory}/${path}`;
    return head + unarchived(pyNormpath(joined)) + rest;
  });
  out = out.replace(LEDGER_PIN, '');
  out = out.replace(LEDGER_LINE_PATH, '');
  return out.replace(LEDGER_CODE, (_whole: string, ticks: string, body: string) => ticks + body.replace(LEDGER_CODE_PATH, '') + ticks);
}

/** The SHA-256 of ledgerNormal(text, relative), the value LEDGER_SHA256 holds for the retired page. */
export function ledgerDigest(text: string, relative: string): string {
  return createHash('sha256').update(ledgerNormal(text, relative), 'utf8').digest('hex');
}

/** Where a judgment points: a path. */
type Report = (code: string, message: string, at: { path: string }) => void;

/**
 * The retired ledger (ADR-0071) among the documents `files` (path → text): exactly one of `ledger` and its path under
 * archive/ is a document, and its normalised prose (ledgerProse) is the text at the retirement (`digest`, LEDGER_SHA256 but
 * in tests).
 */
export function checkLedger(files: ReadonlyMap<string, string>, report: Report, ledger = LEDGER, digest = LEDGER_SHA256): void {
  const archived = ARCHIVE + ledger;
  const places = [ledger, archived].filter(p => files.has(p));
  if (places.length !== 1) {
    const found = places.join(' and ') || 'neither';
    report('ledger-place', `${ledger}: the retired krepi ID ledger stays at exactly one of ${ledger} and ${archived}, found ${found} (ADR-0071)`, { path: ledger });
    return;
  }
  const relative = places[0];
  const found = ledgerDigest(ledgerProse(files.get(relative)!), relative);
  if (found === digest) return;
  report('ledger-retired', `${relative}: the krepi ID ledger is retired since ADR-0071 and may change only by the migration `
    + 'exceptions (docs/governance/documents.md#迁移的例外) and by pinning its path:line citations; its '
    + `normalised SHA-256 is ${found}, not ${digest}; see the change with: git diff `
    + `$(git log -1 --format=%H -S ${digest} -- ${MODULE}) -- ${ledger} ${archived}`, { path: relative });
}

// The prose of a page as koine's scripts/check-docs.py made it in prose(), for the checks moved from it that read the
// same text (sources/id-ledger.ts, koine/0.3/A01/T01 batch 3) or give its two judgments of a page's lines
// (sources/links.ts, koine/0.3/A01/T02 batch 1): the lines of str.splitlines(); the front matter (a first line `---` up
// to the next line that is exactly `---`) and fenced code (from a fence line, up to three whitespace characters and a
// run of at least three backticks or tildes, to one of the same character, at least as long, with only whitespace after
// it, or to the end) become empty lines. A line that ends in whitespace (str.rstrip()), front matter and code included,
// and a fence left open are what prose() reported as "trailing whitespace" and "unclosed code fence".

import { PY_SPACE, pyRstrip, pySplitlines } from './py.ts';

/** A fence line of prose(): up to three whitespace characters, a run of backticks or tildes, the rest. */
const FENCE = new RegExp(`^[${PY_SPACE}]{0,3}(\`{3,}|~{3,})([^\\n]*)$`, 'u');
/** Text that Python's str.strip() leaves empty. */
const BLANK = new RegExp(`^[${PY_SPACE}]*$`, 'u');
/** The line that opens and closes the YAML front matter. */
const DELIMITER = '---';

export interface Prose {
  /** The lines, front matter and fenced code empty. */
  lines: string[];
  /** The 1-based numbers of the lines that end in whitespace. */
  trailing: number[];
  /** Whether a fence is left open at the end. */
  unclosed: boolean;
}

/** prose() of check-docs.py on `text`: its lines and its two judgments (see the head of this module). */
export function checkDocsProse(text: string): Prose {
  const lines = pySplitlines(text);
  let block = 0;
  if (lines.length > 0 && lines[0] === DELIMITER) {
    const close = lines.indexOf(DELIMITER, 1);
    if (close !== -1) block = close + 1;
  }
  let fence: string | undefined;
  const trailing: number[] = [];
  const out = lines.map((line, i) => {
    if (pyRstrip(line) !== line) trailing.push(i + 1);
    const m = FENCE.exec(line);
    if (i < block) return '';
    if (m) {
      if (fence === undefined) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length && BLANK.test(m[2])) fence = undefined;
      return '';
    }
    return fence === undefined ? line : '';
  });
  return { lines: out, trailing, unclosed: fence !== undefined };
}

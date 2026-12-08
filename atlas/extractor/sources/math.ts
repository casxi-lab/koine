// The math notation checks that koine/0.3/A01/T02 batch 1 moved from scripts/check_math.py, with the input check-docs
// gave them (blank_front_matter of scripts/check-docs.py, deleted in batch 3): GitHub renders Markdown math only when
// the delimiters, characters, subscripts, places and macros follow koine's CONTRIBUTING.md#数学式
// (progress/data/koine-0.3/a01-t02-port-map.tsv names each Python function and test and where it went). Every judgment
// is an error, as the checker's were, with the checker's message, on every Markdown document (outside atlas/ and the
// ignored directories) at the head read; the codes:
//
// - `math-dollars`, `math-unpaired`, `math-delimiter`: inline math is `$…$` on one line, its delimiters paired, the
//   opening `$` after a space, "(" or the line start, no space just inside, the closing `$` not before a letter, digit
//   or "_", and a formula ending in ")" not before ")"; display math is a ```math block, never `$$`.
// - `math-escape`, `math-character`, `math-environment`, `math-macro`: no backslash before ASCII punctuation (Markdown
//   changes it), none of `* | < > & ~` and the backtick, only ASCII (in math blocks too), environments only in a math
//   block, none of the macros GitHub refuses (DISALLOWED).
// - `math-heading`, `math-link-text`, `math-block-list`, `math-block-empty`: no math in headings and link text, no math
//   block inside a list item, no empty math block.
// - `math-emphasis`: two "_" of one paragraph, list item or table cell that GitHub pairs as emphasis across math
//   (CommonMark's flanking rules).
// - `math-budget`: GitHub's rendering budget, one unit per formula and per "{", BUDGET per document and FORMULA_BUDGET
//   per formula.
//
// The port reads lines as the checker did (lib/py.ts: str.splitlines(), Python's \s and \d, str.isspace(),
// str.isalnum(), str.isascii(), str.strip()) and works on code points, as Python's str does: it does not use the parse
// layer, whose reading of `$` (remark-math) is not GitHub's.

import type { Diagnostic } from '../../shared/model.ts';
import { cached } from '../lib/cache.ts';
import { diag, emptyPart, isMarkdownDocument, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { PY_SPACE, pyCompare, pyIsAlnum, pyIsAscii, pyIsSpace, pyLstrip, pySplitlines, pyStrip } from '../lib/py.ts';
import { historyRun } from '../lib/spec.ts';

/** A fence line: any whitespace, a run of at least three backticks or tildes, the info string. */
const FENCE = new RegExp(`^[${PY_SPACE}]*(\`{3,}|~{3,})(.*)$`, 'u');
const CODE_SPAN = /(`+)(.+?)(?<!`)\1(?!`)/gu;
const ESCAPE = /\\[!-/:-@[-`{-~]/u;
const FORBIDDEN = '*|<>&~`';
const HEADING = new RegExp(`^[${PY_SPACE}]{0,3}#{1,6}[${PY_SPACE}]`, 'u');
const LIST_ITEM = new RegExp(`^[${PY_SPACE}]*(?:[-+*]|\\p{Nd}+[.)])[${PY_SPACE}]`, 'u');
const LINK_TEXT = /\[[^\]]*\$[^\]]*\]\(/u;
const CELL = /(?<!\\)\|/u;
/**
 * Macros GitHub's math renderer refuses (matched as prefixes, as GitHub does) and its rendering budget: one unit per
 * formula and per "{", BUDGET per document, FORMULA_BUDGET per formula.
 */
export const DISALLOWED = ['DeclareMathOperator', 'DeclarePairedDelimiters', 'renewtagform', 'newtagform', 'colorbox',
  'fcolorbox', 'hphantom', 'vphantom', 'phantom', 'operatorname', 'Newextarrow', 'definecolor',
  'mathchoice', 'unicode', 'mmlToken'];
export const BUDGET = 2000;
export const FORMULA_BUDGET = 1000;
/** The line that opens and closes the YAML front matter. */
const DELIMITER = '---';

/** A judgment of the math checks: the code and the checker's message. */
export interface MathError {
  code: string;
  message: string;
}

/** A judgment with the 1-based line it is on. */
export interface MathLineError extends MathError {
  line: number;
}

const chars = (s: string) => Array.from(s);

/**
 * check-docs.py's split_front_matter: the lines between the delimiters (a first line `---` and the next line that is
 * exactly `---`) and the number of lines the block takes, both delimiters included; `[undefined, 0]` without one.
 */
export function splitFrontMatter(text: string): [string[] | undefined, number] {
  const lines = pySplitlines(text);
  if (lines.length === 0 || lines[0] !== DELIMITER) return [undefined, 0];
  const close = lines.indexOf(DELIMITER, 1);
  return close === -1 ? [undefined, 0] : [lines.slice(1, close), close + 1];
}

/** check-docs.py's blank_front_matter (deleted in batch 3): the front matter replaced by as many empty lines, the body's lines kept. */
export function blankFrontMatter(text: string): string {
  const [, size] = splitFrontMatter(text);
  if (size === 0) return text;
  // The text's lines with their separators (str.splitlines(keepends=True)), after the first `size`.
  const kept = text.match(/[^\r\n\v\f\x1c-\x1e\x85\u2028\u2029]*(?:\r\n|[\n\v\f\r\x1c-\x1e\x85\u2028\u2029]|$)/gu)!.filter(l => l !== '');
  return '\n'.repeat(size) + kept.slice(size).join('');
}

/** mask(): code spans and escaped dollar signs replaced by `x`, every position kept (in code points). */
export function mask(line: string): string {
  return line.replace(CODE_SPAN, m => 'x'.repeat(chars(m).length)).replaceAll('\\$', 'xx');
}

/** disallowed(): the GitHub-refused macros in a formula, with a replacement hint. */
export function disallowed(content: string): string[] {
  return DISALLOWED.filter(name => content.includes('\\' + name))
    .map(name => `GitHub does not render \\${name}` + (name === 'operatorname' ? '; write \\mathop{\\mathrm{...}}' : ''));
}

/** units(): the share of GitHub's rendering budget one formula uses. */
export function units(content: string): number {
  return content.split('{').length;
}

/** The positions (in code points) of the `$` of a masked line. */
function marksOf(masked: string[]): number[] {
  const out: number[] = [];
  masked.forEach((c, i) => {
    if (c === '$') out.push(i);
  });
  return out;
}

/** inline_formulas(): the inline formulas of a prose line whose delimiters pair up. */
export function inlineFormulas(line: string): string[] {
  const masked = mask(line);
  const marks = marksOf(chars(masked));
  if (masked.includes('$$') || marks.length % 2 === 1) return [];
  const text = chars(line);
  const out: string[] = [];
  for (let i = 0; i < marks.length; i += 2) out.push(text.slice(marks[i] + 1, marks[i + 1]).join(''));
  return out;
}

/** inline_math_errors(): the notation errors of the inline math on one prose line. */
export function inlineMathErrors(line: string): MathError[] {
  const maskedText = mask(line);
  if (maskedText.includes('$$')) return [{ code: 'math-dollars', message: 'display math uses a ```math block, not $$' }];
  const masked = chars(maskedText), text = chars(line);
  const marks = marksOf(masked);
  if (marks.length % 2 === 1) return [{ code: 'math-unpaired', message: 'unpaired $; put a literal dollar sign in a code span' }];
  const errors: MathError[] = [];
  for (let i = 0; i < marks.length; i += 2) {
    const start = marks[i], end = marks[i + 1];
    const content = text.slice(start + 1, end);
    const formula = content.join('');
    const shown = `$${formula}$`;
    const before = start > 0 ? masked[start - 1] : ' ';
    const after = end + 1 < masked.length ? masked[end + 1] : ' ';
    const add = (code: string, message: string) => errors.push({ code, message: `${shown}: ${message}` });
    if (!(pyIsSpace(before) || before === '(')) add('math-delimiter', "the opening $ must follow a space, '(' or the line start");
    if (formula.endsWith(')') && after === ')') add('math-delimiter', "a formula ending in ')' must not be followed by ')'");
    if (pyIsAscii(after) && (pyIsAlnum(after) || after === '_')) add('math-delimiter', "the closing $ must not be followed by a letter, digit or '_'");
    if (content.length === 0 || pyIsSpace(content[0]) || pyIsSpace(content.at(-1)!)) add('math-delimiter', 'no space just inside the $ delimiters');
    const escape = ESCAPE.exec(formula);
    if (escape) add('math-escape', `Markdown changes '${escape[0]}'; use a named command`);
    const forbidden = chars(FORBIDDEN).filter(c => formula.includes(c)).join('');
    if (forbidden) add('math-character', `inline math must not contain ${forbidden}`);
    if (!pyIsAscii(formula)) add('math-character', 'use TeX commands instead of non-ASCII characters');
    if (formula.includes('\\begin')) add('math-environment', 'environments such as \\begin{...} need a ```math block');
    for (const e of disallowed(formula)) add('math-macro', e);
  }
  if (marks.length > 0 && HEADING.test(line)) errors.push({ code: 'math-heading', message: 'headings must not contain math' });
  if (LINK_TEXT.test(maskedText)) errors.push({ code: 'math-link-text', message: 'link text must not contain math' });
  return errors;
}

/** punctuation(): neither alphanumeric nor whitespace. */
function punctuation(c: string): boolean {
  return !pyIsAlnum(c) && !pyIsSpace(c);
}

/**
 * emphasis_errors(): where GitHub pairs `_` as emphasis across inline math. `context` holds the numbered lines of one
 * paragraph, list item or table cell; delimiters are classified by the CommonMark flanking rules.
 */
export function emphasisErrors(context: readonly (readonly [number, string])[]): MathLineError[] {
  const text: string[] = [], masked: string[] = [], lines: number[] = [];
  const math: (string | undefined)[] = [];
  for (const [number, line] of context) {
    if (text.length > 0) {
      text.push('\n');
      masked.push('\n');
      lines.push(number);
      math.push(undefined);
    }
    const lineText = chars(line), lineMasked = chars(mask(line));
    const spans: (string | undefined)[] = lineText.map(() => undefined);
    const marks = marksOf(lineMasked);
    if (marks.length % 2 === 0) {
      for (let i = 0; i < marks.length; i += 2) {
        const formula = lineText.slice(marks[i], marks[i + 1] + 1).join('');
        for (let j = marks[i]; j <= marks[i + 1]; j++) spans[j] = formula;
      }
    }
    text.push(...lineText);
    masked.push(...lineMasked);
    for (let j = 0; j < lineText.length; j++) lines.push(number);
    math.push(...spans);
  }
  const errors: MathLineError[] = [];
  const openers: number[] = [];
  for (let start = 0; start < masked.length;) {
    if (masked[start] !== '_') {
      start++;
      continue;
    }
    let end = start;
    while (end < masked.length && masked[end] === '_') end++;
    const before = start > 0 ? text[start - 1] : '\n';
    const after = end < text.length ? text[end] : '\n';
    const left = !pyIsSpace(after) && (!punctuation(after) || pyIsSpace(before) || punctuation(before));
    const right = !pyIsSpace(before) && (!punctuation(before) || pyIsSpace(after) || punctuation(after));
    const opener = right && (!left || punctuation(after)) && openers.length > 0 ? openers.pop()! : undefined;
    if (opener !== undefined) {
      if (math[opener] !== undefined || math[start] !== undefined) {
        const first = math[opener] ?? 'prose', second = math[start] ?? 'prose';
        errors.push({
          line: lines[opener], code: 'math-emphasis',
          message: `GitHub reads the '_' in ${first} and the '_' in ${second} as emphasis; avoid '_' after '}', ')' or ']', for example \\mathbb F_p or y_i^{...}`,
        });
      }
    } else if (left && (!right || punctuation(before))) {
      openers.push(start);
    }
    start = end;
  }
  return errors;
}

/** check_math(): every math notation error of a Markdown document, by line and then message (as Python sorts them). */
export function checkMath(text: string): MathLineError[] {
  const errors: MathLineError[] = [];
  let fence: string | undefined;
  let block: { line: number; body: string[] } | undefined;
  const context: [number, string][] = [];
  let used = 0;
  const spend = (line: number, content: string) => {
    const u = units(content);
    if (u > FORMULA_BUDGET) errors.push({ line, code: 'math-budget', message: `a formula over GitHub's limit of ${FORMULA_BUDGET} '{' is not rendered` });
    if (used <= BUDGET && BUDGET < used + u) {
      errors.push({
        line, code: 'math-budget',
        message: `from this formula on, GitHub renders no math: a document may use ${BUDGET} units, one per formula and one per '{'; split the document`,
      });
    }
    used += u;
  };
  const flush = () => {
    errors.push(...emphasisErrors(context));
    context.length = 0;
  };
  pySplitlines(text).forEach((line, i) => {
    const number = i + 1;
    const match = FENCE.exec(line);
    if (match && fence === undefined) {
      flush();
      fence = match[1];
      block = pyStrip(match[2]) === 'math' ? { line: number, body: [] } : undefined;
      if (block && pyIsSpace(chars(line)[0])) errors.push({ line: number, code: 'math-block-list', message: 'a math block inside a list item renders as code; end the list first' });
      return;
    }
    if (match && match[1][0] === fence![0] && match[1].length >= fence!.length && !pyStrip(match[2])) {
      if (block) {
        const body = pyStrip(block.body.join('\n'));
        if (!body) errors.push({ line: block.line, code: 'math-block-empty', message: 'empty math block' });
        else if (!pyIsAscii(body)) errors.push({ line: block.line, code: 'math-character', message: 'use TeX commands instead of non-ASCII characters in math' });
        for (const e of disallowed(body)) errors.push({ line: block.line, code: 'math-macro', message: e });
        spend(block.line, body);
      }
      fence = block = undefined;
      return;
    }
    if (fence !== undefined) {
      block?.body.push(line);
      return;
    }
    for (const e of inlineMathErrors(line)) errors.push({ line: number, ...e });
    for (const content of inlineFormulas(line)) spend(number, content);
    const table = pyLstrip(line).startsWith('|');
    if (!pyStrip(line) || HEADING.test(line) || table) {
      flush();
      for (const cell of table ? line.split(CELL) : [line]) errors.push(...emphasisErrors([[number, cell]]));
      return;
    }
    if (LIST_ITEM.test(line)) flush();
    context.push([number, line]);
  });
  flush();
  return errors.sort((a, b) => a.line - b.line || pyCompare(a.message, b.message));
}

/** Bumped when the judgments of checkMath change: the cached results of a blob are kept per version. */
const MATH_VERSION = 1;

/** The diagnostics of the math errors of the document at `path`. */
export function mathDiagnostics(path: string, errors: readonly MathLineError[], ctx: ParseCtx): Diagnostic[] {
  return errors.map(e => diag('error', e.code, e.message, ctx.src(path, e.line)));
}

/**
 * The math checks on every Markdown document of koine at the commit of the run (not on a head read as history, checked
 * by the checker of its time), as check-docs ran them: check_math of the text with its front matter blanked.
 */
export async function extractMath(ctx: ExtractCtx): Promise<Part> {
  const part = emptyPart();
  if (historyRun()) return part;
  const paths = (await ctx.snap.listMarkdown()).filter(isMarkdownDocument);
  const results = await Promise.all(paths.map(async path => {
    const text = await ctx.snap.readText(path);
    if (text === undefined) return [];
    const entry = await ctx.snap.entry(path);
    const check = () => checkMath(blankFrontMatter(text));
    return mathDiagnostics(path, entry ? await cached('math', entry.blob, MATH_VERSION, check) : check(), ctx);
  }));
  part.diagnostics.push(...results.flat());
  return part;
}

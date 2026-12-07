// The math checks (extractor/sources/math.ts) that koine/0.3/A01/T02 batch 1 moved from scripts/check_math.py: the cases
// of scripts/test_check_math.py, with the checker's messages (the describe and test names are the Python classes and
// tests; progress/data/koine-0.3/a01-t02-port-map.tsv maps them), then the codes, the input check-docs gave the checker
// (blank_front_matter) and Python's reading of characters that the port keeps.

import { describe, expect, it } from 'vitest';
import { blankFrontMatter, checkMath, inlineMathErrors, splitFrontMatter } from '../../extractor/sources/math.ts';

const messages = (line: string) => inlineMathErrors(line).map(e => e.message);
const pairs = (text: string) => checkMath(text).map(e => [e.line, e.message] as const);

describe('InlineMath', () => {
  it('accepts markdown safe math', () => {
    for (const line of [
      'For $q \\gt 0$, $M(f) \\le \\lVert f \\rVert_2$ holds.',
      '($x$, $y$) and $x$-axis, $\\lbrace 1, 2 \\rbrace$: done',
      '($f(x) + 1$), $f(x)$] and $[0, 1)$.',
      '`solve(x^2 = 2, x)` returns $\\pm\\sqrt{2}$; costs `$5` or \\$5.',
      '当 $n \\ge 1$ 时， $x$ 为整数，记作 $y$。',
    ]) expect(messages(line), line).toEqual([]);
  });

  it('rejects unsafe math', () => {
    for (const [line, message] of [
      ['$a*b$', 'must not contain *'],
      ['$\\lvert x | y$', 'must not contain |'],
      ['$x<y$', 'must not contain <'],
      ['$\\{1\\}$', "Markdown changes '\\{'"],
      ['$a \\\\ b$', "Markdown changes '\\\\'"],
      ['$Γ(z)$', 'non-ASCII'],
      ['$x$s', 'closing $'],
      ['($f(x)$)', "followed by ')'"],
      ['时，$x$', 'opening $'],
      ['$ x$', 'no space'],
      ['$x + 1', 'unpaired $'],
      ['$$x$$', '```math'],
      ['## The $x$ case', 'headings'],
      ['[$x$](a.md)', 'link text'],
      ['$\\begin{matrix} a \\end{matrix}$', '```math block'],
    ]) expect(messages(line).some(e => e.includes(message)), `${line}: ${messages(line).join(' / ')}`).toBe(true);
  });
});

describe('Emphasis', () => {
  const errors = (text: string) => checkMath(text).filter(e => e.message.includes('emphasis'));

  it('rejects underscores that github pairs', () => {
    for (const text of [
      'A $y^{\\mathrm{new}}_i$ and $x_{n}$ end',
      'A $(x)_k + a_{ij}$ end',
      'Over $\\mathbb{F}_p$ the\ncoefficient $a_{ij}$ end',
    ]) expect(errors(text), text).toHaveLength(1);
    expect(errors('x\n\nOver $\\mathbb{F}_p$ the\ncoefficient $a_{ij}$')[0].line).toBe(3);
  });

  it('accepts underscores that github keeps', () => {
    for (const text of [
      '$x_{n}$ and $y^{\\mathrm{new}}_i$ end',
      '$y_i^{\\mathrm{new}}$ and $x_{n}$ end',
      '$\\lVert v \\rVert_2$, $\\sum_{k=1}^{n}$, $\\mathbb{F}_p$ and $\\mathbb{F}_q$',
      '$\\mathbb F_p$ and $a_{ij}$ and $\\hat x_i$; a_b and snake_case_name',
      'Over $\\mathbb{F}_p$\n\n$a_{ij}$',
      '- $\\mathbb{F}_p$\n- $a_{ij}$',
      '| $\\mathbb{F}_p$ | $a_{ij}$ |',
      'Some _emphasis_ in prose and `code_with_(x)_k` near $a_{ij}$',
    ]) expect(errors(text), text).toEqual([]);
  });
});

describe('GitHubRenderer', () => {
  it('rejects disallowed macros', () => {
    expect(messages('$\\operatorname{lc}(f)$').some(e => e.includes('\\mathop'))).toBe(true);
    expect(messages('$a \\hphantom{b}$').some(e => e.includes('\\hphantom'))).toBe(true);
    expect(messages('$\\mathop{\\mathrm{lc}}\\nolimits_x(f)$')).toEqual([]);
    expect(checkMath('```math\n\\operatorname{Res}_y f\n```\n')[0].line).toBe(1);
  });

  it('limits the rendering budget', () => {
    const line = Array(100).fill('$x$').join(' ');
    expect(checkMath(Array(20).fill(line).join('\n'))).toEqual([]);
    const errors = checkMath([...Array(20).fill(line), '$y$'].join('\n'));
    expect(errors.map(e => e.line)).toEqual([21]);
    expect(errors[0].message).toContain('2000');
    expect(checkMath('$' + '{'.repeat(1000) + 'x' + '}'.repeat(1000) + '$')[0].line).toBe(1);
  });
});

describe('Blocks', () => {
  it('checks math blocks and skips code', () => {
    const text = '```text\n$x + 1\n```\n\n~~~math\n\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}\n~~~\n\n```math\n```\n';
    expect(pairs(text)).toEqual([[9, 'empty math block']]);
  });

  it('rejects math blocks in list items', () => {
    expect(checkMath('- item $x$\n\n  ```math\n  x^2\n  ```\n')[0].line).toBe(3);
    expect(checkMath('- item $x$\n\n```math\nx^2\n```\n')).toEqual([]);
  });

  it('rejects unicode in math blocks', () => {
    expect(checkMath('```math\nΓ(z)\n```\n')[0].line).toBe(1);
  });
});

describe('codes', () => {
  it('gives each judgment its code', () => {
    const text = [
      '$$x$$', '$x', '时，$x$', '$\\{a$', '$a*b$', '$\\begin{x}$', '$\\phantom{x}$', '## The $x$ case', '[$x$](a.md)',
      '', 'A $(x)_k + a_{ij}$ end', '', '- item', '', '  ```math', '  x', '  ```', '', '```math', '```',
      '$' + '{'.repeat(1000) + '$',
    ].join('\n');
    expect(checkMath(text).map(e => [e.line, e.code])).toEqual([
      [1, 'math-dollars'], [2, 'math-unpaired'], [3, 'math-delimiter'], [4, 'math-escape'], [5, 'math-character'],
      [6, 'math-environment'], [7, 'math-macro'], [8, 'math-heading'], [9, 'math-delimiter'], [9, 'math-link-text'],
      [11, 'math-emphasis'],
      [15, 'math-block-list'], [19, 'math-block-empty'], [21, 'math-budget'],
    ]);
  });

  it('sorts by line and then message, as Python sorts the pairs', () => {
    expect(messages('$ x\\{*$')).toEqual([
      '$ x\\{*$: no space just inside the $ delimiters', "$ x\\{*$: Markdown changes '\\{'; use a named command",
      '$ x\\{*$: inline math must not contain *',
    ]);
    expect(checkMath('$ x\\{*$').map(e => e.message)).toEqual([
      "$ x\\{*$: Markdown changes '\\{'; use a named command", '$ x\\{*$: inline math must not contain *',
      '$ x\\{*$: no space just inside the $ delimiters',
    ]);
  });
});

describe('the input check-docs gave the checker (blank_front_matter)', () => {
  it('blanks the front matter and keeps the line numbers', () => {
    const text = '---\nkind: adr\nmath: $x\n---\n\n# 标题\n$y\n';
    expect(splitFrontMatter(text)).toEqual([['kind: adr', 'math: $x'], 4]);
    expect(splitFrontMatter('# 标题\n---\n')).toEqual([undefined, 0]);
    expect(splitFrontMatter('---\nkind: adr\n')).toEqual([undefined, 0]);
    expect(blankFrontMatter(text)).toBe('\n\n\n\n\n# 标题\n$y\n');
    expect(pairs(blankFrontMatter(text))).toEqual([[7, 'unpaired $; put a literal dollar sign in a code span']]);
    expect(blankFrontMatter('# 标题\n$y\n')).toBe('# 标题\n$y\n');
  });

  it('splits lines as str.splitlines() and keeps their separators after the block', () => {
    expect(blankFrontMatter('---\r\na: 1\r\n---\r\nx\ry\u2028z')).toBe('\n\n\nx\ry\u2028z');
    expect(checkMath('a\rb $x\u2028$y').map(e => e.line)).toEqual([2, 3]);
  });
});

describe("Python's reading of characters", () => {
  it('counts positions in code points', () => {
    // "_" after an astral letter (U+1D400) is flanked by a letter, as after "x": GitHub pairs nothing here, while after ")"
    // it does (Python's str.isalnum() of the code point, not of half a surrogate pair).
    const emphasis = (text: string) => checkMath(text).filter(e => e.code === 'math-emphasis');
    expect(emphasis('A $𝐀_k + a_{ij}$ end')).toEqual([]);
    expect(emphasis('A $x_k + a_{ij}$ end')).toEqual([]);
    expect(emphasis('A $(x)_k + a_{ij}$ end')).toHaveLength(1);
    expect(messages('😀$x$')).toEqual(["$x$: the opening $ must follow a space, '(' or the line start"]);
  });

  it("takes Python's whitespace", () => {
    // U+3000 is whitespace for str.isspace(), U+FEFF is not (JavaScript's \s has it).
    expect(messages('时，\u3000$x$')).toEqual([]);
    expect(messages('\ufeff$x$')).toEqual(["$x$: the opening $ must follow a space, '(' or the line start"]);
    // A heading after up to three whitespace characters, \t and U+00A0 included.
    expect(messages('\t## $x$').some(e => e === 'headings must not contain math')).toBe(true);
    // A list item's marker after any digits of category Nd.
    expect(checkMath('Over $\\mathbb{F}_p$ the\n٣. coefficient $a_{ij}$')).toEqual([]);
  });
});

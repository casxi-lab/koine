// The parse layer is the one place that imports the Markdown and YAML parse packages. Every source
// file of atlas/ outside parse/ is scanned for string literals (in single or double quotes or
// backticks) whose content is such a package's name or begins with the name and a slash: an import
// of the usual shapes (static, type-only, export … from, dynamic, require, createRequire, a template
// string) names its package in such a literal, so finding none is the check, whatever the
// statement looks like. Only names written out as they are in the source are found: a name
// disguised on purpose (an escape, a concatenation, a relative path into node_modules) is out of
// scope. A package named in a comment in quotes counts as well; write it without them. The site's
// renderer may use the rendering packages, and takes its syntax from parse/syntax.ts; no code
// imports the old paths of the modules that moved into parse/.

import { readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
/** Directories of atlas/'s top level that hold no source of its own. */
const SKIP_TOP = new Set(['node_modules', 'dist', '.cache', 'public', 'test-results', 'playwright-report']);
const SOURCE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;

/** Packages that read Markdown or YAML into a syntax tree, data or anchors: names, and name prefixes. */
const PARSE_PACKAGES = ['unified', 'remark-parse', 'remark-gfm', 'remark-math', 'yaml', 'github-slugger', 'mdast-util-from-markdown', 'mdast-util-math'];
const PARSE_PREFIXES = ['micromark', 'mdast-util-gfm'];
/** Packages that render Markdown in the site, and the one file that may name them. */
const RENDER_PACKAGES = ['react-markdown', 'rehype-katex'];
const RENDERER = 'src/components/markdown/MarkdownView.tsx';
/** This file names the packages as data. */
const SELF = 'tests/parse/imports.test.ts';
/** The old paths of the modules that moved into parse/: gone since koine/0.3/A01/T00 batch 3 (DD-194); no code imports them. */
const OLD_PATHS = new Set(['extractor/lib/md', 'extractor/lib/frontmatter', 'extractor/lib/slug']);

/** Whether `rel` (a path under atlas/, `/`-separated) is a source file the scan reads. */
export function scanned(rel: string): boolean {
  return SOURCE.test(rel) && !SKIP_TOP.has(rel.split('/')[0]);
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    const rel = relative(ATLAS, p).split('\\').join('/');
    if (e.isDirectory()) {
      if (!SKIP_TOP.has(rel)) sourceFiles(p, out);
    } else if (scanned(rel)) {
      out.push(rel);
    }
  }
  return out;
}

/**
 * The contents of the quoted strings of a text: from each single or double quote or backtick to the
 * next one of the same kind on the line, with no quote of any kind between (a package name has none).
 * Every quote starts a candidate, so a stray apostrophe (in a comment, say) hides nothing.
 */
export function literals(text: string): string[] {
  return [...text.matchAll(/(?=(['"`])([^'"`\n]*)\1)/g)].map(m => m[2]);
}

/** The package a literal names: one of `names`, or a name with one of `prefixes`, maybe followed by `/…`. */
function packageIn(lit: string, names: readonly string[], prefixes: readonly string[] = []): string | undefined {
  const head = lit.split('/')[0];
  if (names.includes(head) || prefixes.some(p => head === p || head.startsWith(`${p}-`))) return head;
  return undefined;
}

/** What is wrong with one source file: parse or render packages named where they may not be, old paths imported. */
export function problems(rel: string, text: string): string[] {
  const out: string[] = [];
  for (const lit of literals(text)) {
    const parse = packageIn(lit, PARSE_PACKAGES, PARSE_PREFIXES);
    if (parse && !rel.startsWith('parse/') && rel !== SELF) out.push(`${rel} names ${parse}`);
    const render = packageIn(lit, RENDER_PACKAGES);
    if (render && rel !== RENDERER && rel !== SELF) out.push(`${rel} names ${render}`);
    if (lit.startsWith('.')) {
      const target = posix.join(posix.dirname(rel), lit).replace(/\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/, '');
      if (OLD_PATHS.has(target)) out.push(`${rel} imports ${lit}`);
    }
  }
  return out;
}

const files = sourceFiles(ATLAS);

describe('the scan', () => {
  it('catches an import of any shape', () => {
    const at = 'extractor/x.ts';
    const cases = [
      "import a from 'x'; import b from 'yaml';",                     // a second import on the line
      "/* note */ import YAML from 'yaml';",                         // after a block comment
      'const m = await import(`yaml`);',                             // a template string
      "const req = createRequire(import.meta.url); req('yaml');",     // createRequire
      "import { /* don't */ parse } from 'yaml';",                   // a quote in a comment of the clause
      "import type { Root } from 'remark-parse';",                   // a type import
      "export { parse } from 'yaml';",                               // export … from
      "import { regex } from 'github-slugger/regex.js';",            // a subpath
      "import { fromMarkdown } from 'mdast-util-from-markdown';",    // a parser below remark
      "import { parse } from 'micromark';",
      "import { gfmTableFromMarkdown } from 'mdast-util-gfm-table';",
      "import { mathFromMarkdown } from 'mdast-util-math';",
    ];
    for (const text of cases) expect(problems(at, text), text).not.toEqual([]);
    expect(problems('extractor/x.ts', "import Markdown from 'react-markdown';")).toEqual(['extractor/x.ts names react-markdown']);
  });

  it('reads every kind of source file, and skips only the top-level directories without source', () => {
    expect(['a.ts', 'a.tsx', 'a.mts', 'a.cts', 'a.js', 'a.jsx', 'a.mjs', 'a.cjs'].map(f => scanned(`extractor/${f}`))).toEqual(Array(8).fill(true));
    expect(scanned('src/public/x.ts')).toBe(true);
    expect(scanned('extractor/node_modules/x.ts')).toBe(true);
    expect(scanned('public/x.ts')).toBe(false);
    expect(scanned('node_modules/yaml/index.js')).toBe(false);
    expect(scanned('extractor/x.md')).toBe(false);
  });

  it('finds the old paths with or without an extension', () => {
    for (const spec of ['./lib/md.ts', './lib/md.js', './lib/md', './lib/slug.mjs']) {
      expect(problems('extractor/timeline.ts', `import { x } from '${spec}';`)).toEqual([`extractor/timeline.ts imports ${spec}`]);
    }
    expect(problems('extractor/lib/documents.ts', "import { x } from './frontmatter.js';")).toEqual(['extractor/lib/documents.ts imports ./frontmatter.js']);
  });

  it('lets parse/ and the renderer name their packages, and leaves other strings alone', () => {
    expect(problems('parse/md.ts', "import { unified } from 'unified'; import a from 'remark-parse';")).toEqual([]);
    expect(problems(RENDERER, "import Markdown from 'react-markdown'; import k from 'rehype-katex';")).toEqual([]);
    expect(problems('extractor/x.ts', "const ext = 'yaml.md'; const kind = 'yamlish'; const p = 'parse/md.ts';")).toEqual([]);
  });
});

describe('the one syntax layer', () => {
  it('reads the source files of atlas/, parse/ among them', () => {
    expect(files).toContain('parse/md.ts');
    expect(files).toContain(SELF);
    expect(literals(readFileSync(join(ATLAS, 'parse/md.ts'), 'utf8'))).toContain('remark-parse');
  });

  it('has no source file outside parse/ name a parse package, the rendering packages only in the renderer, and no code import the old paths', () => {
    expect(files.flatMap(rel => problems(rel, readFileSync(join(ATLAS, rel), 'utf8')))).toEqual([]);
  });

  it('has the renderer take its syntax from the parse layer', () => {
    expect(literals(readFileSync(join(ATLAS, RENDERER), 'utf8'))).toContain('../../../parse/syntax.ts');
  });
});

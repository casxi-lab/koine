// The parse layer is the one place that imports the Markdown and YAML parse packages: every source
// file of atlas/ is scanned for its imports (static, `export … from`, dynamic and `require`, type
// imports included), and only modules under parse/ may name these packages or their subpaths. The
// site's renderer may use the rendering packages, and takes its syntax from parse/syntax.ts.

import { readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const SKIP = new Set(['node_modules', 'dist', '.cache', 'public', 'test-results', 'playwright-report']);
const SOURCE = /\.(?:ts|tsx|js|mjs|cjs)$/;

/** Packages that read Markdown or YAML into a syntax tree, data or anchors. */
const PARSE_PACKAGES = ['unified', 'remark-parse', 'remark-gfm', 'remark-math', 'yaml', 'github-slugger'];
/** Packages that render Markdown in the site, and the one file that may use them. */
const RENDER_PACKAGES = ['react-markdown', 'rehype-katex'];
const RENDERER = 'src/components/markdown/MarkdownView.tsx';

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) sourceFiles(p, out);
    else if (SOURCE.test(e.name)) out.push(p);
  }
  return out;
}

const SPECIFIERS = [
  /(?:^|\n)[ \t]*(?:import|export)\b[^'";]*?\bfrom[ \t]*['"]([^'"\n]+)['"]/g,
  /(?:^|\n)[ \t]*import[ \t]*['"]([^'"\n]+)['"]/g,
  /\bimport\([ \t]*['"]([^'"\n]+)['"][ \t]*\)/g,
  /\brequire\([ \t]*['"]([^'"\n]+)['"][ \t]*\)/g,
];

/** The module specifiers a source text imports. */
export function importsOf(text: string): string[] {
  return [...new Set(SPECIFIERS.flatMap(re => [...text.matchAll(re)].map(m => m[1])))];
}

/** The package a specifier names (`a`, `@s/a`), or undefined for a relative or `node:` path. */
function packageOf(spec: string): string | undefined {
  if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:') || spec.startsWith('@/') || spec.startsWith('@shared/')) return undefined;
  const parts = spec.split('/');
  return spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

const importers = new Map<string, string[]>();
/** The modules that moved into parse/: their old paths only re-export them, for earlier records. */
const OLD_PATHS = new Set(['extractor/lib/md', 'extractor/lib/frontmatter', 'extractor/lib/slug']);
const oldPaths: string[] = [];
for (const file of sourceFiles(ATLAS)) {
  const rel = relative(ATLAS, file).split('\\').join('/');
  for (const spec of importsOf(readFileSync(file, 'utf8'))) {
    const pkg = packageOf(spec);
    if (pkg) importers.set(pkg, [...(importers.get(pkg) ?? []), rel]);
    const target = spec.startsWith('.') ? posix.join(posix.dirname(rel), spec).replace(/\.ts$/, '') : '';
    if (OLD_PATHS.has(target)) oldPaths.push(`${rel} imports ${spec}`);
  }
}

describe('the import scan', () => {
  it('reads static, type, export-from, dynamic and require imports', () => {
    expect(importsOf([
      "import a from 'pa';",
      "import type { B } from 'pb/sub.js';",
      'import {\n  c,\n  d,\n} from "pc";',
      "export { e } from 'pe';",
      "import 'pf';",
      "const g = await import('pg');",
      "const h = require('ph');",
      "// not an import: the word from 'px' inside a comment",
    ].join('\n')).sort()).toEqual(['pa', 'pb/sub.js', 'pc', 'pe', 'pf', 'pg', 'ph']);
  });

  it('finds the parse layer importing the parse packages', () => {
    expect(importers.get('remark-parse')).toEqual(['parse/md.ts']);
    expect(importers.get('yaml')).toEqual(['parse/frontmatter.ts']);
  });
});

describe('the one syntax layer', () => {
  it('has only parse/ modules import the Markdown and YAML parse packages', () => {
    const outside = PARSE_PACKAGES.flatMap(p => (importers.get(p) ?? []).filter(f => !f.startsWith('parse/')).map(f => `${f} imports ${p}`));
    expect(outside).toEqual([]);
  });

  it('has code import the parse layer, not the old paths that re-export it', () => {
    expect(oldPaths).toEqual([]);
  });

  it('has the rendering packages only in the site renderer', () => {
    const outside = RENDER_PACKAGES.flatMap(p => (importers.get(p) ?? []).filter(f => f !== RENDERER).map(f => `${f} imports ${p}`));
    expect(outside).toEqual([]);
    expect(importsOf(readFileSync(join(ATLAS, RENDERER), 'utf8'))).toContain('../../../parse/syntax.ts');
  });
});

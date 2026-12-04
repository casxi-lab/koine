// The Markdown syntax the parse layer reads: CommonMark (remark-parse) with GitHub's extensions
// (remark-gfm: tables, task lists, autolinks, strikethrough, footnotes) and `$…$` math
// (remark-math). parse/md.ts parses with exactly these; the site's renderer
// (src/components/markdown/MarkdownView.tsx) renders with them, so the two read the same syntax.
// Plain module: it runs in the browser as well as in Node.

import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import type { PluggableList } from 'unified';

/** The syntax extensions after remark-parse, in order. */
export const remarkSyntax: PluggableList = [remarkGfm, remarkMath];

// Relative links in table cells (koine/0.3/A05/T02 D1, inventory no 10; ADR-0082 decision 18: 行内的
// 相对链接按原页位置改基). The importer rebases a cell's relative links to the repository root, a
// leading `/` (GitHub reads it so); the renderer writes them back relative to the rendered page;
// the comparison resolves both sides to the root before comparing (OD-D285 question 2: 相对链接按原页
// 位置改基后的目标). A same-page anchor (`#…`), a link with a scheme and a link that leaves the
// repository stay as written.

import { posix } from 'node:path';

/** An inline link's destination in raw Markdown: `](dest)` or `](dest "title")`. */
const LINK = /\]\(([^()\s]+)((?:\s+"[^"]*")?)\)/g;

const external = (url: string) => /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//') || url.startsWith('#');

/** The root form of a destination relative to `page` (`/path#anchor`), or undefined when it stays as written. */
export function rootOf(page: string, url: string): string | undefined {
  if (external(url) || url.startsWith('/')) return undefined;
  const hash = url.indexOf('#');
  const rel = hash === -1 ? url : url.slice(0, hash);
  const anchor = hash === -1 ? '' : url.slice(hash);
  if (rel === '') return undefined;
  const joined = posix.normalize(posix.join(posix.dirname(page), rel));
  if (joined.startsWith('..') || posix.isAbsolute(joined)) return undefined;
  return `/${joined}${anchor}`;
}

/** The cell with its relative links rebased to the repository root (`/…`), as the original page at `page` reads them. */
export function toRoot(cell: string, page: string): string {
  return cell.replace(LINK, (all, url: string, title: string) => {
    const r = rootOf(page, url);
    return r === undefined ? all : `](${r}${title})`;
  });
}

/** The cell with its root links (`/…`) written relative to a page at `page`. */
export function fromRoot(cell: string, page: string): string {
  const dir = posix.dirname(page);
  return cell.replace(LINK, (all, url: string, title: string) => {
    if (!url.startsWith('/') || url.startsWith('//')) return all;
    const hash = url.indexOf('#');
    const path = (hash === -1 ? url : url.slice(0, hash)).slice(1);
    const anchor = hash === -1 ? '' : url.slice(hash);
    const rel = posix.relative(dir, path) || posix.basename(path);
    return `](${rel}${anchor}${title})`;
  });
}

/** The cell with every link resolved to the root, relative ones from `page` (for the comparison). */
export const rootLinks = (cell: string, page: string): string => toRoot(cell, page);

/**
 * The repository paths a cell's links point to, relative ones resolved from `page` (no leading `/`, no
 * anchor): the 记入 cell's targets, which the importer's `recorded_in` candidate and the comparison
 * both read (one function, verification 1 N6).
 */
export function linkTargets(cell: string, page: string): string[] {
  return [...cell.matchAll(/\]\(([^()\s]+)/g)].map(m => (rootOf(page, m[1]) ?? m[1]).replace(/^\//, '').replace(/#.*$/, ''));
}

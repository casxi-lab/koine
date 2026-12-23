// The readings that the stage checks share (sources/stages.ts for the plans, sources/stage-pages.ts for the status
// pages and the progress overview; koine/0.3/A01/T01), and the reader of the status pages (sources/status.ts) the one that
// tells the findings tables (findingTablesOf): the streams and the IDs of the projects in the stage format, a
// table cell and a section as scripts/check_krepi_stages.py read them, and the rows of the tables of a type of the
// table spec.

import type { MdDoc, MdTable } from '../../parse/md.ts';
import { projectNames, projectPattern } from '../lib/projects.ts';
import { bindTable, tableSpec, type BoundTable } from '../lib/spec.ts';

/**
 * The stream letters of each project in the stage format (plans/<p>.md): the founded projects of the key table, each
 * with the 主线字母 of its row (lib/projects.ts); kyma's IDs are retired (ADR-0036), and it is not one.
 */
export function stageStreams(): Readonly<Record<string, string>> {
  const p = projectNames();
  return Object.fromEntries(p.founded.map(name => [name, p.streams[name]]));
}
/** The stream letters of all of them, sorted. */
export const stageLetters = (): string => [...new Set(Object.values(stageStreams()).join(''))].sort().join('');
/** An ID of any of them, anchored: stage major, minor, stream, milestone number, task number. */
export const ident = (): RegExp => projectPattern('stage-ident', () => new RegExp(`^[a-z]+/(\\d+)\\.(\\d+)/([${stageLetters()}])(\\d{2})(?:/T(\\d{2}))?$`));

/** A cell as the checker read it: trimmed, backticks at either end removed. */
export const bare = (cell: string) => cell.trim().replace(/^`+|`+$/g, '');

/** The [first, last] lines of the section under a heading, up to the next heading of the same or a higher level. */
export function sectionSpan(lines: readonly string[], depth: number, title: string): [number, number] | undefined {
  const at = lines.findIndex(l => new RegExp(`^#{${depth}}[ \\t]+${title}[ \\t]*$`).test(l));
  if (at === -1) return undefined;
  const stop = new RegExp(`^#{1,${depth}}(?:\\s|$)`);
  for (let i = at + 1; i < lines.length; i++) if (stop.test(lines[i])) return [at + 1, i];
  return [at + 1, lines.length];
}

/** A table row: its line and cells as the checker read them. */
export interface Row {
  line: number;
  cells: string[];
}

/** The rows of the tables of `types` on the page, in document order. */
export function typedRows(doc: MdDoc, types: readonly string[], legacy: boolean): Row[] {
  return doc.tables().filter(t => bindTable(t, types, legacy)).flatMap(t => t.rows.map(r => ({ line: r.line, cells: r.cells.map(bare) })));
}

/**
 * The findings tables of the `## 发现登记` section (T14; 0.3's DD-267 (d)): the ones whose header starts with 编号, 日期 and
 * 状态, or is T14's (`legacy`: an old header of it too, lib/legacy.ts), in document order; `bound` its columns, without
 * which the table is not read as T14's; `disposed` whether it is under the section's `### 已处置`.
 */
export function findingTablesOf(doc: MdDoc, legacy: boolean): { t: MdTable; bound?: BoundTable; disposed: boolean }[] {
  const section = doc.allSections().find(s => s.depth === 2 && s.title === '发现登记');
  if (!section) return [];
  const disposed = doc.allSections().filter(s => s.depth === 3 && s.title === '已处置' && section.contains(s.line));
  const first = (tableSpec()?.names('T14') ?? []).slice(0, 3);
  return doc.tables(section).flatMap(t => {
    const bound = bindTable(t, 'T14', legacy);
    if (!bound && !(first.length === 3 && first.every((h, i) => t.headers[i]?.trim() === h))) return [];
    return [{ t, ...(bound ? { bound } : {}), disposed: disposed.some(s => s.contains(t.line)) }];
  });
}

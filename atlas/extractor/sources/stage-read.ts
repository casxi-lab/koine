// The readings that the stage checks share (sources/stages.ts for the plans, sources/stage-pages.ts for the status
// pages; koine/0.3/A01/T01): a table cell and a section as scripts/check_krepi_stages.py read them, and the rows of
// the tables of a type of the table spec.

import type { MdDoc } from '../../parse/md.ts';
import { bindTable } from '../lib/spec.ts';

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

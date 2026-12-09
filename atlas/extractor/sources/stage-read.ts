// The readings that the stage checks share (sources/stages.ts for the plans, sources/stage-pages.ts for the status
// pages and the progress overview; koine/0.3/A01/T01): the streams and the IDs of the projects in the stage format, a
// table cell and a section as scripts/check_krepi_stages.py read them, and the rows of the tables of a type of the
// table spec.

import type { MdDoc } from '../../parse/md.ts';
import { projectNames, projectPattern } from '../lib/projects.ts';
import { bindTable } from '../lib/spec.ts';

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

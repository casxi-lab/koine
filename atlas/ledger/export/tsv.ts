// The TSV dialect of the ledger's snapshots (koine's docs/governance/metadata.md, 数据文件 and
// 台账导出的文件; inventory rows 70 and 71): UTF-8 without a BOM, LF after every line, the header
// first, tabs between cells, every row as wide as the header. An empty value is `-`, a value that is
// exactly `-` is `\-`; backslash, tab, newline and carriage return are `\\`, `\t`, `\n`, `\r`; in a
// list column the items are joined by `;` and a `;` inside an item is `\;`. An empty list is `-`.

/** One cell: undefined, null and '' are empty (`-`). */
export type Cell = string | number | null | undefined | readonly string[];

const escapeText = (s: string): string => s.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');

export function tsvCell(v: Cell): string {
  if (v === undefined || v === null || v === '') return '-';
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v) || v < 0) throw new Error(`a snapshot cell holds ${v}, not an integer ≥ 0`);
    return String(v);
  }
  if (typeof v === 'string') return v === '-' ? '\\-' : escapeText(v);
  const items = v.filter(x => x !== '');
  if (items.length === 0) return '-';
  return items.map(x => (x === '-' ? '\\-' : escapeText(x).replace(/;/g, '\\;'))).join(';');
}

/** A whole table: the header line and one line per row, each ending with LF. */
export function tsvTable(header: readonly string[], rows: readonly (readonly Cell[])[]): string {
  for (const h of header) if (!/^[a-z][a-z0-9_]*$/.test(h)) throw new Error(`the column ${JSON.stringify(h)} is not snake_case ASCII`);
  const lines = [header.join('\t')];
  for (const r of rows) {
    if (r.length !== header.length) throw new Error(`a row has ${r.length} cells for ${header.length} columns`);
    lines.push(r.map(tsvCell).join('\t'));
  }
  return `${lines.join('\n')}\n`;
}

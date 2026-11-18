// Tables of MarkdownView. casxi-build plan tables carry whole paragraphs per cell (a task row's
// 完成判据 runs to 5000 characters), so a plain GFM table grows tens of thousands of pixels tall.
// Here:
// - column widths come from the column's content (header and 90th-percentile cell length, CJK
//   counted as one em, Latin as ~0.56 em, entity chips with their icon), with table-layout fixed,
//   so short columns stay narrow and prose columns get a readable measure;
// - the table scrolls sideways inside its own box; on wide screens a narrow first column (IDs)
//   stays pinned while the rest scrolls;
// - cells whose estimated height passes ~9 lines are clamped to 6 lines (estimated per layout:
//   phone columns are narrower); the row's first cell carries 展开本行 (a click on a faded cell
//   does the same), so a row opens as one unit; 全部展开 above the table opens every row; a
//   highlighted row (`?lines=`) starts open.

import type { Element, ElementContent } from 'hast';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { createContext, useContext, useMemo, useState, type ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';

type WithNode<T extends keyof React.JSX.IntrinsicElements> = ComponentProps<T> & { node?: Element };

/** Rendered width of text in em at the table font (CJK and full-width ≈ 1em, other ≈ 0.55em). */
function textEm(s: string): number {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0;
    n += c >= 0x2e80 ? 1 : c === 32 ? 0.3 : 0.56;
  }
  return n;
}

interface CellInfo {
  /** Width of each line (split at <br>) in em. */
  lines: number[];
}

/** Text runs of a cell: line widths (em), entity chips counted with their icon and padding. */
function cellInfo(node: Element): CellInfo {
  const lines: number[] = [0];
  const walk = (c: ElementContent) => {
    if (c.type === 'text') {
      lines[lines.length - 1] += textEm(c.value);
    } else if (c.type === 'element') {
      if (c.tagName === 'br') {
        lines.push(0);
        return;
      }
      if (c.tagName === 'entity-ref') lines[lines.length - 1] += 2.2;
      if (c.tagName === 'code') lines[lines.length - 1] += 0.6;
      for (const k of c.children) walk(k);
    }
  };
  for (const k of node.children) walk(k);
  return { lines };
}

const rowsOf = (table: Element): Element[] => {
  const out: Element[] = [];
  for (const sec of table.children) {
    if (sec.type !== 'element') continue;
    if (sec.tagName === 'tr') out.push(sec);
    else if (sec.tagName === 'thead' || sec.tagName === 'tbody') {
      for (const r of sec.children) if (r.type === 'element' && r.tagName === 'tr') out.push(r);
    }
  }
  return out;
};

const cellsOf = (row: Element): Element[] =>
  row.children.filter((c): c is Element => c.type === 'element' && (c.tagName === 'td' || c.tagName === 'th'));

// 13px table font; 1rem = 16px.
const EM = 13 / 16;
const PAD = 1.6;          // cell padding + border, rem
const MIN_W = 4.5;        // rem
const MAX_W = 26;         // rem, desktop measure of prose columns
const PHONE_MAX_W = 17;   // rem
const CLAMP_FROM = 9;     // estimated lines at which a cell clamps
export const CLAMP_LINES = 6;

export interface TableLayout {
  widths: number[];       // rem, desktop
  phoneWidths: number[];  // rem, phones
  /** Start offsets of cells to clamp at desktop and phone column widths, and of the first cell of
   *  each row that has one (it carries the row's 展开 toggle). */
  clamped: Set<number>;
  clampedPhone: Set<number>;
  /** Number of rows with a clamped cell (desktop, phone). */
  clampedRows: number;
  clampedRowsPhone: number;
  sticky: boolean;
}

function p90(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * 0.9))];
}

export function tableLayout(table: Element): TableLayout {
  const rows = rowsOf(table);
  const head = rows[0];
  const body = rows.slice(1);
  const ncol = Math.max(0, ...rows.map(r => cellsOf(r).length));
  const headEm: number[] = Array(ncol).fill(0);
  if (head) cellsOf(head).forEach((c, i) => (headEm[i] = Math.max(...cellInfo(c).lines)));
  const cols: number[][] = Array.from({ length: ncol }, () => []);
  const infos = new Map<Element, CellInfo>();
  for (const r of body) {
    cellsOf(r).forEach((c, i) => {
      const info = cellInfo(c);
      infos.set(c, info);
      cols[i]?.push(Math.max(...info.lines));
    });
  }
  const widths = cols.map((lens, i) => {
    const want = Math.max(headEm[i] ?? 0, p90(lens)) * EM + PAD;
    return Math.round(Math.min(MAX_W, Math.max(MIN_W, want)) * 4) / 4;
  });
  const phoneWidths = widths.map(w => Math.min(w, PHONE_MAX_W));
  const clampAt = (ws: number[]) => {
    const set = new Set<number>();
    let rowsN = 0;
    for (const r of body) {
      let any = false;
      const cells = cellsOf(r);
      cells.forEach((c, i) => {
        const info = infos.get(c);
        const w = ws[i];
        if (!info || !w) return;
        const cpl = Math.max(4, (w - PAD) / EM);
        const est = info.lines.reduce((s, l) => s + Math.max(1, Math.ceil(l / cpl)), 0);
        const at = c.position?.start.offset;
        if (est > CLAMP_FROM && at !== undefined) {
          set.add(at);
          any = true;
        }
      });
      if (any) {
        rowsN++;
        const first = cells[0]?.position?.start.offset;
        if (first !== undefined) set.add(-1 - first);
      }
    }
    return [set, rowsN] as const;
  };
  const [clamped, clampedRows] = clampAt(widths);
  const [clampedPhone, clampedRowsPhone] = clampAt(phoneWidths);
  const sticky = ncol >= 3 && (widths[0] ?? 99) <= 12 && widths.reduce((s, w) => s + w, 0) > 40;
  return { widths, phoneWidths, clamped, clampedPhone, clampedRows, clampedRowsPhone, sticky };
}

// ------------------------------------------------------------------------------------------------

const TableCtx = createContext<{ layout?: TableLayout; clamped?: Set<number>; allOpen: boolean }>({ allOpen: false });
const RowCtx = createContext<{ open: boolean; toggle: () => void } | undefined>(undefined);

export function MdTable({ node, className, ...props }: WithNode<'table'>) {
  const layout = useMemo(() => (node ? tableLayout(node) : undefined), [node]);
  const [allOpen, setAllOpen] = useState(false);
  const desktop = useIsDesktop();
  const clamped = layout && (desktop ? layout.clamped : layout.clampedPhone);
  const clampedRows = layout ? (desktop ? layout.clampedRows : layout.clampedRowsPhone) : 0;
  const dataLine = (props as Record<string, unknown>)['data-line'] as number | undefined;
  const total = layout?.widths.reduce((s, w) => s + w, 0) ?? 0;
  const phoneTotal = layout?.phoneWidths.reduce((s, w) => s + w, 0) ?? 0;
  const style = layout
    ? ({ '--md-tw': `${total}rem`, '--md-tw-phone': `${phoneTotal}rem` } as React.CSSProperties)
    : undefined;
  const ctx = useMemo(() => ({ layout, clamped, allOpen }), [layout, clamped, allOpen]);
  return (
    <TableCtx.Provider value={ctx}>
      <div className="md-table-block" data-line={dataLine}>
        {clampedRows > 0 && (
          <div className="md-table-bar">
            <span>
              {clampedRows} 行的长单元格只显示前 {CLAMP_LINES} 行
            </span>
            <button type="button" onClick={() => setAllOpen(o => !o)} aria-pressed={allOpen} className="md-table-btn">
              {allOpen ? <ChevronsDownUp aria-hidden /> : <ChevronsUpDown aria-hidden />}
              {allOpen ? '全部收起' : '全部展开'}
            </button>
          </div>
        )}
        <div className="md-table-wrap scrollbar-thin" tabIndex={0} role="region" aria-label="表格（可横向滚动）">
          <table {...props} className={cn(className, layout && 'md-t', layout?.sticky && 'md-t-sticky')} style={style}>
            {layout && (
              <colgroup>
                {layout.widths.map((w, i) => (
                  <col
                    key={i}
                    style={{ '--md-cw': `${w}rem`, '--md-cw-phone': `${layout.phoneWidths[i]}rem` } as React.CSSProperties}
                  />
                ))}
              </colgroup>
            )}
            {props.children}
          </table>
        </div>
      </div>
    </TableCtx.Provider>
  );
}

export function MdTr({ node: _node, className, children, ...props }: WithNode<'tr'>) {
  const { allOpen } = useContext(TableCtx);
  const highlighted = typeof className === 'string' && className.split(/\s+/).includes('md-hl');
  const [open, setOpen] = useState(highlighted);
  const value = useMemo(() => ({ open: open || allOpen, toggle: () => setOpen(o => !o) }), [open, allOpen]);
  return (
    <RowCtx.Provider value={value}>
      <tr {...props} className={className}>
        {children}
      </tr>
    </RowCtx.Provider>
  );
}

export function MdTd({ node, children, ...props }: WithNode<'td'>) {
  const { clamped, allOpen } = useContext(TableCtx);
  const row = useContext(RowCtx);
  const at = node?.position?.start.offset;
  // First cells of clamped rows are stored as -1 - offset.
  const clamp = !!clamped && at !== undefined && clamped.has(at);
  const lead = !!clamped && at !== undefined && clamped.has(-1 - at);
  if (!clamp && !lead) return <td {...props}>{children}</td>;
  const open = row?.open || allOpen;
  return (
    <td {...props}>
      {clamp ? (
        <div
          className={cn('md-cell', !open && 'md-cell-clamped')}
          style={open ? undefined : { WebkitLineClamp: CLAMP_LINES }}
          onClick={
            open || !row
              ? undefined
              : ev => {
                  // A click on the faded text opens the row; links and chips inside keep working.
                  if ((ev.target as HTMLElement).closest('a,button') || window.getSelection()?.toString()) return;
                  row.toggle();
                }
          }
          title={open ? undefined : '点击展开本行'}
        >
          {children}
        </div>
      ) : (
        children
      )}
      {lead && row && !allOpen && (
        <div>
          <button type="button" className="md-cell-toggle" onClick={row.toggle} aria-expanded={open}>
            {open ? <ChevronsDownUp aria-hidden /> : <ChevronsUpDown aria-hidden />}
            {open ? '收起本行' : '展开本行'}
          </button>
        </div>
      )}
    </td>
  );
}

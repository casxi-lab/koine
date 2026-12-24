// Catalogues: roadmap stages R00–R06 (plans/roadmap.md), capabilities CAP-01–23
// (docs/product/capabilities.md) and interfaces IF-01–22 (docs/architecture/interfaces.md, 初始接口清单).
//
// The numbering of the capabilities and interfaces is the judgment koine/0.3/A01/T02 batch 3 moved from
// scripts/check-docs.py (validate; progress/data/koine-0.3/a01-t02-port-map.tsv rows 6 and 8): the IDs are unique and
// contiguous from 01 and hold at least CAP-01–CAP-23 and IF-01–IF-22, else the error `catalog-ids` with the checker's
// message. The capabilities are the rows of the tables of T34 (metadata.md's table spec) and the list items T34's
// lead names, an item whose text starts with `**CAP-nn` and whitespace (the checker: a line `- **CAP-nn …` at the start
// of a line; here the parse layer's list items, nested ones and the other markers too, outside code and block quotes);
// the interfaces the rows of the T35 table (a page without one holds none). A page that is not at the commit read holds
// none (the checker read it as empty): the warning `plan-missing` of sources/plans.ts says so, and so does
// `catalog-ids`, an error, when parsePlans has the commit's file list in a run with a table spec that is not of a head
// read as history.

import type { Capability, Diagnostic, Md, Stage } from '../../shared/model.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { parsePage } from '../lib/memory.ts';
import { cellAt, headerText, historyRun, tableSpec, typedTables } from '../lib/spec.ts';
import { plain } from './plans-util.ts';

export interface PlanCapability extends Capability {
  /** Third column: 验收落点与归属 / 依赖与验收落点 (capabilities), 最迟确定阶段 (interfaces). */
  acceptance?: Md;
}

export function parseRoadmap(text: string, path: string, ctx: ParseCtx): { stages: Stage[]; diagnostics: Diagnostic[] } {
  const doc = parsePage(text);
  const diagnostics: Diagnostic[] = [];
  const stages: Stage[] = [];
  // T33: 阶段, 交付目标, 仓库启动/依赖, 验收边界.
  const found = typedTables(doc.tables(), 'T33')[0];
  if (!found) {
    diagnostics.push(diag('error', 'table-header-drift', `${path}: no ${headerText('T33')} table`, ctx.src(path)));
    return { stages, diagnostics };
  }
  const { t, b } = found;
  for (const row of t.rows) {
    const m = /^(R0[0-6])\s+(.+)$/.exec(plain(cellAt(b, row, 0) ?? ''));
    if (!m) {
      diagnostics.push(diag('warning', 'roadmap-row', `${path}: row ${JSON.stringify(row.plain[0])} is not a stage`, ctx.src(path, row.line)));
      continue;
    }
    const goal = cellAt(b, row, 1) ?? '';
    stages.push({
      id: m[1], kind: 'stage', title: m[2], key: m[1], summary: goal, goal,
      start: cellAt(b, row, 2) ?? '', acceptance: cellAt(b, row, 3) ?? '',
      work: 'PLANNED', result: 'NOT RUN', evidence: '', versions: [], src: ctx.src(path, row.line),
    });
  }
  const keys = stages.map(s => s.key).join();
  if (keys !== 'R00,R01,R02,R03,R04,R05,R06') diagnostics.push(diag('warning', 'roadmap-stages', `${path}: stages are ${keys}`, ctx.src(path, t.line)));
  return { stages, diagnostics };
}

/**
 * CAP-nn: rows of the T34 tables whose first cell is "CAP-nn <name>" (three cells, as written), and list items
 * "**CAP-nn <name>**：…" (an item that only starts "**CAP-nn " counts for the numbering, without an entity).
 */
export function parseCapabilities(text: string, path: string, ctx: ParseCtx): { capabilities: PlanCapability[]; diagnostics: Diagnostic[] } {
  const doc = parsePage(text);
  const diagnostics: Diagnostic[] = [];
  const out: PlanCapability[] = [];
  const keys: string[] = [];
  for (const { t, b } of typedTables(doc.tables(), 'T34')) {
    for (const row of t.rows) {
      if (row.cells.length !== 3) continue;
      const m = /^(CAP-\d{2})\s+(.+)$/.exec(plain(cellAt(b, row, 0) ?? ''));
      if (!m) continue;
      keys.push(m[1]);
      const goal = cellAt(b, row, 1) ?? '';
      out.push({
        id: m[1], kind: 'capability', key: m[1], title: m[2], text: goal, summary: goal,
        acceptance: cellAt(b, row, 2) ?? '', ...(t.section ? { group: t.section.title } : {}), src: ctx.src(path, row.line),
      });
    }
  }
  for (const it of doc.listItems(undefined, { nested: true })) {
    const id = /^\*\*(CAP-\d{2})\s/.exec(it.raw)?.[1];
    if (!id) continue;
    keys.push(id);
    const m = /^\*\*(CAP-\d{2})\s+([^*]+)\*\*[：:]\s*([\s\S]*)$/.exec(it.raw);
    if (!m) continue;
    const sec = doc.sectionAt(it.line);
    out.push({
      id: m[1], kind: 'capability', key: m[1], title: m[2].trim(), text: m[3].trim(), summary: m[3].trim(),
      ...(sec ? { group: sec.title } : {}), src: ctx.src(path, it.line, it.endLine),
    });
  }
  checkContiguous(keys, 'CAP', CATALOGUE_MIN.CAP, path, ctx, diagnostics);
  out.sort((a, b) => a.key.localeCompare(b.key));
  return { capabilities: out, diagnostics };
}

/** IF-nn rows of the interface table: "| IF-nn <name> | 参与项目 | 需要明确的约定 | 最迟确定阶段 |". */
export function parseInterfaces(text: string, path: string, ctx: ParseCtx): { interfaces: PlanCapability[]; diagnostics: Diagnostic[] } {
  const doc = parsePage(text);
  const diagnostics: Diagnostic[] = [];
  const out: PlanCapability[] = [];
  // T35: ID, 参与项目, 需要明确的约定, 最迟确定阶段.
  const found = typedTables(doc.tables(), 'T35')[0];
  if (!found) {
    diagnostics.push(diag('error', 'table-header-drift', `${path}: no ${headerText('T35')} table`, ctx.src(path)));
    // No table holds no interface: the numbering's error too.
    checkContiguous([], 'IF', CATALOGUE_MIN.IF, path, ctx, diagnostics);
    return { interfaces: out, diagnostics };
  }
  const { t, b } = found;
  for (const row of t.rows) {
    const m = /^(IF-\d{2})\s+(.+)$/.exec(plain(cellAt(b, row, 0) ?? ''));
    if (!m) continue;
    const text = cellAt(b, row, 2) ?? '';
    const deadline = cellAt(b, row, 3);
    out.push({
      id: m[1], kind: 'interface', key: m[1], title: m[2], text, summary: text,
      group: plain(cellAt(b, row, 1) ?? ''), ...(deadline ? { acceptance: deadline } : {}), src: ctx.src(path, row.line),
    });
  }
  checkContiguous(out.map(c => c.key), 'IF', CATALOGUE_MIN.IF, path, ctx, diagnostics);
  return { interfaces: out, diagnostics };
}

/** The checker's words for the two catalogues. */
const CATALOGUE_NOUN: Record<string, string> = { CAP: 'capability', IF: 'interface' };

/**
 * The numbering of a catalogue: at least `min` IDs, as many distinct ones, and those `<prefix>-01` up to their number
 * (check-docs.py: the IDs as a set against 01…N, N their count with repeats).
 */
function checkContiguous(keys: string[], prefix: string, min: number, path: string, ctx: ParseCtx, diags: Diagnostic[]): void {
  const want = Array.from({ length: keys.length }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`);
  const got = new Set(keys);
  if (keys.length < min || got.size !== keys.length || want.some(k => !got.has(k))) diags.push(catalogueIds(prefix, min, path, ctx));
}

/** The error `catalog-ids` of a catalogue, with the checker's message (also of a page that is not at the commit read, sources/plans.ts). */
export function catalogueIds(prefix: string, min: number, path: string, ctx: ParseCtx): Diagnostic {
  const last = `${prefix}-${String(min).padStart(2, '0')}`;
  return diag('error', 'catalog-ids', `${CATALOGUE_NOUN[prefix] ?? prefix} definitions must be unique/contiguous and retain ${prefix}-01 through ${last}`, ctx.src(path));
}

/** The least numbers of IDs the catalogues hold (CAP-01–CAP-23, IF-01–IF-22). */
export const CATALOGUE_MIN = { CAP: 23, IF: 22 } as const;

/** Whether a missing catalogue page is the error catalog-ids: not on a head read as history nor in a run without a table spec. */
export const missingCatalogueIsError = (): boolean => !historyRun() && tableSpec() !== undefined;

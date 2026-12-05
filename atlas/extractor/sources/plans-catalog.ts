// Catalogues: roadmap stages R00–R06 (plans/roadmap.md), capabilities CAP-01–23
// (docs/product/capabilities.md, the same rules as check-docs.py) and interfaces IF-01–
// (docs/architecture/interfaces.md, 初始接口清单).

import type { Capability, Diagnostic, Md, Stage } from '../../shared/model.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { cellAt, headerText, typedTables } from '../lib/spec.ts';
import { parseMd } from '../../parse/md.ts';
import { plain } from './plans-util.ts';

export interface PlanCapability extends Capability {
  /** Third column: 验收落点与归属 / 依赖与验收落点 (capabilities), 最迟确定阶段 (interfaces). */
  acceptance?: Md;
}

export function parseRoadmap(text: string, path: string, ctx: ParseCtx): { stages: Stage[]; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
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

/** CAP-nn: 3-cell table rows whose first cell is "CAP-nn <name>", and "- **CAP-nn <name>**：…" bullets. */
export function parseCapabilities(text: string, path: string, ctx: ParseCtx): { capabilities: PlanCapability[]; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
  const diagnostics: Diagnostic[] = [];
  const out: PlanCapability[] = [];
  for (const t of doc.tables()) {
    for (const row of t.rows) {
      if (row.cells.length !== 3) continue;
      const m = /^(CAP-\d{2})\s+(.+)$/.exec(plain(row.cells[0]));
      if (!m) continue;
      out.push({
        id: m[1], kind: 'capability', key: m[1], title: m[2], text: row.cells[1], summary: row.cells[1],
        acceptance: row.cells[2], ...(t.section ? { group: t.section.title } : {}), src: ctx.src(path, row.line),
      });
    }
  }
  for (const it of doc.listItems()) {
    const m = /^\*\*(CAP-\d{2})\s+([^*]+)\*\*[：:]\s*([\s\S]*)$/.exec(it.raw);
    if (!m) continue;
    const sec = doc.sectionAt(it.line);
    out.push({
      id: m[1], kind: 'capability', key: m[1], title: m[2].trim(), text: m[3].trim(), summary: m[3].trim(),
      ...(sec ? { group: sec.title } : {}), src: ctx.src(path, it.line, it.endLine),
    });
  }
  checkContiguous(out.map(c => c.key), 'CAP', 23, path, ctx, diagnostics);
  out.sort((a, b) => a.key.localeCompare(b.key));
  return { capabilities: out, diagnostics };
}

/** IF-nn rows of the interface table: "| IF-nn <name> | 参与项目 | 需要明确的约定 | 最迟确定阶段 |". */
export function parseInterfaces(text: string, path: string, ctx: ParseCtx): { interfaces: PlanCapability[]; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
  const diagnostics: Diagnostic[] = [];
  const out: PlanCapability[] = [];
  // T35: ID, 参与项目, 需要明确的约定, 最迟确定阶段.
  const found = typedTables(doc.tables(), 'T35')[0];
  if (!found) {
    diagnostics.push(diag('error', 'table-header-drift', `${path}: no ${headerText('T35')} table`, ctx.src(path)));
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
  checkContiguous(out.map(c => c.key), 'IF', 22, path, ctx, diagnostics);
  return { interfaces: out, diagnostics };
}

function checkContiguous(keys: string[], prefix: string, min: number, path: string, ctx: ParseCtx, diags: Diagnostic[]): void {
  const want = Array.from({ length: keys.length }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`);
  const got = new Set(keys);
  if (keys.length < min || got.size !== keys.length || want.some(k => !got.has(k))) {
    diags.push(diag('error', 'catalog-ids', `${path}: ${prefix} definitions must be unique and contiguous from ${prefix}-01 (found ${keys.length})`, ctx.src(path)));
  }
}

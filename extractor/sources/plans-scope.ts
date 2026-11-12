// Target scopes (plans/<p>-target-scope.md). Each project keys its scope differently (survey §10):
// - krepi: items keyed by 「name」 in per-version sections (### 0.2 …), table 条目 | 内容 | 覆盖需求 |
//   承接的旧任务 | 前提与待决定 | 状态;
// - kalyx: codes (地基组件, 旧项, and the archived CAS subfeature codes A1–Q7, X1–X8) placed by the
//   整体落点 table (one version) and the 拆分的代码 table (several versions);
// - kosmo: 197 codes in the 代码目录 tables (代码 | 名称 | 落点), split codes in 拆分的代码;
// - kyto: items keyed by 「name」 without versions (状态 says which are instantiated in 0.1).

import type { Diagnostic, EntityId, Md, ProjectId, ScopeItem } from '../../shared/model.ts';
import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { parseMd, type MdDoc, type MdTable } from '../lib/md.ts';
import { NONE, plain, splitTop, uniq } from './plans-util.ts';

/** A scope item with the fields the model does not have yet (see model_requests). */
export interface PlanScopeItem extends ScopeItem {
  /** Code (kalyx, kosmo); krepi and kyto items have none. */
  code?: string;
  /** Every version the item lands in (split codes and partly instantiated items have several). */
  versions: EntityId[];
  /** Landing cell as written (落点, 各部分的落点). */
  landing?: Md;
  /** 状态 as written (krepi, kyto). */
  status?: Md;
  /** Requirements covered (覆盖需求, 需求编号). */
  covers?: Md;
  /** Code domain (kosmo: the ### heading of its code table, e.g. "S 显示协议与显示服务器"). */
  domain?: string;
  /** Milestones or tasks that instantiate it (状态 "已实例化：`kyto/0.1/E00`", kalyx 整体落点 notes). */
  instantiatedAs?: EntityId[];
}

export interface ScopeParse {
  items: PlanScopeItem[];
  diagnostics: Diagnostic[];
}

/** Version ids named in a landing list: "0.1、0.4", "0.2：…；0.3：…", "1.0 之后". */
export function landingVersions(project: string, text: string): EntityId[] {
  const out: EntityId[] = [];
  for (const m of text.matchAll(/(?<![0-9.])(\d+\.\d+)(\s*之后)?(?![0-9.])/g)) out.push(`${project}@${m[1]}${m[2] ? '+' : ''}`);
  return uniq(out);
}

const scopeId = (project: string, key: string) => `scope:${project}:${key}`;

function item(project: ProjectId, key: string, title: string, fields: Partial<PlanScopeItem>, src: PlanScopeItem['src']): PlanScopeItem {
  const versions = fields.versions ?? [];
  return {
    id: scopeId(project, key), kind: 'scope-item', title, project, name: key, text: '', prerequisites: [],
    ...fields, versions, ...(versions.length === 1 ? { version: versions[0] } : {}), ...(src ? { src } : {}),
  };
}

const prereqs = (raw: string | undefined): Md[] => (raw && !NONE.test(raw.trim()) ? splitTop(raw, '；') : []);

export function parseKrepiScope(text: string, path: string, ctx: ParseCtx): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  for (const sec of doc.allSections().filter(s => s.depth === 3)) {
    const vm = /^(\d+\.\d+)\s/.exec(sec.title);
    if (!vm) continue;
    const t = doc.tables(sec).find(x => x.headers[0] === '条目' && x.headers.includes('内容'));
    if (!t) continue;
    const version = `krepi@${vm[1]}`;
    for (const row of t.rows) {
      const name = plain(t.get(row, '条目') ?? '');
      if (!name) continue;
      const status = t.get(row, '状态');
      out.items.push(item('krepi', name, name, {
        text: t.get(row, '内容') ?? '', versions: [version], prerequisites: prereqs(t.get(row, '前提与待决定')),
        ...(status ? { status } : {}), ...(t.get(row, '覆盖需求') ? { covers: t.get(row, '覆盖需求') } : {}),
        ...instantiation(status),
        summary: t.get(row, '内容') ?? '',
      }, ctx.src(path, row.line)));
    }
  }
  if (out.items.length === 0) out.diagnostics.push(diag('warning', 'scope-empty', `${path}: no 条目 tables under ### 0.x sections`, ctx.src(path)));
  dupes(out, path, ctx);
  return out;
}

export function parseKytoScope(text: string, path: string, ctx: ParseCtx, openVersion?: EntityId): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  const t = doc.findTable({ headers: ['条目', '内容', '状态'] });
  if (!t) {
    out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no | 条目 | 内容 | … | 状态 | table`, ctx.src(path)));
    return out;
  }
  for (const row of t.rows) {
    const name = plain(t.get(row, '条目') ?? '');
    if (!name) continue;
    const status = t.get(row, '状态') ?? '';
    const inst = instantiation(status);
    const full = /^已实例化/.test(plain(status));
    const versions = uniq([
      ...(inst.instantiatedAs ?? []).map(id => parseWorkId(id)).filter(w => w?.stage).map(w => `${w!.project}@${w!.stage}`),
      ...(!full && openVersion ? [openVersion] : []),
    ]);
    out.items.push(item('kyto', name, name, {
      text: t.get(row, '内容') ?? '', versions, prerequisites: prereqs(t.get(row, '前提与最早承接时点')), status,
      ...(t.get(row, '需求编号') ? { covers: t.get(row, '需求编号') } : {}), ...inst, summary: t.get(row, '内容') ?? '',
    }, ctx.src(path, row.line)));
  }
  dupes(out, path, ctx);
  return out;
}

/** "已实例化：`kyto/0.1/E00`" / "部分实例化：…`kyto/0.1/H01`…" → the work IDs named. */
function instantiation(status: string | undefined): { instantiatedAs?: EntityId[] } {
  if (!status || !/实例化：/.test(status)) return {};
  const ids = uniq(scanRefs(status, { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id));
  return ids.length > 0 ? { instantiatedAs: ids } : {};
}

/**
 * kalyx codes. Names: 地基组件 and 旧项 tables, and the archived CAS target scope (`archive`,
 * plans/archive/cas-target-scope.md) for A1–Q7 and X1–X8. Versions: 整体落点 and 拆分的代码.
 */
export function parseKalyxScope(text: string, path: string, ctx: ParseCtx, archive?: string): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  const names = new Map<string, { name: string; text: Md; line: number; path: string }>();
  if (archive) {
    const adoc = parseMd(archive);
    for (const t of adoc.tables().filter(x => x.headers[0] === '子功能' || x.headers[0] === '代号')) {
      for (const row of t.rows) {
        const m = /^([A-Z]\d{1,2}|X\d)\s+(.+)$/.exec(plain(row.cells[0] ?? ''));
        if (m) names.set(m[1], { name: m[2], text: row.cells[1] ?? '', line: row.line, path: 'plans/archive/cas-target-scope.md' });
      }
    }
  }
  const catalog = new Map<string, { name: string; text: Md; landing: Md; line: number }>();
  for (const t of doc.tables().filter(x => x.headers[0] === '代码' && x.headers.includes('落点'))) {
    const nameCol = t.headers[1];
    for (const row of t.rows) {
      const code = plain(row.cells[0] ?? '');
      if (!code) continue;
      const raw = t.get(row, nameCol) ?? '';
      catalog.set(code, { name: plain(raw).split('：')[0], text: raw, landing: t.get(row, '落点') ?? '', line: row.line });
    }
  }
  const whole = doc.findTable({ headers: ['版本', '代码', '个数'] });
  const split = doc.findTable({ headers: ['代码', '各部分的落点'] });
  if (!whole) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no 整体落点 table (| 版本 | 代码 | 个数 |)`, ctx.src(path)));
  if (!split) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no 拆分的代码 table (| 代码 | 各部分的落点 |)`, ctx.src(path)));
  const placed = new Map<string, { versions: EntityId[]; landing: Md; line: number; instantiatedAs?: EntityId[] }>();
  for (const row of whole?.rows ?? []) {
    const label = plain(whole!.get(row, '版本') ?? '');
    const version = landingVersions('kalyx', label)[0];
    const codes = splitTop(whole!.get(row, '代码') ?? '', '、');
    const stated = Number(plain(whole!.get(row, '个数') ?? ''));
    if (stated && stated !== codes.length) out.diagnostics.push(diag('warning', 'scope-count-mismatch', `${path}: 整体落点 ${label} states ${stated} codes, lists ${codes.length}`, ctx.src(path, row.line)));
    for (const c of codes) {
      const code = plain(c.replace(/（.*$/, ''));
      const inst = uniq(scanRefs(c, { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id));
      if (placed.has(code)) out.diagnostics.push(diag('warning', 'scope-duplicate', `${path}: ${code} placed twice`, ctx.src(path, row.line)));
      placed.set(code, { versions: version ? [version] : [], landing: label, line: row.line, ...(inst.length ? { instantiatedAs: inst } : {}) });
    }
  }
  for (const row of split?.rows ?? []) {
    const code = plain(split!.get(row, '代码') ?? '');
    const landing = split!.get(row, '各部分的落点') ?? '';
    const versions = uniq([...plain(landing).matchAll(/(?:^|；)\s*(\d+\.\d+(?:\s*之后)?)(?:\s*(?:队首|起))?[：:]/g)].flatMap(m => landingVersions('kalyx', m[1])));
    if (placed.has(code)) out.diagnostics.push(diag('warning', 'scope-duplicate', `${path}: ${code} is both whole and split`, ctx.src(path, row.line)));
    const inst = uniq(scanRefs(landing, { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id));
    placed.set(code, { versions, landing, line: row.line, ...(inst.length ? { instantiatedAs: inst } : {}) });
  }
  for (const [code, p] of placed) {
    const cat = catalog.get(code), arc = names.get(code);
    const name = cat?.name ?? arc?.name;
    if (!name) out.diagnostics.push(diag('info', 'scope-code-unnamed', `${path}: code ${code} has no name in the code catalogue or the archived scope`, ctx.src(path, p.line)));
    out.items.push(item('kalyx', code, name ? `${code} ${name}` : code, {
      code, text: cat?.text ?? arc?.text ?? '', versions: p.versions, landing: p.landing,
      ...(p.instantiatedAs ? { instantiatedAs: p.instantiatedAs } : {}),
    }, ctx.src(path, cat?.line ?? p.line)));
  }
  for (const code of catalog.keys()) {
    if (!placed.has(code)) out.diagnostics.push(diag('warning', 'scope-unplaced', `${path}: catalogue code ${code} is in neither 整体落点 nor 拆分的代码`, ctx.src(path, catalog.get(code)!.line)));
  }
  checkTotal(doc, out, path, ctx);
  return out;
}

export function parseKosmoScope(text: string, path: string, ctx: ParseCtx): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  const cat = doc.section('代码目录', 2);
  const split = doc.findTable({ headers: ['代码', '名称', '各部分的落点'] });
  const parts = new Map<string, Md>();
  for (const row of split?.rows ?? []) parts.set(plain(row.cells[0] ?? ''), split!.get(row, '各部分的落点') ?? '');
  const tables: MdTable[] = cat ? doc.tables(cat).filter(t => t.headers.join('|') === '代码|名称|落点') : [];
  if (tables.length === 0) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no | 代码 | 名称 | 落点 | tables under ## 代码目录`, ctx.src(path)));
  for (const t of tables) {
    const domain = t.section?.title;
    for (const row of t.rows) {
      const code = plain(row.cells[0] ?? '');
      if (!/^[A-Z]\d{2}$/.test(code)) {
        out.diagnostics.push(diag('warning', 'scope-code', `${path}: ${JSON.stringify(code)} is not a code`, ctx.src(path, row.line)));
        continue;
      }
      const name = t.get(row, '名称') ?? '';
      const landing = t.get(row, '落点') ?? '';
      const versions = landingVersions('kosmo', plain(landing));
      const split = parts.get(code);
      if (versions.length > 1 && split === undefined) out.diagnostics.push(diag('info', 'scope-split-missing', `${path}: ${code} lands in ${versions.length} versions but has no 拆分的代码 row`, ctx.src(path, row.line)));
      out.items.push(item('kosmo', code, `${code} ${plain(name)}`, {
        code, text: split ?? name, versions, landing, summary: name,
        ...(domain ? { domain } : {}),
      }, ctx.src(path, row.line)));
    }
  }
  dupes(out, path, ctx);
  checkTotal(doc, out, path, ctx);
  return out;
}

function checkTotal(doc: MdDoc, out: ScopeParse, path: string, ctx: ParseCtx): void {
  const stated = /清单共 (\d+) 个代码/.exec(doc.text)?.[1];
  if (stated && Number(stated) !== out.items.length) {
    out.diagnostics.push(diag('warning', 'scope-count-mismatch', `${path}: states ${stated} codes, found ${out.items.length}`, ctx.src(path)));
  }
}

function dupes(out: ScopeParse, path: string, ctx: ParseCtx): void {
  const seen = new Set<string>();
  out.items = out.items.filter(i => {
    if (!seen.has(i.id)) {
      seen.add(i.id);
      return true;
    }
    out.diagnostics.push(diag('warning', 'scope-duplicate', `${path}: ${i.id} appears twice`, i.src ?? ctx.src(path)));
    return false;
  });
}

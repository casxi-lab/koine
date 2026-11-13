// Target scopes (plans/<p>-target-scope.md). Each project keys its scope differently (survey §10):
// - krepi: items keyed by 「name」 in per-version sections (### 0.2 …), table 条目 | 内容 | 覆盖需求 |
//   承接的旧任务 | 前提与待决定 | 状态;
// - kalyx: codes (地基组件, 旧项, and the archived CAS subfeature codes A1–Q7, X1–X8) placed by the
//   整体落点 table (one version) and the 拆分的代码 table (several versions);
// - kosmo: 197 codes in the 代码目录 tables (代码 | 名称 | 落点), split codes in 拆分的代码;
// - kyto: items keyed by 「name」 (条目 | 内容 | … | 前提 | 落点（横握；翻盖；共用） | 状态); older commits
//   had no 落点 column (前提与最早承接时点 instead of 前提): then 状态 says which are instantiated in 0.1
//   and the rest go to the open-ended version.
//
// Relations (scopeRelations, krepiCrossProject): 「name」 references in 前提 cells and the krepi
// 跨项目条目 table become target-scope edges between scope items, tasks and milestones.

import type { Diagnostic, Edge, EntityId, Md, ProjectId, ScopeItem } from '../../shared/model.ts';
import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { parseMd, type MdDoc, type MdTable } from '../lib/md.ts';
import { cell, NONE, plain, splitTop, uniq } from './plans-util.ts';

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

/**
 * Versions named in a landing cell ("横握 0.2–0.4；翻盖 0.3–0.5（合盖接线 0.3）；共用 0.2", "1.0 之后"):
 * EN DASH ranges are expanded over `order` (the project's version ids in table order), code spans
 * (`kyto/0.1/E00/T02`) are ignored.
 */
export function rangeVersions(project: string, raw: string, order: readonly EntityId[] = []): EntityId[] {
  const t = raw.replace(/`[^`]*`/g, ' ');
  const out: EntityId[] = [];
  for (const m of t.matchAll(/(?<![0-9.])(\d+\.\d+)(?:\s*–\s*(\d+\.\d+))?(\s*之后)?(?![0-9.])/g)) {
    const a = `${project}@${m[1]}${m[3] && !m[2] ? '+' : ''}`;
    if (!m[2]) {
      out.push(a);
      continue;
    }
    const b = `${project}@${m[2]}${m[3] ? '+' : ''}`;
    const i = order.indexOf(a), j = order.indexOf(b);
    if (i >= 0 && j >= i) out.push(...order.slice(i, j + 1));
    else out.push(a, b);
  }
  const at = (v: EntityId) => (order.includes(v) ? order.indexOf(v) : order.length);
  return uniq(out).sort((x, y) => at(x) - at(y));
}

/**
 * kyto items. `order` is kyto's version ids in table order (to expand landing ranges); `openVersion`
 * (the "0.2 起" row of older commits) takes what is not instantiated when the table has no 落点 column.
 */
export function parseKytoScope(text: string, path: string, ctx: ParseCtx, openVersion?: EntityId, order: readonly EntityId[] = []): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  const t = doc.findTable({ headers: ['条目', '内容', '状态'] });
  if (!t) {
    out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no | 条目 | 内容 | … | 状态 | table`, ctx.src(path)));
    return out;
  }
  const preCol = t.col('前提') !== -1 ? t.col('前提') : t.col('前提与最早承接时点');
  const landCol = t.col(/^落点/);
  if (preCol === -1) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: the 条目 table has no 前提 column`, ctx.src(path, t.line)));
  for (const row of t.rows) {
    const name = plain(t.get(row, '条目') ?? '');
    if (!name) continue;
    const status = t.get(row, '状态') ?? '';
    const inst = instantiation(status);
    const full = /^已实例化/.test(plain(status));
    const landing = landCol >= 0 ? cell(row, landCol) : undefined;
    const versions = uniq([
      ...(inst.instantiatedAs ?? []).map(id => parseWorkId(id)).filter(w => w?.stage).map(w => `${w!.project}@${w!.stage}`),
      ...(landing !== undefined ? rangeVersions('kyto', landing, order) : !full && openVersion ? [openVersion] : []),
    ]);
    out.items.push(item('kyto', name, name, {
      text: t.get(row, '内容') ?? '', versions, prerequisites: prereqs(preCol >= 0 ? cell(row, preCol) : undefined), status,
      ...(landing ? { landing } : {}),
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

// ---- target-scope relations ----

const PROJECT_WORD = '(krepi|kalyx|kosmo|kyto)';

/** A 「name」 reference: "kyto 目标全集「X」", "krepi 0.5「X」", "0.2「X」「Y」", "「X」" (`project` undefined). */
export interface ScopeRef { project?: string; name: string; start: number; end: number }

/** 「name」 references of `raw`; names chained after one prefix ("0.3「X」「Y」") share it and its offsets. */
export function scopeRefs(raw: string): ScopeRef[] {
  const out: ScopeRef[] = [];
  const re = new RegExp(`(?:(?<![0-9A-Za-z_/])${PROJECT_WORD}\\s*)?(?:目标全集\\s*)?(?:\\d+\\.\\d+\\s*)?((?:「[^」]+」)+)`, 'g');
  for (const m of raw.matchAll(re)) {
    for (const n of m[2].matchAll(/「([^」]+)」/g)) {
      out.push({ ...(m[1] ? { project: m[1] } : {}), name: n[1].trim(), start: m.index!, end: m.index! + m[0].length });
    }
  }
  return out;
}

/** End of the first top-level phrase of `s` (before the first "，" outside brackets and code spans). */
function firstPhraseEnd(s: string): number {
  let depth = 0, code = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '`') code = !code;
    else if (code) continue;
    else if (c === '（' || c === '(') depth++;
    else if (c === '）' || c === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && c === '，') return i;
  }
  return s.length;
}

/** Whether the reference at [start, end) of a clause says the clause's item is ITS prerequisite. */
function reverseAt(clause: string, start: number, end: number): boolean {
  const before = clause.slice(0, start).replace(/`/g, ''), after = clause.slice(end).replace(/`/g, '');
  if (/^[^，。；]*?以本条目为前提/.test(after)) return true;
  return /(?:作为|是)[^，。；]*$/.test(before) && /^[^，。；]*?的[^，。；]{0,12}?前提/.test(after);
}

/**
 * Whether the reference at [start, end) of a clause is a prerequisite of the clause's item: marked
 * anywhere in the clause ("以 X 为前提", "依赖 X"), or named in the clause's first phrase (before
 * offset `lead`) unless placed or consulted there ("在「X」另测", "见 0.3「X」", "同 X", "X 的…可作该
 * ADR 的输入").
 */
function prereqAt(clause: string, start: number, end: number, lead: number): boolean {
  const before = clause.slice(0, start).replace(/`/g, ''), after = clause.slice(end).replace(/`/g, '');
  if (/以[^，。；以]{0,24}$/.test(before) && /^[^，。；]*?为(?:判据级的?)?前提/.test(after)) return true;
  if (/依赖\s*$/.test(before)) return true;
  if (start >= lead) return false;
  if (/(?:见|在|于|按|同|参照|参考|对照|后移到|移到|改为|转自|来自)\s*$/.test(before)) return false;
  const near = /^[^，；。（）()]*/.exec(after)![0];
  return !(/(?:输入|参考|另测)$/.test(near) || /可作|只作|仅作|不作/.test(near));
}

/**
 * Relations in the 前提 clauses of target-scope items (krepi 前提与待决定, kyto 前提). A reference to
 * another scope item (「name」, resolved within its project, or within the item's own project when
 * no project is written) or a work ID counts as a prerequisite as `prereqAt` says (first phrase of
 * the clause after an optional "第二段：" label, or an explicit marker): `version-prereq` item → it.
 * "以本条目为前提" and "作为 / 是 X 的前提" turn it round (X → item). Other references are
 * `cross-ref` (structured false), left out where a prerequisite joins the same pair. All carry
 * `targetScope` and the clause as label.
 */
export function scopeRelations(items: readonly ScopeItem[], has: (id: EntityId) => boolean): Edge[] {
  const out: Edge[] = [];
  for (const it of items) {
    for (const clause of it.prerequisites) {
      const label = plain(clause);
      const lab = /^[^「」：:，。（）`]{1,12}[：:]\s*/.exec(clause);
      const bodyStart = lab ? lab[0].length : 0;
      const lead = bodyStart + firstPhraseEnd(clause.slice(bodyStart));
      const refs: { id: EntityId; start: number; end: number }[] = [];
      for (const r of scopeRefs(clause)) {
        const id = `scope:${r.project ?? it.project}:${r.name}`;
        if (has(id)) refs.push({ id, start: r.start, end: r.end });
      }
      for (const r of scanRefs(clause, { bareNumbers: false })) if (r.kind === 'work') refs.push({ id: r.id, start: r.start, end: r.end });
      for (const r of refs) {
        if (r.id === it.id) continue;
        const base = { structured: true, targetScope: true as const, label: label.length > 160 ? `${label.slice(0, 159)}…` : label, ...(it.src ? { src: it.src } : {}) };
        if (reverseAt(clause, r.start, r.end)) out.push({ ...base, from: r.id, to: it.id, kind: 'version-prereq' });
        else if (prereqAt(clause, r.start, r.end, lead)) out.push({ ...base, from: it.id, to: r.id, kind: 'version-prereq' });
        else out.push({ ...base, from: it.id, to: r.id, kind: 'cross-ref', structured: false });
      }
    }
  }
  return withoutJoinedRefs(out);
}

/** Drops a `cross-ref` between two ends that a `version-prereq` already joins (either direction). */
export function withoutJoinedRefs(edges: readonly Edge[]): Edge[] {
  const joined = new Set(edges.filter(e => e.kind === 'version-prereq').flatMap(e => [`${e.from}\u0000${e.to}`, `${e.to}\u0000${e.from}`]));
  return edges.filter(e => e.kind !== 'cross-ref' || !joined.has(`${e.from}\u0000${e.to}`));
}

export const CROSS_PROJECT_HEADERS = ['项目', '条目', 'krepi 需要的内容', 'krepi 落点', '时间与决定'] as const;

/**
 * The krepi target scope's 跨项目条目 table (`| 项目 | 条目 | krepi 需要的内容 | krepi 落点 | 时间与决定 |`):
 * what krepi needs from another project and where it lands. Each krepi scope item named in 落点
 * (「name」, "0.2「X」「Y」") waits on what the row names of the other project: the scope item called
 * like the 条目 cell, the 「name」 references of 时间与决定 that resolve in that project, and its work
 * IDs (`version-prereq`, structured, `targetScope`). Rows whose 落点 names only tasks are left to the
 * stage plans, which state those relations themselves.
 */
export function krepiCrossProject(text: string, path: string, ctx: ParseCtx, has: (id: EntityId) => boolean): { edges: Edge[]; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
  const edges: Edge[] = [], diagnostics: Diagnostic[] = [];
  const t = doc.findTable({ headers: [...CROSS_PROJECT_HEADERS] });
  if (!t) {
    diagnostics.push(diag('info', 'table-header-drift', `${path}: no | ${CROSS_PROJECT_HEADERS.join(' | ')} | table`, ctx.src(path)));
    return { edges, diagnostics };
  }
  const unresolved: string[] = [];
  for (const row of t.rows) {
    const projCell = plain(t.get(row, '项目') ?? '');
    const projects = uniq([...projCell.matchAll(new RegExp(PROJECT_WORD, 'g'))].map(m => m[1]).concat(/CAS/.test(projCell) ? ['kalyx'] : []))
      .filter(p => p !== 'krepi');
    const name = plain(t.get(row, '条目') ?? '');
    const landing = t.get(row, 'krepi 落点') ?? '';
    const when = t.get(row, '时间与决定') ?? '';
    const from = uniq(scopeRefs(landing).filter(r => (r.project ?? 'krepi') === 'krepi').map(r => `scope:krepi:${r.name}`).filter(has));
    const to: EntityId[] = [];
    for (const p of projects) if (has(`scope:${p}:${name}`)) to.push(`scope:${p}:${name}`);
    for (const r of scopeRefs(when)) {
      for (const p of r.project ? [r.project] : projects) if (projects.includes(p) && has(`scope:${p}:${r.name}`)) to.push(`scope:${p}:${r.name}`);
    }
    for (const r of scanRefs(when, { bareNumbers: false })) if (r.kind === 'work' && projects.includes(parseWorkId(r.id)?.project ?? '')) to.push(r.id);
    if (from.length === 0 || to.length === 0) {
      if (from.length > 0 || /「/.test(landing)) unresolved.push(`${projCell} ${name}`);
      continue;
    }
    const lbl = plain(`${name}：${t.get(row, 'krepi 需要的内容') ?? ''}`);
    for (const f of from) {
      for (const x of uniq(to)) {
        edges.push({
          from: f, to: x, kind: 'version-prereq', structured: true, targetScope: true,
          label: lbl.length > 160 ? `${lbl.slice(0, 159)}…` : lbl, src: ctx.src(path, row.line),
        });
      }
    }
  }
  if (unresolved.length > 0) {
    diagnostics.push(diag('info', 'scope-cross-project-unresolved', `${path}: 跨项目条目 rows whose other side names no scope item, task or milestone: ${unresolved.join('；')}`, ctx.src(path, t.line)));
  }
  return { edges, diagnostics };
}

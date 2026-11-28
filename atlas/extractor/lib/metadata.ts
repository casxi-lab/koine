// The tables of koine's docs/governance/metadata.md, read at the commit the extractor reads. The
// page is the only source of the front matter keys the extractor knows: atlas keeps no copy.
//
// - `## ADR`: the key table (`| 键 | 必填 | 值 |`) and the relation types (`| type | … |`).
// - `## 历史记录`: the record kinds (`| kind | … |`), the keys every kind may have (`| 键 | 值 |`) and
//   those of some kinds (`| 键 | 种类 | 值 |`).
// - `## 研究、架构、治理与产品`: the two field tables (`| 键 | 适用 | 必填 | 值 |`) of the research,
//   architecture, governance and product documents, and the target-research groups
//   (`| 目录 | 项目 | 代码表 |`).
// - `## 引用的写法`: the repository keys (the 仓库键 sentence) and the project keys (the 项目键
//   sentence, the values of `projects`).
//
// Each table is read on its own: a table that is not where the page puts it is reported
// (`table-header-drift`) and only what depends on it goes unchecked. Without the page (a commit
// before it) nothing here is known; the extractor then does not check those keys and says so once
// (`metadata-rules-missing`).

import { posix } from 'node:path';
import type { Diagnostic, ProjectId } from '../../shared/model.ts';
import { diag, type ExtractCtx, type ParseCtx } from './context.ts';
import { parseMd, type MdDoc, type MdRow, type MdTable } from './md.ts';

export const METADATA_PAGE = 'docs/governance/metadata.md';

/**
 * Where a field of the four document kinds applies (the 适用 column): the three kinds of research
 * (a domain document of a target-research group, the shared-conventions page of a group, any other
 * research) and the other three categories.
 */
export type DocScope = 'research-domain' | 'research-foundations' | 'research-topic' | 'architecture' | 'governance' | 'product';

const RESEARCH: DocScope[] = ['research-domain', 'research-foundations', 'research-topic'];
const ALL: DocScope[] = [...RESEARCH, 'architecture', 'governance', 'product'];

/** The terms of the 适用 column, as the page writes them. */
const SCOPE_TERMS: Record<string, DocScope[]> = {
  四类: ALL,
  研究: RESEARCH,
  目标研究的域文档: ['research-domain'],
  专题研究: ['research-topic'],
  架构: ['architecture'],
  治理: ['governance'],
  产品: ['product'],
};

export interface DocFieldRule {
  key: string;
  scopes: DocScope[];
}

/** A target-research directory and the project its documents belong to. */
export interface ResearchGroup {
  /** `docs/research/krepi-target/` (with the trailing slash). */
  dir: string;
  project: ProjectId;
  /**
   * The group's code table: the section a link of the 代码表 cell names by its anchor
   * (`plans/krepi-target-codes.md#代码目录`). Absent when the cell links no section (the CAS
   * target research, which has no code-by-code table).
   */
  codeTable?: { path: string; anchor: string };
}

export interface MetadataRules {
  /** ADR front matter keys. */
  adrKeys?: ReadonlySet<string>;
  /** ADR relation types (`relations[].type`). */
  adrRelationTypes?: ReadonlySet<string>;
  /** History record kinds (`kind`). */
  recordKinds?: ReadonlySet<string>;
  /** History record keys: the common ones and those of some kinds (set only when both tables are read). */
  recordKeys?: ReadonlySet<string>;
  /** Fields of the research, architecture, governance and product documents (both tables). */
  docFields?: readonly DocFieldRule[];
  /** Target-research groups. */
  researchGroups?: readonly ResearchGroup[];
  /** The repository keys (the 仓库键 sentence under `## 引用的写法`), as the page lists them. */
  repoKeys?: readonly string[];
  /** The project keys, the values of `projects` (the 项目键 sentence under `## 引用的写法`), as the page lists them. */
  projectKeys?: readonly string[];
}

const firstCells = (t: MdTable) => t.rows.map(r => (r.plain[0] ?? '').replace(/`/g, '').trim()).filter(x => x !== '');

/** Parse the page (its text at one commit). */
export function parseMetadataRules(text: string, ctx: ParseCtx): { rules: MetadataRules; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
  const diagnostics: Diagnostic[] = [];
  const rules: MetadataRules = {};
  const drift = (what: string, line?: number) =>
    diagnostics.push(diag('warning', 'table-header-drift', `${METADATA_PAGE}: no ${what} table`, ctx.src(METADATA_PAGE, line)));
  const table = (doc: MdDoc, section: string, headers: string[], what: string): MdTable | undefined => {
    const s = doc.section(section, 2);
    const t = s ? doc.tables(s).find(x => x.headers.join('|') === headers.join('|')) : undefined;
    if (!t) drift(`${what} (| ${headers.join(' | ')} | under ## ${section})`, s?.line);
    return t;
  };
  const adrKeys = table(doc, 'ADR', ['键', '必填', '值'], 'ADR key');
  if (adrKeys) rules.adrKeys = new Set(firstCells(adrKeys));
  const types = table(doc, 'ADR', ['type', '正文中的说法', '被关系的 ADR 要加注记'], 'ADR relation type');
  if (types) rules.adrRelationTypes = new Set(firstCells(types));
  const kindSection = doc.section('历史记录', 2);
  const kinds = kindSection ? doc.tables(kindSection).find(t => t.headers[0] === 'kind') : undefined;
  if (kinds) rules.recordKinds = new Set(firstCells(kinds));
  else drift('record kind (| kind | … | under ## 历史记录)', kindSection?.line);
  const common = table(doc, '历史记录', ['键', '值'], 'common record key');
  const some = table(doc, '历史记录', ['键', '种类', '值'], 'record key by kind');
  if (common && some) rules.recordKeys = new Set([...firstCells(common), ...firstCells(some)]);
  const fieldSection = doc.section('研究、架构、治理与产品', 2);
  const fieldTables = fieldSection ? doc.tables(fieldSection).filter(t => t.headers.join('|') === '键|适用|必填|值') : [];
  if (fieldTables.length === 2) {
    const fields: DocFieldRule[] = [];
    for (const t of fieldTables) {
      for (const row of t.rows) {
        const key = (row.plain[0] ?? '').replace(/`/g, '').trim();
        const terms = (t.getPlain(row, '适用') ?? '').split(/[、与和，,]/).map(x => x.trim()).filter(x => x !== '');
        const scopes = new Set<DocScope>();
        for (const term of terms) {
          const s = SCOPE_TERMS[term];
          if (s) s.forEach(x => scopes.add(x));
          else diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: 适用 of ${key} names "${term}", which is not a document kind the extractor knows`, ctx.src(METADATA_PAGE, row.line)));
        }
        if (key) fields.push({ key, scopes: ALL.filter(s => scopes.has(s)) });
      }
    }
    rules.docFields = fields;
  } else {
    drift('field (two | 键 | 适用 | 必填 | 值 | tables under ## 研究、架构、治理与产品)', fieldSection?.line);
  }
  const groups = table(doc, '研究、架构、治理与产品', ['目录', '项目', '代码表'], 'target-research group');
  if (groups) {
    const found: ResearchGroup[] = [];
    for (const row of groups.rows) {
      const dir = (groups.getPlain(row, '目录') ?? '').replace(/`/g, '').trim();
      const project = (groups.getPlain(row, '项目') ?? '').replace(/`/g, '').trim();
      if (!/^docs\/research\/[^/]+\/$/.test(dir) || !/^[a-z]+$/.test(project)) {
        diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: target-research group row "${dir}" | "${project}" is not a docs/research/<dir>/ directory and a project key`, ctx.src(METADATA_PAGE, row.line)));
        continue;
      }
      const codeTable = codeTableOf(groups, row);
      found.push({ dir, project: project as ProjectId, ...(codeTable ? { codeTable } : {}) });
    }
    rules.researchGroups = found;
  }
  const refs = doc.section('引用的写法', 2);
  const keyLine = refs ? doc.lines.slice(refs.line, refs.endLine).find(l => l.startsWith('仓库键：')) : undefined;
  const keys = [...(/^仓库键：([^。]*)。/.exec(keyLine ?? '')?.[1] ?? '').matchAll(/`([a-z][a-z0-9-]*)`/g)].map(m => m[1]);
  if (keys.length > 0) rules.repoKeys = keys;
  const refsText = refs ? doc.lines.slice(refs.line, refs.endLine).join('\n') : '';
  const projectKeys = [...(/项目键(?:（[^）\n]*）)?：([^。\n]*)。/.exec(refsText)?.[1] ?? '').matchAll(/`([a-z][a-z0-9-]*)`/g)].map(m => m[1]);
  if (projectKeys.length > 0) rules.projectKeys = projectKeys;
  return { rules, diagnostics };
}

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** The koine page and anchor of the first relative link of a group row's 代码表 cell that names a section. */
function codeTableOf(t: MdTable, row: MdRow): { path: string; anchor: string } | undefined {
  const cell = t.col('代码表');
  for (const l of row.links) {
    if (l.cell !== cell || /^[a-z][a-z0-9+.-]*:/i.test(l.url)) continue;
    const hash = l.url.indexOf('#');
    if (hash <= 0 || hash === l.url.length - 1) continue;
    const path = posix.normalize(posix.join(posix.dirname(METADATA_PAGE), decode(l.url.slice(0, hash))));
    if (path.startsWith('..')) continue;
    return { path, anchor: decode(l.url.slice(hash + 1)) };
  }
  return undefined;
}

const memo = new WeakMap<ExtractCtx, Promise<{ rules?: MetadataRules; diagnostics: Diagnostic[] }>>();

/**
 * The page's tables at the commit `ctx` reads (read once per context). Undefined `rules` when the
 * commit has no page; the one diagnostic then says that these keys are not checked.
 */
export function readMetadataRules(ctx: ExtractCtx): Promise<{ rules?: MetadataRules; diagnostics: Diagnostic[] }> {
  let p = memo.get(ctx);
  if (!p) {
    p = ctx.snap.readText(METADATA_PAGE).then(text => text === undefined
      ? { diagnostics: [diag('info', 'metadata-rules-missing', `${METADATA_PAGE} is not at this commit: front matter keys of records, ADRs and documents are not checked`, ctx.src(METADATA_PAGE))] }
      : parseMetadataRules(text, ctx));
    memo.set(ctx, p);
  }
  return p;
}

/**
 * Where a research, architecture, governance or product document's fields apply, by its (original)
 * path, and the project of a target-research document by its group (undefined scope: not one of
 * the four kinds). A research file in a sub-directory that is no group is research of no known kind.
 */
export function docScopeOf(path: string, groups: readonly ResearchGroup[] = []): { scope?: DocScope | 'research'; project?: ProjectId } {
  const m = /^docs\/(research|architecture|governance|product)\/(.+\.md)$/.exec(path);
  if (!m) return {};
  if (m[1] !== 'research') return m[2].includes('/') ? {} : { scope: m[1] as DocScope };
  const parts = m[2].split('/');
  if (parts.length > 2) return {};
  if (parts.length === 2) {
    const g = groups.find(x => x.dir === `docs/research/${parts[0]}/`);
    return g ? { scope: 'research-domain', project: g.project } : { scope: 'research' };
  }
  const base = posix.basename(parts[0], '.md');
  const g = base.endsWith('-foundations') ? groups.find(x => x.dir === `docs/research/${base.slice(0, -'-foundations'.length)}/`) : undefined;
  return g ? { scope: 'research-foundations', project: g.project } : { scope: 'research-topic' };
}

/** Whether a field rule applies to a document of `scope` (research of no known kind: the rules of all research). */
export function fieldApplies(rule: DocFieldRule, scope: DocScope | 'research'): boolean {
  return scope === 'research' ? RESEARCH.every(s => rule.scopes.includes(s)) : rule.scopes.includes(scope);
}

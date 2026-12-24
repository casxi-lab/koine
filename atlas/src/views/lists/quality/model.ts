// Data-quality model: extractor diagnostics grouped by level and code (with Chinese readings of the
// codes), confidence of the history records (inferred fields are those without front matter),
// and references in entity fields that do not resolve to an entity, grouped by namespace.

import type { Core, Diagnostic, EntityKind, HistoryRecord, RecordField } from '@shared/model';
import { LEDGER_QUALITY } from '@shared/ledger-quality';
import type { Atlas } from '@/data';
import { formatTime, shortSha } from '@/lib/format';

// ------------------------------------------------------------------------------------------------
// Diagnostics

export const LEVEL_ORDER: Diagnostic['level'][] = ['error', 'warning', 'info'];
export const LEVEL_LABEL: Record<Diagnostic['level'], string> = { error: '错误', warning: '警告', info: '提示' };

/** What each diagnostic code means (presentation; unknown codes show the code alone). */
export const CODE_LABEL: Record<string, string> = {
  'plan-criteria-lead': '完成判据在 D1 之前写有文字',
  'status-header-variant': '状态表的表头与常见写法不同',
  'readme-state-stale': 'progress/README.md 的状态落后于状态页',
  'adr-later-change-missing': '被修改的 ADR 的“后续变更”没有记下修改它的 ADR',
  'old-reading': '旧读法的调用（没有字段可读的旧页，按函数与理由计）',
  'artifact-unconfirmed': '记录头中的工件在所写的提交上找不到（照写保留）',
  'record-date-mismatch': '记录文件名的日期与日期行不同',
  'record-batch-missing': '批次或关闭记录没有写批号',
  'record-pr-repo-corrected': '记录中的 PR 仓库按编号范围更正',
  'record-task-slug-unmatched': '文件名点名的任务没有在记录中读到',
  'record-batch-inferred': '批号由更早的批次记录推断',
  'record-unchecked-inferred': '“本批未勾选”的次数由推断得到',
  'record-finding-repeated': '同一发现被后来的记录再次登记（只计最早一次）',
  'component-merge-without-pr': '组件仓库的合并提交标题中没有 PR 编号',
  'timeline-adr-alias': 'ADR 编号被别名文件重用',
  'status-row-id': '历史版本的状态行没有任务编号',
  'status-vocabulary': '历史版本的状态值不在约定词表中',
  'join-batch-unnumbered': '决策记录没有批号，不列为批次',
  'join-archived-register': '归档页面的登记行不作为实体',
  'join-edge-dropped': '端点不是实体的关系被丢弃',
  'join-backlink-unresolved': '文档提到的编号不是实体（反向链接未建立）',
  // The ledger (koine/0.3/A05/T02 D3): its group (LEDGER_QUALITY) and the reading of the export.
  ...Object.fromEntries(LEDGER_QUALITY.map(x => [x.code, `台账：${x.label}`])),
  'ledger-table-row': '台账生效表有一行读不出',
  'ledger-export-missing': '已切换或已回退的项目没有 ledger 分支可读',
  'ledger-export-unreadable': 'ledger 分支不是导出写的样子，或有文件读不出',
  'ledger-export-pending': '导出还没有写这一阶段（任务读作 PLANNED）',
};

/** The ledger group of /quality (shared/ledger-quality.ts): each of its items with the diagnostics of its code. */
export function ledgerGroups(ds: readonly Diagnostic[]): { code: string; label: string; items: Diagnostic[] }[] {
  return LEDGER_QUALITY.map(x => ({ ...x, items: ds.filter(d => d.code === x.code) }));
}

/**
 * Which export the periodic review read whose diagnostics the bundle has, on top of the ledger group: the pusher runs it apart
 * from the generation (0.3's DD-506), so as a rule an older one than the export the other diagnostics come from.
 */
export function reviewLine(core: Pick<Core, 'ledger' | 'ledgerReview'>): string {
  const r = core.ledgerReview;
  if (!r) return '数据包没有带定时复核的结果。';
  const at = r.ledger ? `ledger@${shortSha(r.ledger)}${r.exportedAt ? `，${formatTime(r.exportedAt)}` : ''}` : '';
  if (r.failed) return `定时复核没有跑完${at ? `（导出 ${at}）` : ''}，原因见提取诊断中的 ledger-review-failed。`;
  if (!at) return '定时复核时还没有台账的导出。';
  const own = `定时复核读的是导出${r.seq !== undefined ? ` seq ${r.seq}` : ''}（${at}）`;
  return core.ledger ? `${own}；本页其余诊断读的是 seq ${core.ledger.seq}。` : `${own}。`;
}

export interface CodeGroup {
  level: Diagnostic['level'];
  code: string;
  items: Diagnostic[];
  files: number;
}

export function groupDiagnostics(ds: Diagnostic[]): CodeGroup[] {
  const m = new Map<string, CodeGroup>();
  for (const d of ds) {
    const k = `${d.level}|${d.code}`;
    let g = m.get(k);
    if (!g) m.set(k, (g = { level: d.level, code: d.code, items: [], files: 0 }));
    g.items.push(d);
  }
  for (const g of m.values()) {
    g.files = new Set(g.items.map(d => d.src?.path).filter(Boolean)).size;
    g.items.sort((a, b) => (a.src?.path ?? '').localeCompare(b.src?.path ?? '') || (a.src?.line ?? 0) - (b.src?.line ?? 0));
  }
  return [...m.values()].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || b.items.length - a.items.length || a.code.localeCompare(b.code));
}

// ------------------------------------------------------------------------------------------------
// Record confidence

export type Confidence = HistoryRecord['confidence'];
export const CONF_ORDER: Confidence[] = ['low', 'medium', 'high', 'front-matter'];
export const CONF_LABEL: Record<Confidence, string> = { low: '低', medium: '中', high: '高', 'front-matter': '元数据' };

export interface FieldConfidence {
  field: RecordField;
  low: number;
  medium: number;
  high: number;
  fm: number;
}

export function fieldConfidence(records: HistoryRecord[]): FieldConfidence[] {
  const m = new Map<RecordField, FieldConfidence>();
  for (const r of records) {
    for (const [f, c] of Object.entries(r.fieldConfidence ?? {}) as [RecordField, Confidence][]) {
      let x = m.get(f);
      if (!x) m.set(f, (x = { field: f, low: 0, medium: 0, high: 0, fm: 0 }));
      if (c === 'front-matter') x.fm++;
      else x[c]++;
    }
  }
  return [...m.values()].sort((a, b) => b.low - a.low || b.medium - a.medium || b.high + b.fm - (a.high + a.fm));
}

/** Fields of a record read with low (then medium) confidence. */
export function weakFields(r: HistoryRecord): { field: RecordField; c: Confidence }[] {
  return (Object.entries(r.fieldConfidence ?? {}) as [RecordField, Confidence][])
    .filter(([, c]) => c === 'low' || c === 'medium')
    .sort((a, b) => CONF_ORDER.indexOf(a[1]) - CONF_ORDER.indexOf(b[1]))
    .map(([field, c]) => ({ field, c }));
}

// ------------------------------------------------------------------------------------------------
// Unresolved references

/** Reference fields per entity kind (fields whose values are entity ids). */
const REF_FIELDS: Partial<Record<EntityKind, string[]>> = {
  project: ['currentVersion', 'versions'],
  version: ['plan', 'statusPage', 'checkpoints', 'milestones', 'scopeItems', 'scopeCodes', 'tag'],
  checkpoint: ['version', 'tasks', 'receiptRecords'],
  milestone: ['version', 'tasks', 'records'],
  task: ['version', 'milestone', 'deps', 'criteria', 'checkpoint', 'records', 'prs', 'adrs', 'findings'],
  criterion: ['task'],
  adr: ['decisions', 'delivers', 'concludes', 'basis', 'pr', 'amendedBy', 'redirectTo', 'basisAdrs', 'processRecords'],
  decision: ['adr'],
  finding: ['version', 'ownerTasks', 'rejectedBy', 'stateFrom', 'sourceTask', 'sourceRecord', 'sameAs', 'transferredTo', 'transferredAlso', 'sourcePr'],
  'owner-decision': ['tasks', 'decidedBy'],
  record: ['task', 'tasks', 'prs', 'mentionedPrs', 'merges', 'baseline', 'adrs', 'citedAdrs', 'findings', 'resolves', 'addedBy', 'amendedBy', 'commit'],
  pr: ['tasks', 'records'],
  commit: ['pr'],
  'scope-item': ['version', 'versions', 'instantiatedAs', 'items', 'codes'],
  sample: ['records'],
  stage: ['versions'],
};

export interface Namespace {
  key: string;
  label: string;
  reason: string;
}

/** Where an unresolved id comes from (its namespace), with the likely reason. */
export function namespaceOf(id: string): Namespace {
  let m: RegExpExecArray | null;
  if ((m = /^([\w.-]+)#\d+$/.exec(id))) return { key: `pr:${m[1]}`, label: `${m[1]}#…`, reason: 'PR 不在数据中（未合并、或仓库的该段历史未读取）' };
  if ((m = /^(system|cas|kyma)\/([A-Z])\d+/.exec(id))) return { key: `old:${m[1]}/${m[2]}`, label: `${m[1]}/${m[2]}…`, reason: '归档的旧编号（旧交付计划的里程碑与任务，不是实体）' };
  if ((m = /^(system|cas|kyma)\/\d+\.\d+\//.exec(id))) return { key: `arch:${m[1]}`, label: `${id.split('/').slice(0, 2).join('/')}/…`, reason: '归档阶段计划中的任务（计划已归档，不是实体）' };
  if ((m = /^([A-Z]{2})-\d+$/.exec(id))) return { key: `reg:${m[1]}`, label: `${m[1]}-…`, reason: '编号不在当前的发现登记中' };
  if (/^OD-\d+$/.test(id)) return { key: 'od-old', label: 'OD-…（旧）', reason: '归档状态页的待决事项（不是实体）' };
  if ((m = /^([\w-]+)@[0-9a-f]{7}$/.exec(id))) return { key: `commit:${m[1]}`, label: `${m[1]}@…`, reason: '提交不在读取的历史中' };
  if ((m = /^(\w+)\/(\d+\.\d+)\//.exec(id))) return { key: `plan:${m[1]}/${m[2]}`, label: `${m[1]}/${m[2]}/…`, reason: '计划中没有这个编号（已改号或已删除）' };
  return { key: 'other', label: '其他', reason: '无法归类' };
}

export interface UnresolvedRef {
  /** The id that does not resolve. */
  target: string;
  ns: Namespace;
  /** Referencing entities with the field that names the target. */
  from: { id: string; kind: EntityKind; field: string }[];
}

export function unresolvedRefs(atlas: Atlas): UnresolvedRef[] {
  const m = new Map<string, UnresolvedRef>();
  for (const e of atlas.byId.values()) {
    const fields = REF_FIELDS[e.kind];
    if (!fields) continue;
    const rec = e as unknown as Record<string, unknown>;
    for (const f of fields) {
      const v = rec[f];
      const list = Array.isArray(v) ? v : v === undefined ? [] : [v];
      for (const id of list) {
        if (typeof id !== 'string' || !id || atlas.get(id)) continue;
        let u = m.get(id);
        if (!u) m.set(id, (u = { target: id, ns: namespaceOf(id), from: [] }));
        if (!u.from.some(x => x.id === e.id && x.field === f)) u.from.push({ id: e.id, kind: e.kind, field: f });
      }
    }
  }
  return [...m.values()].sort((a, b) => b.from.length - a.from.length || a.target.localeCompare(b.target, undefined, { numeric: true }));
}

export interface NamespaceSummary {
  ns: Namespace;
  targets: number;
  refs: number;
  fields: Map<string, number>;
}

export function summarizeNamespaces(refs: UnresolvedRef[]): NamespaceSummary[] {
  const m = new Map<string, NamespaceSummary>();
  for (const u of refs) {
    let s = m.get(u.ns.key);
    if (!s) m.set(u.ns.key, (s = { ns: u.ns, targets: 0, refs: 0, fields: new Map() }));
    s.targets++;
    s.refs += u.from.length;
    for (const f of u.from) {
      const k = `${f.kind}.${f.field}`;
      s.fields.set(k, (s.fields.get(k) ?? 0) + 1);
    }
  }
  return [...m.values()].sort((a, b) => b.refs - a.refs);
}

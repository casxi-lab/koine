// A repository in memory for the checks of sources/front-matter.ts, as scripts/test_check_metadata.py's
// Harness and FourKindChecks built one on disk: a stage plan, the System plan archive and ADR-0001
// (without front matter: `adrRequiredFrom` 2, as the Python tests patched ADR_REQUIRED_FROM), the rules
// of the fixture metadata.md (tests/lib/spec-setup.ts) and, for the four kinds, a category table.

import { readFileSync } from 'node:fs';
import type { Diagnostic } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseDocumentRules, type DocumentRules } from '../../extractor/lib/documents.ts';
import type { Lifecycle } from '../../shared/model.ts';
import { parseMetadataRules, type MetadataRules } from '../../extractor/lib/metadata.ts';
import { checkFrontMatter } from '../../extractor/sources/front-matter.ts';
import type { TableSpec } from '../../extractor/lib/spec.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';

export const ctx = parseCtx('0'.repeat(40));
export const RULES: MetadataRules = parseMetadataRules(SPEC_PAGE_TEXT, ctx).rules;
/** This repository's rules page, as scripts/test_check_metadata.py read it (RULES_PAGE_TEXT); the four-kind fixtures and the templates follow it. */
export const REAL_PAGE = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');

export const PLAN = `# krepi 0.1

| ID | 名称 | 退出 |
| --- | --- | --- |
| krepi/0.1/F00 | 基座 | 全部 COMPLETE |

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F00/T00 | 甲 | — | D1 | — | S |
| krepi/0.1/F00/T01 | 乙 | krepi/0.1/F00/T00 | D1–D4 | — | S |

## 取消的任务

| Task ID | 原交付物 | 取消原因 | 去向 |
| --- | --- | --- | --- |
| krepi/0.1/F00/T02 | 丙 | 合并 | krepi/0.1/F00/T01 |
`;

export const SYSTEM = `# System 计划归档

| ID | 名称 | 依赖 | 契约 |
| --- | --- | --- | --- |
| system/M05/T05 | 等待 | — | 契约 |
`;

export function adr(front: string | undefined, number = 2, date = '2026-11-20', later = '暂无。'): string {
  const head = front !== undefined ? `---\n${front}---\n\n` : '';
  const n = String(number).padStart(4, '0');
  return `${head}# ADR-${n}：第 ${number} 份\n\n- 日期：${date}（America/Los_Angeles）。\n- 后续变更：${later}\n\n## 决策\n\n1. **甲。** 乙。\n`;
}

/** A record: front matter (none if undefined), the criteria line (none if null) and the title. */
export function record(front: string | undefined, line: string | null = '本批勾选：D1', title = '# 批次记录：krepi/0.1/F00/T01 批 1'): string {
  const head = front !== undefined ? `---\n${front}---\n\n` : '';
  return `${head}${line !== null ? `${line}\n\n` : ''}${title}\n\n- 日期：2026-11-20。\n`;
}

export const BATCH = 'kind: batch\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria_checked: [D1]\n';
export const ADR_FRONT = 'kind: adr\ndate: 2026-11-20\nstatus: accepted\nprojects: [build]\n';
export const RECORD = 'progress/history/krepi/2026-11-20-f00-t01-batch1.md';

/** The category table and frozen list of scripts/test_check_metadata.py's FourKindChecks. */
export const DOCUMENT_RULES = `---
kind: governance
projects: [build, koine]
---

# 文档类别与生命周期

## 类别表

| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |
| --- | --- | --- | --- | --- |
| \`product\` | 产品 | \`docs/product/*.md\` | — | \`active\` |
| \`architecture\` | 架构 | \`docs/architecture/*.md\` | — | \`active\` |
| \`governance\` | 治理规则 | \`docs/governance/*.md\` | — | \`active\` |
| \`research\` | 研究 | \`docs/research/*.md\`、\`docs/research/*/*.md\` | — | \`reference\` |
| \`proposal\` | 提案 | \`docs/proposals/*.md\` | — | \`reference\` |

## 冻结清单

| 组 | 路径规则 | 依据 |
| --- | --- | --- |
| CAS 治理页 | \`docs/governance/cas-*.md\` | ADR-0055 决策 8 |
| CAS 的专题研究 | \`docs/research/cas-optimization.md\` | ADR-0055 决策 8 |
`;

export const DOCUMENTS: DocumentRules = parseDocumentRules(DOCUMENT_RULES, ctx, new Set((RULES.lifecycle?.read ?? []) as Lifecycle[])).rules!;

/** The repository every test starts from. */
export function base(): Record<string, string> {
  return { 'plans/krepi-0.1.md': PLAN, 'archive/plans/archive/system.md': SYSTEM, 'docs/decisions/0001-first.md': adr(undefined, 1) };
}

export interface CheckOptions {
  rules?: Partial<MetadataRules>;
  /** A rules page to read the rules from instead of the fixture page (`rules` still goes over them). */
  page?: string;
  /** The category table; `null` for a repository without one (no file is one of the four kinds then). */
  documents?: DocumentRules | null;
  adrRequiredFrom?: number;
  /** The table spec (the fixture page's outside a run). */
  spec?: TableSpec;
}

/** The diagnostics of `files` (over the base repository). */
export function check(files: Record<string, string | undefined>, opts: CheckOptions = {}): Diagnostic[] {
  const all = new Map<string, string>(Object.entries(base()));
  for (const [p, t] of Object.entries(files)) {
    if (t === undefined) all.delete(p);
    else all.set(p, t);
  }
  const documents = opts.documents === null ? undefined : opts.documents ?? DOCUMENTS;
  const rules = opts.page !== undefined ? parseMetadataRules(opts.page, ctx).rules : RULES;
  return checkFrontMatter({ files: all, rules: { ...rules, ...opts.rules }, ...(documents ? { documents } : {}), ...(opts.spec ? { spec: opts.spec } : {}), adrRequiredFrom: opts.adrRequiredFrom ?? 2 }, ctx);
}

/** The messages of `check`, as "code message". */
export function messages(files: Record<string, string | undefined>, opts: CheckOptions = {}): string[] {
  return check(files, opts).map(d => `${d.code} ${d.message}`);
}

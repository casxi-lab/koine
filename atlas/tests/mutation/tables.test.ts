// The mutation tests of the table types batch 2 reads differently or not at all (koine/0.3/A02/T01 D5, no 19–25, 35–59
// and 68–78 of the frozen list; harness.ts): the narrative cells of a table (a type without one: the paragraph before and
// after it) are reworded around their ids, and nothing the readers make of the page changes but the text shown.
//
// A case may have wordings of its own, run beside those of the harness: the words the readers of its table took a fact from
// until batch 4 (T18's 不依赖, T31's 接替冻结的, T32's 已冻结, 私有 and 公开, T33's 依赖 and 锁定; no 36 and 49–51), each naming
// the same ids and versions.
//
// Plans, target scopes, the roadmap, the catalogues and the repository pages are read by parsePlans and joined with the
// PR, ADR, finding and task the ids name; the overview by parseProgressReadme; a rules page by what reads it (the
// metadata rules, the table spec, the documents' rules, the reading table), a data file or a register by its reader. The
// pages are invented; the rules page is the fixture tests/fixtures/lib/metadata.md.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Edge, Entity } from '../../shared/model.ts';
import { parseRegister } from '../../ci/warnings.ts';
import { join } from '../../extractor/join.ts';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { parseDocumentRules } from '../../extractor/lib/documents.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { parseTableSpec, tableSpec } from '../../extractor/lib/spec.ts';
import { dataFileProblems, registeredFiles } from '../../extractor/record-gate.ts';
import { readKnown } from '../../extractor/sources/citations.ts';
import { parsePlans } from '../../extractor/sources/plans.ts';
import { checkReadingTable, readingHeader, ROWS } from '../../extractor/sources/readings.ts';
import { parseProgressReadme } from '../../extractor/sources/status.ts';
import { definitionsOf, type GateRules } from '../../extractor/spec-gate.ts';
import { joinInput } from '../lib/join-input.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { differences, IDS, samples, WORDINGS, type Reading } from './harness.ts';

const ctx = parseCtx('0'.repeat(40));
const src = (path: string) => sourceRef('casxi-build', '0'.repeat(40), path);

// ---- pages ----

type Row = Readonly<Record<string, string>> | readonly string[];
/** The table of `header` with `rows` (cells in order, or by column; “—” where a column is not given), a paragraph before and after it. */
const table = (header: readonly string[], rows: readonly Row[], para = ''): string => [
  ...(para ? [para, ''] : []),
  `| ${header.join(' | ')} |`, `| ${header.map(() => '---').join(' | ')} |`,
  ...rows.map(r => `| ${(Array.isArray(r) ? r : header.map(h => (r as Record<string, string>)[h] ?? '—')).join(' | ')} |`), '',
  ...(para ? [para, ''] : []),
].join('\n');
/** The table of type `id` by the spec's column list. */
const typed = (id: string, rows: readonly Row[], para = '') => table(tableSpec()!.names(id), rows, para);
const page = (...parts: string[]) => `${parts.join('\n')}\n`;

/** The delivery plan of `project`: its version table (T18) with a stage plan for `stage`, and `cells` in that row. */
const delivery = (project: string, stage: string, cells: Record<string, string> = {}) => page(`# ${project} 交付计划`, '',
  `项目键 \`${project}\`，显示名 \`casξ · ${project}\`，实现仓库 \`casxi-lab/${project}\`。`, '', '## 版本', '',
  table(project === 'krepi' ? ['阶段', '主题', '对应跨项目阶段', '阶段门', '配对与外部前提', '计划与状态'] : ['版本', '主题', '要点', '配对与外部前提', '计划与状态'], [
    { [project === 'krepi' ? '阶段' : '版本']: stage, 主题: '主题', 要点: '要点', 对应跨项目阶段: 'R01', 阶段门: '门', 计划与状态: `[计划](${project}-${stage}.md)、[状态](../progress/projects/${project}-${stage}.md)`, ...cells },
  ]));

/** The narrative cells of a stage plan's tables, by type and column; a row the pages have anyway where not given. */
interface PlanCells { T01?: Record<string, string>; T02?: Record<string, string>; T03?: Record<string, string>; T04?: string; T05?: string; T06?: string; T07?: string }
/** The stage plan of `project` `stage`: a milestone F00 of the tasks T00 (reworded) and `more`, and a table of each type. */
const stagePlan = (project: string, stage: string, c: PlanCells = {}, more: readonly string[] = ['T01']) => {
  const f = `${project}/${stage}/F00`, plain = ['交付', '—', 'D1：甲<br>D2：乙', '—', 'M，≤3 PR'];
  return page(`# ${project} ${stage}`, '', typed('T01', [{ ID: f, 成果: '成果', 关闭条件: '本节任务全部 COMPLETE', ...c.T01 }]), '## 任务', '', `### ${f} 地基`, '',
    typed('T02', [{ 'Task ID': `${f}/T00`, 交付物: '交付', 完成判据: 'D1：甲<br>D2：乙', 预算: 'M，≤3 PR', ...c.T02 }, ...more.map(t => [`${f}/${t}`, ...plain])]),
    '## 取消的任务', '', typed('T05', [[`${f}/T09`, '2026-12-01', c.T05 ?? '原范围', `\`${f}/T00\``]]),
    '## 依赖', '', typed('T06', [[`\`${f}/T01#D1\``, `\`${f}/T00\``, '前提', c.T06 ?? '等'], [`\`${f}/T01#D2\``, '`krepi@v0.1.0`', '锁定', c.T06 ?? '等']]),
    '## 消费方', '', typed('T07', [[`\`${IDS.task}\``, c.T07 ?? '要的', '开工记录冻结之前', `\`${f}/T01\``]]),
    '## 推进队列', '', table(['位次', 'Task ID', '预留', '目标'], [['1', `\`${f}/T00\``, '—', c.T04 ?? '目标'], ...more.map((t, i) => [String(i + 2), `\`${f}/${t}\``, i === 0 ? '是' : '—', c.T04 ?? '目标'])]),
    '## 版本检查点', '', typed('T03', [{ '版本（标签）': `\`v${stage}.0\``, 标题: '标题', 任务: `\`${f}\``, 队列位次: `#1–#${1 + more.length}`, 检查点门之外的要求: '要求', ...c.T03 }]));
};
/** The pages every plan case has: krepi's plan with the task the wordings name. */
const KREPI = { 'plans/krepi.md': delivery('krepi', '0.1'), 'plans/krepi-0.1.md': stagePlan('krepi', '0.1', {}, ['T01', 'T04']) };

/** What the join makes of the plan pages `files` (and of the overview `readme`), with what the wordings name. */
const planned = (files: Record<string, string>, readme?: string): Reading => {
  const input = joinInput({ tasks: [], records: [], prs: [IDS.pr], adrs: [{ id: IDS.adr }], findings: [IDS.finding] });
  const overview = readme === undefined ? undefined : parseProgressReadme(readme, src('progress/README.md'), false, new Set(['koine', 'krepi']));
  return join({
    ...input, plans: parsePlans({ ...KREPI, ...files, ...(readme === undefined ? {} : { 'progress/README.md': readme }) }, ctx),
    ...(overview ? { status: { ...input.status, projects: overview.projects, stages: overview.stages } } : {}),
  }).core;
};
const koine = (c: PlanCells) => planned({ 'plans/koine.md': delivery('koine', '0.3'), 'plans/koine-0.3.md': stagePlan('koine', '0.3', c) });

/** The target scope of `project`: `## <heading>` and a table of a type under it, one after the other. */
const scope = (project: string, ...parts: [heading: string, table: string][]) => page(`# ${project} 目标全集`, '', ...parts.flatMap(([h, t]) => [h, '', t]));
const CODES = '## 代码目录\n\n### S 显示', SPLIT = '## 拆分的代码';
const kalyx = (p: { old?: string; first?: string; whole?: string; split?: string }) => planned({
  'plans/kalyx.md': delivery('kalyx', '0.2'), 'plans/kalyx-target-scope.md': scope('kalyx',
    ['## 地基组件', typed('L06', [['ENG-VEC', '向量', '0.2', p.first ?? '调用者']])], ['## 旧项', typed('L05', [['R-01', p.old ?? '能力', '0.2']])],
    ['## 整体落点', typed('L09', [['0.2', 'A1、A2', '2']], p.whole)], [SPLIT, typed('L08', [['B1', '0.2：甲；0.3：乙']], p.split)]),
});
const krepi = (files: Record<string, string>) => planned({ 'plans/krepi-target-scope.md': '# krepi 目标全集\n', ...files });
const catalogue = (p: { codes?: string; split?: string; list?: string } = {}) => page('# krepi 目标全集：代码目录', '', '## 代码目录', '', '### KO 对象与能力', '',
  typed('L01', [['KO01', '对象表', 'krepi「对象与能力」', 'A2', '0.2、0.3']], p.codes), SPLIT, '', typed('L07', [['KO01', '对象表', '0.2：甲；0.3：乙']], p.split),
  '## 代码清单', '', typed('T37', [['0.2', 'KO01', '1']], p.list));
const krepiItem = (w?: string) => page('# krepi 目标全集：0.2', '', typed('L10', [{ 条目: '对象与能力', 内容: w ?? '内容', 代码: '`KO01`', 状态: '未实例化' }]));

const repositories = (c: { T31?: string; T32?: Record<string, string> }) => planned({ 'docs/governance/repositories.md': page('# 仓库', '', '## 产品名', '',
  typed('T31', [['krepi', c.T31 ?? '操作系统', '`casxi-lab/krepi`', c.T31 ?? '项目键']]), '## 仓库', '',
  table(tableSpec()!.names('T32'), [['`casxi-lab/krepi`', c.T32?.a ?? '内核', c.T32?.a ?? '主机测试', c.T32?.a ?? '立项', c.T32?.a ?? '私有']])) });
const roadmap = (w?: string) => page('# 路线图', '', '## 阶段', '', typed('T33', ['R00 规划', 'R01 裸机', 'R02 CAS', 'R03 串口', 'R04 显示', 'R05 供电', 'R06 使用'].map(r => [r, w ?? '目标', w ?? '仓库', w ?? '边界'])));

// ---- rules, data files and registers ----

/** One thing a page gives, as an entity of the harness: its JSON (sets and maps as lists, patterns as text). */
const thing = (id: string, value: object): Reading => ({
  entities: [{ id, kind: id, ...JSON.parse(JSON.stringify(value, (_k, v) => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : v instanceof RegExp ? String(v) : v))) } as unknown as Entity], edges: [] as Edge[],
});
/** The rules page with the cell of the column `col` of each row under the `n`th header that starts so replaced by `f(cell)`, or the paragraph `f('')` before that header where `col` is none. */
const rulesPage = (head: string, n: number, col: number | undefined, f: (cell: string) => string): string => {
  const lines = SPEC_PAGE_TEXT.split('\n');
  const at = lines.map((l, i) => (l.startsWith(`| ${head} |`) ? i : -1)).filter(i => i !== -1)[n - 1];
  if (at === undefined) throw new Error(`the fixture page has no ${n}. table ${head}`);
  if (col === undefined) { lines.splice(at, 0, f(''), ''); return lines.join('\n'); }
  for (let i = at + 2; lines[i]?.startsWith('|'); i++) {
    const cells = lines[i].split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim());
    cells[col] = f(cells[col]);
    lines[i] = `| ${cells.join(' | ')} |`;
  }
  return lines.join('\n');
};
/** What a rules page gives a run: the metadata rules, and the table spec with its keys (its fingerprint aside). */
const rules = (text: string) => {
  const { fp: _fp, ...spec } = parseTableSpec(text, ctx).spec! as unknown as Record<string, unknown>;
  const { lines: _lines, ...read } = parseMetadataRules(text, ctx).rules as unknown as Record<string, unknown>;
  return thing('rules', { spec, rules: read });
};
/** The value cells after what they start with (an enumeration), and the ones that enumerate nothing as a whole. */
const reworded = (w: string) => (cell: string) => (/^`/.test(cell) ? `${cell}；${w}` : w);
const documents = (name: string, basis: string) => thing('documents', parseDocumentRules(page('# 文档', '', '## 类别表', '',
  typed('T28', [['`plan`', name, '`plans/*.md`', '—', '`active`'], ['`entry`', name, '`*.md`', '`AGENTS.md`', '`active`']]), '## 冻结清单', '', typed('T29', [['CAS', '`docs/proposals/cas-*.md`', basis]])), ctx, new Set(['active'])).rules!);
const gate: GateRules = { spec: tableSpec()!, places: new Map(), defs: definitionsOf([{ id: IDS.task, kind: 'task', title: '', budget: { raw: '' } } as unknown as Entity]), currentStatus: new Set(), ledger: new Map() };
const files = (w: string) => typed('T39', [['[a](a.tsv)', w, '`path`、`note`、`tasks`（列表）', w]]);

/** What the wordings of a case's own name, the same in each. */
const NAMED = `DD-166、koine#1510、ADR-0074、OD-D643 与 \`${IDS.task}\``;
/**
 * One case: the reading of the page with `w` in it, something the page gives (its id), the fields seen to hold the text beside
 * the frozen ones, and wordings of its own (the first only names the ids).
 */
interface Case { read: (w: string) => Reading; gives: string; also?: readonly string[]; words?: readonly string[] }
const CASES: Readonly<Record<string, Case>> = {
  T01: { read: w => koine({ T01: { 成果: w, 关闭条件: w } }), gives: 'koine/0.3/F00' },
  T02: { read: w => koine({ T02: { 交付物: w, 完成判据: `D1：${w}`, 不含: w, 预算: `M，≤2 个 \`atlas/\` 的 PR；${w}` } }), gives: 'koine/0.3/F00/T00#D1' },
  T03: { read: w => koine({ T03: { 标题: w, 检查点门之外的要求: w } }), gives: 'koine@v0.3.0', also: ['checkpoint.title', 'checkpoint.summary'] },
  T04: { read: w => koine({ T04: w }), gives: 'koine/0.3/F00/T01' },
  T05: { read: w => koine({ T05: w }), gives: 'koine/0.3/F00/T09' },
  T06: { read: w => koine({ T06: w }), gives: 'criterion-prereq koine/0.3/F00/T01#D1 → koine/0.3/F00/T00', also: ['locks.unmet'] },
  T07: { read: w => koine({ T07: w }), gives: `cross-ref koine/0.3/F00/T01 → ${IDS.task}` },
  T17: {
    read: w => planned({ 'plans/roadmap.md': roadmap() }, page('# 进度', '', '## 已启动的项目', '', typed('T16', [['casξ · krepi', '进行', '见台账', '2026-11-03', '—', 'krepi', '[状态](projects/krepi-0.1.md)']]), '## 跨项目阶段', '', typed('T17', [['R01 裸机', 'IN PROGRESS', 'QUALIFIED', w]]))),
    gives: 'R01', also: ['stage.evidence'],
  },
  T18: {
    read: w => planned({ 'plans/krepi.md': delivery('krepi', '0.1', { 主题: w, 阶段门: w }), 'plans/koine.md': delivery('koine', '0.3', { 主题: w, 要点: w, 配对与外部前提: `${w}；前提：krepi 0.1` }), 'plans/koine-0.3.md': stagePlan('koine', '0.3') }),
    gives: 'version-prereq koine@0.3 → krepi@0.1', also: ['version.gate'],
    words: [`前提：${NAMED}`, `不依赖 ${NAMED}`, `不以 ${NAMED} 为前提`, `不等 ${NAMED}`, `开工不等 ${NAMED}，也不依赖它们`],
  },
  T19: { read: w => rules(rulesPage('键 | 必填 | 值', 1, 2, reworded(w))), gives: 'rules' },
  T20: { read: w => rules(rulesPage('键 | 必填 | 值', 2, 2, reworded(w))), gives: 'rules' },
  T21: { read: w => rules(rulesPage('`type` | 正文中的说法 | 被关系的 ADR 要加注记', 1, 1, () => w)), gives: 'rules' },
  T22: { read: w => rules(rulesPage('`kind` | 记录 | 必填的键（`kind`、`date` 之外） | 另可用的键 | 模板', 1, 1, () => w)), gives: 'rules' },
  T23: { read: w => rules(rulesPage('键 | 值', 1, 1, reworded(w))), gives: 'rules' },
  T24: { read: w => rules(rulesPage('键 | 种类 | 值', 1, 2, reworded(w))), gives: 'rules' },
  T25: { read: w => rules(rulesPage('键 | 适用 | 必填 | 值', 2, 3, reworded(w))), gives: 'rules' },
  T26: { read: w => rules(rulesPage('目录 | 项目 | 代码表', 1, undefined, () => w)), gives: 'rules' },
  T27: { read: w => rules(rulesPage('仓库键 | 仓库 | 用于', 1, 2, () => w)), gives: 'rules', also: ['rules.spec.repoKeys[].usedFor'] },
  T28: { read: w => documents(w, '依据'), gives: 'documents' },
  T29: { read: w => documents('名称', w), gives: 'documents' },
  T30: { read: w => thing('readings', checkReadingTable(page('# 任务边界', '', '## 读法表', '', table(readingHeader(), [...ROWS.map(r => [r, ...readingHeader().slice(1).map(() => w)]), ['TS-99', ...readingHeader().slice(1).map(() => w)]])))), gives: 'readings' },
  T31: {
    read: w => repositories({ T31: w }), gives: 'krepi', also: ['project.summary', 'project.role'],
    words: [
      `${NAMED} 见正文。`, `建仓；接替冻结的 \`erthoaers/casxi-system\`，${NAMED} 见正文。`, `不接替冻结的 \`erthoaers/casxi-cas\`；${NAMED} 未定。`,
      `已并入归档，继任未定，${NAMED} 承接。`,
    ],
  },
  T32: {
    read: w => repositories({ T32: { a: w } }), gives: 'krepi',
    words: [
      `${NAMED} 见正文。`, `已冻结（2026-12-01）；${NAMED} 见正文。`, `已归档（只读），私有；${NAMED} 见正文。`,
      `已建立，公开（MIT）；没有产品代码、计划与 Project；${NAMED}。`, `private（MIT），转公开须负责人授权；${NAMED}。`,
    ],
  },
  T33: {
    read: w => planned({ 'plans/roadmap.md': roadmap(w) }), gives: 'R06',
    words: [`在 krepi 0.1 交付，${NAMED} 见正文`, `依赖 krepi 0.1，${NAMED} 见正文`, `krepi 0.1 锁定，${NAMED} 承接`, `不早于 krepi 0.1，${NAMED} 未定`, `不在 krepi 0.1，${NAMED} 见正文`],
  },
  T34: { read: w => planned({ 'docs/product/capabilities.md': page('# 能力', '', '## 能力', '', typed('T34', [['CAP-01 科学计算', w, w]])) }), gives: 'CAP-01' },
  T35: { read: w => planned({ 'docs/architecture/interfaces.md': page('# 接口', '', '## 初始接口清单', '', typed('T35', [['IF-01 启动', 'krepi', w, w]])) }), gives: 'IF-01', also: ['interface.acceptance'] },
  T36: {
    read: w => planned({
      'plans/koine.md': delivery('koine', '0.3'), 'plans/koine-target-scope.md': scope('koine', [CODES, typed('L03', [['G01', '规则', '内容', '0.3']])]),
      'plans/krepi-target-v0.2.md': krepiItem(), 'plans/krepi-target-codes.md': catalogue(),
      'plans/krepi-target-scope.md': scope('krepi', ['### 跨项目条目', typed('T36', [['koine', 'G01', w, 'krepi「对象与能力」', '之前']])]),
    }),
    gives: 'version-prereq scope:krepi:对象与能力 → scope:koine:G01', also: ['version-prereq.label'],
  },
  T37: { read: w => krepi({ 'plans/krepi-target-codes.md': catalogue({ list: w }) }), gives: 'scope:krepi:KO01' },
  T38: { read: w => thing('data', dataFileProblems('progress/data/koine-0.3/a.tsv', `path\tnote\ttasks\nplans/koine.md\t${w}\t${IDS.task}\n/abs\t${w}\t-\n`, registeredFiles(files('说明'), 'progress/data/koine-0.3', gate)[0], gate)), gives: 'data' },
  T39: { read: w => thing('files', registeredFiles(files(w), 'progress/data/koine-0.3', gate)), gives: 'files' },
  T40: { read: w => thing('known', readKnown(`${tableSpec()!.names('T40').join('\t')}\nplans/koine.md\t${w}\tplans/krepi.md\tcurrent\tDD-01\tbackfill\n`, tableSpec()!.names('T40')).entries), gives: 'known', also: ['known.0.cited'] },
  T41: { read: w => thing('register', parseRegister(`${tableSpec()!.names('T41').join('\t')}\nrepo-missing\t-\t${w}\tDD-116\t2026-11-25\n`, tableSpec()!.names('T41')).rows), gives: 'register', also: ['register.0.message'] },
  L01: { read: w => krepi({ 'plans/krepi-target-codes.md': catalogue({ codes: w }) }), gives: 'scope:krepi:KO01' },
  L02: { read: w => planned({ 'plans/kosmo.md': delivery('kosmo', '0.1'), 'plans/kosmo-target-scope.md': scope('kosmo', [CODES, typed('L02', [['S01', '协议', '0.1']], w)]) }), gives: 'scope:kosmo:S01' },
  L03: { read: w => planned({ 'plans/koine.md': delivery('koine', '0.3'), 'plans/koine-target-scope.md': scope('koine', [CODES, typed('L03', [['G01', '规则', w, '0.3']])]) }), gives: 'scope:koine:G01' },
  L04: { read: w => planned({ 'plans/kyto.md': delivery('kyto', '0.1'), 'plans/kyto-target-scope.md': scope('kyto', [CODES, typed('L04', [['S01', '屏', w, '0.1']])]) }), gives: 'scope:kyto:S01' },
  L05: { read: w => kalyx({ old: w }), gives: 'scope:kalyx:R-01' },
  L06: { read: w => kalyx({ first: w }), gives: 'scope:kalyx:ENG-VEC' },
  L07: { read: w => krepi({ 'plans/krepi-target-codes.md': catalogue({ split: w }) }), gives: 'scope:krepi:KO01' },
  L08: { read: w => kalyx({ split: w }), gives: 'scope:kalyx:B1' },
  L09: { read: w => kalyx({ whole: w }), gives: 'scope:kalyx:A1' },
  L10: { read: w => krepi({ 'plans/krepi-target-codes.md': catalogue(), 'plans/krepi-target-v0.2.md': krepiItem(w) }), gives: 'scope:krepi:对象与能力', also: ['scope-item.text', 'scope-item.summary'] },
  L11: { read: w => planned({ 'plans/kyto.md': delivery('kyto', '0.1'), 'plans/kyto-target-scope.md': scope('kyto', ['## 条目', typed('L11', [{ 条目: '外壳', 内容: w, 状态: '未实例化' }])]) }), gives: 'scope:kyto:外壳' },
};

/** The ids of the entities and the edges, as `<kind> <from> → <to>`. */
const ids = (r: Reading) => new Set([...r.entities.map(e => e.id), ...r.edges.map(e => `${e.kind} ${e.from} → ${e.to}`)]);

describe('a table, its narrative cells reworded', () => {
  const typeOf = (name: string) => name.split(' ')[0];
  const cases = samples(readFileSync(new URL('../../../progress/data/koine-0.3/a02-t01-samples.tsv', import.meta.url), 'utf8'), '表类型')
    .map(c => ({ ...c, type: typeOf(c.name) })).filter(c => CASES[c.type] !== undefined);

  it('has a case for the 43 types of the batch', () => {
    expect(cases.map(c => Number(c.no))).toEqual([...Array(7).keys()].map(i => 19 + i).concat([...Array(25).keys()].map(i => 35 + i), [...Array(11).keys()].map(i => 68 + i)));
    expect(cases.map(c => c.type).sort()).toEqual(Object.keys(CASES).sort());
  });

  it.each(cases)('no $no: $name', ({ type, verbatim }) => {
    const { read, gives, also = [], words = [] } = CASES[type];
    expect(ids(read(WORDINGS[0])), 'the page is read').toContain(gives);
    const frozen = verbatim.filter(v => /^[a-z-]+\.[A-Za-z.]+$/.test(v));
    const got = [WORDINGS, words].filter(w => w.length > 0).map(w => differences(read, [...frozen, ...also], w));
    expect({ verbatim: [...new Set(got.flatMap(g => g.verbatim))].sort(), other: got.flatMap(g => g.other) }).toEqual({ verbatim: [...new Set([...frozen, ...also])].sort(), other: [] });
  });

  it('the fingerprint of the table spec is the page\'s text, so T27\'s 用于 changes it (the frozen exception)', () => {
    const print = (w: string) => parseTableSpec(rulesPage('仓库键 | 仓库 | 用于', 1, 2, () => w), ctx).spec!.fingerprint;
    expect(print(WORDINGS[0])).not.toBe(print(WORDINGS[1]));
  });
});

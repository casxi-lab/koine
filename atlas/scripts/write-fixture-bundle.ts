// Writes a small but realistic data bundle (types from shared/model.ts) into public/data/, so the
// site and the e2e smoke test run before the extractor exists or without the source repositories.
// It never overwrites real data: when public/data/core.json exists it does nothing.
//
//   npx tsx scripts/write-fixture-bundle.ts [out-dir]      (default: public/data)
//
// The content imitates casxi-build (plans, status page, ADRs, history records) but is invented;
// commit SHAs are derived from labels, not real commits.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMd } from '../parse/md.ts';
import { configureIds, scanRefs } from '../shared/ids.ts';
import { defaults, varying } from '../shared/origins.ts';
import { BOARD_FILE, boardFile } from '../extractor/board-file.ts';
import { parseCtx } from '../extractor/lib/context.ts';
import { OriginMarks } from '../extractor/lib/origins.ts';
import { projectNames } from '../extractor/lib/projects.ts';
import { parseTableSpec } from '../extractor/lib/spec.ts';
import { vocab } from '../extractor/lib/vocab.ts';
import { mergeDocFields } from '../extractor/join.ts';
import { OldReading } from '../extractor/old-reading/index.ts';
import { shardSearch } from '../extractor/search-shards.ts';
import type {
  Adr, AdrRelation, Backlinks, Capability, ChangeEvent, Checkpoint, Commit, Core, Criterion, Decision, Doc, DocKind, Edge, Entity, EntityId, Finding,
  HistoryRecord, Lifecycle, Milestone, OwnerDecision, Project, ProjectId, PullRequest, RecordKind, RepoInfo, Result, Sample, ScopeItem, SearchDoc,
  SourceRef, Stage, StatusChange, StatusCounts, Tag, Task, Timeline, Version, Work,
} from '../shared/model.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, process.argv[2] ?? 'public/data');
if (existsSync(join(out, 'core.json'))) {
  console.log(`write-fixture-bundle: ${join(out, 'core.json')} exists; leaving the bundle as it is.`);
  process.exit(0);
}

// The keys of the identifier grammar: the table spec of the koine page beside atlas/ (as the extractor reads it).
const spec = parseTableSpec(readFileSync(resolve(root, '..', 'docs/governance/metadata.md'), 'utf8'), parseCtx('0'.repeat(40))).spec;
const ids = { ...vocab(spec).ids, founded: [...projectNames(spec).founded] };
configureIds(ids);

const sha = (label: string) => createHash('sha1').update(label).digest('hex');
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

// ------------------------------------------------------------------------------------------------
// Repositories

const BUILD = 'casxi-build';
const repo = (key: string, owner: string, visibility: 'public' | 'private'): RepoInfo => ({
  key, owner, name: key, visibility, head: sha(`${key}@head`), headTime: '2026-11-11T20:07:51-08:00',
  ref: 'origin/main', url: `https://github.com/${owner}/${key}`,
});
const repos: RepoInfo[] = [repo(BUILD, 'erthoaers', 'private'), repo('krepi', 'casxi-lab', 'public'), repo('kalyx', 'casxi-lab', 'public')];
const HEAD = repos[0].head;
const at = (path: string, line?: number, endLine?: number): SourceRef => ({ repo: BUILD, path, sha: HEAD, line, endLine });

// ------------------------------------------------------------------------------------------------
// Documents (text first: entity source lines are looked up in it)

const PLAN_KREPI = 'plans/krepi-0.1.md';
const STATUS_KREPI = 'progress/projects/krepi-0.1.md';
const PLAN_KALYX = 'plans/kalyx-0.2.md';
const SCOPE_KREPI = 'plans/krepi-target-scope.md';
const ADR36 = 'docs/decisions/0036-hardware-direction.md';
const ADR30 = 'docs/decisions/0030-cache-key.md';
const ADR28 = 'docs/decisions/0028-property-test-counts.md';
const ADR21 = 'docs/decisions/0021-toolchain-pinning.md';
const REC_START = 'progress/history/krepi/2026-11-03-f00-t01-start.md';
const REC_CLOSE = 'progress/history/krepi/2026-11-05-f00-t01-close.md';
const REC_BATCH = 'progress/history/kalyx/2026-11-11-f03-t01-batch-1.md';
/** A legacy document (lifecycle `legacy` in its front matter, waiting for its successor). */
const LEGACY = 'docs/architecture/boot-chain.md';
/** An archived document (lifecycle `archived`): searched only when the palette is asked for such documents. */
const ARCHIVED = 'docs/architecture/build-host.md';

const texts: Record<string, string> = {};

/** The 交付物 cell of krepi/0.1/F00/T03, long enough that the document page clamps it at both sizes (more than nine lines; components/markdown/table.tsx). */
const REMOTE_CACHE = '远程构建缓存：' + [
  '各分片在开始构建之前按缓存键取回已有的产物，构建结束后把新的产物写回',
  '缓存键由工具链版本、目标三元组、依赖的锁文件与包内源文件的摘要组成，任一项改变即视为未命中',
  '服务不可用时照本地构建进行，只在日志里写明，不让检查失败',
  '产物按内容寻址，写入之前核对摘要，读出之后再核对一次，对不上的丢弃并重新构建',
  '保留最近三十天用到的产物，其余由定时任务清理，清理的数量与大小写进当天的报告',
  '命中率按包与分片分别统计，低于门槛的包单独列出，附上最近一次未命中的缓存键与它变化的那一项',
  '写入只在主分支的检查通过之后进行，合并请求的检查只读，读到的产物与本地构建的结果抽样比对',
  '取回与写回的用时计入各分片的报告，超过构建本身用时一成的包改为不走缓存',
].join('；') + '。';

texts[PLAN_KREPI] = `---
kind: stage-plan
project: krepi
version: "0.1"
---

# krepi 0.1 阶段计划

本计划把 krepi 0.1 拆成里程碑与任务；状态见 [krepi 0.1 状态页](../progress/projects/krepi-0.1.md)，
工具链约束见 [ADR-0021](../docs/decisions/0021-toolchain-pinning.md#决策)。纵向只表示依赖先后，不是排期。

## 里程碑

| 里程碑 | 成果 | 关闭条件 |
| --- | --- | --- |
| \`krepi/0.1/F00\` | 可重复的工具链与检查门<br>CI 与本地结果一致 | \`krepi/0.1/F00/T00\`–\`T03\` 全部 COMPLETE |
| \`krepi/0.1/F01\` | 调度器原型与延迟上界 | F01 全部任务 COMPLETE，延迟报告通过评审 |

## F00 工具链与检查门

| 任务 | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| \`krepi/0.1/F00/T00\` | 固定工具链 1.99.0 与 \`cargo xtask check\` | — | D1 工具链文件固定版本<br>D2 检查门在 CI 运行<br>D3 记录基线耗时 | 交叉编译目标 | S，≤2 PR |
| \`krepi/0.1/F00/T01\` | 构建缓存与可重复构建 | \`krepi/0.1/F00/T00\` | D1 两次构建产物逐字节一致<br>D2 缓存命中率报告 | 远程缓存服务（移交 \`krepi/0.1/F00/T03\`） | M，≤3 PR |
| \`krepi/0.1/F00/T02\` | 公开仓库的 CI 分片 | \`krepi/0.1/F00/T00\`、\`krepi/0.1/F00/T01\` | D1 分片按包划分<br>D2 每个分片 ≤15 分钟<br>D3 失败分片可单独重跑 | — | M，≤4 PR |
| \`krepi/0.1/F00/T03\` | ${REMOTE_CACHE} | \`krepi/0.1/F00/T01\` | D1 缓存服务部署<br>D2 命中率 ≥80% | 自建对象存储 | L，≤4 PR |

## F01 调度器

调度延迟的上界按最坏情况累加：对 $n$ 个就绪任务、每个临界区耗时 $c_i$，

$$
L_{\\max} \\le \\sum_{i=1}^{n} c_i + \\varepsilon
$$

其中 $\\varepsilon$ 是中断屏蔽的最长时间（见 \`ADR-0036\` 决策 2）。

| 任务 | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| \`krepi/0.1/F01/T00\` | 协作式调度器原型 | \`krepi/0.1/F00/T02\` | D1 两级就绪队列<br>D2 延迟测量 $L_{\\max}$ 报告 | 抢占（移交 \`krepi/0.1/F01/T01\`） | M，≤3 PR |
| \`krepi/0.1/F01/T01\` | 抢占与优先级继承 | \`krepi/0.1/F01/T00\`；判据级前提 \`kalyx/0.2/F03/T00\` | D1 优先级继承测试<br>D2 与 kalyx 有理数库对接 | CM5 板级支持 | L，≤4 PR |

## 依赖链

最长的依赖链：\`krepi/0.1/F00/T00\` → \`krepi/0.1/F00/T02\` → \`krepi/0.1/F01/T00\` → \`krepi/0.1/F01/T01\`，共 4 级。

## 阶段门

下面三项都满足时关闭 0.1：

1. **可重复的检查。** \`krepi/0.1/F00/T00\` D2 与 \`krepi/0.1/F00/T01\` D1 的收据还在，\`krepi/0.1/F00/T02\` 的分片在 main 上通过。
2. \`krepi/0.1/F01\` 关闭：报告通过评审。
3. 标签由负责人授权才打，说明写各组件的等级。
`;

texts[STATUS_KREPI] = `# krepi 0.1 状态

计划见 [krepi 0.1 阶段计划](../../plans/krepi-0.1.md#f00-工具链与检查门)。

## 任务状态

| 任务 | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| \`krepi/0.1/F00/T00\` | COMPLETE | PASS | 已关闭 |
| \`krepi/0.1/F00/T01\` | COMPLETE | PASS | 见 [关闭记录](../history/krepi/2026-11-05-f00-t01-close.md) |
| \`krepi/0.1/F00/T02\` | IN PROGRESS | NOT RUN | 第 2 批进行中，D1 已勾选 |
| \`krepi/0.1/F00/T03\` | BLOCKED | NOT RUN | 等 \`OD-K05\` |
| \`krepi/0.1/F01/T00\` | PLANNED | NOT RUN | — |
| \`krepi/0.1/F01/T01\` | PLANNED | NOT RUN | — |

## 下一步

1. \`krepi/0.1/F00/T02\`：完成 D2、D3（krepi PR #14）

## 发现登记

| 编号 | 日期 | 发现 | 建议归属 | 状态 |
| --- | --- | --- | --- | --- |
| KD-72 | 2026-11-08 | CI 与本地的构建缓存键不一致<br>影响 \`krepi/0.1/F00/T02\` 的 D2 | \`krepi/0.1/F00/T03\` | 未处置 |
| KD-73 | 2026-11-10 | 基线耗时记录缺少冷启动数据 | \`krepi/0.1/F00/T00\` | 已吸收 |
| KD-71 | 2026-11-06 | 关闭记录没有写构建产物的校验和，两次构建是否逐字节一致只能重跑才能复核 | \`krepi/0.1/F01/T00\`（\`krepi/0.1/F00/T02\` 开工时不纳入，理由见它的开工记录） | 已吸收 |

## 待负责人决定

| 编号 | 待决定事项 | 涉及任务 | 推荐默认 |
| --- | --- | --- | --- |
| OD-K05 | 远程缓存是否使用托管服务 | \`krepi/0.1/F00/T03\` | 先用托管服务，0.2 再评估自建 |
`;

texts[PLAN_KALYX] = `# kalyx 0.2 阶段计划

kalyx 0.2 交付有理数算术；krepi 的抢占任务 \`krepi/0.1/F01/T01\` 以 \`kalyx/0.2/F03/T00\` 为判据级前提。

## F03 有理数

| 任务 | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| \`kalyx/0.2/F03/T00\` | Rational 加减乘除 | — | D1 规范化与符号规则<br>D2 乘除含 $\\frac{a}{b} \\cdot \\frac{c}{d}$ 的约分 | 浮点转换 | M，≤3 PR |
| \`kalyx/0.2/F03/T01\` | Rational 与整数的混合运算 | \`kalyx/0.2/F03/T00\` | D1 混合运算表<br>D2 性质测试 1000 例 | — | S，≤2 PR |

另见 [krepi 0.1 阶段计划](krepi-0.1.md#f01-调度器) 的调度器一节与 [ADR-0036](../docs/decisions/0036-hardware-direction.md)。
`;

texts[ADR21] = `# ADR-0021：工具链固定

- 状态：已接受（2026-11-04）
- 日期：2026-11-04

## 决策

1. 每个仓库用 \`rust-toolchain.toml\` 固定到同一个稳定版本。
2. 升级工具链必须单独成 PR，并附基线耗时对比。
`;

texts[ADR28] = `# ADR-0028：性质测试的样例数

- 状态：已接受（2026-11-07）
- 日期：2026-11-07

## 决策

1. 每条性质在检查门中跑 1000 个样例，夜间跑 100000 个。
`;

texts[ADR30] = `# ADR-0030：构建缓存的键

- 状态：已接受（2026-11-09）
- 日期：2026-11-09
- 关系：补充 ADR-0021 决策 1；结案 \`OD-K04\`

## 决策

1. 缓存键包含工具链版本与目标三元组。
2. 键的格式写进 \`krepi/0.1/F00/T01\` 的 D2 报告。
`;

texts[ADR36] = `# ADR-0036：硬件方向

- 状态：已接受（2026-11-10）
- 日期：2026-11-10
- 关系：修订 ADR-0021 决策 2

## 决策

1. kyma 并入 kyto，HIL 由 kyto 承担。
2. 中断屏蔽时间计入调度延迟预算，上界写入 \`krepi/0.1/F01/T00\` 的 D2。

## 依据

- [开工记录](../../progress/history/krepi/2026-11-03-f00-t01-start.md)
`;

texts[REC_START] = `---
kind: start
task: krepi/0.1/F00/T01
day: 2026-11-03
---

# krepi/0.1/F00/T01 开工

基线：krepi@\`1a2b3c4\`。分母清单：D1 共 2 个目标，D2 共 1 份报告。
`;

texts[REC_CLOSE] = `---
kind: close
task: krepi/0.1/F00/T01
day: 2026-11-05
---

# krepi/0.1/F00/T01 关闭

本批勾选 D1、D2；krepi PR #12 已合并。登记 KD-72，建议归属 \`krepi/0.1/F00/T03\`。
`;

texts[REC_BATCH] = `---
kind: batch
task: kalyx/0.2/F03/T01
batch: 1
day: 2026-11-11
---

# kalyx/0.2/F03/T01 第 1 批

进度：D1 8/16。依据 ADR-0036 决策 2 调整了测试预算。
`;

texts[LEGACY] = `---
kind: architecture
projects: [krepi]
lifecycle: legacy
successor: [krepi:docs/boot.md]
---

# 旧版启动链说明

为冻结的项目写成的启动链说明，等 krepi 的启动文档承接；在承接之前仍可参考。

## 启动顺序

固件、引导程序、内核，依次校验下一级的签名。
`;

texts[ARCHIVED] = `---
kind: architecture
projects: [krepi]
lifecycle: archived
---

# 自建构建机说明

检查门迁到托管的 runner 之前用过的一台构建机：装机步骤、磁盘布局与每周的清理。
`;

/**
 * The target scope of krepi: its entries, then what each area is checked for and under which conditions. Long on
 * purpose: a document of more than CHUNK_FROM_CHARS characters (views/entity/docChunks.ts) renders in chunks.
 */
const SCOPE_AREAS = ['启动', '内存', '调度', '中断', '时钟', '文件系统', '网络', '权限', '驱动', '日志', '升级', '调试'];
const SCOPE_ASPECTS: [name: string, note: string, check: string][] = [
  ['接口', '每个调用写明前置条件、返回值与可能的错误；已有的调用不改参数的含义，要改时另加一个。', '文档中的例子能编译、能跑通，错误码与文档一致'],
  ['实现', '第一版求简单，量出瓶颈之后再拆，拆分的依据写进当批的记录。', '不分配内存的路径上没有分配，初始化中途失败时按相反次序放回'],
  ['测量', '与基线在同一台机器上交替进行，相差超过一成的先查明原因再更新基线。', '跑满一万次，报告中位数、第九十九百分位与最大值'],
  ['出错处理', '可恢复的错误返回给调用者，不可恢复的写下现场后停机。', '逐个分配点注入失败，恢复之后的状态与调用之前相同'],
  ['验收', '在模拟器与一块真实的板子上各跑一遍全部用例，逐条对比两边的结果。', '随机的操作序列与参考模型一致，失败的序列缩短之后收进回归用例'],
];
const SCOPE_CONDITIONS = ['空载', '半载', '满载'].flatMap(load => ['单核', '多核'].flatMap(cores => ['模拟器', '真实的板子'].map(on => `${load}、${cores}、${on}`)));
const scopeSection = (area: string, [name, note, check]: (typeof SCOPE_ASPECTS)[number]) => `### ${area}的${name}

${note}

| 条件 | 判据 | 版本 |
| --- | --- | --- |
${SCOPE_CONDITIONS.map((c, i) => `| ${c} | ${area}：${check} | 0.${2 + (i % 4)} |`).join('\n')}
`;
texts[SCOPE_KREPI] = `# krepi 目标全集

krepi 从 0.1 到 1.0 打算做到的全部条目；已实例化的版本以阶段计划为准，本页写其余的意图。

## 条目

| 条目 | 版本 | 内容 | 前提 |
| --- | --- | --- | --- |
| 「延迟测量」 | 0.2 | 在真实负载下测量调度延迟，与上界对照 | kalyx 的 RAT-BOUND 给出上界的有理数表示 |

${SCOPE_AREAS.map(area => `## ${area}\n\n${SCOPE_ASPECTS.map(x => scopeSection(area, x)).join('\n')}`).join('\n')}`;

const lines = (path: string) => texts[path].split('\n');
/** 1-based line of the first line containing `needle`. */
function lineOf(path: string, needle: string): number {
  const i = lines(path).findIndex(l => l.includes(needle));
  if (i < 0) throw new Error(`fixture: "${needle}" not in ${path}`);
  return i + 1;
}

/** The headings of a text as the parse layer gives them (parse/md.ts). */
function headingsOf(text: string): Doc['headings'] {
  return parseMd(text).headings.map(h => ({ depth: h.depth, text: h.text, anchor: h.anchor, line: h.line }));
}

// ------------------------------------------------------------------------------------------------
// Timeline scaffolding: one casxi-build commit per day, from 2026-10-28 to 2026-11-11.

const DAYS: string[] = [];
for (let d = Date.parse('2026-10-28T12:00:00Z'); d <= Date.parse('2026-11-11T12:00:00Z'); d += 86400000) {
  DAYS.push(new Date(d).toISOString().slice(0, 10));
}
const timeOn = (day: string, hh = 18) => `${day}T${String(hh).padStart(2, '0')}:20:00-08:00`;
const commitOn = (day: string) => sha(`casxi-build@${day}`);
const prOn = (day: string) => `casxi-build#${300 + DAYS.indexOf(day)}`;
const change = (day: string, work?: Work, result?: Result, note?: string): StatusChange => ({
  t: timeOn(day), commit: commitOn(day), pr: prOn(day), work, result, note,
});

const entities: Entity[] = [];
const edges: Edge[] = [];
const add = <T extends Entity>(e: T): T => {
  entities.push(e);
  return e;
};

// ------------------------------------------------------------------------------------------------
// Projects, versions, stages

const project = (id: ProjectId, role: string, version: EntityId, later: EntityId[] = [], owner = 'casxi-lab'): Project => ({
  id, kind: 'project', title: id, project: id, displayName: `casξ · ${id}`, role, state: 'active',
  repo: { owner, name: id }, currentVersion: version, versions: [version, ...later],
  summary: `${id} 的当前版本是 ${version.split('@')[1]}。`,
});
add(project('krepi', '内核与系统', 'krepi@0.1', ['krepi@0.2']));
add(project('kalyx', 'CAS 库', 'kalyx@0.2'));

const krepiVersion = add<Version>({
  id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', version: '0.1', order: 0,
  theme: '可重复的工具链、检查门与调度器原型', contents: '工具链固定、构建缓存、CI 分片；协作式调度器与抢占。',
  phase: 'active', instantiated: true, plan: PLAN_KREPI, statusPage: STATUS_KREPI, checkpoints: [],
  milestones: ['krepi/0.1/F00', 'krepi/0.1/F01'], scopeItems: [], stages: ['R01', 'R02'],
  src: at('roadmap/krepi.md', 12),
});
/** A later version, not instantiated: a card of the roadmap with nothing but its place after krepi 0.1. */
add<Version>({
  id: 'krepi@0.2', kind: 'version', title: 'krepi 0.2', project: 'krepi', version: '0.2', order: 2,
  theme: '板级支持与延迟测量', contents: '一块真实板子上的启动与时钟；真实负载下的调度延迟。',
  phase: 'future', instantiated: false, checkpoints: [], milestones: [], scopeItems: ['scope:krepi:延迟测量'], stages: ['R02'],
  src: at('roadmap/krepi.md', 13),
});
const kalyxVersion = add<Version>({
  id: 'kalyx@0.2', kind: 'version', title: 'kalyx 0.2', project: 'kalyx', version: '0.2', order: 1,
  theme: '有理数算术', phase: 'active', instantiated: true, plan: PLAN_KALYX, checkpoints: [],
  milestones: ['kalyx/0.2/F03'], scopeItems: ['scope:kalyx:RAT-BOUND', 'scope:kalyx:RAT-INTERVAL'], stages: ['R02'], relationsCell: '被 `krepi/0.1/F01/T01` 以判据级前提引用',
  src: at('roadmap/kalyx.md', 9),
});

add<Stage>({
  id: 'R01', kind: 'stage', key: 'R01', title: '工具链与检查门', goal: '各仓库可重复构建，检查门一致。', start: '—',
  acceptance: '检查门在 CI 与本地结果一致。', work: 'COMPLETE', result: 'PASS', evidence: '`krepi/0.1/F00/T01`', versions: ['krepi@0.1'],
});
add<Stage>({
  id: 'R02', kind: 'stage', key: 'R02', title: '调度与算术基础', goal: '调度器原型与有理数库。', start: 'R01',
  acceptance: '延迟报告通过评审。', work: 'IN PROGRESS', result: 'NOT RUN', evidence: '—', versions: ['krepi@0.1', 'kalyx@0.2'],
});

// ------------------------------------------------------------------------------------------------
// Milestones, tasks, criteria

interface TaskSpec {
  id: string;
  title: string;
  deliverable: string;
  deps: string[];
  criteria: string[];
  excludes: string;
  budget: string;
  work: Work;
  result: Result;
  note?: string;
  queue?: number;
  started?: string;
  closed?: string;
  records?: string[];
  prs?: string[];
  findings?: string[];
  active?: boolean;
  plan: string;
}

const TASKS: TaskSpec[] = [
  { id: 'krepi/0.1/F00/T00', title: '固定工具链与检查门', deliverable: '固定工具链 1.99.0 与 `cargo xtask check`', deps: [],
    criteria: ['工具链文件固定版本', '检查门在 CI 运行', '记录基线耗时'], excludes: '交叉编译目标', budget: 'S，≤2 PR',
    work: 'COMPLETE', result: 'PASS', note: '已关闭', queue: 1, started: '2026-10-29', closed: '2026-11-01', prs: ['krepi#10', 'krepi#11'], plan: PLAN_KREPI },
  { id: 'krepi/0.1/F00/T01', title: '构建缓存与可重复构建', deliverable: '构建缓存与可重复构建', deps: ['krepi/0.1/F00/T00'],
    criteria: ['两次构建产物逐字节一致', '缓存命中率报告'], excludes: '远程缓存服务（移交 `krepi/0.1/F00/T03`）', budget: 'M，≤3 PR',
    work: 'COMPLETE', result: 'PASS', note: '见关闭记录', queue: 2, started: '2026-11-03', closed: '2026-11-05',
    records: [REC_START, REC_CLOSE], prs: ['krepi#12'], findings: ['KD-72'], plan: PLAN_KREPI },
  { id: 'krepi/0.1/F00/T02', title: '公开仓库的 CI 分片', deliverable: '公开仓库的 CI 分片', deps: ['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01'],
    criteria: ['分片按包划分', '每个分片 ≤15 分钟', '失败分片可单独重跑'], excludes: '—', budget: 'M，≤4 PR',
    work: 'IN PROGRESS', result: 'NOT RUN', note: '第 2 批进行中，D1 已勾选', queue: 3, started: '2026-11-06', prs: ['krepi#13'], active: true, plan: PLAN_KREPI },
  { id: 'krepi/0.1/F00/T03', title: '远程构建缓存', deliverable: '远程构建缓存', deps: ['krepi/0.1/F00/T01'],
    criteria: ['缓存服务部署', '命中率 ≥80%'], excludes: '自建对象存储', budget: 'L，≤4 PR',
    work: 'BLOCKED', result: 'NOT RUN', note: '等 `OD-K05`', queue: 4, plan: PLAN_KREPI },
  { id: 'krepi/0.1/F01/T00', title: '协作式调度器原型', deliverable: '协作式调度器原型', deps: ['krepi/0.1/F00/T02'],
    criteria: ['两级就绪队列', '延迟测量 $L_{\\max}$ 报告'], excludes: '抢占（移交 `krepi/0.1/F01/T01`）', budget: 'M，≤3 PR',
    work: 'PLANNED', result: 'NOT RUN', queue: 5, plan: PLAN_KREPI },
  { id: 'krepi/0.1/F01/T01', title: '抢占与优先级继承', deliverable: '抢占与优先级继承', deps: ['krepi/0.1/F01/T00'],
    criteria: ['优先级继承测试', '与 kalyx 有理数库对接'], excludes: 'CM5 板级支持', budget: 'L，≤4 PR',
    work: 'PLANNED', result: 'NOT RUN', queue: 6, plan: PLAN_KREPI },
  { id: 'kalyx/0.2/F03/T00', title: 'Rational 加减乘除', deliverable: 'Rational 加减乘除', deps: [],
    criteria: ['规范化与符号规则', '乘除的约分'], excludes: '浮点转换', budget: 'M，≤3 PR',
    work: 'COMPLETE', result: 'PASS', queue: 1, started: '2026-11-02', closed: '2026-11-09', prs: ['kalyx#31', 'kalyx#32'], plan: PLAN_KALYX },
  { id: 'kalyx/0.2/F03/T01', title: 'Rational 与整数的混合运算', deliverable: 'Rational 与整数的混合运算', deps: ['kalyx/0.2/F03/T00'],
    criteria: ['混合运算表', '性质测试 1000 例'], excludes: '—', budget: 'S，≤2 PR',
    work: 'IN PROGRESS', result: 'NOT RUN', note: '第 1 批：D1 8/16', queue: 2, started: '2026-11-10', records: [REC_BATCH], prs: ['kalyx#33'], active: true, plan: PLAN_KALYX },
];

const zero = (): StatusCounts => ({ total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 });
function tally(c: StatusCounts, w: Work) {
  c.total++;
  if (w === 'COMPLETE') c.complete++;
  else if (w === 'IN PROGRESS') c.inProgress++;
  else if (w === 'BLOCKED') c.blocked++;
  else if (w === 'PLANNED') c.planned++;
}

const MILESTONES: { id: string; title: string; outcome: string; close: string; plan: string; needle: string }[] = [
  { id: 'krepi/0.1/F00', title: '工具链与检查门', outcome: '可重复的工具链与检查门<br>CI 与本地结果一致', close: '`krepi/0.1/F00/T00`–`T03` 全部 COMPLETE', plan: PLAN_KREPI, needle: '| `krepi/0.1/F00` |' },
  { id: 'krepi/0.1/F01', title: '调度器', outcome: '调度器原型与延迟上界', close: 'F01 全部任务 COMPLETE，延迟报告通过评审', plan: PLAN_KREPI, needle: '| `krepi/0.1/F01` |' },
  { id: 'kalyx/0.2/F03', title: '有理数', outcome: 'Rational 的四则运算与混合运算', close: 'F03 全部任务 COMPLETE', plan: PLAN_KALYX, needle: '## F03 有理数' },
];

const versionCounts = new Map<string, StatusCounts>([['krepi@0.1', zero()], ['kalyx@0.2', zero()]]);
for (const m of MILESTONES) {
  const [proj, ver, ms] = m.id.split('/');
  const tasks = TASKS.filter(t => t.id.startsWith(`${m.id}/`));
  const counts = zero();
  tasks.forEach(t => tally(counts, t.work));
  const work: Work = counts.complete === counts.total ? 'COMPLETE' : counts.inProgress || counts.complete ? 'IN PROGRESS' : counts.blocked ? 'BLOCKED' : 'PLANNED';
  add<Milestone>({
    id: m.id, kind: 'milestone', title: m.title, project: proj as ProjectId, version: `${proj}@${ver}`, stream: ms[0], number: ms.slice(1),
    outcome: m.outcome, closeCondition: m.close, tasks: tasks.map(t => t.id), work, result: 'NOT RUN', counts,
    statusHistory: [change('2026-10-29', 'PLANNED'), ...(work !== 'PLANNED' ? [change('2026-11-03', 'IN PROGRESS')] : [])],
    src: at(m.plan, lineOf(m.plan, m.needle)),
  });
}

for (const t of TASKS) {
  const [proj, ver, ms] = t.id.split('/');
  const version = `${proj}@${ver}`;
  const line = lineOf(t.plan, `| \`${t.id}\` |`);
  const criteria = t.criteria.map((_, i) => `${t.id}#D${i + 1}`);
  tally(versionCounts.get(version)!, t.work);
  const history: StatusChange[] = [change('2026-10-29', 'PLANNED', 'NOT RUN')];
  if (t.started) history.push(change(t.started, 'IN PROGRESS', 'NOT RUN'));
  if (t.work === 'BLOCKED') history.push(change('2026-11-08', 'BLOCKED', 'NOT RUN', '等 `OD-K05`'));
  if (t.closed) history.push(change(t.closed, 'COMPLETE', 'PASS'));
  const size = /^([SML]|XL)，/.exec(t.budget)?.[1] as Task['budget']['size'];
  const prLimit = Number(/≤(\d+) PR/.exec(t.budget)?.[1]);
  add<Task>({
    id: t.id, kind: 'task', title: t.title, project: proj as ProjectId, version, milestone: `${proj}/${ver}/${ms}`, stream: ms[0],
    deliverable: t.deliverable, deps: t.deps, depsRaw: t.deps.length ? t.deps.map(d => `\`${d}\``).join('、') : '—',
    criteria, excludes: t.excludes, budget: { raw: t.budget, size, prLimit, prLimitText: `≤${prLimit} PR` },
    queue: t.queue, queueLabel: t.title, work: t.work, result: t.result, note: t.note, statusHistory: history,
    started: t.started, closed: t.closed, records: t.records ?? [], prs: t.prs ?? [], adrs: [], findings: t.findings ?? [],
    batches: t.records?.includes(REC_CLOSE)
      ? [{ n: 1, record: REC_CLOSE, day: '2026-11-05', kind: 'close', checked: ['D1', 'D2'], progress: {}, prs: ['krepi#12'], merges: [], closes: true, findings: ['KD-72'] }]
      : t.records?.includes(REC_BATCH)
        ? [{ n: 1, record: REC_BATCH, day: '2026-11-11', kind: 'batch', checked: [], progress: { D1: '8/16' }, prs: ['kalyx#33'], merges: [], closes: false, findings: [] }]
        : [],
    artifacts: [], active: t.active, activeLabel: t.active ? `${t.id}：完成剩余判据` : undefined,
    src: at(t.plan, line),
  });
  t.criteria.forEach((text, i) => {
    const key = `D${i + 1}`;
    const done = t.work === 'COMPLETE' || (t.id === 'krepi/0.1/F00/T02' && i === 0);
    add<Criterion>({
      id: `${t.id}#${key}`, kind: 'criterion', title: `${key} ${text.replace(/\$[^$]*\$/g, '').trim()}`, project: proj as ProjectId,
      task: t.id, key, text,
      checked: done ? { record: t.records?.[t.records.length - 1] ?? REC_CLOSE, day: t.closed ?? '2026-11-08', prs: t.prs?.slice(-1) ?? [] } : undefined,
      progress: t.id === 'kalyx/0.2/F03/T01' && key === 'D1' ? [{ record: REC_BATCH, batch: 1, done: 8, total: 16, day: '2026-11-11' }] : [],
      // kalyx 0.2 reads as switched to the ledger (koine/0.3/A05/T02 D3): D2's claim is pending, mixed-arithmetic D1 rejected.
      ...(t.id === 'kalyx/0.2/F03/T01' && key === 'D2' ? { ledger: { state: 'pending' as const, seq: 41, record: REC_BATCH } } : {}),
      ...(t.id === 'kalyx/0.2/F03/T01' && key === 'D1' ? { ledger: { state: 'rejected' as const, seq: 42, record: REC_BATCH, reason: '记录只勾了 D2' } } : {}),
      src: at(t.plan, line),
    });
  });
  for (const d of t.deps) edges.push({ from: t.id, to: d, kind: 'depends', structured: true, src: at(t.plan, line) });
}
krepiVersion.counts = versionCounts.get('krepi@0.1');
kalyxVersion.counts = versionCounts.get('kalyx@0.2');

edges.push(
  { from: 'krepi/0.1/F01/T01', to: 'kalyx/0.2/F03/T00', kind: 'criterion-prereq', label: 'D2 与 kalyx 有理数库对接', structured: true, src: at(PLAN_KREPI, lineOf(PLAN_KREPI, '| `krepi/0.1/F01/T01` |')) },
  { from: 'krepi/0.1/F00/T01', to: 'krepi/0.1/F00/T03', kind: 'handoff', label: '远程缓存服务', structured: true, src: at(PLAN_KREPI, lineOf(PLAN_KREPI, '| `krepi/0.1/F00/T01` |')) },
  { from: 'krepi/0.1/F01/T00', to: 'krepi/0.1/F01/T01', kind: 'handoff', label: '抢占', structured: true, src: at(PLAN_KREPI, lineOf(PLAN_KREPI, '| `krepi/0.1/F01/T00` |')) },
  { from: 'kalyx@0.2', to: 'krepi@0.1', kind: 'version-prereq', label: '判据级前提', structured: true, src: at('roadmap/kalyx.md', 9) },
  { from: 'krepi@0.1', to: 'krepi@0.2', kind: 'sequence', structured: true, src: at('roadmap/krepi.md', 13) },
  { from: 'ADR-0036', to: 'ADR-0021', kind: 'adr', label: 'revises', structured: true, src: at(ADR36, lineOf(ADR36, '关系')) },
  { from: 'ADR-0030', to: 'ADR-0021', kind: 'adr', label: 'supplements', structured: true, src: at(ADR30, lineOf(ADR30, '关系')) },
  { from: 'ADR-0030', to: 'OD-K04', kind: 'concludes', structured: true, src: at(ADR30, lineOf(ADR30, '关系')) },
);

// ------------------------------------------------------------------------------------------------
// The target scope: krepi's item waits for one of kalyx's and is waited for by the other (the second runs against the
// ranks of the roadmap); a capability and an interface; a sample.

const SCOPE_KALYX = 'plans/kalyx-target-scope.md';
interface ScopeSpec { project: ProjectId; name: string; title: string; version: EntityId; text: string; waitsFor?: [clause: string, item: EntityId]; extra?: Partial<ScopeItem>; src: SourceRef }
const SCOPE_ITEMS: ScopeSpec[] = [
  { project: 'krepi', name: '延迟测量', title: '延迟测量', version: 'krepi@0.2', text: '在真实负载下测量调度延迟，与上界对照。',
    waitsFor: ['kalyx 的 RAT-BOUND 给出上界的有理数表示', 'scope:kalyx:RAT-BOUND'], extra: { covers: '`CAP-03`' }, src: at(SCOPE_KREPI, lineOf(SCOPE_KREPI, '| 「延迟测量」')) },
  { project: 'kalyx', name: 'RAT-BOUND', title: 'RAT-BOUND 有理数上界', version: 'kalyx@0.2', text: '由一组有理数求出不小于它们之和的最简上界。',
    extra: { code: 'RAT-BOUND', landing: '0.2', instantiatedAs: ['kalyx/0.2/F03'] }, src: at(SCOPE_KALYX, 11) },
  { project: 'kalyx', name: 'RAT-INTERVAL', title: 'RAT-INTERVAL 区间运算', version: 'kalyx@0.2', text: '端点为有理数的区间的四则运算，舍入一律向外。',
    waitsFor: ['krepi「延迟测量」定下区间要多宽', 'scope:krepi:延迟测量'], extra: { code: 'RAT-INTERVAL', landing: '0.2' }, src: at(SCOPE_KALYX, 12) },
];
for (const s of SCOPE_ITEMS) {
  const id = `scope:${s.project}:${s.name}`;
  add<ScopeItem>({
    id, kind: 'scope-item', title: s.title, project: s.project, name: s.name, version: s.version, versions: [s.version], text: s.text,
    prerequisites: s.waitsFor ? [s.waitsFor[0]] : [], ...s.extra, src: s.src,
  });
  if (s.waitsFor) edges.push({ from: id, to: s.waitsFor[1], kind: 'version-prereq', label: s.waitsFor[0], structured: true, targetScope: true, src: s.src });
}
add<Capability>({
  id: 'CAP-03', kind: 'capability', title: '有上界的调度延迟', key: 'CAP-03', group: '实时', text: '任何就绪任务在写明的上界之内得到处理器。',
  acceptance: '`krepi/0.1/F01/T00` 的 D2 报告', src: at('docs/product.md', 21),
});
add<Capability>({
  id: 'IF-02', kind: 'interface', title: '延迟报告的格式', key: 'IF-02', text: 'krepi 写出、kalyx 读入的延迟报告：每行一个任务与它的有理数上界。',
  acceptance: '`R02`', src: at('docs/architecture.md', 34),
});
add<Sample>({
  id: 'sample:kyto:1', kind: 'sample', title: '载板首件', project: 'kyto', basis: '`ADR-0036` 决策 1', quantity: '2 块', state: '已下单', records: [],
  src: at('progress/projects/kyto-0.1.md', 40),
});

// ------------------------------------------------------------------------------------------------
// ADRs and decisions

function adr(n: number, path: string, title: string, day: string, decisions: string[], pr: string, extra: Partial<Adr> = {}, tags: string[] = []): Adr {
  const id = `ADR-${String(n).padStart(4, '0')}`;
  decisions.forEach((text, i) => {
    add<Decision>({
      id: `${id}#${i + 1}`, kind: 'decision', title: `决策 ${i + 1}`, adr: id, key: String(i + 1), ...(tags[i] ? { tag: tags[i] } : {}), text, anchor: `d${i + 1}`,
      summary: text, src: at(path, lineOf(path, `${i + 1}. `)),
    });
  });
  return add<Adr>({
    id, kind: 'adr', title, number: n, day, statusText: `已接受（${day}）`, status: 'accepted', projects: ['krepi'],
    header: [{ label: '状态', value: `已接受（${day}）` }, { label: '日期', value: day }], relations: [], inbound: [],
    decisions: decisions.map((_, i) => `${id}#${i + 1}`), delivers: [], concludes: [], basis: [], pr, amendedBy: [],
    fromFrontMatter: false, src: at(path), ...extra,
  });
}
const relation: AdrRelation = { type: 'revises', verb: '修订', from: 'ADR-0036', to: 'ADR-0021', part: '决策 2', text: '修订 ADR-0021 决策 2' };
const supplement: AdrRelation = { type: 'supplements', verb: '补充', from: 'ADR-0030', to: 'ADR-0021', part: '决策 1', text: '补充 ADR-0021 决策 1' };
adr(21, ADR21, '工具链固定', '2026-11-04', ['每个仓库用 `rust-toolchain.toml` 固定到同一个稳定版本。', '升级工具链必须单独成 PR，并附基线耗时对比。'], 'casxi-build#307', { inbound: [supplement, relation] });
adr(36, ADR36, '硬件方向', '2026-11-10', ['kyma 并入 kyto，HIL 由 kyto 承担。', '中断屏蔽时间计入调度延迟预算，上界写入 `krepi/0.1/F01/T00` 的 D2。'], 'casxi-build#313', {
  projects: ['krepi', 'kyto'], relations: [relation], basis: [REC_START],
  header: [{ label: '状态', value: '已接受（2026-11-10）' }, { label: '日期', value: '2026-11-10' }, { label: '关系', value: '修订 ADR-0021 决策 2' }],
}, ['负责人已定', '设计定']);
// One without a relation to the others, and one that concludes an owner decision.
adr(28, ADR28, '性质测试的样例数', '2026-11-07', ['每条性质在检查门中跑 1000 个样例，夜间跑 100000 个。'], 'casxi-build#310', { projects: ['kalyx'] });
adr(30, ADR30, '构建缓存的键', '2026-11-09', ['缓存键包含工具链版本与目标三元组。', '键的格式写进 `krepi/0.1/F00/T01` 的 D2 报告。'], 'casxi-build#312', {
  relations: [supplement], concludes: ['OD-K04'], concludesLinks: [{ od: 'OD-K04', via: ['adr-text'], confidence: 'high' }],
  header: [{ label: '状态', value: '已接受（2026-11-09）' }, { label: '日期', value: '2026-11-09' }, { label: '关系', value: '补充 ADR-0021 决策 1；结案 `OD-K04`' }],
});

// ------------------------------------------------------------------------------------------------
// Findings, owner decisions

const finding = (number: string, day: string, text: string, owner: string, state: Finding['state'], ownerTasks: string[], sourceTask?: string): Finding =>
  add<Finding>({
    id: number, kind: 'finding', title: text.split('<br>')[0], project: 'krepi', version: 'krepi@0.1', number, day, text, owner, state,
    stateSource: 'column', ownerTasks, sourceTask, sourceRecord: sourceTask ? REC_CLOSE : undefined,
    addedIn: { t: timeOn(day), commit: commitOn(day), pr: prOn(day) }, present: true, src: at(STATUS_KREPI, lineOf(STATUS_KREPI, `| ${number} |`)),
  });
finding('KD-72', '2026-11-08', 'CI 与本地的构建缓存键不一致<br>影响 `krepi/0.1/F00/T02` 的 D2', '`krepi/0.1/F00/T03`', 'open', ['krepi/0.1/F00/T03'], 'krepi/0.1/F00/T01');
finding('KD-73', '2026-11-10', '基线耗时记录缺少冷启动数据', '`krepi/0.1/F00/T00`', 'absorbed', ['krepi/0.1/F00/T00']);
// One whose source is a PR only, absorbed three days after it was registered, by another task than the first one named.
const absorbed = finding('KD-71', '2026-11-06', '关闭记录没有写构建产物的校验和，两次构建是否逐字节一致只能重跑才能复核',
  '`krepi/0.1/F01/T00`（`krepi/0.1/F00/T02` 开工时不纳入，理由见它的开工记录）', 'absorbed', ['krepi/0.1/F01/T00']);
absorbed.rejectedBy = ['krepi/0.1/F00/T02'];
absorbed.sourcePr = 'casxi-build#314';
absorbed.sourceFrom = 'pr';
absorbed.stateHistory = [
  { t: timeOn('2026-11-06'), commit: commitOn('2026-11-06'), pr: prOn('2026-11-06'), state: 'open' },
  { t: timeOn('2026-11-09'), commit: commitOn('2026-11-09'), pr: prOn('2026-11-09'), state: 'absorbed' },
];

add<OwnerDecision>({
  id: 'OD-K05', kind: 'owner-decision', title: '远程缓存是否使用托管服务', project: 'krepi', number: 'OD-K05',
  question: '远程缓存是否使用托管服务', concerns: '`krepi/0.1/F00/T03` 暂停', tasks: ['krepi/0.1/F00/T03'],
  recommendation: '先用托管服务，0.2 再评估自建', state: 'open', present: true,
  addedIn: { t: timeOn('2026-11-08'), commit: commitOn('2026-11-08'), pr: prOn('2026-11-08') },
  src: at(STATUS_KREPI, lineOf(STATUS_KREPI, '| OD-K05 |')),
});
// A decided one, off the status page since: its question comes from the last version of its row.
const lastRow: SourceRef = { ...at(STATUS_KREPI, 32), sha: commitOn('2026-11-08') };
add<OwnerDecision>({
  id: 'OD-K04', kind: 'owner-decision', title: '缓存键是否包含工具链版本', project: 'krepi', number: 'OD-K04',
  question: '缓存键是否包含工具链版本', concerns: '`krepi/0.1/F00/T01` 的 D2', tasks: ['krepi/0.1/F00/T01'],
  recommendation: '包含，升级工具链时全部重建', state: 'decided', present: false, stateSource: 'history', decidedDay: '2026-11-09',
  decidedBy: ['ADR-0030'], decidedByLinks: [{ id: 'ADR-0030', via: ['adr-text'], confidence: 'high' }],
  addedIn: { t: timeOn('2026-11-02'), commit: commitOn('2026-11-02'), pr: prOn('2026-11-02') },
  removedIn: { t: timeOn('2026-11-09'), commit: commitOn('2026-11-09'), pr: prOn('2026-11-09') },
  stateHistory: [
    { t: timeOn('2026-11-02'), commit: commitOn('2026-11-02'), pr: prOn('2026-11-02'), state: 'open' },
    { t: timeOn('2026-11-09'), commit: commitOn('2026-11-09'), pr: prOn('2026-11-09'), state: 'decided' },
  ],
  fromRow: lastRow, src: lastRow,
});

// ------------------------------------------------------------------------------------------------
// History records and PRs

function record(path: string, title: string, project: ProjectId, day: string, recordKind: RecordKind, task: string, extra: Partial<HistoryRecord> = {}) {
  add<HistoryRecord>({
    id: path, kind: 'record', title, project, dir: path.split('/')[2], day, recordKind, task, tasks: [task], checked: [], progress: {},
    closes: false, prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], addedBy: prOn(day),
    addedAt: timeOn(day, 19), amendedBy: [], fromFrontMatter: true, confidence: 'front-matter', src: at(path), ...extra,
  });
}
record(REC_START, 'krepi/0.1/F00/T01 开工', 'krepi', '2026-11-03', 'start', 'krepi/0.1/F00/T01', {
  baseline: ['krepi@1a2b3c4'], denominators: { D1: { total: 2, text: '2 个目标' }, D2: { total: 1, text: '1 份报告' } },
});
record(REC_CLOSE, 'krepi/0.1/F00/T01 关闭', 'krepi', '2026-11-05', 'close', 'krepi/0.1/F00/T01', {
  batch: 1, checked: ['D1', 'D2'], closes: true, prs: ['krepi#12'], findings: ['KD-72'],
});
record(REC_BATCH, 'kalyx/0.2/F03/T01 第 1 批', 'kalyx', '2026-11-11', 'batch', 'kalyx/0.2/F03/T01', {
  batch: 1, progress: { D1: '8/16' }, prs: ['kalyx#33'], adrs: [],
});

const pr = (repoKey: string, n: number, title: string, day: string, tasks: string[], records: string[] = [], project?: ProjectId): PullRequest =>
  add<PullRequest>({
    id: `${repoKey}#${n}`, kind: 'pr', title, repo: repoKey, number: n, branch: `${tasks[0]?.replace(/\//g, '-').toLowerCase() ?? 'maintenance'}`,
    mergedAt: timeOn(day, 17), mergeCommit: sha(`${repoKey}#${n}`), tasks, records, project,
    url: `${repos.find(r => r.key === repoKey)!.url}/pull/${n}`,
  });
pr('krepi', 10, 'Pin the toolchain to 1.99.0', '2026-10-30', ['krepi/0.1/F00/T00'], [], 'krepi');
pr('krepi', 11, 'Add cargo xtask check', '2026-11-01', ['krepi/0.1/F00/T00'], [], 'krepi');
pr('krepi', 12, 'Reproducible build cache', '2026-11-05', ['krepi/0.1/F00/T01'], [], 'krepi');
pr('krepi', 13, 'Shard CI by package', '2026-11-09', ['krepi/0.1/F00/T02'], [], 'krepi');
pr('kalyx', 31, 'Rational normalisation', '2026-11-04', ['kalyx/0.2/F03/T00'], [], 'kalyx');
pr('kalyx', 32, 'Rational multiplication and division', '2026-11-09', ['kalyx/0.2/F03/T00'], [], 'kalyx');
pr('kalyx', 33, 'Mixed Rational/Integer arithmetic', '2026-11-11', ['kalyx/0.2/F03/T01'], [REC_BATCH], 'kalyx');
pr(BUILD, 313, 'ADR-0036: hardware direction', '2026-11-10', [], [], 'build').files = [ADR36, STATUS_KREPI];
pr(BUILD, 314, 'krepi/0.1/F00/T01 close record', '2026-11-05', ['krepi/0.1/F00/T01'], [REC_CLOSE], 'build');

// The commit krepi/0.1/F00/T01 started from, with a tag on it, and the commit that added its close record.
const commit = (repoKey: string, fullSha: string, day: string, extra: Partial<Commit> = {}): Commit =>
  add<Commit>({
    id: `${repoKey}@${fullSha.slice(0, 7)}`, kind: 'commit', title: `${repoKey}@${fullSha.slice(0, 7)}`, repo: repoKey, sha: fullSha, t: timeOn(day),
    url: `${repos.find(r => r.key === repoKey)!.url}/commit/${fullSha}`, ...extra,
  });
const baseline = commit('krepi', `1a2b3c4${sha('krepi@baseline').slice(7)}`, '2026-11-02', { pr: 'krepi#11' });
commit(BUILD, commitOn('2026-11-05'), '2026-11-05', { pr: 'casxi-build#314' });
add<Tag>({
  id: 'tag:krepi/v0.0.1', kind: 'tag', title: 'krepi v0.0.1', repo: 'krepi', name: 'v0.0.1', sha: baseline.sha, t: baseline.t,
  url: `${repos.find(r => r.key === 'krepi')!.url}/releases/tag/v0.0.1`, annotated: true, object: sha('krepi/v0.0.1'), onMain: true,
});
// The checkpoint of that tag. No version, milestone or task names it, so the cards, blocks and lanes of krepi 0.1 have none.
add<Checkpoint>({
  id: 'krepi@v0.0.1', kind: 'checkpoint', title: 'v0.0.1', project: 'krepi', version: 'krepi@0.1', tag: 'v0.0.1', order: 0,
  tasks: ['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01'], queueRange: '#1–#2', content: '固定的工具链与可重复的构建',
  tagged: { sha: baseline.sha, day: '2026-11-02', tagObject: sha('krepi/v0.0.1'), entity: 'tag:krepi/v0.0.1' },
  counts: { total: 2, complete: 2, inProgress: 0, blocked: 0, planned: 0 }, src: at(PLAN_KREPI, 12),
});

// ------------------------------------------------------------------------------------------------
// Document fields for every text, one shard. As in the bundle (shared/model.ts, Conventions): one entity
// per id, so the fields of an ADR file fold into its Adr and those of a history record into its
// HistoryRecord, by the join's own mergeDocFields, and an ADR's text is keyed by its ADR id; every other
// file is a Doc of kind 'doc'.

const SHARD = 'd000';
const DOC_META: Record<string, {
  docKind: DocKind; title: string; project?: ProjectId; created: string;
  category?: string; lifecycle?: Lifecycle; successor?: string[];
}> = {
  [PLAN_KREPI]: { docKind: 'stage-plan', title: 'krepi 0.1 阶段计划', project: 'krepi', created: '2026-10-28' },
  [STATUS_KREPI]: { docKind: 'status', title: 'krepi 0.1 状态', project: 'krepi', created: '2026-10-29' },
  [PLAN_KALYX]: { docKind: 'stage-plan', title: 'kalyx 0.2 阶段计划', project: 'kalyx', created: '2026-10-30' },
  [SCOPE_KREPI]: { docKind: 'target-scope', title: 'krepi 目标全集', project: 'krepi', created: '2026-10-31' },
  [ADR21]: { docKind: 'adr', title: 'ADR-0021：工具链固定', created: '2026-11-04' },
  [ADR28]: { docKind: 'adr', title: 'ADR-0028：性质测试的样例数', created: '2026-11-07' },
  [ADR30]: { docKind: 'adr', title: 'ADR-0030：构建缓存的键', created: '2026-11-09' },
  [ADR36]: { docKind: 'adr', title: 'ADR-0036：硬件方向', created: '2026-11-10' },
  [REC_START]: { docKind: 'record', title: 'krepi/0.1/F00/T01 开工', project: 'krepi', created: '2026-11-03' },
  [REC_CLOSE]: { docKind: 'record', title: 'krepi/0.1/F00/T01 关闭', project: 'krepi', created: '2026-11-05' },
  [REC_BATCH]: { docKind: 'record', title: 'kalyx/0.2/F03/T01 第 1 批', project: 'kalyx', created: '2026-11-11' },
  [LEGACY]: {
    docKind: 'architecture', title: '旧版启动链说明', created: '2026-11-02',
    category: 'architecture', lifecycle: 'legacy', successor: ['krepi:docs/boot.md'],
  },
  [ARCHIVED]: { docKind: 'architecture', title: '自建构建机说明', created: '2026-10-28', category: 'architecture', lifecycle: 'archived' },
};
const shard: Record<string, string> = {};
for (const [path, m] of Object.entries(DOC_META)) {
  const text = texts[path];
  const fm = text.startsWith('---\n') ? Object.fromEntries(text.split('\n---\n')[0].split('\n').slice(1).map(l => l.split(': ')).map(([k, v]) => [k, v?.replace(/^"|"$/g, '')])) : undefined;
  const doc: Doc = {
    id: path, kind: 'doc', title: m.title, project: m.project, path, docKind: m.docKind,
    ...(m.category ? { category: m.category } : {}), ...(m.lifecycle ? { lifecycle: m.lifecycle } : {}), ...(m.successor ? { successor: m.successor } : {}),
    headings: headingsOf(text),
    bytes: Buffer.byteLength(text), contentShard: SHARD, frontMatter: fm,
    created: { t: timeOn(m.created), commit: commitOn(m.created), pr: prOn(m.created) },
    lastChanged: { t: timeOn('2026-11-11'), commit: commitOn('2026-11-11'), pr: prOn('2026-11-11') },
    src: at(path),
  };
  // The entity the file stands for, as the join finds it: the ADR whose file it is, else the entity of the same id.
  const owner = entities.findIndex(e => (e.kind === 'adr' && e.src?.path === path) || e.id === path);
  if (owner < 0) add(doc);
  else entities[owner] = mergeDocFields(entities[owner], doc);
  shard[owner < 0 ? path : entities[owner].id] = text;
}

// ------------------------------------------------------------------------------------------------
// Backlinks (ID mentions per document line) and search documents

const known = new Set(entities.map(e => e.id));
const backlinks: Backlinks = {};
for (const [id, text] of Object.entries(shard)) {
  text.split('\n').forEach((l, i) => {
    for (const r of scanRefs(l)) {
      if (!known.has(r.id) || r.id === id) continue;
      const list = (backlinks[r.id] ??= []);
      if (!list.some(b => b.from === id && b.line === i + 1)) list.push({ from: id, line: i + 1 });
    }
  });
}
for (const t of TASKS) for (const d of t.deps) (backlinks[d] ??= []).push({ from: t.id });

const plain = (s?: string) => (s ?? '').replace(/<br>/g, ' ').replace(/[`*$\\]/g, '');
const search: SearchDoc[] = entities.map(e => {
  const text =
    e.kind === 'task' ? `${e.deliverable} ${e.excludes} ${e.note ?? ''}`
      : e.kind === 'criterion' || e.kind === 'decision' || e.kind === 'finding' ? e.text
        : e.kind === 'milestone' ? `${e.outcome} ${e.closeCondition}`
          : 'contentShard' in e ? shard[e.id] ?? ''
            : e.summary ?? '';
  return { id: e.id, kind: e.kind, title: e.title, project: e.project, text: plain(text) };
});
// In shards with their manifest (search.json), as the extractor writes them (extractor/search-shards.ts).
const searchShards = shardSearch(entities, search);

// ------------------------------------------------------------------------------------------------
// Timeline: commits, events, burn-up

const commits: Timeline['commits'] = DAYS.map(day => ({ sha: commitOn(day), t: timeOn(day), pr: prOn(day), title: `docs: progress update ${day}` }));
const events: ChangeEvent[] = [];
// The marks are those the extractor gives: a start where a planned row goes in progress, a close where one is complete.
const ev = (day: string, kind: ChangeEvent['kind'], entity: string, title: string, project?: ProjectId, from?: string, to?: string) => {
  const mark: ChangeEvent['marks'] = kind !== 'task-status' ? undefined : to === 'IN PROGRESS' ? ['task-started'] : to === 'COMPLETE' ? ['task-closed'] : undefined;
  events.push({ id: `ev-${events.length + 1}`, t: timeOn(day), day, commit: commitOn(day), pr: prOn(day), project, kind, entity, title, from, to, ...(mark && { marks: mark }) });
};
ev('2026-10-28', 'version-instantiated', 'krepi@0.1', 'krepi 0.1 实例化', 'krepi');
ev('2026-10-29', 'task-added', 'krepi/0.1/F00/T00', '新增任务：固定工具链与检查门', 'krepi');
ev('2026-10-29', 'task-status', 'krepi/0.1/F00/T00', '固定工具链与检查门 开工', 'krepi', 'PLANNED', 'IN PROGRESS');
ev('2026-10-30', 'version-instantiated', 'kalyx@0.2', 'kalyx 0.2 实例化', 'kalyx');
ev('2026-10-30', 'component-pr', 'krepi#10', 'Pin the toolchain to 1.99.0', 'krepi');
ev('2026-11-01', 'task-status', 'krepi/0.1/F00/T00', '固定工具链与检查门 关闭', 'krepi', 'IN PROGRESS', 'COMPLETE');
ev('2026-11-02', 'task-status', 'kalyx/0.2/F03/T00', 'Rational 加减乘除 开工', 'kalyx', 'PLANNED', 'IN PROGRESS');
ev('2026-11-02', 'od-added', 'OD-K04', '新增待决：缓存键是否包含工具链版本', 'krepi');
ev('2026-11-03', 'record-added', REC_START, '开工记录：krepi/0.1/F00/T01', 'krepi');
ev('2026-11-03', 'task-status', 'krepi/0.1/F00/T01', '构建缓存与可重复构建 开工', 'krepi', 'PLANNED', 'IN PROGRESS');
ev('2026-11-04', 'adr-added', 'ADR-0021', 'ADR-0021：工具链固定', 'build');
ev('2026-11-05', 'record-added', REC_CLOSE, '关闭记录：krepi/0.1/F00/T01', 'krepi');
ev('2026-11-05', 'task-status', 'krepi/0.1/F00/T01', '构建缓存与可重复构建 关闭', 'krepi', 'IN PROGRESS', 'COMPLETE');
ev('2026-11-06', 'task-status', 'krepi/0.1/F00/T02', '公开仓库的 CI 分片 开工', 'krepi', 'PLANNED', 'IN PROGRESS');
ev('2026-11-06', 'finding-added', 'KD-71', '登记 KD-71：关闭记录没有写构建产物的校验和', 'krepi');
ev('2026-11-07', 'adr-added', 'ADR-0028', 'ADR-0028：性质测试的样例数', 'build');
ev('2026-11-08', 'finding-added', 'KD-72', '登记 KD-72：构建缓存键不一致', 'krepi');
ev('2026-11-08', 'od-added', 'OD-K05', '新增待决：远程缓存是否使用托管服务', 'krepi');
ev('2026-11-08', 'task-status', 'krepi/0.1/F00/T03', '远程构建缓存 阻塞', 'krepi', 'PLANNED', 'BLOCKED');
ev('2026-11-09', 'task-status', 'kalyx/0.2/F03/T00', 'Rational 加减乘除 关闭', 'kalyx', 'IN PROGRESS', 'COMPLETE');
ev('2026-11-09', 'adr-added', 'ADR-0030', 'ADR-0030：构建缓存的键', 'build');
ev('2026-11-09', 'od-removed', 'OD-K04', '移出待决：缓存键是否包含工具链版本', 'krepi');
ev('2026-11-09', 'finding-state', 'KD-71', 'KD-71 改为已吸收', 'krepi', 'open', 'absorbed');
ev('2026-11-10', 'adr-added', 'ADR-0036', 'ADR-0036：硬件方向', 'build');
ev('2026-11-10', 'finding-added', 'KD-73', '登记 KD-73：基线缺少冷启动数据', 'krepi');
ev('2026-11-10', 'task-status', 'kalyx/0.2/F03/T01', '混合运算 开工', 'kalyx', 'PLANNED', 'IN PROGRESS');
ev('2026-11-11', 'record-added', REC_BATCH, '批次记录：kalyx/0.2/F03/T01 第 1 批', 'kalyx');
ev('2026-11-11', 'component-pr', 'kalyx#33', 'Mixed Rational/Integer arithmetic', 'kalyx');

const burnup: Timeline['burnup'] = {};
for (const v of ['krepi@0.1', 'kalyx@0.2']) {
  const tasks = TASKS.filter(t => t.id.startsWith(v.replace('@', '/')));
  burnup[v] = DAYS.map(day => ({
    day,
    total: tasks.length,
    complete: tasks.filter(t => t.closed && t.closed <= day).length,
    inProgress: tasks.filter(t => t.started && t.started <= day && !(t.closed && t.closed <= day)).length,
    blocked: tasks.filter(t => t.work === 'BLOCKED' && day >= '2026-11-08').length,
  }));
}

// ------------------------------------------------------------------------------------------------
// Write

// The ledger of the switched kalyx 0.2 (koine/0.3/A05/T02 D3): its export's commit and events, a task's seq, and one
// diagnostic of each kind the ledger group of /quality shows (the reconciler's stands in for koine/0.3/A05/T01's).
const LEDGER_SHA = sha('ledger-1');
kalyxVersion.ledger = { sha: LEDGER_SHA, dir: 'snapshot/kalyx-0.2', page: 'snapshot/kalyx-0.2/status.md' };
const mixed = entities.find(e => e.id === 'kalyx/0.2/F03/T01') as Task | undefined;
if (mixed) mixed.ledger = { seq: 40, start: 'effective' };
const ledgerSrc = (line: number): SourceRef => ({ repo: BUILD, path: 'events/2026-11-11.jsonl', sha: LEDGER_SHA, line });

const core: Core = {
  schema: 1, generatedAt: '2026-11-11T20:30:00-08:00', repos, entities, edges, ids,
  ledger: { ref: 'origin/ledger', sha: LEDGER_SHA, seq: 42, files: [{ file: 'events/2026-11-11.jsonl', first: 1, last: 42 }], switched: [{ project: 'kalyx', stage: '0.2', dir: 'snapshot/kalyx-0.2' }] },
  ledgerReview: { main: HEAD, ledger: sha('ledger-0'), seq: 40, exportedAt: '2026-11-11T18:05:00-08:00' },
  diagnostics: [
    { level: 'info', code: 'ledger-reconcile-mismatch', message: 'kalyx/0.2/F03/T01：自检重算的生效宣称与投影不符（示例；真实的由 koine/0.3/A05/T01 的定时复核经推送程序写进数据包）' },
    { level: 'info', code: 'ledger-claim-rejected', message: `台账#42: the checked claim of kalyx/0.2/F03/T01 (D1) in ${REC_BATCH} was rejected: 记录只勾了 D2`, src: ledgerSrc(42) },
    { level: 'warning', code: 'table-header-drift', message: '状态页「发现登记」缺少「来源」列（按旧表头解析）', src: at(STATUS_KREPI, lineOf(STATUS_KREPI, '| 编号 | 日期 |')) },
    { level: 'info', code: 'fixture-bundle', message: '这是 scripts/write-fixture-bundle.ts 生成的示例数据；运行 npm run sync 生成真实数据。' },
  ],
};
const timeline: Timeline = { commits, events, burnup };

// Where the marked values come from (Core.origins): kalyx 0.2 reads as the switched project, krepi 0.1 from its status page.
const old = new OldReading([{ project: 'kalyx', stage: '0.2', state: '台账' }]);
const worded = old.permit({ kind: 'page', file: STATUS_KREPI, project: 'krepi', stage: '0.1' })!;
worded.count('parseNext');
const marks = new OriginMarks();
// every value that needs a mark has the default of its field first, then those the pages here show otherwise
for (const e of entities) {
  for (const f of varying(e.kind)) {
    const origin = defaults(e.kind)[f];
    if (origin === 'old') marks.old(worded, e.id, f);
    else marks.set(e.id, origin, f);
  }
}
for (const e of entities) {
  if (e.kind === 'project') marks.set(e.id, 'column', 'currentVersion');
  else if (e.kind === 'task' && e.project === 'kalyx') marks.set(e.id, 'ledger', 'work', 'active', 'wait');
  else if (e.kind === 'task') {
    marks.set(e.id, 'column', 'work');
    marks.old(worded, e.id, 'active', 'wait');
  } else if (e.kind === 'finding') marks.set(e.id, 'column', 'state', 'ownerTasks', 'assignees');
  else if (e.kind === 'owner-decision') {
    marks.set(e.id, 'column', 'state');
    marks.old(worded, e.id, 'tasks', 'decidedBy', 'answeredBy');
  }
}
for (const e of edges) if (e.kind === 'concludes') marks.edge(e, 'field');
const marked = marks.origins(core, old);
if (marked.diagnostics.length > 0) throw new Error(marked.diagnostics.map(d => d.message).join('\n'));
core.origins = marked.origins;

const files: [string, unknown][] = [
  ['core.json', core],
  ['timeline.json', timeline],
  ['backlinks.json', backlinks],
  ['search.json', searchShards.manifest],
  [BOARD_FILE, boardFile(core)],
  [`docs/${SHARD}.json`, shard],
  ...searchShards.manifest.shards.map((s, i) => [s.file, searchShards.docs[i]] as [string, unknown]),
];
mkdirSync(join(out, 'docs'), { recursive: true });
const manifest: { file: string; bytes: number; sha256: string }[] = [];
for (const [file, value] of files) {
  const text = JSON.stringify(value);
  writeFileSync(join(out, file), text);
  manifest.push({ file, bytes: Buffer.byteLength(text), sha256: sha256(text) });
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify({ schema: 1, fixture: true, files: manifest }, null, 2));
console.log(`write-fixture-bundle: wrote ${entities.length} entities, ${edges.length} edges, ${events.length} events to ${out}`);

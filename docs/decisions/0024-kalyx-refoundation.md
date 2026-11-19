---
kind: adr
date: 2026-11-06
status: accepted
projects: [kalyx, cas, krepi]
relations:
  - {type: revises, adr: ADR-0017, part: "决策 3 中 CAS 迁入 kalyx 的安排"}
  - {type: revises, adr: ADR-0018, part: "决策 8 中 OD-K09 的选项与“kalyx 公开后，CAS 迁入会以 MIT 公开其完整历史”一句；决策 11 记录的“对 DR40 的偏离”"}
  - {type: revises, adr: ADR-0019, part: "决策 1 的拆仓触发第 5 条"}
  - {type: applies, adr: ADR-0010}
  - {type: applies, adr: ADR-0011}
  - {type: applies, adr: ADR-0012, part: "决策 4"}
  - {type: applies, adr: ADR-0014}
  - {type: supplements, adr: ADR-0016}
  - {type: overlaps, adr: ADR-0023}
  - {type: applies, adr: ADR-0023, part: "决策 8"}
concludes: [OD-K06, OD-K09, OD-K10]
---

# ADR-0024：CAS 在 kalyx 从地基重建

- 日期：2026-11-06（America/Los_Angeles）；负责人的决定作于 2026-11-05 至 11-06。
- 编号：暂定 0024。0023 已是 krepi 的 [ADR-0023](0023-krepi-proof-gate.md)；合并时再与 krepi 核对一次编号。
- 状态：已采纳，“默认”一节可在 PR 审阅时逐条否决（决定 7）。编号、版本索引、等级表、护栏子集与搬运分类详表以 [kalyx 项目总则](../../plans/kalyx.md) 为准；0.1 的里程碑、任务与推进队列以 [kalyx 0.1 计划](../../plans/kalyx-0.1.md) 为准；0.2–1.0 的条目以 [kalyx 目标全集](../../plans/kalyx-target-scope.md) 为准；执行状态、发现登记与待负责人决定以 [kalyx 0.1 状态](../../progress/projects/kalyx-0.1.md) 为准；cas/… 编号的去向以 [CAS 迁移表](../../archive/plans/cas-id-migration.md) 为准。过程见 [立项记录](../../progress/history/kalyx/2026-11-06-refoundation.md)。
- 后续变更：2026-11-08 [ADR-0028](0028-kalyx-0.2-instantiation.md) 对决策 13 登记的 OD-C01 作出结论，修订决策 13 第 3 小点的读法与决策 8 的分类，决策 13 第 1 小点中的分片门在 0.2 记 OPEN、承接 0.3，见 ADR-0028 的关系一节；原文保留决策历史，正文不改。
- 依据：负责人审阅 CAS 全面复核（下称复核）后，在复核比较的做法之外选择做法 D：只搬地基，功能在新地基上重建；随后答复设计摘要、12 项问题与按地基和功能域重排的版本结构，共 21 项决定；krepi 会话审阅随附变更草案、答复四项询问之后，又作决定 22–24。下文“决定 n”指其第 n 项。材料在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-cas/handoff/2026-11-05-kalyx-refoundation/`（不入库）：
  - `CAS-review-2026-11-05.md`：复核，基线 casxi-cas `e7ffc72`、casxi-build `5fe751c`；“Qn”指其第 12 节的待负责人决定事项；
  - `owner-decisions.md`：决定 1–24；
  - `design-full.json`：设计终稿，下称“设计”；“草案决策 n”指其 `final.adr_decisions` 第 n 项；
  - `impl-reconcile-full.json`：实现剖析的逐条对照，`final.adjustments` 中涉及 0.1 的增项经决定 8、9 批准；
  - `peer-replies.md`：krepi 会话与检查加速会话的答复；
  - X6 核查：`/Volumes/Repository/projects/calculator/artifacts/casxi-cas/scratch/x6-consumers/result.json`。
- 关系：
  - 修订 [ADR-0017](0017-krepi-refoundation.md) 决策 3 中 CAS 迁入 kalyx 的安排（决策 14）；kosmo 与 kalyx 的建立和命名不变。
  - 修订 [ADR-0018](0018-krepi-0.1-plan-change.md) 决策 8 中 OD-K09 的选项与“kalyx 公开后，CAS 迁入会以 MIT 公开其完整历史”一句；决策 11 记录的“对 DR40 的偏离”随 DR40 改写不再是偏离。
  - 修订 [ADR-0019](0019-krepi-layout-tiers-checkpoints.md) 决策 1 的拆仓触发第 5 条。
  - 对 kalyx 重新确定 [ADR-0010](0010-cas-foundations-and-formal-verification.md)、[ADR-0011](0011-cas-documentation-and-testing-conventions.md) 与 [ADR-0012](0012-cas-domain-documents.md) 决策 4 的适用；[ADR-0014](0014-cas-proof-gate-result-reuse.md) 的复用只适用于冻结前的 casxi-cas。
  - 补充 [ADR-0016](0016-system-task-scoping.md)：TS-01–TS-19 适用于 kalyx 的全部任务。
  - 与 ADR-0023 交叠：决策 13 的措辞以 ADR-0023 为准；本 ADR 后合并，按 ADR-0023 决策 8 核对交叠处的措辞（决策 20）。
  - 上列 ADR 的正文不改，只改链接目标。
- 基线：casxi-build main@`a2887f5`；casxi-cas@`f2d2fba`（冻结点）；kalyx main@`28b6f50`。
- 公开性：本 ADR 在私有的 casxi-build 中，所以直接写 casxi-cas。写进 kalyx、krepi、kosmo 时改用中性说法，来源写作 `cas-project@<完整 SHA>`（[krepi 交付计划](../../plans/krepi.md#项目边界) 的“文档语言与角度”一条）。

## 背景

复核核查了 cas/0.5 的计划，以及 casxi-cas 的代码、验证资产与约束：

1. **规模与状态。** cas/0.5 有 23 个里程碑、141 个任务行：81 个 COMPLETE，13 个 IN PROGRESS，47 个未开工。`src` 共 170,610 行，其中生产代码 104,464 行。
2. **改造税。** ADR-0010 要求把 X1–X8 插到既有功能之下并保持行为不变。已完成的 81 个任务中至少 19 个以迁移或保持现有代码为主要成果，剩余任务中仍有一部分只为改造而存在。
3. **地基的结构问题。** 重写引擎 15,258 行在生产构建中是死代码；规范化有三套并行实现；`Value` 有 104 个变体，是全库的耦合中心；代数表示层是后来加在 $\mathbb{Q}$ 结构之下的，多元环的系数只有 $\mathbb{Q}$ 一种。
4. **证据带不走。** 128 个证明文件中 107 个经导入链依赖生成命名空间；按函数计的证明覆盖约 11%；krepi 已规定旧树的结果不作为新库的证据。
5. **历史迁不过去。** 756 个提交树全部命中公开推送前的检索模式，ADR-0017 决策 3 的“随完整历史迁入”在现行公开规则下做不到。
6. **计划没有 TS 护栏。** 任务行只有 4 列，没有 D 判据、“不含”列与预算。
7. **反对从零开始的证据同样成立。** Spec 的 77,021 行 Lean 是按需求写的规格；context-budget、function-registry、result-states、素域与 binary64 等已证模块写法合格，可以带着规格移植。

复核比较了 A′、B′、C 等做法，推荐负责人先定地基质量的权重再选路线。负责人选择做法 D（决定 1–4），冻结 casxi-cas；对设计只采纳 0.1 与地基部分（决定 5–7）；批准 0.1 增项（决定 8、9）；之后要求不用“对等”“交错”的概念、不做时间估算，按地基与功能域重排 0.1 之后的版本（决定 10–21）。krepi 的 ADR-0023 已于 2026-11-05 合并（PR #185），其中 DR40、OD-K10、触发检查第 8 行与拆仓触发第 5 条留给本 ADR 改写。

## 决策

1. **冻结 casxi-cas（决定 4；草案决策 1）。**
   - `erthoaers/casxi-cas` 冻结在 PR #78 的合并提交 `f2d2fba26cbf09474e6df8e59650014ae58dec78`。本 ADR 合并后在该提交打注释标签 `legacy/2026-11-05`，并以 1 个 PR 在 README.md 与 AGENTS.md 顶部加冻结说明；此后不再接受改动，保持私有。`xtask/src/formal` 以同一提交为准冻结，作 krepi 证明门的参考与照抄来源（ADR-0023）。
   - cas 的计划与状态页移入归档：`plans/cas.md`、`cas-0.5.md`、`cas-target-scope.md`、`cas-versions.md` 移到 `plans/archive/`，`progress/projects/cas.md`、`cas-0.5.md` 移到 `progress/archive/`；引用它们的链接改写。归档页不再新增或修改任务定义。
   - F04–F06 与检查加速两个会话停止新开工，在途工作以 SHA 登记，已有证据收口后停下。
2. **新仓库的使用（决定 1–3；草案决策 2）。**
   - CAS 在 `casxi-lab/kalyx` 从地基重建，不迁入 casxi-cas 的代码树与 git 历史。地基是 X1–X8 横切工程与接口清理，加上底层概念：表达式与项核心、解析器、上下文与预算、错误与结果状态。功能全部在新地基上重建。
   - kalyx 的 AGENTS.md、README.md、CONTRIBUTING.md 中“迁入前不接受库代码”“随完整历史迁入”等句，以及 README 中描述冻结树能力的段落，由 `kalyx/0.1/F00/T00` 改写为库的规则。本 ADR 合并之前不开库代码 PR。
   - 第一批库代码以 PR 进入 main，在 `krepi/0.1/F00/T02` 建的 xtask 工作区上扩展；required 检查 `cargo xtask check` 的作业名不变，规则集 26662736 不改（peer-replies (b)）。
3. **项目键、命名与编号（决定 6；草案决策 3）。**
   - 项目键 `kalyx`，显示名 `casξ · kalyx`。crate 与二进制都叫 `kalyx`，环境变量前缀 `KALYX_*`，0.2 起的 Lean 命名空间 `Kalyx`。
   - 编号按版本（即 krepi 所说的阶段）：里程碑 `kalyx/<版本>/<主线><序号>`，主线 F 为功能、V 为形式化验证、P 为性能；任务 `kalyx/<版本>/<主线><序号>/T<序号>`。依赖只指向同版本或更早版本；未完成的工作在下一版本另建里程碑；编号不复用。
   - 文件：项目总则 `plans/kalyx.md`，只写与 `plans/krepi.md` 的差异；版本计划 `plans/kalyx-<版本>.md`；状态页 `progress/projects/kalyx-<版本>.md`；目标全集 `plans/kalyx-target-scope.md`，不分配编号；历史 `progress/history/kalyx/`。发现登记从 CD-01 起编号，待负责人决定从 OD-C01 起编号。
   - cas/… 编号冻结，只用于引用历史，去向写在 CAS 迁移表新一节，不另建 kalyx 编号对照。kalyx 的版本从 0.1 起算；casxi-cas 的版本序列止于 v0.4.0，`cas-versions.md` 归档前注明。
4. **版本结构（决定 11–13、19、21、24；取代草案决策 4）。**

   | 版本 | 主题 | 内容 |
   | --- | --- | --- |
   | 0.1 | 底层概念与 R02 切片 | 12 个任务，加已批准的 0.1 增项（决策 5）；标签 `v0.1.0` 即 R02 锁定 |
   | 0.2 | 地基一：系数域、函数注册表与项核心扩展 | 冻结树向量全量导出（队首）；X1（ $\mathbb{Q}[x]$ 以外： $\mathbb F_p$、 $\mathbb{Z}$、 $\mathbb{Q}(a)$、多元环、单项式序与块消元序、同态与受检部分映射、消元骨架、性质测试；判零是 trait 的必备部分）；X2（一次定下全部槽，11 个函数）；项核心扩展（函数调用节点、假设系统、规范形 A2 规格）；共享结果类型中的 Completeness 与 Evidence；形式化接入与 A3 采用（OD-C01 须在 0.2 实例化之前决定）。地基用户面：A0（近似求值除外）、F0（复代数数不按双实数存储）、F2 的 $\mathbb{Q}$ 上基础部分（多元 GCD 不经完全分解）、D3 的 RealSet 与单变量有理不等式、C4 的 Taylor/Laurent、C7 的函数表达式求导；P0 显示规则 |
   | 0.3 | 地基二：数值内核、集合值、值编码与会话 | X3（内核、求值框架、单一精度驱动）与 Guarantee；数值求值入口（precision、ball、round、approx）与 A0 的 approx；X5 集合值与受控迭代（ $O(N^2)$ 存储核算按新算法重写）、X5 值模型；X6 标量（决策 16）；X7 值编码与摘要；M5 随机流核心；会话面：O-ENV、O-CLI、O-REPL、O-PRG、O1、P3，以及 O5 的依赖提取（决策 19）。0.2 的值种类在本版补 X5 登记与 X7 编码 |
   | 0.4 | 代数与数论 | 首个里程碑交付 X1-EXT（ $K(t)$、任意精度素域与扩域、 $\mathbb{Z}$ 与 $K[x]$ 上矩阵、微分域塔、无分式骨架、多元映射）与 X8（按资源画像准入）；然后是 F 全域、G0a–G0c、B1、B4、B9、B8 前两层、D2、D4、P7 格式与独立检查器及代数证据源（分解重组、实根隔离、Groebner、素性） |
   | 0.5 | 函数、化简、分析与方程 | 首个里程碑交付 X3-EVAL（四类求值器与超几何）与 X4；然后是 A1–A11（每个函数六项内容整体交付）、B2、B3、B5–B7、B8 其余部分、B10、C 全域（C1 含决定 6 限定范围）、D1、D3 限定部分、D5、D6、G0d、G1–G4、G7、E 全域、H 的符号部分、P7 的求和递推证据源 |
   | 0.6 | 数值计算 | 首个里程碑交付 X6-MAT（决策 16）；然后是 I、J、K、M 全域（M5 的用户层），G5、G6、G8，P6；H3 的数值求值由 I2 接管 |
   | 0.7 | 应用内核与用户语言 | L、N、Q 全域（只做数学内核）；O2、O3、O4、O5 的纯性检查（决策 19）、O8；P1、P2 |
   | 1.0 | 工作流、集成与定版 | 首个里程碑交付 X7-SNAP；然后是 O6、O7、P4、P8、P5 的语义规则、B11；公开 API、命令名、编码与协议版本冻结；兼容契约开始承诺 |
   | 1.0 之后 | 按使用加深 | 归档目标全集决定 6：C1 代数情形、D3 完整 CAD 与量词消去、E3 Kovacic 的加深；决定 1：E 域推导步骤；决定 13：P5 绑定实现与引擎（决策 19） |

   - 表中“决定 1、6、13”指 [归档的 CAS 目标全集](../../archive/plans/archive/cas-target-scope.md) 的决定，域与子功能代码也以该页为准。
   - 0.2–1.0 只写进目标全集，不分配里程碑与任务编号，实例化时按 TS 格式写成版本计划（决策 18）。
   - 每个版本的门：登记在本版的组件在登记等级上关闭（决策 6），冻结向量的差异按决策 17 接受，门满足后打标签（决策 18）。各版的门逐条写在目标全集。
5. **0.1（决定 8、9；草案决策 5）。**
   - 3 个里程碑、12 个任务，编号固定：
     - `kalyx/0.1/F00` 工程基座与 R02 向量，2 行；
     - `kalyx/0.1/F01` 底层概念，6 行：接口约定与地基核心设计（决策）、错误与结果状态、上下文与预算、精确数与 $\mathbb{Q}$、项核心与规范形、解析器；
     - `kalyx/0.1/F02` R02 切片，4 行： $\mathbb{Q}[x]$、展开与求导、命令入口与库根、最小 CLI、重放与资源测试。
   - 预算列只写规模（S 为 1 个 PR，M 不超过 4 个，L 不超过 8 个）、PR 上限与超限处置（TS-03、TS-07），不写时限。决策任务交付附候选表的负责人 ADR（每项 ≤3 个候选），不另写比较提案。
   - 只计未完成任务的链深为 11，上限 12。推进队列是唯一的排序来源，活动位是自上而下前 3 个可执行条目。
   - 0.1 不设 V 里程碑，不设预留行：地基缺陷登记为发现，按触发新建 S 级行。
   - 已批准的 0.1 增项写进相应任务行，负例写在行内：
     - 接口约定由 11 条增到 15 条，新增“不 panic”“请求输入与进度”“规范表示与相等”“深度”，“显示不是序列化”扩写为“有界输出”；
     - 请求预留 `settings` 与 `settings_version`；两类结构化限额标识，`Error::new` 不能构造 `Cancelled`、`DeadlineExceeded` 与 `ResourceLimit`；截止之后超出工作量的上界写进契约；Outcome→Job 终态映射表随命令入口契约草案由 krepi 会话会签；
     - 不 panic 与 lint：clippy 拒绝显式 panic，`forbid(unsafe_code)`，浮点算术 lint，release 打开 overflow-checks，另以固定种子的随机请求检验；依赖由前缀黑名单改为包名放行表；
     - 负指数：规范化不缩小以负指数出现的底的集合；`.5`、`1.`、`1e-3` 在 0.1 返回 Syntax（决定 9）。
6. **验证分级（决定 12；草案决策 6，三处修改）。**
   - 采用 ADR-0019 决策 2 的 A0–A4，按组件的角色定级；等级写在 kalyx `docs/architecture.md` 的组件表和标签说明里。功能一律 A0–A1，不以任何证明为前提；0.1 全部为 A0/A1。
   - 地基：
     - A3 只给已有证明、代码基本不变的纯核心，是关闭之后的升级：context-budget、result-states 核心、function-registry、prime-field、monomial-orders、collection tree/text、series summer；binary64-eft、binary64-interval、binary64-double-double、binary64-positive-normalization 四个标量目标随 X6 标量在 0.3，binary64-entries 随 X6-MAT 在 0.6（决策 16）；
     - A2：项核心规范形、X1 新接口与 $\mathbb{Q}[x]$、X3 包含性、X4、X5 值模型、X7、X8 的 CRT 与有理重建。univariate-arithmetic 不再拆成 A3 目标： $\mathbb{Q}[x]$ 在 0.1 新写，属 A2；
     - A1：解析器、命令入口、求值框架、X6 矩阵与 X8 其余部分。
   - A2 只在接上 krepi 的 `formal guard`（陈述哈希与 `spec` 标签）之后登记，之前的 Lean 草稿按 A1 计。
   - OPEN 写明承接者，承接版本不晚于下一版本；“krepi 工具未就位”是推迟 A3 的唯一理由。
7. **护栏与精简规则（决定 10、19；草案决策 7，删去按有效日计的规则）。**
   - TS-01–TS-19 适用于 kalyx 的全部任务，修改 [任务边界规则](../governance/task-scoping.md) 首段。
   - [krepi 护栏](../../plans/krepi.md#护栏) 中适用于 kalyx 的是：第 1、2 条；第 3 条，需求编号包括 CTX-R 等组件需求、IF 与 R 阶段；第 4 条，只认托管 CI 的收据，kalyx 没有 HIL；第 6、8、10 条；第 9 条，链深上限 12。第 11 条改写为：“搬运的组件可以先搬实现、后出规格，规格行是精化行的验收依赖；新写的 A2 组件仍是规格行先于实现行。”第 12、13 条自首个 A3 目标登记起生效；第 5、7 条不适用。
   - “不含”列另认第五类去处：跨项目任务（krepi/…）。
   - 另加：版本实例化后，PR 数超出实例化预算的 1.5 倍即做计划变更，任务内仍按 TS-03 与 TS-07 处理；规格每版行数上限为估计的 2.5 倍，超过 1.5 倍即拆版；生产代码超过约 3,000 行的 PR 先拆分；评审分三级设轮数上限（“默认”第 4 项）；状态行第 4 列 ≤300 字符，批次记录 ≤8 KB，开工记录 ≤3 KB；每个组件只写一份 contract.md，需求编号可以进入 kalyx。
8. **地基搬运分类（草案决策 8，加一条）。** 冻结树按地基与功能分类，详表写入 kalyx 项目总则。
   - 搬运（代码连同测试按 kalyx 的约定改写后搬入）：`error.rs`；context 与 reservation，以及两个确定性探针；`number.rs`；`algebra/integer.rs` 中的整数核（gcd、lcm、extended_gcd、modular_inverse、modular_power、crt）；X2 `registry.rs`；X3 数值内核（interval、elementary、summer、result、hypergeometric）；X5 集合与受控迭代；X6 binary64 标量，矩阵分批按需搬；`factorization/finite.rs` 的素域运算；field_properties 性质测试工具与各域适配器，按新接口改写；test_support。
   - 重新设计（保留需求、规则与向量，代码新写）：接口约定、命令入口与库根、项核心与规范形（含假设系统）、解析器、X1 系数域、X3 求值框架、X4 重写引擎、X5 值模型。
   - 新建：工程基座与答案向量、形式化工程接入、X7 稳定编码、X8 快速算术。
   - 退役：全部 `*migration*.rs`、domain_probe、virtual_output 与 virtual_validation、`heads.rs`、`*trial_tests.rs`、`legacy.json`，xtask 的 `check.rs`、`docs.rs`、`domains.rs`，以及 formal 的 `cache/`、toolchain、process、workers、json、sha256。
   - 未列出的区域在第一次取用时分类。每次搬运在同一 PR 的 PORTING.md 中写一行，来源写作 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:<路径>`。
   - 搬运即清偏差：旧 contract 中每条 Current deviation，要么修正并配负例，要么登记为发现并写明承接者，不原样带入；PORTING.md 的改动类别加“修正偏差”一个取值（impl-reconcile 流程规则第 1 条）。
9. **旧树作参考与答案向量神谕（决定 3；草案决策 9）。**
   - 功能代码不搬：代数算法、符号微积分、线性代数、方程、非线性、ODE、编程环境、命令层、CLI 与 REPL。只能逐个算法参照，不整模块搬入。
   - 答案向量从冻结树导出：0.1 只机械转换 `fixtures/workloads.tsv` 与 `profiles.tsv` 的 58 条，不运行旧代码；0.2 队首经 heavy.sh 在 `f2d2fba` 上一次导出全量：402 个 CLI 用例、968 个集成测试、12,573 项库观察、终端会话与 `root_calls.tsv`。
   - 只比答案（按规范形结构相等）、结果状态与错误种类；显示文本与工作量不作契约（Q20）。涉及限额的向量写明显式限额；映射不了的条目登记为发现。
   - 旧树的测试、证明、变异结论与完整检查收据都不是 kalyx 的证据；搬运的模块在 kalyx 重新测试，需要证明的重新证明。冻结树的 5 个已知缺陷写成负例，不带过去。
10. **R02 建在新地基上，R03 锁定 `v0.3.0`（决定 2、22；草案决策 10，删去内部目标）。**
    - 不设过渡 crate。`kalyx/0.1/F02` 交付 R02 切片；门满足后，在 main 上 CI 通过的合并提交打注释标签 `v0.1.0`，由本 ADR 授权。
    - `krepi/0.1/F04/T07` D1 以 submodule 锁定该标签所指的 SHA，R02 清单为 `vectors/r02.tsv @ <SHA>，58 条`。标签不回改，换提交时由 kalyx 另给新标签。
    - 锁定提交的契约：公开的命令入口接受截止时间与取消；输出只经库的序列化函数产生；只走精确计算；重复 100 次后回到基线；时钟可注入；不用线程、哈希容器、`SystemTime`、`thread_local`、`catch_unwind` 与 libm 超越函数；std 接口限于 `krepi/0.1/F05/T01` D1 的放行表。
    - R03 锁定（决定 22）：`krepi/0.1/F06/T01` 不沿用 `v0.1.0`，改锁 kalyx `v0.3.0` 所指的提交，按其 D1 重做 `krepi/0.1/F04/T07` D1 的测量；D4 的 std 基线与 D5 的 FMADD、FSQRT 反汇编都在 `v0.3.0` 上执行。
    - `v0.3.0` 的锁定契约同 `v0.1.0` 的锁定契约，其中两项放宽：只走精确计算一项限于 R02 算例的路径；std 接口一项改为限于 `krepi/0.1/F05/T01` D1 的放行表，加上 X6 标量用到的 `f64::mul_add` 与 `f64::sqrt`（由 `krepi/0.1/F06/T01` D4 对照 `krepi/0.1/F05/T00` 的 SDK 核对）。另加：X6 标量的可重现路径不调用 libm，也不用库 fma（IF-21 第 6 项）。由 0.3 的门核对（[目标全集](../../plans/kalyx-target-scope.md)）。
    - R02 锁定不要求任何证明（[krepi 目标全集](../../plans/krepi-target-scope.md) 依赖表的“CAS 数学正确性”一行）。
    - 止损：有效日累计到 31，或到 2026-12-31 仍未打 `v0.1.0`，就停下，由负责人在缩小标签与 krepi 顺延之间选择。
    - krepi 到达预警：按 [krepi 推进队列](../../plans/krepi-0.1.md#推进队列) 核对，`krepi/0.1/F04/T00`（第 56 位）开工即预警，`krepi/0.1/F05/T00`（第 70 位）开工即硬提醒；`krepi/0.1/F04/T07` 在第 73 位，`krepi/0.1/F06/T01` 在第 78 位。
11. **取消的工作与编号去向（决定 7；草案决策 11）。**
    - cas/0.5 共 141 个任务行：81 个 COMPLETE 原样保留（TS-05），47 个未开工行 CANCELLED。
    - 13 个 IN PROGRESS 中，`cas/0.5/V00/T06` 以 CANCELLED 结案，原因是被 kalyx 重建取代，#72、#76、#78 的已交付部分作日后复用设计的输入；其余 12 个，状态页已写明判据全部勾选、证据齐全的以现有证据结案，否则 CANCELLED 并以 SHA 登记为输入。
    - F04–F06 的分支与工作树只按 SHA 登记，不合并。去向表写在 CAS 迁移表新一节，每个 cas/0.5 里程碑对应 kalyx 的版本或目标全集条目。
    - formal-cache 停止发布，影子期结束；ADR-0014 的复用只适用于冻结前的 casxi-cas。项目组 AGENTS.md 中 `CASXI_CAS_FORMAL_CACHE` 一段由负责人或维护者退役，本 PR 不改。
12. **公开、MIT 与历史（决定 7；草案决策 12）。**
    - 搬入 kalyx 的地基代码、规格与文档以 MIT 公开，版权行 `Copyright (c) 2026 The casξ Authors`，沿用 kalyx 现有的 LICENSE 与 AUTHORS（Q14）；第三方代码保留原许可。
    - kalyx 从干净提交开始，不带 casxi-cas 的 756 个提交、标签与 refs/original；追溯只写 `cas-project@<完整 SHA>:<路径>`，不写私有仓库的名称或链接。夹具与终端会话文件头中指向 python-tools-v0.4 的出处要改写，并注明生成器不公开（Q32）。
    - 每次向 casxi-lab 推送前，逐个提交做 0 命中检索，检索模式只写在 casxi-build（krepi 交付计划“文档语言与角度”一条）；推送用 noreply 身份。casxi-cas 保持私有，不公开。
13. **形式化工具经 krepi 取用（决定 7；草案决策 13，措辞按 ADR-0023）。**
    - krepi 的证明门按需求清单在 krepi 中渐进实现，CAS 项目的代码只作参考与照抄来源（ADR-0023 决策 1）。kalyx 不另搬工具：Lean、Aeneas 与 Charon 的版本、镜像、校验阶梯、`formal guard` 与分片门都取自 krepi（`krepi/0.1/V00/T00`、`krepi/0.1/V00/T05`），0.2 用 krepi 的工具接上 Lean 工程与分片门；0.1 不用形式化工具。
    - 取用方式登记为 **OD-C01**，候选为复制并附移植记录、git 依赖、拆出共享工具仓，须在 kalyx 0.2 实例化之前决定，届时一并定 krepi 覆盖棘轮的取用范围与 `used_by` 的去留。ADR-0023 与 krepi 交付计划“形式化工具”一条写的“方式待 OD-C01”以本条为落点。krepi 现有任务没有交付可供其他仓库取用的工具，需要时由 krepi 的计划变更登记。
    - 另记 ADR-0023 第 5 节风险 10：kalyx 0.2 的 A3 目标（如 context-budget 的计费定律）需要 krepi 的前提检查（`krepi/0.1/V00/T11`，队列第 53 位）与库模型差分（num-bigint）。kalyx 的需要先于 krepi 的消费者出现时，经 OD-C01 的计划变更提前，不让 krepi 先为 kalyx 做。
    - 证据只取托管 runner 上的 fresh 运行；接上之前，本机经 heavy.sh 的结果只记“本机核对”（Q26 不重开）。kalyx 不开结果库，也不复用结论。
14. **ADR-0017 决策 3 与 krepi 待决定事项的去向（决定 7；草案决策 14）。**
    - ADR-0017 决策 3 中“CAS 代码与完整 git 历史在 cas/0.5 关闭时整体迁入 kalyx，迁入后 casxi-cas 冻结”，改为：casxi-cas 于 2026-11-05 冻结在 `f2d2fba`，CAS 在 kalyx 从地基重建，不迁历史。
    - OD-K06 结案：不迁移，按本 ADR 重建。
    - OD-K09 结案，取 (b)：锁定的 CAS 源码是 kalyx 的公开 MIT 提交。ADR-0018 决策 8 中 OD-K09 的选项与“kalyx 公开后，CAS 迁入会以 MIT 公开其完整历史”一句随之失效。
    - OD-K10 随冻结结案：casxi-cas 不再升级。DR40 的期望结果改为“kalyx 用 krepi 的工具与资格用例，不另做两边对照”，ADR-0018 决策 11 的偏离随之不再存在；[触发检查](../governance/proof-development.md#触发检查) 第 8 行不再触发。
    - ADR-0019 决策 1 拆仓触发第 5 条改为“OD-C01 决定拆出共享形式化工具仓时”，OD-K11 相应改写。
    - ADR-0012 决策 4 对 kalyx 改为：组件的需求与契约以 kalyx 的 contract.md 为唯一来源，冻结树的四份组件文档只作输入。
    - ADR-0010 对 kalyx 由本 ADR 重新确定：决策 1、2 被本 ADR 的版本与分级取代；决策 3（可信边界，Q25）、决策 4（性能节奏暂停，是否恢复见决策 18）、决策 5（功能与形式化分开记录）沿用。
    - ADR-0011 对 kalyx 沿用 Rust 测试框架、不用外部参考系统；功能文档在交付时写一次，元数据只留最小部分。
15. **地基分配规则（决定 11）。**
    - 共用地基在 0.2、0.3 两个地基版本关闭；专用地基作为消费它的版本的首个里程碑：X1-EXT、X8 在 0.4，X3-EVAL、X4 在 0.5，X6-MAT 在 0.6，X7-SNAP 在 1.0。0.2、0.3 同时交付地基用户面与会话面，使每项地基在关闭的版本里就有调用者。
    - kalyx `docs/architecture.md` 的组件表加“首个生产调用者”一列，写 kalyx 的版本或里程碑、krepi 的任务或目标全集条目。当前视界内没有消费者的部分不提前交付；地基模块以公开 API 加契约测试入库。例外须登记，X2 一次定下全部槽是第一项。
16. **X6 与 G0d（决定 12、16、22）。**
    - X6 拆开：标量（无误差变换、向外舍入区间、双双精度、可重现基本函数、有理与 binary64 互转）在 0.3，与 X5 值模型、X7 编码、四个标量 A3 目标同批，只有库 API，逐位夹具交 krepi；首个生产调用者是锁定 `v0.3.0` 的 `krepi/0.1/F06/T01`（决策 10）；X6-MAT 在 0.6 开头，元素层、LU、QR、Cholesky、solve 与后验验证桥先行，Schur、SVD、特征与矩阵函数按需。
    - 理由见 X6 核查：krepi R04 要用 IF-21 第 8 项的逐位夹具，krepi 会话答复 R04 的 CAS 取 kalyx 的固定提交，最早在 krepi 0.2「R04 交互闭环」实例化时需要夹具，并建议标量留在 0.3；X5 值模型与 X7 编码依赖标量；四个标量 A3 目标可与 0.3 的地基同批。原定的回退条件（标量移到 0.6）随决定 22 删去。
    - G0d 沿用精确内核加 X3 球，登记 CAP-02 的中等规模数值谱；0.6 提供同名的 binary64 Estimated 入口，两者并存。
17. **向量、差异与旧命令（决定 10、14、15）。**
    - 全量向量在 0.2 队首导出一次（决策 9），之后只作各版本、各域的差分神谕，不设对等门。
    - 版本门登记差异，按类别批量接受；答案改变的逐项确认；每版至多两轮。
    - 四处结构性低效在首次出现的版本按新算法重写：F0 复代数数的存储与 F2 多元 GCD 在 0.2，X5 存储核算在 0.3，重复求导在 0.6。
    - 旧命令名在分派表中原样保留、按名重放；`simplify` 保持规范化语义，通用化简 B7 用新命令名。
18. **标签与滚动实例化（决定 19）。**
    - 每个版本过门时打注释标签（`v0.2.0` … `v1.0.0`）。`v0.1.0` 由本 ADR 授权（决策 10），以后的标签由负责人逐个批准（“默认”第 4 项）。打标签的提交上 `Cargo.toml` 与 `kalyx --version` 都等于标签，标签后的第一个合并切到下一版本的 `-dev.1`（impl-reconcile 流程规则第 3 条）。
    - 上一版过门后才实例化下一版；实例化时按 TS-03 写定规模与 PR 上限，PR 数超出实例化预算的 1.5 倍即做计划变更。是否恢复性能节奏在 0.4 实例化时决定。
19. **组件边界（决定 17、20、23、24；改写归档目标全集决定 3、4）。**
    - O5 只做 CAS 侧：依赖提取、纯性检查与纯计算缓存键；依赖图、事务与撤销归 krepi 文档服务，写进 [仓库地图](../governance/repositories.md)。
    - O5 拆开（决定 24）：依赖提取在 0.3，与 O-PRG 的自由名分析、P3 类型化值同版，纯计算缓存键已在 0.3 的 O-CLI；纯性检查依赖 O3 的纯性标注，仍在 0.7。
    - krepi 0.2「并行作业，Python 与 Lean 首样例」要求的具名可拆分作业类型与库内并行接口的嵌套额度，不由 kalyx 提供；O7 维持在 1.0，krepi 另找提供方（决定 23）。本条只写进 kalyx 的文档，krepi 计划不改。
    - P5：1.0 只交付不依赖引擎的语义规则与契约测试；绑定实现与引擎选定在 1.0 之后，归 System 侧与候选的 Python 应用仓库。
    - 归档目标全集决定 3、4 中的 casxi-cas 改为 kalyx：X6 的机器浮点路径与 N、Q 域的数学内核属于 kalyx，金融、绘图、几何应用只承担交互与渲染。
20. **krepi 随附变更（决定 7、18、22）。** 草案先发 krepi 会话审，随本 ADR 同一 PR 合入，登记在 [krepi 旧编号对照](../../plans/krepi-id-migration.md) 新一节“2026-11-06 随 kalyx 立项的随附变更”；按 TS-03 不计入任何任务的预算。
    - 结案与改写：OD-K06、OD-K09、OD-K10 按决策 14 结案；拆仓触发第 5 条与 OD-K11 按决策 14 改写；阶段门第 1 项与 F06 里程碑说明中的 CAS 来源改为锁定的 kalyx 提交（OD-K09 (b)）。
    - 任务行：`krepi/0.1/F06/T01` D1 改为“worker 经锁定的 kalyx 提交公开的命令入口执行每个算例；该入口接受截止时间与取消，语义以 kalyx 的契约为准；worker 在两次求值之间检查取消”（peer-replies (c)）；`krepi/0.1/F04/T07` D1 改为锁定 kalyx 的标签提交、删去 OD-K09 的停止规则；`krepi/0.1/F06/T01` D4 中的 `casxi-cas@bc5e9de` 基线改为锁定的 kalyx 提交上的清单；`krepi/0.1/F05/T01` D1 开工核对的对照对象由 casxi-cas 改为 kalyx。
    - KD-33（决定 22）：`krepi/0.1/F06/T01` D5（反汇编确认 `f64::mul_add`→FMADD、`f64::sqrt`→FSQRT）与 D4 基线中的这两项，在 `v0.1.0` 上没有 f64 路径可查。草案列了两个候选：(a) D5 改为核对“没有 f64 浮点符号与 libm 调用”，FMADD/FSQRT 检查移到 krepi 目标全集 0.2「R04 交互闭环」；(b) `krepi/0.1/F06/T01` 改锁 kalyx `v0.3.0`。krepi 会话推荐 (a)，负责人选 (b)。`krepi/0.1/F06/T01` 的交付物、D1、D4、D5 按 `v0.3.0` 改写：worker 加一个只为 D5 服务的显式入口，经 `v0.3.0` 的 binary64 标量库入口运行 kalyx 交付的 IF-21 第 8 项标量夹具，使可重现路径进入该入口所在的可执行文件；入口与夹具清单在开工记录冻结，该入口在镜像中实际运行 1 次，反汇编与符号检查只针对该入口所在的可执行文件；夹具在 QEMU 与 Pi 5 上的逐位运行与记录仍在「R04 交互闭环」。KD-33 在 krepi 状态页记为负责人已决定。
    - krepi 会话审阅草案，提出三处修改，全部采纳：`krepi/0.1/F04/T07` D1 与 `krepi/0.1/F06/T01` D1 各加一句，开工时 kalyx 尚无 `v0.1.0`（或 `v0.3.0`）标签，即在该判据停止（TS-07）并登记发现；KD-33 的建议归属改为负责人（随本 ADR 审阅）；`krepi/0.1/F05/T01` D1 写明 `krepi/0.1/F04/T07` 尚未锁定时用开工当日 kalyx main 的提交，所用提交写入开工记录。
    - 与 ADR-0023 的交叠：ADR-0023 已改的，即 krepi 交付计划的“工具来源”一条、目标全集 CAS 形式化工具一行的“作为参考与照抄来源”，只核对措辞，不重写；“形式化工具”一条补上 OD-C01 的登记处链接，措辞不变。由本 ADR 改写的：0.1 计划“关闭的需求”中 DR40 一项的末句（ADR-0023 写明随本 ADR 改写）；目标全集中 DR40 的定义与覆盖矩阵 DR40 行；CAS 形式化工具一行中两边对照与工具版本的其余文字；状态页的 OD-K10，含“决定前的处理”中的两边对照；[触发检查](../governance/proof-development.md#触发检查) 第 8 行；拆仓触发第 5 条；以及仍写 DR40 偏离、OD-K10 或两边对照的其余文字，即 0.1 计划“形式化验证里程碑”导言的末句、[内核形式化契约](../architecture/kernel-formal-verification.md)“工具版本”一段的后半、目标全集覆盖矩阵内核形式化一行，与状态页 OD-K02、OD-K11 两行对 OD-K10 的引用。
    - 四项询问随草案发出，不写进 krepi 计划：R04 的 CAS 是否取 kalyx、何时需要 IF-21 第 8 项夹具；并行作业是否需要 CAS 可拆分的作业类型；文档与 GUI 桥接的 IF-12 需求与 0.3、0.7 是否对得上；`krepi/0.1/F06/T01` D4、D5 在 `v0.1.0` 上没有 f64 路径时怎样改写。krepi 会话已于 2026-11-06 答复，负责人据此作决定 22–24（决策 10、16、19 与本决策）；答复与处置记在立项记录与 kalyx 状态页的“外部答复”。

## 默认

负责人决定 7 整体采纳本节，可在 PR 审阅时逐条否决。第 5 项中的 R02 止损线（决定 8）与版本 PR 数 1.5 倍（决定 19）、第 7 项的导出位置（决定 11）是负责人决定，不在可否决之列；可否决的只是 krepi 到达预警、规格行数与 PR 规模的上限和导出方式。

1. 兼容契约只含答案、结果状态与错误种类；工作量与显示文本不作契约，R02 的输出字节格式只对锁定提交有效（Q20）。
2. 可信边界沿用 num-bigint 0.4、num-rational 0.4、num-traits 0.2，由包名放行表约束；R02 路径不用浮点（Q25）。
3. 线数：R02 标签之前 kalyx 只开 1 条线，之后至多 2 条，krepi 至少保留 1 条（Q23）。
4. 评审轮数上限（Q30）：级 0（记录、计划行、文档与 ADR 草稿）一轮；级 1（有测试且不碰可信边界的代码）至多两轮加一次复核；级 2（命令入口契约、ErrorKind、Context 计费、num-* 包装与解析器）至多三轮；超出即交负责人。负责人只批准 ADR、入口契约与标签；其余 PR 在 CI 通过、按所属级别审完后由会话以 noreply 身份合并，负责人可以随时收回这项授权。
5. 止损数值：R02 止损线与 krepi 到达预警（决策 10）；版本 PR 数 1.5 倍（决策 18）；规格行数与 PR 规模的上限（决策 7）。
6. krepi 护栏的适用子集与“不含”列的第五类去处（决策 7）。
7. 全量向量在 0.2 队首经 heavy.sh 导出（决策 9、17）。

## 不采纳的方案

- **A′：以干净根提交整树迁入 kalyx，重设计层留到 kalyx 0.6。** 复核在负责人不另定权重时默认这条路。不采纳：kalyx 会带着重设计层上线，与决定 1 只搬地基相反。
- **B′：冻结后按搬运分类整模块重建，已证模块原样搬入，R02 默认用过渡 crate。** 做法 D 保留它的冻结与搬运分类，不采纳整模块搬入功能（决定 3）与过渡 crate。
- **过渡 crate：用旧代码包装出 R02 的锁定提交。** 不采纳：R02 直接建在新地基上，赶不上时 krepi 顺延（决定 2）。
- **设计 B 的 0.1 证明门：0.1 建 Lean 工程与形式化门。** 不采纳：krepi 尚未交付可供其他仓库取用的工具，0.1 只做 A0/A1，形式化接入放在 0.2（设计 `final.changes_from_designs` 第 1、2 条）。
- **“先对等再铺开”的功能阶段。** 设计的 0.4、0.5 与随后的功能阶段方案以“功能对等”设门。不采纳：决定 5 不用设计的功能阶段，决定 10 不再用“对等”“交错”，改按地基与功能域规划。
- **版本结构的原方案：一个共用地基版本加一个符号全域版本。** 不采纳：决定 11 保留两个地基版本，并在代数之后切开符号域；X6 也不整体放在一处（决定 12）。

## 未改变的事项

- TS-01–TS-19 的条文不变，只扩大适用范围。
- cas/0.5 的 81 个 COMPLETE 行与 0.1–0.4 的历史结论原样保留，不撤销，也不计为 kalyx 的验收。
- krepi 的任务编号、判据条数、验收依赖、推进队列、链深与版本检查点不变（检查点的定义不变，`v0.1.0` 随 R03 等 kalyx `v0.3.0`）；随附变更只改 [krepi 旧编号对照](../../plans/krepi-id-migration.md#2026-11-06-随-kalyx-立项的随附变更) 新一节登记的文字。

## 后果与取舍

代价：
- 冻结树已有的能力在 kalyx 中缺位较久：积分与 ODE 要到 0.5，数值矩阵、非线性求解与拟合要到 0.6，金融要到 0.7。
- 已证的地基要在新源码上重新提取、重新证明；0.2 的 A3 依赖 `krepi/0.1/V00/T05` 与 OD-C01，未就位时只能记 OPEN（决策 6、13）。
- 0.2、0.3 承担全部共用地基与地基用户面，规格超支的风险集中在功能版本之前。
- L、M、N、Q、P 域与 A、E、H 的大部分没有冻结向量，要靠外部参考（DLMF/mpmath、R/SciPy、NIST、CODATA）；取得参考数据并核对许可是相应版本的前置条件。
- krepi 的 R02 锁定改为等 kalyx 的新代码，赶不上时 krepi 顺延，由止损线兜底（决策 10）。
- krepi 的 R03 收据（`krepi/0.1/F06/T01`）锁定 kalyx `v0.3.0`，与 `krepi/0.1/F04/T07` 锁定的 `v0.1.0` 不同；krepi 0.1 阶段门第 1 项（R03）与最后一个检查点 `v0.1.0` 因此要等 kalyx 0.2、0.3 两个地基版本过门（决定 22）。

收益：
- 不再付改造税：地基先按新接口写定，功能建在上面，不为保持旧行为保留偏差。
- kalyx 以干净历史按 MIT 公开，OD-K06、OD-K09、OD-K10 一次结案，krepi 锁定的是公开提交。
- kalyx 从第一个任务起受 TS-01–TS-19 与 krepi 护栏子集约束；每项地基在交付的版本里就有调用者。

## 复核条件

- R02 止损触发（决策 10）。
- `krepi/0.1/F04/T07` 在 kalyx `v0.1.0` 之前进入 krepi 的活动位。
- `krepi/0.1/F06/T01` 在 kalyx `v0.3.0` 之前进入 krepi 的活动位。
- OD-C01 定下取用形式；取“拆出共享工具仓”时，同时按拆仓触发第 5 条复核 OD-K11。

原列的“krepi 对四项询问的答复改变 X6、O7 或 O5 的位置”一条，询问已于 2026-11-06 答复，按决定 22–24 处理（决策 10、16、19、20），不再作复核条件。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

本 ADR 随 casxi-build 的一次计划变更落地，改动的文件、归档移动与 krepi 随附变更见 [立项记录](../../progress/history/kalyx/2026-11-06-refoundation.md)。合并之后另做：在 `f2d2fba` 打 `legacy/2026-11-05`，以 1 个 PR 加冻结说明；krepi 与 kosmo 公开 README 中 CAS 代码尚待迁入的说法，各以 1 个文档 PR 改为如实说法（设计 `final.file_changes`）。本 ADR 合入时不打标签，不开工任何任务，不授予任何 PASS。

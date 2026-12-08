---
kind: review
date: 2026-12-08
baseline: [koine@58b57533, krepi@77b1360]
findings: [KD-338, KD-339, KD-340, KD-341]
---

# krepi 0.1 热路径性能备忘的复核（2026-12-08）

- 日期：2026-12-08（America/Los_Angeles）。
- 性质：审查记录，`kind: review`，不带 `task`。必填键只有 `kind` 与 `date`，另可用 `baseline`（`koine@58b57533:docs/governance/metadata.md:179`）与共用键 `findings`（同页 `:204`）。
  - 负责人请本会话只读复核一份外部整理的备忘，并按备忘第 4 节的四个问题给出建议。
  - 备忘讲 krepi 0.1 高频与中频路径的性能风险，分 H1–H4、M1–M2 与实现层的 I1；它存在项目组工件目录 `artifacts/krepi/hotpath-review-2026-12-08/high-mid-freq-paths-review.md`（不入库，SHA-256 `386acd06060ff3449a7b64c7d9c5e247b951e3d889365f88ef9885fda6a65312`），自述不是负责人的决定。
  - 本记录写复核结论与负责人的处置，登记 4 条发现。不改计划、任务行与契约，不开工任务，不计任何任务的预算。
- 依据：负责人决定 `krepi-353` 与 `krepi-350`。回答文件在项目组工件目录 `artifacts/krepi/answers/`（不入库）。`krepi-353` 四题都选了推荐项：
  - 第 1 题：H1 登发现，交 `krepi/0.1/V05/T00` 的开工记录定。
  - 第 2 题：备忘之外的写集副本登发现，归 `krepi/0.1/F03/T01`。
  - 第 3 题：H2 与 M1、M2 各登一条发现。选项说明写“两条低级”，但照 TS-08（`koine@58b57533:docs/governance/task-scoping.md:40`；[ADR-0082](../../../docs/decisions/0082-koine-findings-ledger.md) 决策 10），低级只指文档之间的措辞、引文、行号与对账漂移，拿不准的按中；这两条一条改契约的含义与证明写定的代码形状，一条补规则 4 要求的工作量界，所以登为中，承接任务照选项不变。
  - 第 4 题：现在单开本记录，级 0，1 名复核后自行合并。合并方式照 `krepi-350`。
- 基线：
  - 备忘按 `krepi@77b1360` 与 `koine@9f3abaeb` 核对。
  - 本记录的 krepi 引文都按 `krepi@77b1360`，复核时它仍是 krepi 的最新提交。
  - koine 一侧，复核时已到 `koine@58b57533`；本记录所引的 koine 文件在两个提交上相同。

## 复核

- **做法**：
  - 6 个代理分头只读复核：事实两路、与已有发现及 ADR 的重复、H1 的主评与反驳、H2 至 I1。本会话再抽核结论所依的原文。
  - 各代理的结果存在项目组工件目录 `artifacts/krepi/hotpath-review-2026-12-08/review/out/`（不入库）。六份文件的 SHA-256 列在同目录的 `SHA256SUMS`，该文件本身的 SHA-256 为 `14c4cea9c24cae7b0e1182e868aeafdd31b5fcb70131fd773d4fedd6a417f940`。
- **事实**：备忘所引的契约行号与任务状态基本准确。要更正或补注的有以下几处：
  - **`MAX_DEPTH` 的理由**：备忘把“12 项、11 个祖先”归到 `krepi@77b1360:docs/domains/objects-capabilities/capabilities/contract.md:780–781`。那两行只写 16 取自冻结向量与实现测试所建的链深，并留有余量；这两个数在同页 `:351–352`。16 还写在需求 CAPS-R05 中（`krepi@77b1360:docs/domains/objects-capabilities/capabilities/requirements.md:166–172`）。
  - **表项大小**：每项 466 字节是契约位宽相加的结果，不计对齐；Rust 中的实际大小未测（KD-320）。
  - **“计数为 0 时跳过全部跨进程令牌”说多了**：
    - 派生、复制、预留、close、commit 与撤权的一步仍读祖先（`krepi@77b1360:docs/domains/objects-capabilities/capabilities/contract.md:752–771`）。
    - lookup 的第 5 步仍读对象槽。
    - 撤权完成的时间没有上界（`krepi@77b1360:docs/domains/objects-capabilities/capabilities/requirements.md:326–333`）。
  - **H2 至 H4 的线程数**：备忘的 T 指线程数，0.1 在用的线程至多 255 个。理由是 0.1 每个进程一个线程（`krepi@77b1360:docs/domains/objects-capabilities/objects/contract.md:196–199`），而进程容量不超过 ASID 容量 255（`krepi@77b1360:docs/domains/memory/address-space/contract.md:196–200`）。H4 的走查因此至多 254 步。
  - **H4**：走查可以长于 `MAX_LOAN_DEPTH`，这是 ipc 契约有意写定的。排队中的调用也算一条边（`krepi@77b1360:docs/domains/ipc-waits/ipc/contract.md:444–446`），走查的界见同页 `:455–458`。
  - **备忘没提的 `krepi/0.1/V02/T03`**：它的计划复核若有改动，要按 TS-06 做计划变更，并在 `krepi/0.1/V03/T01`、`krepi/0.1/V05/T00`、`krepi/0.1/V06/T00` 与 `krepi/0.1/V07/T00` 开工之前合入（`koine@58b57533:plans/krepi-0.1-v02.md:16`）。
- **与已有约束的关系**：
  - **H1 的多核动机**：与 [ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md) 决策 51 的规划假设不合。该假设是 0.3 取大内核锁、入口串行到 1.0，正式方案由 0.2 的后端选型定。
    - “一次查找持 17 个令牌”已写在目标研究 KO13 中（`koine@58b57533:docs/research/krepi-target/ko-objects-capabilities.md:879–880`）。
    - `krepi/0.1/V05/T00` 与 `krepi/0.1/F03/T01` 都不含跨核撤权。
    - 表项大小与 `MAX_DEPTH` 已在 KD-320 一线，处置是不改契约与判据。
  - **H3 的单独队列**：备忘提议把耗尽预算的线程移入单独的队列，与 scheduler 契约的读法冲突（`krepi@77b1360:docs/domains/scheduling/scheduler/contract.md:206–228`）。该读法下补充是惰性的；在边界上挪动这些线程要一个循环，写集超出 W。
  - **I1 的大结构按值传入**：这是可证明子集允许新代码用的写法（`krepi@77b1360:docs/conventions/provable-subset.md:1028–1045`）。
  - 除 KD-320 外，发现登记中没有与各项重复的条目。

## 处置

| 项 | 复核结论 | 处置（`krepi-353`） |
| --- | --- | --- |
| H1：撤权计数 | 可行。但少算一次就会绕过撤权；规格中每个带句柄的事务要持计数的令牌，等于全部表一把锁；收益限于 lookup | KD-338，`krepi/0.1/V05/T00` 开工记录纳入或拒绝 |
| H1：冷热拆分 | 契约的字段次序已把 lookup 读的字段排在前面，拆分基本多余 | 不做，并入 KD-338 |
| H1：`MAX_DEPTH` 收紧到 12 | 16 是需求，收紧后余量只剩 1 层 | 维持 16，照 KD-320 |
| 备忘之外：表项的写集副本 | 写集缓冲没有表项的副本，放法未定 | KD-339，`krepi/0.1/F03/T01` |
| H2：截止时间表 | 契约写定从表头走 | KD-340，`krepi/0.1/V07/T00` |
| H3：就绪队列 | 改双向链只多常数项写集；单独队列与契约冲突 | 不登记。双向链作 `krepi/0.1/F03/T04` 开工时的可选项，采用时契约修订在 `krepi/0.1/V06/T00` 开工前合入；单独队列不采纳 |
| H4：调用图走查 | 契约有意，由 KI02、KS21 承接 | 不登记；`krepi/0.1/V06/T00` 的规格把成环写成可达性 |
| M1：最低空闲槽的扫描 | 规格已按语义写，以后换位图只要重证精化 | 并入 KD-341，查找结构转 0.2 |
| M2：区域表 | vm 契约的工作量界漏写两处扫描 | KD-341，`krepi/0.1/V10/T00` |
| I1：大结构按值传入 | 子集允许；汇编未测 | 不登记，作实现审查的提醒。第一条系统调用路径打通后抽查一次 release 构建的汇编，不进判据 |

## 审查

- 级 0，1 轮、1 个视角、1 个代理（`krepi-353` 第 4 题）。
- 第 1 轮看 `koine@ac518bd7`：修改后可合并，必改 3、建议 8、nit 7，都已采纳。必改是 KD-340、KD-341 登为中级（见“依据”）、两处续引写全路径、写集缓冲的大小标明推算口径。
- 报告存在项目组工件目录 `artifacts/krepi/hotpath-review-2026-12-08/review/record/`（`record-level0.md`，SHA-256 `8b0255d8168bf169fbd62957e9e5ce2d4a87be10d1833ec52615558672deffc9`）。
- 确认：1 个代理看 `koine@8eb30e5a`，第 1 轮各条都已落实；另提建议 2、nit 2，已采纳。报告 `record-verify.md`（同目录，SHA-256 `1548dd138bad1412f60be7be1b231562f510106ab9bc9ae7494b627e88c2bf6c`）。

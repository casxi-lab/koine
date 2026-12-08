---
kind: review
date: 2026-12-08
baseline: [koine@58b57533, krepi@77b1360]
findings: [KD-338, KD-339, KD-340, KD-341]
---

# krepi 0.1 热路径性能备忘的复核（2026-12-08）

- 日期：2026-12-08（America/Los_Angeles）。
- 性质：审查记录，`kind: review`，不带 `task`（[ADR-0082](../../../docs/decisions/0082-koine-findings-ledger.md) 决策 6；[ADR-0081](../../../docs/decisions/0081-koine-record-fields.md) 决策 27）。负责人请本会话只读复核一份外部整理的备忘，按备忘第 4 节的四个问题给出建议。备忘讲 krepi 0.1 高频与中频路径的性能风险，分 H1–H4、M1–M2 与实现层的 I1；存在项目组工件目录 `artifacts/krepi/hotpath-review-2026-12-08/high-mid-freq-paths-review.md`（不入库，SHA-256 `386acd06060ff3449a7b64c7d9c5e247b951e3d889365f88ef9885fda6a65312`），自述不是负责人的决定。本记录写复核结论与负责人的处置，登记 4 条发现；不改计划、任务行与契约，不开工任务，不计任何任务的预算。
- 依据：负责人决定 `krepi-353` 与 `krepi-350`，回答文件在项目组工件目录 `artifacts/krepi/answers/`（不入库）。
  - `krepi-353` 的四题都选推荐项：H1 登发现，交 `krepi/0.1/V05/T00` 的开工记录定；备忘之外的写集副本登发现，归 `krepi/0.1/F03/T01`；H2 与 M1、M2 登两条低级发现；现在单开本记录。
  - `krepi-350`：1 名复核，记录自行合并。
- 基线：
  - 备忘按 `krepi@77b1360` 与 `koine@9f3abaeb` 核对。
  - 本记录的 krepi 引文都按 `krepi@77b1360`，复核时它仍是 krepi 的最新提交。
  - koine 一侧复核时已到 `koine@58b57533`；本记录所引的 koine 文件在两个提交上相同。

## 复核

- **做法**：6 个代理分头只读复核，本会话再抽核结论所依的原文。分工是事实两路、与已有发现及 ADR 的重复、H1 的主评与反驳、H2 至 I1。各代理的结果存在项目组工件目录 `artifacts/krepi/hotpath-review-2026-12-08/review/out/`（不入库），其中三份：
  - H1 主评 `h1.md`，SHA-256 `8f024a38a626a605ea861ba9cadcd1eecccc59739e2e7c39bbaef1783006b85b`；
  - H1 反驳 `skeptic.md`，SHA-256 `a5ea66d437813626168feccef4ea28cb02d2c754ff9701e757814fc6587700fe`；
  - H2 至 I1 `rest.md`，SHA-256 `26e16c613b50540aa395db7ec1268c1ca14d07fc2b104871131b4f086100bc52`。
- **事实**：备忘所引的契约行号与任务状态基本准确。要更正或补注的有以下几处：
  - `MAX_DEPTH` 取 16 的理由不在 `:780–781`，而在 `krepi@77b1360:docs/domains/objects-capabilities/capabilities/contract.md:351–352`：冻结向量最长的链 12 项、11 个祖先。16 还写在需求 CAPS-R05 中（`krepi@77b1360:docs/domains/objects-capabilities/capabilities/requirements.md:166–172`）。
  - 每项 466 字节是契约位宽相加得到的，不计对齐；Rust 中的实际大小未测（KD-320）。
  - “计数为 0 时跳过全部跨进程令牌”说多了：
    - 派生、复制、预留、close、commit 与撤权的一步仍要读祖先（`krepi@77b1360:docs/domains/objects-capabilities/capabilities/contract.md:752–771`）；
    - lookup 的第 5 步仍要读对象槽；
    - 撤权完成的时间没有上界（`krepi@77b1360:docs/domains/objects-capabilities/capabilities/requirements.md:326–333`）。
  - H2 至 H4 的 T 小于 255：0.1 每个进程一个线程（`krepi@77b1360:docs/domains/objects-capabilities/objects/contract.md:196–199`），进程容量又不超过 ASID 数。
  - H4 的走查可以长于 `MAX_LOAN_DEPTH`，这是 ipc 契约有意写定的（`krepi@77b1360:docs/domains/ipc-waits/ipc/contract.md:439–446`、`:455–458`）。
  - 备忘没有提到 `krepi/0.1/V02/T03`：它的计划复核要在 `krepi/0.1/V05/T00`、`krepi/0.1/V06/T00` 与 `krepi/0.1/V07/T00` 开工之前合入（`koine@58b57533:plans/krepi-0.1-v02.md:16`）。
- **与已有约束的关系**：
  - **H1 的多核动机**：与 [ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md) 决策 51 的规划假设不合。该假设是 0.3 取大内核锁、入口串行到 1.0，正式方案由 0.2 的后端选型定。
    - “一次查找持 17 个令牌”已写在目标研究 KO13 中（`koine@58b57533:docs/research/krepi-target/ko-objects-capabilities.md:879–880`）。
    - `krepi/0.1/V05/T00` 与 `krepi/0.1/F03/T01` 都不含跨核撤权。
    - 表项大小与 `MAX_DEPTH` 已在 KD-320 一线，其处置是不改契约与判据。
  - **H3 的单独队列**：备忘提议把耗尽预算的线程移入单独的队列，这与 scheduler 契约的读法冲突（`krepi@77b1360:docs/domains/scheduling/scheduler/contract.md:206–228`）。按该读法，补充是惰性计算的；若在边界上挪动这些线程，就要一个循环，写集也超出 W。
  - **I1 的大结构按值传入**：这是可证明子集允许新代码采用的写法（`krepi@77b1360:docs/conventions/provable-subset.md:1028–1045`）。
  - 除 KD-320 之外，发现登记中没有与各项重复的条目。

## 处置

| 项 | 复核结论 | 处置（`krepi-353`） |
| --- | --- | --- |
| H1：撤权计数 | 可行。但少算一次就会绕过撤权；在规格中，每个带句柄的事务都要持计数的令牌，等于全部表共用一把锁；收益只在 lookup | KD-338，由 `krepi/0.1/V05/T00` 的开工记录纳入或拒绝 |
| H1：冷热拆分 | 契约的字段次序已把 lookup 读的字段排在前面，拆分基本多余 | 不做，并入 KD-338 |
| H1：`MAX_DEPTH` 收紧到 12 | 16 是需求；收紧后余量只剩 1 层 | 维持 16，照 KD-320 |
| 备忘之外：表项的写集副本 | 写集缓冲没有表项的副本，放法未定 | KD-339，`krepi/0.1/F03/T01` |
| H2：截止时间表 | 契约写定从表头走 | KD-340，`krepi/0.1/V07/T00` |
| H3：就绪队列 | 改成双向链，写集只多常数项；单独队列与契约冲突 | 不登记。双向链作为 `krepi/0.1/F03/T04` 开工时的可选项，采用时契约修订在 `krepi/0.1/V06/T00` 开工之前合入；单独队列不采纳 |
| H4：调用图走查 | 契约有意如此，由 KI02、KS21 承接 | 不登记；`krepi/0.1/V06/T00` 的规格把成环写成可达性 |
| M1：最低空闲槽的扫描 | 规格已按语义写，以后换位图只要重证精化 | 并入 KD-341，查找结构转 0.2 |
| M2：区域表 | vm 契约的工作量界漏写两处扫描 | KD-341，`krepi/0.1/V10/T00` |
| I1：大结构按值传入 | 可证明子集允许；汇编未测 | 不登记。作为实现审查的提醒：第一条系统调用路径打通后抽查一次 release 构建的汇编，不进判据 |

## 审查

- 级 0，1 轮、1 个视角、1 个代理（负责人决定 `krepi-350`）。

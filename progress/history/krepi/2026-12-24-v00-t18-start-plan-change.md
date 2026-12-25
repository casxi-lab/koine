---
kind: plan-change
date: 2026-12-24
task: krepi/0.1/V00/T18
tasks: [krepi/0.1/V00/T18, krepi/0.1/V00/T20]
baseline: [koine@dfa11a01, krepi@91bd191e]
reviews: [{round: 1, role: review, draft_sha256: ee649e568e0aad71226900934aa48b67bcb00fad36d8d7f7aafcfc15cf4cd2e2, verdict: changes, sha256: ab0e4f6c650cf6128031ce993da6e33fe153e90874f5aa17eea6e9504fb0de18}, {round: 1, role: verify, draft_sha256: "87383890baa8bddcda35735bb29a9b3c8072622e7d313f6f8951042be8006065", verdict: pass, sha256: "32fdfc81daae363acf6c71b3baa0f949595777a701025a05e9d9c405b0140d51"}]
answers: [krepi-641]
---

# 计划变更记录：krepi/0.1/V00/T18 由 16 条加到 31 条，门输入加两处

- 日期/时区：2026-12-24（America/Los_Angeles）。
- 性质：开工时做的计划变更（TS-06），与 [开工记录](2026-12-24-v00-t18-start.md) 同一个 PR；本记录即迁移对照（[读法表](../../../docs/governance/task-scoping.md#读法表) TS-06 一行 krepi 一格）。按 TS-03 不计入任何任务预算。
- 依据：负责人 2026-12-24T14:49:01Z 主动说“24 小时内自行推进决定和合并，无需问我批准”，回答文件 `artifacts/krepi/answers/owner-answers-krepi-641.json`（SHA-256 `68f62e56f6e03ff3ed8e8f400e5e71c086e2d95afa9c3a83188e89ca16dec83f`，不入库；登为 OD-K187，到 2026-12-25T14:49:01Z 为止）。下面各处由项目会话照它定，**没有另问负责人**；题与答在 `artifacts/krepi/v00-t18/questions/`：`q-01.md`（`4c3aaa85e32983622ed336c7912a9b2a19eb2835a99d1980235348f4a47fc545`）、`q-01-answer.md`（`d3609e05e4429b12e47fa778c8ede08b63548f8f0ceedc2c2e31618469182e2a`）。
- 基线：koine@`dfa11a01`，krepi@`91bd191e`。

## 变更

批准都是 OD-K187。任务还没有开工，没有冻结过的分母，也没有勾选过的判据。

| 位置 | 原文 | 改为 |
| --- | --- | --- |
| [`krepi/0.1/V00/T18`](../../../plans/krepi-0.1-v00.md)，交付物 | “发现登记中 16 条”；条目 16 个编号 | “发现登记中 31 条”；去掉 KD-122，加下面 16 条；链接本记录 |
| 同行，交付物 | “校准运行按布局核对路径依赖；” | 其后加“源码变异的分批上限、编不过的判法、守卫与取不到唯一文字的点；`formal vectors` 以一次构建重放全部组件；子集规则页与资格用例补缺；” |
| 同行，D1 | “16 条逐条处置”“计数 16” | “31 条逐条处置”“计数 31” |
| 同行，不含 | “16 条之外的门判定……” | “31 条之外的门判定……” |
| [krepi 交付计划](../../../plans/krepi.md#仓库内部布局与拆仓触发)，“门输入”一条 | 门输入含 `xtask formal` 与 `.github/workflows/` | 加 xtask 的路径依赖 `tools/` 与 `.github/scripts/`，写明理由与何时算入（D2，KD-183） |
| [ADR-0023](../../../docs/decisions/0023-krepi-proof-gate.md)，“后续变更”一条 | — | 加一段注记，正文不改（KD-31、KD-183） |
| [ADR-0069](../../../docs/decisions/0069-krepi-untranslated-mutants.md)，“后续变更”一条 | “暂无” | 加一段注记，正文不改（KD-500 第（2）件）：编不过由 `cargo build` 判，移进 `unbuildable` 的只有 rustc 自己拒绝的源码 |
| [`krepi/0.1/V00/T20`](../../../plans/krepi-0.1-v00.md)，不含 | “`krepi/0.1/V00/T18` 的 16 条”；提速一项列 KD-280、KD-433 | “的 31 条”；KD-433 写明由 `krepi/0.1/V00/T18` 处置 |

加的 16 条，各条的改动点与测试在开工记录冻结：

| 条目 | 级别 | 内容 |
| --- | --- | --- |
| KD-403 | 中 | 与 Lean 关键字同名的绑定名使生成的 Lean 编不过，规则页没有写 |
| KD-433 | 中 | `formal step` 作业的运行步骤慢档已到 550 s，线是 576 s |
| KD-461 | 低 | 计划态目标的登记没有核对；只收第（1）件，第（2）件另登 KD-518 |
| KD-485 | 中 | 单独的词 `native` 被报成 `decide +native` |
| KD-494 | 中 | 枚举的变体与 Lean 的类型同名时，生成的 Lean 编不过 |
| KD-496 | 中 | 收据里的失败消息带绝对路径 |
| KD-498 | 中 | 具名的 Lean 错误没有列出 |
| KD-499 | 中 | 审过的外部声明文件多写的声明不被拒，说明与代码不符 |
| KD-500 | 中 | 源码变异的三件：项数上限、常量越界的分类、只取 `proves` 的函数 |
| KD-502 | 低 | 规则页 R6 没有提用例 `enum-in-two-parts` |
| KD-503 | 中 | 源码变异漏掉 `match` 的守卫 |
| KD-504 | 中 | 行内取不到唯一文字的点没有试 |
| KD-505 | 中 | 校准的磁盘计划缺两条 |
| KD-509 | 中 | 四处仍叫人提交前先在本机跑检查，与 OD-D648 不合 |
| KD-511 | 低 | 规则页与 FV 几处和资格用例或代码不合 |
| KD-513 | 中 | `Option<&[u8]>` 汇合的边界形状没有资格用例 |

去掉的 1 条是 KD-122（同一文件里几个 trait 实现有同名方法时，登记核对一律拒绝）：不改，发现留 OPEN、没有承接，理由写在 [开工记录](2026-12-24-v00-t18-start.md#去掉的条目)。

## 读法

- **ADR-0023 的注记。** 第 2.2 节 `lean.rs` 一行的 `cas:lean.rs:262–350` 是参照的范围；逐行照抄的以第 2.3 节的表为准，即 `:315–350`，与 `krepi/0.1/V00/T00` 的开工记录相同。流水线的次序一句说的是归属，不是先后。KD-31 写“分片后资格作业先为基础轮提取全部正式目标”，这在分道（ADR-0067）之后又变了：资格作业不提取，各道先提取本道的正式目标（`krepi@91bd191e:docs/formal-verification.md:1996–2002`、`:3500–3507`），注记照现状写。
- **门输入何时算入。** 定义在本 PR 合并时改，代码在 `krepi/0.1/V00/T18` 改 `gate_inputs` 的 PR（批 2）里改。两者之间，只改 `tools/` 或 `.github/scripts/` 的 krepi PR 仍被判为不受影响。

- **ADR-0069 的注记。** 负责人第 150 项没有选“并入 `unbuildable`”，理由是混在一起看不出翻译不成的有多少、上限也无从设。这次移过去的不是翻译失败：命令与 Charon 自己跑的相同，它拒绝的源码 Charon 必然拒绝；真的翻译失败照旧单独计数、照旧有上限（实跑见开工记录“执行者写定”第 2 条）。

## 不改的

- D2–D4、依赖（`krepi/0.1/V00/T11`）、规模与预算（M，≤3 个 krepi PR，完整门 ≤2 次）、推进队列的位次与活动位。条目翻倍而预算不变，依据是逐条估量：六组估量加一名独立核对者，合计约 2,870 插入行，预计约 3,830，分三个 PR 各在两轮审查之内（`artifacts/krepi/v00-t18/start/scope/`）。
- ADR-0023 的正文，与 G-10、G-37、G-38 的条文。

## 旧新对照

无：没有新增、拆分、作废或改号。

## 核对

- 各处原文在所在的行里各恰好出现一次，由脚本替换（`artifacts/krepi/v00-t18/start/record/plans.py`）。
- 不新增任务行，[跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类都不涉及。
- [krepi 交付计划](../../../plans/krepi.md) 是共享页面：PR 开出时告知项目会话，由它告知其他项目。改的只是 krepi 的门输入；照抄这套工具的 kalyx 改不改自己的，由它定。

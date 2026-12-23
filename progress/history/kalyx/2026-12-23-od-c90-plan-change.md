---
kind: plan-change
date: 2026-12-23
tasks: [kalyx/0.3/V02/T04, kalyx/0.3/F05/T05, kalyx/0.3/F05/T00]
baseline: [koine@5aa37df56, kalyx@0d03c7614]
artifacts: [progress/data/kalyx-0.3/od-c90-plan-change.tsv]
artifact_rows: {progress/data/kalyx-0.3/od-c90-plan-change.tsv: 28}
artifact_sha256: {progress/data/kalyx-0.3/od-c90-plan-change.tsv: "32d406fe3d218f28ceaf2ffeac270da050989eda5ce99ec391b575958a131c13"}
resolves: [OD-C90, OD-C91, OD-C94, OD-C95]
---

# 计划变更记录：kalyx 0.3 上调 V02/T04 的估计，F05/T05 加两样公开接口，改 F05/T00 的一行前提（OD-C90、OD-C91、OD-C94、OD-C95）


- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算；与 `kalyx/0.3/V02/T04` 的[开工记录](2026-12-23-v02-t04-start.md)同一个 PR。
- 依据：四题都选推荐项，回答文件在 `artifacts/kalyx/0.3-line/`（不入库）。OD-C90、OD-C91：`owner-answers-kalyx-20261223T0915Z.json`，SHA-256 `009da9a71b8547dcd7a382c02899bd356a1f861ab7fa43a312bd9e8a378186b6`。OD-C94、OD-C95：`owner-answers-kalyx-20261223T0920Z.json`，SHA-256 `2d66bf14a8a4cb8cbb8624840782dbc0d01a12fa171d11970dc1717f28034716`。
- 逐处清单：[附表](../../data/kalyx-0.3/od-c90-plan-change.tsv)，28 行；koine 各页的行号取自本次改动之后的页。

## 变更

| 位置（[0.3 阶段计划](../../../plans/kalyx-0.3.md)） | 改动 | 批准 |
| --- | --- | --- |
| `kalyx/0.3/V02/T04` D4 | 陈述侧估计由 700 行改为 1,800 行（拆版线 2,700，上限 4,500），证明侧由 1,000 行改为 3,500 行（5,250，8,750）；不拆，PR 与完整门的上限不变 | OD-C90 |
| `kalyx/0.3/F05/T05` 交付物、D1、D3 | 加两样公开接口：由命令结果（`Answer`）得到值（`Value`）的库函数；引擎版本三项的读法 | OD-C94；怎样验收为设计定 |
| 前提表中 `kalyx/0.3/F05/T00` 一行 | 第二项改为等 `kalyx/0.3/F04/T01` 批 3 合入，并在 main 上核对 26 种载荷都能装进 `Value`，不等它的 D2 勾选 | OD-C95 |
| [ADR-0105](../../../docs/decisions/0105-kalyx-0.3-session.md) 页首“后续变更” | 记下 OD-C94 在决策 8 的公开入口之外加的两样 | OD-C94 |
| [kalyx 交付计划](../../../plans/kalyx.md)“形式化工具”一条 | 说 krepi 拆仓触发第 5 条的一句，照 [ADR-0110](../../../docs/decisions/0110-krepi-single-repository.md) 改写后的条文写 | 规则推出 |

任务 65 个、PR 219 个、完整门 58 次、推进队列与验收依赖都不变。

## 说明

- **OD-C90。** 原估计写在实例化时。开工时逐段清点来源，只算带入的部分，证明侧就有 2,177 行，已过原拆版线 1,500 行；各项见[行数表](../../data/kalyx-0.3/v02-t04-lines.tsv)。回答另写“`kalyx#190` 还没有合并时加一行前提”。它已在 2026-12-23T09:36:43Z 合并（`kalyx@0d03c7614`），所以不加：导数证明要导入的 `Mathlib` 模块在新镜像中已经可用。
- **OD-C91 不改计划行。** 契约里 `Root` 的一句由 `kalyx/0.3/V02/T04` 的陈述 PR 改；`src/registry.rs` 的注释由 `kalyx/0.3/F07/T02` 改，照发现 CD-147 的承接任务走，由项目会话在台账中加上。代码不动。
- **OD-C94。** 这是 kosmo 的需要：它要把每条结果的值编码与引擎版本存下来。
  - 引擎版本的三项是包版本、值编码的线格式版本和缓存键的模式版本，由依赖与缓存键契约定义（`kalyx@0d03c7614:docs/components/dependencies/contract.md:239`）。
  - 转换要求与会话绑定共用一个函数，由 `kalyx/0.3/F05/T00` 批 2 先写成库内函数。发现 CD-151 与判据相符。CD-150 的转换一项也相符；它另要写明命令 `encode-value` 读什么，判据没有收这一点，仍由 `kalyx/0.3/F05/T05` 照发现承接，做完才关闭。
  - 名字与签名没有定，由 `kalyx/0.3/F05/T05` 照 OD-C85 的写法写进所属契约，写进哪一份在开工记录中定。两样都小，PR 上限仍为 3 个。
- **OD-C95。** 会话只在内存中绑定与读回，要的是各种类的载荷实现与存储计费，不用编码。`kalyx/0.3/F04/T01` 批 3 把前两样做完，D2 还要余下各种类的编码与往返测试，到批 4 才勾。
  - 26 种是 `Answer` 的 27 个变体去掉 `Term`（`kalyx@0d03c7614:src/command.rs`）。
  - 前提表的“前提”一格能写任务、判据、标签或条目（[T06](../../../docs/governance/metadata.md#t06-阶段计划前提表)），不能写批，所以那一格仍写 D2，等什么写在“未满足时”一格。
  - 第一项 `kalyx/0.3/F03/T02` 的 D3 已勾选。
  - `kalyx/0.3/F04/T01` 的[批 2 记录](2026-12-23-f04-t01-batch2.md)写会话批 2 等 D2，以本记录为准。
- **拆仓触发第 5 条。** 旧条件是“决定拆出共享的形式化工具仓”，kalyx 写它不触发。krepi 仍是一个仓库，但 ADR-0110 把这一条换成：第三个仓库照抄证明门之前重新计数（krepi 的发现 KD-442）。kalyx 是第二个，照抄与同步照旧，仍不触发；原句的理由已经不对，所以改写。

## 旧新对照

没有新增、拆分、取消或改号，没有重开已勾选的判据。改了的判据只有 `kalyx/0.3/V02/T04` D4 与 `kalyx/0.3/F05/T05` D1、D3，两行在本 PR 之前都没有开工。

## 核对

- 脚本 `artifacts/kalyx/0.3-od-c90/scripts/`，输出 `draft-checks.txt`：各表的合计、队列、依赖图与链深都与改动前相同；已关闭的 32 行逐字未改；没有删去判据。
- 审查：级 0，1 轮，由没有参与起草的代理做：changes（minor 3、note 3），minor 都已改正（报告 `draft-review-od-c90.md`，SHA-256 `2ed1d917319d22a0f798c11435130705728def053eccf96a3d7695803ba43093`）；改后由项目会话逐处核过计划页的差异。
- 没有编译 Lean，没有运行 CI 或门。

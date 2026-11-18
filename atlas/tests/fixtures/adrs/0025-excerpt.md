# ADR-0025：kalyx 地基接口的四项决定：项表示、系数域、上下文与错误种类

- 日期：2026-11-06（America/Los_Angeles）。
- 编号：暂定 0025，合并时与 krepi 核对。
- 状态：已采纳（负责人 2026-11-06 选 ① A、② A、③ B、④ C，确认各项“随选定一并确认”的条目，其中 ③ 的第 (4)–(12) 项是选 B 后新出现的，同日按推荐确认；同日批准合并）。四项决定的候选表照旧保留，“规则”小节与核对行按选定的候选写。对 kalyx 的使用者以 kalyx `docs/architecture.md` 与 `docs/conventions/public-api.md` 为准。
- 依据：[0.1 计划](../../plans/kalyx-0.1.md) 中 `kalyx/0.1/F01/T00` 的 D2、D3；[开工记录](../../progress/history/kalyx/2026-11-06-f01-t00-start.md)；[ADR-0024](0024-kalyx-refoundation.md) 决策 5、6、8、9、15–19；`impl-reconcile-full.json` 的 `final.adjustments` 中经决定 8、9 批准的 0.1 增项（接口约定 12–15、两类结构化限额标识、`Error::new` 的限制、截止上界、有界输出、负指数规则）。原型在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-cas/scratch/kalyx-f01-t00/prototypes/`，不入库。
- 关系：交付 `kalyx/0.1/F01/T00` D2、D3（批 1）；D1、D4 在批 2 的 kalyx PR。在 ADR-0024 决策 5–9 之内选择，不改它。等级按 [ADR-0019](0019-krepi-layout-tiers-checkpoints.md) 决策 2 的 A0–A4 与 ADR-0024 决策 6：四个组件在 0.1 为 A0/A1；项核心规范形与 X1 新接口在 0.2 为 A2，error 与 context 的核心是 0.2 的 A3 升级候选，所以 ①、③ 的原型与 ②、④ 的草图都按可证明子集核对。
- 基线：kalyx@`182fa26`（guard 规则、`guard/std-paths.txt`、`guard/crates.txt`）；casxi-build@`6031596`；冻结树 casxi-cas@`f2d2fba26cbf09474e6df8e59650014ae58dec78`，引用写作 `cas-project@<完整 SHA>:<路径>:<行>`；krepi main 的 `docs/conventions/provable-subset.md`（下称可证明子集，R1–R7 与设计规则 1–9 按它编号）。
- 公开性：本 ADR 在私有的 casxi-build 中。由它写成的 kalyx 文档用中性说法：不写 casxi-cas 的名称，不写里程碑、任务、ADR 与 OD 编号，冻结树写作 `cas-project@<完整 SHA>`；需求编号（CTX-R、FLD-R 等）可以出现。

## 背景

`kalyx/0.1/F01/T01` 至 `kalyx/0.1/F02/T03` 按这四项决定实现，`kalyx/0.1/F02/T01` 的命令入口契约草案发给 krepi 之前，锁定后难改的形状要先定下。冻结树在这四处都有结构问题：表达式有三种表示、三套规范化；多元环只有 $\mathbb{Q}$ 系数，域抽象是后加在 $\mathbb{Q}$ 结构之下的；`Limits` 有 24 个字段，非测试代码中对字段取 `.min(常量)` 的隐藏上限有 22 处；25 种 `ErrorKind` 把请求失败与数学状态混在一起，`Error::new` 能伪造请求失败，资源名是 408 个自由文本。每项决定不超过 3 个候选，①、③ 各有 1 个原型，原型只在工件目录中。

## 决定

### ① 项表示

**问题。** 项（数、符号、和、积、整数幂，0.2 起加函数调用）用什么单一、不可变的表示，才能做到：遍历与 Drop 的栈用量不随深度增长；调用节点的形状及其在全序与规范形规则中的位置先写定，0.2 加入调用后 0.1 的项的规范形不变；数值子项严格求值；规范化不缩小以负指数出现的底的集合。

### ② 系数域 trait

**问题。** 系数域 trait 取什么形状，使 $\mathbb{Q}$ 成为 0.1 唯一的实现、 $\mathbb{Q}[x]$ 建在它上面作为 X1 的第一个切片，判零是必备部分，运算经请求上下文计费，并且 $\mathbb F_p$、 $\mathbb{Z}$、 $\mathbb{Q}(a)$、 $\mathbb{Q}(t)$、数域与以后的扩张都能按同一形状实现，对除零与非域有确定的处理；同时避开冻结树“多元环只有 $\mathbb{Q}$”与“域抽象加在 $\mathbb{Q}$ 结构之下”两处问题。

### ③ 上下文 API

**问题。** `Context` 与 `Limits` 取什么形状，才能做到：字段不超过 10 个且都有默认值；一个字段只约束一种量，功能的规模上限只由通用字段推导或作为请求参数；不设隐藏上限；计费确定；时钟可注入；在计费点轮询取消；不少于 64 单位的大额计费在所付工作之前读钟，截止之后超出的工作量有上界；有界输出按字节计费；只保留通用的帧核算；settings 与进度接收器不进 Context；并写明是否设独立的元素数与输出字节上限，为 CAP-23 的确定性子预算留出后路。

### ④ 错误种类

**问题。** 错误与结果状态取什么形状，才能做到：地基种类加上以 `#[non_exhaustive]` 扩展的功能种类；请求失败（限额耗尽、取消、截止、非法输入）与数学状态（不收敛、未求值、方法不适用、不可判定、到达迭代上限）分开；ResourceLimit 携带两类结构化限额标识（`Limits` 字段或请求参数名）并附允许值与所需量或已用量；`Error::new` 不能构造 Cancelled、DeadlineExceeded 与 ResourceLimit；在 0.1 写定“共享结果类型”的规则而不写代码；冻结树的 25 种 `ErrorKind` 各有去处。

## 不堵后路核对

对照文档都在 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/domains/cross-cutting/` 下，各取 `requirements.md`：X1 为 `coefficient-fields/`，X2 为 `function-registry/`，X3 为 `numerical-evaluators/`，X5 为 `collections/`，X7 为 `stable-encoding/`。结论按选定的候选写（① A、② A、③ B、④ C），括号中注明其他候选的差别。

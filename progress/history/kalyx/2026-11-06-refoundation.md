---
kind: founding
date: 2026-11-06
tasks: [krepi/0.1/F04/T07, krepi/0.1/F05/T01, krepi/0.1/F06/T01]
projects: [kalyx]
adrs: [ADR-0024]
findings: [KD-33]
resolves: [OD-K06, OD-K09, OD-K10]
---

# kalyx 立项（2026-11-06）

- 日期：2026-11-06（America/Los_Angeles）；负责人决定作于 2026-11-05 至 11-06。
- 性质：决策与规划记录。不开工任何任务，不授予任何 PASS。[ADR-0024](../../../docs/decisions/0024-kalyx-refoundation.md) 与随附的计划、状态页、cas 收尾和 krepi 计划行在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算。
- 依据：负责人读 CAS 全面复核（基线 casxi-cas `e7ffc72`、casxi-build `5fe751c`）与 kalyx 设计稿后作出的决定 1–21，以及 krepi 会话审阅随附变更、答复询问之后的决定 22–24。原文与设计材料在工件目录 `casxi-cas/handoff/2026-11-05-kalyx-refoundation/`，没有入库。
- 基线：casxi-build 分支 `docs/kalyx-refoundation`，起点 main@`a2887f5`（含 ADR-0023，PR #185–#187）；casxi-cas 冻结点 `f2d2fba26cbf09474e6df8e59650014ae58dec78`（PR #78 的合并提交）；kalyx main@`28b6f50`；krepi main@`02d9ef4`。

## 负责人决定的落点

| 决定 | 内容 | 落点 |
| --- | --- | --- |
| 1–4 | 只搬地基（X1–X8 与底层概念），功能在新地基上重建；R02 切片在新地基上做，不用过渡 crate；旧代码只作参考与差分神谕；冻结在 `f2d2fba` | ADR-0024；[kalyx 交付计划](../../../plans/kalyx.md) |
| 5–7 | 功能阶段按域规划；命名与 MIT 许可；krepi 随附变更；cas/0.5 收尾；“默认”一节整体采纳；OD-C01 推迟到 0.2 实例化之前 | ADR-0024；下文各节；[0.1 状态](../../projects/kalyx-0.1.md#待负责人决定) |
| 8–9 | 标签 `v0.1.0` 与 `legacy/2026-11-05`；0.1 增项；负指数规则，`.5`、`1.`、`1e-3` 返回 Syntax | [0.1 阶段计划](../../../plans/kalyx-0.1.md) |
| 10 | 不做时间估算；保留 R02 止损线与 krepi 到达预警 | 全部新文件 |
| 11–13、19 | 版本结构 0.1–1.0 与地基分配规则；X6 拆分；A0、F0 在 0.2；每版过门打标签、滚动实例化 | ADR-0024；[目标全集](../../../plans/kalyx-target-scope.md) |
| 14–17、20 | 差异按版本、按类别接受；旧命令名保留；G0d；O5 只做 CAS 侧；P5 只做语义规则 | ADR-0024；目标全集 |
| 18 | 四项询问 | 下文“询问与答复” |
| 21 | 原第 3 项按第 11–13 项改写，原第 5–10、12 项按第 14–19 项改写，原第 11 项作废（N3、N5 随 N 域在 0.7，C2 随 C 域在 0.5） | [目标全集](../../../plans/kalyx-target-scope.md) |
| 22–24 | KD-33 取 (b)，`krepi/0.1/F06/T01` 改锁 `v0.3.0`，X6 回退条件删去；具名可拆分作业类型不由 kalyx 提供，O7 在 1.0；O5 的依赖提取前移到 0.3 | ADR-0024 决策 10、16、19、20；目标全集；下文 |

## 落地

落地文件：[ADR-0024](../../../docs/decisions/0024-kalyx-refoundation.md)（编号合并时与 krepi 再核对一次）、[kalyx 交付计划](../../../plans/kalyx.md)、[0.1 阶段计划](../../../plans/kalyx-0.1.md)（3 个里程碑、12 个任务）、[目标全集](../../../plans/kalyx-target-scope.md)（0.2–1.0 与 1.0 之后，不分配编号）、[0.1 状态](../../projects/kalyx-0.1.md)（含 OD-C01 与外部答复）。新建目录 `progress/history/kalyx/`，本记录是其中第一份。另改检查脚本（扩到 kalyx、cas 读归档路径）、全仓链接（历史记录只改路径）、治理页、路线图与入口页措辞。

### cas 收尾

- 移动之前在 cas-0.5 状态页写收尾状态（规则见 ADR-0024 决策 11）。结果：81 个 COMPLETE 保留；13 个在途行没有判据全部勾选、证据齐全的，全部 CANCELLED，连同 47 个未开工行共 60 个 CANCELLED；里程碑 cas/0.5/V00 的关闭条件在加入 T06 之前已满足，按 T00–T05 与 T07 记 COMPLETE，其余 16 个未关闭的里程碑 CANCELLED。每行去向见 [CAS 迁移表](../../../archive/plans/cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)。
- 用 `git mv` 把 `plans/cas.md`、`cas-0.5.md`、`cas-target-scope.md`、`cas-versions.md` 移到 [plans/archive/](../../../archive/plans/archive/cas-0.5.md)，把 `progress/projects/cas.md`、`cas-0.5.md` 移到 [progress/archive/](../../../archive/progress/archive/cas-0.5.md)；每页页首加冻结说明，指向 ADR-0024；`cas-versions.md` 注明版本序列止于 v0.4.0，kalyx 从 0.1 起算。
- formal-cache 停止发布。项目组 `AGENTS.md` 中对应的一段由负责人或维护者退役，本 PR 不改。

## krepi 随附变更

依据负责人决定 7、18、22 与 krepi 会话 2026-11-05 的答复，改动登记在 [krepi 旧编号对照](../../../plans/krepi-id-migration.md)：

- OD-K06 结案：不迁移，在 kalyx 重建。OD-K09 结案，取 (b)：锁定的 CAS 源码是 kalyx 的公开 MIT 提交。
- OD-K10 随冻结结案：DR40 的期望结果改为 kalyx 用 krepi 的工具与资格用例，不另做两边对照；[触发检查](../../../docs/governance/proof-development.md#触发检查) 第 8 行不再触发。
- 判据改写：`krepi/0.1/F04/T07` D1 锁定 kalyx 的标签提交（`v0.1.0`），删去 OD-K09 的停止规则；`krepi/0.1/F05/T01` D1 改为对照 kalyx；`krepi/0.1/F06/T01` 按决定 22 改锁 `v0.3.0`，D1 按角色描述命令入口并重做 `krepi/0.1/F04/T07` D1 的测量，D4 的基线改为 `v0.3.0` 上导出的清单，D5 加只为本判据服务的入口，经 binary64 标量库入口到达可重现路径，入口在镜像中运行 1 次。F06/T01 锁 `v0.3.0`、F04/T07 锁 `v0.1.0`，R03 与 krepi 的 `v0.1.0` 因此要等 kalyx `v0.3.0`。
- KD-33：D5 与 D4 基线中的 f64 两项在 `v0.1.0` 上无从执行；krepi 会话推荐 (a)（FMADD/FSQRT 移到 krepi 0.2），负责人选 (b) 改锁 `v0.3.0`（决定 22），D5 的写法经 krepi 会话复核。
- 拆仓触发第 5 条改为“OD-C01 决定拆出共享形式化工具仓时”，OD-K11 相应改写。
- 本 ADR 后于 ADR-0023 合并，按其决策 8 核对交叠措辞，核对的位置同样登记在旧编号对照。
- 草案在合并前经 krepi 会话审阅：同意，三处修改全部采纳：`krepi/0.1/F04/T07` D1 与 `krepi/0.1/F06/T01` D1 各加“开工时 kalyx 尚无相应标签即停止（TS-07）并登记发现”；KD-33 的建议归属改为负责人；`krepi/0.1/F05/T01` D1 写明 `krepi/0.1/F04/T07` 尚未锁定时用开工当日 kalyx main 的提交，写入开工记录。

### 询问与答复

按负责人决定 18 随草案发出，krepi 会话 2026-11-06 答复，逐项见 [外部答复](../../projects/kalyx-0.1.md#外部答复)：

1. R04 取 kalyx 的固定提交，最早在 krepi 0.2「R04 交互闭环」实例化时需要第 8 项夹具，建议 X6 标量留在 0.3。
2. 可拆分作业类型由 CAS 提供最自然；负责人决定不由 kalyx 提供（决定 23）。
3. 类型化值与缓存键在 0.3 来得及，依赖提取在 0.7 可能太晚；负责人决定前移到 0.3（决定 24）。
4. 即 KD-33，负责人选 (b)（决定 22）。

## X6 核查

- 实现剖析的对照稿认为 X6（binary64）在当时规划的功能阶段没有消费者。核查（工件 `casxi-cas/scratch/x6-consumers/result.json`）认为不成立，理由见 ADR-0024 决策 16；冻结树的 binary64 模块没有用户入口（`expect(dead_code)`），“没有调用者”只对旧 0.5 地基阶段成立。
- 处置：负责人决定 12（标量在 0.3，X6-MAT 在 0.6 开头）与决定 22（首个生产调用者是锁定 `v0.3.0` 的 `krepi/0.1/F06/T01`，回退条件删去）。

## 未做

- casxi-cas 的注释标签 `legacy/2026-11-05`（指向 `f2d2fba`）在 ADR-0024 合并后经负责人授权再打；README 与 AGENTS 顶部的冻结说明 PR 同样待授权。此后 casxi-cas 不再合并改动。
- kalyx 的 `v0.1.0` 在阶段门满足时打，即 R02 锁定。
- kalyx、krepi、kosmo 与 casxi-cas 都没有改动。

## 检查

PR head 上：`scripts/check-docs.py` PASS（kalyx 3 个里程碑、12 个任务、链深 11）；`scripts/test_*.py` 5 个全部 OK；`git diff --check` 无输出。

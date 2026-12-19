---
kind: plan-change
date: 2026-12-19
tasks: [kosmo/0.2/F06/T01]
baseline: [koine@4f6b3691, kosmo@cafedb5c]
resolves: [UD-131, OD-U130]
---

# 计划变更记录：Wave 9 开工前变更（`UD-120` `UNSUP-07` 与 `UD-131` CI 表对账）

- 日期/时区：2026-12-19（America/Los_Angeles；负责人决定 `OD-U130` 作于 UTC `2026-12-19T21:36:21Z`）。
- 性质：负责人批准的开工前计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）；照读法表 TS-06 kosmo 一格本记录即迁移对照，按 TS-03 不计入任何任务预算（0 PR 预算）。
- 依据：
  1. 前置决定 `OD-U119` A2（[0.2 阶段状态](../../projects/kosmo-0.2.md#已决定)，回答文件 `owner-answers-kosmo-20261215T2238Z.json`）：登 `UD-120`，保留 `UNSUP-07`（`CapsChanged`）不支持测试，待 `kosmo/0.2/F06/T01` 开工前经计划变更明确承接归零（不新增 `F01/T01` 移交边）。
  2. 前置决定 `OD-U129`（[0.2 阶段状态](../../projects/kosmo-0.2.md#已决定)，回答文件 `owner-answers-kosmo-20261218T1348Z.json`）：整阶段 CI 表统一对账留待既有 `UD-131`（OPEN）在 `kosmo/0.2/F05/T01`、`kosmo/0.2/F06/T01` 开工前统一处置。
  3. 本次批准 `OD-U130`（回答文件 `artifacts/kosmo/owner-answers/owner-answers-kosmo-20261219T2136Z.json`，SHA-256 `a19463681c8d1e67e6a25a157aa614dd28b81ac57f96b551b6ae58f7025ebd3d`）：
     - Q1（`q-30-1`，所选推荐项 A）：批准 `UD-120` 开工前计划变更，扩充 `koine@4f6b3691:plans/kosmo-0.2.md:395` `kosmo/0.2/F06/T01` D1 明确换掉 `kosmo/0.2/F01/T01` 的 `UNSUP-07`（`CapsChanged` 动态输出变更订阅），不新增 L6 trait 方法、不新增依赖或跨里程碑移交边、0 PR 预算、带护栏 9 检查；`UD-120` 改归 `kosmo/0.2/F06/T01`（仍 `OPEN`，待 `F06/T01` 开工转 `ABSORBED`、关闭转 `RESOLVED`）。
     - Q2（`q-30-2`，所选推荐项 A）：随 `UD-120` 同 PR 做整阶段 CI 表计划变更对账（0 PR 预算），以 `kosmo@cafedb5c` 慢档 `844.38 s` 为统一对账基点重校 `plans/kosmo-0.2.md#ci-时间` 各桶（纳入 `xtask 161.08 s`、`desktop_probe 113.84 s`、`layout 47.57 s` 现状并注明按题面估算的快慢档约 `1.55x` 差异〔题面同树快档参考约 `540 s`，`cafedb5c` 无同树快档收据〕；保持单步 `<= 200 s`、`< 960 s` 登记线 / `< 1,200 s` 硬限），`UD-131` 置 `RESOLVED`，`F05/T01` 与 `F06/T01` 按新表冻结剩余份额并控制新增集成测试二进制数量。
     - （同份回答文件 `q-30-3` 属审查与复核工具账号选择，不涉计划/范围，比照 `OD-U122` 先例不录为计划变更项。）
- 基线：`koine@4f6b3691`、`kosmo@cafedb5c`（主干慢档 CI run `50308582490`，镜像 `20261213.212.1`，收据 `artifacts/kosmo/0.2-f04-t01/ci-main-b2-receipt/check-receipt-cafedb5cebdc333f50e409a40d23d0270f0883c8-1/check-receipt.json`：`844.377 s`，含 `xtask 161.081`、`display 59.968`、`display_probe 46.105`、`framework 136.931`、`framework_probe 123.604`、`desktop 47.818`、`desktop_probe 113.836`、`test-hooks+test-capture 22.861`〔`16.395+1.232+5.234`〕、`clippy 72.361`、`layout 47.565`、其余步 `12.243` 及 `test` 步外开销 `0.004`；同镜像历史快档收据 `kosmo@75509dfb`〔run `50120729620`，tree `fdab06d8`〕为 `492.517 s`，与 `cafedb5c`〔tree `aecdb8d7`〕不同树，两者比值约 `1.71x`）。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@4f6b3691:plans/kosmo-0.2.md:395`（`kosmo/0.2/F06/T01` D1） | `D1：Output 的语义与客户端事件；增删输出时视图与焦点按规则迁移，用例在开工记录冻结共 K 例；输出数的上限（恰在上限与超出上限各 1 例，RB）` | `D1：Output 的语义与客户端事件，经显示服务器后端接通动态输出变更订阅，换掉 kosmo/0.2/F01/T01 的“不支持”（UNSUP-07 CapsChanged，不新增 L6 trait 方法、不新增验收依赖或跨里程碑移交边；见计划变更）；增删输出时视图与焦点按规则迁移，用例在开工记录冻结共 K 例；输出数的上限（恰在上限与超出上限各 1 例，RB）` | 负责人 2026-12-19（`OD-U119` A2、`OD-U130` A1） |
| `koine@4f6b3691:plans/kosmo-0.2.md:491-511`（`### CI 时间`） | 仅列 `0849fab9` 基线与原计划（`desktop_probe 70`、`xtask 92`、`test-hooks 20`、`layout 28`，原作业合计约 `882 s`） | 保留 `0849fab9` 基线列，增 `kosmo@cafedb5c` 慢档 `844.38 s` 对账列并重校慢档计划：`display 95`、`display_probe 60`、`framework 190`、`framework_probe 130`、`desktop 60`、`desktop_probe 136`、`xtask 170`、`test-hooks`（含 `test-capture`）`26`、`clippy 85`、`layout 52`；注明分桶上限之和 `1,004 s` 不得同时占满、`cargo xtask check` 目标 `<= 940 s`（`< 960 s` / `< 1,200 s`、单步 `<= 200 s`），冻结剩余慢档份额：`F05/T01 <= +45 s`、`F06/T01 <= +38 s`、`F08/T00 <= +5 s`（`844.38 + 88 = 932.38 s < 960 s`）；明示收尾行（`F08/T00` D6）对照 `F00/T02` D5 基线与本对账表 | 负责人 2026-12-19（`OD-U129`、`OD-U130` A2） |
| [0.2 阶段状态](../../projects/kosmo-0.2.md)（`koine@4f6b3691:progress/projects/kosmo-0.2.md:3`、`:42`、`:44`、`:46`、`:92`、`:102`、`:105`） | 更新时间 `2026-12-18`；`F04/T01` 状态行写 `[UD-131](#发现登记) OPEN`；`### 已决定` 止于 `OD-U129`；`UD-120` 承接 `—`、`UD-131` 为 `OPEN`；`F05/T01`、`F06/T01` 说明为 `未开工` | 更新时间改 `2026-12-19`；`F04/T01` 状态行改为 `[UD-131](#已处置) RESOLVED`；增 `OD-U130` 至 `### 已决定`；`UD-131` 转 `RESOLVED` 移入 `### 已处置`（保留原 `建议归属` 并追加结案句，`承接任务` 保持 `—`）；`UD-120` 维持 `OPEN`、更新 `建议归属` 并改归 `承接任务` 为 `kosmo/0.2/F06/T01`；`F05/T01` 与 `F06/T01` 状态行链接本计划变更（维持 `PLANNED \| NOT RUN`，不改 `## 下一步` 与 `## 里程碑`） | 同上 |

- 已结案任务 `kosmo/0.2/F01/T01` 与其冻结数据文件 `progress/data/kosmo-0.2/f01-t01-d2.tsv` 保持原样不改（[TS-05](../../../docs/governance/task-scoping.md#任务行)）。
- 不新增依赖边、不新增跨里程碑移交（`kosmo/0.2/F01/T01` 已是 `kosmo/0.2/F06/T01` 传递前置，`F06/T01` 维持 3 项跨里程碑移交不变）；不改推进队列、任务数（22 行）、PR 预算（59 个）与 `plans/kosmo.md` 共享条文（`kyto` 0 影响）。

## 旧新对照

无：不改任务编号、不拆分、不取消，0 新增依赖或跨里程碑移交边，0 PR 预算变更。`UD-120`（`UNSUP-07` `CapsChanged` 替换责任）维持 `OPEN`、改归 `kosmo/0.2/F06/T01`（待开工记录转 `ABSORBED`、关闭转 `RESOLVED`，0 新增 L6 trait 方法）；`UD-131`（0.2 阶段 CI 表对账）随本记录转 `RESOLVED`。

## 核对

- 依赖图（[护栏 9](../../../plans/kosmo.md#护栏)）：Python 脚本核对 22 个任务无环（`0 cycles`）；全图最长依赖链深 `8 <= 12`，当前 3 个未完成任务（`F05/T01`、`F06/T01`、`F08/T00`）最长未完成依赖链深 `2 <= 12`（`F05/T01 → F08/T00`、`F06/T01 → F08/T00`）；全表跨里程碑移交最大值 `3 <= 3`（`F06/T01` 等 7 项保持 3 项不变）；`BLOCKED` 任务 `0` 个；检查点 `v0.2.0` 22 项与推进队列 `1–22` 一致且每项依赖均先于自身。
- 抽取器与体量：`atlas ci-extract` 退出码 `0`，`unregistered warnings: 0`、`stale rows: 0`、`rows with an undefined finding: 0`、`0 problem(s)`、`active-slot-mismatch = 0`（日志存于项目组工件目录 `artifacts/kosmo/0.2-wave9/review/atlas-w9-pc-check.log`）；本记录字节数 `<= 8,192` B（TS-19）。

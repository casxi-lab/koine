---
kind: plan-change
date: 2026-12-23
tasks: [kosmo/0.3/F02, kosmo/0.3/F02/T02, kosmo/0.3/F02/T05, kosmo/0.3/F03/T02, kosmo/0.3/F04/T00, kosmo/0.3/F06/T01, kosmo/0.3/F07/T01, kosmo/0.3/F07/T02, kosmo/0.3/F07/T04, kosmo/0.3/P00/T00]
baseline: [koine@386dd02e, kosmo@af96e3ed]
findings: [UD-148, UD-149]
resolves: [OD-U139, OD-U142, OD-U143, OD-U145]
reviews: [{round: 1, role: review, commit: koine@91a406c65e83fd6d70c15c7f26221a29670c8080, verdict: changes, sha256: ad888af18d2eed028d7725357b1a7a3e4694fce814d4ee639bc172927d9c0c3e, pr: koine#1618}]
artifacts: [progress/data/kosmo-0.3/partial-redraw-plan-change.tsv]
artifact_rows: {progress/data/kosmo-0.3/partial-redraw-plan-change.tsv: 66}
artifact_sha256: {progress/data/kosmo-0.3/partial-redraw-plan-change.tsv: 7a8baac31876bac2657dea7fcfff28f43d3e9753616557efdf3096ba6348a903}
---

# 计划变更记录：加 `kosmo/0.3/F02/T05` 局部重画，并照补充 ADR 改 7 行判据

- 日期/时区：2026-12-23（America/Los_Angeles）
- 性质：负责人批准的计划变更（TS-06），由项目会话做；按 TS-03 不计任务预算。要改的任务都没有开工，不重开判据，也不改冻结的分母
- 依据：
  - OD-U143，回答文件 `kosmo/owner-answers/owner-answers-kosmo-20261223T1022Z.json`，SHA-256 `f7457c8990964146221d11cc1e423f8a742cf773447b0116249045108d8eef70`，负责人所选：“批准，合成一个任务”
  - 同一 PR 对齐另外三项决定：OD-U139（活动位 6 个）写进阶段计划；OD-U142（ADR 改正之后可再核对 1 次）与 OD-U145（级 0 的其他种类也可以，与 OD-U143 同一份回答文件）写进交付计划的评审分级
  - 发现 UD-145、UD-146，与 `kosmo/0.3/F00/T01` 写 ADR 时查出的判据冲突
- 基线：koine@`386dd02e`、kosmo@`af96e3ed`

## 为什么

1. **计数门现在过不了。** `kosmo/0.3/P00/T00` D3 的 (1) 与 (7) 限制按一键、光标闪一次要重画的像素，而框架的更新区域只有整面或没有（`kosmo@af96e3ed:framework/ui/src/round.rs:1249-1297`；动画节拍一处在 `kosmo@af96e3ed:framework/ui/src/shell.rs:462-515`）。0.3 没有哪一行做这件事（UD-146）。
2. **键盘溢出后窗口以为自己还有焦点。** 显示后端收到溢出事件什么也不做（`kosmo@af96e3ed:framework/backend-display/src/lib.rs:1091`），与架构页的客户端规则不合（UD-145）。后果比登记时写的轻：重复按键由服务器停；留下的是光标照闪，前后几次编辑仍算作同一步撤销。
3. **两件放在一行。** 溢出时服务器丢弃一帧的通知也会丢（`kosmo@af96e3ed:display/server/src/session.rs:8632-8641`）。今天下一次改动画整面，会自己补上；只画变了的部分以后，那一块会一直是旧画面。所以溢出之后每个窗口必须先整面画一次，这一条先做。桌面外壳有几处直接调用一轮函数，会丢掉前一轮的帧（`kosmo@af96e3ed:desktop/shell/src/overlay.rs:1873-1938`），也因此一起改。
4. **公式 (1) 原文不总成立。** 有当前结果时按第一键，结果行也变；在函数调用里，提示会出现或消失；作业在跑时有进度动画。所以写明起始状态，并取按键前后两个盒的并集。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [0.3 阶段计划](../../../plans/kosmo-0.3.md) `kosmo/0.3/F02/T05` | 没有 | 新增一行：M，≤3 PR，级 1，A0，依赖 `kosmo/0.3/F00/T02`，排第 24 位；其后七位各加 1 | OD-U143 |
| `kosmo/0.3/P00/T00` | D3 (1) 不超过输入行的矩形；(7) 不超过光标矩形外扩 1 像素 | (1) 写明起始状态，取按键前后两个盒的并集；(7) 写明主窗口没有帧；依赖加 `kosmo/0.3/F02/T05` | OD-U143 |
| `kosmo/0.3/F02/T02` D1、`kosmo/0.3/F06/T01` D3 | 14 处排版规则都在 `kosmo/0.3/F02/T02` 测 | 11 处在本行，断行在 `kosmo/0.3/F06/T01`，另两处 0.3 不画 | OD-U143 |
| `kosmo/0.3/F03/T02` D2、`kosmo/0.3/F04/T00` D1 | 第一个槽位、第一个空槽位 | 加“（按参数次序）” | OD-U143 |
| `kosmo/0.3/F07/T01` D6 | 用时都按 kalyx 默认限额量 | 近似作业按补充 ADR 写定的近似限额量 | OD-U143 |
| `kosmo/0.3/F07/T02` D3 | 被取消、超时、超限的定义不改上下文 | 分提交之前与提交之后：之后的照旧生效，可以撤销一次 | OD-U143 |
| `kosmo/0.3/F07/T04` D1 | 每条成功的结果都存值编码 | 只存得到值的结果 | OD-U143 |
| 规模 | 30 个任务、78 个 PR，做计划变更的线 117 | 31 个、81 个，线 121；任务数比每版 30 个的指引多 1 个 | OD-U143 |
| [ADR-0045](../../../docs/decisions/0045-kosmo-framework-rendering-determinism.md) “后续变更” | 决策 2 第 6 遍“对更新区域生成显示列表”没有注记 | 加一句读法：这一遍之内先生成整份列表，再比较得出更新区域；正文、八遍的先后与接口不改 | OD-U143 |
| [目标全集](../../../plans/kosmo-target-scope.md) IF-23 一行 | UD-125 第 1–2 项仍 OPEN | 已由 `kosmo#116` 改齐 | `kosmo/0.3/F00/T00` 的登记 |
| 两份 ADR 的送审 | 一起送负责人 | 各自写完就送 | OD-U143 |
| 阶段计划的活动位与走法 | N=3 | N=6 | OD-U139 |
| [交付计划](../../../plans/kosmo.md) 级 0 | 1 轮、1 个视角 | 改正之后可由原审查者再核对 1 次 | OD-U142、OD-U145 |

逐处见 [附表](../../data/kosmo-0.3/partial-redraw-plan-change.tsv)。目标全集的落点不改：更新区域属 G01，0.1 已交付它的类型与各层的局部重画，这一行补上“算出区域”一步。

## 发现

- UD-145、UD-146 合并之后改归 `kosmo/0.3/F02/T05`，由它的开工记录纳入；UD-87 仍由 `kosmo/0.3/P00/T00` 承接。
- 核对源码时新登记两条，都不并进这一行：UD-148（溢出时丢掉的弹出窗口关闭通知）、UD-149（被节流跳过的动画节拍）。

## 旧新对照

新增 `kosmo/0.3/F02/T05`。没有拆分、取消或改号；推进队列第 24–30 位顺延为第 25–31 位。

## 核对

- 脚本重算（护栏 9）：31 行，无环，链深 11（上限 12），跨里程碑移交最多 3 项，队列位次全部合依赖，图中的边与依赖列一致；PR 合计 81，`v0.3.0-dev.1` 25 行、67 个，前 14 位合计仍是 36。
- 审查：级 0，1 人 1 轮，看 koine@`91a406c65`，结论为要改：中 3、低 8、建议 2，全部采纳。报告在工件目录 `kosmo/0.3-line/plan-change-1/review/`；抽取器的结果写在 PR 正文。
- 告知：krepi、kalyx、kyto、krino 与 koine 的项目会话，写台账 `notice.send`。没有别的项目按位次引用 kosmo 0.3 的行。

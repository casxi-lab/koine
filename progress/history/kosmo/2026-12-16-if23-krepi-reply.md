---
kind: reply
date: 2026-12-16
prs: [koine#1299]
findings: [UD-125]
---

# krepi 0.1 会话对 IF-23 0.2 再登记意见的收悉与发现登记

- 日期：2026-12-16（America/Los_Angeles）。
- 来源：`kosmo/0.2/F01/T00` 开出 koine#1299 在 [目标全集接口表](../../../plans/kosmo-target-scope.md#与-krepikalyx-的接口) 登记 `IF-23` 0.2 `v0（暂定）`（固定提交 `kosmo@4902094cf7e0673df38898dc8e7a3dee6f49d468:docs/features/display/proto.md`）并向 krepi 0.1 项目会话发出 D6 告知后，对方于 2026-12-16T06:25Z 复核并反馈三项须在 `krepi 0.2` 实例化之前闭环的需求与文档对齐事项（koine#1299 其后合入 `koine@a0051c65`；原文归档于项目组工件目录 `kosmo/0.2-f01-t00/notices/krepi-reply-if23-1299.md`，对方核对明细 `krepi/if23-1299/findings.md`）。
- 性质：跨项目意见收悉与发现登记；不改任务行、判据、依赖或推进队列，仅在 [0.2 阶段状态](../../projects/kosmo-0.2.md#发现登记) 新增 [UD-125](../../projects/kosmo-0.2.md#发现登记)（中），并在本轮开工提问（`owner-answers-kosmo-20261216T0759Z.json` Q3）获负责人确认单开本记录登记。

## 对方确认一致的部分

krepi 0.1 会话确认 koine#1299 作为 `IF-23` 0.2 登记本身无问题且不阻塞合并；内存对象只随 `CreateBuffer`（需求 60）、对端身份来自认证端点（需求 55）、剪贴板全内联、`Capture` 0 消息与 `Session` v2 重连（需求 43）均与 krepi 已承接内容相符；需求 61 仍按原约定在 `krepi 0.2` 实例化时问。

## 三项待对齐事项（登记为 UD-125）

1. **帧上限与需求 56 不合**：`Session` v2 的 `MAX_FRAME_V2 = 8_192 B`（[ADR-0090](../../../docs/decisions/0090-kosmo-display-framework-02-supplement.md) `DEC-04 (a)`）超出 krepi 承接的需求 56（`koine@8cb9220f:plans/krepi-target-scope.md:555` 仍写帧长至多 512 字节），且 kosmo 交给 krepi 的需求文档在同一提交仍写 512 字节（`kosmo@4902094c:docs/requirements/display-and-devices.md:437`）。需先更新 kosmo 需求文档该条（写明 `Session` v2 上限 8,192 B 及仅 `Clipboard` 相关两消息超 512 B）并按“kosmo 逐版更新需求时改这张表”更新 krepi 需求表，供 krepi 0.2 实例化定帧槽大小与记账（如引发传输要求调整，走 ADR-0090 复核条件 3）。
2. **事件环保留槽总数 `R`**：`Session` v2 与外壳会话新增必达事件（`Session.Lost`、`Clipboard.SnapshotData` 与 9 个外壳扩展事件）仅写 `R`“扩展”而未给出具体帧数（`kosmo@4902094c:docs/architecture.md:2705-2714`、`kosmo@4902094c:docs/features/display/proto.md:389-395`）。需求 59（`koine@8cb9220f:plans/krepi-target-scope.md:558`）的容量与记账需要该数，需在需求文档或协议文档写明普通会话与外壳会话各自最大帧数。
3. **kosmo `docs/architecture.md` 内部不一致**：`kosmo@4902094c:docs/architecture.md` 仍有 5 处仅写 `MAX_FRAME`（512 B；对方列出 4 处，另补线格式规则 1）：错误表 `TooLong` 一行（`:2536`）、线格式规则 1（`:2572`）与规则 5（`:2599-2600`）、传输规则 11（`:2731-2734`）及主机传输表 `Frame boundaries` 一行（`:4313`），与 `proto.md`、客户端传输端口及一致性需求 19 的 8,192 B 口径不齐，须在协议 v0 冻结前改齐。

## 处置计划与回执

- 已于 2026-12-16T06:26Z 向 krepi 0.1 项目会话回执收悉；本记录合并后再次告知对方 [UD-125](../../projects/kosmo-0.2.md#发现登记) 编号与合并提交。
- 期限：不晚于 `krepi 0.2` 实例化之前完成 kosmo 需求文档与 `docs/architecture.md` 更新及 krepi 需求表同步，由后续专项计划变更或 `kosmo/0.2/F08/T00` 前置承接闭环。

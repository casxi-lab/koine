---
kind: plan-change
date: 2026-12-12
task: krepi/0.1/F03/T05
findings: [KD-358]
resolves: [OD-K71]
---

# 计划变更记录：krepi/0.1/F03/T05 批 3 中 TC09、TC32 在 CI 的 QEMU 上的读法

- 日期/时区：2026-12-12（America/Los_Angeles）；负责人的回答 `krepi-413`（回答文件在协调会话工件目录 `artifacts/krepi/answers/`，不入库）。
- 性质：负责人批准的计划变更（TS-06），在批 3 进行中、krepi PR 开出之前，单独一个 koine PR，不计预算（TS-03）。任务行、判据、分母、依赖与推进队列都不变，所以 YAML 头不写 `tasks`。本记录即迁移对照（[读法表](../../../docs/governance/task-scoping.md#读法表) TS-06）；开工记录不追加，理由同 [批 3 之前的计划变更](2026-12-12-f03-t05-b3-plan-change.md)。
- 依据（登为 OD-K71，都是推荐项；未选项见 OD-K71）：批 3 实现者的设计备忘报停止条件 7（`koine@672da470:progress/history/krepi/2026-12-11-f03-t05-start.md:121`）两处，两个反驳者独立核实都不能推翻，见“核实”。`krepi-413` 第 1 题 TC09 选计划变更改读法，第 2 题 TC32 选改读 `DBGDTRRX_EL0`。
- 基线：koine@`672da470`；krepi@`dd66251`（只读）。
- 审查：照 KP“审查”表决定记录一行，本会话起草；复核者（强）、确认者（轻）的结论写在 PR 中。

## 核实

CI 的 QEMU 是 Ubuntu noble 的 `qemu-system-arm` 1:8.2.2+ds-0ubuntu1.20（运行 48990395082 的 qemu boot suite 作业所装），以 `-accel tcg,thread=single -cpu cortex-a76` 运行（`krepi@dd66251:xtask/tests/qemu.rs:135–140`）。该包对 `target/arm` 只有一个无关的补丁。

- **TC09**：QEMU 的 `gen_check_sp_alignment()` 只有注释、不生成检查，v8.2.2（`target/arm/tcg/translate-a64.c:1331–1342`）与 master 都是这样。SP 不按 16 对齐时以 SP 为基址的 load 不陷入，QEMU 永远不出 EC 0x26。PC 对齐（TC08、TC20）有实现，不受影响。
- **TC32**：v8.2.2 的 `target/arm/debug_helper.c` 在 op0=2、op1=3、CRn=0 下只有 CRm=1（`MDCCSR_EL0`，:959–962）与 CRm=5（名为 “DBGDTR_EL0”，实为 `DBGDTRRX_EL0`/`DBGDTRTX_EL0` 的编码，:977–981），都受 `access_tdcc` 约束。
  - 架构上 `DBGDTR_EL0` 的编码 (2,3,0,4,0) 在 8.2.2 上不存在，EL0 读它是未定义指令，EC 0x00。
  - 读 `DBGDTRRX_EL0` (2,3,0,5,0) 在 `MDSCR_EL1.TDCC` 为 1 时陷入，EC 0x18，在 8.2.2 与 master 上都一样。
  - CRm=4 由 QEMU 提交 655659a74a36 加入，在 v10.0.3 与 v10.1.0 中发布，8.2.x、9.2.x 都没有回移。本机的 11.1.2 有它，所以本机通过不能替 CI 作证。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [表 TC](../../data/krepi-0.1/f03-t05-checks.tsv) 的 TC09 与 D2 的计数（开工记录 :81） | QEMU virt 的测试镜像 E2 以 SP 为基址、SP 不按 16 对齐的 load，取 `SpAlignment`；D2 计 11/11 | 表与原文不改，TC09 读作以下三点：<br>• QEMU virt 做不出这一类，TC09 的类与原因由批 1 起已在 CI 上跑的主机测试 `krepi@dd66251:kernel/src/address_space/tests/classes.rs:31`（EC 0x26 归 `SpAlignment`、原因 `Alignment`）承担；<br>• E2 不出这一行，这一类的记录行（向量号、ESR、ELR、FAR）与“该进程不再运行”在 QEMU 上不实测，由 Pi 5 补（KD-358）；<br>• D2 照此计 11/11，批 3 记录写明 TC09 依据本读法 | `krepi-413` 第 1 题 |
| 写定第 9 条第 3 项（开工记录 :67）、停止条件 9 与 FM11 | AS、ASR 中只改因代码入库而不实的句子 | 原文不改，另加两处除外，都在 FM11 的 `docs/` 之内，规模上限不变：<br>• AS 测试义务中十类各取一次的一条（`krepi@dd66251:docs/domains/memory/address-space/contract.md:1140–1150`）；<br>• ASR 的 ASP-R11 的判据与证据（`krepi@dd66251:docs/domains/memory/address-space/requirements.md:318–334`）。<br>两处都写明三点：QEMU virt 不做 SP 对齐检查；这一类在 QEMU 上由主机分类测试覆盖；Pi 5 的板上运行补实测（planned） | `krepi-413` 第 1 题 |
| 表 TC 的 TC32（第 7 条，开工记录 :62） | 读 `DBGDTR_EL0`；EC 0x18，原因类 `TrappedAccess` | 表与原文不改，触发读作 EL0 读 `DBGDTRRX_EL0`（`mrs`，(2,3,0,5,0)），期望不变。<br>• 它与 `DBGDTR_EL0` 同在 AS 的 EL0 controls 表 `MDSCR_EL1` 一行（`krepi@dd66251:docs/domains/memory/address-space/contract.md:862`），D5 仍照该表。<br>• D2、D3 的 `TrappedAccess` 用 `CNTP_CTL_EL0`、`PMCCNTR_EL0`，第 7 条“用不同的寄存器”仍成立。<br>• AS 测试义务 :1158–1160 的 “`DBGDTR_EL0`” 改为 “a register of the debug communications channel”，计入 FM11；AS :862 不改，它对硬件成立（KD-358） | `krepi-413` 第 2 题 |
| 停止条件 7（开工记录 :121） | 登记发现，停在该项 | 这两项照上三行处置，KD-358 即该条的发现；批 3 继续，krepi PR 在本记录合并之后才合并 | `krepi-413` |
| [F03 状态](../../projects/krepi-0.1-f03.md)、[0.1 状态](../../projects/krepi-0.1.md) | — | 随改：<br>• 状态行链接本记录；<br>• 已决定加 OD-K71；<br>• 发现登记加 KD-358；<br>• “下一步”不变 | 规则推出 |

## 变更后的判定

- 判据、分母与预算不变：krepi ≤4 PR，用 2；批 3 勾 D1、D2、D3、D5、D6；D2 11/11、D5 4/4 照上表读。
- 表 FM 不变：AS、ASR 的改动在 FM11 之内，约 10 行；E2 少一行触发，FM10 的估计不变。
- 不改 CI、套件判定、工具链或 QEMU 的版本。把 CI 的 QEMU 升到 ≥10.0.3 不在本任务之内（`krepi-413` 第 2 题未选）。

## 发现登记的改动

- KD-358（中，新）：CI 的 QEMU 上做不出两例。
  - 一例是 SP 对齐故障，TCG 不做这项检查。
  - 另一例是 EL0 读 `DBGDTR_EL0` 的陷入：8.2.2 没有这个编码，这条要 QEMU ≥10.0.3 才有。
  - 所以 AS 的 `SpAlignment` 一行（`krepi@dd66251:docs/domains/memory/address-space/contract.md:571`）、:862 对 `DBGDTR_EL0` 的陷入，以及 ASP-R11 的 `SCTLR_EL1.SA0`，在 QEMU virt 上都没有实测。
  - 建议归属 `krepi/0.1/F05/T02`，由 Pi 5 HIL 补这两例，开工时纳入或拒绝。

## 旧新对照

无：编号、拆分、取消与推进队列都不变。

## 核对

依赖图（KP 护栏 9）与活动位见 PR 正文。

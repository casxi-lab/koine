---
kind: plan-change
date: 2026-12-12
task: krepi/0.1/F03/T05
tasks: [krepi/0.1/F03/T05]
findings: [KD-358, KD-359]
resolves: [OD-K71]
reviews:
  - {round: 1, role: review, commit: koine@00bbfe78, verdict: changes, sha256: 9d67f84a0f017e2dee5a6e1cf44974aea56c8a9e922019ae4bb884cfbd0e2044}
  - {round: 1, role: verify, commit: koine@18b0292e, verdict: pass, sha256: 7af7c2b25d19b5cdf87d7fcad876ffb82624a7bdfcc03b89af7cd195a1cbced1}
---

# 计划变更记录：krepi/0.1/F03/T05 批 3 中 TC09、TC32 在 CI 的 QEMU 上的读法

- 日期/时区：2026-12-12（America/Los_Angeles）；负责人的回答 `krepi-413`（回答文件在协调会话工件目录 `artifacts/krepi/answers/`，不入库）。
- 性质：负责人批准的计划变更（TS-06），在批 3 进行中、krepi PR 开出之前，单独一个 koine PR，不计预算（TS-03）。
  - 改写判据一处：任务行 D2 原文要“每类 1 个 QEMU 用例，记录 ESR、ELR、FAR”，现在 `SpAlignment` 一类以主机测试作证据，不在 QEMU 上出例。这是 TS-06 所说经负责人批准的改写，所以 YAML 头写 `tasks`，阶段计划 D2 后加一句并链接本记录（先例：F03/T00 的 [批 2 之前的计划变更](2026-12-02-f03-t00-plan-change.md)）。
  - 分母、依赖、预算与推进队列都不变。D2、D5 都还没有勾，所以不写 `criteria_reopened`。
  - 本记录即迁移对照（[读法表](../../../docs/governance/task-scoping.md#读法表) TS-06）。冻结判定的读法以本记录为准（[开工记录](../../../docs/governance/metadata.md#开工记录) 中“开工记录合并之后的计划变更”一段）。开工记录不追加，理由同 [批 3 之前的计划变更](2026-12-12-f03-t05-b3-plan-change.md)。
- 依据（登为 OD-K71，都是推荐项；未选项见 OD-K71）：
  - 批 3 实现者的设计备忘报停止条件 7（`koine@672da470:progress/history/krepi/2026-12-11-f03-t05-start.md:121`）两处，两个反驳者独立核实都不能推翻，见“核实”。
  - `krepi-413` 第 1 题 TC09 选计划变更改读法，第 2 题 TC32 选改读 `DBGDTRRX_EL0`。
  - 第 2 题要另登的发现与第 1 题合登 KD-358：两者同为 CI 的 QEMU 的局限，承接相同。
  - 复核另查出 `krepi/0.1/F04/T05` D4 同受影响，登 KD-359。
- 基线：koine@`672da470`；krepi@`dd66251`（只读）。
- 审查：照 KP“审查”表决定记录一行，本会话起草。复核者（强，对准 `00bbfe78`）结论改后可合并，中 2（R1 D2 的改写要照实写明，R2 漏了 F04/T05 D4）、低 8，都已改入（`18b0292e`）；确认者（轻，对准 `18b0292e`）CONFIRMED，另报低 1（`reviews` 键未写），补在本提交。

## 核实

CI 的 QEMU 是 Ubuntu noble 的 `qemu-system-arm` 1:8.2.2+ds-0ubuntu1.20（运行 48990395082 的 qemu boot suite 作业所装），以 `-accel tcg,thread=single -cpu cortex-a76` 运行（`krepi@dd66251:xtask/tests/qemu.rs:135–140`）。该包对 `target/arm` 只有一个无关的补丁。

- **TC09**：QEMU 的 `gen_check_sp_alignment()` 只有注释、不生成检查，v8.2.2（`target/arm/tcg/translate-a64.c:1331–1342`）与 master 都是这样。
  - SP 不按 16 对齐时以 SP 为基址的 load 不陷入，QEMU 的 TCG 永远不出 EC 0x26。KVM、HVF 下由硬件检查，但 CI 钉的是 TCG。
  - PC 对齐（TC08、TC20）有实现，不受影响。
- **TC32**：v8.2.2 的 `target/arm/debug_helper.c` 在 op0=2、op1=3、CRn=0 下只有 CRm=1（`MDCCSR_EL0`，:959–962）与 CRm=5（名为 “DBGDTR_EL0”，实为 `DBGDTRRX_EL0`/`DBGDTRTX_EL0` 的编码，:977–981），都受 `access_tdcc` 约束。
  - 架构上 `DBGDTR_EL0` 的编码 (2,3,0,4,0) 在 8.2.2 上不存在，EL0 读它是未定义指令，EC 0x00。
  - 读 `DBGDTRRX_EL0` (2,3,0,5,0) 在 `MDSCR_EL1.TDCC` 为 1 时陷入，EC 0x18，在 8.2.2 与 master 上都一样。
  - CRm=4 由 QEMU 提交 655659a74a36 加入，在 v10.0.3 与 v10.1.0 中发布，8.2.x、9.2.x 都没有回移。本机的 11.1.2 有它，所以本机通过不能替 CI 作证。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| 任务行 D2（`koine@672da470:plans/krepi-0.1-f03.md:17`）、[表 TC](../../data/krepi-0.1/f03-t05-checks.tsv) 的 TC09 与 D2 的计数（`koine@672da470:progress/history/krepi/2026-12-11-f03-t05-start.md:81`） | 每类 1 个 QEMU 用例，记录 ESR、ELR、FAR；TC09 由测试镜像 E2 以 SP 为基址、SP 不按 16 对齐的 load 取 `SpAlignment`；D2 计 11/11 | 任务行 D2 末尾加一句并链接本记录。表与开工记录不改，TC09 读作以下三点：<br>• QEMU virt 做不出这一类，TC09 的类与原因由主机测试 `krepi@dd66251:kernel/src/address_space/tests/classes.rs:31` 承担（EC 0x26 归 `SpAlignment`、原因 `Alignment`），批 1 起 CI 已在跑；<br>• E2 不出这一行，这一类的记录行（向量号、ESR、ELR、FAR）与“该进程不再运行”在 QEMU 上不实测，由 Pi 5 补（KD-358）；<br>• D2 照此计 11/11，批 3 记录写明 TC09 依据本读法 | `krepi-413` 第 1 题 |
| 写定第 9 条第 3 项（同上 :67）、停止条件 9（同上 :123）与 FM11 | AS、ASR 中只改因代码入库而不实的句子 | 原文不改，另加三处除外，都在 FM11 的 `docs/` 之内，规模上限不变：<br>• AS 测试义务中十类各取一次的一条（`krepi@dd66251:docs/domains/memory/address-space/contract.md:1140–1151`），写明 QEMU virt 不做 SP 对齐检查、这一类在 QEMU 上由主机分类测试覆盖、Pi 5 的板上运行补实测（planned）；<br>• ASR 的 ASP-R11 的判据与证据（`krepi@dd66251:docs/domains/memory/address-space/requirements.md:318–334`），写明 QEMU virt 的同一局限：控制位的取值由 `krepi_arch::el0` 的主机测试（`krepi@dd66251:kernel/arch/src/el0.rs:228–235`）核对，这一类的分类由 `classify` 的主机测试覆盖，Pi 5 补实测（planned）；<br>• AS 测试义务 :1157–1160，见下一行 | `krepi-413` 第 1、2 题 |
| 表 TC 的 TC32、第 7 条（同上 :62） | 读 `DBGDTR_EL0`；EC 0x18，原因类 `TrappedAccess` | 表与原文不改，触发读作 EL0 读 `DBGDTRRX_EL0`（`mrs`，(2,3,0,5,0)），期望不变。<br>• 它与 `DBGDTR_EL0` 同在 AS 的 EL0 controls 表 `MDSCR_EL1` 一行（`krepi@dd66251:docs/domains/memory/address-space/contract.md:862`），D5 仍照该表，任务行 D5 的“调试通信寄存器”照字面成立。<br>• D2、D3 的 `TrappedAccess` 用 `CNTP_CTL_EL0`、`PMCCNTR_EL0`，第 7 条“用不同的寄存器”仍成立。<br>• AS :1157–1160 的 “`DBGDTR_EL0`” 改为 “a register of the debug communications channel”。AS :862 不改，它对硬件成立（KD-358） | `krepi-413` 第 2 题 |
| 停止条件 7（同上 :121） | 登记发现，停在该项 | 这两项照上三行处置，KD-358 即该条的发现；批 3 继续，krepi PR 在本记录合并之后才合并 | `krepi-413` |
| [F03 计划](../../../plans/krepi-0.1-f03.md)、[F03 状态](../../projects/krepi-0.1-f03.md)、[0.1 状态](../../projects/krepi-0.1.md) | — | 随改：<br>• 任务行 D2 加一句；<br>• 状态行链接本记录；<br>• 已决定加 OD-K71；<br>• 发现登记加 KD-358、KD-359，KD-158 的建议归属末尾加一句；<br>• “下一步”不变 | 规则推出 |

## 变更后的判定

- 分母、依赖与预算不变：krepi ≤4 PR，用 2；批 3 勾 D1、D2、D3、D5、D6。D2 照上表第 1 行改写后计 11/11，D5 计 4/4。
- 表 FM 不变：AS、ASR 的改动在 FM11 之内，约 10 行；E2 少一行触发，FM10 的估计不变。
- 不改 CI、套件判定、工具链或 QEMU 的版本。把 CI 的 QEMU 升到 ≥10.0.3 不在本任务之内（`krepi-413` 第 2 题未选）。

## 发现登记的改动

- **KD-358**（中，新）：CI 的 QEMU 上做不出两例。
  - 一例是 SP 对齐故障，TCG 不做这项检查。
  - 另一例是 EL0 读 `DBGDTR_EL0` 的陷入：8.2.2 没有这个编码，要 QEMU ≥10.0.3 才有。
  - 所以 AS 的 `SpAlignment` 一行（`krepi@dd66251:docs/domains/memory/address-space/contract.md:571`）、`SA0` 一行（:885）、:862 对 `DBGDTR_EL0` 的陷入，在 QEMU virt 上都没有实测。
  - 建议归属 `krepi/0.1/F05/T02`，由 Pi 5 HIL 补这两例，开工时纳入或拒绝。
- **KD-359**（高，新）：阻断 `krepi/0.1/F04/T05` D4。
  - lifecycle 契约要 QEMU 测试以 11 种故障各终止一个进程，其中就有 SP 未对齐（`krepi@dd66251:docs/domains/objects-capabilities/lifecycle/contract.md:307–310`、:323、:1065）。任务行 D4 的 11 项也含 SP 未对齐，而该任务的依赖中没有 HIL。
  - CI 的 TCG 做不出这一例，F04/T05 照契约做 D4 时必然碰到（同 KD-353 定为高的理由）。lifecycle 是别的组件的契约，本任务照停止条件 9 不改它。
  - 建议 `krepi/0.1/F04/T05` 开工时，在与开工记录同一个 PR 的计划变更中定这一项的读法（如照 OD-K71：分类由主机测试覆盖，其余故障在 QEMU 上实测终止，Pi 5 补这一例），同时改 lifecycle 契约的这两处。与 KD-158 相关。
- **KD-158**：建议归属末尾加一句，指向 KD-359，状态不变。

## 旧新对照

无：编号、拆分、取消与推进队列都不变。

## 核对

- 依赖图（KP 护栏 9）：任务行只改 D2 的文字，依赖不变。sync 读出 krepi@0.1 任务 94、链深 12、移交 3、BLOCKED 0，与 main 相同。
- 活动位：F03/T05、V02/T02、V05/T00，与“下一步”相符，没有 `active-slot-mismatch`。

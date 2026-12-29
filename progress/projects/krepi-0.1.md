# krepi 0.1 阶段：当前状态

本页是 krepi 0.1 的指向页：krepi 自 `koine/0.3/C01/T04` 的切换 PR 起以 atlas 台账为准（[台账生效表](../../docs/governance/tracking.md#台账生效表)、[指向页](../../docs/governance/metadata.md#指向页)），下列各节的内容在台账，`ledger` 分支上有同格式的[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/status.md)；页首“每周运行”一行与“版本检查点”一节是例外，照旧在本页，由每周运行记录与检查点记录的 PR 改。

- 每周运行：最新一份记录是 [2026-12-14 至 2026-12-20 的每周运行记录](../history/krepi/2026-12-15-weekly-runs.md)（查看规则见 [证明驱动开发规范](../../docs/governance/proof-development.md#常设重验豁免与金丝雀) 的“金丝雀与校准”一条）；每份新的每周运行记录在写它的 PR 中改这一行（负责人 2026-12-02 定，第 286 项，项目组工件目录 `artifacts/krepi/v01-t01/owner-answers.md`，不入库；koine 0.2 的 DD-173）。

本项目的规则、计划与目标全集（指向页不复述）：[krepi 交付计划](../../plans/krepi.md)、[0.1 阶段计划](../../plans/krepi-0.1.md)（[推进队列](../../plans/krepi-0.1.md#推进队列)）、[目标全集](../../plans/krepi-target-scope.md)。

## 里程碑

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/e/krepi@0.1)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/status.md#里程碑)）。

## 任务

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/tasks)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/status.md#任务)）；各里程碑的指向页：

- [krepi/0.1/F00 仓库与工程基座](krepi-0.1-f00.md)
- [krepi/0.1/F01 架构与安全基线（决策）](krepi-0.1-f01.md)
- [krepi/0.1/F02 启动与平台搬运（QEMU virt 与 Pi 5）](krepi-0.1-f02.md)
- [krepi/0.1/F03 内核对象核心（新存储与事务模型，按多核设计）](krepi-0.1-f03.md)
- [krepi/0.1/F04 常驻 root 与 ABI v1](krepi-0.1-f04.md)
- [krepi/0.1/F05 原生 SDK 与静态运行时](krepi-0.1-f05.md)
- [krepi/0.1/F06 作业服务与 R03](krepi-0.1-f06.md)
- [krepi/0.1/V00 证明工程、CI 门与声明](krepi-0.1-v00.md)
- [krepi/0.1/V01 FDT 有界解析与页表逻辑的规格与精化](krepi-0.1-v01.md)
- [krepi/0.1/V02 对象表的规格与精化](krepi-0.1-v02.md)
- [krepi/0.1/V03 上下文校验的规格与精化](krepi-0.1-v03.md)
- [krepi/0.1/V04 调度预算账本的规格与精化](krepi-0.1-v04.md)
- [krepi/0.1/V05 capability 的规格与精化](krepi-0.1-v05.md)
- [krepi/0.1/V06 IPC 的规格与精化](krepi-0.1-v06.md)
- [krepi/0.1/V07 等待与通知的规格与精化](krepi-0.1-v07.md)
- [krepi/0.1/V08 SVC 分派与装载复验的规格与精化](krepi-0.1-v08.md)
- [krepi/0.1/V09 创建语义的规格与精化](krepi-0.1-v09.md)
- [krepi/0.1/V10 单线程 VM 的规格与精化](krepi-0.1-v10.md)
- [krepi/0.1/V11 进程生命周期状态机的规格与精化](krepi-0.1-v11.md)

## 版本检查点

任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/krepi-0.1.md#版本检查点)；各任务的进度见台账。检查点门满足并打标签后，标签列写标签与它指向的提交，收据列链接 koine 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | `v0.1.0-dev.1`（标签对象 `ec38e760`）→ `ff01f41` | [检查点记录](../history/krepi/2026-12-02-checkpoint-v0.1.0-dev.1.md) |
| `v0.1.0-dev.2` | `v0.1.0-dev.2`（标签对象 `65824b2e`）→ `ea4f29f` | [检查点记录](../history/krepi/2026-12-23-checkpoint-v0.1.0-dev.2.md) |
| `v0.1.0-dev.3` | `v0.1.0-dev.3`（标签对象 `be8f7525`）→ `39271a1` | [检查点记录](../history/krepi/2026-12-29-checkpoint-v0.1.0-dev.3.md) |
| `v0.1.0-dev.4` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 下一步

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/e/krepi@0.1)；渲染页没有这一节，活动位见快照 [`tasks.tsv`](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/tasks.tsv) 的 `slot` 一列）。

## 待负责人决定

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/decisions)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/status.md#待负责人决定)）。

### 已决定

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/decisions)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/status.md#已决定)）。

## 发现登记

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/findings)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/status.md#发现登记)）。

### 已处置

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/findings)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/krepi-0.1/status.md#已处置)）。

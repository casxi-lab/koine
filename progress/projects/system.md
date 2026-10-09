# casxi · System：当前状态

- 更新时间：2026-10-09（America/Los_Angeles）；第二候选实机暴露空地址故障层级断言，统一修正及 L2/L3 模拟回归通过；第三候选已冻结，等待写卡和实机。
- 项目键：`system`；实现仓库：`casxi-system`；工作状态：IN PROGRESS。
- 里程碑/任务定义的唯一来源：[System 计划](../../plans/system.md)；外部 ID 与同步边界：[Linear 登记](../linear.md)。
- 实现基线：`feat/user-address-spaces` / `a058b2f1c0ee2c495e3566fef82064b135df35f0`；固定脚本事件门控、失败后采集及按域页表核对空地址故障已修正。用户库/SMP 设计约束另有未提交文档；运行证据不因文档变更扩展。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| system/M00 | COMPLETE | PASS | QEMU 启动/回显/BRK，限定模拟范围 |
| system/M01 | COMPLETE | QUALIFIED | 固定 icount/主机通过；原宿主时间派生模式 FAILED，根因待查，不代表硬件时序 |
| system/M02 | COMPLETE | PASS | QEMU 返回型 IRQ/GPR/栈/FP 禁用；不含 EL0/抢占/完整 FP 切换 |
| system/M03 | COMPLETE | PASS | 限定主机/QEMU FDT/页堆/权限，高 PA；cache-off 与低 128MiB 池 |
| system/M04 | IN PROGRESS | FAILED | 原有限探针通过；两个完整内核候选 IPC 实机失败，第三候选软件回归通过、实机待验；完整 RAM/缓存、RP1 未验 |
| system/M05 | IN PROGRESS | QUALIFIED | T00–T04 仅各自限定单核范围通过；通知、转授/回滚、共享缓冲、预算转借、一般装载/设备授权与联合门未完成 |
| system/M06 | PLANNED | NOT RUN | EL0 基础服务与恢复；实现/运行验收未开始 |
| system/M07 | PLANNED | NOT RUN | 用户态标准库与原生应用；实现/运行验收未开始 |
| system/M08 | IN PROGRESS | QUALIFIED | T00 状态所有权清单/初步审查已推进；跨核同步及 SMP 运行仍 NOT RUN |
| system/M09 | PLANNED | NOT RUN | 文档、作业与 GUI 桥接；实现/运行验收未开始 |
| system/M10 | PLANNED | NOT RUN | POSIX/GNU、shell 与 Linux 兼容；实现/运行验收未开始 |
| system/M11 | PLANNED | NOT RUN | 动态装载与插件；实现/运行验收未开始 |
| system/M12 | PLANNED | NOT RUN | 网络与 TLS；实现/运行验收未开始 |
| system/M13 | PLANNED | NOT RUN | 桌面应用框架；实现/运行验收未开始 |
| system/M14 | PLANNED | NOT RUN | Python、Lean 与运行时联合验收；实现/运行验收未开始 |

## 已执行任务

未列出的计划任务一律 PLANNED / NOT RUN。状态只覆盖下列任务定义，原 M05-E 的剩余工作迁入 T05–T08，原 E 不再另维护一份活动状态。

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| system/M04/T00 | COMPLETE | PASS | 最小 EL2/UART 三轮冷启动及新鲜回显，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T01 | COMPLETE | PASS | EL1/FDT 独立有限探针三轮，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T02 | COMPLETE | PASS | GIC/物理 IRQ/异常返回独立有限探针三轮，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T03 | COMPLETE | PASS | MMU/有界分配旧探针三轮；cache-off、32KiB 页池/8KiB 堆及高 RAM 一页，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T04 | IN PROGRESS | FAILED | 首候选调度上限 panic，第二候选空地址层级断言失败；第三候选软件回归 PASS、栈审查 QUALIFIED，待写卡、实机 NOT RUN，见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| system/M05/T00 | COMPLETE | PASS | 持久对象/诊断，见 [用户态历史](../history/system/userspace.md) |
| system/M05/T01 | COMPLETE | PASS | 动态资源/EL0 隔离限定范围，四个固定链接域、每域 88 页、每进程单线程；见 [用户态历史](../history/system/userspace.md) |
| system/M05/T02 | COMPLETE | PASS | 完整整数/TLS/FP/SIMD 上下文，限定单核，见 [用户态历史](../history/system/userspace.md) |
| system/M05/T03 | COMPLETE | PASS | 单核调度/join/四域父子总额度；受信控制器显式创建/清理，见 [调度历史](../history/system/scheduling.md) |
| system/M05/T04 | COMPLETE | PASS | Thread/Endpoint 权限、标量 ABI v0 与双字 call/receive/reply 子范围；见 [IPC 历史](../history/system/ipc.md) |
| system/M08/T00 | IN PROGRESS | QUALIFIED | 全局/管理器/栈与寄存器所有权清单及初步边界审查；锁序、跨核同步设计与验证未完成，见 [准备记录](../history/system/2026-10-09-kernel-preparation.md) |

## 当前检查点

Pi 5 两个完整内核候选均通过启动/MMU/IRQ 检查，但完整 IPC 验收没有通过：首个候选达到调度上限，第二候选在预期空地址故障返回后触发硬编码层级断言。现已按实际域页表统一检查，构建、主机与 L2/L3 正反例模拟通过；第三候选已冻结，待更新 microSD，其实机仍 NOT RUN。默认模拟使用 Cortex-A76、单 CPU 和固定 icount；历史 Cortex-A53 记录保留原配置。模拟不是 Pi 5 板级模型，也不构成硬件性能证据。

| 用途 | 精确身份 | 结果入口 |
| --- | --- | --- |
| 最新完整内核修正 | system `a058b2f`；Pi 5 build-id `f6df7231c3d7a2245bc80f57828701008377bb69` | system `artifacts/pi5-null-fault-validation/20261009T092330.802536Z/summary.json`；软件 PASS、尚未写卡，详见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| 完整内核上板准备 | system `ddf8b41`；软件准备 PASS，栈审查 QUALIFIED | system `artifacts/kernel-preparation-validation/20261009T082810.047808Z/summary.json`；详情见 [准备记录](../history/system/2026-10-09-kernel-preparation.md) |
| 最近通过真机的 MMU 探针 | system `8f6939e99f0ca8d53eccdb80845f7ca88b60ede6`；build-id `9f798944be9a790e4df21325bb6739a922ddde87` | system `artifacts/pi5-mmu-hardware/20261009T050701Z/summary.json`；仅有限探针范围 |
| 已装卡候选 | system `artifacts/pi5-kernel-boot/20261009T090726Z-964a5e57/` | 8 文件只读回读 PASS；安装收据 `artifacts/pi5-kernel-install/20261009T091115.000196Z/`；实机空地址断言 FAILED，采集 `artifacts/pi5-kernel-hardware/20261009T091324Z-bda8e55d/` |

各测试数量、ELF/raw 哈希、物理配置正反例及重建探针身份集中在 [Pi 5 历史证据](../history/system/pi5.md)。重建探针和完整内核均不继承旧制品的实机通过。现有测试仍是固定链接负载，无一般应用装载或完整服务平台，ABI 为可修改实验 v0。

有界 IPC 尚无 notification、copy/move 转授、共享 buffer、映射/IRQ/DMA 撤权排空、同步预算转借/优先级传播。用户时钟/取消接口、reply-receive 组合、每主体节点预约和控制/IPC 预留均未验；已准入操作不会因后续 capability close/revoke 自动撤回。内部控制器协调不等同于一般应用生命周期。

SMP、三语言标准库、Python/形式化/Lean、完整兼容环境与真实 CAS 性能均无新增运行证据。线程 TLS 寄存器保存不等于用户态 TLS runtime；单核预算/上下文通过不等于并行与整机性能通过。

## 硬件基线

已确认 Pi 5 8GB、27W 电源、主动散热，Waveshare USB TO TTL (D) / FT232RNL，SH1.0 接专用三针 UART、3.3V TTL 档。历史“官方 Debug Probe”已被实际型号澄清取代。最近硬件记录为 EEPROM `66f33f7e` 与默认 BL31 `v2.6-240-gfc45bc492`；本次连续启动日志再次记录了上述固件身份。

实机 FDT 的 RAM 图合计 8GiB 减 4MiB 空洞，不推断空洞用途；低 128MiB 分配窗口和高 RAM 一页探针均不表示完整 RAM 已可供应用使用。完整内核仍沿 cache-off 单核基线；缓存/全部 RAM、完整 EL0 负载、PCIe/RP1、DMA 和四核各自需要独立硬件门。

## 下一步

1. `system/M04/T04`：空地址检查修正已提交，第三候选已冻结；待用户断电并把卡插回 Mac，更新文件、只读回读并弹出。装回后先开串口再通知上电，对新候选执行三次独立冷启动及完整固定 EL0 负载验收。前两个候选的失败尚未由实机复验关闭。限定栈审查不代替最坏情况证明或实际运行。
2. `system/M05/T05`：从通知/等待集成继续，随后完成权限转授/回滚、共享缓冲和同步预算转借；工作定义/依赖只在计划更新。
3. 继续 `system/M08/T00` 清单后的锁序/跨核同步契约审查；提前做 `system/M07/T00` 工具链/完整兼容依赖与 `system/M14/T00` 真实引擎审计。CAS 主机参考与负载画像按 R02 独立推进。

## 证据索引

| 主题 | 保留记录 |
| --- | --- |
| 早期启动/协作时钟与原失败 | [R01 基础历史](../history/roadmap/R01-system-foundation.md) |
| Pi 5 各有限探针、平台资源与完整内核构建 | [板级历史](../history/system/pi5.md) |
| capability、标量 ABI、有界 call/reply | [IPC 历史](../history/system/ipc.md) |
| 调度/预算/join/四域额度 | [调度历史](../history/system/scheduling.md) |
| M02/M03、诊断、EL0 资源与完整上下文 | [用户态历史](../history/system/userspace.md) |
| 标准库、完整环境、多核、协同/汇编等需求修订 | [规划历史](../history/system/planning.md) |
| 新约束影响、完整内核串口工具、限定栈审查与写卡 | [上板准备](../history/system/2026-10-09-kernel-preparation.md) |
| 完整内核 IPC 实机失败、固定脚本修正与新候选 | [实机与修正](../history/system/2026-10-09-kernel-hardware.md) |

原始日志、源码、测试与收据归 system；本仓历史正文中的旧编号/“当前”只代表当时。编号重排与管理同步没有重跑实现测试；外部同步范围和回读见 [Linear 登记](../linear.md)。

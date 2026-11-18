# casxi · System：项目里程碑

- Linear Project：P-ERT-25 / UUID `4f0b4909-3f83-4c29-9c62-0876be55daaf`，名称 [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168)。
- Git 仓库：`casxi-system`；项目工作状态：IN PROGRESS。
- 职责：系统内核、板级驱动、syscall/SDK、应用服务、运行时适配及系统集成；覆盖系统软件的持续演进，不等同于某一个整体路线图阶段。
- 本项目独立从 M00 编号；跨项目记录使用 `system/M00` 等完整引用。其他 Project 可以有自己的 M00，二者不是同一个 Milestone。

## 里程碑与当前验收

| 引用 | Linear 显示名 | 工作状态 | 验证结果与验收条件 |
| --- | --- | --- | --- |
| system/M00 | M00 · QEMU 启动基线 | COMPLETE | PASS，仅模拟：固定 Rust 工具链、交叉构建、ELF/EL1 启动、串口回显和致命 BRK 诊断 |
| system/M01 | M01 · 单调时钟与协作循环 | COMPLETE | QUALIFIED：主机逻辑与固定 icount 模拟 PASS；原宿主时间派生模式 FAILED，根因待查；不代表硬件时序 |
| system/M02 | M02 · 中断与异常返回 | COMPLETE | PASS，仅 QEMU：GICv2/定时 IRQ、完整 GPR/NZCV/SP 恢复、负载推进与 FP 禁止陷阱；未实现 EL0/抢占/FP 上下文切换 |
| system/M03 | M03 · 内存与分配基础 | COMPLETE | PASS，限定主机/QEMU：FDT/保留区、页/堆所有权与清零、OOM/回收、MMU RO/NX/guard/Device/TLBI、高 PA；cache 关闭，完整应用隔离/配额在 M05 |
| system/M04 | M04 · Raspberry Pi 5 板级验证 | PLANNED | NOT RUN：固定 EEPROM/固件/DTB/入口，BCM2712 调试 UART、计时/中断/内存、PCIe/RP1 最小 GPIO；记录供电散热和重复上电，完整外设单独验收 |
| system/M05 | M05 · 用户态与系统调用 | IN PROGRESS | M05-0 COMPLETE / PASS：内部对象/等待契约、持久元数据池及有界诊断；A/C/B/E/D/F/G 仍 NOT RUN，实际 EL0/调度/capability/IPC 尚未实现 |
| system/M06 | M06 · 应用服务与界面桥接 | PLANNED | NOT RUN：EL0 服务拓扑/驱动迁移/恢复、文件/VFS、文档/作业/GUI；实例代次、取消/背压、焦点/权限；主机/QEMU/真实 ui 分列 |
| system/M07 | M07 · 运行时适配与联合验收 | PLANNED | NOT RUN：真实 Python 与本地形式化编译/运行/检查均为必需门；记录版本、资源、停止/故障、I/O/文件、GUI/设备联合结果；算法/移植成果归对应组件 |


# casxi · System：项目里程碑

- Linear Project：P-ERT-25 / UUID `4f0b4909-3f83-4c29-9c62-0876be55daaf`，名称 [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168)。
- Git 仓库：`casxi-system`；项目工作状态：IN PROGRESS。
- 职责：系统内核、板级驱动及后续系统集成；覆盖系统软件的持续演进，不等同于某一个整体路线图阶段。
- 本项目独立从 M00 编号；跨项目记录使用 `system/M00` 等完整引用。其他 Project 可以有自己的 M00，二者不是同一个 Milestone。

## 里程碑与当前验收

| 引用 | Linear 显示名 | 工作状态 | 验证结果与验收条件 |
| --- | --- | --- | --- |
| system/M00 | M00 · QEMU 启动基线 | COMPLETE | PASS，仅模拟：固定 Rust 工具链、交叉构建、ELF/EL1 启动、串口回显和致命 BRK 诊断 |
| system/M01 | M01 · 单调时钟与协作循环 | COMPLETE | QUALIFIED：主机逻辑与固定 icount 模拟 PASS；原宿主时间派生模式 FAILED，根因待查；不代表硬件时序 |
| system/M02 | M02 · 中断与异常返回 | PLANNED | NOT RUN：QEMU GIC、定时中断、现场保存/恢复与返回，串口和周期任务在中断下持续运行；错误路径可诊断 |
| system/M03 | M03 · 内存与分配基础 | PLANNED | NOT RUN：明确保留区/栈/堆边界及所有权，实现分配、释放和耗尽处理，主机边界测试与裸机模拟验证；MMU/缓存按实际引入范围单独验收 |
| system/M04 | M04 · Zero 2 WH 板级验证 | PLANNED | NOT RUN：固定固件版本与启动契约，适配 BSP、GPIO/UART、计时及中断；真机串口与重复上电验证，记录板卡/固件/镜像版本 |

这些 Milestone 全部属于 `casxi · System` Project，Initiative 只聚合各 Project。编号用于组织成果，不自动授权接板、写卡、采购或把后续实现标为已开始。M02、M03 的细节在实施前细化，M04 继续遵循先模拟、再真机。

## 已完成成果与历史映射

- `system/M00` 对应旧记录 `M01-01`；system 基线提交 `d6e6f2b3110b725871ab0a82e62c472f93816709`。Python venv 后续提交 `c779617e1d424927546102cecd8d94aa23ccf724`。
- `system/M01` 对应旧记录 `M01-02`；system 提交 `f61ffe0ecd149dbc7e459b28bd4fa990f335ab55`。主机 16/16、固定 icount 对照 20/20、最终启动和运行时各 3/3 PASS；原时间模式失败证据保留。
- 详细执行记录继续保存在 [历史系统基础记录](../milestones/M01-system.md)，不重写旧提交、测试日志或证据编号。实现与原始结果仍在 system 仓库。
- 整体路线图的 R01（旧 M01）还要求真机基础验收，目前 IN PROGRESS / QUALIFIED；局部模拟里程碑完成不能关闭 R01，也不能关闭整个 System Project。

## 当前下一步

先推进 `system/M02` 的设计与模拟实现。当前没有在本轮执行新的固件代码、IRQ、内存或真机测试。

CAS 接入、输入显示、存储等后续 System 成果，在范围明确时继续新增本项目 Milestone；跨项目依赖引用对方具体 Project/Milestone，不共享一个全局 Milestone。

Linear ID 与回读结果见 [管理记录](../linear.md)。工程完成/验收以本记录及关联证据为准；未建立 Issues 时，Linear 自动计算的进度不替代工程结论。

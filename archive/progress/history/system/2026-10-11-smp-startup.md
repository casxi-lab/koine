# 固定映射多核启动验证

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `3f83135664f6b152455305e01720ea0ea30f1ec9`，分支 `feat/runtime-foundations`。本范围推进 system/M08/T00 与 T01；完整内核仍只准入 CPU0，M08/T01 为 IN PROGRESS / QUALIFIED。没有合并、推送或更新 Linear。

## 实现范围

新增同一 Cargo package 内的 `casxi-smp-probe`，在 QEMU virt/Cortex-A76 的真实 1/2/4-vCPU 配置中执行。设备树必须匹配连续 Aff0、PSCI/HVC、GICv2、物理 timer 及设备地址。CPU0 只清零/初始化一次；每核有独立 64 KiB 栈、未映射 guard、向量状态和 TPIDR_EL1 IRQ 状态。

所有次核在使用栈、共享 Rust 状态和原子操作之前，先安装不可变页表及一致的 Normal/Inner Shareable/WBWA 属性。次核不执行 data-cache set/way 失效。一次发布槽以 CAS 选择唯一写者，以 Release/Acquire 发布普通不可变数据；启动代号、槽身份和栈区间匹配后才准入固定工作负载。

GIC 全局分发器只初始化一次；新的 banked local 接口既不能 Copy，也不能 Send/Sync，调用还核对实际 CPU 与本核 IRQ 排除。次核仅初始化自身 SGI/PPI 与 CPU interface，局部停用不会关闭其他 CPU。定时器、整数上下文和 IRQ 捕获各自归属本核；前台在 IRQ 开放期间不借用 handler 的栈上状态，IRQ 不借用资源管理器或打印 UART。

各核执行相同已发布输入上的确定性计算、合计原子计数和实际 WFI，定时中断实际穿越整数寄存器探针，检查 GPR/NZCV/SP 返回。缺少次核、错误上下文代号与无效 CPU_ON 目标均必须有界失败，所有页表、栈和发布槽继续保留。完成记录不代表 CPU_OFF、设备排空、TLBI 确认或可释放资源。

## 验证与来源

聚合收据 `artifacts/smp-startup-validation/20261012T035605.872912Z/summary.json`，SHA-256 `f22b63dd0d8d83049ed983b3e94e572f790619447d41fdbcaa7d78284e1a16d6`。completed_checks=PASS，整体 QUALIFIED。相邻 `acceptance.json` 核对 824 个已提交文件路径/字节及干净工作区，SHA-256 `0371c0ed3c8745a284aac65f6c3ea288f22392ea22b2e503633b7c7aa0063286`。目录另保存原始 ELF 和 build.json，避免后续覆盖常规构建目录后丢失编译身份。

- 880 项 Rust 主机测试通过，6 项固件夹具显式忽略；包括唯一发布者、完整不可变值和重复发布拒绝。
- 584 项 Python 测试通过，新增四组串口证据负例覆盖身份、映射、代号、计数、寄存器、缺失记录和失败保留。沿用逐字节核对的本机 LLVM 工具路径，断言/超时未放宽，见 `work/smp-stage/python-equivalence.json`。
- 主机与新固件 lint、格式、308 处本地文档链接和空白检查通过。静态词法清单为 121 项；unsafe/汇编/布局为 135 文件、669 处。词法覆盖仍不授予并行安全，parallel_admission=DENIED。
- 多核矩阵 `artifacts/qemu-smp/20261012T034938.899715Z/summary.json`：单线程 TCG/icount 与多线程 TCG/宿主时间两种模式，每种各跑 1/2/4 核正例及三类四核启动负例，每例三次，共 36 次全部 PASS。每次独立 ELF 有新代号，记录源文件、镜像、模拟器和校验器哈希。
- 单核入口/异常/GIC 回归 `artifacts/boot-entry/20261012T035056.491722Z/summary.json` 的 7 个配置通过，包括 EL1、EL2、Non-secure Group1、高内存、错误 Group0、异常 BRK 与未授权 guard。
- 完整 cached physical kernel 构建及指令审计通过，仍无独占/atomic RMW。`artifacts/qemu-crt/20261012T035308.214090Z-physical-cached/summary.json` 的一次启动、两轮原生 CRT/newlib 与既有集成回归通过。

限定二进制复核 `work/smp-stage/binary-review.json`：主核直接栈链 3,104/3,184 字节、次核 1,504/1,504，IRQ Rust 链 32/432，另有共同 304 字节异常帧；64 KiB 栈的完整间接/嵌套最坏界仍 NOT_PROVEN。探针有 18 条 atomic/exclusive 指令，物理 counter 读取 8 处。链接器还保留旧上下文汇编的 64 条 FP/SIMD 指令，位于 enter/return/capture；未发现来自探针的直接调用，CPACR 保持禁用。这不是完整间接调用可达性证明，也没有按“整个二进制无 FP 指令”结案。

首次探索中四核通过而单核未实际经过空闲路径，已增加每核额外四个 timer 周期的 WFI 检查；其输出保留在 `work/smp-stage/first-1.log`。初版二进制扫描因包含未调用的旧 FP 上下文汇编拒绝，保留 `binary-review.log`，最终复核明确列出其范围。一次回归命令参数错误在模拟启动前拒绝，保留 `legacy-crt-usage-rejection.log`；后续正确入口的实际回归如上。

## 仍需实现

本次没有 Pi 5 新上板范围，未更新 TFTP 或控制继电器。完整 M08/T01 仍需将每核入口、上下文和 IRQ/fault 状态接入持续内核；T02 的共享事务 guard、唯一执行/迁移/IPI、GPR/TLS/FP/MMU 与跨核总预算，T03 的停止/失效确认与资源回收，以及 T04 的 Pi 5 四核均未关闭。此前执行/预算/确认回收模型仍不能替代真实适配。

E01 仅增加实际模拟中的一次发布与各核执行观察，完整交错/弱内存仍开放；E02 跨核预算实验、E04 真实 shootdown 及完整 E03 性能比较继续开放。E05/E06 等真实 CAS/UI 接入后验收；已具备 HDMI/键鼠的设备条件不代表完成界面或满载交互验收。M07 标准库、M14/PAL 以及 E07 完整依赖语义闭包继续按原顺序推进。

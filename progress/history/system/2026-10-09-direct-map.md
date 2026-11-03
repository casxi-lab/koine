# System：独立内核物理内存映射

2026-10-09（America/Los_Angeles），`system/M04/T05` 的完整 RAM 前置实现。当前状态见 [System 项目页](../../archive/system.md)，验收范围见 [System 计划](../../../plans/archive/system.md)。软件 PASS；新镜像实机 NOT RUN；完整 RAM 分配仍未实现，任务保持 IN PROGRESS / QUALIFIED。

## 实现与范围

- System 实现提交 `643675c7e73234526d64600b6823ce93d5d99a29`（`feat(memory): separate kernel backing with a shared upper map`）；状态所有权清单提交 `b2b9771607aa2a48d6d1205f03a6ccc9ec398ae8`。原有 `AGENTS.md`、`README.md`、`docs/application-platform.md` 修改保持未提交。
- TTBR0 保留用户映射、内核镜像/DTB/设备映射；TTBR1 提供从 `0xffffff8000000000` 开始的共享 EL1 RAM 直接映射。可分配 backing 不再具有同数值的 identity alias；内核镜像没有整体迁到高半区。
- 新页表类型区分上下 canonical 地址区；增加 2MiB RW/NX 块映射，边界采用 4KiB 页。完整块必须通过 RAM/保留区核对；镜像、DTB 和固件保留页没有高区别名，避免绕过只读/执行权限。块/页冲突不隐式拆分、替换或晋升；未完成的离线构造不得激活。
- 物理分配凭证仍使用 PA。零化、域页表准备、数据/栈核对通过完整范围检查后转换为高区 VA。用户域切换检查 TTBR1 保持不变；根页表在单 CPU 启动后只读，尚无 SMP 发布/失效协议。
- 两个地址区均采用 39 位 VA、4KiB granule、相同 cache/walk 属性；ASID 仍来自 TTBR0。实际 TCR、映射字节数、块/页数、权限查询、identity alias 缺失和启动区无别名由 `CASXI_DIRECT` 报告，并与分配器回收后的字节数交叉核对。

当前可分配范围仍为低 128MiB。主机测试构造 8GiB 的块描述符只使用九张表，这是结构/容量测试，不是 8GiB RAM 分配或读写。4097MiB QEMU 仍是低池加独立高 PA 一页探针，不替代完整 RAM 验收。普通应用装载、整核高地址链接、SMP、DMA 和 RP1 不在本次范围。

## 软件验证

汇总：system `artifacts/pi5-direct-map-validation/20261009T193418Z/summary.json`，SHA256 `ec594d52faaf75bd025f19bb7a2025f4ffb139ccfd6c2ef83b910621d47057e8`。所列收据均经过状态、源码/日志身份或包回读核对；源提交与文档提交分别登记。

- 472 项 Rust 测试 PASS、4 项显式夹具 ignored；341 项 Python 测试 PASS。
- 默认 virt、Pi 5 cache-off/on、physical fixture cache-off/on 共五个构建通过；格式、主机及所有相关目标 Clippy、独立探针 Clippy 通过。
- 32 次 QEMU 启动检查 PASS：两组物理矩阵各 10 次（各八个完整负载正例、两个拒绝反例），默认 virt 一次、cached tty 一次、内存五次、诊断基础五次。18 次完整负载正例各两轮，覆盖 IPC/capability/quota/join/budget/scheduler/context/isolation 和统一对象/页回收。
- 物理矩阵覆盖 EL1、EL2、Non-secure EL2、icount shift 0/3/4/6、不同 null-page walk depth，以及错误权限和 Secure PPI 拒绝。内存夹具覆盖保留页、三次默认启动及独立高 PA 访问；所有结果只代表 Cortex-A76 generic virt 功能模拟。

| 检查 | system 内的结果入口 |
| --- | --- |
| 五个构建 | `artifacts/pi5-uart-builds/20261009T193150.288572Z/summary.json` |
| 主机、格式、lint、Python | `artifacts/pi5-direct-validation/20261009T193220.218069Z/summary.json` |
| cached 物理矩阵 | `artifacts/physical-kernel-tests/20261009T193303.099471Z/summary.json` |
| uncached 物理矩阵 | `artifacts/physical-kernel-tests/20261009T193302.252115Z/summary.json` |
| cached tty | `artifacts/kernel-serial-tests/20261009T193301.271479Z/summary.json` |
| 默认 virt 两轮负载 | `artifacts/qemu-ipc/20261009T193319.928385Z-37070/summary.json` |
| 内存夹具 | `artifacts/qemu-memory/20261009T193230.823943Z-36866/summary.json` |
| 诊断基础 | `artifacts/qemu-foundations/20261009T193232.498574Z-36878/summary.json` |

限定栈复核为 QUALIFIED / `worst_case_bound=NOT_PROVEN`，见 system `artifacts/pi5-kernel-stack-review/direct-20261009T193200Z/review.json`，SHA256 `db00419d4a46e6f850f39ab3f3419dd04e03d80f74dd49fd13ef9db7d2576428`。高区表位于静态镜像，构造/核对内联于 `kernel_start`（14,160 字节帧）；直接路径合计 49,008/53,104 字节，异常直接路径 6,128/9,936 字节，向量帧另计 304。间接调用、递归失败路径、已有未解析循环和坏 SP 不构成完整上界证明。

## 保留的中间失败

首次完整校验在 `mmu/direct.rs` 的 raw pointer 临时表达式处触发 Clippy；修正为显式指针局部变量后通过，未引入对 mutable static 的直接引用。失败记录为 `artifacts/pi5-direct-validation/20261009T192847.268865Z/summary.json`。

首次物理矩阵的 cached/uncached shift-6 均在 budget 截止时间失败，分别保留于 `artifacts/physical-kernel-tests/20261009T192846.291654Z/summary.json` 和 `artifacts/physical-kernel-tests/20261009T192847.353559Z/summary.json`。诊断程序在每个数据字节上重复解析同一完整范围，增加了检查开销；修正为域静止期间解析一次，再核对所有字节。没有扩大 800ms watchdog、删除断言或降低循环要求。单独复现和最终两组完整矩阵均通过。

## 冻结制品与硬件边界

- 包：system `artifacts/pi5-kernel-boot/20261009T193418Z-f1ed7b73/`；`bundle.json` SHA256 `cae4492923b09841cd70cf3036da2d3fc428f563a0fcc0e6ddaca3a31cf4dc13`。
- Pi 5 build-id：`02d77ae4c90a778854b6a1bedd12ff94a05996b4`；ELF SHA256 `d72836db6a254c1018a9becac6a50d671c18ccceb1751bbff2862b196f7716ea`。
- flat image：1,074,296 字节，SHA256 `3af2e7eeeed21cd22c79d85ce6b240532ae449e4731629747aa08a04942cd2d1`；`image_end=0x1a4000`，仍低于固定 DTB `0x200000`。
- 本次没有写 microSD、串口采集或实机重启。既有硬件验收继续只绑定 [缓存记录](2026-10-09-cached-kernel.md) 的 `9f981c5` / build-id `63cd88cf5afbd15a2a9fcd2b2668b7cc31c9a339`；其三次冷启动不能继承到本候选。

下一实现范围是按 FDT 多 RAM bank/空洞和保留区生成可分配集合，扩大窗口，验证高地址真实分配、零化、跨 bank 边界和回收，再完成匹配制品的硬件门。未完成这些条件前不关闭 `system/M04/T05`。本次没有 Linear 写入。

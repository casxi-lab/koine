# System 历史记录：需求与设计修订

以下为 2026-10-08–09 的原始规划记录，旧编号及当时的状态按历史保留。当前定义见 [System 计划](../../../plans/archive/system.md)，当前状态见 [System 项目](../../archive/system.md)。

2026-10-08（America/Los_Angeles）采纳 [ADR-0007](../../../../docs/decisions/0007-userspace-standard-libraries.md)，详细设计见 [用户空间标准库](../../../../docs/architecture/standard-library-support.md)。Rust `std`、C/C++ 标准库/CRT/工具链、常用线程/文件能力与源码移植列入 CAP-22；SL-00–04 实现 PLANNED / 验证 NOT RUN。此次只更新架构决策、设计和验收要求，现有内核能力与历史收据不扩展；未同步 Linear。

2026-10-09（America/Los_Angeles）补充并按用户澄清修订 [基础库清单](../../../../docs/architecture/standard-library-support.md#casxi-需要的基础库清单)：三语言库、编译器辅助/原子后端、C++ ABI/unwind、CRT、OS 接口及工具链为必需；完整 POSIX/GNU 扩展、Linux syscall/二进制兼容、通用 shell、动态链接器/共享库/`dlopen` 插件、完整网络/TLS 库和桌面应用框架也全部必需，只是不作为最小闭环前置条件。此前将后者列为暂不承诺范围的表述已更正；数学、字体等具体依赖仍按组件选型。

ADR-0007 / CAP-22、IF-22 与实施计划已新增 SL-05–09，Lean/Lake 和桌面应用纳入真实联合目标；SL-00 固定完整标准/ABI/工具链基线，未修改 Linux 二进制与原生源码移植分别验收。完整平台关闭要求 SL-00–09 全部通过，较窄阶段结果不代替最终交付。新增实现 **PLANNED**、运行验证 **NOT RUN**；仅更新两仓设计/约束与协调记录，未引入库或修改实现，未同步 Linear。

本次文档验证 PASS：两仓本轮修改的 17 个 Markdown 文档、173 个相对链接和 4 个锚点通过检查，代码围栏/空白检查及两仓 `git diff --check` 通过。此结果只验证文档，不扩展任何系统运行验收。

## 多核与并行必需目标

2026-10-08（America/Los_Angeles）按用户要求采纳 [ADR-0006](../../../../docs/decisions/0006-required-multicore-parallelism.md) / CAP-23。M05-H 通用 SMP、M04 四核/缓存/共享内存、M06 并行作业服务和 M07 真实负载收益均为所属里程碑的必需关闭条件；实现 **PLANNED**，验证 **NOT RUN**。

当前核对 system `feat/user-address-spaces` / `c65eb59f2a2ce766d42c48d5cd75c3a37b1d1038`：启动路径仍停驻次核，QEMU 默认 `-smp 1`；Pi 5 完整内核仍按单核/cache-off 契约运行。已有 M05-0/A/B/C 及 E 子项通过仅保持各自单核范围。新增要求保存在 build 当前分支与 system 实现约束文档的未提交改动中；本次未改变固件、未运行新的多核或实机测试、未同步 Linear。

文档验证 PASS：两仓当前变更 Markdown 的相对路径/锚点与 `git diff --check` 通过；同时保留工作区已有标准库规划改动。此结果只验证文档，不扩展系统功能验收。

## CAS 与系统协同优化规划

2026-10-09（America/Los_Angeles）按用户要求新增 [CAS 与系统组件协同设计](../../../../docs/architecture/cas-system-codesign.md)，并接入 [路线图](../../../../plans/roadmap.md)、System M05–M07 和 IF-02/10–12/19–21。范围覆盖调度/取消、工作集、嵌套并行与标准同步、批量/共享数据、FP/缓存、增量求值、全链路追踪、整机持续能耗；CAS 继续采用普通 Rust `std`。

新增协同工作实现 **PLANNED**，真实 CAS/跨核/整机性能验证 **NOT RUN**。现有 M05-B/C 的预算和完整 FP/TLS 上下文仍只保持原单核限定验收；本次未修改内核代码、未运行新的运行时或硬件测试、未同步 Linear。当前 E/H0 先确定接口和资源归属，R02 建立主机真实负载，随后按所链接计划逐阶段验收；具体加速策略在基线后选择。

文档验证 PASS：build 全部 32 个 Markdown 文件的 210 个相对链接及 1 个锚点检查通过，新增文档空白检查和 `git diff --check` 通过。保留工作区既有标准库/SMP 规划改动；此结果不扩展系统或 CAS 的实现验收。

2026-10-09 补充用户提出的热点模块汇编优化：单列可移植 Rust 参考、AArch64 汇编/内建函数候选、输入规模分派、ABI/特性/抢占契约，以及微基准与完整 CAS 的双层对照；对应 R02、M05-C/H、SL-03 和 M07，同步 IF-21。实现仍 PLANNED、性能 NOT RUN；本轮仅改协调文档，未新增数学或汇编实现。

本次追加后的文档验证 PASS：32 个 Markdown 文件、211 个相对链接与 2 个锚点通过，新增设计文档空白检查及 `git diff --check` 通过。

## 2026-10-08 微内核架构设计

用户授权按研究结果完成架构设计，采纳 [ADR-0005](../../../../docs/decisions/0005-rust-microkernel.md) 与 [微内核架构](../../../../docs/architecture/microkernel.md)。EL1 只保留保护/调度/通信机制，EL0 承担 root/装载、普通驱动、文件和应用服务；语言 SAS 留作后续原型。设计补齐 Process/Thread/Job、权限/转授/撤销、IPC/共享页、预算/内核栈、DMA、服务 epoch/恢复、符号回溯与真实性能门。

M05 的 0/A/C/B/E/D/F/G 工作包承接机制与首个服务；M06 承接 EL0 驱动迁移、文件/文档/作业/GUI 和恢复；M07 PY/PF-C/PF-R/PF-K 不降低。M04 保留临时受信 EL1 板级探测范围，Pi 5 驱动迁移依赖 M04/M05。里程碑 ID/名称不变。

本次只修改设计/计划/实现约束，没有新增固件、crate、运行时或仓库，未运行新的固件/真机测试。M00–M03 历史证据及 M01 原失败保持；新增门均 NOT RUN。文档验收 PASS：37 份 Markdown、197 个本地链接/锚点、两仓差异空白及状态边界检查通过，保护域/生命周期/设备依赖独立复核通过；Linear 管理摘要另见 [同步记录](../../../../progress/linear.md)。

System 实现约束文档提交 `7c98d7af5a3442e3dbb86b288d704491e5a90dfc`（`docs/microkernel-architecture`）；仅文档，M03 固件实现仍为 `8772c00da2da6c8398d1d9cc45671d7f3ba02862`。

## 此前规划与平台变更记录

2026-10-08 用户将开发板改为 Raspberry Pi 5，见 [ADR-0004](../../../../docs/decisions/0004-raspberry-pi-5-platform.md)。M04 保留 UUID 并改名；M03 新增高物理/设备地址与 FDT 范围约束，M05–M07 的设备验收目标改为 Pi 5。RAM SKU、Pi 5 到手状态和供电/散热配置待确认。System 文档提交 `23d188bbc01d4526b195576c216deb47e4a81d3d`；固件及旧模拟证据不变，尚无新板验收。

2026-10-08 已按用户扩展需求完成 [应用平台设计](../../../../docs/architecture/application-platform.md) 和 [ADR-0003](../../../../docs/decisions/0003-extensible-application-platform.md)。架构方向已采纳，接口为 v0 草案；实现、ABI 契约测试及新增平台验收均未执行。System 文档提交 `5cbec83aa3f61226d5e1295f5beda3d52c5149e2`；固件实现提交仍为 f61ffe0。

当时下一步按 [底层实现计划](../../../plans/archive/system.md) 的 M02-A/B 建立返回型异常帧与 QEMU 定时 IRQ，保持 FP/SIMD 不使用并显式验证 CPU 控制状态，为 M05 上下文切换准备。当前没有在本轮执行新的固件代码、IRQ、内存或真机测试。

2026-10-08 进一步按 CAP-01–22 拆分底层工作包，明确 Python 与本机形式化编译/运行/检查为必需交付；System 对应约束提交 `bff7d8cb7e50bb89cee7be4c77a1703d7357b3f6`，仅更新文档，固件实现仍为 f61ffe0。新增实现与运行时准入均为 NOT RUN。

M05 模拟依赖 M02/M03，可先于 M04 上板；设备上的应用平台验收需 M04 后另行执行。M06 可先做可信主机原型，非协作运行时的响应/强制停止验收必须依赖 M05。M07 分组件验收，PY、PF-C 编译、PF-R 运行、PF-K 检查全部必需门通过才可关闭；不能以 SDK/mock/checker-only 代替。M07 的 RT-00 依赖审计和真实候选小样例提前穿插；M05 可以交付实验 ABI v0，稳定发布需要真实运行时证据。未开始的组件不预建 Project；启动后引用对方具体 Milestone。

## 最终功能目标带来的设计约束

2026-10-08 完成 [TI-Nspire 功能域核对与 CAP-01–22 目标](../../../../docs/product/capabilities.md)。System 保持 M00–M07，不替代几何/统计/采集等后续项目。M06 的接口与联合样例需包含问题作用域、独立 Scratchpad、多视图布局、设置版本、依赖重算、类型化数据和流式设备事件；这些约束不代表应用已实现。M05/M06 权限需能承载受限模式，具体模式及设备仍单独验收。

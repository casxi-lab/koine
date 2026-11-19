# System：设计约束审查与完整内核上板准备

2026-10-09（America/Los_Angeles）。用户要求先审查新增 decision/docs 对正在实现内容的影响，再继续推进。当前状态唯一入口为 [System 项目页](../../archive/system.md)，任务定义见 [System 计划](../../../plans/archive/system.md)。

## 影响审查

审查 [ADR-0006](../../../../docs/decisions/0006-required-multicore-parallelism.md)、[ADR-0007](../../../../docs/decisions/0007-userspace-standard-libraries.md)、[多核契约](../../../../docs/architecture/multicore.md)、[标准库支持](../../../../docs/architecture/standard-library-support.md)、[CAS/系统协同设计](../../../../docs/architecture/cas-system-codesign.md)、接口与重排后的 System 计划。结论：当前单核/cache-off 的 Pi 5 完整内核接入可继续；这些文件扩展必需交付，不把现有原型升级为最终平台。

| 约束 | 对当前实现的影响与处理 |
| --- | --- |
| SMP 和真实并行必须交付 | 次核继续停驻；不能直接把 IRQ 掩蔽、原子 load/store 计数或 `static mut` 当作跨核同步。新增 `casxi-system/docs/kernel-state.md`，列出全局状态、管理器、寄存器/栈与设备所有权；system/M08/T00 仅完成清单与初步边界审查，锁序/IPI/迁移/shootdown 等仍未实现 |
| 三语言用户态标准库、CAS/UI 普通 std 程序 | 保持 EL1 `no_std`、单 Cargo package；用户 target/CRT/TLS/sysroot 独立。现有每进程单线程固定负载、TLS 寄存器保存和 ABI v0 不能关闭真实线程/TLS/标准库验收；本轮没有引入标准库或伪装 Linux target |
| 完整兼容、动态链接、shell、网络/TLS、桌面与 Lean/Lake | 维持 system/M07、M10–M14 的独立必需门；原生 ABI 与 Linux 兼容 ABI 分开。它们不是本次最小上板切片的前置条件，具体上游/版本/矩阵仍待实际依赖审计 |
| 跨层预算、取消与数据生命周期 | 后续通知/等待必须避免丢失唤醒；父 Job 总 CPU/内存额度不能被嵌套线程池或预算转借放大。取消受理、最后 worker 停止、写别名消失、映射与资源可回收继续分别验收，不能套用当前单控制器完成语义 |
| 性能与热点汇编 | 先收集真实 CAS 负载和系统全链路数据；当前仅做机制正确性与上板准备，没有新增多核收益、设备时延或汇编加速声明 |
| 文档/跟踪重排 | 架构保存技术契约，计划保存依赖，当前状态只改项目页，逐次证据留在历史目录；沿用完整 Task ID，不复活旧 M05-E 的重复状态 |

## 实现与验证

System 提交 `ddf8b41d5212e73962d890ccd6b8a6dfd4aff3f1`（`test(pi5): prepare integrated kernel hardware validation`）。仅提交本轮工具/测试/英文技术文档，保留用户原有 `AGENTS.md`、`README.md`、`docs/application-platform.md` 未提交修改。协调仓审查基于新整理提交 `70e97c0`；并行出现的 CAS 计划/项目记录不由本轮改写。

- 增加独立完整内核启动包，私有快照验证 ELF/raw/config；复用已锁定 firmware 与 CMA overlay 三种 DTB 组合校验。已有探针包回归保持。
- 增加明确指定 UART 的完整内核测试入口。核对候选 build ID、CPU/板级入口/内存/MMU/物理定时器后才发送请求；与 QEMU 共用两轮 IPC、权限、额度、join、预算、调度、上下文、隔离及回收测试，并验证新鲜 nonce 回显与 IRQ 前进。
- 串口有独占请求、115200-8N1、300 秒/256 KiB 上限、错误/超时失败记录和属性恢复；QEMU 伪串口在启动前打开，避免漏掉启动文本。
- 增加精确 ELF 的栈反汇编清单工具和限定范围人工审查。计入 shrink-wrapped 分配与 LLVM 五页循环探测；不把函数入口前缀统计冒充完整栈帧。64 KiB 启动栈、16 KiB 域内核栈、304 字节异常帧和两种进入/返回 SP 切换分别核对。
- 栈审查 **QUALIFIED**：正常简单直接调用链可见预留合计 49,040 字节，含失败分支的简单链 53,136 字节；这些不是实测峰值或完整上界。间接格式化、递归失败、任意坏栈恢复及紧急栈不在已证明范围内；工具自身输出仍为 `REVIEW_REQUIRED` / `worst_case_bound=NOT_PROVEN`。

本次 **321 项 Python 测试 PASS**；通用 virt 物理入口三种正例与 Secure-owned PPI 反例共 4 次启动 PASS；POSIX 伪串口 1 次启动/两轮共享负载 PASS；默认 cached virt IPC 1 次启动/两轮负载 PASS，总计 **6 次相关 QEMU 启动**。没有改动 Rust 固件输入：228 个源码/启动/构建输入与此前完整内核收据一致；没有把此前 Rust 测试数量写成本轮重新执行。

| 收据（均位于 casxi-system） | 身份/结果 |
| --- | --- |
| `artifacts/kernel-preparation-validation/20261009T082810.047808Z/summary.json` | 软件准备 PASS；SHA256 `f6e56cda558fc2c860e9769b31be504eb2e4253e5fb39103c534803080e4cad0` |
| `artifacts/physical-kernel-tests/20261009T081134.049966Z/summary.json` | 三正一反入口/IRQ 路由；真实板级 NOT RUN |
| `artifacts/kernel-serial-tests/20261009T081336.548565Z/summary.json` | 伪串口两轮真实 virt 执行；实机 NOT RUN |
| `artifacts/qemu-ipc/20261009T082450.254415Z-19203/summary.json` | cached virt 两轮共享协议回归 PASS |
| `artifacts/pi5-kernel-stack-review/20261009T082241.295624Z/review.json` | 栈审查 QUALIFIED；SHA256 `8167d2ea64026bf5cfbbbc7f8a7bb86082065b06c217b948c85f98d8120a579d`；同目录保留清单与反汇编 |

## 候选与写卡

完整内核仍为源码 `c65eb59f2a2ce766d42c48d5cd75c3a37b1d1038` 构建的同一制品：build ID `34a6367e42192f7f5557b6262cc6c7e0c649ab5d`，ELF SHA256 `811db6ec4ae3f8e0e0c0636ab03be074e395c3397ec873cb3b01fd7e2f14e820`，raw SHA256 `7d558928622e2f86a1cf8b7544229cab27d2be92cda4f5b425937216a6e897b9`。启动包为 `artifacts/pi5-kernel-boot/20261009T082044Z-f3b6744e/`，`bundle.json` SHA256 `7ab545b5bf499cee7550771266aad6c4422ff73eec538bd8c6d91ca8f84c02c8`；host ELF 不写入卡。

只读重新识别外接约 128 GB `CASXI` microSD，核对卷 UUID、设备归属及旧 MMU 探针完整文件哈希后，备份原 8 个文件。按已有制卡授权更新列出的启动文件，保留旧探针镜像；没有格式化或重新分区。卸载后只读重挂，7 个启动载荷和 `bundle.json` 共 **8 文件逐字节/哈希回读 PASS**，随后安全弹出。

备份/复制/只读校验记录位于 `artifacts/pi5-kernel-install/20261009T082854.001459Z/`；`readback.json` SHA256 `4103d661b12184e031596a706a4754b7346266c9a69401dd309fe59f369fe363`。此记录只证明候选已写入并回读；不证明 Pi 5 已运行完整内核。之后重新插卡前仍核对实际物理状态，不复用临时磁盘编号作永久身份。

本次收据截止时完整内核实机 **NOT RUN**，待用户将卡装回断电 Pi 5 后，先开串口采集、再通知上电，按三次独立冷启动验收。上一次有限 MMU 探针真机通过保留原身份与范围。SMP、缓存/全 RAM、RP1、用户标准库和真实应用平台均没有新增运行验收；未同步 Linear。

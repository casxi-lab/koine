# R01 系统基础：历史记录

原文件：`progress/milestones/M01-system.md`。正文保留当时的 M 编号和结论；这里的旧整体 M00/M01 对应 R00/R01，与 System 项目里程碑不同。当前路线图状态见 [进度总览](../../../../progress/README.md)，原始证据不因搬迁扩展。

## M01：系统裸机基础

> 2026-10-08 平台变更：以下为当时面向 Zero 2 WH 的历史执行记录，模拟证据保持原样。当前硬件目标已改为 Raspberry Pi 5，旧板“已准备”状态不适用于新板；当前计划/下一步以 [System 项目记录](../../archive/system.md) 和 [ADR-0004](../../../../docs/decisions/0004-raspberry-pi-5-platform.md) 为准。

本文件保留早期整体阶段 M01 的执行历史，对应当前路线图 R01，不是 Initiative Milestone。独立 Project 里程碑见 [casxi · System](../../archive/system.md)：下文旧 M01-01 对应 `system/M00`，旧 M01-02 对应 `system/M01`；原始证据编号和提交不变。新工作优先从项目记录接续。

- 日期：2026-10-08（America/Los_Angeles）
- 工作状态：IN PROGRESS
- 验证结果：QUALIFIED（主机逻辑、交叉构建与固定 icount QEMU 模拟 PASS；原宿主时间派生模式 FAILED；Zero 2 WH 真机 NOT RUN）
- 范围：casxi-system 开发/模拟基线与轮询运行时，先模拟再上板。

### 已确认

用户已准备开发板、microSD 与 3.3V USB 串口适配器，并明确要求先进行模拟验证。本次使用 QEMU virt / Cortex-A53；该模型不等于 Zero 2 WH。

### M01-01：仓库与模拟基线

- 本步骤工作状态：COMPLETE；验收范围仅为开发与模拟基线。
- 独立本地仓库：`/Users/erthoaers/Documents/Calculator/casxi-system`，初始分支 main。
- 基线提交：`d6e6f2b3110b725871ab0a82e62c472f93816709`，`feat(boot): establish the QEMU ARM64 startup baseline`；提交后工作树干净。
- 单个 Rust package、固定 Rust 1.99.0 与 Cargo.lock、no_std/softfloat、无第三方 crate。
- AArch64 EL1 启动、栈/BSS、异常向量、PL011 轮询与串口回显；`!` 触发受控 BRK，报告 ESR/ELR 并停驻。
- 格式、Clippy、release 交叉构建、ELF 入口/段边界和反汇编检查通过。
- QEMU 11.1.2 独立启动 3 次均通过启动、发送后回显和受控异常诊断；缺 ELF 与协议负向检查符合预期。
- 原始结果与方法随 system 保存：`docs/validation.md`、`tests/qemu_smoke.py`、`artifacts/qemu-smoke/20261008T073839.923765Z-55787/summary.json`。
- ELF SHA-256：`604370fc0c82e5f9af809ce0721b47a4a6f2afbfe029d4cfe2f332482121c07d`。

### 2026-10-08：Python 环境统一

- system 提交：`c779617e1d424927546102cecd8d94aa23ccf724`，`build(python): use a project-local virtual environment`。
- 用户要求 Python 工具使用 venv；system 已建立并忽略 `.venv/`，构建/测试入口统一使用 `.venv/bin/python`（Python 3.14.7）。
- 隔离环境核对、ELF 检查与 3 次 QEMU 模拟全部 PASS；新证据：system 的 `artifacts/qemu-smoke/20261008T075153.344942Z-60245/summary.json`。
- ELF 哈希与初始基线一致；真机和其余阶段状态不变。

### M01-02：时钟与有界协作循环

- 本步骤工作状态：COMPLETE；验收限定为主机逻辑和固定 icount QEMU 配置。
- system 提交：`f61ffe0ecd149dbc7e459b28bd4fa990f335ab55`，`feat(runtime): add monotonic time and a bounded event loop`；分支 `feat/runtime-clock`。
- CNTVCT/CNTFRQ 时间读取、低 56 位回绕与溢出检查；100ms 虚拟时间周期任务，迟到合并为一次，不漂移原截止相位。
- 正常串口每轮至多处理 32 字节 RX / 32 字节 TX；固定队列拥堵时整段丢弃新输出并计数。`?` 查询 uptime、任务及输入输出统计；`!` 仍为致命 BRK。
- 主机逻辑测试 16/16 PASS，覆盖截止、回绕、倒退/溢出、持续输入、阻塞输出、队满恢复与 FIFO；格式、主机/裸机 Clippy、交叉构建及 ELF/反汇编通过。
- 原无 icount 配置多次 FAILED。完整一次计数从 3304312 倒退到 3233375；保护检查正确停驻，具体原因待查，未声称修复该时间源。
- 同一 ELF 加固定 icount 的 A/B 对照 20/20 PASS；默认使用 `-accel tcg,thread=single -icount shift=3,align=off,sleep=off`，随后启动回归 3/3、最终运行时测试 3/3 PASS。
- 测试保持持续输入，在跨不同 guest 周期的至少 3 个实时快照核对任务/输入共同推进；完整输入、回显与消费记账一致，受控负载软件输出丢弃为 0。临时 shift=0 的 1 次探针另行验证较慢虚拟时间的继续采样分支，不延长阶段截止。
- 工程契约及完整结果：system 的 `docs/runtime-clock.md`、`docs/validation.md`；原始测试和日志仍随 system 维护。
- 最终原始证据：`artifacts/qemu-runtime/20261008T082239.949003Z-72090/summary.json`；启动回归 `artifacts/qemu-smoke/20261008T081704.078484Z-69928/summary.json`。
- 原计时模式失败证据：`artifacts/qemu-runtime/20261008T081358.104001Z-67717/summary.json`；固定 icount 对照：`artifacts/qemu-runtime/20261008T081515.236698Z-68605/summary.json`。
- ELF SHA-256：`f190c42ffe39fed06a11473cef81aab67fa3658af57a79451530046d46d8a520`。
- 只验证虚拟时间功能；未承诺主机墙钟速率、硬件延迟/性能或真实串口吞吐，尚未启用中断、抢占和低功耗。

### 剩余范围

M01 总验收尚未完成：真实固件启动链、Zero 2 WH BSP、板上串口和重复上电均 NOT RUN；GIC/定时中断、可恢复异常、分配器等后续基础仍未完成。当前时间基础限定在固定 icount 配置，异常仍只验证有效栈上的致命同步异常；原时间模式间歇倒退保留为待查问题。

### 下一步

继续先模拟：下一步可加入 GIC、定时中断及返回现场，验证中断期间串口/任务继续工作，再推进 Zero 2 WH BSP。接板与写卡另行执行。本次不创建 CAS/UI/硬件/机械仓库或 submodule。

Linear 项目按实际启动建立，ID 与回读结果见 [对应记录](../../../../progress/linear.md)。


### 2026-10-08：system/M02–M03 限定模拟验收

- 沿用独立 Project 编号，本轮完成 system/M02 IRQ/返回帧和 system/M03 FDT/页堆/MMU 基础；不改写上方历史条件。
- system M02 提交 `16ad592`，M03 提交 `8772c00da2da6c8398d1d9cc45671d7f3ba02862`。主机 55/55、ELF 12/12、最终 QEMU 14/14 PASS（smoke/runtime/IRQ 各三次，memory 五组）。
- 完整来源：system `docs/validation.md`、`docs/interrupts.md`、`docs/memory.md`，原始结果留在 system `artifacts/`；当前权威结论见 [System 项目记录](../../archive/system.md)。
- R01 仍需 Pi 5 真机验收，保持 IN PROGRESS；原宿主时间派生模式失败/根因待查保留，M04–M07 未开始。下一步以当前项目记录为准。


### 2026-10-08 M05-0 前置机制

system 提交 `2b888ea2cd8b1324c503ba68a82b1d9f7541ae15` 完成内部对象/等待契约、持久固定对象池与构建标识/离线符号/有界回溯。Rust92、Python31、最终同构建QEMU19次启动 PASS，强制重链接一致；完整引用见 [当前 System 项目](../../archive/system.md)。M05整体仍 IN PROGRESS；EL0/抢占/capability/IPC、Pi5及应用运行时均未验收，R01仍需真机基础。M01原时间模式 FAILED 与历史收据保留。

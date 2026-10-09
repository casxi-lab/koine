# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `e720ec8a8e2b7f02697ce4e9529d941e6927b062`
- [System 项目](projects/system.md) IN PROGRESS；M05-0/A/B/C COMPLETE / PASS，均限各自已验证的主机与单核 QEMU 范围。
- M05 整体 IN PROGRESS；E IN PROGRESS，Thread/Endpoint capability、标量 ABI 与有界 call/reply 子项 PASS；D/F/G、M06/M07 仍 NOT RUN；M04 已进入首次实机启动准备，物理验收仍 NOT RUN。[R01](milestones/M01-system.md) 保持 IN PROGRESS / QUALIFIED，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU/WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。真实 EL0 Process/Thread 绑定动态页表、ASID、私有数据及用户/内核栈；每域 88 页，最多四域。完整 GPR/TLS/FP/SIMD 上下文支持暂停/恢复。IRQ/SVC 只访问复制状态，硬件返回永久根/启动栈后才修改所属资源。

调度已支持抢占轮转、睡眠/唤醒、三类优先级、周期 CPU 预算、父子额度与超用债务，以及退出观察和 join。新增持久逐进程 Thread capability 表与 `svc #0` 标量 ABI v0，调用者由实际分派域确定，支持查询、同空间受限派生、关闭、跨空间派生链撤销和终止。强引用及关闭祖先记录阻止对象提前回收；退出/故障/强杀时显式关闭本地表，自我终止不恢复用户执行。端点消息支持双字call/receive/reply、一次性回复、绝对超时/受信取消/死亡与关闭清理，8个call槽与8个receive槽独立保留。真实EL0返回x0–x5；立即接收不阻塞，待定操作接入拥有者等待。代码仍固定链接、每进程单线程；没有一般应用装载。

完整回归 Rust399、Python229、同一ELF的QEMU43次启动 PASS。IPC专项3次启动×2轮，186次请求（42次即时预期拒绝）、120次完成（72唤醒+48立即接收）、6576次抢占，含12次忙服务精确deadline IRQ。144对IPC进程/线程回收，与 `| } { ] [ > + &` 交错合计696对，free_before=free_after=131301376，端点/记录/引用/权限/等待/执行资源归零。完整收据 `artifacts/ipc-validation/20261009T013804Z/summary.json`，专项 `artifacts/qemu-ipc/20261009T013850.892074Z-44317/summary.json`；身份、审计与限制见[项目记录](projects/system.md)。

工具链/编辑器/符号工具在 `980e85c` 提交；当前 system 修改已提交。测试环境为 stable 配置选择的 Rust1.99.0、QEMU11.1.2、仓库 venv Python3.14.8。旧轮转夹具对短 SVC/复制使用受控的定时器输出屏蔽分派；四域及新 capability 夹具保持正常定时 IRQ。采样进展和预算账目不构成硬实时或 Pi 5 性能保证。

M04 准备：新增特性门控 `casxi-pi5-probe`，仍为单 Cargo package；独立入口/链接、固件 UART10 分频交接、有界输出和回显。Rust399、新增 Python43（制品20/启动包6/串口17）、双 binary target Clippy 与 QEMU smoke3 PASS；QEMU ELF 与上述 M05 基线逐字节相同。准备收据 `artifacts/pi5-preparation/20261009T025434Z/summary.json`；启动包 `artifacts/pi5-boot/20261009T025434Z-ce257cc3/`。之后已获用户清除授权，128GB microSD 完成 MBR/FAT32 制卡、7文件哈希及只读重新挂载回读，已安全弹出；收据 `artifacts/sd-card/20261009T030330Z/summary.json`。真实串口与上电验收仍 NOT RUN，细节见[项目记录](projects/system.md)。

## 复现与下一步

system 使用本仓 `.venv`；执行 README 的格式、主机测试、构建和十三组 QEMU 测试。新增 `.venv/bin/python tests/qemu_ipc.py` 与 `tests/test_ipc_protocol.py`；原有十二组独立回归。IPC诊断使用 `:`，原 `!` BRK 保留。

当前先推进 **M04 Pi 5 首次启动**：Pi 5 8GB、27W 电源、主动散热已确认；实际串口设备为 Waveshare USB TO TTL (D) / FT232RNL，SH1.0 仍接专用三针 UART。128GB microSD 已完成制卡并安全弹出。用户已确认串口接好、Pi 5 断电；厂商文档确认型号兼容与可选 3.3V TTL。等待用户装卡并选好 3.3V，再打开采集并提示上电。`usbmodem1234561` 属于其他线缆，不能作为 Debug Probe 使用；`usbserial-BG00W06M` 枚举为 FT232R，与已确认线缆对应。硬件 PASS 必须核对固件/镜像身份、入口与新鲜回显，并重复冷启动。M05-E 后续继续 notification 与等待集成，再推进消息权限转授/失败回滚、共享缓冲、同步预算转借/优先级传播及性能门。已准入IPC不随capability close/revoke取消；端点关闭单独结束等待。取消仍为受信控制器操作，用户时钟/取消接口、每主体保留节点额度、控制表/IPC预留、映射/IRQ/DMA撤权排空未实现。E不关闭；之后推进D/F/G。RT-00/01尚未开始，M04完整BSP、EEPROM兼容性和物理验证均未完成。

[Embassy 调研](../docs/research/embassy-runtime.md) 已记录以供 CAS/服务层参考；候选集成 NOT RUN。Python 与本机形式化编译/运行/检查仍是必需目标。M01 原宿主时间模式 FAILED/根因待查保留；Zero2WH 准备结论不继承给 Pi 5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，已写入并校验 microSD，硬件启动仍 NOT RUN。本次没有同步 Linear，已有记录见[管理记录](linear.md)。

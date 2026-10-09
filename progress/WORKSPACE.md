# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）；根目录 `/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `e6b9b22f0e65819cbd7e5576621fe43c36b5c2ee`
- [System 项目](projects/system.md) IN PROGRESS；M04/M05 IN PROGRESS，[R01](milestones/M01-system.md) IN PROGRESS / QUALIFIED。
- M05-0/A/B/C COMPLETE / PASS，仅各自限定主机/单核 QEMU 范围；E 的 Thread/Endpoint capability、标量 ABI、有界 call/reply 子项 PASS。D/F/G、M06/M07 仍 NOT RUN。

## 当前检查点

M04 **GIC、物理定时 IRQ 与可返回异常候选完成软件验证，真机 NOT RUN**。新增严格 Pi5 FDT 中断发现、GIC-400 非安全 Group1 读回、INTID30 物理定时器，以及一次 BRK / 8次IRQ / 9次完整寄存器帧检查；关闭定时器和中断后才进入READY/回显。仍是独立探针。

软件验证：Rust421、4项真实固件夹具、Python285、主机与所有目标Clippy PASS。共享机制QEMU5组PASS：EL1、EL2与真正EL3→非安全EL2三组正例、未授权Group0/错误BRK两组负例。普通内核当前ELF的memory5/smoke3 PASS，未重复历史M05全套。优化反汇编已审正常FDT链27904字节、IRQ链9248字节，64KiB栈；不是最坏栈形式化证明。

候选build-id `e92d72bc259377fba6ac22d04080364404ca6ba5`，启动包 `artifacts/pi5-boot/20261009T041523Z-efbf09e7/`，制品归档 `artifacts/pi5-irq-validation/20261009T042221Z/`，QEMU收据 `artifacts/boot-entry/20261009T042221.872441Z/summary.json`。具体哈希、范围和审查收据见[项目记录](projects/system.md)。用户确认microSD已插回Mac；重新核对原登记卡身份与原8文件后，候选已更新，8文件只读回读PASS并安全弹出。收据 `artifacts/sd-card/20261009T042719Z/summary.json`；旧8文件完整备份，实际仅镜像/清单内容变化。尚未打开串口或启动新镜像；等待用户装回卡并确认保持断电。

原EL1/FDT/UART镜像的三轮实机冷启动及三个新鲜回显PASS保持独立：`artifacts/pi5-el1-hardware/20261009T034808Z/summary.json`，旧build-id `65c1ec4ec3eebf4812065a386781e16b5ad326be`。Pi5 8GB、27W电源、主动散热、Waveshare USB TO TTL(D)/FT232RNL、专用三针UART和3.3V档；EEPROM `66f33f7e`/默认BL31未更新。旧镜像报告三段RAM合计8GiB减4MiB空洞；未确认空洞用途、完整RAM读写或分配器。

## 下一步与边界

卡已安全弹出；等待用户确认装回Pi5且保持断电，再先打开有界串口采集、通知用户上电，检查新镜像实机GIC/IRQ记录与新鲜串口挑战。Pi5 MMU、完整内核、PCIe/RP1最小GPIO仍NOT RUN；QEMU virt/Cortex-A76不代表Pi5 BSP或硬件时延。

M05-E 后续为 notification/等待集成、消息权限转授/失败回滚、共享缓冲、同步预算转借/优先级传播及性能门。单 Cargo package，按 `src/` 功能目录组织；固定链接负载、每进程单线程，尚无通用应用装载。完整机制、资源限制和历史收据统一见[项目记录](projects/system.md)。

Python 与本地形式化编译/运行/检查仍为必需目标；RT-00/01 尚未开始。[Embassy 调研](../docs/research/embassy-runtime.md) 供后续 CAS/服务层参考，候选集成 NOT RUN。M01 原宿主时间模式 FAILED、根因待查；不以固定 icount 模拟替代硬件时序验收。

工具链为 stable 选择的 Rust1.99.0、QEMU11.1.2、system `.venv` Python3.14.8；按 system README 复现。测试、原始日志与生成物留在 system，协调记录留在 build。

只有 build/system 两个本地仓库，无远程、其他空库或 submodule；本次未同步 Linear，已有管理记录见[Linear 记录](linear.md)。

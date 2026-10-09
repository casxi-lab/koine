# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）；根目录 `/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `aa244885e8e861b8e785da5996635c87eaea67dd`
- [System 项目](projects/system.md) IN PROGRESS；M04/M05 IN PROGRESS，[R01](milestones/M01-system.md) IN PROGRESS / QUALIFIED。
- M05-0/A/B/C COMPLETE / PASS，仅各自限定主机/单核 QEMU 范围；E 的 Thread/Endpoint capability、标量 ABI、有界 call/reply 子项 PASS。D/F/G、M06/M07 仍 NOT RUN。

## 当前检查点

M04 **EL1 入口、有界 FDT 与 UART 子项 PASS：三次实机冷启动、三个新鲜回显**。Pi 5 8GB、27W电源、主动散热；Waveshare USB TO TTL (D)/FT232RNL，专用三针 UART、3.3V 档。EEPROM `66f33f7e`、默认 BL31 未更新。此前 EL2/UART 的三次冷启动验收保留为独立历史结果。

每轮从 EL2 进入 EL1，控制状态和构建标识一致；物理计数器54MHz，推进12/25/12 ticks。固件 DTB 为80588字节，三段 RAM 合计8585740288字节（8GiB减4MiB空洞），两段固件保留区及镜像/栈/DTB排除一致；未推断空洞用途。分配器、MMU和完整 RAM 读写测试均未开启。

探针 build-id `65c1ec4ec3eebf4812065a386781e16b5ad326be`；完整实机收据 `artifacts/pi5-el1-hardware/20261009T034808Z/summary.json`。候选已提交，microSD更新8文件并只读回读，旧7文件备份，未格式化；制品/启动包/每轮日志、回显及哈希详见[项目记录](projects/system.md)。三次短测试不代表长期稳定性或完整 BSP 验收。

软件验证：Rust409、两个显式真实固件夹具、Python279 PASS；共享入口 QEMU2、当前普通内核 memory5/smoke3 PASS。历史 M05-E 的43次完整回归绑定旧 ELF，本轮未重跑全套。64KiB栈的普通 FDT 调用链审查为27776字节、余37760字节；不是全程序最坏栈形式化证明。

串口工具已关闭端口，恢复设置调用成功，未独立回读设置。最后确认状态为 Pi 5 上电；已告知用户可断电，尚未收到最终断电确认。

## 下一步与边界

下一项推进 BCM2712 **GIC、定时 IRQ 与可返回异常**，先核对真实 DTB/寄存器路径并保留模拟验证；Pi 5 MMU、完整内核与 PCIe/RP1 最小 GPIO 仍 NOT RUN。当前仍是独立探针，不能把 QEMU virt/Cortex-A76 当作 Pi 5 BSP。

M05-E 后续为 notification/等待集成、消息权限转授/失败回滚、共享缓冲、同步预算转借/优先级传播及性能门。单 Cargo package，按 `src/` 功能目录组织；固定链接负载、每进程单线程，尚无通用应用装载。完整机制、资源限制和历史收据统一见[项目记录](projects/system.md)。

Python 与本地形式化编译/运行/检查仍为必需目标；RT-00/01 尚未开始。[Embassy 调研](../docs/research/embassy-runtime.md) 供后续 CAS/服务层参考，候选集成 NOT RUN。M01 原宿主时间模式 FAILED、根因待查；不以固定 icount 模拟替代硬件时序验收。

工具链为 stable 选择的 Rust1.99.0、QEMU11.1.2、system `.venv` Python3.14.8；按 system README 复现。测试、原始日志与生成物留在 system，协调记录留在 build。

只有 build/system 两个本地仓库，无远程、其他空库或 submodule；本次未同步 Linear，已有管理记录见[Linear 记录](linear.md)。

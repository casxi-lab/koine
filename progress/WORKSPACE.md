# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）；根目录 `/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `8f6939e99f0ca8d53eccdb80845f7ca88b60ede6`
- [System 项目](projects/system.md) IN PROGRESS；M04/M05 IN PROGRESS，[R01](milestones/M01-system.md) IN PROGRESS / QUALIFIED。
- M05-0/A/B/C COMPLETE / PASS，仅各自限定主机/单核 QEMU 范围；E 的 Thread/Endpoint capability、标量 ABI、有界 call/reply 子项 PASS。D/F/G、M06/M07 仍 NOT RUN。

## 当前检查点

M04 MMU/页权限与有界页/堆分配候选 **软件 PASS，实机 NOT RUN**。system 提交 `8f6939e99f0ca8d53eccdb80845f7ca88b60ede6`；build-id `9f798944be9a790e4df21325bb6739a922ddde87`。候选映射RX/RO/RW/NX、4KiB栈guard和高设备地址，验证5次精确内存故障、alias/TLBI、32KiB低RAM页/堆清零回收及可选高RAM一页；缓存关闭。原有GIC/定时IRQ与UART回显继续在MMU开启后执行。

Rust424、4项固件夹具、Python288、格式/主机与目标Clippy，以及共享机制QEMU7组 PASS。普通内核重建ELF与旧验收哈希完全相同，复用旧memory5/smoke3收据，无新增启动。已审最大普通FDT链27936字节，64KiB栈；不宣称形式化最坏栈或坏SP恢复。

预验证收据 `artifacts/pi5-mmu-validation/20261009T050220Z/summary.json`；启动包 `artifacts/pi5-boot/20261009T045747Z-faafc69b/`。用户确认断电后返回microSD；旧8文件备份，镜像/清单两文件更新，8文件只读回读PASS并弹出，收据 `artifacts/sd-card/20261009T050236Z/summary.json`。当前等待用户确认卡装回且保持断电，再开串口并请求上电。

Pi5 8GB、27W电源、主动散热、Waveshare USB TO TTL(D)/FT232RNL、专用三针UART/3.3V档；EEPROM `66f33f7e`与默认BL31未更新。旧IRQ镜像三次冷启动与三次回显PASS保留为独立结果，见[项目记录](projects/system.md)。当前新镜像硬件结果不继承旧镜像。

## 下一步与边界

完成本候选的Pi5冷启动/内存/IRQ/新鲜UART验证，出现故障先定位再决定是否重建。完整RAM、缓存、EL0工作负载、完整内核、PCIe/RP1、DMA与SMP仍NOT RUN，M04整体不关闭。

M05-E 后续为 notification/等待集成、消息权限转授/失败回滚、共享缓冲、同步预算转借/优先级传播及性能门。单 Cargo package，按 `src/` 功能目录组织；固定链接负载、每进程单线程，尚无通用应用装载。完整机制、资源限制和历史收据统一见[项目记录](projects/system.md)。

Python 与本地形式化编译/运行/检查仍为必需目标；RT-00/01 尚未开始。[Embassy 调研](../docs/research/embassy-runtime.md) 供后续 CAS/服务层参考，候选集成 NOT RUN。M01 原宿主时间模式 FAILED、根因待查；不以固定 icount 模拟替代硬件时序验收。

工具链为 stable 选择的 Rust1.99.0、QEMU11.1.2、system `.venv` Python3.14.8；按 system README 复现。测试、原始日志与生成物留在 system，协调记录留在 build。

只有 build/system 两个本地仓库，无远程、其他空库或 submodule；本次未同步 Linear，已有管理记录见[Linear 记录](linear.md)。

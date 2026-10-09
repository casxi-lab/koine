# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）；根目录 `/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `e6b9b22f0e65819cbd7e5576621fe43c36b5c2ee`
- [System 项目](projects/system.md) IN PROGRESS；M04/M05 IN PROGRESS，[R01](milestones/M01-system.md) IN PROGRESS / QUALIFIED。
- M05-0/A/B/C COMPLETE / PASS，仅各自限定主机/单核 QEMU 范围；E 的 Thread/Endpoint capability、标量 ABI、有界 call/reply 子项 PASS。D/F/G、M06/M07 仍 NOT RUN。

## 当前检查点

M04 **GIC、物理定时 IRQ 与可返回异常探针子项 PASS：三次实机冷启动与三个新鲜串口回显**。同一镜像每轮均从EL2进入EL1，验证GIC-400非安全Group1、INTID30物理定时器、1次BRK返回、8次IRQ、9次完整寄存器帧检查；spurious/unexpected/errors均0，关闭定时器/GIC后进入READY并正常回显。仍是独立探针，M04整体不关闭。

同一build-id `e92d72bc259377fba6ac22d04080364404ca6ba5`；联合收据 `artifacts/pi5-irq-hardware/20261009T043336Z/summary.json`。每轮启动8522字节且哈希不同，各轮用户确认上电，后两轮前确认断电且指示灯熄灭；三次随机38字节挑战不同，均TX39/RX69且完整匹配。GIC报告320个INTID、Security Extensions、D_CTLR=1/C_CTLR=0x61，定时器54MHz、期限5400ticks。测试循环约1.30–1.32秒，不是IRQ时延。

实际DTB/RAM/保留区、构建、GIC状态跨三轮一致；RAM仍为8GiB减4MiB空洞，未推断空洞用途。Pi5 8GB、27W电源、主动散热、Waveshare USB TO TTL(D)/FT232RNL、专用三针UART/3.3V档；EEPROM `66f33f7e`与默认BL31未更新。

启动包 `artifacts/pi5-boot/20261009T041523Z-efbf09e7/`，制品归档 `artifacts/pi5-irq-validation/20261009T042221Z/`；microSD更新/只读回读收据 `artifacts/sd-card/20261009T042719Z/summary.json`，旧8文件完整备份，实际仅镜像/清单变化，未格式化。具体哈希、每轮日志与回显统一见[项目记录](projects/system.md)。旧EL1/FDT与最小UART验收保留为独立历史结果。

软件验证：Rust421、4项真实固件夹具、Python285、主机/所有目标Clippy PASS；QEMU共享机制3正例/2负例与普通内核memory5/smoke3 PASS，未重跑历史M05全套。已审普通FDT链27904字节、IRQ链9248字节，64KiB栈；不是全程序最坏栈形式化证明。

串口全部关闭，设置恢复调用成功，未独立回读；本次三轮短测试已结束，已告知用户可以断电。最后用户确认状态为上电，尚未收到最终断电确认。三轮通过不代表长期稳定性或完整BSP。

## 下一步与边界

下一项推进Pi5的MMU/页表、内存权限与内存分配基础，仍先验证通用机制，再准备独立实机镜像。当前Pi5分配器、完整RAM读写、MMU、完整内核、PCIe/RP1最小GPIO仍NOT RUN；不能把现有QEMU机制验收或本次有限IRQ探针当作这些能力的硬件结果。

M05-E 后续为 notification/等待集成、消息权限转授/失败回滚、共享缓冲、同步预算转借/优先级传播及性能门。单 Cargo package，按 `src/` 功能目录组织；固定链接负载、每进程单线程，尚无通用应用装载。完整机制、资源限制和历史收据统一见[项目记录](projects/system.md)。

Python 与本地形式化编译/运行/检查仍为必需目标；RT-00/01 尚未开始。[Embassy 调研](../docs/research/embassy-runtime.md) 供后续 CAS/服务层参考，候选集成 NOT RUN。M01 原宿主时间模式 FAILED、根因待查；不以固定 icount 模拟替代硬件时序验收。

工具链为 stable 选择的 Rust1.99.0、QEMU11.1.2、system `.venv` Python3.14.8；按 system README 复现。测试、原始日志与生成物留在 system，协调记录留在 build。

只有 build/system 两个本地仓库，无远程、其他空库或 submodule；本次未同步 Linear，已有管理记录见[Linear 记录](linear.md)。

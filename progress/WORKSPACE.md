# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）；根目录 `/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `c65eb59f2a2ce766d42c48d5cd75c3a37b1d1038`
- [System 项目](projects/system.md) IN PROGRESS；M04/M05 IN PROGRESS，[R01](milestones/M01-system.md) IN PROGRESS / QUALIFIED。
- M05-0/A/B/C COMPLETE / PASS，仅各自限定主机/单核 QEMU 范围；E 的 Thread/Endpoint capability、标量 ABI、有界 call/reply 子项 PASS。D/F/G、M06/M07 仍 NOT RUN。

## 当前检查点

Pi5完整内核目标 **构建/制品审核与共享机制模拟 PASS**。`pi5-kernel` 接入独立入口/链接布局、UART10、实际Pi5资源发现、cache-off MMU与持续CNTPCT/INTID30；完整异常向量、EL0调度/IPC代码共用。`physical-kernel-test` 在通用virt上验证EL1、EL2、Secure→NS入口及Group0拒绝，不是Pi5板级模拟。

Rust443、显式固件夹具4、Python300、格式/各目标Clippy、默认缓存开启内核43次QEMU启动、独立有限探针7组与完整物理内核4组 PASS。两个新配置优化ELF均无独占/RMW指令或CNTVCT读取。Pi5完整内核raw 734344字节，build-id `34a6367e42192f7f5557b6262cc6c7e0c649ab5d`；联合收据 `artifacts/kernel-integration-validation/20261009T063722Z/summary.json`，精确身份和全部边界见[项目记录](projects/system.md)。

实机验收仍绑定 `8f6939e99f0ca8d53eccdb80845f7ca88b60ede6` 的 MMU/有界分配探针，三轮完整冷启动和新鲜回显 PASS；build-id `9f798944be9a790e4df21325bb6739a922ddde87`。硬件联合收据 `artifacts/pi5-mmu-hardware/20261009T050701Z/summary.json`，已装卡启动包 `artifacts/pi5-boot/20261009T045747Z-faafc69b/`。本轮重建的 Pi5 探针身份不同，硬件 NOT RUN；没有替换 microSD。精确身份和历史范围见[项目记录](projects/system.md)。

Pi5 8GB、27W电源、主动散热、Waveshare USB TO TTL(D)/FT232RNL、专用三针UART/3.3V档；EEPROM `66f33f7e`与默认BL31未更新。本轮未访问串口或存储卡；电源状态未重新确认。

## 下一步与边界

下一步准备完整内核专用启动包与串口验证协议，并完成实际启动/用户态/异常调用链栈审查，再进行独立实机验收。当前只有已校验的ELF/raw/config，尚无完整内核启动包，探针制卡/验收脚本不能直接套用。Pi5沿用缓存关闭基线；完整RAM、缓存、EL0工作负载、完整内核、PCIe/RP1、DMA与SMP的硬件门仍NOT RUN，M04整体不关闭。

M05-E 后续为 notification/等待集成、消息权限转授/失败回滚、共享缓冲、同步预算转借/优先级传播及性能门。单 Cargo package，按 `src/` 功能目录组织；固定链接负载、每进程单线程，尚无通用应用装载。完整机制、资源限制和历史收据统一见[项目记录](projects/system.md)。

Python 与本地形式化编译/运行/检查仍为必需目标；RT-00/01 尚未开始。[Embassy 调研](../docs/research/embassy-runtime.md) 供后续 CAS/服务层参考，候选集成 NOT RUN。M01 原宿主时间模式 FAILED、根因待查；不以固定 icount 模拟替代硬件时序验收。

工具链为 stable 选择的 Rust1.99.0、QEMU11.1.2、system `.venv` Python3.14.8；按 system README 复现。测试、原始日志与生成物留在 system，协调记录留在 build。

只有 build/system 两个本地仓库，无远程、其他空库或 submodule；本次未同步 Linear，已有管理记录见[Linear 记录](linear.md)。

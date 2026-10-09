# casxi · System：项目里程碑

- Linear Project：P-ERT-25 / UUID `4f0b4909-3f83-4c29-9c62-0876be55daaf`，名称 [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168)。
- Git 仓库：`casxi-system`；项目工作状态：IN PROGRESS。
- 职责：系统内核、板级驱动、syscall/SDK、应用服务、运行时适配及系统集成；覆盖系统软件的持续演进，不等同于某一个整体路线图阶段。
- 本项目独立从 M00 编号；跨项目记录使用 `system/M00` 等完整引用。其他 Project 可以有自己的 M00，二者不是同一个 Milestone。

## 里程碑与当前验收

| 引用 | Linear 显示名 | 工作状态 | 验证结果与验收条件 |
| --- | --- | --- | --- |
| system/M00 | M00 · QEMU 启动基线 | COMPLETE | PASS，仅模拟：固定 Rust 工具链、交叉构建、ELF/EL1 启动、串口回显和致命 BRK 诊断 |
| system/M01 | M01 · 单调时钟与协作循环 | COMPLETE | QUALIFIED：主机逻辑与固定 icount 模拟 PASS；原宿主时间派生模式 FAILED，根因待查；不代表硬件时序 |
| system/M02 | M02 · 中断与异常返回 | COMPLETE | PASS，仅 QEMU：GICv2/定时 IRQ、完整 GPR/NZCV/SP 恢复、负载推进与 FP 禁止陷阱；未实现 EL0/抢占/FP 上下文切换 |
| system/M03 | M03 · 内存与分配基础 | COMPLETE | PASS，限定主机/QEMU：FDT/保留区、页/堆所有权与清零、OOM/回收、MMU RO/NX/guard/Device/TLBI、高 PA；cache 关闭，完整应用隔离/配额在 M05 |
| system/M04 | M04 · Raspberry Pi 5 板级验证 | IN PROGRESS | 最小 EL2/UART、EL1/FDT、GIC/物理定时 IRQ/异常返回、MMU/页权限及有界页/堆分配各自有限子项均通过三次真机冷启动与三个新鲜回显；MMU探针包含4GiB地址处一页读写，缓存关闭；完整 EL1 内核、完整 RAM 读写、缓存、PCIe/RP1 GPIO 仍待验收 |
| system/M05 | M05 · 用户态与系统调用 | IN PROGRESS | M05-0/A/B/C COMPLETE / PASS（限各自主机与单核 QEMU 范围）：隔离、完整上下文、调度/join、四域父子额度通过；E IN PROGRESS，Thread/Endpoint capability、标量 ABI 与有界 call/reply 子项 PASS；notification/转授/共享缓冲/预算转借待实现；D/F/G 仍 NOT RUN |
| system/M06 | M06 · 应用服务与界面桥接 | PLANNED | NOT RUN：EL0 服务拓扑/驱动迁移/恢复、文件/VFS、文档/作业/GUI；实例代次、取消/背压、焦点/权限；主机/QEMU/真实 ui 分列 |
| system/M07 | M07 · 运行时适配与联合验收 | PLANNED | NOT RUN：真实 Python 与本地形式化编译/运行/检查均为必需门；记录版本、资源、停止/故障、I/O/文件、GUI/设备联合结果；算法/移植成果归对应组件 |

这些 Milestone 全部属于 `casxi · System` Project，Initiative 只聚合各 Project。编号用于组织成果，不自动授权接板、写卡、采购或把后续实现标为已开始。M02/M03 及后续工作包见 [底层实现计划](../../docs/system-implementation-plan.md)，M04 继续遵循先模拟、再真机。

## 已完成成果与历史映射

- `system/M00` 对应旧记录 `M01-01`；system 基线提交 `d6e6f2b3110b725871ab0a82e62c472f93816709`。Python venv 后续提交 `c779617e1d424927546102cecd8d94aa23ccf724`。
- `system/M01` 对应旧记录 `M01-02`；system 提交 `f61ffe0ecd149dbc7e459b28bd4fa990f335ab55`。主机 16/16、固定 icount 对照 20/20、最终启动和运行时各 3/3 PASS；原时间模式失败证据保留。
- 详细执行记录继续保存在 [历史系统基础记录](../milestones/M01-system.md)，不重写旧提交、测试日志或证据编号。实现与原始结果仍在 system 仓库。
- 整体路线图的 R01（旧 M01）还要求真机基础验收，目前 IN PROGRESS / QUALIFIED；局部模拟里程碑完成不能关闭 R01，也不能关闭整个 System Project。

## 当前检查点：Pi5 完整内核目标与持续物理定时器

2026-10-08（America/Los_Angeles），system 提交 `c65eb59f2a2ce766d42c48d5cd75c3a37b1d1038`，分支 `feat/user-address-spaces`。**Pi5完整内核交叉构建、制品审核和通用virt共享机制模拟 PASS；完整内核实机 NOT RUN。** M04/M05/R01/System 保持 IN PROGRESS。

`pi5-kernel` 为同一个 `casxi-system` 二进制选择Pi5 BSP：镜像入口 `0x80000`，镜像/BSS/guard/64KiB启动栈整体止于 `0x14f000`，低于固定DTB `0x200000`。共享EL1/EL2入口建立内核运行环境，随后安装完整异常向量；UART10沿用固件波特率配置，Pi5资源适配器核对实际 `soc@107c000000` 下UART绑定、GIC、RAM与启动/固件排除。当前分配窗口仍为低128MiB，高RAM仅保留完整库存与一页诊断资格。

持续服务采用CNTPCT与CNTP/INTID30，串口主循环期间按10ms重设期限，固定EL0负载期间使用调度/等待的绝对期限。GIC按非安全视图核对权限、优先级、使能与转发；固件未授予Group1时在READY前拒绝。缓存保持关闭，Normal RAM与页表遍历为Non-cacheable，Device映射不变。用户拷贝核对所选Normal属性；单写者的诊断标记/计数器采用有界原子load/store，优化ELF另审查独占/RMW指令及虚拟计数器读取。此约束不提供SMP同步或性能保证。

`physical-kernel-test` 仍使用virt地址，同时接入共享物理入口、cache-off MMU和持续CNTP。EL1、EL2、测试Secure→Non-secure EL2三个正例各运行两轮IPC及交错的隔离、上下文、调度、预算、join、quota、capability/资源回收测试；另一个Group0负例必须终止。测试还覆盖禁用的Secure RAM不进入非安全分配图，以及固定上游合成DTB中的UART10绑定。它不是Pi5板级模型。

| 验证范围 | 结果与收据 |
| --- | --- |
| Rust/固件夹具 | 443项常规测试（新增4项）及4项显式固定固件夹具 PASS |
| 静态检查 | fmt、主机Clippy、默认/独立探针目标及两个新增内核配置Clippy、技术文档链接与空白检查 PASS |
| Python | 300项 PASS，新增12项含镜像/配置/指令与物理启动记录变异；符号化定位随入口模块更新 |
| 默认缓存开启内核 | 最终同一ELF共43次QEMU启动 PASS；build-id `f0e8a9cae4c74e3af1c99dc3421479f93a32ada9`；ELF SHA256 `9afe1297c351610a658def70f97924f33661ab51e9b11d6fca562118beb561fd` |
| 完整内核物理配置 | 3正例+1拒绝，共4组 PASS；`artifacts/physical-kernel-tests/20261009T063836.336723Z/summary.json`，原始ELF SHA256 `9affc2bf7fb462bb52e8add58d2f7fcc2242034debfbe6c09b397c5a6373f106` |
| 独立有限探针回归 | 7组共享入口/异常/MMU/中断测试 PASS；`artifacts/boot-entry/20261009T063926.777088Z/summary.json`；原始ELF SHA256 `7a1bd50daf59d820e91f01e817eb41cc01a80e86fb2bcdec763ae5e93becfa49` |
| Pi5完整内核制品 | build-id `34a6367e42192f7f5557b6262cc6c7e0c649ab5d`；ELF SHA256 `811db6ec4ae3f8e0e0c0636ab03be074e395c3397ec873cb3b01fd7e2f14e820`；raw SHA256 `7d558928622e2f86a1cf8b7544229cab27d2be92cda4f5b425937216a6e897b9`，734344字节；硬件 NOT RUN |
| 重建有限探针 | build-id `3868d903eb510e7792a92b600e66d5b1df701e72`；ELF SHA256 `d1eff854a0495c470f72a93d89e4bd9062c986eff32c1189770331c55889559c`；此新镜像硬件 NOT RUN，不继承旧探针验收 |
| 联合收据 | `artifacts/kernel-integration-validation/20261009T063722Z/summary.json`，SHA256 `3c32b6c5b7c5f5755a883364a04de03ffa08b042101945650e07ffe1547c50e9`；含源码与技术文档哈希、最终制品快照、各入口收据和逐命令日志 |

本轮未访问串口或microSD，未生成完整内核启动包。现有探针的制卡/采集审核工具绑定探针文件名与协议，不能直接用于完整内核验收。优化制品的固定函数序言有初步检查，但不作为完整调用链/最坏栈证明。下一步补完整内核的独立启动包与串口测试协议，核对实际启动/用户态/异常调用链栈余量，再做单独实机验收；先冻结候选并校验制品，再协调断电、目标卡识别和写卡。Pi5缓存、全部RAM、完整EL0工作负载、完整内核、PCIe/RP1、DMA和SMP的各自硬件门保持NOT RUN，既有实机PASS仍只绑定 `8f6939e` 有限探针；本轮未同步Linear。

## 已验收检查点：内核平台资源接入

2026-10-08（America/Los_Angeles），system 提交 `b922af1a8f6ac3c68e6034681d47c83df32c58e4`，分支 `feat/user-address-spaces`。**主机验证和单核 QEMU 内核集成 PASS；Pi5 完整内核与本轮新探针的实机运行 NOT RUN。** M04/M05/R01/System 均保持 IN PROGRESS。

实现 `platform::MemoryPlan` / `Devices`，将完整64位RAM图、至多128MiB连续受管窗口、镜像/BSS/栈/DTB存储、固件保留区和三个UART/GIC窗口作为有界校验描述。排除范围向外扩展到4KiB整页；跨RAM空洞或bank边界、启动存储与固件同页冲突、设备重叠RAM、溢出及超容量输入均拒绝。reusable保留区仍排除，容量限制不截断已发现的高RAM。

内核启动描述只发布一次并保持不可变，页表、临时分配验证、持久页分配器及EL0物理页清零共同消费；设备树与固定地址、INTID27、冷缓存/页表启用策略移入virt BSP。内核另检查完整镜像已列入启动保留区、诊断高页的大小与对齐，以及每个设备的实际转换和Device属性。`MemoryPlan::from_pi5` 仅投影已发现的Pi5内存信息；不自动选择Pi5入口或IRQ实现。

| 验证范围 | 结果与收据 |
| --- | --- |
| Rust | 常规439项 PASS，新增15项覆盖资源边界、实际分配排除和Pi5投影；4项显式固定固件夹具 PASS |
| 格式/静态检查 | fmt、主机Clippy、包含全部3个目标二进制的Clippy PASS；英文技术文档链接及空白检查 PASS |
| Python | 完整288项 PASS，覆盖当前普通内核与Pi5重建制品 |
| 普通内核 QEMU | 最终同一ELF共43次启动 PASS：smoke/runtime/irq/userspace/context/scheduler/budget/join/quota/capabilities/ipc各3次，memory/foundations各5次 |
| 共享入口机制 | 7组 PASS，包含EL1、EL2、Secure→NS、高地址及三个拒绝场景；`artifacts/boot-entry/20261009T060219.431786Z/summary.json`，对应ELF SHA256 `b92485758d9af78711105746d43d188252fc30c9e9f7ffa0cccb2268b4214f0d` |
| 普通内核身份 | build-id `77ca50b2a8bc398174a7342365b6a43ebcdadbff`；ELF SHA256 `07ff3bf5fcbd9e09c74c8cecc1393fb73d5db4d1df5d4afc662dcb7981d1cca7` |
| 新Pi5制品 | 交叉构建/制品检查 PASS；build-id `538166209525b1faa47de21c642b93a6519b4b3c`；ELF SHA256 `72c36392d0a789371819c95c790a27624300a21ee1abd6007ddd720070b4797c`；raw SHA256 `0398d428837e01dd1d6c43e664415e11615f9800764e8e9d50ce1826dc2e3c33`；硬件 NOT RUN |
| 联合收据 | `artifacts/platform-validation/20261009T060447Z/summary.json`，SHA256 `5a6a1fe9503a0195808aa670f3c5e25e1fd182a01694869e2be3811639a3d493`；同目录保存逐命令日志、源码哈希和冻结ELF/raw |

普通内核仍是QEMU virt/Cortex-A76、单CPU、128MiB低RAM分配窗口，缓存开启；高RAM只作临时映射诊断。Pi5投影测试使用合成bank布局及源DTB经overlay合成的占位RAM，不能替代实机容量或新内核验证。实机PASS继续只适用于下述`8f6939e`镜像；本轮未接串口、未替换microSD、未同步Linear。

下一步集成Pi5完整内核的入口/链接布局、持续物理计数器与INTID30服务；先审计现有原子操作及缓存假设，避免直接沿用virt的冷缓存策略。随后进行新目标的模拟验证、制品审核，再形成独立硬件候选。EL0工作负载、持续调度/IPC、完整内核、cache/DMA/SMP、PCIe/RP1均需要各自的Pi5验收。

## 已验收检查点 M04 MMU 与有界内存分配实机子项通过

2026-10-08（America/Los_Angeles），system 提交 `8f6939e99f0ca8d53eccdb80845f7ca88b60ede6`，分支 `feat/user-address-spaces`。**软件验证 PASS；本镜像三次完整实机冷启动及三个新鲜双向回显 PASS**。每轮均由用户确认断电、指示灯熄灭，重新打开采集并确认端口后再请求上电。新镜像独立验收，此前 GIC/定时 IRQ 的三轮硬件结果仍绑定旧镜像。M04/M05/R01/System 均保持 IN PROGRESS。

候选在 FDT 发现后启用 4KiB 页、39位VA与CPU报告的PA宽度，按 RX/RO/RW、NX、EL0拒绝、Device-nGnRnE 和 Normal Non-cacheable 分页。只映射镜像、64KiB栈、UART/GIC和测试区域，新增4KiB未映射栈保护页，缓存保持关闭。低32KiB测试池从4MiB至256MiB内按实际FDT排除镜像/DTB/固件保留区后选择；另选择4GiB以上的一页，8GB实机验收必须执行该高地址读写。

五次精确故障验证代码写、只读数据写、保护页读、数据执行及撤销映射；alias break-before-make/重映射/撤销共三次TLBI，临时别名在分配器运行前移除。真实页/显式堆分配覆盖清零、重分配清零、对齐、OOM、错误所有者、过期/重复回收和相邻数据不变，归还后空闲基线分别32KiB/8KiB。堆退出后才回收父页；不是Rust GlobalAlloc或持久应用堆。之后原有1BRK/8IRQ/9帧检查及UART回显在MMU开启状态继续运行。

| 范围 | 结果 |
| --- | --- |
| Rust | 424项常规测试及4项显式真实固件夹具 PASS；格式、主机与全部目标二进制 Clippy PASS |
| Python | 完整288项 PASS；独立实机日志审查器6组/92个语义变异在普通与 `-O` 模式 PASS |
| 通用 QEMU | 7组 PASS：EL1、EL2、Secure→NS入口；4097MiB高地址；Group0、错误BRK和未武装guard三个负例。`artifacts/boot-entry/20261009T045820.392436Z/summary.json` |
| Pi5制品 | build-id `9f798944be9a790e4df21325bb6739a922ddde87`；ELF SHA256 `41dcb4207b3794119bef4b158ee6b5fb1b024d039208846d8acb14cae4c52c2b`；raw SHA256 `07134f5d9be2e449ab4efa956f22cc7596fa25491f417117d8cc16eb8afeb9ea`，77888字节；页表根`0x95000`、guard`0xa7000`、image_end`0xb8000` |
| 优化制品审查 | `artifacts/pi5-mmu-review/20261009T045913Z/review.json`：普通FDT已审链27936字节、IRQ9280字节、受控内存故障8144字节、分配链9584字节，均低于64KiB；不是完整最坏栈形式化证明，无坏SP恢复承诺 |
| 普通QEMU内核 | 重建ELF与既有 `fea892e282fd12b6804639c5be19140dced0e1376c0f9f468f3f09faeddf0c24` 逐字节哈希一致，复用既有memory5/smoke3收据；未新增这些启动，不扩大历史M05回归 |
| 固定候选 | `artifacts/pi5-mmu-validation/20261009T050220Z/summary.json` 与同目录ELF/raw/审查工具；启动包 `artifacts/pi5-boot/20261009T045747Z-faafc69b/` |
| microSD | 用户确认断电后卡插回Mac；重新识别同一外部物理卡及UUID，备份旧8文件，仅更新镜像与bundle清单；8文件只读重挂载回读并安全弹出。`artifacts/sd-card/20261009T050236Z/summary.json`，旧文件在同目录`previous-boot/` |
| 实机 | 三次完整冷启动及三个新鲜回显 PASS；联合收据 `artifacts/pi5-mmu-hardware/20261009T050701Z/summary.json`，逐轮重审原始字节、构建身份、内存/设备状态和时间顺序 |

实机使用40位PA、11张页表，根`0x95000`，TCR=`0x200803019`、MAIR=`0x4400`、SCTLR=`0x30d80801`。五次精确故障和三次TLBI全部通过；低测试池`[0x400000, 0x408000)`清零、分配及回收后恢复32768字节，临时堆恢复8192字节，6项拒绝检查通过；高页`[0x100000000, 0x100001000)`实际读写/清零通过。堆使用显式API，不是持久应用堆或Rust GlobalAlloc。

本镜像实机DTB长度80596字节，排除范围`[0x200000, 0x213ad4)`；镜像/BSS/保护页/栈整体排除`[0x80000, 0xb8000)`。RAM仍为三段、合计8GiB减4MiB；仅所选测试区域实际读写，不据此推断全部RAM正常。原有一次BRK、8次物理定时IRQ和9次寄存器帧检查在MMU开启后均通过，unexpected/errors/spurious均为0。

| 轮次 | 完整启动日志及审查 | 新鲜回显 | 日志字节 / 循环elapsed_ticks |
| --- | --- | --- | --- |
| 1 | `artifacts/hardware-uart/20261009T052236Z-dbcbd77dd5b2/` | `artifacts/hardware-echo/20261009T052447Z-e1058c80/` | 8779 / 46792931 |
| 2 | `artifacts/hardware-uart/20261009T052512Z-95d9480bf2ee/` | `artifacts/hardware-echo/20261009T052720Z-0705d8dc/` | 8779 / 46792774 |
| 3 | `artifacts/hardware-uart/20261009T052904Z-0348c8f4334f/` | `artifacts/hardware-echo/20261009T053110Z-d13e3ccf/` | 8779 / 46784664 |

每轮独立挑战为38字节随机ASCII内容加LF，精确核对39字节发送及69字节响应；三个nonce互不重复且未出现在各自启动日志中。elapsed_ticks覆盖完整有限循环，不是IRQ时延。空采集窗口及开头缺失/乱码的日志保留在联合收据同目录`preliminary-attempts.json`、`additional-attempts.json`，均未计入三轮验收；其中一次虽有完整探针PASS输出，仍因早期固件日志不完整而被审查器拒绝。预验证与制卡收据保留生成时的NOT_RUN快照，当前硬件结果以新的联合收据为准。

串口全部关闭，恢复设置调用成功，未独立回读设置；已告知用户可以断电，最后确认仍是第三轮上电。下一步梳理完整内核的Pi5平台接口与集成，沿用缓存关闭基线并先模拟验证；缓存开启及PCIe/RP1分别验收。

有限探针不代表完整8GB读写、真实EL0应用、cache/DMA/SMP、完整内核或PCIe/RP1验收。EEPROM/固件版本、配置及CMA专用overlay不变；本次未同步Linear。实现仓库仅保留英文技术说明，过程与验收范围归本协调记录。

## 已验收检查点 M04 GIC、物理定时 IRQ 与异常返回实机子项通过

2026-10-08（America/Los_Angeles），system 分支 `feat/user-address-spaces`，提交 `e6b9b22f0e65819cbd7e5576621fe43c36b5c2ee`，候选实现 BCM2712 GIC-400 与非安全物理定时器 INTID30 的有限诊断。**主机/构建/单核 QEMU PASS，同一候选的三次实机冷启动与三个新鲜双向串口回显 PASS。** microSD 已更新并只读回读校验。此前 EL1/FDT 与 UART 实机验收仍只绑定其原有镜像。本子项不关闭 M04、M05 或 R01。

FDT 发现核对四段 GIC 地址、控制器 phandle/继承 interrupt-parent、timer 四项 PPI 顺序及 `0x0f08` flags；寄存器访问使用真实 BCM2712 distributor `0x107fff9000` 与 CPU interface `0x107fffa000`，不复用 virt 地址。驱动在非安全视图要求固件已将 INTID30 分配给 Group1，通过权限/优先级/使能读回拒绝不可用状态，不自行写 Secure group assignment。

共享机制检查一次精确 PC/ESR 的 `BRK #0xc7` 返回，然后接收8次100µs物理定时器中断，验证31个通用寄存器、NZCV、SP和返回状态；IRQ中不打印、不分配、不执行原子 RMW。最后关闭定时器和GIC转发，核对PPI不再使能/active/pending，才输出READY并进入UART回显。失败路径关闭已取得的中断转发或停止异常；不是完整调度器、持续时钟服务、任意异常恢复或SMP驱动。

| 范围 | 结果与身份 |
| --- | --- |
| Rust | 421项常规主机测试、4项固定版本真实设备树夹具 PASS；格式与主机/所有目标二进制 Clippy PASS |
| Python | 完整测试285项 PASS（包含Pi 5 ELF 实际字节变异22项与启动协议7项）；独立实机日志审查工具6组/73个语义变异在普通与 `-O` 模式 PASS |
| QEMU 共享入口/中断 | 5组 PASS：直接EL1、EL2→EL1、EL3→非安全EL2→EL1；Group0未授权PPI和错误BRK两个负例按预期拒绝。`artifacts/boot-entry/20261009T042221.872441Z/summary.json`；ELF SHA256 `bc06848ac0e53dddb2915d8733ff7dbdd97603feaacc5c9851c1128580655881` |
| 普通内核回归 | 当前ELF SHA256 `fea892e282fd12b6804639c5be19140dced0e1376c0f9f468f3f09faeddf0c24`，memory5/smoke3 PASS；收据 `artifacts/qemu-memory/20261009T042218.139699Z-65304/summary.json` 与 `artifacts/qemu-smoke/20261009T042219.652885Z-65269/summary.json`。历史43次完整M05回归不套用到此ELF |
| Pi 5 制品 | build-id `e92d72bc259377fba6ac22d04080364404ca6ba5`；ELF SHA256 `d59c8a66176f2e85c490018756d9edb7152fde18ff4b377be27657898dc30ad2`；raw SHA256 `a7b26db0b96a22f620faaa19ff2e7a87972e5b4d5eb1ac770ab4f46ac50c35e6`；raw65600字节，image/64KiB栈截止`0xa2000`，返回向量`0x81800` |
| 不可变候选 | `artifacts/pi5-irq-validation/20261009T042221Z/`；启动包 `artifacts/pi5-boot/20261009T041523Z-efbf09e7/`；沿用固定固件DTB/仅禁用CMA的overlay和8项配置 |
| 优化制品审查 | `artifacts/pi5-irq-review/20261009T041534Z/review.json`：普通FDT已审调用链27904字节、IRQ/BRK活动链9248字节，均在65536字节栈内；完整向量槽和GPR帧偏移核对；可达探针路径无SIMD，整份ELF仍保留未调用的上下文SIMD汇编。没有exclusive/LSE指令。不是全程序最坏栈/故障递归形式化证明 |
| 制卡 | PASS：用户确认卡插回Mac；重新核对disk24外部USB物理卡127865454592字节、UUID `ACDBB330-3DC6-3152-A303-1857377E6A07`及原8文件身份，备份并回读所有旧文件后只更新镜像/清单。8文件只读重挂载回读PASS且安全弹出；收据 `artifacts/sd-card/20261009T042719Z/summary.json`，旧文件位于同目录 `previous-boot/`。没有格式化或修改EEPROM |
| 真机 | PASS：同一镜像三次冷启动，每轮1BRK/8IRQ/9帧检查、spurious/unexpected/errors=0、stopped=1，以及三个独立新鲜回显；联合收据 `artifacts/pi5-irq-hardware/20261009T043336Z/summary.json` |

实机各轮记录如下，启动日志在 `artifacts/hardware-uart/`，回显在 `artifacts/hardware-echo/`：

| 轮次 | 启动目录 | 新鲜回显目录 | IRQ测试完整循环ticks |
| --- | --- | --- | --- |
| 1 | `20261009T043217Z-af6777efbccc` | `20261009T043336Z-5eb0c771` | 70287541 |
| 2 | `20261009T043457Z-292af5a5f692` | `20261009T043605Z-ef4a9c79` | 70282455 |
| 3 | `20261009T043635Z-b42dbb87aca8` | `20261009T043749Z-b1f1e097` | 71520592 |

每份启动8522字节、原始SHA256不同，审查器核对完整连续探针输出、固件/镜像身份、内存排除、FDT中断绑定、GIC读回和有限测试结果；每轮均使用不同的38字节随机挑战，TX39/RX69逐字节及哈希核验。联合审查还绑定已校验microSD清单，核对每轮启动/回显时间顺序、挑战此前未出现、跨三轮稳定状态和归档审查器身份。首轮在用户确认卡装回/保持断电后开启采集；后两轮之前用户均确认断电且指示灯熄灭，每轮在采集端口实际打开后确认上电。

GIC读回为 `TYPER=0xfc69`（320 INTID、有安全扩展），distributor IIDR=`0x200143b`、CPU IIDR=`0x202143b`、PIDR2=`0x2b`；非安全控制D_CTLR=`0x1`、C_CTLR=`0x61`、PMR=`0x80`、BPR=`0x3`、timer priority=`0x40`、配置字段=`0x1`（level，低位为实现只读值），初始PPI active/pending均0。每轮物理计数器54MHz、设定期限5400ticks；早期计数器推进11/11/12ticks。实际RAM/保留区与旧EL1/FDT镜像报告一致，完整加载镜像/64KiB栈排除扩展至`0xa2000`。

100µs为每次从当前计数器重新设置的一次性期限；上述约1.30–1.32秒elapsed覆盖MMU/cache关闭下整个4百万次测试循环，不是IRQ时延、吞吐指标或固定周期精度保证。三次短测试不建立长期稳定性。串口工具均已关闭，恢复设置调用成功，未独立回读设置；已告知用户测试结束、可断电，最后确认状态仍为第三轮上电。

下一步推进Pi5 MMU/页表、权限与内存分配基础，先验证模拟后准备实机镜像；EEPROM保持不变。分配器/完整RAM读写、MMU、完整内核、PCIe/RP1仍未在Pi5验收。M04/M05/R01与整个System Project保持IN PROGRESS；本次未同步Linear。

## 已验收检查点 M04 EL1 入口与 DTB 三次实机验收通过

2026-10-08（America/Los_Angeles），system 分支 `feat/user-address-spaces`，提交 `aa244885e8e861b8e785da5996635c87eaea67dd`；以下结果绑定该提交与候选构建身份。M04 IN PROGRESS；此前最小 EL2/UART 的三次冷启动与三个新鲜回显 PASS 保留。**EL1/FDT 子项三次实际冷启动及三个独立新鲜双向 UART 回显 PASS**。各轮之间用户确认断电且指示灯熄灭；本子项通过不关闭 M04。实际硬件结果与共享入口 QEMU 结果分开记录。

候选实现共享 EL2→EL1/直接 EL1 入口，进入 EL1h、建立独立异常向量、关闭转换/缓存与 FP/SIMD、屏蔽异常，并检查物理计数器可读且推进。DTB 只接受固件参数 `0x200000`：先读取40字节头，再核对40..128KiB长度和结构；要求固定固件 RAM 在读取期间不可变，不解引用任意地址。纯解析层核对 Pi 5/BCM2712 compatible、两 cell 根地址/长度、64位 RAM 范围与静态保留区，保留 no-map/reusable 语义，排除完整镜像/栈及 DTB。报告不启动分配器，不建立页表，不启用中断或普通内核服务。

固定上游树包含334个符号属性和32字符厂商属性名；解析器改为有界512属性/64字符兼容，并补边界反例。原始 C1/D0 树的动态 `linux,cma` 继续返回 `DynamicReservation`。新增专用 overlay 只把该节点 `status` 设为 `disabled`，不删除 ATF 或其他保留区；C1、D0、C1加官方D0 overlay 三条路径均核对。上游 RAM `0..0x28000000` 是640MiB占位描述；三轮实机均读取到相同的固件更新后三段 RAM 与保留区，具体范围见下文。分配器关闭，可分配性及完整 RAM 读写测试仍 NOT RUN。

| 验收 | 本轮结果与边界 |
| --- | --- |
| Rust 主机 | 409 PASS；另两个显式真实固件夹具测试 PASS，覆盖原始树拒绝动态 CMA、三个合并树的占位 RAM/ATF/镜像/DTB 排除；真实夹具不静默跳过 |
| Python | 279 PASS；覆盖现有协议、制品、启动包、串口及新增 overlay/入口验证逻辑 |
| 共享启动入口 | QEMU virt/Cortex-A76 两次 PASS：EL2→EL1、直接 EL1，核对控制寄存器和计数器；收据 `artifacts/boot-entry/20261009T033313.960864Z/summary.json` |
| 普通 QEMU 内核相关回归 | memory5 PASS：`artifacts/qemu-memory/20261009T033335.407560Z-57053/summary.json`；smoke3 PASS：`artifacts/qemu-smoke/20261009T033336.978597Z-56924/summary.json`；本次未重跑历史43次全套 |
| 候选制品 | Pi 5 ELF/raw/config 与启动包已生成并检查；raw 40968字节，入口 `0x80000`，image_end `0x9c000`，三个装载段，64KiB启动栈 |
| 栈审查 | PASS：审计发现接入 FDT 后旧16KiB栈会溢出，候选扩为64KiB；最终普通 FDT 调用链27776字节，剩余37760字节；不是全程序最坏栈形式化证明 |
| 启动卡更新 | PASS：既有 CASXI 卡 UUID 核对，旧7文件备份至主机，8个新文件哈希核对、只读重新挂载回读、安全弹出；未格式化 |
| 实机重复性 | PASS：三次冷启动的实际 EL2→EL1 控制状态、计数器访问/推进、有界固件 RAM/保留区报告，以及各轮独立新鲜 UART 回显；限所列探针/硬件/固件范围 |

候选 Pi 5 build-id `65c1ec4ec3eebf4812065a386781e16b5ad326be`，ELF SHA256 `dc0ae87d460a45c24db4e47ba46e81a64a3338762fc5c58b5200099d989caeeb`，raw image SHA256 `ced923644fdad105f06f731e542bcbe803bbb7de6625490c93b5ec5236dd298c`。启动包 `artifacts/pi5-boot/20261009T033401Z-a12a1abe/` 的 `bundle.json` 固定文件、overlay与工具身份，`hardware_acceptance=NOT_RUN`、新候选 `eeprom_compatibility=NOT_VERIFIED`；旧镜像对已测 EEPROM 的结论不自动转移。真实固件夹具目录 `artifacts/pi5-overlay-validation/20261009T033126Z-87479eea/`，上游来源继续由 `boot/pi5-probe/firmware.lock.json` 固定。

预验证汇总收据 `artifacts/pi5-el1-validation/20261009T033401Z/summary.json`。已在匹配原 CASXI 卷 UUID 的 microSD 上更新启动文件，操作仅覆盖经核对的启动包，不重分区、不格式化；旧7文件保存在 `artifacts/sd-card/20261009T034004Z/previous-boot/`。本轮8文件经写入及只读重新挂载后的哈希复核，已安全弹出；收据 `artifacts/sd-card/20261009T034004Z/summary.json` 为 `VERIFIED_AND_EJECTED`，记录源码提交与候选包，`hardware_boot=NOT_RUN`。

联合实机收据 `artifacts/pi5-el1-hardware/20261009T034808Z/summary.json`，原始启动与每次回显均单独保留。三份启动日志各7826字节、SHA256不同，EL2→EL1、控制状态、80588字节 DTB/RAM图、构建标识与 READY 一致；物理计数器报告54MHz，推进12/25/12 ticks，此频率不代表 CPU 时钟。每轮新鲜随机38字节 ASCII 挑战不同，均 TX39/RX69 字节；启动、回显和制品身份已独立复核。

| 轮次 | 启动目录（`artifacts/hardware-uart/`） | 回显目录（`artifacts/hardware-echo/`） | 启动原始 SHA256 |
| --- | --- | --- | --- |
| 1 | `20261009T034117Z-fd5c85455fa5` | `20261009T034236Z-8a828ce8` | `d5e7af894dd59f0d6b5ecac503507857419fe2b2f279b4ebb58e781fe273dc4d` |
| 2 | `20261009T034521Z-a53a40f6314b` | `20261009T034616Z-153d6e2e` | `d155391da433f48afcdcd8e5a7374c30845c37a7ea698e0156c956b398d28ebe` |
| 3 | `20261009T034643Z-0f84a213a52f` | `20261009T034808Z-9a366f7b` | `032a984035da904ecb12ef47705d64fe91926bb11199a71ad86918bf57b7a9b5` |

每份启动目录内 `boot-audit.json` 为 PASS，每份回显目录内 `summary.json` 为 PASS。各采集/回显工具均关闭端口，`tcsetattr` 恢复设置调用成功；没有独立回读验证恢复后的属性。三轮之间的断电和指示灯熄灭由用户逐轮确认；最后一次已确认上电，结束后已告知可断电，未收到最终断电确认。

实机 FDT 长80588字节，报告的三个 RAM 半开区间为 `[0x0, 0x3fc00000)`、`[0x40000000, 0x100000000)`、`[0x100000000, 0x200000000)`，合计8585740288字节，即8GiB减4MiB空洞；未将这些地址区间直接转成可分配权限，也未判断空洞用途。固件保留区为 ATF `[0x0, 0x80000)`，以及位于该空洞的 `[0x3fd231e0, 0x3fd2321e)` 共62字节；两者 no-map=true、reusable=false。镜像/BSS/栈 `[0x80000, 0x9c000)` 与 DTB `[0x200000, 0x213acc)` 均单独排除；分配器和 MMU 未开启，未做完整 RAM 读写或完整内核验收。制卡和预验证收据保留生成时的 NOT_RUN 快照，不用后续结果改写原始记录。

普通 QEMU ELF 因通用 FDT 解析变更而变化：SHA256 `ee01b871169fa39bb9317caaa35a81a5d7726ba58fe5c1709f7eba497b011e37`，build-id `e4fafd89c0ecfdccf7042d0dde9c52b666b9ad28`。历史 M05-E 的43次完整回归仍绑定其原始 ELF；本轮只声明上表8次相关回归，外加独立共享入口夹具2次。

本轮三次短测试结束，未据此声明长时间稳定性或完整 BSP 通过。下一步核对 BCM2712 GIC/定时 IRQ 路径并实现可返回异常，之后推进 MMU、完整内核和 PCIe/RP1 最小 GPIO；这些后续真机能力仍 NOT RUN。M04、M05、R01 与整个 System Project 均不关闭；本次未同步 Linear。

## 已验收检查点 M04 最小启动与 UART 真机子项通过

2026-10-08（America/Los_Angeles），**三次用户确认的断电上电，以及每次启动后的独立新鲜 UART 回显均 PASS**。范围为 `casxi-pi5-probe` 的单核 EL2 入口、私有 BSS/data/栈初始化和轮询 UART10。M04 整体仍 IN PROGRESS，M05/R01 不关闭；完整 EL1 内核没有在 Pi 5 运行。

| 项目 | 实测与边界 |
| --- | --- |
| 硬件 | Pi 5 8GB、27W USB-C 电源、主动散热、128GB MBR/FAT32 microSD；Waveshare USB TO TTL (D)/FT232RNL，SH1.0 接专用三针 UART，用户确认 3.3V 档 |
| 固件 | EEPROM/BOOTLOADER `66f33f7e`，构建 `2026-05-11 12:20:02`；默认 BL31 `v2.6-240-gfc45bc492`，构建 `2024-12-04 12:55:13`；板卡 revision `d04171`；本次未更新 EEPROM |
| CPU 与入口 | MIDR `0x414fd0b1`（Cortex-A76 r4p1），EL2，MPIDR `0x81000000` 的 Aff0..3 均为0；SCTLR `0x30c50830` 的 EE/I/C/M 均关闭 |
| 加载与内存 | 固件从卡读取24584字节探针至 `0x80000`；DTB 参数 `0x200000`；BSS=zero、data=ok、READY。固件报告64Gbit SDRAM，但未完成内核 RAM 图/8GB 可分配性测试 |
| UART | `/dev/cu.usbserial-BG00W06M`，115200/8N1/无流控；继承 IBRD=24、FBRD=0、CR=`0x301`、LCRH=`0x70`，未假定或测量输入时钟频率 |
| 重复性 | 三份完整启动日志各6860字节、不同原始 SHA256，相同构建标识和入口记录；每轮均有 `power-on-reset 1`、一次完整五条探针记录、精确 READY，无探针 panic/check failure/RX error |
| 双向挑战 | 三个不同随机38字节 ASCII 挑战；每轮精确 TX39（含LF）、RX69（含CRLF），返回内容、长度与哈希匹配；三次采集及三次挑战均关闭端口并恢复属性 |

探针构建标识 `39639393ddd5cad108e41e3179b8d403dd805e4d`、ELF SHA256 `9c639d7fa87987191ad2a06c021f69800b61e790489549f4a147e9e4bd80d5ab`、raw image SHA256 `170eb2b1676814fe112c9761b21a120fe574f913bc807af4a1ce182839f51699` 与制卡包一致。system HEAD `e720ec8a8e2b7f02697ce4e9529d941e6927b062`（仅后续接线文档调整，探针程序来自 `0fd5802`）。原有 QEMU 回归结论保持，本次未重复运行无变更的软件回归。

联合验收收据：`casxi-system/artifacts/pi5-hardware/20261009T031729Z/summary.json`，包含输入/输出哈希、启动和回显引用、硬件/固件配置、独立验证的范围；同目录保存运行时审计脚本副本。原始证据全部保存在 system 的 Git 忽略产物目录：

| 轮次 | 启动目录（`artifacts/hardware-uart/`） | 回显目录（`artifacts/hardware-echo/`） |
| --- | --- | --- |
| 1 | `20261009T031000Z-d3a0b1a72dde` | `20261009T031250Z-2553b698` |
| 2 | `20261009T031416Z-829ef24baff4` | `20261009T031525Z-7232e232` |
| 3 | `20261009T031601Z-84f0c368f5c4` | `20261009T031729Z-cf346a61` |

首个宿主沙箱访问串口被操作系统拒绝，没有收到数据；通过授权的宿主设备访问完成后续采集，不将该宿主权限问题记为硬件失败。固件日志中的缺少可选 `overlay_map.dtb`、`cmdline.txt`、自定义 `armstub8-2712.bin` 以及 BSC no-ACK 均保留；它们未阻止本次探针启动，不宣称整份固件日志无告警。三轮短测试不构成长时间稳定性、内核性能或全设备验收。

下一步：基于已确认的固件 EL2 交接实现 EL2→EL1，引入经过边界验证的真实 DTB/RAM/保留区，再验证 BCM2712 GIC/定时器/异常与 MMU；之后推进完整内核集成、PCIe/RP1 最小 GPIO。本次未实现或验收这些能力，Python、证明运行时、图形、SMP等后续范围保持。测试已结束并提示用户可断开 Pi 5 电源；未确认最终物理断电。本次未同步 Linear。

## M04 启动卡已写入并校验

system 文档提交 `e720ec8a8e2b7f02697ce4e9529d941e6927b062`；探针程序与制品仍使用此前构建身份。

2026-10-08，用户明确“microSD 已接到 Mac，里面的数据都不需要了”。识别到唯一外部物理可移动 USB 磁盘 `disk24`，127865454592 字节（约128GB），原 ExFAT/Untitled；写入前再次核对唯一磁盘、连接路径、容量、可写/可移除属性和原分区 UUID。已完成 MBR 分区表与 FAT32 卷 `CASXI`，复制既有启动包的6个运行/许可文件及 `bundle.json`，逐项校验大小/SHA256；刷新并卸载，再只读挂载、重新核对全部7文件哈希，最后安全弹出。

制卡收据 `casxi-system/artifacts/sd-card/20261009T030330Z/summary.json`，状态 `VERIFIED_AND_EJECTED`；同目录保存格式化前后磁盘元数据、格式化日志、只读挂载与弹出日志。使用既有探针 build-id `39639393ddd5cad108e41e3179b8d403dd805e4d`，未改变固件镜像。**制卡 PASS，实际 Pi 5 启动、EEPROM 兼容性、UART 通信和重复冷启动仍 NOT RUN。**

用户同时澄清实际使用 **USB 转 TTL 适配器**，Pi 5 端接专用三针 UART。USB 枚举显示 `FT232R USB UART` 对应候选 `/dev/cu.usbserial-BG00W06M`；此前 `/dev/cu.usbmodem1234561` 的枚举不能当作官方 Debug Probe，USB 描述显示另一条 WinShop 线缆。没有打开任一真实串口。随后用户明确型号为 **Waveshare Industrial USB TO TTL (D)，FT232RNL，4pin + SH1.0 3PIN**，并确认串口接好、Pi 5 断电。[厂商说明](https://www.waveshare.com/wiki/USB_TO_TTL_%28D%29) 核对支持 3.3V/5V TTL 切换及 Pi 5 SH1.0 专用接线，故使用自带三针插头、3.3V 档，分开的4pin线不接。等待用户确认装卡与3.3V档位后开启采集。

下一步由用户将弹出的卡装入断电的 Pi 5 并确认 3.3V 档；使用 `/dev/cu.usbserial-BG00W06M` 开启采集后再提示上电。原 M05 和 R01 状态保持，本次未同步 Linear。

## M04 首次实机启动准备

system 提交 `0fd58022f67a3c8084646122f66e9ebbf9a143e8`，分支 `feat/user-address-spaces`；工作树干净。

2026-10-08，用户确认 **Pi 5 8GB、27W 电源、主动散热、官方 Debug Probe** 已到。使用 Probe 的 U 口连接 Pi 5 专用三针 UART10。Mac 只读枚举发现 `/dev/cu.usbmodem1234561`；尚未打开端口。microSD 尚未接入，数据保留要求待确认，未格式化、写卡、更新 EEPROM 或执行真实上电验收。

同一 Cargo package 新增 `casxi-pi5-probe`，与完整 QEMU 内核分别链接。探针入口 `0x80000`，镜像/16 KiB 栈截止 `0x8c000`，DTB 配置 `0x200000`；主核保留固件传入 EL1/EL2，拒绝大端/MMU/cache 已启用状态，其他核停驻。仅初始化自己的 BSS/栈，报告 x0 DTB 指针但不解引用，未确认实际 8GB RAM 布局。UART10 物理地址 `0x107d001000`，保留固件已设置的 115200/8N1 分频并报告原寄存器；不用 Linux DTS 的时钟常量代替实际固件状态。输出有界，支持不超过64字节的 ASCII 行挑战；未接入通用内核、定时器/GIC/MMU、RP1、风扇或应用运行时。

启动文件固定 Raspberry Pi firmware revision `dcca4969e53d2a25e688f0f228a09486786d54c0`，包含 C1/D0 板型 DTB、`overlays/bcm2712d0.dtbo` 和上游许可。固件自动选择板型，默认 stub 保持；安装中的 EEPROM 版本/兼容性尚未核验。系统技术说明与复现入口为 `casxi-system/docs/pi5-bring-up.md`。

| 验收 | 结果 |
| --- | --- |
| 主机与 lint | Rust399 PASS；格式、host Clippy、两个目标 binary 的 Clippy PASS |
| 新增 Python | 43 PASS：实际探针 ELF/raw/config 反例20、固定版本启动包完整性/覆盖拒绝6、合成 PTY 串口采集17 |
| 独立制品 | 交叉编译与入口/分段/符号/stack/build-id/raw 映射/配置检查 PASS；物理执行 NOT RUN |
| QEMU 回归 | 新 smoke3 PASS，`artifacts/qemu-smoke/20261009T025415.745990Z-51067/summary.json`；QEMU ELF SHA256 与 M05-E 基线完全相同，旧43启动结果保留，不伪称本次重跑 |
| 文档 | 19份 system 英文 Markdown、相对链接/空白 PASS；实现库不加入里程碑过程记录 |
| 实机 | NOT RUN：制卡、固件日志、CPU/入口、UART TX/RX、新鲜挑战与重复冷启动均未验收 |

准备收据 `artifacts/pi5-preparation/20261009T025434Z/summary.json`；候选启动目录 `artifacts/pi5-boot/20261009T025434Z-ce257cc3/`，其 `bundle.json` 固定全部文件哈希并记录 `hardware_acceptance=NOT_RUN`。探针 build-id `39639393ddd5cad108e41e3179b8d403dd805e4d`，ELF SHA256 `9c639d7fa87987191ad2a06c021f69800b61e790489549f4a147e9e4bd80d5ab`，raw image SHA256 `170eb2b1676814fe112c9761b21a120fe574f913bc807af4a1ce182839f51699`（24584字节）。串口工具只接收，不自动发送、不清空已有输入、不把收到字节认作启动 PASS；保存 raw、预览及哈希收据。

下一步：microSD 接入后核对外部磁盘标识及数据保留要求，再安装启动文件；先打开有界采集，再由用户给 Pi 5 上电。核对固件日志、探针 build-id、EL/MIDR/SCTLR/DTB 和 ready；单独进行新鲜回显与重复冷启动。M04、M05、R01 均不关闭；本次未同步 Linear。

## M05-E 有界端点消息与回复子项通过

2026-10-08，system 提交 `0456383c0517703fb1f6e1aa341a9446a4a7fcef`，分支 `feat/user-address-spaces`。**M05-E IN PROGRESS，Endpoint capability / 双字 call-receive-reply 子项 PASS，限定单核 QEMU virt/Cortex-A76、固定链接 EL0 负载及受信控制器。** M05-0/A/B/C 的限定完成结论保持；notification、消息权限转授、共享缓冲、预算转借/优先级传播仍未实现，M05、R01 和整个 System Project 均不关闭。

对象池增加8个端点槽，绑定完整服务线程代次并持有强引用。capability 派生节点支持 Thread/Endpoint 类型，SEND/RECEIVE 与原 OBSERVE/CONTROL 复用位1/2，类型错误拒绝；初始授权的 badge 不可由应用伪造或经派生改变。RECEIVE 即使转授也必须由端点绑定的实际线程调用。关闭祖先、跨空间撤销与混合对象引用释放保持事务性；目标代次在引用排空前不能回收。

`src/ipc/` 持久 `Registry<8>` 分别保留8个 call 槽和8个 receive 槽，避免调用排满后服务端无槽接收。消息为复制的两个 `u64`，每线程最多一个未消费操作；完成记录仍占槽并持有端点/参与线程引用，直到 take 或 abandon。FIFO 以不复用的 token 排序，一次性 reply token 绑定精确服务线程和原调用；伪造、重放、超时或销毁后的 token 不能完成新请求。自调用和同步调用依赖环在发布前拒绝。

ABI v0 增加 CALL=16、RECEIVE=17、REPLY=18、ENDPOINT_CLOSE=19。返回经验证保存上下文的 x0–x5，错误清零后五寄存器；接收携带 reply token、badge 与两个消息字，x6以上 GPR/TLS/SIMD 保留。调用者来自真实分派线程，无用户指针或 Rust 布局。现成消息直接返回；待定操作接入 execution 的拥有者等待票据和 scheduler Waiting，先停止/计费活动分派再交付同伴完成，唤醒不刷新消费。服务用自身预算，没有隐式转借或优先级继承；分派之间的完成交付属于控制器开销。

绝对 deadline<=事件时间先于回复/取消/关闭完成，终态不可改写；端点关闭按关闭时间确定结果，晚一次轮询不能把先前 PeerClosed 改为 TimedOut。死亡在恢复永久根后的受信边界观察并排空。已接收消息不因调用者超时而撤回，服务副作用不自动回滚；晚回复拒绝。capability close/revoke 撤去未来权限，已准入操作持有的权限直到完成/取消/端点关闭/死亡才结束。取消目前是受信控制器操作，未提供用户取消 syscall。端点最终回收先要求 Closed+零引用，再释放服务线程 pin。

新的 `:` 诊断运行12种真实EL0场景：先接收/先调用往返、排队/交付后超时、排队/交付后取消、服务退出/故障/强杀、调用者强杀、端点关闭、空接收超时。双字内容与全部六个返回寄存器由用户代码比较；普通定时IRQ跨越忙循环，核对GPR/TLS/SIMD。两种call超时均要求忙服务在调用者精确deadline发生IRQ；故障核对准确PC、读取综合征与FAR=0。`!`继续保留原BRK诊断。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 399/399；新增73项：对象/端点权限20、IPC24、IPC ABI24、六寄存器提交5 |
| Python 工具与协议 | PASS 229/229；新增13项精确字段/覆盖计数、资源漂移与完整源码清单反例 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 43/43：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3、budget3、join3、quota3、capabilities3、ipc3 |
| IPC 专项 | PASS 3次启动×2轮；144对进程/线程创建并回收，186次真实请求：call66、receive72、reply42、端点关闭6；42次即时预期拒绝 |
| 完成与生命周期 | 120次完成=72次唤醒+48次立即接收；超时18、取消12、PeerClosed24、abandon6；正常退出108、强杀30、真实故障6；12次精确deadline IRQ，6576次总抢占、6876次分派、154972292 counter ticks |
| 交错回归与资源 | 每轮IPC24对、capability8、额度8、join19、预算12、轮转10、上下文5、隔离24、元数据6，共116对；六轮696对。free_before=free_after=131301376，端点/消息记录/持有引用/权限空间/节点/等待/分配/域/ASID归零，root Process/Thread=1/1 |
| 文档与审查 | 18份英文Markdown、相对链接、空白检查 PASS；独立核心/ABI/控制器/协议审查完成；单Cargo package，新增文件按功能分拆 |

完整收据 `artifacts/ipc-validation/20261009T013804Z/summary.json`，身份审计 `artifacts/ipc-validation/20261009T013804Z/audit.json`；专项 `artifacts/qemu-ipc/20261009T013850.892074Z-44317/summary.json`。ELF SHA256 `76329629e9396353e15beeca3eb7da59900e9ab4db1c6cf36d0610e579e5f5b3`，build-id `62b62929e1bb64ed1459f12874fcdb86a4ca44af`；入口 `0x40200000`，image_end `0x402c8000`，三个装载段，启动栈65536字节。Rust1.99.0（stable）、QEMU11.1.2、仓库venv Python3.14.8。专项157项源码/测试哈希、十三组共935条源码哈希（158个不同文件）逐项匹配当前文件；34条已记录输出哈希与16条输入哈希一致，43次启动ELF/build-id与Cortex-A76一致；六轮原始IPC串口与JSON逐项一致。旧smoke/IRQ/runtime的9份输出仍无已记录哈希，直接核对原始CPU/build-id，不冒充记录哈希。生成物本地保存、Git忽略。

下一步继续 **M05-E notification 与等待集成**，再推进消息 capability 转授及失败回滚、共享缓冲、同步预算转借/优先级传播、reply-receive组合及性能门。每主体保留节点额度、控制表/IPC预留、用户时钟/取消接口、一般服务准入/装载/自动恢复、映射/IRQ/DMA撤权排空未实现。Python、本地形式化编译/运行/检查、Pi5和SMP未验收；固定icount结果不承诺硬件IPC时延。D/F/G、M04/M06/M07仍NOT RUN；本次没有同步Linear、接板或写microSD。

## 历史检查点 M05-E Thread capability 与标量 ABI 子项通过

2026-10-08，system 提交 `c0201b091b815df340282b0a48120ef7d19290f6`，分支 `feat/user-address-spaces`。**M05-E IN PROGRESS，逐进程 Thread capability / 标量 ABI v0 子项 PASS，限定单核 QEMU virt/Cortex-A76、固定链接负载和受信控制器。** M05-0/A/B/C 已完成的限定结论保持；E 的 IPC/共享缓冲/预算转借等仍未实现，M05、R01 和整个 System Project 均不关闭。

`src/capabilities/` 新增持久 `Registry<8, 64>`，每个权限空间绑定完整 Process 身份，用户只持有本空间的非零 `u64` token。token 全局单调、节点槽复用不复用 token；空间凭据另含注册表/槽/代次，耗尽时拒绝而不回绕。初始授权和跨空间直接派生由受信拥有者执行。OBSERVE、CONTROL、GRANT、REVOKE 分离，同空间用户派生只能衰减权限，解析只返回本操作所需的原生权限；调用者不能通过参数选择进程或表。

每个派生节点持有一个 Thread 强引用。`close` 只关闭本地权力；仍有后代时保留不可查找的祖先节点及引用。`revoke` 同步移除全部后代，包括跨空间和关闭祖先路径，保留来源节点；返回移除节点数，含关闭节点。退出/故障/强杀后显式 `close_space`，保留仍有效的向外派生；已死亡调用者在清理前即失去操作权。目标即使已终态仍可查询，但强引用未排空前不能回收 backing/对象。清理先汇总验证全部引用，再释放，失败不部分改变表。

`src/abi/` 定义实验 v0：授权域通过 `svc #0`，x8 为操作，x0–x5 为参数，x6 保留为0，x7 为版本0；x0 返回状态，x1 返回结果，错误时结果为0。QUERY/DERIVE/CLOSE/REVOKE/TERMINATE 分别为1–5；未知版本/操作、无效标量、权限/句柄/状态/容量/溢出各有独立错误码。SVC 只捕获完整上下文，恢复永久根及启动栈后，控制器使用实际分派域身份查表；操作、结果提交与终态表清理计入该线程的分派预算。自我终止撤去调度项并清理权限，不能恢复到用户代码。

新 `|` 诊断覆盖三组：跨空间关闭祖先与后代撤销、受限派生/非法调用/受权终止及终态查询；真实 EL0 空地址故障后的向外权限保留和进程槽复用；CONTROL-only 自我终止。四个标量脚本中三个在 EL0 检查返回值后退出，第四个终止自身不再返回，另有一个真实故障进程。每次调用间的非合作忙循环使用普通定时 IRQ，核对上下文和持续 CPU 计量；对象回收在引用未排空时明确拒绝。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 326/326；新增16项 capability 配额/身份/派生/回收与11项 ABI 参数/授权/生命周期用例 |
| Python 工具与协议 | PASS 216/216；新增21项完整字段、精确操作/拒绝计数、资源基线与源码清单反例 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 40/40：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3、budget3、join3、quota3、capabilities3 |
| capability 专项 | PASS 3次启动 × 2轮；48对进程/线程创建并回收；162次标量调用，84次预期拒绝 |
| 标量操作 | 查询96、派生18、关闭18、撤销6、终止18次，另6次未知操作；计数含返回错误的调用 |
| 生命周期与运行 | 正常退出18、真实故障6、自我终止6次；带引用回收拒绝18、终态调用/旧表凭据拒绝30次；1092次实际抢占、1272次分派，共计27211008 counter ticks |
| 交错回归与资源 | 每轮capability8对、额度8对、join19对、预算12对、轮转10对、上下文5对、隔离24对、元数据6对，共92对；6轮552对。free_before=free_after=131346432，权限空间/活capability/派生节点/持有引用/分配/域/ASID归零，root Process/Thread为1/1 |
| 文档与审查 | 17份英文Markdown、相对链接、空白检查 PASS；独立核心/EL0控制器审查无阻塞项；单Cargo package，新增实现按功能目录分拆 |

完整收据 `artifacts/capability-validation/20261009T011144Z/summary.json`；专项 `artifacts/qemu-capabilities/20261009T011217.101342Z-40639/summary.json`。ELF SHA256 `ac1047d4376009c764c097f74d7c60a49197c1a3f3a5380228d7e6647ef0d634`，build-id `40544d84bc258efe6bea0759d8d42c284368c5ce`；入口 `0x40200000`，image_end `0x402bd000`，三个装载段，启动栈65536字节。环境：Rust1.99.0（stable）、QEMU11.1.2、仓库 `.venv` Python3.14.8。生成物本机保存、Git忽略。专项127项源码/测试哈希、十二组共710条源码哈希（128个不同文件）已逐项匹配当前文件；31条已记录输出哈希和16条输入哈希一致。全部40次启动的ELF/build-id与Cortex-A76 MIDR一致，专项原始串口行及汇总计数与JSON一致。旧smoke/IRQ/runtime未记录9份输出哈希，直接核对原始CPU/build-id，不冒充已记录哈希。

本次只有 Thread 类型 capability；没有 endpoint/reply/notification、IPC capability copy/move、共享缓冲、映射/IRQ/DMA 撤权排空或同步预算转借/优先级传播。每空间限额只计存活 capability，关闭祖先仍占共享节点池；每主体保留节点额度与控制表预留尚未实现。强引用可能保留已终态目标的物理 backing；不能将权限引用清理当作映射/TLBI/DMA 排空。表清理由控制器显式执行，不是 ObjectPool 的自动回调。标量 ABI 可变，稳定兼容仍须运行时门；QEMU 功能不提供硬实时/Pi5/SMP 结论。

下一步继续 **M05-E endpoint / reply / notification 与有界 IPC**，先实现等待、回复、超时/取消和端点死亡清理，再接消息转授、共享缓冲与预算转借。D/F/G、M04/M06/M07 仍 NOT RUN；Python 与本机形式化编译/运行/检查仍为必需目标。本次未同步Linear、未接板或写microSD。

## 历史检查点 M05-B 调度与生命周期完成限定验收

2026-10-08，system 提交 `0e54094b57b6662202c746d6b6d8d26d852a2881`，分支 `feat/user-address-spaces`。**M05-B COMPLETE / PASS，限定 QEMU virt/Cortex-A76、单核、固定链接负载和受信控制器。** 本次完成四个高/低优先级工作域同时争用的联合门及进程绑定的父子 CPU 额度；结合既有抢占/等待、周期预算和 join 验收关闭 B。M05、R01 与整个 System Project 保持 IN PROGRESS，E/D/F/G 仍 NOT RUN。

`BudgetScheduler<N, G>` 使用固定容量额度表：受信根策略为真实存活进程创建额度，子额度从父级现有预约中分配，继承父类且不能提升优先级。直接线程预算与子额度之和不得超过父级容量；根额度总量受所属类限制，不重复计入子额度。线程准入核对所属进程的完整身份。查询只返回观察权限，权限扩大、跨主体线程、错误注册表、失效代次、容量/整数溢出均有明确拒绝；创建失败不消耗可用代次或部分改写预约。

可用服务量取线程、每级祖先及所属类信用的最小值；一次执行对整条祖先链各扣一次，跨周期补充和超用债务使用统一时基。线程退出/替换、进程和物理页回收都不能消除额度账目。清理凭据可在所属进程回收后继续使用，但有子级/线程绑定或尚未偿还的当前消耗/债务时不能释放额度；空队列仍可推进周期，偿还后按子到父释放。结构修改必须在无活动分派时完成；公共 syscall 调用方认证和 capability 转授尚未实现。

执行管理器支持四域，88页/域；满四域时第五域拒绝且不调用硬件清零，三域存活时第四域的五处失败均回滚，同伴上下文/数据与资源保持不变。新 `}` 诊断每轮两组：控制忙循环/控制短SVC子域/交互最大复制/后台忙循环；控制忙循环/交互yield父域/交互最大复制子域/后台忙循环。每组跨三个采样周期检查四域进展，并独立核对同类轮转、优先选择、线程/祖先/类余额、实际可用额度、超用债务、FP/TLS/私有数据与互不重叠的 backing。所有分派使用正常定时 IRQ。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 299/299；新增25项层级预算与3项四域容量/失败回滚/复用用例 |
| Python 工具与协议 | PASS 195/195；新增26项额度协议、交错计量、源码清单反例 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 37/37：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3、budget3、join3、quota3 |
| 四域专项 | PASS 3次启动 × 2轮；峰值4域，48对进程/线程创建并回收；36个根、12个子额度共48个作用域创建并释放 |
| 运行进展 | 36个采样周期都有四域及后台进展；444次实际抢占，69318次syscall、52668次复制、1458次yield |
| 优先级与轮转 | Control/Interactive/Background分别126/1668/108次分派；控制同类轮转54次检查，交互同类轮转132次检查 |
| 账目与拒绝 | 96次补充、138次停调、2593445 counter ticks超用、36次空闲；超限/权限各36次拒绝，绑定释放24次拒绝，保留消费释放12次拒绝，失效凭据96次拒绝 |
| 交错回归与资源 | 每轮额度8对、join19对、预算12对、轮转10对、上下文5对、隔离24对、元数据6对，共84对；6轮504对。free_before=free_after=131387392，作用域/分配/域/ASID归零，root Process/Thread为1/1 |
| 文档与审查 | 16份英文Markdown、相对链接、空白检查 PASS；独立调度/预算核心审查无阻塞项，仍为单Cargo package与功能目录 |

完整收据 `artifacts/quota-validation/20261009T004159Z/summary.json`；专项 `artifacts/qemu-quota/20261009T004226.725261Z-37205/summary.json`。ELF SHA256 `6b7fd7f65afdf27805b9888083c072324bb3e400ec984f79563a3aa098bbf5c4`，build-id `c63ecb4347d2424e5ba81ea6416908a43c07caf0`；入口 `0x40200000`，image_end `0x402b3000`。环境：Rust1.99.0（stable）、QEMU11.1.2、仓库 `.venv` Python3.14.8。生成物本机保存、Git忽略。专项108项源码/测试哈希、十一组共553条源码哈希（109个不同文件）均与实际文件及上述提交一致；28条原始输出哈希、16条输入哈希均匹配。全部37次启动的ELF/build-id一致，专项六轮原始串口计数与JSON逐项一致。旧smoke/IRQ/runtime报告未记录9份输出的哈希，对其原始CPU/build-id直接核对，不冒充已有记录。

`+` 的实际EL0探针仍为22个，本次另加两个占满容量的资源探针，故生命周期计数成为24；当前交错总数使用24，旧检查点的22及原始收据保持原样。旧轮转夹具仍保留短SVC/复制的受控定时器输出屏蔽分派，新四域夹具无此覆盖辅助。

父子额度是内部、受信准入机制，不是公共 capability ABI 或一般应用管理器。每进程仍单线程，通用装载、多线程应用join、服务自动清理、IPC/预算转借/优先级传播、SMP、Pi5、Python与形式化运行时仍未验收。CPU计量包含分派内核开销，采样进展按分派开始周期归组；未计工作和迟到停止不支持硬实时最低服务或响应延迟保证。下一步进入 **M05-E 每进程受权对象表及 capability / IPC / ABI v0**，同步预算转借继承现有账目约束。本次未同步Linear、未接板或写microSD。

## 历史检查点 M05-B join 与退出观察子项通过

2026-10-08，system 提交 `0980fb36c3e49d37f599d5eb0c1c5844ddd33e60`，分支 `feat/user-address-spaces`。**M05-B IN PROGRESS，join/退出观察子项 PASS，限定 QEMU virt/Cortex-A76、单核、固定链接双域负载。** 多高优先级工作域联合门和一般准入前的父子预算限制仍待完成，B 与 M05 均不关闭。

`src/objects/joins/` 新增固定容量退出记录和等待凭据。受信所有者在目标存活时注册，读取实际 Dead 对象的首次退出原因后发布，再释放页表、栈、ASID 和对象。记录只保存代次身份与结果，不持有 backing；显式 release 归还容量。正常退出、强制终止、故障分别表达。观察需 OBSERVE，发布/释放需 CONTROL，记录/等待的代次不回绕；过期凭据不能完成后续等待，自等待及有界依赖环被拒绝。

join 有正常结果、超时、取消、PeerClosed 和等待者销毁时的 abandonment 路径。期限已到的待定请求在同一采样时间的发布/取消/释放之前得到 TimedOut；已完成结果不可覆盖。已发布结果的晚到 join 可直接读取，即使目标对象已经回收。等待图和对象生命周期由同一独占所有者显式协调；这不是并行竞争或自动通用服务清理保证。

`src/user/joining/` 的 `{` 诊断接入真实 EL0：`svc #0x65` 仅接收固定授权选择器和有界超时标量，检查绝对截止时间溢出；线程完整上下文回到永久根后再注册/阻塞。结果通过保存的 x0/x1 返回，用户代码实际比较后才正常退出。调度增加 Waiting、外部唤醒和外部最早截止；等待不刷新线程/类预算及债务。超时用忙循环在 join 截止的实际 IRQ 抢占证明，故障检查空地址读取的准确 PC、ESR 和 FAR。

九种场景包括先等待后正常退出、回收后晚到 join、忙目标超时、目标强杀、目标故障、等待者被杀、取消、关闭记录，以及目标槽位复用为新代次且新退出99时，旧观察者仍读取原退出13。对象页可先回收，独立记录稍后消费；显式容量、权限、失败原子性、零/极限时间、重复完成、等待环与代次耗尽另由主机测试覆盖。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 271/271；新增50项，其中29项退出记录/等待，21项调度外部等待、返回值与故障生命周期 |
| Python 工具与协议 | PASS 169/169；新增25项 join 协议、交错资源及源码清单反例 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 34/34：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3、budget3、join3 |
| join 专项 | PASS 3次启动 × 2轮；114对进程/线程创建并回收，54次join（48阻塞/6立即），48次交付、42次唤醒 |
| 结果与生命周期 | 72次正常退出、36次强杀、6次故障；超时/取消/关闭记录/等待者放弃各6次；60条退出记录创建并释放，30次回收后观察、6次目标槽位复用 |
| 实际运行与失效拒绝 | 30次抢占、126次系统调用、228次失效观察/等待/执行凭据拒绝；用户代码核对每次已交付结果 |
| 交错回归与资源 | 每轮join19对、预算12对、轮转10对、上下文5对、隔离22对、元数据6对，共74对；6轮共444对。free_before=free_after=131428352，记录/等待/分配字节/域/ASID为0，root Process/Thread为1/1 |
| 文档与状态 | 15份英文Markdown、相对链接、空白检查 PASS；单Cargo package按功能目录组织；实现范围与未验收项分列 |

完整收据 `artifacts/join-validation/20261009T001747Z/summary.json`；专项 `artifacts/qemu-join/20261009T001809.810287Z-32823/summary.json`。ELF SHA256 `9dfeecd7536836e8cd1a517a0b4d1a52df4a73b50243994f82e476a3804bffd6`，build-id `5e76acdecf40bf03af909957ee35acc61389769c`；入口 `0x40200000`，image_end `0x402a9000`。专项94项源码/测试哈希与3个原始日志哈希已重新核对；十组共399条已记录源码哈希、25条输出哈希均匹配当前文件，全部34次启动的ELF/build-id一致。旧smoke/IRQ/runtime报告未存9份输出的哈希，对其原始日志直接核对CPU/build-id，不冒充已有记录。生成物本机保存、Git忽略。环境：Rust1.99.0（stable）、QEMU11.1.2、仓库 `.venv` Python3.14.8。

初次交错回归在旧轮转诊断的进展上限失败，收据 `artifacts/qemu-join/20261009T001305.934596Z-31625/summary.json` 保留。检查发现其要求短SVC/复制最终自然产生SvcPause，而合法IRQ抢占可以持续先发生；固定icount不保证覆盖该时序。现各取首个短SVC/复制分派，仅屏蔽虚拟定时器输出、保留原绝对截止时间和原SVC路径，验证实际调用及到期安全返回且IRQ计数不变，再恢复正常定时器。其余分派/忙循环仍用正常IRQ。最终完整回归通过；这些受信夹具的屏蔽分派不用于任意应用执行。

退出记录不是公共capability表，固定选择器不是通用线程句柄ABI；仍是每进程单线程、最多两个真实域。一般程序装载、多线程进程join、通用服务自动清理、IPC/预算转借、父子预算认证、SMP、Pi5、Python及形式化运行时仍未验收。下一步补齐M05-B多工作域联合门与一般准入前的父子预算限制；本次未同步Linear、未接板或写microSD。

## 历史检查点 M05-B 优先级与周期预算子项通过

2026-10-08，system 提交 `5980c1af66ebeb53f5fe9a21df1bf70bd7d8085e`，分支 `feat/user-address-spaces`。**M05-B IN PROGRESS，优先级/周期预算子项 PASS，限定 QEMU virt/Cortex-A76、单核、固定链接双域负载。** `980e85ce511086154684f7cfc7052fded6759192` 已独立提交工具链、编辑器与符号工具修改；本次源码、配置均对应已提交文件，没有沿用未提交工具链的限制。join、一般应用准入与多工作域联合门尚未完成，B 与 M05 均不关闭。

`src/scheduler/budget/` 新增独立 `BudgetScheduler`，保留既有轮转策略及其回归。Control/Interactive/Background 按有限类优先级选择，类内轮转；每线程额度合计不得超过所属类上限，类上限之和必须小于周期。未用类容量不互借，保留名义内核余量。准备好的固定容量副本在所有校验成功后提交；倒退时钟、溢出、错误状态和超额准入不留下部分变更。对象存活和权限由受信控制器验证，策略本身不赋予执行权。

统一 epoch/period 补充额度但不积攒正余额；sleep、yield 与任何终态均按实际分派区间扣账。迟到停止先计算旧周期服务，再处理跨越的周期和尾段，超用部分作为债务扣减以后额度；跳过大量周期的计算按槽位数有界，不循环遍历周期。删除/重建线程不清除所属类的消耗或债务，但新身份仍可消费类内未用容量，因此这不是对任意创建子进程的主体配额保证。

新的 `]` 控制器将政策接入真实 EL0。六种组合为：Control忙循环/Background忙循环；Interactive短SVC、最大复制或yield洪泛/Background忙循环；Control休眠/Interactive忙循环；同类两个Interactive忙循环。诊断冻结 100ms 虚拟周期、CNTFRQ/128 量子、20/50/20% 类上限，量子不整除额度。连续负载跨补充周期检查每个采样周期的双端进展；独立检查优先选择/同类轮转、截止最小值、真实超用及下周期债务扣减。休眠控制域提前结束忙循环的分派截止时间；检查浮点、TLS、私有数据、终态与资源回收。耗尽预算的 Ready 线程不伪造对象等待，无可选线程时等待补充或睡眠截止时间。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 221/221；新增 37 项预算/优先级测试，含独立逐tick余额模型、大量跨周期算术、同类/跨类准入、休眠/yield绕过、身份复用与失败原子性 |
| Python 工具与协议 | PASS 144/144，新增 23 项预算协议与资源记录反例测试 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 31/31：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3、budget3 |
| 预算专项 | PASS 3 次启动 × 2 轮：72 对进程/线程创建并回收，72 次超额准入拒绝，684 次抢占，118446 次系统调用（其中 35394 次最大64字节复制、6708 次yield） |
| 预算与进展观测 | Control/Background 分派 66/216 次；线程补充 120 次、Ready耗尽观测 180 次、WFI空闲 60 次。截止超用合计 3821274 虚拟ticks，已进入账目并验证后续额度扣减，不换算硬件性能 |
| 等待与终态 | 6 次休眠、6 次唤醒、6 次正常退出、66 次强制终止；既有阻塞终止回归继续通过 |
| 交错回归与资源 | 每轮预算12对、轮转10对、上下文5对、隔离22对、元数据6对，共55对；free_before=free_after=131457024，分配字节/域/ASID为0，root Process/Thread为1/1 |
| 文档与状态 | 14份英文Markdown、相对链接、空白检查 PASS；模拟范围与未实现项分别声明 |

完整收据 `artifacts/budget-validation/20261008T235231Z/summary.json`；专项 `artifacts/qemu-budget/20261008T235250.829544Z-25019/summary.json`。ELF SHA256 `2c15c1f245e17ef35f1aff283668889bb058a890497b4fac184822b0a060927c`，build-id `bab9bcf130d41e1fef8b6c810354443710b7ad75`；入口 `0x40200000`，image_end `0x402a2000`。专项含 81 项源码/测试哈希，已与文件及 ELF 核对；生成物本机保存、Git忽略。环境：Rust1.99.0（stable）、QEMU11.1.2、仓库 `.venv` Python3.14.7。

CPU账目从策略分派到硬件恢复永久根/启动栈后立刻采样，含准备、EL0、SVC/IRQ及返回；后续夹具检查和空闲不计入。债务修正的是后续账目，不能消除当期真实超用；无未计内核工作及中断延迟上界时，不宣称硬实时最低服务或控制响应保证。采样进展按分派开始周期归组，不等于精确逐周期EL0服务量。主机测试覆盖更大队列/多类满载，QEMU仍最多两个真实域，不能替代多个高优先级域同时争用的联合门。

下一步为 join/退出观察与等待/终止竞争；B 后续还需多工作域联合验收与一般准入前的父子预算限制。预算转借/优先级传播归 M05-E。通用装载、capability/IPC、稳定ABI、SMP、Pi5、Python与形式化运行时仍未验收。本次未同步Linear、未接板或写microSD。

## 历史检查点 M05-B 抢占轮转与等待切片通过

2026-10-08，system 提交 `1d278556107e19de72df9779cf1f56d01403533f`，分支 `feat/user-address-spaces`。**M05-B IN PROGRESS，首个调度切片 PASS，限定 QEMU virt/Cortex-A76、单核、固定链接负载。** 优先级、周期 CPU 预算/准入、控制与后台预留、join 尚未实现，因此 B 与 M05 整体均不关闭。

`src/scheduler/` 提供固定容量、无分配的轮转策略；按对象池/槽位/代次识别线程，拒绝重复身份并在查询时校验代次；准入对象的存活状态由受信控制器验证，策略记录 Ready/Running/Sleeping/Terminal 与分派统计。采用绝对时间片，睡眠截止时间可提前触发下一次调度；已到期的睡眠不会错误进入永久阻塞。时间倒退、溢出和非法状态在修改前拒绝。策略不直接接触用户指针或硬件，IRQ 不借用调度器、执行管理器或资源池。

新的 `[` 诊断控制器将策略连接到真实 EL0 保存/恢复：定时 IRQ 可在任意用户 PC 抢占非协作忙循环；短 SVC 和最大 64 字节 usercopy 沿用同一时间片，到期在有界调用的安全返回点暂停。睡眠使用执行域持有的对象等待凭据，唤醒后保留私有页、ASID 和完整上下文。无就绪线程时使用屏蔽 IRQ 的 WFI 等待并受控应答；终止阻塞线程先删除调度截止状态，再消费等待终态并回收资源。调用者仍负责撤销外部旧通知注册，尚无通用事件队列或 join。

五种真实负载组合覆盖忙循环对忙循环、短 SVC 洪泛、最大复制洪泛、双线程睡眠/唤醒/退出，以及忙循环运行期间终止阻塞线程。检查轮转次序、分派计量、TLS/私有数据、完整保存状态与资源基线；忙循环实际执行浮点加法，按中断 PC 与整数计数独立推导预期 IEEE 浮点位模式。`yield` 内部路径存在，但本次 QEMU 负载未使用，不单列通过结论。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 184/184，新增 25 项调度策略和 7 项执行域等待测试 |
| Python 工具与协议 | PASS 121/121，新增 23 项调度协议/源码记录反例测试 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 28/28：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3、scheduler3 |
| 调度专项 | PASS 3 次启动 × 2 轮：60 对进程/线程创建并回收，114 次抢占，22764 次系统调用（其中 7200 次最大 64 字节复制）；短 SVC 与复制各有 18 次到期安全返回抢占 |
| 等待与终态 | 18 次睡眠、12 次唤醒、12 次空闲等待、12 次正常退出、48 次强制终止，其中 6 次终止阻塞线程 |
| 交错回归与资源 | 每轮含调度 10 对、`>` 上下文 5 对、`+` 隔离 22 对、`&` 元数据 6 对，共 43 对；计数/代次一致。每轮 free_before=free_after=131485696，分配字节/域/ASID 为0，Process/Thread 恢复 root 1/1 |
| 文档与工作区 | 英文技术文档、相对链接、空白检查 PASS；提交仅包含本次修改，原有工具链/编辑器/符号化未提交修改逐项核对保留 |

完整收据 `artifacts/scheduler-validation/20261008T232452Z/summary.json`；调度专项 `artifacts/qemu-scheduler/20261008T232510.198483Z-16996/summary.json`。ELF SHA256 `8872eba554a815b66947dd6e73f470ab9c6cad238fd0f886e2e44909d94595ac`，build-id `f6535bda5ac2f973ee781af03dbba0bd94eb40bd`；入口 `0x40200000`。调度报告的 68 项源码/测试哈希、三个原始日志和全部八组 ELF 身份均已逐项核对；生成物本机保存、Git 忽略。测试使用当前工作区 Rust 1.99.0、QEMU 11.1.2、仓库 `.venv` Python 3.14.7，包含原有未提交工具链/符号工具修改，不能归给纯净提交工具链。

当前策略由受信固定诊断控制器驱动，每进程一个线程、最多两个域；不是一般应用准入或系统服务调度。`cpu_ticks` 计量整个分派区间，包含进入/返回、系统调用及 IRQ 等内核开销，不代表独占 EL0 的精确 CPU 时间。现有轮转通过不等于优先级/控制预算/后台保底已经通过，也不提供真实硬件响应时延承诺。尚无 capability/IPC、通用装载、稳定 ABI、SMP 或 Pi 5 验收。

下一步继续 M05-B 的优先级、周期预算/准入、控制与后台预留、join 及等待/终止竞争，再推进 E/D/F/G；Python 与本机形式化编译/运行/检查目标保持必需且未验收。本次未写入 Linear、未接板或写 microSD。

## 历史检查点 M05-C 完整上下文完成限定验收

2026-10-08，system 提交 `f748e3f8c82be3414a87671005d276d7a05ce0cc`，分支 `feat/user-address-spaces`。**M05-C COMPLETE / PASS，限定 QEMU virt/Cortex-A76、单核与固定链接负载。** M05 整体保持 IN PROGRESS，下一工作包为 M05-B；本次不表示调度器、任意应用或 Pi 5 已可用。

`src/arch/aarch64/context/` 提供 816 字节、16 字节对齐的内部上下文：x0–x30、SP、ELR/SPSR、TPIDR_EL0/TPIDRRO_EL0、全部 q0–q31 的 128 位内容、FPCR/FPSR。地址空间和 ASID 继续由执行域独占。内核保持 softfloat，默认 FP trap；只为已配置域启用用户 FP，切换时主动保存/恢复，返回控制器前清零向量和浮点控制状态并恢复内核 TLS/CPACR。没有 lazy FP、SVE/SME 或公共上下文 ABI。

执行管理器新增一次性配置、只读状态副本和暂停接口。真正返回启动栈与永久根后，暂停才释放 CPU 引用并把 Running 变为 Ready；页、ASID 和对象身份保持。退出/故障才进入终态，Dead 与 stale 句柄不能恢复。非法 PC/SP/PSTATE 被拒绝；故意将用户 SP 置零再暂停会只终止该域，内核继续运行。这不覆盖坏 EL1 SP、紧急栈或嵌套异常恢复。

新 `>` 诊断交错运行两个独立用户域，使用 SVC 与实际定时 IRQ 暂停；每次 IRQ 暂停检查 timer count 确实增加、无 spurious/unexpected 增量。所有 GPR、NZCV、TLS、完整向量、浮点加法/除零结果及 FPCR/FPSR 与独立预期比较，并检查实际 TTBR/ASID、用户栈数据及返回后的内核控制状态。额外验证新域寄存器清零、暂停后销毁、FP 禁止陷阱、非法用户 SP 的故障包含与资源回收。内部 SVC immediate 协议不改变现有 `+` 的实验 syscall 接口。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 152/152，新增 11 项架构上下文和 9 项保存/暂停生命周期测试 |
| Python 工具与协议 | PASS 98/98，含 24 项上下文协议/源码记录反例测试 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 25/25：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3 |
| 上下文专项 | PASS 3 次启动 × 2 轮：30 对进程/线程创建并回收，30 次成功 SVC 暂停、18 次定时 IRQ 暂停、12 次正常退出、12 次包含故障、6 次暂停后销毁 |
| 交错回归与资源 | 每轮追加 `+` 的 22 对对象和 `&` 的 6 对对象，共 33 对；累计计数/代次一致。每轮 free_before=free_after=131510272，分配字节/域/ASID 为 0，Process/Thread 恢复 root 1/1 |
| 文档与工作区 | 英文技术文档、相对链接、空白检查 PASS；仅暂存本次修改，原有 stable/编辑器/符号化未提交修改逐项核对保留 |

完整收据 `artifacts/context-validation/20261008T225937Z/summary.json`；上下文专项 `artifacts/qemu-context/20261008T225954.692100Z-553/summary.json`；隔离专项 `artifacts/qemu-userspace/20261008T225954.016782Z-541/summary.json`。ELF SHA256 `64449c2f701ca9237c9d0c21f6159ec390a8a595ac5f0f0730cb155074d47b31`，build-id `65340249dde6e4111458f50ddf4775ab8da7ed25`。上下文报告记录 55 项源码/测试哈希，完成后与实际文件逐项一致；生成物本机保存、Git 忽略。测试使用当前工作区 Rust 1.99.0、QEMU 11.1.2、仓库 `.venv` Python 3.14.7，工作区包含原有未提交工具链/符号工具修改，不能归给纯净提交工具链。

[Embassy 参考](../../docs/research/embassy-runtime.md) 已记录版本化官方来源、两层调度、运行时无关 CAS 核心、预算步进、取消/排空/提交、有界队列、临界区及候选实验。候选集成仍 NOT RUN，未引入 Embassy 依赖或创建 CAS 仓库。

尚无一般 runnable queue、优先级/CPU 预算、阻塞 syscall 延续、join、capability/IPC、通用装载与稳定 ABI；每进程一个线程，最多两个域，测试由受信固定控制器驱动。固定忙循环的 IRQ 恢复不是调度公平性或强制停止任意程序的验收。实际缓存/DMA/SMP、Pi 5、Python 与形式化工具均未验收。下一步推进 M05-B，M05、R01 和 System 不关闭；本次未写入 Linear。

## 历史检查点 M05-A 资源生命周期完成限定验收

2026-10-08，system 提交 `b66b9d15a3d616ce7d5db393fb03a304e1110b6b`，分支 `feat/user-address-spaces`。**M05-A COMPLETE / PASS，限定单核 QEMU 与固定链接负载。** M05 整体仍 IN PROGRESS，下一工作包为 M05-C；完成本工作包不表示调度、任意应用或真机系统可用。

新增 `src/execution/`：保留页分配器、ASID 池和分配凭据，使用与 `&` 相同的 Process/Thread 池。创建前检查固定页预算与容量；四段清零分配和页表准备全部成功才发布对象。每域 88 页（页表结构81、数据2、用户栈1、内核栈4），guard 无物理 backing。内核栈在各域的私有 nG VA 映射，永久全局映射保持一致。

EL0 入口前将实际线程标记 Running 并持有 CPU 引用；IRQ/SVC 不借用主循环的资源对象。正常退出或受控故障返回启动栈和永久根后才确认 quiescent，终态线程不可再次执行。销毁先验证外部引用已清，再退休描述符、完成 ASID TLBI、清零/归还物理页并回收对象。TLBI 故障注入保留页、ASID、计账与对象，禁止退休根继续运行，重试成功后才归还；活跃期间拒绝任何创建/销毁。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 132/132，含 15 项执行资源测试、3 项私有内核映射/初始化测试 |
| Python 工具与协议 | PASS 74/74，用户态协议反例 40 项 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 22/22：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3 |
| 用户态专项 | PASS 3 次启动 × 2 轮：132 次 EL0 执行/进程创建/销毁、858 次 SVC、54 次精确故障、30 次创建失败回滚 |
| 资源恢复 | 每轮 free_before=free_after=131534848；分配字节/域/ASID 全为 0，对象回到 root 1/1；交错 `&` 的累计计数与新代次一致 |
| 文档与提交边界 | 英文技术文档、相对链接、空白检查 PASS；原有 stable/编辑器/符号化未提交修改逐项核对保留 |

QEMU 检查包括同 VA 不同 PA、故障域销毁后同伴原数据仍在、ASID/物理地址复用前完整清零、配额/容量/引用拒绝、stale handle、五处创建回滚及 TLBI 重试。每轮 22 对是真实新建对象，终态对象不会被复用执行；既有九种故障、usercopy、cache-on 与 IRQ 返回继续通过。

ELF SHA256 `d9db73d44298882d0fc7d1ccaa129601f1521eddbd896208c80432c7867cdcd2`，build-id `01b3be38a176740690d518469e9781891d8443d4`。收据 `artifacts/lifecycle-validation/20261008T222507Z/summary.json`，专项 `artifacts/qemu-userspace/20261008T222526.901528Z-90929/summary.json`。测试使用 Rust 1.99.0、QEMU 11.1.2/Cortex-A76 和仓库 `.venv` Python 3.14.7；运行对象为含原有未提交工具链/符号工具修改的当前工作区，不能把当前测试误归给纯净提交工具链。源文件哈希与测试后的工作区一致。生成物本机保留、Git 忽略；技术说明归 system `docs/userspace.md` / `docs/testing.md`。

仍无通用装载、可暂停上下文、抢占/join、capability/IPC、稳定 ABI、完整 FP/TLS；每进程目前一个线程，域容量为 2，内存预算为固定 backing 准入，不是动态应用 heap。实际缓存/DMA/SMP、坏 SP/紧急栈、Pi 5、Python 与形式化工具均未验收。下一步先实现 M05-C 的暂停/恢复上下文，再推进 B/E/D/F/G；M05、R01 和 System 均不关闭。本次未写入 Linear。

## 历史检查点 M05-A 固定双域隔离

2026-10-08，system 提交 `381b742c22c85637a3ae44417c45428c07cdfb7d`，分支 `feat/user-address-spaces`。模拟平台已在 `42df31a` 对齐 Cortex-A76；当前保留一个 Cargo package、`src/` 内功能目录和英文技术说明。

**M05-A 固定双域切片 PASS；工作包整体 IN PROGRESS。** 两个链接时固定的 EL0 测试域使用各自的页表根、8 位模式 ASID、数据/用户栈和带保护页的内核栈；以同 VA 不同 PA 验证隔离。真实 SVC 执行有界 64 字节 usercopy，先核对整段及逐页 EL0 权限，再使用 LDTRB/STTRB 和精确指令故障恢复。未知调用、越界、溢出、跨页空洞和只读目标被拒绝。

九种真实用户异常覆盖内核 RW 数据读写、用户代码写入、数据执行、栈保护页、BRK、FP、撤销映射和只读页写入；逐项核对 ELR、FAR、EC、FSC 和读写方向，内核哨兵不变。故障记录在返回控制栈后输出，用户异常处理器不阻塞串口；每次错误后另一域仍运行，最终串口和定时器继续服务。独立内核栈从有效启动栈执行真实 guard 访问验证。

地址空间切换不使用 flush-all；ASID 耗尽、失效令牌和复用，VA break-before-make 撤销/重映射，静态页表清空/复用均已验证。数据、用户栈、内核栈和备用页在退出循环后清零，backing 仍归固定控制器所有，没有物理页返还分配器。QEMU 冷启动启用 Normal WBWA、页表遍历缓存和 I/D cache；模拟不证明实体 cache/DMA/SMP 正确性。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 114/114 |
| Python 工具与协议测试 | PASS 56/56；包含 22 项用户态协议反例测试 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU 回归 | PASS 22/22：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3 |
| 用户态专项 | PASS 3 次启动 × 2 轮，共 132 次 EL0 执行、858 次 SVC、54 次受控故障，且有真实 EL0 定时 IRQ |

ELF SHA256 `ebb988ca69b8b9c7ec4aaeec2757435a0887ada2d40a6d4bfb97702d8ba80114`，build-id `776c889a7ce4efb72578b071c9cd1ff0ffcb15e2`。system 技术说明 `docs/userspace.md` / `docs/testing.md`；汇总 `artifacts/userspace-validation/20261008T210652Z/summary.json`，专项 `artifacts/qemu-userspace/20261008T210709.693465Z-77372/summary.json`。测试运行于当前工作区 Rust 1.99.0；原有 stable 工具链、编辑器和符号工具修改保持未提交，未混入本次提交。以上生成物本地保存、Git 忽略。

尚未接入真实 Process/Thread 对象生命周期、动态地址空间/物理页回收、调度、完整 FP/TLS 上下文、EL0 ELF 装载、capability/IPC 与稳定应用 ABI。固定有限循环不能证明强制停止任意程序；坏 SP、紧急栈、Pi 5 和应用运行时继续 NOT RUN。下一步把 M05-A 资源接入对象与页分配器，覆盖创建失败回滚、配额、终止后回收，再推进 C/B。M05、R01 与 System 均不关闭。本次没有写入 Linear。

## 历史检查点 M05-0 完成限定验收

2026-10-08 按用户授权完成 **system/M05-0 COMPLETE / PASS**。system 分支 `feat/m05-0-foundations`，实现/测试/说明提交 `2b888ea2cd8b1324c503ba68a82b1d9f7541ae15`。M05 整体保持 IN PROGRESS，后续 A/C/B/E/D/F/G 均 NOT RUN；M04/M06/M07 仍 PLANNED / NOT RUN，R01 与 System 均未完成。

已交付固定 Process/Thread 对象池、内部权限衰减/代次句柄、串行等待唯一终态、创建失败不发布、配额/控制保留槽、终止及延迟回收契约。主循环在 BSS 保留池与 root 元数据，真实 IRQ 之间反复耗尽普通槽、回收并恢复 1/1 基线。Job 继续属于 EL0 服务；当前记录不是实际用户进程、独立栈或硬件回收，prepare 的外部副作用需由未来后端自己撤回。

诊断保留帧指针、最多16帧、损坏FP安全停止；GNU build-id 匹配离线 ELF 后解析函数/源码。固定故障缓冲与发送尝试预算不依赖对象池/堆，panic 避免执行动态 Display。仍要求有效SP和足够处理栈空间，不宣称紧急栈、实际栈溢出恢复或系统故障隔离。

| 验收 | 结果 |
| --- | --- |
| Rust 主机 | PASS 92/92，既有55 + objects18 + diagnostics19 |
| Python 工具/协议 | PASS 31/31，ELF13 + 符号化12 + 反例协议6 |
| 格式/host与target Clippy/交叉构建/反汇编 | PASS |
| 同输入强制重新链接 | PASS，完整ELF哈希不变 |
| 最终同一构建的 QEMU | PASS 19/19：M05-0专项5、启动3、运行时3、中断3、内存5 |

ELF SHA256：`aa16ab880805e2e5edac4343bcaacfc24037f4b673b439f467559aa437db3af0`；build-id：`4434df223d8af028cfd233b6679ae0b94d440b1a`。权威实现说明和原始证据归 system：`docs/m05-foundations.md`、`docs/validation.md`、`artifacts/m05-0-final/summary.json`；专项摘要 `artifacts/qemu-foundations/20261008T193211.382219Z-57133/summary.json`。生成物为本机忽略目录，不随 Git 备份。

M01 原宿主时间模式 FAILED / 根因待查以及 M02/M03 历史收据保留。当前仍单核/cache-off；Pi 5、EL0/SVC、真实调度、完整FP、capability/IPC、Python/PF-C/PF-R/PF-K 均 NOT RUN。下一工作包为 **M05-A 地址空间与用户入口**，RT-00/01 可并行但尚未开展；不会据此关闭全 M05。

## 历史检查点 M02 和 M03

2026-10-08 按用户要求推进至 M03。system 分支 `feat/m02-m03-foundations`，M02 提交 `16ad592`；M03 提交 `8772c00da2da6c8398d1d9cc45671d7f3ba02862`。Rust 主机测试 55/55、ELF 实际字节变异测试 12/12、交叉构建/格式/Clippy/反汇编 PASS；最终同一 ELF 的 smoke、runtime、IRQ 各 3/3，memory 五组 5/5，全为固定 icount QEMU 单核 EL1。

最终 ELF SHA-256：`60af0771e984aebf9beb5de7daaefd7f3a2ac63c6d8c5892afe5b2ce861d9c7a`。原始输出与完整说明保存在 system 的 `docs/validation.md`、`docs/interrupts.md`、`docs/memory.md`；协调仓库只记录引用。memory 摘要为 `artifacts/qemu-memory/20261008T103530.774988Z-480/summary.json`。

M03 默认仍为 128MiB。额外 4097MiB 配置仅验证 PA 0x100000000 的真实映射读写，分配池仍限低 128MiB；另以非页对齐保留区确认整页未映射/不可分配。未武装访存故障保持致命。缓存未开启，AT 用户权限查询不是 EL0 应用验收，共用栈 guard 不保证损坏 SP 可恢复。FDT 的 PCI 三 cell、动态保留区与一般 DTB 自保留策略留待 BSP 扩展。

M04–M07 仍 PLANNED / NOT RUN；R01 与 System 保持 IN PROGRESS。M04 Pi 5 仍需确认 RAM SKU、硬件到手、电源/散热和启动条件。架构更新后的下一模拟切片为 M05-0 契约/诊断/持久资源和 M05-A EL0/地址空间；实现尚未开始。实际 Python/形式化预算及 RT-00 引擎审计仍待开展，未因基础通过而关闭 M07。

## 2026-10-08 微内核架构设计

用户授权按研究结果完成架构设计，采纳 [ADR-0005](../../docs/decisions/0005-rust-microkernel.md) 与 [微内核架构](../../docs/microkernel-architecture.md)。EL1 只保留保护/调度/通信机制，EL0 承担 root/装载、普通驱动、文件和应用服务；语言 SAS 留作后续原型。设计补齐 Process/Thread/Job、权限/转授/撤销、IPC/共享页、预算/内核栈、DMA、服务 epoch/恢复、符号回溯与真实性能门。

M05 的 0/A/C/B/E/D/F/G 工作包承接机制与首个服务；M06 承接 EL0 驱动迁移、文件/文档/作业/GUI 和恢复；M07 PY/PF-C/PF-R/PF-K 不降低。M04 保留临时受信 EL1 板级探测范围，Pi 5 驱动迁移依赖 M04/M05。里程碑 ID/名称不变。

本次只修改设计/计划/实现约束，没有新增固件、crate、运行时或仓库，未运行新的固件/真机测试。M00–M03 历史证据及 M01 原失败保持；新增门均 NOT RUN。文档验收 PASS：37 份 Markdown、197 个本地链接/锚点、两仓差异空白及状态边界检查通过，保护域/生命周期/设备依赖独立复核通过；Linear 管理摘要另见 [同步记录](../linear.md)。

System 实现约束文档提交 `7c98d7af5a3442e3dbb86b288d704491e5a90dfc`（`docs/microkernel-architecture`）；仅文档，M03 固件实现仍为 `8772c00da2da6c8398d1d9cc45671d7f3ba02862`。

## 此前规划与平台变更记录

2026-10-08 用户将开发板改为 Raspberry Pi 5，见 [ADR-0004](../../docs/decisions/0004-raspberry-pi-5-platform.md)。M04 保留 UUID 并改名；M03 新增高物理/设备地址与 FDT 范围约束，M05–M07 的设备验收目标改为 Pi 5。RAM SKU、Pi 5 到手状态和供电/散热配置待确认。System 文档提交 `23d188bbc01d4526b195576c216deb47e4a81d3d`；固件及旧模拟证据不变，尚无新板验收。

2026-10-08 已按用户扩展需求完成 [应用平台设计](../../docs/application-platform.md) 和 [ADR-0003](../../docs/decisions/0003-extensible-application-platform.md)。架构方向已采纳，接口为 v0 草案；实现、ABI 契约测试及新增平台验收均未执行。System 文档提交 `5cbec83aa3f61226d5e1295f5beda3d52c5149e2`；固件实现提交仍为 f61ffe0。

当时下一步按 [底层实现计划](../../docs/system-implementation-plan.md) 的 M02-A/B 建立返回型异常帧与 QEMU 定时 IRQ，保持 FP/SIMD 不使用并显式验证 CPU 控制状态，为 M05 上下文切换准备。当前没有在本轮执行新的固件代码、IRQ、内存或真机测试。

2026-10-08 进一步按 CAP-01–22 拆分底层工作包，明确 Python 与本机形式化编译/运行/检查为必需交付；System 对应约束提交 `bff7d8cb7e50bb89cee7be4c77a1703d7357b3f6`，仅更新文档，固件实现仍为 f61ffe0。新增实现与运行时准入均为 NOT RUN。

M05 模拟依赖 M02/M03，可先于 M04 上板；设备上的应用平台验收需 M04 后另行执行。M06 可先做可信主机原型，非协作运行时的响应/强制停止验收必须依赖 M05。M07 分组件验收，PY、PF-C 编译、PF-R 运行、PF-K 检查全部必需门通过才可关闭；不能以 SDK/mock/checker-only 代替。M07 的 RT-00 依赖审计和真实候选小样例提前穿插；M05 可以交付实验 ABI v0，稳定发布需要真实运行时证据。未开始的组件不预建 Project；启动后引用对方具体 Milestone。

## 最终功能目标带来的设计约束

2026-10-08 完成 [TI-Nspire 功能域核对与 CAP-01–22 目标](../../docs/product-goals.md)。System 保持 M00–M07，不替代几何/统计/采集等后续项目。M06 的接口与联合样例需包含问题作用域、独立 Scratchpad、多视图布局、设置版本、依赖重算、类型化数据和流式设备事件；这些约束不代表应用已实现。M05/M06 权限需能承载受限模式，具体模式及设备仍单独验收。

## System 完成后的平台交付物

- 可复现的 QEMU 与 Raspberry Pi 5 系统镜像/构建配方、BSP 和诊断工具。
- 有版本的 syscall ABI、Rust SDK、权限/资源模型及对应契约和隔离测试。
- 应用登记/生命周期、文件与文档服务接口、统一作业协议及 GUI 接入适配。
- 后端准入样例和资源/兼容性矩阵，以及各已接入组件的精确版本组合。
- 构建、模拟、部署/恢复和扩展应用开发说明，主机/模拟/真机分列的验收证据。

System 交付不代替 CAS 算法、Python/证明工具移植、UI 产品功能或硬件/机械验收；这些成果依照各自项目计划完成。完整 Lean/Rocq/CPython 等兼容范围必须以各自准入结果为准。

Linear ID 与回读结果见 [管理记录](../linear.md)。工程完成/验收以本记录及关联证据为准；未建立 Issues 时，Linear 自动计算的进度不替代工程结论。

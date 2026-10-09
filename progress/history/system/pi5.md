# System 历史证据：Pi 5 板级验证

归档于 2026-10-09（America/Los_Angeles）。以下保留原日期、编号、检查点措辞及限定结论；“当前”“下一步”均指记录当时。最新状态以 [System 项目](../../projects/system.md) 为准，编号迁移见 [对照表](../../../plans/id-migration.md)。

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

## 平台决策附带的历史记录

本决策最初采纳时具体 RAM SKU 暂未确定，内存布局和应用预算保持可配置。用户此前确认准备好的板卡是 Zero 2 WH；Pi 5 的到手状态、电源、散热和调试线缆仍待确认，不沿用原板的“硬件已齐备”结论。当前不采购、不写卡，不增加第二个活动硬件目标；旧板只保留为历史选择。

2026-10-08 到货确认：用户已准备 **Pi 5 8GB、27W 电源、主动散热、官方 Debug Probe**。首轮采用专用三针 UART；microSD 尚未接入 Mac，卡内数据保留要求仍待确认。当前开始 M04 启动准备，独立探针的编译/制品检查不构成实机验收；EEPROM 版本、板卡修订、上电/回显和实际 RAM 图待日志核验。当前检查点见 [System 项目记录](../../projects/system.md)。

同日设备澄清：用户确认实际为 **USB 转 TTL 串口适配器**，Pi 5 端仍使用专用三针 UART；此前的“官方 Debug Probe”描述不再作为当前基线。具体型号已确认为 Waveshare USB TO TTL (D) / FT232RNL；厂商文档说明支持 3.3V/5V TTL 切换并提供 Pi 5 SH1.0 接线，应使用 3.3V 档。microSD 已获用户明确清除授权并完成制卡、回读和弹出，详见 System 当前检查点。

2026-10-08 真机子项通过：同一探针镜像完成三次冷启动及三个独立新鲜 UART 挑战，EEPROM `66f33f7e`（2026-05-11）与默认 BL31 `v2.6-240-gfc45bc492`、EL2 入口、Cortex-A76 r4p1 和 DTB 指针已核对。仅最小探针/UART 通过，完整 EL1 内核、RAM 图/MMU/IRQ/定时器/RP1 仍需适配和验收；原始日志与范围见 [System 当前检查点](../../projects/system.md)。

## 对现有里程碑的调整

- **M02**：继续既定 QEMU 返回帧与定时 IRQ；把 GIC/定时器配置保留在平台边界，不因换板重新标记旧测试。
- **M03**：补足高位物理/设备地址、FDT 范围/保留区解析、溢出和 MMIO 属性测试；未来另加高地址用例，当前 128MiB 配置保持可复现。
- **M04**：既有 UUID 不变，改名为 `M04 · Raspberry Pi 5 板级验证`。依次核验启动契约与调试 UART、真实计时/异常/内存、RP1 路径和最小 GPIO 输入输出，记录版本及重复上电结果。完整 USB/显示/存储/网络驱动按后续需求交付，不由最小 BSP 验收代替。
- **M05–M07**：机制与必需运行时目标保持，硬件联合验收目标改为 Pi 5；QEMU 结果与真机结果分别记录。
- **R04–R06**：根据 Pi 5 重新规划输入显示、供电、散热、接口可达性、外壳与续航；hardware/mechanical 仓库仍在实际启动时建立。

## 历史证据与迁移边界

既有 QEMU virt / Cortex-A53、单核、128MiB、ELF 入口和固定 icount 结果继续作为通用 AArch64 基线，不能改称 Pi 5 模拟或性能结果。QEMU `virt` 是通用虚拟平台，不复现 Pi 5 的 BCM2712/RP1、固件和真实 I/O。[QEMU virt 文档](https://www.qemu.org/docs/master/system/arm/virt.html)

原 M00 PASS、M01 QUALIFIED 和宿主时间模式 FAILED/根因待查不变。历史记录保留 Zero 2 WH 当时的目标；当前计划、System README 与 Linear 使用 Pi 5。此决策没有改动固件、测试配置或运行结果，也不表示 M02–M07 已实现。

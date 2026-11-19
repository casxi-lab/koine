# 持续内核的每核执行与故障状态

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `8cad106ee276729183fb165dbcb91d12731d93d1`，分支 `feat/runtime-foundations`。本批次关闭 M08/T01 的执行记录、usercopy 与精确故障槽迁移子范围；M08/T01–T04 与完整 E01/E02/E04 仍未结案。没有合并、推送或 Linear 修改。

## 实现与限制

持续内核将 CPU0 的 Header、活动域记录、完整上下文捕获、usercopy 标志及 MMU 故障计划放入固定地址的特权镜像存储，通过 TPIDR_EL1 定位。只初始化 slot 0，其余预留槽仍不可访问。每次读取先核对 IRQ 排除、MPIDR 和精确槽地址；绑定缺失或无效时不给出引用，早期／致命诊断不会因查找状态再次 panic。

两个 EL0 入口共用本核返回 SP，禁止嵌套，返回前清空槽；所有所选 root 都保留相同特权映射。异常只交换复制值，不借用对象管理器，也不跨 EL0 或故障指令保留本核记录引用。共享物理入口与普通 virt 入口在启用完整异常消费者前清零 TPIDR_EL1。

现有定时器、GIC 与设备路由仍为单核所有权；共享管理器、唯一跨核分派、迁移、IPI、累计预算、远程失效与回收尚未接入。预留四份存储不等于四核准入。单核迁移不更新前一批固定映射多核探针的验收范围。

## 软件验证

聚合收据 `artifacts/local-state-validation/20261012T053130.445130Z/summary.json`，SHA-256 `291c6668dfbcf881d57b13f0ec78d50eaea765dc96de6244de52f56ae41a36b9`，completed_checks=PASS，整体 QUALIFIED。相邻 `acceptance.json` 核对 834 个已提交文件与干净工作区，SHA-256 `413c570da8678e8d0e4a68ea05fbcfdab42a9e05d3630c6c79473ca72b663661`；main 保持 `4d9ac9f535c0465b21d1a9053061c6151aa95475`。

- 883 项 Rust 测试 PASS、6 个固件夹具显式忽略；584 项 Python 测试 PASS。主机、Pi 5 内核和固定多核探针 lint，格式、306 个本地文档链接与空白检查 PASS。
- 静态清单 115 项；unsafe／汇编／布局清单 142 文件、706 处。parallel_admission=DENIED，词法清单不构成语义或弱内存证明。
- 最终 virt 内存矩阵五次启动 PASS，含普通、高地址、保留页和未武装故障：`artifacts/qemu-memory/20261012T052042.864753Z-84715/summary.json`。
- 最终致命诊断／持久对象矩阵五次启动 PASS：`artifacts/qemu-foundations/20261012T052044.636010Z-84733/summary.json`。
- 缓存开／关各一次启动、各两轮完整原生 CRT/newlib 与既有集成回归 PASS：`artifacts/qemu-crt/20261012T052216.643127Z-physical-cached/summary.json`、`artifacts/qemu-crt/20261012T052257.535307Z-physical-uncached/summary.json`。
- 共享 EL1／EL2 启动与正反向异常夹具七个场景 PASS：`artifacts/boot-entry/20261012T052413.631612Z/summary.json`。
- 限定直接栈链：缓存通用入口 55,792/60,288、Pi 5 入口 56,080/60,576、异常 5,312/9,136 字节，向量帧另计 304 字节。64 KiB 主栈、16 KiB 异常栈；整体最坏界 NOT_PROVEN，结果 QUALIFIED。

初次内存负例捕获到未屏蔽 IRQ 的诊断入口，实际得到 panic 而非预期 EL1 abort；修正终态诊断的本核排除后通过全部场景。保留失败 `artifacts/qemu-memory/20261012T051030.989077Z-82039/summary.json`。旧全局计数引用、unsafe 注释位置、修改后过期 bundle 检查与宿主反汇编超时也保留在聚合收据；运行时测试断言与时限未放宽。

## Pi 5 实机

冻结包 `artifacts/pi5-kernel-boot/20261012T052612Z-6884d26c`，bundle SHA-256 `8579af10d3ecd9611df8bdb9b2019fa8b73ecd4cc241649c0f54aa96abdea6ae`；ELF SHA-256 `68a4cf41a0a61b0c76dcea579e645e106d78d764610775c06a4e3cf80912462c`，镜像 SHA-256 `961f766b57ea1e57fc864e7a78e31a5211a407e661fd83eeb29892c91b0fde1c`，build-id `11d8a592b25fb550ded1adc16047d29aa00f0325`，2,195,552 字节。

`artifacts/pi5-local-state-matrix/20261012T052725.198495Z/summary.json` 的三次独立网络冷启动全部 PASS，每次两轮完整上下文、原生运行时、私有页面／newlib、权限、等待与回收回归。串口身份、精确 TFTP 文件、新鲜回显与源码一致性均核对，PORT_OPEN 后才上电。仍为单 CPU，未发送 GPIO、RP1 服务或 SD 请求，不计四核或存储的新验收。

最后采集 `artifacts/pi5-crt-hardware/20261012T052949Z-eb2fd644`，结束 OFF 收据 `artifacts/pi5-relay/20261012T053109Z-e8dea993` 为 COMMAND_SENT，无电气反馈。TFTP 保留本候选；维护卡及已登记测试卡未被本批次写入。

## 继续范围

先补入已定位的 E07 许可输入及来源核对，再继续持续内核定时器／GIC／路由的每核所有权；共享事务内的分派与预算、IPI／迁移、停止／失效确认后回收按既定依赖推进。M07 的完整审计、标准库与服务往返、M14 的语义闭包和真实 CAS/UI 后 E05/E06 均继续开放。

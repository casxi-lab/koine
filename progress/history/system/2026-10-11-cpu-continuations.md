# 每核 EL0 返回上下文与实机回归

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `1e305000d8fdf4293961ccd22ded7333e06c05e9`，分支 `feat/runtime-foundations`。推进 system/M08/T00–T02 的架构子范围；M08 持续内核多核、共享调度及回收均未结案。没有合并、推送或 Linear 更新。

## 实现范围

完整上下文汇编不再共用一个全局返回栈槽。每个准入 CPU 通过 TPIDR_EL1 绑定独占、固定地址、特权可写的 Header，记录精确 MPIDR 和挂起控制器的返回 SP；进入/返回检查 IRQ 排除、CPU 身份、无嵌套，并在返回前清空槽。所有所选页表须保留 Header 和控制器栈的相同特权映射。

持续内核 CPU0 与固定映射多核探针复用这一 Header 和完整上下文汇编。探针每核另有 16 KiB 特权异常栈与 4 KiB 用户栈，均带未映射 guard；专用 EL0 指令页只读可执行，内核记录和栈不可由 EL0 读取。

每核四组不同种子的 GPR/NZCV、两个 TLS 寄存器、完整 v0–v31、FPCR/FPSR，在实际 EL0 的两次 SVC 和三次 timer 抢占后逐字比较；另故意读取本核特权记录，要求精确 level-3 permission syndrome/FAR，捕获后仍正确返回。真实 handler 计数必须为每核 8 SVC、12 timer、4 fault。每轮确认内核 CPACR/TLS/TPIDR_EL1 恢复。前台不跨 EL0 持有 State 引用或事务 guard。

探针使用一个不可变共享 root，所有探针用户栈在其中可见，仅运行受信固定代码；它不建立进程地址空间隔离、一般应用准入或线程跨核迁移。持续内核其他 ACTIVE/RUNNING、usercopy/故障和 IRQ 状态仍需逐项迁移。

## 软件验证

聚合收据 `artifacts/cpu-context-validation/20261012T044901.609300Z/summary.json`，SHA-256 `e5e2d6c3a4a34c4518939bcd100c3e46ece4b5073ad9db0e07d34adfe3d154a1`；completed_checks=PASS，整体 QUALIFIED。相邻 `acceptance.json` 核对 831 个已提交文件及干净工作区，SHA-256 `007dced1087687d9db5640456285cbb3d01cdce7da5c51fdbdaa2ad8334cee8b`。原始探针 ELF/build.json 保存在同目录。

- 883 Rust 主机测试 PASS，6 固件夹具显式忽略；584 Python 测试 PASS。
- 主机、多核固件和 Pi 5 集成内核 lint、格式、308 本地文档链接及空白检查 PASS。Python 使用经逐字节核对的 LLVM 工具路径，测试断言/超时不变。
- 静态清单 123 项；unsafe/汇编/布局 141 文件、707 处。parallel_admission=DENIED，词法覆盖不代表完整语义证明。
- `artifacts/qemu-smp/20261012T043737.814976Z/summary.json`：单线程 TCG 与多线程 TCG 分别覆盖 1/2/4 核正例及三类四核启动失败，每例三次，共 36 次 PASS；v3 协议检查实际 EL0 捕获数。
- 完整内核缓存开／关各一次启动、两轮原生 CRT/newlib 与既有集成回归 PASS：`artifacts/qemu-crt/20261012T043947.200362Z-physical-cached/summary.json`、`artifacts/qemu-crt/20261012T044055.381856Z-physical-uncached/summary.json`。
- 探针直接栈链：primary 7,184/7,264，secondary 5,600/5,680，异常 1,792/2,192 字节，另有 304 字节向量帧。显式完整上下文汇编使用 64 条 FP/SIMD 指令；特权 Rust 保持 softfloat。整体最坏栈上界仍 NOT_PROVEN。

## Pi 5 单核实机

候选 `artifacts/pi5-kernel-boot/20261012T044359Z-c30e244f`，bundle SHA-256 `ac196e44cae0dcd94be11cff79a12bc66f1fc2afeedb78c7fc156e131984c0c1`；ELF SHA-256 `16fadd620918798f660f05f479f955272a6480aae1b7d7115c07029706229e37`，镜像 SHA-256 `e0fae1ef1dd797cd74aef8b2993b84043eb566871fc34e74014abc5c5c665a1d`，build-id `eef92629cfa162f3ad4a28a50bf4eb7befb9aeda`，2,188,448 字节。沿用 cached/storage 构建配置，但负载不发送 GPIO、RP1 服务或 SD 请求。

`artifacts/pi5-cpu-context-matrix/20261012T044526.040271Z/summary.json` 的三次独立网络冷启动全部 PASS，每次两轮原生运行时及既有上下文/等待/权限/回收回归，合计六轮。每轮核对串口唯一设备、新鲜回显、真实网络读取和精确制品，串口 PORT_OPEN 后才上电。限定 Pi 5 栈链 56,112/60,608 与异常 6,112/9,936 字节，QUALIFIED，完整最坏界 NOT_PROVEN。

最后一次采集 `artifacts/pi5-crt-hardware/20261012T044731Z-9a925dd9`，结束继电器 OFF 收据 `artifacts/pi5-relay/20261012T044832Z-ba535888`，状态 COMMAND_SENT，无电气反馈。TFTP 保留本候选；维护卡及已登记测试卡未被本批次写入。此处仍是 Pi 5 单 CPU，不能计为 T04 四核或性能验收。

## 继续范围

M08/T01 继续将持续内核的活动执行记录、usercopy/故障和中断状态改为每核所有权；再按既定依赖接入共享事务内的唯一分派、IPI/迁移、累计预算，以及停止/TLBI 确认后回收。固定映射的上下文检查不关闭 T02/T03 或完整 E01/E02/E04。M07 标准库/服务往返、M14/E07 完整语义闭包及真实 CAS/UI 后的 E05/E06 继续保持开放。

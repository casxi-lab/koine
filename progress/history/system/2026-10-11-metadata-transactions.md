# 有界共享元数据事务验证

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `c50a9d2c956d64bc419bbe71965bb6943ebfd092`，分支 `feat/runtime-foundations`。推进 system/M08/T00–T02 的事务入口子范围；完整多核内核与 T02 仍未验收。没有合并、推送或 Linear 更新。

## 实现及边界

`Transaction<T>` 只尝试一次弱 compare-exchange，成功时取得唯一可变借用，以 Release 交接；争用或伪失败返回 Busy，不在屏蔽中断时自旋。高阶生命周期回调不允许借用引用逃逸，嵌套访问拒绝且不会解锁外层。主机异常展开封存半更新状态；固件 panic-abort 保留占用，无强制解锁或假恢复。

AArch64 前台 token 不可 Send/Sync，构造要求本核唯一前台所有权和已建立的一致缓存属性。每次尝试核对 MPIDR、保存并恢复 DAIF；拒绝的回调捕获值在恢复后析构。有限元数据回调禁止输出、等待、清页、切换或开放 IRQ；这是调用方义务，不是静态时间上界证明。

生产内核将长期 `&mut KernelResources` 改为唯一、不可复制/跨线程传递的 Controller，每次只在回调内借用。仍是 CPU0 独占阶段，没有发布共享管理器；不能把包含 EL0 运行的旧诊断整个包在事务锁内。未来共享接管必须先消费这一独占权。

固定映射探针在实际 1/2/4 核上，各执行 128 次普通非原子元数据更新，检查总数、逐核数和反码关系、嵌套拒绝以及 IRQ 状态恢复。Busy 同时包含争用与弱交换伪失败，不作性能或争用率结论。v2 协议逐核报告。页表、栈及状态始终保留。

## 验证收据

聚合 `artifacts/transaction-validation/20261012T042511.486766Z/summary.json`，SHA-256 `629e42212f34676d2fb247f5493f19365e03797c4db0c35f31bdb12fe964e8a6`；completed_checks=PASS，整体 QUALIFIED。相邻 `acceptance.json` 验证 828 个已提交文件与干净工作区，SHA-256 `dfc1052f291b62be7b1528150376f288b5686654e5c266976dfbd5cae3f7d15a`。目录冻结原始多核 ELF/build.json 及生产 cached ELF。

- 883 Rust 主机测试 PASS，6 固件夹具显式忽略；包含四宿主线程的非原子数据一致性、嵌套拒绝和异常封存。
- 584 Python 测试 PASS；逐字节一致的 LLVM 路径替换见 `work/transaction-stage/python-equivalence.json`，断言及超时不变。
- 主机、多核固件及完整内核 lint、格式、308 本地文档链接和空白检查 PASS。
- 静态清单 124 项；unsafe/汇编/布局 138 文件、680 处。词法检查 PASS，不授予并行安全，parallel_admission=DENIED。
- `artifacts/qemu-smp/20261012T042114.489174Z/summary.json`：单线程与多线程 TCG 各覆盖 1/2/4 核正例、三种四核启动失败，每项三次，共 36 次 PASS。
- 完整 physical kernel 缓存开/关构建与指令审计 PASS；各一次启动、两轮原生 CRT/newlib 与既有集成回归 PASS，分别为 `artifacts/qemu-crt/20261012T042119.863757Z-physical-cached/summary.json` 与 `artifacts/qemu-crt/20261012T042338.756966Z-physical-uncached/summary.json`。

限定二进制复核：多核 primary 直接栈链 3,280/3,280 字节，secondary 1,680/1,680，IRQ 32/432，另有共同 304 字节异常帧；26 条 atomic/exclusive 指令。未调用旧上下文汇编仍含 64 条 FP/SIMD 指令，不声明整个 ELF 无 FP。生产 kernel_start 直接链 55,792/60,288 字节，exception_dispatch 6,112/9,936；完整间接、嵌套最坏界仍 NOT_PROVEN。

最初串口格式参数缺失在编译时被拒绝；缺少 build 收据的模拟调用在启动前被拒绝，两份日志保留于 `work/transaction-stage/probe-build.log` 与 `probe-quick.log`。最终矩阵绑定修正后源码和制品。

## 后续范围

本批次无 Pi 5 实机测试，未改 TFTP 或继电器。M08/T01 持续内核的每核上下文/异常状态、T02 真正的分派/迁移/预算/IPC 竞争、T03 停止/TLBI 确认和安全回收、T04 Pi 5 四核仍开放。E01 仅增加有限真实模拟交错，完整 E01/E02/E04 及 E03/E05/E06 性能门未关闭。继续按既有依赖顺序推进 M07 标准库与 M14/E07 完整语义审计。

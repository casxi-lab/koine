# Go 标准库目标、依赖参考与原生启动数据

日期：2026-10-11（America/Los_Angeles）。续作基线为 system `feat/runtime-foundations@55be56b6e2fc1d34dd6346a574855e89f952b4e5`、build `docs/runtime-foundations@ad7fd2d05e29d35eeb257a3494aba524220556b9`。用户追加 Go 标准库为最终目标；CAP-22、ADR-0007、标准库设计、仓库规则和 M07 计划同步纳入 Go runtime，而非把 Go 作为另一个可选引擎。当前状态以 [System 项目页](../../archive/system.md) 为准。

## 依赖与验收边界

system 的 `docs/runtime-baselines.json` 固定 12 组新增参考：newlib 4.6.0.20260123、匹配 LLVM 23.1.3 的 C++/ABI/unwind/builtins、Go 1.27.1、glibc 2.42、Linux UAPI 6.18.55、LTP 20250130、Bash 5.3、coreutils 9.7、lwIP 2.2.1、OpenSSL 3.5.0，以及同版 Qt Base/Declarative 6.8.3。各组绑定 Git commit 或发布包 SHA-256、需求、上游测试入口和已读取源文件；已有 Rust/Python/Lean/CAS 参考继续按原收据管理。

本轮核对 35 个文件及 3 个原始发布包；没有执行这些完整上游套件，也未验证发布签名。固定的是审计比较输入，不等于正式产品框架选型、可分发 sysroot 或安全维护版本。完整 POSIX/GNU/UAPI 接口逐项测试映射、传递构建/许可证闭包、桌面渲染/应用依赖及目标配置仍开放，因此 M07/T00 与完整 E07 不关闭。

## 真实 Go 主机参考

Go 1.27.1 / `862c888e612ac346c7c4d99c9392bdfd265f33b0`，Darwin/arm64、GOARM64=v8.0，匹配本机 6 个被审计上游源文件，登记 20 个分发内 LICENSE 文件；这不等于所有分发条款已审查完成。

同一 pure-Go 程序在 `GOMAXPROCS=1/4` 下分别通过 64 项有理数工作、channel/条件变量/取消、栈增长、GC 活跃根、panic/defer/recover、非让出循环下的定时器进展、文件/rename/错误、子进程、反射/JSON/gzip、主机随机与回环 HTTPS。未知 CA 必须以相应类型错误拒绝；TCP 读取必须得到真实截止错误。cgo 独立样例完成 16 次并发 C 调用及 C 分配/释放，不包含外部线程回调和完整指针/信号规则。

Darwin 和 Linux/arm64 各登记 379 个标准包，分别对应 1,209 和 1,233 个平台选择后的测试文件，均标 NOT_RUN。固定源码另编译 Linux/arm64 静态 ELF，SHA-256 `38e26916167999a3335655741648b6f601e15fa1c8d03c3ba5ca4f9715216ee4`，仅做格式检查，未执行；`GOOS=casxi` 必须明确拒绝。Go 原生 port、Linux 兼容运行、完整 API/上游套件、真实设备网络和 SMP 性能均未验收。

Go 实现适配归 system/EL0，内核仍为 Rust/no_std。G/M/P、GC worker、cgo 工作计入同一主体额度；Go 内部 ABI 与 AAPCS64 分列，内核抢占不等于 GC 安全点，GOMAXPROCS/软内存限制不等于系统配额。跨语言指针、异步停止、netpoll/信号、正常 defer 与强杀回收等契约见 [标准库设计](../../../../docs/architecture/standard-library-support.md#go-runtime-与系统边界)。

## 原生启动数据实现

新增 `src/loader/startup/`，仍是单 Cargo package。实现 4KiB 页面、显式小端字段、argv/envp 表与连续 NUL 字节串；最多各 32 项，允许非 UTF-8 和空参数/值，拒绝空 argv[0]、重复环境键、内嵌 NUL、地址溢出、越界/别名/损坏指针、错误终止符和非零余量。编码失败保持整页原值。没有 unsafe、分配、内核地址或隐式资源授权。

7 个测试包含独立构造的 ABI 页面、完整页容量、回滚和损坏输入。本模块是 M07/T01 的前置契约原型；现有受限 loader 的入口仍为标量参数，未接入 spawn/CRT。PT_TLS、TLS/TCB、授权堆、构造/析构和可重建 sysroot 仍未实现，不能将编码器测试作为目标运行时验收。M08 状态/同步实现和 E03 正式比较的既有开放门保持。

## 验证记录

Go 最终主机收据：system `artifacts/go-runtime-audit/20261011T215237.740739Z/summary.json`，14 个命令 PASS，SHA-256 `fca0569fbbe0cbb4589ccbf72ea4e007beb68ee583a07fcc8529f6b4b4e2b95b`。

参考输入校验：`artifacts/runtime-baselines/20261011T215235.244754Z/summary.json`；manifest SHA-256 `8ffa69627060f2b64a4f327fe5d70da9ce7002b23eae2032a99c4e791bd0e5e9`，12 组/35 文件通过。system 文档路径检查 `artifacts/runtime-startup-docs/20261011T215147Z/summary.json`，278 个本地链接通过。

保留的失败：首个 Go 收据 `20261011T213718.092606Z` 因 Homebrew 的 LICENSE 位于 libexec 上一级而拒绝；`20261011T213749.337198Z` 因新样例未关闭完成通知而超时，修正后按同一 30 秒时限通过。启动数据测试最初两处数组切片类型不符、随后一处新 Clippy 分块 lint 均已修正。整库收据 `artifacts/runtime-startup-validation/20261011T214911.708409Z/summary.json` 保留 FAIL：540 项 Python 中一项既有符号工具触发原有超时；后续复核不放宽时限，不将失败改为 PASS。

最终软件收据：`artifacts/runtime-startup-validation/20261011T215235.125395Z/summary.json`，SHA-256 `dff1e119c89e0fb7e6f244f9aaf6ecf704139debf88634fe2e57d667e7bf88cc`，绑定 736 个源文件、10 项检查。836 个 Rust 测试 PASS、6 项显式固件夹具未执行；540 个 Python、主机与目标 lint、QEMU 构建及原有装载回归通过。前三项格式/Rust/主机 lint 复用源码逐字节相同的成功日志，收据保留来源和摘要；Python 按原时限完整重跑通过，一次超时的根因未另行证明。

QEMU 装载回归 `artifacts/qemu-bootstrap/20261011T215403.763695Z-virt/summary.json`：三次启动、每次两轮；新 ELF SHA-256 `4c0f2d820cddafe4eca6a4d543b58e09000ed1b831f79276085c056f23eb28f9`，build-id `1c7cea7870f5e6a4deb2cdc91efa35d5075edea0`。它验证现有装载及其前序回归，不执行尚未接入的 argv/envp 页或 Go runtime。没有运行新的完整存储恢复矩阵、物理入口配置或最坏栈分析；不继承其他镜像的结果。

没有 TFTP 发布、继电器操作、存储卡读写或新增 Pi 5 验收；此前实机结果仍绑定原有制品。

本地实现提交：`77f4e852c5409aaae461ff6d71f4860c3965d304`（固定源参考与 Go 审计）、`9b4236bdcd33a931ae031d7abdb756ed6a8f87b4`（有界启动参数页）。提交后的源码闭合收据 `artifacts/runtime-startup-validation/20261011T215723Z/acceptance.json`，SHA-256 `f629a0bcd6142fbf9daad7cdde68cd5d0ce372b0f13d28871c7c0b530ee1ea71`，736 个已提交文件与测试输入逐字节一致。completed_checks 为 PASS，整体仍 QUALIFIED：审计与原型不关闭 CRT/运行时/SMP 门。

本轮不合并 main、不推送、不更新 Linear。下一步保留既定顺序：先补完整接口/测试与传递依赖审计，再完成 CRT/TLS/堆与 sysroot；多核同步及正式 E03 比较各守原前置门。

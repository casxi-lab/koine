# 完整内核的固定映射多核启动

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `c214bb654dacd0c3a4ae962b4b7ebabe31095c71`，分支 `feat/runtime-foundations`。M08/T01 通用完整内核 1/2/4 核持续入口子范围通过；T00 完整同步审查尚未闭合，T01 任务保持 IN PROGRESS。整体 QUALIFIED，固定映射和 CPU0 独占资源管理器，共享调度与跨核回收尚未接入。未合并、推送或修改 Linear。

## 实现和验收边界

`smp-kernel-test` 使用完整 casxi-system 内核。CPU0 完成共享初始化，次核通过已验证 QEMU PSCI HVC 拓扑启动；各有 64 KiB 启动栈和 4 KiB guard、128 字节对齐的本核记录、独立向量恢复路径及 GIC/CNTP。次核在读取共享状态前安装同属性缓存页表，不清 BSS、不重复 distributor 初始化。每核实际 guard 故障和跨 IRQ 寄存器检查通过，Release/Acquire 发布代次及就绪状态。每核计时和 idle 持续前进，CPU0 控制台维持新鲜回显。

错误代次、缺失次核和错误 PSCI 目标有界拒绝；错误和未确认 CPU 的 backing 保留，不当作停止或回收确认。共享根固定，资源修改命令在该配置拒绝。默认单核入口保持原功能。当前不含跨核用户分派、迁移/IPI、共享预算、动态映射/回收或 Pi 5 次核。

## 软件与源码绑定

聚合 `artifacts/integrated-smp-validation/20261012T072830.999466Z/summary.json`，SHA-256 `d96e82eee7dbc95d5ffee82ed89aa16fae9197e13d3d8b8575caffa952a8814b`，completed_checks=PASS，整体 QUALIFIED。相邻 acceptance 核对 849 个提交文件与冻结输入逐字节一致且工作区干净，SHA-256 `f95f168e1978b78a3b0efb1bb7fcbc74bbeea328ed4692fea20cea5a37ce998b`。

- 883 Rust PASS／6 忽略，598 Python PASS；四种适用 lint、格式、314 本地链接、空白检查 PASS。
- 51 次 QEMU 启动 PASS：完整多核 36 次（1/2/4 核、单/多线程 TCG、三种拒绝场景），有限探针 12 次，缓存/无缓存/virt 各一次 CRT、各两轮运行时。
- 完整多核汇总 `artifacts/qemu-kernel-smp/20261012T070700.439861Z/summary.json`；ELF SHA-256 `8b105aadb5678d1150c11936f6ae01f4b356950fa8be01c3e71442a87de4661e`。
- 106 项静态状态、145 个 unsafe/汇编文件、733 处；词法清单 parallel_admission=DENIED，不能把清单当完整共享准入证明。
- 限定栈链：SMP 次核 880/5,136、主入口 54,688/59,136、物理入口 54,736/59,184、异常 5,296/9,120 字节；另计向量 304 字节。单核缓存主入口 56,016/60,512，Pi 5 56,064/60,560。整体最坏界 NOT_PROVEN。

保留三项首次失败：主机尝试解析 end-exclusive 符号，修正为已验证栈基址加长度；多线程 TCG 快于正常 10 ms IRQ 窗口，改为最多 32 次、一个计数器秒内的短定时窗口，仍要求真实 IRQ crossing；重复 topology 模块 lint 改为共用模块导入。失败分别在 `artifacts/qemu-kernel-smp/20261012T065139.750555Z/summary.json`、`artifacts/qemu-kernel-smp/20261012T070158.316384Z/summary.json` 和 `work/kernel-smp-stage/lint-1.log`，没有放宽断言。

## Pi 5 CPU0 回归

包 `artifacts/pi5-kernel-boot/20261012T071707Z-10ac4ba4`；bundle SHA-256 `7a968519f07663fcdd2a9961f4d6f9dfb588a25e5951a02c1ebee9f60120b0a2`；ELF `f894763e7cb5e75ef431ffbdf0337f7747041801680bb7e1ff8c594cb67d11b9`；镜像 `921a10d0eb882d31797ff100722baaaeef09a11e166936ce4aa3973e23d762f7`，2,195,464 字节；build-id `2349f976fbc23b4889ed30d44725ac5654b3eb9d`。

`artifacts/pi5-kernel-smp-regression/20261012T071906.661154Z/summary.json` PASS，SHA-256 `e2f7f25fbd5da0d9651a2d743550b238a4b4f0571de700e428e03d0c79378258`。三次 CRT 冷启动各两轮，三次 RP1 GPIO/IRQ、lease 交接、隔离及 UART/等待回归。串口身份/独占、TFTP 回读、源码冻结与输入新鲜性全部通过；均先 PORT_OPEN 再上电。

最后 session `artifacts/pi5-local-irq-hardware/20261012T072600Z-b58a46f0`；OFF 收据 `artifacts/pi5-relay/20261012T072733Z-ecb004da` 为 COMMAND_SENT，无电气反馈。TFTP 留在该候选，无 SD 请求。此项只验 Pi 5 CPU0；四核、真实 GUI 和应用并行仍 NOT RUN。

下一步实现 GIC 实际目标映射与 IPI、短事务共享调度及实际上下文停止/计费提交。M08/T03 前继续固定映射，随后落实失效确认和回收，再接入独立的 Pi 5 SMC/Aff1 四核路径。M07 的授权服务 I/O、一般入口、完整 sysroot 和真实 Rust/C++/Go 切片继续按依赖推进。

协调记录首次依赖检查拒绝提前关闭 T01，并指出旧 GIC 记录失去索引；状态恢复 IN PROGRESS、补回索引后重新检查，不变更实现验收。

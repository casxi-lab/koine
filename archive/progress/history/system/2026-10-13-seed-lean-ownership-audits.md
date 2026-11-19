# System 种子输入、Lean PAL 与所有权审查

日期：2026-10-13（America/Los_Angeles）。M07/T00、M14/T00、M08/T00 均仍为 **IN PROGRESS / QUALIFIED**，当前工作只优先收敛这三项。三项全部关闭后先合并源码，再恢复其他运行时和多核实现；E03、E05/E06 保持暂缓。完整 CPython 生态、本地 Lean/Lake 编译、运行与检查要求不变。关闭条件见 [System 计划](../../../plans/archive/system.md#本阶段收敛与关闭检查)。

## 本批已核实范围

| 任务 | 本批进展 | 尚余本阶段审计工作 |
| --- | --- | --- |
| M07/T00 | 两架构 GCC 种子的八层静态图、61 个命令与所选加载器、核心 Python/Perl 模块及 C 编译输入已绑定；分别有 206/205 个 ELF、各 62 个 Debian 二进制包，关联 43 个精确源码包。1,142 个源成员和 182 个原始输入完成首尾核对。 | 实际构建消费、动态 provider 激活、对象/嵌入材料/补丁许可归属及部分测试语义；既有 Rust/Go/LLVM bootstrap、完整目标配置与接口测试关系仍开放。静态来源绑定不等于源码重建或运行验收。 |
| M14/T00 | Lean PAL 子审计绑定 178 个源成员、24 组语义、34 个 native 配置/实现文件、18 个 extern 模块、15 个 Lake 命令文件和 26 组具体测试映射；父契约绑定子输入。 | provider native 配置、wrapper 组合、Lake 命令闭包、native 共享状态、未映射测试和 FFI 夹具语义六组仍开放；完整 CPython/包管理/Tk 的既有缺口继续保留。 |
| M08/T00 | 新增 VM 15 条、运行时/loader 14 条、文件/流服务 6 条、独立 probe 10 条语义记录。明确映射/别名/停止前提、初始线程 TLS/堆/析构、RPC 结果保留与服务私有状态；独立 SMP 探针的构建接口问题已修复。 | 固定并行调度消费者、串行 ABI/controller、supervisor/root 回调、完整存储恢复组合、FDT/诊断辅助和全部启用入口汇合仍须审查；上游 runtime 实现语义另属依赖审计。 |

九份并发审查去重得到 782 个明确站点，其中 781 个属于 911 项 unsafe/assembly 清单，另 1 个是链接布局。清单仍有 130 个未明确认领的站点，不能由同文件已有论证自动关闭；安全 Rust 的状态和调用组合也须审查。这些数量不是完成比例，文件哈希绑定和测试名称不是并行准入。

Lean 源码检查记录了 Loop 配置、子进程 setsid、TCP accept 重复调用、UDP 取消引用、IPv6 多播缓冲及熵/文件错误清理等具体适配问题。26 组映射没有执行上游测试，目标 configure/build/run 全部仍为 NOT RUN。已知且完整指定的未实现适配归后续 Task；未知依赖、配置、许可和接口语义仍是 T00 审计缺口。

## 修复与验证

独立 `casxi-smp-probe` 复用了返回 `CpuTopology` 的拓扑函数，却仍将其当作 CPU 数量，且缺少该函数要求的 CPU profile。修复为固定 `QemuHvc` 与验证后 `.count()`；没有更改入口汇编、CPU 启动控制或集成 Pi 5 profile。

修复后目标构建、目标 Clippy、13 项协议检查和 12 组 QEMU 全部 PASS。模拟覆盖单线程/多线程 TCG 下的 1/2/4 核正例，以及跳过次核、旧启动上下文和无效目标负例；不是 Pi 5 新实机成绩。

本批最终 938 项 Python 回归、143 项静态清单、186 文件/911 项 unsafe 清单、九份并发输入绑定、两个父级目标契约、111 个文档链接和空白检查 PASS。新增服务审查对应的 85 项 Rust 主机测试通过；此前本批 VM/runtime 的 71 项定向测试及 844 项 Python 结果单独保留，不能累计为一次全量执行。

种子验证器独立复核修复了父子 OCI/复用 GCC 源身份关联、仓库 venv/新私有输出目录及 bool schema 拒绝，40 个定向测试通过后重新核验实际源和镜像字节。该结果没有执行种子镜像、上游构建代码，也没有形成分发许可批准。新 Lean 子审计的 52 项测试及父契约 13 项测试通过，实际输入核验仍保持完整审计 INCOMPLETE。

## 本地提交与记录

- `1ef604ca34a6521129f8dc536605cf13ec9c6c83`：VM 与初始运行时所有权审查。
- `da11a28624e41d649806d29c3a197ac23e359601`：Lean 平台语义与测试对应。
- `2b0fb4b5a09b2fe1117ddcd280a88eef5f79e83d`：独立 SMP 探针拓扑接口修复。
- `f567c41ef16b37fbc6e842138fbc45be3a67baee`：probe、文件/流服务语义审查。
- `5c7a27f9af901972beedf54d096634de65021bdb`：种子静态输入、源材料与守卫。

最终 1,114 个输入与工作区和 `5c7a27f` Git blob 一致，tree 为 `007bd202e7eb9e86302b0c82acfb3a22186fbe8d`。上述提交完成时 system 工作区干净；仅本地提交，未合并或推送。没有新增 Pi 5、TFTP、继电器、存储写入或 Linear 操作。此前全量 Rust/集成模拟仍保留原收据，不将独立探针改动后的工作区称为那份旧收据的完全相同输入。

以下路径相对 `casxi-system`；完整输入和原始日志留在实现仓库：

| 记录 | SHA-256 |
| --- | --- |
| `artifacts/concurrency-runtime-validation/20261013T111455.233678Z/summary.json` | `a9f1ae66a47b1b44e345493836fea156a6a2fab0e5f675eb6a3d83ee0c6278e9` |
| `artifacts/lean-pal-audit/20261013-source-review-v2/summary.json` | `a0cdc564713ffab49a5165fd902cfe2f1ff131e360ee1b9e29594db1c8481420` |
| `artifacts/engine-target-contract/20261013T112143.575524Z/summary.json` | `acba9f742443edd2f16ca6568ec5f8d372a82df444d3be27bfc981364425fd67` |
| `artifacts/concurrency-probe-review/20261013T113110.778370Z/summary.json` | `aeff654d9a21cfd48c0ab641dfc6ab75f6031dbdf1c8187342c75b8dfa39bee5` |
| `artifacts/qemu-smp/20261013T112730.550393Z/summary.json` | `217bd0557bd5a20405450d049cac55bc9ca0190a1111debdcef9e59d7cc1615f` |
| `artifacts/runtime-seed-audit/20261013T113325.253701Z/summary.json` | `881677d4e92240c1d2aee1ea110d2264c4a1de10caebc16712c0fc556a5fcc7b` |
| `artifacts/seed-probe-validation/20261013T113528.737853Z/summary.json` | `a9d021b4ed04904b1d32802250dc34679fdd10ad9e923bdc1e10ff8e88788f36` |
| `artifacts/seed-probe-validation/20261013T113528.737853Z/commit-binding.json` | `c375060ff6fce0fad6e0e4bde17866d39792752da9fcc0c6dd9788000ba13a0b` |
| `artifacts/seed-probe-validation/20261013T113528.737853Z/inventory-correspondence.json` | `5eea96d1e40cd69c1db05b894bb192d3abb5bdc911711f1bd80499d7edc49ff4` |
| `artifacts/seed-probe-validation/20261013T113528.737853Z/services-host-tests.json` | `e55bf6c3ab95fbf183b8999d5dba8c4cda7e9d009cb8b2d94c5f6b4a1bdabf92` |

## 后续顺序

按表中剩余族继续补完整源码语义、配置/许可和真实测试对应；发现已有实现错误时补真实回归后修复。每批独立记录已关闭的有限缺口，三项 T00 不以清单覆盖或测试总数提前关闭。

三项全部完成后才复核当时 `main` 与功能分支，保留逐核 activation/serial，整合主线对象等待提取及 feature/formal 门，完成源码合并；随后恢复一般应用入口和运行时/SMP 实现。既有只读合并影响检查不替代届时验证。

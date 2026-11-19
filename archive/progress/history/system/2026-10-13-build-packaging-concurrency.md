# System 构建工具、Python 包管理与并发审计

日期：2026-10-13（America/Los_Angeles）。M07/T00、M14/T00、M08/T00 均保持 **IN PROGRESS / QUALIFIED**。当前只优先收敛这三项；全部关闭后先合并源码，再恢复运行时和多核实现。完整 CPython 生态为必需，MicroPython 不能替代。E03、E05/E06 继续暂缓。关闭条件见 [System 计划](../../../plans/archive/system.md#本阶段收敛与关闭检查)。

## 本轮范围与剩余项

| 任务 | 已完成的有限范围 | 尚未关闭的审计要求 |
| --- | --- | --- |
| M07/T00 | 新增 23 个工具源码固定项，保留原 26 项不变；30 个源 pin、148 个源成员和两种架构的 24 个唯一编译器成员实际绑定；46 个实际输入开始／结束回读一致。区分 GNU、glibc、CPython 生成器版本及 CMake 内嵌库。 | 种子实际消费的加载器／库／模块及 Debian 源补丁和许可；成功配置的可选提供库与逐文件产物归属；所选测试辅助工具；Rust／Go／LLVM 的独立 bootstrap／生成链；完整接口与测试对应。 |
| M14/T00 | 完整固定 pip wheel 的 476 个成员、18 个 vendor、25 份源归档、155 个所选源输入、34 个实际测试函数、9 个补丁及 46 份许可文本匹配，49 个原始输入回读一致。父契约绑定五个子审计输入。 | vendor 测试适配和依赖闭包、复制／生成数据、原生 ABI 标签和 CA 信任、包构建后端／编译器闭包、剩余语义和分发归属；既有 Tk 传递图、完整 CPython／Lean PAL 和未映射测试仍开放。 |
| M08/T00 | 预算／等待 14 项论证、59 个输入，覆盖所列调度／等待／IPC／通知核心生产模块；设备 15 项论证、89 个显式生产模块、131 个输入和 162 个明确站点。修复回复错误路径的时钟同步。 | 全部启用路径与回调的组合、VM 别名和失效、运行时堆／TLS／析构／外部回调、其余共享状态及 unsafe／内存序语义汇总。明确物理停止与计时前提，不把源绑定当作准入。 |

这些数量不是完整审计的完成比例。五份并发论证去重后明确认领 524 个词法站点，整体清单仍为 186 文件／911 处；没有认领的站点不能因同文件已有论证而自动关闭。预算核心没有新增 unsafe 站点，仍需审查其安全 Rust 状态转换与调用者的独占性。

完整 CPython 标准库、venv／pip、索引 TLS／证书、wheel／sdist 与隔离构建后端、C API／stable ABI／动态扩展及其他语言构建链仍属目标；本地 Lean／Lake 编译、运行和检查要求不变。所选上游源码／测试正文未执行，原生 configure/build/run 为 NOT RUN。明确的尚未实现功能可保留后续验收义务；未知依赖、配置、许可或接口不能以“后续实现”为由移出 T00。

pip 审计器检查全部 wheel RECORD 成员，不代表默认 pip 安装器执行同等逐成员哈希校验。pip 测试排除 vendor 树，34 个所选函数也不关闭全部模块语义。构建隔离是 Python 环境隔离；所选路径安装构建依赖使用 require_hashes=False。setuptools 的 pkg_resources 子集不提供完整构建后端。父级只核对固定子输入，不声称执行子审计或关闭其八组未完成项。

设备审查保留实际边界：RP1 入站／MSI／bus mastering 关闭，SDIO 为 PIO 且 DMA／CQE 关闭。VirtIO 实际使用 DMA，依赖永久 4096 字节缓冲、单个未完成请求和复位状态回读；复位失败保留缓冲。串行化和永久 backing 的论证不能直接授权动态 DMA 回收或并行设备租约。

## 修复与验证

合法回复在超时或对端关闭时，内层 IPC 可以推进时间并产生终态后返回错误。原外层等待注册表直接返回，未同步时钟，导致另一等待家族可接受更早的时间。修复前真实回归失败：应为 10 的外层时间仍为 2。修复后错误路径保留外层与已提交 IPC 时间的较大值；未知、错误服务器和重复回复不推进时钟，也不能倒退其他家族的较新时间。成功路径不增加快照扫描。

修复后 153 项相关测试通过；最终 1,016 项 Rust 主机测试通过、6 项 ignored 单独保留。主机／目标 lint、格式、目标构建、9 项转移协议检查和一次 QEMU virt 启动中的两轮权限转移及既有等待／转借回归通过。固件 ELF SHA-256：`c2cbf3bfddadabff14c22b1cdcb16545dc01afe95b70974dd717785b86aab4fe`。

最终 843 项 Python 检查通过，包含构建工具 22 项、Python 包管理 19 项及父契约相关测试。143 项静态清单、unsafe 清单、五份并发绑定、两个父级源码契约和 36 个本轮文档链接通过。预算 63 项、设备 36 项引用的 Rust 测试与本次真实通过日志匹配；设备另有 49 项协议测试通过，其中映射了 13 个不同协议测试。引用匹配不重复计算为新执行。

构建工具审计器的独立复核发现并修复三项拒绝检查遗漏：重复编译器成员冒充完整集合、验证途中输入改变、后续 OCI 层的同名目录替换；另拒绝未经检查的新尾层。针对性测试和独立复核通过后，实际源／种子绑定重新执行一次；原有收据保留，以下最终收据为本轮依据。没有执行种子镜像或上游构建代码。

## 本地提交与输入绑定

- `309530e25a5f5cd5ccd6029c618aa5e4083d3595`：回复错误后的已提交时钟及回归。
- `c907b3d61e56d5e42af262426744fb2912cbf94d`：预算／等待、设备语义审查与并发索引。
- `1b4c2c04d0289b0d101d88d964e553a1e17a9878`：主机构建工具、Python 包管理及父契约输入核对。

最终 1,097 个验证输入与工作区和 Git blob 逐一一致，tree 为 `5de5b79054f441aece979e3ef5243e493c458474`，system 工作区干净。源码／目标验证另固定 687 个输入并完成结束回读。本轮仅本地提交，未合并／推送；没有 Pi 5、TFTP、继电器、存储或 Linear 操作。

## 原始记录

以下路径相对 `casxi-system`。原始日志、归档和失败记录留在实现仓库。

| 收据 | 结果／范围 | SHA-256 |
| --- | --- | --- |
| `artifacts/wait-clock-review/20261013T102340.468271Z/summary.json` | 修复前 FAIL 和修复后 153 项相关测试 | `468c910937cfa0712739ec341aea3a81db02bbd68b290484c285c922b1e2b9c0` |
| `artifacts/wait-clock-validation/20261013T103408.075846Z/summary.json` | 1,016 Rust、主机／目标 lint、构建、协议与 QEMU PASS | `012d5d13d4baf4450f5fb9e4df8940020cb1f96c120097df73da3a44e9704586` |
| `artifacts/runtime-build-tool-audit/20261013T103428Z/summary.json` | 最终 148 个源成员、24 个编译器成员、46 个输入绑定 | `9d57338a533f73a70644ba5d5001177e9c2aa080a41de28f962bc42936a8483f` |
| `artifacts/python-packaging-audit/20261013T101809.591509Z/summary.json` | PASS_SOURCE_BINDING_AUDIT_PARTIAL；原生 NOT_RUN | `4faa7bd13cfb32cc9419fcb0d371e17d18f5ebc94312bef59af264fc28251bef` |
| `artifacts/concurrency-device-review/20261013T102050.137292Z/summary.json` | 设备有限论证、协议与先前未变输入测试对应 | `be20f427bc36733612ffe668e8278b7a28e39faa75b46c07b0d8603dc3d04d4d` |
| `artifacts/build-tools-wait-validation/20261013T103618.986298Z/summary.json` | 843 Python、清单、五份绑定与父契约 PASS | `f16fa983081787dfbe3bfa2727e3b8de2274859926bc92a0c2fa631dcaea0313` |
| `artifacts/build-tools-wait-validation/20261013T103618.986298Z/mapped-host-tests.json` | 预算／设备映射实际主机通过日志 | `0782a50dcd880074106e678f355ed097f174218d767df1dc7d7703ca3ccac67e` |
| `artifacts/build-tools-wait-validation/20261013T103618.986298Z/site-union.json` | 524 个明确站点去重；全内核 INCOMPLETE | `b1e6ba1d0e6185178a5abe1ca381d4e376adcbdba0831918710e70fcb309bc1a` |
| `artifacts/build-tools-wait-validation/20261013T103618.986298Z/commit-binding.json` | 1,097 个输入与最终提交一致 | `b721d841f5a870ad9ac97487863c2ab14875281259a918552e6dbba49c0b096a` |

## 后续顺序

继续按各子审计明确的剩余项收敛三个 T00；不会先恢复一般运行时或多核功能扩展。三项关闭后，重新核对当时 main 与功能分支，保留逐核 activation／serial，整合 main 的对象等待提取与正式 feature/formal 门，再完成源码合并。此前 [只读合并影响检查](2026-10-13-provider-resource-audits.md#合并准备与下一步) 不能替代届时验证，也未核实最新远端状态。合并完成后再恢复其他目标。

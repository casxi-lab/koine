# System 上游源码与测试契约审计

日期：2026-10-13（America/Los_Angeles）。**M08/T00 当前已启用本地实现 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 本批继续优先补依赖、配置、许可及接口／测试关系，没有恢复运行时或多核的新实现。三项审计全部关闭后先验证并合并源码，再推进其余目标；[执行顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查) 不变。前批见 [当前并发审计关闭](2026-10-13-concurrency-scope-closure.md)。

## 关闭口径

T00 需要选定范围内的依赖、配置、许可、适用语义及测试关系全部明确。已定义具体契约、责任与验收方法但尚未实现的能力，可留给后续任务并保持 NOT RUN；真正未核实的来源、配置和接口不能以“后续实现”代替审计。固定外部二进制可作为声明的 bootstrap 信任根，不要求无限追溯前代编译器重建。完整 CPython 生态仍必需；固定构建后端／NumPy／SymPy 图与一般包准入规则不能被轻量 Python 或几个样例替代，也不意味着预先审完全部 PyPI 包。

## M07/T00：Cargo 原生依赖审计工具

`docs/runtime-cargo-audit.json` 与仓库内校验器接入两个官方 Rust 1.98.0 Cargo 包的固定信任根。固定 Cargo 子模块与其自身锁文件、16 个选中源包、118 个源／许可／测试／二进制成员及 27 个缓存输入；连同四个本地审计文件共 31 个首尾快照。正向已定义可执行符号与配置字符串表明选中提供库存在，不等于整个对象来源或 feature 联集已重建。

BLAKE3 1.8.5 的七个原生完整文件、五个 FFI 模块及十二个支持文件完成该单元的 notice、配置、接口与适用测试映射。保留编译器头文件边界、CPU 测试跳过和缺少 reference_impl 的测试来源要求。六个外部包、Cargo 完整 Rust 图、部分生成配置、嵌套许可和源重建工具边仍开放。既有 Rust／Go／C++／GNU／种子审计不被本单元替代，M07/T00 未关闭。

独立负例发现原校验器允许删除语义、许可和测试入口后仍通过。现按精确 schema 和规范化摘要保留已审记录；删除、替换和新增未经审阅的声明均拒绝。58 项定向测试通过，实际归档和二进制校验通过。摘要固定记录内容，不构成语义正确性的数学证明。

## M14/T00：Lean 与 CPython 源码映射

Lean 正式审计记录达到 **469 个源输入、82 个语义组、71 个测试记录、51 项源码问题或测试限制**。这些数量用于核对覆盖，不是完成百分比。

- Lake cache/service 的八组契约、四个实际脚本及八项源码问题已正式接入。明确响应状态／完成计数、缓存身份、子进程 pipe 排空、发布／失败回收和凭据日志边界；在线或带凭据测试没有执行。
- 十三个完整 FFI 示例文件及对应编译器／运行时支持范围已审。明确 UInt32 ABI、拥有的字符串／IO 结果、工具与装载提供库，以及实际打印和日志过滤器不具备的断言。四项原生回归仍 NOT RUN。
- 六个 native 共享状态组覆盖取消标记、任务关闭、内存限制、compactor 首次初始化，以及 timer/signal 的状态与 promise 回收。保留十项条件化源码问题和六项明确回归义务；没有实施上游修复或宣称整体运行时无数据竞争。区分正常可达的 signal 无效编号错误与 timer 需要注入／违反生命周期的失败路径。
- 原有 458 个源输入、76 个语义组和 41 项发现逐项保持；已有测试来源、夹具及 runner 引用保留。只修正三条既有测试解释，并增加明确的 guard。Lean 的 `provider-native-configuration` 与 `lake-command-closure` 两组仍开放。

CPython 的 `errno`、`_stat`、`stat`、`genericpath`、`posixpath` 五个完整核心模块已映射，状态为 `SOURCE_SEMANTICS_MAPPED_DEPENDENCIES_OPEN`。22 个归档成员绑定 13 个语义记录、51 个 Python 函数、75 个 stat 常量、259 个 errno 注册位置和 117 个实际测试方法。保留条件断言、skip、mixin 的真实执行选择器及缺少的验收义务；路径归一化和元数据比较不被当成权限或命名空间原子性保证。

五模块的解释器、原生配置与共享提供库依赖仍开放；其余 **284 个必需原生模块**逐名保留 UNMAPPED，八个原生外部 OS 模块维持明确的不适用范围。完整 os／posix／io、包管理、隔离构建、原生扩展、配置模式及提供库／包构建图仍须闭合。父契约精确绑定四个子审计文件、五模块与实际语义记录的双向归属；不把子文件绑定说成已执行上游测试。M14/T00 未关闭。

## 验证、失败记录与提交

最终整合检查 **1,124 项 Python 测试 PASS**；Lean、CPython stdlib、Cargo 和父级引擎契约的实际固定输入校验全部通过。文档相对链接及空白检查通过。**1,144 个文件**的验证前后内容、最终 Git blob 和干净工作区一致，最终 tree 为 `6c616d0feea0ba5274236a077908eaa756bda695`。

本批保留并修正的失败包括：最初 Lake 工具拒绝兼容入口绝对路径（改用仓库相对路径）；Cargo builder 环境值的引号匹配错误；Cargo 语义删除负例；CPython 失败路径回读和父子记录归属漏洞；Lean 提案把 578 行文件的范围写到 580。原失败日志保留，修正后重新通过实际输入校验。未放宽源范围、测试断言或准入条件。

本地提交：

- `df3b2bd040945e178ebeca794a667d8506078b11`：Lake 缓存发布契约。
- `af9c202180c34612dcf544f9b69fc55ae6ca24ed`：完整 FFI 示例源码审查。
- `9a6d736252fa4dc6b644ad1e55a9aec8770da946`：FFI 说明与已审范围一致。
- `f874691df744a4cd09b9095cbbde165bb4fcc836`：Cargo 原生依赖语义及拒绝测试。
- `f678087f49c7b22b24ccaa2979efb1f93feaae8b`：CPython stdlib 与 Lean 共享状态契约。

本批未修改内核运行时代码，M08/T00 的已审本地实现范围保持不变。没有新 Rust／QEMU／Pi 5／上游引擎执行成绩；没有 main 合并、推送、Linear 同步或硬件操作。E03、E05/E06 继续暂缓；E07 本批只增加源码审计与测试对应，原生执行仍由后续任务验收。

以下路径相对 `casxi-system`；原始产物保留在实现仓库：

| 记录 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T142744.774490Z/summary.json` | `28c52edcddb3e50c206b78746d459e9c35203c3f74a4af85599165ea82a64b11` |
| 同目录 `preservation.json` | `42960f4f3331a607a54f1ae1bd505adf1bdb81df2bd95921a8bcfec93d3531fd` |
| 同目录 `commit-binding.json` | `f6ff9fbb541f251fabcc0221fb59ed120f65d01ae316a5bb621f3aba515967f3` |
| `artifacts/runtime-cargo-audit/20261013-semantic-binding-review/summary.json` | `c8cbcd31a80b89806aa7f0f742783743080cc883327158b6662f534717e62094` |
| `artifacts/lean-pal-audit/20261013-shared-state-integration-02/summary.json` | `267d1f2a257464170a46ac4296374d0fe9b3583ac6252bee1c1178849d4a0bfe` |
| `artifacts/native-state-proposal-preservation/20261013T142018.881850Z/summary.json` | `a70f04bb0865c00738bd3ed9a54851142611694c479c6bacf3b19456cabc556a` |

## 剩余优先顺序

先完成 M07 的选中传递图、配置、许可和完整接口／测试对应；并行收敛 M14 的 Lean 两组源码缺口、CPython 完整模块／提供库／构建生态审计。保留 M08 已启用实现的关闭结论，任何新并发路径另补对应契约。三个 T00 全部关闭后先复核并合并源码，再按既定顺序恢复一般 CRT／SDK／sysroot、线程／等待／VM、标准库切片和 Pi 5 应用多核验收。

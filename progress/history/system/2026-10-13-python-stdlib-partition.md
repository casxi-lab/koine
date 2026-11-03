# CPython 标准库分层分区

日期：2026-10-13（America/Los_Angeles）。接续[Go bootstrap 工具链选型](2026-10-13-go-bootstrap-selection.md)，按用户同日授权的分层提案，为 M14/T00 中 249 个未映射必需模块与 8 个外来 OS 模块建立分层处置记录。保持[本阶段目标](../../../plans/archive/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **分层规则**：257 行按固定来源 CPython 3.14.8 的机械证据分为五层：FOREIGN_OS_NATIVE 8、NATIVE_EXTENSION 81（含 C 源或头）、PLATFORM_CONDITIONAL 44（纯 Python 含平台标记）、PURE_PYTHON_PLATFORM_CONSUMER 118（纯 Python、在任意缩进处导入平台相关模块）、PURE_VALUE 6（无 C 源、无平台标记、导入全部落在纯值集合内）。平台相关模块列表是最小不动点：全部 40 个已映射行加所有非纯值行，共 291 名，记录并由源模式重算。每层附关闭条件；层只陈述配置与依赖事实，不映射公开语义、不运行测试、不准入原生执行。
- **源绑定规则**：记录的根文件、`Lib/<name>.py` 或 `Lib/<name>/` 全部文件（包内测试目录除外）、Setup 行列出的 .c、`Makefile.pre.in` 的 `MODULE_<NAME>_DEPS`（静态库代表其对象的 .c）以及引号 `#include` 闭包（排除 `Include/internal/` 与 `Python.h` 闭包）。共 1,071 处源绑定、931 个不同文件（378 C/H、507 Python、46 数据；27,328,331 字节）；81 个文件被多行共享（importlib 引导文件、`posixmodule.c` 闭包、`pyexpat.c` 与捆绑 expat、`hashlib.h` 与 HACL* 头、`posixmodule.h`）；10 个公共头因模块直接包含而绑定。手工根文件 28 个，均为规则无法推出的解释器实现文件或 Windows 源。
- **测试绑定规则**：`test_<n>.py`、`test_<n>_*.py`、`test_<n>/` 全部文件（名字带与不带前导下划线）、111 条记录别名、包内测试目录，以及绑定测试导入或点名的 `Lib/test` 辅助模块闭包，减去 8 条带理由的排除。共 1,461 处测试绑定、945 个不同文件（18,300,067 字节）；上游 399 个顶层 `test_*.py` 中 171 个和 36 个套件目录中 8 个不属于任何分区行（语言、内建类型、编译器、C API、regrtest 或已映射行的套件）。7 行无上游测试文件。
- **cluster**：手工指定并在清单与文档中声明：os-posix-files 27、time-entropy 23、process-signal 15、socket-tls-async 23、import-native-extension 52、interpreter-core 109；外来 OS 行无 cluster。
- **父契约绑定**：engine 契约 257 行新增 `partition`（tier／status／cluster），`cpython.stdlib.partition_review` 以精确摘要绑定四个分区文件；`semantic_mapping` 逐行不变（40 已映射／249 UNMAPPED）。子记录只绑定父契约的投影以避免哈希环；父校验器新增 `check_partition_row` 与 `check_stdlib_partition`，校验层形状、与子清单逐行一致及层计数。
- **义务**：`pure-value-closure` SPECIFIED_NOT_RUN；`platform-consumer-closure`、`platform-branch-review`、`native-deep-mapping`（优先五个 OS／资源 cluster）、`untested-modules` AUDIT_OPEN。

## 独立复核与修正

第一版以手工列举源与测试文件，独立只读复核发现：原生行源文件系统性漏绑（67 行 clinic 头、HACL* 哈希实现 49 个文件全部未绑、expat、socket／ssl 头、Makefile 依赖、`_tracemalloc` 等内建模块的解释器实现文件），`_ctypes` 误绑 `_ctypes_test`，`_decimal` 误绑 libmpdec 基准与示例程序，`idlelib` 65 个 idle_test 文件被当作源；多行缺真实上游套件（`datetimetester`、`pickletester`、`_test_multiprocessing`、`urllib2` 系列、`select` 的 epoll／kqueue／poll／devpoll、dbm 各后端、collections 的 deque／defaultdict／ordered_dict、ttk／tcl、htmlparser 等），`code` 与 `_dbm` 绑错套件；`getpass`、`mailbox`、`_locale`、`syslog`、`_remote_debugging` 及五个平台 shim 的 cluster 归属不当；规则文本"top-level import"与实现（任意缩进）不符；平台相关列表在自身分层下不封闭（`struct`→`_struct`、`_pylong`→`decimal`）；校验器只校验已列文件而无完整性规则；文档字节数把共享文件重复计入。

全部对照归档核实后，以上述机械规则取代手工文件清单，校验器源模式对全部绑定与分层完整重算，cluster、规则文本与数字随之修正：PURE_VALUE 由 18 降为 6，CONSUMER 由 106 升至 118；源绑定由 760 处增至 1,071 处，测试绑定由 1,083 处增至 1,461 处（提交 `108517c`）。

第二轮独立只读复核针对规则版本提出 19 项发现并全部按归档核实修正（提交 `45c24535a45f36ca4fcfe8e5047e7d1643625d55`）：`@LIBEXPAT_INTERNAL@`／`@LIBMPDEC_INTERNAL@` 展开缺少 configure.ac 定义的头文件列表（`memory_sanitizer.h` 漏绑）；`_decimal` 的信号 API 源与 Windows 头、`_ctypes` 的 Darwin 闭包分配器属 configure 不为本目标构建的手工根，HACL SIMD 对象被无条件绑定——均移除；`_imp` 补 `importdl.c`／`frozen.c`、`sys` 补 `legacy_tracing.c`／`instrumentation.c` 实现根；测试规则扩展为点分 `test.<包>.<模块>` 导入绑定模块与包 `__init__`、套件以字面量点名的 `Lib/test` 数据目录整目录绑定（`decimaltestdata`、`certdata`、`xmltestdata`、`tokenizedata` 等 14 个）、`test_free_threading/test_<模块>*.py` 自由线程套件及 `sys` 的 `test_monitoring`／`test_perf_profiler`，目录别名必须实际绑定文件；`platform` 改入 import-native-extension、`webbrowser` 改入 process-signal；文档修正 398 个顶层测试文件（原误含非 .py）、C++ 源不计入数据文件、共享源与最大套件并列的表述，并明确手工输入（根、别名、排除、cluster、规则文本）仅受审阅摘要保护。修正后：29 个根、113 条别名；1,073 处源绑定／932 个文件，2,735 处测试绑定／1,263 个文件；分层不变，cluster 为 os-posix-files 27、time-entropy 23、process-signal 16、socket-tls-async 22、import-native-extension 53、interpreter-core 108。复核确认：include 解析无误、分层不动点成立、6 个纯值行无隐含平台依赖、无任何把源绑定表述为执行的语句。

## 修正批验证

修正批 11 条命令、662 项适用工具测试 PASS（分区 20、engine 36、CPython 配置 19、Lean PAL 472、标准库审计 115），分区 `--sources` 归档重算、engine 契约核验与本地链接通过；engine 契约除 `partition`／`partition_review` 外无差异，`semantic_mapping` 逐行不变。1,335 个仓库输入与提交 Git blob 一致，`45c2453` 已推送 `origin/docs/audit-closure`，远端回读一致。收据（相对 casxi-system）：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/python-stdlib-partition-integration/20261014T051204.228503Z/summary.json` | `5cdab662f8094de5755eaae8d4d056587596070a3fc8bb0cb7a873f67c4d1a5b` |
| `artifacts/python-stdlib-partition-integration/20261014T051204.228503Z/commit-binding.json` | `a2538c352f6c280f0f2df9651b02d53a441e5abcc76218260c0e31884e380873` |
| `artifacts/python-stdlib-partition/20261014T051211.255500Z/summary.json`（`--sources`） | `1e27dfafa6c9da300fe1e897ffa12f9856808ce6ab58d2331fb7da0927f3e19d` |
| `artifacts/python-stdlib-partition/20261014T051216.625985Z/summary.json` | `6ed7a8e4504ceb88803adbd2423ac62dd14274c2736ff1e4f56b2e0f232d12b3` |
| `artifacts/engine-target-contract/20261014T051216.713790Z/summary.json` | `cee74b33c42605f05691a403d30804beaa761dea8112621c5417d0a95e7a9ce0` |

## 决策

2026-10-13 用户授权采用分层提案：OS／资源 cluster 保持逐函数深映射，纯值模块按行为 cluster 分组、绑定来源与真实套件并以显式分层状态标注，不逐函数重审成熟上游算法。本批无其他决策。

## 验证与发布

11 条命令、660 项适用工具测试 PASS：分区 18、engine 契约 36、CPython 配置 19、Lean PAL 472、标准库审计 115。分区 `--sources` 实际流式读取固定归档一次：核对 297 名模块头文件，按规则重算全部 2,532 处源／测试绑定及其摘要、导入、平台标记、Setup 行与分层不动点；engine 契约、标准库审计与 CPython 配置核验、`git diff --check` 及改动文档本地链接通过；engine 契约除 257 行 `partition` 与 `partition_review` 外无差异，`semantic_mapping` 与 scope 逐行不变，`docs/python-stdlib-audit.json` 未改动；内核、架构、固件与形式化源码无变化。

1,331 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `108517cce59aacf6da088cae4a2493f1f2549ebb` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并，未解包、未编译、未导入、未运行任何归档成员，没有解释器构建、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/python-stdlib-partition-integration/20261014T043034.698077Z/summary.json` | `3d41985bad4cbd8d74604f5d58a53a4f6070f6e4c0e5c2195c81854d7a6d4379` |
| `artifacts/python-stdlib-partition-integration/20261014T043034.698077Z/commit-binding.json` | `45f14d138c96fe5dfda410b3fd8d3f989bf26fcb36f0b42405e1b991e5f55d48` |
| `artifacts/python-stdlib-partition/20261014T043038.160231Z/summary.json`（`--sources`） | `0e0cf6357231cb179da68ccdc04fb44afea6414c54e504701edf2690ca514fba` |
| `artifacts/python-stdlib-partition/20261014T043043.051874Z/summary.json` | `4f78883f5f59fc3d91b24964064bf76dbfdbcb53a20b3f18ab30cf85241e4bd1` |
| `artifacts/engine-target-contract/20261014T043043.130033Z/summary.json` | `f9fef4e5a6e2f0e56e851ee3c96bd238815dcb0e092dbb6b3609aff31d60e5f6` |

## 剩余依赖与下一步

249 个必需模块的 `semantic_mapping` 仍为 UNMAPPED，分层只给出各层的关闭条件：81 个 NATIVE_EXTENSION 行按既有语义族方法深映射，优先五个 OS／资源 cluster 的原生行；44 个 PLATFORM_CONDITIONAL 行的 556 处平台标记逐项给出 Casxi 处置；118 个消费者行随其导入模块的记录完成并在目标上运行绑定测试后关闭；6 个纯值行随目标上的测试运行关闭；7 个无测试行需具名验收。provider 9 项、packaging 7 项、backend 6 项 AUDIT_OPEN 与 M07/T00 的[剩余逐项处置](2026-10-13-go-bootstrap-selection.md#剩余依赖与下一步)不受本批影响。不重新逐函数审查成熟上游算法，不递归展开未选测试／开发／CI。

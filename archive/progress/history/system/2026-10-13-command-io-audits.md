# System 构建链、Lake 命令与 Python I/O 审计

日期：2026-10-13（America/Los_Angeles）。**M08/T00 当前已启用本地实现 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 本批只补依赖、配置、许可、接口与测试对应，未恢复运行时或多核新功能。三个 T00 全部关闭后先复核并合并源码，再推进其他目标；[既定执行顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查) 不变。前批见 [上游源码契约](2026-10-13-upstream-source-contracts.md)。

## M07/T00：所选 Cargo 外部图

`runtime-cargo-graph.json` 固定 BLAKE3 的六个直接外部依赖、选中递归边，以及来自 libgit2-sys 的共享 `cc/parallel` 入边。十二个源包归档包含该入边见证；143 个清单、源码、许可、测试及解析规则成员逐一绑定。x86 配置为 11 节点／11 边／32 个明确排除；AArch64 为 10 节点／10 边／29 个排除。宿主 build 与目标 feature 命名空间分开，保留 resolver 2、目标条件和已有锁文件身份；本批没有执行 Cargo 解析或上游构建。

许可证字段不替代嵌套来源归属：保留 arrayvec／find-msvc 的 Rust 来源头部，shlex 所选许可路径仍需完整通知材料。明确 cc 并行对 jobserver／libc 的需要、libc 构建脚本及工具环境影响、AArch64 constant_time_eq 的 CPU 能力／DIT 边界。完整 Cargo 入边 feature 联集、提供库实现、生成配置、嵌套许可和其余测试来源仍未闭合。原有 Rust／Go／C++／GNU 与工具链审计不由这一子图替代。

31 项子图与 61 项父审计测试通过；44 个实际消费输入首尾无漂移。新增绑定只关闭具名选中图的来源与接口对应，完整 M07/T00 保持未完成。

## M14/T00：Python 构建链

`python-backend-audit.json` 固定十三个源码分发：build、setuptools、wheel、NumPy、SymPy、兼容的 mpmath、meson-python、Meson、Cython、pyproject-metadata、flit-core、packaging 和 pyproject-hooks。99 个声明的 build/runtime/setup 需求有选中或排除说明；92 个许可／通知路径和 13 个嵌套分发元数据记录仍只是来源库存，不是完整许可结论。

六组已读源码契约对应 56 个上游测试函数，涵盖 hook 子进程环境／错误、元数据 fallback、backend-path、Flit 动态需求、Meson 工具发现和 frontend 配置。保留实际测试断言、装饰器、条件与范围摘要；frontend 完整测试对应仍有具名缺口。固定解释器／平台 marker 不冒充 Casxi 原生配置；未知表达式与新增条件必须重新审查。

构建器、原生编译链、BLAS／LAPACK／FFI、嵌套来源／通知、完整动态 hook、测试 harness 和 Casxi 平台／ABI 的六组审计缺口仍开放。完整 CPython 生态、pip／venv、隔离构建、原生扩展及 NumPy／SymPy 集成样例保持必需；有限包集不代替一般包准入规则或全部生态兼容。

## M14/T00：Lake 命令消费者

十二组消费者覆盖依赖物化、manifest／update／重启、Lean／TOML 配置、build 发布、driver／query、release、server／setup、init／翻译、lint 与 shake。305 个本批源码输入、29 个新增与两个复用测试记录、九项源码限制，以及十二项明确原生回归义务已映射。上游测试的禁用、mock、弱断言和丢弃退出码均保留；没有执行联网、安装、上传或上游命令。

正式审计总计 **732 个源输入、94 个语义组、100 个测试记录、60 项发现或限制**。原有 469／82／71／51 条记录的内容和顺序全部保持。`lake-command-closure` 的有限源码审计项已关闭；`provider-native-configuration` 仍开放，包含原有提供库范围，以及独立 Git／curl、elan／gh、实际编译器／装载器配置和远程测试来源四项明确剩余问题。十二项新原生回归均 NOT_RUN，不能据此关闭完整 Lean 审计。

独立复核修正了 Windows Git URL 变化时仍使用既有 remote、同 HEAD 不 fetch 仅适用于锁定物化路径的措辞；库测试 driver 仅构建的行为没有被记成动态装载或实际执行。176 项校验器测试及固定归档回读通过。

## M14/T00：CPython I/O

完整审查 `io`、`_io`、`_pyio`，包括七个原生 C 编译单元、内部头部、七个生成 wrapper 及完整 Python fallback。新增十七组语义契约覆盖 descriptor 所有权、部分／中断 I/O、buffer 锁与回调、导出视图、Unicode／newline、文本状态和位置 cookie。纯 Python 与 C 的差异、free-threaded／subinterpreter 条件、共享解释器依赖继续明确保留。

四个 I/O 测试文件的 410 个定义对应 959 个实际静态选择器；按显式 `load_tests`、C3 继承和 `None` 覆盖重建，不导入或执行上游代码。总审计达到 **55 个源成员、8 个模块、30 条语义、527 个测试定义／1,103 个选择器**。原五模块各表逐值保留，32 项校验器测试与完整归档／引用回读通过。校验器将已审语义、限制、门和原生义务一起绑定，删除、挪移对应或弱化文字均拒绝。

FileIO 重初始化标志及 buffered raw 回调视图的两条源码观察保持未复现候选，不宣称已经发生运行时缺陷或证明内存安全。`os`／`posix`、codec／locale／thread、解释器和 libc／PAL 的完整依赖仍开放；**281 个必需模块仍未映射**，八个外部 OS 模块维持明确不适用说明。完整标准库审计未关闭。

## 整合验证与提交

父契约精确绑定全部 94 个 Lean 语义组、八个 stdlib 模块、实际语义归属和子文件身份；独立复核确认其他父对象保持。五组实际输入校验（Cargo、Python 构建链、Lean、CPython stdlib、父引擎契约）全部通过，**1,224 项 Python 测试 PASS**，文档链接及空白检查通过。**1,151 个文件**的验证前后内容、最终 Git blob 与工作区一致；tree 为 `c2ea6450e284112258a1edf6f9cde2623cfe2a39`。

本地提交：

- `c34257ad2ba5f1538def59bab16f1697856a952f`：所选 Cargo 依赖图。
- `f8adf2462e9549c2bfb14c6f10eac4f4d2007490`：Python 后端来源和 hook 契约。
- `1c8ed222663a5761d309ba6a8dcdc6fdbefa5765`：Lake 命令与 CPython I/O 契约及父级整合。

独立审查还补充了 Python marker 的精确允许集和未知条件拒绝、I/O 语义弱化负例及完整 wrapper 范围检查。中间提案、源范围检查与保留收据存放在实现库的 work／artifacts，未删除原始结果；这里只引用最终被采用的验证。

本批未修改自 `e9e2dfd` 已审基线起的内核运行时代码，M08/T00 当前已启用实现的关闭结论保持。没有新的 Rust／QEMU／Pi 5／上游引擎执行成绩，也没有 main 合并、推送或 Linear 更新。E03、E05/E06 继续暂缓；E07 只增加源码审计与测试关系。数量用于查漏与提交绑定，不用于推算完成百分比。

以下路径相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T150926.169199Z/summary.json` | `5885c980833b6123e84be52243c36502baa1e6a0747e580aa6574f3d276e3e3c` |
| `artifacts/upstream-audit-integration/20261013T150926.169199Z/commit-binding.json` | `9cd42e4ad8b7e912c1c8969eaa190c1400594acddb92058a24df7f2ca912000f` |
| `artifacts/runtime-cargo-audit/20261013-outbound-graph-01/summary.json` | `59cbd5d4ffb9bff98cc3e67c8299e75c20c52306f23c5d5a7d1be6fe725d7e9a` |
| `artifacts/python-backend-audit/20261013T145404.904297Z/summary.json` | `6e050f6c060b8a2c474183dd48b3e6bcb5b2e0b5e83f8efd76dde5df84956493` |
| `artifacts/lean-pal-command-integration/20261013T150539.636283Z/source/summary.json` | `cc86c7b154e1a8a99bca06f7195d50846433408940a7c25fdcc0ff195877c211` |
| `artifacts/lean-pal-command-integration/20261013T150539.636283Z/preservation.json` | `44e90b14c3dda245781981b76c23fca3f17e78f3f5c56d3216d7974bcb9032a1` |
| `artifacts/python-stdlib-audit/20261013T150721.403977Z/summary.json` | `7c4124205f04ba4215720513fb33a2f1897fd16f94e5a009181d8ab93b5e77d3` |
| `artifacts/python-stdlib-io-integration/20261013T150833.816369Z/preservation-summary.json` | `96569caeff927e67bba757b6c43126c7b7de8c4fbe4af8275690f22a12fab92e` |

## 下一条依赖

继续优先收敛 M07 的完整传递图、选中配置、许可与接口／测试对应，同时补 M14 的剩余模块、提供库与包构建语义；保持 M08 当前范围关闭，新增并发路径须另补审查。三个 T00 全部关闭后，先验证并合并已有源码，再恢复一般 CRT／SDK／sysroot、线程／等待／VM、标准库切片及 Pi 5 应用多核工作。

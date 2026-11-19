# 2026-10-26：system/M20/T03 CPython 标准库分层分区记录改写（T03 第七批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第六批](2026-10-26-m20-t03-rust-unix.md)。
- 工作状态：IN PROGRESS（`python_stdlib_partition` 校验器改写为 Rust 并迁入记录布局；Python 专用的夹具测试迁至 `tests/host/python/`；其余 44 个校验器待后续批次）。
- 验证结果：QUALIFIED（宿主检查 PASS（收据 `artifacts/validation/20261027T065909Z/summary.json`，head `dbe608aa9513dfb1c91b37cb065f485657352d02`，dirty false，10 步退出码 0）；两种模式双跑与 Python 收据 21 个字段逐项一致；封印与无封印校验器状态与批前一致；完整 Python 主机测试 2,958 项仅余 main 既有的 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：`tools/src/records/runtime/python_stdlib_partition.rs`（父投影、Setup 行、Makefile 变量展开、含 Python.h／内部头排除的 include 闭包、包／测试／数据目录／别名／helper 规则、import 与平台 token 证据、层级不动点、结构规则、从归档字节重算与比对；Python 正则经 `fancy-regex` 原样保留，字节模式用 ASCII 字节语义，清单自带模式运行时编译）与同名测试 22 项（含按记录规则生成的惰性合成归档的源码模式）；`docs/records/runtime/python-stdlib-partition/{README.md,manifest.json}`（清单原样迁入，`REVIEWED` 不变）；Python 专用夹具测试迁为 `tests/host/python/test_uncovered_stdlib_fixture.py`；共享测试助手 `tools/tests/support/tar.rs` 支持 ustar prefix；删除 Python 校验器、测试与旧文档；两个 dispositions 记录的 `consumer_inputs` 键、`CONSUMERS` 常量与文档改指；引擎契约的分区审阅输入、分区路径与测试改指；两份文档链接／命令改指；沿绑定链重固定；迁移映射四行。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-stdlib-partition`，从 `main@1357cdd` 派生，提交 `dbe608a`，PR #37 按用户授权在检查通过后由代理合入 `main@ebb0f963540731dca397aa4539209361fbae8640`；casxi-build `docs/system-m20-t03-stdlib-partition`。

## 代理决定（本批）

- 字节正则：Python 版对归档成员字节使用 bytes 模式（`#include`、test helper import、字面目录名三个内置模式及清单的 `import_pattern`／`platform_token_pattern`）；Rust 以 `fancy-regex` 的 `BytesMode::Ascii` 编译，保持 `\w`／`\s`／`\b` 的 ASCII 语义；清单模式在结构校验时按文本模式做语法检查，证据扫描时按字节模式运行。`$(…)`／`@…@` 的 Makefile 展开与 `posixpath.normpath`／`join` 按 Python 规则手写。
- 夹具测试归属：原 Python 测试文件中"未覆盖模块夹具不得原生运行"一项是 Python 专用（导入夹具模块并断言其拒绝执行），迁为 `tests/host/python/test_uncovered_stdlib_fixture.py`，由引擎契约的 `partition_review.inputs` 以摘要绑定（共 7 项：记录四文件、夹具两文件与该测试）；记录自身 `LOCAL` 保持 Python 版的 6 项——验收规则 `local_inputs == LOCAL[4..]` 把验收的本地输入固定为夹具与指南。曾尝试把该测试绑定为第 7 项，真实记录与 7 个测试以 `uncovered module acceptance missing or overstated` 失败，遂回退（清单未改，`REVIEWED` `99129f11…` 不变）。
- 长成员名：合成归档复现记录的全部 2,069 个绑定路径，其中 1 条（tomllib 测试数据）加归档根目录后 108 字节，超过 ustar name 字段；共享助手 `tools/tests/support/tar.rs` 改为按 `tarfile` 方式在斜杠处拆入 prefix 字段（归档读取器已支持 prefix），不再断言失败。
- README 由旧文档改写为七节：Tiers／Clusters／Modules by cluster and tier／Bound files and figures 作为 Results 子节逐字保留，Test exclusions 并入 Rules，Independent review 并入 Verification；Inputs 中父清单以投影摘要绑定。
- 性能：源码模式 4.9 s（Python 4.8 s）。

## 实际操作与证据

### Rust 工具

- `cargo clippy -p casxi-tools --all-targets -D warnings` 无告警；`--test runtime` 150 项（新增 python_stdlib_partition 22）通过；`--lib` 43 项通过。
- `cargo xtask record runtime/python-stdlib-partition [--sources]` 两次运行均得到与 Python 相同的状态。

### 双跑比对

| 记录 | 模式 | Rust 收据 | Python 收据（删除前同一树） | 结果 |
| --- | --- | --- | --- | --- |
| python-stdlib-partition | 分区 | `artifacts/python-stdlib-partition/20261027T065616.947679Z` | `…/20261027T062802.434975Z` | `PARTITION_INPUTS_VERIFIED`，21 个字段逐值一致（modules 241、tiers 8／76／41／116／0、6 个 cluster 共 233 个模块、untested 6、semantic_mapping UNCHANGED_FROM_PARENT、native／upstream NOT_RUN、uncovered_acceptance SPECIFIED_NOT_RUN、readback MATCH）；inputs py 8／rust 9，共有 4 项中目录锁与夹具两文件相同，引擎契约摘要不同（本批改写其分区审阅输入） |
| python-stdlib-partition | `--sources` | `…/20261027T065617.054589Z`（4.9 s） | `…/20261027T062802.521692Z`（4.8 s） | `SOURCE_INPUTS_VERIFIED`，21 个字段一致（241 个模块的绑定文件与分类从归档重算后与记录相等）；inputs py 9／rust 10，共有 5 项中含 cpython 归档摘要的 4 项相同，引擎契约摘要不同（同上） |

inputs 的差异为 Python 侧清单／旧文档／脚本／测试四条对应 Rust 侧 manifest／README／校验器／测试四条，Rust 多绑定共享模块一条。

### 级联重固定

- 路径字串改指（4 个旧路径 → 新路径）：`scripts/engine_target_contract.py` 的 `PARTITION_REVIEW_INPUTS`（7 项）与 `partition_path`、`docs/engine-target-contract.json` 的 `partition_review.inputs`（重写为 7 键）、`tests/test_engine_target_contract.py` 2 处、`docs/engine-target-contract.md` 链接、`docs/python-value-audit.md` 命令（改为 `cargo xtask record … --sources`）、`scripts/glibc_linux_layer_dispositions.py` 的 `CONSUMERS` 与 `docs/glibc-linux-layer-dispositions.{json,md}`、stub 清单 `consumer_inputs` 键、`glibc_stub_dispositions.rs` 的 `CONSUMERS` 与 stub README。
- 重封印（叶→根）：`glibc_linux_layer_dispositions.py`（`c3d31888…`→`f205f8cc…`）、`glibc_stub_dispositions.rs`（`65f56cf0…`→`b66db66a…`）；刷新 `engine-target-contract.json`（分区审阅输入、`python-value-audit.md` 摘要）与 hub `local_inputs` 7 行（stub 清单／README／校验器、linux-layer 清单／文档／脚本、`python-value-audit.md`）；stdlib 审计仅按名引用两份文档，无需刷新，运行 PASS；投影摘要未动。
- 批后扫描：封印校验器状态与批前（L17）一致，被删脚本从列表消失；无封印集合全部 PASS、与批前一致；过期绑定扫描 153 行与 L17 基线集合一致（仅 hub／引擎契约的当前摘要随本批变化）；grep 确认无指向已删路径的字串（仅剩 README 与校验器文件头的历史散文）。

### 文档与迁移映射

README（Purpose／Inputs／Rules／Results／Obligations／Verification／Boundaries）；`cargo xtask docs index` 重生成记录索引；迁移映射 824 行：86 moved（新增 2）、85 rewritten（新增 2）、653 pending；`cargo xtask docs check` PASS（43 份功能文档、13 份记录）；`git diff --check` 通过。

### 验证

- `cargo xtask check --skip-python` PASS：收据 `artifacts/validation/20261027T065909Z/summary.json`，head `dbe608aa9513dfb1c91b37cb065f485657352d02`，dirty false，format／clippy-host／clippy-xtask／clippy-tools／test-host／test-tools／test-xtask／user-images／clippy-target／docs 十步退出码 0（2026-10-27T06:59:09Z–06:59:27Z）。
- 受影响的 Python 测试模块（hub、libc ABI、rust 配置、ctypes 四记录、stdlib 审计、value 审计、linux-layer dispositions、provider 审计、engine 契约）与新宿主夹具测试 `unittest discover` 通过（13 个模块 354 项全部 OK，日志 `work/scratch/l18-pytests.log`）；完整 Python 主机测试（`unittest discover`）：2,958 项（较前批少 22 项＝删除的 Python 测试文件 23 项减新增宿主测试 1 项），仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一项错误（errors=1，rc=1），日志 `work/scratch/l18-unittest.log`。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T03 余项：其余 44 个校验器按"无归档→gz→xz／bz2→pyscan"顺序改写，下一簇为 `glibc_native_configuration`（＋`glibc_platform_data`，会改动 `cpython_provider_audit.py` 的 `PLATFORM_DATA_FILES`），再 `engine_target_contract`、`cpython_native_configuration`＋`python_native_tags`；libffi 四个记录与 python_installation／pipeline 等被夹具驱动导入，待 T04 处理驱动后再删 Python；`runtime_*` 系列需 toml、`python_*` 系列需 ruff_python_parser，首次使用时入库；后续正则沿用 `fancy-regex`。
- 回退：本批为一个提交；回退恢复 Python 校验器、旧文档路径、两个 dispositions 记录的 consumer 键与封印、引擎契约与 hub 的旧摘要及共享 tar 助手。

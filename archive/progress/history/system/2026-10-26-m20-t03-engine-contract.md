# 2026-10-26：system/M20/T03 引擎目标契约记录改写（T03 第九批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第八批](2026-10-26-m20-t03-glibc-native.md)。
- 工作状态：IN PROGRESS（`engine_target_contract` 校验器改写为 Rust 并迁入记录布局，常量表机械生成为独立模块；归档模块新增内存 zip 读取器；其余 42 个校验器待后续批次）。
- 验证结果：QUALIFIED（宿主检查 PASS（收据 `artifacts/validation/20261027T115343Z/summary.json`，head `8d353467822ae85729024381ef8a3b692deb2be5`，dirty false，10 步退出码 0）；单模式双跑与 Python 收据 14 个字段逐项一致；封印与无封印校验器状态与批前一致；完整 Python 主机测试 2,900 项仅余 main 既有的 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：`tools/src/records/runtime/engine_target_contract.rs`（契约校验：能力／角色集合、CPython 选择与配置矩阵与配置审阅、297 项 stdlib 清单及其映射记录与分层分区、provider、打包、捆绑 pip 与 backend 审阅、MicroPython 与 Lean 选择、PAL 家族关联、依赖图、源码成员、PAL 义务、测试条目与审计缺口；审阅输入绑定；四个子记录；源码锁与依赖根；九个归档流式读取与 CPython 名称头／`Lib/` 清单／捆绑 wheel；继承的测试映射）与 `engine_target_contract_tables.rs`（由 Python 模块常量一次性机械生成的 1,341 行常量表，经 `modules` 字段列出）及测试 38 项；`tools/src/archive.rs` 新增 `zip_members`（存储／deflate 成员，经已入库的 `miniz_oxide`）；`tools/tests/support/zip.rs`；`docs/records/runtime/engine-target-contract/{README.md,manifest.json}`（清单原样迁入，本记录无审阅摘要）；删除 Python 校验器、测试与旧文档；分区记录、cpython 原生配置记录、stdlib 审计测试、九份文档链接、根 README 改指；沿绑定链重固定；迁移映射四行。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-engine-contract`，从 `main@e0415f6` 派生，提交 `8d35346`，PR #39 按用户授权在检查通过后由代理合入 `main@1faab01b9fb6939ff0b0cfc2e1f0f04e16cc73d6`；casxi-build `docs/system-m20-t03-engine-contract`。

## 代理决定（本批）

- 常量表：Python 版约 1,100 行模块级常量（审阅输入集合、56 个模块的语义记录关联、11 个 PAL 家族关联、backend 版本、本地映射数字）不手抄，而以 `work/scratch/l20-tables.py` 一次性生成为 `engine_target_contract_tables.rs`（集合排序、字典按键排序，与 Python 模块的比对是机械的），作为校验器的第二个模块经上一批新增的 `modules` 字段列出并按摘要绑定为本地输入。
- zip 读取：捆绑 pip wheel 需读成员名与字节；无 zip 依赖，故在 `archive.rs` 实现 `zip_members`（尾部中央目录、本地头、存储与 deflate 两种方法，经已入库的 `miniz_oxide` 解压，不支持 zip64／加密），保留重复名以便调用方拒绝；测试支持树新增 `zip.rs` 写入存储与 deflate 两种归档。
- 归档流式读取：Python 版读取九个归档全部常规成员的字节；Rust 版用 `TarSink` 只保留被选成员、名称头与 wheel 的字节，其余成员只记录名与类型（符号／硬链接按类别传给 `check_member`）。纯 Rust 的 xz／gzip 解压使单次运行 25 s（Python 3.3 s；无 profile 改动）。
- 子记录读取：Python 测试用 mock 模拟"绑定后子记录被改"；Rust 把 `bound_child`（读取并比对已绑定摘要）设为公开函数并用预置快照直接测试，`verify` 的其余步骤按原顺序执行。收据保留 Python 版的 `snapshots` 键名以便逐字段比对。
- 投影摘要：cpython 原生配置记录以 `{path, selector, sha256}` 行按选择器投影绑定本清单，分区记录以 `parent_projection` 绑定；清单改名后两者的路径改写、摘要不动，并把本清单加入级联的 `PROJECTED` 排除集，避免通用 refresh 把投影摘要误刷为文件摘要。
- 第三方封印：分区记录（Rust `REVIEWED`）与 cpython 原生配置记录（Python `REVIEWED`）因父路径改名重封印；两个 dispositions 记录因分区清单摘要变化重封印；均为本批自己的改动，逐项披露。
- README：旧文档十一个分析节逐字保留为 Results 子节；Validation and remaining audit work 拆为 Rules／Verification／Obligations；Inputs 与 Boundaries 新写；链接按新位置重定位并逐一核验。

## 实际操作与证据

### Rust 工具

- `cargo clippy -p casxi-tools --all-targets -D warnings` 无告警；`--test runtime` 209 项（新增 engine_target_contract 38）通过；`--lib` 43 项通过。
- `cargo xtask record runtime/engine-target-contract` 两次运行均得到与 Python 相同的状态。

### 双跑比对

| 记录 | 模式 | Rust 收据 | Python 收据（删除前同一树） | 结果 |
| --- | --- | --- | --- | --- |
| engine-target-contract | 单模式 | `artifacts/engine-target-contract/20261027T112909.571857Z`（18.8 s，首次无竞争 25 s） | `…/20261027T110605.023805Z`（3.3 s） | `CONTRACT_INPUTS_VERIFIED`，14 个字段逐值一致（source_inputs 109、capability_rows 15、dependency_nodes 26、lean_pal_rows 11、lean_family_links 150、stdlib_names 297、stdlib_partitioned 241、pip_vendors 18、audit_gaps 15 行、审计与执行字段）；snapshots py 193／rust 195，共有 189 项中 177 项相同，12 项为本批改动的文件（cpython 原生配置清单／文档／脚本／测试、分区清单／README／校验器、stdlib 审计文档与测试、lean／backend／packaging 三份文档） |

snapshots 的差异为 Python 侧清单／脚本／两个助手模块四条对应 Rust 侧 manifest／README／校验器／常量表／测试五条，Rust 多绑定共享模块一条。

### 级联重固定

- 路径字串改指（旧清单路径 → 新路径）：分区记录的 `PARENT`、`parent_projection.path`、README 链接与文字；cpython 原生配置记录两行选择器投影的 `path`、脚本的本地输入键、测试四处；`tests/test_python_stdlib_audit.py`；`engine-platform-audit.md`、`runtime-dependencies.md`、`lean-pal-audit.md`、`runtime-build-tool-audit.md`、`python-backend-audit.md`、`cpython-native-configuration.md`、`python-packaging-audit.md`、`cpython-provider-audit.md`、`engine-libraries.md` 九份文档链接、`python-stdlib-audit.md` 文件提及与根 README 链接。`lean-pal-audit.json` 两条 `lock` 字串、`cpython-native-configuration.json` 的 `authority` 与 `cpython-provider-audit.json` 的 `scope` 散文保留。
- 重封印（叶→根）：`python_stdlib_partition.rs`（`99129f11…`→`72261466…`）、`cpython_native_configuration.py`（`ba9ed235…`→`aa8d21cf…`）、`glibc_linux_layer_dispositions.py`（`a04d4523…`→`e6078084…`）、`glibc_stub_dispositions.rs`（`7a47384c…`→`1699fee1…`）；刷新引擎契约清单审阅输入 12 行（分区三文件、cpython 原生配置四文件、stdlib／packaging／backend／lean 四份文档、stdlib 审计测试）、两份 dispositions 的分区清单 `consumer_inputs`、hub `local_inputs` 7 行；投影摘要未动。
- 批后扫描：封印校验器状态与批前（L19）一致，被删脚本从两份列表消失；无封印集合全部 PASS、与批前一致；过期绑定扫描 153 行与 L19 基线集合一致（cpython 原生配置记录两行选择器投影改为新路径）；grep 确认无指向已删路径的字串（仅剩三处散文与两个模块文件头的历史说明）。

### 文档与迁移映射

README（Purpose／Inputs／Rules／Results／Obligations／Verification／Boundaries）；`cargo xtask docs index` 重生成记录索引；迁移映射 824 行：90 moved（新增 2）、90 rewritten（新增 2）、644 pending；`cargo xtask docs check` PASS（43 份功能文档、15 份记录）；`git diff --check` 通过。

### 验证

- `cargo xtask check --skip-python` PASS：收据 `artifacts/validation/20261027T115343Z/summary.json`，head `8d353467822ae85729024381ef8a3b692deb2be5`，dirty false，format／clippy-host／clippy-xtask／clippy-tools／test-host／test-tools／test-xtask／user-images／clippy-target／docs 十步退出码 0（2026-10-27T11:53:43Z–11:54:04Z）。
- 受影响的 Python 测试模块（hub、libc ABI、rust 配置、ctypes 四记录、stdlib 审计、value 审计、linux-layer dispositions、provider 审计、cpython 原生配置）与宿主夹具测试 `unittest discover` 通过（13 个模块 336 项全部 OK，日志 `work/scratch/l20-pytests.log`）；完整 Python 主机测试（`unittest discover`）：2,900 项（较前批少 37 项＝删除的 Python 测试文件 37 项），仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一项错误（errors=1，rc=1），日志 `work/scratch/l20-unittest.log`。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T03 余项：其余 42 个校验器按"无归档→gz→xz／bz2→pyscan"顺序改写，下一簇为 `cpython_native_configuration`＋`python_native_tags`；libffi 四个记录与 python_installation／pipeline 等被夹具驱动导入，待 T04 处理驱动后再删 Python；`runtime_*` 系列需 toml、`python_*` 系列需 ruff_python_parser，首次使用时入库；后续正则沿用 `fancy-regex`。
- 回退：本批为一个提交；回退恢复 Python 校验器、旧文档路径、分区与 cpython 原生配置记录的父路径与封印、两个 dispositions 的分区摘要与封印、引擎契约与 hub 的旧摘要、归档模块的 zip 读取器。

# 2026-10-26：system/M20/T03 GNU libc 原生配置记录改写（T03 第八批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第七批](2026-10-26-m20-t03-stdlib-partition.md)。
- 工作状态：IN PROGRESS（`glibc_native_configuration` 校验器及其 `glibc_platform_data` 助手改写为 Rust 并迁入记录布局；记录 frontmatter 新增可选 `modules` 键；其余 43 个校验器待后续批次）。
- 验证结果：QUALIFIED（宿主检查 PASS（收据 `artifacts/validation/20261027T110005Z/summary.json`，head `c6355897484ca8e40b65cc9c3ae760e06dcae9f8`，dirty false，10 步退出码 0）；两种模式双跑与 Python 收据 38 个字段逐项一致；封印与无封印校验器状态与批前一致；完整 Python 主机测试 2,937 项仅余 main 既有的 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：`tools/src/records/runtime/glibc_native_configuration.rs`（父投影、审阅过的选择与源码身份、锚点、测试套件、盘点、原生 profile（ABI note／ELF 身份／符号底线／loader／soname／provider／cache／编译器／16 个 configure 选项／9 个验收组）、Autoconf 声明与关系检查、带 needle／members／regex 盘点的归档读取、pin 与支持契约绑定）与 `tools/src/records/runtime/glibc_platform_data.rs`（平台数据选择与值类型、IANA pin、无根成员与锚点；作为第 5 个本地输入绑定）及测试 21 项（含按记录锚点／选择器／盘点生成的惰性合成归档与无根平台归档）；`tools/src/archive.rs` 公开 `stream`／`is_regular` 并新增无根 tar 读取器 `read_flat_members`；`tools/src/records/mod.rs` 新增 `python_equal`；`docs/records/runtime/glibc-native-configuration/{README.md,manifest.json}`（清单原样迁入，`REVIEWED` 不变）；`xtask docs check` 为记录新增可选 `modules` 字段并写入约定文档；删除两个 Python 校验器、测试与旧文档；hub、provider 审计、libc ABI、stdlib 审计、两个 dispositions 记录与六份文档改指；沿绑定链重固定；迁移映射五行。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-glibc-native`，从 `main@ebb0f96` 派生，提交 `c635589`，PR #38 按用户授权在检查通过后由代理合入 `main@e0415f654f1340e7d41357a4be24e04e3bdc5cca`；casxi-build `docs/system-m20-t03-glibc-native`。

## 代理决定（本批）

- 模块划分：Python 版把平台数据检查放在独立助手 `glibc_platform_data.py` 并作为第 5 个本地输入绑定（含"loaded platform-data verifier changed"检查）；Rust 版保持同样划分（`glibc_platform_data.rs` 为独立模块、`LOCAL` 5 项、两处已加载代码摘要检查）。`cargo xtask docs check` 要求 `tools/src/records` 下每个 `.rs` 被某文档列出，第二个模块无处可列——没有把它并入校验器或塞进 `tests`，而是为记录 frontmatter 新增可选 `modules` 字段（须位于 `tools/src/records/<area>/` 且存在，计入测试列出规则），同步写入 `docs/conventions/documentation.md`。
- Python 相等语义：`validate_native_profile`／平台数据 `validate`／pin 绑定大量使用字典 `!=`（`True == 1`、`1 == 1.0`），新增共享助手 `python_equal`（布尔按 0／1、数值按值、列表逐项、对象按键集），保证错误消息顺序与 Python 一致（例如 `in_place_live_updates=0` 先过相等再触发类型检查）。
- 无根归档：IANA tzdata／tzcode 归档成员名无根目录，现有 `read_members` 要求单一根目录；在 `archive.rs` 新增 `read_flat_members`（规范名、重复、非常规、超长、不完整、缺失五类拒绝，消息带 label），并公开 `stream`／`is_regular`，使校验器直接驱动 `TarSink` 完成 needle（按路径模式读取全部 `.c` 成员、计数、捕获名）与 members（按前缀计数常规文件）盘点。
- 第三方审阅封印：stdlib 审计清单四处 `local_contracts` 名单含旧文档路径，改名后落在其 `LOCALE／MMAP／SELECT／TIME_REVIEW_SHA256` 审阅投影内；级联新增步骤 6r，仅当漂移常量所属节确实含本批改名值时改写（四个均符合，否则中止），按 L17 对 `rust_libc_abi.py`／`rust_native_configuration.py` 的先例披露。
- 投影摘要再识别：两个 dispositions 记录以 `parent_projection {path, sha256}` 指向本记录清单，清单改名后其路径进入 changed 集合，通用 refresh 会把投影摘要误刷为文件摘要——步骤 7／7s 的允许集排除新清单路径（`PROJECTED` 集合），投影摘要 `d83b8a46…`／`725578e6…` 未动。
- 级联顺序教训：6r（stdlib 审计脚本重封印）须先于 2c／11／12——ctypes 三个子记录与 provider 审计以摘要绑定该脚本；ctypes calls 记录以标量 `helper_sha256` 绑定，通用 refresh 识别不到，2c 显式更新；首轮按旧顺序执行后出现"loaded source index helper differs"，调整顺序并补齐后全部幂等通过。
- README：旧文档十二个分析节（Target recognition 至 Native stack and TLS sizing）逐字保留为 Results 子节（保留 provider 审计链接的 `#compiled-in-paths-and-data` 锚点），Remaining audit inputs 并入 Obligations，Inputs／Rules／Boundaries 新写；链接按新位置重定位并逐一核验。
- 性能：源码模式 4.2 s（Python 0.94 s；needle 盘点以 `fancy-regex` 对全部 `.c` 成员匹配）。

## 实际操作与证据

### Rust 工具

- `cargo clippy -p casxi-tools --all-targets -D warnings` 与 `-p xtask` 无告警；`--test runtime` 171 项（新增 glibc_native_configuration 21）通过；`--lib` 43 项通过；`cargo test -p xtask` 9 项通过。
- `cargo xtask record runtime/glibc-native-configuration [--sources]` 两次运行均得到与 Python 相同的状态；`cargo xtask docs find tools/src/records/runtime/glibc_platform_data.rs` 列出本记录。

### 双跑比对

| 记录 | 模式 | Rust 收据 | Python 收据（删除前同一树） | 结果 |
| --- | --- | --- | --- | --- |
| glibc-native-configuration | 契约 | `artifacts/glibc-native-configuration/20261027T104846.412612Z` | `…/20261027T070838.647053Z` | `CONTRACT_INPUTS_VERIFIED`，38 个字段逐值一致（source_members 155、anchors 218、selections 17／port_changes 15、16 个盘点、suites 4、configuration_decisions 16、native_acceptance_groups 9、platform_data_members 40、platform_data_acceptance_groups 12、audit_open 空、readback MATCH）；inputs py 10／rust 11，共有 5 项中目录锁、引擎库源目录与两个支持契约相同，hub 摘要不同（本批改写其输入行） |
| glibc-native-configuration | `--sources` | `artifacts/glibc-native-configuration/20261027T104846.614808Z`（4.2 s） | `…/20261027T070928.732186Z`（0.94 s） | `SOURCE_INPUTS_VERIFIED`，38 个字段一致（155 个成员、218 个锚点、4 个套件选择器、16 个盘点、Autoconf 声明与关系、40 个平台成员与 8 个平台锚点从三个归档重新度量后与记录相等）；inputs py 13／rust 14，共有 8 项中含三个归档摘要的 7 项相同，hub 摘要不同（同上） |

inputs 的差异为 Python 侧清单／旧文档／脚本／助手／测试五条对应 Rust 侧 manifest／README／校验器／平台模块／测试五条，Rust 多绑定共享模块一条。

### 级联重固定

- 路径字串改指（5 个旧路径 → 新路径）：hub 脚本 `GLIBC_CONFIGURATION_INPUTS`、hub JSON 5 行本地输入、`glibc_configuration_review.inputs` 5 项与提示语；provider 审计脚本 `PLATFORM_DATA_FILES` 与清单路径、`cpython-provider-audit.json` 的 `platform_data_contract.local_inputs` 5 键与提示语、其测试 2 处；`rust-libc-abi.json` 的 `parent_boundaries` owner；`python-stdlib-audit.json` 四处 `local_contracts`；`glibc_linux_layer_dispositions.py` 的 `PARENT` 与其清单 `parent_projection.path`、`glibc_stub_dispositions.rs` 的 `PARENT` 与 stub 清单 `parent_projection.path`；文档链接 `runtime-target-contract.md`、`cpython-provider-audit.md`（含锚点）、`glibc-linux-layer-dispositions.md`（2 处）、`python-stdlib-audit.md`、stub／ioctl／stack 三份 README。hub、provider 审计与引擎契约清单中的散文提及保留。
- 重封印（叶→根）：`rust_libc_abi.py`（`c5ba6d39…`→`4caa8b8b…`）、`python_stdlib_audit.py` 四常量（`LOCALE 7f506776…→6c1b579e…`、`MMAP f4aff83b…→65d0e314…`、`SELECT dd53a64e…→08184836…`、`TIME 94749c69…→92c29dc6…`）、`ctypes_native_module.py` 语义摘要（`07216c39…`→`a4f85d99…`，loader 投影 `3c2f8860…`→`a92c821b…`）、`glibc_linux_layer_dispositions.py`（`f205f8cc…`→`a04d4523…`）、`glibc_stub_dispositions.rs`（`b66db66a…`→`7a47384c…`）、`rust_native_configuration.py`（`87eea49a…`→`df3a22d3…`）；刷新 ctypes types／storage／calls 三记录对 stdlib 审计脚本的 helper 摘要、provider 审计 12 行、stdlib 审计 2 行、两份 dispositions 的 `consumer_inputs`、`rust-native-configuration.json` 支持契约 2 行（含 bytes）、`engine-target-contract.json` 3 行、hub `local_inputs` 20 行；投影摘要未动。
- 批后扫描：封印校验器状态与批前（L18）一致，被删脚本从列表消失；无封印集合全部 PASS、与批前一致；过期绑定扫描 153 行与 L18 基线集合一致；grep 确认无指向已删路径的字串（仅剩散文与两个模块文件头的历史说明）。

### 文档与迁移映射

README（Purpose／Inputs／Rules／Results／Obligations／Verification／Boundaries）；`cargo xtask docs index` 重生成记录索引；迁移映射 824 行：88 moved（新增 2）、88 rewritten（新增 3）、648 pending；`cargo xtask docs check` PASS（43 份功能文档、14 份记录）；`git diff --check` 通过。

### 验证

- `cargo xtask check --skip-python` PASS：收据 `artifacts/validation/20261027T110005Z/summary.json`，head `c6355897484ca8e40b65cc9c3ae760e06dcae9f8`，dirty false，format／clippy-host／clippy-xtask／clippy-tools／test-host／test-tools／test-xtask／user-images／clippy-target／docs 十步退出码 0（2026-10-27T11:00:05Z–11:00:39Z）。
- 受影响的 Python 测试模块（hub、libc ABI、rust 配置、ctypes 四记录、stdlib 审计、value 审计、linux-layer dispositions、provider 审计、engine 契约）与宿主夹具测试 `unittest discover` 通过（13 个模块 354 项全部 OK，日志 `work/scratch/l19-pytests.log`）；完整 Python 主机测试（`unittest discover`）：2,937 项（较前批少 21 项＝删除的 Python 测试文件 21 项），仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一项错误（errors=1，rc=1），日志 `work/scratch/l19-unittest.log`。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T03 余项：其余 43 个校验器按"无归档→gz→xz／bz2→pyscan"顺序改写，下一簇为 `engine_target_contract`，再 `cpython_native_configuration`＋`python_native_tags`；libffi 四个记录与 python_installation／pipeline 等被夹具驱动导入，待 T04 处理驱动后再删 Python；`runtime_*` 系列需 toml、`python_*` 系列需 ruff_python_parser，首次使用时入库；后续正则沿用 `fancy-regex`。
- 回退：本批为一个提交；回退恢复两个 Python 校验器、旧文档路径、两个 dispositions 记录的父路径与封印、stdlib 审计四常量、libc ABI／ctypes／rust 配置封印、provider 审计与 hub 的旧摘要、归档模块接口与 docs 检查的 `modules` 字段。

# 2026-10-26：system/M20/T03 ioctl／stack／scheduler 三份契约校验器改写（T03 第二批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第一批](2026-10-26-m20-t03-archive.md)。
- 工作状态：IN PROGRESS（`glibc_ioctl_abi`／`glibc_stack_abi`／`glibc_scheduler_abi` 三个校验器改写为 Rust 并迁入记录布局；校验器公共助手抽入共享模块；其余 52 个校验器待后续批次）。
- 验证结果：QUALIFIED（宿主检查 PASS（收据 `artifacts/validation/20261026T223956Z/summary.json`，head `c478bcc`，dirty false，10 步退出码 0）；三个校验器两种模式与 Python 收据逐字段一致；全部封印与无封印校验器状态与批前一致；完整 Python 主机测试 3,070 项仅余 main 既有的 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：`tools/src/records/mod.rs` 新增清单助手（text／integer／truthy／entries／array／keys／all_truthy／evidence／subset／present／normalize／is_hex_digest／verify_member_digests／check_pins／pinned_members／failure_report／sources_flag）与 4 个单元测试，errno 校验器改用共享助手；`tools/src/records/runtime/{glibc_ioctl_abi,glibc_stack_abi,glibc_scheduler_abi}.rs` 与 `tools/tests/runtime/` 同名测试（8＋7＋7）；`docs/records/runtime/{glibc-ioctl-abi,glibc-stack-abi,glibc-scheduler-contract}/{README.md,manifest.json}`（清单 `git mv`，内容不变）；删除三个 Python 校验器、三个测试与三份旧文档；三份夹具驱动 `tests/runtime/glibc-{ioctl,stack,scheduler}/qualify.py` 改接共享 base 模块与 Rust 收据；十份文档链接改指；绑定者沿链重固定；迁移映射十二行。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-glibc-contracts`，从 `main@8dcdb4b` 派生，提交 `c478bcc`，PR #31 按用户授权在检查通过后由代理合入 `main@672af2a2e005ca16d30efd626ec97015aafbd32d`；casxi-build `docs/system-m20-t03-glibc-contracts`。

## 代理决定（本批）

- 三个校验器同批改写：它们共享同一套清单检查形态（边界字段、`REVIEWED` 整体摘要、源 pin 对照目录、`--sources` 流式读取三个归档并核对成员摘要），差异只在各自的规则表；把共有部分抽入 `tools/src/records/mod.rs`，每个校验器只保留自己的规则与报告字段。errno 校验器的私有同名助手删除、改用共享版（其源码摘要因此变化，hub 对应行刷新）。
- stack 的精确源码编辑按 Python `bytes.count` 的非重叠计数实现（避免自重叠文本被多计）；scheduler 原 Python 测试中"读取途中注入漂移"的用例依赖 mock，Rust 无等价物，改为符号链接输入拒绝用例，并在共享模块单元测试中直接覆盖重复快照与回读规则，README 的 Verification 节如实说明。
- 旧文档正文迁入 README 的 Results 节（ioctl 四个子节、stack 三个子节、scheduler 十七个子节原文保留），`glibc-stub-dispositions.md` 的锚点链接 `#required-source-routes` 因子节标题保留而继续有效；三份 README 互相 `related`。
- 级联重固定沿用第一批方法并补上两个工具：`work/scratch/stale-bindings.py`（扫描 `docs/*.json` 中与磁盘不符的 `{path, sha256}` 绑定）与 `work/scratch/run-unsealed.sh`（无 `REVIEWED` 的校验器集合）；级联脚本 `work/scratch/l13-cascade.py` 只刷新本批改动文件的绑定并按各校验器的失败消息重封印。脚本首轮误把 `docs/rust-native-configuration.json` 的 `parent_projection.sha256`（父契约投影摘要）当文件摘要刷新，校验器立刻以 `required parent runtime configuration changed` 拒绝；已从 HEAD 恢复该值、重封印，并让两个工具跳过 `parent_projection`（与第一批 cascade.py 的教训一致）。
- 发现并修正的依赖顺序：`libffi_native_api` 校验 closures 清单的 `REVIEWED`，须先重封印 closures 再封印 api。
- 未动的既有项：`docs/cpython-native-configuration.json` 中对 hub／engine 契约的历史摘要列表（非活跃、批前已过期）；`lean_pal_audit.py` 需 `--output`，未纳入无封印集合（其测试在完整 unittest 内）。

## 实际操作与证据

### Rust 工具

- `cargo clippy -p casxi-tools --all-targets -D warnings` 无告警；`cargo test -p casxi-tools`：单元 40（新增 records 4）、`kernel` 106、`services` 46、`platform` 9、`runtime` 40（新增 ioctl 8、stack 7、scheduler 7）全部通过。
- `cargo xtask record runtime/{glibc-ioctl-abi,glibc-stack-abi,glibc-scheduler-contract} [--sources]` 六次运行均得到与 Python 相同的状态。

### 双跑比对

| 记录 | 模式 | Rust 收据 | Python 收据（删除前同一树） | 结果 |
| --- | --- | --- | --- | --- |
| ioctl | 契约 | `artifacts/glibc-ioctl-abi/20261026T222516.669949Z` | `…/20261026T221135.265485Z` | `IOCTL_CONTRACT_VERIFIED`，requests 41／constants 61／source_members 59／assessment／两个 NOT_RUN 逐值一致；inputs 各 9 项，3 项相同，差异为改写文件与改接的夹具驱动 |
| ioctl | `--sources` | `…/20261026T222516.772648Z` | `…/20261026T221135.347522Z` | `SOURCE_INPUTS_VERIFIED`，其余字段一致；inputs 各 12 项（含三个归档），6 项相同 |
| stack | 契约 | `artifacts/glibc-stack-abi/20261026T222604.301839Z` | `…/20261026T221139.964002Z` | `STACK_CONTRACT_VERIFIED`，source_members 44 等逐值一致；inputs 各 8 项，2 项相同 |
| stack | `--sources` | `…/20261026T222604.370086Z` | `…/20261026T221140.039852Z` | `SOURCE_INPUTS_VERIFIED`；inputs 各 11 项，5 项相同 |
| scheduler | 契约 | `artifacts/glibc-scheduler-contract/20261026T222653.893897Z` | `…/20261026T221144.427743Z` | `CONTRACT_INPUTS_VERIFIED`，acceptance_groups 11／source_members 64 等逐值一致；inputs 各 7 项，1 项相同 |
| scheduler | `--sources` | `…/20261026T222653.974633Z` | `…/20261026T221144.497954Z` | `SOURCE_INPUTS_VERIFIED`；inputs 各 9 项，3 项相同 |

inputs 的差异在六次比对中完全相同：Python 侧的清单／旧文档／Python 校验器／Python 测试／base 模块五条对应 Rust 侧的 manifest／README／Rust 校验器／Rust 测试／共享模块五条，另有改接的 `qualify.py` 摘要不同；归档与目录锁摘要相同。

### 级联重固定

- 路径字串改指（12 个旧路径 → 新路径，脚本 8 份、测试 4 份、JSON 10 份、文档链接 10 份）；随后按失败消息：`rust-libc-abi.json` 刷新 generic-header-review 绑定（sha256＋bytes）；重封印 `glibc_generic_headers`、`libffi_native_closures`、`libffi_native_api`、`rust_libc_abi`；`ctypes-native-{types,storage}.json` 的 `helper_sha256`；`cpython-provider-audit.json` 12 项 `local_inputs`；`ctypes-native-module.json` loader 投影与 `ctypes_native_module.py` 的 `SEMANTIC_SHA256`；`python-stdlib-audit.json` 2 项；两份 dispositions 的 `consumer_inputs` 与 `REVIEWED`；`rust-native-configuration.json` 4 项 `support_contracts`（sha256＋bytes）与 `REVIEWED`；`engine-target-contract.json` 7 项；hub `local_inputs` 42 行。
- 批后扫描：封印校验器 38 个状态与批前一致（仅三个被删脚本从列表消失）；无封印集合全部 PASS；过期绑定扫描仅剩 main 既有的非活跃历史项；22 个受影响测试模块以 `unittest discover` 单独运行全部 OK。

### 文档与迁移映射

三份 README（Purpose／Inputs／Rules／Results／Obligations／Verification／Boundaries）；`cargo xtask docs index` 重生成记录索引；迁移映射 824 行：70 moved（新增 6）、69 rewritten（新增 6）、685 pending；`cargo xtask docs check` PASS（43 份功能文档、5 份记录）；`git diff --check` 通过。

### 验证

- `cargo xtask check --skip-python` PASS：收据 `artifacts/validation/20261026T223956Z/summary.json`，head `c478bccf4e79c5fa86a3d2ac92536c676a083127`，dirty false，format／clippy-host／clippy-xtask／clippy-tools／test-host／test-tools／test-xtask／user-images／clippy-target／docs 十步退出码 0（2026-10-26T22:39:56Z–22:40:11Z）。
- 完整 Python 主机测试（`unittest discover`）：3,070 项（较前批少 22 项＝删除的三个 Python 测试文件 8＋7＋7），仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一项错误（errors=1，rc=1），日志 `work/scratch/l13-unittest.log`。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T03 余项：其余 52 个校验器按"无归档→gz→xz／bz2→pyscan"顺序改写，每个随记录迁入 `docs/records/` 并沿绑定链重固定；bzip2／toml／pyscan 依赖在首次使用时入库。
- 回退：本批为一个提交；回退恢复三个 Python 校验器、旧文档路径与绑定者的旧摘要／封印。

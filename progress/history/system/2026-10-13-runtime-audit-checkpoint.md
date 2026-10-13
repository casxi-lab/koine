# System 运行时、审计与形式化分支 checkpoint

日期：2026-10-13（America/Los_Angeles）。按用户最新授权，先验证当前成果并合并、推送，再继续优先收敛审计；不再等待三项审计全部关闭才合并。**M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED；M08/T00 仅关闭当前已启用的本地源码和并发契约范围。** 完整 CPython 生态保持必需，E03、E05/E06 暂缓。前批见[信号、构建钩子与测试提供库审计](2026-10-13-signal-hook-provider-audits.md)。

## 审计增量

- M07/T00：fastrand 的 edition 2018 实际采用 resolver 1，所选默认／测试 feature 与非活动目标依赖的 feature 联集分开记录。静态图有 49 包、86 条边、116 条排除边；每个 Linux 配置的编译投影为 9 包、12 条边、5 条非活动目标边和 40 个仅参与 feature 求解的包。完整读取 cfg-if 1.0.0 的 10 个成员、测试及文档宏；候选版本仍不是已运行 Cargo 生成的锁，完整提供者、许可及有效生成配置继续开放。
- M14/T00：完整映射 pyproject-metadata 0.12.1 的 44 个成员、160 个函数、78 个测试定义、8 类语义与 5 条原生验收义务。覆盖转换／错误与警告、动态元数据、文件读取／路径、RFC822/JSON 输出及许可归属；不把解析映射器当作解析器、安装器或文件能力隔离。解释器、packaging 及复制来源等依赖仍开放。
- M14/T00：新增 CPython threading、_thread、_threading_local 的 21 组语义；逐项连接 198 个新测试定义、292 个直接／继承选择器、148 个原生与支持函数体及 65 个静态嵌入片段。正式记录现为 **34 模块、146 组语义、348 个来源、1,635 个上游测试定义；255 个必需模块仍未映射**。本批为源码对应，不执行这些上游测试；TLS doctest loader 调用不虚增实际例子，源码候选问题未声称已复现。
- M14/T00：完整读取 jobserver 0.1.32 与 shlex 1.3.0 共 33 成员及 cc 1.2.17 消费路径，新增 9 语义家族，区分所选 macOS 主机、未选后端、描述符所有权、辅助线程退场、解析失败与 shell 引号责任。Lean 子审计为 **1,230 来源、139 家族、132 测试记录、101 项发现**；外部程序／SDK／主机运行库和测试依赖仍开放。

## 审计工具验证与提交

冻结后的 1,718 项本仓 Python 工具测试、五组实际来源核验、文档链接与空白检查 PASS；1,169 个输入逐一绑定到 Git blob 与干净工作区。未执行本批下载的上游源码，未将源码数量或测试选择器当作完整审计或目标运行验收。

初轮父契约采用了错误的字段名并遗漏语义映射字段，导致集成工具测试失败；修正父契约后，同样的完整门通过。Lean 初轮将辅助源码误放入测试 sidecar 的校验失败也保留，改为真实 runner 输入后核验通过。没有删去失败记录或弱化断言。

本批源码提交：

- `ca472d6`：docs(runtime): bind resolver-one tests and macro provider sources。
- `eb4f285`：docs(python): map complete metadata provider semantics and tests。
- `b0e14b77772f246d45369aff17775f657c536f66`：docs(engine): bind host helpers and CPython threading contracts。

`b0e14b7` 已推送至远端 `feat/runtime-foundations` 并通过远端引用回读；这不等于 main 合并。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T183414.303230Z/summary.json`（首次失败） | `d069083390821b49c3bfec2806ad5167a8630dce8ac98e7230852d39f6ec7d78` |
| `artifacts/upstream-audit-integration/20261013T183829.142229Z/summary.json` | `f519ac9dd3c1bf08228e3bad03ed0b9c022798345536fca8357eee177e533d98` |
| 同目录 `commit-binding.json` | `196d8cc226286915c10911df713875f82c9d2e6bcbdce6f51b6ebe7e723d6df6` |

## 整合边界

整合前的范围与工具链核对见[目标契约记录](2026-10-13-target-contracts.md)。

系统整合基线为远端 main `2d64c78516779885d8200a4d5fe02430372b5b2f`，协调库为 `7b59dd430877f8a8e3001d225f4e6f1beb75eedd`。等待值转换的提取、实际对象生命周期、多核激活及两边测试均保留；证明目标、规格、负例、遗留冻结边界与工具 pin 不为此次 checkpoint 放宽。

协调库保留 main 的 CAS 与 V 系列及双方既有历史。两个分支各用 ADR-0008 的冲突以形式化 ADR 保持 0008、运行时提供者 ADR 改 0009 处理；旧运行时路径为严格校验的历史跳转，既有历史原文不改。

后续优先补齐 M07/T00 的完整传递依赖／许可／接口／测试关系，以及 M14/T00 的实际目标配置／PAL 语义／未映射测试。新增共享路径仍先更新 M08/T00 审查。新进展先提交并推送，再转入其他目标；checkpoint 不是完整 M07、M08、M14 或形式化功能验收。本批没有实机、TFTP、继电器或 Linear 操作。

## 合并源码的运行时回归

本次验证针对 `b0e14b77772f246d45369aff17775f657c536f66` 与 `main@2d64c78516779885d8200a4d5fe02430372b5b2f` 的未提交合并源码。运行时检查绑定 1,039 个实际输入：不含文档、形式化工程和远端 CI 配置；具体成员以 `source-inputs.json` 为准。各阶段及最终回读均为 MATCH，未以 Git 分支名代替文件内容。最终合并提交和形式化验收由各自记录另行绑定。

首轮格式、主机测试与主机 clippy 通过；目标 clippy 因已有 `artifacts/user-images` 仍绑定合并前源码而返回 101。`bootbundle.py check` 明确报出 `user image sources changed`，`build.rs` 拒绝继续；其后的构建与 QEMU 当时均未运行。失败收据和原始日志保留。按正常构建依赖重新生成 immutable boot bundle 后，在新收据中重跑目标 clippy 及后续链路，全部通过；未改源码、放宽 lint 或跳过输入检查。未变化的主机检查通过精确相同输入复用。

| 检查 | 实际命令 | 结果与范围 |
| --- | --- | --- |
| Rust 格式 | `./scripts/cargo.sh fmt --check` | PASS |
| Rust 主机库 | `./scripts/cargo.sh test --locked --offline --lib` | 1,023 PASS、6 ignored、0 failed；既有忽略项不计通过 |
| 主机 lint | `./scripts/cargo.sh clippy --locked --offline --lib --tests -- -D warnings` | PASS |
| 启动包前置 | `.venv/bin/python -B scripts/bootbundle.py build` | PASS；按合并源码重建用户镜像 |
| 目标 lint | `./scripts/cargo.sh clippy --locked --offline --release --target aarch64-unknown-none-softfloat -- -D warnings` | 修复生成物前置后 PASS；首轮失败保留 |
| 默认内核 | `./scripts/build.sh` | PASS，ELF 校验通过 |
| 单核等待 | `.venv/bin/python -B tests/qemu_waits.py --runs 1 --cycles 2` | 1 次启动、2 轮 mixed-wait 与既有回归 PASS |
| 单核线程 API | `.venv/bin/python -B tests/qemu_threads.py --api --runs 1 --cycles 2` | 1 次启动、2 轮标量创建／join／退出与回收 PASS |
| SMP 内核 | `./scripts/build-smp-scheduler.sh` | PASS；固定调度 profile 与输入绑定通过 |
| 多核 IPC | `.venv/bin/python -B tests/qemu_parallel.py --ipc --boots 1` | single／multi TCG × 1／2／4 CPU，共 6 次启动 PASS |
| 多核回收 | `.venv/bin/python -B tests/qemu_parallel.py --reclaim --boots 1` | 同样 6 次启动 PASS；固定域失效确认与回收 |

共 14 次 QEMU 启动。模拟验证范围仅为既有受限工作负载：不代表一般运行时动态线程、任意共享映射回收、完整应用、性能、Pi 5 或形式化功能验收；本次 `formal_acceptance=false`、hardware 为 NOT_RUN。

默认 ELF SHA-256 为 `c1072e622ff608a879a66e9c2713b2f41afe2ceb59b462d4a8cf0628ebe6bcf4`；SMP ELF 为 `85e3e90db53e31c412af2c4c97d922fce1de9d99a8b15a38fb2096835d15f2e2`。两者副本和 SMP 构建清单已保留在新 checkpoint 目录；43 份 QEMU 原始串口／输入／结构化记录复制后逐字节核验，原路径也保留。

下表路径相对 casxi-system；每阶段命令、退出码、stdout／stderr、源回读和生成收据引用均在对应 checkpoint 目录。

| 收据或输入 | SHA-256 |
| --- | --- |
| `artifacts/checkpoint-runtime/20261013T184307.994468Z/summary.json` | `5f2b3aa3f164fd0eaed037847969627815eef99fd235162fe063d9efa3420ee7` |
| `artifacts/checkpoint-runtime/20261013T184617.309595Z/summary.json` | `5985486eabbf744bb5cc3e1f7b28e3d7258f0fc23f2d9529d21206a9756dc73d` |
| `artifacts/checkpoint-runtime/20261013T184617.309595Z/source-inputs.json` | `3b3f0302010013f8343be481de2057c5767ebf72af02102d8e679306b2316af2` |
| `artifacts/checkpoint-runtime/20261013T184617.309595Z/collected-evidence.json` | `e2338b0c8e07d94e4edd52dcce893329aa0cf4fe16a6941e536eaa6330973acf` |
| `artifacts/qemu-waits/20261013T184849.947537Z-virt/summary.json` | `a1e33f25763fbee59c18a84a7abea9aa58e53f57b1406e5836f45c111f890d47` |
| `artifacts/qemu-threads/20261013T184854.154953Z-62754/summary.json` | `57e803bf437da45a407dc810b2734aa264b0f8696ac506b0e252f5b3e14e646b` |
| `artifacts/qemu-parallel/20261013T184927.290760Z/summary.json` | `ced63687e471a93fda6b7aeaa76242d75c0460731fe0fe3e65815838706f302b` |
| `artifacts/qemu-parallel/20261013T184932.316665Z/summary.json` | `38d696f68df8e12008d8f662674c1c6d0a93e65e3bff5626209d70831d363f32` |

## 合并后的完整工具与形式化检查

- 合并后的全套 Python 工具回归共 **2,037 项，2 项错误、其余通过**。`test_all_actual_registered_body_grammars_are_admitted` 被旧 `activate` 登记拒绝；`test_real_source_mutations_are_single_and_frozen` 被 `OW-NEG-10` 的旧源码锚点拒绝。这两项是真实未通过结果，不跳过、不修改锚点／规格以消除错误。
- 二十份并发绑定、父契约、文档链接与相对 main 的空白检查 PASS；源码输入未漂移。main 原有两份证明补丁包含 diff-format 空白，原样保留固定字节；没有为消除相对运行时父提交的空白提示而修改补丁。
- 对实际合并差异完成资源与调用组合审查：新增 `wait_state.rs` 及五项边界回归，明确复制值之后的三字段写回依赖唯一对象所有者／现有事务排除，不是原子发布。未新增共享静态、unsafe、锁或原子操作。资源审查为 82 个输入／194 条引用／44 个显式站点，依赖它的监督者清单随之重新绑定；M08/T00 当前本地启用范围继续 COMPLETE / PASS，未开放新并行准入。
- 独立回读确认 main 的 90 个 `verification/` 文件与 20 个形式化工具／测试文件逐字节保留；双方对象测试及所有受限证明规格、负例、legacy baseline、工具 pin 均保留。
- `check-formal.py check` 为 METADATA_ONLY；`check-feature.py check` 在 `activate` 边界返回 REJECTED。完整 required gate 实际运行后返回 REJECTED：等待核心重新提取、生成、Lean 构建、公理和输入稳定性检查通过，13 项 required／36 个审查定理对应 **VERIFIED_SCOPED_REFINEMENT**；thread-references 在原固定 Charon 工具身份不匹配处停止。单独运行完整 object-waits 入口也在相同工具身份预检失败，两个目标的提取、证明及负例均 NOT_RUN。
- 额外源码比对表明 REF/OW 提取入口未带入真实 `smp` 依赖，且旧单 active 模型与按 CPU 的激活表示不同，需要独立适配和重证。上述是源码审查结论，不伪称此次被工具预检挡住的执行已实际验证这些差异。

因此本 checkpoint 整体是 **QUALIFIED**，没有完整 formal feature acceptance。M07/T00、M14/T00、E07 的完整范围仍未关闭；旧 V05/V06 结果只属于各自历史源码范围，不能转移至本合并候选。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/checkpoint-metadata/20261013T184718.480013Z/summary.json` | `2a41fa2e43403b502697c4624d7f2d02370a35b94b2987167c7c16d364351b0c` |
| `artifacts/checkpoint-metadata/20261013T184718.480013Z/commit-binding.json` | `07a47a5fb02461015499fb7ab3e0f1405137a5f9bd250ed8abdb53508e5d7218` |
| `artifacts/concurrency-resource-merge-review/20261013T184626.352715Z/checkpoint-preservation.json` | `cc68765e8ce5dfa30ed499bd788c2a8debd19a9f2c7f97989cf958f45bf5f077` |
| `artifacts/formal/checkpoint-20261013T184420.252697Z/summary.json` | `29babc9d7ce71db1a554f264a613239a61ad5fca26ac26e9c22fca916312b1dd` |

## 源码发布

合并候选 `4313303b925ca103c640ae711d516333cf3b72e3` 的 1,284 个输入已逐一核对 Git blob；source binding PASS、checkpoint validation QUALIFIED。候选已推送，并经 [system PR #2](https://github.com/erthoaers/casxi-system/pull/2) 合入远端 main `75dd5e11f82a89ba935534de4648a03dbfad9b9e`。合并树为 `a43569868bbd9b33538cc869459c0bb108cf6f5b`，与验证候选相同；新 merge commit 不重算为一次测试。

协调库以本记录、权威状态页与更新后的执行规则发布独立 checkpoint。每批后续新进展先完成适用验证、提交并推送，再推进其他目标。先收敛 M07/T00 与 M14/T00，新增共享路径更新 M08/T00；进入已证明路径的新实现前，仍须补齐适用源码适配和正式证明门。

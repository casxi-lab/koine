# 激活 owner 与原始 CPU 准入修复

日期：2026-10-23（America/Los_Angeles）。当前状态只维护在 [System 项目页](../../projects/system.md)。

system 从 `work/shared-thread-cancel@718aef2873f6d85905f3eea2afd687c2409955d3` 续作；最终提交为 `c5268598d079a03ff7b91c4c98df698d977a8646`。本批已完成实际生产修复、宿主回归及有限 QEMU 集成；完整形式化与发布身份分别见下文，不由运行通过推定。

本批依据先行落盘的 [SYS-ACT-001 提案](../../../docs/proposals/activation-admission.md)，复用另一分支 `bfabae935232c0f29aaf786a5653b6ddb294d782` 已有的两入口激活修复及独立规格。`activate`、`activate_on` 通过经过检查的查找核对 owner 的完整 pool/slot/generation 和 Alive 状态，owner 无效统一返回 `InvalidState`；原始 CPU 在访问 activation 槽前拒绝越界。既定两入口错误优先级、serial 最大值／耗尽语义与成功允许写集保持。

移植前已比较直接源码及依赖，生产 `activation.rs` 修复前与来源提交的父版本相同，修复后与来源版本相同。另补两个 `P=0` 的安全 Rust 可表示池回归，覆盖构造器不会返回、但全输入域规格仍包含的边界。独立规格 `SYS-ACTIVATION-MIGRATION-001` version 1 原文 SHA-256 为 `c5a0c9955e6669044e17327580ab2c097b1f0411ee3546223865301b5a7c0ace`；语义采纳不等于形式化准入。

## 已核对的修复前后证据

以下路径相对于 system 的 `artifacts/activation-admission/20261024T030341Z/`；目录时间为 UTC。三次命令分别保存源码输入、原始日志及执行期间稳定性，失败记录不被通过记录替换。

| 检查 | 实际结果 | 收据 / SHA-256 |
| --- | --- | --- |
| 原实现、导入的 40 项激活回归 | 19 passed，21 failed；包括错误接受与原实现 panic，不能全部统称 panic | `activation.json` / `f444e9a241595f65b602c517b32d09f3385b4acbadf578ce9b20836aa0a6b2a8` |
| 原实现、两个新增 `P=0` 用例 | 0 passed，2 failed；legacy 与 parallel 均在原 owner 索引触发越界 panic | `zero-capacity.json` / `bd020197d5167bbc5593947f3a4397e6dbc0b5bd4011f5fc7dc17b8a4ae54400` |
| 修复后完整聚焦选择 | 42 passed，0 failed；提交前聚焦观察，后续完整 Rust 回归覆盖同一组实际测试 | `activation-2.json` / `b2ed8c0a4e88a3538ecdb46d681059e1a354f29555a6131882f3ae139f810c78` |

导入顺序见 `initial-import.json`，生产修复身份见 `production-repair.json`。后者记录 `activation.rs` 从 `b387de64d6171d39f067c4294d7ff91c25d4959885e9df5da31aac3411b7fc8a` 变为 `76c236240b52f860b8b89d2d26dcceedec4f30675de03fa3c3772ac989706164`。用例覆盖 owner 缺失／越界／完整身份／异池／非 Alive、匹配零 generation、两入口错误优先级、serial 最大值与耗尽及全部 256 个原始 CPU 值。

这些反例是安全 Rust 可表示的人工池值，未证明能通过公开生产生命周期到达。测试的全状态观察对既定夹具成立；端点、通知及 authority 等不透明表在夹具中为空，不能据此声称任意已填充表的通用帧已证明。宿主 panic／业务错误和回归通过不等同于 Charon/Lean 精化或硬件结论。

## 提交前候选的适用验证

后续完整验证共同绑定 1,624 个输入，执行期间均保持稳定。早期 `activation-2` 的清单在三份并发文档绑定更新前形成；差异仅为 `docs/concurrency-thread-cancel-review.json`、`docs/concurrency-thread-fault-review.json` 与 `docs/parallel-threads.md`，生产和测试输入相同。其后完整 Rust 回归包含这 42 项激活测试。每次收据保留自身输入身份，不将早期记录改写为后期运行。

| 检查 | 实际结果 | 收据（相对于本批产物目录） |
| --- | --- | --- |
| 完整 Rust library 回归 | 1,069 passed，0 failed，6 ignored | `rust.json`，SHA-256 `5110aa2d4374cacac8fd5e8c51df51ba2a48a59229e4a798610e38c394d91a36` |
| 原共享线程协议回归 | 55 tests，OK | `protocol.json`，SHA-256 `439c6f28c8bd4de408bf303380770de0e40f14ea1c1b674c46c5828e7108e323` |
| 格式、宿主与目标 Clippy | 三项 PASS | `format.json`、`clippy-host.json`、`clippy-target.json` |
| 默认与 SMP scheduler 构建 | 两项 PASS | `build-default.json`、`build.json` |
| 取消／故障并发契约绑定 | 两项 BINDINGS_VALID；只验证已列源输入和审阅约束 | `concurrency-cancel.json`、`concurrency.json` |
| 文档链接、空白检查 | PASS | `doc-links.json`、`whitespace.json` |
| formal 元数据检查 | METADATA_ONLY，不是实际证明 | `formal-check.json` |
| feature check 与 run | 两项 REJECTED：`Ambiguous or changed proven signature: pub fn activate(`；不能视为功能准入通过 | `feature.json`、`feature-run.json` |

本批实际完成 14 次共享线程 QEMU 启动：normal 在 single/multi TCG 各覆盖 1/2/4 CPU，共 6 次；cancel 与 fault 各覆盖 single/multi TCG 的 2/4 CPU，各 4 次。每个配置仅一次启动，保留现有完整上下文、共享数据、预算结算及停止／退休 oracle。默认镜像另有一次 legacy scheduler 启动 PASS。不是旧分支或上一批成绩复用，也不是默认三次重复矩阵；没有新增真机验收。

| 原生汇总（相对 system 根目录） | 结果 | SHA-256 |
| --- | --- | --- |
| `artifacts/qemu-parallel/20261024T031110.115009Z/summary.json` | normal：6 次 PASS | `c689d7f4cc08d4c4abbaa707f97f364f5222a937d29e86358606dcd5f1a3261b` |
| `artifacts/qemu-parallel/20261024T031114.588572Z/summary.json` | cancel：4 次 PASS | `f5580381a46614bc1d1031802a464604f6f53846f0f011647ba6cc2a1ae969bf` |
| `artifacts/qemu-parallel/20261024T031118.596358Z/summary.json` | fault：4 次 PASS | `4a58662c62a8d715e84e3a0e7bfc25cb4f4588afec475644aae7d4bb84ddf59e` |
| `artifacts/qemu-scheduler/20261024T031236.401994Z-65362/summary.json` | legacy scheduler：1 次 PASS | `511ec22e8c82308432b9177b614900e0c60145cb896f02b92a3ec21c8b694b91` |

三个共享线程汇总绑定同一 SMP ELF，SHA-256 为 `803d8a13b521489de195226a58bc93a3e17c92cf85b2c4f6bbe2858ce3de960d`；legacy scheduler 使用单独默认 ELF，SHA-256 为 `7f0dceb231ae20ca08f1cba5b03dcb4bc27dbaef36f51c52dd767993e6378807`。源码、验证器、镜像及各次实际日志由其汇总与本批包装收据共同绑定。

## 形式化、最终提交与发布

| 项目 | 结果或身份 | 证据 |
| --- | --- | --- |
| system 最终提交 | `c5268598d079a03ff7b91c4c98df698d977a8646` | 最终输入及汇总见下行 |
| 最终验证汇总 | 本批实际源码、日志与分项收据绑定 | `artifacts/activation-admission/20261024T030341Z/summary.json`，SHA-256 `889da741d56a2ba77f44375afc4c0dbd5e13d640c065862b196d5d69e91dab83` |
| 提交前完整 required 实际证明门 | REJECTED；wait-core 的 36 个定理与 REF 的 24 个定理／7 项义务／4 项真实源码负例获 scoped 验证。OW 的 Charon 提取编译因缺少 `crate::smp` 退出 2，Lean 为 NOT RUN；外层另报 `Proof obligation mapping changed`，不将其记为语义负例 | `formal-qualified.json`（SHA-256 `6fb6333ecbc0a642e2ad8bcae7a4015bb67e2ec400b0fd6359f19ca6f5f378be`）；独立分层复核 `review-inputs/b68-formal-review.json`（SHA-256 `13540b782a5bf8b660c47fb2372b4cd0204829080a0189747e84a5c82017df5e`）；完整 gate 收据及 OW 父／子收据路径与摘要见 `summary.json` |
| 提交后精确 HEAD 形式化重跑 | NOT RUN | 不把提交前候选收据描述为提交后重跑 |
| 发布及精确远端回读 | system 已推送到既有 `origin/work/shared-thread-cancel`，精确远端 ref 与上述提交一致，本地工作区干净 | `system-remote-readback.json`（SHA-256 `77e0016e9d304805eb46569c29cdb17b4ae0d3f86fa5c87ae0976f25e436af5b`）；`system-commit.json` 核对最终提交的全部 1,624 个文件与受测候选一致；未声称提交后重跑形式化 |

required 聚合、REF 单目标、元数据检查与 feature 准入是不同结果。上表的运行与证明候选基于提交前输入；最终提交身份不改变其执行时点。提取／工具失败不能记为 Lean 语义负例，局部证明也不关闭本次继任规格、兼容或完整生命周期义务。

## 未闭合范围与下一步

本批修复具体生产准入缺陷，保持全可表示池／句柄、泛型 P/T、64 位 usize 和全部原始 CPU 的规格量词；没有添加可达性或良构前提缩域。旧 OW-13 的 contract、proof 和冻结提取原件不改；继任规格的两个实际入口精化、全池错误帧及无外层失败、独立旧／新兼容 theorem 仍须按提案单独完成。来源分支的运行成绩不继承为本分支验收。

下一步以该修复为具体基础，分别推进 object-waits 的真实编译依赖、每核 Activation 数组／serial 表示及独立规格迁移。`quiesce_on` 任意 receipt／原始 CPU 总性、quiesce／终止／退出／reap 对耗尽状态的保持、初始化与实际调用者闭包仍 OPEN；两入口通过测试不关闭完整生命周期。Manager 的 CPU 引用／Owner 回滚、事务独占、实际硬件停止及 SMP／弱内存／二进制对应继续保留原任务责任。

T00 审计与直接依赖内核实现并行推进，M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。生态审计保持 64 批，Python 56/289 已对应、233 行未映射；既有生态宿主选择 27 个原测试体／42 个展开用例和 7 个未运行根均不变。这里的 42 项激活回归与生态的 42 个展开用例是不同范围，不能合并统计。第六十八批记录内核修复，不增加生态审计批数，不授予完整运行时、全内核形式化或 T00 验收；上述 14 次共享线程与一次 legacy scheduler 启动只覆盖所列有限运行范围。

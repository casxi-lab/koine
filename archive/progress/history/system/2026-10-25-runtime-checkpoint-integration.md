# 运行时审计与共享线程实现的 main 集成

2026-10-25，按用户“下一次提交完成后发起 PR，把目前为止的进展合并到 main 再继续”的要求，完成当前源码 checkpoint 集成。M07/T00、M14/T00 保持未完成；内核继续按具体功能的直接依赖推进，完整生态审计并行，不扩成所有机制的开工条件。

## 实现与发布身份

- 新工具修复提交：`63b0375746a32078cb7fde02e96d5c9c15bc22c3`，将每次证明使用的独立后端放在项目所在文件系统，验证实际目录、所有者、设备和来源隔离；同设备优先克隆，不支持时保留独立复制。
- 集成候选：`56a5381cdfc9d2420722a49e0a35af77276ee5a5`，父提交为上述工具修复和 main `70a8db653ec25a17da65385dc1b98294b05f73da`。后者的 [PR #3 检查点](2026-10-25-shared-group-main-checkpoint.md) 及初始化／owner 证明工作均保留。
- [system PR #4](https://github.com/erthoaers/casxi-system/pull/4) 已实际合入并回读远端 main `6d5674463b9d88c5f0d5fc14298024ea4714756f`；合并树和候选树同为 `9f90c1b50249e41322c5dcf1130d99d9ac4dff72`。
- 验证针对提交前冻结的 1,637 个源码文件，与候选及 main 合并树逐字一致。精确最终 main 提交重新执行整套测试：NOT RUN；不将源码等价核对记成最终提交测试。

两条共享线程实验均保留：main 的捕获源／迟到确认 profile 使用 selector 2／3，本分支远端执行观察／真实故障 profile 使用 4／5，正常共享线程仍使用 1。控制器仅在对应模式启用，各自核对停止、原 grant 结算与整组退休，不将诊断 SVC 变成一般应用 ABI。完整动态创建、join、共享撤权及实际入口证明仍开放。

REF 提取合并为完整真实 `src/` 和未改写的 `src/lib.rs`，保留严格路径／本地声明／宏来源身份检查；编译输入扩大不计作新增证明覆盖。16 份受影响并发清单的 46 个既有审阅行按两父提交核对并重新绑定，保留 CONDITIONAL_MANUAL_REVIEW 和整核 INCOMPLETE。两份 glibc disposition 消费者绑定经 440 个 C／header 路径的等价投影复核后更新，未增加原生 glibc 验收。

## 冻结候选验证

| 检查 | 实际结果与范围 |
| --- | --- |
| Rust library | 1,070 passed、6 既有 ignored |
| 格式、主机及默认／SMP target Clippy | PASS |
| 默认与 SMP 构建 | PASS；默认 ELF SHA256 `895b80ed2afa088b4943a89dc4cce6f649c1a41cfee0796692a5d334c4ab5982`，SMP ELF SHA256 `3e0639100c57dd9cf494b2f1eda53c0ffcd7ad5501460f3c2e788a9fbe7c72ec` |
| 当前默认 ELF／符号化 | PASS；完整 Python discovery 使用旧默认 ELF 的历史检查不替代这次新镜像检查 |
| 五种共享线程 QEMU profile | 预先声明的 26 次启动全部 PASS；normal 及捕获源 fault／cancel 各 6 次，远端观察 cancel／fault 各 4 次；每个配置一次，保留固定 30 秒期限 |
| 默认内核集成回归 | smoke、runtime、IRQ、memory、foundations、userspace、context、scheduler、budget、join、quota、capabilities 共 12 个程序使用标准参数全部 PASS |
| glibc disposition 源码核验 | stub 与 Linux-layer 两项 PASS |
| 完整 Python discovery | 3,152 项，1 error，整套 FAILED；错误为既有 `test_all_actual_registered_body_grammars_are_admitted` 的旧 `activate` 签名登记 |
| feature check／run | 均 REJECTED：`Ambiguous or changed proven signature: pub fn activate(`；没有削弱规格或跳过原要求 |
| formal 元数据 | METADATA_ONLY；不构成源码证明验收 |
| 新工具构建／资格／封存 | 构建 PASS，9 项资格全部通过，封存为 QUALIFIED_INSTALLATION；不授予完整内核或功能验收 |
| 完整 required | System PR 合并时仍 RUNNING；wait-core 的 36 条定理已 VERIFIED_SCOPED_REFINEMENT，REF baseline 已 VERIFIED。聚合结果尚未完成，后续终态按原始收据另记 |

原始 pre-integration 矩阵为 14／15 通过：`multi-4-1` 整组取消在 READY 后达到 30 秒期限，未捕获 PANIC，根因 UNDETERMINED。11 次同镜像诊断复演完成，不改写原失败；本次新合并候选的 26 次通过也不证明该原始超时的根因已修复。新隔离工作树最初缺少运行时缓存／镜像的构建失败亦保留；随后在主 checkout 完成实际双构建和 QEMU，不把缺前置的失败改成通过。

## 工具与证明边界

新安装位于 system 主库 `work/formal-installations/b71-20261025T070702Z/`，`installation.json` SHA256 为 `ce260c8af9329b06c575116e7f6907fc87d80af215a87b19d23e01666cc3c375`。完整 required 使用该精确封存身份，在 `worktrees/casxi-system/checkpoint-main-integration` 的独立、源码冻结工作树中运行；review base 仍为 `75dd5e11f82a89ba935534de4648a03dbfad9b9e`，未缩小累计审阅范围。主 checkout 的历史 staging 链接未改写。

合并时原始门为 `artifacts/formal/gates/20261025T083508.538145Z-70daf740/receipt.json`。wait-core、REF、OW 及聚合状态各自记录；旧 OW-NEG-10／13、激活完整输入域、旧／新兼容和实际调用闭包保持原义务。来源绑定、工具资格和局部证明不能替代完整 required／feature。main 继承的初始化兼容桥和 owner 辅助定理保留各自历史后端和范围，不自动转换为新安装下的正式验收。

主库原始证据在 `artifacts/checkpoint-main-integration/`，包括冻结输入、逐命令日志及摘要、`integration-commit.json`、`integration-push.json`、`premerge-status.json` 与 `system-main-readback.json`。合并时状态快照 SHA256 为 `157bcb49b7239bb8cf90ee202a361f600c76e8bd159e8231cf864af92ae1853c`。旧失败在 `artifacts/formal-backend-placement/20261025T070702Z/premerge-integration/` 与 `artifacts/qemu-parallel/20261025T073300.257786Z/`，未覆盖。

## 协调集成与续作

协调候选合入 main `97c07e9f963be915f1bbd07316d59b49a262afec`，只在四份冲突文档中合并两条 System 工作线；main 独有的 126 个改动路径逐字保留，包括既有 CAS 0.5 与 V 系列记录。计划继续保持“具体功能只审阅直接依赖、完整生态审计并行”的执行顺序。本次不增加生态审计批数，仍保留六十五批、Python 测试对应 56／289、pip 选定根 28／34 及六个 packaging AUDIT_OPEN 的原边界。

合并后优先推进当前共享运行时机制的直接缺口：每核激活的全域精化与兼容、原 OW 负例的显式语义迁移、真实 capture／预算／通知／回收调用组合；一般静态 ELF／SDK、动态线程／join、原子用户等待和受权 VM 生命周期按既定依赖推进。M07/T00、M14/T00 和完整 M08 均未关闭。本批没有新硬件、设备本地运行时、性能或 Linear 验收。

协调集成后的文档检查：358 份 Markdown、2,594 条链接、574 个锚点及现有任务／状态／CAS 记录检查 PASS；空白检查通过。远端合并身份另由 PR 和原始回读收据保存，不据文档检查授予实现验收。

## 合并后的完整 required 终态

同一次运行于 2026-10-25 09:10:53 UTC 结束，wrapper exit 1，完整 required 为 REJECTED。此为合并后的终态追记，保留上文合并时 RUNNING 的原始观察，不将后来完成的子目标追认成合并时已通过。

- wait-core：VERIFIED_SCOPED_REFINEMENT，36 条定理。
- thread-references：VERIFIED_SCOPED_REFINEMENT，24 条定理、7 项义务及 NEG-01–04 四项真实源码语义负例完成。负例各自在 Lean 的原定理处拒绝，不以提取失败代替语义拒绝。
- object-waits：baseline FAILED；preflight、Charon 与 leaf source_stability 为 SUCCESS。Aeneas 在 `core/option.rs:633` 的函数类型中遇到 higher-ranked lifetime 与 free lifetime 之间不支持的约束，诊断位置为 `TypesAnalysis.ml:968`。这是工具提取失败，尚未执行 OW Lean 证明或 OW 语义负例，13 项义务保持 NOT_RUN。
- 外层 wrapper 的 1,637 项源码前后相等，并与 System main `6d5674463b9d88c5f0d5fc14298024ea4714756f` 的冻结候选字节一致；不扩大为精确合并提交重新运行或整核证明。

终态记录为主库 `artifacts/checkpoint-main-integration/formal-terminal.json`，SHA256 `151ed80b047ee4f29a8afcbbf12d80e06d71f90fc64072b731116db91739e3e9`；逐项绑定 wrapper、gate、OW baseline 和 Aeneas 原日志。System PR #4 的说明已更新并回读。原 OW-NEG-10／13、激活完整输入域、旧／新兼容与实际调用闭包不因工具失败而变更；形式化与 M07/T00、M14/T00 均未结案。

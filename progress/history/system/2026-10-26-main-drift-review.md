# 2026-10-26：main 既有清单漂移复核修复与 feature-gate 测试错误根因

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：三项检查器漂移属 `system/M08/T00` 的合并新增实现复核（PR #3 共享组停止、共享线程取消／故障实验、`56a5381` 集成及 M20 两批引入）；`test_feature_gate` 错误属 [SYS-ACT-001](../../../docs/proposals/activation-admission.md) 的激活迁移（`system/M08/T02`、`system/V00/T05`、`system/V06/T01–T02`），本批只记录。
- 工作状态：三项漂移本批范围 COMPLETE；`test_feature_gate` 错误按用户决定暂不修，保持 OPEN，feature 仍 REJECTED。
- 验证结果：QUALIFIED（三项检查器 PASS，22 份并发复核清单 `BINDINGS_VALID`；`cargo xtask check --skip-python` PASS（收据 `artifacts/validation/20261027T020342Z/summary.json`，head `dde1824`，dirty false，10 步退出码 0）；完整 Python 主机测试 3,044 项仅余 main 既有的 `test_feature_gate` 一项错误；feature 门仍以同一签名错误 REJECTED）
- 此次范围与完成条件：`docs/kernel-state-inventory.json` 补 7 个共享线程 fixture static 的所有权分类，`docs/kernel-state.md` 补对应一行；`docs/kernel-unsafe-inventory.json` 复核并重绑 `src/user/context_switch.rs`、`src/user/parallel/threads/probe.S`，新增 `src/user/parallel/threads/fault.rs`，修订 `threads/mod.rs` 一条要求；`docs/concurrency-serial-policy-review.json`（2 个）与 `docs/concurrency-supervisor-review.json`（6 个）在复核后刷新前置复核清单摘要。不改源码、测试、脚本或 `verification/`。
- 仓库/分支/精确提交：casxi-system `fix/inventory-review-drift`，从 `main@7424704` 派生，提交 `dde1824049f3c4923cb7ab968f7a7a634573159d`，PR #33 按用户授权在检查通过后由代理合入 `main@c16a765117e5305a61c0d92b734df3483913a7aa`（合并树与 `dde1824` 相同）；casxi-build `docs/system-inventory-review-drift`。

## 用户决定（本批）

- 用户要求"修复 casxi system 中的已知测试错误"。根因调查后提出三种做法：完整形式化迁移；按 `319c86b` 先例把该测试改为精确的 fail-closed 漂移断言；暂不修只记录。用户选择**暂不修，只记录**。
- 同时询问 main 既有的另三项检查器漂移（两份并发复核清单、unsafe 清单、kernel-state 清单）是否一并处理，用户选择**一并处理**。

## `test_feature_gate` 错误：根因

- 错误：`tests/test_feature_gate.py` 的 `FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`，`scripts/check-feature.py:137` `body_spans` 抛出 `feature_gate.Rejected: Ambiguous or changed proven signature: pub fn activate(`。`main@7424704` 单测复现：errors=1，0.18 s。
- 直接原因：`verification/development/features.json` 的第 29 项（最后一项）`body_scopes` 登记 `src/objects/lifecycle.rs`、签名 `pub fn activate(`、入口 `objects::ObjectPool::activate`、目标 `object-waits`、`fully_proved`。`body_spans` 要求签名在登记文件中唯一出现，而现行 `lifecycle.rs` 已无此签名。
- 来历：形式化基线 `f64f308`（OW-09–OW-13 及本测试）与 SMP 调度提交 `84726cd` 并行开发，互不为祖先。`84726cd` 把 `activate` 移到 `src/objects/activation.rs`，改为每核 generation-bound `Activation` receipt，并新增 `activate_on`；之后 `bfabae9`／`c526859` 又加入 owner 与原始 CPU 校验。PR #2 合并（`4313303`／`75dd5e1`）后，`main@7424704` 历史中同时含两者的 170 个提交上该测试从未通过；在 `dbfe3c8` 与 `2d64c78` 上 gate 与 baseline 完全一致。
- 性质：不是测试或检查器缺陷，而是 gate 如实报告"已登记的证明范围不覆盖现行代码"。该测试是 `f64f308` 引入的受限词法文法的正向对照，要求每个真实登记体都能唯一定位并以精确 `calls` 准入。旧范围在 `f64f308` 的 `lifecycle.rs` blob 上仍可准入且复现基线哈希，漂移完全来自源码移动和表示变化。
- 背后还有其它阻断：在内存中跳过该项后，`check-feature.py check` 仍在 `:285` 因 1,254 处 legacy baseline 差异（1,066 个新增、188 个修改生产文件）拒绝，`:336` 的 semantic review 另有 14 个输入过期。因此任何修法都不会使 feature 准入通过。
- 暴露面：`cargo xtask check` 不调用 `check-feature.py` 或 `check-formal.py`。该测试是常规检查中唯一读取真实 `features.json` 的入口，`--skip-python` 时不运行。
- 只改路径不可行：路径改为 `activation.rs` 后 `check_body` 报 `Callee boundary changed`。现行 `activate`／`activate_on` 列出精确 `calls` 后可通过文法，但 `activate_inner` 的 `.map_err(|_| …)` 闭包被拒（`Unqualified callback expression`）。`.any(Option::is_some)` 等构造能通过词法，却正是 Aeneas 拒绝的函数项；通过文法不代表可以提取。

## `test_feature_gate` 错误：修复条件

以下供后续决定，本批均未执行。

1. **完整形式化迁移**：实现 `SYS-ACTIVATION-MIGRATION-001` 两个实际入口的全域精化（错误全池帧、成功帧、无外层失败）与旧／新兼容定理，经独立复核的新登记策略把新入口纳入 `features.json`／`targets.json`，并经显式语义迁移审阅更新 OW-NEG-10／13。旧 OW-13 的 contract、proof 与冻结提取保持原字节。前置阻断：
   - Aeneas 对函数项晚绑定生命周期的处理（`activation.rs:29`；2026-10-25 OW 提取停在 `core/option.rs:633`／`TypesAnalysis.ml:968`），候选后端尚未资格认证和封存；
   - `Iterator::any`／`flatten` 等调用需有源码绑定的语义或经审模型，不能新增不透明公理；
   - 迁移规格中直接到旧类型的 `alpha` 条款无法全域成立（现行 `AuthorityKind::{Memory, Threads}` 在历史类型中无对应），须出 v2 并独立复核；
   - 现行 additive 策略无法使用：`75dd5e1` 之后的任何 base 在 `check-scope-migration.py:362` 失败，`2d64c78` 在 `:359`／`:369` 失败；`check-formal.scope_admissions` 目前返回空映射，任何 release 都会被拒。

   完成后该测试因登记与现实一致而通过；feature 是否准入仍取决于上述 1,254 处基线差异的单独处置。
2. **精确 fail-closed 漂移断言**（先例：`319c86b` 把 OW-NEG-10／13 锚点漂移改写为精确的预期基础设施拒绝，见 system `verification/object-waits/README.md` 与 [对象等待源码闭包](2026-10-17-object-wait-source-closure.md)）：
   - 只改 `tests/test_feature_gate.py`：其余 28 个范围照常定位并准入；漂移集合断言恰为 `{objects::ObjectPool::activate}` 且错误文本一致；旧范围对 `git show f64f308:src/objects/lifecycle.rs` 准入，并与 `protected_hashes` 一致，blob 缺失时失败而非跳过；断言真实 `protected_snapshot` 仍拒绝；测试名写明漂移。
   - 代价：完整 Python 套件变绿，记录须写明"测试断言已知漂移、feature 仍 REJECTED、迁移仍 OPEN，不算通过"；`test_feature_gate.py` 是 semantic review 的固定输入，review 将多出第 15 个过期输入，按规则不刷新；需要用户批准和独立只读复核。
3. **不可采用**（均违反 system `verification/group-stop/README.md:148-165`、`docs/formal-verification.md:152-154,181,248-253` 或 SYS-ACT-001 第 35、43 行）：只改 `features.json` 路径／签名／calls；重生成 legacy baseline 或刷新 review 哈希；skip、expectedFailure 或排除出 discovery；放宽 `check-feature.py`；改生产代码迁就 gate 或工具；删除该测试、范围、AUTH-R06 或 OW-13；在 M20 中移植为 Rust（ADR-0013 决定 1 把形式化门工具排除在外，决定 4 要求双跑分类一致，会复现同一错误）。

## 三项检查器漂移：复核与修复

三项来源：PR #3 共享组停止（`0c082cb`，unsafe 漂移自此存在于 main@70a8db6）、共享线程取消／故障实验（`00d2af3`、`7ea7571`，7 个 static）、`56a5381` 集成（前置清单摘要）；supervisor 的 storage、runtime 两项另由 M20 的 `7e60580`、`c8ace39` 引入。M20 各批对复核清单只刷新"记录摘要等于批前 HEAD"的机械变化，未处理这些漂移。`dde1824` 的提交说明把三项都归于取消／故障实验及其集成，来源以本记录为准；PR #33 描述已在合并后按独立核对更正。本批对每项先复核变化内容，再改清单；每项由一名审阅编辑执行，再由语义、合规两名独立审阅复核，共 15 个代理。

### kernel-state（7 个未分类 static）

- `src/user/parallel/threads/cancel.rs::{ENTERED, OBSERVED, INTERCEPTED}` 由 `00d2af3` 加入，`fault.rs::{ABORT, ENTERED, INTERCEPTED, OBSERVED}` 由 `7ea7571` 加入，两批都没有更新清单。`56a5381` 只把选择器改号为 `0x54485204`／`05`，不改变访问方式。
- 逐一核对读写点（`context_switch.rs` 下层异常分派、`parallel.rs` 的 execute／complete、`smp/publication.rs` 的一次性 CAS 写入与 Release/Acquire）。分类：6 项 `shared`；`ABORT` 为 `diagnostic`，因为只有 CPU0 的异常写入、CPU0 的源完成与报告读取（先例 `parallel.rs::REPORTED`）。
- 要求写明：`ENTERED` 会合不是执行见证；观察与 abort 记录不关闭进程，也不释放 claim、grant、栈或 root；公共事务关闭组并发布通知，每个通知只在该 CPU 实际返回和 grant／Manager 结算后确认；存储本次启动内不重置、不复用，重复或动态组需要 generation-bound 记录。

### unsafe 清单（3 项）

- `context_switch.rs` 与 `probe.S` 的记录停在 `403ef15`（2026-10-12）。变化：`probe.S` 增加 gate bit 1（从 VA 0 故意装载）与 bit 2（cancel-return SVC）两个终止自环；`context_switch.rs` 增加仪器化 cancel／fault 标志、spin 窗口与终止停止规则。`fault.rs` 有 1 个 unsafe 块（CPU0 写 gate），没有条目。
- 重绑两份源码（`context_switch.rs` 的 7 个站点行号移位）；`context_switch.rs` 改写 1 条、新增 2 条迁移要求，`probe.S` 新增 1 个 owner 与 3 条迁移要求，内容包括：
  - 仪器化远端 IRQ 须落在 spin 窗口；
  - 源线程须在 abort 前不受 timer 或通知，PC、ESR（DFSC 6）、FAR 与 AT S1E0R 均精确核对；
  - captured-origin 的 fault／cancel-return SVC 只按通用规则分类，由捕获后 oracle 与 Manager 终止关闭阻止恢复；
  - VA 0 低地址布局来自克隆的内核模板，只有 QEMU 运行记录过，其它板级布局需另审。
- 新增 `fault.rs` 条目：CPU0 是该模式唯一 gate 写入者，写入位于固定偏移且无本地边界检查（记为限制）。`threads/mod.rs` 的 gate 写入要求改为覆盖"已捕获或尚未进入"的硬件不活动线程。全部条目 `parallel_admission` 仍为 `DENIED`；共 187 个文件、912 个站点。
- 语义审阅首轮提出 1 项 major：新要求没有区分两个 CPU0 故意故障源。经修复后复核通过。

### 两份并发复核清单（前置复核清单摘要漂移）

- 逐一哈希全部输入后确认：serial-policy 有 2 个过期（architecture、serial-ipc，记录值均为 `0c082cb` blob）；supervisor 有 6 个过期（architecture、device、vm 为 `0c082cb`，resource 为 `bfabae9`，runtime 为 `1de3c27` 后被 `c8ace39` 改动，storage 见下）。检查器只报告第一个失败输入；此前记录列出当时过期的 5 个（architecture／serial-ipc／device／resource／vm），之后 M20 新增的 storage、runtime 两项一直没有补列。
- `56a5381` 在这两份清单里加了共享停止选择器限制并刷新了 `context_switch.rs`，但前置清单摘要仍停在合并前 main 一侧（PR #3 的 `0c082cb`／`bfabae9`）的 blob。
- 复核结论：被锚定的 8 条前置记录（`legacy-entry-and-context-oracles`、`serial-ipc-private-scripts`、`primary-entry-layout`、`device-entry-admission`、`resource-owner-publication`、`initial-thread-profile-admission`、`storage-media-admission`、`vm-private-admission`）中 6 条逐字段不变；`resource-owner-publication` 只多了 `56a5381` 加的同一选择器限制，`initial-thread-profile-admission` 只把一条测试引用从 Python 迁到 Rust（covers／limits 相同）。其余变化是同一选择器限制、`//! Feature:` 注释导致的摘要与行号移位、功能文档路径迁移，以及 Python→Rust 测试引用迁移；除 storage `send_packet` 一条的 covers 改写外（见未闭合范围），covers／limits 文本相同。依赖论证对照现行源码仍成立：五个 `.text.user` 载荷与 4 KiB 跨度不变，共享线程载荷在 `.text.parallel_threads`；SMP 诊断分支仍先于独占 Controller 返回。因此只刷新摘要，论证文本与 Markdown 不变。
- supervisor 的 storage 摘要 `7d61052e…`（由 `7e60580` 的迁移工具写入）在全部 ref 历史（storage 清单共 4 个版本）及复核时 `git fsck --unreachable` 列出的不可达 blob 中都找不到对应，判断为工具运行中途的部分状态。本批以此前实际绑定的 `18bc712` 内容为基线，复核到 HEAD 后改绑。
- 全部 22 份并发复核清单 `BINDINGS_VALID`；`assessment`、`whole_kernel_review`、`grants_parallel_admission`、`test_execution` 字段不变。

## 验证

- 三个检查器：`check-kernel-state.py` PASS（153 个声明，问题 0）；`check-unsafe-inventory.py` PASS（187 个文件、912 个站点、`parallel_admission` DENIED）；22 份清单的 `concurrency_review.py` 全部 `BINDINGS_VALID`。`tests.test_kernel_state_inventory`、`tests.test_unsafe_inventory`、`tests.test_concurrency_review` 共 23 项 OK。
- 除 `legacy-baseline.json` 外，没有文件以摘要锁定这五个文件；该基线对 `kernel-state-inventory.json` 与 `kernel-unsafe-inventory.json` 的保护哈希在本批前已经过期，本批未刷新（feature 本来就 REJECTED；两份并发清单与 `kernel-state.md` 不在基线内）。修改后 `check-feature.py check --base 4d9ac9f…` 仍以同一条 `Ambiguous or changed proven signature: pub fn activate(` 拒绝。
- `cargo xtask check --skip-python`：在提交后的干净工作树经 `heavy.sh` 运行，PASS，收据 `artifacts/validation/20261027T020342Z/summary.json`（SHA-256 `b7d55d3670ec06947bf3e4fcc210aea94676e501a9833a3df07800cd151175a5`；`git.head=dde1824…`，`dirty=false`），format／clippy-host／clippy-xtask／clippy-tools／test-host／test-tools／test-xtask／user-images／clippy-target／docs 十步退出码 0（2026-10-27T02:03:42Z–02:05:35Z）。同一工作树的首跑 `20261027T020102Z` 在 `user-images` 失败：新建的 `.venv` 缺少固定版本的 cmake 4.1.3（日志报 `No module named 'cmake'`；ninja 1.13.0 同样未安装）。从 `work/cpp-stdlib-tools` 中经摘要锁定的 wheel 离线安装后重跑；首跑收据一并保留。
- 完整 Python 主机测试（`unittest discover -s tests -t tests`，提交 `dde1824` 的干净树，643 s）：3,044 项，`FAILED (errors=1)`，唯一错误为 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`。`work/`、`artifacts/` 输入以 APFS clone 从主 checkout 复制（不含 70 GB 的 `work/higher-ranked-diagnosis`）；运行中途向 `.venv` 安装了上述 wheel，不改变受测源码树。证据（日志、检查器输出、两份收据及 `SHA256SUMS`）位于 system 工作树 `artifacts/drift-review/20261027T021500Z/`，`SHA256SUMS` 的 SHA-256 为 `2d822f3a32905b98681359f7bd93e0a899d45084acfb1ff46967f2f507faa67a`。
- `git diff --check` 通过；未运行 `--firmware`、QEMU、Pi 5、形式化 required／feature 门；`formal_acceptance=false` 不变。

## 未闭合范围

- `test_feature_gate` 错误与 feature REJECTED 保持，修复条件见上文；激活迁移的两入口精化、兼容定理、`quiesce_on`／生命周期／调用闭包仍 OPEN。
- 各审阅提出、本批未改的开放项：
  - `fault.rs::ABORT` 取 `diagnostic` 而非 `shared`，可由维护者另定；
  - Pi 5 内核模板的低地址映射未审，VA 0 故障前提只对 QEMU 有记录；
  - `fault::release` 固定偏移写入没有本地边界断言，增加断言属源码变更；
  - `parallel.rs` 约 146 行共享线程变化此前被 `e4abd3d` 机械重绑，本批只做 unsafe 站点复核，未做完整协议级复审；
  - architecture 复核的 `complete-context-switch` 论证没有描述 `0x54485204`／`05` 路径，依赖其限制转交 thread-cancel／thread-fault 清单；
  - storage 复核里 `send_packet` 的宿主证据从 PTY 换为恢复模拟，证据变弱，supervisor 不依赖它；
  - serial-policy Markdown 第 28–30 行关于 `user/mod.rs` 汇编宏的措辞早于本次漂移（`c13bd35`）；
  - 该清单仍绑定 Python 周期套件运行器，后续删除时须改绑。
- 回退：本批为一个提交；回退后五个文件恢复为 `7424704` 版本，三项检查器回到原 FAIL。

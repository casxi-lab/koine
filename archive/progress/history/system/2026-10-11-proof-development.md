# 2026-10-11：Lean 主线与功能证明开发流程落地

- 日期/时区：2026-10-11，America/Los_Angeles；下列 artifacts 时间戳使用 UTC。
- 对应任务：system/V05/T01–T02、system/V06/T00–T03；提供 system/V00/T03–T04 的实际状态连接证据。
- build：`docs/kernel-formal-roadmap@8f1a61d42a5ba10e8eba29dd575efa958aee5b2a` 加既有及本次未提交改动。
- system：`verify/lean-wait-refinement@cd84fa9b4304c9e1e13afef2c754921678ae86eb` 的证明候选工作树；不与持续发展的功能主库或固件等同。

## 已执行的规范与计划更新

用户明确采用 Lean 4 + Charon/Aeneas，并授权把形式化从功能提案和设计开始纳入开发、接入 REF-01–07 required、以真实等待功能跑通验收，并清理此前双工具比较工程。

build 已建立 [开发规范](../../../../docs/governance/proof-development.md)、[提案模板](../../../../templates/feature-proposal.md) 与 [SYS-WAIT-001](../../../docs/proposals/object-wait.md)，更新开发入口、架构和 ADR 的活动选型。独立 V06/T00–T03 管理规范、追踪、准入拒绝和真实等待实例；原 V/M ID、历史验证结果与实际剩余义务保持。

实际文档检查先通过 126 个 Markdown、745 个本地链接；加入本记录后通过 127 个 Markdown、752 个本地链接，均为 51 个锚点、22 个里程碑和 96 个任务。里程碑为 15 个 M 与 7 个 V；形式化任务为 35 项。空白检查 PASS；这些是文档一致性结果，不是源码证明或 CI 结果。独立审查已读开发规范、提案模板、实际等待提案与 V06 关闭条件，确认需求/范围、完成计数饱和语义以及 terminal+pending 的可达性边界；system/V06/T00 的规范交付关闭，执行任务分别等待实际收据。

## 比较工程的可恢复清理

system 已生成比较源码归档 `artifacts/formal/history-cleanup/20261012T044747.524511Z/comparison-sources.tar.gz`，manifest 保留 21 个原始源文件的逐文件哈希；归档 SHA-256 为 `5eaade26865da84279c95fe03539a28508a133e5a91fe876be3a7b3cafeec47b`。其目的为退出活动双后端比较；既有失败诊断、源码负例和统一对照收据保留原结论，不将 Verus 历史成绩改写为失败或未运行。

Lean 证明、固定工具适配和源码负例迁入正式技术目标后继续维护；历史对照 runner 不再作为新功能必须同步执行的第二套工具链。清理不授权删除已有运行证据、共享工具安装或无关工作树改动。

## system 技术落实

本地 required 门固定要求 `wait-core`、`thread-references`、`object-waits` 三个目标；新增目标引入时也不能通过从注册表删去该目标而绕过。`thread-references` 位于 `verification/references`，`scripts/verify-reference-refinement.py` 检查 REF-01–07、10 个固定公共定理与全部自有证明。`object-waits` 位于 `verification/object-waits`，检查 OW-01–08、35 个固定公共定理与全部自有证明。规定的义务到定理映射、实际声明、公理传递依赖与目标允许的公理子集都要一致，不能仅凭收据中的成功字符串验收。

`verification/development/features.json` 将 SYS-WAIT-001 的 WAIT-R01–08 映射到实际 Rust 入口、OW 义务、公共定理及需求依赖。`scripts/check-feature.py` 将元数据检查与完整执行分开：`check` 只产生 `METADATA_ONLY`；`run` 执行三目标完整 required 门、Rust 库测试、目标/ELF 构建和单 CPU QEMU 一次启动内的两轮等待集成周期，最后再次核对输入和证明收据。全部阶段完成前不得产生 `VERIFIED_SCOPED_FEATURE`。

提案先说明成功、失败、写集、所有输入以及外部前提；独立规格以这些功能需求为验收对象。实现证明连接实际 `Thread::new`、snapshot/apply、身份查找、三个 `ObjectPool` 等待方法与同包 wait core。错误返回要求全池不变；成功仅允许目标线程等待字段变化，complete 另饱和增加 `counters.wait_completions`。有限组合覆盖 begin→complete→take、重复完成/消费拒绝、旧代次拒绝和供给未耗尽时的再次 begin。方法精化方程不加入良构状态前提；不变式保持与终态不复活的条件另行登记，不能将 artificial terminal+pending 输入排除以美化实际行为。

出现证明失败时先区分功能缺陷与提取/工具缺陷。若实际 Rust 与已审查的预期行为冲突，应修复生产实现、补回归并重证受影响义务；若是工具问题，应修适配并保留源契约。本轮记录的工具修复未修改生产 Rust，未降低 REF 或 OW 契约。外部生命周期、调度器与共享等待注册表仍是需要后续证明的实现，不能充作已验证前提。

## 工具适配与可信边界

真实引用及等待切片复用已限定适用范围的 `Option<&mut T>::unwrap` 提取适配；对象等待还暴露 Aeneas 生成名冲突：全局 `P.Insts...` 与对象池 const generic `P` 同名，导致合法 Rust 提取后生成的 Lean 无法类型检查。新增补丁只将局部绑定重命名为 `P1`，不修改生产源码，不对生成 Lean 作事后文本修补。组合补丁为 `verification/object-waits/patches/option-unwrap-mut-and-prefix.patch`，使用独立工具安装保留先前引用证明的工具身份。

同一最小 generic Rust `map_err` 输入经旧/新实际工具分别提取，旧生成物因命名遮蔽失败，新生成物通过 Lean 类型检查；资格证据位于 `/private/tmp/casxi-aeneas-wait-names/naming-regression/receipt.json`。最终工具安装 manifest SHA-256 为 `1c9815d442fcb51cb522841c58c15f954a725390028e9bd9724de18862ce8ef7`，绑定补丁源、重建可执行文件、Lean 后端、导入 runtime 编译 sidecar 与命名回归。该结果是工具回归，不是已认证编译器变换。

完整证明与负例都绑定生产输入、LLBC、生成 Lean、自有证明、传递公理、运行命令和日志；聚合门绑定各目标收据与整个输入集合，并检查执行前后稳定性。提取必须使用固定的 full-MIR sysroot，不接受静默回退。其 `cfg(miri)`/MIR 配置与生产 Rust 执行的对应、rustc/Charon/Aeneas 翻译、标准库与 builtin 模型、Lean kernel 和工具产物来源仍在可信边界内。unwrap 修复的资格限定为实际借用无关 Thread 及已记录例型，不能外推任意嵌套引用。

实际源码负例先复制冻结输入，再改变 Rust 并重新提取、生成和类型检查，只有映射定理内部的语义拒绝才合格。提取错误、未知标识符、导入/类型错误、超时、资源错误与混合诊断都不是有效反例。REF 四类变异分别破坏代次查找、终态 retain 拒绝、加一算术、无关 exit 字段保持；OW 五类分别破坏代次查找、next-generation 写回、首个完成结果保持、完成计数加一、消费后清除记录。负例失败列表表示依赖映射，不声称每个下游定理都独立运行失败。

## 准入边界的独立审查与收紧

本地准入建立标为 `LEGACY_UNPROVED` 的原有实现快照；它保护未证明代码，不把旧代码变成已验收实现。仅已登记且全参数域有证明的具体函数体可进入后续完整证明流程；签名、声明、同文件其他函数、汇编、构建/生成输入与运行配置仍被保护。新增/删除输入、符号链接、磁盘上被 Git 忽略的运行源也不能绕过；改变受保护内容必须单独迁移证明范围和策略，不能更新旧哈希直接放行。

审查发现一处真实准入缺口：`Rights::contains` 与 `ObjectPool::thread_index` 现有定理只证明 requested rights=CONTROL，若允许任意修改辅助函数体，其他权限参数的行为可能变化而等待/引用证明仍绿。现已保留实际入口映射，但将两者标记 `frozen_partial`，其完整函数体字节保留在保护快照内；不能仅凭已证明调用方放开辅助函数全部用途。共享 `bump` 在 complete 的全输入方程及精确饱和计数定理中得到上下文覆盖，但尚未登记独立 helper 契约，因此也保守冻结。最终 17 个入口为 14 个 `fully_proved` 与 3 个 `frozen_partial`；缺失 body policy 直接拒绝。`thread_key_index` 的全域精化明确归属 `object-waits`/OW-01。

独立检查其余入口未发现类似参数域遗漏：retain/release、三个等待 wrappers、Thread 构造与转换、key lookup、wait-error 映射均有无额外前提的全输入方程；wait core 的投影保留生命周期、记录、结果和完整代次信息。`terminate_refines` 对任意状态成立，与需要不变式的终态不复活性质区分。此结论是审查结果，最终运行仍须固定输入重跑。

词法函数体检查进一步拒绝新属性/条件编译、unsafe/extern、不合格宏、嵌套声明、未登记泛型调用、间接调用形状及调用名集合变化；覆盖括号包裹调用 `(f)(x)` 及通过数组下标取得函数后调用的拒绝样例。它是保守语法辅助，不是完整 Rust 语义分析或调用图证明。语义复审记录绑定独立规格、投影、证明、工具 pin、所有目标、提取 harness 和准入策略哈希，变化即失效；该本地记录不认证审查者身份，也不能自动保证规格充分。

本轮工具/准入单测共 103 项通过：feature 23、formal 31、reference 35、object-waits 14。覆盖目标漏跑、映射弱化、公理子集、证据新鲜度、负例分类、受限辅助函数修改和缺失准入策略等。候选目标/ELF 构建、host/target clippy 已分别通过；这些检查和局部定理通过均不能代替最终完整 feature 收据。

## 中止记录与最终运行过程检查点

初次 feature 运行 `artifacts/formal/features/20261012T051558.598742Z-e9a86c` 在发现 CONTROL 参数域准入漏洞后被安全中止，收据状态为 `REJECTED`。当时 REF 正向与四个负例已完成，OW 正向的 88 个定理、35 个 required 定理已通过而五个负例尚未全部完成；保留部分证据但不作为 feature 接受，也不将中止解释为 Rust 语义定理失败。

收紧策略、重新审查和固定输入后，最终 fresh feature 运行于 UTC `20261012T053822.002663Z` 启动，输出为 `artifacts/formal/features/20261012T053822.002663Z-3f1cd9`。本段检查点时该运行尚无最终 feature 收据：wait-core 已通过；REF 完整收据 `artifacts/formal/references/20261012T053924.552686Z-9054ec88/receipt.json` 为 `VERIFIED_REFERENCE_REFINEMENT`，含 24 个定理、REF-01–07 与四个有效源码负例；OW 正向 88 个定理、35 个 required 已通过，五个负例仍进行中。此检查点不关闭 V05/T01–T02 或 V06/T01–T03，后续以完整收据补记最终结论。

## 最终完整验收

最终 feature 运行于 UTC `2026-10-12T05:38:22.088262Z` 开始、`2026-10-12T06:12:15.862625Z` 完成，返回码 0，结果为 `VERIFIED_SCOPED_FEATURE`。下表路径均以 system 工作树的 `artifacts/formal/` 为根；本轮已逐一读取并核对五份实际收据的 SHA-256。先前检查点中的进行中状态只描述当时，最终结论以本节为准。

| 收据 | 实际结果 | SHA-256 |
| --- | --- | --- |
| `features/20261012T053822.002663Z-3f1cd9/receipt.json` | `VERIFIED_SCOPED_FEATURE` | `759f9e549d57d5d4975c41410883426a34402c106e9621c72ea8b9e0c0f9a0a0` |
| `gates/20261012T053822.308712Z-a1968316/receipt.json` | `REQUIRED_TARGETS_VERIFIED` | `6296a66b3e335eb6b2bd0341eb183a00956d077d442ed89f35b0e144479c1fcc` |
| `runs/20261012T053822Z-69309012/receipt.json` | `VERIFIED_SCOPED_REFINEMENT` | `da09a98a3ce148536ff916e1963b286a6926c15141c86e04c06e7e4c9f7617e7` |
| `references/20261012T053924.552686Z-9054ec88/receipt.json` | `VERIFIED_REFERENCE_REFINEMENT` | `04bac6193143c597dae414253c06d5381fc21987b6666db3334537b95a4feada` |
| `object-waits/20261012T054959.881744Z-9cd6233f/receipt.json` | `VERIFIED_OBJECT_WAIT_REFINEMENT` | `dfb6ed60b5302b4cc812a6cbbeecb0960ee789463e9446234b257454083e361b` |

聚合门将三个目标均记为 `VERIFIED_SCOPED_REFINEMENT`：wait-core 36 个定理/13 项关键义务；REF 24 个自有定理、10 个 required、REF-01–07 和四个实际 Rust 负例；OW 88 个自有定理、35 个 required、OW-01–08 和五个实际 Rust 负例。REF 4/4、OW 5/5 均为 `EXPECTED_PROOF_REJECTION`，先完成提取与生成代码类型检查，再由固定映射的证明拒绝；不累计共享/重证定理为全内核覆盖数量。

feature 四阶段 `required-proofs`、`rust-host`、`target-build`、`qemu-waits` 均 exit 0。851 项 Rust 主机测试通过、0 failed，另外 6 项既有 Pi 5 固定 DTB/overlay fixture 测试被 ignored，本轮为 NOT RUN；不能记作 857 项通过。这六项是 firmware 输入 fixture 测试，不是已执行或未执行的真实板卡验收。103 项工具/准入单测、fmt、host/target clippy 和目标/ELF 构建分别通过。

单 CPU QEMU 为 `--runs 1 --cycles 2`，即一次启动内两个等待集成周期，结果 PASS；收据是 `artifacts/qemu-waits/20261012T060944.836871Z-virt/summary.json`，SHA-256 为 `0fdda5a258292a4de0686eab43d7541c0c3e715b6b4038ff0a0fcc9fb2ef894e`，对应 ELF SHA-256 为 `38cdabd08afd8ba8be61a0c6314f2065d908ef84634e7d01ec96fd35172234c9`。测试不扩大至共享等待注册表、调度器或弱内存的形式化证明；固定 icount 结果不换算真实硬件时延。

执行前后 831 项 feature 输入哈希一致；聚合收据和三个目标收据身份逐一匹配，完整门结束时重新验证。最终 system 空白检查通过，活动 docs/scripts/tests/verification 和 `.gitignore` 中无旧 Verus/比较入口；历史比较证据保留。21 文件归档的 manifest SHA-256 为 `19de6eb3d2b0a85740e66ec3fe47f7e9d7469326b026506b4b79f9e1dbf42e0e`，归档压缩包身份见前节。本地 JSON、审查记录和哈希都是可检查证据，不是认证签名或防篡改证明证书。

## 任务关闭与后续入口

按照原计划定义逐项对照，而不改变关闭条件：

| 范围 | 本轮验收结论 |
| --- | --- |
| `system/V00/T03` | COMPLETE/PASS；真实私有 Thread 初始化、实际 snapshot/apply、初始投影/不变式、双向往返及 frame 已由 OW-02 连接到生产表示。 |
| `system/V05/T01` | COMPLETE/PASS；REF required 接入、固定工具/模型资格、实际重新提取与全证明、门控负例、四个源码负例及前后输入稳定性通过。 |
| `system/V05/T02` | COMPLETE/PASS；同一 ObjectWait 工程重证实际 wait core、Thread/lookup/wrappers，逐操作精化与有限组合成立，没有以不同 namespace 的文字相似冒充类型连接。 |
| `system/V06/T01` | COMPLETE/PASS；WAIT-R01–08 的入口、义务、required 定理及依赖登记齐全，范围独立审查与遗漏/依赖/降级拒绝检查通过。 |
| `system/V06/T02` | COMPLETE/PASS；遗留未证明快照、14 个全域函数体和 3 个冻结辅助函数、复审失效、完整正常路径与拒绝负例形成可执行本地准入。 |
| `system/V06/T03` | COMPLETE/PASS；SYS-WAIT-001 的提案、规格、生产提取、证明/负例和适用 Rust/构建/QEMU 回归完成本地闭环。 |
| `system/V05`、`system/V06` | 所属任务分别完成，按既定局部资格/组合与本地流程范围记 COMPLETE/PASS；不自动关闭 V00 或任何 M 功能里程碑。 |

下一阶段优先推进 V00/T02 的干净 bootstrap、真实 CI 与远端准入；对 V00/T04 的任意 requested-rights/权限衰减另立明确契约后扩大证明，再推进 V00/T05 的分配、activate/quiesce/terminate/finish/reap 与完整 trace 闭包。共享等待按 V01/T02 扩展，V03/T06 的低层原语和 V04/T00 的机器语义探测并行准备。主库集成后的精确候选必须重新通过对应证明与普通回归；新功能继续从提案、义务、输入域和依赖开始，发现独立新范围则按滚动规则新增后续 V 编号。

最终 build 文档检查通过：127 个 Markdown、758 个本地链接、51 个锚点、22 个里程碑、96 个任务；`git diff --check` 通过。提案、开发规范和模板的已登记 SHA-256 均复核不变，本轮结果回填未改变它们的冻结内容。

## 本次验收的明确边界

本轮完整本地功能准入已通过；[当前状态](../../archive/system.md) 据最终收据关闭既定任务。有效初始化 Rust 值、单次串行独占和固定 64 位提取配置是已声明范围；任意泛型容量证明不等于分配/回收、完整对象生命周期、共享等待注册表、调度器、IRQ/SMP、弱内存、活性/公平性或时延证明。真实 CI、干净 bootstrap、远端分支保护、主库集成、硬件与二进制对应不因本轮本地工程获得验收。没有提交、推送或 Linear 同步。

## Lean 编辑器工程接入修复

用户在 VS Code 打开 `verification/references/RefProof/Arithmetic.lean` 时遇到 `unknown module prefix RefProof`，错误展示的模块搜索路径只有 Lean 标准库。复核发现，前次新增的 references 与 object-waits 正式证明目录没有对应的 Lake 编辑器工程；runner 自行准备生成模块、依赖和搜索路径，因此既有真实证明执行成功，不能据此推定直接打开源码的 IDE 接入也已完成。此前的 proof/feature 收据及 SHA-256 保留原始输入和验收范围，不改写为编辑器验收。

进一步核对确认，VS Code 实际使用的 elan Lean 4.31.0 `lean`/`lake` 二进制 SHA-256 与正式 pinned staging 工具一致，错误定位于工程发现和模块路径，未发现版本不匹配。两个新项目的传递依赖 lock 使用既有 wait 工程相同的固定 revisions；已有手写 Lean 证明文件与前次 gate 所绑哈希逐一一致。本次新增 Lake 配置、编辑器准备与文档，没有修改生产 Rust 或既有证明。

修复为两个目录分别增加 `lakefile.lean`、固定 `leanprover/lean4:v4.31.0` 的 `lean-toolchain`、依赖 lock manifest 与局部 `.gitignore`。Lake 显式声明 RefProof、ObjectWaitProof、WaitProof 以及对应生成模块；构建结果与生成源码放在隔离的 editor artifacts 目录。编辑器后端使用独立 clone，避免 Lake 更新、编译或依赖准备污染 required 门固定的工具/后端产物。

`verification/prepare-lean-editor.py` 已落实编辑器准备入口：从既有 aggregate gate 追溯到目标 leaf、baseline 和生成模块，核对收据身份以及当前 Rust、提取器和工具 pin 后，才准备对应的隔离后端与生成源。旧证明收据仅作为经过核验的输入来源；编辑器准备或模块搜索路径可用不等于重新通过所有 required 证明、源码负例或功能准入。下列本地 Lake/编辑器检查与正式准备器检查已实际完成；随后本轮冻结输入的完整 required 复验也完成，最终结果见下节。编辑器准备结果本身不作为完整证明准入收据。

### Lake 构建与 VS Code 实际检查点

references 的完整 `lake build` 返回码 0，报告 1727 个 jobs；object-waits 的完整构建返回码 0，报告 1736 个 jobs。这些数字是 Lake 构建任务数，包含依赖及编译步骤，不是独立定理数量，也不扩大既有证明范围。

该次 VS Code 打开的 `RefProof/Arithmetic.lean` 已实测为 0 errors，仅有 2 条既有 `unusedSimpArgs` warnings。单独重启 Lean server 时仍沿用旧工程缓存；执行 `Developer: Reload Window` 后识别到新增的嵌套 Lake 工程，`import RefProof.Spec` 正常，InfoView 已工作。system 文档已加入重新载入窗口的步骤。这是该次本地编辑器环境的实际验收，与后续正式准备器安装切换及完整 required 复验分开记录。

### 正式编辑器准备器检查点

`verification/prepare-lean-editor.py` 与 `tests/test_lean_editor.py` 已落盘，17 项输入链和独立缓存回归通过。实际默认 prepare 执行返回码 0，`artifacts/formal/editor/receipt.json` 状态为 `EDITOR_INPUTS_PREPARED`，明确 `formal_acceptance=false`；该收据只确认经过核验的编辑器输入已准备。

正式准备器使用新建的独立 CoW 后端 `/private/tmp/casxi-lean-editor-lueyomoc/backend`，校验 35509 个后端输入、267 个源码/配置输入以及 9 个依赖 Git pins。该隔离副本避免编辑器构建改变 required 门固定后端的编译缓存；输入链验证也不以单个旧收据状态代替 gate→leaf→baseline→generated 的身份及当前源码/工具检查。

该检查点时，切换到上述最终后端后的 Lake/UI 检查与最新完整 required 复验已启动而尚未得出最终结论。先前两个完整 Lake 构建和 VS Code 结果保留对应当时的编辑器环境，不自动继承为新安装切换验收；后续实际结果如下。

### 最终安装切换与 required 复验（2026-10-12）

最终独立后端切换后，`lake build RefProof.Arithmetic` 返回码 0（1722 jobs），`lake build ObjectWaitProof.Composition` 返回码 0（1732 jobs）；这里仍是构建任务数，不是定理数。再次进行 GUI 检查时机器已锁屏，没有解锁或重复执行 GUI 验收。因此仅保留前述 Reload Window 后 0 errors/2 warnings、导入与 InfoView 正常的历史 UI 结果，不宣称最终后端切换后再次通过实际 VS Code 检查。

最新完整 required 门已完成最终 `validate_gate_receipt` 复核，实际进程返回码 0，最终标准输出结果为 `REQUIRED_TARGETS_VERIFIED`。运行收据记录 UTC 开始时间 `2026-10-12T06:49:26.777201Z`、`finished_utc` 为 `2026-10-12T07:31:26.439716Z`；进程在该收据字段记录之后完成最终证据复核并退出，不能将 `finished_utc` 直接等同实际退出时刻。续作记录日期为 2026-10-12（America/Los_Angeles）；运行原始输出保存在 `/private/tmp/casxi-editor-required-gate.log`。

下表路径以 system 工作树 `artifacts/formal/` 为根，四份实际收据已逐一读回核对 SHA-256：

| 收据 | 实际结果 | SHA-256 |
| --- | --- | --- |
| `gates/20261012T064926.777201Z-7e33fef4/receipt.json` | `REQUIRED_TARGETS_VERIFIED` | `bb8a03cfde93b62ee865b320287efe45316080042b6754932b4f8cf352e4e1eb` |
| `runs/20261012T064927Z-dbcdf947/receipt.json` | `VERIFIED_SCOPED_REFINEMENT` | `6ec85c7bf954e9732767eaae6c9032cc42f595da9098c1f3d7c3d0effe9a5dc1` |
| `references/20261012T065120.213849Z-3032f1e5/receipt.json` | `VERIFIED_REFERENCE_REFINEMENT` | `52595d0785ec29dc8259f0f93078aa16275f81562d698e81dfe35334f9648cc3` |
| `object-waits/20261012T071325.386165Z-46c5ea03/receipt.json` | `VERIFIED_OBJECT_WAIT_REFINEMENT` | `175b8cd1f8cc225e599b10d96da1c205716e28b922149b0c72a22a4bb6086f4a` |

三个 required 目标正常证明、REF-01–07 与四个 Rust 负例、OW-01–08 与五个 Rust 负例均通过；九个负例均为 `EXPECTED_PROOF_REJECTION`。聚合门的执行前后源码哈希一致，`whole_kernel_proved=false`。收据验收包括最终证据身份复核，不能仅看文件已生成或叶证明已结束。

本轮范围为准备器 17 项回归、本地 Lake/编辑器接入与完整 required 重跑；没有再次执行完整 feature runtime 门、Rust 全量运行回归或 QEMU。先前 `VERIFIED_SCOPED_FEATURE`、851 passed/6 ignored 和一次 QEMU 启动内两个周期的成绩仅是对应历史输入的已验收事实，不能当作编辑器配置变更后的新完整功能门。原 feature 收据及 SHA-256 不变，当前新增的接受结论限于本节明确的本地修复与 required 证明范围。

本次是已采用 Lean 路线的本地开发可用性修复，不新增 V 编号，不改变冻结的提案、开发规范或模板，也不关闭 V00/T02 的干净 bootstrap、真实 CI 或远端保护义务。历史证明边界、未证明的生产实现、硬件/SMP/二进制义务保持原状。

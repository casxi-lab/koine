# REF 完整源码入口与当前精化验证

本批接续 [合格工具与当前源码提取](2026-10-17-qualified-group-stop-tools.md)，修复 REF 旧入口遗漏 `crate::smp` 依赖的问题。system 提交 `cbf1da5c6cf1da7bc649e5a4768eae9cd080ddbd` 已推送到 `feat/shared-group-stop` 并精确回读；完整 REF runner 与正式聚合回读均真实退出 0。共享组功能仍为 **RUNTIME_VALIDATED_FORMAL_OPEN**。

## 源码边界与不变契约

只修改 REF runner、validator、两份 REF 测试、formal gate 测试夹具及英文技术说明，共六个文件。快照现在保留完整 `src` 的 683 个普通文件，包括 656 个 objects 目录外文件、32 个非 Rust 文件；拒绝符号链接和特殊文件。Charon 直接编译快照中原始 `src/lib.rs`，绑定精确路径、字节及命令；LLBC 必须显式 `has_errors=false`，本地文件 ID、源码内容、声明位置、两个实际根和透明依赖均须一致。四个变异保留同一完整清单，只执行各自唯一的一次指定字节替换。

独立语义复核确认，相对原 REF 提交 `cb2a8d7e1568293e42b00328a0afe614d2ec8889`，契约、proof manifest 与六份 Lean 文件共八份原件未变，retain/release 实现也逐字相同。完整 record update 与整个池 equality 仍覆盖新增的 active 数组和 next_activation；没有增加 owner、CPU 或序号前提，没有改用旧表示的投影。未修改生产、targets、policy 或封存工具输入；更大的编译清单不扩大 REF 的语义范围。

适用宿主检查为 runner 34、refinement 32、formal gate 41，共 107 项通过；独立审查另复跑前两组共 66 项，也通过，这不是新增 66 个用例。审查记录区分真实会话输出的观察转录与自动收据。协调记录通过 `check-docs.py` 与空白检查后提交。`src` 与运行候选 `bfabae9` 未变，本批不新增 Rust 或 QEMU 执行数量。

## 真实当前源码结果

运行位于 system `shared-group-stop/artifacts/formal/references/20261017-full-source-qualified/`，使用已封存安装及其精确 SHA。顶层状态为 `VERIFIED_REFERENCE_REFINEMENT`，来源提交为上述候选。

- 基线：`VERIFIED`，14 个命令退出 0；七个阶段成功，REF-01–07 完整通过，原有 24 项定理的实际公理集合仅含 `propext`、`Classical.choice`、`Quot.sound`。683 份生产输入及 39 份顶层证明输入前后一致。
- 四个真实源码负控：全部 `EXPECTED_PROOF_REJECTION`。每项均先完成 Charon、Aeneas 和生成 Lean 编译，再由冻结原证明拒绝；末尾稳定性通过，负控完成声明为空。
- 独立复核：完整源码与唯一变异、入口和 LLBC、原证明字节、实际错误位置及公理边界逐项核对；没有将工具／类型错误当作有效反例。

| 负控 | 指定缺陷 | 首个实际拒绝 |
| --- | --- | --- |
| NEG-01 | 完整 key 检查遗漏 generation | `RefProof.thread_index_refines` |
| NEG-02 | 允许 Dead 线程 retain | `RefProof.retain_refines` |
| NEG-03 | checked increment 从 1 改为 2 | `RefProof.retain_refines` |
| NEG-04 | 成功 retain 同时清空无关 exit 字段 | `RefProof.retain_refines` |

收据中的失败义务映射包含下游依赖标签，不声称全部后续定理都分别执行并失败。REF 保持 generic P/T、64-bit usize、所有类型合法池状态／句柄和独占顺序访问范围，不证明激活、完整生命周期、调用者、SMP、弱内存、机器码或硬件。

## 证据与聚合回读

下表相对 system `shared-group-stop`：

| 产物 | SHA-256 |
| --- | --- |
| `artifacts/formal/reference-continuation/20261017-full-source-qualified/summary.json` | `1217597dd277fa1ba81373ecfad6377477da3b226b89ebd650d7a3b5333afb7e` |
| 同目录 `validation.json` | `6abe5653fdaaf3ddb92d12e0b79cf857693a2be9cc0d41cca04fee216d49a6be` |
| `artifacts/formal/references/20261017-full-source-qualified/receipt.json` | `54b5337c872e5b317fe3b69404bc89cc791dd0bb913467dffa642b10a5111f62` |
| 同目录 `baseline/receipt.json` | `55650c1ad04fdfaaa8e263df8be881a75b6852e6cb9e420637e169cf3745f12e` |
| `artifacts/formal/reference-continuation/20261017-full-source-qualified/driver.json` | `f63968b10bcbf6854ba0da032c1db147f04c49c12a207fd49eedf062d85ae4f7` |
| `artifacts/formal/reference-continuation/20261017-source-boundary-review/summary.json` | `db967281d793109586dab89538241f01c3c9e69b21810eb6623a9ef9908919ac` |
| `artifacts/formal/reference-continuation/20261017-semantic-review/summary.json` | `0c01b73e17b42af627dabdf1ff9c612ee277a643595bd654c485ca75ccf9d788` |
| `artifacts/formal/reference-continuation/20261017-metadata-checks/receipt.json` | `37f70079e39b7f7a9e8feae9fb7c600a3893caa9d60d5e9044d609550572cae4` |

正式 validator 回读状态为 `VALIDATED`，真实退出 0，返回 `VERIFIED_SCOPED_REFINEMENT`、24 项定理、REF-01–07 和四个负控。聚合 summary 绑定 11 份工具、运行和独立审查产物；工作树前后 clean。运行产物的 3,579 个文件与 890 个目录通过私有权限检查，分别为 0600／0700。原失败、当前源码快照、各私有 backend 和原始日志均保留；归档 JSON 不能充当可移植证明证书。

## 保留的门与下一步

当前候选重新执行 formal 元数据检查为 `METADATA_ONLY`，退出 0；feature 元数据检查退出 1，仍为 `Ambiguous or changed proven signature: pub fn activate(`。首次受限环境无法建立本地进程控制 socket 的失败输出保留，之后实际执行结果单独记录。

本批没有重跑完整 required 聚合或完整 feature admission；最近完整 required 是 `5b557a65` 上的拒绝记录，object-waits 当时在旧 REF 失败后未运行。本批修复并重新验证 REF 组件，不把它外推成完整 required 通过。下一步修复 OW 的实际源码入口并分别处理初始化表示与激活语义迁移；原契约、全输入域、完整 frame 和真实负控仍须保留。工具 lifetime 等未支持边界继续单独修复和重新资格测试。

15 个共享组父义务与六个激活子依赖仍全部 OPEN，M08 未完成。M07/T00、M14/T00 继续在另一工作线并行且未完成，最终生态范围不缩减。本批没有 main 合并、硬件操作或 Linear 同步。

后继批次见 [OW 完整源码入口与初始化叶子证明](2026-10-17-object-wait-source-closure.md)：分别记录当前 OW 工具失败、初始化叶子检查及仍开放的兼容／负控／正式门，不改变本页 REF 的限定验收结论。

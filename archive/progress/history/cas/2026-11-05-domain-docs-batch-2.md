# 2026-11-05 CAS 功能域文档第二批

负责人 2026-10-29 的决定 5（见 [第七批记录](2026-10-27-wave-seven.md#2026-10-29-至-2026-10-31-的其余决定)）把功能域文档第二批交给 F01–F03 的会话，记为第七批的线 6：系数域、函数注册表与数值求值器三份契约从 casxi-cas 的 `docs/conventions/` 迁到 `docs/domains/cross-cutting/<组件>/`，与第一批一样各有 `contract.md`、`requirements.md`、`specification.md` 与 `proof.md`；本仓库的 [CAS-FIELD-001](../../../docs/proposals/cas-coefficient-fields.md)、[CAS-FUNC-001](../../../docs/proposals/cas-function-registry.md) 与 [CAS-NUM-001](../../../docs/proposals/cas-numerical-evaluation.md) 原地缩为记录；同时处理 [第一批记录](2026-10-22-domain-docs-batch-1.md#待处理事项) 待处理事项第 3 项的清单。按负责人 2026-11-03 的决定 21，casxi-cas 一侧分两个 PR 合并：PR #75 迁移契约并写出需求页与规格页，第二个 PR 写出证明路径并完成其余各步；本仓库的分支在第二个 PR 合并之后合并。工作自 2026-10-29 至 2026-11-05（America/Los_Angeles），本记录按完成日期命名。

## 范围

- casxi-cas 第一个 PR：工作树 `worktrees/casxi-cas/domains-batch2`，分支 `docs/domains-batch2`，自 `main@9e4f430`（树 `e8e961e`，与步骤 0 的投影基准 `954a343` 同树），先后变基到 `main@773f877`（PR #71）、`main@29226d1`（PR #72）、`main@e367628`（PR #73）与 `main@bc5e9de`（PR #74），每次变基前的顶端保留为本地分支（`docs/domains-batch2-f4323f3`、`-0a34058`、`-e20f245`、`-f3c1e33`，清理后只留最后一个）；28 个提交，顶端 `a871916`，经 [PR #75](https://github.com/erthoaers/casxi-cas/pull/75) 以合并提交 `26b9eb2` 进入 `main`（2026-11-04T06:45:21Z，父提交 `bc5e9de` 与 `a871916`，树与检查过的 `a871916` 相同）。
- casxi-cas 第二个 PR：同一工作树中的分支 `docs/domains-batch2-proofs`，自 `main@26b9eb2`。各单元在 `artifacts/casxi-cas/scratch/D6-units/<单元>` 的临时工作树中写成（分支 `d6u/<单元>`），分三次拣选集成（集成后的顶端依次为 `f1e34cd`、`4465ea4`、`1e8a842`），之后变基到 `main@813b296`（PR #76，检查加速的修复栈，与本线没有共同的文件）并并入集成审查要求的修改；评审与完整检查所在的头部为 `383712c`（树 `455ef5a`），9 个提交；经 [PR #77](https://github.com/erthoaers/casxi-cas/pull/77) 以合并提交 `e7ffc72` 进入 `main`（2026-11-05T18:37:32Z，父提交 `813b296` 与 `383712c`，树与检查过的 `383712c` 相同）。
- 本仓库：工作树 `worktrees/casxi-build/domains-batch-2`，分支 `docs/cas-domains-batch-2`，自 `main@0581d0f`；B1–B5 在 `artifacts/casxi-cas/scratch/D6-build-units/` 的临时工作树中写成（分支 `d6b/B1`–`d6b/B5`），集成后变基到 `main@e222680`（变基前的顶端保留为本地分支 `docs/cas-domains-batch-2-f3c8e9b`，集成审查之后改写前的顶端保留为 `docs/cas-domains-batch-2-8321ef1`）。
- 方式：按方案修订版 3 由作者代理分单元编写，审查者不参与所审单元的编写，修改由另一代理按意见进行，再由独立复核者复核，直到接受；纯移动、改写与新写分开提交，改写提交的句子映射逐条可重放。重任务经项目组 `artifacts/casxi-cas/locks/heavy.sh` 限流，完整检查用 `--front --need 2` 并设 `CASXI_CAS_FORMAL_CACHE`，不复用。方案、负责人决定的原文、检查点 K1 的简报、各单元与各轮审查的原始报告、映射与核验脚本都在本机项目组目录，不入库：方案 `artifacts/casxi-cas/scratch/D6-plan/PLAN-v3.md`，负责人决定 `artifacts/casxi-cas/handoff/2026-10-27-wave7/owner-decisions-2026-10-28.md`，K1 简报与各报告在 `artifacts/casxi-cas/handoff/2026-11-01-domains-batch2/`（第二个 PR 与本仓库各单元的在其 `next-pr/` 下，映射在其 `maps/` 下），进度在同一目录的 `STATUS.md`，脚本在 `artifacts/casxi-cas/scratch/D6-batch2/bin/`。

## 负责人的决定

决定 1–4、6、7 与 14–19 属于第七批的其他线，见 [第七批记录](2026-10-27-wave-seven.md#负责人的决定)；本批依据的决定 5 与检查点 K1 的决定 20 也记在那里（[2026-10-29 至 2026-10-31 的其余决定](2026-10-27-wave-seven.md#2026-10-29-至-2026-10-31-的其余决定) 与 [2026-11-01 的决定](2026-10-27-wave-seven.md#2026-11-01-的决定)）。下面是第七批记录没有复述的决定 8–13 与 21–24，编号与原文件相同，时间为 America/Los_Angeles。

2026-10-29 约 18:00，对线 6 方案的待答问题：

8. 三份契约 Specification correspondence 一节中的证明目标内容（`Casxi.Proofs` 的定理表、变异表、验证集之外的槽）拆到 `proof.md`，不随整节留在 `specification.md`。
   - 执行：整块的目标内容以纯移动移到 `proof.md`（casxi-cas `97b17f6`、`43f32ca`、`339470c`），混合块按句、必要时按从句拆开（`c615e58`、`6aaf1a0`、`b019059`）；每块的归类与理由先由步骤 0 的归类表列出，经两路独立核对。
9. 三份契约这次一并重排为 `contract.md` 的结构规则（含测试义务一节、Extraction 改为 Extractability 等），同步改源码注释、`targets.json` 说明与相关链接。
   - 执行：先按最终的次序与标题层级逐字节重排（`55d451b`、`c0af1c2`、`2856dc6`），再改标题，新增函数注册表的 Terms 与函数注册表、数值求值器的 Testing obligations，改引言，并逐处改写点名旧标题的链接文字、标签与注释（`52ba7c6`、`7a6e5e9`、`a51e9c9`）。
10. 线 4 未通过审查时，等它合并后再迁移系数域（不按版本 3 先迁）。
    - 执行：线 4 随第二列车合并（casxi-cas `9e4f430`）之后本线才开工，这一项没有用上。
11. 功能文档 Verification 一节中叙述第二批目标证明的大段文字，这次一并缩为摘要并链接 `proof.md`（同第一批对 `context.md` 与 `errors.md` 的做法）。
    - 执行：第二个 PR 的三个提交缩写九份功能文档（`4be709d`、`70a73a8`、`968fd03`）；每句删去的文字都对出它在 `proof.md` 中的去处，缺的由同一提交补进 `proof.md`；不缩写的范围见下文“执行中的决定”。

2026-10-29 约 20:00，对方案修订版的待答问题：

12. 系数域契约 Extraction 一节中各证明目标的叙述（约 280 行：登记的根、切断点、改写理由）也移到 `proof.md`；契约的 Extractability 只保留可提取写法的规则本身；引用它的源码注释与 `targets.json` 说明改指 `proof.md`。
    - 执行：按内容理解，两份改写清单也移走（检查点 K1 选 (A)），纯移动约 389 行（`4c23061`）；“约 280 行”是 `main` 上整节的大小。引用它的注释与说明见下文的所指表。
13. 函数注册表与数值求值器契约新增测试义务一节时，只把 Decision criteria 与 Changing existing kernels 中要求测试的句子移入，数据与流程规则留在原处。
    - 执行：函数注册表只移入判定标准第 1 条的完备性测试一句与第 5 条的一致性测试一句及其清单，数值求值器只移入 Differential tests、Data 与 Evidence 三条并加一句列明的引导句；Decision criteria 与 Changing existing kernels 仍是二级规则节，锚点不变（`7a6e5e9`、`a51e9c9`）。

同一答复的其余待答项按方案的默认做法：`roots-and-quadrature.md` 与 `limits-series-sums.md` 不缩写，`functions.md` 中第一批的 rewrite-matcher 叙述保留；按决定 5，cas/0.5/F01/T06–T08、cas/0.5/V04/T02、cas/0.5/V02/T03 与下一批 F02、F03 任务在线 6 合并之前不开工；计划中的目标名在步骤 0 之后、P1 之前列给负责人确认（即检查点 K1，决定 20）。

2026-11-03，PR #75 合并之前：

21. 线 6 做完 A2 就先合并，A3、R4、E1、S2、X1 与 casxi-build 的 B1–B7 留给下一个 PR；冻结（决定 5）在线 6 全部完成前不解除。
    - 执行：PR #75 包含纯移动、改写与 `requirements.md`、`specification.md` 的写作；`proof.md` 的其余部分、功能文档的缩写、Lean 文档、规则页与文档检查的新规则由第二个 PR 交付；本仓库的分支在第二个 PR 合并之后合并，冻结随之解除。
22. 合并时三份 `proof.md` 中 “To be written.” 的占位（A3 的部分）照留，PR 正文写明由下一个 PR 补上。
    - 执行：PR #75 合并时三份 `proof.md` 共有 36 行占位；第二个 PR 写出全部内容，第二批的文档中不再有这一占位。
23. S2 未做，规则页（`docs/domains/README.md`、`docs/conventions/documentation.md`、`cross-cutting/README.md`）中关于契约位置的旧说法作为过渡状态接受，PR 正文写明。
    - 执行：第二个 PR 的 `136a6e7` 删去这些过渡说法，写明九个横切组件都有自己的目录。
24. R2c 因 `main` 的 `cb679af`（PR #74）已定义并链接 Binary64 槽而丢弃；它原要关闭的 casxi-build 项（第一批待处理 4、CAS-FLOAT-001 L227、状态页下一步 5）在 B6/B7 中以 `cb679af` 为依据关闭。FR 文档中 Binary64 槽的三处旧说法（requirements、specification、proof）在 A3 中改正。
    - 执行：见下文“Binary64 槽与 R2c 的撤下”；三处旧说法由第二个 PR 的 `2b657a5` 改正。

## 交付

### casxi-cas：PR #75

28 个提交，基于 `bc5e9de`（括号中为方案的单元名）：

- 纯移动（逐字节，只换链接路径、锚点与列明的文字）：三份契约以 `git mv` 移入组件目录，改写全部链接与纯文本路径，加 `Documents` 行（P1，`56adce0`）；Specification correspondence 一节移入各自的 `specification.md`，成为 Contract correspondence（P2a–c，`e71214e`、`7c8c9e7`、`25a5362`）；其中整块的证明目标内容移到 `proof.md`（P3a–c，`97b17f6`、`43f32ca`、`339470c`）；系数域 Extraction 的目标叙述（P3d，`4c23061`）与数值求值器 Extractability 的目标叙述（P3e，`29a1752`）移到 `proof.md` 的目标小节；契约按最终的次序与标题层级重排（P4a–c，`55d451b`、`c0af1c2`、`2856dc6`）。
- 改写（提交信息带标题与锚点对照表）：契约的最终形状（R1a–c，`52ba7c6`、`7a6e5e9`、`a51e9c9`）；移入文字的指代（R2a，`19180ab`）与第一批记录待处理事项 3 的两条规则指针（R2b，`3d02c50`）；混合块按句拆分（R3a–c，`c615e58`、`6aaf1a0`、`b019059`）。
- 新写：三个组件的 `requirements.md`（系数域 `3869436` 与 `20184a0`，函数注册表 `6fce5eb`，数值求值器 `2836f9f`）与 `specification.md` 的其余部分（位宽、Model、设计决定、需求对应与依赖；系数域 `8b1de17` 与 `2b2693b`，函数注册表 `b0f20ef`，数值求值器 `a871916`），由三份提案的需求表与“独立规格与设计”各节译出。

`proof.md` 在这个 PR 中是大纲，各节以 “To be written.” 占位（决定 22），规则页中契约位置的旧说法暂留（决定 23）。

### casxi-cas：第二个 PR

9 个提交，基于 `813b296`：

- `75598bf`（C7e）、`2b657a5`（A3-FR）、`86ca5b1`（A3-NE）：三份 `proof.md` 的其余部分，即影响闭包与各目标小节、可信边界、未闭合依赖、变异（含检查点 K1 确认的 38 个计划变异 ID：系数域 12、函数注册表 2、数值求值器 24）、资格与未证明的部分；地基组件表 V02–V04 三行的 32 项首要定理与主要提取风险都在 `proof.md` 中有去处。C7e 另在系数域 `requirements.md` 中为 FLD-R01 与 FLD-R12 的 Proof path 补上 `prime-field` 的义务；A3-FR 改正函数注册表 Binary64 槽的三处旧说法（决定 24）。
- `4be709d`（R4a）、`70a73a8`（R4b）、`968fd03`（R4c）：九份功能文档的 Verification 一节缩为摘要并链接 `proof.md` 的目标小节，测试、定理清单与受信假设保留（决定 11）；删去的 82、24 与 13 句各对出去处。
- `1f559df`（E1）：Lean 规格模块与三个证明模块的文档注释按路径点名组件文档，`DenseGcd` 不再引用规格版本，第一批组件文档中点名第二批目标处补上 `proof.md` 的链接；集成审查之后另把第一批两处 Dependencies 链接由系数域 `contract.md` 改指 `specification.md`（只改链接）。
- `136a6e7`（S2）：规则页与索引写明每个地基组件都有自己的目录。
- `383712c`（X1）：`cargo xtask docs check` 新增 D9（规划编号的检查扩到 `src/`、`tests/`、`benches/` 的 Rust 注释、`verification/` 下的 Lean 注释与 `targets.json` 的说明）、D9b（这些位置写出的 `docs/...md` 路径必须存在）与 D10（`targets.json` 的每个规格模块与目标恰由一个组件的元数据认领：模块在 `specification.md`，目标在 `proof.md`），带测试；`docs/conventions/documentation.md` 的 Tooling 一节写明这三条；binary64 与集合值的 `specification.md` 补上此前没有认领的三个模块。

### 本仓库

- 三份提案原地缩为记录，保留路径与一级标题，删去的各节都已在 casxi-cas 或记录中有去处；全文固定在 `0581d0f`：CAS-FIELD-001（`67f0c25`）、CAS-FUNC-001（`12b7983`）、CAS-NUM-001（`6dd1f16`）。
- 记录检查要求每份 `docs/proposals/cas-*.md` 都是记录（`8d833af`，`scripts/check_cas_records.py` 与 `scripts/test_cas_records.py`）。
- [ADR-0012](../../../../docs/decisions/0012-cas-domain-documents.md)、[CAS 证明驱动开发规范](../../../docs/governance/cas-proof-development.md)、[CAS 文档与测试约定](../../../docs/governance/cas-documentation-and-testing.md) 与 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md) 的地基组件表（`4559e80`）。
- 研究文档、0.5 阶段计划、CAS-FLOAT-001 与工作区页中的旧路径与已有定论的状态（`eaa8e46`）；[0.5 阶段状态](../../archive/cas-0.5.md) 的冻结解除与旧路径（`d3573b1`）；本记录与各处指向它的链接。

## 审查与验证

### PR #75

- 工具：核验与改写脚本先经植入故障的自测，再由没有写它们的审查者审查（两组脚本各四轮），定稿后固定哈希；已知的漏检分配给各审查视角人工覆盖。
- 纯移动：`verbatim.py` 逐字节核对每个提交，只允许列明的非逐字行，另有一名审查者读所指；P1、P3e 与 P4a 各经一轮修订后接受。
- 改写：句子映射逐条重放，审查者阅读其中的判断条目，契约语义另由一名审查者读（R1 与 R2）；R1a 经两轮、R1b 经一轮修订，其余首轮接受；R2c 撤下。
- 新写：由提案原文与 casxi-cas 文本中英对照审查（L2b）并核对链接与规则（L3）；C7a、C7b、C7c、A1-FR、A1-NE、A2-FR 各经一轮修订，C7d 与 A2-NE 各经两轮修订后接受。
- 变基：四次变基各经逐字节与链接的独立核验，到 `bc5e9de` 时另有一次语义核验，提出合并前的四项待决定（负责人决定 21–24）；最后一次变基时按最终基线改正了全部提交信息中过时的行号。
- 完整检查：合并前在头部 `a871916` 上运行 `heavy.sh --front --need 2 cargo xtask check --slow` 并通过。检查摘要为该工作树的 `artifacts/validation/20261104T050612Z/summary.json`（SHA-256 `c92cf308c8e2df30feecd2c0cb4d2573b6d7eb6363a1e44454c505058455263c`）；门运行 `20261104T050642Z`，fresh，`REQUIRED_TARGETS_VERIFIED`，20 个目标，418 个变异全部被拒绝，收据 SHA-256 `dbb268904b27b130f13b126652f52df7c1a79f452eb27848eef2afacb2813a21`，`formal receipt` 为 CURRENT (fresh)；结果库 `formal cache: 8 published, 14 held already, 0 withheld`；影子比对 `cache.shadow` 为 compared 14、agreed 14、没有不一致，base_rounds 13，mutants 281，即 14 个单元全部一致，含 13 个基础轮与 281 个变异结论；`guard_shadow` 为 eligible 227、equal 227；`line_shadow` 与 `m1_shadow` 没有可比较的项（都为 0）。检查加速会话把摘要与收据克隆到 `artifacts/casxi-cas/scratch/check-speed/final/base-26b9eb2/`，作为影子期第一次计入的完整检查；门运行目录随后删去中间产物，收据与日志保留。

### 第二个 PR

- 单元审查：C7e、A3-FR 与 A3-NE 由 L2b 逐项核对提案原文与 `proof.md` 的对应及 B5 清单的落点，由 L3 核对链接与规则（C7e 与 A3-FR 各三轮，A3-NE 两轮）；R4a、R4b 与 R4c 由 L4 逐行签字（82、24 与 13 行，每行是删去的句子、去处的引文、类别与缺失的词项），另有 L3（R4a 与 R4b 各三轮，R4c 两轮）；E1（L2 与 L3 各一轮）、S2（L2 与 L3 各两轮）与 X1（代码与 L3 各一轮）。每个单元最后一轮都接受，只留细项。
- 集成：三次拣选的每个补丁都与其被接受的单元提交相同。集成审查 L7 第一轮（头部 `1e8a842`）不接受：`main` 已前进到 `813b296`（阻塞）；另有五项应改：FLD-R01 与 FLD-R12 的 Proof path 没有点名 `prime-field` 的义务，第一批两处 Dependencies 链接所指不对，两个提交的信息，全局映射不在 `maps/` 下，以及本仓库 CAS-FIELD-001 中两个计划变异的归属。修改轮变基到 `813b296`，改前三项（文件改动共 3 个文件，+10 −3）并补上全局映射；L7 第二、三轮在 `383712c` 上接受，只剩本仓库一侧的那一项（见下文“计划变异归属的两处偏离”）。后两轮验收运行（`383712c`）中，实质性的判据都在头部成立；标为阻塞的四项是验收命令按两个 PR 的拆分或冻结工具的已知限度写成，由 L7 认可的四条重述代替（见下文“PR 正文的四条重述”）；第一轮（`1e8a842`）的四项阻塞中三项属同一类，另一项是 `main` 已前进，由变基解决。
- 检查（头部 `383712c`）：`heavy.sh --short cargo test --locked -p xtask` 405 项通过；`cargo xtask docs check` 通过（50 份功能文档、19 个域、9 个组件；D9、D9b 与 D10 在其中运行，26 个规格模块与 20 个目标各恰被认领一次）；`cargo xtask formal check` 为 METADATA_ONLY；`git diff --check` 与 `cargo fmt --check` 干净；旧路径、提案 ID、规划编号、占位与新增汉字的搜索都为 0；三份契约的全局句子映射由 `bc5e9de` 合成到头部，2849 个基准单元各有一个去处，只有列明的 3 处上下文副本。
- 完整检查：合并前在头部 `383712c` 上运行 `heavy.sh --front --need 2 cargo xtask check --slow`（设 `CASXI_CAS_FORMAL_CACHE`，不复用）：检查摘要为该工作树的 `artifacts/validation/20261105T164240Z/summary.json`（SHA-256 `d750c4e740c22ace518d29d0d61ad360cacb8d21b9441b1237156a4e0635c40e`，schema 2，十二步都通过，头部 `383712c`，`dirty` 为 false）；门运行 `20261105T164245Z`，fresh，`REQUIRED_TARGETS_VERIFIED`，`jobs` 2，20 个目标，418 个变异全部被拒绝，资格回归 112 例 QUALIFIED，收据 SHA-256 `3d0b83eaaef4ec22264c9f612ba4be2576807e33048b06e7fde2843cfc0412b6`，`formal receipt` 为 CURRENT (fresh)，收据所列的 722 个输入文件与合并提交 `e7ffc72` 中的逐个相同；结果库 `formal cache: 22 published, 0 held already, 0 withheld`；影子比对没有可比较的条目（影子计数都是 0）：`cache.shadow` 的 compared、agreed、base_rounds 与 mutants，`guard_shadow` 与 `line_shadow` 的 eligible 与 equal，`m1_shadow` 的 compared 与 equal 都为 0。原因是结果库中没有与这次同键的条目：PR #76 的检查（`00240ea`）在同一 runner 下发布了 22 个条目，但这次检查的工具路径经 `~/Documents/Repository` 的符号链接写出，那次写作 `/Volumes/Repository`（同一目录），每个键的 `PATH` 与 `RUSTUP_HOME` 分量作为字符串不同，全局键与 22 个单元的键和 pre-key 都与那次不同；E1（`1f559df`）改的 14 个 Lean 文件的文档注释另改变了规格键与 20 个目标中 13 个目标键的 Lean 输入；X1 改的 `xtask/src/domains.rs` 是收据的输入（见下文“文档检查是收据的输入”），不是复用键的输入。修复栈记录的 [影子期](2026-11-05-check-speed-fixes.md#影子期) 把这次检查列为 PR #76 之后下一次计入的检查；它没有增加比较过的变异结论与基础轮。

### 本仓库

- B1–B3 由 L3（链接与规则）与 L5（记录缩写）审查：`record_keep.py` 核对保留节除列明修改外逐字节不变，审查者核对每个删去的章节都有去处、需求索引与证明目标映射与 casxi-cas 一致；B1 两种视角各三轮，B2 各两轮，B3 各三轮，最后一轮接受。B4 与 B5 的 L3 各一轮接受。
- 集成与统一：变基到 `main@e222680`，统一三份记录的迁移说明、迁移中的决定、原提案的验收规则与原提案各节的去处，处理各轮细项；L3 与 L5 各两轮，修改轮处理 L5 第一轮的三项应改（CAS-FUNC-001 中改指验收规则的一处、CAS-NUM-001 决定表没有注明 casxi-cas 提交、CAS-FUNC-001 中 `items` 的需求编号）后接受。
- 集成审查之后：按 L7 留给本仓库的应改项改 CAS-FIELD-001，按 casxi-cas `383712c` 重新核对并对齐三份记录的需求编号（见下文“需求编号的约定”），在三份记录与工作区页中写出第二个 PR 的提交与合并，CAS-NUM-001 补上计划变异归属待确认一项，统一 CAS-FUNC-001 的几处形式（目标状态一格、Binary64 一行的位置、未闭合依赖一句的时态），写状态页与本记录。这一轮由 L5 与事实视角（提交、哈希、计数、路径与决定，对照两个仓库的 Git、原始报告与负责人决定）审查。第一轮两种视角都不接受，共 5 项应改，都在本记录中：没有列出不再合并的分支，CAS-FIELD-001 保留节中的旧路径命中只写了数目，PR #75 的影子比对写成了 `guard_shadow` 的计数，第二个 PR 没有留出合并证据的位置，两句把第二个 PR 尚未写出的正文说成已经写进。修改一轮后，事实视角第二轮接受；L5 第二轮另提出本记录没有写这一轮的审查。修改第二轮后，L5 与事实视角第三轮都接受，只留细项，其中可以直接改的随填入第二个 PR 合并与检查结果的提交改正。填入之后，事实视角审查这个提交，L3 核对整个分支相对 `main` 的链接与规则，即方案为状态页、工作区页与历史记录的可达性安排的一轮（B6a 此前经 L3 两轮）。第一轮中事实视角接受，只留细项；L3 不接受，提出 2 项应改：状态页阶段说明中第一批的执行记录链接紧接在“第二批”之后，本条原来写着 L3 这一轮没有单独运行。修改一轮把第一批的链接移回第一批一句的末尾，并按这次审查改写本条；第二轮两种视角都接受，只留细项。
- 检查：`.venv/bin/python scripts/check-docs.py` 通过（`cas_records=9`），在本分支的每个提交上都通过；`heavy.sh --short .venv/bin/python scripts/test_cas_records.py` 48 项通过；`git diff --check` 干净；`record_keep.py`（`--old 0581d0f` 与 `--old e222680`）三份记录都为 0 错误，保留节 4、2、4 个，列明修改 4、2、1 处，入站片段链接共 26 个、指向 13 个锚点（方案所写的 15 个与 10 个是 `a46bfa8` 上的数）；`b5cover.py` 在 casxi-cas `383712c` 上核对 32 项都在 `proof.md` 中有去处，没有删去的项；旧路径的搜索（不含 `progress/history`）只命中三份记录的迁移说明（各在 L8）、CAS-FIELD-001 保留节中的 4 行（版本 2 的差异表之后一段 L160、版本 3 的差异表中契约与功能文档一行 L895、版本 3 的决定表中 `begin_division` 一行 L961、版本 4 的差异开头一段 L965）与 `cas-rewrite-engine.md` 变更检查与修订中的用户决定 16–18 一段（L218），都属 ADR-0012 所列的例外：三份迁移说明与 CAS-FIELD-001 L965 固定到提交，其余四行在原样保留的版本差异与决定小节中。

## 执行中的决定

### 方案默认与检查点 K1 的执行决定

方案中未经负责人回答的问题按方案的默认做法（负责人 2026-10-29 晚的答复），检查点 K1 展示的执行决定按推荐（决定 20）。括号中是方案的标签，含义以这里的说明为准：

- 拆分规则（D-split，K1）：一块的主题是证明目标时去 `proof.md`，即只引证明定理、叙述目标提取或证明的内容、变异表或验证集合之外的槽；整块在纯移动中移，混合块按句拆，句中的关系从句或分号从句讲目标时按从句拆（一处替换加一个有来源的新句），其余留下。三个对应节与系数域 Extraction 共 320 块，步骤 0 的归类表记下每块的类别与理由。
- 测试义务按句移入（决定 13）。系数域保留 `## Property-testing obligations` 作测试义务一节，标题不变（D-CF-Tests，K1）；从目标叙述中分出的四句迁移测试规则放进该节末尾新设的 `### Migration tests`，两句见证运行放进规格页的 Witnesses and the library（Q-T1 (i)）；规则的范围不变（Q-T2）；两处“改写时不改变结果、错误、消息、位置、检查顺序与计费”的过去时从句随叙述留在 `proof.md`（Q-T3）。数值求值器的 Data 一条随 Differential tests 与 Evidence 移入（Q-S3）。
- 函数注册表的 `## Terms` 是指针条目：术语加粗，链接到给出其定义句的一节，不加释义（D-FR-Terms，K1）。节的次序为 Terms、各规则节（函数注册表的 Decision criteria 与 Normative source、数值求值器的 Changing existing kernels 在内）、测试义务、`## Extractability`、Current deviations、函数注册表的 Baseline、References（D-order 与 D-FR-Baseline，K1）。
- 数值求值器的两个 `### Validation order` 标题不改名，链接都指第一个，逐一手工核对（D-dup，K1）。
- 系数域 Extraction 的目标叙述按内容整体移走（K1 选 (A)）；数值求值器 Extractability 的目标叙述也以纯移动移走（K1 对这一问选 (A)，方案原默认不动），其中拒绝 `reference-slice` 写法的一句是规则，留在 Extractability。
- 所指表（D-referent，K1）：指向被拆分各节的链接、引号名与标签按所指的内容（规格、表行、叙述、规则、混合、测试）分流，35 个链接改锚点或改文件，指向 `proof.md` 目标小节的链接文字为 “proof path”。引用系数域 Extraction 的注释按所指改写（D-comments）：8 处引 `proof.md` 的 “univariate-arithmetic”（7 处 Rust 注释与 `field/univariate.rs` 的第一个分句），3 处引 `contract.md` 的 “Extractability”（2 处注释与 `field/univariate.rs` 的规则分句），`targets.json` 中 `univariate-arithmetic` 的说明改为 “See univariate-arithmetic in …”。八处 “X conventions” 标签逐处按所指改为 “contract” 或 “proof path”（D-labels，K1）。
- 上下文副本（D-context-copy，K1）：三处命名说明复制到 `proof.md` 的 Targets 开头，源句原样留在规格页，不允许其他重复。系数域只复制前缀一句并去掉写全名的从句；数值求值器的一句改写为 “Specification names below are in `Casxi.Spec.Enclosures` unless qualified.”。
- 规格页中讲目标的从句（K1 第 5.3、5.5 项与 Q-S1、Q-S2）：失去先行词的句子加列明的替换，例如函数注册表的 “the list” 改为 “the exemption list of criterion 1”、“The meanings” 改为 “The meanings of the item tags”；系数域 Integer powers outside the rationals 的末句移到 `proof.md#not-proved`；函数注册表 Not covered 中讲目标的从句改为指向证明路径的指针。
- 功能文档的缩写（D-shrink-form 与 Q-S4）：按第一批 `e080ee9` 的形式，摘要加 `proof.md` 链接，测试、定理清单与受信假设保留，每句删去的文字对出去处，`proof.md` 缺的在同一提交补上；`real-algebraic.md` 中 `Casxi.Spec.AlgebraicNumbers` 的规格叙述保留，只缩目标叙述。不缩写的范围（D-shrink-exclusions）：`roots-and-quadrature.md` 与 `limits-series-sums.md` 的 Verification、`functions.md` 中第一批 rewrite-matcher 的叙述，另有 `functions.md` 中 `rewrite-ac` 与 `rewrite-pattern-cache` 两条第一批的叙述，以及 `elementary-enclosures.md` 中被检测器误报的迁移测试一条。
- 第一批组件文档点名第二批目标处只加 `proof.md` 链接（D-batch1-links）。纯移动与机械提交不重排长行（D-noreflow）。纯移动、改写与新写分提交（D-commit）。标题与锚点对照表写进提交信息，完整映射与每份契约合成的全局映射在交接目录的 `maps/`，脚本留在 scratch（D-maps）。
- 文档检查的范围（默认 Q6）：D9 读 `src/`、`tests/`、`benches/` 的注释、Lean 注释与 `targets.json` 的说明，不读 `xtask/src`；另加 D9b。
- 记录检查（默认 Q7，第一批的 B4-5）：每份 `docs/proposals/cas-*.md` 都必须带记录的头部；完整提案的头部、缺失或标签写错的位置条目都以 R1 报错。这比第一批记录（执行中的决定与待处理事项 3）写的“带记录或完整提案的头部条目之一”更严；测试由 45 项增至 48 项，`cas_records = 9` 由计数改为必须满足。
- ADR-0012（默认 Q3）：后果中“不留重定向页”一条原地放宽为“历史记录中的旧路径、提案记录原样保留的版本差异、审查与决定小节中的旧路径，以及提案记录中固定到提交或写明‘当时’的旧路径，是当时提交的事实”；“检查”一条写明 D9、D9b、D10 与记录检查的收紧；其余带时间的事实不改。
- 本仓库非历史文件中的旧路径（默认 Q10）：状态页三个已结案的 T00 行与计划中 2026-10-22 负责人决定一段只改路径；研究文档删去“尚未建立的组件目录”一条，决定事项第 7 条只留新路径；CAS-FLOAT-001 的 Binary64 指针一项关闭；`cas-rewrite-engine.md` 用户决定 16–18 一段与 CAS-FIELD-001 保留节中的旧路径原样保留。
- 计划名（默认 Q11 与 C3，K1 的 N1–N9）：见三份记录的迁移中的决定。写作的余地（默认 Q12）：系数域 Model 按模块写 `### <模块>`、其下为 `#### <Lean 小节>`；版本 4 的 Model 由 Lean 模块文档与版本 4 契约写出；函数注册表的设计决定由“独立规格与设计”的理由与版本 2 差异表的理由一栏写出，来历留在记录中。
- 第一批待处理事项 5（默认 C1）：不并入本批，四部分列入本记录的待处理事项。
- 版本 4 的问题 6 与 7（默认 C2）：方案原按“没有问过、按默认迁移”记录；负责人 2026-10-31 已确认两者（第七批记录中的决定 16、17），CAS-FIELD-001 按“已确认”写入待处理事项。
- 保留节中指向已删章节的引用（默认 C4）按内容的去处改指，见下文。
- 检查加速的分支（默认 C5）：与本线没有次序约束，后合并者变基；本线先后变基到 PR #71–#74 与 #76 合并后的 `main`，其中 #72 与 #76 是检查加速的分支，其余是 binary64、重写与集合值各线的 PR，本线同样在它们之后变基。
- 冻结（决定 5）：步骤 0 起写在协调说明与状态页“下一步”第 1 项，直到线 6 全部完成（决定 21），即本仓库合并时解除；状态页解除冻结的改写随这次合并进入 `main`（见“状态”）。冻结期间 casxi-cas `main` 上没有被冻结任务的提交：`9e4f430` 与 `e7ffc72` 之间合并的是 PR #69–#77，分属检查加速、重写、集合值与 binary64 各线和本线；2026-11-05 写本条时 casxi-cas `main` 仍在 `e7ffc72`。
- 保留节中的英文标题名（D-kept-mentions，K1）：作为当时版本的事实原样保留，名单见下文。本仓库的编辑一律按文本定位（D-casxi-build-base）。地基组件表的覆盖检查作为 A3 的输入（D-B5-checklist）。工作区页加第二批一行，ADR-0012 与文档与测试约定写明 D9、D9b、D10（D-workspace）。线 3 在线 6 之前合并（D-G3，随第二列车满足）。

### 指代改写（用户决定 35）

迁移只改链接的例外扩展到移入规格页的契约文字中的自指（用户决定 35，与第一批的重写、集合值与 binary64 记录相同，`19180ab`）：系数域与函数注册表 Contract correspondence 的 “the rules on this page apply to the code” 改为 “the rules of the contract apply to the code”；函数注册表保留槽一条的 “whose content this page does not define yet” 改为 “whose content the contract does not define yet”，“by the refinement proofs below” 改为 “by the proof path”；数值求值器 `series-summation` 一段的 “to these statements” 改为 “to the statements of `Casxi.Spec.Enclosures` in the contract correspondence”。同一提交中另几处因所指移走而点名所指：系数域 Extractability 开头的 “translate the interface in the form above” 与证明路径中的 “With these forms”，函数注册表的 “settle how the representation is written”（加链接）与 “listed under the specification correspondence … of the evaluator contract”。逐条见三份记录的迁移中的决定。

### 计费规则指针的更正

第一批记录待处理事项 3 写函数注册表 Changing the code 引用的计费规则在上下文预算契约的 Placement 一节；它实际在 Charging 一节（Cooperative charging），`3d02c50` 按此改指，链接文字为 “context budget”（默认 Q4）。同一项中数值求值器 Accounting 读时钟的规则改指 Polling window，契约引言中称功能文档为请求上下文契约的一处改指上下文预算契约（`a51e9c9`、`3d02c50`）。第一批记录不改。

### Binary64 槽与 R2c 的撤下

方案原以改写提交 R2c 把函数注册表契约的 Binary64 entry 槽改为指向 binary64 契约，并以它关闭第一批待处理事项 4、CAS-FLOAT-001 待处理事项中的指针一项与状态页“下一步”第 5 项中的这一项（默认 Q5）。第四次变基时 `main` 已含 `cb679af`（feat(numerics): add binary64 matrix operations，经 PR #74 合并），它把这一槽定义为可选的标量估计核并链接 binary64 契约的 Reproducible elementary functions；R2c 因此撤下（决定 24）。三项改以 `cb679af` 为依据关闭：CAS-FLOAT-001 一项见 `eaa8e46`，状态页一项见 `d3573b1`，第一批待处理事项 4 由本记录写明关闭（历史记录不改）。

### 保留节的修改与保留的提法

保留节中指向已删章节的引用按内容的去处改指（默认 C4），其余文字逐字节不变：

- CAS-FIELD-001：版本 3 的审查中“见依赖、变更和证明方案”改指证明目标映射，换掉原名称；第二列车中“依赖、变更和证明方案的任务划分”保留名称、加“迁移后见证明目标映射”（方案第 19 步没有列这一处，它在 `a46bfa8` 之后写入）；版本 4 差异表“契约对应 | 13 行”与决定表第 7 行“本提案契约对应之后的 Planned domains 一条”保留名称作为文字，各加 casxi-cas `requirements.md` 的代码格式路径（各需求的 Contract 一项与 Scope）。
- CAS-FUNC-001：“见下文‘依赖、变更和证明方案’”改指 casxi-cas `proof.md` 的 Mutants；“见‘验收与修复规则’”改指证明目标映射之后“原提案的验收规则”一段。方案第 20 步原要它指向固定全文的永久链接；统一三份记录时验收规则已写进记录，按默认 C4 的“按内容去处”改指记录内的这一段。
- CAS-NUM-001：“见上方需求行”改为指向固定全文需求表的永久链接（`0581d0f`）。

保留节中的英文标题名与条目名原样保留，作为当时版本的事实（`keptrefs.py --headings` 列出，行号按本记录写作时的记录）：

- CAS-FIELD-001：Specification correspondence（L160、L765、L895、L982、L1105、L1202），Parameters of the checks（L160、L894、L895、L982、L1065、L1099、L1113、L1138、L1140、L1151、L1152、L1163），Coarse stated bounds（L160、L717、L765、L872），Stored entries 与 The homomorphism graph（L160），Algebraic numbers beyond their values（L160、L763），Checks stated as estimates（L160、L765），Clauses the specification does not cover（L900、L1074），Rational functions 与 Domains and operations not specified（L975、L982），Clauses not covered（L982、L1105、L1117），Witnesses and the library（L982、L1101、L1202），Derivation of tower elements（L982、L1117），Construction of parents（L982），Outcomes that the specification leaves open（L982、L1138），Instances（L1080）。
- CAS-FUNC-001：Not covered（L78、L82、L90、L91），Degree role（L89），Identity list（L95）。
- CAS-NUM-001：Changing existing kernels（L116、L120），Specification correspondence（L128、L136），Series with a ratio bound（L135、L136；手工核对：这是契约 Evaluator-specific bounds 下的一条，迁移后不变）。

保留节中称已删章节或带指代的文字（`keptrefs.py`）也原样保留：“契约对应”“依赖、变更和证明方案”“用户可观察的需求”是当时版本的章节名，按迁移说明所指的全文阅读；“本提案”指当时的提案，即现在的记录本身；“上文”“下文”“下方”指同一保留节中仍在的行；“需求行”指固定全文中的需求表，CAS-NUM-001 的“本提案中的部分”在内。

### 统一三份记录

三份记录用同一个全文固定提交 `0581d0f`（同第一批，一批用一个 casxi-build 提交）；迁移说明的“自 … 起只在 casxi-cas 维护”按两次合并分开写；“原提案的验收规则”一段写在证明目标映射之后（第一批 CAS-CTX-001 的写法）；三份记录都有 `## 迁移中的决定`，列用第一批的决定表，已合并的改动注明其 casxi-cas 提交；原提案各节的去处写成一段。CAS-NUM-001 中二进制分裂不再记在 cas/0.5/V04/T03 名下（计划中没有 V 任务点名它的精化），改为没有证明任务承担、中间量的预算约束只由 cas/0.5/F03/T05 在功能层验证。CAS-FUNC-001 的待处理事项把恒等式条目作为内置规则的可靠性指给 cas/0.5/V05/T03 的义务 `builtin-rules-sound`，并链接 [CAS-REWRITE-001](../../../docs/proposals/cas-rewrite-engine.md) 的证明目标映射。CAS-FIELD-001 版本 1 一行写明它与 CAS-FUNC-001 版本 1 的共同审查共 3 个阻塞问题，属 CAS-FIELD-001 的 1 个。

### 需求编号的约定

三份记录证明目标映射中目标与义务各行的需求编号，按 casxi-cas `383712c` 的 `proof.md` 目标表与各目标义务表的 Requirements 一栏对齐，并在各映射的引言写明一次这一约定。CAS-FIELD-001 原按 `26b9eb2` 时 `requirements.md` 的 Proof path 只写了部分编号，与 `proof.md` 有 2 个目标行、23 项义务不同；对齐后为 0，需求索引的 FLD-R01 与 FLD-R12 两行补上 `prime-field`（C7e 在 `requirements.md` 中补的两处）。CAS-NUM-001 的 `series-summation` 一行写出计划扩展的 NUM-R12–R17；CAS-FUNC-001 在此前的统一中已与 `proof.md` 一致。CAS-NUM-001 中上下文预算的目标 `result-states` 的义务 `numerical-evaluation` 一行例外：上下文预算的 `proof.md` 给它 CTX-R09，记录按本组件 `requirements.md` 中 NUM-R07 与 NUM-R08 的 Proof path 列出这两项，其映射的引言写明这一例外。合并提交 `e7ffc72` 与 `383712c` 同树，三份记录引言所说的“按合并提交核对”即这次比较。逐行比较的脚本与结果在本机 `artifacts/casxi-cas/scratch/B7-draft/`（`bin/idhand.py`、`out/idhand-*.txt`）。

### 计划变异归属的两处偏离

- 系数域：确认的名单（决定 20）把计划变异 `partial-map-outside-zero` 与 `partial-map-outside-error` 记在 cas/0.5/V02/T02 名下，不点名目标。两者改的是 `src/linear_algebra/algebraic_matrix/maps.rs` 的部分映射对象 `Narrowing` 与 `RationalValues`，计划行 cas/0.5/V02/T05 列出这两个对象的提取与精化，casxi-cas `proof.md` 也把它们归入计划目标 `algebraic-numbers`；因此 ID 不变，归属改为 `algebraic-numbers` 中这两个映射对象的精化，承担任务为 cas/0.5/V02/T05。这一项由 C7e 的单元审查（L2b 第二轮）提出并转给集成审查与本仓库，集成审查第一轮列为应改项，第二、三轮保留；CAS-FIELD-001 的证明目标映射与迁移中的决定按此改写。
- 数值求值器：确认的名单把 `insufficient-precision-as-error`、`negative-tolerance-accepted` 与 `guard-sequence-not-increasing` 归入 `series-summation`，但它们所改的评估、`Precision::with_tolerances` 与保护位循环不由该目标提取；ID 不变，归属改为所改代码的精化，承担任务仍是 cas/0.5/V04/T02（CAS-NUM-001 的迁移中的决定）。

两处都是执行中的决定，尚未经负责人确认，见“待处理事项”。

### 文档检查是收据的输入

方案修订版 1 说 `xtask/src/domains.rs` 不在收据的键集合中，那描述的是尚未实现的复用键；实际 `xtask/src/formal/run.rs` 的 `INPUT_ROOTS` 包含 `xtask/src`，改它会使此前的收据变为 STALE。第二个 PR 的 X1 改了它，E1 也改了 Lean 注释，所以合并依据的完整检查在 X1 之后的头部上重新运行门。

### PR 正文的四条重述

验收中四条命令按写法不能通过，原因是线 6 拆成两个 PR 或冻结工具的已知限度，不是头部的缺陷；L7 认可下面四条重述，并要求第二个 PR 的正文照写；PR #77 的正文写了这四条的结论（第 3 条没有写整条线一次运行的两点，第 4 条没有写 `maptable.py` 的报告）：

1. `git diff -M30% --name-status bc5e9de...H` 恰显示三份契约的改名（R048、R062、R066），`git log --follow` 能追到每份契约迁移前的历史；对 `origin/main` 这个 PR 没有改名，因为 PR #75 已合并它们。
2. 整行的可达证据是 37 个提交逐个运行的 `reach.py` 链，列明的例外为 P3a、P3d、P3e 的所指移动，R1a 中 `univariate.rs:24` 的窗口，R1b 与 R3b 手工核对的所指行，E1 的两处只改链接，以及 X1 在 `binary64/specification.md` L548–L550 的交叉配对。
3. “所指表的每个链接都到达去处”由 `verify_refs.py` 在头部定位不到的 20 行的手工核对与逐提交运行中没有 R-REFERENT 错误证明；整条线的一次运行还跨过 PR #76 的 xtask 文件（R-DIFF）与第一批 `collections/contract.md` 的模式命中（R-FORBIDDEN，见待处理事项）。
4. 对没有标题、锚点或名称行的改写提交（R4a–c）与只有两个 Lean 小节标题行的 E1，提交信息带标题说明与映射的计数，经手工核对；`maptable.py check-message` 只报缺少路径图例。

### 其他

- 地基组件表（B5）：V02–V04 三行的 32 项首要定理与主要提取风险都在 casxi-cas `proof.md` 中有去处（在各单元提交与 `383712c` 上核对），没有删去的项，三行改为指向各组件的 `proof.md`。方案所列行号之外另改三处：ADR-0012 “检查”一条加记录检查的收紧，地基组件表的表头去掉“现有路径或待建”，表后“地基组件的多项首要定理”一句；表前说明改写时删去关于已验证路径、“待建”与 cas/0.5/F00 签名变化的句子。入口一栏不是清单项：系数域的五个入口路径（`polynomial/algorithms.rs`、`number_field/polynomial.rs`、`multivariate/groebner.rs`、`linear_algebra/matrix/elimination.rs`、`linear_algebra/algebraic_matrix.rs`）在 `proof.md` 的 Targets 中只由 “with their modules” 与线性代数的消元整体覆盖。
- ADR-0012 的“检查”一条与 [CAS 文档与测试约定](../../../docs/governance/cas-documentation-and-testing.md) 文档校验一段对 D9、D9b 与 D10 的描述写在 X1 之前；X1 写出之后对照其实现核对，范围一致（实现另不读隐藏目录与 `xtask/`），不必改。
- 集成审查的其余细项，L7 的处置是：`targets.json` 中 `function-registry` 的说明不改（它列的是没有规格形式的标签，binary64 槽另由 `binary64-elementary` 证明）；R4 各视角接受时留下的八条细项（L7 的列法，四份报告中共九项）留给以后的文字整理（待处理事项 7）。L7 要求第二个 PR 的正文写明这两项处置；PR #77 的正文没有写，两项处置以本记录为准。映射的形式差别写进变基配方（待处理事项 9）。
- 第二个 PR 的分支变基到 `813b296` 时，各单元提交的哈希由 `e3f5c46`–`1e8a842` 变为 `75598bf`–`383712c`；本仓库的记录只引用变基之后的提交。
- 不再合并的分支（方案修订版 1 与 2 的门 G4 列出，不删除），2026-11-05 的现状：casxi-cas 的 `docs/feature-documents`（`1e22085`）与 `docs/feature-final`（`bb87849`）仍未合并，树中没有三份旧契约，也没有指向旧路径的文字；`verify/registry-items` 已不存在；`verify/legacy-tools` 只剩远端分支 `origin/verify/legacy-tools`（`245d8b0`），它已是 `main` 的祖先，顶端仍有三份旧契约；各线变基前保留的 `*-<哈希>` 备份分支同样不再合并；本仓库的 `docs/cas-foundation-progress`（`8f4035d`）仍未合并，它的改动不含旧路径。另有两条未合并、树中仍有三份旧契约的 casxi-cas 分支 `verify/rewrite-proof-train` 与 `verify/rewrite-selection-refinement`（都在 `8bb1790`，基于 `773f877`）：它们的改动不涉及旧路径，但与本线共有 5 个文件（重写组件的 `proof.md` 与 `specification.md`、`functions.md`、`docs/formal-verification.md` 与 `targets.json`），要继续时按变基配方处理（待处理事项 9）。本仓库另有三条未合并分支（`docs/shared-group-stop-followup`、`docs/system-rp1-bundle-correction` 与 `origin/docs/system-task-scoping`）的树中有旧路径，都来自它们的基线，它们自己的改动不含旧路径。这些分支再合并或变基时若带回旧路径，casxi-cas 的 `cargo xtask docs check` 拒绝指向不存在文件的链接，D9b 拒绝注释与 `targets.json` 说明中不存在的 `docs/...md` 路径；本仓库的记录检查拒绝把三份记录恢复为完整提案。

## 待处理事项

1. 第一批待处理事项 5（默认 C1，不并入本批），四部分与承担者：(i) casxi-cas `verification/targets.json` 中义务 `dynamic-fit` 的陈述仍写偏差记在 `docs/features/core/errors.md`，随 [CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 待处理事项中“偏差记在何处”一项的决定改正（所有者或后续规格版本，0.5 阶段没有任务）；(ii) CAS-CTX-001 记录中该项仍写 `errors.md` 记这一偏差，与第一批的合并提交 `f2450a6` 不符，记录文字待改正（记录维护者，没有计划任务）；(iii) [CAS-FAST-001](../../../docs/proposals/cas-fast-arithmetic.md) 记录中横切域索引旧文字一项，中国剩余快速路径的模数一句已改正，记录文字待改为只剩 “products and quotients” 一处（记录维护者，没有计划任务）；(iv) casxi-cas `docs/domains/cross-cutting/README.md` Fast arithmetic 一节的 “products and quotients” 是否改为 “products, quotients and remainders”，由负责人（域索引的维护者）决定。
2. 第一批设计 §4.1 留到第二批之后的项：功能域元数据中带生成列的字段、功能文档到域页的反向链接、`targets.json` 中的组件字段；没有任务承担。
3. 两处计划变异的归属（系数域 2 个、数值求值器 3 个）待负责人确认，见上文与两份记录的待处理事项。
4. 系数域常数映射 `MultiPolynomial::constant` 与多元有理函数 `MultiRationalFunction` 的精化尚无目标名，由 cas/0.5/V02/T02 登记时提出或由负责人决定（CAS-FIELD-001 待处理事项）；契约规则节中叙述证明目标的三句是否移到 `proof.md`，在下一次修订该组件的文档时决定（同上）。数值求值器与函数注册表的契约没有留下这类句子。
5. binary64 组件：`binary64/proof.md` L454–L456 仍把 `complete-byte-slot-dispatch`、`complete-unary-dispatch` 与 `dispatch-result-effects` 记为 “candidate; fresh kernel pending”，而 PR #75 的新鲜收据已验证 `complete-byte-slot-dispatch`；由该组件的维护者按收据改写，不在线 6 的范围内。
6. 集成审查转来的 casxi-cas 后续，都没有任务承担：(1) 函数注册表 `contract.md` L358–L359、`proof.md` L127、`Proofs/FunctionRegistry/Items.lean` 与 `builder/migration.rs` 中过时的 `Builder::point_value`、`Builder::remove_periods`，它们现在是 `builder/call.rs` 的自由函数与 Probe 方法，`formal check` 报 legacy function no longer present；(2) 第一批 `collections/contract.md` L22、L83、L351 的链接文字仍是 “specification correspondence”，验收运行中 `verify_refs.py` 的 R-FORBIDDEN 命中就是这三处；(3) S2 之后“that has a (component) directory”的限定语已不排除任何组件，出现在 `docs/conventions/documentation.md` L7–L8 与 L177–L178、`AGENTS.md` L8 与 L14、`CONTRIBUTING.md` L70–L72、`README.md` L105 六处，删去或保留为“有自己文档的组件”的定义；(4) `docs/formal-verification.md` 的 Specifications 一节没有写 D10 的认领规则；(5) D9b 只读单行的根相对路径，`src/numerical/binary64/primitive.rs:19` lint 理由字符串中的文档路径不读；(6) Lean 模块文档点名功能文档的写法不一致。
7. 第二个 PR 的已知细项：R4 各视角接受时留下的八条（四份报告中共九项），首先是 `EE:865:4` 中精度检查的一半只由定理 `from_bounds_eq` 与 `storage_cost_eq` 陈述、`proof.md` 正文没有写；改 `proof.md` 或功能文档须重新经 L4。
8. 本仓库的形式细项（统一之后两轮审查的细项，没有改）：只有 CAS-FIELD-001 的版本行为两个 PR 标注“（契约、需求与规格设计）”“（证明路径）”；CAS-FUNC-001 需求索引的引言缺模板句；CAS-FUNC-001“原提案的验收规则”一段把“末尾核定”写作“末尾的‘次序’一段核定”，不是逐字；CAS-FLOAT-001 Binary64 一项的关闭句只链接文件；CAS-FUNC-001 原提案各节的去处一段把现状句写在验收指针之后，CAS-NUM-001 写在“原提案各节的去处”之前；CAS-FUNC-001 的迁移中的决定没有 `zero-pow-neg-one-value` 与 `log-cut-larger` 的计划名一行（两者在其待处理事项中）；三份证明目标映射的引言写法不同，CAS-FUNC-001 的引言没有写计数所按的提交与检查点 K1 的确认；CAS-NUM-001 的 15 个义务行状态只写“已登记”（第一批 CAS-CTX-001 也这样写）；B4、B5 的提交信息引用方案的标签（“默认 Q7”“默认 Q3”“B4 的收紧”），其含义见本记录“执行中的决定”。
9. 变基配方与新路径的交接（方案第 26 步，尚未做）：`artifacts/casxi-cas/scratch/D6-batch2/REBASE.md` 与 `maps/` 交给其他会话；映射的形式差别（`commit` 键的含义、“added”的写法、`maps/R4b.json` 没有内置排除项、PR #75 各提交的映射以 `rebase-bc5e9de/maps/` 为准）写进配方。F04–F06 的会话（cas/0.5/F04/T02、cas/0.5/F05/T02、cas/0.5/F06/T02）要知道：三份契约的路径为 `docs/domains/cross-cutting/<组件>/contract.md`，旧路径已不存在；新目标或新规格模块要由所属组件的 front matter 认领（D10），否则文档检查拒绝；仍在改旧契约或与本线共有文件的分支（见上文“其他”中关于分支的一条）按配方处理。
10. 工具目录的写入：检查加速修复栈的第一次完整检查因共用工具目录 `formal-tools/20261014T120000Z` 中 `aeneas-source/.git/index` 的修改时间在 03:18:10Z（UTC）被改而失败，来源不明；把 `formal-tools/` 下的安装设为只读，还是让安装复查忽略 `.git/index` 这类易变的文件，待负责人决定，见修复栈记录的 [后续](2026-11-05-check-speed-fixes.md#后续) 第 4 项。第二个 PR 的完整检查用同一工具目录，安装复查（`installation_check` 为 full）通过。
11. 清理：本线的工作树（`casxi-cas/domains-batch2`、`casxi-build/domains-batch-2`）、`d6u/*` 与 `d6b/*` 分支、备份分支 `docs/domains-batch2-f3c1e33`、`docs/cas-domains-batch-2-f3c8e9b`、`docs/cas-domains-batch-2-8321ef1` 与 `docs/cas-domains-batch-2-efe7216`，以及第二个 PR 的门运行目录，在本仓库合并之后按清理规则列清单、经负责人确认后移除。

## 状态

本批不对应计划中的任务。线 6 合并之后，负责人决定 5 的冻结解除：cas/0.5/F01/T06–T08、cas/0.5/V02/T03、cas/0.5/F02/T04–T06 与 cas/0.5/F03/T03–T05 可以开始；cas/0.5/V04/T02 由 BLOCKED 改回 IN PROGRESS，成果与验证结果不变。状态页“下一步”第 1、5 项与里程碑 cas/0.5/F01、F02、V04 三行按此修改，三个已结案的 T00 行只改契约路径（`d3573b1`）；函数注册表 Binary64 槽一项以 `cb679af` 为依据关闭。

未同步 Linear。

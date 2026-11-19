# 2026-10-22 CAS 功能域文档第一批

用户 2026-10-19 决定（决定 20–26，见 [ADR-0012](../../../../docs/decisions/0012-cas-domain-documents.md)）：地基组件的需求、规格设计、证明路径与契约以 casxi-cas 的 `docs/domains/` 为唯一来源，每个研究功能域一个目录、一份完整的功能索引；本仓库的 CAS 提案原地缩为记录，研究文档作为背景。第一批是 19 份域索引，以及本会话负责的六个组件：上下文预算、重写、集合值、binary64、稳定编码与快速算术。系数域、函数注册表与数值求值器是第二批，等另一会话的分支合并后再做。本记录同时落地 CAS-REWRITE-001 版本 1 部分的复核。

## 范围

- casxi-cas：工作树 `worktrees/casxi-cas/domains`，分支 `docs/domains`（自 `main@17b4b19`，先承接 `docs/rewriting-v1-recheck` 的 `0ba1779`、`7b69e5d`；一次合并 `main`：`9c9cb19` 合入 PR #53）；文档检查规则在 `worktrees/casxi-cas/domains-check` 的分支 `docs/domains-check`（自 `9c9cb19`）上编写，三次并入（`8f62f47`，审查修改后 `e29357a`、`2de6c97`）；经 [PR #54](https://github.com/erthoaers/casxi-cas/pull/54) 以合并提交 `f2450a6` 进入 `main`。
- 本仓库：工作树 `worktrees/casxi-build/result-states`，分支 `docs/cas-domains`（自 `main@0958d55`，研究编号映射表 `b275954` 之后合并 `main@566c568`，`1d9ce09`）；记录检查脚本在 `worktrees/casxi-build/domain-records-check` 的分支 `docs/cas-domain-records-check`（自 `1d9ce09`）上编写，审查修改后并入（`bdfdc3b`）。
- 方式：按设计（交接目录中的 `domain-docs-design.md`）由作者代理分单元编写，独立审查者审查，修改代理按意见修改，再由独立复核者复核，直到复核接受；审查者都没有参与对应单元的编写。重任务经项目组 `artifacts/casxi-cas/locks/heavy.sh` 限流。设计、用户决定、各轮代理的原始结果与续作数据保存在本机交接目录 `artifacts/casxi-cas/handoff/2026-10-19-f04-f06/` 与 `artifacts/casxi-cas/handoff/2026-10-21-domains-batch1/`，不入库。

## 交付

### casxi-cas

- 脚手架：`docs/conventions/` 下的重写、集合值与 binary64 契约以 `git mv` 移为 `docs/domains/cross-cutting/<组件>/contract.md` 并改写相对链接（`2fed1b9`）；`docs/domains/` 的索引与 44 个文件的骨架（`aa7e9aa`）；`CONTRIBUTING.md` 与 `docs/architecture.md` 改为指向功能域索引（`fee4dcc`）。
- 六个组件的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`（`4075ec7`、`5263ccc`、`ee3ebf8`、`1f9a68e`、`ae29624`、`db56690`）：需求编号（如 `RW-R01`）保留为组件内标签；三份迁入的契约把“规格对应”一节原文移入 `specification.md` 的 Contract correspondence；上下文预算、稳定编码与快速算术是新写的契约（决定 25）；六个 Lean 模块的文档注释只改指向的路径，不改 Lean 代码。
- 19 份域索引：functions 与 special-functions（`ee10ac1`），其余 17 份（`21145d9` 至 `b963a1a`）。每个子功能写描述、理论、应用、接口、前置条件、工程要点与验证七部分，不写现状，不出现规划编号，计划引用按 [研究编号映射表](../../../../docs/research/cas-target-foundations.md) 换成功能 ID 与域章节。
- 规则页（`1816aa9`）：`AGENTS.md`、`CONTRIBUTING.md`、`README.md`、`docs/formal-verification.md` 与 `docs/conventions/documentation.md` 新增的“Domain documents”一节。
- `cargo xtask docs check` 的功能域规则（`xtask/src/domains.rs`；`ff00e29`、`c2d7959`、`4f744f7`、`aff7779`、`9c867b5`、`1735f2c`）：目录结构、索引链接、域页章节与功能索引、每份功能文档至少被一份域页链接、组件文件的元数据（功能 ID、规格模块、已登记与计划中的目标）、需求编号与对应、编号前缀唯一、规划编号与汉字。只计 GitHub 实际渲染出的链接（HTML 注释块、跨行代码片段按 GitHub 的解析处理）。xtask 测试 74 项。
- 审查后的修改：组件 6 个提交、域索引 20 个提交（19 份各一个，linear-algebra 复核后另有 `a47bb78`）、集成修改 4 个提交（`e080ee9`、`41fc1cf`、`2a54ff8`、`4d01e89`）。其中按设计把 `docs/features/core/context.md` 与 `errors.md` 的证明叙述缩为摘要并链接证明路径，`docs/conventions/public-api.md` 改为链接上下文预算契约。
- CAS-REWRITE-001 版本 1 部分复核在 casxi-cas 的修改 `0ba1779`、`7b69e5d` 随本分支合并。

### 本仓库

- 研究编号映射表（`b275954`）：研究编号到 casxi-cas 章节、归档里程碑到功能 ID、其他规划引用。
- 六份提案原地缩为记录，保留路径与一级标题，删去的各节都已在 casxi-cas 有去处；全文固定在 `566c568`：[CAS-CTX-001](../../../docs/proposals/cas-context-budget.md)、[CAS-REWRITE-001](../../../docs/proposals/cas-rewrite-engine.md)、[CAS-COLL-001](../../../docs/proposals/cas-collections.md)、[CAS-FLOAT-001](../../../docs/proposals/cas-binary64.md)、[CAS-ENC-001](../../../docs/proposals/cas-stable-encoding.md)、[CAS-FAST-001](../../../docs/proposals/cas-fast-arithmetic.md)（原地缩写 `394cf2b`、`39eedf2`、`1d7b425`、`82c6861`、`33de0b8`、`741d545`；按记录审查修改 `5e603d1`–`f8f7413` 共 6 个提交；按集成总审修改 `25952a0`、`1a055c4`）。组件审查中留给以后版本或负责人决定的问题列入各记录的待处理事项。
- [CAS 提案记录模板](../../../templates/cas-proposal-record.md)、[ADR-0012](../../../../docs/decisions/0012-cas-domain-documents.md)，以及证明驱动开发规范、形式化验证契约、文档与测试约定、`AGENTS.md`、`CONTRIBUTING.md`、`README.md` 的相应段落；状态页与协同设计中三份已迁契约的路径（`0e2ace5`）；模板写明撤回需求的标记位置（`1941014`）。
- 记录检查 `scripts/check_cas_records.py` 与 `scripts/test_cas_records.py`（`71395c1`、`673cdf0`、`d88f09e`，经 `bdfdc3b` 并入），接入 `scripts/check-docs.py`：只检查头部带“casxi-cas 位置（唯一来源）”的记录，检查头部条目次序、ID、casxi-cas 位置、版本行、已删除的标题、需求编号与三级标题唯一；45 项测试。

## CAS-REWRITE-001 版本 1 部分的复核

版本 1 的部分（`main@9c108ee` 中的 80 个登记定理，即原 69 个加 CAS-FUNC-001 版本 2 增加的“注册表的项”11 个，首次审查接受后没有复核）在 2026-10-19 由两名审查者与一名复核者复核，在 casxi-cas `rewrite-patterns` 分支顶端 `7e5a217` 上核对，其中 77 个仍存在、3 个由 S1 删除。结论为修改后接受：没有阻断或重要意见，六项次要意见都只改文字（准入陈述对守卫与左端有定义从不同时成立的规则是空洞的、运行没有成功义务、正例的左端被构造检查拒绝、部分例子只以文字陈述、幂的定义域措辞、`runAux_failure_value` 的文档）。casxi-cas 一侧的修改是 `0ba1779`、`7b69e5d`；本仓库一侧的文字已在缩为记录时写入 [CAS-REWRITE-001 记录](../../../docs/proposals/cas-rewrite-engine.md) 的审查部分。可选的纯增加（新的见证与引理）没有做，可在以后的版本登记。

## 审查与验证

每个单元的首轮结论都是修改后接受，按意见修改后经独立复核接受。

- **组件忠实性审查**（六个组件各一名，中英对照）与 **新契约语义审查**（上下文预算、稳定编码、快速算术各一名）：要修改的意见 71 条（重写 8、集合值 4、binary64 1、上下文预算 21、稳定编码 20、快速算术 17，其中重要 9 条），全部修改并复核；规格或提案本身留下的问题 27 条，加上复核与域页审查转来的 4 条，列入对应记录的待处理事项，没有在文档中悄悄改动。
- 记录中引用的意见：RW-F9（提议的四个变异负例与死守卫规则不破坏任何计划义务）、RW-F10（构造检查 3 同时约束 RW-R03 与 RW-R05）、RW-F11（逐字移入规格页的 “the rules on this page” 改变了指代）、RW-RC2-3（复核转来：契约 §Scope 的 “only extends” 与 §Rule snapshots 不一致）、上下文预算忠实性审查的 CB-11（`inner_stop` 消息偏差的记录位置）、上下文预算语义审查的 CB-12（截止之后超出工作量的界忽略最后一次读时钟的计费）；都不改文档，列入对应记录的待处理事项。其中 CB-11 所说的 `docs/features/core/errors.md` 中的偏差说明，后来在集成修改 `e080ee9` 把该文件的证明叙述缩为摘要时删去，见待处理事项 5。
- **域索引范围审查**（19 份各一名）：共 155 条意见，全部修改后复核接受。主要类别是研究内容的遗漏或改动、数学表述、超出研究范围的陈述、功能文档与组件链接，以及现状措辞。
- **记录审查**（六份各一名）：共 34 条意见；**治理与模板审查** 6 条；**记录检查审查** 6 条；**规则页审查** 12 条；**文档检查审查** 6 条，修改（`c2d7959`）后又由复核者追加了三轮 GitHub 渲染边界的修改（`4f744f7`、`aff7779`、`9c867b5`）。记录检查审查中的两项设计问题（B4-4、B4-5）按“执行中的决定”处理，其余均修改并复核接受。
- **集成总审**：casxi-cas 9 条（重要 2 条：证明叙述未按设计缩短，域索引的依赖表与域页不一致），本仓库 6 条（重要 2 条：一处修改未提交，本记录缺失）。修改后复核接受。总审另提出两点，处理见下文“执行中的决定”。
- **验收命令**（设计 §4.4）：casxi-cas 中不再有指向 `docs/conventions/` 下三份已迁契约的链接，也没有六个提案 ID；`docs/domains/` 下没有占位文字，共 44 个文件；三份契约被识别为重命名。本仓库 `scripts/check-docs.py`（含六份记录的检查）与 `scripts/test_cas_records.py` 通过。
- **完整检查**：合并前在 `docs/domains` 顶端的干净提交 `4d01e89` 上，`cargo xtask check --slow` 九步通过：debug 与 release 各 1,200 项（含慢测试），文档测试 10 项，证明门 `REQUIRED_TARGETS_VERIFIED`；收据为本机 `projects/calculator/worktrees/casxi-cas/domains/artifacts/validation/20261022T123934Z/`。

执行中三次因用量上限中断。每次先保存已完成代理的结果与各单元的待处理意见，再按单元提交已完成的部分，剩余部分以新的工作流续作。其中一次续作因修改了工作流结构而没有命中缓存、作者代理重新启动，立即停止，没有改动任何文件。

## 执行中的决定

- 功能文档链接证明路径：新规则要求功能文档提到组件的证明目标时链接其 `proof.md`；11 份功能文档提到 `result-states` 或 `context-budget` 而未链接，按规则补链接，不放宽规则。
- 文档检查的拒绝用例需要规划编号，测试中改为由片段拼接，使设计 §4.4 的提案 ID 搜索在 casxi-cas 中没有命中。
- 本仓库的同一搜索（`docs/conventions/` 下三份已迁契约的路径）在记录中仍有 5 处命中：`cas-rewrite-engine.md` 的版本 2 差异表与 `cas-binary64.md` 的第一次审查小节是设计 §3.2 原样保留的历史；`cas-binary64.md` 的迁移说明、`cas-collections.md` 版本 2 差异一节开头的说明与 `cas-rewrite-engine.md` 的“版本 1 部分的再审”是迁移时新写的文字，都以“当时的”或固定提交指称旧路径。都是当时的事实，不改。这超出 ADR-0012 所列的例外（只有历史记录），ADR 的措辞随第二批放宽（见待处理事项 3）。
- 记录检查比设计 §4.3 多三条：需求前缀在各记录间唯一，需求索引至少一行，版本表至少一行（记录检查审查 B4-4）。保留这三条。
- 位置条目只是列表标记、缩进或空白有误时仍按记录检查并报错（`d88f09e`）；但位置条目被删去或标签写错（例如半角括号）的文件仍被当作完整提案跳过，`check-docs.py` 照常 PASS，只有 `cas_records` 计数变小（记录检查审查 B4-5）。本批接受这一风险，第二批迁移三份完整提案后改为要求每份 `docs/proposals/cas-*.md` 带记录或完整提案的头部条目之一。
- 证明叙述缩短后，部分定理名只出现在功能文档的元数据中；定理与义务的对应由 casxi-cas `verification/targets.json` 承载（设计 §2.6），不另写入文档。

## 待处理事项

1. 线性代数域：带第二个系数矩阵的广义连续 Riccati 方程是否属于目标范围。研究文档只把它排除在首次交付之外，又没有在“未纳入本域的内容”中排除，也没有给出定义、存在条件与接口；页面目前只定义标准连续 Riccati 方程。由负责人决定：属于则在矩阵方程一节补定义、存在条件与接口取值；不属于则写入排除项。
2. 特殊函数域：未求值的乘积结果是否像 `SumResult` 一样可显式转换为保持的乘积节点并转回。研究文档只因当时没有乘积结果类型而未列出乘积的转换，符号微积分域的 Sums and products 一节也没有决定；页面现在只列出 `IntegralResult`、`DefiniteIntegral`、`SumResult` 与 `LimitResult` 的转换。由负责人决定：可以转换则在 Formal functions and held operators 的 Interface 与符号微积分域补上转换与往返测试；不可以则写明保持的乘积只能直接构造。
3. 第二批：`docs/conventions/coefficient-fields.md:16` 与 `numerical-evaluators.md:17` 仍把功能文档称为请求上下文契约，`function-registry.md:168` 引用的计费位置规则与 `numerical-evaluators.md:473` 引用的读时钟规则现在分别在上下文预算契约的 Placement 与 Polling window 一节，随第二批改指向；`docs/conventions/documentation.md` 的 Domain documents 一节以 `function-registry.md` 为“仍在约定目录下的契约”举例，第二批迁移时同时改写；cross-cutting 索引对这三个组件的链接、证明驱动开发规范中的过渡条款与 D9、D10 两条检查随第二批处理；三份完整提案缩为记录后，记录检查改为要求每份 `docs/proposals/cas-*.md` 带记录或完整提案的头部条目之一，位置条目缺失或标签写错时报错（记录检查审查 B4-5，见“执行中的决定”）；ADR-0012 后果中“不留重定向页”一条把句末放宽为“历史记录中的旧路径，以及提案记录中固定到提交或写明‘当时’的旧路径，是当时提交的事实”（见“执行中的决定”）。
4. 新路径交给另一会话：binary64 注册表槽位的指针须用 `docs/domains/cross-cutting/binary64/contract.md`；三份已迁契约的旧路径在 casxi-cas 中已不存在，链接旧路径的分支会被文档检查拒绝。
5. 各提案记录的待处理事项（组件审查留下的问题）见各记录；CAS-ENC-001 记录中解码器线性上界的任务归属须由计划负责人决定是否修订 cas/0.5/V08/T02 与 cas/0.5/V08/T03 的计划行。其中两项按集成修改之前的 casxi-cas 写成，与合并提交 `f2450a6` 不符，两份记录的相应文字待改正，没有计划任务承担：
   - CAS-CTX-001 记录中 `inner_stop` 偏差记录位置一项写 `docs/features/core/errors.md` 仍记这一偏差。集成修改 `e080ee9` 把该文件的证明叙述缩为摘要后，它不再记这一偏差；`f2450a6` 中这一偏差记在上下文预算 `contract.md` 的 Current deviations，`proof.md` 的 Not proved 另有说明。`verification/targets.json` 中义务 `dynamic-fit` 的陈述仍写偏差记在 errors 的功能文档，指向已不存在的说明；改正这一陈述是 casxi-cas 一侧的待处理事项，随该项的决定处理。
   - CAS-FAST-001 记录中横切域索引旧文字一项，中国剩余快速路径的模数一句已由集成修改 `41fc1cf` 改为 “a modulus that is not positive”，不再需要修改；只剩稀疏多项式堆算法的 “products and quotients” 一处。

## 状态

本批不对应计划中的任务，不改任务状态。第一批合并后，cas/0.5/F04/T01、cas/0.5/F05/T01 与 cas/0.5/F06/T01 可以开始（它们修改已迁移的契约，此前按设计等待本批合并），之后是 cas/0.5/V05/T01、V06/T01 与 V07/T01。

未同步 Linear。

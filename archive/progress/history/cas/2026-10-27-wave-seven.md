# 2026-10-27 CAS 第七批：代为更正重写组件的状态行与提案记录、负责人的决定、遗留函数登记与 xtask 修正、素域带余除法、超几何级数求值器与 formal impact 送审范围的合并列车，以及系数域规格版本 4 与多元有序除法和首一 GCD 的提取的第二列车（cas/0.5/V05/T01、CAS-REWRITE-001、cas/0.5/V00/T03、cas/0.5/V00/T05、cas/0.5/V00/T07、cas/0.5/V02/T01、cas/0.5/V02/T02、cas/0.5/V02/T04、cas/0.5/V03/T02、cas/0.5/V04/T01、cas/0.5/V04/T02、cas/0.5/F03/T02）

本记录是第七批的执行记录。第一节写于本仓库的分支 `docs/cas-wave-seven`（自 `main@25849b4`，其后合入 `main@ebeddaf`），在工作树 `worktrees/casxi-build/cas-foundation-groundwork` 中，经本仓库 PR #99 合并（`cc3f03f`）。其后至 [本次补写的检查](#本次补写的检查) 各节写于分支 `docs/cas-wave-seven-results`（自 `main@788e53f`，写作前变基到 `main@c26d5f8`，按审查意见修订时先后变基到 `main@8781166` 与 `main@130ffd3`），在工作树 `worktrees/casxi-build/cas-wave-seven-results` 中，经本仓库 PR #117 合并（`973af77`）。[合并列车](#合并列车线-1线-2-与线-5) 一节写于分支 `docs/cas-wave-seven-train`（自 `main@f149ac4`，casxi-cas 合并之后补填结果时变基到 `main@20591cf`），在工作树 `worktrees/casxi-build/cas-wave-seven-train` 中，经本仓库 PR #133 合并（`218b56d`）。[第二列车](#第二列车线-4-与线-3) 一节写于线 4 的提案记录所在的分支 `docs/field-spec-v4`（自 `main@6954105`，先后变基到 `main@20591cf`、`main@218b56d` 与 `main@0eebf67`），在工作树 `worktrees/casxi-build/field-spec-v4` 中，经本仓库 PR 合并。casxi-cas 的代码、证明与文档按其约定用英文，不含计划编号。

## 代为更正重写组件的状态行与提案记录

日期为 2026-10-27（America/Los_Angeles）。[第六批记录的协调事项](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#协调事项) 把两项留给重写组件（F04–F06）的负责会话：cas/0.5/V05/T01 状态行中随匹配器的适配过时的计数，以及 [CAS-REWRITE-001](../../../docs/proposals/cas-rewrite-engine.md) 中仍以 cas/0.5/F02/T03 为 S10（模式中 `rootn` 的次数只能是字面量）解除条件的三处。这两项由 F01–F03 的会话代为更正，本节记下授权、依据与改动的范围。casxi-cas 只读，没有改动。

### 授权与联系

- 授权：负责人 2026-10-26 在 casxi-cas PR #60 合并之后，把第六批记录中其余的未决事项交由 F01–F03 的会话处理：`src/numerical.rs#round_rational` 可以移入 `proves`，范围外的过时遗留键由该会话处理；留给重写组件负责会话的上面两项也在其中，条件是“先联系其负责人，联系不上再决定”。这一授权是在会话中给出的，此前没有写入本仓库。它扩大了第六批记录 [负责人的决定](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#负责人的决定) 所载、同日修改 `verification/legacy.json` 列出项的授权，后者不含这些事项。本节只处理上面两项；`round_rational`、过时遗留键与 `formal impact` 的假删除行另行处理，本节写作时尚未完成；S10 已由负责人 2026-10-27 决定解除收窄，见 [依据](#依据)。
- 联系：第六批记录写明，`bac5410` 合并之后 F04–F06 的会话已不在本机的会话列表中，没能通知。2026-10-27 再次核对，本机的会话列表中仍没有它；它在本仓库的最后一个分支 `docs/cas-f04-f06-cleanup`（`1fbd2dd`）已在 `main` 中，两个仓库都没有开着的 PR，它的工作树已于 2026-10-26 移除（见 [工作区](../../../../progress/WORKSPACE.md)）。因此按授权代为更正。

### 依据

casxi-cas 的事实都用 `git show bac5410:<路径>` 读取。`bac5410` 是 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 的合并提交，父提交为 `ebb18df` 与 `284edf4`，树（`f425610`）与 `284edf4` 相同，所以合并分支顶端 `284edf4` 的完整检查覆盖它。

- `verification/targets.json` 的目标 `rewrite-matcher`：`matcher-steps` 76 个定理、`matcher-charges` 4 个，共 80 个；8 个变异，前五个点名的定理都属 `matcher-steps`。与 `ebb18df` 相比：删去 `same_head_root`，新增 `match_goal_root`、`match_goal_root_degree`、`match_goal_root_head` 与 `match_goal_root_other`；新增变异 `call-arguments-not-walked`；`unclosed` 去掉 `src/symbolic/functions.rs#Function::id`（15 项减为 14 项）；`proves`（21 项）、无约束项（38 项）、`opaque`、`start_from` 与模型不变。
- `verification/models.json` 的模型 `arc`：`used_by` 中 `rewrite-matcher` 的定理由 72 个增为 76 个，不在其中的登记定理是 `same_head_iff`、`same_rational_eq`、`same_symbol_eq` 与 `agreement_eq`；唯一的公理仍是 `Casxi.Models.Arc.ptrEq_sound`。`used_by` 按常量可达登记，其中 4 个定理只到达结构本身，口径的说明仍是第六批的协调事项；按常量可达的重新计算在 `artifacts/casxi-cas/handoff/2026-10-24-wave6/C-finish-evidence/arc-used-by-114432Z.json`。
- 门运行 `20261027T021235Z` 的收据：`REQUIRED_TARGETS_VERIFIED`，`complete` 为 true，`failures` 为空，资格回归 108 例、0 例失败，为 QUALIFIED；`rewrite-matcher` 的两个义务为 76 个与 4 个定理，80 个定理通过公理审计，与登记的集合相同，8 个变异都是 `REJECTED`；收据中没有 `ptrEq_sound`。同一次检查的摘要 `validation/20261027T015743Z/summary.json`：结果为 pass，HEAD 为 `284edf4`，`dirty` 为 false。两份文件在第六批的工作树清理时归档于 `projects/calculator/archives/disk-cleanup/20261027T060200Z/evidence/casxi-cas/foundation-six-rebase/artifacts/`（相对 Repository 根），SHA-256 分别以 `db6f639c` 与 `bbc4498e` 开头，与归档的 `manifest.json` 一致。
- S10：casxi-cas `c63199a`（随 PR #60 合并）从重写组件的需求、证明路径与契约中删去“直到调用节点把次数作为参数”这一条件与契约中相应的偏差行，改写规格设计决定的理由，并改写 `Casxi.Spec.Rewriting` 的三处文档注释，定义与陈述不变。用户决定 3 只在多参数调用节点之前接受这一收窄，见 [2026-10-19 的记录](2026-10-19-rewriting-collections-binary64-contracts.md)。负责人 2026-10-27 在续作重写组件的会话中决定解除这一收窄（规格本已接纳次数通配）；这一决定的记录与实现属于重写组件这条线，不在本记录。
- 根模式的次数存两份：`bac5410` 的重写组件 `proof.md` 写明，根节点为构造检查 2 保留的次数等于搜索所比较的 `numbers` 中的整数，这一点没有证明；第六批记录中匹配器的“未覆盖”也列出这一项。

调查、作者与两路审查的报告在 `artifacts/casxi-cas/handoff/2026-10-27-wave7/`（`U-f04.json`、`F4-write-*.json` 与 `F4-review-*.json`），核对脚本在 `artifacts/casxi-cas/scratch/f4-write-1/`、`f4-write-2/` 与 `f4-write-3/`，都在本机项目组目录下，不入库。

### 改动

- [0.5 阶段状态](../../archive/cas-0.5.md)：
  - cas/0.5/V05/T01 一行：`matcher-steps` 由 73 个改为 76 个定理，变异由 7 个改为 8 个，`Arc` 模型的使用者改为按常量可达的 76 个；首次交付的证据（资格回归 94 例、审查结论、提交与单目标运行 `20261025T235727Z`）保留原值，标明只针对当时的登记（73 个定理、7 个变异、72 个登记定理用到 `Arc` 模型）；补上第六批匹配器适配的提交、范围变更及其审查、PR #60 的合并与门运行 `20261027T021235Z`（含资格回归 108 例）；“未覆盖”加入根模式次数的两份存储与 S10，后者写明负责人解除收窄的决定。
  - “下一步”第 5 项：从第六批协调事项的列举中去掉由本次更正取代的两项（合并之后通知重写组件的负责会话：联系不上，改为代为更正；CAS-REWRITE-001 的三处：已更正）。第六批待决定事项中，S10 一项改为负责人已决定解除，指向 cas/0.5/V05/T01 一行；其余三项改写为已交由 F01–F03 的会话处理、尚未完成，并链接上面的授权。
  - cas/0.5/V04/T02 一行：`round_rational` 由“不在授权之内，待负责人决定”改为不在当时的授权之内、负责人 2026-10-26 已允许移入、尚未移动，与第 5 项一致；状态值不变。
- CAS-REWRITE-001：
  - 提案工作状态一行加上 PR #60 的适配与代为更正的说明；
  - 目标 `rewrite-matcher`、`matcher-steps` 与已登记变异三行原地更正；
  - [版本](../../../docs/proposals/cas-rewrite-engine.md#版本) 一节写明 `c63199a` 的文档注释改动不是新版本；
  - 版本 2 的 S10 差异一行与 S9、S10 的设计决定一行保留原文，加上 2026-10-27 补注，写明 casxi-cas 的改动；负责人解除收窄的决定只在 S10 差异一行写明，提案工作状态一行、目标 `rewrite-matcher` 一行与设计决定一行指向它；待处理事项不变。

### 没有改动的

- 状态值都不变：cas/0.5/V05/T01 仍为 IN PROGRESS / QUALIFIED，提案工作状态仍为 IN PROGRESS，各登记行仍为“已登记（在 required 门中）”。首次交付的事实（资格回归 94 例、单目标运行 `20261025T235727Z`）不是当前的计数，原值不变，只标明时间范围。
- S10 不是本批决定的：本批只在上面各处写明或指向负责人的决定（见 [依据](#依据)），不承担这一决定的记录与实现。
- 第六批记录保持原文，其中“本批没有改”只指当时。
- 没有同步 Linear。

### 检查

本仓库的改动经 `.venv/bin/python scripts/check-docs.py` 检查通过（合入 `main@ebeddaf` 并写明 S10 的决定之后：404 份 Markdown、2994 个链接、731 个锚点、6 份 CAS 提案记录）；`scripts/` 中 `test_cas_records`、`test_cas_tracks` 与 `test_check_math` 的 72 项测试通过；`git diff --check` 没有报告。

## 负责人的决定

负责人在 F01–F03 的会话中先后两次作答，两次都选了推荐方案：2026-10-28 回答线 3 与线 4 的四个问题，2026-10-29 回答本记录 [待负责人确认或回答](#待负责人确认或回答) 的第 1–4 项。原文都在 `artifacts/casxi-cas/handoff/2026-10-27-wave7/owner-decisions-2026-10-28.md`（本机项目组目录，不入库），2026-10-29 的答复是该文件的第二部分。

2026-11-01 补注：此后负责人又在 2026-10-29 下午、晚上与 2026-10-31 作了几次决定，记在同一文件的后几部分，见 [2026-10-29 至 2026-10-31 的其余决定](#2026-10-29-至-2026-10-31-的其余决定)；2026-11-01 的两项决定见 [2026-11-01 的决定](#2026-11-01-的决定)。

### 2026-10-28 的决定

2026-10-28 约 19:45（America/Los_Angeles），负责人回答了线 3 与线 4 的四个问题。这些决定由线 3 与线 4 落实；本记录写作时两条线都没有合并，[0.5 阶段计划](../../../plans/archive/cas-0.5.md) 的任务行没有因此改动：cas/0.5/V02/T01 与 cas/0.5/V02/T02 的计划行（决定 1 的切断点，以及改记到 V02/T02 的分解路径提取）随线 3 的合并一并修改，cas/0.5/F01/T06–T08 计划行的验收条款（决定 4）随线 4 修改。在此之前，分解路径的提取这项责任记在 [0.5 阶段状态](../../archive/cas-0.5.md) 中 cas/0.5/V02/T02 一行的未覆盖中。2026-11-01 补注：这两个计划行已随第二列车修改，见 [第二列车的状态改动](#第二列车的状态改动)。

1. 线 3（cas/0.5/V02/T01）：切掉 `MultiPolynomial::factor`，即整条多元因式分解路径（Kronecker 编码与解码、组合搜索、`MultiFactorization`）之后，V02/T01 可以结案；这条路径的提取改记到 cas/0.5/V02/T02 名下，因为那里的 `Polynomials.mvFactorEstimate` 需要它；路径中只有 `Polynomial::factor` 保持未闭合。
   - 改变的：`MultiPolynomial::gcd` 经过这条路径。V02/T01 的计划行要求提取 `MultiPolynomial::divide` 与 `gcd`，按这一决定，提取在 `MultiPolynomial::factor` 处切断即可满足（切断点照常登记理由）。分解路径的提取成为 V02/T02 计划行中两项的前置：多元 GCD 分解路径的 `Polynomials.mvFactorEstimate` 及其 Kronecker 解码与重组的界，以及分解路径调用的一元分解在 cas/0.5/V02/T05 证明之前列为未闭合依赖。
2. 线 4（cas/0.5/V02/T04）：一个 CAS-FIELD-001 版本 4 覆盖全部后续系数域（ $\mathbb{Z}$、 $\mathbb{Z}/n$、有限域、分式域、公共扩域与微分域塔），四个模块一起审查；约定一条切分规则：复核之后仍有阻塞项的模块可以移到版本 5。计划行不改。
   - 改变的：后续系数域的规格不按域分成几个版本先后提出，而以一个版本、一次审查交付；切分规则使一个模块的阻塞项不拖住其余模块。
3. 线 4： $\mathbb{Z}/n$（ $n \gt 1$）中 $0$ 的求逆、以 $0$ 为除数的除法与 $0$ 的负整数次幂报 `DivisionByZero`；`nonUnit` 只用于非零的不可逆元，并总带一个真因子 $\gcd(a, n)$，即 $1 \lt \gcd(a, n) \lt n$。
   - 改变的：casxi-cas 系数域契约（`ab003f6` 的 `docs/conventions/coefficient-fields.md`）中尚未实现的域一节里，剩余类环一行写的是没有逆元的元素是结果状态、可以带模数的因子；按这一决定改为没有逆元的非零元素，所带的因子总是真因子，零的上述三种情形是错误而不是结果状态。改动随线 4 进行。
4. 线 4：对尚未实现的域，“规格中每个必须返回的见证都要在真实库上按陈述的上限运行核对”按三类落实：(i) 有现成对应代码的，现在按陈述的上限运行；(ii) 由实现任务（cas/0.5/F01/T06–T08）在验收时运行，相应计划行补一条验收条款；(iii) 暂缓到目标范围的后续阶段（ $\mathbb{Z}/n$ 的状态与 $\mathbb F_q$）再运行。每个见证在提案中标明类别。
   - 改变的：第 (ii) 类见证的相应计划行（cas/0.5/F01/T06–T08 中）补一条验收条款，CAS-FIELD-001 版本 4 在提案中为每个见证标明类别；两者都随线 4 修改。

同一文件中的另外四项没有问过负责人，线 4 按默认推进，负责人如有异议再改。本记录写作时它们仍是默认，不是负责人的决定：

5. 微分域塔的构造检查只要求可靠，总允许 `undecided`，并以定理说明 `built` 与 `dependent` 都可满足（三者是线 4 的规格草稿中 `StepOutcome` 的构造子）。
6. 公共扩域：接受在状态与限额之前就固定的任一有效扩域（`ImplementsContract`），必须返回的见证以结果的度量为条件。
7. $\mathbb F_q$ 对每个素数 $p$ 陈述， $p$ 上不设区域。
8. 整数矩阵：版本 4 只陈述环一层与逐项映射对行列式的交换；矩阵类型的运算在 cas/0.5/F01/T07 定下运算清单之后、实现评审之前再陈述。

### 2026-10-29 的答复

2026-10-29 约 11:30（America/Los_Angeles），负责人回答了 [待负责人确认或回答](#待负责人确认或回答) 的第 1–4 项，四项都选了推荐方案；编号与该节相同。第 5 项（上面 5–8 的默认）没有问，仍是默认。

1. 确认 PR #63 中超出明确列出项的 47 个 `legacy.json` 改动：`univariate-arithmetic` 的 41 个键移入 `proves`，删去 6 个存储测试的键。
   - 改变的：这 47 个改动不再待确认，不撤回；合并时没有记下批准这一事实不变（见 [移入 proves 的 45 个函数](#移入-proves-的-45-个函数) 中“所依据的授权”）。
2. 确认遗留清单规则的文字：条目在目标证明该函数时离开清单，或者经审查、在该函数已不是生产函数时离开；并同步修改本仓库契约中“只因实际证明而缩小”一句。
   - 改变的：`903b127` 的文字保留；本仓库 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 的“遗留清单的变化”一条改为同一规则，引用这一答复与本记录（见 [文字的规则](#文字的规则)）。
3. 扩大 `cargo xtask formal impact` 的报告范围：新的本地切断点、删除或改名的变异、删除或改写的义务、提取根的改动与受信公理理由的改动也报 `REVIEW_REQUIRED`。所选选项的原文是：本线另开一个小任务，只改 `xtask` 的 legacy/impact 部分并补测试，不碰检查加速会话负责的文件。本会话把后者理解为不改 qualify、extract、check、process、lean、run 与 toolchain，这是本会话的理解，不是负责人点名的清单。
   - 改变的：这项工作是线 5（见 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围)），尚未合并；合并之前 `formal impact` 的报告范围不变，这些改动仍逐条审查。
   - 2026-11-01 补注：线 5 随合并列车经 casxi-cas [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并（`c80f526`），按跟踪约定另建为 cas/0.5/V00/T07，不记在已结案的 cas/0.5/V00/T03 名下，见 [线 5：`formal impact` 的送审范围](#线-5formal-impact-的送审范围)。
4. 确认 `used_by` 按常量可达登记。
   - 改变的：`903b127` 的文字与 `models.json` 的数据所用的口径不再待确认；仍没有命令按这条规则核对数据（见 [审查留下的细节意见](#审查留下的细节意见)）。

### 2026-10-29 至 2026-10-31 的其余决定

2026-11-01 补写。同一文件的后几部分记下负责人此后的决定，编号接续 2026-10-29 上午的答复：决定 6–7（2026-10-29 约 17:30）与 14–17（2026-10-31）答复线 4 的问题，包括上面 2026-10-28 一节的第 5–8 项默认；决定 8–13（2026-10-29 约 18:00 与 20:00）答复线 6 的方案。它们由线 4 与线 6 的记录写明，本记录不复述。下面只记与本批次序有关的一项，它是 [0.5 阶段状态](../../archive/cas-0.5.md#下一步) “下一步”第 1 项的依据：

5. 2026-10-29 约 16:40（America/Los_Angeles）：同意由 F01–F03 的会话做功能域文档第二批，记为线 6：把系数域、函数注册表与数值求值器三份契约从 casxi-cas 的 `docs/conventions/` 迁到 `docs/domains/cross-cutting/<组件>/`（contract、requirements、specification 与 proof 四份，同第一批），处理第一批记录“待处理事项”第 3 项的清单，本仓库的 CAS-FIELD-001、CAS-FUNC-001 与 CAS-NUM-001 缩为记录。时间：线 1、线 2 的栈与线 4 合并之后、下一批功能之前；方案调研先只读地做。
   - 改变的：同日约 20:00 的答复按这项决定写明，cas/0.5/F01/T06–T08、cas/0.5/V04/T02、cas/0.5/V02/T03 与下一批 F02、F03 任务在线 6 合并之前不开工；下一批 F02、F03 任务即计划中接着的 cas/0.5/F02/T04–T06 与 cas/0.5/F03/T03–T05。状态页的“下一步”第 1 项与里程碑 cas/0.5/F02 一行随合并列车的记录改写；cas/0.5/V04/T02 已开工，这是负责人暂停一个进行中的任务，状态行改为 BLOCKED（见 [列车的状态改动](#列车的状态改动)）。

### 2026-11-01 的决定

2026-11-01（America/Los_Angeles），负责人又作了两项决定，记在同一文件的最后一部分，编号接续：

18. 线 5：`formal impact` 在负责人 2026-10-29 第 3 项所列各类之外、按第一轮审查的应修意见多报的两类 `REVIEW_REQUIRED` 保留：同名变异的 `find`/`replace` 改变，以及变异的 `fails` 列表增加定理。代码不改，记录与计划行按此改为已确认。
    - 改变的：[待负责人确认或回答](#待负责人确认或回答) 第 6 项已答复；[线 5](#线-5formal-impact-的送审范围) 一节、[0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程) 的 cas/0.5/V00/T07 一行与说明，以及 [0.5 阶段状态](../../archive/cas-0.5.md) 的 cas/0.5/V00/T07 一行改为已确认。
19. 合并列车（线 1、线 2 与线 5）合并之后，线 4（CAS-FIELD-001 版本 4）与线 3（`multivariate-division`）叠成第二列车：线 4 在下、线 3 在上，从顶端开一个 PR、跑一次完整检查，代替原定的两次分别合并；两条线在本仓库的记录照常各自写明。
    - 改变的：状态页“下一步”第 1 项写明这一次序；按决定 5，线 6 仍在线 4 合并之后（现在即第二列车合并之后）、下一批功能之前进行。

2026-11-01 补注（第二列车合并之后补填时）：同日负责人又作了一项决定，记在同一文件的末尾：

20. 线 6 的检查点 K1：所提的 28 个问题（计划的目标名与变异名、执行中的各项决定、契约叙述的去向等）全部按推荐回答，名称自线 6 写入名称的第一步起冻结；线 6 的步骤 0 以第二列车的顶端 `954a343` 提前运行，合并之后的树若与之不同，先重跑步骤 0。
    - 改变的：状态页“下一步”第 1 项写明检查点已答，线 6 在第二列车合并之后以 `main@9e4f430` 为基开工；合并提交的树 `e8e961e` 与 `954a343` 的相同，步骤 0 不必重跑。

## 遗留函数与 xtask（合并 PR #63）

线 L 处理负责人交给 F01–F03 的会话的遗留清单与 `xtask` 事项（授权见 [授权与联系](#授权与联系)）：第六批记录 [待决定事项](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#待决定事项) 中的 `round_rational`、范围外的过时遗留键与 `formal impact` 的假删除行，以及同一记录中其余的未决事项：

- [协调事项](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#协调事项) 中 A 线新近有定理陈述的遗留函数、`models.json` 中 `used_by` 的口径，以及变异 `named-skips-last-byte` 的 `fails` 仍待收紧；
- [遗留函数改列为已证明](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#遗留函数改列为已证明) 一节的未覆盖项：`finite_storage_tests.rs` 被当作生产代码，遗留清单的说明没有提到删除过时的键；
- 同一节没有移出的 `compare`、`Monomial::cmp` 与 `partial_cmp`：它们属于 2026-10-26 的原授权；第六批时没有以 `compare` 为对象的定理，`Monomial::cmp` 与 `partial_cmp` 的登记定理不覆盖它们的每个分支，本线补上定理。

| 仓库 | 工作树与分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | `worktrees/casxi-cas/wave7`，`verify/legacy-tools`：在 `main@bac5410` 上开发，先后变基到 `main@d8839e0` 与 `main@b40ca97`，顶端 `245d8b0`；变基前的顶端保留为本地分支 `verify/legacy-tools-bac5410`（`9ff5109`）与 `verify/legacy-tools-d8839e0`（`5846e6b`） | 8 个，见下表 | [PR #63](https://github.com/erthoaers/casxi-cas/pull/63)，2026-10-29T12:12:41Z 合并，合并提交 `ab003f6`（父提交 `b40ca97` 与 `245d8b0`，树 `29894dd` 与 `245d8b0` 的树相同） |
| 本仓库 | `worktrees/casxi-build/cas-wave-seven-results`，`docs/cas-wave-seven-results` | 本记录的以下各节、[0.5 阶段状态](../../archive/cas-0.5.md)、[CAS 当前状态](../../archive/cas.md)、[工作区](../../../../progress/WORKSPACE.md) 与 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 中的一条 | 待经本仓库 PR 合并（写作时没有推送，也没有开 PR）；合并之后补填 PR 编号与合并提交 |

| 序 | 内容 | `bac5410` 上 | `d8839e0` 上 | 合并的提交 |
| --- | --- | --- | --- | --- |
| 1 | `formal impact` 比较基线与检出的完整清单 | `e9280d0` | `5fc0fe3` | `f47dbe4` |
| 2 | `used_by`、收据与遗留清单规则的文字 | `3570b1e` | `e2d02af` | `903b127` |
| 3 | 有限域的存储测试移到 `finite/` 之下 | `667f4e3` | `b861d9b` | `a976c2b` |
| 4 | 删去 11 个函数已不存在的遗留键 | `a58303a` | `aad15f2` | `d29eed4` |
| 5 | `compare_eq` 与三个变异 | `eb7689e` | `8f3fec6` | `82b37fd` |
| 6 | `Monomial::cmp` 的每个分支与 `partial_cmp_cmp` | `03e92b5` | `f9b59e7` | `93982bb` |
| 7 | 45 个遗留函数移入 `proves` | `e232faf` | `1fd1101` | `2af8bfb` |
| 8 | 两个变异的 `fails` 只列实际失败的定理 | `9ff5109` | `5846e6b` | `245d8b0` |

`bac5410` 一列是三轮审查之后的版本；最初的实现是 `6b7eafc` 至 `9ee3d0c`，经修订（`32d351f`）与对 impact 一段文字的改写（只改第 2 个提交，`d95b69a` → `3570b1e`，分支顶端成为 `9ff5109`）之后成为这一列，见 [审查](#审查)。

各提交对应的任务：

- `f47dbe4` 属于 cas/0.5/V00/T03（`formal impact` 变更影响检查）。
- `903b127` 中遗留清单的规则，以及 `a976c2b` 与 `d29eed4`，属于 cas/0.5/V00/T05（遗留清单）；`903b127` 中 `used_by` 与收据两处只改文字，是第六批协调事项与审查意见的跟进。
- `82b37fd` 与 `2af8bfb` 中的 `round_rational`、`compare` 属于 cas/0.5/V04/T02；cas/0.5/V04/T01 一行的未覆盖项提到 `compare`，随之改写。
- `93982bb` 与 `2af8bfb` 中的 `Monomial::cmp`、`partial_cmp`、`trim` 与 `zeros` 属于 cas/0.5/V02/T02；`2af8bfb` 中另 39 个函数属于 cas/0.5/V02/T01。
- `245d8b0` 的两个列表分属 cas/0.5/V03/T02（`function-registry`）与 cas/0.5/V02/T01（`univariate-arithmetic`，这个变异随第六批的扩充提取 `b68c395` 登记）。

状态页的改动见 [状态](#状态)。

调研、实现、修订、审查与变基的报告在 `artifacts/casxi-cas/handoff/2026-10-27-wave7/`：调研 `U-legacy.json` 与 `U-xtask.json`，实现 `L-impl.json`，修订 `L2-fix-1.json` 与 `L2-fix-2.json`，四个视角三轮审查 `L2-review-*-{1,2,3}.json`，变基 `L3-rebase.json` 与 `L5-rebase.json`，变基的核验 `L4-verify-*.json` 与 `L5-verify-*-1.json`；日志与脚本在 `artifacts/casxi-cas/scratch/` 下的同名目录（`L4-verify-resolution` 没有），完整检查的总日志是 `scratch/L-check/check-245d8b0-b.log`。都在本机项目组目录下，不入库。

### `formal impact` 的基线一侧

`f47dbe4` 改动 `xtask/src/formal/` 的 `inventory.rs`、`legacy.rs`、`legacy/impact_tests.rs` 与 `registry.rs`，以及 `lean.rs` 与 `premises.rs` 的模块文档。

- 原来：检出一侧用生产清单（`inventory::production`），父文件以 `#[cfg(test)] mod name;` 声明的文件不计入；基线一侧对每个改过的文件单独扫描，无从知道它是只含测试的模块。于是改过的测试文件中的每个函数都被列为 `removed: … (new, unverified)`。另外只比较 `git diff --name-only` 列出的文件：移动的文件只按新路径列出，旧路径的函数没有删除行；文本不变而父文件增减 `#[cfg(test)]` 的文件完全不列出。
- 现在：生产规则写成对“路径与文本”对的 `inventory::production_of`，检出一侧的 `production` 也用它。`function_changes` 经 git 读取基线 `src` 树的全部 `.rs` 文件，经同一规则得到基线清单，比较两侧的每个键；没有改动的文件给出相同的键与摘要，不产生行。新增或改动的函数按当前的登记与遗留清单分类，删除的函数按基线的登记与遗留清单分类。基线的 `targets.json` 改用 `registry::parse` 在内存中解析，不再写到系统临时目录。测试以原始源码给出基线一侧（恢复逐文件扫描时测试失败），并覆盖移动的文件与父文件增减 `#[cfg(test)]` 的文件。
- 效果：相对 `e4449b6`，原来的 365 行删除中有 361 行是 11 个只含测试的模块文件中的测试函数（`src/symbolic/functions/` 下的 `rewrite/matcher/tests.rs` 82 行、`registry/tests.rs` 78 行与 `rewrite/pattern/tests.rs` 40 行，`src/algebra/factorization/finite/field_properties.rs` 61 行，另 7 个 `migration.rs` 共 100 行）。修正之后只剩 4 个真正的删除：移入测试专用 `heads.rs` 的 `Function::degree`、`Function::head` 与 `Function::id`，以及移入测试专用 `calculus/migration.rs` 的 `Builder::raw_call`（`U-xtask`、`L-impl` 与该提交的说明）。
- 对第六批记录的更正：第六批记录的 [结果](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#结果) 写的是 360 行假行与 5 个真正的删除，其中第 5 个是改名的测试 `call_heads_map_to_their_records`。`U-xtask` 核对后指出，这个函数在 `registry/tests.rs` 中，是测试代码，也属于假行，所以应是 361 行与 4 个。第六批记录保持原文。
- 没有改的：`formal impact` 仍不计数新的本地切断点，也仍不报告义务、变异、提取根与受信理由的改动；这些改动继续逐条审查。是否要它报告这些改动，`U-xtask` 列为待问负责人的问题（U8，见 [待负责人确认或回答](#待负责人确认或回答) 第 3 项）。负责人 2026-10-29 决定让它报告（[2026-10-29 的答复](#2026-10-29-的答复) 第 3 项），由线 5 实现，尚未合并（见 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围)）。

### 文字的规则

`903b127` 改动 `docs/formal-verification.md`、重写与请求上下文两个组件的 `proof.md`、`verification/legacy.json` 的说明与 `xtask/src/formal/legacy.rs` 的注释：

- `used_by`：`models.json` 的 `used_by` 列出的是经陈述与证明中的常量到达模型某个声明的登记定理，这比依赖模型的行为宽：`Arc` 的使用者中 `put_goal_spec`、`put_pair_spec`、`push_goal_spec` 与 `empty_slots_spec` 只到达它的结构。原文说所列证明依赖模型的定义；现在写明数据所遵循的这条可达规则。这是第六批协调事项中“口径的说明仍待统一”一项。没有命令计算或核对 `used_by`。这一口径在合并时没有负责人的回答（见 [待负责人确认或回答](#待负责人确认或回答) 第 4 项），负责人 2026-10-29 确认按常量可达登记（[2026-10-29 的答复](#2026-10-29-的答复) 第 4 项）。
- 收据一节点名前提项的打印记录 `premise_terms`，并写明前提检查的结论记在 `premises` 之下。
- 遗留清单：一个条目在登记的目标证明该函数时离开清单，或者经审查、在该函数已不是生产函数时离开，与 `formal check` 和 `formal impact` 原来的处理一致。文档、`legacy.rs` 的注释、`legacy.json` 的说明与 `legacy write` 记录的说明都改为这样写；`legacy write` 在清单已存在时的错误文字由 `it only shrinks by proofs` 改为 `it is written only once`。检查的行为不变。这是规则的陈述，合并时本机的记录中没有负责人对它的回答（见 [待负责人确认或回答](#待负责人确认或回答) 第 2 项）；负责人 2026-10-29 确认了这条规则，并要求同步修改本仓库的契约（[2026-10-29 的答复](#2026-10-29-的答复) 第 2 项）。
  - 本仓库 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 的“遗留清单的变化”一条（第 132 行）原写“遗留清单只因实际证明而缩小，移出清单的函数须有取得收据的目标覆盖”，与改写后的文字不一致，第六批的 2 个与本线的 11 个过时键也不是因证明而离开清单的。按这一答复，本次把这一条改为：条目只在两种情形下离开清单，即登记的目标证明了该函数（移出的函数须有取得收据的目标覆盖），或者经审查、该函数已不是生产函数（`cargo xtask formal check` 把它报为不再存在的遗留函数）；仍是生产函数而没有目标证明的函数不能离开清单；新增的未证明生产代码不能进入已验证范围的一句不变。这一条引用负责人 2026-10-29 的答复与本记录。契约的其余部分不变。
- 重写与请求上下文两个组件的 `proof.md` 各改两行，只把 `used_by` 所列的定理由“依赖”模型改写为“到达”模型，不是 CAS-REWRITE-001 或 CAS-CTX-001 的新版本，两份提案记录不改。
- `formal impact` 一段写明：它比较基线与检出的清单，删除的函数按基线的类别分类，包括移动的文件与变成只含测试的文件中的函数。离开遗留清单的键中，函数仍存在而没有目标证明的会使它失败；加入清单的键、登记表与可信边界的范围变更也会使它失败。函数已不存在的键离开清单不失败：基线仍有该函数时它被列为删除；基线已没有时不出现在任何一行，所以审查要比较基线与检出的遗留清单。

### 有限域的存储测试与过时的遗留键

`a976c2b`：`src/algebra/factorization/finite.rs` 原以 `#[path = "finite_storage_tests.rs"] mod storage_tests;` 声明存储测试。清单只读模块名，因而漏掉了并不存在的 `finite/storage_tests.rs`，把真正的文件中的 6 个测试函数当作生产函数，它们因此有遗留键。文件原样移到 `finite/storage_tests.rs`（改名相似度 100%），去掉 `#[path]`，`#[cfg(test)]` 与测试不变，功能文档 `docs/features/algebra/factorization.md` 随之更新。

`d29eed4` 删去 11 个函数已不是生产函数的遗留键；没有仍是生产函数的函数因此离开清单，也没有登记任何取代项：

| 遗留键 | 函数怎样不再存在 | 取代它的 |
| --- | --- | --- |
| `src/algebra/factorization/finite.rs#Field::remainder_in_place` | 素域改用共享的单变量算法时删除（`9020f30`，PR #38） | 除法改由通用的 `src/algebra/field/univariate.rs#remainder` 完成 |
| `src/context.rs#Context::call_frames` | `3206bc5`（PR #30） | `Context::frame_totals` 的下标循环，由 `context-budget` 证明 |
| `src/context.rs#Context::with_command` | `3206bc5`（PR #30） | 成对的 `Context::enter_command` 与 `leave_command`，都由 `context-budget` 证明 |
| `src/environment.rs#Environment::collection` | 改名为 `Environment::whole_binding`（`d97d4b6`，PR #58） | `whole_binding` 是没有证明的新函数，不加入遗留清单 |
| `src/repl.rs#work_option` | `7bb08b4`（PR #58） | 公开的 `command::split_work_option`，行为不同的新函数 |
| `src/algebra/factorization/finite_storage_tests.rs` 的 6 个函数：`inverse`、`oracle_divide`、`oracle_gcd`、`reference_gcd`、`remainders_and_gcds_match_independent_word_arithmetic` 与 `temporary_reuse_preserves_all_budget_failures_and_inputs` | `a976c2b` 之后在测试模块 `finite/storage_tests.rs` 中 | 不是生产函数，没有取代项 |

- 前五个键是第六批记录待决定事项中的范围外过时键，由本线按 2026-10-26 的授权处理。这五个函数在 `bac5410` 上都已不存在，`formal check` 在那里把它们报为 `legacy function no longer present`；`formal impact` 不为它们输出任何一行，审查按两侧遗留清单的比较核对（`L2-review-xtask-3`、`L2-review-docs-3`）。
- 后六个在 `bac5410` 上被当作生产函数，`formal impact --base b40ca97` 把它们列为 `removed: … (legacy at the base)`。

### 新的定理与变异

`82b37fd`，目标 `interval-arithmetic`：

- `compare_eq` 把 `src/numerical.rs#compare` 写成其生成定义的一个无条件等式（没有前提）。它依次陈述：计费 1 个单位；在计费后的上下文中经 `Context::bits` 检查位数，对 $a = p/q$ 与 $b = r/s$ 检查的是 $\max(\beta(p) + \beta(s), \beta(r) + \beta(q))$，其中 $\beta$ 是外部 `BigInt::bits` 给出的位数，加法是 `u64` 的饱和加法；取 `number::dyadic_cmp` 返回的序，它返回 `None` 时取外部 `Ratio::cmp` 按原来的次序（ $a$ 对 $b$）比较两个值返回的序；计费 0 个单位后返回这个序。每个 `?` 以其错误与所返回的上下文结束函数。定理登记在新义务 `comparison` 之下；没有定理说这个序就是两个值的序。
- 三个新变异：`compare-cross-terms-swapped`（把位数检查第一个和中第二个值的分母换成第一个值的分母，即以 $\beta(p) + \beta(q)$ 代替 $\beta(p) + \beta(s)$；名称中的“交换”并不准确，见 [审查留下的细节意见](#审查留下的细节意见)）与 `compare-fallback-reversed`（交换回退比较的操作数）必须使 `compare_eq` 失败；`round-rational-relation-reversed`（交换给出 `round_rational` 关系的那次比较的操作数）必须使 `round_rational_eq` 失败。
- 目标由 8 项义务、80 个定理、31 个变异增为 9 项、81 个、34 个。`compare_eq` 的公理审计只有标准公理与本目标原有的无约束声明。

`93982bb`，目标 `monomial-orders`：

- 已有的 `cmp_eq` 在一个前提下陈述 `Monomial::cmp`：第一个单项式的序为块序时，块和不溢出 `u64`；已有的 `partial_cmp_eq` 要求指数个数不超过 $2^{32}$。新增三个定理：
  - `cmp_tags_differ`：两个单项式的序标签的派生比较 `tagCmp` 不相等时，`cmp` 返回它，不读指数与次数；
  - `cmp_block_fails`（由 `compare_blocks_fails` 得到）：两个单项式都带第一个单项式的块序 `Block first` 的标签，且 `compare_blocks` 读到的块和不能放进 `u64` 时，`cmp` 失败；
  - `partial_cmp_cmp`：对每一对单项式，`partial_cmp` 调用 `cmp`，以 `Some` 返回其结果，或同样失败。
- 三个定理登记在义务 `cmp-returns` 之下；新变异 `partial-cmp-swapped` 交换这次调用的操作数，必须使 `partial_cmp_cmp` 与 `partial_cmp_eq` 失败。目标由 46 个定理、9 个变异增为 49 个、10 个，义务仍为 9 项；新定理只用标准公理。

这些定理与所在目标的其他定理一样是结构性的：它们陈述代码所做的调用与分支，不陈述比较结果是值的序。

### 移入 `proves` 的 45 个函数

`2af8bfb` 按同一准则移动 45 个函数：一个函数只有在本目标登记的定理覆盖它的每个分支时才列入 `proves`。覆盖的方式有两种：生成定义（连同其 `_loop` 定义）是一个无条件等式的对象，等式按源码次序陈述每次调用与每个分支，每个 `?` 写成 `tryError` 或 `tryCheck`；或者由分情形的定理覆盖，其前提穷尽各分支所依赖调用的 Rust 结果。被切断与外部调用的结果作为值出现，被调用者在 Lean 一层的失败不算分支。这是第六批移动 40 个区间方法时用的准则（`U-legacy`）。

| 目标 | 函数 | 覆盖 |
| --- | --- | --- |
| `interval-arithmetic` | `src/numerical.rs#round_rational` | `round_rational_eq`：无条件等式，只绑定值、精度、舍入方式与上下文，按次序陈述 `precision_bits`、`canonical`、`round` 与 `compare` 四次带 `?` 的调用和最后的 `Ok`；登记在义务 `rounding` 之下，变异 `round-rational-relation-reversed` 只使它失败 |
| `interval-arithmetic` | `src/numerical.rs#compare` | `compare_eq`（见上） |
| `monomial-orders` | `src/algebra/multivariate.rs#Monomial::cmp` | 按两序的派生比较分情形：不相等时为 `cmp_tags_differ`；相等而第一个单项式的序不是块序，或是块序且块和不溢出 `u64` 时为 `cmp_eq`；相等、为块序且块和溢出时为 `cmp_block_fails` |
| `monomial-orders` | `src/algebra/multivariate.rs#Monomial::partial_cmp` | `partial_cmp_cmp`，对每一对单项式无条件成立 |
| `univariate-arithmetic` | 41 个，见下 | 37 个各由生成定义的一个无条件等式覆盖；`Polynomial::add` 与 `FieldPolynomial::combine` 除等式之外，其循环的每个分支各有定理（`add_loop` 3 个：迭代结束、`accumulate` 失败与继续；`combine_loop` 6 个：迭代结束、计费、取系数、相加与插入各自失败，以及继续）；`trim` 由 `prime_trim` 对每个输入以对循环的归纳陈述（在已审查的向量模型下，不用公理）；`zeros` 由 `prime_zeros` 与 `prime_zeros_fails` 按 `cells` 的成功与失败分情形覆盖 |

`univariate-arithmetic` 的 41 个函数：

- 数域（`src/algebra/number_field.rs`）：`FieldElement` 的 `add`、`subtract`、`multiply`、`divide`、`binary` 与 `storage_cost`，`NumberField` 的 `compatible`、`element`、`inverse`、`rational`、`reduce` 与 `storage_cost`，以及 `bound`；
- 数域上的多项式（`number_field/polynomial.rs`）：`FieldPolynomial` 的 `coefficient`、`combine`、`constant`、`degree`、`div_rem`、`from_rational_polynomial`、`gcd`、`insert`、`pair`、`storage_cost`、`subtract` 与 `zero`；
- 有理多项式：`Polynomial` 的 `accumulate`、`add`、`constant`、`degree` 与 `insert`（`polynomial.rs`），`Polynomial::check_input`（`polynomial/algorithms.rs`）与 `Bezout::storage_cost`（`polynomial/advanced.rs`）；
- 实代数数：`RealAlgebraic::rational` 与 `real_algebraic/arithmetic.rs#rebind`；
- 有理数的原语（`src/number.rs`）：`preflight`、`binary` 与 `coefficient_product`；
- 系数映射：`factorization/integer.rs#small_residue` 与 `factorization/modular.rs#reduce`；
- 素域的稠密形式（`factorization/finite.rs`）：`trim` 与 `zeros`。

前 39 个是第六批 A 线扩充提取之后有定理陈述的遗留函数（cas/0.5/V02/T01），`trim` 与 `zeros` 是素域稠密表示精化中的辅助函数（cas/0.5/V02/T02）。

结果：

- 三个目标的 `proves` 分别由 45、6、87 个增为 47、8、128 个，`unclosed` 分别由 26、2、118 个减为 24、0、77 个。
- `verification/legacy.json` 连同上一节的 11 个过时键共少 56 个键（2456 个减为 2400 个），没有增加的键，也没有改动的摘要。
- 定理没有改动。`2af8bfb` 改 17 个文件：`verification/legacy.json`（删去 45 个键）、`targets.json`（`proves`、`unclosed` 与目标的说明）、四个证明模块的文档注释，以及把这些函数称为遗留或未闭合的 11 份文档；文档改为说它们按其所做的调用证明，并照旧说明没有陈述结果的正确性。

仍为 `unclosed` 的有：`number::accumulate`（三个定理都假设运算是加法或减法，`debug_assert!` 的其余分支没有陈述）、`number::validate`（没有定理在每个输入上以它为对象）、`RealRoot::rational`（没有定理以它为对象）、`cells`（只经其结果进入定理），以及 `round`（定理以检查成功为前提）；`univariate-arithmetic` 到达的其余遗留键也没有登记的定理以它们为对象（`L-impl`、`L2-review-moves-ua-3`）。

所依据的授权：

- `round_rational`：负责人 2026-10-26 在 PR #60 合并之后允许移入（[授权与联系](#授权与联系)）。
- `compare`、`Monomial::cmp` 与 `partial_cmp`：属于 2026-10-26 的原授权（第六批记录的 [负责人的决定](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#负责人的决定)）。
- 11 个过时键中的前五个：负责人 2026-10-26 在 PR #60 合并之后允许本会话处理（[授权与联系](#授权与联系)）。
- `univariate-arithmetic` 的 41 个键与 6 个存储测试的键，共 47 个：超出负责人明确列出的项，合并时本机的记录中没有负责人对它们的批准；负责人 2026-10-29 确认了这 47 个改动。
  - 负责人明确列出的是：2026-10-26 修改 `legacy.json` 的列出项（区间方法、`round`、`compare`、`Monomial::cmp` 与 `partial_cmp`，以及过时键 `Builder::raw_call` 与 `elementary.rs#small`），PR #60 合并之后的 `round_rational` 与五个范围外的过时键；同时把第六批记录其余的未决事项交由该会话处理。
  - 第六批记录的 [协调事项](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#协调事项) 写明，A 线新近有定理陈述的遗留函数（这里的 39 个）“移出遗留清单需要负责人另行授权”。`trim` 与 `zeros` 不是第六批的未决事项；6 个存储测试的键是本线的 `a976c2b` 移动文件之后才不再是生产函数的，也不是。
  - 本线依据把其余未决事项交由该会话处理的那句话移出了这 47 个键，但那句话没有写明它们。调研 `U-legacy`（第 1 个待问负责人的问题）与 `U-xtask`（U11）都曾把它们列为待问负责人的问题；第三轮文档视角的审查（`L2-review-docs-3`，细节意见）没有找到回答的记录，建议合并之前请负责人确认。本机的记录中没有 PR #63 合并之前取得这一确认的记载。审查同时确认 56 个删除都符合文档的规则。
  - 合并之后，这 47 个改动列为 [待负责人确认或回答](#待负责人确认或回答) 的第 1 项，不确认时撤回。负责人 2026-10-29 确认（[2026-10-29 的答复](#2026-10-29-的答复) 第 1 项），不撤回。

### 两个变异的 `fails`

门的收据记下每个变异实际失败的定理（`failed_theorems`）；PR #61 起，变异构建中的错误按 Lean 记录的声明范围归属到定理。`245d8b0` 收紧两个列出了不失败定理的列表：

- `function-registry` 的 `named-skips-last-byte`：只有 `named_loop_eq` 失败，用到它的 `named_eq` 借 Lean 的错误恢复仍能繁饰。这是第五批转告、第六批协调事项中“仍待收紧”的一项。
- `univariate-arithmetic` 的 `coefficients-cost-bound-after-loop`：只有 `coefficients_cost_loop_bound_fails` 失败，`coefficients_cost_loop_step` 不失败。

判定只要求列出的定理之一失败，所以原来的列表是可靠的，现在是确切的。`interval-arithmetic` 与 `monomial-orders` 没有变异列出不失败的定理。本线改动或新增的 6 个列表在 `5846e6b` 的门运行与合并依据的门运行中都与收据的 `failed_theorems` 相同。

### 审查

四个视角各自独立、只读地审查：`interval-arithmetic` 与 `monomial-orders` 的移动（moves-ia）、`univariate-arithmetic` 的移动（moves-ua）、`xtask`，以及文档与登记表和遗留清单的一致（docs）。

- 第一轮（对象 `9ee3d0c`，最初实现的顶端）：
  - xtask 与 docs 两个视角不接受，各有一条阻塞项：顶端只有四个目标的单目标运行 `20261027T201146Z`（`TARGET_VERIFIED`，138 个变异全部被拒绝），没有覆盖 `series-summation` 的完整门运行，收据不会是 `CURRENT`；`series-summation` 只改了模块文档与登记表中的说明。
  - moves-ia 与 moves-ua 接受，各有同一条应修项。
  - 另有应修项：基线一侧修正的回归测试在去掉修正时不失败；`formal impact` 仍只比较 `git diff --name-only` 列出的文件；文档两处措辞。
  - 在此之前还有两次运行（`20261027T103848Z`、`20261027T150055Z`）在 `univariate-arithmetic` 的变异阶段被终止，没有收据。
- 修订（`L2-fix-1`）：八条意见都成立，都已改正，分支为 `32d351f`。其上的完整门运行 `20261028T012909Z` 为 `REQUIRED_TARGETS_VERIFIED`：12 个目标，245 个变异全部被拒绝，收据为 `CURRENT`。
- 第二轮（`32d351f`）：四个视角都接受。应修项有两条：impact 一段说函数已不存在的键会列为删除，而基线已没有该函数时它不出现在任何一行；变基后的顶端还没有 `CURRENT` 的收据。前者在第 2 个提交中改正（`d95b69a` → `3570b1e`，`git range-diff bac5410..32d351f bac5410..9ff5109` 中其余 7 个提交为 `=`，分支顶端成为 `9ff5109`），只改 `docs/formal-verification.md` 的 impact 一段与该提交说明的末段；后者由变基后的运行解决（见 [变基与完整检查](#变基与完整检查)）。
- 第三轮（`9ff5109`）：四个视角都接受，只有细节意见（见 [审查留下的细节意见](#审查留下的细节意见)）。
  - moves-ia 与 moves-ua 逐个函数对照生成定义与 Rust 源码，尝试反驳每个分支的覆盖，没能反驳。
  - xtask 以编译器输出的依赖信息为准核对生产清单，并对 `production_of` 做变异，变异都被测试发现。

## 变基与完整检查

### 变基到 d8839e0

完整检查加速第二轮第一批经 casxi-cas PR #61 合并为 `d8839e0`（2026-10-28T01:48:46Z，[执行记录](2026-10-27-formal-declaration-ranges-and-tool-failures.md)）。线 L 变基到它（`L3-rebase`），顶端为 `5846e6b`。

- 冲突只在 `xtask/src/formal/lean.rs` 的模块文档与 `docs/formal-verification.md` 的收据一段。两边都保留：模块文档既写 main 加入的声明范围，也写本线的 `check_file` 及其三个调用者；收据一段保留 main 新加的 `declaration_ranges`、`seeded_from`、`failed_theorems` 与 `unattributed_errors`，本线的 `premise_terms` 一句只出现一次。
- 第 3 至 8 个提交的 range-diff 为 `=`，第 1、2 个只在这两处冲突不同；这两个文件之外，净补丁与 `bac5410..9ff5109` 逐字节相同。
- `cargo fmt`、两种 clippy、`cargo test -p xtask`（125 个）、`cargo xtask docs check` 与 `formal check` 通过，`formal impact --base d8839e0` 为 `NO_SCOPE_REDUCTION`。
- 在 `wave7` 中经 `heavy.sh` 运行：四个目标的单目标运行 `20261028T055824Z`（`TARGET_VERIFIED`，138 个变异全部被拒绝）；全部目标的门运行 `20261028T080838Z`（08:08:38Z 至 11:40:50Z）为 `REQUIRED_TARGETS_VERIFIED`，12 个目标，245 个变异全部被拒绝，资格回归 108 例 `QUALIFIED`，`prime-field` 前提的文本与展开项比较都是 `SAME`，`formal receipt` 报 `CURRENT`。
- 两个独立核查都接受：
  - 冲突解决与变基的忠实（`L4-verify-resolution`）；
  - 门的规则（`L4-verify-gate`）：按声明范围归属，每个 `fails` 名称都是本目标证明模块的顶层定理，本线改动或新增的 6 个列表与 `failed_theorems` 相同；本线没有改动的列表中，有 57 个列出的定理少于实际失败的定理（规则允许），另有 3 个 `collection-*` 变异列出不失败的定理，属于 main 原有的登记。

### 第一次完整检查停下

2026-10-28T21:42:33Z，在 `wave7` 中对 `5846e6b` 经 `heavy.sh --front cargo xtask check --slow` 取得槽位 3。11 秒之后（21:42:44Z），F04–F06 会话的 casxi-cas PR #62（`feat/foundation-next`）合并为 `b40ca97`。

- PR #62 改了本线也改的 `verification/targets.json`、`docs/formal-verification.md`、`docs/features/README.md` 与重写组件的 `proof.md`，合并后的树不会是这次检查的树。
- 合并的证据只能是树与合并提交相同的、已评审的 head 上的完整检查（[CAS 证明驱动开发规范](../../../docs/governance/cas-proof-development.md#准入)），所以 21:56:50Z 停下这次检查（信号 TERM，用时 856.6 秒，第六步 release 测试进行中），改为变基。
- 检查目录 `artifacts/validation/20261028T214233Z` 只有前五步的日志，没有摘要，不是证据。

### 变基到 b40ca97

线 L 再变基到 `b40ca97`（`L5-rebase`），顶端为 `245d8b0`。

- 唯一的冲突在第 5 个提交（`8f3fec6` → `82b37fd`）生成的 `docs/features/README.md` 数值一表：取 main 的 binary64 一行，`elementary-enclosures` 的定理数取本线的 167（main 的 166 加上 `compare_eq`）；`cargo xtask docs index` 重新生成的字节相同。
- `verification/targets.json`、`docs/formal-verification.md` 与 `docs/domains/cross-cutting/rewriting/proof.md` 自动合并，main 与本线的文字各出现一次。
  - `targets.json` 等于按条目的三方合并：PR #62 改了 `binary64-eft`、`rewrite-matcher`、`collection-values` 与 `collection-costs`，新增 `binary64-interval`；本线改了 `function-registry`、`interval-arithmetic`、`monomial-orders`、`univariate-arithmetic` 与 `series-summation`。两组作为 JSON 值不相交；PR #62 在 `interval-arithmetic` 中只把一条陈述里的 U+2260 写成转义 `\u2260`，结果保留了它。
  - `legacy.json` 与 `5846e6b` 逐字节相同，main 没有改它；main 新加的 `proves` 键都不是遗留键。
- range-diff 中 7 个提交为 `=`，第 5 个只在 README 的上下文行不同。作者、作者日期与提交说明都不变，提交者日期为 2026-10-28T17:00（America/Los_Angeles）。
- 经 `heavy.sh --short` 的检查都通过：`cargo fmt`、两种 clippy、`cargo test -p xtask`（127 个：main 的 123 个加本线的 4 个）、`cargo xtask docs index` 与 `docs check`；`formal check` 为 `METADATA_ONLY`，14 个规格模块、321 个已证明（main 的 276 个加 45 个）、2400 个遗留，没有过时的键；`formal impact --base b40ca97` 为 `NO_SCOPE_REDUCTION`，共 10 行：6 个存储测试函数的 `removed: … (legacy at the base)`，以及 4 行证明源码改动（`IntervalArithmetic.lean`、`MonomialOrders.lean`，以及 `SeriesSummation.lean` 与 `UnivariateArithmetic.lean` 的文档注释）。
- 两个独立核查都接受，只有细节意见：冲突解决与变基的忠实（`L5-verify-resolution-1`）；门与登记表的静态一致（`L5-verify-gate-1`：304 个变异的 426 个 `fails` 名称都是本目标的顶层定理，45 个移动的函数所在的源文件 PR #62 都没有改）。

`245d8b0` 的完整检查第一次于 2026-10-29T00:25:03Z 以 `--front` 排队，00:26:05Z 在开始之前撤下：F04–F06 会话在 00:12:02Z 以 `--front` 排了工作树 `foundation-next` 的完整检查，排在前面。那次检查的树是 `b40ca97` 上暂存的改动（该工作树的 `artifacts/foundation-next/builtin-soundness-ready-20261029/freeze.json`，00:10:09Z），它与本线都改了 `verification/targets.json`、`docs/features/README.md` 与重写组件的 `proof.md`，先合并的话本线要再变基。那次检查 01:28:12Z 取得槽位；`heavy.sh` 的事件日志在 07:01:32Z 记下它的包装进程丢失（`wrapper-lost`）并回收槽位。本线于 07:12:54Z 重新排队。

### 合并依据的完整检查

在 `wave7` 中对 `245d8b0` 的干净工作树经 `heavy.sh --front cargo xtask check --slow` 运行，07:13:04Z 取得槽位 1，11:38:21Z 结束，退出码 0，用时 15,917.8 秒。

- 检查摘要 `artifacts/validation/20261029T071304Z/summary.json`（SHA-256 `642c6011877565f5e9a834d4a347e8ea0902b18f906291df9abcf2a39f237e3a`）：结果为 `pass`，HEAD 为 `245d8b0`，`dirty` 为 `false`，九步的退出状态都是 0，形式化一步用时 14,565.7 秒；debug 与 release 各 1,662 项测试通过（含以 `--include-ignored` 运行的慢测试，0 失败），文档测试 11 项。
- 门运行 `artifacts/formal/runs/20261029T073536Z`（07:35:36Z 至 11:38:21Z），收据 SHA-256 `a0b1166237b8833b78609431eaf647bc380e8ede62780690860da2c1c266f713`：
  - `REQUIRED_TARGETS_VERIFIED`，`complete` 为 `true`，`failures` 为空；结果都由本次运行产生，没有复用；
  - 资格回归 109 例、0 例失败，为 `QUALIFIED`；14 个登记的规格模块构建并通过公理审计；
  - 13 个目标都构建并通过公理审计；304 个变异全部为 `REJECTED`，没有变异带未归属的错误；本线新增或改动了变异的四个目标为 `interval-arithmetic` 34 个、`monomial-orders` 10 个、`univariate-arithmetic` 62 个与 `function-registry` 32 个变异；
  - `prime-field` 的前提 `Casxi.Proofs.PrimeField.Charges.Laws` 重述 `context-budget` 的 `Casxi.Proofs.ContextChargeLaws.charge_laws`，文本与展开项比较都是 `SAME`（两侧各 242 行）；
  - 工具链为封存的 `darwin-arm64-lean-4.31.0-aeneas-d119a47-prefix-v1`，安装摘要 `a54fcab1…`。PR #63 的正文写明 `cargo xtask formal receipt` 报 `CURRENT`；本记录写作时按 `git show ab003f6:<路径>` 重算了收据的 409 个输入，逐一相同，`src/`、`verification/`、`xtask/src/` 中跟踪的文件与 `Cargo.toml`、`Cargo.lock`、`rust-toolchain.toml` 都在输入中。
- 检查结束时 `origin/main` 仍为 `b40ca97`，不需要再变基。PR #63 于 2026-10-29T12:12:41Z 以合并提交合并（`ab003f6`），合并提交的树就是检查的树。`formal check` 在这棵树上报 321 个已证明函数、2400 个遗留函数。

### 磁盘

门运行期间，Repository 盘的可用空间一度很低：检查加速会话的清理记录写的是 10:46Z 降到 18 GiB，F01–F03 的会话 10:48Z 看到 24 GiB。按 `heavy.sh` 的事件日志，10:46Z 占着槽位的是线 L 的完整检查（`wave7`，租约 `L000000707`）、两次形式化目标运行（工作树 `hypergeometric` 中的 `L000000681`，以及 `artifacts/casxi-cas/scratch/F4-integrate/run` 中的 `L000000764`）与 casxi-system 的一次 unittest（短任务槽）；清理记录的 README 写的“几个完整检查在形式化一步”与此不符。据检查加速会话的交接，本线的检查开着增量编译，`wave7` 的 `artifacts/formal/cargo-target` 已有约 78 GB。处理：

- F01–F03 的会话于 10:49:07Z 从 `wave7` 的 `artifacts/formal/cargo-target` 删去 30 分钟以前的增量会话与 `build/casxi-cas` 单元（各 180 个，最近的 46 个保留；检查加速会话的交接记为约 60 GiB），可用空间由 24 GiB 增至 84 GiB。10:49:31Z 起，一个后台循环每 10 分钟对 `wave7` 与 `hypergeometric` 两个工作树的 `artifacts/formal/cargo-target` 做同样的删除（只删 30 分钟以前的单元），直到线 L 检查的日志出现 `EXIT`（检查于 11:38:21Z 结束）；两个工作树的运行目录都没有动。检查加速会话删去自己旧运行中的 `stage`、`package`、`.lake` 与工作树的 `target/`（约 7 GiB）。可用空间回到约 92 GiB。
- 经用户批准，检查加速会话于 10:51:52Z 至 10:54:16Z 删去工作树 `foundation-next` 的 `artifacts/formal/cargo-target`（448 GB，Charon 提取用的 Cargo 构建缓存，可以重建；其属主会话联系不上），可用空间增至约 539 GiB。清理记录在 `projects/calculator/archives/disk-cleanup/20261029T105152Z/`（相对 Repository 根，`README.md` 与 `cleanup-result.json`）。
- 删去的都是可以重建的构建缓存，不是收据的输入。`wave7` 的门运行照常完成，结果见上；`hypergeometric`（线 2，叠在线 1 之上）中的三目标运行 `cargo xtask formal run --target univariate-arithmetic --target context-budget --target prime-field`（06:50:37Z 取得槽位 3）在清理循环期间进行，12:37:46Z 以 0 结束。

运行之后删去了 `wave7` 的 `artifacts/formal/cargo-target`。门运行目录按与检查加速会话的约定完整保留，约定保留到它的比较做完；它以 APFS 克隆复制到 `artifacts/casxi-cas/scratch/check-speed/batch2/baseL/`（附 `MANIFEST.sha256`）之后告知原目录不必再保留，于是删去其中的 `backend` 与 `stage`，保留收据、日志、LLBC 与生成文件（6.8 GiB）。本线较早的六个运行目录只保留收据、日志与审计等（各约 245 MB 至 279 MB；两次被终止的运行没有收据）。工作树 `wave7` 保留，按清理规则经用户确认后再移除。

## 状态

[0.5 阶段状态](../../archive/cas-0.5.md) 中随 PR #63 与负责人 2026-10-29 的答复改动的行如下。状态值都不变：没有任务因 PR #63 满足全部交付条件（见 [精确的工作量计数](#精确的工作量计数)），已结案的任务只追加证据。

- cas/0.5/V00/T03（COMPLETE / QUALIFIED）：追加 `formal impact` 基线一侧的修正及其仍有的限制，含基线的登记表或遗留清单不能解析时跳过相应的比较（第七批之前已是如此）；它不报告的改动，写明负责人 2026-10-29 决定扩大、由线 5 实现、尚未合并。
- cas/0.5/V00/T05（COMPLETE / PASS）：“清单只因证明而缩小”改为只指交付时；追加 11 个过时键的删除与遗留清单规则的文字，写明 6 个存储测试的键与规则的文字超出负责人原先明确列出的项、负责人 2026-10-29 已确认，本仓库契约中的这一条随之改为同一规则（见 [2026-10-29 的答复](#2026-10-29-的答复) 第 1、2 项）。
- cas/0.5/V02/T01（IN PROGRESS / QUALIFIED）：39 个函数移入 `proves`，注明负责人 2026-10-29 的确认；负责人 2026-10-28 的决定 1。
- cas/0.5/V02/T02（IN PROGRESS / QUALIFIED）：三个新定理与变异 `partial-cmp-swapped`，它们与 `cmp_eq` 覆盖每一对单项式只靠义务文字中的分情形；`Monomial::cmp`、`partial_cmp`、`trim` 与 `zeros` 移入 `proves`（`trim` 与 `zeros` 注明负责人 2026-10-29 的确认）；未覆盖加上负责人 2026-10-28 的决定 1 改记到本任务的分解路径提取，以及三者穷尽每一对单项式没有 Lean 定理。
- cas/0.5/V03/T02（IN PROGRESS / QUALIFIED）：`named-skips-last-byte` 的 `fails` 收紧，写在已证明的部分。
- cas/0.5/V04/T01（COMPLETE / QUALIFIED）：未覆盖中的遗留函数标明是结案时的，追加 `round_rational` 与 `compare` 移入 `proves`。
- cas/0.5/V04/T02（IN PROGRESS / QUALIFIED）：`compare_eq` 与三个变异；`round_rational` 与 `compare` 移入 `proves`。
- 里程碑 cas/0.5/V04 的说明补上第七批；页首的概述与“下一步”第 1、5 项随之更新：页首概述补上负责人 2026-10-29 的答复与线 5；第 1 项写明检查加速第二批已经 PR #64 合并、线 1 与线 2 已变基到 `main@095ceee`，并加上线 5；第 5 项写明 `used_by` 的口径、47 个改动与遗留清单规则的文字经负责人 2026-10-29 确认、本仓库契约的这一条随之修改，`formal impact` 的报告范围见第 1 项的线 5，并指向 [2026-10-29 的答复](#2026-10-29-的答复)。“下一步”第 8 项（完整检查加速）由检查加速会话随其执行记录更新（本仓库 PR #116，`130ffd3`），本次没有改。cas/0.5/V02/T04（线 4）已有提交，但还没有合并的结果，状态行由线 4 的记录增加，本次没有加。
- 页首概述、V02/T01 与 V02/T02 两行注明 47 个改动经负责人 2026-10-29 确认；[CAS 当前状态](../../archive/cas.md) 中 0.5 阶段一格补上第七批的 45 个函数；[工作区](../../../../progress/WORKSPACE.md) 加一行第七批的工作树，其中线 1、线 2 与线 5 的基线写作 `main@095ceee`，线 3、线 4 写作 `245d8b0`，并注明实时核对 Git。
- 本仓库 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 的“遗留清单的变化”一条按负责人 2026-10-29 的答复修改，见 [文字的规则](#文字的规则)。

## 协调

- 检查加速会话（CAS 0.5.0 完整检查加速）：
  - 撤下第二批的完整检查（工作树 `formal-batch2`，08:19:54Z 以 `--front` 排队，08:26:29Z 撤下），让本线先合并。
  - 合并之后（12:13Z）发给它：合并提交 `ab003f6`；检查摘要的路径、SHA-256 与 `git.dirty`（`false`）；门运行目录的路径与收据的 SHA-256。
  - 它在 12:20Z 的交接记下：检查摘要与门运行目录已克隆到 `baseL/`，收据的 409 个输入与 `ab003f6` 逐一相同；第二批改以本线的检查为基线，已变基到 `ab003f6`（当时的顶端 `c82effd`），审查通过后在顶端跑完整检查。
  - 第二批相对 `ab003f6` 改 13 个文件（`git diff --name-only ab003f6 c82effd`，与下面合并的 `ab003f6..095ceee` 相同）：`xtask/src/check.rs`；`xtask/src/formal/` 的 `extract.rs`、`lean.rs`、`process.rs` 与 `qualify.rs`；`verification/qualification/cases.json` 与 `docs/formal-verification.md`；`AGENTS.md`、`CONTRIBUTING.md`、`README.md`、`docs/conventions/testing.md` 与 `docs/validation.md`；以及 `tests/environment/collections.rs`。对方事先通知本会话的清单（本机的 `coordination-2026-10-29.md`）写的是 `xtask/src/formal/` 的 `qualify.rs`、`extract.rs` 与 `check.rs`，其中 `formal/check.rs` 在 `ab003f6`、`c82effd` 与 `095ceee` 上都不存在，清单也没有 `lean.rs` 与 `process.rs`。线 1、线 2 的叠放与第二批只在 `cases.json` 与 `docs/formal-verification.md` 上相交，所以叠放的完整检查宜在第二批合并之后、变基到它的合并提交上再跑。
  - 后续（2026-10-29）：第二次变基的审查之后，第二批的顶端改为 `63f58b1`，只改最后一个提交说明中的计数，树与 `c82effd` 相同（`git range-diff`）；其完整检查通过之后，17:34:13Z 经 casxi-cas [PR #64](https://github.com/erthoaers/casxi-cas/pull/64) 合并，合并提交 `095ceee`（父提交 `ab003f6` 与 `63f58b1`，树与 `63f58b1` 相同）。它 17:45Z 的交接写明：已把合并提交、改动的文件与收据的变化通知 F01–F03 的会话，并请它以这次检查为基线；`wave7` 的门运行目录它已用完。顶端的完整检查、门运行与比较的结果见 [第二批执行记录](2026-10-29-check-speed-batch2.md)（本仓库 PR #116），不在本记录。
  - 线 5（2026-10-29）：F01–F03 的会话把线 5 的分支与它要改的文件（`xtask/src/formal/` 的 `legacy.rs` 与 `legacy/impact_tests.rs`，必要时 `registry.rs`，以及 `docs/formal-verification.md` 的 impact 一段）告知检查加速会话。后者的交接（`artifacts/casxi-cas/handoff/2026-10-28-check-speed-3/HANDOFF.md`）记下它的答复：第三批不改这些文件；C5 的 runner 集合要给 `xtask/src/formal/` 下的文件分类（`legacy*` 在集合之外），线 5 新增的文件届时要归类；C5 可能改写“impact 的分类由门重证”一句，到时再排次序；第三批开工之前把它要改的文件发给 F01–F03 的会话。
- 2026-10-28T22:03Z 核对的本机会话列表中没有 F04–F06 会话，没能联系；它的工作树此后仍有经 `heavy.sh` 排队的运行（见 [变基到 b40ca97](#变基到-b40ca97) 的末段）。与它的范围有关的三点，本线都没有改动：
  - PR #62 的 binary64 证明路径仍说 UTF-8 模型的 `used_by` 记录证明体依赖其适配器的声明，与本线写明的可达规则说法不同（见细节意见）；
  - 合并依据的门运行中，F04–F06 范围内的四个目标有 15 个变异的 `fails` 列出了没有失败的定理（`rewrite-matcher` 3 个、`collection-values` 4 个、`collection-costs` 2 个、`binary64-interval` 6 个）。PR #62 改了前三个目标，新增 `binary64-interval`。15 个中有 11 个随 PR #62 登记；其余 4 个在 `d8839e0` 上已有相同的 `fails`：`collection-values` 的 `copy-skips-charge`、`slice-end-inclusive` 与 `text-counts-continuation`，以及 `collection-costs` 的 `cost-structure-without-overhead`。后三个在门运行 `20261028T080838Z` 中已列出不失败的定理（见 [变基到 d8839e0](#变基到-d8839e0)）。判定只要求列出的定理之一失败，所以判定仍可靠。
  - [CAS 当前状态](../../archive/cas.md) 中 0.5 阶段一格 cas/0.5/F04–F06 部分的“7530638 尚未推送或合并”已经过时：`7530638` 随 PR #62 合并（`b40ca97` 包含它）。这句属于 F04–F06 的范围，留给它的记录更正。
- 没有同步 Linear。

## 尚未完成的事项

### 其余四条线

以下四条线都没有合并，也没有合并的证据，本记录不记它们的结果。表中的基线、提交数与顶端是 2026-10-29T13:08Z 读取的快照：当时四条线的分支都基于 `245d8b0`（树与 `ab003f6` 相同）。各分支仍在推进，之后以实时 Git 为准。

| 线 | 任务 | 工作树与分支 | 提交（13:08Z 的快照） |
| --- | --- | --- | --- |
| 1 | cas/0.5/V02/T02：素域带余除法的 `PrimeDivRemImplements` 与 `begin_division` 的长度守卫 | `worktrees/casxi-cas/prime-division`，`verify/prime-division` | 3 个，顶端 `53116cb` |
| 2 | cas/0.5/F03/T02：超几何级数求值器的实现 | `worktrees/casxi-cas/hypergeometric`，`feat/hypergeometric-evaluator`，叠在线 1 之上 | 4 个（连同线 1 共 7 个），顶端 `b5f9a1f` |
| 3 | cas/0.5/V02/T01：多元有序除法与首一 GCD 的提取 | `worktrees/casxi-cas/multivariate-division`，`verify/multivariate-division` | 6 个，顶端 `bc6f05a` |
| 4 | cas/0.5/V02/T04：CAS-FIELD-001 版本 4 | casxi-cas 的 `worktrees/casxi-cas/field-spec-v4`，`verify/field-spec-v4`；本仓库的 `worktrees/casxi-build/field-spec-v4`，`docs/field-spec-v4`（自 `main@6954105`） | casxi-cas 8 个，顶端 `34b7644`；本仓库 2 个，顶端 `15fad27` |

快照之后（2026-10-29）：检查加速第二批经 PR #64 合并（`095ceee`，见 [协调](#协调)）之后，约 17:38Z 线 1 与线 2 变基到 `main@095ceee`（`S3-restack`）：线 1 的 3 个提交以 `rebase --onto 095ceee 245d8b0` 移动，没有冲突，顶端 `ad8abc1`；线 2 的 4 个提交移到 `ad8abc1` 之上，也没有冲突，顶端 `f954183`；两条线的净补丁不变，变基前的顶端保留为本地分支 `verify/prime-division-245d8b0`（`53116cb`）与 `feat/hypergeometric-evaluator-53116cb`（`b5f9a1f`）。18:01Z 再读时，线 1 的分支已在 `095ceee` 上改写为 3 个提交（顶端 `cc1c4d2`）。18:34Z 再读时，线 2 已移到 `cc1c4d2` 之上（4 个提交，顶端 `04bfa8f`）；线 3（7 个提交，顶端 `1e5f05f`）与线 4（casxi-cas 10 个提交，顶端 `541b879`；本仓库仍为 `15fad27`）仍基于 `245d8b0`。

次序：线 1 与线 2 叠成一条分支，只在顶端跑完整检查、从顶端开一个 PR；第二批已合并，完整检查在叠放变基到当前 `main` 之后的顶端上跑。之后按负责人 2026-10-28 的决定做线 3 与线 4，线 4 的第 5 至 8 项默认仍待负责人确认。

2026-11-01 补注：线 5 叠在线 2 之上，三条线于 2026-10-31 一起变基到 `main@1cc5a95`，2026-11-01 再变基到 `main@9ad8a6c`，作为合并列车经 casxi-cas [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并（`c80f526`），见 [合并列车](#合并列车线-1线-2-与线-5)。线 3、线 4 仍未合并，以实时 Git 为准；按负责人 2026-11-01 的决定 19，两条线叠成第二列车（见 [2026-11-01 的决定](#2026-11-01-的决定)）。线 4 的第 5 至 8 项默认此后已由负责人答复（见 [待负责人确认或回答](#待负责人确认或回答) 第 5 项）。其后两条线随第二列车经 casxi-cas [PR #68](https://github.com/erthoaers/casxi-cas/pull/68) 合并（`9e4f430`），见 [第二列车](#第二列车线-4-与线-3)。

### 线 5：`formal impact` 的报告范围

按负责人 2026-10-29 的答复第 3 项（见 [2026-10-29 的答复](#2026-10-29-的答复)），F01–F03 的会话另开线 5，让 `formal impact` 把新的本地切断点、删除或改名的变异、删除或改写的义务、提取根的改动与受信公理理由的改动也报为 `REVIEW_REQUIRED`。它属于 cas/0.5/V00/T03 的 `formal impact`（与 `f47dbe4` 相同）。线 5 没有合并，也没有合并的证据，本记录不记它的结果。下表是 2026-10-29T19:00Z 读取的快照，之后以实时 Git 为准。

| 线 | 任务 | 工作树与分支 | 提交（19:00Z 的快照） |
| --- | --- | --- | --- |
| 5 | cas/0.5/V00/T03：`formal impact` 的报告范围 | `worktrees/casxi-cas/impact-scope`，`feat/impact-scope`，自 `main@095ceee` | 1 个，顶端 `f3c1fc5`，没有推送 |

- 范围：`f3c1fc5` 只改 `xtask/src/formal/legacy.rs`、`xtask/src/formal/legacy/impact_tests.rs` 与 `docs/formal-verification.md` 的 impact 一段，不改检查加速会话负责的文件。线 1 至 3 的分支也改 `docs/formal-verification.md`，但不改 impact 一段。与检查加速会话的协调见 [协调](#协调)。
- 合并之前，`formal impact` 的报告范围不变，这些改动仍逐条审查（见 [其他未覆盖](#其他未覆盖)）。
- 2026-11-01 更正：上文“它属于 cas/0.5/V00/T03”一句保留原文。cas/0.5/V00/T03 已结案，扩大送审范围是 2026-10-29 新定的要求，按 [跟踪约定](../../../../docs/governance/tracking.md#编号与变更) 另建任务，不扩大已结案的结果；本记录的合并复核（`R7L-recheck-answers-1` 第 3 条细节意见）也指出了这一点。线 5 改记为新任务 cas/0.5/V00/T07，随合并列车合并（[PR #67](https://github.com/erthoaers/casxi-cas/pull/67)，`c80f526`），见 [线 5：`formal impact` 的送审范围](#线-5formal-impact-的送审范围)。

### 待负责人确认或回答

第 1–4 项负责人已于 2026-10-29 答复，答复见 [2026-10-29 的答复](#2026-10-29-的答复)，编号相同；第 5 项仍未答复。下面保留各项的问题，后附答复。

2026-11-01 补注：第 5 项此后由负责人 2026-10-29 的决定 6、7 与 2026-10-31 的决定 16（及其澄清 17）答复（见 [2026-10-29 至 2026-10-31 的其余决定](#2026-10-29-至-2026-10-31-的其余决定)），由线 4 的记录写明；第 6 项是合并列车加入的，负责人 2026-11-01 以决定 18 答复（见 [2026-11-01 的决定](#2026-11-01-的决定)）。

1. PR #63 已合并的 47 个 `legacy.json` 改动：`univariate-arithmetic` 的 41 个键（39 个 A 线函数与 `trim`、`zeros`）移入 `proves`，以及 6 个存储测试的键的删除。它们超出负责人明确列出的项，合并时本机的记录中没有负责人的批准（见 [移入 proves 的 45 个函数](#移入-proves-的-45-个函数) 中“所依据的授权”）。要负责人确认；不确认时撤回。
   - 已答复：负责人 2026-10-29 确认，不撤回。
2. 遗留清单规则的文字：`903b127` 改写了 `verification/legacy.json` 的 `description`、`docs/formal-verification.md` 中的规则、`xtask/src/formal/legacy.rs` 的注释与 `legacy write` 的文字，写明条目也可以经审查、在函数已不是生产函数时离开清单（见 [文字的规则](#文字的规则)）。这是规则的陈述：`U-xtask` 的 U10 写明由负责人决定，`legacy.json` 的 `description` 只在负责人明确授权时才改；`U-legacy` 的第 2 个待问负责人的问题问的也是这一条；`U-xtask` 把这一条、5 个范围外的过时键与 6 个存储测试的键（U11）列为同一个待负责人决定的问题。负责人 2026-10-26 允许本会话处理 5 个范围外的过时键（[授权与联系](#授权与联系)），删去它们与改写后的规则一致，但授权没有写明改写规则的文字；合并时本机的记录中没有负责人对 U10 或 `U-legacy` 第 2 问的回答。要负责人确认；不同意时撤回这些文字，检查的行为不受影响。
   - 本仓库的 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 第 132 行（“遗留清单的变化”一条）原写“遗留清单只因实际证明而缩小，移出清单的函数须有取得收据的目标覆盖”，与改写后的文字不一致；第六批的 2 个与本线的 11 个过时键也不是因证明而离开清单的。负责人确认之后以带日期与依据的决定修改契约的这一条，不确认时撤回 casxi-cas 的文字。
   - 已答复：负责人 2026-10-29 确认这条规则，casxi-cas 的文字保留；契约的这一条已按答复改为同一规则（见 [文字的规则](#文字的规则)）。
3. `formal impact` 的报告范围（`U-xtask` 的 U8）：是否要它也把新的本地切断点、删去或改名的变异、删去或改写的义务、改动的提取根与受信公理理由送审。现在这些改动逐条人工审查（见 [`formal impact` 的基线一侧](#formal-impact-的基线一侧)）。
   - 已答复：负责人 2026-10-29 决定让它报告这些改动，由线 5 实现，尚未合并（见 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围)）。2026-11-01：线 5 改记为 cas/0.5/V00/T07，已随合并列车合并（见 [线 5：`formal impact` 的送审范围](#线-5formal-impact-的送审范围)）。
4. `used_by` 的口径（`U-xtask` 的 U2）：调研建议在改写文字之前请负责人确认 `used_by` 按常量可达登记；`903b127` 已按这一口径改写文字（见 [文字的规则](#文字的规则)），合并时本机没有负责人回答的记录。
   - 已答复：负责人 2026-10-29 确认按常量可达登记。
5. 线 4 的第 5 至 8 项默认（见 [2026-10-28 的决定](#2026-10-28-的决定)）。尚未答复。
   - 已答复（2026-11-01 补注）：负责人 2026-10-29 的决定 6（原第 6 项）与 7（原第 5 项），以及 2026-10-31 的决定 16（原第 7、8 项，决定 17 是对它的澄清），见 [2026-10-29 至 2026-10-31 的其余决定](#2026-10-29-至-2026-10-31-的其余决定)；内容由线 4 的记录写明。
6. `formal impact` 送审范围中超出负责人 2026-10-29 第 3 项的两类（2026-11-01 加入）：同名而改动文件、模式或替换的变异，以及 `fails` 增加定理的变异。负责人列出的是新的本地切断点、删除或改名的变异、删除或改写的义务、提取根的改动与受信公理理由的改动；这两类是线 5 按第一轮代码与范围视角的应修项加入的，没有问负责人（见 [线 5：`formal impact` 的送审范围](#线-5formal-impact-的送审范围)）。它们只增加送审行，不放宽任何检查。要负责人确认；不确认时由后续改动撤回这两类，并在 casxi-cas 文档的 impact 一段写明它们不报告。
   - 已答复：负责人 2026-11-01 的决定 18 确认保留这两类，代码不改（见 [2026-11-01 的决定](#2026-11-01-的决定)）。

### 精确的工作量计数

2026-10-28 的核对报告 `W-check`（`artifacts/casxi-cas/handoff/2026-10-27-wave7/W-check.json`，以本仓库 `3b2d95d` 与 casxi-cas `b40ca97` 为基线，交叉核对三份逐里程碑的报告）逐项重数了 F01–F03 的会话负责的 40 个任务（cas/0.5/F01–F03 与 V02–V04）：

- 17 个 COMPLETE：F01–F03 的 26 个中 12 个，V02–V04 的 14 个中 5 个；其余 5 个 IN PROGRESS，18 个 PLANNED。
- 222 条验收条款：89 条 DONE、20 条 PARTIAL、113 条 OPEN；F03 另有 5 条负责人决定的条款，单独计数。

线 L 不关闭任何任务，cas/0.5/V02/T01、V03/T02 与 V04/T02 的验收条款都没有因此完成。按 `W-check` 的判定，只有 cas/0.5/V02/T02 的第 17 条“`Monomial` 自定义的 `Ord` 是全序”由 PARTIAL 改为 DONE，而且带条件：只对满足第 18 条不变式（次数等于指数和）的键成立，第 18 条“存储的键满足条目不变式”仍为 OPEN；`W-check` 还写明有序映射（`BTreeMap`）模型尚无目标安装。按这一口径，合并之后的条款总数是 90 条 DONE、19 条 PARTIAL、113 条 OPEN。条款的状态是 `W-check` 的分析，不是状态页的状态值。

### 审查留下的细节意见

第三轮审查与两次变基的核查只留下细节意见，合并前没有改。下面是其中主要的几条，不是完整的列表，其余见各审查报告：

- 键已离开遗留清单的函数，在 `docs/formal-verification.md`、`targets.json` 中 `interval-arithmetic` 与 `monomial-orders` 的说明，以及几份功能文档中，仍被称为 `legacy functions`。
- `docs/features/numerics/elementary-enclosures.md` 与 `82b37fd` 的提交说明把 `compare` 的位数检查说成两个交叉乘积中较大的位数。实际检查的是上文的饱和和，它是交叉乘积位数的上界，不是位数本身：对正整数 $p$ 与 $s$，有 $\beta(p) + \beta(s) - 1 \le \beta(ps) \le \beta(p) + \beta(s)$，所以分子都非零时检查的量至多比较大的交叉乘积的位数多 1；分子可以是零，这时可以多得多（ $a = 0/1$、 $b = 1/2^{100}$ 时检查的量是 101，较大的交叉乘积 $1$ 只有 1 位）。`compare_eq`、它的文档注释与义务 `comparison` 的陈述是准确的。
- 提交说明（`L2-review-docs-3`）：`93982bb` 说 `cmp_eq` 的前提漏掉了“序标签的派生比较不相等”与“块和溢出”两个分支，实际上 `cmp_eq` 唯一的前提只在第一个单项式为块序时要求块和不溢出，它已覆盖标签不同的单项式对（除非第一个单项式为块序且块和溢出），`cmp_tags_differ` 与 `cmp_block_fails` 拆分的是剩下的这一情形；`82b37fd` 说两个变异“交换位数检查的交叉项”，而 `compare-cross-terms-swapped` 并不交换什么（见 [新的定理与变异](#新的定理与变异)）；`245d8b0` 的说明中“these targets”没有先行词，“现在是确切的”读起来像是说所有列表，而这只对本线的四个目标成立（见 [协调](#协调) 中 F04–F06 的一点）。变异名称是收据的输入，没有改。
- `Monomial::cmp` 的每个分支被覆盖，依据的是对三个定理前提的手工分情形（写在义务的文字中），没有 Lean 定理证明三者穷尽每一对单项式，也没有变异点名 `cmp_tags_differ` 或 `cmp_block_fails`。
- 义务 `rounding` 的陈述只写 `round_rational` 的成功路径，没有写出四个失败分支；`round_rational_eq` 陈述了它们。
- 清单不读 `#[cfg(test)] mod` 上的 `#[path]`，存储测试的键就是这样进入清单的；`src` 中已没有这种写法，但没有检查阻止它再出现。
- `xtask` 的测试没有固定 `changed:` 一行，也没有固定“函数仍存在的键离开遗留清单才失败”这条规则；基线的登记表或遗留清单不能解析时，基线一侧的比较静默跳过。
- `used_by`：PR #62 的 binary64 证明路径仍用旧的说法；没有命令按规则核对 `used_by` 的数据（`L5-verify-gate-1`、`L5-verify-resolution-1`）。

### 其他未覆盖

- 定理是结构性的：没有定理说 `compare` 返回两个值的序，也没有说 `round_rational` 正确舍入；区间的包含性与舍入契约仍属于 cas/0.5/V04/T02。[CAS-NUM-001](../../../docs/proposals/cas-numerical-evaluation.md) 与 [CAS-FLOAT-001](../../../docs/proposals/cas-binary64.md) 中关于 `round_rational` 与比较函数的未闭合依赖讲的是值的语义（舍入方向与关系），仍然成立，本批没有改这两份记录。
- `formal impact` 不计数新的本地切断点，不报告义务、变异、提取根与受信理由的改动（见上）。负责人 2026-10-29 决定扩大它的报告范围，线 5 尚未合并（见 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围)）。2026-11-01：线 5 随合并列车合并（[PR #67](https://github.com/erthoaers/casxi-cas/pull/67)，`c80f526`），见 [线 5：`formal impact` 的送审范围](#线-5formal-impact-的送审范围)。

## 本次补写的检查

本仓库的改动（本记录的以上各节、[0.5 阶段状态](../../archive/cas-0.5.md)、[CAS 当前状态](../../archive/cas.md)、[工作区](../../../../progress/WORKSPACE.md) 与 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 中的一条）经 `.venv/bin/python scripts/check-docs.py` 检查通过（按三轮两路审查与合并复核的意见修订、补写负责人 2026-10-29 的答复并以 `main@130ffd3` 为基础之后：420 份 Markdown、3408 个链接、1000 个锚点、6 份 CAS 提案记录）；`check_cas_records`、`check_cas_stages`、`check_cas_tracks` 与 `check_math` 都以 0 退出；`scripts/` 中 `test_cas_records`、`test_cas_tracks` 与 `test_check_math` 的 72 项测试通过；`git diff --check` 没有报告。另跑的 `test_cas_stages` 有 2 项失败（`test_completion_requires_all_tasks` 与 `test_invalid_status`），在 `main@130ffd3` 的副本上同样失败（测试要替换的状态行文本已不在状态页中），与本次改动无关，没有改。casxi-cas 只读，没有改动；事实核对的脚本与日志在 `artifacts/casxi-cas/scratch/R7L-write-1/` 至 `R7L-write-5/`，三轮两路审查与合并复核的报告是 `artifacts/casxi-cas/handoff/2026-10-27-wave7/` 中的 `R7L-review-0-{1,2,3}.json`、`R7L-review-1-{1,2,3}.json` 与 `R7L-recheck.json`。

## 合并列车：线 1、线 2 与线 5

本节写于 2026-11-01（America/Los_Angeles）。线 1（素域带余除法）、线 2（超几何级数求值器）与线 5（`formal impact` 的送审范围）依次叠成一条分支，只在顶端跑完整检查，从顶端开一个 casxi-cas PR。初稿写于顶端的第一次完整检查运行期间，检查与合并的结果当时留作占位；检查期间 main 前进，那次检查停下，列车再变基，在新的顶端重跑（见 [列车的变基](#列车的变基) 与 [列车的完整检查](#列车的完整检查)），之后经 casxi-cas [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并（`c80f526`）。本节按合并之后的实际结果补填，各线的提交写作最后一次变基之后、合并的哈希，变基之前的哈希见下表与 [列车的变基](#列车的变基)；审查一节中的提交是各轮审查当时的对象。各线的实现、修订、审查与变基报告在 `artifacts/casxi-cas/handoff/2026-10-27-wave7/`：线 1 为 `P-*`、`P2-*`、`P3-rebase`、`S2-*`、`S3-restack`、`S3-fix-1` 与 `S3-review-stack-*`，线 2 为 `H-*`、`H5-*`、`H6-rebase`、`S2-*` 与 `S3-*`，线 5 为 `I5-*`（证据在同一目录的 `I5-impl-evidence/` 与 `I5-fix-1-evidence/`），列车的两次变基为 `T-rebase.json`、`T-rebase-verify.json`、`T-rebase-3.json` 与 `T-rebase-3-verify.json`，本节的写作、审查与修订为 `R7T-*`；其余日志与脚本在 `artifacts/casxi-cas/scratch/` 下的同名目录。都在本机项目组目录下，不入库。

### 列车的分支与提交

| 线 | 任务 | 工作树与分支 | 合并的提交（`main@9ad8a6c` 上） | `main@1cc5a95` 上的提交（本地备份分支） | 第一次变基前的顶端（本地备份分支） |
| --- | --- | --- | --- | --- | --- |
| 1 | cas/0.5/V02/T02 中 `PrimeDivRemImplements` 与长度守卫的一段 | `worktrees/casxi-cas/prime-division`，`verify/prime-division` | `0ebb750`、`b7040fc`、`29ae6c5` | `79c684a`、`bad9bff`、`2cae29d`（`verify/prime-division-2cae29d`） | `cc1c4d2`（`verify/prime-division-cc1c4d2`） |
| 2 | cas/0.5/F03/T02 的实现 | `worktrees/casxi-cas/hypergeometric`，`feat/hypergeometric-evaluator`，叠在线 1 之上 | `929deb7`、`224e73d`、`f361f0a`、`5da8883`、`9dcb9d4` | `7347fe7`、`96f13e7`、`eacf0ea`、`f3d945b`、`71e8cc6`（`feat/hypergeometric-evaluator-71e8cc6`） | `98a94fa`（`feat/hypergeometric-evaluator-98a94fa`） |
| 5 | cas/0.5/V00/T07（新任务，见 [线 5](#线-5formal-impact-的送审范围)） | `worktrees/casxi-cas/impact-scope`，`feat/impact-scope`，叠在线 2 之上 | `12b279a` | `a207ad4`（`feat/impact-scope-a207ad4`） | `257a02c`（`feat/impact-scope-095ceee`） |

- 两次变基都只移动提交：补丁、提交说明与作者不变，只有第二次变基中线 2 的求值器提交差一行生成文件的上下文（见 [列车的变基](#列车的变基)）。
- casxi-cas：[PR #67](https://github.com/erthoaers/casxi-cas/pull/67)（`feat/impact-scope`，2026-11-01T13:01:58Z），合并提交 `c80f526`，父提交为 `9ad8a6c` 与 `12b279a`，树与 `12b279a` 的树相同（见 [列车的完整检查](#列车的完整检查)）。
- 本仓库：本节、[0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程) 的 cas/0.5/V00/T07 一行与 cas/0.5/F03 的说明、[0.5 阶段状态](../../archive/cas-0.5.md)、[CAS 当前状态](../../archive/cas.md)、[工作区](../../../../progress/WORKSPACE.md)，以及 [CAS-NUM-001](../../../docs/proposals/cas-numerical-evaluation.md) 与 [CAS-FIELD-001](../../../docs/proposals/cas-coefficient-fields.md) 的提案工作状态，经本仓库 PR 合并。

### 线 1：素域带余除法的请求上下文精化与长度守卫

属于 cas/0.5/V02/T02。CAS-FIELD-001 版本 3 为素域带余除法陈述了机器字区域 `Polynomials.PrimeDivWords`，并要求 `PrimeDivRemImplements` 的精化连同 `begin_division` 的长度守卫、区域各例与边界的回归测试和守卫变异一起落地（[第六批记录](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#素域除法的机器字区域)）。线 1 交付这一段：

- `0ebb750`（长度守卫）：素域的次数是 `u32`，稠密形式至多有 $2^{32}$ 个系数，而 `begin_division` 原先不检查两个操作数的长度。在这一区域，除法在商的下标处 panic（ $x / x^{2^{32}}$），返回错误的值（暂存单元上限高于 $2^{32}$ 时的 $x^{2^{32}} \bmod x$），或反复做步骤直到计费失败。现在在零除数检查之后、任何预留之前，操作数超过 $2^{32}$ 个系数时经 `Context::limit`（资源名 `factor scratch cells`）报 `ResourceLimit`，不计费，上下文不变；只求余式共用这一钩子。
  - 回归测试以零工作量运行规格见证的每个区域情形（带商与不带商），并覆盖长被除式之前的零除数、边界 $1 / x^{2^{32} - 1}$（在陈述的上限，以及少一个单元或一个单位处）、恰有 $2^{32}$ 个系数的被除式（通过检查，在第一步的计费处失败）与 $x^2 / (x - 1)$ 的文档计费量。
  - 长操作数是只写最后一页的清零分配，测试要求主机惰性地预留清零内存。
- `b7040fc`（精化）：`div_rem` 与 `remainder` 以正向模拟精化 `Polynomials.PrimeDivRemImplements`，做法同第六批的素域求逆。
  - 文档次序 `divRun` 先测零除数；操作数超过 $2^{32}$ 个系数（`divRun_words` 陈述这一支）或被除式超过暂存单元上限时不计费地报 `ResourceLimit`；之后计费被除式的单元、报告超限的商并计费商的单元，求逆按 $p - 2$ 的每一位计一个单位，文档长除法的每一步计一个单位、另按除式的每个系数各计一个单位，即每一步 $1 + n$ 个单位（ $n$ 为除式的系数个数）。`divRun` 对任意尺寸上限满足义务。
  - 代码对素数模数与任意长度的规范操作数返回时，结果与上下文是 `divRun` 在上下文限额的尺寸上限下、从上下文的抽象出发、在代码自己的计费读到的观测下的结果；预算与终止定理在代码层陈述其余条款。新义务 `prime-division-context` 有 25 个定理。
  - 前提：`univariate-arithmetic` 切断 `Context::charge`、`limits` 与 `limit`，三个登记在 `premises` 中的前提连同副本声明在新模块 `Casxi.Proofs.UnivariateArithmetic.Charges`（这些定理中 12 个取 `Charges.Laws`，其中 7 个另取另外两个）：`Charges.Laws` 重述 `ContextChargeLaws.charge_laws`（七个副本与参数 `readings` 同 `prime-field` 已有的前提）；`Charges.LimitsRefines` 重述 `Context.limits_refines`；`Charges.LimitError` 重述 `context-budget` 新增的 `Context.limit_error`。`limit_error` 是把 `limit_reports` 的假设移到冒号之后的同一陈述，由 `limit_reports` 证明；另立这个定理，是因为前提绑定定理的名字，`limit_reports` 的具名假设会成为未使用的绑定，在警告即错误的构建中失败。
  - 新模块 `Casxi.Proofs.UnivariateArithmetic.DenseDivision` 陈述 `DENSE_LENGTHS`、检查一支的 `prime_begin_division_words`、检查之后的入口检查（自 `Casxi.Proofs.UnivariateArithmetic` 移入，取检查所要求的长度界）与除法的值（自 `Dense` 移入）；`prime_begin_division_ok` 也陈述这一界。精化不导入这个模块，而以 `DENSE_LENGTHS` 的值为假设重述入口检查，`begin_division_charged` 与 `divide_returns` 自己展开这个常量，所以删去检查、把界下移或上移一个系数的三个新变异使登记的精化定理失败，不只使结构定理失败。另两个新变异让经 `cells` 的预留多计一个单位，或不计费地报告取消，由 `cells_charged` 发现。变异 `prime-reserve-before-zero-check` 随新源码改写 `find` 与 `replace`。
  - 计数：`univariate-arithmetic` 由 24 项义务、280 个定理、62 个变异增为 25 项、307 个、67 个（`prime-division-context` 的 25 个定理，以及义务 `prime-field` 的 `prime_begin_division_words` 与 `prime_dense_lengths`）；`context-budget` 的义务 `errors` 纯增量加入 `limit_error`，定理由 77 个增为 78 个，义务与变异的数目不变。向量模型的 `used_by` 加上到达它的新定理。没有删除义务、定理、变异或已证明的函数；`opaque`、`start_from`、无约束项与受信公理的名称都不变。
- `29ae6c5`（文档）：系数域契约中关于超过 $2^{32}$ 个系数的操作数的现存偏差已解决，删去该行；契约与分解功能文档描述检查、错误所报的资源、精化与按陈述上限运行的库测试，契约的对应表加一行；分解的限制保留乘积、数乘、首一形式与求幂的界，它们的精化定理仍假设它；形式化验证指南把 `univariate-arithmetic` 列为取计费定律的目标，列出取各前提的定理、两个关于切断的 `limits` 与 `limit` 的前提及其带来的受信项、到达精化的变异与可信边界一行。`Casxi.Spec.Polynomials` 只改文档注释。

仍不覆盖：素域乘积、数乘、首一化与求幂的精化仍以 $2^{32}$ 个系数为前提；其余运算的请求上下文义务、扩展 GCD 与映射；见 [列车的状态改动](#列车的状态改动) 中 cas/0.5/V02/T02 一行。

### 线 2：超几何级数求值器

属于 cas/0.5/F03/T02。规格与契约（CAS-NUM-001 版本 3）已随 PR #60 合并（[第六批记录](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#超几何级数求值器的规格)），线 2 按它实现求值器：

- `929deb7`：资格用例 `series-parameters`，覆盖求值器用到的写法（级数实例经每个只含一个下标循环的辅助函数读参数向量的端点、以 `Ordering` 匹配的比较、对借用记录的向量字段求主控、在循环中返回的起点搜索、区间记录上的求和器与外层没有循环的求值器），契约列出的五种写法除外，能翻译且 Lean 类型检查通过；资格回归由 109 例增为 110 例。契约列出的这五种写法用例没有对照，在目标提取求值器之前另做资格。
- `224e73d`：crate 内部模块 `src/numerical/hypergeometric.rs`（不带 `pub` 声明）在精确有理或区间参数与区间自变量的盒上求广义超几何级数 $\mathrm{pFq}(a; b; z)$。
  - 校验次序：操作数的存储、 $\mathit{bits} = 0$、迭代上限、 $p + q$ 对 `max_terms`；然后由端点精确判定极点（每点都是极点为 `OutsideDomain`，不能排除为未决状态）与级数的区域（区域外为方法不适用，跨越边界为未决），再取自变量为零与上参数为零的捷径。
  - 两段迭代：起点搜索找截断之后、或主控比低于 1 而能保证尾界的第一个下标，再由共享的级数求和器求和，尾界为 $F \lvert t \rvert$，其中 $F$ 是满足 $F (1 - R) \ge 1$ 的最小的 2 的幂；两段各受迭代上限约束。求和的候选在使其模界递减的精度下计算。不含零的项，其靠近零的端点比模界低出工作精度以上时置为零，这不改变任何模界，使区间自变量不会让项的端点越来越分开；含零的项保留端点。
  - 包络向外舍入到 `bits`，随回显返回方法、步数与相消损失的位数。
  - 在登记的函数调用它之前，入口函数 `hypergeometric` 与参数类型 `Parameter` 带 `cfg_attr(not(test), expect(dead_code, reason = ...))`；回显与包络的类型不需要，因为函数构造它们、派生的 `PartialEq` 读它们的字段；模块本身不带，因为 rustc 1.99 把这个实现外部 trait `Series` 的模块上的预期算作已满足，即使其中没有死代码（形状视角在第六轮与之后第一轮的应修项）。这是负责人 2026-10-22 死代码预期决定（[CAS-NUM-001 版本 3 的设计决定](../../../docs/proposals/cas-numerical-evaluation.md#版本-3-的设计决定)）的落实方式：预期放在条目上而不在模块上。没有改变公开条目、注册表记录或输出。
- `f361f0a` 与 `9dcb9d4`：模块的 71 个测试（`224e73d` 随求值器加入 9 个，`f361f0a` 增至 68 个，`9dcb9d4` 再加 3 个）按陈述的上限运行规格的见证；在 8、24、53 与 100 位经 $\mathrm{0F0}(;; z) = e^z$、 $\mathrm{2F1}(1, 1; 2; z) = -\log(1 - z)/z$、 $\mathrm{2F1}(1/2, 1; 3/2; -z^2) = \arctan(z)/z$ 与二项级数和初等内核比较；要求终止级数、Saalschütz 和与 Chu–Vandermonde 和的精确有理值（含生成的参数）；并固定这些比较看不到的判定：回显、余项的形状、在舍入到少数几位时起决定作用的尾界与因子、每个端点商、起点规则、最小截断、极点截断边界的两侧，以及资源与相消的行为。
- `5da8883`：求值器契约的 “Hypergeometric series” 一节写明实现、入口与结局的 Rust 表示；`docs/features/numerics/elementary-enclosures.md` 描述求值器、测试与限制；`Casxi.Spec.Hypergeometric` 只改注释。版本 3 复核留给 casxi-cas 的细节意见（[第六批记录的语义审查](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#语义审查)）中，契约里的第 2 条（区间所含最大非正整数在零处的截断）与第 3 条（衰减义务写成实例的义务）以及第 6 条（`majorant_witness` 的注释）随之改正；第 4、5 条在规格中，没有改。

未覆盖：

- 规格的模型不计费，也没有最终的向外舍入：`hypRun` 与 `hypEvaluate` 返回舍入前的 `hypBall`，三个求值器见证陈述舍入前的包络（例如 `hypEvaluate_cancellation_witness` 陈述 $[5/8, 11/16]$，库返回 $[1/2, 1]$）。契约把它记为现存偏差，求值器的精化只能是包含且回显相同。
- 复核细节 4（三个端到端见证的起点都是 $N = 0$）与 5（实例义务对每个起点量化，比需要的强）。
- 三类盒的代价超出结果所需，可能以请求错误结束，契约写明，测试固定：
  - 起点之前远低于阈值的项：调高工作量预算时，53 位的 $\mathrm{1F1}(-m; -m - 3/2; 5)$ 在 $m = 600$ 时超出 `max_integer_bits`，默认预算下更早以工作量错误结束；
  - 含零的自变量，或含非正整数 $-m$ 的上参数，其端点极靠近该点：默认限额下 $z \in [-2^{-1000}, 4]$ 的 $\mathrm{0F0}(;; z)$ 以工作量错误结束；
  - 主控比刚低于 1 的首个起点：工作量预算调到 $10^7$ 时，53 位的 $\mathrm{1F1}(1; 2; 20 - 2^{-1000})$ 的因子指数为 1005，超出 `max_integer_bits`，而 $20 + 2^{-1000}$ 在 $z = 20$ 的 86 步内求出。
  - 第二类的扩展置零（把含零项靠近零的端点向外舍入，并在步骤之前舍入自变量与参数）会使一部分已经很紧的包络变宽，还改变步骤所见的盒与规格的对应，第四轮之后的修订（`H5-fix-1`）没有采用，只写明并固定这一请求错误。
- 实例义务与各判定的精化、求值器的提取属于 cas/0.5/V04/T03，提取之前要先为契约列出的五种写法做资格。

### 线 5：`formal impact` 的送审范围

任务归属：负责人 2026-10-29 决定扩大 `cargo xtask formal impact` 的送审范围（[2026-10-29 的答复](#2026-10-29-的答复) 第 3 项），本记录的 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围) 一节当时把它记在 cas/0.5/V00/T03 名下。cas/0.5/V00/T03 已结案（COMPLETE / QUALIFIED），[跟踪约定](../../../../docs/governance/tracking.md#编号与变更) 规定已结案成果不改写、新要求另建任务、不把旧 PASS 扩大；负责人所选选项的原文也是“另开一个小任务”；扩大送审范围是 2026-10-29 才定下的新要求，不同于 `f47dbe4` 那样的缺陷修正。按本记录合并复核的细节意见（`R7L-recheck-answers-1` 第 3 条），线 5 不记在 V00/T03 名下：[0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程) 新建 cas/0.5/V00/T07（依赖 cas/0.5/V00/T03），V00/T03 的成果、验收与状态值不变。

- 改动（`12b279a`，即审查过的 `257a02c` 两次变基之后；只改 `xtask/src/formal/legacy.rs`、`legacy/impact_tests.rs` 与 `docs/formal-verification.md` 的 impact 一段，不改检查加速会话负责的文件）：对基线与检出都有的目标，`formal impact` 另报
  - 新的 `opaque` 切断点（门的公理审计像对待无约束项一样允许其生成的声明）与 `start_from` 根的增删；
  - 删除的变异（基线没有的变异在同一文件对同一模式做同一替换时报为改名，每个新变异至多顶替一个、按名称取第一个）、同名而改动文件、模式或替换的变异，以及 `fails` 增加定理的变异（门在列出的任一定理失败时就判变异被拒绝，列表变长使判定变松）；
  - 删除的义务、陈述或定理集合改动的义务，以及理由改动的受信公理；
  - 新目标的每个 `opaque` 条目。

  这些行使它报 `REVIEW_REQUIRED`；已有的行、它们的次序与退出码不变。
- 超出负责人所列的部分：负责人 2026-10-29 第 3 项明确列出的是新的本地切断点、删除或改名的变异、删除或改写的义务、提取根的改动与受信公理理由的改动；新目标的每个 `opaque` 条目按“新的本地切断点”理解。同名而改动文件、模式或替换的变异与 `fails` 增加定理的变异不在其中：实现报告（`I5-impl`）把前者记为负责人决定之外的未覆盖项，范围视角第一轮的应修项建议报告它，或者在负责人不要它时在文档中写明排除；修订（`I5-fix-1`）按第一轮代码与范围视角的应修项把两类都加上，没有问负责人。这两类只增加送审行，不放宽任何检查。是否保留曾列为 [待负责人确认或回答](#待负责人确认或回答) 第 6 项；负责人 2026-11-01 的决定 18 确认保留，代码不改（见 [2026-11-01 的决定](#2026-11-01-的决定)）。
- 测试：每一类各有一个去掉改动即失败的测试；另有测试固定改名规则，以及不需送审的改动（重排的列表、收窄的 `fails`、新增的义务或变异、删除的切断点或受信公理）。修订轮对变异比较做了 22 个变异，全部被测试发现；第二轮代码视角另做的 51 个单分支变异中 48 个被发现，存活的 3 个是测试缺口，不是缺陷。
- 在真实基线上：相对 `d8839e0` 与 `bac5410` 各多 5 行（四个陈述改写、定理只增不减的义务，以及新目标 `binary64-interval` 的切断点）；相对 `ebb18df`（第六批）多 34 行：上面的 5 行；第六批人工说明过的 `function-registry` 的根、变异与义务改动（7 行）、`rewrite-matcher` 重定义的变异 `root-degree-ignored`、`univariate-arithmetic` 的五个新切断点与一个改写的受信理由，以及 `interval-arithmetic` 的三个改写的受信理由；另有第六批的人工清单漏掉的 12 个 `univariate-arithmetic` 的 `start_from` 根；相对 `b40ca97`（PR #63 的基线）多 1 行：`monomial-orders` 的义务 `cmp-returns` 加了 3 个定理并改写陈述，PR #63 的正文在新定理一节人工说明过这一点，所以本记录 [变基到 b40ca97](#变基到-b40ca97) 中写的 `NO_SCOPE_REDUCTION` 在新规则下会是 `REVIEW_REQUIRED`。以 `HEAD` 与 `095ceee` 为基线时为 `NO_SCOPE_REDUCTION`。第二轮代码视角按文档的规则独立推导了改过 `targets.json` 的 94 个修订的新类行，共 4516 行，与 Rust 的输出没有不一致。

### 列车的审查

各视角独立、只读地审查，修订代理按意见修订。“接受”与“不接受”是审查报告的结论，接受时也可以带应修项，由下一次修订处理。

线 1 有四个视角：守卫与测试、精化、信任步骤的语义、信任步骤的文本与登记表。

1. 第一轮（`79962e9`，基于 `main@bac5410`，单次运行 `20261027T154526Z` 为 `TARGET_VERIFIED`：`prime-field`、`context-budget` 与 `univariate-arithmetic` 的 9、21、67 个变异全部被拒绝，四个前提的文本与展开项比较都是 `SAME`）：四个视角都接受，共 6 条应修：
   - 守卫只回退一侧时区域测试会耗尽内存而不是失败；
   - 限制一节把 $2^{32}$ 的界收窄成只说乘积；
   - 没有一个守卫或次序变异到达精化，它们都使 `Casxi.Proofs.UnivariateArithmetic` 不能构建，Lake 于是不构建精化模块；
   - 保留 `Context::limit` 切断的理由误述了取消切断的代价（只在实现报告中）；
   - 文档说取 `Charges.Laws` 的定理另取两个前提，而 12 个中 5 个不取；
   - 目标说明没有写新义务与前提。
2. 修订（`59e90a0`）：长度检查及以之为基础的定理移到新模块 `DenseDivision`，精化以 `DENSE_LENGTHS` 的值为假设重述入口检查，守卫变异因此到达精化；新登记 `Division.divRun_words`，`prime_begin_division_ok` 加上长度一项，边界测试、文档与义务文字随之修改。修订后的运行 `20261028T012445Z` 因机器负载被停下，没有收据。
3. 第二轮（`59e90a0`）：四个视角都不接受，各自唯一的阻塞项都是没有门运行覆盖这个 head；静态核对没有反驳精化，没有应修项。其后的第二次运行（2026-10-28T05:55:29Z 起）在 `prime-field` 的变异阶段中断，也没有收据。
4. 线 1 先后变基到线 L 的 `5846e6b`（`69b23b9`：`targets.json` 中 `univariate-arithmetic` 一条的文字冲突按条目合并解决，目标说明中“没有定理陈述 `cells`”一句随之改写，第二轮的细节意见同时处理）与 `245d8b0`（`53116cb`，没有冲突）。栈顶 `b5f9a1f` 上的资格回归为 `QUALIFIED`（110 例），三目标运行 `20261029T065039Z`（06:50:39Z 至 12:37:46Z）为 `TARGET_VERIFIED`：97 个变异全部被拒绝，每个 `fails` 名称都在实际失败的定理之中，四个前提的文本与展开项比较都是 `SAME`（`S2-run-1`）。
5. 第三轮（`53116cb`，栈顶 `b5f9a1f`）：四个视角都接受，只有细节意见；审查者重算这次运行收据的 414 个输入，确认它覆盖线 1 的三个目标（不同的 6 个输入都属线 2，三个目标都不读）。变基与叠放忠实性的审查也接受。
6. 变基到 `main@095ceee`（`ad8abc1`）之后的修订（`cc1c4d2`）只按细节意见改文档、Rust 与证明的文档注释以及 `context-budget` 的目标说明，没有改登记的义务陈述、定理、变异或证明；四条可选的细节意见没有采用，理由在报告中（例如新增变异 `cells-limit-inclusive` 需要一次目标运行才能确认，见 [列车留下的未覆盖与细节意见](#列车留下的未覆盖与细节意见)）。

线 2 有三个视角：契约与规格的符合、数值、代码形状与测试。数值视角以独立的参考实现在数千个盒上核对包络，并自加变异（`S3-review-numerics-4` 沿用上一轮的核对，第六轮的报告停在草稿），始终没有找到不含真值的包络或应失败而成功的结局。

1. 第一至三轮（`f41f882`、`550821d`、`a84832a`，基于 `bac5410`）：三个视角每轮都接受，应修项依次为 10、5、5 条，都是测试缺口与契约中不准确的陈述，例如慢盒 $\mathrm{1F1}(1; 2; -2 \cdot 10^9)$ 先触及哪个限额的说法两次有误，余项的形状、起点规则、尾界与最小截断没有测试。每轮由修订处理；第三轮之后的修订拒绝其中一项的一部分：把很小的搜索项整体换成绝对下限，因为起点之前的项可能先远低于阈值再变大。
2. 第四轮（`d41e171`）：契约与数值视角不接受，阻塞项都是没有门运行覆盖这个 head（规格的注释与资格用例改了）；另有 3 条应修：文档的一个请求错误没有写工作量预算，含零的项不经置零、含零区间自变量的端点极小时代价很大，没有测试固定置零所用的精度。形状视角接受，1 条应修。修订（`9995444`）对含零的项采用选项 (a)（见 [线 2](#线-2超几何级数求值器) 的未覆盖）。`series-summation` 的单目标运行 `20261028T020559Z` 到 2 小时的限时被停下（32 个变异做完 25 个，全部被拒绝），没有收据。
3. 第五轮（`9995444`）：契约与形状视角不接受，唯一的阻塞项仍是没有门运行。
4. 线 2 叠到线 1 之上（`d82db46`），随之变基到 `53116cb`（`b5f9a1f`）；栈顶的运行见线 1 第 4 条。第六轮（`b5f9a1f`）：契约视角接受，2 条细节意见；形状视角接受，1 条应修：模块上的死代码预期在 rustc 1.99 下不随调用者出现而变为未满足；数值视角的报告停在草稿（97 个变异中 4 个存活，其中 2 个不可靠），内容在下一轮重新提出。
5. 变基到 `main@095ceee` 之后（`f954183`；资格回归 `QUALIFIED`，110 例，Aeneas 以顺序模式运行），修订 `04bfa8f` 把死代码预期移到条目上。之后：
   - 数值第一轮（`04bfa8f`）不接受，4 条应修：三条是测试没有发现 4 个不可靠的变异（尾界因子取下整、尾界减半、把可能截断当作确定截断来决定起点、去掉商的一个端点），一条是契约没有写主控比刚低于 1 的首个起点这一类代价；修订 `4cd126c` 加测试，并在契约中写明第三类盒。
   - 数值第二轮（`4cd126c`）不接受，1 条应修：商的另外三个端点在常见的符号情形中决定结果而没有测试；修订 `57bf967` 加上覆盖每种符号情形的测试。
   - 数值第三轮（`57bf967`）不接受，1 条应修：截断之前的主控起点所需的因子没有测试，审查者写好了测试；修订 `5ac4f5b` 加上它与另两条细节意见提出的测试，并改正形状与变基视角的细节意见。这一轮修订没有写修订报告，由两次独立核验（`S3-fix-4-verify` 与 `S3-fix-5-verify`）以 `git range-diff`、debug 与 release 测试、fmt 与两种 clippy 核对，都接受。
   - 数值第四轮（`5ac4f5b`）由两位审查者独立进行：一位接受，没有意见；另一位不接受，1 条应修：极点截断边界的上侧（截断在极点之后一个下标）没有测试，并提出三个测试。修订 `98a94fa` 是一个新提交，加上这三个测试，并改正 `S3-fix-5-verify` 指出的一处测试注释；数值复核接受，2 条细节意见。
   - 同期形状视角三轮（`04bfa8f`、`4cd126c`、`57bf967`）都接受：第一轮 1 条应修（契约说 `Echo` 与 `Enclosure` 的字段只有调用者读，与派生的 `PartialEq` 不符），之后只有细节意见；变基与修订忠实性视角三轮都接受。

线 5 有两个视角：代码与范围。

1. 第一轮（`f3c1fc5`，基于 `095ceee`）：代码视角不接受（没有阻塞项，2 条应修：同名而改动编辑或扩大 `fails` 的变异没有行，测试还断言了这种沉默，第六批 PR #60 中 `rewrite-matcher` 的 `root-degree-ignored` 就是这样改的；改名规则的模式比较与每个新变异只顶替一次没有测试）；范围视角接受，1 条应修，与前者同一根因。
2. 修订（`257a02c`，仍是一个提交）：同名变异的编辑改动与 `fails` 的扩大都报，测试固定改名规则。
3. 第二轮（`257a02c`）：两个视角都接受，只有细节意见（代码 5 条、范围 4 条）。

### 列车的变基

- 2026-10-29 及之前的叠放与变基见上面的审查与 [其余四条线](#其余四条线) 末段：线 1 与线 2 在 2026-10-29 变基到 `main@095ceee`，线 5 自 `main@095ceee` 建立。
- 第一次：2026-10-31 约 18:49（America/Los_Angeles；GitHub 记的合并时间为 2026-11-01T01:49:42Z），F04–F06 会话的 casxi-cas PR #65（`feat/rewrite-costs-builtin`）合并为 `main@1cc5a95`；同日 23:45:38 至 23:47:03（UTC 为 2026-11-01T06:45:38Z 至 06:47:03Z），列车依次变基到它之上（`T-rebase`）：线 1 以 `rebase --onto origin/main 095ceee` 移动；线 2 以 `rebase --onto 2cae29d cc1c4d2` 移动，分支此时在 `98a94fa`（接受的修订提交），共五个提交；线 5 以 `rebase --onto 71e8cc6 095ceee` 移动。顶端依次为 `2cae29d`、`71e8cc6` 与 `a207ad4`。
  - 都没有冲突；`git range-diff` 中 9 个提交都是 `=`：补丁、提交说明与作者不变，只有提交者日期改变。
  - `verification/targets.json` 与 `docs/features/README.md` 由 git 自动合并。main 只给 `Casxi.Spec.Rewriting` 的定理表加 12 个定理，列车只改 `context-budget` 与 `univariate-arithmetic` 两个目标，按条目的三方合并与提交的文件相同（含次序），文件仍是规范的 ASCII 形式；`models.json` main 没有改。`docs/features/README.md` 中三方各改不同的表行。`docs/formal-verification.md` PR #65 没有改，线 5 与线 1、线 2 各改不相交的段落，也由 git 自动合并。`cargo xtask docs index` 在三个顶端都不留差异。
  - 变基后在 `a207ad4` 上：`cargo fmt --all -- --check` 与 `cargo xtask docs check` 通过；经 `heavy.sh --short`，`cargo clippy --locked --workspace --all-targets -- -D warnings`、`cargo test --locked -p xtask`（148 个）与 `cargo test --locked --lib numerical::hypergeometric`（71 个）通过；`formal check` 为 `METADATA_ONLY`（14 个规格模块、321 个已证明、2400 个遗留、689 个没有证明的新函数）。
  - 独立核验（`T-rebase-verify`）接受，没有意见：以 `git merge-tree` 在基线 `095ceee` 上重放三次合并，没有冲突，得到的树与三个顶端的树相同；按条目核对两份登记表，没有重复的键或名称；在三个顶端分别运行 `docs check`、`formal check` 与 `formal impact`。
- 第二次：2026-11-01 约 01:22（America/Los_Angeles，夏令时结束之前），另一会话的 casxi-cas PR #66（`fix/collection-stack-and-binary64-bits`：集合存储计费的栈修正与 binary64 位模式的证明）合并为 `main@9ad8a6c`。合并提交的时间为 UTC 08:22:50Z，本机 08:22:53Z 取回它；GitHub 显示的合并时间为 09:22:50Z，晚一小时，与下面 08:59Z 之前已经用到它的变基不符，以前两者为准。这时列车的第一次完整检查正在证明门中，检查的树已不是合并后的树，于是停下（见 [列车的完整检查](#列车的完整检查)），08:58:31Z 至 08:59:05Z 把列车依次变基到 `9ad8a6c` 之上（`T-rebase-3`）：线 1 以 `rebase --onto origin/main 1cc5a95` 移动；线 2 以 `rebase --onto 29ae6c5 2cae29d` 移动；线 5 以 `rebase --onto 9dcb9d4 71e8cc6` 移动。顶端依次为 `29ae6c5`、`9dcb9d4` 与 `12b279a`；变基前的顶端保留为本地分支 `verify/prime-division-2cae29d`、`feat/hypergeometric-evaluator-71e8cc6` 与 `feat/impact-scope-a207ad4`。
  - PR #66 改 9 个文件，与列车共有的只有 `verification/targets.json` 与 `docs/features/README.md`。唯一的冲突在线 2 的求值器提交（`96f13e7` → `224e73d`）对 `docs/features/README.md` 的改动：main 把 binary64 一行的定理数由 121 改为 139，这个提交给相邻的 `elementary-enclosures` 一行加上 `src/numerical/hypergeometric.rs`。取 main 的一侧，再以 `cargo xtask docs index` 重新生成，两处改动都在，没有手工合并。`git range-diff` 中这个提交为 `!`，只差这个改动块的一行上下文，自己的增删行、提交说明与作者不变；其余 8 个提交为 `=`。
  - `verification/targets.json` 自动合并：main 只改 `binary64-eft`，列车只改 `context-budget` 与 `univariate-arithmetic`，没有两边都改的条目；按条目的三方合并与提交的文件相同，仍是规范的 ASCII 形式；`models.json` main 没有改。变异由 `1cc5a95` 上的 304 个、`9ad8a6c` 上的 312 个（`binary64-eft` 加 8 个）增为列车顶端的 317 个（再加线 1 的 5 个）。
  - 每个新顶端都是旧顶端加上 PR #66：`git diff origin/main 12b279a` 与 `git diff 1cc5a95 a207ad4` 只差 README 的那一行上下文，`git diff 9dcb9d4 12b279a` 与 `git diff 71e8cc6 a207ad4` 逐字节相同。
  - 变基后在 `12b279a` 上：`cargo fmt --all -- --check` 与 `cargo xtask docs check` 通过，`cargo xtask docs index` 在三个顶端都不留差异；经 `heavy.sh --short`（08:59:48Z 取得短任务槽），`cargo clippy --locked --workspace --all-targets -- -D warnings`、`cargo test --locked -p xtask`（148 个）与 `cargo test --locked --lib numerical::hypergeometric`（71 个）通过；`formal check` 为 `METADATA_ONLY`（14 个规格模块、328 个已证明、2400 个遗留、683 个没有证明的新函数），与 `a207ad4` 相比只有 main 带来的变化：binary64 的 7 个函数改为已证明，另有一个没有证明的新函数 `Value::non_collection_cost`。`formal impact` 见下一节。
  - 独立核验（`T-rebase-3-verify`）接受，没有意见：按字段三方核对 `targets.json`（2305 个叶路径中 50 个属 main、52 个属列车，没有两边都改的，也没有丢失的）；以 `git merge-tree` 重放合并，唯一的冲突同上，其余路径与变基的树相同；在三个顶端分别运行 `docs check`、`docs index`、`formal check` 与 `formal impact`，并以线 5 的 `xtask` 在各顶端重做送审行的归属。它的第一次作业让几个检出共用一个 Cargo 目标目录，`xtask` 把 `CARGO_MANIFEST_DIR` 编进二进制作为仓库根，cargo 复用了另一个检出中构建的二进制，那次线 1、线 2 与 main 的结果作废，改为每个检出一个目标目录重跑；这是核验方法的注意事项，不是列车的缺陷。

### `formal impact` 的送审行

`12b279a` 上 `cargo xtask formal impact --base origin/main`（`9ad8a6c`）以 1 退出，为 `REVIEW_REQUIRED`（日志 SHA-256 以 `be6b8874` 开头，`T-rebase-3` 与 `T-rebase-3-verify` 的两次运行逐字节相同）。除基线一行外，输出与第一次变基之后 `a207ad4` 对 `1cc5a95` 的相同（那次的日志以 `139aad46` 开头，`T-rebase` 与 `T-rebase-verify` 的两次运行逐字节相同）：

```text
review required: context-budget: obligation errors changed its statement, theorems
review required: univariate-arithmetic: new premise Casxi.Proofs.UnivariateArithmetic.Charges.Laws restating Casxi.Proofs.ContextChargeLaws.charge_laws
review required: univariate-arithmetic: new premise Casxi.Proofs.UnivariateArithmetic.Charges.LimitsRefines restating Casxi.Proofs.Context.limits_refines
review required: univariate-arithmetic: new premise Casxi.Proofs.UnivariateArithmetic.Charges.LimitError restating Casxi.Proofs.Context.limit_error
review required: univariate-arithmetic: mutant prime-reserve-before-zero-check changed its find, replace
review required: univariate-arithmetic: obligation prime-division changed its statement
review required: univariate-arithmetic: obligation prime-field changed its statement, theorems
review required: univariate-arithmetic: trusted axiom CasxiGen.UnivariateArithmetic.algebra.factorization.cells._native.decide.ax_* changed its reason
impact: REVIEW_REQUIRED
error: 8 scope changes need review
```

- 归属：8 行都来自线 1 的 `b7040fc`（第一次变基之后为 `bad9bff`，最初为 `e3ded84`）。以线 5 的 `formal impact` 在各顶端运行：线 1 对 main 恰为这 8 行；线 2 对线 1、线 5 对线 2 都是 `NO_SCOPE_REDUCTION`；PR #66 对 `1cc5a95`、PR #65 对 `095ceee` 也都是 `NO_SCOPE_REDUCTION`。第一次变基之前的列车（`98a94fa` 配 `257a02c` 的 `xtask`）对 `095ceee` 输出相同的行，所以两次变基都没有改变送审结果。
- 三个新前提扩大可信边界。它们是线 1 第三轮信任步骤与精化视角接受的三项，之前各次叠放的审查找到的也恰是这三项；它们是假设，不是公理，各自逐字重述 `context-budget` 的一个登记定理，除 `Charges.Laws` 的 `readings` 外没有参数，所涉的函数在 main 上已经切断，不是新的切断点。门对它们做文本比较，两个目标同跑时比较展开项；合并依据的门运行把三项的两种比较都记为 `SAME`（见 [列车的完整检查](#列车的完整检查)）。
- 其余 5 行属于线 5 新增的类别：没有线 5，`formal impact` 只输出三个前提的行。这 5 行都是线 1 的审查逐项看过的改动，没有删除任何东西：
  1. `context-budget` 的义务 `errors`：陈述只加上 `also stated as one implication for every context, resource name and span`，定理只加上 `limit_error`；
  2. 变异 `prime-reserve-before-zero-check`：`find` 与 `replace` 各加上长度检查的三行，去掉之后与原文相同；`file` 与 `fails`（`prime_begin_division_zero`）不变，编辑仍把预留移到零除数检查之前；它在运行 `20261029T065039Z` 与合并依据的门运行 `20261101T092250Z` 中都为 `REJECTED`；
  3. 义务 `prime-division`：陈述只加上 `both operands have at most 2^32 coefficients, as the length check requires`（`targets.json` 中的原文，下同），定理不变；
  4. 义务 `prime-field`：陈述加上长度检查一支，并在预留次序上加限定 `and operands of at most 2^32 coefficients`；定理加上 `prime_begin_division_words` 与 `prime_dense_lengths`。七个预留与求逆的定理移到 `DenseDivision`，名称不变并取长度界：代码现在先拒绝更长的操作数，原来不带限定的陈述在那里不成立，`prime_begin_division_words` 陈述这一支；没有删除定理；
  5. 受信公理 `CasxiGen.UnivariateArithmetic.algebra.factorization.cells._native.decide.ax_*`：理由只加上 `and in the length check of their begin_division`，公理名与受信公理的集合不变。
- 没有 `removed:` 行：没有删除函数、定理、义务、变异或前提，也没有测试模块中的函数被列为删除（线 L 修正的假删除行没有再出现）。
- 其余输出：线 2 的 45 个新的未验证函数（`src/numerical/hypergeometric.rs`）；改动的已证明函数 `Field::begin_division`，由门重证；10 个改动的证明源码送语义审查，其中 9 个属线 1，`Spec/Hypergeometric.lean` 只改注释。`T-rebase-verify` 的报告写作 11 个，日志中是 10 个。

### 列车的完整检查

- 第一次（停下）：2026-11-01T07:05:34Z 通知检查加速会话之后，07:05:42Z 在工作树 `impact-scope` 中对 `a207ad4` 的干净工作树经 `heavy.sh --front cargo xtask check --slow` 取得槽位 3（租约 `L000001522`）。PR #66 合并之后（见 [列车的变基](#列车的变基)），合并后的树不再是这次检查的树，而合并的证据只能是树与合并提交相同的、已评审的 head 上的完整检查（[以证明约束 CAS 开发](../../../docs/governance/cas-proof-development.md#准入)，先例见 [第一次完整检查停下](#第一次完整检查停下)）。检查加速会话 08:55:41Z 提醒之后，08:56:00Z 停下这次检查（信号 TERM；`heavy.sh` 于 08:56:02Z 记下释放，用时 6,620.2 秒），这时门运行做到第 4 个目标，之前没有报错。检查目录 `artifacts/validation/20261101T070542Z` 只有前九步的日志，没有摘要；门运行目录 `artifacts/formal/runs/20261101T071420Z` 不完整，没有收据，其中的 `backend`、`stage` 与 `mutants` 之后删去（剩 259 MB）；日志保留为 `artifacts/full-check-a207ad4-stopped.log`。它们都不是证据。
- 第二次（合并依据）：第二次变基及其独立核验之后，09:15:52Z 通知检查加速会话，09:15:56Z 对 `12b279a` 的干净工作树以同一命令取得槽位 3（租约 `L000001544`），12:59:25Z 结束，退出码 0，日志 `artifacts/full-check.log`。
- 检查摘要 `artifacts/validation/20261101T091556Z/summary.json`（SHA-256 `19a177c9ab348398f1453f77caee0047601c49dfe845273063a7df18d981ee63`）：结果为 `pass`，HEAD 为 `12b279a`，`git.dirty` 为 `false`；十步（fmt、两种 clippy、debug 测试、debug 的栈深测试、文档测试、release 测试、bench 构建、文档检查与形式化）的退出状态都是 0，形式化一步用时 12,995.4 秒；debug 测试 1,757 项通过，34 项慢测试在 debug 中跳过，release 以 `--include-ignored` 运行 1,791 项，栈深测试 1 项，文档测试 11 项，都没有失败。
- 门运行 `artifacts/formal/runs/20261101T092250Z`（09:22:50Z 至 12:59:25Z），收据 SHA-256 `c6fc068731517c4aa1fffeeaf5fcd7448c017b94287fec11df51f85f6455f35d`：
  - `REQUIRED_TARGETS_VERIFIED`，`complete` 为 `true`，`failures` 为空；结果都由本次运行产生，没有复用；
  - 资格回归 110 例、0 例失败，为 `QUALIFIED`；14 个登记的规格模块构建并通过公理审计；
  - 13 个目标都构建并通过公理审计，`univariate-arithmetic` 证明改动的 `Field::begin_division`；317 个变异全部为 `REJECTED`，没有变异带未归属的错误，每个变异实际失败的定理中都有其 `fails` 所列的定理。其中 `univariate-arithmetic` 67 个（含改动的 `prime-reserve-before-zero-check` 与五个新变异）、`context-budget` 21 个、`prime-field` 9 个，以及 PR #66 改过的 `binary64-eft` 16 个（新增 8 个）；
  - 四个前提的文本与展开项比较都是 `SAME`：`univariate-arithmetic` 的 `Charges.Laws`（两侧各 242 行）、`Charges.LimitsRefines`（100 行）与 `Charges.LimitError`（110 行），以及 `prime-field` 的 `Charges.Laws`（242 行）；
  - 工具链为封存的 `darwin-arm64-lean-4.31.0-aeneas-d119a47-prefix-v1`，安装摘要 `a54fcab1…`；收据有 427 个输入；`cargo xtask formal receipt` 报 `CURRENT`。
- 检查结束时 `origin/main` 仍为 `9ad8a6c`。casxi-cas [PR #67](https://github.com/erthoaers/casxi-cas/pull/67)（`feat/impact-scope`）于 2026-11-01T13:01:58Z（America/Los_Angeles 为 05:01:58）以合并提交合并为 `c80f526`：父提交为 `9ad8a6c` 与 `12b279a`，树 `3dce14c` 与 `12b279a` 的树相同，所以合并提交的树就是检查的树。`formal check` 在 `12b279a` 上报 328 个已证明函数、2400 个遗留函数。
- 合并的条件按 [以证明约束 CAS 开发](../../../docs/governance/cas-proof-development.md#准入) 的准入与本记录 [合并依据的完整检查](#合并依据的完整检查) 的先例，在第一次检查开始之后写定，当时按 `main@1cc5a95` 与顶端 `a207ad4` 计。逐项核对的结果：
  1. 成立：摘要的结果为 `pass`，HEAD 为合并的顶端 `12b279a`，`git.dirty` 为 `false`，十步的退出状态都是 0，没有失败或被取消的步骤；
  2. 成立：门为 `REQUIRED_TARGETS_VERIFIED`，`complete` 为 `true`，`failures` 为空，结果都由本次运行产生，没有复用；
  3. 成立：资格回归 110 例、0 例失败，为 `QUALIFIED`；14 个规格模块与 13 个目标都构建并通过公理审计，`univariate-arithmetic` 重证 `Field::begin_division`；
  4. 成立：变异随 main 的前进由 309 个变为 317 个，全部为 `REJECTED`，没有变异带未归属的错误，其中包括改动的 `prime-reserve-before-zero-check`、`univariate-arithmetic` 的五个新变异与 PR #66 的八个新变异；
  5. 成立：上述四个前提的文本比较与展开项比较都是 `SAME`；
  6. 成立：`cargo xtask formal receipt` 报 `CURRENT`；
  7. 第一次检查不满足：main 在检查期间前进到 `9ad8a6c`，于是停下、再变基并重跑（见上）；第二次检查结束时 `origin/main` 仍为 `9ad8a6c`，合并提交的父提交为 `9ad8a6c` 与 `12b279a`，树与 `12b279a` 的树相同，成立。
- 之前的形式化证据（栈顶运行 `20261029T065039Z` 与之后的资格回归）都在变基之前的输入上；收据摘要 `src/`、`verification/` 与 `xtask/src/` 中跟踪的文件以及 `Cargo.toml`、`Cargo.lock` 与 `rust-toolchain.toml`，不随变基延续，所以不是合并的证据。

### 与检查加速会话的协调

- 2026-11-01T06:10Z，F01–F03 的会话按 2026-10-29 的约定向检查加速会话原来的地址 `uds:/tmp/cc-socks/60072.sock` 发出预先通知；该地址已失效，于是又向本机的三个会话询问。检查加速会话（现为 `calculator-6a`）06:11:03Z 回复：
  - 第三批离合并至少还有一天，列车先合并，第三批之后变基；A7 与 B2+B3 已完成并经审查接受，A8 的 A/B 运行正在进行，B4 未开始，之后在其顶端按规划跑四次完整检查。
  - 第三批改动 `xtask/src/formal/` 的 `run.rs`、`process.rs`、`lean.rs`、`mod.rs` 与新的 `workers.rs`，`xtask/src/check.rs`、`xtask/src/main.rs`，`docs/formal-verification.md` 中 workers、pipeline 与 check lanes 的段落，`docs/conventions/testing.md` 与 `CONTRIBUTING.md`，B4 还会改 `qualify.rs`。
  - 列车的完整检查以 `--front` 运行即可，它在此期间不再提交新的重任务。列车合并之后，请告诉它合并提交、检查摘要与门运行目录的路径和 SHA-256；门运行目录保留到它克隆并核对完输入。这次检查是第三批的比较基线。
  - 它问 `main@1cc5a95`（PR #65）是否属于列车：不属于，是 F04–F06 会话的工作；列车变基到它之上，检查的树包含它。
- F01–F03 的会话 06:11:12Z 回复，确认上述安排并补充：合并之后另发收据的 SHA-256 与摘要的 `git.dirty`；门运行目录（含 LLBC 与生成文件）完整保留到它说克隆与核对完成，只删 `artifacts/formal/cargo-target`；并回答 PR #65 的问题。回复中说线 1、线 2 在 `docs/formal-verification.md` 中只改代码形状表一行，漏了线 1 的各改动块。
- 核对：列车不改第三批的这些文件。它在 `docs/formal-verification.md` 中改的是：证明目标一节中稠密形式的精化一段、计费定律一节（`univariate-arithmetic` 的三个前提）、可信边界表一行、代码形状表一行、impact 一段，以及 Limitations 一节中关于计费函数的一条（“Statements about functions that charge a `Context` …”，加上 `univariate-arithmetic` 也切断 `Context::limits` 与 `Context::limit`，以及 `limits_refines` 与 `limit_error`）；都不是 workers、pipeline 与 check lanes 的段落，“Editing proofs” 一节没有改动。`git diff 1cc5a95 a207ad4` 在这份文件中有 12 个改动块：线 1 的 `2cae29d` 10 个（证明目标 2 个、计费定律 6 个、可信边界与 Limitations 各 1 个），线 2 的 `7347fe7` 与 `f3d945b` 在代码形状表的同一行，线 5 的 `a207ad4` 在 impact 一段；变基到 `9ad8a6c` 之后（`git diff 9ad8a6c 12b279a`）仍是这 12 个。第三批变基时要越过这些改动块。
- 07:05:34Z 发出开跑通知：顶端、栈中三条线的提交、命令与日志位置。
- 08:25:14Z 发出对 06:11:12Z 一条的更正：12 个改动块按线的分布与所在的段落（Limitations 一条照上面写明），都不在 workers、pipeline 与 check lanes 的段落中。
- 08:55:41Z 它提醒：main 在 08:22Z 前进到 `9ad8a6c`（PR #66，其他会话的工作）；它以 `git merge-tree` 试合并 `a207ad4`，`docs/features/README.md` 有内容冲突，`targets.json` 自动合并但目标与变异的集合变了；是否重跑由列车判断，它的基线以列车最终合并依据的检查为准，届时核对其输入与合并树是否相同。08:57:20Z 回复：检查已停下、槽位已释放，列车正变基到 `9ad8a6c`，核验之后以 `--front` 重跑。
- 09:15:52Z 发出重跑的开跑通知：顶端 `12b279a`、三条线的提交、命令与日志位置。
- 合并之后，13:02:27Z 发给它：PR #67 与合并提交 `c80f526`（树与 `12b279a` 相同）；检查摘要的路径、SHA-256、结果与 `git.dirty`（`false`）；门运行目录的路径、收据的 SHA-256 与结论；只删了 `artifacts/formal/cargo-target`；旧运行 `20261101T071420Z` 不完整，不能作基线；检查结束时 main 仍为 `9ad8a6c`。
- 13:08:03Z 它回复：已以 APFS 克隆复制到 `artifacts/casxi-cas/scratch/check-speed/batch3/baseT/`（附 `MANIFEST.sha256`），检查摘要与收据的 SHA-256 与所给的相同；收据的 427 个输入与 `c80f526` 跟踪的文件逐一相同，没有缺少或多出的；第三批手头的一段做完之后变基到 `c80f526`，以这次检查为比较基线，开跑顶端的完整检查之前先通知。于是删去门运行目录中的 `backend`、`stage` 与 `mutants`，收据、日志、资格用例与各目标的 LLBC 和生成的 Lean 以及规格构建保留（剩 298 MB），完整副本在检查加速会话的 `baseT/` 中，13:08:55Z 告知它，并预告第二列车（线 4 在下、线 3 在上）要改的文件。

### 列车的状态改动

检查通过并经 casxi-cas [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并（`c80f526`）之后：

- [0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程)：新增 cas/0.5/V00/T07 一行与一段说明，写明负责人 2026-10-29 的决定、按跟踪约定另建任务的理由，以及 cas/0.5/V00/T03 的成果与验收不变；实现另报的两类按负责人 2026-11-01 的决定 18 确认保留，计划行随之列入，说明段写明它们的来历。cas/0.5/F03 的说明段加一条 2026-11-01 的注记：T02 把死代码预期放在条目上而不放在模块上（见 [线 2](#线-2超几何级数求值器)），T03–T05 照此办理。
- [0.5 阶段状态](../../archive/cas-0.5.md)：
  - cas/0.5/V02/T02（IN PROGRESS / QUALIFIED，状态值不变）：加上线 1 的守卫、精化、前提、计数与合并依据的门运行；未覆盖中去掉 `PrimeDivRemImplements`（连同守卫），保留其余运算的请求上下文义务、扩展 GCD 与映射等；里程碑 cas/0.5/V02 的说明随之更新。
  - cas/0.5/F03/T02：由 IN PROGRESS / QUALIFIED 改为 COMPLETE / QUALIFIED。计划行的全部条款（严格尾界与相消估计、损失位数随包络回显、有理与区间参数、第一步之前的极点与区域判定及其结局、都不是迭代上限、精度不足只由评估给出）与负责人 2026-10-22 的死代码预期都已满足，“通过”中写明精确有理或区间参数与区间自变量，以及随回显报告的相消损失位数；依赖 cas/0.5/F03/T01 已结案；未覆盖列出上面线 2 的各项。里程碑 cas/0.5/F03 的说明随之更新，里程碑仍为 IN PROGRESS / NOT RUN。
  - 新增 cas/0.5/V00/T07（COMPLETE / QUALIFIED），写明超出负责人所列的两类经负责人 2026-11-01 确认保留，未覆盖见 [列车留下的未覆盖与细节意见](#列车留下的未覆盖与细节意见)；cas/0.5/V00/T03 一行中关于它不报告的改动改写为本任务交付时的情形，并指向 T07，结果不变；里程碑 cas/0.5/V00 仍为 IN PROGRESS / QUALIFIED（T06 未开始），“通过”与“未覆盖”补上 T07。
  - 里程碑 cas/0.5/V01 的说明补上第七批为 cas/0.5/V02/T02 在 `context-budget` 纯增量做的改动：义务 `errors` 的陈述加一句、加入定理 `limit_error`（同第六批的计费定律一句），其余义务、定理与变异不变。
  - cas/0.5/V04/T02：由 IN PROGRESS / QUALIFIED 改为 BLOCKED / QUALIFIED。负责人 2026-10-29 的决定 5（同日约 20:00 落实）使它在线 6 合并之前不开工；它已开工，这是负责人暂停一个进行中的任务，按 [跟踪约定](../../../../docs/governance/tracking.md#工作状态与验证结果) 记为 BLOCKED。行内写明依据与解除条件（线 6，即功能域文档第二批，合并），已有的成果与验证结果不变；里程碑 cas/0.5/V04 仍为 IN PROGRESS / NOT RUN，说明中补上这项暂停。
  - 页首概述与“下一步”第 1 项随之更新：合并列车经 PR #67 合并；按负责人 2026-11-01 的决定 19，线 4 与线 3 叠成第二列车；按负责人 2026-10-29 的决定 5（见 [2026-10-29 至 2026-10-31 的其余决定](#2026-10-29-至-2026-10-31-的其余决定)），线 6 在线 4 合并之后、下一批功能之前进行，在线 6 合并之前 cas/0.5/F01/T06–T08、cas/0.5/V04/T02、cas/0.5/V02/T03、cas/0.5/F02/T04–T06 与 cas/0.5/F03/T03–T05 不开工，不再写 cas/0.5/F02/T04–T06 可以开始；里程碑 cas/0.5/F02 一行的“可以开始”同样改写。线 4 一条不再写第 5–8 项默认尚未问负责人，改为指向负责人的答复；已结案的 cas/0.5/V00/T07 不再列在“下一步”中。
- [CAS 当前状态](../../archive/cas.md) 的 0.5 阶段一格：超几何级数求值器的实现经 PR #67 合并，素域带余除法的请求上下文精化，以及 cas/0.5/V00/T07。
- [工作区](../../../../progress/WORKSPACE.md)：第七批一行写明列车的分支、两次变基与备份分支、合并依据的完整检查与合并、门运行目录的保留情况，以及本仓库的分支 `docs/cas-wave-seven-train`。
- [CAS-NUM-001](../../../docs/proposals/cas-numerical-evaluation.md) 的提案工作状态中“超几何级数求值器的实现与实现审查属于 cas/0.5/F03/T02，尚未开始”改为经 PR #67 合并（`c80f526`）并指向本节，“版本 3 的审查”末尾加一段 2026-11-01 的补注，写明实现审查的结论与复核细节意见的去向；[CAS-FIELD-001](../../../docs/proposals/cas-coefficient-fields.md) 的提案工作状态中长度守卫与 `PrimeDivRemImplements` 一句加上同样的合并提交与指向。两份提案的版本与审查结论不变。
- 没有同步 Linear。

### 列车留下的未覆盖与细节意见

- cas/0.5/V00/T07 的未覆盖：
  - `exclude` 的改动不比较（文档的表把它与 `start_from`、`opaque` 并列为 Charon 的根与切断点；现在没有目标使用它）；
  - `registry::parse` 接受同一目标内重复的变异名、义务 ID 与受信公理名，有重复时不变的登记表也会产生送审行（现在没有重复）；
  - 新增的义务与变异、只收窄或重排的 `fails`、删除的切断点与受信公理按设计不报告；
  - 基线的登记表存在但检出的解析器不接受时，整段登记表比较静默跳过（列车之前已是如此，见 [审查留下的细节意见](#审查留下的细节意见)）；
  - 干净主机与 CI 为 NOT RUN，同 cas/0.5/V00/T03。
- 线 5 的细节意见：impact 一段的引导句仍说目标改动提取根、义务或变异就失败，比列出的规则宽；文档的命令表一行仍只说报告范围缩小；文档没有写每个新变异至多顶替一个被删的变异；各类行在一个目标内的次序没有测试固定；义务的定理集合换成同样大小的另一集合时只有探针、没有测试；实现报告把 `d8839e0` 称为 PR #63 的基线（应为 PR #62 的基线），也没有列出 `b40ca97`。
- 线 1 没有采用的可选细节意见：切断的上下文声明在 `FunsExternal.lean` 中的源码行号过时（main 原有，两份文件，宜在 main 上一并改）；新增变异 `cells-limit-inclusive`；在 `prime-division-rejects-full-length` 的 `fails` 中加入 `divide_returns`（变基审查不建议，它不使 `divide_returns` 不成立）；扩写义务 `readers` 与 `errors` 的陈述。
- 线 2 的细节意见（数值复核）：`argument_zero_answers_one_above_q_plus_one` 的注释说 $p \gt q + 1$ 时含零而不为零的自变量跨越区域，漏了“没有截断”的限定；功能文档的验证一条没有写截断边界的上侧与 $p \gt q + 1$ 时区域内的零自变量。

### 列车记录的检查

- 初稿与第一轮修订（以 `main@f149ac4` 为基础，按事实与规则两个视角的审查 `R7T-review-facts-1`、`R7T-review-rules-1` 修订之后）：`.venv/bin/python scripts/check-docs.py` 通过（430 份 Markdown、3910 个链接、1128 个锚点、6 份 CAS 提案记录）；经 `heavy.sh --short`（2026-11-01T07:29:33Z 取得短任务槽，修订之后 08:02:39Z 复跑），`scripts/` 中 `test_cas_records`、`test_cas_tracks` 与 `test_check_math` 的 72 项测试与 `tests/test_check_docs.py` 的 13 项测试通过，`test_cas_stages` 仍是已知的 2 项失败（`test_completion_requires_all_tasks` 与 `test_invalid_status`），在 `main@f149ac4` 的副本上同样失败；`git diff --check` 没有报告。
- 合并之后补填结果：本分支先以备份分支 `docs/cas-wave-seven-train-2b5af81` 保留原来的两个提交，再变基到 `main@20591cf`。唯一的冲突在 [0.5 阶段状态](../../archive/cas-0.5.md)：main 改了页首的日期与 cas/0.5/F04–F06 三行，本分支改了页首的记录链接与 cas/0.5/F03 一行，两边都保留；其余文件自动合并，各文件的增删行与变基之前相同。之后按合并的结果与第二轮事实与规则审查（`R7T-review-facts-2`、`R7T-review-rules-2`）的应修项与细节意见修订。`check-docs.py` 通过（437 份 Markdown、3993 个链接、1173 个锚点、141 个阶段任务、6 份 CAS 提案记录）；经 `heavy.sh --short`（13:29:52Z 取得短任务槽）上述 72 项与 13 项测试通过，`test_cas_stages` 仍是那 2 项失败，13:30:33Z 在 `main@20591cf` 的副本上同样失败；`git diff --check` 没有报告。
- casxi-cas 只读，没有改动；临时文件在 `artifacts/casxi-cas/scratch/R7T-write/`、`R7T-fix-1/` 与 `R7T-final/`，PR 正文的草稿在 `artifacts/casxi-cas/scratch/train-pr/pr-body.md`。

## 第二列车：线 4 与线 3

本节写于 2026-11-01（America/Los_Angeles），在第二列车的完整检查之前；顶端、检查与合并的结果在同日 casxi-cas 合并之后补填。按负责人 2026-11-01 的决定 19（见 [2026-11-01 的决定](#2026-11-01-的决定)），合并列车合并之后，线 4（CAS-FIELD-001 版本 4）与线 3（目标 `multivariate-division`）叠成第二列车：线 4 在下、线 3 在上，从顶端开一个 casxi-cas PR、跑一次完整检查。两条线的记录各自写明：线 4 的记录是 [CAS-FIELD-001](../../../docs/proposals/cas-coefficient-fields.md) 本身（版本 4 的审查与各轮修订，叠放与合并见其 [第二列车](../../../docs/proposals/cas-coefficient-fields.md#第二列车) 一节），线 3 的记录是本节。线 3 的方案、实现、审查、修订与变基报告在 `artifacts/casxi-cas/handoff/2026-10-27-wave7/`：方案为证明与写法两种视角的 `D3-plan-proofs`、`D3-plan-shapes` 及合成的 `D3-plan`，实现为 `M3-rewrite`、`M3-proofs-1` 至 `M3-proofs-3` 与 `M3-docs`，审查为 `M3-review-*`，修订为 `M3-fix-1` 与 `M3-fix-2`，变基为 `M3-rebase` 与 `M3-rebase-verify`，第二列车的叠放为 `T2-stack` 与其独立核验 `T2-stack-verify`，本仓库记录的写作与审查为 `T2-records` 开头的各份；其余日志与脚本在 `artifacts/casxi-cas/scratch/` 下的同名目录。都在本机项目组目录下，不入库。

### 第二列车的分支与提交

| 线 | 任务 | 工作树与分支 | 叠放之前（`12b279a` 上）的提交 | 更早的顶端（本地备份分支） |
| --- | --- | --- | --- | --- |
| 4 | cas/0.5/V02/T04：CAS-FIELD-001 版本 4 | `worktrees/casxi-cas/field-spec-v4`，`verify/field-spec-v4` | 22 个，`cefb455` 至 `d8cebf8`（其中 20 个由 `245d8b0` 上的提交变基而来，`07d5aa3` 与 `d8cebf8` 是其后加上的第七轮修订）；叠放时加一个只改两段文档注释的提交，顶端 `baf7689`（共 23 个） | `af3abda`（`verify/field-spec-v4-af3abda`，在 `245d8b0` 上） |
| 3 | cas/0.5/V02/T01：多元有序除法与首一 GCD 的提取 | `worktrees/casxi-cas/multivariate-division`，`verify/multivariate-division`，叠在线 4 之上 | `f595bfe`、`1319e41`、`7f79b21`、`0661078`、`24be992`、`7b8c6ff`、`dbef6db`（`verify/multivariate-division-dbef6db`）；叠放之后依次为 `799f613`、`49a9fbc`、`12c7c29`、`fae883c`、`d5289d4`、`712e3ae` 与 `954a343` | `8203728`（`verify/multivariate-division-8203728`，在 `245d8b0` 上） |

- 合并列车经 [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并为 `c80f526`，父提交为 `9ad8a6c` 与 `12b279a`，树与 `12b279a` 的树相同，所以两条线都留在 `12b279a` 上，不再变基。线 4 的提交号不变；线 3 的 7 个提交随叠放移到 `baf7689` 之上，提交号改变（各提交的增删行不变），叠放之前的顶端保留为上表的本地分支；本节下文所引的线 3 提交号都是叠放之前的，对应见上表。
- 两条线都改的文件只有 `verification/targets.json`（线 4 追加四个规格条目，线 3 新增一个目标条目并改两个目标的说明）与 casxi-cas 的系数域契约 `docs/conventions/coefficient-fields.md`（线 4 写出后续系数域的条文，线 3 在 Extraction 一节与对应表中加上多元部分）。
- casxi-cas：[PR #68](https://github.com/erthoaers/casxi-cas/pull/68)（`verify/multivariate-division`），合并提交 `9e4f430`。
- 本仓库：本节，以及 CAS-FIELD-001、[0.5 阶段计划](../../../plans/archive/cas-0.5.md)、[0.5 阶段状态](../../archive/cas-0.5.md)、[CAS 当前状态](../../archive/cas.md) 与 [工作区](../../../../progress/WORKSPACE.md) 的改动，在分支 `docs/field-spec-v4` 上，经本仓库 PR 合并。

### 线 3：多元有序除法与首一 GCD 的提取

属于 cas/0.5/V02/T01。计划行要求多元环的有序除法与首一 GCD（`MultiPolynomial::divide`、`MultiPolynomial::gcd`）的实际源码提取，连同它们所做的存储与变量名检查；第六批的扩充提取之后，计划行只剩这一项。按负责人 2026-10-28 的决定 1（见 [2026-10-28 的决定](#2026-10-28-的决定)），提取在 `MultiPolynomial::factor` 处切断即可满足，多元因式分解路径的提取改记到 cas/0.5/V02/T02 名下。线 3 新建目标 `multivariate-division`（模块 `MultivariateDivision`，功能 `cas.algebra.multivariate`），以 `MultiPolynomial::divide` 与 `gcd` 为提取根。

- 改写（`f595bfe`）：照原样提取时，Aeneas 拒绝六个函数（`divide`、`gcd`、`MultiPolynomial::storage_cost`、`multiply`、`monomial` 与 `scale`，都是循环中的返回或提前返回），不能结束 `leading_term` 的闭包，不能给泛型循环的 `cost` 定型，生成的 Lean 经八个迭代器适配器不合类型；这些诊断照原文记在系数域契约的 Extraction 一节。改写把 `src/algebra/multivariate.rs` 与 `src/algebra/multivariate/factor.rs` 中的 12 个函数改为已有资格的写法，新增 20 个辅助函数（例如存储、项与指数的检查各成一个函数，除法的遍历是借用的 `while let` 与可变引用的单步），`exact_divide` 照原样，公开签名不变。
  - 迁移测试 `src/algebra/multivariate/migration.rs` 经 `src/algebra/field/migration.rs` 的 `same_behaviour_at` 对照 12 个原函数体的逐字副本：直到 2000 的每个预算与其上的抽样、所读的每个限额逐一调低、已取消与已过期的上下文，按值、Debug 文本与工作量比较。
  - 在 `fixtures/advanced-profiles.tsv` 的 232 个多元与方程组用例上与 `245d8b0` 对比：答案与工作量相同，退休指令数的总中位数比为 0.9997，各组在 0.9925 与 1.0037 之间。
- 见证（`1319e41`）：规格的见证 `Monomials.divide_ex2_witness`、`Polynomials.mvGcd_stated_witness` 与分解路径的 `Polynomials.mvGcd_factors_witness` 在真实库上按陈述的上限运行，分别自 3 位、5 位与 1039 位起返回陈述的值；规格说没有值的两处（前两者的 0 位与 1 位）库报错误。
- 资格用例（`7f79b21`）：`division-walk` 固定除法遍历的写法（`while let` 复制其键、克隆其值），翻译没有诊断，形式化验证指南的代码形状表随之加一行；资格回归随之由 109 例增为 110 例，变基到合并列车之后连同列车的 `series-parameters` 为 111 例。
- 目标（`0661078`、`24be992` 与 `7b8c6ff`）：登记目标与五个证明模块 `Casxi.Proofs.MultivariateDivision` 及其 `Terms`、`Arithmetic`、`Division` 与 `Gcd`。五项义务共 132 个登记的定理（存储 33 个、项 16 个、算术 31 个、有序除法 35 个、GCD 17 个），34 个变异；`proves` 48 个函数（28 个遗留键与 20 个新的辅助函数），`unclosed` 19 个，`derived` 12 个，92 个无约束外部项（82 个外部函数与 10 个外部类型），11 个受信的字符串长度模式（`decide +native`），没有模型与前提。
  - 定理是结构性的，同 `univariate-arithmetic`：每个函数一个等式，按次序列出它所做的调用（`?` 写作顺序组合子）以及它构造的错误（种类、位置与消息或限额名）；18 个循环各对循环体的每个分支有一个定理，包括计费量的溢出、指数和的溢出与指数差的下溢，以及 `Vec::push` 的失败。
  - 不需要假设的值事实：指数检查判断指数是否超过上限；指数向量的总次数是各指数之和；`MultiPolynomial::monomial` 构造的键以这个和为次数，带有环的序，指数的个数等于环的变量个数（`monomial_valid`）；项的乘积的指数在较短的长度内是各指数之和；整除检查判断第二个向量的每个指数是否都不超过第一个向量的同位指数，成立时两向量之差是各指数之差。另有变量名的字节数（由 `String::len` 的值给出），以及 GCD 的常数检查恰在 `MultiPolynomial::degree` 返回零次时为真。
  - 切断点 5 个：`Context::charge`、`limit`、`limits` 与 `bits` 由 `context-budget` 证明；`MultiPolynomial::factor`（Kronecker 代换的多元分解、组合搜索与分解的存储，`gcd` 调用它一次）按决定 1 切断，没有目标证明它，它仍是遗留函数，GCD 的定理对它的任何行为都成立，只有 `gcd_eq` 把它作为调用到达。
  - 翻译而列为 `unclosed` 的：`monomial-orders` 证明的 `Monomial::cmp`、`partial_cmp` 与六个比较辅助函数，`univariate-arithmetic` 证明的 `number::binary` 与 `preflight`，以及 `context-budget` 证明的 `Error::new`，因为两个生成的目标不能导入同一个 Lean 模块，定理只把它们作为调用陈述；遗留的二进有理辅助函数 `number::dyadic`、`dyadic_exponent` 与 `dyadic_binary` 也列为 `unclosed`。`cost` 与 `leading_term` 不被提取根到达，仍是遗留函数。
  - 可信边界：切断的函数，映射、字符串、`Arc`、大整数与比例运算，其余外部函数（`core::slice::from_ref`、泛型的 `Borrow::borrow`、`bool::then_some`、`Option` 的 `?`、`u64::div_ceil` 与 `usize::saturating_mul`），以及其他目标的函数，都只作为调用或对其结果的假设进入定理，定理对它们的任何行为成立；向量、切片与其余机器整数运算是 Aeneas 库的定义，溢出分支与值事实依赖这些定义。登记表中新的无约束项有 4 个（`BTreeMap::is_empty`、`Arc` 的 `PartialEq`、`usize::saturating_mul` 与 `&Ratio` 的 `Neg`），各只作为一次调用或对一次调用结果的假设进入陈述。
  - 定理不陈述：结果在数学上正确、除法的遍历终止、存储的系数是规范的，以及检查与 `Casxi.Spec.Monomials`、`Casxi.Spec.Polynomials` 陈述的度量（`Monomials.divideCheck` 与 `Polynomials.mvGcdCheck`）对应；这些精化属于 cas/0.5/V02/T02。
- 文档（`dbef6db`）：形式化验证指南新增本目标的一段；系数域契约的 Extraction 一节新增多元部分（照原样提取的诊断、12 处改写与其资格用例、切断点、未闭合与派生的条目、证明模块与受信公理），对应表新增多元 GCD 与有序除法照提取陈述的两行；多元多项式的功能文档登记全部 132 个定理（连同 `monomial-orders` 的 49 个共 181 个），写明迁移与见证测试；单变量多项式的功能文档改写 `number::validate` 一句；`src/algebra/field/migration.rs` 加上 `cas.algebra.multivariate` 的功能注记。
- 其他目标的说明：`interval-arithmetic` 的说明不再把 `number::validate` 与 `canonical` 列为未证明的辅助函数，改为写明 `multivariate-division` 证明它们；`univariate-arithmetic` 的说明把 `number::validate` 移出“留在遗留清单上”的一组，改为单独的一句（定理只经其结果取用它，`multivariate-division` 证明它）。两处都只改说明，登记的列表不变；合成方案的验收原写 `univariate-arithmetic` 一条不变，这一改动是审查的应修项（见 [线 3 的审查](#线-3-的审查)）。

### 离开遗留清单的 28 个键

按负责人 2026-10-29 确认的规则（条目在目标证明该函数时离开清单，见 [2026-10-29 的答复](#2026-10-29-的答复) 第 2 项），`verification/legacy.json` 删去下列 28 个键，没有新增，基线 `cb073fe`、模式与说明不变；每个键都在本目标的 `proves` 中，登记的定理覆盖其每个分支：

- `src/algebra/multivariate.rs`：`PolynomialRing` 的 `variables`、`order`、`storage_cost` 与 `compatible`，`bound` 与 `normalize`，`MultiPolynomial` 的 `zero`、`constant`、`degree`、`monomial`、`insert`、`pair`、`storage_cost`、`add`、`subtract`、`binary`、`scale`、`multiply`、`monic`、`divide` 与 `exact_divide`，以及 `MultiDivision::storage_cost`；
- `src/algebra/multivariate/factor.rs`：`MultiPolynomial::gcd`、`MultiFactor::polynomial` 与 `multiplicity`，以及 `MultiFactorization::factors`；
- `src/number.rs`：`validate` 与 `canonical`。

`formal impact` 只列出摘要改变的函数，所以只把其中 11 个列为由本目标证明；其余 17 个由逐键比较遗留清单与基线核对。`cargo xtask formal check` 中已证明的函数由 328 个增为 376 个，遗留函数由 2400 个减为 2372 个（`12b279a` 与 `dbef6db`；没有证明的新函数都是 683 个）。

### 线 3 的审查

各视角独立、只读地审查，修订代理按意见修订；“接受”是审查报告的结论，接受时也可以带应修项，由下一次修订处理。六个视角：文档与登记表；形式化（对抗地核对每个 `proves` 条目的每个分支、假设是否空真、变异是否推翻陈述）；改写是否不改变行为；可信边界的清单与语义两种视角；以及这两者的交叉核对。

1. 第一轮（`1e5f05f`，基于 `245d8b0`；门运行 `20261029T124839Z` 在 `bc6f05a` 上为 TARGET_VERIFIED，`1e5f05f` 只多改四份 Markdown，收据的 416 个输入都与之相同）：六个视角都接受，没有阻塞项；应修项合并为 7 条：
   - 迁移的语料观察不到 `divide_out` 中 `else { break; }` 的作用；
   - 目标之外的三处文字仍把 `number::validate` 与 `canonical` 称为遗留的或未证明的；
   - 没有变异改动 `src/number.rs`，而方案要求每组移出遗留清单的函数至少有一个变异；
   - 四处文字把向量与不加限定的整数运算称为外部项，实际上它们是 Aeneas 库的定义，定理依赖这些定义；
   - 目标说明称 `MultiPolynomial::factor` 是另一个提取，而这一提取并不存在；两个可信边界视角分别定为细项与应修项，交叉核对定为应修项，因为这句话在每份收据复制的说明中，涉及负责人决定 1 的切断；
   - 单变量多项式的功能文档中 `number::validate` 的一句已不成立；
   - `src/algebra/field/migration.rs` 列在多元功能的测试中，却没有该功能的注记。
2. 修订 1（`3316d4f`）：七条都处理。迁移测试新增两对 GCD 输入（另一操作数不整除的二重因子，以及另一操作数只整除一次的三重因子），去掉 `break` 的变异由此失败；新增三个变异 `validate-reads-numerator-twice`、`canonical-unreduced` 与 `ring-order-fixed`，变异增至 34 个，各自恰使所点名的定理失败；文字改写，`factor` 改称切断、留给它自己的提取、没有目标证明、仍是遗留函数；`univariate-arithmetic` 的说明留到变基，因为线 1 改写这一条。门运行 `20261029T234109Z` 为 TARGET_VERIFIED：本目标 34 个与 `monomial-orders` 10 个变异全部被拒绝。
3. 第二轮（`3316d4f`）：六个视角都接受，没有阻塞项。唯一的应修项（文档与形式化两个视角）是 `univariate-arithmetic` 的说明仍把 `number::validate` 列在留在遗留清单上的函数中，与登记表矛盾；其余都是细项。
4. 修订 2（`8203728`）：改正这句说明，并入删去这个遗留键的提交。门运行 `20261030T050016Z`（2026-10-30T05:00:16Z 至 05:57:48Z）为 TARGET_VERIFIED：资格回归 110 例为 QUALIFIED，`monomial-orders` 10 个与本目标 34 个变异全部被拒绝，收据有 416 个输入。修订报告写于这次运行开始时，没有补写结果；结果由变基报告与其独立核验对照收据核对。

### 线 3 的变基与门运行

- 2026-11-01，线 3 的 7 个提交由 `245d8b0` 变基到合并列车的顶端 `12b279a`（`M3-rebase`），顶端为 `dbef6db`，变基前的顶端保留为本地分支 `verify/multivariate-division-8203728`。唯一的冲突在登记目标的提交（`a5710fb` → `0661078`）的 `verification/targets.json` 中：线 1 改写了 `univariate-arithmetic` 一条，本线只改它的说明。取上游的条目，再把 `number::validate` 移出“留在遗留清单上”的一组、成为单独的一句；按条目合并之后保持规范的 ASCII 形式，新条目的位置不变（`binary64-interval` 之前）。其余提交与 `docs/features/README.md` 都没有冲突，`cargo xtask docs index` 不留差异。
- 同一次变基以一次非交互的自动压缩，把第二轮文档视角的细项并入写出各段文字的提交：三处免责声明另写出 `Casxi.Spec.Monomials`；形式化验证指南与系数域契约写明 `number::canonical` 与 `number::binary` 的二进有理辅助函数仍为 `unclosed`；指南中“结构性”一句改指 `univariate-arithmetic`；代码形状表一行与 `division-walk` 的文档改为复制其键、克隆其值；三个提交说明改写。可选的细项（`exact-arithmetic.md` 与稳定编码的 `proof.md` 没有写出本目标证明 `number::validate` 与 `canonical`）没有采用：两段文字都不错，后者的未闭合依赖表还有其他已证明的项，宜随稳定编码的目标登记时一并改。
- 门运行 `20261101T133737Z`（`dbef6db` 的干净工作树，2026-11-01T13:37:37Z 至 14:56:42Z，自动以低优先级运行；收据 SHA-256 `0f704ad7453c84a4882e6e3e47b6a01bf6571a941fde73e3208142cc16334a39`）为 TARGET_VERIFIED：
  - 资格回归 111 例为 QUALIFIED；`monomial-orders` 与本目标都构建并通过公理审计与声明范围的检查，10 个与 34 个变异全部被拒绝，每个变异所列的定理都在实际失败的定理之中；本目标的 132 个登记定理除三个标准公理之外，只用到与 11 个受信模式相符的 13 个公理和 97 个无约束声明中的 96 个；
  - 收据的 434 个输入与 `dbef6db` 的文件逐一相同，`cargo xtask formal receipt` 只因 `--target` 运行不验证全部目标而报 STALE；
  - 与 `20261030T050016Z` 逐字段比较，状态、各变异的结论与失败的定理、审计、分类、义务与生成文件的摘要都相同，只差运行的元数据、合并列车新增的资格用例、本目标的说明（免责声明）、种子清单的摘要（两个模块的文档注释，以及生成模块的 `.olean` 在两次运行之间的差异）、LLBC 的摘要与 Aeneas 的 `-sequential` 参数（来自主线的 PR #64）。
  - 这次运行之前，同一命令第一次排队时，等待它的后台命令在取得槽位之前因 2 小时的时限被停下，命令没有运行。
- 在 `dbef6db` 上经 `heavy.sh --short`：两种配置的 `cargo clippy` 以警告为错误通过，`algebra::multivariate` 的 17 个测试与 `xtask` 的 148 个测试通过；`cargo xtask formal check` 为 METADATA_ONLY（14 个规格模块）。另在锁外运行 `cargo fmt --check` 与 `cargo xtask docs check`，都通过。
- `cargo xtask formal impact --base 12b279a` 报 REVIEW_REQUIRED，108 行都属本目标：92 个新的无约束外部项与 11 个新的受信公理（与第二轮审查时对 `245d8b0` 的 103 行逐字节相同），以及 5 个新的切断点 `Context::charge`、`limit`、`limits`、`bits` 与 `MultiPolynomial::factor`。后 5 行是因为 `12b279a` 上的 `formal impact` 报告新目标的每个 `opaque` 条目（cas/0.5/V00/T07），可信边界的两轮审查逐项看过这 5 个切断点。32 个函数行与 5 个证明源码行与对 `245d8b0` 的相同。
- 独立核验（`M3-rebase-verify`）接受，没有阻塞项与应修项，只有 1 条关于报告措辞的细项（种子清单的差异也来自生成模块的 `.olean`，上面已照此写明）：`git range-diff` 中前两个提交相同，其余只差冲突的解决与所列的修订；`targets.json` 中线 3 不改的 11 个条目与 `12b279a` 逐字段相同，`legacy.json` 删去同样的 28 个键；在 `dbef6db` 上重跑 `formal check`、`formal impact` 与 `formal receipt`，结果与变基报告相同。

### 第二列车的合并

- 叠放：线 4 的顶端 `d8cebf8` 之上加一个只改两段文档注释的提交 `baf7689`（线 4 共 23 个提交，`cefb455` 至 `baf7689`）；线 3 的 7 个提交由 `12b279a` 移到 `baf7689` 之上，依次为 `799f613` 至 `954a343`，各提交的增删行与叠放之前的相同（线 4 的一侧见 CAS-FIELD-001 的 [第二列车](../../../docs/proposals/cas-coefficient-fields.md#第二列车)）。叠放的独立核验（`T2-stack-verify`）没有发现问题。
- 协调：开跑之前通知检查加速会话（`calculator-6a`），合并之后把合并提交、检查摘要与门运行的路径和 SHA-256 发给它；在此之前门运行目录完整保留，只删了 `artifacts/formal/cargo-target`。它把检查摘要与门运行目录以 APFS 克隆复制到 `artifacts/casxi-cas/scratch/check-speed/batch3/baseT2/`（附 `MANIFEST.sha256`；2026-11-02T00:35Z 至 00:40Z），核对收据的 438 个输入与 `9e4f430` 跟踪的文件逐一相同，没有缺少或多出的（`baseT2/inputs-vs-9e4f430.txt`）；它的交接记下已告知可删 `backend`、`stage` 与 `mutants`，并以这次检查为第三批的比较基线。之后（按目录的修改时间为 00:40:56Z 至 00:41:31Z）本会话删去门运行目录中的 `backend`、资格用例与各目标的 `stage` 以及各目标的 `mutants`；收据、日志、资格用例、各目标的 LLBC 与生成的 Lean 以及规格构建保留（剩约 335 MB）。完整副本在 `baseT2/` 中，其中收据与检查摘要的 SHA-256 与下面所列的相同。
- 合并依据的完整检查：在工作树 `multivariate-division` 中，对 `954a343` 的干净工作树经 `heavy.sh --front cargo xtask check --slow` 运行，2026-11-01T17:04:36Z 至 2026-11-02T00:30:39Z。它覆盖两条线；`targets.json` 是收据的输入，所以这次检查也覆盖线 3 改写的 `univariate-arithmetic` 的说明，此前线 3 的 `--target` 运行不覆盖它。
- 检查摘要 `artifacts/validation/20261101T170436Z/summary.json`（SHA-256 `a3529aadd52646c09a150e56624540bb8979c481ed6bffd2be54207cc44f93de`）：结果为 `pass`，HEAD 为 `954a343`，`git.dirty` 为 `false`；十步（fmt、两种 clippy、debug 测试、debug 的栈深测试、文档测试、release 测试、bench 构建、文档检查与形式化）的退出状态都是 0，形式化一步用时 26,310.6 秒。
- 门运行 `artifacts/formal/runs/20261101T171209Z`（17:12:09Z 至 00:30:39Z），收据 SHA-256 `72c0c130a90110428bb4c348d3610d95c1ad62773acdd445f0ee0604e9884204`：
  - `REQUIRED_TARGETS_VERIFIED`，`complete` 为 `true`，`failures` 为空；
  - 资格回归 111 例为 `QUALIFIED`；18 个登记的规格模块（含线 4 的四个）以 `lake build --no-cache --wfail` 构建，3100 条登记定理的公理审计只含标准公理；
  - 14 个目标都构建并通过公理审计，351 个变异全部为 `REJECTED`，其中 `multivariate-division` 34 个；
  - 四个前提的文本与展开项比较都是 `SAME`；收据有 438 个输入，`cargo xtask formal receipt` 报 `CURRENT`。
- `cargo xtask formal impact` 对 `origin/main`（`c80f526`）报 REVIEW_REQUIRED，108 行都属 `multivariate-division`：92 个新的无约束外部项、11 个新的受信公理与 5 个新的切断点（`Context::bits`、`charge`、`limit`、`limits` 与 `MultiPolynomial::factor`），数目与线 3 变基之后对 `12b279a` 的相同，可信边界的两轮审查逐项看过；改动的证明源码是线 4 的 4 个规格模块与线 3 的 5 个证明模块，分别经版本 4 的审查与 [线 3 的审查](#线-3-的审查)。
- casxi-cas [PR #68](https://github.com/erthoaers/casxi-cas/pull/68)（`verify/multivariate-division`）于 2026-11-01T16:34:07-08:00（UTC 为 2026-11-02T00:34:07Z）以合并提交合并为 `9e4f430`：父提交为 `c80f526` 与 `954a343`，树 `e8e961e` 与 `954a343` 的树相同，所以合并提交的树就是检查的树；检查结束时 `origin/main` 仍为 `c80f526`。
- 合并的条件按 [以证明约束 CAS 开发](../../../docs/governance/cas-proof-development.md#准入) 的准入与 [列车的完整检查](#列车的完整检查) 的先例逐项成立：摘要为 `pass`，HEAD 为合并的顶端，工作树干净，十步都以 0 退出；门为 `REQUIRED_TARGETS_VERIFIED`，资格回归、规格模块与目标都通过，变异全部被拒绝，前提的两种比较都是 `SAME`，收据为 `CURRENT`；main 在检查期间没有前进，合并提交的树与顶端的相同。

### 第二列车的状态改动

检查通过并经 casxi-cas [PR #68](https://github.com/erthoaers/casxi-cas/pull/68) 合并（`9e4f430`）之后：

- [0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05v02-系数域与同态)：按负责人 2026-10-28 的决定 1 改 cas/0.5/V02/T01 与 cas/0.5/V02/T02 两行。V02/T01 的多元有序除法与首一 GCD 写明提取在 `MultiPolynomial::factor` 处切断即可、切断点照常登记理由；V02/T02 加上多元因式分解路径（`MultiPolynomial::factor`：Kronecker 编码与解码、组合搜索与 `MultiFactorization`）的实际源码提取，它是 `Polynomials.mvFactorEstimate` 及其界的前置，路径中只有其调用的一元分解 `Polynomial::factor` 在 cas/0.5/V02/T05 证明之前列为未闭合依赖。合并之后补填时另按第二轮记录审查的细项改三处：cas/0.5/V02/T05 一行点名一元分解 `Polynomial::factor`（cas/0.5/V02/T02 一行已写明它在 cas/0.5/V02/T05 证明之前保持未闭合），依赖列不变；cas/0.5/F01/T06 一行删去被取代的下限与回答的经过，只留绑定的判据，经过见 CAS-FIELD-001 决定表第 5 行；线 4 在 cas/0.5/F01/T06、cas/0.5/F01/T08 与 cas/0.5/V02/T04 三行写的公式恢复记号表的写法（带花括号）。
- [0.5 阶段状态](../../archive/cas-0.5.md)：
  - cas/0.5/V02/T01：由 IN PROGRESS / QUALIFIED 改为 COMPLETE / QUALIFIED。计划行的条款都已满足：私有域接口及其三份实现、数域元素的运算与重绑定、`FieldPolynomial` 的带余除法与 GCD 和映射对象（第六批），以及多元有序除法与首一 GCD（本线，按决定 1 在 `MultiPolynomial::factor` 处切断），连同它们所做的存储与变量名检查，照原样提取的诊断保留在系数域契约中；依赖都已结案。“通过”中加上线 3，“未覆盖”去掉尚未提取的多元除法与 GCD，加上本节下面所列的各项。
  - cas/0.5/V02/T02（状态值不变）：未覆盖中分解路径的提取一项写明线 3 已切断、计划行已修改；依赖的 cas/0.5/V02/T01 改为已结案。
  - cas/0.5/V02/T04：主线没有这一行，由线 4 的记录新增，为 IN PROGRESS / QUALIFIED（通过的部分与未覆盖项见该行），写明第二列车与合并。
  - 里程碑 cas/0.5/V02（IN PROGRESS / NOT RUN，不变）的说明：T01 结案，T04 的版本 4 合并。
  - 里程碑 cas/0.5/F01（IN PROGRESS / NOT RUN，不变）的说明：T06–T08 所依赖的版本 4 已合并，按决定 5 仍在线 6 合并之前不开工。
  - 页首的记录链接、概述与“下一步”第 1、4 项：第二列车经 [PR #68](https://github.com/erthoaers/casxi-cas/pull/68) 合并；第 1 项删去已结案的 cas/0.5/V02/T01 一条，分解路径的提取写入 cas/0.5/V02/T02 一条，线 4 与 cas/0.5/F01/T06–T08 两条由线 4 的记录更新；按负责人 2026-10-29 的决定 5，接着在下一批功能之前做线 6；第 1 项另写明负责人 2026-11-01 的决定 20（线 6 的检查点 K1 已答）与线 6 开工的基 `main@9e4f430`。
- [CAS 当前状态](../../archive/cas.md) 的 0.5 阶段一格：V02 的提取目标加上多元有序除法与首一 GCD，cas/0.5/V02/T01 结案，改列为已证明的遗留函数加上这 28 个；CAS-FIELD-001 已到版本 4（线 4 的记录，随第二列车经 PR #68 合并）。
- [工作区](../../../../progress/WORKSPACE.md)：第七批一行写明第二列车的分支、叠放与备份分支、完整检查与合并、门运行目录的克隆与清理，以及本仓库分支 `docs/field-spec-v4` 的三次变基；合并列车的记录一条补上经 PR #133 合并（`218b56d`），线 4 的提交数改为 20 个变基而来、2 个其后加上。
- 没有同步 Linear。

### 第二列车留下的未覆盖与细节意见

- cas/0.5/V02/T01 的未覆盖：
  - 定理是结构性的，不陈述结果在数学上正确、除法的遍历终止或存储的系数是规范的，也不陈述检查与 `Monomials.divideCheck`、`Polynomials.mvGcdCheck` 对应，这些精化属于 cas/0.5/V02/T02；
  - `MultiPolynomial::factor` 及其分解路径没有提取，记在 cas/0.5/V02/T02 名下；
  - `monomial_valid` 只对 `MultiPolynomial::monomial` 构造的键陈述键的不变式，不对每个存储的键；
  - `cost` 与 `leading_term` 仍是遗留函数，二进有理辅助函数仍为 `unclosed`。
- 审查与核验留下、合并前没有改的细节意见：
  - 目标说明与形式化验证指南给出的切断 `Context` 四个方法的理由（翻译它们会把观测器与调用帧带进本目标）不准确：本目标生成的 `Context` 已有这两个字段，四个方法都不触及调用帧；翻译它们实际会带进 `charge` 读取取消与时钟的观测器方法等。说明是收据的输入，改动要一次门运行（可信边界两轮的细项）。
  - 多元多项式的功能文档把 `monomial_valid` 与 `exponent_degree_sum` 说成 `monomial-orders` 的比较定理的前提，读起来像已证明的组合；两个目标生成的类型不同，没有定理联系它们，`monomial_valid` 也不给出比较定理所设的长度界（可信边界两轮与交叉核对的细项）。
  - `canonical_eq`、`is_constant_eq` 与 `monic_eq` 的文档注释（其中两处也在义务文字中）陈述了定理没有陈述的值事实；变异的 `fails` 只列出变异推翻其陈述的定理，是实际失败的定理的子集（形式化视角）。
  - 迁移对照看不到计费量为零的计费或时钟轮询时机的改变；除法与 GCD 的节点上限只调低到 40；基准是每个进程一次的计数，以启动与语料解析为主（改写视角）。
- 第一轮可信边界视角指出 `formal impact` 不报告新的切断点：已由 cas/0.5/V00/T07 解决，见上面的送审行。
- 记录的审查留下、本分支合并前没有改的细项：状态页 cas/0.5/V02/T04 一行仍逐轮列出版本 4 的审查与修订和变基之前的 casxi-cas 提交号（规则视角的可选细项；同样的经过在 CAS-FIELD-001 的 [版本 4 的审查](../../../docs/proposals/cas-coefficient-fields.md#版本-4-的审查) 各节中）；CAS-FIELD-001 正文为留在 GitHub 的公式预算之内去掉了单字符参数的花括号，与记号表（casxi-cas `docs/conventions/documentation.md`）的写法不同，现余 91 个单位，线 6 把它缩为记录时恢复记号表的写法，或保持在预算之内。

### 第二列车记录的检查

- 初稿（`1443fe5` 与 `7e6ca1d`）：本仓库的改动（本节、CAS-FIELD-001 的第二列车一节与改正、计划、状态页、CAS 当前状态与工作区）经 `.venv/bin/python scripts/check-docs.py` 检查通过（`7e6ca1d` 上为 439 份 Markdown、4089 个链接、1250 个锚点、141 个阶段任务、6 份 CAS 提案记录，`1443fe5` 上为 4062 个链接与 1230 个锚点）；经 `heavy.sh --short`（2026-11-01T15:40:17Z 取得短任务槽，在与 `7e6ca1d` 只差这一句的树上），`scripts/` 中 `test_cas_records`、`test_cas_tracks` 与 `test_check_math` 的 72 项测试与 `tests/test_check_docs.py` 的 13 项测试通过，`test_cas_stages` 仍是已知的 2 项失败（`test_completion_requires_all_tasks` 与 `test_invalid_status`），在 `main@218b56d` 的副本上同样失败；`git diff --check` 没有报告；这两个提交不改计划、状态页、本记录与 CAS-FIELD-001 的数学单位（与线 4 变基之后的 `60e5745` 相同，为 54、31、100 与 1985；`main@218b56d` 上为 38、29、100 与 1530，差额来自线 4 此前的提交）。
- 按记录的审查修订：事实视角（`T2-records-review-facts-1`）与规则视角（`T2-records-review-rules-1`）都接受，事实视角只有 5 个细项，规则视角有 2 个应修项与 6 个细项。按两个应修项修订：CAS-FIELD-001 中版本 4 新写的、以普通文本或代码格式书写的数学式改为 LaTeX，为留在 GitHub 每份文档 2000 的公式预算之内，同时去掉全文 `\sqrt` 与 `\mathbb` 单字符参数的花括号，渲染不变（见该提案 [第二列车](../../../docs/proposals/cas-coefficient-fields.md#第二列车) 一节的“记录的审查”）；状态页 cas/0.5/V02/T04 一行的验证结果由 NOT RUN 改为 QUALIFIED，列出通过的部分与未覆盖项。所改的句子中的三个细项一并处理：上一条的数学单位写明比较的基线，测试运行写明所在的树，[第二列车的状态改动](#第二列车的状态改动) 中 cas/0.5/V02/T04 一条不再说状态值不变。其余细项本轮没有改，合并之后补填时处理，见下面两条。
- 修订的检查：`.venv/bin/python scripts/check-docs.py` 通过（439 份 Markdown、4092 个链接、1253 个锚点、141 个阶段任务、6 份 CAS 提案记录）；经 `heavy.sh --short`（2026-11-01T16:14:47Z 取得短任务槽，在只差这一句的树上）上述 72 项与 13 项测试通过，`test_cas_stages` 仍是那 2 项失败；`git diff --check` 没有报告；CAS-FIELD-001 由 1985 个单位（1617 个公式）变为 1907 个（1683 个），计划、状态页与本记录仍为 54、31 与 100。
- 第二轮记录审查（对象是 `f38cb28`）：事实视角（`T2-records-review-facts-2`）与规则视角（`T2-records-review-rules-2`）都接受。事实视角有 3 个细项：FLD-R01–R13“逐字不变”在源码一级不再成立；初稿一条的检查计数只属于 `7e6ca1d`；第一轮的 4 个细项仍在（工作区一行的“22 个提交变基”，工作区与本记录开头没有写合并列车的记录经 PR #133 合并，代码形状表一行的归属，以及锁外运行的两项被写在 `heavy.sh` 的作业中）。规则视角有 1 个应修项（CAS-FIELD-001 第二列车一节把本原元与所减的项写成代码格式）与 5 个细项：去掉花括号的写法与记号表不同、计划中两种写法并存；CAS-FIELD-001 的任务划分没有写 `multivariate-division` 与决定 1；没有计划行点名 `Polynomial::factor` 的证明；计划行 cas/0.5/F01/T06 与状态行 cas/0.5/V02/T04 留有被取代的数值与审查的经过；留下的细项只指向库外的报告。两个视角都核对了本分支与当时的 `main@47117b8` 可以无冲突合并，合并的树上 `check-docs.py` 通过。
- 合并之后补填（2026-11-01）：本分支以备份分支 `docs/field-spec-v4-f38cb28` 保留原来的 12 个提交，变基到 `main@0eebf67`（冲突与提交号的对应见 CAS-FIELD-001 的 [第二列车](../../../docs/proposals/cas-coefficient-fields.md#第二列车)），再加一个补填的提交：七种占位按合并的结果补填，各处写明线 3 与线 4 已随第二列车合并；上述应修项与事实视角的细项都按其意见改正；规则视角的细项中，计划中线 4 写的公式恢复记号表的写法，CAS-FIELD-001 的任务划分补上 `multivariate-division` 与决定 1，计划行 cas/0.5/V02/T05 点名 `Polynomial::factor`，计划行 cas/0.5/F01/T06 只留绑定的判据，留下没有改的细项列在 [第二列车留下的未覆盖与细节意见](#第二列车留下的未覆盖与细节意见)；状态页“下一步”第 1 项记下负责人 2026-11-01 的决定 20（见 [2026-11-01 的决定](#2026-11-01-的决定)）。
- 补填的检查：`.venv/bin/python scripts/check-docs.py`（含 CAS 提案记录的检查）通过（439 份 Markdown、4115 个链接、1275 个锚点、141 个阶段任务、6 份 CAS 提案记录）；经 `heavy.sh --short`（2026-11-02T00:49:45Z 取得短任务槽，在只差这一句的树上）上述 72 项与 13 项测试通过，`test_cas_stages` 仍是那 2 项失败，在 `main@0eebf67` 的副本上同样失败；`git diff --check` 没有报告；CAS-FIELD-001 由 1907 个单位（1683 个公式）变为 1909 个（1685 个），计划由 54 变为 64，状态页与本记录仍为 31 与 100，`check_math` 没有报告错误。
- 补填之后的记录审查（对象是 `d17a963`，`T2-records-review-final-1`）接受，有 1 个应修项与 2 个细项。应修项：本记录的 [第二列车的合并](#第二列车的合并) 与工作区一行仍说门运行目录完整保留、只删了 `artifacts/formal/cargo-target`，而补填的提交之前，检查加速会话克隆核对之后，`backend`、`stage` 与 `mutants` 已经删去；两处按目录的现状与该会话的交接改写，补上克隆、核对与清理。细项：下一条所列的变基之前的提交号漏了 `60e5745`，已补上；casxi-cas PR #68 的说明写离开遗留清单的有 29 个键，按 Git 为 28 个，本记录写的 28 个不变。
- 该轮修订的检查：`.venv/bin/python scripts/check-docs.py`（含 CAS 提案记录的检查）通过（439 份 Markdown、4116 个链接、1276 个锚点、141 个阶段任务、6 份 CAS 提案记录）；经 `heavy.sh --short`（2026-11-02T01:14:44Z 取得槽位，在只差这一句的树上）上述 72 项与 13 项测试通过，`test_cas_stages` 仍是那 2 项失败，在 `main@0eebf67` 的副本上同样失败；`git diff --check` 没有报告；改动的句子不含数学式，各文件的数学单位不变。
- casxi-cas 只读，没有改动；临时文件与脚本在 `artifacts/casxi-cas/scratch/T2-records/`、`T2-records-2/`、`T2-records-final/` 与 `T2-records-final-2/`。本节所引的本仓库提交号（`1443fe5`、`7e6ca1d`、`60e5745` 与 `f38cb28`）都是变基到 `main@0eebf67` 之前的，对应见 CAS-FIELD-001 的 [第二列车](../../../docs/proposals/cas-coefficient-fields.md#第二列车)。

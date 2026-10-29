# 2026-10-27 CAS 第七批：代为更正重写组件的状态行与提案记录、负责人的决定、遗留函数登记与 xtask 修正（cas/0.5/V05/T01、CAS-REWRITE-001、cas/0.5/V00/T03、cas/0.5/V00/T05、cas/0.5/V02/T01、cas/0.5/V02/T02、cas/0.5/V02/T04、cas/0.5/V03/T02、cas/0.5/V04/T01、cas/0.5/V04/T02）

本记录是第七批的执行记录。第一节写于本仓库的分支 `docs/cas-wave-seven`（自 `main@25849b4`，其后合入 `main@ebeddaf`），在工作树 `worktrees/casxi-build/cas-foundation-groundwork` 中，经本仓库 PR #99 合并（`cc3f03f`）。其后各节写于分支 `docs/cas-wave-seven-results`（自 `main@788e53f`，写作前变基到 `main@c26d5f8`，按审查意见修订时先后变基到 `main@8781166` 与 `main@130ffd3`），在工作树 `worktrees/casxi-build/cas-wave-seven-results` 中。casxi-cas 的代码、证明与文档按其约定用英文，不含计划编号。

## 代为更正重写组件的状态行与提案记录

日期为 2026-10-27（America/Los_Angeles）。[第六批记录的协调事项](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#协调事项) 把两项留给重写组件（F04–F06）的负责会话：cas/0.5/V05/T01 状态行中随匹配器的适配过时的计数，以及 [CAS-REWRITE-001](../../../docs/proposals/cas-rewrite-engine.md) 中仍以 cas/0.5/F02/T03 为 S10（模式中 `rootn` 的次数只能是字面量）解除条件的三处。这两项由 F01–F03 的会话代为更正，本节记下授权、依据与改动的范围。casxi-cas 只读，没有改动。

### 授权与联系

- 授权：负责人 2026-10-26 在 casxi-cas PR #60 合并之后，把第六批记录中其余的未决事项交由 F01–F03 的会话处理：`src/numerical.rs#round_rational` 可以移入 `proves`，范围外的过时遗留键由该会话处理；留给重写组件负责会话的上面两项也在其中，条件是“先联系其负责人，联系不上再决定”。这一授权是在会话中给出的，此前没有写入本仓库。它扩大了第六批记录 [负责人的决定](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#负责人的决定) 所载、同日修改 `verification/legacy.json` 列出项的授权，后者不含这些事项。本节只处理上面两项；`round_rational`、过时遗留键与 `formal impact` 的假删除行另行处理，本节写作时尚未完成；S10 已由负责人 2026-10-27 决定解除收窄，见 [依据](#依据)。
- 联系：第六批记录写明，`bac5410` 合并之后 F04–F06 的会话已不在本机的会话列表中，没能通知。2026-10-27 再次核对，本机的会话列表中仍没有它；它在本仓库的最后一个分支 `docs/cas-f04-f06-cleanup`（`1fbd2dd`）已在 `main` 中，两个仓库都没有开着的 PR，它的工作树已于 2026-10-26 移除（见 [工作区](../../WORKSPACE.md)）。因此按授权代为更正。

### 依据

casxi-cas 的事实都用 `git show bac5410:<路径>` 读取。`bac5410` 是 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 的合并提交，父提交为 `ebb18df` 与 `284edf4`，树（`f425610`）与 `284edf4` 相同，所以合并分支顶端 `284edf4` 的完整检查覆盖它。

- `verification/targets.json` 的目标 `rewrite-matcher`：`matcher-steps` 76 个定理、`matcher-charges` 4 个，共 80 个；8 个变异，前五个点名的定理都属 `matcher-steps`。与 `ebb18df` 相比：删去 `same_head_root`，新增 `match_goal_root`、`match_goal_root_degree`、`match_goal_root_head` 与 `match_goal_root_other`；新增变异 `call-arguments-not-walked`；`unclosed` 去掉 `src/symbolic/functions.rs#Function::id`（15 项减为 14 项）；`proves`（21 项）、无约束项（38 项）、`opaque`、`start_from` 与模型不变。
- `verification/models.json` 的模型 `arc`：`used_by` 中 `rewrite-matcher` 的定理由 72 个增为 76 个，不在其中的登记定理是 `same_head_iff`、`same_rational_eq`、`same_symbol_eq` 与 `agreement_eq`；唯一的公理仍是 `Casxi.Models.Arc.ptrEq_sound`。`used_by` 按常量可达登记，其中 4 个定理只到达结构本身，口径的说明仍是第六批的协调事项；按常量可达的重新计算在 `artifacts/casxi-cas/handoff/2026-10-24-wave6/C-finish-evidence/arc-used-by-114432Z.json`。
- 门运行 `20261027T021235Z` 的收据：`REQUIRED_TARGETS_VERIFIED`，`complete` 为 true，`failures` 为空，资格回归 108 例、0 例失败，为 QUALIFIED；`rewrite-matcher` 的两个义务为 76 个与 4 个定理，80 个定理通过公理审计，与登记的集合相同，8 个变异都是 `REJECTED`；收据中没有 `ptrEq_sound`。同一次检查的摘要 `validation/20261027T015743Z/summary.json`：结果为 pass，HEAD 为 `284edf4`，`dirty` 为 false。两份文件在第六批的工作树清理时归档于 `projects/calculator/archives/disk-cleanup/20261027T060200Z/evidence/casxi-cas/foundation-six-rebase/artifacts/`（相对 Repository 根），SHA-256 分别以 `db6f639c` 与 `bbc4498e` 开头，与归档的 `manifest.json` 一致。
- S10：casxi-cas `c63199a`（随 PR #60 合并）从重写组件的需求、证明路径与契约中删去“直到调用节点把次数作为参数”这一条件与契约中相应的偏差行，改写规格设计决定的理由，并改写 `Casxi.Spec.Rewriting` 的三处文档注释，定义与陈述不变。用户决定 3 只在多参数调用节点之前接受这一收窄，见 [2026-10-19 的记录](2026-10-19-rewriting-collections-binary64-contracts.md)。负责人 2026-10-27 在续作重写组件的会话中决定解除这一收窄（规格本已接纳次数通配）；这一决定的记录与实现属于重写组件这条线，不在本记录。
- 根模式的次数存两份：`bac5410` 的重写组件 `proof.md` 写明，根节点为构造检查 2 保留的次数等于搜索所比较的 `numbers` 中的整数，这一点没有证明；第六批记录中匹配器的“未覆盖”也列出这一项。

调查、作者与两路审查的报告在 `artifacts/casxi-cas/handoff/2026-10-27-wave7/`（`U-f04.json`、`F4-write-*.json` 与 `F4-review-*.json`），核对脚本在 `artifacts/casxi-cas/scratch/f4-write-1/`、`f4-write-2/` 与 `f4-write-3/`，都在本机项目组目录下，不入库。

### 改动

- [0.5 阶段状态](../../projects/cas-0.5.md)：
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

### 2026-10-28 的决定

2026-10-28 约 19:45（America/Los_Angeles），负责人回答了线 3 与线 4 的四个问题。这些决定由线 3 与线 4 落实；本记录写作时两条线都没有合并，[0.5 阶段计划](../../../plans/cas-0.5.md) 的任务行没有因此改动：cas/0.5/V02/T01 与 cas/0.5/V02/T02 的计划行（决定 1 的切断点，以及改记到 V02/T02 的分解路径提取）随线 3 的合并一并修改，cas/0.5/F01/T06–T08 计划行的验收条款（决定 4）随线 4 修改。在此之前，分解路径的提取这项责任记在 [0.5 阶段状态](../../projects/cas-0.5.md) 中 cas/0.5/V02/T02 一行的未覆盖中。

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
   - 改变的：`903b127` 的文字保留；本仓库 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 的“遗留清单的变化”一条改为同一规则，引用这一答复与本记录（见 [文字的规则](#文字的规则)）。
3. 扩大 `cargo xtask formal impact` 的报告范围：新的本地切断点、删除或改名的变异、删除或改写的义务、提取根的改动与受信公理理由的改动也报 `REVIEW_REQUIRED`。所选选项的原文是：本线另开一个小任务，只改 `xtask` 的 legacy/impact 部分并补测试，不碰检查加速会话负责的文件。本会话把后者理解为不改 qualify、extract、check、process、lean、run 与 toolchain，这是本会话的理解，不是负责人点名的清单。
   - 改变的：这项工作是线 5（见 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围)），尚未合并；合并之前 `formal impact` 的报告范围不变，这些改动仍逐条审查。
4. 确认 `used_by` 按常量可达登记。
   - 改变的：`903b127` 的文字与 `models.json` 的数据所用的口径不再待确认；仍没有命令按这条规则核对数据（见 [审查留下的细节意见](#审查留下的细节意见)）。

## 遗留函数与 xtask（合并 PR #63）

线 L 处理负责人交给 F01–F03 的会话的遗留清单与 `xtask` 事项（授权见 [授权与联系](#授权与联系)）：第六批记录 [待决定事项](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#待决定事项) 中的 `round_rational`、范围外的过时遗留键与 `formal impact` 的假删除行，以及同一记录中其余的未决事项：

- [协调事项](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#协调事项) 中 A 线新近有定理陈述的遗留函数、`models.json` 中 `used_by` 的口径，以及变异 `named-skips-last-byte` 的 `fails` 仍待收紧；
- [遗留函数改列为已证明](2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#遗留函数改列为已证明) 一节的未覆盖项：`finite_storage_tests.rs` 被当作生产代码，遗留清单的说明没有提到删除过时的键；
- 同一节没有移出的 `compare`、`Monomial::cmp` 与 `partial_cmp`：它们属于 2026-10-26 的原授权；第六批时没有以 `compare` 为对象的定理，`Monomial::cmp` 与 `partial_cmp` 的登记定理不覆盖它们的每个分支，本线补上定理。

| 仓库 | 工作树与分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | `worktrees/casxi-cas/wave7`，`verify/legacy-tools`：在 `main@bac5410` 上开发，先后变基到 `main@d8839e0` 与 `main@b40ca97`，顶端 `245d8b0`；变基前的顶端保留为本地分支 `verify/legacy-tools-bac5410`（`9ff5109`）与 `verify/legacy-tools-d8839e0`（`5846e6b`） | 8 个，见下表 | [PR #63](https://github.com/erthoaers/casxi-cas/pull/63)，2026-10-29T12:12:41Z 合并，合并提交 `ab003f6`（父提交 `b40ca97` 与 `245d8b0`，树 `29894dd` 与 `245d8b0` 的树相同） |
| 本仓库 | `worktrees/casxi-build/cas-wave-seven-results`，`docs/cas-wave-seven-results` | 本记录的以下各节、[0.5 阶段状态](../../projects/cas-0.5.md)、[CAS 当前状态](../../projects/cas.md)、[工作区](../../WORKSPACE.md) 与 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 中的一条 | 待经本仓库 PR 合并（写作时没有推送，也没有开 PR）；合并之后补填 PR 编号与合并提交 |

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
  - 本仓库 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 的“遗留清单的变化”一条（第 132 行）原写“遗留清单只因实际证明而缩小，移出清单的函数须有取得收据的目标覆盖”，与改写后的文字不一致，第六批的 2 个与本线的 11 个过时键也不是因证明而离开清单的。按这一答复，本次把这一条改为：条目只在两种情形下离开清单，即登记的目标证明了该函数（移出的函数须有取得收据的目标覆盖），或者经审查、该函数已不是生产函数（`cargo xtask formal check` 把它报为不再存在的遗留函数）；仍是生产函数而没有目标证明的函数不能离开清单；新增的未证明生产代码不能进入已验证范围的一句不变。这一条引用负责人 2026-10-29 的答复与本记录。契约的其余部分不变。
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

[0.5 阶段状态](../../projects/cas-0.5.md) 中随 PR #63 与负责人 2026-10-29 的答复改动的行如下。状态值都不变：没有任务因 PR #63 满足全部交付条件（见 [精确的工作量计数](#精确的工作量计数)），已结案的任务只追加证据。

- cas/0.5/V00/T03（COMPLETE / QUALIFIED）：追加 `formal impact` 基线一侧的修正及其仍有的限制，含基线的登记表或遗留清单不能解析时跳过相应的比较（第七批之前已是如此）；它不报告的改动，写明负责人 2026-10-29 决定扩大、由线 5 实现、尚未合并。
- cas/0.5/V00/T05（COMPLETE / PASS）：“清单只因证明而缩小”改为只指交付时；追加 11 个过时键的删除与遗留清单规则的文字，写明 6 个存储测试的键与规则的文字超出负责人原先明确列出的项、负责人 2026-10-29 已确认，本仓库契约中的这一条随之改为同一规则（见 [2026-10-29 的答复](#2026-10-29-的答复) 第 1、2 项）。
- cas/0.5/V02/T01（IN PROGRESS / QUALIFIED）：39 个函数移入 `proves`，注明负责人 2026-10-29 的确认；负责人 2026-10-28 的决定 1。
- cas/0.5/V02/T02（IN PROGRESS / QUALIFIED）：三个新定理与变异 `partial-cmp-swapped`，它们与 `cmp_eq` 覆盖每一对单项式只靠义务文字中的分情形；`Monomial::cmp`、`partial_cmp`、`trim` 与 `zeros` 移入 `proves`（`trim` 与 `zeros` 注明负责人 2026-10-29 的确认）；未覆盖加上负责人 2026-10-28 的决定 1 改记到本任务的分解路径提取，以及三者穷尽每一对单项式没有 Lean 定理。
- cas/0.5/V03/T02（IN PROGRESS / QUALIFIED）：`named-skips-last-byte` 的 `fails` 收紧，写在已证明的部分。
- cas/0.5/V04/T01（COMPLETE / QUALIFIED）：未覆盖中的遗留函数标明是结案时的，追加 `round_rational` 与 `compare` 移入 `proves`。
- cas/0.5/V04/T02（IN PROGRESS / QUALIFIED）：`compare_eq` 与三个变异；`round_rational` 与 `compare` 移入 `proves`。
- 里程碑 cas/0.5/V04 的说明补上第七批；页首的概述与“下一步”第 1、5 项随之更新：页首概述补上负责人 2026-10-29 的答复与线 5；第 1 项写明检查加速第二批已经 PR #64 合并、线 1 与线 2 已变基到 `main@095ceee`，并加上线 5；第 5 项写明 `used_by` 的口径、47 个改动与遗留清单规则的文字经负责人 2026-10-29 确认、本仓库契约的这一条随之修改，`formal impact` 的报告范围见第 1 项的线 5，并指向 [2026-10-29 的答复](#2026-10-29-的答复)。“下一步”第 8 项（完整检查加速）由检查加速会话随其执行记录更新（本仓库 PR #116，`130ffd3`），本次没有改。cas/0.5/V02/T04（线 4）已有提交，但还没有合并的结果，状态行由线 4 的记录增加，本次没有加。
- 页首概述、V02/T01 与 V02/T02 两行注明 47 个改动经负责人 2026-10-29 确认；[CAS 当前状态](../../projects/cas.md) 中 0.5 阶段一格补上第七批的 45 个函数；[工作区](../../WORKSPACE.md) 加一行第七批的工作树，其中线 1、线 2 与线 5 的基线写作 `main@095ceee`，线 3、线 4 写作 `245d8b0`，并注明实时核对 Git。
- 本仓库 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 的“遗留清单的变化”一条按负责人 2026-10-29 的答复修改，见 [文字的规则](#文字的规则)。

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
  - [CAS 当前状态](../../projects/cas.md) 中 0.5 阶段一格 cas/0.5/F04–F06 部分的“7530638 尚未推送或合并”已经过时：`7530638` 随 PR #62 合并（`b40ca97` 包含它）。这句属于 F04–F06 的范围，留给它的记录更正。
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

### 线 5：`formal impact` 的报告范围

按负责人 2026-10-29 的答复第 3 项（见 [2026-10-29 的答复](#2026-10-29-的答复)），F01–F03 的会话另开线 5，让 `formal impact` 把新的本地切断点、删除或改名的变异、删除或改写的义务、提取根的改动与受信公理理由的改动也报为 `REVIEW_REQUIRED`。它属于 cas/0.5/V00/T03 的 `formal impact`（与 `f47dbe4` 相同）。线 5 没有合并，也没有合并的证据，本记录不记它的结果。下表是 2026-10-29T19:00Z 读取的快照，之后以实时 Git 为准。

| 线 | 任务 | 工作树与分支 | 提交（19:00Z 的快照） |
| --- | --- | --- | --- |
| 5 | cas/0.5/V00/T03：`formal impact` 的报告范围 | `worktrees/casxi-cas/impact-scope`，`feat/impact-scope`，自 `main@095ceee` | 1 个，顶端 `f3c1fc5`，没有推送 |

- 范围：`f3c1fc5` 只改 `xtask/src/formal/legacy.rs`、`xtask/src/formal/legacy/impact_tests.rs` 与 `docs/formal-verification.md` 的 impact 一段，不改检查加速会话负责的文件。线 1 至 3 的分支也改 `docs/formal-verification.md`，但不改 impact 一段。与检查加速会话的协调见 [协调](#协调)。
- 合并之前，`formal impact` 的报告范围不变，这些改动仍逐条审查（见 [其他未覆盖](#其他未覆盖)）。

### 待负责人确认或回答

第 1–4 项负责人已于 2026-10-29 答复，答复见 [2026-10-29 的答复](#2026-10-29-的答复)，编号相同；第 5 项仍未答复。下面保留各项的问题，后附答复。

1. PR #63 已合并的 47 个 `legacy.json` 改动：`univariate-arithmetic` 的 41 个键（39 个 A 线函数与 `trim`、`zeros`）移入 `proves`，以及 6 个存储测试的键的删除。它们超出负责人明确列出的项，合并时本机的记录中没有负责人的批准（见 [移入 proves 的 45 个函数](#移入-proves-的-45-个函数) 中“所依据的授权”）。要负责人确认；不确认时撤回。
   - 已答复：负责人 2026-10-29 确认，不撤回。
2. 遗留清单规则的文字：`903b127` 改写了 `verification/legacy.json` 的 `description`、`docs/formal-verification.md` 中的规则、`xtask/src/formal/legacy.rs` 的注释与 `legacy write` 的文字，写明条目也可以经审查、在函数已不是生产函数时离开清单（见 [文字的规则](#文字的规则)）。这是规则的陈述：`U-xtask` 的 U10 写明由负责人决定，`legacy.json` 的 `description` 只在负责人明确授权时才改；`U-legacy` 的第 2 个待问负责人的问题问的也是这一条；`U-xtask` 把这一条、5 个范围外的过时键与 6 个存储测试的键（U11）列为同一个待负责人决定的问题。负责人 2026-10-26 允许本会话处理 5 个范围外的过时键（[授权与联系](#授权与联系)），删去它们与改写后的规则一致，但授权没有写明改写规则的文字；合并时本机的记录中没有负责人对 U10 或 `U-legacy` 第 2 问的回答。要负责人确认；不同意时撤回这些文字，检查的行为不受影响。
   - 本仓库的 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 第 132 行（“遗留清单的变化”一条）原写“遗留清单只因实际证明而缩小，移出清单的函数须有取得收据的目标覆盖”，与改写后的文字不一致；第六批的 2 个与本线的 11 个过时键也不是因证明而离开清单的。负责人确认之后以带日期与依据的决定修改契约的这一条，不确认时撤回 casxi-cas 的文字。
   - 已答复：负责人 2026-10-29 确认这条规则，casxi-cas 的文字保留；契约的这一条已按答复改为同一规则（见 [文字的规则](#文字的规则)）。
3. `formal impact` 的报告范围（`U-xtask` 的 U8）：是否要它也把新的本地切断点、删去或改名的变异、删去或改写的义务、改动的提取根与受信公理理由送审。现在这些改动逐条人工审查（见 [`formal impact` 的基线一侧](#formal-impact-的基线一侧)）。
   - 已答复：负责人 2026-10-29 决定让它报告这些改动，由线 5 实现，尚未合并（见 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围)）。
4. `used_by` 的口径（`U-xtask` 的 U2）：调研建议在改写文字之前请负责人确认 `used_by` 按常量可达登记；`903b127` 已按这一口径改写文字（见 [文字的规则](#文字的规则)），合并时本机没有负责人回答的记录。
   - 已答复：负责人 2026-10-29 确认按常量可达登记。
5. 线 4 的第 5 至 8 项默认（见 [2026-10-28 的决定](#2026-10-28-的决定)）。尚未答复。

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
- `formal impact` 不计数新的本地切断点，不报告义务、变异、提取根与受信理由的改动（见上）。负责人 2026-10-29 决定扩大它的报告范围，线 5 尚未合并（见 [线 5：`formal impact` 的报告范围](#线-5formal-impact-的报告范围)）。

## 本次补写的检查

本仓库的改动（本记录的以上各节、[0.5 阶段状态](../../projects/cas-0.5.md)、[CAS 当前状态](../../projects/cas.md)、[工作区](../../WORKSPACE.md) 与 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 中的一条）经 `.venv/bin/python scripts/check-docs.py` 检查通过（按三轮两路审查与合并复核的意见修订、补写负责人 2026-10-29 的答复并以 `main@130ffd3` 为基础之后：420 份 Markdown、3408 个链接、1000 个锚点、6 份 CAS 提案记录）；`check_cas_records`、`check_cas_stages`、`check_cas_tracks` 与 `check_math` 都以 0 退出；`scripts/` 中 `test_cas_records`、`test_cas_tracks` 与 `test_check_math` 的 72 项测试通过；`git diff --check` 没有报告。另跑的 `test_cas_stages` 有 2 项失败（`test_completion_requires_all_tasks` 与 `test_invalid_status`），在 `main@130ffd3` 的副本上同样失败（测试要替换的状态行文本已不在状态页中），与本次改动无关，没有改。casxi-cas 只读，没有改动；事实核对的脚本与日志在 `artifacts/casxi-cas/scratch/R7L-write-1/` 至 `R7L-write-5/`，三轮两路审查与合并复核的报告是 `artifacts/casxi-cas/handoff/2026-10-27-wave7/` 中的 `R7L-review-0-{1,2,3}.json`、`R7L-review-1-{1,2,3}.json` 与 `R7L-recheck.json`。

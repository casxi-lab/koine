# 2026-10-27 CAS 第七批：代为更正重写组件的状态行与提案记录（cas/0.5/V05/T01、CAS-REWRITE-001）

本记录是第七批的执行记录。本仓库的分支为 `docs/cas-wave-seven`（自 `main@25849b4`，其后合入 `main@ebeddaf`），在工作树 `worktrees/casxi-build/cas-foundation-groundwork` 中。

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

---
kind: maintenance
date: 2026-12-10
findings: [DD-297, DD-298]
resolves: [OD-D429]
---

# 2026-12-10：新立项项目在 atlas 的标签取项目键（OD-D429）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D429（见[负责人的决定](#负责人的决定)）：koine#1117（krino 配色，[维护记录](2026-12-10-krino-colour.md)）合并后另开维护 PR，照 OD-D327 派，写作 1 + 复核 1，改正后加核对 1；不对应任何任务行，不占活动位，不计入任何任务的预算，检查与审查都过之后由协调会话合并；不写 ADR。先例是 [OD-D321、OD-D329 的维护记录](2026-12-08-reviews-and-deleted-paths.md)。
- 执行：作者代理 1 名，分支 `koine/maint-krino-label`，基点 koine@`b0a5c84d`（含 koine#1117 的合并 koine@`0cacad75` 与 koine#1116 的合并），先用 Skill 工具调用 `koine-line` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-krino-label/`（不入库，下称工件目录）。

## 问题

- atlas 站点上 krino 的标签是 `casξ · krino`，在建的五个是裸的项目键。五个的标签写死在 `STYLES` 中（koine@b0a5c84d:atlas/shared/config.ts:35、`:38`、`:41`、`:44`、`:47`）；立项后没有自己样式的项目（`addedOf`，`:112`）由 `projectStyles` 取 `label: f?.displayName || id`（`:130`）。
- `displayName` 由抽取器从进度总览项目表的 Project 列读出（koine@b0a5c84d:atlas/extractor/sources/plans-projects.ts:275），有交付计划的再以计划第 3 行的“显示名 `casξ · <项目>`”覆盖（`:60`–`:63`、`:343`），都带前缀。krino 于 2026-12-08 立项（[ADR-0087](../../../docs/decisions/0087-krino-project.md)），是第一个走这条分支的项目。
- 这条规则由 `koine/0.3/A02/T02` 批 2 的 koine@`59fa75a3`（koine#1096，合并 koine@`35ad0a82`，[关闭记录](../koine/2026-12-09-a02-t02-close.md)）写定。`atlas/README.md` 的 Project styles 一条写明标签取 `displayName`（koine@b0a5c84d:atlas/README.md:640），测试也钉住了它：koine@b0a5c84d:atlas/tests/site/project-styles.test.ts:95、`:112`、`:114`、`:115`、`:139`、`:154`、`:212`，koine@b0a5c84d:atlas/tests/plans/kzeta.test.ts:190、`:252`，以及 Playwright 用例 koine@b0a5c84d:atlas/e2e/overview.spec.ts:141。
- koine#1116（`koine/0.3/C00/T00` 批 2）合并之后，kamp、kyklo、kyma 与冻结的 System、CAS 的 `displayName` 也取自进度总览（`casξ · kamp`、`casxi · System` 等）。它们的样式写在 `STYLES` 中，标签照旧；kamp、kyklo 立项后走 `projectStyles` 的新增分支，标签同样取项目键；冻结或归档的前身再立项仍用 `STYLES` 中的灰色样式与标签。

## 负责人的决定

- **OD-D429**：负责人在对话中问 krino 的项目名为什么带 `casξ · ` 前缀、其他都没有，项目会话“Koine 0.3 [3feee0]”查明上面的原因之后，以问题工具问一题：“atlas 站点上 krino 显示为‘casξ · krino’，是因为新立项项目的标签取了总览 Project 列的全名。怎样处理？”选项：(1)“另开维护 PR 修”（推荐）：等 koine#1117 合并后另开一个维护 PR，新立项项目的标签改取项目键，与前五个一致，加测试；照 OD-D327 写作 1 + 复核 1 + 核对 1；koine#1117 不动，配色照常合并。(2)“并进 koine#1117”：在 krino 配色的 PR 里一并改，koine#1117 要重新复核与核对，配色的合并推迟。(3)“只登记，暂不修”：登一条低级发现，交给以后改 atlas 的任务；站点上 krino 暂时继续带前缀，kamp、kyklo 立项后也会这样。回答选 (1)；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d429.json`，SHA-256 `f6e945b7b2d001ae741dffa5ffd9604da2d587e7904f3b93cbc361bad3f90ccb`，`answered_before` 2026-12-10T19:47:21Z；负责人的问题与查明的原因写在它的 `context` 中，没有另写题面导言。
- 它改的是 koine@`59fa75a3` 定的标签规则，只改标签的来源。OD-D358、OD-D359 定的 lane 与分类色槽、OD-D413 定的 krino 的 logo 色都不改；角色仍取实体的 `role`，仓库仍取实体的 `repo`。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/shared/config.ts` 的 `projectStyles` | 新增分支的标签取项目键 `id`，不再取实体的 `displayName`；lane、颜色（含 `LOGO_COLORS`）、墨色、角色与仓库照旧 |
| 同文件 `ProjectFacts` | 删去 `displayName`：标签取键之后站点不再读它（`src/data/atlas.ts` 照旧传入整个项目实体） |
| 同文件的头注与 `projectStyles` 的文档注释 | 照实改写：实体只给角色、仓库与状态；标签取键，同 `STYLES` 中的五个（OD-D429） |
| `atlas/src/data/atlas.ts` 中 `buildAtlas` 的注释 | 同上，只改注释 |
| `atlas/README.md` 的 Project styles 一条 | 照实改写：标签取项目键，与 `STYLES` 中五个的一致（OD-D429），不取实体的 `displayName` |
| `atlas/tests/site/project-styles.test.ts` | 钉住 `casξ · <项目>` 作标签的七处期望改为项目键，夹具的实体仍带 `casξ · <项目>` 的 `displayName`；加两例：krino 的实体为 `casξ · krino` 时标签是 `krino`，各立项项目的标签都是键，时间线的组名同；虚构项目 kzeta 的 `displayName` 取三种写法、以及经 `buildAtlas` 配置时，标签都是 `kzeta` |
| `atlas/tests/plans/kzeta.test.ts` | 两处期望改为 `kzeta`；加一条断言：抽取器给 kzeta 实体的 `displayName` 仍是 `casξ · kzeta` |
| `atlas/e2e/overview.spec.ts` | 总览“项目”一节的说明中，补立项的只建仓项目以键出现（`、<键> 的当前版本`），不再取 `displayName` |
| 不改的 | `STYLES`、`addedOf`、`NEW_SLOTS`、`LOGO_COLORS`、`NEW_LANE`；项目页标题、版本页的项目链接、搜索文字与实体的 `title` 仍是 `displayName`，不在本 PR |

## 检查

在 koine@`3ca02702` 上运行（Playwright 一行另见该行），重任务经 `heavy.sh`，日志在工件目录 `3ca02702/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck`、`native:build` | 通过 |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录与所改各页没有诊断；OD-D429 的决定者为本记录，不挂任务 |
| vitest 全跑（`LEDGER_NATIVE_REQUIRED=1`，短 TMPDIR） | 2667 个通过、3 个跳过、1 个失败：`tests/ledger/read-export-gate.test.ts` 的一例中，子进程 `git hash-object -w --stdin` 挂起 25 分钟、不耗 CPU，作者结束该子进程后此例报失败；单独重跑该文件 2 个都通过。本 PR 不改 `atlas/ledger/` 与 `atlas/tests/ledger/`；这一挂起登为 DD-297（见[发现](#发现)） |
| 所改的两个测试文件 | 26 个通过（提交之前）；把 `config.ts` 换回基点的标签取法时，`project-styles.test.ts` 有 7 个失败，新加的两例在内，`kzeta.test.ts` 另有 2 个失败（复核 1 补出），共 9 个 |
| `ci-extract`：克隆中以 main 的 koine@`b0a5c84d` 为第一父合本分支（模拟合并 `da379757`） | 通过，warning 5 条与登记表相符 |
| Playwright：`e2e/overview.spec.ts` 中立项一个只建仓项目的一例 | 通过：代码是 koine@`3ca02702` 的，数据包取自提交 1 修订之前的版本（与它只差 OD-D429 一行的文字，站点的项目数据相同）；总览“项目”一节的说明为“krepi、kosmo、kalyx、kyto、koine、krino 的当前版本”，总览与时间线都没有 `casξ · krino`（截图在工件目录 `screens/`，只供复核）。复核 1 在 koine@`2e8c56be` 上以自建的数据包重跑，通过；`config.ts` 换回基点的取法时失败。该用例不在作业 `check` 中，登为 DD-298 |

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`2e8c56be`，结论“改后可合并”：中 2（并行全跑时 ledger 测试的 `git` 子进程挂起、`atlas/e2e/` 不在作业 `check` 中，照 TS-08 都不属低级，登为中），低 5；独立重做 `--worktree` 数据包、定向 vitest、换回基点取法的反证（两个测试文件 9 例失败、Playwright 用例失败）、本地构建站点的检查与模拟合并 `3d84b2b8`（第一父 main koine@`3fa244d3`）上的 `ci-extract`，都与本记录相符，无须负责人定。报告在工件目录 `reviewer/report.md`，SHA-256 `03769bae993c96d410ee50ede1e4007f56ee8352a8b0dc62d767ed546b3f7a1f`。处置：中 2 登为 DD-297、DD-298（见[发现](#发现)）；低 1–5 照改：低 1 把 README 的 Project styles 一条重新折行，低 2 照现状重写 PR 正文的冲突一节，低 3、低 4 补正本记录的[检查](#检查)一节，低 5 把 `buildAtlas` 的注释改为实体给状态、角色与仓库（只改注释）。核对 1 名（未参与编写、复核与改正，以工作流派出）看 koine@`b41b03d3`，结论“通过”：复核 1 的中 2 已登为 DD-297、DD-298，低 1–5 都照改，DD-297 所写该例 300 s 的时限属实；两次合并 main 只照编号排两张表的行，两边内容不缺不多；独立重做的 `--worktree` 数据包、定向 vitest，以及模拟合并 `013b9b6e`（第一父 main koine@`a2fbb575`）上的 `ci-extract` 都与本记录相符，无须负责人定。报告在工件目录 `verifier/report.md`，SHA-256 `072d59dfb6a229c2d20766a1b5d3a59075b18966505b4e6d9c6d7475470afc71`；它的一条低级意见只关 PR 正文，照改。

## 发现

- DD-297（中）：并行全跑 vitest 时，ledger 测试的 `git` 子进程可能挂起、整个运行停住。本 PR 的一轮中，`tests/ledger/read-export-gate.test.ts` 经 `ReadRepo.exportAt`（`koine@2e8c56be:atlas/tests/ledger/fixture-read.ts:147`）→ `commitBranch` → `run` 调用的 `git hash-object -w --stdin` 停了 25 分钟、不耗 CPU（见[检查](#检查)）。`run` 以 `execFileSync` 调 git、不带 `timeout`（`koine@2e8c56be:atlas/tests/lib/ledger-branch.ts:46`–`:47`、`:58`），`atlas/tests/ledger/review.test.ts` 的 `gitIn` 同样（`koine@2e8c56be:atlas/tests/ledger/review.test.ts:50`、`:123`）；同步的子进程阻塞 worker 的事件循环，该例 300 s 的时限（`koine@2e8c56be:atlas/tests/ledger/read-export-gate.test.ts:19`）因此不触发，只能人手结束子进程。同源的第一次是 `koine/0.3/A04/T01` 关闭记录的（低）一行（`tests/ledger/shadow.test.ts`，`koine@2e8c56be:progress/history/koine/2026-12-09-a04-t01-close.md:59`）。这是测试的缺陷，不是 TS-08 低级所指的文档漂移（`koine@2e8c56be:docs/governance/task-scoping.md:40`），所以为中。建议归属：给 `atlas/tests/lib/ledger-branch.ts` 的 `run`（以及 `atlas/tests/ledger/review.test.ts` 中的 `gitIn`）加 `timeout`，让卡住的子进程在 vitest 的时限之内报错；承接待项目会话定（维护 PR，或下一个改 `atlas/tests/ledger/` 的任务）；不是抽取器缺陷，不归预留行。本 PR 不改测试代码。
- DD-298（中）：`atlas/docs/design.md` 把 `npm run e2e`（Playwright）列为质量门（`koine@2e8c56be:atlas/docs/design.md:170`），作业 `check` 的各步不跑它（`koine@2e8c56be:.github/workflows/check.yml:81`–`:176`），CONTRIBUTING 的提交前检查也不列它（`koine@2e8c56be:CONTRIBUTING.md:127`）；typecheck 只覆盖 `atlas/e2e/` 的类型、覆盖不到行为，本 PR 改的用例（`koine@2e8c56be:atlas/e2e/overview.spec.ts:141`–`:142`）只在本机跑过。这是 TS-08 点名的测试盲点（`koine@2e8c56be:docs/governance/task-scoping.md:40`），所以为中。建议归属：项目会话问负责人：把读数据包的 e2e 用例纳入作业 `check` 与提交前检查（作业用时另算，见 DD-290 的余量），或在 `atlas/docs/design.md` 与 CONTRIBUTING 写明 e2e 只在本机跑；不是抽取器缺陷，不归预留行。本 PR 不改 CI 与 design.md。

## 告知

本 PR 改共享页面 `progress/projects/koine-0.3.md`（“已决定”加 OD-D429 一行）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 的“共享页面的改动”，开 PR 时由协调会话告知 krepi、kalyx、kosmo、kyto 的项目会话，并告知 krino 的项目会话它在站点上的标签改为 `krino`；合并之前另告。站点上看到新标签，要等 main 发布的新镜像由 homelab PR 换上，那个 PR 经负责人批准。

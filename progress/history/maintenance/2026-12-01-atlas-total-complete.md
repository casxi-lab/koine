---
kind: maintenance
date: 2026-12-01
resolves: [OD-D152, OD-D153]
---

# 2026-12-01：Atlas 总览加“总计完成”（OD-D152、OD-D153）

- 日期/时区：2026-12-01（America/Los_Angeles）；负责人的决定在同日（UTC 2026-12-02T05:13Z）。
- 依据：负责人提出：“Atlas 主页的‘当前版本完成’能否改为或增加一个‘总计完成’，展示包括所有非冻结项目所有版本的任务完成占比”，并以 OD-D152、OD-D153 选推荐项（见[负责人的决定](#负责人的决定)）。本 PR 作为维护项办理：不对应任何任务行，不占活动位，不计入任何任务的预算，不改“下一步”；不写 ADR。
- 执行：作者代理（1 名）在负责人本机的 worktree `worktrees/koine/atlas-total-complete`（分支 `koine/atlas-total-complete`，基点 main@`ddd65546`）中执行，先用 Skill 工具调用 `koine-record`：`c8a62111` 为站点与测试，其后的提交为本记录与状态页。PR 编号与合并提交由协调会话补写。原始输出与脚本在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-02/atlas-total-complete/author/`（不入库，下称工件目录）。
- 工作状态：本分支的改动与作者一侧的检查已完成；审查与合并在后（OD-D152）。

## 负责人的决定

协调会话（Koine 0.2 [cbaef1]）以问题工具问一组两题，题面与回答存档在项目组工件目录的 `koine-02/owner-answers-20261201-total-complete.json`，两题都选推荐项：

- **OD-D152**：题面“Atlas 总览加‘总计完成’（所有非冻结项目的全部版本，不含取消的任务）是站点的新功能，不在任何任务行里。怎样办？”；选“开维护 PR，作者 1 + 审查 1”：同 DD-164 的 OD-D130，不属任务、不计预算，写维护记录；改 OverviewPage 与测试（含端到端）；审查提交改正时加核对 1；会话合并，之后换镜像另问。另两项为“计划变更新建 0.2 的任务行”“留给 0.4 控制台”。
- **OD-D153**：题面“‘总计完成’怎样摆？”；选“加一块，保留‘当前版本完成’”：按日查看时同样照当日状态重算；点开列出对应的任务；说明写项目与版本数。另一项为“把‘当前版本完成’改为‘总计完成’”。
- 两项登在 [koine 0.2 状态](../../projects/koine-0.2.md#已决定)“已决定”子表 OD-D148 之后，写法照 OD-D130 一行。

## 改动

| 位置 | 改动 |
| --- | --- |
| `atlas/src/views/overview/model.ts` | 新加 `totalProgress`（koine@c8a62111:atlas/src/views/overview/model.ts:276–307）；页上原有的 `sumCounts` 移到这里共用（:267） |
| `atlas/src/pages/OverviewPage.tsx` | “当前版本完成”之后加一块“总计完成”（koine@c8a62111:atlas/src/pages/OverviewPage.tsx:97–102），“当前版本完成”不变；页首一句末尾加“，以及全部版本合计的完成数”（:129）；卡片栅格（:145，见下节末条） |
| `atlas/tests/site/overview-total.test.ts`（新） | 单元测试，见[测试](#测试) |
| `atlas/e2e/overview.spec.ts` | 新加两例，另一例加入新卡片，卡片数 6 改 7 |
| [koine 0.2 状态](../../projects/koine-0.2.md) | “已决定”加 OD-D152、OD-D153；更新时间照旧为 2026-12-01 |

抽取器、数据契约（`atlas/shared/`）与 CI 脚本都没有改动（`git diff ddd65546 HEAD -- atlas/extractor atlas/shared atlas/ci` 为空），同样的输入抽出的数据包不变；推送程序推的数据包只随本 PR 的记录与状态页而变，新卡片要换 homelab 的镜像才看得到（OD-D152：另问）。

## 计数规则

- 范围：页面已认作活动的项目（`activeProjects`：krepi、kosmo、kalyx、kyto、koine；冻结、归档与只建仓的项目不在内，同其他各块）的全部版本，已关闭、当前与以后的版本有任务行的都计。
- 每个版本照“当前版本完成”读当前版本的同一函数 `versionState`（koine@c8a62111:atlas/src/views/overview/model.ts:146–156）取计数：最新状态取数据包中版本的计数；选了按日查看时取当日的燃尽序列，没有序列的版本按其任务的状态史。已取消的任务不计。不另立状态模型。
- 数值为已完成/合计，进度条同“当前版本完成”。说明为“<N> 个项目 <M> 个版本的任务合计（不含已取消）”：M 为当时至少有一个未取消任务的版本数，N 为这些版本所属的项目数（设计定：某项目当日还没有任务时不计入 N）。
- 链接：`/tasks?v=<这 M 个版本>&w=PLANNED,IN PROGRESS,BLOCKED,COMPLETE`，四种状态同“当前版本完成”；按日查看时列表带上 `asof`。任务页按 `v` 逐行过滤，已关闭版本的任务照常列出。M 为 0 时（最早的任务行之前）卡片不带链接，以免空的 `v` 列出全部任务。
- 栅格：七块在 85rem（1360px）起排成一行；1280px 排一行时“当前版本完成”“待负责人决定”“未处置的发现”的标签被截断，所以 lg 至 1359px 排 4 + 3，sm 起 3 + 3 + 1，手机两列。工件目录 `read/tiles.json` 记各宽度的列数、行数与标签是否截断：标签都没有截断；768px 时页面横向溢出 82px，基点上相同，不是本 PR 引入的。

## 测试

- **单元**（3 例，合成的数据包）：已关闭版本计入、已取消的行不计；冻结与只建仓的项目、没有任务的版本、只有已取消行的版本都不计（冻结项目在其冻结之前的日子也不计）；按日重算：没有序列的版本按任务状态史、有序列的按序列，取消当日起不计，版本有任务行以前不计，最早的任务行以前全为 0，序列最后一天等于最新状态。
- **端到端**：(1) 最新状态：卡片紧接“当前版本完成”；数值、说明与进度条标签等于从 `core.json` 算出的；链接的 `v` 恰为所计的版本、`w` 为四种状态；点开的列表“显示 <合计> /”；每个已关闭版本单独列出也等于其计数；冻结与归档项目的版本不在链接中。(2) 按日 2026-11-20：数值与说明等于从 `timeline.json` 燃尽序列算出的，点开后 URL 带 `asof`，列表计数相同。另把新卡片加进“KPI tiles link to exactly the tasks they count”一例。
- **修复前失败**：两个测试文件放进基点的副本（工件目录 `base/atlas`，`git archive ddd65546` 后另行 `npm ci`），用同一数据包（`sync-base/data`）：基点上单元 3 例都失败（`totalProgress is not a function`），端到端新的 2 例与加了新卡片的 1 例在两个项目都失败，共 6 处；头上都通过（`fail-before/summary.txt`）。

## 检查

在本记录与状态页的提交 `d66afae4` 上运行（`atlas/` 同 `c8a62111`），经 `heavy.sh --short`（全套端到端经 `heavy.sh`），临时目录在工件目录中，运行前后 `git status --porcelain` 都为空（`checks-d66afae4/`）。本节由之后只改本记录的提交填写。

| 检查 | 结果 |
| --- | --- |
| `npm run typecheck`；`npm run build`；`atlas/deploy` 的 `unittest` | 通过；通过；61 例 OK |
| `npx vitest run`，`CASXI_REPOS` 为空目录（同 CI） | 72 个文件通过、3 个跳过；785 例通过、76 例跳过 |
| 端到端，全套（`npm run e2e`，Chromium，两个项目），本提交的 `--worktree` 数据包 | 513 通过、36 失败、33 跳过（`e2e-full/head/`）。基点用同一数据包、带本分支的两个测试文件为 504/45/33：头上失败的 36 项基点上都失败（开工前就有的真实数据断言与超时，同 `koine/0.2/A01/T03` 批 1 所见）；只在基点失败的 9 项为新测试 6 处与 3 处时过时不过的（koine@d66afae4:atlas/e2e/graph.spec.ts:187、koine@d66afae4:atlas/e2e/lists.spec.ts:464、koine@d66afae4:atlas/e2e/refresh.spec.ts:27，桌面），没有新增失败 |
| 其中 `overview.spec.ts` | 96 通过、6 失败，即 koine@c8a62111:atlas/e2e/overview.spec.ts:93、:144、:410 在两个项目；:93 停在 :109 的 krepi 活动位断言，卡片数 7（:116）由新测试与下面的站点读数覆盖 |
| `scripts/check-docs.py` | PASS，`document_unreachable=0`、`citations_unlisted=0`、`citations_stale=0`，无警告 |
| `git diff --check origin/main...HEAD` | 无输出 |
| `scripts/` 的 12 个 `test_*.py`，逐个运行 | 都 OK，共 448 例 |
| `ci-extract --rev HEAD` | 实体 9,309、边 2,371；warning 5 条与登记表相符（未登记 0、过期 0、未定义 0） |
| `ci-compare --rev HEAD` | 差异 0 of 19；`findings` 658、`od-decided` 243 |
| 数据包：`--worktree ..`，`ATLAS_CACHE=off`，其他 9 个仓库钉在各主 checkout 的 `origin/main`（`sync-base-repos.txt`） | error 0、warning 0，info 381（同基点）；`active-slot-mismatch` 0；本记录与状态页没有诊断；OD-D152、OD-D153 为已决定的实体 |

**独立计数。** `bin/count.py` 从上面的数据包按各任务的状态史与各版本的燃尽序列各算一遍，与构建好的站点上读到的比较（`bin/build-read.sh`，`read/tiles.json`）：

| 日子 | 独立计数（两法相同） | 站点的卡片 | 点开的列表 |
| --- | --- | --- | --- |
| 最新（2026-12-01） | 138/235，5 个项目 7 个版本 | 138/235，“5 个项目 7 个版本的任务合计（不含已取消）” | 显示 235 / 382 项 |
| 按日 2026-11-20 | 84/213，5 个项目 6 个版本（koine 0.2 尚未实例化） | 84/213，“5 个项目 6 个版本…” | 显示 213 / 357 项 |

“当前版本完成”同时为 98/195 与 57/177。截图 `read/overview-desktop-1440.png`（1440×900，deviceScaleFactor 2）。

（低）2026-11-08、11-09 两天，kyto 0.1 的燃尽序列计 2 行，而它现有的 14 个任务按状态史都从 11-10 起才有，两块“完成”卡片这两天都比按任务状态史计的列表多 2（11-08：“总计完成” 25/153 对 151，“当前版本完成” 10/138 对 136）；序列与状态史的旧差，不是本 PR 引入的，不处理。

## 告知

koine#816 开出之后，协调会话（Koine 0.2 [cbaef1]）于 2026-12-02T07:06Z 以会话消息告知 krepi、kalyx、kosmo、kyto 四线与 Atlas 会话（Atlas 多账号任务管理），各方不需回复：卡片的范围与计数、本 PR 不改各项目的页、换镜像之后才看得到；Atlas 会话另告 `totalProgress`、栅格写法、（低）一行与 `--worktree` 回放的 `od-duplicate`。合并之后另告知合并提交。

## 审查

照 OD-D152，审查 1 名、核对 1 名，都没有参与编写，各先用 Skill 工具调用 `koine-record` 与 `koine-review`；全文在工件目录同级的 `review/` 与 `verify/`。审查对准 `f9f317c8`，独立计数与站点读数相同，结论“改正之后通过”：

- R1（中）：单元测试的合成数据中燃尽序列与状态史处处一致，测不出“有序列的版本按序列”；审查在同一例加一个早于状态史的序列，改于 `6889f956`，基点上仍失败、头上通过。
- R2（低）：新卡片的说明在多数宽度被截断（1440px 为“5 个项目 7 个版本的任…”），7 列也让“阻塞”“未处置的发现”的说明在部分宽度截断；数值、标签与链接都完整，“当前版本完成”的说明在基点上同样截断，不改。
- R3（低）：“检查”一节 vitest 的数字是作者在 `public/data` 中有数据包时跑的；照 CI 的条件（没有 `public/data`）为 71 个文件通过、4 个跳过，783 例通过、78 例跳过，两种条件都通过。
- R4（低）：即上面的（低）一行，不处理。

核对对准 `6889f956`，以 7 个变异复核 R1 的改正，并在 `6889f956` 上重跑 typecheck、vitest、build、check-docs 与 `git diff --check`，都通过，结论“通过”，没有改正。协调会话把 main（`26a75c45`，含 koine#813）合进分支（`5147b0f7`，OD-D149 取 main 的、排在 OD-D152 之前；main 自 `ddd65546` 起没有改 `atlas/`），koine#814 合并之后再合一次（`504db254`，`fb192ada`，OD 依次为 OD-D149–OD-D153，带进 `atlas/replay/` 的改动，另重跑 typecheck、vitest（CASXI_REPOS 与 `public/data` 同 CI：72 个文件通过、4 个跳过，801 例通过、78 例跳过）与 build，都通过），在两次合并后的头上重跑 check-docs、`git diff --check`、`scripts/` 的 448 例、`ci-extract`（warning 与登记表相符）、`ci-compare`（0 of 19），都通过；`--worktree` 数据包 `active-slot-mismatch` 0，另有 2 条 `od-duplicate`（OD-D152、OD-D153），各提交上的页都只有一行，`ci-extract` 在同一 HEAD 上不报，是回放合 main 提交的读法所致（`koine/0.2/A01/T01` 批 2 的合并提交上同样出现），不登记。检查与 CI 通过之后由会话合并。

---
kind: maintenance
date: 2026-12-13
findings: [DD-352, DD-353, DD-354, DD-355, DD-356]
resolves: [DD-352, DD-353, DD-354, OD-D537]
---

# 2026-12-13：影子日报的三类差异：渲染页与抽取器取 T56 的工作状态，对照只比预算的规模、上限与已用，DD-310 的补记录（OD-D537，DD-352–DD-354）

- 日期/时区：2026-12-13（America/Los_Angeles）。
- 依据：`koine/0.3/C01/T00` 的 D2 要影子日报每天差异为 0；12-12 的日报（koine@`65710f63`，ledger@`36e21928`）与 12-13 的预读（koine@`30e2d230`，ledger@`e0216d65`）各有 13 条差异，分三类。只读调查报告在项目组工件目录 `koine-03/shadow/prep/report.md`（SHA-256 `ddadb6829be3b471756819ade3a5a2b2af9d218dff6f5f43f47449073adf9ea1`，下称调查报告）。类 2 与类 3 照负责人的回答（见[负责人的决定](#负责人的决定)）由一个 `atlas/` 维护 PR 修，照 OD-D327 派；类 1 由项目会话定以 `kind: review` 的补记录消，不问负责人。不对应任务行、不占活动位、不计预算；不写 ADR（理由见[改法](#改法)末段）。先例：koine#1207 的[维护记录](2026-12-12-ledger-agent-limit-rollback-peer.md)。
- 执行：写作者代理 1 名，分支 `koine/maint-shadow-diffs`，基点 koine@`30e2d230`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；审查与改正见[审查](#审查)；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-shadow-diffs/`（不入库，下称工件目录）。

## 问题

三类的根因、钉行与消法见调查报告第 1 节；所钉各段到基点未变。页一侧读 git 上的状态页，导出一侧读 `ledger` 分支上的渲染页与 T56，“下一步”由 `nextSteps` 算出。

- **类 2，预留行（5 条，DD-352）**：渲染页的任务表取投影的 `work`（koine@30e2d230:atlas/ledger/import/render.ts:135，头注 `:10–11` 同），T56 取活动位函数的（koine@30e2d230:atlas/ledger/export/snapshot.ts:161–163；空闲的预留行为 PLANNED，koine@30e2d230:atlas/shared/ledger/next.ts:242、`:281`）。抽取器读导出时取渲染页的行（koine@30e2d230:atlas/extractor/join.ts:620），T56 的 `work_state` 已读入（koine@30e2d230:atlas/extractor/lib/ledger-view.ts:214）却只用 seq、start 与 slot（join.ts:1402–1403）；IN PROGRESS 读作批在途（koine@30e2d230:atlas/extractor/page-slots.ts:60–62）。所以 `koine/0.3/A04/T00` 在导出一侧为 IN PROGRESS、占活动位，`koine/0.3/C01/T02` 被挤出，A04 与 0.3 的计数随之不同。页对：空闲的预留行为 PLANNED（共用判据 SR）。
- **类 1，DD-310（2 条，DD-353）**：DD-310 由 koine#1161 登记并处置（ADR-0091 决策 8），状态页上为 RESOLVED，没有任何记录列它，导入器照“等补记录”留在 OPEN（koine@30e2d230:atlas/ledger/import/importer.ts:509–514）。两边都合规则。
- **类 3，“下一步”的剩余预算（6 条，DD-354）**：页照 koine@30e2d230:docs/governance/metadata.md:419 的例句与 T10（`:966`）写短式“M，≤4 批，用 1”；函数照 ADR-0081 决策 30 写首子句连同括注、其余子句与“用 n”（koine@30e2d230:atlas/shared/ledger/next.ts:426–431）；对照只去掉空白、反引号与链接写法（koine@30e2d230:atlas/ledger/shadow/compare.ts:86）。

## 负责人的决定

- 调查报告交回之后，koine 0.3 项目会话“Koine 0.3 [6ba1b5]”以问题工具一次问两题，都选推荐项；回答文件 `koine-03/owner-answers-koine-20261213T2104Z.json`（SHA-256 `b9728cd2fe2ee68091394e77473b47ea93aff98e530125b96eb6c3e58bd91832`，`answered_before` 2026-12-13T21:04:57Z）。
- 第 1 题“先修，重装合成一次”：类 2 先修，合并之后与 koine#1224 合并后的那次重装（OD-D515）合成一次，负责人只跑一次 sudo；koine#1225 与重装相应推迟。操作性的回答，不登号（OD-D531）。
- **OD-D537**（第 2 题）“改对照工具，认作写法差异”：同一个 PR 把 `atlas/ledger/shadow/compare.ts` 改为只比规模、上限与已用，不重装；这属写法差异，不算放宽冻结的 D2。本记录把它登进“已决定”。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/ledger/import/render.ts` | `RenderOptions` 加可选的 `work(task)`：给了就以它为任务表的工作状态，否则照旧取投影。导出的 `exportRenderer` 读同一次导出先写好的 `tasks.tsv`（`t56Work`，`tables` 原来不用），以 T56 的 `work_state` 渲染，与 T56 同源；没有 T56 时照旧。头注改写；导入的对照与回退命令不给，照旧 |
| `atlas/ledger/export/snapshot.ts` | 只改头注一句：渲染页的工作状态取 `tables` 中的 T56 |
| `atlas/extractor/join.ts` | 读导出的阶段中，T56 有行的任务以其 `work_state` 为工作状态（有渲染页的行、没有行的都是），计数、活动位与里程碑随之；预留行与 T56 slot 的核对（盘点 no 63、65）仍判渲染页的行（没有行时投影），照旧 |
| `atlas/extractor/lib/ledger-view.ts` | 只改 `TaskRow` 的注释 |
| `atlas/ledger/shadow/compare.ts` | “下一步”每项的剩余预算经 `itemBudgetCore`、`budgetCore` 读成规模、首子句的上限（去掉其后的括注）与已用，其余子句不比；读不成的照写。注、本批判据与位次照比。不动 `normalCell`（导入对照也用）与 `nextSteps`。日报两侧的比较文本（`.page.txt`、`.export.txt`）随之改写，合并之后导出侧的 SHA-256 与此前的不可直接对照（12-13 同一组 ref：`6f5f0192…` → `eec29f0c…`） |
| `atlas/tests/ledger/import.test.ts` | DD-352 一例：真的活动位函数下，空闲的预留行在 T56 与渲染页都为 PLANNED，其余各行照 T56，页的其余部分与不给 T56 时相同 |
| `atlas/tests/ledger/read-export-sync.test.ts` | DD-352 一例：导出照修复之前的渲染页写（IN PROGRESS，T56 为 PLANNED）与照修复之后写，抽取器的工作状态、活动位与计数都相同。原“预留行”一例改用修复之前的渲染页仍报两条，另加修复之后的渲染页不报 |
| `atlas/tests/ledger/shadow.test.ts` | DD-354 三例：短式与全文同值时相等；规模、上限或已用任一不同，或注、本批判据、位次不同时不等 |
| `atlas/README.md` | 导出、`render.ts`、抽取器的 join 与影子对照四处照改，用例一句 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | 发现登记加 DD-355（OPEN）；DD-352–DD-354 加在“已处置”（RESOLVED）；“已决定”加 OD-D537；DD-310 一行“建议归属”末尾链接补记录；别的行不改 |
| [DD-310 的补记录](../koine/2026-12-13-dd310-backfill.md) | `kind: review`，`resolves: [DD-310]`，逐条写 koine#1161 与 koine@`625e7d52` |

规则页不改：T10 的值类型本就写“规模、上限与已用”（metadata.md:966），ADR-0081 决策 30 只定函数写什么，不定对照怎样比；工作状态以 T56 为准是 T56 的定义（metadata.md 的 T56），渲染页的规则不讲取值的来源。所以不写 ADR。不改台账的事件、守卫与导入器的取值规则。

## 检查

写作者：代码与测试在 koine@`dc256ab7`，日志在工件目录 `checks/`、`rerun/`、`class1/`、`bundles/`；模拟合并在克隆中（第一父 origin/main）。重任务经 `heavy.sh`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check 30e2d230...HEAD` | 没有输出，退出 0 |
| `npm run typecheck` | 退出 0 |
| `npx vitest run` | 166 个文件、2,709 例：2,705 过、3 跳过、1 败，只 `tests/lib/repos.test.ts:70`（DD-323：main 的头是 GitHub 的合并提交，本机 `%cI` 写作 `Z`），与本 PR 无关；本 PR 新加 5 例 |
| 没建原生模块的克隆（`npm ci --ignore-scripts`），模拟合并 koine@`fb1bcaa3` | 改到的 9 个测试文件，148 例都过 |
| `ledger:shadow` 重跑，`--ref` 与 `ATLAS_LEDGER_REF` 同原日报（`--short`） | 12-12（koine@`65710f63`，ledger@`36e21928`）、12-13（koine@`30e2d230`，ledger@`e0216d65`）各由 13 条降为 2 条，都是 DD-310 的 `state` 与 `resolvedTable`（类 1，旧提交上不可消）；页一侧的 SHA-256 不变 |
| T56 与渲染页的任务表，五个项目（ledger@`36e21928`、`e0216d65`、`2e691a1f`、`f54eb7d0`） | 每次只有 `koine/0.3/A04/T00` 不同（IN PROGRESS 对 PLANNED），行数相等；所以 (b) 只改这一行的读法，别的项目的读数不变 |
| 类 1：`ledger:import --project koine`（不连台账） | 模拟合并上 DD-310 为 RESOLVED、没有候选（候选 27、差异 22、无法解释 0）；main（koine@`1ac1ff36`）上为 OPEN、带“等补记录”候选（候选 28、差异 24） |
| 三个打包命令（本用户，不用 sudo） | 见[后续](#后续) |
| `--worktree` 数据包 | 号定为 DD-352–DD-355、OD-D537 之后：error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0 |
| `git merge-tree` | origin/main 与 koine#1229 干净；koine#1224、koine#1225、koine#1226、koine#1228 只在状态页表末的相邻插入处冲突（koine#1224 在已决定、发现登记与已处置 3 块，其余在前两表各 2 块），两边都留、按编号排；`atlas/` 都不冲突 |
| 五个号在 origin/main 与在途 PR 的 head 上 | 都没有用过 |

## 发现

编号的五条照 TS-08 为中，号由项目会话定；前三条由本 PR 处置，DD-355 留给承接任务，DD-356 留给下一个 `atlas/` 维护 PR。低级的写在末尾，不编号：

- DD-352（中）：类 2，渲染页的任务表取投影的 `work`，抽取器取渲染页而不取 T56；日报每天 5 条。本 PR 处置导出的渲染页与抽取器（见[改法](#改法)）；回退命令的渲染另登 DD-356。
- DD-353（中）：类 1，DD-310 页上 RESOLVED、没有记录 resolves，台账停在 OPEN；日报每天 2 条。本 PR 的[补记录](../koine/2026-12-13-dd310-backfill.md)处置。
- DD-354（中）：类 3，T10 的剩余预算两种写法，对照照字面比；日报每天 6 条。本 PR 照 OD-D537 处置。
- DD-355（中）：补试写已合并的记录时，开批与批内阶段被守卫拒绝（`start-not-effective`、`batch-not-next`、`batch-not-open`），OD-D524 要求被拒的一类登 DD；现象见调查报告第 2 节的汇总与第 3 节第 4 条。承接 `koine/0.3/C01/T00`，在批 2 记录逐份列出后了结；本 PR 不处置。
- 12-12、12-13 两份已定的日报不补零：那两天的提交上页与台账确实不同，各条差异以前三条为去向。类 2、类 3 改在读的一侧（抽取器与对照工具），日报用合并之后的 `atlas/` 跑即生效，不等重装；类 1 等镜像在合并提交上重导、导出之后生效。所以从本 PR 合并当天（America/Los_Angeles）的日报起差异应为 0。这是由重跑与模拟导入推得的，镜像与导出没有实测，合并当天由项目会话配对跑一次核实（调查报告第 4 节）。
- DD-356（中）：回退命令照旧以投影渲染写回 git 的状态页（koine@eb84305a:atlas/ledger/rollback/rollback.ts:200 不给 `work`）：空闲的预留行为 IN PROGRESS（共用判据 SR 要 PLANNED），不在活动位的已开工任务不是 T56 的 BLOCKED；回退之后以 git 上的页为准，DD-352 的错回到页上，回退演练（`koine/0.3/C01/T00` D5）的页与切换之前的页也不等。本 PR 不处置：由下一个 `atlas/` 维护 PR（照 OD-D327）在 koine#1224 合并之后、D5 的演练之前修（`RollbackInput` 加 `work`，`rollback/main.ts` 以 `activeSlots` 给），承接任务为空。导入的对照照旧不给，它的差异表以预留行的规则解释，不另登。
- （低）新的导出中渲染页与 T56 同源，join 的预留行核对中“slot 为否而 IN PROGRESS”一支只有旧导出走得到。
- （低）代理的 bundle 从此带进 `extractor/lib/tsv.ts`，改它也改代理的 bundle。
- （低）本记录引的 OD-D515、OD-D516、OD-D524 登在 koine#1225，OD-D531 登在 koine#1228，都还没合并；本 PR 先合并时这几个号在状态页上暂时没有行。

## 审查

照 OD-D327：写作 1、复核 1，改正后加核对 1。

- 复核 1（未参与编写）看 koine@`eb84305a`：改后可合并（中 1、低 2），报告在工件目录 `reviewer/report.md`（`809b16cc…`）。代码三处成立，新用例在修复之前的代码上都失败，12-13 重跑复现 2 条（DD-310），其余四个项目的 T56 与渲染页不变。中 1：回退命令写回 git 的状态页仍取投影的工作状态，登 DD-356、DD-352 的处置写窄；低 1：告知一句的范围；低 2：日报两侧的 SHA-256 换了读法。
- 处置：三条都采纳，照复核的改法改文字（项目会话，之前调用了 `koine-record`）；中 1 取复核推荐的一种，DD-356 留给下一个 `atlas/` 维护 PR，本 PR 不改代码。
- 核对 1（未参与编写、复核与改正）看 koine@`48c3b205`：改正只动记录与状态页两个文件，DD-356 的登记与 DD-352 写窄照复核的改法、钉行属实，低 1、低 2 的读数复现；数据包无 error、warning；结论通过（低 1 可不改：DD-356 一行引的 DD-341、DD-350、DD-351 随 koine#1224、koine#1228 先合并而有行）。报告在工件目录 `verifier/report.md`（`d1c81932…`）。

## 后续

- **重装（第 1 题，OD-D515）**：本 PR 与 koine#1224 都合并之后，项目会话出一次重装包，PIN 为那时的 main 提交，由负责人逐步批准运行。koine#1224 的安装包所写的预期值（代理 `4242c6b3…`，钉住核对 A/B 对的 atlas 树 `d462372c`）不再相合，要在实际的提交上重做。合并之前渲染页上空闲的预留行仍为 IN PROGRESS，日报不受影响（读 T56）；重装之后渲染页与 T56 相同。
- **bundle 的变化**：照安装 README“可对照的值”的做法，用安装包的 Node v24.24.0，三个打包命令在 main（koine@`1ac1ff36`）、模拟合并与三方合并（main、koine#1224 与本 PR，克隆中 koine@`05bf649d`）上各建一次，都退出 0、建后干净。
  - `ledger-agent.mjs`：main 为 `098f7c24…`，模拟合并为 `d2a248f7…`，三方合并为 `949119e4…`（重装的预演值）。main 到模拟合并、koine#1224 的预建到三方合并，两份差别相同：只是 `render.ts` 的改动，加上新打进的 `extractor/lib/tsv.ts`（`readTsv`、`tsvValue`）。
  - `ledger-rebuild.mjs`（`1e66fcdf…`）、`ledger-cwd-helper.mjs`（`d98af5f7…`）三处相同；`peercred.node` 的节与符号三处相同。`join.ts`、`compare.ts` 不在任何 bundle 中；`snapshot.ts`、`ledger-view.ts` 只改注释。
- **镜像与改钉**：`atlas_server` 与 `src/` 都不引入改到的模块，镜像不受影响；改钉照 OD-D516 随重装。抽取器的改动随推送程序跑的 main 生效。
- **DD-355**：承接 `koine/0.3/C01/T00`，批 2 的记录逐份列出补试写被拒的各次。

## 告知

`atlas/` 不在[交付计划](../../../plans/koine.md#用语)“共享页面”之列，本 PR 另改的 [koine 0.3 状态](../../projects/koine-0.3.md)是。照“共享页面的改动”，开 PR、进队之前与合并之后，由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：状态页的改动见[改法](#改法)；影子对照只改 koine“下一步”的预算读法；渲染页与抽取器的改动对每个项目的导出都生效，但在 ledger@`36e21928`、`e0216d65`、`2e691a1f`、`f54eb7d0` 上 T56 与渲染页只有 `koine/0.3/A04/T00` 一行不同，各项目的页与读数不变。

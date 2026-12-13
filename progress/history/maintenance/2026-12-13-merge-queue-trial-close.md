---
kind: maintenance
date: 2026-12-13
findings: [DD-349, DD-350, DD-351]
resolves: [OD-D521, OD-D475, OD-D517]
---

# 2026-12-13：合并队列试运行结束（OD-D521），补登 OD-D475、OD-D517

- 日期/时区：2026-12-13（America/Los_Angeles；读数写 UTC）。
- 依据：OD-D461 的[计划变更](../koine/2026-12-11-merge-queue-plan-change.md#过渡与试运行)写明“试运行结束的后续记录删去四处过渡句”（`koine@da80469d:progress/history/koine/2026-12-11-merge-queue-plan-change.md:89`）；负责人 OD-D521 选“现在结束，写维护记录”。不对应任务行，不占活动位，不计入任何预算；不写 ADR，不改仓库设置。
- 与 OD-D531、OD-D533 的[计划变更](../koine/2026-12-13-answer-numbering-review-plan-change.md)同一个 PR：`koine@da80469d:plans/koine.md:107` 是一整行，两件都改它。合并要负责人批准（OD-D533），检查、审查与告知见那份记录。
- 执行：项目会话派写作 1，分支 `docs/koine-0.3-answer-numbering-review`，基点 koine@`da80469d`；原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/rule-change-a/`。

## 负责人的决定

- **OD-D521**（回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d519.json` 第 3 题，SHA-256 `898ec8886603df5a2aa32f0e92f3b0e7f4d27d7932d23f5860bec2fadada57f1`，`answered_before` 2026-12-13T10:18:27Z；题面导言同目录 `questions-od-d519.md`，SHA-256 `53b569b1b1622d066479ae8b06a2ecd9c1ddf9ed38bb3da960afe5293a67cc4d`）：问合并队列试运行怎样结束，选推荐项“现在结束，写维护记录”（另两项为“项目会话自写，复核 1”“再试几天”）。所选项原写同记录补登 OD-D517、OD-D383–OD-D386、OD-D264、OD-D354、OD-D501；照其后的 OD-D531、OD-D532，只补登照新规则要登的 OD-D475、OD-D517，其余由清理 PR 处理。所选项另写“登 mergedAt 与两处测试问题（中级）”：前者为 DD-349，后者为 DD-350、DD-351；两处都是试运行期间 koine#1154 与 `koine/0.3/C01/T00` 批 1 的本机检查碰上的，与本 PR 的改动无关。
- **OD-D475**（回答文件 `doc-governance-2026-11-17/koine-03/answer-files/format-fix-20261212/rewritten/owner-answers-od-d475.json`，SHA-256 `143dfdacc1c8ae29c956a6cc91b62ba545505737bcc7556cde3cbc85414811e7`，`answered_before` 2026-12-11T20:16:06Z；原件已改名 `koine-03/owner-answers-od-d475.v1.json`，SHA-256 `fd1edf13b2b09285dab0c24ec14d9b509c7e29832caa43a2777518109b09d3b9`，[进队命令的维护记录](2026-12-11-merge-queue-enqueue.md#问题)引的是它）：koine#1154 合并后问一题，批准把规则集 27544034 改为关 strict、加合并队列（MERGE，每组合 1 个，至多建 3 组，等 `check` 30 分钟），选推荐项“批准，现在照此写入”（另两项为“批准，等并行会话少时再写”“先不写”）；2026-12-11T20:16:15Z 写入并回读，试运行由此开始。
- **OD-D517**（回答文件 `doc-governance-2026-11-17/koine-03/answer-files/format-fix-20261213/rewritten/owner-answers-od-d517.json`，SHA-256 `214a7e8826940914667a9f7f9e9f3a37b5854e06209fc4530baf218aec86da21`，`answered_before` 2026-12-13T03:34:49Z；原件改名后为 `koine-03/owner-answers-od-d517.v1.json`（原名 `owner-answers-od-d517.json`，OD-D495，随 koine#1224 之后的重装改名），SHA-256 `3ce6e8c9c24edf05aef9e84c97c71a282211d713988ca63ad70bbbca342ca8ee`）：heavy.sh 2.1.0 部署之后问一题，项目组 `AGENTS.md`“重任务”一节的“短任务”一条加不加回填与 `short-overrun` 的一句，选推荐项“加这一句”（另两项为“不改”“过几天再定”），已加。重写件所在的目录加进台账代理的导入目录、旧文件改名，随 koine#1224 之后的重装一起做（回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261213T1903Z.json` 第 2 题，SHA-256 `ececf30a5ac0e2b6ea947bdcb6198495f92ecbe9b6073b5c8aea5b95a25d8083`，不登号）；做之前导入读到的只有格式不合的旧文件，OD-D517 的 T57 空着；它不是读不了的条目，镜像不停（`koine@da80469d:atlas/ledger/import/mirror.ts:48–55`）。

三条都由本记录登进 [0.3 阶段状态](../../projects/koine-0.3.md#已决定)的“已决定”，不带任务：OD-D521 结束试运行、使新做法长期生效，OD-D475 是仓库设置，OD-D517 改项目组的规则，照 [交付计划](../../../plans/koine.md#任务行与执行)“负责人的回答”一条都登号。

## 试运行的读数

12 项见 OD-D461 计划变更（`koine@da80469d:progress/history/koine/2026-12-11-merge-queue-plan-change.md:75–87`）。读数在项目组工件目录 `doc-governance-2026-11-17/koine-03/merge-queue/trial/readings.md`（SHA-256 `f126a05c2b0821316f479363cf5ff891f0a28ccaa90d2600611f5d5dcec04cd1`），汇总在 `doc-governance-2026-11-17/koine-03/next3-prep/report-c.md` 第 3 节（SHA-256 `3b5bbd36e08c0b58f5045e1c6d0f8f25f556a3e759d79c1ad2f76e5b4dce728e`）。

- 写入之后到 OD-D521 作答，约 20 个 PR 经队列合并，没有一次出错。
- 相符：第 1、2、3、6、11、12 项（第 12 项另由[进队命令的维护记录](2026-12-11-merge-queue-enqueue.md)改了命令）；第 7 项没有异常，读数是间接的。
- 各有一条读数：第 4 项，推送程序早于 koine#1154 的生成器把队列的临时分支报为非预期（DD-333，承接 `koine/0.3/C01/T00`；推送程序改钉 koine@`2dac712d`（含 koine#1154）之后应消，未另重核）；第 8 项，kyto 的会话把 koine#1193 移出队列。
- 没有碰上：第 5 项（进队后再推 head）、第 9 项（前一项失败、后面的组重建）、第 10 项（所见进队到合并约 12–18 分钟，没有逼近 30 分钟）。转为日常观察，出问题照那份计划变更的回退一条办（:88）。
- 经队列合并时，抽取器读到的合并时刻是进队时刻，登为 DD-349。

## 改法

| 位置 | 删去 |
| --- | --- |
| `koine@da80469d:plans/koine.md:107`“共享页面的改动” | 末句前的“规则集写入合并队列并回读之前照旧：开出之后把 main 合进分支、不强推，重跑检查再合并。” |
| `koine@da80469d:plans/koine.md:109`“合并” | “规则集写入合并队列并回读之后，” |
| `koine@da80469d:plans/koine-0.3.md:94` SC 第 5 条 | 括注末的“；规则集写入合并队列并回读之前照旧把 main 合进分支、重跑检查再合并” |
| `koine@da80469d:CONTRIBUTING.md:132` CI 一段 | “规则集加合并队列之后，” |

四处即那份计划变更 :89 所列（“共享页面的改动”“合并”两条、SC 第 5 条与 `CONTRIBUTING.md` CI 一段），也与 OD-D521 题面所列相同。做法不变，仍以 `enqueuePullRequest` 进队。已合并的记录与 ADR-0076、ADR-0086 的注记只记当时，不改。

## 发现

- DD-349（中）：PR 实体的 `mergedAt` 取合并提交的时刻（`koine@da80469d:atlas/extractor/timeline.ts:763`、`:1199`），经队列合并时比实际合并早约 12–18 分钟，见状态页的发现登记。
- DD-350（中）：`atlas/tests/ledger/answers.test.ts` 的临时目录不取真实路径（`koine@da80469d:atlas/tests/ledger/answers.test.ts:27`），两例以未解析的路径比较被测函数返回的真实路径（`:404`、`:414`），在 macOS（`/var` → `/private/var`）上失败，见状态页的发现登记。
- DD-351（中）：`atlas/tests/ledger/agent-process.test.ts` 在负载下超时或断言失败：用例时限 20 s（`koine@da80469d:atlas/tests/ledger/agent-process.test.ts:37`）与墙钟上界 5 s（`:111`），见状态页的发现登记。

## 审查

与计划变更同一轮。复核 1 由 1 名未参与编写的代理对 koine@`e12d55d7` 做：改后可合并（高 0、中 4、低 9）；报告在项目组工件目录 `doc-governance-2026-11-17/koine-03/rule-change-a/reviewer/report.md`，SHA-256 `8ead3fc7cfd635dce6a8ec7b1a98d3e6763f5934b4d3fcd6926fe6295017e71c`。

- 各条都采纳，逐条处置见计划变更记录的[审查](../koine/2026-12-13-answer-numbering-review-plan-change.md#审查)。落在本记录的：中 4，所选项的两处测试问题登为 DD-350、DD-351（“负责人的决定”“发现”两节与状态页两行）；低 7，OD-D517 原件改引改名后的 `.v1.json`；低 8，DD-333 一句写明承接与未另重核。
- 改正 1：koine@`63863b45`、koine@`7b2efc94`（后者只填读数与“审查”一节；派单在项目组工件目录 `doc-governance-2026-11-17/koine-03/takeover-20261206/rule-change-a-1228-fixer-prompt.md`，SHA-256 `f9fba279`…）。
- 核对 1 由 1 名未参与编写的代理对 koine@`7b2efc94` 做：改正都已落实，通过（另提低 4 条，项目会话照改）；报告在项目组工件目录 `doc-governance-2026-11-17/koine-03/rule-change-a/verifier/report.md`，SHA-256 `3ee8e4fd2fb89a07d03775d8fdf32cf4a01775e3ff4834f39ce71546133a05fb`。

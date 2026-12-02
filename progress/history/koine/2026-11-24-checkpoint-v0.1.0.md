---
kind: checkpoint
date: 2026-11-24
tag: casxi-build@v0.1.0
commit: casxi-build@aa8e3e6
---

# 检查点记录：koine v0.1.0（阶段门）

- 日期：2026-11-24（America/Los_Angeles；远端操作与读数写 UTC）。核对由协调会话“Koine 0.1”进行，只核对已有收据，不另行运行；核对与打标签不是任务。负责人在会话中看过核对结果与标签说明之后，授权打标签（OD-D68，见“负责人的决定”）。
- 标签：koine 注释标签 `v0.1.0`，标签对象 `4650599e`，指向 main 的合并提交 `aa8e3e6a`（koine#665，`koine/0.1/A02/T01` 的关闭记录，2026-11-25T03:11:34Z 合并），2026-11-25T03:27:17Z 推送；回读 `git ls-remote` 与 `git/tags/4650599e` 一致，说明与负责人批准的全文逐字节相同。授权依据为 [koine 交付计划](../../../plans/koine.md#版本)“版本”一节的“标签”一条与阶段门第 6 项（ADR-0054 不预先授权）。
- 依据：[0.1 阶段计划](../../../plans/koine-0.1.md#阶段门)的阶段门六项。YAML 头的 `tag` 与 `commit` 照抽取器的仓库键写作 `casxi-build`（即 koine，迁移之前的名字），与它从正文读出的标签和提交实体相同。原始输出在项目组工件目录 `koine-01/gate-0.1/`（规则集回读、两个作业的日志、warning 的比较、标签说明与回读；不入库）。

## 阶段门核对

门所在的提交是 main@`aa8e3e6a`（核对时 main 的头）。

1. **25 个任务全部 COMPLETE；预留行的条目都已处置。** [0.1 阶段状态](../../projects/koine-0.1.md)在 `aa8e3e6a` 上：7 个里程碑、25 个任务都是 COMPLETE / PASS，最后关闭的是 `koine/0.1/A02/T01`（[关闭](2026-11-24-a02-t01-close.md)，koine#665）。预留行追加的 6 个条目（DD-14、DD-15、DD-16、DD-27、DD-32、DD-33）都已 RESOLVED；OPEN 的发现中承接任务列含它的为 0。
2. **规则集与门所在提交上的运行。** 规则集 [27544034](https://github.com/casxi-lab/koine/rules/27544034)（`koine/0.1/A00/T01` 于 2026-11-25T02:36:24Z 写入，核对时回读）：`enforcement: active`，`bypass_actors: []`，必过检查 `check`（`koine/0.1/A00/T00`）与 `extractor`（`koine/0.1/A00/T01`）。`aa8e3e6a` 的 `push` 运行 [45538247541](https://github.com/casxi-lab/koine/actions/runs/45538247541)：作业 `check`（138950087439）success，作业 `extractor`（138950087847）success。
3. **召回与必读量。** `koine/0.1/A01/T03` 的[关闭记录](2026-11-24-a01-t03-close.md)（其 D4 在关闭时的 main@`40acd5b5` 上运行一次）：召回 21.70%，不低于冻结的目标 20%；krepi 任务开工的必读量 1,120,290 字节，不超过冻结的上限 1,310,720 字节（OD-D55）。
4. **抽取器检查的诊断。** 第 2 项的作业 `extractor` 读 `aa8e3e6a`：退出码 0，error 0；warning 6 条，即 `repo-missing` 5 条（kamp、krino、kyklo、casxi-cas、casxi-system）与 `search-budget` 1 条。照 `koine/0.1/A00/T01` [关闭记录](2026-11-24-a00-t01-close.md#规则集d3)的认定（代码、出处与去掉数字的消息）逐种比较，每种的条数都不多于基线，没有超出；基线之后没有要除外的 DD 条目。
5. **归档、YAML 头与承接任务列。** 第 2 项的作业 `check` 的 check-docs PASS：`document_frozen=0`（归档目录之外没有冻结材料）、`document_archived=392`，`metadata=664`（四类文档都有 YAML 头，由 `check_metadata.py` 要求，`koine/0.1/C00/T01`），`document_unreachable=0`。五个阶段状态页（krepi 0.1、kalyx 0.2、kosmo 0.1、kyto 0.1 与 koine 0.1）的发现登记在 `aa8e3e6a` 上，OPEN 与“已处置”两张表的表头都有“承接任务”列。
6. **标签。** 第 1–5 项满足之后，经负责人授权打在第 2、4 项所用的 `aa8e3e6a`；说明写明 0.1 交付的规则、命令与检查，不写“已验证”。标签不移动、不删除。说明全文见下。

六项都满足：koine 0.1 关闭。

## 标签说明（与 koine 标签相同）

```text
koine 0.1.0

The first stage of koine: the rules for the documents of the casxi
projects, the cleanup of the existing corpus under those rules, and the
tools that read the corpus and check it before merge.

Rules (decision records in docs/decisions/):
- ADR-0055: document categories and lifecycle; frozen material lives in
  archive/.
- ADR-0056: the context list of start records and the assignee column
  of the findings registers.
- ADR-0057: front matter for research, architecture, governance and
  product pages.
- ADR-0058: the split between architecture pages and the documents of
  the implementation repositories.
- ADR-0059: the reading table of the task-scoping rules.
- ADR-0060: the rules for plan changes and the record flow.

Corpus: frozen material moved into archive/; front matter backfilled on
the four page kinds and required by scripts/check_metadata.py; the
findings registers of the five stage status pages carry the assignee
column; architecture and legacy pages rewritten or frozen.

Commands (atlas/, see atlas/README.md):
- npm run sync, with --ref and --worktree: build the data bundle.
- npm run query: entities, neighbours, backlinks and diagnostics.
- npm run slice: the context slice of a task.
- npm run replay: recall and slice size against past start records.
- npm run ci-extract: the extractor as run by CI.

Checks on main (ruleset 27544034): job check (check-docs, git diff
--check, the tests in scripts/, and the atlas/ tests when atlas/
changes) and job extractor (the extractor on the PR's test merge
commit; error-level diagnostics block the merge, warnings do not).

Process skills in tools/skills/: koine-line, koine-record,
koine-plan-change, koine-impl-pr, koine-review, koine-handoff.

Stage gate items 1-5 were checked against existing receipts at this
commit; see progress/history/koine/ for the records.
```

## 负责人的决定

- **OD-D67**（见 [`koine/0.1/A02/T01` 关闭记录](2026-11-24-a02-t01-close.md#负责人的决定)）：预留行关闭之后，协调会话核对第 1–5 项，再请负责人授权标签。
- **OD-D68**：负责人 2026-11-24（America/Los_Angeles；2026-11-25T03:26Z）在协调会话中以问题工具作答：题面列出上面第 1–5 项的核对结果与门所在的提交，附标签说明全文；选“授权，照这份说明打 (Recommended)”，另两项为“授权，但说明要改”“先不打”。题面与回答在项目组工件目录 `koine-01/gate-0.1/owner-answers-od-d68.json`。编号是 OD-D67 之后的空号。

## 之后

- 0.2 按 [koine 交付计划](../../../plans/koine.md#版本)“版本”一节的滚动实例化另行实例化：从[目标全集](../../../plans/koine-target-scope.md)中 0.2 的代码建立里程碑与任务行，实例化的计划变更经负责人批准后合并。
- 0.1 的发现登记中仍为 OPEN 的条目，在 0.2 实例化时纳入或另定承接。

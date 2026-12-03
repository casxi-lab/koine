---
kind: checkpoint
date: 2026-12-02
tag: casxi-build@v0.2.0
commit: casxi-build@ec6f2b6
---

# 检查点记录：koine v0.2.0（阶段门）

- 日期：2026-12-02（America/Los_Angeles；远端操作与读数写 UTC）。核对由协调会话“Koine 0.2”进行（OD-D164）：只核对已有收据，另做门规定的第 2 项的一次回放与第 3 项的规则集回读；核对与打标签不是任务。负责人在会话中看过核对结果与标签说明之后，授权打标签（OD-D166，见“负责人的决定”）。
- 标签：koine 注释标签 `v0.2.0`，标签对象 `c97a062d`，指向 main 的合并提交 `ec6f2b64`（koine#838，`koine/0.2/A01/T02` 的关闭记录，2026-12-03T05:41:13Z 合并），2026-12-03T06:38:47Z 推送；回读 `git ls-remote` 与 `git/tags/c97a062d` 一致，说明与负责人授权的全文逐字节相同。授权依据为 [koine 交付计划](../../../plans/koine.md#版本)“版本”一节的“标签”一条与阶段门第 8 项。
- 依据：[0.2 阶段计划](../../../plans/koine-0.2.md#阶段门)的阶段门八项。YAML 头的 `tag` 与 `commit` 照抽取器的仓库键写作 `casxi-build`（即 koine），同 0.1 的[检查点记录](2026-11-24-checkpoint-v0.1.0.md)。原始输出在项目组工件目录 `koine-02/gate-0.2/`（第 1 项的核对脚本与输出、push 运行的 JSON 与日志、规则集回读、两次回放的输出与所钉的提交、标签说明与回读；不入库）。

## 阶段门核对

门所在的提交是 main@`ec6f2b64`（koine#838，`koine/0.2/A01/T02` 的关闭记录，2026-12-03T05:41:13Z 合并；核对时 main 的头）。

1. **任务。** [0.2 阶段状态](../../projects/koine-0.2.md)在 `ec6f2b64` 上：5 个里程碑、11 个任务（含 2026-11-25 两次计划变更新建的 `koine/0.2/C00/T00` 与 `koine/0.2/A01/T03`，之后没有新建的）都是 COMPLETE / PASS，最后关闭的是 `koine/0.2/A01/T02`（[关闭](2026-12-02-a01-t02-close.md)）。预留行追加的 3 个条目（DD-174、DD-175、DD-176）都已 RESOLVED；OPEN 的发现中承接任务列含它的为 0。实例化处置表（[`instantiation-findings.tsv`](../../data/koine-0.2/instantiation-findings.tsv)，SHA-256 仍为 `a5b4ae7a…`）中由 0.2 任务承接的 23 条，逐条在承接任务的记录 `resolves` 中：22 条在原承接任务的开工记录；DD-30 由 `koine/0.2/G01/T00` 与 `koine/0.2/C00/T00` 同承（OD-D83），照两任务同承的读法由后开工的 `koine/0.2/C00/T00` 的[开工记录](2026-12-02-c00-t00-start.md)记入 `resolves`。
2. **用户能力（必读量不高于 0.1 门上的值）。** 在 `ec6f2b64` 上以 `koine/0.2/A01/T01` D4 的回放选项（`npm run -s replay -- --active krepi`），以该提交为开工提交，代码取同一提交的 `atlas/`，其余仓库钉推送程序镜像在 05:52Z 的头（krepi `ff01f416`、kalyx `ef55802b`、kosmo `9ec96822`、kyto `855423c0`，与推送程序同一轮读的头相同），`heavy.sh --short`：krepi 0.1 当时在活动位上的条目 3 个，`krepi/0.1/F03/T00`（IN PROGRESS）、`krepi/0.1/V00/T11`、`krepi/0.1/V08/T00`（PLANNED），必读量依次 1,032,449、1,010,643、976,144 字节，最大值 1,032,449 不超过 1,310,720（OD-D55、OD-D70）。另以 `koine/0.1/A01/T03` D4 的原样运行（`npm run replay`，同一代码与钉法，2026-12-03T05:53:56Z–06:37:22Z，126 个数据包）只记不判：五个项目已关闭的任务 139 个（除外 3 个，开工记录所在提交之前的数据包中没有该任务行），计入的对 1,280，召回读法 A 20.08%（257/1,280）、读法 B 20.00%（256/1,280）；必读量中位数 519,968 字节，最大值 1,367,471 字节（`krepi/0.1/F02/T02`，开工于拆分之前，常读文档 1,313,240 字节）。
3. **组件证据（K03、K04）。** 规则集 [27544034](https://github.com/casxi-lab/koine/rules/27544034) 于 2026-12-03T05:44:36Z 回读：`enforcement: active`，`bypass_actors: []`，规则 `deletion`、`non_fast_forward`、`required_status_checks`（strict，必过检查 `check` 与 `extractor`），`updated_at` 仍为 2026-11-25T02:36:25Z；与 `koine/0.2/A00/T01` 关闭时的回读逐字节相同（SHA-256 `4b2b1c08…`）。`ec6f2b64` 的 push 运行 [47044391209](https://github.com/casxi-lab/koine/actions/runs/47044391209)：作业 `check`（144040435960）与 `extractor`（144040436217）都 success；`extractor` 中步骤“抽取器”运行 K03 的比较（登记表 5 行、warning 5 条，登记表之外的 warning 0、过期登记 0、未定义的发现 0），步骤“两个解析器的比较”运行 K04（19 项中不同的 0 项）。被挡住的探测 PR：`koine/0.2/A00/T00` 的[关闭记录](2026-11-25-a00-t00-close.md)中 koine#687（运行 [45758281330](https://github.com/casxi-lab/koine/actions/runs/45758281330)，作业 `extractor` 因 1 条未登记的 warning 失败），`koine/0.2/A00/T01` 的[关闭记录](2026-11-28-a00-t01-close.md)中 koine#744（运行 [46221296579](https://github.com/casxi-lab/koine/actions/runs/46221296579)，作业 `extractor` 因比较中 1 项不同失败）。
4. **抽取器的诊断与引文的检查。** 第 3 项的作业 `extractor` 读 `ec6f2b64`：抽取器退出码 0，error 0；warning 5 条，都是登记表中的 `repo-missing`（私有仓库缺席，DD-116）。作业 `check` 的 check-docs PASS：`citations_unlisted=0`、`citations_stale=0`（已知清单 1,370 行）；已知清单中 `dd` 为 DD-30 的 18 行都在历史记录与 ADR（`group` 为 `record`），在现行页上的为 0。
5. **语料：D03、D04。** 同一 check-docs 对五个当前阶段状态页执行 `scripts/check_krepi_stages.py` 的状态行与“下一步”检查，通过；`ec6f2b64` 上过渡常量 `UNREWRITTEN_STATUS_PAGES` 为空。每页所在的批：kalyx、kosmo、kyto 与 koine 的页见 `koine/0.2/G01/T00` 的[关闭记录](2026-12-01-g01-t00-close.md#每页所在的批)，krepi 0.1 的页见 `koine/0.2/C00/T00` 的[关闭记录](2026-12-02-c00-t00-close.md#每页所在的批)。
6. **语料：D06。** [ADR-0071](../../../docs/decisions/0071-koine-krepi-ledger-retirement.md)（`koine/0.2/G00/T01`）定 [krepi 旧编号对照](../../../plans/krepi-id-migration.md)的生命周期为 `reference`，不是 `frozen`；目标全集 D06 的写法由同一 PR（koine#762）改写。退役提交 `23d0c655` 之后改它的只有 `8dd8217a`（`koine/0.2/C00/T00` 批 2 的引文钉提交，只改写法），`scripts/check_krepi_stages.py` 的核对通过。读法表 krepi 一列 TS-06 一格写迁移对照读作该次计划变更的历史记录。
7. **语料：D05。** [ADR-0066](../../../docs/decisions/0066-koine-page-split-review.md)（`koine/0.2/G00/T00`）记负责人定“拆”（OD-D74）；按它新建的 `koine/0.2/C00/T00` COMPLETE。拆出的页在 K04 的比较项之内：第 3 项的比较中 `stage-milestones` 61、`stage-tasks` 237 两侧相同，其中 krepi 0.1 的 19 个里程碑与 94 个任务只在里程碑页上。
8. **标签。** 第 1–7 项满足之后，经负责人授权打在第 2–4 项所用的 `ec6f2b64`；说明写明 0.2 交付的规则、检查、语料与工具，不写“已验证”。标签不移动、不删除。说明全文见下。

八项都满足：koine 0.2 关闭。

## 标签说明（与 koine 标签相同）

```text
koine 0.2.0

The second stage of koine: two more merge gates, decisions on the
structure of the corpus, the rewrite of the current status pages under
them, and fixes to the tools that read the corpus.

Rules (decision records in docs/decisions/):
- ADR-0066: the krepi 0.1 stage plan and status page split by
  milestone; the line count and the context list reviewed.
- ADR-0070: line citations pin a commit and check-docs checks them;
  the reassignment of the assignee column.
- ADR-0071: the krepi ID ledger retired in place (reference, no more
  appends); plan changes live only in history records.
- ADR-0073: size limits of records; findings graded high, medium, low.
- For later versions: ADR-0074 (0.3 is the data layer) and ADR-0072
  (the atlas control console, now planned for 0.4).

Checks on main (ruleset 27544034, required jobs check and extractor):
- extractor: a warning-level diagnostic blocks the merge unless it is
  registered in extractor-warnings.tsv with a finding (K03); the
  Python checks and the extractor compare 19 items on the same commit
  (K04, npm run ci-compare).
- check: check-docs checks unpinned line citations against
  citations-known.tsv and fails records over 16 KiB;
  scripts/check_krepi_stages.py derives the milestone rows and checks
  the next-step lists of the current status pages;
  scripts/check_metadata.py reads its kinds, keys and enums from
  docs/governance/metadata.md.
- The Actions settings of this repository allow only the SHA-pinned
  actions of its two workflows.

Corpus: the krepi 0.1 plan and status pages split into index pages and
19 milestone pages each; the status rows and next steps of the five
current status pages rewritten; line citations on current pages
pinned to commits; the krepi ID ledger retired in place.

Tools (atlas/, see atlas/README.md): seven reading fixes in the
extractor and the site; metadata enums read from metadata.md; a slice
no longer loses the sections of the context entries it truncates, and
reads pinned citations; command exit codes; npm run replay -- --active
for the must-read of active entries; search text within a budget; the
extractor, the slice and the task page read split stage pages; deep
links into long documents land on their heading.

Stage gate items 1-7 were checked against existing receipts at this
commit, with the replay and the ruleset readback the gate prescribes;
see progress/history/koine/ for the records.
```

## 负责人的决定

- **OD-D164**（见 [`koine/0.2/A01/T02` 关闭记录](2026-12-02-a01-t02-close.md#负责人的决定)）：预留行关闭之后，协调会话核对第 1–7 项，再请负责人授权标签。
- **OD-D166**：负责人 2026-12-02（America/Los_Angeles；2026-12-03T06:3xZ）在协调会话中以问题工具作答：题面列出上面第 1–7 项的核对结果与门所在的提交，附标签说明全文；选“授权，照这份说明打 (Recommended)”，另两项为“授权，但说明要改”“先不打”。题面与回答在项目组工件目录 `koine-02/gate-0.2/owner-answers-od-d166.json`。

## 之后

- 0.3 按 [koine 交付计划](../../../plans/koine.md#版本)“版本”一节的滚动实例化另行实例化：从[目标全集](../../../plans/koine-target-scope.md)中 0.3 的代码建立里程碑与任务行（数据层，ADR-0074），实例化的计划变更经负责人批准后合并。
- 0.2 的发现登记中仍为 OPEN 的条目，在 0.3 实例化时纳入或另定承接。

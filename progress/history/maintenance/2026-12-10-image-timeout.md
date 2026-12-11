---
kind: maintenance
date: 2026-12-10
resolves: [OD-D443, DD-299]
---

# 2026-12-10：镜像作业 `image` 的时限提到 35 分钟（OD-D443，DD-299）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D443（见[负责人的决定](#负责人的决定)）：开维护 PR，照 OD-D327 派，写作 1 + 复核 1；不对应任务行，不占活动位，不计入任何预算，检查与审查都过之后由项目会话合并；不写 ADR。先例：[OD-D437 的维护记录](2026-12-10-image-concurrency.md)、[OD-D429 的维护记录](2026-12-10-krino-label.md)。同一 PR 照 OD-D437 在前者末尾追加一节，凭项目会话的回读处置 DD-295。
- 执行：作者代理 1 名，分支 `koine/maint-image-timeout`，从 koine@`4c793c27`（koine#1123 的合并）建，先用 Skill 工具调用 `koine-line` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-image-timeout/`（不入库，下称工件目录）。

## 问题

- **DD-299**（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)，koine#1123 的[维护记录](2026-12-10-image-concurrency.md#发现)登记，koine@4c793c27:progress/history/maintenance/2026-12-10-image-concurrency.md:68）：作业 `image` 的时限是 25 分钟，即 1,500 s（koine@4c793c27:.github/workflows/atlas-image.yml:30），vitest 在其中不分片（koine@4c793c27:.github/workflows/atlas-image.yml:58–59）。
- 读数：main 上 koine@`f9a91fda`、`0cacad75`、`b0a5c84d`、`3fa244d3` 四次推送运行，该作业用时 1,256–1,342 s，余量约 160–240 s；koine#1123 的 PR 运行 48684033863 用时 1,299 s；“Extractor and site unit tests”一步在 koine@`3fa244d3` 的运行中 1,174 s、在 koine#1123 的运行中 1,203 s（复核 1 的读数，项目组工件目录 `koine-03/maint-image-concurrency/reviewer/image-job-durations.txt`，SHA-256 `4660a8b6865fc6875022df06d1aab18c01b381c6d6e80573b2218b64ae598abd`；`image-job-steps.txt`，SHA-256 `369613e610dd4347bd6e50daa4c48c9c2f5886ae5f6c2415140a70ef1246b112`；两步所属的运行以 GET 核过，工件目录 `step-jobs-attribution.tsv`，SHA-256 `3f7e02da18b6f07276370b49713bd8368ceede22c775990ed3aa9643e61d992d`）。其后 koine#1123 的合并 koine@`4c793c27` 在 main 上的运行 48691942919，作业 1,105 s，vitest 一步 1,002 s（回读的 `jobs.json`，见该记录[追加的一节](2026-12-10-image-concurrency.md#追加dd-295-的回读2026-12-10)）。
- 至今没有超时过；超时的那次合并提交没有自己的镜像，与 DD-295 同一后果；ADR-0086 的复核条件只看作业 `check`，管不到它。

## 负责人的决定

- **OD-D443**：koine#1122 合并（koine@`2030ed36`）、koine#1123 复核改正并推送（head koine@`38148cdd`）之后，项目会话“Koine 0.3 [3feee0]”以问题工具问一组三题（OD-D441–OD-D443），第 3 题 DD-299 怎样处置。选项：(1)“维护 PR 时限提到 35 分钟”（推荐）：只改一行与头注，余量约 13 分钟；写作 1 + 复核 1，不占活动位、不计预算；代价是卡住的运行最多多占 10 分钟 runner。(2)“改镜像工作流中 vitest 的跑法”：分片，或不再在镜像作业中跑、改依赖 `check` 的结果；代价是改“发布经过测试的镜像”的含义，要另作设计与审查。(3)“维持现状，超时时再问”：代价是那次合并提交没有镜像，要重跑。回答选 (1)；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d441.json`（第 3 题），SHA-256 `2660cac403991ababa61df4f300dec694ae8e34b59865751db05834af2a8e369`，`answered_before` 2026-12-11T01:38:45Z；题面导言同目录 `questions-od-d441.md`，SHA-256 `80b6f25cca9f6c02f1eb6eebc495e4de8cd82902c91d59a89ce665d66a8fb3c2`。第 1、2 题 OD-D441、OD-D442 不在本 PR 登记。

## 改法

- `.github/workflows/atlas-image.yml`：作业 `image` 的 `timeout-minutes` 由 25 改 35（2,100 s）；上面最长的读数 1,342 s 之下余量 758 s，约 13 分钟。头注末尾加一句（英文，同该文件）：时限给不分片的全量 vitest 留余量（DD-299、OD-D443）。
- 别的不改：用 `atlas/` 锁定的 `yaml` 包（2.9.1）解析改前改后两份文件，只有 `jobs.image.timeout-minutes` 不同（工件目录 `yaml-compare.txt`）。vitest 的跑法、`concurrency`、触发路径与权限照旧；ADR-0086 的复核条件不改。
- 检索 `atlas/README.md`、`atlas/deploy/README.md`、`docs/`、`CONTRIBUTING.md`、`plans/koine-0.3.md` 与 `atlas/tests/`：没有写这个作业时限的句子，也没有读它的测试，都不改。
- [koine 0.3 状态](../../projects/koine-0.3.md)：“已决定”按编号加 OD-D443 一行，记入本记录；DD-299 一行改 RESOLVED，移到“已处置”，“建议归属”末尾写本记录的处置；DD-295 一行同样改 RESOLVED、移到“已处置”，凭的是 [OD-D437 的维护记录](2026-12-10-image-concurrency.md)追加的一节。

## 检查

在 koine@`61766bfd` 上运行，重任务经 `heavy.sh --short`，日志在工件目录 `checks-61766bfd/` 与工件目录根：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck`、`native:build` | 通过 |
| 工作流的语法 | `actionlint` 本机没有，NOT RUN；`yaml` 包读改前改后两份文件都没有错误与警告，只有 `jobs.image.timeout-minutes` 不同（25、35） |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录与状态页没有诊断，OD-D437 的维护记录只有 `record-size`（13,700 字节，info）；OD-D443 为 decided、决定者为本记录、不带任务；DD-295、DD-299 为 resolved |
| `ci-extract`：克隆中以 main 的 koine@`4c793c27` 为第一父合本分支（模拟合并 `59e299c0`） | 通过，warning 5 条与登记表相符 |
| merge-tree | 对 main 与 koine#1125 无冲突；对 koine#1124 在状态页“已处置”表末冲突一处（两边都在 DD-291 之后加行），见 PR 正文 |

没有读这个作业时限的测试（见[改法](#改法)）；`atlas/` 不改，全量 vitest 不在本机跑。其后的提交只改本记录。

koine#1124 合并（koine@`87c127ea`）之后，项目会话把 main 合进分支（koine@`c39c1ae5`），状态页三处冲突照编号两边各取：“已决定”OD-D443 在 OD-D446 之前；发现登记去掉 OPEN 的 DD-299、留 DD-300、DD-301；“已处置”依次为 DD-290、DD-295、DD-299。在该提交上重跑 diff-check、typecheck、`--worktree` 数据包（error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0）、merge-tree 与 `ci-extract`，都过（工件目录 `checks-coord/c39c1ae5/`）。koine#1128 合并（koine@`87fe0e25`）之后又合进 main（koine@`37dc00e7`，没有冲突），同一组检查重跑都过（`checks-coord/37dc00e7/`）；其后只改本记录。

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`29d0d6f2`，结论“改后可合并”：时限一行与头注合 OD-D443（`yaml` 包比对只有 `jobs.image.timeout-minutes` 不同），2,100 s 对最长读数 1,342 s 余 758 s，`check` 的 20 分钟与 ADR-0086 都不受牵动；以 GET 重读运行 48691942919 与作业 149669311606，四份原始文件与回读逐字节相同，追加一节覆盖“DD-295 的处置”所列各项；无高、中，低 3；重做的 `--worktree` 数据包、`ci-extract` 与 merge-tree 都与本记录相符，无须负责人定。报告在工件目录 `reviewer/report.md`，SHA-256 `10020825d2b0ed29e5f7d2e375cf0eae1b69560cb950706293c9b746a37f1b69`。处置：低 1–3 照改：低 1 把 koine#1123 记录追加一节中“末三行”改为“末四行”，低 2 把写作者交回的归属观察写成[发现](#发现)一节的（低）行，低 3 在[告知](#告知)补“触发它的”，PR 正文同改。照 OD-D443 不另派核对。

## 发现

- （低）koine#1123 的维护记录（koine@4c793c27:progress/history/maintenance/2026-12-10-image-concurrency.md:68）与状态页 DD-299 一行的“发现”格，把“Extractor and site unit tests”一步的 1,174 s 也归到 koine#1123 的运行。以 GET 核对：1,174 s 是 main 上 koine@`3fa244d3` 的运行 48676153514（作业 149614603101）；koine#1123 的 PR 运行 48684033863（作业 149641999794）为 1,203 s（工件目录 `step-jobs-attribution.tsv`，SHA-256 `3f7e02da18b6f07276370b49713bd8368ceede22c775990ed3aa9643e61d992d`）。两处是已合并的原文，不改；本记录“问题”一节按核对后的归属写。

## 告知

本 PR 改共享页面 `progress/projects/koine-0.3.md`（“已决定”加 OD-D443 一行，DD-295、DD-299 两行改 RESOLVED、移到“已处置”）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：各项目正在写的记录不受影响；合并之后 main 上镜像作业的时限为 35 分钟，每个触发它的合并提交照旧有自己的镜像。

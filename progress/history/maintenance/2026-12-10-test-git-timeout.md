---
kind: maintenance
date: 2026-12-10
findings: [DD-303, DD-304]
resolves: [OD-D441, DD-297]
---

# 2026-12-10：测试助手经 stdin 调的 git 加时限（OD-D441，DD-297）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D441（见[负责人的决定](#负责人的决定)）：开维护 PR，照 OD-D327 派，写作 1 + 复核 1；不对应任务行，不占活动位，不计入任何预算，检查与审查都过之后由项目会话合并；不写 ADR。先例：[OD-D429 的维护记录](2026-12-10-krino-label.md)、[OD-D437 的维护记录](2026-12-10-image-concurrency.md)。
- 执行：作者代理 1 名，分支 `koine/maint-test-git-timeout`，从 koine@`4c793c27`（koine#1123 的合并）建，先用 Skill 工具调用 `koine-line` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-test-git-timeout/`（不入库，下称工件目录）。

## 问题

- **DD-297**（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)，koine#1122 的[维护记录](2026-12-10-krino-label.md#发现)登记）：`atlas/tests/lib/ledger-branch.ts` 的 `run` 以 `execFileSync` 调 git、经 stdin 喂数据，不带 `timeout`（koine@4c793c27:atlas/tests/lib/ledger-branch.ts:46–47，`hash-object -w --stdin` 在 `:58`）；`atlas/tests/ledger/review.test.ts` 的 `gitIn` 同样（koine@4c793c27:atlas/tests/ledger/review.test.ts:50，用在 `:123`–`:128`）。同步的子进程阻塞 worker 的事件循环，用例的时限是这个循环中的计时器，子进程不结束它就不触发：koine#1122 的一轮全跑中，`git hash-object -w --stdin` 停了 25 分钟，该例 300 s 的时限（koine@4c793c27:atlas/tests/ledger/read-export-gate.test.ts:19）没有触发，只能人手结束。同源的第一次见 `koine/0.3/A04/T01` [关闭记录](../koine/2026-12-09-a04-t01-close.md) 的（低）一行。
- 用到这两个助手的各例的时限：vitest 的 `testTimeout` 60 s、`hookTimeout` 120 s（koine@4c793c27:atlas/vitest.config.ts:21、`:23`）；`review.test.ts` 的 `LIMIT` 60 s（koine@4c793c27:atlas/tests/ledger/review.test.ts:37）；经 `tests/ledger/fixture-read.ts` 的 `exportAt` 用到 `commitBranch` 的各文件中，`read-export.test.ts` 120 s（koine@4c793c27:atlas/tests/ledger/read-export.test.ts:20），其余 300 s。最短的是 60 s。

## 负责人的决定

- **OD-D441**：koine#1122 合并（koine@`2030ed36`）、koine#1123 复核改正并推送（head koine@`38148cdd`）之后，项目会话“Koine 0.3 [3feee0]”以问题工具问三题（OD-D441–OD-D443），第 1 题：“DD-297：并行全跑 vitest 时，ledger 测试经 execFileSync 调的 git 子进程可能挂起（koine#1122 的一轮停了 25 分钟，只能人手结束），该例 300 s 的时限不触发。只是测试代码。怎么处置？”选项：(1)“维护 PR 加 timeout”（推荐）：给 `atlas/tests/lib/ledger-branch.ts` 的 `run` 与 `review.test.ts` 的 `gitIn` 加 `timeout`，卡住的子进程在该例时限内报错；写作 1 + 复核 1，不占活动位、不计预算，CI 跑全量 vitest；代价是多一个 PR。(2)“留给后续任务承接”：由下一个改 `atlas/tests/ledger/` 的任务承接；代价是现在没有排到这样的任务，其间本机全跑仍可能停住。(3)“维持现状”：遇到再人手结束子进程，DD-297 留 OPEN。回答选 (1)；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d441.json`（第 1 题），SHA-256 `2660cac403991ababa61df4f300dec694ae8e34b59865751db05834af2a8e369`，`answered_before` 2026-12-11T01:38:45Z；题面导言同目录 `questions-od-d441.md`，SHA-256 `80b6f25cca9f6c02f1eb6eebc495e4de8cd82902c91d59a89ce665d66a8fb3c2`。第 2、3 题（OD-D442、OD-D443）不在本记录登记。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/tests/lib/ledger-branch.ts` | 新增常量 `GIT_TIMEOUT_MS`（20 s）、错误类 `GitTimeoutError` 与函数 `gitSync`：以 `execFileSync` 调 git，带 `timeout` 与 `killSignal: 'SIGKILL'`；超时（`ETIMEDOUT`）时抛出 `GitTimeoutError`，消息写命令、目录、stdin 的字节数与时限，原错误作 `cause`，其余错误照旧抛出。`run` 改经 `gitSync`。`commitBranch` 读分支头的 `rev-parse` 失败时照旧当作没有分支，`GitTimeoutError` 则照抛：否则加上的时限到时，这一处会把它吞掉、当作没有分支。头注加一句 |
| `atlas/tests/ledger/review.test.ts` | `gitIn` 改经 `gitSync`（同一常量、同一错误），目录作为 `cwd` 传入、不再写 `-C <dir>`，使错误消息写出 git 实际运行的目录（它的 `hash-object`、`mktree`、`commit-tree` 都在同一个裸库中运行，`-C` 与 `cwd` 对它们等价），加两行注释；`git` 等其他助手不改 |
| `atlas/tests/lib/ledger-branch.test.ts`（新） | 两例：`git hash-object -w --stdin` 的 `GIT_TRACE` 指向无人读的 FIFO，git 打开它时阻塞、不耗 CPU，以 1 s 的时限调 `gitSync`，约 1 s 抛出 `GitTimeoutError`，消息照实写出命令；正常结束的命令照旧返回输出，失败的命令照旧抛出它自己的错误 |
| 不改的 | 产品代码；`atlas/tests/` 中的其他助手 |

时限取 20 s：在用到这两个助手的各例最短的时限 60 s 之下，给该例此前已用的时间留 40 s；又远大于正常用时：以记时的 git 包装在本机并行跑用到它们的 8 个测试文件（改前的代码），`run` 所调的几种命令 1,971 次，中位 20.9 ms、最长 125.7 ms，`gitIn` 的 93 次，中位 22.3 ms、最长 57.5 ms（工件目录 `timing/summary.txt`）。时限到时 `execFileSync` 自己的错误只写 `spawnSync git ETIMEDOUT`，所以另抛写明命令的错误；`SIGKILL` 不能被捕获或忽略。`SIGKILL` 只结束 git 本身、不结束它起的孙进程，本 PR 所调的几条都是不起子进程的内建命令，它也使 git 来不及删锁文件，之后同一临时库的写入会立即报错、不会挂起。

## 检查

vitest 全跑与演示在合 main 之前做：全跑在第一个提交 koine@`29eacf32` 上，其余在 koine@`a2b89c74` 上（日志在工件目录 `29eacf32/`、`a2b89c74/`）；合 main（koine@`e36bbcf7`）并照复核改正之后，下表其余各项在 koine@`87dc1740` 上重做；koine#1126 合并（koine@`68d77f19`）之后再合 main（koine@`54d455dd`，状态页照编号解三处：OD-D441 在 OD-D443 之前，发现登记去掉 OPEN 的 DD-295、DD-297，“已处置”依次为 DD-295、DD-299、DD-297），diff-check、typecheck、`--worktree` 数据包、merge-tree 与 `ci-extract` 重跑都过；其后只改本记录（日志在工件目录 `fix/87dc1740/`）。重任务经 `heavy.sh`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck` | 通过；`native:build` 在合 main 之前通过，main 带来的改动不涉及 `atlas/` |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；状态页与所改的三个测试文件没有诊断，本记录只有 `record-size`（超过 8 KiB）；OD-D441 的决定者为本记录，不带任务；DD-297 读作 RESOLVED，DD-303、DD-304 读作 OPEN |
| 定向 vitest（`LEDGER_NATIVE_REQUIRED=1`，短 TMPDIR）：`tests/lib/ledger-branch.test.ts`、`tests/ledger/review.test.ts`、经 `commitBranch` 用到 `run` 的 `tests/ledger/read-export-gate.test.ts` | 3 个文件 18 例都通过 |
| 读状态页的 `tests/stages/stages.test.ts` 与新测试 | 94 个通过，超时一例 1,010 ms |
| 演示（工件目录 `demo-block.txt`） | 同一条卡住的 git 照改前 `run` 的调法（不带时限）调用，阻塞到旁边的读者 3 s 后打开 FIFO 才返回，其间 1 s 到期的计时器到 3,024 ms 才触发；带 1 s 时限与 SIGKILL 时 1,002 ms 抛出 `ETIMEDOUT` |
| vitest 全跑（koine@`29eacf32`，`LEDGER_NATIVE_REQUIRED=1`，短 TMPDIR） | 165 个文件中 164 个通过、1 个跳过；2,696 例中 2,693 个通过、3 个跳过、没有失败；356 s，没有挂起 |
| `ci-extract`：自己的克隆中以 main 的 koine@`87fe0e25` 为第一父合本分支（模拟合并 `bf474bf0`） | 通过，warning 5 条与登记表相符 |
| merge-tree（开着的 PR 取 2026-12-11T04:12Z 的 head） | 对 main、koine#1129（`6af0440f`）与 koine#1130（`b87e560e`）无冲突；对 koine#1125（`711b2e5c`）与 koine#1126（`96e74a73`）都在状态页冲突，后合并的一方照编号两边都留：与前者，“已决定”依次 OD-D441、OD-D445、OD-D446，发现登记依次 DD-300–DD-304；与后者，OD-D441 在 OD-D443 之前，发现登记去掉 DD-295、DD-297、DD-299，“已处置”末尾照合入的先后接在 DD-290 之后 |

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`d4071a6f`，结论“改后可合并”：`run` 与 `gitIn` 都经 `gitSync`，合 OD-D441；`commitBranch` 对 `GitTimeoutError` 照抛应留，否则超时会被吞成“没有分支”；高 0、中 1（`worktree.test.ts` 的 `hashOf` 同类，登为 DD-303，本 PR 不改）、低 6，其中低 1 是与 main 的冲突，必改；在 macOS 上以探针核对：超时后 `ETIMEDOUT`、`SIGKILL`、子进程已回收，以假 git 让 `commitBranch` 卡住时，该例以写明命令的 `GitTimeoutError` 失败；独立重做 `--worktree` 数据包、定向 vitest 与模拟合并上的 `ci-extract`，都与本记录相符；PR 的 `check` 在 ubuntu、Node 24 上通过，新测试 1,014 ms；无须负责人定。报告在工件目录 `reviewer/report.md`，SHA-256 `1f776838e635d561143a26e8aee7f336cab5dc79929f3110157c64616fc465fb`。

处置：中 1 登为 DD-303，复核第 5 条顺带看到的 `mkdtempSync` 的目录不删登为 DD-304（见[发现](#发现)），本 PR 都不改；低 1–5 照改：低 1 合 main（koine@`87fe0e25`，含 koine#1124、koine#1128），照编号解状态页的两处冲突，并照现状重写[检查](#检查)的 merge-tree 一行；低 2 `gitIn` 改为把目录作为 `cwd` 传给 `gitSync`、去掉 `-C`（见[改法](#改法)）；低 3 照实写[检查](#检查)一节的导语；低 4 在 OD-D441 一行与本记录的[负责人的决定](#负责人的决定)补 koine#1123 的 head；低 5 在[改法](#改法)加一句 `SIGKILL` 的范围。低 6 不改：复核标为可选，接线已由复核以端到端探针核过。照 OD-D441 不另派核对。

## 发现

- DD-303（中）：`atlas/tests/lib/worktree.test.ts` 的 `hashOf` 以 `execFileSync` 经 stdin 调 `git hash-object --stdin`、不带 `timeout`（`koine@d4071a6f:atlas/tests/lib/worktree.test.ts:100`，用在 `:123`–`:125`），与 DD-297 同类：子进程卡住时该例的时限不触发，整个运行停住。复核 1 的清点：`atlas/` 中经 stdin 调 git 的同步调用只剩这一处；另有 53 处不喂 stdin 的同步 git 调用（15 个测试文件）同样不带时限，至今两次挂起都是 `hash-object -w --stdin`。它不在 OD-D441 点名的 `run` 与 `gitIn` 之中，本 PR 不改。测试代码的缺陷不属 TS-08 的低级（`koine@87fe0e25:docs/governance/task-scoping.md:40`），所以为中。建议归属：改经 `tests/lib/ledger-branch.ts` 的 `gitSync`（同一时限与错误）；承接待项目会话定（维护 PR，或下一个改 `atlas/tests/lib/` 的任务）；不是抽取器缺陷，不归预留行。
- DD-304（中）：`atlas/tests/ledger/` 的三个测试文件以 `mkdtempSync` 建的目录跑完不删，留在 TMPDIR：`read-export-gate.test.ts` 的 `:43`、`:45`，`read-export-sync.test.ts` 的 `:31`、`:141`、`:143`、`:268`，`shadow.test.ts` 的 `:139`、`:166`、`:178`（都在 `koine@87fe0e25:atlas/tests/ledger/` 下）；三个文件的 `afterEach` 只删 `ReadRepo`（如 `koine@87fe0e25:atlas/tests/ledger/read-export-gate.test.ts:21`–`:23`），`shadow.test.ts` 只有 `runEnv` 建的目录由 `done` 删去（`:46`、`:55`）；这三个文件之外没有逐个核（`atlas/tests/` 中另有 20 个文件调 `mkdtempSync`）。复核 1 顺带看到（第 5 条）；测试代码的缺陷不属 TS-08 的低级，所以为中。建议归属：测试在 `afterAll`/`afterEach` 中删去自己建的临时目录；承接待项目会话定；不是抽取器缺陷，不归预留行。本 PR 不改。

## 告知

本 PR 改共享页面 `progress/projects/koine-0.3.md`（“已决定”加 OD-D441 一行，DD-297 一行改 RESOLVED、移到“已处置”）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：各项目正在写的记录不受影响；本 PR 的代码只改 `atlas/tests/`，不改产品代码与数据包。

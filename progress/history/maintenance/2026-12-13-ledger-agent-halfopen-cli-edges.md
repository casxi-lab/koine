---
kind: maintenance
date: 2026-12-13
findings: [DD-341]
resolves: [DD-336, DD-337, DD-321, OD-D522]
---

# 2026-12-13：台账代理答复与拒绝之后关闭连接，写入工具与回退命令的两处边角，导出注释改正（OD-D522，DD-336、DD-337、DD-321）

- 日期/时区：2026-12-13（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D522（见[负责人的决定](#负责人的决定)）：DD-336、DD-337 的修复连同 DD-321 的注释放进一个 `atlas/` 维护 PR，影子期内做完。范围另加 DD-341 第 (1) 种：复核 1 之后负责人选推荐项“并进”，回答文件 `koine-03/owner-answers-koine-20261213T1903Z.json` 第 1 题，SHA-256 `ececf30a5ac0e2b6ea947bdcb6198495f92ecbe9b6073b5c8aea5b95a25d8083`（操作性的回答，不登号）。另：不对应任务行、不占活动位、不计预算；DD-321 归本 PR，由项目会话定；不写 ADR（理由见[改法](#改法)末段）。先例：[OD-D507 的维护记录](2026-12-12-ledger-agent-limit-rollback-peer.md)，另见 [OD-D479](2026-12-11-pusher-timeout.md)。
- 执行：写作者代理 1 名，分支 `koine/maint-ledger-dd336-dd337`，基点 koine@`b5179b32`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；审查与改正见[审查](#审查)；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-ledger-dd336-dd337/`（不入库，下称工件目录）。

## 问题

三条都在状态页的发现登记（中）。DD-336、DD-337 由 koine#1207 的[维护记录](2026-12-12-ledger-agent-limit-rollback-peer.md#发现)登记，DD-321 由 `koine/0.3/C01/T00` [批 1](../koine/2026-12-11-c01-t00-batch1.md#发现)登记。所钉各段到基点未变，只有 `socket.ts` 因 DD-334 的修复移了行。

- **DD-336**：读到请求的换行之后只暂停，读取的监听与缓冲 `buf` 都留在连接上；处理结果、`bad-request` 与 `internal` 的答复都只 `end`，没有计时器（koine@b5179b32:atlas/ledger/agent/socket.ts:185–202）。
- **DD-337**：
  - 按名取 uid 用 `id -u <user>`（koine@b5179b32:atlas/ledger/write/client.ts:20–26）。在基点上 `--` 得本用户自己的 uid（登记没写到：代理的用户若写成 `--`，核对会把负责人自己的进程当作代理），其余读数见[检查](#检查)。
  - 原生模块载入不了时没有捕获（koine@b5179b32:atlas/ledger/write/main.ts:237、koine@b5179b32:atlas/ledger/rollback/main.ts:241）。在基点上，回退命令在读完仓库、导出与下限之后才载入。
- **DD-321**：koine@b5179b32:atlas/ledger/export/repo.ts:9–10 写 GitHub 上 `ledger` 规则集也禁止非快进；规则集的绕过对象是部署密钥一类、模式 `always`，对导出的密钥不起作用。
- **DD-341 第 (1) 种**（本记录登记）：拒绝只 `end` 再读完丢弃，没有计时器（koine@8f7e4c21:atlas/ledger/agent/socket.ts:112–117）；复核 1 的探针在 koine@`eb9f8090` 上：被拒后半开或一直写的对端 3 s 后连接仍在，一直写的被读入又丢掉 30.6 MiB。

## 负责人的决定

- **OD-D522**：接手之后的第一轮问题（OD-D519–OD-D522）第 4 题，选推荐项“影子期内做完”：现在派写作（OD-D327）；合并后再装、改钉镜像，都在切换 PR 合并之前做完。回答文件 `koine-03/owner-answers-od-d519.json`（SHA-256 `898ec8886603df5a2aa32f0e92f3b0e7f4d27d7932d23f5860bec2fadada57f1`，`answered_before` 2026-12-13T10:18:27Z；题面导言同目录 `questions-od-d519.md`，`53b569b1…`）。本记录把它登进“已决定”。
- **OD-D515、OD-D516**（回答文件 `koine-03/owner-answers-od-d515.json`）定合并之后用 `08-reinstall.sh` 再装、镜像照 homelab#224 的先例改钉到同一提交；两号由 `koine/0.3/C01/T00` 的 DD-332 计划变更登记，本记录只引用。本 PR 不部署，不碰已装的代理与小助手（见[后续](#后续)）。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/ledger/agent/socket.ts` | `serve` 读到换行即移除读取的监听、暂停、取出该行并清空 `buf`，再处理。答复（含 `bad-request`、`internal`、`too-large`）与拒绝（改正 1，DD-341 第 (1) 种）都经 `endThenClose`：写出（`end` 的回调）后 1 s 由计时器 `destroy`，连接先关则清掉；拒绝后仍读完丢弃。DD-334 的 `TOO_LARGE_CLOSE_MS` 改名 `ANSWER_CLOSE_MS`，仍 1 s。头注改写 |
| `atlas/tests/ledger/agent-socket.test.ts` | DD-336 一例：两个半开的对端（1 MiB 的合法请求、不是 JSON 的一行）读到完整的答复行，5 s 内连接都被关、读取的监听已移除。DD-341 一例：两个被拒的对端（半开、一直写）读到 `peer-uid`，处理器没收到请求，5 s 内都被关。`within`、`CLOSED_WITHIN` 提到文件级 |
| `atlas/ledger/write/client.ts` | `uidOf` 改用 `id -u -- <user>`，`id` 的标准错误不传出，答的不是整数为 `NoSuchUser`。新 `NativeUnavailable` 与 `peerReading(load)`：载入原生模块，载入不了时说明首行与 `npm run -s native:build` |
| `atlas/ledger/write/main.ts` | `agentOptions` 经 `peerReading` 载入（注入的 `readPeer` 也经它）；载入不了退出 2，一行说明，不打用法；头注的退出码 |
| `atlas/ledger/rollback/main.ts` | `--submit` 时，在用法核对之后、读仓库之前经 `peerReading` 载入；载入不了退出 2；`submit` 不给 `readPeer` 时也经它；头注 |
| `atlas/tests/ledger/write.test.ts` | DD-337 两例。（1）`-n`、`--` 为 `NoSuchUser`，经工具退出 2；另一个进程中 `-x` 的标准错误为空，`id` 答非数为“no uid”。（2）模块路径不存在：预演与 `--write` 都退出 2，一行说明、没有栈，什么也没发 |
| `atlas/tests/ledger/rollback.test.ts` | 文件级 `vi.mock` 给 `loadPeercred` 换路径（设了 `native.missing` 时）或替身（设了 `native.standIn` 时；改正 2，M-5 一例的末行）；DD-337 一例：回退已合并的仓库与替身代理，退出 2，一行说明，替身什么也没收到 |
| `atlas/ledger/export/repo.ts` | 头注 :9–10 改为：只有导出自己的推送形式挡非快进，规则集对导出的密钥不兜底 |
| `atlas/README.md` | 守卫与代理一节加 DD-336（`ANSWER_CLOSE_MS`）与 DD-341 的两种，用例清单同改；写入工具的 socket 一条与回退第 2 步加按名取 uid、原生模块与退出码 2；导出的 `repo.ts` 一条加 DD-321 |
| `atlas/deploy/README.md` | 台账代理第 7 步、部署事项第 5 项各加 DD-321 的说明；讲写入工具的一段加原生模块未建为用法错误 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | DD-321、DD-336、DD-337 移到“已处置”，RESOLVED，“建议归属”末尾链接本记录；“已决定”插入 OD-D522；发现登记新登 DD-341，只剩第 (2) 种；别的行不改 |

规则页不改：metadata.md 导出一节（koine@b5179b32:docs/governance/metadata.md:654）与 ADR-0080 决策 19 照实写规则集的绕过，没说它挡导出；取 uid 与退出码只写在 `atlas/README.md`，2 是已有的“用法”码，没有新码。所以不写 ADR。

## 检查

写作者：代码与测试在 koine@`8f7e4c21`，日志在工件目录 `checks/8f7e4c21/`、`checks/before-fix/`（修复前）；数据包、`ci-extract`、两个读者与 `merge-tree` 在 `checks/3732fe17/`（克隆中的模拟，新发现试填作 DD-341）。改正 1（koine@`1a1ccc9a`）照负责人 2026-12-13 的回答（`koine-03/owner-answers-koine-20261213T1123Z.json`，`ab8a46bb…`）只重跑改动所需的定向检查，日志在 `fix-r1/checks/`，改正 2 同、在 `fix-r2/`，整套以 PR 上的 CI 为准。重任务经 `heavy.sh --short`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 没有输出，退出 0 |
| `npm run typecheck` | 退出 0；改正 1、2 在 koine@`1a1ccc9a`、koine@`e80af1c4` 上重跑，都退出 0 |
| `npx vitest run tests/ledger` | 690 例：689 过、1 跳过（`nobody` 一例只在 CI） |
| 同上，在基点上（克隆中） | 686 例：682 过、1 跳过、3 败，都是 `read-export-page-form.test.ts` 负载下超时（DD-297），单跑都过；派单所说的两处已知问题两边都没出现 |
| `npx vitest run tests/records tests/stages tests/links` | 481 例都过 |
| `atlas/deploy` 的 `python3 -m unittest` | 131 例，OK |
| 新用例 4 例在基点的代码上 | 都败。DD-336：`[false, false]`，应为 `[true, true]`（5 s 后仍开着）。写入工具取 uid：`-n` 不抛错。写入工具与回退的模块：`Cannot find module '…/not-built/peercred.node'`，未捕获 |
| 新用例在 head 上 | 4 例都过 |
| `agent-socket`、`write`、`rollback` 三个测试文件 | 改正 1（koine@`1a1ccc9a`）：64 例，63 过、1 跳过。改正 2（koine@`e80af1c4`）：没建模块 58 过、6 跳过，建了 63 过、1 跳过 |
| 改正 1：DD-341 第 (1) 种的新例在基点 koine@`b5179b32` 与 koine@`eb9f8090` 的代码上 | 都败：`[false, false]`，应为 `[true, true]`（5 s 后两条仍开着）；在 koine@`1a1ccc9a` 上过 |
| 改正 2：`image` 作业（不建原生模块），koine@`eb9f8090`、koine@`70e321a9` | 只败 M-5 一例：命令行先载入模块（DD-337），`rollback.test.ts:209` 得 2 不是 3；没建模块的克隆中重现 |
| 探针：`uidOf` 在另一个进程中 | 基点：`-n` 得 NaN，`--` 得 501，`-x` 的标准错误为 `id` 的用法，`id` 答非数得 NaN。head：前三者为 `NoSuchUser`、标准错误为空，后者为“no uid” |
| 探针：原生模块不在时跑命令行（基点在没建模块的克隆中，head 暂移构建） | 基点：写入工具打出栈、退出 1；回退停在“row reads 影子”、退出 3。head：两者都退出 2，只出一行说明 |
| 探针：连接 3 s 后代理还留几条 | 答复后半开：基点 1，koine@`8f7e4c21` 0。拒绝后半开：基点、koine@`8f7e4c21` 1，koine@`1a1ccc9a` 0。答复 2 MiB、对端不读：三处都是 1（见[发现](#发现)）。被拒后一直写（复核 1 的探针）：koine@`1a1ccc9a` 上 0 |
| 三个打包命令预建 | 见[后续](#后续) |
| `--worktree` 数据包 | 新发现定号为 DD-341 之后：error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；历史提交中的占位只得一条 info（`finding-bad-id`）。改正 1、2 各在 head 上重做：五项也都为 0 |
| `ci-extract`（模拟合并，第一父 origin/main） | 抽取器退出 0；warning 5 条，是没克隆的私有库（`repo-missing`），与 `extractor-warnings.tsv` 相合 |
| 第一父的抽取器与推送程序的生成器各以 `--ref` 读 head 与模拟合并 | 第一父 koine@`b5179b32` 与生成器 koine@`2dac712d`（`last-push.json` 的 `generator`）四次都退出 0，error、warning、`gate-*` 都为 0 |
| `git merge-tree` 对 origin/main 与在途 PR（改正 2 在 head 上） | origin/main（koine@`30e2d230`）：干净，五个号各一行。koine#1225、koine#1226、koine#1228：各冲突两块，都是状态页两表末尾的相邻插入，两边都留、按编号排；koine#1229 干净 |
| CI（`check`、`image`、`e2e-smoke`） | 都过（run 号见 PR 正文） |

## 发现

- DD-341（中）：DD-336 修好之后代理仍有两种连接不受时限（写作者的探针）。（1）拒绝之后不计时（见[问题](#问题)）：负责人选并进，改正 1 已改，由本记录处置。（2）答复大于发送缓冲、对端不读时，`end` 的回调不来，关闭计时不起（koine@1a1ccc9a:atlas/ledger/agent/socket.ts:103–108）；不留读到的缓冲，只有负责人的进程碰得到；仍为 OPEN，建议归下一个 `atlas/` 维护 PR。

## 审查

- 复核 1（未参与编写）看 koine@`eb9f8090`：答复之后的关闭计时、按名取 uid 与原生模块的处理及其用例无误，修复前失败的读数属实，三个测试文件与 `--worktree` 数据包在 head 上都过；意见中 1（记录与正文的检查读数停在定号之前）、低 4，结论为改后可合并；建议把 DD-341 第 (1) 种并进本 PR。报告为工件目录 `reviewer/report.md`，SHA-256 `fe19fe8497eb2ccc0ec0a2ef0fdf69a8335698e4b1da8ac5f756eddf52c74bb6`。
- 项目会话的处置：中 1、低 1–4 照改（[检查](#检查)写定号之后的读数，状态页 DD-341 一行写 koine#1224 与所测的提交，README 照“并进”的写法，merge-tree 对在途 PR 重做，告知写清 `--agent-user`）；DD-341 第 (1) 种照负责人的回答并进。
- 改正 1：改正者 1 名（未参与写作与复核），代码、用例与 README 在 koine@`1a1ccc9a`，记录与状态页在其后的提交；派单 `koine-03/takeover-20261206/maint-1224-fixer-prompt.md`（SHA-256 `7ebcc7b2…`），报告为工件目录 `fix-r1/fixer-report.md`。
- 核对 1：未参与编写、复核与改正，看 koine@`70e321a9`：通过，可选低 2 条。`endThenClose` 与拒绝后的关闭无误，新例在基点代码上败、head 上过；中 1、低 1–4 照改，不写 `reviews` 与压缩成立；`agent-socket` 测试、`--worktree` 数据包与 bundle `ae339077…` 复现。报告 `koine-03/maint-ledger-dd336-dd337/verifier/report.md`（`67bcf345…`）。
- 改正 2（未参与写作、复核与核对）：`image` 作业在写作者与改正 1 的 head 上都败，复核与核对读 CI 时它还没跑完；koine@`0244dbcc` 改用例，回退命令不改；koine@`e80af1c4` 与其后的提交照改核对 1 的低 1、低 2。派单 `koine-03/takeover-20261206/maint-1224-fixer2-prompt.md`（`7b5f1084…`），报告 `fix-r2/fixer-report.md`。
- 核对 2：未参与前几轮，看 koine@`12dd41f9`：通过，低 2 条可选。`image` 败因属实；替身只在 M-5 末行，两种环境都到地板，回退命令未改；低 1、低 2 照改，压缩未删证据。报告 `koine-03/maint-ledger-dd336-dd337/verifier2/report.md`（`84273fa1…`）。

## 后续

- **重装（OD-D515）**：合并之后项目会话出重装包（PIN 新的 main 提交，OLD_PIN koine@`2dac712d`，`08-reinstall.sh`），由负责人逐步批准运行，读数存 `koine-03/a05-t03/repin-check/` 新子目录。
- **bundle 的变化**：本机 Node v26.11.0，三个打包命令在 koine@`1a1ccc9a` 上预建（改正 2 不动打包的代码），读数在 `fix-r1/checks/1a1ccc9a/bundles/`；PIN koine@`2dac712d` 上预建的三者与安装包 `expected.sha256` 相同。
  - `ledger-agent.mjs` 为 `ae3390772ab24c36da985b001eb901daa793c371e6db3ff8748e738d5cfe7ac5`，与所装的 `6ccd31f9…` 只差本 PR 的 `serve`、`refuse`、`endThenClose` 与 koine#1216 从过渡常量删去的一项（`fix-r1/checks/1a1ccc9a/agent-bundle-pin-head.diff`）；基点 koine@`b5179b32` 的构建 `8e113693…` 只差后者。
  - `ledger-rebuild.mjs`（`1e66fcdf…`）、`ledger-cwd-helper.mjs`（`d98af5f7…`）与所装的相同。
  - 新的预期值照“重装的步骤”写进安装包。koine#1218 等改 `spec-gate.ts` 的常量，代理的 bundle 还会再变，以重装所用提交上的构建为准。
- **改钉（OD-D516）**：R5 核完后 homelab 改钉到与代理同一提交的镜像 digest，再写 homelab-build 的记录；都要负责人批准。本 PR 不动 `atlas/shared/ledger` 与 `atlas_server`。
- **`koine/0.3/C01/T00` 批 2**：前提核对照新的 PIN 重写 `koine-03/c01-t00/b2-prereq.md` 第 3 节的表。

## 告知

`atlas/` 不在[交付计划](../../../plans/koine.md#用语)“共享页面”之列，本 PR 另改的 [koine 0.3 状态](../../projects/koine-0.3.md)是。照“共享页面的改动”，开 PR、进队之前与合并之后，由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：状态页的改动见[改法](#改法)末行，影响见 PR 正文“Notices”：没建原生模块时，配了代理的写入工具与回退第 2 步以 2 退出；`--agent-user` 的名字照用户名查（以 `-` 开头的也是），查不到或 `id` 答的不是整数时以 2 退出；代理的改动等重装。

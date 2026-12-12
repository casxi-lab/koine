---
kind: maintenance
date: 2026-12-12
findings: [DD-336, DD-337]
resolves: [DD-334, DD-335]
---

# 2026-12-12：台账代理超限后停读并关闭连接，回退命令核对代理的用户（OD-D507，DD-334、DD-335）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D507（见[负责人的决定](#负责人的决定)）：DD-334、DD-335 由一个 `atlas/` 维护 PR 修，照 OD-D327 派，不对应任务行、不计预算，在 `koine/0.3/C01/T00` 批 2 的切换 PR 与 OD-D506 的重装之前合并。另：本 PR 不占活动位（不对应任务行）；不写 ADR（项目会话定，理由见[改法](#改法)末段）。先例：[OD-D479 的维护记录](2026-12-11-pusher-timeout.md)，另见 [OD-D443](2026-12-10-image-timeout.md)、[OD-D441](2026-12-10-test-git-timeout.md) 的维护记录。
- 执行：写作者代理 1 名，分支 `koine/maint-ledger-dd334-dd335`，基点 koine@`b02c4711`（koine#1202 的合并，含 `koine/0.3/A05/T03` 的关闭记录），先用 Skill 工具调用 `koine-line` 与 `koine-record`；复核与改正见[审查](#审查)；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-ledger-dd334-dd335/`（不入库，下称工件目录）。

## 问题

两条都由 `koine/0.3/A05/T03` 的[关闭记录](../koine/2026-12-12-a05-t03-close.md#发现)登记（中），出自 koine#1115 复核 1 低 7 (a)、(b)。所钉的两段在基点上未变（koine@`3fa244d3` 到 koine@`b02c4711` 之间 `atlas/ledger/agent`、`atlas/ledger/rollback`、`atlas/ledger/write` 没有改动）。

- **DD-334**：代理的请求上限 4 MiB，答出 `too-large` 之后既不暂停，也不移除 `data` 监听（koine@b02c4711:atlas/ledger/agent/socket.ts:158–163）。本 PR 的新用例在基点的代码上测得（见[检查](#检查)，Node v26.11.0 与代理所装的 v24.24.0 相同）：对端答复之后再写，只多追加一块，随后因结束之后的写（`ERR_STREAM_WRITE_AFTER_END`）断开，不是登记所写的不断追加；对端半开不动时，连接与已读的缓冲一直留着。修法照建议停读并关闭，只是关闭在答复写出之后 1 s（复核 1 中 1，见[审查](#审查)）。
- **DD-335**：回退命令 `ledger:rollback` 第 2 步用自己的 `ask` 连代理的 socket，连上就发，不读对端（koine@b02c4711:atlas/ledger/rollback/main.ts:207–213）；写入工具在连上之后、发送之前核对对端是代理的用户（DD-203，koine@b02c4711:atlas/ledger/write/client.ts:39–53）。socket 被别的用户的进程占着时，回退事件与作废的草稿会交给不是代理的进程；代理不可达时命令未捕获地退出。

## 负责人的决定

- **OD-D507、OD-D506**：`koine/0.3/A05/T03` 关闭记录复核 1 中 2 之后，项目会话以问题工具一次问两题，都选推荐项；回答文件 `koine-03/owner-answers-od-d506.json`（SHA-256 `9241c51988ff23e6ca657c1640bf6e4bde3cea15331b89d6f0eeddc685521717`，`answered_before` 2026-12-12T18:55:25Z），已由该关闭记录的[负责人的决定](../koine/2026-12-12-a05-t03-close.md#负责人的决定)登记，本记录不重列、不写进 `resolves`。
- OD-D507 定本 PR：一个 `atlas/` 维护 PR，不对应任务行、不计预算。
- OD-D506 定合并之后的重装：在同时含 A05/T03 关闭记录与本修复的 main 提交上，照安装包“重装的步骤”重装台账代理一次；重装不在本 PR，本 PR 不部署，不碰已装的代理与小助手（见[后续](#后续)）。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/ledger/agent/socket.ts` | `serve` 的读取改为具名的 `read`：本块会使缓冲超过上限时，先移除 `read` 监听、暂停流、丢掉缓冲，再写出 `too-large` 一行；写完（`end` 的回调）之后 1 s（`TOO_LARGE_CLOSE_MS`）由计时器 `destroy`，连接先关时清掉计时器。判断与原来等价（追加之前的长度加本块超过上限），只是超限的那一块不再追加。对端一次写出整条超限请求时也读得到答复，此后再写或半开不动的都在 1 s 后关掉。头注加一段 |
| `atlas/tests/ledger/agent-socket.test.ts` | 新 describe “a request over the limit (DD-334)” 三例：对端答复之后再写 8 MiB（答复为 `too-large`，上限之后没有一块再交给代理的读取，代理一侧没有错误，读入的字节小于上限加 1 MiB，连接被关）；对端答复之后半开不动（代理关掉连接）；对端一次写出上限加 1 MiB，裸对端与写入工具的客户端都读到 `too-large`。等关闭的窗口 5 s，大于 1 s 的延时 |
| `atlas/ledger/write/client.ts` | 从 `write/main.ts` 搬来按名取 uid 的函数：`uidOf`（`id -u`，没有该用户时抛 `NoSuchUser`）与 `agentUidOf`（数字照用，否则取用户名的 uid）；头注加一句回退命令也经本客户端 |
| `atlas/ledger/write/main.ts` | `agentOptions` 改用 `agentUidOf`，`NoSuchUser` 照旧报用法错误（退出 2，说明不变）；删去本文件的 `uidOf` |
| `atlas/ledger/rollback/main.ts` | 删去自己的 `ask`，第 2 步经写入工具的 `ask`（`client.ts`）发：连上之后、发送之前读对端，不是代理的用户或读不了即断开、不发（`PeerMismatch`）；代理不答为 `AgentUnreachable`。`SubmitOptions` 加 `agentUid` 与可选的 `readPeer`（不给时从 `PEERCRED_PATH` 载入）。命令行加 `--agent-user`（不给时取 `ATLAS_LEDGER_AGENT_USER`，用户名或 uid），同写入工具；`--submit` 没有代理的用户、该名没有用户、`--agent-user` 不随 `--submit` 都是用法错误（2）。退出码：对端不符或读不了为 4，代理不答为 3（原为未捕获的错误），说明同写入工具；回退已写、作废没写成时说明写出这一点。`rollback()` 加参数 `env`，供测试 |
| `atlas/tests/ledger/rollback.test.ts` | 新 describe “DD-335”三例：替身代理以本进程的用户运行，给别的 uid 时不发、`PeerMismatch`、退出 4，给本进程的 uid 时照旧发出、退出 0（选项与环境变量各一次）；注入的 `readPeer` 读不了或报别的 uid 时不发，三种用法错误；替身答回退、不答作废，或作废那次的对端是别的 uid，说明都以“the rollback was written, the voids were not”开头。原有“下限低于台账”一例补上代理的用户 |
| `atlas/tests/ledger/test-service.test.ts` | 回退一例的 `submit` 补 `agentUid`（测试服务的代理以本进程的用户运行） |
| `atlas/README.md` | “Guards and the ledger agent”加超限一句（答复写出之后 1 s 关闭）与测试一项；“The writing tool”的 socket 一条加回退命令经同一客户端；“Rollback”第 2 步加 `--agent-user`、对端核对、退出码 4 与 3，测试两项 |
| `atlas/deploy/README.md` | 部署事项之后讲写入工具对端核对的一段，加回退命令第 2 步同一核对、同一选项 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | DD-334、DD-335 两行移到“已处置”，RESOLVED，“建议归属”末尾链接本记录；发现登记新登 DD-336、DD-337（见[发现](#发现)）；别的行不改 |

规则页不改：`docs/governance/` 与 ADR 中没有讲回退命令的选项、退出码或写入工具的对端核对的地方（`git grep -n 'ledger:rollback'` 只在 `atlas/`、计划与记录中）；`metadata.md` 页首一段只要求增改种类、键或枚举值时同改，本 PR 不改这些。也因此不写 ADR：ADR-0076 决策 13 只定回退做什么、不定命令行，对端核对是把 DD-203 已定的做法用到第二个客户端。

## 检查

代码与测试定于 koine@`56de04dd`，之后的提交不改 `atlas/`，代码一侧的检查都在它上面跑；数据包、模拟合并与 merge-tree 在 koine@`e9dbfc5a` 上，其后的提交只改本节，最终 head 上重跑的读数见 PR 正文。重任务经 `heavy.sh --short`，TMPDIR 取 Repository 盘根下 `rcT/` 中的短目录（测试服务与 Node v24 拒绝 104 字节以上的 socket 路径），跑完删去；日志在工件目录 `fix-r1/checks/`。写作者在 koine@`c8f5b3a3`（模拟合并 `85aaefee`，第一父 koine@`b02c4711`）上的检查见工件目录 `checks/c8f5b3a3/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`（origin/main 为 koine@`eb5fc8e1`，koine#1201 的合并） | 无输出 |
| `npm run typecheck` | 退出 0 |
| `npx vitest run tests/ledger` | 686 例：685 过、1 跳过（`nobody` 一例只在 CI），没有失败，测试服务 6 例在内；没有计时的偶发，不用另跑 |
| `npx vitest run tests/records tests/stages tests/links` | 481 例都过 |
| DD-334 三例，测试取 head 的，`socket.ts` 取三处（暂换入，跑完恢复）；Node v26.11.0 与代理所装的 v24.24.0（安装包的 tarball） | head：三例都过（各连跑 3 次）。koine@`3dc96393`：新例败（裸对端读到空串，EPIPE），另两例过。基点：新例过，再写一例败（`ERR_STREAM_WRITE_AFTER_END`），半开一例败（5 s 后仍开着）。两个 Node 相同 |
| DD-335 三例在 head 上 | 都过；原两例在基点的代码上都败（写作者，工件目录 `checks/before-fix-2/base/`：替身代理收到了 `op: submit`） |
| 复核 1 的探针（`reviewer/probes/probe-dd334.mts`）在 head 上，两个 Node 各 10 次 | 写入工具的客户端一次写出 6 MiB、裸对端一次写 10 MiB：都 10/10 读到 `too-large`；正好上限的一行照常处理，多一个字符答 `too-large`；半开的超限对端 1.5 s 后已关；上限之后多读 72 KiB，在 Node 的缓冲里 |
| 三个打包命令在 head 上预建 | 见[后续](#后续) |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录只有 `record-size`（info），状态页没有诊断；DD-334、DD-335 读作 resolved，DD-336、DD-337 读作 open |
| `ci-extract`（模拟合并 `bf16112a`，第一父 koine@`eb5fc8e1`） | 抽取器退出 0，error 0；5 条 warning 与登记表相符 |
| 第一父的抽取器（克隆在 koine@`eb5fc8e1`）与推送程序的生成器 koine@`34e02e4b`（`last-push.json` 只读）各以 `--ref` 读 head 与模拟合并 | 四次都退出 0，全为 info（读 head 636 条，读模拟合并 640 条） |
| `git merge-tree` 对 origin/main 与在途的 koine#1200、koine#1204、koine#1208、koine#1209 的 head | 对 origin/main、koine#1208、koine#1209 无冲突；对 koine#1200、koine#1204 各有冲突（状态页 3 块，koine#1204 另有 `progress/data/koine-0.3/README.md` 1 块），块数与不含本 PR 时相同；合并结果中 DD-334–DD-337 各一行，都不在冲突块中 |

## 发现

复核 1 的低 5、低 6 涉及代码，照 TS-08 为中，登进状态页的发现登记（OPEN），本 PR 不改代码；都是改动之前就有，只有负责人的进程碰得到：

- DD-336（中）：代理答复一个合法请求之后，对端读到答复却不结束（半开）时，代理的连接与已读的缓冲（最多 4 MiB）一直留着（koine@3dc96393:atlas/ledger/agent/socket.ts:170–187）；复核 1 的探针在基点与 koine@`3dc96393` 上都是 1 s 后仍有 1 条连接。
- DD-337（中）：原生模块没建时，回退命令与写入工具载入 `peercred` 的错误未被捕获，以 1 退出（koine@3dc96393:atlas/ledger/rollback/main.ts:241、koine@3dc96393:atlas/ledger/write/main.ts:237）；`--agent-user` 经 `id -u <user>` 取 uid（koine@3dc96393:atlas/ledger/write/client.ts:20–26），以 `-` 开头的名字被当作选项、`id` 的 stderr 漏出（核对不符，不会误发）。
- 建议都归下一个 `atlas/` 维护 PR：DD-336 解析之后清空缓冲、答复写出之后加计时器关闭；DD-337 改为 `id -u -- <user>` 并核对结果是整数，未建模块时以用法错误或文档写出的退出码退出。细节见状态页。

## 审查

- 复核 1（未参与编写）看 koine@`3dc96393`：改后可合并（中 1、低 7）。新用例在基点上都败、在 head 上都过（含代理所装的 Node v24.24.0），bundle 读数、数据包与在新 main 上的模拟合并都复现。中 1：代理答出 `too-large` 后立即关闭连接，仍在写请求的对端（写入工具一次写出超限请求）读不到答复、报 EPIPE（基点上读得到）；已照方案 1 改为答复写出后 1 s 再关，并加一次写出超限请求的用例。低 1–7 为记录写法、D5 的提醒与几处改动之前就有的边角。报告为工件目录 `reviewer/report.md`，SHA-256 `968aea46e9d01dfb70cb27777f0770e9d76b44baf34bb6f4c0a607060d4ef71a`。
- 项目会话的处置：
  - 中 1：采纳方案 1（见[改法](#改法)）；本 PR 引入、在本 PR 内改掉，不登发现。
  - 低 1：照改，执行一条不写档位（ADR-0084 决策 21）。
  - 低 2：照改，模拟合并不带 `koine@`，过时的 main 读数换成在新 main 上重做的。
  - 低 3：照改，“依据”一条先照回答写 OD-D507，再另写不占活动位与不写 ADR。
  - 低 4：照改，“后续”加 D5 一句。
  - 低 7：照改，回退“写了回退、作废没写成”补一例。
  - 低 5、低 6：登为 DD-336、DD-337（见[发现](#发现)），本 PR 不改代码。
- 改正：改正者 1 名（未参与写作与复核），照上面的处置改；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/maint-ledger-dd334-dd335-fixer-prompt.md`（SHA-256 `ef8dbdfee13c8d02b2804075e561336d96d3b43afca29ab3489b8ddcb05a5c35`），报告为工件目录 `fix-r1/fixer-report.md`。
- 核对 1：未参与编写、复核与改正，看 koine@`f8acfb0a`：通过。中 1 的改法（新例在 koine@`3dc96393` 上败、在基点与 head 上过，两个 Node 相同；计时器在连接关闭时清掉）、低 1–4、7、DD-336、DD-337 的登记、bundle 读数、数据包与在 main koine@`fa7eaa9c` 上的模拟合并都复现。报告为工件目录 `verifier/report.md`。

## 后续

- **重装（OD-D506）**：本 PR 合并之后，负责人在同时含 A05/T03 关闭记录与本修复的 main 提交上照安装包“重装的步骤”重装一次；读数存 `koine-03/a05-t03/repin-check/`；`koine/0.3/C01/T00` 批 2 的前提核对与部署记录 R1 写所装代理与该 main 提交的构建逐字节相同。
- **bundle 的变化**（本机 Node v26.11.0，照三个打包命令在 head 上预建，工件目录 `fix-r1/checks/56de04dd/bundles-head/`）：与安装包 `expected.sha256`（PIN koine@`3fa244d3`）比，`ledger-rebuild.mjs`、`ledger-cwd-helper.mjs` 相同；`ledger-agent.mjs` 为 `8b1bbcf14c77966e401ba03efc6b32071ac53c541b9cf238bb987abc9015aa65`，与 PIN 的构建只差本 PR 的 `serve`（连同 `TOO_LARGE_CLOSE_MS`）与 koine#1187 从 `UNMIGRATED_PAGES` 删去的一项。仓库中没有固定 bundle 摘要的文件；新的预期值照“重装的步骤”写进安装包。koine#1200 等改 `atlas/extractor/spec-gate.ts` 的常量，重装所用的提交若含它们，代理的 bundle 还会再变，以该提交上的构建为准。
- 回退命令不在任何 bundle 中，以 `tsx` 在会话的 worktree 中运行，合并即生效；它要用原生模块，同写入工具。`koine/0.3/C01/T00` 的 D5 回退演练（koine@3dc96393:progress/history/koine/2026-12-09-c01-t00-start.md:54）会跑第 2 步：合并之后要给 `--agent-user`（测试服务上为 `$(id -u)`），并先 `npm run -s native:build`。
- 镜像的重新固定归 homelab（OD-D439）：本 PR 不动 `atlas/shared/ledger` 与 `atlas_server`。

## 告知

`atlas/` 不在[交付计划](../../../plans/koine.md#用语)“共享页面”所列之中；本 PR 另改的 [koine 0.3 状态](../../projects/koine-0.3.md)是共享页面。照“共享页面的改动”，开 PR 时与进队之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：状态页把 DD-334、DD-335 两行移到“已处置”、新登 DD-336、DD-337；`atlas/ledger` 的行为对各项目只有一处可见：项目切换到台账之后若要回退，第 2 步要给代理的用户（`--agent-user` 或 `ATLAS_LEDGER_AGENT_USER`，同写入工具）。

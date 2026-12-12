---
kind: maintenance
date: 2026-12-12
resolves: [DD-334, DD-335]
---

# 2026-12-12：台账代理超限后停读并关闭连接，回退命令核对代理的用户（OD-D507，DD-334、DD-335）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D507（见[负责人的决定](#负责人的决定)）：DD-334、DD-335 由一个 `atlas/` 维护 PR 修，照 OD-D327 派，不对应任务行，不占活动位，不计入任何预算，在 `koine/0.3/C01/T00` 批 2 的切换 PR 与 OD-D506 的重装之前合并；不写 ADR。先例：[OD-D479 的维护记录](2026-12-11-pusher-timeout.md)，另见 [OD-D443](2026-12-10-image-timeout.md)、[OD-D441](2026-12-10-test-git-timeout.md) 的维护记录。
- 执行：写作者代理 1 名（强档，ADR-0084），分支 `koine/maint-ledger-dd334-dd335`，基点 koine@`b02c4711`（koine#1202 的合并，含 `koine/0.3/A05/T03` 的关闭记录），先用 Skill 工具调用 `koine-line` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-ledger-dd334-dd335/`（不入库，下称工件目录）。

## 问题

两条都由 `koine/0.3/A05/T03` 的[关闭记录](../koine/2026-12-12-a05-t03-close.md#发现)登记（中），出自 koine#1115 复核 1 低 7 (a)、(b)。所钉的两段在基点上未变（koine@`3fa244d3` 到 koine@`b02c4711` 之间 `atlas/ledger/agent`、`atlas/ledger/rollback`、`atlas/ledger/write` 没有改动）。

- **DD-334**：代理的请求上限 4 MiB，答出 `too-large` 之后既不暂停，也不移除 `data` 监听（koine@b02c4711:atlas/ledger/agent/socket.ts:158–163）。本 PR 的新用例在基点的代码上测得（见[检查](#检查)）：对端答复之后再写，下一块仍交给监听、追加进缓冲，再次调用的 `end` 成了结束之后的写（`ERR_STREAM_WRITE_AFTER_END`），连接因这个错误才被 Node 销毁，所以在本机的 Node v26.11.0 与代理所装的 v24.24.0 上都是多追加一块后断开，不是登记所写的不断追加；对端答复之后不写也不关（半开）时，连接与已读的缓冲一直留着。修法与建议相同。
- **DD-335**：回退命令 `ledger:rollback` 第 2 步用自己的 `ask` 连代理的 socket，连上就发，不读对端（koine@b02c4711:atlas/ledger/rollback/main.ts:207–213）；写入工具在连上之后、发送之前核对对端是代理的用户（DD-203，koine@b02c4711:atlas/ledger/write/client.ts:39–53）。路径配错或 socket 被别的用户的进程占着时，回退事件与作废的草稿会交给不是代理的进程。代理不可达时它抛出普通错误，命令不以退出码报，而是未捕获地退出。

## 负责人的决定

- **OD-D507、OD-D506**：`koine/0.3/A05/T03` 关闭记录复核 1 中 2 之后，项目会话以问题工具一次问两题，都选推荐项；回答文件 `koine-03/owner-answers-od-d506.json`（SHA-256 `9241c51988ff23e6ca657c1640bf6e4bde3cea15331b89d6f0eeddc685521717`，`answered_before` 2026-12-12T18:55:25Z），已由该关闭记录的[负责人的决定](../koine/2026-12-12-a05-t03-close.md#负责人的决定)登记，本记录不重列、不写进 `resolves`。
- OD-D507 定本 PR：一个 `atlas/` 维护 PR，不对应任务行、不计预算。
- OD-D506 定合并之后的重装：在同时含 A05/T03 关闭记录与本修复的 main 提交上，照安装包“重装的步骤”重装台账代理一次；重装不在本 PR，本 PR 不部署，不碰已装的代理与小助手（见[后续](#后续)）。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/ledger/agent/socket.ts` | `serve` 的读取改为具名的 `read`：本块会使缓冲超过上限时，先移除 `read` 监听、暂停流、丢掉缓冲，再写出 `too-large` 一行，写完（`end` 的回调）即 `destroy`；判断与原来等价（追加之前的长度加本块超过上限），只是超限的那一块不再追加。答复照旧以一行写出，对端照旧读得到。头注加一句 |
| `atlas/tests/ledger/agent-socket.test.ts` | 新 describe “a request over the limit (DD-334)” 两例：对端答复之后再写 8 MiB，断言答复为 `too-large`、上限之后没有一块再交给代理的读取、代理一侧没有错误、读入的字节小于上限加 1 MiB、连接被关；对端答复之后不写也不关（半开），断言代理在 2 s 内关掉连接 |
| `atlas/ledger/write/client.ts` | 从 `write/main.ts` 搬来按名取 uid 的函数：`uidOf`（`id -u`，没有该用户时抛 `NoSuchUser`）与 `agentUidOf`（数字照用，否则取用户名的 uid）；头注加一句回退命令也经本客户端 |
| `atlas/ledger/write/main.ts` | `agentOptions` 改用 `agentUidOf`，`NoSuchUser` 照旧报用法错误（退出 2，说明不变）；删去本文件的 `uidOf` |
| `atlas/ledger/rollback/main.ts` | 删去自己的 `ask`，第 2 步经写入工具的 `ask`（`client.ts`）发：连上之后、发送之前读对端，不是代理的用户或读不了即断开、不发（`PeerMismatch`）；代理不答为 `AgentUnreachable`。`SubmitOptions` 加 `agentUid`、可选的 `readPeer`（不给时在第一次发送之前从 `PEERCRED_PATH` 载入）。命令行加 `--agent-user`，不给时取 `ATLAS_LEDGER_AGENT_USER`，用户名或 uid，同写入工具；`--submit` 没有代理的用户、或该名没有用户为用法错误（2），`--agent-user` 不随 `--submit` 也是用法错误。退出码：对端不符或读不了为 4，代理不答为 3（原为未捕获的错误），说明同写入工具；回退事件已写、作废没写成时说明写出这一点。`rollback()` 加第三个参数 `env`（默认 `process.env`），供测试 |
| `atlas/tests/ledger/rollback.test.ts` | 新 describe “DD-335”两例：以本进程的用户起一个替身代理，给别的 uid 时不发、`PeerMismatch`、命令退出 4（选项与环境变量各一次），给本进程的 uid 时照旧发出 `rollback`、退出 0（各一次）；以注入的 `readPeer` 测读不了与别的 uid（不需原生模块），以及没有代理的用户、没有该用户、`--agent-user` 不随 `--submit` 三种用法错误。原有“下限低于台账”一例的 `submit` 与命令行补上代理的用户 |
| `atlas/tests/ledger/test-service.test.ts` | 回退一例的 `submit` 补 `agentUid`（测试服务的代理以本进程的用户运行） |
| `atlas/README.md` | “Guards and the ledger agent”加超限一句，测试清单加一项；“The writing tool”的 socket 一条加回退命令经同一客户端；“Rollback”第 2 步的命令行加 `--agent-user`，加对端核对、选项与环境变量、退出码 4 与 3 |
| `atlas/deploy/README.md` | 部署事项之后讲写入工具对端核对的一段，加回退命令第 2 步同一核对、同一选项 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | DD-334、DD-335 两行移到“已处置”，RESOLVED，“建议归属”末尾链接本记录；别的行不改 |

规则页不改：`docs/governance/` 与 ADR 中没有讲回退命令的选项、退出码或写入工具的对端核对的地方（`git grep -n 'ledger:rollback'` 只在 `atlas/`、计划与记录中）；`metadata.md` 页首一段只要求增改种类、键或枚举值时同改，本 PR 不改这些。

## 检查

代码与测试定于 koine@`cb5fa780`，之后的提交不改 `atlas/`。检查在 koine@`c8f5b3a3` 上运行，模拟合并为 koine@`85aaefee`（第一父 koine@`b02c4711`，工件目录的克隆中建）；重任务经 `heavy.sh --short`，TMPDIR 在工件目录下（测试服务一例除外，见表），日志在工件目录 `checks/c8f5b3a3/`；其后的提交只改本记录的“问题”“检查”与“后续”三节，最终 head 上重跑的检查见 PR 正文：

| 检查 | 结果 |
| --- | --- |
| `git diff --check b02c4711...HEAD` | 无输出 |
| `npm run typecheck` | 退出 0 |
| `npx vitest run tests/ledger` | 684 例：679 过、1 跳过（`nobody` 一例只在 CI）、4 败；败的 4 例都在 `test-service.test.ts`，测试服务拒绝 104 字节以上的 socket 路径，工件目录下的 TMPDIR 太长。该文件以 Repository 盘根下 `rcT/` 中的短目录为 TMPDIR 重跑（`atlas/README.md` 要求这几例用短的 TMPDIR），6 例都过，跑完删去该目录 |
| `npx vitest run tests/records tests/stages tests/links` | 481 例都过 |
| 新用例在基点的代码上（四个源文件暂取 koine@`b02c4711` 的，测试取 head 的，跑完以 `git checkout HEAD --` 恢复；工件目录 `checks/before-fix-2/base/`） | DD-334 两例都败：对端再写一例，上限之后有 1 块交给代理的读取，代理一侧报 `ERR_STREAM_WRITE_AFTER_END`；静默一例，2 s 后连接仍开着。DD-335 两例都败：替身代理收到了 `op: submit` 的请求（期望为空）。head 上 DD-334 两例连跑 3 次都过 |
| DD-334 两例在代理所装的 Node v24.24.0 上（安装包的 tarball，SHA-256 同 `expected.sha256` 的 `node` 一行；它拒绝 104 字节以上的 socket 路径，TMPDIR 同上取短目录；工件目录 `checks/c8f5b3a3/dd334-node24/`） | head 上两例都过；基点的 `socket.ts` 上两例都败，读数同上 |
| `ci-extract --rev 85aaefee…` | 抽取器退出 0，error 0；5 条 warning 与登记表相符 |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录只有 `record-size`（info，超过 8 KiB），状态页没有诊断；DD-334、DD-335 读作 resolved |
| 第一父的抽取器（克隆在 koine@`b02c4711`）与推送程序的生成器 koine@`34e02e4b`（`last-push.json` 只读）各以 `--ref` 读 head 与模拟合并 | 四次都退出 0，各 636 条，全为 info |
| 三个打包命令在 head 上预建 | 见[后续](#后续) |
| `git merge-tree` 对 origin/main 与 koine#1199、koine#1200、koine#1201、koine#1204 的 head | 对 origin/main 无冲突；对四个 PR 各有冲突，都在 koine 0.3 状态页，块数与不含本 PR 时（origin/main 对该 PR）相同（1、2、2、3），合并结果中 DD-334、DD-335 都只有“已处置”的一行 |

## 审查

〔待派〕

## 后续

- **重装（OD-D506）**：本 PR 合并之后，负责人在同时含 A05/T03 关闭记录与本修复的 main 提交上照安装包“重装的步骤”重装一次；读数存 `koine-03/a05-t03/repin-check/`；`koine/0.3/C01/T00` 批 2 的前提核对与部署记录 R1 写所装代理与该 main 提交的构建逐字节相同。
- **bundle 的变化**（本机 Node v26.11.0，在 head 与基点上照三个打包命令各建一次，工件目录 `checks/c8f5b3a3/bundles-head/`、`checks/bundles-base/`）：与安装包 `expected.sha256`（PIN koine@`3fa244d3`）比，`ledger-rebuild.mjs`（`1e66fcdf…`）、`ledger-cwd-helper.mjs`（`d98af5f7…`）相同；`ledger-agent.mjs` 为 `fd18ecb97b95032230cbb9391b5e590ac872ab29214b4531c51ba76d8c42de12`，不同，与 PIN 的构建只差两处：本 PR 的 `serve`，与 koine#1187 从 `UNMIGRATED_PAGES` 删去的一项（基点上已是 `16672b30…`，与 A05/T03 关闭记录的复核所建相同）。仓库中没有固定 bundle 摘要的文件，不用改；新提交的预期值照“重装的步骤”另行写进安装包。在途的 koine#1200 等改 `atlas/extractor/spec-gate.ts` 的常量，重装所用的 main 提交若含它们，代理的 bundle 还会再变，以该提交上的构建为准。
- 回退命令不在任何 bundle 中（三个打包命令的入口是代理、重建与小助手），以 `tsx` 在会话的 worktree 中运行，合并即生效；它要用原生模块，与写入工具相同（`npm run -s native:build`）。
- 镜像的重新固定归 homelab（OD-D439），与本 PR 无关：本 PR 不动 `atlas/shared/ledger` 与 `atlas_server`。

## 告知

`atlas/` 不在[交付计划](../../../plans/koine.md#用语)“共享页面”所列之中；本 PR 另改 [koine 0.3 状态](../../projects/koine-0.3.md)，它是未切换到台账的阶段状态页，属共享页面。照“共享页面的改动”，开 PR 时与进队之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：状态页只把 DD-334、DD-335 两行移到“已处置”；`atlas/ledger` 的行为对各项目只有一处可见：项目切换到台账之后若要回退，第 2 步要给代理的用户（`--agent-user` 或 `ATLAS_LEDGER_AGENT_USER`，同写入工具）。

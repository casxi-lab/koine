---
kind: maintenance
date: 2026-12-11
findings: [DD-315]
resolves: [DD-315, OD-D479]
---

# 2026-12-11：推送程序超时杀整个进程组，launchd 模板去掉后台策略（OD-D479，DD-315）

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D479（见[负责人的决定](#负责人的决定)）：开维护 PR，照 OD-D327 派，写作 1 + 复核 1；不对应任务行，不占活动位，不计入任何预算，检查与审查都过之后由项目会话经合并队列合并；不写 ADR。先例：[OD-D443 的维护记录](2026-12-10-image-timeout.md)、[OD-D441 的维护记录](2026-12-10-test-git-timeout.md)。
- 执行：作者代理 1 名（opus，推理等级 high），分支 `koine/maint-pusher-timeout`，基点 koine@`c9654fde`（koine#1163 的合并），先用 Skill 工具调用 `koine-line` 与 `koine-record`；复核与修正见[审查](#审查)；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-pusher-timeout/`（不入库，下称工件目录）。

## 问题

- **告警**：负责人贴来“数据更新连续失败 3 次，自 2026-12-11 10:31（America/Los_Angeles）起”。推送程序的运行日志 `~/Library/Logs/atlas-pusher.log`：15:45Z 一次照常上传；17:31Z、18:42Z、19:54Z 起的三次各在抽取器的 3,600 s 时限失败（`tsx failed: Command '[…]' timed out after 3600 seconds`，`failures.json` 的 `since` 为 18:31:29Z）；21:05Z 起的一次到 22:05Z 时限。生成器（服务器的提交）都是 `34e02e4b`。
- **两种运行的对照**（项目会话在项目组工件目录 `atlas-pusher-diag-20261211/` 中以同一份镜像与同一生成器跑，不动推送程序的状态）：正常优先级经 heavy.sh，`run-B.log`（SHA-256 `03f501cfd826ef62354aeaf72eb2f20e3885a66949e9a7d0052fd21e4a8a08de`）抽取器 total 100.09 s，峰值 RSS 1.44 GB，exit 0；加 `taskpolicy -b`（即 launchd 的 `ProcessType` Background 加 `LowPriorityIO`）、`gtimeout 1200`，`run-C.log`（SHA-256 `d1f76115609b4027dc7a8391dbe42df0685b08f89748744b9e6f6cf87c6481f0`）到 1,201.42 s 被时限结束（exit 124），用户态 CPU 162 s。卡住的那次运行的抽取器（PID 88013）停在 V8 的 GC 中，CPU 约 4%，状态 UN（`sample-88013.txt`，SHA-256 `bf8debbf33b9dbc0440f63ee0a42266ac4e1921216bfd4c527e47d12a442f233`）。
- **后台策略**：launchd 模板写着 `ProcessType` Background 与 `LowPriorityIO`（koine@c9654fde:atlas/deploy/launchd/atlas-pusher.plist:27–28），部署说明写“at background priority”（koine@c9654fde:atlas/deploy/README.md:563）。
- **孤儿**：`run_cmd` 与 `run_review` 以 `subprocess.run(..., timeout=)` 调命令（koine@c9654fde:atlas/deploy/atlas_pusher/pusher.py:214–217、`:367–369`），时限到时只 SIGKILL 直接子进程 tsx；tsx 另起的 node 进程留下，ppid 1。tsx（koine@c9654fde:atlas/package-lock.json 锁 4.23.15）的子进程装了隐藏的 SIGINT/SIGTERM 处理，只把信号经 IPC 转给父进程（`node_modules/tsx/dist/preflight.cjs` 的 `bindHiddenSignalsHandler`），父进程已死，所以 SIGTERM 对孤儿无效。18:42Z 那次的孤儿（PID 50971）跑了近 3 小时，与后一次运行写同一个 `work/data`。

## 负责人的决定

- **OD-D479**：项目会话“Koine 0.3 [3feee0]”以问题工具问两题，第 1 题推送程序超时的根因（launchd 的后台策略）怎么修。选项：(1)“去掉 Background 与 LowPriorityIO，保留 Nice 10”（推荐）；(2)“保留后台策略，只修孤儿并把超时放宽到 3 小时”；(3)“只修孤儿”。回答选 (1)。原件为项目组工件目录 `atlas-pusher-diag-20261211/owner-answers-pusher-priority.json`，SHA-256 `974fedb4a3fedafa7d47fc28cb16d989d80fff9384fbfeca598d0569f3c459e2`；登号的转存件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d479.json`，SHA-256 `b4d3b21df14b5a826030edbcd815abb60847e94844ec015e9b42f2d0b6864285`，`answered_before` 2026-12-11T21:56:51Z。第 2 题（修好之前手动以正常优先级跑一次）是操作，不登号。超时时长不改：负责人选的是改优先级，不是放宽超时。
- 孤儿：同一会话先以问题工具问要不要停掉孤儿，选推荐项“由你停掉，包括之后的孤儿”（同目录 `owner-answer-orphans.json`，SHA-256 `63a51093a999faa43bcf2777109b35b17226c6ba47ac2cd5018a4ae49ff1332c`，`answered_before` 2026-12-11T21:37:58Z），是操作，不登号。

## 处置

- 2026-12-11T21:38Z 项目会话停掉孤儿 PID 50971：SIGTERM 无效（见[问题](#问题)），改以 SIGKILL。
- 21:05Z 起的运行于 22:05:08Z 第四次超时，抽取器 PID 88013 成孤儿，项目会话 22:05:27Z 照上一节的授权以 SIGKILL 停掉；推送程序 22:05:30Z 退出。
- 22:05:36Z 项目会话照 OD-D479 改已装的 `~/Library/LaunchAgents/atlas-pusher.plist`：去掉 `ProcessType` 与 `LowPriorityIO`，保留 `Nice` 10；改前的文件存为项目组工件目录 `atlas-pusher-diag-20261211/atlas-pusher.plist.before-od-d479`（SHA-256 `a4a5c85337b41d1bf395fa092bf230cb68acbb356f446b861bea37b4e9c6ae3c`），新文件为同目录 `atlas-pusher.plist.new`（`13a90b14fbd4b3f64ad3099fe44f3b6df2da5e71f819ffbafa42f8221c49bc4c`）；以 `launchctl bootout` 与 `bootstrap` 重新加载，`launchctl print` 读到 nice 10。
- 第 2 题的手动运行：重新加载时 `RunAtLoad` 立即起的那次运行承担了它，没有另起：22:05:56Z 生成（atlas `34e02e4b`，koine `c9654fde`），22:19:56Z 上传 bundle `20261211T221954Z-a1d83e718210`，`failures.json` 被删去，告警清零；用时 14 分钟（含拉取镜像、台账复查与检查，内存仍紧），在一小时之内。其后 main-sync 于 22:25:02Z 把 koine 主 checkout 快进到 `878391f0`。
- 以上时刻取自 `~/Library/Logs/atlas-pusher.log` 与项目组工件目录 `doc-governance-2026-11-17/STATE.md` 22:05Z–22:25Z 各行。
- 本 PR 只改代码、测试、模板与说明，不部署，不碰在跑的推送程序。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/deploy/atlas_pusher/pusher.py` | 新函数 `run_in_group`：以 `start_new_session=True` 起命令，使它在自己的会话与进程组中；时限到时对整个组 `killpg(SIGKILL)`，再以 30 s 为限收齐输出并回收子进程，抛出照旧的 `TimeoutExpired`（文字不变），带到时为止的输出；等待中出现任何异常（含 `KeyboardInterrupt`）同样杀组、回收再抛出。`run_cmd` 的全部调用（git、npm、tsx）与 `run_review` 改经它 |
| 同上，报错 | `run_cmd` 时限的消息照旧为 `<程序> failed: Command '[…]' timed out after N seconds`，`line` 照旧为空，所以 `failures.json` 的 `lastError` 与报给服务器的行不变；`detail` 新写到时为止的 stdout 与 stderr，于是 `last-failure.log` 首行照旧、其下多了这段输出（以前为空；项目会话确认这一读法）。取舍：输出照非零退出的写法不截断，供以后诊断；它本来就在内存中。`run_review` 时限照旧返回 `None` 与同一行说明，到时为止的输出放进 stdout 一项（stderr 在标记行之后），所以 `ledger-review-failed` 的消息不被其中的错误行顶替，`review/last-failure.log` 多了这段输出 |
| 同上，停止信号 | 子进程另立进程组后，发给推送程序进程组的信号到不了它们。`run()` 在主线程中给 SIGTERM、SIGINT、SIGHUP、SIGQUIT 装处理（原为忽略的照旧忽略，结束后恢复）：先 SIGKILL 正在等待的各组（登记在 `_RUNNING`，含 `ls-remote` 的工作线程），再抛出 `Stopped`（`BaseException`，失败记录与状态上报的 `except Exception` 拦不住它）；`run()` 记一行 `stopped by <信号>`，释放锁，以 128 + 信号号退出，不计失败、不上报，下一次运行照常重来。主线程正在起命令时收到信号，等命令登记之后再抛，起命令失败（`OSError`）则改抛 `Stopped`；第二个信号只杀组 |
| 同上，`read_token` | 30 s 的 `security` 调用不改：它不另起进程，时限杀它不留东西；留在推送程序的组里，发给该组的信号照旧到得了它。写一行注释 |
| `atlas/deploy/tests/test_pusher_processes.py`（新） | 子进程起一个忽略 SIGTERM 的孙进程（pid 与 pgid 写进文件）：`run_cmd` 与 `run_review` 各一例，时限 5 s，断言报错文字照旧、`detail` 或 stdout 带到时为止的输出、命令自成一组且孙进程在组内、孙进程与命令 5 s 内消失；等待中由 SIGALRM 抛 `KeyboardInterrupt` 一例；另起一个自动运行的推送程序进程（令牌文件，服务器不可达），只对它发 SIGTERM、SIGINT、SIGHUP、SIGQUIT（同 launchd 对作业发信号），断言命令与孙进程消失、以 128 + 信号退出、日志有 `stopped by`，没有 `failures.json` 与 `last-failure.log`、日志没有失败与上报行；起命令时收到信号而 `Popen` 抛 `OSError`（替身）一例抛 `Stopped`；运行之后信号处理复原。各例的进程在 tearDown 中按进程组 SIGKILL（在测试进程自己组中的按 pid） |
| `atlas/deploy/launchd/atlas-pusher.plist` | 去掉 `ProcessType` Background 与 `LowPriorityIO`，保留 `Nice` 10；头注“at background priority”改为在 Nice 10、不用后台策略，并写明原因，指向本记录 |
| `atlas/deploy/README.md` | `## Pusher` 中 launchd 一段的“at background priority”改为 `Nice` 10，加一句为什么不用后台策略；讲失败的一段补：每条命令自成进程组，时限与停止信号时杀整个组，手动运行时作业控制与推送程序被 SIGKILL 不带到命令；`## Tests` 一段补新测试 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”按编号加 OD-D479 一行；“已处置”加 DD-315 一行（RESOLVED，来源写 koine#1168） |

别处不改：全仓库 grep 推送程序的“background priority”“Background”“LowPriorityIO”，只有上面的模板与 README；krepi 关闭记录中的 `ProcessType`（koine@c9654fde:progress/history/krepi/2026-12-01-f00-t04-close.md:33）是 krepi 的夜跑模板，与本事无关。`generate` 与 `run_review` 的 3,600 s、`run_cmd` 默认的 900 s 都不改（`run_review` 的值提为常量 `REVIEW_TIMEOUT`，供测试替换）。

## 检查

代码与测试定于 koine@`e728986a`，之后的提交不改 `atlas/`。检查在 koine@`902aa985` 上运行，重任务经 `heavy.sh --short`，TMPDIR 在工件目录下，日志在工件目录 `fix/checks/902aa985/`；其后的提交只改本节，最终 head 上同一组检查重跑（PR 正文）：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`（origin/main koine@`de4fe80d`，合并基 koine@`c9654fde`） | 无输出 |
| `cd atlas/deploy && python3 -m unittest discover -s tests -t . -v` | 131 例都通过（新文件 6 例，停止信号一例分 SIGTERM、SIGINT、SIGHUP、SIGQUIT 四个子例）；新文件再连跑 3 次都通过；跑完没有留下测试起的进程 |
| 反证：koine@`e728986a` 的 `atlas/deploy` 以 `git archive` 取三份副本，各去掉一处修复（工件目录 `fix/counterproof/`，脚本 `fix/scripts/make_counterproof.py`），跑新文件 | R1（停止也记失败）：停止信号一例四个子例都在“没有 `failures.json`”处失败；R3（`STOP_SIGNALS` 去掉 SIGQUIT）：SIGQUIT 子例“grandchild … still runs”；R4（去掉改抛）：新例得到 `PushError`。复核 1 之前对 koine@`c9654fde` 写法的反证（7 处失败）见工件目录 `writer/counterproof/` |
| `plutil -lint` 模板（本轮未改） | OK |
| `ci-extract --rev 902aa985…`（第一父 koine@`e728986a`） | 抽取器 exit 0，error 0；5 条 warning 与登记表相符 |
| `--worktree` 数据包，查本记录、状态页、DD-315、OD-D479 | 本记录只有 `record-size`（info，超过 8 KiB）；其余没有诊断；OD-D479 读作 decided、决定者为本记录，DD-315 读作 resolved |

本机是 macOS；`check` 与 `atlas-image.yml` 在 ubuntu 上跑同一组 deploy 测试，新测试只用 POSIX 的进程组、`ps` 与 `setitimer`。

## 审查

- 复核 1：opus，推理等级 high，未参与编写，以工作流派出；看 koine@`abdadc80`；结论“可以合并”，高 0、中 0、低 5。报告为工件目录 `reviewer/review-report.md`，SHA-256 `3b7e65baab03c671763f187a927f3ec9fe56d170c1a83025ac1747ce2077f9f6`。五条都在本 PR 内改：
  - R1（停止信号一例以 `dry_run` 运行，“没有 `failures.json`”是空断言）：该例改为自动运行，另断言没有 `last-failure.log`、没有失败与上报行。
  - R2（2 s 时限要包住两次解释器启动，余量小）：两例改为 5 s。
  - R3（SIGQUIT 与作业控制带不到命令）：`STOP_SIGNALS` 加 SIGQUIT，测试覆盖；README 写明作业控制与 SIGKILL 不带到命令。
  - R4（起命令时收到停止信号而 `Popen` 又抛 `OSError`，停止被推迟）：这时改抛 `Stopped`，加一例。
  - R5（状态页 DD-315 的来源写分支名）：改为 koine#1168。
- 修正：修正者 1 名（opus，推理等级 high，未参与编写与复核），看 koine@`abdadc80`，代码、测试与 README 改于 koine@`e728986a`，记录与状态页改于其后的提交；R1、R3、R4 的反证见[检查](#检查)。

## 合并后

- 推送程序由 launchd 从主 checkout `repos/koine/atlas/deploy` 运行，`main-sync` 只在推送程序没有运行时快进；本 PR 合并之后，推送程序的下一次运行就用新的 `pusher.py`。
- 生成器不变：推送程序在自己的克隆中检出服务器的提交（`34e02e4b`）跑抽取器，本 PR 不改它。本 PR 改了 `atlas/**`，合并后 `atlas-image.yml` 在 main 上为合并提交建镜像并发布（koine@c9654fde:.github/workflows/atlas-image.yml:18–19）；镜像只含 `atlas_server/` 与 `dist/`（koine@c9654fde:atlas/deploy/Dockerfile.dockerignore:3–4），不含推送程序。服务器的提交只在 homelab 钉住新镜像的摘要之后才变（koine@c9654fde:atlas/deploy/README.md:399–400 部署事项第 1 项），不随本 PR 合并而变；钉住之后生成器换成那个提交，推送程序照现有规则重做审阅与抽取。
- 已装的 plist 由项目会话改（见[处置](#处置)），本 PR 只改模板。

## 告知

`atlas/deploy/` 不在[交付计划](../../../plans/koine.md#用语)“共享页面”所列之中（仓库根的 `README.md` 才是）；本 PR 另改 [koine 0.3 状态](../../projects/koine-0.3.md)，它是未切换到台账的阶段状态页，属共享页面。照“共享页面的改动”，开 PR 时与进队之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：状态页只加 OD-D479 与 DD-315 两行，各项目正在写的记录不受影响；合并之后推送程序超时不再留下进程，站点数据的更新不再被后台策略拖过时限。

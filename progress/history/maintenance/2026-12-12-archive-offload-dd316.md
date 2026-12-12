---
kind: maintenance
date: 2026-12-12
resolves: [DD-316]
---

# 2026-12-12：archive-offload 修 DD-316（核对 2 的 W1–W3）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 依据：DD-316（中）由 koine#1165 的[维护记录](2026-12-11-archive-offload.md#发现)登记：核对 2 的三条低 W1–W3 涉及代码，照 TS-08 为中，部署第 0 波之前以 koine 维护 PR 修（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)）。维护 PR：写作 1、复核 1（OD-D327）；不对应任务行、不占活动位、不计入预算，检查与审查都过之后由项目会话（OD-D472）合并；不写 ADR，规则与 CI 不改。
- 执行：分支 `koine/maint-archive-offload-dd316`，基点 koine@`f95829a0`（koine#1170 的合并），其中 `tools/archive-offload` 的树与核对 2 所看的 koine@`7ea84df7` 相同（`240b2d47`）。写作者 1 名（opus，推理等级 xhigh，未参与此前的设计、写作、复核、改正与核对），先用 Skill 工具调用 `koine-line` 与 `koine-record`；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/archive-offload-dd316-writer-prompt.md`（SHA-256 `dc4fa78f486a7a500aca79d190aaeace363ce08c315a73a25a23af14031a35bc`），原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/archive-offload/dd316/writer/`（不入库，下称工件目录）。

## 问题

核对 2 的报告（`koine-03/archive-offload/verify2/verify2-report.md`，SHA-256 `75fdc13f20fd7ee68420db54b854afc39b63ea0dd315567e1b19dadd8ada9b46`）“新发现”一节，都不丢数据：

- W1：删除开始之后被中断而没有跳过文件（崩溃、Ctrl-C、内层失败，没有 `removal_partial`），其后某个文件改了内容，冻结核对停下、提示移出（koine@7ea84df7:tools/archive-offload/archive-offload.py:2976–2980）；照做之后它记成 `"recovered": true`，因为 `kept` 只取 `removal_partial`（同文件 :3083–3086），与 koine@7ea84df7:tools/archive-offload/RECOVERY.md:119、koine@7ea84df7:tools/archive-offload/README.md:114 不符。
- W2：状态文件丢失时，`audit --remote` 查不到云端的收据对象本身：本地收据写在上传之前，不含自身的对象与 generation（同文件 :3877–3884、:4177–4185）。
- W3：`selftest --remote` 的 crc32c 计时（同文件 :4605–4633）：差值落在 gcloud 启动的噪声里时 `max(secs - start_secs, 1e-3)` 打印失真的吞吐；启动时间取冷启动的那次 1 KiB 调用；`os.open`（:4613）在 try 之外，OSError 越过 `except Fail`，0.2、0.3、0.7 被跳过，1 KiB 的本地文件留在盘上。

## 改法

工具与测试改于 koine@`3ccde56f`，下文行号钉在它的 `tools/archive-offload/archive-offload.py` 上。删除的判定条件都没有改（`recheck_content`、unlink 前与重算时 stat 的比对、缺失分支只认 `started`），没有放宽任何守卫。

| 件 | 改动 |
| --- | --- |
| W1 | 删除开始之后冻结核对停在某个文件上、提示移出的（`recheck_content` 不通过的那一支：内容不同、哈希途中改动、不再是一个链接的普通文件），`freeze_check` 收进 `changed`（:2983–2984），`remove_payload` 写进该次 `freeze-check-failed` 事件的 `changed_paths`（:3109–3112；`append_jsonl` 带 fsync；冻结核对失败的 run 什么都不删）。下一次 run 的 `kept` 另取最后一个 `removal-start` 之后各次失败核对点名的路径（:3095–3102），这些文件若已不在，照 V7 在本次 `removal-start` 之前记 `"moved_out": true` 并 fsync。工具在 `removal-start` 之前不 unlink，所以点名之后没有再开始删除时，文件不在就不是工具删的；点名之后又开始过删除的不取，“unlink 之后、写日志之前崩溃”的文件仍记 `recovered`。取派单的第二种做法（事件），不并入 `removal_partial`：点名与 `removal-start` 同在只追加的 `offload/events.jsonl` 中，先后由位置定，不靠状态文件，判定与 V7 读 `skipped` 事件的方式一致。README 的 States 与“Freeze check and removal”两段、RECOVERY 的 deletion log 一节照实写两者的区别 |
| W2 | 取派单的第二种做法：`step_stub` 的 `stubbed` 事件加 `receipt`（对象、generation、SHA-256、MD5，:2822–2827），`audit --remote` 逐个存根读它，经同一个 `check` 按（对象，generation）去重核对（:4205–4223）。不取按名 describe：对象名是 `receipt-<密文 SHA-256>.json.age`，存根收据里没有这个 SHA-256，describe 不认通配，要靠列举，且按名查不到 generation。不误报：只认 `attempt` 等于存根收据、对象在该尝试前缀下且名以 `receipt-` 开头的（gc-report 按该前缀保护存根所指的尝试，从不列出）；经状态已查过的不重算。事件与状态都没有它时报一条“没有核对”，不静默跳过；状态 `approved` 时写存根中途崩溃的，状态仍有它，不报。README 的 audit 一行与存根文件一段同改 |
| W3 | 启动时间取第二次 1 KiB 调用（首次是冷启动，两次都打印，两次的 CRC32C 须相同，:4725–4740）；差值低于 0.5 s（`CRC32C_RESOLUTION_S`，:4643）时写“faster than this can measure”与每块的上限，不打印 MiB/s（:4679–4684）；`os.open` 进 try（:4656–4674），任何异常都只判 0.6 失败、删去自己建的探针文件（O_EXCL 失败时不删别人的文件）；0.6 的 `except` 由 `Fail` 改为 `Exception`（:4741），0.2、0.3、0.7 照跑；1 KiB 的本地文件改由 `selftest_remote` 的 finally 删（:4701–4706）。DEPLOY 第 0 波 0.6 一行同改 |
| `SHA256SUMS` | 照 DEPLOY 第 0 节第 2 条所列五个文件重算 |
| [koine 0.3 状态](../../projects/koine-0.3.md#已处置) | DD-316 从发现登记移到“已处置”，RESOLVED，建议归属一格加处置；别的行不动 |

测试（`tests/test_archive_offload.py`）加 8 例、改 1 例：

- W1：核对 2 的 Q7 改写成一例：中断后改内容的 p4 被 `changed_paths` 点名，照提示移出后记 `moved_out`、排在本次删除的各行之前；对照一例：点名之后放回原样，下一次删除 unlink 它后崩溃，记 `recovered`。
- W2：一例：`stubbed` 事件记下收据对象；有状态文件时计数不变（去重）；删掉状态文件后计数相同、0 个问题；负责人删掉收据对象后报“not there”；事件不再点名时报“没有核对”。
- W3：原有的计时一例改为三次 `storage hash`、两种读数之一、两个本地文件都删；另 5 例在进程内：假时钟下取暖启动并读出 MiB/s，差值低于 0.5 s 时不打印 MiB/s；打开探针时 OSError、写入时 OSError、hash 抛出任意异常三例，断言 0.2、0.3、0.7 照跑、不留本地文件。

## 检查

工具与测试的提交 koine@`3ccde56f` 之后只有本记录与状态页的一个提交，`tools/archive-offload` 的树在两者上相同（`06ce072c`）。测试与反证在 koine@`3ccde56f` 的 `git clone --shared` 副本中跑，日志在工件目录 `checks/3ccde56f/`；其余在最终 head 上（见 PR 正文），日志在 `checks/<其前 8 位>/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| 工具测试全跑：照工具 README 经 heavy.sh（不加 `--short`），`TMPDIR` 在工件目录下 | 81 例全过（原有 73 例与新加 8 例），770.4 s（`tests-full.log`） |
| 反证：14 个变异体各去掉一处修复或整件修复（W1 4 个、W2 4 个、W3 6 个，diff 在 `mut/`），同一个 heavy.sh 作业 | head 上新加与改过的 9 例全过；所列 21 项都照预期失败，各在对应的断言上：只去掉读点名的一处，核对 2 的 Q7 一例得 `(moved_out, recovered)` = (0, 1)；不看最后一个 `removal-start` 时，崩溃对照一例得 (1, 0)；W2 去掉审计一处时删掉状态文件后少计 1 个对象（`mutants-summary.txt`） |
| `ci-extract`（`heavy.sh --short`） | error 0，warning 与登记表相符 |
| `--worktree` 数据包的诊断：本记录、状态页与工具的 README、RECOVERY、DEPLOY | 本记录只有 info `record-size`；其余无诊断；DD-316 读作 resolved |
| 外部程序 | 测试只用假 `gcloud`；真的 `gcloud`、`gsutil`、`age` 都没有连 GCP |

## 发现

- （低）`start` 起的子进程，`finish` 只等它退出，不关 stdout 与 stderr 的管道（koine@3ccde56f:tools/archive-offload/archive-offload.py:235–250）；进程内的测试调 `readback` 时报 ResourceWarning。对象释放时由 CPython 关闭，命令行工具退出即回收，不影响结果；不在 DD-316 之内，不改。
- （低）`offload/events.jsonl`、`deleted.jsonl` 的末行若因断电只写了一半，`read_jsonl`（同文件 :215–220）抛 `ValueError`，`run` 停下（什么都不删），但没有提示怎样修；不在 DD-316 之内，不改。

## 审查

〔待填：复核 1〕

## 告知

本 PR 改共享页面 [koine 0.3 状态](../../projects/koine-0.3.md)（未切换到台账的阶段状态页），只把 DD-316 一行移到“已处置”。照 [koine 交付计划](../../../plans/koine.md#任务行与执行)的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：规则不变，各项目正在写的记录不受影响。工具改动在部署之前，部署照 [`DEPLOY.md`](../../../tools/archive-offload/DEPLOY.md) 由项目会话做（OD-D472）。

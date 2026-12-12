---
kind: maintenance
date: 2026-12-11
findings: [DD-314, DD-316]
resolves: [OD-D468, OD-D469, OD-D470, OD-D471, OD-D472, OD-D476, DD-314]
---

# 2026-12-11：归档外移工具 archive-offload（OD-D468–OD-D472、OD-D476）

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 依据：负责人的决定 OD-D468–OD-D472 与 OD-D476（见[负责人的决定](#负责人的决定)）。维护 PR，照 OD-D327 派写作 1 + 复核 1；不对应任务行、不占活动位、不计入预算，检查与审查都过之后由项目会话合并；不写 ADR（见[别处不改](#别处不改)）。先例：[`tools/heavy/`](../../../tools/heavy/README.md)（本机工具，测试在本机经 heavy.sh 跑）。
- 设计：项目组工件目录 `artifacts/archive-offload-design/20261211T102618Z/DESIGN.md`（第 2 版），SHA-256 `4f1a75e739c43c1021d78d05553105a3615887c117e17bd10ca19a6c8544fba5`；工具照其第 8.1 节写。
- 执行：分支 `koine/maint-archive-offload`，基点 koine@`1870f4f9`（koine#1156 的合并）；各轮代理先用 Skill 工具调用 `koine-line` 与 `koine-record`。派单在 `doc-governance-2026-11-17/koine-03/takeover-20261206/`，原始输出在 `doc-governance-2026-11-17/koine-03/archive-offload/`（不入库，下称工件目录）的子目录：作者 1 名，`archive-offload-writer-prompt.md`（SHA-256 `f042033c27c5a609f36f69bef4a94d170f8e8800059517f2ba2d37c97bd16103`），`writer/`；复核 1 之后改正者 1 名，变基到 koine@`c9654fde`（koine#1163 的合并），`archive-offload-fix-prompt.md`（`61733ba749b7e6344266998b22bad40d5bb01e4e6d7dc77bdbc39c58af30a4f0`），`fix/`；核对 1 之后第 2 轮改正者 1 名只加提交，`archive-offload-fix2-prompt.md`（`bcdda2730381591f151ffde9a9d8c7996d4267dd9fafa840aca9e465f49ae2d2`），`fix2/`；核对 2 之后第 3 轮改正者 1 名只改文档，以合并提交并入 main（koine@`b9c9c7ff`，koine#1168 的合并），`archive-offload-fix3-prompt.md`（`26e15ebb6d13c1e5383bd5ae7ee9b19c01ac861110536bffa397228b8d7718f4`），`fix3/`。

## 问题

Repository 盘上的清理归档共 93.6 GiB（OD-D468 题面），都是唯一一份、未加密。负责人问能否把它们存到 GCS 省空间；设计第 2 版定了做法，缺的是工具本身：打包、加密、上传、核对、经负责人逐波批准后删本地负载、留存根与恢复。

## 负责人的决定

五题都由会话 repository-73 [b54d6a] 以问题工具问，koine 0.3 项目会话接手后登号（OD-D472）。回答文件在工件目录 `answers/`，转存时只加了 `number` 与各题的 `od` 键；原件留在设计目录。

- `owner-answers-archive-offload-20261211T1737Z.json`，SHA-256 `8d062ca9d7128a7ece54d7f6cc18f5e1b768402b249786331d4dfd463e9dce38`（原件同名，SHA-256 `04537ea2ac355e4bd3e9cfc0cce272f33f1ff6356462d31e219156d93e1958ed`），`answered_before` 2026-12-11T17:37:27Z：
  - **OD-D468**（第 1 题）选推荐项：calculator 的三类归档外移到 GCS、盘上留存根，先回填，回填结束三个月后再定日常节奏。
  - **OD-D469**（第 2 题）选“Reuse as is”，不是推荐项（推荐项为新建专用项目）：复用 `obsidian-373501`，接受并记下题面所列的风险。
  - **OD-D470**（第 3 题）首答推荐项“Locked 5 years, session runs it”；负责人随即在对话中说“不需要 locked 5年”，会话以问题工具追问，选推荐项“不加封，三个月后再议”（更正 `answered_before` 2026-12-11T17:42:14Z，文件中的 `first_answer` 与 `correction`）。
  - **OD-D471**（第 4 题）选推荐项：本机工作钥匙加另一台机器上的离线 breakglass。
- `owner-answers-archive-offload-20261211T1738Z.json`，SHA-256 `c262341b51c947479d5abfabc786a2e49003263b36a616b0813ea2b1a930eb62`（原件同名，SHA-256 `c84a87765fd281464dce34ba494580c7db7c6c99a4d2a8f6a4b5689884ac202c`），`answered_before` 2026-12-11T17:38:41Z：**OD-D472**（第 5 题）选推荐项：由 koine 0.3 项目会话运营，工具 PR 作维护 PR，逐波提问、回答登 OD-D。

复核 1 之后，koine 0.3 项目会话“Koine 0.3 [3feee0]”以问题工具再问一题（题面在工件目录 `questions-od-d476.md`，SHA-256 `3ed588e539b493883082ee0ea5d10c02a9ed338a3acb14791ac4b45da7bff5ee`）：

- `answers/owner-answers-archive-offload-od-d476.json`，SHA-256 `35957ec9e2853b10d5a1bc1fe22f6fea85baf6b01c7cc2b334f350f500f08b72`，`answered_before` 2026-12-11T21:14:47Z：**OD-D476** 选推荐项“建只读自定义角色”：只含 `storage.buckets.get` 与 `storage.buckets.getIamPolicy`，在 `obsidian-373501` 中建，只以桶级绑定给上传服务账号；只定做法，不授权云端操作，命令部署时由负责人执行。处置 DD-314（见[发现](#发现)）。

## 改法

| 位置 | 改动 |
| --- | --- |
| `tools/archive-offload/` 的 `archive-offload.py`、`archive-offload`（包装）、`archive-offload.toml`、`{README,RECOVERY,DEPLOY}.md`、`SHA256SUMS`（都是新文件） | 各自的用途见工具 README 的 Files 一节；配置的 `gcs.bucket_iam` 含 OD-D476 的读角色绑定，`DEPLOY.md` 的一次性设置含建角色与桶级绑定（负责人执行），`RECOVERY.md` 也上传到桶 |
| `tools/archive-offload/tests/`（新） | 假 `gcloud`（按桶 IAM 给服务账号权限）与测试，含复核 1、核对 1 之后加的，本机跑、不进 CI |
| [`README.md`](../../../README.md) | 目录表加 `tools/archive-offload/` 一行，链到工具的 README |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”加 OD-D468–OD-D472 与 OD-D476 六行（在 OD-D461 之后），不带任务，记入本记录；发现登记“已处置”加 DD-314（RESOLVED），开着的表加 DD-316（OPEN） |

## 工具与测试的要点

- 命令照设计第 8.1 节（列表见工具 README）；没有加封命令与单独的删除命令，本地负载只在 `run --approval FILE` 的批准核对与冻结核对之后删。删除集合为 V1 成员 ∩ 同一 plan 的 manifest ∩ 按 generation V3 过的块 ∩ 负责人选“删”，减去留盘与 pin。
- 重步骤作为同一脚本的内层子命令经 heavy.sh 跑（批次锁的继承与核对、`HEAVY_LEASE`、退 125 见工具 README 的 heavy.sh 一节），批次锁的 fd 以 `pass_fds` 继承；工具自己从不退 125。
- 测试（`tests/`，unittest）：假 `gcloud`、假 heavy.sh、age 钥匙与 `TMPDIR` 见工具 README 的 Tests 一节。用例覆盖设计所列：全流程与撤销外移、冻结（新条目、原地改写而 mtime 不变、对象被删、桶断言、新引用后 pin）、续跑、unlink 之后日志之前崩溃、锁继承与孤儿子进程、heavy.sh 退 125、重新 plan、链接不跟随与目录换成链接、只读文件、长路径、非 ASCII 名、原地恢复遇到已存在条目、批准核对时对象已不在、`gc-report` 不列已批准尝试、上传失败与 name taken、V3 截断、各种挂起原因、批准绑定不符、`selftest --remote` 与 0.13 的演练；复核 1、核对 1 之后加的见[审查](#审查)。

## 别处不改

- ADR、CI 与 CONTRIBUTING 不改。“本仓库没有 Python 检查”（koine@1870f4f9:README.md:47、koine@1870f4f9:CONTRIBUTING.md:127、koine@1870f4f9:.github/workflows/check.yml:1–2）指文档的检查：ADR-0086 退役仓库根 `scripts/` 的 Python 检查、新判定写进抽取器（koine@1870f4f9:docs/decisions/0086-koine-single-gate.md:45），`atlas/deploy` 的 Python 测试不在其内（同页 :79）、由 `check` 跑（koine@1870f4f9:.github/workflows/check.yml:171–176）；本工具不做文档检查，`tools/*/**` 属“本机工具”（koine@1870f4f9:docs/governance/documents.md:33），测试照 heavy 只在本机跑（koine@1870f4f9:tools/heavy/README.md:501–506）。另一说：合并后有一组 CI 不跑的 Python 测试，与“一个门”的用意不合，以后可能在测试失败时合并。取第一说、不问负责人，后一说记为下面的低级发现。
- 项目组的 `AGENTS.md` 与 `REPOSITORY-LAYOUT.md` 不在仓库中；设计第 8.2 节的规则改动另经负责人批准，不在本 PR。
- 设计目录、`archives/` 与云端都不动；不部署。

## 检查

此前各轮（写作者 koine@`188e68f5`、`3c30b5c0`，第 1 轮改正 `17c98375`（变基前 `428f1416`），第 2 轮改正 `7ea84df7`）的检查、反证与用时见 PR 正文的 Checks 一节与工件目录 `writer/`、`fix/`、`fix2/checks/`。工具与测试最后改于 `ce33f5ab`；第 3 轮 `tools/archive-offload` 的树同 `7ea84df7`，工具测试不重跑，最后一次全跑：核对 2 在 `7ea84df7` 上 73 例全过（1172.8 s，`verify2/logs/tests-full-7ea84df7.log`）。下表在最终 head（见 PR 正文）上，日志在 `fix3/checks/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`；`tools/archive-offload` 的树对 `7ea84df7` | 无输出；相同 |
| `ci-extract`（`heavy.sh --short`） | error 0，warning 与登记表相符 |
| `--worktree` 数据包的诊断：本记录与 koine 0.3 状态页 | 本记录只有 info `record-size`；DD-316 读作 open，DD-314、DD-315 resolved，OD-D476、OD-D479 decided |
| 外部程序 | 真的 `gcloud`、`gsutil`、`age` 都没有连 GCP |

## 发现

- DD-314（中，RESOLVED；写作者登记时占位 DD-310，DD-310–DD-313 已由 koine#1161 占用，改号）：上传服务账号读不到桶设置与桶 IAM，部署之后删不了任何批次。OD-D476 定做法，本 PR 照做：`DEPLOY.md` 第 1 节建角色与桶级绑定（负责人执行），绑定写进 `gcs.bucket_iam`，`doctor`、冻结核对与 `audit --remote` 照此核对；细节见状态页。
- （低）设计第 3.1 节把 `v1/_meta/RECOVERY.md`、`v1/_meta/recipients.txt` 写成定名；服务账号不能覆盖，内容一改就传不上去。工具改用以内容 SHA-256 命名（`RECOVERY-<sha256>.md`、`recipients-<sha256>.txt`），RECOVERY 与 README 照此写。
- （低）设计第 12 节 0.13 未定：软删除恢复后 generation 变不变。工具不跟随改变的 generation（批准前停、重新 plan，批准后报负责人），`audit --remote --include-test` 供第 0 波实测；若会变，另做映射。
- DD-316（中，OPEN）：核对 2 的低 W1–W3，涉及代码，照 TS-08 登为中；不丢数据，部署第 0 波之前以 koine 维护 PR 修；三件见状态页。
- （低）koine 的规则页没有写 `tools/` 下工具的本机测试何时跑、结果记在哪里（见[别处不改](#别处不改)的另一说）；本 PR 照 heavy 的先例写进本记录与工具的 README。

## 审查

复核 1（1 人，未参与写作）看 koine@`d09c7aa4`，结论改后可合并：高 1、中 3、低 12。报告在工件目录 `reviewer/review-report.md`，SHA-256 `f17ef75b955893aee162053f22649d1b41766d653af6f6617ead7e95c8129e1c`。项目会话定高、中四条都在本 PR 内改、不登发现，低 12 条照改；改正见 koine@`a2f3e492` 与 `17c98375`；复核者的测试改写后并入 `tests/`，在改好的代码上都过，换回 `d09c7aa4` 的写法则失败（明细在 PR 正文与改正者报告）。

- H1（采纳）：删除跳过改动的文件时批次仍 `stubbed`、尝试仍已批准（`audit --remote` 照查，`gc-report` 不列）；再 `run`，内容仍等于索引的照删（重算哈希，unlink 前比对重算时的 stat），内容不同的停下、提示移出。另：批准之后的 `changed` 不关尝试；`plan` 取锁后重读状态，有存根收据的不再 plan；`gc-report` 保护存根收据所指的尝试；`audit --remote` 也查 `uploaded`、`verified`（同修 L4）。
- M1（采纳）：批次目录本身是链接时拒绝（`plan` 与取批次路径的各处），提问摘要写实际路径。
- M2（采纳）：批准核对与冻结核对要求收件人仍是打包时那份、工作钥匙能解开该尝试的 manifest。
- M3（采纳）：加“冻结核对与 unlink 之间改动的文件留下”一例。
- 低（都采纳）：L1、L2 改本记录与 PR 正文；L3 存根文件的 SHA-256 记进状态，`audit --local` 比对；L5 手工第 6 步注明空清单跳过；L6 `--dest` 恢复链接的 mtime；L7 恢复时比 MD5；L8 `DEPLOY.md` 第 0 波写引用扫描的计时与超过 15 分钟的做法；L9 canary 先 `--until stub`；L10 `selftest --remote` 调用 `gcloud storage hash` 并与 describe 比对、计时；L11 改写法：包装改为 `/bin/sh`，运行安装时建的 `python3` 链接（绝对路径写进首行会使已装文件与 `SHA256SUMS` 不符），`doctor` 核对它；L12 本节与[检查](#检查)照最终 head 重写。
- 设计稿第 2 版报告“不在本次范围内的问题”第 2、3 条：`DEPLOY.md` 第 6 节与 README 照实写会话不执行 `rm`（`gc-report` 打印的只由负责人执行）与 OD-D472；设计稿不改。

核对 1（1 人，opus xhigh，未参与设计、写作、复核与改正）看 koine@`dd7b54c8`：可合并，新发现低 8 条（V1–V8）。报告在工件目录 `verify/verify-report.md`，SHA-256 `dbf9365571abf51e4b6f00314a7153413f4820d8e2d9ad8e5f5af3d63d333850`。项目会话定八条都在本 PR 内改、不登发现；第 2 轮改正看 `dd7b54c8` 与核对报告，改在 koine@`ce33f5ab`：V2 有意把 H1 的内容重算从“删除开始后”扩到 `stubbed`（写存根后），M1–M3 与 OD-D476 的行为不改，原有测试全过：

- V1（采纳，扩到同类提示）：批准后 `plan` 拒绝，故 README 的 States、Failures 与各提示照状态写出路（放回原样再 `run` 或报负责人、换回打包时的钥匙、拒绝时写 `run`、`pin` 或 `restore`）；P1、P3 改写成测试，出路走通。
- V2（采纳）：存根已写就重算内容（条件同前）；内容不同的停下，提示放回或移出后 `pin`；P2 改写成两例。
- V3（采纳）：加缺 `objectCreator` 绑定一例。
- V4（采纳，取计时）：对本地 256 MiB 文件（不上传）计 `storage hash`，打印吞吐与每块估时，DEPLOY 0.6 同改。
- V5（采纳）：包装 `CDPATH= cd`，链接坏了或不可执行时报错，不回退到 `PATH`。
- V6（采纳）：最终 head 照实写，PR 标题加 OD-D476。
- V7（采纳）：照提示移出的文件记 `"moved_out": true`，与 `recovered` 分开并写进 README、RECOVERY（删除中断而没有跳过文件之后的例外见 DD-316）。
- V8（采纳）：`audit --remote` 也按存根收据核对。

核对 2（1 人，opus xhigh，未参与此前各轮）看 koine@`7ea84df7`（范围 `dd7b54c8..7ea84df7`）：可合并，V1–V8 都已改对，新发现低 4 条（W1–W4）；探针 18 例全过，变异体 16 个都照预期失败。报告在工件目录 `verify2/verify2-report.md`，SHA-256 `75fdc13f20fd7ee68420db54b854afc39b63ea0dd315567e1b19dadd8ada9b46`。项目会话定：

- W4（采纳，第 3 轮改）：PR 正文的 CI 与 main 照最终 head 写，V5 一例覆盖四种情形；上段与 PR 正文照实写 V2 扩大了 H1 的重算。
- W1–W3（登 DD-316，见[发现](#发现)）：都不挡合并，本 PR 不改代码。

## 合并后要做的事

由项目会话（OD-D472）做，每一步照 [`DEPLOY.md`](../../../tools/archive-offload/DEPLOY.md)：

1. 一次性设置命令（含 OD-D476 的建角色与桶级绑定）先给负责人看，同意后由负责人执行。
2. 部署到项目组的 `artifacts/archive-offload/`（核对 `SHA256SUMS` 后整文件改名替换），写 `recipients.txt` 与 `site.toml`。
3. 第 0 波（0.1–0.13）全部通过；canary（`disk-cleanup/20261027T060200Z`）；之后逐波回填，每波一个问题，回答登 OD-D。
4. 设计第 8.2 节的项目组规则改动，canary 之后经负责人批准。
5. 三个月后（约 2027-03-11）就加封再问负责人（OD-D470）。

## 告知

本 PR 改共享页面 `README.md` 与 `progress/projects/koine-0.3.md`（OD-D468–OD-D472、OD-D476，DD-314、DD-316）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行)的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：根 README 的目录表多一行，规则不变，正在写的记录不受影响。

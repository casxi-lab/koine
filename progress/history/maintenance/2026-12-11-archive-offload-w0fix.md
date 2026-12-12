---
kind: maintenance
date: 2026-12-11
findings: [DD-327, DD-328, DD-329]
resolves: [DD-318, DD-319, DD-327, DD-328, OD-D483, OD-D484, OD-D497, OD-D498, OD-D499, OD-D500]
---

# 2026-12-11：archive-offload 第 0 波读数与其后的修复（DD-318、DD-319、DD-327、DD-328）

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 依据：DD-318、DD-319 由 koine#1179 登记（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)）；DD-327、DD-328 与 `retention_field` 来自第 0 波（见[第 0 波读数](#第-0-波读数)），DD-328 的取舍由负责人 OD-D499、OD-D500 定。维护 PR：写作（先后 2 名）、复核 1（OD-D327），改正之后核对 1；不对应任务行、不占活动位、不计入预算，由项目会话（OD-D472）合并；不写 ADR，规则与 CI 不改。
- 执行：分支 `koine/maint-archive-offload-w0fix`，基点 koine@`16258b92`（koine#1179 的合并），其间四次合入 main（koine@`0944598e`、koine@`ad593a2d`、koine@`ad61e87a`、koine@`9ae992d5`）。写作者 2 名（都是 opus，推理等级 xhigh），都先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`：写作 1 修 DD-318、DD-319、DD-327，DD-328 照派单停在设计、交回题稿（派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/archive-offload-w0fix-writer-prompt.md`，SHA-256 `cbf44077fc2d1eaee963e3a7cbb0660811ac1063658ca478171b456d029b0034`）；负责人定 OD-D499、OD-D500 之后写作 2 实现 DD-328（同目录 `archive-offload-w0fix-writer2-prompt.md`，SHA-256 `eacf88717880e6e425c1dd1810d40e86bbaf5f2f31ebe2998f8c6a628e05786e`）。原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/archive-offload/`（不入库，下称工件目录）的 `w0fix/`。

## 第 0 波读数

这是 [`DEPLOY.md`](../../../tools/archive-offload/DEPLOY.md) 第 4 节所说采用记录的第一部分。项目会话照 OD-D497 以已装的 1.0.0（koine@`16258b92`）做；逐项读数、输出、时刻与退出码在工件目录 `deploy/w0/`（`README.md`；`SHA256SUMS` 46 行，其 SHA-256 `9e149cf0b99d344329a49cd51d8e5d4af9fc137469242501ace946fdae7e1655`），第 2、3 节的在 `deploy/s2/`（`eed95ba0…`）、`deploy/s3/`（`9139daf3…`）。下列文件名都在 `deploy/w0/`。

- 0.1–0.8、0.10–0.12 通过（`02-selftest-remote.log`、`03-doctor.log`、`05-bucket-describe.json`、`06-*.json`、`07-resumable.*`）；0.6 本地 256 MiB 的哈希比 gcloud 启动只多不到 0.5 s，2048 MiB 一块不到 5 s；0.7 的 `per_object_retention` 照 OD-D498 写进 `[gcs] retention_field`。
- 第一次 `selftest --remote` 在本机打包时崩溃（Errno 62，DD-327；`01-selftest-remote.log`），云端未上传；照 OD-D498 以 `REPOSITORY_ROOT=/Volumes/Repository`（配置注明的覆盖项，同一个状态目录）绕开后重跑。
- 0.9 未检查：本机 gcloud 没有 alpha 组件。
- 0.13：restore 之后活对象的 generation 由 1797051681374077 变为 1797051787605133，MD5、CRC32C、大小、ARCHIVE 与元数据不变，审计仍报旧号不在（`13a-before.json`、`13c-after-live.json`、`13d-audit.log`）：DD-328。
- 项目级有删除权限的主体（`06-project-iam.json`）：`roles/owner` 1 个用户，`roles/editor` 3 个服务账号，`roles/storage.admin` 1 个服务账号；DEPLOY 只要求负责人读到。
- 测试对象日志由会话手工补了两行：0.5 的 100 MiB 对象与 0.13 恢复后的新 generation（`14-test-objects.jsonl.copy`）。`gc-report` 印出删这两个对象的命令（`14-gc-report.log`），待负责人以自己的登录决定何时删。
- 第 1 波之前还没做：引用扫描计时（DEPLOY 第 4 节末段）；本 PR 合并、重装之后不用覆盖项重跑 `selftest --remote`。

## 负责人的决定

六题都由“Koine 0.3 [03bef1]”以问题工具问，都选推荐项；回答文件与题面导言在工件目录 `answers/` 与其上一级：

- `owner-answers-archive-offload-od-d483.json`，SHA-256 `711ef9913409f2ccd65753686acccf32723de4542d63505d5e26a6ab6e66ac7b`，`answered_before` 2026-12-12T04:55:06Z（题面 `questions-od-d483.md`，`2e2ba0e3…`）：**OD-D483** 批准照 DEPLOY 第 2 节安装（`deploy/s2/install-s2.sh`）；**OD-D484** 批准 `recipients.txt`（工作钥匙与负责人给的 breakglass 公钥，SHA-256 `c91d610f…`）与 `site.toml`，写入后跑含云端检查的 `doctor`（0 problem）。
- `owner-answers-archive-offload-od-d497.json`，SHA-256 `1727c6f1b511ab723f274ee1527d0193d94ec57e0f1f20830c664e4e34367406`，`answered_before` 2026-12-12T04:58:15Z（题面 `questions-od-d497.md`，`a67cbb18…`）：**OD-D497** 批准第 0 波，要负责人登录的几步（读桶、钥匙、角色、项目 IAM，0.13 的 rm 与 restore）也由会话以本机已登录的 gcloud 逐条执行。
- `owner-answers-archive-offload-od-d498.json`，SHA-256 `eaaf2b092cf7295c299ddbe5bbe29e13c4785a8f2f2107712ee2719eb8ea0f78`，`answered_before` 2026-12-12T05:01:06Z（题面 `questions-od-d498.md`，`6f6949c4…`）：**OD-D498** 以 `REPOSITORY_ROOT=/Volumes/Repository` 绕开 DD-327 接着做第 0 波；DD-327 与 DD-318、DD-319、`retention_field` 在下一次经审查的改动中修，第 1 波之前重跑 `selftest`。
- `owner-answers-archive-offload-od-d499.json`，SHA-256 `94499580b577a21a125e3d8fda76b6073dd0f0c03df68afbfd86212f03402acc`，`answered_before` 2026-12-12T05:35:10Z（题面 `questions-od-d499.md`，`09635053…`，即写作 1 的题稿填上题号）：**OD-D499** 对照要不要负责人批准：删除还没完成的批次（`verified`、`approved`、`stubbed` 或删了一部分）要，回答文件绑定对象、新旧 generation 与 SHA-256，工具凭它才记下；已删完的批次、`kept_local`、`restored`、`_meta` 与测试对象由会话跑新命令核对后直接记下，事后告诉负责人。**OD-D500** 已写好的存根不改：`receipt.json`、`OFFLOADED.md` 与索引都不改，对照只追加进存根 `offload/events.jsonl` 与状态目录的日志。

## 改法

DD-318、DD-319、DD-327 改于 koine@`4342aab4`（工具与测试）与 koine@`fb5b5df2`（文档与 `SHA256SUMS`），DD-328 改于 koine@`8a6c787c` 与 koine@`1824dfa0`（同上），复核 1 之后的改正见[审查](#审查)；逐项的改法与测试见 koine#1185 正文的 Changes 一节，这里只留要点。行号钉在 `tools/archive-offload/archive-offload.py`，DD-328 在 koine@`8a6c787c`，其余在 koine@`fb5b5df2`。删除的判定与守卫都不变。

| 件 | 改动 |
| --- | --- |
| DD-318 | `finish` 在子进程退出、stderr 读完之后关 stdout 与 stderr 的管道（`close_pipes`，:284–298），同类的 `run_inner` 读完 heavy.sh 的 stderr 即关（:776–782）。出错路径的 `kill_quietly` 照 1.0.0 只杀、只收，不关：另一线程还在读的管道，关时要等读返回，被杀的子进程留下拿着管道的孙进程就一直等（复核 1 R1） |
| DD-319 | `read_jsonl` 逐行读，不是 JSON 对象的行抛 `BadLogLine`（:100–102、:220–258），报出文件、行号与起始字节，缺换行的末行另给要截到的字节数；不修复、不跳过。RECOVERY 新加“A half-written log line” |
| DD-327 | `selftest` 在工作目录的真实路径下做（`real_on_volume`，:610–616、:4567–4571）。`O_NOFOLLOW_ANY` 只在 `DirChain`（:1157），逐处核对了它的调用者：根都取自 `batch_real`，只有 `selftest_pack` 经链接；恢复（`Extractor`）只对目标根用 `O_NOFOLLOW` |
| `retention_field` | `archive-offload.toml` 写 `retention_field = "per_object_retention"`（OD-D498）；`bucket_problems` 不改 |
| DD-328 | 新命令 `regen --object NAME --old GEN [--approval FILE]`（:4587–4854）只认工具记过的对象，`GEN` 须是顺着对照的当前号；以服务账号核大小、MD5、CRC32C、`sha256` 元数据与名字里的 SHA-256、`attempt`、`plan-sha256`、ARCHIVE、不拼接，再按新号全量回读（V3）；任一不符什么都不记。谁定照 OD-D499（另：状态文件不含其尝试的存根也要负责人，`packed`、`uploaded` 与 `name_taken` 不映射），要负责人的没给回答文件就写题面、退出 3，回答文件逐项绑定批次、尝试、对象、新旧号与 SHA-256；只追加照 OD-D500。读云端的各处顺着对照（`GenMap`，:699–759，冲突或成环就停），批准核对与冻结核对只跟带批准的对照，`gc-report` 保护整条链 |
| 版本与清单 | `VERSION` 改为 1.0.1（只改了修复，取补丁号）；`SHA256SUMS` 照 DEPLOY 第 0 节第 2 条所列五个文件重算 |

测试：写作 1 加 12 例，写作 2 加 5 例、跟改 2 例（各件的回归，列在 koine#1185 正文），改正加 4 例、改 1 例（见[审查](#审查)）。

## 检查

日志在工件目录 `w0fix/logs/`（写作 1、2）与 `w0fix/fixer/logs/`（改正）；工具测试都在导出副本中跑，`TMPDIR` 在工件目录下。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出（main koine@`9ae992d5`） |
| 工具测试全跑：经 heavy.sh `--short`，`-W default` | 都全过，都无 `ResourceWarning`：写作 1 93 例，730.7 s（`tests-full-fb5b5df2.log`，`d7989d57…`）；写作 2 98 例，868.8 s（`tests-full-w2a.log`，`a07d8191…`）；改正 102 例，727.4 s（`fixer/logs/tests-full-7d873f44.log`，`39008d92…`） |
| 反证：变异体各去掉一处修复 | 都被杀：写作 1 的 5 个（`mut/summary.txt`，`cb0e8971…`；其中 `kill_quietly` 不关管道一个，R1 之后是现行做法）、写作 2 的 5 个（`mut2/summary.txt`，`33549e06…`）、改正的 4 个（复核的 r1–r3 与 `kill_quietly` 关管道，`fixer/logs/mut/summary.txt`，`6f41aa2a…`） |
| `selftest` 本机部分与 DD-327 的回归 | 以命令行在沙箱的状态目录中跑（`selftest-cli.log`）：根经链接时 1.0.0 照第 0 波报 Errno 62，1.0.1 通过；不经链接时两版都通过 |
| `ci-extract`（`heavy.sh --short`）：模拟合并 koine@`a7ed8cfd`，第一父 main koine@`9ae992d5`，第二父 koine@`a11eb0c2` | 退出 0；error 0；warning 5 条（`repo-missing`）与 `extractor-warnings.tsv` 相符，未登记 0、过期 0、发现编号未定义 0；没有项目读台账（`fixer/logs/ci-extract-a7ed8cfd.log`） |
| 同一数据包的诊断与实体读数：本记录、状态页与工具的 README、RECOVERY、DEPLOY | 本记录只有 info `record-size`；其余无诊断；DD-318、DD-319、DD-327、DD-328 读作 resolved，DD-329 读作 open，OD-D483、OD-D484、OD-D497–OD-D500 读作本记录决定（`fixer/logs/diagnostics-a7ed8cfd.txt`） |
| 提交说明 | 经 `.githooks/commit-msg` 都退出 0；没有 AI 署名（`commit-msg-check*.txt`、`fixer/logs/commit-msg-check.txt`） |
| merge-tree | 对 main 与 koine#1184 干净；对 koine#1187、koine#1188 与本地分支 `docs/koine-0.3-c01-t00-b1` 只在状态页冲突，双方在只追加的表的同一处加行，编号不重（`fixer/logs/merge-tree-a11eb0c2.log`） |
| 私有名称检索（`git log -p origin/main..HEAD` 与 PR 文件） | 新增 1,380 行与提交说明 0 处；PR 文件中的命中都已在 main 上，各文件数目相同（`fixer/logs/private-names-a11eb0c2.txt`） |
| 外部程序 | 测试只用假 `gcloud`；没有连 GCP，没有碰真实状态目录 |

## 发现

- DD-327（中，RESOLVED）：`selftest` 的工作目录经 `~/Documents/Repository` 链接，`DirChain` 以 `O_NOFOLLOW_ANY` 打开时报 Errno 62（`deploy/w0/01-selftest-remote.log`）；本 PR 照[改法](#改法)修。
- DD-328（中，RESOLVED）：负责人恢复软删除的对象之后 generation 变了，工具从不跟随，审计、恢复、演练与删除都卡住；本 PR 照 OD-D499、OD-D500 修（见[改法](#改法)）。
- DD-329（中，OPEN）：`restore --dest` 所给的目录本身是链接时，`Extractor` 以 `O_NOFOLLOW` 打开它抛出未捕获的 `NotADirectoryError`，打印回溯而不是说明，并在链接所指的目录下留下 `.archive-offload-tmp`；不放置任何文件（koine@fb5b5df2:tools/archive-offload/archive-offload.py:3305；探针 `w0fix/logs/probe-dest-link.log`，`26b9a37d…`）。DD-327 的核对中看到，本 PR 不改。
- （低）README 的命令表没有 `audit --remote --include-test`，DEPLOY 第 4 节 0.13 用它；写作 2 补上。

## 审查

- 复核 1（强档，opus，推理等级 xhigh，未参与写作）：看 koine@`17560cfe`，结论“改后可合并”，中 3、低 1；四条都改对，DD-328 合 OD-D499、OD-D500（删除集合与条件没放宽，批准核对与冻结核对只跟带批准的对照，`gc-report` 印不出已批准尝试的任何一代），写作 2 的六处保守取舍都安全；全量 98 例全过，探针 9 例全过，变异体 6 个存活 3 个。报告为工件目录 `w0fix/reviewer/review-report.md`，SHA-256 `529c7671b84ed2004f498de42a88a65477b95884682902e96e6a9546151edec4`。项目会话的处置（都采纳）：
  - R1（中）：`kill_quietly` 关管道，被杀的子进程留下拿着 stderr 的孙进程时一直等到它退出（复核的探针 49.5 s，1.0.0 为 0 s）。改回 1.0.0 的做法（DD-318 只要求 `finish`），`run_inner` 不动；加一例孙进程拿着管道时 30 s 内返回，原有一例改为断言不关。
  - R2（中）：DD-328 三处守卫没有回归，复核的变异体 r1–r3 存活。照复核的探针加 3 例：`verified` 上手写的未批准对照在批准核对处被拒；删掉状态文件后 `regen` 退出 3、写题面、不记；回答文件逐个少绑六项之一都报 `does not bind`、不记。
  - R3（中）：记录余量不够写审查。压缩“改法”（细节引 koine#1185 正文）与“检查”（合并读数），判据、证据与 SHA-256 不删。
  - 低：RECOVERY“A half-written log line”补一句：丢的若是存根 `events.jsonl` 的 `generation` 行，从 `<state>/log/generations.jsonl` 照抄；不编号。
  - 观察 P1b、P5、P9（对照的批准只核类型、可无 `answer_id`，缺换行的完整末行照读）与批次批准或 1.0.0 相同，不改。
- 改正：改正者 1 名（强档，opus，推理等级 xhigh，未参与写作与复核），照上面的处置改并合入 main（koine@`ad61e87a`、koine@`9ae992d5`）：工具与测试 koine@`5f6228e8`，RECOVERY 与 `SHA256SUMS` koine@`1574e34c`，本记录与状态页其后的提交；新测试杀死 r1–r3 与 R1 的变异（见[检查](#检查)）。派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/archive-offload-w0fix-fixer-prompt.md`（SHA-256 `86a5894f589596448bb17682e0bf0864195446b9537d1798f30a24fcfeeb0ebe`），报告为工件目录 `w0fix/fixer/fixer-report.md`。
- 核对 1（中档，opus，推理等级 high，未参与写作、复核与改正）：看 koine@`a4f2996e`，结论“可合并”，无高、中级，低 3 条：PR 正文漏列合并 koine@`a11eb0c2`；“检查”表提交说明一行少了日志；状态页 DD-318 的“复核 1 R1”未写 PR。R1–R3 与低一条都改对：复核的探针 0.0 s 返回，r1–r3 与 `kill_quietly` 关管道的变异体都被杀，全量 102 例全过，模拟合并的 `ci-extract` 退出 0。报告为工件目录 `w0fix/verifier/verify-report.md`，SHA-256 `e06367299f925b8965e3c8f7a9c7b3768b3c0b585bb76bc3d696cbe0566bd2d2`。低 3 条项目会话照改，文字改动不再派核对。

## 告知

本 PR 改共享页面 [koine 0.3 状态](../../projects/koine-0.3.md)：DD-318、DD-319 移到“已处置”，加 DD-327、DD-328（已处置）、DD-329（发现登记）与 OD-D483、OD-D484、OD-D497–OD-D500（已决定）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行)的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：规则不变。合并之后由项目会话照 DEPLOY 第 2 节重装，不用覆盖项重跑 `selftest --remote`，做引用扫描计时，并可照 DEPLOY 0.13 以 `regen` 记下第 0 波测试对象的新 generation（事后告诉负责人）。

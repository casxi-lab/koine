---
kind: maintenance
date: 2026-12-11
findings: [DD-327, DD-328, DD-329]
resolves: [DD-318, DD-319, DD-327, DD-328, OD-D483, OD-D484, OD-D497, OD-D498, OD-D499, OD-D500]
---

# 2026-12-11：archive-offload 第 0 波读数与其后的修复（DD-318、DD-319、DD-327、DD-328）

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 依据：DD-318、DD-319 由 koine#1179 登记（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)）；DD-327、DD-328 与 `retention_field` 来自第 0 波（见[第 0 波读数](#第-0-波读数)），DD-328 的取舍由负责人 OD-D499、OD-D500 定。维护 PR：写作（先后 2 名）、复核 1（OD-D327），改正之后核对 1；不对应任务行、不占活动位、不计入预算，由项目会话（OD-D472）合并；不写 ADR，规则与 CI 不改。
- 执行：分支 `koine/maint-archive-offload-w0fix`，基点 koine@`16258b92`（koine#1179 的合并），写作中两次合入 main（koine@`0944598e`、koine@`ad593a2d`）。写作者 2 名（都是 opus，推理等级 xhigh），都先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`：写作 1 修 DD-318、DD-319、DD-327，DD-328 照派单停在设计、交回题稿（派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/archive-offload-w0fix-writer-prompt.md`，SHA-256 `cbf44077fc2d1eaee963e3a7cbb0660811ac1063658ca478171b456d029b0034`）；负责人定 OD-D499、OD-D500 之后写作 2 实现 DD-328（同目录 `archive-offload-w0fix-writer2-prompt.md`，SHA-256 `eacf88717880e6e425c1dd1810d40e86bbaf5f2f31ebe2998f8c6a628e05786e`）。原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/archive-offload/`（不入库，下称工件目录）的 `w0fix/`。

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

DD-318、DD-319、DD-327 的工具与测试改于 koine@`4342aab4`，README、RECOVERY 与 `SHA256SUMS` 改于 koine@`fb5b5df2`，表中行号钉在 koine@`fb5b5df2` 的 `tools/archive-offload/archive-offload.py` 上；删除的判定与守卫都不变。

| 件 | 改动 |
| --- | --- |
| DD-318 | `finish` 在子进程退出、stderr 读完之后关闭 stdout 与 stderr 的管道（`close_pipes`，:284–298）。同类两处一并改：`kill_quietly` 在杀掉之后也关（连同 stdin，:301–313）；`run_inner` 读完 heavy.sh 的 stderr 即关（:776–782） |
| DD-319 | `read_jsonl` 与 `bad_line_message`（:220–258）逐行读，某行不是 JSON 对象就抛 `BadLogLine`（既是 `Fail` 也是 `ValueError`，:100–102，`audit --remote` 照旧把读不了的存根日志记作问题），报出文件、行号与该行起始字节：没有换行的末行写明是写到一半被打断，给出要截到的字节数（`head -c`）与 RECOVERY 的一节；其他坏行写明交负责人。不静默修复，不跳过。RECOVERY 新加“A half-written log line”一节：先留副本，截到所报的字节，再跑；README 的 Failures 一节加一条 |
| DD-327 | `selftest` 在建好的工作目录的真实路径下做（`real_on_volume`，:610–616、:4567–4571），同真实批次经 `batch_real` 取真实路径。逐处核对了 `O_NOFOLLOW_ANY`（只在 `DirChain`，:1157）与 `DirChain` 的每个调用者：`scan_batch`、`read_rel`、`pack_part`、冻结核对与删除（`freeze_check`、`remove_payload`、`remove_empty_dirs`）的根都取自 `batch_real`；`compare_tree` 由 `deep_part` 传入 `batch_real`；恢复（`Extractor`）只对目标根用 `O_NOFOLLOW`，不查路径上的链接；只有 `selftest_pack` 用了经链接的路径 |
| `retention_field` | `archive-offload.toml` 写 `retention_field = "per_object_retention"`（OD-D498）；`bucket_problems` 不改，配置了字段名就只读这一个字段 |
| 版本与清单 | `VERSION` 改为 1.0.1（README 没写版本号的规矩，只改了修复，取补丁号）；`SHA256SUMS` 照 DEPLOY 第 0 节第 2 条所列五个文件重算 |

写作 1 的测试加 12 例：根经链接的沙箱中 `selftest` 的本机部分（DD-327 的回归）、链接本身与整轮外移（打包、V4 全查、冻结核对、删除、`pin` 原地恢复、`audit --local`）；`finish` 与 `kill_quietly` 关管道，进程内 `selftest --remote` 不再有 `ResourceWarning`；坏行三例单元与一例集成（存根 `events.jsonl` 末尾半行：`run` 停下不删、`audit --remote` 报出，照 RECOVERY 的命令截掉后外移做完）；配置的保留字段与随附配置的读法。

DD-328 照 OD-D499、OD-D500 改于 koine@`8a6c787c`（工具、假 gcloud 与测试）与 koine@`1824dfa0`（README、RECOVERY、DEPLOY、`SHA256SUMS`），行号钉在 koine@`8a6c787c`：

- 新命令 `regen --object NAME --old GEN [--approval FILE]`（:4587–4854）只认工具记过的对象（状态文件的当前与作废尝试、存根的收据与收据对象、`_meta`、测试对象），`GEN` 须是顺着对照的当前号。以服务账号核对：旧号已不在，名字另有没用过的活号；大小、MD5、CRC32C 与记下的相同；`sha256` 元数据与名字里的 SHA-256 等于记下的（测试对象的旧行没有时取对象自己的元数据）；批次对象的 `attempt`、`plan-sha256` 相同；ARCHIVE，不拼接；最后按新号全量回读（V3）定同一份字节。任一不符就什么都不记，`log/events.jsonl` 记 `regen-refused`。
- 谁定（OD-D499）：`verified`、`approved`、`stubbed`、删了一部分的批次与状态文件不含其尝试的存根，要负责人的回答文件（schema `casxi.archive-offload.generation-approval.v1`，逐项绑定批次、尝试、对象、新旧号与 SHA-256），没给就写题面、退出 3、不记；已删完、`kept_local`、`restored`、作废尝试、`_meta` 与测试对象核对后直接记，提示告诉负责人；`packed`、`uploaded` 的尝试与 `name_taken` 不映射（重新 plan）。
- 只追加（OD-D500）：`log/generations.jsonl`，属于存根所记尝试的另写进存根 `offload/events.jsonl`（写存根时抄进已有的）。收据、`OFFLOADED.md` 与索引不改；`OFFLOADED.md` 的模板加一句 generation 会变、看哪里（现在没有存根）。
- 顺着对照（`GenMap`，:699–759，冲突或成环就停）：批准核对与冻结核对（每一跳要带负责人批准）、V3、V4、`restore`、`where`、`drill`、`audit --remote`、`gc-report`（保护整条链，作废尝试与测试对象按当前号印删除命令）。批准核对记的仍是身份号，另加 `live_generation`，删除集合不变；对象不在时报错写出活号与 `regen` 命令。
- 测试对象行加记 SHA-256、MD5、字节与 CRC32C；假 gcloud 的 `restore` 改为换新 generation。README 加“Restored objects”一节、改 Failures，命令表补 `regen` 与 `audit --remote --include-test`（低级观察）；RECOVERY 写会变与 `generation` 行；DEPLOY 0.13 写 `regen`。版本仍为 1.0.1。

写作 2 的测试加 5 例（各项拒绝；外移完后直接记与各处跟随，两次恢复成链，没有状态文件时由存根认收据对象；存根之后的批准，手写无批准的对照被冻结核对拒；`uploaded` 拒绝、作废尝试与 `_meta`；`GenMap` 单元），跟改 2 例（批准核对时对象不在；第 0 波软删除演练）。

## 检查

日志在工件目录 `w0fix/logs/`；工具测试在导出副本中跑（写作 1 `w0fix/snap-fb5b5df2/`，写作 2 `w0fix/snap-w2a/`），`TMPDIR` 在工件目录下。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出（main koine@`ad593a2d`） |
| 工具测试全跑：经 heavy.sh `--short`（派单），`-W default` | 写作 1：93 例全过，730.7 s（`tests-full-fb5b5df2.log`，`d7989d57…`）；写作 2：98 例全过（新加 5 例），868.8 s（`tests-full-w2a.log`，`a07d8191…`）；都无 `ResourceWarning` |
| 反证：变异体各去掉一处修复 | 都被杀。写作 1 的 5 个（`mut/summary.txt`，`cb0e8971…`）：去掉 `real_on_volume`、`finish` 或 `kill_quietly` 不关管道、旧 `read_jsonl`、随附配置不写字段。写作 2 的 5 个（`mut2/summary.txt`，`33549e06…`）：`regen` 不做 V3、冻结核对放过未批准的对照、`restore` 不顺对照、写存根时不抄已有对照，各 1 例失败；未删完的批次当作会话直接记，3 例失败 |
| `selftest` 本机部分与 DD-327 的回归 | 以命令行在测试沙箱自建的状态目录中跑（`selftest-cli.log`）：根经链接时 1.0.0 在 `selftest_pack` 照第 0 波报 Errno 62（koine@16258b92:tools/archive-offload/archive-offload.py:1095），1.0.1 通过；根不经链接时两版都通过 |
| `ci-extract`（`heavy.sh --short`）：模拟合并 koine@`b62454c4`，第一父 main koine@`ad593a2d`，第二父 koine@`d3ff5e24` | 退出 0；error 0；warning 5 条（`repo-missing`）与 `extractor-warnings.tsv` 相符，未登记 0、过期 0、发现编号未定义 0；没有项目读台账（`ci-extract-b62454c4.log`） |
| 同一数据包的诊断与实体读数：本记录、状态页与工具的 README、RECOVERY、DEPLOY | 本记录只有 info `record-size`；其余无诊断；DD-318、DD-319、DD-327、DD-328 读作 resolved，DD-329 读作 open，OD-D483、OD-D484、OD-D497–OD-D500 读作本记录决定（`diagnostics-b62454c4.txt`） |
| 提交说明 | 经 `.githooks/commit-msg` 都退出 0；没有 AI 署名（`commit-msg-check*.txt`） |
| merge-tree | koine@`d3ff5e24` 对 main、koine#1182、koine#1183 都干净；对本地分支 `docs/koine-0.3-c00-t00-b3`、`docs/koine-0.3-c00-t01-b1`、`docs/koine-0.3-c01-t00-b1` 只在状态页冲突，双方在只追加的表的同一处加行，编号不重（`merge-tree-d3ff5e24.log`） |
| 私有名称检索（`git log -p origin/main..HEAD` 与 PR 文件） | 新增 1,246 行与提交说明 0 处；PR 文件中的命中都已在 main 上，各文件数目相同（`private-names-d3ff5e24.txt`） |
| 外部程序 | 测试只用假 `gcloud`；没有连 GCP，没有碰真实状态目录 |

## 发现

- DD-327（中，RESOLVED）：`selftest` 的工作目录经 `~/Documents/Repository` 链接，`DirChain` 以 `O_NOFOLLOW_ANY` 打开时报 Errno 62（`deploy/w0/01-selftest-remote.log`）；本 PR 照[改法](#改法)修。
- DD-328（中，RESOLVED）：负责人恢复软删除的对象之后 generation 变了，工具从不跟随，审计、恢复、演练与删除都卡住；本 PR 照 OD-D499、OD-D500 修（见[改法](#改法)）。
- DD-329（中，OPEN）：`restore --dest` 所给的目录本身是链接时，`Extractor` 以 `O_NOFOLLOW` 打开它抛出未捕获的 `NotADirectoryError`，打印回溯而不是说明，并在链接所指的目录下留下 `.archive-offload-tmp`；不放置任何文件（koine@fb5b5df2:tools/archive-offload/archive-offload.py:3305；探针 `w0fix/logs/probe-dest-link.log`，`26b9a37d…`）。DD-327 的核对中看到，本 PR 不改。
- （低）README 的命令表没有 `audit --remote --include-test`，DEPLOY 第 4 节 0.13 用它；写作 2 补上。

## 审查

〔待派〕

## 告知

本 PR 改共享页面 [koine 0.3 状态](../../projects/koine-0.3.md)：DD-318、DD-319 移到“已处置”，加 DD-327、DD-328（已处置）、DD-329（发现登记）与 OD-D483、OD-D484、OD-D497–OD-D500（已决定）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行)的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：规则不变。合并之后由项目会话照 DEPLOY 第 2 节重装，以真实状态目录（不用覆盖项）重跑 `selftest --remote`，做引用扫描计时，并可照 DEPLOY 0.13 以 `regen` 记下第 0 波 1 KiB 测试对象的新 generation（事后告诉负责人）。

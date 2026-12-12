---
kind: maintenance
date: 2026-12-11
findings: [DD-327, DD-328, DD-329]
resolves: [DD-318, DD-319, DD-327, OD-D483, OD-D484, OD-D497, OD-D498]
---

# 2026-12-11：archive-offload 第 0 波读数与其后的修复（DD-318、DD-319、DD-327），DD-328 停在设计

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 依据：DD-318、DD-319 由 koine#1179 登记（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)）；DD-327、DD-328 与 `retention_field` 来自第 0 波（见[第 0 波读数](#第-0-波读数)）。维护 PR：写作 1、复核 1（OD-D327），改正之后核对 1；不对应任务行、不占活动位、不计入预算，由项目会话（OD-D472）合并；不写 ADR，规则与 CI 不改。
- 执行：分支 `koine/maint-archive-offload-w0fix`，基点 koine@`16258b92`（koine#1179 的合并），写作中合入 main koine@`0944598e`。写作者 1 名（opus，推理等级 xhigh），先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/archive-offload-w0fix-writer-prompt.md`（SHA-256 `cbf44077fc2d1eaee963e3a7cbb0660811ac1063658ca478171b456d029b0034`）。原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/archive-offload/`（不入库，下称工件目录）的 `w0fix/`。

## 第 0 波读数

这是 [`DEPLOY.md`](../../../tools/archive-offload/DEPLOY.md) 第 4 节所说采用记录的第一部分。项目会话照 OD-D497 以已装的 1.0.0（koine@`16258b92`）做，输出、时刻与退出码在工件目录 `deploy/w0/`（`SHA256SUMS` 46 行，其 SHA-256 `9e149cf0b99d344329a49cd51d8e5d4af9fc137469242501ace946fdae7e1655`）；第 2、3 节的日志在 `deploy/s2/`（`eed95ba0…`）、`deploy/s3/`（`9139daf3…`）。下列文件名都在 `deploy/w0/`。

| 项 | 结果 |
| --- | --- |
| 0.1–0.4、0.6、0.7 中服务账号一侧、0.11、0.12 | 第二次 `selftest --remote` 全部 ok（`02-selftest-remote.log`）。0.6：CRC32C 与 describe 相同；1 KiB 冷启动 0.7 s、第二次 0.8 s；本地 256 MiB 用 0.9 s，比 gcloud 启动只多不到 0.5 s，测不出 MiB/s，2048 MiB 一块不到 5 s |
| 第一次 `selftest --remote` | 04:58:37Z 在本机打包时崩溃（Errno 62，DD-327；`01-selftest-remote.log`），云端未上传。照 OD-D498 以 `REPOSITORY_ROOT=/Volumes/Repository`（配置注明的覆盖项，同一个状态目录，卷链接照常核对）重跑 |
| 0.5 | 1.85 s 时有续传记录，发 SIGINT，首跑 rc 1、对象不存在；照原命令重跑续传，rc 0，`--if-generation-match=0` 放行，100 MiB 对象 MD5 与本地相同（`07-resumable.py`、`07-resumable.jsonl`）；本地文件已删 |
| 0.7 负责人一侧 | 桶的 `per_object_retention` 为 `Enabled`（`05-bucket-describe.json`），照 OD-D498 写进 `[gcs] retention_field` |
| 0.8、0.10 | `doctor` 0 problem（`03-doctor.log`）；服务账号没有用户管理的钥匙，读角色只有两项权限（`06-*.json`）。项目级有删除权限的主体（`06-project-iam.json`）：`roles/owner` 1 个用户，`roles/editor` 3 个服务账号，`roles/storage.admin` 1 个服务账号；DEPLOY 只要求负责人读到，未改 |
| 0.9 | 未检查：本机 gcloud 没有 alpha 组件，照 DEPLOY 记为未检查 |
| 0.13 | 负责人登录 rm 1 KiB 测试对象后 `audit --remote --include-test` 报“不在”（`13b-audit.log`）；restore 之后活对象的 generation 由 1797051681374077 变为 1797051787605133，MD5、CRC32C、大小、ARCHIVE 与 `sha256` 等元数据不变，创建时刻变（`13a-before.json`、`13c-after-live.json`）；审计仍报旧 generation 不在（`13d-audit.log`）。登 DD-328 |

- 测试对象日志：工具只写了 1 KiB 对象的一行；会话在 `<state>/log/test-objects.jsonl` 手工补了两行：0.5 的 100 MiB 对象（会话以自己的 gcloud 命令上传，工具没有记）与 0.13 恢复后的新 generation（副本 `14-test-objects.jsonl.copy`）。
- `gc-report` 印出两条删测试对象的命令（100 MiB 对象与 1 KiB 对象的新 generation，`14-gc-report.log`），待负责人以自己的登录决定何时删。
- 第 1 波之前还没做：引用扫描计时（DEPLOY 第 4 节末段）；本 PR 合并、重装之后不用覆盖项重跑 `selftest --remote`；DD-328。

## 负责人的决定

四题都由“Koine 0.3 [03bef1]”以问题工具问，都选推荐项；回答文件与题面导言在工件目录 `answers/` 与其上一级：

- `owner-answers-archive-offload-od-d483.json`，SHA-256 `711ef9913409f2ccd65753686acccf32723de4542d63505d5e26a6ab6e66ac7b`，`answered_before` 2026-12-12T04:55:06Z（题面 `questions-od-d483.md`，`2e2ba0e3…`）：**OD-D483** 批准照 DEPLOY 第 2 节安装（`deploy/s2/install-s2.sh`）；**OD-D484** 批准 `recipients.txt`（工作钥匙与负责人给的 breakglass 公钥，SHA-256 `c91d610f…`）与 `site.toml`，写入后跑含云端检查的 `doctor`（0 problem）。
- `owner-answers-archive-offload-od-d497.json`，SHA-256 `1727c6f1b511ab723f274ee1527d0193d94ec57e0f1f20830c664e4e34367406`，`answered_before` 2026-12-12T04:58:15Z（题面 `questions-od-d497.md`，`a67cbb18…`）：**OD-D497** 批准第 0 波，要负责人登录的几步（读桶、钥匙、角色、项目 IAM，0.13 的 rm 与 restore）也由会话以本机已登录的 gcloud 逐条执行。
- `owner-answers-archive-offload-od-d498.json`，SHA-256 `eaaf2b092cf7295c299ddbe5bbe29e13c4785a8f2f2107712ee2719eb8ea0f78`，`answered_before` 2026-12-12T05:01:06Z（题面 `questions-od-d498.md`，`6f6949c4…`）：**OD-D498** 以 `REPOSITORY_ROOT=/Volumes/Repository` 绕开 DD-327 接着做第 0 波；DD-327 与 DD-318、DD-319、`retention_field` 在下一次经审查的改动中修，第 1 波之前重跑 `selftest`。

## 改法

工具与测试改于 koine@`4342aab4`，README、RECOVERY 与 `SHA256SUMS` 改于 koine@`fb5b5df2`；下文行号钉在 koine@`fb5b5df2` 的 `tools/archive-offload/archive-offload.py` 上。删除的判定与守卫都不变。

| 件 | 改动 |
| --- | --- |
| DD-318 | `finish` 在子进程退出、stderr 读完之后关闭 stdout 与 stderr 的管道（`close_pipes`，:284–298）。同类两处一并改：`kill_quietly` 在杀掉之后也关（连同 stdin，:301–313）；`run_inner` 读完 heavy.sh 的 stderr 即关（:776–782） |
| DD-319 | `read_jsonl` 与 `bad_line_message`（:220–258）逐行读，某行不是 JSON 对象就抛 `BadLogLine`（既是 `Fail` 也是 `ValueError`，:100–102，`audit --remote` 照旧把读不了的存根日志记作问题），报出文件、行号与该行起始字节：没有换行的末行写明是写到一半被打断，给出要截到的字节数（`head -c`）与 RECOVERY 的一节；其他坏行写明交负责人。不静默修复，不跳过。RECOVERY 新加“A half-written log line”一节：先留副本，截到所报的字节，再跑；README 的 Failures 一节加一条 |
| DD-327 | `selftest` 在建好的工作目录的真实路径下做（`real_on_volume`，:610–616、:4567–4571），同真实批次经 `batch_real` 取真实路径。逐处核对了 `O_NOFOLLOW_ANY`（只在 `DirChain`，:1157）与 `DirChain` 的每个调用者：`scan_batch`、`read_rel`、`pack_part`、冻结核对与删除（`freeze_check`、`remove_payload`、`remove_empty_dirs`）的根都取自 `batch_real`；`compare_tree` 由 `deep_part` 传入 `batch_real`；恢复（`Extractor`）只对目标根用 `O_NOFOLLOW`，不查路径上的链接；只有 `selftest_pack` 用了经链接的路径 |
| `retention_field` | `archive-offload.toml` 写 `retention_field = "per_object_retention"`（OD-D498）；`bucket_problems` 不改，配置了字段名就只读这一个字段 |
| 版本与清单 | `VERSION` 改为 1.0.1（README 没写版本号的规矩，只改了修复，取补丁号）；`SHA256SUMS` 照 DEPLOY 第 0 节第 2 条所列五个文件重算 |

测试加 12 例：根经链接的沙箱中 `selftest` 的本机部分（DD-327 的回归）、链接本身与整轮外移（打包、V4 全查、冻结核对、删除、`pin` 原地恢复、`audit --local`）；`finish` 与 `kill_quietly` 关管道，进程内 `selftest --remote` 不再有 `ResourceWarning`；坏行三例单元与一例集成（存根 `events.jsonl` 末尾半行：`run` 停下不删、`audit --remote` 报出，照 RECOVERY 的命令截掉后外移做完）；配置的保留字段与随附配置的读法。

## DD-328：停在设计

DD-328 要改的是工具认云端对象的方式。派单要求设计中遇到要负责人定的取舍就停下写题稿，本 PR 不改这部分代码。读过的以 generation 认对象之处：状态文件（`attempt_objects`、`close_attempt`、`name_taken`）、manifest 与存根的 `receipt.json`、批准文件与 `bindings`、批准核对、删除集合与冻结核对、`audit --remote`（状态、收据、存根记的收据对象、`_meta`、测试对象）、`restore`、`drill`、`where`、`gc-report`、`OFFLOADED.md`、RECOVERY 的手工步骤与 `_meta/` 的日志。拟定的做法：负责人恢复之后，会话以新命令按服务账号核对，旧 generation 不再是活的；活对象的大小、MD5、CRC32C、`sha256` 元数据与名字里的 SHA-256 都相符；按新 generation 全量回读（V3），SHA-256 与长度相同。都通过才只追加地记下对照：状态目录记一份，已写存根的批次另在存根 `offload/events.jsonl` 记一行。记下的 generation 仍是对象的身份，凡读云端处先顺着对照取当前的 generation，manifest、收据与状态文件都不改。要负责人定两题，推荐项与设计第 2 版第 12 节 0.13、10.2 一致：其一，对照要不要负责人批准，推荐删除没完成的批次要批准、其余工具核对后记下；其二，已写好的存根改不改，推荐不改、对照只追加。题稿为工件目录 `w0fix/questions.md`（SHA-256 `2a0e6303920c20bfa428c3d15ce61c8ae37ef09b4ac2409ea46c6f4b9c5a0d4d`）。DD-328 留在发现登记（OPEN）；第 1 波之前要做。

## 检查

日志在工件目录 `w0fix/logs/`；工具测试在 koine@`fb5b5df2` 的导出副本中跑（`w0fix/snap-fb5b5df2/`），`TMPDIR` 在工件目录下。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出（main koine@`0944598e`） |
| 工具测试全跑：经 heavy.sh `--short`（派单），`-W default` | 93 例全过（原有 81 例与新加 12 例），730.7 s，无 `ResourceWarning`（`tests-full-fb5b5df2.log`，`d7989d57…`） |
| 新加的 12 例与原有的 `TestSelftest` 11 例（`--short`） | 23 例全过，44.9 s，无 `ResourceWarning`（`tests-new-1.log`） |
| 反证：5 个变异体各去掉一处修复（`w0fix/mut/`） | 都被杀：去掉 `real_on_volume` 时链接沙箱的 `selftest` 照第 0 波报 Errno 62；`finish` 不关管道时 2 例失败；`kill_quietly` 不关时 1 例；旧 `read_jsonl` 时 3 例；随附配置不写字段时 1 例（`mut/summary.txt`，`cb0e8971…`） |
| `selftest` 本机部分与 DD-327 的回归 | 除上面的测试外，以命令行在测试沙箱自建的状态目录中跑（`selftest-cli.log`）：根经链接时 1.0.0 在 `selftest_pack` 照第 0 波报 Errno 62（koine@16258b92:tools/archive-offload/archive-offload.py:1095），1.0.1 通过；根不经链接时两版都通过。不碰真实状态目录与云端 |
| `ci-extract`（`heavy.sh --short`）：模拟合并 koine@`27ee3c38`，第一父 main koine@`0944598e`，第二父 koine@`a8553fa4` | 退出 0；error 0；warning 5 条（`repo-missing`）与 `extractor-warnings.tsv` 相符，未登记 0、过期 0、发现编号未定义 0；没有项目读台账（`ci-extract-27ee3c38.log`） |
| 同一数据包的诊断与实体读数：本记录、状态页与工具的 README、RECOVERY、DEPLOY | 本记录只有 info `record-size`；其余无诊断；DD-318、DD-319、DD-327 读作 resolved，DD-328、DD-329 读作 open，OD-D483、OD-D484、OD-D497、OD-D498 读作本记录决定（`diagnostics-27ee3c38.txt`） |
| 提交说明 | 经 `.githooks/commit-msg` 都退出 0；没有 AI 署名（`commit-msg-check.txt`） |
| merge-tree | 对 main 干净；对本机在途的 `docs/koine-0.3-c00-t00-b3`、`docs/koine-0.3-c00-t01-b1`、`docs/koine-0.3-c01-t00-b1` 都只在状态页冲突，都是两边在只追加的表的同一处加行，编号不重；GitHub 上没有开着的 koine PR（`merge-tree.log`） |
| 私有名称检索（`git log -p origin/main..HEAD` 与 PR 文件） | 加的行与提交说明中没有本机账号、邮箱与服务账号名；PR 文件中的命中都是 main 上已有的，条数与 main 相同 |
| 外部程序 | 测试只用假 `gcloud`；没有连 GCP |

## 发现

- DD-327（中，RESOLVED）：`selftest` 的工作目录经 `~/Documents/Repository` 链接，`DirChain` 以 `O_NOFOLLOW_ANY` 打开时报 Errno 62（`deploy/w0/01-selftest-remote.log`）；本 PR 照[改法](#改法)修。
- DD-328（中，OPEN）：负责人恢复软删除的对象之后 generation 变了，工具从不跟随，审计、恢复、演练与删除都卡住；本 PR 只出设计与题稿（见上节）。
- DD-329（中，OPEN）：`restore --dest` 所给的目录本身是链接时，`Extractor` 以 `O_NOFOLLOW` 打开它抛出未捕获的 `NotADirectoryError`，打印回溯而不是说明，并在链接所指的目录下留下 `.archive-offload-tmp`；不放置任何文件（koine@fb5b5df2:tools/archive-offload/archive-offload.py:3305；探针 `w0fix/logs/probe-dest-link.log`，`26b9a37d…`）。DD-327 的核对中看到，本 PR 不改。
- （低）README 的命令表没有 `audit --remote --include-test`，DEPLOY 第 4 节 0.13 用它。

## 审查

〔待派〕

## 告知

本 PR 改共享页面 [koine 0.3 状态](../../projects/koine-0.3.md)：DD-318、DD-319 移到“已处置”，加 DD-327（已处置）、DD-328、DD-329（发现登记）与 OD-D483、OD-D484、OD-D497、OD-D498（已决定）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行)的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：规则不变。合并之后由项目会话照 DEPLOY 第 2 节重装，以真实状态目录（不用覆盖项）重跑 `selftest --remote`，并做引用扫描计时。

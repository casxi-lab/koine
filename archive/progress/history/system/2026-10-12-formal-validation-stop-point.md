# 形式化验证停止点与本地准入迁移

日期：2026-10-12（America/Los_Angeles）；下列执行时间统一为 UTC。归属既有 `system/V00/T02`、`system/V00/T04`、`system/V00/T05` 与 `system/V06/T01`–`system/V06/T02`，不新增编号。当前状态见 [System 项目页](../../archive/system.md)，关闭条件仍见 [System 计划](../../../plans/archive/system.md)。本条承接 [批准后推进](2026-10-12-formal-continuation.md) 与 [编辑器隔离修复](2026-10-12-formal-editor-isolation.md)，保留旧验收的精确输入与原结论。

## 用户指令与执行边界

用户报告 20 美元 CI 预算已耗尽，并要求先完成其他工作；两条付费运行随后取消。之后又明确“CI 配置之后统一做，先撤销涉及 CI 的改动，保证不 block 合并”。未来 CI 只考虑自托管，当前不新增 runner 或 CI 配置。两条取消请求已实际提交，GitHub 均返回成功并最终进入 `completed/cancelled`，证据上传步骤均成功；没有更改付款设置或重跑。

其后按最新指令撤销本轮 CI 阻断：workflow `381961754` 已禁用，读回为 `disabled_manually`；核对当前 main 保护完整匹配本轮 12:45 的部署、部署前为 404 后，删除该保护并恢复原先无保护状态。再次读取 classic protection 为不存在，`rules/branches/main` 与含继承 rulesets 均为空。撤销当时 PR 仍为 draft，head/base 未变，没有调用合并。历史部署与失败阻断回读保留原事实，但不再作为当前已部署状态。

远端撤销证据位于 `formal-main-integration/artifacts/formal/ci/withdrawal-20261012T155340Z/`，精确摘要与清单身份见下表。源码配置随后也已撤销，候选检查与提交身份另见下节；没有调用合并。

| 撤销证据 | SHA-256 |
| --- | --- |
| `summary.json` | `729f22fb9bc72ab73474f4a2fb2a1b50097ecaa7f4efa49ebcc371e9f65d875f` |
| `manifest.json` | `0054276208785a61f3b62129087151b20e0d98370a2088353fb7e33bfc86d3e5` |

这取代之前“暂用 hosted、后续再迁移”的执行安排。本地 required 与功能验收工具保留；CI、runner 及远端 required 保护留待统一配置，不以尚未配置的 CI 单独阻塞合并，也不把解除远端阻断解释为已完成形式化验收。本轮不启动新 CI 或 runner；源码撤销与记录同步见最终提交，不构成合并或证明验收。

## CI 源码撤销与本地检查

在 ae7048a 之后以提交 `dbfe3c8cb777c190b50806ed8fb11641a8e09618`撤销本轮 CI 配置：删除 `.github/workflows/formal.yml`、`scripts/formal_event.py`、`tests/test_formal_event.py` 与 `verification/tooling/ci-host.py`，从 targets、OW target、feature 输入登记中去掉相应 CI 输入，并修正文档及测试夹具。本地 required/feature 工具、范围迁移检查和证明义务保留。

现有 [system PR #1](https://github.com/erthoaers/casxi-system/pull/1) 已同步该提交。远端读回 head 为上述 dbfe3c8、base 仍为 `4d9ac9f535c0465b21d1a9053061c6151aa95475`，`mergeStateStatus=CLEAN`、`statusCheckRollup=[]`，仍为 draft；workflow `381961754` 保持 `disabled_manually`。e28c2c1 与 ae7048a 随候选祖先一并发布，没有新 CI 或合并；PR 状态解除阻断不构成新资格或证明验收。

独立核对确认剩余 569 项 protected 输入及旧迁移来源不变，生产 Rust、boot、Cargo、Lean 规格/定理、契约与义务均未改变；98 项当前语义复审输入哈希已刷新。该候选重新运行 feature 62 项与 formal 41 项测试，共 103 PASS、零 skip，14 个相对文档链接通过；对真实 main `4d9ac9f535c0465b21d1a9053061c6151aa95475` 的检查为 `METADATA_ONLY`。它们是本次撤销候选的新检查，不是对 ae7048a 旧执行日志的补造，也不是完整证明验收。

证据保存在 `formal-scope-migration/artifacts/formal/diagnostics/ci-withdrawal-20261012/`，含 `feature-tests.log`、`formal-tests.log`、`checks.log` 与下列收据；本轮没有重跑 qualification 或完整 required/feature，没有新 CI。build 仅澄清本地证明义务与未来 CI 部署的分工，冻结提案与模板保持原字节。

| 候选检查证据 | SHA-256 |
| --- | --- |
| `summary.json` | `7d4f487fb6a938c5abe5be0e4ed2e0a769ed1b9fe0e05528d9489620ab35b479` |
| `metadata.json` | `564655034529c976b569d996d0387773c1f07c7b17f7ed4c63a7c37d41653607` |

## 两条 hosted attempt 2 的终态

| 精确运行 | 候选与作业 | 实际作业区间 | 终态与验收 |
| --- | --- | --- | --- |
| [38245090816 / attempt 2](https://github.com/erthoaers/casxi-system/actions/runs/38245090816/attempts/2) | `dc00047b38f50bd83cac5df281c7954f291564a2`；job `114801757613` | 12:02:55–15:33:46，210.85 分钟 | `USER_COST_REVIEW_CANCELLED`；完整 required/feature 未验收 |
| [38249942100 / attempt 2](https://github.com/erthoaers/casxi-system/actions/runs/38249942100/attempts/2) | API head `e1d424ca04d120de0c200e0a004929e086613a18`；job `114819216146` | 12:51:12–15:34:32，163.33 分钟 | `USER_COST_REVIEW_CANCELLED`；完整 required/feature 未验收 |

两条均为 GitHub-hosted `macos-15` ARM64。每条冷构建 56 条命令全部 exit 0；随后九类、两个后端配置的资格检查及安装封存成功。dc 工具回归为 244 PASS、1 SKIP，PR 为 268 PASS、1 SKIP；跳过项是冷构建前尚未安装 pinned Lake 的 backend smoke，不将总数写成全部 PASS。构建、资格、seal 均不等于 Rust 证明或功能验收。

PR 的实际 checkout 是合成 merge commit `55a4b093c4a1c5f70489adc7e04547e6b9c7dae7`，不是 API head。事件收据、当时 merge ref 与 Git 对象已核对：有序双亲是 main `4d9ac9f535c0465b21d1a9053061c6151aa95475` 和上述 e1d424c；merge tree 与 head tree 一致，元数据预检为 `METADATA_ONLY`。

两份归档均保存 wait-core 36、REF 24、OW 132 个已审计定理的 leaf 收据，以及 REF 4 / OW 14 个实际 Rust 负例记录。负例已核对原始/变异源码差分、提取与生成代码类型检查成功、映射证明的正常 exit 1；取消或信号不计入预期语义拒绝。这些是保留的局部证据：

- dc aggregate 的已保存字面状态为 `REQUIRED_TARGETS_VERIFIED`，15:31:16 写入收据；但完整 required 命令尚未观察到 exit 0，`required-proofs.log` 为空，不以写入时刻冒充最终复核或进程完成。
- PR aggregate 的已保存字面状态仍为 `RUNNING`，其中仅登记了 wait-core 与 thread-references；OW 成功状态的 leaf 已保存，但未据此追加或改写 aggregate。
- 两次均无完整 feature 收据，`feature-result.json` 为空；正式功能门的 Rust host、target build、QEMU 均 NOT RUN。准备构建工具成功不替代执行这些阶段。新硬件、SMP、整核或二进制证明均未验。

归档摘要及 manifest 位于各自 system 工作树；attempt 1 的 HTTP 504 失败记录未覆盖。所有 ZIP 的 GitHub digest、CRC、唯一安全路径以及归档文件清单已读回核对。dc 共 157 个归档文件、873 项收据/日志/生成物/副本清单绑定、880 项精确候选源码 blob；PR 为 131、872、882，另包含上述事件身份核对。

| 工作树与摘要路径 | SHA-256 |
| --- | --- |
| `lean-wait-refinement/artifacts/formal/ci/38245090816/attempt-2/archive-summary.json` | `ec421aa2ddef8a02da80d58591725714c51456c972bad22c107754fd4311ddcf` |
| `formal-main-integration/artifacts/formal/ci/38249942100/attempt-2/archive-summary.json` | `1b3d304d944286188904177349bfda49be376595f07822d75d80140b540588f1` |

两份均为 `formal_acceptance=false`、`whole_kernel_proved=false`。CI 未上传完整 sealed 工具树及私有执行副本；本次核对归档文件、收据与声明的清单身份，没有在离线环境重跑实际工具树验证或证明，不能称独立便携证明证书。

## dc00047 本地完整门的目标超时

原 `lean-wait-refinement@dc00047` 的本地 feature 于 11:50:16 启动。OW target 于 12:46:13 开始，15:46:15 达到既有 10,800 秒目标预算，实测 10,801.508 秒；required 命令 exit 130，最外层 feature 进程实际 exit 1。这是本地预算触发，与上述用户费用取消分别记录；没有修改预算后自动重跑。

wait-core 36 条审计及 REF-01–07 / 24 条定理、4/4 负例已被该次 aggregate 接受。OW baseline 为 `VERIFIED`，已严格接受 13/14 负例；最后 OW-NEG-14 未完成，其 leaf 为 `FAILED/INVALIDATED`，`WaitProof.Refinement` 检查被信号中断（exit -15），`source_stability=INTERRUPTED`。该项不算 `EXPECTED_PROOF_REJECTION`，没有用其它运行中已完成的同名负例补齐本次收据。

最终 aggregate 与 feature 均 `REJECTED`，OW wrapper 为 `FAILED`。本次 Rust host、target build、QEMU 和 editor 均 NOT RUN。15:48:15 的只读清理观察未发现已知 owned PID 或带该次精确运行路径的剩余进程，没有观察到 cleanup 错误；checkout 仍为 dc00047 且干净。收据中通用的 “interrupted or cleanup failed” 文本不被解释为已经发生 cleanup 失败。

以下路径均相对 `lean-wait-refinement`：

| 原始收据 | SHA-256 |
| --- | --- |
| `artifacts/formal/features/20261012T115016.793955Z-0eead4/receipt.json` | `18dcddb56ee2f05c7c8b18ddcb755e1af67747731345ff87c7f936a778072ca6` |
| `artifacts/formal/gates/20261012T115017.217219Z-d1dc6cd6/receipt.json` | `013567cf3802b048b7c2e504b4a6f52ad8d1c0a79be80943314ef5e2aad8f671` |
| `artifacts/formal/object-waits/20261012T124613.844076Z-052248be/receipt.json` | `b14ff26a5ed5dfbfb1a8161b22ce031a7cfda0f3c8b0b732fba75be7628ed54a` |
| `artifacts/formal/features/20261012T115016.793955Z-0eead4/TARGET_TIMEOUT_OBSERVATION.json` | `4a28033fdc853e68e5e0057d68a26871eb403d2e026803362a36a93a8f8b8cd6` |

## 本地范围迁移实现与独立复审

独立工作树 `formal-scope-migration` 本地提交 `ae7048a885a9344564ab589f608174428134fa74`（`feat(formal): validate additive proof scope migrations`），从编辑器修复 e28c2c1 派生；生产 Rust、旧 Lean 规格/定理、目标登记与遗留 baseline 不变，当时没有 push 或 CI；随后随上节撤销候选同步现有 PR。

检查器读取实际 review base 的 Git blobs，保持旧功能/义务对象与旧证明输入，核对新增契约、公开定理、提取根和源码负例的完整映射；仅按真实旧源码导出新旧函数体遮蔽边界，拒绝额外未证变化。迁移须带绑定精确旧/新输入的 manifest，普通后续 PR 仍冻结 baseline；元数据不认证独立审查，也不是实际证明。

103 项针对性测试通过：feature suite 62 项（原 35 加迁移 27，不重复计数），formal suite 41 项。该轮测试结果保留于执行工具输出，没有另存磁盘日志；元数据检查结果为 `METADATA_ONLY`。独立复审曾复现缺新增 contract negative ID、缺新 public theorem failure map 仍被接受；修复后原两个真实 Git 反例均明确拒绝，并补齐新增负例来源/义务归因与所选负例覆盖、target 和语义复审输入绑定。

真实 target 的 `scope_admissions` 仍全部为空，只有固定 synthetic adapter 验证协议；本轮没有释放新生产函数体、增加实际证明覆盖或完成一次真实范围迁移的全门验收。既有 V06 COMPLETE 仍仅指历史 SYS-WAIT-001 本地试点。新的范围仍须独立契约、真实 adapter、资格与精确候选完整门，不能用本次 103 项元数据测试替代。

## ae7048a 的独立普通回归

在不启动新正式证明或 CI 的前提下，使用完整历史的干净临时 clone 对 `ae7048a885a9344564ab589f608174428134fa74` 执行一次普通回归，真实 review base 为 `4d9ac9f535c0465b21d1a9053061c6151aa95475`。15:54:30–15:55:14 的 18 条命令全部实际 exit 0，用时 44.40 秒：851 项 Rust 测试 PASS、6 项既有 fixture 测试 ignored/NOT RUN，fmt、host/target clippy、用户 bundle/目标 ELF 构建和 84 项 ELF/等待等协议测试通过；单 CPU QEMU virt 一次启动内两轮等待集成周期 PASS。

该 clone 使用 Python 3.14.8（仓库允许 3.11 及以上）、rustc/cargo 1.99.0、LLVM 23.1.1 和 QEMU 11.1.2；没有更新工具。源输入前后一致、checkout 干净，18 项命令日志与 ELF/QEMU 摘要哈希已读回核对。结果是 `PASSED_ORDINARY_REGRESSION`、`formal_acceptance=false`，远端 CI 与硬件均 NOT RUN；它不补成此前 dc 超时运行的完整门成功，也不验收 ae7048a 的新工具资格或实际新增证明范围。

原始 clone 为 `/private/tmp/casxi-local-regression-ae7048a-20261012-6fwr4p9v/source`，以下路径均相对该 clone：

| 普通回归证据 | SHA-256 |
| --- | --- |
| `artifacts/local-regression/20261012T155430.123704Z/receipt.json` | `36a9ce25f713571b7cd3f4a7b23204378aa2ce54cfb63725634637b3753b5b89` |
| `artifacts/casxi-qemu.elf` | `4c57957054338acef6137883f935cbd03fbb38542e1f0767fbd29f9a32477fcd` |
| `artifacts/qemu-waits/20261012T155512.242155Z-virt/summary.json` | `dbd37a2bf4e76807d93ae84e28d17ab6684da811ccca3dd2d16dbebe4ce99109` |

普通回归另已最小归档到 `formal-scope-migration/artifacts/local-regression/20261012-ae7048a/`，保留 22 个原始文件、11,620,373 字节：原收据、18 份命令日志、QEMU 汇总/串口与 ELF，复制前后逐项 SHA 相同。manifest SHA-256 `7d49375f968d1d8aa9cae00f380368e24208eb4e6a7aaf9f1c4a6c17e78dd49e`；原收据仍保留测试 clone 路径和 885 项前后源码 hash，未复制完整 source/target/tools，不冒充新的执行或源码证明包。

## 编辑器修复与剩余责任

`e28c2c15b32ed750b6cfc28e77ea7adf131d68e7` 已有本地工具测试和 tiny Lake 隔离烟测，边界见 [修复记录](2026-10-12-formal-editor-isolation.md)。其变化进入 qualification 输入闭包，旧 seal 不能直接作为该候选或其 ae7048a 后继的正式资格；新 qualification、seal 和完整 required/feature 门尚未验收，本次没有启动它们。

`system/V00/T02` 保持开放；`system/V00/T04` 的扩大权限域定理不能因局部叶子证据关闭，`system/V00/T05` 的完整生命周期及调用/引用账本仍开放。下一步只整理本地设计、证据与受审候选；本轮 CI 配置与远端阻断撤销，CI/runner 统一留后续且只考虑自托管；后续配置不作为当前合并前置。历史 V05/V06、低层设计契约和功能/硬件成绩保持原范围，不回写成此次候选通过。

## 用户批准后的 main 合并

用户在获知 CI 已撤销且完整本地证明验收仍未完成后明确“批准合并”。2026-10-12 17:58:38 UTC，[system PR #1](https://github.com/erthoaers/casxi-system/pull/1) 已通过正常 merge commit 合入 main，合并提交为 `2d64c78516779885d8200a4d5fe02430372b5b2f`；精确父提交为旧 main `4d9ac9f535c0465b21d1a9053061c6151aa95475` 与获批候选 `dbfe3c8cb777c190b50806ed8fb11641a8e09618`。远端回读确认 PR 为 MERGED、main 指向该提交，合并树与获批候选逐树一致；未删除主题分支、工作树或原始证据。

合并回执保存在 system 的 `formal-main-integration/artifacts/formal/merges/20261012T175917Z-approved-main/system-merge.json`，SHA-256 为 `17ac394655b74ffc2d04c67ff368c6905086e9d895938540707e2de059c0b587`。合并前两仓检查列表均为空、运行与排队均为 0；合并后 system workflow 仍为 `disabled_manually`，build 无 workflow。本次不配置 CI 或 runner，也不重跑付费任务。

本次授权为合并现有成果，不是将未完成的证明改记通过。合并回执明确 `formal_acceptance=false`、`whole_kernel_proved=false`；新 qualification/seal、完整 required/feature 及 `system/V00/T02`、`system/V00/T04`、`system/V00/T05` 仍按上文保留开放边界。现有历史证明、普通回归和低层可行性结论继续绑定各自原始提交与收据，不重新标为此 main 提交的完整验收。

# 0.3.0 功能、性能与候选资格接续

用户明确授权继续完成 0.3.0 剩余工作并使用多个子智能体。此前暂停截至此处结束；旧检查点和结果不覆盖。当前工作 IN PROGRESS，正式候选资格 NOT RUN。

## 固定来源与责任

- 集成从 `main@0e4f810018e6ea60a1ce7d2b78739a52bb8c0f53` 建立 `release/v0.3.0`，工作树 `casxi-cas/v03-integration`。固定功能 `0c5f0c57a8cc0754720cf2e5f0fdacac6dfa9e6f` 已无冲突合入，完整功能验证通过后提交为 `ea5fefd6438f7651fab28a0fe2aa0b4f64220699`。随后 `a1fd4df` 的既有性能改动已合入待验证内容；三个文档冲突保留两侧相关说明，生产代码自动合并，该既有性能合并已提交为 `307cf87`，聚焦 release 根测试 PASS；完整 debug 入口曾触及 900 秒上限，失败保留。后续工具合并至 `bb83fe8`，最终组合验证尚未完成。
- P05 独占原 `v02-performance`，从 `a1fd4df` 与 stash `f2cb87a508de477afce1882f8074b2b3e6d96260` 精确恢复；stash 保留。旧分流二进制基于 `6e18830`，没有 P04，先完成原冻结矩阵独立实验；最终功能与优化组合需重新构建、验证与测量。
- P06/T00–T04 在 `v03-beta-performance` / `test/v03-beta-performance` 开发分批语料、完整请求/API、独立分配与参考适配，只交付 beta 基准，不提前算作 0.4 首轮优化。
- 发布门在 `v03-release-gate` / `ci/v03-release-gate` 补充分阶段覆盖和原始证据审核。alpha 仍需实现/功能验收，beta/mature 必须具备相应性能证据；历史统计失败不能由工具改动变为通过。
- 全部新工作树从真实固定源码建立；最初沿用 `0.3.0-dev.1`，集成树已在 `f25cf99` 改为待验收 `0.3.0`。不移动 `v0.1.0`/`v0.2.0`，不消费 F32–F40 未提交规划。

正式原生测量在同一宿主串行排期，停止并发编译与测试；程序开发可并行。原生/分配/参考各自保存来源和失败，Mac 与 Homelab Linux 不混算。

## main 自动监测回读

[38101640722 / attempt 1](https://github.com/erthoaers/casxi-cas/actions/runs/38101640722) 于 `2026-10-11T01:37:44Z` 结束，head `0e4f810`，workflow SUCCESS；性能仍为 COMPLETE / MONITOR_ONLY，统计 INCONCLUSIVE，0 failures / 132 uncertainties。这是合并自动触发的运行，不是为了替换前次 FAILED 的重试。

本轮独立从原始 JSONL 重新审核，结果与缓存分析完全一致。58 份 CPU 观测健康 PASS；不确定项为 7 项 A/A p50、50 项 A/A p95、22 项 p50 回退界与53 项 p95 回退界。`balanced_sum_256` p50 比值 `0.996254`，p95 比值 `1.015039`、95% 区间 `[1.000127, 1.478259]`；同轮 A/A p95 比值 `1.236411`、区间 `[0.907229, 1.565592]`。上述波动不证明先前失败无效或已经找到原因。

原始文件保存在发布检测工作树 `artifacts/release-ci-validation/homelab-run-38101640722-attempt-1/downloaded-artifact/`，紧凑审计为上层 `result-inspection.json`。性能收据 SHA-256 `5ac38540e8b5db1557f55e7aac3fef51f1495dc16db629657cd0baec3b7fa7bf`。前次 `38100374305` 的 1 failure / 111 uncertainties、`balanced_sum_256` p95 比值 1.336805 继续保留在 [CI 记录](2026-10-10-release-lifecycle-and-ci.md)，本轮没有取得 RC 资格。


## 本轮功能与受控排期

功能整合收据 `v03-integration/artifacts/validation/20261011T013902.890585Z/summary.json`：70 个命令全部 PASS，debug/release 测试、PTY 和全部独立参考组通过；来源清单 SHA-256 `7c9bc6a5143f593de042b7dfc5d2ca6fc2f112747f0c6a87a7d3e783028eaaab`，`source_unchanged: true`。这只授予该功能树的正确性结论，不授予待合入优化、正式性能覆盖或 RC 资格。

P05 原冻结分流实验于 `2026-10-11T01:57:21Z` 开始：八批、两引擎、完整/API 两层；原生期间其他本机工作只编辑/阅读，停止编译、测试和数学批量检查。原始输出为 `v02-performance/artifacts/p05-resumed/isolated-measure/`，执行身份为其父目录 `measure-execution.json`。独立分配测量随后执行，最终功能/性能组合需重新冻结和测量。

P06 最终本轮方法语料为 1,312 条请求，其中 64 条是同一数学输入的扩展预算对照，不增加独立实例数。子族清单分别标记已预检与 NOT RUN；默认资源拒绝、算法预算不等价的有界整数分解和保留积分分区呈现，不能作为普通吞吐覆盖或等价参考排名。用户程序独立数学结果与语言/生命周期契约分开核验。当前适配器和新增子族仍在开发，正式基准尚未开始。

## 固定同源 CI 对照

仅预先安排一次 [38103044086](https://github.com/erthoaers/casxi-cas/actions/runs/38103044086)，候选与基线均为 `0e4f810018e6ea60a1ce7d2b78739a52bb8c0f53`，用途是比较单二进制 A/A 与分别构建的同源 A/B，以及 `balanced_sum_256` 的批次/首样本位置。计划先于运行冻结：`release-qualification/artifacts/release-ci-validation/equal-source-control-plan.json`，SHA-256 `fd9fa4dd6fd43364a3ab25de3ca3eeaa810b3927a13133ea59370073dedffe4d`。固定 94 请求、4×40 A/B、2×40 A/A、3 次分配及 20 次取消；运行已于 `2026-10-11T02:02:55Z` 完成。不授予发布资格、不自动重跑至绿色，也不以同源波动直接推出具体系统原因。


收据 SHA-256 `80a37152fb7a653710cadce542cbf4f1d904bd8409eb353b23abe14c70f7a043`；工作流 SUCCESS，性能状态仍为 `COMPLETE / MONITOR_ONLY / INCONCLUSIVE`，0 failures / 133 uncertainties。`balanced_sum_256` 同源分别构建 A/B 的 p50 比值为 `1.03315`，95% 区间 `[1.00026, 1.05814]`；p95 比值 `1.20787`，区间 `[0.76681, 1.49375]`。四批 p95 比值依次 `1.49375 / 0.76681 / 1.02406 / 1.39167`；同一二进制 A/A 的 p95 比值 `0.99861`，区间 `[0.97936, 1.01785]`，分配及 work 相同。这确认本次同源观测也有批次漂移，不能将差异直接归因于算法，也不追认先前失败；最终候选仍需原定严格样本量与独立审核。

## 完整验收环境与计时边界

所有正式 native sidecar 与主验收必须使用相同平台、架构、编译器、runner 节点/镜像及控制配置，且绑定同一候选源码。不能将本机五参考库结果拼入 Linux strict 收据。Homelab 的当前镜像缺少 SageMath/Giac 与热点工具；正在独立 `homelab-build-cas-profiler` 工作树准备完整镜像。首个仅 profiler 的临时镜像已在远端非 root 构建 smoke 中取得实际 Rust 源文件/函数与 70,010 条 Callgrind 指令；仍未发布或切换。后续完整候选增加固定 SageMath 10.9、Giac 与依赖清单，受限 runtime、发布、GitOps 与真实 CAS 画像尚待验证。Callgrind 计数不属于 native 时长。

原冻结 P05 分流计时窗口内记录两项主任务 I/O 偏离：约 `02:10:40–02:11:00 UTC` 的误宽范围文本扫描已取消，以及约 `02:16 UTC` 的 Homelab 工作树检出（3,635 文件，约 12 秒）。没有因此删除样本或把该次计时称作完全空闲；这批用于原实验方向判断，最终源树严格验收仍另行独占运行。独立分配阶段允许低优先级功能构建，但其计数不得改作时长/RSS 证据。


## 2026-10-11 UTC：集成与完整工具候选

本地集成已含发布覆盖门 `3d89314`、P06 工具 `88df006`、执行容量门 `0224eda`（集成 cherry-pick `bb83fe8`）。新增门分别验证阶段覆盖、原始证据、固定外部参考、真实存储与剩余 wall time，不能更改历史 FAILED/INCONCLUSIVE。P06 工具 35 项、参考适配 20 项及已有发布工具 51 项 Python 检查 PASS；Clippy 与格式检查 PASS。P06 的工程全语料普查为 1,249 成功 + 63 ResourceLimit，三种二进制一致且最终零存活；这不是完整独立数学验证或正式性能基准。固定 600 次取消已观察到正 work 的运行中取消。正式同源 Linux 时长、完整资源与热点尚未执行。

P05 旧分流 1,662,400 条原生观测已收齐，43 个目标八批均加速，但独立分配发现 5 个峰值回退，故没有直接采用。新路径先做带预算保留的整数 primitive-content 准入；非 primitive 矩阵回到原有理消元，保留后端完整 work 预算。17 个代表/反例的 816 条预算检查无新失败，34 个 case/layer 的独立分配均无超过 5% 的峰值回退；奇数公因子路径仍有额外扫描/work/分配开销，不称作零成本。完整 1,576 请求的两来源、两层、默认/扩展预算共 12,608 条记录无错误答案或原成功变失败，最终 18,912 条分配普查仍在执行。独立验证入口还保留一次 release 编译 300 秒超时，不能把此失败归为算法退化或写作通过。

新的完整 runner 镜像 `9bb801b4a5e97524e57230def8f8e4477b85ed1899f80c8189b7b5866770cde1` 已远端构建并通过构建 smoke、本地 OCI 校验及构建资源清理，含 SageMath 10.9、Giac 与 Callgrind。所有者已明确批准该镜像候选上传、隔离运行、通过后 GAR `v0.1.1` 发布及独立回读、两个 PR 条件合并。构建 [PR #125](https://github.com/erthoaers/homelab-build/pull/125) 与 GitOps [PR #149](https://github.com/erthoaers/homelab/pull/149) 已建立；GitOps 八项 CI PASS，构建 CI 部分仍排队。首个候选交接在 1,744,830,464 字节处超时 FAILED，清理 PASS，未触发正式发布。失败回执在构建工作树 `progress/workstreams/software-delivery/private/cas-runner/casxi-stage-032436-1f8451/`；正在补同偏移有限重传及块 ACK 校验，仍使用已批准的原摘要。线上镜像仍为旧 `v0.1.0`。


P05 完整工程内存收据随后 COMPLETE：18,912 次观测、3,152 个案例/调用层对照；最大峰值比为 1.0，无超过基线的峰值，全部最终 live/minimum 计数归零，共 72 个 case/layer 分配计数发生变化。原始输出哈希经主任务重新核对，结果一致。范围仍为原有理后端对新 primitive guard 的工程对照，不是冻结 0.2.0 与最终组合的发布证据，资格保持 NOT_DECIDED。原始目录为 `v02-performance/artifacts/p05-resumed/primitive-admission-experiment/full-regression/`；功能 release 编译和最终 Linux 资格仍待完成。


后续 P05 独立功能验证 `artifacts/validation/20261011T034835.152009Z/summary.json` 全部 PASS，源码保持不变；此前 release 编译超时保留。生产分流及固定计划工具分别以 `d0652c7`、`bdca756` 提交，本地组合 `7fbc368` / `0c90661` 已合入，文档相邻插入冲突保留 LU 与 guard 两段。独立静态复核确认 Matrix 未新增持久统计缓存，LU/形状/存储实现未被误改，取消与接收方约束仍由完整功能回归验证。

候选镜像第二次交接 `casxi-stage-034216-9b836c` PASS / cleanup PASS，全部 2,925,129,216 字节及远端 OCI 摘要匹配已批准 `9bb801b4a5e9…`；首个失败回执未改写。隔离运行 `casxi-runtime-035422-49730c1a` RUNTIME_PASS / cleanup PASS，SageMath 10.9、Giac 1.9.0、Rust/Callgrind 均完成实际 smoke；这是镜像工具验收，不是 CAS 性能验收。构建 PR #125 的最终传输修复 CI `38109137778` 七项适用检查 PASS，三项无关 Authentik 检查 SKIPPED。已按所有者批准启动同摘要 GAR `v0.1.1` TaskRun，正式回读、启用与 CAS 严格资格仍待完成。

采样接线 `dfdb3b6` 先完成所有矩阵资源/生命周期与完整数学验证，再汇总四组真实诊断墙钟成本；预算不足不会减少既定样本或改统计门。独立复核补充了两个需要收口的边界：预算输入必须在采样前保存不可变快照，避免最终元数据更新破坏回放；未知紧预算成功转失败不得仅凭固定 reviewer 字符串自动接受。最终组合仍未发布，`v0.1.0` / `v0.2.0` 标签不变。


## 最终组合验证与完整 runner 正式发布检查点

`2026-10-11 UTC` 本地集成固定为 `ef636fbd1471c2ba304bb4d8fc1b83816fe297fc`，分支 `release/v0.3.0`，工作树 clean。完整生产文件清单摘要仍为 `8d7dd4dd03a7561c89701cf6d2809f6cae2a87aa6fd09a87e7effa520cb151f7`；预算输入不可变快照、PVC 顶层 alias 处理、紧 work 成功边界拒绝、最终文档接线均已合入。生产摘要不变不等于验证源码清单相同，必须使用最终全部文件绑定的收据。

前次 `v03-integration/artifacts/validation/20261011T040022.395516Z/summary.json` 明确保留 FAILED：`debug-tests` 退出 101，CLI 测试仍硬编码 `0.3.0-dev.1`，与候选包 `0.3.0` 不符。`cc618e2` 已改为读取 Cargo package 版本，聚焦 debug/release CLI 检查通过；这不是数学算法修改，也不把旧收据改为 PASS。最终源树的完整入口 `artifacts/validation/20261011T040817.346598Z/summary.json` 随后完成 PASS，收据 SHA-256 `c358d1970c00b53a63db9a05798360dee714989dad52d886c2a4ab831827df32`；绑定 `ef636fbd1471c2ba304bb4d8fc1b83816fe297fc`、空 `git_status`、`source_unchanged: true` 与完整源码清单 SHA-256 `cbbe4c268e97c8475511d650f9b10dd34b752ae5e6021ff5b9be19ccca567c40`。全部 72 个命令 PASS，debug/release 各 399 项 Rust 测试与各 19 组独立参考 PASS；312 项工具测试完成，基础 discover 的 1 项环境跳过单列，末尾 7 项真实外部参考测试全部 PASS、无跳过。完整功能结果不代替严格 Linux 性能采集与 RC 资格。

同一完整 runner 摘要 `9bb801b4a5e97524e57230def8f8e4477b85ed1899f80c8189b7b5866770cde1` 已正式发布为 GAR `v0.1.1`，后续独立回读全部 17 层、2,925,097,513 字节 PASS；该字节数是正式 registry 分层回读量，与前述 OCI 交接文件大小不是同一个口径。权威回执在 `homelab-build-cas-profiler/progress/workstreams/software-delivery/private/cas-runner/complete-tools-05/formal-release-01/independent-full-inspect-20261011T035752Z.json`，SHA-256 `bb49e1b160db71fa8894fbdf833b833160de8c1b89f6e97c581e9b6594414215`；PUBLICATION 与 CLEANUP 记录同目录。先前 `casxi-stage-034216-9b836c`、`casxi-runtime-035422-49730c1a` 的上传、受限运行、root-owned 只读封存与清理 PASS 保持各自身份；首轮上传失败仍保留。

构建 [PR #125](https://github.com/erthoaers/homelab-build/pull/125) 的公开记录 head 为 `4be9c7`，最后两项 CI 尚未完成；GitOps [PR #149](https://github.com/erthoaers/homelab/pull/149) head `b8145fcff6f84b48def316df444310eabe007d74` 的 CI PASS。检查点时新镜像尚未启用，正式 Linux 成本预检、完整性能采集及最终 RC 资格 NOT RUN。镜像发布与工具 smoke 不等于 CAS `0.3.0` 完成或正式 QUALIFIED。


随后构建 PR #125 以 `7cfdffc246968e6403f7b5ef5153f50238f649a5` 合并，GitOps PR #149 以 `0e58c123430813b7ef0cb456c78fb1a461c0a7c0` 合并。`2026-10-11T04:30:48 UTC` 的 `homelab-build-cas-profiler/progress/workstreams/software-delivery/private/cas-runner/activation-v011-20261011/activation-result.json` 为 ACTIVATION_PASS，SHA-256 `a809905570bdd923617d099b654646ad89a28a83decef57f34a3a2d68ef90514`。Helm Ready / revision 2，实际 AutoscalingRunnerSet 的镜像与 `CASXI_BENCH_IMAGE` 均绑定 GAR `v0.1.1@sha256:9bb801b4a5e97524e57230def8f8e4477b85ed1899f80c8189b7b5866770cde1`。首次 leaf 等待依赖超过 50 秒的 timeout 保留，随后依赖自然收敛；没有重启共享 controller 或调整其他池。

启用未改变 PVC 20 GiB 与 work volume 24 GiB；PVC/PV 身份保持，实际 Pod/imageID、持久 marker、真实可用空间与首次拉取仍待第一个 CAS job 回读，不能由 Helm Ready 推定冷拉或性能通过。CAS 同一 `ef636fb` 已推送并建立 [PR #2](https://github.com/erthoaers/casxi-cas/pull/2)，自动 monitor [38111843352](https://github.com/erthoaers/casxi-cas/actions/runs/38111843352) 在本次交接时 QUEUED、无完成结果；严格 Linux 成本预检/完整性能采集与最终 RC 资格仍为 NOT RUN。当前只完成最终源树功能验收、镜像发布与配置启用，不将 `0.3.0` 标为完成或正式 QUALIFIED。


## 首次新候选 monitor 完成与上下文布局修复工程检查点

`2026-10-11 UTC`（本地仍为 `2026-10-10 America/Los_Angeles`）追加完成结果；上文 QUEUED 保留为当时检查点。[38111843352](https://github.com/erthoaers/casxi-cas/actions/runs/38111843352) 工作流 SUCCESS，原始收据为 COMPLETE / MONITOR_ONLY，分析 **FAILED：1 failure / 153 uncertainties**。唯一硬失败为 `algebra_resources/error_infinite_1: peak allocation regression`：峰值 `1,895 → 2,023 B`，增加 128 B（+6.75%），超过原 +5% 门；两侧均为 9 次分配、1 次重新分配、最终存活 0 B，work 均为 13。全部不确定项与原始失败保留，未调阈值或重跑至通过。[CAS PR #2](https://github.com/erthoaers/casxi-cas/pull/2) 已转 draft，不合并，也不授予 RC 资格。

原始文件位于 `casxi-cas/v03-integration/artifacts/github-pr-monitor-38111843352/release-performance/`，`receipt.json` SHA-256 为 `f628e70757accf69f9cd03ae4614d3bee05f0df5daff34ff18b9f2a97478aaf4`。独立原始重放 `audited_analysis` 与收据分析一致；58 份 telemetry 检查 PASS、0 errors / 0 warnings。Linux 功能验证 33 条命令 PASS，原始日志审核与源码绑定通过；本轮 `all_references_enabled: false`，不把本次功能检查说成全部参考组重跑。候选实际使用 GitHub PR 合并提交 `2b90d17ee9602f3e065128dfa3d5ecaa1c3f608c`，完整源码清单 SHA-256 `cbbe4c268e97c8475511d650f9b10dd34b752ae5e6021ff5b9be19ccca567c40` 与此前已审 `ef636fb` 源树一致。固定基线仍为 `v0.2.0 / 1fb3165`，monitor 的有限采样不替代 P05/P06 的完整严格计划。

首个 job 的只读证据在 `homelab-build-cas-profiler/progress/workstreams/software-delivery/private/cas-runner/first-monitor-run-38111843352/`。实际 Pod UID `8996ac6e-04c7-403d-b6fe-6e1642d1b60e` 的 imageID 完整摘要为 `9bb801b4a5e97524e57230def8f8e4477b85ed1899f80c8189b7b5866770cde1`，与已批准镜像一致；imagePullPolicy 为 `IfNotPresent`。runner 有 Pulling / Pulled 成功事件，但同摘要候选层可能已缓存，不宣称完整冷拉。`04:32:19 UTC` 读回 `/evidence` marker 为 `casxi-cas-performance-v1`、可用空间为 20,332,085,248 B；work 仍受 24 GiB emptyDir 配置限制。这是定时快照，不是执行峰值上界或正式容量资格。

峰值调查将 128 B 增量定位为新增 `Limits` 字段令 `Context` 增大 32 B，再乘上下文向量的容量 4。正在验证的修复将 `call_frames` 向量头延迟到首次函数调用分配，工程布局 `Context 248 → 232 B`。证据保存在 `casxi-cas/v03-beta-performance/artifacts/context-layout-fix/`：`public-probe-build.json`、`public-candidate.txt` / `public-fixed.txt` 的 54 条函数边界结果与 work 完全相同；另列的生命周期观测保留首次函数调用 +24 B / +1 次分配、复用不重复增加、最终 drop 0 B。`algebra-probe.json` 与 `algebra-{candidate,fixed}-error_infinite_1.jsonl` 使用未改动的冻结 harness 和实际 debug 库，本机工程峰值为 `2,023 → 1,959 B`，相对原 1,895 B 基线仍增加 64 B（+3.38%）。这些是工程正确性/分配证据，不是原生时长或 Linux/strict 正式接受；无效旧 rlib 的 `stale-dev1-*` 探测不作为依据。修复源码移交及最终验证仍待后续记录，本检查点不宣称修复已交付。


## 上下文修复集成与最终本地候选验证

`2026-10-11 UTC` 追加，前述工程检查点及首次 monitor 失败完整保留。`call_frames` 延迟分配修复从源提交 `db2fbfe` 移交，在集成树为 `134b292ef7750e386483fee5af2f5b534ef82891`；当前最终本地候选 `0fb719a894ba60dfb3abb0a49cfe15959fc0b3d6`、工作树 clean，已推送至仍为 draft 的 PR #2。末次提交只将 `fixtures/release-work-contract.json` 的生产源码摘要更新为 `821c239483d704c64ed96bfb24a8c65aac3f43995273eb9b03663b51adcf76c3`；独立复核确认既有案例与预算/计量条款不变，没有新增豁免。

新审计归档位于 `casxi-cas/v03-integration/artifacts/reviewed-work-lazy-context-final-01/review/`。`index.json` SHA-256 `689aebabbdbd1c59d080d06e43ce86cd7697fd807adfe7b645310264f3eb7eec`，`release_eligible_source: true`，`expected_contract` 与已跟踪文件逐字节一致；24 个案例的 144 条默认/紧预算结果与原证据相同，53 个归档文件的实际摘要独立核对 PASS。这是绑定新源码的计量审核，不将 development 证据改名为正式收据，也不替代完整性能资格。

最终本地完整功能入口 `casxi-cas/v03-integration/artifacts/validation/20261011T051032.072880Z/summary.json` 为 PASS，SHA-256 `5a9905d8503b599a82bfa788303d0b2762e0c9686534f8d763ebaab022493690`；绑定上述 `0fb719a`、空 `git_status`、`source_unchanged: true` 及完整源码清单摘要 `97f2ff52446f6e7a622029e6cfa0f26c2f55a911e9944ca7541a51407de75ebb`。72 个命令全部 PASS，debug/release 各 400 项 Rust 测试和各 19 组独立参考通过；312 项工具测试完成，其中基础 discovery 的 1 项可选环境跳过保留，另行实际 SageMath/Giac 参考测试 7 项 PASS、无跳过。该收据授予本地功能结论，不授予新布局的 Linux 内存或严格时长结论。

新 monitor [38113959136](https://github.com/erthoaers/casxi-cas/actions/runs/38113959136)（job `114395020972`）在本检查点已通过 Linux 功能检查、正在采样，最终原始收据与统计结果尚未完成。没有为记录更新访问集群或工作流，也没有在采样中运行额外负载。严格 Linux 验收仍为 NOT RUN，P05/P06 保持 IN PROGRESS，PR #2 仍为 draft；本轮后续结果须另行审核，不覆盖首次 `38111843352` 的 FAILED / 153 uncertainties。


## 布局修复的 Linux monitor 结果与合并检查点

`2026-10-11 UTC` 追加实际完成结果，前述 draft、采样中和首次失败均保留为原检查点。[38113959136](https://github.com/erthoaers/casxi-cas/actions/runs/38113959136) 收据为 COMPLETE / MONITOR_ONLY，分析 **INCONCLUSIVE：0 failures / 161 uncertainties**。其中 A/A p50 噪声 48 项、A/A p95 噪声 47 项、p50 回退界 20 项、p95 回退界 22 项，另有 24 项 work 变化尚未在该 monitor 挂载 review；未通过减少样本或修改门槛消除它们。原始重放 `audited_analysis` 与收据分析完全一致，独立范围审核 PASS；这仍不是统计 PASS 或严格发布资格。

原始收据位于 `casxi-cas/v03-integration/artifacts/github-pr-monitor-38113959136/cas-performance-38113959136-1/release-performance/receipt.json`，SHA-256 `77a6689a84494f54b31f7d9dc093ea58ec8e8b5c6a1f8579dcc70a0617183ac3`。`error_infinite_1` 的真实 Linux 峰值为 `1,895 → 1,959 B`（+64 B，+3.38%），两侧均为 9 次分配、1 次重新分配、最终存活 0 B；首轮 `2,023 B / +6.75%` 的硬内存失败已在修复后消除，旧失败收据不改写。58 份 telemetry PASS、0 errors / 0 warnings。Linux 功能 33 条命令 PASS，`functional/summary.json` SHA-256 `a0fdfff75ca310699df5f127e11cf0a45d931e1f02e2678ed325b982e5528dc3`，`source_unchanged: true`，完整源码清单摘要仍为 `97f2ff52446f6e7a622029e6cfa0f26c2f55a911e9944ca7541a51407de75ebb`；该功能阶段没有启用全部外部参考，不扩大为全部参考组的 Linux 重验。

在上述审核后，[CAS PR #2](https://github.com/erthoaers/casxi-cas/pull/2) 于 `2026-10-11T05:38:34 UTC` 合并为 `main@16fa3b7d1d7cca5a8237ca684c93b25716e6c7c0`。本地已更新的 `origin/main` 回读确认该 SHA，tree `b6a12069c29d6f2f68a60b93e254787d43197e61` 与已验候选 `0fb719a` 相同。`v0.1.0` / `v0.2.0` peeled commits 仍分别为 `69d7146f3ff13dcd568feda11979b270a65dc851` / `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`；未建立 `v0.3.0` tag。合并后的 main 自动 monitor [38115443337](https://github.com/erthoaers/casxi-cas/actions/runs/38115443337) 绑定 `16fa3b7`，本检查点仍在运行、尚无完成结论。严格 Linux 验收继续 NOT RUN，P05/P06 不结案；代码合并与版本发布、完整性能资格保持分开。


## main monitor 完成与首次 strict 启动

`2026-10-11 UTC` 追加，前述 main monitor 运行中与 strict NOT RUN 仍是各自历史检查点。[38115443337](https://github.com/erthoaers/casxi-cas/actions/runs/38115443337) 在固定 `main@16fa3b7d1d7cca5a8237ca684c93b25716e6c7c0` 上完成，收据为 COMPLETE / MONITOR_ONLY，分析 **INCONCLUSIVE：0 failures / 112 uncertainties**。不确定项分别为 A/A p50 8 项、A/A p95 35 项、p50 回退界 11 项、p95 回退界 34 项及未挂载 review 的 work 变化 24 项。原始重放审核 PASS；原始收据在 `casxi-cas/v03-integration/artifacts/github-main-monitor-38115443337/release-performance/receipt.json`，SHA-256 `847ca425a1439649fb49f951f7df96c6fc8b63be7d80a4ed494e2f2a6ebee8e2`。58 份 telemetry PASS、Linux 功能 33 条命令 PASS，`source_unchanged: true`，完整源码清单仍为 `97f2ff52446f6e7a622029e6cfa0f26c2f55a911e9944ca7541a51407de75ebb`。`error_infinite_1` 峰值仍为 `1,895 → 1,959 B`，两侧分配计数相同、最终 drop 0 B；没有硬失败不等于取得严格统计资格。

此前 `2026-10-11T05:47:15 UTC` 的只读基础设施快照保存在 `homelab-build-cas-profiler/progress/workstreams/software-delivery/private/cas-runner/strict-preflight-api-20261011T054715Z/snapshot.json`，SHA-256 `d79032bc3abf069d79254de17d3b76cd303635b45ee9c713f724be3be219eac4`，结果 READ_ONLY_CONFIG_PASS。Kubernetes API 确认 CAS Helm Ready，scale set 为 min 0 / max 1，实际 runner imageID 与 `v0.1.1@sha256:9bb801b4…` 完整摘要相符，CPU requests/limits 均 2、内存均 8 GiB，work emptyDir 24 GiB；evidence PVC 声明 20 GiB、Bound，PVC UID 和 volumeName 与启用时一致。`wrk-01` Ready，Memory/Disk/PID pressure 均 False。该快照未执行 Pod exec、测试、修改或 registry 扫描；API 声明容量不是实际可用空间，strict 仍须自行检查 marker、实际 free、完整剩余成本和容量余量。

在 main 未变、队列为空且 monitor 的持久证据 verify / upload PASS 后，仅 dispatch 一次严格运行：[38116825481](https://github.com/erthoaers/casxi-cas/actions/runs/38116825481)，createdAt `2026-10-11T06:03:45Z`，job `114403259381` / `RC qualification (strict)`。固定 head `16fa3b7d1d7cca5a8237ca684c93b25716e6c7c0`、baseline `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`、release_version `0.3.0`。本检查点工作状态为 IN PROGRESS，刚进入 setup；成本/容量预检与正式采样结果尚未产生。22 小时是作业上限，不是 ETA 或实测耗时；运行启动不关闭 P05/P06、不授予 RC 资格，也没有创建发布 tag。后续按该次原始证据与固定门独立判断，不覆盖既有 FAILED/INCONCLUSIVE 或追加至通过。


## 首次 strict 准备失败与修复检查点

`2026-10-11 UTC`（本地仍为 `2026-10-10 America/Los_Angeles`）追加实际结束结果，保留上文启动与运行中检查点。[strict 38116825481](https://github.com/erthoaers/casxi-cas/actions/runs/38116825481) 于 `06:34:48Z` 以工作流 FAILURE 结束；固定源码仍为 `16fa3b7d1d7cca5a8237ca684c93b25716e6c7c0`，基线仍为 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`。本次失败发生于矩阵准备阶段，没有进入完整执行成本/容量门、正式性能采样或最终资格评审；这些结果保持 NOT RUN，不能把准备失败改写为统计回退，也不能授予 0.3.0 发布资格。

完整 Linux 功能入口先已 PASS：原始收据在 `casxi-cas/v03-integration/artifacts/github-strict-38116825481/validation/20261011T062135.350612Z/summary.json`，SHA-256 `65472337b70493af33e6df30f0a5d6d8cdfd3bc675dcda61a86e138ba1897557`。72 条命令全部 PASS，`all_references_enabled: true`、`external_performance_references_enabled: true`、`source_unchanged: true`，空 `git_status`；完整源码清单 SHA-256 为 `97f2ff52446f6e7a622029e6cfa0f26c2f55a911e9944ca7541a51407de75ebb`。这次包含全部参考与真实外部性能参考的功能检查，不再沿用 monitor 的 33 命令/参考未全开口径。basic 计划冻结也 PASS，但这些通过项不代替随后未运行的时长、资源全负载、参考比较和 RC 资格。

矩阵准备故障已定位到 Giac 运行库身份列表的共享可变引用：构建身份原有 17 个库，追加 Python/Sage 的 10 个库后被污染为 27 项，导致 Giac 身份一致性检查拒绝。当前回读确认的是 metadata 的实际加载路径集合与 `build.configuration` 原 17 个库路径一致；没有据此宣称历史运行时库内容摘要全部复核，也没有将真实库变化放宽为可接受。该次持久证据 verify / upload PASS；runner 删除后的独立持久证据回读正在进行，尚未完成，不由上传步骤推定通过。

修复在从 `16fa3b7` 建立的 `fix/v03-giac-runtime-identity` 分支进行，四个文件的变更分别覆盖库列表独立复制及其回归测试、提前准备失败时 NOT_QUALIFIED 收据父目录的创建及其回归测试。真实的库身份变化仍被严格拒绝；14 项矩阵工具测试、21 项发布工具测试 PASS。最初调用完整验证时只传 `--with-external-performance-references`，因缺少其前置 `--with-all-references` 被参数检查拒绝，未执行任何测试，不记为功能测试失败。随后已使用 `--functional-only --with-all-references --with-external-performance-references --correctness-timeout-seconds 1800` 正确启动完整入口；本检查点尚在执行，没有最终 PASS，也尚未提交、推送或启动新 CI。此处不改生产数学实现、不重写旧收据、不减少样本或调整门槛。

另对两次既有 monitor 的 `dense_rational_8` 做了本地只读调查。完整请求 p50 候选/基线点估计为 PR `1.0561`、main `1.0632`，原 95% 区间分别为 `[1.0224, 1.0715]`、`[1.0157, 1.0888]`，仍跨越 +5% 门，结果保持 INCONCLUSIVE。8 个 A/B 批次的计算阶段 p50 均高于基线，额外均值耗时约 89%–93% 位于计算阶段；分配、峰值与 work 不变。静态读取已归档 Linux ELF 发现源代码未变的 `number::accumulate` 机器码由 1,955 B 变为 7,035 B，`Context::charge` 的调用与字段布局也改变，提供代码生成/布局的受控调查线索，未建立因果或 strict 统计结论。未执行新增编译、性能负载或集群操作。诊断临时文件 `casxi-dense-control-diagnosis.md` 的 SHA-256 为 `488667c9d3eb5e726def8ae14d1331200c41f6cb1d530553ce7a04b8eff7e43e`，原始依据仍是前述两个组件 monitor 归档。

P05 最终组合、P06/T00–T04 的 0.2 功能 beta 基准与 0.3.0 发布继续未完成；P06/T05–T06 的首轮优化仍属于 0.4。冻结 `v0.1.0` / `v0.2.0` 不变，未创建 `v0.3.0` tag。本轮仅更新性能协调记录，不推送、不修改 Linear 或其他项目页。


## 失败 strict 的持久证据回读完成

`2026-10-11T06:47:06 UTC`（本地 `2026-10-10 America/Los_Angeles`）完成独立删除后回读，结果为 FAILED_RUN_EVIDENCE_SURVIVAL_PASS。权威私有收据位于 `homelab-build-cas-profiler/progress/workstreams/software-delivery/private/cas-runner/failed-strict-38116825481-durability-01/result.json`，SHA-256 `a85d0c0cc1112b4216764592578ea1cb99971e6aa2f6085ca3b271026ee881ae`。原 runner Pod UID `4739d174-7c24-47fd-a97b-a84885da5e86` 与 EphemeralRunner UID `591b9d13-792a-4cec-803d-ac2aa75ed5b8` 在证明前均已消失；proof Pod UID `d30f8f4a-8a53-4fdd-b94f-62291da61166` 完成后按精确身份清理 PASS。PVC UID `fb5312ff-e9c4-4812-826e-edf83f926713`、PV UID `3469b473-7554-48df-8655-572813956cb2` 及二者 Bound 绑定未变。首次 Pod 尚未 Ready 的停止与随后 unexpected EOF 导致的传输失败/部分 JSON 继续保留，不追记为成功。

完整 inventory 在 PVC 原位复核 4,170 个文件、1,231,119,647 字节；与 Actions 已下载制品重叠的 4,128 个文件、1,224,737,953 字节全部匹配、零差异。剩余 42 个文件仅完成 PVC 原位验证，没有声称全量原始证据已复制为本地备份。四个顶层文件 `archive.json`、`baseline.bundle`、`candidate.bundle`、`inventory.json` 另行独立导出，导出前后摘要一致；这不表示在原 runner 删除前采集过顶层摘要，也不把可写 PVC 称为不可变存储。

源码 bundle 恢复与离线完整性检查 PASS：候选 442 个受跟踪文件，源码清单摘要 `97f2ff52446f6e7a622029e6cfa0f26c2f55a911e9944ca7541a51407de75ebb`，commit `16fa3b7d1d7cca5a8237ca684c93b25716e6c7c0` / tree `b6a12069c29d6f2f68a60b93e254787d43197e61`；基线 262 个文件，源码清单摘要 `cb0b27f4154a973b50ea6a967f4c531df7852faeb9ea9028c569ba5a67a01344`，commit `1fb3165f6a86be4d91efc9b509f5c381e90c75f9` / tree `8aec23aa468952800605ab7994ac5eeceff22795`。两来源的 SHA、tree、clean 状态及 tracked blob 核对通过，恢复结果绑定各自固定来源。

同一不可变 `9bb801b4…` 镜像的 proof Pod 中，Giac 依赖当前 16 个真实库文件的 SHA-256、resolved path 与字节数匹配，另 1 项 vDSO 明确未 hash；加载路径列表一致。这是当前同摘要镜像的只读文件身份核对，不是原失败 Giac 运行当时捕获的库内容摘要，没有执行库或性能测试，也没有冷拉声明。它补充当前镜像证据，不追造历史 runtime hash。

本结果仅验收失败制品跨 runner 删除后的存活、当前文件完整性与源码恢复；原 strict 仍为 FAILED、采集 INCOMPLETE、发布 NOT_QUALIFIED，且本次没有 primary receipt。完整成本、正式性能与资格结果继续 NOT RUN，不关闭 P05/P06，也不创建 0.3.0 tag。工具修复的完整 72 命令功能验证仍在执行，已完成的 debug/release 各 400 项 Rust 测试及前几组参考 PASS，不提前记录最终 PASS。本次仍只本地提交这两份协调记录，不推送或修改 Linear。


## Giac 身份修复提交与新 monitor 检查点

`2026-10-11 UTC` 追加，记录时 UTC `06:58` 对应本地 `2026-10-10 23:58 America/Los_Angeles`，历史文件名保持原日期。修复的完整本地验证 `casxi-cas/v03-integration/artifacts/validation/20261011T064327.394559Z/summary.json` 已全部 72 命令 PASS，SHA-256 `896e2e7ce72146c641c43b89ae5c376d6c937389ab3e82034f5208558e729698`，完整源码清单摘要 `a40f18bd16347a9f1e6f402c72e48f75564a604a8d7a6b2e50fc048c7f526d22`。`source_unchanged: true`、全部参考及真实外部性能参考开关均为 true。debug/release 各 400 项 Rust 测试及完整参考组通过；315 项 Python 工具测试中的 1 项可选环境跳过保留，另行实际 SageMath/Giac 参考测试 7 项 PASS、无跳过。前述参数校验拒绝及“正在执行”检查点保留，不改写为当时已通过。

该验证发生在提交前，收据如实记录 `git_head: 16fa3b7d1d7cca5a8237ca684c93b25716e6c7c0` 及四个修改文件：`scripts/performance/release_matrix_evidence.py`、`scripts/release_performance.py`、`scripts/test_matrix_release.py`、`scripts/test_release_performance.py`。随后提交为 `15646fae32d3fe740a345bb263a9d11a9968b0f9`；提交后逐项重核收据全部 `source_sha256` 与 clean checkout 文件完全相同，建立验证源树到实际提交的绑定，未将原收据 git 状态改为 clean。变更合计 145 行新增、1 行删除，仅涉及上述四个工具/测试文件；Rust 生产实现、冻结基线、工作契约与统计门未修改。独立审查 PASS，真实 Giac 库身份变化继续严格拒绝，不以引用隔离修复豁免外部环境变化。

修复分支 `fix/v03-giac-runtime-identity` 已推送并建立 draft [CAS PR #3](https://github.com/erthoaers/casxi-cas/pull/3)。自动 monitor [38119721137](https://github.com/erthoaers/casxi-cas/actions/runs/38119721137) createdAt `2026-10-11T06:56:59Z`，head 固定为 `15646fae32d3fe740a345bb263a9d11a9968b0f9`；最初 QUEUED，随后只读回读为 IN PROGRESS，job `Performance monitoring (not qualification)` 正在计时窗口外预构建正确性测试，尚无最终收据或统计结果。该次由 PR 自动触发，记录更新没有额外 dispatch。main 仍为 `16fa3b7`，新 strict 尚未触发；此前 strict 的 FAILED / INCOMPLETE / NOT_QUALIFIED 保留，P05/P06 与 0.3.0 发布不关闭，未创建新 tag。协调仓库仍只本地提交指定两份记录，不推送、不修改 Linear。


## Giac 修复 monitor 完成与有理数尾部调查

`2026-10-11 UTC` 追加，[PR #3 monitor 38119721137](https://github.com/erthoaers/casxi-cas/actions/runs/38119721137) 已收齐，收据为 COMPLETE / MONITOR_ONLY，原始审核分析 **FAILED：1 failure / 171 uncertainties**。唯一硬失败为 `resources/rational_sum_512: p95 regression bound`；不确定项分别为 A/A p50 26 项、A/A p95 64 项、A/B p50 14 项、A/B p95 43 项，以及该 monitor 未挂载 review 的 work 变化 24 项。原始收据在 `casxi-cas/v03-integration/artifacts/github-pr-monitor-38119721137/release-performance/receipt.json`，SHA-256 `bdc5800163f07f80144038cb01e4cecc991cb51d2e23cd6fdcb9c9ff126e7f4f`。58 份 telemetry PASS、0 errors / 0 warnings；Linux 功能 33 条命令 PASS，该 monitor 没有启用完整参考组，不能扩大成完整参考的 Linux 重验。

本轮有理数 512 位加法完整请求的 p50 候选/基线比为 `1.0105`，95% 区间 `[0.9692, 1.0260]`；p95 比为 `1.1918`，95% 区间 `[1.1606, 1.2548]`，四个 A/B 批次 p95 均增加约 16%–25%，两种执行顺序都出现。每进程 40 点时 p95 为第三慢值；候选各批超过自身 p50 × 1.2 的点数为 3/3/4/4，基线为 2/2/2/3，表现为少量长请求触及分位点，而非稳定 p50 同幅增长。该诊断阈值只用于描述，未删除任何观测或替换原验收规则。长请求分布在解析、计算和格式化不同阶段及不同样本位置，不能归为统一首样本成本。

同一基线二进制的四个 A/A 进程中，该例 p95 跨 `51,025–76,570 ns`，p50 仍在 `47,158.5–47,844.5 ns`。上次 main 与更早 PR 的同例 p95 点估计分别为 `1.0086`、`1.0374`，原区间保持各自范围；新批次还可见部分跨案例进程尾部抬升。三批监控所检查的 36 个 resources 计时进程节流增量均为 0；新运行 host load 约 1.85–2.10，低于前两次约 2.73–3.48，不能宣称高系统负载导致本次失败。调度、迁核、频率、缓存与分配器因果仍未建立，不能将 FAILED 降格为 PASS/INCONCLUSIVE 或称为已证实的环境噪声。

独立重算本次 PR monitor 与前次 main monitor 对照中的全部八个 baseline/candidate × resources/algebra_resources × native/instrumented 二进制 SHA-256，逐一完全相同；监控样本配置与 harness 身份也相同。该例分配、峰值及 work 未变。因此没有证据将这次新尾部结果归因于 Python 工具修复造成的编译后 CAS 算法变化；工具修复可依据独立正确性审查推进，不等于接受该次性能结果。完整正式 strict 仍应使用原固定计划与门，不以重跑 monitor 至绿灯、减样本或调阈值替代。临时详细报告 `casxi-rational512-tail-diagnosis.md` 的 SHA-256 为 `4bef2d55e1f4a3f08cc6c94da30191e3cbca76d3983b2769a2868315811b83b4`，原始依据仍在上述三次组件监控归档；本次只读分析未改源码、未编译、未运行性能负载或操作集群。


## 工具修复合并与新 strict 排队

`2026-10-11 UTC`（本地已为 `2026-10-11 America/Los_Angeles`）追加实际合并结果，历史文件名保留原日期。PR #3 于 `07:29:24Z` 合并为 `main@0791b79b174ea5a2c9cc97505c5a0480d05565f0`，tree `d0401d65a9654c82e7a30df984e03114a6b4e93f` 与已审修复提交 `15646fae32d3fe740a345bb263a9d11a9968b0f9` 完全一致；集成工作树 detached 到实际 main 提交且 clean。合并依据为工具修复的完整功能、源码一致性与独立审查，并未将 PR monitor 的 FAILED 改为接受或用相同二进制作为统计豁免。

Python 计数口径补充：同一修复后源码的 unittest discovery 共发现 319 个测试方法。Linux monitor 实际执行并通过 312 项，另有 2 个 setUpClass skip；本地完整验证实际执行并通过 315 项，另有 1 个 setUpClass skip。这是环境覆盖差异，不是修复前/后的测试数变化：两者均整类跳过 Sage 的 4 个方法，Linux monitor 还整类跳过 GiacCertificates 的 3 个方法，而本地设置 `CASXI_ADVANCED_GIAC` 后执行了这 3 项。此前“315 项中含 1 项跳过”等表述以本段纠正，不能从 315 中再扣除 1 项，也不将类级跳过记成执行通过。完整验证中的真实 SageMath/Giac 7 项 external adapter 测试另行全部执行并 PASS，无跳过；新的 strict 仍按既定入口单独运行它们。所有旧原始日志与收据不改写。

合并自动触发 main monitor [38121536429](https://github.com/erthoaers/casxi-cas/actions/runs/38121536429)，job `114417108243` 在本检查点进行计时窗口外正确性预构建，尚无最终结果。随后于 `07:30:02Z` 单次 dispatch 新的 strict [38121567540](https://github.com/erthoaers/casxi-cas/actions/runs/38121567540)，实际 head 为 `0791b79b174ea5a2c9cc97505c5a0480d05565f0`，mode `strict`、baseline `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`、release_version `0.3.0`。该运行 pending 在相同串行队列后，尚未开始，没有与 main monitor 并行采样。当前不能推定新的成本门已通过、正式采集已开始或最终 RC 资格已获得；P05/P06 保持未完成，未创建 `v0.3.0` tag。记录更新本身没有触发工作流；协调仓库只提交这两份记录，不推送或修改 Linear。


## 修复合并后的 main monitor 完成与第二次 strict 启动

`2026-10-11 UTC`（本地 `2026-10-11 America/Los_Angeles`）追加，[main monitor 38121536429](https://github.com/erthoaers/casxi-cas/actions/runs/38121536429) 已完成，工作流 updatedAt 为 `07:53:18Z`。原始收据为 COMPLETE / MONITOR_ONLY，逐个 raw 文件重放与收据分析完全一致，审核过程 PASS；统计分析仍为 **INCONCLUSIVE：0 failures / 136 uncertainties**。分组为 A/A p50 22 项、A/A p95 47 项、A/B p50 10 项、A/B p95 33 项，以及该 monitor 未挂载 review 的 work 变化 24 项。审核过程通过只确认原始数据与汇总一致，不把统计不确定改写为性能 PASS。原始收据位于 `casxi-cas/v03-integration/artifacts/github-main-monitor-38121536429/release-performance/receipt.json`，SHA-256 `a25655f9d22952cb8fb99ab1239d730b09bb85c7310fc88d7dde18bbdf7c21a1`。

58 份 telemetry PASS、0 errors / 0 warnings；Linux 功能 33 条命令 PASS。功能收据为同目录 `functional/summary.json`，SHA-256 `43cb578865898b01817077718d4d512cf66b74c0d534ccc3a0be34f7cd7af867`，绑定 `git_head: 0791b79b174ea5a2c9cc97505c5a0480d05565f0`、空 `git_status`、`source_unchanged: true` 和完整源码清单摘要 `a40f18bd16347a9f1e6f402c72e48f75564a604a8d7a6b2e50fc048c7f526d22`。全部参考与真实外部性能参考开关均为 false；该 monitor 功能结果不代替完整 72 命令/实际外部参考的 strict 功能验收。

独立的功能/源码/二进制原件审计也 PASS：442 个受跟踪源码文件与实际 main 源树绑定；debug/release 各 400 项 Rust 测试通过。Python discovery 共 319 个方法，本次实际执行通过 312 项，另有 2 个 setUpClass skip（Sage 4 方法和 GiacCertificates 3 方法整类跳过），口径与前述 Linux monitor 相同。新增三项回归在同源 discovery 顺序中逐个对应原非 verbose 日志的通过标记，确认本次实际执行；该只读审计没有重跑测试。全部八个 baseline/candidate × resources/algebra_resources × native/instrumented 文件重新计算 SHA-256，与前次 PR `38119721137`、前次 main `38115443337` 逐项完全相同；此结论只排除这些二进制内容差异，不排除运行条件差异或接受统计不确定。

本次仍使用独立的 2 对 A/A、4 对 A/B、每进程每例 40 样本，不与前次监控混合。两个调查对象的原始完整请求结果如下；区间均来自本次 process-batch bootstrap，未另设判断门。

| 案例 | p50 候选/基线比 [95% CI] | p95 候选/基线比 [95% CI] | 本次边界 |
| --- | --- | --- | --- |
| rational_sum_512 | 1.002931 [0.983664, 1.030640] | 1.021066 [0.967637, 1.174948] | p95 区间仍跨越 +10% 门，不能认定尾部已解决 |
| dense_rational_8 | 1.049563 [1.003239, 1.073355] | 0.993343 [0.804078, 1.256334] | p50/p95 均仍有不确定性，点估计下降不构成接受 |

前次 PR monitor `38119721137` 的 rational_sum_512 p95 FAILED 保持原结论。新 main 点估计不同，只增加一次独立运行观测，不证明抢占、迁核、缓存、频率或分配器因果，也不用于豁免旧失败或替代 strict。现有逐样本记录只有阶段 wall time 与粗粒度 work、另轮分配和进程级 CPU/cgroup 观测，缺少逐请求 CPU time/调度事件，不能从当前记录完成这些因果识别。

已有 dense_rational_8 报告、有理数尾部报告及其 raw 分析/脚本、受控后续实验计划共 6 个文件，现已归档至组件的 `casxi-cas/v03-integration/artifacts/diagnostics/v03-followup-0791b79/`。`inventory.json` SHA-256 为 `aa3f6d34dae128f82abe97c485182c6593a8647c2a53c401173a5995a71b0c75`，六文件逐项摘要核对 PASS，报告原摘要不变；不再仅依赖临时目录。这是本地组件产物归档，不据此宣称已取得独立远端备份或不可变存储。`casxi-strict-tail-followup-experiments.md` SHA-256 为 `01cf6ddf2a29b431fd05052747b7e7edf9597457aa5dff14bc805adebf802fd2`，明确区分数值工作量、ThinLTO/内联/布局与进程调度尾部三类假说，并约束单变量实验、缺失指标和返回完整负载门；计划保持 NOT RUN，仅在 strict 重复暴露相应问题后另行受控执行，不改变当前冻结源码、门限或批次。

第二次 [strict 38121567540](https://github.com/erthoaers/casxi-cas/actions/runs/38121567540) 已从串行队列进入 job `114421088238`，本检查点正在计时窗口外预构建；固定 head `0791b79`、完整 baseline `1fb3165f6a86be4d91efc9b509f5c381e90c75f9` 和 release_version `0.3.0` 不变。已通过仅 API 的只读快照捕获 runner `32`、Pod `casxi-perf-linux-x64-runner-jn7p6` / UID `d3c313f8-5f9b-4371-b211-db500e8143dd`、EphemeralRunner UID `860c8f45-24a4-499f-8b4f-b83bbfb4d645`；Pod Ready、0 restarts、位于 `wrk-01`，imageID 为已批准 `9bb801b4…`，PVC/PV 与此前绑定一致。此步骤只为后续精确身份回读准备，不执行额外负载；本次 runner 删除后的 proof 仍 NOT RUN。不能由启动推定新的完整功能、准备/成本容量门、正式采样或 RC 资格已通过。P05/P06 与 0.3.0 发布继续未完成，未创建新 tag；旧 strict 的准备失败与旧 monitor 的 FAILED/INCONCLUSIVE 均保留。本轮记录更新没有触发额外工作流、性能负载或集群操作，只本地提交两份性能协调页，不推送、不修改 Linear。


## 第二次 strict 完整功能与矩阵准备通过

`2026-10-11 UTC`（本地 `2026-10-11 America/Los_Angeles`）追加，只读 GitHub job API 确认 [strict 38121567540 / job 114421088238](https://github.com/erthoaers/casxi-cas/actions/runs/38121567540/job/114421088238) 仍 IN PROGRESS，head 保持 `0791b79b174ea5a2c9cc97505c5a0480d05565f0`，baseline 与 release_version 继续固定为 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9` / `0.3.0`。job 于 `07:53:34Z` 开始，计时窗口外正确性预构建已于 `08:10:42Z` 通过；后续实际步骤如下，时间均为当天 UTC。

| 步骤 | 开始 | 完成 | 本检查点结果与范围 |
| --- | --- | --- | --- |
| 12：Validate candidate functionality and measurement tools | 08:11:00Z | 08:17:56Z | SUCCESS：完整 Linux 功能与测量工具入口通过；详细原始收据待本次制品归档后独立审核 |
| 13：Freeze basic capability plans and reviewed work accounting | 08:17:56Z | 08:20:45Z | SUCCESS：basic 计划冻结与 work review 完成 |
| 14：Prepare both matrix panels and review resource boundaries | 08:20:45Z | 08:43:58Z | SUCCESS：整个矩阵计划/参考准备及资源边界复核完成 |
| 15：Freeze advanced beta references and separate hotspot plan | 08:43:58Z | 尚未完成 | IN PROGRESS：advanced beta 参考与独立热点计划正在冻结 |
| 16–17：advanced 工程成本与完整执行成本/容量门 | 尚未开始 | 尚未完成 | NOT RUN |
| 18–24：正式性能/能力证据、归档规范化、发布 manifest 与 RC 资格 | 尚未开始 | 尚未完成 | NOT RUN |

这次完整矩阵准备 SUCCESS 表明 Giac 库身份共享引用修复已通过此前实际失败的 Linux 执行路径，不再仅有本地工具测试证据。它不是矩阵正式时长/峰值/参考收益的接受，也不将首次 strict `38116825481` 的准备失败改写为成功；当前仍没有完整成本/容量及正式性能资格结果。新 strict 的持久证据 verify/upload 和 runner 删除后 proof 尚未完成，不能沿用旧运行的删除后证明。

本次只读阶段回读不执行额外性能负载，不改变 frozen source、样本计划或门限。P05 最终组合、P06/T00–T04 beta 基准与 0.3.0 发布仍未完成；此前各 monitor 的 FAILED/INCONCLUSIVE 全部保留，未创建新 tag。阶段 SUCCESS 目前依据运行中 job API，不提前宣称已完成本次全部 raw/source/二进制独立归档审计。

协调工作树续作时为 clean `c0b66c050b687a35f5cdd91f7145317cebcc04d5`：此前已本地合入提交 `93cc0f3` 的 F24–F31 功能协调记录，14 文件合并及历史保留，128 文档检查与 16 项跟踪规则测试通过。该协调合并不消费功能工作树中 5 个尚未提交的 0.4 文件，不改变本次 CAS 0.3 冻结源树。本次只继续修改性能当前页与本历史页，不改功能聚合页；本地提交、不推送、不修改 Linear。


## 协调记录远端草稿 PR 已建立

`2026-10-11T09:35:27Z`（本地 `2026-10-11 America/Los_Angeles`）已在协调仓建立 [casxi-build PR #2](https://github.com/erthoaers/casxi-build/pull/2)，标题 `docs(cas): synchronize v0.3 validation and release lifecycle`。独立远端分支 `docs/cas-v03-validation` 已推送精确提交 `2625d297c5d1043088c426890410beac617b2dfe`；随后只读回读为 OPEN / draft，base `main@d73e2c6df12179bad496e3f6a75094e7c294d563`、head 与推送身份相同。此前“本地提交、未推送”的条目保留为当时事实；这次建立的是协调文档草稿 PR，没有合并 main、创建 CAS 发布 tag 或发布软件包。

相对该远端 main，本次范围为 42 个提交、43 个文件、3,233 行增加与 516 行删除，其中 40 份 Markdown 和 3 个文档跟踪校验 Python 文件。内容包括 CAS 功能/性能双线、版本三阶段、累计历史证据及固定消费的 F24–F31 功能移交；未改变 System 专属页的最终内容，不含 CAS 实现、原始性能产物或另一个功能工作树的 5 个未提交 0.4 规划文件。F24–F31 的功能来源继续绑定协调 `93cc0f3` / 实现 `0c5f0c5`，其 alpha 功能通过不代替 0.4/0.5 的后续基准/首轮优化。

PR 提交前的新协调检查绑定 clean `a3f8b46ef68b0e8fa413df3e2a6d33b120001b0f`：`.venv/bin/python scripts/check-docs.py` PASS（128 Markdown、725 links、42 anchors、39 CAS milestones、162 CAS tasks），`.venv/bin/python scripts/test_cas_tracks.py` 的 16 项测试 PASS，`git diff --check d73e2c6df12179bad496e3f6a75094e7c294d563 HEAD` PASS。源绑定收据位于本地 `/private/tmp/casxi-build-pr-validation-20261011-0931/summary.json`，SHA-256 `e6961fb95e67aedf8eaa2f87911cd5d43620811a3b0616e175a1d9173c008e38`；六份 stdout/stderr 的字节数与摘要已独立核对。该收据是本地验证记录，未声称已经作为远端持久制品保存。

随后 `2625d297c5d1043088c426890410beac617b2dfe` 只修正性能状态表的一句话，将“最终组合功能待测”改为完整功能入口已通过、Linux 原始归档审计与正式性能资格待完成；128 份文档检查保持相同计数，暂存 diff 检查也再次 PASS。16 项跟踪测试仍明确绑定前一提交 `a3f8b46`，没有为单句修改重跑，三个校验脚本未改变。远端 PR 的 `statusCheckRollup` 回读为 `[]`，仅表明该回读没有检查项，不能登记为 GitHub CI PASS。

CAS strict `38121567540` 继续采用上一节的运行阶段记录：完整功能、basic/work review 与矩阵准备已通过，advanced 参考/热点冻结仍在进行；本次协调发布没有重新读取或推进 runner，不新增性能结果。成本/容量、正式采样、RC 资格与本次删除后证明保持原未完成范围，P05/P06 不结案，P04 历史限定通过也不转记为当前 0.3 资格。本次追加只修改性能当前页与本历史页、检查后本地提交，尚未推送这一条追加记录；不修改 CAS 冻结源码、不合并 PR、不操作 Linear。


## 第二次 strict 成本模型失败与准备原件核验

`2026-10-11 UTC`（本地 `2026-10-11 America/Los_Angeles`）追加：[strict 38121567540](https://github.com/erthoaers/casxi-cas/actions/runs/38121567540) 的终态为 FAILURE，job `114421088238` 于 `10:07:38Z` 结束，run 最后更新于 `10:07:39Z`。实际 head 固定为 `0791b79b174ea5a2c9cc97505c5a0480d05565f0`、tree `d0401d65a9654c82e7a30df984e03114a6b4e93f`，baseline 为 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`、tree `8aec23aa468952800605ab7994ac5eeceff22795`，release_version 保持 `0.3.0`。上面的运行中检查点原样保留；本节记录随后的实际终态。

| 步骤 | 开始/完成（UTC） | 实际结果及边界 |
| --- | --- | --- |
| 12：完整功能与工具验证 | 08:11:00Z / 08:17:56Z | SUCCESS；72 命令及源码绑定收据已独立核验 |
| 13：basic 与 work review 冻结 | 08:17:56Z / 08:20:45Z | SUCCESS；计划/准备档案完整性通过，正式 native 未运行 |
| 14：两类矩阵面板与资源准备 | 08:20:45Z / 08:43:58Z | SUCCESS；Giac 修复通过实际路径，保留超时与资源拒绝 |
| 15：advanced 参考与热点计划冻结 | 08:43:58Z / 09:46:18Z | SUCCESS；1,312 输入、两层计划已冻结，非正式性能完成 |
| 16：advanced 工程成本测量 | 09:46:18Z / 10:06:11Z | FAILURE；成本 component 为 BLOCKED，固定每批执行期限未满足 |
| 17：完整成本/容量门；18–21：正式采样 | 10:06:11Z 标记 skipped | NOT RUN；没有正式 primary/basic/core/matrix/advanced native 收据 |
| 22–24：规范化、release manifest、资格判断 | 10:06:11Z | 实际执行 FAILURE；缺少前置正式输入，不能统称为未执行，也没有完成统计资格审计 |
| 26–27：durable verify 与 Actions upload | 10:06:11Z / 10:07:34Z | SUCCESS；本次 runner 删除后独立 proof 尚未执行 |

Actions 归档已解压至组件 `artifacts/github-strict-38121567540/`；原终态/API/失败步骤与 ZIP 下载快照保存在 `artifacts/github-strict-38121567540-metadata/terminal-01/`。功能原件 `validation/20261011T081100.492663Z/summary.json` SHA-256 为 `be2c963e33640992814816e11a1929b72138efc4f221c7b66fcec0c37bd6613d`，完整 source manifest 为 `a40f18bd16347a9f1e6f402c72e48f75564a604a8d7a6b2e50fc048c7f526d22`。72 条命令全为 exit 0，`functional_only`、全部参考、外部参考及 `source_unchanged` 均为 true；debug/release 分别实际通过 400 项 Rust 测试，Python 实际执行通过 315 项、另 1 个 setUpClass skip，单独真实 SageMath/Giac 7 项无跳过通过。38 份 debug/release 独立参考收据的摘要及 PASS、两份 PTY 收据/日志、所有功能 stdout/stderr 均已回读核对。

独立来源核验直接读取固定 Git blob：候选全部 442 文件、基线全部 262 文件以及各自 tree/提交均与归档来源一致。advanced 中复制的功能 summary 与上述原件字节相同，`source.json` 同样逐文件匹配。此后父级已在 `fix/advanced-execution-budget` 开始修改成本工具与测试，属于新的修复工作；不得把当下 dirty 工作树与原运行冻结源码混为一谈，也不声称当前工作树仍 clean。此次核验未执行任何数学程序、编译、性能测量或 runner 操作。

| 准备证据 | 已核对覆盖 | 未取得的结果 |
| --- | --- | --- |
| basic | 256 案例：128 full、128 API；Casxi/SymPy 共 512 supported 单元，index 1,852 文件引用逐哈希一致 | 计划 FROZEN；正式 native 未运行 |
| core | 90 full 案例；Casxi/SymPy 共 180 supported 单元，index 1,852 文件引用逐哈希一致 | 计划 FROZEN；正式 native 未运行 |
| reviewed work | 24 案例、144 raw 行，53 个索引文件摘要一致 | 不代替正式性能接受 |
| 严格矩阵 | 32 独立矩阵、65 请求；8 批 A/B 与 12 批六实现参考计划，准备阶段两来源分配、生命周期、资源和 12 条取消命令均有 PASS 记录及已核对原件 | `collection.json` 仍为 COLLECTING；正式 native 与规范化 matrix index 未生成，不能记为 COMPLETE |
| 历史完整矩阵 | 1,576 请求、两层/两来源 6,304 单元；预检 6,302 MEASURE、2 TIMEOUT，未报告错误答案或非法状态；默认/扩展验证状态计数合计 31,536，收据 COMPLETE 且 failures 为空，两个各 15,817 行原件摘要一致 | 超时、ResourceLimit 与 SingularMatrix 保留；未运行正式 native，不产生完整面板时长或六库比较 |
| advanced | 1,312 输入、2,624 full/API 案例、92 子家族；1,312 full/API 一致性预检无失败；6,018 supported / 7,102 unsupported 单元，18 个热点计划；22,722 个索引文件引用逐哈希一致 | index FROZEN；92 子家族均 measurement NOT_RUN，正式 native/hotspot 未运行 |

独立功能/准备核验 JSON 与成本静态分析 JSON 已原样归档至组件 `artifacts/github-strict-38121567540-metadata/independent-audit/`，附逐文件大小/摘要清单并回读一致；前者 SHA-256 为 `99f597a235471d89c3b071cfbc64fd46fec2ebe4c8c4b867dcfc993f25922e55`。本次共核对 basic/core/advanced/work 的 26,479 个索引文件引用，加功能及矩阵原件等为 26,711 个唯一 ZIP 文件；这是明确范围的档案完整性检查，不宣称已对 ZIP 全部 34,977 文件或全部数学证书完成新的重放。advanced 面板中每批 928 案例计划仅取 1 个慢样本，另 1,696 案例取 40 个；这些是冻结计划，不能当作已经产生的样本。strict 小矩阵面板与历史完整 1,576 请求面板始终分开。

成本原件 `release-supplemental/advanced-budget-component.json` SHA-256 为 `6b07651c4951512b728181116864549bbdf5c1c75929073c9a109ddf7b829001`，记录 BLOCKED，原因是 conservative native batch estimate 超过 fixed collector batch deadline。冻结模型从 6,018 个 diagnostic 进程的相邻边界取全局最大间隔 `5.523412689 s`，按每个正式单元的批数和样本比例放大并乘保守因子，得出 bookkeeping `912,202.6524 s`（约 **253.39 h**）。连同 native 保守项后，每批估计 `120,848.9625 s`，超过既有 `7,200 s` 期限；`provisional_remaining_seconds=970817`，可执行 component 的 `remaining_seconds` 保持 null。253.39 h 是把 freeze 间隔外推到未来 collector 的工程模型误投影，不是 CAS 实测运行时长、数学算法回退、尾部判定或已验证的实际总预算；也不能把最大间隔直接删除并称为噪声来接受旧运行。

当前已开始修复 `profile_advanced.py` / `advanced_execution_cost.py` 及其测试，分开冻结诊断、真实采集 bookkeeping 与完整进程成本，并准备两轮完整工程探测。新方案尚未完成验证；没有据此放宽 7,200 s 门、降低样本覆盖或赋予新模型 READY。本次旧运行保持工作流 FAILURE、正式证据 INCOMPLETE；`release-performance/qualification.json` 原件为 NOT_QUALIFIED / `raw_audited=false`（SHA-256 `fc829b9ae9983fc79bae30795ce2c75ee3ba3bd9b79c2aba12bf5fdb6c144152`），原因是正式 `receipt.json` 不存在。本次无正式 A/A 或 A/B 统计，因此既不重判此前 rational_sum_512 的 p95 FAILED，也不能宣称 dense_rational_8 风险已解决。

P05 最终组合、P06/T00–T04 beta 基准和 0.3.0 发布均未完成，P06/T05–T06 仍归 0.4；未创建新 tag。本次只更新两份性能协调页，文档检查后留给父级审阅，不提交、不推送、不修改 Linear。成本修复的新源码与后续实验必须保留独立身份，不能替换这次失败证据。


## 第二次失败 strict 的持久证据回读完成

第二次 strict 的原 runner Pod/ER 自然删除、CAS 队列清空后，已在同一固定 `9bb801b4…` 镜像中运行临时只读证据 reader。该过程只核验散列与恢复 Git 源码，没有执行 CAS、参考数学、性能采样或完整资格重审。reader 的 UID 为 `ea05d118-b22e-480b-87f1-c6e35b9eca1e`，已于 `2026-10-11T10:29:38Z` 按精确 UID 清理并读回不存在；PVC/PV 的 UID、Bound 状态和绑定均未改变。

- 持久卷 inventory 的 **35,019 文件 / 2,279,933,871 字节**全部核验通过。
- 本地 Actions 的 **34,977 文件 / 2,273,552,177 字节**与删除后 PVC 清单逐文件大小、SHA-256 全匹配。另 **42 文件 / 6,381,694 字节**是仅在 PVC 留存的顶层参考及 PTY 输出，未宣称已有独立完整备份。
- baseline/candidate 两个 bundle 均恢复到原工作目录，262/442 tracked 文件分别与固定 Git blob、tree、SHA 匹配；候选完整 source manifest 仍为 `a40f18bd…`。四个顶层文件的原读、导出和后读散列相同，恢复后再次核验源码与 clean 状态通过。
- 前检遇到自动拓扑标签而停止的记录，以及完整报告传输在约 7.39 MB 发生 EOF 的记录均保留。随后仅允许已观察到的拓扑标签，并分块取回同一报告，按原 size/SHA 核对；没有重复采样或替换原失败档案。

私有原件位于 homelab-build 的 `progress/workstreams/software-delivery/private/cas-runner/failed-strict-38121567540-durability-01/`。最终 `result.json` SHA-256 为 `de29186db05ddb38667258c23440e3863ed33f62ba0bef74dcd1ca1e0901c383`，状态为 FAILED_RUN_EVIDENCE_SURVIVAL_PASS，清理为 CLEANUP_PASS；完整取回报告 SHA-256 为 `459bd64a48a2a65018765793c4da5d70a0f375f65cb9d10d495f83610396b55a`。只读容量观察显示 evidence 卷对 UID1001 可用 `16,055,328,768` 字节（约 14.95 GiB），这是该时点观察，新运行仍须重新执行实际容量门。没有扩容或删除历史证据。

本结论仅证明原 runner 消失后证据可读、源码可恢复及指定文件导出一致。strict `38121567540` 仍是 FAILURE / INCOMPLETE / NOT_QUALIFIED，完整 raw 数学审计、venv 恢复与成本重推保持 NOT RUN。两轮工程成本修复及新的 strict 尚未完成，P05/P06 与 0.3.0 不结案。


## advanced 执行成本修复与完整功能验证检查点

2026-10-11，第二次 strict 失败后的成本工具修复已提交为 `7bbdabb28e61de9fccac1075f49b1881a5254b4f`（tree `14d056fe8a4b307cc47ee31f8d9a8aa235e999d7`），分支为 `fix/advanced-execution-budget`，[CAS PR #4](https://github.com/erthoaers/casxi-cas/pull/4) 已建立。此次只改 `docs/advanced-profiling.md`、`scripts/advanced_execution_cost.py`、`scripts/profile_advanced.py` 及两份对应测试；Rust 生产实现、冻结基线和正式采样门限不变。

新方案保留 freeze 的诊断及其原外推值，但不再用全局最大诊断间隔推算每个未来采集请求。独立工程探测须完成两轮全部 supported 案例/层/参考实现，使用冻结的样本数、迭代数、实际 collector 校验和写盘路径；模型逐单元采用两轮较大的完整间隔，并保留轮内单元之外的时间、首次慢调用及原始记录。工程观测不进入正式统计，也不减少正式平衡批次。完整探测或身份重验失败仍阻止预算 READY，固定 7,200 s 单批期限未放宽。此处记录已提交的实现和本地验证，不声称 Linux 全量工程成本已经测得。

完整功能原件在组件 `artifacts/validation/20261011T103925.429163Z/summary.json`，SHA-256 为 `c669630593eab2fc4e727e926e2733c542fda72ce9c7183023f6fd37f7630b67`。该次 macOS arm64 完整入口 **72 条命令全部 PASS**，`functional_only`、全部参考、外部参考和 `source_unchanged` 均为 true。debug/release 各通过 400 项 Rust 测试；38 份独立参考收据摘要已核对；profiling 339 项测试通过，另有 1 个可选 setUpClass skip；真实 SageMath/Giac 7 项另行运行、无跳过通过。

验证发生在提交前，summary 正确保留 `git_head=0791b79b174ea5a2c9cc97505c5a0480d05565f0` 和上述五文件 dirty 状态，不能改称 clean `7bbdabb` 上的运行。验证期间 442 个源码文件未变，完整 manifest 为 `cc6d4e90dcb841455628f64059a5430dccd38ed59a7a1d9e54a426ef93b1c631`；随后已独立将全部 442 个路径及 SHA-256 与固定 `7bbdabb` 的 Git blob 逐项比较，并核对 tree，全部匹配。该关联证明已提交修复与本次功能验证的源码字节一致，未借用旧 strict 的来源或成绩。

新 PR monitor [38133656744](https://github.com/erthoaers/casxi-cas/actions/runs/38133656744) 在此检查点为 **QUEUED / 未验收**。新 v2 Linux 两轮完整工程探测、后续完整 strict 和新版本发布均为 **NOT RUN**；没有新的性能接受、成本 READY 或 RC 资格。旧 strict `38121567540` 的 FAILURE / INCOMPLETE / NOT_QUALIFIED 及此前监控的 FAILED / INCONCLUSIVE 均保留，旧持久证据和封存档案未修改。P05 最终性能与 P06/T00–T04 beta 仍未完成，P06/T05–T06 首轮优化仍归 0.4，未建立 `v0.3.0` tag。本检查点只更新两份协调页并作本地文档提交，暂不推送，也不修改协调 PR #2 的正文。


## 成本修复合并与第三次 strict 排队

2026-10-11 UTC 后续检查点：[PR #4](https://github.com/erthoaers/casxi-cas/pull/4) 已于 `11:24:12Z` 合并，实际 main 为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`，tree 为 `14d056fe8a4b307cc47ee31f8d9a8aa235e999d7`，与修复提交 `7bbdabb` 和上述 442 文件本地验证逐字一致。冻结 v0.1.0 / v0.2.0 标签对象保持不变，未建立 v0.3.0 标签。

[PR monitor 38133656744](https://github.com/erthoaers/casxi-cas/actions/runs/38133656744) / job `114452970695` 于 `11:18:45Z` 完成，工作流 SUCCESS，但 receipt 明确为 COMPLETE / MONITOR_ONLY，analysis 为 **FAILED：2 failures、129 uncertainties**。PR 运行的实际 candidate 是 GitHub 合并检查提交 `3833c5a42d94fabbdc63e5669a9ab994b91397b8`，并非分支提交；它的 tree 和完整 source manifest 与上述修复相同。两项 p50 失败分别是：

| 案例 | candidate / baseline p50 | 95% 区间 | 结果 |
| --- | --- | --- | --- |
| resources/dense_rational_8 | 1.0664491997 | [1.0550294630, 1.0861718519] | p50 regression bound FAILED |
| algebra_resources/solve_identity_6 | 1.0652526443 | [1.0579944730, 1.0747025077] | p50 regression bound FAILED |

两项各自四批比值都超过 1.05，不能由 p95 不确定或本次 A/A 通过推翻。129 不确定项包括 A/A p50 6、A/A p95 42、A/B p50 17、A/B p95 40，以及未附 strict work review 的 24 项；monitor 未附 work review 不等于已审 strict 合约失效，也不取得 strict 资格。

独立只读核验重放 `audited_analysis`、功能审计和 telemetry 汇总，与原 receipt 完全一致；33 条功能命令、71 个功能原件、7 个 harness 文件、48 条构建/采集命令对应的 96 个流、40 个 raw run、58 份 telemetry 均已核对。Linux 工具日志为 336 项测试通过、2 个可选 class skip；这不是带真实外部参考的 strict 入口。8 个实际 baseline/candidate × 两 suite × native/instrumented 二进制 SHA 均与前一 main monitor `38121536429` 相同，支持本次为工具修复，但不改变统计失败。独立回执 SHA-256 为 `dcdbf65f15b7625e864adfd7065f937c9cd0965528ca7dbfe5dd5f66d164ef85`。

原件保存在组件 `artifacts/github-pr-monitor-38133656744/`，254 个文件 / 135,037,697 字节；metadata 与 ZIP 在对应 `-metadata/`。Actions ZIP 为 34,470,444 字节，SHA-256 `c6ed9e5ac6a5c09ff4c6146b51b47e217108dc4e92a35dcc222797c708147ab9`；本地逐文件复制核对回执 SHA-256 为 `6971cd74fbcaa1bbefe6ed6eeabe98993ec3d457c5cc8924d4ad7b867ff69c36`。该保存不声称本次 monitor 另做了 runner 删除后的全 PVC proof。

合并后自动 [main monitor 38135425509](https://github.com/erthoaers/casxi-cas/actions/runs/38135425509) 已启动。确认其取得 runner 后，新 [strict 38135554829](https://github.com/erthoaers/casxi-cas/actions/runs/38135554829) 于 `11:26:19Z` 创建、attempt 1、状态 PENDING，固定 head `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`、baseline `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`、release_version `0.3.0`。两种 API 格式的初始身份分别回读一致；这是排队身份，不能当作终态或任何阶段 PASS。

新的 v2 工程探测、完整时间/容量门、正式样本、独立数学/统计审核与 RC 资格均尚未完成；两项 p50 的只读源码预诊断不算受控实验。未来独立成本算式及分块导出准备保存在组件 `artifacts/release-audit-preparation-advanced-v2/`，仍为 NOT_READY / 未实跑，不新增、放宽或替代发布门。P05/P06 与 0.3.0 保持未结案，旧失败与不确定回执全部保留。


## 成本修复后 main monitor 原始审核与第三次 strict 运行检查点

2026-10-11 UTC，[main monitor 38135425509](https://github.com/erthoaers/casxi-cas/actions/runs/38135425509) / attempt 1 / job `114458194221` 于 `11:48:06Z` 完成，工作流 SUCCESS；实际候选仍为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`，tree `14d056fe8a4b307cc47ee31f8d9a8aa235e999d7`，442 文件 manifest `cc6d4e90dcb841455628f64059a5430dccd38ed59a7a1d9e54a426ef93b1c631`，baseline `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`。原 receipt 为 COMPLETE / MONITOR_ONLY，统计 **INCONCLUSIVE：0 failures、177 uncertainties**，并非性能 PASS。

独立 `audited_analysis`、功能审计与 telemetry 汇总重放均与原件精确一致：33 条功能命令、71 个功能文件、7 个 harness 文件、48 条构建/采集命令及 96 个流、40 个 raw run 全部哈希核对；58 份 telemetry 为 PASS。工具日志为 `Ran 336 tests` / `OK (skipped=2)`，monitor 没有运行全部外部参考，不能代替 strict 的完整功能入口。八个实际计算二进制均与 PR monitor `38133656744` 字节相同。独立审计只证明记录与原始证据一致，不提高其统计结论。

| 本次观察 | candidate / baseline | 95% 区间 | 结论 |
| --- | --- | --- | --- |
| resources/dense_rational_8 p50 | 1.0473447848 | [1.0190025233, 1.0604935506] | 不确定，跨 1.05 门 |
| algebra_resources/solve_identity_6 p50 | 1.0397536895 | [1.0332059198, 1.0624356068] | 不确定，跨 1.05 门；A/A p50 也不确定 |
| resources/dense_rational_8 p95 | 1.0068538179 | [0.9044791017, 1.4093521127] | 不确定，跨 1.10 门 |
| algebra_resources/solve_identity_6 p95 | 1.1474814278 | [1.0396892655, 1.7185668473] | 不确定，跨 1.10 门 |

177 项不确定细分为 A/A p50 51、A/A p95 40、A/B p50 8、A/B p95 54，以及 monitor 未附 strict work review 的 24 项。前一 PR 的两项 p50 FAILED / 129 uncertainties 和旧尾部失败分别保留，不合池、不以本次零硬失败推翻旧结果，也不将不确定当作通过。随后只读诊断已将 51 项 A/A p50 不确定中的 47 项定位到 algebra 的第二对 BA：`baseline_b` 的 `run-013.jsonl` 在 `11:47:31.856950Z` 开始，相对后续 `baseline_a` 的逐案例 p50 比值中位数为 `1.071884`，47/56 例同向超过 1.05；第一对 AB 中位数为 `0.991162`。该窗口后半/前半的逐案例 p50 比值中位数为 `1.06331`，parse/compute/format/drop 均出现广泛上移；这些是用于定位的等权案例描述，不是新的发布统计。分别读取本次、前 PR、前 main 的 72 个原生计时进程窗口，均未见 quota throttling 增量；全 collector 的节流不能归给这些计时窗口，CPU MHz 快照也不能证明执行时频率。两个 A/A 批次不足以证明稳定的顺序效应，真实调度/迁移/频率/缓存原因仍未知；该定位不豁免旧 A/B 失败、不预测 strict 结果，也未新采样或修改门限。诊断 7 个文件已逐字归档至组件 `artifacts/diagnostics/v03-followup-5e94d46/monitor-aa-drift-38135425509/`，报告 SHA-256 `ec6b4790e60adf114750e6aae0d9f2ebc6f5d139d9cda74a992bba63ebbe5181`，完整分析 SHA-256 `35900e8883165492c5d6ae32b790694b63bd75b1c5c26cdb88d0af1f8947815f`。

本次原件保存在组件 `artifacts/github-main-monitor-38135425509/`，metadata 与 ZIP 在对应 `-metadata/`。Actions artifact `11701305960` 为 34,470,735 字节，ZIP SHA-256 `2ea96bc3745d98699f6c7c98a35f77491e81fce7ee79589f1b59c328e7ea151c`，安全解压后 254 个文件 / 135,040,797 字节。原 receipt SHA-256 为 `2c10195eacae07ef9ad33163f23f663de8b7bd3e3047336de8f5de5567e9cbcf`；独立审计收据 SHA-256 为 `4053cb992346b591c522507762ca3c377b7eac96c8154b754816bd5ae60df151`。254 个原文件及 12 个元数据/审计文件的归档复制逐项匹配，复制回执 SHA-256 为 `f168b32abff7e20a37625a6d3cc15ba3c9156f4e6baaa8325b73953128dd4987`。保存与下载核验不声称本次 monitor 另做了 runner 删除后的全 PVC proof。

同日第三次 [strict 38135554829](https://github.com/erthoaers/casxi-cas/actions/runs/38135554829) / job `114462485016` 已于 `11:48:25Z` 取得 runner，保持原 attempt 1、head、baseline 和版本输入。`12:20:06Z` API 回读为 IN PROGRESS：完整功能步骤于 `12:12:51Z` SUCCESS，basic/work 冻结步骤于 `12:15:36Z` SUCCESS，矩阵准备从该时刻继续执行。本次 5 个 API/manifest 小快照另存于组件 `artifacts/release-audit-preparation-38135554829/live-20261011T1220Z/`，复制回执 SHA-256 `e676b29e4ec57e2faa6df10fc931c50407b811b9e840e0d64e495cf0db2fa302`。这里先记录工作流阶段事实；终态后仍须核验实际原件、精确源树、完整数学/统计与删除后的持久证据，不能将运行中快照或准备模板当作终态审核。两轮 v2 工程成本、全量时间/容量门、正式采样和 RC 资格尚未完成，未重复 dispatch，也未在 wrk-01 并发诊断负载。

本次另在 `12:22:14Z` 以轻量 API 快照绑定原 runner：GitHub runner `35` 对应 Pod `casxi-perf-linux-x64-runner-t9d2m` / UID `3591af21-97dd-481e-a10b-732e3f6d67ab`，owner EphemeralRunner UID `f55f91cf-9695-476d-b493-66041f7d7ee1`，位于 wrk-01。Pod 配置为批准的 GAR `v0.1.1@9bb801b4…`；实际 imageID 保留 Forgejo 名称但为相同摘要，不据此声称本次重新拉取 GAR 全部层。PVC/PV UID 仍为 `fb5312ff-e9c4-4812-826e-edf83f926713` / `3469b473-7554-48df-8655-572813956cb2` 且 Bound。运行中身份回执 SHA-256 `8ec67b0367d2f627aa63efe4439babd7bee32f82071374362f81c494a77748f6`；它只为将来的销毁后核验保留精确对象身份，不是持久化验收。

受限读取的功能原件为 `validation/20261011T120552.506514Z/summary.json`，81,244 字节，SHA-256 `193bda0e064f3ad2b26a247de0371ecb9a9f60f3c85381a52a1275cc426305d7`：summary 报告 72 命令全部 exit 0 / PASS、源码未变，head / 442 文件 / manifest 与本次候选一致。此时仅核 summary 原字节与状态，完整日志、38 份参考收据和数学独立审核尚待终态原件，不能借用前次 strict 的已验成绩。一次 statvfs 快照得到总量 20,957,446,144、已用 6,435,930,112、free 14,521,516,032、UID 1001 可用 14,504,738,816 字节；这不是未来容量门 READY。没有全卷扫描、proof Pod、新性能或画像负载。观测窗口为 `12:22:14–12:23:45Z`，25 个原件 / 157,198 字节已保存于 homelab-build 的私有 `cas-runner/strict-38135554829-live-identity-01/`，包含复制回执的 26 项逐 SHA/大小回读通过；final seal SHA-256 为 `8a21daefb01d68df9f6ef4e126f874b3bd60c4cb5d9c768bb17fbe409cf4e6e1`。旧失败证据与 NOT_READY 模板未改。

同次远端只读回读确认 main 未移动，v0.1.0 / v0.2.0 的标签对象仍为 `caa082ce67e922dcf3fa30101938264011dde496` / `62d13930654c718172f0856bd94d21b8049337d6`，没有 v0.3.0 标签。协调 PR #2 仍 OPEN / draft；本次只继续性能记录，P05 最终验收与 P06/T00–T04 beta 保持未完成，P06/T05–T06 仍归 0.4。


## 第三次 strict 完成冻结并开始 v2 工程探测

`2026-10-11T13:45:31Z` 双 API 回读同一 [strict 38135554829](https://github.com/erthoaers/casxi-cas/actions/runs/38135554829) / attempt 1 / job `114462485016`，head 仍为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`。矩阵准备步骤于 `12:38:48Z` SUCCESS，advanced beta 参考及独立 hotspot 计划冻结步骤于 `13:42:44Z` SUCCESS；修复后的 v2 engineering cost 步骤同刻开始，当前 IN PROGRESS。这里记录的是工作流阶段完成与开始，不是完整冻结原件已经独立验收，也不声称成本探测 OBSERVED 或预算 READY。

两个原始 API 文件及阶段快照已保存于组件 `artifacts/release-audit-preparation-38135554829/live-20261011T1344Z/`；snapshot SHA-256 `a0dc4c31a8e831b2b7aa04cbe21b842d6b882937fc6c5d41eaff5fd30a60877c`，其中保留原件 SHA/大小和运行中边界。全部时间/容量门、正式性能采集、完整数学/统计审核与销毁后的持久证据尚未取得；未重复 dispatch，未在 wrk-01 增加性能或画像负载，既有 NOT_READY 模板和旧失败证据保持原样。P05/P06 与 0.3.0 不结案，未建立新 tag。

## 第三次 strict 成本复算通过但证据容量阻断

2026-10-11 UTC，[strict 38135554829](https://github.com/erthoaers/casxi-cas/actions/runs/38135554829) / attempt 1 / job `114462485016` 于 `15:12:35Z` 结束，工作流 FAILURE，正式证据仍 INCOMPLETE / NOT_QUALIFIED。head 为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`，baseline 为 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`；未建立 `v0.3.0` tag。新 advanced v2 工程成本阶段于 `14:47:28Z` SUCCESS，随后完整执行预算阶段于 `15:00:59Z` 因证据卷实际空闲不足而失败。正式 primary/basic/matrix/advanced 采集步骤 18–21 全部 SKIPPED；规范化与 qualification 步骤实际执行后因缺 primary receipt 失败；manifest 的直接错误为缺少规范化后的 `release-performance/basic-evidence/basic/index.json`。三者均不能写成 NOT RUN。原 NOT_QUALIFIED 与 `raw_audited: false` 保留。

| 组件 | 后续采集预算 / 秒 | 预计新增证据 / 字节 | 原组件结果 |
| --- | ---: | ---: | --- |
| primary | 960 | 602,488,772 | READY |
| basic-core | 8,006 | 4,582,093,608 | READY |
| matrix | 13,245 | 5,960,483,406 | READY |
| advanced | 33,758 | 5,703,864,370 | READY |

四组件均无阻断理由，总计后续采集 `55,969 s`、新增证据 `16,848,930,156 B`。计入原有 `3,600 s` 收尾预算后需要 `59,569 s`，当时剩余 `67,650.058867591 s`；时间门有 `8,081.058867591 s` 余量。workspace 可用 `21,695,078,400 B`，超过要求 `6,442,450,944 B`。唯一阻断理由为 `/evidence` 空闲 `11,103,629,312 B`，小于包含原有 2 GiB 余量的 `18,996,413,804 B`，缺口 `7,892,784,492 B`。这是采样前容量失败，不是新的统计失败，不能推翻旧 monitor 的 FAILED / INCONCLUSIVE。

原 ZIP 的精确 component、不可变 component self-input 和总预算经独立整数/Decimal 聚合复算一致；回执 SHA-256 `e2047f57852961f6d022ead5d41f4096c370d502dd26f5181cbd0a10ca0ded4d`。该核对仅覆盖聚合及原判定，不声称四个 producer 全入口精确重放、数学/统计资格或实机扩容通过。

Actions artifact `11706268489` 的 ZIP 为 `1,117,003,516 B`，SHA-256 `e82c2f88988de1d6a0e7878639175b94dac45fcc352bf9e8175751a617459303`，与 GitHub API 的大小及摘要一致；安全解压 88,095 个文件 / `4,569,390,029 B`，只在组件 `artifacts/github-strict-38135554829/` 展开一次。ZIP 留在内部盘 `/private/tmp/casxi-strict-38135554829-terminal-01/artifact.zip`，没有在容量有限的 Repository 卷另存重复 ZIP。24 个终态元数据/审计/日志文件保存在组件 `artifacts/github-strict-38135554829-metadata/terminal-01/`，逐 SHA/大小复制核验通过，copy receipt SHA-256 `8df78231bb051e8ee559d803bb6b05696d24897c871a24ad9c66d9fe8c45831c`。归档后 Repository 约余 6.47 GB；下一轮更大的本地原件归档须先重新做容量规划，不能直接沿用本次展开方案。

独立功能/准备核验为 PASS_WITH_PREPARATION_BOUNDARIES：候选 442 / 基线 262 个文件与各自 Git blob、tree 和 planned manifest 一致，72 条功能命令 / 187 个来源文件、38 份参考回执通过；debug/release 各 400 Rust 测试、工具 339 项 / 1 class skip，另以真实 Sage/Giac 环境执行外部 7 项 / 0 skip。相对 monitor 的 336 项 / 2 class skip，本次工具入口增加 Giac 3 项，独立 external 入口再覆盖 Sage 4 项与 Giac 3 项；来源说明不把 class skip 当作执行成功。四份冻结索引共 26,479 条文件哈希核对通过；矩阵准备的 2 个 preflight TIMEOUT 原样保留，尚无正式 native 采样。advanced 的 2,624 cases / 6,018 supported cells / 7,102 unsupported cells 与 92 个 subfamilies 的正式结论仍为 NOT_RUN。功能/准备回执 SHA-256 `cc1351a40d86e1cfda0b992e5bc927bf470b2fb821b3ab810ff80b5ce3424d5b`；58,966 个总预算 input 引用、28,934 个独立 snapshot 和 32,103 个 advanced probe 索引文件匹配保存时的 SHA/size，索引回执 SHA-256 `f85bd6343b7d4845cfc494fd9389348be4030b14834f72fe9aca2736c5bd04b5`。本次 FROZEN index 与预算 blob 逐字相同，SHA-256 `61db9a197df37486bdf28a9283ee0c73405db9ccf37c74e34d14f6873e775e07`。

删除 runner 后的持久化复验尚未运行：`15:20:07Z` 只读 API 已确认原 Pod/ER 按名称和 UID 消失、五类活动队列为空、原 PVC/PV 身份未变。已审的单次临时只读 reader 创建被自动审批两次在进程启动前拒绝；补充用户“终态后执行独立持久化验收”的既有授权后仍被要求本次直接批准。没有创建 Pod、执行卷内扫描或恢复 source bundle，故不得将原 CI durable verify/upload SUCCESS 或本地 artifact 审计替代独立 PVC proof。78 个 API/计划/合成测试/拒绝原件已封存在 homelab-build 私有 `cas-runner/failed-strict-38135554829-preparation-01/`，550,031 B 逐文件核验通过；seal SHA-256 `0828de513344be333ea0c001f1eb17c2e7de86f69fee1b70ab3c07883d9c6961`，copy SHA-256 `340a5c9c73499eabaebf32a3fbd00244757653d3d7bcd4e2027b6ef5481dcce6`。状态为 PREPARED_NOT_RUN_AUTO_REVIEW_BLOCKED，旧证据和 NOT_READY 模板保持不变。

随后在本地独立执行 v2 成本算式核验，原件的 54,830 个输入逐 SHA/大小及原始覆盖核对后，48 项算式比较全部一致，结果 COST_ARITHMETIC_MATCH；实际两个完整工程 round 分别为 `1,831.382553103 s` / `1,831.508407491 s`，保守单批推导为 `3,715.705766802 s`，低于固定 `7,200 s`，完整 advanced 后续预算仍为 `33,758 s`。独立结果 SHA-256 `c42087b429b77887d4037a52010c635a12023a915ec62ba1a792d87743bdd2f6`。这是工程成本及字节来源核验，不是 CAS 性能收益、四 producer 全入口重放或数学/统计资格。

原准备 helper 要求原 Linux `/home` 路径在执行主机也无符号链接，而 Mac `/home` 实际指向 `/System/Volumes/Data/home`。新独立本地副本只将这两项原始路径改为精确来源字面校验，并继续保护其本地解析路径；全部实际输入/源码/输出的 canonical、防符号链接、SHA、独占写和算式逻辑未放宽。原 helper 与 NOT_READY 模板保留；新 helper SHA-256 `dc8f773121a97f23968df47715906d6e4b9d21bbc7203b9c3d02a1e69b06b5e7`，26 项既有合成测试和 5 项本地路径边界通过，窄独审仅发现这两处适配且通过。新 binding SHA-256 `b0cedb7783fa9374f79ea0ab6a4f7da935e419ba0f2eafba2e106c8bfa654bb8`；计算后的独立关联回执将真实 terminal、输入 SHA、结果 SHA 与既存 live API 记录中的原 Pod UID `3591af21-97dd-481e-a10b-732e3f6d67ab` / runner `35` 绑定，SHA-256 `b0cdf7b77f19cad941070673542af7f20afd1ebfbcbdd6cc3b3f9f7017b221b2`。该关联明确不声称本次重新验证 Linux runtime 或 PVC 存续。18 个独立审计/绑定/复核文件共 `13,732,394 B` 已逐字保存至组件 `artifacts/release-independent-audit-38135554829/`，copy receipt SHA-256 `ed5d6c98b4eb98cdfcc791ac0ea48987a03b11c2e4a1bfbed9f24b557969ccd8`。

扩容修复已形成 [Homelab PR #151](https://github.com/erthoaers/homelab/pull/151) / head `74d92eeb5b0fe6f4c02228b4293d5fc2de20c946` 与 [homelab-build PR #127](https://github.com/erthoaers/homelab-build/pull/127) / head `0b4d8a1539fcc4b8d6a39847a8fdd7399643ee22`，均 OPEN、未合并。GitOps 仅把原证据 PVC 与配额从 `20Gi` 增至 `40Gi` 并补既有契约检查；后端三个副本的实际可用和调度空间已只读核验。计入下一轮 5 GiB 准备及另 1 GiB 文件系统/计量规划余量后，预计仍比旧完整容量要求多 `7,139,601,044 B`；这是规划估计，扩容后及下一次冻结后都须重新核实际空间。全部旧证据保留，扩大 claim 不能直接缩回。本地 GitOps 45 项检查、build 136 条 validate 命令及最终文档检查通过；一项 macOS libzstd 搜索路径失败及指定已有库路径后的 12/12 成功重验分别保留。GitOps CI `38152446128` 与最终 build CI `38152839094` 已建立，当时仍有排队作业，不声称远端全通过。

受限 resize 方案及 10 项测试通过独立静态复核，plan SHA-256 `05095f1adc2f907ab3380416ffacf799eafbc3e9ae6d18f384bd559ed4448e8d`，前置条件附录 SHA-256 `68785e8063a67792fa4d248cc7aee099798d180577c7d465905898a19d3ba842`，独审 SHA-256 `3e723a674305b71ced5980e6410b7546f65e8d68be1d7f40e708762abb78977a`。实际顺序为先只读复验并清理、检查通过后合并扩容、再通过一个允许 RW attachment 的受限 Pod 完成文件系统增长及只读程序的容量/原件校验；各 Pod 有 1,200 s 硬期限并按返回 UID 清理。RW attachment 允许 kubelet/CSI 写文件系统元数据，不得描述为整个挂载只读；程序仅核本次失败档案的字节，其他历史档案保留但不冒称全部重验。已向用户一次请求上述具体操作批准，当前尚未收到直接回复；不得在后续 heartbeat 重试被拒动作或绕过批准。新 strict 未 dispatch，P05 最终验收、P06/T00–T04 beta 与 0.3.0 仍未完成，P06/T05–T06 继续归 0.4。


## 扩容配置 CI 通过，配套检查与操作批准仍待完成

2026-10-11 `15:58 UTC` 接续回读：[Homelab #151 CI](https://github.com/erthoaers/homelab/actions/runs/38152446128) 的 8 项检查已全部 SUCCESS，head 仍为 `74d92eeb5b0fe6f4c02228b4293d5fc2de20c946`。[homelab-build #127 CI](https://github.com/erthoaers/homelab-build/actions/runs/38152839094) 的 7 项适用作业仍排队，3 项无关手动作业 SKIPPED，head 仍为 `0b4d8a1539fcc4b8d6a39847a8fdd7399643ee22`。两 PR 均 OPEN、未合并。CAS main 仍为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`，远端不存在 `v0.3.0` 标签；协调 draft PR #2 已回读 `601184d4ea0e2b0bfcc5ddac579d03b7b1a8c35c`，工作树干净。尚无对两次临时校验容器及扩容的直接批准，本次只读核查没有创建 Pod、修改集群或重跑 strict。CI 通过仅覆盖 GitOps 配置，不代表卷已扩容或正式性能验收通过。


## 用户批准只读容器和旧失败证据清理后的检查点

2026-10-11 UTC，用户直接回复“批准创建”，随后授权“可清理一下之前的失败证据”。本次明确执行临时只读容器及两次旧失败 strict 的证据维护；此前保留旧原件的要求改为保留完整可恢复压缩包、原失败结论和审计记录，不再永久保留重复展开/PVC 副本。当前 strict `38135554829`、全部 monitor、QUALIFIED 原件及其他工作树不在清理目标内。20→40 GiB 卷扩容与两个 PR 合并另行明确询问，仍待直接回复；创建容器的批准没有改写为卷扩容已批准。

原只读 reader 的 server dry-run 暴露 downward fieldRef 自动默认 `apiVersion: v1`；比较安全停止，未真实创建。独立候选仅把该默认字段显式写入，保留精确 spec 比较、原脚本和失败收据。新实际 Pod `casxi-evidence-proof-38135554829-1` 于 `16:11:17Z` 创建，UID `8c08bc5b-928e-472d-98da-5d99db4b04be`，镜像、节点、只读挂载、固定 PVC/PV 和空队列核对通过。`16:12:03Z` 实际 `/evidence` 总量 `20,957,446,144 B`，对 UID1001 可用 `11,018,412,032 B`，不沿用先前预算时的空闲值。

该 reader 对约 8.8 万个文件的完整校验于 `16:22:25.863Z` 触及既定 `600 s` 超时，原 operator 返回 TimeoutExpired。完整 inventory/source/Actions join 尚未证明，可选旧目录观察没有执行；不能称 PVC proof PASS。`16:23:41Z` 已按实际 UID 清理并回读 Pod 消失、PVC/PV 绑定未变。私有 `failed-strict-38135554829-durability-02/` 的 73 文件 / 193,095 B 封存通过，result SHA-256 `aac579cb23fce051f3eecc9ab3b64adfecf3a6ea0784fbe6d596914d3886d612`，seal SHA-256 `e2a63d0f511f8d44aae958b755ff294650d46aec457f1b9748c6309fccdc3171`。新独立候选正在减少每文件重复路径解析与 stat，以目录 FD 和不跟随符号链接的遍历保留完整集合、逐 SHA/大小和身份约束；维持原 600 s 审计、1,200 s Pod 上限，尚未运行新候选。

旧 strict `38116825481` 与 `38121567540` 已建立完整恢复包，位于组件 `artifacts/failed-evidence-retention-20261011/`。两个原 ZIP 分别对应固定 Actions artifact `11693972573` / `11698373180`，大小 `340,395,863 B` / `664,593,298 B`，完整 SHA 与 API 一致；ZIP 内每个 member 已流式重算 SHA 并核对旧 PVC inventory。原各 42 个 PVC-only 文件均找到同一运行 validation 子目录内 SHA 相同的副本，另存 84 个补充原件及恢复路径映射；8 个顶层 archive/inventory/source bundle 也已完整保存。恢复集合分别为 4,170 文件 / `1,231,119,647 B` 与 35,019 文件 / `2,279,933,871 B`，另加各 4 个顶层原件。包共 119 文件，实际占用 `1,070,927,872 B`，目录 0700/文件 0600、无符号链接、Git 忽略。manifest SHA-256 `936c62ed6d531bea95f784ab58db41def1e8d0af7f2cfa82f4380d3a4ac682a9`，package SHA-256 `f703708b2620e617dd396cad6e84b80ff06f9818db23b30e3b8983bee2ca82c1`。根独立复核全部非 ZIP 字节、精确包集合、完整恢复映射和 ZIP 目录覆盖通过；没有把先前未独立备份的历史观察追改为当时已备份。

随后仅清理本地 `artifacts/github-strict-38116825481/` 与 `artifacts/github-strict-38121567540/` 两个重复展开目录。删除前 39,105 文件逐 SHA/大小/集合核对通过，再检查目录及文件身份；使用限定目录 FD 相对删除，两个目录已回读不存在。Repository 可用空间由 `4,905,127,936 B` 增至 `8,475,684,864 B`，本次观测增加 `3,570,556,928 B`；恢复包占用已包含在起始值内，不能把该增量全部称为相对于备份前的净节省。恢复包 SHA 和文件身份不变，旧 metadata 与包内备份逐 SHA 相同。组件 `artifacts/failed-evidence-cleanup-20261011/local-01/result.json` SHA-256 `f2058d91a7e16439e7a721bbc82280d7d3815d2bf776bc16e6acf8115d54efe3`，独立回读 SHA-256 `1ab5641b1eafceddd37f5e88800d295d48ba94ac079f64a2520f69466bf83377`。旧文中展开路径此后须从该完整恢复包还原，原失败结论及审计依据仍保留。

PVC 上两个旧 attempt 的清理尚未执行。限定方案只挂载两个旧 attempt 的 RW subPath，不挂载全卷，不设置 fsGroup 或改权限；删除前完整核对两棵树再删除，保留两个空挂载根。需先取得旧路径 fresh 存在与顶层 SHA 观察、reader 已按 UID 清理及无其他 writer 的前置证据。当前运行的完整 RO proof 是否成功与旧档案安全清理分别判定，不新增 RC 门。旧两 attempt 含顶层原件共 `3,522,357,247 B`，清理本身仍不足以满足下一轮固定预算：现有文件系统总量低于 `18,996,413,804 B` 后续证据要求加 5 GiB 准备量的 `24,365,122,924 B`，不能用清理替代扩容后的实际容量验收。

同轮一次只读回读确认 [Homelab #151](https://github.com/erthoaers/homelab/pull/151) 固定 head `74d92eeb5b0fe6f4c02228b4293d5fc2de20c946` 的 8 项 CI 全 SUCCESS；[homelab-build #127](https://github.com/erthoaers/homelab-build/pull/127) 固定 head `0b4d8a1539fcc4b8d6a39847a8fdd7399643ee22` 的 7 项适用作业已全 SUCCESS（最后 `16:16:39Z` 完成），3 项无关手动作业 SKIPPED。两 PR 仍 OPEN、未合并；没有修改集群容量、重新 dispatch strict 或建立新版本标签。


## 第二 reader 超时与旧证据清理候选收口

2026-10-11 UTC，目录 FD 遍历候选经根审、原 11 项及新增 4 项独立边界验证后，以新 Pod `casxi-evidence-proof-38135554829-2` 于 `16:31:23Z` 创建，实际 UID `2da59e30-0e8e-4d14-ab67-d8c043035be7`。先在 `16:32:11.073636Z` 成功读取两旧 attempt 的完整祖先目录身份和八个顶层文件，SHA/大小与保留恢复包一致；该 5,500 B 原件 SHA-256 `90d36d975f9bb3d8de69d86896aa4069c2ec326bb2022817beb135714b6c9ab1`，只证明固定旧路径及顶层身份，不冒称两旧全树已在本次删除前重验。

本次当前 run 完整审计在 `16:42:34Z` 再次达到固定 `600 s` 上限。实际保存的八个进度检查点均处于 inventory 阶段：最后 80,000 文件、`3,298,622,781 B`、`514.485 s`；没有 inventory-complete、完整报告或 audit stdout，源码 bundle 恢复及 Actions 全交集未证明。前 60,000 文件用 `260.678 s`，随后 20,000 用 `253.807 s`；各段负载、缓存与读量不同，不能据此声称受控提速或确定 CPU/I/O 因果。原 600 s 与 Pod 1,200 s 上限未改变，未自动创建第三 reader。

`16:43:07.893424Z` 已按该实际 UID 删除并回读 Pod 消失、原 PVC/PV 绑定不变。私有 `failed-strict-38135554829-durability-03/` 封存 117 文件 / `300,745 B`，result SHA-256 `b3f75976d328ec4a7cfaa8ae8a322c4fbace2563e85c98640c5e2778cfd0a312`，seal SHA-256 `067df0da7b697f5c18dba9cd2b5ce5a8c17bf0e709a2bf7b3249313f6c30c322`。独立逐 SHA/大小/全集与创建→Ready API→downward 小读→删除→清理身份链核对通过，回执 SHA-256 `6adc203d99dcde4769916e6278187ba4e241bee5c0687b1d5fa2d795d320d5df`；这仅验收真实超时与清理记录，完整持久化 proof 仍 NOT_PROVEN。

两旧 PVC 副本的清理程序在执行前继续检查。初版 v2 的 16 项只读拒绝测试及 operator 7 项模拟测试通过；为减少每文件重复打开父目录，v3 候选复用相邻父 FD，随后独立 rename/stat 反例发现：父目录被移出授权根后，旧 FD 及叶子身份仍可保持不变，而原 v2 逐文件路径打开会拒绝。v3 在任何集群动作前撤回，原 reviewed 文件字节保留为 `reviewed-v3.REVOKED.json`，未创建 execution-01 或 cleanup Pod。下一窄候选必须缓存并逐次核对完整祖先链，使减少 open/close 不放宽原路径身份约束。600 s worker、1,200 s Pod、两个固定 subPath、两树全部 SHA 先验和完整压缩备份要求保持。原失败结论不改写；清理结果以随后实际收据为准。


## 两次旧失败 strict 的证据盘清理完成

2026-10-11 UTC，清理 worker v4 补回每次 unlink 前的完整祖先路径检查，仅缓存当前父目录的 FD 链以减少重复 open/close。11 项局部测试及独立原父目录/更高祖先被移出授权树反例均通过，其他函数与原候选一致；原 16 项文件拒绝和 7 项 operator 检查的适用部分未改，未冗余重跑。v3 撤回原件保留，未执行删除。首次创建调用在 server dry-run 的精确比较停止：API 省略 PVC 卷和两个 subPath 的 `readOnly: false` 默认字段，`execution-01` 未发起真实 create，也没有 Pod UID 或 worker。独立 v5 Pod 只省略这三个等价默认字段，保持 RW 语义、两固定目录和全部精确校验；worker v4 未改，wrapper 仅适配文件名及新 `execution-02`。根复核现存完整 dry-run 已通过相同的未放宽 validator。

实际 cleanup Pod 于 `16:55:34Z` 创建，UID `56537ff5-030a-4c79-9948-478720c21c12`。只挂载旧 runs `38116825481/1`、`38121567540/1` 的 RW subPath，没有全卷挂载、fsGroup、权限/属主修改或 API token；current `38135554829`、monitor、QUALIFIED 及其他路径不在挂载范围。镜像、节点、UID/GID、fresh 根 inode、空队列/无 writer 及保留包 119 文件身份检查通过，两个上传文件整 SHA 读回一致。`16:56:17.257071Z` 开始 worker，当时自创建计的 1,100 s 窗口还余 `1,056.74 s`；600 s worker / 1,200 s Pod 上限均保持。

两棵完整树在第一条 unlink 前全部核对 SHA、大小、集合、源码 archive 和 inode，随后按限定 FD 链删除。worker 于 `16:59:16.581929Z` exit 0，内部用时约 `178.677 s`。分块导出后精确复核删除集合为 39,197 文件 / `3,522,357,247 B`，与完整恢复清单逐项一致；完整 ledger SHA-256 `96657371b054069009ff099305104e4eb865bb7b98bb4cdf15f433f73c9d74f2`，result SHA-256 `86b7534e7be1efbf4ef69120808fcc0b65057b0c50df17709377b04f0ec1a0a8`。两个挂载根保留，独立读回为空且原 dev/inode 不变。该时长只说明本次清理完成，不是与旧删除算法的受控性能比较。

`17:00:25.547123Z` statvfs 独立读回：UID 1001 可用空间 `11,018,412,032 → 14,606,495,744 B`，增加 `3,588,083,712 B`（约 3.59 GB）；文件系统 free 分别为 `11,035,189,248 → 14,623,272,960 B`，两种口径不混用。删除逻辑字节与实际释放的块空间不同，均按原记录保留。`17:01:04.412524Z` 已按创建返回 UID 删除 Pod，并确认其消失、原 PVC/PV 绑定不变及队列为空；cleanup SHA-256 `04bea1b682d35034eec13ac0faee13dfa43824be48656d4d9646900b59ee56cd`。没有再创建 runner、修改卷容量或重新 dispatch strict。完整压缩恢复包及原 FAILED / NOT_QUALIFIED 结论保留，清理不构成性能、持久化 proof 或发布资格。40 GiB 扩容及配套 PR 合并仍待用户明确回复。

完整 payload、创建前 dry-run 失败、v3 撤回和实际 execution-02 原件已归档至组件 `artifacts/failed-evidence-cleanup-20261011/pvc-01/`。183 个原 payload/输出共 `89,777,543 B` 逐 SHA/大小复制并回读通过，权限 0700/0600；没有复制恢复 ZIP。归档 manifest SHA-256 `7d4bac40a60a9d34fca65aaa15be6e80d16ac63a4451a31c6b569087f59a5971`，copy receipt SHA-256 `e28905a5e85318394e0e5647e9229303622a16d52a764fd1ed109355c0f3b80b`。完成后原备份 guard 再核 119 文件身份及 117 非 ZIP 文件 SHA 通过，两个已完整验过的 ZIP 身份稳定，没有重复流式重验；当前 strict 本地目录仍在，本次未对其 8.8 万文件另做全量读取。reader-2 诊断与独审另封存至私有 `failed-strict-38135554829-diagnosis-01/`，5 文件 / `18,350 B`，seal SHA-256 `a56d127b8ed816b79a17e5c09d2eb33b36dc953ceaab2b063a44f223b255d75f`，未改原 durability-03 封存。

最终独立审核从保存的恢复映射与实际原件复算 39,197 条删除记录，集合、SHA、大小、删除顺序、两空根、分块传输和实际 UID 清理链全部一致；再次核对保留包 119 文件身份和 117 非 ZIP SHA 通过。独审位于组件 `artifacts/failed-evidence-cleanup-20261011/pvc-independent-01/`，review SHA-256 `0974b53647a812219285870407ad6cc157d1c15f0c026ed809909f2b2c3bb74b`；8 个已审核心原件与 pvc-01 的关联回执 SHA-256 `fb6560a513d81fbb7b363ba0bdce9615cc16fb6ea6a7757b21d34a41240024b0`，小收据复制回执 SHA-256 `9f5ca8ed5b7373a5b15216322ad846cfd4ee15e7758523c982b2dee43bdf5531`。独审没有再运行集群命令、重验 1 GB ZIP 或冒充 current run 的完整字节验收。


## 持久化复核读取预算与诊断候选准备

2026-10-11 `17:27 UTC`，在等待同一 PVC 20→40 GiB 扩容及两个配套 PR 合并回复期间，仅完成本地独立准备。CAS 生产代码仍为 `5e94d46`，原协调记录保留；未创建第三 reader、调用集群 API、重新 dispatch strict 或建立标签。两次 reader 超时、旧失败证据清理与恢复包结论不变。

完整读取图核对显示，`4,569,390,029 B` 仅是此前已验的 Actions 子集，当前 PVC-only 数量/字节和最终完整报告大小仍未知。原程序还会多次读四个顶层原件、恢复源码并核对 Git blob、导出分块及再次核对源码；按现有源码的正常完成路径，源码主审计与导出后复核预计分别启动 721 / 712 个 Git 进程，本轮未执行这些进程。按最后检查点线性外推得到的约 713–806 s 只覆盖部分假设下的 inventory 时间，既不是完成预测，也不是上界。重复内容不授权跳过物理文件的逐 SHA 校验。

原 `600 s` 是本机等待 kubectl 的期限，audit 程序没有远端 alarm；实际结束边界是之后按 UID 清理 Pod，不能把客户端超时说成远端程序同步停止。先前口头 `1,800 s` 分配没有明确容纳导出后的 `180 s` 源码复核及全部往返成本。本轮给出 `2,000 s` 的待实现阶段分配草案，状态 PROVISIONAL_NOT_EXECUTABLE / NOT_RUN，未改原 `600 / 1,100 / 1,200 s` 配置，也不保证完成。后续执行控制候选应统一绝对期限、逐阶段剩余额度、远端退出与清理；诊断随经审阅的 proof 采集，不新增一轮探索运行或新的发布前置门。

诊断候选只在每 10,000 文件和阶段起止补充耗时、当前路径、SELF/已等待 CHILDREN CPU、自身 proc IO 与当前容器 cgroup v2 固定计数；缺失或解析失败写 UNAVAILABLE，不参与原完整性或 RC 判定。候选 SHA-256 `ae81da22fa31fc82889f4c3285785511987320d077cf3947a173a32d6d161e6e`；作者与独审各执行 6 组小型本地夹具全部通过，剥离新增纯诊断后的完整模块 AST 与原审计一致。独审 SHA-256 `22fb31ff8bece0ed458188bf5ed8fc521083a3514c7b64d51065a0b90915f5ba`，仅适用于该诊断变化，不等于 Linux 实跑、读取加速、完整操作器或持久化 proof 验收。

20 个小型候选、测试、独审、预算及原脚本共 `131,285 B` 已逐 SHA/大小归档回读至 homelab-build 私有 `cas-runner/failed-strict-38135554829-reader-next-preparation-01/`，权限 0700/0600；manifest SHA-256 `59e091fd51e29f412d5a514fd93334a5f167494c934d82c48b0a40f8d82a3722`，copy receipt SHA-256 `2aa2d7efee4c6fab32419fc237f03a56872d1288e252f4f0521cf760c5c0f650`。没有重新读取完整 ZIP 或 88,095 个原文件。全部准备仍为 PREPARED_NOT_RUN；扩容批准、当前 run 的完整持久化验收、正式性能和 0.3.0 资格仍未完成。


## 持久化复核统一期限与退出控制候选

2026-10-11 UTC，在等待已询问的 20→40 GiB 扩容及配套 PR 合并回复期间，完成下一只读 proof 的本地执行控制候选与独审。状态 **PREPARED_NOT_RUN**：没有创建第三 reader、运行生产入口、访问集群、恢复源码或扫描真实证据；原两个 600 s 超时、原 1,100/1,200 s 配置及其失败结论保持。CAS main 仍为 `5e94d46`，没有新 strict 或发布标签。

完整操作器由创建返回的真实 UID 和 creationTimestamp 绑定统一 2,000 s 预算；正常工作截止 1,910 s，清理预留 90 s。START / CORE / EXPORT / RECHECK 分别为 60 / 1,250 / 360 / 180 s，另有 60 s 共享余量；所有调用和分块传输受阶段及总剩余时间限制。这些是执行预算，不是已验证的完成时长或内核/API 故障下的严格恢复保证。实际 UID 先保存在内存，写收据或时钟验证失败仍尝试清理；未知创建结果不按名称接管。清理优先核对实际 UID 并发出带 UID 前置条件的删除，再记录辅助检查。原 Pod 仅名称、sleep 和 activeDeadline 改动，隔离、资源、只读挂载及原证据完整性校验保持。

本机命令使用独立进程组和文件输出；远端只执行两个固定 SHA 的原审计/源码复核。阶段接受须同时取得退出码 0、完整结束事件、独立读回且完全相等的收据，以及与原始输出匹配的 SHA。超时、后代残留、未知组状态、最终写盘逾期或缺失事件均不能报告成功。已解决本地管道等待、清理顺序、未来时钟容差延长阶段和最终写盘期限四项独审发现。`termination_proven` 仅表示直接子进程已回收且自建 PGID 观察为空；不覆盖任意脱离 session 的后代，也不等于整个容器已退出。

最终执行器 17 项作者测试与 5 项独立边界测试 PASS，9 个冻结运行输入清单 SHA-256 `1d5337b26d4e0eaeb9e8d4f1a61349cb63bcc81f7e3e6aab96211bb7c2829503`。远端旧候选 `dd9d3dde…` 的作者 6 组及独审 4 组 PASS；最终 `eba9f0474e07508d66ef051e1a5a03039daa79d3a90300e9d5a2c4fe0aba6dcb` 仅新增目录 fsync 后的期限检查，另有 1 项独立反例通过，没有冒称全套重跑。最初沙箱进程观察失败与后续修复分别保留；执行器最早失败仅保存工具输出转录，不伪造当时源码绑定。全部测试限于本机小进程、假时钟和模拟 API；Linux 实际运行、传输、完整读取及持久化 proof 仍 NOT_RUN。最终独审 SHA-256 `f5120c592bb97edd6beebb689c73ae7fbd0b9b4f7dbbe6f5cdb1f63dda2ff10e` 只在这一范围 PASS，不新增 RC 门或人工批准要求。

113 个候选、历史小测试记录和独审文件共 `291,890 B` 已保存至 homelab-build 私有 `cas-runner/failed-strict-38135554829-deadline-preparation-01/`，权限 0700/0600；逐文件 SHA/大小与全集回读通过。manifest SHA-256 `5e6d3b77b03a71f1c8a1e5dab28b5663f79bfd230255f545fce3158808b6e329`，copy receipt SHA-256 `622d816d10fcb1757af33c8151e9c9cac841d10698a657743bb04c339836b244`。没有重读旧 ZIP 或 88,095 个原文件，没有修改旧封存。扩容/合并仍待已有问题的直接回复，当前 failed run 的完整持久化复验、正式性能与 0.3.0 资格均未完成。


## 用户批准证据卷扩容与接续

2026-10-11 UTC，用户在了解证据空间预算及旧证据清理结果后直接回复“批准扩容”。既有 20→40 GiB PVC、对应 quota 及两份配套 PR 的执行批准边界解除，不重复询问，也不将批准写成实机完成。按已审顺序先完成当前失败 run 的完整只读复验与实际 UID 清理，再复核两 PR 的 head/CI 后合并，最后在同一 PVC/PV 上完成受限 RW attachment、文件系统增长、原件保持及实际容量验收；全部前置满足后只启动一次固定 main/baseline/version 的新 strict。

本次 CAS 远端只读回读确认 main 仍为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`，最近 12 个运行均为终态，runner 变量仍为 `casxi-perf-linux-x64`，远端只有既有 `v0.1.0`/`v0.2.0` 标签。原件暂存于 `/private/tmp/casxi-expansion-followup-20261011-01/`；当前操作尚无新性能结果。原 NOT_QUALIFIED、两次只读超时及旧 monitor FAILED/INCONCLUSIVE 均保持。

容量解释补充：`18,996,413,804 B` 是准备完成后的未来增长加余量模型，并非实测峰值或不可减少的下界；下一轮 5 GiB 准备及另 1 GiB 文件系统/计量余量也属于规划。此前“空卷仍不足”的结论限于这套预算，不表示最低物理占用已被证明。本机 Repository 当前空间不足以容纳下一轮完整大树，后续 ZIP 与唯一展开目录先在本机空间充足的 `/private/tmp` 独立 run 目录保存，小型元数据与审阅结论再归入所属仓库；不删除现有证据来腾出未经批准的空间。


## 完整只读复验通过与扩容合并

2026-10-11 `19:10:13–19:25:18.676850Z`，第三 reader 实际 UID `8d2fa41c-ba1a-418c-a0a1-0a822735c59d` 完成 PROOF_AND_CLEANUP_PASS；没有沿用前两个超时的完成结论。当前失败 run 的完整 PVC 集合为 88,137 文件 / `4,575,771,723 B`，Actions 的 88,095 文件逐 SHA/大小一致，另 42 个 PVC-only 文件 / `6,381,694 B` 单列。7 个导出 / 227 块、候选 442 / 基线 262 个 tracked 源文件与 Git tree、两个远端监督器的实际退出/日志 SHA、原件封存及实际 UID 清理均经独审通过。生命周期实测 `905.677 s`、remote 核心 `624.784 s`，仅为本次观测，不是以后上界。

原件在 homelab-build-cas-profiler 私有 `cas-runner/failed-strict-38135554829-durability-04/`，result SHA-256 `5e5daf2f8e0a1aeeebd4242b449e892e239b1b573c57ab95402d83d2375b10ab`；1,140 文件 / `103,096,449 B` 的 seal SHA-256 `22de873401e6b560e475eb9a5e9425f30ddae7e50fc36ae0318e9f747ce61c8d`。独审另存 `failed-strict-38135554829-durability-independent-04/`，19 小文件 / `411,279 B` 完整复制回读，manifest SHA-256 `b8b3988be49f3dcd0a97f0dc610964ba78bb596c638f62a41e883374237d9982`。旧源码/完整性证明得到补齐，原 CAS 严格性能仍 INCOMPLETE / NOT_QUALIFIED。

用户进一步直接答复原具体审批问题“批准扩至 40 GiB 并合并两个 PR”。两 PR 的精确 head 与适用 CI 再次核对后，homelab-build #127 于 `19:29:39Z` 合并为 `ae648f240a40fde2430a6225b6fa400ae393c2ae`，Homelab #151 于 `19:29:43Z` 合并为 `3eb2917022bc71f9c23dccac621cddbd5681c97e`。没有编辑 PR 正文。Flux 起初等待 network/controller 依赖，随后自然收敛：quota spec/status、PVC request/status、PV 块容量与 Longhorn spec 全为 40 GiB，CAS boundary/scale-set Ready，revision 为 `3eb2917`；未手动 reconcile 或直接 patch PVC/PV。合并和集群 API 原件保存在 homelab-build/cas-evidence-capacity 私有 `cas-runner/evidence-capacity-20261011/execution-01/`。

扩容后验沿原完整性/容量门复用 FD 扫描、固定远端执行及统一 2,000 s 生命周期；完整 before 报告先在本地原样校验，小证书保留全 SHA/size 两张 map 的规范摘要，远端仍逐文件全量读取并重算，不以摘要替代扫描。16 个桥接检查、4 个 worker 检查及 2 组独审反例 PASS；独审 SHA-256 `ab7715079ffaf4f13ffedce2bda9827fada7478e4528b0b220816942990b3123`。新 RW attachment 于 `19:36:54Z` 创建，实际 UID `12b5b453-10c5-42f3-8b3e-623d964b710c`，原件在 homelab-build-cas-profiler 私有 `cas-runner/evidence-resize-38135554829-01/`。本检查点实际后验仍在进行，不把 API 40 GiB 或候选测试写成文件系统/全部原件验收通过；新 strict 尚未启动。

另外，未来完整 strict 的四 producer 重放小候选仅修正原相对 model_path 的解析及实际 run/source 绑定，保留原正式 receipt、READY 与完整比对要求；当前失败 run 缺失正式资料，不能由此次存续 proof 替代。3 组合成检查通过，根仅作静态审阅，未执行任何 producer 或新性能负载。9 个小文件 / `65,058 B` 已保存至 CAS `artifacts/release-audit-preparation-advanced-v2/cost-path-02/`，copy SHA-256 `bcf2552f54d37947eacf5fa2f6fe23fae40a418d30425652422dffda5d8f932f`，全部仍 PREPARED_NOT_RUN。


## 40 GiB 实际扩容验收与新 strict 启动

2026-10-11 `19:49:10.985572Z`，受限 RW 后验完成 RESIZE_AND_CLEANUP_PASS，实际 Pod UID `12b5b453-10c5-42f3-8b3e-623d964b710c` 已按 UID 删除并确认不存在。相同 PVC/PV/CSI/Longhorn 身份保持；挂载期间 40 GiB 与三个健康 RW 副本已核对。88,137 文件 / `4,575,771,723 B` 全量重读的 SHA/size 两张完整 map 和四个顶层原件均与扩容前完整只读报告一致；文件系统实际总量 `42,091,216,896 B`，UID 1001 可用 `35,740,266,496 B`（约 33.29 GiB），比既定准备与后续证据预留 `24,365,122,924 B` 多 `11,375,143,572 B`。该空闲容量是实测时点，不代表新 strict 的峰值已经验过。扫描 684.019 s，生命周期 736.986 s，errors / recording_errors 均为空。

原件在 homelab-build-cas-profiler 私有 `cas-runner/evidence-resize-38135554829-01/`，340 文件 / `2,063,544 B`，seal SHA-256 `d4c05ce890c8bb0413627310cd10878544c30253be6f33fbc348fdf342162bc1`。独立全字节/容量/存储身份/远端退出/UID 清理复核 PASS，review SHA-256 `b78d0194a550688945ec4a40662fd1c2c95308b80504aa67c1cedac6cb2a0793`，另存 `evidence-resize-38135554829-independent-01/`；8 小文件 / `148,298 B` 的 copy manifest SHA-256 `a144ec97b054165f0aa763bce5237d7ecdf27603c4c5112161beb8197f513aa8`。两个旧 reader 超时和原 strict 的 INCOMPLETE / NOT_QUALIFIED 不改写。

新运行前只读检查确认 runner Pods、EphemeralRunners 和证据 PVC 消费者均为零；卷 clean detached、无扩容错误或副本故障，空闲 robustness unknown 不冒称实时 attached healthy。前检原件在 homelab-build/cas-evidence-capacity 私有 `cas-runner/evidence-capacity-20261011/dispatch-preflight-01/`，result SHA-256 `a8179a1630a1e485ff94cd436854d2d01beb86897159c59a7682fed094e959bf`。根再次核对 main、空闲性能队列及 runner 变量后仅 dispatch 一次。

[新 strict 38169945173](https://github.com/erthoaers/casxi-cas/actions/runs/38169945173) 于 `19:53:58Z` 创建，attempt 1 / job `114560264006`，回读 IN_PROGRESS，实际自托管 runner `casxi-perf-linux-x64-runner-ndmz7`。固定 main `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`、baseline `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`、release_version `0.3.0` 与 strict 门保持；dispatch 前后 main 相同。10 个批准、dispatch 与 API 小原件 / `251,451 B` 已逐字节归档组件 `artifacts/strict-38169945173-start-01/`，copy manifest SHA-256 `f6671d446c12870df78a5dc7e2250da7f74068c1537b3935665dc47795e303ff`。当前尚无正式性能或发布通过结论，P05/P06 不结案，未建 v0.3.0；下一步跟随此 run，终态后按真实原件执行既有独立验收，不重复 dispatch。


## 扩容后 strict 进入正式采集与主统计未通过

2026-10-11 UTC，同一 strict `38169945173` / attempt 1 / job `114560264006`、main `5e94d46` 持续运行。Actions API 回读步骤 1–17 SUCCESS：整体成本与容量门在 `23:07:46Z` 通过；成对采集步骤 18 在 `23:12:18Z` 报 FAILURE；基础/core 步骤 19 在 `23:18:27Z` SUCCESS；矩阵步骤 20 自 `23:18:27Z` 进行中。这是阶段状态，运行尚未终态，完整 raw、正式 receipt 和最终 RC 资格仍待收齐审计。原只读 API 收据在 `/private/tmp/casxi-strict-38169945173-observation-20261011T232955/`。

必要只读诊断核到实际 runner UID `b2f6cf71-bed3-42bc-b6db-5b538c60ceb5`，从已完成主采集的固定 receipt 路径有界读取；没有运行分析、画像、生产者、全树扫描或修改当前采样。传输以 unexpected EOF / exit 1 结束：声明 `1,165,878 B`，仅收到解码前缀 `775,989 B`，完整 receipt SHA 和读取后 Pod UID 未取得，不把传输写为成功。前缀中完整 analysis 对象经独立 JSON 解析核对为 **INCONCLUSIVE，0 failures / 207 uncertainties**：A/A p50 noise 93、A/A p95 noise 93、p50 regression bound 4、p95 regression bound 17。这些是检查器分类，不证明宿主干扰成因或允许豁免旧 FAILED。72 条 commands 对象也完整，均 returncode 0；这不等于 72 条功能命令，且顶层 status/result、64 runs、sources_unchanged 与 telemetry_health 均尚未取得，不能称采集 COMPLETE。完整 analysis 字段 SHA-256 `caaf1395c731c232d666e1246aef81567739f4f20ca2777e1a7705e6f2c2677f`，有限观测 SHA-256 `0f641337e460bf9bd7c608e0139504f1bb8baa5635ab9a7622fe493974e0fac7`。

固定源码的 strict collect 要求 analysis PASS，INCONCLUSIVE 足以返回非零；仍须终态完整原件排查其他条件及重放统计，不能仅凭完整字段提取替代原始审计。workflow 在未取消且相应准备成功时继续 basic、matrix、advanced，后续保留步骤采用 always；这不保证每个实际阶段已完成。部分传输及原 stderr/stdout 在 homelab-build-cas-profiler 私有 `cas-runner/strict-38169945173-primary-failure-01/` 封存，seal SHA-256 `d89b62137744c83cfa20b52d6053d709b4509d957fba7ba6d621bd1898cb367a`；字段与 API 小原件另归 CAS `artifacts/strict-38169945173-live-observation-01/`。本轮没有重复读取/dispatch、取消或放宽门槛；继续同一运行收齐证据，P05/P06 和 v0.3.0 均不提前结案。

## 正式补充采集结束与归档阶段失败

2026-10-12 `05:30 UTC`，Actions API 对同一 strict `38169945173` / attempt 1 / job `114560264006` 的回读仍为 IN_PROGRESS；候选与远端 main 均为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`。矩阵步骤 20 于 `00:51:04Z` SUCCESS，高级 beta 与热点步骤 21 于 `05:17:43Z` SUCCESS。随后归档规范化步骤 22 于 `05:18:06Z` FAILURE、发布 manifest 步骤 23 于 `05:18:07Z` FAILURE、RC qualify 步骤 24 于 `05:18:52Z` FAILURE；摘要步骤 25 SUCCESS，持久证据校验步骤 26 仍进行，上传步骤 27 尚未开始。这里仅报告工作流阶段结果，尚未取得完整 receipt、日志与 raw，不能将两个采集步骤 SUCCESS 提升为数学/统计/持久化审计通过，也不凭相邻失败推定其共同原因。

本轮未再次读取 runner receipt、未取消或重跑；原步骤 18 的有限字段观测及其 INCONCLUSIVE 保留。待证据保留与整个运行终态后，按实际上传身份下载完整原件，先定位规范化与 manifest 的真实错误，再独立复核主成对统计、补充采集与持久化。P05 最终、P06 beta 和 v0.3.0 发布资格均未完成。API 原件位于 `/private/tmp/casxi-strict-38169945173-observation-20261012T053026/`；四个小原件已复制到 CAS `artifacts/strict-38169945173-postcollection-observation-01/`，COPY-MANIFEST 逐项绑定 size 与 SHA-256；这些不是终态验收证据。


## 扩容后 strict 终态、完整日志与实际耗时

2026-10-12 `05:44:30Z` API 回读确认同一 `38169945173` / attempt 1 / job `114560264006` 已 COMPLETED / FAILURE，候选仍为 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`。job 自 `2026-10-11T19:54:21Z` 至 `2026-10-12T05:40:26Z`，实际 `35,165 s`（9 h 46 min 05 s）；从 dispatch 创建计另含 23 s 排队。步骤 18 FAILURE、19–21 SUCCESS、22–24 FAILURE、26 durable verify SUCCESS、27 upload FAILURE。Actions artifacts API 返回零件，不把上传当成功或假定存在可下载 ZIP。本轮没有重跑或新增集群负载。

完整 job 日志已于 `05:47:49Z` 保存，`136,828 B` / SHA-256 `b209dc2053ce1f2818db46d14e1e0dd91965a19e6415219ed03bf27c000137c2`。首次 CLI 下载因日志含终端控制符而在输出前拒绝、零字节；随后采用 CLI 指示的显式允许控制符选项，仅把原日志保存至文件，成功与失败收据分别保留。日志确认主收集 `analysis=INCONCLUSIVE`、`telemetry=PASS`、`result=PENDING_RELEASE_POLICY`；这补充了前次部分传输，但不是完整 receipt/raw 审计。advanced 输出 `COMPLETE / failures=[]`，冻结时 2,624 case-layer、8 batches、48,144 native processes、6,018 SUPPORTED / 7,102 UNSUPPORTED cells；不把不支持范围算成通过。

日志把归档失败定位到 `export_matrix_evidence.py:273`：实际 `/evidence/.../matrix-evidence/reference/...` 路径对工作区符号链接路径 `/home/runner/.../matrix-evidence` 调用 `relative_to`，抛 ValueError。随后 manifest 因缺 `matrix-evidence/index.json` 失败，qualify 因缺 `release-manifest.json` 返回 NOT_QUALIFIED / raw_audited=false。最后 upload-artifact 报 `Maximum call stack size exceeded`，日志没有进一步调用栈；不能把该错误改称证据卷空间不足。具体上传触发原因和完整原件集合仍待受限只读恢复核验。

本次按 Actions 实际阶段时间归类：advanced 冻结/工程成本/正式采集合计 `23,735 s`（6 h 35 min 35 s，67.50%）；矩阵准备/正式采集 `6,959 s`（1 h 55 min 59 s，19.79%）；功能预编译/验证 `1,451 s`（24 min 11 s）；其他成本与整体预算 `821 s`；basic 准备/采集 `540 s`；主成对采集 `272 s`；持久证据校验 `1,290 s`。正式步骤 18–21 合计 6 h 09 min 57 s，旧容量失败运行这四步全部 SKIPPED，不能直接比较两轮总时间。advanced 4 h 26 min 39 s 内部各 phase 时长尚未从本轮 processes 原件独立汇总，不将其全部归因热点或初始化。

12 个 API/日志/派生耗时小文件共 161984 B 已逐字复制到组件 `artifacts/strict-38169945173-terminal-metadata-01/`，COPY-MANIFEST SHA-256 `b952cb56baf333e7da6938eebc379401c1f2d86e96e03a426ed72716717b7fae`。原始暂存 `/private/tmp/casxi-strict-38169945173-duration-review-01/` 不是长期备份；这里只保存元数据和完整日志，没有声称已回收全部性能 raw。接续先在原 PVC 上按真实 run/source/UID 恢复完整证据、保留失败并完成独立原件/数学/统计/持久化核验，再独立验证路径与上传候选修复；不重采样挑结果，不放宽门。P05/P06 与 0.3.0 仍未 QUALIFIED，未打 tag。

## 测试报告与发布决策分离的用户约定和候选实现

2026-10-12，用户明确调整当前方法：参考引擎结果可以预存，按输入与语义契约变化更新，不在每轮 CI 重跑完整参考组；性能比较采用 Casxi 自身的冻结基线。测试负责生成结果与报告，是否 qualify release 由人或 agent 审阅后决定。随后用户批准这项 CI 调整可能产生的 PR 合并与临时 Homelab 容器部署。该约定取代前文作为当前操作规则的自动准入要求，但不改写任何旧失败、缺失原件或历史判定。

组件在原 `v03-integration` 工作树的独立分支 `refactor/performance-reporting` 提交 `2a78bdd357797ded28155669cb1d40c4a3530db2`，建立 [PR #5](https://github.com/erthoaers/casxi-cas/pull/5)。常规 CI 仅进行 Casxi baseline/candidate 的主套件观察与功能/数据完整性检查；`standard`/`extended` 只选择采样日程。新收据记录原始数据、配对区间、A/A、内存、work 与 telemetry，不自动产出性能准入结论；public CLI 的 qualify 操作移除，旧函数只供历史档案解释。报告明确 38+56 共 94 个计时案例是部分覆盖，未把它升级为全量 basic/matrix/advanced beta 验收。

完整跨引擎与热点研究保留为独立手动 workflow，共用 runner 串行锁；该手动路径仍计算新参考结果，所有补充 producer 的通用历史证书导入器尚未实现。现有提交夹具可作为日常正确性预存答案，历史性能数字只作带环境/版本/时间的参照。另修复矩阵导出的外层 artifacts 符号链接路径，并新增分块上传：打包全量原件和源 bundle、逐成员/分块 SHA、保守 scratch 容量检查；并不宣称已从旧 upload 的错误文本证明 JavaScript 的具体触发点。

本地 `20261012T062531.088099Z` 功能检查 PASS：33 命令，包含 fmt、Clippy、debug/release、CLI/PTY 与 347 项 Python 测试（2 项可选 runtime skip）。源码绑定为当时 dirty 候选清单 `a9d5138ce7016bda4d49f0f51cb67fff901ec564e4d1f65d00943982126c5f1d`，不冒称是随后 clean commit 的实跑收据；之后仅有说明文档修改。新增测试核验显著回退和 A/A 漂移只进入报告、篡改 raw 被拒绝、旧判定保留、路径边界，以及 1,200 文件的逐字打包还原。工作流 YAML 解析、46 文档/230 本地链接和暂存差异检查 PASS；远端运行另行验收。

PR 回读 OPEN/head `2a78bdd`，实际 [CI 38213137585](https://github.com/erthoaers/casxi-cas/actions/runs/38213137585) / job `114691635147` 于 `06:34:20Z` 开始，当前只确认准备阶段成功并在预编译；没有手动重跑旧 strict。4 个小输入/原件及哈希检查点保存在组件 `artifacts/ci-reporting-20261012-01`，`checkpoint-01.json` SHA-256 `b88f0ec1b92fd9f9eb7710777ebcc25f5d4be2d5934a5cc18a6d779c61e8a6e0`。本轮尚未合并、部署 reader 或打 tag。新 CI 运行时不在 wrk-01 做原件扫描；旧 `38169945173` 完整原件恢复、独立审阅及 P05/P06 的完成判断继续开放。

## 新版观察 CI 实跑与原件复算

2026-10-12 UTC，PR #5 的 `38213137585` / attempt 1 / job `114691635147` 于 `06:58:08Z` SUCCESS；job 从 `06:34:19Z` 共 1,429 秒（23 分 49 秒）。预编译 17 分 01 秒、功能与测量工具检查 1 分 35 秒、成对采集阶段 4 分 30 秒、报告复算 2 秒、分块打包 17 秒、上传 4 秒。采集阶段实际包括 8 条构建命令共 237.215 秒和 40 个采集进程共 28.685 秒，不能把整个 4 分 30 秒写作纯采样。常规模式为 2 对 A/A、4 对 A/B、每案例每进程 40 样本；38+56 个案例、48 条 collector 命令与 33 条功能命令分别计数。这不是此前 9 小时 46 分全补充画像的同口径重跑。

API 唯一 artifact `11732091192` 为 36,575,297 B，实际下载 SHA-256 `f8869793a95e26bf72dd0e4c176db261f3eddeb4b9197ea34ced7fa8aa1e1002` 与 API digest/size 一致。唯一 gzip-tar 分块、ZIP 集合/CRC、全部 264 个原件/138,321,573 B 的 size/SHA、持久 inventory 和两源 bundle 逐项核对；安全展开仅在 `/private/tmp/casxi-pr5-ci-38213137585-01` 创建一份原件树。独立恢复源码后，baseline 262 文件和 candidate 447 文件分别匹配原树与完整源 SHA map。

PR CI 实际 checkout 为 GitHub 合成提交 `cca8042ce4f3d42fe706147445442ee05da0b140`，并非直接运行 PR head；其父提交精确为 `5e94d46` 与 `2a78bdd`，tree `5f213ff2c302e00ca00de2d772835ab8969ec308` 与 PR head 完全相同。用恢复的 candidate 审计程序重读 raw/功能原件并重新生成报告，JSON 所有字段与 Markdown 逐字相同；report SHA-256 `6dd06212633b40ca0370fe307153a48f62b695659996b00dda0de9df5ca2b6d6`，receipt `5bf67609dd824919d8f850d6d1c885ad51c26dce3ec5de3a35f32e4e75f9555e`。COMPLETE / OBSERVATIONS_RECORDED 与数据完整性 VERIFIED 不给出 release verdict，较高时长比值、A/A 漂移和部分覆盖继续保留。

根 agent 据此记录接受本次 CI 实现修改、可按授权合并；这不是接受 0.3.0 发布，也不是补齐 P05/P06。审阅收据 `ci-change-review.json` SHA-256 `cafd798235cb6435a395d6e7e5a4d3bdf65f97446ee7260e5c5ceb333fd26de9`。23 个小原件/清单/报告共 1,540,640 B 位于组件 `artifacts/ci-reporting-20261012-01/acceptance-01`，COPY-MANIFEST `45645f219ab92be5f9569d83638d90d24e6bdefa09bf381a1e5bdb392450eb99`；大原件 ZIP/展开树留在 tmp，GitHub artifact 有保留期，PVC 原件继续保留，不把该小副本或 tmp 说成完整长期备份。完整 CI 日志 72,724 B/SHA `8acbe51c5e013685b1070eb990c85b70c703d4e9143267845bb77c08c2b786be`；首次 CLI 控制符拒绝输出的零字节文件和 stderr 另行保留，随后按明示选项仅写本地文件成功。

在 runner/队列均空闲后，已按用户授权于 `07:01:00Z` 创建唯一只读 Pod `casxi-recover-38169945173-1` / UID `1e1382b9-8f16-4e72-ae86-4641156229e8`，只挂固定旧 attempt 的 RO subPath，通过 localhost 转发逐字导出并核对原 inventory。该记录时仍在恢复，尚未宣称完整集合/持久化审阅完成；不新启测试或合并触发 main CI 与它争用 wrk-01。冻结候选及 9 组本地测试位于组件 `artifacts/strict-38169945173-recovery-preparation-01`，review SHA `4635d50b194b5fd778227481fa3ce18199d04a4ab20a8568580a095467fbbd0d`，原始执行输出位于 `/private/tmp/casxi-strict-38169945173-terminal-01/recovery-01`。

## 旧 strict 完整回收、主统计复算与 CI 合并

2026-10-12 UTC，固定失败运行 `38169945173/1` 的唯一 RO reader `casxi-recover-38169945173-1` / UID `1e1382b9-8f16-4e72-ae86-4641156229e8` 已于 `07:30:32.109828Z` 按实际 UID 删除并回读 absent，ORIGINALS_RECOVERED / CLEANUP_PASS。PVC/PV 身份和 40 GiB 绑定不变。193,570 个 inventory 成员加四顶层原件，共 193,574 文件 / 9,097,391,613 B，完整集合、逐文件 SHA/size、两 source bundle、独立 HTTP receipt 与本地唯一安全展开一致。gzip 1,695,444,534 B / SHA `4b05945ae839716f47724b53327c0ef94a9684e1c6b5ed497c28e28e1b16b83a`；只导出一次，没有重跑性能或删除原 PVC 证据。

700 个收据/完整哈希清单共 42,738,817 B 已保存至组件 `artifacts/strict-38169945173-recovery-01`，COPY-MANIFEST `4b1f78ddfb2b6b6b3a98d837dc031f04ff19970a03fa2aee5d3dd1821604dd42`，RESULT `274b0ab95623248c96326056bc04d6422228d3ef2161c3b93a39fa8713c08326`。9.10 GB 原始树和唯一 gzip 留在 `/private/tmp/casxi-strict-38169945173-terminal-01/recovery-01`，这里只给出存续与字节完整性结论；tmp 和小清单副本都不是完整长期备份。

候选 442 / 基线 262 源文件从各自 bundle 恢复，与原 commit/tree/完整 SHA map 一致。第一次本机审计在旧 `/home/runner` 源路径失败，原 helper/stdout/stderr 保留；后续只将两个已核验的源码读取根和 Python 启动位置显式映射到本机副本，原 receipt、源码字节和原构建身份不改写。原脚本配本仓 SymPy 1.14.0 实际重算 24 个 work 数学证书；主 raw、原分析全部字段、72 功能命令和 telemetry 复算相等。结果 `27c4d96b1f5b3c78a3dd74de91c98b68d8c10f8fb2aebb95b75e2fe555703781` 为 PRIMARY_ORIGINALS_REPLAYED_WITH_RECORDED_RELOCATION，不是原 Linux 运行时完整重现，更不是补充面板或发布接受。旧 COMPLETE / PENDING_RELEASE_POLICY / INCONCLUSIVE（0 failures / 207 uncertainties）保持。主采集有 4 对 A/A、8 对 A/B、各 200 样本、64 个采集进程和 8 构建命令；72 collector 命令与 72 功能命令分别计数。

新旧提交的全部 218 个 tracked Rust 文件与 Cargo.toml/Cargo.lock（合计 220 项）均相同；该特定集合 manifest 为 `c092a2f4ac87e1f6e855b97b2513f621dcda1aa340e37c2dab3bc7982f690fbf`，不混用先前只选生产目录的 manifest 口径。八个主基准二进制的旧 strict / 新 PR CI SHA 全相同，不由此推定宿主环境相同或全部补充二进制相同。24 个小原件、失败记录及派生报告共 1,204,530 B 保存于组件 `artifacts/strict-38169945173-primary-review-01`，COPY-MANIFEST `5d7d12ba840caf858ff0a6e0d98c3cb98215da054b936d1d16c571d385a634db`。

这次完整原件补齐了实际 advanced 耗时分摊：48,144 个原生进程中 Casxi 20,992 个累计 480.532 s；SymPy 16,512 个 / 8,810.914 s，Sage 4,096 个 / 4,286.355 s，Giac 4,096 个 / 169.769 s，flint-arb 2,448 个 / 887.613 s。四参考引擎共 14,154.651 s（约 3 h 55 min 55 s），这些都是包含启动、IPC、计算和退出的子进程墙钟，不能当纯算法时间。另有 2,624 个分配、1,312 个生命周期，以及 resources/receivers/cancel 各 15 个进程；18 个热点子进程共 17.304 s。原生规范化文件实际 1,390,992 行 block 观测已逐行计数并核 SHA，与本次 plan 对应；它不是完整数学/原始规范化重放。advanced index 的 finished 时间为 `05:01:38.556740Z`，与步骤 21 完成 `05:17:43Z` 的间隔还包含源码检查、汇总、全量 inventory/hash 与序列化，不能把剩余间隔精确归于单一函数。此发现支持把完整参考计时移出日常 CI；不把减少研究覆盖等同于同口径算法加速。

reader 清理和运行器/队列空闲后，重新核 PR #5 精确 head `2a78bdd357797ded28155669cb1d40c4a3530db2`、base `5e94d46` 与实际 CI SUCCESS，按用户既有批准于 `07:32:18Z` 合并为 `main@6778083f29705fd32978454ce23dd09eeeb06aa0`。合并 parents 精确匹配且 tree 与已审 PR 相同。56 个合并/前后回读原件 105,163 B 保存至组件 `artifacts/ci-reporting-20261012-01/merge-01`，COPY-MANIFEST `1f1ae309550138c820c91184cc825f454a83e4714aeeae7ae72be4e496658731`。自然 main CI `38218302827` 于 `07:32:21Z` 创建，attempt 1 / head `6778083`，本检查点仍 IN_PROGRESS；不重复 dispatch，不在它运行时启动附加 wrk-01 负载。本次合并接受的是 CI 实现修改，尚未做 0.3.0 发布决定、打 tag 或发布 crates。


## 新版主分支 CI 的终态和报告复算

2026-10-12 UTC，PR #5 合并触发的 [main CI 38218302827](https://github.com/erthoaers/casxi-cas/actions/runs/38218302827) / attempt 1 / job `114708143234` 已 SUCCESS，实际 source 为 `6778083f29705fd32978454ce23dd09eeeb06aa0`，baseline 保持 `1fb3165`。job 从 `07:32:44Z` 至 `07:56:35Z` 共 1,431 s（23 分 51 秒）。预编译 17 分 03 秒，33 条功能与测量工具检查 1 分 36 秒，成对采集 4 分 30 秒，报告复算 2 秒，分块打包 17 秒，上传 3 秒。collector 的 48 条命令包括八项构建 / 237.095 s 和四十个采集进程 / 28.431 s；2 对 A/A、4 对 A/B、各 40 样本，仍为 38+56 共 94 案例的部分覆盖。相较旧全补充 strict 减少的内容是按需研究范围，不能称为同口径算法加速。

唯一 artifact `11733389142` 为 36,573,391 B，实际 ZIP SHA-256 `13699bb239cd77198d07cdbdc43fb609b110cb61f0169d202801eeb2bcdbc931` 与 API digest/size 相同。唯一分块 SHA `920ee483e6fada990f0690f65d48d94a24009917cee297fec2ebe18a400907b8`；ZIP/分块/全部 tar 成员、原 inventory 与两 source bundle 核对，共 264 文件 / 138,321,331 B。候选 447 / 基线 262 个源文件从原 bundle 恢复，完整 maps 与 Git tree 相同；实际 main 的 parents、PR head tree 也核对一致。恢复的主分支程序重新审核 primary raw/功能并出报告，JSON 全字段和 Markdown 逐字相同：report SHA `936aa6880354e95835903c9fa90e2203e5b2b3b50a9942e94bf62ccd5a2d061d`，receipt SHA `035f72556f129cf159ef839a75b3e735ffb24adcfb446faf7ae721ff9207d3b3`。

本轮 COMPLETE / OBSERVATIONS_RECORDED、原件 VERIFIED 以及 telemetry PASS 均不产生发布判定；主报告实际保留 `dense_rational_8` p50 比值 `1.060791` / 95% 区间 `[1.026976, 1.094493]`，`solve_identity_6` 比值 `1.040213` / 区间 `[1.027201, 1.047626]`，以及全部 A/A、尾部和内存观测。根 agent 据源码、功能和真实报告复算接受 CI 实现已在合并主分支落地，审阅收据 `postmerge-review.json` SHA `d6802f1e308753ddb6d88eb7763e7d102b654b64edbba5f4e969e100cd0d5d44`；未由 CI 绿色推定性能可接受、beta 完成或允许发布。

23 个 API/日志/清单/报告小原件共 1,562,211 B 位于组件 `artifacts/ci-reporting-20261012-01/main-acceptance-01`，COPY-MANIFEST SHA `18ba3767127b0889e3e82e6189c682360479e283c380285c79375fad2f96194a`。完整 job 日志 71,200 B / SHA `f9bbe90459c62408ea3e4f6ac843188ace3ddb6b641660c2883f11190b5baef3`。大原件 ZIP 与唯一展开树暂存在 `/private/tmp/casxi-main-ci-38218302827-01`，GitHub artifact 和原 PVC 有各自保留边界；本次未创建新 reader，也未宣称新 run 已完成 runner 销毁后的独立 PVC proof。旧 strict 完整回收结论保持；其 basic/matrix/advanced 完整审阅、通用参考证书导入与 0.3.0 发布决定仍未完成，未建 tag 或发布 crates。


## 矩阵与 basic/core 原件复算完成

2026-10-12 08:25–09:07 UTC，对已回收 strict `38169945173` / attempt 1 继续审阅；原候选 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`、基线 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9` 和原始文件不变，未重跑性能采集。

矩阵使用原版 exporter 在新的规范实际路径目录重放，避免旧符号链接与实际路径混用。固定 418 输入 / 881,136,425 B 与原 inventory 全集合/SHA 核对；运行 68.138 s，生成新的派生 index，未补造旧缺失 index/manifest。原版审阅器完成 130 成对案例层和 1,576 请求全量面板：6,304 单元中 6,302 MEASURE / 2 TIMEOUT，3,150 对可比较请求层；基线 `guarded-29/det` 两层和原 16 条超时事件保留。31,634 验证行包含 31,372 MATH_VERIFIED、163 RESOURCE_LIMIT、98 STRESS_SEPARATE_NOT_RUN、1 TIMEOUT；2,395 资源限制、480 取消、384 生命周期观测核对一致。历史 paired FAILED / 1 failure / 286 uncertainties 保留：`release-matrix-16/rank__full` p50 比 `1.0873052351017716`，CI `[1.057057526010658, 1.6744627177972897]`；A/A 也有不确定，未建立宿主因果或性能豁免。

矩阵为本地 Fraction/原始记录审核，仅对两个已核验源码读取根显式映射，不冒称活体外部库的完整 Linux 重放。RESULT SHA `cc6031eab631129f27e9237814869277aae89b9d1eb033c7a6f4ebce99fc78df`，派生 index `579f1aa97b969de37b3b5285cb7e6a81df47650e9f3126c08c7ba436423da44d`，根审 `7e81b2d90375b32a0c7d03430a4c364e8bb17d314ec9bb34d787d2042fb1e9cf`。组件稳定 `artifacts/strict-38169945173-matrix-review-01` 共 16 文件 / 11,382,023 B，COPY `b67ee7bd1c4cad9d0c6774a04cd3f8fe06049d18b378c9b6003f52f360a2709c`；大树为 tmp 暂存，PVC 原件保留。

首个只读审阅 Pod `casxi-review-38169945173-1` / UID `d00bd37b-c8c5-4b68-a61b-ed323de1f7f5` 恢复原 442+262 源文件、Linux Python 3.12.3 / GCC 13.3 / SymPy 1.14 等 1,782 包文件。basic/core 在 55.886 / 38.712 s 因审阅器错误停止；advanced 在 895.727 s 因源码预期与实际结果不同停止。Pod 于 `08:41:09.005386Z` actual UID 删除且 absent；12 输出与独立回读收据相同。RESULT `633fb6481e8c7d9749cd53b23612529bf079e63bbb4132fe4964735ea88b7e5f`；稳定 `artifacts/strict-38169945173-supplemental-review-01` 共 903 文件 / 3,600,373 B，COPY `0667a3001639aac1de90450ec6a43dd139160f2e45f112eceae81effebc1c69f`。失败不改写。

basic/core 的问题是归档 JSON 排序后键顺序不同于原 worker 请求顺序，前向 raw 游标因而倒退；等价 JSON 请求也被原字符串比较拒绝。修复只按原 worker/raw 行排序，比较完整解码请求；输入、样本数、数学、计时、重复原行校验保留。组件提交 `d85cef92ca272281679bad945ac5a83a32e10436` 通过 33 功能命令（352 Python tests、2 可选运行时 skip，Rust fmt/Clippy/debug/release/CLI 通过）和五个新增篡改/顺序回归测试；功能收据 `20261012T084524.746766Z/summary.json` SHA `ab19a7a0709e49ab5971a9aafdb65b3f3d4eba54f9037a08897151dab87c0ba0`。已建 [CAS PR #6](https://github.com/erthoaers/casxi-cas/pull/6)，head 回读一致，OPEN 非 draft，初查 checks 尚空，不称 CI PASS。

第二只读 Pod `casxi-review-38169945173-2` / UID `168d9928-b2e6-44e0-8642-ddc11ad64cb4` 只运行 restore/basic/core。固定旧镜像、RO attempt、源码及运行时均核对；原审核源码保持，只有最后一个 replay 命令显式绑定修复工具 SHA `948cc636a28dd7d60d904f322a0ec8577f4473827506f8917c07c14e02e808b6`，不冒称原未修改审阅器通过。三阶段 50.598 / 78.896 / 36.687 s 全 exit 0、进程组观测为空。basic 256 案例层的数学、1,228,800 成对原生观测、81,920 补充原生观测、两来源各 768 分配与各 164 资源记录均复算；core 90 例 / 28,800 原生观测和主收据引用复算。两组 reference failures 为零；basic 保留 INCONCLUSIVE / 0 failures / 676 uncertainties；core 为补充参考，不生成自基线结论。

第二 Pod 于 `08:56:20.637657Z` actual UID 删除且 absent/CLEANUP_PASS。9 输出 / 3,383,009 B 与远端 receipt、二次回读、本地 SHA 全相同；receipt SHA `bac3de87f00b272b21ff2724ac65d505875f25451fab1b5b95629f2498a54773`，RESULT `11c41a553e3f4d19cfb7af2e01adbead19e79d9ab366495c29b503d871820330`，根审 `d0b1733bf112aa3301432e27cc83f6341e0f516a41cc2f4f277975d1d4b6b0c3`。稳定 `artifacts/strict-38169945173-supplemental-review-02` 共 359 文件 / 5,349,231 B，COPY `7d891a77991946440c75964628340bf3ffff66fcfee4577db13a4db7ab0069ea`。没有新性能样本/发布结论；09:00:54Z 前检 CAS 活动 run/Pod/runner 均零后才推 PR 分支，等待自然 CI，不重复 dispatch。

## 高级默认预算与既有扩大预算配对

原 advanced 报告存在声明与结果不符：63 个 numerics/approx 输入、126 个 full/API 层，源码 expected-ok、ordinary / max_work 100000，但原 check 和 1,008 个原生进程样本全为 `ResourceLimit: resource limit exceeded: work units`。producer 将它们改列 boundary 并跳过成功数学验证，因此 COMPLETE/failures[] 不说明普通覆盖完成。其余已核对输入、语义、预算和组别未变。拒绝不等于错误答案，源码声明与实际差异仍须保留。

同一固定输入已预声明 `_expanded` / expanded_budget / 500000000 配对。上述 63 输入的所有配对原件核对后，126 层 / 1,008 原生进程均报告 ok/converged，各自八批 work 恒定，总范围 102,339–4,270,141；除 ID、预算、分层外全部源字段一致。精度层数为 64 bit 30，128/256/512 bit 各 32。本次没有提高预算重新运行；现存配对提供默认预算不足的直接证据，但此检查不独立证明包围区间，也不消除默认 expected-ok 失败。

拒绝核对 SHA `c97d0568453a137597bd9956be67eb61667032e60a4540c499bae35e6d3a0c02`、源码差异 `b6400169a6bdc23f144749ce7680d444042a830b489cb1922cc48d1702ec98ec`；新增配对结果 `e9acfc6df9f05fb8c479a08236d7ebcfb7693374f96a74378c3e6190362eee00`，helper `b8bef0c13a2b447bd04b63e96847ec7e53ea2b975adfffea804b9c11991aa343`，绑定旧 advanced index `a20c8ed96b3f3ec0ede28c371100204c3a4eb7c540d7e14d90424a3728e98e8c`。配对结果及原源码引用已封存在组件 `artifacts/strict-38169945173-budget-pair-review-01`，5 文件 / 339,910 B，COPY `9c093a96522cb1edddc1d3c9b879ea1082da6e04445d6214cf39b7c87d7d781f`。高级完整数学/raw/统计/资源审阅仍未完成；下一步分别输出固定声明、实际结果与审阅发现，不修改旧原件或停用运行时/数学检查以取得旧自动资格。P05/P06 与发布审阅保持开放。


## 审阅器修复合并与新主分支运行

2026-10-12 UTC，[CAS PR #6](https://github.com/erthoaers/casxi-cas/pull/6) 的 [CI 38227406906](https://github.com/erthoaers/casxi-cas/actions/runs/38227406906) / attempt 1 / job `114738196537` 于 `09:27:26Z` SUCCESS，从 `09:03:39Z` 共 23 分 47 秒。精确 head `d85cef92ca272281679bad945ac5a83a32e10436`，合成测试提交 `d5d4cf22a13515ecb77b05f93ab5d35630089fbf`，tree `2604985a5aea9fb3a2b293067827d29684a24e27` 与已审 PR head 相同。新修改只涉及审阅器及其回归测试，不改变计算实现。

唯一 Actions artifact `11737034726` 的 ZIP 36,575,334 B / SHA `cc07de7947c96aecd5a933cc558c0095ff79d7668c4b931901ff6bfe32f88729` 已下载；API 身份、ZIP、分块、264 个原件 / 138,324,368 B、原 inventory 与 bundle 逐项一致。候选 447 / 基线 262 源文件从原 bundle 恢复，完整 map/tree 与合成提交父节点一致。原 JSON 报告所有字段和 Markdown 全文复算相同，report SHA `aad110ee03139f8b1a346a8825e9b9f11af3b7f796c757396caf0b7007c4f0c4`，receipt `fab9201defdcc9244bc7c9f583e5954adc5c8ca9354f60ef78ebadeda04331c9`；33 功能命令、COMPLETE / OBSERVATIONS_RECORDED、原件 VERIFIED、telemetry PASS，未产生发布结论。根接受记录 `eac3f4b601e378586cdf11d7fd7a25a30ec73544bc4a9c021cedbbf6d816d537` 只接受工具修复。前两次日志取回分别因不支持参数及控制字符保护失败，随后允许控制字符且只写本地文件的 API 取回成功；失败收据保留。完整 job 日志 72,969 B / SHA `6e6c428105650071249afdd934cbea1c7e943fb6bd3e0584304fdbe08b23193e`。

按用户既有授权，于 `09:31:18Z` 按精确 head 合并。main `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9` 的 parents 为 `6778083f29705fd32978454ce23dd09eeeb06aa0` 与 `d85cef92ca272281679bad945ac5a83a32e10436`，tree 与已审 PR CI 相同；远端 API 与本地 fetch 核对一致。自然 [main CI 38230430941](https://github.com/erthoaers/casxi-cas/actions/runs/38230430941) 于 `09:31:21Z` 创建，job `114748270259` 从 `09:31:44Z` 开始；09:42 UTC 回读正在正确性预编译，仍 IN_PROGRESS。本轮没有手动 dispatch，没有与它并发启动 wrk-01 审阅容器。

PR 核验小原件归档组件 `artifacts/profile-replay-fix-20261012-01/pr-acceptance-01`：44 文件 / 1,480,492 B，COPY `8b42d810ae903a2b3bd8520bc21dc836428274a66dc3565df39aaa227cb598f7`；合并原件 `merge-01`：15 文件 / 124,653 B，COPY `e941ac7ee8135e17b034b7ccb33391757573feda3aa22b07eb8e32960a3429bb`。完整 ZIP 和唯一展开仍在 `/private/tmp/casxi-profile-replay-fix-pr-01/terminal-01`，临时目录和小副本不构成完整长期备份。本次合并不授予 0.3.0 发布资格，旧失败与性能观测保持。

## 高级观测审阅候选冻结

为落实测试输出事实、发布另行审阅的用户约定，从旧审阅器 SHA `49764c9f12ebb32f39bb1af2f13b821b7ec8504697789db7784b6bbc17843566` 派生 advanced 专用观测审阅器 `d0b51e6aa3a277910e62055b19901390f9174d59d451058366d094648ed9eec1`。源码 expected outcome、proposed partition、实际 outcome 与记录 partition 均逐项输出；默认预算的 126 个差异继续作为发现保留，不改写原件或重新分层。历史最小成功计数输出实际/目标及比较值，不产生自动发布准入。整个原始文件 map、源码/编译器/引擎身份、计时坐标及 blocks、数学证书、资源/取消/生命周期与热点 Callgrind 检查继续保留；原 `release_profile_replay.py` 未修改，仍要求原 Linux Python、包文件与活体外部工具身份一致。

总期限 7,200 s，恢复 900 s、高级审阅 4,800 s，清理保留 90 s；每次调用受阶段及总剩余量限制。候选 Pod `casxi-review-38169945173-3` 只挂旧 attempt 的固定只读 subPath，保持原 9bb 镜像、UID/GID 1001、2 CPU / 8 GiB、2 GiB 工作 scratch、无 token/特权/fsGroup、只读根与隔离网络。实际 UID 清理与输出独立收据核对沿用已审路径。期限不是完成预测，进程组终止观察不覆盖任意 setsid 脱离。

本地 13 项候选/安全检查首次 12 PASS，1 项仅因沙箱禁止 localhost bind 而 ERROR；仅该失败项在受限本机 loopback 授权下重试 PASS，初始失败保留，不称完整套件重跑。测试覆盖声明差异保留、输入/语义/预算篡改、所有非入口 AST 不变、反向补丁恢复旧源码，以及实际 payload 与 server 输入列表一致。根本地审阅 `REVIEW.json` SHA `d27de2af3eaad3b7fb09705afabe74624a355d0986b31b4174814e56fd0f7ccb` 仅为 PREPARED_NOT_RUN；七个运行输入与 Pod SHA 已冻结。21 文件 / 254,336 B 保存于组件 `artifacts/strict-38169945173-advanced-observation-preparation-01`，COPY `53aa89c2a73c549c29c6f02654e23fc6dc666a63a19cd9b09e9c08095ac55595`。

尚未创建此 Pod，未运行完整高级审阅，不把本地窄审写成 Linux 数学/运行时证明。下一步在当前 main CI 结束、核原件与新鲜空闲状态后，按已有临时容器批准执行一次受限审阅；实际失败如实保留。通用参考证书导入仍未实现，P05 最终、P06/T00–T04 和单独发布决定保持开放。


## 审阅器修复后 main 原件核验与高级审阅启动

2026-10-12 UTC，[main CI 38230430941](https://github.com/erthoaers/casxi-cas/actions/runs/38230430941) / attempt 1 / job `114748270259` 于 `09:55:31Z` SUCCESS，实际 job 1,427 s（23 分 47 秒），source 仍为 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9`。预编译 1,021 s、功能检查 95 s、成对采集 270 s、报告 2 s、打包 17 s、上传 3 s。实际 33 功能命令、48 个 collector 命令（8 构建及 40 采集），2 对 A/A、4 对 A/B、各 40 样本；覆盖范围保持日常 94 主案例。

唯一 artifact `11739596593`，ZIP 36,574,289 B / SHA `1cda98106c0f8c3c5dd46ae55fbc1282041c4afa76da31dc23441ed28e70a929`，264 原件 / 138,324,127 B 经 API/ZIP/分块/成员/原 inventory 和源码 bundles 全核。候选 447 / 基线 262 文件全 map/tree 恢复、真实 main 的 parents 与已审 PR tree 核对一致；原 JSON 全字段和 Markdown 全文复算相同，report `a93c2ed0a13512b982fed54f29fc56b7ed528c826ff8958476b219ee1b69d283`，receipt `1424e07d92e97d703efbca14600d06273914aea29b1dfa9eefd9f20a2cb9bf6c`。收据 COMPLETE / OBSERVATIONS_RECORDED，原件 VERIFIED，telemetry PASS；根审阅 `88a4c6b20423c4778ec5f876eca96a5c254f3d35254644092d72d9b160345342` 只接受修复后的 CI。dense_rational_8 的 p50 比为 `1.048961993`、95% 区间 `[1.045900693, 1.076739472]`；solve_identity_6 为 `1.042420470`、区间 `[1.031127136, 1.079012346]`。这些是观测，不改写旧失败或形成发布准入。

旧 strict 与本次 main 的全部 218 Rust 文件和两个 Cargo 文件共 220 项逐 SHA 相同，八个主基准二进制 SHA 也相同；复核同时更正前文误写“220 个 Rust 文件加 Cargo”的数量表述，原等价清单本来包含两个 Cargo 文件，不改变其原 manifest。该等价范围不推广至全部工具、宿主或全部补充运行时。新 main 小原件 56 文件 / 1,678,275 B 保存于组件 `artifacts/profile-replay-fix-20261012-01/main-acceptance-01`，COPY `f5d7886a7ebfed7395eb806ff2f0435872af19083f093e49db2dbed43a2c61c9`；完整 ZIP/唯一展开在 `/private/tmp/casxi-main-ci-38230430941-01`。完整 job 日志 71,432 B / SHA `cca7794fde2589bdd11fb12043e2fd0e0a66daf478494fd4103a5cdcafccb3ae`。未为这次 main 另建 runner 销毁后的 PVC reader，不声称该证明已做；临时目录和小副本仍不是完整长期备份。

`09:59:52Z` 新鲜前检的五类 CAS 队列全部为零、namespace Pods/ER 均为空，wrk-01 Ready 且无 Memory/Disk/PID Pressure；节点仅见常驻服务、未见额外性能/画像作业，原 PVC/PV UID 与 40 GiB 绑定一致。本地临时盘可用 41,013,821,440 B。前检原件在 `/private/tmp/casxi-strict-38169945173-terminal-01/advanced-observation-preflight-01`。随后按已获批准的固定候选执行一次：`casxi-review-38169945173-3` / actual UID `5d8d938c-d98e-4bde-bd02-a31e9c7c6822` 于 `10:00:55Z` 创建，原源码及运行时恢复阶段实际 45.067 s / exit 0；10:02:49Z 回读正在 advanced 阶段。尚未得到完整高级结果或清理完成收据，执行目录 `advanced-observation-execution-01`，不得重复 apply、创建另一 Pod 或并发 dispatch。

协调前一提交 `a105b114abf650b78b78b1088a9d3985148f5e5e` 已本地完成；远端推送在进程启动前被自动审批以本轮外部消息限制拒绝，没有重试。已向用户一次询问是否批准这两份协调记录推送，当前仍待直接答复；此前确认的远端分支和草稿 PR #2 仍为 `df788d910142c6ac56badcd4aa8ff70958d95ece`。此边界不撤销用户已经批准的 CI PR 合并和临时容器操作，原件审阅继续。


## 高级原件审阅完成与 0.3.0 发布决定

2026-10-12 UTC，第三个只读审阅 Pod `casxi-review-38169945173-3` / UID `5d8d938c-d98e-4bde-bd02-a31e9c7c6822` 在 advanced 934.967 s 后因历史“每组两个相邻成功规模”断言停止；10:18:28.135204Z actual UID 删除且 absent，6 个输出与真实退出/清理核对完成。原 selector 只产生 9 组 / 18 profiles；complex、equations、number_fields、real_algebraic、real_sets、systems 六组的 eligible operation/subfamily 都只有一个规模，因此没有入选热点。此缺口不是 profiler 执行失败，后续数学阶段在该次失败中 NOT RUN。850 文件 / 5,123,609 B 已封存组件 `artifacts/strict-38169945173-advanced-observation-execution-01`，COPY `f638c973cdc27f8e4ba60e267f5685ce4e16b5405cae71bf2fb965a48a575e17`，历史失败保留。

后续候选只把热点覆盖断言改为来源绑定的实际/目标报告，保留原 selector、18 份 Callgrind、二进制/答案与所有非热点函数 AST；原输出数学重放器没有改变。本地 11 组观测/热点与 2 组 payload 检查通过；固定 21 文件 / 286,562 B 的准备包 COPY `8ea674230767ed37243cc586ca16a3a5dc7fe0d37585989e1b6b326df78ea74b`，观测工具 SHA `3c476dbab2b4147a47a94647a8389e0a02ca2bbeafa882ee2a3e20298a09fcf6`。10:30:10Z 新鲜前检 CAS 五类队列 / Pods / ER 均零、wrk-01 Ready 无 Pressure、原 PVC/PV 40 GiB 身份不变，才按已有临时容器授权启动第四 Pod。

`casxi-review-38169945173-4` / UID `30430e55-488c-4b91-ad8b-da761df35b86` 于 10:30:26Z 创建，原源码/运行时恢复 45.073 s，高级审阅 1,032.418 s；两阶段 exit 0 且进程组观察终止。旧 442 / 262 源文件 maps/tree 与原 Linux Python 3.12.3 / SymPy 1.14、外部编译器/引擎身份核验保留。未修改的原输出重放器完成 2,624 案例层 / 2,624 唯一结果、1,390,992 native 观测、7,872 分配、3,936 生命周期和 615 资源行；reference failures 为零，600 次取消均在运行中观察，原报告的分批统计与 18 份热点也已核对。63 个默认预算请求 / 126 层 expected-ok 与 ResourceLimit 差异原样输出，既有扩大预算配对的数值包围/原始答案此次进入完整数学重放，不是调高预算另跑一次。

报告是 OBSERVATIONS_RECORDED / raw_audited=true，paired=false，外部性能 context_only，没有发布判定。advanced report SHA `c68edb31122285c398cee743bbf3e2f9429c086661e20dcc2760ae9cf05e73bc`；六个输出共 26,727,955 B 与独立 receipt 全 SHA/字节相同，receipt `02ce026b84db6e30b9ee9d9180fe3b5962bcbed398c8b762da2736b832c5362b`。Pod 于 10:49:37.987981Z 按实际 UID 删除并确认 absent，PVC/PV 原 UID 和 40 GiB 绑定保持。根审核 SHA `7d6350b6278b423d74ad736e0afe6e4648f217835e00cb43e784f8ec731e7e65`；912 文件 / 32,252,671 B 保存于组件 `artifacts/strict-38169945173-advanced-observation-execution-02`，COPY `2c53725d0fbf1d0c6447c27a18343771f724d6433472c6c86a8efb8a1e6fedcb`。没有本任务存活审阅容器，也没有新性能 dispatch。

用户随后明确表示约 4%–6% 的变化不应卡得如此严格。根 agent 接受该发布取舍：main `dense_rational_8` p50 +4.896% / +1.5315 μs，`dense_rational_32` +5.901% / +29.33925 μs，`solve_identity_6` +4.242% / +1.02725 μs；部分区间排除 1，因此不把全部变化断言为随机噪声，但小幅变化本身不阻断。旧矩阵 rank full +8.731% / +2.23925 μs 及宽区间也明确接受；旧 primary/basic/matrix 和新 main 面板的等案例 p50 中位比依次约 0.99908 / 1.02423 / 0.99673 / 1.00119，只是描述，不是总体加权加速率。根细化 8 与 session 8 的本轮比值约 0.32811 / 0.59020；不拿它们相减抵消控制项，也不追加采样追求零回退。10 文件 / 492,326 B 的摘要与取舍保存在 `artifacts/release-observation-summary-20261012-01`，COPY `ed66f7a52b772d69235bca57090ad8132550b0a061d4c5601c8ae24420b40a74`。

根 agent 在 CI 之外形成单独发布决定 **QUALIFY**：精确候选 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9`、tree `2604985a5aea9fb3a2b293067827d29684a24e27`、自身基线 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`，21 项原件/审阅输入逐 SHA 绑定。发布 JSON SHA `e931fc736535a76800cb7a12384e81a88e67174597b66fe382c621eb1e407953`，保存于 `artifacts/release-review-0.3.0-20261012-01`（11 文件 / 100,421 B，COPY `35d8f4443c3535ef8a60b755c61426bc5535708de02a7e2678e68a907b157c4b`）。本次接受主机功能、基础优化整合及有限范围的进阶基准；六组热点缺口、默认预算拒绝、通用证书导入未实现、新 main 未额外做 PVC reader 均逐项记录接受理由。P05 最终组合审阅完成；P06/T00/T03/T04 对应范围完成，T01/T02 热点与 T05/T06 0.4 优化仍开放，不宣称完整 beta 或设备验收。

按用户已有 0.3.0 发布授权，于 `11:01:15.510902Z` 新建并推送不可变 annotated tag [v0.3.0](https://github.com/erthoaers/casxi-cas/tree/v0.3.0)。tag object `193e3332376ccb7326efea6b6addebef16a318ab`，peeled target 为上述精确 main；操作前后 main 同一，`v0.1.0` / `v0.2.0` 对象和目标未变，push exit 0 且远端回读一致。manifest / lock 为 0.3.0，真实主 CI 的 CLI version 集成测试通过。注释包含审阅 SHA、真实收益/回退与缺口；没有创建 GitHub Release、没有发布 crates。40 个标签操作原件 / 30,046 B 保存在组件 `artifacts/release-tag-0.3.0-20261012-01`，COPY `fe2fc58219f333012248b25c60aeadaa6f858637ae70bc0e6ad2749c18695ce3`，RESULT `2ee1cf107436c19bd7ccc9dc3d57c2746cacc7ebdb72d76b6123a85c05d4ae40`。原 strict FAILURE / NOT_QUALIFIED 与旧统计 FAILED / INCONCLUSIVE 全保留，tag 不把它们改成自动通过。按用户要求停止本条发布接续；协调远端推送仍等待此前批准问题的直接答复，不自动重试。


## 协调记录推送与合并授权

2026-10-12，用户在明确了解三个本地提交和四份协调文档的内容后，直接批准推送并合并 [casxi-build PR #2](https://github.com/erthoaers/casxi-build/pull/2)。先前的自动审批拒绝及未推送检查点保留为当时事实，该授权已解除本次协调记录的待答边界。

合并准备以既有本地 `082b3cfa842405d80438d03c0863d62fdd7f87f2` 和远端 main `2543b0601be189963aa0a231cd1c40f87d516fb1` 为输入。四处文档冲突按职责整合：保留主分支的内核形式化/系统记录、功能工作树恢复入口及 F32–F40 非线性路线图，同时补齐本轮 CAS 生命周期、0.3.0 发布审阅与剩余覆盖限制。当前状态中旧的未发布、审阅未完成和待批准文字同步纠正，原始失败及历史检查点不改写。本次只整合协调仓文档；不修改其他功能工作树或 Linear，不执行新的性能采集。推送、检查和合并的实际结果以该 PR 的远端记录为准。

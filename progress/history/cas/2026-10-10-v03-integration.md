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

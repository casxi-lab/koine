# 0.3.0 功能、性能与候选资格接续

用户明确授权继续完成 0.3.0 剩余工作并使用多个子智能体。此前暂停截至此处结束；旧检查点和结果不覆盖。当前工作 IN PROGRESS，正式候选资格 NOT RUN。

## 固定来源与责任

- 集成从 `main@0e4f810018e6ea60a1ce7d2b78739a52bb8c0f53` 建立 `release/v0.3.0`，工作树 `casxi-cas/v03-integration`。固定功能 `0c5f0c57a8cc0754720cf2e5f0fdacac6dfa9e6f` 已无冲突合入待验证内容；组合验证正在执行，尚未提交。
- P05 独占原 `v02-performance`，从 `a1fd4df` 与 stash `f2cb87a508de477afce1882f8074b2b3e6d96260` 精确恢复；stash 保留。旧分流二进制基于 `6e18830`，没有 P04，先完成原冻结矩阵独立实验；最终功能与优化组合需重新构建、验证与测量。
- P06/T00–T04 在 `v03-beta-performance` / `test/v03-beta-performance` 开发分批语料、完整请求/API、独立分配与参考适配，只交付 beta 基准，不提前算作 0.4 首轮优化。
- 发布门在 `v03-release-gate` / `ci/v03-release-gate` 补充分阶段覆盖和原始证据审核。alpha 仍需实现/功能验收，beta/mature 必须具备相应性能证据；历史统计失败不能由工具改动变为通过。
- 全部新工作树从真实固定源码建立，均沿用 `0.3.0-dev.1`。不移动 `v0.1.0`/`v0.2.0`，不消费 F32–F40 未提交规划。

正式原生测量在同一宿主串行排期，停止并发编译与测试；程序开发可并行。原生/分配/参考各自保存来源和失败，Mac 与 Homelab Linux 不混算。

## main 自动监测回读

[38101640722 / attempt 1](https://github.com/erthoaers/casxi-cas/actions/runs/38101640722) 于 `2026-10-11T01:37:44Z` 结束，head `0e4f810`，workflow SUCCESS；性能仍为 COMPLETE / MONITOR_ONLY，统计 INCONCLUSIVE，0 failures / 132 uncertainties。这是合并自动触发的运行，不是为了替换前次 FAILED 的重试。

本轮独立从原始 JSONL 重新审核，结果与缓存分析完全一致。58 份 CPU 观测健康 PASS；不确定项为 7 项 A/A p50、50 项 A/A p95、22 项 p50 回退界与53 项 p95 回退界。`balanced_sum_256` p50 比值 `0.996254`，p95 比值 `1.015039`、95% 区间 `[1.000127, 1.478259]`；同轮 A/A p95 比值 `1.236411`、区间 `[0.907229, 1.565592]`。上述波动不证明先前失败无效或已经找到原因。

原始文件保存在发布检测工作树 `artifacts/release-ci-validation/homelab-run-38101640722-attempt-1/downloaded-artifact/`，紧凑审计为上层 `result-inspection.json`。性能收据 SHA-256 `5ac38540e8b5db1557f55e7aac3fef51f1495dc16db629657cd0baec3b7fa7bf`。前次 `38100374305` 的 1 failure / 111 uncertainties、`balanced_sum_256` p95 比值 1.336805 继续保留在 [CI 记录](2026-10-10-release-lifecycle-and-ci.md)，本轮没有取得 RC 资格。

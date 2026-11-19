# 当前性能优化归属 0.3.0

日期：2026-10-10（America/Los_Angeles）。协调起点 `abf33c589d0589f8f3f416a9e14714fb728ab3b3`。用户明确：当前性能优化应作为 0.3.0 的改动，0.2.0 已冻结。本记录修正交付归属，保留 [P04 验收与 P05 暂停](2026-10-10-p04-p05-completion.md) 的全部原始身份、成绩与限制。

## 冻结点与独立主线

| 身份 | 固定来源与解释 |
| --- | --- |
| 冻结 0.2.0 | CAS `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`；本地 main 保持此提交，本次不移动或覆盖 |
| 0.3 功能定义 | 协调 `dc2ec7f72131129c3657c9ad6879ddd3e4c74491` 的 `plans/cas-versions.md`：cas/F24–F31 属于矩阵与线性代数阶段，目标 0.3.0、开发包 0.3.0-dev.1 |
| 后续功能检查点 | 协调 `93cc0f3e0fbb6829588ec7910a8d09d8f4eb131b` 登记 CAS `0c5f0c57a8cc0754720cf2e5f0fdacac6dfa9e6f`；本次只读核对，不合入该分支，也不消费功能协调工作树的未提交规划 |
| 已采用性能源码 | `988dc2d1a6ad14c47e04ac1dcc63d4585db849e5`，位于冻结功能点之上；包括此前行列式消元、P03 限定移植与 P04 端点复用，具体测量范围仍按各原验收记录 |
| 本次版本提交 | `a1fd4df86f180c4e52964c5c8f9394e5f9684321`，开发包 0.3.0-dev.1；父提交为 988dc2d，仅修改 manifest、lock 中本包版本、README 示例及 CLI 测试的四处版本字符串 |

此前性能分支构建曾报告包号 0.2.0，这一原始事实不改写；相关未合入改动不属于冻结 0.2.0 的内容。现归入 0.3.0 的开发交付，也不据此宣称完整 0.3.0 已整合、发布或取得同样的性能。

## 本地交付与证据

源码工作树继续使用 `projects/calculator/worktrees/casxi-cas/v02-performance`，避免使旧收据路径失效；新开发分支为 `perf/v03-optimization`，旧 `perf/v02-coverage` 保留在 988dc2d。目录名和 `artifacts/v02-*` 是历史定位，不是新交付版本的定义。

原始输出位于该 CAS 工作树的 `artifacts/version-0.3-performance/`：`before.json` 固定操作前的引用、stash 与历史证据摘要；版本回归和绑定结果见 `validation.log`、`identity.json`。本次验证范围：

- 28 步标准功能回归 PASS，包含格式、Clippy、debug/release 各 308 项 Rust 测试、54 项 Python 测试、两种构建的 CLI 与矩阵 PTY；debug/release 均输出 `casxi-cas 0.3.0-dev.1`。源码共 290 文件，清单摘要 `c48feb6a8a68cc4450bbcc5c239f940deb6daf78f8d11a7931834c0b07523913`；收据 `artifacts/validation/20261010T215614.903784Z/summary.json`。
- 数学实现、依赖版本和性能测量工具不变；没有新增原生计时、参考库比较或全组合性能验收。原有 50 步参考验证和 P04 测量仍绑定其历史源码，不能改成新二进制的测试记录。
- 操作前后核对六份历史源/决策/统计/P05 检查点的 SHA-256、冻结 main、旧性能分支及 P05 stash；摘要保持一致。

## 完成边界与接续

P04 仍为 COMPLETE / QUALIFIED，已接受的工程取舍及 65 项紧 work 新增拒绝、局部 API/p95 回退继续保留。P05 仍为 IN PROGRESS / QUALIFIED 且暂停，stash `f2cb87a508de477afce1882f8074b2b3e6d96260` 保持原样；P06 为 PLANNED / NOT RUN。本次版本修正不恢复性能实验。

功能与性能虽然均使用 0.3.0-dev.1，但仍是独立提交；后续需要明确整合点、处理共享路径变化、完成新旧数学/资源回归并建立新组合基线。旧性能收益不跨功能提交沿用。本次只作本地提交，没有推送、发布、创建标签、更新消费方锁定或同步 Linear。

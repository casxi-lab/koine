# 2026-10-10 CAS 大阶段版本实际切换

用户批准切换后，以功能主线已完成的原 0.5.0 为起点，落实此前 [版本计划](../../../plans/archive/cas-versions.md) 和 [F/P 映射](../../../plans/cas-id-migration.md)。此次是包身份与协调入口切换，不增加算法或重跑性能实验。

## 固定身份与变更

| 项目 | 身份与范围 |
| --- | --- |
| 原功能提交 | `dfe60be1997c74572d4622a8acd93c26a51c4f46`，原包 0.5.0；[功能验收](2026-10-10-advanced-functions-v05.md) 与 [源码同步](2026-10-10-v05-main-publication.md) 保留 |
| 新包提交 | `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`，新包 **0.2.0**；本地 `main` 与 `feat/algebra-advancement` 同指本提交 |
| 编号规划 | `86deaedab66046341a9fe590fdb58e72eb6687b3`；原 0.1–0.4 合并映射新 0.1，原 0.5 整体映射新 0.2，不预占 0.3 以后版本 |
| 最新功能状态 | 协调 `d73e2c6df12179bad496e3f6a75094e7c294d563`；F00–F23 均在声明范围 COMPLETE / PASS，新增的 [用户函数验收](2026-10-10-user-functions.md) 和综合验收已接入新入口 |
| 性能基线 | `7e08e1d7aa4e356e1bf6a4c3e3c1e810e115f365` / 原 0.4.0 继续冻结；其父功能基点为 `5153ed4`，不与新包混为同一测量对象 |

组件仅修改 `Cargo.toml`、`Cargo.lock`、CLI 版本断言和 README 的版本查询示例，共四个文件。数学 `src/`、依赖锁定内容、语料、算法和参考工具均不变。`--version` 由 Cargo 包版本生成，debug/release 均输出 `casxi-cas 0.2.0`。当前 System 没有 CAS Cargo 依赖或 submodule 消费锁需要切换；历史性能工作树不改号或重新构建。

协调整合消费两条已提交分支，功能的 101 行里程碑/任务状态与 `d73e2c6` 一一对应；P 主线的原成绩和全部既有 CAS 历史文件字节不变。新导入的三份功能/源码同步收据与来源字节一致。System 文档按既有 main 保留，不消费正在进行的系统实现。四处协调冲突按唯一事实归属解决：使用 F/P 计划、组合工作区入口，并以各自最新源更新状态。

## 切换验证

完整功能入口 `.venv/bin/python scripts/validate.py --functional-only`：**28 步 PASS**。包括本地链接、夹具生成、Python 工具、格式、普通及插桩 Clippy、debug/release Rust、真实 PTY；未运行 timing benchmarks。

| 验证项 | 结果 |
| --- | --- |
| Rust | debug/release 各 283 项 PASS |
| 真实终端 | debug/release 均 PASS，包含预期错误与恢复 |
| 版本 | manifest、lock、两个 CLI 及既有版本断言一致为 0.2.0 |
| 源码绑定 | 262 文件验证前后不变，暂存与最终提交逐文件匹配；相对原验收仅上述四个文件不同 |
| 依赖 | lock 的全部第三方包与原提交一致 |
| 主收据 | `artifacts/validation/20261010T102307.817755Z/summary.json` |
| 收据 SHA-256 | `bf59704a4527cc38e5b851ecc9ff26360a7257b1540d510efd08550c485df3fa` |
| 源清单 SHA-256 | `cb0b27f4154a973b50ea6a967f4c531df7852faeb9ea9028c569ba5a67a01344` |
| debug 二进制 SHA-256 | `00f2ae9a410e62dfb6fc5eb385affe84370dde3ffba48a831f324df79962df89` |
| release 二进制 SHA-256 | `1c73698cb5e3d7169a1dba759be77d4a85d9854fa50f8f38e60eff71f212c899` |
| 绑定审计 | 实现工作树的 `artifacts/version-cutover-20261010.json` |

原 50 步全参考验收的 262 个源文件在切换前逐一匹配原提交，收据摘要 `08d9a8477a06afaba092693efb0e13d5e4b0cbbc269dbeff880021936c086aea` 保持；其 11 套独立参考属于原制品证据，本次未重跑，也不冒充新版本的重新对比成绩。新的切换收据另存，不覆盖原文件。

协调文档与 F/P 校验通过；31 个里程碑、123 个任务和完整历史别名保持，16 项校验器测试通过。本地主线与功能/性能协调入口统一消费本次整合；未推送、创建标签/GitHub Release 或同步 Linear。历史包号、提交、标签和收据不改写，当前使用位置见 [CAS 项目](../../archive/cas.md) 与 [工作区](../../../../progress/WORKSPACE.md)。

后续在同一 0.2 阶段迭代。P04/P05/P06 在明确的新功能提交上分别冻结新基线、整合已采用优化并验证组合；以前的 p50/p95、分配和取消收益不能由改号直接推广。系统接入、硬隔离、并行与设备资格仍按各自范围验收。

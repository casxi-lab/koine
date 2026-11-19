# 引擎传递依赖的许可输入补充核验

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `70697908caa09f752923d3279b609f5b8da51c95`，分支 `feat/runtime-foundations`。本批次关闭 M14/T00、E07 中七个包的明确材料来源缺口；不关闭完整许可、PAL、测试与运行语义审计。没有合并、推送或 Linear 修改。

## 输入与验证

对既定 leantar 71 包／128 边、70 个 registry 包复核。七个包不含传统名称的许可文件：`r-efi` 的实际文本在发布包 `AUTHORS`；`wasip2`、`wasip3` 和四个 wasm-tools 包通过发布包内 VCS 记录绑定确切上游提交，再核对该提交的原始 Cargo 清单与发布包 `Cargo.toml.orig` 字节一致，补充三份固定许可文本。

版本化清单绑定名称／版本、源码包校验和、声明表达式、VCS 记录、上游提交、路径、文件长度及 SHA-256。校验器拒绝缺失或重复包、错误修订、错配原始清单、不完整文本集合、缓存逃逸、冲突身份、尺寸或哈希变化。材料存于独立缓存，原始 vendor 与 Cargo 校验和不变，不运行上游代码。

实际审计 `artifacts/engine-library-audit/20261012T053936.716293Z/summary.json` PASS，SHA-256 `c2b30efb3dbc47090677ab1c280ac85bc6a1284d959ddb0f0d920c0d53f00fe9`。原始文件名缺口保留 7，补充材料包数 7，明确输入缺口 0。`target_execution=NOT_RUN`、`license_review=REQUIRED_BEFORE_DISTRIBUTION`；本批次没有重新执行 Cargo 平台解析，旧三平台配置视图仍读原收据。

10 项引擎测试、5 项共享依赖工具测试及 307 个本地文档链接通过，空白检查通过。聚合收据 `artifacts/engine-notice-validation/20261012T054609.953283Z/summary.json`，SHA-256 `91731b92ddac1437fb3e60cd406c037daeaae69e48cb9a1bf69cc2fa21e95d1a`，completed_checks=PASS、整体 QUALIFIED。相邻 acceptance 核对 837 个已提交文件与冻结输入一致、工作区干净，SHA-256 `e38f4ad1977cc82250680a491c82dfe76baeba859afdcaf5cf6e2fd1813e842d`。

## 边界与后续

文本存在和来源一致不等于逐文件覆盖、许可选择或分发批准。M07/T00、M14/T00、E07 的完整语义／传递配置／目标执行要求继续开放。仅审计工具与文档变化，本批次没有改内核或重新运行模拟、实机；最近运行候选仍见 [本核执行与故障状态](2026-10-11-local-execution-state.md)。后续继续持续内核的每核中断所有权和共享调度前置门。

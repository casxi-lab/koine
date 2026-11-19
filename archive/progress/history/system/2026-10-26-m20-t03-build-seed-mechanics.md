# 2026-10-26：system/M20/T03 build-tool 与 seed 审计校验器采用公共机制并改写测试（T03 第十九批）

- 日期/时区：2026-10-29（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第十八批](2026-10-26-m20-t03-runtime-mechanics.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（PR E 第三组；其后为 lean/partition、llvm/native/glibc-native，最后去掉过渡适配宏）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T123714Z/summary.json`，head `5d7f27634ad68f4dbe520308ac1b569e95ad25fe`，dirty false，10 步退出码 0；完整 Python 主机测试 2,299 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：
  - 校验器提交：build-tool 与 seed 两个审计校验器导出 `RECORD`，`run` 接收它，用共享的 `invocation` 解析各自参数（`--sources`/`--seeds` 与 `--sources`/`--images`），保留各自的 `finish_contract` 回执写法；两者共享的代码（两个校验器、两张常量表与 `records/mod.rs`）改为对冻结输入用 `records::sealed_by` 封印。两张常量表改用共享的 `Tables` 访问器（语义与 panic 消息与原本地副本相同）。本地的 `field`、`NULL`、`is_schema_one`、`BASE`、`CATALOG` 改用共享版本。seed 测试直接调用 `run` 处改为传入记录。
  - 测试提交：两份 hub 绑定的测试改写到测试支持层，Texinfo 的 `work/` 输入改用 `work_input()`；每个拒绝断言目标规则的消息，旧测试名全部保留。测试数由 96 项变为 78 项加 102 个生成用例。
  - hub 重绑两个校验器与两张常量表（`local_inputs` 17–20）及两个测试（21、22），与设计预计一致；不重封、不动投影。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-build-seed-mechanics`，从 `main@699627f` 派生，提交 `441a8a5`（校验器）＋ `5d7f276`（测试），PR #49 按授权在检查通过后由代理合入 `main@a6b44273c22892838a286ea6cb90f6909a44d064`；casxi-build `docs/system-m20-t03-build-seed-mechanics`。

## 代理决定（本批）

- 校验器提交第一次编译失败：build 除 `field` 外还有两处直接使用本地的 `NULL`。改为导入 `records` 中同一个公开值后 amend（未推送），hub `/17` 随之重绑。
- 测试改写工作流中两个 agent 因会话额度用尽失败，额度重置后续跑，已完成的部分直接复用缓存。
- `libgc_no_means_bundled_dependency_not_compiler_intrinsics` 保留旧变异：它在专门的 `no` 规则之前就被“必需标志”规则拒绝，消息片段按实际触发的规则书写，并在 PR 中写明。

## 验证

- 校验器提交后，用未改动的旧测试作为参照：全部测试通过。两个记录全部四种模式、非法参数运行及 hub 回执，与 G0 基线相比所有结果字段一致，仅被编辑文件的摘要与字节数以及 build 回执的 `verifier_sha256` 不同；用法输出不变。
- 测试提交后：runtime 测试由 1,117 项增至 1,216 项；回执仅测试文件与 hub 清单摘要不同。
- `cargo xtask check --skip-python` PASS：收据见上；完整 Python 主机测试日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/prE3-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续批次：lean/partition（engine 绑定）、llvm/native/glibc-native（两次重封），最后清理。
- 回退：两个提交，回退恢复本地助手、常量表访问器与原测试。

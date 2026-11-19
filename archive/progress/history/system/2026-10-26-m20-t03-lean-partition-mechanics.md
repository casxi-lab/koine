# 2026-10-26：system/M20/T03 Lean PAL 与 stdlib 分区校验器采用公共机制并改写测试（T03 第二十批）

- 日期/时区：2026-10-29（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第十九批](2026-10-26-m20-t03-build-seed-mechanics.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（PR E 第四组；其后为 llvm/native/glibc-native 并去掉过渡适配宏，最后清理）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T175854Z/summary.json`，head `3cb10534bee6105c88e096b850d9cb39d2f1ab91`，dirty false，10 步退出码 0；完整 Python 主机测试 2,299 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：
  - 校验器提交：Lean PAL 审计与 CPython stdlib 分区两个校验器导出 `RECORD`，`run` 接收它，用共享的 `invocation`、`read_json` 与加载代码封印；Lean 的封印覆盖校验器、三个子模块与 `records/mod.rs`。分区校验器的夹具与说明改为具名常量（`FIXTURE`、`GUIDE`），不再按下标引用。Lean 常量表改用共享的 `Tables` 访问器；原访问器在集合中静默丢弃非字符串，共享版本拒绝它们，脚本核对 Lean 按集合读取的 36 张表全为字符串，唯一含非字符串的 `CC_COMPILER_RANGES` 按普通表读取，因此行为不变。两者的本地 `field`/`is_schema_one` 改用共享版本；失败回执、消息与检查顺序不变。
  - 测试提交：两份 engine 绑定的测试改写到测试支持层（类型化 JSON 路径、夹具与临时树、`Tar` 合成归档，`receipts`/`boundaries`/`properties` 模块）。Lean 的 18 个 `rejected!` 块（341 个用例）改为同名同序的 `rejections!` 组，每个拒绝断言目标规则的消息，评审把每个 Lean 消息片段对照原 Python 校验器重放过；旧测试名全部保留，`Box::leak` 去掉。
  - engine 契约重绑 Lean 校验器、Lean 常量表、分区校验器及两个测试，与设计预计一致；不重封、不动投影与其他清单。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-lean-partition-mechanics`，从 `main@a6b4427` 派生，提交 `a6e7140`（校验器）＋ `3cb1053`（测试），PR #50 按授权在检查通过后由代理合入 `main@38ce539`；casxi-build `docs/system-m20-t03-lean-partition-mechanics`。

## 代理决定（本批）

- `Tables::strings` 比原 Lean 访问器更严格；先以脚本证明所有按集合读取的表只含字符串，再替换，没有放宽共享访问器。
- Lean 测试评审 agent 因会话额度用尽中断一次，额度重置后续跑，已完成的部分直接复用缓存。

## 验证

- 校验器提交后，用未改动的旧测试作为参照：全部测试通过。Lean 默认、分区默认与 `--sources`、非法参数运行及 engine 契约的回执与前批相比仅被编辑文件与重绑清单的摘要不同；用法输出不变。
- 测试提交后：runtime 测试由 1,216 项增至 1,309 项；回执仅测试文件与 engine 清单摘要不同。
- `cargo xtask check --skip-python` PASS：收据见上；完整 Python 主机测试日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/prE4-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续批次：llvm/native/glibc-native（两次重封，并删除过渡适配宏 `adapted!`），最后清理。
- 回退：两个提交，回退恢复本地助手、常量表访问器与原测试。

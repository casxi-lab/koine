# 2026-10-26：system/M20/T03 glibc 契约校验器采用公共机制并改写测试（T03 第十七批）

- 日期/时区：2026-10-29（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第十六批](2026-10-26-m20-t03-concurrency.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（PR E 第一组；其余组为 stub/go/rust-unix、build/seed、lean/partition、llvm/native/glibc-native，最后去掉过渡适配宏）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T083112Z/summary.json`，head `459368511e5693992df2436f86b2bfec6a969572`，dirty false，10 步退出码 0；完整 Python 主机测试 2,299 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：
  - 校验器提交：errno、ioctl、scheduler、stack 四个校验器导出 `RECORD`，`run` 接收它，改用共享的 `invocation`、`read_json` 与已加载代码封印；fixture 文件改用角色常量，不再按 `LOCAL` 下标引用。errno 是最早移植的校验器，改用其余三个已在用的 pin、归档、成员摘要、evidence 与失败回执等共享助手，逐条核对了消息与检查顺序。注册表四行改为 `RECORD`。
  - 测试提交：四份 hub 绑定的测试改写到测试支持层（`Subject`、`Fixture`、`reseal`、`members`、类型化 JSON 路径、按 id 或名称选行），分 `receipts`/`boundaries` 模块。每个拒绝断言目标规则的消息，原 14 处裸 `is_err()` 全部去掉，旧测试名全部保留。测试数由 30 项变为 24 项加 54 个生成用例。
  - hub 重绑四个校验器（`local_inputs` 67、75、82、102）与四个测试（68、76、83、103），与设计预计一致；不重封、不动投影。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-glibc-mechanics`，从 `main@dd85444` 派生，提交 `47e7ea2`（校验器）＋ `4593685`（测试），PR #47 按授权在检查通过后由代理合入 `main@f21b9aa7de382fb266e582e4f8b221f38413cad8`；casxi-build `docs/system-m20-t03-glibc-mechanics`。

## 代理决定（本批）

- 设计把每组测试分为“保持测试清单”和“重组清单”两个提交。本批合为一个提交（与 PR C 试点相同），使 hub 对每个测试文件只重绑一次、少排一轮锁队列；新旧测试的对照表写在 PR 中。
- 四份测试由工作流起草，每份再由独立 agent 核对，未发现正确性问题。每条消息片段都沿校验器的检查顺序推导，并用 Python 镜像复核；首次编译即全部通过。
- 被弹出的行改用 `remove_at(ptr![…, Step::Last])`，使空数组时变异不会悄悄失效。errno 的 Python fixture 测试仍调用仓库的 `qualify.py`，改为经参数传入运行器路径与命名空间，并断言每次拒绝的具体消息。

## 验证

- 校验器提交后，用未改动的旧测试作为参照：全部测试通过；四个记录的默认、`--sources` 与非法参数运行及 hub 回执，与此前的运行相比仅被编辑文件的摘要不同，用法输出不变。
- 测试提交后：runtime 测试由 941 项增至 989 项；回执与校验器提交时相比仅测试文件与 hub 清单摘要不同。
- `cargo xtask check --skip-python` PASS：收据见上；完整 Python 主机测试日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/prE1-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续批次：E 其余各组，按同样的“校验器提交 → 旧测试参照 → 测试提交”方式推进。
- 回退：两个提交，回退恢复各校验器自有的入口与封印代码及原测试。

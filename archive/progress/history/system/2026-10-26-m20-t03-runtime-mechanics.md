# 2026-10-26：system/M20/T03 stub、Go 与 rust-unix 校验器采用公共机制并改写测试（T03 第十八批）

- 日期/时区：2026-10-29（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第十七批](2026-10-26-m20-t03-glibc-mechanics.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（PR E 第二组；其后为 build/seed、lean/partition、llvm/native/glibc-native，最后去掉过渡适配宏）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T104528Z/summary.json`，head `25ef7c3fffec51df2f2299d3203d6881b4cf3d4a`，dirty false，10 步退出码 0；完整 Python 主机测试 2,299 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：
  - 校验器提交：glibc stub dispositions、Go native configuration、Go bootstrap selection 与 rust-unix conditions 四个校验器导出 `RECORD`，`run` 接收它，改用共享的 `invocation`、`read_json` 与已加载代码封印；本地输入改为具名常量。各自带输入快照的失败回执、全部消息与检查顺序不变。注册表四行改为 `RECORD`。
  - 测试提交：四份 hub 绑定的测试改写到测试支持层（`Subject`、`Fixture`、`install_archive`/`repin`、类型化 JSON 路径，分 `receipts`/`boundaries`/`properties` 模块）；每个拒绝断言目标规则的消息，旧测试名全部保留。测试数由 49 项变为 48 项加 125 个生成用例。两处“父清单无关改动”原本把父义务状态设为它已有的值，什么也没测；现改为真正修改，并要求记录仍接受该改动。
  - hub 重绑四个校验器（`local_inputs` 29、45、49、53）与四个测试（30、46、50、54），与设计预计一致；不重封、不动投影。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-runtime-mechanics`，从 `main@f21b9aa` 派生，提交 `20aeaf6`（校验器）＋ `25ef7c3`（测试），PR #48 按授权在检查通过后由代理合入 `main@699627fd25a8b8caebd7d08299abfd775be277c9`；casxi-build `docs/system-m20-t03-runtime-mechanics`。

## 代理决定（本批）

- 与第十七批相同，每组的两个测试提交合为一个，使 hub 只重绑一次。
- 四份测试由工作流起草，每份都由独立 agent 核对。所有消息片段沿校验器检查顺序推导，并用 Python 镜像复核；首次编译即全部通过。
- 校验器提交第一次因标题 76 字符被仓库的 commit-msg 钩子拒绝（上限 72）。检查是在同样的暂存内容上跑的，改短标题后补提交。

## 验证

- 校验器提交后，用未改动的旧测试作为参照：全部测试通过；各记录默认、`--sources` 与非法参数运行及 hub 回执，与此前的运行相比仅被编辑文件的摘要和 hub 清单摘要不同（go-native 把 hub 清单作为输入读取）；用法输出不变。
- 测试提交后：runtime 测试由 989 项增至 1,117 项；回执仅测试文件与 hub 清单摘要不同。
- `cargo xtask check --skip-python` PASS：收据见上；完整 Python 主机测试日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/prE2-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续批次：build/seed（常量表改用共享 `Tables`，去掉与 BASE 重复的助手）、lean/partition、llvm/native/glibc-native（两次重封），最后清理。
- 回退：两个提交，回退恢复各校验器自有的入口与封印代码及原测试。

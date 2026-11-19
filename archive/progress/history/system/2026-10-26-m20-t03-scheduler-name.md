# 2026-10-26：system/M20/T03 调度器契约校验器改名与单记录命名规则（T03 第十五批）

- 日期/时区：2026-10-29（America/Los_Angeles 2026-10-28 晚）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第十四批](2026-10-26-m20-t03-test-support.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（设计中的 A6，用户 2026-10-29 确认 Q4 改名；PR D 与 E 在后续批次）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T073425Z/summary.json`，head `9a121e9cc26919e586784ce80b0b122ac75a4ff8`，dirty false，10 步退出码 0；调度器默认、`--sources` 与非法参数运行及 hub 默认运行的回执与前批一致，仅改名路径和被移动、被编辑文件的摘要不同；完整 Python 主机测试 2,317 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：
  - `runtime/glibc-scheduler-contract` 的校验器和宿主测试此前是唯一不按记录命名的一对（`glibc_scheduler_abi`），现改为 `glibc_scheduler_contract.rs`。以下各处随之更新：校验器的本地路径与自封印、注册表行、模块声明、hub 常量表、记录 README、迁移表和记录索引。
  - `cargo xtask docs check` 新增规则：单记录校验器须以记录名命名（连字符写作下划线），记录族共享的校验器以族命名。规则有单元测试，并写入 `docs/conventions/testing.md`。
  - hub 契约重绑两个被移动的文件和被编辑的 README，共 `local_inputs` 3 行加 `glibc_scheduler_review/inputs` 2 项，与设计预计一致。不重封、不动投影，调度器清单及其 `REVIEWED` 不变。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-scheduler-name`，从 `main@501907a` 派生，提交 `9a121e9`，PR #45 按用户授权在检查通过后由代理合入 `main@232b499b97d0359a51503cb7beec2e730de51adc`；casxi-build `docs/system-m20-t03-scheduler-name`。

## 代理决定（本批）

- 命名规则放在 `docs.rs` 的记录模块检查里，不放进 `records/mod.rs` 的注册表单元测试。后者属于所有校验器封印的 BASE，改动会使全部回执的 BASE 摘要变化。
- 记录索引只差一处校验器路径，直接手工修改；由门禁中的 `cargo xtask docs check` 核对其与生成结果一致。原定的 `docs index` 任务在锁队列中超时被停，从未运行。

## 验证

- `cargo xtask check --skip-python` PASS：收据见上。
- 完整 Python 主机测试 2,317 项，仅既有 `test_feature_gate` 一项错误，日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/A6-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续批次：D `concurrency_review` 移植（门禁实时校验全部 22 份记录，用户 2026-10-29 确认 Q3），E 其余校验器采用公共机制并改写测试。
- 回退：一个提交，回退恢复旧文件名与 hub 绑定行，并去掉命名规则。

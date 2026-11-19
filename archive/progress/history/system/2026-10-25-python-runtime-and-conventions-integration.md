# 2026-10-25：Python 运行时批次与文档测试约定的 main 集成

- 日期/时区：2026-10-25（America/Los_Angeles）。
- Task / Milestone：无新编号。按用户指令先合入 `work/python-source-bootstrap` 的五个批次，再合入 `work/docs-test-conventions`；M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED，不改变任何已验收范围。
- 工作状态：COMPLETE（两次合入均已回读）。
- 验证结果：QUALIFIED（合入前宿主检查 PASS；完整 Python 主机测试含 main 既有的一个错误；本批无 QEMU、Pi 5、固件构建或 required／feature 门）。
- 仓库/分支/精确提交：casxi-system PR #5 合并提交 `b2b0e0a6b99525e7ab6e91713f67b0a01957c3e0`（`work/python-source-bootstrap@711bfb3361368370b7e12db78b25d23f63684833`）；PR #6 合并提交 `4a8795d44ea74f8abe5e7027bfaf04f6478d16a0`（`work/docs-test-conventions@fc2dd8977e0e111271dc939adff788def052ee52`）；casxi-build PR #52（记录分支 `docs/runtime-checkpoint-results` 合并 main 后合入 `d908675`）。

## 实际操作与证据

### 合入前核对

- 五个批次提交 `73501e3`、`d49b51a`、`c8f399a`、`a6ca6e7`、`711bfb3` 均已推送，远端 ref 与本地一致，主 checkout 工作区干净。六个冻结检查工作树（`checkpoint-main-integration`、`cpython-thread-runtime-check`、`vendor-rich-pipe-check`、`pip-functional-check`、`truststore-system-ca-check`、`truststore-system-ca-final-check`）的未提交改动逐文件与对应候选提交比对：除 `truststore-system-ca-check` 两个文件为被 `final-check` 取代的中间版本外，全部与已提交内容逐字一致，没有遗漏的工作。
- casxi-build 记录分支 `docs/runtime-checkpoint-results`（五批记录与 checkpoint 形式化门结果）与 main 冲突于 `progress/WORKSPACE.md` 与 `progress/projects/system.md` 各一处，合并时保留记录分支的最新账本行并补入约定批次一句、合并"系统实现"工作区行；`check-docs` PASS 后以 PR #52 合入。

### PR #5：`work/python-source-bootstrap` → main

- 在主 checkout 切到 `711bfb3` 执行宿主检查：`cargo fmt --check`、`cargo clippy --lib --tests -D warnings`、`cargo test --lib`（1,070 passed、6 ignored）、`scripts/bootbundle.py build`、`aarch64-unknown-none-softfloat` release clippy，全部 PASS。
- 完整 Python 主机测试 `unittest discover -s tests -t tests`：3,215 项，608 s，1 个错误 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`，与 main 既有错误相同。
- GitHub merge commit `b2b0e0a6b99525e7ab6e91713f67b0a01957c3e0`；回读 `origin/main`，`711bfb3` 为其祖先。各批次自身的收据见其记录（[宿主线程](2026-10-25-cpython-thread-runtime.md)、[Rich 断管](2026-10-25-rich-broken-pipe.md)、[pip 功能执行](2026-10-25-pip-functional-execution.md)、[truststore 系统 CA](2026-10-25-truststore-system-ca.md)、[源码自举](2026-10-25-python-source-bootstrap.md)）。

### PR #6：`work/docs-test-conventions` → main

- 把 `main@b2b0e0a` 合并进 `work/docs-test-conventions`：无冲突（README 的两处改动位于不同区域），合并提交 `62cc280`。迁移映射重新生成，新增五个批次带来的 31 个旧布局文件（824 行：7 行 moved、817 行 pending），提交 `fc2dd8977e0e111271dc939adff788def052ee52`。
- `cargo xtask check --skip-python` PASS：收据 `artifacts/validation/20261026T055041Z/summary.json`，SHA-256 `1996bd10c992c802d66516bb78ca984d85fb209c8f9dad98dcc60cb14979ba5d`，`head=fc2dd89…`、`dirty=false`。
- 完整 Python 主机测试（含迁移后的模块）：3,215 项，688 s，1 个错误（同一 `test_feature_gate` 错误，main 既有）；迁移后的 UART 与 runtime-audit-closure 测试模块全部通过。
- GitHub merge commit `4a8795d44ea74f8abe5e7027bfaf04f6478d16a0`；回读 `origin/main`，`fc2dd89` 为其祖先。约定、`xtask` 与试点内容见 [约定与试点记录](2026-10-25-docs-test-conventions.md)。

## 剩余范围与恢复

- 约定与工具已在 main；下一步按大类分批迁移（建议 services → kernel → platform → runtime → python → lean），runtime／python 两类的记录现在可以迁移，每批重固定级联摘要并重算 `--sources`。
- main 既有问题未在本批修复：`concurrency-supervisor-review`、`concurrency-serial-policy-review` 的输入摘要漂移，`kernel-unsafe-inventory.json` 对三个 `src/user/` 文件的漂移，`test_feature_gate` 一个错误。
- 六个冻结检查工作树已无独有内容，可在确认后删除；本机主 checkout 回到 `main`。
- 回退：两个合并提交均为 GitHub merge commit，可按提交回退；casxi-build 记录不随之改写。

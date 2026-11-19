# 2026-10-26：system/M20/T03 内核并发审阅移植为 Rust 记录（T03 第十六批）

- 日期/时区：2026-10-29（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第十五批](2026-10-26-m20-t03-scheduler-name.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（设计中的 PR D；E 批即其余校验器采用公共机制并改写测试，在后续批次）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T075316Z/summary.json`，head `a92b7261b07705073403604ee1df8881576f018b`，dirty false，10 步退出码 0；搬迁后同一棵树上 Python 与 Rust 校验器对 22 份记录的回执逐字段一致；与搬迁前回执相比只有声明的字段不同，总数不变（1,259 输入、230 审阅、2,558 引用、1,167 已审阅站点、93 开放区域）；完整 Python 主机测试 2,299（Python 版校验器的 18 个测试随之删除） 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：
  - 四个提交。
    1. `json.rs` 按 RFC 8259 严格解析。原实现会接受前导零、字符串内的原始控制字符等，且对“高代理后跟非低代理”的转义会溢出中止。新增 `parse_unique`，在对象闭合时报告重复键，顺序与 Python `object_pairs_hook` 一致。
    2. 新增 `python_text`（Python 字符串的空白、`strip`/`lstrip`、非空字符串判定）和 `rust_lexical`（手写逐字符扫描，复现 `scripts/rust_lexical.py`；在 Python 的 Unicode 标识符规则会影响判定处 fail closed）。
    3. 移植共享校验器 `tools/src/records/kernel/concurrency_review.rs`：22 条注册项，`cargo xtask record kernel/<record>`，带已加载代码守卫。22 份清单原样搬到 `docs/records/kernel/<record>/manifest.json`；20 份散文改写为七节记录 README，另为两份无散文的审阅新写 README，总表 README 写明共享绑定规则和与 Python 版的有意差异。supervisor 绑定的 8 份、serial-policy 绑定的 2 份清单只改路径不改摘要；entry 审阅改为引用 Rust 测试。链接、44 行迁移表与记录索引随之更新，删除 Python 校验器及其测试。Rust 测试映射全部 18 个 Python 测试，新增 4 个记录命令测试，并实时校验全部 22 份记录。
    4. thread-cancel/fault 两份清单的说明性 `binding_validation` 文字改为指向记录命令。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-concurrency`（工作树 `worktrees/casxi-system/concurrency-port`），从 `main@501907a` 派生、合入前变基到 `main@232b499`，提交 `b45f9de`（JSON）＋ `9bae5cf`（字符串规则与词法扫描）＋ `a49d496`（移植）＋ `a92b726`（两份 thread 清单说明），PR #46 按用户授权在检查通过后由代理合入 `main@dd8544498fb5eb6b2f6f70a4c80515ab9474e83b`；casxi-build `docs/system-m20-t03-concurrency`。

## 代理决定（本批）

- Q3 按用户 2026-10-29 的确认：门禁实时校验全部 22 份记录。我在一条消息里把推荐写反过一次，随即用选项提问向用户确认。
- 22 份 README 由工作流并行起草，每组都由独立 agent 对照原文核对，最后统一风格；全部通过草稿验证脚本和 `cargo xtask docs check`。另有三处由代理决定：
  - serial-policy 原文称“共享汇编宏不被本审阅认领”，但清单的已审阅站点列有 `src/user/mod.rs:81`，README 按清单写明该站点的实际范围；
  - 按“不使用规划标识”的约定，去掉 thread-cancel/fault README 中的提案编号；
  - `SYS-GROUP-STOP-001` 是 `verification/group-stop/` 的技术契约标识，予以保留。
- 三路独立对抗审查（词法器、校验器、测试映射）：
  - 词法器在约 90 万随机和 1,700 万穷举输入上与 Python 无差异（文档化的 fail closed 除外）；
  - 发现并修复了 `PurePath.suffix` 的 3.14 规则（`src/..rs`）、共享 JSON 解析器的严格性与溢出缺陷，以及一处比 Python 弱的断言；
  - Python 接受而 Rust 拒绝的几类 JSON 输入写入总表 README 的差异清单。
- `tests/test_unsafe_inventory.py` 与 `scripts/rust_lexical.py` 保留：Python 的 inventory 与 feature 检查仍在使用。

## 验证

- 对等证明在删除 Python 前完成：搬迁后的树上，Python 与 Rust 的回执逐字段一致（引用行号、`unreviewed` 站点、`manifest`、`manifest_sha256`），覆盖 621 个被绑定的 `.rs` 源文件。与搬迁前回执相比，只有 `manifest`、supervisor 8 条与 serial-policy 2 条引用路径、entry 引用的路径/锚点/行号，以及这三份的 `manifest_sha256` 不同。
- 词法器金标：654 个文件、884 个站点与 Python 一致（本地临时测试，未提交）。
- `cargo xtask check --skip-python` PASS：收据见上。完整 Python 主机测试日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/prD-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续批次：E，即其余 15 个校验器采用 `invocation`/`read_json`/`SEALED`/`RECORD` 并改写测试，最后去掉 `adapted!`。
- 回退：四个提交。回退会恢复 `docs/concurrency-*` 布局与 Python 校验器，此时 entry 审阅重新引用 Python 测试。

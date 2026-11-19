# 2026-10-26：system/M20/T03 记录测试支持层与三个试点测试（T03 第十四批）

- 日期/时区：2026-10-28（America/Los_Angeles）。
- Task / Milestone：`system/M20/T03`（归档与校验器），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；前批见 [T03 第十三批](2026-10-26-m20-t03-registry.md)，设计与分批计划见 [T03 第十二批](2026-10-26-m20-t03-layout.md)。
- 工作状态：IN PROGRESS（五个 PR 中的 C；`concurrency_review` 移植与其余 15 个校验器的整理及测试改写在后续批次）。
- 验证结果：QUALIFIED（宿主检查 PASS，收据 `artifacts/validation/20261029T035557Z/summary.json`，head `0a4a2050d6a6a2713926b15efec2dc5fe019a024`，dirty false，10 步退出码 0；engine／gnu／hub 三个记录的默认与非法参数运行与第十三批回执一致，仅两份改写测试文件的快照摘要不同；完整 Python 主机测试 2,317 项仅余既有 `test_feature_gate` 一项错误）。
- 此次范围与完成条件：`tools/tests/support/` 新增共享测试支持层，用户要求测试按 Rust 风格重构、去掉硬编码路径并提高可读性与复用性，不做逐行翻译。支持层包含：
  - `repo`：仓库根、已提交文件与 JSON 文档，每个测试二进制只解析一次，每次调用返回副本；
  - `scratch`：`Scratch`，`CARGO_TARGET_TMPDIR` 下以测试名命名、析构时删除的临时树；
  - `json`：类型化 JSON 路径 `ptr!`、`id`／`row` 与 `JsonExt` 访问器，路径缺失时报出完整路径；
  - `rejection`：带消息片段的拒绝断言与 `rejections!` 宏，每个变异生成一个 `#[test]`，按性质分组，`CASXI_SHOW_REJECTIONS=1` 打印实际消息；
  - `record`／`boundary`／`tar`：记录夹具、各校验器继承的回执路径与加载器拒绝、`Tar` 构造器；
  - 内核与服务套件的周期助手原样移入 `support/cycles.rs`。

  engine、gnu、hub 三份测试按新风格重写：
  - 分为 `receipts`／`boundaries` 模块，engine 再按主题分子模块；
  - 行按 id 选取，路径取自校验器导出的常量；
  - 每个拒绝断言其目标规则的消息，消息逐条收集并对照校验器的检查顺序；
  - 原表驱动测试改为同名的 `rejections!` 分组，变异一个不少。

  测试数：engine 由 38 项变为 16 项加 144 个生成用例，gnu 由 13 项变为 3 项加 27 个用例，hub 由 10 项变为 6 项加 19 个用例。不改动任何校验器、清单、README 或绑定行。
- 仓库/分支/精确提交：casxi-system `work/m20-t03-test-support`，从 `main@c937b0d` 派生，提交 `a4c4d21`（支持层）＋ `0a4a205`（三个试点），PR #44 按用户授权在检查通过后由代理合入 `main@501907a1d777bb8167b6037cf10db4fae2d24c4e`；casxi-build `docs/system-m20-t03-test-support`。

## 代理决定（本批）

- 宏的用例体中 `doc` 为 `&mut Value`，与闭包参数一致，用例可直接调用记录自己的助手（如 `stdlib_module(doc, "errno")`）。
- engine 的测试文件不拆成子文件（新文件不在绑定范围内），按主题在文件内分 `scope`／`stdlib`／`partition`／`packaging`／`lean` 子模块。原测试同时变异清单与子文档时，按被变异的文档拆入对应分组。engine 与 gnu 的旧测试名全部保留为测试或分组名；hub 有四个测试改名以说明其性质（其中单变异的 micropython 测试并入同性质分组），记入 PR 对照表。
- Lean 家族链接的三个表驱动测试把断言收紧为逐 owner 的完整消息；绑定测试改为精确断言 `source review input changed: <路径>`。
- 支持层中 `Fixture`／`Subject`／`members`／`reseal`／`Tar` 本批未用到，供 D、E 批的测试改写使用。

## 验证

- `cargo xtask check --skip-python` PASS：收据见上。
- 每个提交单独通过 `cargo fmt --check`、clippy（全部目标）与全部 casxi-tools 测试。
- 完整 Python 主机测试 2,317 项，仅既有 `test_feature_gate` 一项错误（errors=1），日志 `projects/calculator/artifacts/casxi-cas/scratch/l23-design/gates/prC-unittest.log`（相对 Repository 根）。
- 未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 后续批次：D `concurrency_review` 移植、E 其余 15 个校验器采用公共机制并改写测试；待用户确认 Q3、Q4（见第十二批记录）。
- 回退：两个提交，回退恢复各测试文件自有的助手与原测试。

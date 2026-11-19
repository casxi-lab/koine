# 2026-10-14 CAS 形式化工程起步（cas/0.5/V00）

用户要求开始 CAS 0.5.0 的形式化验证。按 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程) 与 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md)，本次从 cas/0.5/V00 着手：固定工具链并做资格回归（T00），对实际源码做提取试验、确定提取边界并建立外部模型（T01），建立证明工程、目标登记与收据（T02），把 required 门、变更影响检查与变异负例接入 `cargo xtask check`（T03），建立遗留清单（T05）。为了让门有真实的证明可查，选取素数域机器字运算作为试点目标。本记录是执行记录；技术说明在 casxi-cas 的 `docs/formal-verification.md`。

## 范围

- 仓库与分支：casxi-cas 的 `verify/formal-engineering`，起初基于 `main` 的 `4fdd242`，完成后变基到 `main` 的 `cb073fe`（PR #28 之后），五个提交 `1608081`（工具链、资格回归、证明工程与门）、`0b5788b`（`Arc`、`Instant` 模型与模型登记）、`42dcb56`（收据校验）、`63e3906`（规格登记与 `Context` 规格）、`95695ec`（遗留清单基线移到 `cb073fe`）；本仓库的 `docs/cas-formal-engineering`，变基到 `main` 的 `f54a9a5`。casxi-cas 分支经 [PR #29](https://github.com/erthoaers/casxi-cas/pull/29) 合并到 `main`（`5406650`，用户授权后由代理合并）。
- 并行工作：同一时间另一会话在 casxi-cas 执行 cas/0.5/F00、F10、F11 的工作并经 PR #14–#28 合入 `main`；本次没有触碰其工作树，改动集中在新增的 `verification/`、`xtask/src/formal/` 与少量入口文档。变基时的冲突只在 `AGENTS.md`、`README.md`、`docs/features/algebra/factorization.md`（三者保留 `main` 的新文本并加入证明相关段落）、`docs/features/README.md`（重新生成索引）与 `Cargo.lock`（取 `main` 的锁文件并补资格 crate 的条目）。另一会话的 [形式化工具链探查](2026-10-14-formal-toolchain-probe.md) 独立得到相同的版本结论与整 crate 提取不可行的结论；它提出的参数名 `context` 与生成命名空间冲突由本次采用的 System 补丁解决，不需要重命名模块或改约定。

## 工具链（cas/0.5/V00/T00）

`verification/toolchain.json` 固定的版本与 System 的对象等待安装相同：Lean 4.31.0、Mathlib `v4.31.0`（`fabf563`）、Aeneas `d119a47` 加 System 已审查的补丁 `d119a47+casxi-option-unwrap-mut-prefix-v1`（补丁与冻结的 opam 导出逐字节复制，SHA-256 分别为 `e12c8982…`、`6fd311fa…`，与 System 配方一致）、Charon `7980165`（0.1.281）、Rust `nightly-2026-09-17`（rustc `923c95cdf`）。与 System 的差异：

- Charon 与 `charon-driver` 取自 Aeneas 发行包中的预编译二进制，提交与 System 从源码构建的一致；Aeneas 本身从源码加补丁构建。
- 不构建 full-MIR sysroot，提取使用 `--sysroot default`：标准库函数体不提取，按外部声明或模型处理。
- GMP 的下载地址改为 `ftpmirror.gnu.org`（`ftp.gnu.org` 在本机连接超时），摘要不变。
- 生产构建仍用 `rust-toolchain.toml` 的 stable（本机 1.99.0），提取用固定 nightly；两者差异写入 casxi-cas 文档的可信边界。

`cargo xtask formal setup --prefix DIR` 是唯一联网的命令：逐个下载并核对摘要、私有安装 Rust nightly（固定 `rustup-init`，禁用自更新）、构建 GMP 与 pkgconf、导入冻结的 OCaml 开关并逐包比对元数据、拉取固定源码并应用补丁构建 `aeneas`、获取 Mathlib 发布的构建缓存并在其写时复制克隆上构建打补丁的 Aeneas Lean 库，最后记录每个文件的大小、时间与 SHA-256 封存。安装放在项目组 `artifacts/casxi-cas/formal-tools/<UTC 批次>/`，以 `CASXI_CAS_FORMAL_TOOLS` 选择。本机共进行五次冷安装：

| 批次 | 结果 | 处理 |
| --- | --- | --- |
| `20261014T110500Z` | 失败：rustup 安装后改写通道清单，且安装过程中自更新到 1.29.1 | 改为先禁用自更新；校验下载的通道清单摘要与 rustc 提交号，记录改写后的清单摘要 |
| `20261014T111000Z` | 成功（2 分 13 秒），只用发行包 Aeneas | 提取试验发现名称遮蔽缺陷（见下），改为源码构建打补丁的 Aeneas；该批次只用于试验 |
| `20261014T112000Z` | 失败：`ftp.gnu.org` 不可达 | 改用 GNU 镜像 |
| `20261014T113000Z` | 成功（13 分 39 秒） | 首次门运行时 Lake 改写了依赖包中两个 `.ir.hash` 文件，全量哈希确认内容变化，门判为工具失败；改为每次运行使用后端的写时复制克隆，该批次作废 |
| `20261014T120000Z` | 成功（10 分 16 秒），封存摘要 `a54fcab16241affe…` | 当前使用；此后每次运行前后的完整性检查均通过 |

用户于 2026-10-14 决定删除四个失效批次（约 42 GB），已删除；只保留 `20261014T120000Z`。

## 提取试验与边界（cas/0.5/V00/T01，部分）

- 整 crate 提取在 3 分 50 秒后被系统以 SIGKILL 终止（内存耗尽），确认提取必须按条目限定：以 `--start-from` 给出根，以 `--opaque` 截断；固有方法的不透明模式须写作 `crate::m::_::method`（`crate::m::Type::method` 只对 `--start-from` 生效）。
- `Context::charge` 可以直接提取。有限域、有理数与数域三份单变量实现中，嵌套循环内的 `?`（如有限域的 `multiply`、`divide`、`remainder_in_place`）被 Aeneas 拒绝；`trim` 中 `Option<&u32>` 的比较因嵌套借用被拒绝；迭代器适配器缺少库模型。
- 发行版 Aeneas 生成的 Lean 中，局部变量 `context` 遮蔽了模块路径 `context.Context.charge`，几乎所有带 `context` 参数的函数都会受影响。System 补丁中的名称唯一化修复解决了这一问题，这是改用补丁构建的直接原因。

## 资格回归

`verification/qualification/` 是一个工作区成员 crate，每个模块一种代码形状，`cases.json` 记录每例的预期结果（可翻译、可翻译但生成代码不能类型检查、被拒绝）、精确的 Aeneas 诊断与外部函数和类型集合；任何差异都使资格失败。26 例的结论：

- 可翻译且已证明：`u64` 中间量的模乘（任意 32 位输入且 p>0 时不溢出、结果为 a·b mod p）、`checked_add` 预算判断、单循环内对计费的 `?`（以度量和不变式证明）。
- 可翻译：拆出内层循环的嵌套计费、带 `break` 的循环、索引循环、泛型 trait（字典传递，一次证明覆盖所有实例）、递归枚举、`format!`、`BigInt`/`BigRational` 运算（全部为外部声明）、`BTreeMap`、`Arc::ptr_eq`。
- 生成代码不能类型检查：迭代器适配器、以 `impl FnOnce(&mut Self)` 为参数的方法（即 `Context::with_command` 的形状）、`BigRational::from_float`（牵出的 `f64` trait 实现）。
- 被拒绝：嵌套循环内的 `?`、`Option<&T>` 比较、`f64` 运算。
- 关键发现：无参外部函数被译为常量。两次 `Instant::now()` 在生成代码中合并为一次读取，并在 Lean 中证明了“两次比较结果相同”——这在模型中成立、对真实程序不成立。经 `&mut self` 到达的观测者则逐次传递更新后的状态。因此依赖时钟或取消观测的证明必须改用 `&mut` 观测者，这是 cas/0.5/V01/T00 可证明设计的直接依据。

## 外部模型与差分检查（cas/0.5/V00/T01，部分）

`verification/Casxi/Models/` 以可执行的 Lean 定义给出 `num-bigint`（截断与向下取整的除法与余数、gcd、lcm、幂、位数、符号、奇偶）、`num-rational`（`new`、`new_raw`、四则、取反、倒数、比较、floor/ceil/trunc/round、`from_float` 按 binary64 位模式精确换算）、`BTreeMap`（有序键表，键序全序作为前提）、`Vec` 中无库模型的操作（`pop`、`truncate`、`is_empty`、`first_mut`）以及 `String`/`str` 的字节长度与拼接的模型；`Arc` 的模型把 `ptr_eq` 作为不透明布尔，以公理 `ptrEq_sound` 登记“为真则两值相等”；`Instant` 的模型是观测序列中的自然数读数，只提供比较。`Instant::now` 与原子标志有意不建模：资格回归已表明无参外部函数被译为常量，它们只能作为经 `&mut` 观测者的观测进入证明。资格 crate 的 `model_vectors` 程序以固定种子从真实库生成 10,815 个用例（含 panic 情形），`Casxi.Models.Check` 逐例比较，结果 0 不一致；把其中 3 个期望值篡改后检查必须报告恰好 3 处不一致，作为负对照。`verification/models.json` 登记每个模型文件覆盖的库函数、差分用例种类、引入的公理与所依赖 crate 在 `Cargo.lock` 中的版本，资格回归核对登记与实际文件、公理清单和锁定版本一致。三项检查都在每次资格回归中运行。

尚未覆盖：`num-traits`/`num-integer` 中生产代码未调用到的函数不建模。试点目标只用机器字运算，不消费这些模型；首个消费者是 cas/0.5/V01 的 `Context` 目标（观测模型）。

## 证明工程、目标登记与门（cas/0.5/V00/T02、T03）

- `verification/` 是单个 Lake 工程；`targets.json` 登记每个目标的提取根与截断、`proves`（各路径都被义务覆盖的函数）、`unclosed`（触及但未证明的本地函数）、`unconstrained`（保留为生成声明的外部项）、经审查的 `trusted_axioms`、义务与定理、源码变异负例。生成的 Lean、日志与收据都在被忽略的 `artifacts/formal/`，不手改。
- `cargo xtask formal run` 依次：检查安装封存、克隆后端、资格回归（含模型差分检查）、按登记重新提取每个目标并用 `translation.json` 核对依赖分类、以警告即失败的方式构建生成定义与证明、对全部登记定理做公理审计、对每个变异负例复制包、改源码、重新提取并要求指定定理失败，最后重新哈希全部输入与安装。状态分 `REQUIRED_TARGETS_VERIFIED`、`PROOF_FAILURE`、`TOOL_FAILURE`、`STALE`，工具失败与证明失败分开呈现。收据逐文件记录输入摘要；`cargo xtask formal receipt PATH` 把一份收据与当前输入和所选安装逐项比对，任一差异即判为过期，过期收据不是当前源码的证据。
- `cargo xtask check` 的最后一步为该门；未设置 `CASXI_CAS_FORMAL_TOOLS` 时作为工具失败；`--skip-formal` 显式跳过并在 `summary.json` 记 `"formal": "NOT_RUN"`。
- `cargo xtask formal impact --base REV` 把自基线以来新增、修改、删除的函数分为已证明（由门重证）、遗留与新增未验证三类，列出变更的证明源码，并在目标、定理或已证明函数被删除、新增无约束外部项或可信公理、遗留清单增项或无证明地减项时报告需要审查。`cargo xtask formal check` 只检查元数据。
- `cargo xtask formal editor` 为编辑器准备独立的后端克隆与最近一次运行的生成定义；编辑器构建不是形式化证据。

## 首个提案与 `Context` 规格（cas/0.5/V00/T04、cas/0.5/V01/T00）

- 提案 [CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 按 CAS 规范与提案模板写出：八项需求（CTX-R01–R08）及其正例、入口、证明义务与运行验证，独立规格，可证明设计（经 `&mut` 观测者读取取消与时钟、成对的命令进入与离开方法、以 `match` 与索引循环替换无模型的组合子），以及目标 `context-budget` 的义务与变异负例方案。它是 cas/0.5/V00/T04 要求走通全流程的首个提案；提案与规格两步已交付，实现（cas/0.5/F00/T01，依赖 cas/0.5/F00/T00 的约定）与证明（cas/0.5/V01/T01–T03）未开始。
- 规格 `verification/Casxi/Spec/Context.lean` 从功能文档与提案写出，不由实现反推：抽象状态（限额、工作量、截止轮询状态、命令深度、帧成本表）、每次计费的观测输入（取消标志与至多两次时钟读数，每次读数任意）、各操作的结果与新状态、不变量 `Valid`，以及 17 个登记定理：工作量不越上限、成功恰好加量、失败保量、取消最先报告、到期终局、无截止时只由工作量决定、计费只改工作量与轮询状态、未读时钟的小额计费消耗余量而读时钟重置余量、设置截止后首次计费读时钟、命令深度与帧数不超上限且离开恢复深度、被拒绝的帧成本不改帧表、不变量由构造建立并被计费保持、成功与三种失败各自可达的见证。
- 门新增规格步骤：`targets.json` 的 `specifications` 登记规格模块与定理；每次运行在资格回归之后、目标之前构建全部规格模块（警告即失败）并审计定理，只允许 Lean 标准公理，收据记录登记项、构建与公理；`formal check` 核对登记（模块在 `Casxi.Spec` 之下、文件存在、定理属于该模块）。首次带规格步骤的门运行（`artifacts/formal/runs/20261014T180025Z/`）中规格模块构建与审计通过，17 个定理只依赖 `propext`、`Classical.choice` 与 `Quot.sound`；该次运行因运行期间编辑了 `xtask/src/formal/registry.rs`（补单元测试）被判为 `STALE`，这是门的既定行为，不作为证据。最终证据为干净树 `dd4d76d` 上的门运行 `artifacts/formal/runs/20261014T180510Z/`：`REQUIRED_TARGETS_VERIFIED`，规格构建与审计通过，prime-field 的 4 个变异负例全部被拒绝，`cargo xtask formal receipt` 对该收据报告 `CURRENT`。
- 功能文档 `docs/features/core/context.md` 暂不改动（另一会话正在迁移功能文档）；它的验证段落在目标 `context-budget` 登记时更新。

## 遗留清单（cas/0.5/V00/T05）

保守的词法扫描（跳过 `#[cfg(test)]` 项与测试专用模块文件）在 `cb073fe` 的生产源码中找到 2,523 个函数。`verification/legacy.json` 以 `cb073fe` 为基线登记其中 2,519 个，另外 4 个由试点目标证明。清单最初在 `4fdd242` 上建立（2,511 个）；变基时 `main` 已合入公开接口清理，4 个登记的函数被改名或删除、另有新增的未证明函数，因此在门生效前于 `cb073fe` 重建一次；`legacy write` 拒绝改写已存在清单的规则自此生效：清单只因证明而缩小。

## 试点目标 prime-field

`src/algebra/factorization/finite.rs` 的 `Field::add`、`sub`、`mul`、`inverse` 从生产源码提取，`Context::charge` 截断为无约束声明。`verification/Casxi/Proofs/PrimeField.lean` 证明了 14 个登记定理：对任意 32 位操作数与模数，add/sub/mul 何时失败、返回什么，在剩余类上分别是 `ZMod p` 的加、减、乘；`inverse` 对零操作数不计费地返回错误，p<2 时失败，p≥2 时返回值为 a^(p-2) mod p，每次计费返回时它必返回，p 为素数且 0<a<p 时返回值是 a 的逆元（Fermat 小定理，取自 Mathlib）。

公理审计暴露两项需单独登记的内容，均写入目标的 `trusted_axioms` 并附理由：Aeneas 库把 `core::fmt::Formatter` 声明为不透明类型；Aeneas 的 `toStr` 用 `decide +native` 证明字符串字面量长度不超过 u32，`inverse` 零分支的错误消息因此引入一个原生判定公理。`invariant` 错误构造与 `Error::new` 列为 unclosed。4 个变异负例（加法加一、减法去掉偏移、乘法改为平方、逆元指数改为 p-1）都使指定定理失败。

## 结果

- `cargo xtask formal run`：在当前安装上首次为 `REQUIRED_TARGETS_VERIFIED`，用时 4 分 23 秒（收据 `artifacts/formal/runs/20261014T120657Z/receipt.json`，输入摘要 `c399c518dcc95488…`，安装摘要 `a54fcab16241affe…`）；此后每个提交都重跑。资格回归 26 例全部符合预期，模型差分 10,815 例 0 不一致，负对照被拒绝。
- `cargo xtask check`（含形式化门，变基前）：在 `90e54bc` 的干净树上通过，收据 `artifacts/validation/20261014T122758Z/summary.json`，九步用时 format 0.7 s、clippy 0.3 s、clippy-all-features 0.1 s、test-debug 39 s、test-doc 0.8 s、test-release 7.6 s、build-benches 0.0 s、docs 0.0 s、formal 193 s（构建缓存已热；此前在未提交树上的冷跑 test-release 370 s、formal 193 s）。最终在 `dd4d76d` 的干净树上再次通过，收据 `artifacts/validation/20261014T180415Z/summary.json`，九步用时 format 0.7 s、clippy 0.4 s、clippy-all-features 0.1 s、test-debug 43 s、test-doc 0.8 s、test-release 9.6 s、build-benches 0.0 s、docs 0.1 s、formal 238 s（门运行 `20261014T180510Z`，输入摘要 `4a074e37575c2cb8…`）。变基到 `cb073fe` 并重建遗留清单后，在 `95695ec` 的干净树上再次通过，收据 `artifacts/validation/20261014T181540Z/summary.json`（format 0.8 s、clippy 7.8 s、clippy-all-features 5.3 s、test-debug 48 s、test-doc 7.6 s、test-release 106 s、build-benches 7.6 s、docs 0.6 s、formal 193 s），门运行 `20261014T181842Z` 为 `REQUIRED_TARGETS_VERIFIED`（输入摘要 `8ddcb6ec491bb2cc…`），规格构建与审计通过，4 个变异负例被拒绝，`formal receipt` 报告 `CURRENT`。
- 干净 bootstrap：上述第五次安装在本机从固定来源冷安装完成，不是另一台干净主机；CI：NOT RUN。

## 决定与未覆盖项

- `cargo xtask check` 默认包含形式化门、缺工具即失败，`--skip-formal` 显式跳过。cas/0.5/F11/T07 已在 `cb073fe` 上以不含该门的 `cargo xtask check --slow` 验收通过；用户于 2026-10-14 决定保持现状：合并后，“只装 Rust 工具链的干净环境中 `cargo xtask check` 通过”的条件改为以 `--skip-formal` 运行，required 门不自动跳过。
- cas/0.5/V00/T01、T02、T03、T05 结案；T03 的干净主机 bootstrap 与 CI 仍为 NOT RUN，结果记为 QUALIFIED。V00 因 T04 未开始而保持 IN PROGRESS。
- cas/0.5/V00/T04 已开始：规范、编号与模板用法以 CAS-CTX-001 生效，提案与规格已交付；走通全流程还需 cas/0.5/F00/T00 的约定决定、cas/0.5/F00/T01 的实现（改动 `src/context.rs`、`src/command.rs`、`src/environment/user/machine.rs`）与 cas/0.5/V01/T01–T03 的提取、精化证明和准入。cas/0.5/V01/T00 的交付物已完成，因依赖 V00/T04 未结案而保持 IN PROGRESS。
- 试点目标证明的是既有遗留代码，`Context` 本身尚未证明；关于 `inverse` 的定理以计费为无约束声明。
- 没有同步 Linear。

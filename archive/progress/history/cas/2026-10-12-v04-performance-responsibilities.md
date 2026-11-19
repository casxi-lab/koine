# 2026-10-12 0.4 性能责任启动

用户在确认 0.4 剩余工作后指示“按照性能责任的规划范围推进”，范围为：0.2 批次首轮优化、全覆盖/组合回归与新基线（cas/P06/T05–T06），批次 A/B 热点缺口（cas/P06/T01–T02），通用参考证书导入器，以及 0.3 批次基准。本记录是这一轮工作的事实入口；当前状态以 [性能状态](../../archive/cas-performance.md) 为准。

本轮只做本地工作：建工作树、实现、本机验证与本地提交。没有推送、合并、创建 PR、触发 CI、使用 Homelab runner 或写入 Linear；这些动作均未获本轮授权。本机 macOS 运行按组件文档不具备发布资格，下文所有本机计时只是工程观测。

## 固定来源与工作位置

- 开始时核对：Repository 卷已挂载，UUID `B0E9EBA3-EBA4-4108-B040-4DBD1592F848` 与登记一致；可用空间约 1.5 GiB（99% 已用）。
- CAS 基线为远端与本地一致的 `main@d87d2bc5b4a7f00fad993b150cde5775557deebc`（`0.4.0-dev.1`）；协调基线为 `main@1ef45bb6be2f15a155ef4835b3b842b64d820df9`。
- PR #7 与其合并触发的两次观测 [38297695213](https://github.com/erthoaers/casxi-cas/actions/runs/38297695213)、[38297822569](https://github.com/erthoaers/casxi-cas/actions/runs/38297822569) 经 `gh run list` 回读均为 completed / success，[源码交付记录](2026-10-12-nonlinear-source-delivery.md) 当时登记的 IN PROGRESS / PENDING 至此有了终态。本轮没有下载或复算它们的原件，它们仍只是日常自身基线观测。
- 新建四个 CAS 工作树，均从 `d87d2bc` 派生，位于 `projects/calculator/worktrees/casxi-cas/`：

| 工作树 | 分支 | 用途 |
| --- | --- | --- |
| `advanced-coverage` | `test/advanced-hotspot-ladders` | cas/P06/T01–T02：相邻规模阶梯与默认预算声明 |
| `reference-certificates` | `feat/reference-certificate-import` | cas/P06/T07：参考证书存储与导入 |
| `matrix-extension-profiles` | `test/matrix-extension-profiles` | cas/P07/T00–T02：矩阵扩展语料与采集工具 |
| `advanced-optimization` | `perf/advanced-first-round` 及各候选分支 | cas/P06/T05：比较工具与首轮候选 |

- 协调记录在既有 `worktrees/casxi-build/performance` 中从 `origin/main` 新建分支 `docs/cas-v04-performance`；原 `docs/cas-performance-evidence` 已在 main 中，未改动。
- 因盘空间不足，四个工作树的 `target` 均为指向 `/private/tmp/casxi-cas-<工作树>-20261013/target` 的链接，`.venv` 链接到已配置的 `nonlinear-modeling/.venv` 并只读使用；两个链接名写入本库 `.git/info/exclude`，未改动受跟踪的忽略规则。临时目录中的构建缓存可再生；需要保留的小型收据另行复制。没有删除其他任务的缓存或原件。

## 规划变更

- [性能计划](../../../plans/archive/cas-performance.md) 新增里程碑 cas/P07（F24–F31 矩阵与线性代数扩展，T00–T06）和任务 cas/P06/T07（通用参考证书存储与导入），并把 T07 加入 cas/P06/T06 的依赖。P07 的 T00–T04 属 0.4 的详细基准责任，T05–T06 属 0.5。
- [检测与优化方法](../../../plans/archive/cas-performance-next.md) 新增“0.4 阶段的 P06 收口”和“cas/P07”两节，写明阶梯、默认预算声明、证书键与候选实验的规则。
- [版本计划](../../../plans/archive/cas-versions.md) 的 0.3.x 行标明性能责任由 cas/P07 承担。0.4 引入的非线性批次尚未进入详细基准阶段，没有预建里程碑。

## 首轮候选的选择依据

0.3 已审阅的 Linux 原件（`strict-38169945173-advanced-observation-execution-02/reports/advanced-review.json`，SHA-256 `c68edb31122285c398cee743bbf3e2f9429c086661e20dcc2760ae9cf05e73bc`）保留了 2,624 个案例层的分批 p50，但没有函数级排名；18 份 Callgrind 图留在 runner 的证据卷上，本轮没有读取。按 full 层、normal 分区对每个方法族取各实例跨批 p50 的中位数：

| 方法族 | 实例 | p50 中位数 | 最大 |
| --- | ---: | ---: | ---: |
| numerics/approx（主分支邻近分支切线） | 8 | 12.38 ms | 13.76 ms |
| numerics/approx（含扩大预算层） | 81 | 6.56 ms | 79.18 ms |
| numerics/approx（复初等函数） | 8 | 3.42 ms | 3.67 ms |
| systems/msolve | 16 | 2.30 ms | 2.92 ms |
| number_fields/field-factor | 16 | 1.60 ms | 2.02 ms |
| numerics/nroot | 16 | 1.09 ms | 1.21 ms |
| real_algebraic/alg-compare | 16 | 0.57 ms | 0.91 ms |
| complex/complex-roots | 16 | 0.48 ms | 0.52 ms |

按“各族 p50 中位数 × 实例数”粗略求和，numerics 约占 79.5%，其后 systems 4.5%、number_fields 3.8%、real_algebraic 3.3%、multivariate 2.8%、ode 1.9%。这只是定位用的描述，不是加权性能指标。

函数级归因来自本机：在 `d87d2bc` 上以 `profiling` 配置构建 `advanced_resources`，对选定输入运行 `soak` 7 秒并用 `/usr/bin/sample` 采样 4 秒（1 ms 间隔）。这是 macOS 统计采样，不是 Callgrind 指令计数，也不是 Linux 证据。观察到两类稳定热点：

1. **二进有理数的 GCD 归一化**：`numerics_approx_100` 约 2,370 个样本中 `BigUint::gcd` 515、`biguint_shr2` 409，另有 `shr_assign`/`shl2`/除法；512 位的 `numerics_approx_009_expanded` 中 `biguint_shr2` 1,208、`gcd` 735。调用路径为 `Evaluator::term → ComplexBall/RealBall` 的端点运算。数值层的区间端点分母恒为 2 的幂，却经通用 `Ratio` 运算逐次做二进制 GCD 约分，舍入时再做一次除法和一次约分。`real_algebraic_alg_compare_013` 同样以 `gcd` 914、`biguint_shr2` 592 居前，路径是 `RealRoot::compare → bisect_with_left_sign → sign::evaluate → Polynomial::evaluate`，即在二分中点（同为二进有理数）求值。
2. **每次计费读取单调时钟**：`Context::charge` 在设置了截止时间时每次调用 `Instant::now()`。`number_fields_field_factor_000` 的 `mach_absolute_time` 为 1,814 个样本，`ode_session_003` 1,673，`multivariate_mfactor_004` 1,646，`systems_msolve_014` 1,225，`numerics_nquad_012` 1,204，`analysis_f_defint_012` 1,049。进阶采集器给每个请求设置 30 秒截止时间；主机 CLI 不设截止时间，因此该成本只出现在使用截止时间的调用方，包括本基准和将来的系统服务。Linux 上时钟读取的实际占比未测。

据此选定两个互相独立的候选。除它们之外本轮没有其他候选；每批最多三个的额度未用满，其余热点（非二进分母的有理数 GCD、分配次数等）保留为有依据的待办。

## 候选定义

两个候选各自从同一提交（`d87d2bc` 加只含 Python 工具的 `a10e493`）独立分支、独立构建；`a10e493` 不改变任何 Rust 源码。

| 候选 | 分支 / 提交 | 机制 | 契约 |
| --- | --- | --- | --- |
| D：二进有理数归一化 | `perf/dyadic-rational-paths` / `2359e5de711490f41b941df96c125c863dc4e92a` | 两个操作数分母均为 2 的幂时，加/减/乘、比较、规范化和舍入用移位与尾零计数完成，不再做通用 GCD 或除法；其他操作数与除法走原路径 | 结果的规范形、预检位长界与 work 计费逐项不变；不改默认限额 |
| T：截止时间时钟轮询 | `perf/deadline-poll-interval` / `30d05c960a5aa3425b640732442caed9ef650371` | 取消标志仍每次计费检查；时钟只在设置截止时间后的首次计费、每个零 work 检查点、不少于 64 单位的计费之前、任意连续 64 次计费内至少一次、以及报告 work 耗尽之前读取；观察到的超时对该 Context 是终态 | work 计费不变；无截止时间的 Context 不变；截止时间的发现最多滞后 63 次各小于 64 单位的计费，这是协作检查点语义的显式变化，已写入组件 `docs/architecture.md` 与 `docs/real-roots.md` |

候选 D 新增 7 个单元测试（4,000 组随机二进操作数的加/减/乘与比较逐项等于通用约分结果、各入口计费为 1、未约分输入仍得规范形、3,000 组舍入在五种舍入模式下等于通用除法路径）。候选 T 新增 8 个单元测试（已过期截止时间在首次计费即停止且为终态、替换截止时间后立即读钟、63 次小计费的界、零/大额计费立即读钟、读钟后间隔重置、未观察到的超时仍先于 work 耗尽、取消先于超时、无截止时间时行为不变）。两者分别通过格式检查与 `cargo clippy --locked --all-targets -- -D warnings`。

比较工具 `scripts/compare_advanced_profiles.py`（提交 `a10e493`、`acb9a6f`，8 个单元测试）对两个优化、未插桩的可执行文件在同一冻结输入上成对计时：先用基线三样本诊断为每个案例层固定 2 的幂的块大小，两边共用；批次内交替先后、奇数批反转案例顺序；统计量沿用主采集器的每批 p50 比值与自助区间。两边的结果、渲染答案与 work 必须逐项相同，否则列为契约变化且不给出比值。另可对两份分配插桩构建成对比较分配次数、请求字节与峰值。

## 筛选观测（探索性，非正式实验）

在登记下节目标之前做过两次小规模筛选，用来决定候选是否值得进入正式实验。当时其他三个工作树正在同机编译，噪声未受控；数值只说明方向。

| 运行 | 范围 | 设置 | 观测 |
| --- | --- | --- | --- |
| A/A 冒烟 | 4 个案例 × 2 层 | 2 对 × 5 样本 | 各层中位比 0.991 / 1.025，单例最大偏离约 6% |
| D 对基线 | numerics、real_algebraic、complex、number_fields，每档 2 例，full 层，62 例中 54 例成功计时 | 4 对 × 10 样本 | 契约变化 0；numerics 24 例中位比 0.190、p50 求和比 0.090；real_algebraic 16 例 0.927 / 0.831；complex 0.976；number_fields 0.954；区间整体低于 1 的 37 例、高于 1 的 0 例 |
| T 对基线 | 全部 15 组，每档 1 例，full 层，350 例中 346 例成功计时 | 4 对 × 10 样本 | 契约变化 0；全体中位比 0.723，区间低于 1 的 337 例、高于 1 的 0 例；各组中位比 0.556（user）至 0.966（numerics） |

未计时的案例是声明成功而在默认预算下实际返回 ResourceLimit 的 numerics/approx 输入，两边结果一致。

## 正式本机实验的预登记

以下在正式运行之前写定，运行后不得修改；每个比较只跑一次，不追加样本、不删样本、不重跑到满意为止，失败与不确定如实保留。

- 输入：冻结语料 `fixtures/advanced-profiles.json` 中全部声明成功的输入，每个（组、操作、子族、规模、层次）档取按 ID 排序的前 2 例；full 与 api 两层。
- 计划：6 对、每批 20 个块、块目标 2 ms；同设置另跑一次 A/A。运行期间本机不做其他构建或采集。
- 可执行文件：基线 `d87d2bc` 源码构建，SHA-256 `c68e7aefb45ee10e8c5b6bfb40f10e937f32202e341f03f043db85f85a72fed6`；候选 D `4728a6c694e5bf3fdb855f9e4e1aea5f13a67a0da40d6f94ee1cb7cb08ff26bc`；候选 T `6ef4d234efc8d3e5e7d393faf053315e14e7f4747603d7a2c22a7354c0bd6bcf`；组合为两个候选分支合并后的构建。工具链 rustc 1.99.0，`release` 配置。
- 候选 D 的目标：numerics 组 full 层中位比 ≤ 0.90 且 p50 求和比 ≤ 0.90。允许回退：其余各组 full 层中位比 ≤ 1.03。契约变化必须为 0。分配：峰值字节求和比 ≤ 1.05，所有峰值增加的案例逐一列出。
- 候选 T 的目标：全体 full 层中位比 ≤ 0.90。允许回退：任何一组 full 层中位比 ≤ 1.03。契约变化必须为 0。分配计数器应与基线逐项相同。
- 组合：两个候选分别达标后才评估组合；组合须契约变化为 0，各组 full 层中位比不高于两个单独候选中较好者的 1.05 倍。
- 结论分三类：达标、未达标、证据不足（A/A 的组中位比偏离 1 超过 3% 时，该组结论记为证据不足）。本机结论只决定候选是否进入整合分支；采用与新基线以 cas/P06/T06 在 Linux runner 上的同轮自身配对为准。

## 候选的功能回归与构建身份

组合分支 `perf/advanced-combined` / `00419fcc5f41f1b05f98df1682a4b6ec3e6211f4` 是工具分支 `acb9a6f` 依次合并候选 D、T 的结果，两次合并均无冲突。在该提交上：

- `cargo test --locked`（debug）与 `cargo test --locked --release` 各 81 个测试目标、475 项通过、0 失败，含 doctest；比基线的 460 项多出候选的 7 + 8 个单元测试。
- `cargo test --locked --all-targets`（debug）的 80 个测试目标、467 项全部通过，随后在无参数运行 `benches/advanced_resources.rs` 时因该程序的用法断言退出 101。这是 `--all-targets` 把无 harness 的基准程序当测试运行所致；组件的 `validate.py` 使用不带 `--all-targets` 的命令。本轮没有在未改动的基线上复跑该命令以确认其表现相同。
- 候选各自的 `cargo fmt --all -- --check` 与 `cargo clippy --locked --all-targets -- -D warnings` 通过。完整的 `validate.py --functional-only`、独立参考回归和真实 PTY 尚未在候选或组合上运行。

release 配置的 `advanced_resources` 可执行文件（rustc 1.99.0）：

| 变体 | 源提交 | 计时构建 SHA-256 | 分配插桩构建 SHA-256 |
| --- | --- | --- | --- |
| 基线 | `d87d2bc` | `c68e7aefb45ee10e8c5b6bfb40f10e937f32202e341f03f043db85f85a72fed6` | `e1f3baa1c5928c4e57dcf56b73c1c1336115a527446253808744e68d19baaeb7`（自 `acb9a6f` 构建） |
| 候选 D | `2359e5d` | `4728a6c694e5bf3fdb855f9e4e1aea5f13a67a0da40d6f94ee1cb7cb08ff26bc` | `cf458bf2c37ff035b500b706d97abb566f5e0b78631ed90a733c6a5c9f9a2a14` |
| 候选 T | `30d05c9` | `6ef4d234efc8d3e5e7d393faf053315e14e7f4747603d7a2c22a7354c0bd6bcf` | `da3606d7e933c7cbfb84b8e057691fd0caaab8d4770be325d19e22b3000a47c9` |
| 组合 | `00419fc` | `3884a81fd2259e4705cdf2baca98531f71ba96e17f8616bf6d96e99c755aa79c` | `2cdba6b7bd1a8ebd18495a8bac2ee24cfbb88f2cc8e31b9755cd46499c870f3f` |

从只改 Python 的工具分支 `acb9a6f` 重新构建的计时可执行文件与在 `d87d2bc` 上构建的基线逐字节相同（同一 SHA-256），说明工具提交不影响被测二进制。这些文件位于本机临时目录，不是长期制品。

## cas/P07/T00：源码差异核对

对功能移交 `0c5f0c57a8cc0754720cf2e5f0fdacac6dfa9e6f`、已发布 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9` 与当前 `d87d2bc5b4a7f00fad993b150cde5775557deebc` 用 `git diff` 逐文件比较 `src` 与两个 Cargo 文件：

- 路径含 `matrix` 或 `sparse` 的 37 个源文件中，33 个在 `0c5f0c5` 与 `d87d2bc` 之间完全相同，包括 F24–F31 的 `algebraic_matrix`、`parameter_matrix`、`numeric_matrix`、`sparse_matrix`、`matrix/tools` 及相应环境模块。
- 有差异的 4 个文件是 `src/matrix.rs`、`src/matrix/elimination.rs` 和新增的 `src/matrix/elimination/guarded.rs`、`integer.rs`，即 P05 采用的基础消元改动；它们在 `0c5f0c5` → `8705d966` 之间引入。
- 同一区间内变化的共享依赖为 `src/context.rs`、`src/number.rs`、`src/real_roots.rs` 与 `src/real_roots/sign.rs`、`src/factorization/finite.rs` 与 `modular.rs`，以及各自新增的测试文件。
- `8705d966` → `d87d2bc` 只修改 `command.rs`、`environment.rs`、`environment/encode.rs`、`environment/user/members.rs`、`functions/numerical.rs`、`lib.rs`、`main.rs`、`repl.rs` 和两个 Cargo 文件，并新增 26 个非线性相关文件。

因此矩阵扩展模块自身在三个提交间没有变化，其性能可能受 P05 的消元改动和共享的 number/context 路径影响；本轮候选 D、T 恰好修改 `number.rs` 与 `context.rs`，P07 的测量源码须取整合这些候选之后的提交。这一条只是差异核对，覆盖矩阵与方法清单仍在编制，T00 未完成。

## 预登记补充：第三个候选与资料依据（正式运行之前）

用户随后明确许可“搜索资料、查阅理论和对照参考来寻找优化方案”，并要求此后的项目提交不带 Claude 共同作者行；此前已有的本地提交未改写。正式本机实验此时尚未开始，以下补充与上一节同样在运行前写定。

对两个候选合并后的 `profiling` 构建重新采样，`real_algebraic_alg_compare_013` 剩余的 GCD 样本（约 1,250 个，含被调用者）按最近的 Casxi 调用者归因为：`real_roots::midpoint → number::binary` 的除以 2（两条路径合计约 640），`sign::evaluate → Polynomial::evaluate` 对求值点的重新约分（317），`sign::evaluate` 自身的求值点约分（241）。它们的操作数同样是二进有理数，只是原候选 D 未覆盖除法与这些重新约分的调用点。

| 候选 | 分支 / 提交 | 机制 | 契约 |
| --- | --- | --- | --- |
| D2：二进除法与求值点规范化 | `perf/dyadic-division-and-points` / `1206ade5adde540b4b94ee882546cc4b6024d4f4`，在候选 D 之上 | 除数为 ±2 的幂时二进有理数的除法用移位完成（含整数除以 2 的幂）；多项式求值点、根端点、积分端点、多元系数与数值端点的重新约分在分母为 2 的幂时用尾零计数 | 规范形、预检位长界、错误（含除以零）与 work 计费不变 |

候选 D2 把 `number` 模块的单元测试增至 8 个（新增 3,000 组带符号 2 的幂除数与通用商逐项相同、整数折半与除以零的结果和错误不变、规范化等于通用约分），格式检查与 Clippy 通过；计时构建 SHA-256 `b18a3ca3695bb46cc64426eb4949bf57ddc0b2f3ca28df53e0b8bc90f31a06eb`，分配插桩构建 `f77e585bb1120a4c6e96f0f24cc63891b98ba48dec3f3e5507450e781a572240`。

一次探索性筛选以候选 D 为对照、D2 为候选（8 组、每档 1 例、full 层、4 对 × 10 样本，同机仍有其他编译）：54 个成功计时的案例契约变化 0；全体中位比 0.958，alg-compare 0.761，systems 0.898，real_algebraic 0.934，multivariate 0.941，numerics 0.990；区间低于 1 的 32 例、高于 1 的 0 例。

D2 的正式目标：以候选 D 为对照，real_algebraic 组 full 层中位比 ≤ 0.95；允许回退：其余各组 full 层中位比 ≤ 1.03；契约变化必须为 0；峰值字节求和比 ≤ 1.05。组合改为工具分支依次合并 D、T、D2 的 `perf/advanced-combined` / `8ea8b28344c6917484e681dcbfd37ddd9b7183b1`，计时构建 SHA-256 `37ae3624db13d0332e77ae4dc7b37a3712d08d2619b78d9e1229a50e72bbefec`，分配插桩构建 `0fa9a254e1c470c988a6b8b20020985209e0853e8bdb2611faebdf0859abbd69`；原先登记的两候选组合 `00419fc` 不再作为组合对象，其 475 项测试结果只说明当时的提交。正式运行的次序为：A/A、D 对基线、T 对基线、D2 对 D、组合对基线。

资料核对的结论与出处：

- GMP 只在不足 3 个 limb 时使用二进制 GCD，更大的操作数用 Lehmer 算法，再大用 HGCD（[GMP 手册：Subquadratic GCD](https://gmplib.org/manual/Subquadratic-GCD)）。`num-bigint` 对任意长度使用 Stein 二进制 GCD，这与本机采样中 `gcd` 与逐位右移占比高相符。
- FLINT 的有理数加法只对分母的最大公因子做约分，小操作数内联存储（[FLINT fmpq 文档](https://flintlib.org/doc/fmpq.html)）；Casxi 的 `sum_owned` 已采用同类的分母 GCD 约分，因此本轮没有把它列为候选。
- 实根区间细化可用 Abbott 的二次区间细化（QIR），在有理数运算下由二分的线性收敛过渡到二次收敛（[arXiv:1203.1227](https://arxiv.org/abs/1203.1227)）。P04 已评估过保区间 Newton 且收益有限，QIR 留作有文献依据的后续候选，本轮未实现。

三个候选合并后的重新采样显示 GCD 已不在 `alg-compare`、`msolve`、`field-factor` 的前列，`multivariate_mfactor_004` 仍有约四分之一样本在 `gcd` 及其移位中。针对一般（非二进）有理数的更快多精度 GCD（机器字快路径加 Lehmer）因此保留为下一轮候选，本轮不实现。上述各次 7 秒 soak 的请求数（基线 → 三候选合并）为：`alg-compare_013` 11,192 → 71,225，`msolve_014` 3,510 → 7,970，`field_factor_000` 5,115 → 11,735，`mfactor_004` 19,325 → 41,886；这是带采样器的吞吐观察，不是成对计时。

## cas/P06/T01–T02：阶梯语料与默认预算声明（源码侧）

分支 `test/advanced-hotspot-ladders`，在 `d87d2bc` 之上四个本地提交：`ffb239e`（默认预算拒绝的显式声明）、`7b28454`（常数与二次参数方程的参考证书）、`afc4eee`（六组阶梯）、`796fc8f`（文档）。只改 Python 工具、夹具与文档，没有 Rust 改动。下列结果由执行该任务的子 agent 报告；本记录另行复核了提交、语料计数、阶梯分布、生成器 `--check` 与 `test_profile_advanced.py`（59 项通过），其余按报告转述。

- **语料**：1,312 → 1,436 个输入。新增 108 个默认预算成功输入、8 个声明拒绝及其 8 个扩大预算配对；原 1,312 个输入的 ID、顺序与内容不变，TSV 保持原字节前缀。`advanced-profiles.json` SHA-256 `45f2973a464f63475cbe646542e44a66bf4891bc7e7e43ff3a86e11eaeb8e309`，`advanced-profiles.tsv` `30d6684f2e39ea227f41569dc31878c2079e2a9de5a334920dd31718050a3fff`，`advanced-coverage.json` `eda4ab65318ac209093f0aff8e95d3253495715811342699559399c4d936378b`；压力语料未变。
- **阶梯**（默认预算成功的规模档，每档 4 例）：complex 的 `complex-roots` 2–6 与 `principal-root` 2–4；equations 的 `f-solve` 0–2；number_fields 的 `field-factor` 2–5 与 `field-value` 2–4；real_algebraic 的 `alg-compare` 2–6 与 `radical` 2–4；real_sets 的 `ineq` 2–6 与 `rel-and` 2–4；systems 的 `msolve` 2–4。`field-factor` 6 次与 `msolve` 5 变量在默认预算下不成立，按声明拒绝加扩大预算配对单列。
- **选择器**：`select_cases` 未改。在全部 1,436 个输入的真实预检上为 15 组各选出两个相邻规模，共 30 例（原 18 例）；六个缺口组分别选中 `complex-roots` 3/4、`f-solve` 0/1、`field-factor` 3/4、`alg-compare` 3/4、`ineq` 3/4、`msolve` 3/4。函数求解器只完成不超过二次的情形，所以 equations 的阶梯是 0/1/2。systems 与 equations 各只有一个阶梯族。
- **默认预算声明**：复现了恰好 63 个 numerics/approx 输入（64 位 15 个，128/256/512 位各 16 个）在 100000 额度下返回 ResourceLimit；它们现在声明为 `expected_outcome: ResourceLimit`、`stratum: default_budget_boundary`，ID/参数/预算不变，64 个 `_expanded` 配对不变且全部成功（63 个对应配对的 work 为 102,532–4,270,141）。分区改由声明推导；声明与实际在任一方向不符都成为预检失败并写入 `expectation_gaps`，`collect` 拒绝该归档，重放器检查同一绑定。同一组真实观测对 `d87d2bc` 的声明产生 126 个差异，对新声明为 0。numerics 有 136 个不同的正常成功实例，其中仅靠默认预算成功的 49 个（下限 48），没有新增 numerics 输入。
- **验证**（报告值）：生成器 `--check`、377 项 Python 单元测试（2 项因缺 Sage/Giac 跳过）、全部输入两层在声明预算下的两次运行（5,744 个观测一致）、分配与生命周期 12,924 个观测、格式与 Clippy、`cargo test --locked --release` 460 项、`validate.py --functional-only` 34/34（收据 `artifacts/validation/20261013T024445.617252Z/summary.json`，绑定 `796fc8f`）均通过。`cargo test --locked --all-targets` 同样只在无参数的 `advanced_resources` 基准处失败。全量预检由未提交的脚手架驱动（与 `freeze` 相同的两个进程加已提交的 `declare`/`coverage`/`select_cases`），没有在本机跑完整 `freeze`。一次 21 输入的开发冒烟在 macOS `sample` 对未改动的 `ode_stress` 超时处失败，8 输入的重试 COMPLETE；两者都是不具备发布资格的开发归档。

余量最紧的档位是 `field-factor` 5 次（87.7k–89.3k / 100k）与 `msolve` 4 变量（约 76k）；将来若 work 计量变化，这些档位会以声明差异的形式暴露。runner 成本随之上升：输入增加约 9.5%，Callgrind 案例从 18 增至 30，每例 180 秒上限。**六组热点缺口并未关闭**：没有 Callgrind 图，没有 Linux 上的冻结与采集，Sage/Giac 未执行；T01/T02 保持 IN PROGRESS。

## cas/P06/T07：参考证书存储（源码侧）

分支 `feat/reference-certificate-import`，在 `d87d2bc` 之上六个本地提交：`dc1f24b`、`91d0490`、`1b3f297`、`40d6b76`、`66f9474`、`7be9ecf`；不改 Rust。本记录复核了提交与 `test_reference_certificates.py`（39 项通过），其余按子 agent 报告转述。

- **存储**：`scripts/reference_certificates.py` 提供 `export`、`verify`、`audit-import`。存储 schema 为 `casxi.reference-certificate-store.v1`，各表项以其规范 JSON 的 SHA-256 为键，加载时重算全部标识并拒绝未知字段，因此条目无法携带计时。查找键 `casxi.reference-certificate-key.v1` 含套件、输入、层次、契约、精度、预算、结果类别、引擎、引擎身份（版本、运行时、可执行文件、已加载原生库或已安装包内容、Sage 镜像）、适配器与验证器身份。
- **接入**：advanced 与 basic/core 两个采集器已接入，`freeze` 接受 `--reference-store` 和 `prefer|require|ignore` 模式。命中时不启动外部引擎，但验证器仍对 Casxi 的两层答案核验；命中的引擎不进入该案例的 `plan.engines`，没有诊断、迭代数、时钟校准、原生进程或样本，批次数与轮换由剩余引擎推导。未使用存储的归档不含新字段，校验不变。审阅器从归档重算每个身份、键与查找，拒绝占用计时位的存储项、以 UNSUPPORTED 存储项支撑的单元以及 `require` 归档中的计算项。
- **未接入**：**matrix 采集器完全没有接入**——其计划、导出、审计与成本模型要求每个请求五个引擎齐全并按批整体轮换，逐单元替换会破坏轮换规则；命名了导入的 matrix 索引会被拒绝，矩阵参考仍然每次重算。因此这还不是“通用”导入器。
- **实际运行过的端到端检查**：本机没有 COMPLETE 的 Linux 研究归档，`v03-integration` 下的真实归档均为 FROZEN，只读取未修改（其后这些本地展开件已按清理决定删除，GitHub 上保留至 2027-01-09）。对它们默认导出被拒绝；`--allow-ineligible` 导出 5,531 条并全部标为不合格，在 macOS 上按设计不可能命中。本机 macOS 的开发归档上：advanced 6 输入 `require` 模式 12/12 命中、`references.json` 逐字节相同、原生进程 132 → 72；`prefer` 模式 12 命中加 4 个未命中计算；core 归档导出为合格的 90 条，带存储重新采集 90/90 命中，原生行 28,800 → 14,400，证书相同，重放与 `audit-import` 通过。
- **验证**（报告值）：新测试 39 项与 17 个相关既有测试文件通过；格式与 Clippy 通过；`validate.py --functional-only` 首次在 `release-build` 的 900 秒单命令超时处失败（当时同机还在跑导出演练），重跑 34/34 通过，收据 `artifacts/validation/20261013T024001.832604Z/summary.json` 绑定 `7be9ecf`；本地链接检查与 `git diff --check` 通过。
- **未运行或不确定**：没有生成具备发布资格的 advanced 存储；basic 范围的命中采集未执行；完整的 `release_capability_evidence.audit` 未在含存储项的真实归档上运行；Sage/Giac 证书的导入只有伪造身份的单元测试；执行预算链未带存储项运行；`reference-study.yml` 新增的两个可选输入未被执行。包身份包含带 venv 路径 shebang 的控制台脚本，venv 迁移后查找会是过期而非命中。

T07 保持 IN PROGRESS：缺 matrix 接入，缺一份真实完成的 Linux 研究归档上的导出与命中验证。

## Repository 盘清理

用户要求“清理 repository 盘删掉不需要的数据、构建对象和工作树”。清理前逐项清点了目录大小、各工作树的分支/合并/同步/未提交状态与被忽略内容，并检查了使用该盘的进程。可用空间由 0.98 GiB 升至 50.07 GiB（119 GiB 的卷已用 58%）。

未经询问直接执行的只有可再生或已结束且无独有内容的对象：

| 范围 | 动作 | 回收 |
| --- | --- | ---: |
| calculator | 删除 `v03-integration/target` 与主 checkout `repos/casxi-cas/target` 两份构建缓存，删除前登记其中 CLI 可执行文件的 SHA-256 | 6.99 GiB |
| calculator | `git worktree remove` 已合并且干净的 `casxi-cas/release-ci-baseline`（detached `v0.2.0`，只含 target）与 `casxi-build/cas-features`（`docs/cas-nonlinear-modeling` 已在 main） | 0.27 GiB |
| calculator | 删除 `pi5-os-lite-setup` 中展开的系统镜像；先核对其 SHA-256 等于 `.img.xz` 解压结果，压缩包保留 | 2.87 GiB |
| code | 移除 25 个已合并、与上游同步、干净且被忽略内容仅为依赖/缓存的工作树（self-website 7、homelab 12、homelab-build 5 等）；3 个未合并 agent 工作树只删 `node_modules` 与 `.next`；主库的 `.next`、`test-results`、`.cache` | 8.99 GiB |

其余三项先向用户列出再按其选择执行：

- **退役工作树归档只留源码与清单**：`archives/retired-worktrees/20261011T205300Z` 中 19 个 CAS 项的 `payload/artifacts`、`payload/.venv`、`preserved-target` 等 55 个目录共 23.81 GiB 被删除，归档由约 24 GiB 降至 147 MB。`source.bundle`、源文件清单、快照、Git 暂存边界、未提交补丁以及 `payload/` 中的源码保留。**P02–P05 历史实验的原始计时样本与旧可执行文件因此不可恢复**，相关历史记录中指向这些原件的路径不再存在；结论仍以各历史记录为准。归档目录内新增 `REDUCTION-20261013T030537Z.md` 说明缩减，原 README 未改写。
- **删除可重新下载的 CI 展开件**：`v03-integration/artifacts` 下 strict 38135554829 与 7 份 monitor 的本地展开共 5.29 GiB。删除前用 GitHub API 回读，8 份 Actions artifact 均未过期，保留至 2027-01-09；重新下载命令写在清理收据里。失败证据留存包 `failed-evidence-retention-20261011` 与各次审阅的小原件、metadata 目录保留。该工作树现为 1.6 GiB。
- **homelab-build 已合并工作树的私有证据压缩归档后移除**：11 个工作树的 `progress/workstreams/*/private` 打成 `code/archives/homelab-worktree-cleanup-20261013T030537Z/*.private.tar.gz`，逐成员从归档重读并与逐文件清单（SHA-256、大小、权限）比对通过后才移除工作树。这些证据多为已压缩内容，5.69 GiB 只压到 5.42 GiB，这一项实际回收很少。

明确没有动的：`casxi-system` 主 checkout（约 32 GiB，其 `artifacts` 与 `work` 在清理期间仍被另一会话写入）、四个 casxi-system 形式化工作树（其中 `lean-wait-refinement` 7.1 GiB）、`casxi-build/kernel-formal-roadmap`、仍在使用的 `nonlinear-modeling`（四个 0.4 工作树共用其 `.venv`）、所有未合并/未发布分支的工作树、有未提交改动的工作树、一个被锁定的 agent 工作树，以及各仓库中失效的 worktree 登记。分支未删除，远端未改动。

收据：`projects/calculator/archives/disk-cleanup/20261013T023911Z/` 与 `20261013T030537Z/`，`projects/code/archives/disk-cleanup/20261013T025701Z/`，以及上述 homelab 归档目录内的 `cleanup-result.json`、`SHA256SUMS` 与逐工作树清单。

清理与验证的相互影响：`perf/advanced-combined` / `8ea8b28` 上的首次 `validate.py --functional-only --with-all-references` 恰在归档删除与压缩期间运行，于 `integer-reference-release` 以 300 秒单命令超时失败（收据 `artifacts/validation/20261013T031438.140553Z/summary.json`，SHA-256 `890d055167fd3b552c0cfda561bb7ccadcb4710a28480a217ac85f2e1d77c098`，结果 FAILED，保留）。此前 67 步通过，同一检查的 debug 版用时 23.6 秒。随后直接复跑该检查两次均 PASS（994 个请求），但墙钟分别为 242 秒与 56 秒而 CPU 仅约 4 秒；逐请求计时显示 994 个子进程在候选与基线可执行文件上合计都只有约 4 秒。因此超时来自脚本自身在外置盘上的文件读写被清理 I/O 阻塞，不是数学结果或候选的计算时间；这一判断基于上述计时，没有对 I/O 做直接测量。完整验证在清理结束后重跑，结果另记。

## 三候选组合的完整功能验证

清理结束、外置盘空闲后，在 `perf/advanced-combined` / `8ea8b28` 上重跑 `.venv/bin/python scripts/validate.py --functional-only --with-all-references --correctness-timeout-seconds 1800`：84 步全部退出码 0，结果 PASS，工作树干净，全部参考分组启用；收据 `artifacts/validation/20261013T035328.793968Z/summary.json`，SHA-256 `378da844463836fc49a417d41e5f0714c3f09219928ed6fc4163aafc807ac7b9`。同一提交上 `cargo test --locked` 的 debug 与 release 各 81 个目标、478 项通过。此前在清理期间超时的那份 FAILED 收据保留，两份收据都绑定改写前的提交号。验证与清理同样的教训是：收据生成依赖外置盘 I/O，不应与大批量删除或压缩并行。

## 去除共同作者行后的提交对应

用户选择在整合时改写已有本地提交、去掉 Claude 共同作者行。对 `casxi-cas` 的七个未推送分支执行了只改提交信息的 `git filter-branch`（范围 `^d87d2bc`），对协调分支 `docs/cas-v04-performance` 执行了同样的改写（范围 `^origin/main`）。逐提交核对：源码树哈希、标题、作者与日期均不变，`Co-Authored-By` 计数为 0，各工作树保持干净；原提交留在本地 `refs/original/` 下，未推送任何内容。由于父提交改变，本无该行的 `1206ade` 与三个合并提交也获得了新哈希。

此前各节、预登记、可执行文件身份与两份验证收据里的提交号都是改写前的；它们与下表右列的提交源码树相同，可执行文件不嵌入提交号（基线从不同提交重建后逐字节相同），因此已登记的 SHA-256 继续有效。

| 改写前 | 改写后 | 标题 |
| --- | --- | --- |
| `a10e493c754f` | `d859a65e94c8b6743c9b5a7372a68020f2f06ebf` | feat(profiling): pair advanced baseline and candidate builds |
| `acb9a6ffff03` | `e0a93f4f727065b14e03f1750b020aece1f5cba7` | feat(profiling): pair request allocation counters by variant |
| `2359e5de7114` | `7e806ce8c62b7dda7a674db2a9a8b2bb78152300` | perf(number): normalize dyadic rationals by trailing zeros |
| `30d05c960a5a` | `b27880856c90c91a8b30c97986ab5deed98e3019` | perf(context): read the deadline clock at bounded intervals |
| `1206ade5adde` | `ab65f3aa292261acf8e69636405547ebe3a0317f` | perf(number): halve and renormalize dyadic values by shifts |
| `f20e84b711fc` | `b592889e5d70ba99211124bb6c72228c6b9383fc` | Merge branch 'perf/dyadic-rational-paths' into perf/advanced-combined |
| `00419fcc5f41` | `febb876cd20b7637912c90343231a3b5a7cab7bc` | Merge branch 'perf/deadline-poll-interval' into perf/advanced-combined |
| `8ea8b28344c6` | `a0a3c49dd0f8fe0682582ccabe24cb8ce4fa6b25` | Merge branch 'perf/dyadic-division-and-points' into perf/advanced-combined |
| `ffb239eb3adf` | `2dd95b2f0fdda74fb4d56d61e3e0b9dd31afa564` | fix(profile): declare default-budget numerics refusals explicitly |
| `7b28454c685e` | `7000f32b14e485a5dbb91882534b77381108b52f` | feat(reference): verify constant and quadratic parameter equations |
| `afc4eee31aba` | `a5d12e23b4c8ef64e5cb6737b469501ad789e611` | test(profile): add adjacent-size ladders for six hotspot gap groups |
| `796fc8fbc4a2` | `3f8c0840417f38fba7a979cb3fd235145228b3b3` | docs(profile): describe size ladders and declared budget refusals |
| `dc1f24b2ea7f` | `2f084c66a716d30d03c912061bc47736c45dbea7` | feat(evidence): add reference certificate store and exporter |
| `91d0490c291b` | `a4b040b037904f859082be7ce55cfc5b7dbbce2c` | feat(profile): reuse stored certificates in advanced freeze |
| `1b3f2970664f` | `469c5a3509e37f2024d8e9bbc30242170632d785` | feat(profile): reuse stored certificates in basic and core freeze |
| `40d6b76a7af3` | `6038c78ec62ddf856d0d76475d147a06938aff34` | feat(evidence): audit stored reference certificate cells |
| `66f9474bcdc1` | `9ea6ce48edb997ab96701cc22d8c0b3132cc6606` | docs(evidence): document the reference certificate store |
| `7be9ecffa623` | `4c04c6ddf4509e0bcb8f6e2fbe0e5d168c3ee600` | docs(evidence): state identity probe and Giac rebuild limits |

协调分支：`3314d18` → `d173274bc`，`6f61af5` → `19a020a9b`，`aadeda2` → `0389730fe`。各分支当前位置：`perf/advanced-first-round` `e0a93f4f7`，`perf/dyadic-rational-paths` `7e806ce8c`，`perf/deadline-poll-interval` `b27880856`，`perf/dyadic-division-and-points` `ab65f3aa2`，`perf/advanced-combined` `a0a3c49dd`，`test/advanced-hotspot-ladders` `3f8c08404`，`feat/reference-certificate-import` `4c04c6ddf`。

整合分支 `perf/v04-integration` 已从 `perf/advanced-combined` 建立并合入阶梯分支（合并提交 `fa80829`，无冲突）。合入证书分支时 `scripts/profile_advanced.py` 出现实质冲突：阶梯分支把逐案例声明逻辑重构为纯函数 `declare()`，证书分支在原内联逻辑里加入了存储命中处理。该合并已中止并交回证书分支解决，要求保留 `declare()` 并把存储语义并入其中；结果另记。

## cas/P07/T00–T03：矩阵扩展语料与采集工具（源码侧）

分支 `test/matrix-extension-profiles`，在 `d87d2bc` 之上六个本地提交，均无共同作者行：`3d8c207`（语料与方法清单）、`58655c1`（采集程序中的类型化矩阵会话）、`2b4c6e9`（参考与证书）、`c75af2a`（一条管线服务多个命名套件）、`9b1cc28`（测试）、`db1b2f5`（文档）。本记录复核了提交、工作树干净、生成器 `--check` 与语料计数（757 例、8 组），其余按子 agent 报告转述。

- **设计**：没有复制第二套工具链。`scripts/profile_suites.py` 按套件登记夹具、清单 schema、参考适配器、能力名与少量策略开关；`profile_advanced.py` 的 `build`/`freeze` 接受 `--suite`，`collect`、成本模型、审计器与重放器从冻结索引读取套件，缺省为 `advanced`。采集程序仍是同一个可执行文件，`benches/advanced_resources.rs` 只增加 12 行，把 `matrix_` 前缀的组分派到 `benches/support/matrix_extension.rs`。每个案例是一个类型化会话：`let` 构造操作数，最后一条命令作用于已存储操作数；full 层从文本执行每一行，API 层预先构造并只测最后的类型化操作。`freeze` 的逐案例循环提取为 `preflight_case`，并新增只做两层预检、独立验证、逐档 work 与热点选择的 `preflight` 子命令。新套件在声明/实际结果不符、成功结果缺独立证书或某能力低于 32/48 个已验证正常实例时预检失败。
- **语料**（种子 20261013，757 个输入）：

| 组（能力） | 操作数 | 阶梯 | 正常实例 | 边界 |
| --- | ---: | --- | ---: | ---: |
| tools（有理矩阵工具） | 28 | 阶 2–32；系数位长 16/64/128；指数 8/32/128 | 118 | 9 |
| domains（扩展系数域） | 22 | 阶 2–6；代数次数 2/3/4 | 116 | 17 |
| orthogonal（正交分解与最小二乘） | 15 | 阶 2–10 含高矩阵；向量长度 4/16/64 | 88 | 6 |
| spectral（谱与规范形） | 6 | 阶 2–12 | 56 | 8 |
| svd（SVD 与伪逆） | 8 | 阶 2–8 含长方形 | 57 | 5 |
| functions（矩阵函数与线性系统） | 9 | 阶 2–8；多项式次数 2/8/32 | 70 | 7 |
| numeric（数值矩阵） | 13 | 阶 2–16；精度 64/128/256 | 101 | 10 |
| sparse（稀疏与迭代求解） | 14 | 阶 4–512；带宽 1/2/4/8；密度 5–40%；精度 40/64/128 | 80 | 9 |

  结构化族含 Hilbert、Vandermonde、带状、低秩、正定/不定、复 Hermitian、幂零、亏损、重特征值与 128 位病态 Hilbert。声明的边界结果为 ResourceLimit（含扩大预算配对）、SingularMatrix、DimensionMismatch、OutsideDomain、InvalidMatrix、UnsupportedValue，以及有证书的条件/保留/未收敛结果。压力语料每组一个长会话：8 组均为 5/5 严格限额探针拒绝并回滚、3/3 接收探针不改输入、40/40 取消发生在运行中。
- **真实预检**（最终源码，`sympy,flint-arb`，两层、声明预算）：757 个输入中 686 个验证成功、22 个有证书的边界结果、49 个声明的拒绝/错误，声明差异 0、失败 0。热点选择为 8 组各选出两个相邻规模：tools 的 `lu_dense` 8/16、domains 的 `inverse_sqrt2` 2/3、orthogonal 的 `qr_dense` 3/4、spectral 的 `eigenstructure_rational` 3/4、svd 的 `svd_rational_spectrum` 3/4、functions 的 `exponential_rational_spectrum` 3/4、numeric 的 `qr_dense_order` 3/4、sparse 的 `conjugate_gradient_jacobi` 8/16。各档 work 例如 `lu_dense` 4 阶 541–1,404、32 阶 60,648–105,988；`conjugate_gradient_jacobi` 4 阶 1.64M、32 阶 81.9M。
- **参考支持**：SymPy 与 flint-arb 逐案例层登记；numeric 组 222 个单元中 202 个由 flint-arb 支持、SymPy 为 0，domains 与 svd 组 flint-arb 为 0。NumPy/SciPy 与 mpmath 对全部 1,514 个案例层单元都是 UNSUPPORTED 且不可请求；Sage 与 Giac 可请求但本机为 NOT_REQUESTED。
- **验证**（报告值）：两个生成器 `--check` 通过，原 advanced 的五个夹具哈希不变；Python 测试 389 项（新增 37 项，`.venv` 下 2 项跳过）；13 个输入、覆盖全部 8 组的开发 `freeze`→`collect` COMPLETE（6,396 原生行、78 分配、39 生命周期、328 资源行、8 份 macOS 采样栈，Callgrind NOT_RUN），重放通过；原 advanced 套件在改动前后的 9 例对照中 12 个文件逐字节相同，计划与索引只在时间戳、迭代数、依赖清单等身份字段上不同；格式、Clippy（含 `--all-features`）、`cargo test --locked --release` 460 项、`validate.py --functional-only` 35/35（收据 `artifacts/validation/20261013T035632.588732Z/summary.json`）、链接检查通过。
- **`--all-targets` 的失败属于基线**：该子 agent 在未改动的 `d87d2bc` 上复跑，`cargo test --locked --all-targets` 同样只在无参数的 `advanced_resources` 基准处失败；这补上了前文“未在基线复跑”的缺口。

未完成与须知：

- 没有对全部 757 个输入做完整的 `freeze`/`collect`，没有 Callgrind，Sage/Giac 未执行，审计器 `release_capability_evidence.audit` 未在该套件的归档上运行（需要主发布收据）。成本探针跑完原生轮与非原生阶段后停在仅 Linux 可用的 Callgrind 要求处，模型报告 BLOCKED。
- `release-policy.json` 未改：八个能力仍是 `suite: null`，审计器的登记下限对它们尚不生效，目前由生成器与采集器强制 32/48。是否登记留给 T04 的正式采集与审阅阶段决定。
- 未计时并在清单中说明理由的方法：`dmat-rational-canonical`、带 2×2 主元块的 LDL、`nmat-schur-*`（本机无等价参考）、`pmat-specialize`、构造器与算子树构建。精确谱、SVD 与矩阵函数的输入限于有理、二次或 Gauss 谱。
- 较弱的证书：区间稀疏求解只在精确名义解处核验；迭代求解的参考是同一残差契约下的 Arb 直接求解而非 Krylov 方法；数值残差容差沿用功能验证器，特征对残差界是该子 agent 自定的保守值。
- 采集中观察到、未修改的库行为：一般稠密整数矩阵的 `nmat-lu 64` 在 8 阶（及部分 4 阶）以 `insufficient_precision` 结束，因此 LU 阶梯改用对角占优输入；`smat-solve` 对区间因子加有理右端的域不匹配报告为“incompatible sparse matrix shapes”。两者应交功能主线评估，本轮没有改动行为。
- 该分支与阶梯分支在 `scripts/profile_advanced.py` 同一段逻辑上冲突（一边提取 `preflight_case`，一边提取 `declare()`），与证书分支也在同一处相交；三者的合并尚未完成。

这些是 P07 的源码侧工具与本机预检。T00 的覆盖矩阵与方法清单已在分支内成形，T01–T03 的正式采集、参考比较与审阅均未执行；P07 各任务保持 IN PROGRESS / NOT RUN。

## 正式成对实验改在 Homelab runner 上执行（运行前登记）

预登记的本机正式实验尚未启动时，用户指示“实际的性能测试可以放到 homelab 上去跑，不必在本机”。据此本机正式运行取消，记为 NOT RUN；已为它准备的可执行文件与运行脚本不再使用。实验改由 CAS 既有的自托管 Linux runner（`casxi-perf-linux-x64`）通过 GitHub Actions 执行，这同时意味着首次把候选分支推送到远端。本节在推送与触发之前写定。

- **工具**：分支 `ci/advanced-pair-study` / `35f0e7d44a33c8a93766a52511ac98533c357f21`，在 `perf/advanced-combined` 之上增加一个提交 `35f0e7d`：`scripts/advanced_pair_study.py`（5 个单元测试）按完整提交哈希在独立的 detached 检出中以锁定的 release 配置构建计时与分配插桩两种采集程序，再按给定顺序逐对调用成对比较；`performance.yml` 新增仅限手动触发的 `advanced-pairs` 作业，排在主采集作业之后以免共用设备，没有 PR、push 或定时触发。本机用两个提交、两个案例做过一次端到端冒烟（COMPLETE，契约变化 0），`actionlint` 与全部 365 项 Python 测试通过。
- **比较对**（改写后的提交，源码树与预登记的提交相同）：
  - `aa`：`d87d2bc5b4a7f00fad993b150cde5775557deebc` 对自身；
  - `dyadic`：`d87d2bc5b4a7f00fad993b150cde5775557deebc` → `7e806ce8c62b7dda7a674db2a9a8b2bb78152300`；
  - `deadline`：`d87d2bc5b4a7f00fad993b150cde5775557deebc` → `b27880856c90c91a8b30c97986ab5deed98e3019`；
  - `dyadic2`：`7e806ce8c62b7dda7a674db2a9a8b2bb78152300` → `ab65f3aa292261acf8e69636405547ebe3a0317f`；
  - `combined`：`d87d2bc5b4a7f00fad993b150cde5775557deebc` → `a0a3c49dd0f8fe0682582ccabe24cb8ce4fa6b25`。
- **不变的设定**：输入为 `d87d2bc` 的冻结语料中全部声明成功的输入，每档前 2 例，full 与 api 两层；6 对、每批 20 个块、块目标 2 ms；每个比较只运行一次，不追加、不删样本、不重跑到满意为止。各候选的目标、允许回退、契约变化为 0、分配上限以及“A/A 的组中位比偏离 1 超过 3% 则该组证据不足”的规则均按前文原样适用。
- **与原登记的差异**：平台由 macOS arm64 改为 runner 的 Linux x86-64，可执行文件在 runner 上从同一源码构建，其 SHA-256 以运行产出的 `study.json` 为准，前文登记的本机 SHA-256 不适用于这次运行；runner 上的其他负载不受本任务控制，以每对前后的负载均值如实记录。
- **同一次触发的主作业**会按日常设定对该分支（含三个候选）与冻结基线 `1fb3165` 做 94 个主案例的自身配对，这是附带的回归观测，不属于预登记的五个比较。
- 本次授权的范围是在 Homelab 上运行实际性能测试及为此所需的分支推送与工作流触发；没有合并、PR、标签、发布或 Linear 写入。runner 上的结论仍只决定候选是否进入整合，采用与新基线由 cas/P06/T06 在整合后的精确候选上作出。

## Homelab 运行的触发

- 推送前回读远端：`main` 为 `d87d2bc5b4a7f00fad993b150cde5775557deebc`，`ci/advanced-pair-study` 不存在，CAS 仓库没有进行中或排队的运行。`git push -u origin ci/advanced-pair-study` 成功，远端回读为 `35f0e7d44a33c8a93766a52511ac98533c357f21`；该分支的全部提交信息中没有共同作者行。只推送了这一个分支，其祖先包含工具提交与三个候选。
- 2026-10-13T05:01:25Z 以 `workflow_dispatch` 触发 [运行 38349305951](https://github.com/erthoaers/casxi-cas/actions/runs/38349305951)：`sampling=standard`、`baseline=1fb3165f6a86be4d91efc9b509f5c381e90c75f9`、`advanced_per_family=2`，`advanced_pairs` 为上一节登记的五对。回读确认事件、分支与 head `35f0e7d` 一致，主作业“Self-baseline observations”处于排队状态；`advanced-pairs` 作业在主作业结束后才开始。
- 触发时结果未知。运行的终态、原件核对与对照预登记目标的结论在其完成后另记；在那之前不对候选的 Linux 性能作任何陈述。

## Homelab 运行结果与候选结论

[运行 38349305951](https://github.com/erthoaers/casxi-cas/actions/runs/38349305951) 于 2026-10-13T06:44:20Z 以 success 结束，只有 attempt 1。主作业 05:02:04–05:36:20Z，`advanced-pairs` 作业 05:37:33–06:44:20Z。两个 Actions artifact 均已下载到组件 `artifacts/homelab-38349305951/`，GitHub 上保留 90 天：

| Artifact | 字节 | 本地核对 |
| --- | ---: | --- |
| `cas-advanced-pairs-38349305951-1` | 39,507,175 | `study.json` SHA-256 `e7f71e3814bd09d7f880eb1aae522c1324e6842f455bb959afad13e655f9b78c`，状态 COMPLETE；10 个可执行文件、5 份报告与各自 `raw.jsonl` 的 SHA-256 逐一重算相符 |
| `cas-performance-38349305951-1` | 40,413,679 | 上传清单 COMPLETE，唯一分块 SHA-256 `8fb9bccc210ef2c84424e1284b92117da9874fe5d7f74b705315da2ff63abeaa` 与清单相符，271 个成员；只读取了其中的观测报告与收据，未做源码恢复或原始样本的独立复算 |

环境以 `study.json` 为准：节点 `wrk-01`，runner `casxi-perf-linux-x64-runner-rv9wd`，镜像 `casxi-runner:v0.1.1@sha256:9bb801b4a5e97524e57230def8f8e4477b85ed1899f80c8189b7b5866770cde1`，Linux 7.0.0-31 x86-64，可见 16 个 CPU，rustc 1.99.0。工具提交 `35f0e7d`，输入冻结于 `d87d2bc`（`advanced-profiles.json` `22b12434…`，与预登记相同）。五个被测提交的源码树与预登记提交的源码树相同；runner 上构建的可执行文件 SHA-256 记录在 `study.json`，例如基线计时构建 `7cc8ec18a56a67d711c47b14dc4edcb3e9728b91fe5fc30de6f706f458a34684`、三候选组合 `6276b4a02998d33604a468550689061e4deb69b9d2e6c7ba8f5135e517134f64`。各对运行前后节点 1 分钟负载均值在 1.29–3.15 之间，未见其他性能作业，但节点上的常驻负载不受本任务控制。

每个比较覆盖 532 个输入、1,064 个案例层，其中 1,048 个成功计时；未计时的 16 个是 8 个声明成功而默认预算下返回 ResourceLimit 的 numerics 输入的两层，两边结果一致。**五个比较的契约变化（结果、答案、work）全部为 0。**

full 层各组 p50 比的中位数（括号内为该组 p50 求和比；比值为后者/前者）：

| 组 | 例数 | A/A | D 对基线 | T 对基线 | D2 对 D | 组合对基线 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| analysis | 60 | 1.001 | 0.987 | 0.724 | 0.982 | 0.713 (0.701) |
| calculus | 30 | 0.996 | 1.003 | 0.816 | 0.985 | 0.847 (0.832) |
| complex | 10 | 1.005 | 0.994 | 0.745 | 0.945 | 0.682 (0.668) |
| equations | 2 | 0.997 | 1.005 | 0.677 | 0.994 | 0.675 (0.679) |
| functions | 42 | 1.000 | 1.004 | 0.666 | 0.993 | 0.678 (0.679) |
| integers | 138 | 1.002 | 1.010 | 0.760 | 0.986 | 0.746 (0.697) |
| multivariate | 34 | 1.002 | 1.004 | 0.691 | 0.930 | 0.624 (0.613) |
| number_fields | 4 | 1.011 | 0.971 | 0.657 | 0.960 | 0.607 (0.584) |
| numerics | 24 | 1.001 | 0.199 (0.080) | 0.954 | 0.995 | 0.164 (0.066) |
| ode | 38 | 0.999 | 0.997 | 0.673 | 0.988 | 0.665 (0.669) |
| real_algebraic | 16 | 1.002 | 0.942 (0.870) | 0.750 | 0.945 (0.928) | 0.635 (0.586) |
| real_sets | 12 | 1.003 | 0.997 | 0.706 | 0.953 | 0.673 (0.663) |
| systems | 6 | 1.008 | 0.990 | 0.707 | 0.895 | 0.613 (0.623) |
| univariate | 60 | 1.002 | 1.000 | 0.812 | 0.989 | 0.809 (0.790) |
| user | 48 | 0.997 | 1.003 | 0.645 | 0.993 | 0.643 (0.653) |
| 全体 | 524 | 1.001 | 1.000 | 0.724 | 0.984 | 0.685 |
| 区间整体低于 1 / 高于 1 | | 13 / 13 | 85 / 35 | 512 / 0 | 152 / 6 | 522 / 0 |

api 层的全体中位比依次为 0.999、0.997、0.708、0.988、0.666，各组与 full 层同向。全体 p50 求和比被少数高精度 numerics 案例主导（D 为 0.167，组合为 0.124），不代表各组的一般幅度，不作为加权加速率引用。

对照运行前登记的目标：

- **A/A 控制**：15 组在两层的中位比偏离 1 最多 1.6%（api 层 equations，仅 2 例），full 层最多 1.1%，没有任何一组超过 3%；因此各组结论都不按“证据不足”处理。
- **候选 D（二进有理数归一化）达标**：numerics 组 full 层中位比 0.199、求和比 0.080（目标均为 ≤ 0.90）；其余各组中位比最高 1.010（integers），在允许的 1.03 之内；契约变化 0；峰值字节求和比 full 0.945、api 0.920（上限 1.05），峰值增加的只有 api 层 `numerics_approx_081` 与 `_084`，各增加 16 字节（979→995、975→991）。分配次数求和比 0.26、请求字节 0.38。
- **候选 T（截止时间时钟轮询）达标**：全体 full 层中位比 0.724（目标 ≤ 0.90）；各组中位比最高 0.954（numerics），没有一组高于 1；契约变化 0；全部 1,064 个案例层的分配计数器与基线逐项相同。
- **候选 D2（二进除法与求值点规范化）达标，但余量很小**：以 D 为对照，real_algebraic 组 full 层中位比 0.945，目标是 ≤ 0.95；其余各组均不高于 1（最高 0.995）；契约变化 0；峰值字节求和比 1.000，没有峰值增加。systems 0.895、multivariate 0.930 的幅度大于目标组。
- **组合达标**：契约变化 0；各组 full 层中位比都不高于单独候选 D、T 中较好者的 1.05 倍，最接近上限的是 calculus（组合 0.847，对 T 单独的 0.816 为 1.038 倍）。524 个计时案例中没有任何一个的 p50 比高于 1，最高为 0.926（`univariate_discriminant_003`），最低为 0.029（512 位的 `numerics_approx_009_expanded`）。

需要如实保留的不利观察：

- 候选 D 使不涉及二进有理数的路径略慢。integers 组 138 例的中位比为 1.010，区间整体高于 1 的有 19 例、低于 1 的 3 例，最高 1.068（`integers_ifact_008`，约 +390 ns）；全体区间高于 1 的 35 例中，A/A 控制自身也有 13 例。这在允许回退之内，但不是噪声可以完全解释的；叠加 D2 与 T 后该组为 0.746。一个可能的原因是通用有理数路径上新增的分母判定，尚未验证；对奇数分母先做一位判定是可评估的改进，本轮未做。
- 主作业（日常设定，对冻结的 `1fb3165`，94 个主案例）报告 `79a31c57eccf7833a12cd19d854a7d43a0e37552d87ad906c95835805e128791`，收据 COMPLETE / OBSERVATIONS_RECORDED，原件 VERIFIED，telemetry PASS，功能 34 条命令完成。与此前 `main@d87d2bc` 的同设定运行 38297822569（报告 `804fba18f75d232978a33a03101f8cc662a1a259148210c852a58690afb211dc`，本轮下载读取）逐案例相除——这是跨运行比较，不是同轮配对：`algebra_resources` 56 例的 A/B p50 中位比由 0.966 变为 0.933，逐例商的中位数 0.947，`roots_refine_8` 由 0.327 变为 0.174，区间高于 1 的为 0 例；`resources` 38 例由 1.012 变为 1.027，逐例商中位数 1.012、最大 1.057（`balanced_sum_2048`），本次有 24 例区间高于 1。但 `resources` 套件本次的 A/A 中位比为 0.961，其自身控制就偏离约 4%，所以这一约 1% 的跨运行差异不能单独定性；它与上一条同轮配对中 integers 组的 +1.0% 方向一致。两次运行的 work 值逐例相同。`dense_rational_*` 相对 0.2.0 的约 +5% 在 0.3 发布时已存在并被接受。
- 这次比较是每档前 2 例的声明子集（532 / 1,249 个声明成功的输入），不是全覆盖；候选的 Callgrind 画像没有采集；只运行了一次。

结论（由执行本任务的 agent 依据上述数据作出，供用户复核）：三个候选均达到运行前登记的目标，进入整合分支。这不是采用决定，也不建立新基线：cas/P06/T06 须在整合后的精确候选上以全部输入重做同轮配对、完成组合回归并复核上面的通用路径小幅回退。本机的各次筛选结果只作过程记录，不作为证据引用。

## 整合分支与 cas/P06/T06 全量配对的登记（运行前）

- **合并链**：证书分支先合入阶梯分支（合并提交 `41f2deb`，其后 6 个提交把存储语义并入纯函数 `declare()`、补单元测试，并规定声明拒绝的输入不取证书），矩阵扩展分支再合入二者（合并提交 `6ea6d76`，其后 `66d0c8d` 让证书键包含套件、`b34eccc` 更新文档）。合并后只有一条逐输入路径：`declare()` 负责推导分区、支持单元、差异与计时计划，`preflight_case` 是唯一的进程步骤，`freeze` 与 `preflight` 是它仅有的调用者；矩阵套件原先自有的声明核对改用同一个 `expectation_gaps` 机制。矩阵扩展套件的证书存储经共享代码可用（开发归档上 24 命中、与不带存储的证书逐字节相同），尚未做过具备发布资格的导出。子 agent 报告在 `b34eccc` 上 `.venv` 的 476 项 Python 测试、757 个输入的全量预检（686 / 22 / 49 / 0 / 0，与合并前相同）、`cargo test --locked --release` 460 项与 `validate.py --functional-only` 35/35 通过；advanced 套件相对证书分支单独的产出，语料/参考/覆盖文件逐字节相同，索引的 `dependencies` 多出 `scripts/profile_suites.py` 与 `benches/support/matrix_extension.rs` 两项。
- **整合分支** `perf/v04-integration`：在三候选组合与阶梯分支之上依次合入 `ci/advanced-pair-study`、`test/matrix-extension-profiles`（`31c352e`，均无冲突），新增 `554fc92` 为证书存储测试加上缺少参考环境时的跳过（此前系统 `python3` 无 SymPy 时 34 项报错，现为 489 项通过、82 项跳过），再合入 `ci/advanced-pair-coverage` / `bf31aa8`（成对工具可从指定提交取输入夹具，全量运行时把声明拒绝的输入也纳入契约比较）。最终提交 `2203c68beba32757062fa38e3bc41d361d3df3f1`，全部提交信息无共同作者行。
- **功能验证**：`554fc92` 上 `validate.py --functional-only --with-all-references` 85 步全部通过，工作树干净，收据 `artifacts/validation/20261013T072941.894730Z/summary.json`，SHA-256 `6d42a52789f8265e67171177d60b6bbdb983330c6682143b32d4f104cc66c779`。最终提交相对它只改动 6 个 Python/工作流/文档文件，其 490 项 Python 测试与 `actionlint` 通过；最终提交上的同一完整验证在登记时仍在运行，结果另记。

cas/P06/T06 的全量成对运行在触发前登记如下，同样只运行一次、不追加或删除样本：

- 触发 `performance.yml` 于 `perf/v04-integration` @ `2203c68beba32757062fa38e3bc41d361d3df3f1`；比较对为 `aa`（`d87d2bc5b4a7f00fad993b150cde5775557deebc` 对自身）与 `integration`（`d87d2bc5b4a7f00fad993b150cde5775557deebc` → `2203c68beba32757062fa38e3bc41d361d3df3f1`）；`advanced_per_family=0`、`advanced_corpus_commit=2203c68beba32757062fa38e3bc41d361d3df3f1`，即整合提交的 1,436 个输入全部纳入，其中 71 个声明拒绝的输入只比较契约、不计时；两层，6 对 × 20 块 × 2 ms。
- 目标：全部输入的契约变化为 0；numerics 组 full 层中位比 ≤ 0.90，全体 full 层中位比 ≤ 0.90；任何一组在任一层的中位比不高于 1.03；峰值字节求和比 ≤ 1.05。A/A 某组中位比偏离 1 超过 3% 时该组记为证据不足。
- 须在结果中逐项列出：区间整体高于 1 的案例数及最大者（复核候选 D 在通用整数/有理数路径上的回退是否在组合中仍可见）、各组中位比、分配计数器的汇总。
- 该运行的候选侧逐案例 p50 与分配数据将作为整合提交在新语料上的 Casxi 自身基线记录；带参考引擎与 Callgrind 的完整画像基线不在这次运行内，仍属未完成。主作业照常对 `1fb3165` 做 94 个主案例的观测。

推送前远端 `main` 仍为 `d87d2bc`，CAS 仓库无进行中的运行；`git push -u origin perf/v04-integration` 后远端回读为 `2203c68beba32757062fa38e3bc41d361d3df3f1`。2026-10-13T07:37Z 以 `workflow_dispatch` 触发 [运行 38363805386](https://github.com/erthoaers/casxi-cas/actions/runs/38363805386)，参数即上述登记。远端现有两个本轮推送的分支：`ci/advanced-pair-study` 与 `perf/v04-integration`；没有 PR、合并或标签。结果另记。

## cas/P06/T06：整合提交的全量配对结果

最终整合提交 `2203c68beba32757062fa38e3bc41d361d3df3f1` 的本机完整验证（`validate.py --functional-only --with-all-references`）85 步全部通过，工作树干净，收据 `artifacts/validation/20261013T073623.558425Z/summary.json`，SHA-256 `a684cc6dcab2c4ac5245943022bc207b6be1ecfd284fe1c351057c862f866d03`。

[运行 38363805386](https://github.com/erthoaers/casxi-cas/actions/runs/38363805386) 于 2026-10-13T09:32:01Z 以 success 结束（attempt 1；主作业 07:37:36–08:12:13Z，`advanced-pairs` 08:13:26–09:32:01Z），节点 `wrk-01`、同一 runner 镜像、Linux x86-64、rustc 1.99.0。两个 artifact 已下载到组件 `artifacts/homelab-38363805386/`：

- `cas-advanced-pairs-38363805386-1`（20,541,079 字节）：`study.json` SHA-256 `7c1d7fea4f5d3398f20647ebbd9c22504faebc038d1e7a29140b492b039825c7`，状态 COMPLETE；4 个可执行文件、2 份报告与各自原始样本的 SHA-256 逐一重算相符。输入取自整合提交，`advanced-profiles.json` 为 `45f2973a…`，与阶梯语料一致。基线计时构建 `7cc8ec18…` 与上一次运行逐字节相同，整合提交计时构建 `c99d6ec636b3fec7e18747737231eaccf98556f5b4a7d9bcf0b52919658c7023`。报告：`aa` `8ff8ccb051b8aba76de3d3ca4817898588b8ade3db9b69b0143f347086bfb2fc`，`integration` `40499dd4af461e346d620f12dab321d6376cfd669ea8e095264bc08d59745b1d`。
- `cas-performance-38363805386-1`（40,811,743 字节）：上传清单 COMPLETE、275 个成员，分块 SHA-256 `dcb3a3bdefc86c8d6cd9ca5828e73378cfed7d3021d38a67771d0e11f79e9e18`；只读取了报告与收据。

两个比较各覆盖 1,436 个输入、2,872 个案例层：2,730 个成功计时，其余 142 个是 71 个声明拒绝输入的两层，两边都如声明返回 ResourceLimit。**契约变化为 0**，分配插桩的 2,872 行契约也全部一致。运行前后节点 1 分钟负载均值 1.33–2.91。

| 组 | 例数（每层） | A/A full | 整合对基线 full（求和比） | 整合对基线 api |
| --- | ---: | ---: | ---: | ---: |
| analysis | 120 | 0.999 | 0.716 (0.711) | 0.718 |
| calculus | 48 | 0.999 | 0.866 (0.853) | 0.886 |
| complex | 80 | 1.000 | 0.655 (0.602) | 0.646 |
| equations | 40 | 1.001 | 0.690 (0.680) | 0.665 |
| functions | 72 | 1.001 | 0.689 (0.685) | 0.688 |
| integers | 144 | 0.998 | 0.746 (0.638) | 0.654 |
| multivariate | 168 | 1.000 | 0.621 (0.620) | 0.618 |
| number_fields | 56 | 1.001 | 0.580 (0.580) | 0.556 |
| numerics | 153 | 1.001 | 0.146 (0.060) | 0.147 |
| ode | 80 | 0.998 | 0.668 (0.669) | 0.656 |
| real_algebraic | 104 | 0.998 | 0.600 (0.403) | 0.580 |
| real_sets | 96 | 1.002 | 0.664 (0.651) | 0.609 |
| systems | 60 | 0.998 | 0.618 (0.607) | 0.598 |
| univariate | 96 | 1.001 | 0.823 (0.806) | 0.830 |
| user | 48 | 0.993 | 0.644 (0.658) | 0.654 |
| 全体 | 1,365 | 1.000 | 0.659 | 0.635 |

对照运行前登记的目标，全部满足：

- 契约变化 0（目标 0）。
- numerics 组 full 层中位比 0.146，全体 full 层中位比 0.659（目标均为 ≤ 0.90）。
- 没有任何一组在任一层的中位比高于 1；最高的是 api 层 calculus 的 0.886（上限 1.03）。
- 峰值字节求和比 full 0.904、api 0.872（上限 1.05）。峰值增加的有 10 个案例层，最大为 `numerics_approx_070` full 层 1,360 → 1,456 字节（+7.1%），其余各增加 16 字节。分配次数求和比 0.24、请求字节 0.39；分配次数增加的有 8 个 full、4 个 api 案例层，最大 1.0005 倍，减少的各 244 个。
- A/A 各组偏离 1 最多 0.7%，没有一组超过 3%。

要求逐项列出的复核项：

- **区间整体高于 1 的案例为 0**（full 与 api 各 1,365 个计时案例）；区间整体低于 1 的为 full 1,364、api 1,359。p50 比最高的案例是 api 层 `real_algebraic_minpoly_014` 的 0.996，full 层最高 0.965。候选 D 单独比较时 integers 组约 +1% 的回退在组合中不可见：该组中位比 0.746，最高 0.965。这说明组合后没有输入变慢，并不说明那条回退的成因已消除——它被时钟轮询的收益盖过了。
- 全体 p50 求和比（full 0.127、api 0.110）被高精度 numerics 主导，不作为加权加速率引用。

主作业对冻结的 `1fb3165` 的 94 个主案例观测：报告 `3363f22cab4f5327f229f31494f9e4a140f32ac3d61fb1bac9864e98b284cf3d`，收据 COMPLETE / OBSERVATIONS_RECORDED，原件 VERIFIED，telemetry PASS，35 条功能命令完成。`algebra_resources` 56 例 A/B p50 中位比 0.960（最低 0.177），区间高于 1 的 8 例，最大为 `solve_identity_6` 的 1.050；`resources` 38 例中位比 1.017，区间高于 1 的 16 例，最大为 `dense_rational_8` 的 1.054。这些高于 1 的案例属于 0.3 发布时已披露并接受的同类（相对 0.2.0 的 `dense_rational_*`、`solve_identity_*`）。本次两套件自身的 A/A 中位比分别为 0.970 与 1.057，控制偏离 3%–6%，因此主套件这次的数值不足以判断候选的影响；与 `main@d87d2bc` 那次运行逐例相除的中位数为 0.968 与 1.004，两次运行的 work 逐例相同。

结论（执行本任务的 agent 的工程判断，供用户复核）：以 Homelab 同轮配对为据，三个候选在整合提交 `2203c68` 上被接受为 0.4 候选的组成部分；候选侧的逐案例 p50 与分配数据作为整合提交在 1,436 输入语料上的 Casxi 自身基线保存在上述原件中。限定如下，T06 因此不关闭：

- 这是自身配对与功能回归，不含参考引擎比较，也没有 Callgrind；带参考与热点的完整画像基线尚未在 runner 上采集，cas/P06/T01–T02 的热点缺口随之未关闭。
- cas/P06/T07 缺 matrix 采集器接入和真实归档上的验证。
- 只运行了一次；主套件的控制偏离使其结论不确定。
- 改动只在远端分支 `perf/v04-integration` 上，没有 PR，未进入 `main`；包号仍是 `0.4.0-dev.1`。

## 画像采集的 runner 化（已启动，无结果）

带参考引擎与 Callgrind 的套件画像采集是 cas/P06/T01–T02、T06 的画像基线和 cas/P07/T01–T04 的共同前提。现有 `reference-study.yml` 把 basic/core、两个矩阵面板与 advanced 合在一个约 10 小时的作业里，受固定三组件的执行预算与证据容量模型约束，不识别 `matrix-extension`。本轮不扩展该合并预算模型，而是为它增加一条仅手动、每次只采集一个命名套件的可选路径（默认触发的行为不变）。

该工作在新工作树 `worktrees/casxi-cas/profile-collection`、分支 `ci/profile-suite-collection`（自 `2203c68`）中由子 agent 执行：实现作业后推送该分支，在 runner 上依次采集 `advanced`（1,436 输入，30 个热点案例）与 `matrix-extension`（757 输入，16 个热点案例），失败时保留原件、修复后重试，每个套件至多 4 次触发。允许的远端动作仅限该分支的推送、`reference-study.yml` 在该分支上的触发、读取运行与原件以及取消自身已失败的运行；不允许 PR、合并、标签、集群操作或删除证据卷内容。登记时尚无任何运行或结果。

## 整合分支合入 main

用户在看到全量配对结果后答复“决定合并”。据此为整合分支开 PR 并合并；这一授权针对 CAS 整合分支进入 `main`，不含标签、发布、RC 或 Linear。

- 合并前回读：远端 `main` 为 `d87d2bc5b4a7f00fad993b150cde5775557deebc`，`perf/v04-integration` 为 `2203c68beba32757062fa38e3bc41d361d3df3f1`，没有其他开放 PR，`main` 未设分支保护。仓库没有 PR 模板，正文沿用此前 PR 的英文技术说明格式，不带任何署名行。
- [CAS PR #8](https://github.com/erthoaers/casxi-cas/pull/8)（41 个提交、60 个文件、+36,945 / −341）以普通 merge 方式、限定 head 为 `2203c68` 合并，时间 `2026-10-13T10:01:12Z`。远端 `main` 回读为 `0d919e70676579e7918937896dcab859dd9bedbe`，父提交为 `d87d2bc` 与 `2203c68`，Git tree `c844c2588ca2a2068e3b8bba12f96740e95ca175` 与已验证的整合提交相同；`d87d2bc..main` 的全部提交信息没有共同作者行。标签未变（仍只有 `v0.1.0`、`v0.2.0`、`v0.3.0`），包号保持 `0.4.0-dev.1`，没有创建 Release 或 crates 包。
- 合并时 PR 触发的 [观测 38380436860](https://github.com/erthoaers/casxi-cas/actions/runs/38380436860) 为 IN PROGRESS，合并触发的 [main 观测 38380475507](https://github.com/erthoaers/casxi-cas/actions/runs/38380475507) 为 PENDING，均不是必需检查；其结果以各运行为准，本记录不把它们记成通过。合并所依据的是同一 head 上已完成的证据：本机完整验证 85/85，以及触发运行 38363805386 的主作业与全量配对。
- 远端仍保留本轮推送的 `perf/v04-integration` 与 `ci/advanced-pair-study` 两个已并入 `main` 的分支，未删除；`ci/profile-suite-collection` 由画像采集任务使用。

合入 `main` 不改变各任务的完成条件：T06 的画像基线、T01/T02 的 Callgrind、T07 的缺口与 P07 的正式采集仍未完成，0.4 的 RC 与发布审阅尚未进行。

## 协调记录的交付

用户在 CAS 整合分支合并后明确“双仓均批准合并”。据此把本记录所在的分支 `docs/cas-v04-performance` 推送并通过 PR 合入 `casxi-build` 的 `main`。推送前远端 `main` 为 `1ef45bb6be2f15a155ef4835b3b842b64d820df9`，本分支在其上领先、无落后，远端不存在同名分支，没有开放 PR；全部提交信息无共同作者行。该 PR 的编号、最终合并提交与时间以其远端合并记录为准。文档更新后运行本仓 `.venv/bin/python scripts/check-docs.py` 与 `git diff --check`。这次批准不含删除远端分支、标签、发布或 Linear 同步；CAS 远端上两个已并入的分支保持原样。

## 协调记录合并与已并入远端分支的清理

- [casxi-build PR #7](https://github.com/erthoaers/casxi-build/pull/7)（14 个提交、7 个文件）于 `2026-10-13T10:05:11Z` 以普通 merge、限定 head 为 `c853fa981ec778d22010bc41faff45ecebc08b95` 合并；远端 `main` 回读为 `9502886ccc1fd8b1f775336b6b4df8d76e3de937`，父提交为 `1ef45bb` 与 `c853fa9`，Git tree 与分支头相同。用户其后再次确认批准该记录分支的合并。
- 用户随后许可删除远端已并入的分支。逐个核对远端分支头等于预期提交且为远端 `main` 的祖先后，以限定该提交的方式删除：`casxi-cas` 的 `perf/v04-integration`（`2203c68`）与 `ci/advanced-pair-study`（`35f0e7d`），`casxi-build` 的 `docs/cas-v04-performance`（`c853fa9`）。删除后回读三者均不存在，两仓 `main` 未变（`0d919e7`、`9502886`）。只删除了这三个本轮推送的分支；两仓其他历史远端分支、本地分支与 `refs/original` 均未动。删除时 PR #8 触发的观测 38380436860 仍在运行、`main` 的观测 38380475507 在排队，不受分支删除影响。
- 本地记录分支 `docs/cas-v04-performance` 已自新的 `main` 重新起头；本节及其后的记录属于新的未推送提交，随下一批结果另行交付。

## 开发包号切换为 0.4.0-dev.2

用户指示“包号可改为 0.4.0-dev.2”。

- 从 `main@0d919e70676579e7918937896dcab859dd9bedbe` 建分支 `chore/package-0.4.0-dev.2`，提交 `0be8c0b9c07a8c8abbeffbc38848111c2a504e9c` 只改三处：`Cargo.toml`、`Cargo.lock` 中 `casxi-cas` 的版本与 `README.md` 标题。源码、夹具、测试与脚本中没有其他写死该版本号的位置；CLI 版本测试读取清单值。
- 该提交上 `validate.py --functional-only --with-all-references` 85 步全部通过，工作树干净，收据 `artifacts/validation/20261013T101323.351830Z/summary.json`，SHA-256 `2a22d423a3253b31223b011e08d713fa7956d325effb3ed8355a395f8fee1a93`；`--locked` 的 release 构建输出 `casxi-cas 0.4.0-dev.2`。
- [CAS PR #9](https://github.com/erthoaers/casxi-cas/pull/9)（3 个文件、+3 / −3）于 `2026-10-13T10:34:23Z` 以普通 merge、限定 head 为 `0be8c0b` 合并；远端 `main` 回读为 `5331d28f6112616d1d4a87c8b444141e6d058434`，父提交为 `0d919e7` 与 `0be8c0b`，Git tree 与已验证提交相同。合并后该已并入的远端分支按此前“已并入分支可删除”的许可、以限定提交的方式删除。标签未变，没有 RC、Release 或 crates 包。
- 制品身份：`0.4.0-dev.1` 对应从功能分支起点到 `main@0d919e7` 的开发线，包括非线性功能交付（`da8a9af` / `d87d2bc`）与首轮性能整合（`2203c68` / `0d919e7`）；本轮 Homelab 的两次配对运行、各份验证收据和正在进行的画像采集分支（自 `2203c68`）都报告 `0.4.0-dev.1`。自 `0be8c0b` / `main@5331d28` 起构建的制品报告 `0.4.0-dev.2`。包号相同不代表源码相同，制品仍以提交与构建摘要识别；已有收据不因改号而重算。没有其他仓库以锁定方式消费 `casxi-cas`，未做消费方同步。
- CI 的实际情况：三个工作流共用并发组 `cas-performance-device`，同组只保留一个运行中和一个等待中的运行，新排队者会取消此前等待的那个。因此 PR #8 合并触发的 `main` 观测 38380475507 与 PR #9 的观测 38384265620 均为 cancelled，没有产生结果；PR #8 的观测 38380436860 在记录时仍在运行，`main@5331d28` 的观测 38384286001 在等待。被取消的运行不是失败，也不构成任何通过记录；`main@0d919e7` 这一提交因此没有自己的 push 观测，其同树提交 `2203c68` 的触发运行 38363805386 是已有的同设定证据。此后在该组上触发运行前须确认没有等待中的运行，已告知画像采集任务。

## 改号后的 CI 终态与画像采集的首次触发

- 2026-10-13T17:25Z 回读：PR #8 的观测 38380436860 与 `main@5331d28` 的观测 38384286001 均为 completed / success；只读取了运行结论，未下载或复算其原件。此前被并发规则取消的两次运行状态不变。
- 画像采集任务已推送分支 `ci/profile-suite-collection`（头 `fd63f3b798c861b9c9df1471aa7f62895e23e324`，三个提交：候选侧源码包归档、单套件采集与覆盖复算脚本、`reference-study.yml` 的可选单套件作业），并于 2026-10-13T11:12:06Z 触发 [运行 38388578064](https://github.com/erthoaers/casxi-cas/actions/runs/38388578064)。回读时该运行已进行约 6 小时 12 分钟：单套件作业的 runner 校验、外部工具准备、预编译与带全部参考的功能验证步骤均为 success，正处于“构建、冻结、探测、采集并重放”步骤；原合并研究作业按设计为 skipped。采集的是哪个套件及其结果以该任务交回的报告和原件为准，本记录在此之前不作任何陈述。
- 用户批准把本记录分支的这批提交合入协调仓 `main`；PR 编号与合并提交以其远端记录为准。

## advanced 套件画像采集的结果与复核

协调仓在 2026-10-13 重组了 CAS 文档：0.1–0.4 的性能计划与状态页归档到 `plans/archive/` 与 `progress/archive/`，按用户决定性能节奏在 0.4.0 之后暂停，0.4 范围内已开始的性能任务按原计划完成并在归档状态页结案。以下结果据此登记。

画像采集任务由一个子 agent 执行，它在第二次运行进行中因账号会话额度用尽而终止，没有交回报告；其后本机容器重启，`/private/tmp` 下的临时目录（含它的展开件与分析文件）随之消失。下面的复核由主会话重新完成，依据的是它下载到组件工作树的原件。重启后 Repository 卷为一块新的 931 GiB 盘，卷 UUID `9EDBCFA4-48C1-4733-B024-83B1FFADDE69`，与 `REPOSITORY-LAYOUT.md` 及 `registry.json` 的登记一致。

**运行**：[38388578064](https://github.com/erthoaers/casxi-cas/actions/runs/38388578064)，`reference-study.yml` 的单套件作业，`profile_suite=advanced`，head `fd63f3b798c861b9c9df1471aa7f62895e23e324`，作业 2026-10-13T11:12:30Z–19:28:30Z，结论 success；原合并研究作业按设计 skipped。该分支相对整合提交 `2203c68` 只改动 Python、工作流与文档，`src`、`benches` 与两个 Cargo 文件无差异，因此被画像的 Rust 源码即已合入 `main` 的整合源码。

**原件与本机复核**：

- Artifact `cas-profile-suite-advanced-38388578064-1`（461,423,636 字节）由两个分块组成，分块 SHA-256 `2ba0de3587de10913fd7bb273add5f74e2bd552112709c780776305f6993cd53` 与 `1fe7d7370ee5ee2c6dc51b5d2fa8cb440fa04762f4bc76c93c0f9ebdb3c6edd2` 与上传清单相符。按清单拼接解压后的 172,145 个成员逐个比对大小与 SHA-256，缺失 0、不符 0、多余 0；展开件 3.1 GiB，保存在 `projects/calculator/artifacts/casxi-cas/profile-suite-verify/38388578064/`。
- 在本机用同一分支的 `profile_suite_collection.py summary` 从原始文件重算覆盖、组别、参考支持、观测计数与热点表，与 runner 生成的摘要逐表相同。这是同一份代码在另一台机器上的重算，不是独立实现。
- `reference_certificates.py verify` 核对导出的证书存储：5,460 条（SUPPORTED 1,813、UNSUPPORTED 3,647），来源索引 COMPLETE，`release_eligible: true`。
- 原输出重放器只在 runner 上运行过（79 秒、PASS：2,872 个案例层、2,872 个唯一答案，原生 1,434,768、分配 8,616、生命周期 4,308、资源 615 行）；它要求原 Linux Python 与外部工具身份，本机没有复跑。

**阶段**：build 142 s PASS；freeze 4,428 s PASS；collect 18,168 s COMPLETE；replay 79 s PASS；export 200 s PASS。两项告警性质的阶段未通过：成本探针 4,319 s FAILED，记录的原因是 `unexpected cancellation cost result`；成本模型因此 BLOCKED。它们只作容量估算，不拦采集，原因尚未分析。

**覆盖**：1,436 个输入、2,872 个案例层；有独立证明的正常案例层 2,634 个，缺独立证明的 0；边界结果 96；声明拒绝 142（71 个输入的两层）；结果与声明不符 0，expectation gap 0，预检失败 0；8 批。参考支持（案例层单元）：SymPy 2,296 支持 / 576 不支持，Sage 512 / 2,360，Giac 512 / 2,360，flint-arb 306 / 2,566；全部单元均有明确状态，NOT_RUN 与 FAILED 为 0。计划的 51,984 个原生进程、1,434,768 行原生计时、8,616 行分配、4,308 行生命周期全部录到；600 次取消中 599 次在运行中、1 次在请求完成之后。

**热点**：Callgrind（valgrind 3.22.0，FROZEN）30 份全部 RECORDED，15 组各两个相邻规模，选择与源语料一致。原先缺失的六组为：complex `complex-roots` 3/4、equations `f-solve` 0/1、number_fields `field-factor` 3/4、real_algebraic `alg-compare` 3/4、real_sets `ineq` 3/4、systems `msolve` 3/4。由于采集源码已含三个首轮候选，自身指令数排名第一的在绝大多数组都是 `Context::charge`，其后为分配与释放、`number::preflight`、多元多项式的 `storage_cost` 与 `number::validate`；`calculus_defint_001` 与 `univariate_apart_000` 仍有一般有理数的 `gcd`。这些是指令计数，不是原生时间。

**证据卷**：采集开始时 `/evidence` 已用 16,574 MiB / 40,141 MiB；该次产出 evidence 2,426 MiB、cost-probe 430 MiB、build 54 MiB。

据此：

- **cas/P06/T01 与 T02 关闭（COMPLETE / QUALIFIED）**。六组相邻规模热点在 Linux runner 上采到；numerics 的默认预算拒绝以显式声明处理，扩大预算配对承担成功证据，正常独立实例仍满足下限。限定：一次运行；成本探针未通过；重放未在第二台机器复跑。
- **cas/P06/T06 的画像基线已产生**：上述归档即整合源码在 1,436 输入语料上带参考引擎与 Callgrind 的基线。T06 仍不能关闭，因为依赖的 T07 未完成。
- **cas/P06/T07 推进**：首次在真实完成的 Linux 归档上导出了具备发布资格的存储。仍缺两件事：旧 matrix 采集器的接入，以及在 runner 上以该存储复跑并观察命中。

## 性能工作暂停（2026-10-14）

用户指示“暂不在进行性能监控”。据此在 2026-10-14T07:20Z 前后：

- 停止了主会话对矩阵扩展采集运行的监视，以及刚启动、尚无任何提交的“旧 matrix 采集器接入证书存储”任务；该任务新建的空工作树与指向 `main` 同一提交的空分支已删除，没有丢失内容。
- 按用户选择，正在进行的 [运行 38458509366](https://github.com/erthoaers/casxi-cas/actions/runs/38458509366)（`profile_suite` 单套件作业，head `436104895b0b12fb724ba4e9be036054cee078ec`，2026-10-13T19:54:25Z 开始，作业上限 20 小时）不取消、让它跑完，其原件留在 GitHub（保留 90 天）与 runner 证据卷，不下载、不分析、不据此更新任何任务状态；其套件与结果须在性能工作恢复时另行核对。
- 按用户选择，以 `gh workflow disable` 停用了 `casxi-cas` 的 “CAS performance observations” 工作流（`performance.yml`），回读状态为 `disabled_manually`；仓库文件未改动，此后 PR、推送与每周定时都不再触发性能观测，恢复时用 `gh workflow enable` 重新启用。手动的 `reference-study.yml` 保持启用，以便上述运行跑完。

暂停时的未完成项：cas/P06/T06（依赖 T07）、cas/P06/T07（旧 matrix 采集器接入与 runner 命中复跑）、cas/P07/T00–T04（矩阵扩展套件的正式采集与审阅；源码侧工具、语料与本机预检已在 `main`）。远端分支 `ci/profile-suite-collection`（含单套件采集作业）未合入 `main`，保留。各项按归档状态页的约定，在性能恢复时按阶段编号另行规划，不追认暂停期间的资格。

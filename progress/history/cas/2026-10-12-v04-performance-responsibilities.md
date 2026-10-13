# 2026-10-12 0.4 性能责任启动

用户在确认 0.4 剩余工作后指示“按照性能责任的规划范围推进”，范围为：0.2 批次首轮优化、全覆盖/组合回归与新基线（cas/P06/T05–T06），批次 A/B 热点缺口（cas/P06/T01–T02），通用参考证书导入器，以及 0.3 批次基准。本记录是这一轮工作的事实入口；当前状态以 [性能状态](../../projects/cas-performance.md) 为准。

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

- [性能计划](../../../plans/cas-performance.md) 新增里程碑 cas/P07（F24–F31 矩阵与线性代数扩展，T00–T06）和任务 cas/P06/T07（通用参考证书存储与导入），并把 T07 加入 cas/P06/T06 的依赖。P07 的 T00–T04 属 0.4 的详细基准责任，T05–T06 属 0.5。
- [检测与优化方法](../../../plans/cas-performance-next.md) 新增“0.4 阶段的 P06 收口”和“cas/P07”两节，写明阶梯、默认预算声明、证书键与候选实验的规则。
- [版本计划](../../../plans/cas-versions.md) 的 0.3.x 行标明性能责任由 cas/P07 承担。0.4 引入的非线性批次尚未进入详细基准阶段，没有预建里程碑。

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

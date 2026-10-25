# 2026-10-15 CAS 通用级数求和器、注册表的数值分派与消元骨架（cas/0.5/F03/T01、cas/0.5/F02/T02 第 5 步、cas/0.5/F01/T03）

另一会话的 cas/0.5/F00/T03 合并后，cas/0.5/F03/T01 与 cas/0.5/F02/T02 第 5 步解除阻塞。本批与 cas/0.5/F01/T03 并行推进：

- cas/0.5/F03/T01（通用级数求和器与初等内核改写），依赖 cas/0.5/F03/T00、cas/0.5/V04/T00 与 cas/0.5/F02/T01；
- cas/0.5/F02/T02 第 5 步（数值分派）；
- cas/0.5/F01/T03（精确域上的消元骨架），依赖 cas/0.5/F01/T02。

开始前由只读侦查代理在当前代码上梳理了三项任务。按 CAS-NUM-001，cas/0.5/F03/T01 的实现评审之前须完成规格版本 2 的语义审查。审查已在 [CAS-NUM-001 规格版本 2 的语义审查](2026-10-15-num-spec-v2-review.md) 中完成，结论为修改后批准，规格一侧要求的修改在本批的第一个提交中交付。本记录是执行记录；代码、证明、测试与文档改动在 casxi-cas。

## 范围

三项任务从 `main@d4c8fc4` 分别建立工作树并行实现，完成后依次叠成一条分支，经一个 PR 合并：

| 内容 | 工作树与分支 | 叠放后的提交 |
| --- | --- | --- |
| 规格见证（审查要求的修改） | `worktrees/casxi-cas/series-summer`、`feat/series-summer` | `edf0b93`、`a7ac091` |
| 通用级数求和器 | 同上 | `a0e9d86` |
| 数值分派 | `worktrees/casxi-cas/registry-numerics`、`refactor/registry-numerics` | `9d447b9` |
| 消元骨架 | `worktrees/casxi-cas/field-elimination`、`refactor/field-elimination` | `12721ab` |

- 合并：顶端分支 `refactor/field-elimination` 经 [PR #43](https://github.com/erthoaers/casxi-cas/pull/43) 合并（`164b544`），由代理在检查通过后按用户授权自行合并。只在顶端分支上跑完整检查。
- 本仓库：工作树 `worktrees/casxi-build/cas-foundation-groundwork`，分支 `docs/cas-foundation-wave-three`（自 `main@ee793f9`），改动为本记录与状态页。
- 并行工作与避开的文件同 [上一份记录](2026-10-15-univariate-target-maps-and-derivatives.md#范围)。
- 方式：cas/0.5/F03/T01 的流程如下：
  - 先由一个代理按审查要求补规格见证并提交；
  - 再由一名独立代理复核这些补充，同时由实现代理改写内核；
  - 复核结论交给实现评审，之后由实现代理修订；复核的小问题另以一个规格提交修正。

  另两项任务各由一个实现代理完成，再由一个独立审查代理反驳（含注入变异与自行重跑），最后由实现代理修订。

## 规格见证（CAS-NUM-001 审查要求的第 1、2、6 项）

`Casxi.Spec.Enclosures` 只增加见证与文档注释，没有改动任何定义或已有定理的陈述；唯一的例外是审查要求扩充的 `expOutcome_witness`，其原有合取项不变。具体如下：

- `expOutcome_witness` 加入上端点得到状态的情形，以及两端都成功时合并为 $[1, 3]$ 并包住 $[0, 1]$ 上每一点的 $\exp x$；
- 新增 `sumSeries_encloses_interval_witness`，由 `sumSeries_encloses_interval` 本身得到；
- 新增 `sumSeriesChecked_witness`，固定实现界两侧：1518500249 被接受，1518500250 被拒绝；
- 新增 `sumSeriesCharged_zero`（上限为 0 不计费）与 `sumSeriesCharged_steps_witness`（收敛时计费 5、到达上限、每步两次计费、预算不足、在一步的第二次计费处看到取消）。

规格定理由 157 个增至 161 个，全部登记并只依赖标准公理。功能文档 `elementary-enclosures.md` 改为按步计数，写明实现界 1518500249 与每步至少计费一次，并补了一个测试：取 `max_nodes = usize::MAX` 时超过实现界报 `ResourceLimit`。独立复核接受了这些补充，提出的 4 个小问题在第二个规格提交中修正。至此审查要求的 6 项修改全部完成，CAS-NUM-001 版本 2 的语义审查记为通过。

## 通用级数求和器（cas/0.5/F03/T01）

新增 `src/numerical/summer.rs`：

- `Series` trait 有四个钩子：候选项、尾界、累加、推进，都返回 `Run`；候选项按值移入推进，不需要克隆。
- `sum_series` 是一个循环，停止判定在循环内，具体约定如下：
  - 恰好运行 $\mathit{maximum}$ 步；
  - 上限为 0 立即到达迭代上限；
  - 每步至少经停止比较计费一次；
  - 停止时返回该步之前所持的部分和；
  - 到达上限时以 `Halt::IterationLimit` 结束。

`exp`、`log`、`atan` 三个内核改为求和器的实例，每个实例逐字保留原内核的运算次序。例如 `exp` 先计费，再按“乘、取整数、除”的次序计算。各内核在求和器返回后施加自己的余项形状。三角函数保留自己的循环，不在本任务范围内；公开接口不变。

证据：

- 迁移模块把 `d4c8fc4` 的 `exp_point`、`log_series`、`log_point`、`atan_series`、`atan_point`、`pi_run` 与三个 `*_run` 包装（逐字副本）与新代码对照，要求整个结果（含完整错误与上限种类）逐位相同、`work_used` 相同。覆盖范围如下：
  - 0 到所需步数加 2 的每个迭代上限；
  - 调低的整数位数、节点、符号字节与次数限额；
  - 取消与过期的上下文。

  默认测试约 44.6 万次比较；慢测试按阈值以内的每个预算再加 64 与 128 位，约 370 万次。
- 求和器的规格派生测试对应 `sumSeries_witness`、`sumSeries_zero`、`summation_ok`、`summation_limit_iff`、精确阈值、钩子出错、预算与取消。
- 实例测试检查结果包含独立的 40 位十进制区间；审查指出最初只检查了相交，修订后改为包含。
- 侦查列出的 14 个变异逐一手工注入，全部被检出。
- 新增资格用例 `series-summer-owned`，覆盖非 `Copy` 的部分和与项、循环内带 `?` 的停止判定、移入推进的候选项、带载荷的 `Halt`，以及以 `matches!` 写的 `while` 条件。审查后另补了生产代码用到的结构体字面量借用与经 `?` 的解构。

审查接受改动，提出的 6 个小问题都已修正：

- 减半循环改用 `matches!`，不再经外部的 `Ordering` 相等比较；
- 契约的可提取性一节允许由事先校验的量界住迭代次数的约化循环；
- 求和器文档写明一个例外：阈值超过 `max_integer_bits` 时，该步在计费之前以资源错误结束。

`small` 由 `elementary.rs` 移到 `summer.rs`，`formal check` 因此提示“遗留函数不再存在”，这只是提示，不是失败。

## 注册表的数值分派（cas/0.5/F02/T02 第 5 步）

注册表条目新增求值内核、是否要求实包络与 Taylor 模型资格三个字段，覆盖全部 11 条记录。数值求值的调用分支与 `taylor_family` 改为读这些字段，次序如下：

1. 先求操作数；
2. 查表（不计费）；
3. 要求实包络的函数先检查实性；
4. 按内核调用原来的 `*_run` 方法。

已证明的身份表与 `function-registry` 目标不变。

证据：

- 注册表测试依规格与契约手写：Taylor 资格恰为 `sin`、`cos`、`exp`、`log`，实包络恰为 `asin`、`acos`、`atan`，内核的值在 291 个样本上包住规格的值。
- 迁移模块对照被替换的两个函数体，覆盖以下组合，并要求语料到达值、上限与各类错误：
  - 377 个调用；
  - 8 与 53 位；
  - 迭代上限 0、1、4096，以及各自恰好所需的上限；
  - 调低限额、取消与过期的上下文。
- 表 `OLD_INTEGRALS` 固定 21 个数值积分请求在旧代码上的结果与计费。它的计费包含初等内核的计费，因此与 cas/0.5/F03/T01 的“计费相同”互相印证；叠放后的完整检查中两者同时通过。
- 三个指定变异都被检出。

## 消元骨架（cas/0.5/F01/T03）

在 `src/algebra/field.rs` 中新增 crate 私有的三值判零 `ZeroTest<U>`（零、非零、未知），以及承载它的子 trait `ZeroTests`。`CoefficientField` 不变，所以 `univariate-arithmetic` 目标的提取不受影响；修订后单目标运行仍为 `TARGET_VERIFIED`，12 个变异全部被拒绝。

新增 `src/algebra/field/elimination.rs`，是一份通用的 Gauss–Jordan 骨架：

- 只有回答“非零”的候选才能成为主元，按行序取第一个；
- 一列中没有非零而有未知时，以 `Undecided` 结束；
- 骨架不构造错误、不计费，存储钩子保留各域的检查与计费；
- 每个函数至多一个循环，没有 `continue`。

接入骨架的两个实例：

- 有理数矩阵：含行列式模式，以及 Bareiss 分派边界以下的路径；
- 复代数数矩阵：除法覆盖为 `ComplexAlgebraic::divide`，以保持计费。

数域与素域没有生产用途，暂不实现判零。`Undecided` 目前只带原因，不带列号：没有生产调用者读列号，带上会触发死代码检查。第一个会遇到未知的域（cas/0.5/F01/T07）接入时再补，契约中写明。

证据：

- 迁移模块对照两个旧的约化函数及其公开调用者，在每个预算、调低限额（含矩阵单元、暂存与维数）、取消与过期上下文下比较：
  - 有理数一侧：`rref`、`rank`、`nullspace`、行列式、逆、`solve` 与坐标；
  - 代数数一侧：`rref`、`rank`、`nullspace` 与 `solve`。

  审查指出行列式的扫描没有到达 Bareiss 分派边界，修订后扫描到计费的两倍以上，并断言边界两侧都被比较。
- 性质测试用独立运算检查：
  - 行最简形，按定义、按 $A = C R$ 与按模 $p$ 的子式秩检查；
  - 行列式，与余子式展开比较；
  - 主元都回答过非零；
  - 未知永不成为主元、未知的目标仍被消去，`Undecided` 恰在应出现时出现。
- 新增资格用例 `elimination-skeleton`，附 19 个 Lean 引理（含修订时补上的非零路径）；另有被拒绝的 `subtrait-loop`，记录一个工具缺陷。
- 性能：负载很高的机器上无法测得可靠的墙钟时间，因此以退休指令数比较 27 个矩阵工作负载。代数数运算与基线相差 ±0.5% 以内，有理数左零空间少 8%–20%（乘积改经 `coefficient_product`）；交替运行的墙钟时间代数数运算约慢 1.1%，在噪声范围内。

## 结果

在顶端提交 `12721ab` 的干净工作树上，`cargo xtask check --slow` 九步通过，收据为 `artifacts/validation/20261016T032623Z`。门运行 `20261016T033733Z` 的状态为 `REQUIRED_TARGETS_VERIFIED`，三个目标与 12 个规格模块（Enclosures 161 个定理）都通过。

## 决定与协调事项

- 依赖未结案：
  - cas/0.5/F03/T01 与 cas/0.5/F01/T03 的交付已通过，但依赖的 cas/0.5/V04/T00 与 cas/0.5/F01/T02 未结案，记为 IN PROGRESS / PASS；
  - cas/0.5/F02/T02 五步都已完成，依赖 cas/0.5/V03/T00 未结案，记为 IN PROGRESS / PASS。
- 转告另一会话（`verification/legacy.json` 与 `Casxi.Spec.ResultStates` 由其维护）：
  - `src/numerical/elementary.rs#small` 已移为 `src/numerical/summer.rs#small`；
  - `finite.rs#Field::remainder_in_place` 已在共享接口中删除；
  - `ResultStates` 中 `admitBound` 等处的文档应写明上限是 `max_nodes` 与 1518500249 中较小的一个，“项”应改为“步”。
- cas/0.5/V04/T01 的准备：
  - 求和器与三个实例须在同一目标中提取；
  - 停止判定 `small` 与 `exp` 的幅值检查仍经外部的 `Ordering` 相等比较，登记目标前要补模型或改写为 `match`；
  - 区间代码有若干不能提取的写法，须先做保持行为的改写。
- 没有同步 Linear。

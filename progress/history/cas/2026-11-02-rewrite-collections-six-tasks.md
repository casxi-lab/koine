# 2026-11-02：重写策略、候选选优与集合功能合并

本批按各自功能判据完成 cas/0.5/F04/T04–T06 与 cas/0.5/F05/T04、T05、T07，六项均为 COMPLETE / PASS。F04 为 8/9，F05 为 7/9。F04/T07、F05/T06/T08 和 V05/V06 等未选择任务的状态保持。功能验收与完整形式化验收按[开发规范](../../../docs/governance/cas-proof-development.md#功能验收与形式化验收)分别登记。

## 源码与合并

[CAS PR #70](https://github.com/erthoaers/casxi-cas/pull/70) 于 2026-11-02T14:45:01Z 合并，父基为 `7ba5791`。

| 身份 | 固定值 |
| --- | --- |
| 受审 PR head | [`4f5f63d323168d49c1495e1a6904ba31fc408292`](https://github.com/erthoaers/casxi-cas/commit/4f5f63d323168d49c1495e1a6904ba31fc408292) |
| 合并后远端 main | [`47f789d1ba957890e790284e993c1d2c316ab398`](https://github.com/erthoaers/casxi-cas/commit/47f789d1ba957890e790284e993c1d2c316ab398) |
| 两者相同的 Git 树 | `1c1f3dbfdffffc0063375bad340be5a3ac798d0c` |

本批原始证据统一位于本机项目组目录 `E = /Volumes/Repository/projects/calculator/artifacts/casxi-cas/scratch/rewrite-collections-release-20261102`。下文文件名均相对 E；实现、夹具和完整输出继续属于 casxi-cas。`functional-review.md`、`formal-impact-review.json`、`scope-review-v2.json`、`runner-review.json` 与 `final-independent-audit.json` 保留功能、范围、runner 和收据独审。

## 六项功能

| 任务 | 本批验收范围 |
| --- | --- |
| cas/0.5/F04/T04 | Once、TopDown、BottomUp、Sequence、FirstOf、Repeat、Fixpoint 七种策略及组合，有序规则集、逐遍输入快照、轨迹和按路径/绑定/守卫/条件/AC 分配见证重放。Fixpoint 在初始自然数度量 $m$ 下，每次有效子调用严格下降，至多 $m$ 次，再允许一次计费停止检查，总调用数至多 $m+1$；覆盖末次探测的跨线程取消、篡改拒绝及失败无部分结果。 |
| cas/0.5/F04/T05 | 11 项检查严格分为 4 个实际构造器规则、6 个规范化检查和 1 个别名。四个规则读取实际原始模式、守卫、快照；其他项检查各自原始输入。固定语料运行 192 位常规与 256/512 位慢测，包含非空可判定样本、定义域/割线及各类负控。默认准入的四项为 LogExp、SqrtSquare、ProductExponentials、AbsNonnegative，各有独立 Sound/Closed 配对。数值检查已随 [PR #65](https://github.com/erthoaers/casxi-cas/pull/65) 交付，本批随 T04 满足其直接前置。 |
| cas/0.5/F04/T06 | 项节点、项与定义域节点、指定函数调用三种度量，有限候选稳定选优，原输入居首，各策略独立从原输入运行，保序保重复，错误时无部分列表。度量与选择已随 PR #65 交付，本批完成策略驱动的候选生成。 |
| cas/0.5/F05/T04 | 显式 VM 的迭代器 for 循环、逐轮计费、局部绑定作用域与活动帧、不可捕获的预算错误、取消及会话回滚，包含十万层映射的构造、推进、物化、复制和释放。 |
| cas/0.5/F05/T05 | 原子数组的形状、零基多维索引、保秩矩形半开切片与显式有理矩阵转换，覆盖秩零、零长度轴、非方形切片、维度错误、分配前完整成本、接收限额、取消和深栈回归。删除容器开销的变异由指定的 array_cost_eq 检出。 |
| cas/0.5/F05/T07 | 122 对指定有限字段到列表的显式转换，保留原类型、顺序、空/不可用/无界字段规则，核对独立字段读数、构造前借用成本、资源、回滚及 64 KiB 深栈。函数矩阵的条目与全局定义域守卫一致处理；公共小栈修复的既有 [PR #66](https://github.com/erthoaers/casxi-cas/pull/66) 证据保留。 |

## 检查与收据

#2095 在树 `0ab39468` 完成原生慢测及第一组五目标，`precommit-result.json` 为 PASS，定向收据 `20261102T101122Z` 的 122 个变异全部拒绝。依赖独审又发现 multivariate-division 实际透明路径经过拆分后的 number::preflight_bound；补齐其 unclosed 与固定字符串长度的 native 前缀，并核对其余 13 个目标和全部规格不变。

#2138 在最终树完成第二组 prime-field、result-states、series-summation、interval-arithmetic、multivariate-division，`secondgroup-formal-result.json` 为 PASS，收据 `20261102T113308Z` 的 138 个变异全部拒绝。两次初始附加 probe 因检查程序报错，原 `secondgroup-gate-result.json` 的 PROBE_FAILED_FORMAL_PASSED 保留。#2140 只修复并补验探针，没有重跑已通过目标：`native-claims/attempt-002/result.json` 为 PASS，两个 probe 各退出 0、输入无漂移，分别核验第一组 univariate 的 6 个 native 叶和第二组 multivariate 的 1 个叶。两目标在最终门的全部生成文件哈希与各自 probe 基线逐项相同。

上述叶仅给出固定字符串 UTF-8 长度不超过 `U32.max` 的准确命题。`division by zero` 实际编码为 16 字节，另有 polynomial degree（17）、polynomial terms（16）、polynomial input（16）；检查使用结构 Expr 相等，保留函数前缀边界，不提供算术、限额或除数有效性的性质。

已评审 head 的完整 `cargo xtask check --slow --sequential` 由 #2141 在单槽、formal jobs=1 下执行，2026-11-02T12:41:10Z 开始、14:44:06Z 结束，12/12 步通过。debug 2,004 项、逐名 debug 小栈 3 项、文档测试 11 项、release 含慢测 2,041 项通过，格式、两组 Clippy、bench 构建与文档检查通过。三个小栈 selector 各要求实际一项通过，零匹配即失败；quick 的步数保持 9/8，slow 为 12/11。

| 原始收据及 E 副本 | SHA256 |
| --- | --- |
| `artifacts/validation/20261102T124110Z/summary.json` → `final-validation-summary.json` | `732166b14f946ba1ad6475ee95028524b7b170a8b0c3b1d444e77aad2d427aba` |
| `artifacts/formal/runs/20261102T124540Z/receipt.json` → `final-formal-receipt.json` | `3aef7feb997f86d082c1c9d7b11be6825cadc8b35b1829768d6444b9183c2670` |

完整门为 REQUIRED_TARGETS_VERIFIED、complete=true、CURRENT。资格 111 例 QUALIFIED，21 个规格模块的 3,207 个登记根、14 个目标的 1,228 个登记根通过内核构建与公理审计，363/363 个变异由登记定理拒绝，4 个跨目标前提的文本和 elaborated term 均为 SAME。此版本没有 `--require-fresh` 选项，实际执行的是无跨运行复用的全量门，不能把定向结果或 probe 当作完整门。固定工具为 `20261014T120000Z` 安装，摘要绑定干净 head，合并树已逐项回读相同。

| 正式目标 | 本次审计根 | 拒绝变异 |
| --- | ---: | ---: |
| prime-field | 27 | 9 / 9 |
| function-registry | 47 | 32 / 32 |
| context-budget | 104 | 31 / 31 |
| univariate-arithmetic | 308 | 67 / 67 |
| result-states | 42 | 29 / 29 |
| monomial-orders | 49 | 10 / 10 |
| series-summation | 87 | 32 / 32 |
| interval-arithmetic | 81 | 34 / 34 |
| binary64-eft | 31 | 16 / 16 |
| rewrite-matcher | 91 | 16 / 16 |
| collection-values | 41 | 5 / 5 |
| collection-costs | 29 | 3 / 3 |
| multivariate-division | 132 | 34 / 34 |
| binary64-interval | 159 | 45 / 45 |
| 合计 | 1228 | 363 / 363 |

## 保留的证明范围与后续任务

- V05：matcher 的结构/计费定理、纯规格和独立 AC/缓存候选各保留原范围。完整 Matches/AC 的语义、确定枚举与见证连接、Pattern/Builder 和 typed 形状不变量、守卫/条件写回、策略真实子调用/度量/状态/收费/错误、轨迹、成本与候选的源码精化，以及内置规则逐条可靠性和准入仍开。cost v2 的独立提取仍有 Arc 正性布局诊断，未作为正式目标；新 24 根序列候选的内核及变异仍按原记录逐项验收。
- V06：通用 Tree 的结构/数组分支、带 provider/alignment/walk 前提的成功成本定理，以及数组切片 21 项、Specialized 17 项纯规格保持各自范围。完整 Value 实例及缓存/汇总成本、公共构造与接收不变量、Environment 赋值事务与回滚、迭代器协议/循环预算、下界预测与逐次追加、公共数组操作和专用字段/构造前成本的源码连接及组合仍开。ContextReservations 的实际准入、重借用、Drop 和聚合义务通过本批门，不代替完整 VM/Environment 证明。
- F04/T07 联合验收、F05/T06 类型化列与表、F05/T08 集合联合验收保持原任务状态。未同时完成功能与形式化准入的组件继续列为未验证，本批六项功能结案不改变该边界。

此前记录与失败证据继续引用：[实际 AC 搜索与预算对照](2026-10-27-f04-f06-next.md#实际-ac-搜索与预算对照)、[合成树的原生与跨架构验证](2026-10-27-f04-f06-next.md#合成树的原生与跨架构验证)、[规则边界修复与生产整合](2026-10-27-f04-f06-next.md#2026-10-28-规则边界修复与生产整合)、[CAS PR #65](https://github.com/erthoaers/casxi-cas/pull/65)、[10 月 31 日核对](2026-10-27-f04-f06-next.md#2026-10-31-主线与候选核对)、[整合记录](2026-10-27-f04-f06-next.md#2026-10-28-内置规则准入与候选生成整合)、[六个里程碑的合并验证](2026-10-27-f04-f06-next.md#六个里程碑的合并验证)、[新主线合成与数组成本检出](2026-10-27-f04-f06-next.md#新主线合成与数组成本检出)、[CAS PR #66](https://github.com/erthoaers/casxi-cas/pull/66)。

# kalyx 0.1 阶段：当前状态

- 更新时间：2026-12-14（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/kalyx-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/kalyx-0.1.md)；项目总则、等级表与护栏子集见 [kalyx 交付计划](../../plans/kalyx.md)；0.2、0.3 见 [0.2 阶段计划](../../plans/kalyx-0.2.md)、[0.2 阶段状态](kalyx-0.2.md) 与 [0.3 阶段计划](../../plans/kalyx-0.3.md)、[0.3 阶段状态](kalyx-0.3.md)，0.4 起的范围见 [目标全集](../../plans/kalyx-target-scope.md)；cas/… 编号的去向见 [CAS 迁移表](../../archive/plans/cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)；冻结的 CAS 状态见 [状态页归档](../../archive/progress/archive/cas-0.5.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。标签 `v0.1.0` 之前 kalyx 只开 1 条线（见推进队列）。

负责人于 2026-11-05 至 11-06 决定 CAS 在 kalyx 从地基重建（[ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md)，过程见 [立项记录](../history/kalyx/2026-11-06-refoundation.md)）：casxi-cas 冻结在 `f2d2fba`，只作参考与答案向量来源；kalyx 的版本从 0.1 起算，0.1 交付底层概念与 R02 切片，阶段门即标签 `v0.1.0`（R02 锁定）。0.1 以标签 `v0.1.0` → `f9ca441` 关闭：F00–F02 全部交付，`kalyx 0.1.0` 已发布到 crates.io。首次打的 `v0.1.0`（→ `b07e0c5`）按负责人决定撤回，经补登的 `kalyx/0.1/F00/T03` 与 `kalyx/0.1/F02/T04` 后重打。0.2 已实例化（[ADR-0028](../../docs/decisions/0028-kalyx-0.2-instantiation.md)）并以 `v0.2.0` 关闭，0.3 已实例化（[ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md)），kalyx 此后的状态见 [0.3 阶段状态](kalyx-0.3.md)。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.1/F00 | COMPLETE | PASS | 工程基座、R02 向量与发布元数据；T00–T03 已关闭 |
| kalyx/0.1/F01 | COMPLETE | PASS | 底层概念：接口约定与地基核心设计、错误与结果状态、上下文与预算、精确数与 $\mathbb{Q}$、项核心与规范形、解析器；T00–T05 已关闭 |
| kalyx/0.1/F02 | COMPLETE | PASS | R02 切片： $\mathbb{Q}[x]$、展开与求导、命令入口与库根、最小 CLI、重放与资源测试；T00–T04 已关闭 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.1/F00/T00 | COMPLETE | PASS | D1–D6 勾选；kalyx #5、#6，main `182fa26`，CI 42209986503；PR 用 2/3；[开工](../history/kalyx/2026-11-06-f00-t00-start.md)、[批 1](../history/kalyx/2026-11-06-f00-t00-batch1.md)、[批 2](../history/kalyx/2026-11-06-f00-t00-batch2.md) |
| kalyx/0.1/F00/T01 | COMPLETE | PASS | D1–D4 勾选；`vectors/r02.tsv @ 89f0630`，58 条；kalyx #8，CI 42283780049；PR 用 1/1；[开工](../history/kalyx/2026-11-06-f00-t01-start.md)、[批 1](../history/kalyx/2026-11-06-f00-t01-batch1.md) |
| kalyx/0.1/F00/T02 | COMPLETE | PASS | 负责人临时指令，同日补登；D1–D3 勾选；kalyx #10（main `a3bdbcd`），CI 42293461993；PR 用 1/1；[记录](../history/kalyx/2026-11-06-f00-t02.md) |
| kalyx/0.1/F00/T03 | COMPLETE | PASS | 负责人临时指令，同日补登；D1–D2 勾选；kalyx #19（main `79cd855`），CI 42437904796（重跑通过；CD-04 由 `kalyx/0.1/F02/T04` 处置）；PR 用 1/1；[开工](../history/kalyx/2026-11-07-f00-t03-start.md)、[批 1](../history/kalyx/2026-11-07-f00-t03-batch1.md) |
| kalyx/0.1/F01/T00 | COMPLETE | PASS | D1–D4 勾选；[ADR-0025](../../docs/decisions/0025-kalyx-foundation-interfaces.md)（casxi-build #198）、kalyx #7（main `9e9d256`）；PR 用 2/2；[开工](../history/kalyx/2026-11-06-f01-t00-start.md)、[批 1](../history/kalyx/2026-11-06-f01-t00-batch1.md)、[批 2](../history/kalyx/2026-11-06-f01-t00-batch2.md) |
| kalyx/0.1/F01/T01 | COMPLETE | PASS | D1–D5 勾选；kalyx #9（main `fb09bdf`），CI 42288718165；PR 用 1/1；[开工](../history/kalyx/2026-11-06-f01-t01-start.md)、[批 1](../history/kalyx/2026-11-06-f01-t01-batch1.md) |
| kalyx/0.1/F01/T02 | COMPLETE | PASS | D1–D6 勾选；kalyx #11（main `148e2c4`），CI 42298350052；PR 用 1/2；[开工](../history/kalyx/2026-11-06-f01-t02-start.md)、[批 1](../history/kalyx/2026-11-06-f01-t02-batch1.md) |
| kalyx/0.1/F01/T03 | COMPLETE | PASS | D1–D4 勾选；kalyx #12（main `296bf56`），CI 42313501870；PR 用 1/1；[开工](../history/kalyx/2026-11-06-f01-t03-start.md)、[批 1](../history/kalyx/2026-11-06-f01-t03-batch1.md) |
| kalyx/0.1/F01/T04 | COMPLETE | PASS | D1–D6 勾选；kalyx #13（main `0869cb7`），CI 42348138129；PR 用 1/3；[开工](../history/kalyx/2026-11-06-f01-t04-start.md)、[停止](../history/kalyx/2026-11-06-f01-t04-stop.md)、[批 1](../history/kalyx/2026-11-06-f01-t04-batch1.md) |
| kalyx/0.1/F01/T05 | COMPLETE | PASS | D1–D5 勾选；kalyx #14（main `8296bf5`），CI 42360394021；PR 用 1/2；[开工](../history/kalyx/2026-11-06-f01-t05-start.md)、[批 1](../history/kalyx/2026-11-07-f01-t05-batch1.md) |
| kalyx/0.1/F02/T00 | COMPLETE | PASS | D1–D5 勾选；kalyx #15（main `d6644c6`），CI 42380363128；PR 用 1/3；[开工](../history/kalyx/2026-11-07-f02-t00-start.md)、[停止](../history/kalyx/2026-11-07-f02-t00-stop.md)、[批 1](../history/kalyx/2026-11-07-f02-t00-batch1.md) |
| kalyx/0.1/F02/T01 | COMPLETE | PASS | D1–D6 勾选；契约经 krepi 会签、负责人批准；kalyx #16（main `b11c6b9`），CI 42417750204；PR 用 1/1；[开工](../history/kalyx/2026-11-07-f02-t01-start.md)、[批 1](../history/kalyx/2026-11-07-f02-t01-batch1.md) |
| kalyx/0.1/F02/T02 | COMPLETE | PASS | D1–D5 勾选；kalyx #17（main `dd83fb1`），CI 42428347217；PR 用 1/1；[开工](../history/kalyx/2026-11-07-f02-t02-start.md)、[批 1](../history/kalyx/2026-11-07-f02-t02-batch1.md) |
| kalyx/0.1/F02/T03 | COMPLETE | PASS | D1–D5 勾选；kalyx #18（main `b07e0c5`），CI 42436213385；PR 用 1/2；[开工](../history/kalyx/2026-11-07-f02-t03-start.md)、[批 1](../history/kalyx/2026-11-07-f02-t03-batch1.md) |
| kalyx/0.1/F02/T04 | COMPLETE | PASS | 负责人决定，同日补登（CD-04）；D1–D3 勾选；kalyx #20（main `f9ca441`），CI 42440588377；PR 用 1/1；[开工](../history/kalyx/2026-11-07-f02-t04-start.md)、[批 1](../history/kalyx/2026-11-07-f02-t04-batch1.md) |

## 版本检查点

0.1 只有一个检查点，即阶段门 `v0.1.0`，条件见 [0.1 阶段计划](../../plans/kalyx-0.1.md)；各任务的进度只看上文的状态行。阶段门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0` | `v0.1.0` → `f9ca441`（标签对象 `f86d501`）；首次打的 → `b07e0c5`（标签对象 `989293c`）已按负责人决定撤回 | [检查点记录](../history/kalyx/2026-11-07-checkpoint-v0.1.0-retag.md)；[首次检查点记录](../history/kalyx/2026-11-07-checkpoint-v0.1.0.md)（已被取代） |

R02 止损线与 krepi 到达预警的条件见 [0.1 阶段计划](../../plans/kalyx-0.1.md)。到 0.1 关闭都未触发：kalyx 0.1 的 15 个任务都已关闭；`krepi/0.1/F04/T00`（krepi 推进队列第 56 位）与 `krepi/0.1/F05/T00`（第 70 位）未开工。`v0.1.0` 已打，两者不再触发；0.2 的 krepi 到达预警见 [0.2 阶段状态](kalyx-0.2.md#版本检查点)。

## 下一步

0.1 的 [推进队列](../../plans/kalyx-0.1.md#推进队列) 15 项全部 COMPLETE，阶段门已核对，`v0.1.0` 已重打并发布（[检查点记录](../history/kalyx/2026-11-07-checkpoint-v0.1.0-retag.md)），0.1 关闭，本页不再有下一步。0.2 已关闭（`v0.2.0`），0.3 已实例化（[实例化记录](../history/kalyx/2026-12-14-0.3-instantiation.md)），当前的条目见 [0.3 阶段状态](kalyx-0.3.md#下一步)。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）；登记表改写之前作出的决定照原样留在导言中。编号从 OD-C01 起。OD-C01（kalyx 怎样取用 krepi 的形式化工具）已由 [ADR-0028](../../docs/decisions/0028-kalyx-0.2-instantiation.md) 作出结论，取 (a) 照抄，删除情况见 [0.2 实例化记录](../history/kalyx/2026-11-08-0.2-instantiation.md)；0.1 关闭后的待决定事项登记在 [0.2 状态页](kalyx-0.2.md#待负责人决定)，编号从 OD-C02 起接续。本表现无条目。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 外部答复

下列四项询问按负责人决定 18 随 krepi 随附变更草案发给 krepi 会话，不写进 krepi 计划。krepi 会话已于 2026-11-06 答复，负责人据此作决定 22–24，处置写进 ADR-0024 与 [立项记录](../history/kalyx/2026-11-06-refoundation.md#询问与答复)。

| 序号 | 询问 | 答复 | 处置 |
| --- | --- | --- | --- |
| 1 | R04 的 CAS 是否取 kalyx；何时需要 IF-21 第 8 项的 binary64 逐位夹具 | 取 kalyx 的固定提交；最早在 krepi 0.2「R04 交互闭环」实例化时需要，在 krepi 0.1 关闭之后；建议 X6 标量留在 0.3 | X6 标量在 0.3，回退条件删去（决定 22） |
| 2 | krepi 的并行作业是否需要 CAS 提供可拆分的作业类型 | 由 CAS 提供最自然 | 负责人决定不由 kalyx 提供，O7 维持在 1.0（决定 23） |
| 3 | 文档与 GUI 桥接的 IF-12 需求与 kalyx 0.3（X7 值编码与摘要）、0.7（O5 的 CAS 侧）是否对得上 | 类型化值与缓存键在 0.3 来得及；依赖提取在 0.7 可能太晚 | O5 的依赖提取前移到 0.3，纯性检查仍在 0.7（决定 24） |
| 4 | `krepi/0.1/F06/T01` D4、D5 在 `v0.1.0` 上没有 f64 路径可查时怎样改写 | 即 krepi 发现 KD-33；krepi 会话推荐 (a) | 负责人选 (b)：`krepi/0.1/F06/T01` 改锁 `v0.3.0`（决定 22） |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 CD-01 起。下表三项已按负责人 2026-11-07 的决定纳入 0.2 的任务行（见 [0.2 实例化记录](../history/kalyx/2026-11-08-0.2-instantiation.md)）；0.1 关闭后的新发现登记在 [0.2 发现登记](kalyx-0.2.md#发现登记)，编号从 CD-05 起接续。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| CD-01 | 2026-11-06 | ABSORBED | `kalyx/0.1/F01/T04` 批 1 | 项核心中数值系数乘单个和（ $-s$、 $c \cdot s$、 $s/c$ ）时，先取本原部分再按系数放大，中间结果按数的保守位数上界与存储检查：`max_integer_bits` 为 64 时 $-(2^{63} y + z)$ 报 IntegerBits Required(65)，结果本身放得下；本原部分的字节数大于最终结果时，可能在 `max_storage_bytes` 等于结果字节数时报超限。不违反现行规则（`kalyx/0.1/F01/T04` 评审的核实者据此驳回），但在接近上限处比必要的更早拒绝。 | 已纳入 `kalyx/0.2/F01/T03`（项核心扩展，交付物含 CD-01 的修正）：D4 要求 `max_integer_bits` 为 64 时 $-(2^{63} y + z)$ 不提前报 IntegerBits，接近上限的两侧各 1 例 |
| CD-02 | 2026-11-07 | ABSORBED | `kalyx/0.1/F01/T05` 批 1 | `Rational::compare` 按减法的位数上界预检交叉乘积，两个分子、分母各约 `max_integer_bits` 一半位数的相等有理数在比较时报 ResourceLimit（默认限额下 `rational_sum_1024` 的答案与其输入比较需要 4098 位），而两数本身都在限额内。影响 `Term::equals` 与项的全序；接近上限时项的规范化也可能因比较而过早失败。`kalyx/0.1/F01/T05` 结案时发现。 | 已纳入新建的 S 级任务 `kalyx/0.2/F01/T00`（0.2 推进队列第 6 位，先于项核心规格与调用节点）：比较先判结构相等，只在形成交叉乘积时预检上界。在此之前，`kalyx/0.1/F02/T03` 的重放在宽限额下解析期望、以 `Term::equals` 比较（不比显示文本），`kalyx/0.2/F01/T00` D3 把它改回默认限额 |
| CD-03 | 2026-11-07 | ABSORBED | `kalyx/0.1/F02/T03` 批 1 | 幂的计费只按乘法次数计（ $1 + \lvert m \rvert + w(m)$ ），不随操作数位数增长。同时调大 `max_exponent` 与 `max_integer_bits` 时，单个幂（如 `3^4294967023`）可以运行数分钟，而只计约 50 个工作单位，`max_work` 因此约束不住这类请求的 CPU 时间。契约允许这样（原语不被打断，真实的 CPU 时间归 host 的资源作用域）；默认限额下位数上界约束了规模。`kalyx/0.1/F02/T03` 的随机请求测试发现。 | 已纳入 `kalyx/0.2/F03/T00`（整数核）的 D3：乘法、除法、GCD 步与幂的每次平方按机器字之积计费，计费只依赖操作数 |
| CD-04 | 2026-11-07 | RESOLVED | `kalyx/0.1/F00/T03` 批 1 | `tests/cli.rs` 中关闭标准输出的 3 个测试（`a_closed_standard_output_exits_with_3_without_a_panic`、`a_write_failure_stops_line_mode_at_once`、`version_and_help_to_a_closed_pipe_exit_with_3`）在 Linux 上可能偶发失败。测试线程并发启动子进程；Linux 上 `posix_spawn` 建出的子进程，在执行新程序之前持有父进程全部描述符的副本，已设 close-on-exec 的也在内。因此另一个测试正在启动的子进程可能暂时持有本测试已关闭的管道读端，kalyx 的写入随之成功，退出状态为 0。kalyx main `79cd855` 的 CI 运行 42437904796 第 1 次因此失败，重跑通过；本地未复现。程序本身的行为不受影响。`kalyx/0.1/F00/T03` 结案时发现。 | 新建 S 级任务：`tests/cli.rs` 中每处启动子进程都取同一把锁，关闭读端的测试持锁到读端关闭为止；负责人 2026-11-07 决定在重打 `v0.1.0` 之前处理，已纳入 `kalyx/0.1/F02/T04`；已处置：`kalyx/0.1/F02/T04`（kalyx #20，main `f9ca441`）按此加锁，不加锁的压力测试在 CI 上复现、加锁后通过（[结案记录](../history/kalyx/2026-11-07-f02-t04-batch1.md)） |

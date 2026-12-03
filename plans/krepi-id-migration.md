# krepi 旧编号对照

本页自 koine#762 的合并提交（[ADR-0071](../docs/decisions/0071-koine-krepi-ledger-retirement.md)，`koine/0.2/G00/T01`）起退役，此后停止追加：krepi 的计划变更只写在该次计划变更的历史记录（`progress/history/krepi/`，写法见 [读法表](../docs/governance/task-scoping.md#读法表) krepi 一列 TS-06 一格），作废的编号只登记在阶段计划的“取消的任务”一节。本页已写成的节不改写，照旧是退役之前各次变更的迁移对照；生命周期为 `reference`（[文档类别与生命周期](../docs/governance/documents.md#类别表)），退役之后只许 [迁移的例外](../docs/governance/documents.md#迁移的例外) 与只改写法的改动，由 `scripts/check_krepi_stages.py` 核对。

2026-11-03（America/Los_Angeles），负责人决定把 System 重新立项为 krepi（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../progress/history/krepi/2026-11-03-refoundation.md)）。本页列出冻结的 System 编号在 krepi 中的去向：每个旧里程碑（已结案的 system/M00–M03 合为一行）、每个旧任务行和每项旧待决定事项各占一行。编号规则见 [krepi 交付计划](krepi.md)，0.1 阶段的任务见 [0.1 阶段计划](krepi-0.1.md)，后续阶段的条目见 [目标全集](krepi-target-scope.md)。同日的 0.1 计划变更（[ADR-0018](../docs/decisions/0018-krepi-0.1-plan-change.md)）改写了部分旧编号的去向，并按 TS-06 登记了 krepi 编号的作废、新增与改动，见 [0.1 计划变更（2026-11-03）](#01-计划变更2026-11-03)。

本页只维护对应关系，不维护状态。krepi 任务的状态只看 [0.1 阶段状态](../progress/projects/krepi-0.1.md)；旧任务的状态、判据勾选与证据只看 [System 状态归档](../archive/progress/archive/system.md)。

## 说明

- **冻结的内容。** System 计划的 31 个里程碑（已结案的 system/M00–M03，以及 system/M04–M20、system/V00–V09 共 27 个）和 226 个任务行整体冻结。计划与状态页已移到 [System 计划归档](../archive/plans/archive/system.md) 与 [System 状态归档](../archive/progress/archive/system.md)，不再新增或修改任务定义。旧仓库 `erthoaers/casxi-system` 按 ADR-0017 决策 2 冻结在 main@ec8305c（注释标签 `legacy/2026-11-03`，执行情况见 [krepi/0.1/F00/T00 关闭记录](../progress/history/krepi/2026-11-03-f00-t00-close.md)）；krepi 只从这一提交搬运代码，每次搬运附移植记录。
- **旧编号继续有效，不再分配。** 旧编号只用于引用历史。历史记录、提交、制品路径与原有的 PASS、QUALIFIED、FAILED、NOT RUN 结论原样保留；重新立项不撤销旧结论，也不产生新成绩。旧编号冻结为历史别名，不分配给任何新工作；krepi 的编号同样不复用。
- **旧证据不转入 krepi。** 旧树的收据与证明只说明旧树。承接旧任务的 krepi 任务按自身判据重新取得结果，旧任务已勾选的判据与 QUALIFIED 证据不计入 krepi 任务。
- **按日期读旧记录。** 2026-10-31 之前的记录中，system/M15–M19 指后来改为 system/V00–V04 的形式化范围，先按 [编号与范围迁移](../archive/plans/id-migration.md#2026-10-31-计划缺口补充) 换算，再查本页。2026-11-03 之前的记录中的 system/… 编号，一律按本页对应到 krepi 编号或目标全集条目。
- **krepi 编号的变更。** 2026-11-03 的 0.1 计划变更作废 3 个 krepi 编号，新增 11 个里程碑与 48 个任务行，改写 31 个任务行，并把一部分旧编号改接到新任务或新的目标全集条目，逐项见 [0.1 计划变更（2026-11-03）](#01-计划变更2026-11-03)。作废的编号只出现在该节的作废编号表与 0.1 阶段计划的“取消的任务”一节，不再分配。同日按 ADR-0019 的第二次计划变更不增减编号，只改写 3 个任务行，见 [布局、分级与检查点（2026-11-03）](#布局分级与检查点2026-11-03)。2026-11-05 按 ADR-0023 的计划变更新增 1 个任务行 krepi/0.1/V00/T11，见 [证明门按需求清单渐进实现（2026-11-05）](#证明门按需求清单渐进实现2026-11-05)。2026-11-06 随 kalyx 立项（ADR-0024）的随附变更不增减编号，改写 3 个任务行，见 [2026-11-06 随 kalyx 立项的随附变更](#2026-11-06-随-kalyx-立项的随附变更)。2026-11-08 按 TS-17 补登 1 个任务行 krepi/0.1/F00/T08，见 [补登 krepi/0.1/F00/T08：Actions 设置收紧（2026-11-08）](#补登-krepi01f00t08actions-设置收紧2026-11-08)。同日随硬件线启动（ADR-0031）的计划变更不增减编号，改写 2 个任务行并把 krepi/0.1/F01/T04 在推进队列中前移，见 [随硬件线启动的计划变更（2026-11-08）](#随硬件线启动的计划变更2026-11-08)。2026-11-09 随 kosmo 显示栈定位的计划变更不增减编号，改写 2 个任务行，见 [随 kosmo 显示栈定位的计划变更（2026-11-09）](#随-kosmo-显示栈定位的计划变更2026-11-09)。同日随 kosmo 长期规划（ADR-0033）的随附变更不增减编号，不改任务行，见 [随 kosmo 长期规划的随附变更（2026-11-09）](#随-kosmo-长期规划的随附变更2026-11-09)。2026-11-10 随 kyma 并入 kyto（ADR-0036）的计划变更不增减编号，3 个任务行只换名称、编号与库名，见 [随 kyma 并入 kyto 的计划变更（2026-11-10）](#随-kyma-并入-kyto-的计划变更2026-11-10)。同日按 ADR-0036 决策 7 拆分 krepi/0.1/F00/T04 的计划变更不增减编号，改写 2 个任务行（krepi/0.1/F00/T04 与 krepi/0.1/F02/T02 D6），见 [拆分 krepi/0.1/F00/T04 的计划变更（2026-11-10）](#拆分-krepi01f00t04-的计划变更2026-11-10)。2026-11-11 随 kyto 首个产品的形态族与计算平台（ADR-0039）的随附变更不增减编号，不改任务行，见 [ADR-0039 的随附变更（2026-11-11）](#adr-0039-的随附变更2026-11-11)。同日随 kyto 的长期版本结构（ADR-0041）的随附变更不增减编号，不改任务行，见 [kyto 长期版本 ADR 的随附变更（2026-11-11）](#kyto-长期版本-adr-的随附变更2026-11-11)。2026-11-14 按负责人决定 OD-K28 新增 1 个任务行 krepi/0.1/V00/T12，改写 1 个任务行（krepi/0.1/V01/T00 的验收依赖），见 [新增 krepi/0.1/V00/T12：已提交登记的测试（2026-11-14）](#新增-krepi01v00t12已提交登记的测试2026-11-14)。2026-11-15 按负责人对 krepi/0.1/F01/T04 D4 的决定，不增减编号、不改任务行，只改该任务开工记录一条停止条件的读法，见 [krepi/0.1/F01/T04 D4 的停止条件读法（2026-11-15）](#krepi01f01t04-d4-的停止条件读法2026-11-15)。2026-11-18 按负责人决定 OD-K30 新增 1 个任务行 krepi/0.1/V00/T13，改写 1 个任务行（krepi/0.1/V01/T01 的验收依赖），见 [新增 krepi/0.1/V00/T13：金丝雀的期限与上限随登记（2026-11-18）](#新增-krepi01v00t13金丝雀的期限与上限随登记2026-11-18)。2026-11-19 按 ADR-0058 决策 3 与负责人对其征询的回答新增 1 个任务行 krepi/0.1/V00/T14，不改其他任务行，见 [新增 krepi/0.1/V00/T14：koine 旧架构页交来的内核与形式化文档（2026-11-19）](#新增-krepi01v00t14koine-旧架构页交来的内核与形式化文档2026-11-19)。2026-11-20 按负责人对 krepi/0.1/F00/T05 开工时的决定，不增减编号，改写 1 个任务行（krepi/0.1/F00/T05 的 D1），见 [krepi/0.1/F00/T05 开工时的计划变更（2026-11-20）](#krepi01f00t05-开工时的计划变更2026-11-20)。2026-11-21 按负责人对 krepi/0.1/F02/T01 批 3 计划的决定，不增减编号，改写 1 个任务行（krepi/0.1/F02/T01 的交付物与 D5），见 [krepi/0.1/F02/T01 批 3 中的计划变更（2026-11-21）](#krepi01f02t01-批-3-中的计划变更2026-11-21)。2026-11-23 按负责人对 krepi/0.1/V01/T01 开工时的决定，新增 2 个任务行 krepi/0.1/V01/T02 与 krepi/0.1/F02/T05（KD-233 的板中立入口），改写 2 个任务行（krepi/0.1/V01/T01 的交付物、D1–D3、不含与预算，预算由 M 改为 L；krepi/0.1/F02/T02 的验收依赖），并在推进队列第 32、33 位插入两行，见 [krepi/0.1/V01/T01 开工时的计划变更（2026-11-23）](#krepi01v01t01-开工时的计划变更2026-11-23)。同日按负责人对 krepi/0.1/V01/T02 开工时的决定，不增减编号，改写 1 个任务行（krepi/0.1/V01/T02 的交付物与 D1 各加一句：核心不按板命名的规则写进 krepi `docs/architecture.md`，改正 KD-244 的两行），见 [krepi/0.1/V01/T02 开工时的计划变更（2026-11-23）](#krepi01v01t02-开工时的计划变更2026-11-23)。同日按负责人对 krepi/0.1/V01/T01 批 1 停止点（B1-D1）的决定，不增减编号，改写 1 个任务行（krepi/0.1/V01/T01 的交付物、D1 第 3 点、D3 第 3 点与预算：目标的共用预算按墙钟计，完整门由 ≤3 次改为 ≤4 次，ADR-0064），并在 krepi 交付计划“任务行与执行”加合并、审查与活动位核对三条（KD-235–237），见 [krepi/0.1/V01/T01 批 1 中的计划变更（2026-11-23）](#krepi01v01t01-批-1-中的计划变更2026-11-23)。2026-11-24 krepi/0.1/V01/T02 与 krepi/0.1/F02/T05 关闭之后，按负责人对 krepi/0.1/V01/T01 开工时的决定 8、11，不增减编号，改写 1 个任务行（krepi/0.1/V01/T01 的验收依赖列），并在 krepi `d8cf185` 上重定它的 fdt 根与登记变异（只改名与位置），分母不变，见 [krepi/0.1/V01/T01 续做前的计划变更（2026-11-24）](#krepi01v01t01-续做前的计划变更2026-11-24)。2026-11-25 按负责人对 krepi/0.1/V01/T01 批 4 之后停止的决定 OD-K32，新增 1 个任务行 krepi/0.1/V00/T15（资格作业的提速），改写 1 个任务行（krepi/0.1/V01/T01 的验收依赖与 D3：fdt 的登记变异减为 11 个，源码变异移出 `equality`，D3 的分母由 62 改为 44），并在推进队列第 31 位插入新行，见 [krepi/0.1/V01/T01 批 4 之后的计划变更（2026-11-25）](#krepi01v01t01-批-4-之后的计划变更2026-11-25)。2026-11-26 按负责人决定 OD-K33（[ADR-0067](../docs/decisions/0067-krepi-gate-lanes-and-parts.md)）不增减编号，改写 2 个任务行（krepi/0.1/V00/T15 的交付物、判据、不含与预算：门按分道与目标的部分运行、源码变异的范围，预算由 S 改为 L；krepi/0.1/V01/T01 的 D1 第 3 点与 D3 前两点：登记预算按部分计，fdt 的 18 个登记变异与 `equality` 恢复，D3 的分母由 44 恢复为 62），推进队列的位次不变，见 [krepi/0.1/V00/T15 扩大范围的计划变更（2026-11-26）](#krepi01v00t15-扩大范围的计划变更2026-11-26)。同日按负责人决定不增减编号，在 krepi/0.1/V00/T15 的交付物中加入快速线 check 作业时限的临时处置（KD-267），见 [krepi/0.1/V00/T15 批 1 中的计划变更（2026-11-26）](#krepi01v00t15-批-1-中的计划变更2026-11-26)。2026-11-27 按负责人决定 OD-K34（[ADR-0068](../docs/decisions/0068-krepi-fast-line-jobs.md)）新增 1 个任务行 krepi/0.1/F00/T09（快速线的作业拆分，KD-267），在推进队列第 32 位插入新行，不改其他任务行，见 [新增 krepi/0.1/F00/T09：快速线的作业拆分（2026-11-27）](#新增-krepi01f00t09快速线的作业拆分2026-11-27)。同日按负责人对 krepi/0.1/V01/T01 批 6 停止的决定，不增减编号，改写 1 个任务行（krepi/0.1/V01/T01 的预算补第 2 个改写 PR，D6 第 1 点写明每个停止点 1 个改写 PR），推进队列的位次不变，见 [krepi/0.1/V01/T01 批 6 中的计划变更（2026-11-27）](#krepi01v01t01-批-6-中的计划变更2026-11-27)。同日按负责人对 krepi/0.1/F00/T09 开工时的决定（第 130 项），不增减编号，改写 1 个任务行（krepi/0.1/F00/T09 的交付物、D2 加一点与预算的说明：release 资产带上形式化作业的收据，D2 的计数由 6 变为 7），推进队列的位次不变，见 [krepi/0.1/F00/T09 开工时的计划变更（2026-11-27）](#krepi01f00t09-开工时的计划变更2026-11-27)。2026-11-28 按负责人对 krepi/0.1/V01/T01 批 8 停止的决定 OD-K37，新增 1 个任务行 krepi/0.1/V00/T16（变异建不起来时的判定），改写 1 个任务行（krepi/0.1/V01/T01 的验收依赖加新行，预算由 ≤8 PR 改为 ≤9 PR，第 9 个为只改文档字符串的证明侧 PR），并在推进队列第 33 位插入新行，见 [krepi/0.1/V01/T01 批 8 中的计划变更（2026-11-28）](#krepi01v01t01-批-8-中的计划变更2026-11-28)。同日按负责人对 krepi/0.1/V00/T16 开工时的决定（第 152 项），不增减编号，改写 1 个任务行（krepi/0.1/V00/T16 的 D2：源码变异的 `untranslated` 设一次运行生成数 5% 的上限），见 [krepi/0.1/V00/T16 开工时的计划变更（2026-11-28）](#krepi01v00t16-开工时的计划变更2026-11-28)。同日按负责人对 krepi/0.1/F00/T04 开工时的决定（第 170 项，OD-K39），不增减编号，改写 1 个任务行（krepi/0.1/F00/T04 的 D1：版本登记表加板卡的身份与按板的最低引导程序版本两列，KD-172），见 [krepi/0.1/F00/T04 开工时的计划变更（2026-11-28）](#krepi01f00t04-开工时的计划变更2026-11-28)。2026-11-29 按负责人对 krepi/0.1/F00/T04 批 1 第 1 轮复核所提 O1 的决定（第 174–176 项，OD-K40），不增减编号，改写 1 个任务行（krepi/0.1/F00/T04 的 D1：EEPROM 配置与 SD 卡内容的摘要改为以实例配置的盐为密钥的 HMAC-SHA-256），见 [krepi/0.1/F00/T04 批 1 中的计划变更（2026-11-29）](#krepi01f00t04-批-1-中的计划变更2026-11-29)。同日按负责人对 krepi/0.1/V02/T00 开工时的决定（第 190、192、194 项，OD-K42），不增减编号，改写 5 个任务行（krepi/0.1/V02/T00 的 D6：规格 PR 另可修订 vm 契约中写 `check_config` 何时运行的三处；krepi/0.1/V05/T00、krepi/0.1/V09/T00、krepi/0.1/V10/T00 与 krepi/0.1/V11/T00 的 D1 各加一句，与 krepi/0.1/V02/T00 组合层的步与抽象计数对齐，krepi/0.1/V10/T00 另写明照改后的 vm 契约冻结），见 [krepi/0.1/V02/T00 开工时的计划变更（2026-11-29）](#krepi01v02t00-开工时的计划变更2026-11-29)。同日按负责人对 krepi/0.1/V03/T00 开工时的决定（第 188 项，OD-K43），不增减编号，改写 1 个任务行（krepi/0.1/V03/T00 的 D4：只含布局的入口不设变异，由契约的编译期断言与 krepi/0.1/F03/T06 D6 的编译失败负例承担），见 [krepi/0.1/V03/T00 开工时的计划变更（2026-11-29）](#krepi01v03t00-开工时的计划变更2026-11-29)。同日按负责人对 krepi/0.1/V04/T00 开工时的决定（第 204、206–210 项，OD-K44、OD-K45），不增减编号，改写 4 个任务行（krepi/0.1/V06/T00、krepi/0.1/V08/T00、krepi/0.1/V09/T00 与 krepi/0.1/V11/T00 的 D1 各加一句，与 krepi/0.1/V04/T00 组合层的步对齐；krepi/0.1/V08/T00、krepi/0.1/V09/T00、krepi/0.1/V11/T00 的验收依赖另加 krepi/0.1/V04/T00，krepi/0.1/V11/T00 另加 krepi/0.1/V06/T00，krepi/0.1/V09/T00、krepi/0.1/V11/T00 原与 krepi/0.1/V02/T00 组合层对齐的一句照 KD-293 改写为有限步序列），见 [krepi/0.1/V04/T00 开工时的计划变更（2026-11-29）](#krepi01v04t00-开工时的计划变更2026-11-29)。
- **CAS 不在本页。** cas/0.5/… 编号随 CAS 项目冻结，去向见 [CAS 迁移表](../archive/plans/cas-id-migration.md)；kalyx 的编号见 [kalyx 交付计划](kalyx.md)。

去向有四种写法：

| 去向 | 含义 |
| --- | --- |
| 结案，证据保留 | 冻结时已 COMPLETE。结论与证据链接留在归档；相关代码与测试可以作为搬运来源 |
| 并入 krepi/0.1/… | 范围由该 0.1 任务承接，以 krepi 任务行为准；只承接一部分时，说明列写明承接的部分与其余部分的去向。0.1 任务行没有写明承接的，依据见目标全集的 [0.1 承接的旧任务](krepi-target-scope.md#01-承接的旧任务) |
| 目标全集 0.x「条目」 | 属于 0.2–0.5 阶段的工作，登记在目标全集该阶段的同名条目；阶段开始时按 [实例化规则](krepi.md#目标全集与里程碑实例化) 建立里程碑与任务。名称以“证明：”开头的是形式化验证条目 |
| 取消 | 随重新立项取消，原因写在说明列 |

旧状态取自冻结时的 System 状态归档；未列入状态页的任务按归档页的规则为 PLANNED / NOT RUN。

## 里程碑对照

每行给出冻结时的状态与该里程碑任务的去向，任务逐项见 [任务对照](#任务对照)。

| 旧 ID | 名称 | 旧状态 | 去向 |
| --- | --- | --- | --- |
| system/M00–M03 | QEMU 启动基线；单调时钟与协作循环；中断与异常返回；内存与分配基础 | COMPLETE / PASS（system/M01 为 COMPLETE / QUALIFIED） | 结案，证据保留；没有任务行；system/M01 原宿主时间派生模式的 FAILED 记录保留 |
| system/M04 | Pi 5 单核内核与基础 BSP | IN PROGRESS / QUALIFIED | T00–T06 结案；T07 并入 krepi/0.1/F02/T02 |
| system/M05 | 用户态与微内核机制 | COMPLETE / QUALIFIED | 全部任务（T00–T11）结案，证据保留；legacy 主机测试作为 krepi/0.1/F03 的测试向量 |
| system/M06 | EL0 基础服务与恢复 | COMPLETE / QUALIFIED | 全部任务（T00–T05）结案，证据保留；服务逻辑是 krepi/0.1/F04/T01 的搬运来源 |
| system/M07 | 用户态标准库与原生应用 | IN PROGRESS / QUALIFIED | T01、T05 并入 krepi/0.1/F05/T00；T02 并入 krepi/0.1/F05/T01；T04 进目标全集 0.2「R04 交互闭环」；T07 进目标全集 0.2「线程化运行时、熵与挂钟」；T03、T06、T09、T12–T15 进目标全集 0.4「完整 C++、Go 与上游门」；T08、T10、T11 进目标全集 0.4「glibc 与动态装载」；T00 取消 |
| system/M08 | 多核系统与并行作业 | IN PROGRESS / QUALIFIED | T00 结案；T01–T04、T07、T08 进目标全集 0.2「SMP 内核与合并镜像」；T05 进目标全集 0.2「并行作业，Python 与 Lean 首样例」；T06、T09 进目标全集 0.3「多核收益与满载交互」 |
| system/M09 | 文档、作业与 GUI 桥接 | PLANNED / NOT RUN | T01 并入 krepi/0.1/F06/T00；T04 并入 krepi/0.1/F06/T01；T00、T02、T03、T05、T06、T08、T09 进目标全集 0.2「文档与 GUI 桥接」；T07 进目标全集 0.2「R04 交互闭环」 |
| system/M10 | POSIX/GNU、shell 与 Linux 兼容 | PLANNED / NOT RUN | T05 并入 krepi/0.1/F01/T02（机器可读冻结清单在 krepi/0.1/F01/T07）；T00、T03、T06 进目标全集 0.4「原生 POSIX/GNU」；T01、T04 进目标全集 0.4「终端、shell 与本机工具链」；T02、T07、T08 进目标全集 0.5「Linux 兼容」 |
| system/M11 | 动态装载与插件 | PLANNED / NOT RUN | T00、T01 进目标全集 0.4「glibc 与动态装载」 |
| system/M12 | 网络与 TLS | PLANNED / NOT RUN | T00–T06 进目标全集 0.4「网络与 TLS」 |
| system/M13 | 桌面应用框架 | PLANNED / NOT RUN | T00–T04 进目标全集 0.5「桌面框架」 |
| system/M14 | Python、Lean 与运行时联合验收 | IN PROGRESS / QUALIFIED | T01、T02、T08、T10 进目标全集 0.2「并行作业，Python 与 Lean 首样例」；T14 进目标全集 0.3「质量与性能」；T15 进目标全集 0.3「整机验收」；T03、T11–T13 进目标全集 0.4「完整 CPython 生态」；T04、T05 进目标全集 0.4「Lean 与形式化工作台」；T06 进目标全集 0.4「平台 ABI/SDK v1 稳定契约」；T07 进目标全集 0.5「1.0 联合验收与整机流程」；T09 进目标全集 0.5「Linux 兼容」；T00 取消 |
| system/M15 | 通用内核机制与常驻系统 | PLANNED / NOT RUN | T00 并入 krepi/0.1/F04/T01；T01 并入 krepi/0.1/F03/T00；T03 并入 krepi/0.1/F04/T03；T05 并入 krepi/0.1/F04/T09；T06 并入 krepi/0.1/F04/T04；T08 并入 krepi/0.1/F04/T00；T09 并入 krepi/0.1/F04/T02；T10 并入 krepi/0.1/F03/T01；T02、T04、T11、T12 进目标全集 0.2「线程、等待、上调与用户拷贝」；T13 进目标全集 0.2「SMP 内核与合并镜像」；T07 进目标全集 0.3「存储栈」 |
| system/M16 | Pi 5 设备平台与 DMA | PLANNED / NOT RUN | T00、T01、T03、T04、T07、T09 进目标全集 0.2「设备权限、输入与显示」；T02 进目标全集 0.2「SMP 内核与合并镜像」；T05 进目标全集 0.2「线程化运行时、熵与挂钟」；T06、T08、T11、T12 进目标全集 0.3「电源、热与生命周期设备」；T10 进目标全集 0.3「存储栈」 |
| system/M17 | 工程质量门与验证基建 | PLANNED / NOT RUN | T00 并入 krepi/0.1/F00/T02；T02 并入 krepi/0.1/F00/T04（版本登记表、回归清单与 Pi 5 上的运行；HIL 命令在 kyto 0.1「HIL 首版」）；T03、T07 并入 krepi/0.1/F00/T01；T06 并入 krepi/0.1/F00/T05；T08 并入 krepi/0.1/F04/T04（ELF 检查；内核栈检查在 krepi/0.1/F04/T09）；T01 进目标全集 0.2「SMP 内核与合并镜像」；T04、T09–T11 进目标全集 0.3「质量与性能」；T05 进目标全集 0.3「多核收益与满载交互」 |
| system/M18 | 持久化、包与更新安全 | PLANNED / NOT RUN | T01 并入 krepi/0.1/F01/T00；T00 进目标全集 0.3「存储栈」；T02–T04 进目标全集 0.3「安全生命周期」 |
| system/M19 | 主机集成、交换与采集 | PLANNED / NOT RUN | T00 进目标全集 0.2「R04 交互闭环」；T01 进目标全集 0.5「电脑伴侣与交换」；T02 进目标全集 0.5「采集、外设控制与小组件」；T03 进目标全集 0.5「学习活动」 |
| system/M20 | 测试体系 Rust 化 | IN PROGRESS / QUALIFIED | T00–T04 结案；T05–T08 取消；T04 于 2026-11-03 关闭 |
| system/V00 | 形式化工程与对象生命周期 | IN PROGRESS / QUALIFIED | T00、T01、T03 结案；T02 并入 krepi/0.1/V00/T00；T04 并入 krepi/0.1/V07/T01；T05 并入 krepi/0.1/V02/T01；T27 并入 krepi/0.1/V02/T01（进程与 IPC 对象的创建在 krepi/0.1/V09/T01）；T28 并入 krepi/0.1/V11/T01（状态机部分）；T29、T30 进目标全集 0.2「证明：对象生命周期、等待与顺序组合」，T27、T28 的余下部分也在该条目 |
| system/V01 | 权限、IPC 与预算顺序精化 | PLANNED / NOT RUN | T00、T01 并入 krepi/0.1/V05/T01；T02 并入 krepi/0.1/V07/T01；T03 并入 krepi/0.1/V06/T01；T04 并入 krepi/0.1/V04/T01（账本部分；转借总额不变在 krepi/0.1/V06/T02）；T05–T08 进目标全集 0.2「证明：对象生命周期、等待与顺序组合」，T04 的余下部分也在该条目 |
| system/V02 | 内存、架构与系统安全 | PLANNED / NOT RUN | T01（ASID 代次除外）、T06 并入 krepi/0.1/V01/T01；T02 并入 krepi/0.1/V03/T01（`validate` 部分）；T05、T13 并入 krepi/0.1/V08/T01；T07 并入 krepi/0.1/V10/T01（单线程部分）；T03、T08 进目标全集 0.2「证明：设备授权与 IRQ 路由」；T10–T12 进目标全集 0.2「证明：上下文、用户拷贝与私有 VM」，T01、T02、T07 的余下部分也在该条目；T00、T04、T09、T14、T15 进目标全集 0.3「证明：内存、页表、设备与 DMA」 |
| system/V03 | SMP 并发与跨核回收 | IN PROGRESS / QUALIFIED | T00–T03、T06 进目标全集 0.2「证明：SMP 原语与并发后端」；T04、T05、T07 进目标全集 0.3「证明：SMP 组合与进展」 |
| system/V04 | 二进制对应与发布证明边界 | IN PROGRESS / QUALIFIED | T00 结案；T04 并入 krepi/0.1/V00/T04；T05 并入 krepi/0.1/V00/T09（义务字段；拒绝未登记站点的检查在目标全集 0.2「证明：启动、板级汇编与 unsafe 站点」）；T01–T03、T06 进目标全集 0.3「证明：二进制对应与发布声明」 |
| system/V05 | Rust 验证后端资格与状态连接 | COMPLETE / PASS | 全部任务（T00–T02）结案，证据保留；PASS 只对历史候选成立 |
| system/V06 | 功能证明准入与开发流程 | COMPLETE / PASS | 全部任务（T00–T03）结案，证据保留 |
| system/V07 | 主线证明门恢复与工具再资格 | PLANNED / NOT RUN | T00 并入 krepi/0.1/V00/T00；T01 并入 krepi/0.1/V02/T01；T02 并入 krepi/0.1/V00/T09；T03、T05 并入 krepi/0.1/V00/T05；T04 并入 krepi/0.1/V00/T06（目标时间预算；每条命令的时限在 krepi/0.1/V00/T00；只写影子与余下部分在目标全集 0.2「证明门的预算、复用与进展登记」） |
| system/V08 | 并发与 AArch64 系统语义后端资格 | PLANNED / NOT RUN | T00、T01 进目标全集 0.2「证明：SMP 原语与并发后端」 |
| system/V09 | 时间界与进展 | PLANNED / NOT RUN | T00 进目标全集 0.2「证明门的预算、复用与进展登记」；T01、T02 进目标全集 0.3「证明：SMP 组合与进展」 |

## 任务对照

下表由脚本从 System 计划归档的任务表生成，共 226 行，每个任务 ID 恰好出现一次；2026-11-03 计划变更改接的行在原位改写，改动逐项见 [旧编号去向的改动](#旧编号去向的改动)。说明列先写原任务的交付物；有处置说明时写在交付物之后的句子里。

| 去向 | 任务数 |
| --- | --- |
| 结案，证据保留 | 42 |
| 并入 krepi/0.1 | 46 |
| 目标全集 0.2 | 55 |
| 目标全集 0.3 | 33 |
| 目标全集 0.4 | 31 |
| 目标全集 0.5 | 13 |
| 取消 | 6 |
| 合计 | 226 |

| Task ID | 旧状态 | 去向 | 说明 |
| --- | --- | --- | --- |
| system/M04/T00 | COMPLETE / PASS | 结案，证据保留 | 最小启动与 UART |
| system/M04/T01 | COMPLETE / PASS | 结案，证据保留 | EL1 入口与 FDT |
| system/M04/T02 | COMPLETE / PASS | 结案，证据保留 | GIC、物理定时 IRQ 与异常返回 |
| system/M04/T03 | COMPLETE / PASS | 结案，证据保留 | MMU 与有界分配探针 |
| system/M04/T04 | COMPLETE / PASS | 结案，证据保留 | 完整内核物理目标 |
| system/M04/T05 | COMPLETE / PASS | 结案，证据保留 | 完整 RAM 与缓存契约 |
| system/M04/T06 | COMPLETE / PASS | 结案，证据保留 | PCIe/RP1 与最小 GPIO |
| system/M04/T07 | PLANNED / NOT RUN | 并入 krepi/0.1/F02/T02 | Pi 5 板级诊断收据（故障符号化、勘误表、10 次冷启动）与板级说明（`hardware-platform.md` 一节）。在 krepi 镜像上经 HIL 重新取得 |
| system/M05/T00 | COMPLETE / PASS | 结案，证据保留 | 契约、诊断与持久资源 |
| system/M05/T01 | COMPLETE / PASS | 结案，证据保留 | 地址空间与用户入口 |
| system/M05/T02 | COMPLETE / PASS | 结案，证据保留 | 完整上下文 |
| system/M05/T03 | COMPLETE / PASS | 结案，证据保留 | 调度与生命周期 |
| system/M05/T04 | COMPLETE / PASS | 结案，证据保留 | Thread/Endpoint 权限与有界 IPC |
| system/M05/T05 | COMPLETE / PASS | 结案，证据保留 | 通知与可靠等待 |
| system/M05/T06 | COMPLETE / PASS | 结案，证据保留 | 消息转授与撤权回滚 |
| system/M05/T07 | COMPLETE / PASS | 结案，证据保留 | 共享缓冲与有界队列 |
| system/M05/T08 | COMPLETE / PASS | 结案，证据保留 | 同步预算转借与优先级传播 |
| system/M05/T09 | COMPLETE / PASS | 结案，证据保留 | EL0 root 与静态装载 |
| system/M05/T10 | COMPLETE / PASS | 结案，证据保留 | 首个 EL0 设备授权样例 |
| system/M05/T11 | COMPLETE / PASS | 结案，证据保留 | 隔离回归与测量入口 |
| system/M06/T00 | COMPLETE / PASS | 结案，证据保留 | 服务拓扑与恢复 |
| system/M06/T01 | COMPLETE / PASS | 结案，证据保留 | EL0 文件服务 |
| system/M06/T02 | COMPLETE / PASS | 结案，证据保留 | 标准流、时间与随机 |
| system/M06/T03 | COMPLETE / PASS | 结案，证据保留 | Pi 5 普通驱动交接 |
| system/M06/T04 | COMPLETE / PASS | 结案，证据保留 | 持久存储与掉电恢复 |
| system/M06/T05 | COMPLETE / PASS | 结案，证据保留 | 更新与系统恢复 |
| system/M07/T00 | BLOCKED / QUALIFIED | 取消 | M07 工具链审计登记簿 v1（单一机器可读文件）及分派表，由既有审计记录机械汇总。审计登记任务随重新立项取消（ADR-0017 决策 7）；既有审计记录留在旧树，实现任务开工时按需查阅，只产出 KNOWN、HANDOFF、UNKNOWN 记录 |
| system/M07/T01 | BLOCKED / QUALIFIED | 并入 krepi/0.1/F05/T00 | 经 system/M15/T00 常驻 root 装载普通静态 ELF 的应用入口，及按固定版本可重建的 SDK 包。旧树证据保留在归档，不作为 krepi 的证据 |
| system/M07/T02 | BLOCKED / QUALIFIED | 并入 krepi/0.1/F05/T01 | 既有 Rust/C/C++ 标准库切片程序经 system/M07/T01 入口在 QEMU 与 Pi 5 的运行记录。旧树证据保留在归档，不作为 krepi 的证据 |
| system/M07/T03 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Rust/C/C++ 冻结上游测试清单及 FFI/OOM/权限/故障/重复回收用例的汇总通过报告，不含新实现 |
| system/M07/T04 | PLANNED / NOT RUN | 目标全集 0.2「R04 交互闭环」 | 固定提交的普通 Rust std CAS/UI 在 QEMU 与 Pi 5 的冻结场景运行记录 |
| system/M07/T05 | BLOCKED / NOT RUN | 并入 krepi/0.1/F05/T00 | 初始 sysroot 配置清单（单文件）：CRT、静态入口、初始 newlib、aarch64-casxi-initial 与 C/C++/Rust 构建链。由 krepi/0.1/F05/T00 D1 的 SDK 清单冻结承接；暂停随 ADR-0017 决策 7 取消 |
| system/M07/T06 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | GOOS=casxi/GOARCH=arm64 首个配置（CGO_ENABLED=0）的 Go 端口，及冻结样例在 QEMU 与 Pi 5 的运行记录 |
| system/M07/T07 | PLANNED / NOT RUN | 目标全集 0.2「线程化运行时、熵与挂钟」 | 初始 newlib sysroot 上的 pthread 库与 Rust/C++ 线程后端，及冻结测试清单的运行记录。建在 newlib 上还是直接做静态 glibc 待 OD-K04 |
| system/M07/T08 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | 按冻结配置构建的静态 glibc sysroot：Casxi sysdeps、NPTL 与静态 TLS |
| system/M07/T09 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | 含 libunwind/libc++abi 异常、RTTI 与 iostream/文件流 I/O 的 C++ sysroot 及冻结测试子集记录 |
| system/M07/T10 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | glibc rtld 的静态与动态 TLS 基础：新线程上 general/local-dynamic 与 TLSDESC 的分配与回收 |
| system/M07/T11 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | newlib 与 glibc 并存与选择规则（一页文档）及构建选择开关 |
| system/M07/T12 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Go 运行时扩展：G/M/P、GC、栈增长与异步抢占，经统一熵与挂钟接口接入 |
| system/M07/T13 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Go netpoll 与 cgo：net 包与 cgo 可用的 Go 端口 |
| system/M07/T14 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Go 标准库冻结包测试清单的汇总通过报告，不含新实现 |
| system/M07/T15 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | 冻结名单第三方源码项目的 Casxi 移植与选定自带测试记录 |
| system/M08/T00 | COMPLETE / PASS | 结案，证据保留 | 状态与同步契约 |
| system/M08/T01 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | 固定映射 SMP profile 在 QEMU 1/2/4 vCPU 上的次核启动关闭收据（当前 main 精确候选）。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T02 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | 固定共享地址空间 SMP profile 的跨核分派/迁移/IPI/唤醒与累计总账：冻结矩阵文件与关闭收据。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T03 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | 固定 profile 下跨核失效确认与安全回收：冻结回收矩阵文件与关闭收据。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T04 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | Pi 5 四核精确镜像上 T02/T03 矩阵标注行与固定映射检查的三次冷启动收据。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T05 | PLANNED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 一个具名可拆分作业类型在 1/2/4 个 worker 下的有界并行 Job 服务 |
| system/M08/T06 | PLANNED / NOT RUN | 目标全集 0.3「多核收益与满载交互」 | Pi 5 固定工作量 1/2/4 核的无界面收益测量报告，按预注册阈值判 PASS 或 FAILED |
| system/M08/T07 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | 不依赖 UI/CAS 的合成 EL0 多核负载，QEMU 1/2/4 核与 Pi 5 四核收据。跨核行为按机制分别验收 |
| system/M08/T08 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | Transaction、Publication、停止邮箱 3 个 litmus 在 Pi 5 四核上的结果计数表 |
| system/M08/T09 | PLANNED / NOT RUN | 目标全集 0.3「多核收益与满载交互」 | Pi 5 四核满载下真实 GUI 输入→呈现与取消→终态的 p50/p95/p99/max 时延报告 |
| system/M09/T00 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 文档服务 v0：主机与设备共用源码、不做 I/O 的 Rust 文档模型库，EL0 文档服务与 doc-format v0 规格 |
| system/M09/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/F06/T00 | Job 服务 v0：EL0 Job 服务、Rust SDK 与 worker 接口表（Rust 与 C 头文件） |
| system/M09/T02 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 离屏 surface 服务与位图/字形资源上传接口及 SDK（EL0） |
| system/M09/T03 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | QEMU 协议闭环：EL0 离屏或串口客户完成文件→文档→Job→结果→离屏视图→保存→重开 |
| system/M09/T04 | PLANNED / NOT RUN | 并入 krepi/0.1/F06/T01 | R03 System 侧收据：锁定 CAS 提交的 EL0 串口 CAS 程序经 Job 服务在主机、QEMU、Pi 5 逐项比对。本任务锁定 kalyx `v0.3.0` 所指的公开 MIT 提交，与 krepi/0.1/F04/T07 锁定的 `v0.1.0` 不同（KD-33 取 (b)，ADR-0024） |
| system/M09/T05 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 静态应用登记 v0：描述格式与解析器、服务名册与 epoch、生命周期处置表与默认放行的统一策略检查点 |
| system/M09/T06 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 设备接入适配层：把 system/M16/T03、system/M16/T04 的驱动接到 surface、焦点与输入流 |
| system/M09/T07 | PLANNED / NOT RUN | 目标全集 0.2「R04 交互闭环」 | 真实 UI 与设备闭环（R04 System 侧）：casxi-ui 固定提交在 Pi 5 开发显示与登记型号 USB 键盘上的收据。UI 仓库以 kosmo 建立（ADR-0017 决策 3） |
| system/M09/T08 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 焦点代次、固定语义命令集、系统剪贴板与视图生命周期协议及 SDK（EL0） |
| system/M09/T09 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | IF-12 类型化共享值模式与受控重算：版本化值编码、循环依赖诊断与供撤销使用的提交历史 |
| system/M10/T00 | PLANNED / NOT RUN | 目标全集 0.4「原生 POSIX/GNU」 | 进程、线程与信号语义：T05 清单 process 与 signal 族经 glibc Casxi sysdeps 与受权 EL0 进程服务实现。其中 COW 与 fork 的内核前提在 0.2「内存对象 v2」，共享与 PI futex 在 0.2「线程、等待、上调与用户拷贝」 |
| system/M10/T01 | PLANNED / NOT RUN | 目标全集 0.4「终端、shell 与本机工具链」 | PTY/termios 服务、T05 选定的 shell 与基础工具名单在 Casxi 上交互运行 |
| system/M10/T02 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | Linux ABI 入口与 T05 清单 linux-abi 族 syscall，用清单列出的未修改静态 AArch64 程序集验证 |
| system/M10/T03 | PLANNED / NOT RUN | 目标全集 0.4「原生 POSIX/GNU」 | POSIX/GNU/Linux 兼容矩阵汇总门：在 T05 冻结清单上复跑选定测试并产出矩阵报告，不做实现。Linux 部分在 0.5「Linux 兼容」 |
| system/M10/T04 | PLANNED / NOT RUN | 目标全集 0.4「终端、shell 与本机工具链」 | 设备本机编译工具链：单一选定工具链的交叉构建产物装在持久卷上，在 Casxi 上编译、链接并运行固定样例 |
| system/M10/T05 | BLOCKED / NOT RUN | 并入 krepi/0.1/F01/T02 | POSIX/GNU/Linux 基线选型提案与机器可读冻结清单（casxi-build），清单经负责人批准。选型提案与 ADR 在 krepi/0.1/F01/T02，机器可读冻结清单在 krepi/0.1/F01/T07；暂停随 ADR-0017 决策 7 取消 |
| system/M10/T06 | PLANNED / NOT RUN | 目标全集 0.4「原生 POSIX/GNU」 | 文件、内存映射、locale 与时间语义：T05 清单 fs 与 locale-time 族映射到 system/M06/T01 文件服务与 glibc。MAP_SHARED 与文件映射的内核机制在 0.2「内存对象 v2」 |
| system/M10/T07 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | 未修改的动态链接 AArch64 Linux 程序：经 glibc ld.so 运行 T05 清单列出的动态程序集 |
| system/M10/T08 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | Linux 网络 syscall：T05 清单 linux-net 族与清单列出的网络程序 |
| system/M11/T00 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | PT_INTERP 支持：EL0 进程管理器启动 glibc ld.so，装载动态程序及其 DT_NEEDED 共享库 |
| system/M11/T01 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | dlopen/dlsym/dlclose 插件生命周期：按 glibc 引用计数卸载语义的固定插件夹具集与回收收据 |
| system/M12/T00 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | QEMU 网络 v0：EL0 virtio-net 驱动、选定协议栈的网络服务与 libc socket 适配（IPv4/TCP/UDP） |
| system/M12/T01 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | TLS 库与证书：T06 选定的 TLS/密码库在 Casxi 上构建运行，接熵源、socket 与系统 CA bundle |
| system/M12/T02 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | 联网与恢复联合验收：冻结场景矩阵在 QEMU 与 Pi 5 上各跑一次的联合收据 |
| system/M12/T03 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | IPv6 与 DNS：选定协议栈上的 IPv6 TCP/UDP 与 getaddrinfo 存根解析器 |
| system/M12/T04 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | Pi 5 RP1 以太网 EL0 驱动：DMA 经 system/M16/T00、system/M16/T09 授权，接入 T00 的网络服务 |
| system/M12/T05 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | 网络校时：SNTP 客户端经受信服务写入 system/M16/T05 挂钟 |
| system/M12/T06 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | 网络协议栈与 TLS/密码库选型比较提案（casxi-build 提案文档），结果为负责人决策。选型提案随该条目实例化（krepi/0.1/F01/T02 的“不含”） |
| system/M13/T00 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 框架平台后端：按 T03 冻结的后端接口清单实现，框架自带固定示例在 QEMU 运行 |
| system/M13/T01 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 真实桌面应用：2 个冻结应用（新写参考应用与固定版本开源应用移植）在 QEMU 与 Pi 5 上的场景收据 |
| system/M13/T02 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 桌面 Linux 二进制路径：冻结的未修改 Linux 桌面程序集经兼容层与选定显示协议子集运行 |
| system/M13/T03 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 桌面框架、显示协议与渲染后端选型比较提案（casxi-build 提案文档），结果为负责人决策。开发显示、输入栈与渲染路径的架构决定在 krepi/0.1/F01/T04 |
| system/M13/T04 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | SDK 打包：框架 sysroot、模板工程与开发文档，模板工程交叉构建并在 QEMU 运行 |
| system/M14/T00 | BLOCKED / QUALIFIED | 取消 | M14 引擎审计登记簿 v1（单一机器可读文件）及分派表，由既有审计记录机械汇总。审计登记任务随重新立项取消（ADR-0017 决策 7）；既有审计记录留在旧树，实现任务开工时按需查阅，只产出 KNOWN、HANDOFF、UNKNOWN 记录 |
| system/M14/T01 | BLOCKED / QUALIFIED | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | system/M14/T08 冻结样例的主机参考记录：输出、诊断、产物格式与资源参考。2026-10-11 的主机收据保留在归档 |
| system/M14/T02 | PLANNED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 按 system/M14/T08 冻结引擎与最小配置在 QEMU 与 Pi 5 运行冻结 Python 脚本的垂直样例记录 |
| system/M14/T03 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | 原生 CPython 构建配方及按冻结标准库分区与测试清单的运行报告 |
| system/M14/T04 | PLANNED / NOT RUN | 目标全集 0.4「Lean 与形式化工作台」 | 冻结样例集在 QEMU 与 Pi 5 的 PF-C、PF-R、PF-K 三门记录 |
| system/M14/T05 | PLANNED / NOT RUN | 目标全集 0.4「Lean 与形式化工作台」 | 冻结 Lake 工程在设备上的原生构建、运行、检查与离线重建记录 |
| system/M14/T06 | PLANNED / NOT RUN | 目标全集 0.4「平台 ABI/SDK v1 稳定契约」 | 版本化 ABI/协议与支持范围说明 v1、合规测试，及发布配置上的真实运行时样例记录 |
| system/M14/T07 | PLANNED / NOT RUN | 目标全集 0.5「1.0 联合验收与整机流程」 | 引用各依赖验收记录的平台联合验收清单与重跑报告，不含新实现 |
| system/M14/T08 | BLOCKED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 首个 Python 与 Lean 垂直样例的引擎配置冻结清单（单文件）。引擎与版本见 OD-17 行；暂停随 ADR-0017 决策 7 取消 |
| system/M14/T09 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | 官方 Linux aarch64 Lean/Lake 发行包经兼容层构建、运行与检查 system/M14/T05 冻结工程的记录 |
| system/M14/T10 | PLANNED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 主机 Lean→C 交叉编译的静态 ELF 在 QEMU 与 Pi 5 运行的 Lean 垂直样例记录 |
| system/M14/T11 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | 目标上 venv、ensurepip 与 pip 的安装、卸载与隔离构建记录（离线 wheelhouse 与 TLS 索引） |
| system/M14/T12 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | C/C++ 原生扩展的设备上构建与导入，及冻结生态样例包的安装、导入与运行记录 |
| system/M14/T13 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | 完整配置 CPython 的 I/O、异常、停止、堆耗尽、重复回收与 GUI 联动、保存重开场景记录 |
| system/M14/T14 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | 热点优化准入记录：Rust/内建函数/汇编差分、ABI、抢占与迁移检查及 Pi 5 微基准 |
| system/M14/T15 | PLANNED / NOT RUN | 目标全集 0.3「整机验收」 | 整机热、电源与能耗联合验收记录（与 R05/R06 联验） |
| system/M15/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T01 | 默认 profile 镜像冷启动不读串口即进入常驻 EL0 root，常驻文件、块、流、UART 四服务，附 Rust 常驻套件。现有诊断套件经常驻路径回归（OD-31）不承接，诊断控制器不搬运 |
| system/M15/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/F03/T00 | 集中的编译期容量配置（默认 64 进程、256 线程）、ASID 代次翻转与按调用域收取的元数据配额。承接容量与配额部分，容量改为启动时配置；ASID 代次翻转在 0.2「线程、等待、上调与用户拷贝」 |
| system/M15/T02 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 单核常驻路径上的线程 create、start、exit、join、exit_group syscall 与栈槽复用，附 Rust QEMU 套件 |
| system/M15/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T03 | 单核受权 VM 对象 syscall（reserve、commit、decommit、mprotect、release）与撤权两阶段报告。承接单线程部分；两个线程交错操作同一区域与多线程 VM 在 0.2「内存对象 v2」 |
| system/M15/T04 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 单核用户 fault handler 注册、异步上调与线程中断 syscall，投递与返回逐位保存上下文 |
| system/M15/T05 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T09 | 默认 profile ELF 的 5 类 EL1 入口栈上界报告、链接期断言与每 CPU 应急栈。调用图工具的选型待 OD-K08；栈最坏界的证明在 0.2「证明门的预算、复用与进展登记」 |
| system/M15/T06 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T04 | release profile（剔除串口自测与故意故障探针）与 xtask ELF 符号检查，作为 system/V04/T03 的发布声明配置 |
| system/M15/T07 | PLANNED / NOT RUN | 目标全集 0.3「存储栈」 | root 从持久卷读取不超过写定上限的静态 ELF，按调用方给定的 SHA-256 校验后装载运行 |
| system/M15/T08 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T00 | src/abi 单一 SVC 分派表与入库的 v1 操作号清单（op、版本、参数、错误码），常驻路径只经此表分派 |
| system/M15/T09 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T02 | root 凭受权 capability 创建 endpoint、notification 与子进程的 3 组 syscall，登记于 v1 分派表 |
| system/M15/T10 | PLANNED / NOT RUN | 并入 krepi/0.1/F03/T01 | 每进程一张 capability 句柄表，覆盖开工记录列出的对象类型，取代逐控制器句柄表。krepi/0.1/F03/T01 按新对象模型交付每进程 capability 表；旧树的逐控制器句柄表不搬运 |
| system/M15/T11 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 单核私有 futex wait、wake、timeout 与容量 K 的 wait set syscall，附 Rust QEMU 套件。wait set 基础在 krepi/0.1/F03/T03 |
| system/M15/T12 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 分块 copyin/copyout、有上限的 NUL 结尾字符串与 iovec 拷贝，并在 EL1 启用 PAN |
| system/M15/T13 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | 单一 cache-on 镜像同时启用 SMP 与 UART、SD、RP1、VirtIO 设备路径，移除编译期互斥。单镜像原则（护栏 5）不允许产品 profile 编译期互斥 |
| system/M16/T00 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | 内核 DMA 授权对象（锁页、封存、总线地址类型、缓存维护调用、停止读回排空与隔离）及 QEMU VirtIO 块改接 |
| system/M16/T01 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | 受信 EL0 固件 mailbox 服务：独占 mailbox，按消费任务冻结标签白名单，缓冲由内核分配并锁定 |
| system/M16/T02 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | EL0 温控服务：SoC 片上温度源采样、RP1 PWM 风扇与转速驱动、负责人确认的阈值动作表。承接 Pi 5 四核所需的最小温控切片；其余热策略在 0.3「电源、热与生命周期设备」 |
| system/M16/T03 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | QEMU qemu-xhci 与 Pi 5 RP1 xHCI 共用的 EL0 xHCI 驱动及 HID 启动协议键盘驱动，只支持根端口直连 |
| system/M16/T04 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | EL0 开发显示驱动：QEMU virtio-gpu 2D 与 virtio-input 键盘，Pi 5 开发显示，单 scanout surface |
| system/M16/T05 | PLANNED / NOT RUN | 目标全集 0.2「线程化运行时、熵与挂钟」 | EL0 熵服务与挂钟服务（Pi 5 SoC RNG 与固件 RTC，QEMU virtio-rng 与 PL031），接入 Rust std 与 libc |
| system/M16/T06 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | 按 R04/R05 器件选型冻结的 RP1 控制器实例各一个 EL0 驱动，并以 pinmux/GPIO 服务替换固定回环。器件随 R04、R05 选型（OD-K03） |
| system/M16/T07 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | 在 system/M06/T03 驱动上扩展的受信 EL0 RP1 总线管理域：共享 INTA 解复用、时钟与复位请求、寄存器页分发。RP1 INTA 解复用的交接基线在 krepi/0.1/F02/T03 |
| system/M16/T08 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | 热策略、EL1 CPU idle 进入与经 mailbox 的固定档位频率策略，附四核连续负载记录 |
| system/M16/T09 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | RP1 子设备的 PCIe 入站窗口与 bus master 按设备授权，并确定首个中断配置 |
| system/M16/T10 | PLANNED / NOT RUN | 目标全集 0.3「存储栈」 | Pi 5 EL0 SDHCI ADMA2 驱动，经 system/M16/T00 的 DMA 授权在已登记的 64 MiB 区间读写 |
| system/M16/T11 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | PSCI SYSTEM_RESET 与 SYSTEM_OFF 作为受权 EL1 调用，只在 power-ready 回执后执行 |
| system/M16/T12 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | EL0 硬件看门狗驱动：supervisor 按写定周期喂狗，挂死时硬件复位 |
| system/M17/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T02 | casxi-system 的自托管 runner、CI workflow 与 main 分支保护。范围扩到 krepi、kosmo、kalyx；runner 改为 GitHub 托管 runner，不用自托管 runner（ADR-0018） |
| system/M17/T01 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | `cargo xtask suite` 的 QEMU 回归矩阵入口（冻结的套件、profile 与 feature 组合），接入 CI。单镜像下不再有 feature 组合矩阵（护栏 5），冻结回归清单的 QEMU 入口在该条目接入 CI；QEMU 运行器由 krepi/0.1/F00/T03 交付 |
| system/M17/T02 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T04 | Pi 5 无人值守 HIL 命令：继电器上电、TFTP 发布、串口采集、断电与收据。krepi/0.1/F00/T04 承接版本登记表、HIL 回归清单、ktema 中 krepi 一侧的脚本与配置（拉取、绑定、收据核对与夜间定时）与 Pi 5 上的运行（自检镜像的冷启动与夜间运行）；HIL 命令与运行流程（继电器上电与独立确认、TFTP 发布、网络启动核对、串口采集、断电与收据写出）由 kyto 0.1「HIL 首版」（kyto/0.1/H00）交付，不在本页的去向内（ADR-0036 决策 7） |
| system/M17/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T01 | 固定版本的工具链与两个可复现内核镜像（QEMU 与 Pi 5）。承接 D1、D2、D4；D3 的两个可复现内核镜像与 D5 的版本核对在 0.3「证明：二进制对应与发布声明」 |
| system/M17/T04 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | 主机测试的行与分支覆盖报告，以及按首次测量冻结的模块下限回退门 |
| system/M17/T05 | PLANNED / NOT RUN | 目标全集 0.3「多核收益与满载交互」 | PERF-01 Pi 5 基线（同核 call／reply／往返，复制与共享两条路径）与版本化预算 |
| system/M17/T06 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T05 | 版本化已知失败台账与主机测试基线恢复。`test_feature_gate` 部分属于 legacy feature 门，不承接 |
| system/M17/T07 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T01 | 构建链（`bootbundle.py`、镜像构建脚本与 `build.rs` 的 Python 调用）Rust 化的负责人决策。krepi 的构建用 Cargo 与 `cargo xtask`（OD-K02 决定前的做法），旧树的 Python 构建链按 ADR-0017 决策 13 退役，这项决策不再需要 |
| system/M17/T08 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T04 | unsafe、kernel-state、ELF 与内核栈四个清单检查器的 Rust 版本，作为 `cargo xtask check` 必经步骤。承接 ELF 检查（krepi/0.1/F04/T04）与内核栈检查（krepi/0.1/F04/T09）；unsafe 与 kernel-state 清单检查在 0.2「SMP 内核与合并镜像」；旧树的 Python 检查器不搬运 |
| system/M17/T09 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | EL1 不可信输入入口的模糊或属性测试与入库语料 |
| system/M17/T10 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | 以 system/M08/T07 的合成负载在 QEMU 1/2/4 核按固定时长运行的长时压力与资源归零门 |
| system/M17/T11 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | system/M01 宿主时间派生模式计数倒退失败的诊断构建、复现收据与根因记录。在 krepi 的计时代码上复现或排除；旧树不再改动，system/M01 的 FAILED 记录保留 |
| system/M18/T00 | PLANNED / NOT RUN | 目标全集 0.3「存储栈」 | 正式持久文件系统 EL0 服务：层级目录、同卷原子 rename、增量写与 fsync、断电恢复与配额，QEMU 与 Pi 5 分列。后端与盘上格式的架构决定在 krepi/0.1/F01/T03 |
| system/M18/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/F01/T00 | 威胁模型与密钥能力契约（研究实验 E08 转正式），及按契约实现的受信 EL0 密钥服务。承接威胁模型的规格部分；密钥能力契约与受信 EL0 密钥服务的实现在 0.3「安全生命周期」（[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md) 决策 11） |
| system/M18/T02 | PLANNED / NOT RUN | 目标全集 0.3「安全生命周期」 | 签名包格式与验证、防回滚、manifest 权限上限与授权分离、应用／库／小组件的安装卸载事务 |
| system/M18/T03 | PLANNED / NOT RUN | 目标全集 0.3「安全生命周期」 | 签名的引导内核与固件更新、回退与恢复介质 |
| system/M18/T04 | PLANNED / NOT RUN | 目标全集 0.3「安全生命周期」 | CAP-19 与 IF-17 的会话使用策略与受限模式：supervisor 持有的策略对象与统一检查点拒绝 |
| system/M19/T00 | PLANNED / NOT RUN | 目标全集 0.2「R04 交互闭环」 | 文档、Job、命令与焦点协议在一种主机 OS 上的平台后端，与设备实现共享源码 |
| system/M19/T01 | PLANNED / NOT RUN | 目标全集 0.5「电脑伴侣与交换」 | IF-16 文档与资源交换，首个传输为网络 |
| system/M19/T02 | PLANNED / NOT RUN | 目标全集 0.5「采集、外设控制与小组件」 | IF-15 采集与设备流服务，模拟源与真实器件分列 |
| system/M19/T03 | PLANNED / NOT RUN | 目标全集 0.5「学习活动」 | CAP-20 活动文档权限：作者、参考答案、评分规则与作答数据隔离，课堂分发与回收 |
| system/M20/T00 | COMPLETE / PASS | 结案，证据保留 | 决定与约定 |
| system/M20/T01 | COMPLETE / PASS | 结案，证据保留 | 工具 crate 与 QEMU 核心试点 |
| system/M20/T02 | COMPLETE / PASS | 结案，证据保留 | 已合入的套件与主机测试替换（PR #17–#29），及 `tests/` 剩余 Python 的移交清单 |
| system/M20/T03 | COMPLETE / PASS | 结案，证据保留 | 已合入的归档模块与首批校验器（PR #30–#52），及 `scripts/` 剩余 Python 的归属清单 |
| system/M20/T04 | COMPLETE / QUALIFIED | 结案，证据保留 | Pi 5 与 RP1 套件的 Rust 版本（按需扩展已有 serial 模块），删除清单中归本任务的 Python。2026-11-03 关闭 |
| system/M20/T05 | PLANNED / NOT RUN | 取消 | 剩余 Python 的删除、标签归档与白名单，`cargo xtask check` 的 Python 调用收口。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/M20/T06 | PLANNED / NOT RUN | 取消 | system/M20/T03 清单中不需 pyscan 的记录校验器的 Rust 版本。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/M20/T07 | PLANNED / NOT RUN | 取消 | pyscan 模块与 system/M20/T03 清单中需 pyscan 的校验器的 Rust 版本。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/M20/T08 | PLANNED / NOT RUN | 取消 | `tests/runtime` 下 qualify.py 宿主驱动的 Rust 版本，解释器内夹具保留并由 Rust 启动。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/V00/T00 | COMPLETE / PASS | 结案，证据保留 | 范围、规范与可信边界 |
| system/V00/T01 | COMPLETE / PASS | 结案，证据保留 | 本地 required 目标与可信收据 |
| system/V00/T02 | BLOCKED / QUALIFIED | 并入 krepi/0.1/V00/T00 | 干净目录 bootstrap 收据：空前缀冷构建、资格与封存，并用该安装运行 wait-core 与 thread-references。bootstrap 与封存由 krepi/0.1/V00/T00 的封存运行镜像构建作业承接，资格由 `cargo xtask formal run` 的资格回归承接；wait-core 与 thread-references 是 legacy 目标，不迁移 |
| system/V00/T03 | COMPLETE / PASS | 结案，证据保留 | 真实 Thread 初始化与状态写回 |
| system/V00/T04 | BLOCKED / QUALIFIED | 并入 krepi/0.1/V07/T01 | 独立 object-waits 目标（OW-01–OW-10）在 main 冻结提交上的 VERIFIED 收据。等待语义的规格在 krepi/0.1/V07/T00，精化在 krepi/0.1/V07/T01；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V00/T05 | BLOCKED / QUALIFIED | 并入 krepi/0.1/V02/T01 | pool-lifecycle 目标收据：池不变量 POOL-INV-01–06 与 activate/activate_on 调用闭包义务。对象池生命周期的证明对象改为 krepi 的对象表（规格 krepi/0.1/V02/T00，精化 krepi/0.1/V02/T01）；DR06 的四类缺陷进入 krepi/0.1/V02/T00 D4 的变异表，适用的类别在 krepi/0.1/V02/T01 D3 执行；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V00/T27 | PLANNED / NOT RUN | 并入 krepi/0.1/V02/T01 | 创建与代次精化目标：bootstrap_kernel、create_pair、create_process_with_thread、create_thread。代次在重写后的对象表上证明（krepi/0.1/V02/T01）；endpoint、notification 与子进程的创建在 krepi/0.1/V09/T01 证明；线程创建随线程在 0.2，证明在 0.2「证明：对象生命周期、等待与顺序组合」；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V00/T28 | PLANNED / NOT RUN | 并入 krepi/0.1/V11/T01 | 终止、静止与等待连接的精化目标：exit/terminate/fault/stop/finish/quiesce 入口。进程生命周期状态机（exit、强杀、故障终止、reap 与死亡通知）的规格在 krepi/0.1/V11/T00，精化在 krepi/0.1/V11/T01；跨对象的终止、静止与回收在 0.2「证明：对象生命周期、等待与顺序组合」 |
| system/V00/T29 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 关联表、回收与引用账本的精化目标，以及调用方与外部义务表 |
| system/V00/T30 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 对象池有限轨迹定理：步关系为 V00 已证生命周期转移与既有等待操作的并集 |
| system/V01/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/V05/T01 | capability-resolution 目标：capabilities/ 下 mod、types、grants、reservation 的解析与衰减。对应 krepi 的 capability 组件（规格 krepi/0.1/V05/T00，精化 krepi/0.1/V05/T01）；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/V05/T01 | capability-revocation 目标：cleanup.rs、transfer.rs 与 target 引用后端的撤销/转授事务。对应 krepi 的 capability 组件中的两阶段撤权与级联（规格 krepi/0.1/V05/T00）；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T02 | PLANNED / NOT RUN | 并入 krepi/0.1/V07/T01 | shared-waits 目标：waits/admission.rs、completion.rs 与冻结登记源的身份与容量精化。对应 krepi 的等待组件（规格 krepi/0.1/V07/T00）；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/V06/T01 | ipc-calls 目标：ipc/ 的 call/receive/reply 与 waits/transfers.rs 的转授结果。对应 krepi 的 IPC 组件（规格 krepi/0.1/V06/T00）；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T04 | PLANNED / NOT RUN | 并入 krepi/0.1/V04/T01 | budget-ledger 目标：credit.rs、scopes、loans.rs、waits/budgets.rs 的预算、作用域与借贷精化。调度预算账本在 krepi/0.1/V04 证明（规格 krepi/0.1/V04/T00），转借期间预算总额不变由 krepi/0.1/V06/T02 的组合定理证明；预算作用域与其余借贷精化在 0.2「证明：对象生命周期、等待与顺序组合」 |
| system/V01/T05 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 顺序组合定理：冻结的共享等待、调度与 execution 组合入口的 frame、失败原子性与有限 trace 安全 |
| system/V01/T06 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | native-waits 目标：futex 式比较后登记、wait set 与用户上调的投递和返回 |
| system/V01/T07 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | notification-join 目标：notifications/ 与 objects/joins/ 的一次消费与引用责任。通知的语义在 0.1 写进 krepi/0.1/V07/T00 的规格；join 随线程在 0.2 |
| system/V01/T08 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | call/join 依赖图无环定理：以 system/V01/T03、system/V01/T07 的转移为步关系 |
| system/V02/T00 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | memory-extents 目标：memory 的 types.rs、extents.rs、page.rs、heap.rs 分配器与区间精化收据 |
| system/V02/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/V01/T01 | 页表逻辑目标：arch/aarch64 的 asid.rs、paging/、address.rs、cache_range.rs 纯 Rust 逻辑精化。描述符、权限与 W^X、地址算术在 krepi/0.1/V01 证明（规格 krepi/0.1/V01/T00）；ASID 代次在 0.2「证明：上下文、用户拷贝与私有 VM」；krepi 的入口缓存维护范围按 krepi/0.1/F04/T07 的 OPEN 登记处理；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V02/T02 | PLANNED / NOT RUN | 并入 krepi/0.1/V03/T01 | 上下文对应：arch/aarch64/context/ 的 GPR/TLS/FP/SIMD 布局与保存恢复汇编契约。ERET 前的上下文校验（`validate`）在 krepi/0.1/V03 证明（规格 krepi/0.1/V03/T00）；布局、保存与恢复的汇编契约在 0.2「证明：上下文、用户拷贝与私有 VM」 |
| system/V02/T03 | PLANNED / NOT RUN | 目标全集 0.2「证明：设备授权与 IRQ 路由」 | device-revocation 目标：设备 lease、IRQ epoch、共享 frame/queue 引用与撤权路径。从 0.3「证明：内存、页表、设备与 DMA」移来，与 krepi/0.1/F04/T06 登记的 Route 与授权 OPEN 一起承接 |
| system/V02/T04 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | 顺序系统安全组合定理：冻结的系统不变量在前置任务已证转移下保持 |
| system/V02/T05 | PLANNED / NOT RUN | 并入 krepi/0.1/V08/T01 | abi-dispatch 目标：src/abi/ 与 system/M15/T08 单一分派表的 SVC 解码与分派。规格在 krepi/0.1/V08/T00 |
| system/V02/T06 | PLANNED / NOT RUN | 并入 krepi/0.1/V01/T01 | fdt-parse 目标：src/fdt/ 对不可信 DTB 的有界解析与拒绝语义收据。规格在 krepi/0.1/V01/T00，Pi 5 的解析上限作为冻结输入；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V02/T07 | PLANNED / NOT RUN | 并入 krepi/0.1/V10/T01 | private-vm 目标：src/vm/ 与 system/M15/T03 的 reserve/commit/decommit/mprotect 与撤权状态机。单线程 VM 的五种操作与两阶段撤权在 krepi/0.1/V10 证明（规格 krepi/0.1/V10/T00）；多线程进程的 VM 在 0.2「证明：上下文、用户拷贝与私有 VM」 |
| system/V02/T08 | PLANNED / NOT RUN | 目标全集 0.2「证明：设备授权与 IRQ 路由」 | el1-device-guards 目标：VirtIO/SDHCI/RP1 访问守卫与单槽 IRQ 路由状态机收据。从 0.3「证明：内存、页表、设备与 DMA」移来 |
| system/V02/T09 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | dma-authority 目标：DMA 锁页、封存、停止读回、排空后回收与无法确认时隔离 |
| system/V02/T10 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | native-thread-context 目标：多线程进程的每线程上下文、TLS、FP/SIMD 与 FFI 边界 |
| system/V02/T11 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | usercopy 目标：src/user/ 的用户地址、长度与权限校验 |
| system/V02/T12 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | 返回状态目标：SVC/异常入口的返回状态验证与异常域 |
| system/V02/T13 | PLANNED / NOT RUN | 并入 krepi/0.1/V08/T01 | loader-validate 目标：loader::validate、段校验与 EL1 对 EL0 装载请求的复验。规格在 krepi/0.1/V08/T00，对装载上限的配置参数化 |
| system/V02/T14 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | 封存目标：mmu/direct.rs 的 2MiB 块拆分/合并与共享帧映射封存 |
| system/V02/T15 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | execution 接合目标：创建 prepare、finish/suspend、quiesce 顺序与 CPU 切换结清 |
| system/V03/T00 | BLOCKED / QUALIFIED | 目标全集 0.2「证明：SMP 原语与并发后端」 | required 目标 smp-ownership：`src/smp/ownership.rs` 10 个入口的精化与有限 trace 不变量。20 条 Owner 辅助定理保留在归档，不迁移 |
| system/V03/T01 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | required 目标 smp-budget：`src/smp/budget.rs` 中 Ledger 7 个入口的精化与守恒不变量 |
| system/V03/T02 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | required 目标 smp-retirement：`src/smp/retirement.rs` 7 个入口的精化与确认义务不变量 |
| system/V03/T03 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | 按冻结原语清单交付 Transaction、Publication、CPU-local/IRQ 与所选后端连接的 required 对应证明 |
| system/V03/T04 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | 跨核调度与预算组合精化：Owner、Ledger、reservations 与等待/转借在同一事务内的组合定理 |
| system/V03/T05 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | 多核联合审核记录：`system/V03/T04`、`system/V03/T07` 的定理与前提对照 `system/M08/T07`、`system/M08/T08` 收据 |
| system/V03/T06 | BLOCKED / QUALIFIED | 目标全集 0.2「证明：SMP 原语与并发后端」 | 低层可行性探测与缺口交接记录，以 2026-10-12 探测收据关闭。D1 的 2026-10-12 探测收据保留在归档；旧树低层探测的缺口清单作为后端比较的输入 |
| system/V03/T07 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | 跨核回收组合精化：Retirement、TLBI 确认与设备/引用排空连接真实持有者与 `execution/retirement` |
| system/V04/T00 | COMPLETE / PASS | 结案，证据保留 | 机器语义与可信计算基契约 |
| system/V04/T01 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 按 `system/V04/T06` 所选方法，为首个声明 profile 内已有源码级 required 定理的函数交付二进制对应证据或 OPEN 登记 |
| system/V04/T02 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 首个声明 profile 的可复现发布证明包（manifest 与归档）及独立环境复验命令 |
| system/V04/T03 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 首个发布 profile 的发布声明文档与义务闭包表，经一次独立复核 |
| system/V04/T04 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T04 | 首个声明 profile 文件、特权可达函数清单（JSON）与拒绝未归属函数的元数据检查。承接声明 profile 部分；由调用图生成的特权可达函数清单与拒绝未归属函数的检查在 0.3「证明：二进制对应与发布声明」 |
| system/V04/T05 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T09 | `docs/kernel-unsafe-inventory.json` 的文件级义务字段与拒绝未登记站点的检查。该清单文件不迁移；krepi 的 `unsafe` 站点由 F 任务写进组件 `contract.md` 并标 OPEN，`open.json` 由此生成，每个条目写承接者与“是否读写已验证状态”（krepi/0.1/V00/T09 D1）；拒绝未登记站点的检查在 0.2「证明：启动、板级汇编与 unsafe 站点」 |
| system/V04/T06 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 二进制对应方法比较提案与三函数试点收据，结论由负责人以 ADR 决定 |
| system/V05/T00 | COMPLETE / PASS | 结案，证据保留 | 同源实际模块对照与选型 |
| system/V05/T01 | COMPLETE / PASS | 结案，证据保留 | Lean+Aeneas 实现精化 required 门 |
| system/V05/T02 | COMPLETE / PASS | 结案，证据保留 | Lean 状态与实际操作组合 |
| system/V06/T00 | COMPLETE / PASS | 结案，证据保留 | 提案与独立契约规范 |
| system/V06/T01 | COMPLETE / PASS | 结案，证据保留 | 功能义务与依赖追踪 |
| system/V06/T02 | COMPLETE / PASS | 结案，证据保留 | 变化失效与功能准入拒绝 |
| system/V06/T03 | COMPLETE / PASS | 结案，证据保留 | 真实等待端到端证明验收 |
| system/V07/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T00 | 封存的工具安装（ID 写入 targets.json），其上含 activation.rs、lifecycle.rs 根的已登记目标在 main 固定 SHA 完成提取与类型检查。承接工具部分；D1 阻断清单的结论进入 krepi/0.1/F01/T06 的可证明 Rust 子集规范；legacy 目标的提取不承接 |
| system/V07/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/V02/T01 | pool-lifecycle 上的 OW-11/OW-13 v2、每核激活两入口与 SYS-ACT-001 兼容定理，main 上 required 门 VERIFIED。SYS-ACT-001 的四类缺陷（DR06）进入 krepi/0.1/V02/T00 D4 的变异表；恢复 legacy main 的 required 门不承接，krepi 的注册表从空开始 |
| system/V07/T02 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T09 | 经独立审阅的准入策略迁移：可重建基线、类别处置表与激活范围 adapter，main 上 feature 门 VERIFIED。覆盖棘轮（krepi/0.1/V00/T09 D1）取代旧树的准入基线迁移：`legacy.json` 按设计为空，未证生产函数登记在 `open.json`；legacy 基线差异（DR37）不承接 |
| system/V07/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T05 | `cargo xtask check` 的 formal-merge 步骤、豁免记录格式与无影响通道规则 |
| system/V07/T04 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T06 | targets.json 的目标时间预算、以输入摘要为键的目标级复用与发布候选全量重跑规则。目标时间预算在 krepi/0.1/V00/T06，每条命令的时限在 krepi/0.1/V00/T00；只写影子结果库、开启复用读取与发布候选全量重跑规则在 0.2「证明门的预算、复用与进展登记」 |
| system/V07/T05 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T05 | 在 `system/M17/T00` 的 runner 上复现 required 与 feature 门的 CI 收据与远端准入。krepi 的门在 GitHub 托管 runner 上按目标分片运行，经 `formal merge` 合并出结论（ADR-0018） |
| system/V08/T00 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | 2 个实做候选 × 3 个原语的可行性矩阵、1 份文献对比与比较提案。并发与 AArch64 系统语义后端选型（krepi/0.1/F01/T06 的“不含”） |
| system/V08/T01 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | 负责人 ADR 选定的后端，及一个真实共享原语的 required 对应证明与缺口清单 |
| system/V09/T00 | PLANNED / NOT RUN | 目标全集 0.2「证明门的预算、复用与进展登记」 | system 中版本化的进展与时间义务登记文件，及拒绝缺前提条目的元数据检查。0.1 中调度公平性与时间界登记为进展义务（krepi/0.1/F03/T04），栈上界登记为 OPEN（krepi/0.1/F04/T09），都由本条目承接 |
| system/V09/T01 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | required 定理：单核调度在声明周期额度下控制线程的有界等待 |
| system/V09/T02 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | required 定理：取消后等待记录与引用在有限步内排空，reap 可执行 |

## 旧待决定事项对照

OD-01–OD-32 登记在 [System 状态归档](../archive/progress/archive/system.md#待负责人决定)。下表给出每项的去向：转为 OD-K 事项（登记在 [0.1 阶段状态](../progress/projects/krepi-0.1.md#待负责人决定)），由 0.1 的决策任务处理，随目标全集条目在其阶段处理，或失效。OD-K04–OD-K07 是重新立项时新登记的事项，没有对应的旧编号；OD-K01、OD-K07 已由 ADR-0018 作出结论；OD-K08、OD-K09、OD-K10 由 2026-11-03 的 0.1 计划变更登记，其中 OD-K08 承接 OD-15 的调用图工具部分。

| 旧编号 | 原待决定事项 | 去向 | 说明 |
| --- | --- | --- | --- |
| OD-01 | system/M20 白名单候选与预算：保留 Python 还是继续改写，剩余 ≤15 PR 用尽后的后续 | 失效 | system/M20/T05–T08 随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具 |
| OD-02 | system/V07/T00 D2 提取阻断的修复路线：按 TS-14 修工具，或做最小私有源码改写 | krepi/0.1/F01/T06 | 该任务 D3 的 ADR 决定证明目标内遇到工具不支持的写法时按规范改写源码还是按 TS-14 修工具，并消除与“修工具、不为工具改生产 Rust”的冲突；阻断清单的来源是 system/V07/T00 D1 |
| OD-03 | 形式化目标时间预算：system/V07/T01 是否放宽 10,800 秒上限，system/V07/T04 各目标预算，第二宿主平台资格是否立项 | krepi/0.1/V00/T06；目标全集 0.2「证明门的预算、复用与进展登记」 | 目标时间预算的默认值（每个目标 1,800 s，W=1，登记时变异 ≤30）由 krepi/0.1/V00/T06 交付，每条命令的时限由 krepi/0.1/V00/T00 交付；只写影子结果库、开启复用读取与第二宿主平台资格在 0.2 条目；system/V07/T01 中恢复 legacy main 门的部分不承接 |
| OD-04 | system/V07/T02 D1：1,254 处基线差异与 14 个过期审阅输入按类别处置是否满足“逐项绑定” | 失效 | 旧树的基线差异不迁移；DR37 由 krepi/0.1/V00/T09 关闭：注册表从空开始，`legacy.json` 按设计为空，未证生产函数登记在 `open.json` |
| OD-05 | CI 与实机授权：system/M17/T00 runner 的主机、授权、启动时间与分支保护；继电器与网络启动环境；casxi-cas、casxi-build 的 CI 是否立项 | OD-K01（已由 ADR-0018 作出结论） | ADR-0018：CI 只用 GitHub 托管 runner，范围为 krepi、kosmo、kalyx 三个仓库，不用自托管 runner；Pi 5 HIL 由负责人 Mac 上的本地脚本经私有库 `casxi-lab/krepi-hil` 运行；继电器与网络启动环境不可用时，krepi/0.1/F00/T04 的相应判据按 TS-11 记 NOT RUN；casxi-cas、casxi-build 是否立 CI 这一问没有转入 OD-K01 |
| OD-06 | system/M17/T03：是否引入 Nix、Docker 等新构建系统或改变固定工具链版本；D5 与 system/V04/T00 记录不一致时以哪方为准 | OD-K02 | D5 的版本核对随 system/M17/T03 的余下部分进 0.3「证明：二进制对应与发布声明」 |
| OD-07 | ADR-0013 决策 6 暂停的解除点 | 失效 | 暂停随重新立项取消（ADR-0017 决策 7） |
| OD-08 | system/M10/T05 是否属于 ADR-0013 决策 6 的暂停范围 | 失效 | 暂停已取消；基线选型与冻结清单由 krepi/0.1/F01/T02 交付 |
| OD-09 | 四核温控：system/M08/T04、system/M16/T02 与 system/M15/T13 之间的依赖环 | 目标全集 0.2「SMP 内核与合并镜像」 | 环来自 SMP 与设备 profile 的编译期互斥，单镜像原则（护栏 5）不允许产品 profile 编译期互斥；Pi 5 四核所需的最小温控切片在该条目（krepi/0.1/F01/T05、krepi/0.1/F02/T02 的“不含”） |
| OD-10 | system/M16/T02 D2：温控采样周期与过热阈值动作表 | 目标全集 0.2「SMP 内核与合并镜像」 | 该条目的待决定项；其余热策略与降级动作在 0.3「电源、热与生命周期设备」 |
| OD-11 | system/M08/T03 D5：生产回收路径是否接入 smp::Retirement | 目标全集 0.2「SMP 内核与合并镜像」 | 该条目写明生产回收路径接入跨核退休；legacy `src/smp` 按 ADR-0017 决策 13 重新设计，“跨核回收只在确认后进行”写进 krepi/0.1/F01/T06 D1 的 SMP 设计规则 |
| OD-12 | 排期与评估：system/M17/T04、T05、T08、T09、T11 与 system/M18/T00 的启动条件，system/M17/T07 是否评估 | 失效 | 排期改由阶段计划与推进队列决定：system/M17/T07 并入 krepi/0.1/F00/T01，system/M17/T08 并入 krepi/0.1/F04/T04 与 krepi/0.1/F04/T09；system/M17/T04、system/M17/T09、system/M17/T11 进 0.3「质量与性能」，system/M17/T05 进 0.3「多核收益与满载交互」，system/M18/T00 进 0.3「存储栈」 |
| OD-13 | Pi 5 设备路线：system/M16/T09 首个中断配置（INTA 或 MSI-X），system/M16/T04 开发显示路线 | 目标全集 0.2「设备权限、输入与显示」 | 该条目的待决定项；开发显示路径也是 krepi/0.1/F01/T04 D1 GUI 提案的一项 |
| OD-14 | system/V08/T01 D1 并发与 AArch64 系统语义后端 ADR | 目标全集 0.2「证明：SMP 原语与并发后端」 | 该条目的待决定项；krepi/0.1/F01/T06 的“不含”把后端选型列为目标全集 0.2 的形式化条目 |
| OD-15 | 调用图工具：system/V04/T04 D2 的新外部工具，system/M15/T05、T06 对 system/V04/T04 的依赖，注解站点超过 50 个时的处置 | OD-K08 | 依赖问题随旧任务行冻结；EL1 调用图与栈上界工具的选型与固定方式登记为 OD-K08，涉及 krepi/0.1/F04/T09：决定之前该任务先做 D4、D5，在 D1 停止；注解站点超过 50 个时停止并交负责人决定 |
| OD-16 | system/V04/T06 D5 二进制对应方法 ADR；system/V04/T03 首个发布声明是否覆盖 SMP 与设备合并镜像 | 目标全集 0.3「证明：二进制对应与发布声明」 | 两项都是该条目的待决定项；0.3 的阶段门要求首个发布声明写明 SMP 与设备合并镜像是否在范围内 |
| OD-17 | system/M14/T08 D1：首个样例的 Python 引擎与版本、Lean 版本，MicroPython 是否保留 | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 随 system/M14/T08 |
| OD-18 | 生态选型：Pygments 产品范围、truststore 的隔离信任 backend、packaging 选型行、Lean 库集与 system/M14/T04 的形式化系统 | 目标全集 0.4「完整 CPython 生态」 | system/M14/T00 取消；Lean 库集与 PF 门的形式化系统随 0.4「Lean 与形式化工作台」 |
| OD-19 | Linux 兼容基线：system/M10/T05 选型 ADR 与清单批准；system/M10/T04 本机工具链 | krepi/0.1/F01/T02 | 基线选型由该任务 D3 的 ADR 记录，清单由 D5 经负责人批准；本机工具链选型在 0.4「终端、shell 与本机工具链」（该任务的“不含”） |
| OD-20 | system/M12/T06 网络协议栈与 TLS/密码库选型；system/M12/T05 是否需要认证校时 | 目标全集 0.4「网络与 TLS」 | 随 system/M12/T05、system/M12/T06 |
| OD-21 | 桌面：system/M13/T03 框架、显示协议与渲染后端及延后项归属，system/M13/T01 两个应用，system/M13/T02 Linux 程序集 | 目标全集 0.5「桌面框架」 | 开发显示、输入栈与渲染路径的架构决定在 krepi/0.1/F01/T04 |
| OD-22 | 真实 UI 与设备：casxi-ui 建仓与固定提交、时延阈值；产品屏与键盘选型；USB hub 与其他设备类是否立任务 | OD-K03 | 产品屏与键盘的器件选型时间并入 OD-K03；UI 仓库以 kosmo 建立（ADR-0017 决策 3）；时延阈值随 0.2「R04 交互闭环」，USB 范围随 0.2「设备权限、输入与显示」 |
| OD-23 | system/M16/T05 熵输出方式与健康测试参数；system/M16/T08 热与功耗策略 | 目标全集 0.2「线程化运行时、熵与挂钟」 | 熵输出方式是该条目的待决定项；热与功耗策略随 system/M16/T08 进 0.3「电源、热与生命周期设备」 |
| OD-24 | 持久化与装载：system/M18/T00 文件系统后端、盘上格式与 Pi 5 授权存储区，system/M15/T07 大映像上限，system/M18/T01 威胁模型与密钥契约批准 | krepi/0.1/F01/T03 | 存储架构与文件系统后端由该任务的提案与 ADR 决定；威胁模型在 krepi/0.1/F01/T00；大映像上限随 system/M15/T07 进 0.3「存储栈」；0.1 的启动包交付方式与 Pi 5 布局由 krepi/0.1/F01/T03 决定，启动包与大映像的容量由 krepi/0.1/F04/T07 实测并配置化 |
| OD-25 | 通过线与性能阈值：上游测试通过线，1/2/4 核收益与满载时延阈值，热点优化与热、电、能耗阈值 | 目标全集 0.3「多核收益与满载交互」「质量与性能」「整机验收」；0.4「完整 C++、Go 与上游门」「完整 CPython 生态」 | 各阈值随所属任务：system/M08/T06、system/M08/T09 在 0.3「多核收益与满载交互」，system/M14/T14 在 0.3「质量与性能」，system/M14/T15 在 0.3「整机验收」，system/M07/T03、system/M07/T14 在 0.4「完整 C++、Go 与上游门」，system/M14/T03 在 0.4「完整 CPython 生态」 |
| OD-26 | 质量门参数：覆盖率下限余量、PERF-01 采样与阈值规则、模糊测试时间预算、压力时长 | 目标全集 0.3「质量与性能」「多核收益与满载交互」 | system/M17/T04、system/M17/T09、system/M17/T10 在 0.3「质量与性能」；system/M17/T05 在 0.3「多核收益与满载交互」 |
| OD-27 | 名单与归属：第三方移植项目、生态样例包、Lake 工程、其他库嵌套并行额度 | 目标全集 0.2「并行作业，Python 与 Lean 首样例」；0.4「完整 C++、Go 与上游门」「完整 CPython 生态」「Lean 与形式化工作台」 | system/M08/T05 在 0.2；system/M07/T15、system/M14/T12、system/M14/T05 分别在 0.4 的对应条目 |
| OD-28 | 外部规格与器件：R04/R05 器件选型，system/M14/T07 是否列入 system/M16/T06，system/M19/T00 主机 OS，IF-16、IF-15、CAP-20 规格 ADR | OD-K03 | 器件选型时间并入 OD-K03；主机 OS 随 system/M19/T00 进 0.2「R04 交互闭环」；IF-16、IF-15、CAP-20 随 system/M19/T01–T03 进 0.5 的对应条目；system/M14/T07 在 0.5「1.0 联合验收与整机流程」 |
| OD-29 | 远期证明范围：system/V02/T10 的 FFI ABI 集合，system/M08/T08 NOT OBSERVED 能否作 system/V03/T05 的证据，多核进展与公平性证明 | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」；0.3「证明：SMP 组合与进展」 | FFI 边界 ABI 集合是 0.2 条目的待决定项；system/V03/T05 在 0.3「证明：SMP 组合与进展」；进展义务登记随 system/V09/T00 在 0.2「证明门的预算、复用与进展登记」；system/M08/T08 在 0.2「SMP 内核与合并镜像」 |
| OD-30 | 里程碑调整：是否把 system/V00/T27–T30 等任务移入新里程碑，拆分 system/M16，重组 system/V02 | 失效 | 旧计划冻结，krepi 按阶段编号；这些任务的去向见任务对照 |
| OD-31 | system/M15/T00 是否保留现有 M05/M06 诊断套件经常驻路径的回归 | 失效 | 串口触发的诊断控制器与 Cargo feature profile 不搬运（ADR-0017 决策 13）；krepi/0.1/F04/T01 D2 在移植记录中列出不搬运的诊断控制器 |
| OD-32 | system/M08/T06 或 system/M08/T09 以 FAILED 关闭时的后续 | 目标全集 0.3「多核收益与满载交互」 | 随 system/M08/T06、system/M08/T09 |

## 0.1 计划变更（2026-11-03）

2026-11-03（America/Los_Angeles）：按 [ADR-0018](../docs/decisions/0018-krepi-0.1-plan-change.md)（过程见 [计划变更记录](../progress/history/krepi/2026-11-03-plan-change.md)），[0.1 阶段计划](krepi-0.1.md) 改为规格先行，扩大证明覆盖，三个实现仓库公开，CI 改到 GitHub 托管 runner。本节按 TS-06 登记 krepi 编号的作废、新增与改动，以及旧编号去向的改接。变更时只有 krepi/0.1/F00/T00 为 COMPLETE（按 TS-05 不重开），其余任务都是 PLANNED / NOT RUN，没有开工记录，所以没有冻结的分母受影响；新编号从 PLANNED / NOT RUN 开始。变更后 0.1 有 19 个里程碑、82 个任务行（未完成 81 个），另有 3 个作废编号。

### 作废编号

作废编号不再分配，只出现在本表与 0.1 阶段计划的“取消的任务”一节：不作依赖，不进推进队列，也没有状态行。原来并入这些编号的旧任务行已在 [任务对照](#任务对照) 中改接，见“继任”列。

| 取消的 ID | 取消日期 | 原范围 | 继任 |
| --- | --- | --- | --- |
| krepi/0.1/V00/T01 | 2026-11-03 | 对象核心证明目标 | krepi/0.1/V02/T00（规格与可证明设计）；krepi/0.1/V02/T01（精化，含 DR06 的变异）。原并入的 system/V00/T05、system/V07/T01 改并入 krepi/0.1/V02/T01；system/V00/T27 改并入 krepi/0.1/V02/T01，创建在 krepi/0.1/V09/T01 |
| krepi/0.1/V00/T02 | 2026-11-03 | capability、IPC 与等待的证明目标 | krepi/0.1/V05/T00、krepi/0.1/V05/T01、krepi/0.1/V06/T00、krepi/0.1/V06/T01、krepi/0.1/V07/T00、krepi/0.1/V07/T01；组合定理在 krepi/0.1/V06/T02（另依赖 krepi/0.1/V04/T01 的账本与 krepi/0.1/V05/T01）。原并入的 system/V01/T00、system/V01/T01 改并入 krepi/0.1/V05/T01；system/V00/T04、system/V01/T02 改并入 krepi/0.1/V07/T01；system/V01/T03 改并入 krepi/0.1/V06/T01 |
| krepi/0.1/V00/T03 | 2026-11-03 | SVC 分派与装载校验的证明目标 | krepi/0.1/V08/T00、krepi/0.1/V08/T01。原并入的 system/V02/T05、system/V02/T13 改并入 krepi/0.1/V08/T01 |

没有取消其他任务。krepi/0.1/F01/T02、krepi/0.1/F04/T04、krepi/0.1/F05/T01 保留原编号，只缩小范围，拆出的部分另编号，见下节。

### 新增编号

新增 11 个里程碑与 48 个任务行。“来源”列写“拆出”的行承接原任务移出的范围；V 主线组件里程碑与作废编号的继任关系见上节。

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V01 | 新增 | FDT 有界解析与页表逻辑的规格（可执行状态机、不变量、性质层）与精化 |
| krepi/0.1/V02 | 新增（继任作废编号，见上表） | 对象表的规格与精化；差分随机测试试点；工作量校准与计划复核 |
| krepi/0.1/V03 | 新增 | 上下文校验的规格与精化 |
| krepi/0.1/V04 | 新增 | 调度预算账本的规格与精化 |
| krepi/0.1/V05 | 新增（继任作废编号，见上表） | capability 的规格与精化 |
| krepi/0.1/V06 | 新增（继任作废编号，见上表） | IPC 的规格与精化，以及预算转借与单一赢家的组合 |
| krepi/0.1/V07 | 新增（继任作废编号，见上表） | 等待与通知的规格与精化 |
| krepi/0.1/V08 | 新增（继任作废编号，见上表） | SVC 分派与装载复验的规格与精化 |
| krepi/0.1/V09 | 新增 | 创建语义的规格与精化 |
| krepi/0.1/V10 | 新增 | 单线程 VM 的规格与精化 |
| krepi/0.1/V11 | 新增 | 进程生命周期状态机的规格与精化 |
| krepi/0.1/F00/T06 | 新增 | CI 运行策略：check 分线、workflow 触发、时限、带摘要的镜像制品、保留期、缓存与月度用量汇总 |
| krepi/0.1/F00/T07 | 新增 | 许可证与公开发布：krepi、kosmo、kalyx 的 MIT `LICENSE`（版权人 “The casξ Authors”）、`AUTHORS` 文件或 README 的 Authors 一节、公开前的暴露复核、转为 public 与 Actions 设置 |
| krepi/0.1/F01/T07 | 从 krepi/0.1/F01/T02 拆出（原 D4、D5） | POSIX/GNU/Linux 基线机器可读冻结清单及负责人批准 |
| krepi/0.1/F02/T04 | 新增 | `docs/domains/boot-platform` 下 fdt 与 `docs/domains/memory` 下 page-tables 两个组件的 `requirements.md` 与 `contract.md` |
| krepi/0.1/F03/T05 | 新增 | 每进程地址空间与 EL0 入口（单核）：ASID、低 EL 异常分派、首个 EL0 进程、EL0 测试 harness 与 EL0 单调时钟 |
| krepi/0.1/F03/T06 | 新增 | 上下文切换与 EL0 FP/SIMD（单核）：上下文布局与切换、默认 FPCR、ERET 前校验 |
| krepi/0.1/F03/T07 | 从 krepi/0.1/F03/T00、krepi/0.1/F03/T01 拆出（原 D1） | `docs/domains/objects-capabilities` 的 README，对象表与 capability 两个组件的 `requirements.md` 与 `contract.md` |
| krepi/0.1/F03/T08 | 从 krepi/0.1/F03/T02、krepi/0.1/F03/T03、krepi/0.1/F03/T04 拆出（原 D1） | ipc、waits、budget-ledger、scheduler 四个组件的 `requirements.md` 与 `contract.md` |
| krepi/0.1/F03/T09 | 新增 | memory 域下 address-space 与 boot-platform 域下 context 两个组件的 `requirements.md` 与 `contract.md` |
| krepi/0.1/F03/T10 | 新增（预留行） | 证明发现的实现缺陷修复：每个缺陷 1 个 PR，含最小反例、修复与回归，上限 4 个缺陷 |
| krepi/0.1/F03/T11 | 新增（预留行） | 验证驱动的重设计：每个条目的重设计提案、负责人决定、需要时的规格新版本与实现改动，上限 2 个条目 |
| krepi/0.1/F04/T05 | 新增 | 进程生命周期：退出、强杀、故障终止、死亡通知、回收与查询 |
| krepi/0.1/F04/T06 | 新增 | 最小 EL0 设备授权：在 QEMU 上交付并验收 PL011 与 VirtIO-blk 的授权，Pi 5 UART10 只交付目录项与主机测试；组件契约在本行内 |
| krepi/0.1/F04/T07 | 新增 | 启动包与大映像装载（DR02、DR05 的 0.1 切片）：实测容量、上限配置化、入口缓存维护与 Pi 5 布局 |
| krepi/0.1/F04/T08 | 从 krepi/0.1/F04/T00 拆出（原 D5 的契约部分）并扩展 | 分派与装载复验、创建、VM、进程生命周期四个组件的 `requirements.md` 与 `contract.md` |
| krepi/0.1/F04/T09 | 从 krepi/0.1/F04/T04 拆出（栈界） | EL1 栈上界与每 CPU 应急栈：调用图工具、栈上界报告与应急栈 |
| krepi/0.1/F04/T10 | 新增 | 启动时不变量检查与验证边界测试：检查构建中的启动不变量检查、SVC ABI 模糊语料与运行器、寄存器清理与 EL0 指针注入用例 |
| krepi/0.1/F05/T02 | 从 krepi/0.1/F05/T01 拆出（Pi 5 常驻 root 与内核机制） | 常驻 root 与内核机制的 Pi 5 HIL，含 UART10 的 EL0 驱动 |
| krepi/0.1/V00/T06 | 新增 | 门的效率、时限、键、只写影子结果库与比较工具；结果库经 Actions 缓存持久化 |
| krepi/0.1/V00/T07 | 新增 | overlay 验收、镜像许可声明检查、分片门、收据合并（`formal merge`）与托管 runner 上的可行性测量 |
| krepi/0.1/V00/T08 | 新增（预留行） | 常设重验：接收触发检查第 3 行移交的重验，上限 8 个条目 |
| krepi/0.1/V00/T09 | 从 krepi/0.1/V00/T00 拆出（原 D4 的 inventory 与覆盖棘轮）并扩展 | `open.json` 生成器与覆盖棘轮、`formal vectors`、变异存活分类记录、krepi/0.1/F01/T06 规则的机械检查、工具链金丝雀与升级手册、PR 模板字段 |
| krepi/0.1/V00/T10 | 新增 | 可信基清单（`verification/tcb.json`，12 类）、可信模型的 QEMU 与 Pi 5 差分测试、MMU/TLB/cache 假设的负例测试与边界义务汇总 |
| krepi/0.1/V01/T00 | 新增 | FDT 与页表逻辑：规格、不变量与可证明设计 |
| krepi/0.1/V01/T01 | 新增 | FDT 与页表逻辑：提取与精化 |
| krepi/0.1/V02/T00 | 新增（继任作废编号，见上表） | 对象表：规格、不变量与可证明设计 |
| krepi/0.1/V02/T01 | 新增（继任作废编号，见上表） | 对象表：提取与精化 |
| krepi/0.1/V02/T02 | 新增 | 对象表：差分随机测试试点 |
| krepi/0.1/V02/T03 | 新增 | 工作量校准与计划复核（只改 casxi-build） |
| krepi/0.1/V03/T00 | 新增 | 上下文校验：规格、不变量与可证明设计 |
| krepi/0.1/V03/T01 | 新增 | 上下文校验：提取与精化 |
| krepi/0.1/V04/T00 | 新增 | 调度预算账本：规格、不变量与可证明设计 |
| krepi/0.1/V04/T01 | 新增 | 调度预算账本：提取与精化 |
| krepi/0.1/V05/T00 | 新增（继任作废编号，见上表） | capability：规格、不变量与可证明设计 |
| krepi/0.1/V05/T01 | 新增（继任作废编号，见上表） | capability：提取与精化 |
| krepi/0.1/V06/T00 | 新增（继任作废编号，见上表） | IPC：规格、不变量与可证明设计 |
| krepi/0.1/V06/T01 | 新增（继任作废编号，见上表） | IPC：提取与精化 |
| krepi/0.1/V06/T02 | 新增（继任作废编号，见上表） | 预算转借与单一赢家的组合 |
| krepi/0.1/V07/T00 | 新增（继任作废编号，见上表） | 等待与通知：规格、不变量与可证明设计 |
| krepi/0.1/V07/T01 | 新增（继任作废编号，见上表） | 等待与通知：提取与精化 |
| krepi/0.1/V08/T00 | 新增（继任作废编号，见上表） | SVC 分派与装载复验：规格、不变量与可证明设计 |
| krepi/0.1/V08/T01 | 新增（继任作废编号，见上表） | SVC 分派与装载复验：提取与精化 |
| krepi/0.1/V09/T00 | 新增 | 创建语义：规格、不变量与可证明设计 |
| krepi/0.1/V09/T01 | 新增 | 创建语义：提取与精化 |
| krepi/0.1/V10/T00 | 新增 | 单线程 VM：规格、不变量与可证明设计 |
| krepi/0.1/V10/T01 | 新增 | 单线程 VM：提取与精化 |
| krepi/0.1/V11/T00 | 新增 | 进程生命周期：规格、不变量与可证明设计 |
| krepi/0.1/V11/T01 | 新增 | 进程生命周期：提取与精化 |

### 改动的任务行

下列 31 个任务行的交付物、判据、验收依赖、“不含”或预算有改动，逐项以 0.1 阶段计划的任务行为准；条目中的“原”指变更前的计划原文，Dn 指变更后的编号。krepi/0.1/F00/T00（COMPLETE）、krepi/0.1/F01/T04、krepi/0.1/F01/T05 不变。里程碑 krepi/0.1/F00–F06 与 krepi/0.1/V00 的成果、关闭条件与关闭的需求按新的任务集改写；krepi/0.1/V00 的名称由“证明工程与首批目标”改为“证明工程、CI 门与声明”。

- krepi/0.1/F00/T01：D1 改为按宿主分两栏的工具链清单（CI 宿主 linux-aarch64 与本地 darwin-arm64，rustc 为同一精确版本，check 按当前宿主核对）；D4 增加工作区清单检查（每个 crate 写 `license = "MIT"`，`[profile.release]` 设 `overflow-checks = true`，各 1 个负例），子命令核对不计标为计划中的提及（过时的标记 1 个负例）；“不含”改指托管 runner 上的 CI（krepi/0.1/F00/T02）、QEMU 运行器（krepi/0.1/F00/T03）与形式化工具的固定版本（krepi/0.1/V00/T00），新构建系统改指发现登记（按 OD-K02 处理）。依赖与预算不变。
- krepi/0.1/F00/T02：重写，自托管 runner 改为 GitHub 托管标准 runner（krepi 用 `ubuntu-24.04-arm`）。D1 在 PR 与 main 上对精确候选 SHA 运行检查，按 krepi/0.1/F00/T01 的 linux-aarch64 清单安装并核对工具，上传含 SHA 与干净树标记的结果制品，并在 kosmo、kalyx 各建一个检查入口；D2 新增 workflow 安全检查（出现 `pull_request_target` 即失败，每个作业显式写 `permissions` 且默认只读，`pull_request` 触发的作业不引用 secrets，各 1 个负例）；D3 为 main 保护；D4 为每个仓库 1 个被远端拒绝合并的 PR；D5 回读 krepi/0.1/F00/T07 D4 的 Actions 设置，并把 runner 镜像名与版本写入制品。依赖加 krepi/0.1/F00/T07；“不含”加 CI 运行策略（krepi/0.1/F00/T06）与公开及 Actions 设置（krepi/0.1/F00/T07）。预算不变。
- krepi/0.1/F00/T03：只改依赖，加 krepi/0.1/F00/T02。
- krepi/0.1/F00/T04：重写。公开的 krepi 只放 HIL 的 `cargo xtask` 命令、回归清单与只记版本的登记表；实验台配置、拉取脚本、夜间定时配置、实验台自检镜像与收据库放在私有库 `casxi-lab/krepi-hil`，经负责人授权在开工时建立（TS-11）。D1 的登记表首行按当前实验台填写（EEPROM `2026-09-25` / `1accd66`，BL31 `v2.6-241-g36761b276`），并以一次实机启动日志核对；D2 改为拉取与运行：按提交取 krepi，按 SHA-256 取 CI 制品镜像，收据提交到 krepi-hil，自检镜像连续 3 次冷启动 PASS；D4 另改写 krepi `docs/conventions/testing.md:48` 中“继电器状态回读”的说法（DR17）；D5 的夜间运行改为负责人 Mac 上的本地定时任务，至少 1 次夜间收据进入 krepi-hil，变红时登记发现。依赖加 krepi/0.1/F00/T06；“不含”改为 EEPROM 与固件写入（0.3「安全生命周期」）、各任务的 Pi 5 负载、多板（0.3「质量与性能」）与实机排查（发现登记）。预算不变。
- krepi/0.1/F00/T05：D1 改写证据来源，只有托管 runner 上的 CI 运行（运行 ID、提交、制品摘要）与 krepi-hil 中的 HIL 收据（@ 提交，加登记表行）两种，Mac 本地运行只用于迭代与诊断；另改写 krepi `docs/conventions/testing.md:26–27` 中“证明门并入 check”的旧说法：check 的形式化步骤运行快速作业，required 完整门由单独的 CI 形式化作业运行。其余判据、依赖与预算不变。
- krepi/0.1/F01/T00：D1 的信息流边界另写两项：内部选择（槽位、唤醒顺序、同时到期的结果）的确定性规则，与可观察输出的定义；规格允许非确定的地方逐项登记，供各组件契约引用。其余判据、依赖与预算不变。
- krepi/0.1/F01/T01：标题改为“对象、ABI、VM 与内核执行模型 ADR”。D1 的比较加入内核执行模型，候选为 (a) 事件驱动、每 CPU 单内核栈，阻塞调用以重新执行或续作表示，与 (b) 每线程带 guard 的内核栈，写明各自的证明前后置条件成本、抢占点与长操作续作；对象身份模型与执行模型在本 ADR 一次定稿；D4 的 ADR 选定执行模型，在 krepi/0.1/F03 的实现行开工前生效；D5 改为列出 krepi/0.1/F03/T07、krepi/0.1/F03/T08、krepi/0.1/F03/T09、krepi/0.1/F04/T08 开工记录要引用的条目与状态分类规则，并在同一提交改写 `docs/architecture/microkernel.md` 的内核栈说明。“不含”改指组件需求与契约（krepi/0.1/F03/T07、krepi/0.1/F03/T08、krepi/0.1/F03/T09、krepi/0.1/F04/T08）、进程模型（krepi/0.1/F01/T02）与 SMP 及可证明设计规则（krepi/0.1/F01/T06）。依赖与预算不变。
- krepi/0.1/F01/T02：拆分。原 D4、D5（基线机器可读冻结清单与负责人批准）移到 krepi/0.1/F01/T07；本行保留原 D1–D3，加 D4“V：无”。“不含”加基线冻结清单（krepi/0.1/F01/T07）与进程生命周期契约（krepi/0.1/F04/T08）。预算由 M ≤4 PR 改为 M ≤2 PR（casxi-build）。
- krepi/0.1/F01/T03：D1 的比较加入启动包的交付方式（嵌入内核，或由固件或 QEMU loader 另行装载）与 Pi 5 的 DTB 放置；D2 写明 0.1 最小切片采用的设备授权方式（映射页，或逐寄存器中介）；D4 的可信基清单含 VirtIO 的 EL1 固定 DMA 区（DR22）。“不含”加 0.1 设备授权切片（krepi/0.1/F04/T06）、启动包装载实现（krepi/0.1/F04/T07）、可信基清单与声明（krepi/0.1/V00/T10、krepi/0.1/V00/T04）与完整设备授权（0.2「设备权限、输入与显示」）。依赖与预算不变。
- krepi/0.1/F01/T06：标题改为“SMP 规则、可证明 Rust 子集与可证明设计规则”。D1 另含 `contract.md` 状态字段表的写法与页表、共享发布代码的 wDRF 式规则，并修订 krepi `docs/conventions/documentation.md` 中 `contract.md` 与 `proof.md` 的各节；D2 新增可证明设计规则（检查与执行两阶段、运行期不分配与配额、平坦关系与良构引理、有界工作与续作、可抽象性、编译期守卫、不改变代码形状的 `cfg`、证明目标模块无内部可变性、`unsafe` 站点的已验证状态字段），每条附违反示例与替代写法；D3 的 ADR 另规定 V 任务在冻结范围内做不改变行为的改写，以及缺陷与重设计通道；D4 的约束范围改为 `provable-subset.md` 的模块清单（与“功能与证明的对应”中有规格任务的 13 项一一对应），自该模块的第一个 F PR 起生效，改写 porting.md:113–115，并列出交给 krepi/0.1/V00/T09 D4 的机械检查项。“不含”加规则的机械检查（krepi/0.1/V00/T09）。预算由 S（1 PR）改为 M ≤2 PR（护栏 4 例外）。
- krepi/0.1/F02/T00：交付物加 `boot-platform/boot` 组件的需求与契约；D5 的启动套件经 krepi/0.1/F00/T03 的运行器在 krepi/0.1/F00/T02 的 CI 中运行（默认镜像的上传在 krepi/0.1/F02/T01）；D6 改为建立该组件（域页面不存在时一并建立）并按 OPEN 登记规则处理：异常入口与返回的保存、恢复与清理规则冻结为清单，逐条登记为 OPEN 并各配 1 个 QEMU 测试，承接 0.2「证明：上下文、用户拷贝与私有 VM」；启动与异常向量汇编、`unsafe` 承接 0.2「证明：启动、板级汇编与 unsafe 站点」；cache/TLB 原语承接 0.2「证明：cache/TLB 原语与缓存维护范围」。依赖加 krepi/0.1/F00/T02。预算不变。
- krepi/0.1/F02/T01：D5 把 krepi/0.1/F02/T00 与本任务的 QEMU 套件加入 krepi/0.1/F00/T06 的套件清单文件，并按其 D4 的机制上传 QEMU 默认镜像与 SHA-256；D6 改为可提取性判据与 OPEN 登记，证明归 krepi/0.1/V01/T01（取代原文“0.1 没有证明目标”）。依赖加 krepi/0.1/F02/T04、krepi/0.1/V01/T00、krepi/0.1/V00/T00、krepi/0.1/F01/T06、krepi/0.1/V00/T09、krepi/0.1/F00/T06；“不含”加每进程地址空间与 ASID（krepi/0.1/F03/T05）与规格、精化（krepi/0.1/V01/T00、krepi/0.1/V01/T01）。预算不变。
- krepi/0.1/F02/T02：D1 改为 DTB 地址取固件传入的寄存器值，不写死 0x200000（DR08 的文字随之更正）；D2 的固件一致性依赖写进 krepi `docs/formal-verification.md` 的可信边界表（DR11）；D3 的故意故障在 CI 测试构建镜像上触发；D5 的 10 次冷启动用同一份按 SHA-256 取用的 CI 制品镜像，回归清单条目写明取用的构建；D6 另把板级汇编与 `unsafe` 登记在 `boot-platform/boot` 组件的 OPEN 表，承接 0.2「证明：启动、板级汇编与 unsafe 站点」；“不含”中的 EEPROM 与固件写入改指 0.3「安全生命周期」。依赖与预算不变。
- krepi/0.1/F02/T03：交付物加 `boot-platform/pcie-rp1` 组件的需求与契约；D6 把 MMIO 站点与 INTA 解复用登记在该组件的 OPEN 表，承接 0.2「证明：设备授权与 IRQ 路由」；“不含”加 IRQ 路由证明（同一条目）。依赖与预算不变。
- krepi/0.1/F03/T00：原 D1（需求与契约）移到 krepi/0.1/F03/T07；原 D2–D5 改为 D1–D4；D5 为原 D6 的测试向量部分（去掉其 V 子句；`src/objects/tests.rs` 只计与生命周期无关的 13 项，另 7 项归生命周期组件），并逐类写明 DR06 的四类缺陷是否适用；D6 为可提取性判据与 OPEN 登记，证明归 krepi/0.1/V02/T01。依赖加 krepi/0.1/F02/T01、krepi/0.1/F01/T06、krepi/0.1/V00/T00、krepi/0.1/F03/T07、krepi/0.1/V02/T00、krepi/0.1/V00/T09；“不含”加 EL0 地址空间（krepi/0.1/F03/T05）与精化（krepi/0.1/V02/T01）。预算不变（L；≤8 PR）。
- krepi/0.1/F03/T01：原 D1 移到 krepi/0.1/F03/T07；D2 的级联撤权按 krepi/0.1/F01/T06 的有界工作规则分步续作（派生链深度 ≥8，被抢占后续作完成，1 例）；D4 去掉原 D5 中的 V 子句；D5 为可提取性判据；D6 为 OPEN 登记，证明归 krepi/0.1/V05/T01。依赖加 krepi/0.1/F03/T07、krepi/0.1/V05/T00、krepi/0.1/V00/T00、krepi/0.1/V00/T09、krepi/0.1/F01/T06；“不含”加精化（krepi/0.1/V05/T01）与跨核撤权（0.2「SMP 内核与合并镜像」）。预算不变。
- krepi/0.1/F03/T02：原 D1 移到 krepi/0.1/F03/T08；调用超时后的预算归还移到 krepi/0.1/F03/T03；D4 新增内核分配的发送方 badge，不可伪造（1 个负例）；D6 为可提取性判据与 OPEN 登记，证明归 krepi/0.1/V06/T01、krepi/0.1/V06/T02。依赖加 krepi/0.1/F03/T04、krepi/0.1/F03/T08、krepi/0.1/V06/T00、krepi/0.1/V00/T00、krepi/0.1/F01/T06、krepi/0.1/V00/T09；“不含”加共享缓冲（0.2「内存对象 v2」）。预算不变。
- krepi/0.1/F03/T03：原 D1 移到 krepi/0.1/F03/T08；D3 接收从 krepi/0.1/F03/T02 移来的调用超时归还用例；D4 用注入的时间源（DR45）；D6 为可提取性判据与 OPEN 登记，证明归 krepi/0.1/V07/T01。依赖加 krepi/0.1/F03/T08、krepi/0.1/V07/T00、krepi/0.1/V00/T00、krepi/0.1/F01/T06、krepi/0.1/V00/T09；“不含”加进程死亡通知（krepi/0.1/F04/T05）。预算不变。
- krepi/0.1/F03/T04：原 D1 移到 krepi/0.1/F03/T08；D2 的用例改在 EL0 进程上于 QEMU 运行；D4 为原 D5 的测试向量部分；D5 为可提取性判据（budget-ledger 组件的扣减、补充、借出与归还入口）；D6 为 OPEN 登记：scheduler 组件的运行队列选择与抢占入口承接 0.2「证明：对象生命周期、等待与顺序组合」，调度的公平性与时间界登记为进展义务，承接 0.2「证明门的预算、复用与进展登记」，per-CPU 取址与 IRQ 屏蔽的适配层承接 0.2「证明：SMP 原语与并发后端」，账本的证明归 krepi/0.1/V04/T01。依赖加 krepi/0.1/F03/T06、krepi/0.1/F03/T08、krepi/0.1/V04/T00、krepi/0.1/V00/T00、krepi/0.1/F01/T06、krepi/0.1/V00/T09；“不含”的时间界证明改指 0.3「证明：SMP 组合与进展」，Pi 5 运行改指 krepi/0.1/F05/T02。预算不变。
- krepi/0.1/F04/T00：原 D5 的契约部分移到 krepi/0.1/F04/T08；D3 的用例从 krepi/0.1/F03/T05 的 EL0 harness 发出；D4 的装载复验读取 krepi/0.1/F04/T08 的配置上限；D5 为可提取性判据（分派与 `validate`）；D6 为 OPEN 登记，证明归 krepi/0.1/V08/T01。依赖加 krepi/0.1/F03/T05、krepi/0.1/F04/T08、krepi/0.1/V08/T00、krepi/0.1/V00/T00、krepi/0.1/F01/T06、krepi/0.1/V00/T09；“不含”加生命周期（krepi/0.1/F04/T05）与精化（krepi/0.1/V08/T01）。预算不变。
- krepi/0.1/F04/T01：D2 的 EL0 驱动经 krepi/0.1/F04/T06 授权，VirtIO 驱动库复用 krepi/0.1/F04/T06 的搬运；D3 的崩溃注入在 CI 测试构建镜像上进行，崩溃重启经 krepi/0.1/F04/T05 的死亡通知，退避计时用注入的时间源或平台参数（DR45）；D4 的 VirtIO-blk 经 krepi/0.1/F04/T06；D6 不新增操作号（IPC、通知与 wait set 的操作号在 krepi/0.1/F04/T05 D1 加入），做分派目标的试提取。依赖加 krepi/0.1/F04/T02、krepi/0.1/F04/T03、krepi/0.1/F04/T05、krepi/0.1/F04/T06、krepi/0.1/F03/T04、krepi/0.1/F01/T03；“不含”的 Pi 5 运行改指 krepi/0.1/F05/T02。预算不变。
- krepi/0.1/F04/T02：子进程退出后的回收移到 krepi/0.1/F04/T05；D2 的用例经 krepi/0.1/F03/T05 的测试 root 在 QEMU 运行；D5 为可提取性判据；D6 为 OPEN 登记，证明归 krepi/0.1/V09/T01。依赖加 krepi/0.1/F03/T05、krepi/0.1/F04/T08、krepi/0.1/V09/T00、krepi/0.1/V00/T00、krepi/0.1/F01/T06、krepi/0.1/V00/T09；“不含”加子进程退出与回收（krepi/0.1/F04/T05）与精化（krepi/0.1/V09/T01）。预算不变。
- krepi/0.1/F04/T03：D1 的每进程提交上限改为启动配置（默认值 ≥1 MiB 写入开工记录，实测值由 krepi/0.1/F04/T07 设定）；D5 为可提取性判据；D6 为 OPEN 登记，证明归 krepi/0.1/V10/T01。依赖加 krepi/0.1/F04/T08、krepi/0.1/V10/T00、krepi/0.1/V00/T00、krepi/0.1/F01/T06、krepi/0.1/V00/T09；“不含”加实测的提交上限（krepi/0.1/F04/T07）与精化（krepi/0.1/V10/T01）。预算不变。
- krepi/0.1/F04/T04：拆分，EL1 栈上界与每 CPU 应急栈移到 krepi/0.1/F04/T09。D2 改为核对发布 profile 的 `overflow-checks = true`（自 krepi/0.1/F00/T01 起已设置），并把 krepi/0.1/V00/T00 冻结的提取配置与发布 profile 逐项对照，进入 check；D3 为原 D4（单镜像检查）；D4 新增每块板默认镜像的 SHA-256 记录，检查与摘要记录是可由专用镜像作业调用的入口，QEMU 套件按该摘要取镜像；D6 把发布 profile 的配置路径写进 krepi `docs/formal-verification.md`。依赖加 krepi/0.1/F00/T06；“不含”的栈界改指 krepi/0.1/F04/T09，二进制对应改指 0.3「证明：二进制对应与发布声明」。预算由 M ≤4 PR 改为 M ≤3 PR。
- krepi/0.1/F05/T00：D3 的正常退出与立即退出经 krepi/0.1/F04/T05，资源回到基线，另有 Rust std abort 路径的 1 例；D4 的 IF-21 第 2 项只留 SDK 部分（EL0 读到的初始 FPCR 等于默认值），内核部分在 krepi/0.1/F03/T06；D5 加 SDK 包的许可声明（krepi 部分 MIT，第三方组件逐项写原许可，DR29）；D6 为 OPEN 登记，内核前提承接 0.2「证明：上下文、用户拷贝与私有 VM」。依赖加 krepi/0.1/F04/T05、krepi/0.1/F03/T06；“不含”加内核的默认 FPCR（krepi/0.1/F03/T06）。预算不变。
- krepi/0.1/F05/T01：拆分，常驻 root 与内核机制的 Pi 5 HIL（含 UART10 的 EL0 驱动）移到 krepi/0.1/F05/T02，本行只保留切片程序。D1 冻结切片清单（3 个程序、≤40 个 API），开工时对照 casxi-cas main 核对一次；D3 用 D2 所用的同一份 CI 制品镜像经 HIL 在 Pi 5 冷启动 3 次；D5 为“V：无”。依赖加 krepi/0.1/F05/T02；“不含”加常驻 root 的 Pi 5 运行（krepi/0.1/F05/T02）与 CAS std 接口的最终核对（krepi/0.1/F06/T01）。预算由 M ≤4 PR 改为 M ≤3 PR。
- krepi/0.1/F06/T00：D2 的请求字段加入截止时间，输入与结果经分块 IPC 传递；D4 改写取消与预算语义（排队中与运行中的取消、宽限期后经 krepi/0.1/F04/T05 强杀、截止时间与 CPU 预算超限，四个时刻分别上报，三类夹具各运行 20 次后资源回到基线，时间用注入的时间源）；D5 的 worker 接口表（≤10 个调用）逐项对照 IF-02、IF-11。依赖加 krepi/0.1/F04/T05、krepi/0.1/F03/T04；“不含”加求值中途的协作取消（0.2「线程、等待、上调与用户拷贝」）。预算不变。
- krepi/0.1/F06/T01：D1 沿用 krepi/0.1/F04/T07 锁定的 CAS 提交，来源按 OD-K09，决定之前在取得 CAS 源码一步停止，worker crate 在默认工作区之外，CAS 作为 submodule；D2 的 QEMU 与 Pi 5 运行用同一按摘要取用的镜像，主机运行同一锁定提交的 worker crate 主机构建；D3 改为 4 个夹具与注入的时间源，串口经 krepi/0.1/F04/T06 授权的 UART 驱动；D4 从锁定提交机械导出 std API 清单（12 项）；D6 写明专用 CI 作业构建的是该板的默认镜像配置（启动包含 worker），经 krepi/0.1/F04/T04 D4 的入口检查并记录摘要，镜像与收据作为 release asset 保存，附 SHA-256。容量配置（DR02）移到 krepi/0.1/F04/T07。依赖加 krepi/0.1/F05/T02、krepi/0.1/F04/T07、krepi/0.1/F04/T04。预算不变。
- krepi/0.1/V00/T00：标题改为“证明工程、工具搬运、Lean 升级、封存运行镜像与 CI 形式化作业”。D1 改为 Lean ≥4.32.2 与配套 Aeneas、Charon、Rust nightly 的双宿主清单（linux-aarch64 与 darwin-arm64），Aeneas 补丁移植到新提交，与 casxi-cas 的版本差异是对 DR40 的偏离；D2 改为整体搬运 casxi-cas `xtask/src/formal/`（33,042 行，含 `cache/`），附移植记录，逐文件标明许可；D3 的 112 个资格用例在新工具链的 linux-aarch64 封存安装上复核，另加 `cfg` 与 const generic 的用例，负例并入原 D5 的 `.py` 输入；D4 改为校验阶梯与证明 PR 护栏（含 `statements.json` 的计划态陈述规则），原 D4 的 inventory 与覆盖棘轮移到 krepi/0.1/V00/T09 D1，`legacy.json` 改为按设计为空；D5 改为 ghcr.io 上的封存运行镜像（需要更大的 runner 时，预计月费写入历史记录并登记发现）；D6 改为非 required 的 CI 形式化作业与心跳遥测，宿主写进文档（DR39）。依赖加 krepi/0.1/F00/T02；“不含”改指 krepi/0.1/V00/T05–T10 与各组件 V 里程碑。预算由 M ≤4 PR 改为 L ≤8 PR，完整门 ≤2 次不变。
- krepi/0.1/V00/T04：D2 改为 v1 清单（@ 提交，共 K 项）中的每个操作号与每个异常入口标为语义已证、分派已证或 OPEN，有 V 任务的组件规格冻结入口等于冻结提交时的契约入口表、冻结入口的 OPEN 为 0，冻结后新增的入口按 OPEN 登记规则计入 OPEN，N 与 M 由 xtask 机械统计，每个 OPEN 写明承接条目且阶段不晚于 0.2（1 个负例）；D3 的可信基改取 krepi/0.1/V00/T10 冻结的 12 类 `tcb.json`；D4 改为“前提与 OPEN”一节（组合定理的前提、顺序证明的环境前提、DMA 与固件前提，启动与 root 初始化不在验证范围内），声明只按已 VERIFIED 的层级陈述，经一次独立复核；D5 改为绑定 krepi/0.1/F06/T01 的镜像摘要，阶段关闭提交即本任务的合并提交，镜像源码提交与待合并 head 的镜像与提取输入逐文件相同，计划态陈述为 0；D6 新增 comparator 加最新外部 checker 的一次复查与安全公告核对。依赖由原来的分派证明目标与 krepi/0.1/F04/T04 改为 krepi/0.1/V01/T01、krepi/0.1/V02/T01、krepi/0.1/V03/T01、krepi/0.1/V04/T01、krepi/0.1/V05/T01、krepi/0.1/V06/T01、krepi/0.1/V06/T02、krepi/0.1/V07/T01、krepi/0.1/V08/T01、krepi/0.1/V09/T01、krepi/0.1/V10/T01、krepi/0.1/V11/T01、krepi/0.1/F06/T01、krepi/0.1/F04/T04、krepi/0.1/F03/T10、krepi/0.1/F03/T11、krepi/0.1/V00/T08、krepi/0.1/V00/T10、krepi/0.1/F04/T10；“不含”改指 0.3「证明：二进制对应与发布声明」与 0.2「SMP 内核与合并镜像」。预算不变（S；1 PR；完整门 ≤2 次）。
- krepi/0.1/V00/T05：D1 改为在已评审、下一个要合并的 head 上以 fresh 方式运行分片门，经 `formal merge` 得出结论，另有公理白名单报告、`lean4checker --fresh`、comparator（挑战文件只取已证的陈述）与 `formal guard` 四项 required 硬门，分片粒度按 krepi/0.1/V00/T07 D6 的实测写入开工记录；D2 改为 PR 分线（阻塞的快速作业、单独的 SCOPED 矩阵作业、只用于跳过 SCOPED 运行的保守预检，`--skip-formal` 记 NOT_RUN 且 CI 不接受）；D3 的豁免格式另要求阶段关闭提交不得有有效豁免；D4 改为合并后 `formal receipt` 为 CURRENT、main 每周一次 fresh 完整运行、`cache.shadow` 计数写入制品；D5 改为阶段关闭提交与发布候选经 `formal receipt --require-fresh` 核对，分支保护拒绝 `--reuse` 收据；D6 改写 krepi `docs/formal-verification.md` 的 CI 一节，并把 main 上 VERIFIED 收据的链接写入历史。依赖加 krepi/0.1/V00/T09、krepi/0.1/V00/T06、krepi/0.1/V00/T07、krepi/0.1/F00/T06；“不含”的复用改指 0.2「证明门的预算、复用与进展登记」。预算由 S（1 PR）改为 M ≤3 PR，完整门 ≤2 次不变。

### 旧编号去向的改动

下列旧编号的去向或说明随本次计划变更改写，[任务对照](#任务对照) 已在原位更新。按去向计数，并入 krepi/0.1 由 38 增至 46，目标全集 0.2 由 58 减至 55，目标全集 0.3 由 38 减至 33，其余不变。

| 旧编号 | 新去向 | 原去向与说明 |
| --- | --- | --- |
| system/M09/T04 | 并入 krepi/0.1/F06/T01 | 去向不变；CAS 提交改由 krepi/0.1/F04/T07 锁定，进入公开 CI 的方式待 OD-K09 |
| system/M10/T05 | 并入 krepi/0.1/F01/T02 | 去向不变；机器可读冻结清单改由 krepi/0.1/F01/T07 承接 |
| system/M15/T05 | 并入 krepi/0.1/F04/T09 | 原并入 krepi/0.1/F04/T04；栈界从该任务拆出 |
| system/M17/T00 | 并入 krepi/0.1/F00/T02 | 去向不变；runner 改为 GitHub 托管 runner（ADR-0018），删去“待 OD-K01” |
| system/M17/T08 | 并入 krepi/0.1/F04/T04 | 去向不变；内核栈检查改由 krepi/0.1/F04/T09 承接 |
| system/V00/T04 | 并入 krepi/0.1/V07/T01 | 原并入的编号已作废，见作废编号表 |
| system/V00/T05 | 并入 krepi/0.1/V02/T01 | 原并入的编号已作废，见作废编号表 |
| system/V00/T27 | 并入 krepi/0.1/V02/T01 | 原并入的编号已作废，见作废编号表；创建在 krepi/0.1/V09/T01，线程创建在 0.2「证明：对象生命周期、等待与顺序组合」 |
| system/V00/T28 | 并入 krepi/0.1/V11/T01 | 原为目标全集 0.2「证明：对象生命周期、等待与顺序组合」；状态机部分移入 0.1，余下部分仍在该条目 |
| system/V01/T00 | 并入 krepi/0.1/V05/T01 | 原并入的编号已作废，见作废编号表 |
| system/V01/T01 | 并入 krepi/0.1/V05/T01 | 原并入的编号已作废，见作废编号表 |
| system/V01/T02 | 并入 krepi/0.1/V07/T01 | 原并入的编号已作废，见作废编号表 |
| system/V01/T03 | 并入 krepi/0.1/V06/T01 | 原并入的编号已作废，见作废编号表 |
| system/V01/T04 | 并入 krepi/0.1/V04/T01 | 原为目标全集 0.2「证明：对象生命周期、等待与顺序组合」；账本部分移入 0.1，转借总额不变在 krepi/0.1/V06/T02，余下部分仍在该条目 |
| system/V01/T07 | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 去向不变；通知语义改写进 krepi/0.1/V07/T00 的规格 |
| system/V02/T01 | 并入 krepi/0.1/V01/T01 | 原为目标全集 0.3「证明：内存、页表、设备与 DMA」；ASID 代次的余下部分在 0.2「证明：上下文、用户拷贝与私有 VM」 |
| system/V02/T02 | 并入 krepi/0.1/V03/T01 | 原为目标全集 0.2「证明：上下文、用户拷贝与私有 VM」；`validate` 部分移入 0.1，余下部分仍在该条目 |
| system/V02/T03 | 目标全集 0.2「证明：设备授权与 IRQ 路由」 | 原为目标全集 0.3「证明：内存、页表、设备与 DMA」 |
| system/V02/T05 | 并入 krepi/0.1/V08/T01 | 原并入的编号已作废，见作废编号表 |
| system/V02/T06 | 并入 krepi/0.1/V01/T01 | 原为目标全集 0.3「证明：内存、页表、设备与 DMA」 |
| system/V02/T07 | 并入 krepi/0.1/V10/T01 | 原为目标全集 0.2「证明：上下文、用户拷贝与私有 VM」；单线程部分移入 0.1，多线程部分仍在该条目 |
| system/V02/T08 | 目标全集 0.2「证明：设备授权与 IRQ 路由」 | 原为目标全集 0.3「证明：内存、页表、设备与 DMA」 |
| system/V02/T13 | 并入 krepi/0.1/V08/T01 | 原并入的编号已作废，见作废编号表 |
| system/V04/T05 | 并入 krepi/0.1/V00/T09 | 原为目标全集 0.3「证明：二进制对应与发布声明」；义务字段移入 0.1，拒绝未登记站点的检查在 0.2「证明：启动、板级汇编与 unsafe 站点」 |
| system/V07/T01 | 并入 krepi/0.1/V02/T01 | 原并入的编号已作废，见作废编号表 |
| system/V07/T02 | 并入 krepi/0.1/V00/T09 | 原并入 krepi/0.1/V00/T00；`legacy.json` 的采纳基线改为覆盖棘轮与 `open.json` |
| system/V07/T04 | 并入 krepi/0.1/V00/T06 | 原为目标全集 0.2「证明门的预算、复用与进展登记」；目标时间预算、时限与只写影子移入 0.1，余下部分仍在该条目 |
| system/V07/T05 | 并入 krepi/0.1/V00/T05 | 去向不变；门改在 GitHub 托管 runner 上分片运行 |
| system/V09/T00 | 目标全集 0.2「证明门的预算、复用与进展登记」 | 去向不变；说明改指 krepi/0.1/F03/T04 登记的进展义务与 krepi/0.1/F04/T09 登记的栈上界 OPEN |

### 待负责人决定事项的变化

- OD-K01（CI runner）与 OD-K07（许可证）已由 ADR-0018 作出结论：CI 只用 GitHub 托管 runner，Pi 5 HIL 经私有库 `casxi-lab/krepi-hil` 在负责人 Mac 上本地运行；三个仓库采用 MIT，版权人为 “The casξ Authors”。两项从 0.1 状态页的“待负责人决定”删去。
- 新登记 OD-K08（EL1 调用图与栈上界工具，涉及 krepi/0.1/F04/T09）、OD-K09（锁定的 CAS 源码与含 CAS 的 R03 镜像怎样进入公开 CI 与 release asset，涉及 krepi/0.1/F04/T07、krepi/0.1/F06/T01）与 OD-K10（DR40 的工具版本何时恢复一致，涉及 krepi/0.1/V00/T00）。
- 旧待决定事项的改接：OD-03 改为 krepi/0.1/V00/T06 加 0.2 条目；OD-05 的去向 OD-K01 已有结论；OD-15 由失效改为 OD-K08；OD-04、OD-12、OD-24 的说明随新任务改写，见 [旧待决定事项对照](#旧待决定事项对照)。

## 布局、分级与检查点（2026-11-03）

2026-11-03（America/Los_Angeles）：按 [ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)（过程见 [布局、分级与检查点记录](../progress/history/krepi/2026-11-03-layout-tiers-checkpoints.md)），0.1 设五个版本检查点，确定单仓可拆的内部布局与验证分级。本节按 TS-06 登记改动的任务行。变更时只有 krepi/0.1/F00/T00 为 COMPLETE，其余任务都没有开工记录，没有冻结的分母受影响。没有作废或新增编号，旧编号的去向不变；推进队列不变。

### 改动的任务行

下列 3 个任务行有改动，逐项以 0.1 阶段计划的任务行为准；判据条数不变。

- krepi/0.1/F00/T01：交付物加入源码树布局（内核工作区、`verification/` 与用户态工作区，两个工作区各有 `Cargo.lock`）与依赖方向检查；D4 的 license 检查覆盖两个工作区目录树、xtask 与主机工具 crate 下每个已跟踪的 `Cargo.toml`，另加依赖方向两项（内核工作区 crate 的路径依赖不出内核工作区目录树，含 build、dev、按目标的依赖与 `[patch]`，树内的符号链接、`include!` 类宏与 `#[path]` 不出树；用户态只经 ABI crate 依赖内核工作区），负例由 2 个增至 4 个；D5 加入布局（两个工作区的根目录互不包含、都不是仓库根，xtask 与主机工具 crate 在两个工作区目录树之外），两个工作区的目录名、ABI crate 名以及 xtask 与主机工具 crate 的位置写进 krepi `docs/architecture.md`。依赖、“不含”与预算不变；ADR-0019 合并之后才开工。
- krepi/0.1/V00/T04：D1 要求 profile 文件与声明文档放在两个工作区目录树之外；D4 加入逐组件的验证等级（组件清单在开工记录中冻结，A2 写“规格已检查”，EL0 可信基写明当前等级与承接条目）；D5 的逐文件绑定由原来的路径清单改为镜像构建输入（含提取输入，覆盖两个工作区，定义见 [krepi 交付计划](krepi.md#仓库内部布局与拆仓触发)），比较方式由收据记录的输入摘要改为两个提交的 Git 树条目，负例由 1 个增至 2 个。依赖、“不含”与预算不变。
- krepi/0.1/V00/T05：D2 加入路径限定跳过（不改动门输入的 PR 判定为不受影响，跳过完整门，不读结果库，不做改名检测；只改用户态工作区的 1 例；6 个负例：五类门输入各一个，其一是内核工作区，另一个是移出内核工作区的改名；强制完整运行的入口 1 例，阶段关闭的 fresh 运行经这一入口）；“不含”改为复用读取的开启与以输入摘要为键的完整门预检跳过；预算由 M ≤3 PR 改为 M ≤4 PR，完整门上限不变。

### 待负责人决定事项的变化

- 新登记 OD-K11（拆仓复核，默认保持单仓）。

## F01 决策结论写入 krepi 架构页（2026-11-04）

2026-11-04（America/Los_Angeles）：按负责人的决定（过程见 [F01 决策结论落点记录](../progress/history/krepi/2026-11-04-f01-architecture-rules.md)），F01 各决策任务把 ADR 定下的规则写进 krepi `docs/architecture.md` 中对应的 Open design questions 条目，不新建文档。本节按 TS-06 登记改动的任务行。变更时只有 krepi/0.1/F00/T00 为 COMPLETE，其余任务都没有开工记录，没有冻结的分母受影响；没有作废或新增编号。

### 改动的任务行

- krepi/0.1/F01/T00、krepi/0.1/F01/T02、krepi/0.1/F01/T03、krepi/0.1/F01/T04、krepi/0.1/F01/T05：交付物加入 krepi 架构页的对应条目，新增一条判据（改写对应条目，不新建文件）；预算由 1 个 casxi-build PR 改为 M ≤2 PR（krepi/0.1/F01/T02 由 ≤2 改为 ≤3），多出的是 krepi 的 1 个 PR。
- krepi/0.1/F01/T01：同上，判据并入 D6（原有 6 条，条数不变）；预算由 S 改为 M ≤2 PR。
- krepi/0.1/F01/T06：交付物与新增的 D6，把架构页对应条目改为指向两份规范的链接；预算不变。
- 护栏 4 的例外由 krepi/0.1/F01/T06 扩为 krepi/0.1/F01/T00–krepi/0.1/F01/T06：krepi/0.1/F00/T02 关闭之前结案时，同样以合并提交与历史记录关闭。

## 公开仓库不提私有仓库（2026-11-04）

2026-11-04（America/Los_Angeles）：负责人要求 krepi、kosmo、kalyx 公开前不再提私有仓库（casxi-system、casxi-cas，以及同为私有的 casxi-build 与 krepi-hil），并把清理作为 krepi/0.1/F00/T07（许可证与公开发布）的一部分。规则写在 [krepi 交付计划](krepi.md) 的“文档语言与角度”。本节按 TS-06 登记改动的任务行；变更时只有 krepi/0.1/F00/T00 为 COMPLETE，其余任务都没有开工记录，没有冻结的分母受影响；没有新增或作废编号，判据条数与预算不变。中性说法与私有仓库的对应：原型树即 `erthoaers/casxi-system` 的 `legacy/2026-11-03`（`ec8305c618a8f4e84e0707fa56beac5673f4675e`），CAS 项目即 `erthoaers/casxi-cas`，协调记录即本仓库。

- krepi/0.1/F00/T07：交付物加入私有仓库提及的清理；D1 由“删去 25 行私有链接”改为按固定模式清理全部提及（预检 krepi 23 行、kosmo 5 行、kalyx 47 行），kalyx README 改写为不依赖私有仓库的说明，规则写入三个仓库的 CONTRIBUTING；D5 的移植许可规则改用中性说法，并规定移植记录的来源写法。
- krepi/0.1/F00/T01：D4 的文档检查另拒绝私有仓库名称，1 个负例。
- krepi/0.1/F00/T02：D1 中 kosmo、kalyx 的检查入口加入私有仓库名称检查，两仓各 1 个负例。

## 改写三仓历史（2026-11-04）

2026-11-04（America/Los_Angeles）：krepi/0.1/F00/T07 开工时，负责人按 D2 的“需要改写时交负责人决定”决定改写 krepi、kosmo、kalyx 的历史，过程见 [开工记录](../progress/history/krepi/2026-11-04-f00-t07-start.md) 与 [关闭记录](../progress/history/krepi/2026-11-04-f00-t07-close.md)。本节按 TS-06 登记改动的任务行；没有新增或作废编号，判据条数与冻结的分母不变。

- krepi/0.1/F00/T07：交付物由“各 1 个 PR”改为每个仓库的 main 换成 1 个干净的根提交并强推，实现仓库不开 PR（PR 的 diff 会展示删去的私有仓库名称）；D2 的处置由“默认不改写历史”改为按负责人的决定改写，残留的 `refs/pull/1/head` 写入关闭记录；“不含”删去“历史改写”一项；预算 M 不变，实际用 0 个实现仓库 PR。
- krepi/0.1/F00/T00：已 COMPLETE，任务行与状态行不改（TS-05）；其中的 main SHA 只代表历史。

## 公开仓库不写私有仓库检索（2026-11-04）

2026-11-04（America/Los_Angeles）：负责人指出，把私有仓库的检索写进公开仓库（krepi xtask 中拆开拼写的名称，三个仓库 CONTRIBUTING 中的检索模式）反而暴露了这些仓库的存在，决定公开仓库中不写这条规则、检索模式或专门的检查。规则与模式只写在 [krepi 交付计划](krepi.md) 的“文档语言与角度”，推送前在本机执行检索。本节按 TS-06 登记改动的任务行；没有新增或作废编号。变更时 krepi/0.1/F00/T07 已 COMPLETE，其任务行不改（TS-05），由发起变更的 krepi/0.1/F00/T01 删去已发布的文字。

- krepi/0.1/F00/T01：交付物加入删去三个仓库 CONTRIBUTING 中关于私有仓库的一节与检索模式，以及 krepi、kalyx AGENTS.md 中指向它的一条（kosmo、kalyx 各 1 个 PR，预算仍为 M ≤4 PR）；D4 删去“文档检查拒绝私有仓库名称”及其负例，改为三个仓库 main 上的两项检索为 0 行；开工记录冻结的负例由 14 个减为 13 个。
- krepi/0.1/F00/T02：D1 中 kosmo、kalyx 检查入口的私有仓库名称检查及两仓各 1 个负例删去。
- 已发布的文字留在三个仓库的历史中（含 `refs/pull/1/head` 可达的旧提交），不改写历史。

## F01 决策（2026-11-05）

2026-11-05（America/Los_Angeles）：负责人在会话中采纳 F01 三个决策任务（krepi/0.1/F01/T00、krepi/0.1/F01/T01、krepi/0.1/F01/T06）比较提案的推荐，各写成一份 ADR，随附的计划行改动与 ADR 一起提交；过程见 [F01 决策记录](../progress/history/krepi/2026-11-05-f01-decisions.md)。本节按 TS-06 逐个 ADR 登记改动的任务行。变更时 krepi/0.1/F00/T00、krepi/0.1/F00/T01、krepi/0.1/F00/T07 为 COMPLETE，krepi/0.1/F01/T00、krepi/0.1/F01/T01、krepi/0.1/F01/T06 已开工。

### 改动的任务行

按 [ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)（krepi/0.1/F01/T00）改动的行都没有开工记录，没有冻结的分母受影响；没有作废或新增编号，判据条数、依赖与预算不变。

- 共用判据 CT（适用 krepi/0.1/F02/T04、krepi/0.1/F03/T07、krepi/0.1/F03/T08、krepi/0.1/F03/T09、krepi/0.1/F04/T08 与 krepi/0.1/F04/T06 行内的设备授权契约）：确定性一节的内部选择由“同时到期的结果”改为“到期与事件同时发生、多个截止同时到期的结果”；规格允许的非确定由逐项指向本任务的威胁模型改为逐项指向 krepi `docs/architecture.md` 允许的非确定一节中的登记（按锚点）。
- krepi/0.1/F02/T04 D3、krepi/0.1/F03/T07 D3：确定性一节的登记指向同 CT。
- krepi/0.1/F03/T08：D1 的发送方 badge 由“内核分配”改为“授权者设定、由内核随 capability 交付”；D4 的确定性一节同 CT。
- krepi/0.1/F03/T09：D1 在 CNTKCTL_EL1 策略之后新增一项“与 CNTKCTL_EL1 策略并列：EL0 访问 PMU 与调试通信寄存器时陷入”（ADR-0020 决策 4；提案 N2 写明这条规则进该行的 address-space 契约、须负责人确认，负责人采纳 Q4 的推荐即为确认；实现与测试没有任务行承接，登记为发现 KD-23）；D3 的确定性一节的登记指向同 CT。
- krepi/0.1/F03/T02：交付物与 D4 的发送方 badge 同 krepi/0.1/F03/T08 D1。
- krepi/0.1/V06/T00：D1 的发送方 badge 同 krepi/0.1/F03/T08 D1。
- 不是任务行、一并登记的计划文字：krepi/0.1/F03 的里程碑行、节导言与“关闭的需求”中 IF-10 的 badge 写法同上；F01 节“关闭的需求”中 CAP-18 补本任务的更新完整性决定，新增 IF-17（执行权前提的决定）；[krepi 交付计划](krepi.md#验证分级) 的 EL0 可信基名单补包与更新共用的签名清单验证与批准记录组件，以及就代码与更新完整性受信的存储组件。

按 [ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md)（krepi/0.1/F01/T01）不改任务行：krepi/0.1/F03/T00 D2 的“回绕”读作代次到达上限、“按契约处理”读作该槽退役（ADR-0021 的 OM-3），krepi/0.1/V02/T00 D2 的“引用无悬空”按其 OM-4 的含义判定，判定方法由两行的开工记录细化（TS-06）；krepi/0.1/F03/T05 D2、krepi/0.1/F03/T06、krepi/0.1/F03/T09 已写好两种执行模型的分支，按选定的 (a) 读。

按 [ADR-0022](../docs/decisions/0022-krepi-extraction-blockers.md)（krepi/0.1/F01/T06）改动的三行是没有开工记录的预留行，没有冻结的分母受影响；没有作废或新增编号，判据条数、依赖与预算不变。另扩大 krepi/0.1/F01/T06 开工记录冻结的一项分母。

- krepi/0.1/V00/T08 D5：证明修复 PR 由“`src/` 只做 krepi/0.1/F01/T06 ADR 允许的、不改变行为的改写”改为不改 `src/`，需要的不改变行为的改写按 ADR-0022 的通道 (b) 另开 1 个 PR（不是证明 PR），与 krepi/0.1/V00/T00 D4 的护栏一致（ADR-0022 决策 7）。
- krepi/0.1/F03/T10 D4、krepi/0.1/F03/T11 D5：补上受影响目标仍为计划态的情形：改为计划态目标的 SCOPED 提取达到 XG 的通过标准，目标在 V 任务的门中为 VERIFIED 后，条目记为已处置（ADR-0022 决策 5、6）。
- krepi/0.1/F01/T06（已开工）：任务行不改；开工记录冻结的过时文字清单加入 krepi `krepi@786f3f4:AGENTS.md:14` 与 `krepi@786f3f4:CONTRIBUTING.md:84–86`，两处各加一个分句（ADR-0022 决策 9），见开工记录的 [开工后的计划变更](../progress/history/krepi/2026-11-04-f01-t06-start.md#开工后的计划变更2026-11-05)；判据、其余分母、预算与批次不变。
- 不是任务行、一并登记的计划文字：[目标全集](krepi-target-scope.md#覆盖矩阵) 覆盖矩阵 DR34 行的“待决定”由“krepi/0.1/F01/T06 的 ADR（原 OD-02）”改为“—”。

### 旧编号去向的改动

- system/M18/T01：去向不变（并入 krepi/0.1/F01/T00），说明改为只承接威胁模型的规格部分，密钥能力契约与受信 EL0 密钥服务的实现都在目标全集 0.3「安全生命周期」（ADR-0020 决策 11 的 X1）；[任务对照](#任务对照) 已在原位更新。

### 待负责人决定事项的变化

- OD-K12、OD-K13、OD-K14 已分别由 ADR-0020、ADR-0021、ADR-0022 作出结论，从 0.1 状态页的“待负责人决定”删去（OD-K14 即原 OD-02，[旧待决定事项对照](#旧待决定事项对照) 中 OD-02 的去向不变）。

## F01/T00 的规则单独成页（2026-11-05）

2026-11-05（America/Los_Angeles）：负责人决定 krepi/0.1/F01/T00 的规则单独写成 krepi 新页 `docs/security.md`，`docs/architecture.md` 留一段指向它的概述（过程见 [记录](../progress/history/krepi/2026-11-05-f01-t00-security-page.md)）。本节按 TS-06 登记改动的任务行；没有作废或新增编号，判据条数不变，D6 仍是 1 个 krepi PR（casxi-lab/krepi #4）。

### 改动的任务行

- krepi/0.1/F01/T00（已开工，D1–D5 已勾选）：交付物与 D6 的落点由 krepi `docs/architecture.md` 的对应条目改为新页 `docs/security.md`，架构页的对应条目改为指向它的概述；“不新建文件”改为“除这一页外不新建文件”。开工记录冻结的 D6 改写位置改为逐项列出：删去的 Open design questions 第一条、新页 `docs/security.md`、架构页指向新页的一节，以及随新页改动的过时文字（架构页 IPC 一节的 Calls 条与 krepi `README.md` 的文档表，TS-15）；其中新页与 README 的文档表是扩大的分母。停止条件第 3 项改为不含这一页；判据条数、不含、预算与批次不变，见开工记录的 [开工后的计划变更](../progress/history/krepi/2026-11-04-f01-t00-start.md#开工后的计划变更2026-11-05)。
- 共用判据 CT 与 krepi/0.1/F02/T04、krepi/0.1/F03/T07、krepi/0.1/F03/T08、krepi/0.1/F03/T09：契约中允许的非确定逐项指向 krepi `docs/security.md` 的登记（原为 `docs/architecture.md`）。这些行都没有开工记录，没有冻结的分母受影响；CT 另适用的 krepi/0.1/F04/T08 与 krepi/0.1/F04/T06 只引用 CT，文字不改。

### 任务行以外的文字

- [krepi 交付计划](krepi.md#任务行与执行)“预算”一条：决策类任务的规则写进架构页的对应条目；任务行另行指定页面的写在该页（krepi/0.1/F01/T00 的 `docs/security.md`、krepi/0.1/F01/T06 的 `docs/conventions/` 两份规范），架构页的对应条目改为指向该页的链接（krepi/0.1/F01/T00 为一段概述），其余决策任务不新建文件。这处理了发现 KD-15，该行已从状态页的发现登记删去。
- 内核形式化契约 `:84`、`:112` 的指向改为 `docs/security.md`。
- ADR-0020 加一条“后续变更”，写明落点的变化，决策正文不改。

## 证明门按需求清单渐进实现（2026-11-05）

2026-11-05（America/Los_Angeles）：负责人接受 [证明门提案](../docs/proposals/krepi-proof-gate.md) 的方向与决策摘要全部 8 项推荐（1(a)、2(b)、3(c)、4(c)、5(a)、6(a)、7(b)、8(a)），由 [ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) 记录（过程见 [计划变更记录](../progress/history/krepi/2026-11-05-proof-gate-plan-change.md)）：证明门不再从 CAS 项目整体搬运，改为按需求清单在 krepi 中渐进实现，前提检查另立任务行。本节按 TS-06 登记新增的编号、改动的任务行与旧编号去向的改动。变更时 krepi/0.1/F00/T00、krepi/0.1/F00/T01、krepi/0.1/F00/T02、krepi/0.1/F00/T07、krepi/0.1/F01/T00、krepi/0.1/F01/T01、krepi/0.1/F01/T06 为 COMPLETE；改动的任务行都没有开工记录，没有冻结的分母受影响；没有作废编号。变更后 0.1 有 19 个里程碑、83 个任务行；推进队列在第 53 位插入 krepi/0.1/V00/T11，原第 53–82 位顺延为第 54–83 位。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V00/T11 | 新增（ADR-0023 决策 6）；接收原随整体搬运在 krepi/0.1/V00/T00 交付的前提检查，以及 krepi/0.1/V00/T07 原 D2 的“以 `premises` 相连的目标放在同一分片” | 前提检查：`verification/targets.json` 中 `premises` 的登记规则、前提的文本检查与展开项比较，以及以前提相连的目标同分片的检查。验收依赖 krepi/0.1/V00/T05；排在 krepi/0.1/V06/T02 之前；预算 M，≤3 PR，完整门 ≤2 次 |

### 改动的任务行

下列 35 个任务行有改动，逐项以 0.1 阶段计划的任务行为准，改写后的全文见 [证明门提案](../docs/proposals/krepi-proof-gate.md) 第 4 节，提案没有列出、随决策同义改写的地方在条目中注明；条目中的“原”指变更前的计划原文，Dn 指变更后的编号。各行判据条数不变；krepi/0.1/V00/T00、krepi/0.1/V00/T09、krepi/0.1/V00/T06、krepi/0.1/V00/T07、krepi/0.1/V00/T05 与新增的 krepi/0.1/V00/T11 各在一条判据末尾加一句：ADR-0023 第 1.2 节中交付列为本任务的条目，其测试列冻结为清单（ADR-0023 @ 提交，共 N 项），各项通过。

- krepi/0.1/V00/T00：标题改为“最小证明流水线、Lean 升级、封存运行镜像与 CI 形式化作业”。交付物由整体搬运的 `xtask/src/formal`（含 `cache/`）改为按需求清单（ADR-0023 第 1.2 节）实现的最小流水线（提取、资格回归、Lean 构建、公理审计、`leanchecker`、`formal guard` 与收据），照抄的 CAS 项目函数附移植记录。D1 固定 Lean v4.35.0 与开工当日 Aeneas 主线的提交，镜像构建作业核对三条一致性（各 1 个负例），开工记录冻结照抄来源与照抄函数清单（ADR-0023 第 2.3 节）；D2 改为最小流水线：快照导出、清空的环境、进程组与每条命令的时限（由 krepi/0.1/V00/T06 原 D2 移入，时限另受所在单元剩余预算限制）、四类结果的共用分类、失败闭合与 STALE、提取参数，加冻结句；D3 的资格用例改为外部项不涉及 num-* 的 103 例的翻译结论与 arithmetic、checked、single-loop 3 例的证明（中性命名空间），资格 crate 不依赖外部 crate，另加 `cfg`、const generic 与 `provable-subset.md` R1–R7 中这些用例没有覆盖的写法各 1 例（KD-12），3 个负例改为镜像内版本、镜像引用与 `.py` 输入；D4 的 Lean 布局按 ADR-0023 决策 3 以最小例子选定，`statements.json` 记陈述侧的哈希，根模块由 xtask 生成，公理白名单对 krepi 自写模块的全部公开定理运行（5 个负例），`leanchecker` 的模式按决策 4 实测，`native_decide` 类的源文本扫描另拒绝 `externals/` 之外的手写 `axiom`，`formal guard` 的规则表改为核对审查记录与负责人批准的编号及所批准的陈述哈希（决策 5，负例由 5 个增至 9 个）；D5 的镜像加入配方核对（2 个负例）、发布 workflow 的触发与权限、许可声明检查（由 krepi/0.1/V00/T07 原 D1 移入，1 个负例）与 `lake comparator` 的实测；D6 的收据加入提交与树、门输入、触发方式、镜像摘要与每条命令的结果，schema 写入 krepi `docs/formal-verification.md`。删去：整体搬运与行数；11 项机制、键、结果库与影子的落点；CAS 尚待决定的三项（`kill_tree` 改为 Linux 进程组，其余两项只关系到复用）；子命令 plan；overlayfs 作为必选的复制原语；DR40 与 OD-K10 一句；9 个 num-* 用例、15 个用例证明与 4 例的模型（决策 2，ADR-0023 N-21）。移出：`formal receipt --require-fresh` 的负例到 krepi/0.1/V00/T05 D5；计划态目标的 `--target` 到 krepi/0.1/V00/T06 D1；PR 摘要的心跳增量到目标全集 0.2「证明门的预算、复用与进展登记」（决策 7）。“不含”按新的分工改写，前提检查为 krepi/0.1/V00/T11。依赖与预算不变（L；≤8 PR，完整门 ≤2 次）。
- krepi/0.1/V00/T09：交付物的“变异存活分类记录”改为“注册表中门尚不支持内容的拒绝”。D1 的清点改为遍历内核工作区目录树下的全部 `.rs` 文件并用 `syn` 解析（`#[path]`、`include!`、未被到达的文件各 1 例），以 CAS 项目清点规则的测试输入验收（冻结清单写入开工记录），删去“移植记录写明这是对 casxi-cas 的偏离”；D2 句末加向量文件与结果文件的格式；D3 由变异存活分类（移到 krepi/0.1/V00/T06 D5）改为门尚不支持内容的失败闭合：非空 `premises`（前提检查由 krepi/0.1/V00/T11 交付）、非空 `models.json`、`exclude` 切断点各 1 个负例；D5 句末加金丝雀镜像的构建方式；D6 的作者会话编号改为不透明编号，编号与会话的对应只记在本仓库，两条检查改为 `formal guard` 规则表中的规则，加冻结句。“不含”的“门的效率与结果库”改为“注册表的静态规则与变异存活分类（krepi/0.1/V00/T06）”。依赖与预算不变（M；≤4 PR，完整门 ≤2 次）。
- krepi/0.1/V00/T06：标题改为“注册表规则、精化检查、变异判定与每目标预算”。交付物由门的效率、键、只写影子结果库与比较工具改为精化检查，在 krepi 自有的校准目标上验收（承接 `system/V07/T04` 的预算部分，原为预算与影子部分）；验收依赖的 krepi/0.1/F00/T06 只为 Actions 缓存，随结果库去掉，改为 krepi/0.1/V00/T00、krepi/0.1/V00/T09。D1 改为校准目标、计划态目标（由 krepi/0.1/V00/T00 原 D6 移入）与外部声明的安装；D2 只留每目标预算，每条命令的时限移到 krepi/0.1/V00/T00 D2；D3 改为注册表的静态规则（原计划没有单列，随整体搬运交付）与登记核对；D4 改为变异判定；D5 改为源码变异与存活分类（由 krepi/0.1/V00/T09 原 D3 移入）；D6 改为校准作业 1 次 VERIFIED 与文档，加冻结句。原 D1 的 11 项按 ADR-0023 第 1.4 节分到 G-05、G-14（krepi/0.1/V00/T00 D2）、G-37（本行 D4）、G-44（krepi/0.1/V00/T07 D5）与 krepi/0.1/V00/T07 D6 的效率机制；资格回归的并行提取与 ill-typed 合并构建不做（N-19），TERM/INT 的中断收据不做（N-11）。原 D3–D6（收据 schema 2 与键、结果库、`formal compare` 与影子计数、Actions 缓存）推迟到目标全集 0.2「证明门的预算、复用与进展登记」。预算不变（M；≤4 PR，完整门 ≤2 次）。
- krepi/0.1/V00/T07：标题改为“每目标分片、收据合并、测量与按实测的效率机制”。交付物去掉 overlayfs 副本的验收、镜像许可声明检查与存储裁剪，加入资格作业与分片作业的 CI 结构与按实测加入的效率机制；验收依赖加 krepi/0.1/V00/T06（校准目标）。D1 的 overlayfs 4 项验收改为“后端只读、stage 不泄漏、W=2 时隔离”三项结果，副本方式按实测写入开工记录，许可声明检查移到 krepi/0.1/V00/T00 D5；D2 改为每个目标一个分片作业，分片上限不再减去资格作业的时间，“以 `premises` 相连的目标放在同一分片”移到 krepi/0.1/V00/T11 D4；D3 的资格作业与分片作业、SCOPED 作业并行，`formal merge` 依赖资格作业与全部分片；D4 的 `formal merge` 去掉 runner 摘要（N-13），加“缺一个分片”“缺一个变异的结论”两个负例（5 个增至 6 个），合成墙钟改为最慢分片与资格作业中较长者加合并；D5 删去通过结果的裁剪与 Mac 本地保留期（N-16），改为 cargo 目录与提取目录用完即删、运行目录在运行结束后删除（`--keep` 时保留）；D6 加入效率机制的冻结清单（变异 stage 从目标构建开始并在最后复查、变异两段流水、W=2），只在默认方式的实测超出冻结的界限时加入，加冻结句。“不含”加以前提相连的目标合装一个分片（krepi/0.1/V00/T11）。预算不变（L；≤6 PR，完整门 ≤2 次）。
- krepi/0.1/V00/T05：交付物写明四项硬门含 `lake comparator`，加范围守卫与 `formal receipt`。D1 的 `lean4checker --fresh` 改为 `leanchecker`（模式按 ADR-0023 决策 4），comparator 改为 `lake comparator`：挑战取已证的陈述（布局按 krepi/0.1/V00/T00 D4），`permitted_axioms` 等于该目标的放行集合，退出码 2 与“构建没有成功”判工具失败（陈述被换、多一条公理各 1 个负例）；D2 的 `formal plan` 改为 `formal impact --base`，范围守卫的注册表差异规则写进 `formal guard` 的规则表（每类 1 个负例），SCOPED 矩阵作业与资格作业并行、timeout 不再加资格回归，删去保守预检（N-14），另加 `cargo xtask check` 的形式化步骤缺工具时判 TOOL_FAILURE（1 个负例），路径限定跳过句末加门输入集合与快照、`formal guard` 共用一处定义，加冻结句；D4 的 CURRENT 加镜像摘要与单元完整性（改一个门输入、镜像摘要不符各 1 个负例），删去 `cache.shadow` 计数；D5 写明 fresh 运行的定义，计划态非 0 的负例由 krepi/0.1/V00/T00 原 D4 移入，另加 `--target` 收据 1 个负例，“分支保护拒绝 `--reuse` 收据”改为 `formal run` 不提供 `--reuse`。D3、D6、依赖与预算不变（M；≤4 PR，完整门 ≤2 次）。
- krepi/0.1/V00/T08：D1 的“`formal plan` 或 `formal impact` 的输出”改为“`formal impact --base` 的输出”（`formal plan` 随 ADR-0023 N-01、N-14 不再存在；提案没有列出，同义改写）。其余判据、依赖与预算不变。
- krepi/0.1/V06/T02：验收依赖加 krepi/0.1/V00/T11；D2 的“相关目标按 krepi/0.1/V00/T07 D2 放在同一分片”改为按 krepi/0.1/V00/T11 D4 合装在同一分片。其余判据与预算不变。
- krepi/0.1/F00/T06：D4 的“与形式化结果库（2 GiB）合计 ≤10 GB”改为“合计 ≤10 GB”；“不含”中的形式化结果库改指目标全集 0.2「证明门的预算、复用与进展登记」。依赖与预算不变。
- krepi/0.1/F02/T01、krepi/0.1/F03/T00、krepi/0.1/F03/T04、krepi/0.1/F03/T05、krepi/0.1/F03/T06：验收依赖加 krepi/0.1/V00/T06；行内可提取性一条在“krepi/0.1/V00/T00 D6 的非 required 作业”之后注明计划态目标的运行由 krepi/0.1/V00/T06 D1 交付（同共用判据 XG 第 2 条）。提案没有列出，负责人 2026-11-05 审阅本变更时决定。判据与预算不变。
- 11 个规格行（krepi/0.1/V01/T00、krepi/0.1/V02/T00、krepi/0.1/V03/T00、krepi/0.1/V04/T00、krepi/0.1/V05/T00、krepi/0.1/V06/T00、krepi/0.1/V07/T00、krepi/0.1/V08/T00、krepi/0.1/V09/T00、krepi/0.1/V10/T00、krepi/0.1/V11/T00）：交付物列的规格模块加“及其证明”，文件划分按 [krepi 交付计划](krepi.md) 的 Lean 布局一条；D5 的陈述 PR 改为改动陈述侧的 PR，证明 PR 改为只补证明、不改陈述侧的 PR，证明作者的会话编号改为不透明编号（编号与会话的对应只记在 casxi-build；提案没有列出，随决策 5 与 krepi 交付计划“作者分离”一条同义改写）；D6 的 `lean4checker --fresh` 改为 `leanchecker`（模式按 ADR-0023 决策 4）。依赖与预算不变。
- 11 个精化行（krepi/0.1/V01/T01、krepi/0.1/V02/T01、krepi/0.1/V03/T01、krepi/0.1/V04/T01、krepi/0.1/V05/T01、krepi/0.1/V06/T01、krepi/0.1/V07/T01、krepi/0.1/V08/T01、krepi/0.1/V09/T01、krepi/0.1/V10/T01、krepi/0.1/V11/T01）：D4 的“casxi-cas 的 112 个资格用例全部保留”改为“krepi/0.1/V00/T00 D3 冻结的资格用例全部保留”。依赖与预算不变。

### 任务行以外的文字

以下改动随同一 PR，按 TS-03 不计任务预算，逐处见 ADR-0023 第 4.2–4.4 与 4.6 节：

- 0.1 阶段计划：共用判据 XG 第 2 条注明计划态目标的运行由 krepi/0.1/V00/T06 D1 交付；krepi/0.1/V00 的里程碑行、节导言与退出条件（9 个任务）；关闭的需求中 DR36 与 DR40 两项；组织原则中的副本方式与 `leanchecker`；检查点门第 3 项与阶段门第 2 项；版本检查点表（`v0.1.0-dev.3` 加 krepi/0.1/V00/T11，共 11 项，位次 #44–#54；`v0.1.0-dev.4` 为 #55–#69；`v0.1.0` 为 #28–#30、#70–#83）；推进队列第 9、20、21 位的目标与第 53 位的插入；V00 任务表中 krepi/0.1/V00/T11 一行排在 krepi/0.1/V00/T08 与 krepi/0.1/V00/T10 之间；随之同义改写的还有：依赖一节中 krepi/0.1/V00 第一个节点的任务列表加 krepi/0.1/V00/T11，最长依赖链按复算改为 18 级，关闭的需求中内核形式化的 0.2 项与目标全集对齐。
- [krepi 交付计划](krepi.md)：陈述 PR 与证明 PR、护栏 12 与 13、Lake 工程与 Lean 布局（陈述侧与陈述哈希）、封存运行镜像、命令族、与 CAS 共用工具一条（改为工具来源）、门的运行与成本各行、工具版本、每次门运行、合并前的硬门、机械限权、作者分离与形式化工具的许可；随之同义改写的还有：公开与许可一条（形式化工具按需求清单实现，照抄部分以 MIT 发布）、TS-07 第 5 项的工具与门任务列表加 krepi/0.1/V00/T11、依赖一节中证明工程的说法、形式化验证的组织中补充与偏离的记处加 ADR-0023、A2 规格 PR 写审查记录的编号。
- [目标全集](krepi-target-scope.md)：证明工程与门一行、0.1 承接的旧任务中 krepi/0.1/V00/T06 一行、0.2「证明门的预算、复用与进展登记」、覆盖矩阵 DR36 行，以及 CAS 形式化工具一行的“作为搬运来源”改为“作为参考与照抄来源（ADR-0023）”；随之同义改写的还有：内核形式化一段中补充与偏离的记处加 ADR-0023，0.2 条目旧计划对应列中 `system/V07/T04` 加只写影子结果库。
- [内核形式化契约](../docs/architecture/kernel-formal-verification.md) 与 [证明驱动开发规范](../docs/governance/proof-development.md) 中结果库、`leanchecker`、挑战来源、`formal impact --base`、陈述哈希与触发检查第 9 行的说法；随之同义改写的还有：内核形式化契约中公理白名单一项的布局与放行、证明脆性一段，证明驱动开发规范中陈述 PR 的定义、限权的审查编号与作者分离的不透明编号。
- 不在本次改写：DR40 的定义、覆盖矩阵 DR40 行与 CAS 形式化工具一行的其余文字、OD-K10、触发检查第 8 行与拆仓触发第 5 条，以及仍写 DR40 偏离、OD-K10 或两边对照的其余文字（0.1 阶段计划“形式化验证里程碑”导言的末句、内核形式化契约“工具版本”一段的后半、目标全集覆盖矩阵内核形式化一行与 0.1 状态页 OD-K02、OD-K11 两行对 OD-K10 的引用），由 kalyx 重建的 ADR 改写；krepi 交付计划“形式化工具”一条引用的 OD-C01 由该 ADR 登记。

### 旧编号去向的改动

下列旧编号的去向不变，说明随本次计划变更改写，[里程碑对照](#里程碑对照)、[任务对照](#任务对照) 与 [旧待决定事项对照](#旧待决定事项对照) 已在原位更新：

- system/V07/T04（并入 krepi/0.1/V00/T06）：目标时间预算在 krepi/0.1/V00/T06，每条命令的时限改在 krepi/0.1/V00/T00；只写影子结果库推迟到 0.2「证明门的预算、复用与进展登记」，与开启复用读取、发布候选全量重跑规则同在该条目。system/V07 里程碑行中 T04 的说明随之改写。
- system/V00/T02（并入 krepi/0.1/V00/T00）：bootstrap 与封存由封存运行镜像的构建作业承接，资格由 `cargo xtask formal run` 的资格回归承接；原文写 `cargo xtask formal` 的 setup 与 qualify 子命令，ADR-0023 的命令表没有这两个子命令。
- OD-03（krepi/0.1/V00/T06；目标全集 0.2「证明门的预算、复用与进展登记」）：每条命令的时限改由 krepi/0.1/V00/T00 交付，只写影子结果库改在 0.2 条目。

### 待负责人决定事项的变化

- OD-K15（证明门按需求重新规划，随证明门提案登记）已由 ADR-0023 作出结论，从 0.1 状态页的“待负责人决定”删去。

## 宿主工具用成熟 crate（2026-11-05）

2026-11-05（America/Los_Angeles）：负责人审阅 krepi PR #8 时决定，宿主工具不手写成熟 crate 已提供的通用功能，用精确钉版本的 crate。本节按 TS-06 登记改动的任务行：

- krepi/0.1/F00/T03：交付物与 D1 去掉 legacy 手写的 `sha1`、`sha256`、`sha512` 的搬运，SHA-256 用 `sha2`，JSON 用 `serde_json`（含 xtask 的收据）；D2 分母减少 6 项。已开工，开工记录追加 [开工后的计划变更](../progress/history/krepi/2026-11-05-f00-t03-start.md#开工后的计划变更2026-11-05)；判据条数、预算不变。

## 2026-11-06 随 kalyx 立项的随附变更

2026-11-06（America/Los_Angeles）：负责人决定 CAS 在 kalyx 从地基重建，casxi-cas 冻结在 `f2d2fba`（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)，过程见 [kalyx 立项记录](../progress/history/kalyx/2026-11-06-refoundation.md)）。随附的 krepi 改动与 ADR 在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算；草案先经 krepi 会话审阅。本节按 TS-06 登记改动的任务行。改动的任务行都没有开工记录，没有冻结的分母受影响；没有新增或作废编号，判据条数、验收依赖、预算与推进队列不变。依赖链：krepi/0.1/F04/T07 锁定 kalyx `v0.1.0`，krepi/0.1/F06/T01 锁定 `v0.3.0`，两者是不同的提交；F06/T01 改锁之后，0.1 阶段门第 1 项（R03）与最后一个检查点 `v0.1.0` 都要等 kalyx `v0.3.0`。

### 改动的任务行

以下都是判据改写：

- krepi/0.1/F04/T07：交付物与 D1 改为锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`），kalyx 作为 submodule；D1 删去 OD-K09 的停止规则与“CAS 的源码与二进制不进入公开 CI 与 release asset”，加“开工时 kalyx 尚无 `v0.1.0` 标签，即在本判据停止（TS-07），登记发现”。
- krepi/0.1/F05/T01：D1 开工时的 std 接口核对由对照 casxi-cas main 改为对照 kalyx：krepi/0.1/F04/T07 已锁定提交时用该提交，还没锁定时用开工当日 kalyx main 的提交，所用提交写入开工记录。
- krepi/0.1/F06/T01（按 KD-33 的决定 (b) 改写）：交付物改为 kalyx 作为 submodule 锁定 `v0.3.0` 所指的提交，并列出 IF-21 第 5、6 项的反汇编检查；D1 删去 OD-K09 的停止规则，改为开工时锁定 `v0.3.0`、沿用 krepi/0.1/F04/T07 的 worker crate 并在锁定提交上重做其 D1 的测量，重做的实测值乘以 krepi/0.1/F04/T07 开工记录写定的余量后须在其配置并验证的上限之内、超出时在 D1 停止（TS-07）并登记发现，开工时尚无 `v0.3.0` 标签即在 D1 停止（TS-07）并登记发现，worker 调用 `command::execute` 改为“worker 经锁定的 kalyx 提交公开的命令入口执行每个算例；该入口接受截止时间与取消，语义以 kalyx 的契约为准；worker 在两次求值之间检查取消”；D4 删去 casxi-cas@`bc5e9de` 的 12 项基线，基线改为从 `v0.3.0` 导出的清单；D5 加只为本判据服务的显式入口：经 `v0.3.0` 的 binary64 标量库 API 执行 kalyx 交付的 IF-21 第 8 项标量夹具，入口与夹具清单写入开工记录冻结，该入口在镜像中实际运行 1 次，反汇编与符号检查只针对该入口所在的可执行文件；D6 删去“含 CAS 二进制的镜像按 OD-K09 的决定发布”；“不含”中的 CAS 数学正确性改为由 kalyx 自验。D5 的写法经 krepi 会话 2026-11-06 复核；“不含”中的 binary64 逐位夹具一项与目标全集「R04 交互闭环」一行的范围不改。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：阶段门第 1 项的公开方式、形式化验证里程碑导言的末句、F06 节导言，以及关闭的需求中 DR40 一项的末句（ADR-0023 留给本 ADR 的改写）。
- [krepi 交付计划](krepi.md)：拆仓触发第 5 条改为“OD-C01 决定拆出共享形式化工具仓时”；跨项目关系中 kalyx 与 CAS 的公开路径两条重写，“形式化工具”一条为 OD-C01 补上登记处；公开与许可一条的末句与制品与缓存一行随 OD-K09 改写。“工具来源”一条（ADR-0023 已改）核对后不改。
- [目标全集](krepi-target-scope.md)：DR40 的期望结果改为 kalyx 用 krepi 的工具与资格用例、不另做两边对照；覆盖矩阵 DR40 行与内核形式化一行、CAP-01–03 行的待决定列；跨项目条目的导言与 CAS 三行（R03 的 CAS 程序，含 `v0.3.0`；CAS 数学正确性；形式化工具，保留 ADR-0023 的“作为参考与照抄来源”）；0.1 承接的旧任务中 krepi/0.1/F06/T01 一行；0.2「R04 交互闭环」一行前提中的 OD-K06 引用；IF-21 第 5、6 项的落点；用途与规则、产品能力导言中关于 casxi-cas 迁移与 OD 编号的说法。
- [内核形式化契约](../docs/architecture/kernel-formal-verification.md)“工具版本”一段的后半，与 [证明驱动开发规范](../docs/governance/proof-development.md) 触发检查第 8 行：该行记为不再触发，行号保留。
- 本页“说明”一节中“krepi 编号的变更”与“CAS 不在本页”两条。

### 旧编号去向的改动

- system/M09/T04（并入 krepi/0.1/F06/T01）：去向不变，说明中的 CAS 提交改为 kalyx `v0.3.0` 的公开 MIT 提交（KD-33 取 (b)），[任务对照](#任务对照) 已在原位更新。

### 待负责人决定事项的变化

- OD-K06 结案：CAS 不迁移，在 kalyx 重建。
- OD-K09 结案，取 (b)：锁定的 CAS 源码是 kalyx 的公开 MIT 提交；casxi-cas 保持私有。
- OD-K10 随 CAS 项目冻结结案：DR40 的期望结果改为 kalyx 用 krepi 的工具与资格用例，不另做两边对照；触发检查第 8 行不再触发。三项从 0.1 状态页的“待负责人决定”删去，OD-K02 与 OD-K11 两行不再引用 OD-K10，OD-K11 的触发第 5 条同拆仓触发第 5 条。
- OD-C01（kalyx 取用 krepi 形式化工具的方式）由 ADR-0024 登记在 [kalyx 0.1 状态](../progress/projects/kalyx-0.1.md)，不是 krepi 的待决定事项。

### 新登记的发现

- KD-33：锁定的 kalyx `v0.1.0` 只走精确计算、禁用 libm，没有 f64 路径，krepi/0.1/F06/T01 D5 的 FMADD 与 FSQRT 确认无从执行。草案登记了两个候选：(a) 锁定提交没有 f64 路径时，D5 改为核对没有 f64 浮点符号与 libm 调用，FMADD 与 FSQRT 的检查移到目标全集 0.2「R04 交互闭环」；(b) krepi/0.1/F06/T01 改锁 kalyx `v0.3.0`（binary64 标量在 kalyx 0.3），按 D1 重做 krepi/0.1/F04/T07 D1 的测量。krepi 会话审阅时推荐 (a)，并把建议归属改为负责人；负责人 2026-11-06 选 (b)（ADR-0024 决策 20），上文 krepi/0.1/F06/T01 的判据改写即按 (b)。KD-33 留在 0.1 状态页的发现登记，写明已决定。

## 2026-11-08 随 kalyx 0.2 实例化的随附变更

2026-11-08（America/Los_Angeles）：kalyx 0.2 实例化（[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)，过程见 [kalyx 0.2 实例化记录](../progress/history/kalyx/2026-11-08-0.2-instantiation.md)）。负责人 2026-11-07 决定 OD-C01 取照抄，11-08 定照抄基线（决定 12）：kalyx 在固定的 krepi 提交上照抄 krepi 的形式化工具，0.2 的基线是 kalyx/0.2/V00/T00 开工记录冻结的 krepi main 提交（不早于 `0abb7e3`），此后每版实例化时对照 krepi main 同步一次，版本内不再同步，镜像按摘要取自 krepi；git 依赖与拆出共享工具仓都不取。随附的 krepi 改动与 ADR 在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算；草案送 krepi 会话审阅（会话不在线时由负责人审），结论见 kalyx 0.2 实例化记录。照抄不给 krepi 增加义务：没有改动的任务行，没有新增或作废编号，旧编号的去向不变，没有冻结的分母受影响，判据、验收依赖、预算与推进队列不变。下面逐处写位置、原文要点与新文要点，依据都是 ADR-0028。

### 任务行以外的文字

- [krepi 交付计划](krepi.md#仓库内部布局与拆仓触发) 拆仓触发第 5 条：原为“OD-C01 决定拆出共享形式化工具仓时”；改为不再触发，编号保留，原条件写在条内，同 [触发检查](../docs/governance/proof-development.md#触发检查) 第 8 行的写法。
- [krepi 交付计划](krepi.md#跨项目关系)“形式化工具”一条的后半：原为“kalyx 取用 krepi 的工具，方式待 OD-C01”，链接 kalyx 0.1 状态；改为 kalyx 在固定的 krepi 提交上照抄、首次照抄之后每版实例化时对照 krepi main 同步一次、版本内不再同步、镜像按摘要取自 krepi，各版的基线与做法链接 kalyx 交付计划，并写明照抄不给 krepi 增加义务：krepi 的任务行、判据、推进队列与预算不因 kalyx 改变，kalyx 不请 krepi 新增或前移任务，所同步的提交上尚未实现的门功能由 kalyx 记 OPEN；kalyx 在副本中发现的工具缺陷告知 krepi 会话，由 krepi 决定是否登记发现；krepi 的工具与镜像改动到 kalyx 下一版同步时才带入，krepi 不承担 kalyx 的兼容义务，镜像的公开与保留也不是 krepi 对 kalyx 的义务。前半（门按需求清单实现，照抄的 CAS 项目函数以 MIT 发布）不变。
- [0.1 阶段计划](krepi-0.1.md#krepi01v00-证明工程ci-门与声明) krepi/0.1/V00 一节“关闭的需求”中 DR40 一项的末句：原为“CAS 项目冻结后不再两边对照，kalyx 用 krepi 的工具与资格用例，取用方式待 OD-C01，见 ADR-0024”；改为“CAS 项目冻结后不再两边对照（ADR-0024），kalyx 在固定的 krepi 提交上照抄 krepi 的工具与资格用例，OD-C01 取照抄，见 ADR-0028”。
- [目标全集](krepi-target-scope.md#形式化工具) DR40 的后果：原为“……不另做两边对照（ADR-0024，取用方式待 OD-C01）”；括号改为“（ADR-0024）”，其后加“：kalyx 在固定的 krepi 提交上照抄，0.3 起每版实例化时同步一次，版本内不再同步（OD-C01 取照抄，ADR-0028）”，其余不变。
- [目标全集](krepi-target-scope.md#覆盖矩阵) 覆盖矩阵 DR40 行的“待决定”：原为“OD-C01（kalyx 的取用方式，ADR-0024）”；改为“—”。
- [目标全集](krepi-target-scope.md#跨项目条目) CAS 形式化工具一行：“krepi 需要的内容”列在“kalyx 用 krepi 的工具与资格用例（DR40，ADR-0024）”之后加“在固定的 krepi 提交上照抄”；“时间与决定”列原为“OD-C01（kalyx 的取用方式）”，改为“OD-C01 取照抄（ADR-0028）”。ADR-0023 的“作为参考与照抄来源”不变。
- 核对后不改：0.1 阶段计划“形式化验证里程碑”导言、[内核形式化契约](../docs/architecture/kernel-formal-verification.md)“工具版本”一段与触发检查第 8 行写的“kalyx 用 krepi 的工具与资格用例”，在照抄之下仍成立。
- 核对后不改，读法按 ADR-0028“关系”一节：[ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 决策 1 与 [ADR-0024](../docs/decisions/0024-kalyx-refoundation.md) 决策 14 的拆仓触发第 5 条（以 krepi 交付计划的条文为准）；[ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) 第 2.1 节“配置文件等 OD-C01……再加”（krepi 不为 kalyx 加配置文件，kalyx 在副本中改 `Layout` 与 kalyx 专属部分）与第 5 节风险 10（不提前，所缺门功能与分片门由 kalyx 记 OPEN）；[ADR-0025](../docs/decisions/0025-kalyx-foundation-interfaces.md) ③ 确认项 (7)、(12) 所记 krepi 会话 2026-11-06 的答复与 R4 一行的“需要 krepi 补”（同一读法，krepi 不为 kalyx 加资格用例或模型差分行）。krepi 交付计划“工具来源”一条（ADR-0023 决策 8 所列的交叠处）核对后不改。

### 待负责人决定事项的变化

- OD-C01（kalyx 的待决定事项，ADR-0024 登记在 kalyx 0.1 状态）由 ADR-0028 作出结论，取照抄，从 kalyx 0.1 状态页删去。
- OD-K11 不结案，决定前仍保持单仓：0.1 状态页 OD-K11 一行的触发条件去掉“OD-C01 决定拆出共享形式化工具仓”，写明第 5 条不再触发。

### 发现登记的改动

- KD-27 的建议归属：原为“下一个改动 kosmo 或 kalyx 仓库检查的任务（kalyx 为地基重建的第一批）”；改为 kalyx 部分由 kalyx/0.2/V00/T00 D5 处置（`receipt.rs` 改用照抄带入的 `serde_json`），kosmo 部分仍为下一个改动 kosmo 仓库检查的任务。KD-27 留在 0.1 状态页的发现登记。

## 金丝雀每周结果交 krepi/0.1/V00/T05（2026-11-08）

2026-11-08（America/Los_Angeles）：KD-41 指出 krepi/0.1/V00/T09 D5 的金丝雀在该任务关闭后每周运行，却没有任务行或规则写明由谁查看结果（[V00/T09 开工记录](../progress/history/krepi/2026-11-07-v00-t09-start.md)）。负责人 2026-11-08 决定交 krepi/0.1/V00/T05，不在触发检查表追加一行。在 krepi/0.1/V00/T05 开工之前，每周结果照常写入作业制品（保留 90 天；公开仓库 60 天没有活动时 GitHub 会停用定时运行），作业非 PASSED 即红，GitHub 把定时运行的通知发给最后改动 cron 语法的账号（是否发邮件取决于该账号的通知设置），没有人定期查看与登记；第一次定时运行在 2026-11-14 09:17 UTC（[V00/T09 关闭记录](../progress/history/krepi/2026-11-08-v00-t09-close.md)）。本节按 TS-06 登记改动的任务行。

### 改动的任务行

- krepi/0.1/V00/T05：交付物加入金丝雀每周结果的查看规则；D6 末尾加一句：写定 krepi/0.1/V00/T09 D5 的金丝雀每次运行后由谁查看、结论记在哪里、重跑由谁授权与各结论的处理（按 krepi `docs/formal-upgrade.md` 的分诊），规则写入证明驱动开发规范的“金丝雀”一条；开工前的定时运行冻结为清单，逐次补查一次，制品已过期的只记作业结论。任务未开工，没有开工记录，没有冻结的分母受影响；判据条数不变（6 条，TS-02）。验收依赖不变：新加的一句只用 krepi/0.1/V00/T09（已在依赖列，已 COMPLETE）交付的金丝雀。预算不变：这一句只改 casxi-build（规范一条、历史记录与发现登记），不增加 krepi 的 PR（TS-03 按实现仓库 krepi 的 PR 计数），也不运行完整门（金丝雀作业不计入完整门上限，见 [krepi 交付计划](krepi.md#任务行与执行)“完整门的计数”）。推进队列不变：负责人只指定归属，没有调整位次。没有新增或作废编号。

### 发现登记的改动

- KD-41 的建议归属：原为“负责人决定是否经计划变更指定（例如在触发检查表追加一行，或交 `krepi/0.1/V00/T05`）”；改为 krepi/0.1/V00/T05 D6。KD-41 留在 0.1 状态页的发现登记，由该任务的开工记录纳入。

## 0.1 计划变更（2026-11-08）

2026-11-08（America/Los_Angeles）：负责人批准一次 0.1 计划变更，处置 KD-06、KD-08、KD-23、KD-24，并在同一天决定 OD-K17–OD-K20（过程见 [计划变更记录](../progress/history/krepi/2026-11-08-plan-change.md)）。变更只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。本节按 TS-06 登记改动的任务行。改动的 9 个任务行都没有开工记录，没有冻结的分母受影响；没有新增或作废编号，判据条数与推进队列不变，旧编号的去向不变；验收依赖加两条（krepi/0.1/V03/T01 依赖 krepi/0.1/V02/T03，krepi/0.1/F03/T08 依赖 krepi/0.1/F01/T06），`scripts/check_krepi_stages.py` 报告的依赖链深仍为 17。

### 改动的任务行

- krepi/0.1/F01/T02（KD-06；OD-K04 的比较输入）：交付物加入 futex 身份、上调语义与主机链接面探测。D1 另写 futex 身份与上调语义，各 ≤3 个候选：私有与共享 futex 的键；用户 fault handler、异步上调与线程中断的投递与返回。D2 在 OD-K04 的比较输入中加入主机链接面探测：用 aarch64 裸机 newlib 与静态 glibc 两套 sysroot，分别交叉链接最小的 Lean→C 样例加 libleanrt（含 libuv、GMP 与 C++ 运行库）、最小的 MicroPython 移植与最小的 CPython 静态配置；未解析符号按提供方（libc/POSIX、pthread、C++ ABI 与异常、libuv、GMP）分组导出，每组标出目标全集中交付它的阶段；命令与结果写进历史记录，写明不作关闭证据；仓库中不新增脚本。D3 的 ADR 写定私有与共享 futex 的键与上调语义。“不含”加 Pi 5 上的 syscall 与 RSS 测量（目标全集 0.2「并行作业，Python 与 Lean 首样例」）与在设备上构建 Lake 工程（目标全集 0.4「Lean 与形式化工作台」）。预算由 M ≤3 PR（casxi-build ≤2 个、krepi 1 个）改为 M ≤4 PR（casxi-build ≤3 个、krepi 1 个）。判据仍为 5 条（扩写 D1、D2、D3，不新增判据），依赖不变。
- krepi/0.1/F03/T05（KD-23）：D5 在计时器策略之后并列加两个负例：EL0 访问 PMU 寄存器被陷入（1 例），EL0 访问调试通信寄存器被陷入（1 例），依据 [ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md) 决策 4。判据条数、依赖与预算不变。
- krepi/0.1/F03/T08（KD-08）：验收依赖加 krepi/0.1/F01/T06。共用判据 CT 要求契约任务依赖它，原来只经 krepi/0.1/F03/T07 间接依赖。krepi/0.1/F01/T06 已 COMPLETE（队列第 6 位，属 `v0.1.0-dev.1`），推进队列、检查点的划分与链深都不受影响。交付物、判据与预算不变。
- krepi/0.1/V02/T03：D2 的对照由 17 行改为 18 行，加入 krepi/0.1/V03/T01；D3 的计划变更合入期限加“krepi/0.1/V03/T01 开工之前”。这个期限与 krepi/0.1/V03/T01 新加的验收依赖并存：依赖要求本任务先关闭，期限要求负责人决定之后的计划变更在那之前合入；krepi/0.1/V05/T00、krepi/0.1/V06/T00、krepi/0.1/V07/T00 原来也同时在两处。依赖与预算不变。
- krepi/0.1/V03/T01（KD-24）：验收依赖加 krepi/0.1/V02/T03；队列中它在第 35 位、本任务在第 40 位，同属 `v0.1.0-dev.2`。预算由 M ≤2 PR（陈述 PR 1 个，证明与登记 PR 1 个）改为 M ≤3 PR（另加 ADR-0022 通道 (b) 的改写 PR ≤1 个）；完整门 ≤2 次与陈述审查 ≤3 轮不变。判据不变。
- krepi/0.1/F04/T07：D1 加一句：R02 仍锁定为 `v0.1.0`；开工时 kalyx 已有 `v0.3.0` 标签时，用同一个 worker crate 与同一份 R02 算例清单在 `v0.3.0` 上再测一次各 PT_LOAD 段与 TLS、堆峰值与栈峰值、启动包总量，配置值取两次实测中的较大者乘以余量，两组数值都写入开工记录；还没有该标签时，开工记录写明为它预留的增长假设。krepi/0.1/F06/T01 D1 不改。判据条数、依赖与预算不变。
- krepi/0.1/F00/T04（OD-K19）：D1 写明 krepi-hil 的建库已由负责人 2026-11-08 授权（TS-11）；D4 的“需要新增测量硬件时按 TS-07 第 8 项停止”改为 D4 所需测量硬件的采购已由负责人 2026-11-08 授权（TS-11），不按 TS-07 第 8 项停止。判据条数、依赖与预算不变。
- krepi/0.1/V00/T10（OD-K18）：D1 可信基清单的 `native_decide` 类由“预期为 0”改为：0.1 的目标证明可以使用 `bv_tac` 与 `bv_mod_size` 引理（负责人 2026-11-08 决定）；KD-38 所列的 Aeneas 库 6 条原生判定公理（5 个 `bv_mod_size` 引理各 1 条，库内 1 个测试 1 条）由第一个用到 `bv_tac` 或 `bv_mod_size` 引理的目标在它的登记 PR 中写进 `tcb.json`，该 PR 带 `spec` 标签，按 [ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) G-47 审查；本判据不另登记，只冻结它们在本类中的分类；其余预期为 0。判据条数、依赖与预算不变。
- krepi/0.1/V00/T04（OD-K18）：D3 的 12 类中 `native_decide` 类与 krepi/0.1/V00/T10 D1 一致，6 条之外预期为 0。判据条数、依赖与预算不变。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md#版本检查点) `v0.1.0-dev.2` 一行的“检查点门之外的要求”：加一项复核：负责人按 kalyx 0.3 的进度与 ADR-0024 的复核条件，判断是否把 krepi/0.1/F06/T01 尚未完成的前置提到属于后续检查点、不是它祖先的 8 个精化与组合行之前（krepi/0.1/V05/T01、krepi/0.1/V06/T01、krepi/0.1/V07/T01、krepi/0.1/V06/T02、krepi/0.1/V09/T01、krepi/0.1/V10/T01、krepi/0.1/V11/T01、krepi/0.1/V08/T01；krepi/0.1/V03/T01 与 krepi/0.1/V04/T01 属本检查点），写明取舍；复核在写该检查点的检查点记录时完成，结论记入该记录；改动队列另做计划变更。
- [0.1 阶段计划](krepi-0.1.md#依赖)“依赖”一节：krepi/0.1/V02/T03 一条的验收依赖它的任务加 krepi/0.1/V03/T01。最长依赖链一句：原为“共 18 级：krepi/0.1/V00/T00 → …”，链头已 COMPLETE；改为 17 级，写明这是本次变更时 `scripts/check_krepi_stages.py` 算出的值，并给出一条从 krepi/0.1/F02/T04 开头的链。
- [0.1 阶段计划](krepi-0.1.md#krepi01f01-架构与安全基线决策) F01 节导言“提案交付后停在 ADR 判据”一句的括号：加状态仍为 IN PROGRESS、占住活动位，指向“条文对应”（OD-K20）。
- [krepi 交付计划](krepi.md#任务行与执行)“条文对应”：加 TS-07 第 8 项的读法，并写明它与 [ADR-0016](../docs/decisions/0016-system-task-scoping.md) 决策 6 对 System 的读法（“按 TS-07 第 8 项停止并记 BLOCKED”）不同，krepi 以该条为准；“预算”一条的停止条件加“决策任务在 ADR 判据上等负责人决定时除外，见下文‘条文对应’”（OD-K20）。[任务边界与防扩张规则](../docs/governance/task-scoping.md) 首段列出 krepi 读法的一句加 TS-07 第 8 项，指向同一条文对应，并写明它在 krepi 中优先于 TS-07 的总述（该页“规则冲突时以本页为准”，不加这句时总述的“记为 BLOCKED”会压过条文对应）。“工作量校准”：依赖 krepi/0.1/V02/T03 的行加上下文校验的精化行 krepi/0.1/V03/T01。“证明的校验阶梯”中“每次门运行”一条的公理白名单：目标定理的放行加“以及 `verification/tcb.json` 登记的项（ADR-0023 G-22）”，与 G-22 的放行集合一致（OD-K18）；“合并前的硬门”中 comparator 的 `permitted_axioms` 由“等于白名单”改为等于上一条所列的该目标放行集合，`tcb.json` 登记的项在内（ADR-0023 G-25）。
- [目标全集](krepi-target-scope.md#02-前复核的已定输入负责人-2026-11-08)：在“阶段划分的取舍”之后新增“0.2 前复核的已定输入（负责人 2026-11-08）”一节，共六项，涉及的条目与覆盖矩阵由 0.2 前复核的 ADR 改写，本次不改；其中第六项写明 0.2「证明：SMP 原语与并发后端」的后端选型安排不变，仍由 0.2 的负责人 ADR 选定。“从全集到里程碑”第 5 项在同一行末尾加指向该节的链接；“架构决策在 0.1”一句加“其中 futex 身份（私有与共享 futex 的键）与上调语义（用户 fault handler、异步上调与线程中断的投递与返回）由 krepi/0.1/F01/T02 的 ADR 写定”（KD-06）；与此一致，0.2 的“来自 0.1 的决策前提”一条加“krepi/0.1/F01/T02（futex 身份与上调语义）”，0.2「线程、等待、上调与用户拷贝」的前提一栏加“krepi/0.1/F01/T02 的 ADR（futex 身份与上调语义）”（KD-06）。新节放在第 361 行之后，其余改动都在原行内，状态页发现登记引用的目标全集行号不变。
- [内核形式化契约](../docs/architecture/kernel-formal-verification.md) 校验阶梯第 4 项与可信基表 `native_decide` 类一行：与 krepi/0.1/V00/T10 D1 一致，写明 0.1 的目标证明可以使用 `bv_tac` 与 `bv_mod_size` 引理、6 条公理的构成、由第一个用到 `bv_tac` 或 `bv_mod_size` 引理的目标登记、krepi/0.1/V00/T10 D1 冻结分类（OD-K18）。校验阶梯第 2 项的放行加“以及 `verification/tcb.json` 登记的项（ADR-0023 G-22）”；第 5 项的 `permitted_axioms` 由“等于白名单”改为“等于该目标的放行集合（第 2 项，ADR-0023 G-22）”（OD-K18）。
- 0.1 状态页：krepi/0.1/F00/T04 与 krepi/0.1/V02/T03 的说明、“下一步”第 3 项的范围与预算、OD-K08 一行与待负责人决定的导言（OD-K17–OD-K20 的去处；决策任务等待 ADR 时的状态，指向“条文对应”）。

### 待负责人决定事项的变化

- OD-K17–OD-K20 登记时即由负责人作出决定，不进 0.1 状态页的表，内容见 [计划变更记录](../progress/history/krepi/2026-11-08-plan-change.md#待负责人决定的变化)：OD-K17 comparator 的回退（KD-39），OD-K18 `bv_tac` 与原生判定公理（KD-38），OD-K19 krepi/0.1/F00/T04 的建库与采购授权，OD-K20 决策任务等待 ADR 时的状态。
- OD-K08 补期限：最迟在 krepi/0.1/F04/T04（队列第 72 位）开工之前决定；事项、涉及任务与决定前的处理不变。

### 发现登记的改动

- KD-06、KD-08、KD-23、KD-24：随本节的任务行改写处置（KD-06 由 krepi/0.1/F01/T02 与目标全集“架构决策在 0.1”一句及 0.2 的两处前提，KD-08 由 krepi/0.1/F03/T08 的依赖列，KD-23 由 krepi/0.1/F03/T05，KD-24 由 krepi/0.1/V03/T01），从 0.1 状态页的发现登记删去，编号不复用。
- KD-38 的建议归属：原为“krepi/0.1/V00/T10（`tcb.json` 的分类）”；改为负责人 2026-11-08 的决定（OD-K18）：0.1 的目标证明可以用 `bv_tac` 与 `bv_mod_size` 引理，第一个用到它们的目标在登记 PR 中把这 6 条写进 `tcb.json`（带 `spec` 标签，按 ADR-0023 G-47 审查），krepi/0.1/V00/T10 D1 只冻结它们的分类。发现一栏的“`bv_tac` 背后的 5 个 `bv_mod_size` 引理与 1 个测试”同时改为 5 个 `bv_mod_size` 引理各 1 条（`bv_tac` 经化简集合用到这些引理）、库内 1 个测试（`StepArraySpec` 的 `const_array_spec`）1 条：测试的那一条与 `bv_tac` 无关。KD-38 留在 0.1 状态页的发现登记。
- KD-39 的建议归属：原为“负责人 2026-11-07 决定（D5）：交 krepi/0.1/V00/T05 D1 验证并接入（与 KD-28 一并）；仍不能运行时交负责人在 runner 上直接运行与经 ADR 去掉 comparator 硬门之间决定”；改为“负责人 2026-11-07 决定（D5）：交 krepi/0.1/V00/T05 D1 验证并接入（与 KD-28 一并）；回退由负责人 2026-11-08 决定（OD-K17）：自 krepi/0.1/V00/T05 起先按上述推断接入（只对 comparator 的容器放开 seccomp 与 AppArmor，加 `--tmpfs /run/user`，runner 的 `kernel.apparmor_restrict_unprivileged_userns` 设为 0），仍不成时用 `--solution-from-export` 把构建与判定分开”。KD-39 留在 0.1 状态页的发现登记。

## 文字修正（2026-11-08）

负责人 2026-11-08 批准按路线图复核第 7 节修正过时与矛盾的文字，不改任何任务行、判据、依赖或推进队列。

- [CAS 与系统协同设计](../docs/architecture/cas-system-codesign.md#传输数值与增量计算) 把写时复制移出“仅在证明瓶颈和收益后提出单独变更”的清单，改为指向 ADR-0021 的 VM-1 与目标全集 0.2「内存对象 v2」。这处理了发现 KD-20，该行已从状态页的发现登记删去，编号不复用。
- [接口清单](../docs/architecture/interfaces.md) 改为指向两份目标全集的接口落点，写明表中的 system/…、cas/… 编号是归档编号；IF-03 的参与方改为 ui / cas（krepi 侧没有独立责任）；“尚待决策”表删去已取消的 system/M07/T00 登记簿。
- [krepi 0.1 状态](../progress/projects/krepi-0.1.md) 导言中“三个仓库都还没有 CI”一句改为 CI 与规则集自 `krepi/0.1/F00/T02` 起建立。
- [路线图](roadmap.md) R04 行注明 CAS 锁定的 kalyx 标签不早于 `v0.3.0`；[kalyx 目标全集](kalyx-target-scope.md) 0.7 前提中的“金融应用”改为“金融交互的负责组件（在 0.7 实例化前确定）”，只改措辞，不改范围。

## 补登 krepi/0.1/F00/T08：Actions 设置收紧（2026-11-08）

2026-11-08（America/Los_Angeles）：krepi/0.1/F00/T06 开工时，负责人授权收紧 krepi、kosmo、kalyx 与组织 `casxi-lab` 的 Actions 设置（KD-26 的设置部分），见该任务 [开工记录](../progress/history/krepi/2026-11-08-f00-t06-start.md) 的“开工时的决定（2026-11-08）”第 5 项。这项工作不在任何任务行内；按 TS-17，这条临时指令同日补登为 S 级任务行 krepi/0.1/F00/T08，在 krepi/0.1/F00/T06 关闭后执行。补登与 krepi/0.1/F00/T06 的开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算。本节按 TS-06 登记新增的编号与随之改动的文字：没有改动的任务行，没有作废编号，旧编号的去向不变；没有冻结的分母受影响，krepi/0.1/F00/T06 的判据、分母与预算不变。变更后 0.1 有 19 个里程碑、84 个任务行；推进队列在第 12 位插入 krepi/0.1/F00/T08，原第 12–83 位顺延为第 13–84 位。它紧接在依赖 krepi/0.1/F00/T06 之后（负责人指示排在该任务之后）；在 krepi/0.1/F00/T06 关闭前它的依赖未满足，不占活动位（TS-17），顺延的 krepi/0.1/F02/T00、krepi/0.1/F01/T02（第 13、14 位）仍在活动位。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/F00/T08 | 新增（负责人 2026-11-08 的临时指令，TS-17）；接收 KD-26 的设置部分（三仓的 `allowed_actions`、`sha_pinning_required` 与组织的自托管 runner 策略），这一部分原指向 krepi/0.1/F00/T06 的开工记录 | krepi、kosmo、kalyx 的 `sha_pinning_required` 设为 true、`allowed_actions` 设为只允许 GitHub 自有的 action，组织的自托管 runner 策略设为 `enabled_repositories: none`，改前改后回读；改后第一次 CodeQL 默认设置运行失败时恢复该仓的 SHA 钉住并登记发现。验收依赖 krepi/0.1/F00/T06；推进队列第 12 位，属 `v0.1.0-dev.1`；预算 S，设置改动合计按 1 个 PR 计 |

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：krepi/0.1/F00 的里程碑行（成果加“三仓与组织的 Actions 设置收紧”，关闭条件改为 9 个任务）、节导言（加同一项）与退出条件（9 个任务）；F00 任务表中 krepi/0.1/F00/T08 一行排在 krepi/0.1/F00/T06 之后；版本检查点表：`v0.1.0-dev.1` 的任务列改为 krepi/0.1/F00/T00–krepi/0.1/F00/T08，共 25 项，位次 #1–#16、#21–#28、#32，`v0.1.0-dev.2` 为 #17–#20、#33–#44，`v0.1.0-dev.3` 为 #45–#55，`v0.1.0-dev.4` 为 #56–#70，`v0.1.0` 为 #29–#31、#71–#84；推进队列第 12 位的插入。
- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/F00 的里程碑行与 krepi/0.1/F00/T08 的状态行（PLANNED）；原第 12 位起各行的“队列第 n 位”加一，OD-K08 一行中 krepi/0.1/F04/T04 的位次改为第 73 位；“下一步”加入 krepi/0.1/F00/T08，其后各项的位次加一；发现登记中引用 0.1 阶段计划第 228 行以下行号的 KD-03、KD-07、KD-13、KD-46 随插入的一行加一。
- 依赖与预算：验收依赖加 1 条（krepi/0.1/F00/T08 依赖 krepi/0.1/F00/T06），`scripts/check_krepi_stages.py` 报告的依赖链深仍为 17；PR 预算上限合计由 299 加到 300（算法同 [0.1 计划变更记录](../progress/history/krepi/2026-11-08-plan-change.md#前后对比)）。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的队列位次各加一（krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 为第 74、78、79 位）；[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md) 决策 10、13 与 [kalyx 0.1 阶段计划](kalyx-0.1.md)、[kalyx 0.1 状态](../progress/projects/kalyx-0.1.md) 中的位次是当时的记录，不改；其余 ADR 与提案按各自基线写的位次同样不改。
- 本页“说明”一节中“krepi 编号的变更”一条。

### 发现登记的改动

- KD-26 的建议归属：原为“krepi/0.1/F00/T06（CI 运行策略）开工记录”；改为设置部分归 krepi/0.1/F00/T08，自托管 runner 用量的检测与 CodeQL 动态 workflow 的例外由 krepi/0.1/F00/T06 的开工记录纳入、关闭时处置。KD-26 留在 0.1 状态页的发现登记。

## krepi/0.1/F02/T00 开工时的计划变更（2026-11-08）

2026-11-08（America/Los_Angeles）：负责人在 krepi/0.1/F02/T00 开工前对开工记录草稿所留的五个问题作出决定（[开工记录](../progress/history/krepi/2026-11-08-f02-t00-start.md#开工时的决定2026-11-08)），其中第 2 项（legacy `src/drivers/pl011` 的归属）与第 4 项（功能文档）改写任务行，按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。没有新增或作废编号，旧编号的去向不变；两行的判据条数（各 6 条，TS-02）、验收依赖、预算与推进队列都不变。

### 改动的任务行

- krepi/0.1/F02/T00（第 2、4 项）：交付物末尾加“`platform` 区域的一份功能文档（QEMU virt 启动、控制台与异常报告，ID 与范围写入开工记录）”。D1 的搬运区域去掉 `src/drivers/pl011`，并写明它归 krepi/0.1/F04/T06 D2；D1 加一句：移植记录的 `features` 与内核源文件的 `Feature:` 行写本任务功能文档的 ID。D6 的建立对象加该功能文档，`requirements.md` 的 `features` 写它的 ID。功能文档、`Feature:` 行与 `features` 字段并入 D1、D6，不新增判据；ID 与范围在开工记录写定（`krepi.platform.qemu-virt-boot`）。冻结的 D1 清单为 12 项 1,142 行（按原任务行为 14 项 1,293 行），带来的 legacy 主机测试为 3 个（原为 7 个）；移出的 `src/drivers/pl011/mod.rs`（64 行）与 `src/drivers/pl011/tests.rs`（87 行，4 个主机测试）去向 krepi/0.1/F04/T06 D2。依据：legacy 中它的两个使用者是 EL0 UART 服务（`src/root/uart/main.rs`）与 EL1 设备授权传输层的 `permits`（`src/user/services/io/mod.rs:17`、`:261`），本任务的启动控制台不用它；负责人 2026-11-05 的指示是不建没有使用者的代码（这条指示尚未写入 casxi-build 的规则页：2026-11-05 的对照只记了宿主工具用 crate 一项，同日 krepi/0.1/F00/T03 开工后的计划变更只在 `sha1`、`sha512` 一处写“没有调用者，不引入”；本次由负责人 2026-11-08 的决定第 2 项直接采用）。krepi 约定要求功能文档随首个提供该功能的变更写出、源文件带 `Feature:` 行（krepi `docs/conventions/documentation.md:21–24`、`:101–105`，`porting.md:123–124`），原任务行没有功能文档。依赖不变；预算不变（M，≤4 PR），功能文档并入原有的批次。
- krepi/0.1/F04/T06（第 2 项）：交付物中“从 legacy 搬运的 `src/drivers/virtio` 驱动库（附移植记录）”改为“从 legacy 搬运的 `src/drivers/virtio` 驱动库和 `src/drivers/pl011` 寄存器协议（各附移植记录）”。D2 末尾加一句：legacy `src/drivers/pl011`（2 个文件，4 个主机测试）由本判据搬运，附移植记录，主机测试的期望值不变；落点（内核工作区或用户态工作区）按选定的授权方式写入开工记录。依据：本行 D2 的 MMIO 授权与 QEMU 上的 PL011 租用是它在 krepi 中的首个使用者；授权方式由 krepi/0.1/F01/T03 的 ADR 在映射页与逐寄存器中介之间选定（已在本行依赖列），只有后者在 EL1 需要 `permits`，而 krepi 的用户态 crate 只经 ABI crate 依赖内核工作区，所以落点等授权方式选定后再定。任务未开工，没有开工记录，没有冻结的分母受影响；判据仍为 6 条，依赖不变，预算不变（M，≤4 PR：151 行与 4 个主机测试并入 D2 的批次）。推进队列中本行（第 67 位）在 krepi/0.1/F04/T01（第 68 位，UART 服务）之前，后者的 EL0 驱动经本行授权访问设备，次序不变。

### 任务行以外的文字

- 核对后不改：0.1 计划 F02 节导言、F04 节“关闭的需求”中 IF-19 一项、组件表中“启动原语、Pi 5 平台”一行（`casxi-build@92a4736e:plans/krepi-0.1.md:566`），目标全集「设备权限、输入与显示」（`casxi-build@92a4736e:plans/krepi-target-scope.md:285`）中 PL011 的写法，以及 krepi 交付计划中功能文档的位置一行（`casxi-build@92a4736e:plans/krepi.md:160`），在本次改动之下仍成立。

### 发现登记的改动

- KD-53 新登记：0.1 其后提供功能的实现行的任务行仍没有功能文档，建议负责人在 krepi/0.1/F02/T01 开工之前经计划变更写明，或改写 krepi 约定中功能文档的起点。同一 PR 随开工记录登记的 KD-50–KD-52、KD-54、KD-55 与本节的任务行改动无关。

## casxi-build 的 PR 不计预算（2026-11-08）

2026-11-08（America/Los_Angeles）：负责人决定，krepi 任务的预算只计实现仓库的 PR，casxi-build 的 PR（比较提案、ADR、开工记录、批次与历史记录、状态行）都不计；只在 casxi-build 交付的任务改为在预算列写批次上限，每批对应一个 casxi-build PR，用尽按 TS-07 停止；“连续 2 批没有勾选判据”的停止条件不变。[krepi 交付计划](krepi.md#任务行与执行)“预算”一条与“条文对应”中 TS-03 一项随之改写（TS-03 的末句在 krepi 中不适用）；[任务边界与防扩张规则](../docs/governance/task-scoping.md) 首段照 TS-07 第 8 项的先例加一句：这一读法在 krepi 中优先于 TS-03 的末句。kalyx 交付计划的“预算”与“条文对应”两条另写，仍按 TS-03，不受影响。本节按 TS-06 登记改动的任务行。

### 改动的任务行

只改预算列，交付物、判据、验收依赖与推进队列不变；没有新增或作废编号。已 COMPLETE 的 krepi/0.1/F01/T00、krepi/0.1/F01/T01 与 krepi/0.1/F01/T06 按 TS-05 不改。

- krepi/0.1/F01/T02：原为“M；≤4 PR（casxi-build ≤3 个、krepi 1 个）”，改为“S；krepi 1 个 PR（casxi-build 的提案、探测记录与 ADR 不计）”。开工记录尚未合并，按本节写预算。
- krepi/0.1/F01/T03、krepi/0.1/F01/T04、krepi/0.1/F01/T05：原为“M；≤2 PR（casxi-build 1 个、krepi 1 个）”，改为“S；krepi 1 个 PR（casxi-build 的提案与 ADR 不计）”。
- krepi/0.1/F01/T07：原为“M；≤3 PR（casxi-build）”，改为“M；≤3 批（casxi-build，每批 1 个 PR，不计 PR 预算）”。
- krepi/0.1/V02/T03：原为“S；1 PR（casxi-build）”，改为“S；1 批（casxi-build，每批 1 个 PR，不计 PR 预算）”。
- krepi/0.1/F03/T11：原为“L；≤8 PR（每个条目 ≤4）”，改为“L；≤8 个实现仓库 PR（每个条目 ≤4；casxi-build 的重设计提案不计）”。

PR 预算上限合计（各任务行预算列的上限相加，算法同 [0.1 计划变更记录](../progress/history/krepi/2026-11-08-plan-change.md#前后对比)）由 300 减为 290：krepi/0.1/F01/T02 减 3，krepi/0.1/F01/T03、krepi/0.1/F01/T04、krepi/0.1/F01/T05 各减 1，krepi/0.1/F01/T07 的 3 与 krepi/0.1/V02/T03 的 1 改为批次，不再计入。

### 任务行以外的文字

- [0.1 状态页](../progress/projects/krepi-0.1.md#下一步)“下一步”中 krepi/0.1/F01/T02 与 krepi/0.1/F01/T03 两项的预算。
- [任务边界与防扩张规则](../docs/governance/task-scoping.md) 首段：加 krepi 对 TS-03 末句的读法优先一句。

## 随硬件线启动的计划变更（2026-11-08）

2026-11-08（America/Los_Angeles）：负责人决定现在启动硬件线，为电气 kyma 与结构 kyto 立项，并以方案 B（去掉排期目标）结案 OD-K03（[ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md)，过程见 [立项记录](../progress/history/kyma/2026-11-08-founding.md)）；其中前移 krepi/0.1/F01/T04 一项在 kosmo 立项时登记为 OD-U02（[ADR-0030](../docs/decisions/0030-kosmo-project.md) 决策 10），由本节执行。变更与 ADR-0031 在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算。本节按 TS-06 登记对 krepi 0.1 的改动：改动的两个任务行都没有开工记录，没有冻结的分母受影响；没有新增或作废编号，判据条数、验收依赖与预算不变，旧编号的去向不变；两个任务没有验收依赖，也没有任何任务依赖它们或在“不含”列指向它们，`scripts/check_krepi_stages.py` 报告的依赖链深仍为 17，跨里程碑移交最多仍为 3。

### 改动的任务行

- krepi/0.1/F01/T04 D3：原为“产品屏与键盘的器件参数标为待 R04 选型（OD-K03），提案只写接口假设”；改为产品屏与键盘只写接口假设（显示接口的种类与驱动路径，键盘到 Pi 5 的输入路径），作为 kyma 选型的前提；开工记录冻结时 kyma/0.1/F00/T00、kyma/0.1/F00/T01 的提案已合入的，其候选的接口列为比较输入；本任务不选器件，器件参数以 kyma 的选型 ADR 为准。D6 不改：写进 krepi 文档的规则按 [krepi 交付计划](krepi.md#项目边界)“文档语言与角度”一条，kyma、kyto 私有期间不写它们的链接与路径。
- krepi/0.1/F01/T05 D3：原为“依赖具体器件的参数标为待 R05 选型（OD-K03）”；改为取自 kyma 的电源选型 ADR（kyma/0.1/F00/T02），开工记录冻结时该 ADR 尚未合入的，参数标为待选型。交付物中“器件细节待 R05 选型”一句不改，D6 同上。

### 推进队列的改动

- 规则（负责人已定）：krepi/0.1/F01/T04 移到 krepi/0.1/V00/T05 之后紧接的位置；原来排在两者之间的条目各顺延 1 位；krepi/0.1/F01/T05 及其后的条目不动。按条目重算的结果（main@`864a4a6` 的读数；此前在 `8e60d59` 上的读数相同，其间的 PR #255 没有改动推进队列）：krepi/0.1/F01/T04 由第 83 位移到第 25 位，原第 25–82 位顺延为第 26–83 位，krepi/0.1/F01/T05 仍为第 84 位，共 59 个条目的位次改变；第 1–24 位与第 84 位不变。
- [0.1 阶段计划](krepi-0.1.md#版本检查点) 检查点表的“队列位次”一列：krepi/0.1/F01/T04 仍属 `v0.1.0`（负责人已定），检查点的划分不变，只改位次：`v0.1.0-dev.1` 由 #1–#16、#21–#28、#32 改为 #1–#16、#21–#24、#26–#29、#33；`v0.1.0-dev.2` 由 #17–#20、#33–#44 改为 #17–#20、#34–#45；`v0.1.0-dev.3` 由 #45–#55 改为 #46–#56；`v0.1.0-dev.4` 由 #56–#70 改为 #57–#71；`v0.1.0` 由 #29–#31、#71–#84 改为 #25、#30–#32、#72–#84。各检查点的任务与项数不变；krepi/0.1/F01/T04 没有依赖，三条检查点规则照旧成立。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md#推进队列) 推进队列导言“排序按规格先行……”一段末尾加一句：krepi/0.1/F01/T04 排在 dev.1 的工具链条目 krepi/0.1/V00/T06、krepi/0.1/V00/T07、krepi/0.1/V00/T05 之后，为 kyma 的产品屏与键盘选型提供接口假设。
- [0.1 状态](../progress/projects/krepi-0.1.md)：位次改变的 59 个状态行的“队列第 n 位”；krepi/0.1/F01/T04 与 krepi/0.1/F01/T05 的说明（原为“器件参数待 OD-K03”）；OD-K08 一行中 krepi/0.1/F04/T04 的位次改为第 74 位；待负责人决定的导言加 OD-K03 的结案一句。“下一步”的五项都在第 24 位之前，不改；krepi/0.1/F01/T04 之前的第 11–24 位中有 14 个未关闭的条目，它暂不进“下一步”。
- [目标全集](krepi-target-scope.md)（护栏 1，与 ADR-0031 同一提交）：
  - 能力表中 CAP-15、CAP-16、CAP-18 的“不归 krepi 的部分”：casxi-hardware 改为 kyma，casxi-mechanical 改为 kyto。
  - 0.2「设备权限、输入与显示」：内容中“产品屏与产品键盘驱动（R04 器件选型后）”改为“实例化条件见本行‘前提与待决定’”，末尾加 HIL 的输入注入与显示采集（方法 (a)，ADR-0031 决策 11）；覆盖需求加 IF-20（输入→呈现的关联追踪）；承接的旧任务一栏的新增部分加 HIL；前提中的“OD-K03（器件选型时间，决定产品屏与键盘何时实例化）”改为产品屏与键盘驱动的实例化条件（0.2 实例化时 kyma 选定的样件已在实验台上，否则后移到 0.3「产品屏与键盘驱动」）与注入器、采集设备的采购授权。
  - 0.2「R04 交互闭环」的前提加「设备权限、输入与显示」的 HIL 输入注入与显示采集；内容不改。“0.2 前复核的已定输入”一节不改。
  - 0.3 新增条目「产品屏与键盘驱动」，放在「电源、热与生命周期设备」之后：0.2 实例化时样件不在实验台上而后移的产品屏与产品键盘驱动，只在 0.2 没有实例化它们时实例化。
  - 0.3「电源、热与生命周期设备」的前提“OD-K03（R05 器件选型）”改为 kyma 的电源选型 ADR（kyma/0.1/F00/T02）；0.3「多核收益与满载交互」的前提加四核满载下 GUI 输入→呈现与取消→终态测量的证据路径（0.2 的 HIL 通道）；0.3「整机验收」的前提中 casxi-hardware、casxi-mechanical 改为 kyma、kyto；0.5「采集、外设控制与小组件」的前提“采集器件选型（OD-K03）”改为 kyma 目标全集「采集与扩展器件」。
  - 覆盖矩阵：CAP-15、CAP-16、CAP-18、整机流程 3、IF-04、IF-05、IF-07、IF-08 的“待决定”去掉 OD-K03，改为 kyma 的选型 ADR 或“kyma，未排期”；IF-04、IF-05 的 0.2–0.5 落点加 0.3「产品屏与键盘驱动」（后移时）与 0.2 的 HIL 部分；IF-09 的状态改为“跨项目（kyma、kyto，ADR-0031）”；IF-20 的 0.2–0.5 落点加 0.2「设备权限、输入与显示」（HIL 时间戳）与 0.3 的证据路径。
  - 跨项目条目：导言末句改为硬件由 kyma 与 kyto 承担、两仓在 ADR-0031 合入之后建立；硬件六行的项目改为 kyma、kyto，“时间与决定”中的 OD-K03 改为 kyma 的选型 ADR、kyto 的形态 ADR 或“kyma，未排期”。
  - 核对后不改：IF 表中 IF-04、IF-05 的“待器件选型”与各接口的参与角色名。
- [krepi 交付计划](krepi.md)：“文档语言与角度”的仓库列举加 kyma、kyto，并写明 kamp、krino、kyklo、kyma、kyto 转公开之前的称呼（公开仓库可以写产品名，不写链接与 `casxi-lab/` 路径，负责人 2026-11-08 决定 A5 取 (c)）；“其他产品名与仓库”一条中 casxi-hardware、casxi-mechanical 的建仓时间一句改为 kyma、kyto 按 ADR-0031 立项建仓。
- 核对后不改：本页第 200、333、339 行的对照（system/M16/T06 的器件随 OD-K03，原 OD-22、OD-28 并入 OD-K03）是当时的去向。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的位次：krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 由第 74、78、79 位改为第 75、79、80 位。已关闭的 [kalyx 0.1 阶段计划](kalyx-0.1.md) 与 [kalyx 0.1 状态](../progress/projects/kalyx-0.1.md) 中的位次是 0.1 期间的读数，不改（推荐默认）；ADR、提案与历史记录中的位次只指当时，也不改。
- [kosmo 目标全集](kosmo-target-scope.md) 与 [kosmo 0.1 状态](../progress/projects/kosmo-0.1.md)：OD-U02 写明已由本节执行；「设备平台适配」的前提“产品屏与键盘选型（OD-K03）”改为 kyma/0.1/F00/T00、kyma/0.1/F00/T01。kosmo 的任务、判据与推进队列不变。

### 待负责人决定事项的变化

- OD-K03（R04、R05 器件选型的时间与硬件仓库的建立）由 ADR-0031 作出结论：取复核方案 B 而去掉其排期目标；R04 收据仍用开发显示与登记型号的 USB 键盘；产品屏与键盘驱动只在 0.2 实例化时样件已在实验台上才进 0.2，否则进 0.3「产品屏与键盘驱动」；kyma、kyto 立项并在 ADR-0031 合入之后建仓。该行从 0.1 状态页删去，原文照录在立项记录。

### 发现登记的改动

- KD-42 的发现加入将照抄 kamp 钩子的 kyma、kyto，建议归属由“七个仓库的钩子一起改”改为“九个仓库的钩子一起改”；两仓建仓时不单独修。KD-42 留在 0.1 状态页的发现登记。
- KD-53 中“按队列首个为第 27 位的 krepi/0.1/F02/T01”随顺延改为第 28 位，其余不变。
- 目标全集 0.3 新增的一行使其后各行下移 1 行，发现登记中指向这些行的行号随之加 1：KD-02 的 `:310` 改为 `:311`，KD-57 的 `:323`、`:328`、`:429` 改为 `:324`、`:329`、`:430`，KD-58 的 `:328`、`:345` 改为 `:329`、`:346`，KD-62 的 `:361` 改为 `:362`；所指的内容与各条的其余文字不变。

## krepi/0.1/F00/T06 与 krepi/0.1/F02/T00 批 1 期间的计划变更（2026-11-08）

2026-11-08（America/Los_Angeles）：负责人审阅两个任务批 1 的 krepi PR（#21、#22）时提出的事项中，有两项超出任务行，负责人决定以计划变更纳入。本节按 TS-06 登记改动的任务行。两个任务都已开工，冻结的分母随之扩大（TS-06）：krepi/0.1/F00/T06 D1 加检查项 1 个与负例 1 个（负例由 2 个变为 3 个），krepi/0.1/F02/T00 要改的 krepi 已有文字加 3 处。判据条数（各 6 条，TS-02）、验收依赖、预算与推进队列不变；没有新增或作废编号。

### 改动的任务行

- krepi/0.1/F00/T06：交付物的“`cargo xtask check` 的分线与停止”后加“（含内核目标的 Clippy）”；D1 加一点：Clippy 另对内核工作区按 `aarch64-unknown-none-softfloat` 目标运行（`-D warnings`），覆盖只为该目标编译的模块，1 个负例。起因是 krepi/0.1/F02/T00 批 1：只为裸机目标编译的模块（含该批全部 12 个 `unsafe` 块）不被 `cargo xtask check` 的 clippy 与 test 覆盖，该批两个内核 crate（`kernel/arch`、`kernel/qemu-virt`）的清单设的 `clippy::undocumented_unsafe_blocks = "deny"` 在 CI 中对它们不生效。负责人选择交给本任务，而不是登记为发现留给下一个改动 `xtask/src/check.rs` 的任务。开工记录追加[开工后的计划变更](../progress/history/krepi/2026-11-08-f00-t06-start.md#开工后的计划变更2026-11-08)。
- krepi/0.1/F02/T00：交付物加“证明门文档中提取三元组的说法”；D6 加一点：同一 PR 把 krepi `verification/extraction.toml` 与 `docs/formal-verification.md` 中把 `aarch64-unknown-none` 称作生产内核三元组的说法改写为证明门的提取三元组，（`xtask/src/formal/extract.rs` 中 `Kernel` 的文档注释同改）写明与镜像构建目标 `aarch64-unknown-none-softfloat` 不同的理由，门的判定不改。负责人选择在本任务批 1 的 PR 中改写，不另登记发现。开工记录追加[开工后的计划变更](../progress/history/krepi/2026-11-08-f02-t00-start.md#开工后的计划变更2026-11-08)。

## 内核工作区 crate 布局的计划变更（2026-11-08）

2026-11-08（America/Los_Angeles）：负责人在 crate 布局的调研之后决定内核工作区的划分（[ADR-0032](../docs/decisions/0032-krepi-kernel-crate-layout.md) 决定 1–7）：可证明核心 `krepi-kernel` 是 `kernel/` 的根包（`kernel/src/`），板放在 `kernel/boards/<板>`，`kernel/arch` 保持一级并放各板共用的 GICv2 与通用计时器，核心不依赖 `krepi-abi`；krepi 的布局文档 PR 作为 krepi/0.1/F02/T04 的新判据 D5。变更与 ADR-0032 在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算。本节按 TS-06 登记改动的任务行与一处冻结分母的扩大。改动的 7 个任务行都没有开工记录；没有新增或作废编号，旧编号的去向、验收依赖与推进队列的位次不变；判据条数只有 krepi/0.1/F02/T04 由 4 条增为 5 条，其余各行不变（都 ≤6 条，TS-02）；预算只有 krepi/0.1/F02/T04 改变。进行中的 krepi/0.1/F00/T06、krepi/0.1/F02/T00、krepi/0.1/F01/T02 的任务行不改；krepi/0.1/F02/T00 D1 的冻结分母扩大，见下文“冻结分母的扩大”。

### 改动的任务行

- krepi/0.1/F02/T04（决定 7）：交付物末尾加“krepi 中内核工作区 crate 布局的文档（D5）”。新增 D5：内核工作区布局的 krepi 文档 PR，先于 D1–D3 的契约 PR 合入，改写 krepi `docs/architecture.md` 的 Source layout 一节、`docs/conventions/provable-subset.md` 的 Scope 一节与 OPEN 示例的路径、`docs/conventions/porting.md` 的 crate 根记录规则与 `docs/conventions/testing.md` 的测试布局，只写规则本身；Source layout 一节另写核心的可见性（默认 `pub(crate)`，`pub` 只给 arch 与板调用的入口与值类型，不为硬件动作定义回调）；核心内的模块顺序以 krepi `provable-subset.md` @ `e88909c` Scope 表的 13 个角色加内核根（共 14 项）为单位；crate 表只加核心一行，arch 与 qemu-virt 两行归 krepi/0.1/F02/T00 批 2；尚未入库的 crate 与目录、尚未实现的检查写作计划中；D1–D3 的计划路径按这一布局写。预算由“S；1 PR”改为“M；krepi ≤2 个 PR（布局文档 PR 先合）”。依赖与“不含”不变。
- krepi/0.1/V00/T06（ADR-0032 决策 7、8）：交付物末尾加“内核根清单的形状检查与虚拟工作区时的拒绝提取（ADR-0032）”。D1 加一点：内核目标从 `kernel/` 的根包提取，不传 `-p`，Charon 的参数除提取三元组外与资格夹具相同，不加 `[kernel] package` 键，`Kernel` 结构与 `verification/extraction.toml` 的形状不变；根清单的形状检查写在 `xtask/src/manifests.rs`，在 `check_kernel_metadata` 中调用（没有 `[package]` 的清单通过），12 类被拒写法与 2 项必备各 1 个负例；`xtask/src/formal/run.rs` 的 `check_kernel` 在本次运行要提取内核目标而 `kernel/` 没有根包 `krepi-kernel` 时拒绝（1 个负例，另 1 例为不提取内核目标的运行不受影响）；固定的 Charon 在 `aarch64-unknown-none` 上对根包报告的源路径实测 1 次，`kernel/` 尚无根包时用同形的夹具工作区；同一 PR 改 krepi 文档中形状检查的“计划中”。起因：本任务（第 21 位）排在加入根包的 krepi/0.1/F02/T01（第 28 位）之前，虚拟工作区中 `--lib` 会选中全部成员。判据条数、依赖与预算不变。
- krepi/0.1/V00/T07（决策 10 的 A-R7）：D6 加一点：开工记录冻结时 `kernel/Cargo.toml` 已有 `krepi-kernel` 的，对它运行 3 次 Charon，记墙钟与峰值内存，取墙钟的中位数，超过 A-R7 的阈值时登记发现，交负责人在 krepi/0.1/V01/T01 正式登记之前决定；尚没有的，由 krepi/0.1/F02/T01 D6 测量，开工记录写明。按推进队列，本任务（第 22 位）开工时核心还不存在，这一测量通常落在 krepi/0.1/F02/T01。判据条数、依赖与预算不变。
- krepi/0.1/F02/T01（决策 2、6、7、9、10）：交付物末尾加“可证明核心的根包 `krepi-kernel` 及其三项清单与命令检查（ADR-0032）”。D1 加落点（解析、内存范围与页表逻辑在 `kernel/src/`，硬件动作在 `kernel/arch`，板级连线在 `kernel/boards/qemu-virt`）与第一个 PR 的内容：给 `kernel/Cargo.toml` 加 `[package]`，根清单通过 krepi/0.1/V00/T06 交付的形状检查；同一 PR 在 `check_kernel_metadata` 中加按目录的依赖边核对（非法边每个种类 1 个负例），在 check 的单元测试中核对其命令步骤写 `-p` 或 `--workspace`（`cargo fmt` 写 `--all`，另加 1 个违例命令的测试用例），在 manifests 步骤中加 A-R5 的覆盖检查（`kernel/src/` 下有契约 `paths` 未列出、又不是只作为测试到达的 `.rs` 时失败，写在 `xtask/src/manifests.rs`，1 个负例），并改 krepi 文档中这三项检查的“计划中”。D6 的可提取性一点在日志摘要中加各次 Charon 运行的墙钟与峰值内存；krepi/0.1/V00/T07 D6 没有测到 `krepi-kernel` 时同一运行共做 3 次，取中位数按 A-R7 的阈值判断，超过时登记发现，交负责人在 krepi/0.1/V01/T01 正式登记之前决定。判据条数、依赖与预算（M，≤4 PR）不变，这些检查并入第一个 PR。
- krepi/0.1/F02/T02（决定 4、6，决策 9、11）：交付物加“Pi 5 板 crate `kernel/boards/pi5`（`krepi-pi5`）与 `kernel/arch` 中的物理计时器”；D1 末尾加布局：镜像的构建命令写 `-p krepi-pi5`；GIC-400 用 arch 中的 GICv2 驱动，物理计时器加入 arch，板只给地址、INTID 与所用的计时器；与 `krepi-qemu-virt` 同名或同角色的模块（开工记录列出）两块板共用的移入 arch，其余在 `krepi-pi5` 中取与其他内核 crate 不同的模块名，去向与名字写入开工记录。判据条数、依赖与预算不变。
- krepi/0.1/F04/T00（决定 5）：D2 原为“`cargo xtask check` 校验清单与分派表代码一致，人为漂移时失败（1 个负例）”；改为操作号与错误码在 `krepi-kernel` 的分派表与 `krepi-abi` 中各定义一份，校验清单、分派表代码与 `krepi-abi` 三者一致（分派表与清单、`krepi-abi` 与清单各 1 个负例）。判据条数、依赖与预算不变。
- krepi/0.1/V02/T02（决策 10 的 A-R8）：D6 的“主机测试接口放在主机测试 crate 中”改为放在 `kernel/src/` 内的 `#[cfg(test)]` 模块中，JSON 行的读写在 xtask 一侧，该模块与 xtask 跨进程交换的逐行格式只用 `std` 读写，写入开工记录；“`src/` 的行为不变”改为“两个工作区目录树下生产代码的行为不变（`kernel/src/` 中只加 `#[cfg(test)]` 模块）”，范围不变。依据：集成测试只看得到 `pub` 项，而对象表的主机测试接口按可见性规则是 `pub(crate)`；带 lib 的测试 crate 会进入覆盖棘轮；核心不依赖任何 crate，读写 JSON 的 crate 只能在 xtask 一侧。判据条数、依赖与预算不变。
- 核对后不改：krepi/0.1/F03/T05、krepi/0.1/F03/T06 的任务行不写 crate 路径或 `context::Frame` 的位置，krepi/0.1/F03/T06 D1 的“汇编中的偏移由编译期断言核对”与 ADR-0032 决策 12 一致；krepi/0.1/V00/T11、krepi/0.1/V01/T00、krepi/0.1/V01/T01、krepi/0.1/V06/T01 与 krepi/0.1/F04/T04 的任务行不写路径。

### 冻结分母的扩大

- krepi/0.1/F02/T00 D1（决定 6，ADR-0032 决策 5）：开工记录冻结“目的模块 10 个”，一份记录对应一个目的模块。附录 A 第 10 项（legacy `src/board/qemu/irq.rs`）中 GICv2 与虚拟计时器的驱动改入 arch 新建的 `gic` 与 `timer` 两个模块，板级 `irq` 只留连线，所以目的模块与移植记录由 10 个增为 12 个，第 10 项的 legacy 路径写入它的每个目的模块的记录。附录 A 的 12 项 1,142 行、带来的 legacy 主机测试 3 项与 D1 的其余分母不变；判据、预算与任务行不变。开工记录追加 [开工后的决定（2026-11-08，ADR-0032）](../progress/history/krepi/2026-11-08-f02-t00-start.md#开工后的决定2026-11-08adr-0032)，目的路径的变化写入批 2 的批记录。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md#推进队列) 推进队列第 16 位的目标加“内核工作区布局文档”，位次不变。
- [krepi 交付计划](krepi.md#仓库内部布局与拆仓触发)：加“内核工作区的 crate 划分”一条（依赖边与根清单的形状由 manifests 步骤与门核对；作用于内核工作区的 cargo 命令由测试或审查核对）；“`src/` 的读法”一条加一句：计划文字指可证明核心时写全 `kernel/src/`。
- 本仓库 `AGENTS.md` 与 [仓库地图](../docs/governance/repositories.md) 的 krepi 一段：“工作区内的 crate 与模块布局在首批代码入库时确定”改为内核工作区由 ADR-0032 确定、用户态工作区仍在首批代码入库时确定。[内核形式化验证](../docs/architecture/kernel-formal-verification.md)“实际代码的推进顺序”一节的“源码路径在首批代码入库时确定”加一句：内核工作区的 crate 划分见 ADR-0032。
- 开工记录的追加：krepi/0.1/F02/T00 的 [开工后的决定（2026-11-08，ADR-0032）](../progress/history/krepi/2026-11-08-f02-t00-start.md#开工后的决定2026-11-08adr-0032)（板 crate 的移动作为批 2 的第一个提交，以批 2 基点上的 `git grep` 定范围并在移动提交上核对为 0 行；GICv2 与计时器放 arch，取代原记录第 25 行的计划；目的模块数的扩大；crate 表中 arch 与 qemu-virt 两行归批 2）与 krepi/0.1/F00/T06 的 [开工后的决定（2026-11-08，ADR-0032）](../progress/history/krepi/2026-11-08-f00-t06-start.md#开工后的决定2026-11-08adr-0032)（批 2 作用于内核工作区的 cargo 命令写 `-p` 或 `--workspace`；与 krepi/0.1/F02/T04 D5 同改 `testing.md` 时的合并约定），后者的判据、分母与预算不变。
- [0.1 状态](../progress/projects/krepi-0.1.md)：状态行与“下一步”不记 krepi/0.1/F02/T04 的预算，不改。
- 依赖与预算：验收依赖不变；PR 预算上限合计由 290 加到 291（krepi/0.1/F02/T04 加 1，算法同 [0.1 计划变更记录](../progress/history/krepi/2026-11-08-plan-change.md#前后对比)）。

### 发现登记的改动

- KD-64 新登记：Charon 按 dev profile 构建，而 krepi `verification/extraction.toml` 写的是 release profile 的设置，提取与镜像的 `debug_assertions` 不同；子集步骤拒绝 `#[cfg(debug_assertions)]`，看不到 `debug_assert!`，`cfg!` 只由审查把关；建议归属 krepi/0.1/V00/T06。
- KD-65 新登记：docs 步骤不核对过时的 crate 路径，`formal check` 只间接报出过时的 OPEN 行，且不属于 `cargo xtask check`、现行 CI 也不运行它（krepi/0.1/V00/T05 D2 起进 PR 的快速作业）；负责人 2026-11-08 决定暂时接受现状、不另立任务行，移动 crate 或模块的 PR 在本机运行 `formal check` 与 `qemu-boot` 并以 `git grep` 核对旧路径。
- KD-51、KD-52 的条文与建议归属不改；落点写在 ADR-0032 决策 5、13（KD-52 的 `src/cpu_local.rs` 由其接收任务分类），接收任务的开工记录按它列搬运清单。

## 随 kosmo 显示栈定位的计划变更（2026-11-09）

2026-11-09（America/Los_Angeles）：负责人 2026-11-08 确定 kosmo 的定位：kosmo 是 krepi 系统的桌面环境与桌面应用的 GUI 开发框架，承接 Linux 中显示协议与显示服务器（X11/Xorg、Wayland）、工具包与框架（GTK、Qt）、桌面环境（GNOME、KDE）一类的功能，为 krepi 提供显示交互相关的功能与开发框架；krepi 保留内核、显示与输入驱动和设备授权、共享缓冲与 IPC，以及文档、Job、语言运行时、存储与使用限制的执行等非显示服务。负责人 2026-11-09 在 kosmo 长期规划的研究之后作出下列决定，并决定在 kosmo 的新 ADR 合入之前，先以本节把它们登记为 krepi/0.1/F01/T03、krepi/0.1/F01/T04 的已定输入（两个任务都已可执行，可能先于新 ADR 冻结开工记录）：

1. **显示协议。** 由 kosmo 规定，基于 krepi 的 capability 与 IPC，附与 Wayland 的对照表；Linux 桌面程序经 kosmo 的兼容服务接入，Linux ABI 的机制仍在 krepi。
2. **驱动与显示服务器的分界。** krepi 的显示驱动以“显示设备服务”提供输出枚举、扫描缓冲的分配、原子提交、完成与 vblank 事件；输入驱动以“输入设备服务”提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述；kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者（第二持有者见本条末句）。模式的策略（选模式、旋转、亮度策略）在 kosmo，执行（时钟、PHY、扫描 DMA 与模式切换）在驱动；键位表、多层键、长按（保留停止键的长按除外，见第 3 条）与按键重复在 kosmo 服务器，服务器同时下发物理码与键义；扫描缓冲由显示设备服务分配。krepi 0.2 先实现其中的最小帧缓冲子集：单平面、固定模式、更新区域列表、完成通知、单一持有者。服务器不在时，显示设备服务保留最后一帧（R04 即如此）；krepi 0.3 阶段门之前另加 krepi 的最小恢复客户端作为显示设备服务的第二持有者，只显示预渲染位图与状态码，不接输入、不做排版；这是上述定位的明示例外，范围只到本句所列。
3. **停止键。** 短按经 kosmo 服务器，取消焦点内的作业；输入设备服务的配置中登记的保留停止键的长按由 krepi 输入驱动识别、直通 root supervisor，服务器无响应时仍有效。长按时长与紧急动作在测量之前由负责人定。
4. **krepi/0.1/F01/T04 的范围。** 只比较 krepi 一侧的部分（开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧与连接方式），在上述分界之内；显示协议、显示服务器与合成、窗口与外壳、GUI 框架归 kosmo，不在该任务比较。比较中发现硬件事实与上述分界不合（例如 HVS 的平面能力）时，按 TS-08 登记发现，交负责人复核，本任务不改分界。

本节只记录负责人决定，按 TS-03 不计入任何任务预算。按 TS-06 登记：两个任务都没有开工记录，没有冻结的分母受影响；没有新增或作废编号，判据条数、验收依赖、预算与推进队列的位次不变；两个任务都没有验收依赖。krepi 中没有任务依赖 krepi/0.1/F01/T04，也没有任务在“不含”列指向它；kyma/0.1/F00/T00、kyma/0.1/F00/T01 的 D5 以它的 ADR 为跨项目前提，本次不改它的 D3、D4，不受影响；kosmo/0.1/F00/T01 的“不含”列把“GUI、显示与输入栈和渲染路径”指向它（`casxi-build@960cc1a8:plans/kosmo-0.1.md:91`），与本节第 4 条不一致，登记在 KD-66。依赖 krepi/0.1/F01/T03 的 krepi/0.1/F03/T05、krepi/0.1/F03/T09、krepi/0.1/F04/T01、krepi/0.1/F04/T06、krepi/0.1/F04/T07，以及在“不含”列指向它的 krepi/0.1/F01/T00，任务行都不改，F01/T03 的 D1、D3–D6 与 D2 中 0.1 最小设备授权切片一句不变。`scripts/check_krepi_stages.py` 报告的依赖链深仍为 17，跨里程碑移交最多仍为 3。决定的理由、kosmo 一侧的计划与其余决定随 kosmo 的新 ADR 入库。本节不改 [目标全集](krepi-target-scope.md) 0.2–0.5 的阶段条目与覆盖矩阵（护栏 1），它们由该 ADR 按“0.2 前复核的已定输入”登记；krepi/0.1/F01/T03、krepi/0.1/F01/T04 的 D4 照旧。

### 改动的任务行

- krepi/0.1/F01/T03 D2：在 0.1 最小设备授权切片一句之前加：各候选中的显示设备服务按本节第 2 条写，扫描缓冲由显示设备服务分配并授给它的持有者，不以持有者提供的页作扫描缓冲；持有者是 kosmo 显示服务器（krepi 0.2 的最小帧缓冲子集只有这一个持有者），krepi 0.3 阶段门之前另加 krepi 的最小恢复客户端作为第二持有者，只显示预渲染位图与状态码；显示驱动的 DMA 授权按这一分配方式写，其可信基地位与其余做 DMA 的驱动一样按本条 DR22 的候选写。交付物、其余判据、不含与预算不变。
- krepi/0.1/F01/T04：交付物中“GUI、显示、输入栈与渲染路径”改为“显示与输入栈中 krepi 一侧的部分（开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧）”；D1 原为“GUI 提案写明开发显示路径、输入栈、渲染路径（软件渲染或 VideoCore）与 kosmo 在栈中的位置，每项 ≤3 个候选”，改为“显示与输入提案只比较 krepi 一侧，写明开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧（CPU 软件渲染或 VideoCore），每项 ≤3 个候选”；分界按本节第 2 条、停止键按第 3 条：显示驱动以显示设备服务、输入驱动以输入设备服务提供，kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者（第二持有者见 krepi/0.1/F01/T03 D2），保留停止键的长按由输入驱动识别、直通 root supervisor，驱动形态的候选都在这一分界之内；开工记录冻结时 kosmo 的显示栈提案已合入的，以其结论为比较输入，提案文件 @ 提交写入开工记录；未合入的，开工记录写明，只以上述已定输入为准；不含列加“显示协议、显示服务器与合成、窗口与外壳、GUI 框架（归 kosmo，目标全集跨项目条目 kosmo「显示服务器与 GUI 框架」）”。D2–D6、依赖与预算不变。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：更新时间改为 2026-11-09；两个任务的状态行加已定输入的说明与本节的链接；发现登记加 KD-66（见下）；“下一步”不改。
- [0.1 阶段计划](krepi-0.1.md)：F01 里程碑行成果列的“GUI 与连接方式”与推进队列第 25 位的目标“GUI、显示、输入与连接方式 ADR”分别改为“显示与输入（krepi 一侧）与连接方式”与“显示与输入（krepi 一侧）与连接方式 ADR”，位次不变。
- [目标全集](krepi-target-scope.md)：跨项目条目 kosmo「GUI 栈与渲染路径」原位改为「显示服务器与 GUI 框架」；0.2、0.5 的“来自 0.1 的决策前提”中 krepi/0.1/F01/T04 的括号改为与其交付物一致；都在原行内，发现登记引用的行号不变；0.2–0.5 的阶段条目与覆盖矩阵不改。
- 核对后不改：目标全集 0.2「文档与 GUI 桥接」「设备权限、输入与显示」「R04 交互闭环」、0.5「桌面框架」「Linux 兼容」与覆盖矩阵（按上段，随 kosmo 的新 ADR 登记）；[接口清单](../docs/architecture/interfaces.md) 的 IF-04、IF-05、IF-13、IF-22（随 kosmo 的新 ADR 改写，届时按 [目标全集](krepi-target-scope.md#用途与规则)“需求编号是键”一条在同一提交更新）；kosmo 的交付计划、目标全集、0.1 计划与状态页（随 kosmo 的新 ADR 重新实例化 kosmo 0.1）；[接口清单](../docs/architecture/interfaces.md) IF-19（设备与共享缓冲）；ADR-0030 决策 10 与复核条件第 1 条（条文不改，由 kosmo 的新 ADR 写明已被本节第 4 条取代）；kosmo 的称呼“UI 与外壳”（`casxi-build@960cc1a8:plans/krepi.md:248`、`casxi-build@960cc1a8:docs/governance/repositories.md:15`、`:32`）与 `:56` 的“桌面框架平台后端”；kyma/0.1/F00/T00 D2 的后备类别与 kyma/0.1/F00/T01 D2 的事件产生位置（`casxi-build@960cc1a8:plans/kyma-0.1.md:60`、`:61`，由 kyma 一侧按本节读）；最小恢复客户端在目标全集中的落点，随 kosmo 的新 ADR 登记进“0.2 前复核的已定输入”（护栏 1）。
- krepi/0.1/F01/T05 核对后不改：第 2 条只把亮度的策略放在 kosmo，背光机制、电源管理服务的位置与接口仍由该任务 D1 比较，任务行不改。

### 发现登记的改动

- KD-66 新登记：本节之后，目标全集 IF-04 的 krepi 侧与 0.5「桌面框架」、微内核架构中显示与输入服务一域的 surface 合成与紧急停止的单一路径，以及 kosmo 的目标全集、交付计划与 0.1 计划（含 kosmo/0.1/F00/T01 的“不含”列）中关于 kosmo 参与 krepi/0.1/F01/T04 比较、kosmo 的 GUI 栈等该任务的文字，与该任务行不一致，按 TS-01 以任务行为准；建议归属 kosmo 的新 ADR（同一提交改写），在那之前开工的 krepi/0.1/F01/T03、krepi/0.1/F01/T04 的开工记录引用本条（见 0.1 状态页）。

## 随 kosmo 长期规划的随附变更（2026-11-09）

2026-11-09（America/Los_Angeles）：负责人回答了 kosmo 长期规划的问题，kosmo 的长期规划与 0.1 的重新实例化写成 [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)。对 krepi 一侧的办理，负责人取推荐默认：本次改 kosmo 的页、共享页与 krepi 的随附措辞，接口清单与能力目录本次改动的各行在 [目标全集](krepi-target-scope.md) 作同一提交的最小改动，krepi 0.2–0.5 条目内容的拆分登记为“0.2 前复核的已定输入”，到复核的负责人 ADR 再写进条目（护栏 1）。驱动与显示服务器的分界、停止键与 krepi/0.1/F01/T04 的范围已由 [随 kosmo 显示栈定位的计划变更（2026-11-09）](#随-kosmo-显示栈定位的计划变更2026-11-09) 登记，krepi/0.1/F01/T04 的 D1 与“不含”列也已由该节改写，本节不再改。随附的 krepi 改动与 ADR-0033 在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算；改变 krepi 责任的措辞先经 krepi 会话审（提示词交负责人转发），会话不在线时交负责人审，结论记入 [长期规划记录](../progress/history/kosmo/2026-11-09-long-term-plan.md)；本次工作在 casxi-build 的 PR 按负责人 2026-11-09 的授权在检查通过后由会话合并（ADR-0033 决定 9）。按 TS-06 登记：没有改动的任务行，没有新增或作废编号，旧编号的去向不变，没有冻结的分母受影响；判据条数、验收依赖、预算与推进队列的位次不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 17，跨里程碑移交最多仍为 3。其中缩小目标全集范围的改动（CAP-22、IF-22 的“桌面框架后端”与 0.5「桌面框架」的框架与显示协议选型移出 krepi，IF-13 停用）由负责人 2026-11-09 的 A10 (a)、A12 (a) 批准，与 ADR-0033 同一提交（护栏 1）。进行中的 krepi/0.1/F00/T06、krepi/0.1/F01/T02、krepi/0.1/F02/T00 的任务行与冻结分母不变：krepi/0.1/F01/T02 开工记录所列 MK:89 现为 `:99`，KD-57 所列三行与 KD-55 所指行只下移、内容不变。system/M13/T03 与 OD-21 的去向仍为 0.5「桌面框架」，其中框架与显示协议的选型已由 ADR-0033 作出，该条目不再选型。

### 任务行以外的文字

- [目标全集](krepi-target-scope.md)（与 ADR-0033 同一提交；“需求编号是键”一条要求接口清单或能力目录改动时同一提交更新对应行与覆盖矩阵）：
  - 导言的接口范围由 IF-01–22 改为 IF-01–26，注明 IF-13 已停用。
  - 能力表：CAP-04 的“绘图结果经 surface 与 GUI 桥接呈现”改为经 kosmo 的显示协议（IF-23）呈现，渲染路径一句按 krepi/0.1/F01/T04 的交付物写作“渲染路径的硬件一侧”，软件光栅化在 kosmo 的框架与绘图应用中；CAP-18 的“不归 krepi 的部分”加设备管理界面（kosmo 的系统界面）；CAP-19 的“界面呈现（kosmo）”改为界面呈现与受限状态的可信标示（kosmo 的桌面环境与显示服务器的可信核心）；CAP-22 的 krepi 侧去掉“桌面框架后端”，SDK 写作平台 SDK，加 Linux 桌面程序的显示兼容所需的 Linux ABI 机制与 kosmo 定义的设备端口和传输端口在设备上的实现（集成入口），“不归 krepi 的部分”加桌面应用框架与 SDK、显示协议与 Linux 桌面程序的显示兼容（kosmo）。CAP-12、CAP-14 的 krepi 侧只加按 ADR-0033 改读的括注（剪贴板中介、焦点路由与语义命令的投递在 kosmo 的显示服务器；受限画布的宿主在 kosmo，见 IF-26），拆分在复核时写进；CAP-05、CAP-11、CAP-17 不改；五项的改写登记为已定输入。
  - 接口表：导言写明 ui 的所指与 IF-13 停用；IF-03 的参与方由 ui / cas / system 改为 ui / cas（与接口清单一致，原文是文字错误）；IF-04 的 krepi 侧改为驱动经输入设备服务交出规范化事件，键位表、多层键、长按与按键重复以及投递到焦点在 kosmo，保留停止键的长按由输入驱动识别、直通 root supervisor（KD-66 所列的 `:91`）；IF-05 的 krepi 侧加经显示设备服务交给 kosmo 的显示服务器，模式的执行在驱动，背光的机制在 krepi（位置仍由 krepi/0.1/F01/T05 比较），策略在 kosmo；IF-11 的参与方加 ui，约定加应用描述的显示字段与“机制在 krepi、呈现在 kosmo 的外壳”；IF-13 改为停用、编号保留不复用，写明承接的编号与 krepi 侧余下的部分；IF-17 加受限状态的可信标示（附 krepi 给出的策略摘要短码，供使用者核对）由 kosmo 显示服务器的可信核心绘制；IF-19 只加扫描缓冲由显示设备服务分配一句（krepi/0.1/F01/T03 D2；像素缓冲的封存是 kosmo 的需求，列在“0.2 前复核的输入：kosmo 长期规划”）；IF-20 的参与方加 ui，关联追踪写明显示服务器记录的时刻；IF-22 的“桌面框架后端”改为显示兼容所需的 Linux ABI 机制，固定版本 Linux 用户态组件的打包与许可审查写作 kosmo 的需求、待 0.5 实例化确认，兼容服务与 portal 在 kosmo，Qt、GTK 不作原生移植目标；IF-24 的 krepi 侧约定只写本页上一节第 2、3 条已定的内容，其余设备服务的操作写作 kosmo 的需求、由 krepi 定；新增 IF-23 显示协议、IF-24 显示与输入设备服务、IF-25 视图数据契约、IF-26 小组件脚本接口四行。
  - 0.5「桌面框架」（KD-66 所列的 `:347`，现 `:351`）：只做与 IF-22、CAP-22 直接相关的替换：去掉桌面框架与显示协议的选型（显示协议、桌面应用框架与 SDK 由 kosmo 规定与交付），框架平台后端改为 kosmo 端口在设备上的实现（集成入口），SDK 打包写作 sysroot 与平台 SDK（模板工程与开发文档属 kosmo 的框架 SDK）；覆盖需求写作 CAP-22（桌面应用框架的设备一侧）、IF-22；前提中的“桌面框架选型的负责人 ADR”改为“框架路线已由 ADR-0033 定，不另设选型 ADR”，“渲染路径决定”写作渲染路径硬件一侧的决定。联合验收的新写法、Linux 用户态组件的打包与许可审查、以 kosmo 固定提交为前提，登记在“0.2 前复核的输入：kosmo 长期规划”的 0.5「桌面框架」一项。条目名与承接的旧任务不变，拆分与改名留给 0.2 前复核。
  - “0.2 前复核的已定输入”：在原有六项之后另立一小节“0.2 前复核的输入：kosmo 长期规划（2026-11-09）”，含导言一段与十项：0.2「文档与 GUI 桥接」「设备权限、输入与显示」「R04 交互闭环」与 0.2 决策前提的拆分；0.3「产品屏与键盘驱动」「EL0 可信基可执行规格」「安全生命周期」与阶段门；0.4「原生 POSIX/GNU」与 0.5「Linux 兼容」；0.5「桌面框架」的拆分与改名；0.5「采集、外设控制与小组件」与需求目录 CAP-05、CAP-11、CAP-12、CAP-14、CAP-17 的改写；krepi 的最小恢复客户端的落点（上一节“任务行以外的文字”所列）；kosmo 对 krepi 的新需求（设备服务，共享缓冲上的撤权与租约，应用登记的显示字段，停止键的路由与前台会话的登记，受限模式标示所附的策略摘要短码，内存压力信号，USB 指点设备，Linux 兼容所需的 AF_UNIX、描述符传递与 memfd 及 Linux 用户态组件的打包）；集成入口与依赖方向。
  - 覆盖矩阵：状态取值加“停用”；CAP-18、CAP-19、CAP-22、IF-11、IF-17、IF-20、IF-22 的状态写明 kosmo 一侧为跨项目；CAP-22、IF-22 写明 0.5「桌面框架」落点的范围；IF-13 改为停用（引用它的两个 0.2 条目的覆盖需求在复核时去掉）；新增 IF-23–IF-26 四行。
  - 跨项目条目：“UI 与外壳（kosmo）”改为“桌面环境与 GUI 框架（kosmo）”，R04 的例子按已定输入写；“IF-13 分工”改为原 IF-13 的分工，写明 kosmo 与 krepi 各自的部分，krepi 落点加 0.2「设备权限、输入与显示」；kosmo「显示服务器与 GUI 框架」一行加 IF-23、IF-24 与 CAP-22 的桌面应用框架，krepi 落点加显示栈提案作为比较输入、0.2「设备权限、输入与显示」与 0.5「桌面框架」，“时间与决定”由“kosmo 的新 ADR”改为 ADR-0033；“其他组件”中 kamp、kyklo、krino 一行的“GUI 桥接”改为 IPC 与共享缓冲，并写明它们的界面建在 kosmo 的框架上。
  - 核对后不改：0.2–0.5 其余条目的内容（按“0.2 前复核的输入：kosmo 长期规划”）；覆盖矩阵 IF-04、IF-05 的 0.1 落点写法；跨项目条目中 IF-12 的两行与 IF-03 一行；0.2「文档与 GUI 桥接」「R04 交互闭环」的覆盖需求仍写 IF-13、内容仍写 GUI 桥接的原约定，复核时改写；条目改名时，未关闭的 `krepi/0.1/F01/T04` 的“不含”列一并改写（护栏 2）。
- [krepi 交付计划](krepi.md)：“项目边界”交付范围中的“UI 交互”改为显示协议与显示服务器、GUI 框架、桌面环境与界面交互（kosmo）；“跨项目关系”中 kosmo 一条的称呼由“UI 与外壳”改为“桌面环境与桌面应用 GUI 开发框架”，加显示与输入驱动以设备服务交给 kosmo 的显示服务器、kosmo 定义的端口由 krepi 的集成入口实现、kosmo 不依赖 krepi 的 crate。“仓库内部布局与拆仓触发”第 4 条（外部的 SDK 消费者）核对后不改：kosmo 不是 krepi SDK 的 crate 消费者，集成入口改为由 krepi 发布中立的协议 crate 时登记发现，由 OD-K11 复核。
- [0.1 阶段计划](krepi-0.1.md) 核对后不改：krepi/0.1/F01/T04 的 D1 与“不含”列已由上一节改写；D4 的“设备、GUI 与连接条目”读作 krepi 目标全集中的条目；推进队列与检查点不变。
- krepi/0.1/F06/T00 D5 的“逐项对照 IF-02、IF-11 的字段”核对后不改：IF-11 本次加的参与方 ui、应用描述的显示字段与“呈现在 kosmo 的外壳”属应用登记（0.2「文档与 GUI 桥接」的静态应用登记），不在 Job 服务 v0 的范围，Job 组件契约对照时记为不适用；任务行不改。
- [0.1 状态](../progress/projects/krepi-0.1.md)：发现登记的改动见下文；任务状态行与“下一步”不改。
- 同一 PR 中改变 krepi 责任的共享页句子，措辞同样送 krepi 会话审：[仓库地图](../docs/governance/repositories.md) 的 kosmo 两行、“系统仓库内的边界”中依赖方向一句、测试归属一句与必需责任一段；[submodule 规则](../docs/governance/submodules.md) 中 krepi 的集成入口实现 kosmo 端口的一句与依赖集对齐；[路线图](roadmap.md) 的 R04 一行与 CAP-09–12、CAP-22 两行。接口清单的导言、IF-04、IF-05、IF-11、IF-13、IF-17、IF-19、IF-20、IF-22、新增的 IF-23–IF-26、表后承接段与“尚待决策”三行；能力目录的 CAP-12、CAP-18、CAP-19、CAP-22；应用平台、微内核架构、架构总览、标准库支持、运行时集成与本仓库 `AGENTS.md` 中 kosmo 分工的句子。
- [kalyx 交付计划](kalyx.md) 的“交互与显示归 kosmo”、[kalyx 目标全集](kalyx-target-scope.md) 中 IF-03 的分界与 0.7 前提中与 kamp、kyklo 的分界一句核对后不改。

### 发现登记的改动

- KD-66：随本节与同一 PR 的改写处置（目标全集 IF-04 的 krepi 侧与 0.5「桌面框架」中显示协议的选型由本节改写；微内核架构保护域表中显示服务器、设备服务及驱动两行与紧急停止一段，以及 kosmo 的目标全集、交付计划与 0.1 计划所列各处，由同一 PR 改写），从 0.1 状态页的发现登记删去，编号不复用；krepi/0.1/F01/T03、krepi/0.1/F01/T04 都没有开工记录，不需要引用它。
- KD-27 的建议归属中 kosmo 一半由“下一个改动 kosmo 仓库检查的任务”改为 kosmo/0.1/F00/T04 D5（kosmo 0.1 重新实例化后，第一个改动 kosmo 检查的任务是 kosmo/0.1/F00/T00，它的任务行不含 `receipt.rs`）。
- KD-72 新登记：krepi 仓库的公开文字（application-services 域、EL0 服务清单、待决问题一条，以及 README 与 `AGENTS.md` 中 kosmo 的称呼）仍按旧分工写；建议归属：待决问题一条由 krepi/0.1/F01/T04 D6 改写，其余由下一个开工时改动这几页的 krepi 任务在开工记录中纳入或拒绝（进行中的 `krepi/0.1/F02/T00` 的批 2 改动 `README.md`、`AGENTS.md` 与 `docs/architecture.md`，不纳入本条，TS-06）。
- 目标全集接口表新增四行、“0.2 前复核的已定输入”之后另立的小节（标题、导言一段与十项）、覆盖矩阵新增四行，使其后各行下移，发现登记中指向这些行的行号随之改：KD-02 的 `:311` 改为 `:315`，KD-04 的 `:147` 改为 `:151`，KD-21 的 `:283`、`:291` 改为 `:287`、`:295`，KD-22 的 `:298` 改为 `:302`，KD-52 的 `:291` 改为 `:295`，KD-55 的 `:294` 改为 `:298`，KD-57 的 `:324`、`:329`、`:430`、`:230` 改为 `:328`、`:333`、`:449`、`:234`，KD-58 的 `:329`、`:346`、`:184`、`:281` 改为 `:333`、`:350`、`:188`、`:285`，KD-62 的 `:362` 改为 `:366`，KD-67、KD-68 的 `:288` 改为 `:292`；微内核架构的保护域表与停止一段增加了行，KD-19 的 `casxi-build@51cefbdc:docs/architecture/microkernel.md:89` 改为 `:99`；所指的内容与各条的其余文字不变。

## krepi/0.1/F00/T06 批 3 之前的计划变更（2026-11-09）

2026-11-09（America/Los_Angeles）：负责人以结构化问题决定，把 krepi/0.1/F00/T06 批 2 登记的两条发现经计划变更并入该任务的批 3。本节按 TS-06 登记改动的任务行。该任务已开工，冻结的分母随之扩大（TS-06）：D2 加 1 例，D3 加单元测试 1 个；D3 分母清单所列的上限、TIMEOUT 用例与 80% 规则，以及 D3 第 2 点、D5 第 1 点的运行集合不变。判据条数（6 条，TS-02）、交付物、验收依赖、预算与推进队列都不变；没有新增或作废编号。

### 改动的任务行

- krepi/0.1/F00/T06：D2 第 1 点加“被取消运行的 `cargo xtask check` 作业把停止信号转给主命令，上传标为 interrupted 的收据（1 例）”（KD-71）；D3 第 2 点加“名字含表达式的作业（矩阵作业）也读出其时限（1 个单元测试）”（KD-70）。负责人选择并入该任务批 3，未选的做法是交下一个改动相应文件的 krepi 任务，或另立 S 级任务行。批 3 本来就要按 KD-69 定稿 TIMEOUT 判别，所涉的 workflow 主命令与运行记录正是两点要改的地方。开工记录追加[开工后的计划变更](../progress/history/krepi/2026-11-08-f00-t06-start.md#开工后的计划变更2026-11-09)。

### 发现登记的改动

- KD-70、KD-71：随上述任务行的改写处置，从 0.1 状态页的发现登记删去，编号不复用。

## krepi/0.1/F02/T04 开工时的计划变更（2026-11-09）

2026-11-09（America/Los_Angeles）：负责人在 krepi/0.1/F02/T04 开工前以结构化问题对开工记录草稿所留的五个问题作出决定（[开工记录](../progress/history/krepi/2026-11-09-f02-t04-start.md#开工时的决定2026-11-09)），其中第 1 项（Pi 5 的 RAM 型号范围）与第 5 项（legacy `src/platform` 的内存规划与直接映射构建）改写任务行，按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。改动的 3 个任务行中只有 krepi/0.1/F02/T04 由本次开工，它的分母按改写后的任务行冻结；krepi/0.1/F02/T01 与 krepi/0.1/V01/T00 都没有开工记录，没有冻结的分母受影响。没有新增或作废编号，旧编号的去向不变；三行的判据条数（krepi/0.1/F02/T04 5 条，另两行各 6 条，TS-02）、验收依赖、预算与推进队列的位次都不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 17，跨里程碑移交最多仍为 3。HIL 不变：krepi/0.1/F00/T04 与 krepi/0.1/F02/T02 的判据仍在原型实验台的 8 GB 板上运行，8 GB 之外的型号在 0.1 不经实机验证，不购板。

### 改动的任务行

- krepi/0.1/F02/T04 D1（第 1 项）：第一点的五项 DTB 事实按核对后的读法写（334 个 `/__symbols__` 属性；32 字符的带厂商前缀的属性名；动态 `linux,cma` 保留区只有 `size` 与 `alloc-ranges`、没有 `reg`；3 个 RAM bank 是 8 GB 型号上固件交出的，地址跨度 8 GiB、1 GiB 之下有 4 MiB 空洞；640 MiB 的占位 RAM 节点在 Raspberry Pi 的 Linux 树与固件所带 DTB 中），含义不变；第一点之后加一点：Pi 5 指 1、2、4、8、16 GB 五种 RAM 型号，内存区间数与 page-tables 组件的表池、页归属表的容量按 16 GiB 写定，8 GB 之外型号交出时的 bank 形状写作由 8 GB 型号的实测类推的推断，这些型号在 fdt 与 page-tables 两份契约的 Testing obligations 中各列 1 条主机测试（fdt 为解析测试、page-tables 为直接映射测试，分别由 krepi/0.1/F02/T01 D2、D4 承担），契约写明这些型号在 0.1 不经实机验证。依据：原任务行的 bank 事实只对 8 GB 型号成立（原型的实测），原型的实验台只有这一块板；负责人选择扩到五种型号、只扩规格（未取执行者推荐的“不扩”）。其他型号交出时的 bank 形状没有公开资料，Raspberry Pi 的设备树源只有由 bootloader 填写的 640 MiB 占位节点，所以推断由 8 GB 型号的实测类推，类推规则与各型号的结果写在开工记录的附录 A；两类测试对应 krepi/0.1/F02/T01 D2 的解析测试与 D4 的直接映射测试。legacy 的内存规划同样以 16 GiB 为准入上限（`src/platform/memory.rs:15–16`）。
- krepi/0.1/F02/T04 D3（第 5 项）：冻结的 legacy 测试向量的来源加 `src/platform` 中内存规划与直接映射构建（`memory.rs` 213 行、`memory/available.rs` 55 行、`mapping.rs` 201 行）的测试：`src/platform/tests.rs` 中测内存规划的 13 项与 `mapping.rs` 的 4 项，共 17 项。13 项进 fdt 契约（启动内存图），4 项进 page-tables 契约（直接映射，含稀疏 8 GiB 的逐描述符对照）；`src/fdt/pi5/tests/platform.rs` 的 2 项（测 `MemoryPlan::from_pi5`）随之属 fdt 组件。冻结的向量由 126 项增为 143 项。依据：krepi/0.1/F02/T01 D3、D4 的物理内存范围与直接映射在 legacy 中由这三个文件实现，原任务行的向量来源与 krepi/0.1/F02/T01 的搬运区域都没有它们；`src/platform` 的其余文件不在本次改动之内（KD-89）。
- krepi/0.1/F02/T01（第 1、5 项）：D1 的搬运区域加 `src/platform` 的内存规划与直接映射构建（上述三个文件）。D2 的五项事实按 krepi/0.1/F02/T04 D1 的读法写，并加 Pi 5 五种 RAM 型号交出时的 bank 形状（8 GB 型号为原型实测的 3 个 bank，其余为 krepi/0.1/F02/T04 契约所写的推断）。D4 加：表池与页归属表按 16 GiB 的容量建立，五种型号的 bank 形状各有 1 例直接映射的主机测试；D4 的“覆盖 FDT 给出的 RAM”与“8 GiB 用块映射（DR07）”不改（前者见 KD-92）。该行没有 Pi 5 判据（验收依赖链上没有 krepi/0.1/F00/T04），新增的都是主机测试。
- krepi/0.1/V01/T00 D1（第 1 项）：fdt 的“解析上限取 krepi/0.1/F02/T04 D1 冻结的 Pi 5 输入”改为解析上限与容量取该输入，五项事实按同一读法写，加五种型号的 bank 形状与 16 GiB 的容量；页表逻辑的直接映射算术加“表池与页归属表的容量按 16 GiB”。
- 核对后不改：krepi/0.1/F02/T04 D2 的“8 GiB 块映射与内核直接映射的地址算术”（16 GiB 的容量由改写后的 D1 写定）；krepi/0.1/F00/T04、krepi/0.1/F02/T02 的任务行（见导言）；krepi/0.1/F02/T02、krepi/0.1/F02/T03 的 D1（开工记录的决定第 4 项把不属 fdt 组件的向量交给它们，由各自的开工记录按读法纳入，不改任务行）；krepi/0.1/F02/T01 D1 的 `src/fdt` 按决定第 4 项读作 fdt 组件这一子集（不搬 Pi 5 中断绑定、内核资源、PCI 地址转换、RP1 与 SDIO 绑定，SDIO 见 KD-94），这几个字不改（负责人所选的选项不改任务行文字；本次对 D1 的改写只加 `src/platform` 的三个文件），搬运清单由它的开工记录列出。

### 任务行以外的文字

- 核对后不改：[0.1 阶段计划](krepi-0.1.md) F02 节导言与“关闭的需求”中 DR07（8 GiB 的块映射与内核直接映射）、DR09 的写法，V01 节导言与“关闭的需求”，在本次改写之下仍成立；[目标全集](krepi-target-scope.md) DR07、DR09 两行与覆盖矩阵不改，DR09 照抄的五项事实的措辞见 KD-95；[0.1 状态](../progress/projects/krepi-0.1.md) 中 krepi/0.1/F02/T01、krepi/0.1/V01/T00 两行不改。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 发现登记的改动

- 开工记录草稿所记“任务行的向量来源与 krepi/0.1/F02/T01 的搬运区域都没有 legacy `src/platform`”一条，内存规划与直接映射构建的部分由第 5 项的改写处置；余下的 `src/platform` 文件（`mod.rs`、`pi5.rs`、`devices.rs`、`pi5/rp1.rs`、`pi5/sdio.rs` 与设备窗口的 4 项测试）登记为 KD-89。
- 草稿所记“五项 DTB 事实的措辞与核对结果不符”一条，照抄它们的三行已由第 1 项按核对后的读法改写；余下的目标全集 DR09（`krepi-target-scope.md:152`）登记为 KD-95。
- KD-92 新登记：krepi/0.1/F02/T01 D4 的“覆盖 FDT 给出的 RAM”在 `no-map` 保留区与开工记录的决定第 3 项之下不能按字面成立，第 1 项的改写没有改这几个字。同一 PR 随开工记录登记的 KD-90、KD-91、KD-93、KD-94 与 KD-13 的删去，与本节的任务行改动无关。

## krepi/0.1/F00/T08 D3 的计划变更（2026-11-10）

2026-11-10（America/Los_Angeles）：负责人以结构化问题决定，允许 krepi/0.1/F00/T08 为改动之后仍没有 D3 事件的仓库各开 1 个探测 PR，以取得该仓的 D3 运行（“计划变更后开探测 PR”）。本节按 TS-06 登记改动的任务行。起因：krepi 的 D3 事件已在改动后约 1 h 出现（CodeQL 42753020304，success）；kosmo、kalyx 到 2026-11-10T09:08Z 没有任何运行，等每周定时要到约 2026-11-13–15。判据条数（4 条，TS-02）、交付物、验收依赖、推进队列，以及 D3 的分母（三仓各 1 个 D3 事件）、开工时的决定 1、2 与停止条件都不变；预算仍为 S，探测 PR 不计（同 krepi/0.1/F00/T06 的决定 6）。没有新增或作废编号。

### 改动的任务行

- krepi/0.1/F00/T08：D3 第 1 点的“（定时或推送触发，本任务不另行触发）”改为“（定时或推送触发；改动之后仍没有 D3 事件的 kosmo、kalyx 各可开 1 个探测 PR，其 CodeQL 运行即该仓的 D3 运行，运行结束后关闭、不合并）”；预算列的“不开实现仓库 PR”后加“（探测 PR 至多 2 个，不合并，不计）”。负责人未选的做法是继续等推送或每周定时，或只为 kalyx 开探测 PR。探测 PR 的做法、判定与远端操作写在开工记录追加的[开工后的计划变更](../progress/history/krepi/2026-11-09-f00-t08-start.md#开工后的计划变更2026-11-10)。

## krepi/0.1/F03/T09 开工时的计划变更（2026-11-10）

2026-11-10（America/Los_Angeles）：负责人在 krepi/0.1/F03/T09 开工前以结构化问题对开工记录草稿所留的三个问题作出决定（[开工记录](../progress/history/krepi/2026-11-10-f03-t09-start.md#开工时的决定2026-11-10)），其中 Q3（每进程表池的容量与嵌入的启动包）与 Q4（`SCTLR_EL1` 中影响 EL0 的位）都未取执行者推荐的选项，改写本任务行，按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。只改 krepi/0.1/F03/T09 一行（`casxi-build@7a76154b:plans/krepi-0.1.md:280`，行数不变）；它由本次开工，分母按改写后的任务行冻结。判据条数（4 条，TS-02；两项改动都是在 D1 中加一点）、依赖列与验收依赖、不含列、预算（M，≤2 PR）与推进队列的位次（第 19 位）都不变；没有新增或作废编号，旧编号的去向不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3。

### 改动的任务行

- krepi/0.1/F03/T09 交付物与 D1（Q3）：交付物加“`docs/domains/memory` 下 page-tables 组件 `contract.md` 与 `requirements.md` 中的低区池与表数记账，以及其中允许单独装载启动包的三处”；D1 第一点之后加一点：每进程的表池与内核低区表同容量（`clone_kernel_from`），page-tables 契约的低区池由 16 张改为 32 张，表数记账按映像连同启动包触及的 2 MiB 块写出，address-space 契约写出 root 映射整个启动包时内核加启动包的上限；page-tables 契约中允许单独装载启动包的三处一并按 krepi/0.1/F01/T03 ADR 选定的交付方式收窄；复核这些改写与 `clone_kernel_from` 和页归属表的 extent 上界一致，结果写入批记录。依据：`clone_kernel_from` 要求每进程的表池与内核低区表同容量；启动包嵌入映像（[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md) 决策 4）之后，16 张时 root 能映射整个启动包的内核加启动包上限约为 Pi 5 上 7.5 MiB、QEMU 上 8 MiB（推断）：krepi/0.1/F04/T07 D4（Pi 5 在最大尺寸下冷启动）在 8 MiB 时已放不下，D3（QEMU， $B \geq 8$ MiB）只是恰好放下、没有余量，D1 的实测超过 8 MiB 就不成立；32 张时约为 Pi 5 上 23.5 MiB、QEMU 上 24 MiB（推断，内核本身约 1 MiB），全部进程的表池在 64 个进程时为 8 MiB，页归属表中仍是 1 个持有 extent（计算见开工记录附录 G）。page-tables 契约由已结案的 krepi/0.1/F02/T04 交付，TS-05 不重开它，改动与复核由发起变更的本任务承担。负责人未选的做法：本任务按 16 张写，由 krepi/0.1/V01/T00 的开工记录在处置 KD-103 时改为 32 张（推荐项）；或不改容量，改为 root 不读整个启动包（须修订 ADR-0035 决策 4）。
- krepi/0.1/F03/T09 D1（Q4）：“与 CNTKCTL_EL1 策略并列：EL0 访问 PMU 与调试通信寄存器时陷入”之后加一点：`SCTLR_EL1` 中影响 EL0 的八位取 Linux v6.12 `INIT_SCTLR_EL1_MMU_ON` 的值（UCT、DZE、UCI、nTWE 为 1，nTWI 为 0 即 EL0 的 WFI 陷入，UMA 为 0，SA0 为 1，E0E 为 0），写明由谁、在何时写入。依据：这八位决定 EL0 能否屏蔽中断、SP 对齐检查与字节序，以及 EL0 读 `CTR_EL0`、`DC ZVA`、按 VA 的缓存维护与 WFI、WFE 是否陷入；原任务行没有点名它们，QEMU 上取 v8.2.2 的复位值，Pi 5 上取 krepi/0.1/F02/T02 的降级写入的值，两者不同。开工记录写定写入者为 `el0` 适配层（每个 CPU 第一次进入 EL0 之前，以读改写只改这八位），低 EL 异常类别与用户故障类别中的 trapped-access 类收窄为“陷入的系统寄存器访问与 WFI”。负责人未选的做法：只写 UMA、SA0、E0E 三个保护位，其余五位交 krepi/0.1/F02/T02 与 boot 组件（推荐项）；或都不写。
- 核对后不改（陈述 16 张的表池或依赖它、或与这八位有关的行）：
  - krepi/0.1/F02/T04（`casxi-build@7a76154b:plans/krepi-0.1.md:262`，已结案，TS-05）：D1 的“page-tables 组件的表池、页归属表的容量按 16 GiB 写定”指直接映射的表池（80 张）与页归属表，不是低区池。
  - krepi/0.1/F02/T01（`casxi-build@7a76154b:plans/krepi-0.1.md:264`）：D4 的“表池与页归属表按 16 GiB 的容量建立”同上；低区池的张数不在任务行中，按改写后的 page-tables 契约实现，测试不增加。
  - krepi/0.1/V01/T00（`casxi-build@7a76154b:plans/krepi-0.1.md:398`）：D1 的“表池与页归属表的容量按 16 GiB”同上；规格按两份契约 @ 提交写出，低区池的张数不在任务行中。它属检查点 `v0.1.0-dev.1`，本任务属 `v0.1.0-dev.2`，检查点只依赖本检查点与更早检查点的任务（[版本检查点](krepi-0.1.md#版本检查点)），依赖列不能加本任务；按队列它在第 27 位、本任务在第 19 位，它在本任务的 krepi PR 2 合并之前开工的情形由本任务开工记录的停止条件 9 交负责人。
  - krepi/0.1/F04/T07（`casxi-build@7a76154b:plans/krepi-0.1.md:321`）：D3 的 $B$ 取 D1 实测值与 8 MiB 中的较大者，D4 要求 Pi 5 在最大尺寸下冷启动；32 张时两板在 8 MiB 下都放得下，上限写在 address-space 契约，由它的开工记录以 D1 的实测对照。
  - krepi/0.1/F03/T05（`casxi-build@7a76154b:plans/krepi-0.1.md:282`）：按契约实现；负责人决定判据不改，D2、D3 的每类 1 个 QEMU 用例（A6 读 `CNTP_CTL_EL0`，B7 读 `PMCCNTR_EL0`）与 D5 的三个陷入负例照旧，不为 WFI 加用例。
  - krepi/0.1/F03/T06（`casxi-build@7a76154b:plans/krepi-0.1.md:283`）：不涉及表池与 `SCTLR_EL1`；上下文校验所依据的 `UMA` 为 0 由本任务写定。
  - krepi/0.1/F02/T02（`casxi-build@7a76154b:plans/krepi-0.1.md:265`）：EL2→EL1 降级写入的 `SCTLR_EL1` 中这八位在第一次进入 EL0 之前由 `el0` 适配层改写，降级的取值不受约束。
  - krepi/0.1/F04/T08（`casxi-build@7a76154b:plans/krepi-0.1.md:322`）：创建与生命周期组件按 page-tables 契约调用 `Tables::new`、`reset` 与 `clone_kernel_from`，每进程表池的张数随契约。
  - krepi/0.1/F03/T07（`casxi-build@7a76154b:plans/krepi-0.1.md:278`）：OM-6 的每进程配额项“页表页”按每进程 32 张由它的开工记录决定，任务行不改。
  - krepi/0.1/V03/T00（`casxi-build@7a76154b:plans/krepi-0.1.md:426`）：只取 context 契约。

### 任务行以外的文字

- 核对后不改：[0.1 阶段计划](krepi-0.1.md) 的阶段导言、F03 节导言与“关闭的需求”、[目标全集](krepi-target-scope.md) 与 [krepi 交付计划](krepi.md) 都没有写低区池的张数与 `SCTLR_EL1`；[0.1 状态](../progress/projects/krepi-0.1.md) 中上列各行不改。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 发现登记的改动

- 开工记录草稿所记“16 张时 root 映射不了整个启动包”与“`SCTLR_EL1` 中影响 EL0 的位没有契约写定”两条由本次改写处置，不登记；后者剩余的 boot 契约状态字段一行并入同一 PR 登记的 KD-110。
- KD-103：page-tables 契约的三处由本次改写纳入 krepi/0.1/F03/T09（批 2 收窄），fdt 契约的三处仍归原建议归属；批 2 合并后本条改写为只剩 fdt 的部分。
- 同一 PR 随开工记录做的其他改动（KD-07 删去，KD-54、KD-104 改写为剩余部分，KD-61 拒绝，KD-90、KD-100 的追加说明，以及新登记的 6 条）除 KD-110 所并入的一行外，与本节的任务行改动无关。

## 随 kyma 并入 kyto 的计划变更（2026-11-10）

2026-11-10（America/Los_Angeles）：负责人决定 kyma 并入 kyto、HIL 归入 kyto（[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md)）。按决策 15 第 3 步，kyto 0.1 随之重新实例化（[重新实例化记录](../progress/history/kyto/2026-11-10-reinstantiation.md)，旧编号与新编号的对照见该记录）：`kyma/…` 编号作废、不复用，原 kyma 0.1 的产品屏、键盘与电源三个选型任务改为 kyto/0.1/E00/T00–T02，原 kyto 0.1 的形态任务改为 kyto/0.1/M00/T01，判据内容不变（决策 3）；新设的「HIL 首版」kyto/0.1/H00 承接 krepi/0.1/F00/T04 的工具部分（决策 7）；HIL 的实例配置与收据改存与项目无关的私有实验室实例库 `casxi-lab/ktema`，它取代没有建立的 krepi-hil（决策 6）。本节按 TS-06 登记这一步对 krepi 页面的随附改动：换 kyma、kyto 的名称与编号和 HIL 私有库的名称，并按决策 5–9 改写 HIL 的运行方式、版本登记表的内容与输入注入设备的归属。变更与 kyto 0.1 的重新实例化在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算。改变 krepi 责任或证据写法的八处（下文标 K1–K8）中，K5 留给第 4 步，其余七处先经 krepi 会话审（提示词交负责人转发，同 [随 kosmo 长期规划的随附变更](#随-kosmo-长期规划的随附变更2026-11-09)），会话不在线时交负责人审，结论记入重新实例化记录。按 TS-06 登记：没有新增或作废 krepi 编号，旧编号的去向不变；改动的三个任务行都没有开工记录，没有冻结的分母受影响；判据条数、验收依赖、预算、推进队列的位次与检查点都不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3。ADR-0036“未改变的事项”所说 krepi 中除 krepi/0.1/F00/T04 外的任务行不变，指判据的含义不变：下列三行只换名称、编号与库名。krepi/0.1/F00/T04 的拆分（任务行、判据条数、预算与 krepi/0.1/F00 的退出条件）由第 4 步 krepi 的计划变更做，经负责人批准（决策 7），本节不改；执行顺序为第 3 步 → 第 5 步 → 第 4 步：负责人 2026-11-10 决定本节合入后先做第 5 步 kyto 转公开，再做第 4 步。在第 4 步合入之前，0.1 阶段计划、目标全集与 0.1 状态中以 krepi/0.1/F00/T04 为对象的几处仍写 krepi-hil 与 krepi 的 HIL 命令，由 0.1 状态的 OD-K26 说明；0.1 状态中 krepi/0.1/F00/T04 状态行（:41）所记的建库与 D4 采购授权已按 ADR-0036 决策 6、7 转出（建库授权转给 ktema，由 kyto/0.1/H00/T02 或 krepi/0.1/F00/T04 中先开工者使用；采购授权转给 kyto/0.1/H00/T02），该行由第 4 步改写。

### 改动的任务行

- krepi/0.1/F00/T05：交付物括注“证据只取托管 runner 上的 CI 运行与 `casxi-lab/krepi-hil` 中的 HIL 收据”与 D1 的第二种证据来源“HIL 运行（记 `casxi-lab/krepi-hil` 中的收据 @ 提交，以及登记表行）”中的库名改为 `casxi-lab/ktema`；证据来源仍只有托管 CI 与 HIL 收据两种，只换收据库的位置（ADR-0036 关系一节对 ADR-0018 决策 9 的修订）。krepi 的 testing.md 是公开文档，执行时按 [krepi 交付计划](krepi.md#项目边界)“文档语言与角度”写中性说法“私有的实验台实例”，库名只记在本仓库，判据含义不变。其余判据、依赖、不含与预算不变。
- krepi/0.1/F01/T04 D3：“作为 kyma 选型的前提（ADR-0031）”改为“作为 kyto 选型的前提（ADR-0031、ADR-0036）”；开工记录冻结时提案已合入的两个任务改为 kyto/0.1/E00/T00、kyto/0.1/E00/T01；“器件参数以 kyma 的选型 ADR 为准”改为以 kyto 的选型 ADR 为准。判据内容不变（ADR-0036 决策 14）。D6 不改：kyto 转公开之前，写进 krepi 文档的规则仍按 [krepi 交付计划](krepi.md#项目边界)“文档语言与角度”一条，不写 kyto 的链接与路径。
- krepi/0.1/F01/T05 D3：“取自 kyma 的电源选型 ADR（…，ADR-0031）”改为“取自 kyto 的电源选型 ADR（kyto/0.1/E00/T02，ADR-0031、ADR-0036）”；其余不变。
- 三个任务都是 PLANNED：krepi/0.1/F01/T04（第 25 位）与 krepi/0.1/F00/T05（第 26 位）可执行，krepi/0.1/F01/T05 在第 84 位。本节合入之前开工的，开工记录冻结开工时的任务行，名称与编号的差异按本节读。

### 任务行以外的文字

- [krepi 交付计划](krepi.md)：
  - K1 “项目边界”的“CI 与实机”：Pi 5 的 HIL 原为“由负责人 Mac 上的本地脚本运行：脚本从私有库 `casxi-lab/krepi-hil`（krepi/0.1/F00/T04 开工时建立）取得实验台配置，按提交取 krepi，按 SHA-256 取 CI 制品镜像，收据提交到 krepi-hil”；改为由固定提交的 kyto HIL 工具在负责人 Mac 上本地运行，实例配置取自私有实例库 `casxi-lab/ktema`（kyto/0.1/H00/T02 或 krepi/0.1/F00/T04 中先开工者开工时建立），按 SHA-256 取 krepi 的 CI 制品镜像，收据提交到 ktema，krepi 的构建与检查不依赖 kyto（ADR-0036 决策 5、6）。同一条前半的 runner 一句不改。
  - K2 “项目边界”的“文档语言与角度”：`casxi-lab` 仓库列举中 ADR-0031 建立的 kyma、kyto 改为 ADR-0031 建立、按 ADR-0036 并入原 kyma 与 HIL 的 kyto；私有仓库名单加 ktema 与已归档的 kyma，krepi-hil 注明未建立、已由 ktema 取代（ADR-0036“公开性”：公开仓库不写 ktema 的名称、路径与链接）；检索模式由 `casxi-(system|cas|build)|krepi-h[i]l|erthoaers[/]` 改为 `casxi-(system|cas|build)|krepi-h[i]l|kt[e]ma|ky[m]a|erthoaers[/]`，与 [kyma 归档记录](../progress/history/maintenance/2026-11-10-kyma-archive.md) 中推送前另加的两项一致；尚未公开的产品仓库名单删去 kyma；删去“kyma 与 kyto 之间同样只写对方的产品名”半句（ADR-0036 关系一节：ADR-0031 决策 3 的这一句失效）；中性说法加“私有的实验台实例”，并写明各中性说法与私有仓库的对应（原型树 casxi-system、CAS 项目 casxi-cas、协调记录 casxi-build、私有的实验台实例 ktema），kyma 的内容一律以 kyto 指称，英文说法由各仓库的文档定（ADR-0036 公开性一条）；推送前检索的范围写作“向 `casxi-lab` 下的仓库推送前（私有实例库 ktema 除外；已归档的 kyma 不再接受推送）”（ktema 也在 `casxi-lab` 下，它的 README、实例配置与拉取脚本会写到自己的名称，按原句它的每次推送都会被检索挡住；不写成封闭的仓库列举，以后在 `casxi-lab` 新建的仓库也在范围内）。本条改变每次向 `casxi-lab` 推送前的检索；2026-11-10 本机主 checkout 的 HEAD 上按新模式检索都是 0 命中（krepi `8af7f86`、kosmo `deecfee`、kalyx `670976a`、kamp `1d11cc0`、krino `ccea756`、kyklo `dca28ef`、kyto `5c3a799`）。已关闭任务（krepi/0.1/F02/T00、krepi/0.1/F02/T04、krepi/0.1/F03/T07、krepi/0.1/F03/T09、krepi/0.1/V00/T09）记录中的检索按当时的模式做，照原样读，不补检。进行中的 krepi/0.1/V00/T06 开工记录以 `casxi-build@f74825c9:plans/krepi.md:13`@`eb4593d` 引用旧模式；本节合入后，它的推送改用新模式（新模式是旧模式的超集，判据不放宽），批记录写明所用模式。krepi/0.1/F03/T08 的开工记录写“以检索时 main 上该页为准”，不用改。
  - K3 护栏 4：“HIL 运行由负责人 Mac 上的 krepi-hil 脚本按 CI 制品摘要执行，收据提交到私有库 `casxi-lab/krepi-hil`”改为由固定提交的 kyto HIL 工具以 `casxi-lab/ktema` 中的实例配置在负责人 Mac 上按 CI 制品摘要执行，收据提交到私有库 ktema；另加 HIL 收据须出自版本登记表登记的实验台并引用其中一行才作 krepi 的证据，kyto 的自检与实机鉴定收据不作 krepi 的证据（ADR-0036 决策 4、11，原先只写在 kyto 交付计划）。证据只认托管 CI 与 HIL 收据、本地运行不作关闭证据与其后的例外都不改。
  - K4 护栏 7：写进版本登记表的由“EEPROM、BL31、固件版本与实验台配置”改为板卡、EEPROM、BL31 与其他固件版本、`config.txt` 摘要、实验台设备型号、所用 kyto 工具提交与实验台硬件版本、实例配置在 ktema 中的提交与摘要（与 ADR-0036 决策 6 的登记表清单及 krepi/0.1/F00/T04 D1 的登记表各项一致）；复验的触发由“升级”改为升级或工具、实验台硬件改变（ADR-0036 决策 5、6）。
  - “功能验收的共同要求”的“环境分列”：收据存于 `casxi-lab/krepi-hil` 改为 `casxi-lab/ktema`。
  - K8 “跨项目关系”：在 kosmo 一条之后新增 kyto 一条；“其他产品名与仓库”中原有的电气 kyma、结构 kyto 两项与 HIL 私有库 krepi-hil 一句移入这一条，避免两处重复，该条只留 casξ 与 kamp、krino、kyklo。移入的内容改写为硬件 kyto（电气设计、结构设计与 HIL）一项，按 ADR-0031 立项、按 ADR-0036 并入原 kyma，按 ADR-0036 决策 12 转公开；计划链接只留 kyto 交付计划，kyma 交付计划的链接改为 kyma 的归档记录与计划归档；krepi-hil 一句改为私有实验室实例库 ktema 不是产品仓库，在 kyto/0.1/H00/T02 或 krepi/0.1/F00/T04 中先开工者开工时建立（ADR-0036 决策 6）。新写的是分界与照抄：kyto 管 HIL 怎样运行（工具、板型描述、收据格式与判定原语、自检、实验台硬件），krepi 管运行什么、怎样算通过（HIL 回归清单、版本登记表、krepi 的 Pi 5 判据与结论）；kyto 可按固定提交照抄 krepi 公开的 MIT 源码，在 kyto 写来源记录（krepi 的提交与路径），照抄不给 krepi 增加义务（同 kalyx 照抄 krepi 形式化工具的先例）；krepi 的构建与检查不依赖 kyto，kyto 不依赖 krepi 的 crate（ADR-0036 决策 5、6；负责人 2026-11-10 对第 3 步设计草案的回答）；krepi 不以 git 依赖或 submodule 固定 kyto，所用 kyto 提交只记在收据与版本登记表（ADR-0036 不采纳的方案）；kyto 发现的 krepi 源码缺陷告知 krepi 会话，由 krepi 决定是否登记发现（同 kalyx 的先例）。
- [0.1 阶段计划](krepi-0.1.md)：
  - 阶段门第 1 条（R03 的 HIL 收据）、第 3 条（夜间 HIL 回归的收据）、版本检查点的检查点门第 5 项与 F00 里程碑行的成果列：`casxi-lab/krepi-hil` 改为 `casxi-lab/ktema`，各门的条件不变（ADR-0036“未改变的事项”：“Pi 5 夜间 HIL 回归为绿”的收据从 ktema 读取）。F00 里程碑行“Pi 5 HIL 与版本登记表”的措辞随第 4 步调整。
  - 组织原则“公开仓库、托管 CI 与 HIL 私有收据库”：`casxi-lab/krepi-hil` 与 krepi-hil 改为 `casxi-lab/ktema` 与 ktema，与同页其他行的改名一致；句子结构与所写的运行方式不改，运行方式的改写（K5）留给第 4 步，见下文。
  - 推进队列导言末句：“为 kyma 的产品屏与键盘选型提供接口假设”改为 kyto，引用加 ADR-0036。
- [目标全集](krepi-target-scope.md)（护栏 1，与 kyto 目标全集的改写同一提交）：
  - 能力表“不归 krepi 的部分”：CAP-15、CAP-16 的 kyma 改为 kyto；CAP-18 的“电源电路（kyma）；结构与散热（kyto）”合为“电源电路、结构与散热（kyto）”。
  - 0.2「设备权限、输入与显示」：前提中样件条件的“kyma 选型 ADR”与“kyma 状态页的样件登记”改为 kyto。K6：内容中 HIL 的输入注入与显示采集一段的依据加 ADR-0036 决策 9，“krepi-hil 从负责人 Mac 控制 USB HID 注入器”改为以固定提交的 kyto HIL 工具与 ktema 中的实例配置从负责人 Mac 控制；末句“注入器与采集设备的比较（≤3 个候选）在本条目实例化时的任务中做”改为注入器与采集设备的比较与实验台集成由 kyto 目标全集「HIL 输入注入与显示采集」承担，本条目不做设备比较，型号仍登记在版本登记表；前提“注入器与采集设备的采购由负责人按 TS-11 另行授权”改为 kyto 目标全集「HIL 输入注入与显示采集」（最早承接时点为本条目实例化之前；设备采购随该条目由负责人按 TS-11 授权；本条目实例化时该 kyto 条目尚未交付的，Pi 5 的注入与采集部分由 0.2 实例化的计划变更写明去向，QEMU 对应物照常进 CI）。证据要求（注入的事件种类、区域摘要或测试图案的比较、QMP 对应物、时间戳、两个负例）、覆盖需求与“承接的旧任务”一栏不改。
  - 0.3「电源、热与生命周期设备」的前提改为 kyto 的电源选型 ADR（kyto/0.1/E00/T02）；「产品屏与键盘驱动」前提中的“kyma 选定的样件”改为 kyto；「整机验收」前提中的“kyma、kyto”改为 kyto；0.5「采集、外设控制与小组件」的前提改为 kyto 目标全集「采集与扩展器件」（kyto 目标全集以原名吸收该条目，ADR-0036 决策 13）。
  - 覆盖矩阵：CAP-15、CAP-16、整机流程 3 的“kyma，未排期”改为“kyto，未排期”；CAP-18、IF-07 的电源选型 ADR 改为 kyto/0.1/E00/T02，IF-04、IF-05 的键盘与产品屏选型 ADR 改为 kyto/0.1/E00/T01、kyto/0.1/E00/T00，IF-08 的器件选型改为 kyto/0.1/E00；IF-09 的状态改为“跨项目（kyto，ADR-0031、ADR-0036）”；IF-20 的状态列末尾加“；HIL 工具与注入、采集设备为跨项目（kyto，ADR-0036）”，与跨项目条目新增的两行一致，行号不变。
  - 跨项目条目：K7 导言末句的“硬件由 kyma（电气）与 kyto（结构）承担，两仓在 ADR-0031 合入之后建立（private），0.1 只做比较与选型”改为硬件由 kyto（电气、结构与 HIL；原 kyma 按 ADR-0036 并入并归档）承担，仓库在 ADR-0031 合入之后建立（private，按 ADR-0036 决策 12 转公开），kyto 0.1 做比较与选型，并交付 HIL 工具首版（kyto 0.1「HIL 首版」kyto/0.1/H00，ADR-0036 决策 4–9）。硬件六行的项目列改为“硬件（kyto）”与 kyto，“时间与决定”中三个选型 ADR 的编号改为 kyto/0.1/E00/T00–T02，形态 ADR 的编号改为 kyto/0.1/M00/T01，“kyma，未排期”改为“kyto，未排期”。K7 在 R05 样机一行之后新增两行：kyto「HIL 工具与实验台」（固定提交的 HIL 工具：运行流程与摘要不符时拒绝运行，网络启动标记的核对与退回 SD 卡判失败，上电与断电的独立确认与启动超时、缺启动标记两个故障的注入，固件版本与登记行不一致判失败的判定原语，Pi 5 板型描述与实验台自检；DR16、DR17、IF-20；落点为 krepi/0.1/F00/T04 起的 Pi 5 判据；ADR-0036 决策 7、8）与 kyto「HIL 输入注入与显示采集」（注入器与采集设备的比较与实验台集成；IF-04、IF-05、IF-20；落点为 0.2「设备权限、输入与显示」与 0.3「多核收益与满载交互」；最早承接时点为 krepi 0.2 实例化之前，ADR-0036 决策 9）。
- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/F01/T04、krepi/0.1/F01/T05 两个状态行中的 kyma 改为 kyto，电源选型 ADR 的编号改为 kyto/0.1/E00/T02；发现登记的改动见下文；“下一步”不改。
- 本页“说明”的“krepi 编号的变更”一条末尾加本节一句。
- 核对后不改，随 krepi/0.1/F00/T04 的拆分由第 4 步改写（ADR-0036 决策 7；第 4 步在第 5 步之后执行，见本节导言）：0.1 阶段计划阶段门第 3 条中的“HIL 回归清单（krepi/0.1/F00/T04 D5）”；K5 组织原则“公开仓库、托管 CI 与 HIL 私有收据库”中 HIL 的运行方式（“HIL 由私有库 … 拉取 CI 制品并本地运行”与“ktema 脚本”，本步只换库名），与紧接的“QEMU 先行，Pi 5 经 HIL”一条和 F00 节导言一起改，以免同一组织原则列表前后矛盾，届时交 krepi 会话审；组织原则“QEMU 先行，Pi 5 经 HIL”中“只经 krepi/0.1/F00/T04 的 HIL 命令运行”；F00 节导言中 T04 的交付与 krepi-hil 的建库时点；F00 退出条件第（2）项与“关闭的需求”中 DR16、DR17、IF-20、DR45 的 T04 部分；krepi/0.1/F00/T04 任务行（含原 D4 中改写 krepi `docs/conventions/testing.md` 继电器状态可回读说法的一句：ADR-0036 决策 7 的 krepi 部分没有列出它，「HIL 首版」只改 kyto 的文档，第 4 步的 krepi 计划变更保留这一句）；推进队列第 23 位的目标；krepi/0.1/F02/T02 D5 的“由 krepi/0.1/F00/T04 的拉取脚本核对”（拉取脚本在 ktema、摘要核对在「HIL 首版」，按决策 7 依赖不改、判据读作经 HIL 运行取得，是否改写由第 4 步定）；目标全集“0.1 承接的旧任务”中 krepi/0.1/F00/T04 一行与覆盖矩阵 DR17 的 0.1 落点；0.1 状态中 krepi/0.1/F00/T04 的状态行与 OD-K26；本页“任务对照”中 system/M17/T02 的去向（本页的四种去向写法中没有“其他项目”，由第 4 步定写法）。
- 核对后不改，在 ADR-0036 之下仍成立：已 COMPLETE 的 krepi/0.1/F00/T02、krepi/0.1/F00/T03、krepi/0.1/F00/T06、krepi/0.1/F00/T07 任务行中 krepi-hil 与 krepi/0.1/F00/T04 的写法（TS-05）；krepi 交付计划中阶段表的“Pi 5 夜间 HIL 回归为绿”、“依赖”一节的工程基座与验证分级 A0 中 HIL 的写法；目标全集 DR17 的证据要求（“HIL 独立确认上电与网络启动确实生效，不靠目视；实验台配置写进登记表”，是 krepi 对证据的要求，由谁交付见跨项目条目；“实验台配置写进登记表”按护栏 7 读作设备型号与实例配置的提交与摘要，配置本身只在 ktema）、DR16 的复验、0.2「R04 交互闭环」与 0.3「多核收益与满载交互」的 HIL 证据路径和 IF-20 的落点；0.1 状态导言对 ADR-0018 当日决定的转述、OD-K03 的结案记录，以及 KD-86、KD-88 中开工时的观察（五个私有仓库含 kyma）；本页“旧待决定事项对照”中 OD-05 的说明与此前各节（当时的去向与写法）。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 待负责人决定事项的变化

- 无。OD-K26（krepi/0.1/F00/T04 在 ADR-0036 与拆分它的 krepi 计划变更合入之前不开工）留在 0.1 状态页，第 4 步的计划变更合入后删去。

### 发现登记的改动

- KD-42：发现中的仓库列举“以及将照抄 kamp 的 kyma、kyto”改为“以及照抄 kamp 的 kyto”；建议归属由“九个仓库的钩子一起改（kyma、kyto 照抄 kamp 的钩子，建仓时不单独修，ADR-0031 决策 4）”改为“八个仓库的钩子一起改（kyto 照抄 kamp 的钩子，建仓时不单独修，ADR-0031 决策 4；kyma 已按 ADR-0036 归档为只读，不再改）”。KD-42 留在 0.1 状态页的发现登记。
- KD-49：私有仓库用量中的“以后的 `casxi-lab/krepi-hil`”改为“以后的 `casxi-lab/ktema`”；其余不变。
- 没有新增或删去的条目。改动都在原行内；目标全集跨项目条目表新增的两行与 krepi 交付计划新增的 kyto 一条（K8，`casxi-build@f74825c9:plans/krepi.md:249`）都在发现登记所引的行之后（所引的目标全集行号最大为 `:350`（KD-58），krepi 交付计划行号最大为 `:229`），这些行号不变；KD-48、KD-49、KD-86、KD-88 所引的 `casxi-build@f74825c9:plans/krepi.md:10`、`:13`、`:117` 与 `casxi-build@f74825c9:plans/krepi-0.1.md:105`、`:229` 仍指原来的内容（`:10` 与 `:105` 中 runner 的句子不改）。

## krepi/0.1/F03/T08 开工时的计划变更（2026-11-10）

2026-11-10（America/Los_Angeles）：负责人在 krepi/0.1/F03/T08 开工前以结构化问题对开工记录草稿所留的 8 个问题作出决定（[开工记录](../progress/history/krepi/2026-11-10-f03-t08-start.md#开工时的决定2026-11-10)），其中 Q4（额外的 legacy 向量）与 Q6（调用环与自调用）都未取执行者推荐的选项：Q4 取计划变更，扩大冻结的向量；Q6 恢复 endpoint 的绑定接收线程并在 call 时检测调用环，绑定所需的权利要写进已合入的 capabilities 契约，这一部分按开工记录的停止条件 9 经同一次计划变更加进本任务行（同 krepi/0.1/F03/T09 开工时的 Q3）。按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。改 4 个任务行（`casxi-build@bd4f6443:plans/krepi-0.1.md:279`、`:284`、`:287`、`:452`，行数都不变）；其中只有 krepi/0.1/F03/T08 由本次开工，它的分母按改写后的任务行冻结（冻结的向量由 214 项增为 272 项）；krepi/0.1/F03/T03、krepi/0.1/F03/T04 与 krepi/0.1/V05/T00 都没有开工记录，没有冻结的分母受影响。四行的判据条数（krepi/0.1/F03/T08 5 条，另三行各 6 条，TS-02）、依赖列与验收依赖、不含列、预算与推进队列的位次都不变；没有新增或作废编号，旧编号的去向不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3。

### 改动的任务行

- krepi/0.1/F03/T08 D4（Q4）：冻结的 legacy 测试向量清单的来源加 waits 的 `src/objects/tests/wait_contract.rs`、`src/objects/tests/wait_resources.rs`、`src/execution/tests/waits.rs`、`src/execution/tests/wait_capacity.rs`、`src/abi/notification`、`src/abi/waits` 与 `src/verification/waits`（41 项），scheduler 的 `src/objects/tests/activations.rs` 中 DR06 之外、开工记录列出的激活 7 项（激活序号与激活的 claims、stops、receipts，其中 3 项是多核的激活测试，按 CPU 的部分在 0.2）与 `src/abi/clock`（17 项），写明四份合计 272 项。依据：KD-105 把等待记录的 4 项与串行激活的部分、KD-113 把执行管理器的等待测试 8 项交给本任务，其中 KD-105 写“读法不允许时走计划变更”；另有 39 项（`src/abi/notification` 16、`src/abi/waits` 7、`src/abi/clock` 10、`src/verification/waits` 6）没有任何任务行冻结。负责人选择两部分都纳入；未选的做法是不纳入（推荐项），或只纳入 KD-105、KD-113 交来的 19 项（分母 233）。新增的 58 项由开工记录的附录 A5 冻结（`activations.rs` 的取法与条数的实测都写在那里）；它们多数断言 krepi 中没有的机制，“对应入口”写不适用及理由，`src/abi/clock` 的 10 项在 krepi 中没有对应的操作（EL0 直接读计数器）。
- krepi/0.1/F03/T08 交付物与 D1（Q6）：交付物加“另改 `docs/domains/objects-capabilities` 下 capabilities 组件 `contract.md` Rights 一节的线程 CONTROL 一格，加上 endpoint 创建时绑定接收线程”；D1 第一点之后加一点：endpoint 在创建时绑定一个接收线程，RECEIVE 只对它有效；call 检测自调用与调用环，以固定错误拒绝、不写状态，检测的工作量上界写入契约；capabilities 契约的这一格随之改写，复核它与该契约其余各节一致，结果写入批记录。依据：新设计中接收方原本由 RECEIVE 权决定，call 入队时不知道谁会接收，只有恢复绑定才能检测调用环（legacy 的绑定见 `docs/features/kernel/ipc.md:86–98` 与 `src/objects/endpoints.rs:76–77`，原型树）；绑定以持 CONTROL 的线程 capability 在创建时给出，而 capabilities 契约 Rights 一节的线程 CONTROL 一格（krepi `docs/domains/objects-capabilities/capabilities/contract.md`@`8af7f86` :184）只写生命周期与调度组件改变其执行的操作。同一契约的 Endpoint 一行（“RECEIVE: `receive`”，:185）与错误表的 `PermissionDenied`（只指 entry 缺少所需权利，:629）不改：“调用者是绑定线程”读的是 endpoint 的状态，不是权利，开工记录把非绑定线程的拒绝写成 ipc 自己的对象状态错误。capabilities 契约由已结案的 krepi/0.1/F03/T07 交付，TS-05 不重开它，改动与复核由发起变更的本任务承担。负责人未选的做法是不检测（推荐项），契约写出经嵌套调用回到上游或自调用时的后果与 EL0 的责任。
- krepi/0.1/V05/T00 D1（Q6）：规格来源的括注由“`krepi/0.1/F03/T07` 入库，@ 提交”改为加上“Rights 一节的线程 CONTROL 一格经 `krepi/0.1/F03/T08` 改写”，判据的其余文字不变。依据：D1 含“CONTROL 权利的定义”，而 krepi/0.1/F03/T07 的关闭记录已把这一行的“@ 提交”写定为 `5e3c8d8`（TS-05 不改那份记录）；krepi/0.1/F03/T08 的关闭记录把 PR 2 的合并提交与 capabilities 两份文件在该提交上的 SHA-256 写为这一行的“@ 提交”，取代 `5e3c8d8`（krepi/0.1/V02/T00 D1 仍为 `5e3c8d8`，objects 契约不改）。依赖列不改：它的验收依赖 krepi/0.1/V02/T03（`casxi-build@bd4f6443:plans/krepi-0.1.md:414`）以 krepi/0.1/F03/T08 为验收依赖，所以它不能在后者的 PR 2 合并之前开工，不需要 krepi/0.1/F03/T09 为 krepi/0.1/V01/T00 设的那种停止条件。
- krepi/0.1/F03/T03 D5、krepi/0.1/F03/T04 D4（Q4）：向量来源的括注由“legacy `src/waits` 与 `src/notifications` 的主机测试”“legacy `src/scheduler` 的主机测试”分别改为加上“`krepi/0.1/F03/T08` D4 另列的来源”，使两行的“契约冻结的测试向量”包含附录 A5 的 41 项与 17 项；判据的其余文字不变。
- 核对后不改：
  - krepi/0.1/F04/T08（`casxi-build@bd4f6443:plans/krepi-0.1.md:322`）：D2 的“endpoint、notification 与子进程 3 组调用，所需权利、配额与回滚”没有列举参数，多出的接收线程参数与它所需的 CONTROL 由它的开工记录按 ipc 契约写进创建契约；绑定线程所在进程销毁时结算其 endpoint 上排队的 call，属 D4、D5 的“进程销毁与回收按续作点分步，每步的工作量上界写入契约”。
  - krepi/0.1/F04/T00（`casxi-build@bd4f6443:plans/krepi-0.1.md:314`）：v1 清单多出的 `DEADLOCK` 状态按 D1 的“每项记 op、版本、参数、所需权利与错误码”收入，清单上限（≤40 项）计的是调用，不受影响。
  - krepi/0.1/F03/T02（`casxi-build@bd4f6443:plans/krepi-0.1.md:286`）：D5 的 ipc 向量来源（`src/ipc` 与 `src/abi/ipc`）不变；绑定与调用环检测按契约实现，D1 的用例不增加。
  - krepi/0.1/F04/T05（`casxi-build@bd4f6443:plans/krepi-0.1.md:319`）：D1 的 v1 调用清单不变，D3 的强杀用例照旧。
  - krepi/0.1/V06/T00、krepi/0.1/V07/T00、krepi/0.1/V04/T00（`casxi-build@bd4f6443:plans/krepi-0.1.md:465`、`:479`、`:439`）：D3 的“冻结的 legacy 测试向量（文件 @ `legacy/2026-11-03`，N 条）”按契约 @ 提交的条数，N 随之为 48、93 与 45。
  - krepi/0.1/F03/T01（`casxi-build@bd4f6443:plans/krepi-0.1.md:285`）：capability 表只按位核对权利，不受线程 CONTROL 一格的文字影响。
  - krepi/0.1/F03/T07（`casxi-build@bd4f6443:plans/krepi-0.1.md:278`，已结案，TS-05）：任务行不改，见上。

### 任务行以外的文字

- 核对后不改：[0.1 阶段计划](krepi-0.1.md) F03 节导言中的 legacy 来源清单（“`src/objects`、`src/capabilities`、`src/ipc`、`src/waits`、`src/notifications`、`src/scheduler` 只提供规则与主机测试”）本来就不是全集（`src/abi/ipc`、`src/execution` 已是其中任务的向量来源），退出条件与“关闭的需求”不受影响；[目标全集](krepi-target-scope.md) 与 [krepi 交付计划](krepi.md) 没有写这些向量与 endpoint 的接收方；[0.1 状态](../progress/projects/krepi-0.1.md) 中 krepi/0.1/F03/T03、krepi/0.1/F03/T04、krepi/0.1/F04/T08、krepi/0.1/V05/T00 四行不改。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 发现登记的改动

- KD-105、KD-113：本任务的部分由 Q4 的改写纳入（等待记录 4 项与激活序号及 claims、stops、receipts 的 7 项，`waits.rs` 7 项与 `wait_capacity.rs` 1 项），两条的建议归属一栏注明，其余部分仍在，不删。
- 开工记录草稿所记“39 个 legacy 测试没有任务行冻结”一条（占位 KD-NEW-F03T08-5）由 Q4 的改写处置，不登记。
- 同一 PR 新登记的 KD-134（调用环错误的输出来源与信息流边界 F2）由 Q6 引出，交实例化 0.2 之前的保密性复核，与本节的任务行改动无关；同一 PR 随开工记录做的其他改动（KD-52、KD-61、KD-100、KD-106、KD-125 的注明，新登记的 KD-131–KD-133）也与本节无关。

## formal calibration 每周结果交 krepi/0.1/V00/T05（2026-11-10）

2026-11-10（America/Los_Angeles）：KD-117 指出 krepi/0.1/V00/T06 关闭后 `formal calibration` 每周运行（每周三 13:23 UTC，第一次定时运行在 2026-11-11），结论不是 VERIFIED 时作业为红但不阻断合并，没有任务行或规则写明谁查看结果、失败时怎样登记，与 KD-41 所记金丝雀的情形相同（[V00/T06 关闭记录](../progress/history/krepi/2026-11-10-v00-t06-close.md)）。负责人 2026-11-10 以结构化问题决定并入 krepi/0.1/V00/T05 D6（推荐），与金丝雀按同一条处理，不另立任务行。在 krepi/0.1/V00/T05 开工之前，每周结果照常写入作业制品（保留 90 天），没有人定期查看与登记。本节按 TS-06 登记改动的任务行。

### 改动的任务行

- krepi/0.1/V00/T05：交付物的“金丝雀每周结果的查看规则”改为“金丝雀、`formal calibration` 每周结果的查看规则”；D6 末尾一句改为同时写定两项每周结果由谁查看、结论记在哪里、重跑由谁授权与各结论的处理（校准运行重跑后仍不是 VERIFIED 时登记发现并写明修复归属），规则写在证明驱动开发规范的“金丝雀”一条，开工前两项的定时运行各冻结为清单，逐次补查一次。任务未开工，没有开工记录，没有冻结的分母受影响；判据条数不变（6 条，TS-02）。验收依赖不变：`formal calibration` 由 krepi/0.1/V00/T06 交付，它已在依赖列，已 COMPLETE。预算不变：这一句只改 casxi-build（规范一条、历史记录与发现登记），不增加 krepi 的 PR，也不运行完整门。推进队列不变：负责人只指定归属，没有调整位次。没有新增或作废编号。

### 发现登记的改动

- KD-117 的建议归属：原为“负责人决定：经计划变更与 KD-41 一并交 `krepi/0.1/V00/T05` D6，或另立 S 级任务行”；改为 krepi/0.1/V00/T05 D6。KD-117 留在 0.1 状态页的发现登记，由该任务的开工记录纳入。

## 拆分 krepi/0.1/F00/T04 的计划变更（2026-11-10）

2026-11-10（America/Los_Angeles）：按 [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 7 与决策 15 第 4 步拆分 krepi/0.1/F00/T04；负责人的决定（含推荐项）、会话推出与送审见 [拆分记录](../progress/history/krepi/2026-11-10-f00-t04-split.md)（原话在项目组工件目录，不入库）。工具部分已由第 3 步新设的 kyto 0.1「HIL 首版」kyto/0.1/H00/T00–T03 承接（[随 kyma 并入 kyto 的计划变更](#随-kyma-并入-kyto-的计划变更2026-11-10)，casxi-build PR #304，main@`f74825c`）。krepi 部分保留编号与推进队列第 23 位：版本登记表、按 kyto 运行计划格式写成的 HIL 回归清单、ktema（由 kyto/0.1/H00/T02 建立）中 krepi 一侧的脚本与配置（拉取脚本、回归清单的绑定、收据核对与夜间定时）、以固定提交的 kyto 工具对自检镜像连续 3 次冷启动 PASS、至少 1 次夜间运行；krepi 不再提供 HIL 的 `cargo xtask` 命令。「HIL 首版」的固定提交可用写成 D4 中判据级的跨项目前提，写在判据里、不进依赖列（ADR-0036 决策 7）；按负责人决定 1，不取决策 7 沿用的 ADR-0031 决策 8 的做法（先开工，前提未满足时保留已完成判据并记 BLOCKED），改为开工前由负责人暂停，状态页记 BLOCKED（TS-18），解除条件为 kyto/0.1/H00 的关闭记录合入（解除的做法见下文 0.1 状态一条）。所指提交由 kyto/0.1/H00 的关闭记录写明，[kyto 0.1 阶段计划](kyto-0.1.md#依赖) 记反方向的前提。负责人经提问对四个问题作出决定（[拆分记录](../progress/history/krepi/2026-11-10-f00-t04-split.md#负责人的决定与落点)）：「HIL 首版」关闭前本任务不开工，验收依赖只留 krepi/0.1/F00/T06，触发检查加第 12 行，krepi/0.1/F02/T02 D6 在本步改写。执行顺序为第 3 步 → 第 5 步 → 第 4 步（负责人 2026-11-10 决定，见 [随 kyma 并入 kyto 的计划变更](#随-kyma-并入-kyto-的计划变更2026-11-10) 的导言）：kyto 已于 2026-11-10 转公开（[kyto 转公开记录](../progress/history/maintenance/2026-11-10-kyto-public.md)，casxi-build PR #309），本步在其后。变更经负责人批准（TS-06），只记录负责人决定，按 TS-03 不计入任何任务预算；合并前照 [随 kyma 并入 kyto 的计划变更](#随-kyma-并入-kyto-的计划变更2026-11-10) 中 K1–K8 的做法经本机的会话消息送 krepi 0.1 的协调会话审，各轮结论记入拆分记录。按 TS-06 登记：

- 没有新增或作废编号，旧编号的去向不变。改动 krepi 的 2 个任务行（krepi/0.1/F00/T04 与 krepi/0.1/F02/T02 的 D6；kyto/0.1/H00/T02 不含列的措辞见下文 kyto 一条；`casxi-build@0afa9fa4:plans/krepi-0.1.md:230`、`:265`，都在原行内改写，行数不变），两者都没有开工记录，没有冻结的分母受影响。
- krepi/0.1/F00/T04 的判据仍为 6 条（D6 仍为“V：无（不新增内核入口）”）；验收依赖由 krepi/0.1/F00/T03、krepi/0.1/F00/T06 改为只有 krepi/0.1/F00/T06；预算仍为 M、≤4 PR，写明 krepi 与 ktema 合计的计法。krepi/0.1/F02/T02 的判据条数（6 条）、依赖、不含与预算不变。
- 推进队列的位次与所属检查点 `v0.1.0-dev.1` 不变。删去的依赖已 COMPLETE，链深只计未完成任务，`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3（不含列中的 kyto 编号不计入 krepi 的移交；跨项目前提不进依赖列，脚本不解析）。本任务记 BLOCKED 后，脚本按护栏 9 报告的传递下游为 10 个未完成任务：krepi/0.1/F02/T02、krepi/0.1/F02/T03、krepi/0.1/F04/T07、krepi/0.1/F04/T09、krepi/0.1/F04/T10、krepi/0.1/F05/T01、krepi/0.1/F05/T02、krepi/0.1/F06/T01、krepi/0.1/V00/T04、krepi/0.1/V00/T10。
- 验收依赖含本任务的 krepi/0.1/F02/T02、krepi/0.1/F04/T10、krepi/0.1/F05/T02、krepi/0.1/V00/T10 不改依赖（决策 7），读法见下文“下游任务的读法”。
- 对检查点与阶段门的影响：检查点门第 5 项对每个检查点要求标签前最近一次夜间 HIL 运行为 PASS，而夜间运行由本任务 D5 产生，所以 `v0.1.0-dev.1` 到 `v0.1.0-dev.4` 与 `v0.1.0` 的标签都要等「HIL 首版」关闭、本任务完成夜间运行（`v0.1.0` 另按阶段门第 1、3 条）。这一依赖由 ADR-0036 决策 7 已隐含；负责人决定 1 使本任务的准备也推迟到「HIL 首版」关闭之后。风险（交负责人知悉）：kyto/0.1/H00/T03 D4 需要板上插有含可启动内容的 SD 卡，记 NOT RUN 时「HIL 首版」不能关闭，进而推迟这些标签；卡内载荷可能在固件退回 SD 卡启动时改写 EEPROM，登记为 kyto 的 MD-02。ADR-0036 复核条件第 1 条在「HIL 首版」交付时核对这一等待。

### 改动的任务行

- krepi/0.1/F00/T04（原判据的去向与新判据；会话按规则推出的各项在拆分记录的“会话推出”一节）：
  - 交付物：原为公开 krepi 中 Pi 5 HIL 的 `cargo xtask` 命令、HIL 回归清单与只记版本的登记表，私有 krepi-hil 中的实验台配置、拉取脚本、夜间定时、自检镜像与收据库；改为公开 krepi 中机器可读的版本登记表与 HIL 回归清单（条目按固定提交的 kyto 运行计划格式的字段写成，CI 镜像条目的启动载荷摘要与每个条目的期望固件版本由绑定填入），以及 krepi `docs/conventions/testing.md`、`AGENTS.md`、`CONTRIBUTING.md` 与三份移植记录中板上运行、继电器、串口采集与登记表说法的改写；ktema（由 kyto/0.1/H00/T02 建立）中 krepi 一侧的脚本与配置：拉取脚本（按所引登记行所记的工具提交取得并构建 kyto 工具，取被测制品）、回归清单的绑定、收据核对与夜间定时配置，它们不计入登记行的实例配置，所用脚本与配置的 ktema 提交记在判定记录与历史记录（会话推出）；以登记行所记提交的 kyto 工具（首行即固定提交）对自检镜像做 3 次冷启动与夜间运行，收据提交到 ktema。HIL 工具与 kyto 一侧的实例配置由「HIL 首版」交付；承接 system/M17/T02 中 krepi 一侧的部分。
  - 验收依赖：删去 krepi/0.1/F00/T03（决定 2）。拆分后本任务不再用它的串口与收据模块，串口采集与收据由 kyto 工具完成；负例所用的测试 ELF 经 krepi/0.1/F00/T06 的制品取得，后者依赖 krepi/0.1/F00/T03。
  - D1（原“登记表与私有库”，新“版本登记表与 krepi 文档”）：登记表改为机器可读、只追加行（会话推出）；每行在原有各列之外加其他固件版本，`config.txt` 摘要扩为 `config.txt`、DTB 与 overlay 的来源与 SHA-256（会话推出：使收据所用的启动载荷可追溯，D3 的绑定按 DTB 与 overlay 两列取文件，`config.txt` 从所取 krepi 提交中取再与该列核对；DTB、overlay 两列是护栏 7 所列字段之外的补充，护栏 7 的字段清单是最低要求；它们改变时的读法见下文“下游任务的读法”），再加供电确认所用测量设备的型号、所用 kyto 工具提交与实验台硬件版本（护栏 7，ADR-0036 决策 6），以及 EEPROM 配置（`BOOT_ORDER`、`TFTP_PREFIX` 等）的 SHA-256（内容只在 ktema）与 SD 卡状态（有无与内容摘要；这两列为第 1 轮评审所加：启动顺序与 TFTP 前缀由 EEPROM 配置决定，退回 SD 卡时卡内载荷可能改写 EEPROM，见 kyto 的 MD-02）；“私有配置在 krepi-hil 中的提交与摘要”改为 kyto 工具读取的实验台实例配置文件（即收据所记者）在 ktema 中的提交与 SHA-256（会话推出：krepi 一侧的脚本与配置不计入，改它们不使登记行失效），krepi 中只写中性说法“私有的实验台实例”与提交 SHA、摘要，不写库名。D4 先用首行，只追加的规则下首行不能改（会话推出）。首行按开工时实验台的固件启动日志填写，2026-11-10 的版本只作参考（第 1 轮评审：本任务推迟到「HIL 首版」关闭后开工，其间固件可能变化）；首行的 `config.txt`、DTB 与 overlay 三列按自检载荷在 kyto 一侧实例配置中固定的文件填写（首行时还没有 krepi 的 `config.txt`）；工具提交填固定提交；该行的 EEPROM 与 BL31 版本由 kyto 工具按 D3 绑定填入的期望固件版本判定（原为“一次实机启动日志”；初稿写“以 D4 收据中的固件启动日志核对”，没有写由谁核对）。追加行的条件写确定（第 1 轮评审）：D4 的运行因固件版本与该行不符判 FAIL，或收据核对因实验台硬件版本、实例配置 SHA-256 不符判为不作证据时，按 D4 收据追加一行（工具提交与所用的登记行相同），以新行重跑；因工具提交不符判为不作证据时不追加行（初稿的写法下也能追加，与 D4 要求的工具提交相冲突）；追加行记新的工具提交时（D4 因工具缺陷重跑，或以后的任务），该提交须在 kyto main 的托管 CI 通过，运行 ID 写入追加该行的 PR。原 D1 的建库移到新 D2。原 D4 中改写 krepi `testing.md` 继电器可回读说法的一句移入本条（原写的 `testing.md:48` 已过时，按 krepi main@`e823ddc` 为 “Board runs” 一节的 :970–971，并去掉同句的 “(planned)”）；另加（会话推出）：“Entry points” 一节的板级入口一句（:948–953）；“Board runs” 一节中登记表的位置与只认登记实验台收据的说法（:977–980）；`testing.md:418` 与 `krepi@e823ddc:CONTRIBUTING.md:31` 中 serial-capture 的说法改为本地诊断工具、不作证据；`krepi@e823ddc:AGENTS.md:18` 与 `krepi@e823ddc:CONTRIBUTING.md:205–208` 去掉登记表的 “(planned)”、链接登记表，并写明固件、工具或实验台改变即需重新取得；三份移植记录 `docs/porting/tools-qemu.md:286–288`、`docs/porting/tools-tty.md:172–175` 与 `docs/porting/tools-serial_capture.md:337–339` 中以 “krepi obtains” 开头、写在 HIL bench (planned) 上重新取得的一句改为：板上运行用 kyto 实验台工具自己的串口传输，本模块不在实验台上使用，其在真实适配器上的行为不作为证据重新取得；`tools-tty.md:181–182` 中实验台结果须显示生效设置的一句删去（第 1 轮评审：初稿写由 kyto 实验台工具按回归清单在 Pi 5 上重新取得，等于声称这些 krepi 模块的板上证据已经取得，与 serial-capture 不作证据的改写矛盾）；其余移植记录见下文“下游任务的读法”。`testing.md` 中证据来源只有两种的一句仍归 krepi/0.1/F00/T05 D1（会话推出）。
  - D2（原“拉取与运行”，新“ktema 与拉取脚本”）：ktema 由 kyto/0.1/H00/T02 建立（决定 1 之下它先开工；建库授权按 ADR-0036 决策 6 转给 ktema），本条以其建立记录的链接与一次回读勾选（会话推出）；拉取脚本留在本任务，按所引登记行所记的 kyto 工具提交取得并构建 kyto 工具（D4 先用的首行所记即固定提交）、工作树干净（会话推出；工具提交取自登记行为第 1 轮评审所改：初稿写 D4 所说的固定提交，换工具提交并追加登记行后拉取脚本与夜间配置仍会用旧提交，也与 `casxi-build@0afa9fa4:plans/krepi.md:249` 所说所用 kyto 提交只记在收据与版本登记表不一致），按提交取 krepi、按 SHA-256 取 krepi/0.1/F00/T06 机制上传的 CI 镜像制品并对照 `images.json` 核对，提交不同或摘要不符时拒绝运行、不调用 kyto 工具，拒绝记录提交到 ktema（2 个负例，原为 1 个；新增的“制品中的提交与所取的 krepi 提交不同”为会话推出）。原 D2 其余各项的去向：一次无人值守完成上电、TFTP 发布、串口采集、断电与收据写出 → kyto/0.1/H00/T00 D5（模拟设备）与 kyto/0.1/H00/T03 D2（实验台）；发布到 TFTP 目录的副本摘要不符时拒绝运行 → kyto/0.1/H00/T01 D2；收据的内容 → kyto/0.1/H00/T00 D4 的收据格式；自检镜像的固定 → kyto 一侧的实例配置（kyto/0.1/H00/T03 D1）；“以它连续 3 次冷启动 PASS” → 新 D4；“重的构建步骤经项目组的 `heavy.sh` 运行”一句删去（会话推出：由项目组规则的通则约束）。
  - D3（原判据无标题，内容为网络启动标记与退回 SD 卡；新“HIL 回归清单、绑定与收据核对”）：原 D3 → kyto/0.1/H00/T01 D3（判定与负例）、kyto/0.1/H00/T03 D4（实验台上的退回 SD 卡）。新 D3 承接原 D5 的回归清单：入库 krepi，条目按固定提交的 kyto 运行计划格式的字段写成，krepi 的期望内容写在条目中，CI 镜像条目另写 `config.txt` 在 krepi 中的路径，CI 镜像条目的启动载荷摘要与每个条目（含首项）的期望固件版本留给 ktema 中的绑定填入，绑定的输出才是该格式的运行计划（会话推出；路径与“含首项”为第 1 轮评审所加）；首项为按 SHA-256 引用的自检镜像（冷启动 3 次，标记约束只取板型描述中的固件与网络启动标记），启动载荷每个文件都取自 kyto 一侧的实例配置、不经登记行（第 1 轮评审）；CI 镜像条目以 `images.json` 中的名称指明载荷，所取的 CI 构建为默认镜像或测试构建。绑定（会话推出）：内核映像的摘要取自 `images.json`；`config.txt` 取自所取 krepi 提交中条目所写的路径，再与所引登记行的 SHA-256 核对（第 1 轮评审：`config.txt` 是 krepi 自己写的内容，ADR-0035 决策 5 定装载项，初稿从登记行取）；DTB 与 overlay 的来源与 SHA-256 取自所引登记行；每个条目（含首项）的期望固件版本与登记行引用取自该登记行，D1 的固件版本核对即工具对这些期望值的判定（第 1 轮评审）；绑定是确定的，同样的输入得到同样的运行计划，输出的 SHA-256 随收据记入 ktema（第 1 轮评审）。1 例只合成、不上板：`config.txt` 与所引登记行用提交到 ktema 的测试文件与测试行（不入登记表），合成结果通过 kyto 工具的格式校验，摘要与期望值等于 `images.json` 与该测试行，以同样的输入再合成一次得到同一 SHA-256。3 个负例，条数不变（会话推出）：`images.json` 中没有条目所名的镜像、实验台实例配置文件或所取 `config.txt` 的 SHA-256 与所引登记行不一致时拒绝运行；收据核对中，收据的工具提交、实验台硬件版本或实例配置的 SHA-256 与所引登记行不一致，收据中运行计划的 SHA-256 不等于按同一 krepi 提交、`images.json` 与所引登记行重做的绑定输出，或收据被工具标为非证据（kyto/0.1/H00/T01 D2）时，不作证据，判定记录提交到 ktema（kyto 工具不读 krepi 的文件，登记行的一致由 krepi 一侧核对）。`config.txt` 的条件与收据核对的后两项是第 1 轮评审所加，与原条件并列：运行计划的比对使下游不能手写运行计划绕开绑定，运行计划中的期望值漏写或写错也能发现；非证据标记使工作树干净不只在 D4 查一次。
  - D4（原判据无标题，内容为独立确认与故障注入；新“前提与自检镜像的 3 次冷启动”）：原 D4 的独立确认 → kyto/0.1/H00/T02 D2、D5；两个故障 → kyto/0.1/H00/T01 D4、kyto/0.1/H00/T03 D3；测量硬件的采购授权 → kyto/0.1/H00/T02 D2（ADR-0036 决策 7）；`testing.md` 一句 → 新 D1。新 D4：前提为 kyto/0.1/H00 的关闭记录已合入本仓库并写明固定提交，D1 首行的工具提交与 D3 所用的运行计划格式都取它，本任务在前提满足后开工（决定 1）；在 D1 所说的登记行所记的实验台上，以 D2 取得的工具一次调用运行 D3 绑定的回归清单，首项 3 次冷启动均 PASS，收据中的工具提交等于所用登记行所记的工具提交、工作树干净（会话推出），每份收据经 D3 的收据核对；因工具缺陷未 PASS 时登记发现，新的工具提交可用后追加登记行重跑（第 1 轮评审：本条是第一次在实机上跑同一条目内的多次冷启动，kyto/0.1/H00/T03 D2 是 2 个条目各 1 次）；历史记录写每次运行收据所在的 ktema 提交、所用 krepi 一侧脚本与配置的 ktema 提交与收据的 SHA-256（第 1 轮评审：初稿只写“ktema 提交”，所指不清）；自检收据引用所用的登记行，只证明登记的实验台可用，不作为 krepi 功能的证据（会话推出）；动手的步骤与 NOT RUN 按 TS-11。
  - D5（原判据无标题，内容为固件版本判定、回归清单与夜间运行；新“夜间运行”）：原 D5 中固件版本与登记行不一致判失败的判定原语 → kyto/0.1/H00/T01 D5（期望值由运行计划给出），期望值取自登记行由新 D3 的绑定承担；回归清单 → 新 D3；“`cargo xtask` 提供按清单运行的入口”删去，由 kyto 工具一次调用按多条目运行计划运行承接（[kyto 0.1 阶段计划](kyto-0.1.md#kyto01h00-hil-首版) 的「HIL 首版」导言）；夜间定时配置与至少 1 次夜间运行留在 D5：每次取 krepi main 上 CI 已成功并上传镜像制品的最新提交，绑定到该提交中登记表的最后一行，经 D2 拉取、D3 绑定，以该行所记的工具提交运行，每份收据经 D3 的收据核对；CI 未跑完或制品已过期的提交跳过，不算拒绝运行，以免误报发现（第 1 轮评审：初稿写取 krepi main 的最新提交、以固定提交运行）；“夜间变红时登记发现”写成判为 FAIL、实验台故障、被拒绝运行，或经收据核对不作证据时登记发现（会话推出：kyto 的判定有 PASS、FAIL、实验台故障三种；不作证据一项为第 1 轮评审所加）；夜间仍至少 1 次收据，不要求 PASS（阶段门第 3 条另要求关闭前最近一次夜间运行 PASS）。
  - D6 不变。
  - 不含：加 HIL 工具与 kyto 一侧的实例配置（目标全集跨项目条目 kyto「HIL 工具与实验台」，由 kyto/0.1/H00/T00–T03 交付，护栏 2）、HIL 的输入注入与显示采集（kyto「HIL 输入注入与显示采集」）、收据来源规则与已知失败台账（krepi/0.1/F00/T05）；原有各项不变。
  - 预算：仍为 M、≤4 PR，写明 krepi 与 ktema 合计：ktema 中只提交收据、拒绝记录或判定记录的提交不计，脚本、配置与仓库设置的改动计为 ktema 的 PR（会话推出：计法以 [kyto 交付计划](kyto.md#任务行与执行)“软件任务”为基础，另把只提交拒绝记录或判定记录的提交算作不计）；casxi-build 的记录 PR 不计（TS-03），用尽按 TS-07 停止。
- krepi/0.1/F02/T02 D6（决定 4，按 TS-06 登记）：原文“写明 EEPROM 与固件版本、`config.txt` 摘要、电源与散热配置、断电、TFTP 回滚与 SD 恢复命令；”改为“写明 EEPROM 与固件版本、`config.txt` 摘要、电源与散热配置、SD 恢复命令，断电与 TFTP 回滚写明由 HIL 工具执行（链接 kyto 的 HIL 文档，不写实例配置）；”。依据是负责人决定 4：这一改写超出 ADR-0036“未改变的事项”中除 krepi/0.1/F00/T04 外任务行不变的范围，记在 ADR-0036 页首注记，正文不改。“V：”之后不变；判据条数、依赖、不含与预算不变。读法：
  - 断电读作工具在每次冷启动结束与失败时断电（kyto/0.1/H00/T00 D5、kyto/0.1/H00/T01 D4）；工具中止或报实验台故障后，由执行人切断供电，D6 写明这一做法（不写实例配置）。单独的断电与发布子命令登记为 kyto 的 MD-04，交 kyto/0.1/H00/T02 的开工记录纳入或拒绝（TS-08；纳入须经负责人批准的计划变更，TS-06）。
  - TFTP 回滚读作以 HIL 工具运行绑定到前一代 CI 制品的运行计划：该制品按其收据所记的 SHA-256 取得；工具把该载荷整体发布为新一代，不切回旧一代（kyto/0.1/H00/T02 D1）；制品过了保留期就不能回滚。
  - kyto 的 HIL 文档写接线要求、实例配置的模板与运行命令（kyto/0.1/H00/T00 D6、kyto/0.1/H00/T02 D6），没有单独的断电、发布或切回已有一代的命令；D6 链接这些文档。
- 核对后不改：
  - krepi/0.1/F02/T02 D5 的“由 krepi/0.1/F00/T04 的拉取脚本核对”：拉取脚本与它按 SHA-256 的核对留在新 D2，kyto/0.1/H00/T02 的不含列也把拉取脚本交回本任务；
  - krepi/0.1/F00/T05 的不含列“QEMU 运行器与 HIL（krepi/0.1/F00/T03、krepi/0.1/F00/T04）”与 D1 的证据来源；D1 括注中的 `casxi-lab/ktema` 写进 krepi 文档时，按 [随 kyma 并入 kyto 的计划变更](#随-kyma-并入-kyto-的计划变更2026-11-10) 中 krepi/0.1/F00/T05 一条的读法，testing.md 写中性说法“私有的实验台实例”，不写库名；
  - 已 COMPLETE 的 krepi/0.1/F00/T02、krepi/0.1/F00/T03、krepi/0.1/F00/T06、krepi/0.1/F00/T07（TS-05）；
  - 下游九个任务，见下文“下游任务的读法”。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)（都在原行内改写，行数不变）：
  - 阶段门第 3 条（:35）：“HIL 回归清单（krepi/0.1/F00/T04 D5）”改为 D3，即回归清单所在的判据。
  - F00 里程碑行的成果列（:73）：“Pi 5 HIL 与版本登记表”改为“Pi 5 HIL 的版本登记表与回归清单（以固定提交的 kyto HIL 工具运行）”；关闭条件列不变（9 个任务）。
  - K5，组织原则“公开仓库、托管 CI 与 HIL 私有收据库”（:105）：只改 HIL 两句，改为 HIL 由固定提交的 kyto HIL 工具以私有实例库 ktema 中的实例配置在负责人的 Mac 上本地运行，按 SHA-256 取用 CI 制品镜像，收据存入 ktema；本地构建与运行的例外由“ktema 脚本按 CI 制品摘要执行并提交收据的 HIL 运行”改为“这种按 CI 制品摘要执行并提交收据的 HIL 运行”。runner 与形式化门的句子不改（KD-48 引的是 runner 一句）。
  - 组织原则“QEMU 先行，Pi 5 经 HIL”（:107）：“Pi 5 判据只经 krepi/0.1/F00/T04 的 HIL 命令运行”改为只经 HIL 运行取得：固定提交的 kyto HIL 工具以 ktema 中的实例配置运行，按摘要取用 CI 制品镜像，收据引用 krepi/0.1/F00/T04 版本登记表的一行（ADR-0036 决策 5–7）；末句不改。
  - F00 节导言（:215）：成果列举中的“Pi 5 HIL 与版本登记表”改为“Pi 5 HIL 的版本登记表与回归清单”；krepi-hil 一句改为 HIL 由固定提交的 kyto HIL 工具（「HIL 首版」kyto/0.1/H00 交付）以 ktema 中的实例配置运行，ktema 由先开工的 kyto/0.1/H00/T02 在开工时建立（决策 6；决定 1 之下本任务在 kyto/0.1/H00 关闭后才开工）；另加 krepi 一侧交付运行什么、怎样算通过，不提供 HIL 的 `cargo xtask` 命令，固定提交可用是本任务的判据级跨项目前提，不进依赖列、不计入链深，本任务在前提满足后开工（决定 1）。前提写在导言与判据中，不在“依赖”一节加行，以免该节之后的行号下移（会话推出；发现登记中多条引用其后的行号，如 KD-47、KD-86、KD-97）。
  - 退出条件第（2）项（:217）：“krepi/0.1/F00/T04 D5 的夜间收据已入 `casxi-lab/krepi-hil`”改为 D5 的夜间运行收据已入 `casxi-lab/ktema` 并引用版本登记表行；夜间运行仍在 D5，判据号不变。
  - 关闭的需求（:219，本条各项为会话推出）：DR16 加“工具部分跨项目”；IF-20 的收据库改为 ktema，加“工具部分跨项目”；DR17 改为实验台设备型号与实例配置的提交和摘要写进版本登记表、在登记的实验台上以固定提交的 kyto HIL 工具取得 Pi 5 收据，独立确认与网络启动生效确认的判定为工具部分、跨项目；DR45 删去“与 HIL”（HIL 工具的测试归 kyto，kyto/0.1/H00/T00 D5 用注入的时间源）；句末加 DR16、DR17、DR45、IF-20 中的工具部分由「HIL 首版」交付，见目标全集 [跨项目条目](krepi-target-scope.md#跨项目条目) 的 kyto「HIL 工具与实验台」。部分关闭的编号不变（DR16、DR17、IF-20、DR45），DR41 不变。
  - 推进队列第 23 位（:614）：目标由“Pi 5 HIL、私有收据库与版本登记表”改为“Pi 5 HIL 的版本登记表、回归清单与夜间运行”；位次与检查点不变。
  - 核对后不改：阶段门第 1 条的 R03 HIL 收据（:23）与第 3 条的夜间收据（:36）、检查点门第 5 项（:63），门的条件不变（ADR-0036“未改变的事项”）；F02“关闭的需求”中 R01 与 DR16 跟本任务一起的部分（:258），只依赖本任务留下的登记表与 Pi 5 上的运行。
- [目标全集](krepi-target-scope.md)（原行内改写，行数不变）：“0.1 承接的旧任务”的 krepi/0.1/F00/T04 一行（:231）的依据列由 krepi-hil 改为 ktema，加拆分后本任务承接的部分；“余下部分的去向”列由“—”改为 HIL 命令与运行流程归「HIL 首版」，跨项目，指向跨项目条目 kyto「HIL 工具与实验台」。覆盖矩阵 DR16（:469）的状态列加“固件版本核对的判定原语为跨项目（kyto，ADR-0036）”；DR17（:470）的 0.1 落点加“（实验台登记与 Pi 5 收据的取得）”，状态列加“独立确认与网络启动核对的工具为跨项目（kyto，ADR-0036）”；DR45（:498）的状态列加“HIL 工具测试的时间无关为跨项目（kyto，kyto/0.1/H00/T00 D5，ADR-0036）”，使 0.1 阶段计划 :219 从 DR45 删去的 HIL 部分有去向。跨项目条目 kyto「HIL 工具与实验台」一行（:529）的内容列中需求列表加 DR45，末尾加“首个实验台 kyto 一侧的实例配置（kyto/0.1/H00/T02 D4）”，使本任务不含列交给该条目的部分都在条目内。:469、:470、:498 的状态列与 :529 的补充为会话推出与第 1 轮评审所加。IF-20 一行、DR 表与其余跨项目条目不改（第 3 步已加跨项目说明与两行跨项目条目）。
- [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 页首“后续变更”注记补一句：同日在第 4 步决定本任务在「HIL 首版」关闭前不开工：不取决策 7 沿用的 ADR-0031 决策 8 的做法（先开工，前提未满足时保留已完成判据并记 BLOCKED），改为开工前由负责人暂停，状态页记 BLOCKED（TS-18），解除条件为 kyto/0.1/H00 的关闭记录合入；并决定改写 krepi/0.1/F02/T02 D6（断电与 TFTP 回滚由 HIL 工具执行），超出“未改变的事项”中除 krepi/0.1/F00/T04 外任务行不变的范围；原文保留决策历史，正文不改。
- 触发检查（[证明驱动开发规范](../docs/governance/proof-development.md#触发检查)，决定 3）：表末追加第 12 行，条件为版本登记表所记的 kyto HIL 工具提交或实验台硬件版本改变，范围为只对引用改变前登记表行的已验 HIL 负载重跑或记录不复验的范围，承担方式同第 6 行（以 krepi/0.1/F00/T04 的版本登记表为准，在当前阶段负责启动与平台的 F 里程碑新建 S 级任务行）。依据：护栏 7（`casxi-build@0afa9fa4:plans/krepi.md:122`，第 3 步 K4）已写升级或工具、实验台硬件改变即触发复验，而触发检查只有第 6 行的“Pi 5 EEPROM 或引导固件升级”，按 TS-16 这一新条件没有执行入口。对触发检查行号范围的引用经 grep 核对只有两处，都指 krepi 直接写任务的各行，改为“第 8–12 行”：该页首段为 krepi 写的要求一句（`casxi-build@0afa9fa4:docs/governance/proof-development.md:5`），与 [krepi 交付计划](krepi.md#任务行与执行)“条文对应”中触发检查一条的末句（`casxi-build@0afa9fa4:plans/krepi.md:112`，写明第 12 行由本变更新增，其余由 0.1 计划变更新增）。该页导言中“第 1–7 行”指归档的 System 计划与 2026-11-03 之前历史记录的写法，不改；只引单行行序的（KD-47 的第 9 行，各 ADR、计划与历史记录中的第 n 行）不受追加影响。
- kyto 三页与仓库地图：[kyto 0.1 阶段计划](kyto-0.1.md#依赖) 依赖一节“反方向的跨项目前提”一句（:62）由“由 krepi 的计划变更写入”改为已写入，链接拆分记录，并加 krepi 一侧在「HIL 首版」关闭前不开工，即 kyto/0.1/H00 的关闭记录合入之前不开工、不占 krepi 的活动位（负责人 2026-11-10），与暂停的解除（见下文 0.1 状态一条）；「HIL 首版」导言（:68）中“krepi 的回归清单写成运行计划”改为按运行计划格式的字段写成、经 ktema 中的绑定合成运行计划，与新 D3 一致。kyto/0.1/H00/T02 的不含列（:78）中“krepi 一侧的实例配置与版本登记表”改为“krepi 一侧的脚本、配置与版本登记表”，与新交付物一致；按 TS-06 登记：只改措辞，判据、依赖与预算不变，该任务没有开工记录。kyto 的其余任务行不变。该行 D4 的分界句“krepi 一侧只加被测制品的拉取、回归清单的绑定与夜间定时”是判据，不改；“只加”读作 krepi 一侧在 ktema 中的脚本与配置（拉取、绑定、收据核对、夜间定时），不改实例配置（GPIO 回环的兜底见下文“下游任务的读法”）。[kyto 交付计划](kyto.md#跨项目关系) 跨项目关系 krepi 一条中的同一说法同步改，ktema 一条（:108）的实例配置分界补上收据核对与判定记录；[kyto 0.1 状态](../progress/projects/kyto-0.1.md#下一步) 导言（:33）中第 4 步“未开始”改为随拆分记录合入，并写 krepi 一侧在「HIL 首版」关闭前不开工；该页发现登记新增 MD-01–MD-04（见下文“发现登记的改动”）。[仓库地图](../docs/governance/repositories.md#仓库) ktema 一行（:36）的内容列加 krepi 一侧的绑定与收据核对脚本、拒绝记录与判定记录，与新 D2、D3 一致；建立时机“kyto/0.1/H00/T02 或 krepi/0.1/F00/T04 中先开工者”不改。ADR-0036 决策 7 的“ktema 若未建立，由本任务建立”在决定 1 之下不会发生；[krepi 交付计划](krepi.md) :10、:249 与仓库地图 :36 的“先开工者”作为通则保留：按决定 1 实际先开工的是 kyto/0.1/H00/T02，新 D2 以建立记录的链接与一次回读勾选。
- [krepi 交付计划](krepi.md)：除上述 :112 一句外不改；K1、K3、K4、K8（:10、:119、:122、:249）由第 3 步改写，拆分后仍成立。K4 所说护栏 7 与 krepi/0.1/F00/T04 D1 的登记表“各项一致”，读作护栏 7 所列各项都在 D1 中：护栏 7 的字段清单是最低要求，D1 另记的 DTB 与 overlay 两列是补充（见上文 D1）。
- [0.1 状态](../progress/projects/krepi-0.1.md)：
  - krepi/0.1/F00/T04 状态行（:41）由 PLANNED / NOT RUN 改为 BLOCKED / NOT RUN（决定 1，TS-18）：写负责人暂停（2026-11-10）、解除条件为 kyto/0.1/H00 的关闭记录合入、所需的实机（TS-11），保留夜间 HIL 的固定维护人一句（[验证内核过程调研](../docs/research/verified-kernel-processes.md) 引用这条注记），其中“夜间变红时”改为夜间 FAIL、实验台故障、拒绝运行或收据不作证据时，与新 D5 一致；删去 OD-K26、krepi-hil 与 2026-11-08 授权的写法，建库与采购授权的转出也不写（TS-19：第 4 列不超过 300 字符，任务行 D2 与 kyto/0.1/H00/T02 D2、D3 已写）。
  - “下一步”第 4 项（:141）：由“按 OD-K26 ……不开工，不占活动位”改为负责人暂停记 BLOCKED、kyto/0.1/H00 的关闭记录合入前不开工、不占活动位；目标与推进队列第 23 位一致，加判据级前提，预算写明 krepi 与 ktema 合计。
  - 活动位不变：本任务因负责人暂停记 BLOCKED，按 TS-17 不占活动位，前 3 个可执行条目仍为第 18、22、25 位（krepi/0.1/F03/T08、krepi/0.1/V00/T07、krepi/0.1/F01/T04），所以“下一步”第 5 项（:142）与 krepi/0.1/F01/T04 状态行（:50）的“在活动位”不改；F00 里程碑行（:13）的“T04、T05 未开工”仍成立，不改。
  - 解除暂停：kyto/0.1/H00 的关闭记录 PR（或其后第一个 krepi 会话）把本任务的状态行改回 PLANNED，按 TS-17 重算“下一步”；本任务在推进队列第 23 位，排在第 25 位 krepi/0.1/F01/T04 之前，活动位已满时，按位次被挤出的已开工任务按 TS-18 记 BLOCKED。[kyto 0.1 阶段计划](kyto-0.1.md#依赖) 的反方向前提一句写同一做法。
  - 待负责人决定的导言（:146）末尾加 OD-K26 由本变更办完、负责人同时决定暂停本任务的一句；OD-K26 一行删去，原文照录在拆分记录；发现登记加 KD-140，见下文。
- 本页：“说明”的“krepi 编号的变更”一条末尾加本节一句（:13）；[里程碑对照](#里程碑对照) system/M17 一行（:47）与 [任务对照](#任务对照) system/M17/T02 一行（:209）：去向仍为“并入 krepi/0.1/F00/T04”（只承接一部分时说明列写明承接的部分与其余部分的去向），说明列加本任务承接的部分（版本登记表、HIL 回归清单、ktema 中 krepi 一侧的脚本与配置与 Pi 5 上的运行）与「HIL 首版」交付的部分；后者属 kyto，同“CAS 不在本页”一条，不新增第五种去向。任务对照的计数（并入 krepi/0.1 为 46）不变。
- [随 kyma 并入 kyto 的计划变更](#随-kyma-并入-kyto-的计划变更2026-11-10) 一节列为“随 krepi/0.1/F00/T04 的拆分由第 4 步改写”的各处，本步都已落实：阶段门第 3 条的回归清单判据号（:35）；K5（:105）与紧接的“QEMU 先行，Pi 5 经 HIL”（:107）、F00 节导言（:215）一起改写，组织原则前后一致；F00 退出条件第（2）项与“关闭的需求”中 DR16、DR17、IF-20、DR45 的 T04 部分（:217、:219）；krepi/0.1/F00/T04 任务行，原 D4 中改写 krepi `testing.md` 继电器说法的一句保留在新 D1；推进队列第 23 位的目标（:614）；krepi/0.1/F02/T02 D5 核对后不改（见上文）；目标全集“0.1 承接的旧任务”中本任务一行与覆盖矩阵 DR17 的 0.1 落点（:231、:470）；0.1 状态的本任务状态行（:41）与 OD-K26（删去）；本页任务对照中 system/M17/T02 的写法（:209）。该节导言所说 :41 中建库与采购授权的转出、“F00 里程碑行的措辞随第 4 步调整”（:73）也已落实。
- 下游任务的读法（任务行不改，F02/T02 D6 除外）：验收依赖含本任务的 krepi/0.1/F02/T02、krepi/0.1/F04/T10、krepi/0.1/F05/T02、krepi/0.1/V00/T10，以及回归清单所列的 krepi/0.1/F02/T03、krepi/0.1/F04/T07、krepi/0.1/F04/T09、krepi/0.1/F05/T01、krepi/0.1/F06/T01，依赖与判据不改，各措辞读法如下：
  - “经 HIL”：由本任务 D2 的拉取脚本按 CI 记录的 SHA-256 取得镜像，经 D3 的绑定合成本次运行的运行计划（期望的固件版本与登记行引用取自所引登记行），由该登记行所记工具提交的 kyto HIL 工具以 ktema 中的实例配置运行，收据经 D3 的收据核对与所引登记行、重做的绑定输出一致，所得结果即“经 HIL”取得（ADR-0036 决策 5–7）；下游不手写运行计划绕开绑定，手写的运行计划在收据核对中不作证据；“加入 HIL 回归清单”读作在本任务 D3 的清单中加条目：按 kyto 运行计划格式的字段写 krepi 的期望内容，以 `images.json` 中的名称与所取的 CI 构建指明载荷，载荷摘要与期望的固件版本由绑定填入。
  - “收据记录……读数或地址”：读作 HIL 收据中的命名取值（数值本身，即 kyto 运行计划格式中模式到字段名的取值）；两标记之间区段的 SHA-256 只用于逐字节一致的比较。
  - DTB、overlay 与 `config.txt` 的改变：DTB 与 overlay 随 Pi 固件发布，其改变读作触发检查第 6 行的“引导固件升级”；`config.txt` 是 krepi 的文件（ADR-0035 决策 5），由改它的任务在同一 PR 追加登记行，并在该任务的记录中写明重跑或不复验的范围，不按第 6 行新建 S 级任务行（krepi/0.1/F02/T02 的第一个 CI 条目与 krepi/0.1/F04/T07 D4 都这样办）。
  - 只改实例配置中设备与连接以外的内容（地址、继电器编号、本机路径）时，实例配置的 SHA-256 改变而实验台硬件版本不变：追加登记行，不触发复验；krepi 文档中的“实验台改变”指实验台硬件版本改变。
  - krepi/0.1/F02/T03 D4 所需的 GPIO17/27 回环跳线：登记为 kyto 的 MD-01，交 kyto/0.1/H00/T02 的开工记录纳入或拒绝（在首个实验台实例配置的设备与连接一节接上）；纳入时 krepi/0.1/F02/T03 直接使用；未接上时，由 krepi/0.1/F02/T03 改 ktema 中实例配置的设备与连接一节（不改 kyto），追加登记行，按触发检查第 12 行写明不复验的范围，计入 krepi/0.1/F02/T03 的 PR 预算。
  - krepi/0.1/F02/T02 D3 的符号化命令：krepi 的主机命令，读的是 HIL 收据中的串口原始字节，不是 HIL 命令，不依赖 kyto 的 crate。
  - krepi/0.1/F04/T10 D6 中 HIL 收据的“链接”：公开文档不链接私有库，只写提交 SHA 与收据 SHA-256，不写库名（`casxi-build@0afa9fa4:plans/krepi.md:13`）。
  - 移植记录中其余写着 “on the HIL bench (planned)” 或 “on the bench (planned)” 的各处（krepi main@`e823ddc` 的 `docs/porting/fault.md:79`、`timer.md:53`、`console.md:126`、`cpu.md:51`、`exception.md:91`、`tools-receipt.md:138`）不在本任务 D1，由取得这些结果的任务改。
- 依赖与预算：krepi/0.1/F00/T04 的验收依赖少 1 项（见上文），其余不变；PR 预算上限合计不变。

### 待负责人决定事项的变化

- OD-K26 的事项（ADR-0036 的合并与拆分本任务的计划变更）由本变更办完，从 0.1 状态删去；它的“决定前的处理”由决定 1 的暂停接替，记在本任务的状态行。原文照录在 [拆分记录](../progress/history/krepi/2026-11-10-f00-t04-split.md#待负责人决定的变化)。

### 发现登记的改动

- 新登记 KD-140（会话推出；登记前核对 main@`cee291c` 与本机各分支都没有占用这一编号）：HIL 收据公开时的暴露风险（固件日志中的 MAC、板卡序列号与地址，TFTP 读取行中的服务器地址与路径前缀，电源命令中的继电器编号），建议归属 kyto/0.1/H00/T00 的开工记录（收据格式定稿前，经 kyto 的 MD-03 转交），发布一步仍在 krepi/0.1/F06/T01；原建议归属 krepi/0.1/F06/T01 的开工记录，到那时再去敏得到的文件不是工具写出的，SHA-256 也与关闭记录所引的收据不同（第 1 轮评审）。正文只在 [0.1 状态](../progress/projects/krepi-0.1.md) 的发现登记。
- [kyto 0.1 状态](../progress/projects/kyto-0.1.md#发现登记) 的发现登记新增 MD-01–MD-04（该页的第一批条目）：第 1 轮评审中要求改 kyto 任务行判据的建议都不改 kyto 的任务行，登记为发现，交对应的 kyto/0.1/H00 任务在开工记录中纳入或拒绝（TS-08）；正文只在该页。MD-01：首个实验台的设备与连接一节接上 GPIO17/27 回环（kyto/0.1/H00/T02）。MD-02：kyto/0.1/H00/T03 D4 所用的 SD 卡测完取出，或卡内只放不会自行更新 EEPROM 的载荷（kyto/0.1/H00/T03）。MD-03：收据的公开版本（kyto/0.1/H00/T00，对应 KD-140）。MD-04：单独的断电与发布子命令（kyto/0.1/H00/T02）。MD-03、MD-04 的纳入超出接收任务现有的判据，须经负责人批准的计划变更（TS-06）。
- KD-47、KD-59、KD-60、KD-80、KD-81 的建议归属是“下一次计划变更”或“下一次改动旧编号对照的计划变更”；这些条目不在负责人本步四项决定的范围内，留在发现登记，建议归属不变。
- 没有改动或删去的条目。行号核对：
  - 0.1 阶段计划、目标全集与 krepi 交付计划的改动都在原行内，行数不变；本页的 :13、:47、:209 在原行内改写，本节加在末尾，其前的行号不变（KD-60、KD-81 所引的 :112、:319、:330 仍指原行）。发现登记所引这些页的行中，落在改动行上的只有 KD-48（`casxi-build@0afa9fa4:plans/krepi-0.1.md:105`）与 KD-97（`:265`）：KD-48 引的是 :105 中 runner 一句，K5 不改它；KD-97 引的是 krepi/0.1/F02/T02 D1，本步只改 D6。两条不改。
  - 触发检查第 12 行追加在表末，`docs/governance/proof-development.md` 中其后的行下移 1 行；没有 KD 引用该页的行号；KD-47 所引的“触发检查第 9 行”是表内行序，不变。
  - 删去 OD-K26 使 0.1 状态中其后的行上移 1 行；没有 KD 引用状态页的行号。
  - kyto 0.1 阶段计划的 :62、:68、:78 在原行内改写，行数不变，KD-140 与 MD-01–MD-04 所引的 :76–:79 仍指原行；MD-01–MD-04 加在 kyto 0.1 状态页末尾的发现登记，没有条目引用该页的行号。
  - 没有 KD 以 krepi/0.1/F00/T04 为建议归属；KD-49 写的“以后的 `casxi-lab/ktema`”仍成立（ktema 尚未建立）。

## ADR-0039 的随附变更（2026-11-11）

2026-11-11（America/Los_Angeles）：负责人定下 kyto 首个产品的两个形态族与计算平台（[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)，修订 ADR-0004；过程见 [计划变更记录](../progress/history/kyto/2026-11-11-form-platform-plan-change.md)，原话在项目组工件目录，不入库）：横握手持直板（简称横握）与翻盖小本（简称翻盖）两条产品线同时推进，横握领先一版；两族的首版整机样机都是 Raspberry Pi Compute Module 5（CM5）加 kyto 自研载板，载板的核心电路块两族共用、每族一块主板；开发板为 Pi 5 整板与 CM5 加官方 CM5 IO Board（负责人已购得并到货）。对 krepi，负责人同日选定推荐项：krepi 0.1 不改，只用 Pi 5；krepi 的 CM5 支持登记进目标全集，从 0.2 起。kyto 0.1 在同一 PR 做计划变更：kyto/0.1/E00/T00、kyto/0.1/E00/T01、kyto/0.1/M00/T01 编号不变，改给横握；新增翻盖的 kyto/0.1/E00/T03（产品屏）、kyto/0.1/E00/T04（键盘）与 kyto/0.1/M00/T02（形态）；kyto/0.1/E00/T02（电源）一份覆盖两族（[kyto 0.1 阶段计划](kyto-0.1.md)）。本节按 TS-06 登记对 krepi 页面的随附改动，并写明 kyto 任务改给横握之后 krepi 0.1 中引用它们的句子怎样读。变更与 ADR-0039 在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算。本节的行号取本 PR 合入后的行号；“发现登记的改动”中改写前后的行号是 KD 条目的原文。

改变 krepi 责任或证据写法的各处（下文标 K1–K12）合入前送 krepi 会话审（提示词交负责人转发，同 [随 kyma 并入 kyto 的计划变更](#随-kyma-并入-kyto-的计划变更2026-11-10)），结论记入计划变更记录。krepi 会话的结论是需修改后合入，没有高级问题；K12 由评审增设，各处按评审的意见与新文写，逐项处置见计划变更记录。登记方式按评审答复取直接改条目，并在同一提交更新覆盖矩阵（护栏 1，同 ADR-0031 决策 9 的先例；另一做法是先在“0.2 前复核”的小节登记、到复核时改写条目，同 ADR-0033 的先例，评审不取）；krepi/0.1/F01/T04 D3 的读法（K10）按评审改写，删去给 D3 加交付的一句；负责人批准 ADR-0039 即接受这两项。阶段门与多核基线的写法（K2、K7）由负责人在评审答复之后决定（2026-11-11）：0.2 阶段门的文字不写 CM5，「CM5 板级支持」中要 HIL 收据的部分按到位实例化，不要 HIL 的部分照常进 0.2；0.3 阶段门写明「整机验收」的整机收据在横握的整机样机上取得，存储栈、更新与恢复等条目自己的收据可以先在 CM5 IO Board 上取得；多核基线在 0.3 实例化时定。

按 TS-06 登记：没有改动的任务行，没有新增或作废编号，旧编号的去向不变，没有冻结的分母受影响；判据条数、验收依赖、预算、推进队列的位次与检查点都不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3。kyto 新增与改给横握的任务以判据级前提与 krepi 相接，写在 kyto 的判据中，不进 krepi 的依赖列（ADR-0036 决策 14）。

### 改动的任务行

- 无。krepi 0.1 的任务行、判据、依赖、推进队列、检查点与阶段门都不改（负责人 2026-11-11）；引用 kyto 任务的句子按下文 [kyto 任务改给横握之后的读法](#kyto-任务改给横握之后的读法) 读。

### 任务行以外的文字

- [krepi 交付计划](krepi.md)（都在原行内改写，行数不变）：
  - K1 页首（:3）：“QEMU virt 与 Raspberry Pi 5 的板级支持”后加括注：CM5 从 0.2 起，见目标全集 0.2「CM5 板级支持」，ADR-0039。
  - K2 阶段表（:64、:65）：0.2 阶段门的文字不改；0.3 阶段门的“R05/R06 System 侧收据”后加“其中「整机验收」的整机收据，在 kyto 横握手持直板（简称横握）的整机样机（首版起为 CM5 加 kyto 自研载板）上经登记的实验台取得，存储栈、更新与恢复等条目自己的收据可以先在 CM5 IO Board 上取得”，首个发布声明的括注改为“写明 SMP 与设备合并镜像，以及横握样机的镜像是否在范围内”。依据：横握领先一版，krepi 0.3 的 R05 样机是领先线的整机（ADR-0039）；负责人定 0.3 门的收据中只有「整机验收」的整机部分要在横握样机上取得；0.2 门不写 CM5；「CM5 板级支持」的 HIL 部分按到位实例化，krepi 0.2 不等 kyto 0.2。与目标全集的 K7 同改。
  - K3 跨项目关系 kyto 一条（:249）末尾加两句：kyto 首个产品有横握手持直板（简称横握）与翻盖小本（简称翻盖）两个形态族，横握领先一版；两族的首版整机样机为 CM5 加 kyto 自研载板，核心电路块两族共用、每族一块主板；开发板为 Pi 5 整板与 CM5 加官方 CM5 IO Board（ADR-0039，修订 ADR-0004）；krepi 0.1 与 kyto 0.1「HIL 首版」（`kyto/0.1/H00`）只用 Pi 5，CM5 的板级支持从 0.2 起，落点在目标全集 0.2「CM5 板级支持」与跨项目条目 kyto「CM5 载板」「HIL 的 CM5 板型」。两族的简称与「HIL 首版」在这一条写全，不依赖 :65。
  - 核对后不改：0.1 阶段门（:63）；条文对应中 TS-11 的读法（:109）；护栏 4（:119）不写板型，不改。“CI 与实机”（:10）的 Pi 5 HIL、条文对应中 Pi 5 固件升级后复验的一句（:112）、护栏 7（:122）的“每份 Pi 5 收据”、“环境分列”（:147）的“主机测试、QEMU 与 Pi 5 结果”与跨项目关系 kyto 一条（:249）中的“krepi 的 Pi 5 判据与结论”现在也不改，在 0.2 有 CM5 收据时要改写，由 0.2 实例化的计划变更做，已写进 0.2「CM5 板级支持」的前提。
- [目标全集](krepi-target-scope.md)（护栏 1，与 ADR-0039、kyto 目标全集的改写同一提交；新增 0.2 一行与跨项目条目两行，其余在原行内改写）：
  - K4 0.2 新增「CM5 板级支持」（:288），接在「SMP 内核与合并镜像」之后：
    - 内容：在开发板 CM5 加官方 CM5 IO Board 上做启动与冻结回归的子集，子集至少含冷启动到常驻 root、冻结回归清单中不写存储介质且不依赖产品外设的各项（单核与四核，四核带温控切片）与 RP1 xHCI 上的 HID 启动协议键盘，不含 eMMC 写入（0.3）、DWC2、无线与以太网（0.4），其余由 0.2 实例化定；与 Pi 5 相同的 BCM2712 与 RP1 部分沿用 Pi 5 的板级支持（PSCI、MPIDR 亲和值、GIC-400、计时器），调试 UART 不沿用，固件入口与 SoC 步进的差异逐项核对；板级设备树按载板：CM5 IO Board 取 Raspberry Pi 内核树中的上游板级源文件，kyto 载板的板级源文件按 kyto 的引脚分配表写成两族共用的核心部分加每族一份 overlay；一个 CM5 产品镜像覆盖 CM5 IO Board 与两族载板，Pi 5 仍单独一个镜像，每族的 DTB 随发布放进启动分区、按摘要绑定、由固件选用，krepi 不在运行时套用 overlay，root 只接受镜像中登记过的载板 `compatible`；USB：RP1 的两个 USB 3.0 口沿用 xHCI 与 HID 启动协议键盘，BCM2712 的 USB 2.0 口（DWC2）同时是 usbboot 的通道，0.2 的子集不含它的主机驱动，载板把主机设备接在该口时须在引脚分配表写明并给 usbboot 留切换，这时才另立 DWC2 主机驱动的工作，按设备树在运行时实例化（护栏 5）；CM5 四核的最小温控切片沿用 Pi 5 的切片，CM5 上风扇的引脚与 RP1 通道与 Pi 5 相同，CM5 IO Board 的风扇座接实物风扇，固件降频在 krepi 下是否发生按 DR20 实测；RTC 沿用固件 RTC，保时取决于载板的 `VBAT`，电池不可充电时 PMIC 的涓流充电保持关闭；版本登记表加 CM5 的行，一行对应一套“模块加载板”的实物组合，按板卡、载板与设备树记，是否加列由 0.2 实例化按 `krepi/0.1/F00/T04` D1 的只追加规则定；EEPROM 只能经 usbboot 或自更新改写，写入须负责人逐次授权（TS-11，ADR-0036 决策 4）；CM5 与 Pi 5 的结果分别记录。
    - 覆盖需求：CAP-23、IF-01、IF-04、IF-07、IF-08、IF-20、DR16、DR17、DR20、DR29 中与 CM5 有关的部分。
    - 前提与待决定：kyto 目标全集「HIL 的 CM5 板型」（kyto 0.2；CM5 上镜像的投递方式随它定，网络启动要核对出厂 EEPROM 的 BOOT_ORDER，两种方式都要能对回退到 eMMC 启动判失败）与「CM5 载板首版」的引脚分配表、调试 UART 的引出方式（CM5 的调试 UART 不在板对板连接器上）；控制台在“装座或接背面测试点”（改动负责人的实物，须授权）与“经 RP1 的 UART0”（偏离 IF-08，选它时登记偏离）两条路中选，早期控制台、故障输出与 HIL 标记的 UART 由 0.2 实例化定；CM5 与 Pi 5 的板 crate 关系与共用代码的位置由 0.2 实例化按 ADR-0032 决策 3、11 定；每族 DTB 的选法由 0.2 实例化从可核对的候选中定；板级源文件的许可按 KD-91 的处置定，不覆盖时由负责人决定；交付计划的护栏 7、“环境分列”、“CI 与实机”的 Pi 5 HIL、条文对应中 Pi 5 固件升级后的复验与跨项目关系 kyto 一条，目标全集的 DR16 定义行（:159），以及 [触发检查](../docs/governance/proof-development.md#触发检查) 中“Pi 5 EEPROM 或引导固件升级”一行，0.2 实例化时扩到 CM5；要 HIL 收据的部分只在 0.2 实例化时 CM5 IO Board 的板型已交付、实验台已在版本登记表登记时实例化进 0.2，否则后移到 0.3，作为「整机验收」的前提（ADR-0031 决策 9 的先例），不要 HIL 的主机解析与设备描述测试照常进 0.2 的 CI，0.2 阶段门的文字不写 CM5。
    - 依据：负责人定 CM5 支持从 0.2 起（ADR-0039），并在 krepi 评审答复之后定 0.2 门不写 CM5、要 HIL 收据的部分按到位实例化（A50）；两族共用核心电路块，两块产品载板的板级差异只在按族的接法（屏幕、键盘），设备树可以写成核心加按族的 overlay（研究的判断）；两族载板对内核是同一块板，差别都在按设备树运行时实例化的 EL0 驱动，做成两个镜像会在两族之间造出编译期的取舍，与 DR20 的原意相反，所以一个 CM5 产品镜像覆盖两族（krepi 评审）；Pi 5 调试口所用的 UART10 在 CM5 上不经板对板连接器引出，所以调试 UART 不沿用（krepi 评审）；CM5 与 Pi 5 的差异及其出处见 [硬件平台契约](../docs/architecture/hardware-platform.md#cm5)。
  - K5 0.3「存储栈」（:313）：内容在“Pi 5 SDHCI ADMA2 驱动经 DMA 授权”之后加 CM5 的 eMMC：接在与 Pi 5 的 SD 卡同一个 SDHCI 控制器上，需要 eMMC 的初始化与命令集（CMD1、EXT_CSD、用 CMD6 设总线宽度与时序），设备树写 8 位总线、VCCQ 固定 1.8 V，DR21 的“3.3 V、1 位、25 MHz PIO”按 1.8 V 的 VCCQ 改读；带 eMMC 的 CM5 没有 SD 接口，Lite 版仍接 SD 卡；ADR-0035 决策 3 中 DR21 的写入规则在 eMMC 上的读法（写缓存与命令队列不开启，写屏障不变，可靠写与 power-off notification 是否使用由 0.3 实例化定，关机顺序与「电源、热与生命周期设备」一致，登记的写入窗口同样适用，断电恢复在 eMMC 上单独验收）；ADR-0035 决策 1 的“只读卷由主机写入介质”在 CM5 上就是经 usbboot 的大容量存储模式写 eMMC，须负责人逐次授权（TS-11），ADR-0020 的 T6 不覆盖它；eMMC 的寄存器与默认值需对照 JEDEC 与设备树核对。前提加“CM5 的 eMMC 一项另以 0.2「CM5 板级支持」为前提”。覆盖需求不变（IF-06 已在列）。依据：负责人已购得并到货的 CM5 带 eMMC（ADR-0039）；SD 特有的做法（如 CMD49）不能照搬到 eMMC，eMMC 的做法要有落点（krepi 评审）。
  - K6 0.3「电源、热与生命周期设备」（:314）：内容末尾加 CM5 一侧：电源按钮（`PWR_Button`）在运行中只产生按键事件，输入路径为 BCM2712 的 GPIO20；电源服务完成存储提交后经 PSCI SYSTEM_OFF 交给固件关断，软件复位经 PSCI SYSTEM_RESET 与看门狗，与 Pi 5 相同；`PMIC_EN` 是载板一级的硬关断与外部复位，只在 krepi 关机完成后由载板或其微控制器拉低，krepi 不驱动它，载板怎样判断关机已完成由 kyto 载板与电源选型 ADR 定；电源服务所用的固件 mailbox 接口（温度、降频状态、时钟、RTC、板修订码）在 CM5 上核对；kyto 载板的风扇与热策略（CM5 的被动散热少于 Pi 5 整板，两族各一套风扇与风道）。前提中的电源选型 ADR 注“两族一份”，加 kyto 目标全集「CM5 载板首版」（电源与复位信号、风扇驱动），另加挂起到内存一条：截至 2026-11-11 未见 Raspberry Pi 官方文档说明 BCM2712 支持挂起到内存，“自动休眠”在 CM5 上目前只能是 CPU idle 加关屏，或关机、待机后由电源键或 RTC 唤醒（0.3 实例化时复核）。覆盖需求不变。依据：CM5 的电源与复位在载板上实现，这部分电路两族共用（ADR-0039）；`PMIC_EN` 是载板一级的信号，可能由 kyto 的电源控制固件驱动（ADR-0039 决策 7），不由 krepi 实现（krepi 评审）。
  - K7 阶段门、多核基线、「整机验收」与发布证明包：0.2 阶段门（:279）的文字不改；0.3 阶段门（:308）同交付计划 K2（“横握手持直板（简称横握）”写作“横握”）；「多核收益与满载交互」（:317）的前提加：PERF-01 与 1/2/4 核收益的 Pi 5 基线保留（DR47 的连续性），是否另取 CM5（开发板或横握整机样机）的基线由 0.3 实例化定，横握样机上四核满载的热与能耗在「整机验收」另测；「整机验收」（:318）的覆盖需求加 IF-20（横握样机的 HIL 证据通道）与 DR16（横握样机的登记行），内容末尾加整机收据在横握整机样机的登记实验台上经 HIL 取得、引用版本登记表中该样机的行、载板改版即复验（护栏 4、7），前提写明 R05 样机是 kyto 横握的整机样机（首版起为 CM5 加 kyto 自研载板），加 kyto 目标全集「HIL 的 CM5 板型」中横握载板的板型描述与实验台接法（含不写 eMMC 的镜像投递、串口采集的接法与整机供电和能耗测量设备的接入）、ktema 中该实验台的实例配置、0.2「CM5 板级支持」（后移到 0.3 时为它的 0.3 部分）与对齐测量口径，以及上列 kyto 部分在 0.3 实例化时尚未交付时由该次计划变更写明 HIL 判据的开工条件；「证明：二进制对应与发布声明」（:322）的前提加横握样机的镜像是否进发布证明包，在 0.3 实例化时按镜像的划分定。R05 样机是哪一台由 A29、A30 推出，不属 A50。依据：负责人定多核基线在 0.3 实例化时定（A50）；横握样机的登记行与实验台要素按护栏 1 现在登记（krepi 评审）。
  - K8 需求目录与覆盖矩阵（原行内改写）：能力表 CAP-23 的 krepi 侧（:55）“Pi 5 四核”后加“CM5 四核从 0.2「CM5 板级支持」起”，与同一 PR 中能力目录 CAP-23 的改写一致；接口表只改 IF-01（:88），末尾加“；CM5 的同类事项从 krepi 0.2 起（ADR-0039）”，与同一 PR 中接口清单 IF-01 的改写一致（同一 PR 中接口清单 IF-07、IF-09 的改写不改 krepi 侧的约定）。覆盖矩阵（:423、:429、:432–:436、:448、:470、:471、:474、:483）：CAP-23、IF-01、IF-04、IF-07、IF-08、IF-20、DR17、DR20、DR29 的 0.2–0.5 落点加 0.2「CM5 板级支持」中对应的部分（CAP-23 写“CM5 四核的启动、回归子集与最小温控切片”）；IF-20 的 0.3 落点另加「整机验收」（横握样机的 HIL 证据通道），与跨项目条目「HIL 的 CM5 板型」一致；DR16 加“CM5 的登记行在 0.2「CM5 板级支持」，横握样机的登记行在 0.3「整机验收」”，状态随之由“0.1 已排”改为“0.1 已排、已规划”；IF-06 写“0.3「存储栈」（含 CM5 的 eMMC）”；IF-20 的状态列加 CM5 的板型描述为跨项目（kyto，ADR-0039）；IF-04、IF-05 的“待决定”改为两族各一份选型 ADR（键盘：横握 kyto/0.1/E00/T01、翻盖 kyto/0.1/E00/T04；产品屏：横握 kyto/0.1/E00/T00、翻盖 kyto/0.1/E00/T03）；IF-07 的电源选型 ADR 注“两族一份”。
  - K9 跨项目条目：导言末句（:508）加两个形态族、横握领先一版、首版整机样机为 CM5 加 kyto 自研载板（ADR-0039，修订 ADR-0004），以及 kyto 0.1 的产品屏与键盘每族一个选型任务、电源一个任务覆盖两族；“产品屏与键盘”一行（:523）的内容加“两族各一套”，“时间与决定”改为两族的四份选型 ADR；“电源电路”一行（:524）注“两族一份”；“装配与散热”一行（:528）的内容由 Pi 5 的板边、固定孔与散热器改为 CM5 与 kyto 载板的固定孔、CM5 的散热件与风扇（风道两族各一套），“时间与决定”加翻盖的形态 ADR（kyto/0.1/M00/T02）；“R05 样机”一行（:529）写明是横握的首版整机样机（CM5 加 kyto 自研载板）；在“HIL 输入注入与显示采集”之后新增两行：kyto「CM5 载板」（:532）（两族共用的核心电路块与每族主板的引脚分配表，电源与复位信号、风扇驱动与 USB 口的接法，调试 UART 的引出，以及背面测试点装上载板后难以触及、拿不到时产品载板上的控制台只能是 RP1 UART0、IF-08 的分开在载板上做不到须登记；落点 0.2「CM5 板级支持」与 0.3「电源、热与生命周期设备」；指向 kyto 目标全集「CM5 载板首版」）与 kyto「HIL 的 CM5 板型」（:533；CM5 加官方 CM5 IO Board 的板型描述，两族载板的板型描述与实验台接法，usbboot 与 `nRPIBOOT`、EEPROM 写保护的实验台接法，eMMC 与 EEPROM 的写入默认关闭、逐次授权，横握样机实验台的整机供电与能耗测量接入，CM5 IO Board 的 USB-C 口兼作电源与 usbboot 数据口的接法，回退到 eMMC 启动的判失败，CM5 的固件日志与 usbboot 输出的公开版本沿用「HIL 首版」收据格式定下的做法；落点加 0.3「整机验收」；指向 kyto 目标全集「HIL 的 CM5 板型」，CM5 IO Board 的板型 kyto 0.2，横握的一块是 krepi 0.3「整机验收」HIL 判据的前提，0.3 实例化时未交付的按「整机验收」前提的回退处理，不给 kyto 设排期（ADR-0031 决策 2））。
  - K11 0.5「1.0 联合验收与整机流程」（:356）：前提加：整机流程在 kyto 横握的整机样机上；kyto 翻盖的整机（CM5 加 kyto 自研载板）自其首版整机样机在登记的实验台上接入 HIL 之后的第一次阶段实例化起，进入 krepi 的验收，先做启动与冻结回归子集、该族的板级设备树、产品屏与键盘驱动（合盖事件不在本条登记，到 krepi 相应阶段实例化或负责人决定合盖信号的注入时，按 kyto 交付的合盖信号定义再加，ADR-0039 决策 20）；翻盖的整机流程与续航随翻盖的发布修订（kyto 1.0 之后），不进本阶段门；翻盖冻结候选在 1.0 联合验收中的范围，由 kyto 的 1.0 版本 ADR 与 0.5 实例化定。覆盖需求不变。依据：krepi 的 1.0 门在 0.5，而 kyto 1.0 只是横握的发布修订加翻盖的冻结候选，翻盖的整机流程与续航落在 krepi 1.0 门之后；翻盖整机按护栏 1 现在登记，不留到以后（krepi 评审）。
  - K12 0.3「安全生命周期」（:316）：前提加：CM5 的引导 EEPROM 只能经 usbboot 或自更新改写；签名的固件更新包在 CM5 上是经自更新路径写 EEPROM，还是设备上不更新 EEPROM、只经实验台的 usbboot，由 0.3 实例化定；载板若把 `EEPROM_nWP` 接地，EEPROM 即写保护，设备上可能无法更新 EEPROM（取舍由 kyto 载板与 0.3 实例化定）；带 eMMC 的 CM5，恢复介质是经 `nRPIBOOT` 的 usbboot，需要主机；以 0.2「CM5 板级支持」为前提。覆盖需求不变。依据：ADR-0039 后果所列的移植项中，CM5 的 EEPROM 只能经 usbboot 或自更新改写，原稿只落到登记表与授权（K4），产品上签名固件更新的路径没有落点，而 0.3 门要求 R06（更新与恢复）的收据（krepi 评审增设）。
  - 核对后不改：
    - DR 表与 0.2–0.5 中写 Pi 5 的条目（「SMP 内核与合并镜像」的 Pi 5 四核，「线程化运行时、熵与挂钟」的 Pi 5 SoC RNG 与固件 RTC，「设备权限、输入与显示」与「R04 交互闭环」的 Pi 5 开发显示，「多核收益与满载交互」的 Pi 5 测量等）：都是 Pi 5 上的发现与工作，不因整机平台而变；CM5 一侧由新条目承接，不改写这些条目。
    - DR16 定义行（:159）的“每份 Pi 5 收据引用登记表的一行”：文字不改，0.2 实例化时扩到 CM5，已写进 0.2「CM5 板级支持」的前提。
    - 0.2「设备权限、输入与显示」与 0.3「产品屏与键盘驱动」中产品驱动的实例化条件：文字不改，读法见下文 K11。
    - 合盖事件：负责人 2026-11-11 定铰链与合盖检测只写进 kyto 目标全集的「外壳首版」与「CM5 载板首版」，krepi 一侧到 krepi 相应阶段实例化或负责人决定合盖信号的注入时再加（ADR-0039 决策 20），本节不登记。
    - 无线的硬件关闭与产品上是否露出以太网：属 0.4「网络与 TLS」与 krepi/0.1/F01/T04 的连接方式 ADR，本节不改；“连接方式硬件”一行（:527）同样不改。给该行的提示：CM5 上只有 BCM2712 的 USB 2.0 口（DWC2）能作 USB 设备，OTG 用法官方没有写入文档（CM5 数据手册），连接方式选 USB 设备模式时按此读所需的硬件。
    - 两节“0.2 前复核”的输入不改：本节按上述登记方式直接写进条目，不另立复核小节。
- [0.1 阶段计划](krepi-0.1.md) 与 [0.1 状态](../progress/projects/krepi-0.1.md)：任务行、推进队列、检查点、状态行与“下一步”都不改；读法见下一小节，发现登记的行号见下文。
- 本页：“说明”的“krepi 编号的变更”一条末尾加本节一句（:13）。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### kyto 任务改给横握之后的读法

ADR-0039 之后，kyto 0.1 的 kyto/0.1/E00/T00 是横握产品屏，kyto/0.1/E00/T01 是横握键盘，kyto/0.1/M00/T01 是横握形态，编号不变；翻盖的产品屏、键盘与形态是新增的 kyto/0.1/E00/T03、kyto/0.1/E00/T04、kyto/0.1/M00/T02；kyto/0.1/E00/T02 仍是电源，一份提案的每个候选写两族的放法。全仓检索 `plans/krepi-0.1.md` 与 `progress/projects/krepi-0.1.md`：引用 `kyto/0.1/E00` 的有 3 处（`casxi-build@a835661d:plans/krepi-0.1.md:248`、`:249`，`casxi-build@a835661d:progress/projects/krepi-0.1.md:51`），引用 `kyto/0.1/M00/T01` 的没有；另有 2 处不写编号、指 kyto 产品屏与键盘选型的句子（`casxi-build@a835661d:plans/krepi-0.1.md:588`，`casxi-build@a835661d:progress/projects/krepi-0.1.md:50`）。五处都不改，读法如下：

- K10 krepi/0.1/F01/T04 D3（`casxi-build@a835661d:plans/krepi-0.1.md:248`）：
  - “开工记录冻结时 `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01` 的提案已合入的，其候选的接口列为比较输入”读作横握的产品屏与键盘提案。翻盖的 kyto/0.1/E00/T03、kyto/0.1/E00/T04 不在 D3 中，不是 D3 要求的比较输入；开工记录冻结时翻盖提案已合入的，可以一并列为参考，不计入 D3 的勾选。依据：负责人取横握领先一版，领先线的屏与键盘候选作本任务的输入，所以现有两个任务改给横握（ADR-0039）；显示路径为 RP1 的 DSI（桥接面板同此）；选中 HDMI 输入候选时为 BCM2712 的 HDMI；输入路径为 RP1 xHCI 上的 USB HID，或经 RP1 的 GPIO、I²C 扫描；两族相同，差别在参数（研究的判断）。
  - “键盘到 Pi 5 的输入路径”读作到 BCM2712 与 RP1 的输入路径，即 RP1 xHCI 上的 USB HID，或经 RP1 的 GPIO、I²C 的扫描，Pi 5 与 CM5 相同。BCM2712 的 USB 2.0 口（DWC2）不是本判据的输入路径：两族键盘提案的 D2 写明候选接哪个 USB 口，以及 krepi 0.2 的 HID 启动协议键盘驱动是否适用；该口的主机驱动只在载板把设备接在该口时，由 0.2「CM5 板级支持」实例化。“显示接口的种类（如 DSI、SPI、HDMI）”已含屏提案允许的 HDMI 输入候选（每份屏提案至多 1 个非原生 DSI 候选，ADR-0039），不另读。
  - “器件参数以 kyto 的选型 ADR 为准”读作两族的四份屏与键盘选型 ADR。
  - 与新增任务的关系：翻盖的屏与键盘选型 ADR（kyto/0.1/E00/T03、kyto/0.1/E00/T04 的 D5）同横握的两个一样，以本任务的 ADR 为判据级前提，取其接口假设；这一前提写在 kyto 的判据中，不进 krepi 的依赖列（ADR-0036 决策 14）。等本任务 ADR 的 kyto 选型 ADR 由 2 份变 4 份，本任务的位次（第 25 位）、判据与预算不变。
- krepi/0.1/F01/T05 D3（`casxi-build@a835661d:plans/krepi-0.1.md:249`）与它的状态行（`casxi-build@a835661d:progress/projects/krepi-0.1.md:51`）：“取自 kyto 的电源选型 ADR（`kyto/0.1/E00/T02`，ADR-0031、ADR-0036）”照旧，该 ADR 一份覆盖两族，两族的器件参数都取自它。“不含”列的“Pi 5 四核所需的最小温控切片”仍指 0.2「SMP 内核与合并镜像」；CM5 的切片在 0.2「CM5 板级支持」，不属本任务。
- 推进队列导言（`casxi-build@a835661d:plans/krepi-0.1.md:588`）“为 kyto 的产品屏与键盘选型提供接口假设”与 krepi/0.1/F01/T04 的状态行（`casxi-build@a835661d:progress/projects/krepi-0.1.md:50`）“供 kyto 选型”：读作两族的四个选型任务。
- K11 目标全集 0.2「设备权限、输入与显示」与 0.3「产品屏与键盘驱动」中产品驱动的实例化条件（“kyto 选型 ADR 选定的样件已在实验台上”）按族读：每族的产品屏与键盘驱动按该族选型 ADR 选定的样件是否在实验台上，分别进 0.2 或后移到 0.3；条目文字不改（ADR-0031 决策 9 不变）。翻盖落后一版，它的整机何时、按什么范围进入 krepi 的验收，写在目标全集 0.5「1.0 联合验收与整机流程」的前提（见上文 K11 一条）。

### 待负责人决定事项的变化

- 无新增。阶段门与多核基线已由负责人在 krepi 会话的评审答复之后、ADR-0039 合入之前决定（见上文 K2、K7），不登记 OD-K。

### 发现登记的改动

- 没有新增或删去的条目。目标全集 0.2 新增一行，使其后各行下移 1 行，发现登记中指向这些行的行号随之加 1：KD-02 的 `:315` 改为 `:316`，KD-21 的 `:295` 改为 `:296`（`:287` 不变），KD-22 的两处 `:302` 改为 `:303`，KD-52 的 `:295` 改为 `:296`，KD-55 的三处 `:298` 都改为 `:299`，KD-58 的 `:333`、`:350` 改为 `:334`、`:351`（`:188`、`:285` 不变），KD-67 的两处 `:292` 与 KD-68 的 `:292` 改为 `:293`，KD-93 的 `:319` 改为 `:320`，KD-94 的 `:312` 改为 `:313`；所指的内容与各条的其余文字不变。KD-62、KD-80、KD-95、KD-96、KD-97、KD-111 所引的行（`:285`、`:122`、`:152`、`:157`、`:151`）在新增行之前，不变；跨项目条目新增的两行在发现登记所引的行之后。
- 交付计划与本页的改动都在原行内，发现登记所引 `plans/krepi.md` 的行（:10、:13、:35、:117、:168、:229）不变。KD-91（Raspberry Pi DTB 的许可）不改，在 0.2「CM5 板级支持」的前提中引用：kyto 载板与 CM5 IO Board 的板级源文件的许可是同一类问题。
- KD-140 所引 `plans/kyto-0.1.md` 的三行（`kyto/0.1/H00/T00`–`T02`，:76–:78）在同一 PR 的 kyto 0.1 计划变更中下移 3 行（判据级前提表新增翻盖的三行），改为 :79–:81；kyto 0.1 状态页 MD-01–MD-04 所引的行同样改写（[计划变更记录](../progress/history/kyto/2026-11-11-form-platform-plan-change.md)）。所指的内容不变。

## krepi/0.1/F04/T08 开工时的计划变更（2026-11-11）

2026-11-11（America/Los_Angeles）：负责人在 krepi/0.1/F04/T08 开工前以结构化问题对开工记录草稿所留的 8 个问题作出决定（[开工记录](../progress/history/krepi/2026-11-11-f04-t08-start.md#开工时的决定2026-11-11)），8 问都取执行者推荐的选项（Q3 负责人先选了内核待销毁队列，听取说明后改选推荐的由 kill 推进）。其中 Q2 (a)（子进程的初始 capability：固定槽放派生项、提交时播种）要把创建组件放入初始 capability 的做法写进已合入的 capabilities 契约、objects-capabilities 域页面与安全模型，Q7 (a)（`query` 以选择参数读出故障记录）要在同一契约与域页面中 OBSERVE 的说明补上故障记录；两者按开工记录的停止条件 9 经同一次计划变更加进本任务行（同 krepi/0.1/F03/T08 开工时的 Q6）。负责人的回答只列了其中一部分（Q2：capabilities 契约的“CC:92–93 等”与域页面的 OR:438–439；Q7：capabilities 契约中 OBSERVE 的说明）；Transfer 一节的三处、Extractability 一节的一句、Rights 一节的线程一行、域页面的 OR:361–362 与安全模型的 Slots 一条由执行者核对后补入，负责人 2026-11-11 在定稿后以结构化问题确认（开工记录“开工时的决定”末两项）：问题 B（这些补入的范围）取全部接受；问题 A（安全模型 Slots 一条与 ADR-0020 决策 3 的 P2）取 SE 加分句、同时修订 P2，不是推荐项（推荐的是 ADR 不改、登记一条发现），P2 由 [ADR-0040](../docs/decisions/0040-krepi-child-initial-capabilities.md) 修订。按 TS-06 登记于此。变更与开工记录、ADR-0040 在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算；ADR-0040 经负责人批准后与本变更一并合入。改 2 个任务行（`casxi-build@8eda80c0:plans/krepi-0.1.md:322`、`:452`，行数都不变）；其中只有 krepi/0.1/F04/T08 由本次开工，它的分母按改写后的任务行冻结；krepi/0.1/V05/T00 没有开工记录，没有冻结的分母受影响。两行的判据条数（各 6 条，TS-02）、依赖列与验收依赖、不含列、预算（krepi/0.1/F04/T08 仍为 M、≤3 PR）与推进队列的位次都不变；没有新增或作废编号，旧编号的去向不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3。

### 改动的任务行

下文 CC:n 指 krepi `docs/domains/objects-capabilities/capabilities/contract.md`@`7b131a5` 第 n 行，OR:n 指同一提交的 `docs/domains/objects-capabilities/README.md`，SE:n 指同一提交的 `docs/security.md`。

- krepi/0.1/F04/T08 交付物（Q2、Q7）：原文“krepi `docs/domains/` 下 F04 四个组件的 `requirements.md` 与 `contract.md`：SVC 分派与装载复验、创建、单线程 VM、进程生命周期”，其后加“；另改 `docs/domains/objects-capabilities` 下 capabilities 组件 `contract.md` 的 `Tables::reserve` 与 `Tables::commit` 两行、Extractability 一节的一句、Transfer 一节的导言、Reservation 一项的一句与末段、Rights 一节（进程与线程两行、Control and observation of a process 一段），该域页面 Delegation and revocation 与 Process and thread lifetimes 两节各一句，以及 `docs/security.md` Internal choices 一节 Slots 一条的一句，加上子进程的初始 capability 与故障记录的读出，并标明线程一行的原例属目标全集 0.2”。依据：要改的 12 处（CC:92、:93、:117–120、:183、:184、:219–221、:497–500、:504–506、:550–551，OR:361–362、:438–439，SE:204–207，开工记录“执行者写定”第 3 条）都是已合入文字，按 TS-01 只能经任务行改；capabilities 契约由已结案的 krepi/0.1/F03/T07 交付、经已结案的 krepi/0.1/F03/T08 改过一格，安全模型由已结案的 krepi/0.1/F01/T00 交付，TS-05 不重开它们，改动与复核由发起变更的本任务承担。
- krepi/0.1/F04/T08 D2（Q2）：原文“D2：创建组件：endpoint、notification 与子进程 3 组调用，所需权利、配额与回滚。”改为“D2：创建组件：endpoint、notification 与子进程 3 组调用，所需权利、配额与回滚；子进程的初始 capability 在提交时放入：固定槽放创建者所持新条目的派生项，权利由创建者给出的掩码限定，另播种创建者所持的至多 4 项，都是源的后代、可被撤；capabilities 组件 `contract.md` 的 `Tables::reserve` 与 `Tables::commit` 两行、Extractability 一节的一句与 Transfer 一节的导言、Reservation 一项的一句与末段，域页面 Delegation and revocation 一节的一句，以及 `docs/security.md` Slots 一条的一句随之改写，复核它们与该契约其余各节一致，结果写入批记录。”依据：已合入文字只写了 capability 经 IPC 进入别的进程（OR:438–439）；无源进表的 `install` 只用于对象的首个 capability（CC:330–332）；`reserve` 与 `commit` 的调用者只有 `ipc`（CC:92–93）；跨模块操作的组合者逐项列为 `dispatch`、`ipc`、`lifecycle`（CC:117–120）；Transfer 一节写传递由 IPC 组件随消息组合、接收槽由接收方在等待接收时命名、预留由 IPC 组件随消息保存（CC:497–500、:504–506、:550–551）；安全模型写创建、复制、派生或接收的 capability 落在调用者自己表中由调用者命名的槽（SE:204–207），而初始 capability 由创建者的操作放进子进程的表，槽 0、1 由创建规则固定。子进程一个 capability 都没有时既不能接收也不能调用，krepi/0.1/F04/T01 的服务与 krepi/0.1/F05/T00 D3 都不可达。负责人所选的做法经 `reserve` 与 `commit` 放入、作源的后代，不做第二次 `install`，所以 CC:330–332 不改。未选的做法：提交时另建一个绑定到子线程的启动 endpoint（计划变更相同，另多一个对象及其配额与释放），或不放（要改 krepi/0.1/F04/T01 与 krepi/0.1/F05/T00 的任务行）。
- krepi/0.1/F04/T08 D4（Q7、KD-143）：原文“操作 exit、kill、query、reap、watch（≤6 个），query 含已用 CPU；死亡通知只投递一次；”改为“操作 exit、kill、query、reap、watch（≤6 个），query 含已用 CPU，并以选择参数读出故障记录；capabilities 组件 `contract.md` Rights 一节进程一行与 Control and observation of a process 一段中 OBSERVE 的说明、域页面 Process and thread lifetimes 一节 Interface 的一句随之补上故障记录，Rights 一节线程一行 OBSERVE 的 “query its state” 与 CONTROL 的例子标明属目标全集 0.2「线程、等待、上调与用户拷贝」，复核结果写入批记录；死亡通知只投递一次；”，D4 其余文字不变。依据：CC:183、:219–221 逐项写出 OBSERVE 授权的查询（状态、退出原因、退出码与 CPU 时间）与死亡通知的登记，OR:361–362 写同样四项，都没有故障记录，而 SE:280–282 把故障记录列为观察者的可观察输出。负责人取 `query` 的选择参数（v1 仍是 5 个操作，krepi/0.1/F04/T05 D1 不改）；回答允许并入本次变更或写成读法，执行者取并入，因为逐项列举的说明读不出第五项，而同一契约本来就在本次改写。CC:184 线程一行的 OBSERVE 只有 “query its state”，CONTROL 的例子是 “such as the interrupt of its wait”，两者在 0.1 都没有操作（0.1 的 `query` 作用于进程；waits 契约 `docs/domains/ipc-waits/waits/contract.md`@`7b131a5` :500–502 写 0.1 没有中断等待的操作）；KD-143 把标明它属 0.2 交给下一个改动 capabilities 契约的任务，本任务即是，一并写入。未选的做法：加第 6 个操作 `fault_record`（改 krepi/0.1/F04/T05 D1 的“五个操作”），或只写串口（契约不改，故障记录没有观察者）。
- krepi/0.1/V05/T00 D1（Q2、Q7）：规格来源的括注原文“（`krepi/0.1/F03/T07` 入库，Rights 一节的线程 CONTROL 一格经 `krepi/0.1/F03/T08` 改写，@ 提交）”，改为“（`krepi/0.1/F03/T07` 入库，Rights 一节的线程 CONTROL 一格经 `krepi/0.1/F03/T08` 改写，`Tables::reserve` 与 `Tables::commit` 两行、Extractability 一节的一句、Transfer 一节与 Rights 一节的进程与线程两行及 Control and observation of a process 一段经 `krepi/0.1/F04/T08` 改写，@ 提交）”，判据的其余文字不变。依据：D1 以 capabilities 契约 @ 提交为来源，krepi/0.1/F03/T08 的关闭记录已把这一行的“@ 提交”写定为 `7b131a5`（TS-05 不改那份记录）；krepi/0.1/F04/T08 的关闭记录把最后一个改动 capabilities `contract.md` 的合并提交与 capabilities 两份文件在该提交上的 SHA-256 写为这一行的“@ 提交”，取代 `7b131a5`（krepi/0.1/V02/T00 D1 仍为 `5e3c8d8`：objects 两份文件不改）。SE 不是 D1 的来源，它的一句不进括注。依赖列不改：它的验收依赖 krepi/0.1/V02/T03（`casxi-build@8eda80c0:plans/krepi-0.1.md:414`）以 krepi/0.1/F04/T08 为验收依赖，所以它不能在后者关闭之前开工，不需要 krepi/0.1/F03/T09 为 krepi/0.1/V01/T00 设的那种停止条件。
- 核对后不改：
  - krepi/0.1/F04/T08 D6：四个 V 任务的输入不变；capabilities 两份文件的 SHA-256 按开工记录 D6 的判断写入关闭记录，同 krepi/0.1/F03/T08 的 D5 不改。
  - krepi/0.1/F04/T03（`casxi-build@8eda80c0:plans/krepi-0.1.md:317`，Q6、Q8）：D1 原文“每进程提交上限为启动配置，默认值 ≥1 MiB 写入开工记录”，负责人取每进程的提交封顶字段（推荐项），它在容量记录自字节 48 起的 VM 与装载部分，krepi `docs/domains/objects-capabilities/objects/contract.md`@`7b131a5` :316–321 把这一部分交给 VM 与装载组件，字段由本任务的 VM 契约写定，不改已合入文字，这一句按字面成立；D3 的“1 个在途引用推迟 completed 的确定性用例”在主机测试中持住一个未确认的计划（Q6）。
  - krepi/0.1/F04/T07（`:321`，Q8）：D1 原文“配置值取实测值乘以开工记录写定的余量，包括 VM 提交上限”，读作每进程封顶与 root 的已提交页上限两个字段；与 krepi `docs/architecture.md`@`7b131a5` :194–196 的 “a commit limit of at least 1 MiB for each process” 一样按字面成立（两者的默认值都不小于 256 页，开工记录第 13 条）。
  - krepi/0.1/F04/T00（`casxi-build@8eda80c0:plans/krepi-0.1.md:314`，Q1）：D1 的“装载请求调用”由它的开工记录读作 `spawn_begin`、`spawn_segment`、`spawn_abort` 三个暂存调用，`spawn_commit` 归 krepi/0.1/F04/T02；读法不被接受时另行计划变更（开工记录 Q1）。
  - krepi/0.1/F04/T02（`:316`，Q1、Q2）：D1 的“参数、所需权利与错误码”含 `spawn_grant` 与播种（三个暂存调用按 Q1 归 `krepi/0.1/F04/T00`），D2 的用例不增加。
  - krepi/0.1/F04/T05（`:319`，Q3、Q7）：D1 的五个操作与 query 的结果不变，故障记录另以选择参数读出；D2 的“阻塞中的对端得到 PEER_CLOSED”与“计数回到基线”在 owner 调 kill 再 reap 之后成立，用例按此写。
  - krepi/0.1/F04/T06（`:320`，Q2、Q3）：销毁中设备授权的排空是销毁的阶段 1，只由 kill 推进，D3 的“被强杀时丢弃待投递事件”按强杀用例写；驱动拿到的授权由 root 签发后经播种或 IPC 交付，D1 的“授权只能由 root 持有的目录 capability 签发”不变。
  - krepi/0.1/F04/T01（`:315`，Q3、Q4）：D3 的重启由 owner 在收到死亡通知后先 kill 再 reap，owner 要自己 watch，并在 reap 前一直持有带 CONTROL 的 capability；持有 root 进程的 CONTROL 即持有停机权，交不交出由它的服务拓扑决定。
  - krepi/0.1/F05/T00（`:343`，Q2、Q3）：D3 的参数与环境经播种的 endpoint 逐次取用，每次 16 字节，带宽与启动 endpoint 的槽登记为 KD-160；“正常退出与立即退出经 exit 完成，资源回到基线”在 owner 调 kill 再 reap 之后成立。
  - krepi/0.1/F05/T02（`:345`，Q3）：D3 的“exit 与强杀各 1 例……计数回到基线”同上，exit 一例在 owner 调 kill 再 reap 之后核对计数。
  - krepi/0.1/F03/T01（`:285`）：capability 表只按位核对权利，`reserve` 与 `commit` 的入口与参数不变，不受 Called by、组合者名单与 Transfer 一节的文字影响。
  - krepi/0.1/V08/T00（`:492`，Q1）：D4 的冻结入口仍是分派函数与 `validate` 两项，`validate` 的段、提交与配置三种步骤是一个入口的参数；D1 的装载复验对配置上限参数化不变。
  - krepi/0.1/V09/T00、krepi/0.1/V11/T00（`:505`、`:531`，Q2、Q3）：以本任务的创建与生命周期契约 @ 提交为输入，权利沿用 krepi/0.1/V05/T00 的定义，文字不变；V09 D1 的“三组创建调用的配额扣减、权利检查、中途失败回滚与容量”含子进程的初始 capability，由创建契约 @ 提交与 krepi/0.1/V05/T00 的转授定义覆盖；V11 D1 的“进程销毁按续作分步”含由 kill 推进的各阶段。
  - krepi/0.1/V10/T00（`:518`，Q6、Q8）：D1 的“两阶段撤权”含进程撤除这一触发者，“提交上限与 VA 窗口对配置参数化”含每进程封顶；入口超过 12 个时按 D4 拆成两个目标（开工记录第 4 条）。
  - krepi/0.1/V02/T00（`:411`）：objects 契约不改，“@ 提交”仍为 `5e3c8d8`。
  - krepi/0.1/F03/T07、krepi/0.1/F03/T08（`:278`、`:279`，已结案，TS-05）：任务行不改。
- 核对后不改的已合入文字：CC:330–332（播种用派生，不是无源的 `install`）；CC:779–783 的 Determinism 一节 Slots 一条（`reserve` 的槽是参数，由其调用者 `creation` 给出，它链接的 SE 规则改写后仍成立，末句只写 root 的固定槽，不是穷举）；krepi `docs/domains/objects-capabilities/objects/contract.md`@`7b131a5` :695–697 的 Determinism 一节 Slots 一条末句（“The slot of a capability is the caller's choice”，理由同上：caller 指入口的调用者，子进程的槽是 `creation` 传给 `reserve` 的参数）；以上两条按 ADR-0040 的“后果”一节读；capabilities 组件 `requirements.md` 的 CAPS-R02（“OBSERVE authorizes its queries”，:90）与 CAPS-R08（只写消息所带的 capability，:236–242）；krepi `docs/architecture.md`@`7b131a5` :429–431 的 Capability transfer 一条（只写 IPC 的传递）；SE:105–112 的 Confinement（创建调用读作共享通道，推导见 ADR-0040 决策 2）。

### 任务行以外的文字

- 核对后不改：[0.1 阶段计划](krepi-0.1.md) F04 节导言（DR03 仍把用户拷贝放在 0.2，Q1 (a) 的参数都在寄存器中）、[目标全集](krepi-target-scope.md) 与 [krepi 交付计划](krepi.md) 都没有写子进程的初始 capability、销毁的推进者与故障记录的读出；[0.1 状态](../progress/projects/krepi-0.1.md) 中 krepi/0.1/V05/T00 一行不改（本任务、krepi/0.1/F04 两行与“下一步”第 1 项随开工改写，发现登记的改动见下节）。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。
- ADR：[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md) 决策 3 的 P2 写创建、复制、派生、接收由调用者给出自己表中的目标槽，字面不含子进程的初始 capability；按问题 A 由 [ADR-0040](../docs/decisions/0040-krepi-child-initial-capabilities.md) 修订（子进程的提交在子进程第一次运行之前把初始 capability 放进子进程的表，只落在创建规则固定的槽或创建者命名的至多 4 个播种槽，都是创建者所持条目的后代、可被撤回；root 的首批 capability 由 root 的启动放进固定槽，不在其内），D2 中 SE 一句按它写。ADR-0020 的正文不改，页首的“后续变更”一条追加注记，与本变更同一个 PR。任务行不因 ADR-0040 再改：D2 已含 SE 一句。

### 发现登记的改动

- KD-143：由 D4 的改写纳入（CC:184 的原例标明属 0.2），建议归属一栏注明；本任务关闭时删去或改写。
- 开工记录草稿的占位发现 KD-NEW-F04T08-16（CC:184 的线程 OBSERVE 在 0.1 没有操作）由 D4 的改写处置，不登记。
- 定稿时拟登记的 ADR-0020 决策 3 的 P2 一条（字面不含子进程的初始 capability）不登记：负责人取问题 A 的同时修订 P2，由 ADR-0040 处置。
- 同一 PR 新登记的其余发现 KD-145–KD-160（开工记录“新登记的发现”）与随开工记录做的其他注明（KD-61、KD-104、KD-105、KD-108、KD-113、KD-114、KD-115、KD-129、KD-141）与本节的任务行改动无关，其中由 Q2 (a) 引出的启动信息带宽与启动 endpoint 的槽一条（KD-160）交 krepi/0.1/F05/T00 的开工记录，不改任务行。

## krepi/0.1/F04/T08 批 3 中的计划变更（2026-11-12）

2026-11-12（America/Los_Angeles）：负责人审阅 krepi/0.1/F04/T08 批 3 的 krepi PR #45（分支 `docs/dispatch-contract`，head `c3d90c7`，基点 main@`b336dc3`）时，以结构化问题（两问同时）对返回前挂起的中断作出决定。PR 3 的分派契约写：核心不读中断控制器（只有架构 crate 读），选定线程之后，架构 crate 发现中断挂起时不返回 EL0，带着该中断再进入核心，中断按 `Irq` 在一次单独的转换中处理，所以没有线程在中断挂起时返回 EL0；已合入的 address-space 契约写返回的组合者在同一次转换中先处理挂起的中断、再选择线程。问 1 负责人选第二项“计划变更，本 PR 一并改 address-space 契约”，不是推荐项（推荐的是按分派契约写、把与 address-space 契约的不同登记为一条发现）；问 2（批准 #45 的 head `c3d90c7` 并认可批 3 与开工记录不同的 16 组写法）按问题中写明的规则随问 1 的选择作废，address-space 契约改完后重新请负责人批准新的 head，16 组的认可除第 1 组（即本项）随改动变化外，作为负责人的意见保留。回答原文在项目组工件目录 `artifacts/krepi/f04-t08/batch3-answers.md`，不入库。按开工记录的停止条件 9 与 TS-06 登记于此：本变更经负责人批准合入之前，PR 3 不改 address-space 契约，合入后在 #45 上改写、重新评审。本变更是单独的 casxi-build PR，不计入预算（[casxi-build 的 PR 不计预算](#casxi-build-的-pr-不计预算2026-11-08)）。只改 1 个任务行（`casxi-build@0efdb46d:plans/krepi-0.1.md:322`，行数不变）；本任务已开工，冻结的分母随之扩大（TS-06）：D1 加要改的已合入文字 5 处。判据条数（6 条，TS-02）、依赖列与验收依赖、不含列、预算（M，≤3 PR，已用 2 个：#43、#44，#45 是第 3 个）与推进队列的位次（第 20 位）都不变；没有新增或作废编号，旧编号的去向不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3。

### 改动的任务行

下文 AS:n 指 krepi `docs/domains/memory/address-space/contract.md`@`b336dc3`（krepi #44 的合并）第 n 行，PR 3 的 head `c3d90c7` 上该页 :304 之后的行号各加 2；DQ:n 指 head `c3d90c7` 上 `docs/domains/runtime-sdk/dispatch/contract.md`（未合入）第 n 行。

- krepi/0.1/F04/T08 交付物：原文末句“……以及 `docs/security.md` Internal choices 一节 Slots 一条的一句，加上子进程的初始 capability 与故障记录的读出，并标明线程一行的原例属目标全集 0.2”，其后加“；另改 `docs/domains/memory` 下 address-space 组件 `contract.md` 的 Composer of the return 一条术语、The return 的第 1 步与四步之后的一段、`__el0_return` 各步之前的一句，以及 Kernel stacks and blocking 一节 Execution again 一项的一句，使返回前挂起的中断在单独的转换中处理”。依据：要改的 5 处都是已合入文字，按 TS-01 只能经任务行改：
  - AS:86–89，Terms 中的 Composer of the return：“which handles the pending interrupts, chooses the thread that is to run, …”；
  - AS:448–451，The return 的第 1 步：“handles every interrupt that is pending, as for the class `Irq`, and then chooses the thread that is to run”；
  - AS:464–469，四步之后一段的首句：“The composer handles the pending interrupts itself, with every exception masked, and does not leave them to be taken at EL0 after the `ERET`”；它的理由（`ERET` 后首条指令的同步异常如 `SVC` 与挂起的 IRQ 谁先，架构没有规定，安全页的 internal choices 让同步异常在先）与其后讲抢占点的一句（AS:469–472）在改写中保留；
  - AS:474–476，`__el0_return` 各步之前的一句：`el0_dispatch` 或 root 首次返回时的启动接线 “then calls `__el0_return` with the plan”，没有挂起中断的条件；
  - AS:870–872，Kernel stacks and blocking 一节的 Execution again 一项：“The composer of the return handles the pending interrupt before it chooses a thread”。

  address-space 契约由已结案的 krepi/0.1/F03/T09 交付（krepi #39 `8af7f86`），此后只有本任务批 1（krepi #43）在 AS:304–307 补过 VM 窗口的链接；TS-05 不重开 krepi/0.1/F03/T09，改动与复核由发起变更的本任务承担。
- krepi/0.1/F04/T08 D1：原文末句“……映像窗口、段数、私有页数、初始栈与启动包上限都是启动配置（DR02）。”，其后加“address-space 组件 `contract.md` 的 Composer of the return 一条术语、The return 的第 1 步与四步之后的一段、`__el0_return` 各步之前的一句与 Execution again 一项的一句随之按分派组件的规则改写：核心不读中断控制器，中断挂起时 `el0_dispatch` 与 root 首次返回时的启动接线不返回 EL0，带着该中断再进入核心，它在单独的转换中按 `Irq` 类别处理；复核它们与该契约其余各节一致，结果写入批记录。”，D1 其余文字不变。依据：
  - 分派契约（DQ:604，The round trip of plans 一表的返回一行；DQ:703–709，The return 一节的 Interrupts before the return 一项）写：只有架构 crate 读中断控制器（与 krepi `docs/domains/boot-platform/boot/contract.md`@`b336dc3` :77、:232–238、:513 一致：GIC 的寄存器只由板的 `irq::init` 与 `irq::handle` 访问），核心读不到挂起的中断，组合者不能在选择之前处理它；`el0_dispatch` 为返回计划装好计时器后，没有中断挂起时调用 `__el0_return`，有中断挂起时确认它，为计划中的线程带着该 IRQ 调用 `dispatch::entry`，中断在它自己的转换中以那次转换的时间处理，那次转换的返回重新选择。两种写法都不让中断留到 `ERET` 之后在 EL0 被取，差别在于中断在哪一次转换中、在选择之前还是之后处理；已合入的 address-space 契约按前者写，PR 3 的分派契约按后者写，并在 DQ:710–714 写明两者的不同。
  - 负责人的选择：改 address-space 契约，使两页写同一条规则。未选的推荐项：按分派契约写，把不同登记为一条发现，address-space 契约留给下一个改动它的任务。
  - root 的首次返回（执行者的读法，随本变更由负责人批准）：AS:474–476 的主语是 `__el0_return` 的两个调用者（AS:131 的 Called by 同），root 启动的第 8 步（AS:640–643）写启动接线 “composes the first return as the composer of the return does, and calls `__el0_return`”，旧文字由此也覆盖 root 的首次返回；所以改写后的条件对两个调用者都成立：启动接线在 root 首次 `ERET` 之前发现中断挂起（例如计时器的截止时间已过）时，同样带着该中断进入核心，D1 写明这一点。另一种做法是只写 `el0_dispatch`、论证启动时没有中断挂起，会在旧文字覆盖过的地方留下缺口，不取。分派契约（未合入，属 D1）随之在 `dispatch::entry` 的 Called by 一格（DQ:139）加上启动接线。
  - 判断：PR 3 改写这 5 处，复核它们与 address-space 契约其余各节（含下文核对后不改的各处）和分派契约一致，结果写入批 3 的批记录（同时是关闭记录）；改动行数与其他已合入文字一起写入批记录（TS-15）。
- 核对后不改的任务行：
  - krepi/0.1/F03/T05（`casxi-build@0efdb46d:plans/krepi-0.1.md:282`，PLANNED，没有开工记录）：address-space 组件与 EL0 入口的实现，任务行没有写返回前中断的次序，按改写后的契约实现；返回时确认中断给 `irq::handle` 多出的调用者仍按 KD-110 归它（见“发现登记的改动”）。
  - krepi/0.1/F03/T06（`:283`）：D2 的 SVC yield 与定时器 IRQ 交错运行、交付物的 “ERET 前的 `validate`”（返回的第 2 步）按字面成立。
  - krepi/0.1/F03/T04（`:284`）：D2 的“更高优先级就绪时由定时器 IRQ 抢占较低优先级”在该 IRQ 自己的转换中完成，按字面成立。
  - krepi/0.1/F04/T00（`:314`）：按分派契约实现，任务行没有写返回的次序。
  - krepi/0.1/V08/T00（`:492`）：输入是分派契约 @ 提交；D4 的冻结入口仍是分派函数与 `validate` 两项，`entry` 与 `compose_return` 的跨组件效果登记为 OPEN，不变。
  - krepi/0.1/V03/T00（`:426`）：context 契约不改，D1 的“@ 提交”仍为 `8af7f86`（krepi/0.1/F03/T09 的关闭记录）。address-space 在 0.1 没有规格行（`:280` D4），没有“@ 提交”要改写，本任务 D6 的 SHA-256 不含它。
  - krepi/0.1/F03/T09、krepi/0.1/F03/T08（`:280`、`:279`，已结案，TS-05）：任务行不改。
  - 计划中其余写到挂起的中断、中断或 IRQ 的各处都没有引用旧的规则。
- 核对后不改的已合入文字（都在 krepi@`b336dc3`）：
  - address-space 契约：AS:124、:131 的 Called by（`join`、`ttbr0` 由组合者与启动接线调用；`__el0_return` 由 `el0_dispatch` 与启动接线以组合者的返回计划调用）；AS:527 的 `Irq` 一行与 AS:535–537、:993–1002（Determinism）：同步异常在先，中断只在执行模型取它们的地方取；AS:640–643 root 启动的第 8 步，按改写后的 AS:474–476 读（见上）；AS:1023 当前线程一行。
  - address-space 需求 ASP-R12（`requirements.md` :329–334，“the kernel handles the pending interrupt before any return to EL0”：内核含核心与架构 crate，按字面成立），ASP-R06、ASP-R07。
  - context 契约 :69（`validate` 由 address-space 契约所称的组合者调用）、:315–318 与 :324 的状态行；context 需求。
  - boot 契约 :232–238（`irq::handle`）与 :513 的 GIC 状态行：对测试镜像成立；返回时确认中断是 KD-110 中已交 krepi/0.1/F03/T05 的一项。
  - scheduler 契约 :251–275、:297–333（Preemption：“the composer of its return calls `preempt` and then `choose`”）与 :752–758，SCHED-R05（需求 :167–171），scheduling 域页面 :244–258：做那次返回的是 IRQ 自己的转换。
  - waits 契约 :323–331（每次转换先结算到期）、:892–895 与 :1421；ipc 契约 :1070–1072。
  - `docs/architecture.md` :363–370（“handles interrupts and scheduling only before it returns to EL0 …”）与 :401–405；`docs/security.md` :249–253（Exceptions）与 :312–324（ND-01、ND-02）。
  - 写长操作在抢占点停下的各处（AS:864–865，`docs/architecture.md` :384–393，capabilities 契约 :478–486 与 :879–881，objects-capabilities 域页面 :477–481，vm 契约 :529–534 与 :982–988，lifecycle 契约 :341–346、:460–465 与 :987–993，creation 契约 :1116–1121 与 :1167–1168）：说的是抢占点，不是返回，本变更不改。其中写成“中断挂起时停下”的几处与分派组件“每一步都以 `Again` 结束”的写法不同，这一点按批 3 的做法另行登记为发现（批记录），不在本变更。
  - memory、boot-platform（:384–400）与 objects-capabilities 的域页面；page-tables、fdt、objects 契约，`docs/conventions/` 与 `docs/porting/`；`verification/open.json`：Open obligations 没有行要改，不重新生成。

### 任务行以外的文字

- 开工记录追加 [开工后的计划变更（2026-11-12）](../progress/history/krepi/2026-11-11-f04-t08-start.md#开工后的计划变更2026-11-12)：D1 的分母加 5 处；取代第 11 条中返回的组合一句（“先处理挂起的中断，再按调度规则选择，最后 `validate`”）、“交付位置”与第 3 条的“只改”范围、分母清单 D5 一行中计划变更各处的归属与批 3 的 PR 3 内容；并记停止条件第 9 项由本变更满足。
- 已结案任务的记录不改（TS-05）：krepi/0.1/F03/T09 的 [关闭记录](../progress/history/krepi/2026-11-10-f03-t09-close.md) “与开工记录的不同”第 1 条（返回前先处理挂起的中断，A:447–450、:463–471@`8af7f86`）记的是该任务当时的写法，它的理由（`ERET` 后首条指令的同步异常与挂起的中断谁先）在改写中保留，该任务不重开；krepi/0.1/F03/T08 的 [开工记录](../progress/history/krepi/2026-11-10-f03-t08-start.md) 中“返回前先处理挂起的中断（:447–450、:463–471，scheduler 的选择在这之后）”一句同样不改，scheduler 契约的文字不受影响（见上）。
- 同一 PR 中分派契约随之的改动是未合入文字，属 D1，不在本变更：删去 DQ:710–714 写两者不同的一句，`dispatch::entry` 的 Called by（DQ:139）加上启动接线。
- 核对后不改：[0.1 阶段计划](krepi-0.1.md) F04 节导言、[目标全集](krepi-target-scope.md) 与 [krepi 交付计划](krepi.md) 都没有写返回前中断的次序；[ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md) 的 EX-1、EX-3（:37、:39）与 [提案](../docs/proposals/krepi-object-abi-vm-execution.md) 的重新执行一条（:205）与改写后的规则一致；[0.1 状态](../progress/projects/krepi-0.1.md) 本变更不改（状态行与 KD-110 随批 3 的关闭记录改写，见下节）。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 发现登记的改动

- KD-110：“返回前处理挂起的中断（同页 :447–450、:463–471）使 `irq::handle` 多了一个调用者”一句的前提随本变更改变：返回前确认挂起中断的是架构 crate 的 `el0_dispatch`（以及 root 首次返回时的启动接线），不再是核心的组合者；它的后果（boot 契约 `boot/contract.md:232`、:513 只写 `irq::handle` 在 IRQ 的分派中运行）与建议归属（krepi/0.1/F03/T05 改写 `irq::handle` 的调用者）都不变。本变更不改状态页；这一句的前提与所引行号由本任务批 3 的关闭记录在发现登记中改写。
- 没有新增或删去的条目；上文所说批 3 另行登记的长操作写法一条与本节无关。

## kyto 长期版本 ADR 的随附变更（2026-11-11）

2026-11-11（America/Los_Angeles）：负责人回答了 kyto 长期规划的问题，kyto 的版本结构、两条线的先后与各版的内容写成 [ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md)（过程见 [长期规划记录](../progress/history/kyto/2026-11-11-long-term-plan.md)，原话在项目组工件目录，不入库）。与 krepi 有关的是：kyto 按成熟度切版本，横握领先一版；kyto 0.2 交只含两族共用核心块、不按外形的起步载板；横握的首版整机样机在 kyto 0.3，翻盖的在 kyto 0.4；横握的冻结候选在 kyto 0.5、发布修订在 kyto 1.0，翻盖的冻结候选在 kyto 1.0、发布修订在 kyto 1.1（ADR-0041 决策 2、16）；整机配置每条线常设当前与上一个，最多 4 个（ADR-0041 决策 12）；调试 UART、以太网、无线与 eMMC 写入的 kyto 一侧已定（ADR-0041 决策 22–25）；采集与受控 I/O 改为经 USB 接整机的外置采集盒，单独交付，1.0 的范围按通道类别对标 CBL 2（ADR-0041 决策 29–31）；HIL 输入注入与显示采集的第二段在 kyto 0.2 的队首，0.2 起一台主机两个实例（ADR-0041 决策 34、35）；整机 HIL 加矩阵注入与相机采集，翻盖的合盖事件现在登记（ADR-0041 决策 36）。kyto 目标全集在同一 PR 按版本改写，补登 13 个条目，其中「CM5 核心与起步载板」「外置采集盒」「产品路径 HIL」与 krepi 有关；kyto 0.1 的任务行不改。本节按 TS-06 登记对 krepi 页面的随附改动。变更与 ADR-0041 在同一个 PR 中提交，只记录负责人决定、按规则推出的改写与待 krepi 会话审的草案（K2、K5、K6、K12 中标明），按 TS-03 不计入任何任务预算。目标全集新增一个小节（8 行，见 K7），其后各行下移 8 行；下文目标全集的行号按改后的文件，:395 之前的行在改动前后同号。交付计划不改。

改变 krepi 责任或证据写法的各处（下文标 K1–K13）合入前送 krepi 会话审，结论与处置记入长期规划记录；评审意见不是负责人的批准。其中两组是本 PR 的必改项。一是合盖事件（K5，以及 K9 中括注的替换）：ADR-0039 决策 20 定 krepi 一侧“到 krepi 相应阶段实例化或负责人决定合盖信号的注入时再加”，负责人 2026-11-11 已回答合盖信号的注入，条件已满足，按 ADR-0041 决策 36 登记。二是“电气扩展”“采集与扩展器件”两行与覆盖矩阵中 CAP-15、CAP-16、整机流程 3 三行（K10、K11）：负责人所选的选项原文要求同一提交更新 krepi 目标全集的这两行（ADR-0041 决策 29）。这两组送审的只是措辞与 krepi 一侧的版本落点；krepi 会话不同意登记时交负责人，不删。0.3「整机验收」的登记字段与前提（K6）、翻盖整机另立的条目（K7）与 0.5「1.0 联合验收与整机流程」的前提（K9）按 krepi 会话 2026-11-11 对整机配置、翻盖进入 krepi 验收与联合验收后备规则三问的评审意见写（原文在项目组工件目录）；krepi 会话交负责人定的四项，负责人同日都选了推荐项（见下文“待负责人决定事项的变化”）。这三处随本 PR 再送 krepi 会话复核。krepi 会话 2026-11-12 第二轮复核（评审意见，原文在项目组工件目录）：同意 K1–K13 与目标全集各处一一对应、本节合乎计划变更的格式，任务行、编号、分母、依赖、预算、队列、护栏 7 与 0.1 状态页都没改，必改两组的实质与 ADR-0041 决策 29–31、36 一致；提出的措辞与落点修改，本节在各项中以“第二轮”标出，另加 K14、K15；其中交负责人的三项，负责人同日回答（见“待负责人决定事项的变化”）。

按 TS-06 登记：没有改动的任务行，没有新增或作废编号，旧编号的去向不变，没有冻结的分母受影响；判据条数、验收依赖、预算、推进队列的位次与检查点都不变；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16，跨里程碑移交最多仍为 3。目标全集新增的条目「翻盖整机的接入与验收」是自 0.5「1.0 联合验收与整机流程」拆出的范围；其中翻盖的整机流程与续航由翻盖的发布修订改到冻结候选上取得，作为 0.5 中不进阶段门的部分，并登记 1.0 之后的复验；覆盖矩阵在同一提交更新（护栏 1）。kyto 的交付以条目的前提与跨项目条目与 krepi 相接，不进 krepi 的依赖列（ADR-0036 决策 14）。

### 改动的任务行

- 无。krepi 0.1 的任务行、判据、依赖、推进队列、检查点与阶段门都不改。ADR-0041 不改 kyto 0.1 的任务行，krepi 0.1 中引用 kyto 任务的句子仍按 [kyto 任务改给横握之后的读法](#kyto-任务改给横握之后的读法) 读。

### 任务行以外的文字

- [目标全集](krepi-target-scope.md)（护栏 1，与 ADR-0041、kyto 目标全集的改写同一提交；新增一个小节与其中一个条目，其余在原行内改写）：
  - K1 接口表 IF-07（:94）：krepi 侧约定末尾加 kyto 翻盖的合盖与开盖事件：合盖信号由 kyto 定义，电源管理服务处理合盖休眠与唤醒并把事件交给 kosmo（ADR-0041 决策 36）；参与项目不改：IF-07 不加 ui，kosmo 一侧的义务只写在 kosmo 目标全集（ADR-0033 决策 5）。依据：同一 PR 中接口清单的 IF-07 加翻盖的合盖信号（kyto 定义、krepi 的电源服务处理，合上与打开时的策略是 kosmo 的义务，登记在 kosmo 目标全集的接口表），“需求编号是键”一条要求接口清单改动时在同一提交更新本文的对应行；覆盖矩阵 IF-07 的落点见 K10。第二轮（krepi 会话 2026-11-12 的评审意见，可选项）：电源管理服务一句改为读入合盖信号、把合上与打开的事件交给 kosmo，并执行合盖休眠与唤醒的机制；没有写“按 kosmo 的策略”；第三轮：合盖时熄屏之外的休眠动作由谁定，由纳入合盖事件的那次实例化与 kosmo 会话核对写明（「电源、热与生命周期设备」的前提与待决定）。
  - K2 0.2「CM5 板级支持」（:288）：
    - 内容：开发板一句后加 kyto 0.2 的起步载板（只含两族共用核心块、不按外形，是共用核心的参考实现），可作本条目的另一块真实载板，用不用、用于哪些子集由 0.2 实例化定（ADR-0041 决策 16）；“调试 UART 不沿用”改为调试 UART 同为 BCM2712 的 UART10，但在 CM5 上不经板对板连接器引出，UART10 的入口契约（保留固件的分频，DR08）按 CM5 复核；USB 一段末尾加 kyto 一侧的默认：DWC2 口只作服务口（刷写、恢复与可能的设备模式），不作对外 host 口（ADR-0041 决策 43），按此 1.0 之前不需要它的主机驱动；EEPROM 一句后加每块 CM5 板首次网络启动之前经 usbboot 写一次 EEPROM 的启动顺序，按负责人的一次授权清单执行（ADR-0041 决策 23）。
    - 前提与待决定：「HIL 的 CM5 板型」的括注由“CM5 上镜像的投递方式，网络启动或 usbboot，随它定”改为镜像的投递以网络启动为主，Pi 5、CM5 IO Board 与两族整机同一条投递路径，整机的以太网经服务口，经 usbboot 的 USB 设备启动作恢复与后备（ADR-0041 决策 23）；加 kyto 目标全集「CM5 核心与起步载板」（kyto 0.2：起步载板、200 针分配表 v1 与 CM5 电源控制接口的信号和时序）；BOOT_ORDER 一句加“首次网络启动之前写一次”；控制台的两条路改为 kyto 一侧已定的专用调试 UART：开发用的 CM5 在模块顶面焊装 3 针座（负责人执行的动手步骤，记入 kyto 的样件记录），产品载板以 4.0 mm 堆高加弹簧针顶 TP35、TP36，由 kyto 0.2 的试件先确认；经 RP1 UART0 的一条只在试件证明不可行、负责人重答之后才考虑，选它时登记偏离 IF-08 的规则与两项固件配置的核对照旧（ADR-0041 决策 22）。
    - 依据：负责人选定专用调试 UART、产品用弹簧针，以太网引到服务口、不装 RJ45，每块 CM5 板首次网络启动前写一次启动顺序（ADR-0041 决策 22、23）；起步载板是否作 krepi 的真实载板由 krepi 定（ADR-0041 决策 16）；DWC2 口只作服务口是 ADR-0041 决策 43 接受的推荐默认，krepi 一侧的读法送 krepi 会话审；[硬件平台契约](../docs/architecture/hardware-platform.md#cm5) 的 CM5 一节写专用调试 UART 是 BCM2712 的 UART10，信号引到背面测试点 TP35、TP36，板对板连接器上没有它。
    - 第二轮（krepi 会话 2026-11-12 的评审意见）：内容中起步载板的括注加用作 HIL 证据时同 CM5 IO Board 的条件（板型已交付、实验台已登记）、登记行产品线标“开发板”，以及它的 DTB 进 CM5 产品镜像还是只进测试镜像由 0.2 实例化定；overlay 一句加翻盖一族的 overlay 随「翻盖整机的接入与验收」（翻盖主板 v1 在 kyto 0.4）；DWC2 一句写明“krepi 1.0 之前”；温控切片一句加 kyto 0.2「电源原型与测量」的裸板热记录可作 0.2 温控 ADR 的输入、不作 krepi 的证据；版本登记表一句的载板列由“kyto 某族主板的版本（共用核心若做成独立小板，另写核心板的版本）”改为 kyto 载板的核心修订与形态板修订两列（同 0.3「整机验收」），“登记表是否加列”一句加 0.3「整机验收」所列的整机字段是加列的输入、宜在 0.2 一次加齐；EEPROM 一句改为写入按 TS-11 由负责人授权，首次网络启动前写启动顺序按一次授权清单执行（限定板卡与取值，写入前后回读；清单之外仍逐次授权），消去同一句里先写逐次授权、又写一次授权清单的两读。前提中「CM5 核心与起步载板」的括注加它是 kyto 载板板级源文件的输入，未交付时板级源文件与相应 CI 测试的去向由 0.2 实例化的计划变更写明；“由 0.2 实例化的计划变更扩到 CM5”所列各处加 [仓库地图](../docs/governance/repositories.md) 中只写 Pi 5 的两句（ktema 一行与“设计和证据归属”一节）。依据：每族产品驱动与 overlay 的落点已由 [ADR-0039 的随附变更](#adr-0039-的随附变更2026-11-11) K11 定，「翻盖整机的接入与验收」只承接它们在翻盖整机上的接入与回归；同一张登记表只有一种列定义，按只追加规则 0.2 不加齐时 0.2 起步载板的行就缺核心修订（ADR-0041 决策 8、12）；kyto 的记录不作 krepi 的证据（护栏 4）。
  - K3 0.2「设备权限、输入与显示」（:290）：前提中「HIL 输入注入与显示采集」的括注加第一段（注入器与采集设备的选型 ADR 与 HIL 工具中的设备抽象）在 kyto 0.1 的 `kyto/0.1/H01`，第二段（实物驱动、实验台集成与实机鉴定，Pi 5 与 CM5 IO Board）在 kyto 0.2 的队首（ADR-0041 决策 34）；其余不改。依据：kyto 0.1 已插入第一段（[kyto 0.1 阶段计划](kyto-0.1.md)），第二段的落点由 ADR-0041 定。
  - K4 0.3「存储栈」（:313）：内容中 usbboot 写 eMMC 一句后加 kyto 一侧的归类：经 usbboot 的大容量存储模式刷写 eMMC 与只暴露 eMMC 都算写存储介质，eMMC 的一次性设置（分区配置完成位、永久写保护、RPMB 密钥）与 OTP 列为不可逆写入，kyto 的 HIL 工具不实现（ADR-0041 决策 25）；前提加 kyto 载板的 eMMC 与掉电预警一侧为输入（kyto 目标全集「CM5 载板首版」的 C08、W06，横握 kyto 0.3、翻盖 kyto 0.4）。覆盖需求不变。
  - K5 0.3「电源、热与生命周期设备」（:314，必改）：内容末尾加 kyto 翻盖的合盖事件：翻盖合上与打开时的合盖休眠与唤醒（休眠的含义见同行挂起到内存一条），输入是 kyto 交付的合盖信号定义（kyto 目标全集的 W13：翻盖 kyto 0.3 交接线原型与合盖信号的定义，0.4 上板），合盖即由硬件关背光，krepi 不运行时也成立，合盖与开盖时的面板电源与熄屏策略在 kosmo，电源管理服务把事件交给它（ADR-0041 决策 36）。前提中「CM5 载板首版」的括注加翻盖的合盖输入，另加「CM5 核心与起步载板」（CM5 电源控制接口与上电、断电时序的信号与时序，kyto 目标全集的 W16，kyto 0.2 交，宜在本阶段实例化之前）；末尾加 krepi 一侧落点的草案：合盖事件一项随翻盖整机进入 krepi 的验收实例化（翻盖的首版整机样机在 kyto 0.4，见 K7 新增的「翻盖整机的接入与验收」），落点由该次阶段实例化的计划变更写明，不进本阶段门。覆盖需求不变（IF-07 与 IF-05 的背光已在列）。依据：ADR-0039 决策 20 的条件已满足（见上文）；合盖即由硬件关背光是 ADR-0041 决策 36 接受的推荐默认；翻盖的首版整机样机在 kyto 0.4，合盖事件的验收不早于翻盖接入 HIL；合盖休眠与唤醒的功能在「翻盖整机的接入与验收」的接入之后一部分验收（K7）。第二轮（krepi 会话 2026-11-12 的评审意见，并取 kosmo 会话的一处措辞）：内容中“合盖即由硬件关背光，krepi 不运行时也成立”移到前提，写作 kyto 一侧的硬件默认，它与 krepi 背光机制的关系（开盖后由谁恢复、背光状态怎样读回）以 kyto 的合盖信号定义为准，由纳入合盖事件的那次实例化核对；“面板电源与休眠策略”改为“面板电源与熄屏策略”（kosmo 会话的意见，与负责人 2026-11-12 对 kosmo 一侧合盖部分的回答同词，送 krepi 会话确认）；前提中挂起到内存一条加开盖的唤醒源：CPU idle 加关屏时由合盖事件唤醒，CM5 软件关机而 PMIC 保持上电时经 kyto 的电源控制唤醒，即重新启动，由 0.3 实例化复核。依据：第一轮的依据末句写“整机上的合盖休眠与唤醒在翻盖的冻结候选上验收”，与 K7 接入之后一部分中的合盖事件可以两读，kosmo 一侧的落点也随之两读，第二轮统一为接入之后一部分；硬件关背光是 kyto 的默认，写在内容列会读成 krepi 的交付或判据；挂起到内存一条原来只列电源键与 RTC，会读成关机或待机时开盖不能唤醒。kosmo 一侧（kosmo 会话第二轮的评审意见与负责人 2026-11-12 的回答，见长期规划记录）：kosmo 目标全集的 S10 加翻盖合盖与开盖的部分，与翻盖的产品部分一起写进 kosmo 编程与证明版（与 krepi 0.4 配对），翻盖整机进入 krepi 0.5 的验收时移到 kosmo 0.8；kosmo 一侧的版本随本项合盖事件的落点，本文不因此改。
  - K6 0.3「整机验收」（:318）：内容中版本登记表一行的字段加整机配置号与产品线、kyto 的板型名与 eMMC 的状态与摘要，“载板版本”改为载板的核心修订与形态板修订（分两列，无论共用核心是否做成独立的小板都写），并写明开发板型的行产品线标“开发板”、不计整机配置的名额，采集盒的修订只记在收据里；“载板改版即复验”注明核心修订或形态板修订。前提中 R05 样机写明是 kyto 0.3 的横握首版整机样机（ADR-0041 决策 2），镜像投递写明以网络启动为主、以太网经整机的服务口、usbboot 作恢复与后备（ADR-0041 决策 23）；前提末尾加整机配置的常设与退役按 ADR-0041 决策 12，由 0.2、0.3 实例化的计划变更改写护栏 7 时写入，以及 kyto 一侧对回归分层的提议（核心项在横握整机与 CM5 IO Board 上跑，两台整机都跑核心冒烟子集，形态项各在本机跑；kyto 目标全集「产品路径 HIL」）由 0.3 实例化取舍、回归清单属 krepi。依据：负责人 2026-11-11 采纳 krepi 会话的建议，本 PR 不改交付计划的护栏 7，只改本条目中版本登记表一行的字段与前提（见下文“待负责人决定事项的变化”第 1–3 项）；核心修订与形态板修订分开编，核心一改两线的整机配置号都升（ADR-0041 决策 8）；回归分层是 ADR-0041 决策 35 接受的推荐默认，第一轮写作跨项目的提议、送 krepi 会话审。第二轮（krepi 会话 2026-11-12 的评审意见与负责人同日的回答）：开发板型一句写明 Pi 5、CM5 IO Board 与起步载板；前提加 kyto 目标全集「产品路径 HIL」的横握部分（矩阵注入与产品屏的相机采集，kyto 0.3）；回归分层由“kyto 一侧的提议，由 0.3 实例化取舍”改为对 krepi 同样生效、krepi 只定落实的时点与写法（ADR-0041 决策 35、43），由 0.3 实例化写进回归清单，回归清单与其中的分配属 krepi。依据：负责人定 B 组中写 krepi 一侧内容的条目对 krepi 同样生效（不是推荐项，见下文“待负责人决定事项的变化”第 6 项）；krepi 会话答复的落实时点是 0.3 实例化。
  - K7 新增小节“翻盖接入 HIL 之后的第一次实例化”（:395–:402），接在“0.2 前复核的输入：kosmo 长期规划”之后、覆盖矩阵之前，其中一个条目「翻盖整机的接入与验收」；“从全集到里程碑”第 1 项（:19）末尾加一句：阶段由条件决定的条目列在该小节，每次阶段实例化都核对它的条件；第二轮改为阶段由 kyto 翻盖接入 HIL 的时点决定的条目列在该小节，0.4、0.5 的实例化都核对它的条件（0.3「产品屏与键盘驱动」等也按条件定阶段，却不在该节）。
    - 小节导言：本节的条目不属某一个编号阶段，在 kyto 翻盖的首台整机在登记的实验台上接入 HIL 之后的第一次阶段实例化中实例化；翻盖的首版整机样机在 kyto 0.4（ADR-0041 决策 2），赶在 0.4 实例化之前接入的进 0.4，否则进 0.5；0.4、0.5 的实例化都核对本节，在计划变更中写明进入条件是否满足、纳入了哪些部分，纳入的部分按“从全集到里程碑”第 1 项实例化，其余部分留在本条目；kyto 的门怎样读这些收据写在 ADR-0041 决策 38，本文不另写规则（护栏 4 不变）。第二轮（krepi 会话 2026-11-12 的评审意见）：“否则进 0.5”后加 0.5 实例化时翻盖仍未接入的，接入之后一部分的去向由 0.5 实例化的计划变更写明（同冻结候选一部分），因为翻盖可以顺延，首台在 krepi 0.5 实例化之后才接入时原文可以读成照样进 0.5，也可以读成没有落点；“其余部分留在本条目”后加“状态写部分实例化”（K14）；末尾加“不含”列指向本节条目时写作“目标全集「翻盖整机的接入与验收」”，护栏 2 的写法由首次需要这样指向的实例化（0.2 起）的计划变更补入（第三轮）。
    - 内容分三部分。接入之后：启动与冻结回归子集；翻盖载板的 overlay 与产品屏、键盘驱动在翻盖整机上的接入与 HIL 回归（驱动按族在 0.2「设备权限、输入与显示」或 0.3「产品屏与键盘驱动」交付，已交付的不重做，都未交付的在本条目）；以及 0.3「电源、热与生命周期设备」中的合盖事件一项（合盖信号的读入、合上与打开的事件交给 kosmo、休眠与唤醒的机制，HIL 经 kyto 的合盖注入），这一子集的 HIL 收据就是 krepi 对翻盖的联测。冻结候选：翻盖的整机流程与续航在翻盖的冻结候选（kyto 1.0）上取得，内容同 0.3「整机验收」（整机热、电源与能耗，续航，整机流程 1；合盖休眠与唤醒的功能在接入之后一部分验收，冻结候选上要测合盖待机的能耗与续航时，作续航的一项，由 0.5 实例化取舍）；0.5 实例化时冻结候选已在登记的实验台上的，作为 0.5「1.0 联合验收与整机流程」中不进阶段门的部分，否则由 0.5 实例化的计划变更写明去向。1.0 之后：翻盖的发布修订（kyto 1.1）改了设计、换了整机配置号时，按护栏 7 在新的配置上复验冻结回归子集（kyto 一侧怎样引用见 ADR-0041 决策 38）；krepi 没有 0.5 之后的阶段，这一部分登记在本条目，落点由 kyto 1.1 的翻盖发布修订需要复验之前的第一次 krepi 计划变更写明（krepi 0.5 期间为 0.5 的计划变更，0.5 阶段门之后为其后的第一次计划变更）。三部分按第二轮的意见改写：接入之后一部分原列“该族的板级设备树、产品屏与键盘驱动”，与 ADR-0039 随附变更的 K11（每族的产品屏与键盘驱动进 0.2 或 0.3）及 0.2「CM5 板级支持」中两族的 overlay 成了两个落点，改为只承接它们在翻盖整机上的接入与 HIL 回归；合盖事件写明所含的三项与注入方式；冻结候选一部分原写“加合盖休眠与唤醒”，与接入之后一部分可以两读，改为功能在接入之后验收、冻结候选上的合盖待机能耗作续航的一项；“1.0 之后”原写“1.0 之后的第一次计划变更”，可以读作 kyto 1.0，也可以读作 krepi 的 1.0 门（0.5），改为写明是哪一次 krepi 计划变更，kyto 一侧怎样引用只指向 ADR-0041 决策 38。
    - 覆盖需求：IF-04、IF-05（翻盖的产品屏与键盘）、IF-07（合盖事件）、IF-20（翻盖整机的 HIL 证据通道）、DR16（翻盖整机的登记行）、CAP-18、整机流程 1（翻盖的冻结候选）。承接的旧任务：新增（自 0.5「1.0 联合验收与整机流程」拆出）。前提与待决定：kyto 翻盖的首版整机样机（kyto 0.4：kyto 目标全集「CM5 载板首版」「外壳首版」「装配与散热」的翻盖部分）；kyto 目标全集「HIL 的 CM5 板型」中翻盖载板的板型描述与实验台接法（kyto 0.4）；合盖信号的定义（kyto 翻盖 0.3）；ktema 中该实验台的实例配置与版本登记表中翻盖整机的登记行；0.2「CM5 板级支持」与 0.3「整机验收」；冻结候选的部分以翻盖的冻结候选为前提（kyto 1.0：kyto 目标全集「CM5 载板修订与定版」「外壳定版」的翻盖部分）；纳入 1.0 联合验收时用版本登记表中最近的翻盖配置，配置号与成熟度写进 0.5 实例化的计划变更（ADR-0041 决策 38 的后备规则）；整机配置的常设与退役按 ADR-0041 决策 12。状态：未实例化。第二轮：覆盖需求加 IF-01（翻盖的板级设备树），覆盖矩阵 IF-01 行同一提交加本条目（K10）；前提加 kyto 目标全集「产品路径 HIL」的翻盖部分（矩阵注入、产品屏的相机采集与合盖注入，kyto 0.4），理由见 K13 的第二轮。
    - 依据：负责人 2026-11-11 采纳 krepi 会话的两条建议（见下文“待负责人决定事项的变化”第 4 项）：一是把翻盖的进入条件从 0.5 的条目拆成独立条目，阶段写接入 HIL 之后的第一次实例化，因为条件写在 0.5 的条目里，0.4 实例化时容易漏看；二是翻盖的整机流程与续航改在冻结候选上取得，并登记 1.0 之后的去向，因为原写法把它们挂在翻盖的发布修订上，krepi 没有承接的阶段，又与 kyto 1.1 的发布修订门（要 krepi 联测中归因到硬件的发现已处置）成环，改到冻结候选之后环解开。翻盖子集的联测承担 kyto 翻盖设计验证门的跨项目项；krepi 会话认为 krepi 一侧不需要另写规则。
  - K8 0.5「采集、外设控制与小组件」（:354）：前提中 IF-15 规格 ADR 加输入：kyto 的采集硬件能力输入包（kyto 目标全集「采集与扩展器件」，kyto 0.4 交，在本阶段实例化之前），1.0 的范围按通道类别对标 CBL 2（三路模拟、两路数字、超声与光电门、pH 等化学探头，受控输出为两路逻辑电平输出，不含针脚兼容，ADR-0041 决策 31）；加真实器件判据以 kyto 目标全集「外置采集盒」的原型为前提，原型在 IF-15 规格 ADR 之后，最早 kyto 0.5，按前提浮动（ADR-0041 决策 29、30）；采集器件选型随采集盒原型。前提中的条目名「采集与扩展器件」不改，kyto 目标全集保留它。覆盖需求第一轮不变（第二轮加 IF-08 的括注，见下）。依据：负责人取外置采集盒、单独交付三步与对标 CBL 2（ADR-0041 决策 29–31）；范围随之扩大的代价写在 ADR-0041 决策 31。第二轮（krepi 会话 2026-11-12 的评审意见与负责人同日对 IF-15 范围的回答）：内容加真实器件按 CBL 2 的全部通道类别验收；覆盖需求的 IF-08 加括注（采集盒所接整机 USB host 口的额度与保护），随 IF-08 收窄，只有这一部分落在本条目（“断连”是 IF-15 的质量标记，不写在 IF-08）；前提中输入包的时点改为“宜在本阶段实例化之前”，加未交付时 IF-15 规格 ADR 的开工条件由 0.5 实例化的计划变更写明；CBL 2 的类别写明对 krepi 一侧同样适用：真实器件判据与 IF-15 规格 ADR 的设备与通道描述都覆盖这些类别；IF-15 规格 ADR 不能把真实器件判据或设备与通道描述收窄到少于这些类别；要少于这些类别，须负责人另以 ADR 改写 ADR-0041 决策 31（护栏 1），不由 IF-15 规格 ADR 或实例化自行收窄；采集盒经 USB 的传输与设备类由 IF-15 规格 ADR 定；加原型在本阶段门之前未交付时，真实器件判据的去向由 0.5 实例化的计划变更写明，模拟源部分照常。接口表 IF-15 的 krepi 侧约定（:102）同一提交加同一范围（需求编号是键；接口清单的 IF-15 同改）。依据：负责人定 1.0 的采集范围（ADR-0041 决策 31）也定了 krepi 一侧（不是推荐项，见下文“待负责人决定事项的变化”第 7 项），按护栏 1 在同一提交改本条目、接口表与覆盖矩阵（K10）；原型在 IF-15 规格 ADR 之后、最早 kyto 0.5，而 0.5 门含 CAP-15、CAP-16 的 System 侧验收，没有原型时真实器件判据会一直记 NOT RUN，所以写明去向；输入包按 ADR-0041 决策 38 (d) 是“宜”，原文写成了断言。
  - K9 0.5「1.0 联合验收与整机流程」（:356，括注的替换为必改）：前提改写为：
    - 以 QUALIFIED 关闭须有负责人 ADR；能否凭冻结候选上的收据以 QUALIFIED 关闭也由该 ADR 定，0.5 实例化的计划变更写明这一问题（后备规则不预先决定）；“整机流程在 kyto 横握的整机样机上”不改。第二轮按 krepi 会话的意见改：第一轮写“留到 0.5 实例化定”，丢了“仍由负责人 ADR 定”，会读成由计划变更自行决定。
    - 翻盖整机的接入与所列子集移到 K7 的新条目，本条目只留指向，并加一句：每次阶段实例化的计划变更写明翻盖的进入条件是否满足、纳入了哪些部分。原文“翻盖的整机流程与续航随翻盖的发布修订（kyto 1.0 之后），不进本阶段门”改为：翻盖的冻结候选（kyto 1.0）在 0.5 实例化时已在登记的实验台上的，它的整机流程与续航作为本条目中不进阶段门的部分，否则由 0.5 实例化的计划变更写明去向（内容见 K7）。
    - 括注“合盖事件不在本条登记，到 krepi 相应阶段实例化或负责人决定合盖信号的注入时，按 kyto 交付的合盖信号定义再加，ADR-0039 决策 20”改为指向 0.3「电源、热与生命周期设备」的合盖事件（ADR-0041 决策 36）。
    - “翻盖冻结候选在 1.0 联合验收中的范围，由 kyto 的 1.0 版本 ADR 与 0.5 实例化定”改为：横握的定版、翻盖与采集盒在联合验收开跑时的取法由 ADR-0041 决策 38（后备规则）与 0.5 实例化定；另写两点：横握在 kyto 1.0 的定版改了设计、换了整机配置号时，按护栏 7 在横握 1.0 的配置上复验，范围由 0.5 实例化定，配置号不变时不复验；没有采集盒原型时整机流程 3 的去向留到 0.5 实例化定。后备规则的正文只在 ADR-0041 决策 38，本条目只写指向，不复述规则，也不用 kyto 一侧的锚点代号。
    - 覆盖需求不变。依据：合盖事件的登记见 K5，翻盖的部分见 K7；krepi 会话接受后备规则三条；“0.5 实例化”指 krepi 自己的实例化，同 0.2「CM5 板级支持」的写法，纳入多少由 krepi 定。
  - K10 覆盖矩阵（:423、:424、:435 为必改，其余送审）：CAP-15、CAP-16、整机流程 3 的“待决定”去掉“（kyto，未排期）”，改为 kyto 目标全集「采集与扩展器件」「外置采集盒」与版本（输入包 kyto 0.4；原型最早 kyto 0.5，按前提浮动；整机流程 3 另注没有原型时按 0.5「1.0 联合验收与整机流程」的前提）；CAP-18（:426）的“kyto 的装配与散热（未排期）”改为 kyto 目标全集「装配与散热」（横握 kyto 0.3，按外壳版本的可持续功率作温控阈值 ADR 的输入；翻盖 kyto 0.4），0.2–0.5 落点加「翻盖整机的接入与验收」（翻盖的冻结候选）；整机流程 1（:433）的 0.2–0.5 落点加同一条目（翻盖的冻结候选）；IF-04、IF-05（:440、:441）的 0.2–0.5 落点加同一条目（翻盖的产品键盘驱动、产品屏驱动）；IF-07（:443）加同一条目（合盖事件）；IF-08（:444）的“扩展器件未排期”改为整机对外接口的电气与预留（kyto 目标全集「调试与扩展接口」，横握 kyto 0.3、翻盖 kyto 0.4，ADR-0041 决策 29）；IF-20（:456）加同一条目（翻盖整机的 HIL 证据通道）；DR16（:478）的 0.2–0.5 落点加翻盖整机的登记行在同一条目；DR17（:479）的 CM5 实验台加 0.2 起一台主机两个实例（Pi 5 与 CM5 IO Board，ADR-0041 决策 35）。第一轮状态列都不改。依据：K7 的新条目按“需求编号是键”在同一提交登记进它覆盖的各行。第二轮（krepi 会话 2026-11-12 的评审意见与负责人同日对 IF-15 范围的回答）：CAP-15（:423）的“待决定”加真实器件判据覆盖 CBL 2 的全部通道类别，IF-15（:451）的落点与“待决定”加同一范围；CAP-18（:426）的落点括注改为（合盖事件；翻盖的冻结候选），“待决定”中的温控阈值 ADR 写明是 0.3「电源、热与生命周期设备」过热阈值与降级动作的负责人 ADR，加宜在该 ADR 之前与 0.3 实例化时未交付的回退；IF-01（:437）的落点加「翻盖整机的接入与验收」（翻盖的板级设备树）；IF-04、IF-05、IF-20（:440、:441、:456）的状态列加整机的产品路径 HIL 为跨项目（kyto，ADR-0041 决策 36）；IF-08（:444）的落点写全：0.2「CM5 板级支持」加 RP1 xHCI 上的对外 USB host 口，0.3 写明 RP1 GPIO 服务，0.5 写明采集盒所接整机 USB host 口的额度与保护，随 IF-08 收窄。
  - K11 跨项目条目“电气扩展”“采集与扩展器件”（:533、:534，必改）：“电气扩展”的内容改为整机对外接口的电气与预留（USB host 口：每台至少一个外部可达、限流、带保护、写明额度，横握至少两个）及 RP1 GPIO 服务仍需的引脚（IF-08），采集与受控 I/O 经 USB 接外置采集盒；“时间与决定”由“kyto，未排期”改为 kyto 目标全集「调试与扩展接口」（接法 kyto 0.2；横握 kyto 0.3、翻盖 kyto 0.4）。“采集与扩展器件”的内容改为经 USB 接整机的外置采集盒（单独交付，三步，修订号单列，不占整机配置名额，不挡整机的门；1.0 的范围对标 CBL 2）与它的前提（采集硬件能力输入包、采集器件选型与盒内电气定义）；“时间与决定”改为 kyto 目标全集「采集与扩展器件」（输入包 kyto 0.4，在 krepi 0.5 实例化之前）与「外置采集盒」（原型在 IF-15 规格 ADR 之后，最早 kyto 0.5，按前提浮动）。两行的条目名不改，krepi 落点第一轮不改。依据：ADR-0041 决策 29–31；kyto 目标全集以 ADR-0041 收窄「调试与扩展接口」，保留「采集与扩展器件」并补登「外置采集盒」，本文按条目名的引用仍有效。第二轮（krepi 会话 2026-11-12 的评审意见与负责人同日对 IF-15 范围的回答）：“电气扩展”的 krepi 落点写全（0.2「CM5 板级支持」的 RP1 xHCI 上的对外 USB host 口、0.3 的 RP1 GPIO 服务、0.5 的采集盒所接整机 USB host 口的额度与保护），随 IF-08 收窄；“接法 kyto 0.2”写作“调试 UART 的接法 kyto 0.2”；第一轮删去的原文“R04/R05 选定的外部器件清单”是 0.3「电源、热与生命周期设备」中按器件选型冻结的 RP1 控制器驱动的输入，删去之后所需的 RP1 控制器由「CM5 载板」一行每族主板的引脚分配表给出。“采集与扩展器件”的“不挡整机的门”写作“不挡 kyto 整机的版本门”（krepi 0.5 门含整机流程 3）；加 krepi 0.5 的真实器件判据覆盖同样的类别；前提一句写作 krepi 0.5 的 IF-15 规格 ADR（输入为 kyto 的采集硬件能力输入包）、采集器件选型与盒内电气定义；“在 krepi 0.5 实例化之前”前加“宜”（同 ADR-0041 决策 38 (d)）。
  - K12 跨项目条目“连接方式硬件”“装配与散热”“R05 样机”（:535–:537）：“连接方式硬件”的内容加 kyto 一侧已定的三项：产品用带无线的 CM5，经 U.FL 外接认证天线，`WL_nDisable`、`BT_nDisable` 引到硬件开关或服务口，HIL 运行时无线固定为关（ADR-0041 决策 24；两脚接地即在硬件上关闭无线，是硬件平台契约 CM5 一节的事实）；产品不装 RJ45，以太网只引到带盖的服务口供实验台的网络启动，产品没有对外的以太网口（ADR-0041 决策 23）；USB 设备模式走 DWC2。另加 kyto 一侧的一项请求，单独标明：两脚拉低时驱动读作硬件关闭而不是故障；这是研究的判断，负责人没有决定。第二轮（krepi 会话 2026-11-12 的评审意见，必改）：这项请求改交 0.4「网络与 TLS」的无线驱动，0.4 实例化时纳入或拒绝，写明它不是 krepi/0.1/F01/T04 连接方式比较的一项；第一轮写“由连接方式 ADR 定”，而本页的连接方式 ADR 一律指 krepi/0.1/F01/T04 的交付（:336），它的 D2 只比较以太网、Wi-Fi/蓝牙、USB 设备模式三个候选，驱动怎样读两脚不在其中，那样写会被该任务的开工记录读成一个没有 TS-06 登记的新决策项（D2 的比较前提另见“核对后不改”）。“HIL 运行时无线固定为关”按负责人 2026-11-12 的回答改写：HIL 的回归运行中无线默认为关；krepi 判据需要开启无线的运行，经测试接口的 `WL_nDisable`、`BT_nDisable` 开启，开关状态写进收据，是否另需授权与范围由 0.4「网络与 TLS」的实例化定，只适用于 CM5 板（ADR-0041 决策 24；见下文“待负责人决定事项的变化”第 5 项）。“时间与决定”加 kyto 目标全集「连接方式硬件」（横握 kyto 0.3 写定无线变体与天线方案、0.4 实装；翻盖 kyto 0.4、0.5）。“装配与散热”的“后续条目未排期”改为 kyto 目标全集「装配与散热」（横握 kyto 0.3 首版、0.4 迭代，翻盖 kyto 0.4、0.5；横握 kyto 0.3 按外壳版本的可持续功率作温控阈值 ADR 的输入）。“R05 样机”的“时间与决定”加横握的首版整机样机在 kyto 0.3（ADR-0041 决策 2）。依据：[ADR-0039 的随附变更](#adr-0039-的随附变更2026-11-11) 把无线的硬件关闭与以太网的露出留给 0.4「网络与 TLS」与连接方式 ADR；现在 kyto 一侧已定，本行只写 kyto 交付什么，连接方式 ADR 的范围不变；驱动怎样读这两脚属 0.4 的无线驱动（第二轮改），本行只作请求。“装配与散热”的第二轮：温控阈值 ADR 写明是 0.3「电源、热与生命周期设备」过热阈值与降级动作的负责人 ADR，宜在该 ADR 之前；0.3 实例化时未交付的，该 ADR 先以 kyto 0.2 的裸板热为输入，并写明按外壳版本复核，交付后由计划变更复核阈值（覆盖矩阵 CAP-18 同改，K10）；原文可以指 0.2 的温控 ADR，也可以指 0.3 的过热阈值 ADR，横握首版整机在 krepi 0.3 实例化之后才交付，0.3 的 ADR 排在队首时拿不到这项输入。
  - K13 跨项目条目“HIL 输入注入与显示采集”“CM5 载板”“HIL 的 CM5 板型”（:539–:541）：“HIL 输入注入与显示采集”的“时间与决定”加第一段在 kyto 0.1（`kyto/0.1/H01`）、第二段在 kyto 0.2 的队首（ADR-0041 决策 34）。“CM5 载板”的内容中“拿不到时，产品载板上的控制台只能是 RP1 UART0”一句改为产品载板以 4.0 mm 堆高加弹簧针顶 TP35、TP36，由 kyto 0.2 的试件先确认，只在试件证明不可行、负责人重答（ADR-0041 决策 22）并选用 RP1 UART0 时，产品载板上的控制台才是 RP1 UART0，那时 IF-08 的分开在载板上做不到，须登记（第二轮按 krepi 会话的意见改：第一轮写“负责人重答之后才回退到 RP1 UART0”，预设了重答的结果，重答也可能选全部模块焊 3 针座加 1.5 mm 堆高）；另加 200 针分配表 v1 在 kyto 0.2、随核心接口说明在 kyto 0.3 门冻结，之后改核心接口须负责人 ADR（ADR-0041 决策 17），CM5 电源控制接口与上电、断电时序在 kyto 0.2，翻盖的合盖输入（定义在 kyto 翻盖 0.3，上板在 0.4）；“时间与决定”加「CM5 核心与起步载板」（kyto 0.2）与两族主板的版本（横握 kyto 0.3、翻盖 kyto 0.4）。“HIL 的 CM5 板型”的内容加起步载板的板型描述（可选）、以网络启动为主的投递与首次网络启动前写一次启动顺序（一次授权清单，Pi 5 与 CM5 各一份）、eMMC 的刷写与只暴露都算写入及不可逆写入不实现、0.2 起一台主机两个实例与整机实例的版本（ADR-0041 决策 23、25、35）；“时间与决定”加起步载板的板型可选、同在 kyto 0.2，与两族载板板型的版本（横握 kyto 0.3、翻盖 kyto 0.4）。第二轮（krepi 会话 2026-11-12 的评审意见）：“HIL 输入注入与显示采集”一行加整机的产品路径 HIL（矩阵注入与产品屏的相机采集，整机经服务口上实验台，横握 kyto 0.2–0.4，翻盖 0.3–0.5，翻盖 0.4 加合盖注入；它是整机上产品屏、键盘与合盖事件的 HIL 证据通道，设备型号登记在版本登记表，证据要求由各落点的实例化写明），krepi 落点加 0.3「整机验收」与「翻盖整机的接入与验收」，“时间与决定”加 kyto 目标全集「产品路径 HIL」（ADR-0041 决策 36）。依据：只用 USB HID 注入会绕过矩阵与固件；第一轮只在 0.3「整机验收」的括注里提到它，状态列、跨项目条目与「翻盖整机的接入与验收」的前提都没有，按护栏 1 登记；krepi 会话建议在本行加，也可另起一行，本节取在本行加，跨项目条目的行号不变。
  - K14 “条目的组成”（:12，第二轮）：状态由两种改为三种，加“部分实例化：写明已实例化的部分与里程碑编号，其余部分留在本条目”。依据：「翻盖整机的接入与验收」在 0.4 或 0.5 只纳入接入之后一部分时，原来的两种状态写不出来，照“从全集到里程碑”第 1 项会整条标为已实例化，余下部分就被漏看。
  - K15 0.2「SMP 内核与合并镜像」（:287，第二轮）：前提中温控采样周期与过热阈值动作表的负责人 ADR 后加括注：kyto 0.2「电源原型与测量」的裸板热记录可作该 ADR 的输入，不作 krepi 的证据（护栏 4）；0.2「CM5 板级支持」的温控切片一句加同一括注（K2 的第二轮）。依据：kyto 目标全集的接口表把裸板热登记在这两处，本文原来没有登记这项输入。
  - 核对后不改：
    - 能力表 CAP-15、CAP-16 的“不归 krepi 的部分”（:47、:48）：“传感器与采集硬件（kyto）”“扩展硬件与电气（kyto）”在外置采集盒下仍成立。
    - 接口表 IF-08 的 krepi 侧约定（:95）：同一 PR 中接口清单 IF-08 的扩展部分按收窄后的写法；krepi 侧的约定（调试与 RP1 外设分开、RP1 驱动）不变。IF-15（:102）第一轮核对后不改，第二轮按负责人对 IF-15 范围的回答加真实器件覆盖 CBL 2 的全部通道类别（K8）。
    - 0.3 阶段门（:308）：已写整机收据在 kyto 横握的整机样机上取得；kyto 的版本写在跨项目条目“R05 样机”，阶段门的文字不写 kyto 的版本。
    - 0.4 阶段门（:328）：翻盖的进入条件另立条目（K7），阶段门的文字不改。
    - 0.3「安全生命周期」（:316）：签名更新与恢复介质不依赖 eMMC 的一次性设置（版本下限与批准记录各在自己的分区，ADR-0035 决策 3），文字不改。
    - krepi/0.1/F01/T04 D2（`casxi-build@833f55df:plans/krepi-0.1.md:248`，第二轮）：判据不改；开工记录按已定输入写比较前提：以太网（RP1）在 Pi 5 上照旧，在 CM5 整机上没有对外口，只引到带盖服务口，供实验台网络启动（ADR-0041 决策 23）；Wi-Fi/蓝牙按带无线、外接认证天线、可硬件关闭的 CM5 写（决策 24）；USB 设备模式走 DWC2；对 CAP-15 的影响按经 USB 的外置采集盒写（决策 29）；候选数与判据不变，由开工记录纳入或拒绝。依据：决策 23、24、29 改变了 D2 的比较前提，不写读法时开工记录可以两读（ADR-0039 随附变更给 D3 写过读法，见 K10）。
    - 覆盖矩阵 IF-04、IF-05 的“待决定”（:440、:441）：两族四份选型 ADR 的写法不变。IF-08 的 0.2–0.5 落点（:444）与 IF-20（:456）的状态列第一轮交 krepi 会话复核，第二轮已改：IF-08 保留 0.5，括注写它承担的部分，IF-20 登记产品路径 HIL 为跨项目（K10）。
    - 两节“0.2 前复核”的输入：本节按 ADR-0039 的随附变更所取的登记方式直接写进条目，不另立复核小节。
- [krepi 交付计划](krepi.md)：不改。核对后不改的各处：
  - 0.3 阶段门（:65），理由同目标全集 :308。
  - 护栏 4（:119）：kyto 的自检与实机鉴定收据不作 krepi 的证据，与 ADR-0041 决策 3 的跨项目收据项一致；kyto 自己的测量收据不作证据，见目标全集 0.3「整机验收」的前提（第二轮照护栏 4 原文改写，第一轮多写了“整机 HIL 记录”）。
  - 护栏 7（:122）：负责人 2026-11-11 采纳 krepi 会话的建议，本 PR 不改；它现在只写 Pi 5，按 0.2「CM5 板级支持」的前提要在 0.2 实例化时整体改写，由 0.2（CM5）与 0.3（整机）实例化的计划变更改写，整机配置的常设与退役在那时写入（规则在 ADR-0041 决策 12）。
  - 跨项目关系 kyto 一条（:249）：kyto 各版供给 krepi 的内容与 krepi 一侧的落点逐项在 [kyto 目标全集的接口表](kyto-target-scope.md#与-krepikosmo-的接口)，本文的条目以前提与跨项目条目与它相接；每次阶段实例化纳入哪些 kyto 交付，按条目的前提由该次实例化定，按本条的分工（kyto 管 HIL 怎样运行，krepi 管运行什么、怎样算通过），纳入多少由 krepi 定，不改（第二轮去掉引号：本条原文没有“纳入多少由 krepi 定”这句，那是第一轮答复的转述）。
- [0.1 阶段计划](krepi-0.1.md) 与 [0.1 状态](../progress/projects/krepi-0.1.md)：不改。
- 本页：“说明”的“krepi 编号的变更”一条末尾加本节一句（:13）。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 送 krepi 会话审的其余各项

ADR-0041 中下列 krepi 一侧的内容，本节只在上列各处写 kyto 交付什么；krepi 一侧怎样承接以 krepi 会话的答复为准。答复要改 krepi 的页时随本 PR 改；krepi 会话认为宜留到阶段实例化时，写进本节。

- ADR-0041 决策 43 接受的推荐默认中涉及 krepi 的几项：产品键盘走 USB 时，产品键盘驱动支持报告协议，启动协议只作基本键的后备，物理码表跨两族、基础键同码；同一实验台硬件版本的不同实例：kyto 一侧收据互认，krepi 一侧用 `krepi/0.1/F00/T04` D1 登记行已有的“实验台硬件版本”一项归组，每个实例仍各有登记行；工具改动经离线重判证明判定与观察都不变时，以重判报告代替复验（护栏 7 的读法）；krepi 0.2「设备权限、输入与显示」中受信固件 mailbox 服务的标签白名单不含写 OTP 的标签；软件侧需求（功率上限、换电保存、能量降级）交 0.3「电源、热与生命周期设备」复核，不改判据。已写进上列各处的是 DWC2 口只作服务口（K2）、采集硬件能力输入包（K8）与回归分层（K6）。第二轮按 krepi 会话 2026-11-12 的答复改写了本项中的两句，ADR-0041 决策 43 的表同改：收据互认一句第一轮写作“收据互认，版本登记表按硬件版本登记”，读作按已有的“实验台硬件版本”一项归组，不取消逐实例的登记行；不可逆写入一句第一轮写作“krepi 的 HIL 映像清单中不出现写 OTP 的 mailbox 标签”，krepi 没有 HIL 映像清单，改为标签白名单（见下文“krepi 会话 2026-11-12 的答复”）。
- 供给的时点（kyto 目标全集接口表的 krepi 各行）：CM5 IO Board 的板型描述与引导控制在 kyto 0.2 的队首；横握的首版整机样机在 kyto 0.3 门；200 针分配表与 CM5 电源控制接口的信号和时序宜在 krepi 0.3 实例化之前；krepi 的 CM5 支持各项最早需要的阶段。
- 合盖事件的措辞（K1、K5、K9）与 krepi 一侧的落点（K5、K7）。
- 起步载板是否作 0.2「CM5 板级支持」的真实载板（K2）。
- 控制台、无线与以太网（K2、K12）：UART10 的入口契约按 CM5 复核；`WL_nDisable`、`BT_nDisable` 拉低时的读法（kyto 一侧的请求：驱动读作硬件关闭而不是故障，研究的判断；第二轮改交 0.4「网络与 TLS」的无线驱动，0.4 实例化时纳入或拒绝，不是 krepi/0.1/F01/T04 连接方式比较的一项，K12）；产品没有对外以太网口对 0.4「网络与 TLS」的含义。
- 两实例（K10 的 DR17、K13）：CM5 的回归板与版本登记表的行；ktema 的职责一句在同一 PR 的 [仓库地图](../docs/governance/repositories.md) 中。
- 硬件平台契约 CM5 一节所列的未核对事实，由 kyto 的「HIL 的 CM5 板型」开工记录核对，还是由 krepi 0.2、0.3 的开工记录核对。
- 退役记录在公开登记表中的写法（ADR-0041 决策 12）。
- K6、K7、K9 对负责人所定四项的落实（复核）。

krepi 会话 2026-11-12 的答复（第二轮，评审意见）。负责人同日定 B 组中写 krepi 一侧内容的条目对 krepi 同样生效，krepi 只定落实的时点与写法、不能拒绝（见下文“待负责人决定事项的变化”第 6 项），下列各条按此读，答复原写“纳入或拒绝”“取舍”“是否”的地方注明：

- B 组的各条（ADR-0041 决策 43 的表中涉及 krepi 的各行）：早期测量的参考环境，其记录不作 krepi 的证据，与护栏 4 一致，不改。EEPROM 设定的一次授权清单：登记表照现行写法记 EEPROM 配置的 SHA-256（内容只在 ktema），按现行做法判定 EEPROM 版本，CM5 一份随 0.2 实例化；按产品要求的设定值（如 `PSU_MAX_CURRENT`）怎样判定，核对板上配置还是按登记的配置摘要，由 0.2「CM5 板级支持」实例化写明（答复原写“是否另外核对……由 0.2 实例化定”）。产品键盘走 USB 时驱动支持报告协议、启动协议只作基本键的后备：落在产品键盘驱动的实例化，本 PR 不改本文；另请 kyto 在物理码表（kyto 目标全集的 K16）中把保留停止键放在启动协议可报告的键码上，或写明启动协议后备下没有停止键，由 krepi 在产品键盘驱动的判据中登记这一限制，kosmo 一并知会（输入驱动识别停止键的长按、直通 root supervisor，见接口表 IF-04；启动协议只报告键码页 0x07 的 0–101，“Keyboard Stop”是 0x78，这是 krepi 会话的判断，HID 1.11 附录 B.1 待核对）。同一实验台硬件版本的不同实例：kyto 一侧收据互认；krepi 一侧用 `krepi/0.1/F00/T04` D1 登记行已有的“实验台硬件版本”一项归组，每个实例仍各有登记行（含本实例的实例配置提交与 SHA-256），HIL 收据仍引用出自本实例的行（护栏 4、7），按同一硬件版本互认、缩小复验范围的做法由 0.2、0.3 改写护栏 7 的计划变更写，最迟在同一硬件版本出现第二个实例的那次实例化（答复原写“能否……由……计划变更写，经负责人批准”）。工具改变时以重判代替复验：在 0.2、0.3 实例化改写护栏 7 的计划变更中落实，不另开计划变更；重判报告出自 krepi 的 CI，或作为带摘要记入 ktema 的 HIL 管线步骤时代替复验，否则照常复验；kyto 的重判报告本身不作 krepi 的证据（护栏 4）。不可逆写入中 krepi 的一句：由 0.2「设备权限、输入与显示」实例化落实，受信固件 mailbox 服务的标签白名单不含写 OTP 的标签，含负例（答复原写“纳入（含负例）或拒绝”；krepi 没有“HIL 映像清单”，ADR-0041 的表已改写）。采集硬件能力输入包：已在 0.5「采集、外设控制与小组件」的前提。功率上限、换电保存与能量降级这几项软件侧需求：由 0.3「电源、热与生命周期设备」实例化复核，不改判据。回归分层：由 0.3 实例化落实（答复原写“取舍”，见 K6）。DWC2 口只作服务口：已在 0.2「CM5 板级支持」。
- 供给的时点：各行的 krepi 落点与登记方式核对一致；路线图 R05 的一句改为按 ADR-0039 决策 18 原文写“首版起”（见长期规划记录）。
- 合盖事件：措辞见 K1、K5、K7 的第二轮；落点同意随翻盖进入 krepi 验收的那次阶段实例化，不进 0.3 的门。
- 起步载板：“由 0.2 实例化定”合适，括注的补充见 K2 的第二轮。
- 控制台、无线与以太网：UART10 一句与 0.3「安全生命周期」不改，同意；kyto 的两脚请求改交 0.4 的无线驱动（K12）；0.4 中 Pi 5 的 RP1 以太网 EL0 驱动与“QEMU 与 Pi 5 的联网与恢复联合验收”都不变，CM5 整机的有线网络只在实验台的服务口上，产品对外联网的驱动随连接方式 ADR，在 0.4 实例化时写，本 PR 不改 :336；HIL 中的无线见 K12。
- 两实例：ktema 一行的新文字同意。[仓库地图](../docs/governance/repositories.md) 中只写 Pi 5 的两句（ktema 一行与“设计和证据归属”一节）在 krepi 0.2 之前仍成立，本 PR 不改，登记进 0.2「CM5 板级支持」前提中由 0.2 实例化的计划变更扩到 CM5 的各处（K2 的第二轮）；届时可写：ktema 一行“HIL 收据只说明 krepi 的 CI 制品镜像在所引登记行的板卡上（Pi 5、CM5 IO Board 与登记的整机）的结果，引用 krepi 版本登记表的一行”，“设计和证据归属”一节“krepi 的 HIL 收据（Pi 5、CM5 IO Board 与登记的整机）与 kyto 在实验台上的运行收据归 `casxi-lab/ktema`；HIL 回归清单与版本登记表归 krepi（ADR-0036 决策 6）”。
- 硬件平台契约 CM5 一节所列的未核对事实，按谁依赖这一事实分工：kyto 0.2「HIL 的 CM5 板型」的开工记录核对实验台一侧用到的事实（`device_tree=` 指定的 DTB 是否加载 `bcm2712d0` overlay，即板型描述所读 DTB 与 overlay 的摘要；HIL 电源控制所用短拉 `PWR_Button` 的固件动作；`enable_rp1_uart`、`pciex4_reset` 只在负责人重答选用 RP1 UART0 时核对）；0.2「CM5 板级支持」实例化以 krepi 镜像经 HIL 核对 PSCI SYSTEM_RESET 在 CM5 上的行为与 SoC 降频由谁执行（DR20）；0.3「电源、热与生命周期设备」核对 krepi 下运行中 `PWR_Button` 的行为；结果都写回硬件平台契约的 CM5 一节，krepi 判据依赖的事实由 krepi 的收据取得（护栏 4）。kyto 一侧写在 [kyto 目标全集](kyto-target-scope.md#未覆盖与归属待定) 的“研究记下的缺口”。
- 退役记录在公开登记表中的写法：见下文“待负责人决定事项的变化”第 3 项的第二轮。
- K6、K7、K9 的落实：负责人所定四项都已落实，措辞的修改见各项的第二轮。

### 待负责人决定事项的变化

- 无新增 OD-K。krepi 会话的评审意见中交负责人定的四项，负责人 2026-11-11 都选了推荐项（原话在项目组工件目录），由 ADR-0041 与本节落实，不登记 OD-K：
  1. 护栏 7（交付计划 :122）本 PR 不改，由 0.2、0.3 实例化的计划变更改写；本 PR 只改 0.3「整机验收」中版本登记表一行的字段与前提（K6）：整机配置号与产品线（开发板型标“开发板”，不计名额）、kyto 的板型名、核心修订与形态板修订两列、eMMC 的状态与摘要；采集盒的修订只记在收据里；前提写常设与退役按 ADR-0041 决策 12。
  2. “每条线常设当前与上一个，最多 4 个”读作已登记、可作证据：夜间只跑每条线的当前配置，上一个配置在阶段门与对照时跑，不在台上时记 NOT RUN；不为每条线配两台整机实例。
  3. 退役规则作为 krepi 的规则：换配置时退役的是该线最早的一个；只有在登记实验台上有登记行的配置占名额，纸面上升号不算；登记一条线的第 3 个配置时在同一次变更中退役，任何时候每条线不超过 2 个；退役写成一条追加记录，不改已有行（私有一侧记配置号、最后一次 HIL 收据的 ktema 提交与 SHA-256），退役前的收据仍是已关闭判据的证据，不再用作新判据的证据。ADR-0041 决策 12 写这些规则，krepi 改写护栏 7 时写入。版本登记表在公开的 krepi 中，公开的登记表照现行写法（krepi/0.1/F00/T04 D1：中性说法“私有的实验台实例”，只写提交 SHA 与摘要），记配置号、最后一次 HIL 收据所在的提交 SHA 与收据的 SHA-256，以及未处置发现的公开指向（公开已知失败台账的条目，或“无”），不写 ktema 的名称，不写 casxi-build 的发现编号与任务编号；未处置发现的去向登记在退役所在阶段 krepi 状态页的发现登记（TS-08）。第二轮按 krepi 会话的意见改写：第一轮的“所引收据”指哪一份、“krepi 状态页”是哪一页、“不写编号”是否连公开台账的条目键也不写都可以两读，去向写在哪一页属 krepi 的规则；krepi 会话同意，krepi 在 0.2、0.3 实例化改写护栏 7 时写入其规则（ADR-0041 决策 12）。
  4. 翻盖进入 krepi 的验收：进入条件拆成独立条目，阶段写接入 HIL 之后的第一次实例化（K7）；翻盖的整机流程与续航改在冻结候选上取得，并登记 1.0 之后的去向（K7、K9）。
- krepi 会话第二轮（2026-11-12）的评审意见中交负责人定的三项，负责人同日回答（原话在项目组工件目录），由 ADR-0041（依据 11）与本节落实，不登记 OD-K（序号接上列）：
  5. HIL 中的无线：“回归默认关，需要时开 (Recommended)”。HIL 的回归运行中无线默认为关；krepi 判据需要开启无线的运行，经测试接口的 `WL_nDisable`、`BT_nDisable` 开启，开关状态写进收据；是否另需授权与范围由 0.4「网络与 TLS」的实例化定；只适用于 CM5 板（K12，ADR-0041 决策 24）。
  6. B 组对 krepi 的效力：“对 krepi 同样生效”，不是推荐项（推荐“只及 kyto 一侧，对 krepi 是提议，由 krepi 阶段实例化纳入或拒绝”）。B 组中写 krepi 一侧内容的条目（ADR-0041 决策 43 的表中标“对 krepi 同样生效”的各行：EEPROM 设定的登记与判定、产品键盘驱动支持报告协议的一句、同一实验台硬件版本的收据互认、以重判代替复验、不可逆写入中标签白名单的一句，以及采集硬件能力输入包、软件侧需求的转交、回归分层与 DWC2 口的 krepi 部分）对 krepi 同样生效，krepi 只定落实的时点与写法，不能拒绝。代价：这些条目在 krepi 一侧的护栏 7 读法（同一硬件版本的收据互认、以重判代替复验）、回归清单的分层、登记表的判定与固件 mailbox 的标签白名单由 ADR-0041 先定；交付计划跨项目关系 kyto 一条（:249）中“krepi 管运行什么”在回归分层上随之受约束；krepi 会话的答复只能改时点与写法（K6 与上文“krepi 会话 2026-11-12 的答复”）。
  7. IF-15 的范围：“也定了 krepi 一侧”，不是推荐项（推荐“只定 kyto 1.0 的硬件，krepi 一侧由 IF-15 规格 ADR 定”）。krepi 0.5 的真实器件判据覆盖 CBL 2 的全部通道类别，本 PR 按护栏 1 同时改本文（K8、K10）。代价：IF-15 规格 ADR 不能把真实器件判据或设备与通道描述收窄到少于这些类别；要少于这些类别，须负责人另以 ADR 改写 ADR-0041 决策 31（护栏 1），不由 IF-15 规格 ADR 或实例化自行收窄；krepi 0.5 要验收的器件类别与化学探头随之增加；采集盒原型未交付时，记 NOT RUN 或由 0.5 实例化写明去向的真实器件判据更多。
- krepi 会话同意、不待定的一项：1.0 之后第三条线立项时，立项 ADR 按护栏 1 在同一提交改本文与整机配置的上限，送 krepi 评审，并给出 krepi 0.5 之后的落点。
- 留到 0.5 实例化时再定（krepi 会话的意见）：没有采集盒原型时整机流程 3 的去向；能否凭冻结候选上的收据以 QUALIFIED 关闭由负责人 ADR 定，0.5 实例化的计划变更写明这一问题（第二轮，K9）。

### 发现登记的改动

- 没有新增或删去的条目。目标全集新增的小节在 :395，发现登记所引目标全集的行都在它之前（最大是 KD-58 的 :351），行号不变；交付计划不改。落在改动行上的只有 KD-94 所引的目标全集 :313：本节只在该行补了 eMMC 写入的归类与掉电预警的输入（K4），KD-94 所指的 Pi 5 SDHCI 驱动一句不变，KD-94 不改。第二轮改动的行中，KD-21 所引的 :287 只在前提加了温控 ADR 输入的括注（K15），KD-21 所指的开通跨核共享一句不变，KD-21 不改；第二轮没有增删行，行号不变。
- krepi 会话的评审意见还指出 krepi 自身的两处缺口：krepi/0.1/F00/T04 D5 的“登记表的最后一行”在有两块板之后要改为每个实验台各取最后一行；krepi/0.1/F00/T04 的“不含”列所指的 0.3「质量与性能」中没有“多板与排队调度”。krepi 会话建议由 0.2 实例化的计划变更修，本 PR 不改；按 krepi 会话第二轮答复，本 PR 合入后由 krepi/0.1/F04/T08 的[关闭记录](../progress/history/krepi/2026-11-12-f04-t08-close.md)登记为 [KD-178](../progress/projects/krepi-0.1.md#发现登记)，归属“0.2 实例化的计划变更”；本节不登记。

## krepi/0.1/V00/T05 批 3 之前的计划变更（2026-11-14）

2026-11-14（America/Los_Angeles）：负责人在 krepi/0.1/V00/T05 批 3 开始前以结构化问题决定，先经计划变更写定 comparator 的 `permitted_axioms` 与挑战写不出的名字的关系，再开始批 3（不是推荐项；推荐的是名单取挑战写得出的成员并登记发现）；变更的内容取推荐项，即评审修正后的 R1（OD-K27，过程见 [计划变更记录](../progress/history/krepi/2026-11-14-plan-change.md)）。变更只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR，ADR-0023 页首“后续变更”一条加注记。本节按 TS-06 登记改动的任务行。该任务已开工：判据条数（6 条，TS-02）、开工记录冻结的分母（D2 的附录 A 共 41 项，G-25.1、G-25.2 在内）、交付物、验收依赖、预算与推进队列都不变；没有新增或作废编号，旧编号的去向不变。

### 改动的任务行

- krepi/0.1/V00/T05 D1：comparator 括号中的“`permitted_axioms` 等于该目标的放行集合”改为“`permitted_axioms` 取该目标已证定理在同一运行的公理审计中报告并放行的公理，另加 `propext`、`Classical.choice`、`Quot.sound`，`sorryAx` 与证明模块的私有名字除外，是该目标放行集合的子集；挑战写不出的名字不另放行：证明模块中的原生判定（含 `bv_tac` 的 SAT 阶段）判 REJECTED 或工具失败，被用到而只在挑战导入之外声明的受信公理或 `axioms.json` 公理判工具失败”，并链接本节；括号的其余部分与该行的其余文字不变。起因：Lake 导出、比较并检查同一张名单（`theorem_names` 加 `permitted_axioms`），名单中的每个名字都要在挑战与解答两侧存在。按字面“等于放行集合”，挑战写不出的放行名（证明模块中的原生判定公理，以及只在挑战导入之外声明、没有被用到的登记名）使 comparator 判工具失败；批 3 计划 r2 把原生判定排除在名单之外，又会把 OD-K18 允许的 Aeneas 库原生判定公理判 REJECTED。负责人未选的两项：用到已登记原生判定的定理不跑 comparator；原生判定只许写在陈述侧的可信模块中。这两项留给下文 KD-184 的 S 级行选择。开工记录只在末尾追加“开工后的计划变更（2026-11-14）”一节：其“硬门”一节 comparator 一条、冻结判据 D1 的逐字引文与 D1 的判断里名单取或等于该目标放行集合的写法（:231、:312、:317）按本节读，正文不改。

### 任务行以外的文字

- [krepi 交付计划](krepi.md#证明的校验阶梯)：护栏 13 的原生判定一句加括注：0.1 中证明模块里的原生判定过不了 comparator，第一个需要它的目标先经计划变更另立 S 级行，指向“证明的校验阶梯”；该节“每次门运行”一条在“除非在 `verification/tcb.json` 登记为可信基项”之后加同一规则（含 `bv_tac` 的 SAT 阶段）并链接本节；“合并前的硬门”中 comparator 的 `permitted_axioms` 由“等于上一条所列的该目标放行集合”改为 D1 的写法。
- [内核形式化契约](../docs/architecture/kernel-formal-verification.md) 校验阶梯第 4 项加同一规则；第 5 项的 `permitted_axioms` 改为 D1 的写法。
- [ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) 页首“后续变更”一条追加 G-25 的读法注记，测试列不变，正文不改。
- [0.1 阶段计划](krepi-0.1.md) “陈述检查点与证明护栏”一条（:110）的原生判定一句加同一括注，指向“证明的校验阶梯”。
- 核对后不改：ADR-0023 的 G-22、G-23；OD-K18 对 `bv_tac` 的允许；krepi/0.1/V00/T10 D1 与内核形式化契约校验阶梯第 4 项、可信基表 `native_decide` 类一行中的“其余预期为 0”，以及 krepi/0.1/V00/T04 D3 的“6 条……之外预期为 0”（见 KD-184）。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 待负责人决定事项的变化

- OD-K27 登记时即由负责人决定，记入 0.1 状态页“已决定”子表，内容见 [计划变更记录](../progress/history/krepi/2026-11-14-plan-change.md#待负责人决定的变化)。

### 发现登记的改动

- KD-38 的建议归属加：库中原生判定经审计放行后 comparator 随之列出；`tcb.json` 中库原生判定项的写法仍等第一个使用者。KD-38 留在 0.1 状态页的发现登记。
- KD-184 新登记：`bv_tac` 的 SAT 阶段在证明模块中按每处使用生成私有原生判定公理，comparator 拒绝；第一个使用者（很可能是 krepi/0.1/V01/T01）开工之前先经计划变更另立 S 级行。

## 新增 krepi/0.1/V00/T12：已提交登记的测试（2026-11-14）

2026-11-14（America/Los_Angeles）：krepi/0.1/V00/T05 关闭时登记的 KD-188 指出，krepi 的测试 `formal::guard::tests::the_committed_registries_parse`（`xtask/src/formal/guard.rs:1184`、`:1186–1189`@`9f41b6e`）断言已提交的陈述、库公理与 TCB 登记为空，第一个登记陈述的规格 PR 会因此使 required 的 `cargo xtask check` 失败；改这条测试是门工具的改动，不在 krepi/0.1/V01/T00 的任务行内（TS-01，TS-07 第 5 项）。负责人同日在对话中答“OD-K28 按推荐”，即经计划变更在 krepi/0.1/V00 新建 S 级行，删去这几句断言或改为核对登记与陈述侧一致，并加为 krepi/0.1/V01/T00 的验收依赖；起草时又找到目标登记与豁免记录的 4 句同类断言，负责人同日以结构化问题确认一并纳入（过程见 [计划变更记录](../progress/history/krepi/2026-11-14-v00-t12-plan-change.md)）。变更只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。本节按 TS-06 登记改动。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V00/T12 | 新增（负责人 2026-11-14 决定 OD-K28）；接收 KD-188，并纳入 `registry.rs`、`merge.rs` 中断言已提交目标登记为空或没有正式目标、`waiver.rs` 中断言已提交豁免记录为空的同类测试句（负责人同日确认） | 删去或改写这些测试句，使登记陈述、库公理、TCB 项、目标或写入豁免的 PR 不因它们失败；判据 3 条，预算 S（krepi 1 个 PR，完整门 ≤2 次），依赖 krepi/0.1/V00/T05 |

### 改动的任务行

- krepi/0.1/V01/T00：验收依赖加 krepi/0.1/V00/T12；判据、不含与预算不变。该任务未开工，没有冻结的分母受影响。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：
  - krepi/0.1/V00 一节的任务表中，krepi/0.1/V00/T12 一行排在 krepi/0.1/V00/T05 之后；该节导言、退出条件与里程碑行（成果列加同一项，关闭条件改为 10 个任务）。
  - “依赖”一节：krepi/0.1/V00 第一个节点的任务列表加 krepi/0.1/V00/T12；最长依赖链一句原写 2026-11-08 的值、链从已 COMPLETE 的 krepi/0.1/F02/T04 开头，改为本次变更时算出的 17 级，链从 krepi/0.1/V00/T12 开头。
  - 推进队列在第 27 位插入 krepi/0.1/V00/T12，原第 27 位起各项的位次加一，共 85 项；版本检查点表 `v0.1.0-dev.1` 的任务列加 krepi/0.1/V00/T12，改为 26 项，各检查点的位次列随之顺延（`v0.1.0-dev.1` 为 #1–#16、#21–#24、#26–#30、#34）。
- [0.1 状态](../progress/projects/krepi-0.1.md)：
  - krepi/0.1/V00 的里程碑行与 krepi/0.1/V00/T12 的状态行（PLANNED，在活动位）；原第 27 位起各处的“第 n 位”加一（任务行、“下一步”、OD-K08 一行与发现登记中的位次）；krepi/0.1/V01/T00 的状态行改为依赖未满足、不占活动位；“下一步”加入 krepi/0.1/V00/T12。
  - OD-K28 移入“已决定”子表；KD-188 的建议归属改为 krepi/0.1/V00/T12。
  - 发现登记中引用 0.1 阶段计划行号的 `:386`、`:398`、`:399` 与 KD-57 的 `:544` 顺延一行；KD-24 的 `:425` 与 KD-55 的 `:565` 原已错位，分别改为 krepi/0.1/V03/T01 一行与“启动原语、Pi 5 平台”一行的新行号 `:428`、`:567`。
- [krepi 交付计划](krepi.md)：条文对应中 TS-07 第 5 项的工具与门任务列表加 krepi/0.1/V00/T12（同 krepi/0.1/V00/T11 的前例）。
- [目标全集](krepi-target-scope.md)：“证明工程与门”一行的 0.1 任务加 krepi/0.1/V00/T12。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的队列位次各加一（krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 为第 76、80、81 位）；[kosmo 0.1 阶段计划](kosmo-0.1.md) 外部输入表中 krepi/0.1/F01/T05、krepi/0.1/F06/T00、krepi/0.1/F05/T00 的位次改为第 85、80、73 位，表头注明 krepi 位次的取值日期。ADR、提案、历史记录与 kalyx 0.1 页面中的位次是当时的记录，不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖加 2 条（krepi/0.1/V00/T12 依赖 krepi/0.1/V00/T05；krepi/0.1/V01/T00 依赖 krepi/0.1/V00/T12），由 365 条到 367 条；`scripts/check_krepi_stages.py` 报告的依赖链深由 16 加到 17（护栏 9 的上限 19），跨里程碑移交最多仍为 3；PR 预算上限合计加 1，完整门上限合计加 2（krepi/0.1/V00/T12 的 1 个 PR 与完整门 ≤2 次）。

## krepi/0.1/F01/T04 D4 的停止条件读法（2026-11-15）

2026-11-15（America/Los_Angeles）：负责人在 `krepi/0.1/F01/T04` 的 D4 答复 KD-193，选“需要；先由 kyto 改 DB84”，随后选“现在写 ADR，USB 设备模式条件采纳”。该任务[开工记录](../progress/history/krepi/2026-11-15-f01-t04-start.md)的停止条件写“某个做法不在已定约束之内而负责人要选它时，先经计划变更或新 ADR，本任务停在 D4”。本节按负责人的决定改为下述读法：

- ADR 可以记录这样的做法，写明它以所需的计划变更或新 ADR 为生效前提；
- 目标全集在同一提交写入，并注明前提；
- 前提满足之前，相关交付不排入任何阶段的实例化（执行者对“生效前提”的读法）。

受影响的是 USB 设备模式（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 8），前提是 kyto 经其计划变更或新 ADR 改 [ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 的 DB84，以及 C19、C20 的规则。

按 TS-06 登记：没有新增或作废编号；任务行、判据、分母清单、预算与推进队列都不变；只改开工记录一条停止条件的读法。本节只记录负责人决定，按 TS-03 不计入任何任务预算。

## krepi/0.1/V01/T00 开工时的计划变更（2026-11-16）

2026-11-16（America/Los_Angeles）：负责人在 `krepi/0.1/V01/T00` 开工前以结构化问题作出两项决定（[开工记录](../progress/history/krepi/2026-11-16-v01-t00-start.md#开工时的决定2026-11-1516)第 3、4 项），都取执行者推荐的选项。下文“改动的任务行”中关于规格修正 PR 的三处（D5 一句、D6 两处）与预算列的“规格修正 PR ≤2 轮”是执行者按第 4 项补写的，随本 PR 请负责人一并批准：

- D4 的“每个目标 ≤12 个入口”按 `contract.md` 入口表的行计。按函数计时 fdt 有 60 个、页表逻辑有 28 个，都超过两个目标的 24 个，按任务行要停止。按行计时 fdt 11 行、页表逻辑 11 行（另有适配层一行按 D4 排除），各 1 个目标。按行计只用于 D4 的个数上限与是否拆分；同一项决定写明 `start_from` 列出各行点名的全部函数，成功与拒绝见证按（函数，错误变体）逐个写，目标实测超出门的预算时由 `krepi/0.1/V01/T01` D1 处理。[ADR-0023](../docs/decisions/0023-krepi-proof-gate.md):388 让校准目标取精化行的上限（≤12 个入口、≤30 个变异）以预示本行的成本；按行计后 fdt 目标的 `start_from` 有 60 个函数，约为校准目标的 5 倍，这一预示随之减弱。
- 规模：保留一行，由 M 改为 L。kalyx 的同类任务一个组件就用了 4 个 PR、5 轮审查与 3 份计划变更（[关闭记录](../progress/history/kalyx/2026-11-14-v01-t00-close.md)），本行有两个组件；未选的做法是拆成两行，或按现行预算开工、超出时再停。

按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。

### 改动的任务行

只改 `krepi/0.1/V01/T00`（`casxi-build@3f35dfa9:plans/krepi-0.1.md:399`），行数不变：

- D4：“fdt 与页表逻辑各 1 个目标，各 ≤12 个入口”后加“（按 `contract.md` 入口表的行计）”。
- D5：“第一个 PR 是规格 PR，即检查点”改为“前两个 PR 是规格 PR，fdt 与页表逻辑各 1 个，各为本组件的检查点”；“合并时陈述哈希登记进 `verification/statements.json`。”之后加“规格修正 PR 也是陈述 PR：所改的陈述回到计划态，审查与批准同规格 PR，冻结的清单只减不增。”；“第 2 次 REJECT 后……第 3 次 REJECT 按 TS-07 停止”之前加“每个规格 PR 分别计轮次：”。
- D6：“`sorry`（检查点 PR 的计划态陈述除外）”改为“（检查点 PR 与规格修正 PR 的计划态陈述除外）”；“契约文字可以在规格 PR 中修订”改为“在规格 PR 与规格修正 PR 中修订”。依据：证明合并之后的修正要把陈述退回计划态（krepi `docs/formal-verification.md:3644`），原文只豁免检查点 PR。
- 预算：由“M；≤3 PR（规格 PR 1 个，证明 PR ≤2 个），完整门 ≤2 次，陈述与规格审查 ≤3 轮”改为“L；≤7 PR（规格 PR 2 个，fdt 与页表逻辑各 1 个；规格修正 PR ≤1 个；证明 PR ≤4 个），完整门 ≤2 次，陈述与规格审查每个规格 PR ≤3 轮、规格修正 PR ≤2 轮”，审查时长照旧单列。

判据条数（6 条）、交付物、验收依赖、不含列与推进队列的位次（第 28 位）都不变；没有新增或作废编号；`scripts/check_krepi_stages.py` 报告的依赖链深不变。本行在本 PR 开工，分母按改写后的任务行冻结。

### 核对后不改

- `krepi/0.1/V01/T01`（`casxi-build@3f35dfa9:plans/krepi-0.1.md:400`）：D1 的 `start_from` 等于本行冻结的函数（开工记录表 E 各行点名的函数）；D2 的“每个冻结入口 1 条精化定理”按函数读，每个冻结函数 1 条，不按行放宽。目标实测超出门的预算时按它的 D1 处理（负责人决定第 3 项）。它的文字与预算不变。
- `krepi/0.1/F02/T01`（`casxi-build@3f35dfa9:plans/krepi-0.1.md:264`）：按 `krepi/0.1/V01/T00` 的规格搬运实现，不受规格 PR 个数影响。
- `krepi/0.1/V02/T03`（`casxi-build@3f35dfa9:plans/krepi-0.1.md:415`）：D1 取本行写入历史记录的实测数据，D2 对照的 18 行预算不含本行，不改。
- 其他规格行（`krepi/0.1/V02/T00` 与其余 V 里程碑的 T00）的 D4、D5 与预算不改。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的任务行与“下一步”第 3 项随开工改写；“下一步”第 5 项（`krepi/0.1/V02/T00`）加一句指向本行开工记录的 S06，不给该行加判据；“下一步”的公共说明加一句计划态目标的红作业；发现登记随开工记录改动（KD-91、KD-93 加注，KD-103、KD-112 纳入，KD-119、KD-128 解决，新登记 KD-196–KD-198）。
- 依赖与预算：验收依赖不变；PR 预算上限合计增加 4（本行由 3 增为 7）。

## ADR-0050 满足 ADR-0049 决策 8 的前提（2026-11-16）

2026-11-16（America/Los_Angeles）：kyto 的 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md)（casxi-build #451）合入，修订 ADR-0041 的 DB84：DWC2 只作设备，用户可达的口是 USB-C 充电口，带盖服务口经切换器另有一路。[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 8（USB 设备模式条件采纳）的生效前提由此满足，按其复核条件第 1 条排入 0.4；ADR-0049 与 ADR-0050 的正文都不改。Kyto 0.1 会话随后告知 krepi，并请 krepi 改写目标全集中以这一前提为条件的写法（ADR-0050“执行与证据”一节）。负责人同日决定现在改写。

改写 `plans/krepi-target-scope.md` 的 9 行，行数不变：

- 需求表 :49 CAP-17：有线经 USB 设备模式，前提由 ADR-0050 满足。
- 阶段条目：
  - :288「CM5 板级支持」：DWC2 的一句按修订后的 DB84 写。同一句前半“kyto 载板把主机设备接在该口时……才另立 DWC2 主机驱动的工作”已被修订后的 DB84 排除，本节不改，留给 0.2 实例化处理；
  - :336「网络与 TLS」：USB 设备模式驱动的用户口写明，括注写明决策 8 的前提由 ADR-0050 满足，前提列注明已满足；
  - :353「电脑伴侣与交换」：有线传输的前提，在内容列与前提列都注明已满足。
- 决策前提 :329：USB 设备模式的前提由 ADR-0050 满足。
- 覆盖矩阵 :425 CAP-17、:452 IF-16：待决定列删去“kyto 改 DB84（有线传输）”。
- 跨项目条目：
  - :535 kyto「连接方式硬件」：生效前提由 ADR-0050 满足，写明充电口与服务口；时间与决定列注明 DB84 的改动已满足；
  - :541「HIL 的 CM5 板型」：设备模式自 ADR-0050 合入起生效，实验台接法写成 J11 与两族载板服务口（经测试接口的 DWC2 路由选择线，VBUS 隔离，ADR-0050 决策 2、5）。ADR-0050 不采纳实验台经用户口，所以不写充电口。

ADR-0050 决策 6 给 krepi 的其余输入（ROM 阶段与 mass-storage-gadget 的 VID:PID、连接检测），以及其后果与复核条件中经充电口进入 usbboot 的复核，不约束 krepi，由 0.4「网络与 TLS」、0.5「电脑伴侣与交换」与 0.3「安全生命周期」实例化时取用；本节不把它们写进这些条目。[0.1 状态](../progress/projects/krepi-0.1.md) 的 KD-193 一行补注 kyto 一侧的 MD-20 已解决。

按 TS-06 登记：没有新增或作废编号；任务行、判据、预算与推进队列都不变。本节只记录负责人决定与随之的改写，按 TS-03 不计入任何任务预算。

## krepi 长期规划与版本结构（2026-11-17）

2026-11-14 至 2026-11-16（America/Los_Angeles）：负责人回答了 krepi 长期规划的问题，0.2 起的版本结构、各版的范围与门、目标全集的键与按旧阶段号写的句子的读法写成 [ADR-0052](../docs/decisions/0052-krepi-long-term-plan.md)（过程见 [长期规划记录](../progress/history/krepi/2026-11-16-long-term-plan.md)，原话在项目组工件目录，不入库）。这份 ADR 就是 [ADR-0017](../docs/decisions/0017-krepi-refoundation.md) 复核条件定在实例化 0.2 之前的那次复核，提前作出（决策 2）：0.1 之后取十版，0.2 至 0.9、1.0 与条件版本 1.1（决策 1）；各版的内容写在 [目标全集](krepi-target-scope.md) 与它的各版一页（[0.2](krepi-target-v0.2.md) 至 [1.1](krepi-target-v1.1.md)），代码的名称、所挂条目与版本落点在新设的 [代码目录页](krepi-target-codes.md)。与 0.1 有关的要点：0.1 的任务行、判据、推进队列、检查点与阶段门都不改（决策 54）；0.1 登记的未证义务里，「证明：上下文、用户拷贝与私有 VM」「证明：启动、板级汇编与 unsafe 站点」「证明：cache/TLB 原语与缓存维护范围」「证明：SMP 原语与并发后端」四个条目名下的各条改由 0.3 承接，其余仍不晚于 0.2（决策 27）；0.1 两页里按“目标全集 0.x「条目名」”与“不晚于 0.2”写的各处不改字，照决策 20、25、27 读（见下文“旧写法的读法”）；0.1 阶段门达成时照决策 50 的清单做一次增量复查。本节按 TS-06 登记这次计划变更对 krepi 页面的随附改动。变更与 ADR-0052 在同一个 PR 中提交，只记录负责人决定与按规则推出的改写，按 TS-03 不计入任何任务预算。下文交付计划与共享页的行号是 casxi-build@`d09ad4e` 上的行号，交付计划改后的行号写在括号里；共享页只在行内替换，行号不变。各处的理由写在所注的决策里。

### 改动的任务行

- 无。0.2 起各版不分配里程碑与任务编号，各版开始时按 [目标全集与里程碑实例化](krepi.md#目标全集与里程碑实例化) 建立里程碑。

### 任务行以外的文字

- [目标全集](krepi-target-scope.md)（每个条目的旧新对照见 [条目的去向](krepi-target-scope.md#条目的去向)）：
  - 按十版改写全文。46 个条目名保留为引用单位，其下加代码（412 个，17 个域；决策 20、21）。改名与拆分只有三处（决策 24）：「文档与 GUI 桥接」改名「文档服务与应用平台」；「桌面框架」拆成三份，Linux 一侧并入「Linux 兼容」，SDK 与应用打包并入「平台 ABI/SDK v1 稳定契约」，余下的名为「桌面联合验收」；「学习活动」拆成「本地作答与自检」与「教师端与课堂」。新设三个证明条目（决策 23）：「证明：创建通路、调度调整与关机复位入口」（0.5）、「证明：系统初始化与 root 纯核心」（0.9）、「证明：定版前余项与定版声明」（1.0）。
  - 节次按十版重排：“从全集到里程碑”改名“从全集到版本计划”；新设“版本结构”一节（版本表与分配规则）；“代码目录”“拆分的代码”“代码清单”三节移到代码目录页（新建），原位的“代码目录”只留一段说明与链接；“各版本的目标内容”下 0.2 至 1.1 各版的全文移到各版一页（新建十页），本页每版留三级标题、主题、首要的验收与链接，0.1 一节、“翻盖接入 HIL 之后的第一次实例化”与“1.1 之后：登记”留在本页；“覆盖核对”下加“条目的去向”“复核输入的去向”“kosmo 需求 v1 的去向”，两节“0.2 前复核”的输入逐行写进条目之后删去，旧锚点留在本页（决策 26）；“与 kalyx、kosmo、kyto 的接口”加“六样组件”（决策 44）；新写“决定与边界”一节。指向旧各节的链接都仍可达。
  - 需求目录只改点到的行（决策 26）：按旧阶段号写落点的各行照条目的去向改写；DR09 的三处措辞照核对结果改写（0.1 状态页 KD-95 所指）；IF-21 第 2 项读作内核建立时的初始状态（决策 48 的 B1-27，KD-80 所指）。
  - 0.9「桌面联合验收」一行“承接的旧任务”一栏：`system/M13/T00` 至 `system/M13/T04` 五行仍只登记在这一个条目，括注各行的内容随拆分去了哪里（T00 的设备端口首版在 0.2「R04 交互闭环」，T02 的 Linux 一侧在 0.9「Linux 兼容」，T04 的打包在 0.8「平台 ABI/SDK v1 稳定契约」），不拆成两处去向；本页“任务对照”里这五行写的“目标全集 0.5「桌面框架」”是历史，照条目的去向读。
  - 「CM5 板级支持」（现在归属 0.4）里 DWC2 主机驱动的半句改写，见下文“处理了的遗留”。
- [krepi 交付计划](krepi.md)（基线第 70 至 75 行后移 27 行，第 76 行起后移 28 行；标题都不改，“目标全集与里程碑实例化”一节与“链深上限为 19”一句不动）：
  - :3 页首：“CM5 从 0.2 起，见目标全集 0.2「CM5 板级支持」”改为“自 0.4 起，不要实物的板级底座在 0.2，见目标全集 0.4「CM5 板级支持」”（决策 37）；段末加一句：0.2 起的版本结构由负责人定为十版，各版的范围与门写在目标全集，链接 ADR-0052 与长期规划记录。
  - :34 拆仓触发第 1 条：“0.4「平台 ABI/SDK v1 稳定契约」”改为 0.8（决策 22、38）。
  - :64–:67 阶段表：0.2 至 0.5 四行换成 0.2 至 0.9、1.0 与 1.1 十行（:64–:73），0.1 一行不动；“阶段门”一格只写首要的验收一句，后接“门项见目标全集 0.x 一页”的链接，门项的全文在 ADR-0052 决策 4 与各版一页（决策 49）；“配对与外部前提”一格同决策 1 的版本表，队尾门项所等的与浮动内容不写成整版的前提，写在各版一页的“前提”一项；kyto 会话 2026-11-17 评审之后，0.3、0.7 两格不重复较早的版本已写的前提，0.7 一格写明是 kyto 0.2 的 CM5IO 板型，1.0 一格不把有后备的 kyto 1.0 横握发布修订写成整版的前提；“计划与状态”一格链接各版一页并写“未实例化”（决策 1、5）。
  - :69 表后一段（:75）：前半改为“0.2–1.1 只写进目标全集”，并指向代码目录页、各版一页与 ADR-0052；后半“这些阶段不分配编号……建立里程碑”不变。其后加导言一句、用语一条与规则十一条（:77–:96），各注决策号（决策 3、8 至 15、18、40），规则句与 ADR-0052 一字不差，目标全集写到的各句同样一字不差（每版的规模上限与各用语，目标全集只指向交付计划）；导言写明其中几句是规则推出或负责人整体认可的推荐默认，决策 9 里“每版”从 0.5 起算与只写一块板的门项两句为设计定。主验收板一条（:88）的横握整机一句照对 krepi 同样生效的 DB80 写（kyto 会话 2026-11-17 评审后改写，决策 9、42）。决策 14 一条在规则句之后补“0.1 上限 291”的定义：0.1 全部任务行预算列所写 PR 上限的合计，写入时按同一算法是 296（规则句不动）。
  - :73 “版本检查点”一节首句（:100）：补 0.2 起各版的检查点、1.1 之后的取号、兼容承诺与发布声明的出处（决策 6、7、17、18），并逐条注明出自哪条决策、哪几句是负责人整体认可的推荐默认（决策 48 的 B3-13、B3-14、B3-18、B3-24）。
  - :76 之前加“检查点的授权与复查”一条（:103，决策 6）；“版本号”一条（:104）去掉“0.y.z 期间不承诺兼容”一句，加 1.1 与其后各版的取号、兼容承诺的分层与发布声明（决策 7、17、18；决策 17 修订 ADR-0019 决策 3 的这一句）。
  - :100 “OPEN 的时限”（:128）：“0.1 中即不晚于 0.2；不设延期清单，0.1 的 OPEN 不推迟到 0.2 之后”换成 0.1 登记的各条的承接期限：四个证明条目名下的由 0.3 承接，其余不晚于 0.2，0.2 起各版登记的不晚于下一版；不设延期清单，这次之外再顺延须另经负责人 ADR（决策 27）；并加一句：0.2 的门上证明判据里的“上一版登记的未证义务已关闭”，对这四个条目名下的各条读作已改由 0.3 承接、在 0.3 的门关闭（决策 4）。
  - :112（:140）「证明：启动、板级汇编与 unsafe 站点」0.2 改为 0.3；:176（:204）「证明：规格测试与变异工具」0.2 改为 0.4（决策 22）。
  - :127（:155）护栏 12 与 :218（:246）“复用与结果库”一行：结果库、影子比对与复用读取所在的“0.2「证明门的预算、复用与进展登记」”后加“在 0.4 的余部”。
  - :182（:210）“范围诚实”与 :199（:227）特权内核入口一条：“不晚于下一阶段”后加指向“OPEN 的时限”的半句（0.1 登记的各条见该条）。
  - :204（:232）验证分级的“承接”：「EL0 可信基可执行规格」0.3 改为 0.6，并写它在 0.2、0.3、0.5 的先行部分，其余组件分哪几批由 0.2 实例化的计划变更提问（决策 22；分批照决策 48 的 B1-33）。
  - :249（:277）kyto 一条：CM5 的板级支持同 :3 改写；:250（:278）跨项目阶段：R04 在 0.2（合并镜像上的重跑在 0.3），R05 与 R06 在 0.6，其余各版没有对应的 R 阶段（决策 5）。
- [路线图](roadmap.md)，13 处（决策 5、22、24、25）：:5 表前说 System 侧的一段（R04 在 0.2、合并镜像上的重跑在 0.3，R05 与 R06 在 0.6，加版本结构见 ADR-0052 一句）；:19 R04 一行两处（System 侧收据在 0.2、重跑在 0.3；「文档与 GUI 桥接」换成新名）；:20 R05 一行两处（System 侧在 0.6，复位与关机、看门狗先过 0.5 的门；温控切片在 0.3「SMP 内核与合并镜像」与 0.4「CM5 板级支持」）；:21 R06 一行（整机收据在 0.6，只读卷与签名清单先过 0.5 的门）；能力表 :30 至 :35 七处（复合文档在 0.2、版本化值在 0.4，换新名；Python 与 Lean 首样例在 0.4，完整 CPython 生态与本机工具在 0.8，CAP-13、CAP-21 在 0.8、0.9 各验一部分，CAP-14 在 0.9，安装登记在 0.6；通用机制在 0.2 至 0.4，0.3 起进合并镜像，glibc 等在 0.7，C++、Go 与平台 ABI/SDK v1 在 0.8，Linux 兼容在 0.9；CAP-22 在 0.7–0.9；SMP 在 0.3、并行 Job 在 0.4，多核收益与满载交互在 0.5、0.6 的门；「存储栈」「电源、热与生命周期设备」「安全生命周期」的 krepi 侧在 0.6，CAP-18 在 0.6 的门；CAP-19 在 0.6，CAP-15–17 与 CAP-20 的本地部分在 0.9、课堂部分在 1.1）。
- [接口清单](../docs/architecture/interfaces.md)，14 处（决策 25）：:11 IF-01（CM5 自 krepi 0.4 起，不要实物的板级底座在 0.2，决策 37）；:16 IF-06（持久后端随 0.6「存储栈」，只读系统映像一侧在 0.5）；:17 IF-07 三处（system 一侧登记在 0.6「电源、热与生命周期设备」；「翻盖整机的接入与验收」在接入实验台之后的第一次阶段实例化、上界 0.9，不进 krepi 0.6 的门；kosmo 一侧随 kosmo 编程与证明版，翻盖进入 krepi 0.9 的验收时移到 kosmo 0.8；kosmo、kyto 会话评审无异议，2026-11-17）；:25 IF-15 两处（真实器件判据在 0.9，是浮动内容；采集硬件能力输入包宜在 krepi 0.9 实例化之前（锚 R5），最晚在 0.9 队首的 IF-15 规格 ADR 之前交，这一处的期限照 kyto 会话 2026-11-17 的建议写成两段）；:32 IF-22 两处（Linux 用户态组件的打包与许可审查由 system 承担，决策 45；显示兼容同 0.9「Linux 兼容」配对）；:34 IF-24（krepi 0.6 的门之前加最小恢复客户端）；:36 IF-26 与“尚待决策”一表 :67（0.9「采集、外设控制与小组件」实例化之前）；:73（Linux 兼容在 0.9，两项装载属性连同检查与证明在 0.8，决策 36）；:74（格式的字段与实现由 0.6「存储栈」承担，只读系统映像一侧在 0.5）。不另加“变更原因”一段，原因在所注的决策。
- [跟踪约定](../docs/governance/tracking.md) :30：“0.1 中即不晚于 0.2”改为指向交付计划的“OPEN 的时限”（决策 27）。
- 十个共享的架构页与治理页，只做按条目名换号与照决策 25 的换读（决策 22、25、54）：
  - [内核形式化契约](../docs/architecture/kernel-formal-verification.md)，23 处：:9「Lean 与形式化工作台」0.8；:61、:63、:72 的三处、:88、:120、:122、:153、:155 所写的四个证明条目与「共享结构的主机有界交错检查」0.2 改为 0.3；:147、:154「证明：二进制对应与发布声明」0.3 改为 0.6；:103、:124「证明：SMP 原语与并发后端」在 0.3，后端与选项的比较在它 0.2 的先行部分；:116、:118 并发证明的补齐在 0.3；:156「EL0 可信基可执行规格」0.6（先行部分在 0.2、0.3、0.5）；:157「证明：内存、页表、设备与 DMA」0.6（dma-authority 的证明在它 0.3 的先行部分）；:133 读取复用所在的“0.2「证明门的预算、复用与进展登记」”后加“在 0.4 的余部”；:160 的“不晚于下一阶段”对 0.1 的声明加四个证明条目不晚于 0.3 的例外（决策 27）；:90 与 :160 的执行模型两句写出 [ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md) 决策 4 选定的 (a)（0.1 状态页 KD-18 所指，顺带处置）。
  - [微内核](../docs/architecture/microkernel.md)，5 处：:12 只读映像服务的持久后端 0.5 起；:13 文件系统服务的持久后端 0.6 起；:63 改为 krepi 0.6 的门之前；:104 Linux 兼容（0.9）不为 Linux 调用新增内核入口，两项装载属性连同检查与证明在 0.8（决策 36）；:158 持久后端随 0.6「存储栈」（只读系统映像一侧在 0.5）。
  - [应用平台](../docs/architecture/application-platform.md) :11：最小恢复客户端在 krepi 0.6 的门之前加入。
  - [硬件平台契约](../docs/architecture/hardware-platform.md) :23 与 [总体架构](../docs/architecture/overview.md) :5：CM5 的板级支持自 krepi 0.4 起，不要实物的板级底座在 0.2（决策 37）。
  - [标准库支持](../docs/architecture/standard-library-support.md) :77 与 [仓库地图](../docs/governance/repositories.md) :56 的前一处：Linux 用户态组件的打包与许可审查由 krepi 承担（负责人已定，决策 45）；仓库地图 :56 的后一处：与 kosmo 相关的 krepi 版本改为 0.8、0.9 与 1.0。
  - [CAS 与系统协同设计](../docs/architecture/cas-system-codesign.md)，2 处：:45 等待机制一句照 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 4 写定 futex 式的地址等待（0.1 状态页 KD-62 所指，顺带处置）；:56 写时复制是 0.4 的内核机制，「内存对象 v2」在 0.4 的余部（决策 37）。
  - [证明开发](../docs/governance/proof-development.md)，5 处：:43「证明：规格测试与变异工具」0.4；:102、:104「证明：启动、板级汇编与 unsafe 站点」「证明：SMP 原语与并发后端」0.3；:62、:109 读取复用所在的“0.2「证明门的预算、复用与进展登记」”后加“在 0.4 的余部”。
  - [submodule 规则](../docs/governance/submodules.md) :26：「平台 ABI/SDK v1 稳定契约」0.8。
  - 核对后不改：路线图 :9 的“设备上的 R04 仍是 krepi 0.2 的收据”与 :19 里“产品驱动未进 krepi 0.2 时”一句，字面仍成立；接口清单 :33、:34 里仍在 0.2 的写法；内核形式化契约 :53、:137 与 :72 其余仍在 0.2 的条目；子模块规则 :24 的「R04 交互闭环」；各页里 0.1 与兄弟项目的编号。
- 14 份旧 ADR 的页首“后续变更”各加一条注记，正文不改（决策 54）：接在已有这一条之后追加的 8 份是 ADR-0017、0018、0019、0020、0021、0033、0039、0041；把“暂无”换成本条的 3 份是 ADR-0045、0050、0051；新建这一条的 3 份是 ADR-0034、0035、0049。其中 ADR-0033、0039、0041、0045、0049、0050、0051 的注记连同所给的读法送对方会话评审（决策 41）。
- [0.1 阶段计划](krepi-0.1.md)：页首一段末尾加一句，指向 ADR-0052 与长期规划记录，写明本页的任务行、判据、阶段门与推进队列不因它改变、按条目名与“不晚于 0.2”写的各处照决策 20、25、27 读、0.1 阶段门达成时照决策 50 做增量复查。[0.1 状态](../progress/projects/krepi-0.1.md)：“待负责人决定”加 OD-K29 一行，“发现登记”加 KD-199 至 KD-203 五行（见下文）。两页其余一个字不动。
- 本页：只加本节；已有各节（含“说明”一节）一行不改。
- kosmo 对 krepi 的显示与设备需求 v1（64 项）由 ADR-0052 决策 53 处置：有承接的逐项写落点，输入热插拔一项待 0.2 实例化核对，没有承接的 4 项登记为没有定、0.2 实例化时问；逐项见目标全集的 [kosmo 需求 v1 的去向](krepi-target-scope.md#kosmo-需求-v1-的去向)。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变；`scripts/check_krepi_stages.py` 报告的计数（19 个里程碑、85 个任务行、依赖链深 16、跨里程碑移交最多 3）不变。

### 旧写法的读法

通则见 ADR-0052 决策 20、25：按“目标全集 0.x「条目名」”写的引用按条目名读，0.x 是写成时的归属，现在的归属查目标全集的 [条目的去向](krepi-target-scope.md#条目的去向)；按旧阶段号写的时点（如“0.3 阶段门”“0.2 实例化”）照决策 25 的表读。0.1 两页里最容易读错的几处：

- “不晚于 0.2”：0.1 阶段计划写这句的 52 处，对上面四个证明条目名下的未证义务读作不晚于 0.3，其余照字面（决策 27）。
- 三个例外条目的旧名（0.1 两页共 6 处，阶段计划 5 处、状态页 1 处）：「文档与 GUI 桥接」读作 0.2「文档服务与应用平台」；「桌面框架」按拆分读，Linux 一侧在 0.9「Linux 兼容」，SDK 与应用打包在 0.8「平台 ABI/SDK v1 稳定契约」，余下在 0.9「桌面联合验收」；「学习活动」读作 0.9「本地作答与自检」与 1.1「教师端与课堂」（决策 24）。
- “不含”列的指向同条目对不上的五处，任务行不改，照下面读：
  1. `krepi/0.1/F05/T00`：`casxi-build@d09ad4e:plans/krepi-0.1.md:343`「线程、pthread 与动态 TLS（目标全集 0.2」所指的 0.2「线程化运行时、熵与挂钟」只有 local-exec 与 initial-exec 两种静态 TLS；动态 TLS 读作 0.7「glibc 与动态装载」。
  2. `krepi/0.1/F04/T06`：`casxi-build@d09ad4e:plans/krepi-0.1.md:320`「DMA 授权对象、RP1/PCIe、SD、Pi 5 DMA 与设备发现（目标全集 0.2」里的 SD 读作「存储栈」在 0.5 的先行部分（SD 主机与 eMMC 控制器的驱动），其余几样仍在 0.2「设备权限、输入与显示」。
  3. `krepi/0.1/F04/T09`：`casxi-build@d09ad4e:plans/krepi-0.1.md:323`「栈最坏界与 WCET 证明（目标全集 0.2」照决策 31 拆成三件读：栈最坏界与步数界随「证明门的预算、复用与进展登记」在 0.2 证明；执行时间做真板测量、登记为时间义务，在 0.4 交付；1.0 的声明不含最坏执行时间的证明，写成具名余项（决策 20）。
  4. `krepi/0.1/F04/T10` 的 `casxi-build@d09ad4e:plans/krepi-0.1.md:324`「系统初始化的证明（目标全集 0.3」与 `krepi/0.1/V00/T04` 的 `casxi-build@d09ad4e:plans/krepi-0.1.md:387`「二进制对应与系统初始化的证明（目标全集 0.3」：「证明：二进制对应与发布声明」（现在 0.6）里只有系统初始化作为证明对象的方法比较；初始化定理在 0.9「证明：系统初始化与 root 纯核心」，0.9 证不完的由 1.0「证明：定版前余项与定版声明」承接（决策 23、30）。
  5. `krepi/0.1/F00/T04`：`casxi-build@d09ad4e:plans/krepi-0.1.md:230`「多板与排队调度（目标全集 0.3」所指的「质量与性能」（现在 0.5）里没有这一项，照 0.1 状态页 KD-178 的去向办。
- 本页 2026-11-09 一节登记的 `casxi-build@d09ad4e:plans/krepi-id-migration.md:961`「复核时改写；条目改名时，未关闭的」那一句（未关闭的 `krepi/0.1/F01/T04` 的“不含”列一并改写，护栏 2），照负责人的决定改读为“留去向表、不改写”（决策 24）；那一句是历史，不改字，所说的任务已于 2026-11-15 关闭。

### 处理了的遗留

- 「CM5 板级支持」一行“kyto 载板把主机设备接在该口时……才另立 DWC2 主机驱动的工作”半句：上一节登记为 `casxi-build@d09ad4e:plans/krepi-id-migration.md:1601`「已被修订后的 DB84 排除，本节不改，留给 0.2 实例化处理」。本次按十版改写这个条目（现在归属 0.4）时直接处理：半句删去，改写为照 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 修订后的 DB84，DWC2 只作设备、不作对外 host 口，krepi 1.0 之前不需要它的主机驱动（决策 42 的表）。上一节那一句是历史，不改。

### 待负责人决定事项的变化

- OD-K29 新登记（[0.1 状态](../progress/projects/krepi-0.1.md#待负责人决定)）：离线参考资料阅读的需求在 krepi 的目标全集里怎样安排；推荐默认是等能力目录讨论的结论，在那之前不排进任何版本（负责人 2026-11-16 已定本轮不排，决策 26、46）。
- 三样组件的命名（keryx、kanabo、keraia）与 CAP-20 产品规格的 ADR 由谁起草，负责人 2026-11-16 已定（决策 44、45），不登记 OD-K。

### 发现登记的改动

- 新登记五条（[0.1 状态](../progress/projects/krepi-0.1.md#发现登记)）：KD-199，本页此前各行按行号引目标全集与交付计划的读法；KD-200，krepi 公开仓库里未证义务登记行的成批改写与 README 的“首个发布”；KD-201，0.2 队首四份没有承接者的决定；KD-202，krepi 要先给 kyto 的两样；KD-203，文档保存从 0.2 到 0.6 的过渡。
- 0.1 状态页里本 PR 回答或碰到的已有发现十一条，状态页的行本 PR 都不动，由执行 0.1 的会话办理（负责人 2026-11-14 定 0.1 两页只加登记行，决策 54）：
  - 回答了的三条：KD-134（调用依赖错误列为声明的全局流，决策 31）；KD-80（IF-21 第 2 项读作内核建立时的初始状态，目标全集需求目录同改，决策 48 的 B1-27）；KD-93（「证明：内存、页表、设备与 DMA」的范围句：分配器与归属表的分工写定，“直接映射拆块”按公开设计取的“不拆块”改写，决策 48 的 B2-26）。状态页的行待移。
  - 碰到而没有承接、所指的句子在本 PR 本来就要改的页里顺带改了的三条：KD-18（内核形式化契约 :90、:160 两句）；KD-62（CAS 与系统协同设计 :45 一句）；KD-95（目标全集需求目录 DR09 的三处措辞）。状态页的行待移。
  - 碰到而没有承接、只列出的五条：KD-60、KD-81（本页 :319、:330 与 :112 三行，已有各节是历史，不改）；KD-75（标准库支持 :72、:73、:79、:99 不改，改法要新写措辞，其中 :72、:79 留给 `krepi/0.1/F01/T07`；本 PR 改的 :77 不是它所指的行）；KD-22（多核契约页不在本 PR；目标全集一半的建议归属是 0.2 实例化时复核）；KD-131（搬运来源与向量来源在 0.2 实例化时写）。决策 48 的 B2-35 改写的条目文字碰到 KD-22、KD-131，不算承接。这五条的行留在 OPEN。
- 研究对 0.1 未开工任务的 21 条意见由本规划的会话于 2026-11-16 直接转交执行 0.1 的会话（负责人授权），不入库，状态页不为它们加行。

按 TS-06 登记：没有新增或作废编号；任务行、判据、预算与推进队列都不变；本节只记录负责人决定与随之的改写，按 TS-03 不计入任何任务预算。

## 新增 krepi/0.1/V00/T13：金丝雀的期限与上限随登记（2026-11-18）

2026-11-18（America/Los_Angeles）：krepi/0.1/V00/T12 开工时登记的 KD-190 指出，krepi 测试 `canary::tests::the_canary_workflow_runs_weekly_reads_only_and_publishes_nothing`（`xtask/src/formal/canary.rs:1812`@`9f41b6e`）写死金丝雀门一步的期限、作业上限 240 与各步上限之和 235，第一个把目标转为正式登记的 PR（krepi/0.1/V01/T01 D1）会因此使 required 的 `cargo xtask check` 失败，而 4 个正式目标会使各步之和接近托管 runner 单个作业的 360 min；改金丝雀 workflow 与这条测试是门工具的改动，不在 krepi/0.1/V01/T01 的任务行内（TS-01，TS-07 第 5 项）。负责人同日以结构化问题选推荐项 OD-K30：另立 S 级行，让金丝雀的期限与上限在运行时由登记算出（或按分片运行），并一并处理 KD-186；KD-186 也选推荐项，金丝雀加入与 `formal.yml` 相同的 comparator 一步并计入判定（过程见 [计划变更记录](../progress/history/krepi/2026-11-18-v00-t13-plan-change.md)）。变更只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。本节按 TS-06 登记改动。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V00/T13 | 新增（负责人 2026-11-18 决定 OD-K30）；接收 KD-190 与 KD-186 | 金丝雀门一步的期限与作业上限在运行时由正式目标的登记预算算出或按分片运行，`canary.rs` 中写死这些数的测试句改为核对规则；金丝雀加入 comparator 一步并计入判定；判据 4 条，预算 S（krepi 1 个 PR，完整门 ≤2 次），依赖 krepi/0.1/V00/T05、krepi/0.1/V00/T07 |

### 改动的任务行

- krepi/0.1/V01/T01：验收依赖加 krepi/0.1/V00/T13；判据、不含与预算不变。该任务未开工，没有冻结的分母受影响。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：
  - krepi/0.1/V00 一节的任务表中，krepi/0.1/V00/T13 一行排在 krepi/0.1/V00/T12 之后；该节导言、退出条件与里程碑行（成果列加同一项，关闭条件改为 11 个任务）。
  - “依赖”一节：krepi/0.1/V00 第一个节点的任务列表加 krepi/0.1/V00/T13；最长依赖链一句原写 2026-11-14 的 17 级、链从已 COMPLETE 的 krepi/0.1/V00/T12 开头，改为本次变更时算出的 16 级，链从 krepi/0.1/V01/T00 开头。
  - 推进队列在第 30 位插入 krepi/0.1/V00/T13，原第 30 位起各项的位次加一，共 86 项；版本检查点表 `v0.1.0-dev.1` 的任务列加 krepi/0.1/V00/T13，改为 27 项，各检查点的位次列随之顺延（`v0.1.0-dev.1` 为 #1–#16、#21–#24、#26–#31、#35）。
- [0.1 状态](../progress/projects/krepi-0.1.md)：
  - krepi/0.1/V00 的里程碑行与 krepi/0.1/V00/T13 的状态行（PLANNED，在活动位）；原第 30 位起各处的“第 n 位”加一（任务行、“下一步”、OD-K08 一行与发现登记中的位次；“已决定”子表与“已处置”子表是当时的记录，不改）；krepi/0.1/V02/T00 的状态行改为不在活动位；“下一步”加入 krepi/0.1/V00/T13。
  - OD-K30 记入“已决定”子表；KD-190 与 KD-186 的建议归属改为 krepi/0.1/V00/T13，仍为 OPEN。
  - 发现登记中 KD-46 引用 0.1 阶段计划 krepi/0.1/V00/T04 任务行的 `:387` 顺延为 `:388`。
- [krepi 交付计划](krepi.md)：条文对应中 TS-07 第 5 项的工具与门任务列表加 krepi/0.1/V00/T13。
- [目标全集](krepi-target-scope.md)：“证明工程与门”一行的 0.1 任务加 krepi/0.1/V00/T13。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的队列位次各加一（krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 为第 77、81、82 位）；[kosmo 0.1 阶段计划](kosmo-0.1.md) 外部输入表中 krepi/0.1/F01/T05、krepi/0.1/F06/T00、krepi/0.1/F05/T00 的位次改为第 86、81、74 位，表头的取值日期改为 2026-11-18。ADR、提案、历史记录与 kalyx 0.1 页面中的位次是当时的记录，不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖加 3 条（krepi/0.1/V00/T13 依赖 krepi/0.1/V00/T05 与 krepi/0.1/V00/T07；krepi/0.1/V01/T01 依赖 krepi/0.1/V00/T13），由 367 条到 370 条；`scripts/check_krepi_stages.py` 报告的依赖链深为 16（krepi/0.1/V00/T13 所在的链短于它；护栏 9 的上限 19），跨里程碑移交最多仍为 3；PR 预算上限合计加 1，完整门上限合计加 2（krepi/0.1/V00/T13 的 1 个 PR 与完整门 ≤2 次）。

## krepi/0.1/V01/T00 页表逻辑证明侧的上限（2026-11-19）

2026-11-19（America/Los_Angeles）：负责人以结构化问题选推荐项，把 krepi/0.1/V01/T00 页表逻辑组件的证明侧上限由 15,000 行放宽到 22,000 行（OD-K31 的两个选项之一），并加一个中途实测点：批 5 证完共用引理与 25 条保持定理之后实测并推算，趋势超过 22,000 行即停，交负责人。fdt 组件的上限仍为 15,000 行。依据与核对见 [计划变更记录](../progress/history/krepi/2026-11-19-v01-t00-cap-plan-change.md)。只记录负责人决定，按 TS-03 不计入任何任务预算。

### 改动的任务行

无。上限写在该任务的 [开工记录](../progress/history/krepi/2026-11-16-v01-t00-start.md)（“执行者写定”第 13 项与“停止条件”）与表 M（[`v01-t00-files.tsv`](../progress/data/krepi-0.1/v01-t00-files.tsv) 的 P14 行）；开工记录末尾追加“开工后的计划变更（2026-11-19）”，P14 的 cap 一格改为 22,000；任务行、判据、冻结清单、陈述哈希、验收依赖、预算与推进队列都不变，没有新增或作废编号。

## 新增 krepi/0.1/V00/T14：koine 旧架构页交来的内核与形式化文档（2026-11-19）

2026-11-19（America/Los_Angeles）：[ADR-0058](../docs/decisions/0058-koine-architecture-split.md) 决策 1–3 以 krepi 的 `docs/architecture.md` 与 `docs/formal-verification.md` 为内核目标架构与形式化组织的一处之家，koine 的 `docs/architecture/microkernel.md` 与 `docs/architecture/kernel-formal-verification.md` 改为索引，两页中 krepi 没有对应的 9 节交 krepi（koine 的 DD-22）；0.1 没有任务行承接这些内容（TS-01）。负责人同日以结构化问题选推荐项：经计划变更在 krepi/0.1/V00 新设 S 级文档行，排在 krepi/0.1/V00/T10、krepi/0.1/V00/T04 之前；koine 定义的门编号不进 krepi；krepi 声明不承接的几节照它的答复（过程见 [计划变更记录](../progress/history/krepi/2026-11-19-v00-t14-plan-change.md)）。变更只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。本节按 TS-06 登记改动。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V00/T14 | 新增（ADR-0058 决策 3，负责人 2026-11-19 的回答）；接收 KD-212（koine 的 DD-22） | koine 两页 @`ea7f9aa9` 的 9 节逐项写进 krepi 具名的节或写明不需要与理由；krepi 的文字不含计划编号、门编号与私有名；编号到 krepi 锚点的对照写入关闭记录，供 koine 的索引改指；判据 4 条，预算 S（krepi 1 个 PR，不跑完整门），没有验收依赖 |

### 改动的任务行

- krepi/0.1/V00/T04：验收依赖列加 krepi/0.1/V00/T14（负责人 2026-11-19 选“加依赖”，推荐项），判据、交付物与预算不变；它没有开工记录，没有冻结的分母受影响。其他任务行不变。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：
  - krepi/0.1/V00 一节的任务表中，krepi/0.1/V00/T14 一行排在 krepi/0.1/V00/T11 之后、krepi/0.1/V00/T10 之前；该节导言、退出条件与里程碑行（成果列加同一项，关闭条件改为 12 个任务）。
  - “依赖”一节注明 krepi/0.1/V00/T14 不在图中；最长依赖链一句不改（仍为 16 级）。
  - 推进队列在第 83 位插入 krepi/0.1/V00/T14，原第 83–86 位各加一，共 87 项；队列导言加排序的一句；版本检查点表 `v0.1.0` 的任务列加 krepi/0.1/V00/T14，改为 18 项，位次为 #25、#32–#34、#74–#87。
- [0.1 状态](../progress/projects/krepi-0.1.md)：
  - krepi/0.1/V00 的里程碑行与 krepi/0.1/V00/T14 的状态行（PLANNED，不在活动位）；krepi/0.1/V00/T10、krepi/0.1/V00/T04、krepi/0.1/F01/T07、krepi/0.1/F01/T05 的“队列第 n 位”各加一；“下一步”与活动位不变。
  - 发现登记：KD-212（DD-22，归 krepi/0.1/V00/T14）、KD-214（DD-24，落点在 0.2、0.4、0.8）、KD-215 与 KD-216（kyto 两份翻盖提案的告知）为 OPEN；KD-213（DD-23，覆盖成立）登记即 RESOLVED；KD-184 的建议归属改为只改 krepi 的计划行与页面；KD-46 引用 krepi/0.1/V00/T04 任务行的 `:388` 顺延为 `:389`。
- [kosmo 0.1 阶段计划](kosmo-0.1.md) 外部输入表中 krepi/0.1/F01/T05 的位次改为第 87 位，表头的取值日期改为 2026-11-19。kalyx 0.2 页面所引的 krepi 位次（第 77、81、82 位）不变；ADR、提案、研究、历史记录与 kalyx 0.1 页面中的位次是当时的记录，不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖加 1 条（krepi/0.1/V00/T04 依赖 krepi/0.1/V00/T14），由 370 条到 371 条；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 16（本行深 1；护栏 9 的上限 19），跨里程碑移交最多仍为 3；PR 预算上限合计加 1，完整门上限合计不变。

## krepi/0.1/F02/T01 开工时的计划变更（2026-11-19）

2026-11-19（America/Los_Angeles）：负责人在 krepi/0.1/F02/T01 开工前以结构化问题（两组，6 题 7 问）对开工记录草稿所留的问题作出决定（[开工记录](../progress/history/krepi/2026-11-19-f02-t01-start.md#开工时的决定2026-11-19)）。其中决定 1（KD-53：两份功能文档）、决定 2（编译失败用例按守卫计）、决定 3a（KD-120 并入 D1）、决定 3b（KD-85 并入 D5）与决定 4（默认镜像也运行启动接线；不是推荐项，推荐的是只在测试镜像中开）改写任务行，都取所列的推荐项，决定 4 除外；决定 5（Charon 的峰值内存另以 `/usr/bin/time -v` 测量）与决定 6（开工记录合并后停，两个带 `spec` 的注册表 PR 各用两名审查者加一名复核者、≤2 轮）不改任务行。下文“改动的任务行”中有三处是执行者按回答补写的，随本 PR 请负责人一并批准：D1 中功能文档的一句（决定 1）、D5 中默认镜像的一句（决定 4），以及 D4 按 KD-92 的改写（不来自任何一问；KD-92 写明由下一次计划变更改写 D4 的措辞）。按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。只改 1 个任务行（`koine@c84c93c8:plans/krepi-0.1.md:264`，行数不变），它由本次开工，分母按改写后的任务行冻结。判据条数（6 条，TS-02）、依赖列与验收依赖、不含列、预算（M，≤4 PR）与推进队列的位次（第 29 位）都不变；没有新增或作废编号，旧编号的去向不变；`scripts/check_krepi_stages.py` 通过，依赖链深不变。

### 改动的任务行

下文 BR:n 指 krepi `docs/domains/boot-platform/boot/requirements.md`@`5448b88` 第 n 行，QB:n 指同一提交的 `docs/features/platform/qemu-virt-boot.md`。

- 交付物（决定 1、4）：原文“……可证明核心的根包 `krepi-kernel` 及其三项清单与命令检查（ADR-0032）”之后加“；krepi 的两份功能文档 `krepi.platform.device-tree` 与 `krepi.kernel.kernel-memory`；QEMU virt 默认镜像运行启动接线、开 MMU 而缓存保持关闭，随之改写 boot 组件 `requirements.md` 的三处（:58–60、:96–101、:653–655）与功能文档 `krepi.platform.qemu-virt-boot` 的两处（:50–52、:380–382，都 @ krepi `5448b88`）”。依据：
  - 决定 1：krepi 约定要求每个机制恰有一份功能文档，随首个提供它的变更写出，源文件带 `Feature:` 行（krepi `docs/conventions/documentation.md:3–5`、:21–24、:101–105）；原任务行没有功能文档（KD-53）。ID 与范围写在开工记录“执行者写定”第 8 项；未选的做法是合并为一份 `krepi.kernel.boot-memory`，或以一条共用判据为 0.1 的每个实现行写功能文档。
  - 决定 4：fdt、objects 与 vm 三份契约把启动时的 `unsafe` 站点写在默认镜像的 `image` 模块（`kernel/boards/qemu-virt/src/main.rs#image::device_tree`、`#image::object_storage`、`#image::frame_metadata`），page-tables 契约把 `kernel_map`、`direct_map` 与 `enable` 写成启动接线的入口；而 BR:58–60（Configurations 的 Test images 一条：其余镜像 MMU 与缓存关闭）、BR:96–101（BOOT-R01 的 Evidence：不显示 MMU 与缓存打开时的行为）、BR:653–655（Scope：MMU 与缓存关闭，不读设备树）、QB:50–52（Summary）与 QB:380–382（Limitations）都写默认镜像不读设备树、不开 MMU。这些是已合入的文字，由已结案的 krepi/0.1/F02/T00 交付，按 TS-01 只能经任务行改；TS-05 不重开它，改动与复核由发起变更的本任务承担。未选的做法（推荐项）是只在测试镜像中运行启动接线，FDC 的 OPEN 行移到测试镜像，boot 组件的文字不改。
- D1（决定 3a、1）：第一个 PR 的清单之中，在“krepi `docs/architecture.md` 与 `docs/conventions/testing.md` 中这三项检查的‘计划中’改为现行说法”一点之前加一点“manifests 步骤对仓库根与 `kernel/` 下被跟踪的 Cargo 配置只允许 `[alias]` 与 `[target.aarch64-unknown-none-softfloat]` 的 `rustflags`，`[profile.*]`、`[build]` 与其他 `[target.*]` 各 1 个负例（KD-120）”；清单之后加一句“交付物中的两份功能文档先以 `status: partial` 写出，最后一个 PR 改为 `implemented`，`theorems` 为 `none`；移植记录的 `features` 与源文件的 `Feature:` 行写它们的 ID”。依据：KD-120 写明由负责人在并入本任务第一个 PR 与另立 S 级行之间选择；提取按 dev profile 构建（KD-64），快照中的 Cargo 配置是门允许的，而 manifests 步骤只拒绝其中的 `--extern` 与 `-L`。检查写在 `xtask/src/manifests.rs`（ADR-0032 决策 17），不改 `xtask/src/formal/run.rs`。功能文档一句同 krepi/0.1/F02/T00 开工时的计划变更（2026-11-08）的写法；`theorems` 为 `none` 与不改 `verification/targets.json` 的 `feature` 字段、Lean 定理的文档字符串是决定 1 的一部分（登记 KD-220）。
- D4（KD-92）：“内核直接映射覆盖 FDT 给出的 RAM”改为“内核直接映射覆盖 FDT 给出的 RAM 中启动内存图的可用范围（page-tables 契约写定的排除区间之外，KD-92）”，D4 其余文字不变。依据：FDT 给出的 RAM 含 `no-map` 固件保留区，按 DTSpec 与 page-tables 契约的 Kernel direct map 一节不映射，映像、设备树与启动包也不进直接映射，原文不能按字面成立（KD-92；[krepi/0.1/F02/T04 开工时的计划变更](#krepi01f02t04-开工时的计划变更2026-11-09) 只改了型号与容量）。改写只按契约写定的范围读，不减少应映射的页。
- D5（决定 3b、4）：“`krepi/0.1/F02/T00` 与本任务的 QEMU 套件加入 `krepi/0.1/F00/T06` 的 QEMU 套件清单文件”之后加“，`.github/scripts/` 加入选全部套件的路径前缀（KD-85，1 个单元测试）；QEMU virt 默认镜像在启动记录之后运行启动接线、开 MMU 而缓存保持关闭（`cold-boot-echo` 的期望不变），交付物所列 boot 组件与功能文档的 5 处随之改写”。依据：KD-85 写由下一个改动套件映射的任务（本任务 D5）需要时经计划变更加入；各线的主命令都经 `.github/scripts/deadline.sh` 运行，只改这个脚本的 PR 只运行冒烟用例。默认镜像一句见交付物的依据。
- D6（决定 2）：“编译期守卫：……以编译期断言固定，每个组件 1 个编译失败负例（用 `krepi/0.1/V00/T09` D4 的机制；守卫清单为空的组件在历史记录中写明）”改为“……每条守卫 1 个编译失败负例，fdt 2 个、page-tables 4 个，各取一个代表类型（用 `krepi/0.1/V00/T09` D4 的机制；没有守卫的一项在历史记录中写明）”。依据：fdt 与 page-tables 两份 `proof.md` 的 Compile-time guards 一节各有 2、4 条守卫（fdt 的第 3 项是空守卫），按每个类型一例约 28 例；krepi `docs/conventions/provable-subset.md:1029–1030` 的审查查没有用例的守卫。未选的做法：每个类型 1 例；照原文每个组件 1 例。两份 `proof.md` 中每个类型一例的写法登记为 KD-218，由 krepi/0.1/V01/T01 的 `proof.md` 定稿改写。
- 核对后不改：
  - 共用判据 XG（[0.1 阶段计划](krepi-0.1.md#共用判据)）的“每个组件 1 个编译失败负例”：它对其他引用它的任务行照旧有效；本行与 F02、F03 的其他任务行一样把对应内容逐条写出，按行内文字（该节导言）。
  - krepi/0.1/V01/T01（`koine@c84c93c8:plans/krepi-0.1.md:402`）：D1 的 `start_from` 与 D2 的向量对照不变；KD-217、KD-218、KD-220 由它的开工记录对照。
  - krepi/0.1/V00/T07（`:381`，已结案）：D6 的“这一测量由 krepi/0.1/F02/T01 D6 的计划态目标运行承担”按字面成立：墙钟取门的 3 次 attempt，峰值内存另测（决定 5）。
  - krepi/0.1/F02/T02（`:265`）：开缓存仍是它的 D2（cache-on）；D1 的“MMU 与缓存关闭”是 Pi 5 入口契约的进入状态，与本行默认镜像开 MMU 无关。
  - krepi/0.1/V00/T10（`:388`）：D2 直接引用本任务的 QEMU 用例，不改。
  - krepi/0.1/F02/T00、krepi/0.1/F00/T06（已结案，TS-05）：任务行不改。

### 任务行以外的文字

- 核对后不改：[0.1 阶段计划](krepi-0.1.md) F02 节导言与“关闭的需求”中 DR07、DR09 的写法；[目标全集](krepi-target-scope.md) 与 [krepi 交付计划](krepi.md) 都没有写本行的功能文档、默认镜像是否开 MMU 与编译失败用例的条数。
- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的任务行、krepi/0.1/F02 的里程碑行与“下一步”第 3 项随开工改写，“下一步”公共说明中红 `formal scoped` 作业的一条随开工记录“执行者写定”第 18 项改写；发现登记随开工记录改动（下节）。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

### 发现登记的改动

- KD-53：本任务的部分由交付物与 D1 的改写处置；其后各实现行的功能文档仍 OPEN，建议归属一栏注明。
- KD-120、KD-85：由 D1、D5 的改写纳入，记 ABSORBED；本任务关闭时改为 RESOLVED。
- KD-92：由 D4 的改写解决，记 RESOLVED。
- 新登记：KD-218（两份 `proof.md` 按每个类型一例，决定 2）、KD-219（收据没有每条命令的内存，决定 5）、KD-220（`feature` 字段、定理文档字符串与 `proof.md` 的 Feature 一行，决定 1）。同一 PR 随开工记录登记的 KD-217，以及其他各条的纳入、部分纳入与拒绝（开工记录“发现登记的对照”），与本节的任务行改动无关。

## krepi/0.1/F02/T01 批 1 的规范增补（2026-11-19）

2026-11-19（America/Los_Angeles）：krepi #63 第 1 轮审查（[krrv5](../progress/history/krepi/2026-11-19-f02-t01-review-krrv5.md)）以固定的工具实测，发现 Aeneas 拒绝两种 krepi `docs/conventions/provable-subset.md` 没有覆盖的写法（KD-229）。负责人以结构化问题按 [ADR-0022](../docs/decisions/0022-krepi-extraction-blockers.md) 决策 3 的 (ii) 选择增补规范（[批 1 记录](../progress/history/krepi/2026-11-20-f02-t01-batch1.md#负责人的决定)回答 6），按 TS-06 登记于此。

- 增补：该页 “Constructs the tools do not support” 第 5 点的两种写法及替代写法；资格用例 `option-slice-join`、`byte-string-return`（rejected）与 `option-slice-arms`、`byte-string-slice`（translated）。它们是 krepi 自写的用例，没有对应的 CAS 项目用例名。
- 承载者：`krepi/0.1/F02/T01` 的 PR 1（krepi #63，合并为 `705310f`），即决策 3 (ii) 所举“在同一 krepi PR 中增补清单项与资格用例”。
- 不改任何任务行、判据条数、依赖、预算与推进队列；只记录负责人决定，按 TS-03 不计入预算，不另写 ADR。负责人在同一窗口内决定，该项不登记到状态页的“待负责人决定”。

## krepi/0.1/F00/T05 开工时的计划变更（2026-11-20）

2026-11-20（America/Los_Angeles）：负责人在 krepi/0.1/F00/T05 开工前以结构化问题（三问）作出决定（[开工记录](../progress/history/krepi/2026-11-20-f00-t05-start.md#开工时的决定负责人-2026-11-20)）。其中决定 3（按 krepi 的现状改写 D1）改写任务行，取推荐项；决定 1（本窗口的范围与额度）与决定 2（D2 中“koine 发现登记编号”在公开仓库中写不透明编号，是对 D2 的读法）不改任务行。按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。只改 1 个任务行（`koine@5a54760e:plans/krepi-0.1.md:231`，行数不变），它由本次开工，分母按改写后的任务行冻结。判据条数（5 条）、依赖列、不含列、预算（S，1 PR）与推进队列的位次（第 26 位）都不变；没有新增或作废编号，旧编号的去向不变；`scripts/check_krepi_stages.py` 通过，依赖链深不变。

### 改动的任务行

下文 T:n 指 krepi `docs/conventions/testing.md`@`705310f` 第 n 行。

- D1：“同一 PR 改写 testing.md:26–27 中‘证明门并入 `cargo xtask check`’的说法：check 的形式化步骤运行 `formal check`、`formal guard` 与 `formal vectors`（`krepi/0.1/V00/T05` D2），……”改为“testing.md 中没有‘证明门并入 `cargo xtask check`’的说法，并写明：check 的形式化一步运行 `formal check` 与 `formal vectors`，`formal guard` 与 `formal impact` 由 CI 的 `formal guard`、`formal fast` 作业运行（`krepi/0.1/V00/T05` D2），……”，并链接本节；required 完整门一句与 D1 前半的证据来源不变。依据：
  - krepi/0.1/V00/T05 交付后，check 的形式化一步运行 `formal check` 与 `formal vectors`，另做 fixture 重放与两个工作区的主机测试（T:233–256），不运行 `formal guard`；`formal guard` 与 `formal impact` 在 CI 的 `formal guard`、`formal fast` 作业中运行（T:1037–1045）。原文要 testing.md 写 guard 属于 check 的形式化一步，与实际不符。
  - 原文所引的 T:26–27 已是别的文字，“证明门并入 check”的说法在该提交上已不存在（T:262–265 写明 check 不跑证明门），所以“改写”改为“没有……的说法”。
- 核对后不改：krepi/0.1/V00/T05（已结案，TS-05）：D2 写“阻塞的快速作业运行 `formal check`、`formal guard`、`formal vectors` 与 `formal impact --base`”，交付时快速作业是 check 与 CI 的 `formal fast`、`formal guard` 作业，按字面成立。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的任务行、krepi/0.1/F00 的里程碑行与“下一步”第 2 项随开工改写。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。负责人在同一窗口内决定，该项不登记到状态页的“待负责人决定”。

## krepi/0.1/F02/T01 批 2 的规范增补（2026-11-21）

2026-11-21（America/Los_Angeles）：krepi #65 的实现以固定的工具实测，遇到三种 krepi `docs/conventions/provable-subset.md` 没有覆盖的写法（KD-239）：前两种 Charon 与 Aeneas 翻译完整，生成定义在 Lean 中类型检查失败；第三种 Aeneas 拒绝。负责人以结构化问题按 [ADR-0022](../docs/decisions/0022-krepi-extraction-blockers.md) 决策 3 的 (ii) 选择增补规范，并为前两种加 Lean 阶段失败的用例（[批 2 记录](../progress/history/krepi/2026-11-21-f02-t01-batch2.md#负责人的决定)回答 9、10），按 TS-06 登记于此。

- 增补：该页 “Constructs the tools do not support” 新加的一点，三种写法各附实测诊断与替代写法：以比较结尾、不作 `if` 条件也不在返回值中的 `||` 链；`match` 各臂给出比较或取反、其余臂给出字面量或比较，再被测试或作实参的 `bool`；在经数组下标到达的位置上绑定枚举变体字段的 `match` 或 `if let`。该节第一点的范围句随之改为 “the constructs of the last two points below”；三种写法的条件按第 1 轮审查（[krrv7](../progress/history/krepi/2026-11-21-f02-t01-review-krrv7.md)）的 B2 改为实测范围。资格用例 `or-chain-let`、`negation-flag`（ill-typed）、`element-enum-match`（rejected）与替代写法的 `or-chain-helper`、`negation-in-condition`、`element-enum-by-value`（translated）；它们是 krepi 自写的用例，没有对应的 CAS 项目用例名。
- 承载者：`krepi/0.1/F02/T01` 的 PR 2（krepi #65，合并为 `3128d4a`），即决策 3 (ii) 所举“在同一 krepi PR 中增补清单项与资格用例”。
- 不改任何任务行、判据条数、依赖、预算与推进队列；只记录负责人决定，按 TS-03 不计入预算，不另写 ADR。负责人在同一窗口内决定，该项不登记到状态页的“待负责人决定”。

## krepi/0.1/F02/T01 批 3 中的计划变更（2026-11-21）

2026-11-21（America/Los_Angeles）：负责人在 krepi/0.1/F02/T01 批 3 的计划（krepi PR 3）与它的两份计划审查之后，在协调会话（`krau1`）中以结构化问题对计划所列的偏离作出决定。其中第一问（计划的 DV1）是：PR 3 的两个 QEMU 用例 `boot-memory` 与 `kernel-memory` 使 boot 组件 `contract.md` 与功能文档 `krepi.platform.qemu-virt-boot` 中开工记录第 13 项所列 5 处之外的已合入文字不再成立，按开工记录的停止条件 7 须经计划变更。负责人选“计划变更：加进这些处并打印计数”，是推荐项：同开工时的决定 4 对 BR 与 QB 的做法，把这些处写进交付物，`boot-memory` 照“执行者写定”第 14 项的原文写出计数记录，由套件按契约与镜像的 ELF 判定。未选的做法：只把 Testing obligations 的一句（与 Terms 的 Test image 一条）写进交付物，`boot-memory` 不写计数、由测试镜像按契约的模型自查（偏离第 14 项的“转录写出……计数”，证据更弱）；或不做计划变更，按停止条件 7 停在 D4、D5 并上报。回答原文在项目组工件目录 `artifacts/krepi/f02-t01/batch3/owner-answers.md` 第 4 项，不入库；同一组回答的其余各问（计划的 DV2–DV15）是 PR 3 的写法，不改任务行。按停止条件 7 与 TS-06 登记于此：本变更经负责人批准合入之前，PR 3 的 head 不请负责人批准、不合并；PR 3 中改这 8 处的是它的最后一个提交（负责人回答第 10 项：先开本变更的 koine PR，再推送 krepi 并开 PR 3）。迁移对照即本节，不另写计划变更记录（读法表 TS-06 krepi 一格的“迁移对照指旧编号对照”，ADR-0060 决策 8 末句，[文档元数据](../docs/governance/metadata.md#开工记录)；先例 [krepi/0.1/F04/T08 批 3](#krepi01f04t08-批-3-中的计划变更2026-11-12)）。本变更是单独的 koine PR，不计入预算（[casxi-build 的 PR 不计预算](#casxi-build-的-pr-不计预算2026-11-08)）。只改 1 个任务行（`koine@52c4a30b:plans/krepi-0.1.md:264`，行数不变），它已开工；YAML 头的分母（D1 41、D2 9、D4 18、D6 23）不变，开工记录“分母清单”中不计入 YAML 头、随记录冻结的“BR 3 处与 QB 2 处”一项读作再加下文 8 处（boot 契约 6 处、QB 2 处）。判据条数（6 条，TS-02）、依赖列与验收依赖、不含列、预算（M，≤4 PR，已用 2 个：#63、#65，PR 3 是第 3 个）与推进队列的位次（第 29 位）都不变；没有新增或作废编号，旧编号的去向不变；`scripts/check_krepi_stages.py` 通过，check-docs 报告的依赖链深仍为 15，跨里程碑移交最多仍为 3。负责人在同一窗口内决定，该项不登记到状态页的“待负责人决定”。

### 改动的任务行

下文 BC:n 指 krepi `docs/domains/boot-platform/boot/contract.md`@`3128d4a`（krepi #65 的合并）第 n 行，QB:n 指同一提交的 `docs/features/platform/qemu-virt-boot.md`；两页自 `5448b88` 以来没有改动，行号与开工记录所引的相同。各处的行号指被改写的句子；改写使同一段内文字不变的相邻行重排（BC:272、BC:545–547），这些行属所在的一处，不算 8 处之外的改动。

- 交付物：原文末句“……与功能文档 `krepi.platform.qemu-virt-boot` 的两处（:50–52、:380–382，都 @ krepi `5448b88`）”，其后加“；QEMU 用例 `boot-memory` 与 `kernel-memory` 的测试镜像以启动接线开 MMU、`boot-memory` 写出计数记录，随之改写 boot 组件 `contract.md` 的 :39–43、:269–271 与其记录表（:274–286）、:542–544、:548–549、:640 与该功能文档的 :112–113、:210–212（都 @ krepi `3128d4a`）”。依据：要改的 8 处都是已合入文字，由已结案的 krepi/0.1/F02/T00 交付，按 TS-01 只能经任务行改；TS-05 不重开它，改动与复核由发起变更的本任务承担：
  - BC:39–43，Terms 的 Test image 一条：“the translation tables of the test image that turns the MMU on are test code too”。PR 3 之后开 MMU 的测试镜像有三个，两个新镜像用的是板的启动接线建的内核表（生产代码），这一句只对 BOOT-R13 的测试镜像成立。
  - BC:269–271，Records 的导言：“The text of a boot record holds no count, time or address”；其后的记录表（BC:274–286）是记录形式的全集（Terms 的 Record 一条，BC:24–25）。`boot-memory` 的转录写出 RAM、保留区、启动存储、受管 bank 与可用范围的计数和内核表、直接映射的表、块、页数（第 14 项），现有的记录形式都承载不了：导言改为计数只出现在该测试镜像的计数记录中，记录表加计数记录 `CASXI_MEMORY`、`CASXI_TABLES` 两行（形式、写出时机与其后的记录），`CASXI_TEST` 一行的 Then 一格随之写出 `boot-memory` 测试镜像的下一条记录。
  - BC:542–544，Testing obligations：“The suite also boots the test images, each once, and holds each transcript against an exact sequence of records”。`boot-memory` 冷启动 3 次，三次转录逐字节相同（D5），它的记录序列含计数记录。
  - BC:548–549，同一条：“The return address of each exception record must be that of a symbol of the image, or lie between two”。`kernel-memory` 的 A2（附录 C）跳转到直接映射中的执行禁止页，指令中止的返回地址是该页的直接映射地址，不在映像的任何节中；它由镜像 ELF 中的一个绝对符号命名，这一句改为写明符号可以是这样的绝对符号。
  - BC:640，References：“for the test image that turns the MMU on, the VMSAv8-64 descriptors …”。PR 3 之后默认镜像与三个测试镜像开 MMU，改为开 MMU 的各镜像。
  - QB:112–113，Semantics 的 Records 一条：“The boot records hold no count, time or address, so every cold boot of an image writes the same bytes”；QB:210–212，Design 一节：“hold no count, time or address, so that transcripts of cold boots compare byte for byte”。改为计数只在 `boot-memory` 的计数记录中，它们在每次冷启动相同，转录仍逐字节可比。
- D5：原文“……QEMU virt 默认镜像在启动记录之后运行启动接线、开 MMU 而缓存保持关闭（`cold-boot-echo` 的期望不变），交付物所列 boot 组件与功能文档的 5 处随之改写；”改为“……（`cold-boot-echo` 的期望不变），交付物所列 boot 组件 `requirements.md` 与功能文档的 5 处随之改写；`boot-memory` 与 `kernel-memory` 的测试镜像以启动接线开 MMU，`boot-memory` 的转录写出解析与映射结果的计数记录，由套件按契约、运行器的 RAM、QEMU 为同一机器导出（`dumpdtb`）的设备树大小与镜像的 ELF 算出的期望判定，不取自先前的运行，交付物所列 boot 组件 `contract.md` 与功能文档的另 8 处随之改写；”，D5 其余文字不变。依据：开工记录 D5 的判断“`boot-memory` 用例的 3 次转录逐字节相同且符合期望记录”与第 14 项的“转录写出解析与映射的结果（……的计数）”要计数出现在转录中，期望值由套件从 page-tables 契约的 Table pool、fdt 契约的启动内存图、运行器的 RAM、QEMU 以 `dumpdtb` 为同一机器导出的设备树 totalsize 与镜像的 ELF 符号算出，不取自先前的运行（krepi `docs/conventions/testing.md` 的 Independent evidence）。判断：D5 中“第 13 项所列 BR、QB 的 5 处已改”一项读作再加这 8 处；开工记录停止条件 7 所列的文档类改动与“执行者写定”第 13 项末点读作再加这 8 处：boot 组件 `contract.md` 只改其中 6 处，入口表与需求的判据仍不改，这 8 处之外的 boot 组件与 QB 文字仍按停止条件 7 处理；PR 3 改写它们，审查复核它们与 boot 契约其余各节一致，结果写入批 3 的批次记录（同时是关闭记录）；改动行数与其他已合入文字一起写入该记录（TS-15）。
- 核对后不改的任务行：
  - krepi/0.1/V00/T10（`koine@52c4a30b:plans/krepi-0.1.md:388`）：D2 直接引用本任务的 QEMU 用例，用例名与判定写在 krepi，任务行不变。
  - krepi/0.1/F02/T02（`:265`）：Pi 5 的启动接线与开缓存，没有写 QEMU 的记录形式。
  - krepi/0.1/V01/T01（`:402`）：D1 的 `start_from` 与 D2 的向量对照不涉及 boot 组件。
  - krepi/0.1/F02/T00、krepi/0.1/F00/T06（已结案，TS-05）：任务行不改。
- 核对后不改的已合入文字（都在 krepi@`3128d4a`）：
  - BC:264–265（检查都通过后写出 `CASXI_BOOT` 与 `CASXI_READY`）与记录表中这两行的“Then”（BC:277–278）：默认镜像在两条记录之间运行启动接线（第 13 项），接线失败即 panic。执行者的读法（随本变更由负责人批准）：记录表的“Then”一栏写通过的路径，同 `CASXI_CPU` 一行的 “The last two checks”（其后的检查失败时接 `CASXI_PANIC`）；接线失败的 panic 是入口表 BC:67 的 “any other panic”，由 `CASXI_PANIC` 一行（“At a panic”）覆盖，接线中取到的异常由 `CASXI_EXCEPTION` 一行覆盖；BC:264–265 仍成立：默认镜像在两条记录之间不写其他记录，`CASXI_READY` 在接线之后写出。BC:348（`CASXI_READY` 之后进入回显）不变。
  - BC:17 与 BC:253–254（入口时 MMU 与缓存关闭，初始化检查第 4 项）：检查在接线之前运行，按字面成立。
  - BC:65（`kernel_main` 的 Rules）：接线的规则在 fdt 与 page-tables 两份契约和两份新功能文档中，本契约的入口表只列启动的规则，按字面成立。
  - BC:116–117：接线不清 `DAIF` 的位，按字面成立。
  - BC:553–559（缓存与 TLB 维护的四个测试镜像）：对这四个镜像成立。
  - BC:510，State fields 中 `SCTLR_EL1` 等一行：分类冷入口的写入；`krepi_arch::mmu::enable` 对 `SCTLR_EL1` 等的写入由 page-tables 契约 State fields 的 `MAIR_EL1` … `SCTLR_EL1` 一行（krepi `docs/domains/memory/page-tables/contract.md:829`）分类。
  - QB:345–350（Verification 中缓存与 TLB 维护的用例）：对 QB 自己的用例成立；新用例写在 `krepi.platform.device-tree` 与 `krepi.kernel.kernel-memory` 两份功能文档中（第 8 项）。
  - krepi `docs/domains/boot-platform/README.md:132–140`：“the entry” 指冷入口与 Rust 入口的初始化检查；PR 3 之前测试镜像的 `kernel_main` 已经开 MMU、设中断，读法相同，按字面成立。
  - BR 中第 13 项所列 3 处之外的文字：PR 3 只在这 3 处内写出两个新测试镜像（BR 不被 Lean 引用，行数可变）。

### 任务行以外的文字

- 开工记录追加 [批 3 中的计划变更（2026-11-21）](../progress/history/krepi/2026-11-19-f02-t01-start.md#批-3-中的计划变更2026-11-21)，只链接本节；YAML 头不改，冻结判定的读法以本节为准。
- 随之改写、不属 8 处：krepi `docs/conventions/testing.md` 中 QEMU 启动套件的说明（如 :892 所引返回地址的一句）不是组件文档或功能文档，不在停止条件 7 之内；按负责人回答第 9 项（DV11）作为直接后果改写，逐处写入关闭记录。
- [0.1 状态](../progress/projects/krepi-0.1.md)：“下一步”第 2 项中批 3 的“boot 组件与功能文档的 5 处”加上这 8 处，链接本节。状态行不加链接：第 4 列已近 [文档元数据](../docs/governance/metadata.md#计划与状态页的表) 规定的 300 字符上限，本节由“下一步”第 2 项链接，状态行随批 3 的关闭记录改写时加上（先例 krepi/0.1/F04/T08 批 3 的计划变更也不改状态行，随该批的关闭记录改写）；发现登记本变更不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 核对后不改：[0.1 阶段计划](krepi-0.1.md) F02 节导言与“关闭的需求”、[目标全集](krepi-target-scope.md) 与 [krepi 交付计划](krepi.md) 都没有写 boot 记录的形式或 QEMU 用例的启动次数。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变。

## krepi/0.1/V01/T01 开工时的计划变更（2026-11-23）

2026-11-23（America/Los_Angeles）：负责人在 krepi/0.1/V01/T01 开工前以结构化问题分三轮作出决定（第一轮 4 题，第二轮 6 题，第三轮 3 题，[开工记录](../progress/history/krepi/2026-11-23-v01-t01-start.md#开工时的决定负责人)）。改写任务行的有两组。一组是决定 2–4，都不是推荐项：决定 2（KD-254：计划态的精化陈述与证明在整次门运行中建不起来）选“并入本任务，预算改为 L”，推荐的是另立 S 级行作本行的验收依赖；决定 3（KD-255：fdt 的登记变异装不进 1,800 s，源码变异超过 `formal mutants` 的 14,400 s）选“并入本任务行”（负责人自填），推荐的是并入新立的行；决定 4（KD-38 一类：库的原生判定公理在 krepi@`852b53a` 上没有登记表可放行）选“并入本任务行”，推荐的是并入新行；决定 5 选推荐项，确认预算的分项与“完整门 ≤3 次”。另一组是决定 8（KD-233：核心 fdt 模块按板命名的入口），也不是推荐项（推荐的是 0.1 照现状）：选“现在改为板中立入口”，经本次计划变更新设规格修订行 krepi/0.1/V01/T02 与实现行 krepi/0.1/F02/T05，排在本行的陈述 PR 之前，作本行的验收前提；本行做完批 1（门改动 PR）后按 TS-07 第 4 项停下，等两行关闭；fdt 目标的根、变异与本行开工记录的分母之后再经一次计划变更重写。决定 1、6、7、9、10（本窗口的额度与停点、证明作者、陈述 PR 承接的文档字符串、临时分支的测量与源码变异的宿主）不改任务行。下文各行的措辞与两个新行的判据是执行者按回答写的，随本 PR 请负责人一并批准。按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 krepi 一格，ADR-0060 决策 8）；只记录负责人决定，按 TS-03 不计入任何任务预算。本节不写 ADR：板中立入口的形状由 krepi/0.1/V01/T02 D1 的负责人 ADR 定下（补充 ADR-0032），这样安排还是另立决策任务，由决定 12 确认（作为 V01/T02 D1 的第一点）。新增 2 个任务行，改写 2 个任务行：krepi/0.1/V01/T01（`koine@fb12d578:plans/krepi-0.1.md:403`，由本次开工，分母按改写后的任务行冻结）与 krepi/0.1/F02/T02（`:265`，只改验收依赖）。krepi/0.1/V01/T01 的判据条数（6 条，TS-02）、验收依赖列与推进队列的位次（第 31 位）不变；没有作废编号，旧编号的去向不变。负责人在同一窗口内决定，各项不登记到状态页的“待负责人决定”。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V01/T02 | 新增（负责人 2026-11-23 决定 8）；接收 KD-233 的规格一半 | fdt 板中立入口的规格修订：入口形状的负责人 ADR（补充 ADR-0032）、fdt 契约入口表与规则节、规格与所改陈述的修订与重证、计划态目标 `fdt` 的 `start_from`、两份 `proof.md` 与 `specification.md` 的随改；判据 5 条，预算 M（krepi ≤3 个 PR，完整门 ≤2 次，陈述与规格审查 ≤3 轮），依赖 krepi/0.1/V01/T00；推进队列第 32 位 |
| krepi/0.1/F02/T05 | 新增（同上）；接收 KD-233 的实现一半 | krepi `kernel/src/fdt` 改为板中立的入口，`kernel/boards/qemu-virt` 的调用者随改，主机测试、向量结果、QEMU 套件与资格用例随改而行为不变；判据 5 条，预算 M（krepi ≤2 个 PR），依赖 krepi/0.1/V01/T02、krepi/0.1/F02/T01；推进队列第 33 位 |

编号取所属前缀下一个未用的值（[编号与变更](../docs/governance/tracking.md#编号与变更)）：krepi/0.1/V01 是 fdt 与页表逻辑组件的 V 里程碑，规格修订属这个组件，T00、T01 之后取 T02（[里程碑编号](krepi.md#里程碑编号)“V 主线按组件编号”一条：需要时另有组合、试点或校准行）；实现属功能侧的 krepi/0.1/F02（fdt 由 krepi/0.1/F02/T04 立契约、krepi/0.1/F02/T01 实现），T00–T04 之后取 T05。两行各在所属里程碑任务表的末尾。不用预留行：krepi/0.1/F03/T11 的 D1 只收 V 任务登记的“设计阻碍证明”发现，krepi/0.1/F03/T10 只收会改变行为的缺陷；KD-233 是负责人 2026-11-20 定的开工前复核，行为不变，两者都不收。契约入口表的修订不另立契约行：规格行可以在规格 PR 与规格修正 PR 中修订契约文字（krepi/0.1/V01/T00 D6 第二点），krepi/0.1/V01/T02 照此。

### 偏离与读法

- **TS-16 与触发检查（决定 2，回答原文写明“记为偏离”）。** KD-254 是“注册表格式或门策略需要迁移（新增功能扩展前）”，落在 [触发检查](../docs/governance/proof-development.md#触发检查) 第 5 行，规则规定的处置是在当前 V00 新建 S 级任务行；[TS-16](../docs/governance/task-scoping.md#范围归属) 还写“没有才新建一条 S 级任务行，不挂在任何既有任务下”。负责人选决定 2，即同意本行不照第 5 行与 TS-16 办。决定 3、4 选并入本行，同一偏离及于它们：KD-255 本属第 9 行（按 `krepi/0.1/V00/T07` D6 的冻结清单加入效率机制，在当前 V00 新建 S 级行；第 9 行的条件是分片实测超出，这里以开工时的估计加入），KD-38 一类同属第 5 行（审计与 `verification/tcb.json` 的登记格式要迁移）。KD-182 的建议归属（按第 9 行新建的 S 级行承接机制的测试与移植）对本行所选的机制随之由本行承接。
- **TS-07 第 5 项。** 三项门改动写进 D1、D2、D3，是本任务判据的一部分，第 5 项对它们不适用；判据之外的门或工具改动照旧按第 5 项停止。“不含”一格的“工具修补（触发检查第 1 行）”加注这三项除外。
- **检查点。** [krepi 交付计划](krepi.md#任务行与执行)“陈述 PR 与证明 PR”一条与“检查点”一条（[AI agent 参与证明](krepi.md#ai-agent-参与证明)）、[0.1 阶段计划](krepi-0.1.md#组织原则)“陈述检查点与证明护栏”一条，以及 [证明驱动开发规范](../docs/governance/proof-development.md#规格审查) 的“检查点”两处（:70、:90）都写精化行的第一个 PR 是陈述 PR。按决定 2（“批 1 为改门的 PR”），本行读作：门改动的 PR 之后、第一个改动陈述侧或证明的 PR 是陈述 PR。门改动的 PR 不改陈述侧、不加证明，检查点要防的“先证后审”不会出现；这几页不改，读法只对本行。
- **验收前提的写法（决定 8）。** 回答写两行“作本任务的验收依赖”。照 [krepi 交付计划](krepi.md#依赖)“依赖”一节（开工前验收依赖必须全部 COMPLETE）、[TS-17](../docs/governance/task-scoping.md#排序与记录)（活动位要求验收依赖全部 COMPLETE，IN PROGRESS 的任务都在活动位上）与 [推进队列](krepi-0.1.md#推进队列) 的导言（每项的验收依赖排在它前面），把两行写进本行的验收依赖列，本行就不能开工，批 1 也做不了，与同一回答的“做完批 1 后停下”和决定 10 相抵。所以本次把它写成 D2 第二点的前提：陈述 PR 在两行都 COMPLETE 之后才开，门改动的 PR 合并时两行未 COMPLETE，本行即在该点停止（TS-07 第 4 项，同 krepi/0.1/F02/T00 D4 与 krepi/0.1/F06/T01 D1 写在判据中的前提）；D1、D2、D3 的计数都在陈述 PR 之后，本行因此不能在两行关闭之前关闭。验收依赖列在回答所说的“之后再经一次计划变更”中加上两行：那时两行已 COMPLETE，队列不必重排（`scripts/check_krepi_stages.py` 对已 COMPLETE 的依赖不核位次）。两行排在本行之后（第 32、33 位），本行留在第 31 位与活动位上。这一读法由决定 11 确认。
- **TS-07 第 2 项（连续 2 批没有勾选判据，也没有推进计数型判据）。** 批 1 只推进不计数的三点（D1 第二点、D2 第一点、D3 第三点），记“本批未勾选（第 1 次）”。D2 的分母在开工时冻结为 190（95 条精化陈述的登记加 95 条定理的证明，见下文“冻结分母与判定”），所以批 1 之后的陈述 PR 推进 D2，不会接着第 2 次。批 1 拆成两个 PR 时，第二个是第 2 次，正与决定 8 的停止重合：同一份停止记录写明第 2 项与第 4 项，解除条件不变。这一条处置开工记录确认一轮的应改 2（K2）。

### 改动的任务行

下文 FV:n 指 krepi `docs/formal-verification.md`@`852b53a` 第 n 行。krepi/0.1/V01/T01（`koine@fb12d578:plans/krepi-0.1.md:403`）的交付物、D1、D2、D3 各加一点（决定 2–4），这几处与预算之外，判据原有的文字只改下列各处（决定 2 与决定 8）：

- 交付物（决定 2–4）：原文末尾加“；门的三项改动（krepi `xtask/src/formal/` 与 `.github/workflows/formal.yml`，`docs/formal-verification.md` 随改）：整次运行为陈述侧与证明模块所导入的计划态目标提取生成定义并做类型检查，变异的效率机制，库的原生判定公理的登记与审查路径”。
- D1（决定 4）：第一点之后加一点“库的原生判定公理（Aeneas 的 Lean 库为部分引理声明的 `_native` 公理，如 `bv_tac` 经化简集合用到的 `bv_mod_size` 引理）有登记与审查路径：门的审计只放行 `verification/tcb.json` 中逐项登记、写明声明它的库模块与所属声明的这类公理；新增项带 `spec`，按 ADR-0023 G-47 审查，计入可信基并列入 `krepi/0.1/V00/T10` 的可信基清单；没有登记项的、登记项的模块与实际声明它的模块不符的，各 1 个负例被审计拒绝；证明模块中的原生判定不在此列”。依据：审计表 Target 一行只经 `native-decision` 项放行声明在该项 `file`（受跟踪的手写文件）所在模块中的原生判定公理，`axioms.json` 拒绝名字中含 `_native` 的公理（FV:1766、:1777–1779、:1787–1789），FV:1897–1900 写库为部分引理声明的这类公理 “no registry admits them yet”；OD-K18 定第一个用到它们的目标在登记 PR 中把 KD-38 的 6 条写进 `tcb.json`，在现有门上写不进去。新的一点只给出路径；6 条是否登记，仍按 OD-K18 由登记 PR 在证明用到时写。证明模块中的原生判定（`bv_decide`、`native_decide`、`decide +native`，含 `bv_tac` 的 SAT 阶段）仍按 OD-K27 与 KD-184 先另立 S 级行，不在此列。
- D2（决定 2）：第一点之前加一点“计划态的陈述与证明由门构建：整次门运行（资格作业的基础轮）为陈述侧或证明模块所导入的计划态目标提取生成定义并做类型检查，这些模块在基础轮中构建、审计与重放；这些目标仍为计划态，不判定、不跑变异，没有被导入的计划态目标照旧不提取；1 个负例：被导入的计划态目标的模块建不起来时基础轮失败；krepi `docs/formal-verification.md` 随改”；原第一点的开头“第一个 PR 是陈述 PR”改为“门改动的 PR 之后，第一个 PR 是陈述 PR”。依据：整次运行只提取选中的与正式的目标（krepi `xtask/src/formal/run.rs:673–674`、`:866`），FV:2899–2902 写明手写模块导入计划态目标的生成定义时整次运行的基础轮构建失败；精化陈述与证明都要导入 `KrepiGen.Fdt…` 与 `KrepiGen.PageTables…`，原文的陈述 PR（计划态的 `sorry`）与随后单独合并的证明 PR 在 required 的分片门上都过不了（KD-254）。改写第一点的开头，是因为批 1 变成了门改动的 PR（回答原文），第一点其余文字不变。
- D3（决定 3）：第二点之后加一点“变异的效率机制：从 `krepi/0.1/V00/T07` 开工记录冻结的机制清单（变异 stage 从目标的构建开始、变异两段流水、W=2）中按其次序选取（W=2 只在内存峰值留有余量时），以开工时的估计代替该清单加入规则中“分片作业实测超出”的条件，在校准目标上实测，使登记的变异装进 D1 第 3 点的登记预算，对冻结入口的源码变异在标准 `ubuntu-24.04-arm` runner 上装进 `cargo xtask formal mutants` 的 14,400 s；加入的每项机制 1 个测试，并移植 CAS 项目对应的停止与记录保存测试；实测写入历史记录”。依据：每个登记变异在新 stage 中重新提取并从头构建（FV 的 Registered mutants 一节第 4–5 步），按门 44972730457 的 SCOPED 读数，fdt 的 29 个登记变异的下界约 2,990 s，超过 1,800 s；源码变异约 200 个点、至少约 20,000 s，超过 14,400 s（KD-255）。机制清单与加入规则见 `krepi/0.1/V00/T07` [开工记录](../progress/history/krepi/2026-11-12-v00-t07-start.md#执行者写定)“W 与效率机制”一条，测试与移植同该条与 KD-182；该条以分片实测超出 L1 或 L2 为加入条件，这里以开工时的估计加入（上节），这一读法写进判据本身（开工记录确认一轮的建议 4，K6）。“在标准 runner 上”出自 krepi 护栏 4（关闭证据只取 CI 的收据）：krepi 的 `formal.yml` 没有内核目标的变异作业，宿主与运行方式按决定 9 写进开工记录。
- D1 第一点、D2 第三点、D3 第一点（决定 8）：“`start_from` 等于 `krepi/0.1/V01/T00` D4 冻结的入口”改为“……冻结、经 `krepi/0.1/V01/T02` 修订的入口”；“不改 `krepi/0.1/V01/T00` 登记的陈述”改为“不改 `krepi/0.1/V01/T00` 登记、经 `krepi/0.1/V01/T02` 修订的陈述”；“`krepi/0.1/V01/T00` D4 的变异表”后加“（经 `krepi/0.1/V01/T02` 修订）”。依据：两行改写 fdt 的入口、规格与见证，本行登记与证明的是改写后的。
- D2 第二点（决定 8）：“门改动的 PR 之后，第一个 PR 是陈述 PR”后加“，在 `krepi/0.1/V01/T02` 与 `krepi/0.1/F02/T05` 都 COMPLETE 之后才开（两行把 fdt 核心的入口、规格与陈述改为板中立；门改动的 PR 合并时两行未 COMPLETE，本任务即在本点停止，TS-07 第 4 项）”。写法的理由见上节“验收前提的写法”。
- 不含（决定 2–4）：“工具修补（触发检查第 1 行）”改为“工具修补（触发检查第 1 行；D1、D2、D3 所列的三项门改动除外）”。
- 不含（决定 8）：末尾加“；fdt 核心入口的板中立改写（规格 `krepi/0.1/V01/T02`，实现 `krepi/0.1/F02/T05`）”。
- 预算（决定 2；分项与次数为执行者补写，由决定 5 确认）：由“M；≤4 PR（陈述 PR 1 个，证明 PR 与登记 PR ≤3 个），完整门 ≤2 次，陈述审查 ≤3 轮”改为“L；≤7 PR（门改动 PR 1–2 个，陈述 PR 1 个，证明 PR ≤2 个，登记 PR 1 个，改写 PR ≤1 个），完整门 ≤3 次，陈述审查 ≤3 轮”，审查时长照旧单列。分项的依据：
  - 门改动 PR 1–2 个：三项改动默认在 1 个 PR 中；D3 新的一点要在校准目标上实测，实测或规模拖后时拆成两个（D1、D2 新的两点一个，D3 新的一点一个），同 `krepi/0.1/V00/T13` 一个 PR 交付一项门改动的规模。
  - 陈述 PR 1 个：原文。
  - 证明 PR ≤2 个：每个组件 1 个。`krepi/0.1/V01/T00` 中 fdt 的规格证明 7,850 行用了 1 个 PR，页表的 14,774 行用了 2 个（krepi #61、#62）；本行估计 fdt 约 16,000 行、page-tables 约 14,000 行（开工记录执行者写定第 15 项），某个组件要分成两个 PR 时按开工记录的停止条件处理。
  - 登记 PR 1 个（关闭批）与改写 PR ≤1 个（D6 原文“单独 1 个”）。
  - 合计 7，L 的上限 8 留 1 个不分配（决定 5 选推荐项；未选的第 2 项把第 8 个分给证明）。
  - 完整门 ≤3 次：门改动 PR 的待合并 head 1 次（拆成两个时 2 次）、登记 PR 的待合并 head 1 次（D1、D3、D5），余 1 次给 main 前进或基础设施失败后的重跑（拆成两个时没有余量）；陈述 PR 与证明 PR 上的门运行是合并证据，不计入（[完整门的计数](krepi.md#任务行与执行)）。门改动 PR 上的运行按保守的读法计入：它在改过的门上判断三项新加的点。
- krepi/0.1/F02/T02（`:265`，未开工；决定 8）：验收依赖加 krepi/0.1/F02/T05，判据、不含与预算不变。理由：它建 Pi 5 板 crate `krepi-pi5`，照决定 8 要接板中立的入口；它还依赖 krepi/0.1/F00/T04，可能在 krepi/0.1/F02/T05 关闭之前可执行，先开工就会接到要删去的按板命名入口上，改写还要把 Pi 5 的 HIL 结果重测一次。KD-233 原写“若在复核之前开工，只接线、用现有入口”，复核既已改为板中立，这一句随之失效。执行者补写，由决定 13 确认。
- 核对后不改的任务行：
  - krepi/0.1/V02/T01（`:417`）与之后各精化行：用上本行的门改动，第一个 PR 仍是陈述 PR（那时门改动已合并），任务行不变。
  - krepi/0.1/V00/T10（`:389`）：D1 冻结 `native_decide` 一类的分类，KD-38 的 6 条仍由第一个用到它们的目标的登记 PR 写进 `tcb.json`；D1 新的一点给出的是写进去的路径，任务行不变。
  - krepi/0.1/V00/T04（`:390`）：D3 的“6 条……之外预期为 0”对证明模块中的原生判定的不成立之处仍在 KD-184，本变更不改；它依赖全部精化行，不依赖两个新行（规格修订与实现不在声明的依赖上，结果经本行进入）。
  - krepi/0.1/V02/T03（`:419`）：D1 取本行写入历史记录的数据；本行的关闭记录把门改动 PR 的行数、工时与门耗时单列，不混进精化的规模（开工记录“冻结判据”D5），任务行不变；两个新行把规模写入各自的历史记录，D1 的四行不含它们。
  - krepi/0.1/V00/T07（`:382`，已结案，TS-05）：D6 与开工记录的冻结清单不变，本行从中选取。
  - krepi/0.1/V00/T11（`:387`）：`premises` 仍由它交付；本行照旧不用 `premises`。
  - krepi/0.1/V01/T00（`:402`）、krepi/0.1/F02/T04（`:262`）与 krepi/0.1/F02/T01（`:264`）：已结案（TS-05），结论与收据不改；契约、规格与代码的修订是两个新行的新工作。

### 冻结分母与判定

YAML 分母冻结为 `{D1: 2, D2: 190, D3: 62, D5: 4}`。D2 的 190 是 95 条精化陈述的登记（陈述 PR 合并时 `statements.json` 中计划态的每条计 1）加 95 条定理的证明（证明 PR 合并时 `state` 为 `proved` 的每条计 1）：陈述 PR 合并后 95/190，fdt 的证明 PR 合并后 159/190，page-tables 的证明 PR 合并后 190/190 并勾 D2；照原任务行写的草稿是 95，只计证明。新加的三点不是计数型判据，不加分母：D1 新的一点以 3 个负例与 1 个正例、文档与登记路径判断，D2 新的一点以 1 个负例、文档与陈述 PR 的门运行（基础轮构建计划态的精化陈述）判断，D3 新的一点以校准目标上的实测与 D1 第 3 点的登记预算判断。决定 8 之后，fdt 的 64 个根、29 个登记变异与由它们算出的分母（D1 的根数、D2 的 fdt 份额与 D3）在 krepi/0.1/V01/T02 关闭后由另一次计划变更重写（扩大要负责人批准，TS-06），同一次计划变更把两行加进本行的验收依赖列。各点的细化与判断方式见开工记录的“冻结判据”。

新增任务行带来的逐处改动（计数、位次、依赖、移交、别线页面中的位次与行号引用）即上文各条与本节：按 TS-06 krepi 一格不另写计划变更记录，也不另做附表。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：
  - 里程碑表：krepi/0.1/F02 一行的成果加“fdt 核心入口的板中立改写”，关闭条件改为 6 个任务；krepi/0.1/V01 一行的成果加“fdt 板中立入口的规格修订”，关闭条件改为 3 个任务。
  - krepi/0.1/F02 一节的导言加一句，退出条件改为 6 个任务，任务表末尾加 krepi/0.1/F02/T05（`:267`）；krepi/0.1/V01 一节的导言加一句，退出条件改为 3 个任务，任务表末尾加 krepi/0.1/V01/T02（`:404`）；两节的“关闭的需求”不变（DR09 仍由 krepi/0.1/F02/T01 与 krepi/0.1/V01/T01 关闭）。
  - “功能与证明的对应”中 FDT 一行的功能任务加 krepi/0.1/F02/T05，规格任务加 krepi/0.1/V01/T02。
  - 推进队列在第 32、33 位插入 krepi/0.1/V01/T02、krepi/0.1/F02/T05，原第 32 位起各项的位次加二，共 89 项；导言的排序一段加一句。版本检查点表 `v0.1.0-dev.1` 的任务列加两行，改为 29 项，各检查点的位次列随之顺延（`v0.1.0-dev.1` 为 #1–#16、#21–#24、#26–#33、#37；`v0.1.0-dev.2` 为 #17–#20、#38–#49；`v0.1.0-dev.3` 为 #50–#60；`v0.1.0-dev.4` 为 #61–#75；`v0.1.0` 为 #25、#34–#36、#76–#89）。两行依赖的都在 `v0.1.0-dev.1`，krepi/0.1/F02/T02 也在。
  - “依赖”一节：里程碑图不变（新边都在 krepi/0.1/V01 与 krepi/0.1/F02 之内或之间，图中已有）；最长依赖链一句写的是 2026-11-18 的 16 级，本次不改它（两行所在的链 krepi/0.1/V01/T02 → krepi/0.1/F02/T05 → krepi/0.1/F02/T02 深 3）。
- [0.1 状态](../progress/projects/krepi-0.1.md)：
  - krepi/0.1/F02、krepi/0.1/V01 的里程碑行；两个新行的状态行（PLANNED：krepi/0.1/V01/T02 在活动位，krepi/0.1/F02/T05 等它）；本行的状态行与“下一步”；原第 32 位起各处的“第 n 位”加二（任务行、“下一步”、OD-K08 一行与发现登记中的位次；“已决定”子表与“已处置”子表是当时的记录，不改）；krepi/0.1/V02/T00 的状态行改为不在活动位（活动位为第 23、31、32 位）。
  - 发现登记主表中引用 0.1 阶段计划第 267 行之后的行号顺延一行，第 403 行之后的顺延两行（如 KD-46 引用 krepi/0.1/V00/T04 任务行的 `:389` 改为 `:390`）。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的队列位次各加二（krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 为第 79、83、84 位）；[kosmo 0.1 阶段计划](kosmo-0.1.md) 外部输入表中 krepi/0.1/F01/T05、krepi/0.1/F06/T00、krepi/0.1/F05/T00 的位次改为第 89、83、76 位，表头的取值日期改为 2026-11-23。ADR、提案、研究、历史记录、数据文件与 kalyx 0.1 页面中的位次与行号是当时的记录，不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖加 4 条（krepi/0.1/V01/T02 依赖 krepi/0.1/V01/T00；krepi/0.1/F02/T05 依赖 krepi/0.1/V01/T02 与 krepi/0.1/F02/T01；krepi/0.1/F02/T02 依赖 krepi/0.1/F02/T05），由 371 条到 375 条；`scripts/check_krepi_stages.py` 通过，报告的依赖链深仍为 15（护栏 9 的上限 19），跨里程碑移交最多仍为 3（krepi/0.1/V01/T01 收 3 项：krepi/0.1/F02/T01、krepi/0.1/F02/T05、krepi/0.1/V00/T13；krepi/0.1/F02/T02 仍为 3 项，所以 krepi/0.1/V01/T02 的“不含”不点名它）；PR 预算上限合计增加 8（本行由 4 增为 7，两个新行 3 与 2），完整门上限合计增加 3（本行 1，krepi/0.1/V01/T02 2）。
- 核对后不改：上文“检查点”所列的各页（读法只对本行）；krepi 交付计划护栏 13 与“证明的校验阶梯”（证明模块中的原生判定，KD-184），条文对应中 TS-07 第 5 项的门任务列表（两个新行不以门为交付物）；[目标全集](krepi-target-scope.md)：DR09 一行点名 krepi/0.1/V01 整个里程碑，代码的落点仍是 `kernel/src/fdt`，没有写本行的批次、门的改动与预算；共用判据 XG 的适用一句按“有 V 任务的组件的 F 实现任务”写，已含 krepi/0.1/F02/T05。

### 发现登记的改动

- KD-254、KD-255：本 PR 新登记，同时记 ABSORBED（D2、D3 新的一点），移入“已处置”子表；本任务关闭时改为 RESOLVED。
- KD-38：记 ABSORBED（D1 新的一点），移入“已处置”子表；OD-K18 的“第一个用到它们的目标在登记 PR 中写进 `tcb.json`”照旧。
- KD-233：照旧 OPEN，留在主表（决定 8：两个新行承接，本行的陈述 PR 在它们之后）；建议归属写明 krepi/0.1/V01/T02 开工记录纳入时改为 ABSORBED、krepi/0.1/F02/T05 关闭时改为 RESOLVED（同 KD-186、KD-190 的先例）。
- KD-204、KD-211：按决定 7 由本行的陈述 PR（文档字符串）与登记 PR（`specification.md`、`proof.md`）全部承接，记 ABSORBED，移入“已处置”子表；KD-208 的第 (1) 项是新增陈述、不纳入，仍 OPEN，建议归属一栏照决定 7 改写；KD-220 的建议归属照决定 7 改写。
- KD-182：本行所选机制的测试与移植由 D3 新的一点承接，未选的机制照旧，仍 OPEN，建议归属一栏加注。
- KD-184：不变（证明模块中的原生判定不在 D1 新的一点之内），建议归属一栏照开工记录改写。
- 开工记录纳入、部分纳入与不纳入的其他各条（“发现登记的对照”）与本节的任务行改动无关。

## krepi/0.1/V01/T02 开工时的计划变更（2026-11-23）

2026-11-23（America/Los_Angeles）：负责人在 krepi/0.1/V01/T02 开工前以结构化问题回答开工第 1–8 题，都取推荐项（[开工记录](../progress/history/krepi/2026-11-23-v01-t02-start.md#开工时的决定负责人)；第 8 题是本窗口的停点，与任务行无关）。改写任务行的只有决定 1（第 1 题，2026-11-23T18:08Z）：所选“照任务行定到整个核心，规则另写明模块名与私有辅助项，并写进 krepi 文档”，即 ADR 写这条规则并写明它也管模块名与私有辅助项，本行的陈述 PR 在 krepi `docs/architecture.md` 的 “The provable core” 一节加同样的一段，并改正 KD-244 的两行（KD-244 并入本行）；回答写明在本开工 PR 中做一次小的计划变更，交付物与 D1 各加一句，不计预算。决定 2–6 定下入口形状与 ADR 的提交方式，写成 [ADR-0063](../docs/decisions/0063-krepi-board-neutral-core.md)，都在任务行 D1 第一点所列的范围之内；决定 7（证明作者）与决定 8 都不改任务行。按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 krepi 一格，ADR-0060 决策 8）；只记录负责人决定，按 TS-03 不计入任何任务预算。只改 1 个任务行（krepi/0.1/V01/T02，`koine@6eec9f38:plans/krepi-0.1.md:404`，行数不变），它由本次开工，分母按改写后的任务行冻结。判据条数（5 条，TS-02）、依赖列、不含列、预算（M，krepi ≤3 PR，完整门 ≤2 次，陈述与规格审查 ≤3 轮）与推进队列的位次（第 32 位）都不变；没有新增或作废编号，旧编号的去向不变。负责人在同一窗口内决定，该项不登记到状态页的“待负责人决定”。

### 改动的任务行

下文 A:n 指 krepi `docs/architecture.md`@`852b53a` 第 n 行。krepi/0.1/V01/T02（`koine@6eec9f38:plans/krepi-0.1.md:404`）只加下列两句，判据原有的文字不改：

- 交付物（决定 1）：原文末尾加“；krepi `docs/architecture.md` 的 “The provable core” 一节加核心不按板命名这条规则的一段，“Module order in the core” 一节中把已存在的模块写作计划中的两行随改（KD-244）”。
- D1 第一点（决定 1）：“需要改任务行时经计划变更登记。”之后加“这条规则也管核心的模块名与私有辅助项的名字，陈述 PR 把它写进 krepi `docs/architecture.md` 的 “The provable core” 一节，并改正 “Module order in the core” 一节中 KD-244 所记的两行”，并链接本节。依据：
  - 原文的规则列的是“核心的入口、类型、方法、变体与常量”。核心中另有带板名的模块 `fdt::pi5`（krepi `kernel/src/fdt.rs:48`@`852b53a`）、规格模块 `Spec/Fdt/Pi5.lean` 与私有辅助项 `is_pi5`、`TIMER_INTERRUPTS`（`kernel/src/fdt/cpus.rs:24`、`:128`）；不论怎样选，它们都随内容改名或移出（开工记录执行者写定第 2 项、ADR-0063 决策 6），区别只在规则是否约束以后的模块名与辅助项，负责人选约束。
  - koine 是私有仓库，公开的 krepi 文档不能引用 ADR-0063，规则只写在 ADR 中，krepi 文档里就没有它。先例：ADR-0032 决策 10 的 A-R3 由 krepi/0.1/F02/T04 D5 写进 krepi `docs/architecture.md`，即 A:1447–1458 的 “The provable core” 一节，新的一段写在同一节。
  - KD-244：A:1470 写 “The module names are planned”，A:1475 层表的表头为 “Item (planned)”，而表中的 `fdt` 与 `page_tables` 已经存在；承接者是“下一个改动 krepi `docs/architecture.md` 的任务”，即本行的陈述 PR。两行在 “The provable core” 之后的 “Module order in the core” 一节，同一页的相邻一节，写明节名，免得与“The provable core”一节混淆。
- 核对后不改的任务行：
  - krepi/0.1/F02/T05（`:267`）：D1 的检索要求“入口、类型、方法、变体与常量的名字不含板名”，模块 `fdt::pi5` 与私有辅助项随内容改名或移出，开工问题第 1 题的题面已写明“F02/T05 的检索也会查到它们”；它的开工记录照 ADR-0063 决策 1 冻结检索模式，是判据的细化（TS-06），任务行不变。按决定 4，它不加板常量，原文“板的描述值按 krepi/0.1/V01/T02 D1 的落点给出”已含这一落点；D1 第二点的“板专用的值在板 crate”读作生产值，有生产调用者之前两块板的值都只作测试数据（ADR-0063 决策 8），由它的开工记录冻结这一读法，任务行不变。
  - krepi/0.1/F02/T02（`:265`）：按决定 4 写 Pi 5 的交接描述值并在开工记录中加对照测试，回答写明“不改任务行”；板 crate 不在核心中，决策 1 的规则不约束它的名字。
  - krepi/0.1/V01/T01（`:403`）：按决定 5，fdt 的根数 64 与登记变异数 29 不变，只有 11 个根与 2 个变异改名，它在 [开工时的计划变更](#krepi01v01t01-开工时的计划变更2026-11-23) 中写的“之后再经一次计划变更”重写根、变异与分母的那一次只改名；本变更不改它。

### 冻结分母与判定

YAML 分母 `{D1: 16, D2: 36, D3: 57, D4: 184}` 不变，新加的两句不是计数型判据。D1 第一点照旧以 ADR 的审查与负责人批准判断（确认一轮兼审 ADR-0063，决定 6）；`docs/architecture.md` 的一段与 KD-244 的两行在陈述 PR 中写，由审查者 A 核对，随陈述 PR 的合并与 D1 第二点一起判断（开工记录执行者写定第 9、14 项）；开工记录的停止条件 6 把这一段与两行列为例外。本行的不含列（“page-tables 入口的修订”“工具修补”等）不涉及这一页，不改。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行与“下一步”第 3 项随开工改写，链接本节与 ADR-0063。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖不变；PR 预算上限与完整门上限的合计不变；`scripts/check_krepi_stages.py` 通过，check-docs 报告的依赖链深仍为 15（护栏 9 的上限 19），跨里程碑移交最多仍为 3，BLOCKED 的任务 0 个。
- 核对后不改：0.1 阶段计划的里程碑表、krepi/0.1/V01 一节的导言、退出条件与“关闭的需求”，“功能与证明的对应”与推进队列；[krepi 交付计划](krepi.md) 的“内核工作区的 crate 划分”一条（它摘要 ADR-0032 的 crate 划分，决定 1 的规则以 ADR-0063 与 krepi `docs/architecture.md` 为准，负责人批准的变更只有本行的两句）。

### 发现登记的改动

- KD-244：记 ABSORBED（决定 1，交付物与 D1 新加的一句），移入“已处置”子表；本行关闭时改为 RESOLVED。
- KD-233 由开工记录纳入（ABSORBED，规格一半），与本节的任务行改动无关；开工记录纳入、部分纳入与不纳入的其他各条见其“发现登记的对照”。

## krepi/0.1/V01/T01 批 1 中的计划变更（2026-11-23）

2026-11-23（America/Los_Angeles）：krepi/0.1/V01/T01 批 1 的实现在开工记录第 17 项停下（B1-D1）。门按命令秒数之和计目标与其登记变异的共用预算，`formal check` 与 `formal limits` 又把登记预算除以分片的工作进程数，所以机制 2、3 只缩短墙钟、不减少计费的秒数，fdt 的 29 个登记变异按冻结的规则装不进 D1 第 3 点的预算；两名独立核对指出，阻断实为开工记录第 7 项（t 为墙钟）与门的计费之间的矛盾。负责人以结构化问题作出决定（[决策记录](../progress/history/krepi/2026-11-23-v01-t01-decision.md#负责人的决定)），两题都取推荐项：第 17 题（2026-11-23T18:29Z）选“改为按墙钟计并加机制 2、3”，写成 [ADR-0064](../docs/decisions/0064-krepi-target-budget-wall-clock.md)（修订 ADR-0023 的 G-39、G-41）；第 18 题（同时）选“拆成两个 PR”，并把完整门上限加 1 次。未选：减少 fdt 的登记变异；拆分 fdt 目标；保持一个 PR。之后各题见下文：第 22、23 题（23:01Z）见“改动的任务行”与“冻结判定的读法”；第 24、27、28 题（2026-11-24T00:24Z、00:25Z，UTC；洛杉矶仍是 11-23）见“任务行以外的文字”；第 30、31 题（01:09Z）见“任务行以外的文字”；第 29 题（00:25Z）只定本 PR 修订后再派 1 名确认者，见决策记录的“审查”。下文各处的措辞是执行者按回答与 ADR-0064 写的，随本 PR 请负责人一并批准。按 TS-06 登记于此。本变更是单独的 koine PR（决策记录、ADR-0064 与本节），迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 krepi 一格，ADR-0060 决策 8；先例 [krepi/0.1/F02/T01 批 3](#krepi01f02t01-批-3-中的计划变更2026-11-21)）；只记录负责人决定，按 TS-03 不计入任何任务预算。只改 1 个任务行（`koine@3580755e:plans/krepi-0.1.md:403`，行数不变），它已开工；YAML 头的分母 `{D1: 2, D2: 190, D3: 62, D5: 4}` 不变；判据条数（6 条，TS-02）、依赖列、不含列、PR 上限（L，≤7 PR）与推进队列的位次（第 31 位）都不变，完整门上限由 ≤3 次改为 ≤4 次；没有新增或作废编号，旧编号的去向不变。另改 [krepi 交付计划](krepi.md) 的两处（都不是任务行）：“门的运行与成本”中“时限与预算”一行，与“任务行与执行”新加的三条（KD-235–237）。负责人在同一窗口内决定，各项不登记到状态页的“待负责人决定”。

### 改动的任务行

krepi/0.1/V01/T01（`koine@3580755e:plans/krepi-0.1.md:403`）只改下列各处，判据其余的文字不改：

- 交付物（第 17 题）：“变异的效率机制”改为“变异的效率机制（含目标共用预算按墙钟的计法，ADR-0064）”。依据：计法是门的行为，开工记录停止条件 1 把第 16–18 项之外的门行为改动列为停止；负责人选改计法（回答写 PR 2 含“计费规则”），所以写进交付物，作第 17 项的一部分。
- D1 第 3 点（第 17 题）：“1,800 s（W=1；`krepi/0.1/V00/T07` D6 重定后取新值）”去掉“W=1；”；“登记的变异 ≤30 个；”之后加“墙钟与预算都按 ADR-0064 计：目标单元与其登记变异的命令中任一条在跑的时长，即收据中目标的 `seconds`；”；“通过 `krepi/0.1/V00/T07` D2 的检查”之后加“（按 ADR-0064 不除以工作进程数）”。依据：回答的“t 明定为墙钟”与“分片核对不再按工作进程除”；“W=1”原来标明 1,800 s 是一个工作进程时的总工作量（ADR-0023 G-39），按墙钟计之后预算与 W 无关。
- D3 第 3 点（第 17 题）：“以开工时的估计代替……的条件，在校准目标上实测，”改为“……的条件；按 ADR-0064，命令重叠的时段只计一次，两段流水与 W=2 按缩短后的墙钟计入登记预算；在校准目标上实测（W=2 时含 4 个 vCPU 上的争用与构建证明时的内存峰值），”；“加入的每项机制 1 个测试”改为“加入的每项机制与 ADR-0064 的计法各 1 个测试”（计法的 1 个测试同时核对区间之并与重叠时一起到限，ADR-0064 决策 4）。依据：回答的“加机制 2、3”与“4 vCPU 上的争用与有证明后的内存在 PR 的校准运行上测”；计法的测试是 ADR-0064 决策 4 失败闭合的一面，为执行者补写。
- 预算（第 18 题）：“完整门 ≤3 次”改为“完整门 ≤4 次”，并链接本节；PR 上限与分项不变（门改动 PR 1–2 个已含两个）。依据：开工记录“预算与批次”写“拆成两个时没有余量”，回答写“补回余量”。
- 核对后不改的任务行：
  - krepi/0.1/V00/T06（`:381`）D2 的“每目标预算默认 1,800 s（W=1）”与 krepi/0.1/V00/T07（`:382`）D2 的“目标的登记预算除以 W 不超过分片上限”：两行已结案（TS-05），文字不改；自 ADR-0064 合并起，后者的核对读作分片内登记预算之和不超过分片上限、不除以 W（第 17 题），前者的默认值按 ADR-0064 的计法计。
  - krepi/0.1/V02/T01（`:417`）、krepi/0.1/V03/T01（`:432`）、krepi/0.1/V04/T01（`:445`）、krepi/0.1/V05/T01（`:458`）、krepi/0.1/V06/T01（`:471`）、krepi/0.1/V07/T01（`:485`）、krepi/0.1/V08/T01（`:498`）、krepi/0.1/V09/T01（`:511`）、krepi/0.1/V10/T01（`:524`）、krepi/0.1/V11/T01（`:537`）：D1 第 3 点与本行原文相同，都未开工。文字不改，自 ADR-0064 合并起读作本行改写后的意思（墙钟与预算按 ADR-0064 计，分片核对不除以工作进程数），各行开工时的计划变更再把文字改为本行的写法。负责人第 17 题的回答没有点名这些行；2026-11-23T23:01Z 另问，负责人选“先只写读法，开工时改”（推荐项；未选：本 PR 一起改 10 行）。
  - krepi/0.1/V01/T02（`:404`）、krepi/0.1/F02/T05（`:267`）与 krepi/0.1/F02/T02（`:265`）：不涉及门的预算。

### 冻结判定的读法

开工记录的条目此后这样读，判定以本节为准：

- **第 7 项的 t。** t 是墙钟，取标准 `ubuntu-24.04-arm` runner 上收据中目标的 `seconds`，即 ADR-0064 决策 1、6 所说目标单元与其登记变异的命令中任一条在跑的时长，3 次 attempt 取最大；登记值的写法与 t > 1,440 s 时按停止条件 4 处理不变。测量用的临时分支、`shards.json` 与“不计入完整门”的写法不变。
- **L1（D1 第 4 点与停止条件 4）。** `krepi/0.1/V00/T07` 决定 2 的“每个目标单元的秒数 ≤1,800 s”读收据中目标的 `seconds`，自 PR 2 合并起按 ADR-0064 计；界限不变。L2–L6 的读法不变。
- **第 17 项。**
  - 选取：机制 1 已在批 1 的实现中写成（`de10158`）；按第 17 题，机制 2、3 都加入（ADR-0064 背景 4：只加机制 1，或加机制 1、2，推算都超过 1,440 s）；机制 3 仍以 L4 留有余量为条件（T07“W 与效率机制”与本行 D3 第 3 点），PR 2 的校准运行显示没有余量时不加入，按停止条件 2 上报；机制 3 加入时，ADR-0023 G-40 测试列的 W=2 隔离 1 例（G-40.2）也由批 2 承接。
  - 范围：第 17 项含 ADR-0064 的计法（收据中命令的启动时刻、目标 `seconds` 的计法、`formal check` 与 `formal limits` 的分片核对、FV 随改与 ADR-0064 决策 4 的测试），它们因此不是停止条件 1 所说“第 16–18 项之外的门行为”。
  - 实测：PR 2 带 `formal-calibration` 标签（在 `full-check` 之前加），校准运行另测 W=2 时 4 个 vCPU 上的 CPU 争用与构建证明时的内存峰值，与 main 上最近一次每周校准对照，写入批 2 的记录；校准运行不计入完整门。
  - 重推：fdt 的证明 PR（下文的批 4）合并后照原文重推 t 与源码变异的总时，t 按上一条读。
- **停止条件 2。** “三项机制都加入后 fdt 的 t 仍超过 1,440 s”按上面的 t 读，机制 2、3 计入；“在批 1 的记录中停止上报”读作批 2 的记录；“fdt 的证明 PR（批 3）合并后……不开批 4”读作“（批 4）……不开批 5”，批 5 即 page-tables 的证明 PR。
- **第 19 项与批次。** 批 1 拆成两个 PR（第 18 题），一批一个 PR（TS-09）：批 1 是 PR 1，即 krepi #68（第 16、18 项）；批 2 是 PR 2（第 17 项：机制 1 的 `de10158`、手动变异作业的 `d0054d9`、机制 2、3 与 ADR-0064 的计法），在本节所在的 PR 与批 1（krepi #68）的批次记录都合并之后才推送、开 PR（“一份记录合并后再开下一批”）。两个 PR 都计入门改动 PR 的 1–2 个。B1-D1 的决策记录不交付实现仓库的 PR，批号沿用 1、不另作一批（同一批的停止记录与批次记录同号的先例：kyto 的 [停止记录](../progress/history/kyto/2026-11-19-m00-t01-stop.md) 与 [批 1 记录](../progress/history/kyto/2026-11-22-m00-t01-batch1.md)）。开工记录中本任务的批号照下列通则读（规则推出，TS-09；开工记录第 57、237 行所说别的任务的批号不在此列）：
  1. “批 n”（n ≥ 2）读作“批 n+1”：陈述 PR 为批 3，fdt 的证明 PR 为批 4，page-tables 的证明 PR 为批 5，登记 PR 为批 6（关闭批）；及于第 14、16 项的“陈述 PR（批 2）”、第 17 项的“（批 3）……不开批 4”与“与并行任务和下游任务的关系”一节的“批 2 合并之后到批 5 合并之前”。
  2. 指第 17 项的“批 1”（第 17 项的选取、测试、实测与推算，D3 第 3 点的“写入批 1 的记录”，停止条件 2 的上报，“远端操作”中“批 1 另加 `formal-calibration`”）读作批 2。
  3. 指门改动批整体的“批 1”及于批 1、2，如停止条件 1、12，第 19 项的形式、审查、`full-check`、规模与单列，D5 第 4 点的单列，“远端操作”的“批 1–5”（读作批 1–6）；“预算与批次”中“批 1”一条读作批 1、2 两条，未勾选各记第 1、2 次（下文“TS-07 第 2 项”）。其中“批 1 合并后停下”（第 19 项末句、“预算与批次”中“停止”一条、停止条件 13）读作批 2 合并后。
  4. 其余“批 1”（第 16、18 项，D1 第 2 点与 D2 第 1 点所说批 1 的测试与待合并 head，第 9 项与“预算与批次”所说 D4 写法清单的冻结）指 PR 1，即 krepi #68。
- **PR 2 的规模。** 第 19 项的粗估（合计约 +1,350，上限 +2,000）是对整个批 1 写的，超出时的处置“拆成两个”已经做了。PR 2 开 PR 前照约 1.5 倍估计精简一轮；批 2 的记录对 `krepi/0.1/V00/T07` 开工记录“按模块的规模上限”所设的机制上限（机制 1 ≤90、机制 2 ≤240、机制 3 ≤225 生产行）与第 19 项的上限（两个 PR 合计）报告比值。2026-11-23T23:01Z 另问，负责人选“另设整体上限 +1,500”（推荐的是按机制照 T07 的生产行上限设、超出即停；未选：只报告比值）：PR 2 整体（代码、测试、FV 与 CI 合计，按 `git diff --numstat` 的插入行计）超过 +1,500 行即停下，带选项上报负责人，与开工记录的停止条件同等适用。
- **完整门。** 上限 4 次：PR 1 与 PR 2 的待合并 head 各 1 次，登记 PR 的待合并 head 1 次（D1、D3、D5），余 1 次给 main 前进或基础设施失败后的重跑。开工记录“预算与批次”中的“完整门 ≤3 次……（拆成两个时没有余量）”读作 ≤4 次、余 1 次，停止条件 9 的“第 4 次计入的完整门”读作第 5 次。
- **TS-07 第 2 项。** 不变：批 1（PR 1）记“本批未勾选（第 1 次）”，PR 2 合并即第 2 次；那时 krepi/0.1/V01/T02 与 krepi/0.1/F02/T05 未都 COMPLETE，与停止条件 13 重合，同一份停止记录写明两项（[开工时的计划变更](#krepi01v01t01-开工时的计划变更2026-11-23)“偏离与读法”中“TS-07 第 2 项”一条）。

### 任务行以外的文字

- [krepi 交付计划](krepi.md#门的运行与成本) 的“时限与预算”一行（第 17 题点名的 KP:235）：“默认 1,800 s（W=1）”改为写出 ADR-0064 的计法，同一格写明分片内登记预算之和不超过分片上限、不按工作进程数除；“交付任务”一格加 krepi/0.1/V01/T01（它的 PR 2 交付这一计法）。“工作进程与副本”一行（工作进程默认 W=1，效率机制按实测加入）不改：W 的默认值与加入规则不变。
- [krepi 交付计划](krepi.md#任务行与执行) 的“任务行与执行”加“合并”“审查”“活动位核对”三条，处置 KD-235、KD-236、KD-237：三条的建议归属都写由下一个改 krepi 交付计划的计划变更写进这一节、写法由负责人定，本变更是三条登记以后第一个改 krepi 交付计划的计划变更。负责人 2026-11-24T00:24Z（UTC，洛杉矶仍是 11-23；第 24 题）选“本 PR 一起写进三条”（推荐的是本 PR 不承接、另做）；00:25Z 第 27、28 题都选“照现行做法写”（推荐项；未选：只写原则、细节留在开工记录；照 kalyx 等的分级、记录为级 0）。“活动位核对”一条照 kalyx 交付计划的同名一条与读法表 koine 一列 TS-17 一格的末句写，含“抽取器算错时登记发现、告知 koine、照常合并”的一支（第 31 题，01:09Z，推荐项；未选：不带这一支、算错时停下问负责人）；措辞是执行者写的，随本 PR 请负责人批准；“审查”一条中“开工记录的审查形式”是执行者对第 28 题“开工记录的形式”的读法。读法表 krepi 一列不改：这项核对不是 TS-17 的读法，规则在交付计划，同 kalyx 0.2 的 CD-31。[仓库地图](../docs/governance/repositories.md#仓库) krepi 一行的“合并在本机完成”一句不改。
- KD-234（TS-19 的读法）与 KD-250（上限表的读法）的建议归属也写由下一个改 krepi 交付计划的计划变更承接。负责人 2026-11-24T01:09Z（UTC，洛杉矶仍是 11-23；第 30 题）选“本 PR 照现行做法写进”（推荐的是本 PR 不承接、另做；未选：此后按约 8 KB 写）：KD-234 写成“条文对应”的 TS-19 子条（状态行 300 字符照原文；约 8 KB 读作参考值，开工与批次、关闭、决定记录不设硬上限，长清单放 `progress/data/krepi-0.1/` 的表，超出时写明原因），[读法表](../docs/governance/task-scoping.md#读法表) krepi 一列 TS-19 一格改为链接它（读法表的 krepi 一列以该表为准，ADR-0059）；KD-250 写成“规模上限的读法”一条；两条记 RESOLVED。
- [ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) 页首“后续变更”一条加 ADR-0064 的注记，正文不改。
- 开工记录末尾追加 [批 1 中的计划变更（2026-11-23）](../progress/history/krepi/2026-11-23-v01-t01-start.md#批-1-中的计划变更2026-11-23)，只链接本节；YAML 头与原有正文不改。
- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行与“下一步”第 2 项随本变更改写，KD-182 一行的建议归属加一句，KD-235–237 三行移到“已处置”（下节）。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖不变；`scripts/check_krepi_stages.py` 通过（护栏 9），依赖链深与跨里程碑移交不变；PR 预算上限合计不变，完整门上限合计增加 1。
- 核对后不改：[证明驱动开发规范](../docs/governance/proof-development.md#触发检查) 触发检查中“分片实测超出 krepi/0.1/V00/T07 冻结的界限”一行（L1 的度量按上节读）；krepi 交付计划护栏 12（每个目标登记时间预算）；[kalyx 交付计划](kalyx.md) 与 kalyx 0.2 的页面（照抄的形式化工具停在照抄基线，见 ADR-0064“未改变的事项”）。krepi `docs/formal-verification.md` 的计费、收据与分片核对各段由 PR 2 改写，不在本 PR。

### 发现登记的改动

- KD-182（OPEN）：开工时的计划变更写“所选机制的测试与 CAS 测试的移植由本行承接，未选的机制照旧”；第 17 题选入机制 2、3，三项的测试与 CAS 测试（`26fad9f5`、`e4079290`）的移植都由批 2（PR 2）承接，机制 3 加入时 G-40.2 的隔离测试也由它承接，建议归属一栏加这一句；它的处置由批 2 的记录写。
- KD-235、KD-236、KD-237：RESOLVED，移到“已处置”子表，建议归属末尾写明写进的那一条与 koine 一侧要改的 skill 步骤（koine 的 DD-45、DD-57、DD-61 已记 TRANSFERRED）；决策记录的 `resolves` 列出三条。
- KD-255（已处置，ABSORBED）不变，本任务关闭时改为 RESOLVED。
- 没有新登记的发现：核对报告的 F-1（开工记录第 7 项与门的计费不一致）由本变更处置。

## 可移植性的原则与 RISC-V 具名目标（2026-11-24）

2026-11-23 至 2026-11-24（America/Los_Angeles）：负责人要求 krepi 保留扩展到更多板与指令集架构的可能，并回答了可移植性的各题，写成 [ADR-0065](../docs/decisions/0065-krepi-portability.md)（过程见 [计划变更记录](../progress/history/krepi/2026-11-24-portability.md)，原话、题面与回答原文在项目组工件目录，不入库；调研压缩成 [krepi 可移植性调研](../docs/research/krepi-portability.md) 入库）。要点：第二种指令集架构 RISC-V（初步目标板 SpacemiT K3-CoM260，具体板型排入时复核）是目标全集“1.1 之后：登记”中的具名目标，新设需求 DR49，不分配版本，由负责人的 ADR 排入（决策 1）；VENTUNO Q 与 ODROID-H5 只作设计范围登记（决策 2）；`kernel/arch` 在 0.2 实例化时拆成 `kernel/arch/<isa>`，0.1 不动，这改变 [ADR-0032](../docs/decisions/0032-krepi-kernel-crate-layout.md) 决策 3 的读法（决策 7）；板分三档，验证等级另列（决策 17）；0.2 起每次版本实例化核对一次（决策 20）；0.1 照旧不改，原则自 0.2 实例化起生效（决策 21）。本节按 TS-06 登记这次计划变更对 krepi 页面的随附改动。变更与 ADR-0065 在同一个 PR 中提交，只记录负责人决定与按规则推出的改写，按 TS-03 不计入任何任务预算。下文行号是 koine@`94194945` 上的行号，括号里是改后的行号；各处的理由写在所注的 ADR-0065 的决策里。

### 改动的任务行

- 无。0.1 的任务行、判据、预算与推进队列都不改（决策 21）；0.2 起各版不分配编号，各版开始时按 [目标全集与里程碑实例化](krepi.md#目标全集与里程碑实例化) 建立里程碑。

### 任务行以外的文字

- [目标全集](krepi-target-scope.md)：
  - :3 页首与 :12 “需求编号是键”一条：DR01–DR48 改为 DR01–DR49；:12 的“DR 编号”一句加“DR49 起是 ADR 新登记的需求，不出自复核报告”；:140（:141）“实现中发现的需求”的导言末加一句，指向“可移植性”一小节，“复核判定”一栏写“新增”（决策 1）。
  - :30 之后（:31）：“从全集到版本计划”加第 8 项“新板与新指令集架构”：0.2 起每次版本实例化的计划变更写一句本版有无新增架构假设、排不排新板或新指令集架构，排入的新板写明档次，排入新指令集架构要负责人 ADR，0.2 实例化的那一次另拆 arch（决策 1、7、20）。
  - :83（:84）“内核形式化”的“并发与系统语义后端”一行：比较另列能否扩到 RISC-V 与 x86-64，作比较项、不作硬性条件（决策 22）。“复核输入的去向”中 :437 的一行是历史去向，不改。
  - :224 之后（:226–:230）：需求目录新设“可移植性”一小节，DR49 一行（发现、后果、复核判定“新增”）；同一提交在 :668 之后（:677）的覆盖矩阵加 DR49 一行：0.1 落点“—”，0.2 起的落点是四个现有条目（0.3「证明：SMP 原语与并发后端」、0.4「CM5 板级支持」、0.3「SMP 内核与合并镜像」、0.6「证明：二进制对应与发布声明」与 1.0「证明：定版前余项与定版声明」，先行部分照写）与“1.1 之后：登记”中的具名目标，另写 0.2 实例化的拆分与每版核对不挂条目，状态“已规划”（护栏 1；决策 1）。
  - :250（:257）“分配规则”的条名：“主验收板”之后加“板的档次”（决策 18）。
  - :335 之后（:343）：“1.1 之后：登记”的“只登记的各项”加第一项“其他板与指令集架构”，写法同 :341 的“细粒度并发列为 1.0 之后的具名目标”；:349（:357）的理由一句补“其他板与指令集架构一项照 ADR-0065 决策 1、2”（决策 1、2）。
  - :871 之后（:881–:892）：“决定与边界”在“推荐默认与设计定的事项”之前新设“多板与多指令集架构”一小节，按 ADR-0065 的七组写对范围的约束（标题不用“可移植性”，免得同需求目录的小节同名、锚点加后缀）。
  - 不改：版本结构表、各版的主题、条目、代码、门项、检查点与规模；“翻盖接入 HIL 之后的第一次实例化”一节。
- [代码目录页](krepi-target-codes.md) :159：BP 域的范围一句之后加一句，其他板与指令集架构现在不编代码，排入时板级代码落在本域、代码由排入的计划变更新编（决策 1、2）。
- [0.2 一页](krepi-target-v0.2.md)：:7 队首的“并发模型与后端选型的 ADR”加比较项一句（决策 22），“板 crate 的关系”改为“板 crate 与 SoC 一层（按多 SoC、多指令集架构的范围答）”（决策 5）；:78 之后（:79）“范围说明”加“arch 按指令集架构拆分与本版的核对”一条（题 C、题 B；决策 6、7、15、20）；:95（:96）第 12 题 Q-057 改名“板 crate 与 SoC 一层”，题面加四种选项与“答案改 ADR-0032 决策 6、11 时由那次实例化的 ADR 修订”（决策 5）。
- [0.3 一页](krepi-target-v0.3.md)：:42「证明：SMP 原语与并发后端」的后端比较加比较项（决策 22）；:74 “本轮留下、届时要定的”末加一句：「SMP 内核与合并镜像」写 CPU 描述值时把 affinity 写成 AArch64 的 CPU 身份一种，那时 CPU 描述值是 0.3 的部分还是 0.2 的先行部分由 0.2 实例化照 ADR-0063 决策 8 定（决策 11）。
- [0.4 一页](krepi-target-v0.4.md) :38 与 [0.6 一页](krepi-target-v0.6.md) :52：前提与待决定栏中 0.2 实例化时问的 Q-057 由“板 crate 的关系”改为“板 crate 与 SoC 一层”，同 0.2 一页的题名（决策 5）。
- [0.6 一页](krepi-target-v0.6.md) :52 与 [1.0 一页](krepi-target-v1.0.md) :34：条目内容一栏的声明矩阵加括注，别的指令集架构的板进一档时板型按指令集架构与平台分列、只有一档的板进声明、可信项按平台列常驻固件（决策 16、17）。0.6 的门第 7 项（:63）与检查点一句（:38）不加字：门项照决策 4 一个字不改。
- [krepi 交付计划](krepi.md)：
  - :3 首段末加一句：AArch64 是首个指令集架构，RISC-V 是 1.1 之后的具名目标，链接 ADR-0065 与计划变更记录；EL0、EL1 照旧指 AArch64 的特权级，别的指令集架构上与它们对应的是用户态与内核态（决策 4）。首段原有的范围句不改。
  - :26 “内核工作区的 crate 划分”一条末加一句：0.2 实例化拆 arch、0.1 不动；自 0.2 实例化起 arch 的指令集架构部分只放体系结构标准件，SoC 的厂商件的形状由 0.2 答 Q-057 时定（决策 5–7）。
  - :77 “阶段”一节规则表的导言加一句，写“板的档次”一条的出处；:88 之后（:89）加“板的档次”一条，规则句与 ADR-0065 决策 17 一字不差（题 D；决策 17、18）。
  - :237 之后（:239）“验证分级”加“与板的档次”一条：验证等级同板的档次正交（决策 17）。
  - 不改：标题；护栏 5（每块板一个镜像）与护栏 7（版本登记表的列，第一块新板进二、三档时由那次计划变更加，决策 18）；CI 一条；“目标全集与里程碑实例化”一节。
- [ADR-0032](../docs/decisions/0032-krepi-kernel-crate-layout.md)：页首原来没有“后续变更”一条，在“状态”之后新建（:15），注记 ADR-0065 改变决策 3 的读法与决策 6 中 arch 的目录，并写明复核条件第 2 条的复核由 ADR-0065 作出；正文不改。其余被关系的 ADR（ADR-0063、ADR-0052、ADR-0021、ADR-0035、ADR-0005 等）的关系不要求注记，页首不改。
- [0.1 阶段计划](krepi-0.1.md) 与 [0.1 状态](../progress/projects/krepi-0.1.md)：不改（第 7 题，决策 21）。
- 本页：只加本节；已有各节（含“说明”一节）一行不改。
- 依赖与预算：验收依赖不变；PR 预算上限合计不变；`scripts/check_krepi_stages.py` 报告的计数（19 个里程碑、89 个任务行、依赖链深 15）不变。

### 旧写法的读法

- ADR-0032 决策 3 的“某份 ADR 把第二种指令集架构加入目标范围时，才拆成 `kernel/arch/<isa>`”：触发由 ADR-0065 作出，拆分由其后第一次版本实例化的计划变更做，即 0.2 实例化；决策 6 中“arch 为 `kernel/arch`”随拆分读作 `kernel/arch/<isa>`，允许的边不变（ADR-0032 页首注记；决策 7）。
- 交付计划首段与 [ADR-0005](../docs/decisions/0005-rust-microkernel.md) 的“Rust/AArch64 微内核”与 EL0、EL1：AArch64 是首个指令集架构，EL0、EL1 照旧指 AArch64 的特权级，别的指令集架构上与它们对应的是用户态与内核态；0.2 至 1.1 只有 AArch64，现有文字的含义不变（决策 4）。
- [ADR-0063](../docs/decisions/0063-krepi-board-neutral-core.md) 决策 8 与复核条件写的“目标全集 0.2「SMP 内核与合并镜像」”：按条目名读，条目归属 0.3，先行部分在 0.2（决策 11）。
- 交付计划“内核工作区的 crate 划分”一条与 ADR-0032 决策 5、11 的“两块板共用的代码放 arch”：0.1 内照旧，`krepi/0.1/F02/T02` 的控制台照 ADR-0032 决策 5、11 定去向；自 0.2 实例化起，arch 的指令集架构部分只放体系结构标准件（决策 6）。
- 0.1 两页与 krepi 已合并的契约里按 AArch64 写的上下文、系统调用、ASID、写入计划与版本登记表的列（调研所列 17 处）：照字面，到引入 RISC-V 的那一版一并改（决策 21）。

### 发现登记的改动

- KD-259（OPEN）：本 PR 不动它的行；ADR-0065 合入后由执行 0.1 的会话移进“已处置”，处置一栏引 ADR-0065（第 7 题，决策 21）。调研对它的补充（三块板已核实；会受影响的现行决定另有 `page_tables` 的页所有权表、`fdt::cpus`、`kernel/abi` 尚无接口与门的两个三元组四点）写在研究文档与 ADR-0065 的背景 2、7，不另登记发现。
- 没有新登记的发现与待负责人决定事项。

按 TS-06 登记：没有新增或作废编号；任务行、判据、预算与推进队列都不变；本节只记录负责人决定与随之的改写，按 TS-03 不计入任何任务预算。

## krepi/0.1/V01/T01 续做前的计划变更（2026-11-24）

2026-11-24（America/Los_Angeles）：krepi/0.1/V01/T02 与 krepi/0.1/F02/T05 都已 COMPLETE（krepi `5ffa296`、`d8cf185`），krepi/0.1/V01/T01 [停止记录](../progress/history/krepi/2026-11-24-v01-t01-stop.md) 的解除条件只剩本变更。照它开工时的决定 8、11（[开工记录](../progress/history/krepi/2026-11-23-v01-t01-start.md#开工时的决定负责人)）与负责人 2026-11-24 对停止记录的处置（“照开工记录等待”，推荐项），本变更把两行加进 krepi/0.1/V01/T01 的验收依赖列，并在 krepi main `d8cf185` 上重定 fdt 的根、登记变异与分母；按 krepi/0.1/V01/T02 开工时的决定 5（[该节](#krepi01v01t02-开工时的计划变更2026-11-23)“核对后不改的任务行”），根数与变异数不变，只有名字与位置变。依据、逐项核对、预算的重推与发现的处置见 [计划变更记录](../progress/history/krepi/2026-11-24-v01-t01-plan-change.md)。按 TS-06 登记于此；只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。只改 1 个任务行（`koine@bbb0d442:plans/krepi-0.1.md:403` 的验收依赖列，行数不变）；没有新增或作废编号；判据条数（6 条）、判据文字、不含、预算与推进队列的位次（第 31 位）都不变；YAML 头的分母 `{D1: 2, D2: 190, D3: 62, D5: 4}` 不变。

### 改动的任务行

- krepi/0.1/V01/T01（`:403`）：验收依赖列加 krepi/0.1/V01/T02 与 krepi/0.1/F02/T05（决定 11），并链接计划变更记录。两行都已 COMPLETE，推进队列不必重排（`scripts/check_krepi_stages.py` 对已 COMPLETE 的依赖不核位次）。D2 第 2 点“在两行都 COMPLETE 之后才开”一句不改：它是批 2 停止的依据，现在已满足，与依赖列一致。
- 核对后不改的任务行：krepi/0.1/V01/T02（`:404`）与 krepi/0.1/F02/T05（`:267`）已结案（TS-05）；krepi/0.1/F02/T02（`:265`）的依赖不变；krepi/0.1/V02/T01 起各精化行照 [批 1 中的计划变更](#krepi01v01t01-批-1-中的计划变更2026-11-23) 的读法，不改。

### 冻结分母与判定

开工记录的条目此后这样读，判定以本节为准：

- **基线。** 根、变异与生产代码读作 krepi@`d8cf185` 上的；开工记录所引 krepi 文档的行号按内容对应到 `d8cf185` 上的位置，开工记录写的 `852b53a` 上的数与“开工时的实测”是历史。批 3–6 要用的各处已换算：第 2 项 FV:2855 → :2901；第 3 项 FV:2849 → :2895；第 4 项 FV:1769–1772 → :1778–1781；第 7 项 F:93 → `formal.yml:105`（批 2 的 krepi #70 移动）；第 13 项 FV:2117–2121 → :2145–2149，fdt `specification.md:409` → :432（该行所引的契约范围随之为 “lines 151 to 187”）；第 13、14 项的到期句见下面一条。第 16–18 项已由批 1、2 完成，所引各处不再换算。
- **第 1 项与 D1 第 1 点。** 95 个根取 `d8cf185:verification/targets.json` 的 `start_from`：fdt 64 个，对 `852b53a` 第 23–31、36、49 位改名（`Pi5BootMemory` 的 8 个方法改为 `BootMemory` 的，`discover_pi5_boot_memory`、`validate_qemu_timers`、`from_pi5` 改为 `discover_boot_memory`、`validate_timers`、`from_boot_memory`），第 32–35、37–39 位名字不变、签名中的类型随描述值改变；page-tables 31 个不变。每个根 1 条精化定理，按 `d8cf185` 的签名写。
- **第 3 项（KD-241）。** page-tables 到达的 8 个 fdt 函数在 `d8cf185` 上与 `852b53a` 相同，读法不变。
- **第 8 项（更正）。** 算子与“只减不增”不变。冻结的粗计数 fdt `equality` 96、`logical` 92、`method` 14 是截断计数（原脚本在每个文件第一个 `#[cfg(test)]` 处截断，少计）；改正后 `852b53a` 上为 112、109、18（239 点），`d8cf185` 上为 111、104、18（233 点），page-tables 两个提交都是 46、54、6；照改正后的数读，见记录。
- **第 13 项与 D3 第 1 点。** 58 个登记变异是 FDP、PTP@`d8cf185` 的变异表（fdt 的 `pi5-size-off-by-one`、`pi5-image-on-tree-unchecked` 读作 `hand-over-size-off-by-one`、`hand-over-image-on-tree-unchecked`）；“`find` 与 `replace` 按 FDP、PTP 的变异表在 `852b53a` 的源码上写定”读作在 `d8cf185` 的源码上写定，[表 A](../progress/data/krepi-0.1/v01-t01-mutants.tsv) 的锚点只用来定位（开工记录没有限定改在哪里，本节也不加此约束）：`find` 一般取含锚点、在该文件中恰出现一次的一段；表 A `note` 一列注明比较在共用辅助函数中的 3 行（`direct-map-tables-off-by-one`、`assign-keeps-counter`、`find-available-touch-at-end`），登记 PR 可改在注记所说的共用处，在 PR 正文写明理由与连带受影响的调用者。
- **第 13、14 项所引的 krepi 文档。** FDC 的到期句读作 :957–958 与 :964（原 :922–923、:929），FV 读作 :964–966（原 :958–960）、:3459–3460（原 :3377–3378）与 :3828–3831（原 :3746–3749）；FV :24–26 与 PTC :923–924 不变。
- **第 15 项。** fdt 生产代码 4,105 行（原 3,983）、门收据中循环 49 个（原 47）；估计与上限不变，中途实测照原文。
- **第 7、17 项与停止条件 2。** 规则不变；按 `d8cf185` 读数的重推写在记录中，fdt 的证明 PR（批 4）合并后照第 17 项重推。
- **分母。** 在 `d8cf185` 上重算，都不变，不扩大：D1 2 个目标；D2 190（95 条精化陈述的登记加 95 条证明，fdt 64、page-tables 31）；D3 62（登记变异 58 个加人工规格变异 4 条）；D5 4 条路径行（`verification/open.json`@`d8cf185` 117 项，4 条都在）。关闭时 `statements.json` 中两个组件的条目为 184 条加 95 条，共 279 条。
- **停止条件 13 与“预算与批次”中“停止”一条。** 解除条件满足，本变更合并时本任务回到 IN PROGRESS；批次照批 1 中的计划变更的编号读：批 3 陈述 PR（`krau1`），批 4、5 证明 PR（`krau2`），批 6 登记 PR（关闭批）。剩余预算不变：krepi 5 个 PR（陈述 1、证明 ≤2、登记 1、改写 ≤1），完整门 2 次，陈述审查 3 轮。
- **发现。** 负责人 2026-11-25 的回答（记录“发现的处置”一节）四条都纳入（ABSORBED，本任务关闭时 RESOLVED），所改文件写进停止条件 10 的范围：KD-264 中 KD-211 未列的 4 行文档字符串（`verification/Krepi/Spec/Fdt/Witnesses.lean:38`、`:364`、`:1390`，`verification/Krepi/SpecTests/Fdt/Stp.lean:14`）由陈述 PR 改，其余随 KD-211（决定 7、第 13 项）；KD-265 由登记 PR 先为三处 Pi 5 行为补期望取自契约的回归测试，再删 `kernel/src/fdt/cpus/tests/before.rs`、`kernel/src/fdt/plan/tests/before.rs`、`kernel/src/fdt/tests/results/differential.rs` 与它们的模块声明（ADR-0022 决策 4 第 7 项，写进登记 PR 的交付；审查若把删除算作 TS-15 的无关改动而超过 20%，按停止条件停下问）；KD-266 使 D4 的写法清单加 W6（`Option<TimerInterrupts>` 三层写法的组合用例，期望 `translated`，共 6 项，任务行上限 ≤6），由登记 PR 加用例并同改 `xtask/src/formal/qualify.rs` 的冻结清单；KD-262 由登记 PR 改写 `verification/extraction.toml` 的过时注释。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行（IN PROGRESS）、krepi/0.1/V02/T00 与 krepi/0.1/V03/T00 两行、“下一步”第 2、3 项；第 4 项（krepi/0.1/V03/T00）删去：活动位为第 23、31、38 位，krepi/0.1/V03/T00 离开活动位（未开工，不记 BLOCKED）。
- [数据文件](../progress/data/krepi-0.1/README.md)：新增表 A 与目录中的一行。
- 开工记录末尾追加“续做前的计划变更（2026-11-24）”一节，只链接本节；YAML 头与原有正文不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖加 2 条，由 375 条到 377 条；`scripts/check_krepi_stages.py` 通过，依赖链深 15（护栏 9 的上限 19），跨里程碑移交最多仍为 3，BLOCKED 的任务由 1 个变为 0 个；PR 预算上限与完整门上限的合计不变。
- 核对后不改：0.1 阶段计划的里程碑表、依赖图（krepi/0.1/V01 与 krepi/0.1/F02 之间的边已有）与推进队列；kalyx 0.2、kosmo 0.1 页面所引的 krepi 位次；[krepi 交付计划](krepi.md)。

### 发现登记的改动

- KD-262、KD-264、KD-265、KD-266：照负责人的回答纳入，记 ABSORBED、移入“已处置”子表，建议归属一格写明由本任务的哪个 PR 承接（KD-262 的承接任务由“—”改为本任务）。
- KD-260、KD-261、KD-263：不纳入，照旧 OPEN、承接任务“—”：所改的是门的代码与 FV 的停止信号一段，本任务的门改动已在批 1、2 完成，其余各批不改这些处（停止条件 1、10）。
- KD-182 照负责人 2026-11-24 的决定，等本任务的关闭记录；KD-230 已由开工记录纳入，`d8cf185` 上未点名的是 6 个类型（`PsciConduit` 已列入 FDC :118），读法不变。两条的行都不改。

## krepi/0.1/V01/T01 批 4 之后的计划变更（2026-11-25）

2026-11-25（America/Los_Angeles）：krepi/0.1/V01/T01 批 4（fdt 证明 PR krepi #75，合并为 `162103f`）的门 45760316225 中资格作业超出 krepi/0.1/V00/T07 冻结的 L2，合成墙钟超过 3,600 s 的 80%（停止条件 4，触发检查第 9 行，KD-270），照开工记录第 17 项重推的 fdt 的 t 超过 1,440 s（停止条件 2），见 [停止记录](../progress/history/krepi/2026-11-25-v01-t01-limits-stop.md)。负责人同日以结构化问题定 OD-K32，选 (a)（推荐项）：在 krepi/0.1/V00 新建 S 级行，加进 krepi/0.1/V01/T01 的依赖、排在它的批 6 之前；同一变更照停止条件 2 把 fdt 的登记变异减到装得下的个数、源码变异先移出 `equality`，D3 的分母重写；该任务的预算不变。依据、新行的余量、个数与选法的推算见 [计划变更记录](../progress/history/krepi/2026-11-25-v01-t01-plan-change.md)，随之改的每一处见其附表 [`v00-t15-plan-change.tsv`](../progress/data/krepi-0.1/v00-t15-plan-change.tsv)。按 TS-06 登记于此；只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。新增 1 个任务行，改写 1 个任务行（`koine@6ef205bb:plans/krepi-0.1.md:404` 的验收依赖与 D3 前两点）；推进队列在第 31 位插入新行；krepi/0.1/V01/T01 的判据条数（6 条）、不含与预算不变；它的开工记录 YAML 头的分母 `{D1: 2, D2: 190, D3: 62, D5: 4}` 不改，D3 的现值以本节为准。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V00/T15 | 新增（负责人 2026-11-25 决定 OD-K32 (a)；停止条件 4 与触发检查第 9 行）；接收 KD-270 与 KD-269 | 缩短资格作业（`formal run`：资格部分与其后的 comparator 部分）的门秒数与合成墙钟，做法从三类候选中选定（comparator 部分移到自己的作业；心跳副本并行运行或移到另一作业；资格回归分到两个以上的作业）；改正心跳副本的插入位置；判据 6 条，D4 要求合成墙钟与每个作业的门秒数都 ≤2,450 s（以 `needs` 串接的作业按依赖链上门秒数之和计）；预算 S（krepi 1 个 PR，完整门 ≤2 次），依赖 krepi/0.1/V00/T05、krepi/0.1/V00/T07 |

### 偏离与读法

- **触发检查第 9 行的承担方式。** 该行列的是拆分分片或目标、评估开启复用读取，或按 krepi/0.1/V00/T07 D6 的冻结清单加入效率机制。新行的候选中，把 comparator 部分或心跳副本移到另一作业、把资格回归分到两个以上的作业，读作拆分分片（资格作业是 `verification/shards.json` 的 `qualification` 一项）；在同一作业内并行运行心跳副本不在该行所列之内，由负责人对 OD-K32 的回答（“心跳副本并行等由该行定”）放进候选，记为读法。
- **拆出的作业与合成墙钟。** 收据的合成墙钟是最慢作业的门秒数加合并（krepi `docs/formal-verification.md` 的 Shards and merge 一节@`162103f`），假定各作业并行。新行把 comparator 部分或心跳副本移到另一作业时，那个作业要用资格作业 `--keep` 留下的基础轮 stage，以 `needs` 接在资格作业之后时两段实际上仍串行，合成墙钟会少算。所以新行 D4 按最长依赖链上各作业门秒数之和加合并计。同理，触发检查第 9 行（“最慢分片与资格作业中较长者，加合并”）、[krepi 交付计划](krepi.md#门的运行与成本)“门的运行与成本”表中时限与预算一行与 krepi/0.1/V01/T01 开工记录停止条件 4 中的“资格作业”，在 krepi/0.1/V00/T15 合并之后读作资格作业与从它拆出的各作业，L2 对其中每个作业，以 `needs` 串接的作业在合成墙钟与 L3 中按依赖链之和计。
- **余量。** 新行 D4 的 2,450 s 只为 krepi/0.1/V01/T01 的批 6 留余量（page-tables 证明侧取开工记录第 15 项的上限 22,000 行，按 fdt 证明的增长比例），不为在它之前合并、也加证明的其他任务留；那些 PR 的门运行照触发检查第 9 行看合成墙钟。

### 改动的任务行

- krepi/0.1/V01/T01（`:404`）：验收依赖列末尾加 krepi/0.1/V00/T15，链接计划变更记录；D3 第 1 点改为页表逻辑的变异逐项登记（29 个）、fdt 只登记本变更选定的 11 个（fdt 契约入口表每行 1 个，链接表 A）；D3 第 2 点的括注加“fdt 的 `equality` 由同一计划变更移出”。判据条数、其余判据文字、不含与预算不变。
- 核对后不改的任务行：krepi/0.1/V00/T05、krepi/0.1/V00/T07、krepi/0.1/V00/T13 已结案（TS-05），新行改动它们交付的作业与金丝雀、校准中同源的部分，由新行的判据管；krepi/0.1/V02/T01 起的各精化行照 [批 1 中的计划变更](#krepi01v01t01-批-1-中的计划变更2026-11-23) 的读法，不改。

### 冻结分母与判定

krepi/0.1/V01/T01 开工记录的条目此后这样读，判定以本节为准：

- **基线。** krepi main `162103f`（批 4 的合并）；`0b78025..162103f` 只改 `verification/`，生产代码与批 5 的合并 `0b78025` 相同，表 A 的锚点在 `162103f` 上都恰出现一次。
- **第 13 项、D1 第 3 点与 D3 第 1 点。** 登记变异由 58 个改为 40 个：page-tables 照旧 29 个；fdt 只登记 11 个，即 `parse-depth-off-by-one`、`find-node-first-sibling`、`memory-ranges-off-by-one`、`hand-over-size-off-by-one`、`find-available-touch-at-end`、`cpus-repeated-id-accepted`、`translate-first-window`、`plan-boot-storage-off-by-one`、`available-ranges-past-reservation`、`span-contains-end-off-by-one`、`max-blob-size-off-by-one`。第 13 项的 `mutants`（29 + 29）读作 11 + 29；D1 第 3 点的“登记变异各 29 个”读作 fdt 11 个、page-tables 29 个；D3 第 1 点的“58 个登记变异”读作这 40 个。[表 A](../progress/data/krepi-0.1/v01-t01-mutants.tsv) 的其余 18 个 fdt 行，`note` 一格以“2026-11-25 计划变更移出登记”开头，不登记。登记 PR 定稿 FDP（第 13 项）时，Mutants 一节的个数与“每个入口行 1 到 3 个”一句照此改写（每行 1 个），不登记的 18 个移出变异表或写明不登记，由登记 PR 写定。照 TS-06，减少的这 18 项的去向是发现登记 KD-272（只登记）。选法与推算见记录。
- **第 8 项与 D3 第 2 点。** fdt 的源码变异只用 `logical` 与 `method`（`cargo xtask formal mutants fdt --operator logical --operator method`）；page-tables 照旧三个算子。krepi `162103f` 上 fdt 由 235 点（`equality` 113、`logical` 104、`method` 18）减为 122 点。停止条件 5 照旧适用于第 17 项的作业在临时分支上的那次运行：仍装不进 14,400 s 时下一个移出 `logical`，只剩 `method` 仍装不进即停止；这次移出的理由登记为 KD-271（停止条件 5 的“写明理由并登记发现”）。
- **第 17 项与停止条件 2。** 照第 17 项在批 4 之后的重推见停止记录；本变更按同一方法定个数（记录“个数”一节），fdt 不再有证明 PR，批 6 之前不再重推，源码变异一支也是：它在读法 2 下仍超 14,400 s 54 s，由临时分支上的实测与停止条件 5 处理（理由见记录“源码变异”一节）。t 的实测照第 7 项在登记 PR 的临时分支上，t > 1,440 s 时按停止条件 4。page-tables 不改：第 17 项与停止条件 2 只对 fdt，page-tables 还没有证明模块的构建读数，它的 t 照第 7 项实测（理由见记录）。
- **停止条件 2 末句与停止条件 4。** 不开的批 6 在 krepi/0.1/V00/T15 COMPLETE 之后开；停止条件 4 照旧适用于批 6、批 7 的门运行。
- **分母。** D1 2 个目标；D2 190；D3 44，即登记变异 40 个（fdt 11、page-tables 29）加人工规格变异 4 条（FDP、PTP 各 2 条，不变）；D5 4 条路径行。D3 缩小，不扩大。
- **状态与预算。** 本变更合并后，本任务的验收依赖 krepi/0.1/V00/T15 未 COMPLETE，按 TS-18 以依赖记 BLOCKED，不在活动位；它 COMPLETE 后回到 IN PROGRESS 与活动位，开批 6（page-tables 证明 PR，`krau2`），批 7 为登记 PR（关闭批）。剩余预算不变：krepi 2 个 PR、完整门 2 次、陈述审查 1 轮。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：
  - krepi/0.1/V00 一节的任务表中，krepi/0.1/V00/T15 一行排在 krepi/0.1/V00/T13 之后；该节导言、退出条件与里程碑行（成果列加“资格作业的提速”，关闭条件改为 13 个任务）。
  - “依赖”一节：krepi/0.1/V00 第一个节点的任务列表加 krepi/0.1/V00/T15；最长依赖链一句不改（链深仍为 15，该句写的是 2026-11-18 的 16 级与当时的链）。
  - 推进队列在第 31 位插入 krepi/0.1/V00/T15，原第 31–89 位各加一，共 90 项；队列导言加排序的一句；版本检查点表 `v0.1.0-dev.1` 的任务列加 krepi/0.1/V00/T15，改为 30 项，各检查点的位次列随之顺延（`v0.1.0-dev.1` 为 #1–#16、#21–#24、#26–#34、#38）。
- [0.1 状态](../progress/projects/krepi-0.1.md)：
  - krepi/0.1/V00 的里程碑行与 krepi/0.1/V00/T15 的状态行（PLANNED，在活动位）；本任务一行（以依赖记 BLOCKED）；原第 31 位起各处的“第 n 位”加一（任务行、“下一步”、OD-K08 一行与发现登记中的位次；“已决定”子表与“已处置”子表是当时的记录，不改）；krepi/0.1/V03/T00 的状态行改为不在活动位；“下一步”第 2–4 项为 krepi/0.1/V00/T15、本任务与 krepi/0.1/V02/T00，原第 4 项（krepi/0.1/V03/T00）删去。
  - OD-K32 由“待负责人决定”移入“已决定”子表；KD-269、KD-270 的承接任务改为 krepi/0.1/V00/T15，仍为 OPEN；新登记 KD-271、KD-272；KD-46 引用 krepi/0.1/V00/T04 任务行的 `:390` 顺延为 `:391`。
- [数据文件](../progress/data/krepi-0.1/README.md)：表 A 的 18 行 `note` 与目录中表 A 一行的“维护”一格；新增附表 `v00-t15-plan-change.tsv` 与它的一行。
- [任务边界规则](../docs/governance/task-scoping.md#读法表)：读法表 TS-07 第 5 项 krepi 一格的工具与门任务列表加 krepi/0.1/V00/T15。
- [目标全集](krepi-target-scope.md)：“证明工程与门”一行的 0.1 任务加 krepi/0.1/V00/T15。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的队列位次各加一（krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 为第 80、84、85 位）；[kosmo 0.1 阶段计划](kosmo-0.1.md) 外部输入表中 krepi/0.1/F01/T05、krepi/0.1/F06/T00、krepi/0.1/F05/T00 的位次改为第 90、84、77 位，表头的取值改为本次计划变更。ADR、提案、研究、历史记录与 kalyx 0.1 页面中的位次是当时的记录，不改。
- 开工记录末尾追加“批 4 之后的计划变更（2026-11-25）”一节：一句摘要（不写变更后的分母与个数）并链接本节；YAML 头与原有正文不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖加 3 条（krepi/0.1/V00/T15 依赖 krepi/0.1/V00/T05 与 krepi/0.1/V00/T07；krepi/0.1/V01/T01 依赖 krepi/0.1/V00/T15），由 377 条到 380 条；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 15（护栏 9 的上限 19），跨里程碑移交最多仍为 3，BLOCKED 仍为 1 个（本任务）；PR 预算上限合计加 1，完整门上限合计加 1。

### 发现登记的改动

- KD-269、KD-270：承接任务由“—”改为 krepi/0.1/V00/T15，仍为 OPEN，由它关闭时解决；建议归属一格不改（两条都写明由所选处置新建的 S 级行承接）。
- KD-271（新登记，OPEN，承接任务“—”）：fdt 的源码变异移出 `equality` 的理由与代价（停止条件 5）。
- KD-272（新登记，OPEN，承接任务“—”）：D3 第 1 点减少的 18 个 fdt 登记变异与它们不再检验的错误类别（TS-06 减少分母的去向）。

## krepi/0.1/V00/T15 扩大范围的计划变更（2026-11-26）

2026-11-26（America/Los_Angeles）：krepi/0.1/V00/T15 开工之前，负责人提出“减少 mutants 治标不治本……还是要拆分任务，或者把时长目标定成每个目标独立的”，同日以结构化问题定 OD-K33：门的方向选“一次改完”（非推荐项），V00/T15 扩为 M–L，一并做基础轮按组件分道、一个目标的登记变异分到多个作业与源码变异运行的范围，ADR 先合并，krepi/0.1/V01/T01 的批 6 等它完成；源码变异作业接在同一运行的资格作业之后、读同一运行的资格收据（推荐项）。规则写在 [ADR-0067](../docs/decisions/0067-krepi-gate-lanes-and-parts.md)（修订 ADR-0023、ADR-0064）；依据、预算的估计、恢复的变异与推算见 [计划变更记录](../progress/history/krepi/2026-11-26-v00-t15-plan-change.md)，随之改的每一处见其附表 [`v00-t15-scope-change.tsv`](../progress/data/krepi-0.1/v00-t15-scope-change.tsv)。按 TS-06 登记于此；只记录负责人决定，按 TS-03 不计入任何任务预算。没有新增或作废编号；改写 2 个任务行（`koine@79af30ef:plans/krepi-0.1.md:386` 与 `:404`，行数不变）；推进队列的位次与活动位不变；krepi/0.1/V01/T01 的判据条数（6 条）、验收依赖、不含与预算不变，它的开工记录 YAML 头的分母 `{D1: 2, D2: 190, D3: 62, D5: 4}` 不改，D3 的现值以本节为准。

### 读法

- **扩为 L 与触发检查。** 触发检查第 9 行（与第 5 行）的“在当前 V00 新建 S 级任务行”约束的是条件出现的那次工作新建的行：2026-11-25 已照第 9 行新建 krepi/0.1/V00/T15（S）；同一条件（KD-270）已有这一未关闭的行，本次不新建行（[证明开发规则](../docs/governance/proof-development.md#触发检查) 的导言）。本次是负责人以计划变更（TS-06）改写这一已有行的范围与预算（第 78 项）：扩入的门判定、硬门与收据结论规则的改动，按该行原“不含”一格的指向对应触发检查第 5 行，由 ADR-0067 定；预算按交付的规模取 L（[krepi 交付计划](krepi.md#任务行与执行)“预算”一条）。所以记为读法，不记偏离；这与 krepi/0.1/V01/T01 决定 2 记为偏离（[开工时的计划变更](#krepi01v01t01-开工时的计划变更2026-11-23)）不同：那次是把门的改动并入一个精化行，本行本来就是照第 9 行新建的门任务，同一条件已有这一未关闭的行。
- **完整门的计数。** krepi/0.1/V00/T15 的每个 PR 都改门输入，都在批准的 head 上跑完整门；计入上限的是 D6 所说本任务最后一个 krepi PR 的待合并 head 上的那次，与 main 前进之后为它的重跑；其余 PR 的门运行是合并证据（交付计划“完整门的计数”中“任务其余 PR 上的这类运行”一句）。这与 krepi/0.1/V01/T01 批 1 的门改动 PR 计 1 次不同：那次的判据点名了“批 1 的待合并 head 上门 VERIFIED”（开工记录第 16 项），本行的 D2–D4 没有点名中间 PR 的 head。
- **以后各行。** 规格行（krepi/0.1/V02/T00 至 krepi/0.1/V11/T00）与精化行（krepi/0.1/V02/T01 至 krepi/0.1/V11/T01）照 ADR-0067 决策 18 读：规格行在 `proof.md` 中估计每个目标的 t 与组件规模（含导入锥），定部分数与所在分道；精化行 D1 第 3 点按部分读；组合行（krepi/0.1/V06/T02）D2 的“合装在同一分片”与 D5 的“premises 簇所在分片”读作同道、目标单元在同一个部分作业中判定（ADR-0067 决策 5、18）。文字在各行开工时的计划变更中改写，同 [批 1 中的计划变更](#krepi01v01t01-批-1-中的计划变更2026-11-23) 对 ADR-0064 的做法。
- **新组件与分道。** krepi/0.1/V00/T15 合并之后，每个手写模块要恰属一个组件或资格作业、每个组件恰属一道（ADR-0067 决策 5，G-21 的 `formal check` 负例）。在它之前合入 main 的组件（如在活动位上的 krepi/0.1/V02/T00 先合并的对象表模块）由它的初始划分一并归道；之后新增的组件怎样登记进一道，由它的开工记录写定（决策 19 第 6、7 项），新组件的第一个 PR 照办。

### 改动的任务行

- krepi/0.1/V00/T15（`:386`）：交付物、判据（D1–D6 重写，仍为 6 条）、不含与预算改写，依赖不变（krepi/0.1/V00/T05、krepi/0.1/V00/T07）。保留 KD-269 的改正（原 D3，现 D5，文字不变）与 KD-270 的承接；原 D4 的 2,450 s 与它的推算移到 D6，作用于每个作业；原 D2 的“拆分前后结论相同”由 D2、D3 的负例与 G-45 第 4 项的测试代替；原 D5 的文档与同源测试分到 D2–D4 与 D6。预算由 S（krepi 1 个 PR，完整门 ≤2 次）改为 L（≤6 个 krepi PR，完整门 ≤3 次），待负责人确认（记录“预算”一节）。推进队列中的标题改为“门按分道与目标的部分运行、源码变异的范围与心跳副本的插入位置”。
- krepi/0.1/V01/T01（`:404`）：D1 第 3 点改为按部分（每个目标的登记变异分到 k ≤4 个部分，每个部分一份预算、≤1,800 s，一个目标各部分之和 ≤7,200 s）；D3 第 1 点改为两个目标各 29 个逐项登记、按 D1 第 3 点分到部分，链接记录；D3 第 2 点改为每个点恰跑一次、按算子或点的区间分次、fdt 的 `equality` 恢复。验收依赖、其余判据文字、不含与预算不变。
- 核对后不改的任务行：krepi/0.1/V00/T05、krepi/0.1/V00/T07、krepi/0.1/V00/T13 已结案（TS-05），新行改动它们交付的作业与金丝雀、校准中同源的部分，由新行的判据管；krepi/0.1/V00/T11 不改，G-52 的“同一分片”在 ADR-0067 之下读作同道、目标单元在同一个部分作业中判定（ADR-0067 决策 5，改变 G-52 的读法、条文不改），细节由它开工时写定；各规格行与精化行照上一节“以后各行”读，不改；krepi/0.1/V02/T03 不改，KD-275 由它开工时纳入或拒绝。

### 冻结分母与判定

krepi/0.1/V01/T01 开工记录的条目此后这样读，判定以本节为准；[批 4 之后的计划变更](#krepi01v01t01-批-4-之后的计划变更2026-11-25) 一节中第 8、13、17 项、D1 第 3 点、D3 第 1、2 点、停止条件 2、4 与分母的读法由本节取代，该节其余各条照旧。

- **基线。** krepi main `162103f` 照旧；表 A 的 58 个锚点在 `162103f` 上都恰出现一次（批 4 之后的计划变更一节）。门的新结构在 krepi/0.1/V00/T15 合并之后的 main 上，批 6 照旧在它 COMPLETE 之后开。
- **第 7 项与 D1 第 3、4 点（按部分）。**
  - t 读作每个部分的 t：该部分的种子构建（提取与构建）、目标单元（只在判定它的部分）与本部分全部登记变异的墙钟，即收据中该部分的 `seconds`，3 次 attempt 取最大；登记值的写法与 t > 1,440 s 时的处理照开工记录第 7 项原文，作用于每个部分（ADR-0067 决策 3）。
  - k 与分法：每个目标取装得下的最小 k（≤4，ADR-0067 决策 16 的加入规则；机制 1–3 已由批 2 加入），每个登记变异所属的部分写进 `targets.json`；先按 krepi/0.1/V00/T15 D3 在校准目标上的部分实测推算，以临时分支上的实测为准。
  - 临时分支上“把两个目标的 `budget` 临时设为分片上限 3,300 s”读作：每个部分的预算临时设为 3,300 s 与 ⌊7,200 / k⌋ s 中较小者（`formal check` 要求一个目标各部分之和 ≤7,200 s）；k = 4 时为 1,800 s，仍高于 t 的界限 1,440 s，在这里被截断即读作 t > 1,440 s。
  - “第 2、3 次 attempt 只逐个重跑资格作业与两个目标的分片作业”读作只逐个重跑各道与两个目标各部分的作业，不重跑资格作业：源码变异作业以 `needs` 接在资格作业之后，按 GitHub 的文档重跑一个作业会连同依赖它的作业一起重跑（外部文档，没有在本机核对），重跑资格作业就要重跑约 245 min 的源码变异作业。分片计划中资格作业一项取第 1 次 attempt 的收据，各道与各部分的项取 3 次 attempt 中 `seconds` 最大的一张。
  - D1 第 4 点的“目标所在分片”读作目标的每个部分的作业；登记 PR 按这次运行的收据同时改写资格作业与各道的项（两个目标转为正式后，各道要提取并构建它们）。
- **第 8 项与 D3 第 2 点。** fdt 的算子恢复为开工时冻结的三个（`equality`、`logical`、`method`，krepi `162103f` 上 235 点），page-tables 照旧三个（106 点）；“只减不增”照旧。“对冻结入口跑一次源码变异”读作每个点恰在一次运行中跑一次：按算子、单个算子装不下时按点的区间分次（ADR-0067 决策 11），每次 ≤14,400 s，各次的存活清单合并写入 `verification/mutants/<目标>.json`。各次都是第 7 项那次手动运行（第 1 次 attempt）中以 `needs` 接在资格作业之后、按算子或区间分成矩阵的源码变异作业，不另发起手动运行（决定 9 的授权只及这一次手动运行与它的三次 attempt；ADR-0067 决策 11 也把同一目标的各次限于同一次运行）。这一矩阵由 krepi/0.1/V00/T15 D4 交付：krepi `162103f` 上一次手动运行只接一个目标、只有一个源码变异作业，决定 9 的“同一次运行跑两个目标的源码变异”由此才做得到。
- **第 13 项与 D3 第 1 点。** 登记变异恢复为 58 个（fdt 29、page-tables 29）：表 A 中 2026-11-25 移出登记的 18 个 fdt 行恢复登记，`note` 一格以“2026-11-26 计划变更恢复登记”开头；批 4 之后的计划变更一节中“Mutants 一节的个数与‘每个入口行 1 到 3 个’一句照此改写（每行 1 个）”不再适用，FDP 的 Mutants 一节照开工时的写法定稿。登记 PR 另写每个目标的 k、每个变异所属的部分与每个部分的预算（ADR-0067 决策 8），`shards.json` 写资格作业、各道与各部分的项。
- **第 12 项与 D2 第 1 点。** krepi/0.1/V00/T15 合并之后，第 12 项“每个证明 PR 的门运行记下资格作业的秒数与 cgroup 峰值（停止条件 4）”读作记下资格作业、每道与每个部分的作业的门秒数与 cgroup 峰值；D2 第 1 点的“整次门运行（资格作业的基础轮）”读作各道的基础轮（ADR-0067 决策 6、7）：被导入的计划态目标由导入它的道提取，在该道构建、审计与重放，照旧不判定、不跑变异。
- **第 17 项与 D3 第 3 点。** 源码变异的手动作业照 krepi/0.1/V00/T15 的结构运行：以 `needs` 接在同一运行的资格作业之后、读同一运行的资格收据，不跑资格回归与全部组件的基础轮（ADR-0067 决策 10）。D3 第 3 点所引的机制清单读作 G-45 的 4 项，第 4 项由 krepi/0.1/V00/T15 交付，本任务在登记 PR 中照它的加入规则为两个目标定 k；“装进 `cargo xtask formal mutants` 的 14,400 s”读作每次运行装进。2026-11-24 停止记录与 2026-11-25 计划变更记录中源码变异的推算没有扣这类运行的前缀（KD-273），推算以本次记录为准。fdt 不再有证明 PR，批 6 之前不再重推（同批 4 之后的读法）。
- **停止条件 2。** 读作：G-45 的 4 项都已加入（k = 4）之后仍有一个部分的 t 超过 1,440 s，或按算子与点的区间分次之后仍有一次运行超过 14,400 s。page-tables 照第 7 项在临时分支上实测。
- **停止条件 4。** “第 7 项的 t > 1,440 s”读作任一部分的 t；“资格作业超出 L2 或 L4”在 krepi/0.1/V00/T15 合并之后读作资格作业、任一道或任一部分的作业超出（取代批 4 之后的读法中“资格作业与从它拆出的各作业”）；以 `needs` 串接的作业在合成墙钟与 L3 中按依赖链之和计（ADR-0067 决策 14）。
- **停止条件 5。** 运行装不进 14,400 s 时先照第 8 项按算子、再按点的区间分次，每个目标的源码变异作业至多 4 个（待负责人确认，记录“需负责人知悉”）；4 个作业仍装不进时，才照原文按点数从多到少移出算子，写明理由并登记发现，只剩 `method` 仍装不进即停止。没有这一上限，按点的区间可以一直分下去，停止条件 5 就不会触发，一次手动运行的 runner 时间也没有上界；4 个按推算够用：fdt 按算子分三次，`equality` 装不进时再分一次，page-tables 一次（记录“恢复的变异与算子”一节）。
- **分母。** D1 2 个目标；D2 190；D3 62，即登记变异 58 个（fdt 29、page-tables 29）加人工规格变异 4 条（FDP、PTP 各 2 条，不变）；D5 4 条路径行。D3 由 44 恢复为 62，是扩大分母（TS-06），随本变更经负责人批准，等于开工时冻结的值。
- **状态与预算。** 不变：本任务以依赖 krepi/0.1/V00/T15 记 BLOCKED，它 COMPLETE 后回到 IN PROGRESS 与活动位，开批 6（page-tables 证明 PR，`krau2`），批 7 为登记 PR（关闭批）；剩余预算 krepi 2 个 PR、完整门 2 次、陈述审查 1 轮。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：krepi/0.1/V00 一节的导言、里程碑表 V00 一行的成果列（“资格作业的提速”改为“门按分道与目标的部分运行”）与推进队列第 31 位的标题。队列导言中 krepi/0.1/V00/T15 一句、版本检查点表与“依赖”一节不改：依赖与位次都不变。
- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/V00/T15、krepi/0.1/V01/T01 与 krepi/0.1/V02/T03 三行（V02/T03 一行加“承接 KD-275”）；“下一步”第 2、3 项；“已决定”子表加 OD-K33，OD-K32 一行加注“部分由 OD-K33 修订”；发现登记（下一节）。
- [数据文件](../progress/data/krepi-0.1/README.md)：表 A 的 18 行 `note`，目录的导言与表 A 一行的“维护”一格；新增附表 `v00-t15-scope-change.tsv` 与它的一行。
- krepi/0.1/V01/T01 开工记录末尾追加“V00/T15 扩大范围的计划变更（2026-11-26）”一节：一句摘要（不写变更后的分母与个数）并链接本节；YAML 头与原有正文不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 随 ADR-0067 在同一 PR 改的规则页：[krepi 交付计划](krepi.md#门的运行与成本)“门的运行与成本”表中时限与预算、工作进程与副本两行与“证明的校验阶梯”中“每次门运行”一条；[证明开发规则](../docs/governance/proof-development.md#触发检查) 的触发检查第 9 行；ADR-0023 与 ADR-0064 页首的“后续变更”。
- 依赖与预算：验收依赖不变（380 条）；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 15（护栏 9 的上限 19），跨里程碑移交最多仍为 3（krepi/0.1/V00/T15 的“不含”只点名 krepi/0.1/V00 的任务、目标全集条目与发现登记），BLOCKED 仍为 1 个（krepi/0.1/V01/T01）；PR 预算上限合计加 5，完整门上限合计加 1。
- 核对后不改：读法表 TS-07 第 5 项 krepi 一格（krepi/0.1/V00/T15 已在工具与门任务的列表中，依据 OD-K32 不变）；目标全集“证明工程与门”一行（分道与部分属其中的“分片门、收据合并”，已列 krepi/0.1/V00/T15）；kalyx 0.2、kosmo 0.1 页面所引的 krepi 位次（不变）。

### 发现登记的改动

- KD-271、KD-272：由本变更恢复，记 RESOLVED，移入“已处置”子表，处置写在建议归属一格；承接任务一列不改（“—”）。
- KD-273（新登记，RESOLVED，“已处置”子表）：2026-11-24 停止记录与 2026-11-25 计划变更记录的源码变异推算没有扣 `formal mutants` 的前缀；由本变更改正推算，前缀由 ADR-0067 决策 10 去掉、krepi/0.1/V00/T15 D4 交付。
- KD-274（新登记，OPEN，承接任务 krepi/0.1/V00/T15）：资格作业的提取余量 E 固定 600 s，约 9–14 个目标时用完；由 krepi/0.1/V00/T15 按道计，它关闭时解决。
- KD-275（新登记，OPEN，承接任务 krepi/0.1/V02/T03）：分道仍随本组件与导入锥增长，每道另有约 220 s 起的库重放；由 krepi/0.1/V02/T03 的计划复核复核。
- KD-269、KD-270：照旧 OPEN，承接任务 krepi/0.1/V00/T15。

## krepi/0.1/V00/T15 批 1 中的计划变更（2026-11-26）

2026-11-26（America/Los_Angeles）：krepi/0.1/V00/T15 批 1 的 krepi PR 1（krepi #76）在 head `34c3963` 上，快速线 `cargo xtask check` 作业跑到 17 min 13 s 时在作业时限 17 min 处取消（测试与之后的 QEMU 启动套件都已打印通过，0.02 s 后到时限），required 的 `cargo xtask check` 与 `check summary` 因此失败。这是发现登记 KD-267 所述的情形，负责人第 57 项定为真超时时再问。负责人同日以结构化问题选“临时调时限”（第 87 项，非推荐项；推荐的是照 KD-267 另立 S 级提速行；未选：先看重跑），见 [计划变更记录](../progress/history/krepi/2026-11-26-v00-t15-check-limit-plan-change.md)。

### 改动的任务行

- krepi/0.1/V00/T15（`:386`）：交付物末尾加 KD-267 的临时处置：krepi `.github/workflows/check.yml` 中 `cargo xtask check` 作业的 `timeout-minutes` 由 17 改为 19、它的 `deadline.sh` 截止由 12 min 改为 14 min（仍在拉镜像的 3 min 之后、作业时限前 2 min，照 krepi `xtask/src/check/ci.rs` 的截止规则），`check summary` 的 `timeout-minutes` 由 3 改为 1，krepi `docs/conventions/testing.md` 中对应的一句随改；PR 线的最长链仍为 20 min（`ci.rs` 的 `PULL_REQUEST_LIMIT`），全量线的 60 min 不变。判据、分母、不含（快速线的提速仍不含，KD-267）、依赖与预算不变。

### 读法

- **判定。** 这一项不另设判据，不进 D1–D6 的分母：由批 1 的 PR 1 交付，判定是 PR 1 的待合并 head 与合并后 main 的推送运行中，required 的 `cargo xtask check` 与 `check summary` 在新时限下通过；作业时长写进批 1 记录。
- **规模。** 工作流不设规模上限（开工记录“预算与批次”中的“规模上限”一条），这一项不计入批 1 的生产行。
- **范围。** 改的是 krepi 快速线的 CI 配置，不是门的工作流（`formal*`），不改门的判定、收据与 required 检查的集合；TS-15 的无关改动比例照常在批 1 记录中报告。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/V00/T15 一行加本变更记录的链接；“下一步”第 2 项；发现登记 KD-267 的建议归属一格加第 87 项的临时处置，状态 OPEN 与承接任务“—”不变（快速线的提速仍待另立任务行）。
- krepi/0.1/V00/T15 [开工记录](../progress/history/krepi/2026-11-26-v00-t15-start.md) 末尾追加“V00/T15 批 1 中的计划变更（2026-11-26）”一节：一句摘要并链接本节；YAML 头与原有正文不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖、依赖链深（15）、跨里程碑移交（最多 3）、BLOCKED（1 个）、PR 与完整门的上限合计都不变。

## 新增 krepi/0.1/F00/T09：快速线的作业拆分（2026-11-27）

2026-11-27（America/Los_Angeles）：krepi/0.1/V00/T15 关闭之后，快速线 `cargo xtask check` 作业在 19 min 的临时时限下只余约 2 min（main `d6d66bd` 上 17 min 07 s，KD-267）。负责人第 102 项定在下一窗口开头经计划变更另立提速行；同日以结构化问题定 OD-K34（第 108–116 项）：QEMU 启动套件与形式化一步各移成 check 工作流中的单独作业，撤销临时时限（`cargo xtask check` 作业与形式化作业各 17 min，QEMU 启动套件作业 10 min，`check summary` 3 min），判据读数为本行改动的作业低于时限的 80%，编号 krepi/0.1/F00/T09，排在 krepi/0.1/V01/T01 之前，另写 [ADR-0068](../docs/decisions/0068-krepi-fast-line-jobs.md) 改变 ADR-0023 G-47、G-51 的读法，预算 M（≤2 个 krepi PR），审完后由协调会话合并。依据、时长分析与估计见 [计划变更记录](../progress/history/krepi/2026-11-27-f00-t09-plan-change.md)，随之改的每一处见它的附表。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/F00/T09 | 新增（负责人 2026-11-27 决定 OD-K34；TS-16，KD-267） | krepi `check.yml`（PR 线与 main 线）中 QEMU 启动套件与形式化一步各移到单独作业，`check summary` 等待它们；只运行指定分道的 check 选项与收据；`ci.rs` 的规则与测试；撤销 krepi/0.1/V00/T15 批 1 的临时时限（`cargo xtask check` 作业与形式化作业各 17 min，QEMU 启动套件作业 10 min，`check summary` 3 min）；判据 5 条，D4 要求每个 PR 的待合并 head 与合并后 main 的推送运行上，本行改动的三个作业低于各自时限的 80%；预算 M（≤2 个 krepi PR），依赖 krepi/0.1/F00/T06、krepi/0.1/V00/T15 |

### 偏离与读法

- **G-47、G-51。** 按 ADR-0068 决策 2、3 读（第 115 项）：PR 线与 main 线的一次运行，只在形式化作业的收据中形式化一步为 passed、且 `check summary` 成功时算通过；只运行指定分道的 check 不是 `--skip-formal`。G-47 的四条命令中只有 `formal check` 与 `formal vectors` 移进 check 工作流的形式化作业，`formal guard` 与 `formal fast` 照旧在 `formal` 工作流；[krepi 交付计划](krepi.md#门的运行与成本)“分层”一行随之改写。完整线、夜间线与 `cache` 工作流照原读法（决策 5）。
- **已结案的任务行。** krepi/0.1/F00/T06 D1（三道并行）、D2（快速线跑 `cargo xtask check` 加 QEMU 套件）与 D3（快速线的阻塞作业 ≤20 min）照旧成立：本机的 check 照旧三道并行，PR 线照旧运行两者，D3 的 20 min 照 ADR-0068 决策 3 按最长链读。krepi/0.1/V00/T05 D2、D4 的“`--skip-formal` 记 NOT_RUN、CI 不接受”照决策 2 读。三行都已结案（TS-05），不改写。
- **80% 的读数与 KD-47。** 新行 D4 的 80% 是负责人第 110 项为本行定的判据读数（所选选项的说明写的是“check 作业与新作业”，提问原文见 owner-answers 的“补记”），只对本行改动的三个作业、本行的 PR 与合并后的 main；`image` 与 `suite` 本行不改，时长只记录。作业超过 80% 时摘要怎样标出仍照 KD-47，形式化一步与 QEMU 启动套件内部的提速登记为 KD-280，新行的“不含”分别指向它们。
- **预算 M。** TS-16 写的是新建 S 级行；负责人第 113 项选 M，≤2 个 krepi PR（非推荐项），是负责人定的偏离。
- **时限。** 第 109 项原文是 check 作业 17 min、截止 12 min、`check summary` 3 min、新作业 10 min；它与第 108 项同问，第 108 项的推荐项只有一个新作业（提问原文见 owner-answers 的“补记”）。两者都移之后，第 114 项定形式化作业 17 min、QEMU 启动套件作业 10 min，各作业命令的截止照 `ci.rs` 的截止规则（作业时限前 1–2 min，拉镜像的作业另扣 3 min）；PR 2 之后 `cargo xtask check` 作业不再拉镜像，它的截止随之后移，不再是 12 min。

### 改动的任务行

无。核对后不改的：krepi/0.1/F00/T06、krepi/0.1/V00/T05、krepi/0.1/V00/T15 已结案（TS-05），新行改动它们交付的作业与时限，由新行的判据管；krepi/0.1/V01/T01 的验收依赖不加新行（负责人第 111 项只定排位）。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：krepi/0.1/F00 一节的任务表中，krepi/0.1/F00/T09 一行排在 krepi/0.1/F00/T05 之后；该节导言、退出条件与里程碑行（成果列加“快速线的作业拆分”，关闭条件改为 10 个任务）；推进队列在第 32 位插入 krepi/0.1/F00/T09，原第 32–90 位各加一，共 91 项，队列导言加排序的一句；版本检查点表 `v0.1.0-dev.1` 的任务列改为 `krepi/0.1/F00/T00`–`krepi/0.1/F00/T09`，31 项，各检查点的位次列随之顺延。“依赖”一节不改：图只画里程碑间的主要依赖；新行依赖的 krepi/0.1/V00/T15 已 COMPLETE，与新行同属 `v0.1.0-dev.1`。
- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/F00 的里程碑行与 krepi/0.1/F00/T09 的状态行（PLANNED，在活动位）；原第 32 位起各处的“第 n 位”加一（任务行、“下一步”、OD-K08 一行与发现登记 KD-142、KD-171、KD-184 中的位次；“已决定”与“已处置”子表是当时的记录，不改）；krepi/0.1/V02/T00 改为不在活动位，krepi/0.1/V03/T00 一行括注中已关闭的 krepi/0.1/V00/T15 改为当前的活动位；“下一步”的 KD-267 一段，第 2、3 项为新行与 krepi/0.1/V01/T01，原第 3 项（krepi/0.1/V02/T00）删去；“已决定”子表加 OD-K34；发现登记新登 KD-280；OPEN 的发现登记中引用本计划第 232 行起的行号各加一（KD-46、KD-51、KD-59、KD-97、KD-107、KD-113、KD-131、KD-132、KD-141、KD-147、KD-149、KD-151、KD-153、KD-157、KD-158、KD-159、KD-171），已处置的各行与其他项目页面中已吸收的行不改。
- [ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) 页首“后续变更”一条加 ADR-0068 的注记。
- [数据文件](../progress/data/krepi-0.1/README.md)：新增附表 `f00-t09-plan-change.tsv` 与它的一行。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的队列位次各加一（krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 为第 81、85、86 位）；[kosmo 0.1 阶段计划](kosmo-0.1.md) 外部输入表的取值一句与 krepi/0.1/F01/T05、krepi/0.1/F06/T00、krepi/0.1/F05/T00 的位次（第 91、85、78 位）。
- [krepi 交付计划](krepi.md#门的运行与成本)：“门的运行与成本”表的“分层”一行写明 G-47 的四条命令分在两个工作流、20 min 按 check 工作流沿 `needs` 的最长链计（ADR-0068 决策 3），“交付任务”列加 krepi/0.1/F00/T09。
- 不适用的类：适用范围（新行不引用共用判据 CT、XG、OP、SR；读法表 TS-07 第 5 项 krepi 一格只列 V 任务）；落点（[目标全集](krepi-target-scope.md) 中工程基座的需求按里程碑 krepi/0.1/F00 引用）；预算（krepi 没有预算表）。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖加 2 条（krepi/0.1/F00/T09 依赖 krepi/0.1/F00/T06 与 krepi/0.1/V00/T15）；依赖链深、跨里程碑移交与 BLOCKED 见计划变更记录“核对”一节；PR 预算上限合计加 2（行内写 ≤2，照交付计划“预算”一条以行内为准）；新行不是形式化任务，不设完整门上限。

### 发现登记的改动

- KD-267：承接任务由“—”改为 krepi/0.1/F00/T09，仍为 OPEN，由它关闭时解决；建议归属一格加 OD-K34。
- KD-280（新登记，OPEN，承接任务“—”）：形式化一步与 QEMU 启动套件内部的耗时，新行只移作业、不改它们；作业超过时限的 80% 时经计划变更另立行。

## krepi/0.1/V01/T01 批 6 中的计划变更（2026-11-27）

2026-11-27（America/Los_Angeles）：krepi/0.1/V01/T01 批 6（page-tables 的证明 PR，证明作者 `krau2`）在开 PR 之前按停止条件 8 停下：`KernelMap` 与 `DirectMap` 照原文不成立，`check_leaf`（krepi `d6d66bd` 的 `kernel/src/page_tables/boot.rs:139–144`）在 `used > N` 时溢出，属实现缺陷；处置要第 2 个改写 PR，又触停止条件 9，见 [停止记录](../progress/history/krepi/2026-11-27-v01-t01-stop.md)。负责人在证明会话中选 (a)，改写 `check_leaf` 与 `MapCheck`、从 0 数新表，陈述不改；又定改写范围的读法（协调会话第 120 项）。依据见 [计划变更记录](../progress/history/krepi/2026-11-27-v01-t01-plan-change.md)。

### 改动的任务行

- krepi/0.1/V01/T01（`:405`）：预算由 ≤7 PR（改写 ≤1）改为 ≤8 PR（改写 ≤2），链接计划变更记录；D6 第 1 点的“单独 1 个 PR（不是证明 PR）”改为“每个停止点的改写单独 1 个 PR（不是证明 PR，ADR-0022 决策 4 第 3 项）”。判据条数、其余判据文字、分母、不含、验收依赖、完整门与陈述审查的次数不变。

### 偏离与读法

- **改写的范围（负责人第 120 项）。** ADR-0022 决策 4 第 2 项只许改开工记录冻结的函数清单中的函数体，并要求数据表示不变。本次改写在 krepi `kernel/src/page_tables/boot.rs`、`boot/layout.rs`、`boot/direct.rs` 中改 `check_leaf`、`write_phase`、`check_layout`、`check_usable` 的函数体与私有类型 `MapCheck`（计数从 0 起；`MapCheck::new` 去掉参数，负责人第 122 项）。读作：冻结的函数清单含 `kernel_map`、`direct_map` 的内部函数；数据表示不变指契约与规格中的类型不变（`MapCheck` 两处都没有）。31 个根与 `check_leaf`、`write_phase` 的签名、错误类型、陈述与规格不变。只适用于这一次改写。
- **批号。** 照批 4 的先例（[批 4 的决策记录](../progress/history/krepi/2026-11-25-v01-t01-decision.md)“批号”一条）：
  - 改写取下一个批号，批 7 为改写 PR，合并在批 6 之前；原定为批 7 的登记 PR（关闭批）改为批 8。开工记录“预算与批次”中批 5 的说法（登记 PR 为关闭批）照此按批 8 读；已合并的文字中把登记 PR 叫“批 7”的各处（本页 krepi/0.1/V01/T01 批 4 之后的计划变更与 krepi/0.1/V00/T15 扩大范围的计划变更两节，[批 5 记录](../progress/history/krepi/2026-11-25-v01-t01-batch5.md)、[批 4 的停止记录（停止条件 4）](../progress/history/krepi/2026-11-25-v01-t01-limits-stop.md)、批 4 的决策记录与 [V00/T15 的关闭记录](../progress/history/krepi/2026-11-27-v00-t15-close.md)）都读作批 8，原文不改。
  - 偏离：[文档元数据](../docs/governance/metadata.md#历史记录)写“批号决定先后”，批 7 先于批 6 合并，同批 5 先于批 4 合并的先例；批号按开出的次序取，记录按合并的次序写。
  - 两份后续记录的判据行：批 7 的批次记录写“本批未勾选（第 7 次）”；批 6 的证明 PR 合并之后写批次记录（不另写停止记录），D2 到 190/190 即照开工记录勾 D2。
  - TS-07 第 2 项：按合并次序，批 6 的本停止记录与批 7 的改写都不推进判据，接着的批 6 证明 PR 推进 D2，所以不会连续两批既不勾选也不推进（同批 4 停止记录“批号”一条的推理）。
  - “一份记录合并后再开下一批”照合并次序读：本 PR 合并后开批 7 的改写 PR，批 7 的记录合并后再开批 6 的证明 PR。
- **停止条件 9。** 读作：需要第 3 个门改动 PR、第 3 个证明 PR、第 3 个改写 PR 或第 9 个 krepi PR，或第 5 次计入的完整门时停止。第 9 个 krepi PR 超出 L 的上限 8。
- **状态（负责人第 121 项）。** 停止记录与本变更同一 PR 合并，停止的解除条件（处置选定；补名额的计划变更合并）在合并时满足，状态行仍为 IN PROGRESS，不经 BLOCKED。这偏离 TS-07 的原文（停止时把任务记为 BLOCKED）与 `koine-record` 第 18 步，由负责人定；活动位不变（停止记录“状态与活动位”）。
- **“单独 1 个 PR”。** [krepi 交付计划](krepi.md#任务行与执行)“缺陷与重设计通道”一条 (b) 的“单独 1 个 PR”照 ADR-0022 决策 4 第 3 项读作每个停止点 1 个，同改写后的 D6 第 1 点；该条原文不改。

### 冻结分母与判定

分母不变：D1 2 个目标；D2 190；D3 62；D5 4 条路径行。第 13 项、D1–D5 的冻结判定不变；D6 的改写 PR 照 ADR-0022 决策 4 与批 6 停止记录“(a) 一个 D6 改写 PR”一节的规则。剩余预算：krepi 3 个 PR（改写 1 为批 7，证明 1 为批 6，登记 1 为批 8），完整门 2 次，陈述审查 1 轮。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/V01/T01 一行（PR 5/8，下一批为批 7 改写 PR，之后批 6，登记 PR 为批 8，链接停止记录与计划变更记录）与“下一步”第 3 项。
- krepi/0.1/V01/T01 [开工记录](../progress/history/krepi/2026-11-23-v01-t01-start.md) 末尾追加“批 6 中的计划变更（2026-11-27）”一节：一句摘要并链接本节；YAML 头与原有正文不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖、依赖链深、跨里程碑移交、BLOCKED 与推进队列都不变；PR 预算上限合计加 1，完整门上限合计不变。

### 发现登记的改动

无：通道 (b) 的改写由 V 任务自己做，不登记（交付计划“缺陷与重设计通道”一条）。

## krepi/0.1/F00/T09 开工时的计划变更（2026-11-27）

2026-11-27（America/Los_Angeles；回答的时刻为 UTC 的 11-28）：krepi/0.1/F00/T09 的开工记录核对时查出，PR 2 把形式化一步移到单独作业之后，`release` 工作流（krepi `.github/workflows/release.yml:87–95`@`6b0e9fd`）与 `cargo xtask release-assets` 取的 check 收据中形式化一步记为 `not run`，形式化作业自己的收据不进 release 资产，只保留 90 天。负责人第 130 项选“计划变更，并入 PR 2”（非推荐项；推荐的是登记发现、本任务不改）：把 `release` 工作流与 `cargo xtask release-assets` 加进本行，PR 2 让 release 资产一并带上形式化作业的收据；仍为 2 个 krepi PR，PR 2 的规模上限调高（[开工记录](../progress/history/krepi/2026-11-27-f00-t09-start.md#开工时的决定负责人-2026-11-27)第 5 项）。回答的时刻为 2026-11-28T04:5xZ。按 TS-06 登记于此。变更与开工记录在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 的 krepi 一格）；只记录负责人决定，按 TS-03 不计入任何任务预算。只改 1 个任务行（`koine@8977aa64:plans/krepi-0.1.md:232`，行数不变），它由本次开工，分母按改写后的任务行冻结；判据条数（5 条）、依赖列、不含列与推进队列的位次（第 32 位）都不变，没有新增或作废编号。D2 新加一点的措辞与 1 个负例由执行者按第 130 项写，写法同本行 D2 其余各点；分母 6 → 7 随本变更由第 130 项批准，PR 照第 89 项由协调会话合并。

### 改动的任务行

krepi/0.1/F00/T09（`koine@8977aa64:plans/krepi-0.1.md:232`）只改下列三处，判据原有的文字不改：

- 交付物：“已知失败台账所读的收据；”之后加“`release` 工作流（`.github/workflows/release.yml`）与 `cargo xtask release-assets` 一并取形式化作业的收据，放进 release 资产（负责人第 130 项）”，并链接本节。
- D2：第 4 点（已知失败台账）之后加一点：“`release` 工作流取同一运行的形式化作业收据，`cargo xtask release-assets` 核对它的形式化一步为 passed，与 check 收据一起放进 release 资产与 `SHA256SUMS`；`docs/conventions/testing.md` 的 release 一段随改（1 个负例：形式化作业收据的形式化一步不为 passed 时 `release-assets` 失败；负责人第 130 项）”。
- 预算：“PR 2 移形式化一步”改为“PR 2 移形式化一步并让 release 资产带上它的收据”，出处加第 130 项；PR 个数不变。
- 核对后不改：不含列（`release` 工作流只取快速线 check 运行的制品，不运行 check，完整线、夜间线与 `cache` 工作流照旧）、验收依赖与推进队列第 32 位。

### 冻结分母与判定

D2 的计数由 6 变为 7（新加的 1 个负例），在开工记录中冻结为 `{D1: 1, D2: 7, D4: 4}`；开工记录与本变更同一个 PR 合并，这不是冻结之后扩大分母（TS-06）。判定照开工记录：新加的负例在 PR 2 待合并 head 的 `cargo xtask check` 作业 `test` 步中通过，release 的做法见开工记录执行者写定第 8 项。PR 2 的规模上限由合计 900 行调为 1,050 行，按类别的上限见开工记录“预算与批次”。

### 任务行以外的文字

- [ADR-0068](../docs/decisions/0068-krepi-fast-line-jobs.md) 不改：它没有写 release。决策 2 说形式化作业的收据单独不作证据；release 资产带上它时，`release-assets` 仍核对整个运行为 success（`check summary` 等待形式化作业），与该决策“同一运行”的读法一致。krepi/0.1/F00/T06 D4 的“关闭收据及其绑定的镜像以 release asset 长期保存”在 PR 2 之后由此仍含形式化一步。
- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行与“下一步”第 2 项随开工改写，链接本节；“已决定”子表登 OD-K36。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：验收依赖不变；PR 预算上限的合计不变；`scripts/check_krepi_stages.py` 通过，check-docs 报告的依赖链深仍为 15。
- 核对后不改：[krepi 交付计划](krepi.md#门的运行与成本)“门的运行与成本”表中“制品与缓存”一行（关闭收据与其绑定的镜像以 release asset 长期保存），PR 2 之后照旧成立；ADR-0068“后果与取舍”说读收据的地方是“已知失败台账、运行记录”，实际是已知失败台账与 `release`（运行记录不读制品），ADR 不追改，这一句按开工记录执行者写定第 4、8 项读。

## krepi/0.1/V01/T01 批 8 中的计划变更（2026-11-28）

2026-11-28（America/Los_Angeles；以下时间为 UTC）：krepi/0.1/V01/T01 批 8（登记 PR krepi #83，head `b420082`，未合并）的测量运行 46126482939 中，fdt `logical` 的 103 个源码变异有 1 个（`kernel/src/fdt/cpus.rs:144:55`）生成定义建不起来，门判它 inconclusive，该次 REJECTED、不写存活清单，D3 第 2 点在 fdt 上缺 `logical`；改门不是本任务判据的一部分，按 TS-07 第 5 项停止，见 [停止记录](../progress/history/krepi/2026-11-28-v01-t01-stop.md)。负责人同日定 OD-K37：停止，先改门再重跑（第 140 项）；新建 M 级行 krepi/0.1/V00/T16，源码变异的这类变异计数，登记变异的同类情形写出专门原因的结论（第 141 项）；新行插在推进队列第 33 位，作本任务的验收依赖（第 142 项）；另把本任务的 krepi PR 上限由 8 改为 9，第 9 个为只改文档字符串的证明侧 PR（第 133 项）。依据与新行判据的拟法见 [计划变更记录](../progress/history/krepi/2026-11-28-v01-t01-plan-change.md)，随之改的每一处见其附表 [`v00-t16-plan-change.tsv`](../progress/data/krepi-0.1/v00-t16-plan-change.tsv)。按 TS-06 登记于此；只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。新增 1 个任务行，改写 1 个任务行（`koine@8977aa64:plans/krepi-0.1.md:406` 的验收依赖与预算）；推进队列在第 33 位插入新行；本任务的判据条数（6 条）、判据文字、分母、不含、完整门与陈述审查的次数不变，开工记录 YAML 头的分母 `{D1: 2, D2: 190, D3: 62, D5: 4}` 不改。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| krepi/0.1/V00/T16 | 新增（负责人 2026-11-28 决定 OD-K37，第 140–142 项；TS-07 第 5 项，触发检查第 5 行）；接收 KD-281 | krepi `xtask/src/formal/` 中变异的判定：源码变异中提取不完整或生成定义在证明模块之外建不起来的不判定、计数，在存活清单与收据中逐个列出点位与原因，不使运行失败；登记变异的同类情形写出专门原因的结论；清单与收据的 `schema`、`formal check`、`formal merge` 与 `formal-calibration.yml` 的同源部分及 FV 的三节随改；判据 5 条；预算 M（≤2 个 krepi PR，完整门 ≤2 次），依赖 krepi/0.1/V00/T15 |

### 偏离与读法

- **新行的规模（第 141 项）。** TS-16 与触发检查第 5 行写新建 S 级行；负责人第 140 项先定 S 级，第 141 项改为 M、连登记变异一起改（非推荐项），是负责人定的偏离，同 krepi/0.1/F00/T09（第 113 项）。起草之后负责人另以结构化问题确认第 145–148 项（都取推荐项）：≤9 个 PR 记为偏离、规模仍写 L；新行 D3 的登记变异专门结论照旧使运行失败；两个目标的源码变异全部重跑；ADR 随新行的开工记录写。
- **新行与 krepi/0.1/V00/T15 的“不含”。** 该行的“不含”把“ADR-0067 之外的门判定、硬门与收据结论规则的改动”交触发检查第 5 行；它已结案（TS-05），新行就是按第 5 行另立的行。新行改的是 ADR-0023 G-37、G-38 与 ADR-0067 决策 11 所写的判定；照负责人第 148 项，新行开工时写负责人 ADR 修订这几处的读法，与开工记录同一个 PR（同 krepi/0.1/V01/T02 与 ADR-0063 的先例）；本变更不改 ADR。新行“不含”第一项（各目标的重测、重跑与存活者分类，登记变异的增删与改写）照 krepi/0.1/V00/T15 的先例不点名任务：它们是各精化行自身的判据，不是移交（护栏 2）。
- **登记变异的结论（新行 D3）。** 第 141 项的“登记变异的同类情形一并处理”读作：给它一条写明原因的专门结论，它不是 `VERIFIED`，照旧使运行失败；本任务 D3 第 1 点“结果不确定的变异按门失败计”不变（负责人第 146 项确认）。
- **预算超出 L 的上限（第 133 项）。** 本任务的上限由 8 改为 9 个 krepi PR，超出 TS-03 与 [krepi 交付计划](krepi.md#任务行与执行)“预算”一条中 L 的上限 8（不允许 XL，XL 须先拆分）。负责人第 133 项选加第 9 个 PR（非推荐项），第 9 个只改 `verification/Krepi/Proofs/` 下已证定理的文档字符串，不拆任务，是负责人定的偏离（第 145 项确认）；规模仍写 L。
- **第 9 个 PR。** 照 D6 第 2 点由证明作者 `krau2` 写，带 `proof`、`ai-proof`，不改陈述，陈述哈希不变；改的是门输入，门的运行是合并证据，不计完整门（交付计划“完整门的计数”）。开工记录决定 7 已把 KD-220 的文档字符串部分放进本任务，只是登记 PR 受 guard 的 `no-sources-with-proofs-or-statements` 所限做不了，所以不改判据。
- **批号。** 批 8 是登记 PR（#83），不再是关闭批；批 9 是只改文档字符串的证明侧 PR，为关闭批。停止记录是批 8 中的记录，不另开批号；批 8 的批次记录在 #83 合并后写，照合并时的结果写判据行。开工记录“预算与批次”与已合并文字中把登记 PR 叫关闭批的各处（本页 krepi/0.1/V01/T01 批 6 中的计划变更一节、[批 6 的停止记录](../progress/history/krepi/2026-11-27-v01-t01-stop.md)、[批 7 记录](../progress/history/krepi/2026-11-27-v01-t01-batch7.md)）都照此读，原文不改。TS-07 第 2 项：按合并次序，批 7（未勾选）之后是批 6（勾 D2），之后是本停止记录，不是连续两批既不勾选也不推进。
- **停止条件 9。** 读作：需要第 3 个门改动 PR、第 3 个改写 PR，或第 3 个证明 PR、第 9 个 krepi PR 而不是第 133 项所定的那一个（只改 `verification/Krepi/Proofs/` 下文档字符串），或第 10 个 krepi PR、第 5 次计入的完整门时停止。第 9 个 krepi PR 与第 3 个证明 PR 只许这一个。
- **重测与重跑。** 新行合并后，#83 合入新的 main，门的输入已变。照开工记录第 7 项末条，在新的临时分支上重测，在同一次手动运行中同时：（1）重测两个目标的两部分（3 次 attempt；不跑源码变异的 attempt 可以整次重跑）；（2）重跑两个目标的全部源码变异，fdt 三个算子各一个作业，page-tables 一个。全部重跑，因为 `formal check` 要求一份存活清单的各次运行属同一次 CI 运行，fdt 不能只补 `logical`；page-tables 一并重跑，两份清单与最终测量同出一次运行。授权依据是负责人第 140 项与决定 9 中“审查要求修改之后的重测在同一授权内”；范围由负责人第 147 项定（推荐项；未选：只重跑 fdt 的三个算子），理由如上。F00/T09 的 PR 2 照第 138 项仍等 #83 的计入门跑完再合并，随之推后（第 149 项）。
- **重测之后的确认。** D5 的实现审查两轮已用完（≤2 轮）。重测之后 `parts` 预算、`shards.json`、两份存活清单与文档的改动，由 1 名确认者在带标签的最终 head 上核对（第 1 轮复核的 R-S9，第 2 轮所留的 N-S1、N-S3）；这是同一轮的确认，不另算一轮实现审查。

### 改动的任务行

- krepi/0.1/V01/T01（`:406`）：验收依赖列末尾加 krepi/0.1/V00/T16，链接计划变更记录；预算由 ≤8 PR（证明 PR ≤2 个）改为 ≤9 PR（证明 PR ≤3 个，第 3 个只改 `verification/Krepi/Proofs/` 下已证定理的文档字符串），链接计划变更记录。判据条数、判据文字、分母、不含、完整门（≤4 次）与陈述审查（≤3 轮）不变。
- 核对后不改的任务行：krepi/0.1/V00/T05、krepi/0.1/V00/T06、krepi/0.1/V00/T07、krepi/0.1/V00/T15 已结案（TS-05），新行改动它们交付的变异判定、清单与收据，由新行的判据管；krepi/0.1/V02/T01 起的各精化行不改，它们登记变异时照新行合并后的门。

### 冻结分母与判定

krepi/0.1/V01/T01 开工记录的条目此后这样读，判定以本节为准：

- **分母。** 不变：D1 2 个目标；D2 190（已勾选）；D3 62，即登记变异 58 个（fdt 29、page-tables 29）加人工规格变异 4 条；D5 4 条路径行。没有改写已勾选的判据，不写 `criteria_reopened`。
- **D3 第 1 点。** 照旧：结果不确定的登记变异按门失败计；新行给登记变异的专门结论不是 `VERIFIED`。
- **D3 第 2 点与第 8 项。** 照旧对冻结入口跑三个算子，每个点恰跑一次。被新行计数的变异（提取不完整或生成定义建不起来）不是存活者，不入三类分类；它们的点位与原因照新行写进 `verification/mutants/<目标>.json`，关闭记录列出。停止条件 5（装不进 14,400 s 时按点数移出算子）照旧。
- **第 7 项。** 重测照上一节“重测与重跑”；登记值、`shards.json` 与第 7 项的 t 取这次重测的读数，批 8 的两次测量（46126482939、46136444156）只作参考。
- **停止条件 9。** 照上一节。
- **状态与预算。** 本变更合并后，本任务的验收依赖 krepi/0.1/V00/T16 未 COMPLETE，按 TS-18 以依赖记 BLOCKED，不在活动位；它 COMPLETE 后回到 IN PROGRESS 与活动位，接着做批 8。剩余预算：krepi 2 个 PR（批 8 的 #83、批 9），完整门 2 次，陈述审查 1 轮；改写名额 2/2 已用尽。

### 任务行以外的文字

- [0.1 阶段计划](krepi-0.1.md)：
  - krepi/0.1/V00 一节的任务表中，krepi/0.1/V00/T16 一行排在 krepi/0.1/V00/T15 之后；该节导言、退出条件与里程碑行（成果列加“变异建不起来时的判定”，关闭条件改为 14 个任务）。
  - “依赖”一节：krepi/0.1/V00 第一个节点的任务列表加 krepi/0.1/V00/T16；最长依赖链一句不改（该句写的是 2026-11-18 的 16 级与当时的链）。
  - 推进队列在第 33 位插入 krepi/0.1/V00/T16，原第 33–91 位各加一，共 92 项；队列导言加排序的一句；版本检查点表 `v0.1.0-dev.1` 的任务列加 krepi/0.1/V00/T16，改为 32 项，各检查点的位次列随之顺延（`v0.1.0-dev.1` 为 #1–#16、#21–#24、#26–#36、#40）。
- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/V00 的里程碑行与 krepi/0.1/V00/T16 的状态行（PLANNED，在活动位）；本任务一行（以依赖记 BLOCKED）；原第 33 位起各处的“第 n 位”加一（任务行、“下一步”、OD-K08 一行与发现登记 KD-142、KD-171、KD-184 中的位次；“已决定”与“已处置”子表是当时的记录，不改）；krepi/0.1/V02/T00 一行括注中插入的行；“下一步”第 2 项的活动位一句，第 3、4 项为新行与本任务；“已决定”子表加 OD-K37；发现登记新登 KD-281、KD-282；KD-46 引用 krepi/0.1/V00/T04 任务行的 `:392` 顺延为 `:393`。
- [数据文件](../progress/data/krepi-0.1/README.md)：新增附表 `v00-t16-plan-change.tsv` 与它的一行。
- [任务边界规则](../docs/governance/task-scoping.md#读法表)：读法表 TS-07 第 5 项 krepi 一格的工具与门任务列表加 krepi/0.1/V00/T16。
- [目标全集](krepi-target-scope.md)：“证明工程与门”一行的 0.1 任务加 krepi/0.1/V00/T16。
- [kalyx 0.2 阶段计划](kalyx-0.2.md#推进队列) 的“krepi 到达预警”一条与 [kalyx 0.2 状态](../progress/projects/kalyx-0.2.md) 中 krepi 任务的队列位次各加一（krepi/0.1/F04/T07、krepi/0.1/F06/T00、krepi/0.1/F06/T01 为第 82、86、87 位）；[kosmo 0.1 阶段计划](kosmo-0.1.md) 外部输入表的取值一句与 krepi/0.1/F01/T05、krepi/0.1/F06/T00、krepi/0.1/F05/T00 的位次（第 92、86、79 位）。
- 开工记录末尾追加“批 8 中的计划变更（2026-11-28）”一节：一句摘要并链接本节；YAML 头与原有正文不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 不适用的类：预算（krepi 没有预算表，合计见计划变更记录）；[krepi 交付计划](krepi.md#门的运行与成本)“门的运行与成本”表没有变异判定的一行，新行不改门的时长，不改。
- 依赖与预算：验收依赖加 2 条（krepi/0.1/V00/T16 依赖 krepi/0.1/V00/T15；krepi/0.1/V01/T01 依赖 krepi/0.1/V00/T16）；依赖链深、跨里程碑移交与 BLOCKED 见计划变更记录“核对”一节；PR 预算上限合计加 3，完整门上限合计加 2。

### 发现登记的改动

- KD-281（新登记，OPEN，承接任务 krepi/0.1/V00/T16）：源码变异中生成定义建不起来的变异使整次运行失败（这次停止的原因），登记变异的同类情形同样只判 inconclusive；由新行关闭时解决。
- KD-282（新登记，OPEN，承接任务“—”）：krepi `verification/Krepi/SpecTests/PageTables/Replay.lean:520` 引的契约行号随 #83 过时（第 1 轮复核的 R-S3），在陈述侧，由下一个改 page-tables 陈述侧的陈述 PR 改正；低。

## krepi/0.1/V00/T16 开工时的计划变更（2026-11-28）

2026-11-28（America/Los_Angeles；回答的时刻为 UTC 的 11-28T13:0x）：负责人在 krepi/0.1/V00/T16 开工前以结构化问题定 ADR-0069 的设计（第 150–152 项，都取推荐项；[开工记录](../progress/history/krepi/2026-11-28-v00-t16-start.md)）。改写任务行的只有第 152 项：源码变异的 `untranslated` 设上限，一次运行中超过生成数的 5%（至少允许 1 个）时单元不为 `VERIFIED`、不写清单。任务行 D2 原写“单元的结论不因它们而不为 `VERIFIED`”，没有上限；加上限使 D2 多一个失败的条件，按 TS-06 不能在开工记录中细化，所以在本节登记为开工时的计划变更。第 150、151 项（另设一类 `untranslated`、登记变异的原因改头）都在任务行交给 D1 写定的范围之内，不改任务行。按 TS-06 登记于此；变更与开工记录、ADR-0069 在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 的 krepi 一格）；只记录负责人决定，按 TS-03 不计入任何任务预算。

### 改动的任务行

krepi/0.1/V00/T16（`koine@8977aa64:plans/krepi-0.1.md:388`）只改 D2 的一句，判据其余文字、分母、依赖、不含与预算不变：

- D2：“单元的结论不因它们而不为 `VERIFIED`，命令照常写清单”改为“一次运行中它们不超过生成数的 5%（至少允许 1 个）时，单元的结论不因它们而不为 `VERIFIED`，命令照常写清单，超过时单元不为 `VERIFIED`、不写清单”，并链接本节。

### 冻结分母与判定

开工记录与本变更同一个 PR 合并，分母按改写后的任务行冻结，这不是冻结之后扩大分母（TS-06）。任务行的行数、判据条数（5 条）、依赖、不含、预算与推进队列的位次（第 33 位）都不变，没有新增或作废编号；`scripts/check_krepi_stages.py` 报告的依赖链深仍为 15。核对后不改：`krepi/0.1/V01/T01` 中关于本行的各处读法（旧编号对照“krepi/0.1/V01/T01 批 8 中的计划变更”一节）。上限的测试（开工记录的 C1）照开工记录放在 D1 之下，不计入 D2 的分母。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行与“下一步”第 3 项随开工改写，链接本节；“已决定”子表的 OD-K38 含第 150–154 项。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：不变；`scripts/check_krepi_stages.py` 通过。

## krepi/0.1/F00/T04 开工时的计划变更（2026-11-28）

2026-11-28（America/Los_Angeles；回答的时刻为 UTC 的 11-29T05:1x）：krepi/0.1/F00/T04 开工时，开工记录照 KD-172 问负责人：版本登记表是否按板记最低引导程序版本与板型身份字段（kyto 对 `kyto/0.1/H00/T00` 开工记录的评审意见 DB58 已写进 kyto 的板型描述与身份记录，登记表记不记由 krepi 定）。负责人第 170 项选“两项都纳入”（非推荐项；推荐的是不纳入：身份与最低引导程序版本已在登记行所引的实例配置与收据中，在开工记录处置 KD-172）：登记表按板记最低引导程序版本与板型身份字段（[开工记录](../progress/history/krepi/2026-11-28-f00-t04-start.md#开工时的决定负责人-2026-11-28)第 5 项）。D1 所列的各列是判据的内容，加列使 D1 多两项要交付的内容，按 TS-06 不能在开工记录中细化，所以在本节登记为开工时的计划变更；KD-172 的建议归属原已写明“纳入时按 TS-06 走计划变更”。按 TS-06 登记于此；变更与开工记录在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 的 krepi 一格）；只记录负责人决定，按 TS-03 不计入任何任务预算。第 170–172 项的其余各问都在任务行交给开工记录写定或细化的范围之内，不改任务行。

### 改动的任务行

krepi/0.1/F00/T04（`koine@5944e2af:plans/krepi-0.1.md:230`，行数不变）只改 D1 第 1 点所列各列的一处，判据其余文字、依赖、不含与预算不变：

- D1 第 1 点：“每行记：板卡；”之后加“板卡的身份（kyto 板型描述所列的十项身份字段，各记取值与读法，取自该行所记实例配置中的身份记录）与按板的最低引导程序版本（以该行所记工具提交的板型描述规则从该身份记录算出，未定时记为未定并列出未定的规则）；”，出处写负责人第 170 项并链接本节。
  - “十项身份字段”与“读法”照固定提交 kyto `855423c` 的 `docs/bench/formats.md`“Identity records”一节：修订码、PCB 版本、SoC 步进、内存（厂商与料号两部分）、以太网 PHY、SPI 闪存（JEDEC 标识与料号两部分）、EEPROM 版本、制造版本、`rpi-min-boot-ver` 与所读的启动文件，共 12 个键；身份记录不含板卡序列号。
  - “最低引导程序版本”照同一页“Minimum bootloader”一节的规则，即 `kyto-bench-core` 的 `bootloader::minimum`：都已定时记日期；有未定的规则时记已定的最晚日期、标为未定，并按板型描述的次序列出未定的规则。
- 核对后不改：
  - D1 第 2 点（首行）：首行的这两列按首行所记实例配置（“私有的实验台实例”中的 `26b29a1`）的身份记录填写，已由第 1 点所加的“取自该行所记实例配置中的身份记录”定下，第 2 点不另写。
  - D1 第 2 点的追加行条件：身份记录是实例配置的一部分，它改变时实例配置的 SHA-256 随之改变，照原文由 D3 的拒绝或收据核对追加一行，不另设条件。
  - D1 第 1 点的中性说法与“地址、继电器编号、本机路径与网络配置只放在 ktema”：身份字段不含这几类值，也不含序列号，可以写进公开的登记表；它们也不在 kyto 的 values to hide 与去敏行之列，kyto 收据的公开版本照原样保留，所以 ktema 中不把实例配置抄进公开仓库的规则对它们不适用（D1 列明要公开）。
  - D2–D6、不含列、预算与推进队列的位次（第 23 位）。

### 冻结分母与判定

开工记录与本变更同一个 PR 合并，分母按改写后的任务行冻结，这不是冻结之后扩大分母（TS-06）。D1 的计数仍为 11（krepi 文档中要改写的 11 处），所加的两列不计数；开工记录冻结 `{D1: 11, D2: 2, D3: 4, D4: 3, D5: 1}`。D1 的判定加两项（开工记录执行者写定第 1、2 项）：批 1 的 krepi PR 合并时，首行的 12 个身份键与 kyto `855423c` 的身份记录格式相同，取值与读法等于 ktema `26b29a1` 实例配置中的身份记录；最低引导程序版本等于以 `855423c` 的 `bootloader::minimum` 从该记录算出的结果（日期、是否已定与未定规则的字段及次序）。

D3、D4、D5 的读法不变：kyto 的运行计划没有身份或最低引导程序版本的字段，kyto 工具也不按最低引导程序版本判定（`bootloader::minimum` 只是库函数，命令行不用它），所以绑定照原文只从登记行取 `config.txt`、DTB 与 overlay 的摘要、期望的固件版本与登记行引用，两列不进运行计划；身份与登记行的一致由 D3 已有的实例配置 SHA-256 核对（绑定的拒绝与收据核对）保证，收据中由固件日志读出的身份字段不另与登记行比较。任务行的行数、判据条数（6 条）、依赖、不含、预算与推进队列的位次都不变，没有新增或作废编号。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行随开工改写，链接本节；“下一步”第 1 项随开工改写；“已决定”子表登 OD-K39（第 170–172 项）；KD-172 改为 ABSORBED，移到“已处置”子表，“建议归属”末尾写明纳入与本节。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 核对后不改：[krepi 交付计划](krepi.md#护栏)的护栏 7 与 [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 6 所列的登记表字段是最低要求（[拆分 krepi/0.1/F00/T04 的计划变更](#拆分-krepi01f00t04-的计划变更2026-11-10)中 krepi 交付计划一条的读法），加列与它们不冲突，都不改；0.1 阶段计划中提到版本登记表的其余各处（组织原则、F00 节导言、退出条件与“关闭的需求”、F02 的退出条件）都不列举各列，不改；[kyto 0.1 阶段计划](kyto-0.1.md#kyto01h00-hil-首版)与 kyto 的状态页不改：KD-172 由 kyto 会话告知、由 krepi 定，本节就是 krepi 的决定，kyto 的板型描述与身份记录本已有这些字段。
- 依赖与预算：不变；`scripts/check_krepi_stages.py` 通过，check-docs 报告的依赖链深仍为 15。

## krepi/0.1/F00/T04 批 1 中的计划变更（2026-11-29）

2026-11-29（America/Los_Angeles；回答的时刻为 UTC 的 11-29T10:0x）：krepi/0.1/F00/T04 批 1 的 krepi PR（krepi#87，分支 `hil/registry`，head `ac9b3d1`，未合并）第 1 轮复核查出 O1：登记表首行的 `eeprom_config_sha256` 是不带密钥的 SHA-256，它覆盖的 EEPROM 配置文本只有 153 字节，含私有网段的 TFTP 服务器地址、板卡地址与 TFTP 路径前缀，其余各键的取值也只有几种，拿候选值逐个试就能找出；kyto 的格式页对同类摘要写明了这一风险（`kyto@855423c:docs/bench/formats.md:846–850`），实例配置的摘要能公开靠的是其中的 128 位盐（`kyto@855423c:docs/bench/formats.md:722–737`、`:1802–1812`）。这一列是任务行 D1 写定的，D1 同时要求“地址、继电器编号、本机路径与网络配置只放在 ktema”，两者冲突，不是实现缺陷。负责人以结构化问题作答（[决策记录](../progress/history/krepi/2026-11-29-f00-t04-decision.md#负责人的决定)，三项都是推荐项）：第 174 项选“改为带密钥的摘要”，HMAC-SHA-256，密钥取 ktema 实例配置的盐或 ktema 中另存的 128 位随机值，经计划变更改 D1 这一列、执行者写定第 3 项与停止条件 11 的读法，以后有卡行的 SD 卡摘要同样做，`format_version` 1 现在定；第 175 项选“关闭 #87，从 main 另开新 PR”；第 176 项选“不换，登记一条低级发现”；之后第 180 项（10:55Z）确认停止条件 8 的读法，第 181 项（同时）定关闭 #87 时删去远端分支。未选：保持现状并记录；经计划变更删去这一列；在 #87 上加修订提交、`--no-ff` 合并；以后要换地址与前缀。D1 所列的列是判据的内容，改列按 TS-06 不能在开工记录中细化；开工记录已合并，照 [文档元数据](../docs/governance/metadata.md#开工记录)“开工记录合并之后的计划变更”一段，变更后的读法与判定以本节为准。本变更是单独的 koine PR（决策记录与本节），迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 krepi 一格；先例 [krepi/0.1/V01/T01 批 1](#krepi01v01t01-批-1-中的计划变更2026-11-23)）；只记录负责人决定，按 TS-03 不计入任何任务预算。

### 改动的任务行

krepi/0.1/F00/T04（`koine@0e4e007a:plans/krepi-0.1.md:230`，行数不变）只改 D1 第 1 点所列各列的两处，判据其余文字、依赖、不含与预算不变：

- “EEPROM 配置（`BOOT_ORDER`、`TFTP_PREFIX` 等）的 SHA-256（内容只在 ktema）”改为“EEPROM 配置（`BOOT_ORDER`、`TFTP_PREFIX` 等）的带密钥摘要（HMAC-SHA-256，密钥为该行所记实例配置的盐，配置的内容与盐都只在 ktema）”，出处写负责人第 174 项并链接本节。
- “SD 卡状态（有无与内容摘要）”改为“SD 卡状态（有无与内容的带密钥摘要，密钥同上）”。
- 密钥取盐，不另存随机值（执行者选定，是第 174 项所给两种之一）：首行所记的实例配置（ktema@`26b29a1`，到 ktema@`1a2f7be` 未变）有 `[local]` 的 `salt`，照 kyto 的格式页是实验台为该配置生成一次的 128 位随机值，读配置时必填、不进收据，是 kyto 列出的待隐藏值之一。取它，密钥随登记行所记的实例配置走：实例配置改变时照原文追加行，新行用新配置的盐；批 2 也不必往 ktema 另放密钥。ktema 的 `AGENTS.md`（ktema@`1a2f7be`）写盐 “never reused or copied”，执行者读作不跨配置复用、不抄出：盐只读进内存作这一行的密钥，不复制，也不用于另一份配置，HMAC 不泄露盐；这一读法存疑时改用另存的随机值。盐变了，实例配置的 SHA-256 随之变，照 D1 追加行。
- 核对后不改：D1 第 1 点中 `config.txt`、DTB 与 overlay 的 SHA-256（公开文件的摘要，文件不含实验台的值）与实例配置的 SHA-256（由同一个盐保护）；D1 第 2 点、D2–D6、不含列、预算与推进队列的位次（第 23 位）。

### 偏离与读法

- **登记表的键与字节（第 174 项定带密钥摘要、SD 卡同样做与 `format_version` 1；键名、字节、比较方法与 SD 卡清单的格式是执行者的读法，依据复核报告的 M1 与审查者 A 的 nit 3）。** 执行者写定第 1 项的 `eeprom_config_sha256` 读作 `eeprom_config_hmac_sha256`，`sd_card = { present, sha256 }` 读作 `sd_card = { present, hmac_sha256 }`；开工记录中其余提到 `eeprom_config_sha256` 的各处（执行者写定第 3 项、停止条件 10）照新键名读。两个值都是 HMAC-SHA-256 的 64 位小写十六进制。密钥是登记行 `instance` 所记实例配置中盐的 32 位十六进制数字所表示的 16 个字节。EEPROM 一列的消息是私有实例所存配置文件的字节：配置文本的 UTF-8，每行以换行结尾（末行也是）。SD 卡一列的消息是启动分区的文件清单：每个文件一行，按路径的字节序排列，依次写分区根起的路径（UTF-8，以 `/` 分隔）、一个空格、十进制的字节数、一个空格、小写十六进制的 SHA-256，以换行结尾。核对一份副本时，以同一密钥对它的字节重算，等于登记行的值才算同一份。`format_version` 仍为 1，这一格式现在写定，以后加有卡的行时不为此升版；键名、字节与比较方法写在 krepi 登记表的注释与 `docs/conventions/testing.md` 的 Board runs 一节，不写 ktema 与任何取值。
- **执行者写定第 3 项。** “首行的 `eeprom_config_sha256` 为这个文件的 SHA-256”读作：首行的 `eeprom_config_hmac_sha256` 为以首行所记实例配置（`26b29a1`）的盐为密钥，对这个文件的字节算出的 HMAC-SHA-256。“批 2 记录核对两边的 SHA-256 相同”读作：以同一个盐为密钥，对批 2 放进 ktema `krepi/eeprom/` 的文件重算 HMAC-SHA-256，等于首行的值。盐只在内存中读，不写进 krepi、koine、工件目录的日志与报告；批 2 的 ktema PR 不另放密钥。
- **停止条件 11。** “SHA-256 与首行不同”读作“以首行所记实例配置的盐为密钥重算的 HMAC-SHA-256 与首行不同”；在待合并 head 上比较、PR 内的抄写错误在 PR 内改正，以及处置由负责人定，都照原文。
- **停止条件 8（执行者的读法，负责人第 180 项确认）。** 无盐摘要不是取值本身，但能由它找出取值，读作没有触发；复核者建议照这一条的精神处理，协调会话据此先告知负责人、暂停合并，负责人第 174–176 项作了处置，第 180 项确认这一读法、不另写停止记录。“PR 开出后不 force-push”照旧：#87 不 force-push，照第 175 项关闭，关闭时删去远端分支 `hil/registry`（第 181 项；本地分支先打 bundle 存证），它的提交（含无盐摘要的 `3b3b01d`）仍留在 GitHub 的 PR 页面与 `refs/pull/87`，删不掉；新 PR 的提交都不含它，它不进 krepi main 的历史。
- **新 PR 取代 #87（第 175 项）。** 偏离 TS-09 的“一批一个 PR”：批 1 开过两个 krepi PR，#87 关闭、不合并，新 PR 从 krepi main 另开（分支 `hil/registry-keyed`，基点 `a024281`），重写两个提交，只含改好的内容；它仍算开工记录“预算与批次”中批 1 的 krepi PR 1，#87 不计入 ≤4 PR 的预算。审查照交付计划“审查”表的一般 krepi PR：#87 的第 1 轮之后，新 PR 的 head 为第 2 轮，也是最后一轮（≤2 轮）；第 2 轮仍不通过时照 TS-07 停止。批 1 的批次记录在 YAML 头的 `prs` 写两个 PR，`merges` 写新 PR 的合并提交。执行者写定第 13 项中“批 1 的 PR 以开 PR 时的 main 为底，位置写在 PR 正文”照新 PR 读。本节所在的 koine PR 合并之后，才请负责人批准新 PR 的 head、加检查并合并（先例 krepi/0.1/F02/T01 批 3）。新 PR 的正文只写 “This replaces #87.”，不写取代的理由（第 181 项）。
- **TFTP 地址与前缀不换（第 176 项）。** 都是内网私有地址，影响低，登记为 KD-289；板卡地址在同一网段，一并不换是执行者的读法；以后若换，由实验台的任务另行处理，写 EEPROM 属 TS-11，须负责人逐次授权，不在本任务内（停止条件 3 照旧）。

### 冻结分母与判定

分母不变，开工记录 YAML 头的 `{D1: 11, D2: 2, D3: 4, D4: 3, D5: 1}` 不改。D1 还没有勾选，没有改写已勾选的判据，不写 `criteria_reopened`。D1 的判定照开工记录，其中“取值与执行者写定第 2、3 项相同”按上一节读：首行 `eeprom_config_hmac_sha256` 等于以 `26b29a1` 的盐为密钥、对暂存的 153 字节算出的 HMAC-SHA-256，由能读 ktema 的审查者在内存中重算核对（执行者的读法）；“EEPROM 配置的内容在批 2 进 ktema，批 2 记录核对 SHA-256 与首行相同”读作核对重算的 HMAC-SHA-256 与首行相同。D2–D5 的判定不变：绑定与收据核对不读这两列（开工时的计划变更“冻结分母与判定”）。剩余预算不变：≤4 PR（krepi 与 ktema 合计），已用 0。任务行的行数、判据条数（6 条）、依赖、不含、预算与推进队列的位次都不变，没有新增或作废编号。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行与“下一步”第 1 项链接决策记录与本节；“已决定”子表登 OD-K40（第 174–176 项）；发现登记新登 KD-289。
- krepi/0.1/F00/T04 [开工记录](../progress/history/krepi/2026-11-28-f00-t04-start.md) 末尾追加“批 1 中的计划变更（2026-11-29）”一节：一句摘要并链接本节；YAML 头与原有正文不改。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 核对后不改：[krepi 交付计划](krepi.md#护栏) 的护栏 7 与 [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 6 所列的登记表字段不写 EEPROM 配置与 SD 卡的摘要怎样算，不改；[kyto 0.1 阶段计划](kyto-0.1.md#kyto01h00-hil-首版) 与 kyto 的状态页不改：盐是 kyto 一侧实例配置已有的值，本变更只读不改（D2 第 3 点），kyto 的格式与 `kyto-bench-core` 不改（停止条件 1、2 不触发）。
- 依赖与预算：不变；`scripts/check_krepi_stages.py` 通过，check-docs 报告的依赖链深仍为 15。

### 发现登记的改动

- KD-289（新登记，OPEN，承接任务“—”）：现有的 TFTP 服务器地址、板卡地址与 TFTP 路径前缀，可由 krepi#87 中 `3b3b01d` 公开的无盐摘要试出（那个提交留在 GitHub 的 PR 页面）；负责人第 176 项定 TFTP 地址与前缀不换、低（板卡地址在同一网段，一并不换是执行者的读法）；以后若换，由实验台的任务另行处理（写 EEPROM 属 TS-11，须负责人逐次授权）。

## krepi/0.1/V02/T00 开工时的计划变更（2026-11-29）

2026-11-29（America/Los_Angeles；回答的时刻为 UTC 的 11-29T14:58 与 16:28）：krepi/0.1/V02/T00 开工记录核对与确认之后，负责人以结构化问题作答（[开工记录](../progress/history/krepi/2026-11-29-v02-t00-start.md#开工时的决定负责人-2026-11-29)第 4–7 项）。第 190 项（第 4 题，推荐项）：负责人第 186 项定检查 5 多取启动接线为其他持有者划出的页数，其中页池与帧元数据来自容量记录的 VM 部分，vm 契约写 `vm::check_config` 在容量记录最后一项检查之后运行（`krepi@dc9fce0:docs/domains/memory/vm/contract.md:125`、:288–296、:796），检查 5 运行时它们还没有核对；负责人选“`check_config` 移到前面”：启动次序改为检查 1 → `vm::check_config` → 检查 2–5 → 检查 6，vm 契约写这一时机的三处随规格 PR 改，分类为语义，krepi/0.1/V10/T00 照改后的 vm 契约冻结。未选：检查 5 只纳入 root 的私有分配；从未核对的字节先算。第 194 项（开工记录确认之后，推荐项）：第 190 项原写前两处（入口表的 Called by 与运行时机一条，“两句”），确认找出第三处（Errors 表该行的次序一格，:796），负责人选“三处都改，第三处变化一并接受”。未选：只改两句、:796 登记发现交 krepi/0.1/V10/T00。第 192 项（第 6 题，非推荐项；推荐的是批 1 登记一条发现交四项）：四个组合组件的规格任务行各加一句与 krepi/0.1/V02/T00 组合层的抽象计数对齐的要求。任务行 D6 让规格 PR 修订的契约文字原读作对象表的契约，改 vm 契约使本任务多一项要交付的内容；四行的句子使它们的 D1 各多一项要求；按 TS-06 都不能在开工记录中细化，所以在本节登记为开工时的计划变更。按 TS-06 登记于此；变更与开工记录在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 的 krepi 一格）；只记录负责人决定，按 TS-03 不计入任何任务预算。同时作出的第 191 项（组合层读作不占目标全集 0.2「证明：对象生命周期、等待与顺序组合」，负责人确认读法、不改计划）与第 193 项（objects 契约的一词随规格 PR 改，`krepi@dc9fce0:docs/domains/objects-capabilities/objects/contract.md:104`，文档类）都在任务行交给开工记录写定的范围之内，不改任务行。

### 改动的任务行

行数都不变，判据其余文字、分母、依赖、不含与预算不变；K1–K6 指 krepi/0.1/V02/T00 [开工记录](../progress/history/krepi/2026-11-29-v02-t00-start.md#执行者写定)第 7 项的组合层各步，各行出处写负责人第 190、194 项或第 192 项并链接本节：

- krepi/0.1/V02/T00（`koine@327ec7a4:plans/krepi-0.1.md:419`）D6 第 2 点：“契约文字可以在规格 PR 中修订”改为“契约文字（含单线程 VM 组件 `contract.md` 中写 `check_config` 何时运行的三处：入口表该行的 Called by、Configuration and the page pool 一节的运行时机一条与 Errors 表该行的次序一格，改为在容量记录的检查 1 之后、检查 2 之前运行）可以在规格 PR 中修订”（第 190、194 项）。
- krepi/0.1/V05/T00（`koine@327ec7a4:plans/krepi-0.1.md:460`）D1 第 2 点末尾加：capability 条目的填入与删去、最后一个 capability 删去时的释放，在对象表、配额记录与 capability 槽的抽象计数上的效果等于组合层的 K6、K4 步（第 192 项）。
- krepi/0.1/V09/T00（`koine@327ec7a4:plans/krepi-0.1.md:513`）D1 第 2 点末尾加：三组创建调用与 `boot_root` 在对象表、配额记录与 capability 槽、装载私有页两项抽象计数上的效果等于组合层的 K2、K3 与 K1 步（第 192 项）。
- krepi/0.1/V10/T00（`koine@327ec7a4:plans/krepi-0.1.md:526`）D1 第 1 点的括注加“入口表 `check_config` 一行的 Called by、运行时机一条与 Errors 表该行的次序一格经 krepi/0.1/V02/T00 的规格 PR 改为在容量记录的检查 2 之前运行”（第 190、194 项）；D1 第 2 点末尾加：页的提交、归还与撤除时的贷记，在对象表、配额记录与已提交 VM 页、装载私有页两项抽象计数上的效果等于组合层的 K6 步（第 192 项）。
- krepi/0.1/V11/T00（`koine@327ec7a4:plans/krepi-0.1.md:539`）D1 第 2 点末尾加：reap 与进程销毁各步在对象表、配额记录与组合层抽象计数上的效果等于组合层的 K5 与 K4、K6 步，销毁的次序与静止不在其内（第 192 项）。
- 核对后不改：krepi/0.1/V09/T00 节“关闭的需求”中“创建与回收的顺序组合”（`koine@327ec7a4:plans/krepi-0.1.md:509`）、[目标全集](krepi-target-scope.md)中“顺序组合”一项与 krepi/0.1/V11/T01 一行（`koine@327ec7a4:plans/krepi-target-scope.md:79`、:726）：第 191 项读作组合层不占它们；krepi/0.1/V11/T00 的不含列（跨对象的强杀与回收）；四个精化任务（krepi/0.1/V05/T01、krepi/0.1/V09/T01、krepi/0.1/V10/T01、krepi/0.1/V11/T01）的任务行：组合层不由任何精化承接；推进队列的位次。

### 冻结分母与判定

krepi/0.1/V02/T00 的开工记录与本变更同一个 PR 合并，分母按改写后的任务行冻结，这不是冻结之后扩大分母（TS-06）：开工记录冻结 `{D1: 10, D3: 36, D4: 8}`，改 vm 契约不增加计数。D6 的判定加一项：规格 PR 合并时 vm 契约只改了这三处，修订分类为语义并纳入 D5 的审查（开工记录执行者写定第 9 项写出改后的次序、报错的变化与 objects 契约测试义务的随改；第三处报错变化是否发生由规格审查认定）。另四行都是 PLANNED，还没有冻结分母；所加的句子由它们开工时的开工记录细化为判定（各自规格的转换在对象表、配额记录与抽象计数上的投影等于对应的 K 步）。krepi/0.1/V10/T00 依赖 krepi/0.1/V02/T00，它的 D1“@ 提交”本就在规格 PR 合并之后，括注只写明所冻结的是改后的 vm 契约。五个任务行的行数、判据条数（各 6 条）、依赖、不含、预算与推进队列的位次都不变，没有新增或作废编号。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/V02/T00 的状态行与“下一步”第 2 项随开工改写，链接开工记录与本节；“已决定”子表登 OD-K42（第 190–194 项），OD-K41 一行中“待开工记录决定 4”一处随改；KD-162、KD-225 的“建议归属”末尾写明本任务纳入的部分，两行仍为 OPEN。另四行的状态行仍为 PLANNED，各加一句链接本节。
- 本页“说明”一节中“krepi 编号的变更”一条。与 krepi/0.1/V03/T00 开工时的计划变更同日、两个 PR 同时开着：两者都在本页末尾加一节、在“说明”一条末尾加一句，后合并的一个把 main 合进分支解决冲突（[koine 交付计划](koine.md#任务行与执行)“共享页面的改动”一条）。
- 依赖与预算：不变；`scripts/check_krepi_stages.py` 通过，check-docs 报告的依赖链深仍为 15。

## krepi/0.1/V03/T00 开工时的计划变更（2026-11-29）

2026-11-29（America/Los_Angeles；回答的时刻为 UTC 的 11-29T13:27）：krepi/0.1/V03/T00 开工时，开工记录问负责人：入口表的布局一行（`Context` 与 9 个偏移常量）怎样满足 D4 的“每个入口 1–3 个”变异。偏移常量只由汇编使用，契约以编译期断言固定大小、对齐与每个偏移（`krepi@dc9fce0:docs/domains/boot-platform/context/contract.md:98–103`），改布局或偏移的变异 Rust 编译不过，按 [ADR-0069](../docs/decisions/0069-krepi-untranslated-mutants.md) 写成 `untranslated, extraction` 并使运行失败，不能作登记变异，所以这一行写不出合乎 D4 字面的变异。负责人第 188 项选“开工时做计划变更”（推荐项）：含函数或含被函数读到的常量的入口各 1–3 个，只含布局的入口不设变异，由契约的编译期断言与 `krepi/0.1/F03/T06` D6 的编译失败负例承担（[开工记录](../progress/history/krepi/2026-11-29-v03-t00-start.md#开工时的决定负责人-2026-11-29)第 2 项）。未选：偏移常量也作 `start_from` 的根；不做计划变更、写作执行者的读法。改变异的下限使 D4 少一项要交付的内容，按 TS-06 不能在开工记录中放宽，所以在本节登记为开工时的计划变更。按 TS-06 登记于此；变更与开工记录在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 的 krepi 一格）；只记录负责人决定，按 TS-03 不计入任何任务预算。同时作出的第 187、189 项都在任务行交给开工记录写定的范围之内，不改任务行。

### 改动的任务行

krepi/0.1/V03/T00（`koine@327ec7a4:plans/krepi-0.1.md:434`，行数不变）只改 D4 第 4 点变异表的一句，判据其余文字、依赖、不含与预算不变：

- “变异表（每个入口 1–3 个，”改为“变异表（含函数或含被函数读到的常量的入口各 1–3 个；只含布局的入口（只由汇编使用的值类型与偏移常量）不设变异，由 `contract.md` 的编译期断言与 `krepi/0.1/F03/T06` D6 的编译失败负例承担；”，出处写负责人第 188 项并链接本节。
- 核对后不改：D4 第 4 点中“含‘接受 EL1 PSTATE’‘SP 未对齐’各 1 个”与每个目标 ≤30 个；`krepi/0.1/F03/T06` D6 的编译期守卫一点（“1 个编译失败负例”照原文，读作至少 1 个，布局的断言是它要固定的守卫之一；布局断言有它自己的编译失败用例，守卫各配 1 个，见开工记录执行者写定第 12 项）；`krepi/0.1/V03/T01` 中登记变异的各处（它照本行 `proof.md` 的变异表登记）；推进队列的位次（第 47 位）。

### 冻结分母与判定

开工记录与本变更同一个 PR 合并，分母按改写后的任务行冻结，这不是冻结之后扩大分母（TS-06）。D4 的计数仍为 6（契约入口表的核心 6 行），开工记录冻结 `{D1: 7, D3: 29, D4: 6}`；只含布局的入口是其中 1 行（开工记录表 E 的 E01），其余 5 行各有 1–3 个变异。判定：规格 PR 合并时 `proof.md` 的变异表中 E01 没有变异、写明由编译期断言与 `krepi/0.1/F03/T06` D6 承担，其余 5 行各 1–3 个。任务行的行数、判据条数（6 条）、依赖、不含、预算与推进队列的位次都不变，没有新增或作废编号。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：本行的状态行与“下一步”第 3 项随开工改写，链接本节；“已决定”子表登 OD-K43（第 187–189 项）。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：不变；`scripts/check_krepi_stages.py` 通过。

## krepi/0.1/V04/T00 开工时的计划变更（2026-11-29）

2026-11-29（America/Los_Angeles；回答的时刻为 UTC 的 11-30T07:47、08:36 与 09:16，后两者已是洛杉矶 11-30 的 00:36 与 01:16，本节仍以开工日为名）：krepi/0.1/V04/T00 开工时，开工记录问负责人：预算总和守恒与“不持有高于自己的类”两条不变量怎样对待账本入口不检查的组合前提（`admit` 的 child 是新线程、没有记录、不是 creator，`release` 的 owner 是 child 的 creator，`lend` 与 `release` 依赖 IPC 组件的两条规则，`krepi@edfa3e4:docs/domains/scheduling/budget-ledger/contract.md:376–420`、:474–482）。负责人第 204 项选“建组合层（同 V02/T00）”（非推荐项；推荐的是作前提）：创建（占槽加 `admit`）、回收（先子后父的 `release` 加释放槽）与调用的借出和收回链建成规格的转换，两条不变量在组合层的可达状态上无前提地成立；开工时做计划变更，改 krepi/0.1/V09/T00、krepi/0.1/V11/T00 与 krepi/0.1/V06/T00 的任务行与本组件组合层对齐；组合层不进目标、不作根、没有变异（[开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#开工时的决定负责人-2026-11-29)第 2 项）。未选：作前提；契约加检查。开工记录核对之后（核对报告在项目组工件目录 `artifacts/krepi/v04-t00/start/check/check.md`，不入库），负责人就这次变更又答了四题（[开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#开工时的决定负责人-2026-11-29)第 4–7 项）。第 206 项（推荐项）：krepi/0.1/V09/T00 与 krepi/0.1/V11/T00 原不依赖 krepi/0.1/V04/T00（直接与间接都没有），所对齐的组合层由它的规格 PR 写出，两行的验收依赖各加 krepi/0.1/V04/T00，作为第 204 项的延伸（未选：不加）。第 207 项（非推荐项；推荐的是 krepi/0.1/V11/T00 只对齐自己的步，所组合的 IPC 结算照 krepi/0.1/V06/T00 的对齐）：krepi/0.1/V11/T00 的一句保留“结算调用时的撤回为 L5 步”，验收依赖另加 krepi/0.1/V06/T00，并仿 krepi/0.1/V02/T00 的一句写明跨对象的次序与静止不在其内。第 208 项（非推荐项；推荐的是照 budget-ledger 契约的 OPEN 归目标全集 0.2「证明：对象生命周期、等待与顺序组合」、开工记录写明）：分派组件的规格行 krepi/0.1/V08/T00 也加一句对齐（分派所组合的调度器停止中的扣减为 L6 步），这超出第 204 项所说的三行。开工记录确认之后（确认报告在项目组工件目录 `artifacts/krepi/v04-t00/start/confirm/confirm.md`，不入库），第 210 项（推荐项）：krepi/0.1/V08/T00 同第 206 项的理由，验收依赖也加 krepi/0.1/V04/T00（[开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#开工时的决定负责人-2026-11-29)第 8 项；未选：不加，到时照 TS-07 第 4 项处理）。第 209 项（非推荐项；推荐的是不改、在 KD-293 一行注明）：krepi/0.1/V09/T00、krepi/0.1/V11/T00 原有与 krepi/0.1/V02/T00 组合层对齐、写“等于…K 步”的一句也照 KD-293 的读法改写为有限步序列（可为零步），KD-293 剩 krepi/0.1/V05/T00、krepi/0.1/V10/T00 两行。四行所加的句子使它们的 D1 各多一项要求，两句的改写改了判据的文字，四项依赖改了验收依赖；按 TS-06 都不能在开工记录中细化，所以在本节登记为开工时的计划变更。按 TS-06 登记于此；变更与开工记录在同一个 PR 中提交，迁移对照即本节，不另写计划变更记录（[读法表](../docs/governance/task-scoping.md#读法表) TS-06 的 krepi 一格）；只记录负责人决定，按 TS-03 不计入任何任务预算。同时作出的第 203 项（规格侧导入 objects 规格的 `Table`，偏离表 S 的 S12 字面）与第 205 项（KD-296、KD-297 随规格 PR 改正）都在任务行交给开工记录写定的范围之内，本任务自己的任务行也不改：组合层的范围与规模上限的重估写在开工记录中（执行者写定第 7 条，“预算与批次”）。

### 改动的任务行

行数都不变，判据其余文字、分母、不含与预算不变；L1–L6 指 krepi/0.1/V04/T00 [开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#执行者写定)第 7 条的组合层各步，K1–K6 指 krepi/0.1/V02/T00 [开工记录](../progress/history/krepi/2026-11-29-v02-t00-start.md#执行者写定)第 7 项的组合层各步。所加与改写的句子照 KD-293 的读法写成有限步的序列；下面照录任务行中的原文，括注在内：

- krepi/0.1/V06/T00（`koine@959e5ec2:plans/krepi-0.1.md:473`）D1 第 2 点末尾加：“call 的交付（`ipc::call`、`ipc::receive`）与结束（`ipc::reply`、`ipc::settle`、`ipc::reply_deleted`、`ipc::drain_step`）在预算账本的状态与组合层的借出关系上的效果，是 `krepi/0.1/V04/T00` 规格中组合层从事务前状态的投影到写回后状态的投影的有限步序列，不改这些项的事务为零步：交付为 L4 步，结束为 L5 步，`scheduler::block` 与 `requeue` 中 `ledger::charge` 的扣减为 L6 步（[开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#执行者写定)第 7 条；负责人第 204 项，[开工时的计划变更](krepi-id-migration.md#krepi01v04t00-开工时的计划变更2026-11-29)）。”验收依赖原已有 krepi/0.1/V04/T00。
- krepi/0.1/V08/T00（`koine@959e5ec2:plans/krepi-0.1.md:500`）验收依赖在 krepi/0.1/F04/T08 之后加 krepi/0.1/V04/T00（第 210 项）；D1 第 2 点末尾加：“分派所组合的调度器停止（`scheduler::preempt`、`scheduler::yield_now`，以及为等待通知与 wait set 和为睡眠的 `scheduler::block`）在预算账本的状态上的效果，是 `krepi/0.1/V04/T00` 规格中组合层从事务前状态的投影到写回后状态的投影的有限步序列，不改这些项的事务为零步：每个停止中 `ledger::charge` 的扣减为 L6 步（[开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#执行者写定)第 7 条；负责人第 208 项，[开工时的计划变更](krepi-id-migration.md#krepi01v04t00-开工时的计划变更2026-11-29)）。”
- krepi/0.1/V09/T00（`koine@959e5ec2:plans/krepi-0.1.md:513`）验收依赖在 krepi/0.1/V05/T00 之后加 krepi/0.1/V04/T00（第 206 项）；D1 第 2 点中与 krepi/0.1/V02/T00 组合层对齐的一句“三组创建调用与 `boot_root` 在对象表、配额记录与 capability 槽、装载私有页两项抽象计数上的效果等于 `krepi/0.1/V02/T00` 规格中组合层的 K2、K3 与 K1 步（[开工记录](../progress/history/krepi/2026-11-29-v02-t00-start.md#执行者写定)第 7 项；负责人第 192 项，[开工时的计划变更](krepi-id-migration.md#krepi01v02t00-开工时的计划变更2026-11-29)）。”改为“三组创建调用与 `boot_root` 在对象表、配额记录与 capability 槽、装载私有页两项抽象计数上的效果，是 `krepi/0.1/V02/T00` 规格中组合层从事务前状态的投影到写回后状态的投影的有限步序列（可为零步）：三组创建调用为 K2、K3 步，`boot_root` 为 K1 步（[开工记录](../progress/history/krepi/2026-11-29-v02-t00-start.md#执行者写定)第 7 项；负责人第 192 项，[开工时的计划变更](krepi-id-migration.md#krepi01v02t00-开工时的计划变更2026-11-29)；措辞照 KD-293 的读法改写，负责人第 209 项，[开工时的计划变更](krepi-id-migration.md#krepi01v04t00-开工时的计划变更2026-11-29)）。”（第 209 项），其后加：“进程的创建（`spawn_commit`）与 `boot_root` 在预算账本的状态、线程槽与组合层的 creator 关系上的效果，是 `krepi/0.1/V04/T00` 规格中组合层从事务前状态的投影到写回后状态的投影的有限步序列，不改这些项的事务为零步：进程的创建为 L2 步，`boot_root` 为 L1 步，`requeue` 的扣减为 L6 步（[开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#执行者写定)第 7 条；负责人第 204 项，[开工时的计划变更](krepi-id-migration.md#krepi01v04t00-开工时的计划变更2026-11-29)）。”
- krepi/0.1/V11/T00（`koine@959e5ec2:plans/krepi-0.1.md:539`）验收依赖在 krepi/0.1/V05/T00 之后加 krepi/0.1/V04/T00 与 krepi/0.1/V06/T00（第 206、207 项）；D1 第 2 点中与 krepi/0.1/V02/T00 组合层对齐的一句“reap 与进程销毁各步在对象表、配额记录与组合层抽象计数上的效果等于 `krepi/0.1/V02/T00` 规格中组合层的 K5 与 K4、K6 步，销毁的次序与静止不在其内（[开工记录](../progress/history/krepi/2026-11-29-v02-t00-start.md#执行者写定)第 7 项；负责人第 192 项，[开工时的计划变更](krepi-id-migration.md#krepi01v02t00-开工时的计划变更2026-11-29)）。”改为“reap 与进程销毁各步在对象表、配额记录与组合层抽象计数上的效果，是 `krepi/0.1/V02/T00` 规格中组合层从事务前状态的投影到写回后状态的投影的有限步序列（可为零步）：reap 为 K5 步，进程销毁各步为 K4、K6 步，销毁的次序与静止不在其内（[开工记录](../progress/history/krepi/2026-11-29-v02-t00-start.md#执行者写定)第 7 项；负责人第 192 项，[开工时的计划变更](krepi-id-migration.md#krepi01v02t00-开工时的计划变更2026-11-29)；措辞照 KD-293 的读法改写，负责人第 209 项，[开工时的计划变更](krepi-id-migration.md#krepi01v04t00-开工时的计划变更2026-11-29)）。”（第 209 项），其后加：“reap 与进程的退出、强杀和故障终止各步在预算账本的状态、线程槽与组合层的 creator 和借出关系上的效果，是 `krepi/0.1/V04/T00` 规格中组合层从事务前状态的投影到写回后状态的投影的有限步序列，不改这些项的事务为零步：reap 为 L3 步，结算调用时的撤回为 L5 步，`ledger::charge` 与 `requeue` 的扣减为 L6 步，跨对象的次序与静止不在其内（[开工记录](../progress/history/krepi/2026-11-29-v04-t00-start.md#执行者写定)第 7 条；负责人第 204、207 项，[开工时的计划变更](krepi-id-migration.md#krepi01v04t00-开工时的计划变更2026-11-29)）。”
- 核对后不改：krepi/0.1/V06/T02（`koine@959e5ec2:plans/krepi-0.1.md:475`）：它的“预算转借期间总额不变”是实现层面的组合定理（`Krepi/Proofs` 下的组合模块与 premises），组合层只在规格上建本组件状态上的效果、在规格上证守恒，它照 D1 可以引用本任务的性质层；组合层不占它，是执行者类推负责人第 191 项对 krepi/0.1/V02/T00 组合层的确认所得的读法（负责人确认的只是那个组合层不占 0.2 条目），送审。[目标全集](krepi-target-scope.md)中“预算与借贷”“顺序组合”一行与 krepi/0.1/V04/T01、krepi/0.1/V06/T02 一行（`koine@959e5ec2:plans/krepi-target-scope.md:79`、:720）照第 191 项对同一 0.2 条目的读法不被占，0.2「证明：对象生命周期、等待与顺序组合」仍承接其余的借贷精化与顺序组合。krepi/0.1/V04/T01 与四个组合组件的精化任务（krepi/0.1/V06/T01、krepi/0.1/V08/T01、krepi/0.1/V09/T01、krepi/0.1/V11/T01）：组合层不由任何精化承接。krepi/0.1/V08/T00 的 D4：冻结入口仍为分派函数与 `validate`，分派契约把组合这些停止的 `entry`、`compose_return` 列为 OPEN、承接 0.2「证明：对象生命周期、等待与顺序组合」（`krepi@edfa3e4:docs/domains/runtime-sdk/dispatch/contract.md:1342–1344`），所加的一句是 D1 的要求，不改冻结入口与这两条 OPEN；分派所组合的 IPC、creation 与 lifecycle 的入口照 krepi/0.1/V06/T00、krepi/0.1/V09/T00、krepi/0.1/V11/T00 的对齐，整个转换的顺序组合仍归 0.2「证明：对象生命周期、等待与顺序组合」。krepi/0.1/V05/T00、krepi/0.1/V10/T00 中与 krepi/0.1/V02/T00 组合层对齐的一句：不在第 209 项之内，KD-293 仍由这两项承接。推进队列的位次也不改。

### 冻结分母与判定

krepi/0.1/V04/T00 的开工记录与本变更同一个 PR 合并，它的任务行不改，开工记录冻结 `{D1: 9, D3: 45, D4: 9}`；组合层不是目标的入口，它的见证不计入 D4，不增加计数。另四行都是 PLANNED，还没有冻结分母；所加与改写的句子由它们开工时的开工记录细化为判定（各自规格的事务在预算账本的状态、线程槽与组合层两项关系上的投影是对应 L 步的有限序列；krepi/0.1/V09/T00、krepi/0.1/V11/T00 在对象表、配额记录与抽象计数上的投影是对应 K 步的有限序列，可为零步）。依赖：krepi/0.1/V06/T00 原已依赖 krepi/0.1/V04/T00；krepi/0.1/V09/T00、krepi/0.1/V11/T00 加 krepi/0.1/V04/T00 后，推进队列中第 66、72 位仍在第 50 位之后，检查点 `v0.1.0-dev.4` 只多依赖更早的 `v0.1.0-dev.2`；krepi/0.1/V11/T00 加 krepi/0.1/V06/T00 后，第 72 位仍在第 55 位之后，所依赖的 `v0.1.0-dev.3` 早于 `v0.1.0-dev.4`，krepi/0.1/V06/T00 不直接也不间接依赖 krepi/0.1/V11/T00，没有成环。krepi/0.1/V08/T00 原不直接也不间接依赖 krepi/0.1/V04/T00，三项依赖都已 COMPLETE；加 krepi/0.1/V04/T00 后（第 210 项），第 64 位仍在第 50 位之后，所属检查点 `v0.1.0-dev.4` 只多依赖更早的 `v0.1.0-dev.2`，没有成环。四个任务行的行数、判据条数（各 6 条）、不含、预算与推进队列的位次都不变，没有新增或作废编号。

### 任务行以外的文字

- [0.1 状态](../progress/projects/krepi-0.1.md)：krepi/0.1/V04/T00 的状态行与“下一步”第 3 项随开工改写，链接开工记录与本节；“已决定”子表登 OD-K44（第 203–205 项）与 OD-K45（第 206–210 项）；KD-296、KD-297 改为 ABSORBED、移到“已处置”；KD-142 的“建议归属”末尾写明本任务纳入的部分，仍为 OPEN；KD-293 的承接任务改为 krepi/0.1/V05/T00、krepi/0.1/V10/T00，“建议归属”末尾写明依据，仍为 OPEN。另四行（krepi/0.1/V06/T00、krepi/0.1/V08/T00、krepi/0.1/V09/T00、krepi/0.1/V11/T00）的状态行仍为 PLANNED，各加一句链接本节。
- 本页“说明”一节中“krepi 编号的变更”一条。
- 依赖与预算：预算不变；`scripts/check_krepi_stages.py` 通过，check-docs 报告的依赖链深仍为 14。

# kyto 交付计划

项目键 `kyto`，显示名 `casξ · kyto`，实现仓库 `casxi-lab/kyto`。kyto（κύτος，容器、躯体）是 casξ 的结构设计：整机装配、外壳、键帽与按键机构、散热结构、参数化设计与打印试件、纸模与尺寸草模，以及试装记录。负责人于 2026-11-08 决定与电气设计 kyma 一起立项，两仓在 [ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md) 合入之后建立（过程见两个项目共用的 [立项记录](../progress/history/kyma/2026-11-08-founding.md)）。当前状态从 [0.1 阶段状态](../progress/projects/kyto-0.1.md) 进入。

本页只写与 [kyma 交付计划](kyma.md) 不同的规则；没有写到的同 kyma，读时把 kyma 换成 kyto。[任务边界与防扩张规则](../docs/governance/task-scoping.md) 的 TS-01–TS-19 适用于 kyto 的全部任务。

## 项目边界

- **交付范围**：[仓库地图](../docs/governance/repositories.md#仓库) 中 `casxi-lab/kyto` 一行的职责与验证。范围写在 [kyto 目标全集](kyto-target-scope.md)；0.1 只定工具链与形态，见 [0.1 阶段计划](kyto-0.1.md)。
- **不含**：电路、PCB、BOM 与电气测量归 kyma；温控阈值与关机策略归 krepi；界面归 kosmo。与真实系统的联合测试归 krepi。
- **仓库**、**公开仓库的写法**与 **CI**：同 kyma，仓库为 `casxi-lab/kyto`。

## 编号与文件

同 kyma，前缀换成 `kyto/`；发现登记 MD-01 起，登记在当前版本状态页的 [发现登记](../progress/projects/kyto-0.1.md#发现登记)，待负责人决定 OD-M01 起，登记在 [待负责人决定](../progress/projects/kyto-0.1.md#待负责人决定)，编号都跨版本接续（推荐默认）。版本计划为 `plans/kyto-<版本>.md`，状态页为 `progress/projects/kyto-<版本>.md`，[目标全集](kyto-target-scope.md) 不分配编号，历史记录在 `progress/history/kyto/`（随第一份 kyto 的记录建立）。

## 版本

kyto 从 0.1 起算。0.1 已实例化（1 个里程碑、2 个决策任务：两仓共用的工具链，以及纸模与尺寸草模比较的形态）；0.2 起未定，范围只写进 [目标全集](kyto-target-scope.md)。不设排期目标，0.1 不打标签，同 kyma。

| 版本 | 主题 | 内容 | 计划与状态 |
| --- | --- | --- | --- |
| 0.1 | 工具与结构草模 | 工具链提案与 CAD 工具 ADR（对 kyma 与 kyto 都有约束）；形态提案、纸模记录与形态 ADR；不画外壳模型，不打印，不采购 | [0.1 阶段计划](kyto-0.1.md)、[0.1 阶段状态](../progress/projects/kyto-0.1.md) |
| 0.2 起 | 未定 | 键帽与按键机构、外壳首版、装配与散热、打印件与试装，见目标全集 | [目标全集](kyto-target-scope.md)，未实例化 |

## 规则

### 任务行与执行

同 kyma 交付计划的 [任务行与执行](kyma.md#任务行与执行)，下列各项不同：

- **决策任务**：提案写在本仓库 `docs/proposals/kyto-cad-tools.md` 与 `docs/proposals/kyto-form.md`；工具链 ADR 定下的规则由同一任务写进 kyma 与 kyto 两个仓库，两个 PR 都计入预算。
- **共用判据**：kyto 的两份提案用 [kyto 0.1 阶段计划的共用判据](kyto-0.1.md#共用判据)，不引用 kyma 的共用判据。
- **草模**：纸模由负责人或负责人指定的人制作（ADR-0031 决策 14）。形态候选的尺寸表、布局图与纸模记录放在本仓库（提案与 `progress/history/kyto/`）；形态 ADR 合并后，只把选定形态的布局图与纸模记录入库 kyto `mockups/`（ADR-0031 决策 7）。照片放在项目组工件目录，记录写文件名与 SHA-256（推荐默认）。
- **样件**：kyto 0.1 没有样件；打印件与试装所用的器件取自 kyma 的样件登记。
- **条文对应**：同 kyma，发现登记与决策表读作当前版本状态页的发现登记（MD-01 起）与待负责人决定（OD-M01 起）。

### 护栏

同 kyma 交付计划的 [护栏](kyma.md#护栏)；护栏 2 的跨项目任务读作 `krepi/…`、`kyma/…`，跨项目的目标全集条目读作“krepi 目标全集 0.x「条目名」”“kyma 目标全集「条目名」”。护栏 4 中的设计提交与板卡读作模型提交与打印件或器件的编号，分别记录尺寸、干涉、打印与试装的结论。链深只计未完成任务、含自身，链深上限为 3；调整的规则同 kyma。

### 精简规则

同 kyma 交付计划的 [精简规则](kyma.md#精简规则)；PR 规模一条读作“单个 PR 只加一个零件的模型”。

## 验证分级

不适用，同 kyma。

## 跨项目关系

- **kyma**：形态提案用 kyma 三份提案的候选尺寸；kyma 的三份选型 ADR 以形态 ADR 为前提；工具链 ADR 对 kyma 同样有约束。IF-09 的尺寸源归 kyto，PCB 与电气源归 kyma，定版前按同一版本基准核对。
- **krepi**：装配与散热是 krepi 温控阈值的前提（krepi 目标全集的跨项目条目）；整机热与能耗的联合测量属于 krepi 0.3「整机验收」。
- **Linear**：同 kyma。

---
kind: adr
date: 2026-11-15
status: accepted
projects: [kyto]
relations:
  - {type: revises, adr: ADR-0031, part: "决策 5 的 runner 一句；决策 7 中工具的交期与到位条件的读法"}
basis: [docs/proposals/kyto-cad-tools.md, progress/history/kyto/2026-11-15-m00-t00-batch1.md]
---

# ADR-0047：kyto 设计工具检查的 runner 与工具链的试跑

- 日期：2026-11-15（America/Los_Angeles）；负责人的决定作于同日。
- 编号：0047。写作时 main（`13c1708`）上最大的编号是 0046；本机各 worktree、本地分支与 origin 的分支中没有占用 0047 的草稿。
- 状态：已采纳（经负责人批准后合并）。决策 1–4 为“负责人已定”，其中决策 3、4 中注明的小点为“会话推出”；决策 5 为“规则推出”。
- 后续变更：暂无。
- 依据：负责人 2026-11-15 在 `kyto/0.1/M00/T00` 批 1（[批次记录](../../progress/history/kyto/2026-11-15-m00-t00-batch1.md)，提案 [`kyto-cad-tools.md`](../proposals/kyto-cad-tools.md)）之后经提问作答。所选标签与会话的读法记在项目组工件目录 `kyto/0.1-line/decisions.md` 第 31–33 批，题面与选项说明在会话的提问记录中，要点照录如下。
  - 第 32 批，题面：“设计工具的检查改用托管 x86_64 runner（`ubuntu-24.04`），HIL 与 `cargo xtask check` 留在 arm，怎样落实？”所选：“重开 M00/T00 的选型”。选项说明为：先做计划变更，把 CP-T2 的到位条件改为 x86_64 runner，并准许在 kyto 的临时分支上试跑一次（不合入）；提案补上 x86_64 的事实与试跑结果，再按级 1 审一轮，之后重新请负责人选组合。这不是推荐项，推荐项为“写进 D5 的 ADR，选型后移”；另一选项为“先不改，维持只用 arm”。
  - 第 33 批：试跑“x86_64 与 arm 都试”（不是推荐项，推荐“只在 x86_64 上”）；内容“版本加最小导出加两次对比 (Recommended)”，选项说明写 KiCad 对官方仓库固定标签下的一块示例板跑 ERC、DRC、Gerber、钻孔、BOM、贴片与 STEP，三个机械 CAD 各用工作流中写的一个方块导出，同一输入导出两次比对字节，不往 kyto 加设计文件，结果存为工作流制品并记 SHA-256；预算“加 2 个，共 ≤4”（不是推荐项，推荐“加 1 个，共 ≤3”）；x86_64 作业是否 required“现在不定，交首个设计文件的任务 (Recommended)”。
  - 第 31 批的“暂不选定”由第 32 批搁置，没有记入 ADR。同批“四项规则：照提案的推荐默认 (Recommended)”没有被搁置，留给 D5 的 ADR。
- 关系：部分修订 [ADR-0031](0031-kyma-kyto-hardware-line.md) 决策 5 的 runner 一句（只用 `ubuntu-24.04-arm`）与决策 7 中工具的交期与到位条件的读法（托管 arm64 runner，决定 11）；ADR-0031 页首“后续变更”一条的注记随本 PR 加入。ADR-0031 决策 13（仓库检查只认 `cargo xtask check` 的收据）、ADR-0018 决策 9（krepi 的 CI）与 ADR-0029 决策 4 不变。
- 基线：casxi-build main@`13c1708`；kyto main@`f447c36`（只读）。
- 公开性：本 ADR 在私有的 casxi-build 中。kyto 的文档与试跑分支不写本 ADR 的编号、任务编号与经过。

## 背景

1. kyto 的 CI 只用托管 `ubuntu-24.04-arm`（`plans/kyto.md:20`、`:165`），来自 ADR-0031 决策 5（规则推出，同 ADR-0029 决策 4），最初是 krepi 的 ADR-0018 决策 9：公开仓库的标准 arm64 runner 免费，工具链清单按主机分 linux-aarch64 与 darwin-arm64 两栏。记录中没有拿 CAD 工具权衡过这一点。GitHub 的文档写公开仓库的标准托管 runner 免费、不限量（`kyto-cad-tools.md` 出处 `gh-hosted:286`）；x64 的 `ubuntu-24.04` 与 arm64 的 `ubuntu-24.04-arm` 同列于该页的标准 runner 表（`gh-hosted:300–306`、`:323–328`）。
2. ADR-0031 决策 7 把工具的到位条件读作“能在托管 runner 上无界面运行”，交期读作在 macOS 与托管 arm64 runner 上的可得性（决定 11）；`kyto/0.1/M00/T00` 的 CP-T2 照此冻结为 `ubuntu-24.04-arm`。
3. 批 1 的提案（casxi-build#421，main `04e47f3`）写明三个组合在托管 arm runner 上能否无界面运行都未知，共同的难点在 KiCad：arm64 上只有 PPA（旧版 1–2 天后删除）与 Flathub（要先装 Flatpak），KiCad 的官方容器（10.x）与 AppImage 都只有 x86-64。
4. 项目组工件目录 `kyto/0.1-m00-t00/sources/` 中已保存的副本另显示：FreeCAD 1.1.4 的发布资产有 `FreeCAD_1.1.4-Linux-x86_64-py311.AppImage`（820,812,280 字节）；OpenSCAD 2021.01 与 2026.11-RC0 都有 x86_64 AppImage（`openscad-dl-data/releases.js`、`rc.js`）。这些事实由提案的补充按出处规则写入，本 ADR 不作比较。

## 决策

1. **设计工具检查的 runner（负责人已定，第 32 批）。** kyto 中设计工具的检查（KiCad 与所选机械 CAD 的规则检查、制造输出、STEP 与打印模型的导出与可重现检查）可以在托管 `ubuntu-24.04`（x86_64）作业中运行。HIL 软件与 `cargo xtask check` 仍只用 `ubuntu-24.04-arm`。仍只用 GitHub 托管 runner，不自建 runner。
2. **工具链比较的交期与到位条件（负责人已定，第 32、33 批）。** 工具的交期读作许可、费用以及在 macOS、托管 `ubuntu-24.04` 与托管 `ubuntu-24.04-arm` 上的可得性；到位条件读作固定的版本能在负责人 Mac 上安装、能在托管 `ubuntu-24.04` 上无界面运行，`ubuntu-24.04-arm` 上能否运行一并写出作对照。负责人 Mac 上不安装候选工具（第 28 批）不变。
3. **一次试跑（负责人已定，第 32、33 批）。** 准许在 kyto 的一个临时分支上试跑一次（一个分支、一个工作流；只为改正工作流自身的错误可以重跑，连同首次至多 3 次运行，会话推出）：
   - 同一个工作流按矩阵在 `ubuntu-24.04` 与 `ubuntu-24.04-arm` 上运行；
   - 每个工具装上提案所列的固定版本（按开发者的途径，会话推出），核对版本与摘要，再无界面做一次最小导出：KiCad 对官方仓库固定标签下的一块示例板（记标签与 SHA-256）跑 ERC、DRC、Gerber、钻孔、BOM、贴片坐标与 STEP；三个机械 CAD 各对工作流中写的一个方块导出 STEP 或 STL、3MF；同一输入导出两次，比对字节；
   - 不开 PR，不合入，不往 kyto 加任何设计文件；结果存为工作流制品并记 SHA-256；用完删除分支，制品下载到项目组工件目录（会话推出）；
   - 试跑是比较输入，在提案中写作“试跑（日期）”，只作 `kyto/0.1/M00/T00` D1、D3 的出处；它不是仓库检查（护栏 4），也不是 HIL 收据（会话推出）。
4. **作业的名称与 required（负责人已定，第 33 批）。** 设计工具 x86_64 作业的名称、是否 required 与规则集怎样改，由首个设计文件随附工具检查的任务定（kyto 目标全集「屏幕与键盘模块原型」「外壳首版」，会话推出）。在那之前 kyto main 不加这一作业，required 检查仍只有 `cargo xtask check`；护栏 4 认哪些收据随 required 一并定（会话推出）。
5. **计划变更（规则推出）。** 随本 ADR 在同一 PR 中改写 `plans/kyto.md` 的 CI 一条，`plans/kyto-0.1.md` 的 CP-T2、M00 一节的导言与 `kyto/0.1/M00/T00` 的交付物、D1、D3、D4 与预算（≤4 PR），逐处见 [计划变更记录](../../progress/history/kyto/2026-11-15-m00-t00-runner-plan-change.md)。

## 不采纳的方案

- **写进 D5 的 ADR，选型后移（推荐项）。** 负责人没有取：选定在本任务内重做。
- **先不改，维持只用 arm（选项原文）。** 负责人没有取。
- **只在 x86_64 上试跑（推荐项）。** 负责人取两种 runner 都试，以 arm 的结果作对照。
- **加 1 个，共 ≤3（推荐项）。** 负责人取“加 2 个，共 ≤4”。

## 未改变的事项

- `cargo xtask check` 的作业名、runner 与规则集；护栏 4；ADR-0018 决策 9 与 krepi、kalyx、kosmo 的 CI。
- 负责人 Mac 上不安装候选工具；不自建 runner；公开仓库的写法。
- `kyto/0.1/M00/T00` 的 D2、D5、D6；批 1 的提案已合入的内容（补充只加写与改写受影响的格）。

## 后果与取舍

- **收益**：KiCad 在 x86_64 上有专为 `kicad-cli` 准备的官方容器，可以按摘要固定；FreeCAD 与 OpenSCAD 也有 x86_64 的开发者构建。试跑把三个组合的到位条件从“未知”变成有记录的结果。
- **代价**：kyto 以后同时用两种 runner；同一工具在负责人 Mac（arm64）与 runner（x86_64）上是两份构建，导出能否一致仍待试跑与首个设计文件核对。本任务多 2 个 PR 的预算、多一轮评审与一次试跑；试跑分支删除后，运行记录仍留在 kyto 公开的 Actions 历史中。

## 复核条件

- 试跑显示所有组合在 `ubuntu-24.04` 上都不能无界面运行时；
- 首个设计文件随附工具检查、定作业名与 required 时；
- GitHub 改变公开仓库标准 runner 的收费或架构时。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随一个 PR 合入，经负责人批准后合并。同一 PR 还有 ADR-0031 页首的注记、计划变更记录、`plans/kyto.md` 与 `plans/kyto-0.1.md` 的改写、kyto 0.1 状态页的改写与 MD-19 的登记。不计入任务预算（TS-03）。
- 合入后，`kyto/0.1/M00/T00` 的批 2 交付提案的补充与试跑记录。

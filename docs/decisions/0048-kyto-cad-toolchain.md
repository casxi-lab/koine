---
kind: adr
date: 2026-11-15
status: partially-superseded
projects: [kyto]
relations:
  - {type: within, adr: ADR-0047, part: "决策 1、2"}
  - {type: applies, adr: ADR-0031, part: "复核条件第 3 条"}
  - {type: applies, adr: ADR-0041, part: "决策 43 表的 DB46"}
  - {type: implements, adr: ADR-0036, part: "决策 10 的 CAD 脚本一句"}
delivers: ["kyto/0.1/M00/T00#D5"]
concludes: [OD-M02]
basis: [docs/proposals/kyto-cad-tools.md, progress/history/kyto/2026-11-15-m00-t00-batch2.md]
---

# ADR-0048：kyto 的 PCB 与机械 CAD 工具链

- 日期：2026-11-15（America/Los_Angeles）；负责人的决定作于同日。
- 编号：0048。写作时 main（`8924fb7`）上最大的编号是 0047；本机各 worktree、本地分支与 origin 的分支中没有占用 0048 的草稿。
- 状态：已采纳（经负责人批准后合并）。决策 1–6 为“负责人已定”，其中注明的小点为“规则推出”；决策 7 为“规则推出”。
- 后续变更：2026-12-24 [ADR-0124](0124-kyto-design-checks.md) 部分取代决策 1 的 KiCad 版本号与决策 2 的 KiCad 版本、容器的清单摘要和所用的容器变体：升到 KiCad 10.0.9，托管作业改用带三维模型的官方容器；决策 2、3 留给首个设计文件任务的几处由它写定。其余各条不变，正文不改。
- 依据：`kyto/0.1/M00/T00` 的比较提案 [`kyto-cad-tools.md`](../proposals/kyto-cad-tools.md)（批 1，#421；批 2 的补充，#425；试跑的偏差另见 [批 2 记录](../../progress/history/kyto/2026-11-15-m00-t00-batch2.md)），以及负责人 2026-11-15 经提问作答（OD-M02）。所选标签与会话的读法记在项目组工件目录 `kyto/0.1-line/decisions.md` 第 36 批，题面与选项说明在会话的提问记录中，要点照录如下。
  - 题面：“kyto 的 CAD 工具链（M00/T00 D5 的 ADR）选哪个组合？PCB 工具三组都是 KiCad 10.0.8。提案本身不推荐组合，推荐项是会话按提案与补充（含试跑）的事实给的建议。”所选：“组合 3：KiCad + build123d (Recommended)”。另两个组合（KiCad + FreeCAD、KiCad + OpenSCAD）与“暂不选定”没有取。
  - 题面：“ADR 的四项规则照提案的推荐默认写吗？其中版本固定一条已由补充改写……”所选：“照推荐默认，含改写的版本固定 (Recommended)”。选项说明：“版本固定、源文件与导出、语言、大文件四项都照提案写。导出规则对 KiCad 的板 STEP 与 3MF 不成立，这一点在 ADR 里注明，留给首个设计文件的任务处理”。
  - 题面：“试跑有两处没做到 ADR-0047 决策 3 的写法……怎样处理？”所选：“照实记录，不补 (Recommended)”。
  - 此前第 31 批的“暂不选定”由第 32 批搁置（[ADR-0047](0047-kyto-design-tool-runners.md) 的依据），不再有效。
- 关系：在 ADR-0047 准许的 runner 分工之内选定工具（设计工具的检查用托管 `ubuntu-24.04`）；按 ADR-0036 决策 10（CAD 脚本的语言随 CAD 工具 ADR 定）写定脚本与工具的语言，HIL 软件仍用 Rust；大文件规则采用 ADR-0041 决策 43 表 DB46 的推荐默认，另加原生设计源一条；ADR-0031 复核条件第 3 条（CAD 工具 ADR 合入时复核检查入口与许可划分）的结论写在决策 7。四份 ADR 的正文都不改；这些关系不要求页首注记，本 PR 不加。
- 基线：casxi-build main@`8924fb7`；kyto main@`f447c36`（只读）。
- 公开性：本 ADR 在私有的 casxi-build 中。kyto 的文档只写选定的工具、版本与规则（D6），不写候选、比较、费用与本 ADR 的编号。

## 背景

1. `kyto/0.1/M00/T00` 的任务行 D5：负责人 ADR 选定 1 个组合，或记录暂不选定与理由；写版本固定方式、源文件格式与导出规则、脚本与工具的语言（HIL 软件除外）、大文件规则；同一提交更新接口清单“尚待决策”的“PCB/机械 CAD 工具”一行（[0.1 阶段计划](../../plans/kyto-0.1.md)）。
2. 提案比较了三个组合，PCB 工具都是 KiCad（负责人第 28 批），版本为 10.0.8，机械 CAD 分别为 FreeCAD 1.1.4、OpenSCAD 2021.01（RC0 另列）与 build123d 0.13.0。提案本身不推荐组合（R16）。
3. 补充按 ADR-0047 在托管 `ubuntu-24.04` 与 `ubuntu-24.04-arm` 上各试跑了一次。与本决定有关的结果（提案“补充”一节）：
   - KiCad 10.0.8（x86_64 用官方容器）与 build123d 0.13.0 都能无界面运行；
   - build123d 的 STEP（给定 `timestamp=`）与 STL 在两次之间、两种 runner 之间都逐字节相同；
   - KiCad 的 Gerber、钻孔与报告在同一 runner 上规范化日期后相同；板的 STEP 规范化后仍不同，缺三维模型时仍退出 0；
   - build123d 的 3MF 的 UUID 每次不同（工作流没有传 `uuid_value`）；
   - 试跑没有核对 build123d 所装轮子的摘要。

## 决策

1. **工具链（负责人已定，第 36 批）。** kyto 的 PCB 设计工具为 KiCad 10.0.8，机械 CAD 为 build123d 0.13.0（以 Python 代码建模、建在 OCCT 上的库）。不用 FreeCAD、OpenSCAD 与 KiCad StepUp。电气与机械之间以 KiCad 导出的 STEP（或 BREP）交给 build123d，回程以 build123d 写出的 DXF 或 SVG 在 KiCad 中导入（提案 D2 的组合 3；KiCad 一侧只能在图形界面中导入，往返保真：未知）。本决定约束 kyto 的全部设计文件与模型，含 `bench/` 下实验台硬件的设计文件（R20）。
2. **版本固定方式（负责人已定，第 36 批，提案推荐默认，含补充改写的一条）。**
   - 每个工具固定一个精确版本，kyto 登记它在两处的取得途径与摘要。
   - 负责人 Mac 上：KiCad 用版本化的 dmg 加 SHA-256（摘要取自 KiCad 在 GitHub 的源码镜像的发布附件），build123d 用 PyPI 的版本加文件哈希。
   - 托管 `ubuntu-24.04` 上（ADR-0047）只用能按摘要或哈希核对、且不随新版发布而删除的途径：KiCad 用官方容器按清单摘要（10.0.8 的 linux/amd64 清单 `sha256:05f6ac957e351bbbd9e1f9c996be997f61948ed9f94e0c3cab336bfcaf60161c`），build123d 用 PyPI 的版本加哈希。
   - 不用只保留当前版本的途径（KiCad 的 PPA）与开发快照作固定。
   - 升级版本作为单独的改动，连同两处的摘要一起提交；发布修订的输出按决策 5 重新生成与存放。
   - Python 的小版本在 `>=3.11,<3.15` 之内取一个固定（提案推荐默认的语言一项，试跑用的是镜像的 3.12.3）；规则推出：取哪一个，由首个设计文件随附工具检查的任务写定。
   - 规则推出：符号、封装与三维模型库的固定，也由该任务写定。试跑中两种 runner 上的 ERC 违例数不同（1 与 114，arm 没有装推荐的 kicad-libraries），两边导出的板 STEP 都缺 67 个三维模型而退出 0；由此读作检查与导出的结果随安装方式与库而变（推理，提案）。
3. **源文件格式与导出规则（负责人已定，第 36 批，提案推荐默认）。**
   - 设计源只有工具的原生源文件，手工编辑只在源文件上：
     - KiCad 的 `.kicad_sch`、`.kicad_pcb`、`.kicad_sym`、`.kicad_mod`、`.kicad_pro`、`.kicad_dru`，用输出作业时加 `.kicad_jobset`；`.kicad_prl`、`fp-info-cache` 与 `.history` 不作设计源；
     - build123d 的模型 `.py`。
   - 制造输出、STEP 与打印模型用固定版本的工具从已提交的修订生成，不手改。生成只有一个入口，为 kyto `xtask` 的一个子命令，本机与托管 CI 用同一入口（规则推出，同决策 4；子命令名与实施属首个设计文件）。
   - KiCad 用命令行导出：Gerber、Excellon 钻孔（`--excellon-min-header`）、BOM（CSV）、贴片坐标（`--format csv`）、fab 层 PDF 与板的 STEP。能用选项去掉的时间与版本字段都去掉。build123d 的 STEP 用 `timestamp=` 给定固定值。
   - 导出规则：同一提交的两次导出，在下列已知字段规范化后应逐字节相同。
     - KiCad：Gerber 的 `G04 … date` 与 `TF.CreationDate`、作业文件、IPC-2581 与 ODB++ 的日期、PDF 的 `/CreationDate`、STEP 头部的时间戳；
     - build123d：STEP 头部的时间戳（导出时已用 `timestamp=` 固定为同一值）。
   - 负责人已定（第 36 批所选选项的说明）：这一条对 KiCad 的板 STEP 与 build123d 的 3MF 不成立（试跑：前者规范化后仍不同，后者的 UUID 每次不同；工作流没有给 `Mesher.add_shape` 传 `uuid_value`，传了能否相同未经试跑）。这两项检查的判定方式，由首个设计文件随附工具检查的任务定。
   - `.gitattributes` 与工具的 `.gitignore` 规则不在本 ADR。
4. **脚本与工具的语言（负责人已定，第 36 批，提案推荐默认）。**
   - 仓库检查中设计工具的步骤用 Rust 写在 `xtask/`，以子进程调用 `kicad-cli` 与运行 build123d 的 Python 程序，按退出码与 JSON 报告判定（KiCad 的 ERC、DRC 加 `--exit-code-violations`）。
   - 模型语言是 Python：模型 `.py` 放在设计文件的路径（CERN-OHL-P-2.0）；供 xtask 调用的辅助脚本放在 `xtask/` 或 `tools/`（MIT）。依赖树全部按版本加哈希固定（pip 的 `--require-hashes`）；规则推出：带哈希的依赖锁定文件同样放在 `xtask/` 或 `tools/`（MIT）。
   - 不用 KiCad 的 SWIG 与 IPC API。检查不调用 build123d 的 `export_to_pcbway`（它连接制造商的服务）。
   - HIL 软件仍用 Rust（ADR-0036 决策 10）。
5. **大文件规则（负责人已定，第 36 批，提案推荐默认；制造输出部分同 ADR-0041 决策 43 表的 DB46，原生设计源一条是提案对 DB46 的补充）。**
   - 发布修订的文本类制造输出（Gerber、钻孔、BOM、贴片坐标）入库；STEP、打印模型与照片作 release asset，仓库只留清单（文件名、大小、SHA-256、生成所用的提交与工具版本）。建 release 须负责人授权。不用大文件扩展。
   - 原生设计源都入库，不作 release asset。
   - 手工测量的原始文件仍放项目组工件目录（ADR-0041 决策 37）。
   - 第三方参照模型（CM5、CM5 Lite 的 STEP，CM5IO 包中的器件模型）在许可核对之前不入库，只记下载地址与 SHA-256。
6. **试跑的偏差（负责人已定，第 36 批）。** 试跑与 ADR-0047 决策 3 不同的两处照提案与[批 2 记录](../../progress/history/kyto/2026-11-15-m00-t00-batch2.md)所写，不再试跑：
   - arm 上的 KiCad PPA 与两种 runner 上的 build123d 没有核对摘要；
   - 示例板只以 git 对象号标识。
   依赖的哈希锁定在首个设计文件随附工具检查时落实。
7. **随附改动与复核结论（规则推出）。**
   - 同一 PR：
     - 接口清单“尚待决策”的“PCB/机械 CAD 工具”一行移出，选定的工具写进 IF-09 的说明段并指向本 ADR；
     - 提案 YAML 改 `status: decided`、加 `decided_by: ADR-0048`；
     - 状态页 OD-M02 移到“已决定”；
     - 决策记录勾选 D5。
   - D6 由 1 个 kyto PR 按本 ADR 改写开工记录所列的 L2–L7，英文，不写编号与过程。kyto 的 `docs/scope.md:97`、`CONTRIBUTING.md:49–50` 与 `AGENTS.md:55–57`、`:107` 对能导出 STEP 的组合仍成立，不改（R24）。
   - ADR-0031 复核条件第 3 条的结论：
     - 检查入口仍是 `cargo xtask check`，设计工具的检查将另有一个 x86_64 作业（ADR-0047），并多一个 Python 环境；
     - 许可划分不变：模型 `.py` 属 CERN-OHL-P-2.0，xtask 与工具脚本属 MIT。
     - 首个设计文件入库时的复核属那时的任务。

## 不采纳的方案

- **KiCad + FreeCAD。** 负责人没有取。提案中的代价：`.FCStd` 是 zip，不是文本，同一模型保存两次字节不同；STEP 时间戳没有见到固定选项；1.1.4 是 1.1.x 最后一个计划内的维护版。
- **KiCad + OpenSCAD。** 负责人没有取。提案中的代价：不支持 STEP；没有一个版本在 Mac 与 runner 上都有开发者的原生构建。
- **暂不选定。** 负责人没有取（第 31 批选过，第 32 批搁置）。

## 未改变的事项

- ADR-0047 的 runner 分工；`cargo xtask check` 的作业名与规则集；设计工具 x86_64 作业的名称与 required（ADR-0047 决策 4）。
- 首个设计文件、工具检查、`.gitattributes` 与 `.gitignore` 规则（kyto 目标全集「屏幕与键盘模块原型」「外壳首版」）。
- 负责人 Mac 上没有安装任何工具；能否安装仍是未知；本机安装与核对须负责人准许（第 28 批、R15），留给首个设计文件的任务。

## 后果与取舍

- **收益**：两边的设计源都是文本，可以差分与评审；build123d 的 STEP 与 STL 在试跑中（一个 10 × 20 × 5 mm 方块）两次之间、两种 runner 之间逐字节相同，结构模型 PR 的 CI 可重现检查有现成的基础；两工具在托管 runner 上都能无界面运行（试跑）。
- **代价**：
  - 机械设计只能写代码建模，没有图形界面，查看要另用工具；
  - 多一种语言（Python）与一棵要按哈希锁定的依赖树（试跑中 58 个包）；
  - KiCad 的板 STEP 在试跑中规范化后仍不同，缺三维模型时导出仍成功；
  - 板框等回到 KiCad 只能在图形界面中导入 DXF 或 SVG，往返保真：未知；
  - 官方容器与 PyPI 文件的保留期都未知（P09）；
  - 负责人 Mac 与 runner 上的 KiCad 是两份构建。

## 复核条件

- 首个设计文件随附工具检查时：
  - Python 小版本、依赖锁定、库的固定与导出检查的判定方式写定之后；
  - 经负责人准许后在其 Mac 上的本机核对结果。
- KiCad 或 build123d 发布新的主版本，或 KiCad 的官方容器停止提供 x86_64 构建时。
- build123d 的维护出现中断（例如半年以上没有发布），或它的 OCP 依赖停止提供 macOS arm64 与 Linux x86_64（`ubuntu-24.04`）的轮子时。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随一个 PR 合入，经负责人批准后合并。同一 PR 还有接口清单的改写、提案 YAML、状态页与[决策记录](../../progress/history/kyto/2026-11-15-m00-t00-decision.md)。不计入任务预算（TS-03）。
- 合入后，`kyto/0.1/M00/T00` 的下一批（kyto，级 0）按决策 7 交付 D6，关闭记录随之。

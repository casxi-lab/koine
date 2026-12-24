---
kind: adr
date: 2026-12-24
status: accepted
projects: [kyto]
relations:
  - {type: partially-supersedes, adr: ADR-0048, part: "决策 1 的 KiCad 版本号；决策 2 的 KiCad 版本、容器的清单摘要与所用的容器变体"}
  - {type: revises, adr: ADR-0031, part: "决策 13 的一句：仓库检查只认托管 CI 的 `cargo xtask check` 收据"}
  - {type: implements, adr: ADR-0047, part: "决策 4 的作业名、是否必过与护栏 4 认哪些收据"}
  - {type: implements, adr: ADR-0048, part: "决策 2 的 Python 小版本与库的固定、决策 3 的 STEP 与 3MF 怎样判"}
delivers: ["kyto/0.2/E00/T00#D5"]
concludes: ["OD-M43", "OD-M46"]
basis: [progress/history/kyto/2026-12-23-e00-t00-start.md, progress/data/kyto-0.2/e00-t00-readings.tsv]
---

# ADR-0124：kyto 设计文件的检查（作业 `design files`、KiCad 10.0.9、库的固定与导出的判法）

- 日期：2026-12-24（America/Los_Angeles）；负责人选容器变体作于 2026-12-23，把作业设为必过作于 2026-12-24。
- 编号：0124，由 kyto 的项目会话从台账领取；合并之前以 `id verify` 核对没有撞号。
- 状态：已采纳。标“负责人已定”的直接来自下列回答；标“规则推出”的由任务行与先例推出；标“设计定”的是写作时的选择。全文由 kyto 的项目会话照负责人的授权（`OD-M52`）定，负责人没有看过全文。
- 后续变更：暂无。
- 依据：任务行 `kyto/0.2/E00/T00` D5、D6，[开工记录](../../progress/history/kyto/2026-12-23-e00-t00-start.md)与冻结的[读法](../../progress/data/kyto-0.2/e00-t00-readings.tsv) R04–R06、R10、R11；负责人的回答存于项目组工件目录 `kyto/0.1-line/owner-answers/`，不入库：
  - 第 220 批题 1（`owner-answers-kyto-220.json`，SHA-256 `1cffdec81eaeb6a10f1fceea24553575e93d671667910defac87f987350c146e`，`OD-M43`）：KiCad 容器用带三维模型的；
  - 第 222 批题 1（`owner-answers-kyto-222.json`，SHA-256 `44cfa11ec5a00f02f666801d4b0218d8b2513cfea7998c74a0cd2b5376c8fe04`，`OD-M46`）：`design files` 现在就设为必过，只授权这一次改动；
  - 第 224 批（`owner-answers-kyto-224.json`，SHA-256 `e37add65df076a6f608c547521961c854da4136bec4b6802bf7207306bcb176b`，`OD-M52`）：到 2026-12-25T14:48:53Z 为止，kyto 0.2 的决定与合并由项目会话定。
- 关系：部分取代 [ADR-0048](0048-kyto-cad-toolchain.md) 决策 1 的 KiCad 版本号，与决策 2 的 KiCad 版本、容器的清单摘要和变体，其余各条不变；修订 [ADR-0031](0031-kyma-kyto-hardware-line.md) 决策 13 的一句，仓库检查认的收据由一个作业加到两个。两份的页首注记随本 PR 加入。落实 [ADR-0047](0047-kyto-design-tool-runners.md) 决策 4 与 ADR-0048 决策 2、3 留给本任务的几处，三份 ADR 的正文都不改。
- 基线：`koine@14425f11d`；`kyto@3a9ebbbe`。
- 公开性：koine 与 kyto 都是公开仓库；本 ADR 不写金额、凭据与个人信息。kyto 的文档不写本 ADR 的编号。

## 背景

1. ADR-0047 决策 4 与 ADR-0048 决策 2、3 把几件事留给首个设计文件随附工具检查的任务：作业名与是否必过，护栏 4 认哪些收据，Python 小版本，依赖与库怎样固定，板的 STEP 与 3MF 怎样判。
2. KiCad 10.0.9 已发布。10.0.8 的命令行检查里，线宽与间距规则用到 `fromTo()` 时一直不生效，也不报错；10.0.9 修了（上游提交 `0f12a2fc12`）。kyto 那时还没有设计文件，升级不用重新生成任何输出。
3. KiCad 官方容器有两种：不带三维模型的约 816 MB，带的约 1,451 MB（压缩后，2026-12-24 读自 Docker Hub）。板上器件的模型找不到时，KiCad 只在日志里写一行，STEP 照样导出、退出码为 0。ADR-0048 决策 2 写的是不带模型的那一种。
4. 作业在 kyto 的 main 上第一次跑成是 2026-12-24 的运行 [51589930909](https://github.com/casxi-lab/kyto/actions/runs/51589930909)，用 2 分 50 秒；同时跑的 `cargo xtask check` 用 1 分 28 秒。

## 决策

1. **作业名与必过（必过：负责人已定，`OD-M46`；作业名：规则推出，任务行 D2；其余设计定）。** 作业叫 `design files`，在 kyto 的 `.github/workflows/check.yml` 中，跑在托管 `ubuntu-24.04`，命令是 `cargo xtask design`。每个指向 `main` 的 PR 与每次推送到 `main` 都跑，不按路径跳过：跳过的作业会被规则集当成通过。它与 `cargo xtask check` 同为 `main` 的必过检查，从 2026-12-24T13:19:02Z 改好规则集时起；改前改后各读了一次，只多这一项。以后要从规则集里拿掉或再改，另行请负责人授权。
2. **护栏 4 认哪些收据（规则推出：任务行 D5）。** 仓库检查认两个托管作业的收据：`ubuntu-24.04-arm` 上的 `cargo xtask check` 与 `ubuntu-24.04` 上的 `design files`。任务行要求设为必过之前每个 PR 写运行 ID：那段时间合入的只有引入它的 `kyto#34`，在被合并的 head 上的运行是 [51588856124](https://github.com/casxi-lab/kyto/actions/runs/51588856124)。设计文件只有后一个作业能查（KiCad 的官方容器只有 x86_64），所以要认它的收据。以后作业被拿出规则集的期间，照样每个 PR 在正文写它在被合并的 head 上的运行 ID，没有通过不合并（设计定）。
3. **KiCad 10.0.9（规则推出：任务行 D1）。** KiCad 由 10.0.8 升到 10.0.9，理由见背景 2；build123d 仍是 0.13.0。KiCad 的版本、取得途径与摘要和 build123d 的版本只登记在 kyto 的 `xtask/design-tools.toml`；`cargo xtask check` 核对工作流、四处文档与依赖清单，和它不同就失败。
   - 负责人 Mac：`kicad-unified-universal-10.0.9.dmg`，SHA-256 `1d4ee0a26649559b257616255f1efbfbf4094ebd3fe493bb72cf7a5a6a8ec742`。取自发布附件登记的摘要，没有下载核对。
   - 托管 runner：`kicad/kicad` 的 linux/amd64 清单 `sha256:84c0217c45469c2b4498aae97e927d784b0325c1b31c3f17a59a0a20417c5372`（标签 `10.0.9-full`）。
4. **库怎样固定（负责人已定容器变体，`OD-M43`；其余设计定）。** 用带三维模型的容器变体（标签 `10.0.9-full`）。KiCad 自带的符号、封装与三维模型库随它的清单摘要一起固定，工程只经 KiCad 的库变量引用；自建的库放在 kyto 仓库，用相对工程的路径引用。检查拒绝指向某台机器的路径。
5. **Python（设计定）。** 小版本取 3.12，与 runner 自带的相同。build123d 与它依赖的包逐个写明版本与 SHA-256，放在 `xtask/design/requirements.txt`，以 `--require-hashes` 安装。
6. **板的 STEP 怎样判（设计定）。** 同一块板导出两次，比三样：实体数相同且不为 0；体积相差不超过百万分之一；包围盒的各个坐标相差不超过 0.000001 mm。不逐字节比，是因为去掉日期之后，KiCad 每次写出的次序仍然不同。导出日志里有缺三维模型的一行就失败；封装根本没有写三维模型的，KiCad 不报，检查看不出来，要人看。Gerber、钻孔、BOM 与贴片坐标仍照 ADR-0048 决策 3，去掉日期后逐字节比。
7. **3MF 不产出（设计定）。** 打印模型用 STEP 与 STL。build123d 每次给 3MF 写新的标识，两次导出不同，而打印并不需要 3MF。
8. **复核结论（规则推出：任务行 D5）。**
   - ADR-0047 的复核条件“定作业名与 required 时”：已满足，结论是决策 1、2。用托管 `ubuntu-24.04` 的一条维持。
   - ADR-0048 的复核条件“首个设计文件随附工具检查时”：Python、依赖、库与导出的判法已由决策 4–7 写定；工具链、源文件格式、语言与大文件几条维持。在负责人 Mac 上核对结果一项没有做：本任务不在那台机器上安装 KiCad。

## 不采纳的方案

- **等试画板做完再设为必过，或者不设**（第 222 批题 1 的另外两个选项）。这期间靠合并的人看结果，漏看一次，坏的设计文件就进了 main。
- **护栏 4 仍只认 `cargo xtask check`。** 设计文件的检查结果就没有认可的收据。
- **留在 KiCad 10.0.8。** 带 `fromTo()` 的线宽与间距规则悄悄失效。
- **板的 STEP 逐字节比。** 同一块板导出两次也不会通过。
- **不带三维模型的容器，模型逐个入库。** 每加一种器件都要先核对模型的许可，再登记与存放。
- **不带三维模型的容器，STEP 只含电路板本身。** 外壳看不到器件的高度。
- **给 3MF 传固定的标识。** 能否两次相同没有试过，而打印用 STL 就够。
- **按改动的路径决定跑不跑。** 整个工作流被跳过时，必过检查一直等着，合不进去；作业被跳过时又算通过。

## 未改变的事项

- `cargo xtask check` 的作业名、runner 与它在规则集里的位置。
- ADR-0048 的源文件格式、导出规则、语言与大文件规则；`kicad-cli` 仍带 `--exit-code-violations`，另读 JSON 报告，判法写在 kyto 的 `CONTRIBUTING.md`。
- 实验台的收据与护栏 4 的其余各句。
- 许可按路径的划分。ADR-0031 复核条件第 3 条要求首个设计文件入库时复核检查入口与许可划分：检查入口多了 `cargo xtask design`（决策 1），许可维持，检查用的小工程在 `xtask/` 下，照 MIT。

## 后果与取舍

- **收益**：每个 PR 都有同一套工具查过的结果；版本只登记在一处，别处写得不同时检查会失败；封装写了三维模型而找不到时会被挡下。
- **代价**：每个 PR 要等这个作业，按 6 次运行比原来多等 34 秒到 2 分 41 秒，估计每多一块板再多约 1 分钟；作业依赖 Docker Hub 与 PyPI，两处出故障时要重跑。

## 复核条件

- KiCad 或 build123d 升级版本时。
- 作业超过 10 分钟，或因取不到容器连续失败时。
- 在负责人 Mac 上第一次装好 KiCad 10.0.9 时：核对本机与作业的结果是否相同。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随一个 PR 合入，不计入任务预算（TS-03）。同一 PR 改 [`plans/kyto.md`](../../plans/kyto.md) 的 CI 一条与护栏 4、[`interfaces.md`](../architecture/interfaces.md) 中 IF-09 一段的版本号，并在 ADR-0048 与 ADR-0031 页首加注记，ADR-0048 的 `status` 改为 `partially-superseded`。
- 检查在 kyto 的两个 PR 中实现：`kyto#29`（合入 `kyto@e5afd94d`）与 `kyto#34`（合入 `kyto@f1d3ac15`）。kyto 文档里“还不是必过”的两句已随 `kyto#37` 改（`kyto@0a93b795`）。`design files` 在 main 上首次通过的运行：[51589930909](https://github.com/casxi-lab/kyto/actions/runs/51589930909)。

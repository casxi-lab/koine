---
kind: proposal
status: decided
task: kyto/0.1/M00/T00
batch: 1
criteria: [D1, D2, D3]
decided_by: [ADR-0048]
---

# kyto PCB 与机械 CAD 工具链：比较提案

- **性质**：`kyto/0.1/M00/T00` 批 1 的比较提案，覆盖判据 D1–D3（CP-T2 的交期与到位条件随 D3 写），交负责人 ADR（D5）；D4 是本提案按级 1 审完并合入。三个候选组合都以 KiCad 为 PCB 设计工具，机械 CAD 分别为 FreeCAD、OpenSCAD 与 build123d。这一组成由负责人 2026-11-15 选定（第 28 批，读法 R01）；build123d 按 R01 的筛选规则从 CadQuery 与 build123d 中取出（见[代码建模工具的取舍](#代码建模工具的取舍)）。本提案只比较，不采购，不建账户，不申请试用，不联系开发者或厂商（CP-W、R16）；没有在负责人 Mac 上安装任何工具，也没有在托管 runner 上试跑（第 28 批，R15），D2、D3 中出处没写的都写“未知”。批 2 按 [ADR-0047](../decisions/0047-kyto-design-tool-runners.md) 在两种托管 runner 上试跑了一次，并补写 x86_64 runner 的事实，见[补充](#补充x86_64-runner-与一次试跑)；补充改写的格写明“补充”，其余照批 1。[推荐默认](#推荐默认)是起草建议，不是决定，也不选组合。候选、版本与费用只写在本仓库（CP-W）。本提案不增加任何任务的交付物或判据（TS-01）。
- **判据与读法**：任务行 `casxi-build@bb4fb9bb:plans/kyto-0.1.md:124`，共用判据 CP-T1、CP-T2、CP-W（`casxi-build@bb4fb9bb:plans/kyto-0.1.md:45–46`、`:49`），[开工记录](../../progress/history/kyto/2026-11-15-m00-t00-start.md) 与它冻结的数据文件：读法 R01–R24（[m00-t00-readings.tsv](../../progress/data/kyto-0.1/m00-t00-readings.tsv)）、参数 P01–P25（[m00-t00-parameters.tsv](../../progress/data/kyto-0.1/m00-t00-parameters.tsv)）、平台与记录出处（[m00-t00-sources.tsv](../../progress/data/kyto-0.1/m00-t00-sources.tsv)）、D6 的文档位置（[m00-t00-doc-locations.tsv](../../progress/data/kyto-0.1/m00-t00-doc-locations.tsv)）。下文的“P11”“R13”“L3”指这些数据文件中的条目。
- **基线**：casxi-build `main@bb4fb9b`，本文 casxi-build 文件的行号都按这个提交；它与开工记录的基线 `780ff63` 相比只多了开工记录 PR 的文件（开工记录、四个数据文件、数据目录的 README 与 kyto 0.1 状态页），本文所引的其他文件未变。kyto 的文件按开工记录的基线 `kyto@f447c36`。补充的基线是 casxi-build `main@a3425ec`（ADR-0047 与随它的计划变更），所引 casxi-build 的其他行号不变。资料的查询日期都是 2026-11-15（America/Los_Angeles），取页时间写 UTC（2026-11-15T09:41Z–11:15Z；第 1 轮审查后补取 kicad-packages3D 的递归树，12:09Z–12:11Z；补充的取页 21:22:49Z–21:33:03Z，见 `b2-x86-trial-prep/access.txt`），逐项见[出处](#出处)。
- **用途**：D5 负责人 ADR 的比较输入：ADR 选定 1 个组合或记录暂不选定与理由，并写版本固定方式、源文件格式与导出规则、脚本与工具的语言（HIL 软件除外）与大文件规则（R20）；ADR 合并后，D6 按 ADR 改写 kyto 文档中 L2–L7 所列各处（R22）。
- **写法**：
  - 每格写出处 id（见[出处](#出处)）与行、节或字段。HTML 页写 `id:行`，行号按项目组工件目录 `kyto/0.1-m00-t00/renderings/` 中的渲染文本计（每行开头即行号）；源码与官方仓库中的文件写 `仓库@标签:路径:行`，如 `kicad@10.0.8:…`、`FreeCAD@1.1.4:…`、`os-2101:…`、`os-rc0:…`（id 在出处表中展开为仓库、标签与提交）；JSON 写 id 加字段名；ZIP 包写 id 加包内路径；PDF 写节与页（p.n 为页脚印的页码）。casxi-build 文件写 `路径:行`，路径相对仓库根；kyto 文件写 `kyto@f447c36:路径:行`。
  - 标签（R03）：“官方”是开发者的发布页、下载页、手册、发布说明、许可文件、官方仓库与官方软件包索引；“源码”是官方仓库在所注标签上的代码的字面行为，只读，没有运行；“计算”是由保存的 JSON、目录、清单或源码检索算出的结果，写所用输入；“推理”是由条文推出、出处没有直接写明的结论；“非官方”是社区或发行版的途径；“出处并列，未作结论”是 R13 要求并列的开发者要求与 gh-arm-image 的条目；“试跑（2026-11-15）”是 ADR-0047 决策 3 准许的一次试跑所示的结果（[补充](#补充x86_64-runner-与一次试跑)），只作比较输入，不是仓库检查，下文简写为“试跑”；“源码并列，未作结论”指手册与开发者文档未写、只并列源码所示的内容，该项的结论仍按格中前文（多为未知）；“未知”是出处没有写，不估计，不推断。同一参数有两个值时两值都写，不择一（汇总见[两值并存与资料中的不一致](#两值并存与资料中的不一致)）。
  - 机械 CAD 的 P10 按 R04 的原句写“不适用（PCB 工具的要求）”，P05、P06、P11、P12、P18 写“不适用（PCB 工具的参数）”，KiCad 的 P08 写“不适用（机械 CAD 的参数）”（R01、R04、R08）。D1、D3 按工具写，KiCad 在三个组合中只写一次；D2 与 CP-T2 按组合写（R01、R13）。
  - 第三方指南、论坛与检索摘要不作出处；项目组工件目录中的范围分析、工具初筛与研究底稿是工作底稿，本提案不引用，事实都回到开发者的资料（R02）。

## 背景

CP-W 不要求“前提”一节（R16）。下列负责人决定（按决策号）与 kyto 计划的现行规则只作背景：

- **ADR-0039 决策 14**：CM5 载板对 PCB 工具的三项要求（0.4 mm 间距板对板连接器的封装与三维模型、差分对与阻抗控制、层数）作 D1 的细化，判据不改（`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:101`）；开工记录把它们写成 P10–P12（R04–R06）。“0.4 mm 间距”是 ADR 的措辞，不作间距的出处（R04）。
- **ADR-0041 决策 19**：电气设计源评审级，DRC、ERC 的结果按护栏 4 另记；结构模型 PR 按级 1 评审，另要求 CI 的可重现检查通过（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:152`；`casxi-build@bb4fb9bb:plans/kyto.md:183–184`）。这是 P18、P19 与 R12 所写后果的背景。
- **ADR-0041 决策 20**：带 CM5 连接器的板从第一块起外协贴片（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:155`）。这是 P05、P06 的背景（R07）；本提案不选板厂，不写板厂专用的列名、格式与插件。
- **kyto 的 CI**：只用托管 runner `ubuntu-24.04-arm`，required 检查是 `cargo xtask check`（`casxi-build@bb4fb9bb:plans/kyto.md:20`）；仓库检查只认托管 CI 的收据，本机运行只用于迭代（护栏 4，`casxi-build@bb4fb9bb:plans/kyto.md:165`）。

## 候选

| 组合 | PCB 设计工具 | 机械 CAD 工具 | 辅助 |
| --- | --- | --- | --- |
| 组合 1 | KiCad 10.0.8 | FreeCAD 1.1.4 | KiCad StepUp（FreeCAD 插件，可选，没有发布版本，按提交 `3db98be` 写） |
| 组合 2 | KiCad 10.0.8 | OpenSCAD 2021.01（候选版 2026.11-RC0 另列） | 无 |
| 组合 3 | KiCad 10.0.8 | build123d 0.13.0（Python 库） | 无 |

版本都是查询日最新的稳定版，候选版与另一系列另写一行（R03）。起草期间没有追新版。

### 代码建模工具的取舍

R01 的筛选规则：工具本身或其原生依赖在开发者的发布页或官方软件包索引上同时有 macOS arm64 与 Linux aarch64 构建（依赖取该工具版本所要求的版本，纯 Python 轮子视为两平台通用）；多于 1 个通过时，取开发者文档或源码写明能固定 STEP 导出时间戳的（R12）。

| 步骤 | build123d 0.13.0 | CadQuery 2.8.0 |
| --- | --- | --- |
| 本体 | `build123d-0.13.0-py3-none-any.whl`，纯 Python（`b3d-pypi` urls） | `cadquery-2.8.0-py3-none-any.whl`，纯 Python（`cq-pypi` urls） |
| 所要求的原生依赖 | `cadquery-ocp-novtk>=8.0,<8.1`（`b3d-pyproject:36`；`b3d-pypi` requires_dist）；范围内最新为 8.0.1.1.0，上传于 2026-10-05（`ocp-pypi-proj`） | `cadquery-ocp>=7.9.3.1,<8.0`（`cq-setup:29`）；范围内最新为 7.9.3.1.1（范围内只有 7.9.3.1 与 7.9.3.1.1，计算，`cq-ocp-pypi-proj` releases），上传于 2026-05-28（`cq-ocp-pypi`） |
| 第 1 步：两平台构建（以 cp312 为例） | `cadquery_ocp_novtk-8.0.1.1.0-cp312-cp312-macosx_11_0_arm64.whl` 与 `…-cp312-cp312-manylinux_2_28_aarch64.whl`（`ocp-pypi`）；3MF 依赖按平台分开：macOS 取 `lib3mf-2.5.0-py3-none-macosx_10_9_universal2.whl`，Linux aarch64 取 `py_lib3mf-2.5.0-cp312-cp312-manylinux_2_24_aarch64.manylinux_2_28_aarch64.whl`（`b3d-pyproject:53–57`；`lib3mf-pypi`；`pylib3mf-pypi`）。依赖树按 cp311–cp314 逐包检查：每个 Python 版本 59 个包，57 个两平台都有轮子，另两个是按平台分开的 3MF 依赖（上句），没有只发源码包或缺两平台构建的原生依赖（计算，`pypi-deps`）。通过 | `cadquery_ocp-7.9.3.1.1-cp312-cp312-macosx_11_0_arm64.whl` 与 `…-cp312-cp312-manylinux_2_31_aarch64.whl`（`cq-ocp-pypi`）；它依赖的 `vtk==9.6.2` 两平台都有轮子（`cq-vtk-pypi`）；依赖树同样检查：每个 Python 版本 44 个包，都两平台有轮子，结论相同（计算，`pypi-deps`）。通过 |
| 第 2 步：能否固定 STEP 时间戳（R12） | 能。源码：`export_step` 有仅限关键字参数 `timestamp`（缺省 None）（`b3d-exp3d:364–372`），`:409–422` 用 `APIHeaderSection_MakeHeader` 与 `header.SetTimeStamp` 写入头部；文档的函数签名列出了它（`b3d-doc-ie:266`）；两项测试断言头部时间戳等于给定值（`b3d-test:160–181`） | 没有写明。`Shape.exportStep`（`cq-shapes:517–559`）、`exportAssembly` 与 `exportStepMeta`（`cq-asm:62–166`、`:169–344`）只有 write_pcurves、precision_mode、unit、outputUnit、fuzzy_tol、glue、name_geometries 等选项；2.8.0 轮子全部 .py（36 个）中检索 timestamp、MakeHeader、SetTimeStamp 为 0 处（计算，`cq-whl`）；文档的 STEP 导出一节（`cq-doc-ie:138–152`）也没有 |
| 结果 | 取 | 不列 |

第 3 步（在提案中写取舍理由）不触发：第 2 步之后只剩 build123d。依赖树的逐包检查只说明没有原生依赖缺构建，不是可安装的锁定集。

### 未列的工具

各用一句写明理由（R01），不占名额，不入比较表：

- **LibrePCB**：负责人第 28 批定三个组合都以 KiCad 为 PCB 工具；另，LibrePCB（查询日最新 2.1.1，2026-06-12，`lpcb-rel`）的官方路线图把 “Length-matched traces” 列为长期目标（`lpcb-roadmap:47–52`），ADR-0039 决策 14 所要的长度匹配（R05）在它的资料中尚是目标（推理）。
- **Horizon EDA**：负责人第 28 批定三个组合都以 KiCad 为 PCB 工具；另，Horizon EDA（查询日最新 v2.7.2，2025-12-05，`hz-rel`）的 FAQ 对 “Does it run on Mac OS?” 答 “In short, no.”（`hz-faq:86–87`），网站写它 “runs on Linux and Windows”（`hz-site:6`），达不到 CP-T2 到位条件中“能在负责人 Mac 上安装”一项（推理）。
- **SolveSpace**：负责人第 28 批所定的机械 CAD 是 FreeCAD、OpenSCAD 与从 CadQuery、build123d 中按 R01 取出的一个以代码建模的工具，SolveSpace（查询日最新 v3.3，2026-10-21，`ss-rel`）的仓库 README 把它写作 “a parametric 2d/3d CAD tool”（`ss-readme:9–10`），不在这一组成与 R01 的筛选范围内。
- **CadQuery**：CadQuery 2.8.0 也通过了 R01 的平台筛选（它所要求的 `cadquery-ocp` 7.9.3.1.1 在 PyPI 上有 `macosx_11_0_arm64` 与 `manylinux_2_31_aarch64` 轮子，`cq-ocp-pypi`），但它的 STEP 导出只有 write_pcurves、precision_mode、unit、outputUnit 等选项，开发者的文档和源码都没有写明能固定 STEP 头部的时间戳（`cq-shapes:517–559`、`cq-asm:62–344`、`cq-doc-ie:138–152`；轮子检索，`cq-whl`），所以按 R01 第 2 步取 build123d。

### 一览

| 项 | KiCad 10.0.8 | FreeCAD 1.1.4 | OpenSCAD 2021.01（RC0） | build123d 0.13.0 |
| --- | --- | --- | --- | --- |
| 许可（P03） | GPL-3.0-or-later；库 CC-BY-SA-4.0 加例外 | 多种写法并存，源文件头为 LGPL-2.1-or-later | 多种写法并存（GPL-2.0 加 CGAL 例外、GPL-3.0+ 等） | Apache-2.0；轮子内 OCCT 另有许可 |
| 原生源文件（P04） | 文本（S 表达式、JSON） | `.FCStd` 是 zip，不是文本 | `.scad` 文本 | `.py` 文本 |
| STEP（P07） | 板的导出（命令行） | 导出与导入（Python） | 无 | 导出与导入（Python） |
| 打印模型（P08） | 不适用 | STL、3MF（Python） | STL、3MF（命令行） | STL、3MF（Python） |
| 自动化接口（P17） | `kicad-cli` | `freecadcmd` 运行 Python 脚本 | `openscad` 命令行 | 只有 Python API |
| macOS arm64 官方构建（P23） | universal dmg | arm64 dmg | 2021.01 只有 Intel；RC0 为 universal | PyPI 轮子 |
| aarch64 Linux 官方途径（P23） | PPA（只保留当前版本）、Flathub；容器与 AppImage 没有 arm64 | AppImage、Flathub、Snap | 2021.01：Docker 镜像、AppImage；RC0：没有 | PyPI 轮子 |
| x86_64 Linux 官方途径（P23，补充） | 官方容器（按摘要）、AppImage、PPA、Flathub | AppImage、Flathub、Snap | 2021.01：AppImage、Docker 镜像；RC0：AppImage | PyPI 轮子 |
| runner 上无界面运行（P20，补充） | 两种 runner 都能（试跑） | 两种都能（试跑） | 2021.01 两种都能；RC0 在 x86_64 上不加系统包时不能启动（试跑） | 两种都能（试跑） |

## D1：工具参数

### KiCad 10.0.8

| 编号 | 项 | KiCad 10.0.8 | 出处 |
| --- | --- | --- | --- |
| P01 | 工具、开发者、类别、组合 | KiCad；开发者署名 “The KiCad Development Team”；Flathub 条目的 developer_name 为 “The KiCad Developers”，以网站 kicad.org 核验；类别：PCB 设计工具；三个组合都用（第 28 批，R01） | `kc-rel:23`；`fh-kicad`（appstream 的 developer_name 与 metadata 中的 flathub::verification） |
| P02 | 稳定版 | 10.0.8，10.0 系列的 “bug fix release”；标签 10.0.8 指向提交 `e432beac2668303194ba2040274f9e5efe773fc0`（2026-10-29）；发布说明 Published 2026-10-30；发布页 https://www.kicad.org/blog/2026/10/KiCad-10.0.8-Release/ ；查询 2026-11-15，10:52:42Z 复查标签列表，最新仍为 10.0.8 | `kc-rel:21–28`；`kc-tag`；`kc-tags`（tags-recheck.json 第 1 项） |
| P02 | 候选版 | 查询日没有比 10.0.8 新的标签（计算） | `kc-tags` |
| P02 | 另一系列 | 9.0：9.0.9 RC1 的发布说明写 “This will be the last bug fix release of the 9.0 branch now that version 10 has been released”；9.0.9 发布说明 Published 2026-04-28；标签列表另有 9.0.9.1（2026-05-14），没有找到它的发布说明（两值并存） | `kc-rc909:25`；`kc-rel909:21–24`；`kc-tags`（tags.json） |
| P02 | 开发系列与节奏 | 标签 10.99.0 的说明为 “Begin version 11 development”（2026-03-19），只有 nightly；每年一个主版本，主版本 “usually bringing file format changes that prevent downgrading” | `kc-tags`；`kc-dl-distros:24`、`:27` |
| P03 | 程序 | GPL-3.0-or-later（Flathub 的 project_license）；LICENSE.README：“The majority of KiCad's source code is developed and distributed under the terms of the GPLv3 or later”，另列 Apache-2.0、BOOSTv1、ISC、MIT、BSD 等第三方代码；官网许可页同义 | `fh-kicad`（project_license）；`kicad@10.0.8:LICENSE.README:1–7`、`:11–58`；`kc-lic:24` |
| P03 | 官方库（符号、封装、三维模型） | CC-BY-SA-4.0 加一项例外：用库数据做出的设计与生成文件免除许可第 3 条；把库或其部分作为集合再分发时例外不适用 | `kc-liblic:23–28`；`kicad-footprints@10.0.8:LICENSE.md:3–7`、`:19`；`kc-3d`（LICENSE-tag-10.0.8.md:3–7） |
| P03 | 文档、绑定与镜像 | 文档：GPL 第 3 版或更高，或 CC-BY 3.0 或更高；官方 Python 绑定 kicad-python 0.8.0：MIT；官方容器镜像的标签 `org.opencontainers.image.licenses='GPL-3.0-or-later'`。照写，不判断兼容（R14） | `kc-lic:26`；`kc-py`（license_expression）；`kicad-docker@131ab51:Dockerfile.10.0-stable:138` |
| P04 | 原生源文件 | 原理图 `.kicad_sch`、板 `.kicad_pcb`、符号 `.kicad_sym`、封装 `.kicad_mod`：S 表达式文本（“Human readability is a design goal”）；项目文件 `.kicad_pro`：JSON；自定义规则 `.kicad_dru`：基于 S 表达式的文本，手册要求与 `.kicad_pcb`、`.kicad_pro` 一起提交到版本控制，并写它由 KiCad 管理、不应在外部编辑器中编辑；输出作业 `.kicad_jobset`：手册只写它是 jobset 定义文件（`kc-man:493–494`），格式手册未写；源码并列，未作结论：JSON（`kicad@10.0.8:common/jobs/jobset.h:147`）。除 `.kicad_jobset` 外都是文本，可按版本差分 | `kc-sexpr:37`、`:49`；`kc-man:426–494`；`kc-settings:16–17`、`:33–38`；`kc-pcb:5404–5415`、`:5421`；`kicad@10.0.8:common/jobs/jobset.h:147` |
| P04 | 规则、网络类与叠层的存放 | 叠层在 `.kicad_pcb` 的 `setup` 段 `stackup`；自定义规则在 `.kicad_dru`（上一行）。开发者文档写项目文件 `.kicad_pro` 的多个部分以嵌套设置存放，其中有 `NET_SETTINGS` 与 `BOARD_DESIGN_SETTINGS`，又写 Board / Schematic Setup 对话框中的多数设置存于项目文件，没有写各项；网络类、调谐配置与 Board Setup 的约束各存在哪个文件与键：手册与文件格式文档未写，未知；源码并列，未作结论：`.kicad_pro` 的 `net_settings`、`tuning_profiles`、`board.design_settings`。DRC、ERC 豁免的存放见 P18 | `kc-pcbfmt:113–117`、`:150–156`；`kc-settings:33–38`、`:59–61`、`:136–148`；源码：`kicad@10.0.8:common/project/project_file.cpp:173`、`:178`；`pcbnew/board.cpp:102` |
| P04 | 不须入版本控制的文件 | `.kicad_prl`（本地设置）、`fp-info-cache`；本地历史的 `.history` 目录可排除 | `kc-man:486–490`、`:532–536`、`:296–301` |
| P04 | 差分与合并辅助 | 开发者提供的差分辅助：手册中未见（项目管理器的 Git 集成有提交、推送、拉取与切换分支，没有写差分查看）；能否合并、保存后的差分噪声（UUID、重排）：未知 | `kc-man:393–412` |
| P05 | Gerber | 有：`kicad-cli pcb export gerbers`，每层一个文件；默认用 X2 扩展（源码：作业默认 `use_x2_format` 为 true），`--no-x2` 不用；另默认生成 Gerber 作业文件，CLI 选项表中没有关闭它的选项 | `kc-cli:798–909`、`:876–879`、`:803`；`kicad@10.0.8:common/jobs/job_export_pcb_gerber.cpp:29`；`common/jobs/job_export_pcb_gerbers.cpp:28` |
| P05 | 钻孔 | 有：`kicad-cli pcb export drill`，Excellon（默认）或 Gerber；可分出金属化与非金属化孔（`--excellon-separate-th`），可生成钻孔图与钻孔报告 | `kc-cli:536–627` |
| P05 | IPC-2581 | 有：`kicad-cli pcb export ipc2581`，B 或 C 版（默认 C），可压缩为 ZIP | `kc-cli:1006–1071` |
| P05 | ODB++ | 有：`kicad-cli pcb export odb`，压缩方式 none、zip（默认）、tgz | `kc-cli:1094–1141` |
| P05 | 另有 | IPC-D-356 网表（`pcb export ipcd356`）；GenCAD（`pcb export gencad`） | `kc-cli:1072–1093`、`:760–797` |
| P06 | BOM | 有：`kicad-cli sch export bom`，CSV，字段、列名、分组、排序与分隔符可选，默认字段 “Reference,Value,Footprint,QUANTITY,DNP” | `kc-cli:2540–2600` |
| P06 | 贴片坐标 | 有：`kicad-cli pcb export pos`，格式 ascii（默认）、csv、gerber；可选面与单位，可只取表贴件、排除通孔件或 DNP；csv 的表头为 `Ref,Val,Package,PosX,PosY,Rot,Side`（源码），即位号、X、Y、角度与面 | `kc-cli:1374–1437`；`kicad@10.0.8:pcbnew/exporters/place_file_exporter.cpp:180–186` |
| P06 | 装配图（PDF） | 没有名为装配图的命令；`kicad-cli pcb export pdf` 按所选层导出 PDF（单文件、多页或每层一个文件），fab 层可标示 DNP；用它导出 F.Fab、B.Fab 作装配图属推理 | `kc-cli:1142–1172`；`kc-pcb:2866–2872` |
| P06 | 只能在图形界面导出的 | P05、P06 所列各项都有命令；IDFv3 只有图形界面（P13） | `kc-pcb:3017–3025`；`kc-cli:24–71`（命令表） |
| P07 | STEP | 板的导出：`kicad-cli pcb export step`，板体加封装所挂的三维模型，可选外层走线与过孔、焊盘、铺铜、内层铜、丝印与阻焊，可按位号或网络过滤，原点可选（栅格原点、钻孔原点或指定坐标）；同类子命令另有 `stpz`、`brep`、`xao`、`glb`、`stl`、`ply`、`u3d`、`vrml`、`3dpdf`。板级没有 STEP 导入：`kicad-cli pcb import` 只收其他 PCB 工具的板文件，STEP 只作封装的三维模型挂入（P10） | `kc-cli:1628–1717`、`:24–71`、`:2274–2315`；`kc-pcb:3799–3803` |
| P08 | 打印模型 | 不适用（机械 CAD 的参数）；另有 `kicad-cli pcb export stl` | `kc-cli:1718–1723` |
| P09 | macOS（arm64） | 官方 dmg `kicad-unified-universal-10.0.8.dmg`（1,405,602,755 字节）。downloads.kicad.org 的稳定版列表保留旧版（最早列到 4.0.0），下载页与该列表都不列校验值；下载页的七个镜像链接中，GitHub 一项指向 KiCad 在 GitHub 的源码镜像的 10.0.8 发布附件（计算），附件带 GitHub 记录的摘要 `sha256:501d3e2933a385f1833497469f55326662df7e5d40401239826c40d6fa583f16`；“版本化链接加 SHA-256”由这两项组合而来（推理）。非官方：Homebrew cask `kicad` 10.0.8 指向同一附件、同一 SHA-256 | `kc-dl-mac:23–41`（链接按 HTML:379–409）；`kc-dl-macold:4–11`、`:706–711`；`kc-mirror`（assets 的 digest）；`brew-kicad` |
| P09 | ubuntu-24.04-arm | 官方 PPA `ppa:kicad/kicad-10.0-releases`：noble/arm64 的 `kicad 10.0.8~ubuntu24.04.1` 于 2026-10-29 发布；noble/arm64 从 10.0.4 起才有；被取代的版本约 1–2 天后删除（例：10.0.7 于 2026-10-29T20:18Z 被取代，10-31T02:23Z 删除，计算）；公开 PPA 的快照 “retained for approximately two weeks”；按包版本固定只在该版本仍在 PPA 或快照中时可行（推理）。官方 Flathub `org.kicad.KiCad`（KiCad 写 “FlatPak is officially supported by KiCad”）：10.0.8 有 aarch64，`flatpak update --commit=COMMIT` 可固定到提交，旧提交保留多久：未知。官方容器镜像（Docker Hub、GHCR）的 10.0.x 都只有 amd64（计算）；官方 AppImage 只供 “Linux x86-64 systems” | `kc-dl-distros:33–37`、`:74–78`；`kc-ppa`（binaries-all，计算）；`lp-snap:371–373`；`fh-kicad`；`fp-cmd:3726–3727`；`dh-kicad`；`ghcr-kicad`；`kc-dl-linux:23` |
| P09 | ubuntu-24.04（x86_64，补充） | 官方容器 `kicad/kicad:10.0.8`：标签的清单列表 `sha256:3f4a01786dfbe803a65f345c3342b765db9add913f5e9448f8356793714ddc34` 只含 linux/amd64 一项，其清单 `sha256:05f6ac957e351bbbd9e1f9c996be997f61948ed9f94e0c3cab336bfcaf60161c` 可按摘要拉取；`10.0.8-full` 另含三维模型库（清单列表 `sha256:4ae56a2c3202334383ab70ad698c649d7a9e2b7ba207088b2a38eca40a2b4e84`；源码：`include_3d` 时安装 kicad-packages3D，发布作业以该参数构建并打 `-full` 标签，标准镜像的说明写含 “the stock symbol and footprint libraries”）。Flathub `org.kicad.KiCad` 有 x86_64，固定方式同上一行。官方 AppImage 只供 “Linux x86-64 systems”，其固定方式：未取。官方 PPA 的 noble/amd64 同样有 `10.0.8~ubuntu24.04.1`，取代与删除的规则同上一行。保留期：Docker Hub 与 GHCR 都没有写，未知 | `dh-kicad`；`ghcr-kicad`；`kicad-docker@131ab51:Dockerfile.10.0-stable:112–126`、`:139`；`kicad-docker@131ab51:.gitlab-ci.yml:83`、`:88`；`fh-kicad`（arches）；`kc-dl-linux:23`；`kc-ppa`（binaries-all） |
| P10 | 官方封装库 | kicad-footprints 10.0.8（提交 `a337146e090931ad1176e20ed0b7100990fac5fa`）的 155 个 `.pretty`、15,468 个 `.kicad_mod` 中检索 “10164227” 为 0 处，文件名中也没有（计算）；`Connector_Amphenol.pretty` 只有 `Amphenol_M8S-03PMMR-SF8001` 一个封装。两种连接器（10164227-1001A1RLF 与 10164227-1004A1RLF，`cm5-ds` §4.1.1）都没有 | `kc-fp`（检索，计算） |
| P10 | 官方三维模型库 | kicad-packages3D 10.0.8（提交 `8975715167d1a76f9b44be155ac02326f704cdbb`）：没有。全库递归树 7,427 项（108 个目录、7,256 个 `.step`）的路径中检索 “10164227” 为 0 处，两种连接器都没有（计算）；根目录 115 项中没有 `Connector_Amphenol.3dshapes`，该路径返回 404 | `kc-3d-tree`（检索，计算）；`kc-3d`（tree-root-tag-10.0.8、tree-Connector_Amphenol-tag-10.0.8） |
| P10 | 库所声明的许可 | 两库都是 CC-BY-SA-4.0 加例外（P03），照写，不判断 | 同 P03 |
| P10 | 库中相近的封装（只照写名称） | `Connector_Hirose_DF40.pretty`：`Hirose_DF40C-100DS-0.4V_2x50_P0.4mm`、`Hirose_DF40HC(3.0)-100DS-0.4V_2x50_P0.4mm`、`Hirose_DF40C-100DP-0.4V_2x50-1MP_P0.4mm`；`Connector_Samtec.pretty`：`Samtec_SS4-50-3.00-x-D-K-xR_2x50_P0.4mm_Socket`、`Samtec_SS4-50-3.50-x-D-K-xR_2x50_P0.4mm_Socket`。它们引用的 `.step` 在 packages3D 10.0.8 中不存在（`Connector_Hirose_DF40.3dshapes` 返回 404；`Connector_Samtec.3dshapes` 只有 1 个别的模型，计算）；手册写标准库中许多封装尚无模型文件，但可能已写上将来模型的路径。不判断能否替用（R04） | `kc-fp`（检索，计算）；`kicad-footprints@10.0.8:Connector_Hirose_DF40.pretty/Hirose_DF40C-100DS-0.4V_2x50_P0.4mm.kicad_mod:796`；`kc-3d`、`kc-3d-tree`；`kc-pcb:2467`、`:3813` |
| P10 | 制造商公开页面 | 未取得：Amphenol 产品页对普通请求返回 Cloudflare 质询页（HTTP 403），同站其他地址也是 403；是否提供封装或三维模型、格式与是否须账户：未知 | `amph` |
| P10 | CM5IO 设计文件 | 门户中 CM5 IO Board 的 Design Files 列两个 ZIP，都标 “Updated 6 Oct 2025”：RP-007514-DD-2 “rpi-cm5io Kicad” 与 RP-008099-DD-1 “CM5 IO Board, revision 2, KiCAD files.”。按两包的文件清单：都有 `CM5IO.3dshapes/10164227-1001a1rlf.stp`（扩展名 `.stp`，即 STEP，2,724,486 字节）与 `CM5IO.pretty/Raspberry-Pi-5-Compute-Module.kicad_mod`（扩展名 `.kicad_mod`，即 KiCad 封装，P04）；这个封装是否为 10164227 连接器的封装：未知（文件名不含型号）；两包中都没有以 10164227-1004 命名的文件（计算，清单）。只按清单写，不在工具中打开，不复制（R04、R10）；许可属 C11（不含） | `rpi-pip-cm5io:21–35`；`rpi-cm5io-1`、`rpi-cm5io-2`（ZIP 清单） |
| P10 | 能否挂外部 STEP 模型 | 能：封装属性的 3D Models 页可挂外部模型，格式为 STEP、VRML 或 IDF，路径可用 `${KIPRJMOD}` 等路径变量；模型也可嵌入 | `kc-pcb:3799–3803`、`:3817` |
| P10 | 间距 | 未知（制造商资料未取得；ADR-0039 的 “0.4 mm” 不作出处，R04） | `amph` |
| P11 | 差分对布线 | 有交互式差分对布线器；差分对是同一基名加 `+`/`-` 或 `P`/`N` 后缀的网络（不能混用）；对内间距取设计规则 | `kc-pcb:187`、`:1312–1340` |
| P11 | 按网络类的线宽与间距；90 Ω、100 Ω 两类 | 每个网络类有间距、线宽、过孔与差分对尺寸；KiCad 10 新增调谐配置（Tuning profiles）：按信号层定义单端或差分的线宽、差分间距与单位延时，可设目标阻抗，在 Net Classes 页分配给网络类，布线器按它取线宽与间距。每个配置一个目标阻抗，两类阻抗可各建一个配置并分给各自的网络类（推理） | `kc-pcb:544`、`:483–495`、`:553`；`kc-rel10:52` |
| P11 | 长度与偏斜的调整 | 单线长度、差分对长度与差分对偏斜三种调整工具；差分对长度调整只作用于耦合段；可按时域调谐（由调谐配置的单位延时与叠层算出） | `kc-pcb:1344–1345`、`:1357`、`:497`、`:1395`、`:1409–1411` |
| P11 | DRC 的对内、对间检查 | 对内：自定义规则 `skew` 加 `within_diff_pairs` 时，对每个差分对分别检查长度差；对间：`skew` 不加 `within_diff_pairs` 时，对规则条件匹配的所有网络检查长度差（手册例为总线），用于差分对之间属推理；另有 `diff_pair_gap`（只在平行段检查）、`diff_pair_uncoupled`、`length`；长度、偏斜与对内间距三类违例默认严重级别为 Error；网络类的差分对间距只供布线器用，不产生 DRC 违例；调谐配置生成的几何检查默认 Ignore，须改为 Warning 或 Error | `kc-pcb:5796–5814`、`:5687–5702`、`:5752–5758`、`:2250–2276`、`:1502`、`:553` |
| P11 | 叠层编辑 | Board Setup 的 Physical Stackup 页：铜层数，介质、阻焊与丝印层的物理参数；介质厚度可按总厚自动调整，可锁定个别层 | `kc-pcb:391–396` |
| P11 | 阻抗计算及其方法 | 有：调谐配置中的计算器按目标阻抗与信号层到参考层的叠层厚度算线宽与间距（差分对须手填其中一项），一个参考层按微带线、两个按带状线；也可手填外部工具算出的值。方法为解析公式（源码）：耦合带状线的注释所据为 S. B. Cohn 1954、1955 年的论文，耦合微带线引 Atwater 1989、Jansen 1978、Kirschning 与 Jansen 1984，单端两类没有写所据文献；有无场求解器：手册未写 | `kc-pcb:488`、`:512–515`；`kicad@10.0.8:pcbnew/dialogs/panel_setup_tuning_profile_info.h:230–239`；`common/transline_calculations/coupled_stripline.h:28–34`；`common/transline_calculations/coupled_microstrip.h:78–118` |
| P11 | 存放的文件；不能表达的 | 叠层在 `.kicad_pcb`（`kc-pcbfmt:150–156`），自定义规则在 `.kicad_dru`（文本，`kc-pcb:5404–5415`、`:5421`）；网络类与调谐配置存放的文件与键：手册未写，未知（开发者文档与源码的并列见 P04）；DRC 约束表与违例表中没有以阻抗本身为对象的检查，DRC 查的是几何、长度与偏斜（推理）；无界面 DRC 是否检查这些规则见 P18 | `kc-pcbfmt:150–156`；`kc-pcb:5404–5415`、`:5421`；P04；`kc-pcb:5644` 起（约束表）、`:2250–2276` |
| P11 | 对照 cm5-ds | 对照规则（R05）逐项照写：90 Ω：PCIe（对内 0.1 mm，§2.3.1）、USB 3.0（对内 0.1 mm，§2.4、§2.4.1）、USB 2.0（对内 0.15 mm，§2.4.2）；100 Ω：以太网（对内 0.15 mm，对间差小于 50 mm 时一般不须匹配，§2.2.1）、HDMI（对内 0.15 mm、对间 25 mm，§2.5.1）、MIPI CSI 与 DSI（对内 0.15 mm，§2.5.2）；总述见 §4.2.2。可分别写成两个调谐配置、对应网络类与 `skew` 规则（推理）。不设计叠层，不算阻抗，不选板厂 | `cm5-ds` §2.2.1、§2.3.1、§2.4、§2.4.1、§2.4.2、§2.5.1、§2.5.2、§4.2.2 |
| P12 | 层数 | 铜层上限 32（另有 14 个技术层与 13 个通用绘图层）；只支持偶数铜层的叠层，奇数层须取下一个偶数；叠层编辑可选 2、4、…、32，常量 `MAX_CU_LAYERS` 为 32（源码），与铜层上限一致；许可档对层数或板面积的限制：无：KiCad 是自由软件，以 GPL 第 3 版或更高发布（`kc-lic:24`），同页 GPL 正文 “explicitly affirms your unlimited permission to run the unmodified Program”（`kc-lic:66`）；板面积：内部分辨率 1 nm、32 位整数，板可到约 4 m × 4 m | `kc-pcb:358`、`:395`、`:359`；`kicad@10.0.8:pcbnew/board_stackup_manager/panel_board_stackup_base.cpp:28`；`include/layer_ids.h:176`；`kc-lic:24`、`:66`；`fh-kicad` |

### FreeCAD 1.1.4 与 KiCad StepUp

KiCad StepUp 是组合 1 可选的 FreeCAD 插件，只作辅助，不占名额；出处写在格内。

| 编号 | 项 | FreeCAD 1.1.4 | KiCad StepUp（FreeCAD 插件） |
| --- | --- | --- | --- |
| P01 | 工具、开发者、类别、组合 | GitHub 组织 FreeCAD（`fc-meta` owner.type）；发布正文写 Windows 与 macOS 构建 “are signed by The FreeCAD project association AISBL”（`fc-rel` body）；Flathub 的 developer_name 为 “The FreeCAD Team”（`fc-flathub`）；下载页页脚 “© The FreeCAD Team.”（`fc-dl:69`）；Snap 发布者 freecad-project-association，validation verified（`fc-snap`）。类别：机械 CAD 工具；组合 1 | “KicadStepUp Workbench”（`ksu-src` package.xml:3）；GitHub 个人账户 easyw（`ksu-meta` owner.type User），package.xml 的 maintainer 为 “Maui”（:6）；FreeCAD 的宏与工作台（ksu-src@3db98be:README.md:10）；组合 1 的可选辅助 |
| P02 | 稳定版 | 1.1.4，系列 1.1.x，published_at 2026-09-28T13:58:35Z；正文 “FreeCAD 1.1.4 is the last planned maintenance release in the 1.1.x series”，含两项 FCStd 文件处理的安全修复（`fc-rel`）；下载页 “Current stable version: 1.1.4”（`fc-dl:48`）；发布页 https://github.com/FreeCAD/FreeCAD/releases/tag/1.1.4 ；查询日最新的非预发布条目（`fc-rels`，计算，11:02Z） | 没有发布，没有标签（`ksu-meta` releases、tags 都是空列表）；仓库 https://github.com/easyw/kicadStepUpMod ，最新提交 `3db98be23aae40413eab041f19de5ab2e168157e`（2026-09-04T15:38:46Z）；版本号两值：package.xml 写 11.09.6（:5），kicadStepUptools.py 写 `___ver___ = "13.1.7"`（:504） |
| P02 | 候选版与另一系列 | 候选版 26.3rc2（2026-10-18，prerelease；正文 “Please do not use a release candidate for production work”，`fc-rc`）。1.0.x 最新为 1.0.2（2025-08-06），之后没有发布（`fc-rels`，计算）；`FreeCAD@1.1.4:SECURITY.md:22–26` 的支持表仍列 1.0（两值并存） | 支持范围：README 列 FreeCAD 0.19、0.20、0.21、0.22、1.0（ksu-src@3db98be:README.md:70），没有 1.1；KiCad 5.1、6.x–10.x（:72）；package.xml 的 `freecadmin` 为 0.19.0（:15）。对 FreeCAD 1.1.4 的支持：未知 |
| P03 | 许可 | 程序有多种写法，不择一：LICENSE 是 LGPL 2.1 全文（`FreeCAD@1.1.4:LICENSE:1–2`）；`src/Doc/LICENSE.html` 写 “LGPL2+”（:9），所附正文是 Library GPL v2（:18）；源文件 SPDX 头为 `LGPL-2.1-or-later`（`src/Main/MainCmd.cpp:1`）；`freecadcmd` 横幅写 LGPL2+（MainCmd.cpp:49–53）；GitHub 与 Flathub 写 LGPL-2.1（`fc-meta`、`fc-flathub`）；Snap 写 LGPL-2.0-or-later（`fc-snap`）。随附库按 `src/Doc/ThirdPartyLibraries.html.cmake` 照写，例：OCCT “LGPL version 2.1 with additional exception”（:80–83），Qt LGPL 3.0（:175–178），Coin3D BSD 3-Clause（:34–37），Zipios++ LGPL 2.1（:207–209）。发布包另带 `ccx`、`gmsh`、`dot`、`unflatten`（`package/rattler-build/linux/create_bundle.sh:20`、`:24–26`），不在该清单中，许可未核对（未知）。fcinfo：SPDX `LGPL-2.1-or-later`（`fc-fcinfo:2`）。不判断兼容 | AGPL，开发者没有写 SPDX：README 的 License 一节链接 GNU Affero GPL（ksu-src@3db98be:README.md:82–84）；package.xml 写 `<license file="LICENSE">AGPLv3.0</license>`（:7），仓库根目录没有 LICENSE 文件（`ksu-meta` contents，计算）；GitHub 的 license 字段为 null（`ksu-meta`）；源码头写 GNU Affero GPL（kicadStepUptools.py:50–57）。另有商标声明 “Kicad STEPUP (TM) is a TradeMark and cannot be freely usable”（kicadStepUptools.py:11）。不判断兼容 |
| P04 | 原生源文件 | `.FCStd` 是 zip 容器，不是文本：文档镜像 “FCStd is a standard zip file”（`fc-doc:File_Format_FCStd.md:8`）；保存时用 `Base::ZipWriter` 写 `Document.xml`（`FreeCAD@1.1.4:src/App/Document.cpp:1830–1837`），内部是 `zipios::ZipOutputStream`（`src/Base/Writer.h:234`）。不写“可按版本差分”（R08）。差分辅助：源码树中的 `fcinfo`，作 git 的 textconv（`*.fcstd diff=fcinfo`），只用于显示差分（`fc-fcinfo:31–36`、`:58–74`），发布包不带它（打包脚本只复制所列可执行文件，`package/rattler-build/linux/create_bundle.sh:16–27`，计算）。合并辅助：开发者资料中没有见到；Std ProjectUtil 能解开与重新打包，是 Tools 菜单中的图形界面命令，文档提醒只改其中一个文件通常会出错（`fc-doc:Std_ProjectUtil.md:4`、`:12`、`:32`）。每次保存写入 `LastModifiedDate` 与 zip 条目的当时时间，同一模型保存两次字节不同（源码，`Document.cpp:1736–1737`；`src/3rdParty/zipios++/zipoutputstreambuf.cpp:149–156`）。设计规则、网络类与叠层：不适用 | 插件是 Python 源码（`.py` 文本）；它不定义自己的模型格式（推理），操作的是 KiCad 的 `.kicad_pcb`、`.kicad_mod` 与 FreeCAD 文档（ksu-src@3db98be:README.md:14–19） |
| P05 | 制板数据 | 不适用（PCB 工具的参数） | 不适用（PCB 工具的参数） |
| P06 | BOM、贴片坐标与装配图 | 不适用（PCB 工具的参数） | 不适用（PCB 工具的参数） |
| P07 | STEP | 导出：`Import.export(objects, "x.step")`，扩展名为 stp 或 step 时交给 `WriterStep`，按装配写出（`FreeCAD@1.1.4:src/Mod/Import/App/AppImportPy.cpp:94–98`、`:349–353`；`src/Mod/Import/App/WriterStep.cpp:48`）；`Part.Shape.exportStep(filename)` 不写装配信息（`src/Mod/Part/App/TopoShape.cpp:891–923`、`:894–896`）。导入：`Import.open`、`Import.insert`（AppImportPy.cpp:84–93）；控制台模式下 STEP 的导入与导出由 Part 的 Init.py 登记给 Import 模块（`src/Mod/Part/Init.py:34–35`），另有 STEPZ（`src/Mod/Import/Init.py:35`、`:37`）。命令行：没有专用的导出命令，`freecadcmd` 运行 `.py` 脚本（`src/App/Application.cpp:2839–2849`）；隐藏选项 `--output` 的源码注释写 “Hidden options … will not be shown to the user”（:2228–2233），给了它时对当前文档全部对象调用该扩展名的第一个导出模块（:2414–2416、:2903–2917），出错只记日志（:2922–2927） | 工作台功能：载入 KiCad 板与器件，导出 STEP 或 IGES（ksu-src@3db98be:README.md:14）；无界面接口：未知 |
| P08 | 打印模型 | 导出：`Mesh.export(objects, filename, [tolerance=0.1, exportAmfCompressed=True])`，不传 tolerance 时取参数 `MaxDeviationExport`（缺省 0.1 mm）（`FreeCAD@1.1.4:src/Mod/Mesh/App/AppMeshPy.cpp:76–85`、`:214–219`）；控制台登记的导出格式有 STL、AMF、3MF 等（`src/Mod/Mesh/Init.py:17–24`）；`.stl` 写二进制 STL，`.ast` 写 ASCII STL（`src/Mod/Mesh/App/Core/MeshIO.cpp:1324–1329`）。导入：STL 与 3MF（`src/Mod/Mesh/Init.py:9`、`:15`） | 无：README 的功能只有 STEP、IGES 与 VRML（ksu-src@3db98be:README.md:14、:16、:21） |
| P09 | macOS（arm64） | 发布资产 `FreeCAD_1.1.4-macOS-arm64-py311.dmg`（649,760,538 字节），SHA-256 `071343b4abb70492b75c973f41eaf1d2528f9b9c7ea018d22a4f46ae14d27ac0`（`fc-rel` digest；`fc-sha` 同值）；固定链接 https://github.com/FreeCAD/FreeCAD/releases/download/1.1.4/FreeCAD_1.1.4-macOS-arm64-py311.dmg ，下载页 Apple Silicon 一项链接到它（`fc-dl` HTML:610）；打包脚本用 codesign 签名、用 notarytool 提交公证（`FreeCAD@1.1.4:package/scripts/macos_sign_and_notarize.zsh:94–96`、`:127–136`）。非官方：Homebrew cask `freecad` 1.1.4 指向同一资产与 SHA-256（`fc-brew`）；conda-forge osx-arm64 的 1.1.x 最新为 1.1.3，另有版本号 2026.09.16 的构建（`fc-conda`，见下一行）。发布资产的保留期：未知 | 没有发布与标签，可引用的固定点只有提交 SHA（如 `3db98be`，计算）；安装途径为 FreeCAD 的 Addon Manager 或手动复制到 Mod 目录（ksu-src@3db98be:README.md:32–39），Addon Manager 能否固定到提交：未知 |
| P09 | ubuntu-24.04-arm | 发布资产 `FreeCAD_1.1.4-Linux-aarch64-py311.AppImage`（755,591,688 字节），SHA-256 `675d1a4295b2183e0e1d816a4b5557dcb63aeced4e60aaa28d6c3686f4c71dc9`（`fc-rel`、`fc-sha`），下载页的 aarch64 AppImage 链接到它（`fc-dl` HTML:631）；AppImage 没有 GPG 签名（打包脚本中的签名参数是注释，`FreeCAD@1.1.4:package/rattler-build/linux/create_bundle.sh:91`）。Flathub `org.freecad.FreeCAD` 1.1.4 有 aarch64（条目经 freecad.org 核验），可按提交固定（`fp-cmd:3726–3727`），旧提交保留期：未知（`fc-flathub`）。Snap latest/stable arm64 修订 2903，版本 “1.1-g4fd3bf32”（与 1.1.4 标签提交 `4fd3bf3` 一致，计算），按修订固定的方法：未知（`fc-snap`）。非官方：conda-forge 的 1.1.x 只到 1.1.3；另有版本号 2026.09.16 的构建（latest_version，linux-aarch64 与 osx-arm64 都有，main 标签，上传于 2026-09-23），不是 1.1.x 的版本号，与发布列表中的预发布标签 `weekly-2026.09.16` 同一日期（计算，`fc-rels`），是否由它构建、是否含 1.1.4 的两项安全修复：未知（`fc-conda`）。Ubuntu noble 档案中 freecad 已删除（0.21.2，`fc-lp-ubuntu`）；PPA freecad-stable（地位两值并存，见[两值并存](#两值并存与资料中的不一致)第 8 条）的 noble 只有 0.21.2（`fc-lp-ppa`）。开发者的容器镜像：没有见到（Docker Hub 命名空间 freecad 下 `freecad-cli` 的标签数为 0，命名空间归属未知，`fc-dockerhub`；GHCR 未查）。开发者的构建配方在 `package/rattler-build/`，锁定文件中 linux-aarch64 为 `occt-7.8.1`（`FreeCAD@1.1.4:package/rattler-build/pixi.lock:551`） | 同左一格（只有提交） |
| P09 | ubuntu-24.04（x86_64，补充） | 发布资产 `FreeCAD_1.1.4-Linux-x86_64-py311.AppImage`（820,812,280 字节），SHA-256 `f6dc6ba676e5ac96a565ebc8d657232f94c6158e85b4352141bd1a46f6b43434`（`fc-rel` digest）；固定链接 https://github.com/FreeCAD/FreeCAD/releases/download/1.1.4/FreeCAD_1.1.4-Linux-x86_64-py311.AppImage ；保留期：未知。Flathub `org.freecad.FreeCAD` 有 x86_64（`fc-flathub` 的 arches），可按提交固定（`fp-cmd:3726–3727`）；Snap latest/stable amd64 修订 2904，版本 “1.1-g4fd3bf32”（`fc-snap`），按修订固定的方法：未知 | 同上一行：只能按提交 |
| P10 | 载板连接器 | 不适用（PCB 工具的要求） | 不适用（PCB 工具的要求） |
| P11 | 差分对与阻抗 | 不适用（PCB 工具的参数） | 不适用（PCB 工具的参数） |
| P12 | 层数 | 不适用（PCB 工具的参数） | 不适用（PCB 工具的参数） |

FreeCAD 的安全公告（`fc-ghsa`，9 条）中，修复于 1.1.4 的 2 条（GHSA-9624-pf2m-8cgg、GHSA-9vjf-h8f4-c229，都是 high，受影响 <=1.1.3）的触发条件是打开构造的 FCStd；发布正文写 “All previously-released versions are affected”（`fc-rel`）。按版本号比较，conda-forge 的 1.1.3 在这两条的受影响范围内（计算）。`FreeCAD@1.1.4:SECURITY.md:20` 写安全修复只进当前发布系列与 main；1.1.4 是 1.1.x 最后一个计划内的维护版，26.3 发布后 1.1.x 是否还有安全修复：未知。

### OpenSCAD 2021.01 与 2026.11-RC0

| 编号 | 项 | OpenSCAD | 出处 |
| --- | --- | --- | --- |
| P01 | 工具、开发者、类别、组合 | OpenSCAD；开发者为 GitHub 组织 `openscad`；Docker Hub 说明写 “Maintained by the OpenSCAD Team”；Flathub 的 developer_name 为 “The OpenSCAD Developers”，以网站 openscad.org 验证；发布签名密钥的身份为 OpenSCAD（Key ID 0xF3E12CCC22164A0F）。类别：机械 CAD，以脚本建模，“something like a 3D-compiler that reads in a script file that describes the object”；组合 2 | `os-meta`（owner）；`os-docker-desc:3`、`:33`；`os-flathub`（appstream）；`os-dl:100–104`；`os-rc0:openscad.appdata.xml.in:28` |
| P02 | 稳定版 | 2021.01：标签 `openscad-2021.01`（提交 `41f58fe57c03457a3a8b4dc541ef5654ec3e8c78`）；GitHub 发布 2021-02-07T00:14:34Z；下载页 Releases 一节的文件全部为 2021.01；之后没有 2021.01.x 维护版（计算）；发布页 https://github.com/openscad/openscad/releases/tag/openscad-2021.01 | `os-rel`；`os-reljs:1–12`；`os-files`；`os-tree` |
| P02 | 候选版 | 2026.11-RC0（prerelease）：GitHub 发布 2026-11-07T17:03:32Z，正文只有标题、“Release files mirrored from https://files.openscad.org/rc/”、指向下载页的一句与 8 个文件名，没有变更说明；源码包 VERSION.txt 为 `2026.11-RC0`，提交 `9ba0cee7c94785fac0ca8dfe040b965a12a25ed1`；源码包的 RELEASE_NOTES.md 第 2 行（首行为空）是 “# OpenSCAD 2021.01”，没有 2026.11 一节；正式 2026.11 的发布日期：未知 | `os-rel`；`os-rcjs:2–9`；`os-rc0:RELEASE_NOTES.md:2`；`os-rc0:VERSION.txt:1`；`os-tree`（`tag-ref-openscad-2026.11-RC0.json` 的 object.sha） |
| P02 | 开发快照与系列 | 开发快照每天由 master 构建（下载页称 Nightly Builds），查询日最新 2026.11.14；开发者只有一个发布系列，没有仍在维护的另一系列（计算） | `os-snapjs:2–9`；`os-dl:34–35`、`:151–156`；`os-rel`；`os-files` |
| P03 | 程序 | 几处写法并存，照写，不判断：COPYING 是 CGAL 链接例外（“As a special exception, you have permission to link this program with the CGAL library …”）加 GNU GPL 第 2 版全文，两个标签与 master 的 COPYING 逐字节相同（计算）；源文件头 “either version 2 of the License, or (at your option) any later version”；开发者的 AppStream 元数据 `GPL-3.0+`；Docker Hub 说明 “GNU General Public License v3.0 (or later)”；Flathub `GPL-3.0+`；GitHub 的 spdx_id 为 NOASSERTION | `os-rc0:COPYING:2–7`、`:9–10`；`os-copying-master`；`os-rc0:src/openscad.cc:6–9`；`os-rc0:openscad.appdata.xml.in:25`；`os-2101:openscad.appdata.xml.in:18`；`os-docker-desc:39`；`os-flathub`；`os-meta` |
| P03 | 随附的库、字体与示例 | MCAD：“All the files are licensed under the LGPL 2.1 … some of them allow distribution under more permissive terms”；Liberation 字体 2.00.1：SIL OFL 1.1；示例：CC0 1.0 | `os-rc0:libraries/MCAD/README.markdown:8–12`；`os-rc0:fonts/Liberation-2.00.1/LICENSE:1–7`；`os-rc0:examples/COPYING-CC0.txt` |
| P04 | 原生源文件 | 模型 `.scad` 是脚本文件，RC0 源码包 `examples/` 下的 50 个 `.scad` 都是 UTF-8 文本、不含 NUL（计算）；`include <…>` 与 `use <…>` 引用的库也是 `.scad`；Customizer 参数集是 JSON（`{"parameterSets": …, "fileFormatVersion": "1"}`），命令行 `-p 文件 -P 集名` 读入。都是文本，可按版本差分。开发者提供的差分辅助：未知。设计规则、网络类与叠层：不适用 | `os-rc0:openscad.appdata.xml.in:28`；`os-man-gen:332–333`；`os-man-cli:257`；`os-man-cust:199–210`；`os-rc0:src/openscad.cc:872–873` |
| P05 | 制板数据 | 不适用（PCB 工具的参数） | — |
| P06 | BOM、贴片坐标与装配图 | 不适用（PCB 工具的参数） | — |
| P07 | STEP | 无：不能导出，也不能导入。RC0 的导出格式表为 asciistl/binstl、obj、off、wrl、3mf、dxf、svg、nefdbg、nef3、csg、param、ast、term、echo、png、pdf、pov，2021.01 为 asciistl/binstl、off、amf、3mf、dxf、svg、nefdbg、nef3、csg、ast、term、echo、png、pdf；`import()` 按扩展名识别的格式中也没有 STEP；RC0 的 `src/`（不含 `src/ext/`）中作为文件格式的 STEP、.stp、IGES、BREP 为 0 处（计算）。没有装配导出：手册在模型中用变量（如 `part`）选零件，`-D part=n` 分别导出。CP-T1 不要求 STEP，按 R01 写作代价：外壳不能以 STEP 交出，PCB 的 STEP 不能导入（D2）；ADR 选组合 2 时，kyto 文档中写 STEP 导出的句子对它不成立：`kyto@f447c36:docs/scope.md:97` 在 D6 范围外，按 R24 在 ADR 合并时登记发现（TS-08），D6 不扩大；`kyto@f447c36:CONTRIBUTING.md:149–153`（L3）与 `kyto@f447c36:README.md:159–160`（L5）在 D6 范围内，按 ADR 改写（R22） | `os-rc0:src/io/export.h:28–47`；`os-rc0:src/io/export.cc:81–101`；`os-2101:src/export.h:15–31`、`:63–80`；`os-rc0:src/core/ImportNode.cc:87–97`；`os-2101:src/import.cc:98–107`；`os-man-import:109–121`；`os-man-cli:297–311` |
| P08 | 打印模型 | STL：`openscad -o 文件.stl 模型.scad`，命令行默认 ASCII，`--export-format binstl` 为二进制；手册提醒脚本应写明格式，因为默认将来会改为二进制。3MF：`openscad -o 文件.3mf 模型.scad`，RC0 另可用 `-O export-3mf/<键>=<值>` 设颜色模式（`os-rc0:src/core/Settings.cc:432–439`）、单位（`:440–450`）、颜色与材料类型（`:451–459`）、小数位数（`:460–461`）与元数据（`:462–484`）（源码），2021.01 没有 `-O`。手册中 `-O` 的设置清单是开发版 2025.08.17 的帮助（`os-man-cli:105`、`:108`），不是 RC0 的。3MF 由 lib3mf 提供：2021.01 未编入 lib3mf 时只记一条 “Export to 3MF format was not enabled when building the application.”；开发者的官方构建是否含 3MF：未知（按 qmake 的 `CONFIG += lib3mf` 与 CMake 默认要求 Lib3MF 推理为含） | `os-rc0:src/openscad.cc:859–870`；`os-2101:src/openscad.cc:943–944`；`os-man-cli:105`、`:108`、`:137`；`os-rc0:src/core/Settings.cc:432–484`；`os-2101:src/export_3mf.cc:32`、`:396–401`；`os-2101:openscad.pro:192`；`os-rc0:CMakeLists.txt:76` |
| P09 | macOS（arm64） | 2021.01：固定链接 https://files.openscad.org/OpenSCAD-2021.01.dmg （28,770,738 字节）加开发者发布的 SHA-256 `4e4568e19992636ba497c04bc2238399c92314fcb7bf75dc3632aa623ca3635e`，开发者写作 “64 bit Intel” 构建，没有 `.asc`（计算）。RC0：https://files.openscad.org/rc/OpenSCAD-2026.11-RC0.dmg （74,022,438 字节）加 SHA-256 `b1f7f427f808db0b95e3987dd54b77d33771fad5277af6f087a245b9f01e4e69`（与 GitHub 资产摘要相同，计算），另有 `.asc`；rc/ 目录查询日只有当前候选版的文件（计算），保留期：未知。开发快照不属 R03 的版本行，不作可固定的途径，只作背景（P02）：`snapshots/OpenSCAD-<日期>.dmg` 加 `.sha256` 与 `.asc`，目录中带日期的 dmg 有 111 个，最早 2025.11.07（计算），保留规则：未知 | `os-reljs:1`；`os-2101-sums`；`os-files`；`os-dl:37–40`；`os-rcjs:2`；`os-rc0-sums`；`os-rel`（资产 digest）；`os-rcidx`；`os-snapjs:2`；`os-snap-sums`；`os-snapidx` |
| P09 | ubuntu-24.04-arm | 2021.01 有四条途径：(a) 开发者 AppImage https://files.openscad.org/OpenSCAD-2021.01-aarch64.AppImage （44,491,912 字节）加 SHA-256 `518b7e1671b3ecb7e9da81a4df47ecf9dc9c7def97bce6dc0dcd553795b89da9` 与 `.asc`，不在 GitHub 发布资产中（计算）；(b) 开发者 Docker 镜像 `openscad/openscad:2021.01` 的 linux/arm64，按摘要 `sha256:a7f0ef7ef917ddb5817c1b50f65ca011f9d0b01c8aebe1d6f7895ab5eabcb602` 拉取（推送于 2022-01-12）；(c) 非官方：Ubuntu noble 的 `openscad=2021.01-6build4`（arm64，universe，发行版构建），按 apt 版本号固定；(d) 下载页 Releases 一节 App Stores 所链的 Snap `openscad`（`os-dl:81`，HTML:238）stable arm64 修订 399，发布者 Torsten Paul，是否属开发者团队：未知，商店验证 “unproven”，按修订固定的方法与保留期：未知。RC0：开发者没有 aarch64 Linux 构建（rc.js 没有对应条目，rc/ 目录与 GitHub 资产只有 x86_64 AppImage；Docker Hub 的 115 个标签中没有 RC 标签，计算），只有同一 Snap 的 candidate 通道 arm64 修订 416（发布者同上）。开发快照不属 R03 的版本行，不作可固定的途径，只作背景：开发者 Docker 镜像的带日期标签（`dev.YYYY-MM-DD` 等），查询日最新 `dev.2026-11-09` 的 arm64 摘要为 `sha256:63a104db5f58fa82a6440e25719cc1c7390ef2cf4bd20c478966a426110f8f2f`，保留规则：未知；下载页所列的 OBS 夜间 apt 源 arm64 目录只有最新一版（计算）；快照的 Snap 是 `openscad-nightly`（`os-dl:173–177`） | `os-reljs:10`；`os-2101-sums`；`os-files`；`os-rel`；`os-docker-tag2101`；`os-lp`；`os-dl:81`（HTML:238）；`os-snap`；`os-rcjs`；`os-rcidx`；`os-docker-tags`；`os-docker-desc:13`；`os-dl:173–177`、`:198–237`；`os-obs` |
| P09 | ubuntu-24.04（x86_64，补充） | 2021.01：开发者 AppImage https://files.openscad.org/OpenSCAD-2021.01-x86_64.AppImage 加 SHA-256 `f758528f2cd213f773c7a105fb63bf3b45bf754b0f586fbb7c9cd653ffcd0882`；开发者 Docker 镜像 `openscad/openscad:2021.01` 的 linux/amd64 按摘要 `sha256:4ddd50a525e89d472d64a73d058fc0842ba886aca64eee85b78a12ad35fe49d7` 拉取。RC0：开发者 AppImage https://files.openscad.org/rc/OpenSCAD-2026.11-RC0-x86_64.AppImage 加 SHA-256 `78c2050aedcf52cca0186151cdcda1118a771491e3bec934b3172d0b03a9de96`；rc/ 目录的保留期同 macOS 一行：未知 | `os-x64-sha`；`os-reljs:9`；`os-rcjs:5`；`os-docker-tags`（tags-p2.json 的 2021.01） |
| P10 | 载板连接器 | 不适用（PCB 工具的要求） | — |
| P11 | 差分对与阻抗 | 不适用（PCB 工具的参数） | — |
| P12 | 层数 | 不适用（PCB 工具的参数） | — |

### build123d 0.13.0

| 编号 | 项 | build123d 0.13.0 | 出处 |
| --- | --- | --- | --- |
| P01 | 工具、开发者、类别、组合 | build123d，以 Python 代码建模的 CAD 库（“Python-based, parametric … BREP modeling framework for 2D and 3D CAD”，建在 Open CASCADE 上）。开发者按各处原文照写：仓库 `gumyr/build123d`，所有者是 GitHub 个人账户；PyPI 与 pyproject 的作者名为 Roger Maitland；NOTICE 写 “The build123d Contributors”；v0.13.0 的 GitHub 发布由账户 jdegenstein 发布。类别：机械 CAD 工具；组合 3（R01 的筛选结果） | `b3d-readme:28`；`b3d-repo`（owner.type）；`b3d-pyproject:12–14`；`b3d-whl`（NOTICE:2）；`b3d-rel`（author.login） |
| P02 | 稳定版 | 0.13.0，0.13 系列（取版本号前两段，计算）；GitHub 发布 2026-09-21T20:23:46Z，PyPI 轮子上传 2026-09-21T20:24:37Z；发布页 https://github.com/gumyr/build123d/releases/tag/v0.13.0 ，标签对应提交 `38effd343e1508964673faf59300a5cc68fbedc1`；发布说明：内核升级到 “OCP 8.0.1.0.0”（“OCCT / OCP 8.0.1”），“otherwise identical to build123d v0.12.0” | `b3d-rel`（tag_name v0.13.0 的 published_at、html_url、body）；`b3d-tag`；`b3d-pypi`（upload_time） |
| P02 | 候选版与另一系列 | 候选版：无（PyPI 上 15 个版本都没有预发布后缀，最近 5 个 GitHub 发布的 prerelease 都是 false，计算）；在线文档 `/en/latest/` 是开发版，本文引 `/en/v0.13.0/`。仍在维护的另一系列：未知（开发者没有写） | `b3d-pypi-proj`（releases）；`b3d-rel` |
| P03 | 程序 | Apache-2.0：pyproject 写 `license = {text = "Apache-2.0"}`，LICENSE 为 Apache License 2.0，PyPI 的 license 字段为 “Apache-2.0”，GitHub 的 spdx_id 为 Apache-2.0；NOTICE 写 build123d 最初取自 CadQuery（Apache-2.0）的部分代码 | `b3d-pyproject:28`；`b3d-lic:2–3`；`b3d-pypi`（license）；`b3d-repo`（license.spdx_id）；`b3d-whl`（NOTICE:12–15） |
| P03 | 随附与原生依赖 | 轮子内字体 `ReliefSingleLineCAD-Regular.ttf`：SIL OFL 1.1。OCP 绑定 `cadquery-ocp-novtk` 8.0.1.1.0：PyPI 许可 Apache-2.0，摘要 “based on the official CadQuery/OCP sources (no VTK support)”；两个 OCP 轮子中都没有许可文件（计算）。轮子带 OCCT 8.0.1 的库（文件名如 `libTKDESTEP.8.0.1.dylib`，计算）；OCCT 开发者仓库 @V8_0_1 写 LGPL 2.1 加 `OCCT_LGPL_EXCEPTION.txt` 定义的特别例外（Open CASCADE exception 1.0），或 Open CASCADE 商业许可；轮子内的 OCCT 是否未经修改地由 V8_0_1 构建：未知。OCP 轮子内其他第三方库（freeimage、freetype、libpng、OpenEXR 等）的许可：未知（Linux 轮子的 auditwheel SBOM 没有许可字段）。3MF：`lib3mf` 2.5.0 的 PyPI 许可字段为空、分类为 BSD；`py-lib3mf` 2.5.0 为 Apache-2.0。依赖树其余各包的许可没有逐一照写 | `b3d-whl`（`build123d/data/fonts/reliefsingleline/OFL.txt:1–3`）；`ocp-pypi`（info）；`ocp-whl-mac`、`ocp-whl-linux`（清单、`METADATA:4–6`、`cadquery_ocp_novtk-8.0.1.1.0.dist-info/sboms/auditwheel.cdx.json`）；`occt-readme:5–9`；`occt-exc:1`；`occt-lgpl`；`lib3mf-pypi`；`pylib3mf-pypi` |
| P04 | 原生源文件 | 模型是 Python 程序（`.py`），是文本，可按版本差分；build123d 没有自己的工程文件格式，用法是在脚本里 `from build123d import *`，“build123d scripts are usually self contained”。开发者提供的差分辅助：未知。设计规则、网络类与叠层：不适用 | `b3d-readme:47–53`；`b3d-doc-ie:57–59` |
| P05 | 制板数据 | 不适用（PCB 工具的参数） | — |
| P06 | BOM、贴片坐标与装配图 | 不适用（PCB 工具的参数） | — |
| P07 | STEP | 导出：`export_step(to_export, file_path, unit=Unit.MM, write_pcurves=True, precision_mode=PrecisionMode.AVERAGE, *, timestamp=None)`，文档写它导出 “a build123d Shape or assembly with color and label attributes”，零件与装配都可（装配经 XDE 文档写出组件、名称与颜色），可写到文件或流，失败时抛 RuntimeError。导入：`import_step(filename)`，开启名称、颜色与图层模式，按装配结构重建组件，保留颜色、名称与位置 | `b3d-exp3d:364–446`（装配 `:77–235`；流 `:436–440`；失败 `:442–444`）；`b3d-doc-ie:266–279`；`b3d-imp:132–269`（读入器 `:253–258`；装配 `:207–241`）；`b3d-doc-ie:415–422` |
| P08 | 打印模型 | STL：`export_stl(to_export, file_path, tolerance=1e-3, angular_tolerance=0.1, ascii_format=False)`，默认二进制；3MF：`Mesher` 的 `add_shape(…, part_number=None, uuid_value=None)` 之后 `write("x.3mf")` 或 `write_stream`；Mesher 也能读写 STL、读 3MF | `b3d-exp3d:449–491`；`b3d-mesher:369–376`、`:560–576`；`b3d-doc-ie:280–288`、`:296–367` |
| P09 | macOS（arm64） | PyPI 包版本加文件哈希：`build123d==0.13.0`，`build123d-0.13.0-py3-none-any.whl` 的 SHA-256 `177f114e5f0514054189134346d386c7004048f8e58430b9b84b74a04fbc94fe`；`cadquery_ocp_novtk-8.0.1.1.0-cp312-cp312-macosx_11_0_arm64.whl` 的 SHA-256 `b76212dcda2ea19a501b26225f5d36ae1a5eed35e594c2af948a534e7f82a908`；`lib3mf-2.5.0-py3-none-macosx_10_9_universal2.whl` 的 SHA-256 `f7dc57ea22214fa92dac728ba66e58c4b24b775d467888262a820338d7d84145`；其余依赖同样取 PyPI 所记的摘要。开发者没有容器镜像或其他安装包（文档与 README 中检索 docker、container 为 0 处，计算） | `b3d-pypi`（urls 的 digests）；`ocp-pypi`（urls）；`lib3mf-pypi`（urls）；`b3d-doc-inst:33–53` |
| P09 | ubuntu-24.04-arm | 同一个 build123d 轮子；`cadquery_ocp_novtk-8.0.1.1.0-cp312-cp312-manylinux_2_28_aarch64.whl` 的 SHA-256 `dd5e239d0ba0863e3a2ca8de71c563d3375f1c075e493eb7650609de22d85240`；`py_lib3mf-2.5.0-cp312-cp312-manylinux_2_24_aarch64.manylinux_2_28_aarch64.whl` 的 SHA-256 `5c55ecae456769c8fca2bbaf98f2352794638435020e31162df0ba421d241d6d`。runner 预装 Python 3.12.3，所以举 cp312；cp311、cp313、cp314 也有对应轮子（计算） | `b3d-pypi`；`ocp-pypi`（urls）；`pylib3mf-pypi`（urls）；`gh-arm-image:28` |
| P09 | ubuntu-24.04（x86_64，补充） | 同一个 build123d 轮子；`cadquery_ocp_novtk-8.0.1.1.0-cp312-cp312-manylinux_2_28_x86_64.whl`（66,825,837 字节）的 SHA-256 `9df1e3700016bee819c0a8627880f37de47540eef63e8adb368f659a0fdeff78`；3MF 依赖在 x86_64 Linux 上是 `lib3mf`，`lib3mf-2.5.0-py3-none-manylinux2014_x86_64.whl` 的 SHA-256 `b4c00033c47cfeac93b7daa069fb46e8dea4391d5522b79cd6e9f6af75e33013` | `ocp-pypi`（urls）；`lib3mf-pypi`（urls）；`b3d-pyproject:53–57` |
| P09 | 软件包索引的保留与依赖 | PyPI 的文件名不能重用，即使项目删除后重建也不能，同一个发行文件 “will always resolve to the same file … (it can only be removed)”；被 yank 的版本在用 `==` 或 `===` 固定时仍会安装；保留期 PyPI 没有写，文件可被维护者删除（未知）。build123d 的依赖多为版本范围（sympy、scipy、trianglesolver 没有上限），依赖树共 59 个包（计算，`pypi-deps`），只固定 build123d 一个包不固定它的依赖，要都按版本加哈希固定（推理）。Python 要求 `>=3.11,<3.15` | `pypi-ts:110–112`；`pypi-yank:95–101`；`pypi-basics:135–140`；`b3d-pyproject:17`、`:35–60`；`b3d-pypi`（requires_dist、requires_python）；`pypi-deps` |
| P10 | 载板连接器 | 不适用（PCB 工具的要求） | — |
| P11 | 差分对与阻抗 | 不适用（PCB 工具的参数） | — |
| P12 | 层数 | 不适用（PCB 工具的参数） | — |

### 两值并存与资料中的不一致

1. **KiCad 官方库的三维模型格式**：PCB 编辑器手册写官方库同时有 STEP 与 VRML 版本，库中的封装只引用 VRML，导出 STEP 时要 `--subst-models`（`kc-pcb:3046–3048`、`:3087`）；10.0.0 发布说明写 “starting with KiCad version 10 we are shipping STEP files only”（`kc-rel10:33`）；10.0.8 库中的 DF40、SS4 封装引用的是 `.step`（P10）。
2. **KiCad 官方容器镜像的 arm64**：开发者容器仓库的 README 写 “arm64 is available with the nightly tag and 9.0+ tags”（`kicad-docker@131ab51:README.md:22`）；Docker Hub 与 GHCR 上 10.0.x 标签都只有 amd64，最后的 arm64 标签是 `9.0.0-arm64`（2025-02-22）与 `nightly-arm64`（2025-04-18）（计算，`dh-kicad`、`ghcr-kicad`）；CI 配置中 arm64 作业被注释掉（`kicad-docker@131ab51:.gitlab-ci.yml:137–153`、`:220–227`、`:251–260`、`:266`）。容器的基础系统：README 写 Debian bookworm（`kicad-docker@131ab51:README.md:5`），`Dockerfile.10.0-stable` 写 `FROM debian:trixie`（`:1`、`:128`）。
3. **KiCad 的 macOS 支持范围**：下载页写 10.0.8 “supported on macOS 12 and newer”（`kc-dl-mac:23`）；系统要求页写只正式支持苹果仍在支持的最近三个主版本，表中只列 13.x–15.x（`kc-sysreq:56–67`）。
4. **KiCad 9.0 系列**：9.0.9 RC1 说明写 9.0.9 是该分支最后一个修复版（`kc-rc909:25`）；标签列表另有 9.0.9.1（`kc-tags`）。
5. **KiCad 自定义规则出错时**：手册写有错误时 DRC 不运行（`kc-pcb:5419`）；CLI 读板时初始化规则的异常被捕获后继续（`kicad@10.0.8:pcbnew/python/scripting/pcbnew_scripting_helpers.cpp:257–266`，源码）；CLI 的实际行为：未知。
6. **FreeCAD 的许可表达式**：程序的许可有八处写法、五种不同的表达式（P03），提案不择一。
7. **FreeCAD 1.0 系列是否仍受支持**：`FreeCAD@1.1.4:SECURITY.md:22–26` 列 1.0 受支持；1.0.2 之后 1.0.x 没有发布（`fc-rels`，计算）；1.1.2 修复的公告都写受影响为 “<= 1.1.1”（`fc-ghsa`）。
8. **FreeCAD 文档的时期**：文档镜像 `fc-doc` 是 2025-01-15 的 1.0 时期 wiki（`Release_notes_1.1.md` 页首写 1.1 仍在开发），wiki.freecad.org 对脚本请求只返回工作量证明页，未取得；凡在源码中可查的事实（控制台登记的格式、`--console`、FCStd 为 zip）都以 1.1.4 源码为准。PPA 的地位：文档镜像把 PPA 列为带引号的 “Official”（`fc-doc:Installing_on_Linux.md:6`），又写它 “currently unmaintained”（:41）。
9. **KiCad StepUp**：版本号 11.09.6 与 13.1.7（P02）；package.xml 指向的 LICENSE 文件不存在（P03）；README 列到 FreeCAD 1.0，package.xml 只写最低 0.19.0（P02）。
10. **OpenSCAD 的许可**：GPL-2.0 全文加 CGAL 例外、GPL-2.0 或更新版本、GPL-3.0 或更新版本与 NOASSERTION 并存（P03）。
11. **OpenSCAD 手册所列 2021.01 选项与标签源码**：手册的 “OpenSCAD 2021.01 has these options” 一段在 `-o` 格式中列了 `wrl`，并列了 `--summary`（`os-man-cli:109–110`）；2021.01 标签源码的 `-o` 说明与格式表都没有 `wrl`（`os-2101:src/openscad.cc:944`；`os-2101:src/export.h:63–80`），检索 `summary` 为 0 处（计算）。P07、P08 按标签源码写。
12. **OpenSCAD Docker 镜像的基础系统**：2021.01 镜像，Docker Hub 说明写 “based on Debian 11 (buster)”（`os-docker-desc:9`），下载页写 “based on Debian Buster”（`os-dl:141`）；开发版镜像，下载页写 “based on Debian Bookworm”（`os-dl:144`），Docker Hub 说明写 `dev` 标签基于 Debian 13 (trixie)（`os-docker-desc:7`）。
13. **OpenSCAD 的 RC 与 2021.01 构建**：下载页 RC 一节有 “ARM (64-bit) - AppImage” 的位置（`os-dl:122–124`），rc.js 与 rc/ 目录没有对应文件（计算）；2021.01 的 aarch64 AppImage 在 files.openscad.org 有，GitHub 资产中没有；2021.01 的 dmg 在目录中日期为 22-Nov-2024，其他 2021.01 文件为 31-Jan-2021，原因：未知（计算，`os-files`）。
14. **build123d 文档与源码**：0.13.0 文档的参数说明漏写了 `timestamp`（`b3d-doc-ie:268–273`），只在签名中出现（`:266`）；本文以源码 `b3d-exp3d:364–372`、`:418–422` 为准。

## D2：电气与机械之间的交换

### KiCad 一侧（三个组合共用）

| 编号 | 项 | KiCad 10.0.8 | 出处 |
| --- | --- | --- | --- |
| P13 | 板框 | 板框是 Edge.Cuts 层上的图形，须闭合，端点须重合 | `kc-pcb:882–891` |
| P13 | STEP（命令行） | `kicad-cli pcb export step` 导出板体；CLI 的 `--min-distance` 为判定两点重合的容差（默认 0.01 mm），图形界面另有 “Board outline chaining tolerance”，导出模型中的板框不连续时可加大；源码中每个封装焊盘的孔（含非金属化孔）都作为孔加入板模型；过孔只在导出导体层时切出，加 `--cut-vias-in-body` 时也在板体中切出；原点可取栅格原点、钻孔原点或指定坐标 | `kc-cli:1628–1717`、`:1668–1671`、`:1676–1677`、`:1702–1705`、`:1710–1717`；`kc-pcb:3054`、`:3090`；`kicad@10.0.8:pcbnew/exporters/step/exporter_step.cpp:231–254` |
| P13 | 二维（命令行） | `kicad-cli pcb export dxf` 与 `svg` 按 `--layers` 导出指定层（如 Edge.Cuts）；DXF 的 `--output-units` 为 mm 或 in（默认 in），`--drill-shape-opt` 可画实际尺寸的孔 | `kc-cli:630–745`、`:726–731`、`:1986–1989` |
| P13 | IDFv3（只有图形界面） | `.emn`/`.emp`：板框与开孔、全部焊盘与固定通孔（含槽孔）、器件外形，器件须先挂 IDF 外形模型；菜单 File → Export → IDFv3；CLI 手册中没有 idf（计算） | `kc-pcb:3017–3033`、`:6978–6985`；`kc-cli`（检索） |
| P14 | 器件三维模型 | 导出：STEP 中含封装所挂的 STEP 模型；VRML 模型不进 STEP，`--subst-models` 改找同名 STEP 或 IGS；可用 `--no-dnp`、`--no-unspecified`、`--component-filter`、`--board-only` 筛选。模型的来源：官方库（格式两值并存，见上节第 1 条）、厂商或自建（P10）。缺模型的器件：模型文件找不到时报告警告 “Could not add 3D model for …. File not found: …” 并跳过该模型（源码）；手册写模型文件存在并已挂上时器件才出现在 3D 查看器；缺模型时 CLI 的退出状态：未知 | `kc-cli:1658–1683`；`kc-pcb:3046–3048`、`:3087`、`:2466`；`kicad@10.0.8:pcbnew/exporters/step/exporter_step.cpp:586–596` |
| P15 | 回程（KiCad 一侧） | 图形界面：File → Import → Graphics 导入 DXF、SVG，导入的图形放到所选层（可选 Edge.Cuts），属设计的一部分；“DXF default units” 只用于未标单位的 DXF。命令行：`kicad-cli pcb import` 只收 pads、altium、eagle、cadstar、fabmaster、pcad、solidworks 的板文件，不收 DXF、STEP 或 IDF。脚本：SWIG 的 `pcbnew` 模块 “not considered stable”，kicad-python 写 SWIG 绑定 “still exist in KiCad 9 and 10, but are removed in KiCad 11”；IPC API 须运行中的 KiCad。直接改写 `.kicad_pcb` 文本能否作回程：未知 | `kc-pcb:1641–1652`、`:6867`；`kc-cli:2274–2315`；`kc-py`（description 第 6–7、19–25 行） |

### 组合 1：KiCad + FreeCAD

| 编号 | 项 | 组合 1 | 出处 |
| --- | --- | --- | --- |
| P13 | 板框与固定孔 | 三维：KiCad STEP（命令行）→ FreeCAD STEP 导入（控制台模式下登记在 Part 的 Init.py，导入模块为 Import，带颜色）。IDF：KiCad `.emn`（只有图形界面）→ FreeCAD 能导入 `.emn`、不能导出。二维：KiCad DXF、SVG（命令行）→ FreeCAD Draft 的 importDXF（“Only 2D geometry is supported”）与 importSVG；App 层另有 `Import.readDXF`。登记在 Init.py 只说明控制台模式下可能导入，`freecadcmd` 中实际能否导入 STEP、IDF、DXF：未知（推理） | `FreeCAD@1.1.4:src/Mod/Part/Init.py:34–35`；`src/Mod/Idf/Init.py:33`；`src/Mod/Draft/Init.py:28–29`；`src/Mod/Import/App/AppImportPy.cpp:99–116`；`fc-doc:Import_Export.md:46`、`:48`、`:106`、`:109`、`:111` |
| P14 | 器件三维模型 | KiCad STEP 中的器件模型随板一起进入 FreeCAD 的 STEP 导入（带颜色）；缺模型的器件按 KiCad 一侧（跳过并警告）。StepUp：载入 KiCad 板与器件并导出 STEP，把器件 STEP 模型转成 KiCad 用的 VRML；Linux 上 Snap 与 Flatpak 版的 FreeCAD 可能要用 bind mount 才能访问 KiCad 的三维模型目录 | `FreeCAD@1.1.4:src/Mod/Part/Init.py:34`；`ksu-src` ksu-src@3db98be:README.md:14、:16、:78 |
| P15 | 往返的回程 | (a) FreeCAD 写 DXF、SVG（Draft 的 Init.py 登记导出；App 层 `Import.writeDXFShape`、`writeDXFObject`），再在 KiCad 图形界面中导入。(b) StepUp：在 Sketcher 中画板框并 “PUSH it to an existing kicad_pcb Board”，或从 `kicad_pcb` “PULL a pcb Edge”，编辑后推回；它是图形界面工作台，主模块在顶层导入 FreeCADGui 与 PySide（源码）；插件开发者 easyw（个人账户），AGPL，没有发布版本，README 列到 FreeCAD 1.0。两条回程都须图形界面（KiCad 一侧须；StepUp 须）。保真：未知（没有出处，未本机核对，R15）。与保真有关的事实只照写：IDF 导出只含 “most basic set” 的机械数据；未标单位的 DXF 按设定的默认单位处理 | `FreeCAD@1.1.4:src/Mod/Draft/Init.py:32–33`；`src/Mod/Import/App/AppImportPy.cpp:99–116`；`ksu-src` ksu-src@3db98be:README.md:18–19、:70、:82–84，kicadStepUptools.py:426、:430–431；`ksu-meta`；`kc-pcb:3022`、`:1649` |

### 组合 2：KiCad + OpenSCAD

| 编号 | 项 | 组合 2 | 出处 |
| --- | --- | --- | --- |
| P13 | 板框与固定孔 | 三维：KiCad 的 STEP 不能进入 OpenSCAD；KiCad `pcb export stl`（网格）→ OpenSCAD 的 `import()` 读 STL（ASCII 与二进制）、OFF、3MF（2021.01 另有 AMF，RC0 另有 OBJ）。二维：KiCad DXF、SVG（命令行）→ `import()` 读 DXF（可选 `layer`）与 SVG（RC0 可选 `id`、`layer`、`dpi`，2021.01 只有 `dpi`；`os-man-import:132–151`；`os-2101:src/import.cc:75`、`:195`；`os-rc0:src/core/ImportNode.cc:69–70`、`:220`），读入为多边形，可 `linear_extrude` 成实体；带 `-o` 时 OpenSCAD 执行给定文件并导出（`os-man-cli:113–115`），`import()` 因而在命令行导出时同样执行（推理）。IDF：OpenSCAD 不读（扩展名表中没有 `.emn`） | `kc-cli:1718–1723`、`:630–745`；`os-man-import:107–121`、`:132–159`、`:163–164`；`os-man-cli:113–115`；`os-rc0:src/core/ImportNode.cc:87–97`；`os-2101:src/import.cc:98–107` |
| P14 | 器件三维模型 | 只能以网格进入：由 KiCad 从封装的 STEP 模型生成 STL（KiCad 的三维导出器由板与封装中的 STEP 文件生成模型）；手册写导入的 STL 要与其他几何做运算时，网格须为流形、无孔、无自交，否则可能告警或从输出中消失 | `kc-pcb:3034–3045`；`os-man-import:109–113`、`:173` |
| P15 | 往返的回程 | OpenSCAD 的 `projection()` 把模型投影到 XY 平面（`cut=true` 时取 z=0 的截面），`openscad -o 文件.dxf` 或 `-o 文件.svg` 导出，带 `-o` 时不启动图形界面，不需要插件；再在 KiCad 图形界面中导入。OpenSCAD 不能导出 STEP，外壳不能以 STEP 交回 KiCad 或交给他人（P07）。保真：未知（没有出处，未本机核对，R15） | `os-man-proj:80–86`；`os-man-cli:113–115`；`os-rc0:src/io/export.cc:87–88`；`kc-pcb:1641–1652` |

### 组合 3：KiCad + build123d

| 编号 | 项 | 组合 3 | 出处 |
| --- | --- | --- | --- |
| P13 | 板框与固定孔 | 三维：KiCad STEP → `import_step`（读成实体，保留装配）；KiCad BREP（`pcb export brep`，OCCT 原生）→ `import_brep`；KiCad STL → `import_stl`。二维：KiCad DXF、SVG → `import_dxf`、`import_svg`。都是 Python 接口。IDF：build123d 不读（导入接口、文档与轮子的 41 个 .py 中检索整词 “idf”“emn”（不分大小写）为 0 处，计算） | `kc-cli:24–71`；`b3d-imp:108`、`:132–269`、`:272`、`:403`；`b3d-doc-ie:371–391`、`:405–425`；检索：`b3d-imp`、`b3d-doc-ie`、`b3d-whl` |
| P14 | 器件三维模型 | 经 STEP 导入时按装配逐个组件保留名称、颜色与位置（`build_assembly`）；缺模型的器件按 KiCad 一侧 | `b3d-imp:207–241`、`:253–258` |
| P15 | 往返的回程 | build123d 写 STEP（`export_step`）、DXF（`ExportDXF`）与 SVG（`ExportSVG`），都是 Python 接口，不须图形界面，不需要插件；KiCad 只能在图形界面中导入 DXF、SVG。`ExportDXF` 的单位默认 mm，KiCad 导出 DXF 默认 in，两边的单位须写明（推理）。保真：未知（没有出处，未本机核对，R15） | `b3d-exp3d:364–446`；`b3d-doc-ie:136–220`、`:141`；`kc-cli:726–731`；`kc-pcb:1641–1652` |

### 官方 CAD（P16）

R10：只按包的文件清单列格式（按扩展名）与能否读入，不以包内文件的内容作出处，不写许可（C11、N02，见[不在本提案中](#不在本提案中)），不在工具中打开，不以 CM5IO 为设计起点。CM5 数据手册写完整的机械图与 CAD 模型在官方设计数据包中，仅供参考、可能更改（`cm5-ds` §4.1）；数据手册与官方文档中的链接 `rpltd.co/cm5-design-files`、`rpltd.co/cm5io-design-files` 分别 301 跳转到产品信息门户的类目 1096 与 1098（`rpi-doc-adoc` datasheet.adoc:7–8、:14–15；`rpi-head`）。包都以未登录、不带 cookie 的请求取得（HTTP 200）。

| 对象 | 门户条目与包 | 包内清单（计算） | 三维模型的格式（按扩展名） | 出处 |
| --- | --- | --- | --- | --- |
| CM5 | “rpi-cm5 3D_STEP”，RP-007222-DD-2，Updated 6 Oct 2025 | 1 个文件：`CM5R5-3dsteps.step`（14,332,693 字节） | STEP（`.step`） | `rpi-pip-cm5:40–43`；`rpi-cm5-step` |
| CM5 Lite | “rpi-cm5lite 3D_STEP”，RP-007220-DD-1，Updated 6 Oct 2025 | 1 个文件：`CM5liteR5-3dstep.step`（102,332,283 字节） | STEP（`.step`） | `rpi-pip-cm5:44–47`；`rpi-cm5lite-step` |
| CM5IO（revision 2） | “CM5 IO Board, revision 2, KiCAD files.”，RP-008099-DD-1 | 30 个文件：KiCad 工程（`CM5IO.kicad_pcb`、`.kicad_pro`、`.kicad_prl`、4 个 `.kicad_sch` 等）、`CM5IO.pretty/` 10 个封装、`CM5IO.3dshapes/` 8 个模型、`CM5IOBOM.txt`、`README.TXT` | 器件模型为 STEP：5 个 `.stp`（含 `10164227-1001a1rlf.stp`）、3 个 `.STEP`（计算，ZIP 清单） | `rpi-pip-cm5io:25–31`；`rpi-cm5io-2` |
| CM5IO（较早一版） | “rpi-cm5io Kicad”，RP-007514-DD-2 | 29 个文件，同上但没有 `CM5IOBOM.txt` | 同上，8 个模型的文件名与字节数相同 | `rpi-pip-cm5io:32–35`；`rpi-cm5io-1` |
| CM5 Cooler | Accessories 下 “Raspberry Pi Cooler” 只有产品简介 RP-008184-DS-1（标题 “For Raspberry Pi Compute Module 5”） | PDF，第 5 页为尺寸图（Physical specification） | 门户上没有三维 CAD；官方三维模型的格式：未知（www.raspberrypi.com 的产品页对普通请求返回 403，`rpi-www`） | `rpi-pip-cooler:21–29`；`rpi-cooler-pb` p.1、p.5；`rpi-www` |

| 文件 | KiCad 10.0.8（作器件模型挂上） | FreeCAD 1.1.4（导入） | OpenSCAD（导入） | build123d 0.13.0（导入） |
| --- | --- | --- | --- | --- |
| CM5、CM5 Lite 的 `.step` | 封装可挂 STEP 模型（`kc-pcb:3801`） | 能导入 STEP（`fc-doc:Import_Export.md:106`、`:109`；1.1.4 源码在控制台模式登记 STEP 导入，`FreeCAD@1.1.4:src/Mod/Part/Init.py:34`，见 P07） | 不能：不导入 STEP（P07） | 能：`import_step`（`b3d-imp:132–269`） |
| CM5IO 包中的 `.stp`、`.STEP` | 同上 | 同上 | 不能 | 同上 |
| CM5IO 的 KiCad 工程 | 不纳入：打开 CM5IO 工程、以其为参照属 C11（R10） | 不适用 | 不适用 | 不适用 |
| CM5 Cooler | 未知（没有找到三维 CAD） | 未知 | 未知 | 未知 |

这些文件能否被各工具正确读入：未知（须本机核对，第 28 批未准许，R15）。组合 2 要用这些模型，须先由组合以外的工具把 STEP 转成网格（推理）。

### D2 一览

| 项 | 组合 1：KiCad + FreeCAD | 组合 2：KiCad + OpenSCAD | 组合 3：KiCad + build123d |
| --- | --- | --- | --- |
| 三维交换格式（命令行导出） | STEP | STL（网格） | STEP（或 BREP） |
| 二维板框（命令行导出） | DXF、SVG | DXF、SVG | DXF、SVG |
| IDF | KiCad 只能在图形界面导出；FreeCAD 能导入 `.emn` | OpenSCAD 不读 | build123d 不读（计算） |
| 回程到 KiCad | DXF、SVG，或 StepUp 推拉板框；KiCad 或 FreeCAD 一侧须图形界面 | DXF、SVG；KiCad 一侧须图形界面 | DXF、SVG；KiCad 一侧须图形界面 |
| 回程所需插件 | KiCad StepUp（可选；easyw；AGPL；没有发布版本；README 列到 FreeCAD 1.0） | 无 | 无 |
| 官方 CAD（STEP）能否读入 | 能（按文档） | 不能 | 能（按文档） |
| 往返保真 | 未知 | 未知 | 未知 |

## D3：自动化、检查与无界面运行

### KiCad 10.0.8

**P17 自动化接口与语言**

| 接口 | 语言与要求 | 须运行中的图形界面 | 出处 |
| --- | --- | --- | --- |
| `kicad-cli` | 命令行，子命令 `fp`、`jobset`、`pcb`、`sch`、`sym`、`version`；macOS 上位于 `/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli`；任何语言都可起子进程调用（推理） | 否；是否须显示服务器见 P20 | `kc-cli:86–110`、`:89–92` |
| jobset | `.kicad_jobset`（JSON）定义一组输出作业，`kicad-cli jobset run` 按序运行，`--stop-on-error` 遇错即停 | 否 | `kc-cli:258–291`；`kc-man:493–494` |
| SWIG 的 `pcbnew` 模块 | Python 3，可在独立脚本中用；API “not considered stable”，在 KiCad 11 中移除 | 否 | `kc-pcb:6831–6836`、`:6867`；`kc-py`（description 第 6–7 行） |
| IPC API（官方绑定 kicad-python 0.8.0，MIT，Python ≥3.9） | 须 KiCad 在运行并在 Preferences 中开启 API 服务器；“It is not possible to use kicad-python to manipulate KiCad design files without KiCad running.” | 是 | `kc-py`（description 第 3–7、19–25 行） |
| 动作插件 | Python 插件，在板编辑器中运行 | 是 | `kc-pcb:4214`、`:6832` |

**P18 ERC 与 DRC**

| 项 | KiCad 10.0.8 | 出处 |
| --- | --- | --- |
| ERC 命令 | `kicad-cli sch erc <原理图>`；报告格式 `report`（文本 `.rpt`，默认）或 `json`；`--severity-all`、`--severity-error`、`--severity-warning`、`--severity-exclusions` | `kc-cli:2488–2537` |
| DRC 命令 | `kicad-cli pcb drc <板>`；报告格式同上；`--schematic-parity` 检查与原理图一致；`--refill-zones`（加 `--save-board` 才保存）；`--all-track-errors`；严重级别选项同上 | `kc-cli:296–359` |
| 有违例时的退出状态 | 加 `--exit-code-violations` 时：无违例 0，有违例 5（ERC、DRC 相同） | `kc-cli:350–351`、`:2538–2539` |
| 退出状态的细节（源码） | 不加 `--exit-code-violations` 时即使有违例也返回 0；未给 `--severity-*` 时默认计入 error 与 warning，warning 也会使退出码为 5；DRC 另计入未连线与封装警告。其他退出码：1 参数错误、2 未知错误、3 输入文件无效、4 输出冲突（含报告写不出）、6 jobset 作业失败 | `kicad@10.0.8:pcbnew/pcbnew_jobs_handler.cpp:2503–2511`；`eeschema/eeschema_jobs_handler.cpp:1376–1381`；`common/jobs/job_rc.cpp:40`；`kicad/cli/command_pcb_drc.cpp:114–136`；`include/cli/exit_codes.h:28–38` |
| 报告格式的细节（源码） | JSON 报告有 JSON Schema（DRC `https://schemas.kicad.org/drc.v1.json`，ERC `https://schemas.kicad.org/erc.v1.json`，schema 文件在源码中）；报告含 `date`（当前时间）、`kicad_version` 与 `source`（DRC 为板文件名，ERC 为原理图文件名，都不含目录） | `kicad@10.0.8:pcbnew/drc/drc_report.cpp:154–158`；`eeschema/erc/erc_report.cpp:165–169`；`resources/schemas/drc.v1.json:1–5` |
| 豁免是否记在设计源 | 未知：手册没有写豁免存在哪个文件，本机核对未准许（R11、R15）。手册所写（PCB 编辑器的 DRC）：违例可逐个豁免并带注释，被豁免与忽略的违例在多次运行之间保留（`kc-pcb:2076–2077`、`:2082`）；CLI 的 `--severity-exclusions` 报告被豁免的违例（`kc-cli:348–349`）。源码并列，未作结论：DRC 豁免（含注释）存于 `.kicad_pro` 的 `board.design_settings.drc_exclusions`，ERC 豁免存于 `erc.erc_exclusions` | `kc-pcb:2076–2077`、`:2082`；`kc-cli:348–349`；源码：`kicad@10.0.8:pcbnew/board.cpp:102`；`pcbnew/board_design_settings.cpp:379–386`；`eeschema/schematic.cpp:200`；`eeschema/erc/erc_settings.cpp:163` |
| P11 的规则是否在 CLI DRC 中检查 | 未知：CLI 手册只写 `pcb drc` “runs a design rule check on a board”，没有写是否读自定义规则，本机核对未准许（R11、R15）。手册另写调谐配置生成的几何检查默认 Ignore（`kc-pcb:1502`，P11）。源码并列，未作结论：CLI 读板时以项目同名的 `.kicad_dru` 初始化 DRC 引擎并解析豁免，DRC 命令用这个引擎 | `kc-cli:296–299`；`kc-pcb:1502`；源码：`kicad@10.0.8:pcbnew/pcbnew_jobs_handler.cpp:437`、`:450`、`:2339`；`pcbnew/python/scripting/pcbnew_scripting_helpers.cpp:254–268` |
| `.kicad_dru` 有语法错误时 | 两值并存（上节第 5 条）；CLI DRC 的行为：未知 | `kc-pcb:5419`；`kicad@10.0.8:pcbnew/python/scripting/pcbnew_scripting_helpers.cpp:257–266` |
| 只能在本机运行时的代价 | 不是仓库检查（护栏 4）；DRC、ERC 的结果按护栏 4 作入库记录另记，记录写明设计提交（R11）；记录的格式不在本任务 | `casxi-build@bb4fb9bb:plans/kyto.md:165–166`、`:184` |

**P19 导出可重现**：同一提交两次导出是否逐字节相同、规范化后是否相同，没有一项有出处写明，都是未知。下表列源码中写入的时间戳、版本串与路径，以及能否用选项关闭。当前时间由 `GetISO8601CurrentDateTime()`（即 `wxDateTime::Now()`）取得（`kicad@10.0.8:common/string_utils.cpp:819–821`）。

| 输出 | 写入的时间戳、版本串、路径 | 能否由选项关闭 | 出处 |
| --- | --- | --- | --- |
| Gerber 各层 | 文件头 `G04 Created by KiCad (<程序名> <版本>) date <当前时间>`；`TF.CreationDate`（当前时间加时区）与 `TF.GenerationSoftware`（带版本）；`TF.ProjectId` 取板文件名，不含目录 | 否：`--no-x2` 只把这些属性改写为 `G04 #@! TF…` 注释，内容仍在；CLI 选项表中没有关闭时间戳的选项 | `kicad@10.0.8:common/plotters/GERBER_plotter.cpp:284–291`；`pcbnew/pcbplot.cpp:295–334`；`common/gbr_metadata.cpp:37–78`；`pcbnew/plot_board_layers.cpp:1406–1416`；`kc-cli:803`、`:876–909` |
| Gerber 作业文件 | 默认生成，含 `CreationDate` 与版本 | 否 | `kicad@10.0.8:pcbnew/exporters/gerber_jobfile_writer.cpp:155–162`；`common/jobs/job_export_pcb_gerbers.cpp:28` |
| Excellon 钻孔 | 默认头部写 `; DRILL file {KiCad <版本>} date <当前时间>`，另写 `TF.CreationDate` 与 `TF.GenerationSoftware` | 能：`--excellon-min-header` 时这一段头部注释都不写；之后是否逐字节相同：未知 | `kicad@10.0.8:pcbnew/exporters/gendrill_excellon_writer.cpp:562–617`；`kicad/cli/command_pcb_export_drill.cpp:34`、`:256`；`kc-cli:594–595` |
| Gerber 格式的钻孔与贴片文件 | X2 头，含 `TF.CreationDate` | 否 | `kicad@10.0.8:pcbnew/exporters/gendrill_gerber_writer.cpp:197`；`pcbnew/exporters/gerber_placefile_writer.cpp:89` |
| 钻孔报告 | `Created on <当前时间>` | 不生成即可（`--generate-report` 是选项） | `kicad@10.0.8:pcbnew/exporters/gendrill_writer_base.cpp:1146`；`kc-cli:600–601` |
| 贴片坐标 | ascii 格式的头写 `created on <当前时间>` 与 KiCad 版本；csv 只写表头与数据，源码中没有时间与版本 | 用 `--format csv` | `kicad@10.0.8:pcbnew/exporters/place_file_exporter.cpp:180–186`、`:228–236`；`kc-cli:1406–1413` |
| BOM（CSV） | BOM 导出的代码中检索当前时间的写入点为 0 处（计算） | — | `kc-src`（检索，计算） |
| IPC-2581 | `HistoryRecord` 的 `origination`、`lastChange` 与 `AvlHeader` 的 `datetime` 为当前时间 | 否 | `kicad@10.0.8:pcbnew/pcb_io/ipc2581/pcb_io_ipc2581.cpp:1493–1495`、`:4047`；`kc-cli:1011` |
| ODB++ | `CREATION_DATE`、`SAVE_DATE` 与一处注释为当前时间 | 否 | `kicad@10.0.8:pcbnew/pcb_io/odbpp/odb_entity.cpp:127–128`；`pcbnew/pcb_io/odbpp/odb_eda_data.cpp:413` |
| STEP | KiCad 设置头部的文件名（输出文件名，不含目录）、作者 “Pcbnew”、组织 “Kicad”、来源系统 “KiCad to STEP converter” 与描述，不设置时间戳；时间戳与预处理器版本由 OCCT 写入，取值：未知 | 否 | `kicad@10.0.8:pcbnew/exporters/step/step_pcb_model.cpp:3167–3177` |
| GLB、PLY | 元数据含 `generator`（KiCad 版本）与 `generated_at`（当前时间）；另有 `pcb_name` 与 `source_pcb_file`，取自写出的文件名（`wxFileName fn( aFileName )`，前者不含扩展名，后者含扩展名，都不含目录） | 否 | `kicad@10.0.8:pcbnew/exporters/step/step_pcb_model.cpp:3965`、`:3979–3986`、`:4049`、`:4060–4068` |
| PDF（含按层导出的装配图） | `/CreationDate` 为本地当前时间 | 否 | `kicad@10.0.8:common/plotters/PDF_plotter.cpp:1993–2012` |
| ERC、DRC 报告 | 文本报告：DRC 写 `** Created on <当前时间> **`，ERC 写 `ERC report (<当前时间>, Encoding UTF8)`；JSON 报告含 `date` 与 `kicad_version` | 否 | `kicad@10.0.8:pcbnew/drc/drc_report.cpp:74`、`:155–158`；`eeschema/erc/erc_report.cpp:65–66`、`:166–169` |
| `SOURCE_DATE_EPOCH` | 源码中只在构建位图资源的 CMake 步骤中出现，导出代码中没有（计算） | — | `kicad@10.0.8:resources/bitmaps_png/CMakeLists.txt:1032–1033` |
| 版本串 | 来自构建（`GetBuildVersion`）；不同安装途径（dmg、PPA、Flathub）的同一 10.0.8 是否写出相同的版本串：未知 | — | 同上各行 |

**P20 无界面运行**

| 平台 | 能否无界面运行 P18、P19 的步骤 | 出处 |
| --- | --- | --- |
| macOS（负责人 Mac） | 未知：手册只写 `kicad-cli` 的位置，没有写显示要求；未本机核对（R15） | `kc-cli:89–92` |
| 托管 ubuntu-24.04-arm | 未知。出处并列，未作结论（R13）：(1) 开发者的容器页写镜像 “intended for usage of the kicad-cli binary which allows command line based tooling”，“Using the GUI environment via Docker is not supported”，10.x 镜像只有 amd64（P09）；(2) 开发者的 Dockerfile 运行层只装运行库（含 `libwxgtk3.2-1`、`libx11-6`、`libglu1-mesa`），列表中没有 X 服务器（计算），并在构建中运行 `kicad-cli -v`；(3) 源码：`kicad-cli` 的应用类继承 `wxAppConsole`；(4) gh-arm-image（镜像 20261111.182.1，OS 24.04.5 LTS）有 xvfb 2:21.1.12-1ubuntu1.9、Docker 28.0.4、Podman 4.9.3，没有 Flatpak 与 FUSE 的条目（计算） | `kc-dl-docker:24–31`；`kicad-docker@131ab51:Dockerfile.10.0-stable:128–175`、`:203–205`；`kicad@10.0.8:kicad/kicad_cli.cpp:618–620`；`gh-arm-image:10`、`:12`、`:74–75`、`:94`、`:288` |
| 试跑（2026-11-15，补充） | 本行回答上一行“未知”的部分，上一行照批 1 保留。两种 runner 都能无界面运行，arm 上不需虚拟显示：x86_64 用官方容器、arm 用官方 PPA，`kicad-cli version` 都输出 10.0.8；对示例板 `cm5_minima`，ERC 与 DRC 加 `--exit-code-violations` 都退出 5（有违例），Gerber、钻孔、BOM、贴片坐标与 STEP 都退出 0。导出 STEP 时两种 runner 都报 67 个器件的三维模型找不到（“Could not add 3D model for …”），退出码仍为 0，导出的 STEP 缺这些模型（D2 的 P14 照批 1 保留；按 ADR-0047 决策 3，试跑只作 D1、D3 的出处）。两次导出与两种 runner 的比对见补充 | [补充](#补充x86_64-runner-与一次试跑)；`trial-r2` |
| 开发者的平台支持 | 支持的处理器架构含 “ARM 64 bit”；“tested and are known to be working” 的发行版表中有 Ubuntu 24.04 (LTS)，停止支持 April 2029；不支持 Wayland。这些条目不分架构，也不写 `kicad-cli` 的显示要求 | `kc-sysreq:24–27`、`:69`、`:71–77`、`:109–110` |

### FreeCAD 1.1.4 与 KiCad StepUp

**P17 自动化接口与语言**

| 项 | FreeCAD 1.1.4 | 出处 |
| --- | --- | --- |
| 语言 | Python：“FreeCAD is built from scratch to be totally controlled by Python scripts.”；随附 Python 3.11（资产名带 `py311`；配方要求 `python >=3.11,<3.12`；锁定文件中 linux-aarch64 与 osx-arm64 都是 `python-3.11.14`），发布包把自己的 `python` 复制进 `bin/` | `fc-doc:FreeCAD_Scripting_Basics.md:4`；`fc-rel`；`FreeCAD@1.1.4:package/rattler-build/pixi.toml:27`；`package/rattler-build/pixi.lock:579`、`:1129`；`package/rattler-build/linux/create_bundle.sh:21` |
| 无界面入口 | `FreeCADCmd` 或 `freecadcmd`，或 `FreeCAD --console`：“no graphical user interface will be displayed”，可用 FreeCADGui 以外的全部模块，依赖 FreeCADGui 的模块可能不可用；无界面时可载入 FreeCADGui，但不建 GUI 文档 | `fc-doc:Start_up_and_Configuration.md:136–148`；`fc-doc:Headless_FreeCAD.md:4–8` |
| 命令行选项（节选） | `--console`、`--version`、`--log-file`、`--user-cfg`、`--run-test`、`--module-path`、`--python-path`、`--safe-mode`（把用户数据、配置、缓存、临时、宏与主目录换成临时目录）、`--pass` | `FreeCAD@1.1.4:src/App/Application.cpp:2194–2224`；`src/App/SafeMode.cpp:44–70` |
| 文件的处理 | 命令行给出的文件按扩展名处理：`.FCStd` 打开，`.FCMacro`、`.FCScript` 运行，`.py` 先作模块导入、导入抛出 Python 异常时再在 `__main__` 中运行一次，其他扩展名交给登记的导入模块 | `FreeCAD@1.1.4:src/App/Application.cpp:2809–2881` |
| 退出状态 | `sys.exit(n)` 转成 `SystemExitException`，main 以该码退出；脚本中的其他 Python 异常在 `processFiles` 中被捕获，只记一条 “Exception while processing file” 错误，这一分支不设退出码；初始化失败为 1、100、101。未捕获异常时的实际退出状态：未知（源码，未运行） | `FreeCAD@1.1.4:src/Base/Interpreter.cpp:478–482`、`:494–497`；`src/Main/MainCmd.cpp:87–90`、`:106–138`；`src/App/Application.cpp:2872–2877` |
| 须运行中图形界面的接口 | FreeCADGui 及依赖它的模块；Std ProjectUtil；Std Export 的对话框选项 | `fc-doc:Start_up_and_Configuration.md:146`；`fc-doc:Std_ProjectUtil.md:4`、`:21`；`fc-doc:Std_Export.md:24` |
| KiCad StepUp | Python（FreeCAD 工作台）；Init.py 在控制台模式也执行，把 `*.kicad_pcb`、`*.kicad_mod` 的导入登记给 `kicadStepUptools`；主模块在顶层执行 `import FreeCAD,FreeCADGui,Part,Mesh` 与 `from PySide import QtGui, QtCore`（源码）；无界面使用：开发者资料没有写，未知 | `ksu-src` ksu-src@3db98be:README.md:6、:10，Init.py:19–20，kicadStepUptools.py:426、:430–431 |

**P18**：不适用（PCB 工具的参数）。

**P19 导出可重现**

| 输出 | 事实 | 出处 |
| --- | --- | --- |
| STEP 头部（`Import.export`） | FreeCAD 设置作者（参数 `Mod/Part/STEP/Author`，缺省 “Author”）、组织（参数 `Company`）、来源系统（可执行程序名）与描述 “FreeCAD Model”；注释 “Don't set name because STEP doesn't support UTF-8”，文件名与路径不写入；不设置时间戳 | `FreeCAD@1.1.4:src/Mod/Import/App/WriterStep.cpp:51–69` |
| STEP 头部（`Shape.exportStep`） | 作者、组织与来源系统都固定为 “FreeCAD”，描述 “FreeCAD Model”；不写文件名，不设置时间戳 | `FreeCAD@1.1.4:src/Mod/Part/App/TopoShape.cpp:908–914` |
| STEP 时间戳的来源 | OCCT 7.8.1 建立 STEP 模型时用缺省的 `APIHeaderSection_MakeHeader`，其 `Init` 生成 time_stamp，`Interface_MSG::TDate` 在年份为 0、秒不为 0 时用系统当前日期补全；同一函数设名称、作者 “Author”、组织 “Open CASCADE”、预处理器版本串（宏 `XSTEP_PROCESSOR_VERSION`，值未核对）与授权 “Unknown”。FreeCAD 不覆盖时，time_stamp 是建立 STEP 模型时的系统时间（源码，未运行） | `occt781:src/STEPEdit/STEPEdit.cxx:39–43`；`occt781:src/APIHeaderSection/APIHeaderSection_MakeHeader.cxx:63–110`；`occt781:src/Interface/Interface_MSG.cxx:330–346` |
| 官方构建所用的 OCCT | 配方要求 `occt>=7.8,<7.9`，锁定文件中 linux-aarch64 与 osx-arm64 都是 `occt-7.8.1`；发布流程先 `pixi install` 再打包；发布资产内实际所含的 OCCT 版本：未核对（未知） | `FreeCAD@1.1.4:package/rattler-build/recipe.yaml:111`、`:156`；`package/rattler-build/pixi.lock:551`、`:1102`；`.github/workflows/build_release.yml:185–198`、`:244–245` |
| 能否固定或关闭 STEP 时间戳 | 没有见到选项：`fc-tar` 全部文件中与 STEP 头部有关的 `SetTimeStamp` 调用为 0 处，`SOURCE_DATE_EPOCH` 为 0 处（计算）；文档镜像中 STEP 头部的首选项只有 Company、Author、Product | `fc-tar`（检索，计算）；`fc-doc:Import_Export_Preferences.md:576–584` |
| STL | 二进制 STL 的 80 字节头缺省是固定串 “MESH-MESH-…”，写出时原样写入，`SetSTLHeaderData` 没有调用处（计算）；ASCII STL 写 `solid <对象名>`；三角化容差缺省 0.1 mm 或由参数传入 | `FreeCAD@1.1.4:src/Mod/Mesh/App/Core/MeshIO.cpp:1264–1265`、`:1661–1663`、`:1613–1616`；`src/Mod/Mesh/App/AppMeshPy.cpp:214–219` |
| 3MF | 用 zipios 写 zip，每个条目头部的时间取当时的本地时间；元数据写 `<metadata name="Application">FreeCAD</metadata>`；关闭该时间的选项：没有见到；不同时刻的两次导出 zip 头部不同（推理） | `FreeCAD@1.1.4:src/Mod/Mesh/App/Core/IO/Writer3MF.cpp:38–50`、`:62`、`:91–108`；`src/3rdParty/zipios++/zipoutputstreambuf.cpp:149–156` |
| 逐字节是否相同 | STEP、STL、3MF 同一提交两次导出，或规范化 STEP 时间戳后是否相同：未知 | — |
| KiCad StepUp 的导出 | 未知 | — |

**P20 无界面运行**（出处并列，未作结论，R13）

| 平台 | 开发者所写或所做的 | 对应的平台条目 | 结论 |
| --- | --- | --- | --- |
| macOS（Apple silicon） | `freecadcmd` 在 dmg 内的 `FreeCAD.app/Contents/Resources/bin/`；打包前运行 `freecadcmd --safe-mode --version` 作冒烟测试，1.1.4 发布构建的作业 “build (osx-arm64, macos-latest)” 结论 success；开发者 CI 的 CLI 测试用 `FreeCADCmd -t 0`、不加 xvfb-run，GUI 测试用 `xvfb-run FreeCAD -t 0`，1.1.4 标签提交上 “Pixi / build_with_pixi (macos-latest)” 的 “FreeCAD CLI tests on install” 结论 success；文档没有写“无须显示服务”（`FreeCAD@1.1.4:package/rattler-build/osx/create_bundle.sh:6`、`:19`、`:65–69`；`.github/workflows/sub_buildPixi.yml:154–171`、`:187–206`；`fc-ci`） | 下载页 “macOS 12 Monterey is the minimum supported version”（`fc-dl:55`） | 未知（未本机核对，R15） |
| 托管 ubuntu-24.04-arm | AppImage 内有 `usr/bin/freecadcmd`，AppRun 在第一个参数是 `usr/bin` 下的文件名时运行该程序；发布构建打包前运行 `freecadcmd --safe-mode --version`，当时还在 conda 环境中，不是从 AppImage 运行；Linux aarch64 发布作业在 GitHub 托管的 `ubuntu-22.04-arm` 上运行，1.1.4 结论 success；开发者 CI 的 Pixi 矩阵没有 arm Linux。FUSE：文档镜像只写 chmod 后运行与 `--appimage-extract` 后运行 `./AppRun`，没有写 FUSE；AppImage 项目文档写 “AppImages require FUSE to run”，Ubuntu 24.04 中 libfuse2 改名为 libfuse2t64。Flathub 包的 sockets 只有 x11（`FreeCAD@1.1.4:package/rattler-build/linux/create_bundle.sh:19`、`:59–63`；`package/rattler-build/linux/AppDir/AppRun:28–34`；`.github/workflows/build_release.yml:79`；`.github/workflows/sub_buildPixi.yml:74`；`fc-ci`；`fc-doc:AppImage.md:8–14`、`:132–144`；`appimage-fuse:40`、`:66`；`fc-flathub`） | gh-arm-image（20261111.182.1）：Python 3.12.3，缓存 Python 3.11.18；Docker 28.0.4、Podman 4.9.3；apt 表中有 xvfb；整份说明中没有 fuse、libfuse2、flatpak 或 snapd 的条目（计算）（`gh-arm-image:28`、`:74–75`、`:94`、`:186–187`、`:214–292`、`:288`） | 未知（不在托管 runner 上试跑，R15） |
| 试跑（2026-11-15，补充） | 本行回答上一行“未知”的部分，上一行照批 1 保留。解开 AppImage 后经 AppRun 启动 `freecadcmd`（[补充](#补充x86_64-runner-与一次试跑)；`trial-r2`） | `ubuntu-24.04` 与 `ubuntu-24.04-arm` | 两种 runner 都能：`--version` 为 “FreeCAD 1.1.4 Revision: 20260928 (Git shallow)”；脚本导出 STEP、STL、3MF，退出 0 |
| KiCad StepUp | 没有资料 | — | 未知 |

### OpenSCAD 2021.01 与 2026.11-RC0

**P17 自动化接口与语言**

| 项 | OpenSCAD | 出处 |
| --- | --- | --- |
| 接口 | 命令行程序 `openscad`：“OpenSCAD can not only be used as a GUI, but also handles command line arguments.”；macOS 上的可执行文件在 `/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD`；由其他进程启动时参数分开传递，不必双重转义 | `os-man-cli:104`、`:266–275`、`:172–173` |
| 主要选项（两个版本都有） | `-o`（可多次）、`--export-format`、`-D var=val`、`-p`/`-P`、`-d`（make 依赖文件）、`-q`、`--hardwarnings`（第一个警告即停，命令行模式下返回 1） | `os-rc0:src/openscad.cc:859–873`、`:920–924`、`:1188–1190`；`os-2101:src/openscad.cc:943–947`、`:976–979`、`:1180–1182` |
| 只在 RC0 的选项 | `-O section/key=value`；`--backend`（CGAL 或 Manifold，默认 Manifold）；`--summary`、`--summary-file`（JSON） | `os-rc0:src/openscad.cc:868–870`、`:890–891`、`:906–910` |
| 语言 | OpenSCAD 语言（`.scad` 脚本）；实验性的 Python 引擎只在构建时打开 `ENABLE_PYTHON`（默认 OFF）的版本中有，说明写 “implies risk of malicious scripts downloaded”，发布构建不在其列（推理） | `os-rc0:openscad.appdata.xml.in:28`；`os-rc0:CMakeLists.txt:78`；`os-rc0:src/Feature.cc:51–54` |
| 须运行中图形界面的接口 | 无：带 `-o` 时不启动图形界面（P20） | `os-man-cli:113–115` |

**P18**：不适用（PCB 工具的参数）。

**P19 导出可重现**

| 输出 | 版本 | 源码所示的内容 | 时间戳、版本串、路径 | 出处 |
| --- | --- | --- | --- | --- |
| STL（ASCII） | 2021.01、RC0 | 首行 `solid OpenSCAD_Model`，末行 `endsolid OpenSCAD_Model`；写数时把区域设置暂设为 C | STL 导出源码中没有时间戳、版本串或路径（计算） | `os-2101:src/export_stl.cc:204–205`、`:222`；`os-rc0:src/io/export_stl.cc:300–303` |
| STL（二进制） | 2021.01、RC0 | 80 字节头 “OpenSCAD Model\n”，后接三角形数与三角形 | 同上 | `os-2101:src/export_stl.cc:198`；`os-rc0:src/io/export_stl.cc:271–293` |
| 3MF | 2021.01 | 由 lib3mf 写出；`export_3mf.cc` 中没有元数据或时间的调用（计算） | 源码层面没有；ZIP 容器内条目的时间由 lib3mf 决定：未知 | `os-2101:src/export_3mf.cc` |
| 3MF | RC0 | `add-meta-data` 默认 true，写入 Title（默认取输入文件名，不含目录）、Application “OpenSCAD (https://www.openscad.org/)”（不含版本号）与 CreationDate（导出时的 UTC 时间） | `-O export-3mf/add-meta-data=false` 关闭整组元数据（源码）；ZIP 条目时间：未知 | `os-rc0:src/io/export_3mf_v2.cc:389–399`；`os-rc0:src/io/export.h:56`；`os-rc0:src/io/export_3mf_v1.cc:440–441`；`os-rc0:src/core/Settings.cc:462`；`os-rc0:src/io/export.cc:189`、`:309–315`；`os-rc0:src/openscad.cc:514–517`、`:868–870` |
| DXF、SVG（回程用） | RC0 | DXF 头部注释 “DXF from OpenSCAD”；SVG 的 `<title>` 为 “OpenSCAD Model” | 源码中没有时间戳（计算） | `os-rc0:src/io/export_dxf.cc:58–59`；`os-rc0:src/io/export_svg.cc:112–118` |
| STEP | — | 不能导出（P07） | 不适用 | P07 |
| 逐字节是否相同 | 两个版本 | 同一提交两次导出 STL、3MF 是否逐字节相同：未知 | — | — |

RC0 另有实验功能 `predictible-output`（“Attempt to produce predictible, diffable outputs”），只在定义了 `ENABLE_EXPERIMENTAL` 的构建中生效，CMake 的 `EXPERIMENTAL` 默认 OFF，快照构建加 `-DEXPERIMENTAL=ON`，标签触发的发布构建类型为 release（`os-rc0:src/Feature.cc:38–41`、`:73–79`；`os-rc0:CMakeLists.txt:41`；`os-rc0:scripts/release-common.sh:53`、`:131–133`；`os-rc0:.circleci/config.yml:181–185`、`:597–638`）；RC0 的官方二进制是否含此功能：未知（按构建配置推理为不含）。2021.01 没有此功能（计算）。这一开关不据以推断默认输出是否可重现。

**P20 无界面运行**

| 项 | 内容 | 出处 |
| --- | --- | --- |
| 源码：命令行分支 | 给出 `-o` 时逐个输出调用 `cmdline()`，不调用 `gui()`；只有要进图形界面时，X11 构建才检查 `DISPLAY`，没有时记 “Requested GUI mode but can't open display!” 并返回 1 | `os-rc0:src/openscad.cc:188–200`、`:1150–1215`；`os-2101:src/openscad.cc:654–667`、`:1156–1193` |
| 手册 | “When called with the -o option, OpenSCAD does not start the GUI” | `os-man-cli:113–115` |
| 开发者 Docker 说明 | STL/3MF 导出的示例是 `docker run … openscad/openscad:latest openscad -o CSG.3mf CSG.scad`，不加 `xvfb-run`；“Note that PNG renderings currently still needs the X display in all release versions. So this needs `--init` and run via `xvfb-run`.” | `os-docker-desc:49–58`、`:60–76` |
| 开发者 CI | Linux 测试矩阵为 ubuntu-22.04 与 ubuntu-24.04，没有 ubuntu-24.04-arm；macOS 测试为 macos-latest | `os-rc0:.github/workflows/linux-tests.yml:15`；`os-rc0:.github/workflows/macos-tests.yml:20` |
| macOS（负责人 Mac） | 未知（未本机核对，R15）；开发者没有另写 macOS 的无界面要求 | `os-man-cli:266–275` |
| 托管 ubuntu-24.04-arm | 未知（未试跑，R15）。出处并列，未作结论（R13）：Docker 途径的 STL/3MF 示例不带 `xvfb-run`；AppImage 途径 OpenSCAD 没有写要求，AppImage 项目文档写须 FUSE，或用 `--appimage-extract`；Snap 的 `openscad` 与 `openscad-nightly` 都是 strict 约束；gh-arm-image（20261111.182.1）有 Docker 28.0.4、Podman 4.9.3、xvfb，检索 fuse、snap、flatpak 都是 0 处（计算） | `os-docker-desc:49–76`；`appimage-fuse:23`、`:35`、`:40`；`os-snap`；`gh-arm-image:10`、`:12`、`:74–75`、`:94`、`:288` |
| 试跑（2026-11-15，补充） | 本行回答上一行“未知”的部分，上一行照批 1 保留。2021.01：两种 runner 都能，解开 AppImage 后经 AppRun，`--version` 为 “OpenSCAD version 2021.01”，`-o` 导出 STL、3MF 退出 0。RC0：x86_64 上不加系统包时不能启动，AppRun 报 `libEGL.so.1: cannot open shared object file`，退出 127；装系统包后能否运行：未知（试跑不装额外的系统包）。arm 上没有 RC0 的构建（P09，不是试跑所示） | [补充](#补充x86_64-runner-与一次试跑)；`trial-r2` |

### build123d 0.13.0

**P17 自动化接口与语言**：只有 Python API，语言是 Python，要求 `>=3.11,<3.15`；没有命令行入口（pyproject 没有 `[project.scripts]` 一节，轮子里没有 `entry_points.txt`，计算）；开发者的自检方法是打开 Python 解释器、导入后调用；查看器是可选依赖 `ocp_vscode`，安装页把图形界面写作“如果你想要”，不是必需（`b3d-pyproject:17`、`:68–72`；`b3d-whl` 清单；`b3d-doc-inst:68–74`；`b3d-readme:237–239`）。库中另有 `export_to_pcbway`，把 STEP 上传到 PCBWay 的服务并用浏览器打开报价页，模块导入时加载 `requests` 与 `webbrowser`；`export_step` 本身不联网（`b3d-exp3d:580–651`、`:32–34`、`:42`、`:364–446`）。

**P18**：不适用（PCB 工具的参数）。

**P19 导出可重现**

| 输出 | 事实 | 出处 |
| --- | --- | --- |
| STEP | 时间戳可由 `timestamp=` 固定（str 照写，datetime 写 `isoformat()`），开发者测试断言头部时间戳等于给定值（含 `"0000-00-00T00:00:00"`）；头部名称取导出对象的 `label`，未设 label 时写什么：未知；originating system 固定为 `"build123d"`；作者与组织两行在源码中是注释，由 OCCT 默认决定，值：未知；预处理器版本串、授权：源码不设，未知。同一提交两次导出、或 macOS 与 Linux 两处导出是否逐字节相同：未知（测试只断言时间戳） | `b3d-exp3d:409–427`；`b3d-test:160–181`；`b3d-doc-ie:266–273` |
| STL | 选项只有 tolerance、angular_tolerance、ascii_format；头部由 OCCT 的 `StlAPI_Writer` 决定，值：未知；是否逐字节相同：未知 | `b3d-exp3d:449–491` |
| 3MF | `uuid_value` 传入时写入网格的 UUID，不传时不设，此时 Lib3MF 写什么、有无时间或随机值：未知；`add_meta_data` 与 `add_code_to_metadata` 加元数据，后者写入调用它的代码；是否逐字节相同：未知 | `b3d-mesher:188–231`、`:438–443`、`:560–574`；`b3d-doc-ie:305–306` |
| 路径 | 用 label 可把 STEP 头部名称定为固定值；未设 label 时头部是否带路径：未知；STL、3MF：未知 | `b3d-exp3d:416–417` |

**P20 无界面运行**

| 平台 | 内容 | 出处 |
| --- | --- | --- |
| 开发者所写的要求 | 开发者文档与 README 没有写显示服务器、FUSE、Flatpak 或容器引擎的要求，也没有写 “headless”。逐词检索（不分大小写，计算）：X11、headless、xvfb、docker、container、flatpak、fuse 在三份资料中都是 0 处；display 与 OpenGL 只在 `b3d-doc-ie` 出现 3 处，都在 glTF、SVG 格式的介绍与 `export_gltf` 的说明中（`b3d-doc-ie:68`、`:85`、`:232`），不是运行要求 | `b3d-doc-inst`；`b3d-doc-ie`；`b3d-readme` |
| macOS（Apple silicon） | 未知（未本机核对，R15）。出处并列，未作结论：PyPI 有原生依赖的 `macosx_11_0_arm64` 轮子，3MF 库是 `universal2`；开发者 CI 于 2026-09-21 用标签 `macos-14` 跑 pytest，结论 success，但查询日 runner-images README 把 `macos-14` 列为 x64，并写 macOS 14 镜像已于 2026-11-02 退役，这次运行不能当作 macOS arm64 的出处 | `ocp-pypi`；`lib3mf-pypi`；`b3d-ci-yml:13–20`；`b3d-ci-jobs`（job 106502418137）；`gh-images-readme:35`、`:41` |
| 托管 ubuntu-24.04-arm | 未知（未试跑，R15）。出处并列，未作结论：开发者 `tests` 工作流的矩阵含 `ubuntu-24.04-arm`（Python 3.14，setup-uv 安装，`uv pip install -e .[development]`，依赖不固定），在 v0.13.0 的提交 `38effd3` 上 job 106502417983 “tests (3.14, ubuntu-24.04-arm)” 于 2026-09-21 结论 success，pytest 含 STEP 导出与时间戳的测试；这不是 kyto 的运行，当日镜像版本未知（日志要登录才能看，没有取），所用 OCP 不是 8.0.1.1.0（它上传于 2026-10-05，计算）。OCP 的 Linux aarch64 轮子中，扩展模块 `OCP.cpython-312-aarch64-linux-gnu.so` 直接依赖轮子内的 `libTKOpenGl` 与 `libTKService`，二者需要系统的 `libGL.so.1`（前者）与 `libX11.so.6`（二者），轮子里没有这两个系统库（计算，解析 ELF 依赖）；gh-arm-image（20261111.182.1）的 apt 表中没有 libgl1、libx11-6 的条目（计算），这张表是否列全：未知；镜像有 Python 3.12.3 与缓存的 3.11–3.15、xvfb；runner 的 glibc 是否满足 `manylinux_2_28`：未核对 | `b3d-ci-yml:13–20`、`:36`；`b3d-ci-setup:13–24`；`b3d-ci-runs`；`b3d-ci-jobs`；`ocp-pypi-proj`；`ocp-whl-linux`；`gh-arm-image:10–12`、`:28`、`:186–191`、`:214`、`:288` |
| 试跑（2026-11-15，补充） | 本行回答上一行“未知”的部分，上一行照批 1 保留。两种 runner 都能：用镜像的 Python 3.12.3 建虚拟环境，`pip install build123d==0.13.0 cadquery-ocp-novtk==8.0.1.1.0`，其余依赖由 pip 当日解析，装上 58 个包；只按版本安装，没有按哈希核对所装的轮子（见补充）；导出 STEP、STL、3MF，退出 0；OCP 扩展所需的 `libGL.so.1`、`libX11.so.6` 在两种镜像中都有（`ldd`） | [补充](#补充x86_64-runner-与一次试跑)；`trial-r2` |

### 结构模型的可重现检查（R12）

三个机械 CAD 的导出能否在托管 runner 上无界面运行都是未知（上面各 P20）。若选定的工具不能在托管 runner 上运行，该工具的结构模型 PR 达不到级 1 的“另要求 CI 的可重现检查通过”（`casxi-build@bb4fb9bb:plans/kyto.md:183`），改动须负责人 ADR 与批准的计划变更；本提案只写这一代价（R12）。KiCad 一侧同理：ERC、DRC 与制造输出只能在本机运行时，它们不是仓库检查（护栏 4，R11）。

### 对脚本与工具语言的影响（P21）

范围只及 CAD 脚本与 `cargo xtask check` 中设计工具的步骤；HIL 软件（ADR-0036 决策 10）与嵌入式固件（ADR-0039 决策 7，Rust、MIT）不在其中，不重开（R14）。许可路径按 kyto 的划分：模型与设计源是设计文件，属 CERN-OHL-P-2.0；`tools/`、`xtask/`、`.github/` 下的脚本属 MIT（`kyto@f447c36:CONTRIBUTING.md:495–502`）；CAD 工具 ADR 之前 `tools/` 不加 CAD 脚本（`koine@ddd65546:plans/kyto.md:147`）。插件与辅助工具的许可照写（P03），不判断能否复制其代码。

| 工具 | 自动化接口 | 检查能否在 xtask 中以 Rust 调用命令行写成 | 第二种语言、版本固定与路径 | 许可路径 |
| --- | --- | --- | --- | --- |
| KiCad | `kicad-cli`（P17） | 能（推理）：ERC、DRC 与各项导出都有命令，报告有 JSON，加 `--exit-code-violations` 时有违例返回 5（P18）；豁免存在哪个文件、P11 的规则是否在 CLI DRC 中检查：未知（P18） | 不必加。只在用 SWIG 或 IPC API 写脚本时需要 Python：SWIG 在 KiCad 11 移除，IPC API 须运行中的 KiCad（P17）；kicad-python 在 PyPI 有版本，SWIG 模块随 KiCad 安装（推理） | KiCad 设计源（`.kicad_sch`、`.kicad_pcb`、`.kicad_pro`、`.kicad_dru` 等）属 CERN-OHL-P-2.0；调用 `kicad-cli` 的 Rust 代码在 `xtask/`，属 MIT |
| FreeCAD | `freecadcmd` 运行 Python 脚本（P17） | 不能只用 Rust：xtask 以子进程调用 `freecadcmd`，导出与检查的逻辑写成由 FreeCAD 内置解释器执行的 Python 脚本（推理）；隐藏选项 `--output` 不向用户显示，出错只记日志（P07；退出码因此不变，推理） | Python，版本随 FreeCAD 发布资产固定（1.1.4 为 3.11），不依赖 runner 的系统 Python（P17）；路径按 kyto 的许可划分有两种可选，由 ADR 选：(a) 导出与检查脚本放在 `xtask/` 或 `tools/`（MIT）；(b) 脚本属模型源时，与 `.FCStd` 放在设计文件的路径（CERN-OHL-P-2.0） | `.FCStd` 模型与导出属 CERN-OHL-P-2.0；脚本按 (a) 属 MIT，按 (b) 属 CERN-OHL-P-2.0；StepUp 若用，是 AGPL 的插件，不判断 |
| OpenSCAD | `openscad` 命令行（P17） | 能（推理）：导出只需 `openscad -o`；走 Docker 途径时 xtask 调用的是 `docker run …`（推理） | 不必加；模型语言是 OpenSCAD 语言本身，由 ADR 写定（ADR-0036 决策 10 的 CAD 脚本一句） | `.scad` 与参数集 `.json` 属 CERN-OHL-P-2.0；随附 MCAD 为 LGPL 2.1，照写 |
| build123d | 只有 Python API（P17） | 不能：模型本身是 Python 程序，导出要在 Python 中调用 `export_step`、`export_stl`、`Mesher.write`；xtask 可把运行 Python 程序作为子进程调度（推理） | Python（`>=3.11,<3.15`）：runner 预装 3.12.3（`gh-arm-image:28`），缓存 3.11.18–3.15.2（`:186–191`），其中 3.11–3.14 在 build123d 的范围内（出处并列，未作结论）；负责人 Mac 上有无合适的 Python：未知；依赖树 59 个包（计算，`pypi-deps`）都要按版本加哈希固定（P09）；kyto 的 check.yml 现在只装 Rust 工具链（`kyto@f447c36:.github/workflows/check.yml:28–29`），要加 Python 与安装步骤；路径：模型 `.py` 放在设计文件的路径（CERN-OHL-P-2.0），导出驱动脚本与带哈希的依赖锁定文件有两种可选，由 ADR 选：(a) 放在 `xtask/` 或 `tools/`（MIT）；(b) 随模型放在设计文件的路径（CERN-OHL-P-2.0） | 模型 `.py` 属 CERN-OHL-P-2.0；导出驱动脚本与锁定文件按 (a) 属 MIT，按 (b) 属 CERN-OHL-P-2.0；`.github/` 下工作流的改动属 MIT；build123d、OCP 绑定（Apache-2.0）、OCCT（LGPL 2.1 加例外）与 3MF 库照写（P03） |

## CP-T2：交期与到位条件（按组合）

### 托管 runner 的平台出处（三个组合共用）

- **gh-arm-image**（`actions/runner-images@badd797:images/ubuntu/Ubuntu2404-Arm64-Readme.md`，Image Version 20261111.182.1，OS 24.04.5 LTS，`gh-arm-image:10–13`）：Python 3.12.3（`:28`），缓存的 Python 3.11.18、3.12.16、3.13.18、3.14.10、3.15.2（`:186–191`）；Pip 24.0（`:37–39`）；Docker Client 与 Server 28.0.4（`:73–75`）、Podman 4.9.3（`:94`）；apt 包中有 xvfb（`:288`）；说明中没有 flatpak、fuse、libfuse2、libfuse2t64 或 snapd 的条目（计算）。镜像随时更新，以上是查询日的版本。
- **gh-x64-image**（补充；`actions/runner-images@e130079:images/ubuntu/Ubuntu2404-Readme.md`，Image Version 20261111.370.1，OS 24.04.5 LTS，`gh-x64-image:10–12`）：Python 3.12.3（`:29`）；Docker Client 与 Server 28.0.4（`:78–79`）、Podman 4.9.3（`:98`）；apt 包中有 xvfb（`:330`）；说明中没有 libgl、libegl、fuse、flatpak 或 snapd 的条目（计算）。试跑时 runner 的 ImageVersion 与之相同（`trial-r2`）。
- **GitHub 托管 runner 的文档**：公开仓库的标准 runner 中 `ubuntu-24.04-arm` 为 Linux arm64、4 CPU、16 GB 内存、14 GB SSD（`gh-hosted:323–332`）；“Use of the standard GitHub-hosted runners is free and unlimited on public repositories”（`gh-hosted:286`）；Linux 虚拟机可用免密码 sudo 安装工具（`gh-hosted:476–481`）；公开仓库的标准 runner 不计入额度（`gh-billing-actions:123–124`）。kyto 是公开仓库（`koine@ddd65546:plans/kyto.md:18`）。

### 交期（P22、P23；查询日 2026-11-15）

| 项 | 组合 1：KiCad + FreeCAD | 组合 2：KiCad + OpenSCAD | 组合 3：KiCad + build123d |
| --- | --- | --- | --- |
| 许可（P22，SPDX 照写） | KiCad：GPL-3.0-or-later，库 CC-BY-SA-4.0 加例外（P03）；FreeCAD：多种写法，源文件头 `LGPL-2.1-or-later`（P03）；StepUp（可选）：AGPL，没有 SPDX（P03） | KiCad 同左；OpenSCAD：GPL-2.0 加 CGAL 例外、`GPL-3.0+` 等写法并存（P03） | KiCad 同左；build123d：Apache-2.0；OCP 绑定 Apache-2.0；轮子内 OCCT 为 LGPL 2.1 加例外或商业许可（开发者仓库），轮子中没有许可文件（P03） |
| 费用与档（P22） | 没有价格：KiCad 下载页只有自愿捐赠（`kc-dl-mac:57–61`），FreeCAD 下载页只有捐赠与赞助（`fc-dl:12–47`）。许可档或使用限制：无，KiCad 以 GPL 第 3 版或更高发布（`kc-lic:24`），GPL 正文 “explicitly affirms your unlimited permission to run the unmodified Program”（`kc-lic:66`）；FreeCAD 的 LICENSE（LGPL 2.1）写 “The act of running a program using the Library is not restricted”（`FreeCAD@1.1.4:LICENSE:143–144`） | KiCad 同左；OpenSCAD：“It is free software”（`os-docker-desc:31`），下载页与发布页没有价格。许可档或使用限制：无，COPYING 中 GPL 第 2 版的正文写 “The act of running the Program is not restricted”（`os-rc0:COPYING:80–82`；2021.01 的 COPYING 与之逐字节相同，P03） | KiCad 同左；build123d：许可文件授予 “no-charge, royalty-free” 的许可（`b3d-lic:67–69`、`:74–76`），页面没有价目 |
| 是否须账户（P22） | 否：KiCad dmg 与 FreeCAD dmg、AppImage 以未登录的 HEAD 请求得 200（`dl-head`）；Flathub 与 Snap 安装是否须账户：未知；KiCad PPA：`kc-ppa` 的 Launchpad API 以未登录的请求取得（HTTP 200，该目录 `access.txt`），apt 从 PPA 安装是否须账户：未知 | KiCad 同左；OpenSCAD 2021.01 与 RC0 的 dmg 以未登录的 HEAD 请求得 200，不须账户（`dl-head`）；Docker Hub 匿名拉取不须账户，但未认证用户每 6 小时每个 IPv4 地址或 IPv6 /64 子网限 100 次（`docker-limits:986–1008`） | KiCad 同左；build123d：PyPI 的 JSON、轮子与源码包以不登录、不带 cookie 的请求取得，不须账户；安装页的命令没有登录步骤（`b3d-doc-inst:33–34`） |
| macOS 官方途径与可固定的版本（P23） | KiCad：universal dmg，版本化链接加 SHA-256（摘要取自 KiCad 在 GitHub 的源码镜像的发布附件，组合属推理，P09）；FreeCAD：arm64 dmg，固定链接加 SHA-256（P09）；StepUp：只能按提交 | KiCad 同左；OpenSCAD 2021.01：只有 “64 bit Intel” dmg，固定链接加 SHA-256；RC0：universal dmg（“supporting Intel and Apple Silicon systems”，macOS 12 或更新），固定链接加 SHA-256 与 `.asc`，保留期未知（P09；`os-dl:37–40`、`:105–109`） | KiCad 同左；build123d：`pip install build123d`（`b3d-doc-inst:33–34`），按 PyPI 版本加文件哈希固定（P09） |
| Ubuntu 24.04 arm64 官方途径与可固定的版本（P23） | KiCad：PPA（只保留当前版本，快照约两周）或 Flathub（按提交，保留期未知）；没有 arm64 的官方容器或 AppImage（P09）。FreeCAD：aarch64 AppImage（固定链接加 SHA-256）或 Flathub（按提交）、Snap（按修订的方法未知）（P09） | KiCad 同左。OpenSCAD 2021.01：开发者 Docker 镜像（按摘要）或 aarch64 AppImage（加 SHA-256）；RC0：没有开发者的 aarch64 Linux 构建（P09）；开发快照不属 R03 的版本行，不列 | KiCad 同左。build123d：PyPI 轮子（`manylinux_2_28_aarch64`），按版本加哈希固定（P09） |
| Ubuntu 24.04 x86_64 官方途径与可固定的版本（P23，补充） | KiCad：官方容器按摘要（Docker Hub 匿名拉取，限额同 `docker-limits:986–1008`），或 PPA、Flathub、AppImage（P09）。FreeCAD：x86_64 AppImage，固定链接加 SHA-256；或 Flathub（按提交）、Snap（按修订的方法未知）（P09） | KiCad 同左。OpenSCAD 2021.01：AppImage 加 SHA-256 或 Docker 镜像按摘要；RC0：AppImage 加 SHA-256（P09） | KiCad 同左。build123d：PyPI 轮子（`manylinux_2_28_x86_64`），按版本加哈希固定（P09） |
| 社区途径（非官方） | KiCad：Homebrew cask；Debian arm64 查询日没有 10.0.8（sid 10.0.7）（`deb-madison`）；Ubuntu noble 档案（universe）为 7.0.11（`ub-noble`）。FreeCAD：Homebrew cask；conda-forge 的 1.1.x 只到 1.1.3，在 1.1.4 所修两条安全公告的受影响范围内，另有版本号 2026.09.16 的构建，是否含这两项修复：未知（P09；`fc-conda`） | KiCad 同左；OpenSCAD：Homebrew cask `openscad`（2021.01）于 2026-09-01 停用，原因 “fails_gatekeeper_check”（`os-brew`）；Ubuntu noble 的 2021.01-6build4 是发行版构建（`os-lp`） | KiCad 同左；build123d：conda-forge 最新为 0.9.1，没有 0.13.0（`cf-b3d`） |

### 到位条件（P24）

R13：两格只写出处直接写明的、R15 准许的本机核对或 ADR-0047 决策 3 的试跑所示的，否则写“未知”；本任务没有本机核对（第 28 批）。到位条件的 runner 是 `ubuntu-24.04`，`ubuntu-24.04-arm` 作对照（ADR-0047 决策 2；补充）。

| 条件 | 组合 1 | 组合 2 | 组合 3 |
| --- | --- | --- | --- |
| 固定的版本能否装在负责人 Mac（Apple silicon）上 | 未知。出处并列，未作结论：KiCad 下载页写 10.0.8 “supported on macOS 12 and newer”（`kc-dl-mac:23`），系统要求表只列 13.x–15.x（`kc-sysreq:56–67`）；FreeCAD 下载页写 macOS 12 为最低版本、有 arm64 dmg（`fc-dl:55`；P09） | 未知。KiCad 同左；OpenSCAD 2021.01：开发者只给 “64 bit Intel” 构建、OS X 10.9 或更新，没有写 Apple silicon（`os-dl:37–39`）；RC0：出处写明通用构建支持 Apple Silicon、macOS 12 或更新（`os-dl:106`） | 未知。KiCad 同左；build123d：PyPI 有 `macosx_11_0_arm64` 轮子（P09），要求 Python 3.11–3.14，负责人 Mac 上的 Python 未核对 |
| 能否在托管 `ubuntu-24.04` 上无界面运行（补充） | 能：KiCad 官方容器与 FreeCAD AppImage（试跑） | KiCad 能（试跑）；OpenSCAD 2021.01 能；RC0 的 AppImage 不加系统包时不能启动（缺 `libEGL.so.1`，试跑），装系统包后：未知 | 能：KiCad 与 build123d（试跑） |
| 能否在托管 `ubuntu-24.04-arm` 上无界面运行（对照，补充） | 能：KiCad 的 PPA 与 FreeCAD AppImage（试跑） | KiCad 能；OpenSCAD 2021.01 能（试跑）；RC0 没有 aarch64 构建（P09） | 能（试跑） |
| 同一固定版本在 Mac 与 runner 上的官方构建（计算，补充） | KiCad 10.0.8：Mac 有 dmg，x86_64 runner 有官方容器与 AppImage，arm runner 上只有 PPA（会被取代）与 Flathub（须先装 Flatpak）；两种 runner 上的构建写入 Gerber 与钻孔的版本串不同（容器 `10.0.8`、PPA `10.0.8-10.0.8~ubuntu24.04.1`），板的 STEP 分别由 OCCT 7.8 与 7.6 写出（试跑）；Mac 的 dmg 写入什么：未知（P19）。FreeCAD 1.1.4：三处都有发布资产 | OpenSCAD 没有一个版本在 Mac 与 runner 上都有开发者的原生构建：2021.01 在 Mac 上只有 Intel 构建（在 Apple silicon 上：未知）；RC0 在 Mac 有 universal 构建，x86_64 runner 上的 AppImage 不加系统包时不能启动（试跑，装系统包后：未知），arm 上没有构建（P09） | build123d 0.13.0：三处都有轮子 |
| 往返中只能在图形界面做的步骤 | KiCad 的 IDF 导出、DXF/SVG 导入；StepUp 的推拉 | KiCad 的 DXF/SVG 导入 | KiCad 的 DXF/SVG 导入 |

### 到位条件不满足时的做法（P25）

补充之前，三个组合的到位条件都不能写“能”，下列做法是按出处写的，各写出处与代价；补充的试跑之后，`ubuntu-24.04` 上组合 1、组合 3 与组合 2 的 2021.01 都能运行（[补充](#补充x86_64-runner-与一次试跑)），下列做法留作 arm 对照、RC0 与试跑没有覆盖之处的参考。不自建 runner（CP-T2，护栏 4）；本任务除 ADR-0047 的一次试跑外不实施其中任何一种（R13）。

**A. 只在本机核对**（三个组合都可选）：不是仓库检查，按护栏 4 只作迭代（`casxi-build@bb4fb9bb:plans/kyto.md:165`）；电气设计源一级的 DRC、ERC 结果按护栏 4 另记（`casxi-build@bb4fb9bb:plans/kyto.md:184`），只在本机运行时这些结果来自本机，怎样记录由 ADR 写定（R11）；结构模型 PR 达不到级 1 的 CI 可重现检查（`casxi-build@bb4fb9bb:plans/kyto.md:183`），改动须负责人 ADR 与批准的计划变更（R12）；首个设计文件随附所选设计工具的检查（`kyto@f447c36:CONTRIBUTING.md:125–128`），只在本机运行时这些检查不在 `cargo xtask check` 中（推理）。

**B. 在托管 runner 上另找可运行的方式**

| 做法 | 组合 1 | 组合 2 | 组合 3 | 代价与出处 |
| --- | --- | --- | --- | --- |
| B1 开发者的容器镜像 | KiCad：10.x 只有 amd64：在 `ubuntu-24.04` 上可用（试跑用它），在 arm 上不可用（P09；补充）。FreeCAD：没有找到开发者的镜像（P09） | KiCad 同左。OpenSCAD 2021.01：arm64 镜像，按摘要固定；RC0：没有镜像标签（P09） | KiCad 同左；build123d：开发者没有镜像（P09） | 每次运行拉取镜像，有 Docker Hub 匿名拉取限额（`docker-limits:1007–1008`），托管 runner 的出口地址是否与他人共用：未知；容器内能否无界面运行：KiCad 的官方容器在 `ubuntu-24.04` 上能（试跑），OpenSCAD 2021.01 的镜像未试，未知（补充）；arm runner 有 Docker 28.0.4 与 Podman 4.9.3（`gh-arm-image:74–75`、`:94`），x86_64 runner 同（`gh-x64-image:78–79`、`:98`） |
| B2 AppImage | KiCad：没有 arm64 AppImage，x86-64 有（`kc-dl-linux:23`；补充）。FreeCAD：aarch64 AppImage | KiCad 同左。OpenSCAD 2021.01：aarch64 AppImage；RC0 只有 x86-64（P09） | KiCad 同左；build123d：不适用 | 镜像说明中没有 FUSE；AppImage 文档写须 FUSE，可用 `--appimage-extract`，Ubuntu 24.04 中包名为 libfuse2t64，可在作业中免密码 sudo 安装（出处并列，未作结论）（`appimage-fuse:40`、`:66`；`gh-hosted:476–481`）；FreeCAD 每次下载 755,591,688 字节（aarch64）或 820,812,280 字节（x86_64）（`fc-rel`），除非 kyto 自存缓存；`--appimage-extract` 后经 AppRun，FreeCAD 1.1.4 与 OpenSCAD 2021.01 在两种 runner 上都能运行，RC0 的 x86_64 AppImage 不加系统包时不能启动（试跑；补充） |
| B3 软件包索引或软件源 | KiCad：PPA（只有当前版本）或 Flathub（要先在作业中装 Flatpak，镜像说明中没有；Flathub summary 的安装大小是 x86_64 构建的元数据（runtime 字段 `org.gnome.Sdk/x86_64/51`）：应用 installed_size 1,252,953,088 字节加 runtimeInstalledSize 2,458,825,216 字节，约 3.7 GB（计算）；aarch64 的安装大小：未知，`fh-kicad`）。FreeCAD：Flathub（summary 的大小同样是 x86_64 构建的元数据（runtime 字段 `org.kde.Platform/x86_64/6.11`）：应用 1,339,232,256 字节、运行时 1,097,583,616 字节；aarch64 的安装大小：未知，`fc-flathub`）或 Snap | KiCad 同左。OpenSCAD：Ubuntu 软件源的 2021.01（发行版构建，非官方）；OBS 夜间源是开发快照，不属 R03 的版本行，也不能按版本固定（P09） | KiCad 同左。build123d：PyPI 按版本加哈希（pip 的 hash-checking 模式 `--require-hashes`，`pip-secure:87–100`） | PPA：新版发布约 1–2 天后旧版从 PPA 删除（`kc-ppa`，计算），此后只能经快照取得，快照 “retained for approximately two weeks”（`lp-snap:373`），按版本固定约两周后失效（推理）；Flathub 旧提交保留期未知；runner 有 14 GB SSD（`gh-hosted:323–332`）；PyPI：CI 依赖 PyPI 的可得性，文件可被维护者删除（`pypi-ts:112`），kyto 的 check.yml 要加 Python 步骤 |
| B4 在工作流中从源码构建 | KiCad：开发者的 Dockerfile 按 `KICAD_VERSION` 从源码构建（Debian trixie，OCCT 7.8），开发者只建 amd64（`kicad-docker@131ab51:Dockerfile.10.0-stable:1–75`、`:158–163`；`kicad-docker@131ab51:README.md:52–57`）。FreeCAD：开发者的 rattler-build/pixi 配方，1.1.4 的 linux-arm64 发布作业从 15:11:20Z 运行到 16:30:53Z（约 1 小时 20 分，计算，`fc-ci`） | KiCad 同左；OpenSCAD：任一版本的源码包（RC0 `9e641229…`，`os-rc0-sums`） | KiCad 同左；build123d 有源码包（`b3d-sdist`），但 `cadquery-ocp-novtk` 8.0.1.1.0 在 PyPI 上只有轮子（计算） | 在 arm64 上能否构建成功、构建时间与依赖：未知；公开仓库的标准 runner 不收费（`gh-billing-actions:123–124`） |
| B5 kyto 自建并存放固定版本的镜像或包缓存 | KiCad：例如由 PPA 的 arm64 包或 Flathub 提交做成的镜像或缓存（推理）；FreeCAD：存 AppImage | 同左；OpenSCAD：存镜像或 AppImage | 同左；build123d：存两平台的轮子（单个 OCP 轮子约 61–63 MB：cp312 的 macOS 63,094,149 字节、Linux 61,507,700 字节，计算，`ocp-pypi`） | 存放处与授权写作代价：kyto 不经授权不建远端、标签与 release（`kyto@f447c36:AGENTS.md:105–106`）；GitHub Packages 对公开包免费（`gh-billing-packages:117`），发布容器包是否须授权没有明文，读作同样先问负责人（推理）；Actions 缓存 7 天未访问即删除，不能当长期固定的存放处（`gh-cache:727`；推理）；维护镜像是额外工作 |
| B6 自建 runner | 不允许 | 不允许 | 不允许 | CP-T2（`casxi-build@bb4fb9bb:plans/kyto-0.1.md:46`）；护栏 4 |

## 补充：x86_64 runner 与一次试跑

批 2 的补充（[ADR-0047](../decisions/0047-kyto-design-tool-runners.md) 与随它的 [计划变更记录](../../progress/history/kyto/2026-11-15-m00-t00-runner-plan-change.md)）：设计工具的检查可在托管 `ubuntu-24.04`（x86_64）作业中运行，CP-T2 的到位条件按 `ubuntu-24.04` 判断，`ubuntu-24.04-arm` 一并写出作对照；准许在 kyto 的一个临时分支上试跑一次。本节之外，补充只改写标“补充”的格：一览的 P20 与 x86_64 一行，D1 的 P09 与 D3 的 P20 各加一行，CP-T2 的平台出处、交期、到位条件与做法中依赖 runner 的格，推荐默认的版本固定一条，以及页首基线、写法与性质中为补充所加的说明。D3 的 P20 各表中，“托管 ubuntu-24.04-arm”一行照批 1 保留（其中的“未知”“未试跑”是批 1 的状态），紧接的“试跑”一行回答它。背景一节的 CI 一条、页首“性质”中的 D4 与“没有在托管 runner 上试跑”、“不在本提案中”的读法排除一条都按批 1 写；现行规则见 ADR-0047 决策 1 与 `koine@ddd65546:plans/kyto.md:20`@`a3425ec`，计划变更后 D4 为提案与它的补充各按级 1 审完合入，R15 改读为只做 ADR-0047 决策 3 的一次试跑。由试跑回答的事实写“试跑”，只作比较输入，不是仓库检查（护栏 4），也不是 HIL 收据。负责人 Mac 上仍没有安装任何工具。

### 试跑的做法

- kyto 的临时分支 `trial/cad-tools` 上一个工作流 `cad-tools-trial`，按矩阵在两种 runner 上各跑一个作业；只由推送到该分支触发，作业权限 `contents: read`，不用密钥，动作按完整提交 SHA 固定；不加设计文件，不开 PR，不合入。两次运行后分支已删除，运行记录留在 kyto 的 Actions 历史中（`trial-r1`、`trial-r2`）。
- 第 1 次（run 43763774964，head `9d22a42`）：KiCad 一步跑完，但该步最后的比对返回非零，工作流把它当作步骤失败，跳过了其后三个工具的步骤，是工作流自身的错误。第 2 次（run 43763960450，head `e383532`）只把各步改为总是运行、以 0 结束，内容不变，两种 runner 的作业结论都是 success（各步以 0 结束，各项的退出码记在 `status.tsv`）；两次的 KiCad 各项退出码相同（计算）。下文取第 2 次。
- 镜像：`ubuntu-24.04` 为 ImageVersion 20261111.370.1（与 `gh-x64-image` 一致），`ubuntu-24.04-arm` 为 20261111.182.1（与 `gh-arm-image` 一致）；都是 Ubuntu 24.04.5 LTS，Python 3.12.3。
- 输入：KiCad 用官方仓库 10.0.8 标签下的示例板 `demos/cm5_minima`，目录含工程、8 个原理图、板、本地封装库 `CM5IO.pretty` 与三维模型目录（`kc-demo`，计算）。GitLab 的打包下载对脚本请求返回 403，改从 KiCad 在 GitHub 的源码镜像按提交 `e432beac2668303194ba2040274f9e5efe773fc0` 稀疏检出：镜像的标签 10.0.8 指向同一提交，该目录 19 个顶层条目的 git 对象号与 GitLab 标签树相同（`kc-mirror-tag`、`kc-demo`，计算）。示例板以标签、提交与 `demos/cm5_minima` 的 git 目录树对象号 `eebb446163e39441b7a19b14b0b36d9b95cce498`（SHA-1，与 `kc-demo` 中该目录的对象号相同）标识，检出时 git 按对象号校验内容；没有逐文件记 SHA-256，与 ADR-0047 决策 3“记标签与 SHA-256”的写法不同。三个机械 CAD 各用工作流中写的一个 10 × 20 × 5 mm 方块。
- 版本与摘要的核对：AppImage 下载后按 SHA-256 核对（`sha256sum -c` 都 OK）；KiCad 容器按清单摘要拉取（拉取后的 RepoDigests 为 `05f6ac95…`）；arm 上 KiCad 的 PPA，以及两种 runner 上的 build123d，只按版本安装，没有核对所装文件的摘要；build123d 只固定了 `build123d` 与 `cadquery-ocp-novtk` 两个包，其余依赖由 pip 当日解析，所装版本见制品中的 `build123d-freeze.txt`。这两处与 ADR-0047 决策 3 的“核对版本与摘要”不同。
- 每个工具无界面导出两次（a、b）。比对用会话的只读脚本 `kyto/0.1-m00-t00/tools/trial_compare.py`：先比字节；不同时把 ISO 8601 的日期时间换成同一占位再比（下称规范化），仍不同的给出 difflib 统一差异的增删行数；3MF 按 ZIP 的条目分别比内容与条目时间（计算）。制品与日志在项目组工件目录 `kyto/0.1-m00-t00/trial/`（`trial-cmp`）。

### 试跑结果

| 工具 | 取得途径 | `ubuntu-24.04`（x86_64） | `ubuntu-24.04-arm`（对照） |
| --- | --- | --- | --- |
| KiCad 10.0.8 | x86_64：官方容器的 linux/amd64 清单 `sha256:05f6ac95…`（不是 `-full`）；arm：官方 PPA 的 `kicad=10.0.8~ubuntu24.04.1`（`--no-install-recommends`） | 能：版本 10.0.8；ERC、DRC 加 `--exit-code-violations` 退出 5，ERC 1 项（缺示例板所用的封装库 `Antmicro-footprints`）、DRC 171 项；Gerber、钻孔、BOM、贴片坐标与 STEP 退出 0；导出 STEP 时报 67 个器件的三维模型找不到，退出码仍为 0 | 能，不需虚拟显示：版本 10.0.8；退出码同左；ERC 114 项，其中 110 项缺 `power` 符号库、4 项缺封装库（`Antmicro-footprints`、`Resistor_SMD`、`Button_Switch_SMD`、`TestPoint`），DRC 171 项；STEP 同样缺 67 个三维模型 |
| FreeCAD 1.1.4 | 官方 AppImage（x86_64 `f6dc6ba6…`、aarch64 `675d1a42…`），`--appimage-extract` 后经 AppRun 启动 `freecadcmd` | 能：“FreeCAD 1.1.4 Revision: 20260928 (Git shallow)”；导出 STEP、STL、3MF，退出 0 | 能：同左 |
| OpenSCAD 2021.01 | 官方 AppImage（x86_64 `f758528f…`、aarch64 `518b7e16…`），解开后经 AppRun | 能：“OpenSCAD version 2021.01”；`-o` 导出 STL、3MF，退出 0 | 能：同左 |
| OpenSCAD 2026.11-RC0 | 官方 x86_64 AppImage（`78c2050a…`）；没有 aarch64 构建（P09） | 不加系统包时不能启动：`libEGL.so.1: cannot open shared object file`，退出 127；装系统包后：未知（试跑不装额外的系统包） | 不适用 |
| build123d 0.13.0 | PyPI：`build123d==0.13.0`、`cadquery-ocp-novtk==8.0.1.1.0`，其余由 pip 解析，58 个包；没有按哈希固定 | 能：导出 STEP（`timestamp="2026-01-01T00:00:00"`）、STL、3MF，退出 0；`libGL.so.1`、`libX11.so.6` 都有 | 能：同左 |

### 两次导出与两种 runner 的比对（试跑，计算）

| 工具 | 同一 runner 上的两次导出 | 两种 runner 之间（各取第一次） |
| --- | --- | --- |
| KiCad | BOM 与贴片坐标逐字节相同；Gerber（含作业文件）、钻孔、ERC 与 DRC 报告只差日期时间，规范化后相同；板的 STEP 规范化后仍不同（第 2 次运行：x86_64 有 4,638、arm 有 4,658 个增删行；第 1 次运行为 12 与 2,398，同一 runner 上 STEP 的差异每次运行不同） | BOM 与贴片坐标逐字节相同；Gerber、钻孔与作业文件除日期时间外只差写入的版本串（容器 `10.0.8`、PPA `10.0.8-10.0.8~ubuntu24.04.1`）；ERC 的违例数不同（1 与 114，上表）；DRC 报告两边都写 `10.0.8`，171 项违例相同，排列顺序不同；板的 STEP 头部写 OCCT 7.8（容器）与 7.6（PPA），实体的数值也不同 |
| FreeCAD | STL 逐字节相同；STEP 只差头部时间戳，规范化后相同；3MF 的条目内容相同，ZIP 条目时间是导出时刻（2 秒精度）：x86_64 两次落在同一时间槽而逐字节相同，arm 两次为 21:30:50 与 21:30:52 | STL 相同；STEP 规范化后相同；3MF 相同只因两边的导出落在同一时间槽，不能读作可重现 |
| OpenSCAD 2021.01 | STL 逐字节相同；3MF 的模型文件中各对象与构建项的 UUID 每次不同 | STL 相同；3MF 同左 |
| build123d | STEP 与 STL 逐字节相同；3MF 的模型文件中 UUID 每次不同。工作流没有给 `Mesher.add_shape` 传 `uuid_value`，传了能否相同未经试跑 | STEP 与 STL 逐字节相同；3MF 同左 |

### 对到位条件与推荐默认的意义

- 到位条件（`ubuntu-24.04`）：KiCad 10.0.8、FreeCAD 1.1.4、OpenSCAD 2021.01 与 build123d 0.13.0 的固定版本都能无界面运行（试跑）；OpenSCAD 2026.11-RC0 的 AppImage 按试跑的做法（不装额外系统包）不能启动，装系统包后：未知。负责人 Mac 上能否安装：仍未知（未本机核对）。三个组合在两种 runner 上都能跑，组合 2 只能用 2021.01，其 Mac 版只有 Intel 构建（P09）。
- 导出规则：KiCad 的板 STEP 与 OpenSCAD 2021.01、build123d 的 3MF 在规范化日期时间之后仍不逐字节相同，推荐默认第 3 条“规范化后应逐字节相同”对这几项不成立，ADR 写导出规则时要另行处理；导出规则一条不在补充改写的范围（计划变更“会话推出”第 3 条）。FreeCAD 的 3MF 只差 ZIP 条目时间，属第 3 条已列的字段。build123d 的 STEP 在两次与两种 runner 之间都逐字节相同（试跑）。
- 检查环境：同一版本的 KiCad，ERC 的结果随安装方式与库而变，两种 runner 上导出的 STEP 都缺三维模型而退出 0；要固定的不只是版本，还有符号与封装库、三维模型库与安装途径（推理）。


## 推荐默认

起草建议，供 D5 取舍（CP-W、R16）：按 D5 所列四项各写推荐默认、理由与受影响的判据；只引 D1–D3 已有的事实与 R21 的输入，不另作比较，**不推荐组合**。各项对三个组合都适用，组合之间不同之处在项内分写。

### 版本固定方式

- **推荐**：每个工具固定一个精确版本，在 kyto 中登记它在两处的取得途径与摘要：负责人 Mac 上用开发者的版本化安装包加 SHA-256（KiCad、FreeCAD、OpenSCAD 的 dmg）或软件包索引的版本加文件哈希（build123d）；托管 runner 上（设计工具的检查用 `ubuntu-24.04`，ADR-0047；补充）只用能按摘要或哈希核对、且不随新版发布而删除的途径：KiCad 用官方容器按摘要，FreeCAD 与 OpenSCAD 用发布的 AppImage 加 SHA-256，build123d 用 PyPI 版本加哈希（三类的保留期都未知，P09），不用只保留当前版本的途径（KiCad 的 PPA）与开发快照（OpenSCAD 的 OBS 夜间源等，不属 R03 的版本行）作固定；升级版本作为单独的改动，连同两处的摘要一起提交；发布修订的输出按[大文件规则](#大文件规则)重新生成与存放。
- **理由**：KiCad 的 PPA 在新版发布后约 1–2 天删除旧版，快照约两周（P09）；OBS 夜间源只有最新一版（P09）；dmg、AppImage 与 PyPI 都有可核对的摘要（P09；KiCad dmg 的摘要取自 KiCad 在 GitHub 的源码镜像的发布附件，两项组合属推理，P09），PyPI 文件名不能重用、被 yank 的版本用 `==` 仍可安装（P09）；kyto 的生成文件规则要求用固定版本的工具从已提交的修订生成（`kyto@f447c36:CONTRIBUTING.md:149–153`）。
- **代价**：上列途径的保留期都未知（P09）；ADR 要求长期可重装时，只能走 P25 的 B5（自存，存放处与授权见 B5；推理）。补充之前，KiCad 在 runner 上没有一条既能长期固定、又有出处写明能无界面运行的官方途径；补充的试跑之后，`ubuntu-24.04` 上的官方容器能无界面运行（试跑）。它与负责人 Mac 上的 dmg 是两份构建，dmg 写入的版本串：未知（P19）；两种 runner 上的构建写入 Gerber 与钻孔的版本串不同，板的 STEP 分别由 OCCT 7.8 与 7.6 写出（试跑）。arm 上的试跑以 `--no-install-recommends` 安装 PPA，没有装推荐的 kicad-libraries（试跑，`kicad-install.log`），ERC 比 x86_64 多 113 项，其中 110 项缺 `power` 符号库（试跑）；两种 runner 上导出的板 STEP 都缺 67 个器件的三维模型，退出码仍为 0（试跑）；由此读作检查与导出的结果随安装方式与库而变，要固定的不只是版本（推理）。arm 上 KiCad 仍只有 PPA 与 Flathub（P09、P20；补充）。组合 2 另有：OpenSCAD 没有一个版本在 Mac 与 runner 上都有开发者的原生构建（P09；P24 的“同一固定版本在 Mac 与 runner 上的官方构建”一行）——固定 2021.01 时，Mac 一侧只有 “64 bit Intel” 的 dmg，能否装在 Apple silicon 上：未知；固定 RC0 时，arm runner 上没有开发者的构建（Snap candidate 通道的发布者是否属开发者：未知），x86_64 runner 上的 AppImage 不加系统包时不能启动（试跑），开发者途径除 B2 加装系统包（未知）外只有 B4、B5（补充）。
- **受影响的判据**：D5 的版本固定方式；D6 的 L2–L4（`CONTRIBUTING.md` 的检查一段与 Design files 一节、`AGENTS.md` 最后一条）；P09、P20（试跑）、P23–P25。

### 源文件格式与导出规则

- **推荐**：
  1. 只有工具的原生源文件是设计源，手工编辑只在源文件上（与 `kyto@f447c36:CONTRIBUTING.md:130–161` 相同）。KiCad：`.kicad_sch`、`.kicad_pcb`、`.kicad_sym`、`.kicad_mod`、`.kicad_pro`、`.kicad_dru`，用输出作业时加 `.kicad_jobset`；`.kicad_prl`、`fp-info-cache` 与 `.history` 不作设计源（P04）。手册写使用自定义规则时，`.kicad_dru` 要与 `.kicad_pcb`、`.kicad_pro` 一起保存或提交到版本控制（`kc-pcb:5404–5415`）；由此把 `.kicad_pro` 列为设计源（推理），不依赖其中各项设置存放位置的源码结论（P04）。机械 CAD：FreeCAD 的 `.FCStd`（zip，不是文本）、OpenSCAD 的 `.scad` 与参数集 `.json`、build123d 的 `.py`（P04）。哪些文件不入库的 `.gitignore` 规则与 FCStd 的 textconv 属 `.gitattributes`，不在本任务。
  2. 制造输出、STEP 与打印模型用固定版本的工具从已提交的修订生成，不手改（`kyto@f447c36:CONTRIBUTING.md:149–153`）。生成入口是本提案的建议，不是 kyto 现有规则：由 ADR 定一个入口（例如 xtask 的子命令），本机与托管 CI 用同一入口；工具不能在托管 runner 上运行时按 P25 的 A，生成只在本机，不进 required 检查（护栏 4）；入口的实施属首个设计文件，不在本任务。KiCad 用命令行导出：Gerber（`pcb export gerbers`）、Excellon 钻孔（`pcb export drill --excellon-min-header`）、BOM（`sch export bom`，CSV）、贴片坐标（`pcb export pos --format csv`）、fab 层 PDF 与板的 STEP（P05–P07）；能用选项去掉的时间与版本字段都去掉（Excellon 头、ascii 坐标头，P19）。机械 CAD 的 STEP：build123d 用 `timestamp=` 给定固定值（P19）；KiCad 的 STEP 时间戳由 OCCT 写入，没有关闭的选项；FreeCAD 的也由 OCCT 写入，没有见到固定或关闭的选项（P19）。3MF：`-O export-3mf/add-meta-data=false` 只在 OpenSCAD RC0 有，固定 RC0 时用它；2021.01 没有 `-O`，它的 `export_3mf.cc` 中没有元数据或时间的调用（P19），ZIP 条目时间两个版本都未知；FreeCAD 的 3MF zip 条目时间：没有见到关闭的选项（P19）。
  3. 导出规则：同一提交的两次导出，在 ADR 所列的已知时间与版本字段规范化后应逐字节相同；字段清单随所选组合写进 ADR（KiCad：Gerber 的 `G04 … date` 与 `TF.CreationDate`、作业文件、IPC-2581 与 ODB++ 的日期、PDF 的 `/CreationDate`、STEP 头部的时间戳；机械 CAD：STEP 头部的时间戳、FreeCAD 3MF 的 zip 条目时间）。检查的判定方式随首个设计文件的工具检查定，不在本任务；规范化后能否逐字节相同：未知，首个设计文件随附检查时才知道。
- **理由**：KiCad 的源文件都是文本，可按版本差分（P04）；FCStd 每次保存字节都不同（P04）；P19 列出的时间戳与版本串都来自源码，同一提交逐字节是否相同没有出处（P19）；R12 要求写出可重现检查达不到时的代价。
- **受影响的判据**：D5 的源文件格式与导出规则；D6 的 L3、L5（README 中原生格式与生成文件两项）；R12 所说的结构模型 PR 的 CI 可重现检查；P04、P05–P08、P19。

### 脚本与工具的语言（HIL 软件除外）

- **推荐**：`cargo xtask check` 中设计工具的步骤用 Rust 写在 `xtask/`，以子进程调用工具的命令行，按退出码与 JSON 报告判定（KiCad 的 ERC、DRC 加 `--exit-code-violations`，P18）；KiCad 与 OpenSCAD 不加第二种语言。模型语言由所选机械 CAD 定：选 FreeCAD 时，导出脚本用 FreeCAD 随附的 Python 3.11，由 `freecadcmd` 执行，不依赖 runner 的系统 Python，脚本中用 `sys.exit(n)` 给出结果（P17）；选 build123d 时，模型与导出都是 Python 程序，固定一个 Python 小版本（`>=3.11,<3.15` 之内），依赖树全部按版本加哈希固定（`--require-hashes`，`pip-secure:87–100`），模型 `.py` 放在设计文件的路径（CERN-OHL-P-2.0），供 xtask 调用的辅助脚本放在 `xtask/` 或 `tools/`（MIT）。不用 KiCad 的 SWIG 与 IPC API（SWIG 在 KiCad 11 移除，IPC API 须运行中的 KiCad，P17）；检查不调用 build123d 的 `export_to_pcbway`（它连接制造商的服务，P17；`koine@ddd65546:plans/kyto.md:143`（采购与外部联系）；`kyto@f447c36:AGENTS.md:105–106`）。
- **理由**：KiCad 与 OpenSCAD 的检查只需命令行（P21）；FreeCAD 与 build123d 离不开 Python（P21）；`koine@ddd65546:plans/kyto.md:147` 写 CAD 脚本的语言随本任务的 ADR 定，ADR 之前 `tools/` 不加 CAD 脚本。
- **受影响的判据**：D5 的脚本与工具的语言；D6 的 L2、L4；`koine@ddd65546:docs/decisions/0031-kyma-kyto-hardware-line.md:193` 的复核条件（CAD 工具 ADR 合入时复核检查入口与许可划分；选 FreeCAD 或 build123d 时检查入口多一个 Python 环境，推理）。

### 大文件规则

- **推荐**：与 ADR-0041 决策 43 表 DB46 的推荐默认相同（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:291`）：发布修订的文本类制造输出（Gerber、钻孔、BOM、贴片坐标，KiCad 的这些输出都是文本，P05、P06）入库；大的二进制与网格导出（STEP、打印模型、照片）作 release asset，仓库只留清单（文件名、大小、SHA-256、生成所用的提交与工具版本），建 release 须负责人授权（`kyto@f447c36:AGENTS.md:105–106`）；不用大文件扩展（因此不须按 GitHub 的文档写其存储与流量额度及费用，R21）。另：手工测量的原始文件仍放项目组工件目录（ADR-0041 决策 37，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:212`，不重开）；第三方参照模型（CM5、CM5 Lite 的 STEP，CM5IO 包中的器件模型）在许可核对之前不入库，只记下载地址与 SHA-256（`casxi-build@bb4fb9bb:docs/research/kyto-target/n-enclosure-assembly.md:211`、`:261`，研究的推荐；许可属 C11、N02）。
- **与 DB46 不同之处**：DB46 只写制造输出；本推荐另写一句：原生设计源无论是否文本都入库（只有 FreeCAD 的 `.FCStd` 不是文本，P04），它们不作 release asset。这是补充，不改 DB46 的内容。
- **理由**：kyto 的开放问题写明大导出与打印模型是否直接入库或用大文件扩展随设计工具定（`kyto@f447c36:docs/scope.md:185–189`）；CM5 的 STEP 为 14,332,693 字节、CM5 Lite 的为 102,332,283 字节（P16，计算）；release 与远端须授权（同上）。
- **受影响的判据**：D5 的大文件规则；D6 的 L7（`docs/scope.md` 的 Measurement data and binary files 一条中大文件的一句）、L5 中生成文件一项（`kyto@f447c36:README.md:159–160`）与 L3 的 Generated files 一条（`kyto@f447c36:CONTRIBUTING.md:149–153`）的存放说法；`.gitattributes` 不在本任务。

## 不在本提案中

- 任务行的“不含”：首个设计文件、工具检查、`.gitattributes` 与工具的 `.gitignore` 规则（kyto 目标全集「屏幕与键盘模块原型」「外壳首版」）。本提案不画封装，不定堆高与引脚，不设计叠层，不算阻抗，不选板厂。
- 开工记录的“不含”：kyto 目标全集 0.2 的 C01、C10（层数、叠层与规则文档）、C11、Z02、C34（工具检查、封装与三维模型的制作、修订号）、C13（外协与选板厂，按 TS-11）、C12（BOM 规则）、C18（CM5 连接器、堆高与固定）、C04（其他连接器）、N02、N20（参数表与 CAD 库）；CM5IO 设计文件（C11）与 CM5、Cooler 官方 CAD（N02）的许可；嵌入式固件（ADR-0039 决策 7）；HIL 软件（ADR-0036 决策 10）；形态布局图与叠层预算（`kyto/0.1/M00/T01`、`T02`，N14）。
- 读法排除的内容：本机核对与托管 runner 上的试跑（R15，第 28 批）；板厂专用的列名、格式与插件（R07）；打开 CM5IO 工程与以其为参照（R10）；层数门槛（R06）。
- 判据 D4–D6：级 1 的审查报告放项目组工件目录 `kyto/0.1-m00-t00/reviews/`（R17）；负责人 ADR 与随它改的 `casxi-build@bb4fb9bb:docs/architecture/interfaces.md:72`（R20）；kyto 文档的改写（R22）。
- 工作底稿：项目组工件目录 `kyto/0.1-m00-t00/` 中的范围分析、工具初筛与研究底稿本提案不引用（R02）。

## 出处

本地副本都在项目组工件目录 `kyto/0.1-m00-t00/sources/` 下，按下载批次各放一个目录（各有 `access.txt` 记 UTC 时间、URL 与 HTTP 状态，`SHA256SUMS` 记哈希），只作数据，没有执行。请求都用 curl、通用 User-Agent、不带 cookie、不登录。HTML 页的行号按 `kyto/0.1-m00-t00/renderings/` 中同名的渲染文本计，渲染文本的 SHA-256 列在 `kyto/0.1-m00-t00/renderings-SHA256SUMS`（该清单本身 2026-11-15 的 SHA-256 为 `33f6eeac894e6e51349d64f5a1d5d825402525f4866eeff9892289182e515d29`）。源码包只解到 `kyto/0.1-m00-t00/work/` 与 `extract/` 下的新目录，用 grep 与行号阅读，没有构建。查询日期都是 2026-11-15（America/Los_Angeles）。

### KiCad

| id | 类别 | 资料 | 版本或日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `kc-rel` | 官方（发布说明） | KiCad 10.0.8 Release；渲染 `kicad-blog-10.0.8.txt` | Published 2026-10-30；取页 09:42:49Z | https://www.kicad.org/blog/2026/10/KiCad-10.0.8-Release/ | `kicad-site/blog-10.0.8.html` | `fd68462db917f97f38f87c03c9844319c564321e6b3085cbb1fab079d0b82f8c` |
| `kc-rel10` | 官方（发布说明） | Version 10.0.0 Released；渲染 `kicad-blog-10.0.0.txt` | Published 2026-03-20 | https://www.kicad.org/blog/2026/03/Version-10.0.0-Released/ | `kicad-site/blog-10.0.0.html` | `88eb3cf902b636306ed1bfff05316353ec1bc54695863f87670ea08f3f2e73e4` |
| `kc-rel909` | 官方（发布说明） | KiCad 9.0.9 Release；渲染 `kicad-blog-9.0.9.txt` | Published 2026-04-28 | https://www.kicad.org/blog/2026/04/KiCad-9.0.9-Release/ | `kicad-site/blog-9.0.9.html` | `272f626a2318b4ac83d3bad4cdc1c4c0b6a886c9c7b1b898626ebfd9f8facbfa` |
| `kc-rc909` | 官方（发布说明） | KiCad Version 9.0.9 Release Candidate 1 Available；渲染 `kicad-blog-9.0.9-rc1.txt` | Published 2026-04-16（`kc-rc909:24`） | https://www.kicad.org/blog/2026/04/KiCad-Version-9.0.9-Release-Candidate-1-Available/ | `kicad-site/blog-9.0.9-rc1.html` | `8d81768afce9bb60b043638ad4b1b77bc5670310da92073fb072805697274f9a` |
| `kc-tags` | 官方（官方仓库，GitLab API） | kicad/code/kicad 的标签列表与复查 | 最新 10.0.8；取页 09:41:59Z、10:52:42Z | https://gitlab.com/api/v4/projects/kicad%2Fcode%2Fkicad/repository/tags | `gitlab-kicad-releases/tags.json`；`tags-recheck.json` | `160ceaa03aa75b876edff887a732431b8f0b523caffc9294e35705a674f7adc8`；`ab4cf2faf84f94417c2bac9248877a294c51f7957eaecde29580bcdbf52f13b4` |
| `kc-tag` | 官方（官方仓库，GitLab API） | 标签 10.0.8 | 提交 `e432beac2668303194ba2040274f9e5efe773fc0` | https://gitlab.com/api/v4/projects/kicad%2Fcode%2Fkicad/repository/tags/10.0.8 | `gitlab-kicad-releases/tag-10.0.8.json` | `5e6d64c44412110672c25deb178a96daba4ad3048960c176a18b5981306eea4d` |
| `kc-src` | 官方（官方仓库源码包） | `kicad@10.0.8` 即 GitLab kicad/code/kicad 标签 10.0.8 的源码包，解到 `work/kicad-src-10.0.8/` | 标签 10.0.8 | https://gitlab.com/kicad/code/kicad/-/archive/10.0.8/kicad-10.0.8.tar.gz | `kicad-src-10.0.8/kicad-10.0.8.tar.gz` | `0723fedd82522fcd33cb9d8ad53979a35f6e4d3ec627c4e2e2708dfcba360574` |
| `kc-lic` | 官方 | KiCad Licenses；渲染 `kicad-about-licenses.txt` | 无版本字段 | https://www.kicad.org/about/licenses/ | `kicad-site/about-licenses.html` | `ae00cdcf6031e32d3079ec64e98f4f4b4a9b06112e338a2ff4cadf48ae37c814` |
| `kc-liblic` | 官方 | Libraries License；渲染 `kicad-libraries-license.txt` | 无版本字段 | https://www.kicad.org/libraries/license/ | `kicad-site/libraries-license.html` | `922d8fb2beed3baae8132fa515d1469d33d816a46dbb6a0cdad8c552693276c2` |
| `kc-cli` | 官方（手册） | Command-Line Interface 10.0（“based on KiCad 10.0.8”，文档修订 8acc7624）；渲染 `kicad-10.0-cli.txt` | 10.0.8 | https://docs.kicad.org/10.0/en/cli/cli.html | `kicad-docs-10.0/cli.html` | `761f76c246bbc202eee6cded9a6e91bc2d68297d5fdaf5b6bd5f9e536b14ebdf` |
| `kc-pcb` | 官方（手册） | PCB Editor 10.0（文档修订 8acc7624）；渲染 `kicad-10.0-pcbnew.txt` | 10.0.8 | https://docs.kicad.org/10.0/en/pcbnew/pcbnew.html | `kicad-docs-10.0/pcbnew.html` | `daaf0cfc7d61af997078462b4852415bd577e624b6db9146850eca49d0d8e25f` |
| `kc-man` | 官方（手册） | KiCad（项目管理器）10.0；渲染 `kicad-10.0-kicad.txt` | 10.0.8 | https://docs.kicad.org/10.0/en/kicad/kicad.html | `kicad-docs-10.0/kicad.html` | `43a905b8bdd6897d9a71adf8acab1c9e3cc49c8b5b1a2a300b352dfc0067200f` |
| `kc-sexpr` | 官方（开发者文档） | S-Expression Format；渲染 `kicad-dev-docs-sexpr-intro.txt` | 无版本字段 | https://dev-docs.kicad.org/en/file-formats/sexpr-intro/ | `kicad-dev-docs/sexpr-intro.html` | `2980d31dd8751a500f8209d7eeac95612d004d0c1bff466068164c4fcd34d47b` |
| `kc-pcbfmt` | 官方（开发者文档） | Board File Format；渲染 `kicad-dev-docs-sexpr-pcb.txt` | 无版本字段 | https://dev-docs.kicad.org/en/file-formats/sexpr-pcb/ | `kicad-dev-docs/sexpr-pcb.html` | `89c91b80306b3a673e3f21cb24682b9b7da2e4c0a80459aec4ae41ed26b2eb1a` |
| `kc-settings` | 官方（开发者文档） | Settings Framework；渲染 `kicad-dev-docs-settings.txt` | 无版本字段 | https://dev-docs.kicad.org/en/components/settings/ | `kicad-dev-docs/settings.html` | `7fa88d58eac1e75fc260865532beeab012ca5f82eb0f533fa440da1997280d58` |
| `kc-dl-mac` | 官方（下载页） | macOS Downloads；渲染 `kicad-download-macos.txt`；下载链接按 HTML 读（计算） | 10.0.8 | https://www.kicad.org/download/macos/ | `kicad-site/download-macos.html` | `9ff16cfcc14f8b377023e4d32040ac54dddfa84ac9813c98e9f3e7a5894d41ba` |
| `kc-dl-macold` | 官方（下载目录） | macOS All Stable Releases；渲染 `kicad-downloads-macos-explore-stable.txt` | 列 10.0.8 至 4.0.0 | https://downloads.kicad.org/kicad/macos/explore/stable | `kicad-downloads/macos-explore-stable.html` | `fc7d942bdf3f69840ea91c37de4b4936c9cc1ee770a31dba038003ef1283b876` |
| `kc-dl-linux` | 官方（下载页） | Linux Downloads（AppImage）；渲染 `kicad-download-linux.txt` | 10.0.8 | https://www.kicad.org/download/linux/ | `kicad-site/download-linux.html` | `11d0191467aa5c0ecebcbf5e8c77106b1defddc229d6d2e22bf003896a4ff319` |
| `kc-dl-distros` | 官方（下载页） | Linux Distribution Packages；渲染 `kicad-download-linux-distros.txt` | 10.0.8 | https://www.kicad.org/download/linux-distros/ | `kicad-site/download-linux-distros.html` | `af68855b63e481d92c00a307209ae44a0b6e088bb8bc12c32fed589e201bb988` |
| `kc-dl-docker` | 官方（下载页） | Container / Docker Images；渲染 `kicad-download-docker.txt` | 无版本字段 | https://www.kicad.org/download/docker/ | `kicad-site/download-docker.html` | `2af661a6672348d5d2d77da9810bc28fc93fbac189b6c474ae582ad3a3d513ba` |
| `kc-sysreq` | 官方 | System Requirements；渲染 `kicad-system-requirements.txt` | 无版本字段 | https://www.kicad.org/help/system-requirements/ | `kicad-site/system-requirements.html` | `ea268187ad799535a22e7ea347f86e6387fe1ca797200fdd9d3fa51452b7bdcb` |
| `kc-mirror` | 官方（KiCad 的 GitHub 源码镜像，发布 API） | 10.0.8 发布与附件（名称、大小、digest） | published_at 2026-11-06T06:10:48Z | https://api.github.com/repos/KiCad/kicad-source-mirror/releases/tags/10.0.8 | `github-kicad-mirror/release-10.0.8.json` | `5a90ed7f07b09c1cac5540231ddb4dadea4062c250f210b577b412bdbe1f59a7` |
| `kc-mirror-tag` | 官方（KiCad 的 GitHub 源码镜像，补充） | 标签 10.0.8 的引用与标签对象（指向提交 `e432beac2668303194ba2040274f9e5efe773fc0`），`demos/cm5_minima` 在该提交的目录清单 | 取页 21:23:42Z–21:23:54Z | https://api.github.com/repos/KiCad/kicad-source-mirror/git/ref/tags/10.0.8 | `b2-x86-trial-prep/mirror-tag-10.0.8.json`、`mirror-tag-object-10.0.8.json`、`mirror-cm5_minima-contents.json` | 见该目录 `SHA256SUMS` |
| `kc-demo` | 官方（官方仓库，GitLab API，补充） | 标签 10.0.8 的 `demos` 目录清单与 `demos/cm5_minima` 的递归树（两页，113 项） | 标签 10.0.8；取页 21:22:49Z–21:23:16Z | https://gitlab.com/api/v4/projects/kicad%2Fcode%2Fkicad/repository/tree?ref=10.0.8&path=demos/cm5_minima&recursive=true&per_page=100 | `b2-x86-trial-prep/kicad-10.0.8-demos-tree.json`、`kicad-10.0.8-cm5_minima-tree.json`、`kicad-10.0.8-cm5_minima-tree-p2.json` | 见该目录 `SHA256SUMS` |
| `kc-ppa` | 官方（KiCad 的 PPA，Launchpad API） | `~kicad/ubuntu/kicad-10.0-releases` 的二进制发布记录与 PPA 信息 | 10.0.8~ubuntu24.04.1 | https://api.launchpad.net/1.0/~kicad/+archive/ubuntu/kicad-10.0-releases?ws.op=getPublishedBinaries&binary_name=kicad&exact_match=true&ws.size=300 （binaries-all；其余 3 个文件的地址见该目录 `access.txt`） | `launchpad-kicad-ppa/kicad-10.0-releases-binaries-all.json` 等 4 个文件 | `6c82d032ea1b6bbb37e4b272201f49eb5eb9cf2f001ee82badb1b4b6fb4ffee0`（binaries-all；其余见该目录 `SHA256SUMS`） |
| `lp-snap` | 官方（PPA 托管方 Launchpad 的手册） | Use the PPA snapshot service；渲染 `launchpad-use-ppa-snapshot-service.txt` | Last updated Feb 27, 2026 | https://documentation.ubuntu.com/launchpad/user/how-to/packaging/use-ppa-snapshot-service/ | `launchpad-docs/use-ppa-snapshot-service.html` | `959ccd0b94e65d3213fdbe49fb9f93a4ab29eb67211bbba0fec867278cc83d92` |
| `ub-noble` | 非官方（发行版，Launchpad API） | Ubuntu primary 中 noble 的 kicad 源码包 | 7.0.11+dfsg-1build4（universe） | https://api.launchpad.net/1.0/ubuntu/+archive/primary?ws.op=getPublishedSources&source_name=kicad&exact_match=true&distro_series=https://api.launchpad.net/1.0/ubuntu/noble | `launchpad-ubuntu-archive/kicad-noble.json` | `1a157e561635ad373072ff41fc651cc0899fd3544f2df4d283e530489c2af47b` |
| `deb-madison` | 非官方（Debian 的软件包查询） | kicad 在各 Debian 套件中的 arm64 版本 | 查询日 | https://qa.debian.org/madison.php?package=kicad&text=on&a=arm64 | `debian-madison/kicad-madison.txt` | `d323b41576c5ec23177d2c294fbb7aa16d2b32ad5c8c51e986ef62d99dcfe8c9` |
| `fh-kicad` | 官方（Flathub，开发者核验） | `org.kicad.KiCad` 的 summary 与 appstream | 10.0.8 | https://flathub.org/api/v2/summary/org.kicad.KiCad ；https://flathub.org/api/v2/appstream/org.kicad.KiCad | `flathub/summary-org.kicad.KiCad.json`；`flathub/appstream-org.kicad.KiCad.json` | `efbe1077368636c26fcb12a83192fbc8e1f5b1bcad42d9eef3b3861e30958c86`；`07e68e06956571f4bbfb2d1b3ea2fc8f5f1ecc4d8dfc265b7198f5e411fbb45d` |
| `dh-kicad` | 官方（开发者在 Docker Hub 的仓库） | `kicad/kicad` 的标签（两页），含各标签的架构 | 10.0.8 等 | https://hub.docker.com/v2/repositories/kicad/kicad/tags | `dockerhub-kicad/tags-page1.json`、`tags-page2.json` | `71cbdc7fbcb0db4ebb85bd86453213959a129a9b12bce5216c42c965a8ec9085`；`fba2156d330e78eeb696076f8996d2b27ca879b069cad6b94023e814bf10384d` |
| `ghcr-kicad` | 官方（GHCR 镜像） | `ghcr.io/kicad/kicad` 的 10.0.8 与 10.0.8-full 清单列表 | 10.0.8 | https://ghcr.io/v2/kicad/kicad/manifests/10.0.8 （以匿名拉取令牌请求，该目录 `access.txt`） | `ghcr-kicad/manifest-10.0.8.json`；`manifest-10.0.8-full.json` | `3f4a01786dfbe803a65f345c3342b765db9add913f5e9448f8356793714ddc34`；`4ae56a2c3202334383ab70ad698c649d7a9e2b7ba207088b2a38eca40a2b4e84` |
| `kicad-docker` | 官方（开发者的容器仓库） | GitLab `kicad/packaging/kicad-docker` 分支 main 的 `Dockerfile.10.0-stable`、`README.md`、`.gitlab-ci.yml`；写作 `kicad-docker@131ab51:路径:行` | main 头 `131ab51f246671f73ce4be97d13a71fcb54d6795` | https://gitlab.com/kicad/packaging/kicad-docker | `gitlab-kicad-cli-docker/` | `951871c53466877b8df4363dee3a0d5acbd3b9ba5ffbb3a369160af861face13`（Dockerfile）；`323ec100078edd6694f242bff8f3b3a3edf51bc2a9d77dc865d1287a9af654d6`（README）；`a98b121da828cab79853a90702778349eecc19041bcabb575ec3b448394ba6ce`（CI） |
| `brew-kicad` | 非官方（Homebrew cask） | cask `kicad` 的 JSON | 10.0.8 | https://formulae.brew.sh/api/cask/kicad.json | `homebrew-casks/kicad.json` | `a730d198ba338c540b49b1a75c773eb7d7b86feabee1cc7ef9ea941a66aaa90a` |
| `kc-fp` | 官方（官方库源码包） | kicad-footprints 标签 10.0.8，写作 `kicad-footprints@10.0.8:路径:行`；解到 `work/kicad-footprints-10.0.8/` 检索 | 提交 `a337146e090931ad1176e20ed0b7100990fac5fa` | https://gitlab.com/kicad/libraries/kicad-footprints/-/archive/10.0.8/kicad-footprints-10.0.8.tar.gz | `gitlab-kicad-footprints-10.0.8/kicad-footprints-10.0.8.tar.gz` | `94d712756d3129df9886fd005a69669973a31865827eadf762722eeefcdb1763` |
| `kc-3d` | 官方（官方库，GitLab API 与原文件） | kicad-packages3D：标签 10.0.8 的根目录树（115 项）、`Connector_Amphenol.3dshapes`（404）、`Connector_Hirose_DF40.3dshapes`（404）、`Connector_Samtec.3dshapes`（1 项）、`LICENSE.md`@10.0.8、`README.md` | 提交 `8975715167d1a76f9b44be155ac02326f704cdbb` | https://gitlab.com/kicad/libraries/kicad-packages3D | `gitlab-kicad-packages3d/` | 各文件见该目录 `SHA256SUMS`（清单本身 `8c7ca94d6aaa67e7ed4b4f2191203682a5f17ea1eada1aadf501e22face6778e`） |
| `kc-3d-tree` | 官方（官方库，GitLab API） | kicad-packages3D 标签 10.0.8 的全库递归树，75 页共 7,427 项；检索：各项 `path` 中含 “10164227” 的计数为 0（计算） | 标签 10.0.8；取页 12:09:28Z–12:10:21Z | https://gitlab.com/api/v4/projects/21604637/repository/tree?ref=10.0.8&recursive=true&per_page=100&pagination=keyset&order_by=path&sort=asc （后续页按响应头 `link` 的 next） | `gitlab-kicad-packages3d-tree-10.0.8/`（`tree-p0001.json` 至 `tree-p0075.json` 与各页响应头） | 各文件见该目录 `SHA256SUMS`（清单本身 `95be1ade175df60bcdd08ac1b9ced9fc18f3fbae0316a3574fe0c707c8c40da6`） |
| `kc-py` | 官方（PyPI，作者 The KiCad Development Team） | kicad-python 的项目 JSON；行号按 description 字段的行 | 0.8.0（上传 2026-08-30） | https://pypi.org/pypi/kicad-python/json | `pypi-cad/kicad-python.json` | `2bbc366227519a24fd80a54cd85584c6cae842a01aab4de3e99a00f8eb0ecc6b` |
| `amph` | 制造商（未取得） | Amphenol 产品页的 Cloudflare 质询页（HTTP 403），只作未取得的记录 | — | https://www.amphenol-cs.com/product/101642271001a1rlf.html | `amphenol-10164227/product-101642271001a1rlf.html` | `e08f32360938d1e1ae4f99073a802ed049a1a40ab169fad4b358461224ddcd8f` |

### FreeCAD 与 KiCad StepUp

| id | 类别 | 资料 | 版本或日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `fc-rel` | 官方（发布页 API） | FreeCAD 1.1.4 发布：正文、资产名、大小与 digest | published_at 2026-09-28T13:58:35Z；取页 09:42:18Z | https://github.com/FreeCAD/FreeCAD/releases/tag/1.1.4 | `github-freecad-releases/latest.json` | `e029e10ed2f1d350cb7f2ee70cf38ba5de75b1f123e84066037baa08f9b6d313` |
| `fc-rels` | 官方（发布页 API） | 最近 100 条发布（含预发布） | 取页 11:02:28Z | https://api.github.com/repos/FreeCAD/FreeCAD/releases?per_page=100 | `github-freecad-releases/releases-per100.json` | `5a573b77f7b8985dbd413e9b8ecd5070b3404723064485a042acd764a00c806f` |
| `fc-rc` | 官方（发布页 API） | 26.3rc2 发布 | 2026-10-18T06:44:39Z，prerelease | https://github.com/FreeCAD/FreeCAD/releases/tag/26.3rc2 | `github-freecad-releases/tag-26.3rc2.json` | `d601cbd6dcfb8769403971d960c1e0c1eca2e274c711704002744b0253bbb6bd` |
| `fc-sha` | 官方（发布资产） | dmg 与 AppImage 的 `-SHA256.txt` | 1.1.4 | https://github.com/FreeCAD/FreeCAD/releases/download/1.1.4/FreeCAD_1.1.4-macOS-arm64-py311.dmg-SHA256.txt ；…/FreeCAD_1.1.4-Linux-aarch64-py311.AppImage-SHA256.txt | `github-freecad-release-1.1.4-sha256/` | `7c1c58e21470ac681a2613d76317a4fecb4d6214d909bbbf4257d1501162b684`（dmg）；`ade4b62166a4ac932ee031ec597c7d8ad4399201c4a1b0ecaac19b6c42eaca65`（AppImage） |
| `fc-tar` | 官方（发布资产） | 源码包 `freecad_source_1.1.4.tar.gz`，解到 `work/freecad-1.1.4-src-extract/`，只作检索 | 1.1.4 | https://github.com/FreeCAD/FreeCAD/releases/download/1.1.4/freecad_source_1.1.4.tar.gz | `github-freecad-release-1.1.4-source/` | `674f2c42dc060b71c8b052c70b04a9a995dde6cb868fe568615d3ff3f2717748` |
| `fc-src` | 官方（官方仓库） | `FreeCAD@1.1.4` 即 FreeCAD/FreeCAD 标签 1.1.4（提交 `4fd3bf320d9566a27e60069fc8387448aaa3a094`）中所引的 34 个文件，与 `fc-tar` 中同名文件逐字节相同（计算）；本文写 `FreeCAD@1.1.4:路径:行`，同格中后续路径省去前缀 | 1.1.4 | https://raw.githubusercontent.com/FreeCAD/FreeCAD/1.1.4/<路径> | `github-freecad-src-1.1.4/`（路径中的 `/` 换成 `__`；`.github/workflows/` 下两个文件存为 `dot.github__workflows__*.yml`） | 各文件见该目录 `SHA256SUMS`（清单本身 `82c11d2b88ec7304976ba67a5c19ebf01b75e0520229136c1934bbb4597a07c9`） |
| `fc-fcinfo` | 官方（官方仓库） | `src/Tools/fcinfo` | 1.1.4 | https://raw.githubusercontent.com/FreeCAD/FreeCAD/1.1.4/src/Tools/fcinfo | `github-freecad-src/fcinfo` | `295f3a0a2c2ff3ec1a32a6fd427627f5b3a99ea2b5cdb0aced9dbe8311b29a33` |
| `fc-dl` | 官方（下载页） | Download 页，“Current stable version: 1.1.4”；渲染 `freecad-site-downloads.txt`；“HTML:行”指原始 HTML 的行 | 取页 10:58:25Z | https://www.freecad.org/downloads.php | `freecad-site/downloads.php` | `6fa7c6cc3706df5218b5531886a65201ac4cdd2162155fa4268851625d4faca6` |
| `fc-doc` | 官方（FreeCAD 组织的文档仓库，1.0 时期） | FreeCAD-documentation 的 wiki 页，写 `fc-doc:页.md:行` | 提交 `0499378a238ce4c77c643b9cc4a03d0947381e45`（2025-01-15，查询时 main 的最新提交） | https://raw.githubusercontent.com/FreeCAD/FreeCAD-documentation/0499378a238ce4c77c643b9cc4a03d0947381e45/wiki/<页>.md | `freecad-documentation-repo-0499378/`、`freecad-documentation-repo/`、`freecad-documentation-repo-d2/` | 例：`Import_Export.md` `0c14063c0c8c43d930e99dac7550307c857372e1b7b686f5cdc5665003f2ee7e`；`Start_up_and_Configuration.md` `b1ff8cde72e48887a530b2d9315eba30a66f77839134357f3cd0649af7a859cd`；`File_Format_FCStd.md` `36b54794556b2bab20ad70baac86cedb394a8233bbc986214ccaa52632478082`；`AppImage.md` `fa6bc73c743c0858653847c4d46adf4e41e5151a8885b3ae6049e4cfacc71b47`；其余见各目录 `SHA256SUMS`（`freecad-documentation-repo-0499378/SHA256SUMS` 本身 `cdd3d014794b2c8c00a8cfb92363c5df556c4c74fc9fd8a9212046571bce7fdd`） |
| `fc-ci` | 官方（GitHub Actions API） | 标签 ref；提交 4fd3bf3 上的工作流运行；run 36432494038（Build Release）与 36431033844（FreeCAD master CI）的作业 | 取页 10:59:12Z–11:02:15Z | https://api.github.com/repos/FreeCAD/FreeCAD/actions/runs?head_sha=4fd3bf320d9566a27e60069fc8387448aaa3a094 | `github-freecad-ci/` | runs `413d9e57397f3986ed44b9f35bae5ca3acb011511cddcdd0bb4c369e52300e76`；jobs-36432494038 `bc14be9dc2ee51bec07f65ed8f1f10424210c361fdefd928a627fd2f1f451be3`；jobs-36431033844 `4aea0d071f16fe488c397841260abed7bf952aebd947449e823d106364fa42c1` |
| `fc-ghsa` | 官方（仓库安全公告） | 已发布的 9 条公告 | 取页 10:58:08Z | https://api.github.com/repos/FreeCAD/FreeCAD/security-advisories?per_page=100 | `github-freecad-security/repo-security-advisories.json` | `28e6fb41a6946835a12f6fda9100a00cf517d8118f868b76f051227207f942ec` |
| `fc-meta` | 官方（GitHub API） | 仓库信息 | 取页 09:48:01Z | https://api.github.com/repos/FreeCAD/FreeCAD | `github-repo-meta/FreeCAD-FreeCAD.json` | `f7381b02d7bc714a02034d009a6a4a6f1004e0eb0f0dd85c9a3465aecafd071b` |
| `occt781` | 官方（依赖的开发者仓库） | Open-Cascade-SAS/OCCT@V7_8_1 的 5 个文件，写 `occt781:路径:行` | 标签 V7_8_1 | https://raw.githubusercontent.com/Open-Cascade-SAS/OCCT/V7_8_1/src/<路径> | `github-occt-src-V7_8_1/` | `APIHeaderSection_MakeHeader.cxx` `2c90fafb407c0d4e9e53322f85260f7d89ed869c5e321b3ac0a21342f7a91ea3`；`Interface_MSG.cxx` `7357f8cf59bb28257714bc34d18872b66e54430bc619515035bd493b0bf146a5`；`STEPEdit.cxx` `7e704b9b537266908857a62bb4fe2e0f94b449649a2e6095af464a40c48d754d` |
| `fc-flathub` | 官方（Flathub，条目经网站 freecad.org 核验；文档镜像把 Flatpak 列为带引号的 “Official”，`fc-doc:Installing_on_Linux.md:6`；下载页的稳定版 Linux 只列 AppImage，`fc-dl:56–57`） | `org.freecad.FreeCAD` 的 summary 与 appstream | 1.1.4 | https://flathub.org/api/v2/summary/org.freecad.FreeCAD ；…/appstream/org.freecad.FreeCAD | `flathub/` | summary `3a3d6524f5d28f087176a76dc8d38245117e89aea199ee127c91761d7f95102e`；appstream `ab7e1cc87e0fc03336ec585e5c99bf4fb42e27923a5160e78719ada95990d50f` |
| `fc-snap` | 官方（Snap Store，发布者 freecad-project-association，verified；文档镜像把 Snap 列为带引号的 “Official”，`fc-doc:Installing_on_Linux.md:6`；下载页的稳定版 Linux 只列 AppImage，`fc-dl:56–57`） | `freecad` 的 snap 信息 | latest/stable arm64 修订 2903 | https://api.snapcraft.io/v2/snaps/info/freecad （带请求头 `Snap-Device-Series: 16` 请求，该目录 `access.txt`） | `snapcraft/info-freecad.json` | `33bb31ef43411167de820643ab9aea9b2b8dd2f04dac97ad7247933d4c30eecf` |
| `fc-conda` | 非官方（conda-forge） | conda-forge 的 `freecad` 包 | 1.1.x 最新 1.1.3；latest_version 2026.09.16 | https://api.anaconda.org/package/conda-forge/freecad | `anaconda-conda-forge/freecad.json` | `c3da652cddb50d2434f3ee8fd3acd2f8b6a97d7c39110e4ca78d5c58afba477f` |
| `fc-brew` | 非官方（Homebrew cask） | cask `freecad` | 1.1.4 | https://formulae.brew.sh/api/cask/freecad.json | `homebrew-casks/freecad.json` | `a5d21b771c44dbefad96afe3fea9117161d399d9a4bfd5ded9bcc3eed7cdb7af` |
| `fc-lp-ubuntu` | 非官方（发行版，Launchpad API） | noble 的 freecad 源码包发布记录 | — | https://api.launchpad.net/1.0/ubuntu/+archive/primary?ws.op=getPublishedSources&source_name=freecad&exact_match=true&distro_series=https://api.launchpad.net/1.0/ubuntu/noble | `launchpad-ubuntu-archive/freecad-noble.json` | `b1451f2e86d156bf3472982062a9f5a30ba05caa6b137383a1497b7f30422355` |
| `fc-lp-ppa` | 地位两值并存：文档镜像列为带引号的 “Official”，又写 currently unmaintained（`fc-doc:Installing_on_Linux.md:6`、`:41`，见两值并存第 8 条）；PPA `~freecad-maintainers/freecad-stable` | noble 的 freecad 源码包发布记录 | — | https://api.launchpad.net/1.0/~freecad-maintainers/+archive/ubuntu/freecad-stable?ws.op=getPublishedSources&source_name=freecad&exact_match=true&distro_series=https://api.launchpad.net/1.0/ubuntu/noble | `launchpad-freecad-ppa/freecad-stable-noble-sources.json` | `3417225ed7016fcac9df33ecdab6012f2642b385a1e5e5b4e46a2149d79f843e` |
| `fc-dockerhub` | Docker Hub（命名空间 freecad 是否属开发者：未知） | 命名空间 freecad 的仓库与 `freecad-cli` 的标签 | — | https://hub.docker.com/v2/namespaces/freecad/repositories?page_size=50 | `dockerhub-freecad/` | 仓库 `e150632fab1924f719e5353afb2bbca3f8bcfb8a09bcc7fda6ea1f97cad1f640`；标签 `0595424161ea863805d9b92c0e52d7aa1e3c46ec58cd8f0d6933759006a5fb74` |
| `ksu-src` | 官方仓库（插件开发者） | `README.md`、`package.xml`、`Init.py`、`InitGui.py`、`kicadStepUptools.py`，格中写文件名加行号 | 提交 `3db98be23aae40413eab041f19de5ab2e168157e`（2026-09-04） | https://github.com/easyw/kicadStepUpMod | `github-kicadstepup-src-3db98be/` | README `de561accf79bea3a2e456ece4ec18743e8015c3f1625bf80c7e0866002707206`；package.xml `62c1f18c69203d84fba7b8191b602663e94c27c7c2fcdd8fb85becee1600c230`；Init.py `fc24734509d3646492080c2f7c91e8b04f44b72354c456d3b8f2a66d4f390f98`；kicadStepUptools.py `ade659e7e457743ef84e1ea4ec1cfc6273cfa8772e0b78a678856696808d15f1` |
| `ksu-meta` | 官方（GitHub API） | 仓库信息、提交、标签、根目录清单、发布 | 取页 09:42:02Z–10:57:39Z | https://api.github.com/repos/easyw/kicadStepUpMod | `github-repo-meta/easyw-kicadStepUpMod.json`；`github-kicadstepup-meta/`；`github-kicadstepup-releases/releases.json` | 仓库 `ce60e3819d0f4f9e1b6d8fa1055037957770d57ca95ae4fe14fa18832ad71050`；releases `4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945` |

### OpenSCAD

| id | 类别 | 资料 | 版本或日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `os-rel` | 官方（发布页，GitHub API） | openscad/openscad 的发布列表（10 项），含资产名、大小与摘要 | RC0 2026-11-07；2021.01 2021-02-07；取页 09:42:00Z | https://api.github.com/repos/openscad/openscad/releases?per_page=10 | `github-openscad-releases/releases.json` | `aef9cf1c7ee58cb3d06e57dc340caf1043f1cfa8c08c8e58395b5e3fbf5c5e11` |
| `os-dl` | 官方（下载页） | Downloads；渲染 `openscad-downloads.txt` | 无版本字段；取页 09:47:39Z | https://openscad.org/downloads.html | `openscad-site/downloads.html` | `88d080a32cc8aaad726b87ba5f40681f24f0f870e06a9fdc985ba28b51658080` |
| `os-reljs` | 官方（下载页的稳定版数据） | `inc/releases.js` | 2021.01 | https://openscad.org/inc/releases.js | `openscad-dl-data/releases.js` | `07ff229110c62a867d8d9b6b7fb7db63bdb5364f1509c4bb7e9079f1e302ade6` |
| `os-rcjs` | 官方（候选版数据） | `rc/.rc.js` | 2026.11-RC0 | https://files.openscad.org/rc/.rc.js | `openscad-dl-data/rc.js` | `9e4710c94bc5af3ba2360f8eb81972491f41d703c16dc4fb8abc596872821c0a` |
| `os-snapjs` | 官方（快照数据） | `snapshots/.snapshots.js` | 2026.11.14 | https://files.openscad.org/snapshots/.snapshots.js | `openscad-dl-data/snapshots.js` | `38327fc6833a7d3020deb6a17a5745b4ed208daf34c05dedf567c05e589182f6` |
| `os-files` | 官方（文件目录） | files.openscad.org 根目录索引 | — | https://files.openscad.org/ | `openscad-dl-data/files-root-index.html` | `c13f18be1bd234e914cd00b22b002583e3feda7a62e77dc774893ce15411a458` |
| `os-rcidx` | 官方（文件目录） | rc/ 目录索引 | — | https://files.openscad.org/rc/ | `openscad-site/files-rc-index.html` | `395965a741e2c25c2ae23a940299e2f4be16a87eb0ef7dae5f3574e24e24b66a` |
| `os-snapidx` | 官方（文件目录） | snapshots/ 目录索引 | — | https://files.openscad.org/snapshots/ | `openscad-dl-data/files-snapshots-index.html` | `2deacfe7665a36a78da3260d31cae2c53576cd38aca302d7913498a7d8a141e5` |
| `os-2101-sums` | 官方（校验文件） | 2021.01 的 dmg 与 aarch64 AppImage 的 `.sha256`、`.asc` 等 | 2021.01 | https://files.openscad.org/ | `openscad-2021.01-files/` | dmg.sha256 文件 `62f6fc4885afd1b51f027b49dad4d0f2611fdb7df0660d956a63f8e2168a4a60`；AppImage.sha256 文件 `9781538e34e45f462eaf6cc4ad4347b244c04d67fee02b31964003b97a05e61b` |
| `os-rc0-sums` | 官方（校验文件） | RC0 的 dmg `.sha256`、`.asc` 与源码包 `.sha256` | 2026.11-RC0 | https://files.openscad.org/rc/ | `openscad-rc0-srcpkg/` | dmg.sha256 文件 `77ecd85a6496a48ad160fcddf497e874bb2c1bddc72fe21adadfd411d2f6cfdc` |
| `os-snap-sums` | 官方（校验文件） | 快照 2026.11.14 的 dmg `.sha256` 等 | 快照 | https://files.openscad.org/snapshots/ | `openscad-snapshot-files/` | `5ca00282b9c17b5d4ebe52a8df7b7645713eb4ae9fa935db9face9d0a087650d` |
| `os-src-2101` | 官方仓库（源码包） | `os-2101` 即 openscad/openscad@openscad-2021.01（提交 `41f58fe`），所引文件与标签树的 git blob 相同（计算）；解到 `extract/openscad-2021.01-src/` | 2021.01 | https://files.openscad.org/openscad-2021.01.src.tar.gz | `openscad-2021.01-files/openscad-2021.01.src.tar.gz` | `d938c297e7e5f65dbab1461cac472fc60dfeaa4999ea2c19b31a4184f2d70359` |
| `os-src-rc0` | 官方仓库（源码包） | `os-rc0` 即 openscad/openscad@openscad-2026.11-RC0（提交 `9ba0cee`），所引文件与标签树的 git blob 相同（计算）；解到 `extract/openscad-2026.11-RC0-src/` | 2026.11-RC0 | https://files.openscad.org/rc/openscad-2026.11-RC0.src.tar.gz | `openscad-rc0-srcpkg/openscad-2026.11-RC0.src.tar.gz` | `9e64122961b3bafadfb7a4581498a3e7efd50f61316806fc7a137fd699ffc9d2` |
| `os-tree` | 官方仓库（GitHub API） | 两个标签的递归树、标签引用与 2021.01 的标签对象 | — | https://api.github.com/repos/openscad/openscad/git/trees/openscad-2026.11-RC0?recursive=1 等 | `github-openscad-trees/` | 树 RC0 `662a2e3c51c92730b234679dffa1d6fb4755e0775d28864c8e66c2eb3810ea4c`；树 2021.01 `84136528a33100db26a5527a34834f6527b5cc72e2840bf3c2d31c4647532bc2` |
| `os-copying-master` | 官方仓库 | master 的 COPYING | 查询日 | https://raw.githubusercontent.com/openscad/openscad/master/COPYING | `github-openscad-src/COPYING` | `1805a29c3bccbc0428ce0048a1dfdeb9b1867677410e99c89c3c30932ae8c7d5` |
| `os-meta` | 官方仓库（GitHub API） | 仓库元数据：owner、license | — | https://api.github.com/repos/openscad/openscad | `github-repo-meta/openscad-openscad.json` | `3ed49a1fde48dadc6e2b34a3f9c8eeb1b87104a41b290d92f4b50880c76aa6a5` |
| `os-man-cli` | 官方手册（openscad.org 文档页所链的 Wikibooks 用户手册） | Using OpenSCAD in a command line environment；渲染 `openscad-manual-cli.txt` | oldid 4675860 | https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Using_OpenSCAD_in_a_command_line_environment | `openscad-manual/cli.html` | `5f499cf1ae7e3a6fb19f323752a6a57cbb2ba948bab876ce5bd5b1c2eac93ec1` |
| `os-man-import` | 同上 | Importing Geometry；渲染 `openscad-manual-import.txt` | oldid 4682006 | https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Importing_Geometry | `openscad-manual/import.html` | `56bd5c8b828cdb7892687a1aee304adb5429ed0fe5673493577dab021a022532` |
| `os-man-cust` | 同上 | Customizer；渲染 `openscad-manual-customizer.txt` | oldid 4654502 | https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Customizer | `openscad-manual-r2/customizer.html` | `7ad3b0f9585c973e153ca3b6d4100810a9210b8de3f88bddf3f1ff4fbd818174` |
| `os-man-proj` | 同上 | 3D to 2D Projection；渲染 `openscad-manual-projection.txt` | oldid 4536715 | https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/3D_to_2D_Projection | `openscad-manual-r2/projection.html` | `075331e69a7d02fd81622f995855917672b72a04d5a12934adcaf18de821b314` |
| `os-man-gen` | 同上 | General；渲染 `openscad-manual-general.txt` | oldid 4681225 | https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/General | `openscad-manual-r2/general.html` | `89e64721dd9a3606d4636236ca87cc3f657923f5abb370b40f667127e86c5d1d` |
| `os-docker-desc` | 官方（开发者在 Docker Hub 的仓库说明，“Maintained by the OpenSCAD Team”） | 仓库元数据的 full_description；按行渲染为 `dockerhub-openscad-full_description.txt` | last_updated 2026-11-11T06:57:27Z | https://hub.docker.com/v2/repositories/openscad/openscad/ | `dockerhub-openscad-r2/repo.json` | `d74f8eb869ac38000e6990c3fbad17faf31f7870130806d8413f34545ccd72a5` |
| `os-docker-tags` | 官方（同上） | 全部 115 个标签（两页），含各架构的摘要、大小与推送时间 | 取页 10:55:57Z | https://hub.docker.com/v2/repositories/openscad/openscad/tags?page_size=100 | `dockerhub-openscad-r2/tags-p1.json`、`tags-p2.json` | `60c4981dd10660dfa825fac401725bed912b9ed34ae19fa5920dddea477d51ef`；`131241f48a39cc5c63ed33388a054cbd027c425fae35cc4cfed3b570b502af08` |
| `os-docker-tag2101` | 官方（同上） | 标签 2021.01 的 amd64 与 arm64 摘要 | 推送 2022-01-12 | https://hub.docker.com/v2/repositories/openscad/openscad/tags/2021.01 | `dockerhub-openscad-r2/tag-2021.01.json` | `e2f03616c8dcff21e4237717041b6f94e019691459f8e1c7a2f677e5989afc6c` |
| `os-x64-sha` | 官方（下载目录，补充） | 2021.01 与 2026.11-RC0 的 x86_64 AppImage 的 `.sha256` | 取页 21:22:49Z | https://files.openscad.org/OpenSCAD-2021.01-x86_64.AppImage.sha256 ；https://files.openscad.org/rc/OpenSCAD-2026.11-RC0-x86_64.AppImage.sha256 | `b2-x86-trial-prep/openscad-2021.01-x86_64.AppImage.sha256`、`openscad-2026.11-RC0-x86_64.AppImage.sha256` | `1f0d89a92f974aa2600639991511870186d1702adf36212c6ab23e0f31a4340e`；`42933042f75f13dc35d68a2119e993d81e0574927cf01de05aafac3dc4f24817` |
| `os-obs` | 官方下载页所列（OBS 的 `home:t-paul` 项目） | xUbuntu_24.04 的 arm64 目录与 Packages 索引 | 20261114T170024.git24c10bed.debian-0 | https://download.opensuse.org/repositories/home:/t-paul/xUbuntu_24.04/ | `obs-openscad-nightly/` | Packages `80da544d852dc0143f5172d44682d2217d9411eac679f5d353aec8c5e295c3dc`；arm64 索引 `5ab0d8579d675f0716c1531074e12de2d458e5572e530ae55d850d809c9c266b` |
| `os-lp` | 非官方（发行版，Launchpad API） | noble 的 openscad 源码与 arm64 二进制发布记录 | 2021.01-6build4 | https://api.launchpad.net/1.0/ubuntu/+archive/primary?ws.op=getPublishedBinaries&binary_name=openscad&exact_match=true&distro_arch_series=https://api.launchpad.net/1.0/ubuntu/noble/arm64 ；源码记录：https://api.launchpad.net/1.0/ubuntu/+archive/primary?ws.op=getPublishedSources&source_name=openscad&exact_match=true&distro_series=https://api.launchpad.net/1.0/ubuntu/noble | `launchpad-openscad-r2/openscad-noble-arm64-binaries.json`；`launchpad-ubuntu-archive/openscad-noble.json` | `7a08105b8def976f5476dcecc7ebf3cc1e60abbf5ecfcd7198f2b9612d59cc4b`；`c9c5a3d1d7bbcdf53638455c11a1a7804ed51dccb403afa563f1de08a02bcbbd` |
| `os-snap` | 下载页所列的途径（Snap Store，发布者 Torsten Paul，是否属开发者团队：未知，unproven） | `openscad` 与 `openscad-nightly` 的 channel-map | 见 P09 | https://api.snapcraft.io/v2/snaps/info/openscad?fields=version,revision,created-at,confinement,publisher,license,architectures （`openscad-nightly` 同；带请求头 `Snap-Device-Series: 16`；10:57:24Z–25Z 两次 fields 含 channel、download、title、summary 的请求返回 400，改用所列 fields 后 200，该目录 `access.txt`） | `snapcraft-openscad/info-openscad.json`、`info-openscad-nightly.json` | `4e3edc05b9f7631927082bf52b07041013bae9bb2dbeecb6bb7d7999fc38f894`；`3646430d6a8eaa36ea2ececdc40da354016fc6c39b5fd0208d5de3a3f6b78e60` |
| `os-flathub` | Flathub（以网站 openscad.org 验证） | summary（arches 只有 x86_64）与 appstream | 2021.01 | https://flathub.org/api/v2/summary/org.openscad.OpenSCAD | `flathub/summary-org.openscad.OpenSCAD.json`、`appstream-org.openscad.OpenSCAD.json` | `d0064c044bafe03eb15cab914cd737e92d80195c0d02349c8dde56b7c669a678`；`724312ab7b34c11f8717a0644a34515ab21205cc5cfd812ce8ee4c8cabb48f8f` |
| `os-brew` | 非官方（Homebrew cask） | `openscad`（2021.01，disabled 2026-09-01）与 `openscad@snapshot` | — | https://formulae.brew.sh/api/cask/openscad.json | `homebrew-casks/openscad.json`、`openscad@snapshot.json` | `c0b7407b19d5911d3216dba9c4dcb2115fae8065fcd224b0df2bec1b3c8bec4c`；`7f76a5e4523e607b0b913a8f5f5ccda9cec6b14620049e61121420da949f6f99` |

### build123d 与未列的 CadQuery

| id | 类别 | 资料 | 版本或日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `b3d-pypi` | 官方（软件包索引） | PyPI build123d 0.13.0 的 JSON | 取页 10:41:16Z | https://pypi.org/pypi/build123d/0.13.0/json | `pypi-r01/build123d-0.13.0.json` | `ce3465320e0b65bee02af7541f8d919328c41d8a60cb8a2600868d965f1f1a4d` |
| `b3d-pypi-proj` | 官方（软件包索引） | PyPI build123d 整个项目的 JSON | 最新 0.13.0 | https://pypi.org/pypi/build123d/json | `pypi-r01/build123d.json` | `8c13e6be0a26237c646bc94663363c5f81abf31bcddabbfb8caa790c676f9e25` |
| `b3d-whl` | 官方（软件包索引的发行文件） | 轮子（METADATA、LICENSE、NOTICE、字体；没有 entry_points.txt） | 与 PyPI 所记摘要一致 | https://files.pythonhosted.org/packages/16/a2/da58cdab8a6978376d66c909b06f4a1c9aafbd23163540741c75a51b675e/build123d-0.13.0-py3-none-any.whl | `pypi-r01-wheel-build123d/build123d-0.13.0-py3-none-any.whl` | `177f114e5f0514054189134346d386c7004048f8e58430b9b84b74a04fbc94fe` |
| `b3d-sdist` | 官方（软件包索引的发行文件） | 源码包 | 0.13.0 | https://files.pythonhosted.org/packages/4b/6c/47b531b579d5238e4627b5113375d8f7a7145a24b3447413be318422ee71/build123d-0.13.0.tar.gz | `pypi-r01-sdist-build123d/build123d-0.13.0.tar.gz` | `97c5577a777ff7219714b10f70f253c7109e84bb3ec621eea5d4597b4c7656b4` |
| `b3d-rel` | 官方（发布页） | GitHub 发布列表（最近 5 个） | v0.13.0 2026-09-21T20:23:46Z | https://github.com/gumyr/build123d/releases/tag/v0.13.0 | `github-r01-releases/build123d-releases.json` | `558d738c48cb1b76c7e7bfe31a1423213cc2723181644c18166d0ec4fc3a1828` |
| `b3d-tag` | 官方（仓库） | 标签 v0.13.0 对应的提交 | `38effd343e1508964673faf59300a5cc68fbedc1` | https://api.github.com/repos/gumyr/build123d/git/ref/tags/v0.13.0 | `github-r01-ci/build123d-tag-v0.13.0.json` | `8133a60eac873f89ec124182bbd835dcd3229f479ee96e63955313cc4b7cf9c4` |
| `b3d-repo` | 官方（仓库） | GitHub 仓库信息 | 取页 09:48:02Z | https://api.github.com/repos/gumyr/build123d | `github-repo-meta/gumyr-build123d.json` | `3056e848d0f17efca5c2157e8593ee84e49165e9768971ca376955fb37639dba` |
| `b3d-exp3d` | 官方（仓库） | gumyr/build123d@v0.13.0:src/build123d/exporters3d.py（与轮子中同名文件相同） | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/src/build123d/exporters3d.py | `github-r01-src/build123d-v0.13.0-exporters3d.py` | `739c15a20e3c335ee643ed1fd7537ea37b4cb1ac67a4c94974db4c3f4a14e4df` |
| `b3d-imp` | 官方（仓库） | 同上 `src/build123d/importers.py` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/src/build123d/importers.py | `github-r01-src/build123d-v0.13.0-importers.py` | `07b150e86d832dacd92e366421b82166cc6f67c36a2f7b790c4d8e02675204f4` |
| `b3d-mesher` | 官方（仓库） | 同上 `src/build123d/mesher.py` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/src/build123d/mesher.py | `github-r01-src/build123d-v0.13.0-mesher.py` | `49637c8f93dece414f8068a7824a935c21cdfc23f81ad1785c1dcfafe756c96c` |
| `b3d-pyproject` | 官方（仓库） | 同上 `pyproject.toml` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/pyproject.toml | `github-r01-src/build123d-v0.13.0-pyproject.toml` | `5ca1ad9e05261caf0a830a7d9081dcbb687bc3406d1416ef4df667accd67d0e0` |
| `b3d-lic` | 官方（许可文件） | 同上 `LICENSE` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/LICENSE | `github-r01-src/build123d-v0.13.0-LICENSE` | `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` |
| `b3d-readme` | 官方（仓库） | 同上 `README.md` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/README.md | `github-r01-src/build123d-v0.13.0-README.md` | `3abc2803abe8a35a6e447e8819fdaa10d29f915273caaca9d05cdbd402e89ff0` |
| `b3d-test` | 官方（仓库） | 同上 `tests/test_exporters3d.py` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/tests/test_exporters3d.py | `github-r01-src/build123d-v0.13.0-test_exporters3d.py` | `752c23ff50b040bf92e6312a29ff95f0ff88ca1a3d1353e2373bd008cf18ec7e` |
| `b3d-ci-yml` | 官方（仓库） | 同上 `.github/workflows/test.yml` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/.github/workflows/test.yml | `github-r01-src/build123d-v0.13.0-test.yml` | `72bf16f9ce7b02bbc38f94faab23aa374474fc3d0d3d97910095017b2d116f7a` |
| `b3d-ci-setup` | 官方（仓库） | 同上 `.github/actions/setup/action.yml` | v0.13.0 | https://raw.githubusercontent.com/gumyr/build123d/v0.13.0/.github/actions/setup/action.yml | `github-r01-src/build123d-v0.13.0-actions-setup.yml` | `57cb14bc73d07812e3c77748cba3c3069b6f6041f632de23090f461d58643a29` |
| `b3d-ci-runs` | 官方（GitHub Actions API） | 提交 `38effd3` 上的工作流运行（run 35650791428 “tests” 为 success） | 取页 10:46:03Z | https://api.github.com/repos/gumyr/build123d/actions/runs?head_sha=38effd343e1508964673faf59300a5cc68fbedc1&per_page=30 | `github-r01-ci/build123d-runs-38effd3.json` | `1a1096647f0277b37aba88abc4bcd196615da02ceacc553402c5cc054ca4c6e4` |
| `b3d-ci-jobs` | 官方（GitHub Actions API） | run 35650791428 的 job 列表 | 取页 10:46:07Z | https://api.github.com/repos/gumyr/build123d/actions/runs/35650791428/jobs?per_page=30 | `github-r01-ci/build123d-run-35650791428-jobs.json` | `466da8dcdfa30734fe3ab031c931261efcb94fa22a573ebb30509ec499445ecc` |
| `b3d-doc-ie` | 官方（手册） | build123d 0.13.0 文档 Import/Export；渲染 `build123d-docs-v0.13.0-import_export.txt` | v0.13.0 | https://build123d.readthedocs.io/en/v0.13.0/import_export.html | `build123d-docs-v0.13.0/import_export.html` | `29886a1a9a0455195e961cab176613064c81889edcca40883de516afbff31da4` |
| `b3d-doc-inst` | 官方（手册） | 同上 Installation；渲染 `build123d-docs-v0.13.0-installation.txt` | v0.13.0 | https://build123d.readthedocs.io/en/v0.13.0/installation.html | `build123d-docs-v0.13.0/installation.html` | `b68059663b65e8f3edde4a4c3271fb13d42683e4393df714c16b8d5c0ecb8e8f` |
| `ocp-pypi` | 官方（软件包索引） | PyPI cadquery-ocp-novtk 8.0.1.1.0 的 JSON | 上传 2026-10-05 | https://pypi.org/pypi/cadquery-ocp-novtk/8.0.1.1.0/json | `pypi-r01/cadquery-ocp-novtk-8.0.1.1.0.json` | `8af201f00cf1877b87fafb3c62cb1cdfbb7d3ebcb189d18ece2bd6466501b2ba` |
| `ocp-pypi-proj` | 官方（软件包索引） | PyPI cadquery-ocp-novtk 整个项目 | 最新 8.0.1.1.0 | https://pypi.org/pypi/cadquery-ocp-novtk/json | `pypi-r01/cadquery-ocp-novtk.json` | `a7514cba89a001563f44b0826ccf634e7127cbff5bfbd0236676bb8aa54f90ec` |
| `ocp-whl-mac` | 官方（软件包索引的发行文件） | cp312 macOS arm64 轮子（读清单与 METADATA） | 与 PyPI 所记摘要一致 | https://files.pythonhosted.org/packages/71/26/aaa584c0b1dd5d1dfc7e19d4327136884eccd59daa00aaae2ab991644a0c/cadquery_ocp_novtk-8.0.1.1.0-cp312-cp312-macosx_11_0_arm64.whl | `pypi-r01-wheel-ocp-novtk/` 下同名文件 | `b76212dcda2ea19a501b26225f5d36ae1a5eed35e594c2af948a534e7f82a908` |
| `ocp-whl-linux` | 官方（软件包索引的发行文件） | cp312 Linux aarch64 轮子（读清单、METADATA 与 auditwheel SBOM；ELF 依赖的解析为计算） | 与 PyPI 所记摘要一致 | https://files.pythonhosted.org/packages/3a/d4/9b46e1ece73a735a5648d9ed20206c66c49038f084ae8e077dd190a7aea1/cadquery_ocp_novtk-8.0.1.1.0-cp312-cp312-manylinux_2_28_aarch64.whl | `pypi-r01-wheel-ocp-novtk/` 下同名文件 | `dd5e239d0ba0863e3a2ca8de71c563d3375f1c075e493eb7650609de22d85240` |
| `occt-readme` | 官方（OCCT 开发者仓库） | Open-Cascade-SAS/OCCT@V8_0_1:README.md | 标签 V8_0_1 | https://raw.githubusercontent.com/Open-Cascade-SAS/OCCT/V8_0_1/README.md | `github-occt/V8_0_1-README.md` | `8462e9c1f29ac9e128e41bf84d2c5940e9d0c960e0ebc5f89859c1a87f053ad3` |
| `occt-exc` | 官方（许可文件） | 同上 `OCCT_LGPL_EXCEPTION.txt` | V8_0_1 | https://raw.githubusercontent.com/Open-Cascade-SAS/OCCT/V8_0_1/OCCT_LGPL_EXCEPTION.txt | `github-occt/V8_0_1-OCCT_LGPL_EXCEPTION.txt` | `04580a884ea6cea294402649ff7b5cbb167d47462d1340a4ed33e550db10a81b` |
| `occt-lgpl` | 官方（许可文件） | 同上 `LICENSE_LGPL_21.txt` | V8_0_1 | https://raw.githubusercontent.com/Open-Cascade-SAS/OCCT/V8_0_1/LICENSE_LGPL_21.txt | `github-occt/V8_0_1-LICENSE_LGPL_21.txt` | `e237fa56668030e928551ddd60f05df5fe957f75eab874bbd017e085ed722e7c` |
| `lib3mf-pypi` | 官方（软件包索引） | PyPI lib3mf 2.5.0 | 取页 10:42:34Z | https://pypi.org/pypi/lib3mf/2.5.0/json | `pypi-r01/lib3mf-2.5.0.json` | `9db8db0317421c2d7214982285915656aa49e0e6d68efed48bee1b0435601c44` |
| `pylib3mf-pypi` | 官方（软件包索引） | PyPI py-lib3mf 2.5.0 | 取页 10:42:34Z | https://pypi.org/pypi/py-lib3mf/2.5.0/json | `pypi-r01/py-lib3mf-2.5.0.json` | `9f6b1306bdf447cf28648dc8e3402cad024dbae343f19cdf11f03f5f4e93ca11` |
| `pypi-ts` | 官方（软件包索引的文档） | PyPI Publishing Troubleshooting；渲染 `pypi-docs-publishing-troubleshooting.txt` | 取页 10:56:22Z | https://docs.pypi.org/publishing/troubleshooting/ | `pypi-help/publishing-troubleshooting.html` | `9be7feb5cf4173957316ccd449ab699fb2069c0fc31ec5dc79b0a4456dc5f65e` |
| `pypi-yank` | 官方（软件包索引的文档） | PyPI Yanking；渲染 `pypi-docs-yanking.txt` | 取页 10:56:21Z | https://docs.pypi.org/project-management/yanking/ | `pypi-help/yanking.html` | `c8d730a5b48a020192d4fba4f34d23efd9260362da77615c64f275f295e095db` |
| `pypi-basics` | 官方（软件包索引的文档） | PyPI Basics；渲染 `pypi-docs-pypi-basics.txt` | 取页 10:56:21Z | https://docs.pypi.org/using-pypi/pypi-basics/ | `pypi-help/pypi-basics.html` | `e11f4496922abe21c8c1c42f08fde0c948a5abe9b2ea38ebbb3a839bf0646c4c` |
| `pip-secure` | 官方（pip 文档） | Secure installs；渲染 `d2-pip-secure-installs.txt` | stable；取页 11:01:02Z | https://pip.pypa.io/en/stable/topics/secure-installs/ | `d2-pip-docs/secure-installs.html` | `441f71e701157fa12d184a50e7e1b019731ac0ab5c9035d5361631335c72bc45` |
| `cf-b3d` | 非官方（conda-forge） | conda-forge/build123d 包信息（latest_version 0.9.1） | 取页 09:52:29Z | https://api.anaconda.org/package/conda-forge/build123d | `anaconda-conda-forge/build123d.json` | `510cdc7121c04864f530319c11a602599cdbf8d7599878db2e50ddcf37cd33c6` |
| `cq-pypi` | 官方（软件包索引） | PyPI cadquery 2.8.0 | 取页 10:41:16Z | https://pypi.org/pypi/cadquery/2.8.0/json | `pypi-r01/cadquery-2.8.0.json` | `7e2bb28d0ec327ffa5bd74f2312423012fc10dedfd9f39d5ebcb77fa82f500a8` |
| `cq-whl` | 官方（软件包索引的发行文件） | cadquery 2.8.0 轮子，只读检索其中的 36 个 .py | 与 `cq-pypi` urls 所记摘要一致；取页 10:43:46Z | https://files.pythonhosted.org/packages/42/3c/57a6c1683576c9a626207399972c2e83420dc6f87c239446190021d649db/cadquery-2.8.0-py3-none-any.whl | `pypi-r01-wheel-cadquery/cadquery-2.8.0-py3-none-any.whl` | `0acaddf36415551c26c3f8237907980ba86c277e211c32398121c839f719c81f` |
| `cq-ocp-pypi` | 官方（软件包索引） | PyPI cadquery-ocp 7.9.3.1.1 | 上传 2026-05-28 | https://pypi.org/pypi/cadquery-ocp/7.9.3.1.1/json | `pypi-r01/cadquery-ocp-7.9.3.1.1.json` | `b370db6070bf0637007726523b69b019aebdf7aff57d223eb4f69c7d643a9904` |
| `cq-ocp-pypi-proj` | 官方（软件包索引） | PyPI cadquery-ocp 整个项目的 JSON（releases） | 取页 10:41:16Z | https://pypi.org/pypi/cadquery-ocp/json | `pypi-r01/cadquery-ocp.json` | `8ec25055c0b501dff11a42d4816f696502e5ea27201fcefc847f73b0163afe4b` |
| `cq-vtk-pypi` | 官方（软件包索引） | PyPI vtk 9.6.2 | — | https://pypi.org/pypi/vtk/9.6.2/json | `pypi-r01/vtk-9.6.2.json` | `52e207de78e64a43284635be4be3791165889aa057cfeeec86c917998cbbf43d` |
| `cq-setup` | 官方（仓库） | CadQuery/cadquery@v2.8.0:setup.py | v2.8.0（发布于 2026-06-20） | https://raw.githubusercontent.com/CadQuery/cadquery/v2.8.0/setup.py | `github-r01-src/cadquery-v2.8.0-setup.py` | `89812297f0344e8f56f6e4104c073d9aa55a91c19d472a0b4b4f6bafe391a1fb` |
| `cq-shapes` | 官方（仓库） | 同上 `cadquery/occ_impl/shapes.py` | v2.8.0 | https://raw.githubusercontent.com/CadQuery/cadquery/v2.8.0/cadquery/occ_impl/shapes.py | `github-r01-src/cadquery-v2.8.0-shapes.py` | `c4c28368b8d1e159ad965be9b1de65b5afe6113af61c68fe7f122210441a8ff3` |
| `cq-asm` | 官方（仓库） | 同上 `cadquery/occ_impl/exporters/assembly.py` | v2.8.0 | https://raw.githubusercontent.com/CadQuery/cadquery/v2.8.0/cadquery/occ_impl/exporters/assembly.py | `github-r01-src/cadquery-v2.8.0-exporters-assembly.py` | `a187e7fbad05ce8eb00e14df2739350464899f5a4375aeb1195367c378ec8a19` |
| `cq-doc-ie` | 官方（手册） | CadQuery stable 文档 Import/Export；渲染 `cadquery-docs-stable-importexport.txt` | stable | https://cadquery.readthedocs.io/en/stable/importexport.html | `cadquery-docs-stable/importexport.html` | `f768f37aa7b1068daf0561448de1849afb762828c3d2ec4de602211cf51ff98d` |
| `pypi-deps` | 计算（输入为官方软件包索引 PyPI 的 JSON） | build123d 0.13.0 与 CadQuery 2.8.0 依赖树各包的项目 JSON 与版本 JSON（190 个），与逐包检查的结果表（两个工具各按 cp311、cp312、cp313、cp314 一份，共 8 份）；规则见表后 | 取页 10:41:15Z–10:47:08Z | https://pypi.org/pypi/<包>/json ；https://pypi.org/pypi/<包>/<版本>/json | `pypi-r01/`（190 个 JSON）；结果表在工件目录 `kyto/0.1-m00-t00/work/`：`wheelscan-build123d-0.13.0-cp311.tsv` 至 `-cp314.tsv`、`wheelscan-cadquery-2.8.0-cp311.tsv` 至 `-cp314.tsv`；脚本 `kyto/0.1-m00-t00/tools/wheelscan.py` | `pypi-r01/SHA256SUMS` 本身 `408a4da18b2e2fe0216219c48242364c364e1d299b2fe508569dbeb9b9890705`；结果表见 `work/SHA256SUMS-wheelscan`（本身 `0bf5e85f5810665ff0b4268089ba5cc1740fbaf3106a2171d2cf628eb7f9858f`）；`wheelscan.py` `99475af1b66f865c0c169ed45e37afb0483ffbbd2c5415e0d83f5b0b347b88ab` |

`pypi-deps` 的解析规则（计算）：从根包（build123d 0.13.0、cadquery 2.8.0）版本 JSON 的 `requires_dist` 起逐层展开；每条依赖的环境标记按 macOS arm64 与 Linux aarch64 两套环境求值（CPython 3.11、3.12、3.13、3.14 各算一次，`extra` 为空，不展开可选依赖），任一平台需要即纳入；每个依赖在其版本范围内取最新的、非预发布、两平台都有可装轮子的版本（跳过已撤回的文件），可装轮子指 Python 标签为 `py3`、对应的 `cp3x` 或不高于该版本的 `abi3`，平台标签为 `macosx_*_arm64`、`macosx_*_universal2`、`manylinux_*_aarch64`、`manylinux2014_aarch64` 或 `any`；再读该版本的 `requires_dist` 继续展开。这是逐包取最新，不是 pip 的联合解析，结果不是可安装的锁定集。结果：build123d 每个 Python 版本 59 个包，57 个两平台都有轮子，`lib3mf` 只在非 Linux aarch64 上要求、`py-lib3mf` 只在 Linux aarch64 上要求，各在所需平台有轮子；CadQuery 每个 Python 版本 44 个包，都两平台有轮子；两者都没有只发源码包的依赖。这一计算只读 JSON，没有安装任何包。

### 未列的 PCB 工具与 SolveSpace（只用于一句理由）

| id | 类别 | 资料 | 版本或日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `lpcb-rel` | 官方（发布页，GitHub API） | LibrePCB 发布列表 | 2.1.1，2026-06-12T15:04:31Z；取页 09:42:01Z | https://github.com/LibrePCB/LibrePCB/releases/tag/2.1.1 | `github-librepcb-releases/releases.json` | `12e5b209094e4e64553ca216cc6da1597f083ea7ca16fad6c5038aa3b40a3bdc` |
| `lpcb-roadmap` | 官方 | LibrePCB Roadmap；渲染 `librepcb-roadmap.txt` | 取页 09:50:03Z | https://librepcb.org/roadmap/ | `librepcb-site/roadmap.html` | `66f809229a307d4255d5f6f76eab803b93509532aaa306b15ed35836c9062928` |
| `hz-rel` | 官方（发布页，GitHub API） | Horizon EDA 发布列表 | v2.7.2，2025-12-05T23:56:08Z；取页 09:42:00Z | https://github.com/horizon-eda/horizon/releases/tag/v2.7.2 | `github-horizon-releases/releases.json` | `51ced8e3e2511e5436d4ed2e9c894534445f4b94e493b73623ce0253ea71de38` |
| `hz-site` | 官方 | horizon-eda.org 首页；渲染 `horizon-site-index.txt` | 取页 09:50:13Z | https://horizon-eda.org/ | `horizon-site/index.html` | `633b21adecc073019c368bb49c11ea228817005afe2247ff7cfdddf6b6d21c36` |
| `hz-faq` | 官方（手册） | Horizon EDA FAQ；渲染 `horizon-docs-faq.txt` | latest；取页 09:50:21Z | https://docs.horizon-eda.org/en/latest/faq.html | `horizon-docs/faq.html` | `bb7947b2ac11d643e002d594ccece1c11dd0df402365ef86ca23831dd6340175` |
| `ss-rel` | 官方（发布页，GitHub API） | SolveSpace 发布列表 | v3.3，2026-10-21T03:04:34Z；取页 09:42:01Z | https://github.com/solvespace/solvespace/releases/tag/v3.3 | `github-solvespace-releases/releases.json` | `1c069f950aca6e115c558691cd57ce994b9d40a6e2f3e0144053f283399a324e` |
| `ss-readme` | 官方（仓库） | solvespace/solvespace@v3.3:README.md | v3.3；取页 09:53:02Z | https://raw.githubusercontent.com/solvespace/solvespace/v3.3/README.md | `github-solvespace-src/README.md` | `e7b392b8a1cc3fd90cb37897e0496a95daecb845dbbb0ebf66a616e99bb6ffe9` |

### Raspberry Pi 官方 CAD

| id | 类别 | 资料 | 版本或日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `cm5-ds` | 官方（开工记录冻结，`m00-t00-sources.tsv`） | CM5 数据手册 | Release 3（构建 2026-06-08） | https://datasheets.raspberrypi.com/cm5/cm5-datasheet.pdf | `rpi-cm5-datasheet/cm5-datasheet.pdf` | `80070fefd8db6e8abc6e146c8b7b5fb318ba129cc1e28826936d547fde79c863` |
| `rpi-doc-adoc` | 官方（Raspberry Pi 文档仓库） | raspberrypi/documentation@`c6a64966af136da21a1e55551c5a395cb6987fce`:documentation/asciidoc/computers/compute-module/datasheet.adoc | 2026-11-13 的 master 提交；取页 10:53:13Z | https://raw.githubusercontent.com/raspberrypi/documentation/c6a64966af136da21a1e55551c5a395cb6987fce/documentation/asciidoc/computers/compute-module/datasheet.adoc | `d2-rpi-docs-github/` | `fd487995fa8f5bcd28758ee61809211ab949f2ba666fbe53e5d620624416c211` |
| `rpi-head` | 官方（响应头，只存 HEAD） | `rpltd.co/cm5-design-files` 与 `cm5io-design-files` 的 301 跳转 | 取页 10:55:30Z–10:55:31Z | https://rpltd.co/cm5-design-files ；https://rpltd.co/cm5io-design-files | `d2-head-checks/rpltd-cm5-design-files.txt`、`rpltd-cm5io-design-files.txt` | `9275489ffac144c746087be2343802fb2a73cfd4f75cc69411f6177b4c110cd2`；`dfa08e59f5128ddb1ba1fae348183975fd393550a6cfea08d19b1e49deae20ab` |
| `rpi-pip-cm5` | 官方（产品信息门户） | CM5 Design Files 列表；渲染 `rpi-pip-cm5-design-files.txt` | 各项 “Updated 6 Oct 2025”；取页 11:01:16Z | https://pip.raspberrypi.com/categories/1096-design-files | `rpi-cm5-design-files/pip-categories-1096-design-files.html` | `6a448fc116c15a29ca000b026b08877ae1dd7cb4fa12781256cc5c4d7cf26109` |
| `rpi-cm5-step` | 官方（门户下载包） | “rpi-cm5 3D_STEP”，只列清单 | RP-007222-DD-2 | https://pip-assets.raspberrypi.com/categories/1096-design-files/documents/RP-007222-DD-2-rpi-cm5%203D_STEP.zip | `rpi-cm5-design-files/RP-007222-DD-2-rpi-cm5-3D_STEP.zip`（`d2-rpi-cm5-step/` 中另有同一文件） | `2b4d26c6b30607c68099ad60df6fb8b8c8d04e9461f325c7c77dc421d2855005` |
| `rpi-cm5lite-step` | 官方（门户下载包） | “rpi-cm5lite 3D_STEP”，只列清单 | RP-007220-DD-1 | https://pip-assets.raspberrypi.com/categories/1096-design-files/documents/RP-007220-DD-1-rpi-cm5lite%203D_STEP.zip | `d2-rpi-cm5lite-step/RP-007220-DD-1-rpi-cm5lite_3D_STEP.zip` | `5f43025e40c060e816340e9ed00831f092ba154d017ea3c2c83a07c20c0461ef` |
| `rpi-pip-cm5io` | 官方（门户） | CM5 IO Board Design Files 列表；渲染 `rpi-pip-cm5io-design-files.txt` | 各项 “Updated 6 Oct 2025”；取页 11:01:42Z | https://pip.raspberrypi.com/categories/1098-design-files | `rpi-cm5-design-files/pip-categories-1098-cm5io-design-files.html` | `888dd602a9e75ba901f580023b31ac63ca169524ce4c4966c122e53acbdda4d2` |
| `rpi-cm5io-1` | 官方（门户下载包） | “rpi-cm5io Kicad”，只列清单 | RP-007514-DD-2 | https://pip-assets.raspberrypi.com/categories/1098-design-files/documents/RP-007514-DD-2-rpi-cm5io%20Kicad.zip | `rpi-cm5io-kicad/RP-007514-DD-2-rpi-cm5io-Kicad.zip` | `bc8b3f917f07dbc02522d503522af0de982beba2a0fe124c5de66c3886511b71` |
| `rpi-cm5io-2` | 官方（门户下载包） | “CM5 IO Board, revision 2, KiCAD files.”，同上 | RP-008099-DD-1 | https://pip-assets.raspberrypi.com/categories/1098-design-files/documents/RP-008099-DD-1-CM5%20IO%20Board,%20revision%202,%20KiCAD%20files..zip | `rpi-cm5io-kicad/RP-008099-DD-1-CM5-IO-Board-rev2-KiCAD-files.zip` | `48b14a6757b0edc0ac110331445f35a4212b5ce432bdcec6605c99431b59496b` |
| `rpi-pip-cooler` | 官方（门户） | Accessories 下的 Raspberry Pi Cooler 类目；渲染 `rpi-pip-cooler.txt` | “Updated 6 Oct 2025”；取页 11:02:20Z | https://pip.raspberrypi.com/categories/1211-raspberry-pi-cooler | `rpi-cm5-design-files/pip-categories-1211-raspberry-pi-cooler.html` | `83cde0ca89ea129df7693177d668c70d994890b00543e164a16beda8670811d7` |
| `rpi-cooler-pb` | 官方（产品简介） | Raspberry Pi Cooler For Raspberry Pi Compute Module 5 产品简介 | RP-008184-DS-1，Published December 2024 | https://pip-assets.raspberrypi.com/categories/1211-raspberry-pi-cooler/documents/RP-008184-DS-1-cooler-product-brief.pdf | `rpi-cm5-design-files/RP-008184-DS-1-cooler-product-brief.pdf` | `98fd27302cffd3a6de96fc2b1e90deb577a4e675c30d3cab8e5afea37998ca28` |
| `rpi-www` | 官方（未取得） | www.raspberrypi.com 的 compute-module 文档页与 CM5、CM5 IO Board、CM5 Cooler 三个产品页：对普通请求返回 HTTP 403（Cloudflare 质询页），副本已删，只作未取得的记录 | 取页 10:52:44Z–10:52:45Z | https://www.raspberrypi.com/products/cm5-cooler/ （其余 3 个地址见该目录 `access.txt`） | `d2-rpi-pages/access.txt`（只有访问记录） | `d7894c607fa776160612e16ef3143ed9bba266ff28debd56d0186c04cb1dd089`（access.txt） |

### 平台、托管 runner 与下载核对

| id | 类别 | 资料 | 版本或日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `gh-arm-image` | 官方（开工记录冻结，`m00-t00-sources.tsv`） | actions/runner-images@badd7975adf966da7e1726140f9304d663f2e15b:images/ubuntu/Ubuntu2404-Arm64-Readme.md | Image Version 20261111.182.1 | 见 `m00-t00-sources.tsv` | `github-runner-images-commit/Ubuntu2404-Arm64-Readme-badd797.md` | `a1ec5696d47a8d22a03828822a5c2be8472ca9c1b7a9fa3bddf51a3e7375ec7f` |
| `gh-x64-image` | 官方（GitHub 公布的托管 runner 镜像说明，补充） | actions/runner-images@e13007920edbdd8c0ec7fdfdf0ed9ac21ce23096:images/ubuntu/Ubuntu2404-Readme.md | Image Version 20261111.370.1；提交 `e130079` 2026-11-13T16:31:29Z（该文件最新的提交，`runner-images-x64-readme-commits.json`，21:22:58Z 取）；取页 21:33:03Z | https://raw.githubusercontent.com/actions/runner-images/e13007920edbdd8c0ec7fdfdf0ed9ac21ce23096/images/ubuntu/Ubuntu2404-Readme.md | `b2-x86-trial-prep/Ubuntu2404-Readme-e130079.md`；`runner-images-x64-readme-commits.json` | `f9350ee9bbcd295a82e5914511a688c1b30d3efb37d655e865d590048f1518b0`；`07267d6415192743c9b293e45ba892c1286d47be3c5a9b6ef99eb5ee31c35588` |
| `trial-r1` | 试跑（ADR-0047 决策 3，补充） | kyto 的工作流 `cad-tools-trial` 第 1 次运行（工作流自身的错误，见补充） | run 43763774964，head `9d22a4218b542609c9a78afd1e55bad3b24cde7e`，2026-11-15T21:27:21Z | https://github.com/casxi-lab/kyto/actions/runs/43763774964 | 项目组工件目录 `kyto/0.1-m00-t00/trial/run-43763774964.json`；制品在同目录 `run-43763774964-1/` | 运行记录 `fc4d4326726e4bf16478205f1095126e058125a8b4cb7c1aa5fd742f27b2ef09`；制品见同目录 `SHA256SUMS` |
| `trial-r2` | 试跑（同上） | 同一工作流第 2 次运行，两种 runner 的作业结论都是 success（各步以 0 结束，各项的退出码见 `status.tsv`） | run 43763960450，head `e3835326709ed296cd36cb96feb07dfb2bb42d86`，2026-11-15T21:29:29Z | https://github.com/casxi-lab/kyto/actions/runs/43763960450 | 项目组工件目录 `kyto/0.1-m00-t00/trial/run-43763960450.json`；制品在同目录 `run-43763960450-1/` | 运行记录 `ead8ca2182aeb3b652eddb3b3157bb2858796b65b9cde8b36ea2d943b9c5862f`；制品见同目录 `SHA256SUMS` |
| `trial-cmp` | 计算（输入为 `trial-r1`、`trial-r2` 的制品，补充） | 两次导出与两种 runner 的比对结果；脚本 `tools/trial_compare.py` | 2026-11-15 | — | 项目组工件目录 `kyto/0.1-m00-t00/trial/run-43763774964-1-compare.tsv`、`run-43763960450-1-compare.tsv`；同目录 `SHA256SUMS`（制品） | 两份 compare.tsv：`e9b661839a220f589c862cc9445ecf0518d9d68a210799ac75504ffd3cf78f2a`、`96533759d43ba2208f9c4313a709a0a6ddc3a8ec515d8967a240e49278007800`；脚本 `509f761bca23fe0d25501b0d1433fa6c290455f8b4794ce36bf6a5107ad29855`；制品的 `SHA256SUMS` 本身 `bf0ed6916a3b06f8f4700026aba3843da9b54f966d357fef5c616aa577c430e8` |
| `gh-images-readme` | 官方（GitHub） | actions/runner-images main 的 README.md（runner 标签与架构表） | 取页 09:51:30Z | https://raw.githubusercontent.com/actions/runner-images/main/README.md | `github-runner-images/README.md` | `49a421dc7368312cdc183d5a7626335fa89d2110ef4bf3b29e3c637c72d10801` |
| `gh-hosted` | 官方（GitHub 文档） | GitHub-hosted runners reference；渲染 `d2-github-hosted-runners.txt` | 取页 10:59:46Z | https://docs.github.com/en/actions/reference/runners/github-hosted-runners | `d2-github-docs/github-hosted-runners.html` | `3bc96c474dd874fd37ac07b3c114202b784478efbc5a345af2b63c31a77a6fe8` |
| `gh-billing-actions` | 官方（GitHub 文档） | GitHub Actions billing；渲染 `d2-billing-github-actions.txt` | 取页 10:59:46Z | https://docs.github.com/en/billing/concepts/product-billing/github-actions | `d2-github-docs/billing-github-actions.html` | `9d14295efad79c6ba41c1efd4869966c53a4c05606944e90ee18fd8e18bb498f` |
| `gh-billing-packages` | 官方（GitHub 文档） | GitHub Packages billing；渲染 `d2-billing-github-packages.txt` | 取页 10:59:46Z | https://docs.github.com/en/billing/concepts/product-billing/github-packages | `d2-github-docs/billing-github-packages.html` | `f281a6b5c3e2262072908ff50c11eabcd60a125c5d6fa421003d6b133654aef8` |
| `gh-cache` | 官方（GitHub 文档） | Dependency caching；渲染 `d2-dependency-caching.txt` | 取页 10:59:46Z | https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching | `d2-github-docs/dependency-caching.html` | `6b3c00f515de3f4ce6c2b72fe119d4705137191fc939c5092903220b3f778b01` |
| `docker-limits` | 官方（Docker 的 Docker Hub 文档） | Docker Hub usage and limits；渲染 `docker-docs-docker-hub-usage.txt` | 取页 10:59:15Z | https://docs.docker.com/docker-hub/usage/ | `docker-docs/docker-hub-usage.html` | `e2b1a59794d68e0e8ea9aaf6be89ea7f3fd9b7c6ee88f3429db1e907794c2834` |
| `appimage-fuse` | AppImage 项目文档（不是各工具开发者的资料） | Troubleshooting: FUSE；渲染 `d2-appimage-fuse.txt` | 取页 11:05:06Z | https://docs.appimage.org/user-guide/troubleshooting/fuse.html | `d2-appimage-docs/fuse.html` | `be4c9c7a03dd1f8a082c557e1c2d3cb78d45d5750944ecbc7abeede42ba974ff` |
| `fp-cmd` | 官方（Flatpak 文档） | Flatpak Command Reference；渲染 `flatpak-command-reference.txt` | latest；取页 09:54:11Z | https://docs.flatpak.org/en/latest/flatpak-command-reference.html | `flatpak-docs/flatpak-command-reference.html` | `26b2cc3d331b55ecb12b0a53dee01388d9f2f0f9075902564a785b418f4d977e` |
| `dl-head` | 官方下载地址的响应头（只存 HEAD，不下载安装包） | KiCad 10.0.8 dmg、FreeCAD 1.1.4 dmg 与 AppImage、OpenSCAD 2021.01 与 RC0 dmg：未登录请求得 200 | 取页 11:00:27Z–11:00:29Z | 见各文件 | `d2-head-checks/kicad-10.0.8-dmg-github-mirror.txt`、`freecad-1.1.4-macos-arm64-dmg.txt`、`freecad-1.1.4-linux-aarch64-appimage.txt`、`openscad-2021.01-dmg-github.txt`、`openscad-2026.11-RC0-dmg.txt` | `5b43745e5b8ef1fdb8357b9e9f844da3a39fb69c8a1083909363bb0654ef884a`；`e37e5aa02700f06514ad1a75e1b10e55384cc5653662a28027f70c71cbc8b3f1`；`2c77e7b27814992237982fdd191cd0675d8af6ac13c7a5848d212c1da79cc318`；`81cc6a488465c06fa6079d4d44a39d5f332a92bda4057e09b7f9459ddbe9125c`；`d03c7840d47dfd9936eb632f79e0ee6e8c291ddaca61621f6794d35fee647126` |

### 本仓库与 kyto 的记录

| 记录 | 位置 | 用途 |
| --- | --- | --- |
| casxi-build@bb4fb9b | `casxi-build@bb4fb9bb:plans/kyto-0.1.md:45–46`、`:49`、`:124`；`casxi-build@bb4fb9bb:plans/kyto.md:18`、`:20`、`:147`、`:165–166`、`:183–184` | 共用判据与任务行；许可路径、CI、CAD 脚本语言与大文件规则随本任务的 ADR、护栏 4、评审分级 |
| casxi-build@bb4fb9b | `koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:101`；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:152`、`:155`、`:212`、`:291`；`koine@ddd65546:docs/decisions/0031-kyma-kyto-hardware-line.md:193`；`casxi-build@bb4fb9bb:docs/architecture/interfaces.md:72` | 背景与推荐默认的输入（决策 14、19、20、37，DB46，复核条件，L1） |
| casxi-build@bb4fb9b | `casxi-build@bb4fb9bb:docs/research/kyto-target/n-enclosure-assembly.md:211`、`:261` | 大文件规则的输入（参照体与第三方模型，研究的推荐） |
| casxi-build@bb4fb9b | `progress/history/kyto/2026-11-15-m00-t00-start.md`；`progress/data/kyto-0.1/m00-t00-*.tsv` | 开工记录与冻结的读法、参数、出处与文档位置 |
| kyto@f447c36 | `kyto@f447c36:CONTRIBUTING.md:125–128`、`:130–161`（其中 `:149–153` 为生成文件）、`:495–502`；`kyto@f447c36:AGENTS.md:105–106`；`docs/scope.md:185–189`；`.github/workflows/check.yml:28–29` | 首个设计文件随附工具检查、Design files 一节、许可路径、不经授权不建远端与 release、大文件的开放问题、CI 只装 Rust 工具链 |
| 项目组工件目录 | `kyto/0.1-line/decisions.md:211`、`:217–219` | 负责人第 27 批（开工）与第 28 批（只用出处、三个组合以 KiCad 为 PCB 工具、会话合并） |

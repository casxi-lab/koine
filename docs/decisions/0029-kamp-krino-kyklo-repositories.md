---
kind: adr
date: 2026-11-08
status: accepted
projects: [kamp, krino, kyklo]
relations:
  - {type: revises, adr: ADR-0017, part: "决策 4"}
  - {type: applies, adr: ADR-0017, part: "决策 3；决策 5"}
  - {type: supplements, adr: ADR-0018, part: "决策 8"}
---

# ADR-0029：kamp、krino、kyklo 建仓

- 日期：2026-11-08（America/Los_Angeles）；负责人的决定作于 2026-11-07 至 11-08。
- 编号：0029。起草时 0028 由 kalyx 0.2 实例化暂定使用，本 ADR 等 [ADR-0028](0028-kalyx-0.2-instantiation.md) 合入（PR #243）后合并。
- 状态：已采纳；仓库职责与创建状态以 [仓库地图](../governance/repositories.md) 为准，本地 checkout 以 [当前工作区](../../progress/WORKSPACE.md) 为准。建库、推送与设置回读见 [建仓记录](../../progress/history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md)。
- 后续变更：2026-12-23 [ADR-0116](0116-kamp-project.md)（kamp 立项）按负责人的决定（Q-N6）改变决策 4 中“CI 只用 GitHub 托管的 `ubuntu-24.04-arm` runner”一句对 kamp 的读法：必过的检查仍只有这一个作业，每版收尾另准由 kamp 的会话在 x86_64 的托管机上手动跑一次同样的检查，结果不同只记录、登记发现，不挡标签（ADR-0116 决策 9）。krino 与 kyklo 照原文。正文不改。 2026-12-23 [ADR-NNNN](NNNN-kyklo-project.md)（kyklo 立项）按负责人的决定（P-8，OD-Y04）改变决策 4 中同一句对 kyklo 的读法，前一条“krino 与 kyklo 照原文”中 kyklo 的一半由它取代：必过的检查仍只有这一个作业，每版收尾另准由 kyklo 的会话在 x86_64 的托管机上手动跑一次同样的检查，结果只作记录，与 Arm 上不同时登记发现，不挡标签（ADR-NNNN 决策 19）。krino 照原文。正文不改。
- 依据：负责人于 2026-11-07 决定为只登记的三个产品名建仓，原话是“剩下三个库我也要新建”；随后在会话中选定：三个仓库先为 private、之后再转公开，许可证 MIT；GitHub 描述用会话给出的一组；现在加 CI，照搬 kosmo 的检查入口，但 receipt 改用 `serde_json`。2026-11-08 负责人提供 casξ 标志系统页面（会话上传，不入库），要求 README 像 krepi、kosmo、kalyx 一样加 logo，并把页面所写的名称来源写进 README 与产品名表；同日确认建库、推送、Actions 设置与规则集的命令，含私有期间的 CI 计费。
- 关系：
  - 修订 [ADR-0017](0017-krepi-refoundation.md) 决策 4：kamp、krino、kyklo 不再只登记，在 `casxi-lab` 下建仓；候选仓库名 `casxi-plot`、`casxi-proof` 作废，kyklo 的仓库不再“未定”。
  - 把 ADR-0017 决策 3 的命名规则（`casxi-lab` 下的仓库以产品名命名）与决策 5 的新仓库文档要求用到这三个仓库，并把 [仓库地图](../governance/repositories.md) 中“kosmo 与 kalyx 在各自的工作开始之前建立……只限这两个仓库”的例外扩展到这三个仓库。
  - 补充 [ADR-0018](0018-krepi-0.1-plan-change.md) 决策 8：许可证与版权行沿用；可见性先为 private，转公开的做法见决策 3。
  - ADR-0017、ADR-0018 的正文不改。

## 背景

1. ADR-0017 决策 4 只登记了三个产品名，不建仓：绘图 kamp（候选 `casxi-plot`）、形式化工作台 krino（候选 `casxi-proof`）、动态几何 kyklo（仓库未定）。仓库地图的规则是实现仓库在对应工作实际启动时建立，不提前建立占位仓库；kosmo 与 kalyx 是 ADR-0017 批准的例外。
2. 三个产品的范围与边界已有记录：[产品能力目录](../product/capabilities.md) 的 CAP-04、CAP-05、CAP-21；绘图与动态几何只承担交互与渲染，可靠采样与精确几何的数学内核属于 kalyx（[ADR-0024](0024-kalyx-refoundation.md) 决策 19）；内核的规格与证明属于 krepi，不放进应用侧仓库（[仓库地图](../governance/repositories.md#系统仓库内的边界)）。
3. 三个产品都还没有开工的工作、计划或 Project。

## 决策

1. **建仓（修订 ADR-0017 决策 4）。** 在 `casxi-lab` 下建立 `kamp`（绘图）、`krino`（形式化工作台）与 `kyklo`（动态几何），仓库名就是产品名。这是对“不提前建立占位仓库”的例外，与 kosmo、kalyx 同类；规则对其他组件不变，Python 应用、`casxi-hardware` 与 `casxi-mechanical` 仍在工作启动时建仓，`casxi-lab` 下的仓库名届时按产品名规则确定。
2. **初始内容。** 照 kosmo 的结构，每个仓库有英文 `README.md`、`AGENTS.md`、`CONTRIBUTING.md`、`docs/scope.md`、`LICENSE`、`AUTHORS`、`.gitignore`、`.githooks/commit-msg`（Conventional Commits）与 `.github/assets/` 下的 logo，以及与 kosmo 相同的检查入口：`rust-toolchain.toml` 固定 1.99.0，`xtask/` 的 `cargo xtask check` 依次运行 fmt、clippy、test、docs、commits、workflows，`.github/workflows/check.yml` 在 `ubuntu-24.04-arm` 上对指向 `main` 的 PR 与 `main` 的推送运行它。
   - 与 kosmo 的检查入口只差一处：receipt 经 `serde_json`（`=1.0.154`，与 krepi 相同）写出，字段与取值不变，kosmo 与 kalyx 的 KD-27 在这三个仓库不存在。
   - logo 取自负责人提供的 casξ 标志系统页面：应用图标、浅色与深色背景的组合标志，与 krepi、kosmo、kalyx 的三个文件同源同格式。
   - README 从使用者角度写：产品是什么与名称来源、将来能做什么（每一条都能在本仓库找到出处）、当前状态（没有代码，不能构建或运行）、真实可执行的命令（只有 `cargo xtask check`）、文档入口、相关仓库与许可证。边界写进 README：kamp 与 kyklo 只承担交互与渲染，数学内核在 kalyx；krino 是应用侧工作台，在设备上编辑、编译、检查 Lean 证明，内核的规格与证明仍在 krepi。
   - 名称来源以标志系统页面为准：kamp 取自 καμπύλη（曲线），krino 取自 κρίνω（判断），kyklo 取自 κύκλος（圆），同样写进 [产品名表](../governance/repositories.md#产品名)。
   - 不写产品代码，不写产品的实现语言、日期或任何未记录的选择；三个仓库不提私有仓库，按 [krepi 交付计划](../../plans/krepi.md#项目边界) 的“文档语言与角度”一条执行。
3. **可见性与许可（补充 ADR-0018 决策 8）。** 三个仓库先为 private。许可证 MIT，版权行 `Copyright (c) 2026 The casξ Authors`，`AUTHORS` 与 krepi、kosmo、kalyx 相同。转公开须负责人另行授权（TS-11）；转公开时照 `krepi/0.1/F00/T07` 的做法：先对全部提交做暴露复核（作者与提交 trailer、私有仓库检索模式、内部路径与主机名、密钥扫描），转公开后启用 secret scanning 与 push protection，fork PR 的工作流审批设为 `all_external_contributors`，并回读。私有期间的推送同样逐提交做 0 命中检索，提交与合并用仓库内设置的 noreply 身份。
4. **CI 与仓库设置。** CI 只用 GitHub 托管的 `ubuntu-24.04-arm` runner。私有期间每次运行计入组织的 Actions 分钟额度，是 TS-11 所说的付费 CI，负责人已确认。`main` 上的检查首次通过后，建与 krepi、kosmo、kalyx 相同的仓库规则集：目标默认分支，active，bypass 为空，deletion、non_fast_forward 与 required_status_checks（`cargo xtask check`，integration 15368，strict）。默认 `GITHUB_TOKEN` 只读，工作流不能批准 PR。PR 在本机以 noreply 身份 `--no-ff` 合并。
5. **不随建仓创建的东西。** 不建 Project、计划、状态页、里程碑、任务或 Linear 卡，不加 submodule。三个仓库的工作启动时按 [跟踪约定](../governance/tracking.md) 另立项目。

## 未改变的事项

- [产品能力目录](../product/capabilities.md)、[接口清单](../architecture/interfaces.md) 的需求与接口不变；krepi 与 kalyx 的计划、推进队列与目标全集的范围不变，目标全集只改仓库名。
- krepi、kosmo、kalyx 的仓库、内容与设置不变。kosmo 的 `docs/scope.md` 仍写这三个组件 “without a repository yet”，并说绘图与几何构造由它们计算，由下一个改动 kosmo 文档的任务更正。
- 内核的规格、证明与证明门仍在 krepi。

## 后果与取舍

代价：三个仓库在没有代码时就要维护，README 与 `docs/scope.md` 须随本仓库的能力与接口变化而更新；私有期间的 CI 计入付费额度；这三个仓库的 receipt 与 kosmo、kalyx 不同，KD-27 修复之前两种写法并存。

收益：名称与仓库先定下，`casxi-plot`、`casxi-proof` 这类候选名不再出现在计划里；三个产品的边界从第一天起写在使用者能读到的地方；检查入口、CI 与 main 的规则集从初始提交起就有。

## 复核条件

- 三个仓库中任何一个的工作启动、另立项目时，复核其 README 与 `docs/scope.md` 是否仍与本仓库的能力、接口和边界一致。
- 转公开时。
- kosmo 与 kalyx 修复 KD-27 时，复核 kosmo、kalyx、kamp、krino、kyklo 的 xtask 是否重新对齐。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

建库、推送、CI 首次运行、规则集与设置回读见 [建仓记录](../../progress/history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md)。三个仓库只有初始文件，没有可构建或运行的产品代码。本 ADR 不授予任何 PASS，不改变任何已有验收结果。

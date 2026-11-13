---
kind: maintenance
date: 2026-11-08
artifacts: ["kamp@1d11cc0:README.md", "kamp@1d11cc0:AGENTS.md", "kamp@1d11cc0:CONTRIBUTING.md", "kamp@1d11cc0:docs/scope.md", "kamp@1d11cc0:LICENSE", "kamp@1d11cc0:AUTHORS", "kamp@1d11cc0:.gitignore", "kamp@1d11cc0:.cargo/config.toml", "kamp@1d11cc0:rust-toolchain.toml", "kamp@1d11cc0:.github/workflows/check.yml", "kamp@1d11cc0:xtask/", "kamp@1d11cc0:.githooks/commit-msg", "kamp@1d11cc0:.github/assets/icon.svg", "kamp@1d11cc0:.github/assets/logo.svg", "kamp@1d11cc0:.github/assets/logo-dark.svg", "krino@ccea756:README.md", "krino@ccea756:AGENTS.md", "krino@ccea756:CONTRIBUTING.md", "krino@ccea756:docs/scope.md", "krino@ccea756:LICENSE", "krino@ccea756:AUTHORS", "krino@ccea756:.gitignore", "krino@ccea756:.cargo/config.toml", "krino@ccea756:rust-toolchain.toml", "krino@ccea756:.github/workflows/check.yml", "krino@ccea756:xtask/", "krino@ccea756:.githooks/commit-msg", "krino@ccea756:.github/assets/icon.svg", "krino@ccea756:.github/assets/logo.svg", "krino@ccea756:.github/assets/logo-dark.svg", "kyklo@dca28ef:README.md", "kyklo@dca28ef:AGENTS.md", "kyklo@dca28ef:CONTRIBUTING.md", "kyklo@dca28ef:docs/scope.md", "kyklo@dca28ef:LICENSE", "kyklo@dca28ef:AUTHORS", "kyklo@dca28ef:.gitignore", "kyklo@dca28ef:.cargo/config.toml", "kyklo@dca28ef:rust-toolchain.toml", "kyklo@dca28ef:.github/workflows/check.yml", "kyklo@dca28ef:xtask/", "kyklo@dca28ef:.githooks/commit-msg", "kyklo@dca28ef:.github/assets/icon.svg", "kyklo@dca28ef:.github/assets/logo.svg", "kyklo@dca28ef:.github/assets/logo-dark.svg"]
adrs: [ADR-0029]
findings: [KD-42]
---

# 2026-11-08：kamp、krino、kyklo 建仓

- 日期/时区：2026-11-07 至 2026-11-08（America/Los_Angeles）；下文的 UTC 时间取自命令输出。
- 依据：[ADR-0029](../../../docs/decisions/0029-kamp-krino-kyklo-repositories.md)。不对应任何 krepi 或 kalyx 任务行，不计入任何任务的预算。
- 仓库/提交：`casxi-lab/kamp` `1d11cc06b483ef62100645ef4f1cac4d8d2f6f74`、`casxi-lab/krino` `ccea756e294b51dbb617c1840f27424befa951cb`、`casxi-lab/kyklo` `dca28ef1443381598384f4169e2d7f48455b8430`，各为 `main` 上唯一的根提交；casxi-build 分支 `docs/kamp-krino-kyklo-repositories`，起点 main@`21c0b81`。
- 执行：代理在负责人本机执行。建库、推送、Actions 设置与规则集都先列出命令，经负责人确认后才执行。原始输出在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-lab-apps/`（不入库）：`ops/` 为对外操作日志与 CI 收据，`precommit-check*/` 为提交前的完整检查，`understand/` 与 `build-results/` 为出处梳理与复核结果。
- 工作状态：COMPLETE（三个仓库已建立、推送并按下文设置）。

## 负责人的决定

| 日期 | 决定 |
| --- | --- |
| 2026-11-07 | “剩下三个库我也要新建”：kamp、krino、kyklo 在 `casxi-lab` 下建仓，仓库名为产品名 |
| 2026-11-07 | 先为 private，之后再转公开；许可证 MIT |
| 2026-11-07 | GitHub 描述用会话给出的一组（见下文回读） |
| 2026-11-07 | 现在加 CI，照搬 kosmo 的检查入口，receipt 改用 `serde_json` |
| 2026-11-08 | README 像 krepi、kosmo、kalyx 一样加 logo，logo 取自负责人提供的 casξ 标志系统页面 |
| 2026-11-08 | 名称来源写进 README 与 [产品名表](../../../docs/governance/repositories.md#产品名)：kamp 取自 καμπύλη（曲线），krino 取自 κρίνω（判断），kyklo 取自 κύκλος（圆），出处是同一页面 |
| 2026-11-08 | 确认建库、推送、Actions 设置与规则集的命令，含私有期间 CI 计入组织 Actions 额度（TS-11 所说的付费 CI） |
| 2026-11-08 | ADR 保持 0029；本仓库的记录先不提交、不开 PR，等 kalyx 0.2 实例化的 ADR-0028 合入 main 后再 rebase、运行 check-docs、提交并开 PR |
| 2026-11-08 | ADR-0028 经 PR #243 合入 main 后，合并 ADR-0029 |

## 前置核对

- 存储盘已挂载：`~/Documents/Repository` 指向 `/Volumes/Repository`。
- `gh` 账号 erthoaers 是 `casxi-lab` 的 admin（`user/memberships/orgs/casxi-lab`：`role: admin`，`state: active`）。
- 2026-11-08T08:23:43Z，`gh repo view casxi-lab/{kamp,krino,kyklo}` 三次都是 “Could not resolve to a Repository”，三个仓库都不存在。
- ADR 编号：main@`21c0b81` 上最大为 0027；未合并的远端分支、本机分支与 worktree 中没有 0028 及以上的 ADR，没有未关闭的 PR。kalyx 0.2 实例化会话在其交接记录中暂定使用 0028，故本次取 0029 并在 ADR 中写明暂定。`scripts/check-docs.py` 要求 ADR 编号从 0001 起连续，在 main@`21c0b81` 上用 0029 只有这一条不通过（“decision identities must be unique/contiguous”）；把同一内容临时改为 0028 时全部通过。负责人决定保持 0029，等 ADR-0028 合入后再提交（见上表）。ADR-0028 经 PR #243 合入（main@`b66e190`）后，本记录与 ADR-0029 移到该提交之上，0029 与发现登记中的 KD-42 都仍是空号。

## 初始内容

每个仓库 23 个文件：

- 英文 `README.md`、`AGENTS.md`、`CONTRIBUTING.md` 与 `docs/scope.md`。能力与边界的出处为 [产品能力目录](../../../docs/product/capabilities.md)（CAP-04、CAP-05、CAP-21 与四条整机流程）、[应用平台设计](../../../docs/architecture/application-platform.md)、[运行时集成](../../../docs/architecture/runtime-integration.md)、[CAS 与系统协同设计](../../../docs/architecture/cas-system-codesign.md)、[仓库地图](../../../docs/governance/repositories.md)、[ADR-0024](../../../docs/decisions/0024-kalyx-refoundation.md) 决策 19、[krepi 目标全集](../../../plans/krepi-target-scope.md) 与 [kalyx 目标全集](../../../plans/kalyx-target-scope.md)；`docs/research/cas-target/` 的候选研究只用于应用与 kalyx 之间的分工。
- `LICENSE`（MIT，`Copyright (c) 2026 The casξ Authors`）与 `AUTHORS`，取自 kosmo `e603a8b`，逐字节相同。
- `.gitignore`、`.cargo/config.toml`、`rust-toolchain.toml`（1.99.0）、`.github/workflows/check.yml` 与 `xtask/`，取自 kosmo `e603a8b`。改动只有：`xtask/Cargo.toml` 与 `xtask/src/main.rs` 中的产品名；`xtask/src/docs.rs` 一个测试夹具的 `alt` 改为中性的 `logo`；`xtask/src/receipt.rs` 改用 `serde_json` `=1.0.154`（`preserve_order`，无默认特性），字段、顺序与取值与 kosmo 相同，KD-27 在这三个仓库不存在。`xtask/Cargo.lock` 中 `serde_json` 及其依赖的版本与校验和与 krepi `xtask/Cargo.lock` 相同。
- `.githooks/commit-msg` 取自 kosmo，只把示例换成各产品的说明。
- `.github/assets/icon.svg`、`logo.svg`、`logo-dark.svg`：从负责人上传的 “casξ Logo System” 页面静态解包（不执行页面脚本），按 alt 文字取“应用图标”“组合标志，浅色背景”“组合标志，深色背景”，空元素改写为自闭合并补结尾换行。同一方法从该页面得到的 kosmo、krepi、kalyx 的九个文件与各仓 `origin/main` 的 `.github/assets/` 逐字节相同。九个新文件不含脚本、链接或外部引用。

## 提交前检查

| 检查 | kamp | krino | kyklo |
| --- | --- | --- | --- |
| 汉字、规划编号、私有仓库检索模式、“claude”、行尾空白 | 0（另有 SVG 路径数据 `M10` 的误报 3 处） | 0（`M12` 误报 3 处） | 0（`M36` 误报 3 处） |
| Markdown 相对链接与锚点 | 16 处全部可解析 | 13 处 | 13 处 |
| `git diff --cached --check` | 无输出 | 无输出 | 无输出 |
| 钩子拒绝 `Initialize the <repo> repository` | 退出码 1，未生成提交 | 同左 | 同左 |
| `cargo xtask check`（副本，`CHECK_BASE=HEAD`，经 `heavy.sh --short`） | 六步通过，64 个测试 | 同左 | 同左 |

- 完整检查在提交副本上运行，通过后才在正式仓库提交；正式提交的树哈希与副本相同。第一次运行让三个副本共用 `CARGO_TARGET_DIR`，krino 复用了以 kamp 路径编译的二进制而在 commits 步骤失败；改为各用自己的 target 目录后三者都通过。这是测试方法的问题，不是仓库内容的问题。
- 内容经两轮独立复核：起草后每个仓库由一名出处核对者与一名规则核对者复核并修订；提交后另由四名复核者（每仓一名、跨仓一名）复核。第二轮提出的 receipt 字段说明、`receipt.rs` 模块注释、现在时措辞、术语不一致等问题在推送前修正并重跑完整检查，再修订尚未推送的初始提交。钩子的长度计数问题未在本次修改，见下文“未决事项”。
- 推送前对每个提交的树与提交说明执行 [文档语言与角度](../../../plans/krepi.md#项目边界) 的检索，三个仓库都是 0 命中。提交作者与提交者均为 `Haitian Chen <16521919+erthoaers@users.noreply.github.com>`，提交说明为 `docs: initialize the <repo> repository`，不带 trailer。

## 建库与推送

- 2026-11-08T08:23:52Z，`gh repo create casxi-lab/<repo> --private --description …` 建立三个空仓库，没有添加 README、license 或 `.gitignore`；回读为 `PRIVATE`、`isEmpty: true`，远端 0 个 ref。
- 2026-11-08T08:24:10Z，`gh api -X PUT repos/casxi-lab/<repo>/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false`；回读为 `read`、`false`，`allowed_actions` 为 `all`。
- 2026-11-08T08:33:50Z，`git push -u origin main`，三次都输出 `[new branch]`。推送后的核对：

  ```text
  $ git ls-remote https://github.com/casxi-lab/kamp.git
  1d11cc06b483ef62100645ef4f1cac4d8d2f6f74	HEAD
  1d11cc06b483ef62100645ef4f1cac4d8d2f6f74	refs/heads/main
  $ git ls-remote https://github.com/casxi-lab/krino.git
  ccea756e294b51dbb617c1840f27424befa951cb	HEAD
  ccea756e294b51dbb617c1840f27424befa951cb	refs/heads/main
  $ git ls-remote https://github.com/casxi-lab/kyklo.git
  dca28ef1443381598384f4169e2d7f48455b8430	HEAD
  dca28ef1443381598384f4169e2d7f48455b8430	refs/heads/main
  ```

- 本机 clone 在 `~/Documents/Repository/projects/calculator/repos/` 下的 `kamp`、`krino`、`kyklo`，都设了 `core.hooksPath=.githooks` 与仓库内的 noreply 身份。

## CI 首次运行

推送触发的 `check` 工作流在 `main` 上都通过，收据由 `gh run download` 取回：

| 仓库 | run | 结论 | 作业时长 | 收据 |
| --- | --- | --- | --- | --- |
| kamp | 42463473855 | success | 08:34:02–08:34:24Z | `passed`，提交 `1d11cc0`，前后工作树干净；fmt、clippy、test、docs、commits、workflows 均 `passed` |
| krino | 42463476839 | success | 08:34:04–08:34:24Z | 同上，提交 `ccea756` |
| kyklo | 42463478721 | success | 08:34:06–08:34:25Z | 同上，提交 `dca28ef` |

三份收据的 `rustc` 为 `rustc 1.99.0 (b940084d7 2026-09-28)`，`ImageOS` 为 `ubuntu24-arm64`，`ImageVersion` 为 `20261101.172.1`，事件为 `push`。

## 规则集与设置回读

- 2026-11-08T08:34:50Z，在首次 CI 通过后建立规则集 `main`：kamp 26791822、krino 26791824、kyklo 26791825。回读内容与 kosmo 的规则集 26662734 逐字段相同：目标默认分支，`active`，bypass 为空；deletion、non_fast_forward 与 required_status_checks（`cargo xtask check`，integration 15368，strict，`do_not_enforce_on_create: false`）。
- 2026-11-08T08:34:59Z 回读：

  | 仓库 | 可见性 | 默认分支 | 描述 |
  | --- | --- | --- | --- |
  | kamp | private | main | The kamp plotting app of casξ: interactive 2D, 3D and differential-equation graphs, drawn from the kalyx math kernel |
  | krino | private | main | The krino formal workbench of casξ: edit, compile and check Lean proofs on the device |
  | kyklo | private | main | The kyklo dynamic geometry app of casξ: constructions, measurements, transformations and loci on the kalyx geometry kernel |

  三个仓库的其余设置与 krepi、kosmo、kalyx 相同：issues、projects、wiki 开启，discussions 关闭；merge、squash、rebase 合并都允许，auto-merge 与合并后删分支关闭，web 提交不要求 signoff。GitHub 识别的许可证为 `MIT`（`repos/casxi-lab/<repo>/license`）。
- 推迟到转公开时：secret scanning 与 push protection（回读均为 `disabled`；私有仓库启用需 Secret Protection 许可），以及 fork PR 工作流审批 `all_external_contributors`。顺序与 `krepi/0.1/F00/T07` 相同，见 ADR-0029 决策 3。

## 未决事项

- **提交钩子的长度计数（KD-42）。** 钩子用 `${#header}` 计长度，在 dash 或 C locale 下是字节数，`cargo xtask check` 的 commits 步骤按字符计。复现：`docs: ` 加 66 个 `ξ`（72 个字符、138 字节）在 `LC_ALL=C sh .githooks/commit-msg` 下被拒（“header is 138 characters”），在 UTF-8 locale 下通过；本仓库与 krepi、kosmo、kalyx 的钩子写法相同。登记在 [krepi 0.1 发现登记](../../projects/krepi-0.1.md#发现登记)。
- **kosmo 的文字过时。** kosmo `docs/scope.md`（`e603a8b`）写这三个组件 “planned components without a repository yet”，并说绘图与几何构造由它们计算，与 kalyx 承担数学内核的边界不一致；kosmo 的 README 相关仓库一节也没有列出它们。本次不改 kosmo，由下一个改动 kosmo 文档的任务更正（ADR-0029“未改变的事项”）。
- **kalyx 的 GitHub 描述。** `casxi-lab/kalyx` 的描述末尾多出 “  Resources”，像是粘贴残留；本次不改 kalyx。
- **候选研究中的旧名。** [图形与几何的候选研究](../../../docs/research/cas-target/q-graphics-geometry.md) 开头仍写 `casxi-plot` 是候选名、尚未建立；该文是带整理日期的研究快照，未改。

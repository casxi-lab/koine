---
kind: maintenance
date: 2026-11-08
artifacts: ["kyma@43d1d4b:README.md", "kyma@43d1d4b:AGENTS.md", "kyma@43d1d4b:CONTRIBUTING.md", "kyma@43d1d4b:docs/scope.md", "kyma@43d1d4b:AUTHORS", "kyma@43d1d4b:LICENSE-MIT", "kyma@43d1d4b:LICENSE-CERN-OHL-P-2.0", "kyma@43d1d4b:.gitignore", "kyma@43d1d4b:.cargo/config.toml", "kyma@43d1d4b:rust-toolchain.toml", "kyma@43d1d4b:.github/workflows/check.yml", "kyma@43d1d4b:.githooks/commit-msg", "kyma@43d1d4b:xtask/", "kyto@c2a2c7d:README.md", "kyto@c2a2c7d:AGENTS.md", "kyto@c2a2c7d:CONTRIBUTING.md", "kyto@c2a2c7d:docs/scope.md", "kyto@c2a2c7d:AUTHORS", "kyto@c2a2c7d:LICENSE-MIT", "kyto@c2a2c7d:LICENSE-CERN-OHL-P-2.0", "kyto@c2a2c7d:.gitignore", "kyto@c2a2c7d:.cargo/config.toml", "kyto@c2a2c7d:rust-toolchain.toml", "kyto@c2a2c7d:.github/workflows/check.yml", "kyto@c2a2c7d:.githooks/commit-msg", "kyto@c2a2c7d:xtask/"]
---

# 2026-11-08：kyma、kyto 建仓

- 日期/时区：2026-11-08（America/Los_Angeles）；下文的 UTC 时间取自命令输出。
- 依据：[ADR-0031](../../../docs/decisions/0031-kyma-kyto-hardware-line.md)，经 PR #256 合入 main@`8994d47`。不对应任何 kyma 或 kyto 任务行，不计入任何预算。
- 仓库/提交：`casxi-lab/kyma` `43d1d4b2a8a5cc62c2126774d39f67add40db3c1`、`casxi-lab/kyto` `c2a2c7d45454eebd01194f6ba502ec2a178a3a34`，各为 `main` 上唯一的根提交。
- 执行：代理在负责人本机执行。建库、推送、Actions 设置与规则集的命令先列出，经负责人确认后执行。原始输出在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/hardware-line-2026-11-08/`（不入库）：`ops/` 为对外操作日志与 CI 收据，`precommit/` 为提交前的完整检查，`cern-ohl/` 为许可文本的下载。
- 工作状态：COMPLETE（两仓已建立、推送并按下文设置）。

## 负责人的决定

| 决定 | 出处 |
| --- | --- |
| 两仓建在 `casxi-lab`，先为 private，之后另经授权转公开；ADR-0031 合入之后建仓 | ADR-0031 决策 1、3 |
| 按路径划分许可：`tools/`、`xtask/`、`.githooks/`、`.github/`、`.cargo/`、`rust-toolchain.toml` 为 MIT，其余为 CERN-OHL-P-2.0；许可文件为 `LICENSE-MIT` 与 `LICENSE-CERN-OHL-P-2.0` | ADR-0031 决策 3（决定 9） |
| 私有期间可写产品名，公开仓库不写两仓的链接与 `casxi-lab/` 路径；两仓之间也只写产品名 | ADR-0031 决策 3（决定 13） |
| GitHub 描述、初始提交不加 logo、私有期间的 CI 计入组织 Actions 额度（TS-11 所说的付费 CI）、规则集同 kamp | ADR-0031 决策 15（B35–B37） |
| 确认建库、推送、Actions 设置与规则集的命令 | 负责人 2026-11-08 在会话中确认 |

## 前置核对

- 存储盘已挂载；`gh` 账号 erthoaers 是 `casxi-lab` 的 admin。
- 2026-11-09T01:14:41Z，`gh repo view casxi-lab/{kyma,kyto}` 两次都是 “Could not resolve to a Repository”，两仓都不存在。
- 初始内容在 ADR-0031 合入之后组装，草稿已按合入的 ADR 核对（[立项记录](../kyma/2026-11-08-founding.md) 的草稿出处表）。

## 初始内容

每仓 21 个文件：

- 英文 `README.md`、`AGENTS.md`、`CONTRIBUTING.md` 与 `docs/scope.md`，出处见立项记录的草稿出处表；`AUTHORS`（与 kamp 只差开头的说明，指向两份许可文件）。
- `LICENSE-MIT`：与 kamp `1d11cc0` 的 `LICENSE` 逐字节相同。
- `LICENSE-CERN-OHL-P-2.0`：CERN 发布的原文，取自 OHWR（`https://ohwr.org/cern_ohl_p_v2.txt` 跳转到的 CERN OHL 项目文件），199 行，SHA-256 `6e471d647db50527d0c75ee5f1a55a74012ab177c73282bef0bdc7f6562b7ded`。SPDX 许可数据中的同名文本另有几处断行与措辞差异，以 CERN 原文为准。
- `.gitignore`、`.cargo/config.toml`、`rust-toolchain.toml`（1.99.0）、`.github/workflows/check.yml`、`.githooks/commit-msg` 与 `xtask/` 取自 kamp `1d11cc0`。改动只有：`xtask/Cargo.toml` 的 description 与第 10 行注释（“apart from the kyma design files.”，kyto 同改）；`xtask/src/main.rs` 文档注释中的产品名；钩子的四条示例换成各仓的说明。没有 `.github/assets/`。

## 提交前检查

| 检查 | kyma | kyto |
| --- | --- | --- |
| 汉字、规划编号、私有仓库检索模式、“claude”、行尾空白 | 0 | 0 |
| 对方仓库的 `casxi-lab/` 路径 | 0 | 0 |
| Markdown 相对链接与锚点 | 15 处全部可解析 | 15 处全部可解析 |
| `git diff --cached --check` | 无输出 | 无输出 |
| 钩子拒绝 `Initialize the <repo> repository` | 退出码 1，未生成提交 | 同左 |
| `cargo xtask check`（提交副本，`CHECK_BASE=HEAD`，经 `heavy.sh --short`，两仓各用自己的 target 目录） | 六步通过，64 个测试 | 同左 |

完整检查通过之后才在正式仓库提交，正式提交的树哈希与副本相同。推送前对每个提交的树与提交说明执行 [文档语言与角度](../../../plans/krepi.md#项目边界) 的检索，两仓都是 0 命中。提交作者与提交者均为 `Haitian Chen <16521919+erthoaers@users.noreply.github.com>`，提交说明为 `docs: initialize the <repo> repository`，不带 trailer。

## 建库与推送

- 2026-11-09T01:14:41Z 起，`gh repo create casxi-lab/<repo> --private --description …` 建立两个空仓库，没有添加 README、license 或 `.gitignore`；回读为 `PRIVATE`、`isEmpty: true`，远端 0 个 ref。描述：kyma “The kyma electrical design of casξ: screen, keyboard, power and carrier board for the Raspberry Pi 5”；kyto “The kyto structural design of casξ: enclosure, keycaps and key mechanism, assembly and fit tests”。
- `gh api -X PUT repos/casxi-lab/<repo>/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false`；回读为 `read`、`false`。
- 2026-11-09T01:15:01Z，`git push -u origin main`，两次都输出 `[new branch]`。推送后的核对：

  ```text
  $ git ls-remote https://github.com/casxi-lab/kyma.git
  43d1d4b2a8a5cc62c2126774d39f67add40db3c1	HEAD
  43d1d4b2a8a5cc62c2126774d39f67add40db3c1	refs/heads/main
  $ git ls-remote https://github.com/casxi-lab/kyto.git
  c2a2c7d45454eebd01194f6ba502ec2a178a3a34	HEAD
  c2a2c7d45454eebd01194f6ba502ec2a178a3a34	refs/heads/main
  ```

- 本机 clone 在 `~/Documents/Repository/projects/calculator/repos/` 下的 `kyma`、`kyto`，都设了 `core.hooksPath=.githooks` 与仓库内的 noreply 身份。

## CI 首次运行

| 仓库 | run | 结论 | 收据 |
| --- | --- | --- | --- |
| kyma | 42544562051 | success | `passed`，提交 `43d1d4b`，前后工作树干净；fmt、clippy、test、docs、commits、workflows 均 `passed` |
| kyto | 42544565881 | success | 同上，提交 `c2a2c7d` |

两份收据的 `rustc` 为 `rustc 1.99.0 (b940084d7 2026-09-28)`，`ImageOS` 为 `ubuntu24-arm64`，`ImageVersion` 为 `20261101.172.1`，事件为 `push`。

## 规则集与设置回读

- 2026-11-09T01:15:46Z，在首次 CI 通过后建立规则集 `main`：kyma 26821773、kyto 26821775。回读内容与 kamp 的规则集 26791822 逐字段相同：目标默认分支，`active`，bypass 为空；deletion、non_fast_forward 与 required_status_checks（`cargo xtask check`，integration 15368，strict）。
- 两仓回读：private，默认分支 `main`，描述如上；issues 与 wiki 开启，merge、squash、rebase 合并都允许，合并后删分支关闭，与 kamp 相同；Actions 默认 `GITHUB_TOKEN` 只读、工作流不能批准 PR。GitHub 识别的许可证为 `CERN-OHL-P-2.0`（`LICENSE-CERN-OHL-P-2.0`；只记录，ADR-0031 决策 15）。
- 推迟到转公开时：secret scanning 与 push protection（回读为 `disabled`），以及 fork PR 工作流审批，同 kamp、krino、kyklo。

## 未决事项

- 提交钩子按字节计标题长度的问题（KD-42）同样存在于两仓，与另外七个仓库一起修。
- logo：负责人提供标志后加入 `.github/assets/`（ADR-0031 决策 15）。

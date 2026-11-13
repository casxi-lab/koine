---
kind: maintenance
date: 2026-11-10
prs: ["kyto#2"]
merges: [kyto@5c3a799]
artifacts: ["kyto@5c3a799:README.md", "kyto@5c3a799:docs/scope.md", "kyto@5c3a799:AGENTS.md", "kyto@5c3a799:CONTRIBUTING.md"]
---

# 2026-11-10：kyto 文档并入电气与 HIL，kyma 归档

- 日期/时区：2026-11-10（America/Los_Angeles）；下文的 UTC 时间取自命令输出。
- 依据：[ADR-0036](../../../docs/decisions/0036-kyma-into-kyto-and-hil.md)（PR #295，合并提交 `6572deb`）决策 15 的第 1、2 步，各步由负责人逐步指示。不对应任何 kyma、kyto 或 krepi 任务行，不计入任何预算。
- 执行：代理在负责人本机执行。对外操作（kyto 的合并与推送、仓库描述、kyma 归档）先经负责人确认。
- 工作状态：COMPLETE（第 1、2 步）。第 3–5 步（重新实例化的计划变更、`krepi/0.1/F00/T04` 的计划变更、kyto 转公开）未开始。

## 负责人的决定

| 决定 | 出处 |
| --- | --- |
| 从第 1 步开始 | 负责人 2026-11-10 在会话中答“好的” |
| kyto 的 GitHub 描述现在改 | 负责人 2026-11-10 经提问选定 |
| 确认归档命令 `gh repo archive casxi-lab/kyma --yes` 与回读，现在归档 | 负责人 2026-11-10 经提问选定 |

## 第 1 步：kyto 的内容并入

- PR：`casxi-lab/kyto` #2（`docs: cover the electrical design and the HIL bench`），分支提交 `5e32a3a`，改 `README.md`、`docs/scope.md`、`AGENTS.md`、`CONTRIBUTING.md` 四个文件：kyto 改为描述 casξ 的全部硬件，吸收原 kyma 文档的电气部分（产品屏、键盘、电源、调试与扩展接口、承载板、BOM 与测量，以及相应的规则与待定问题），并按 ADR-0036 决策 4、10、11 加入 HIL 实验台（实验台工具、板型描述、运行计划与收据、自检、注入与采集、实验台硬件；工具用 Rust 放在 `tools/`，实验台硬件放在 `bench/`；实例配置不入库；写固件、EEPROM 与存储介质的操作默认关闭；判定、摘要核对与失败断电的规则要求需求、契约、负例与模糊测试）。所有部分的状态仍为 `planned`。kosmo 的描述按 ADR-0033 的定位改为桌面环境与应用框架。
- 检查：本机经 `heavy.sh --short` 运行 `cargo xtask check` 通过（xtask 64 个测试，docs、commits、workflows 三步通过），`git diff --check` 与 `git diff --cached --check` 无输出；评审按级 0（1 轮、1 个视角），自查改正了三处把计划写成现在时的句子。
- 推送前检索：对提交树与提交信息运行私有仓库检索模式，另加 `kt[e]ma` 与 `ky[m]a`（不区分大小写），都是 0 命中；kyto 文档不再写 kyma 的名称。
- CI：PR 的 `cargo xtask check` 通过（运行 42934861810）。
- 合并：在本机 kyto 主 checkout 以 noreply 身份 `--no-ff` 合并为 `5c3a799`，`git push origin main`（`af28bc5..5c3a799`）；GitHub 回读 PR #2 为 MERGED，合并提交 `5c3a799b5ee880e27a45c5f5f97fb36b9511ca42`；main 上的 CI 通过（运行 42934990044）。分支与 worktree 已删除。
- 仓库描述：`gh repo edit casxi-lab/kyto --description "The kyto hardware of casξ: electrical and structural design and the hardware-in-the-loop bench for the Raspberry Pi 5"`；回读为同一文字，可见性 PRIVATE。原描述是 “The kyto structural design of casξ: enclosure, keycaps and key mechanism, assembly and fit tests”。

## 第 2 步：kyma 归档

- 前置核对：`casxi-lab/kyma` main 为 `3dd6dd9ae864dc29a60f81ee7c6f2e952b8ad5d3`（初始提交 `43d1d4b` 与加标志的 PR #1），private，未归档，最后推送 2026-11-09T22:13:14Z；没有打开的 PR 与 issue。
- 命令：`gh repo archive casxi-lab/kyma --yes`。
- 回读（2026-11-11T00:57:48Z）：`isArchived` 为 true，可见性 PRIVATE，默认分支 `main`，main 仍为 `3dd6dd9`。仓库只读，没有删除；Git 历史没有导入 kyto（ADR-0036 决策 2）。
- 本机的 kyma 主 checkout（`/Users/erthoaers/Documents/Repository/projects/calculator/repos/kyma`）保留，停在 `3dd6dd9`，只作查阅。
- 仓库地图 kyma 一行的创建状态随本记录注明已归档；产品名表、职责与其他文件的改写在第 3 步。

## 未完成

- 第 3 步：重新实例化的计划变更（kyto 交付计划、0.1 阶段计划、目标全集与状态页，kyma 计划文件归档，仓库地图、接口清单、任务边界规则、krepi 计划页中 HIL 与 kyma 的措辞等），其中删去 kyto 0.1 状态的 OD-M01。
- 第 4 步：`krepi/0.1/F00/T04` 的 krepi 计划变更，经负责人批准；合入后删去 krepi 0.1 状态的 OD-K26。
- 第 5 步：kyto 转公开。

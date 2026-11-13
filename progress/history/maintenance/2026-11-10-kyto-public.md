---
kind: maintenance
date: 2026-11-10
---

# 2026-11-10：kyto 转公开

- 日期/时区：2026-11-10（America/Los_Angeles）；下文的 UTC 时间取自命令输出。
- 依据：[ADR-0036](../../../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 12 与决策 15 第 5 步，做法同 [ADR-0031](../../../docs/decisions/0031-kyma-kyto-hardware-line.md) 决策 3（即 ADR-0029 决策 3 与 `krepi/0.1/F00/T07` 的做法）；负责人 2026-11-10 决定第 5 步提前到第 4 步之前（[重新实例化记录](../kyto/2026-11-10-reinstantiation.md)）。不对应任何 kyto 或 krepi 任务行，不计入任何预算。
- 执行：代理在负责人本机执行。负责人 2026-11-10 指示开始（“可以开始”），并经提问决定暴露复核的处置、确认转公开的命令（原话在项目组工件目录 `kyto-merge-2026-11-10/decisions.md`，不入库）。
- 工作状态：COMPLETE（第 5 步）。第 4 步（`krepi/0.1/F00/T04` 的 krepi 计划变更）未开始。

## 负责人的决定

| 决定 | 出处 |
| --- | --- |
| 开始第 5 步 | 负责人 2026-11-10 在会话中答“可以开始” |
| 旧提交中的 kyma 命中：接受，不改写历史 | 负责人 2026-11-10 经提问选定 |
| 确认执行转公开、secret scanning 与 push protection、fork PR 工作流审批三条命令并回读 | 负责人 2026-11-10 经提问选定 |

## 暴露复核

复核范围是 `casxi-lab/kyto` 远端全部引用可达的提交：`refs/heads/main`（`5c3a799`）、`refs/pull/1/head`（`ace0207`）与 `refs/pull/2/head`（`5e32a3a`），共 5 个提交（`c2a2c7d`、`ace0207`、合并提交 `af28bc5`、`5e32a3a`、合并提交 `5c3a799`）。两个合并提交的树与各自第二父提交的树相同。

| 检查项 | 结果 |
| --- | --- |
| 作者与 trailer | 5 个提交的作者与提交者都是 `Haitian Chen <16521919+erthoaers@users.noreply.github.com>`；提交说明没有 trailer、会话 URL 或 Claude 字样 |
| 私有仓库检索模式（[krepi 交付计划](../../../plans/krepi.md#项目边界)“文档语言与角度”的现行模式），逐提交的树与提交说明 | `5e32a3a`、`5c3a799` 为 0；`c2a2c7d`、`ace0207`、`af28bc5` 的树各 22 行，都是 kyma：`AGENTS.md` 3、`CONTRIBUTING.md` 3、`README.md` 7、`docs/scope.md` 9；只写作当时的产品名（ADR-0031 决策 3 允许），没有链接与 `casxi-lab/` 路径；其他私有仓库名称 0 处；提交说明都是 0 |
| 内部路径、主机名、地址与邮箱 | 0 处；邮箱只有 `xtask` 测试与示例中的 `example.org` |
| gitleaks 8.30.1（`--log-opts=--all`，与 `krepi/0.1/F00/T07` 同一二进制） | 扫描 3 个非合并提交，没有发现 |
| PR #1、#2 的标题与正文 | 检索 0 命中；没有评论、行内评论与 review；仓库没有 issue |
| Actions 的 5 次运行（日志共 1573 行）与 5 份 `check-receipt` 制品 | 检索 0 命中；gitleaks 没有发现 |
| 仓库设置 | Actions 密钥、变量、环境、部署密钥与 webhook 都是 0；默认 `GITHUB_TOKEN` 为 `read`，工作流不能批准 PR；规则集 `main` 为 active；描述、主页与 topics 不含内部信息 |

处置：负责人接受 kyma 的命中，不改写历史。理由：这些行只把 kyma 当作当时的产品名写出，当时的规则允许；main 现在 0 命中；即使改写 main，`refs/pull/1/head`、`refs/pull/2/head` 仍可达旧提交（GitHub 不允许删除 PR），PR #2 的 diff 也会显示删去的同一些行；保留 main@`5c3a799` 使本仓库各记录中的引用不失效。

## 转公开与设置

| 时间（UTC） | 命令 | 回读 |
| --- | --- | --- |
| 2026-11-11T05:50:35Z | `gh repo edit casxi-lab/kyto --visibility public --accept-visibility-change-consequences` | `visibility: public`、`private: false`、默认分支 `main`，未归档 |
| 2026-11-11T05:50:43Z | `PATCH repos/casxi-lab/kyto`，`security_and_analysis` 的 `secret_scanning` 与 `secret_scanning_push_protection` 设为 `enabled` | 两项都为 `enabled` |
| 2026-11-11T05:50:43Z | `PUT repos/casxi-lab/kyto/actions/permissions/fork-pr-contributor-approval`，`approval_policy=all_external_contributors` | `all_external_contributors`，与 krepi 相同；组织 `casxi-lab` 的同项也是 `all_external_contributors` |

2026-11-11T05:51:12Z 的回读：许可证识别为 `CERN-OHL-P-2.0`；`allow_forking` 为 true；Actions 已启用，默认 `GITHUB_TOKEN` 为 `read`，工作流不能批准 PR；secret scanning 告警（含已关闭的）0 条；`git ls-remote` 只列出 `HEAD`、`refs/heads/main`（`5c3a799`）、`refs/pull/1/head` 与 `refs/pull/2/head`。

## 随之改写的说法

[仓库地图](../../../docs/governance/repositories.md) 的 kyto 一行与导言、[接口清单](../../../docs/architecture/interfaces.md) 的远程托管与许可一行、[kyto 交付计划](../../../plans/kyto.md) 的“仓库”与“公开仓库的写法”两条、[krepi 交付计划](../../../plans/krepi.md) “文档语言与角度”的尚未公开产品仓库名单（删去 kyto）与跨项目关系的 kyto 一条、[krepi 目标全集](../../../plans/krepi-target-scope.md) 跨项目条目导言、[当前工作区](../../WORKSPACE.md) 的 kyto 一行，以及 [kyto 0.1 状态](../../projects/kyto-0.1.md) 中“HIL 首版”的代码在转公开之后才推送的说明。

## 未做

- 第 4 步：`krepi/0.1/F00/T04` 的 krepi 计划变更，经负责人批准并先送 krepi 会话审；合入后删去 OD-K26。
- 没有改动 kyto 仓库的内容；kyto 的文档没有写可见性。

命令输出存档在项目组工件目录 `kyto-merge-2026-11-10/step5/`：`gitleaks-kyto.json`、`actions/`（运行日志与制品）、`visibility.txt`、`secret-scanning.txt`、`fork-pr.txt`、`readback.txt`。

---
kind: maintenance
date: 2026-12-10
resolves: [OD-D437]
---

# 2026-12-10：镜像工作流在 main 上按提交分组、不取消（OD-D437，DD-295）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D437（见[负责人的决定](#负责人的决定)）：开维护 PR，照 OD-D327 派，写作 1 + 复核 1；不对应任务行，不占活动位，不计入任何预算，检查与审查都过之后由项目会话合并；不写 ADR。先例：[OD-D413 的维护记录](2026-12-10-krino-colour.md)、[OD-D321、OD-D329 的维护记录](2026-12-08-reviews-and-deleted-paths.md)。
- 执行：作者代理 1 名，分支 `koine/maint-image-concurrency`，从 koine@`109434b5`（koine#1121 的合并，DD-295 已登记在 main 上）建，开 PR 之前变基到 koine@`a2fbb575`（koine#1120 的合并），状态页的两处冲突照编号两边各取，先用 Skill 工具调用 `koine-line` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-image-concurrency/`（不入库，下称工件目录）。

## 问题

- **DD-295**（[koine 0.3 状态](../../projects/koine-0.3.md#发现登记)，`koine/0.3/A04/T02` [关闭记录](../koine/2026-12-10-a04-t02-close.md#发现)登记）：共用判据 AT 末条写“到合并的提交与镜像摘要为止”（koine@109434b5:plans/koine-0.3.md:103）。镜像工作流的 `concurrency` 是 `group: image-${{ github.ref }}`、`cancel-in-progress: true`（koine@109434b5:.github/workflows/atlas-image.yml:19–21）：main 上的推送同在 `image-refs/heads/main` 一组，后来的合并取消前一个进行中的运行，也取代同组排队中的运行；两个触发它的 PR 先后在镜像跑完之前合并，前一个的合并提交就没有自己的镜像（koine@`f4eb150f`）。
- 作业 `check` 已是按 PR 号或提交分组、只在 PR 上取消（koine@109434b5:.github/workflows/check.yml:28–30）。镜像只以提交号作 tag（koine@109434b5:.github/workflows/atlas-image.yml:123–124），各提交的运行之间没有竞争。

## 负责人的决定

- **OD-D437**：koine#1121 合并（koine@`109434b5`）之后，项目会话“Koine 0.3 [3feee0]”以问题工具问两题（OD-D436、OD-D437），第 2 题 DD-295 由谁怎样处置。选项：(1)“维护 PR 照 check.yml 改分组”（推荐）：只改 `atlas-image.yml` 的 `concurrency` 两行与头注，main 上按提交分组、不取消，PR 上照旧取消；照 OD-D327 派写作 1 + 复核 1，不占活动位、不计预算；合并后回读第一次 main 运行，凭此关闭 DD-295；代价是连续合并时 main 上同时跑几次镜像构建，多用 runner 分钟，koine@`f4eb150f` 不补镜像。(2)“计划变更：AT 写明取含它的第一个镜像”：工作流不改，每份关闭记录都要找这个镜像。(3)“维持现状”：DD-295 留 OPEN，各关闭记录逐次说明。回答选 (1)；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d436.json`（第 2 题），SHA-256 `5ea4cc4516e16b62d877be0cb961b2c38b7e59ae901d202f59e9717903767516`，`answered_before` 2026-12-11T00:14:20Z；题面导言同目录 `questions-od-d436.md`，SHA-256 `a3b58a56a16e96a1cb2ac00d8551fa26033b97c57d9c62e4e50c139d90a66266`。第 1 题 OD-D436 由它自己的 PR 登记。

## 改法

- `.github/workflows/atlas-image.yml` 的 `concurrency` 照 `check.yml` 改：`group: image-${{ github.event.pull_request.number || github.sha }}`，`cancel-in-progress: ${{ github.event_name == 'pull_request' }}`。两个值与 `check.yml` 的只差前缀。
- 同文件头注加一句（英文，同该文件）：PR 的新 head 取消旧 head 的运行，main 上的运行按提交分组、不取消，后来的合并既不取消也不取代它，触发本工作流的每个合并提交都有自己的镜像。
- 作业、步骤、触发路径与权限不改：用 `atlas/` 锁定的 `yaml` 包解析改前改后两份文件，去掉 `concurrency` 之后其余相同（工件目录 `yaml-parse.txt`）。
- [koine 0.3 状态](../../projects/koine-0.3.md)：“已决定”按编号加 OD-D437 一行，记入本记录；DD-295 一行仍为 OPEN，“承接任务”仍为“—”（该列只写任务编号），照 [文档元数据](../../../docs/governance/metadata.md#计划与状态页的表)“承接任务列”一条的改归 (i) 在“建议归属”末尾加一句，写 OD-D437 与本记录。
- 别处不改：`atlas/README.md`、`atlas/deploy/README.md`、`docs/`、`plans/koine-0.3.md`、`CONTRIBUTING.md` 与 `atlas/tests/` 中没有讲这个工作流取消或并发的句子，也没有测试读它；部署事项第 1 项写“合并提交的镜像，由它的 `atlas-image.yml` 运行发布的摘要”（koine@109434b5:atlas/deploy/README.md:399–400），改后对每个触发它的合并提交都成立；共用判据 AT 不改。

### 三种事件的分组

| 事件 | 组 | 取消进行中的 | 结果 |
| --- | --- | --- | --- |
| 推送到 main | `image-<推送的提交>` | 否 | 每个合并提交自成一组，后来的合并在别的组，不取消也不取代它 |
| `pull_request` | `image-<PR 号>` | 是 | 同一 PR 的新 head 取消旧 head 的运行，同改前（改前为 `image-refs/pull/<PR 号>/merge`） |
| `workflow_dispatch` | `image-<所选分支的头提交>` | 否 | 在 main 的头上手动运行，与该提交的推送运行同组：不取消它，排队等它结束；同组再来一次时，排队中的那次被取代（每组至多一个运行中、一个排队中）。改前它与 main 的推送同组，会取消进行中的推送运行 |

组在整个仓库共用：前缀 `image-` 与 `check-` 不同，两个工作流互不影响；PR 号与 40 位提交号不会相同。代价照 OD-D437：连续合并时 main 上同时跑几次镜像构建，多用 runner 分钟；koine@`f4eb150f` 不补镜像。

## DD-295 的处置

本 PR 不把 DD-295 记 RESOLVED。本 PR 改了 `.github/workflows/atlas-image.yml`，它的合并提交在 main 上触发一次镜像运行。合并之后由项目会话回读这次运行：运行的提交是本 PR 的合并提交（读的是新的 `concurrency`），结论成功，“Publish the tested image and record its digest”一步写出镜像摘要。回读过了，照 [文档元数据](../../../docs/governance/metadata.md#历史记录) 表下“追加的一节”在本记录末尾加一节，`resolves` 末尾加 DD-295，状态页 DD-295 一行改 RESOLVED、移到“已处置”。

## 检查

在本分支的 head 上运行（第一个提交 koine@`4f013edc` 之后只改本记录），重任务经 `heavy.sh --short`，日志在工件目录：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck`、`native:build` | 通过 |
| 工作流的语法 | `actionlint` 本机没有，NOT RUN；`yaml` 包读出的 `concurrency` 两个值即上文所写 |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录与状态页没有诊断；OD-D437 的决定者为本记录，不带任务；DD-295 仍为 OPEN |
| `ci-extract`：克隆中以 main 的 koine@`a2fbb575` 为第一父合本分支 | 通过，warning 5 条与登记表相符 |
| merge-tree | 对 main 无冲突；对在途的 koine#1122 在状态页冲突，见 PR 正文 |

`atlas/` 的代码与测试不改，也没有测试读这个工作流，全量 vitest 不在本机跑。

## 审查

〔待派〕

## 告知

本 PR 改共享页面 `progress/projects/koine-0.3.md`（“已决定”加 OD-D437 一行，DD-295 一行的“建议归属”末尾加一句）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：各项目正在写的记录不受影响；合并之后 main 上的镜像运行不再互相取消，每个触发它的合并提交都有自己的镜像。

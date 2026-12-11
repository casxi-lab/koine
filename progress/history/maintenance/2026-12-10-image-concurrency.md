---
kind: maintenance
date: 2026-12-10
findings: [DD-299]
resolves: [OD-D437, DD-295]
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

本 PR 不把 DD-295 记 RESOLVED。本 PR 改了 `.github/workflows/atlas-image.yml`，它的合并提交在 main 上触发一次镜像运行。合并之后由项目会话以 GET 回读这次运行：`event` 为 `push`，`head_branch` 为 `main`，`head_sha` 为本 PR 的合并提交，`path` 为 `.github/workflows/atlas-image.yml`（push 运行用该提交上的工作流文件，即新的 `concurrency`），记下 `run_attempt`；作业 `image` 的“Check the publication inputs”与“Publish the tested image and record its digest”两步结论为 success，不是 skipped（发布输入缺失时后一步跳过，运行照样 success）；镜像摘要从该作业日志中 `<合并提交>: digest: sha256:<64 位十六进制>` 一行读（`actions/jobs/<作业号>/logs`；步骤摘要不能经 REST 读出）；注解中没有“Canceling since…”。运行失败或超时而重跑的，写明是第几次运行。回读过了，照 [文档元数据](../../../docs/governance/metadata.md#历史记录) 表下“追加的一节”在本记录末尾加一节，`resolves` 末尾加 DD-295，状态页 DD-295 一行改 RESOLVED、移到“已处置”。

## 检查

在 koine@`a0c14f07` 上运行（第一个提交 koine@`4f013edc` 之后只改本记录），重任务经 `heavy.sh --short`，日志在工件目录：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck`、`native:build` | 通过 |
| 工作流的语法 | `actionlint` 本机没有，NOT RUN；`yaml` 包读出的 `concurrency` 两个值即上文所写 |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录与状态页没有诊断；OD-D437 的决定者为本记录，不带任务；DD-295 仍为 OPEN |
| `ci-extract`：克隆中以 main 的 koine@`a2fbb575` 为第一父合本分支 | 通过，warning 5 条与登记表相符 |
| merge-tree | 对 main 无冲突；对在途的 koine#1122 在状态页冲突，见 PR 正文 |

`atlas/` 的代码与测试不改，也没有测试读这个工作流，全量 vitest 不在本机跑。

合入 main koine@`2030ed36`（koine#1122 的合并，状态页发现登记一处冲突照编号两边各取）并照复核改正之后，协调会话在 koine@`44dd2369` 上重跑 diff-check、typecheck、`--worktree` 数据包（error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录超过 8 KiB，报 `record-size`，为 info；DD-299 读作 OPEN）、merge-tree 与 `ci-extract`，都过（工件目录 `checks-coord/44dd2369/`）；其后只改本记录。

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`a0c14f07`，结论“改后可合并”：`concurrency` 的改法合 OD-D437，三种事件（含重跑与 fork 的 PR）的分组读对；中 1（作业 `image` 的 25 分钟时限余量约 200 s，超时的合并提交同样没有镜像），低 5；独立以 `yaml` 包比对改前改后两份文件（只有 `concurrency` 不同）、重做 `--worktree` 数据包与 merge-tree，都与本记录相符，无须负责人定。报告在工件目录 `reviewer/report.md`，SHA-256 `2eb25a52e286be41ca7545e20d2efb18636ef749c0cc3ccc855dbde10a44df52`。处置：中 1 登为 DD-299（见[发现](#发现)），不在本 PR 改；低 1–5 照改：低 1 把[检查](#检查)一节钉到 koine@`a0c14f07`，低 2 把写作者的两条观察写成[发现](#发现)一节的（低）行，低 3 与报告第 7 条补的回读各项写进 [DD-295 的处置](#dd-295-的处置)，低 4 改 PR 正文两处，低 5 在状态页 OD-D437 一行的代价补“多用 runner 分钟”。照 OD-D437 不另派核对。

## 发现

- DD-299（中）：作业 `image` 的时限是 25 分钟（koine@a0c14f07:.github/workflows/atlas-image.yml:30），vitest 在其中不分片（koine@a0c14f07:.github/workflows/atlas-image.yml:58–59）。main 上 koine@`f9a91fda`、`0cacad75`、`b0a5c84d`、`3fa244d3` 四次推送运行，该作业用时 1,256–1,342 s；本 PR 的运行 1,299 s，其中“Extractor and site unit tests”一步 1,174–1,203 s；余量约 160–240 s（工件目录 `reviewer/image-job-durations.txt`）。至今没有超时过，但超时的那次合并提交没有自己的镜像，与 DD-295 同一后果；ADR-0086 的复核条件只看作业 `check`，管不到它。它关工作流的配置，不只是文档措辞，照 TS-08 不属低级，为中。建议归属：项目会话问负责人：维护 PR 提高该作业的时限，或改镜像工作流中 vitest 的跑法；不是抽取器缺陷，不归预留行。本 PR 不改。
- （低）手动运行重发同一 tag：在 main 某提交上手动运行本工作流，会在该提交的推送运行之后再推一次 `$GITHUB_SHA` 这个 tag（koine@a0c14f07:.github/workflows/atlas-image.yml:126–127）。构建不是逐字节可复现的，tag 会改指新的摘要；推送运行的摘要仍在它的作业日志中，homelab 照摘要钉。改前在推送运行之后手动运行也是如此，本 PR 不改。
- （低）CONTRIBUTING“提交前检查”第 1 项（koine@a0c14f07:CONTRIBUTING.md:127）“改 `atlas/` 或它读的规则页、工作流时另运行……`npx vitest run`”有两种读法：`atlas/` 不读 `atlas-image.yml`（只在 koine@a0c14f07:atlas/ci/main.ts:2、koine@a0c14f07:atlas/extractor/sources/citations.ts:21 的注释中提到 `check.yml`），照“它读的”读不必跑，照“改工作流时”读要跑。本 PR 照前一种读，PR 上的 `check` 与本工作流都跑了全量 vitest。

## 告知

本 PR 改共享页面 `progress/projects/koine-0.3.md`（“已决定”加 OD-D437 一行，DD-295 一行的“建议归属”末尾加一句）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：各项目正在写的记录不受影响；合并之后 main 上的镜像运行不再互相取消，每个触发它的合并提交都有自己的镜像。

## 追加：DD-295 的回读（2026-12-10）

照上文 [DD-295 的处置](#dd-295-的处置)，koine#1123 合并（koine@`4c793c27`）之后，项目会话以 GET 回读了它在 main 上的镜像运行，各项都与该节所写相符：

- 运行 48691942919：`event` 为 `push`，`head_branch` 为 `main`，`head_sha` 为 `4c793c27a6ab834b600f70e9cddd3608d79126b0`（koine#1123 的合并提交），`path` 为 `.github/workflows/atlas-image.yml`，`run_attempt` 为 1（没有重跑）；结论 success，2026-12-11T01:39:40Z 起，01:58:12Z 止。
- 作业 `image`（149669311606，success，01:39:47Z–01:58:12Z）：“Check the publication inputs”与“Publish the tested image and record its digest”两步都是 success，不是 skipped。
- 作业日志第 12,180 行：`4c793c27a6ab834b600f70e9cddd3608d79126b0: digest: sha256:a5f7b6ca8308310ae04b63299c5f232fc35032bbb3de2a9930bafc2a5f6e0333`。
- 注解 0 条，作业日志中也没有“Canceling since”。
- 读数在项目组工件目录 `koine-03/maint-image-concurrency/readback-4c793c27/`，各原始文件列在其 `SHA256SUMS`（SHA-256 `da2f1d53477ec5d392237600c6db780de0c29b6749af9924c41e50e164f009f5`）。第一次取作业日志被 `gh` 拒绝（响应含终端转义序列，`job-image.refused.txt`），以 `--allow-escape-sequences` 重取；摘要 `readback.out` 的末四行（第 8–11 行：两行说明、摘要行与“Canceling since”的计数）由项目会话补写。

据此 DD-295 记 RESOLVED，YAML 头的 `resolves` 末尾加 DD-295；上文各节不改。本节由 OD-D443 的维护 PR 追加（[维护记录](2026-12-10-image-timeout.md)）。

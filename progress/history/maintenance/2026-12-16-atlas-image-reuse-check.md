---
kind: maintenance
date: 2026-12-16
resolves: [OD-D576]
---

# 2026-12-16：镜像工作流沿用工作流 `check` 的结果，PR 上只构建（OD-D576）

- 日期/时区：2026-12-16（America/Los_Angeles）。
- 依据：负责人 OD-D576（见[负责人的决定](#负责人的决定)）：镜像工作流 `.github/workflows/atlas-image.yml` 沿用工作流 `check` 的结果；第 3 题定以维护 PR 改、不新建任务行，所以不对应任务行、不占活动位、不计预算。不写 ADR：[ADR-0086](../../../docs/decisions/0086-koine-single-gate.md) 与 [ADR-0101](../../../docs/decisions/0101-koine-check-parallel-jobs.md) 都把 `atlas-image.yml` 列在“未改变的事项”；[ADR-0098](../../../docs/decisions/0098-koine-ledger-postgresql.md) 决策 6 只定它的台账测试用按摘要钉住的 PostgreSQL 17 service 容器，main 上照旧如此，PR 上不再跑台账测试、也不起容器；规则页没有写这个工作流跑什么，`CONTRIBUTING.md` 的描述句随本 PR 改。先例：同一工作流的 [OD-D437](2026-12-10-image-concurrency.md)、[OD-D443](2026-12-10-image-timeout.md) 两份维护记录，记录与代码同一个 PR 见 [OD-D522](2026-12-13-ledger-agent-halfopen-cli-edges.md)。
- 执行：写作者代理 1 名，分支 `koine/maint-atlas-image-reuse-check`，基点 koine@`c502876e`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-atlas-image-reuse-check/`（不入库，下称工件目录）。

## 问题

基点上，作业 `image` 在改到 `atlas/`、该工作流或 `docs/governance/metadata.md` 的 PR 与推送到 main 时，每次都先跑类型检查（两个 `tsc`，koine@c502876e:.github/workflows/atlas-image.yml:108–111，同 `check` 的 `npm run typecheck`，即 `tsc -b` 引用的两份配置）与不分片的全量 vitest（`:112–113`），这两项 `check` 在每个以 main 为目标、触发本工作流的 PR，合并队列与 main 上都跑（koine@c502876e:.github/workflows/check.yml:192–197、`:215–241`；koine#1308 拆分之后，这种 PR 改到 `progress/`、`plans/` 之外，范围为 `full`，照跑）；`atlas/deploy` 的测试两边也都跑，`check` 在 arm64、Python 3.14 上（`:48`、`:127–132`），本工作流在 amd64、镜像的 Python 3.13 上。

读数：koine#1308 上该工作流的运行，以 GET 读 `gh run list -R casxi-lab/koine --workflow atlas-image.yml` 与各运行的作业（工件目录 `readings/image-runs-1308.tsv`，SHA-256 `28388deaaad9327f437c441a216771436b3a723fb19ee2c0cc684c99d94b1767`；原始 JSON 与 `SHA256SUMS` 同目录）。成功的三次中作业 1,010 s、1,601 s、1,257 s，其中 vitest 一步 881 s、1,454 s、1,102 s，类型检查 5–8 s，两项占 88–91%；`atlas/deploy` 的测试 64–68 s，其余各步合计 124–149 s（含 deploy 测试）。另有 4 次因新的 head 被取消。1,601 s 那次离 35 分钟（2,100 s）的时限只余 499 s。

## 负责人的决定

- **OD-D576**，三份回答文件都在项目组工件目录 `doc-governance-2026-11-17/koine-03/`，本记录把它登进“已决定”：
  - `owner-answers-koine-20261216T1711Z.json`（SHA-256 `fcf646e6eff4404f6f0cdf3faa81b461b3cb889a212d2bfe8897658a1a9ab69d`，`answered_before` 2026-12-16T17:11:10Z）：负责人问该工作流是不是要重跑 vitest 与抽取器，听了项目会话的答复后在对话中定“沿用 check 的结果”。
  - `owner-answers-koine-20261216T1714Z.json`（SHA-256 `872123c35ec2bd42f92070b6745a14055482fef20fb88efc1a8ff4a6e622b7cc`，`answered_before` 2026-12-16T17:14:47Z），问题工具三题：第 1 题做法，自由作答“改为只构建不测”（推荐项“发布前等 check 通过”，另两项“改为 check 完成后触发”“并进 check.yml”），项目会话读作不跑 `check` 已跑的类型检查与全量 vitest、不等 `check`（OD-D461），main 上照旧构建、发布，冒烟测试算构建的一部分；第 2 题测试覆盖，选推荐项“保留 deploy 测试”（另一项“全部沿用”）；第 3 题归属，自由作答“只开维护 PR 修改不加新任务”（推荐项“0.3 新建 S 级任务”，另一项“留到 0.4”）。
  - `owner-answers-koine-20261216T1716Z.json`（SHA-256 `08c4f95579e6845d46169a1d338a3ae198d9bf5d8b2265d163b3639528000622`，`answered_before` 2026-12-16T17:16:58Z），第 4 题：负责人在对话中说“PR 上只构建不测吧还是”，读作 PR 上只构建、不跑任何测试，main 上 deploy 测试与冒烟测试照跑再发布。

## 改法

行号都取 koine@`c298504b`。

| 位置 | 改动 |
| --- | --- |
| `.github/workflows/atlas-image.yml` | 去掉 Typecheck 与 “Extractor and site unit tests” 两步。PR 上只跑 `npm ci`、`vite build` 与两条断言、`ledger:spec`、镜像构建：Python、驱动安装、PostgreSQL 的设置核对、deploy 测试与两项冒烟测试各加 `if: github.event_name != 'pull_request'`（koine@c298504b:.github/workflows/atlas-image.yml:82、`:86`、`:92`、`:115`、`:132`、`:170`），service 容器的 `image` 在 PR 上为空串（`:65`），空串的 service 不起。推送到 main 与 `workflow_dispatch` 照跑 deploy 测试（Python 3.13）、构建、两项冒烟测试，main 上发布。页首注释（`:3–27`）写沿用 `check` 的哪些测试与理由、PR 上只构建、main 上另跑的测试为何仍在这里，时限 35 分钟不改、改写理由；发布输入一步的注释随之改 |
| `atlas/deploy/README.md` | 文件表一行（`:30`）与 Image 一节（`:94–105`）：PR 上只构建，main 上另跑测试、冒烟与发布，类型检查与 vitest 沿用 `check` |
| `atlas/README.md` | “Rules for this directory”的 Checks 一条（`:31–36`）：原“the image workflow runs all of them”改为由 `check` 跑、镜像工作流只构建（main 上另跑 deploy 测试） |
| `CONTRIBUTING.md` | 第 9 行末句：`atlas/` 的测试在 `check` 中运行，镜像工作流沿用其结果、PR 上只构建 |
| `atlas/deploy/requirements.txt` | 注释（`:5–6`）：cp313 的 wheel 用于镜像与 main 上该工作流的测试 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”在 OD-D575 之后加 OD-D576 一行，记入本记录；别的行不改 |

不变的：触发条件与路径、并发分组、权限、发布身份与 homelab 侧、作业的 `if`、runner、时限与名称（`atlas/` 锁定的 `yaml` 包比对改前改后两份文件，只差上面的步与 `if`、`image`，工件目录 `yaml/yaml-compare.txt`）。`atlas/README.md` 的 Deployment 一节（koine@c502876e:atlas/README.md:3124）只说镜像由该工作流构建，koine@c502876e:.github/workflows/check.yml:16 说镜像的构建、冒烟与发布由它承担，都仍属实，不改。

## 检查

在本分支上运行（工作流与文档为 koine@`c298504b`，其上是记录与状态页的提交），重任务经 `heavy.sh --short`，日志在工件目录 `checks/`；填好本节之后在最终的提交上重做数据包与 `ci-extract`，结果相同。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 没有输出，退出 0 |
| 工作流 YAML | `yaml` 包读改前改后两份，错误、警告都为 0，差异只有[改法](#改法)所列（工件目录 `yaml/yaml-compare.txt`）；actionlint 本机没有，不装，NOT RUN。空串的 `image` 不起 service、`github` 可用于 `services`，照 GitHub 的工作流语法与上下文表 |
| 工作流结构核对 | 不适用：现行没有读 `atlas-image.yml` 的核对（koine#1308 的 `atlas/ci/workflow.ts` 只读 `check.yml`）；`check.yml` 不改 |
| `--worktree` 数据包 | error 0；warning 只有已登记的 `search-budget`（MD-40）；`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；状态页与 OD-D576 没有诊断，本记录只有 `record-size`（info，超过 8 KiB：三份回答文件的出处与 PR、main 两种事件的改法照写）；OD-D576 为 decided、决定者为本记录、不带任务 |
| `ci-extract`，`--rev` 为模拟合并（第一父 origin/main koine@`c502876e`，树取 `git merge-tree --write-tree`，只写对象） | 抽取器退出 0；warning 6 条（5 条 `repo-missing`、1 条 `search-budget`）与 `extractor-warnings.tsv` 相符；台账引用无可判 |
| 读改动文件的单元测试 | `tests/stages/stages.test.ts`（读状态页）93 例都过；`agent-socket`、`cwd-helper` 两个测试中读 `deploy/README.md` 的一例各过 |
| merge-tree | 对 origin/main（koine@`c502876e`；其后合入的 koine#1313 只改 kosmo 的页）、koine#1308、koine#1315、koine#1316 都干净 |

`atlas/` 的代码与测试不改，全量 vitest 与 deploy 测试不在本机跑，以 PR 上的 `check` 为准；本 PR 自己的镜像运行只构建。

## 审查

复核 1（未参与编写，所看 head koine@`506a367d`）：可合并，高 0、中 0、低 6，报告在工件目录 `rev1/report.md`（SHA-256 `488a997d27a8526f1c0204a9c262407074e476a969a7bd06403def39d18bb0b1`）。本 PR 自己的镜像运行 49873115925 证实：PR 上 PostgreSQL 容器没起（“empty image”），6 处 `if` 所盖各步为 skipped，构建各步 success，发布路径与 main、`workflow_dispatch` 上的步骤不变。六条低级意见都在 koine@`cba20e11` 中照改（本节的引文在 koine@`536bc031` 钉提交）：测试注释漏改一处（koine@506a367d:atlas/tests/ledger/rollback.test.ts:32–33）、“以 main 为目标的 PR”的限定（工作流页首与[问题](#问题)）、两份 ADR 的节名（“未改变的事项”）、改法表行号钉提交、在途 PR 的读数（检查表 merge-tree 一行）、AT 末条的后果与可选的手动运行（[后续](#后续)）。

核对 1（未参与编写、复核与改正，所看 head koine@`536bc031`）：通过，高 0、中 0、低 3，报告在工件目录 `ver1b/report.md`（SHA-256 `a4b3781017cb62eae76fdb4265ebfc77feef5c5df52bea4087324ed97a4c5258`）。改正提交 koine@`cba20e11` 与钉引文的 koine@`536bc031` 都与复核 1 的六条低级意见相符，工作流除页首注释外逐项相同。PR 上 `check` 的 run 49894409407 第 1 次在作业时限 20 分钟处取消、第 2 次因 Docker Hub 拒绝拉取 PostgreSQL 镜像而没起，都与本 PR 无关，第 3 次 success；镜像 run 49894409362 只构建，`e2e` run 49894409416 success。低 1（上段引文的行号）、低 2（上段“本节所在的提交”）在本节照改，低 3 在 PR 正文。

## 后续

- 本 PR 自己在 PR 上的那次镜像运行，就是“只构建”的实测（run 号与用时由项目会话写进 PR 正文）。
- main 上的测试、冒烟与发布由合并后 main 上第一次运行验证：该运行要发布成功，run 号与摘要由项目会话读后写进本记录追加的一节或交接说明。
- main 上的镜像运行失败时登发现；依赖该合并提交镜像摘要的判据（共用判据 AT 末条“任务到合并的提交与镜像摘要为止”）由项目会话届时处理。改 `atlas/deploy/` 的 PR 合并之前可在分支上手动运行本工作流（`workflow_dispatch`，不发布）先跑 main 上才跑的测试与冒烟。
- 时限 35 分钟是否下调，另问负责人。

## 告知

本 PR 改共享页面 `CONTRIBUTING.md`（第 9 行一句）与 [koine 0.3 状态](../../projects/koine-0.3.md)（“已决定”一行），不改其他项目的页与 `docs/governance/` 的规则页。照[交付计划](../../../plans/koine.md#任务行与执行)“共享页面的改动”，开 PR 时与进队之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：各项目正在写的记录不受影响；改到 `atlas/` 的 PR 上镜像工作流不再跑 vitest 与任何测试，只构建，用时变短。

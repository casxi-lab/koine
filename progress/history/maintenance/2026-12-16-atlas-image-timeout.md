---
kind: maintenance
date: 2026-12-16
resolves: [OD-D577]
---

# 2026-12-16：镜像作业 `image` 的时限由 35 分钟降为 10 分钟（OD-D577）

- 日期/时区：2026-12-16（America/Los_Angeles）。
- 依据：负责人 OD-D577（见[负责人的决定](#负责人的决定)），以维护 PR 改，照 OD-D576 第 3 题的先例不对应任务行、不占活动位、不计预算；由来是 [OD-D576 的维护记录](2026-12-16-atlas-image-reuse-check.md#后续)写“时限 35 分钟是否下调，另问负责人”。不写 ADR：[ADR-0086](../../../docs/decisions/0086-koine-single-gate.md) 与 [ADR-0101](../../../docs/decisions/0101-koine-check-parallel-jobs.md) 都把 `atlas-image.yml` 列在“未改变的事项”，时限不是 ADR 的决策，这里只借 ADR-0101 决策 6 的取法。先例：[OD-D443 的维护记录](2026-12-10-image-timeout.md)（同一时限由 25 分钟提到 35 分钟）。
- 执行：写作者代理 1 名，分支 `koine/maint-atlas-image-timeout`，基点 koine@`2929b0e2`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-atlas-image-timeout/`（不入库，下称工件目录）。

## 问题

基点上作业 `image` 的时限是 35 分钟（koine@2929b0e2:.github/workflows/atlas-image.yml:48）；页首注释写它为不分片的全量 vitest 留余量（DD-299、OD-D443），而 koine#1314（OD-D576）之后类型检查与 vitest 已不在这里跑，下调另定（`:26–27`）。

读数（以 GET 读 `gh run view <run> --json jobs` 与 `--log`；工件目录 `readings/`，汇总表 `image-runs.tsv` 的 SHA-256 `072c90ebfa9f483b679f4ec27b0966dc69edac90b1eb6aefefdc9c1debca9295`）：koine#1314 合并之后 main 上头两次镜像运行

| 运行 | 提交 | 作业 | deploy 测试 | 镜像构建 | 两项冒烟 | 发布 | 发布的摘要 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 49923055300 | koine@`d5957935`（koine#1314 的合并） | 145 s（22:39:21–22:41:46Z） | 66 s | 11 s | 2 s、1 s | 8 s | `sha256:8643ebeb005ec1e4b75b0c640ef4155e07cfd0fffa9c36ddfa364637b41dc2a0` |
| 49923057480 | koine@`2929b0e2` | 147 s（22:39:21–22:41:48Z） | 64 s | 14 s | 2 s、1 s | 11 s | `sha256:6dbc23ea55b6b808b8ff016a4c16065bce08aa0a38704f449aee96a49ac08bea` |

两次都 success，日志与项目会话所存的两份逐字节相同（工件目录 `readings/log-<run>.txt`，SHA-256 见同目录 `SHA256SUMS`）。镜像构建都无缓存（每次新建 buildx 构建器、不设 `cache-from`，日志中没有 `CACHED` 层），11–14 s 即冷构建。参照：koine#1314 之前 main 上最后一次运行 49912074629（koine@`1467ed54`）1,422 s，除类型检查与 vitest 外 142 s，合 OD-D576 的记录所写 124–149 s；PR 上只构建的 49913542859（koine@`0a6fbd92`）54 s。koine#1308 上的 49921538244（koine@`86e6640e`）建于 koine#1314 合并之前、跑旧工作流，不作参照。

取法（OD-D577）：较长者 147 s × 1.5 = 220.5 s，向上取整到分钟为 4 分钟，不少于 10 分钟，取 10 分钟（600 s），对 147 s 余 453 s。乘 1.5 与向上取整同 ADR-0101 决策 6；下限 10 分钟出自 OD-D577 的题面（所选为“改为 10 分钟”），ADR-0101 决策 6 对 `check.yml` 各作业的下限为 5 分钟。

## 负责人的决定

- **OD-D577**：koine#1314 合并之后，项目会话“Koine 0.3 [32415f]”读了上面两次运行，以问题工具问一题：时限要不要改、怎么改。选推荐项“改为 10 分钟”：照 ADR-0101 决策 6 的取法，另开维护 PR 只改 `timeout-minutes` 一处，复核 1 + 核对 1；代价是多一轮 PR，无缓存的冷构建或镜像拉取变慢时余量比现在小（另两项为“改为 15 分钟”“维持 35 分钟”）。回答文件在项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261216T2245Z.json`，SHA-256 `af2bf582e6ed64be9ac264a34e89036f42137ba7e2ddcb8dd4bd5ae61b243687`，`answered_before` 2026-12-16T22:45:50Z。作业时限是仓库设置与长期上限，照[“登不登号”](../../../docs/governance/metadata.md#负责人的回答文件)一条登号；本记录把它登进“已决定”。

## 改法

| 位置 | 改动 |
| --- | --- |
| `.github/workflows/atlas-image.yml` | 作业 `image` 的 `timeout-minutes` 由 35 改 10（koine@3ca1a5b7:.github/workflows/atlas-image.yml:52）；页首讲时限的两行（koine@2929b0e2:.github/workflows/atlas-image.yml:26–27）改写为六行（koine@3ca1a5b7:.github/workflows/atlas-image.yml:26–31）：时限由 OD-D577 定，取法与读数如[问题](#问题)；原先 35 分钟为不分片的 vitest 留余量（DD-299、OD-D443），vitest 已不在这里跑 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”在 OD-D576 之后加 OD-D577 一行，记入本记录；别的行不改（OD-D443、OD-D576 与“已处置”中的 DD-299 照留） |

不变的：触发条件与路径、并发分组、权限、发布身份、各步与名称（见[检查](#检查)的 YAML 一行）。文档：以 `git grep -n -E 'atlas-image|timeout-minutes|35 (min|分钟)|time limit|时限'` 检索（`progress/history/`、`archive/` 除外），`atlas/deploy/README.md`、`atlas/README.md`、`CONTRIBUTING.md` 与 `check.yml`、`e2e.yml` 只讲这个工作流做什么，都没有写它的时限，不改。

## 检查

在本分支上运行，重任务经 `heavy.sh --short`，日志在工件目录 `checks/<head8>/`；本节填好后在最终的提交上重做数据包与 `ci-extract`，审查一节填一轮假定的审查后再做一次 `ci-extract`，结果相同。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 没有输出，退出 0 |
| 工作流 YAML | `atlas/` 锁定的 `yaml` 包 2.9.1 读改前改后两份，错误、警告都为 0，只差 `jobs.image.timeout-minutes`（35、10），文本差异另外只有注释（工件目录 `yaml/`）；actionlint 本机没有，不装，NOT RUN |
| 工作流结构核对 | 不适用：main 与 koine#1308 上都没有读 `atlas-image.yml` 的测试；`check.yml` 不改 |
| `--worktree` 数据包（先 `native:build`） | error 0、warning 0；`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录、状态页与 OD-D577 没有诊断；OD-D577 为 decided、决定者为本记录、不带任务 |
| `ci-extract`，`--rev` 为模拟合并（第一父 origin/main koine@`2929b0e2`，树取 `git merge-tree --write-tree`；只写对象，在自己的克隆中） | 抽取器退出 0；warning 5 条（都是 `repo-missing`）与 `extractor-warnings.tsv` 相符；台账引用无可判 |
| merge-tree | 对 origin/main（koine@`2929b0e2`）、koine#1308（koine@`2b4fe0f4`）、koine#1319（koine@`267077c9`）与 koine#1318（koine@`bc3c57a0`）都干净 |

`atlas/` 的代码与测试不改，全量 vitest 与 deploy 测试不在本机跑，以 PR 上的 `check` 为准；本 PR 自己的镜像运行只构建。

## 审查

复核 1（未参与编写，所看 head koine@`9e0f13a3`）：可合并，高 0、中 0、低 4，报告在工件目录 `rev1/report.md`（SHA-256 `0098786f70fa7f29f425cd7113a8ac27c329c8ef752e23aaf6677d1fed8b2d7c`）。工作流解析后与基点只差 `jobs.image.timeout-minutes`；以 GET 重读上表两次运行，用时、各步与摘要都相同，构建无缓存属实；10 分钟对 147 s 余 453 s，作业内的外部拉取合计约 45–60 s，Docker Hub 拒绝拉取是快速失败（当日一次 23 s）、不靠时限；merge-tree 对 main 与在途 PR 都干净。低 1（下限出自 OD-D577 的题面）、低 2（日志的位置）照改[问题](#问题)的末两段；低 3（抽取器把结论格中的 ADR 当决定者，即已登记的 DD-301）、低 4（在途 PR 的读数）改在 PR 正文。

核对 1（未参与编写与复核，所看 head koine@`3a7e71e2`）：通过，高 0、中 0、低 2（都改在 PR 正文），报告在工件目录 `ver1/report.md`（SHA-256 `fa25797730db1c4797e9691d879f71b697aa61fa5e132065988f720021eb71cd`）。改正只改本记录，两句与复核新句相同，“审查”一节与复核报告相符；工作流解析后与 main 只差 `jobs.image.timeout-minutes`；数据包与模拟合并上的 `ci-extract` 只多出本记录的 info `record-size`，OD-D577 的决定者只有本记录；merge-tree 对 main 与在途 PR 都干净。

## 后续

- 合并后 main 上第一次镜像运行要在 10 分钟内结束并发布成功；run 号、用时与摘要由项目会话读后写进续作文件或交接说明。
- 撞时限时（作业被取消，那次合并提交没有自己的镜像），照 OD-D577 另问负责人。

## 告知

本 PR 改共享页面 [koine 0.3 状态](../../projects/koine-0.3.md)（只加“已决定”一行），不改各项目的页与规则页；照[交付计划](../../../plans/koine.md#任务行与执行)“共享页面的改动”由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：镜像工作流的时限由 35 分钟降为 10 分钟，对各项目的写法没有影响。

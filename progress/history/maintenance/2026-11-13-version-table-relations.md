---
kind: maintenance
date: 2026-11-13
---

# 2026-11-13：版本表的“配对与外部前提”列

- 日期/时区：2026-11-13（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 13 的“版本表”一项（[krepi 交付计划](../../../plans/krepi.md) 的阶段表、[kalyx 交付计划](../../../plans/kalyx.md) 与 [kyto 交付计划](../../../plans/kyto.md) 的版本表加“配对与外部前提”一列，1 个 PR）与决策 15 的语法（[文档元数据](../../../docs/governance/metadata.md#计划与状态页的表)）；[kosmo 交付计划](../../../plans/kosmo.md#版本) 的同名列在同一 PR 中按语法核对。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/version-table-relations`（分支 `docs/version-table-relations`，基点 main@`75f4dcd`）中执行。每个子句都取自计划中已有的陈述，不新定关系；casxi-atlas（本地 main@`e573e7e`，只读，不改）的计划抽取器用来对照子句读出的边。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-13 批准合并 PR #361，待确认的各条都取推荐读法（所选“按推荐批准合并 (Recommended)”）；kosmo 一列不合语法的 5 处只列建议，本 PR 不改。
- 逐子句审阅表在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-versions/review.md`（不入库）：每个子句的出处（文件、行号与引文）、考虑过而没有写入的关系及理由、kosmo 一列的核对、casxi-atlas 读出的边在基点与本分支上的对比。

## 改动

| 文件 | 改动 |
| --- | --- |
| [krepi 交付计划](../../../plans/krepi.md) | 阶段表在“阶段门”与“计划与状态”之间加“配对与外部前提”一列 |
| [kalyx 交付计划](../../../plans/kalyx.md)、[kyto 交付计划](../../../plans/kyto.md) | 版本表在“内容”与“计划与状态”之间加同一列 |
| [文档元数据](../../../docs/governance/metadata.md) | 版本表一条加指向本记录的链接 |
| [文档元数据的维护记录](2026-11-12-document-metadata.md) | “未做”第一条加指向本记录的链接 |

三张表的其他列、kosmo 一列的各格、目标全集、阶段计划、状态页与检查脚本都不改；casxi-atlas 与各实现仓库都没有改动。

## 写入的子句

| 版本 | 配对与外部前提 | 出处 |
| --- | --- | --- |
| krepi 0.1 | 锁定 kalyx `v0.1.0`；锁定 kalyx `v0.3.0`；前提：kyto「HIL 首版」 | R02、R03 的锁定：krepi 交付计划的跨项目关系、kalyx 交付计划的“R02 锁定”“R03 锁定”、`krepi/0.1/F04/T07` 与 `krepi/0.1/F06/T01`；「HIL 首版」：krepi 0.1 阶段计划 F00 一节（`krepi/0.1/F00/T04` 的判据级跨项目前提，负责人 2026-11-10 决定）、kyto 目标全集的锚 H0、阶段门的 Pi 5 夜间 HIL 回归 |
| krepi 0.2 | 与 kosmo 0.4 配对；锁定不早于 kalyx `v0.3.0` 的标签；前提：kyto「HIL 输入注入与显示采集」 | kosmo 交付计划 0.4 一行；krepi 目标全集“0.2 前复核的已定输入”（负责人 2026-11-08）与路线图 R04；krepi 目标全集「R04 交互闭环」「设备权限、输入与显示」的前提、kyto 目标全集同名条目的前提一格、路线图 R04 |
| krepi 0.3 | 与 kosmo 0.5 配对；前提：kyto 0.3 的横握首版整机样机；前提：kyto「HIL 的 CM5 板型」的横握载板板型 | kosmo 交付计划 0.5 一行；阶段门、krepi 目标全集「整机验收」的前提与跨项目条目“R05 样机”“HIL 的 CM5 板型”、kyto 目标全集的锚 PROTO-B |
| krepi 0.4 | 与 kosmo 编程与证明版配对 | kosmo 交付计划编程与证明版一行、kosmo 目标全集分配规则第 6 条（B05） |
| krepi 0.5 | 与 kosmo 0.8 配对 | kosmo 交付计划 0.8 一行 |
| kalyx 0.7 | 与 kosmo 结构化数学版配对 | kosmo 交付计划结构化数学版一行、kosmo 目标全集分配规则第 6 条 |
| kyto 0.1 | krepi 0.1 期间 | kyto 目标全集版本结构的“在 krepi 与 kosmo 上的位置” |
| kyto 0.4 | krepi 0.3 期间；门在 krepi 0.3「整机验收」的横握首轮联测之后 | kyto 目标全集 0.4 的进入条件（与 krepi 0.3「整机验收」同期）、前提与退出门第 5 类（ADR-0041 决策 4） |

其余各行写“—”：kalyx 0.1–0.6、1.0 与 1.0 之后；kyto 0.2、0.3、0.5、1.0、1.1 与 1.0 之后。

## 写法

决策 15 只定了子句的形式。本 PR 照 kosmo 一列已有的写法采用下列读法，没有写进规则页（待确认第 8 条）：

- 配对两边都写；锁定写在锁定的一方；时间位置（“… 期间”）只写在被安放的版本，不在对方一侧反写。
- “前提：”只写计划明写为本版阶段门、进入条件或本版条目的前提、且没有写明未交付时移出本版或另写去向的关系；写明了回退、只写“宜在…之前”、只作比较输入或只是供给（本版交给对方的东西）的，不写，留在目标全集。回退只改开工条件的照写。同一项目较早的版本已写的前提，较晚的版本不重复。
- 任务、判据与提交不进本列（语法只允许版本、标签与目标全集条目）；任务级的跨项目前提以阶段计划的表为准。
- kosmo 的两个浮动版本照 ADR-0033 决策 6（B05）与 kyto 目标全集锚 KOP 的写法用主题名，不写暂记号。

考虑过而没有写入的关系在审阅表中逐条列出（26 行），主要是：krepi 0.2「CM5 板级支持」与产品屏、键盘一类有回退的条件输入；krepi 0.3 中已由横握样机概括的条目级前提；krepi 0.4 两个目标全集互为前提的「连接方式硬件」；kyto 各版的供给时点与浮动内容（采集盒）的前提；kalyx 各版没有写明 krepi 版本或条目的接口前提。

## kosmo 一列的核对

合语法：0.1 的“krepi 0.1 期间”，0.3 的“门在 kalyx `v0.3.0` 发布到 crates.io 之后”，0.4、0.5、编程与证明版、结构化数学版与 0.8 的配对。不合语法的 5 处都不是纯粹的形式改动（要在两种读法之间选，或改变含义），本 PR 不改，列给负责人（ADR-0042 决策 15）：

| 版本 | 子句 | 问题 | 推荐 |
| --- | --- | --- | --- |
| 0.1 | kalyx `v0.1.0` | 没有引出语 | “前提：kalyx `v0.1.0`”（kosmo 目标全集：主机期“只依赖……kalyx 的标签”）；另一读法“锁定 kalyx `v0.1.0`”（crates.io 上精确锁定的包） |
| 0.2、0.3 | krepi 0.1 后段 | “后段”不是引出语 | 规则页的语法加“… 后段”；或改为“krepi 0.1 期间”，失去“后段” |
| 0.2 | 不以 `krepi/0.1/F01/T04` 的 ADR 为实例化前提 | 否定，所指是任务的 ADR | 从本列删去，同一事实在 kosmo 目标全集 0.2 的前提与分配规则、ADR-0033 决策 9 |
| 1.0 | krepi 0.5 门前后 | “门前后”不是引出语 | 规则页的语法加“… 门前后”；改为“krepi 0.5 期间”会改变含义 |

## 待负责人确认

推荐项在前；按回答改写本分支之后再合并。

1. krepi 0.2 的“前提：kyto「HIL 输入注入与显示采集」”：保留（R04 的 System 侧收据要 Pi 5 的输入与呈现证据，两份目标全集都写它是前提）；或按“未交付时 Pi 5 部分另写去向”的回退删去。
2. krepi 0.3 的“前提：kyto「HIL 的 CM5 板型」的横握载板板型”：保留（回退只写开工条件，阶段门要求经登记的实验台）；或删去。
3. krepi 0.5 不写“锁定 kalyx `v1.0.0`”：只有 kalyx 目标全集写了，一处写“可以锁定”，一处写“锁定”，krepi 目标全集 0.5 没有写；或照 kalyx 一侧写入。
4. kyto 0.1 不写“kosmo 的主机期”（跨 kosmo 0.1–0.3 三个版本）；或改写为“kosmo 0.1 期间”。
5. kalyx 0.6 不写“IF-21 第 1–9 项已由 System 接受”（没有写明 krepi 的版本或条目）。
6. kyto 1.0 不写“门在 krepi 0.3「整机验收」之后”（横握门项 (3) 只要求整机验收中归因到硬件的发现都已处置，没有写明整机验收要先结束；0.4 已写首轮联测一条）。
7. kosmo 的浮动两版用主题名；或用暂记号“kosmo 0.6”“kosmo 0.7”（casxi-atlas 能直接读，但实例化次序改变时要同时改 krepi、kalyx 两页）。
8. 上述写法与 kosmo 一列的处理另用一个小 PR 写进文档元数据；或只留在本记录。

## casxi-atlas 的读取

审阅表目录中的 `parse.mts` 以 casxi-atlas 的 `parsePlans` 读本 worktree 的计划文件。基点上版本表给出 11 条跨项目边，都来自 kosmo 一列；本分支上为 28 条，kosmo 一列的 11 条不变，新加 17 条：13 条由子句直接读出（3 条配对、3 条锁定、5 条版本前提，其中 4 条指向目标全集条目，以及 2 条带 `during` 的时间位置），4 条是指向条目的版本前提汇总成的版本级边（krepi 0.1→kyto 0.1、krepi 0.2→kyto 0.1、krepi 0.3→kyto 0.2、kyto 0.4→krepi 0.3）。两条主题名的配对读不出，给出 info 诊断 `plan-relation-unparsed`，没有 warning 或 error。审阅表另列给 casxi-atlas 的 5 个读取问题（主题名的版本、条目上的时间位置、两边都写的配对、两处来源的锁定、条目取最早的版本）。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：CPython 3.14.8，PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=739`、`metadata=258`），没有警告；基点 main@`75f4dcd` 上为 `markdown=738`、`metadata=257`，同样没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 239 个测试 OK（槽 s1，2026-11-13T08:36:12Z UTC 起） |
| 反例：临时删去 kyto 0.4 一行的新格 | FAIL：`plans/kyto.md:87: table has 4 cells, expected 5`；恢复后与原文件逐字节相同（SHA-256 核对） |
| casxi-atlas 的 `parsePlans`（只读，见上节） | 新加的 15 个子句中 13 个读出边，2 个主题名的配对给出 info 诊断；没有 warning 或 error |

## 未做

- 合并：须负责人批准；合并之前变基到当时的 main、重跑检查，并按上列各条的回答改写。
- kosmo 一列的改写与写法写进规则页（待确认第 7、8 条与上表），等负责人决定。
- ADR-0042 决策 13 的登记表一项回填。

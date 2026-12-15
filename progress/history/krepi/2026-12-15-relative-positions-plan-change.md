---
kind: plan-change
date: 2026-12-15
baseline: [koine@2f52cc6e]
resolves: [OD-K84, OD-K85]
reviews: [{round: 1, role: review, commit: koine@4be74020, verdict: changes, sha256: 5ded454f469fe052ae3c2d9cbbb0647887a125cb1a6bcd04629d0aebecc835bc}, {round: 1, role: verify, commit: koine@d76ea2a0, verdict: pass, sha256: 9f1a8d0c800d528698e253c7eacc429c425880b39d3d87fddca123f648558665}]
---

# 计划变更记录：相对位置补为五个词（OD-D552）

- 日期/时区：2026-12-15（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06，OD-K85）。改两处所列的相对位置，与文档元数据三格的文法同写：
  - 代码页“[拆分的代码](../../../plans/krepi-target-codes.md#拆分的代码)”的导言一句；
  - 研究页“[部分与条目](../../../docs/research/krepi-target-foundations.md)”一条，代码页导言的同一说法。

  两处原来都写相对位置是“本版、先行、余部”。koine#1268（OD-D552，合入 `koine@b4c11d82`）在[文档元数据](../../../docs/governance/metadata.md)三格的文法中把 krepi 所挂条目的相对位置扩为五个（`koine@2f52cc6e:docs/governance/metadata.md:841`）：加“浮动”“待定”，两者是落点词，指该条目在条目表代码格中以同一落点词作段头的段。代码页“拆分的代码”中有 10 行 13 处照这两个词写（`koine/0.3/C00/T04` 批 4 照原词补了项目名，koine#1274 合入 `koine@7faf68d2`），导言却只列三个词。
- 只改说明，不改哪一行挂在哪里：代码页 10 行 13 处的写法与各部分的落点不变；krepi 的任务行、判据、推进队列与预算都不变。
- 登号：
  - OD-K85 是本变更的内容与批准。
  - 另登 OD-K84，即 `krepi-460`：批 3 候选表（`progress/data/koine-0.3/c00-t04-b3-candidates.tsv`，批 4 照它写入）第 33 行读作提及（见“依据”）。页面已由批 4 照候选写入，本 PR 不改那一格；照该回答文件的写法，随下一次 krepi 状态页的改动登入，先例是 OD-K82（`krepi-454`）。
- 预算：单独一个 koine PR，不计任何任务的预算（TS-03）。
- 依据：
  - 发现：前一份[计划变更](2026-12-14-sync-sentence-plan-change.md#发现)中一行（低）发现，去向是“批 3 合并之后、下一份改 krepi 代码页的改动，研究页一并”（`koine@2f52cc6e:progress/history/krepi/2026-12-14-sync-sentence-plan-change.md:76`）。代码页“拆分的代码”一节冻结到 `koine/0.3/C00/T04` 批 4 的合并告知（krepi 对批 4 开批前告知的回执，在项目组工件目录 `artifacts/krepi/notices/2026-12-15-reply-c00t04-b4-prestart.md`），又照 krepi 的窗口句（OD-K74 第 2 题）等到 koine#1273（2026-12-15T09:28:56Z 合入）的合并告知之后才开。那一行只写在已合并的记录中、没有进发现登记，由本变更了结，不另改状态页。
  - 负责人 `krepi-461` 第 1 题（选“现在做”，推荐项；未选：不派代理，我自己核；先不做）：只定本变更现在做与代理数，不登号。同一回答的第 2、3 题是周运行记录与 `krepi/0.1/V05/T00` 批 1 的时机，与本变更无关。
  - 负责人 `krepi-462`（选“批准并开 PR”，推荐项；未选：批准，但不加出处；先给我看改动再定）：照 TS-06 批准本变更。题中逐字写明代码页与研究页的定稿字句，并列出 OD-K85、OD-K84 与了结的那一行发现。计划变更的批准照“登不登号”一条登号，记为 OD-K85。合并的批准另问，不登号。
  - 负责人 `krepi-460`（选“读作提及，不加边”，推荐项；未选：读作前提，加 1 条边；先标待确认），登为 OD-K84：
    - 由来：`koine/0.3/C00/T04` 批 4 开批前，koine 0.3 请 krepi 逐行确认批 3 候选表其余 36 行。核对者把第 33 行标为待负责人定：目标全集 krepi 0.9「Linux 兼容」的前提格（`koine@2f52cc6e:plans/krepi-target-v0.9.md:52`，批 4 照候选补了项目名）中“原生层是否提供 AF_UNIX 与描述符传递由 0.1 的冻结清单定，提供时提供方随 krepi 0.7「原生 POSIX/GNU」，同本条目共用”看不出是依赖还是去处，两种写法差一条前提边。
    - 理由：这层依赖以冻结清单为条件，目标全集把同一需求的落点写作两处分落（`koine@2f52cc6e:plans/krepi-target-scope.md:467`）；0.7 在 0.9 之前，加不加边都不改先后。
    - 36 行的答复在项目组工件目录 `artifacts/krepi/notices/2026-12-15-reply-c00t04-b4-36rows.md`（SHA-256 `037be8ebf185ba36f828b03ea9e07d595dec1a4b8cd0c867b6636972c03fd237`）；批 4 照它写入，第 33 行的候选表 `confirmed_by` 引 `krepi-460`。
  - 回答文件在项目组工件目录 `artifacts/krepi/answers/`，不入库：
    - `owner-answers-krepi-460.json`（SHA-256 `26bcf48a4bd466b82fd0d14d9bafc37bec98a9aa399478fa5f38820b1afd6425`）；
    - `owner-answers-krepi-461.json`（`1df45328419646ddc5c07c9f79628b8b0de582c6d675725dc168a1c291286d01`）；
    - `owner-answers-krepi-462.json`（`eea17571b53e569d3b829d0ada456e9c9c587cb8dd80062fc4b4ee28de098270`）。
- 基线：`koine@2f52cc6e`。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [代码页](../../../plans/krepi-target-codes.md#拆分的代码)“拆分的代码”导言 | 部分名后括注它所挂的条目与相对条目归属版本的位置（本版、先行、余部）； | 部分名后括注它所挂的条目与相对条目归属版本的位置（本版、先行、余部、浮动、待定；“浮动”“待定”指该条目在条目表代码格中以同一落点词作段头的段，三格的文法“落点格”，OD-D552）； | OD-K85（`krepi-462`） |
| [研究页](../../../docs/research/krepi-target-foundations.md)“部分与条目”一条 | 并有相对条目归属版本的位置（本版、先行、余部），见代码目录页的“拆分的代码”。 | 并有相对条目归属版本的位置（本版、先行、余部、浮动、待定），见代码目录页的“拆分的代码”。 | 同上 |
| [状态页](../../projects/krepi-0.1.md#已决定) | — | 新登 OD-K85、OD-K84，记入本记录 | OD-K85；OD-K84 为 `krepi-460` |

两处的读法：
- 五个词与“浮动”“待定”的释义照文档元数据三格的文法取用（`koine@2f52cc6e:docs/governance/metadata.md:841`）。
- 释义只写在代码页：研究页那一条本来就指向代码页的“拆分的代码”，只补词。
- 两处都在原行内改，行数不变，引到这两行的行号不移。

不改的：
- 代码页“拆分的代码”中照“浮动”“待定”写的 10 行 13 处（OD-D551、OD-D552，批 4 已补项目名）。
- 目标全集 `koine@2f52cc6e:plans/krepi-target-scope.md:14` 的引用写法一句与 `:15` 的状态一句（批 4 已照征询第 16 条改）。

## 旧新对照

无。

## 发现

无新的发现。前一份记录中那一行（低）发现由本变更了结（见“依据”）。

## 核对

- 检查（日志在项目组工件目录 `artifacts/krepi/relpos-plan-change/`）：在改好的 worktree 上带 `--worktree` 重做数据包，抽取器以 0 退出，没有 `active-slot-mismatch`，活动位为 `krepi/0.1/F03/T04`、`krepi/0.1/V03/T01`、`krepi/0.1/V05/T00`；`ci-extract` 在以 main 为第一父的临时合并提交上以 0 退出。
- 护栏 9（[交付计划](../../../plans/krepi.md#护栏)）：只改文字，依赖图不变：抽取器报链深 11、跨里程碑移交 3、BLOCKED 0，与基线相同。
- 派生处：照 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐类看过。没有新增任务行，八类都不涉及；krepi 页面上列相对位置的只有本变更改的两处：`git grep` “本版、先行、余部”在基线上，krepi 的计划与文档页中只出这两行，其余出处是 koine 的规则页（已是五个词）、koine 0.3 的状态页、`atlas/` 的代码与测试夹具、koine 的提案、数据与记录，不属 krepi 页面。
- 审查：级 0（[交付计划](../../../plans/krepi.md#任务行与执行)“审查”一条），1 轮。第 1 轮强复核看 `koine@4be74020`：改后可合并，低 9，都采纳。
  - R1：OD-K84 的决定日期取 `krepi-460` 回答时刻的洛杉矶日期，写 2026-12-14。
  - R2：0.9 前提格的引文改钉基线 `koine@2f52cc6e`（`ae74e3ab` 上那一句还没有项目名）。
  - R3：统一写“批 3 候选表”，给出数据文件的路径。
  - R4：目标全集 `:14`、`:15` 钉提交。
  - R5：koine#1273 的时刻写作合入的时刻。
  - R6：其余出处加 koine 0.3 的状态页。
  - R7：护栏 9 补抽取器报出的三个数。
  - R8：新写的条目引用带项目名（ADR-0078 决策 14）。
  - R9（可选）：代码页的“浮动”“待定”加引号，写出文法的出处“落点格”。
  - 改正在 `koine@d76ea2a0`。第 1 轮轻确认看 `koine@d76ea2a0`：通过，R1–R9 都照改，代码页、“变更”表与 OD-K85 三处字句逐字相同，没有新发现。负责人的批准与检查结果在其后的提交中填入。
  - 报告存在项目组工件目录 `artifacts/krepi/relpos-plan-change/review/`：`rec-R1.md`，SHA-256 `5ded454f469fe052ae3c2d9cbbb0647887a125cb1a6bcd04629d0aebecc835bc`；`rec-V1.md`，SHA-256 `9f1a8d0c800d528698e253c7eacc429c425880b39d3d87fddca123f648558665`。

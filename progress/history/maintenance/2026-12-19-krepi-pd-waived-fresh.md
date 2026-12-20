---
kind: maintenance
date: 2026-12-19
resolves: [KD-189, OD-K94, OD-K95]
---

# 2026-12-19：有效豁免期间的每周 fresh 运行与金丝雀不另登记发现（krepi 的 KD-189，OD-K94、OD-K95）

- 日期/时区：2026-12-19（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-K94 与 OD-K95（见[负责人的决定](#负责人的决定)），落实 OD-K56 对 KD-189 的决定：在 krepi main 写入第一条豁免之前，由执行 krepi 线的会话以负责人批准的维护记录或计划变更，改写[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)（下称 PD）“金丝雀与校准”的处理一条（[krepi 0.1 状态](../../projects/krepi-0.1.md#已处置) 中 KD-189 一行）。不对应任务行，不占活动位，不计入任何预算（KD-189：写入豁免的任务不承担这项改动）。不写 ADR：只改 krepi 一条查看规则的处理，不增改种类、键、检查或测试。
- 执行：Krepi 0.1 项目会话写，复核 1 名（opus + xhigh）；分支 `docs/krepi-pd-waived-fresh`，基点 koine@`0ee988e4`，后合入 main koine@`ee971df3`（koine#1417）。原始输出在项目组工件目录 `artifacts/krepi/pd-waived-fresh/`（不入库）。

## 问题

- **fresh 运行。** PD 的处理一条要求“校准或 fresh 运行重跑后仍不是 VERIFIED 时，同样登记发现并写明修复归属”（koine@0ee988e4:docs/governance/proof-development.md:129）。而 krepi 的门对用了豁免的运行：
  - 合并通过，结论却是 `REJECTED`，不会是 `VERIFIED`（krepi@694dc76:docs/formal-verification.md:1594–1598、:1610–1616）；
  - `formal receipt` 至多称它 `WAIVED`，带 `--require-fresh` 时拒绝任何持有豁免的记录（同文件 :1630–1634、:1668–1672、:1675）。

  所以豁免有效期间，main 每周的 fresh 运行都不是 VERIFIED，照字面每周都要另登一条与承接者重复的发现。这种结论也不是可重跑的基础设施故障（koine@0ee988e4:docs/governance/proof-development.md:128）。
- **金丝雀（复核时查出）。** 目标的 part 不读豁免记录（krepi@694dc76:docs/formal-verification.md:1602–1604），金丝雀的结论取自各 part 的收据，不经合并（同文件 :703–709）。part 以 1 退出、留下 `REJECTED` 收据即判 `BROKEN`（:725）。被豁免的目标在窗口内每周都会这样判。分诊要拿同一 main 提交上 `formal receipt` 判为 `CURRENT` 的合并记录比对（krepi@694dc76:docs/formal-upgrade.md:165），而窗口内 main 的记录只能是 `WAIVED`，照字面分诊做不完。
- **时点。** krepi main 至今没有豁免（krepi@694dc76:verification/waivers.json 的 `waivers` 为空）。第一条将由 `krepi/0.1/F03/T01` 批 1（objects 源码 PR）写入，由同一任务的批 3（证明 PR）撤去，不转 `krepi/0.1/V00/T08`（koine@ee971df3:progress/history/krepi/2026-12-19-f03-t01-plan-change.md:36–43，第 1、3、4、6 点）。KD-189 的例句只说了已由 `krepi/0.1/V00/T08` 条目承接的豁免。

## 负责人的决定

本会话以问题工具先后问两题，回答都选推荐项；回答文件在项目组工件目录 `artifacts/krepi/answers/`（不入库），题面、选项与未选项见回答文件与状态页 OD-K94、OD-K95 两行。

- **OD-K94**（`owner-answers-krepi-525.json`，SHA-256 `ec610e9adf0261e0282fd904360076f27cc7b1f8b51e407095ab0ba13c14dd7c`，回答于 2026-12-20T03:47Z 之前，UTC）：“豁免期内记运行 ID、不另登记”。加一句，只因所用的有效豁免而不是 VERIFIED 时不重跑、不另登记，每周运行记录写运行 ID、所用豁免与承接者（`krepi/0.1/V00/T08` 条目，或写入豁免、以后续批撤去它的任务与批次）；豁免过期或承接者关闭时仍有豁免，照原句登记；本会话写，复核 1 名 opus xhigh，告知各项目后合并，不计任务预算。
- **OD-K95**（`owner-answers-krepi-526.json`，SHA-256 `d052915890b0507792a8ac0a5c1052f90307acfecb9f6f87e5ab0a1c64c83255`，回答于 2026-12-20T04:18Z 之前）：“同一维护 PR 一并写金丝雀”。处理一条再加一句，同一 main 提交没有 `CURRENT` 记录时以 `WAIVED` 记录比对，被有效豁免覆盖的单元不算破坏，每周运行记录写运行 ID、所用豁免与承接者，其余单元照常分诊；krepi `docs/formal-upgrade.md` 的字面登一条低级发现；不加代理，复核者核一次改动。

## 改动

| 位置 | 改动 |
| --- | --- |
| PD“金丝雀与校准”的处理一条 | 末尾加两句。第一句（OD-K94）：fresh 运行的记录只因有效的豁免而不是 VERIFIED 时（`formal merge` 通过，用了合并当日（UTC）有效的豁免，豁免之外没有失败或 `SCOPED` 的单元），不重跑，也不另登记发现；每周运行记录写运行 ID、所用的豁免与承接者（`krepi/0.1/V00/T08` 条目，或写入豁免、以后续批撤去它的任务与撤去它的批次）；豁免过期仍未撤去，或承接者关闭时豁免仍在，照前句登记。第二句（OD-K95）：豁免期间金丝雀判为 BROKEN 时，同一 main 提交上没有 `CURRENT` 的合并记录，以用了豁免而通过的合并记录代替比对；该记录所用、金丝雀运行当日（UTC）有效的豁免所覆盖的单元不算破坏，照上一句记，其余单元照分诊判。“有效”的口径同第一句，以运行当日判，不以查看当日判 |
| [krepi 0.1 状态](../../projects/krepi-0.1.md) | KD-189 改 RESOLVED，按编号移进“已处置”（KD-188 之后），“建议归属”末尾写处置；“已决定”加 OD-K95、OD-K94 |

第一句括注的三个条件照 krepi 门的说法写。`formal merge` 越过的只是合并当日有效豁免所覆盖的单元（krepi@694dc76:docs/formal-verification.md:1607–1616）。豁免不覆盖资格单元、`base`，也不覆盖 lane 的 `comparator/lane/<name>` 单元与 `leanchecker` 的重放。一个模块若只因导入了被豁免略去的模块而被基础轮次略去，其 `base/<theorem>` 为 `SCOPED`，同样不在豁免之内（同文件 :1616–1628）。这几类失败仍照处理一条原有的那句登记。

## 不改的

- **处理一条原有各句**，以及查看者、结论的来源、重跑三条：不变。豁免之外还有失败的运行，照原句登记。
- **豁免一条与常设重验一条**：不变。有豁免时结论仍是 REJECTED，豁免只放行合并；阶段关闭提交不得有有效豁免。
- **记录为 VERIFIED、只因持有豁免而被 `--require-fresh` 拒绝的运行**（豁免有效但没有用上）：结论取 `formal merge` 的记录，它是 VERIFIED，本来就不登记。
- **OD-K94 没有写到的两处**：承接者是 `krepi/0.1/V00/T08` 超出上限后新建的 S 级重验行时；“承接者关闭”对 `krepi/0.1/V00/T08` 的条目读作该条目处置。前一种遇到时照原句登记，或另问负责人。
- **被豁免目标在比对记录中为 VERIFIED 的单元**：豁免期内若在金丝雀中失败，照第二句不在本期记，由撤去豁免后的第一次金丝雀照常分诊（OD-K95 的字面；收窄要负责人另定）。
- **krepi 仓库**：`docs/formal-verification.md` 与 `docs/formal-upgrade.md` 不改，字面见下一节。
- **已合并的每周运行记录与门的检查**：不改。至今没有豁免；抽取器不读这一条的文字。

## 发现

- （低）krepi@694dc76:docs/formal-upgrade.md:165 的分诊只说比对 `formal receipt` 判为 `CURRENT` 的合并记录，没有写豁免期间。PD 新句以 `WAIVED` 的记录代替；由下一个改该页的 krepi 任务照 OD-K95 对齐。

## 检查

在 koine@`c1a5e01b` 上运行，重任务经 `heavy.sh --short`（工件目录 `sync-c1a5e01b1.log`、`ci-c1a5e01b1.log`）：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run sync -- --worktree ..` | error、warning、`active-slot-mismatch` 都为 0；本记录只有超过 8 KiB 的 info（9,228 B） |
| `ci-extract`：以 main 的 koine@`b9c3b69e` 为第一父合本分支的临时提交 | 通过，warning 与登记表相符，stale 0 |

本记录不属任何任务，切片不列它；状态页的 KD-189、OD-K94 与 OD-K95 三行链到它。

## 告知

PD 与 krepi 0.1 状态页都是共享页面。开 PR、进队前与合入后，各告知 krepi、kalyx、kosmo、kyto、krino 的项目会话一次（照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 中“共享页面的改动”一条）。影响只在 krepi 的每周运行记录，其余项目没有影响。

## 审查

- 复核 1（opus + xhigh）对 `37b2442f`：改后可合并，中 2、低 7。中-1（“告知”一节与 OD-K94 的措辞）与低-1–低-6 照改；中-2（金丝雀的同类问题）问负责人后照 OD-K95 改；低-7（体量）超 8 KiB 只是 TS-19 的 info。
- 同一复核者核改动，对 `8d3b881b`：改后可合并，中 1（第二句的有效日期以查看当日判会错拦按时撤去的豁免，改为金丝雀运行当日）、低 3，照改；低-1 写进“不改的”，低-3 压缩了“负责人的决定”。
- 报告在工件目录的 `review/report.md`（`5074ae97…`）与 `review/recheck.md`（`362f6a78…`）。

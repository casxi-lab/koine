---
kind: plan-change
date: 2026-12-23
baseline: [koine@30f66bf56]
adrs: [ADR-0117]
artifacts: [progress/data/krepi-0.1/plan-housekeeping-2026-12-23.tsv]
artifact_rows: {progress/data/krepi-0.1/plan-housekeeping-2026-12-23.tsv: 15}
artifact_sha256: {progress/data/krepi-0.1/plan-housekeeping-2026-12-23.tsv: "e5a11d80cf8b5fb05e3f76ec13fea136758b7e7edf30df5cb1316db75b90d398"}
resolves: [OD-K145, KD-417, KD-450, KD-451, KD-453]
reviews: [{round: 1, role: review, commit: koine@fdf4ed97, verdict: changes, sha256: "7aa14b85d08c54530d45e2b6e186bf306bffe4ca4e87df4934ea57109458da0b"}]
---

# 计划变更记录：A2 规格的审查加到两名审查者，加“负责人问题”一条，改正过时的几处

- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），由 krepi 的项目会话做，不属于某一个任务；按 TS-03 不计入任何任务预算。
- 依据：
  - KD-453：负责人回答 `krepi-611` 第 2 题（OD-K139，项目组工件目录 `artifacts/krepi/answers/owner-answers-krepi-611.json`，SHA-256 `b202170a4a3d8281ced56722dfb86eba59b2709b1aaba6ebb25ccedf5f9fb0b8`），条文见 [ADR-0117](../../../docs/decisions/0117-krepi-a2-spec-review.md)。
  - KD-451：现在的做法写进页面；条名与 [kalyx 交付计划](../../../plans/kalyx.md#精简规则) 相同。
  - KD-450：kamp 2026-12-23 立项（[ADR-0116](../../../docs/decisions/0116-kamp-project.md)）。
  - 批准：负责人 2026-12-23 回答 `krepi-617` 第 1 题（OD-K145，`artifacts/krepi/answers/owner-answers-krepi-617.json`，SHA-256 `3b0387eaf14dd7dd0972063f9c7309709de75073b67fb01416147c8ebef1d5d0`），选推荐项“批准，照这样合并”。题面写明哪些是他先前定的、哪些是写作者补的，条文在选项的预览里；A6（仓库现状）是事实更正，C2 的档位一句由现行规则推出，C1、C3 与 C4–C7 是随改，都没有逐处列给他看。
- 基线：koine@`30f66bf56`。

## 变更

逐处的原文、改后文字与依据在 [附表](../../data/krepi-0.1/plan-housekeeping-2026-12-23.tsv)，共 15 处（行号钉基线）。

| 发现 | 附表 | 位置 | 改什么 | 批准 |
| --- | --- | --- | --- | --- |
| KD-453 | C1–C3 | [krepi 交付计划](../../../plans/krepi.md#验证分级)“验证分级”两处、“陈述 PR 与证明 PR”一句 | 一名审查者改为两名；加对照表、改错试验、核登记的原文；负责人仍只抽查 | 人数、视角、换另一家、三样要求与只抽查：OD-K139；不设复核者、轮结论、确认者与三样的细目：OD-K145 |
| KD-453 | C4–C7 | [证明驱动开发规范](../../../docs/governance/proof-development.md#规格审查) 一条、0.6 一页一句、[规格审查模板](../../../templates/krepi-spec-review.md) 一句、ADR-0019 页首注记 | 随改。规范页改为“按各项目自己的规则”，不替 kalyx、kosmo 改人数 | 规则推出、事实更正或设计定，附表 `source` 一列逐处写明 |
| KD-451 | B1 | krepi 交付计划“任务行与执行” | 在“放行”之后加“负责人问题”一条 | OD-K145 |
| KD-450 | A1–A7 | [krepi 目标全集](../../../plans/krepi-target-scope.md#跨项目条目) 四行、0.2 与 0.8 两页各一处 | kamp 与 krino 已立项；三个仓库现在都私有 | 立项与计划的各处：OD-K145；A6 的仓库现状：事实更正 |

比发现点名的多改了 2 处，附表 `scope` 一列标“同类”：A5 与 A7，krino 已于 2026-12-08 立项，“六样组件”一行与 0.8 一页仍写没有计划。A6 中 krino 的半句也是加的。

## 不改的

- KD-417：不改字，随本记录关闭。0.1 各页写“目标全集 0.x「条目名」”的旧版本号，负责人已定不改、按条目名读（[ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md) 决策 20，D1、D3、B3-02），现在的归属查 [条目的去向](../../../plans/krepi-target-scope.md#条目的去向)；OD-K145 的预览也写明不动。0.1 的任务行、判据、分母、依赖、预算与推进队列都不变。
- kalyx 与 kosmo 的评审规则（`koine@30f66bf56:plans/kalyx.md:106`、`koine@30f66bf56:plans/kosmo.md:218`）由它们自己定。
- KD-348、KD-353 另作一次计划变更（OD-K143、OD-K144）。
- KD-458（2026-12-23 登记，建议与 KD-453 同批）不在本次：它要改 A3 也适用的审查规则，并给“主要”与“应改”定界线，都还没有问过负责人，另作一次计划变更；在那之前，审查任务书照 `krepi/0.1/V07/T00` 批 1 第 3 轮的经验写。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

- 附表 15 处由脚本在基线上逐处核过：每处原文在所写的那一行恰好出现一次。
- 八类派生处（[跟踪约定](../../../docs/governance/tracking.md#编号与变更)）：没有新增任务行，都不涉及。附表随 [数据目录](../../data/krepi-0.1/README.md) 加一行。
- 征询（送审之前，2026-12-23 答复）：
  - kosmo 的项目会话：对规范页的写法无异议，链到 [kosmo 的精简规则](../../../plans/kosmo.md#精简规则)。它那一行跟着改成两名，还是去掉“按 krepi 的”，由它问负责人，它自己开 PR。
  - kalyx 的项目会话：无异议，链到 [kalyx 的精简规则](../../../plans/kalyx.md#精简规则)。要不要跟着改，它另问负责人。
- 审查：草稿先经一名核对者与一名确认者；落稿之后核对者（强，独立）对 `fdf4ed97`：改后可合并，必改 1（A6 与 C2 的档位一句原先误写成 OD-K145 批准，已改归属），建议中审查模板漏确认者一处也改入；改动由会话照文字核过。报告在项目组工件目录 `artifacts/krepi/plan-housekeeping-2026-12-23/check/apply-check.md`。
- 告知：开 PR 时以 `shared-page` 告知 kalyx、kosmo、kyto、krino、kamp 与 koine 的项目会话；合并之后再告知一次（负责人在 OD-K145 的题中定的次序）。
- krepi 0.2 实例化快开始时，先告知 kamp 的项目会话（KD-450）。

---
kind: plan-change
date: 2026-12-13
baseline: [koine@e8fdeee3]
artifacts: [docs/proposals/kyto-prototype-budget.md]
resolves: [OD-M12]
reviews: [{round: 1, role: review, commit: koine@81228a24, verdict: changes, sha256: 5222fdbe74d664d859eea14e4d154b3a3dc6f5804082695a27e7a23115d7e33f}]
---

# kyto 计划变更：负责人自备 FDM 打印机型号更正为 BambuLab H3C（2026-12-13）

- 日期：2026-12-13（America/Los_Angeles）；负责人的更正与批准（第 191 批，`OD-M12`）作于同日。
- 性质：项目级 TS-06 计划变更（非 ADR；不修改任何任务行、判据、分母、预算、推进队列或 0.1 退出门，不触碰 `plans/kyto-target-scope.md` 三格表的文法结构，不授权任何采购，不授予任何 PASS；按 TS-03 不计入任何任务预算）。
- 依据：负责人于 2026-12-13 更正实际自备 FDM 打印设备型号为 **BambuLab H3C**（原 2026-11-11 [ADR-0041](../../../docs/decisions/0041-kyto-long-term-plan.md) 决策 14、26 误记为 `BambuLab H2C`）。经提问（第 191 批，1 题；原始回答存项目组工件目录 `kyto/0.1-line/owner-answers/owner-answers-kyto-191.json` 与 `decisions.md` 第 191 批，不入库），负责人选定“现在单开 1 个 TS-06 计划变更 PR，立即把 3 份活跃页改作 BambuLab H3C 并在 ADR-0041 页首加注记（需 1 个级 0 审查代理并经您批准后合并）”（非推荐项，推荐项为先记入工作态、等后续 D4 形态 ADR 或 0.2 实例化时一并更正），登为 `OD-M12`。
- 基线：`koine@e8fdeee3`（`koine#1245` 合入后 `main`）。

## 变更

| 位置（`koine@e8fdeee3`） | 原 | 新 | 批准 |
| --- | --- | --- | --- |
| `koine@e8fdeee3:plans/kyto.md:146` | 打印设备是负责人的 `BambuLab H2C`（FDM） | 打印设备是负责人的 `BambuLab H3C`（FDM） | 负责人第 191 批（`OD-M12`） |
| `koine@e8fdeee3:plans/kyto-target-scope.md:107`、`:109`、`:478`、`:1021`、`:1039` | 5 处正文与条目描述中的 `BambuLab H2C` | 5 处均更正为 `BambuLab H3C`（三格表落点格、前提格、状态格文法结构不变） | 负责人第 191 批（`OD-M12`） |
| `koine@e8fdeee3:docs/proposals/kyto-prototype-budget.md:30` | 负责人的 `BambuLab H2C`（FDM）打印试件与草模所用的耗材 | 负责人的 `BambuLab H3C`（FDM）打印试件与草模所用的耗材 | 负责人第 191 批（`OD-M12`） |
| `koine@e8fdeee3:docs/decisions/0041-kyto-long-term-plan.md:23` | 页首“后续变更”止于 `ADR-0079` 注记 | 末尾追加一句注记，说明决策 14、26 所记打印设备型号改读作 `BambuLab H3C`（ADR 正文保留历史、不改） | 负责人第 191 批（`OD-M12`） |
| `koine@e8fdeee3:progress/projects/kyto-0.1.md:77` | “已决定”子表止于 `OD-M11` | 新增 `OD-M12` 行并链接本计划变更记录 | 负责人第 191 批（`OD-M12`） |

## 历史快照与不动范围

- `docs/decisions/0041-kyto-long-term-plan.md` 正文、`progress/history/kyto/2026-11-11-long-term-plan.md` 与带日期的研究文档 `docs/research/kyto-target/`（及 `kyto-target-foundations.md`）按仓库不可变历史规则保留原文不改，均以 `ADR-0041` 页首注记与本变更记录的改读为准。
- `casxi-lab/kyto` 仓库经核对 0 处提及旧型号，无需改动。

## 旧新对照

无（未改变任何编号、未拆分或取消任务）。

## 核对与合并权限

- 本变更涉及 `plans/kyto.md`、`plans/kyto-target-scope.md`、`docs/decisions/0041-kyto-long-term-plan.md` 页首与 `progress/projects/kyto-0.1.md` 等共享页面，开 PR 时同步告知 `koine` 项目会话；不改任何任务行、依赖图或推进队列，护栏 9 与 `active-slot-mismatch` 均无变化。
- 本 PR 经 1 个级 0 独立审查代理审完并通过本机与托管 `atlas ci-extract`（`check`）后，按第 191 批约定**停在待合并状态，须经负责人明确批准后再入合并队列**。

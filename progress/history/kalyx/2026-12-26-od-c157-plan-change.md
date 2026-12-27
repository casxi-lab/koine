---
kind: plan-change
date: 2026-12-26
task: kalyx/0.3/V01/T03
baseline: [koine@b80b9b79c, kalyx@d92d905c4]
resolves: [OD-C157]
answers: [kalyx-20261227T0317Z]
reviews: [{round: 1, role: review, commit: koine@8df9b60c1, verdict: changes, sha256: "ac2238070f612028cbe70976fbfaa950632f1cab5e28f4ca5457e4e0b72087c2"}, {round: 1, role: verify, commit: koine@98873a292, verdict: pass, sha256: "33c55c76c4e38df1bb751577eb15d7c41bdbb1fe23dbaa7d6ee92b44b9a0acab"}]
---

# 计划变更记录：V01/T03 删旧的 PR 可以一并改项契约中讲陈述位置的几句（OD-C157）

- 日期/时区：2026-12-26（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：**OD-C157**，回答文件 `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261227T0317Z.json`（不入库），SHA-256 `1c18724d87511528d6411c82c581f7d3229a788530157d3f68b9b61f36022587` 的第 2 题：选推荐项“由删旧的 PR 一并改”，选项写明只限这几句、送审时单独列出、需求表与性质的名字不变、合并之前仍由负责人批准。
- 基线：见 YAML 头。

## 变更

| 位置（[0.3 阶段计划](../../../plans/kalyx-0.3.md)） | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| 共用判据 SP，讲删旧 PR 的一句 | 另只许改由此而来的三样：导入、命名空间（含 `open` 行）、旧文件头的说明 | 加第四样：项契约“Requirements and statements”一节的两处，即讲十二条性质放在哪份文件的一句，与讲新旧四条并存、还没有证完的一整段；送审时单独列出，需求表与性质名不变 | OD-C157 |
| 同一句 | — | 加“任务行 D4、D6 写明的改动照旧” | 设计定：照任务行原文，免得读成不许改 |
| 同一句的括注（写明哪些是设计定） | 限于这三样 | 前三样的限制 | 随第一行改：第四样的限定由 OD-C157 定 |

## 为什么

- 删旧以后，项契约“Requirements and statements”一节有两处变成不实（`kalyx@9c0843111` 的 `docs/components/terms/contract.md`，那时还没有合入）。一处说十二条性质都在 `Statements/Terms.lean`，那时有四条改在 `Statements/Terms/Constructors.lean`。另一处是一整段，讲旧的四条与新的四条并存、新的四条还没有证完。
- OD-C148 只许删旧的 PR 连带改三样，其中没有项契约。
- 没有选的做法：另开一个 PR 改。两个 PR 之间，main 上的契约有一段时间与规格不符，任务还要多用一个 PR。

## 不变的

判据、分母、PR 上限、完整门、依赖、推进队列与停止条件都不变。同一个 PR 照 D4 改写证明、照 D6 改 `docs/formal-verification.md`，本来就在任务行里，不受这一句限制。

## 旧新对照

无：没有新增、拆分、取消或改号，没有重开已勾选的判据。

## 核对

- 脚本 `artifacts/kalyx/0.3-line/od-c157-plan/plan-edit.py`：计划页改一行，两处原文各恰好出现一次，其余各行逐字未变。[OD-C148 的变更](2026-12-26-od-c148-plan-change.md)与[开工记录](2026-12-26-v01-t03-start.md)留有旧文字，以本记录为准。
- 审查：级 0，1 名没有参与编写的审查者看 1 轮，changes（必须改 1、建议 4），都已改：头部删去不该写的 `tasks`，写明项契约的两处，补上任务行 D4、D6 照旧，改正括注的出处。改正由同一名审查者复核，pass。报告在 `artifacts/kalyx/0.3-line/reviews/`。
- 没有编译 Lean，没有运行门。

---
kind: plan-change
date: 2026-12-23
tasks: [kalyx/0.3/F06/T00]
baseline: [koine@2dfbdb3c9, kalyx@92068d2cd]
reviews: []
resolves: [OD-C122]
---

# 计划变更记录：F06/T00 批 2 可以顺带删 `src/syntax/` 的一句注释（OD-C122）

- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：**OD-C122**，回答文件 `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261224T0600Z.json`（不入库），SHA-256 `e5c69df7ac9f246ca43e2b876d006253cd4182f4d9951405fb0654d8c4a0eda9`，选推荐项“准，第二批顺带删”。选项写明：PR 描述写明，这部分按最严的一级审；只此一次，另补一份小的计划变更。题稿 `artifacts/kalyx/0.3-f06-t00/questions/q-03.md`，SHA-256 `453ee13e9157a4827c62778cc9e562bea65e0a06b30a352221e717e4c7ada90e`。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [0.3 阶段计划](../../../plans/kalyx-0.3.md)的共用判据 L2 | 触及 `src/syntax/` 的改动独立一个 PR；例外只有“只删 `expect(dead_code)` 属性的改动随首个调用者”，与给 `kalyx/0.3/V02/T03` 的一次 | 另加一次例外，只给 `kalyx/0.3/F06/T00` 批 2 的 PR：随公开的解析入口删去 `src/syntax/calls.rs` 的一句注释，只删这一句、不改代码，与删属性的部分一起按级 2 审，PR 描述写明 | OD-C122 |

## 为什么改

- `kalyx@92068d2cd:src/syntax/calls.rs:26` 是公开类型 `UserCallTable` 的说明，写着“No public function reads an input with a table yet.”。批 2 公开带这张表的解析入口，这一句随之变假。
- 它与现有的例外情形相同：属性随首个调用者删，这一句随首个公开的入口删；先删或后删，都有一段时间与代码不符。
- 批 2 在 `src/syntax/` 之下除删 6 处属性外，只有这一句要动。

没有选的做法：另开一个级 2 的 PR 只删这一句。它完全照原来的规则，但要用掉这个任务 4 个 PR 中作缓冲的一个，多跑一次完整门，而且合入之前说明是错的。

## 不变的

- 共用判据 L2 的其余文字、适用的 20 行与评审级别；`src/syntax/` 之下的别的改动仍要独立成批。
- 任务行、判据的条数与分母、预算、依赖与推进队列；0.3 的任务 65 个、PR 上限 226 个、完整门 58 次。
- 说同一件事而不在 `src/syntax/` 之下的几处（如 `kalyx@92068d2cd:docs/components/syntax/contract.md` 中的同一句），L2 本来就不拦，照旧由批 2 改。

## 旧新对照

无：没有新增、拆分、取消或改号，没有重开已勾选的判据。

## 核对

- 脚本与输出在 `artifacts/kalyx/0.3-od-c122/`（不入库）：计划页只改了一行，其余各行逐字未变，新链接的页面在。
- 审查：级 0，1 轮，1 个视角，合并前写进头部与这里。
- 没有提取、编译或测试。

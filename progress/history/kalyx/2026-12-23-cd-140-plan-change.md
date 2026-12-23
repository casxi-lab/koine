---
kind: plan-change
date: 2026-12-23
tasks: [kalyx/0.3/F05/T03, kalyx/0.3/F05/T02, kalyx/0.3/F05]
baseline: [koine@975885bee, kalyx@1d27f1368]
resolves: [CD-140]
---

# 计划变更记录：kalyx 0.3 要角色操作数的操作由 36 个改为 40 个，入口完备性测试写明会话操作怎样核对（CD-140）

- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：计划变更（TS-06），依负责人的 24 小时授权由项目会话批准，按 TS-03 不计入任务预算。
- 依据：发现 CD-140；授权 OD-C110，到 2026-12-24T17:49:21Z 为止，含 CI 与审查都过了的计划变更。回答文件 `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1756Z.json`（不入库），SHA-256 `c543741abc5ebb9433e9f978d514993ec1285a24c0497b12d4ef4e375a05bd16`。负责人没有逐件看过这一份。

## 变更

都在 [0.3 阶段计划](../../../plans/kalyx-0.3.md)的原行内改，行号改动前后相同（`koine@975885bee`）。

| 位置 | 原来 | 改为 |
| --- | --- | --- |
| 21 行，门 1；54 行，`kalyx/0.3/F05`；308 行，`kalyx/0.3/F05/T02` 的“不含” | 36 个操作 | 40 个操作 |
| 309 行，`kalyx/0.3/F05/T03` 的交付物、D1、“不含”与停止条件 (1) | 36 个操作 | 40 个操作；D1 写明怎样数 |
| 同上，D3 | 代表请求不少于 36 条 | 不少于 40 条 |
| 同上，D1 的入口完备性测试 | 每个操作在两种模式各有 ≥1 条可执行的写法 | 加半句：只能在会话中用的操作，每个在两种模式各核对 1 条报 `Unsupported` 的写法，REPL 的写法归 `kalyx/0.3/F06/T04` |

## 说明

- **怎样数出 40。** 清单是 `kalyx@1d27f1368:src/command/tests.rs:271–344`：共 72 个操作，48 个有角色，其中 42 个至少有一个必需的角色。去掉 `session-set` 与 `session-get` 得 40，即 0.2 的 36 个加 0.3 的 `precision`、`ball`、`round`、`approx`。
- **为什么这两个不算。** 参数模式与行模式不带会话，都经 `execute` 执行（`kalyx@1d27f1368:docs/components/cli/contract.md:101–104`、`:139–140`）；经 `execute` 时，只能在会话中用的操作在第 2 步报 `Fault(Unsupported)`（`kalyx@1d27f1368:docs/components/command/contract.md:481–485`）。原文要求它们在这两种模式也有可执行的写法，照契约做不到，所以加上那半句；现在这类操作还有 `session-clear`。
- **以后的变动。** 还没有合并的 `kalyx#205` 再登记 `session-vars`，它没有角色、只能在会话中用，40 不变。
- **没有放宽判据。** 操作的个数与代表请求的下限都是上调，40 个操作的要求照旧；会话操作由做不到的要求改为核对契约规定的错误。
- **历史文字不改。** [义务表](../../data/kalyx-0.3/obligations.tsv)的 L138、[ADR-0105](../../../docs/decisions/0105-kalyx-0.3-session.md) 的“36 条带角色命令”与已合并的记录，写的是当时的数（L138 写时分派表为 65 个操作）。

## 旧新对照

没有新增、拆分、取消或改号。`kalyx/0.3/F05/T03` 还没有开工；`kalyx/0.3/F05/T02` 已关闭，只改它的“不含”，已勾的判据一字未动。

## 核对

- 重数与改动的核对在 `artifacts/kalyx/0.3-cd-140/draft-checks.txt`：只动了四行，表格列数不变，PR 数、完整门、队列与依赖都不变。
- 审查：级 0，第 1 轮的结论是要改（`artifacts/kalyx/0.3-cd-140/review-r1.md`）：minor 2 条，note 2 条，没有更重的；两条 minor（`tasks` 补上里程碑 `kalyx/0.3/F05`，D1 的括号改写清楚）与一条 note（补引命令行契约）已改，另一条 note 是写记录之前要先装好 `atlas/` 的依赖，不必改文字。改后的文字由项目会话逐处核过。

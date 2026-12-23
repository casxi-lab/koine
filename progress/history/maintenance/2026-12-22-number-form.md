---
kind: maintenance
date: 2026-12-22
resolves: [DD-494, OD-D664]
---

# 2026-12-22：台账代理给的发现号与决定号补到两位（DD-494）

- 日期/时区：2026-12-22（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.3 项目会话，分支 `koine/maint-number-pad`（koine#1569），基点 koine@`7d0cdc8d`。

## 依据

- 负责人 2026-12-23T03:21Z 定（OD-D664，选推荐项“现在就修，今晚一起装”；项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261223T0321Z.json`，SHA-256 `69fbc0f795c1bdfd803a7c0c7f8e29465d68b70ee429c7f94c7016a2df7d4f94`）：另开一个小的维护 PR，不计任务预算，照常复核与检查；台账代理这次的重装改以含它的合并提交为准。没选的：现在修、第二天早上再装；不带修正照原计划装，krino 的会话手写两位。
- 规则：发现号与决定号都是 2–3 位数字（`koine@7d0cdc8d:docs/governance/metadata.md:27–28`）。规则不改，只让代码照它写，所以不写 ADR。
- 不对应任务行、不占活动位、不计预算，不改任务行、判据与分母。

## 问题

台账代理取号时，发现号写作前缀、`-` 加数字，不补零（`koine@7e52ff95:atlas/shared/ledger/guards.ts:104–105`）。前五个项目的号切换时都早过 9，没有碰到；krino 的下限是 `FD` 5，切换之后头四个号会是 `FD-6` 至 `FD-9`。`koine/0.3/C01/T05` 开工的试演（工件目录 `c01-t05/start/rehearsal/runs/fd6/`）看到：

- 守卫接受 `finding.open FD-6`，因为台账的形状只要求一位以上（`koine@7e52ff95:atlas/ledger/spec-json.ts:70`）；
- 导出的 `findings.tsv` 有了这一行，作业 `extractor` 就在 koine 的所有 PR 上报 `ledger-snapshot-value`；记录的 `findings` 写 `FD-6`，报 `front-matter-value`；
- 台账只增不改，登进去就去不掉。

`koine/0.3/A05/T11` 的测试把 `krino FD-6` 写成期望值，所以那时没有看出来。

## 改动

| 处 | 改动 |
| --- | --- |
| `atlas/shared/ledger/guards.ts` 的 `numberSubject` | 发现号与决定号补到两位：`FD-06`、`OD-D01`；三位的照旧，ADR 号仍是四位 |
| 同一文件的守卫 | `finding.open` 与 `decision.open` 新登的号不是 `numberSubject` 给的写法就拒绝，代码 `number-form`，理由里写出该怎样写。更正（带 `corrects`）不经这一条 |
| `atlas/tests/ledger/` | `agent.test.ts`、`write.test.ts` 与 `record.test.ts` 的期望值改为两位；`guards.test.ts` 加 1–9、100 以上的写法与守卫拒绝的用例，并核对规则页的两行写的是 2–3 位 |
| `atlas/README.md` | 取号一段补一句 |

- 守卫多一条是设计定：号可以由会话手写，只改取号挡不住手写的 `FD-6`。
- 不收紧台账规格的形状（`atlas/ledger/spec-json.ts` 的 `finding`、`decision`）：台账服务端与代理共用那份规格，改它要连服务端一起换，守卫已经够用。
- 对已有的事件没有影响：ledger@`875c8483` 的 14 份 `findings.tsv` 与 `decisions.tsv` 中没有一位数的号。

## 何时生效

台账代理重装为含本 PR 的版本之后。`koine/0.3/C01/T05` 的切换 PR 要在重装之后才合并（它的 D5），所以 krino 第一次取号时已是新写法。

## 审查

- 复核 1：〔待补〕

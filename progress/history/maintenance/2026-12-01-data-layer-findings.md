---
kind: maintenance
date: 2026-12-01
findings: [DD-166, DD-167, DD-168, DD-169, DD-170]
---

# 2026-12-01：登记数据层调研的五条发现（DD-166–DD-170）

- 日期/时区：2026-12-01（America/Los_Angeles）；负责人的决定在 UTC 2026-12-02T01:38Z。
- 依据：负责人在“Atlas 多账号任务管理”会话中就 koine 数据层的根治问了几组题，其中一题问“这次新见、尚未登记的误读怎样处理”，选推荐项“转给 Koine 0.2 线登记，只登不修”：由该会话把清单（位置与证据）发给 koine 0.2 线会话，登进 [0.2 状态页](../../projects/koine-0.2.md#发现登记)的发现登记（TS-08），承接任务写“—”，0.3 实例化时一并分给 S 域的任务。题面与回答在项目组工件目录 `artifacts/koine-data-layer-2026-12-01/owner-questions.json`（不入库）。同组的其余决定（数据层根治独立成 koine 的下一版，即新的 0.3；控制台改记 0.4）由该会话写范围 ADR，不在本记录。
- 出处：该会话的数据层调研，只读，读的是 koine main@`036c1059` 的只读 worktree 与推送程序生成于 `ef240b7b` 的数据包；完整结果在项目组工件目录 `artifacts/koine-data-layer-2026-12-01/survey-results.json`。调研会话 2026-12-02T01:4xZ 以会话消息把清单发给本线；协调会话（Koine 0.2 [cbaef1]）在 `036c1059` 上复查了所引的行与 DD-170 的哈希。
- 做法：只登记，不修，不改任何任务行、判据与推进队列；不对应任务行，不计入任何任务的预算。本 PR 只加本记录、改 [0.2 状态页](../../projects/koine-0.2.md)的发现登记（五行）与更新时间。

## 登记的发现

| 编号 | 一句话 | 主要位置 |
| --- | --- | --- |
| DD-166 | 带 YAML 头的记录缺键时，抽取器照正文推断，四处误读 | `koine@036c1059:atlas/extractor/sources/records.ts:2031`、`:1952`、`:663` |
| DD-167 | 等待负责人与 BLOCKED 的原因，规则写在“下一步”的注里，抽取器在状态行说明里找 | `koine@036c1059:atlas/extractor/join.ts:411`、`:429–432` |
| DD-168 | 提案的 YAML 头抽取器不读 | `koine@036c1059:atlas/extractor/sources/records.ts:2388` |
| DD-169 | 两个解析器另几处读法或判定级别不同，19 项比较都不含 | `koine@036c1059:atlas/extractor/sources/status.ts:819` 等 |
| DD-170 | 已合并的关闭记录中过期的哈希声明 | `koine@036c1059:progress/history/koine/2026-11-28-g00-t02-close.md:111` |

各条的全文、建议归属与承接任务（都为“—”）见状态页的发现登记。建议归属都是目标全集中数据层那一版（新的 0.3：事实进字段、单一解析器、写入工具、门与迁移），0.3 实例化时分给 S 域的任务；现时都不挡作业 `extractor` 与推送程序。

## 检查

见 PR 正文（check-docs、`scripts/` 的测试、`git diff --check`、ci-extract、ci-compare 与 `--worktree` 数据包）。

## 审查

〈审查：…〉

## 告知

〈告知：…〉

---
kind: maintenance
date: 2026-12-24
findings: [DD-547, DD-548]
resolves: [DD-527, DD-540, DD-548]
answers: [koine-20261224T1448Z]
---

# 2026-12-24：写明下一批何时可以送审，回答文件里一题属于哪个任务

- 日期/时区：2026-12-24（America/Los_Angeles）。
- 执行：koine 0.4 项目会话，分支 `docs/koine-rules-review-timing`（koine#1870）。检查与审查写在 PR 正文。
- 征询过的三句规则（跟踪约定一句、文档元数据两句），另有 kyto 指出的一处两说与两处小改。写明现在的读法，并加两样：先审的例外、每题的 `tasks`。不加检查，不改已合并的记录，以前的回答文件不补；不对应任务行，不占活动位，不计预算。
- 批准：负责人 2026-12-24T14:48:44Z 说“24 小时内自行推进决定和合并，无需问我批准”（OD-D692；项目组工件目录 `koine/0.4-line/answers/owner-message-koine-20261224T1448Z.json`，SHA-256 `e74660ee5bcdb7ed936623d797d503ba1e9d4c39adc050c4d1f544ec918956cb`）；照项目会话的读法，规则页的改动在其中。

## 改了的

| 处 | 原来缺什么 | 改成 | 来处 |
| --- | --- | --- | --- |
| [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)“一份记录合并后再开下一批” | 只讲记录 PR 与开批，没有讲下一批的草稿 PR 能不能先审 | 代码可以先写、推草稿、看 CI；审查等开批之后才派；例外只有一种：上一批的实现 PR 都已合并、只剩记录 PR 时，可以先审紧接着的一批，代理数与档位要在派出之前问过。实现 PR 的合并仍等开批之后，上一份记录改了判据或范围的重审；怎样补写台账与记录 | DD-527（kosmo 问）；“照改后的重审”是 krino 提的，“合并仍等开批”与未切换的项目写在哪里是 kamp 提的 |
| [批内阶段](../../../docs/governance/metadata.md#批内阶段)的 `review` 一行 | 只写“派出时写”，先审的一批那时写不进 | 开批之后补写，指到上一条 | 本 PR 的审查 |
| [负责人的回答文件](../../../docs/governance/metadata.md#负责人的回答文件)的键表 | 一题属于哪个任务没有地方写，只能写进叙述 | 顶层 `task` 只写一个主任务；每题可选 `tasks`，不写时同顶层的 `task`，不属任务的写 `[]` | DD-540；不写时怎样读，由 kyto、kalyx 的答复定 |
| [回答与命令的引用](../../../docs/governance/metadata.md#回答与命令的引用)“`answers` 列哪些” | 只讲代理数与档位的回答一律不列，把它写进交付计划的计划变更也会读成不该列 | 记录改动的内容正是以它为据的，照列；[ADR-0122](../../../docs/decisions/0122-koine-signed-references.md) 页首加注记 | krino（koine#1861） |
| [历史记录](../../../docs/governance/metadata.md#历史记录)讲 `reviews` 的一段 | kyto 的“另加 1 次复核”记 `verify` 还是 `review`，[ADR-0081](../../../docs/decisions/0081-koine-record-fields.md) 附表 A 与 [ADR-0084](../../../docs/decisions/0084-koine-agent-model-effort.md) 决策 4 相反 | `role` 照后定的 ADR-0084（kyto 负责人的回答 kyto-154）写 `review`；`lens: recheck`、轮次与结论照 kyto 0.1 的先例；台账的阶段不变，仍记 `verifying`；ADR-0081 页首加注记。已合并的记录不改：kyto 0.2 有 5 份写了 `verify`（E00/T01 批 1 与关闭、E00/T00 批 1 与批 2、H01/T00 批 1），0.1 也有；0.1 较早的 8 份本来就写 `review` | DD-548（kyto 告知） |
| `koine-review` 第 2、4 步 | 没有讲何时才派；第 4 步说 kyto 没有写草稿怎样记 | 链到第一行；删去那半句，kyto 已写进它的“精简规则”（koine#1866） | 同第一行；kyto 告知 |

另登记 DD-547（中）：写入工具拒绝顶层 `task` 写成列表的回答文件时，提示还写着“其余写进 `context`”（`atlas/ledger/write/forms.ts`），与新写法不合；由 `koine/0.4/A05/T01` 改（koine#1867），改好之前以规则页为准。

## 征询

送审之前征询六个项目会话（稿子在项目组工件目录 `koine/0.4-line/maint-rules/consult.md`，SHA-256 `efc6bb5eb21b4806a2a3a3c9f87424a4cc6ef1a335d332aad604227375afcd54`），六家都答同意，答复抄在 `koine/0.4-line/acks/dd527-dd540.md`；上表写明了据答复补的几处。

旧文件与新写法不合的都不改。各家自己报的是 kalyx 25 份、kosmo 6 份、krino 5 份、kamp 3 份，数法不一：kamp、krino 算了一个字符串里写几个任务的，kalyx（另有 5 份）、kosmo（另有 12 份）没有算，krepi 这样的有 6 份、没有报。koine 自己有 41 份顶层写成列表、1 份为 null、3 份一个字符串写了几个，另有 105 份在每题里写的是单数的 `task`（字符串），本 PR 合并之后改写 `tasks`。以后给台账加核对时，不能假定旧文件都合。

kamp 的四份（`kamp-20261224T0016Z`、`T1352Z`、`T1401Z` 的 `task` 写了几样，`T0007Z` 与 `T0016Z` 的 `number` 为空）同样不改；开 `koine/0.4/C00/T00` 时由项目会话告诉任务会话，导入时照这份说明读。

# koine 0.1 阶段：当前状态

- 更新时间：2026-11-18（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/koine-0.1.md)；项目总则、线数、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.2 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。

立项见 [ADR-0054](../../docs/decisions/0054-koine-project.md) 与 [立项记录](../history/koine/2026-11-17-founding.md)；里程碑、任务、预算与链深见 [0.1 阶段计划](../../plans/koine-0.1.md)。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00 | IN PROGRESS | NOT RUN | 4 个任务；T00 IN PROGRESS |
| koine/0.1/G01 | PLANNED | NOT RUN | — |
| koine/0.1/A00 | IN PROGRESS | NOT RUN | T00 已开工 |
| koine/0.1/A01 | PLANNED | NOT RUN | — |
| koine/0.1/A02 | PLANNED | NOT RUN | — |
| koine/0.1/C00 | PLANNED | NOT RUN | — |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00/T00 | IN PROGRESS | NOT RUN | [开工](../history/koine/2026-11-18-g00-t00-start.md)；[批 1](../history/koine/2026-11-18-g00-t00-batch1.md) 比较提案，未勾选（第 1 次）；D2、D3 待负责人（OD-D02–OD-D04）；预算 2 批，用 1 |
| koine/0.1/G00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/G00/T02 | PLANNED | NOT RUN | — |
| koine/0.1/G00/T03 | PLANNED | NOT RUN | — |
| koine/0.1/G01/T00 | PLANNED | NOT RUN | — |
| koine/0.1/G01/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A00/T00 | IN PROGRESS | NOT RUN | 批 1（D1、D2）进行中；D3 照 OD-D01 的决定；1 批，用 0；登记 DD-01–DD-04；[开工](../history/koine/2026-11-18-a00-t00-start.md) |
| koine/0.1/A00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T00 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T02 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T03 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T04 | PLANNED | NOT RUN | — |
| koine/0.1/A02/T00 | PLANNED | NOT RUN | — |
| koine/0.1/A02/T01 | PLANNED | NOT RUN | 预留，已处置 0 项 |
| koine/0.1/C00/T00 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T02 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T03 | PLANNED | NOT RUN | — |

## 下一步

按 [推进队列](../../plans/koine-0.1.md#推进队列) 与 koine 交付计划 [TS 规则的读法](../../plans/koine.md#ts-规则的读法) 的 TS-17 一行投影，按线列出。

1. `koine/0.1/A00/T00`（A 线，已开工）：本批判据 D1、D2（批 1）；D3–D6 在合并之后完成，D3 照 OD-D01 的决定；剩余预算 1 批。
2. `koine/0.1/G00/T00`（G/C 线）：批 2 → D1–D6（ADR、规则页、检查与测试），在 OD-D02–OD-D04 回答之后；剩余预算 1 批。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号从 OD-D01 起。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-D02 | 文档的生命周期词表取盘点三案中的哪一案：A 五态、B 三态、C 沿用 ADR 的状态枚举 | `koine/0.1/G00/T00` D2 | 推荐 A（archived 由归档目录表达，不写字段）；决定前批 2 不写 ADR 正文 |
| OD-D03 | 三个候选组各定冻结归档或保留：CAS 治理页 2 份、System 与 CAS 的旧编号对照 2 份、CAS 研究 22 份 | `koine/0.1/G00/T00` D3 | 推荐三组都冻结归档；决定前同上 |
| OD-D04 | DD-05 的 9 个文件是否随 ADR 以计划变更纳入冻结清单 | `koine/0.1/G00/T00` D3、`koine/0.1/C00/T00` D1 | 推荐纳入（D3 增为 406 项，随 ADR 写计划变更记录）；不纳入时留在原处，ADR 写明 7 份 System 提案不算阶段门第 5 项的冻结材料；决定前 D3 照开工记录的 397 项 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-D01 | 2026-11-18 | main 规则集与 krepi、kosmo、kamp 相同：必过检查 `check`、不设绕过、要求分支与 main 同步、禁止删除与强制推送（负责人选“同 krepi、kosmo、kamp (Recommended)”） | `koine/0.1/A00/T00` 的[开工记录](../history/koine/2026-11-18-a00-t00-start.md) D3 与关闭记录 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 DD-01 起。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| DD-01 | 2026-11-18 | OPEN | `koine/0.1/A00/T00` 开工 | `tests/test_check_docs.py` 在 `koine@3798196a` 上 22 项失败，都报 `missing archived System plan or state file`（夹具中没有 System 计划归档）；它不在 `scripts/` 下，不是 `koine/0.1/A00/T00` D1 的测试，CI 不运行它 | `koine/0.1/G00/T00` 批 2 修夹具（该任务改 `check-docs.py` 的检查与同文件的测试，按 TS-08 的例外，不超过 1 个 PR）；把 `tests/` 加入 CI 要计划变更 |
| DD-02 | 2026-11-18 | OPEN | `koine/0.1/A00/T00` 开工 | koine 仓库的 Actions 设置为 `allowed_actions: all`、`sha_pinning_required: false`；krepi、kalyx、kosmo 为 `selected` 与 `true`，kamp、kyto、krino、kyklo 与 koine 相同（只读 API，2026-11-18）；工作流中的 action 都按 SHA 钉住，但设置不强制 | 负责人决定是否照 krepi、kalyx、kosmo 收紧（GitHub 仓库设置要负责人批准）；不属于 `koine/0.1/A00/T00` 的判据 |
| DD-03 | 2026-11-18 | OPEN | `koine/0.1/A00/T00` 批 1（本机模拟） | `atlas/` 读本机 checkout 的 3 个用例（`tests/lib/repos.test.ts`、`tests/plans/real.test.ts`、`tests/timeline/real.test.ts`，没有 checkout 时跳过）在迁移后的本机失败：仍期望 `erthoaers/casxi-build` 的地址，`c7bdb98` 一组的当前 head 一例也不过；CI 上跳过，以空的 `CASXI_REPOS` 在本机运行时与 CI 相同（36 个文件通过、4 个跳过） | `koine/0.1/A01/T00`（A 线下一个改 `atlas/` 的任务，其 AT 要求 `npx vitest run` 通过），开工时纳入或拒绝；只影响本机，不影响 CI 与推送程序 |
| DD-04 | 2026-11-18 | OPEN | `koine/0.1/A00/T00` 批 1（首次 CI 运行 [44291442375](https://github.com/casxi-lab/koine/actions/runs/44291442375)） | `scripts/check-docs.py` 按本机文件系统解析仓库外的绝对路径链接：`progress/history/kalyx/2026-11-07-f02-t01-batch1.md` 第 42–43 行指向 `/Volumes/Repository/…/handoff/` 的两个链接在本机通过、在 runner 上报缺失。负责人 2026-11-18 选“改为行内路径，并登记发现”：两处只改为反引号路径（文字与路径不变）随本批合入 | `koine/0.1/G00/T00` 批 2：check-docs 对指向仓库外绝对路径的链接一律报错，使本机与 CI 一致 |
| DD-05 | 2026-11-18 | OPEN | `koine/0.1/G00/T00` 开工 | 只适用于冻结项目、但不在 D3 冻结清单中的 9 个文件：System 的 7 份提案（SYS-*，superseded）、`templates/cas-proposal-record.md` 与 `docs/research/low-level-proof-feasibility.md` | 负责人定（OD-D04）；纳入时随 `koine/0.1/G00/T00` 的 ADR 做计划变更，由 `koine/0.1/C00/T00` 迁移 |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |

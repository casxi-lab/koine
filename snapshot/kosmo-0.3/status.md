# kosmo 0.3 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。
- 里程碑与任务由台账推出：里程碑表照 T08 由任务的状态推出，任务表由宣称与事件推出，说明一格写判据勾选、批次与批内阶段和最新合并的记录（koine/0.3/A05/T06）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.3/F00 | PLANNED | NOT RUN | kosmo/0.3/F00；4 个任务 |
| kosmo/0.3/F01 | PLANNED | NOT RUN | kosmo/0.3/F01；4 个任务 |
| kosmo/0.3/F02 | PLANNED | NOT RUN | kosmo/0.3/F02；5 个任务 |
| kosmo/0.3/F03 | PLANNED | NOT RUN | kosmo/0.3/F03；3 个任务 |
| kosmo/0.3/F04 | PLANNED | NOT RUN | kosmo/0.3/F04；1 个任务 |
| kosmo/0.3/F05 | PLANNED | NOT RUN | kosmo/0.3/F05；2 个任务 |
| kosmo/0.3/F06 | PLANNED | NOT RUN | kosmo/0.3/F06；3 个任务 |
| kosmo/0.3/F07 | PLANNED | NOT RUN | kosmo/0.3/F07；5 个任务 |
| kosmo/0.3/F08 | PLANNED | NOT RUN | kosmo/0.3/F08；2 个任务 |
| kosmo/0.3/P00 | PLANNED | NOT RUN | kosmo/0.3/P00；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.3/F00/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F00/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F00/T02 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F00/T03 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F01/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F01/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F01/T02 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F01/T03 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F02/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F02/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F02/T02 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F02/T03 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F02/T04 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F03/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F03/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F03/T02 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F04/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F05/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F05/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F06/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F06/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F06/T02 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F07/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F07/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F07/T02 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F07/T03 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F07/T04 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F08/T00 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/F08/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.3/P00/T00 | PLANNED | NOT RUN | 未开工 |

## 待负责人决定

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-U138 | kosmo 0.3 任务会话的做法，四题，题面全文在回答文件。第 1 题：每个任务开一个新的 rc 会话、项目会话只协调（规则是调度器上线之前由项目会话派代理代行，ADR-0079 决策 4），先试多大范围；第 2 题：任务会话用什么模型与推理等级；第 3 题：每个任务会话可以派多少代理；第 4 题：要负责人决定的事在哪里问 | — | 第 1 题：先试首批三个任务 (Recommended)；第 1 题：kosmo 0.3 全版都这样做；第 2 题：T00 中档，T02 与 T01 强档 (Recommended)；第 2 题：三个都用强档；第 2 题：严格照默认档位；第 3 题：照评审分级的人数 (Recommended)；第 3 题：不设上限；第 3 题：从紧，级 2 也只派 Claude；第 4 题：都由本会话问 (Recommended)；第 4 题：任务会话直接问你 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-U133 | 2026-12-22 | (Recommended) 认可为同树托管机噪声，登 OD-U 号接受并按 PASS 关闭（不重跑 CI） | — |
| OD-U134 | 2026-12-22 | 第 1 题：内容保留，两个检查点 (Recommended)；第 2 题：先降时，拆作业作后备 (Recommended)；第 3 题：双向文字 (Recommended)、矩阵编辑 (Recommended)、终端原始模式 (Recommended)、直接驱动产品屏 (Recommended)；第 4 题：集合与单行定义 (Recommended) | [2026-12-22-0.3-instantiation](../../progress/history/kosmo/2026-12-22-0.3-instantiation.md) |
| OD-U135 | 2026-12-22 | 第 1 题：全局快捷键 (Recommended)、复制成 LaTeX/MathML (Recommended)；第 2 题：一份合定 (Recommended)；第 3 题：放开 CFF；第 4 题：加，只作参考 | [2026-12-22-0.3-instantiation](../../progress/history/kosmo/2026-12-22-0.3-instantiation.md) |
| OD-U136 | 2026-12-22 | 第 1 题：照此写成 (Recommended)；第 2 题：提前 (Recommended)；第 3 题：认可为唯一例外 (Recommended)；第 4 题：按 PR 本来的级别 (Recommended) | [2026-12-22-0.3-instantiation](../../progress/history/kosmo/2026-12-22-0.3-instantiation.md) |
| OD-U137 | 2026-12-22 | 批准 (Recommended) | [2026-12-22-0.3-instantiation](../../progress/history/kosmo/2026-12-22-0.3-instantiation.md) |

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| UD-138 | 2026-12-22 | OPEN | kosmo 0.3 实例化（[实例化记录](../../progress/history/kosmo/2026-12-22-0.3-instantiation.md)） | （中）设备登记的系统键除核对键外，按下都变成“切换”：保留键表只分停止键与系统键两类，注释里举例的主屏键也归系统键（`kosmo@611f5992:display/focus/src/reserved.rs:8-16`）；服务器把系统键的按下一律以 `PolicyGlobalKey::Switch` 交给窗口策略（`kosmo@611f5992:display/server/src/session.rs:8066-8084`），`Home`、`Back` 等动作只有测试会触发。主机的缺省保留键只有停止、核对、切换三个（`kosmo@611f5992:display/server/src/server_loop.rs:100-113`），0.3 不受影响；0.4 接设备键盘之前要改 | 归目标全集 0.4 的 H01（设备第一屏），由 kosmo 0.4 实例化定承接任务；与打开 Scratchpad 的全局快捷键一起改，要在 `v0.4.0-dev.1` 冻结显示协议之前 | — |
| UD-139 | 2026-12-22 | OPEN | kosmo 0.3 实例化（[实例化记录](../../progress/history/kosmo/2026-12-22-0.3-instantiation.md)） | （中）公开的 kosmo 仓库里，源码与测试的注释仍写着决定编号、发现编号与带任务号的文件名：在 `kosmo@611f5992` 上粗查 33 行、12 个文件（检索 ADR、OD、UD、IF、CAP、里程碑与任务号，含小写连写），如 `kosmo@611f5992:display/server/src/session.rs:1`、`kosmo@611f5992:display/server/tests/d1_sessions.rs:1-2`。它们指向私有仓库里的内容，公开读者查不到，也不合公开文字不写计划编号的规则 | 由 `kosmo/0.3/F00/T02` D6 清到 0；准确数在它的开工记录写定，注释改用规则的名字，不用条号 | `kosmo/0.3/F00/T02` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |

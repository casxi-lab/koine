# kosmo 0.1 阶段：当前状态

## 发现登记

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
| UD-01 | 2026-11-08 | 路线图复核 4.9 第 1、2 项原定随 ADR-0028 的 PR 审阅：kalyx 0.2 计划 F00 的“关闭的需求”加“部分关闭 IF-03：P0 的输出与显示规则”，kalyx 目标全集“决定与边界”写一句 IF-03 的 CAS 侧落点（BC-PARSE 0.1、P0 0.2、A0 的 `approx` 0.3、P1 与 P2 0.7；编辑结构、光标与未完成输入归 kosmo）。ADR-0028 合入时这两处都没有写；第 3 项（接口清单 IF-03 的参与方为 ui / cas）已在 main 上。 | 已处置：kalyx 会话的计划变更经负责人 2026-11-08 同意，由 casxi-build PR #254 落地（[记录](../history/kalyx/2026-11-08-if-03-plan-change.md)）；`kosmo/0.1/F04/T00` D5 按事实改字 |
| UD-02 | 2026-11-08 | kosmo `docs/scope.md`@`deecfee` 的能力表没有设备管理一行（CAP-18：文件组织、容量、电量与充电、背光与自动休眠），路线图复核 6.1 要求立项时写进 kosmo 的范围；CAP-19 已有 Usage restrictions 一行。 | `kosmo/0.1/F00/T00`：D1 把能力表按新定位改写，含设备管理一行（`planned`，不实现）；范围的落点是目标全集 0.5 的 H09 |
| UD-25 | 2026-11-09 | krepi 的公开文字仍把显示与输入栈、GUI 栈与桌面框架写在 krepi：`krepi@73b8aaa:docs/domains/README.md:33`「GUI, display and input stacks, networking and TLS, CPython, Lean and Lake, desktop frameworks」，README 称 kosmo 为 user interface and graphical shell，EL0 服务清单写 display and input services；保护域图没有 GUI 外壳一项 | 已在 [krepi 发现登记](krepi-0.1.md#发现登记) 登记为 KD-72，建议归属 `krepi/0.1/F01/T04` D6 与下一个改动 krepi README 的任务；kosmo 的任务不改 krepi 的仓库 |

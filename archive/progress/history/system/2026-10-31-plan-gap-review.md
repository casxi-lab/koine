# 2026-10-31：casxi-system 实现审计与计划缺口补充

- 日期/时区：2026-10-31（America/Los_Angeles）。
- Task / Milestone：计划维护；新增 system/M15–M19 与 system/V07–V09，修订 M04/T07，拆分并改接 M07–M14、M20 与 V00–V04 的部分任务；不对应单个已有 Task 的执行。
- 工作状态：COMPLETE（计划与登记修订）。
- 验证结果：NOT RUN（本次没有运行内核构建、QEMU、Pi 5 或形式化门）；协调库文档检查见下文。
- 此次范围与完成条件：按用户审阅后的批准，把审计结论写入计划、状态、迁移、跟踪与接口登记，决定记录于 [ADR-0015](../../../../docs/decisions/0015-system-plan-gap-closure.md)。
- 审计输入（只读，均为浅克隆）：casxi-system `main@bcdc1ac`，casxi-build `main@eeb89cc`，casxi-cas `main@095ceee`；Linear 项目 casxi · System 的里程碑在当日回读。

## 实际操作与证据

审计由 17 个代理分工完成：9 个按组件阅读源码与功能文档（启动与 BSP、内存与 capability、执行/调度/IPC、SMP、EL0 服务、原生运行时、生态审计、内核形式化、测试与工具），1 个提炼最终目标，1 个整理计划与状态；3 个分别审计需求覆盖、计划结构与一致性、验证与质量门；3 个逐条尝试驳倒审计结论并补充遗漏。主代理抽查了关键事实：系统容量常量 `Manager<4, 160>` 与 `ObjectPool<8, 16>`（`src/user/mod.rs`）、主循环按串口单字节分派诊断控制器（`src/main.rs`）、SMP 与设备交接 profile 的编译期互斥（`src/board/mod.rs`）、`activate` 已迁至 `src/objects/activation.rs` 而形式化目标仍登记 `lifecycle.rs`、仓库中没有 CI 配置、工具链为浮动的 `stable`、`verification/group-stop/` 中 20 条 Owner 辅助定理。

审计结论（经核查，被驳倒的说法未采纳）：

- **实现现状**：单核机制库（上下文、调度/预算/债务、双字 IPC、统一等待、对象池与 capability、共享帧封存）有界、失败原子并有主机、QEMU 与 Pi 5 回归；系统集成依靠串口单字节触发的诊断控制器运行固定剧本，没有常驻 root、服务树或统一分派。系统容量为演示级（4 个线程/ASID、每进程 32 KiB 堆、512 KiB 原生镜像窗口、不超过 1 MiB 的 bundle）。SMP 为 opt-in profile，Pi 5 只验证固定映射启动与 IPI。CPython、Lean、Go、glibc 只在宿主侧审计或执行。登记证明覆盖约 0.5% 的特权代码，当前 main 上 required 与 feature 门为 REJECTED。
- **需求无任务承接**：Pi 5 显示/输入/USB 驱动；R03 串口计算器的 System 侧闭环；常驻系统与集成镜像；EL1 通用机制（可配置容量与配额、原生等待与 wait set、受权 VM、上调）；Pi 5 DMA；温控/复位/看门狗；熵与 RTC；正式持久文件系统；签名、包与更新；设备本机编译工具链；IF-11 的登记与生命周期；IF-21 未被确认；CAP-17/19/20 与采集服务没有占位。
- **依赖结构**：M07/T00 是 33 个任务的验收根且在暂停期；M07/T02 与 M07/T03 粒度过粗；兼容层 M10/T02 → M10/T03 → M12/T02 串行过度，M10/T03 缺 M11/T01；M13/T01、M14/T05 捆绑原生与 Linux 路径；M14/T03、M14/T04 漏列前置；V04/T03 经 V03/T05 → M08/T06 传递依赖 GUI；V02/T00、V03/T00 对 V00/T04 过度耦合；V00/T02 依赖无编号的 CI 阶段；M20/T05 与 ADR-0013 决策 1 冲突，T02 与 T04 的删除顺序互等。
- **一致性与质量门**：主线证明门的修复挂在已关闭的 V05、V06 名下；状态页的 V00/V05/V06 行仍以现在时描述历史 PASS；M07/T00、M14/T00 实际暂停仍记 IN PROGRESS；审计输入（`main@eeb89cc`）中计划“本阶段收敛与关闭检查”节首段与状态页“下一步”第 2 项仍写生态审计并行推进；Linear 停在 2026-10-09；没有 CI 与远端保护；工具链声明不一致；栈最坏界、WCET、覆盖率、模糊与长时压力没有任务；默认镜像内置串口可触发的自测与故障探针。

计划修订稿另经 3 个代理独立审阅（仓库规则、依赖语义、事实准确性），提出 55 条意见，据此修正：

- 恢复 ADR-0013 的两项决定：有界冻结 M07/T05、M14/T08 同受决策 6 的审计暂停约束；构建链 Rust 化不并入 M20，只登记为待负责人按决策 1 评估的候选 M17/T07，M20/T05 改为按决策 1 列出白名单。
- 恢复被改写的已结案计划正文（V05、V06、M06/T03 的段落）；V05、V06 状态行保留原文，只在末尾追加承接指向；映射记在迁移对照。
- 消除语义互等：V08/T00 不再依赖 V03/T06，V03/T06 改用 V08/T01 选定的后端；V07/T01 不再依赖 V00/T04，V00/T04 的扩展范围改在 V07/T01 恢复后的门上验收；M16/T02 拆出热与功耗策略 M16/T08，避免 M08/T04 背上 DMA 与 mailbox 长链；M15/T07 与 M18/T02 分清摘要校验与签名防回滚；M18/T04 与 M19/T01 分清各自验证的入口；交叉门中功能侧与证明侧分别关闭。
- 补齐范围与前置：原 M07/T03 的原子后端与 C++ I/O 分别归 M07/T07、M07/T09，动态 TLS 模型归 M07/T08；大映像与 MB 级堆的前置补到 M09/T04、M14/T02–T05、M10/T04；新增 V01/T06 与 V02/T09 承接原生等待、上调与 DMA 的证明义务；IF-21 第 1–9 项逐项写入任务验收。
- 计划正文去掉当前门状态，改由项目页维护。

修正稿再经 2 个代理核查：一名逐条核对 55 条意见（54 条已解决，1 条残留），一名以新视角通读。据此再修正：M07/T00、M14/T00 的状态恢复为 IN PROGRESS（只注明暂停，tracking 的 BLOCKED 定义不改），M20/T03 不并入清单检查（改由 M17/T01 改写为 Rust），推进顺序补 M16/T01 并把 M04/T07 提前，本阶段收敛第 1、3、5、6 项按新依赖与暂停改写，原生线程与 FFI 的上下文义务新立 V02/T10，M16/T05 的 CPython 与 Go 接入改在 M14/T03、M07/T09 验收，IF-21 第 5 项补 FSQRT 检查、第 8 项补浮点上下文变更后的重跑，M19/T00 归入 R04，并同步 [标准库支持](../../../../docs/architecture/standard-library-support.md)、[内核形式化契约](../../../../docs/architecture/kernel-formal-verification.md) 与 [CAS 浮点提案记录](../../../docs/proposals/cas-binary64.md) 的归属表述。

本次修改（均在 casxi-build）：

- [System 计划](../../../plans/archive/system.md)：新增 M15–M19 与 V07–V09；新增 M07/T05–T09、M08/T07、M09/T04–T06、M10/T04、M13/T02、M14/T08–T09、M16/T08、M17/T07、V01/T06、V02/T05–T10、V04/T04–T05；修订 M04/T07、M07/T01–T04、M08/T02、M08/T04–T06、M09/T02–T03、M10/T00、M10/T02–T03、M11/T00–T01、M12/T00–T01、M13/T00–T01、M14/T01–T07、M20/T02–T05、V00/T02、V00/T04–T05、V02/T00、V02/T02、V03/T00、V03/T02–T03、V03/T05–T06、V04/T02–T03 的依赖或范围；补充交叉门与推进顺序。计划共 31 个里程碑、167 项任务（其中形式化 53 项）。
- [System 状态](../../archive/system.md)：登记新里程碑为 PLANNED / NOT RUN；M07/T00、M14/T00 保持 IN PROGRESS 并注明暂停；V00/V05/V06 行注明历史候选范围并指向 V07 行；依 2026-10-22 既有证据补登 V03/T00 行（IN PROGRESS / QUALIFIED，属登记补正，不是新验收）；更新 M20 行与“下一步”。
- [迁移对照](../../../plans/id-migration.md#2026-10-31-计划缺口补充)、[跟踪约定](../../../../docs/governance/tracking.md)、[接口清单](../../../../docs/architecture/interfaces.md)、[协同设计](../../../../docs/architecture/cas-system-codesign.md#binary64-浮点环境if-21)、[路线图](../../../../plans/roadmap.md)、[Linear 登记](../../../../progress/linear.md) 与 [工作约定](../../../../AGENTS.md) 的对应条目。
- 协调库文档检查：`.venv/bin/python scripts/check-docs.py` PASS，`git diff --check` 无输出。

## 剩余范围与恢复

- 本次只修订计划与登记，没有授予或撤销任何验收结果；新增任务全部 PLANNED / NOT RUN，原有 PASS 的范围不变；V03/T00 状态行是对既有证据的补登。
- M20 的优先级、审计暂停与构建链评估仍由负责人决定。
- Linear 未同步，差异见 [Linear 登记](../../../../progress/linear.md#本地待同步)。
- casxi-system 中的文档与代码漂移留待实现仓库处理，主要包括：`docs/pi5-bring-up.md` 称完整内核只面向 QEMU；`docs/features/kernel/memory.md` 称没有动态进程内存、不拆块；`docs/features/kernel/capabilities.md` 称 Device 类权限未实现；`docs/features/kernel/ipc.md` 与 `notifications.md` 的限制段落过时；`README.md` 与 `docs/testing.md` 引用已删除的 Python 测试；`docs/conventions/testing.md` 引用不存在的 `cargo xtask check --slow`；`CONTRIBUTING.md` 称单一 Cargo 包；`docs/features/README.md` 未区分通用机制与诊断剧本；`verification/targets.json` 与 `verification/development/features.json` 的激活登记过时。
- 审计报告页面（只读快照）：<https://claude.ai/artifact/Az5qQLfwFwMrCrqGDvyRFg>。仓库内结论以本记录与计划为准。

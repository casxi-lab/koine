---
kind: adr
date: 2026-10-26
status: partially-superseded
projects: [system]
relations:
  - {type: consistent-with, adr: ADR-0011}
basis: [progress/history/system/2026-10-26-rust-test-rewrite-plan.md]
---

# ADR-0013：casxi-system 的测试工具全部改写为 Rust

- 日期：2026-10-26（America/Los_Angeles）。
- 状态：已采纳；落地范围与结果以 [System 状态](../../archive/progress/archive/system.md) 中 system/M20 的任务行为准。
- 后续变更：2026-10-31 [ADR-0015](0015-system-plan-gap-closure.md) 取代决策 7 中“system/M15–M19 不得复用”的部分。2026-11-03 [ADR-0017](0017-krepi-refoundation.md) 取代决策 6 的生态审计暂停。原文保留决策历史，正文不改。
- 依据：用户在 services 第一批迁移合入后询问"迁移之后测试是 Rust 写的吗"，得知迁移只改位置与分类、测试仍是标准库 Python后，决定"全部改写为 Rust，暂停按大类迁移"，并在规划问答中选定：依赖采用锁定并入库的纯 Rust 开发依赖；立里程碑编号与 ADR；在被测 CPython 内运行的夹具保留 Python 并由 Rust 驱动；改写优先、生态审计暂停。现状清点与分阶段方案见 [Rust 改写方案](../../archive/progress/history/system/2026-10-26-rust-test-rewrite-plan.md)。
- 关系：继 [约定与试点记录](../../archive/progress/history/system/2026-10-25-docs-test-conventions.md) 建立的英文约定与 `xtask`；与 CAS 的 [ADR-0011](0011-cas-documentation-and-testing-conventions.md) 同向（测试统一到 Rust 测试框架），差别在于 system 的被测对象包含 QEMU、Pi 5 与固定归档，解压与解析能力需要开发依赖；[仓库职责](../governance/repositories.md) 中 workspace 的表述相应修订。

## 决策

1. **范围**：casxi-system 的主机测试、QEMU 与 Pi 5 套件及其串口／收据库、测试辅助模块、全部记录校验器（含 `--sources` 流式归档重算）改写为 Rust。在被测 CPython 内运行的夹具与工作者（pip 功能测试、truststore guest 内脚本、ctypes 夹具等）保留 Python，由 Rust 侧启动、采集与判定。构建、sysroot、`bootbundle.py` 与形式化门工具不属本决策，另行评估。
2. **结构**：workspace 新增开发用工具库 crate 及其集成测试，固件 package 保持无依赖；测试按大类 `tests/<area>/<feature>.rs` 组织，类别为子模块，与 casxi-cas 的测试约定同构；QEMU／Pi 5 套件与记录校验器经 `cargo xtask` 子命令运行并写各自收据。
3. **依赖**：开发工具允许精确版本、`cargo vendor` 入库的纯 Rust 依赖与 `libc`；不允许编译 C 代码的 crate，不调用宿主解压工具；每个依赖在 casxi-system 测试约定中登记版本、用途与许可。"无第三方 Rust 依赖"的表述改为"固件无依赖，开发工具的锁定依赖入库"。
4. **替换规则**：每个 Rust 套件或校验器在同一 ELF 或同一固定归档上与 Python 版本双跑，收据或摘要、分类、计数逐项一致后才替换；替换后删除 Python 文件并在迁移映射记 `rewritten`；替换期间 `cargo xtask check` 同时运行两者。
5. **顺序**：阶段 0 决定与约定修订；1 工具 crate 骨架、QEMU 核心与 `uart_service` 试点；2 套件与主机测试按导入链自底向上替换；3 归档读取、TOML、Python 扫描与全部校验器；4 Pi 5 与夹具驱动；5 旧 Python 工具以注解标签归档。对应 system/M20/T00–T05。
6. **优先级**：阶段 2–4 期间 M07/T00、M14/T00 的生态审计暂停；恢复后新增记录的校验器一律用 Rust 编写。
7. **编号**：按 [跟踪约定](../governance/tracking.md)，system/M15–M19 已于 2026-10-11 改为 V00–V04 且不得复用，本工作取下一个未用的 system/M20。

## 取舍与复核条件

代价是约 6.7 万行 Python 的等量重写，以及校验器中 CPython `ast` 的用法改由纯 Rust 解析器承担，差异只能在双跑比对中暴露；依赖入库增加仓库体积与一次来源审查。收益是测试、工具与内核同一语言与工具链，`cargo xtask check` 不再依赖 Python 环境（解释器内夹具除外），收据解析与归档读取获得类型检查。

以下情况需要复核：某类校验器的 Python 解析在纯 Rust 解析器下无法与 CPython 一致；vendored 依赖在许可或维护上出现问题；双跑比对持续发现 Rust 版本漏检。复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

任务与依赖见 [System 计划](../../archive/plans/archive/system.md#systemm20-测试体系-rust-化)。本 ADR 不授予任何未执行项 PASS，也不改变 M07/T00、M14/T00 或任何已验收范围的状态。

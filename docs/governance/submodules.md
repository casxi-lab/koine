---
kind: governance
projects: [build, krepi, kalyx, kosmo, kyto]
---

# 跨仓库引用与版本锁定

Git submodule 保留独立仓库历史，父仓以 gitlink 记录所依赖的具体提交。`.gitmodules` 保存路径与来源；分支名不能替代验收时的提交锁定。参考 [Git 官方说明](https://git-scm.com/docs/gitsubmodules)。

## 当前与未来布局

当前有独立的规划仓库与 system 仓库，无 `.gitmodules` 或 gitlink。首步模拟在 system 内独立完成，build 记录版本与结果引用，尚未消费跨仓库源码或建立联合构建基线。

需要实际集成后，再按依赖逐项添加，建议布局如下：

```text
casxi-build/                     规划和联合基线
└── components/                       联合验收需要时才建立
    ├── system/                       casxi-system 的 submodule
    │   └── deps/
    │       ├── cas/                  casxi-cas 的 submodule
    │       └── ui/                   casxi-ui 的 submodule
    ├── hardware/                     casxi-hardware 的 submodule
    └── mechanical/                   casxi-mechanical 的 submodule
```

上图写于 2026-11-03 之前：system、cas、ui 三项现分别由 krepi、kalyx、kosmo 接替，冻结的 casxi-system 与 casxi-cas 不再作为依赖（[ADR-0017](../decisions/0017-krepi-refoundation.md)、[ADR-0024](../decisions/0024-kalyx-refoundation.md)）；hardware、mechanical 两项都由 kyto 接替，合为一个仓库（[ADR-0031](../decisions/0031-kyma-kyto-hardware-line.md)，经 [ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md) 修订：kyma 并入 kyto）。

CAS/UI 初期独立开发，不必等待 system 或 build 引用。system 在 R03/R04 实际消费它们时添加依赖；build 在首次需要可复现联合基线时再加入相应顶层项目。CAS 的第一个消费方是 krepi：`krepi/0.1/F04/T07` 以 submodule 锁定 kalyx 标签 `v0.1.0` 所指的提交，`krepi/0.1/F06/T01` 锁定 `v0.3.0` 所指的提交（ADR-0024 决策 10）。kosmo 0.1 以 crates.io 上的 `kalyx = "=0.1.0"` 取用 kalyx（[ADR-0030](../decisions/0030-kosmo-project.md) 决策 7，经 [ADR-0033](../decisions/0033-kosmo-long-term-plan.md) 修订）：这是已发布、不可变的注册表包，版本精确锁定，`Cargo.lock` 记校验和，不是 Cargo Git 引用，也不依赖兄弟 checkout。kosmo 仓库内按子功能分 crate 与工作区，crate 之间的 path 依赖指向同一仓库、同一提交中的目录，不是兄弟 checkout；kosmo 不对仓库外的路径用 path 依赖，也不用 git 依赖，不依赖 krepi 的 crate。krepi 集成 kosmo 时，kosmo 的注册表依赖与 krepi 以 submodule 锁定的 kalyx 怎样对齐，登记为 [kosmo 发现登记](../../progress/projects/kosmo-0.1.md#发现登记) 的 UD-03；ADR-0033 把它并入 kosmo 对 krepi 的依赖集对齐需求：krepi 的集成入口构建 kosmo 的 crate 时，外部包的版本（kalyx 是其中一项）与 kosmo 所锁标签提交上的锁文件一致；krepi 一侧随 krepi 0.2「R04 交互闭环」的实例化由负责人定。

system 的集成入口通过 `deps/` 内固定 checkout 的路径引用 Rust 包。CAS/UI 自己仍可独立构建测试；不依赖父目录中任意版本的兄弟 checkout，不用另一套 Cargo Git 引用绕过 submodule 锁定。krepi 的集成入口以 submodule 锁定 kosmo 的标签提交，经 `deps/` 中固定的 kosmo checkout 实现 kosmo 定义的设备端口、客户端传输与作业、文档后端的端口，构建设备上的二进制与主机 OS 后端；kosmo 不反向依赖 krepi（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)；到 krepi 目标全集 0.8「平台 ABI/SDK v1 稳定契约」时复核是否改为 krepi 发布中立的协议 crate）。

各有可执行或测试入口的 Rust workspace 提交自己的 `Cargo.lock`，验收构建/测试使用 `--locked`。system 的集成构建以 system 的锁文件为准；CAS/UI 的独立测试以各自锁文件为准，依赖库内的锁文件不会替父 workspace 锁定传递依赖。子模块提交锁定与 Cargo 依赖锁定同时记录。

依赖保持无环：CAS/UI 不反向引用 system/build，所有实现不依赖 build 的运行代码。build 不重复直接挂载 system 已锁定的 CAS/UI。

## 开发与更新顺序

1. 在独立子仓工作分支上完成实现与自身测试，记录并提交版本。
2. 在直接消费方将 submodule 更新到该提交，核对指针变化和兼容性，完成相关集成测试后提交父仓。
3. 逐层向外更新；需要联合基线时，再更新 build 的顶层指针与进度记录。
4. 共享复现前确保所有子模块提交可从所记录来源取得；有推送授权时先发布子仓提交，再发布引用它的父仓。

初始化/恢复已记录的依赖使用：

```sh
git submodule update --init --recursive
git submodule status --recursive
```

执行更新前检查各子仓的未提交改动。验收不使用 `--remote` 浮动追踪最新分支；子模块默认可能处于 detached HEAD，开展编辑前进入明确的工作分支或独立工作树。

本地依赖调试与可共享基线分别标记；不将机器专属绝对路径写入用于共享的 `.gitmodules`，不全局放宽 Git 文件协议设置。

## 联合基线记录

联合验收使用 [记录模板](../../templates/integration-record.md)，至少包括：

- 本次组合对应的 build 基线与所有递归子模块提交，检查未提交改动和指针偏差。
- Rust 工具链、启动固件、实际构建/测试入口、所用 Cargo.lock、构建配置及镜像校验和。
- 板卡/PCB 修订、实际器件、电源条件、机械模型/打印版本。
- 各仓测试记录、联合结果、未验证范围、恢复方式。

验收记录可在后续文档提交中引用被测 build 提交，避免要求文档记录其自身尚不存在的提交 SHA。

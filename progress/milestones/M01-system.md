# M01：系统裸机基础

- 日期：2026-10-08（America/Los_Angeles）
- 工作状态：IN PROGRESS
- 验证结果：QUALIFIED（首步交叉构建及 QEMU 模拟 PASS，Zero 2 WH 真机 NOT RUN）
- 范围：启动 casxi-system，先完成开发与模拟验证基线。

## 已确认

用户已准备开发板、microSD 与 3.3V USB 串口适配器，并明确要求先进行模拟验证。本次使用 QEMU virt / Cortex-A53；该模型不等于 Zero 2 WH。

## M01-01：仓库与模拟基线

- 本步骤工作状态：COMPLETE；验收范围仅为开发与模拟基线。
- 独立本地仓库：`/Users/erthoaers/Documents/Calculator/casxi-system`，初始分支 main。
- 基线提交：`d6e6f2b3110b725871ab0a82e62c472f93816709`，`feat(boot): establish the QEMU ARM64 startup baseline`；提交后工作树干净。
- 单个 Rust package、固定 Rust 1.99.0 与 Cargo.lock、no_std/softfloat、无第三方 crate。
- AArch64 EL1 启动、栈/BSS、异常向量、PL011 轮询与串口回显；`!` 触发受控 BRK，报告 ESR/ELR 并停驻。
- 格式、Clippy、release 交叉构建、ELF 入口/段边界和反汇编检查通过。
- QEMU 11.1.2 独立启动 3 次均通过启动、发送后回显和受控异常诊断；缺 ELF 与协议负向检查符合预期。
- 原始结果与方法随 system 保存：`docs/validation.md`、`tests/qemu_smoke.py`、`artifacts/qemu-smoke/20261008T073839.923765Z-55787/summary.json`。
- ELF SHA-256：`604370fc0c82e5f9af809ce0721b47a4a6f2afbfe029d4cfe2f332482121c07d`。

## 2026-10-08：Python 环境统一

- system 提交：`c779617e1d424927546102cecd8d94aa23ccf724`，`build(python): use a project-local virtual environment`。
- 用户要求 Python 工具使用 venv；system 已建立并忽略 `.venv/`，构建/测试入口统一使用 `.venv/bin/python`（Python 3.14.7）。
- 隔离环境核对、ELF 检查与 3 次 QEMU 模拟全部 PASS；新证据：system 的 `artifacts/qemu-smoke/20261008T075153.344942Z-60245/summary.json`。
- ELF 哈希与初始基线一致；真机和其余阶段状态不变。

## 剩余范围

M01 总验收尚未完成：真实固件启动链、Zero 2 WH BSP、板上串口和重复上电均 NOT RUN；计时、可恢复异常、中断及后续最小运行时基础未完成。当前只验证有效栈上的致命同步异常。

## 下一步

先审阅并复现 system 的模拟入口，随后按用户选择推进模拟中的计时/运行时基础或启动 Zero 2 WH BSP 适配；接板和写卡单独执行。本次不创建 CAS/UI/硬件/机械仓库或 submodule。

Linear 项目按实际启动建立，ID 与回读结果见 [对应记录](../linear.md)。

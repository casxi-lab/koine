# 2026-10-14 CAS 形式化工具链探查

用户要求继续 CAS 0.5.0 开发。按 [0.5 阶段状态](../../archive/cas-0.5.md) 的下一步，代理为 cas/0.5/V00/T00 与 cas/0.5/V00/T01 做了一次探查：确认 System 固定的 Lean 4、Mathlib、Charon 与 Aeneas 版本能否直接用于 casxi-cas，并对请求上下文与三份单变量多项式实现做提取试验。本记录是探查记录，不是任务验收；casxi-cas 中尚未建立工具配方、证明目录或任何收据。

## 范围与环境

- 探查目录：`projects/calculator/artifacts/cas-formal-probe/20261014T111540Z/`（相对 Repository 根，权限仅本人，约 15 GiB）。`notes/commands.jsonl` 记录每一步的命令、工作目录、完整环境、退出码、耗时与内存，`notes/downloads.jsonl` 记录下载摘要，`notes/probe-summary.txt` 为摘要，`notes/system-pins/` 为 System 固定文件的副本（casxi-system `origin/main@75dd5e11`）。
- 源码：casxi-cas `refactor/public-api` 的 `e5c877f`（干净），复制到探查目录后运行，未改任何 Git 工作树。HOME、TMPDIR、rustup、cargo、Lake 与 Mathlib 缓存均在探查目录内，没有全局安装。
- 同时有多个代理在本机构建，负载很高；耗时含竞争，不作为性能结论。

## 结果

- 工具与摘要：Lean 4.31.0 发行包、Aeneas 发行资产 `nightly-2026.10.11-d119a47`、rustup-init 1.29.0、2026-09-17 nightly 通道清单与 zstd 源码的 SHA-256 均与 System 配方一致；`lean`、`lake` 与 nightly `rustc` 的可执行文件摘要与 System 记录相同。Charon 按固定提交 `798016509139…` 构建，版本 0.1.281，可执行文件摘要与 System 记录不同（配方不登记构建产物摘要）；full-MIR sysroot 的文件名与摘要也不同。Aeneas 发行资产自带同版本的 Charon 与 Lean 后端，后端的 Lake 锁文件与 System 审查过的锁文件相同（Mathlib `fabf563a`）。
- 后端准备：`lake exe cache get` 下载并解开 8,542 个 Mathlib 缓存文件（压缩 432 MB），`lake build Aeneas` 随即完成，`import Aeneas` 的冒烟文件可编译。
- 请求上下文：以 `context` 为起点、其余全部不透明、并把 `with_command`、`begin_call_frame` 与 `call_frames` 设为不透明时，Charon、未打补丁的 Aeneas 与 Lean 编译全部成功，得到 `charge`、`charge_work`、`limit`、`bits`、`deadline_exceeded`、调用帧核算等函数的真实 Lean 定义，另有 32 个外部公理（`Instant`、原子类型、`Arc`、`format!` 等），没有 `sorry`。不排除这三个函数时，闭包参数与返回借用的闭包使 Aeneas 与 Lean 失败。
- 三份单变量多项式实现（有理数、数域、素域分解工具）均未能完成提取：
  - 主要障碍是循环内的提前返回、`?`、跨层 `break`/`continue`，而每个含 `context.charge(..)?` 的循环都会触发；其次是返回借用的闭包、把函数项当作值、`impl FnOnce(&mut Context)` 参数、嵌套借用、`derive(Clone, Copy)` 在模块根下引出的 `TrivialClone` 内部错误，以及读取不透明枚举判别式。
  - Lean 侧：参数名 `context` 与生成的命名空间 `context` 冲突，有理数多项式一项就有 66 个错误；数域代码的参数名是 `c`，没有这一冲突。Aeneas 的 Lean 库缺少 `Iterator` 的 `map`、`rev`、`peekable` 等模型。
  - `num-bigint`、`num-rational`、`BTreeMap`、`String`、`Arc`、`Instant` 与原子类型以不透明类型加公理出现，需要登记模型。
- 整 crate 提取：内存耗尽，`charon-driver` 在约 84 GB 时被系统终止；必须按目标限定提取范围。
- 与生产工具链：crate 在 nightly-2026-09-17 下 `cargo check`（含全部 target 与特性）无警告通过。

## 与 System 设置的差异

- 使用未打补丁的 Aeneas 发行二进制，没有 System 的 OCaml/opam 源码构建与 option-unwrap-mut 补丁，也没有资格回归与安装封存；本次失败均与该补丁无关。
- casxi-cas 的依赖有构建脚本，须用 `charon cargo`；显式 `--sysroot` 会破坏宿主构建脚本，sysroot 改经 `CHARON_MIRI_SYSROOTS` 传入。
- Mathlib 缓存需显式 `lake exe cache get`；`rustup toolchain install` 会把私有 rustup 自更新到 1.29.1，配方应加 `--no-self-update`。

## 对后续任务的影响

- cas/0.5/V00/T00：System 的固定版本可以直接复用，差异如上；仍需在 casxi-cas 建立配方、准备步骤、资格回归与干净环境重建记录。
- cas/0.5/V00/T01：提取须按目标限定根、默认不透明并设内存上限；请求上下文的限定配置已可作为首个目标。外部模型清单以本次出现的公理为起点。
- cas/0.5/F00/T01：约定把 `Context` 参数统一命名为 `context`，但这会与生成的 Lean 命名空间冲突。实施前须在重命名私有模块 `context`、给 Aeneas 打补丁或调整约定之间作出选择。
- cas/0.5/F01 起的地基实现：要么把待证明代码写成工具支持的形状（循环内不提前返回、不用返回借用的闭包等），要么推进窄范围的工具适配。按 [ADR-0010](../../../../docs/decisions/0010-cas-foundations-and-formal-verification.md) 的复核条件，若关键组件无法提取且窄工具适配不可行，须复核该决策；本次只说明多项式实现在现有写法下无法提取，尚不构成这一结论。

## 未覆盖项

- 没有资格回归、安装封存、证明目录、目标登记或 required 门；没有编写任何规格或定理。
- 探查目录保留以便后续复用工具与缓存；它不是受审查的安装，不能作为证明收据。
- 未同步 Linear。

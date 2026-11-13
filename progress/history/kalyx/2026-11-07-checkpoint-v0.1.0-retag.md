---
kind: checkpoint
date: 2026-11-07
tag: kalyx@v0.1.0
commit: kalyx@f9ca441
---

# 检查点记录：kalyx v0.1.0（阶段门，重打）

- 日期：2026-11-07（America/Los_Angeles）。
- 核对方式：
  - 核对由当时不持有活动任务的会话进行，只核对已有收据，不另行运行。核对与打标签不是任务。
  - 7 个核对代理各自独立核对一项，另有 1 个完整性审查，会话再逐项复核。
  - 负责人在会话中看过核对结果与修订后的标签说明，同意重打、重建 release 并发布到 crates.io。
- 标签：kalyx 注释标签 `v0.1.0`，标签对象 `f86d501`，指向 main 合并提交 `f9ca441`（kalyx PR #20）。授权依据为 ADR-0024 与 [kalyx 交付计划](../../../plans/kalyx.md#标签与滚动实例化)。
- 例外：
  - 首次打的 `v0.1.0`（标签对象 `989293c` → `b07e0c5`）已按负责人决定撤回。这是“已打的标签不移动、不删除”的一次例外，理由与范围见 [F00/T03 开工记录](2026-11-07-f00-t03-start.md)。
  - [首次检查点记录](2026-11-07-checkpoint-v0.1.0.md) 不改写，本记录取代它作为 `v0.1.0` 的收据。首次记录有两处不足，在此更正：
    - 它说标签说明逐组件写明了 OPEN 数，实际前两个组件漏写；
    - 它缺少计划要求的 `vectors/r02.tsv @ <SHA>`、主机资源画像位置与 PR 数三项。
- 依据：[0.1 阶段计划](../../../plans/kalyx-0.1.md#阶段门) 的阶段门七项，任务数 15。

## 阶段门核对

1. **15 个任务全部 COMPLETE。**
   - 状态页 15 行都是 COMPLETE / PASS，3 个里程碑都已关闭。
   - 各行引用的 PR 都已合并，引用的 main CI 都通过。
   - 最后一个结案记录在 casxi-build #237。
2. **标签提交上的 CI。**
   - `f9ca441` 上的 main CI 运行 42440588377 第 1 次就通过：job `cargo xtask check`（128608771908）在 `ubuntu-24.04-arm` 上运行。
   - CodeQL 运行 42440588526 通过，代码扫描告警 0 条。
3. **重放与夹具。** 同一次 CI 中：
   - `every_vector_of_r02_replays_through_the_command_entry` 通过，重放 58 条；
   - `tests/host_fixtures.rs` 的 4 个夹具都通过。
4. **冻结的 std 放行表与输出格式。**
   - std 放行表：`guard/std-paths.txt @ f9ca441`，38 条，CI 中 guard 也报告 38 条。该文件与 `b07e0c5` 上的相同（blob `b8654c6`）。
   - 输出字节格式：以 `f9ca441` 上的 `docs/semantics.md` 为准。
5. **R02 契约。**
   - 各项都已由任务行交付：F02/T01 D5、F02/T02 D2、F00/T00 D3–D4、F01/T02 D2、F02/T03 D3、F02/T02 D4。
   - `src/` 的树在 `b07e0c5` 与 `f9ca441` 上相同（`b404448`）。`b07e0c5` 之后只改了 `Cargo.toml` 的发布元数据（#19）与 `tests/cli.rs`（#20）。
   - 同一次 CI 中，`kalyx-allocation` 报告 5,800 次运行都没有留下字节，guard 也通过。
6. **版本号。**
   - `f9ca441` 上 `Cargo.toml` 与 `Cargo.lock` 中 kalyx 的版本都是 `0.1.0`。
   - `--version` 输出 `CARGO_PKG_VERSION`。CI 中 `version_writes_the_package_version` 通过，构建行为 `Compiling kalyx v0.1.0`。
7. **标签说明。**
   - 逐组件写明等级与 OPEN 数（都是 0），并按组件表写出 0.2 计划的 A3 与 A2 升级，不写“已验证”。组件清单取 `f9ca441` 上 `docs/architecture.md` 的组件表，共 10 个组件。
   - 相对首次的说明，改动有四处：
     - 补上前两个组件的 OPEN 数；
     - “line format”改为“output lines”，因为文档中 line format 指 CLI 行模式的输入；
     - 概要补上错误与上下文；
     - 末段说明它替换了撤回的标签。

## 计划要求的记录项

- 标签与提交：`v0.1.0`（`f86d501`）→ `f9ca441`。
- `vectors/r02.tsv @ f9ca441，58 条`。
  - 文件最后改于 `7eba777`（kalyx #10，F00/T02 改为纯 TSV，58 条内容不变）。
  - 状态页 F00/T01 行的 `89f0630` 是首次冻结时的提交。
- std 放行表：38 条。
- 主机资源画像：kalyx `docs/resource-profile.md @ f9ca441`。测量主机为 Apple M2 Pro、macOS 26.5.2、rustc 1.99.0。
- 组件等级：
  - 仓库检查与 guard：A0；
  - 答案向量：A0；
  - 错误与结果状态：A1；
  - 上下文与限额：A1；
  - 精确数与 $\mathbb{Q}$ 上的系数域 trait：A0；
  - 项核心与规范形：A1；
  - 解析器：A1；
  - $\mathbb{Q}[x]$ 与展开、求导：A0；
  - 命令入口与输出序列化：A1；
  - 命令行程序：A0。

  OPEN 都是 0。
- PR 数：17 个，实例化预算 25 个，计划变更阈值 37 个。
  - 计入的是 kalyx #5–#20 共 16 个，加上 casxi-build #198（F01/T00）1 个。
  - ADR-0026、ADR-0027 只记录负责人决策，按 TS-03 不计。

## 发布

- GitHub release `v0.1.0`，标题 kalyx 0.1.0，正文与标签说明相同。
- crates.io 上的 `kalyx 0.1.0`：
  - 在 `f9ca441` 的干净检出上用 `cargo publish --locked` 发布，没有加 `--allow-dirty`。发布前在同一检出上先做 dry run，通过。
  - 包内 88 个文件，压缩后 455.1 KiB；包中的 `.cargo_vcs_info.json` 记为 `f9ca441`。
  - crates.io 校验和 `14c8d563…`，许可证 MIT。
- 发布用的是负责人在本机 `cargo login` 保存的凭据，会话没有读取 token。

## 之后

- 版本号：按交付计划，标签之后 kalyx 的第一个合并把包版本改为 `0.2.0-dev.1`。
  - 这个 PR 目前没有任务行。
  - 负责人决定 0.2 实例化之前（此前须先决定 OD-C01），kalyx 不合并。
- krepi：
  - `krepi/0.1/F04/T07` 锁定 `v0.1.0` 所指的提交，现在是 `f9ca441`。
  - 首次标签与本次重打都已通知 krepi 会话。
  - 取到过旧标签的检出需要执行 `git fetch --tags --force`。
- 发现登记中的 CD-01 至 CD-03 待负责人排入队列。
- [0.1 阶段计划](../../../plans/kalyx-0.1.md) F00 一节的退出条件原写“本节 2 个任务”，随本记录的 PR 改为 4 个。

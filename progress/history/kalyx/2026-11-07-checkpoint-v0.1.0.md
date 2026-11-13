---
kind: checkpoint
date: 2026-11-07
tag: kalyx@v0.1.0
commit: kalyx@b07e0c5
---

# 检查点记录：kalyx v0.1.0（阶段门）

- 日期：2026-11-07（America/Los_Angeles）。核对由当时不持有活动任务的会话进行，只核对已有收据，不另行运行；核对与打标签不是任务。负责人在会话中看过核对结果后，同意打标签。
- 标签：kalyx 注释标签 `v0.1.0`，标签对象 `989293c`，指向 main 合并提交 `b07e0c5`（kalyx PR #18）。授权依据为 ADR-0024 与 [kalyx 交付计划](../../../plans/kalyx.md#标签与滚动实例化)。
- 依据：[0.1 阶段计划](../../../plans/kalyx-0.1.md#阶段门)的阶段门七项。

## 阶段门核对

1. **13 个任务全部 COMPLETE。** 状态页 F00/T00–F02/T03 共 13 行都是 COMPLETE / PASS，最后一个结案记录在 casxi-build #231。
2. **标签提交上的 CI。** `b07e0c5` 上的 main CI 运行 42436213385，job `cargo xtask check` 在 `ubuntu-24.04-arm` 上通过；CodeQL 运行 42436213533 也通过。
3. **重放与夹具。** 同一次 CI 中：
   - `every_vector_of_r02_replays_through_the_command_entry` 通过，58 条按显式限额重放（[F02/T03 批 1](2026-11-07-f02-t03-batch1.md) D1）；
   - `tests/host_fixtures.rs` 的 4 个夹具都通过（D2）。
4. **冻结的 std 放行表与输出格式。**
   - std 放行表：`guard/std-paths.txt` @ `b07e0c5`，38 条（F02/T03 D5）。CI 中 guard 也报告 38 条。
   - 输出字节格式：以 `b07e0c5` 上的 `docs/semantics.md` 为准（F02/T01 D2）。
5. **R02 契约。** 各项都已由任务行交付：
   - 公开的命令入口接受截止时间与取消，契约经 krepi 会签、负责人批准（[F02/T01](2026-11-07-f02-t01-batch1.md) D5、D6）；
   - 输出只经库的序列化函数产生（[F02/T02](2026-11-07-f02-t02-batch1.md) D2）；
   - 只走精确计算，不用线程、哈希容器、`SystemTime`、`thread_local!`、`catch_unwind` 与 libm 超越函数。由 guard 检查非测试代码（F00/T00 D3、D4），同一次 CI 的 guard 步骤通过；
   - 时钟可注入（F01/T02 D2）；
   - 58 条各重复 100 次后回到基线。同一次 CI 的 `kalyx-allocation` 步骤报告 5,800 次运行都没有留下字节（F02/T03 D3）；
   - std 接口限于 krepi 的放行表，guard 条目没有增加（F02/T02 D4）。
6. **版本号。** `b07e0c5` 上 `Cargo.toml` 的版本是 `0.1.0`；`kalyx --version` 输出 `kalyx 0.1.0`，由同一棵树构建，与 PR 分支 `fae8b4a` 的树相同。
7. **标签说明。** 逐组件写明等级与 OPEN 数，不写“已验证”。组件清单取 `b07e0c5` 上 `docs/architecture.md` 的组件表。说明全文见下。

## 标签说明（与 kalyx 标签相同）

```text
kalyx 0.1.0

The foundations of kalyx and its first slice: exact rational arithmetic,
the term core with its canonical forms, the parser, univariate polynomials
over Q with expansion and differentiation, the command entry with its line
format, and the command-line program.

Verification tiers, from the component table of docs/architecture.md at
this commit. No component is proved: no proof target is registered, so no
proof obligation is open.

- Repository checks and guard: A0
- Answer vectors taken from the earlier implementation: A0
- Errors and result states: A1, 0 open obligations
- Context and limits: A1, 0 open obligations
- Exact numbers and the coefficient-field trait over Q: A0, 0 open obligations
- Term core and canonical forms: A1, 0 open obligations
- Parser: A1, 0 open obligations
- Univariate polynomials over Q with expansion and differentiation: A0, 0 open obligations
- Command entry and output serialization: A1, 0 open obligations
- Command-line program: A0, 0 open obligations

The output byte format is docs/semantics.md at this commit, and the
standard-library interfaces are limited to guard/std-paths.txt at this
commit, 38 entries. The 58 answer vectors of vectors/r02.tsv replay through
the command entry, and each of them, run 100 times, leaves no memory behind.
```

## 之后

- 按交付计划，标签之后 kalyx 的第一个合并把包版本改为 `0.2.0-dev.1`。
- 0.2 按滚动实例化另行实例化。OD-C01 须在 0.2 实例化之前决定。
- krepi 的 `krepi/0.1/F04/T07` 锁定 `v0.1.0` 所指的提交；`krepi/0.1/F06/T01` 锁定 `v0.3.0`。
- 0.1 的发现登记 CD-01、CD-02、CD-03 待负责人排入队列。

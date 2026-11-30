---
kind: checkpoint
date: 2026-11-30
tag: kosmo@v0.1.0-dev.1
commit: kosmo@1950a5a
resolves: [OD-U51, UD-63]
findings: [UD-108]
---

# 检查点记录：kosmo v0.1.0-dev.1

- 日期：2026-11-30（America/Los_Angeles）。核对由本线会话进行，第 7 项的公告作业由它手动触发，其余只读已有收据；重核时它还持有 `kosmo/0.1/F00/T06`。核对与打标签不是任务。
- 标签：注释标签 `v0.1.0-dev.1`，标签对象 `29b7c2ce`，指向 main 的合并提交 `1950a5ab1ac7b095dbd0ece492af8a43e13990d5`（kosmo#47），标签对象的时间 2026-11-30T13:33:05Z，在 koine#768 合并（13:32:50Z）之后，GitHub 回读一致。依据是[交付计划](../../../plans/kosmo.md#标签与滚动实例化)的“标签”一条与 [dev.1 检查点门](../../../plans/kosmo-0.1.md#版本检查点)。
- 授权：会话先在 `fe165fc` 上核对，第 1–6 项满足，组件表 xtask 一行的证据仍是 `planned`。负责人经提问工具选「授权打标签 (Recommended)」（未取“暂不打”），并把第 7 项的“全部 crate”读作布局表的 16 个 crate（OD-U51）。xtask 一行先由新增的 `kosmo/0.1/F00/T06` 补上（OD-U50，[关闭记录](2026-11-30-f00-t06-close.md)），标签因此打在它的合并提交上，第 2–3、5、7 项照新的运行重核。原文与原始输出在项目组工件目录 `kosmo/0.1-checkpoint-dev1/`，不入库。

## 检查点门核对

1. **24 个任务 COMPLETE。** `koine@1d1c2696:progress/projects/kosmo-0.1.md:30-32`、`:34-46`、`:50-57` 都是 COMPLETE / PASS，各有关闭记录，最后是 `kosmo/0.1/F00/T06`。
2. **CI。** `1950a5a` 的运行 46425763664：作业 `cargo xtask check` success，日志第 17 行 `Image: ubuntu-24.04-arm`，第 5012 行 `check passed`；收据的 `commit` 为 `1950a5a`，前后都干净。CodeQL 运行 46425763865 也 success。
3. **用户能力。** 同一运行中通过（日志行号）：
   - `kosmo/0.1/F03/T02` D5 的 `the_session_writes_the_expected_output_in_two_runs`（3010）；
   - `kosmo/0.1/F03/T01` D1–D3 的 `the_derivative_of_x_cubed_equals_three_x_squared_by_structure`（1775）与 `resubmitted_input.rs` 的 4 个测试（2273、2274、2276、2277）；
   - `kosmo/0.1/F07/T00` D2 的两个脚本测试（4985、4986，三层记录逐字节相同）与 D3 的调用关系测试（4976），都在 desktop 的探针一遍。
4. **组件证据。** `kosmo@1950a5a:docs/architecture.md:4256-4275` 的 20 行都有证据：4 行 A1、16 行 A0，与计划相符。`:4276-4289` 的 14 行属 `v0.1.0`，仍是 `planned`，在标签说明中列为未完成、不写等级。
5. **依赖与布局。** fetch、deps 两步按两个目标平台通过，goldens 一步核对 2 款字体。`fe165fc` 到 `1950a5a` 只改 `docs/architecture.md`。依赖清单（文件 @ `kosmo@1950a5a`，crates.io 包数，各与同目录 `allowlist.toml` 逐项相同）：
   - `xtask/Cargo.lock` 35；
   - `display/Cargo.lock` 0（只有 `kosmo-types`）；
   - `framework/Cargo.lock` 87；
   - `desktop/Cargo.lock` 87。

   git 依赖与 krepi 的包为 0；许可例外 2 个包（3 条），构建脚本例外 0。每周公告作业有 3 次运行（46089256181、46415420552、46427530204），都是手动触发；排程的第一次（11-30T09:41Z）没有出现，登记为 UD-108。
6. **跨项目。**
   - IF-03 约定：kalyx 会话会签（[答复](2026-11-15-kalyx-cosign-reply.md)），负责人批准，casxi-build#436 → `c016863`。
   - IF-12 v1：`kosmo@0596d5e7698b199d1791e82ab5c1fdcc0e027f6d:docs/requirements/typed-values.md`，9 条，koine#632 → `ed590620`。
   - 提案：casxi-build#327 → `00cd3d2`。
   - 显示协议 v0、设备端口假设与需求 v1 属 `v0.1.0`。
7. **版本号与公告。** 布局表的 16 个 crate 都是 `0.1.0-dev.1`，`version.rs` 的测试核对 `kosmo --version`（3049）；工具工作区 xtask 为 `0.0.0`，按 OD-U51 不计。公告：运行 46427530204（`1950a5a`）以 cargo-audit 0.23.0 核对四个锁文件，公告库提交 `8cfccd2c20916f01964332b40623bc7cb8e1f211`，1,591 条公告，审计输出（第 761–784 行）没有公告与 warning。撤回的版本也以 warning 报告（`kosmo@1950a5a:CONTRIBUTING.md:1172-1174`），所以四个锁文件没有被撤回的版本，UD-63 照它写的门前核对处置。

## PR 数

24 个任务按记录用 42 个（kosmo 38、koine 4），上限之和 50，提示线 75，未超出。

## 标签说明（与 kosmo 标签相同）

```text
kosmo 0.1.0-dev.1

The first checkpoint of kosmo 0.1: a one-line calculator on kosmo's own
framework, driven by event scripts on the headless backend, and the
line-mode terminal of the kosmo program. Under them: one-line formula
input, its conversion into the linear text of kalyx 0.1.0, exact
display, the versioned host job layer, the Scratchpad, and the
foundations of the framework.

It runs only on a host computer and opens no window: the calculator
runs on the headless backend, and the terminal reads standard input.
Nothing of it runs on the device yet, and no device acceptance has
taken place.

Levels, from the component table of docs/architecture.md at this commit.
A0 is tested; A1 is contract tested: numbered requirements, a contract,
and contract tests with negative cases. No component is at A2.

- Workspace base, layout and supply-chain checks (xtask): A0
- Line-mode terminal frontend (kosmo): A0
- One-line editing structure (kosmo-math-model): A1
- Exact display (kosmo-math-model, kosmo-math-kalyx): A0
- Formula conversion: linear text, range mapping, read-back
  (kosmo-math-kalyx): A1
- Job layer and protocol stub (kosmo-jobs, kosmo-math-kalyx): A1
- Scratchpad (kosmo-scratchpad): A0
- SDK facade (kosmo-sdk): A0
- Shared types (kosmo-types): A0
- Framework runtime (kosmo-ui): A0
- Layout (kosmo-ui): A0
- Accessibility tree and test queries (kosmo-ui, kosmo-testkit): A0
- Rendering (kosmo-render): A0
- Text, with Fira Sans and Fira Mono (kosmo-text): A0
- Platform interface and conformance suite (kosmo-platform,
  kosmo-testkit): A1
- Headless backend (kosmo-backend-headless): A0, passing the platform
  conformance suite
- Test support (kosmo-testkit): A0
- Basic controls (kosmo-controls): A0
- Math controls (kosmo-math-controls): A0
- One-line calculator (kosmo-calc): A0

Not complete at this tag, without a level; their crates do not exist yet:

- Display protocol v0 (provisional) codec and conformance-suite skeleton
- View tree and stacking order
- Focus routing and focus generation
- Surface and buffer lifecycle
- Software compositing
- Session and device ports
- Input pipeline and key maps
- Headless server backend
- Nested backend
- Client library and client transport
- Display server backend
- Window policy module
- Shell
- Privileged shell extension

The hosted check, cargo xtask check on ubuntu-24.04-arm, passed at this
commit in run 46425763664. In it, a checked-in terminal session gives
the expected output byte for byte; a line resubmitted while its old job
is cancelled or its result arrives late gives the expected Scratchpad
record, in two runs and in 100 repetitions; the calculator replays both
cases from event scripts, and its view-model records, display lists and
pixel digests equal the expected records byte for byte; and a
call-relation test reaches eight public entries of the framework from
the calculator.

Every crate of layout.toml is at 0.1.0-dev.1, and kosmo --version
prints "kosmo 0.1.0-dev.1". External packages come only from crates.io,
pinned exactly, and equal the allowlists: 35 for xtask, 0 for display,
87 for framework and 87 for desktop. Before this tag, cargo-audit 0.23.0
found no advisory and no warning in the four lock files, with the
RustSec advisory database at commit
8cfccd2c20916f01964332b40623bc7cb8e1f211 (run 46427530204).
```

## 之后

- 照 [版本号](../../../plans/kosmo-0.1.md#版本检查点) 一条，标签之后 kosmo 的第一个合并把版本改为 `0.1.0`。
- 状态页的版本检查点一行链接本记录。
- 级 0 审查（1 轮、1 个视角，对准 `afd85c92`）：approve-with-changes，8 条都采纳。

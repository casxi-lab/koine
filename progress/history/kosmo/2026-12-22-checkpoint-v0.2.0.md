---
kind: checkpoint
date: 2026-12-22
tag: kosmo@v0.2.0
commit: kosmo@611f599
---

# 检查点记录：kosmo v0.2.0

- 日期：2026-12-22（LA）；`F08/T00` 合后核对（非任务），托管跑公告，余只读收据。
- 标签：`v0.2.0`（对象 `f67ee1a3027fd5b3f5dd22562ed96538f9b72d4e`）→ `611f5992b2e9629f9796ec74b738554cb7dddada`（`kosmo#115`），`2026-12-22T17:15:11Z`（晚于 `koine#1513`），GitHub 回读一致；不发 crates.io/Release。据[交付计划](../../../plans/kosmo.md#标签与滚动实例化)、[阶段门](../../../plans/kosmo-0.2.md#阶段门)。
- 授权：不登号（OD-D543–OD-D545），`kosmo/owner-answers/owner-answers-kosmo-20261222T1715Z.json`（`920ce8d374acc1c4ea14db0bdb260f8aa108f2df1111337552da376dbb4cf080`）；不预授权 0.3；原件在 `kosmo/0.2-checkpoint-v020/`。

## 阶段门核对

1. **能力（`51102504480` 同运行）。** 5 VM（双跑逐字节等于期望）：`menus_dialogs_vm` 6/6(9852)、`palette_vm` 8/8(9874)、`clipboard_vm` 2/2(9797)、`trusted_presentation_vm` 2/2(9975)、`reconnect_kill` 7/7(10098)+`reconnect_vm` 2/2(9890)、`undo` 2/2(`display_server_e2e` 10044:10053,10054)。8 UC 全 1/1：`undo`(10122)、`grid`(10074)、`menus_dialogs`(9844)、`frame_clock`(10067)、`palette`(9866)、`clipboard`(9789)、`logical_outputs`(9836)、`reconnect`(10090)。
2. **组件。** 剪贴板/标示/截屏纯核 A1（`F01/T03`–`T04`，穷举 0 违反、向量入库）；重连(`F07/T00`)、洪泛(`F05/T00`)、帧时钟(`F04/T00`)过；`kosmo@611f5992:docs/architecture.md:4643-4681` 39 行（23 A0、15 A1、1 未完 A1 `kosmo-scene` 延 0.5；`kosmo-shell` 3 项 planned）。
3. **跨项目。** `ADR-0089`(`F00/T01`)；`ADR-0051` 第 1 条截至 `611f5992` 未触发；`UD-59` `kosmo@26059b19:docs/requirements/display-and-devices.md`(65)；`IF-20` `kosmo@213f8f29:docs/features/display/server.md`(3)；`IF-12` 13 行 0 变(`F05/T01`)；`IF-23` `4902094c`+再登记 `kosmo@611f5992:docs/features/display/proto.md`(告 `Krepi 0.1` `seq 8512`)。
4. **覆盖。** `F08/T00` D4 `f08-t00-d4-coverage.tsv` 38/38 缺 0（11 Wayland、6 纯核 K9/15/21、3 追踪点、15 新控件+a11y、32 crate、4 放行+2 字体+27 受信 `.px`、7 `MANIFEST` 131 金样）。
5. **任务。** 台账 22/22 `COMPLETE|PASS`（`F08/T00` `koine#1513`→`f8999a87`，`seq 8651`），无复核行。
6. **CI。** `check` `51102504480`（`ubuntu-24.04-arm`，`611f5992`）`success`：**932.768 s**（<16m<20m；`layout 53.221`/`fmt 6.789`/`clippy 82.500`/`test 784.282`〔`xtask 179.226`/`display 68.505`/`framework 141.668`/`desktop 52.416`/probes `51.339`/`131.371`/`136.029`/hooks `16.410`/`1.068`/cap `6.246`〕；`OD-U133`；L10208、Xvfb L10327 过）；`CodeQL` `51102504433` 绿。
7. **依赖/版本/公告。** `F08/T00` D1–D3 过；32 crate `0.2.0`/`publish=false`，`xtask 0.0.0`，`version.rs`(9984) 过。4 锁 `@ 611f5992`：`display/Cargo.lock` 184(放行 81+4,`e415c2df5280`)、`framework/Cargo.lock` 104(放行 87+1,`eb79c5ca6edc`)、`desktop/Cargo.lock` 107(放行 87+1,`71063fb6ba83`)、`xtask/Cargo.lock` 36(放行 35+1,`3e795ff20f47`)。`advisories.yml` `51117942033`（`611f5992`，`cargo-audit 0.23.0`，`advisory-db@29d9e4e844651b31bd6068413007e75158cdb6e4`，1,683 条）`success`：4 锁全 **0 漏洞 0 警告**。

## PR 数

0.2 全部 22 任务实耗 **46 / 59 PR**（`kosmo#72–#115` 44 + `F00/T01`/`T03` 2 ADR PR），低于预算 59 与 1.5× 止损 88.5。

## 标签说明（与 kosmo 标签相同）

```text
kosmo 0.2.0

The final checkpoint and stage gate of kosmo 0.2: the display stack and
framework interactive extensions running on a host computer, including
protocol v0 compatible 0.2 extensions (36 conformance requirements and 19-row
Wayland mapping table), three new pure state-machine cores (clipboard
mediation, trusted indicator, and screenshot authorization), server trusted
presentation and capture gating, per-client bounded queues and flood fairness,
client reconnect and view reconstruction after server loss, server frame
scheduling with presentation feedback and three trace points, unified
framework frame clock, two-level focus, 20 basic controls with grids, font
scales, high contrast, and static localization, interactive overlay menus,
modal dialogs, command palette, logical output management, one-line undo and
redo, and cross-client clipboard copy and paste.

It runs only on a host computer (in a terminal in line mode, headlessly, or
in a host preview window through the nested display server). On a host in
0.2, there is no two-dimensional formula editing, no approximate result
display, and no running on the target device; nothing runs on target hardware
yet, and no device acceptance has taken place.

Levels, copied from the component table of docs/architecture.md at this
commit. A0 is tested; A1 is contract tested: numbered requirements, a
contract, and contract tests with negative cases (plus fuzz tests and/or
bounded exhaustive enumeration with frozen vectors where noted). No component
is at A2, and no component is claimed verified.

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
- Static localization (kosmo-ui): A0
- Accessibility tree and test queries (kosmo-ui, kosmo-testkit): A0
- Rendering (kosmo-render): A0
- Text, with parley, icu_segmenter, and Fira Sans / Fira Mono (kosmo-text): A0
- Platform interface (ten traits) and conformance suite (kosmo-platform,
  kosmo-testkit): A1
- Headless backend (kosmo-backend-headless): A0, passing the platform
  conformance suite
- Test support (kosmo-testkit): A0
- Basic controls: 20 controls (kosmo-controls): A0
- Math controls (kosmo-math-controls): A0
- One-line calculator (kosmo-calc): A0
- Display protocol v0 (provisional) codec and conformance suite
  (kosmo-proto, kosmo-proto-conformance): A1, with fuzz tests
- Focus routing and focus generation (kosmo-focus): A1, with bounded
  exhaustive enumeration and frozen vectors
- Surface and buffer lifecycle (kosmo-surface): A1, with bounded
  exhaustive enumeration and frozen vectors
- Clipboard mediation (kosmo-clipboard, kosmo-server, kosmo-client,
  kosmo-backend-display, kosmo-ui, kosmo-calc): A1, with bounded exhaustive
  enumeration and frozen vectors for the pure core
- Trusted indicator (kosmo-indicator): A1, with bounded exhaustive
  enumeration and frozen vectors
- Screenshot authorization (kosmo-capture, kosmo-server): A1, with bounded
  exhaustive enumeration and frozen vectors for the pure core
- Trusted presentation (kosmo-server): A1
- Software compositing (kosmo-compositor): A0
- Session and device ports (kosmo-server): A1, with fuzz tests of inbound
  messages
- Input pipeline and key maps (kosmo-server): A0
- Headless server backend (kosmo-server-headless): A0, passing the session
  and device port suite
- Nested backend (kosmo-server-host): A0
- Client library and client transport (kosmo-client): A1
- Display server backend (kosmo-backend-display): A1
- Window policy module (kosmo-wm): A0
- Shell: skeleton, switch and stop entries, lifecycle presentation, status
  area, notifications, interactive overlay menus/dialogs, logical output
  management, crash recovery (kosmo-shell): A0 (live status-area data
  sources, notification protocol, and trusted-path system dialogs remain
  planned)
- Privileged shell extension (kosmo-proto, kosmo-server, kosmo-client): A1,
  with fuzz tests of extension message decoding

Delivered, not yet complete at its level:

- View tree and stacking order (kosmo-scene): delivered with numbered
  requirements, contract, and positive and negative tests; not yet complete
  at A1 because bounded exhaustive enumeration and frozen vectors are
  deferred to 0.5.
```

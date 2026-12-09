---
kind: checkpoint
date: 2026-12-09
tag: kosmo@v0.1.0
commit: kosmo@0849fab
resolves: [OD-U115]
findings: [UD-116]
---

# 检查点记录：kosmo v0.1.0

- 日期：2026-12-09（America/Los_Angeles）；`F05/T00` 关闭后核对（无活动任务），手动跑公告，余只读收据；非任务。
- 标签：注释标签 `v0.1.0`（对象 `0eda0850`）→ `0849fab94c36808731b00972f890f2c70a5d1d08`（kosmo#71），`2026-12-09T09:44:09Z`（晚于 koine#1071 `07:17:23Z`），GitHub 回读一致；不发 crates.io/Release。据[交付计划](../../../plans/kosmo.md#标签与滚动实例化)、[阶段门](../../../plans/kosmo-0.1.md#阶段门)。
- 授权：OD-U115（`owner-answers-kosmo-20261209T0941Z.json`，`9d560913`，`09:41:33Z` 前）授权打标，接受 `xtask` 3 不可达漏洞与 4 锁 `serde* 1.0.229` yanked 警告，登 `UD-116`（DEFERRED）交 0.2 首任务；原件在 `kosmo/0.1-checkpoint-v010/`。

## 检查点门核对

1. **39 任务 COMPLETE。** `koine@2ceafd6e:progress/projects/kosmo-0.1.md:15-24`、`30-68` 全 COMPLETE/PASS（末项 `F05/T00`，`koine#1071`→`d1c7957d`），0 OPEN；`F04/T03` D4、`F05/T00` D5 核 18 条复核 0 不合。
2. **CI。** `check` `48237418966`(success)：L17 `ubuntu-24.04-arm`，L7497 `check passed`，L7619–7624 Xvfb 过；收据 `commit=0849fab94c36808731b00972f890f2c70a5d1d08`，前后干净(10/10)。`CodeQL` `48237418396` success。
3. **用户能力（`48237418966` 行）。** dev.1：`session.rs`(7299)、`derivative_by_structure.rs`(6086)、`resubmitted_input.rs` 5/5(6581–6590)、`resubmitted_line.rs` 4/4(7422–7430)、`call_relations.rs`(7395–7400)、`calculator.rs`(7271–7276)；`F07/T01`：`display_server_e2e.rs` 5/5(7410–7420)、`display_disconnect.rs` 3/3(7286–7294)；`F09/T01–T02`：`d3_shell_scripts.rs` 5/5(7455–7465)、`shell_switch_stop.rs` 8/8(7325–7338)、`shell_lifecycle_trusted.rs` 6/6(7303–7314)、`shell_status_notifications.rs` 2/2(7316–7323)；`F08/T05`：`d2_nested_conformance.rs` 7/7(5214–5225)、`d3_xvfb_smoke.rs` 1/1(7619–7624)。
4. **组件与调用关系。** `kosmo@0849fab9:docs/architecture.md:4292-4325` 34 行：22 A0、11 A1；L4313 `kosmo-scene` 标 `bounded exhaustive enumeration planned`（UD-109/OD-U110 延 0.5 Z07），标签按 `:4284-4287` 单列。探针遍：`display_call_relations.rs` 12(7402–7408)、`desktop_call_relations.rs` 10(7278–7284)。
5. **依赖与布局。** `48237418966`：`layout`(179–180，29 crate)、`goldens`(181–183，68 金样+2 字体)、`fetch`(184)、`deps`(329–342) 过。4 锁同 `F05/T00` D3(`kosmo@0849fab9`，放行包)：`xtask/Cargo.lock` 35、`display/Cargo.lock` 81(纯核心/导出 0 外部，窗口库限 `kosmo-server-host`)、`framework/Cargo.lock` 87、`desktop/Cargo.lock` 87。
6. **跨项目与锁定面。** `F05/T00` D4 核 IF-03(11)/L1–L12 23/23 一致，D5 过。登记：IF-03 `casxi-build#436`→`c016863`([答复](2026-11-15-kalyx-cosign-reply.md))；IF-12 v1 `kosmo@0596d5e7:docs/requirements/typed-values.md`(9，`koine#632`)；提案 `casxi-build#327`→`00cd3d2`；IF-23 v0(暂定) `kosmo@dc0f347f:docs/features/display/proto.md`(8 对象 34 消息) 与 IF-24 端口假设 `kosmo@dc0f347f:docs/architecture.md`、`:display/server/src/ports.rs`(`koine#1044`)；需求 v1 `kosmo@59a3d6b2:docs/requirements/display-and-devices.md`(64，`casxi-build#458`)。
7. **版本与公告(B22)。** 29 产品 crate `0.1.0`(`xtask` `0.0.0`，OD-U51)，`version.rs`(7372–7377) 过。`advisories.yml` `48270321774`(cargo-audit 0.23.0，`advisory-db` `94bf588e60c2b4779286058de56a44d65725d6ec`，1,630 条，L773–874)：`display/`(181)、`framework/`(104)、`desktop/`(107) **0 漏洞**，4 锁各 3 非失败 yanked 警告(`serde*` `1.0.229`)；仅工具 `xtask/Cargo.lock`(36，不进产品) `serde_json 1.0.154` 命中 `RUSTSEC-2026-0649`/`0650`/`0659`(仅读本机 `cargo metadata`/收据，无不可信输入)；OD-U115 接受并登 `UD-116`。

## PR 数

`v0.1.0`(15 任务 `#8–#9`、`#27–#39`)：27/31(1.5× 46.5)；`dev.1`(24)：42/50；0.1 全部(39)：69/81(止损 121)，未超。

## 标签说明（与 kosmo 标签相同）

```text
kosmo 0.1.0

The final checkpoint and stage gate of kosmo 0.1: the one-line calculator
running on kosmo's own framework both headlessly (`kosmo calc`) and as the
first client of kosmo's display server (`kosmo calc --display <path>`), the
line-mode terminal of the `kosmo` program, the provisional v0 display
protocol and privileged shell extension, the display server assembly with its
headless and nested host backends, the exported client library and display
server backend, the replaceable window policy module, and the graphical shell
skeleton.

It runs only on a host computer (in a terminal in line mode, headlessly, or
in a host preview window through the nested display server). On a host in
0.1, there is no two-dimensional formula editing, no approximate result
display, and no running on the target device; nothing runs on krepi hardware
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
- Display protocol v0 (provisional) codec and conformance-suite skeleton
  (kosmo-proto, kosmo-proto-conformance): A1, with fuzz tests
- Focus routing and focus generation (kosmo-focus): A1, with bounded
  exhaustive enumeration and frozen vectors
- Surface and buffer lifecycle (kosmo-surface): A1, with bounded exhaustive
  enumeration and frozen vectors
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
  area, notifications (kosmo-shell): A0 (trusted presentation of switch and
  stop entries, live status-area data sources, and the application
  notification protocol remain planned)
- Privileged shell extension (kosmo-proto, kosmo-server, kosmo-client): A1,
  with fuzz tests of extension message decoding

Delivered, not yet complete at its level:

- View tree and stacking order (kosmo-scene): delivered with numbered
  requirements, contract, and positive and negative tests; not yet complete
  at A1 because bounded exhaustive enumeration and frozen vectors are
  deferred to 0.5.
```

## 之后

- 阶段门 7 项满足，0.1 关闭；标签不移不删，后续首合并改 0.2 首检查点版本并处 `UD-116`；[版本检查点](../../projects/kosmo-0.1.md#版本检查点)链本记录。

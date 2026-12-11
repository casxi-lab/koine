---
kind: adr
date: 2026-12-11
status: accepted
projects: [kosmo]
relations:
  - {type: supplements, adr: ADR-0045, part: "补充 0.2 框架平台接口（L6）与带透明度的像素格式（L7）"}
  - {type: supplements, adr: ADR-0051, part: "补充 0.2 显示协议 v0 兼容追加（L8）、受信呈现资产与 L10/L12 核对"}
  - {type: applies, adr: ADR-0051, part: "复核条件第 2 条（零不兼容修订）与第 14 条（沿用决策 13，UD-53）"}
  - {type: implements, adr: ADR-0033, part: "决策 31 的 L4/L6/L7/L8/L10/L12 与 B21 字体规则（UD-55）"}
  - {type: consistent-with, adr: ADR-0089, part: "DEC-01、DEC-03 与 DEC-04（L9 边界与 Capture 预留槽位）"}
delivers: ["kosmo/0.2/F00/T03#D1", "kosmo/0.2/F00/T03#D2", "kosmo/0.2/F00/T03#D3", "kosmo/0.2/F00/T03#D4", "kosmo/0.2/F00/T03#D5"]
concludes: [OD-U118]
basis: [progress/history/kosmo/2026-12-10-f00-t03-start.md]
---

# ADR-0090：kosmo 显示栈与框架的 0.2 补充

- 日期：2026-12-11（America/Los_Angeles）；负责人的决定作于 2026-12-11。
- 编号：0090。写作与开 PR 前复查时，`origin/main`（`koine@f9a7a436`）上最大编号为 0089（[ADR-0089](0089-kosmo-gui-threat-model.md)）；当前开放 PR 仅 `koine#1153`、`koine#1154` 与 `koine#1155`（均不含 ADR），远端分支与本机各 worktree 均无占用 0090 或更高编号的草稿（`台账生效表` 为空，按旧规查空号）。检查脚本要求编号连续，合并之前再复查一次，先合并者取号；若被占用，本 ADR 顺延并在同一 PR 内替换全部引用。
- 状态：已采纳（已完成级 0 独立复核与负责人 `q-09` 最终批准）。标“负责人已定（`OD-U118`，`DEC-0x`）”或“负责人已定（`OD-U116` / `OD-U117`）”的各条直接来自对应决定；标“规则推出”的各条由已定输入、冻结的开工附表及既有 ADR 推出。
- 后续变更：暂无。
- 依据：回答原文与题稿保存在项目组工件目录（不入库）：
  1. `OD-U118`（`artifacts/kosmo/owner-answers/owner-answers-kosmo-20261211T1723Z.json`，SHA-256 `d13ef72b8a50030ea38f5b8f554455484242d1ad0c5341173b1d377604f4a585`，`answered_before` `2026-12-11T17:21:50Z`；题稿 `artifacts/kosmo/0.2-wave2/q-08-wave2-decisions.md`，SHA-256 `2c0af6ba9138ee75e54340c9b047cedb0247d7e97bec7f072dffef81dfb52834`），本任务 5 项设计选型均选推荐项：
     - Q1 / `DEC-01`（推荐项）：`(Recommended) 启用既有 Rgba8Premul 为 0.2 规范 Alpha 格式（保留 Argb8888Premul 作扫描输出转换，0 新增枚举、0 换字节序开销，0.1 金样逐字节不变）`
     - Q2 / `DEC-02`（推荐项）：`(Recommended) 预生成入库纯 MIT .px 位图与 MANIFEST.toml + 显式 xtask 重新生成与 SHA-256 核对（零 build.rs，display/ 维持 uses=[]，K7/K10/K11/F06/T00 D1 全净）`
     - Q3 / `DEC-03`（推荐项）：`(Recommended) 单对象 13 Clipboard 对齐 ADR-0089 DEC-03 整份封存 + Dialog 归 AppView v2（12 Popup、13 Clipboard、14 Output、15 FrameCredit、16 PresentationFeedback、17 Capture 预留）`
     - Q4 / `DEC-04`（推荐项）：`(Recommended) Session v2 单帧上限提至 8_192 B（v1 保持 512 B），剪贴板整份快照内联为有界帧段，L6-02 MAX_CLIPBOARD_BYTES 同步定为 4_096 B`
     - Q5 / `DEC-05`（推荐项）：`(Recommended) L10 ClientTransport 保持“不改”（重连工厂闭包置于 trait 外），且 L6 同轮内 RegionGen 递增后丢弃该轮剩余缓冲键`
     - （同份回答文件另含与本 ADR 技术条款无关的题项，不录于此。）
  2. `q-09` 最终批准（`artifacts/kosmo/owner-answers/owner-answers-kosmo-20261211T1754Z.json`，SHA-256 `a4a8bcfc17cb1d5bd5849e6d4adeb08374b1851558d2a861a08f8c8d60c50fb4`，`answered_before` `2026-12-11T17:54:51Z`；题稿 `artifacts/kosmo/0.2-wave2/q-09-adr0090-approve.md`，SHA-256 `37fa1e011b507610cf8adf93d5b2e3c90e63a4203d6ae12896da213a1292a73d`）：
     - Q1（推荐项）：批准 `ADR-0090`（`OD-U118`），改为 `accepted` 并清除 2 条页首 `info`，开 PR 前与合并前双查 `0090` 空号、CI 通过后由会话合并，随即推进 `F00/T03` 批 2（`kosmo` 架构文档与关闭记录）。（同份回答文件另含与本 ADR 无关的题项，不录于此。）
  3. 前置负责人决定：`OD-U116`（[0.2 实例化记录](../../progress/history/kosmo/2026-12-09-0.2-instantiation.md)：`ADR-0051` 决策 13 沿用、L4/L10/L12 一并写入本 ADR）与 `OD-U117`（[ADR-0089](0089-kosmo-gui-threat-model.md)：`DEC-01` 受信呈现单列外层、`DEC-03` 剪贴板整份封存、`DEC-04` 预留 `Capture` 协议槽位且 `Bind` 返回 `Unsupported`）。
  4. 任务行 `kosmo/0.2/F00/T03`（`koine@f9a7a436:plans/kosmo-0.2.md:291`）、[开工记录](../../progress/history/kosmo/2026-12-10-f00-t03-start.md)（`koine#1147`）及 4 份冻结附表：`progress/data/kosmo-0.2/f00-t03-d1-l6.tsv`（6 行，SHA-256 `897b53d834642430961f8da8f60a27b5519ae5af66f92634402c57aba9c56196`）、`f00-t03-d3-l8.tsv`（17 行，SHA-256 `d28dfb8d7b48fb85fcfb41cebd2459af26dbb4c6f8ab24a67f9ae9533173437d`）、`f00-t03-decisions.tsv`（8 行，SHA-256 `f5f899f82eec5ce60cd13f04ef991df6655612c4016333521509708ed28c4db0`）、`f00-t03-readings.tsv`（10 行，SHA-256 `8ca343c3d458f04a1044f6dd995737798bc2b6723386ffd972476d11bdeb1790`）。
  5. `UD-55` OFL-1.1 开工核对详卷：`artifacts/kosmo/0.2-f00-t03/ud55-ofl11-audit.md`（SHA-256 `ddf23d17ee38cd6e9f221700fbed48e218252bb6dd9c9c9c5aa8fb66eae09800`，不入库）。
  6. 既有决定：[ADR-0033](0033-kosmo-long-term-plan.md)（锁定面归属表与 B21）、[ADR-0043](0043-kosmo-edit-structure-versions-jobs-events.md)（L4 事件记录与 `NamedKey` 编号规则）、[ADR-0045](0045-kosmo-framework-rendering-determinism.md)（L6 平台接口与 L7 渲染/像素格式）、[ADR-0051](0051-kosmo-display-stack.md)（L8 协议 v0、决策 13/17/27/43、L10/L12 与复核条件第 2、14 条）、[ADR-0089](0089-kosmo-gui-threat-model.md)（L9 GUI 威胁模型与可信基）。
- 关系：
  - 补充 [ADR-0045](0045-kosmo-framework-rendering-determinism.md)（补充 0.2 框架平台接口 L6 与带透明度的像素格式 L7；不改 ADR-0045 正文与页首注记）。
  - 补充 [ADR-0051](0051-kosmo-display-stack.md)（补充 0.2 显示协议 v0 兼容追加 L8、受信呈现资产生成方式、UD-55 核对结论与 L10/L12 核对；不改 ADR-0051 正文与页首注记）。
  - 重新确定 [ADR-0051](0051-kosmo-display-stack.md) 复核条件第 2 条（零不兼容修订）与第 14 条（沿用决策 13，承接 `UD-53`）的适用；不改 ADR-0051 正文与页首注记。
  - 落实 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 31 的 L4/L6/L7/L8/L10/L12 锁定面规则与 B21 字体许可规则（`UD-55`）。
  - 与 [ADR-0089](0089-kosmo-gui-threat-model.md) 的 `DEC-01`（外层受信呈现）、`DEC-03`（剪贴板整份封存）与 `DEC-04`（预留 `Capture` 槽位 `Bind` 返回 `Unsupported`）一致；不改 ADR-0089 正文与页首注记。
  - 交付 `kosmo/0.2/F00/T03` D1–D5（批 1）；对 `OD-U118` 作出结论。
- 基线：`koine@f9a7a436`（含 `koine#1147` 开工记录合并提交 `koine@32c64bae`）；`kosmo@4726ea4b`（相对开工基线 `kosmo@bba58eb5`，`docs/architecture.md` `Framework`/`Rendering`/`Display stack` 目标行号、`layout.toml` 及 `kosmo@4726ea4b:display/compositor/src/compose.rs:26` 均 0 偏移）。
- 公开性：本 ADR 在私有的 koine 仓库中。批 2（D6）写入公开仓库 `kosmo` 的 `docs/architecture.md` 框架与显示栈两节须用纯技术英文，不出现计划、任务、ADR、提案、锁定面或目标全集代码编号，不出现私有仓库名，推送前做 0 命中检索且相对链接失效为 0。

## 背景

1. **为什么先定。** 0.2 锁定面增补三行（`kosmo/0.2/F01/T00` 协议兼容追加、`kosmo/0.2/F01/T01` 平台接口与 Alpha 格式、`kosmo/0.2/F01/T02` 视图树与焦点核心增补）以及下游 10 个纵切任务均依赖本 ADR 定下 L6、L7、L8 的兼容增补、受信呈现资产生成方式、决策 13 复核与 L4/L10/L12 核对结论（`koine@f9a7a436:plans/kosmo-0.2.md:129-149`、`:291`）。
2. **前置输入已齐。** [ADR-0089](0089-kosmo-gui-threat-model.md) 已锁定 L9（`kosmo/0.2/F00/T01` `COMPLETE / PASS`），其中 `DEC-01` 将像素绘制单列为 `kosmo-server` Tier A 外层`受信呈现`模块（`kosmo-indicator` 纯核心零像素零位图），`DEC-03` 定剪贴板为复制时整份封存交付，`DEC-04` 定在 `kosmo-proto` 预留 `Capture` 槽位且绑定返回 `Unsupported`（具体 `>= 12` 编号与对照表行交本 ADR D3 一次定号）。`OD-U116` 已定 S17 沿用 `ADR-0051` 决策 13 并将 L4/L10/L12 纳入本 ADR 锁定面核对。
3. **既有基线与冻结口径。**
   - `kosmo@4726ea4b:framework/platform/src/` 现有 9 个平台 trait、5 个 `PlatformEvent` 变体、`SurfaceRole::Main` 与 8 个 `FaultPort` 变体（`kosmo@4726ea4b:docs/architecture.md:1374-1450`）；
   - `kosmo@4726ea4b:display/types/src/pixel.rs` 与 `convert.rs` 已有 4 种 `PixelFormat`（`Rgba8Premul`、`Xrgb8888`、`Rgb565`、`Argb8888Premul`）及 12 组精确整数转换，`kosmo@4726ea4b:display/compositor/src/compose.rs:26` 已有预乘 Source-Over 混合函数 `blend_source_over`；
   - `kosmo@4726ea4b:display/proto/src/` 现有核心 6 对象（`1..=6`，23 消息）、特权外壳扩展 2 对象（`0x0100..=0x0101`，11 消息）、15 条线错误码、`MAX_FRAME = 512`、`NamedKey` `1..=9` 及 `wayland_table` 8 行，`7..=11` 尚无消息骨架与对照表行、`12+` 未分配。
   - 开工记录冻结 `D1` 分母 `N = 6`（`L6-01`–`L6-06`）、`D3` 分母 `M = 17`（`L8-01`–`L8-17`）、设计选型 5 项（`DEC-01`–`DEC-05`，每项 `<= 3` 候选）、原型数 **0**，并已于开工完成 `UD-55` OFL-1.1 核对（0 冲突）。

## 决策

### D1 L6 框架平台接口的 0.2 增补（6/6，对应 `f00-t03-d1-l6.tsv`）

1. **L6 增补总则与“不支持”清单口径（规则推出，依据 `RD-01`）。**
   - 0.2 对 `kosmo-platform` 与 `kosmo-ui::focus` 的增补恰为下表冻结的 **6 项**（`L6-01`–`L6-06`），全部采用向后兼容扩展（利用既有 `#[non_exhaustive]` 枚举与 `Platform` 超特征增补）。
   - `kosmo/0.2/F01/T01` 在无头后端 `kosmo-backend-headless` 上实现全部 6 项并补齐一致性套件条目；在显示服务器后端 `kosmo-backend-display` 上，对尚未由对应纵切任务接通的新种类返回可区分的 `PlatformError::Unsupported` 并冻结“不支持”清单（每类 1 例），由各承接任务替换为真实实现，`kosmo/0.2/F08/T00` 核对归零。
   - `kosmo-platform` 所在 crate 不得依赖任何服务器 crate（由布局检查 K5 机械核对）。

2. **L6 平台接口 6 项冻结规格（`L6-02` 字节上限由 `OD-U118` `DEC-04` 定；`L6-04` 同轮尾键策略由 `OD-U118` `DEC-05` 定；其余规则推出）。**

   | 编号 | 类别 | Trait、方法或事件种类形状 | 无头后端行为 | 显示服务器后端行为 | 一致性套件新条目 | 承接任务 |
   | --- | --- | --- | --- | --- | --- | --- |
   | `L6-01` | 帧事件与 `FrameHint` | `Presenter::request_frame(&mut self, s: SurfaceId) -> Result<(), PlatformError>`；`FrameHint { target_time: MonoTime, interval_ns: u64 }`（`Copy, Eq`）；`#[non_exhaustive] PresentationOutcome::{Presented { time: MonoTime }, Discarded}`；`PlatformEvent::Frame { surface, hint }` 与 `PlatformEvent::PresentationFeedback { surface, commit_seq, outcome }`（主机不含仅设备硬件字段） | 校验存活 `surface`（销毁后 `StaleHandle`）；重复请求合并；`wait` 产出或经 `PlatformTestHooks::inject` 注入 `Frame` 与 `PresentationFeedback`；`present` 记录单调 `commit_seq` | `F01/T01` 对 `request_frame` 返回可区分 `Unsupported`（入不支持清单）；`F04/T00` 替换为 `15 FrameCredit` 与 `16 PresentationFeedback` 协议桥接 | `StaleHandle` 负例；重复 `request_frame` 合并；`FrameHint` 单调次序；`Presented` 与 `Discarded` 交付正反例 | `F01/T01`、`F04/T00` |
   | `L6-02` | 剪贴板 trait（`ClipboardPort`） | `ClipboardPort` 作为 `Platform` 超特征：`set_clipboard(&mut self, surface: SurfaceId, snapshot: ClipboardSnapshot) -> Result<(), PlatformError>` 与 `get_clipboard(&mut self, surface: SurfaceId, wanted_type: &str) -> Result<Option<ClipboardData>, PlatformError>`；值类型 `ClipboardSnapshot` / `ClipboardData` 对齐 `ADR-0089` `DEC-03` 复制时整份封存；上界 `MAX_CLIPBOARD_BYTES = 4_096`（`OD-U118` `DEC-04`）、`MAX_CLIPBOARD_TYPES = 8`、`MAX_CLIPBOARD_TYPE_LEN = 64` | 内存整份封存仓库，按当前焦点 `surface` 与输入印记门控；恰在上限通过、超限返回 `Exhausted` 且状态不变；空/非法类型返回 `InvalidArgument`；失效 `surface` 返回 `StaleHandle`；空/无匹配类型返回 `Ok(None)` | `F01/T01` 对两方法均返回可区分 `Unsupported`（入不支持清单）；`F05/T01` 替换为 `kosmo-client` `13 Clipboard` 协议桥接 | 往返正例；单份字节数（`4_096` / `4_097`）与类型数（`8` / `9`）恰在上限与超上限负例（RB）；`StaleHandle` 与非焦点拒绝负例 | `F01/T01`、`F05/T01` |
   | `L6-03` | 多 surface 角色与关闭事件 | 扩展 `#[non_exhaustive] SurfaceRole`：新增 `Popup { parent: SurfaceId, anchor: DamageRect }`、`Dialog { parent: Option<SurfaceId>, modal: bool }`、`Overlay`；新增 `PlatformEvent::SurfaceClosed { surface: SurfaceId }`；`MAX_SURFACES` 由 `4` 升至 `8` | 接受三种新角色，校验 `parent` 存活（`StaleHandle`）与锚点合法（`InvalidArgument`），执行 `MAX_SURFACES = 8` 上限（超限 `Exhausted`），入队 `Configure` 与 `SurfaceClosed` | `F01/T01` 对 `Popup`/`Dialog`/`Overlay` 均返回可区分 `Unsupported`（入不支持清单）；`F03/T02` 替换为 `12 Popup` 与 `AppView` v2 `Dialog` 端到端实现 | 多 surface 创建至 `8` 与 `9 -> Exhausted`；失效 `parent -> StaleHandle`；应用 `Dialog` 不高于系统界面；`SurfaceClosed` 交付 | `F01/T01`、`F03/T01`、`F03/T02` |
   | `L6-04` | 区域级焦点代次（`RegionGen`） | `RegionGen(u64)` 单调不回绕（`u64::MAX` 拒绝递增，`ADR-0045` 决策 18.2）；`kosmo-ui::focus::FocusTable` 合成有效代次 `(Epoch, FocusGen, RegionGen)` 并计 `Dropped::RegionGeneration`；**同轮尾键策略（`OD-U118` `DEC-05`）**：一轮开始取出的事件打上轮首 `RegionGen`，前序键触发焦点转移使 `RegionGen` 递增后，**丢弃该轮剩余缓冲键**，不改标新代次 | 与显示后端同样在 `Key`/`FocusIn`/`FocusOut` 上保持 `Stamp { epoch, generation }`；`kosmo-ui` 核对合成三元组并丢弃旧代次事件 | 同无头后端；`F03/T01` 经无头后端验证两级焦点与 `Z09` 有界穷举交错 | `(Epoch, FocusGen)` 印记保持；旧 `RegionGen` 丢弃正反例；`u64::MAX` 饱和拒绝负例；同轮焦点转移后尾键丢弃用例 | `F01/T01`、`F03/T01` |
   | `L6-05` | Surface 重建与能力变更事件 | `PlatformEvent::SurfaceLost { surface: SurfaceId, new_epoch: Epoch }`（服务器重启重连后逐失效 surface 发出，触发 `destroy_surface`/`create_surface` 与整帧重画）及 `PlatformEvent::CapsChanged { caps: PlatformCaps }`（逻辑输出变更） | `PlatformTestHooks::inject` 支持注入 `SurfaceLost` 与 `CapsChanged`，在事件脚本中确定性驱动重建与整帧重画（`F01/T01` D4） | `F01/T01` 不启用重连且对重连与输出变更返回可区分 `Unsupported`（入不支持清单）；`F07/T00` 落实 `SurfaceLost`，`F06/T01` 落实 `CapsChanged` | 脚本注入 `SurfaceLost` 后重建与旧 `epoch` 事件丢弃正反例；`CapsChanged` 更新 `caps()` 查询正例 | `F01/T01`、`F06/T01`、`F07/T00` |
   | `L6-06` | `FaultPort` 与测试钩子扩展 | 扩展 `#[non_exhaustive] FaultPort`（`kosmo@4726ea4b:framework/platform/src/hooks.rs:21`）：新增 `RequestFrame`、`SetClipboard`、`GetClipboard`；错误分类复用既有 `PlatformError` 8 个变体，新增错误变体为 `0` | `#[cfg(feature = "test-hooks")]` 在 `F01/T01` 完整实现新 `FaultPort` 单点故障注入 | `#[cfg(feature = "test-hooks")]` 在 `F01/T01` 同步实现新 `FaultPort` 单点故障注入 | 每个新 `FaultPort` 变体的单次故障注入正反例与恢复用例 | `F01/T01` |

### D2 L7 带透明度的像素格式、转换、混合与金样（`DEC-01`）

3. **0.2 规范 Alpha 像素格式：启用既有 `Rgba8Premul`（负责人已定：`OD-U118` `DEC-01` (a)，推荐项；规则细化依据 `RD-02`）。**
   - **所选格式**：启用 `kosmo-types` 既有的 **`PixelFormat::Rgba8Premul`**（线码 `1`，字节序 `[R, G, B, A]`，预乘 Alpha，对应 DRM `ABGR8888`）作为 0.2 客户端半透明 surface、框架光栅输出（`kosmo-render` / `vello_cpu` `u8_pipeline`）与软件合成器（`kosmo-compositor` `PrivateCopies`/`FrameBuffer`）的规范带透明度像素格式。
   - **既有格式稳定**：`PixelFormat` 保持 4 个变体不变（`Rgba8Premul`、`Xrgb8888`、`Rgb565`、`Argb8888Premul`），不新增变体，不改线码 `1..=4`。`Argb8888Premul`（线码 `4`，字节序 `[B, G, R, A]`，DRM `ARGB8888`）继续作为扫描输出与硬件平面转换格式保留。
   - **与 0.1 不透明格式的转换规则**：沿用 `kosmo_types::convert()` 的精确整数、零分配、无抖动转换（`kosmo@4726ea4b:display/types/src/convert.rs:34-64`、`kosmo@4726ea4b:docs/architecture.md:1844-1858`）：
     - `Rgba8Premul` → `Xrgb8888`：直接拷贝预乘 `R, G, B` 至 `[B, G, R, 0xFF]`（等价于黑底合成结果）；
     - `Rgba8Premul` → `Rgb565`：按 `((c as u16) * 31 + 127) / 255`（5 位）与 `((c as u16) * 63 + 127) / 255`（6 位）舍入缩窄，无抖动；
     - `Xrgb8888` / `Rgb565` → `Rgba8Premul`：5/6 位按 `(v * 255 + max / 2) / max` 扩宽，置 `A = 255`；
     - `Rgba8Premul` ↔ `Argb8888Premul`：无损字节重排 `[r, g, b, a]` ↔ `[b, g, r, a]`。
   - **合成混合规则**：软件合成器在损伤矩形内自底向上按 `kosmo_compositor::compose::blend_source_over`（`kosmo@4726ea4b:display/compositor/src/compose.rs:26`）执行精确整数预乘 Porter-Duff Source-Over：`src[3] == 255` 取 `src`；`src[3] == 0` 取 `dst`；其余分量按 `src[c].saturating_add(((dst[c] as u16 * (255 - src[3]) as u16 + 127) / 255) as u8)` 计算。未提交缓冲的 `Main`/`AppView` 私有副本维持不透明黑 `[0, 0, 0, 255]` 初始化，半透明角色（`Popup`/`Dialog`/`Overlay`/`ShellSurface`）私有副本初始化为全透明 `[0, 0, 0, 0]` 直至首次提交，防止未绘透明边距出现黑块。
   - **新金样产生与容差**：全部新增像素金样（格式转换、半透明光栅与半透明多 surface 合成）一律仅经显式更新命令 `cargo xtask golden` 在 `X10` CPU 光栅器下生成（`BufferDesc` 16 字节 LE 头加原始像素字节，不做图像编码），经 `cargo xtask golden --verify` 做 **0 容差** SHA-256 逐字节比对（本机与 `ubuntu-24.04-arm` CI 逐字节一致，差异即失败，依据 `X12`/`B37`）。**0.1 全部不透明路径金样逐字节不变**（`F01/T01` D3 核对）。

### D3 L8 协议 v0 兼容追加与 12 号起一次定号（17/17，对应 `f00-t03-d3-l8.tsv`）

4. **L8 兼容总则、线格式集中与 0 不兼容修订（规则推出，依据 `RD-03` 与 `ADR-0051` 复核条件第 2 条）。**
   - **不兼容修订为 0**：`PROTOCOL_MAJOR = 0` 不变；0.1 的 6 个核心对象（`1..=6`，23 消息）、2 个外壳扩展对象（`0x0100..=0x0101`，11 消息）、15 条线错误码（6 条 A 类 + 9 条 B 类）、`Session` v1 `MAX_FRAME = 512` 与 `Keyboard` v1 `MAX_KEYBOARD_V1_NAMED_KEY = 9` 均**逐字节不变**（`F01/T00` D1 以 0.1 往返向量重放核对差异为 0）。只认 0.1 的对端按版本协商仍得 0.1 形状会话。
   - **线格式集中**：0.2 全部 17 项线格式改动集中于 `kosmo/0.2/F01/T00`（级 2 评审），其余实现行只实现语义、不改线格式；`kosmo-proto` 仍标暂定（直至目标全集 0.4 的 S01 冻结），直接外部依赖恒为 0，零分配有界解码与模糊测试常量（`10_000` 与 `1_000` 组）不变。

5. **12 号起新对象形态与 `Session` v2 剪贴板帧上限（负责人已定：`OD-U118` `DEC-03` (a) 与 `DEC-04` (a)，均为推荐项；`17 Capture` 承接 `ADR-0089` `DEC-04`）。**
   - **对象形态（`DEC-03` (a)）**：
     - 剪贴板采用单对象 **`13 Clipboard`**，直接匹配 [ADR-0089](0089-kosmo-gui-threat-model.md) `DEC-03` 的“复制时整份封存交付”，不引入双向延迟拉取的 `DataSource`/`DataOffer` 对。
     - `Dialog` 归入 **`4 AppView` v2**（扩展父视图/模态属性与 `AckConfigure`），不另占核心接口号。
     - 12 号起按加入次序一次定号为 **`12..=17`** 共 6 个核心接口：`12 Popup`、`13 Clipboard`、`14 Output`、`15 FrameCredit`、`16 PresentationFeedback`、`17 Capture`（预留槽位，0.2 恒拒绑定）。
   - **剪贴板载荷传输与帧上限（`DEC-04` (a)）**：
     - 协商 `Session` v2 后，单帧上限 `MAX_FRAME_V2` 提至 **`8_192` 字节**（`Session` v1 严格维持 `MAX_FRAME = 512` 字节不变）；
     - `13 Clipboard` 的整份封存快照作为有界帧段内联传输，单份载荷字节上限与 `L6-02` `MAX_CLIPBOARD_BYTES` 同步定为 **`4_096` 字节**（留足帧头、最多 `8` 个 `<= 64 B` 类型标签与编码余量，保持零分配有界解码，免去剪贴板共享内存封存路径）。

6. **L8 协议 v0 兼容追加 17 项冻结清单（`L8-01`–`L8-17`，0 不兼容修订，逐项标明承接任务行）。**

   | 编号 | 类别 | 接口号 | 目标对象 / 项 | 0.2 兼容追加内容与线行为 | 承接任务（线格式 / 语义） | 兼容规则 |
   | --- | --- | --- | --- | --- | --- | --- |
   | `L8-01` | `new-object` | `12` | `Popup` v1 | `Session.CreatePopup`（Call，含 `surface`、`parent`、锚矩形与尺寸）、`Popup.Reposition`（Call）、`Popup.Destroy`（Queued）；事件 `Configure { x, y, width, height }`、`Dismissed`；`wayland_table` 新增行（对照 `xdg_popup`） | `F01/T00` / `F03/T02` | 新对象号 `12`，v1 对端不可见 |
   | `L8-02` | `new-object` | `13` | `Clipboard` v1 | `Session.Bind(13)`；按 `ADR-0089` `DEC-03` 与 `OD-U118` `DEC-03`/`DEC-04`：请求 `SetSnapshot`（Call，含 `focus_surface`、`input_serial`、`<= 8` 类型标签与 `<= 4_096 B` 载荷内联段）、`ReadSnapshot`（Call，含 `focus_surface`、`input_serial`、`wanted_type`）、`Clear`（Call）、`Destroy`（Queued）；事件 `OfferAvailable`（版本号与类型集合）；`wayland_table` 新增行（对照 `wl_data_device`/`wl_data_offer`） | `F01/T00` / `F05/T01` | 新对象号 `13`，无双向延迟拉取，0.1 编码不变 |
   | `L8-03` | `new-object` | `14` | `Output` v1 | `Session.Bind(14)`；事件 `Geometry`、`ModeChanged`、`Removed`、`Done`；请求 `Destroy`；`wayland_table` 新增行（对照 `wl_output`）；不暴露硬件 DRM/HVS 细节 | `F01/T00` / `F06/T01` | 新对象号 `14`，0.1 编码不变 |
   | `L8-04` | `new-object` | `15` | `FrameCredit` v1 | 帧额度与步调对象（`Surface.RequestFrame` 或 `Session.Bind(15)`）；事件 `Credit { target_time, interval_ns }`；请求 `Destroy`；`wayland_table` 新增行（对照 `wl_callback`） | `F01/T00` / `F04/T00` | 新对象号 `15`，v1 对端无帧事件 |
   | `L8-05` | `new-object` | `16` | `PresentationFeedback` v1 | 每提交一次性呈现反馈对象；事件 `Presented { commit_seq, time, trace }`、`Discarded { commit_seq, trace }`（主机不含仅设备硬件字段）；请求 `Destroy`；`wayland_table` 新增行（对照 `wp_presentation_feedback`） | `F01/T00` / `F04/T00` | 新对象号 `16`，一次性反馈后释放 |
   | `L8-06` | `reserved-new` | `17` | `Capture`（预留槽位） | 依 [ADR-0089](0089-kosmo-gui-threat-model.md) `DEC-04` 分配 `17` 号槽位；0.2 不进 `Welcome`，`Session.Bind(17)` 恒返回 `CallError::Unsupported(2)` 且会话保持；发布构建可授予角色与真实入口恒为 `0`；`wayland_table` 新增 `status = reserved` 行（对照 `ext_image_copy_capture_manager_v1`） | `F01/T00`（绑定负例与表）/ `F06/T00`（仅测试构建机制） | 与 7–11 号预留同口径，真实采集留目标全集 0.8 的 S12 |
   | `L8-07` | `upgrade-object` | `4` | `AppView` v2 / `Dialog` | 依 `OD-U118` `DEC-03`，`AppView` v2 追加 `AckConfigure { serial }`、`Configure` v2 `serial` 与 `Dialog`（`parent`/`modal`）创建支持（`Session.CreateDialog` 或 `CreateAppView` v2 角色参数） | `F01/T00` / `F03/T02` | `AppView` v1 编码与消息逐字节不变 |
   | `L8-08` | `shell-ext` | `0x0100`、`0x0101` | `ShellManager` v2 与 `ShellSurface` v2 | `ShellSurface` v2 追加 `SetVisible` 与 `SetLayer`/`SetPlacement` v2（拒 `Layer::Trusted`）；`ShellManager` v2 追加 `FocusView`、逻辑输出增删请求（`AddLogicalOutput`/`RemoveLogicalOutput`）及 `ViewReady`/`ViewUnresponsive`/`ViewRecovered`/`AppDialogRequested` 事件；不另设接口编号（B26） | `F01/T00` / `F03/T02`、`F06/T01` | 仅授唯一外壳会话（应用会话发扩展消息恒拒）；v1 外壳扩展逐字节不变 |
   | `L8-09` | `trace-field` | `3`、`6`、`16` | `trace: u64` 字段 | 按 `ADR-0051` 决策 8（`koine@f9a7a436:docs/decisions/0051-kosmo-display-stack.md:195`）在 `Surface.Commit` v2 与 `Keyboard.Key` v2 参数表末尾追加 `trace: u64`，与 `16 PresentationFeedback` 贯通 `IF-20` 三追踪点（`Z13`） | `F01/T00` / `F04/T00` | `Surface` v1 与 `Keyboard` v1 不含 `trace`，线编码逐字节不变 |
   | `L8-10` | `epoch-lost` | `1` | `Session` v2 `epoch`、`Lost` 与 `MAX_FRAME_V2` | `Session` v2 新增预留槽事件 `Lost { epoch: u64 }`（与重连握手语义，服务器只比较 `epoch` 相等、不做加一，`ADR-0051` 决策 23）并将 `Session` v2 帧上限提至 `MAX_FRAME_V2 = 8_192 B`（`OD-U118` `DEC-04`） | `F01/T00` / `F07/T00`、`F05/T01` | `Session` v1 维持 `MAX_FRAME = 512 B` 与 0.1 握手不变，0 新增错误码 |
   | `L8-11` | `upgrade-object` | `5` | `Seat` v2 `Capabilities` | 按 `ADR-0051` 决策 7/17（`koine@f9a7a436:docs/decisions/0051-kosmo-display-stack.md:170`）在 `Seat` v2 追加 `Capabilities { caps: u32 }` 事件（`KEYBOARD = 1`、`POINTER = 2`、`TOUCH = 4`；0.2 仅置 `KEYBOARD` 位） | `F01/T00` | `Seat` v1 无能力事件，0.1 编码不变 |
   | `L8-12` | `named-key` | `6` | `NamedKey` `10..=13`（`Keyboard` v2） | 追加 `UP = 10`、`DOWN = 11`、`PAGE_UP = 12`、`PAGE_DOWN = 13`（`MAX_KEYBOARD_V2_NAMED_KEY = 13`）；对 `Keyboard` v1 对端退化键义（`F01/T00` D3 1 例） | `F01/T00` / `F03/T03` | `Keyboard` v1 止于 `MAX_KEYBOARD_V1_NAMED_KEY = 9`，不改 L4 编号规则 |
   | `L8-13` | `reserved-7-11` | `7` | `EmbeddedView`（预留） | 预留消息骨架（`AttachSlot`/`SetBounds`/`Destroy`/`SlotRevoked`，覆盖编解码与模糊测试）；0.2 不进 `Welcome`，`Bind(7)` 恒返回 `Unsupported` 且会话保持；`wayland_table` 新增 `reserved` 行 | `F01/T00`（实装归目标全集的 S06） | 兼容预留，0.2 不激活 |
   | `L8-14` | `reserved-7-11` | `8` | `Pointer`（预留） | 预留消息骨架（`Enter`/`Leave`/`Motion`/`Button`/`Axis`/`Destroy`）；0.2 不进 `Welcome`，`Bind(8)` 恒返回 `Unsupported` 且会话保持；`wayland_table` 新增 `reserved` 行（`wl_pointer`） | `F01/T00`（实装归目标全集 0.8 的 K10） | 兼容预留，0.2 不激活 |
   | `L8-15` | `reserved-7-11` | `9` | `Touch`（预留） | 预留消息骨架（`Down`/`Up`/`Motion`/`Frame`/`Cancel`/`Destroy`）；0.2 不进 `Welcome`，`Bind(9)` 恒返回 `Unsupported` 且会话保持；`wayland_table` 新增 `reserved` 行（`wl_touch`） | `F01/T00`（实装归目标全集 0.8 的 K10） | 兼容预留，0.2 不激活 |
   | `L8-16` | `reserved-7-11` | `10` | `TextInput`（预留） | 预留消息骨架（`Enable`/`Disable`/`SetSurroundingText`/`CommitState`/`Preedit`/`CommitString`/`Destroy`）；0.2 不进 `Welcome`，`Bind(10)` 恒返回 `Unsupported` 且会话保持；`wayland_table` 新增 `reserved` 行（`zwp_text_input_v3`） | `F01/T00`（实装归目标全集 0.5 的 K09） | 兼容预留，0.2 不激活 |
   | `L8-17` | `reserved-7-11` | `11` | `ImeSession`（预留） | 预留消息骨架（`Activate`/`Commit`/`Preedit`/`Deactivate`/`Destroy`）；0.2 不进 `Welcome`，`Bind(11)` 恒返回 `Unsupported` 且会话保持；`wayland_table` 新增 `reserved` 行（`zwp_input_method_v2`） | `F01/T00`（实装归目标全集 0.5 的 K09） | 兼容预留，0.2 不激活 |

   - **Wayland 对照表行数与 `F01/T00` D4 对齐**：0.2 协议全部定义与预留接口逐对象 1:1 写入 `docs/features/display/proto.md` 对照表并由 `wayland_table` 机械核对：0.1 既有 8 行（核心 `1..=6` + 外壳扩展 `0x0100..=0x0101`）+ 0.2 新增 11 行（6 个新对象 `12..=17` 含预留 `17 Capture` + 5 个预留对象 `7..=11`，即 `F01/T00` D4 所写新对象数加 5）= 共 **19 行**。

### D4 受信呈现位图资产生成方式与 `UD-55` OFL-1.1 核对（`DEC-02`、`REV-01`）

7. **受信呈现位图资产生成方式：预生成入库纯 MIT `.px` 位图与 `MANIFEST.toml` + `xtask` 重新生成与 SHA-256 核对（负责人已定：`OD-U118` `DEC-02` (a)，推荐项；约束依据 `RD-04`）。**
   - **选定机制**：在 `kosmo/0.2/F06/T00` 中，受信呈现所需的两类静态像素资产——（i）数字 `0–9`、十六进制短码 `A–F`、计时与状态符号的自绘固定字形位图，以及（ii）固定界面标签与图标（如 `Stop`、`Switch`、`Unknown`、`Restricted`）的静态渲染位图——均以原始像素格式（`.px`，`Rgba8Premul`）加清单 `MANIFEST.toml`（记录文件名与 SHA-256）预生成入库至 `display/server/assets/trusted/`（由 `kosmo-server` Tier A 受信呈现模块以工作区内 `include_bytes!` 嵌入）。
   - **重新生成与 CI 核对**：提供显式 `xtask` 子命令（如 `cargo xtask trusted-assets`）在产品工作区之外调用 `kosmo-text` 与 `kosmo-render`（`X10` CPU 光栅器，读取 `framework/text/assets/fonts/` 中未改动字体）生成固定 UI 标签 `.px` 文件，并与自绘 MIT 字形位图一同刷新 `MANIFEST.toml`；`cargo xtask check` 的资产/金样步骤执行 SHA-256 逐字节一致性核对（`--verify`），任一文件缺失、多余或摘要不符即失败。
   - **与 K7/K10/K11、纯核心规则及 `ADR-0089` 零冲突**：
     - **K10**：全仓保持 `0` 个 `build.rs`（`build-script = false`）；
     - **K9 / `ADR-0089` `DEC-01` & `CORE-01`**：`kosmo-indicator`（`display/indicator`，D1 `pure-core = true`）保持零像素缓冲、零位图资产、零外部依赖，仅输出引用资产键的确定性 `IndicatorDrawPlan`；
     - **`F06/T00` D1 / K5 / K7**：`display/` 保持 `uses = []`（`kosmo@4726ea4b:layout.toml:49`），`kosmo-server` 受信呈现模块零 `kosmo-text`/`kosmo-render` 依赖，不跨工作区 `include_bytes!`，不向 `display/allowlist.toml` 复制文字与渲染外部包；
     - **K11**：原 `.ttf` 字体文件继续仅存于 `framework/text/assets/fonts/`（`license = "MIT AND OFL-1.1"`），`display/` 中静态 `.px` 像素位图不是字体文件，`kosmo-server` 保持 `license = "MIT"`。

8. **`UD-55` OFL-1.1 原文与常见问答核对结论（规则推出，依据 `REV-01`、`RD-05` 及详卷 `artifacts/kosmo/0.2-f00-t03/ud55-ofl11-audit.md`）。**
   - **许可原文核对（`kosmo@4726ea4b`）**：逐字核对 `framework/text/assets/fonts/MANIFEST.toml` 与两份 `OFL.txt`：`FiraMono-Regular.ttf`（`174,596 B`，SHA-256 `2e00b0cf...`，`firamono/OFL.txt` SHA-256 `d1829ff3...`）与 `FiraSans-Regular.ttf`（`456,996 B`，SHA-256 `c29556a2...`，`firasans/OFL.txt` SHA-256 `8f24842e...`）均为 **SIL Open Font License Version 1.1（26 February 2007）**，且两份许可声明后均**无 Reserved Font Name**。原文序言与条件第 5 条明文规定：“The requirement for fonts to remain under this license does not apply to any document created using the Font Software.”；定义节规定“Modified Version”涵盖“by changing formats or by porting the Font Software to a new environment”。
   - **官方 SIL OFL-1.1 FAQ 核对**：FAQ 1.1（用于印刷品、标识与其他图形）、FAQ 1.2–1.6（随软件聚合打包）、FAQ 1.13（使用字体生成的文档/图像不受 OFL 传染）与 FAQ 2.1–2.3（格式转换或移植为可复用位图字体/字形表构成 Modified Version、须保持 OFL-1.1）。
   - **两部分结论（与 `ADR-0033` B21 零冲突）**：
     1. **数字、短码、计时与状态符号**：按 `ADR-0051` 决策 27 采用 kosmo 原创自绘 MIT 固定字形集，完全不从 OFL 字体派生，OFL-1.1 不适用，与 B21 零冲突。（同时印证：若从 OFL `.ttf` 抽取可复用单字形位图集以拼任意串，按定义与 FAQ 2.1–2.3 会构成 Modified Version 并须以 OFL-1.1 分发，从而与 B21“只用不改动的 OFL-1.1 字体文件”相冲，故自绘策略既合规又必要。）
     2. **固定界面标签位图（`Stop`、`Switch`、状态徽章等）**：每张资产为固定字符串的完整静态渲染图像，不可拆作可复用字形表；按 OFL-1.1 序言、条件第 5 条及 SIL FAQ 1.1/1.13 属于使用字体创建的文档/图像，不构成 Modified Version、不受 OFL-1.1 传染，可按 kosmo 的 MIT 许可入库；两份原 `.ttf` 文件在 `framework/text/assets/fonts/` 中完全不改动。
   - **不触发 B21 冲突裁决**：因两部分均与 `ADR-0033` B21 **无冲突**，按任务行 D4（“与 B21 相冲时交负责人决定”）不触发冲突裁决；本核对结论已写入本 ADR，`UD-55` 于本任务关闭时转 `RESOLVED`。

### D5 `ADR-0051` 决策 13 复核（`UD-53`）与锁定面核对（L4/L6/L7/L8/L10/L12）

9. **`ADR-0051` 决策 13 复核（复核条件第 14 条，`UD-53`）——沿用（负责人已定：`OD-U116`；依据 `REV-02`、`RD-06`）。**
   - **结论**：**沿用** [ADR-0051](0051-kosmo-display-stack.md) 决策 13（`koine@f9a7a436:docs/decisions/0051-kosmo-display-stack.md:287`、`复核条件` 第 14 条 `:1633`）。
   - **规则**：客户端出站事件队列普通部分（`C_E = 64`）满时，服务器丢弃普通事件，在预留槽（`R = B_max + 2`）写入单条 `Keyboard.Overflow`，**会话保持不关闭**；**不新增线错误码**（15 条不变），**不改协议**。S17 仅在 `kosmo/0.2/F05/T00` 中补齐每客户端有界队列、按客户端轮转公平性（`REQ_PER_ROUND = 8`）与洪泛负例（请求、提交、大消息与出站满溢）。
   - **`UD-53` 处置口径**：`UD-53` 由本任务 D5 与 `kosmo/0.2/F05/T00` 共同承接（[0.1 阶段状态](../../progress/projects/kosmo-0.1.md#已处置) 已转 `ABSORBED`），仅在两任务均关闭后转 `RESOLVED`。

10. **L4、L10、L12 核对与 L6–L8 锁定面写定（L10 负责人已定：`OD-U118` `DEC-05` (a)；L4/L12 规则推出，依据 `OD-U116`、`LOCK-01`、`RD-07`）。**
    - **L4（事件记录，`ADR-0043` 决策 19）——不改。** `InputRecord`、`RecordBody`、`KeyEvent`、`KeyAction`、`ModSet(u16)` 与 `MonoTime` 在 0.2 零结构变动；新增 `NamedKey` `10..=13` 严格遵循 L4 既有只增编号规则（`koine@f9a7a436:docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:151`）；指点/触摸字段留目标全集 0.8 的 K10。
    - **L10（设备端口与客户端传输，`ADR-0051` 决策 33–38、45–47）——不改（`OD-U118` `DEC-05` (a)）。** `DisplayDevice`（已含 `MAX_OUTPUTS = 4`、`OutputId`、`EpochChanged`、`HolderLost`）、`InputDevice`、`StopPort` 与 `ClientTransport` 6 个方法均保持不变；`F07/T00` 的客户端重连循环经 `ClientTransport` trait 之外的重连工厂闭包（如 `FnMut() -> Result<T, TransportError>`）构造新会话连接并完成 L8 `Session` v2 重连握手，测试中由 `ChannelTransport` 工厂返回新回环通道。
    - **L12（键位表引擎与停止键服务器一段，`ADR-0051` 决策 39–44）——兼容增补 `HOST_US` 4 个滚动键；停止键与层状态机不变。** `ADR-0051` 决策 43 第 1 点因 0.1 无消费者未收入上下与翻页键；0.2 为 `kosmo/0.2/F03/T03`（`UD-99`）在 `display/server/src/keymap.rs` `HOST_US` 兼容增补 4 条 `TimingKind::Repeat` 映射：
      - `0x07:0x52`（Up Arrow）→ `KeyMeaning::Named(NamedKey::UP)`（`10`）
      - `0x07:0x51`（Down Arrow）→ `KeyMeaning::Named(NamedKey::DOWN)`（`11`）
      - `0x07:0x4B`（Page Up）→ `KeyMeaning::Named(NamedKey::PAGE_UP)`（`12`）
      - `0x07:0x4E`（Page Down）→ `KeyMeaning::Named(NamedKey::PAGE_DOWN)`（`13`）
      仅向 `Keyboard` v2+ 对象下发 `10..=13`（v1 退化，见 `L8-12`）。保留停止键短按判定、`LayerKey`/`ModSet` 层引擎与长按直通 krepi 驱动边界均**不变**；核对键经 `kosmo-focus` 保留键路径直喂 `kosmo-indicator` `CheckKeyChanged(bool)`，不进键位表。

## 候选比较表（`DEC-01`–`DEC-05`，原型 0）

| 项 | 判据 | 候选（`<= 3`） | 收益 | 代价与影响 | 结论 |
| --- | --- | --- | --- | --- | --- |
| `DEC-01` | D2 | **（a）启用既有 `Rgba8Premul` 为 0.2 规范 Alpha 格式，保留 `Argb8888Premul` 作转换/扫描输出格式（所选，推荐）** | 零新增 `PixelFormat` 变体；`kosmo-render`、`kosmo-compositor` 与客户端缓冲间零换字节序拷贝；既有 `convert()` 与 `blend_source_over()` 直接复用 | 硬件扫描输出为 `Xrgb8888`/`Rgb565`/`Argb8888Premul` 时仍于扫描输出口转换一次（与 0.1 一致） | 所选（`OD-U118`） |
| `DEC-01` | D2 | （b）以 `Argb8888Premul` 为规范 Alpha 格式 | 直接匹配常见小端 ARGB 硬件平面字节序 | 每帧在 `vello_cpu`（`Rgba8Premul`）与合成器内部双倍换字节序 | 不采纳 |
| `DEC-01` | D2 | （c）新增非预乘 `Rgba8Straight` 变体 | 直接对应非预乘图像资产 | 打破 L7 4 变体稳定、新增线码 `5`、转换对增至 20 组且引入有损整数除 | 不采纳 |
| `DEC-02` | D4 | **（a）预生成入库纯 MIT `.px` 位图与 `MANIFEST.toml` + 显式 `xtask` 重新生成与 SHA-256 核对（所选，推荐）** | 全仓零 `build.rs`；`display/` 保持 `uses = []`、`license = "MIT"` 与零 `kosmo-text`/`kosmo-render` 依赖；K7/K10/K11/`F06/T00` D1 全净；与 `cargo xtask golden --verify` 同口径 | 资产文本变动须运行 `cargo xtask trusted-assets` 更新入库 `.px` 与清单 | 所选（`OD-U118`） |
| `DEC-02` | D4 | （b）在允许 `build-script = true` 的 `display/` 非纯核心 crate 中以 `build.rs` 构建时生成 | 无需把生成后的 `.px` 入库 | 与 `display/` `uses = []`、K7（禁跨工作区 `include_bytes!`）及 `F06/T00` D1（零文字/渲染依赖）直接相冲，迫使复制渲染栈或分裂生成路径 | 不采纳 |
| `DEC-03` | D3 | **（a）单对象 `13 Clipboard` 对齐 `ADR-0089` `DEC-03` 整份封存 + `Dialog` 归 `AppView` v2，新对象为 `12..=17`（所选，推荐）** | 消除整份封存模型下的冗余接口；`Dialog` 复用 `AppView` 配置/生命周期；提前钉住 `17 Capture` 预留槽位且对照表精简至 19 行 | `AppView` v2 承担应用对话框角色参数与 `AckConfigure` | 所选（`OD-U118`） |
| `DEC-03` | D3 | （b）`Dialog` 另设独立对象（`12..=18`） | 对话框独立对象号 | 与 `AppView` 高度重叠，增加编解码、模糊生成器与一致性条目 | 不采纳 |
| `DEC-03` | D3 | （c）沿用 `ADR-0051` 决策 17 拆 `DataSource`+`DataOffer` 承载整份封存（`12..=18`） | 对象命名贴近 Wayland 习惯 | 与 `ADR-0089` `DEC-03` 无延迟拉取语义错位，增加多余对象生命周期状态机 | 不采纳 |
| `DEC-04` | D3、D1 | **（a）`Session` v2 单帧上限提至 `8_192 B`（`Session` v1 保持 `512 B`），剪贴板整份快照内联为有界帧段，`L6-02` `MAX_CLIPBOARD_BYTES = 4_096 B`（所选，推荐）** | 满足 0.2 文本/公式复制容量并保持零分配单帧有界解码；免除剪贴板共享内存 FD 与封存复杂度；L6 与 L8 上界严格对齐 | `Session` v2 帧缓冲上限按 8 KiB 配置（仍在每客户端有界内存内） | 所选（`OD-U118`） |
| `DEC-04` | D3、D1 | （b）维持 `MAX_FRAME = 512 B`，剪贴板改走 `CreateBuffer`/共享内存对象（`MAX_CLIPBOARD_BYTES = 65_536 B`） | 支持 64 KiB 大载荷 | 引入共享内存传递、防 TOCTOU 撤权拷贝与 FD 配额，大幅增加 `F01/T00`/`F05/T01` 复杂度 | 不采纳 |
| `DEC-04` | D3、D1 | （c）维持 `512 B` 帧上限并将单份剪贴板与 `MAX_CLIPBOARD_BYTES` 同步限制在 `<= 384 B` | 零帧上限变动 | 384 B 过小，难以容纳多类型标签或较长数学表达式 | 不采纳 |
| `DEC-05` | D1、D5 | **（a）L10 `ClientTransport` 保持“不改”（重连工厂闭包置于 trait 外），且 L6 同轮内 `RegionGen` 递增后丢弃该轮剩余缓冲键（所选，推荐）** | L10 零改动（满足最小锁定面变动）；L6 严格保证 `ADR-0045` `R4` 代次隔离，防止切焦点后尾键误送达新控件/对话框 | 同一轮内紧随切焦点键的同批余键需用户再次按下（确定且安全） | 所选（`OD-U118`） |
| `DEC-05` | D1、D5 | （b）L10 新增单方法 `TransportConnector` trait（兼容增补），L6 仍丢弃同轮尾键 | 以 trait 显式建模重连器 | 增加 L10 锁定面新 trait 与适配器样板，无额外表达力收益 | 不采纳 |
| `DEC-05` | D1、D5 | （c）L10 不改，L6 同轮尾键改标新 `RegionGen` 投递 | 允许一轮内连击直达新焦点 | 弱化两级焦点隔离，可能在打开模态对话框或切换区域瞬间误触确认/删除 | 不采纳 |

## 锁定面核对（D5，`LOCK-01`）

本 ADR 写定 **L6、L7、L8** 三行并核对定性 **L4、L10、L12** 三行，冲突为 **0**；引用其余锁定面（L1–L3、L5、L9、L11）只写名称与所在任务，不改他行。

| 编号 | 锁定面 | 0.2 定性（本 ADR） | 0.2 实现行 | 改动或复核条件 | 冲突 |
| --- | --- | --- | --- | --- | --- |
| L4 | 事件记录（`InputRecord`、`KeyEvent`、`ModSet`、`MonoTime`） | **不改**（`NamedKey` `10..=13` 沿用既有只增编号规则） | `kosmo/0.2/F01/T00`（只增 `NamedKey` 枚举值） | 指点与触摸字段留目标全集 0.8 的 K10 | 0 |
| L6 | 框架架构（平台接口 6 项增补与两级焦点代次） | **增补写定**（决策 1–2：`L6-01`–`L6-06`，`MAX_CLIPBOARD_BYTES = 4_096 B`，同轮 `RegionGen` 尾键丢弃） | `kosmo/0.2/F01/T01`（级 2）；各后端替换归 `F03/T02`、`F04/T00`、`F05/T01`、`F06/T01`、`F07/T00` | 见下文「复核条件」第 1、3 条 | 0 |
| L7 | 渲染与像素格式（规范 Alpha 格式、转换、混合与金样） | **增补写定**（决策 3：启用 `Rgba8Premul`、保留 `Argb8888Premul` 转换、预乘 Source-Over、0 容差金样与 0.1 不透明不变） | `kosmo/0.2/F01/T01`（级 2）；半透明合成金样 `F03/T02` | 见下文「复核条件」第 2 条 | 0 |
| L8 | 显示协议 v0（暂定：17 项兼容追加与 12 号起一次定号） | **增补写定**（决策 4–6：`L8-01`–`L8-17`，`12..=17` 含 `17 Capture` 预留、`MAX_FRAME_V2 = 8_192 B`、`7..=11` 预留、19 行对照表、0 不兼容修订、沿用决策 13） | `kosmo/0.2/F01/T00`（级 2，全部线格式集中） | 见下文「复核条件」第 1、4、5 条；v0 冻结在目标全集 0.4 的 S01 | 0 |
| L10 | 设备端口与客户端传输（`DisplayDevice`、`InputDevice`、`StopPort`、`ClientTransport`） | **不改**（决策 10：`OD-U118` `DEC-05`，重连工厂闭包置于 `ClientTransport` 之外） | `kosmo/0.2/F07/T00`（级 2，只用不改 L10 trait） | 见下文「复核条件」第 3 条与 `ADR-0051` 复核条件第 4 条 | 0 |
| L12 | 键位表引擎与停止键服务器一段 | **兼容增补**（决策 10：`HOST_US` 增补 `Up`/`Down`/`PageUp`/`PageDown` 4 键；停止键短按与层状态机不变） | `kosmo/0.2/F03/T03`（`UD-99`） | 产品键盘与多层键/长按调用者在目标全集 0.4 的 K02/K05 与 0.5 的 K08 | 0 |

引用的其他锁定面（只写名称与所在任务，本 ADR 不改任何一条）：

| 编号 | 锁定面 | 所在任务或定处 | 本 ADR 引用之处 |
| --- | --- | --- | --- |
| L1 | 编辑结构 | `kosmo/0.1/F00/T01` D1（ADR-0043） | 0.2 不改（`kosmo/0.2/F02/T00` 只用） |
| L2 | 版本 | `kosmo/0.1/F00/T01` D2（ADR-0043） | 0.2 不改（`kosmo/0.2/F02/T00` 只用） |
| L3 | 作业层 | `kosmo/0.1/F00/T01` D3（ADR-0043） | 0.2 不改（`kosmo/0.2/F04/T00` 进度指示消费） |
| L5 | 平台边界 | `kosmo/0.1/F00/T01` D4（ADR-0043） | 0.2 不改（`kosmo-platform` 与主机传输隔离） |
| L9 | GUI 威胁模型与可信基清单 | `kosmo/0.2/F00/T01` D2–D4（[ADR-0089](0089-kosmo-gui-threat-model.md)） | `DEC-01` 外层受信呈现、`DEC-03` 整份封存剪贴板、`DEC-04` `Capture` 预留槽位（决策 2、5、6、7） |
| L11 | 仓库布局 | [ADR-0033](0033-kosmo-long-term-plan.md) 决策 21 | `display/` `uses = []`、纯核心零外部依赖与 K5/K7/K9/K10/K11 约束（决策 1、4、7） |

## 不采纳的方案

- **`DEC-01`**：不采纳（b）以 `Argb8888Premul` 为规范 Alpha 格式（每帧与 `vello_cpu`/合成器双倍换字节序）与（c）新增 `Rgba8Straight`（打破 4 变体稳定且引入有损整数除）。
- **`DEC-02`**：不采纳（b）在 `display/` 非纯核心 crate 中以 `build.rs` 构建时生成受信呈现资产（与 `display/` `uses = []`、K7 禁跨工作区 `include_bytes!` 及 `F06/T00` D1 零文字/渲染依赖直接冲突）。
- **`DEC-03`**：不采纳（b）为 `Dialog` 另设独立对象（与 `AppView` 重叠、增加编解码与模糊测试面）与（c）拆分 `DataSource`+`DataOffer`（与 `ADR-0089` `DEC-03` 整份封存交付语义不匹配）。
- **`DEC-04`**：不采纳（b）保持 `MAX_FRAME = 512 B` 并改走共享内存对象（引入剪贴板 FD 与防 TOCTOU 拷贝复杂度）与（c）限制剪贴板 `<= 384 B`（不足以容纳多类型标签或长公式）。
- **`DEC-05`**：不采纳（b）在 L10 新增 `TransportConnector` trait（不必要地扩大 L10 锁定面）与（c）同轮尾键改标新 `RegionGen`（削弱两级焦点隔离）。

## 未改变的事项

- [ADR-0045](0045-kosmo-framework-rendering-determinism.md)、[ADR-0051](0051-kosmo-display-stack.md)、[ADR-0089](0089-kosmo-gui-threat-model.md) 与 [ADR-0033](0033-kosmo-long-term-plan.md) 的正文及页首注记均不改。
- L1–L5、L9、L10、L11 规则不改；0.1 协议 v0 v1 线格式与 15 条错误码不改；0.1 全部不透明金样逐字节不改；冻结附表 `f00-t03-*.tsv` 不改。
- 不在本 ADR：协议兼容追加实现与 IF-23 再登记（`kosmo/0.2/F01/T00`）、平台接口与 Alpha 格式实现（`kosmo/0.2/F01/T01`）、视图树与焦点核心增补（`kosmo/0.2/F01/T02`）、受信呈现资产生成核对与绘制（`kosmo/0.2/F06/T00`）、每客户端轮转与洪泛负例（`kosmo/0.2/F05/T00`）、滚动命令与键位表实现（`kosmo/0.2/F03/T03`）、系统级外观通道（目标全集 1.0 的 W06）、E1 指点字段（目标全集 0.8 的 K10）及 v0 冻结（目标全集 0.4 的 S01）。

## 后果与取舍

- **收益**：在 `F01/T00`–`F01/T02` 动工之前一次性写定 L6（6 项）、L7（`Rgba8Premul`）、L8（17 项、`12..=17` 一次定号、`19` 行对照表、0 不兼容修订）、受信呈现零 `build.rs` 资产管线、`UD-55` OFL-1.1 零冲突结论与决策 13 沿用口径，保持 L4 与 L10 零改动，避免实现阶段反复修改线格式或跨工作区引入构建脚本。
- **代价**：`Session` v2 单帧上限提至 `8_192 B`，`F01/T00` 需同时覆盖 v1（`512 B`）与 v2（`8_192 B`）两档解码与模糊测试；剪贴板单份载荷在 0.2 上限为 `4_096 B`（超出 `4 KiB` 的富内容或大块文本留待后续版本复核）；受信呈现静态 UI 标签文本变动需运行 `cargo xtask trusted-assets` 更新入库 `.px` 资产。
- **风险与缓解**：
  1. `17 Capture` 预留槽位若被误在 0.2 开放绑定，将违反 `ADR-0089` `GT-05`。缓解：`F01/T00` 强制 `Bind(17) -> Unsupported` 负例与 `wayland_table` `reserved` 核对，`F06/T00` 强制发布构建 0 角色 0 入口检查。
  2. `F01/T01` 在显示服务器后端引入的 `Unsupported` 占位若遗漏替换，将导致 0.2 纵切能力缺口。缓解：`F01/T01` 开工冻结“不支持”清单，各承接行逐项替换，`F08/T00` D5 核对归零。
  3. 剪贴板 `4_096 B` 上限若在 0.3/0.5 结构化数学或文档复制时不足。缓解：列入下文复核条件第 1 条，届时以兼容方式扩展（新对象版本或共享内存段），不破坏 0.2 内联路径。

## 复核条件

1. **剪贴板大载荷需求（0.3/0.5 结构化数学与 Notes）**：当单份剪贴板快照常规需要超过 `4_096 B`（如大段 Notes 文档或富数学结构）时，复核决策 5（`DEC-04`），以兼容新版本或共享内存通道扩展，不破坏 `Clipboard` v1 内联路径。
2. **硬件平面与 Alpha 扫描输出（0.4/0.5 设备版）**：当设备显示路径启用 `ADR-0049` 决策 3 的 HVS 多硬件平面且实测 `Rgba8Premul` → `Argb8888Premul` 扫描输出字节重排成为帧预算瓶颈时，复核决策 3（`DEC-01`）。
3. **krepi 0.2 传输与设备端口冻结（0.4 `S01`/`I08`/`I09`）**：当 krepi 0.2 冻结 `IF-24` 或设备 IPC 传输特性要求 `ClientTransport` 暴露显式重连原语或调整 `MAX_FRAME_V2` 时，复核决策 5 与决策 10（`DEC-05`）。
4. **v0 冻结前协议兼容核对（0.4 `S01`）**：v0 在 0.4 dev.1 冻结时，逐项核对 `12..=17` 与 `7..=11` 预留对象及 `Session`/`AppView`/`Surface`/`Seat`/`Keyboard`/`ShellManager`/`ShellSurface` v2 的实测队列与帧长常数。
5. **新字体资产或 OFL-1.1 政策变更**：若未来版本引入含 Reserved Font Name 的新 OFL 字体或需要从 OFL 字体生成可复用运行时位图字形集，复核决策 8（`UD-55`）与 `ADR-0033` B21。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随 `kosmo/0.2/F00/T03` 批 1 PR 合入（预算 M，≤2 PR 中的第 1 个，级 0，已获负责人 `q-09` 最终批准并定为 `status: accepted`）。同一 PR 包含批 1 记录 [2026-12-11-f00-t03-batch1.md](../../progress/history/kosmo/2026-12-11-f00-t03-batch1.md) 与 [0.2 阶段状态](../../progress/projects/kosmo-0.2.md)（任务行、下一步、已决定 `OD-U118`）。
- **给下游的输入（不改各任务判据，由对应任务开工记录照纳入）**：
  - `kosmo/0.2/F01/T00`（级 2）：按决策 4–6 交付 `L8-01`–`L8-17` 全部线格式、版本协商（v1 `512 B` / v2 `8_192 B`）、`12..=17`（含 `17 Capture` `Bind -> Unsupported`）、`7..=11` 预留消息与 `Bind -> Unsupported`、19 行 `wayland_table` 检查及 `IF-23` 再登记。
  - `kosmo/0.2/F01/T01`（级 2）：按决策 1–3 交付 `L6-01`–`L6-06`（含 `MAX_CLIPBOARD_BYTES = 4_096 B`、同轮 `RegionGen` 尾键丢弃）、无头后端与一致性套件、显示服务器后端冻结“不支持”清单，以及 `Rgba8Premul` Alpha 转换与光栅/合成金样（0.1 不透明金样不变）。
  - `kosmo/0.2/F01/T02`（级 2）：按本 ADR 与 `ADR-0089` 增补 `kosmo-scene` 与 `kosmo-focus`（保留区、覆盖层/弹出层放置、逻辑输出、外壳焦点转移与弹出层焦点归还）。
  - `kosmo/0.2/F03/T01`、`F03/T02`、`F03/T03`、`F04/T00`、`F05/T01`、`F06/T01`、`F07/T00`：按各自承接的 `L6-*`/`L8-*`/`L12` 项落实语义并逐项替换 `F01/T01` 的“不支持”占位。
  - `kosmo/0.2/F06/T00`（级 2）：按决策 7–8 采用预生成入库纯 MIT `.px` 资产与 `MANIFEST.toml` + `xtask` 重新生成与 SHA-256 核对（零 `build.rs`、零 `kosmo-text`/`kosmo-render` 依赖）。
  - `kosmo/0.2/F08/T00`：核对 L1–L12 与本 ADR/代码零不一致，核对 `F01/T01`“不支持”清单归零。
- **批 2（D6）**：本 ADR 批准合并后，在 `kosmo` 开第 2 个 PR 将 D1–D4 技术规则写入 `docs/architecture.md` `Framework`（`kosmo@4726ea4b:docs/architecture.md:959-1583`）、`Rendering`（`:1809-1858`）与 `Display stack`（`:2056-4257`）相关节（纯技术英文、零编号/代码/私有仓名、0 命中检索、相对链接失效 0、0 s CI 增量份额），随后提交关闭记录关闭 `kosmo/0.2/F00/T03` 并结案 `UD-55`（`UD-53` 视 `F05/T00` 关闭状态联结）。

## 负责人的回答

以下照录负责人经提问工具作出的 `OD-U118` 中属于本任务的技术选型与最终批准决定（原文见项目组工件目录 `artifacts/kosmo/owner-answers/owner-answers-kosmo-20261211T1723Z.json`，SHA-256 `d13ef72b8a50030ea38f5b8f554455484242d1ad0c5341173b1d377604f4a585`，及 `owner-answers-kosmo-20261211T1754Z.json`，SHA-256 `a4a8bcfc17cb1d5bd5849e6d4adeb08374b1851558d2a861a08f8c8d60c50fb4`，不入库）：

| 日期（LA） | 项 | 决策 | 所选（原文） | 备注 |
| --- | --- | --- | --- | --- |
| 2026-12-11 | `DEC-01` | 3 | `(Recommended) 启用既有 Rgba8Premul 为 0.2 规范 Alpha 格式（保留 Argb8888Premul 作扫描输出转换，0 新增枚举、0 换字节序开销，0.1 金样逐字节不变）` | 推荐项（`q-08` Q1） |
| 2026-12-11 | `DEC-02` | 7 | `(Recommended) 预生成入库纯 MIT .px 位图与 MANIFEST.toml + 显式 xtask 重新生成与 SHA-256 核对（零 build.rs，display/ 维持 uses=[]，K7/K10/K11/F06/T00 D1 全净）` | 推荐项（`q-08` Q2） |
| 2026-12-11 | `DEC-03` | 5、6 | `(Recommended) 单对象 13 Clipboard 对齐 ADR-0089 DEC-03 整份封存 + Dialog 归 AppView v2（12 Popup、13 Clipboard、14 Output、15 FrameCredit、16 PresentationFeedback、17 Capture 预留）` | 推荐项（`q-08` Q3） |
| 2026-12-11 | `DEC-04` | 2、5、6 | `(Recommended) Session v2 单帧上限提至 8_192 B（v1 保持 512 B），剪贴板整份快照内联为有界帧段，L6-02 MAX_CLIPBOARD_BYTES 同步定为 4_096 B` | 推荐项（`q-08` Q4） |
| 2026-12-11 | `DEC-05` | 2、10 | `(Recommended) L10 ClientTransport 保持“不改”（重连工厂闭包置于 trait 外），且 L6 同轮内 RegionGen 递增后丢弃该轮剩余缓冲键` | 推荐项（`q-08` Q5） |
| 2026-12-11 | 最终批准 | 全文 | 批准 `ADR-0090`（`OD-U118`），改为 `accepted` 并清除 2 条页首 `info`，双查 `0090` 空号、CI 通过后由会话合并并推进 `F00/T03` 批 2（`kosmo` 架构文档与关闭记录） | 推荐项（`q-09` Q1） |

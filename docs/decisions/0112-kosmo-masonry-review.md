---
kind: adr
date: 2026-12-23
status: accepted
projects: [kosmo]
relations:
  - {type: revises, adr: ADR-0045, part: "决策 52 的判定与“不改 ADR-0033 的条件”一句；锁定面核对表 L6 一行中的同一条件；复核条件第 1 条"}
  - {type: revises, adr: ADR-0033, part: "决策 16 的复核条件；锁定面表 L6 一行与“复核条件”一节中的同一条件"}
delivers: [kosmo/0.3/F00/T03#D1, kosmo/0.3/F00/T03#D2, kosmo/0.3/F00/T03#D3]
concludes: [OD-U140]
basis: [progress/history/kosmo/2026-12-22-0.3-instantiation.md, progress/history/kosmo/2026-12-22-f00-t03-single.md]
---

# ADR-0112：kosmo 的控件层继续自建，不改用 Masonry（ADR-0045 决策 52 的复核）

- 日期：2026-12-23（America/Los_Angeles）；负责人的决定作于同日（2026-12-23T09:13:24Z 之前）。
- 编号：0112，由 kosmo 项目会话从台账领取。写作时 main（`koine@e9aae04d3`）上最大的编号是 0109。
- 状态：已采纳（经负责人批准后合并，OD-U140）。没有另标来源的各条都是写作时的推荐，随本文一起批准。
- 后续变更：暂无。
- 依据：负责人已定的复核条件，在 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 16 与 [ADR-0045](0045-kosmo-framework-rendering-determinism.md) 决策 52（Q30，2026-11-13）。0.3 实例化查得条件照字面满足，据此建任务 `kosmo/0.3/F00/T03`（[实例化记录](../../progress/history/kosmo/2026-12-22-0.3-instantiation.md)）；判据与量法冻结在[单份记录](../../progress/history/kosmo/2026-12-22-f00-t03-single.md)。负责人的批准是 OD-U140：第 (1) 题选“继续自建”，第 (2) 题选“换成三条新条件”，都是推荐项，题面写明两题都选推荐项即批准本文；回答文件在项目组工件目录 `kosmo/owner-answers/owner-answers-kosmo-20261223T0913Z.json`（SHA-256 `803e15ce6ac2275edca2458bf51b4c6e9787217d237059ceacb8cc1e4f251d32`）第 3、4 题。下载的包、依赖解析的输入与输出、文件清单在项目组工件目录 `kosmo/0.3-f00-t03/`，不入库。
- 关系：修订 ADR-0045 与 ADR-0033 中的 Masonry 复核条件：旧条件这次已经用掉，换成决策 5 的新条件。ADR-0045 决策 52 说明当时只定读法、“不改 ADR-0033 的条件”，这一次改。两份的正文不改，页首“后续变更”的注记随本 PR 加入。
- 基线：`koine@e9aae04d3`，`kosmo@611f5992`（标签 `v0.2.0`）。crates.io 与依赖解析读于 2026-12-23T07:42Z–07:50Z。

## 背景

1. ADR-0033 决策 16 定下控件层自建，并写明复核条件：“Masonry 发布带 CPU 渲染的版本时，复核通用控件层是否改用 Masonry。”ADR-0045 决策 52 把它写成可以判断的样子：crates.io 上有一个版本，有一组特性把控件树画进 CPU 内存，依赖闭包里没有 wgpu。
2. Masonry 是 Linebender 的控件库，分成几个包：`masonry_core`（控件树与各遍）、`masonry`（现成的控件）、`masonry_testing`（测试工具）、`masonry_winit`（窗口后端）。
3. 复核只管控件层，即控件树、控件接口与基础控件。视图层、结果槽、事件循环、平台接口与显示列表不在其内；Masonry 接不到这条边界上，本身就是复核结论的一部分（ADR-0045 决策 4）。

## 决策

### 条件逐条的结论（D1）

1. **判定的三项都成立；复核内容的五项中一项成立、四项不成立。** “成立”照负责人已定的读法，只看字面。“包@版本:文件:行”指 crates.io 发布包内的文件。

   | 项 | 结论 | 证据 |
   | --- | --- | --- |
   | (1) crates.io 上有这样的版本 | 成立 | masonry 0.5.0（2026-12-03T14:02:05Z）、masonry_core 0.5.0（同日 13:37:51Z）、masonry_testing 0.5.0（同日 14:02:01Z），都没有撤回 |
   | (2) 有一组特性把控件树画进 CPU 内存 | 成立 | masonry 的特性 `testing` 带入 masonry_testing（`masonry@0.5.0:Cargo.toml:50`），后者依赖 imaging_vello_cpu（`masonry_testing@0.5.0:Cargo.toml:58`）；`TestHarness::render` 画出 `RgbaImage`（`masonry_testing@0.5.0:src/harness.rs:555–595`）。这是写测试用的工具；窗口后端 masonry_winit 0.5.0 仍依赖 wgpu 30（`masonry_winit@0.5.0:Cargo.toml:102`） |
   | (3) 该组的依赖闭包没有 wgpu | 成立 | 与 framework 现有依赖一起解析，开 `testing` 时两个目标的闭包共 206 个外部包，没有 `wgpu*` 与 `naga*` |
   | (4) 闭包、许可与构建脚本合 B20 | 不成立 | 许可都落在放行集合内，其中 5 个包用旧式写法 `MIT/Apache-2.0`，各要一条许可例外。不合的是构建脚本。`testing` 带入编译 C 的 libdeflate-sys（`libdeflate-sys@1.27.1:build.rs:22`），B20 禁止。不开 `testing` 也还有一个：masonry_core 以默认特性依赖 parley（`masonry_core@0.5.0:Cargo.toml:76–77`），在 Linux 上带入 yeslogic-fontconfig-sys，它的构建脚本查找并链接系统的 fontconfig（`yeslogic-fontconfig-sys@6.0.2:build.rs:8`）。链接可以改成运行时加载（`fontique@0.12.0:Cargo.toml:43` 的特性 `fontconfig-dlopen`，照清单推出，没有编译验证），包本身去不掉：它声明 `links`、构建依赖 pkg-config，过不了 kosmo 的检查（`kosmo@611f5992:CONTRIBUTING.md:870–873`），要逐个审查、记作例外 |
   | (5) 不起线程（B30） | 成立 | masonry 与 masonry_core 的源码没有起线程。新增的 119 个包里，测试之外有起线程或并行代码的是 oxipng、wyz、image、indexmap，分别由特性 `parallel`、`garbage`、`rayon`、`rayon` 打开，解析结果中都没有开 |
   | (6) R1–R11 能写成它的结构 | 不成立 | 11 条中 10 条能，R6 不能，见决策 2 |
   | (7) 渲染与 ADR-0045 决策 37、38 能共存 | 不成立 | 自带的 CPU 画法固定打开 vello_cpu 的 `text`（`imaging_vello_cpu@0.0.3:Cargo.toml:80–86`），决策 38 第 1 点不许；`std` 与 `png` 是默认特性，直接依赖它时可以关。不用它时，要自写一层，把 Masonry 画出的场景（`f64` 坐标，含渐变、模糊与滤镜，`imaging@0.0.2:src/record.rs:377`）转成 kosmo 的显示列表（26.6 定点，7 种命令，`kosmo@611f5992:framework/render/src/list.rs:255–313`） |
   | (8) 控件层的边界仍干净 | 不成立 | 边界之外也要改：视图比对改为经 `WidgetMut` 写入，焦点导航与按键绑定移进 Masonry 的焦点遍与控件，另加上一项的转换层。控件层之外直接要改的产品文件有 7 个（`framework/ui` 5 个，`desktop/calc` 2 个） |

2. **R1–R11 逐条**（规则见 ADR-0045 决策 36）。“能”指不改 Masonry 的源码就能守住这条规则，可以由外层或自写的控件来做；标“没有试写”的只读了接口。

   | 规则 | 能否写成 Masonry 的结构 |
   | --- | --- |
   | R1 绘制只读视图模型 | 能，要自己包一层：绘制的上下文里没有模型、执行端口与平台端口（`masonry_core@0.5.0:src/core/contexts.rs:153`），但 `paint` 取 `&mut self`（同包 `src/core/widget.rs:397`），控件能改自己手里的数据，要另包一个只给 `&self` 的接口（没有试写） |
   | R2 数据流 | 能：控件只交出动作，由外层的 `update` 处理 |
   | R3 版本 | 能：结果槽在外层，不受影响 |
   | R4 焦点代次 | 能，代次由外层记：Masonry 的焦点没有代次，但事件逐个处理，外层可以在每个事件前后比较 `RenderRoot::focused_widget`（`masonry_core@0.5.0:src/app/render_root.rs:1088`），焦点变了就换代次、丢掉旧代次的输入（没有试写） |
   | R5 受限画布 | 能：控件只拿到画笔，场景的上限由外层加 |
   | R6 缓存核算 | 不能：场景缓存是包内私有的散列表（`masonry_core@0.5.0:src/app/render_root.rs:156`），条目只随控件增减，不计字节，外层数不到，也不能丢弃 |
   | R7 重启重建 | 能：外层照模型重建控件树 |
   | R8 时间注入 | 能：`RenderRoot::new_with_clock`（同文件 `:362`） |
   | R9 共用的编辑设施 | 能，但文字控件要自写：现成的文字框自己持有内容与选区（`masonry@0.5.0:src/widgets/text_area.rs:57`），按键处理写在控件里（同文件 `:528–616`），没有撤销；kosmo 的编辑结构在模型里，与公式编辑共用命令与撤销 |
   | R10 语义编辑 | 能：只在外层 |
   | R11 分阶段、多个 surface | 能：每个 surface 一个 `RenderRoot` |

### 比较与结论（D2）

3. **两种选择的三项指标。** 改用一列不带测试工具，画面经自写的转换层接到 kosmo 的渲染；它比照字面条件的一组（带测试工具）对改用有利。只用 masonry_core 时的数见“不采纳的方案”。

   | 指标 | 继续自建 | 改用 masonry 0.5.0 |
   | --- | --- | --- |
   | 要重做的文件（`framework/` 与 `desktop/` 共 320 个 `.rs` 文件，含测试） | 0 | 88：重写 64（产品 29、测试 35），改调用 24（产品 7、测试 17）。按位置：`framework/ui` 40、`framework/controls` 24、`framework/math-controls` 7、`framework/backend-headless` 6、`framework/sdk` 2、`desktop/` 9。两个控件 crate 的文件有一部分是换成现成控件，不是重写，也照冻结的量法计入 |
   | 新增外部包（framework 的两个目标，现有 87 个） | 0 | 99，合计 186；带上测试工具为 119，合计 206。parley、skrifa 等 8 个包与现有版本不同，要并存两份 |
   | 确定性像素 | 不变 | 变差：现有的包中有 12 个因此打开 `std`，其中 kurbo、color、polycool 的数学函数由 `libm` 改走平台数学库，ADR-0045 决策 45 不许；版面由 26.6 定点变成 `f64`；含控件的金样全部重做 |
   | 无障碍树 | 不变 | 两边用同一版 AccessKit（0.25.2），能接上；但节点标识来自进程内的全局计数器（`masonry_core@0.5.0:src/core/widget.rs:670`），同样的操作不再保证得到同样的标识，树的金样要重做 |

   另外，masonry 0.5.0 要 Rust 1.100（`masonry@0.5.0:Cargo.toml:14`），kosmo 锁在 1.99.0（`kosmo@611f5992:rust-toolchain.toml:3`），改用要先升工具链。

4. **继续自建，不改用。** 理由：
   - 改用要放弃的正是自建换来的东西：跨主机一致的像素，不带构建脚本例外的依赖，能计量、能丢弃的缓存。
   - 0.3 能从它省下的不多，集中在两个任务：`kosmo/0.3/F02/T00` 的可度量叶子、度量缓存、按基线对齐与滚到可见（如 `masonry@0.5.0:src/widgets/flex.rs:1088`，`masonry_core@0.5.0:src/core/contexts.rs:557`），`kosmo/0.3/F05/T01` 的按实际高度滚动（`masonry@0.5.0:src/widgets/virtual_scroll.rs:7`）。其余是二维排版、公式编辑与计算流程，它们所接的 `framework/ui` 与 `framework/math-controls` 反而要先重做。
   - 文字编辑省不下来：它的文字框接不上 kosmo 放在模型里的编辑结构（决策 2 的 R9），仍要自写。

### 下一次复核（D3）

5. **新条件：下面三项都满足，才由当次的计划变更建复核行。** 对象是 crates.io 上最新的 masonry，或它拆出、提供现成控件的包；原来的判定（能画进 CPU 内存，依赖闭包没有 wgpu，只在源码仓库里出现的不算）照旧是前提。三项都按不带测试工具、换得掉控件层的一组特性量；前提里的 CPU 画法可以由带测试工具的一组满足。
   1. **依赖。** 加进 framework 之后，两个目标的闭包里没有一个新包要在放行表写构建脚本的例外（`links-exception`、`native-code-exception`、`download-exception`，`kosmo@611f5992:CONTRIBUTING.md:1023–1024`）；可以开关各包公开的特性。现在差 yeslogic-fontconfig-sys 一个。
   2. **像素。** 解析结果中，路径与颜色的包（kurbo、peniko、color、polycool）、光栅库（vello_cpu、vello_common、glifo、fearless_simd）和文字栈（parley、parley_engine、fontique、harfrust、skrifa、read-fonts，含 Masonry 另带的版本）都没有打开 `std`。现在开着的是前四个与 Masonry 另带的文字栈。
   3. **文字框。** 现成的文字框能只显示外面给的内容与选区，把按键交成编辑请求，由外面决定怎样改。现在内容与选区由它自己持有、自己改。

   前两项照 framework 的 `Cargo.lock` 做一次依赖解析就能判断，第三项看文字框的源码。三项是这次不成立的几处中最先要解决、也容易查的；都满足之后复核什么，照 ADR-0045 决策 52 的“复核的内容”，结论仍可能是不改用。
6. **时间：每次 kosmo 版本实例化查一次**，在实例化记录中写日期、所查的版本与结论，不满足就不建行。这是 ADR-0045 Q30 选定的做法，不变。下一次是 0.4 的实例化。

## 不采纳的方案

- **改用 masonry。** 见决策 3、4。
- **只用 masonry_core，控件自写。** 新增的包降到 49 个，但 fontconfig 的包与多开的 12 个 `std` 都来自 masonry_core，第 (4)、(6)、(7)、(8) 项照样不成立；控件树 kosmo 已经有了，单换它省不下控件。所以决策 5 的对象也不含这条路。
- **保留原条件。** 0.5.0 之后它总是成立，每次实例化都会再建一行，复核同样的几处。

## 未改变的事项

- ADR-0033 决策 16 的自建路线，ADR-0045 决策 4 的控件层边界、决策 52 的“复核的内容”。
- kosmo 的代码、依赖与文档，本文都不动。

## 后果与取舍

- 控件与文字编辑继续由 kosmo 自己写、自己维护，这是代价。Masonry 已有而 kosmo 还没有的控件，照[目标全集](../../plans/kosmo-target-scope.md)，开关、单选组、分隔视图与列表虚拟化排在 0.4，复选框与多行文字区排在 0.5；0.4 实例化时的那次查，正好在自写它们之前。
- 新条件比旧条件严。Masonry 在别处有大进步、这三项却没有全满足时，不会自动触发复核；负责人可以随时另提。

## 复核条件

决策 5 的三项都满足时，查法照决策 6。复核结论写入新的 ADR，不追改本文。

## 执行与证据

- 本文与 `kosmo/0.3/F00/T03` 的[单份记录](../../progress/history/kosmo/2026-12-22-f00-t03-single.md)在同一个 PR 合入，计入该任务的预算（1 个 PR）。合入后没有要实施的代码。
- 同一 PR 的随改：
  - ADR-0045 与 ADR-0033 页首“后续变更”的注记；
  - [目标全集](../../plans/kosmo-target-scope.md)“框架路线”一条的最后一处复核条件，由旧条件改为指向本文，这一条的其余文字不动。
- 量法：
  - 文件数：定义控件树、控件接口、各遍与基础控件的文件，以及实现 `Control` 的文件，记“重写”；其余导入控件接口或控件 crate 的文件，记“改调用”。只数直接写到的，经测试辅助模块间接用到的不计，所以是下限。
  - 外部包数：以 framework 的 `Cargo.lock` 与现有依赖为起点，加上 `masonry = "=0.5.0"` 解析，`cargo metadata --filter-platform` 取两个目标（`aarch64-unknown-linux-gnu`、`aarch64-apple-darwin`）的正常与构建依赖的并集，按包名与版本对 `kosmo@611f5992:framework/allowlist.toml` 求差。

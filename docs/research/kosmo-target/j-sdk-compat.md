---
kind: research
date: 2026-11-09
baseline: [kosmo@deecfee, krepi@73b8aaa]
codes: [J01, J02, J03, J04, J05, J06, J07, J08, J09, J10, J11, J12, J13]
---

# kosmo 目标域 J：SDK、第三方应用与 Linux 兼容

整理日期：2026-11-09（America/Los_Angeles）。本文展开 [kosmo 目标全集](../../../plans/kosmo-target-scope.md) 中 J 域的代码 J01–J13，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收；负责人已定的事项注明出处，写作“负责人 2026-11-09 已定（题号）”：“方向 n”指负责人 2026-11-08 在对话中给出的五个方向，“A10 子项 (ii) 的 (a)”“B11”一类题号指负责人 2026-11-09 对研究问题清单 A 组 13 题与 B 组 74 条的回答（B 组整体按推荐默认接受），“设计 Q3”指设计阶段三题的回答；这些回答随 [ADR-0033](../../decisions/0033-kosmo-long-term-plan.md) 入库，负责人已定的事项以它为准。设计阶段自定、随该 ADR 交负责人审阅的事项标“设计定，随 ADR-0033 审阅”；其余都是研究的推荐，写作“推荐”或“研究的判断”。代码的名称与版本落点以目标全集为准，“版本落点”一项照录目标全集的部分与版本，并写明与前后各版的衔接。跨域的读法与共同先例见共用约定 `docs/research/kosmo-target-foundations.md`。

内部引用写作 `路径:行`「摘录」：casxi-build 的路径相对仓库根，行号按本文所在的提交核对（本段内部引用的写法与读法只管 2026-11-28 之前已有的引文；此后新写的不论引哪个仓库都逐处钉提交，见共用约定的[出处、题号与核对标注](../kosmo-target-foundations.md#出处题号与核对标注)），引的是本次计划变更（ADR-0033）改写之前的原文时写作 `casxi-build@960cc1a:路径:行`。kosmo 写作 `kosmo:路径:行`（main@`deecfee`），krepi 写作 `krepi:路径:行`（main@`73b8aaa`）。实现现状：kosmo 的 main@`deecfee` 只有文档、logo、提交钩子与 `xtask/`，没有 SDK、绑定或兼容服务的代码；兼容与移植仓库还不存在。外部资料按代码分组列在文末参考文献，研究时标“未核实”“未核对”或“检索摘要”的照样保留，不升级成事实。代码块中的 Rust、C、Go 与接口描述是研究草图，用来说明接口的粒度，不是设计；名称都是拟定。

## 域概览

J 域是 kosmo 面向自己仓库之外的程序的一层，由两半组成。

- **SDK 一半（J01–J06）**：第三方应用与 kamp、kyklo、krino 这类外部仓库的应用怎样取用 kosmo 的框架与显示协议：门面 crate 与契约清单（J01），发布与分层稳定承诺（J02），模板工程、开发文档与开发工具（J03），显示协议的接口描述与各语言绑定（J04、J05），以及让平台层小的第三方工具包直接说 kosmo 协议的原生后端（J06）。
- **Linux 兼容一半（J07–J13）**：未修改的 Linux 桌面程序在 kosmo 桌面上运行时显示一侧所需的全部：Wayland 兼容服务（J07）、X11 桥（J08）、兼容路径的缓冲与渲染（J09）、输入与数据传输（J10）、字体、主题、光标与设置（J11）、D-Bus 与 portal（J12），以及把 Linux 程序、兼容服务与 Xwayland 作为一组启动与回收的应用组（J13）。

负责人 2026-11-08 已定（方向 4）：kosmo 承接 Linux 中显示协议与显示服务器、GUI 工具包与开发框架、桌面环境三层项目的功能；Linux 桌面程序的显示兼容（类比 XWayland）归 kosmo，Linux ABI 的机制仍归 krepi 0.5「Linux 兼容」。两半在 Linux 中各有对应：SDK 一半对应 GTK、Qt 的开发包、文档与 libwayland-client 一类的协议客户端库；兼容一半对应 XWayland 与 xdg-desktop-portal 在 GNOME、KDE 中的角色。不同之处在于 kosmo 的原生协议不是 Wayland（负责人 2026-11-09 已定，A4 的 (c)：基于 krepi capability 与 IPC 的自有协议，附 Wayland 对照表），所以兼容一半要做一层完整的协议翻译，而不只是在合成器里多接一种客户端。

在 kosmo 的分层中，J 域是最上面的第 10 层（第三方应用与 Linux 兼容）。SDK 的门面、C ABI 客户端库与绑定的生成器在 `framework/` 工作区；兼容服务与工具包原生后端在另立的兼容与移植仓库，经 crates.io 取用 `display/` 的导出 crate 与客户端库 `kosmo-client`。兼容服务是 kosmo 显示协议（IF-23）的普通客户端，每个 Linux 应用一个实例，不进 GUI 可信基：输入交给谁、谁的像素画在哪里，由 `display/` 的可信核心决定，兼容服务被攻破时只得到它所服务的那个应用本来就有的 surface 与焦点范围。

与相邻各域的分工：

- 显示协议本身、Wayland 对照表（S01，其 0.8 部分是兼容对照表）、光标（S11）、截屏与录屏授权（S12）、剪贴板中介与兼容类型映射（S13）、替 Linux 程序重连（S14 的 0.8 部分）、外壳特权协议与窗口策略（S16），以及执行隔离的可信核心，归 S 域，见 [显示协议与显示服务器](s-display-server.md)。J 域只写翻译与接入。
- 键位表与给兼容服务的物理码和键义（K02）、文本输入与输入法（K09）、指点（K10，其 0.8 部分是兼容路径的指点）归 K 域，见 [输入、键位与焦点](k-input-focus.md)。
- 框架的应用模型（W13）与平台后端接口（I 域的 I01）是 SDK 第一层的主体，它们的 v1 冻结由 J02 承接；框架本身归 W、G、C 域，见 [框架核心与应用模型](w-framework-core.md)。
- 外部与兼容应用窗口在外壳中的集成（H17）、第三方框架的文件对话框（H14 的 0.8 部分）、应用的安装与登记界面（H12）归 H 域（`docs/research/kosmo-target/h-desktop-environment.md`）。
- Linux 主机上供兼容服务开发使用的 Wayland 前端（I07 的 0.8 部分）、依赖倒置与 krepi 集成入口（I09，在编程与证明版复核）归 I 域（`docs/research/kosmo-target/i-platform-integration.md`）。
- 兼容与移植仓库的布局与检查入口（Z01 的 0.8 部分）、拆仓触发（Z02）、依赖放行与许可（Z03）与联合验收输入（Z16）归 Z 域（`docs/research/kosmo-target/z-engineering-verification.md`）。
- 小组件的受限画布宿主（C13）与小组件脚本运行时（U15）不在本域：负责人 2026-11-09 已定（B43），控件级的 IPC 界面协议只用于小组件脚本与受限画布，不作第三方应用的 API。

对整个域有约束的负责人决定：

- 负责人 2026-11-09 已定（A9 的 (a)）：kosmo 单仓可拆，kamp、kyklo、krino 在各自仓库建在框架上，经 crates.io 取用；首次发布随 SDK 第一层（编程与证明版），每次发布由负责人授权；结构化数学版先于它到达、而 kamp 要在那时取用框架的，首次发布提前到那一版的门，或 kamp 以 submodule 锁定 kosmo 的标签提交过渡。
- 负责人 2026-11-09 已定（B11）：平台后端接口与应用模型在 krepi 0.4「平台 ABI/SDK v1 稳定契约」时冻结为 v1；组件、布局与主题的 API 到 kosmo 1.0 才承诺稳定，此前标为不稳定。
- 负责人 2026-11-09 已定（B43）：框架层到 1.0 只给 Rust API；其他语言经协议层的 C ABI 客户端库及其上的绑定接入。
- 负责人 2026-11-09 已定（B44）：krepi 交付 sysroot、平台 SDK、设备侧安装与联合验收；kosmo 交付框架 SDK（crate、模板工程、开发文档与开发工具）与显示协议的客户端库及一致性测试；第三方工具包后端的归属按 A10；发布到 crates.io 的时点另经负责人授权。
- 负责人 2026-11-09 已定（A10 的 (a)，范围变更）：kosmo 提供独立的 Wayland 兼容服务，每个 Linux 应用或安全上下文一个实例，是 kosmo 原生协议的普通客户端，不进可信核心，可信核心不解析 Wayland 线协议；Qt、GTK 不再作原生移植目标，它们的程序经 Linux 兼容以未修改的二进制运行；工具包原生后端只写 SDL3 与 winit，Qt 的 QPA 视需求、放在 1.0 之后。ADR-0033 据此修订 ADR-0007 决策 5 的读法。子项：(i) 取 (b)，兼容服务首次入库即另立兼容与移植仓库；(ii) 取 (a)，X11 纳入，每个 X11 程序一个 rootless Xwayland；(iii) 取 (b)，运行未修改的 D-Bus 守护进程，kosmo 实现 Settings、FileChooser、截屏授权等少数 portal；(iv) 取 (a)，兼容路径另支持 USB 指点设备，krepi 的输入驱动因此要支持 USB 指点设备。
- 负责人 2026-11-09 已定（B55）：1.0 的原生应用只用按键，原生应用的指点与触摸在 1.0 之后。
- 负责人 2026-11-09 已定（设计 Q3 的 (a)）：兼容与移植仓库中的任务编为 kosmo 当时版本的任务，由 kosmo 的线执行；这个仓库在 0.8 实例化时由该版的 ADR 建立（公开、MIT），检查入口与规则由该版首个任务建立。
- 负责人 2026-11-09 已定（B53）：兼容服务开工时，为它的开发在 Linux 主机上加 Wayland 前端，它对 kosmo 服务器是普通客户端，不进可信核心，要系统 C 库的例外或单独的二进制 crate，例外随该任务交负责人。
- 负责人 2026-11-09 已定（B20）：代码许可的放行集合是 MIT、Apache-2.0、BSD-2-Clause、BSD-3-Clause、ISC、Zlib、Unicode-3.0，其他逐个审查；禁止编译 C/C++ 或在构建时下载的构建脚本，例外逐个审查。这是 SDL3 的视频驱动等 C 代码只放在兼容与移植仓库的原因之一。
- 分工（ADR-0033 由上述推荐默认推出）：兼容环境所需的 Linux 用户态组件（Xwayland、D-Bus 守护进程、fontconfig、软件 GL 等）属于 krepi 0.5「Linux 兼容」的固定版本用户态，由 krepi 打包与审查许可，kosmo 只交兼容服务与 portal；兼容服务所需的 AF_UNIX、描述符传递、memfd 与封存由 krepi 0.5 提供。后者是 Linux ABI 的机制（方向 4），登记为 krepi 的“0.2 前复核的已定输入”；前者的打包分工研究没有写明，作为 kosmo 的需求由 `kosmo/0.1/F04/T04` 写入对 krepi 的需求 v1，在已定输入中登记为待 krepi 0.5 实例化确认，0.8 以确认为前提（ADR-0033 决策 23）。

各代码所在的位置与首个消费者（crate 名与位置是候选，以布局表为准）：

| 代码 | 所在位置 | 首个消费者 | 版本 |
| --- | --- | --- | --- |
| J01 | `framework/` F3 的门面 `kosmo-sdk`（0.1 起已有，只做再导出）与契约清单 | kosmo 的第一方应用（0.1 起只经门面依赖框架）；外部的首个消费者是兼容与移植仓库或 kamp、kyklo、krino 之一 | 编程与证明版 |
| J02 | 布局表的可发布标记、发布核对与稳定承诺的文字；1.0 的稳定条件 ADR | 首次发布后的外部消费者 | 编程与证明版、1.0 |
| J03 | kosmo 仓库中的模板工程、开发文档与主机工具 | 第三方开发者 | 0.8 |
| J04 | 接口描述与生成器；C ABI 客户端库（`framework/`，与 `kosmo-client` 相邻） | SDL3 的视频驱动（J06）、Go 绑定（J05）、C 与 C++ 写的原生程序 | 编程与证明版 |
| J05 | 由同一接口描述生成的 Go 包（位置待该版定） | Go 写的原生程序 | 0.8 |
| J06 | 兼容与移植仓库 | 原生移植的 SDL3 与 winit 程序 | 0.8、1.0 之后 |
| J07–J13 | 兼容与移植仓库；Linux 用户态组件由 krepi 打包（待 krepi 0.5 实例化确认） | 冻结清单内的未修改 Linux 桌面程序 | 0.8（J08 另有 1.0 之后的部分） |

## 域内共同约定

### 原生路径与兼容路径

非 kosmo 框架写的程序进入 kosmo 桌面有两条性质不同的路，不能互相替代：

| 程序的来源 | 路径 | 代码 | 主要前提 |
| --- | --- | --- | --- |
| 用 kosmo 框架写的 Rust 应用 | 经 `kosmo-sdk` 依赖框架，框架经显示协议连服务器 | J01–J03 | crates.io 上已发布的框架（J02） |
| C、C++、Go 写的原生程序，自己画或自带小工具包 | 经 C ABI 客户端库或 Go 绑定直接说显示协议 | J04、J05 | krepi 0.4 的 C、C++ 与 Go 端口 |
| 原生移植的 SDL3、winit 程序 | 工具包的 kosmo 原生后端 | J06 | J04；krepi 0.4 的原生 POSIX 与动态装载 |
| 未修改的 Linux 桌面程序（GTK、Qt、SDL、winit、Tk 等） | Linux 兼容层上的 Wayland 兼容服务，X11 程序另经 rootless Xwayland | J07–J13 | krepi 0.5「Linux 兼容」与兼容所需的 Linux ABI 机制 |

两条路的收据分开记录：`koine@dc7e16bc:docs/architecture/standard-library-support.md:94`「Linux 兼容测试与 Casxi 原生移植分别记录，重新编译成功不算未修改二进制通过」。原生路径不能靠把 krepi 目标声明成 Linux 来绕过移植：`koine@dc7e16bc:docs/architecture/standard-library-support.md:126`「不得仅为让依赖编译而伪装 Linux target」。

### 兼容的三条结构规则

研究推荐、并由 A10 的回答采纳了结构的部分：

1. **隔离由可信核心执行，不由兼容服务执行。** 兼容服务每应用一个实例时，Wayland 的“每个客户端只见自己的对象”与 kosmo 的“每个会话只见自己的 surface”是同一条边界，兼容服务不必自己保证客户端之间的隔离，它与 Xwayland 因此不进可信基。
2. **策略丰富的部分不受信。** 窗口出现在哪里（窗口策略）、装饰与主题、协议翻译都在可信基之外；可信核心只执行“谁的像素画在哪里、输入交给谁”的规则。
3. **可信核心不解析复杂内容。** 字体、图片、文档与 Wayland 线协议的解析都在不可信的一侧；负责人 2026-11-09 已定（A10 的 (a)）：可信核心不解析 Wayland 线协议。

### 其他约定

- **冻结清单。** 兼容的范围写成冻结清单：放行的 Wayland 全局对象与各接口的版本、X11 的范围、D-Bus 与 portal 的清单、冻结的 Linux 程序集；新增一项走计划变更。0.8 的门要求清单逐项有测试（目标全集 0.8 的覆盖型义务）。旧计划的判据是这一做法的起点：`koine@036c1059:archive/plans/archive/system.md:348`「程序集（≤3 个，固定构建与 SHA-256）与所需显示协议子集（按 T03 决策）冻结」。
- **复制先行。** 跨进程的缓冲先走复制，零拷贝等性能证据：`casxi-build@51cefbdc:docs/architecture/application-platform.md:40`「先验证复制路径，再对照共享路径，零拷贝收益等待性能证据」。
- **有界与断开。** 每条连接的入站与出站缓冲、每个应用组的 surface 数与缓冲字节都有上限；客户端长期不读事件时断开它，不让兼容服务或显示服务器无限缓冲。
- **主机先行。** 兼容服务与工具包后端的大部分工作可以在 Linux 主机上用真实的 Linux 程序先做（Wayland 前端是 I07 的 0.8 部分），设备上的验收等 krepi 0.5；主机结果不代替设备结果：`casxi-build@51cefbdc:docs/architecture/application-platform.md:119`「预览通过不能替代 syscall 隔离、设备驱动、内存限制或断电测试」。
- **兼容最后、可降级。** 0.8 先交开放平台（`v0.8.0-dev.1`），Linux 兼容排在最后（`v0.8.0`），失败时可以降级，不拖住其余内容（目标全集 0.8 的范围说明）。案例中外部兼容的桥是最先被放弃、最晚做成的部分：Fuchsia 废弃了它的 Wayland 桥（已核对），Haiku 的 Wayland 兼容层到 R1 beta 4 才让 GTK3 程序可用（检索摘要）。
- **验证等级。** 兼容服务 A1，另加 Wayland 消息解码器的模糊测试；Xwayland A0；SDK 门面与模板 A0，C ABI 客户端库的契约 A1；本域没有 A2 的对象。
- **公开仓库。** kosmo 与兼容与移植仓库都是公开仓库（MIT）：它们的文档、模板与示例不写计划编号、目标全集的代码与私有仓库名，SDK 文档从使用者的角度写。
- **依赖。** kosmo 主仓的外部依赖只用 crates.io 上精确锁定的包，不用 git 依赖与仓库外的 path 依赖，不依赖 krepi 的 crate（[kosmo 交付计划](../../../plans/kosmo.md#项目边界)）；兼容与移植仓库的规则由它的首个任务建立（设计 Q3 的 (a)），它经 crates.io 取用 kosmo 的 crate，所以 kosmo 的首次发布要先于兼容服务的开工。
- **版本的读法。** 版本落点照目标全集。与 krepi 0.4 配对的编程与证明版暂记 0.6，与结构化数学版的次序按前提到达（负责人 2026-11-09 已定，B05）；J01、J02 的第一层部分与 J04 在编程与证明版，引用它们时写“目标全集的 J01”，不写版本号。

## 子功能

### J01 SDK 门面与契约清单

**功能描述**

J01 定义第三方应用看到的 kosmo：一个门面 crate `kosmo-sdk`，加一份列出第三方可以依赖什么、承诺到什么程度的契约清单。

- **门面。** `kosmo-sdk` 只做再导出，不含逻辑：框架核心（应用模型、视图与状态、布局、命令、撤销、剪贴板、帧时钟、无障碍）、通用控件、作业与文档客户端、后端的选择（无头后端供测试，显示服务器客户端后端供运行），以及以特性提供的数学组件（公式编辑与排版控件、与 kalyx 的适配）。门面是 kosmo 的第一方应用与第三方应用共用的唯一入口：按 kosmo 的布局规则，`desktop/` 只经门面与客户端库依赖 `framework/`，第一方应用与第三方应用一样只经门面（[kosmo 交付计划](../../../plans/kosmo.md#仓库内部布局与拆仓触发)）。
- **契约清单。** 门面的每个公开项属于三类之一：第一层（平台后端接口与应用模型；研究的读法是含生命周期、区域、命令、撤销、剪贴板与作业、文档客户端），在 krepi 0.4「平台 ABI/SDK v1 稳定契约」时冻结为 v1；组件、布局与主题的 API，到 kosmo 1.0 才承诺稳定，此前标为不稳定；只供 kosmo 内部使用、不作任何承诺的项。前两类由负责人 2026-11-09 定（B11），第三类与第一层的确切边界是研究的推荐，由编程与证明版的任务写定；清单是机读的，`cargo xtask check` 据它核对门面的公开项。
- **两层 SDK。** 开发者拿到的“krepi 桌面应用 SDK”由两份产物组成（负责人 2026-11-09 已定，B44）：krepi 的平台 SDK（用户态 target、sysroot、CRT 与 Rust `std`、C、C++ 与 Go 的工具链、应用描述与签名打包工具、设备侧安装与联合验收）与 kosmo 的框架 SDK（框架 crate、模板工程、开发文档与开发工具，以及显示协议的客户端库与一致性测试）。J01 是框架 SDK 的 crate 一面；模板与工具在 J03，C ABI 客户端库在 J04。

门面在 0.1 就已出现，但只是再导出：`kosmo/0.1/F03/T02` 交付“`framework/` 的门面 `kosmo-sdk`（只做再导出、不稳定、不发布）”。研究把“`desktop/` 在门面出现之前怎样依赖框架”留给设计，设计取了“0.1 就建只做再导出的门面”（设计定，随 ADR-0033 审阅），所以第一方应用从第一行代码起就只经门面。J01 把它改为有契约清单的稳定第一层，并随首次发布（J02）第一次对仓库之外开放。

**示例**

一个第三方的单位换算应用只依赖门面（版本号随该版的标签，写作 `0.y.0`）：

```toml
[dependencies]
kosmo-sdk = { version = "=0.y.0", features = ["math"] }
```

```rust
use kosmo_sdk::app::{App, Effects};          // 第一层：应用模型（v1，稳定）
use kosmo_sdk::controls::{column, label};    // 组件：不稳定，到 1.0
use kosmo_sdk::math::formula_line;           // 组件，特性 math：不稳定，到 1.0

struct Converter { /* … */ }
impl App for Converter { /* update 与 view，见框架核心 */ }
```

契约清单中对应的三行（草图）：

| 公开项 | 类别 | 起始 | 说明 |
| --- | --- | --- | --- |
| `kosmo_sdk::app::App` | 第一层 v1 | 编程与证明版 | 与 krepi 的 ABI/SDK v1 同步冻结 |
| `kosmo_sdk::controls::column` | 组件，不稳定 | 编程与证明版 | 到 kosmo 1.0 才承诺 |
| `kosmo_sdk::math::formula_line` | 组件，不稳定，特性 `math` | 编程与证明版 | 依赖 kalyx 的适配层 |

kyklo 的几何应用依赖第一层与一部分组件；kosmo 改动某个组件时，它在 1.0 之前可以不兼容，但要在发布说明中列出，kyklo 随下一次锁定一起改。

**理论基础**

- **门面与 API 面。** 门面把“公开什么”集中到一处：对外承诺的只是门面的公开项，内部 crate 的划分可以随拆仓与重构改动而不影响使用者。这与 kosmo 的拆仓设计一致：拆出的单位只经导出接口被依赖。
- **稳定性分层。** 不同部分的演进速度不同：平台接口与应用模型是应用与系统之间的契约，变动的代价落在每个应用上，应该先冻结；控件、布局与主题随第一方应用的需要演进最快，过早承诺会冻结尚未成熟的设计。案例研究的结论是“过早定 API”是最常见的返工来源：Fuchsia 的 Scenic 把 3D 场景图 API（Gfx）换成 2D 的 Flatland，Modular 框架先后被 session 与 RFC-0189 的窗口管理取代。
- **Rust 没有稳定 ABI。** 只给 Rust API 时，应用以 Cargo 依赖框架、静态链接自己的一份框架代码；框架升级要重编应用，每个进程各有一份框架代码与缓存（研究的判断）。这是“到 1.0 只给 Rust API”的代价，也是 C ABI 只做到协议层的理由之一（J04）。

**实际应用**

- iced 与 Xilem 以一个主 crate 对外、内部按子功能分为多个 crate，全部同一版本（两者的 `Cargo.toml` 已核对）；Slint 的主 crate `slint` 对外，内部 crate 在描述中写明不承诺，例如 `i-slint-core` 写“Internal Slint Runtime Library.”（已核对）。
- 分层承诺的先例：Flutter 的嵌入接口保持稳定而框架演进（已核对）；案例研究的读法是 Android 的应用模型比它的界面工具包长寿（Jetpack Compose 1.0 的发布说明，检索摘要）；Slint 到 1.0 才承诺 1.x 向后兼容（已核对）。
- COSMIC 的应用经 libcosmic 构建，libcosmic 建在 iced 上，以模板交给开发者（已核对）；cosmic-comp 在 1.0 之后仍做了 iced 的改基（检索摘要），说明框架的底层到 1.0 之后仍会动。
- TI-Nspire 的第三方能力多年是一个 Lua 脚本画布加事件回调，而不是完整的原生 SDK（检索摘要）。casξ 的小组件与受限画布对应这一形态（CAP-14），完整的第三方桌面应用 SDK 可以晚于它，这也是 J01 落在编程与证明版、而小组件更晚的原因之一。
- 旧计划把 SDK 整体放在 krepi：`casxi-build@960cc1a:plans/krepi-target-scope.md:347`「SDK 打包（框架 sysroot、模板工程与开发文档）」；按方向 3 与 B44 的分层，框架一面归 kosmo。

**接口与结果**

```rust
// kosmo-sdk 的模块树（草图）；只有再导出。
pub mod app;        // 第一层：App、Effects、生命周期事件、区域宿主（W13、W12）
pub mod platform;   // 第一层：平台接口与后端选择（I01、I02、I05）
pub mod jobs;       // 第一层：作业客户端与版本化结果（W14）
pub mod doc;        // 第一层：文档客户端与共享值绑定（W15）
pub mod commands;   // 第一层：命令、撤销与剪贴板（W04、W05、W10）
pub mod view;       // 组件：视图、布局与主题（W01–W03、W06），不稳定
pub mod controls;   // 组件：通用控件（C01–C04），不稳定
#[cfg(feature = "math")]
pub mod math;       // 组件：数学编辑与排版控件，经 kalyx 适配（E、Y 域），不稳定
pub mod testing;    // 测试支撑：无头后端、事件脚本、按角色与名字的查询（J03）
```

结果是：

- 门面的每个公开项在契约清单中恰有一行；清单写类别、起始版本与弃用状态。
- 第一层的项带版本号 v1，和 krepi 的 ABI/SDK v1 同版冻结；不稳定的项在文档与清单中都标明，使用者能机械地知道自己依赖了什么。
- 与 krepi 平台 SDK 的版本对照表：每个 kosmo 版本对应哪一版 krepi 平台 SDK 与哪一版显示协议，写在框架 SDK 的文档中。

**前置条件**

- 门面已在 0.1 存在（`kosmo/0.1/F03/T02`），第一方应用只经门面依赖框架，由布局检查执行；J01 不新建 crate。
- 负责人 2026-11-09 已定（B11、B44、A9 的 (a)），见域概览。
- 跨项目前提：krepi 0.4「平台 ABI/SDK v1 稳定契约」（锚 R4），第一层要与它同步冻结；同一版要在 ABI/SDK v1 时复核依赖倒置（I09 的编程与证明版部分），复核若改为由 krepi 发布中立的协议 crate，第一层中平台接口的形状要随之核对。
- 应用模型（W13）在 0.4 接上 krepi 的应用登记与生命周期，第一层冻结的是设备上已经跑过的应用模型，而不是只在主机上存在的。
- 框架核心与通用控件不依赖 kalyx（负责人 2026-11-09 已定，B42），所以数学组件只能以特性提供，不带特性的门面不拉入 kalyx。

**工程要点**

- 门面不写逻辑；再导出的项不改名，免得使用者在文档里看到两个名字。特性只增不减，默认特性不含 `math`。
- 不稳定的项放在单独的模块路径或单独的特性下，而不是用 `#[doc(hidden)]` 藏起来：藏起来的项照样会被依赖，契约清单也就失去意义（研究的判断）。
- 公开的枚举与结构体用 `#[non_exhaustive]` 留出扩展余地；最低 Rust 版本跟随 kosmo 固定的工具链（krepi、kosmo、kalyx 三个公开仓库同版，负责人 2026-11-09 已定，B18）。
- 第一层中跨进程的部分本来就是线格式（作业、文档与显示协议的消息），Rust 类型只是包装：`casxi-build@51cefbdc:docs/architecture/application-platform.md:36`「跨边界只传固定宽度整数、显式长度字节串、对象句柄和已定义结构。Rust 引用、`Vec`、trait object、内部指针及枚举布局不能成为 ABI。Rust 包装器与底层线格式分别版本化。」所以第一层的 Rust 包装冻结时，底层线格式另有自己的版本。
- 受限模式下第三方应用的行为（哪些命令被拒、被拒时得到什么）写进第一层契约，因为限制由 krepi 在服务入口执行，框架只呈现（W16）。
- 第一方应用与第三方应用走同一个门面，任何只有第一方能用的捷径都会在布局检查中失败；这使门面从 0.1 起就有真实的使用者。

**验证方法**

- 契约清单的完整性：门面的公开项（由 rustdoc 的机读输出或等价手段列出）与清单逐项对照，多出或缺少都使 `cargo xtask check` 失败；这对应编程与证明版的覆盖型义务“每个对外 API 列入稳定清单或标为不稳定”。
- API 差异检查：第一层在相邻两个发布版本之间的差异报告接入检查，第一层的破坏性变化在 v1 之后即失败（研究推荐，参照 krepi 的 ABI 差异检查）。
- 兼容测试：上一个发布版本的样例应用（模板工程生成的应用与一个用到第一层全部入口的样例）在新版本上构建并通过它们自己的测试。
- 调用关系测试：样例应用的调用链覆盖第一层的每个公开入口，避免“列在清单里、没有任何使用者”的项。
- 布局检查：`desktop/` 只经门面与客户端库依赖 `framework/`（0.1 起已有的负例继续有效）。

**版本落点**

编程与证明版（暂记 0.6）：SDK 门面（第一层）与首次发布。0.1 起门面已存在但只做再导出、标为不稳定、不发布（`kosmo/0.1/F03/T02`）；`kosmo/0.1/F05/T00` 的 D1 要求布局表中可发布标记都为 false，对外发布写在它的“不含”列（目标全集的 J02）。结构化数学版先于编程与证明版到达、而 kamp 要在那时取用框架的，首次发布提前到那一版的门，或 kamp 以 submodule 过渡（A9 的 (a)）；那时 J01 的契约清单是否随之提前，由该版实例化时的计划变更定。组件与主题的稳定承诺在 1.0（J02 的 1.0 部分）。

**风险**

- 过早承诺：第一层冻结后，krepi 的应用模型或文档服务若还要变，只能升主版本；缓解是第一层只含在设备上跑过的部分（0.4 之后）。
- 第一方应用的需要迫使组件频繁改动，第三方在 1.0 之前要随每个版本改代码；缓解是发布说明逐项列出不兼容的改动。
- 两份 SDK 的版本对照出错时，第三方会拿到不配套的平台 SDK 与框架；缓解是对照表随每个标签核对。
- 1.0 时 kosmo 框架未必能吸引第三方，只会 C 或 C++ 的开发者没有原生框架（ADR-0033 写明的代价），他们只能用协议层的 C ABI（J04）或 Linux 兼容。

### J02 发布与分层稳定承诺

**功能描述**

J02 定义 kosmo 的 crate 怎样发布到 crates.io，以及每一层承诺到什么程度、从什么时候起。

- **发布规则**（ADR-0033 写定的推荐默认，随 A9 与 B11）：全仓所有 kosmo crate 同一版本，等于版本标签；内部依赖以 `=` 精确锁定；只从标签提交发布布局表标为可发布的 crate；每次发布由负责人授权；含字体资产的 crate 的 `license` 写 `MIT AND OFL-1.1`，首次发布前以 `cargo package --list` 核对资产在包内（[kosmo 交付计划](../../../plans/kosmo.md#仓库内部布局与拆仓触发)的“版本与发布”一条）。发布的顺序按工作区自底向上：`display/`、`framework/`、`desktop/`。
- **分层承诺**（负责人 2026-11-09 已定，B11）：第一层（平台后端接口与应用模型）在编程与证明版与 krepi 的 ABI/SDK v1 同步冻结为 v1；组件、布局与主题的 API 到 1.0 才承诺稳定。1.0 的首个里程碑是“1.0 稳定条件与定版政策”的决策（J02 的稳定条件的决定部分），它决定 1.0 承诺的是什么；研究建议它写入：Rust API 按 SemVer，公开的枚举与结构体留出扩展余地，特性只增不减，弃用至少保留一个次版本并给出迁移说明，最低 Rust 版本跟随固定的工具链。
- **与协议版本的关系。** 显示协议是独立的版本面：v0 在 0.4 的 dev.1 冻结、v1 在 1.0 冻结（S01）；C ABI 客户端库（J04）的稳定承诺不能早于 krepi 自己的 ABI v1，因为它建在 krepi 的 IPC 之上：`koine@dc7e16bc:docs/architecture/standard-library-support.md:138`「标准库常用能力、真实 std UI/CAS 和 Python/形式化必需链路通过后，才能发布覆盖这些能力的稳定 ABI」。

**示例**

编程与证明版过门时的发布（以 `v0.y.0` 代表该版的标签）：

1. 负责人授权打标签 `v0.y.0`；打标签的提交上所有 crate 的版本都是 `0.y.0`（K12 版本检查）。
2. 负责人授权首次发布；发布前把布局表中可发布的 crate 的 `publish` 打开，用 dry-run 核对包内容与字体资产。
3. 依次对 `display/`、`framework/`、`desktop/` 运行 `cargo publish --workspace --locked`；中途失败时以同一版本补发未发布的 crate，已发布的不能覆盖。
4. 第三方与兼容与移植仓库写 `kosmo-sdk = "=0.y.0"`。需要两个版本门之间的固定版本时，只能在该版设 `v0.y.0-dev.N` 检查点并另行授权发布预发布版本，使用者写 `=0.y.0-dev.N`。

**理论基础**

- **Cargo 的版本语义。** Cargo 把 0.y 的 y 当作不兼容位：“Cargo uses the convention that only changes in the left-most non-zero component are considered incompatible.”（已核对）；所以 0.y.z 期间不承诺兼容，与 krepi 的规则相同。预发布版本默认不被选中：“Version requirements exclude pre-release versions, such as `1.0.0-alpha`, unless specifically asked for.”（已核对）。
- **发布不可撤回。** “a publish is generally permanent. The version can never be overwritten, and the code cannot be deleted.”（已核对）；yank 之后“no new dependencies can be created against that version, but all existing dependencies continue to work.”（已核对）。所以发布前的核对是真正的门，发布之后只能前进。
- **统一版本与精确锁定。** 内部依赖写 `=` 使 crates.io 上的 kosmo crate 只能以同一版本组合，不会把 0.y 与 0.(y+1) 的内部 crate 混在一起；代价是没有改动的 crate 也跟着升版本。
- **分层的理由**见 J01：变动的代价落在谁身上，谁就先冻结。

**实际应用**

- 统一版本：iced、Xilem、Slint、egui；Slint 的内部 crate 以 `=` 锁定（已核对）。各 crate 独立 semver：wayland-rs，配合 release-plz 一类的发布工具（已核对）。按产品组分开发布：KDE 的 Frameworks、Plasma 与 Gear（已核对，发布频率为部分核对）。
- `cargo publish --workspace` 从 Rust 1.90 起按依赖顺序发布工作区的全部 crate，但“publishes are still not atomic”（已核对）。
- crates.io 的 Trusted Publishing 要求首个版本手动发布：“To get started with Trusted Publishing, you'll need to publish your first release manually.”（已核对）。占名不能靠空 crate（crates.io 政策的 RFC 3463，是否已采纳未核实）。
- 2026-11-08 查询 crates.io 时 `kosmo` 与 `kosmo-sdk` 都不存在（API 返回 404，读数会变）。
- Slint 1.0 才承诺 1.x 向后兼容（已核对）；krepi 在 0.4 冻结 ABI/SDK v1 并做 ABI 差异检查，是同一做法在系统一侧的先例。

**接口与结果**

- 布局表逐个 crate 标出可发布标记，K12 检查 `publish` 与标记一致；只为门面服务的内部 crate 在描述中写明不承诺稳定。
- 发布核对清单（每次发布一份，写入检查点记录）：标签提交、各工作区的锁文件、dry-run 的包清单、字体资产、发布顺序与结果。
- 稳定承诺的文字：编程与证明版写第一层 v1 的范围与破坏性变化的处理（升主版本，即 kosmo 的下一个 0.y）；1.0 的 ADR 写组件、布局与主题的承诺与弃用规则。
- 版本对照：kosmo 版本、显示协议版本、krepi 平台 SDK 版本与所锁 kalyx 版本的对应。

**前置条件**

- 负责人 2026-11-09 已定（A9 的 (a)、B11），见域概览；每次发布与每个标签都由负责人逐个授权（TS-11），立项与实例化的 ADR 都不预先授权。
- 跨项目前提：krepi 0.4「平台 ABI/SDK v1 稳定契约」（第一层冻结的同步点）；kalyx 的所需版本已在 crates.io 上（kosmo 只经 crates.io 取用 kalyx，未发布时按 TS-07 第 8 项交负责人，不改依赖政策）。
- 发布工作流是新增的 GitHub Actions 工作流，要满足 kosmo 现行的工作流规则（每个作业自设 `permissions`，PR 上的工作流不读 secrets），属于另经负责人授权的事项（研究的判断）。
- 1.0 的部分以“1.0 稳定条件与定版政策的 ADR”为前提，是 1.0 队首的决策任务。

**工程要点**

- 版本号跟随标签：标签之后的第一个合并把全部工作区根的版本与内部依赖一起改为下一检查点的版本号，K12 保证一致（0.1 之后各版的这一读法设计定，随 ADR-0033 审阅）；所以不设 dev 检查点的版本，整版期间 main 上显示的是尚未发布的版本号，README 的 Status 写明发布点只有标签提交。
- 发布不是任务：每个版本门之后的发布由负责人授权、在检查点记录中核对，不建任务行；只有首次发布的准备（可发布标记、包内容、名字）随 J01 的任务完成。
- 名字一律带 `kosmo-` 前缀，不用通用名；首次发布即占名，所以第一批可发布的 crate 要有真实内容。
- 发布中途失败：以同一版本补发；已发布的 crate 若有问题只能 yank 并发布下一个补丁版本，补丁版本要另设检查点与授权。
- 兼容与移植仓库与 kamp 等以 `=` 锁定 kosmo；外部仓库同时依赖两个不同的 kosmo 版本时 Cargo 无法合并，所以三仓与兼容仓库要随 kosmo 的版本一起升级（研究的判断）。

**验证方法**

- 发布前的 dry-run 作为检查点门的一项；包内容与资产清单逐项对照。
- K12：全部 crate 版本相同、等于 `kosmo --version`，`publish` 与布局表一致。
- 第一层 v1 之后，API 差异检查对第一层的破坏性变化即失败；组件与主题在 1.0 之前只报告、不失败。
- 兼容测试：上一版的样例应用与模板工程在新版本上构建并通过测试（与 J01 共用）。
- 负例：一个标为不可发布的 crate 的 `publish` 打开时检查失败；版本与标签不符时检查失败。

**版本落点**

编程与证明版（暂记 0.6）：第一层冻结；1.0：稳定条件的决定、组件与主题的稳定承诺。首次发布随编程与证明版（A9 的 (a)），所以 0.1–0.5 不发布；结构化数学版先到而 kamp 要取用框架的，首次发布按 A9 提前到那一版的门。显示协议的 v1 冻结在 1.0（S01 的 1.0 部分），与组件的稳定承诺同版。

**风险**

- 过早承诺：第一层冻结后才发现应用模型缺项；只能升主版本，第三方随之改。
- 发布不是原子的，中途失败后 crates.io 上暂时是不完整的组合；缓解是按依赖顺序发布、失败即停并补发。
- 名字在首次发布之前被他人占用，读数是 2026-11-08 的；缓解是首次发布不拖到编程与证明版的末尾。
- 统一版本让外部使用者看不出哪个 crate 真的变了；缓解是发布说明按 crate 列出改动。
- 结构化数学版先到时，首次发布的准备要提前一版，而那一版的规模没有为它预留。


### J03 模板工程、开发文档与开发工具

**功能描述**

J03 是框架 SDK 中 crate 之外的部分（负责人 2026-11-09 已定，B44：模板工程、开发文档与开发工具由 kosmo 交付）：

- **模板工程。** 一个能直接构建、测试与在主机上预览的最小应用：应用描述文件（IF-11 的显示字段：显示名、图标、入口、默认打开者与区域类型）、图标、无障碍与对比度检查的配置、经无头后端的测试样例、主机预览的运行入口。可以是 `kosmo new <app>` 一类的命令，或一个 cargo-generate 模板（形式待该版定）。
- **开发文档。** docs.rs 上的 API 文档（随 J02 的发布自动生成）；kosmo 仓库 `docs/` 下的框架指南与界面规范（布局与字号档、焦点与按键导航、命令与撤销、受限模式下命令的禁用与被拒原因、无障碍的角色与名字）；逐个控件的示例。
- **主机模拟器。** 主机预览加“设备配置”：屏幕尺寸、像素格式、方向、产品键盘的键位（kyto 的选型定了之后）与按键在屏幕上的映射；同一个应用在模拟器与设备上共用全部代码，只替换平台适配。主机窗口只经嵌套的显示服务器出现（I03、I06），模拟器就是嵌套服务器加一份设备配置。
- **检查器。** 读运行中应用的控件树、布局框、更新区域、焦点代次与无障碍树，并能注入事件；建在无障碍树（W08）与显示列表（G01）上，只在主机后端开放。
- **热重载。** 只在主机上，先做主题与布局参数（数据，不是代码）的热重载；代码热补丁作为可选的开发依赖（研究的推荐）。
- **测试库。** 无头后端、按角色与名字的查询、事件脚本、时钟控制、像素与显示列表的金样，即 kosmo 自己从 0.1 起用的 `kosmo-testkit` 与无头后端，作为 SDK 的一部分交给第三方。
- **静态检查。** 可交互的控件都有名字、颜色对比度达标、界面字符串都已外置、绘制路径中没有调用作业接口（框架的已定规则“绘制只读视图模型”），作为 SDK 的一部分；kosmo 的第一方应用过同一组检查。

**示例**

模板工程生成的目录（草图）：

```text
unit-converter/
  Cargo.toml            # kosmo-sdk = "=0.y.0"
  app.toml              # 应用描述：显示名、图标、入口、默认打开者、区域类型
  assets/icon.png
  src/main.rs           # App 的 update 与 view
  tests/headless.rs     # 事件脚本；按角色与名字查询；显示列表金样
  checks.toml           # 无障碍、对比度与界面字符串的检查配置
```

开发者在主机上运行模板的预览，选一份设备配置（例如产品屏的竖向配置），按产品键盘的映射操作；测试在托管 runner 上经无头后端运行，不需要显示器。检查器连上预览，列出“结果”标签的角色、名字、布局框与它最近一次的更新区域。

**理论基础**

- **预览只替换平台适配。** `casxi-build@51cefbdc:docs/architecture/application-platform.md:119`「电脑预览共用真实文档、命令、焦点、作业协议和布局代码，只替换平台适配」，同一行接着写「预览通过不能替代 syscall 隔离、设备驱动、内存限制或断电测试」。模拟器的价值在于共用代码，它的界限在于不能当作设备证据。
- **按语义测试。** 测试经角色与名字查询控件，而不是按坐标点击：布局与字号档改变时测试不必改，无障碍树也因此天然被测试覆盖。
- **检查器建在无障碍树上。** 无障碍树本来就是界面的语义描述，建在它上面的检查器与辅助技术看到同一棵树，不必另维护一套内省机制。
- **旧判据的起点。** 旧计划的 SDK 任务要求模板工程交叉构建并在 QEMU 运行：`koine@036c1059:archive/plans/archive/system.md:350`「SDK 打包：框架 sysroot、模板工程与开发文档，模板工程交叉构建并在 QEMU 运行」，同一行写「SDK 只引用 T00 已实现的后端接口」。按 B44 的分层，模板工程与文档归 kosmo，交叉构建与在 QEMU、Pi 5 上运行属于 krepi 的联合验收；“只引用已实现的接口”改读为“模板只用契约清单中已在 krepi 上通过一致性套件的平台接口”。

**实际应用**

- egui 的检查协议读 AccessKit 树、发事件，并带一个供 agent 使用的 MCP 服务端（egui CHANGELOG，已核对）；iced 0.14 带 `comet` 调试器与 devtools 的基础（已核对）；GTK Inspector（检索摘要）。
- 热重载：Dioxus 的 Subsecond 是 Rust 的运行时热补丁引擎（检索摘要）；Slint 的 LSP 实时预览（已核对）；Makepad 的 `live_design!`（检索摘要）。
- 测试库：`egui_kittest` 按角色与名字查询 AccessKit 树（已核对）。
- 模板：COSMIC 以 libcosmic 的应用模板交给开发者（已核对）。

**接口与结果**

- 模板工程放在 kosmo 仓库中，CI 从模板生成一个应用并运行它的构建与测试，模板不会无人察觉地坏掉。
- 文档按公开仓库的规则写（英文，从使用者的角度写，不写计划编号、目标全集的代码与私有仓库名）。
- 设备配置是数据文件（屏幕、像素格式、方向、键位映射），模拟器与无头测试都读它。
- 检查器的协议只在主机后端存在；设备构建不含它。
- 静态检查是一个库加一个 `cargo` 子命令或 `xtask` 步骤（形式待定），第一方应用与模板共用。

**前置条件**

- J01 的契约清单（模板只用清单中的项）与 J02 的发布（第三方要从 crates.io 取得框架）。
- 应用描述的显示字段由 krepi 的应用登记承载：`kosmo/0.1/F04/T04` 的需求 v1 已列入“应用描述的显示字段（显示名、图标、入口、默认打开者、区域类型）”；设备上的登记与安装是 krepi 的事（H03、H12 是外壳一侧的界面）。
- 跨项目前提：krepi 交付 sysroot、平台 SDK 与设备侧安装（B44）；krepi 的设备上安装第三方应用的流程在首个发布之后才有：`krepi:docs/security.md:419`「Packages, updates, keys and the restricted use mode come after the first release.」，所以模板在设备上的验收以 krepi 的安装流程为前提。
- 主机一侧的前提都在早期版本：无头后端与测试库（0.1，I02、Z11）、嵌套服务器（0.1，I06）、无障碍树（0.1，W08）、主题的字号档与高对比度（0.2，W06）。
- 产品键盘的设备配置以 kyto 的键盘选型为前提（锚 HW）；之前只有开发键盘的配置。

**工程要点**

- 模板与文档都在 CI 中执行：模板生成后构建与测试；文档中的代码片段作为 doctest 编译；相对链接失效为 0。
- 检查器只在主机后端：它能读另一个应用的控件树与注入事件，在设备上就是一个绕过焦点与可信标示的通道，不能出现在设备构建中（研究的判断）。
- 热重载只改数据：代码热补丁会让“同一事件脚本两次运行逐字节相同”的确定性规则失效，不进测试路径。
- 静态检查的规则与第一方应用共用一份，第一方应用不享有例外；例外逐项写理由。
- 维护面：kosmo 只有 1 条线，模板与文档要随每个版本更新，放在开放平台版（0.8）而不是更早，是为了在第一层与主要组件稳定之后再写。

**验证方法**

- CI：模板生成的应用构建、测试与静态检查通过；改动框架公开项的 PR 同时使模板保持通过。
- 文档：doctest 全部编译；示例覆盖每个控件（控件清单与示例清单逐项对照）。
- 静态检查的负例：无名字的按钮、对比度不足的颜色、未外置的字符串、绘制路径中的作业调用，各 1 例被报告。
- 检查器：在主机上读出无头运行的计算器的控件树与无障碍树，与测试库的查询结果一致；设备构建中检查器的入口不存在（构建检查）。
- 设备一侧：模板交叉构建并在 QEMU 与 Pi 5 上运行由 krepi 的联合验收证明，kosmo 的检查点记录只引用收据（B07）。

**版本落点**

0.8：全部。目标全集 0.8 把它列在开放平台的部分（`v0.8.0-dev.1`，模板工程与开发工具），检查点的确切切分在该版实例化时定。在它之前，测试库与无头后端从 0.1 起就有，供 kosmo 自己使用；J03 把它们整理成对第三方的产物。

**风险**

- 文档与模板随框架变化而过时；缓解是全部在 CI 中执行。
- 模拟器被当作设备证据；缓解是文档与标签说明写明主机预览不能替代设备验收。
- 检查器若误入设备构建，成为绕过可信核心的通道；缓解是构建检查。
- 1 条线同时维护框架、应用与 SDK 文档，文档容易被挤掉；缓解是把文档的覆盖写进 0.8 的门。

### J04 协议接口描述与绑定生成

**功能描述**

J04 把 kosmo 显示协议（IF-23）写成一份机器可读的接口描述，由生成器产出各语言的绑定：

- **接口描述。** 对象、请求、事件、错误与版本；版本演进只增，主版本不匹配即拒绝。
- **生成器。** kosmo 仓库里的 Rust 代码，不用外部工具；产出 Rust 绑定、C 头文件与稳定 C ABI 的客户端库，以及 J05 的 Go 绑定。
- **C ABI 客户端库。** 建在 Rust 的客户端库 `kosmo-client` 之上，以 C ABI 导出；静态库先行（krepi 的动态装载在 0.4）。C 程序直接用；C++ 用一层只含头文件的包装（RAII 管句柄寿命，以视图包缓冲），包装只依赖 C ABI。
- **一致性套件。** 同一组场景脚本由 Rust、C（以及 J05 的 Go）客户端各跑一遍。

负责人 2026-11-09 已定（B43）：框架层到 1.0 只给 Rust API；其他语言经协议层的 C ABI 客户端库及其上的绑定接入。所以 J04 只到协议层：C 程序拿到的是 surface、缓冲、输入事件、剪贴板与帧时钟，而不是 kosmo 的控件、布局与数学排版；它们自己画，或用 J06 的工具包后端。

**示例**

接口描述（示意，不是设计）：

```text
interface surface (version 1) {
  request attach(buffer: buffer_handle, dx: i32, dy: i32)
  request damage(x: i32, y: i32, width: u32, height: u32)
  request commit(feedback: new presentation_feedback)
  event   released(buffer: buffer_handle)
  error   invalid_buffer, out_of_bounds, quota_exceeded
}
```

生成的 C 声明（示意）：

```c
typedef struct kosmo_surface kosmo_surface;          /* 不透明句柄 */
kosmo_status kosmo_surface_attach(kosmo_surface *s, kosmo_buffer *b,
                                  int32_t dx, int32_t dy);
kosmo_status kosmo_surface_commit(kosmo_surface *s,
                                  kosmo_presentation_feedback **out);
kosmo_status kosmo_connection_next_event(kosmo_connection *c,
                                         kosmo_event *out);   /* 拉取，不用回调 */
```

一个 C 写的绘图程序：连接显示服务器，建 surface，申请一块 $640 \times 480$ 的缓冲，画完后提交，在自己的循环里取键盘事件；它不需要 Rust 工具链，只链接 `libkosmo-client` 与包含 `kosmo.h`。

**理论基础**

- **接口描述语言把语义与传输分开**，多语言绑定从一处生成，避免手写绑定之间的漂移。
- **对象能力式的协议**：每个对象句柄就是一项权限，对象只能由持有者引用，这与 krepi 的 capability 模型同构；会话即 capability、身份来自内核给出的对端标签（A4 的 (c) 的协议路线）。
- **只增的版本演进**：新版本只加请求、事件或可选字段，旧客户端不受影响：`casxi-build@51cefbdc:docs/architecture/application-platform.md:38`「主版本不匹配拒绝；次版本按声明的可选字段/能力扩展」。
- **跨边界只传定义清楚的数据**：`casxi-build@51cefbdc:docs/architecture/application-platform.md:36`「跨边界只传固定宽度整数、显式长度字节串、对象句柄和已定义结构。」C ABI 只是把这条规则再用一次。
- **三个独立的版本面**：`casxi-build@51cefbdc:docs/decisions/0003-extensible-application-platform.md:23`「维护三个独立版本面：内核 ABI、服务协议、文档格式」。显示协议属于“服务协议”一面，自己协商版本；C ABI 客户端库的 ABI 是它之上的又一层，单独版本化。
- **稳定的 C ABI 是各语言的公分母**：libwayland-client、Vulkan 的加载器与 SDL 都以 C ABI 发布（研究的判断，未逐个核对）。

**实际应用**

- Wayland 用 XML 描述协议，由 wayland-scanner 生成 C 代码（未核对细节）；wayland-rs 有自己的 Rust 生成器（检索摘要）；Fuchsia 的 FIDL 为多种语言生成绑定（未核对）；Genode 的 session 接口用 C++ 的 RPC 声明（未核对）。共同点是协议定义只有一份。
- AccessKit 的 C API 由 cbindgen 生成头文件（已核对）；Slint 用 Rust 写核心并提供 C++ API（已核对 README，绑定机制未核对）。
- 旧计划的先例：`koine@036c1059:archive/plans/archive/system.md:262`「worker 接口表（≤10 个调用）发布 Rust 与 C 头文件，有 ABI 布局测试」。

**接口与结果**

- 接口描述文件入库，是 IF-23 的机读形式；Wayland 对照表（S01）与它逐对象对应。
- 生成的 Rust 绑定；C 头文件 `kosmo.h` 与静态库 `libkosmo-client`；C++ 包装 `kosmo.hpp`（名称都是拟定）。
- 一致性套件的 Rust 与 C 客户端；对客户端库收到的服务端事件做模糊测试。
- C ABI 的规则文档：所有权、线程、错误码、版本与弃用。

**前置条件**

- 显示协议 v0 在 0.4 的 dev.1 冻结（S01 的 0.4 部分），J04 在它之后，生成器描述的是冻结过的协议；0.1 起的 `kosmo-proto` 是手写的，生成器的 Rust 输出是替代它还是与它对照，由该版的任务定（研究的推荐是对照：手写版本保留到生成版本在一致性套件上全部通过之后）。
- `kosmo-client` 的客户端传输端口（0.1，`kosmo/0.1/F08/T04`；它的“不含”列写着 C ABI 客户端库，目标全集的 J04）。
- 跨项目前提：krepi 的 IPC 与共享缓冲（IF-10、IF-19）；krepi 0.4「完整 C++、Go 与上游门」（C++ 的异常与 RTTI 在那里），C++ 包装在此前要能在无异常配置下使用：`koine@dc7e16bc:docs/architecture/standard-library-support.md:122`「C++ 无异常配置必须标为受限配置，不能据此宣称一般 C++ 兼容」。
- 负责人 2026-11-09 已定（B20）：构建脚本编译 C/C++ 即失败，例外逐个审查。C ABI 客户端库本身是 Rust 代码，不触发它；C 写的一致性客户端要在 kosmo 主仓的 CI 中编译，就要按 B20 审查例外，或把 C 客户端放进兼容与移植仓库（研究的判断，由该版定）。

**工程要点**

- 生成的 C 头文件入库，CI 比对“重新生成的结果与入库文件逐字相同”，防止手改。
- C ABI 规则：只用不透明句柄、定宽整数与显式长度；错误码不复用；Rust 的 panic 不越过 FFI，在边界处中止进程；事件用拉取接口，应用在自己的循环里取事件，不用回调，这对 Go 与其他自带调度器的语言更友好（研究的判断）。
- 线程模型：每个连接一个事件队列，可以绑到应用选定的线程；文档写明哪些调用可以跨线程。
- 缓冲由客户端库在共享内存对象里分配，应用拿到映射好的指针与步长，提交后由库管理释放与重用；应用不把自己堆上的内存交给库（与 Go 的指针规则一致，见 J05）。
- C ABI 必然要 `unsafe`（导出符号与解引用裸指针）；kosmo 的 crate 一般 `forbid(unsafe_code)`，所以 FFI 只放在一个单独的 crate 里，布局表标明，评审按更高的级别（研究的判断）。
- ABI 检查：导出符号与结构布局在 CI 中与上一个发布版本比较，破坏兼容时要么升主版本，要么拒绝合并（krepi 0.4 的 ABI 差异检查是同类做法）。

**验证方法**

- A1：每种语言绑定的契约测试与负例（无效句柄、版本不匹配、超出上限、对已销毁对象的请求）。
- 跨语言一致性：同一组场景脚本在 Rust 与 C 客户端上得到相同的事件序列与合成摘要。
- 模糊测试：客户端库对服务端的畸形消息不崩溃、不越界（客户端也是不可信消息的接收者）。
- ABI 布局测试与头文件的再生成比对。
- C++ 包装在无异常配置下编译（编译测试）。

**版本落点**

编程与证明版（暂记 0.6）：全部。它与 krepi 0.4 配对，C、C++ 与 Go 的端口在那时具备；首个消费者是 0.8 的 SDL3 视频驱动（J06）与 Go 绑定（J05）。C ABI 的稳定承诺不早于 krepi 的 ABI v1；显示协议的 v1 在 1.0（S01），在那之前 C ABI 随协议的次版本只增，不兼容的变化随 kosmo 的 0.y 升级。

**风险**

- 协议 v1 之前，C ABI 的每次变化都要所有绑定跟着变；缓解是从冻结的 v0 开始生成，只增不改。
- 生成器是 kosmo 自己维护的工具，接口描述语言的表达力不够时要扩展它。
- FFI 中的 `unsafe` 是内存错误的来源；缓解是集中在一个 crate、加模糊测试与更高级别的评审。
- C 程序的崩溃只在它自己的进程内（隔离由 krepi 与可信核心保证），但使用者会把它看作 kosmo 的问题；外壳要给出清楚的故障提示（H15）。

### J05 Go 绑定

**功能描述**

Go 程序说 kosmo 显示协议有两种方式：经 cgo 调用 J04 的 C ABI 客户端库；或用由同一份接口描述生成的纯 Go 绑定，直接经 krepi 的 IPC 系统调用说协议。krepi 的 Go 端口首个配置不含 cgo：`casxi-build@51cefbdc:plans/krepi-target-scope.md:336`「Go 端口首个配置（`CGO_ENABLED=0`）」，所以首批 Go 绑定只能是纯 Go 的；cgo 路径在 krepi 加入 cgo 之后（同一条目的「netpoll 与 cgo」）。两种方式都遵守 krepi 对 Go 的指针规则：`koine@dc7e16bc:docs/architecture/standard-library-support.md:102`「不能把 goroutine 栈指针或 Go 堆指针当作可长期持有的 IPC/DMA 缓冲」。

J05 与 J04 一样只到协议层（负责人 2026-11-09 已定，B43）：Go 程序拿到 surface、缓冲、输入事件、剪贴板与帧事件，自己画像素，或用自带渲染的 Go 库。Go 的 GUI 工具包（例如 Gio、Fyne）要在 krepi 上原生运行，还要各自的 kosmo 后端，而负责人 2026-11-09 已定（A10 的 (a)）工具包原生后端只写 SDL3 与 winit，所以这些工具包写的程序在 1.0 之前以 Linux 二进制经兼容路径运行（研究没有核对这些工具包的平台层，属研究的判断）。CAP-22 要求 Go 标准库可用（`casxi-build@51cefbdc:docs/product/capabilities.md:76`「必需提供 Rust `std`、C/C++ 与 Go 标准库及配套用户态工具链」），J05 让 Go 写的原生程序也能有窗口，而不只是命令行程序。

**示例**

一个 Go 写的数据查看器：

```go
conn, err := kosmo.Connect()                       // 经 krepi 的认证端点建立会话
surf, err := conn.CreateSurface()
buf, err := conn.AllocBuffer(640, 480, kosmo.FormatXRGB8888)
pix := buf.Pixels()                                // []byte 视图，内存在共享内存对象里，不在 Go 堆上
draw(pix, buf.Stride())
surf.Attach(buf, 0, 0); surf.Damage(0, 0, 640, 480); surf.Commit()
for ev := range conn.Events() { /* 键盘事件带焦点代次 */ }
```

缓冲不属于 Go 堆，不受 GC 移动或回收；`Events()` 由一个 goroutine 阻塞地取事件。服务端返回的错误映射为可区分的 Go 错误值（无效句柄、版本不匹配、超出配额等），程序用 `errors.Is` 一类的方式判断，而不是比较字符串。

**理论基础**

- **运行时的约束。** Go 的运行时有自己的调度器与 GC；跨 FFI 长期持有的指针既违反 cgo 的指针规则（C 代码不能在调用返回之后保留 Go 指针，这是 cgo 的通行规则，本研究未核对条文），也违反 krepi 的规则。纯 Go 绑定避开 cgo 的成本与限制，但要 Go 端口支持 krepi 的 IPC 与共享内存系统调用。
- **语义等价。** 同一份接口描述生成的绑定在语义上与 C ABI 等价，一致性套件对两者用同一组场景；错误的分类照平台的规则：`casxi-build@51cefbdc:docs/architecture/application-platform.md:38`「未知操作、无权限、失效句柄、无效参数、无内存、队列满、超时、取消和应用故障须可区分。」
- **不在 Go 堆上的缓冲。** 共享内存对象由绑定映射，Go 代码只拿到它的切片视图；这块内存的寿命由绑定与服务端的释放事件决定，与 GC 无关，所以既满足 krepi 的指针规则，又不必在每次提交时复制。

**实际应用**

- go-wayland 一类的纯 Go Wayland 客户端存在（未核对）；Go 的 Fuchsia 移植有 FIDL 的 Go 绑定（未核对）。两者都是“由协议描述生成纯 Go 代码、不经 C 库”的做法。
- 同一份协议描述生成多语言绑定的先例见 J04（Wayland 的 XML 与 wayland-scanner、FIDL）。

**接口与结果**

- Go 包 `kosmo`，与 C ABI 等价的语义；由 J04 的生成器产出，生成的文件经 `gofmt` 格式化并入库。
- 错误：每个协议错误码对应一个导出的错误值；连接断开、服务器 epoch 改变（S14）各有可区分的错误。
- 一致性套件的 Go 客户端。
- 系统调用层放在 Go 端口的 krepi 后端里，属于 krepi 的移植，绑定只调用它。
- 版本：Go 模块的版本随 kosmo 的统一版本（0.y 期间同样不承诺兼容）；到协议 v1 之后，Go 模块的主版本规则另写（Go 的语义化导入版本要求 v2 起在模块路径中带主版本号，这是通行规则，本研究未核对条文）。

**前置条件**

- J04 的接口描述与生成器。
- 跨项目前提：krepi 0.4「完整 C++、Go 与上游门」的 Go 端口（首个配置无 cgo），以及其中 krepi 的 IPC 与共享内存系统调用；事件循环与 Go 的 netpoll 怎样结合，要等 krepi 的 netpoll（同一条目）。
- Go 代码放在哪里，研究没有写定：kosmo 主仓现在只有 Rust 与 crates.io 依赖，引入 Go 工具链会改变它的 CI 与依赖面；按 ADR-0033 对 SDL3 的 C 代码的安排类推，候选是生成器留在 kosmo 主仓、生成的 Go 包与它的测试放在兼容与移植仓库，或两者都在 kosmo 主仓，由 0.8 实例化时定（研究的判断）。

**工程要点**

- 纯 Go 绑定与 C ABI 由同一份描述生成，版本同步；生成的 Go 文件入库并做再生成比对。
- 缓冲寿命：绑定从共享内存对象分配并映射，Go 代码只拿到切片视图；释放由绑定在服务端确认之后进行；切片在释放之后不得再用，绑定在释放时把视图置为无效（越界访问在 Go 中是 panic，而不是静默写坏内存）。
- 事件：一个 goroutine 阻塞地取事件并经 channel 交出；与 netpoll 结合之后可以去掉这个专用 goroutine。阻塞的 IPC 接收怎样不占住 Go 调度器的线程，是 krepi 的 Go 端口的设计问题，绑定不自己处理。
- 不用反射，不用全局状态；一个进程可以开多个连接（测试时一个连接对一个无头服务器）。
- cgo 路径到 krepi 加入 cgo 之后再做，只在纯 Go 绑定不够时；两种 Go 绑定并存会加倍维护面。

**验证方法**

- 一致性套件的 Go 客户端：与 Rust、C 客户端得到相同的事件序列与合成摘要。
- GC 压力下的缓冲寿命测试：在频繁 GC 时连续提交与释放缓冲，像素与释放事件都正确；释放之后访问视图得到确定的错误。
- 契约负例同 J04（无效句柄、版本不匹配、超出上限）；每个协议错误码都映射到一个可区分的 Go 错误值（逐码 1 例）。
- 并发：多个 goroutine 同时提交时，绑定的线程规则（哪些调用可以跨 goroutine）有测试覆盖；Go 的竞态检测器可用时一并运行（候选）。
- 主机先行：在 Linux 主机上以 Linux 版 Go 经 kosmo 的主机传输连无头服务器，先做契约与一致性测试；设备上的结果等 krepi 的 Go 端口。

**版本落点**

0.8：全部。目标全集 0.8 把它列在 Linux 兼容一侧的内容中（Wayland 兼容服务、X11 桥、portal、工具包原生后端与 Go 绑定），检查点的确切切分在该版实例化时定。研究建议 1.0 之前只承诺“可用”，不承诺 Go 绑定的稳定 ABI。

**风险**

- 两种 Go 绑定（纯 Go 与 cgo）的维护负担；缓解是只在需要时做 cgo。
- Go 端口本身的进度在 krepi；Go 端口晚到时 J05 只能在主机上以 Linux 版 Go 做契约测试。
- Go 工具链进入哪个仓库的 CI 未定，选错会让 kosmo 主仓的检查时间与依赖面变大。
- Go 的 GUI 工具包没有原生后端，Go 写的图形程序多数仍走兼容路径；J05 的使用者可能很少，这是它排在 0.8 而不是更早的原因之一。

### J06 工具包原生后端

**功能描述**

J06 为原生移植的程序（在 krepi 原生目标上重新编译）写第三方工具包的 kosmo 后端，使这些程序直接说 kosmo 显示协议、直达可信核心，不经兼容服务。负责人 2026-11-09 已定（A10 的 (a)）：工具包原生后端只写 SDL3 与 winit（0.8），Qt 的 QPA 视需求、放在 1.0 之后；Qt、GTK 不再作原生移植目标，它们的程序经 Linux 兼容以未修改的二进制运行。

- **SDL3 的视频驱动与事件源**：C 代码，建在 J04 的 C ABI 客户端库之上；放在兼容与移植仓库，kosmo 主仓不编译它（A10 子项 (i) 的 (b)）。
- **winit 的平台模块**：Rust 代码，建在 `kosmo-client` 之上；winit 是 Rust GUI 生态（含 egui、iced 的主机后端）共用的窗口层。软件渲染的程序通常还要一个呈现像素的层（softbuffer 一类），研究推断 Redox 的做法是给 winit 与 softbuffer 各加一个后端（未核实细节），所以 winit 的部分实际是“窗口与事件的后端加一个 CPU 缓冲的呈现后端”（研究的判断）。
- **Qt 的 QPA 插件**：1.0 之后，视第三方的需要。GTK 不做：GDK 后端加 GLib 主循环的移植量大，成本与收益不相称（研究的判断）。

这与兼容路径是两件事：J06 服务重新编译的程序，J07–J13 服务未修改的 Linux 二进制；两者的收据分开记录（见“域内共同约定”）。

**示例**

- 一个 Rust 写的小游戏用 winit 开窗口、用 CPU 缓冲画像素：在 krepi 上重新编译后，winit 的 kosmo 平台模块经 `kosmo-client` 建 surface 与顶层角色，按键以 kosmo 的物理码与键义交给游戏（winit 的物理键与逻辑键两层正好对应），像素经共享内存缓冲提交。
- 一个 SDL3 写的可视化程序：启动时选 kosmo 的视频驱动（SDL3 经 `SDL_VIDEO_DRIVER` 选择视频驱动，检索摘要），用 SDL 的软件渲染器画进 kosmo 的缓冲。
- 负例：一个依赖鼠标或 OpenGL 的 SDL3 程序在原生后端上没有指点事件与 GL 上下文（原生应用到 1.0 只用按键，B55），创建 GL 窗口的请求返回 SDL 的错误；这类程序走兼容路径（Wayland 兼容服务与软件 GL）运行。

**理论基础**

- **平台抽象层。** 成熟的工具包都把平台相关的部分收在一层后面：Qt 的 QPA “is the main platform abstraction layer in Qt”（已核对），SDL 的视频驱动，winit 的平台模块。移植面的大小取决于这一层：SDL 与 winit 是一个视频驱动或平台模块，Qt 是一个 QPA 插件（平台集成、窗口、后备存储、输入、剪贴板、字体数据库），GTK 是 GDK 后端加 GLib 的移植（研究的判断）。
- **源码移植是先行路径**：`koine@dc7e16bc:docs/architecture/standard-library-support.md:128`「完整 POSIX/GNU、Linux syscall/二进制兼容、shell、动态链接/插件、网络/TLS 和桌面应用框架全部必需，源码移植是先行路径。」后端让移植成为真实的移植，而不是伪装 Linux 目标。
- **后端的大半是桌面环境协议的客户端**：窗口对应外壳的顶层角色，文本输入对应输入法，剪贴板对应剪贴板中介，文件对话框对应外壳的 powerbox；所以由协议的拥有者（kosmo）提供客户端库与一致性测试，后端建在其上，最不易偏离（研究的推荐，已由 B44 与 A10 采纳归属）。

**实际应用**

- Qt 官方列出的 QPA 插件含 `qwayland`、`qxcb`、`qlinuxfb`、`qeglfs`、`qvnc` 与 Haiku 的 `qhaiku`（已核对）；QPA 类没有兼容保证：“There are no source or binary compatibility guarantees for the QPA classes.”（已核对）。
- Genode 的 Qt 移植基于 QPA（检索摘要），24.08 起在 Qt5 之外加入 Qt6（已核对），26.05 更新到 Qt 6.8.3（检索摘要）。
- SDL3 的视频驱动含 `wayland`、`x11`、`kmsdrm`、`offscreen`、`dummy` 等（检索摘要）。
- winit 在 Redox 上经 Orbital 后端运行（检索摘要）；softbuffer 有 Orbital 后端，新平台的后端也放在 softbuffer 仓库内，README 写“Pull requests to add support for new platforms are welcome!”（已核对）。winit 的后端都在仓库内，0.31 正在拆成 `winit-core` 与各后端 crate，外部后端怎样接入还没有写定（`winit-core` 的文档已核对，相关 issue 为检索摘要）。
- GTK 的 GDK 另有 macOS、Windows 与 Broadway 后端（未核实细节）。

**接口与结果**

- SDL3 的 kosmo 视频驱动：窗口对应外壳的顶层角色（S16 与 H17 的窗口策略），按键事件带焦点代次，键位来自 kosmo 的键位表（K02 同时下发物理码与键义），剪贴板经剪贴板中介（S13），帧回调来自服务器的帧事件（S08）。
- winit 的 kosmo 平台模块与 CPU 缓冲的呈现后端：同上，另把 kosmo 的重复事件对应到 winit 按键事件的重复标志（重复由服务器产生，负责人 2026-11-09 已定，A5 的子项“按键重复”取 (a)）。
- 结果：这些程序的窗口与 kosmo 原生应用一样直达可信核心，受同样的焦点与可信标示约束。

**前置条件**

- J04 的 C ABI 客户端库（SDL3 的驱动建在它上面）；kosmo 已发布到 crates.io（J02），兼容与移植仓库经 crates.io 取用 `kosmo-client`。
- 兼容与移植仓库已由 0.8 的 ADR 建立（A10 子项 (i) 的 (b)，设计 Q3 的 (a)）。
- 跨项目前提：krepi 0.4 的原生 POSIX、glibc 与动态装载、完整 C++ 与 Go（SDL3 要 C 的运行时与原生 POSIX；按 krepi 0.4 的冻结清单，未核实 SDL3 所需的全部接口都在其中）。
- 指点：负责人 2026-11-09 已定（B55）原生应用到 1.0 只用按键，K10 的 0.8 部分只是兼容路径的指点；所以 0.8 的原生后端只交键盘事件，依赖鼠标的 SDL3、winit 程序在 1.0 之前应走兼容路径（研究的判断，由 B55 与 K10 的落点推出）。
- winit 的后端要进 winit 上游，或等 `winit-core` 写定外部后端的接入方式之后作为单独的 crate，否则只能在兼容与移植仓库中维护分叉；kosmo 主仓不用 git 依赖，兼容与移植仓库的依赖规则由它的首个任务定（研究的判断）。

**工程要点**

- SDL3：视频驱动加事件源；只用软件渲染器（没有 GPU 路径，G03 在 1.0 之后），GL 上下文的创建返回明确的不支持错误，而不是假成功（`koine@dc7e16bc:docs/architecture/standard-library-support.md:128` 一行的「当前缺失接口应在构建期拒绝或按 API 契约返回明确错误，不返回假成功」）。
- winit：事件循环接 krepi 的等待机制；窗口句柄的抽象（raw-window-handle 一类）要有 kosmo 的变体，上游接受之前要分叉（研究的判断）。
- 键盘：kosmo 同时下发物理码与键义，后端不需要自己解析键位表；计算器特有的键在 SDL、winit 的键码中没有对应时映射到未知键或不发，停止键永远不发（与 J10 的规则一致）。
- 输入法：文本输入接口在 0.5（K09 的接口部分），后端把它对应到 SDL 的文本输入与 winit 的 IME 事件；中文输入法引擎在 1.0 之后（K09）。
- 许可：SDL 的许可是 zlib（未核对），在 B20 的放行集合内；放进兼容与移植仓库的 C 代码按该仓库的规则审查。

**验证方法**

- 主机先行：后端在 Linux 主机上对 kosmo 的嵌套或无头服务器开发与测试（主机传输在 0.1 就有，I05、I06），不必等 krepi 0.4。
- 一致性：后端通过显示协议客户端一侧的一致性套件；每个后端一个冻结的示例程序集，在主机上经无头服务器跑场景（开窗口、按键、复制粘贴、关闭），合成摘要可重复。
- 负例：GL 上下文请求返回明确错误；停止键不出现在程序收到的事件中；后端进程被杀之后服务器一侧资源回到基线。
- 设备：在 QEMU 与 Pi 5 上运行由 krepi 的收据证明（B07），与兼容路径的收据分开记录。

**版本落点**

0.8：SDL3 与 winit 的原生后端；1.0 之后：Qt QPA，视需求。0.8 的内容列在 Linux 兼容一侧，与兼容服务同在兼容与移植仓库。

**风险**

- winit 上游不接受 kosmo 后端时，分叉要长期跟进上游版本。
- 0.8 的原生后端没有指点，依赖鼠标的程序在原生路径上不可用；缓解是文档写明它们走兼容路径。
- QPA 没有兼容保证，以后做 Qt 后端时每次升级 Qt 都要复核。
- 有人为了让依赖编译而把 krepi 目标声明成 Linux；这被规则禁止，检查要能发现（构建配置中的目标识别负例）。

### J07 Wayland 兼容服务

**功能描述**

J07 是 kosmo 提供的一个进程：在 Linux 兼容层的命名空间里监听 `$XDG_RUNTIME_DIR/wayland-0`，实现 Wayland 的服务端（核心协议与冻结清单中的扩展），把 Wayland 的对象映射为 kosmo 显示协议的对象：

- `wl_surface` 对应 kosmo 的 surface，`wl_shm` 的缓冲对应 kosmo 的缓冲（J09）；
- xdg-shell 的 toplevel 与 popup（含定位器与 configure、ack 序列）对应外壳管理的窗口角色（S16、H17）；
- `wl_seat` 的焦点与事件来自可信核心交给兼容服务的输入（带焦点代次），键盘、指点与文本输入的翻译在 J10；
- 数据设备对应 kosmo 的剪贴板中介（J10、S13）；
- `wl_surface.frame` 用 kosmo 的帧事件回答（S08）；光标形状交给 kosmo 画（J11、S11）。

负责人 2026-11-09 已定（A10 的 (a)）：每个 Linux 应用或安全上下文一个实例，是 kosmo 原生协议的普通客户端，不进可信核心；可信核心不解析 Wayland 线协议。它在兼容与移植仓库（A10 子项 (i) 的 (b)）。兼容服务的形态（原生 krepi 程序，还是在兼容层里运行的 Linux 程序）没有定，由 0.8 的决策任务定：目标全集 0.8 的首个里程碑中，`v0.8.0` 部分之首就是“兼容的形态、D-Bus 与 portal 范围的决定”。

**示例**

一个 GTK4 文本编辑器在 kosmo 桌面上启动（应用组的建立见 J13）：

1. 程序经注册表绑定 `wl_compositor`、`xdg_wm_base`、`wl_shm`、`wl_seat`，建 `wl_surface` 与 `xdg_toplevel`。
2. 程序用共享内存 fd 建 `wl_shm` 池，经 `SCM_RIGHTS` 交给兼容服务；兼容服务经 Linux 兼容层把这个 fd 对应到 krepi 的共享内存对象，映射为只读。
3. 程序提交后，兼容服务把内容复制进自己的 kosmo surface 缓冲并提交给显示服务器（复制先行）。
4. 使用者按下 `a`：可信核心按焦点把事件交给兼容服务的 surface（带焦点代次）；兼容服务先发过 `wl_keyboard.keymap` 与 `wl_keyboard.enter`，再发 `wl_keyboard.key`。
5. 使用者从外壳关闭窗口：兼容服务收到 kosmo 的关闭请求，转成 `xdg_toplevel.close`；程序退出后 krepi 回收它的进程，兼容服务实例随之结束，surface 与共享内存的映射一并撤销。

**理论基础**

- **代理合成器。** 兼容服务对下实现 Wayland 的服务端语义，对上是 kosmo 协议的客户端。它要保持的性质是：对上游只能提出它的客户端本来就有权提出的请求。
- **对象能力的对应。** Wayland 的对象 ID 只在一条连接内有意义，客户端只能引用自己创建或被授予的对象；kosmo 协议的句柄对应 krepi 的 capability 或服务级对象：`krepi:docs/architecture.md:200-201`「Service-level objects, such as files, jobs and surfaces, are validated by the service with its instance generation and session authority.」一个实例只服务一个应用时，两条边界重合，兼容服务不必保证客户端之间的隔离。
- **状态机的对应。** xdg-shell 的 configure 与 `ack_configure` 带 serial，客户端确认之后新尺寸才生效；kosmo 的窗口状态（尺寸、最大化、激活）要映射到这个确认序列，否则会出现尺寸与内容不一致的帧（研究的判断）。
- **语义差的记录。** kosmo 协议与 Wayland 的差别逐对象记在 Wayland 对照表（S01），对照表是兼容服务的翻译依据；0.8 的 S01 部分把对照表从“协议的设计记录”改为“兼容服务的实现对照”。

**实际应用**

- ChromeOS 的 Sommelier 是容器内的 Wayland 代理合成器，在容器应用与 Chrome 之间转发内容、输入与剪贴板；Chrome 只支持 Wayland 客户端，所以 Sommelier 还以 rootless 模式启动 Xwayland 并担任 XWM（检索摘要）。这是“兼容服务加 Xwayland”最接近的先例，只是它按容器一个实例。
- WSLg 在隐藏的系统发行版中运行 Weston（带 XWayland），经 RDP 的远程应用集成把 Linux 应用的窗口放到 Windows 桌面（已核对）。两者都把桥放在宿主外壳一侧，由宿主外壳管理窗口。
- Fuchsia 的 Scenic Wayland dispatcher 把桥作为独立组件启动，为每个 Wayland shell surface 建一个 Scenic view（检索摘要，源码较旧）；Fuchsia 后来废弃了它：“We no longer wish to support this. No replacement will be offered.”（已核对）。
- Qubes 在每个 AppVM 里跑代理（gui-agent），把窗口内容经共享内存交给 GUI 域，GUI 域验证共享页确实属于该域再映射（已核对）。
- Haiku 的 Wayland 兼容层把服务端作为进程内插件加载进每个客户端，不另起进程（检索摘要）；Rust 的 Smithay 是合成器的构件库（README 已核对），带 Xwayland 支持，COSMIC 的合成器与 niri 建在它上面（检索摘要）。

**接口与结果**

向下是 Wayland 线协议，经 Linux 兼容层的 AF_UNIX；暴露的全局对象是一张冻结的放行表，特权协议一个都不暴露。研究给出的初稿（wayland.app 在 2026-11-08 的分类，已核对；“要不要提供”是研究的判断）：

| 协议或对象 | 作用 | 首批 |
| --- | --- | --- |
| `wl_compositor`、`wl_surface`、`wl_region`、`wl_subcompositor` | surface、提交、子 surface | 必须 |
| `wl_shm`、`wl_buffer` | 共享内存缓冲（J09） | 必须 |
| `wl_seat`（键盘、指点） | 输入（J10） | 必须；触摸在 1.0 之后 |
| `wl_output` | 输出的几何与缩放 | 必须 |
| `wl_data_device_manager` | 剪贴板（J10）；拖放在 1.0 之后 | 必须 |
| xdg-shell | 顶层窗口、弹出菜单、定位器、configure 与 ack | 必须 |
| viewporter、fractional-scale-v1 | 缩放与裁剪（J11） | 可选 |
| presentation-time | 呈现时间反馈，测量时有用 | 可选 |
| cursor-shape-v1 | 由合成器画指针形状（J11） | 可选 |
| xdg-activation-v1 | 应用间转交焦点的令牌，按可信核心的焦点规则实现 | 可选 |
| text-input-unstable-v3 | 输入法的预编辑与提交（J10） | 有输入法时 |
| linux-dmabuf-v1 | GPU 缓冲 | 只在有 GPU 路径时（1.0 之后） |
| xwayland-shell-v1 | 把 X11 窗口关联到 `wl_surface` | 只给 Xwayland（J08） |
| input-method-v2、ext-data-control-v1、ext-image-copy-capture-v1、ext-session-lock-v1 | 外部输入法、剪贴板管理、截屏、锁屏 | 不提供：都是特权协议 |
| security-context-v1 | 沙箱引擎为连接打标签 | 不需要：每应用一个实例 |

向上是 kosmo 协议：surface（创建、附加缓冲、更新区域、提交、销毁）、窗口角色（顶层、弹出与定位）、输入事件（带焦点代次）、剪贴板请求、光标与帧事件。结果是：未修改的 Linux 程序的窗口作为 kosmo 的窗口出现，由外壳管理（H17）；它们之间、以及与原生应用之间的隔离由可信核心保证。

**前置条件**

- 负责人 2026-11-09 已定（A10 的 (a) 与子项 (i) 的 (b)、设计 Q3 的 (a)），见域概览。
- 跨项目前提：krepi 0.5「Linux 兼容」，并有兼容服务所需的 AF_UNIX、描述符传递、memfd 与封存（已登记为 krepi 的“0.2 前复核的已定输入”，由 `kosmo/0.1/F04/T04` 写入需求 v1，0.8 只核对）。这几项是在研究中发现的缺口：`koine@dc7e16bc:docs/architecture/standard-library-support.md:21`「文件描述符只是进程内适配表，不能成为可伪造的 capability 或隐式全局文件权限」，所以跨进程传 fd 要在 Linux 兼容层映射为 capability 的转授。
- krepi 的原生层不提供 epoll 一类接口：`casxi-build@51cefbdc:plans/krepi-target-scope.md:333`「原生层不提供 epoll、eventfd、timerfd、pidfd、mount（2026-10-15 的决定）」；而 libwayland 的服务端事件循环直接依赖 `epoll`、`signalfd` 与 `timerfd`（检索摘要）。这正是形态要由 0.8 的决策任务定的原因。
- krepi 0.2「内存对象 v2」的共享 VM 对象；零拷贝时还要可写别名的撤销（S04 的 0.4 部分）。
- kosmo 一侧：kosmo 已发布到 crates.io（J02），兼容服务经 crates.io 取用 `display/` 的导出 crate 与 `kosmo-client`；外壳能表达 xdg-shell 的多窗口与弹出层（H02 的 0.2 部分写弹出层与对话框分角色，H17 写外部窗口的集成）；Wayland 对照表（S01）。
- Linux 主机上供开发用的 Wayland 前端（I07 的 0.8 部分，B53）。

**工程要点**

1. **形态的两个候选**（研究的判断，0.8 的决策任务定）：
   - 原生 krepi 程序：用 Rust 的 Wayland 服务端实现（wayland-rs 的服务端后端，或 Smithay 的协议层），事件循环接 krepi 的等待机制，不用 libwayland-server；它在兼容层里只露出一个 AF_UNIX 的监听端。
   - 在兼容层里运行的 Linux 程序：可以直接用 libwayland-server，但它要用某种方式说 kosmo 协议，例如由 kosmo 在兼容命名空间里提供一个“原生端点”，等于在 Linux 兼容层里开一个通往原生 IPC 的口子。
   研究推荐前者：代码与工具链、测试同 kosmo 其余部分，也不必开那个口子。
2. **每应用一个实例。** 由启动器在 krepi 的 supervisor 那里把 Linux 进程、它的兼容服务与可选的 Xwayland 建成一个应用组，共用一个强杀与回收范围（J13）。
3. **复制先行。** 第一版把 `wl_shm` 的内容复制进兼容服务自己的 kosmo surface 缓冲；零拷贝（把客户端的共享内存对象以只读 capability 转交显示服务器）在有性能证据之后（J09）。客户端在合成器读取时改写自己的缓冲，只会让它自己的窗口撕裂，不影响别的客户端（研究的判断）。
4. **帧时钟。** 用 kosmo 的帧事件回答 `wl_surface.frame`，把每客户端每个刷新周期的帧数限为 1。
5. **有界与断开。** 每条连接的入站与出站缓冲有上限，客户端长期不读事件时断开它；Mutter 与 KWin 把连接缓冲的默认上限从 4 KiB 提到 1 MiB，Wayland 1.23 加了按客户端设定的接口（检索摘要），可以作为上限的参照。
6. **重连。** Wayland 的协议错误对连接是致命的，没有 epoch 与重连；kosmo 服务器重启时，由兼容服务按 kosmo 的 epoch 重连并重建 surface，Linux 程序不察觉（S14 的 0.8 部分“替 Linux 程序重连”）。
7. **放行表。** 全局对象与每个接口的版本号写成冻结清单，新增协议走计划变更（旧计划的“后端接口冻结清单（≤40 项）”是同类做法）。
8. **多窗口的退化。** 外壳以“全屏优先、每页一个区域”起步（H02 的 0.1 部分）；Linux 程序的多个顶层窗口与弹出菜单要有写定的退化规则，例如弹出菜单作为父窗口内的子 surface（研究的判断）。

**验证方法**

- A1：Wayland 消息解码器的模糊测试（不可信输入）；每个放行协议的契约测试与负例：无效对象 ID、超长消息、超出上限的 fd、未确认 configure 就提交、对已销毁对象的请求。
- 有界性：客户端不读事件时被断开；客户端被强杀后兼容服务结束、资源回到基线。
- 主机先行：兼容服务在 Linux 主机上经 Wayland 前端（I07）连 kosmo 的嵌套服务器，托管 runner `ubuntu-24.04-arm` 上的真实 GTK、Qt、SDL 程序跑场景测试；这样大部分工作不必等 krepi 0.5，只有设备验收要等。CI 要装固定版本的 Linux GUI 程序作夹具，系统包夹具的固定方式（版本、摘要、来源）要在兼容与移植仓库的检查入口写定（Z01 的 0.8 部分；研究的判断）。
- 场景：冻结的程序集（沿用旧判据的不超过 3 个、固定构建与 SHA-256；建议至少一个 GTK4 程序、一个 Qt6 程序，加一个只会 X11 的程序，见 J08；名单由负责人确认），每个程序启动、接受键盘与指点输入、与 kosmo 原生区域互相复制粘贴、经 FileChooser 打开与保存文件（J12）、关闭；隔离负例：两个 Linux 程序同时运行时互相读不到按键与像素。
- 设备：QEMU 与 Pi 5 上的结果由 krepi 0.5 的 Linux 矩阵与联合验收的收据证明（B07），与原生路径分开记录。

**版本落点**

0.8：形态的决定、全部。它在 0.8 的 `v0.8.0` 部分（兼容最后），这一部分的首个里程碑是兼容的形态与 D-Bus、portal 范围的决定（J07、J12 的决定部分）；失败时降级，不拖住 `v0.8.0-dev.1` 已交付的开放平台内容。

**风险**

- 协议桥的规模远大于预期（Fuchsia 的先例）；kosmo 只有 1 条线，0.8 若多于约 30 个任务，复核是否开第 2 条线（负责人 2026-11-09 已定，A11 的 (b)：两版登记复核触发）。
- wayland-protocols 的扩展持续变化，放行表要定期复核。
- xdg-shell 与 kosmo 窗口模型的语义差（定位器、交互式移动与缩放、最小化），对照表要写清每一处退化。
- 每应用多一个进程的内存与启动时延（见 J13）。
- 兼容服务的缺陷只影响它所服务的那个应用，这是每应用一个实例的设计目的；若改为会话共享一个实例，这条性质就不再成立。

### J08 X11 桥

**功能描述**

对只会 X11 的程序，在兼容服务之下以 rootless 模式运行 Xwayland：它是兼容服务的 Wayland 客户端，经 xwayland-shell-v1 把每个 X11 顶层窗口关联到一个 `wl_surface`；兼容服务（或一个独立的 XWM 进程）担任 X11 的窗口管理器，处理窗口属性、焦点与选区。负责人 2026-11-09 已定（A10 子项 (ii) 的 (a)）：X11 纳入，每个 X11 程序一个 rootless Xwayland。Xwayland 的二进制属于 krepi 0.5「Linux 兼容」的固定版本用户态，由 krepi 打包与审查许可；kosmo 交付的是 XWM 与 xwayland-shell-v1 的服务端。

纳入 X11 的理由在 CAP-13：`casxi-build@51cefbdc:docs/product/capabilities.md:43`「完整 CPython 生态，包括标准库、虚拟环境、包安装与 C/C++ 扩展」，完整的 CPython 含 tkinter，而 Tk 的稳定版在 Linux 上只有 X11 后端，Wayland 移植仍在分支上进行（截至 2026 年的公开记录，检索摘要）；matplotlib 的交互后端同样依赖 Qt、GTK、Tk 或 wx（已核对）。

**示例**

一个 Linux 版的 Python 程序用 tkinter 画图：它连 `$DISPLAY`（兼容命名空间里的 `/tmp/.X11-unix/X0`），这个程序专属的 Xwayland 为它的 Tk 顶层窗口建 `wl_surface` 并经 xwayland-shell-v1 关联；兼容服务把这个 surface 当作一个 toplevel 交给 kosmo；使用者的按键经可信核心、兼容服务、Xwayland 到达 Tk。同时运行的另一个 X11 程序有它自己的 Xwayland，两者之间没有共享的 X 服务器。

负责人 2026-11-09 已定（B52）：文档内的工作进程不开窗口，只经文档区域与受限画布；作为应用运行的程序按应用的权限开窗口。所以文档单元里的 tkinter 会失败，界面要给出“作为应用运行”的入口；从终端或启动器作为应用运行的 tkinter 程序走这条路。

**理论基础**

- **rootless 的要求。** rootless 模式下 X11 窗口像原生窗口一样出现，合成器必须担任 XWM，并把 X11 窗口对到 `wl_surface`；Wayland 文档提醒 XWM 与 Xwayland 之间有两条异步通道，要小心死锁（检索摘要）。xwayland-shell-v1 写明“A compositor must not allow clients other than Xwayland to bind to this interface.”（已核对）。
- **X11 的隔离粒度。** 同一个 X 服务器的客户端之间没有隔离：即使 GUI 程序以别的用户身份运行，`xinput` 也能嗅探它的按键（2011 年的公开讨论，检索摘要，原文未读）；X11 的 SECURITY 扩展只把客户端分成“受信”与“不受信”两类（检索摘要）。所以 X11 程序之间的隔离只能来自“每个程序一个 Xwayland”，这与“兼容服务每应用一个实例”是同一条规则。

**实际应用**

- Sommelier 以 rootless 模式启动 Xwayland 并担任 XWM（检索摘要）；xwayland-satellite 是独立的 XWM，给只实现 `xdg_wm_base` 与 viewporter 的合成器提供 rootless Xwayland（检索摘要）；niri 经 xwayland-satellite 接入 X 程序（niri README，已核对）。
- Qubes 在每个 AppVM 里各有一个 X 服务器，dom0 的 X 服务器不直接暴露给 AppVM（检索摘要）。
- Haiku 另有一个在 Haiku API 上实现的 Xlib 兼容层 xlibe（检索摘要），是“进程内兼容库”一类的先例，A10 没有采纳这一类。

**接口与结果**

- X11 程序看到一个普通的 X 服务器；它们的窗口在 kosmo 中与 Wayland 程序的窗口同样受外壳管理与可信核心约束。
- X11 的选区（`CLIPBOARD`、`PRIMARY`）经 XWM 桥到 Wayland 的数据设备，再到 kosmo 的剪贴板中介（J10）；X 的光标请求经兼容服务转换（J11、S11）。
- xwayland-shell-v1 只在 X11 程序的应用组里暴露给它的 Xwayland。

**前置条件**

- J07 的兼容服务，并实现 xwayland-shell-v1 与 XWM。
- 跨项目前提：Xwayland 的二进制在 krepi 0.5 的固定版本用户态中（krepi 打包与审查许可，已登记为“0.2 前复核的已定输入”）；X11 的 AF_UNIX 套接字路径在授权命名空间里（J13）。Xwayland 的依赖（pixman 等；GL 加速的 glamor 需要 EGL，软件路径可以不用）未逐个核实。
- 负责人 2026-11-09 已定（B52），见上。

**工程要点**

- **XWM 单独成模块、单独测试**：它是兼容服务中最容易出死锁的部分。
- **按需启动 Xwayland**：只有程序需要 X11 时才启动它（例如在第一次连接 `$DISPLAY` 时），Wayland 程序的应用组不带 Xwayland，省下每组的固定内存（研究的推荐）。
- **每个 X11 程序一个 Xwayland 的内存**要实测，结果写入 0.8 的检查点记录。
- **缩放**：Tk 的问题单中有人指出经 Xwayland 的缩放效果不如原生 Wayland（检索摘要）；产品屏的像素密度定了之后再看是否需要缩放。
- **X11 的输入法（XIM）不在首批范围**；X 的全局抓键（keyboard grab）只在它自己的 Xwayland 内有效，抓不到其他程序与外壳的按键，这是每程序一个实例的直接结果（研究的判断）。

**验证方法**

- A1：XWM 状态机的契约测试（窗口映射、属性、焦点与选区的转换），含 Xwayland 与 XWM 之间的乱序消息。
- 场景：程序集中至少一个只会 X11 的程序（例如一个 Tk 程序），启动、输入、复制粘贴与关闭。
- 隔离负例：两个 X11 程序同时运行时互相读不到按键（这是“每程序一个 Xwayland”的验收负例）；一个 X11 程序的全局抓键不影响其他程序。
- 资源：X11 程序退出后它的 Xwayland 随之结束，资源回到基线。

**版本落点**

0.8：每个 X11 程序一个 rootless Xwayland（A10 子项 (ii) 已定纳入）；1.0 之后：X11 经 Xwayland 的完整度（输入法、拖放、多显示器一类的加深，按使用由 ADR 排入）。0.8 的部分在 `v0.8.0` 一侧，与 J07 同期。

**风险**

- Xwayland 是大型 C 代码，但它在不可信的一侧，不进可信基；它的漏洞只影响它所服务的那一个 X11 程序。
- 每程序一个实例的内存可能使同时运行的 X11 程序数受限；缓解是实测之后写上限。
- XWM 的复杂度与死锁。
- Tk 的 Wayland 后端若在上游完成，tkinter 程序可以改走 J07，X11 的分量随之变小；这不改变 0.8 的范围，只改变以后的重点。

### J09 兼容路径的缓冲与渲染

**功能描述**

J09 决定 Linux 程序的像素怎样到达显示服务器：

- **软件路径（默认）**：客户端在共享内存里光栅化，经 `wl_shm` 交给兼容服务；兼容服务把内容放进 kosmo 的缓冲（先复制，以后零拷贝），按 kosmo 的像素格式转换（G02 的像素格式在 `display/` 的导出 crate 中，S07 做服务器一侧的格式转换）。
- **GPU 路径**：EGL 或 Vulkan 加 linux-dmabuf，在 1.0 之后（G 域的 G03 在 1.0 之后），前提是 krepi 有 GPU 驱动。
- **只会 GL 的程序**：没有 GPU 时只能经 Mesa 的软件光栅化；llvmpipe 在运行时生成机器码，要可执行内存，而受限模式撤回它。

**示例**

- 一个 Qt 程序在没有 EGL 的环境里用 raster 引擎画进共享内存（Qt 在缺 EGL 时的自动回退行为未核实）；GTK4 程序用纯软件的 Cairo 渲染器（`GSK_RENDERER=cairo`，检索摘要）。
- 一个只会 OpenGL 的绘图程序加载 Mesa，Mesa 选 llvmpipe，llvmpipe 为着色器生成机器码，需要可执行内存；在受限模式下它不能运行。

**理论基础**

- **共享内存缓冲的生命周期**：附加、提交、合成器使用、释放（`wl_buffer.release`“Sent when this wl_buffer is no longer used by the compositor”，已核对）；更新区域只重画变化的部分。
- **复制与零拷贝**：`casxi-build@51cefbdc:docs/architecture/application-platform.md:40`「控制头先复制并验证；大数据可使用授权共享缓冲和有界 SPSC 队列，明确封存/消费/归还与可写别名撤销。」所以零拷贝要有封存与可写别名的撤销，复制路径先行。
- **JIT 与执行权**：ADR-0020 的 exec 规则把“运行时生成代码”与“来自已校验只读来源的代码”分开授权：`casxi-build@51cefbdc:docs/decisions/0020-krepi-threat-model-integrity.md:40`「可写文件、匿名内存与 JIT 由持可执行内存 capability 的进程加执行权，supervisor 按会话、工作区或作业授予，受限模式撤回」。llvmpipe“is a software rasterizer that uses LLVM to do runtime code generation”（已核对），所以它属于前者。

**实际应用**

- Mesa 的 V3D 驱动在 Linux 上支持 Pi 5 的 V3D 7.1（v3d 为 OpenGL ES 3.1，v3dv 为 Vulkan，检索摘要）；Linux 的 vc4 KMS 驱动为 BCM2712 的 HVS（硬件缩放与合成单元）补了大量代码（检索摘要）。两者都是 Linux 内核驱动加用户态驱动的组合，在 krepi 上要另做，所以 GPU 路径在 1.0 之后。
- 没有 GPU 时，现代 GTK4 的 GL 渲染器不可用，程序退到功能较少的 Cairo 渲染器（检索摘要）。
- Mesa 文档的 llvmpipe 一页没有提到不用 JIT 的软件光栅器（softpipe 一类）是否可用、速度如何，未核实。

**接口与结果**

- 软件路径只要求 `wl_shm` 的基本像素格式；兼容服务把它们转换为 kosmo 的缓冲格式，转换只在兼容服务内进行，可信核心只看到 kosmo 的格式。
- `wl_shm` 池的 fd 经 Linux 兼容层对应到 krepi 的共享内存对象，兼容服务只读映射；池要求封存，防止客户端在服务端读取时缩小文件（研究的判断：没有封存时缩小的映射会让读取方出错，memfd 的封存是 Linux 上的通行防法，未核对具体语义在 krepi 兼容层中的实现）。
- 以后的零拷贝：兼容服务把客户端共享内存对象的只读 capability 转交显示服务器，由可信核心的缓冲生命周期（S04）管理撤权与租约。
- GPU 路径若以后加入，dmabuf 的导入与 fence 由可信核心校验，GPU 驱动的 DMA 进入 krepi 的可信基清单：`casxi-build@51cefbdc:docs/architecture/microkernel.md:137`「未验证 IOMMU 约束的可编程 DMA 驱动属于可信基」（ADR-0058 索引见 `krepi@5448b88:docs/architecture.md#devices-and-dma`）。

**前置条件**

- J07 的兼容服务。
- 跨项目前提：krepi 0.5 的 memfd 与封存（已登记）；krepi 0.2「内存对象 v2」的共享 VM 对象；`krepi/0.1/F01/T04` 决定渲染路径的硬件一侧；krepi 0.3「安全生命周期」中可执行内存 capability 的授予策略与受限模式下的撤回；CAP-19 的产品规格写明受限模式下哪些程序可以运行。
- kosmo 一侧：缓冲生命周期与撤权（S04 的 0.4 部分）、像素格式与格式转换（G02、S07）。

**工程要点**

- 软件路径是默认，也是唯一不依赖 krepi GPU 驱动的路径。
- 复制的成本：每个 surface 多一份缓冲，计入兼容应用组的 GUI 预算（J13）；有性能证据之后再做零拷贝。
- 客户端改写正在被读取的缓冲只会让它自己的窗口撕裂；兼容服务不信任池里的任何内容，只当像素搬运。
- llvmpipe 与受限模式：研究的判断是“Linux 兼容程序整体在受限模式下不可用”是一个简单而可核对的规则；是否这样定属于 CAP-19 的产品规格，不在本域。
- 格式转换与缩放（viewporter、fractional-scale）在兼容服务内完成，服务器只合成 kosmo 格式的缓冲。

**验证方法**

- 软件路径的像素摘要场景：同一程序在同一环境中的输出摘要可重复（不要求 QEMU 与 Pi 5 之间一致）。
- 格式转换的金样：每种放行的 `wl_shm` 格式各一组。
- 负例：客户端在提交后缩小或改写池（兼容服务不崩溃，错误只落在该客户端）；超出尺寸或字节上限的池被拒；需要 JIT 的程序在受限模式下被拒绝（随 CAP-19 的规格）。
- 资源：surface 与池销毁后，兼容服务与服务器一侧的缓冲都回到基线。

**版本落点**

0.8：全部。GPU 路径不在 0.8：它随 G03 在 1.0 之后，前提是 `krepi/0.1/F01/T04` 与以后的 krepi 驱动选定 GPU 路径。

**风险**

- 软件渲染在 Cortex-A76 上对复杂 GL 程序太慢（未测）；缓解是冻结的程序集选不依赖 GL 的程序。
- 复制先行的内存成本；每个兼容窗口多一份缓冲。
- 受限模式下 JIT 被撤回，依赖 llvmpipe 的程序不能运行；规则要写进 CAP-19 的产品规格，界面要说明原因。

### J10 兼容的输入与数据传输桥

**功能描述**

J10 把 kosmo 的输入与数据传输翻译成 Linux 程序认得的形式，并保证翻译不绕过可信核心的规则：

- **键盘与键位表。** 把 kosmo 的按键事件（来自 krepi 的输入设备服务，经服务器解析）翻译成 Wayland 的键码、修饰键状态与 `xkb_v1` 键位表；键位表由 kosmo 的键位表生成。负责人 2026-11-09 已定（A5 的子项“键位表、多层键与组合”取推荐）：服务器解析键位表，同时下发物理码与键义，兼容服务因此能生成 XKB 键位表与原始键码。
- **按键重复。** 负责人 2026-11-09 已定（A5 的子项“按键重复”取 (a)）：重复由服务器产生，焦点代次与重复的取消在服务器一处保证，客户端与兼容服务都不必自己计时。Wayland 的 `wl_keyboard.key` 在第 10 版起有 repeated 状态，重复参数经 `repeat_info` 告知客户端，速率为 0 时客户端不重复（已核对）；所以兼容服务按 Linux 程序绑定的 `wl_keyboard` 版本，或把服务器的重复以 repeated 状态转发、以速率 0 告知客户端不要自己重复，或对旧版本的客户端丢弃服务器的重复、把服务器的参数经 `repeat_info` 交给客户端自己计时（研究的判断，随 J10 的任务定）。
- **保留键不转发。** 停止、切换与标示一类的保留键永远不发给 Linux 程序；计算器特有的键在 XKB 中没有对应时，映射到私有键符还是不映射，随 J10 定。
- **文本输入。** 有输入法时实现 text-input-v3（预编辑与提交），对接 kosmo 的文字输入对象（K09）；input-method-v2 是外部输入法程序用的特权协议，首批不向 Linux 程序提供（研究的判断），对照表中仍有一行并标明不提供。
- **指点。** 负责人 2026-11-09 已定（A10 子项 (iv) 的 (a)）：兼容路径另支持 USB 指点设备。服务器做指针加速与命中测试，把指点交给兼容服务所持的 surface，兼容服务翻译为 `wl_pointer`；指针焦点与键盘焦点分开，悬停不移动键盘焦点（K10 的 0.8 部分）。触摸在 1.0 之后。
- **剪贴板。** 把 Wayland 的数据设备（选区）、primary selection（中键粘贴，协议分类未核对）与 X11 的选区（经 J08 的 XWM）接到 kosmo 的剪贴板中介，遵守中介的访问规则；类型的映射是 S13 的 0.8 部分（兼容类型映射）。拖放在 1.0 之后（S13 的 1.0 之后部分），首批不做。

**示例**

- 在 Linux 文本编辑器里复制一段文字，切到 kosmo 的 Notes 区域粘贴：兼容服务在客户端设定选区时向中介登记一个“提供者”（类型清单与大小上限）；Notes 区域粘贴时向中介请求，中介向兼容服务要数据，兼容服务经客户端给的管道 fd 读出，交给中介。反方向同理：Linux 程序得到键盘焦点时，兼容服务从中介取得当前选区的类型，在 `wl_data_device.selection` 中给它。
- 产品键盘上有“求值”“答案”“停止”一类计算器专用键，在 XKB 中没有对应的键符：兼容服务的键位表把前两个映射为私有键符或不发，停止键永远不发；使用者按住某个字母键，服务器产生重复，Linux 程序收到的重复既不翻倍也不缺失。
- 使用者插上 USB 鼠标，在一个 GTK 程序上点击按钮：服务器的命中测试把指点交给兼容服务的 surface，键盘焦点随点击（不随悬停）转给该程序；光标由服务器以软件光标画出（S11）。

**理论基础**

- **Wayland 的键盘模型。** 合成器发键码，客户端用键位表解释；键位表格式 `no_keymap` 表示“client must understand how to interpret the raw keycode”，`xkb_v1` 是“libxkbcommon compatible, null-terminated string”（已核对）。键码与键符的两层结构让键位表可以由一方集中定义，这与 kosmo“服务器解析、同时下发物理码”的分工一致。
- **只有焦点客户端能读剪贴板。** Wayland 只在客户端将要得到键盘焦点、或已有焦点而选区变化时才把选区交给它（选区“sent to a client immediately before receiving keyboard focus”，已核对）；数据经管道按需传送，类型用 MIME 协商。kosmo 的剪贴板中介在可信核心里执行同类规则，兼容服务只是代理。
- **翻译不能扩大权限。** 兼容服务替它的客户端向中介提出请求时，只能用这个客户端的焦点与身份；它看不到别的应用的选区，除非中介按规则交给它。

**实际应用**

- GTK3、GTK4 在 `GTK_IM_MODULE` 未设置时用内建的 Wayland 输入法模块（即 text-input-v3，Fcitx 的文档，检索摘要）；外部输入法（Fcitx5、IBus）经 input-method-v2 或 D-Bus 接入，前者是特权协议。
- Qubes 的跨域复制必须由使用者在源窗口按 Ctrl-Shift-C、在目标窗口按 Ctrl-Shift-V，dom0 的 GUI 守护进程截获这两个组合键，AppVM 不能自己触发（已核对）。
- Wayland 的剪贴板管理器要用特权的 ext-data-control-v1（已核对协议分类），kosmo 不向 Linux 程序提供它。

**接口与结果**

- 键位表生成器：输入是 kosmo 的键位表（K02），输出是 `xkb_v1` 字符串与物理码到 Linux 键码的映射表。
- 中介的接口（由 S13 规定）：登记提供者（类型清单、大小上限）、请求（类型）、流式传送；兼容服务对它的客户端代理这些操作。
- 指点：服务器给兼容服务的指点事件带 surface 坐标、按钮状态与序号，兼容服务翻译为 `wl_pointer` 的 enter、motion、button、axis 与 leave。
- 结果：Linux 程序得到一致的键盘、文字输入、指点与剪贴板行为；可信核心的焦点、保留键与剪贴板规则对它们同样成立。

**前置条件**

- kosmo 一侧：键位表引擎与开发键盘、产品键盘的键位表（K02 的 0.1、0.4、0.5 部分）；剪贴板中介（S13 的 0.2 部分）、受限模式进出（S13 的 0.5 部分）与兼容类型映射（S13 的 0.8 部分）；文字输入接口（K09 的 0.5 部分）；兼容路径的指点与光标（K10、S11 的 0.8 部分）。
- 负责人 2026-11-09 已定（B58）：受限模式进入与退出时都清空系统剪贴板；这对兼容路径的选区同样适用。
- 跨项目前提：krepi 的输入驱动支持 USB 指点设备（A10 子项 (iv) 带来的新需求，写入需求 v1，在 krepi 0.5 实例化时确认）；Linux 兼容层传递剪贴板管道的 fd；产品键盘的选型（`kyto/0.1/E00/T01`、`kyto/0.1/E00/T04`）。
- 研究原先的建议是“重复只由客户端产生、kosmo 交给兼容服务的事件中不带合成的重复”，那是在负责人决定重复由服务器产生之前写的；按 A5 的回答，翻译的责任落在兼容服务，见上文“按键重复”。

**工程要点**

- 键位表生成器在主机上用 libxkbcommon 或纯 Rust 的 kbvm 校验：每个 kosmo 键得到预期的键符，生成的键位表能编译通过（K02 的研究同样建议在 Linux 主机上校验）。
- 修饰键状态在焦点切换时清零，避免把按下的修饰键带进新焦点。
- 传送异步进行，慢的提供者不阻塞显示服务器与兼容服务的事件循环；大块数据有上限，超限时可区分地拒绝。
- 类型按放行表：首批只有文字；图片与富文本按 S13 的映射逐个加入。
- 指点的冻结范围：冻结清单内的程序若依赖触摸或复杂手势，USB 指点设备不够，清单按此筛选（K10 的研究）。

**验证方法**

- 键盘：主机上的表驱动测试（每个 kosmo 键到 Linux 键码与键符）；设备上用一个文本编辑器程序验证按键与修饰键；保留键不出现在 Linux 程序收到的事件里（负例）；按住一个键时 Linux 程序收到的重复数与服务器产生的一致，不翻倍也不缺失（对 repeated 状态与旧版本客户端各 1 例）。
- 文本输入：一个 GTK 程序经 text-input-v3 收到预编辑与提交，与原生控件得到同样的文字。
- 指点：移动、按钮、滚轮与隐式抓取的翻译测试；悬停不移动键盘焦点；被遮挡的 surface 不收到点击（负例）。
- 剪贴板：双向复制场景；未得焦点的 Linux 程序读不到剪贴板（负例）；受限模式进入时剪贴板清空；超大选区被拒并报告。

**版本落点**

0.8：全部。它依赖的 S13 兼容类型映射、K10 兼容路径的指点与 S11 光标都在同一版。

**风险**

- 计算器专用键在 Linux 程序里没有意义；非拉丁文字要输入法，中文输入法引擎在 1.0 之后（K09，负责人 2026-11-09 已定，B59：朗读与中文输入法不在 1.0）。
- 不同工具包对 repeated 状态与 `repeat_info` 的处理可能不一致，程序收到双重或没有重复；以冻结程序集逐个测试。
- 产品没有指点设备时，Linux 程序要插 USB 鼠标才好用；这是冻结程序集筛选的依据之一。
- 类型组合多，大块数据的内存上限要随应用组的预算核定。

### J11 兼容的字体、主题、光标与设置

**功能描述**

让 Linux 程序看到与 kosmo 一致的字体、外观偏好、光标与缩放，使一台设备上的两类程序看起来属于同一个桌面：

- **字体。** 在兼容命名空间里提供 fontconfig 的配置、字体文件与预先生成的缓存；字体文件与 Linux 用户态一起放在只读系统映像里。kosmo 给出“与 kosmo 界面一致”的字体偏好（无衬线、等宽与数学字体的首选）。
- **外观偏好。** 经 portal 的 Settings 接口提供只读的 `org.freedesktop.appearance` 键：`color-scheme`、`accent-color`、`contrast`、`reduced-motion`（已核对）；取值随 kosmo 的主题与设置变化（W06、H08）。Settings 的后端是 J12 的一个 portal。
- **光标。** 按名字请求的光标形状经 cursor-shape-v1 交给 kosmo 按自己的主题画；客户端自带的光标 surface（`wl_pointer.set_cursor`）与 X11 程序的位图光标由兼容服务复制成光标 surface，带热点坐标，尺寸在上限之内（S11 的规则：光标画在可信层之下，不能遮住可信标示区）。
- **缩放。** 经 fractional-scale-v1 与 viewporter 告知缩放系数，与 kosmo 的字号档（W06）一致；X11 程序经 Xwayland 的缩放效果较差（J08）。
- **主题本身不移植。** GTK、Qt 的样式与图标主题随它们的 Linux 用户态一起由 krepi 打包；kosmo 不为 GTK 或 Qt 写主题，只经外观键传达偏好（研究的判断）。

**示例**

- kosmo 切到高对比度主题：kosmo 的 portal 实现把 `org.freedesktop.appearance` 的 `contrast` 置为 1 并发出变化通知，支持它的 Linux 程序随之切换（是否每个工具包都读这个键，未逐个核实）。同一时刻，原生应用经框架的主题记号切换，外壳不必分别通知两类程序。
- 使用者在设置中把字号档调大一级：原生应用按新的字号档重新布局；兼容服务向 Linux 程序发出新的缩放系数，GTK、Qt 程序按系数重画，X11 程序只能整体缩放。
- 一个 GTK 程序请求“文本”光标：兼容服务把它映射为 kosmo 的命名形状，服务器以 kosmo 的光标位图画出；一个 Tk 程序设定自己的位图光标：兼容服务把位图复制成光标 surface。

**理论基础**

- fontconfig 读 `/etc/fonts/fonts.conf` 及其包含的目录，缓存默认在 `$XDG_CACHE_HOME/fontconfig`，缓存按体系结构分开（检索摘要）；所以缓存可以在构建系统映像时为 aarch64 生成一次，放进只读映像。
- portal 的 Settings 是只读、少量标准键的接口（已核对），程序只读外观偏好，不能改系统设置；这与“设置的权威在 kosmo”一致（负责人 2026-11-09 已定，B56：输入类设置的权威在 kosmo 显示服务器，持久化走 krepi 文件服务的系统配置区）。
- 字体文件可以两套栈共用，但塑形与光栅化不同：Linux 程序用 HarfBuzz 与 FreeType，kosmo 用自己选定的文字栈（G04、G05），所以同一段文字在两边不会像素一致（研究的判断）。
- 光标与内容分开：光标由服务器画、按指点事件移动，内容由客户端画，指针不受客户端出帧速度的影响（S11 的理论基础）。

**实际应用**

- Flatpak 的运行时自带字体与 fontconfig，并映射宿主的字体目录（未核实细节）。
- xdg-desktop-portal 的 Settings 接口与 `org.freedesktop.appearance` 的四个键（已核对）。
- cursor-shape-v1 让客户端按名字请求光标、由合成器去画，wayland.app 在 2026-11-08 把它列在 staging 中（已核对分类页）；Linux 程序常按光标主题取位图（Xcursor 一类，通行事实，未核对细节）。

**接口与结果**

- 只读系统映像里的字体目录与 fontconfig 缓存；每个应用组可写的 `$XDG_CACHE_HOME`（在应用组的授权命名空间里，J13）。
- 一份 fontconfig 的偏好配置（由 kosmo 生成，随 kosmo 的字体清单变化），把“sans-serif”“monospace”等通用族名指到与 kosmo 界面一致的字体。
- Settings 的键与取值随 kosmo 的设置变化；变化经 D-Bus 的信号通知。
- cursor-shape-v1 的形状名到 kosmo 命名形状的映射表；X11 光标名的映射表；未知形状退到默认箭头。
- 缩放系数与 kosmo 字号档的对应表。
- 结果：Linux 程序的字体、深浅色、对比度与光标形状与 kosmo 的设置一致到它们的工具包所支持的程度；不支持的部分保持程序的默认外观。

**前置条件**

- J07 的兼容服务与 J12 的 portal（Settings）。
- kosmo 一侧：主题记号、高对比度与字号档（W06 的 0.2 部分）；字体的选型（G05：0.1 两款固定字体，0.3 数学字体）；光标（S11 的 0.8 部分）；设置应用（H08）。
- 负责人 2026-11-09 已定（B21）：只用不改动的 OFL-1.1 字体文件，第三方字体放在单独的资产目录，各带原许可文件。负责人 2026-11-09 已定（B59）：界面语言在首个设备版本之前另定，在此之前不带中日韩字体。
- 跨项目前提：krepi 0.3「存储栈」的只读系统映像；fontconfig 属于 krepi 打包的 Linux 用户态组件（已登记为“0.2 前复核的已定输入”）。

**工程要点**

- 哪些字体给 Linux 程序：kosmo 的字体资产按 B21 只是不改动的 OFL 字体；系统映像中给 Linux 程序的字体集合由 krepi 打包，kosmo 只给出字体清单与 fontconfig 的偏好配置（研究的判断）。
- fontconfig 缓存按体系结构生成一次，放进只读映像；应用组首次启动不重建缓存。缓存与字体文件不一致时 fontconfig 会重扫，可写的缓存目录在应用组的命名空间里，不写只读映像。
- 外观键只读、少量；kosmo 的主题只映射到这四个键，主题的其余细节 Linux 程序看不到。
- 光标 surface 有尺寸上限，计入应用组的配额，在设定时复制进服务器，放在可信层之下（S11）；命名形状的位图随服务器的预渲染资源发布。
- 缩放系数只取 kosmo 字号档对应的几档，不让程序看到任意的小数缩放，便于金样与测试（研究的判断）。

**验证方法**

- 在兼容环境里用 `fc-match` 一类工具核对字体解析结果与 kosmo 的字体清单一致；通用族名各 1 例。
- 外观偏好切换场景：切换高对比度与深色，冻结程序集中支持这些键的程序随之切换。
- 光标：每个放行的形状名在映射表中有一行，未知形状退到默认箭头（负例）；超大光标 surface 与越界热点被拒（负例，随 S11）。
- 缩放：字号档变化时，Linux 程序收到对应的缩放系数；X11 程序的缩放有金样记录它的退化。
- 缺字：程序显示字体集合中没有的字符（例如在不带中日韩字体时显示中文）不崩溃，显示替代字形。

**版本落点**

0.8：全部。

**风险**

- 存储成本：Linux 用户态与字体进只读映像，体积由 krepi 的映像预算承担。
- 外观不一致：两套文字栈像素不一致，工具包不一定读外观键（未逐个核实）。
- 界面语言含中文时，中日韩字体的体积与许可要另定，Linux 程序的中文显示随之受限（B59）。
- 自带位图光标的程序外观与 kosmo 不一致，只能照原样显示。

### J12 D-Bus 与 portal

**功能描述**

J12 决定兼容环境里有没有会话总线、kosmo 实现哪些 portal。负责人 2026-11-09 已定（A10 子项 (iii) 的 (b)）：运行未修改的 D-Bus 守护进程，kosmo 实现 Settings、FileChooser、截屏授权等少数 portal。0.8 的决定部分写定范围：portal 的冻结清单（研究的初稿是 Settings、FileChooser、Screenshot 与 ScreenCast 的授权）、D-Bus 守护进程是每个应用组一个还是每个会话一个（研究写“待定”）、无障碍总线与 IBus 是否提供（研究推荐首批不提供）。

- **Settings**：外观偏好的只读键（J11）。
- **FileChooser**：文件对话框由 kosmo 的可信部分画，使用者的选择就是对该文件的授权（powerbox）；对应外壳的系统对话框（H14 的 0.5 部分是 powerbox 与授权，0.8 部分是第三方框架的文件对话框）。
- **Screenshot、ScreenCast**：截屏与录屏走 kosmo 的截屏授权（S12 的 0.8 部分：采集接口、CAP-17 导出与 A2），Linux 程序不能自己读别的应用的像素。
- **不提供**：通知、状态通知项、AT-SPI 无障碍总线、secret service、IBus（完整的 freedesktop 桌面服务属 1.0 之后，A10 子项 (iii) 没有采纳 (c)）。

另有一个结构问题要在范围决定中写清（研究没有区分，属研究的判断）：Linux 上的 portal 通常分前端与后端，前端服务对程序提供 `org.freedesktop.portal.*` 接口并保管授权记录，桌面环境提供实现 `org.freedesktop.impl.portal.*` 的后端（通行做法，本研究未核对条文）。候选是 (a) 运行上游未修改的前端（随 Linux 用户态由 krepi 打包），kosmo 只写后端；(b) kosmo 直接实现程序所见的 `org.freedesktop.portal.*` 接口。(a) 与上游的行为一致、kosmo 的代码少，但前端自带的授权记录与文件交付机制要映射到 krepi 的 capability；(b) 授权只在 kosmo 一处，但要自己跟上游接口的变化。

**示例**

- Linux 程序要打开文件：它经 FileChooser portal 请求，portal 的后端“will present the user with a file chooser dialog”，程序不画这个对话框（已核对）；在 kosmo 中，这个对话框由外壳的受信部分画，使用者选中一个文件，程序得到的是对这一个文件的访问权，而不是整个目录。程序直接打开命名空间里别的路径时被拒。
- 一个 Linux 截图工具请求截取一个窗口：请求经 Screenshot portal 到 kosmo 的后端，后端请外壳的受信部分弹出同意对话框，使用者选定来源并同意之后，S12 的授权交出这一帧；受限模式下，策略不允许时请求被拒，允许时图中带标记（B58）。程序得不到其他窗口的像素，也得不到同意之外的帧。

**理论基础**

- **用户的选择即授权（powerbox）。** 程序不持有整个文件系统的权限，只在使用者经可信对话框选中某个文件时得到它的访问权。这与 krepi 的目录授权（IF-06）一致；负责人 2026-11-09 已定（B56）：powerbox 用 krepi 已有的 capability 转授。
- **截屏授权统一由 kosmo 执行。** 截屏协议本身不写权限，由合成器的策略决定（ext-image-copy-capture-v1，已核对）；kosmo 不向 Linux 程序提供这类特权协议，只经 portal 转到 S12 的授权，所以无论原生应用还是 Linux 程序，截屏都经同一个受信的同意流程。负责人 2026-11-09 已定（B58）：受限期间截屏须策略允许，并在图中带标记。
- **总线也是一个信任面。** 会话总线让同一总线上的程序可以按名字互相调用；隔离粒度因此取决于守护进程的个数与它的策略配置。每个应用组一个守护进程时，总线上只有这个程序与 kosmo 的 portal 后端，经总线的旁路随之消失（研究的判断）。

**实际应用**

- xdg-desktop-portal 的 FileChooser 由 portal 后端呈现文件对话框（已核对）；ScreenCast 由 portal 弹出对话框让使用者选择来源，可以持久化授权，恢复令牌只能用一次（已核对）；Settings 提供只读的外观键（已核对）。
- GTK4 每建一个控件就尝试连接无障碍总线，没有总线时警告，`GTK_A11Y=none` 可以关掉（检索摘要）；portal、通知与 IBus 也走 D-Bus。

**接口与结果**

- D-Bus 守护进程（dbus-daemon 或 dbus-broker）作为未修改的 Linux 程序在兼容层里运行，由 krepi 打包与审查许可（A10 推出的分工，待 krepi 0.5 实例化确认）。
- portal 的后端是 kosmo 的程序，通过兼容层的一个套接字对 D-Bus 说话，另一端经 kosmo 协议或外壳的特权协议接到文件对话框与截屏授权；这与 J07 的“通往原生的口子”是同一类问题，形态随 J07 的决定一起定。
- 选中的文件怎样出现在 Linux 程序的命名空间里：xdg-desktop-portal 以 Documents portal 交出文件；在 krepi 上，这要 Linux 兼容层把转授的 capability 映射成命名空间中的一个路径，是范围决定中要写清的接口（研究没有展开，研究的判断）。

**前置条件**

- 负责人 2026-11-09 已定（A10 子项 (iii) 的 (b)、B56、B58），见上。
- kosmo 一侧：外壳的系统对话框与 powerbox（H14 的 0.5、0.8 部分）；截屏授权（S12 的 0.8 部分）；外观设置（J11）。
- 跨项目前提：Linux 兼容层的 AF_UNIX；固定版本的 D-Bus 守护进程由 krepi 打包（kosmo 的需求，在“0.2 前复核的已定输入”中登记为待 krepi 0.5 实例化确认）；krepi 的 capability 转授（powerbox）。

**工程要点**

- portal 后端是原生程序；它解析 D-Bus 消息，不进可信核心，授权逻辑在外壳的受信部分与 S12 中。
- 无障碍总线首批关闭：启动器为应用组设置 `GTK_A11Y=none` 一类的环境变量（J13），避免每个控件的警告。
- D-Bus 守护进程每个应用组一个时，程序之间经总线的旁路随之消失，与“每应用一个实例”一致；每个会话一个时省内存，但要写明经总线的跨程序访问规则（研究的判断，范围决定时定）。
- portal 的接口版本随上游变化，放行表写明每个 portal 的版本。
- ScreenCast 的持久授权与恢复令牌：上游允许持久化授权、恢复令牌只能用一次（已核对）；kosmo 是否允许持久授权，随 S12 的截屏授权规则定，默认每次都经同意流程（研究的判断）。
- portal 后端与外壳之间的请求要带发起程序的身份（来自 krepi 的认证端点，不信任 D-Bus 消息里的自报名字），同意对话框显示的是外壳登记的应用名（J13），而不是程序自己声称的名字。

**验证方法**

- 文件对话框场景：程序只能读写使用者选中的文件；负例：程序直接打开别的路径被拒；使用者取消对话框时程序得到可区分的结果。
- 截屏：未经使用者同意的截屏请求被拒；受限模式下截屏须策略允许，图中带标记（随 S12）。
- Settings：外观变化经信号通知到程序。
- 总线：未在放行表中的 portal 接口返回明确的错误（负例）；一个应用组的程序看不到另一个组的总线名（若取每组一个守护进程）。

**版本落点**

0.8：范围的决定、全部。范围的决定在 `v0.8.0` 部分之首，与 J07 的形态决定同为一个里程碑。

**风险**

- D-Bus 引入一个新的跨进程信任面；缓解是每组一个守护进程与只读、少量的 portal。
- 没有通知、无障碍总线与 IBus 时，部分程序功能降级（警告、无通知）；冻结程序集按此筛选。
- Documents 一类的文件交付在 krepi 的 Linux 兼容层中没有现成的对应，可能要 krepi 一侧的新接口。

### J13 兼容应用组的进程、命名空间与生命周期

**功能描述**

启动一个 Linux 桌面程序时，kosmo 的启动器请 krepi 的 supervisor 建立一个应用组：

- **成员**：Linux 进程（在兼容层的授权命名空间里）、它的兼容服务实例、可选的 Xwayland（按需启动，J08），以及按 J12 的决定每组一个的 D-Bus 守护进程与 portal 后端。
- **环境**：`WAYLAND_DISPLAY`、`XDG_RUNTIME_DIR`、`DISPLAY`、工具包的后端选择变量（例如 SDL 的 `SDL_VIDEO_DRIVER`，检索摘要；GTK、Qt 的对应变量未核对），以及 `GTK_A11Y=none` 一类的降级开关。
- **命名空间里与显示有关的路径**：`$HOME`、`$XDG_RUNTIME_DIR`（Wayland 套接字）、`/tmp/.X11-unix`（X11 套接字）、`/etc/fonts` 与字体目录、`$XDG_CACHE_HOME`。
- **登记**：在外壳中登记应用（名称与图标取自程序的 `.desktop` 文件），它的窗口由外壳管理（H17）。
- **回收**：关闭与强杀时组内各进程一起回收，surface 与共享内存的映射撤销，资源回到启动前的基线。

**示例**

使用者在启动器中点“文本编辑器（Linux）”：supervisor 建组；兼容服务先就绪，再启动 Linux 程序；程序崩溃时，外壳显示“已退出”，组内的兼容服务与 Xwayland 同时结束，资源回到基线（旧判据：`koine@036c1059:archive/plans/archive/system.md:348` 一行的「关闭后资源被回收」）。受限模式下，外壳不启动被策略禁止的 Linux 程序，并说明原因。

另一个例子：使用者从终端视图以 Linux 路径的 CPython（krepi 0.5「Linux 兼容」的内容）运行一个用 tkinter 开窗口的脚本。按 B52，它是作为应用运行的程序，按应用的权限开窗口；它的 X11 连接要有自己的 Xwayland 与兼容服务，所以也要经应用组启动，窗口作为一个新的应用出现在外壳里。终端视图怎样把一条命令交给外壳建组、这个进程仍是终端会话的子进程还是独立的组，研究没有写定，要在 0.8 定（研究的判断）。

**理论基础**

- **按进程区分权限。** 每应用沙箱（Flatpak 的模型）与 security-context-v1 的打标签是“同一合成器、按连接区分权限”（检索摘要）；每应用一个兼容服务是“按进程区分权限”，后者更符合 krepi 的规则：`casxi-build@51cefbdc:docs/decisions/0020-krepi-threat-model-integrity.md:18`「内核强制的边界是进程」。
- **一组共同的生命周期。** 组内的进程互相依赖（Linux 程序离不开它的兼容服务），所以以组为单位启动、强杀与回收，不留下孤儿进程。
- **就绪协议。** krepi 的服务就绪协议是先例：`krepi:docs/architecture.md:53-55`「A service that does not become ready fails with a timeout and a diagnostic, so services never wait for each other in a cycle.」

**实际应用**

- ChromeOS 按容器一个 Sommelier（检索摘要）；Qubes 按虚拟机一个代理（已核对）；WSLg 在一个隐藏的系统发行版里集中运行合成器（已核对），与按应用分组相反。

**接口与结果**

- 启动器与 supervisor 之间的“建立应用组”请求：成员、命名空间、环境与资源上限；组的强杀与回收。
- 组的资源核算：组内全部进程的 surface 与缓冲计入该组的 GUI 预算，与计算内存分开计量（框架的缓存核算规则同样适用于兼容服务）。
- 外壳的登记：应用名、图标、窗口与组的对应（H17），应用的生命周期呈现（H15）。

**前置条件**

- 跨项目前提：krepi 0.5 的授权命名空间与 Linux 兼容；supervisor 的应用登记与生命周期（IF-11）。建组与共同回收所需的 supervisor 接口没有在需求 v1 中单列（需求 v1 的兼容一项是 AF_UNIX、描述符传递、memfd 与封存与 Linux 用户态组件），是否要在需求的逐版登记中补一项，到 0.8 实例化之前核对（研究的判断）。
- kosmo 一侧：应用模型与生命周期（W13）、生命周期的呈现（H15）、外部窗口的集成（H17）、受限模式界面（H10）。
- 负责人 2026-11-09 已定（B52）：作为应用运行的程序按应用的权限开窗口，所以从终端或启动器运行的 Linux 程序与 tkinter 程序都经应用组启动。

**工程要点**

- 启动顺序：兼容服务先就绪，再启动 Linux 程序；Xwayland 按需启动；每一步有就绪超时与诊断。
- 回收：组内任一关键成员（Linux 程序或兼容服务）退出时，整组回收；Xwayland 与 D-Bus 守护进程随组结束。
- 资源上限：每组的进程数、surface 数与缓冲字节有上限，超限时可区分地拒绝。
- 固定开销：每组至少两个进程（Linux 程序与兼容服务），X11 程序加一个 Xwayland，每组一个 D-Bus 时再加一个；常驻内存与启动时延要实测并写入检查点记录。
- 受限模式：Linux 兼容程序在受限模式下是否整体不可用，由 CAP-19 的产品规格定（研究的判断是这样最简单、可核对）；外壳据此拒绝启动并说明原因，限制本身由 krepi 在服务入口执行。受限模式在 Linux 程序运行时进入的处理（结束整组、挂起或允许继续）同样属于 CAP-19 的规格，研究没有给出推荐；无论哪一种，进入与退出时都清空系统剪贴板（B58）。
- `.desktop` 文件与图标来自已安装的 Linux 用户态，是不可信的输入：解析与图标解码在外壳一侧的非受信进程里做，不进可信核心；外壳显示的应用名以登记时的结果为准，程序运行中不能改它（研究的判断）。
- 命名空间：`$HOME` 与 `$XDG_RUNTIME_DIR` 按应用组分开，Wayland 与 X11 的套接字只在本组的命名空间里可见；其他组的套接字路径不存在，而不是存在但被拒（研究的判断，命名空间的语义由 krepi 0.5 定）。

**验证方法**

- 启动、关闭与强杀各若干次，资源回到基线（进程数、surface、共享内存映射）。
- 兼容服务崩溃时 Linux 程序随之结束，不留下孤儿；Linux 程序崩溃时兼容服务与 Xwayland 随之结束。
- 就绪超时：兼容服务不就绪时，启动以超时与诊断失败，外壳显示原因（负例）。
- 受限模式：被策略禁止的程序不启动，外壳显示被拒原因（随 CAP-19 的规格）。
- 命名空间隔离：一个组的程序看不到另一个组的 Wayland、X11 套接字与 `$XDG_RUNTIME_DIR`（负例）。
- 时延与开销：冷启动时延（从点击到首帧）、每组的常驻内存在 QEMU 与 Pi 5 上由 krepi 的收据给出，kosmo 的检查点记录引用；主机上的同一指标只作参考。

**版本落点**

0.8：全部，在 `v0.8.0` 部分，与 J07 同期。

**风险**

- 每应用多个进程的固定开销与启动时延；缓解是按需启动 Xwayland、兼容服务预热（预热会增加常驻内存）。
- supervisor 建组的接口若晚到，J13 只能在主机上以进程组模拟验证。
- 组内进程之间的依赖与死锁（例如 XWM 与 Xwayland）使回收卡住；回收要有超时与强杀。

## 域内依赖与建议顺序

依赖关系：

- J01 依赖应用模型接上 krepi 的登记与生命周期（W13 的 0.4 部分）、平台接口（I01）、作业与文档客户端（W14、W15 的 0.4 部分）；第一层的冻结以 krepi 0.4 的 ABI/SDK v1 为同步点。J02 发布 J01 的结果，并依赖布局表的可发布标记与 K12 版本检查（Z01）。
- J02 的 1.0 部分依赖组件与主题在 1.0 的基线（W06、W08 的 1.0 部分）与显示协议 v1 的冻结（S01 的 1.0 部分）。
- J03 依赖 J01 的契约清单与 J02 的发布，以及从 0.1 起就有的无头后端、测试库、嵌套服务器与无障碍树（I02、Z11、I06、W08）。
- J04 依赖冻结的显示协议 v0（S01 的 0.4 部分）与客户端库 `kosmo-client`（I05）；J05、J06 的 SDL3 部分依赖 J04。
- J06 依赖 J04、J02（兼容与移植仓库经 crates.io 取用 kosmo）、键位表（K02）、剪贴板中介（S13）、帧事件（S08）与文字输入接口（K09）；它不依赖 J07。
- J07 依赖 Wayland 对照表（S01）、剪贴板中介（S13）、外壳对外部窗口的集成（H17）、服务器重启时的重连（S14 的 0.8 部分）与 J02 的发布；主机先行的开发依赖 I07 的 Wayland 前端。
- J08 依赖 J07；它的选区经 J10，光标经 J11，套接字路径经 J13。
- J09 依赖 J07、缓冲生命周期与撤权（S04）、像素格式与格式转换（G02、S07）。
- J10 依赖 J07、键位表（K02）、文字输入（K09）、兼容路径的指点（K10）、光标（S11）与剪贴板中介（S13）。
- J11 依赖 J07、J12 的 Settings、主题与字号档（W06）、字体（G05）与光标（S11）。
- J12 依赖 J07 的形态决定（portal 后端与 D-Bus 之间同样有“通往原生的口子”问题）、外壳的系统对话框与 powerbox（H14）、截屏授权（S12）。
- J13 依赖 J07、J08、J12，以及应用模型（W13）、生命周期的呈现（H15）、外部窗口的集成（H17）与 krepi supervisor 的应用登记。

建议顺序（与版本落点一致）：

1. 0.1–0.5：本域没有代码落在这几版，但它的地基都在：门面 `kosmo-sdk` 从 0.1 起只做再导出；客户端库 `kosmo-client` 与 Wayland 对照表 v0 在 0.1；兼容所需的 krepi 0.5 内容在 0.1 的需求 v1 中登记（`kosmo/0.1/F04/T04`）；显示协议 v0 与应用模型在 0.4 接上 krepi 并冻结。
2. 编程与证明版：J01 的契约清单与第一层；J02 的第一层冻结与首次发布（经负责人授权）；J04 的接口描述、生成器与 C ABI 客户端库。三者与 krepi 0.4 的 ABI/SDK v1 同步。
3. 0.8 的 `v0.8.0-dev.1`（开放平台）：J03 的模板工程、开发文档与开发工具。
4. 0.8 的 `v0.8.0`（兼容最后）：先是兼容的形态与 D-Bus、portal 范围的决定（J07、J12 的决定部分），再是 J07 与 J13、J09、J10，然后 J08、J11、J12；J06 与 J05 不依赖 J07，排在本部分之内、可以先于 J07 做，krepi 0.5 的 Linux 兼容晚到时它们仍能交付（研究的判断，确切的次序在 0.8 实例化时定）。
5. 1.0：J02 的稳定条件的决定（1.0 的首个里程碑）与组件、主题的稳定承诺。
6. 1.0 之后：J06 的 Qt QPA（视需求）；J08 的 X11 经 Xwayland 的完整度。

## 未纳入本域的内容

- Linux ABI 的机制：Linux syscall、ELF 与 libc ABI、AF_UNIX 与描述符传递、memfd 与封存、epoll 一类的接口、授权命名空间，归 krepi 0.5「Linux 兼容」（方向 4）。
- 兼容环境所需的 Linux 用户态组件（Xwayland、D-Bus 守护进程、fontconfig、软件 GL 等）的打包与许可审查，归 krepi。
- 平台 SDK：用户态 target、sysroot、CRT、C、C++ 与 Go 的工具链、应用描述与签名打包、设备侧安装与联合验收，归 krepi（B44）；第三方应用的分发与签名包在 krepi 的首个发布之后。
- Qt、GTK 的原生移植：不再是目标（A10 的 (a)）；Qt 的 QPA 插件在 J06 的 1.0 之后部分，视需求。
- 显示协议本身、Wayland 对照表、可信核心、剪贴板中介、截屏授权、光标与重连，归 S 域；本域只写兼容一侧的翻译。
- 键位表引擎、文字输入与输入法、指点的路由与指针焦点，归 K 域；外部与兼容窗口在外壳中的集成与系统对话框，归 H 域（H17、H14）。
- Linux 主机上的 DRM 会话合成器与 Wayland 前端，归 I 域的 I07。
- 小组件、受限画布与小组件脚本接口（IF-26），以及控件级的 IPC 界面协议，归 C13、U15（B43）。
- 框架子集的 C ABI、基于内省的多语言绑定：研究列为候选而未推荐，B43 定为到 1.0 只给 Rust API，不在任何代码中。
- GPU 路径与 linux-dmabuf：随 G03 在 1.0 之后。
- 完整的 freedesktop 桌面服务（通知、状态通知项、AT-SPI、secret service、IBus）：A10 子项 (iii) 没有采纳，属 1.0 之后，由 ADR 排入。
- 文档内工作进程的界面（内联图像、受限画布）与 Python 单元的运行模型，归 C13、U11（B52）。

## 参考文献

**共用（多个代码引用）**

- freedesktop.org（wayland.xml，经 wayland.app 呈现），Wayland 核心协议：`wl_shm`、`wl_keyboard.keymap`、`wl_keyboard` 的 repeated 状态与 `repeat_info`、`wl_surface.commit`、`wl_surface.frame`、`wl_data_device.selection`、`wl_buffer.release`，2026，<https://wayland.app/protocols/wayland>（已核对）。
- wayland.app，“Wayland Explorer”的协议分类，2026，<https://wayland.app/protocols/>（2026-11-08 读，已核对）。
- The Cargo Team，“The Cargo Book”（Specifying Dependencies、Workspaces、`cargo publish`、Publishing on crates.io、SemVer Compatibility），2026，<https://doc.rust-lang.org/cargo/>（已核对）。
- Fuchsia，“RFC-0220: The Future of In-Tree Products”，日期未显示，<https://fuchsia.googlesource.com/fuchsia/+/HEAD/docs/contribute/governance/rfcs/0220_the_future_of_in_tree_products.md>（已核对）。
- Ilya Chugin（X512）；Phoronix，Haiku 的 Wayland 兼容层；“Haiku R1 Beta 4 Released”，2022，<https://discuss.haiku-os.org/t/my-progress-in-wayland-compatibility-layer/12373>（检索摘要）。
- Google，“Linux on ChromeOS glossary”（Sommelier、Xwayland），2026，<https://chromeos.dev/en/linux/linux-on-chromeos-glossary>（检索摘要）；ChromiumOS 文档，“Running Custom Containers Under Chrome OS”，<https://chromium.googlesource.com/chromiumos/docs/+/master/containers_and_vms.md>（检索摘要）。
- Qubes OS Project，“GUI virtualization”（开发者文档，R4.3），2026，<https://doc.qubes-os.org/en/r4.3/developer/system/gui.html>（已核对）。

**J01 SDK 门面与契约清单**

- iced-rs，iced 的 `Cargo.toml`（master），2026，<https://raw.githubusercontent.com/iced-rs/iced/master/Cargo.toml>（已核对）；Linebender，xilem 的 `Cargo.toml`，2026，<https://raw.githubusercontent.com/linebender/xilem/main/Cargo.toml>（已核对）。
- SixtyFPS GmbH（Slint），slint 的 `Cargo.toml` 与 `internal/core/Cargo.toml`，2026，<https://raw.githubusercontent.com/slint-ui/slint/master/Cargo.toml>（已核对）。
- Flutter 团队，“Custom Flutter Engine Embedders”，2026 读，<https://github.com/flutter/flutter/blob/main/docs/engine/Custom-Flutter-Engine-Embedders.md>（已核对）。
- Anna-Chiara Bellini, Nick Butcher，“Jetpack Compose is now 1.0”（Android Developers Blog），2021，<https://android-developers.googleblog.com/2021/07/jetpack-compose-announcement.html>（检索摘要）。
- pop-os，libcosmic README，2026 读，<https://github.com/pop-os/libcosmic>（已核对）；pop-os，cosmic-comp PR #2154 “Iced rebase”，2026，<https://github.com/pop-os/cosmic-comp/pull/2154>（检索摘要）。
- Texas Instruments；Inspired-Lua，“TI-Nspire Lua Scripting API Reference Guide”，2011–2016，<https://education.ti.com/html/webhelp/EG_TINspireLUA/EN/content/libraries/platformlib/window/invalidate.htm>（检索摘要）。
- Fuchsia，“RFC-0162: Flatland API”，2021，<https://fuchsia.dev/docs/contribute/governance/rfcs/0162_flatland>（已核对）；“RFC-0166: One UI Stack”，2022，<https://fuchsia.dev/docs/contribute/governance/rfcs/0166_ui_stack>（已核对）；“RFC-0189: Window Management”，日期未显示，<https://fuchsia.googlesource.com/fuchsia/+/HEAD/docs/contribute/governance/rfcs/0189_window_management.md>（已核对前 10 万字）。

**J02 发布与分层稳定承诺**

- The Rust Release Team，“Announcing Rust 1.90.0”，2025，<https://blog.rust-lang.org/2025/09/18/Rust-1.90.0/>（已核对：`cargo publish --workspace`）。
- Rust 项目；crates.io team（Tobias Bieniek），“RFC 3463 crates.io policy update”与“crates.io development update”（2025-07-11，Trusted Publishing），2023–2025，<https://rust-lang.github.io/rfcs/3463-crates-io-policy-update.html>、<https://blog.rust-lang.org/2025/07/11/crates-io-development-update-2025-07>（已核对；RFC 是否已采纳未核实）。
- release-plz；crate-ci，release-plz 配置与 cargo-release 参考，2026，<https://release-plz.dev/docs/config>（已核对）。
- Smithay，wayland-rs 的 `Cargo.toml` 与各包信息，2026，<https://raw.githubusercontent.com/Smithay/wayland-rs/master/Cargo.toml>（已核对）。
- KDE，“Frameworks/Policies”与发布公告，2014–2026，<https://community.kde.org/Frameworks/Policies>（已核对；发布节奏的具体频率为部分核对）。
- The Slint Team，“Slint 1.0: The Next-Generation Native GUI Toolkit Matures”，2023，<https://slint.dev/blog/announcing-slint-1.0>（已核对）。
- crates.io，`kosmo`、`kosmo-sdk` 的查询返回 404，2026-11-08，<https://crates.io/api/v1/crates/kosmo>（已核对；读数会变）。
- 另见共用的 Cargo Book。

**J03 模板工程、开发文档与开发工具**

- egui 贡献者，egui CHANGELOG（0.34.0、0.35.0 节），2026，<https://raw.githubusercontent.com/emilk/egui/main/CHANGELOG.md>（已核对）；`egui_kittest` 文档（0.37），<https://docs.rs/egui_kittest/latest/egui_kittest/>（已核对）。
- iced-rs，iced 0.14.0 发布说明，2025，<https://github.com/iced-rs/iced/releases/tag/0.14.0>（已核对）。
- GTK 团队，“An accessibility update”，2025，<https://blog.gtk.org/2025/05/12/an-accessibility-update/>（检索摘要；GTK Inspector 的说法据此）。
- DioxusLabs，“Hot-Reloading Reference”与 subsecond（0.7），<https://dioxuslabs.com/learn/0.7/essentials/ui/hotreload>（检索摘要）。
- Slint，slint README，2026 读，<https://github.com/slint-ui/slint>（已核对）；Makepad，Makepad 仓库，2025，<https://github.com/makepad/makepad>（检索摘要）。
- 另见 J01 的 libcosmic README。

**J04 协议接口描述与绑定生成**

- AccessKit，AccessKit README（C API 由 cbindgen 生成头文件），2026 读，<https://github.com/AccessKit/accesskit>（已核对）。
- wayland-rs，wayland-backend 与 wayland-client 的后端说明，2026，<https://docs.rs/wayland-backend>（检索摘要）。
- Slint README（见 J03，C++ API）。
- Wayland 的 XML 描述与 wayland-scanner、Fuchsia 的 FIDL、Genode 的 session RPC：研究凭通行资料列出，未核对，未记 URL。

**J05 Go 绑定**

- go-wayland 一类的纯 Go Wayland 客户端、Fuchsia 的 Go FIDL 绑定：研究凭通行资料列出，未核对，未记 URL。

**J06 工具包原生后端**

- The Qt Company，“Qt Platform Abstraction”（Qt 6），2026，<https://doc.qt.io/qt-6/qpa.html>（已核对：QPA 是 Qt 的主要平台抽象层，插件清单；QPA 类没有源码与二进制兼容保证）。
- Genode Labs，“Genode OS Framework release 24.08”，2024，<https://genode.org/news/genode-os-framework-release-24.08>（已核对）；“Genode OS release 26.05”，2026，<https://genode-labs.com/news/2026-05-29>（检索摘要）；Genode 邮件列表“Qt port based on QPA”，2012，<https://lists.genode.org/pipermail/users/2012-July/000851.html>（检索摘要）。
- libsdl.org，“SDL_HINT_VIDEO_DRIVER”（SDL3），2026，<https://wiki.libsdl.org/SDL3/SDL_HINT_VIDEO_DRIVER>（检索摘要）。
- rust-windowing，winit FEATURES.md（Redox 的 Orbital 后端），2025，<https://sources.debian.org/src/rust-winit/0.30.9-3/FEATURES.md>（检索摘要）；`winit-core` 0.31.0-beta.4 文档与 winit issue #3433，2024–2026，<https://docs.rs/winit-core/0.31.0-beta.4/winit_core/>、<https://github.com/rust-windowing/winit/issues/3433>（文档已核对，issue 为检索摘要）；softbuffer README，2026 读，<https://github.com/rust-windowing/softbuffer>（已核对）。
- Redox OS，“This Month in Redox - May 2024”，2024，<https://redox-os.org/news/this-month-240531>（已核对）。

**J07 Wayland 兼容服务**

- Microsoft，WSLg README，<https://github.com/microsoft/wslg>（已核对）。
- Fuchsia，scenic_wayland_dispatcher 源码，2019 前后，<https://fuchsia.googlesource.com/fuchsia/+/a8b1df8/sdk/lib/virtualization/scenic_wayland_dispatcher.cc>（检索摘要，源码较旧）。
- HaikuPorts、Haiku 论坛，wayland_server 包与兼容层的进展帖，2025，<https://depot.haiku-os.org/__multipage/pkg/wayland_server>（检索摘要）。
- Smithay，Smithay README 与 docs.rs 的 backend 模块页，2026，<https://github.com/Smithay/smithay>（已核对）；ArchWiki“COSMIC”与 LWN 的报道，<https://wiki.archlinux.org/title/COSMIC>、<https://lwn.net/Articles/984771/>（检索摘要，二手：COSMIC 的合成器建在 Smithay 上）。
- freedesktop.org、KDE、Mozilla，Wayland 连接缓冲上限（Wayland MR 188、KWin 的 MR、Mozilla bug 1890074），2024，<https://gitlab.freedesktop.org/wayland/wayland/-/merge_requests/188>（检索摘要）。
- epoll-shim；freedesktop.org，epoll-shim 与 libwayland 的 `event-loop.c`、FreeBSD 移植，2018 起，<https://github.com/jiixyj/epoll-shim>（检索摘要）。
- 另见共用的 Wayland 核心协议、协议分类、RFC-0220、ChromeOS 与 Qubes 的资料。

**J08 X11 桥**

- wayland-protocols，xwayland-shell-v1，2026，<https://wayland.app/protocols/xwayland-shell-v1>（已核对）。
- freedesktop.org，Wayland 文档第 5 章“X11 Application Support”与 xwayland-satellite 手册页，2026，<https://wayland.freedesktop.org/docs/html/ch05.html>（检索摘要）。
- Ivan Molodetskikh（YaLTeR），niri README，2026 读，<https://github.com/YaLTeR/niri>（已核对）。
- Joanna Rutkowska 等，“The Linux Security Circus: On GUI isolation”及相关讨论与 X11 安全扩展的评述，2011 起，<https://theinvisiblethings.blogspot.com/2011/04/>（检索摘要；原文未读）。
- Tcl/Tk 社区，Tk 的 Wayland 问题单与 Tcl wiki 的 Wayland 后端页，2024–2026，<https://wiki.tcl-lang.org/page/GSoC+Idea%3A+Tk+Backend+for+the+Wayland+Display+Protocol>（检索摘要）。
- Matplotlib，“Backends”（用户指南），2026，<https://matplotlib.org/stable/users/explain/figure/backends.html>（已核对）。
- waddlesplash 等，xlibe（在 Haiku API 上实现的 Xlib 兼容层），2026，<https://github.com/waddlesplash/xlibe>（检索摘要）。

**J09 兼容路径的缓冲与渲染**

- Mesa，“LLVMpipe”，2026，<https://docs.mesa3d.org/drivers/llvmpipe.html>（已核对）；Mesa，“V3D”，2026，<https://docs.mesa3d.org/drivers/v3d.html>（检索摘要）。
- GTK Team，“New renderers for GTK”与 `GSK_RENDERER` 的取值，2024，<https://blog.gtk.org/2024/01/28/new-renderers-for-gtk/>（检索摘要）。
- Dave Stevenson、Maxime Ripard 等，“drm/vc4: Add support for BCM2712 / Pi5 display hardware”（补丁系列），2024，<https://patchwork.kernel.org/project/linux-arm-kernel/cover/20241023-drm-vc4-2712-support-v1-0-1cc2d5594907@raspberrypi.com>（检索摘要）。

**J10 兼容的输入与数据传输桥**

- Fcitx，“Using Fcitx 5 on Wayland”，2026，<https://fcitx-im.org/wiki/Using_Fcitx_5_on_Wayland>（检索摘要）。
- 键位表的校验工具（libxkbcommon、kbvm）与 text-input-v3 的条文见 [输入、键位与焦点](k-input-focus.md) 的参考文献。
- 另见共用的 Wayland 核心协议、协议分类与 Qubes 的资料。

**J11 兼容的字体、主题、光标与设置**

- fontconfig，fonts.conf 与 fc-cache 手册页，2026，<https://man.archlinux.org/man/fc-cache.1.html>（检索摘要）。
- xdg-desktop-portal，“org.freedesktop.portal.Settings”，2026，<https://flatpak.github.io/xdg-desktop-portal/docs/doc-org.freedesktop.portal.Settings.html>（已核对）。
- Flatpak 运行时的字体安排：未核实细节，未记 URL。

**J12 D-Bus 与 portal**

- xdg-desktop-portal，“org.freedesktop.portal.FileChooser”，2026，<https://flatpak.github.io/xdg-desktop-portal/docs/doc-org.freedesktop.portal.FileChooser.html>（已核对）。
- xdg-desktop-portal，“org.freedesktop.portal.ScreenCast”，2026，<https://flatpak.github.io/xdg-desktop-portal/docs/doc-org.freedesktop.portal.ScreenCast.html>（已核对）。
- wayland-protocols，ext-image-copy-capture-v1，2026，<https://wayland.app/protocols/ext-image-copy-capture-v1>（已核对）。
- GTK、发行版问题单，GTK 4 的无障碍总线与 `GTK_A11Y=none`，2020 起，<https://blog.gtk.org/2020/10/21/accessibility-in-gtk-4/>（检索摘要）。
- 另见 J11 的 Settings。

**J13 兼容应用组的进程、命名空间与生命周期**

- GTK Team，“Using GTK with Wayland”（GTK 4；`WAYLAND_DISPLAY` 与 `XDG_RUNTIME_DIR` 的用途），2026，<https://docs.gtk.org/gtk4/wayland.html>（已核对）。
- wayland-protocols，security-context-v1，2026，<https://wayland.app/protocols/security-context-v1>（检索摘要）。
- 另见共用的 ChromeOS 与 Qubes 的资料与 J07 的 WSLg README。

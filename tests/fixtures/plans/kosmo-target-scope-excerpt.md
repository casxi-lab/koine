# kosmo 目标全集

整理日期：2026-11-09（America/Los_Angeles）。本文定义 kosmo 的目标范围：0.1–1.0 各版本交付什么、依赖什么、怎样过门，以及 1.0 之后按使用加深的部分。kosmo 是 krepi 系统的桌面环境与桌面应用的 GUI 开发框架，承接 Linux 中显示协议与显示服务器、GUI 工具包与开发框架、桌面环境三层项目的功能：显示协议与显示服务器、框架与 SDK、桌面环境与系统界面、核心第一方应用，以及 Linux 桌面程序的显示兼容；krepi 保留内核、显示与输入驱动和设备授权、共享缓冲与 IPC，以及文档、Job、语言运行时、存储与使用限制的执行等非显示服务；数学界面是框架上的组件或建在框架上的第一方应用。依据是 [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md) 与其中记录的负责人决定（版本结构、0.1 的重新实例化，A 组 13 题与 B 组 74 条的回答），以及 [ADR-0030](../docs/decisions/0030-kosmo-project.md) 中没有被 ADR-0033 修订的立项决定；显示栈的四条已定输入以 [随 kosmo 显示栈定位的计划变更](krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)（casxi-build PR #263，下称 PR #263）为准。OD-U03（0.2 起的版本划分）由 ADR-0033 结案。

## 代码目录

13 个域共 197 个代码；“落点”列出代码所在的版本，落在多个版本的是拆分的代码，各部分见 [拆分的代码](#拆分的代码)。每个代码链接到研究文档中同名的一节（标题为“代码 名称”）。工作区、层次与依赖方向见 [kosmo 交付计划](kosmo.md)；研究文档的共同读法见 [共用约定](../docs/research/kosmo-target-foundations.md)。

### S 显示协议与显示服务器

S01–S18，共 18 个。范围：kosmo 原生显示协议；显示服务器的可信核心（会话与身份、缓冲与 surface、视图树、可信标示、剪贴板中介、截屏授权）、非可信部分（合成、帧调度、输出、恢复）与策略外壳模块；GUI 威胁模型。主要工作区：`display/`。研究文档：[s-display-server.md](../docs/research/kosmo-target/s-display-server.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [S01](../docs/research/kosmo-target/s-display-server.md#s01-显示协议-v0-与-wayland-对照表) | 显示协议 v0 与 Wayland 对照表 | 0.1、0.4、0.8、1.0 |
| [S02](../docs/research/kosmo-target/s-display-server.md#s02-服务器进程结构与可信核心分界) | 服务器进程结构与可信核心分界 | 0.1 |
| [S03](../docs/research/kosmo-target/s-display-server.md#s03-会话身份与角色授予) | 会话、身份与角色授予 | 0.1、0.4 |
| [S04](../docs/research/kosmo-target/s-display-server.md#s04-surface-与缓冲生命周期) | surface 与缓冲生命周期 | 0.1、0.4、0.5 |
| [S05](../docs/research/kosmo-target/s-display-server.md#s05-视图树栈序与遮挡规则) | 视图树、栈序与遮挡规则 | 0.1、0.5 |
| [S06](../docs/research/kosmo-target/s-display-server.md#s06-跨进程嵌入插槽) | 跨进程嵌入插槽 | 0.2、0.7 |
| [S07](../docs/research/kosmo-target/s-display-server.md#s07-合成与损伤区域) | 合成与损伤区域 | 0.1、0.4、0.5 |
| [S08](../docs/research/kosmo-target/s-display-server.md#s08-帧调度与同步来源) | 帧调度与同步来源 | 0.2、0.4、0.5 |
| [S09](../docs/research/kosmo-target/s-display-server.md#s09-呈现反馈与服务器追踪点) | 呈现反馈与服务器追踪点 | 0.2、0.4、0.5 |
| [S10](../docs/research/kosmo-target/s-display-server.md#s10-输出管理与面板电源) | 输出管理与面板电源 | 0.2、0.4、0.5 |
| [S11](../docs/research/kosmo-target/s-display-server.md#s11-光标) | 光标 | 0.8 |
| [S12](../docs/research/kosmo-target/s-display-server.md#s12-截屏与录屏授权) | 截屏与录屏授权 | 0.2、0.5、0.8 |
| [S13](../docs/research/kosmo-target/s-display-server.md#s13-剪贴板与拖放中介) | 剪贴板与拖放中介 | 0.2、0.4、0.5、0.8、1.0 之后 |
| [S14](../docs/research/kosmo-target/s-display-server.md#s14-服务器崩溃重启与客户端恢复) | 服务器崩溃、重启与客户端恢复 | 0.2、0.4、0.8 |
| [S15](../docs/research/kosmo-target/s-display-server.md#s15-可信标示区与可信路径) | 可信标示区与可信路径 | 0.2、0.5 |
| [S16](../docs/research/kosmo-target/s-display-server.md#s16-外壳特权协议与窗口策略模块) | 外壳特权协议与窗口策略模块 | 0.1、0.2 |
| [S17](../docs/research/kosmo-target/s-display-server.md#s17-内存核算每客户端配额与负载下的公平) | 内存核算、每客户端配额与负载下的公平 | 0.2、0.4、0.5 |
| [S18](../docs/research/kosmo-target/s-display-server.md#s18-gui-威胁模型与可信基清单) | GUI 威胁模型与可信基清单 | 0.2 |

### K 输入、键位与焦点

K01–K10，共 10 个。范围：从驱动交出的事件到“一个命令或一段文字送到焦点目标”为止：事件形态、键位表与多层键、重复与长按、服务器一级的焦点路由与代次、全局键与停止键、框架一级的事件传播与焦点、键到命令的绑定、文本输入与输入法、指点与触摸。主要工作区：`display/`（服务器一半）、`framework/`（客户端一半）。研究文档：[k-input-focus.md](../docs/research/kosmo-target/k-input-focus.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [K01](../docs/research/kosmo-target/k-input-focus.md#k01-输入事件形态与事件记录) | 输入事件形态与事件记录 | 0.1、0.4 |
| [K02](../docs/research/kosmo-target/k-input-focus.md#k02-键位表多层键与组合) | 键位表、多层键与组合 | 0.1、0.4、0.5 |
| [K03](../docs/research/kosmo-target/k-input-focus.md#k03-按键重复长按与去抖) | 按键重复、长按与去抖 | 0.1、0.4 |
| [K04](../docs/research/kosmo-target/k-input-focus.md#k04-焦点路由与焦点代次服务器一级) | 焦点路由与焦点代次（服务器一级） | 0.1、0.4、0.5 |
| [K05](../docs/research/kosmo-target/k-input-focus.md#k05-全局键与停止键的路径) | 全局键与停止键的路径 | 0.1、0.4、0.5 |
| [K06](../docs/research/kosmo-target/k-input-focus.md#k06-应用内焦点两级焦点与导航) | 应用内焦点、两级焦点与导航 | 0.1、0.2 |
| [K07](../docs/research/kosmo-target/k-input-focus.md#k07-事件传播与命中测试框架一级) | 事件传播与命中测试（框架一级） | 0.1 |
| [K08](../docs/research/kosmo-target/k-input-focus.md#k08-逻辑键到命令的绑定) | 逻辑键到命令的绑定 | 0.1、0.2、0.5 |
| [K09](../docs/research/kosmo-target/k-input-focus.md#k09-文本输入与输入法) | 文本输入与输入法 | 0.2、0.5、1.0 之后 |
| [K10](../docs/research/kosmo-target/k-input-focus.md#k10-指点与触摸) | 指点与触摸 | 0.2、0.8、1.0 之后 |

## 拆分的代码

100 个代码跨版本交付，各部分的落点如下。版本计划指向其中一部分时写部分名；部分在实例化时可以细分，不能合并到别的版本，改落点按 [从全集到版本计划](#从全集到版本计划) 第 5 条办理。0.1 的部分由 `kosmo/0.1/F00`–`kosmo/0.1/F09` 实例化（见 [0.1 阶段计划](kosmo-0.1.md)）。

| 代码 | 名称 | 各部分的落点 |
| --- | --- | --- |
| S01 | 显示协议 v0 与 Wayland 对照表 | 0.1：路线与对象模型的决定、v0 规格、编解码与对照表初版（暂定）；0.4：v0 冻结与 krepi 传输；0.8：兼容对照表；1.0：v1 冻结 |
| S03 | 会话、身份与角色授予 | 0.1：主机上的模拟身份；0.4：krepi 认证端点 |
| S04 | surface 与缓冲生命周期 | 0.1：状态机、主机缓冲与封存；0.4：krepi 共享缓冲、撤权与租约；0.5：A2 |
| S05 | 视图树、栈序与遮挡规则 | 0.1：全部机制；0.5：A2 |
| S06 | 跨进程嵌入插槽 | 0.2：协议预留；0.7：跨进程嵌入，条件是一页多应用的组合方式改为单进程宿主或宿主嵌套视口 |
| S07 | 合成与损伤区域 | 0.1：软件合成与格式转换；0.4：Pi 5 实测；0.5：产品屏格式与局部更新 |
| S08 | 帧调度与同步来源 | 0.2：仿真；0.4：开发显示的同步来源；0.5：产品屏 |
| S09 | 呈现反馈与服务器追踪点 | 0.2：协议与仿真；0.4：QEMU、Pi 5 与 HIL；0.5：满载尾延迟 |

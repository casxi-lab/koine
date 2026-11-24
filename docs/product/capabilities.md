---
kind: product
projects: [krepi, kalyx, kosmo, kyto, kamp, krino, kyklo]
---

# 最终产品目标与 TI-Nspire 功能对照

- 确认日期：2026-10-08。
- 依据：用户要求探索 TI-Nspire 未被先前明确列出的功能，并纳入 casxi 最终目标。
- 参考对象：TI-Nspire CX II CAS 手持设备及官方配套生态；手持、桌面、教师工具和外设能力分别注明。TI 参考事实中的“桌面”指 TI 的电脑软件；casxi 自身的“桌面环境”“桌面应用”（如 CAP-22）指设备上的 GUI 环境与其中的应用，电脑一侧写“电脑端”（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）。
- 本文件定义目标，不是实现成绩单。当前执行状态见 [进度总览](../../progress/README.md)；需求与设计不构成应用完成。

## 产品定位与覆盖规则

最终产品是 Rust 裸机上的便携数学、科学计算与编程工作台，具备复合文档、多应用联动和扩展能力，并加入独立的形式化证明工具。用户已再次明确 Python 与形式化本地编译/运行/检查是必需功能；待选的是引擎和支持范围，不是是否交付。底层实现按 [krepi 交付计划](../../plans/krepi.md) 推进。

CAP 编号用于稳定引用产品能力，不是 Git 仓库、Linear Project 或 Milestone。下面所有能力域均进入长期目标；“后期生态”表示交付顺序及外部依赖，不表示从目标中删除。每类开始实施时还需定义算法范围、支持格式、性能预算和验收算例，不能以一个简单示例宣称整个类别完成。

本轮覆盖主要功能域和使用流程，不声称已逐条审计 TI 函数目录的每一个命令。参考的是能力与体验；TI-Basic/Lua 语言兼容、`.tns` 文件互通、TI/Vernier 专有协议兼容分别保留为待决的兼容性工程，不能与本机实现等价能力混为一谈。固件版本、地区型号和外设组合的差异需在相应工作开始时重新核对。

## 内核可信性工程目标

内核形式化是支撑所有产品能力的主要工程目标，按 [形式化契约](../architecture/kernel-formal-verification.md) 建立实际 Rust、对象/权限/资源、并发和机器层的逐步对应。它不增加一个面向用户的 CAP，也不替代 CAP-21 的本地证明工具能力；产品可用、平台测试与内核已证明范围分别验收。

## 数学与科学应用

| ID / 能力 | casxi 最终目标 | 验收落点与归属 |
| --- | --- | --- |
| CAP-01 科学计算与 CAS | 精确/近似、实数/复数、三角/指数/对数、代数化简与方程组、微积分、求和/级数、阶乘/组合及整数数论工具、声明范围内的符号微分方程；角度、进制和显示模式明确 | cas 的算法与域/分支/精度测试；ui 的数学输入与结果展示。不能承诺任意方程或积分都有闭式解 |
| CAP-02 线性代数与复数 | 向量/矩阵、线性方程组、行变换、逆/行列式、特征值/特征向量、坐标表示 | cas/数值组件与矩阵编辑器；奇异、病态、复数及近似误差分别验收 |
| CAP-03 单位与常数 | 带量纲数值、单位换算、自定义单位、物理常数库、科学/工程显示 | cas 的量纲与数值模型；不兼容量纲和仿射温度换算测试；常数来源/版本单独固定，不照抄旧 TI 常数数值 |
| CAP-04 高级图形 | 普通函数、参数、极坐标、数列、关系/不等式、圆锥曲线；零点/交点/极值/积分分析；3D 曲面/参数曲面及 ODE 方向场/相图 | cas 的可靠采样与数值内核；绘图组件与 ui 只承担交互与渲染；每种模式单独算例，间断处理、采样误差、取消和预算；数值 ODE 与符号解分开 |
| CAP-05 动态几何 | 点线圆/多边形、几何构造、依赖约束、测量、变换、轨迹及动画 | cas 的精确几何内核；几何独立组件只承担构造交互与渲染；拖动保持构造关系，退化情况可诊断。几何观察不等于形式化证明 |
| CAP-06 列表与电子表格 | 命名数据列、单元格/整列公式、引用和重算、数据捕获、表格与图形共享数据 | 表格组件、文档/数据服务及 ui；修改后有界重算，循环依赖报错，缺失值/数据类型规则明确 |
| CAP-07 概率与统计 | 单/双变量统计、随机抽样、分布 PDF/PMF/CDF/逆分布、回归/残差、置信区间、假设检验和方差分析；散点、直方、箱线及概率图 | cas 的统计内核；统计组件与数据视图只承担交互与显示；尾部精度、退化数据、适用条件、随机种子与结果重现分别验收 |
| CAP-08 金融计算 | 资金时间价值求解、摊还表、现金流 NPV/IRR、名义/有效利率换算和日期间隔 | cas 的金融数学内核（利率、日计数）；金融应用只承担交互与显示；现金流符号、期初/期末、频次、收敛/多解边界及可复核样例 |

参考：矩阵/统计和图型见 [TI CAS 产品功能][ti-cas]；计算设置见 [手持文档设置][ti-settings]；单位常数见 [官方常数表][ti-constants]；金融范围见 [Finance Solver][ti-finance]。具体数学/图形/几何分项来源与范围见文末补充资料。

## 文档、交互与编程工作台

| ID / 能力 | casxi 最终目标 | 验收落点与归属 |
| --- | --- | --- |
| CAP-09 复合文档与分屏 | 文档 → 问题/工作区 → 页面 → 应用区域；页面排序/复制与多视图布局 | system 文档模型、ui 布局；最终支持一页多应用，首版全屏是阶段选择。保存重开恢复源内容、布局和作用域 |
| CAP-10 动态联动 | 同一问题内共享变量/函数/数据，公式、图像、表格、测量、笔记及滑杆相互更新 | 有向依赖、版本化事务、失效传播、来源与撤销；问题之间默认隔离，跨问题通过显式导入或库引用 |
| CAP-11 Notes 与科学排版 | 文本、可计算数学框、批注、图片、化学式排版，以及从选中表达式直接打开图形页 | ui 编辑与文档服务；数学框可重算/停用，化学框属于排版，不自动承诺配平或化学求解 |
| CAP-12 快速计算与发现 | 独立 Scratchpad、计算/绘图切换、历史及子表达式复用、撤销、公式模板、函数目录/参数帮助、上下文菜单与设置 | ui（kosmo 的外壳与 Scratchpad）；Scratchpad 的计算与图形共享临时上下文但不污染文档，可显式保存为文档 |
| CAP-13 编程与用户库 | 完整 CPython 生态，包括标准库、虚拟环境、包安装与 C/C++ 扩展；Python 编辑/执行/交互终端、用户函数、程序、可复用库和文档级调用；可扩展其他语言 | 语言运行时与 SDK；库版本、命名空间、依赖、导入权限、取消与资源上限。TI-Basic 是参考能力，具体语言兼容另定 |
| CAP-14 交互小组件 | 可复用的滑杆、画布、交互实验/仿真页面；脚本读取获准的文档变量并接收事件 | 小组件/脚本适配与 ui；安装/登记、能力授权、绘制预算、保存和恢复。Lua 是参考路线，具体语言选型另定 |

[TI 手持文档][ti-docs] 支持问题、页面和多个应用区域；[Scratchpad 变量][ti-scratch-vars] 明确与文档隔离。[Notes 数学框][ti-notes-math] 和 [从 Notes/Calculator 绘图][ti-notes-graph] 展示了跨视图流程；[Chem Box][ti-chem] 明确仅处理排版，不求值或配平。[用户库][ti-libraries] 提供复用参考。

## 外设、电脑与学习生态

| ID / 能力 | casxi 最终目标 | 依赖与验收落点 |
| --- | --- | --- |
| CAP-15 实验数据采集 | 传感器发现、采样/触发、校准、单位与时间戳、实时曲线、拟合分析、数据保存/回放 | 后期 hardware/system/采集应用；模拟数据源与真实器件分开验证，采样丢失、断连和缓冲溢出显式报告 |
| CAP-16 外设控制与实验编程 | 通过脚本驱动受控 I/O 或扩展控制器，制作数学/科学交互实验 | 后期硬件扩展与 SDK；逐设备定义电气、权限、时序和停止后行为，不假设兼容所有 TI 生态器件 |
| CAP-17 电脑伴侣与交换 | 电脑编辑/预览同类文档，传输文档/源码/库/数据，截图、打印或报告导出，备份与恢复 | 后期 companion/system；双端格式版本、断连/中断恢复、输入校验及往返一致性；具体连接方式待设计 |
| CAP-18 设备管理 | 文件组织、容量管理、电量与充电状态、背光/自动休眠、受控关机、系统升级/恢复 | system/hardware/mechanical；设备管理界面在 ui（kosmo）；断电、低电量、升级中断和恢复分别以真机证据验收；TI 的续航数值不作为 casxi 指标 |
| CAP-19 受限使用模式 | 可见的功能限制配置，例如关闭 CAS、程序执行或对已有文档的访问，并可核对进入/退出状态 | system 的权限/会话策略；ui（kosmo）的受限模式界面与可信标示（kosmo 显示服务器的可信核心）；所有入口一致执行限制，退出恢复正常使用。只是产品能力，不代表自制设备取得任何考试认可 |
| CAP-20 学习活动与问答 | 可分发的交互文档、问题/作答/自检、解题记录；后期电脑端编写活动、分发/回收与课堂展示 | 本地答题与自检先行，教师端和多人连接后期；区分作者权限、参考答案、评分规则和正式证明。课堂传输依赖另行设计 |

这些能力参照 TI 配套生态，但不把桌面教师软件、课堂网络或外置传感器的功能误写成手持设备单独即可完成。对应官方来源和设备边界在补充资料中记录。

## TI 参考事实中需要保留的边界

- TI 的 [普通变量链接规则][ti-vars] 以同一 Problem 为边界，不是整份文档共用一个变量池。casxi 将其对应为显式的计算作用域；库公开/私有可见性与系统访问权限分开设计。
- TI 的 [Lua 编辑器][ti-lua] 属于电脑创作工具，含脚本的文档可在 CX II 手持运行，手持不能通过该官方工具查看/编辑脚本。casxi 的小组件能力不自动代表兼容 TI Lua API。
- [Widgets][ti-widgets] 是可复用文档内容，也可以含脚本；TI 插入时使用其第一页。casxi 不照搬这个限制，但区分内容模板、脚本组件与原生应用。
- 手持可以使用文档内已有图片，TI 的 [手持图片说明][ti-images] 将外部图片的新增放在电脑工作流。casxi 的目标是资源包可往返，手持直接导入哪些格式另行定义。
- TI Notes 的 [Proof 模板][ti-notes-templates] 是陈述/理由排版，不是机器校验证明。casxi 的形式化检查状态独立显示。
- [Question 作者工具][ti-question-author] 在教师软件；[手持作答与自检][ti-question-answer] 是学生侧能力。[课堂软件][ti-teacher] 的多人管理还涉及电脑和连接设备，三者分开验收。
- [CX II Connect][ti-connect] 是文件传输/截图/系统维护伴侣；[CAS Student Software][ti-desktop] 才包含完整电脑数学工作环境。casxi 同样区分传输工具与文档编辑器。
- [DataQuest 兼容表][ti-data] 按设备及连接方式列能力；不能把某一手持/传感器组合的通过推广到所有桌面或无线组合。具体品牌兼容在实际选型后核对。


## casxi 自身的扩展目标

- **CAP-21 形式化工作台**：源码编辑、目标/诊断、解析展开、证明对象检查、程序编译和运行分别接入。保存 checker、逻辑、公理/假设、库版本及资源结果；这是用户额外要求，不是 TI-Nspire 标配功能。具体系统保持待定。
- **CAP-22 开放应用平台**：有版本的 syscall/SDK/服务协议、EL0/MMU/抢占、权限与配额、统一文档和 GUI 集成；必需提供 Rust `std`、C/C++ 与 Go 标准库及配套用户态工具链，使 UI/CAS 可使用 `std`。完整 POSIX/GNU 扩展、Linux syscall/二进制兼容、通用 shell、动态链接器/共享库/`dlopen` 插件、完整网络/TLS 库和桌面应用框架均为最终必需能力，支持 Lean/Lake 与其他桌面应用开发。桌面应用框架与框架 SDK 由 kosmo 交付，第一方与第三方的原生桌面应用建在其上；Linux 桌面程序的显示兼容由 kosmo 的 Wayland 兼容服务提供（X11 程序经 rootless Xwayland）；Qt、GTK 等成熟工具包不作原生移植目标，其程序经 Linux 兼容以未修改的二进制运行（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md) 修订 ADR-0007 决策 5 的读法）。最小闭环先走静态程序/源码移植，完整环境按 System 计划分别验收；版本和实现待选不等于目标可选，首版整机不关闭未完成项。详见 [ADR-0007](../decisions/0007-userspace-standard-libraries.md)、[应用平台设计](../architecture/application-platform.md) 与 [标准库支持](../architecture/standard-library-support.md)。

- **CAP-23 多核与并行计算**：充分利用 BCM2712 的全部 CPU 核心（开发板 Raspberry Pi 5 与 CM5，整机 CM5，见 [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)）是必需目标；交付 SMP 调度/同步/内存回收、多个计算作业同时执行，以及适用计算的任务拆分。计算满载时保留 GUI/输入/停止预算，以同负载 1/2/4 核的耗时、吞吐、正确性与交互尾延迟验收。单核是阶段基线，具体算法并行度与引擎支持范围单独声明。见 [ADR-0006](../decisions/0006-required-multicore-parallelism.md)。

## 设计入口

作用域、类型化值、依赖重算、布局/编辑、流式数据、跨设备更新和权限策略由 [应用平台设计](../architecture/application-platform.md) 统一定义；跨仓责任见 [接口清单](../architecture/interfaces.md)。这些是 Casxi 的设计选择，不描述 TI 内部实现。


## 完成判定

交付顺序与组件启动条件统一见 [跨项目路线图](../../plans/roadmap.md)；CAP 保持长期目标编号。首版整机、局部功能或某一组件通过，均不能关闭尚未完成的最终能力。

每个 CAP 的交付记录至少包含：已实现子范围、支持格式/算法/设备、可重现样例、正反向与资源测试、已知限制、主机/模拟/真机结果，以及文档保存重开或跨应用流程。矩阵作为最终目标保留，部分交付必须明确标注剩余范围。

四条代表性整机验收流程：

1. **交互数学文档**：定义参数和函数 → 图形/表格/Notes 同步 → 调整滑杆 → 撤销 → 保存重开；另一问题和 Scratchpad 不受污染。
2. **几何探索**：构造三角形及依赖对象 → 拖动顶点 → 测量/轨迹更新 → 退化位置报错 → 恢复后继续编辑。
3. **科学实验**：传感器采集 → 带单位数据列 → 拟合/残差/图形 → Notes 说明 → 电脑导出；断连/丢样保留质量标记。
4. **编程与证明**：在文档运行 Python 或证明作业 → 查看有版本诊断 → 超限时停止 → GUI 可继续编辑 → 保存源内容及明确的结果状态。

## 官方参考资料

以下资料于 2026-10-08 核对，仅用作能力证据；旧文档中的数值、版本限制和当前外设兼容性不能直接作为 casxi 实现参数。

| 能力引用 | 官方分项证据与范围 |
| --- | --- |
| CAP-01 | [积分](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/25050)、[极限](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/27970)、[Taylor](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/31911)、[符号 ODE](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/29650)、[排列组合](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/29710)；TI deSolve 说明限定一/二阶，不是任意微分方程 |
| CAP-02 | [复数极坐标](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/32371)、[矩阵 LU](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/30931)；手持与电脑功能参考 |
| CAP-03 | [CAS 单位运算](https://education.ti.com/html/webhelp/nspire/3.2/SS/TI-NspireStudentSoftwareHelp_EN/Content/Calculator/CA_CAS__Working_with_Measurement_Units.htm)、[单位类别](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_calculator/ca_convcategoriesunits.HTML)；常数表只参考能力，不复用旧数值 |
| CAP-04 | [Graphs](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_graphs/m_graphs.HTML)、[ODE 数值绘图](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_graphs/gra_graphing_differential_equations.HTML)、[3D](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_graphs3d/m_graphs3d.HTML)；数值轨迹与符号解分开 |
| CAP-05 | [构造与轨迹](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_geometry/geo_exploring_construction_tools.HTML)、[测量](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_geometry/geo_measuring_objects.HTML)、[变换](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_geometry/geo_transforming_objects.HTML) |
| CAP-06/07 | [表格](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_listssheet/m_listssheet.HTML)、[统计与回归](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_listssheet/ls_statistical_calculations.HTML)、[分布](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_listssheet/ls_distributions.HTML)、[检验](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_listssheet/ls_stat_tests.HTML)、[置信区间](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_listssheet/ls_confidence_intervals.HTML) |
| CAP-08 | [含手持操作的金融指南](https://education.ti.com/html/webhelp/nspire/4.2/NAVHH/TI-NspireNavigatorHelp_EN_GB/Content/M_Calculator/CA_Financial_Calculations.htm) |
| CAP-09–14 | 本文对应段落的文档、变量、Scratchpad、Notes、Widget、Lua 和 Libraries 资料；[手持分屏操作](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_docshh/wc_working_with_applications.HTML)、[Program Editor](https://education.ti.com/html/eguides/nspire/eg_nspire/en/content/eg_progeditor/m_progeditor/m_progeditor.HTML) 补充编辑/布局工作流 |
| CAP-15/16 | [采集兼容表][ti-data]、[Python 与 STEM 外设](https://education.ti.com/en/products/calculators/graphing-calculators/ti-nspire-cx-ii-cx-ii-cas/programming-in-python)；外设为单独依赖 |
| CAP-17/18 | [Connect][ti-connect]、[桌面数学软件][ti-desktop]、[CX II 手持指南](https://education.ti.com/download/en/ed-tech/8CBC7A5F94D447B39E7C8C7F8178DB28/8E397FE4BC834CB988CD75EB8B2F7402/TI-Nspire_CXII-HH_Guidebook_EN.pdf)；文件连接不等于全功能桌面编辑 |
| CAP-19 | [Press-to-Test 官方说明](https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/product-usage/22151)；本轮研究功能限制机制，不作考试政策或资格结论 |
| CAP-20 | [教师创作][ti-question-author]、[学生工具][ti-question-answer]、[Quick Poll](https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_studentq/sq_responding_to_quick_poll_questions.HTML)、[教师软件][ti-teacher]；创作/离线作答/课堂通信分别跟踪 |

[ti-cas]: https://education.ti.com/en/products/calculators/graphing-calculators/ti-nspire-cx-ii-cx-ii-cas/ti-nspire-cx-ii-cas
[ti-settings]: https://education.ti.com/html/webhelp/EG_TINspire/EN/content/m_confighh/hc_customizing_document_settings.HTML
[ti-constants]: https://education.ti.com/html/webhelp/EG_TINspire/EN/Subsystems/EG_RefGuide/Content/M_RefGuide/RG_ConstantsValues.HTML
[ti-finance]: https://education.ti.com/html/webhelp/EG_TINspire/EN/content/m_calculator/ca_financial_calculations.HTML
[ti-docs]: https://education.ti.com/html/webhelp/EG_TINspire/EN/content/m_docshh/m_docshh.HTML
[ti-scratch-vars]: https://education.ti.com/html/webhelp/EG_TINspire/EN/content/m_scratchpad/sc_working_with_scratchpad_vars.HTML
[ti-notes-math]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_notes/no_evaluating_and_approximating_math_expressions.HTML
[ti-notes-graph]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_notes/no_contextual_graphing.HTML
[ti-chem]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_notes/no_inserting_chemical_equations.HTML
[ti-libraries]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_libraries/m_libraries.HTML
[ti-vars]: https://education.ti.com/en/customer-support/knowledge-base/ti-nspire-family/general-information/23150
[ti-lua]: https://education.ti.com/html/eguides/nspire/eg_nspire/en/content/eg_lua/m_scripteditor/m_scripteditor.HTML
[ti-widgets]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_widgets/m_widgets.HTML
[ti-images]: https://education.ti.com/html/eguides/nspire/eg_nspire/en/content/m_imageshh/pxh_working_with_images_hh.HTML
[ti-notes-templates]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_notes/no_using_templates.HTML
[ti-question-author]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_teacherq/m_teacherq.HTML
[ti-question-answer]: https://education.ti.com/html/eguides/nspire/EG_Nspire/EN/content/m_studentq/sq_understanding_the_question_toolbar.HTML
[ti-teacher]: https://education.ti.com/en/products/computer-software/ti-nspire-cx-premium-teacher-software
[ti-connect]: https://education.ti.com/en/products/computer-software/ti-nspire-cx-ii-connect
[ti-desktop]: https://education.ti.com/en/products/computer-software/ti-nspire-cx-cas-student-sw
[ti-data]: https://education.ti.com/en/products/data-collection/ti-nspire

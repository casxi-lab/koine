# Linear 历史同步收据

以下是截至 2026-10-08 的原同步记录，按原文保留。名称、状态、数量及“当前”只代表相应回读时点；最新本地登记和待同步范围见 [Linear 对应记录](../linear.md)。本次整理未访问或修改 Linear。

## Linear 对应记录

- 日期：2026-10-07（America/Los_Angeles）
- 最近更新：2026-10-08（America/Los_Angeles）；本页保留初次创建记录，命名同步单独记录。
- 工作区：ErthoAers。
- 初次范围：建立 Calculator Initiative；不建立 Project、Issue、Milestone 或子 Initiative。
- 工作状态：COMPLETE（管理设置：初次建立、命名同步与 system 项目启动登记）；system 实施仍为 IN PROGRESS。
- 验证结果：PASS（名称、状态、描述及关联关系已回读；仅管理设置验收）。

### 创建前核对

已回读当前规划、M00 状态及 Linear Initiative 列表（包含归档范围），hasNextPage=false；未发现 Calculator Initiative。目标状态为 Planned。

### 对应关系

| 字段 | 值 |
| --- | --- |
| Initiative | [casxi](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) |
| 原名称与创建时链接 | [Calculator](https://linear.app/erthoaers/initiative/calculator-de535d74cc4a) |
| 标识 | I-3 |
| UUID | db5ac2e0-08f0-4abe-b9eb-74f277f7e9a7 |
| 状态 | Active（R01 已开始） |
| 负责人 | Haitian Chen |
| 主责团队 | ErthoAers（ERT） |
| 创建时间 | 2026-10-07 23:09:41（America/Los_Angeles） |

### 创建后回读

- Initiative 详情中的名称、摘要、描述、状态与本次提交内容一致；描述中的列表符号经 Linear 正常化。
- Initiative 详情返回 projects=[]、subInitiatives=[]。
- 另按本 Initiative 查询 Projects（包含归档范围），返回 projects=[]、hasNextPage=false。
- 本次仅调用 Initiative 创建操作；没有创建 Project、Issue、Milestone 或子 Initiative。

### 当前事实边界

R00 规划基线已完成；已建立 casxi-build（创建时名为 calculator-build）与 casxi-system。R01 为 IN PROGRESS：主机逻辑与固定 icount QEMU 模拟通过，原时间模式计数倒退 FAILED、根因待查；Raspberry Pi 5 真机仍 NOT RUN（原目标为 Zero 2 WH，变更见本页最新记录）。R02–R06 保持 PLANNED / NOT RUN，其他实现仓库未建立。

### 2026-10-08：casxi 命名同步

- 工作状态：COMPLETE；验证结果：PASS（命名与关联关系回读）。
- 用户选择代号 casxi、主标志 CASΞ、小图标 CΞ；仓库名称统一为 casxi-*。
- 沿用 I-3 与原 UUID 更新名称、摘要和描述；对应关系已登记实际回读的 URL。
- 回读确认名称、摘要及完整描述一致；Linear 对星号的 Markdown 转义按语义核对，状态仍为 Planned，负责人、团队和创建时间保留。
- Initiative 详情返回 projects=[]、subInitiatives=[]；另行查询 Projects（含归档）返回 projects=[]、hasNextPage=false。
- 本次只更新既有 Initiative；没有创建 Project、Issue、Milestone 或子 Initiative。

### 2026-10-08：system 项目开始

按用户“实际开始后再建项目”的规则建立首个 Project，并将 Initiative 从 Planned 更新为 Active。

| 字段 | 值 |
| --- | --- |
| Project 当前显示名 | [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) |
| 创建时显示名 / Git 仓库 | casxi-system / casxi-system |
| 标识 | P-ERT-25 |
| UUID | 4f0b4909-3f83-4c29-9c62-0876be55daaf |
| 状态 | In Progress |
| 关联 Initiative | casxi / I-3 |
| 开始日期 | 2026-10-08 |
| 范围 | M01 裸机基础，先模拟、再上板 |

- 创建前按 casxi 搜索 Projects（含归档），返回空且 hasNextPage=false。
- 创建后回读 Project 的名称、摘要、完整描述、状态和关联均一致；milestones=[]。
- Initiative 回读为 Active，项目列表只有 casxi-system，subInitiatives=[]。
- 另按 Initiative 查询 Projects（含归档），返回 1 项且 hasNextPage=false。
- 验证结果：PASS（管理记录）；未创建其他组件 Project、Issue 或 Milestone。

规则见 [Linear 跟踪规则](../../docs/governance/linear.md)；实际工程状态仍以 [进度总览](../README.md) 为准。

### 2026-10-08：M01-02 运行时同步

- 仓库记录先行：system 提交 `f61ffe0ecd149dbc7e459b28bd4fa990f335ab55`，M01 的限定模拟结果与剩余范围已登记。
- 更新既有 casxi-system Project 与 casxi Initiative 的描述；未创建新 Project、Issue、Milestone 或子 Initiative。
- 摘要保留主机 16/16、固定 icount 对照 20/20、默认配置 3 次启动和 3 次运行时 PASS；原时间模式 FAILED / 根因待查、真机 NOT RUN 分别说明。
- 完整描述逐项回读一致，Markdown 列表/转义按正常化文本核对。Project 保持 In Progress，Initiative 保持 Active。
- Project 的 milestones=[]；Initiative 的 projects 仅 casxi-system，subInitiatives=[]。另按 Initiative 查询含归档项目，仅 1 项且 hasNextPage=false。
- 管理同步验证：PASS；工程 M01 总验收继续 IN PROGRESS / QUALIFIED。

### 2026-10-08：Linear 项目显示名规范化

- 用户明确区分 Git 仓库名与 Linear 项目名。核对 ERT 工作区含归档项目，共 25 项且 hasNextPage=false；既有项目沿用「上层主题 · 功能名称」，例如 `Homelab · Observability`、`Obsidian · Control Plane`。
- 既有 P-ERT-25 显示名由 `casxi-system` 调整为 `casxi · System`；Git 仓库名继续为 `casxi-system`。前文创建/同步条目中的原名作为历史记录保留。
- 沿用原 Project UUID 与实际回读 URL；项目描述、摘要、负责人、In Progress 状态及 casxi 关联回读一致。Initiative 描述中的项目引用与命名规则同步更新，状态仍为 Active。
- Project 的 milestones=[]；Initiative 仅关联 `casxi · System`，subInitiatives=[]；按 Initiative 查询含归档项目为 1 项且 hasNextPage=false。
- 验证结果：PASS；没有新增项目或改变工程验收状态。后续命名规则见 [Linear 跟踪规则](../../docs/governance/linear.md)。

### 2026-10-08：按子项目建立 Milestone

- 用户明确要求 Milestone 按子项目分别管理，不能作为 Initiative 的全局 Milestone。创建前读取 `casxi · System` Project 详情与里程碑列表，均为 milestones=[]；没有待迁移的既有 Milestone。
- 先记录 [System 项目里程碑](../../archive/progress/archive/system.md)，再在同一个 P-ERT-25 下建立下表 5 项。整体路线图改用 R00–R06（旧 M00–M06）；既有执行文件、提交与原始证据编号保留。

| 本项目引用 | Linear 名称 | Milestone UUID |
| --- | --- | --- |
| system/M00 | M00 · QEMU 启动基线 | 9c9520aa-af29-4a4f-8271-a8ae45344877 |
| system/M01 | M01 · 单调时钟与协作循环 | e0e182cc-b8b8-4021-b018-8b1eec834d9a |
| system/M02 | M02 · 中断与异常返回 | f02f6c02-6f76-468b-a1c1-19e1ad89358a |
| system/M03 | M03 · 内存与分配基础 | 97bf381a-d2a2-4c78-a328-29044fee2c37 |
| system/M04 | M04 · Zero 2 WH 板级验证 | 0bc412a8-3863-4bc5-bebb-289bcb347cc0 |

- 回读 Project 详情及该 Project 的完整里程碑列表，均为 5 项，顺序 M00–M04；UUID、名称和完整描述一致。工程状态写入描述：M00 COMPLETE/PASS，M01 COMPLETE/QUALIFIED，M02–M04 PLANNED/NOT RUN。
- 当前未建立 Issues，5 项的自动 progress 均为 0；该统计不作为工程验收状态，也没有为调整百分比虚构任务。
- Project 的摘要/描述已按系统项目职责及独立里程碑更新，保持 In Progress；Initiative 描述明确项目与里程碑归属，保持 Active。两处完整文本回读一致。
- Initiative 仍只关联 `casxi · System`，subInitiatives=[]；查询包含归档的关联 Projects 只有 1 项且 hasNextPage=false。没有创建其他 Project、Issue 或子 Initiative。
- 管理设置验证：PASS；本轮没有执行固件、IRQ、内存或真机开发测试，既有工程验收边界不变。
- system 文档同步提交：`9bd15b3fb6efd12365c42de9806bc726630c9bef`，`docs(planning): clarify system milestone ownership`；仅补充编号/归属说明，固件实现引用仍为 f61ffe0。

### 2026-10-08：可扩展应用平台规划

- 按用户新增需求，先在仓库记录 [ADR-0003](../../docs/decisions/0003-extensible-application-platform.md)、[应用平台设计](../../docs/architecture/application-platform.md) 和 [System 交付计划](../../archive/progress/archive/system.md)。系统目标加入 syscall/SDK、用户态隔离/抢占、应用服务、文档/GUI 桥接及运行时适配。
- 保留 system/M00、M01 的 ID、名称和完整描述；沿用 M02–M04 的 ID 更新未来验收条件，在同一个 System Project 新增以下 3 项，均为 PLANNED / NOT RUN。

| 本项目引用 | Linear 名称 | Milestone UUID |
| --- | --- | --- |
| system/M05 | M05 · 用户态与系统调用 | 502b6d9f-69a2-4fea-975e-4936e1f5c2e8 |
| system/M06 | M06 · 应用服务与界面桥接 | dee1b4c6-4adc-488e-873d-38ba02f6b929 |
| system/M07 | M07 · 运行时适配与联合验收 | 3a81ffe8-874b-4dda-afe6-9dd210b49876 |

- 更新既有 Project 与 Initiative 摘要和描述，说明内核/服务分层、GUI 异步任务和语言运行时的独立准入边界；Python 为候选验证，证明系统待定。当前为设计完成，不是 ABI、运行时或整机实现通过。
- 回读 Project、Initiative、完整 Milestone 列表及含归档的关联 Projects：两处完整描述与提交文本逐字一致；8 个里程碑按 M00–M07 排序，M02–M07 名称/描述/ID 一致，M00/M01 原文保留。
- Project 保持 `casxi · System` / In Progress / 原负责人；Initiative 保持 Active，只有 System 一个 Project、subInitiatives=[]；Projects 查询 hasNextPage=false。没有创建其他 Project、Issue 或子 Initiative；自动 progress 不替代验收。
- System 文档提交 `5cbec83aa3f61226d5e1295f5beda3d52c5149e2`，仅文档；固件实现仍为 f61ffe0。文档审查补齐后台作业所有权、强制取消影响范围及过期变量写入规则。
- 管理同步验证：PASS。文档检查覆盖本地链接、差异空白与里程碑/事实一致性；未执行新的固件或硬件测试，原计时模式 FAILED / 根因待查、真机 NOT RUN 边界保留。

### 2026-10-08：TI-Nspire 功能域与最终目标

- 用户要求核对 TI-Nspire 未被前轮明确列出的能力，并将其纳入最终目标。先在仓库建立 [产品目标 CAP-01–22](../../docs/product/capabilities.md)，分开手持、桌面、外设及教师生态，附官方资料与验收方向。
- 补入高级数学/图形、动态几何、表格/统计、单位/常数/金融、复合文档联动、Scratchpad/Notes、用户库/小组件、采集/控制、电脑伴侣、受限模式与学习活动。形式化工作台和开放应用平台仍是 casxi 自身目标。
- [应用平台](../../docs/architecture/application-platform.md) 和接口清单补充问题作用域/临时会话、布局区域、设置版本、依赖重算、扩展数据类型、采集流/传输/策略接口；没有实现任何新增应用或固件能力。
- 审查确认 TI 的 Notes Proof 模板不是形式化验证，ChemBox 不做化学求解；Lua 创作与手持运行、Question 创作/答题/课堂通信均区分。修正分期：基础供电、关机、升级恢复仍属于 R05/R06，不整体推迟到后期生态。
- 更新既有 Initiative 的最终能力摘要/描述、System 的平台约束说明，以及既有 system/M06（UUID `dee1b4c6-4adc-488e-873d-38ba02f6b929`）的接口准备条件；其他 7 个里程碑名称/ID/完整描述保持。
- 回读 Initiative、Project、完整里程碑列表及含归档的关联 Projects。两处完整描述经 Markdown 列表/转义正常化后与提交文本一致；Initiative 摘要和 M06 描述一致；仍为 8 个 System 里程碑，只有 System 一个 Project，subInitiatives=[]，hasNextPage=false。
- Initiative 保持 Active，`casxi · System` 保持 In Progress；没有创建 Project、Issue、Milestone 或组件仓库。CAP 编号不是 Initiative Milestone，也不是实现完成状态。
- 管理同步与文档检查：PASS。system 仓库未修改，未执行固件或硬件测试；M00/M01 限定结果、M02–M07 NOT RUN 和真机 NOT RUN 保留。

### 2026-10-08：必需运行能力与底层实施计划

- 用户再次明确 Python 支持与形式化编译、运行、检查都是必需能力。先在仓库建立 [底层实现计划](../../archive/plans/archive/system.md)，再同步既有 Initiative、System Project 和 M02/M03/M05/M06/M07 描述；未新增 Project、Milestone、Issue 或仓库。
- 工作包按返回型 IRQ、内存/页权限、EL0/抢占/装载/ABI v0、文件/文档/作业/PAL/GUI、真实运行时推进。M07 依赖审计提前；Python 源码/模块与形式化 PF-C→PF-R 加 PF-K 经 EL0/SVC/PAL 验证后形成已验证范围的稳定接口。
- M07 必须完成 PY、PF-C 本机编译、PF-R 产物运行、PF-K 真实检查及适用的 GUI/Zero 2 WH 联合验收。引擎选型待定不降低要求；SDK/mock/主机预编译/checker-only 不能关闭完整目标。
- 回读两处完整描述、Project 摘要和全部 8 个里程碑；经 Markdown 列表/转义正常化后与提交文本一致。所有 Milestone ID/名称保留，M00/M01/M04 完整描述保持；M02–M07 仍 PLANNED / NOT RUN。
- Initiative 保持 Active，System 保持 In Progress 与原负责人；仍只关联 System，subInitiatives=[]，包含归档的关联 Projects 查询 hasNextPage=false。管理同步验证：PASS。
- System 文档提交 `bff7d8cb7e50bb89cee7be4c77a1703d7357b3f6`；固件仍为 f61ffe0。两个仓库的本地链接/差异检查通过，本轮没有新增固件实现或重跑固件测试，原失败证据与真机 NOT RUN 保留。

### 2026-10-08：开发板改为 Raspberry Pi 5

- 按用户明确选择，先记录 [ADR-0004](../../docs/decisions/0004-raspberry-pi-5-platform.md)，更新架构、应用内存预算、底层工作包、电源/散热/机械接口和当前状态。旧 Zero 2 WH 的目标/硬件准备记录保留为历史，不能据此声称 Pi 5 已到手；RAM SKU 与电源/散热/线缆仍待确认。
- System 文档提交 `23d188bbc01d4526b195576c216deb47e4a81d3d`；仅文档，固件仍为 f61ffe0。QEMU virt/Cortex-A53/128MiB 的配置与原验收不变，新增板级能力均 NOT RUN。
- 更新既有 Initiative 和 System Project 的摘要/完整描述；更新 M03 高地址/FDT 约束、M07 Pi 5 设备准入目标。原 M04 UUID `0bc412a8-3863-4bc5-bebb-289bcb347cc0` 保留，改名为 **M04 · Raspberry Pi 5 板级验证**，细分 BCM2712 启动/调试 UART 与 PCIe/RP1 最小 GPIO。
- 回读两处完整描述/摘要、Project 详情及完整 Milestone 列表，经 Markdown 正常化与预期一致。8 个 Milestone ID 保留，除 M04 外名称不变，M00/M01/M02/M05/M06 的完整描述保持；M02–M07 仍 PLANNED / NOT RUN。
- Initiative 保持 Active，`casxi · System` 保持 In Progress 和原负责人；只有 System 一个 Project，subInitiatives=[]，含归档的关联 Projects 查询 hasNextPage=false。没有新建 Project、Milestone、Issue 或组件仓库。
- 管理同步与文档检查：PASS。未运行新的固件测试、未改镜像/硬件；M00/M01 限定成果、原时钟失败及根因待查、Pi 5 真机 NOT RUN 分开保留。


### 2026-10-08：system/M02–M03 验收同步

- 按先仓库后 Linear：system M02 实现 `16ad59217dbdc07241948c3da8545e9679890ebe`，M03 `8772c00da2da6c8398d1d9cc45671d7f3ba02862`，设计与验收文档 `c77a5c4`；协调工程记录 `26a7aef57f8f0ffa74257e4ee61db89e20f9f77a`。
- 更新既有 M02 UUID `f02f6c02-6f76-468b-a1c1-19e1ad89358a`、M03 UUID `97bf381a-d2a2-4c78-a328-29044fee2c37` 的描述为 COMPLETE / PASS（限定主机/固定 icount 单核 QEMU）。同步 System Project 与 casxi Initiative 的当前基线、证据及后续边界。
- 核对主机 55/55、ELF 12/12、最终同一 ELF 的 QEMU 14/14；未扩大到 Pi 5、cache、SMP、EL0 隔离/抢占或实际 Python/形式化运行时。原宿主时间计数倒退 FAILED / 根因待查及本轮已修复失败证据保留。
- 完整回读：以 Project P-ERT-25 / Initiative I-3 重新读取，Project 与 Initiative 描述、M02/M03 完整描述逐字一致；全部八个 Milestone 名称/ID 保持，其他六个描述未变。先前 UUID 查询曾返回旧内容，不能以写入成功代替回读；重新按标识查询与独立 milestone list 确认新状态。
- Initiative 仍 Active，System 仍 In Progress；M04–M07 仍 PLANNED / NOT RUN。工程状态写在描述中，未建 Issues，Linear 自动 progress=0 不代表工程未实现。
- Initiative 全量关联项目列表（含归档范围）仅 `casxi · System`，八个 Milestone，`hasNextPage=false`。无新增 Project、Issue、Milestone、子 Initiative 或仓库。
- 管理同步验收 PASS；复现与下一步见 [当前工作区](../WORKSPACE.md) 与 [System 项目记录](../../archive/progress/archive/system.md)。


### 2026-10-08：Rust 微内核架构设计同步

- 用户授权按研究结果完成架构设计；先提交仓库：build `54513c55d1f4f081c343c3534bb497910440184f`，System 约束文档 `7c98d7af5a3442e3dbb86b288d704491e5a90dfc`，两仓分支均为 `docs/microkernel-architecture`。依据 [ADR-0005](../../docs/decisions/0005-rust-microkernel.md)、[微内核架构](../../docs/architecture/microkernel.md) 和 [实施计划](../../archive/plans/archive/system.md)。
- 更新既有 Initiative I-3、System Project P-ERT-25 的摘要/描述，以及既有 M04–M07 的描述；未创建 Project、Issue、Milestone、子 Initiative 或仓库。所有名称与 UUID 保持。
- 设计明确 EL1 机制、EL0 root/装载/普通驱动/文件/文档作业/GUI 服务，保护域/生命周期、capability/IPC/共享缓冲、CPU 预算、设备撤权/DMA 排空、服务 epoch/恢复及性能门。M04 临时受信 EL1 bring-up 保留，Pi 5 用户态驱动迁移依赖 M04/M05；下一模拟切片为 M05-0/A。
- 完整回读 Project、Initiative 与独立 Milestone 列表：两处完整描述/摘要与预期逐字一致，八项 Milestone 的 ID/名称/描述逐项一致；M00–M03 描述原样保留，M04–M07 仍 PLANNED / NOT RUN。名称、负责人、System In Progress、Initiative Active 均保持。
- 含归档的 Initiative 项目列表读到 `hasNextPage=false`，仍只有 `casxi · System`、八个 Milestone、无子 Initiative；自动 progress 不替代工程验收。
- 管理同步 PASS。文档检查覆盖 37 份 Markdown、197 个本地链接/锚点、两仓差异/状态及独立架构复核；后续本条管理记录增加的链接另随最终检查验证。本轮没有运行新的固件/真机测试、写卡或发布远程；M03 实现 `8772c00da2da6c8398d1d9cc45671d7f3ba02862` 与 ELF 证据不变，M01 原失败/根因待查保持。


### 2026-10-08 M05-0 实现与验收同步

- 先提交 system 实现 `2b888ea2cd8b1324c503ba68a82b1d9f7541ae15` 与 build 权威验收 `b99bacf8da69aa864bddacb2559b12901a9d893e`，再同步 I-3 / P-ERT-25 与既有 M05 `502b6d9f-69a2-4fea-975e-4936e1f5c2e8`。
- M05-0 COMPLETE / PASS，仅内部对象/持久元数据/有效SP诊断；M05整体 IN PROGRESS，A/C/B/E/D/F/G、M04/M06/M07仍未验收。Rust92、Python31、同构建QEMU19次启动和重链接一致性通过，源码与收据入口随 System 描述登记。
- 回读 Initiative/Project 完整描述、Project摘要和独立Milestone列表，与预期逐字一致。8项Milestone ID/名称均保留；除M05描述外，其他7项描述原样保持。Project仍 In Progress、Initiative仍 Active，名称与负责人未变。
- Initiative项目完整列表回读至 `hasNextPage=false`，仍仅1个 `casxi · System`；未创建Project/Milestone/Issue或组件仓库。未以无Issues时的自动0%替代工程状态。
- Pi5、cache、EL0/抢占/capability/IPC、真实Python/PF-C/PF-R/PF-K与紧急栈均未验收；M01原宿主时间模式FAILED及历史证据保持。原始日志为本地忽略生成物，没有上传日志或绝对机器路径。
- 仓库文档检查通过：38份Markdown、210个本地链接/锚点，状态边界与差异空白检查通过。

### 2026-10-09：计划重排与工程状态摘要同步

- 用户明确要求提交修改并批准 Linear 修改；先提交本地整理 `70e97c0d0f2ffc7e611b27a0d61b94a2e06479ac`，再读取 I-3 / P-ERT-25 及全部原有对象。写入前仍为 1 个 Project、8 个 Milestone、0 个 Issue、0 个子 Initiative，项目和 Issue 列表均 `hasNextPage=false`。
- M00–M03 的 UUID、名称与原描述完整保持；M04–M07 沿用 UUID，按新范围改名并更新管理摘要；新增 M08–M14 七个 Milestone。当前 15 个 UUID 与 Task 范围统一登记在 [Linear 对应记录](../linear.md)，旧新责任见 [迁移表](../../archive/plans/id-migration.md)。
- 更新 Project 与 Initiative 摘要/描述：CAP-01–23、多核和实际应用并行、普通 Rust std CAS/UI、完整库/兼容环境与 Python/形式化/Lean 等必需目标；修正旧 M05-0 检查点。有限板级探针通过与完整内核真机未验分开，M01 原宿主时间模式 FAILED / 根因待查保留。
- 含详细 Task 验收正文的首次写入被自动审批拒绝，未产生远程变更；随后改为精简管理摘要并成功写入。远程保存名称、整体状态/范围和 Task 编号范围；61 个 Task 的详细依赖/技术验收条件留在仓库，没有上传原始日志、机器路径或建立 Issue。
- 完整回读 Initiative 与 Project 的摘要/描述，Project 内嵌 Milestone 与独立列表逐项交叉核对；除 Markdown 列表/转义规范化外均与预期一致。15 项名称、UUID、顺序、任务范围通过；没有重复或丢失原 ID。原名称、负责人、团队、状态、日期和关联保持，Initiative Active / Project In Progress。
- 含归档的关联 Projects 和 Issues 均读到 `hasNextPage=false`：1 个 System Project、15 个 Milestone、0 个 Issue、0 个子 Initiative。工程状态仍写入描述，无 Issue 时的自动 0% 不作为工程结论。
- 管理同步一致性 PASS。未新增实现、QEMU 或真机验收，未修改 system 工作树；本轮详细 Task 依赖不在远程单独维护，今后需要 Issue 执行管理时再建立映射。
- 提交前工作区同时出现本轮以外的 CAS 规划，导航尚未补齐；仅暂存本轮六个同步记录文件，在暂存内容的独立快照执行完整文档校验和空白检查。其他任务的未提交文件保留，不混入本次同步提交。

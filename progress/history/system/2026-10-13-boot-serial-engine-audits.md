# System 启动资源、串行控制器与引擎审计

日期：2026-10-13（America/Los_Angeles）。M07/T00、M14/T00、M08/T00 均保持 **IN PROGRESS / QUALIFIED**。当前优先完成三项审计及发现的实现错误；三项全部关闭后先验证并合并源码，再恢复其他目标。完整 CPython 生态仍为必需，E03、E05/E06 继续暂缓。前批见 [Lean PAL 与并行控制器审查](2026-10-13-pal-parallel-audits.md)，完成条件见 [收敛与关闭检查](../../../plans/archive/system.md#本阶段收敛与关闭检查)。

## 本批核实范围

| 任务 | 已核实增量 | 仍然开放 |
| --- | --- | --- |
| M07/T00 | 固定 Rust 1.99 源选出的六份 Rust 1.98 stage0 归档全部回读；291 个安装载荷文件、28 个 ELF、两架构各八个外部提供库和 298 个版本名称匹配。已保存实际 builder-config、随附 notice、九个原生 crate 的 42 个选定源／许可成员。 | stage0 Cargo 静态原生对象归属、旧编译器内嵌原生库归属、可选加载／外部命令三条具体缺口。Rust bootstrap／compiler／Cargo／LLVM 的完整配置与测试闭包、既有 Go／GNU／provider／逐文件归属仍需审查。 |
| M14/T00 | URI／Redirect 五个完整实现文件及选定直接辅助／消费者完成审查；关闭 `wrapper-composition`。新增 Lake 工具链发现、编译器选择、环境构造和直接子进程分派的四组语义映射。子审计现有 364 源输入、60 语义组、61 测试记录、26 个固定源问题。 | Lean 四组：provider 原生配置、Lake 剩余命令图、native 共享状态、正向 FFI 夹具。完整 CPython 模块映射、构建后端、原生扩展与传递 provider 等既有缺口保持开放。 |
| M08/T00 | 增加 FDT／平台资源、supervisor／root／服务、串行 join／通知／混合等待，以及 messaging／预算转借／权限转移四份完整核心审查。每份区分完整核心与仅选择的支持调用。 | 调度／预算／quota／capability 控制器、thread API／共享根线程、测试专用并行夹具及全部启用入口／状态组合；上游运行时共享状态继续由相应源审计覆盖。 |

十五份并发记录明确对应 882 个去重站点，其中 881 个属于 911 项 unsafe／assembly 清单，另一个是链接布局。清单内仍有 30 个未明确归属站点；相对前批净增加 66 个库存站点。数量仅供查漏，不能换算完成比例；安全 Rust 状态、调用次序及共享入口同样需要完整论证。

串行审查明确实际独占借用会跨越 EL0／WFI，依赖真正的唯一控制器与异常处理只读复制状态，不能将本核关中断外推为 SMP 锁。普通消息／通知的终止权限清理可在硬件返回后、调度结算前进行，但物理回收更晚；同步转借必须结算原调用者账单后再撤回／唤醒，权限转移先提交或回滚隐藏权限再结算贷款。固定夹具的不变量错误仍为 fatal，不伪装成通用可恢复服务。

## 引擎与种子边界

URI／重定向新增十个静态修正义务，含根路径／点段、空 origin target、重复 Host 和空消息体 framing。Lake 新增两个静态问题：分离式 githash 发现忽略非零退出状态、公开 cache helper 的目录覆盖判断与正常 CLI 路径不一致。后者未发现树内调用，不能据此宣称正常 CLI 缓存失败。所有问题都没有冒充目标端复现或已修复。

Lake 清单现在使用 `HAS_SELECTED_SOURCE_CONTRACT` 表示某文件存在选择性的语义关联，避免将部分调用审查误称为整文件覆盖。字段访问、facet 声明和帮助文本中的命令名称归入实际工具选择说明，不为非执行声明制造独立原生验收。精确审查范围和实际测试断言单独记录；已明确的目标实现／回归保持 `NOT_RUN`。

stage0 静态检查发现打包的 rust-objcopy 默认 RUNPATH 不能找到所附 LLVM；当前明确 GNU 工具的 bootstrap 配置不接纳该辅助工具，之后启用时须有独立调用环境和验证。该条件已明确，不等同未知依赖。298 项版本名称对应也不等于逐符号重定位、运行或系统调用已验。

stage0 历史构建实际启用了静态 Cargo 原生库、静态 libstdc++、Zstd 和 jemalloc，不能套用拟议 Rust 1.99 的不同配置。随附广泛 COPYRIGHT 清单和 crate 顶层 SPDX 不代替最终对象归属。此批只接纳已核实的归档检查事实，尚未以冻结提案关闭完整 M07/T00。

## 验证与源码

- 全量 Python：**977 PASS**，其中 Lean 审计 80 项、父契约 16 项；stage0 检查辅助另有 **8 PASS**，不混入上游或内核成绩。
- 143 项静态清单、186 文件／911 项 unsafe 清单、十五份并发绑定、108 个本地文档链接及空白检查通过。
- Lean 实际固定归档核验 PASS；父契约实际输入为 `CONTRACT_INPUTS_VERIFIED`。未执行上游引擎，目标 configure／build／execution 仍未验收。
- 初次 Lake 整合核验因文件关联分类未更新而失败；修正对应关系和范围措辞后，在新的结果目录通过，原失败收据保留。
- 没有内核运行时代码变更；与 [存储恢复批次](2026-10-13-storage-replay-audit.md) 的运行时代码输入一致。此前 Rust／构建／QEMU 结果保留，本批没有新增原生或实机执行成绩。

本地提交 `2698649` 增加启动／串行所有权记录；`5cb4d49c5f730f6a8b0b5a4c44091a11d6b9b1dd` 增加 URI／工具链审计及范围检查。最终 1,126 个输入与工作区和该提交的 Git blob 一致，tree 为 `2caef78737f282a30eb1190c6d011c313e702860`，system 工作区干净。未合并 main、未推送、未同步 Linear，无 Pi 5／TFTP／继电器／介质操作。

以下路径相对 `casxi-system`：

| 记录 | SHA-256 |
| --- | --- |
| `artifacts/lean-pal-audit/20261013-toolchain-integration-v2/summary.json` | `c65f813b510134ef617415a5da0ca2870784ff3d8801c7200cbf9c62e39364c2` |
| `artifacts/engine-target-contract/20261013T125324.148269Z/summary.json` | `5eba71ec08908d7d09f965b43b3d9b8459d443a2565cfa071879ad7d8b3c634f` |
| `artifacts/audit-family-integration/20261013T125731.726985Z/summary.json` | `5610c06202bdfeaace703836d48daa6cb6cbe75754ccd84bfe66c067b8aadbef` |
| `artifacts/audit-family-integration/20261013T125731.726985Z/commit-binding.json` | `1f40b7ae59e9d1ad9703af384044809055b594497c1ebc10d391f5dc5b54efc2` |
| `artifacts/audit-family-integration/20261013T125731.726985Z/inventory-correspondence.json` | `35524436936b9f2d0c74baba7cf1311a186f736c3f6c16be0f1836deb6117986` |
| `artifacts/rust-stage0-proposal-copy/20261013T125645.294548Z/summary.json` | `9800bc113d609671b3a2be6f1afbfd9073906fc457397582bb4a272181b444af` |
| `work/runtime-audit/proposals/rust-stage0-20261013/freeze-receipt.json` | `1883c6009bf6ce70aa7b50defdb93c1d7f069d6a4a801658f380eaad8b5a2df1` |

stage0 冻结材料的 12 个文件已经逐项复制到 Repository 盘，63 个冻结输入均重新读取匹配。保存记录给出原路径和持久路径；临时审查辅助保留原字节，不冒充已接纳的生产构建验证器。下一步继续上述具体审计缺口，三项 T00 完整关闭前不进入源码合并或其他实现目标。

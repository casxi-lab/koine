# System 线程、策略与归档语义审计

日期：2026-10-13（America/Los_Angeles）。M07/T00、M14/T00、M08/T00 均保持 **IN PROGRESS / QUALIFIED**。当前仅收敛这三项审计及相关修正；全部关闭后先验证并合并源码，再恢复其他实现。完整 CPython 生态仍是必需目标；E03、E05/E06 继续暂缓。前批见 [启动与串行审计](2026-10-13-boot-serial-engine-audits.md)，关闭条件见 [实施顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查)。

## 本批范围与剩余工作

| 任务 | 已核实增量 | 未关闭范围 |
| --- | --- | --- |
| M07/T00 | Rust stage0 Cargo／OpenSSL 可选激活路径已形成固定源码提案并回读保存：六归档、46 成员、25 源码锚点、69 输入，10 项本地绑定拒绝测试通过。 | 实际历史 Cargo 静态原生归属、编译器／LLVM 内嵌归属、bootstrap 子依赖，以及既有 Go／GNU／provider／逐文件许可／完整接口测试闭包；受控启动器及组合执行未实现。冻结提案没有代替完整准入。 |
| M14/T00 | Lake 模块输出、leantar 命令／解包发布、本地制品、静态／共享库构建及加载／链接次序六组完成源码与真实测试对应；关闭命名的 `lake-module-archive-and-link` 调用语义缺口。 | Lean 的 provider 原生配置、其余 Lake 命令图、native 共享状态、FFI 四组保持开放；完整 CPython 逐模块语义、包构建后端、原生扩展与传递依赖等仍未关闭。 |
| M08/T00 | 新增串行调度／预算／quota／capability、线程 API／共享根线程、九个安全 Rust 服务／元数据模块三份审查；五个链接 payload 的集成关系明确。 | 全体 scalar ABI 分支与真实调用者、主串口命令状态机、SMP 持续服务／报告／失败及 feature/bin 选择的整体组合还需最终收口；不能以词法站点全覆盖替代语义关闭。 |

十八份并发清单明确对应 **912 个去重站点**：911 个 unsafe／assembly 库存项全部对应，另有一项链接布局。143 项静态声明清单保持有效。数量只用于查漏；此次另外审查了没有 unsafe 的完整模块，覆盖设备代次交接、保留 RPC、流重试、上下文发布和地址空间切片。通用 `smp::Retirement` 当前只有主机模型调用，与实际执行回收 packet／receipt 路径分开。

线程审查经独立源码复核，没有发现阻塞问题。两种串行线程夹具分别预置两槽／三槽映射；标量创建时硬件已经停止，但调用者的预算片仍保留到有界 ABI 工作结算。原始线程退出不销毁仍活着的进程，清理不退还已花费的父预算。完整寄存器 oracle 与 API 选定哨兵、Ready 兄弟故障与真实跨核终止、Vec 后端与实机停止均保持区分。

## Lake 与启动工具边界

Lean 子审计现在绑定 **408 源输入、66 语义组、66 测试记录、31 项固定源问题**。此前 364 个源记录、60 个语义组和 26 项问题均保留；原 `lake-archive` 测试记录扩充，新增长度不当作全部测试通过。

新增五项源码确认的问题：按名称的加载／链接环检查被 visited 提前返回遮蔽；失败重建留下的部分输出可能与旧 trace/hash 一起被复用；解包路径没有目录边界约束；多文件发布失败无法恢复已覆盖的旧文件；弱编译／链接参数测试没有设置其声称测试的配置字段。均对应明确的适配／原生回归义务，尚未执行目标复现或修复。固定测试还保留 jq 条件分支与上游 README 所述 codec 测试失败的边界。

stage0 可选激活审查确认 curl 可能在 `main`／offline 参数处理前初始化，不能把离线参数视为禁止加载或文件访问。拟议受控配置要求在首次 exec 前显式设置空 `OPENSSL_CONF`，固定空模块／引擎目录、凭据提供者、完整 Cargo 配置与子进程工具路径。空凭据列表会回退默认值；固定证书路径也不会消除所有目录存在性探测。这些是源审查后明确的配置约束，不是已经执行的启动隔离或完整 native 归属结果。

## 验证与提交

- 全量 Python **997 PASS**；其中 Lean focused 99 项、父契约 17 项。stage0 探索性辅助的 10 项检查单列，不混入上游或内核测试。
- 十八份并发绑定、143 项静态声明、186 文件／911 项 unsafe 清单、144 个本地文档链接及空白检查通过。
- 六份 Lean／provider 固定源归档核验 PASS；父契约 `CONTRACT_INPUTS_VERIFIED`。没有执行上游／目标引擎。
- 本批无内核运行时代码变化；与 [存储恢复验证](2026-10-13-storage-replay-audit.md) 的运行时输入逐项相同。已有 Rust／构建／QEMU 结果保留，本次不增加虚构的模拟／实机成绩。
- 本地提交 `c13bd35` 增加策略／线程／安全消费者审查；`3287fbf26a777ed565caaed3b5b4a33aab9689ac` 整合 Lake 归档／链接语义。最终 **1,132 个输入**与该提交 Git blob 和干净工作区相同，tree `becd375ba9d6f95239e43b6cf516242f568f5cb4`。

本批未合并 main、未推送、未同步 Linear，无 Pi 5／TFTP／继电器／介质操作。三项 T00 全部关闭前不推进其他实现目标。

以下路径相对 `casxi-system`：

| 记录 | SHA-256 |
| --- | --- |
| `artifacts/thread-audit-integration/20261013T131853.850831Z/summary.json` | `a0d0ccc5552727e82c518785eb0256a69d57bcc6d2914eb31dfd3a6baa977d1e` |
| 同目录 `commit-binding.json` | `fa6f7e379060d3f60dd681ef38a9e0d85edb6dc0e068116af71c26235c6b11b1` |
| 同目录 `inventory-correspondence.json` | `0ce12fb71cb7c63d0969fda3bd9889c36dffa8db2c00968de2437b5fb9d4fb5d` |
| `artifacts/lean-archive-link-integration/20261013T131540.780623Z/summary.json` | `c7c2a9f90c667409ebc53fffacbe731c0cb938e6b503c31d111ea437055f6678` |
| `artifacts/lean-pal-audit/archive-link-20261013T131540.780623Z/summary.json` | `e89a0a2e37aecc14042728f0dc2bf074dde4f5a572ff2dc6d6c5e56a6ba9c8ac` |
| `artifacts/engine-target-contract/20261013T131543.777982Z/summary.json` | `f97b50f630f4bc5063a9b23b33896b93c842ddeb2a1e56c19fbe8047350f946b` |
| `artifacts/rust-stage0-activation-copy/20261013T131807.382065Z/summary.json` | `239e1fdf21b316768d283ffb54e241d9ad1a127956dfc4dec76f6379bee7a4f4` |
| `work/runtime-audit/proposals/rust-stage0-activation-20261013/proposal.json` | `5f7630ff8b04ebf8158adf9849ccd087ce40d5365a3a468823c70afcadfa3b9e` |
| 同目录 `proposal.md` | `8e029451fbc8e59cac34da5ea2e556f6d6b4bd3b293b28d474587869317758e5` |

stage0 八份冻结文件已原样保存到 Repository 盘，69 个输入首尾回读一致。原探索辅助的临时路径保留在字节相同的报告中，保存收据给出持久路径对应；它不是已准入的生产启动器或完整运行库验证器。

M08 的下一步四组有限组合清单已保存为 system `work/concurrency-audit/proposals/composition-20261013/gaps.json`（SHA-256 `a8968b47b1c308dea7f3e091cc918d35cc91061826429d952a41d9ee6fe00500`）及 `gaps.md`（`ece873cce6074e509ac870e7a2f48e5f9f0f027f6c551dd2ef9eca4cda83dff6`）；33 个输入已重新读取匹配。它列出实际缺少的完整语义组合，区分已完整阅读与仅有部分关联；不是生产缺陷清单或新的完成成绩。

# System Lean PAL 与并行控制器审查

日期：2026-10-13（America/Los_Angeles）。M07/T00、M14/T00、M08/T00 均为 **IN PROGRESS / QUALIFIED**。当前仅优先完成这三项审计及其发现的实现错误；三项完整关闭后先验证并合并源码，再恢复其他目标。完整 CPython 生态保持必需，E03、E05/E06 继续暂缓。前批见 [存储恢复与 GNU 配置输入](2026-10-13-storage-replay-audit.md)，执行门见 [收敛与关闭检查](../../../plans/archive/system.md#本阶段收敛与关闭检查)。

## 本批范围

| 任务 | 完成的有限范围 | 仍需完成 |
| --- | --- | --- |
| M07/T00 | 冻结 Rust bootstrap 具体配置提案，核对 120 个锁定 crate 归档及 4,490 个输入；已完整复制到 Repository 盘。64 个编译包／67 个测试包属于静态计算，不是实际 Cargo 解析。 | 六个 stage0 制品、bootstrap 完整配置／生成物／许可／测试映射、compiler 工作区、Cargo 原生库、Rust LLVM、backtrace 和版权打包消费关系。提案尚未作为完整审计接纳；既有 Go／GNU／provider 缺口仍保留。 |
| M14/T00 | Lean 异步 wrapper、HTTP/H1 和测试映射已纳入固定源审查：341 个源输入、48 个语义组、57 个测试记录、14 个源码问题。父契约的 10 个 PAL 条目精确覆盖 48 个子审计类别。 | 五组 AUDIT_OPEN：provider 原生配置、URI/Redirect 组合、Lake 命令闭包、native 共享状态、正向 FFI 夹具语义；完整 CPython 模块／生态构建与 provider 等既有缺口仍保留。 |
| M08/T00 | 完整固定并行 consumer 的 22 个核心模块，11 条语义记录、37 个明确站点、80 个绑定输入；另完成诊断／追踪安全值的 3 条语义记录。 | 其他串行 controller、通用 supervisor/root／服务组合、FDT 及全部启用入口／状态汇总；上游运行时语义继续由依赖审计覆盖。 |

十一份并发审查共明确认领 816 个去重站点：815 个属于 911 项 unsafe/assembly 清单，另 1 个为链接布局。清单内余 96 个未明确认领站点；本批 37 个并行核心站点中有 17 个已在既有审查中出现，净增覆盖 20 个，不重复计算。站点数量不是完成比例；安全 Rust 的状态和实际调用组合仍须审查。

固定并行审查覆盖实际分派／完整返回、原调用者预算、标量 IPC、返回后停止竞争、持久唤醒、共享根线程、逐核失效与回收、替换代次。工作负载仍为受信有限 fixture，异常事件会保留资源并停止，不等于任意应用的通用故障恢复。诊断／追踪辅助的单独 CPU 索引也不构成同时写入授权。

## Lean 契约与测试边界

HTTP 目标要求分别计量有效负载、线上消息体字节、解析工作、信息响应和驻留缓冲；要求分配前预留、单调截止、明确终态错误及任务／回调／传输排空。上游当前实现不能直接视为满足这些要求。

测试映射区分完整词法入口清单与确实审查的范围。已精确定义的 CRT/TLS、FP 上下文、装载拒绝和 checker 策略回归属于 `NOT_RUN` 原生义务，不再仅因尚未编写目标夹具而列为未知源码语义。五组真正未审完的范围仍保持开放。14 个源码问题是固定源上的问题及移植修正义务，不是 14 个 Casxi 原生失败复现。

父契约现在拒绝缺失、重复、未知或重分配的 PAL 关联，并核对全部子审计类别。绑定后、解析前的输入变化有独立负例。实际子审计核验首轮因校验器错误地只检查单行锚点而失败；修正为在指定起始行匹配完整多行文本，补充正反例后在新目录通过。失败收据保留，未改写源问题或假报上游运行。

## 验证与提交

- 全量 Python 回归：**974 PASS**；其中 Lean 审计 77 项，目标契约 16 项。
- 143 项静态状态清单、186 文件／911 项 unsafe 清单、十一份并发绑定、96 个本地文档链接及空白检查通过。
- Lean 固定归档核验 PASS；目标契约实际输入核验 `CONTRACT_INPUTS_VERIFIED`。均没有执行上游引擎，目标原生执行保持 NOT_RUN。
- 本批只更改审计文档／校验器／测试，没有内核运行时代码变更。与前批完整验证的运行时代码输入一致；前批 1,018 Rust（6 ignored）及持久存储 QEMU 结果保留，本批未重跑或新增原生／实机成绩。

本地提交 `8e02a42` 增加诊断／并行所有权记录，`717843107659e104463d23107d000f0836072277` 增加 Lean wrapper／HTTP 语义及严格关联检查。最终 1,118 个输入与工作区和该提交的 Git blob 一致，tree 为 `685ae7342dc7f6240c0ba9d15469995d711732af`。system 工作区已核对干净。未合并 main、未推送、未同步 Linear；无 Pi 5、TFTP、继电器或介质操作。

以下路径相对 `casxi-system`：

| 记录 | SHA-256 |
| --- | --- |
| `artifacts/lean-pal-audit/20261013-wrapper-h1-integration-v2/summary.json` | `7e3c672343eb1312794217e1cc4d63bc9d5039de8e183d795d9a10feeee42723` |
| `artifacts/engine-target-contract/20261013T122008.549959Z/summary.json` | `0213787033f4e9e8e58d4fc8beccc03e3b6dd7ff3728df2e388b7c1449d163ee` |
| `artifacts/pal-parallel-audit-integration/20261013T122305.008769Z/summary.json` | `8fdf227554372560cb2246fee48b38d3ae73a03c023d90fc034c57ad45bae5dd` |
| `artifacts/pal-parallel-audit-integration/20261013T122305.008769Z/commit-binding.json` | `1af520f3edad8b37e7420778e41fee23ee68532515f4fd3cb202df4e77a5c1df` |
| `artifacts/pal-parallel-audit-integration/20261013T122305.008769Z/inventory-correspondence.json` | `b6d0f6ae2bfc59c75ff305acad9a108f75df4b9c27ed33bb85e867010b1628d5` |
| `artifacts/rust-bootstrap-proposal-copy/20261013T122136.268855Z/summary.json` | `4add31eadb7379e3c43b1a2c1cf5087e5f820a8596bc352d4e0bf5bc8b7dcb53` |

Rust 提案保存在 `work/runtime-audit/proposals/rust-bootstrap-20261013/`，4,484 个复制文件逐项核对一致；原始冻结记录另外绑定仓库与缓存输入，故总输入数为 4,490。该材料用于后续逐条整合，不以提案检查通过关闭 M07/T00。

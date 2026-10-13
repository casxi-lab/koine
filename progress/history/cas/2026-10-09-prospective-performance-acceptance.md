# CAS 宽度比较前瞻性能验收

日期：2026-10-09（America/Los_Angeles）。本记录仅覆盖 Apple M2 Pro 主机上的普通 Rust std 性能实验，不代表系统、Pi 5、硬时限或发布验收。功能开发由独立主线推进。

本轮固定实验已完成，终态为 `CALIBRATION_INCONCLUSIVE`：A/A 的 232 个指标中 114 个 PASS、118 个未建立校准资格。按预注册停止规则，A/B、分配与取消测量全部 `NOT_RUN`，采用状态为 `NOT_ELIGIBLE_EVIDENCE_INSUFFICIENT`。完整性与独立复算通过不能改写这一结果；没有采用或组合候选。

## 冻结身份与证据位置

验收框架提交为 `b6da2a2294a0b7eafdd05080d52fb581ae4cd52f`，位于 `casxi-cas/performance-acceptance` checkout。以下 checkout 均位于迁移后的 `projects/calculator/worktrees/casxi-cas/`；实际磁盘根为 `/Volumes/Repository`。旧回执原始字节保持不变，旧路径到新路径的解析映射记录在冻结证据中，没有改写旧回执使其适配新位置。

| 用途 | 基线 | 独立宽度比较候选 |
| --- | --- | --- |
| 生产算法身份 | `8eb5d979edc8da4886c938b31cebe5bc9f5201b9`，同 M09 | `6d2885c0c85709d62bfb6173230bd09375bbbda1` |
| 外部语料测量 checkout / 提交 | `external-baseline` / `a4438606bac9961ba3c36c1656edddbbf38d23c2` | `external-width` / `d1b7c351557506c37ef7dd8c835cc65d50d834cc` |
| 旧 56 例原生二进制 SHA-256 | `4b0f6d76356193c95bbb174589398bae6d2abec36633c68647cf19ee2f374b72` | `420ef40e75e507ead7961d61c8b5d9567324fecbffc771b9b51762a634d74d84` |
| 外部语料原生二进制 SHA-256 | `2b7d7983a9a45660db270a6a3125545c5e4fde0301a62d150ab8eeb909a34ff7` | `4d0e9fddf7a9d93fd912fd83a9c684e2dfcf9f957724ffeb2f4527917ce51958` |

生产差异限于 `src/number.rs` 与 `src/real_roots.rs`；另有两个显式测试模块差异。新框架没有修改冻结算法。证据收集绑定原生与分配二进制、构建回执、源码、原 56 例精确输出 companion 及其 rlib、全部历史证书与 oracle 原始日志。原外部语料两版各 11,625 个请求完整，原选定 40 项都有独立 VERIFIED 证书；原输出、work 和限额的一致性作为前置契约保留。

下文除特别注明外，路径相对于 `performance-acceptance` checkout；正式系列前缀为 `artifacts/performance-acceptance/20261010-fixed-width-v2/`。

## 准备与完整验证

`20261010-fixed-width-v1` 仅是准备失败：首次完整验证之后，暂存空白检查发现两个多余尾部空行；修正空白后，源绑定检查正确拒绝继续使用旧验证回执。没有生成正式 plan，没有运行新语料或计时。失败记录 `artifacts/performance-acceptance/20261010-fixed-width-v1/preparation-failure.json` 的 SHA-256 为 `721ccf718134dee6ac43136f8876151fc9deb5515340613312e972b7d7a79315`。

最终源码重新完整执行 29 步验证，全部退出码为零、结果 PASS，`source_unchanged=true`。覆盖格式、Clippy、分配仪表配置、debug/release 测试、完整负载，以及 debug/release 的因式分解、实根和方程 SymPy 对照。正式 plan 绑定 `artifacts/validation/20261010T034434.354620Z/summary.json`，SHA-256 为 `d4b3c5531d97b8a588808e54db7abe5c5efd4e476398fccc59b7c1e846a3ce3a`。该验证在框架提交前执行，回执中的 Git HEAD 是原基线；冻结与审计按最终源码清单核验，不仅依赖该 HEAD。

`v2` 是本轮唯一正式运行。Plan 于 `2026-10-10T03:47:35Z` 冻结，正式运行从 `03:47:58Z` 到 `04:02:45Z`。没有追加轮次、隐藏排除、按观测替换输入或为了通过而重测。

## 新语料与数学契约

新语料固定 64 个低次数有理系数多项式，其中 32 例整数系数、32 例含非整数有理系数，四个构造族各 16 例；与原外部语料按比例等价规范形排除重复。每例检查 factor、roots、count、refine、solve，合计每版 320 个请求。源码、二进制、plan 与语料在首次 CAS 输出前冻结；性能选择仅按输入结构与固定 SHA 规则产生 20 个“算例—操作”对。

基线与候选各 320 个请求全部 VERIFIED，无资源拒绝、未验证或错误。两版精确输出、work 和限额全部相同，运行前后源码与输入保持不变。固定的请求和 oracle 限额均为 10 秒，没有为本轮放宽。

这 64 例是构造语料，不代表真实应用或未见算法族；它们不覆盖原始非规范 Rational、接收上下文限额、异步取消、100000 位宽度、零多项式、无实根及原定义域保留等边界，原控制仍为必需。现在全部输出与选择结果已经揭示，后续只能称为已知回归集，不能再次称为未见保留集。

## 预注册测量与 A/A 结果

正常负载固定为旧 56 项、原外部 40 项和新语料 20 项，共 116 项，每项 p50/p95，共 232 个指标。A/A 在每个入口中对两个标签运行同一个基线可执行文件；三个入口分别保留，不混为一种负载。每项固定 48 对独立新进程，每进程每请求 200 个观测；先做 20 个观测的独立暖身，之后每 12 对为一块，块间固定暂停 15 秒，执行次序由 plan 固定。

统计单位是两个进程各自产生的完整请求分位数之比减一，再考察 48 个配对值的中位数；进程内 200 个观测不当成 200 个独立重复。采用精确二项分布秩区间与双侧 Bonferroni 家族控制，A/A 家族 alpha 为 0.05，区间秩为第 11 至第 38 项。每个指标的完整区间必须落在 [-5%, +5%] 内，232 项全部满足才能放行 A/B。

| 阶段 | 实际执行与结论 |
| --- | --- |
| 新语料独立正确性 | 两版各 320 VERIFIED；输出、work、限额相同，PASS |
| A/A 暖身 | 三入口各两个标签，共 6 个进程、4,640 个请求观测 |
| A/A 正式校准 | 48 对 × 3 入口，共 288 个进程、2,227,200 个请求观测 |
| A/A 判定 | 114 PASS / 118 CALIBRATION_INCONCLUSIVE；`allow_comparison=false` |
| A/B 正常负载 | `NOT_RUN`；原计划 48 对，家族 alpha 0.025、5% 非退化界 |
| 分配与峰值 | `NOT_RUN`；原计划 3 对、每请求 20 个观测、峰值增长上限 5% |
| 取消 | `NOT_RUN`；原计划 16 对、每进程 200 个观测，主目标为既有 100000 位细化 compute-return p99 至少改善 90% |

实际命令共 296 条：两个正确性驱动、6 个暖身和 288 个正式校准进程。独立审计确认全部匹配冻结顺序，没有多余或缺失命令，记录的进程窗口串行。完整性终态为 PASS。

本机为 Apple M2 Pro / 16 GiB、macOS 26.5.2 arm64，rustc 1.99.0 / Cargo 1.99.0，运行环境固定 `MallocNanoZone=0`。主机与编译器元数据在运行前后及块边界记录。频率、热状态、亲和性及其他应用负载没有受控；即使电源为 AC、系统未报告热警告，也不足以排除相关影响。当前证据不能将未通过校准归因于某个具体噪声来源、分配器或候选算法。

## 关键回执

| 产物 | 路径 | SHA-256 |
| --- | --- | --- |
| 正式预注册 | 系列前缀下 `plan.json` | `b814485cc67d175f7e5edd7614386b6636bba36ce18b76005a9d1ad569e49ffa` |
| 冻结证据 | 系列前缀下 `evidence.json` | `e68ffba6ad8b4788e095efda1c485d9edc2d5a17107ab58b43421a0488e7f634` |
| 新语料 | `fixtures/performance-acceptance/cases.json` | `b28aac67948d9a15808d7f3aaa3052834fb43b60ebd2749fa3c2bae3aef02cd3` |
| 新语料清单 | `fixtures/performance-acceptance/manifest.json` | `741c840779a0bfee9b3c0118029f3370fecd9d49dd3605d967dd6d280ad493c6` |
| 基线正确性 | 系列前缀下 `run/correctness-baseline/summary.json` | `3d34b972f4637d4e3cfd4a8654ac3b58ef0ff50db499d71577e60f14b95e0cbb` |
| 候选正确性 | 系列前缀下 `run/correctness-candidate/summary.json` | `6c2e62652ccfea32d18588fdaead6d8432ae1acd20fbc59dbca953949643ef7f` |
| A/A 判定 | 系列前缀下 `run/calibration-decision.json` | `f916caa2e26e6ef64197faea6428e13525793f3b2d6d1ded7abb79b0597e6cbd` |
| 正式终态 | 系列前缀下 `run/summary.json` | `6d69477e0bbe076d68dc1d5b0fa878baa8643cfe8fc676ee1f2a46390d4cabae` |

原始输出、顺序、样本、主机记录和文件哈希均保留在组件仓库，未复制庞大 JSON 到协调仓库。

## 历史边界与下一步

[上一轮完整语料与宽度控制实验](2026-10-09-external-corpus-and-width-controls.md)的全部失败保持有效：旧 56 例宽度控制整体 FAILED，外部四项对照均 FAILED_NONREGRESSION；更早的整数错误尾部、缓冲尾部与 A/A 波动也不由本轮抵扣。旧宽度取消局部收益仍只是旧协议下已测事实。本轮没有新的 A/B 或取消观测，不能宣称候选性能通过，也不能把 A/A 未建立资格解释为候选退化。

已有样本的描述性诊断已完成。118 项证据不足中，113 项来自 p95、5 项来自 p50；四个短错误请求只占其中 6 项，其余普通请求占 112 项。分入口的 PASS / 证据不足计数如下，不改变任何正式判断：

| 入口 | p50 | p95 |
| --- | --- | --- |
| 旧 56 项 | 54 / 2 | 3 / 53 |
| 外部 40 项 | 39 / 1 | 0 / 40 |
| 新语料 20 项 | 18 / 2 | 0 / 20 |

将同一二进制的两个标签合并，仅作描述时，第 2 块相对第 1 块的 p95 时长变化，跨请求中位数在三个入口分别为 +15.06%、+6.27%、+9.65%；相应 p50 变化仅为 +1.16%、+1.83%、+2.53%。这些是块间时长变化，不能与正式进程配对回退估计混用。AB/BA 差异方向跨入口不一致，入口执行次序固定，不能据此确定缓存、调度、频率或热状态的因果。

诊断报告位于 `artifacts/acceptance-review/calibration-diagnostics.md`，SHA-256 为 `7c48a77275427aace8b7aa489483257204ad8d96313d053cb550dbaa77dcc710`；同目录 JSON 的 SHA-256 为 `75b4e85c80fdbaaf190f5aecabf68ed800bac1bed8413bd845f43a773c091eca`。仅分析已有数据，没有启动新的计时。

下一步优先另行冻结 p95 尾部与时序稳定性调查：保留全部 116 项控制，记录固定进程内子块，在固定样本数与停止规则下调查进程内波动、跨进程漂移及平衡入口次序。短请求可另作批量成本诊断，但批量统计量不得替代单请求 p95 验收。不能挑选有利块、剔除慢观测、回写当前判断或反复校准直到得到 PASS；观察关联与因果继续分开。

后续测量设计应先确认目标效应与可获得精度相匹配，再明确固定进程配对数和全家族门槛。若调整测量层级或聚合方式，须保留完整负载、错误路径、资源契约和取消控制，并说明与原协议的不可直接比较之处，不以微基准替代完整请求验收。若还需要新的泛化保留集，须另行生成与已揭示集合独立的数据，在查看结果前冻结；本次 64 例继续作为固定回归输入。

## 独立审核

首次独立审核 PASS，回执位于 `artifacts/acceptance-review/20261010-fixed-width-v2-initial/summary.json`，SHA-256 为 `534126dde571791b653ed1276bdc8d6e05e905a9d51c92e44c1d5b56a3f8f149`。审核脚本 SHA-256 为 `ede4a796e8a1f2c0acee8c7e8369c87e25fb29e4e82c6f7df2424ddc9877610b`；同目录 `README.md` 为 `de589bcaa5835aa9472f60be3c3ba0c4a784b263c732053dcbcd9b19ef61426e`。

审核核验 45,415 个唯一文件，1,790 个运行文件的收集与最终哈希一致；独立从原始样本精确复算 48 对、三个入口、232 项及第 11–38 秩区间，得到相同的 114 PASS / 118 未建立校准资格。没有为审核修复或重跑测量。审核 PASS 仅说明证据绑定、协议执行和复算一致，性能终态仍为 `CALIBRATION_INCONCLUSIVE`，候选未采用。

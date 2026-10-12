# CAS 外部语料与宽度比较控制实验

日期：2026-10-09（America/Los_Angeles）。本记录属于性能测试与优化主线；下一版功能由独立主线推进。只描述本机普通 Rust std 实验，不代表系统、Pi 5 或发布验收。

## 范围与身份

- 冻结基线：`8eb5d979edc8da4886c938b31cebe5bc9f5201b9`，生产数学代码仍与 M09 相同。
- 测试框架：`perf/external-corpus` / `79d2280`；独立 checkout 位于 `casxi-cas/artifacts/worktrees/performance-corpus`。
- 算法各自从同一生产基线引入：整数符号 `487191d`、按需公共分母 `003f8ff`、缓冲复用 `ff99134`、局部宽度比较 `6d2885c`。尚未组合或采用。
- 原始计划及修订都保留在性能 checkout 的 `artifacts/external-series/`；正式预注册 `plan-v2.json` SHA-256 为 `a60643b61a815144d3dc4c585aa9db94c1728d3d3c6f10442740d64b7896c4b0`。
- 协调证据在独立 `casxi-build/artifacts/worktrees/performance` / `docs/cas-performance-evidence` 维护，避免与功能规划同时修改主 checkout。

五版最终冻结身份如下；所有分支共享语料与修订后的 v2 检查器，生产算法各自独立。下列 checkout 都位于 `casxi-cas/artifacts/worktrees/`。

| 版本 | checkout / 分支 | 最终提交 | 完整 29 步验证目录时间戳 |
| --- | --- | --- | --- |
| 纯基线 | `external-baseline` / `perf/external-baseline` | `a4438606bac9961ba3c36c1656edddbbf38d23c2` | `20261009T235545.740594Z` |
| 按需公共分母 | `external-lazy` / `perf/external-lazy` | `a165c496182bd04fa73b8f4ddfc4b8da8073d588` | `20261009T233948.786072Z` |
| 整数符号求值 | `external-integer` / `perf/external-integer` | `54399556f4bfaf4c5a978d759b25c06e520318fc` | `20261009T234537.044941Z` |
| 缓冲复用 | `external-buffer` / `perf/external-buffer` | `1f82bb93b7e48c79850be232d3f77e2ab6ced6d4` | `20261009T234609.666928Z` |
| 局部宽度比较 | `external-width` / `perf/external-width` | `d1b7c351557506c37ef7dd8c835cc65d50d834cc` | `20261009T234350.155386Z` |

各验证回执位于所属 checkout 的 `artifacts/validation/<时间戳>/summary.json`；对应正式二进制位于 `artifacts/external-series/final-build/`，回执绑定源码清单、编译参数和二进制哈希。`performance-corpus` 保留 v1 源码，承担忽略目录中的编排与历史产物定位，不冒充最终 v2 纯基线。独立宽度旧 56 例实验仍绑定原 `refinement-width` / `6d2885c` 二进制。

## 语料覆盖

冻结语料共 2,325 个不同多项式，五种操作共 11,625 个请求；其中 SymPy 固定回归 144 例、独立公式构造 133 例、16 个固定种子组共 2,048 例。开发集 1,754 例，保留集 571 例，按完整来源组并合并比例等价关系划分。最高次数 256、系数位长 4,096；204 例显式压力输入。40 个性能“算例—操作”对在查看任何 CAS 输出之前按结构与 SHA 排名选定。

语料 `cases.json` SHA-256：`e1d32c870cc0a8c2ca525c38a464e91257d1c175612e6026e410f259e2bf4e47`；manifest：`080c0035eddb9e1293ed82bb6fb970adbe9905a3aceabf7508160f744ab591e3`。SymPy 固定来源锁到 1.14.0 的 `16fa855354eb7bcabd3fe10993841e03b1382692`，保留完整许可证。没有把 Sage、FLINT 或未锁定的 FRISCO 数据计入本次来源。

独立 Fraction 解释器重算全部表达式、系数、分组与性能选择：PASS，审计回执 `artifacts/external-corpus-audit/summary.json` SHA-256 `8875495b7f548c560b6498f9464352943eeae3f934c87b7f71d4561359d80be3`。生成器字节复现、17 项新 Python 测试及 37 个本地文档链接通过。完整 29 步回归与 debug/release 三类 SymPy 对照 PASS，回执 `artifacts/validation/20261009T233439.862602Z/summary.json` SHA-256 `dfb09c09c8d1089355c1ecf0282aaac5fd161c9be415a67e7c2faefe13271de5`。

暂存差异检查只有上游 LICENSE 第 132 行自带尾空格；保留上游字节及其固定哈希，不清理第三方许可证。排除该文件后检查 PASS。

## 判定边界

开发集、冻结源码、保留集依次进行；资源拒绝、超时、未验证和错误答案分列。完整分区未通过时不能只凭 40 个性能样本授权新性能测量。重复采样不计作不同数学问题。源绑定二进制、逐例输出和独立证书均保留；相同答案可复用经过哈希校验的原始证书。

新语料仅用于通用性控制，六对平衡 AB/BA、每对 200 原生/20 分配样本；时间 p50/p95 的 5% 回退门同时保留历史 209 ns 和本地计时底噪，峰值增长不得超过 5%。内存仪表与原生计时分开。广泛语料中的成功→资源拒绝、真实 work 变化另审，不由性能 PASS 自动批准。

完整请求包括解析、计算、格式化和释放；输出报告拷贝实测段被扣除，两块预分配报告缓冲区与外部 I/O 不计入。它不是无侵入的整进程墙钟/RSS；协作取消也不是硬时限。

## 开发集检查器调整与先前失败

首轮 v1 开发集完整覆盖 1,754 例 / 8,770 操作：8,530 VERIFIED、218 预声明 RESOURCE_LIMIT、22 NOT_VERIFIED，整体 FAILED。没有 INCORRECT、CAS 超时、协议错误或意外资源拒绝。六个参考超时涉及两个大规模 count 和四个小多项式的各五种操作。完整回执 SHA-256 `5481a625d440fd709abe0e95ab850cd3bad8550b1e498aa933d295e75b25f4b1`，路径 `artifacts/external-series/check-baseline-dev/summary.json`。资源原因分别为位长 201、work 12、输入字节 5 个请求。

检查器修订 `a165c496` 只改独立 count 证明：平方自由分解加精确闭区间计数；单点通过精确代入和导数确定重数。两例 count 在原 10 秒限额内通过，21 项专项测试与独立审阅通过；没有更改生产算法、语料、超时或选择规则。最终纯基线位于 `perf/external-baseline` / `a443860`，原 `perf/external-corpus` / `79d2280` 保持不动，以保留 v1 来源绑定。

并行构建阶段主机负载很高，早启的 lazy v2 检查中断并保存：33 例 / 165 请求中 99 VERIFIED、62 RESOURCE_LIMIT、1 PROCESS_TIMEOUT、3 NOT_RUN_AFTER_TIMEOUT，不作为完整验收。中断记录 `external-lazy/artifacts/external-series/check-dev-v2/interruption.json` SHA-256 `5844930737aa438b26f01292c53cf782685cf03059f27c53ba5b048fee0c60bc`。负载是观察背景，不用于证明因果、抵扣退化或豁免门槛；快照按可执行路径分类的“其他进程”也可能包含本任务编译器父进程，不能全部称为外部负载。

新基线第一次完整验证因 release 编译 289 秒、整步超过 300 秒失败；原回执保留。相同源码、限额和命令在已有构建上再次完整验证 29 步 PASS；四个候选也分别全部 PASS。此后所有本任务构建和完整回归停止，最终广泛正确性检查采用串行执行。

五版源码与原候选、64 个共享测量文件、二进制和完整验证的独立来源审计通过。回执 `artifacts/external-series/final-source-audit/summary.json` SHA-256 `b70032e92832dd8a1e59dca8d0d072ec4b8bf10caf9010092fd0906a7ccec2e7`。早期 20 项 oracle adversarial 回执绑定冻结前检查器，明确只作历史记录；当前证明采用绑定 v2 源码的 21 项测试与两例复核，不能混用版本。

## 完整正确性与资源结果

最终串行正确性矩阵于 `2026-10-10T00:05:57Z` 启动、`00:28:16Z` 完成，整体 COMPLETE。顺序为五版开发集、生成冻结回执、五版保留集；全部前置失败保留。编排 `artifacts/external-series/run_serial_correctness.py` SHA-256 `e922618f7f7402f5ec400417954d4137204bddd089ce8c3549ecddf4e79d5bd8`，13 项编排专项测试与独立审阅通过。终态及原始命令记录统一在 `artifacts/external-series/serial-correctness-final/summary.json`，SHA-256 `51568856c2cfe875dacc88e3a0e8e06e3358e914a71c279191199ca3beb24882`。

五版开发集均完整覆盖 1,754 例 / 8,770 请求，各为 8,552 VERIFIED 与 218 预声明 RESOURCE_LIMIT，整体 `COMPLETE_WITH_RESOURCE_LIMITS`。无 INCORRECT、未验证、意外错误/资源拒绝或协议错误；开发集逐请求比较没有成功→资源拒绝变化。保留集前冻结回执于 `2026-10-10T00:20:36Z` 生成，`artifacts/external-series/freeze.json` SHA-256 `bf5990c373cf73df6e5371d105c37cfe9617cb645600ad7f97bb8894b28f6150`。保留集从 `00:20:44Z` 开始，完整覆盖每版 571 例 / 2,855 请求。

| 版本 | 全语料 VERIFIED | 预期资源拒绝 | 预期定义域错误 | 基线成功→候选资源拒绝 |
| --- | ---: | ---: | ---: | ---: |
| baseline | 11,190 | 432 | 3 | 不适用 |
| lazy | 11,188 | 434 | 3 | 2 |
| integer | 11,190 | 432 | 3 | 0 |
| buffer | 11,190 | 432 | 3 | 0 |
| width | 11,190 | 432 | 3 | 0 |

全部五版共 58,125 个请求；没有 INCORRECT、未验证、超时、意外错误或协议错误。资源受限仍明确计数，不能称为 58,125 次全部数学求解成功。每个分区终态均为 `COMPLETE_WITH_RESOURCE_LIMITS`。

新增资源退化来自保留集 `formula-4b18e94dc77f7eaa`，即独立递推构造的 Chebyshev `T_64(x)`：64 次、33 项、系数位长 78、整数系数。相同 `max_work=1,000,000` 下，基线 roots/solve 分别以 775,788 / 784,787 work 成功；lazy 两项均在 1,000,000 返回 `ResourceLimit: resource limit exceeded: work units`。integer 两项仍成功，work 为 907,270 / 916,269；buffer 与 width 同基线。该例 refine 在各版均受同一 work 限制。它不在预选 40 性能对中，`resource_or_success` 分类只说明数学检查允许资源拒绝，不能消除这两项实质资源退化或授权采用。

独立结果归并 `artifacts/external-series/final-outcome-review/summary.json` SHA-256 `d50beec08e45815f3a56ea57ff77e474aa3824693d28ddad423a54e079303aaa` 与监控结论一致：integer 有 6,758 个请求增加 work，lazy 有 6,760 个；没有资源拒绝→成功。buffer 与 width 的全部输出、错误、状态和 work 与基线一致。该归并复核已有证据的身份、完整性与结果，不再次运行数学证明引擎。

## 独立宽度比较实验

宽度比较候选独立 29 步 PASS。旧 56 例完整输出、错误、work、限额与环境绑定一致性 PASS；不计时回执 `artifacts/external-series/old56-output-equivalence-v3/summary.json` SHA-256 `f296aa75e73608b6d88daea66270126d9ee1c40b7a3db999d1777764528fa68a`。两次驱动编译失败保留，不当作数学失败。

正式控制实验完整执行 28 个进程，六对交替原生与取消观测及独立内存观测。`artifacts/external-series/width-control-final/summary.json` SHA-256 `6168eecb419db2094bbd618fcbbcdeb00e19bc09b3902d47e7ffb2a6cd4bb05b`，整体 FAILED：

- 细化取消每版 1,200 个有效观测，compute-return p99 从 98,868,541 ns 降到 37,875 ns，改善 99.9617%，通过预注册至少 90% 的目标。四类取消、信号/计算返回/join 的分布和拒绝观测全部保留；这不是硬时限或 SLO。
- 旧 56 例的 work、输出与回收保持要求，峰值内存过门；但 `factor_repeated_4` 的配对 p95 回退 9.6236%、增加 5,208.5 ns，超过 5% 和计时底噪门，完整正常负载门 FAILED。
- 该 p95 的 95% bootstrap 改善区间为约 [-31.76%, 28.65%]，跨零也不能豁免预注册失败。池化 p95 与配对 p95 是不同统计量，不改用另一指标宣称通过。

## 扩展完整请求性能

正式外部对照编排 `artifacts/external-series/run_external_profiles.py` SHA-256 `018e577e11228fcaf910f4ed4bcdee2a44bb8340ce179106c25baa81aa35bd45` 已冻结，9 项合成测试和独立审阅通过；测试回执 SHA-256 `25af081661e8c8bae03bd7a38bc7d5abc391dd0b3a55b78228ade51207b6efdf`。正确性矩阵与独立宽度控制停止后，四项对照均通过完整语料和 40 个成功输出证书前置门，完整执行六对、每对 200 原生/20 分配样本，不删样本或追加轮次。

每个对照为 96,000 个原生与 9,600 个分配请求观测；四项合计 384,000 / 38,400。以下时间失败请求数按不同“算例—操作”去重，指标数则分别计算 p50/p95，不能混用。历史 209 ns 与本地 42 ns 计时底噪两种门给出相同失败集合。

| 候选 | 时间失败请求 / 指标 | 峰值失败请求 | 40 对 work 变化 | 整体结果 |
| --- | ---: | ---: | ---: | --- |
| lazy | 5 / 7 | 2 | 26 | FAILED_NONREGRESSION |
| integer | 12 / 13 | 0 | 26 | FAILED_NONREGRESSION |
| buffer | 3 / 4 | 0 | 0 | FAILED_NONREGRESSION |
| width | 10 / 11 | 0 | 0 | FAILED_NONREGRESSION |

lazy 的峰值退化分别为 `seeded-62cdd31a30de10f0/solve`：16,711 → 19,357 字节（+15.8339%）；`seeded-75a6985974ecdd53/roots`：16,215 → 18,637 字节（+14.9368%）。其余三项候选没有峰值增长，全部请求销毁后的计量存活字节归零。观测也存在局部收益，例如 lazy 的一个 refine 请求 p50 改善约 70.8%、integer 的一个 solve 请求约 61.1%；局部收益不能抵消其他请求的失败。

各对照结果在 `artifacts/external-series/external-profiles-final/baseline-vs-<候选>/summary.json`，SHA-256 依次为：

| 候选 | SHA-256 |
| --- | --- |
| lazy | `89eee17b88b1103004575df46fa729dd1f6a86d23f8caecb750211acddbdad4c` |
| integer | `3c90df1cc0ee2e76151b2bf39b1dfb995cf1f929ee73cfc3530eb194980a4b32` |
| buffer | `f66d2dfaef6722caaa3ccc4e3e829e7ca652186d62070e519fd287e3b1ffcd10` |
| width | `49afdf302b3e74c24bd68e7b6bfe42f582ea18c36dc31cd07301008bc60eecba` |

总体回执 `artifacts/external-series/external-profiles-final/summary.json` SHA-256 `a60cc53015b4fc5f603d6e5a1731a3f154055133c2260d4afb293d3e6142a90e`，终态 `COMPLETE_WITH_GATE_BLOCKS_OR_FAILURES`，本次四项均实际测量、均为回退门失败，没有前置门阻断。原始输出、逐请求独立证明、源码与二进制、环境和前后完整性检查 PASS。

独立原始观测复算 `artifacts/external-series/final-performance-review/summary.json` SHA-256 `eb15cadd5eb060a1ab1989e88c4c37c219550d7230ec7358e6fd8d992b89a5b7`，结果 `RECOMPUTATION_MATCHES_FROZEN_FAILURES`：所有配对 p50/p95 数组、改善/绝对差、10,000 次 bootstrap 区间、释放后内存分布、work/输出/限额和门集合与原回执一致；旧 56 例及取消尾部也一致。该复核只读取保留样本，没有再次运行或计时负载。

本机为 Apple M2 Pro / 16 GiB。实际硬件读取回执在 `artifacts/external-series/runtime-host-final/`；受限环境中未能重新读取的字段保留原错误，并明确引用同机已许可的原始只读回执。频率、热状态、亲和性与其他应用负载未受控，负载观察不能证明回退原因或抵扣失败。没有将本次时间差归因为特定算法、代码布局或分配器。

## 采用边界与后续

历史整数错误 p95 失败、缓冲尾部失败与 A/A 波动仍有效；按需公共分母以前的 56 例通过不扩展为一般采用资格。

本轮语料、检查器修订、四项广泛验证与正常/取消对照全部完成，四个候选均不采用、不组合。下一轮优先调查公共分母缓存的峰值与高次数 work 成本，再对非目标路径的回退制定新的固定测量方案；宽度取消收益保留为已测局部事实。已经查看的保留集可作为后续回归输入，不能再次声称是未参与开发的新保留集。功能版本规划和实现由独立主线推进；本轮没有推送、发布、Linear 同步或系统/设备验收。

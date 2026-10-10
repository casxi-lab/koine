# CAS 性能主线：当前状态

- 更新时间：2026-10-10（America/Los_Angeles）；项目 `cas`，工作状态 IN PROGRESS。
- 定义见 [性能计划](../../plans/cas-performance.md)，负载/实验规则见 [检测与优化方法](../../plans/cas-performance-next.md)，旧别名见 [编号映射](../../plans/cas-id-migration.md)。
- 当前新 0.2 性能检查点为 `perf/v02-coverage` / `6e18830bc76167a8ac3d8f2aed3c73d50ba0071f`，基线 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`；完成首轮矩阵检测、比较与行列式工程采用，见 [本轮记录](../history/cas/2026-10-10-matrix-performance.md)。包版本仍为 0.2.0，提交尚未合入功能主线。
- P03 历史采用组合 `perf/integrated-algebra-kernels` / `7e08e1d7aa4e356e1bf6a4c3e3c1e810e115f365`（功能基点 `5153ed4`）保持原身份。三项历史优化未在本轮移植到新 0.2，旧 strict 失败和 A/A 证据不足原样保留，收益不累加。
- P04 的 Giac 路径诊断结论保持，算法候选尚未完成。P05 首轮采用 1,091 个矩阵语料和 392 项重复性能请求，最终版 full 行列式 p50 改善中位数为原组 31.58%、新保留组 40.62%；控制回退和压力超时保留。P05 尚未结案，P06 进阶能力性能仍未运行。
- 本轮协调起点 `a8e8d174d2b3edada170948f08459a9658203c4f`；实现和原始证据在独立 CAS 工作树，本仓维护限定结论。后续功能提交需独立整合及组合回归，不能沿用旧时长。未执行远程发布或 Linear 同步。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| cas/P00 | COMPLETE | PASS | 47 组独立答案/边界、原生计时与分配分离、阶段存活量、200 次运行中取消和五类函数采样；仅主机合成负载 |
| cas/P01 | COMPLETE | PASS | 完整请求、分配与峰值优化通过冻结门；相邻规模热点、代码生成及汇编准入评估完成；自定义汇编与设备验收仍未执行 |
| cas/P02 | COMPLETE | PASS | 56 组独立语料、原生与分配各 33,600 次观测、800 次运行中取消及 14 份真实函数栈；形成优化次序，仅主机画像 |
| cas/P03 | COMPLETE | QUALIFIED | 三项工程采用与组合回归完成，T16 PASS，建立最新功能基点上的 116 项新基线；历史 strict 失败和 A/A 证据不足保留，采用不代表所有负载非退化，公共分母仍排除 |
| cas/P04 | IN PROGRESS | QUALIFIED | 路径诊断、Newton 消融与双轮栈完成；无分数余式/符号表示、VAS/细化候选及完整采用验证待执行，见 [检测](../history/cas/2026-10-10-giac-path-diagnostics.md) |
| cas/P05 | IN PROGRESS | QUALIFIED | 首轮矩阵正确性/资源、六实现比较、内存/取消和行列式采用完成；环境生命周期、更多操作/取消、其他候选与组合移交未完成，64 阶带状求逆超时保留，见 [本轮记录](../history/cas/2026-10-10-matrix-performance.md) |
| cas/P06 | PLANNED | NOT RUN | F10–F23 已有功能移交，但进阶性能批次 A/B/C 尚未执行；矩阵及全功能正确性回归不代替性能覆盖，见 [计划](../../plans/cas-performance-next.md) |

## 已执行任务

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| cas/P00/T00 | COMPLETE | PASS | 38 组成功、9 组错误的确定性生成语料，独立整数/Fraction 和闭式多项式答案；验收时 debug/release 各 19 项集成测试及 1 项 doctest，见 [画像验收](../history/cas/2026-10-09-resource-profiles.md) |
| cas/P00/T01 | COMPLETE | PASS | 3 轮、每成功算例各 600 次原生/分配观测；阶段存活量和销毁后申请保留量；200 次运行中取消，测量开销单独保留 |
| cas/P00/T02 | COMPLETE | PASS | 五类本机调用栈叶采样、编译器/源码/夹具/二进制身份和优化准入门；没有以分项计时代替函数自身成本 |
| cas/P01/T00 | COMPLETE | PASS | 整数构造与算术避免冗余约分；470 组独立边界答案、原有预算/错误与工作量一致；五组对照覆盖 38 例，目标相邻规模和非目标回退门通过，见 [整数路径验收](../history/cas/2026-10-09-integer-paths.md) |
| cas/P01/T01 | COMPLETE | PASS | 系数累加、交叉约分、有界字面量转换和内联操作数栈通过全部 38 例冻结门；稠密存储原型因峰值门未采用，见 [最终优化验收](../history/cas/2026-10-09-m02-optimization.md)；[此前失败](../history/cas/2026-10-09-coefficient-memory.md) 保留 |
| cas/P01/T02 | COMPLETE | PASS | 最终二进制的六规模三轮自身采样与代码检查完成；GCD/右移通过热点筛选，便携参考、CPU/ABI、越界/抢占及整机收益门已定义；实际汇编和 Pi 5 准入 NOT RUN，见最终优化验收 |
| cas/P02/T00 | COMPLETE | PASS | 13 类成功负载各四规模及 4 类错误，独立因子/根/域答案；测量器拒绝缺失、污染及生命周期异常，见 [代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) |
| cas/P02/T01 | COMPLETE | PASS | 每例每模式 3 轮共 600 次观测，七阶段分配/峰值/释放、work 与工具开销；四类各 200 次取消，十万位细化 API 返回 p99 约 16.09 ms 的边界单独保留 |
| cas/P02/T02 | COMPLETE | PASS | 七类相邻规模共 14 份原生函数栈和源码/二进制哈希；比较规范化、有限域临时存储与 GCD/右移候选已排序，尚无本轮生产优化收益或设备汇编验收 |
| cas/P03/T00 | COMPLETE | PASS | 比较候选通过独立顺序、所有选定 work/位数边界与错误优先级检查；生产收益验收另归 T02，见 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) |
| cas/P03/T01 | COMPLETE | PASS | 有限域候选通过 600 组独立商余/GCD、全部选定不足额度与旧路径对照、全量回归和参考 CAS；完整性能验收另归 T02 |
| cas/P03/T02 | COMPLETE | FAILED | 历史比较五对未达标，存储十五对仍有两个错误 p95 失败；旧门结果保持 FAILED，工程采用与组合改由明确授权的 T16 完成 |
| cas/P03/T03 | COMPLETE | FAILED | 三项独立实现、功能和全负载测量完成；条件/预计算目标 p50 慢约 1%–4%，缓冲本轮快约 13%–16%且分配减少约 56%–57%，仅缓冲本轮全门 PASS |
| cas/P03/T04 | COMPLETE | FAILED | 全部功能 PASS；近邻根小整数交叉积命中约 87%–89%，位长零命中；目标 p50 仅改善约 2%且 p95 回退，完整门 FAILED |
| cas/P03/T05 | COMPLETE | FAILED | 三项数学及全负载观测完成；整数符号快约 52%–55%，仅 work 契约阻止采用；公共分母另有控制/峰值失败，二次隔离快约 13%–18%但契约与错误 p95 失败 |
| cas/P03/T06 | COMPLETE | FAILED | 七项各 29 步功能/参考验证 PASS、全部 56 例及四类取消收齐，证据完整性 PASS；本轮全门 1 PASS / 6 FAILED，保留全部失败与历史边界，见 [七项实验记录](../history/cas/2026-10-09-algebra-experiment-series.md) |
| cas/P03/T07 | COMPLETE | PASS | 整数符号新资源契约、高次数/高位数与不足预算/优先级通过；29 步、debug/release 各 118 Rust 与 34 Python PASS；完整性能结果另见 T10 |
| cas/P03/T08 | COMPLETE | PASS | 首个有限端点才准备、原子失败/复用/更严接收限制通过；29 步与各 121 Rust PASS，近邻根/细化目标快约 51%–63%，count 规模 8 峰值恢复基线；限当前 56 例 |
| cas/P03/T09 | COMPLETE | QUALIFIED | 27 组/324 进程及 460,800 观测收齐并独立重算；完整 A/B 与部分 A/A 错误尾部越门，说明上下文敏感，未建立分配器因果或采用资格 |
| cas/P03/T10 | COMPLETE | FAILED | 两候选全量参考 PASS，六对完整负载及四类取消收齐；整数 1 个错误 p95 失败、按需分母时间/峰值 PASS，该次未覆盖的压力取消/外部语料现见 T12/T13；历史见 [新契约与尾部验收](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) |
| cas/P03/T11 | COMPLETE | PASS | 2,325 个不同多项式、11,625 请求，固定来源/许可/分组/40 性能对；独立系数与分组审计、生成复现、框架与 29 步回归 PASS，具体测试结果另归 T12 |
| cas/P03/T12 | COMPLETE | FAILED | 五版 58,125 请求无错误答案/未验证项；公共分母在保留集 T64 的 roots/solve 由成功退化为超限。四候选各完成 40 项请求的六对对照，均有时间回退，公共分母另有两项峰值退化，见外部语料记录 |
| cas/P03/T13 | COMPLETE | FAILED | 数学/资源与 29 步回归、旧 56 例完整输出一致性 PASS；细化取消 p99 从 98.9 ms 降至 37.9 us，旧正常负载仍有一项 p95 回退，扩展对照也未过门，该次候选未采用 |
| cas/P03/T14 | COMPLETE | QUALIFIED | 前瞻工具与新 64 例验证完成；固定 48 对 × 3 测量入口的 A/A 收齐，232 指标中 114 PASS、118 证据不足。本轮有限实验已完成，测量资格未建立；A/B、分配与取消 NOT RUN，该次候选未采用，见 [校准记录](../history/cas/2026-10-09-prospective-performance-acceptance.md) |
| cas/P03/T15 | COMPLETE | QUALIFIED | 47 项工具测试、150 命令及 450 原始文件完整性通过；24 对同基线、四块六排列及全部 116 请求收齐并独立复算。外部首样本尾部权重 43.87%，实际后/先 p95 中央 90% 为 -38.85%～+104.02%；没有统一顺序方向或已验证系统因果，未建立新的采用资格，见 [尾部与时序诊断](../history/cas/2026-10-09-tail-order-diagnostics.md) |
| cas/P03/T16 | COMPLETE | PASS | 三项优化提交 `7e08e1d`；41 步、debug/release 各 221 Rust、34 Python 与四类参考 PASS；11,945 外部/已知回归请求无新增错误或超限，116 项新基线、69,600 原生/37,200 分配及 800 取消完整，所有请求堆释放。ACCEPTED 工程采用，旧 strict 失败不改写，见 [整合记录](../history/cas/2026-10-09-integrated-algebra-kernels.md) |
| cas/P03/T17 | COMPLETE | QUALIFIED | 相同 96 请求与五种实现、25 进程和 82,400 观测完整；精确证书、身份与独立统计复算 PASS。限已揭示的主机完整请求，直接 FLINT 只测 28 项分解；全压力重复计时、纯内核和内存比较未运行，见 [参考库比较](../history/cas/2026-10-09-reference-library-comparison.md) |
| cas/P03/T18 | COMPLETE | QUALIFIED | Giac 补充 114 项边界/输入核验与六实现 508 组精确证书 PASS；固定 36 进程、121,920 观测收齐，508 项 p50/p95 和 3,048 项分批 p50 复算一致。限指定版本和主机完整请求，全压力、纯内核及跨库内存未测，见 [Giac 比较](../history/cas/2026-10-10-giac-reference-comparison.md) |
| cas/P04/T00 | COMPLETE | PASS | 固定源码/库和精确证书；822 项预检通过，Casxi 插桩前后输出/work 一致，Giac 开启版匹配原库、关闭版独立验根；见 [路径检测](../history/cas/2026-10-10-giac-path-diagnostics.md) |
| cas/P04/T01 | COMPLETE | QUALIFIED | 固定八批 76,800 观测、384 组请求统计与 3,072 组分批中位数核对，12 份函数栈完成；细化组关闭 Newton 的 p50 仅增加约 0.52%，重复约分为首要候选热点；宿主干扰和插桩边界保留 |
| cas/P05/T00 | COMPLETE | PASS | 冻结新 0.2 功能提交 `1fb3165`；核对历史矩阵模块相同而 Context/其他性能源码不同，明确完整/API 请求、精确 QQ/完整仿射证书与适配边界，见 [矩阵记录](../history/cas/2026-10-10-matrix-performance.md) |
| cas/P05/T01 | COMPLETE | PASS | 1,059 个原矩阵 + 32 个新保留矩阵，合计 6,725 请求；固定种子/哈希/分组、Fraction/排列定义与解空间完整性检查；392 项计时请求，已知 332 例另作回归，压力与默认拒绝单列 |
| cas/P05/T02 | IN PROGRESS | QUALIFIED | 本轮 full/API、4,704 分配观测、各 240 次运行中取消、两份原生栈和 1,559 组资源边界完成；最终版 28 步功能回归 PASS；持久环境、更多错误/取消与 join 时长未补齐 |
| cas/P05/T03 | IN PROGRESS | QUALIFIED | 初始基线同输入对比 SymPy Python/FLINT、直接 FLINT、Sage 和 Giac；12 批/72 进程/1,119,744 观测与适配语义核验完成；参考比较限已测矩阵 API，非全部矩阵/会话范围 |
| cas/P05/T04 | IN PROGRESS | QUALIFIED | `6e18830` 行列式专用消元与冗余清理修正工程采用；新旧保留分别核验，控制回退完整保留。Bareiss、整数表示、缓冲复用的独立实验及组合仍待执行 |

## 下一步

1. cas/P05 补齐矩阵基础操作与持久环境生命周期，接续 64 阶求逆和控制回退；依次独立验证整数 Bareiss、按行清分母和缓冲复用，包含转换/最终规范化成本。
2. cas/P06 从 `1fb3165` 的已验能力先接入批次 A 的精确代数，再接 B/C；原 P03 三项优化在新 0.2 上的移植另作完整回归。
3. cas/P04 的无分数 GCD、保符号 Sturm、整数符号与 VAS/细化候选继续保留。每个候选独立作有限决策，组合后重新建立基线；性能、功能和 minor 升级分别判断。

## 历史检查点

新 0.2 性能检查点见本页开头；cas/P03/T16 记录历史组合。以下概述和收据描述 P02 及相邻历史实验，保留当时功能边界；`5153ed4` 是历史功能基点，当前已提交能力读功能主线和对应提交技术文档。

P02 历史检查点中的 `casxi-cas` 是普通 Rust `std` package，提供库、`eval`、`expand`、`diff`、`simplify`、`subs`、`divrem`、`gcd`、`cancel`、`at`、`factor`、`squarefree`、`roots`、`count-roots`、`refine`、`solve` 一次性命令及 `repl` 连续交互入口。该检查点使用 `num-bigint` 0.4.8、`num-rational` 0.4.2、`num-traits` 0.2.19，依赖由 Cargo.lock 固定。解析结果采用私有后序节点数组，多项式采用独立稀疏表示；符号结果是私有有界树，不强制展开或使用全局缓存。有理函数的非零条件随值保存和复用；因式分解拥有独立的系数、首一因子与重数，完整分解和平方自由结果类型分开。实根是拥有式精确值，包含重数与可细化的有理隔离区间。方程解集区分空集、有限实根和原允许域内恒等成立，精确保留所有源定义域条件；根/根数/解集可存储和查询，根与解集可继续细化，不能隐式用于标量算术。环境中的名字按当前快照解析一次，赋值完成计算与预算检查后才提交，旧结果拥有独立数据。数学/公开接口语义以实现仓库技术文档为准。

主机环境为 Rust/Cargo 1.99.0、arm64 macOS 26.5.2。基础实现见 [启动验收](../history/cas/2026-10-09-bootstrap.md)，画像与优化历史分别见 [画像验收](../history/cas/2026-10-09-resource-profiles.md)、[整数路径验收](../history/cas/2026-10-09-integer-paths.md) 和 [P01 优化验收](../history/cas/2026-10-09-m02-optimization.md)。符号、分式、环境、分解与实根分别见 [F01 验收](../history/cas/2026-10-09-symbolic-expressions.md)、[F02 验收](../history/cas/2026-10-09-rational-functions.md)、[F03 验收](../history/cas/2026-10-09-calculation-environment.md)、[F04 验收](../history/cas/2026-10-09-polynomial-factorization.md)、[F05 验收](../history/cas/2026-10-09-real-roots.md)。历史 [方程及 v0.3 验收](../history/cas/2026-10-09-real-equations.md) 绑定 99 个源码文件：debug/release 各 8 项单元、93 项集成及 7 项 doctest，共各 108 项；11 项 Python 测试、180 组独立方程与 1,880 个定义域样本、两个构建各 256 次方程/288 次实根/344 次分解 SymPy CLI 对照、全部旧回归及新增 16 组方程/会话基线通过。SymPy 仅位于组件自己的验证环境，生产依赖不变。新基线不构成 P01 冻结相对性能门的再次验收；历史加速比例不直接推广到当前二进制。调研与性能支线见 [成熟数值库与 CAS 优化方法](../../docs/research/cas-optimization.md)。

[新增代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) 绑定 P02 时的 107 个源码文件，debug/release 各 109 项 Rust 测试、17 项 Python 测试及完整验证入口 23 步通过。该次生产源码、锁定依赖与原算术测量器未变，F06 的参考 CAS 结果作为历史证据保留，画像时没有重跑 SymPy。新画像区分请求堆字节、阶段存活量和真实调用栈：近邻根的 GCD/右移叶占比约 64%–68%，多无理根的分配器叶占比约 22%–27%；当时测量发现的细化取消长延迟尚待生产优化，后续独立实验与本次整合分别见 T13/T16。所有测量范围内分配最终释放，不据此推定 RSS 或硬内存上界。

此前的 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) 交付对照工具：当时 109 个源码文件、debug/release 各 109 项 Rust 测试和 22 项 Python 测试通过。比较实验保留在 `perf/rational-comparison-candidate` / `b795a6f`，存储实验保留在 `perf/algebra-comparison-storage` / `37a4542`；该次均未验收为生产优化。全部原生/分配样本保持 work 一致和最终零保留，失败门与追加测量一并保留。有限域实验另有 29 步完整入口及三类 SymPy 对照通过，当时生产算法仍使用 P02 的冻结实现。

[七项独立实验](../history/cas/2026-10-09-algebra-experiment-series.md) 从同一生产基线分别完成条件约简、固定模数预计算、缓冲复用、比较快速路径、整数符号、公共分母及二次隔离。各候选完整功能入口与三类参考 CAS 均 PASS；五组交替对照合计 784,000 个原生、156,800 个分配及 56,000 个有效取消观测，源码/提交/日志/二进制完整性 PASS。缓冲候选本轮通过完整门，但相同实现的历史错误尾部失败未被消除，取消尾部也不构成普遍改善。整数符号的全部时间/内存门通过，24 个负载 work 变化使采用门 FAILED；公共分母和二次隔离的契约与其他失败单列。全部候选当时保留在独立本地分支，未组合，也未改变默认生产实现；本次工程接续另见 T16。

[新契约与尾部接续](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) 已完成独立数学/资源审阅、源绑定计量资格与两条六对完整实验。整数细化改善约 50%–54%，唯一错误控制 p95 增加 396.5 ns 超过 209 ns 门；按需公共分母四目标改善约 51%–63%，全 56 例时间/峰值门通过。缓冲尾部完整矩阵中 A/A 也出现回退，不能据此豁免 A/B 或旧十五对失败。该次全部细化取消停在准备缓存前的 work=23；宽度比较路径已由本轮独立实验接续。该次 56 例由少数参数化家族组成，重复样本不代表问题多样性；随后扩展语料已完成，具体结果与采用限制见本页任务表及外部语料记录。

本性能支线尚无系统 EL0/IPC 集成、硬资源隔离、并行代数算法、CAS 汇编后端或 Pi 5 验收。旧 P02 记录中积分、不等式、实复代数数、复根及多变量代数的“未实现”属于历史范围；`5153ed4` 已包含这些方向中的已提交功能，具体支持范围和剩余缺口以功能主线及该提交技术文档为准，不在此重复整套功能状态。单变量分解的经典重组可能需要指数级工作；有理 Sturm 余式存在系数增长，近邻根需要多轮细化。超限返回错误，不返回伪完整结果。环境仅在内存中持续，版本限于单个环境实例；会话/作业身份及异步旧结果过滤仍由未来调用方负责。R02 的主机数学基础与画像已闭环，但 R03、完整 CAS 和最终 CAP 目标保持各自验收；逻辑额度不是 RSS/硬内存限制，协作检查不是最坏取消时延保证。

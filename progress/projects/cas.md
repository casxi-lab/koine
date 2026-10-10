# casxi · CAS：当前状态

- 更新时间：2026-10-10（America/Los_Angeles）。
- 项目键：`cas`；实现仓库：`casxi-cas`；工作状态：IN PROGRESS。
- 计划与任务定义：[CAS 计划](../../plans/cas.md)；上层阶段 R02 在普通 Rust 主机基础范围 COMPLETE / PASS。
- 本轮功能基点：`5153ed404b8b4380767dcf5bfd08c985af6e519f`，已包含矩阵、已支持的积分/微积分、实复代数数与复根、多变量多项式及有理函数等已提交能力。功能里程碑与公开范围仍由独立功能主线及实现文档维护。本轮在 `performance-integration` / `perf/integrated-algebra-kernels` 交付三项优化，提交 `7e08e1d7aa4e356e1bf6a4c3e3c1e810e115f365`，未复制 `exact-matrices` 工作树的未提交修改。
- 当前工程接续：`cas/M10/T16` 为 COMPLETE / PASS，41 步功能验证及新组合基线完成，采用状态 ACCEPTED；工程采用有限域缓冲、整数符号 reviewed v1 与局部宽度比较，排除按需公共分母缓存。见 [三项整合记录](../history/cas/2026-10-09-integrated-algebra-kernels.md)。旧 `8eb5d97` / M09 生产身份及历史 strict 失败保留，不把本次决定称为旧性能门通过；仅本地工作，无发布/推送或设备验收。
- 相同输入参考比较：`cas/M10/T17` 为 COMPLETE / QUALIFIED，96 请求、五批共 82,400 观测及 412 组精确证书通过，独立复算 PASS。同主机完整请求 p50 的等权几何平均为 Casxi / Sage 0.3817；仅 28 项分解为 Casxi / 直接 FLINT 1.0772。范围与差距见 [参考库比较](../history/cas/2026-10-09-reference-library-comparison.md)；下一轮优先画像非首一/有理系数分解与重根计数，不由汇总倍率推定内核因果。
- Giac 同轮比较：`cas/M10/T18` 为 COMPLETE / QUALIFIED；Giac 原生精确适配、508 组联合证书、六批 121,920 观测与分位数复算通过。完整请求 Casxi / Giac p50 几何平均 0.7369，Casxi 在 65/96 项较快。具体负载与主机限制见 [Giac 比较](../history/cas/2026-10-10-giac-reference-comparison.md)，不由总体倍率推定纯内核因果。
- Giac 路径检测：cas/M28/T00 COMPLETE / PASS，T01 COMPLETE / QUALIFIED；822 项预检、八批 76,800 观测和 12 份原生栈完成，优先定位反复有理约分与无分数余式路径，详见 [路径检测](../history/cas/2026-10-10-giac-path-diagnostics.md)。本次没有采用新生产算法。
- 后续性能安排：cas/M28 接续独立根候选；cas/M29 为 v0.4 矩阵，cas/M30 为 v0.5 分批检测/比较/优化，二者 PLANNED / NOT RUN。功能移交按固定提交识别，版本范围和负载矩阵见 [后续性能计划](../../plans/cas-performance-next.md)，不由包版本推定完整 v0.5 已交付。
- v0.2 的 M03/M04/M05 全部完成主机功能验收，历史结果保留。
- 历史 v0.3 的 M06–M08 全部完成主机功能验收：完整因式分解、精确实根、保留原定义域的实数方程，以及根/解集的环境和 REPL。当时 Cargo 包版本为 0.3.0，仅本地交付，未对外发布，也未代替系统/设备验收；不以该历史范围限制最新功能基点。
- 本地项目记录已启动，Linear Project/Issue 尚未创建，本次未同步 Linear。
- 工作主线分开：功能主线独立推进；本轮消费明确的已提交功能基点，负责性能测试、三项工程整合与组合回归，不复制功能主线的完整计划/状态。前瞻验收工具位于 `test/paired-performance-acceptance` / `b6da2a2`；既有五版冻结分支及独立证据工作区见 [工作区](../WORKSPACE.md)，衔接约定见 [两条持续主线](../../plans/cas.md#两条持续主线)。[此前校准](../history/cas/2026-10-09-prospective-performance-acceptance.md) 已按冻结计划完成：新 64 例在两版各 320 请求正确性 PASS；同二进制 A/A 的 232 指标中 114 PASS、118 证据不足，候选 A/B、内存和取消重测 NOT RUN。该次未建立新的统计性能资格。
- [尾部与时序诊断](../history/cas/2026-10-09-tail-order-diagnostics.md) 已完成一次固定 24 对、三入口、每请求 400 次的同基线实验：144 个正式进程、2,227,200 个观测完整，独立复算 PASS。外部段首偏慢与宽泛 p95 波动同时存在；跨块变化不单调，实际先后没有统一偏差，整进程慢窗不能直接视为请求计算退化。诊断 COMPLETE / QUALIFIED；该诊断没有改变当时的测量资格和候选采用结论，本次工程接续另归 T16。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| cas/M00 | COMPLETE | PASS | 普通 Rust std 主机库/CLI、精确有理数、单变量展开/求导、协作预算和验证入口；仅本机 aarch64 macOS |
| cas/M01 | COMPLETE | PASS | 47 组独立答案/边界、原生计时与分配分离、阶段存活量、200 次运行中取消和五类函数采样；仅主机合成负载 |
| cas/M02 | COMPLETE | PASS | 完整请求、分配与峰值优化通过冻结门；相邻规模热点、代码生成及汇编准入评估完成；自定义汇编与设备验收仍未执行 |
| cas/M03 | COMPLETE | PASS | 多符号精确表达式、有限规范化与同时代入，Rust API 和 simplify/subs CLI；独立答案、资源边界与主机基线通过 |
| cas/M04 | COMPLETE | PASS | 单变量多项式除法/余数/首一 GCD，有理函数约分、原定义域条件和精确点求值，Rust/CLI 与独立答案通过 |
| cas/M05 | COMPLETE | PASS | 隔离变量环境、原子赋值与版本、连续交互和错误恢复、输入/结果所有权及取消契约；v0.2 主机功能验收通过 |
| cas/M06 | COMPLETE | PASS | Q[x] 平方自由与完整不可约分解、系数/重数、库/CLI/环境、独立答案与资源边界通过；仅主机 |
| cas/M07 | COMPLETE | PASS | 精确有理/代数实根、重数与闭区间计数、全局分离排序和区间细化，Rust/CLI、独立参考与资源边界通过；仅主机 |
| cas/M08 | COMPLETE | PASS | 实数多项式/有理方程、原定义域精确过滤、空集/有限解/允许域恒等解，以及类型化环境/REPL；v0.3 主机验收通过 |
| cas/M09 | COMPLETE | PASS | 56 组独立语料、原生与分配各 33,600 次观测、800 次运行中取消及 14 份真实函数栈；形成优化次序，仅主机画像 |
| cas/M10 | COMPLETE | QUALIFIED | 三项工程采用与组合回归完成，T16 PASS，建立最新功能基点上的 116 项新基线；历史 strict 失败和 A/A 证据不足保留，采用不代表所有负载非退化，公共分母仍排除 |
| cas/M28 | IN PROGRESS | QUALIFIED | 路径诊断、Newton 消融与双轮栈完成；无分数余式/符号表示、VAS/细化候选及完整采用验证待执行，见 [检测](../history/cas/2026-10-10-giac-path-diagnostics.md) |
| cas/M29 | PLANNED | NOT RUN | v0.4 矩阵语料、画像、参考比较及优化已规划；尚未执行，见 [计划](../../plans/cas-performance-next.md) |
| cas/M30 | PLANNED | NOT RUN | v0.5 按已交付功能分批接入，未移交能力保持未测；最终依赖 M27 功能移交，见 [计划](../../plans/cas-performance-next.md) |

## 已执行任务

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| cas/M00/T00 | COMPLETE | PASS | 独立 main 初始提交、英文技术文档/约定、本地钩子、Cargo.lock；真实 CLI，见 [启动验收](../history/cas/2026-10-09-bootstrap.md) |
| cas/M00/T01 | COMPLETE | PASS | 精确小数/有理数、优先级/结合性、字节诊断；固定答案与独立整数/GCD 参考对照，见启动验收 |
| cas/M00/T02 | COMPLETE | PASS | Q[x] 规范化/展开/求导、二项式公式对照；不含一般符号函数或多变量代数 |
| cas/M00/T03 | COMPLETE | PASS | 输入/结构/数值增长/工作量限制、取消标志和截止检查；不含硬 CPU/内存配额或实测取消上界 |
| cas/M00/T04 | COMPLETE | PASS | 格式/Clippy、debug/release 各 18 项集成测试及 1 项 doctest、11 组固定负载主机计时；测试源码与提交逐文件哈希对应 |
| cas/M01/T00 | COMPLETE | PASS | 38 组成功、9 组错误的确定性生成语料，独立整数/Fraction 和闭式多项式答案；验收时 debug/release 各 19 项集成测试及 1 项 doctest，见 [画像验收](../history/cas/2026-10-09-resource-profiles.md) |
| cas/M01/T01 | COMPLETE | PASS | 3 轮、每成功算例各 600 次原生/分配观测；阶段存活量和销毁后申请保留量；200 次运行中取消，测量开销单独保留 |
| cas/M01/T02 | COMPLETE | PASS | 五类本机调用栈叶采样、编译器/源码/夹具/二进制身份和优化准入门；没有以分项计时代替函数自身成本 |
| cas/M02/T00 | COMPLETE | PASS | 整数构造与算术避免冗余约分；470 组独立边界答案、原有预算/错误与工作量一致；五组对照覆盖 38 例，目标相邻规模和非目标回退门通过，见 [整数路径验收](../history/cas/2026-10-09-integer-paths.md) |
| cas/M02/T01 | COMPLETE | PASS | 系数累加、交叉约分、有界字面量转换和内联操作数栈通过全部 38 例冻结门；稠密存储原型因峰值门未采用，见 [最终优化验收](../history/cas/2026-10-09-m02-optimization.md)；[此前失败](../history/cas/2026-10-09-coefficient-memory.md) 保留 |
| cas/M02/T02 | COMPLETE | PASS | 最终二进制的六规模三轮自身采样与代码检查完成；GCD/右移通过热点筛选，便携参考、CPU/ABI、越界/抢占及整机收益门已定义；实际汇编和 Pi 5 准入 NOT RUN，见最终优化验收 |
| cas/M03/T00 | COMPLETE | PASS | 私有有界符号树与源 AST 分离；明确精确域、常数除法和非负整数符号幂，拒绝符号分母/负幂，见 [符号表达式验收](../history/cas/2026-10-09-symbolic-expressions.md) |
| cas/M03/T01 | COMPLETE | PASS | 常数折叠、和/积收集、同类项/同底幂、线性加组与稳定格式；保留符号乘积和幂，节点/宽度/深度/输出/work 均受限 |
| cas/M03/T02 | COMPLETE | PASS | 同时、部分、符号与数值代入；交换/自引用不递归替换，重用和未使用绑定也重新检查；错误后输入不变，Rust/CLI 入口通过 |
| cas/M03/T03 | COMPLETE | PASS | 320 组独立 Fraction 答案经直接/两阶段代入及原求值路径复核，全部 debug/release 与 CLI 回归通过，16 组新功能规模基线；仅主机功能验收 |
| cas/M04/T00 | COMPLETE | PASS | Q[x] 商余、首一 GCD 和精确点求值；320 组独立稠密 Fraction 答案、重因子/零/常数/有理系数、增长与工作边界通过，见 [有理函数验收](../history/cas/2026-10-09-rational-functions.md) |
| cas/M04/T01 | COMPLETE | PASS | 互素分子/首一分母与原非零条件一并保留；嵌套除法、负幂、零次幂和零乘积不丢失禁用点；接收请求重新检查条件及资源 |
| cas/M04/T02 | COMPLETE | PASS | divrem/gcd/cancel/at 和 Rust API，576 组独立函数值/定义域检查；debug/release、CLI、11 项 Python 测试及新增 16 组基线 PASS；仅主机 |
| cas/M05/T00 | COMPLETE | PASS | 立即赋值、查询/清除、环境隔离、版本和单次修改原子性；320 条独立 Fraction 状态转换、陈旧请求/版本溢出/所有不足预算回滚通过，见 [环境与交互验收](../history/cas/2026-10-09-calculation-environment.md) |
| cas/M05/T01 | COMPLETE | PASS | repl 连续数学命令、let/get/vars/clear、数学与语法错误恢复、退出/EOF、有界输入与 UTF-8 拒绝；原一次性命令与真实主机 PTY 通过 |
| cas/M05/T02 | COMPLETE | PASS | 带输入/环境/提交版本的拥有式结果、域条件复用、请求/取消边界及未来组件契约；debug/release 各 73 项、11 项 Python 测试及全部基线 PASS，包版本 0.2.0 |
| cas/M06/T00 | COMPLETE | PASS | 单位与首一因子/重数、零/常数约定、独立平方自由与不可约结果类型、接收限制和重组通过，见 [因式分解验收](../history/cas/2026-10-09-polynomial-factorization.md) |
| cas/M06/T01 | COMPLETE | PASS | 本原整数化、良素数、Berlekamp、线性多因子 Hensel、带界精确重组；非首一、坏素数与模域可分但 Q 上不可约算例通过 |
| cas/M06/T02 | COMPLETE | PASS | factor/squarefree 的库、CLI、REPL 和拥有式环境；存储/复用重数、赋值失败回滚、旧域条件拒绝及真实主机 PTY 通过 |
| cas/M06/T03 | COMPLETE | PASS | 320 组独立因子构造，SymPy 在 debug/release 各 344 次 CLI 对照且零资源拒绝；有限域穷举、84 项 Rust 测试、11 项 Python 与新 16 组基线通过 |
| cas/M07/T00 | COMPLETE | PASS | 私有实根表示、有理单点或首一不可约多项式与严格隔离区间、重数/顺序、零多项式拒绝及闭区间端点契约，见 [实根验收](../history/cas/2026-10-09-real-roots.md) |
| cas/M07/T01 | COMPLETE | PASS | 平方自由 Sturm 计数、完整因式分解后隔离、跨因子分离排序及不可变细化；重根、近邻根、无实根、预算/位数/取消通过 |
| cas/M07/T02 | COMPLETE | PASS | 库与 roots/count-roots/refine 一次性 CLI、接收限制、192 组独立根式构造、debug/release 各 288 次 SymPy 根对照与 93 项 Rust 测试、新 16 组规模基线通过 |
| cas/M08/T00 | COMPLETE | PASS | 多项式/有理方程与完整原定义域、空集/有限解/恒等解；有理点精确求值、无理根最小多项式整除过滤，见 [实数方程验收](../history/cas/2026-10-09-real-equations.md) |
| cas/M08/T01 | COMPLETE | PASS | 根/根数/解集的拥有式环境值、CLI/REPL 连续计算、版本与原子提交；拒绝集合算术，保留捕获变量/定义域，超限和运行中取消不覆盖旧值 |
| cas/M08/T02 | COMPLETE | PASS | 180 组独立方程、1,880 个定义域样本，debug/release 各 256 次 SymPy 方程对照、各 108 项 Rust 测试及全部旧回归通过；真实 PTY、新 16 组基线与 v0.3 主机交付 |
| cas/M09/T00 | COMPLETE | PASS | 13 类成功负载各四规模及 4 类错误，独立因子/根/域答案；测量器拒绝缺失、污染及生命周期异常，见 [代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) |
| cas/M09/T01 | COMPLETE | PASS | 每例每模式 3 轮共 600 次观测，七阶段分配/峰值/释放、work 与工具开销；四类各 200 次取消，十万位细化 API 返回 p99 约 16.09 ms 的边界单独保留 |
| cas/M09/T02 | COMPLETE | PASS | 七类相邻规模共 14 份原生函数栈和源码/二进制哈希；比较规范化、有限域临时存储与 GCD/右移候选已排序，尚无本轮生产优化收益或设备汇编验收 |
| cas/M10/T00 | COMPLETE | PASS | 比较候选通过独立顺序、所有选定 work/位数边界与错误优先级检查；生产收益验收另归 T02，见 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) |
| cas/M10/T01 | COMPLETE | PASS | 有限域候选通过 600 组独立商余/GCD、全部选定不足额度与旧路径对照、全量回归和参考 CAS；完整性能验收另归 T02 |
| cas/M10/T02 | COMPLETE | FAILED | 历史比较五对未达标，存储十五对仍有两个错误 p95 失败；旧门结果保持 FAILED，工程采用与组合改由明确授权的 T16 完成 |
| cas/M10/T03 | COMPLETE | FAILED | 三项独立实现、功能和全负载测量完成；条件/预计算目标 p50 慢约 1%–4%，缓冲本轮快约 13%–16%且分配减少约 56%–57%，仅缓冲本轮全门 PASS |
| cas/M10/T04 | COMPLETE | FAILED | 全部功能 PASS；近邻根小整数交叉积命中约 87%–89%，位长零命中；目标 p50 仅改善约 2%且 p95 回退，完整门 FAILED |
| cas/M10/T05 | COMPLETE | FAILED | 三项数学及全负载观测完成；整数符号快约 52%–55%，仅 work 契约阻止采用；公共分母另有控制/峰值失败，二次隔离快约 13%–18%但契约与错误 p95 失败 |
| cas/M10/T06 | COMPLETE | FAILED | 七项各 29 步功能/参考验证 PASS、全部 56 例及四类取消收齐，证据完整性 PASS；本轮全门 1 PASS / 6 FAILED，保留全部失败与历史边界，见 [七项实验记录](../history/cas/2026-10-09-algebra-experiment-series.md) |
| cas/M10/T07 | COMPLETE | PASS | 整数符号新资源契约、高次数/高位数与不足预算/优先级通过；29 步、debug/release 各 118 Rust 与 34 Python PASS；完整性能结果另见 T10 |
| cas/M10/T08 | COMPLETE | PASS | 首个有限端点才准备、原子失败/复用/更严接收限制通过；29 步与各 121 Rust PASS，近邻根/细化目标快约 51%–63%，count 规模 8 峰值恢复基线；限当前 56 例 |
| cas/M10/T09 | COMPLETE | QUALIFIED | 27 组/324 进程及 460,800 观测收齐并独立重算；完整 A/B 与部分 A/A 错误尾部越门，说明上下文敏感，未建立分配器因果或采用资格 |
| cas/M10/T10 | COMPLETE | FAILED | 两候选全量参考 PASS，六对完整负载及四类取消收齐；整数 1 个错误 p95 失败、按需分母时间/峰值 PASS，该次未覆盖的压力取消/外部语料现见 T12/T13；历史见 [新契约与尾部验收](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) |
| cas/M10/T11 | COMPLETE | PASS | 2,325 个不同多项式、11,625 请求，固定来源/许可/分组/40 性能对；独立系数与分组审计、生成复现、框架与 29 步回归 PASS，具体测试结果另归 T12 |
| cas/M10/T12 | COMPLETE | FAILED | 五版 58,125 请求无错误答案/未验证项；公共分母在保留集 T64 的 roots/solve 由成功退化为超限。四候选各完成 40 项请求的六对对照，均有时间回退，公共分母另有两项峰值退化，见外部语料记录 |
| cas/M10/T13 | COMPLETE | FAILED | 数学/资源与 29 步回归、旧 56 例完整输出一致性 PASS；细化取消 p99 从 98.9 ms 降至 37.9 us，旧正常负载仍有一项 p95 回退，扩展对照也未过门，该次候选未采用 |
| cas/M10/T14 | COMPLETE | QUALIFIED | 前瞻工具与新 64 例验证完成；固定 48 对 × 3 测量入口的 A/A 收齐，232 指标中 114 PASS、118 证据不足。本轮有限实验已完成，测量资格未建立；A/B、分配与取消 NOT RUN，该次候选未采用，见 [校准记录](../history/cas/2026-10-09-prospective-performance-acceptance.md) |
| cas/M10/T15 | COMPLETE | QUALIFIED | 47 项工具测试、150 命令及 450 原始文件完整性通过；24 对同基线、四块六排列及全部 116 请求收齐并独立复算。外部首样本尾部权重 43.87%，实际后/先 p95 中央 90% 为 -38.85%～+104.02%；没有统一顺序方向或已验证系统因果，未建立新的采用资格，见 [尾部与时序诊断](../history/cas/2026-10-09-tail-order-diagnostics.md) |
| cas/M10/T16 | COMPLETE | PASS | 三项优化提交 `7e08e1d`；41 步、debug/release 各 221 Rust、34 Python 与四类参考 PASS；11,945 外部/已知回归请求无新增错误或超限，116 项新基线、69,600 原生/37,200 分配及 800 取消完整，所有请求堆释放。ACCEPTED 工程采用，旧 strict 失败不改写，见 [整合记录](../history/cas/2026-10-09-integrated-algebra-kernels.md) |
| cas/M10/T17 | COMPLETE | QUALIFIED | 相同 96 请求与五种实现、25 进程和 82,400 观测完整；精确证书、身份与独立统计复算 PASS。限已揭示的主机完整请求，直接 FLINT 只测 28 项分解；全压力重复计时、纯内核和内存比较未运行，见 [参考库比较](../history/cas/2026-10-09-reference-library-comparison.md) |
| cas/M10/T18 | COMPLETE | QUALIFIED | Giac 补充 114 项边界/输入核验与六实现 508 组精确证书 PASS；固定 36 进程、121,920 观测收齐，508 项 p50/p95 和 3,048 项分批 p50 复算一致。限指定版本和主机完整请求，全压力、纯内核及跨库内存未测，见 [Giac 比较](../history/cas/2026-10-10-giac-reference-comparison.md) |
| cas/M28/T00 | COMPLETE | PASS | 固定源码/库和精确证书；822 项预检通过，Casxi 插桩前后输出/work 一致，Giac 开启版匹配原库、关闭版独立验根；见 [路径检测](../history/cas/2026-10-10-giac-path-diagnostics.md) |
| cas/M28/T01 | COMPLETE | QUALIFIED | 固定八批 76,800 观测、384 组请求统计与 3,072 组分批中位数核对，12 份函数栈完成；细化组关闭 Newton 的 p50 仅增加约 0.52%，重复约分为首要候选热点；宿主干扰和插桩边界保留 |

## 当前整合入口与历史检查点

当前整合基点与状态见本页开头及 T16。以下实现概述和收据描述的是 M09 及相邻历史实验，保留当时功能边界；最新已提交能力以 `5153ed4` 的 README 和技术文档为准，本页不代替功能主线的完整交付记录。

M09 历史检查点中的 `casxi-cas` 是普通 Rust `std` package，提供库、`eval`、`expand`、`diff`、`simplify`、`subs`、`divrem`、`gcd`、`cancel`、`at`、`factor`、`squarefree`、`roots`、`count-roots`、`refine`、`solve` 一次性命令及 `repl` 连续交互入口。该检查点使用 `num-bigint` 0.4.8、`num-rational` 0.4.2、`num-traits` 0.2.19，依赖由 Cargo.lock 固定。解析结果采用私有后序节点数组，多项式采用独立稀疏表示；符号结果是私有有界树，不强制展开或使用全局缓存。有理函数的非零条件随值保存和复用；因式分解拥有独立的系数、首一因子与重数，完整分解和平方自由结果类型分开。实根是拥有式精确值，包含重数与可细化的有理隔离区间。方程解集区分空集、有限实根和原允许域内恒等成立，精确保留所有源定义域条件；根/根数/解集可存储和查询，根与解集可继续细化，不能隐式用于标量算术。环境中的名字按当前快照解析一次，赋值完成计算与预算检查后才提交，旧结果拥有独立数据。数学/公开接口语义以实现仓库技术文档为准。

主机环境为 Rust/Cargo 1.99.0、arm64 macOS 26.5.2。基础实现见 [启动验收](../history/cas/2026-10-09-bootstrap.md)，画像与优化历史分别见 [画像验收](../history/cas/2026-10-09-resource-profiles.md)、[整数路径验收](../history/cas/2026-10-09-integer-paths.md) 和 [M02 优化验收](../history/cas/2026-10-09-m02-optimization.md)。符号、分式、环境、分解与实根分别见 [M03 验收](../history/cas/2026-10-09-symbolic-expressions.md)、[M04 验收](../history/cas/2026-10-09-rational-functions.md)、[M05 验收](../history/cas/2026-10-09-calculation-environment.md)、[M06 验收](../history/cas/2026-10-09-polynomial-factorization.md)、[M07 验收](../history/cas/2026-10-09-real-roots.md)。历史 [方程及 v0.3 验收](../history/cas/2026-10-09-real-equations.md) 绑定 99 个源码文件：debug/release 各 8 项单元、93 项集成及 7 项 doctest，共各 108 项；11 项 Python 测试、180 组独立方程与 1,880 个定义域样本、两个构建各 256 次方程/288 次实根/344 次分解 SymPy CLI 对照、全部旧回归及新增 16 组方程/会话基线通过。SymPy 仅位于组件自己的验证环境，生产依赖不变。新基线不构成 M02 冻结相对性能门的再次验收；历史加速比例不直接推广到当前二进制。调研与性能支线见 [成熟数值库与 CAS 优化方法](../../docs/research/cas-optimization.md)。

[新增代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) 绑定 M09 时的 107 个源码文件，debug/release 各 109 项 Rust 测试、17 项 Python 测试及完整验证入口 23 步通过。该次生产源码、锁定依赖与原算术测量器未变，M08 的参考 CAS 结果作为历史证据保留，画像时没有重跑 SymPy。新画像区分请求堆字节、阶段存活量和真实调用栈：近邻根的 GCD/右移叶占比约 64%–68%，多无理根的分配器叶占比约 22%–27%；当时测量发现的细化取消长延迟尚待生产优化，后续独立实验与本次整合分别见 T13/T16。所有测量范围内分配最终释放，不据此推定 RSS 或硬内存上界。

此前的 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) 交付对照工具：当时 109 个源码文件、debug/release 各 109 项 Rust 测试和 22 项 Python 测试通过。比较实验保留在 `perf/rational-comparison-candidate` / `b795a6f`，存储实验保留在 `perf/algebra-comparison-storage` / `37a4542`；该次均未验收为生产优化。全部原生/分配样本保持 work 一致和最终零保留，失败门与追加测量一并保留。有限域实验另有 29 步完整入口及三类 SymPy 对照通过，当时生产算法仍使用 M09 的冻结实现。

[七项独立实验](../history/cas/2026-10-09-algebra-experiment-series.md) 从同一生产基线分别完成条件约简、固定模数预计算、缓冲复用、比较快速路径、整数符号、公共分母及二次隔离。各候选完整功能入口与三类参考 CAS 均 PASS；五组交替对照合计 784,000 个原生、156,800 个分配及 56,000 个有效取消观测，源码/提交/日志/二进制完整性 PASS。缓冲候选本轮通过完整门，但相同实现的历史错误尾部失败未被消除，取消尾部也不构成普遍改善。整数符号的全部时间/内存门通过，24 个负载 work 变化使采用门 FAILED；公共分母和二次隔离的契约与其他失败单列。全部候选当时保留在独立本地分支，未组合，也未改变默认生产实现；本次工程接续另见 T16。

[新契约与尾部接续](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) 已完成独立数学/资源审阅、源绑定计量资格与两条六对完整实验。整数细化改善约 50%–54%，唯一错误控制 p95 增加 396.5 ns 超过 209 ns 门；按需公共分母四目标改善约 51%–63%，全 56 例时间/峰值门通过。缓冲尾部完整矩阵中 A/A 也出现回退，不能据此豁免 A/B 或旧十五对失败。该次全部细化取消停在准备缓存前的 work=23；宽度比较路径已由本轮独立实验接续。该次 56 例由少数参数化家族组成，重复样本不代表问题多样性；随后扩展语料已完成，具体结果与采用限制见本页任务表及外部语料记录。

本性能支线尚无系统 EL0/IPC 集成、硬资源隔离、并行代数算法、CAS 汇编后端或 Pi 5 验收。旧 M09 记录中积分、不等式、实复代数数、复根及多变量代数的“未实现”属于历史范围；`5153ed4` 已包含这些方向中的已提交功能，具体支持范围和剩余缺口以功能主线及该提交技术文档为准，不在此重复整套功能状态。单变量分解的经典重组可能需要指数级工作；有理 Sturm 余式存在系数增长，近邻根需要多轮细化。超限返回错误，不返回伪完整结果。环境仅在内存中持续，版本限于单个环境实例；会话/作业身份及异步旧结果过滤仍由未来调用方负责。R02 的主机数学基础与画像已闭环，但 R03、完整 CAS 和最终 CAP 目标保持各自验收；逻辑额度不是 RSS/硬内存限制，协作检查不是最坏取消时延保证。

## 下一步

1. 按 cas/M28/T02 分别验证多项式 GCD/保符号 Sturm 的无分数路径，以及单因子整数符号表示、端点符号复用。当前三个重点负载的原生 GCD/移位叶占比约 68%–73%；阶段与调用边界见 [检测](../history/cas/2026-10-10-giac-path-diagnostics.md)。
2. VAS 与保区间 Newton 按 T03 独立实验；不得预期 Newton 单独解释此前 Giac 全组优势。保留已揭示语料、T64 资源反例、全部控制和有限停止规则，候选通过后再组合。
3. 接续 cas/M29 的 v0.4 矩阵分层语料、内存/取消与 FLINT/Sage/SymPy/Giac 比较；再按 cas/M30 的 A/B/C 批次覆盖 v0.5，完整方法见 [后续性能计划](../../plans/cas-performance-next.md)。这些新增功能性能实验尚未运行。
4. 所有收益基于同一功能提交上的独立对照；M10 组合 `7e08e1d` 继续作为当前根路径基线。功能升级后另建并验证组合基线，不累加历史加速比例。
5. 功能、System 标准库与作业接口分别推进；GCD/移位和未来汇编仍保留便携参考、CPU/ABI/边界/抢占及设备完整请求验收要求。

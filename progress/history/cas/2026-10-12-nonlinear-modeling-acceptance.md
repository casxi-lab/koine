# 2026-10-12 非线性建模与求解综合验收

cas/F32–F40 在本记录声明的普通 Rust `std` 主机范围 COMPLETE / PASS。范围为实模型/向量微分、局部求根与根盒证据、加权拟合/局部优化、显式/隐式初值、参数敏感度和动态拟合。功能批次按 0.4 引入 alpha 管理；本记录不把主机功能结果扩展到设备、System/EL0、GUI、硬隔离、并行或性能成熟度。

## 固定来源与收据

- CAS 工作树 `projects/calculator/worktrees/casxi-cas/nonlinear-modeling`，分支 `feat/nonlinear-modeling`。
- 起点 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9`；本地最终实现 `da8a9af6cd6404537314cd772216eebd8fef107e`，开发包 `0.4.0-dev.1`。
- 前置实现检查点 `753b992fd0f90f9e14ac31c9ed8b559e86b76f24`（F32–F36）和 `e4eefe91203fd52f581abd720751301ebe5f090c`（F37）保持；[原检查点](2026-10-12-nonlinear-checkpoint.md) 不改写。
- 最终收据 `artifacts/validation/20261012T183832.193182Z/summary.json`，SHA-256 `6b1551749684a41dfc75999133db615bdf6cab172ee7612492f8430ea5e61b3f`。
- 源码清单 SHA-256 `b43173955cf1432eb60ac62091ecbecd98f8b66d5d1563a88a5a3679e7727f01`；506 个源文件/暂存 blob 已逐项核对，绑定记录在同目录 `commit-binding.json`。
- 资源原件 `nonlinear-resources.json` 已复制到同一验证目录，SHA-256 `a203931c6f48c7970e679a0758f59dfa80ef64fb71b861c55736b9f55bbf85a2`。收据保存实际源码/工具/参考包/可执行文件身份；顶层 artifacts 后续覆盖不替换这份原件。
- 全部修改只提交本地；未推送、合并、标记 RC/tag、创建 Release 或写入 Linear。包发布也未发生。

旧尝试 `artifacts/validation/20261012T175914.419405Z/summary.json` 在 debug 构建时由本任务主动以 SIGTERM 中断，用于补齐平衡点敏感度的独立精度/缩放选项快照；该收据保持 FAILED，原因保存在其 `interruption.json`。本记录只消费后续完整通过的固定源码收据。

另一次尝试 `artifacts/validation/20261012T180850.331075Z/summary.json` 的 debug 构建通过，debug 测试因 Repository 可用空间及 I/O 压力主动中断；该收据保持 FAILED，原因与进程组记录在其 `interruption.json`。盘余量一度降至约 959 MiB；回收本任务可再生的旧缓存后，在本机临时目录以相同构建选项从零构建并完整重验。验收后已恢复普通 target 目录，保留与最终收据逐字节匹配的 debug/release CLI 及资源采集程序，临时缓存已经删除；位置、摘要与回收记录见 `artifacts/build-cache-location.json`。源码、原始收据及其他任务文件不变；该操作不构成性能采用或计时比较。

## 已执行验证

复现：`.venv/bin/python scripts/validate.py --functional-only --with-all-references --correctness-timeout-seconds 1800`。

- 84 步全部 PASS，`source_unchanged=true`；debug/release 分别 460/460 项 Rust 测试（含 doctest）。
- 25 组独立参考在两种构建均通过，包含旧 F00–F31；真实 PTY 在 debug/release 分别通过 470/470 条命令，原始终端文本保存于两份 `matrix-pty-*.json/.log`。
- 新参考分组：模型/非线性、根盒、拟合/优化、显式 IVP、刚性 IVP、敏感度。外部参考固定 SymPy 1.14.0、mpmath 1.3.0、python-flint 0.9.0、NumPy 2.5.4、SciPy 1.17.0；只用于仓库自己的 `.venv` 验证，不是 Rust 运行依赖。
- 格式、默认/全特性 Clippy、Python 检查、独立夹具、本地文档链接及全入口回归通过。
- 三条组合流程分别由 `nonlinear_workflows`、`fitting_optimization_environment`、`sensitivity_environment` 与真实 PTY 覆盖：候选求根→盒证书；加权拟合→原目标优化；轨迹→敏感度→动态拟合。

## 方法与证据审计

| 范围 | 验收内容和结论边界 |
| --- | --- |
| cas/F32 | 拥有式实模型、结构化微分、点/盒/保守稀疏 Jacobian；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F33 | 阻尼 Newton/LM、尺度、秩与原残差诊断；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F34 | Krawczyk 根盒证书、覆盖树、未知区域及证据去重；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F35 | 非负加权 QR/LM、不可辨识方向及拥有式预测；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F36 | BFGS、有限盒投影、活动集及保守线搜索；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F37 | DP5(4)、匹配稠密输出、连续事件和轨迹接续；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F38 | 后向 Euler/BDF2、隐式残差及显式选择的稠密 LU/稀疏 LU/GMRES；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F39 | 平衡线性化、初值依参的前向敏感度与动态拟合；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |
| cas/F40 | 三条组合流程、全参考回归、资源移交及候选资格审计；具体完成任务见 [功能任务表](../../projects/cas-features.md#已执行任务) |

Newton/LM 的小残差不证明根存在或唯一。根盒证书依赖原函数与导数的区间/C1 能力；未分类区域保留，根盒成立与搜索完整性分开。最小二乘和优化只报告声明的局部停止/秩/一阶残差，不作全局、极小值、唯一参数或统计置信声明。

DP 使用独立精确系数/五阶参考；Euler/BDF2 验证一/二阶、刚性多尺度及非线性制造解。Euler 包含半步连续输出差异，避免近零端点隐藏刚性瞬态；BDF2 两次 Euler 起步、受限步长比和短末步重启；每次状态/步长变化重建数值因子，没有隐式稠密回退。隐式残差、离散局部估计和舍入诊断独立。

敏感度包含参数依赖初值，固定时间导数按状态/参数顺序保存。平衡点仅给原候选处的局部线性化，名义条件数不是正则性证明。动态拟合复用 F35 的加权 QR/LM，以两档容差、较细局部/舍入估计和初值求值宽度协调内外层误差；最多三次收紧。经验噪声区间不是严格轨迹包络，内层不完整或噪声未满足要求返回错误，不把它当成拟合收敛。

审计修正了优化接受门：位移使用精确差值，Armijo 阈值用区间下界；既有优化和全部旧功能重新验证。数值 ODE 使用 `IvpMethod`/`IvpOperation`，原符号 ODE 名称保留。新增 Rust `Value`/`Operation` 枚举要求外部 exhaustive match 更新；无稳定二进制 ABI 或序列化承诺。完整英文方法域、API、迁移与复现说明在组件 `docs/nonlinear-workflows.md` 及其链接专题。

## 资源移交

独立分配计数器记录整个请求的 requested heap bytes，包含保留结果和已释放中间对象的峰值；不把它当成 RSS、allocator 元数据或任意外部库分配。所有八组负载释放后 `live_bytes=0`，无 scope 外释放。下面取本次固定资源收据：

| 固定负载 | work units | 峰值 requested bytes | 结果保留 requested bytes |
| --- | ---: | ---: | ---: |
| root | 496256 | 23165 | 5632 |
| root-box | 33049 | 21532 | 6219 |
| fit | 4538897 | 35707 | 12461 |
| optimize | 2320628 | 28842 | 6312 |
| explicit-ivp | 1978899 | 46904 | 24348 |
| dense-implicit | 14546136 | 39361 | 5979 |
| sparse-implicit | 39404949 | 110629 | 17577 |
| dynamic-fit | 12525221 | 65965 | 24623 |

每项原件包含完整输入、方法、状态/参数维数和 64-bit 精度。稀疏示例以 8 状态、稠密维度上限 2 完成；Rust 专项另检填充额度、GMRES 和 6 维增广敏感度在稠密上限 1 下取样。符号元数据可能随声明数增长，不据此声称大规模稀疏性能。

八项取消观察先看到数值请求完成，再对共享同一 Context 的重复嵌套请求取消，旧绑定与版本均保留；取消至线程回收的本次观察范围为 20541–86000 ns。该范围不证明取消发生于某个指定原语内部，也不是实时上界。原始数据可供独立 P 主线扩大规模、层级计时、采样与候选对照；本任务未采用性能优化或宣布并行收益。

## 候选资格决定与后续

F32–F40 的主机功能 alpha 门已完成，可以移交固定功能提交进行两条主线整合。**当前保持 `0.4.0-dev.1`，不提升 RC，也不宣布完整 0.4 发布资格。** 0.4 还承担 0.3 矩阵批次的详细基准、0.2 批次的首轮优化及既有成熟功能回归；本功能分支没有把独立 P 主线的结果整合并在此精确候选上重审。这是按 [版本规则](../../../plans/cas-versions.md#功能批次与发布资格) 作出的资格边界，功能通过不代替发布审阅。

非线性批次的详细基准与首轮优化依同一三阶段规则分别归 0.5、0.6；这只延续性能责任，不预分配那些版本的新功能。正式推送/合并/候选与发布、System/设备接入、严格全轨迹、DAE/一般约束/全局优化及事件时间敏感度均保持各自授权与验收边界。

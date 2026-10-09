# casxi · CAS：当前状态

- 更新时间：2026-10-09（America/Los_Angeles）。
- 项目键：`cas`；实现仓库：`casxi-cas`；工作状态：IN PROGRESS。
- 计划与任务定义：[CAS 计划](../../plans/cas.md)；上层阶段 R02 在普通 Rust 主机基础范围 COMPLETE / PASS。
- 当前候选：`perf/coefficient-accumulation` / `968815851c85d6b47eae038f81f9def536571685`；核对时工作区干净，仅本地提交，无远程/submodule。最近通过完整优化门的基线仍为 T00 `76bcf6c14827a2a177cca6d41a13a128be1d3a8e`；初始 main 基线 `455ee23` 保留。
- 本地项目记录已启动，Linear Project/Issue 尚未创建，本次未同步 Linear。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| cas/M00 | COMPLETE | PASS | 普通 Rust std 主机库/CLI、精确有理数、单变量展开/求导、协作预算和验证入口；仅本机 aarch64 macOS |
| cas/M01 | COMPLETE | PASS | 47 组独立答案/边界、原生计时与分配分离、阶段存活量、200 次运行中取消和五类函数采样；仅主机合成负载 |
| cas/M02 | IN PROGRESS | FAILED | T00 已通过；T01 数学与内存检查通过，但整数控制负载的 p95 未过冻结回退门；T02 尚未执行 |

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
| cas/M02/T01 | IN PROGRESS | FAILED | 系数原位累加、交叉约分、临时操作数栈及稀疏/稠密原型对照已完成；20 对进程合并后 32/256 位整数乘法 p95 回退仍超门，候选未获性能验收，见 [系数与内存候选记录](../history/cas/2026-10-09-coefficient-memory.md) |

## 当前检查点

`casxi-cas` 0.1.0 是普通 Rust `std` package，提供库与 `eval`、`expand`、`diff` 命令。当前使用 `num-bigint` 0.4.8、`num-rational` 0.4.2、`num-traits` 0.2.19，传递依赖和校验和由 Cargo.lock 固定。表达式采用私有后序节点数组，多项式采用独立稀疏表示；数学/公开接口语义以实现仓库技术文档为准。

主机环境为 Rust/Cargo 1.99.0、Apple M2 Pro / 16 GiB / aarch64 macOS。基础实现见 [启动验收](../history/cas/2026-10-09-bootstrap.md)；初始画像与函数样本见 [画像验收](../history/cas/2026-10-09-resource-profiles.md)，T00 已验收版本见 [整数路径验收](../history/cas/2026-10-09-integer-paths.md)。当前候选的源码绑定、冻结对照及取消复核见 [系数与内存候选记录](../history/cas/2026-10-09-coefficient-memory.md)；debug/release 各 2 项单元测试、24 项集成测试及 1 项 doctest 通过。有理系数展开与长表达式内存已有实测收益，但未通过全部非目标回退门，不能称为完整优化验收；合成负载不代表真实用户流量或 Pi 5 性能。

尚无系统 EL0/IPC 集成、硬资源隔离、真实并行、CAS 汇编后端或 Pi 5 验收；一般化简、多变量/有理函数、因式分解、求解、积分和近似/超越函数也未实现。R02 的主机数学基础与画像已闭环，但 R03、完整 CAS 和最终 CAP 目标保持各自验收；申请字节数不是 RSS 或硬内存额度，取消观测最大值不是最坏时延保证。

## 下一步

1. `cas/M02/T01`：从冻结的 T00 与当前候选二进制定位 32/256 位整数乘法的尾部回退，区分求值路径、分配器/负载次序与代码生成的影响。修正须有可复现依据，再以全部 38 例重验；不删失败样本或放宽阈值，当前候选保持未验收。
2. `cas/M02/T02`：依赖 T01 完成，尚未开始；在最终已验收版本的剩余热点上检查两个相邻规模的移位/GCD/limb 自身成本与编译器输出，再给出汇编准入结论；沿用普通 Rust 参考与设备独立验收。
3. 平台接入按 System 标准库和作业接口进度独立安排；尚未实际消费 CAS 前不增加 submodule 或跨仓路径依赖。

# casxi · CAS：当前状态

- 更新时间：2026-10-09（America/Los_Angeles）。
- 项目键：`cas`；实现仓库：`casxi-cas`；工作状态：IN PROGRESS。
- 计划与任务定义：[CAS 计划](../../plans/cas.md)；上层阶段 R02 在普通 Rust 主机基础范围 COMPLETE / PASS。
- 实现基线：`perf/integer-rational-paths` / `76bcf6c14827a2a177cca6d41a13a128be1d3a8e`；核对时工作区干净，仅本地提交，无远程/submodule；初始 main 基线 `455ee23` 保留。
- 本地项目记录已启动，Linear Project/Issue 尚未创建，本次未同步 Linear。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| cas/M00 | COMPLETE | PASS | 普通 Rust std 主机库/CLI、精确有理数、单变量展开/求导、协作预算和验证入口；仅本机 aarch64 macOS |
| cas/M01 | COMPLETE | PASS | 47 组独立答案/边界、原生计时与分配分离、阶段存活量、200 次运行中取消和五类函数采样；仅主机合成负载 |
| cas/M02 | IN PROGRESS | QUALIFIED | T00 整数路径通过主机正确性与冻结性能门；T01 系数累加/内存、T02 代码生成与汇编准入尚未执行 |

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

## 当前检查点

`casxi-cas` 0.1.0 是普通 Rust `std` package，提供库与 `eval`、`expand`、`diff` 命令。当前使用 `num-bigint` 0.4.8、`num-rational` 0.4.2、`num-traits` 0.2.19，传递依赖和校验和由 Cargo.lock 固定。表达式采用私有后序节点数组，多项式采用独立稀疏表示；数学/公开接口语义以实现仓库技术文档为准。

主机环境为 Rust/Cargo 1.99.0、Apple M2 Pro / 16 GiB / aarch64 macOS。基础实现见 [启动验收](../history/cas/2026-10-09-bootstrap.md)；冻结画像与函数样本见 [画像验收](../history/cas/2026-10-09-resource-profiles.md)，当前源码绑定、正确性/性能对照和取消尾部复核见 [整数路径验收](../history/cas/2026-10-09-integer-paths.md)。当前 debug/release 各 22 项集成测试及 1 项 doctest 通过。一般有理系数高次展开仍无明确收益，保留为下一步热点；合成负载不代表真实用户流量或 Pi 5 性能。

尚无系统 EL0/IPC 集成、硬资源隔离、真实并行、CAS 汇编后端或 Pi 5 验收；一般化简、多变量/有理函数、因式分解、求解、积分和近似/超越函数也未实现。R02 的主机数学基础与画像已闭环，但 R03、完整 CAS 和最终 CAP 目标保持各自验收；申请字节数不是 RSS 或硬内存额度，取消观测最大值不是最坏时延保证。

## 下一步

1. `cas/M02/T01`：以当前整数优化版本冻结新画像，重新定位有理系数展开、系数累加、临时分配和长表达式存储；继续验证抵消、规范形式、峰值、回收和原有预算。
2. `cas/M02/T02`：在前两项后的剩余热点上检查移位/GCD/limb 的自身成本与编译器输出，再给出汇编准入结论；沿用普通 Rust 参考与设备独立验收。
3. 平台接入按 System 标准库和作业接口进度独立安排；尚未实际消费 CAS 前不增加 submodule 或跨仓路径依赖。

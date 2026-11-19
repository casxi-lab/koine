# Python／Lean 系统接口与测试对应

日期：2026-10-12（America/Los_Angeles）。system/M14/T00、M07/T00 的 E07 所选语义子范围，以及 M08/T00 的运行时所有权约束；整体继续 IN PROGRESS / QUALIFIED。

system 本地提交 `608ba81563c608bf082120a3afd7584b32136931`，1,005 个 Git 文件与冻结验证输入逐项一致。本批没有修改内核、用户镜像或构建配置。

## 已核对的范围

固定 MicroPython 1.27.0／`78ff170de9e32c79db6e64d3e33d2bd60002bdcd` 与 Lean 4.34.1／`5045d0056413266e57c625dcd7c365b10e377c52`。17 项要求绑定到准确源码、测试锚点与 fixture 字节：MicroPython 八项、18 个直接输入文件、七条测试引用；Lean 九项、25 个直接输入文件、九条测试引用，其中 `taskState.lean` 在两个要求中重复引用。另保留 85 个 fixture 文件记录；直接输入和 fixture 存在重叠，不相加为独立文件数。

要求覆盖线程／TLS、GC 根、锁与等待、异常、文件导入、时钟／熵、FFI／可执行内存，以及 Lean 的分配／原子所有权、映射文件、子进程和本地 Lake 编译。原生接口约束补充到 system 并发契约：运行时 GC／取消确认与内核抢占分开；线程共享锁和析构状态不能靠任意单线程强杀后继续使用；worker、专用线程与外部回调继续计入同一父额度。

候选测试必须另外满足工具、配置、真实 worker 数及非 SKIP 条件。MicroPython `thread_gc1.py` 允许额外线程创建全部失败，因此只见成功输出不能证明跨线程 GC。Lean `task_test_io.lean` 在开头 `#exit`，记录为 DISABLED，不能计入任务执行覆盖；主动任务状态与 CancelToken 用例分别绑定。栈溢出用例要求非零退出和 abort 诊断，其初始化／预期输出／禁解释标记单独绑定。

四项要求没有已审查的对应测试，明确保留 unmapped：MicroPython 熵、条件原生代码分配，以及 Lean 分配／原子所有权、映射模块寿命。未用无关算术或编译器例子替代这些缺口。

## 验证与收据

- 31 项相关 Python 回归 PASS，其中新增 14 项覆盖版本／散列变更、缺失／重复／歧义锚点、路径／链接、缺失 fixture、禁用测试误计、缺失语义与测试前置、读取中 archive 变化及验收状态冒升。
- 两个完整固定源 archive 的离线绑定 PASS，校验前后散列、所选 source/test 行号、支持文件和 fixture；不解包链接、不运行上游代码。375 个本地文档链接路径及空白检查通过。
- 聚合：system `artifacts/engine-contract-validation/20261013T003923.267108Z/summary.json`，SHA-256 `80e65c0559b5e55429a1244110f3673cb6ebcfeb0c7b5eb8d9d14a9874f16dc2`；同目录保留输入清单、运行器、日志和提交字节验收。
- 最终绑定：`artifacts/engine-contract-audit/20261013T003924.949796Z/summary.json`，SHA-256 `1bb5b42300b415cf92da346f6790bcc7a6f295dd3a6b3b610dfc5dc3282e8215`。前次绑定也保留，不覆盖原结果。

这是 PARTIAL 的所选接口语义审查，不是完整 API／上游测试／许可覆盖或目标配置闭包。所有上游测试执行、目标构建与目标运行均 NOT_RUN；CPython 仍是独立候选，没有据此决定最终 Python 引擎。并发根变化、缺失确认、OOM、映射冲突、回调卸载、配置依赖和完整工具链继续开放。本批未重复已有内核模拟，没有 TFTP／继电器／Pi 5 操作，未合并、推送或同步 Linear。

后续仍按 [当前推进顺序](../../../plans/archive/system.md#当前推进顺序) 聚焦审计与运行时／多核。E03、E05/E06 本阶段暂缓；本批不提供任何性能或实际 GUI 实验结论。

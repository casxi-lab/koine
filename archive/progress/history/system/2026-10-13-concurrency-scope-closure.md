# System 当前本地并发审计关闭

日期：2026-10-13（America/Los_Angeles）。**M08/T00 当前已启用的仓库自有源码与并发契约 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 继续优先完成两个依赖／引擎审计；三项全部关闭后先验证并合并源码，再恢复后续实现。前批见 [线程／策略／归档审计](2026-10-13-thread-policy-archive-audits.md)，完整关闭条件见 [实施顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查)。完整 CPython 生态仍必需；E03、E05/E06 继续暂缓。

## 并发源码与实际调用组合

新增两份完整审查：标量 ABI 的八组契约及入口／SMP／支持构建组合的七组契约。与既有十八份审查合并核对，覆盖当前仓库自有的已启用生产路径及其实际调用者。独立复核二十份记录、670 个源／配置输入和全部 83 个旧 open_areas 的具名解析，未发现额外未审当前生产族。143 项静态声明及 186 文件／911 词法项全部有对应；一个链接布局支持项位于库存外。数量用于一致性核对，不是语义关闭的依据。

- 标量请求先校验完整位宽、保留字段、代次和权限，再修改状态；硬件停止后的 ABI 工作仍计入调用者预算。失败可能发生在时钟推进或单调 token 消耗之后，不宣称所有错误都整体回滚。
- 主入口在调度前释放串口借用；SMP 命令分派先于串行控制器借用。软件发送队列排空不等于 UART FIFO 已物理发送完毕。
- SMP 启动发布、持续计数、同核非返回错误写入、IPI payload／EOI／确认、等待和唤醒相位分别论证。ready 不等于持续存活；打印 PASS 不替代错误字段及进展校验。局部 IRQ 关闭只属于明确的启动等待分支，不是一般 CPU 故障恢复。
- Cargo feature、26 个二进制及实际镜像生产器按支持组合审查，不授予任意 feature 幂集。C/C++ 及 Rust Clang 桥接仍继承宿主环境，只有 Rust Cargo 子进程使用限制环境。

保留当前构建使用限制：bootbundle 源码缓存未纳入 `.S`；修改汇编后必须强制重建并独立绑定完整源码／ELF。构建与消费者要求稳定输入和串行执行，当前没有全 bundle 原子发布保证。上述是已审的明确限制，不掩盖为已实现能力。

M08/T00 的关闭不覆盖第三方 runtime 内部源码／许可／配置（仍由 M07/M14 审计），也不代表未来一般并行 runtime/service 准入、活跃 VM 修改、分配式或非一致 DMA、CPU 热插拔／任意失效恢复已经实现。物理执行、弱内存穷尽、最坏延迟及应用性能仍各自验收。后续新增并发路径必须先更新本契约。

## 依赖审计增量与剩余门

M07/T00：已保存 stage0 Cargo 静态归属提案，固定历史 builder 的 Cargo 子模块与其锁文件，覆盖 16 个源包、118 个源码／许可／测试／二进制成员和 44 个输入。两种架构 ELF 定义符号与源包关系核对，补出 BLAKE3 1.8.5 的 C／汇编依赖。根复核和 15 项本地拒绝测试通过；不执行上游二进制。完整历史 feature 联集／生成头、OpenSSL／git2／curl 等选中文件许可、其余 Cargo Rust 子图与独立 compiler／LLVM 归属仍开放。提案不是生产准入或完整依赖闭包。

M14/T00：Lake cache/service 提案保存 59 个源输入、8 语义组、4 个实际测试脚本、8 项固定源码问题和 9 项 NOT RUN 原生义务；尚未整合进生产审计，当前正式记录仍为 408 源输入／66 语义组／66 测试记录。源码问题涵盖响应状态与计数、缓存身份、pipe 排空顺序、覆盖／锁定顺序等；不声称已执行复现或修复。有限剩余表列出 8 个 Lake 调用族、7 个 provider 配置组、6 个 native 共享状态组和 1 个含 13 文件的 FFI 组。160 个来源绑定只是待审定位，不额外增加完成范围。完整 CPython、pip/venv、隔离包构建和原生扩展的依赖及语义关系仍必须闭合。

## 验证与提交

- Rust **1,018 PASS、6 ignored**；Python **997 PASS**。二十份并发绑定、库存对应、本地文档链接和空白检查通过。
- `9547c5086369851e614e79a64cdcd493caa22f23` 增加 scalar ABI 和入口／构建组合审查；`e9e2dfd42b3527a49a6b96a49233cc6d1e7518d7` 核对聚合关闭边界，tree `2f6a952eeda56048dd58069fb0a01aa831d001ee`。
- 最终 **1,136 个输入**与 Git blob 和干净工作区相符。第二提交只改聚合说明，重新核对绑定和链接，没有把重复读取算作新运行时测试。
- 提案保存收据核验 199 个持久副本，包括 stage0 的 44 个原始输入和 Lake 的 59 个源副本；剩余表及并发独立审查另外原样保存并复核哈希。
- 本批无内核运行时代码变化，无新增 QEMU／实机／上游引擎成绩；未合并 main、未推送、未同步 Linear，无 TFTP／继电器／介质操作。

以下路径相对 `casxi-system`：

| 记录 | SHA-256 |
| --- | --- |
| `artifacts/entry-audit-integration/20261013T133835.126015Z/0.log` | `6f4462713311db313bfa61747951598abbbb724a640ec3a63f307a473914f10e` |
| 同目录 `1.log` | `8fa1f367632e7c436abded746132f421da08cd531d7a45bbca7841bbbe6969f4` |
| `artifacts/concurrency-scope-closure/20261013T134603.023732Z/summary.json` | `d8cb11df39d83a62b534fe6daa370a5603de4902f4db0a5aa2fea9bcb84ecc4b` |
| 同目录 `commit-binding.json` | `84fabea2a3048b91583845380c589f3c6f7ce40dbaca269ed4a843b228890fcf` |
| `artifacts/concurrency-checklist-preservation/20261013T135206.468172Z/summary.json` | `71188f139aa362caaeb4c5d1e7e0d62e17ffb6a948e5470bbd9bcd8d195ecdea` |
| `work/concurrency-audit/proposals/current-scope-20261013/casxi-concurrency-current-closure-checklist.json` | `bcfcb7d22dfe4a81d48733d163c51b330fe190fb4d2853f4c580dbb87b021f64` |
| `artifacts/audit-proposal-preservation/20261013T134046.557241Z/summary.json` | `b440162827d6d442dddf8618eba1be4a1ad9031c031fe001c61e86c537a820ba` |
| `work/runtime-audit/proposals/rust-stage0-cargo-static-20261013/proposal.json` | `889a064b727942198b4e2f4e78bf4e1101bb1b4f007b31538a4e8336de5a03e8` |
| `work/engine-audit/proposals/lake-cache-service-20261013/casxi-lean-lake-cache-service-proposal.json` | `630cd56cb55784d274ac8d3791f1878935b150fa025f01f109c71675ea4482af` |
| 同目录 `remaining-source-closure-checklist.json` | `8e4363ee4e341e666958dfd92f3f31ed4a2a80a78341a01b084a4830574da0b2` |

# 运行中借用服务的远端取消与结算

日期：2026-10-12（America/Los_Angeles）。system/M08/T02 / E02 的固定域远端停止子范围；整个任务仍 IN PROGRESS / QUALIFIED。

## 实现与范围

system 本地提交 `1d6242d3f6f4ab2131c7d46ca8b198e4515a5975`，979 个 Git 文件与验证快照一致。CPU1 实际运行二层借用服务时，由 CPU0 取消原调用；同一元数据事务标记精确 claim 为 Stopping 并发布可复用 notice，事务外发 SGI。停止前保留原预算、CPU 归属、页面和 outbox；实际返回后结算原始 context，再确认 notice、撤回预算链及唤醒。内层回复和之后的新调用仍完成，两个迟到提示不重复结算。

本次原生触发位于私有数据控制的有限标量循环，只用于确定停止确实发生在借用者执行期间。尚不覆盖任意指令、SVC 捕获与控制器请求之间的交错；不能把 SVC 改成 IRQ、丢弃或重放请求来伪造一般停止。通用适配需保持已捕获事件，处理捕获后请求与结算后请求的边界。所有固定映射和 backing 继续保留，回收另归 T03。

## 验证

- 954 Rust PASS、6 项既有 ignored；664 Python PASS；格式、主机/SMP lint、清单、文档路径及空白检查通过。静态清单 140 项；unsafe 词法清单 169 文件/838 处，不构成语义证明。
- 首次四核 single TCG 通过；随后 2/4 核、single/multi TCG 各三次共 12 次通过。13 次运行中远端取消全部得到实际返回、唯一确认、原账本结算和链撤回。
- 6 次普通转借、4 次重复停止、6 次迁移、6 次 IPC、6 次饱和进展回归通过。合计 41 次 SMP 启动、76 条转借全部撤回、18 个饱和成功周期；另一次 cached 物理入口含两轮完整 C++/CRT 回归，共 42 次 QEMU 启动。
- 限定直接链：SMP 启动 59,200、次核 20,160、异常 9,296+304 字节；cached 启动 60,512、异常 9,120+304。栈 QUALIFIED、完整最坏界 NOT_PROVEN。
- 初次目标 lint 的整除表达式告警已修正，失败日志和对应镜像保留；最终验收绑定重建后的源码。未执行 TFTP 发布、继电器操作或新 Pi 5 实机测试。

## 收据与后续

- system 聚合 `artifacts/parallel-loan-stop-validation/20261012T213022.634636Z/summary.json`，SHA-256 `e3134ab03677a7cd1e55563ef202809fa625a2dd4693b9487ba30ee505395a08`。
- 同目录 `sources.json` SHA-256 `f0c045928325b76f89c3cc1e51b748ecd347fb99e58eb8ae6572a3c5cfeb5427`；`commit-acceptance.json` 验证 979 个提交文件。执行脚本和原始日志在 system `work/parallel-loan-stop-stage/`。
- SMP ELF `08eb712a6b5b1de8675a5c18afa9c3e5ee87e9f2e0c4c88f008b3106987bb5c9`；cached ELF `84b4fdf85637a4d976bb61541526085ad5b0a8d95eb575654fd31e78a1f37676`。

继续完成通用停止与标量请求保留，随后按 T03 的全核失效确认/引用排空/代次复用契约推进实际回收，再进入 T04 Pi 5 四核。一般作用域/准入、竞争、优先级选择及完整 E01/E02 仍分别开放。E03 与真实应用 E05/E06 不由本次验证代替。

# 锁外初始化的页面预留

日期：2026-10-12（America/Los_Angeles）。system/M08/T03 的新域准入基础；整体 IN PROGRESS / QUALIFIED。

system 本地提交 `261245c80e800e4f8d08a084562f2b06a03139c7`，990 个 Git 文件与冻结验收输入逐一相符。页面分配器可以先排他预留未初始化页面，在共享元数据事务之外完成清零，再凭唯一完成包校验 arena、owner、代次并发布普通分配凭据。失败保留工作包；丢弃工作不自动释放；尚未开始初始化的申请允许纯元数据回滚。既有同步分配的清零失败原子性保持不变。

966 Rust PASS（6 项既有 ignored）、669 Python PASS；格式、主机／测试／SMP lint、空白、静态清单和 366 个本地文档路径通过。12 次最终源码 SMP 回归覆盖 1／2／4 核 single／multi TCG 的迁移与终止回收；24 个域、56 次逐核确认、224 次真实旧地址异常和 24 次缺少最后确认的保留检查通过。另有一次 cached C++／CRT 启动、两轮回归，共 13 次模拟启动。限定栈审查 QUALIFIED，完整最坏界 NOT_PROVEN。

新接口本身通过主机测试；上述模拟运行既有分配、迁移、回收与运行时路径，不构成原生新域发布或 ASID 换绑执行的验收。本批未发布 TFTP、操作继电器或进行新实机测试。后续继续在短事务中预留域／ASID／页面，锁外建表并清零，然后同时发布原生对象、预算身份、保存上下文与可运行状态。

收据：system `artifacts/page-reservation-validation/20261012T232539.190061Z/summary.json`，SHA-256 `c405ea9e9ed4cdb145d681f9e17497ea76ff788daef851d624d315bef5ab11b8`；同目录 `sources.json` SHA-256 `68b676bc6ce9319092b3006000676c21dfb19737f07b6d55224a881f7d6de60f`，`commit-acceptance.json` 校验 990 个已提交文件。原始脚本及日志在 system `work/page-reservation-stage/`。

SMP ELF `710d14b81ad08d0250441063301dfab6cd8b77eec29014420f79cda0cce11396`；cached 源 ELF `58f4b32637e36f836f026020ef0195626baa81f41cd7ca87e28fbc07615e8a59`。cached 回归 `artifacts/qemu-cpp-std/20261012T232442.717315Z-physical-cached/summary.json`。未合并或推送；共享撤权、Pi 5 四核、完整依赖审计、Go 与真实应用仍分别开放。

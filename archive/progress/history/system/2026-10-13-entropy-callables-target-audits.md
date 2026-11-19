# 随机数、函数工具与编译目标审计

日期：2026-10-13（America/Los_Angeles）。接续[队列／上下文与 Cargo 解析审计](2026-10-13-queue-context-resolver-audits.md)，继续优先补 M07/T00 与 M14/T00；两项仍 IN PROGRESS / QUALIFIED。M08/T00 当前已启用本地实现范围保持 COMPLETE / PASS，新增实现仍需增量复核。E03、E05/E06 继续暂缓。

## 本批关闭的局部缺口

| 责任 | 新增源码对应 | 保留边界 |
| --- | --- | --- |
| M07/T00 | getrandom 0.2.17 的两个固定 Linux 配置、8 个生产模块、10 组语义、15 个测试／文档入口与调用方错误转换 | 仅选定本地源码；libc／熵提供者、历史适配来源及权限、完整 Cargo／运行时传递闭包仍开放；getrandom 0.4.3 独立未关闭 |
| M14/T00：CPython | functools／_functools 的 19 组语义、177 个测试定义／329 个选择器；区分 Python fallback 与 C accelerator，复用既有 weakref／ABC 记录 | 更深的解释器、GC、类型／容器、锁／原子及配置提供者仍开放；7 项新增原生义务 NOT_RUN |
| M14/T00：Lean/Lake | cc 1.2.17 的目标环境／缓存、名称回退、LLVM／Apple 投影、工具前缀／环境优先级及 Rust flags 转换，共 5 个家族 | 编译器发现、完整默认 flags、生成表来源、外部 SDK／库／工具及测试依赖仍开放；不混用 cc 1.2.65 结论 |

CPython 当前 40 模块、181 组语义、377 来源、1,917 个测试定义，仍有 249 个必需原生模块未映射；原有模块和记录完整保留。Lean 子审计当前 1,246 来源、150 家族、135 测试记录、107 项发现和 47 个归档。这些计数不代表生态或任务完成百分比。

关键语义限定包括：getrandom 的部分写入后失败、进程寿命描述符、忽略 JoinHandle 的测试盲点；partial 的无新传入参数快速路径、对象清理／引用所有权及固定版本 tuple 缓存键；cc 的失败探测可能省略 flags，名称解析不代表目标编译器可用。源码候选、未激活／忽略测试及补充用例均保留，未声称已复现上游缺陷或执行上游测试。

## 缺口与目标交叉校准

1. M07/T00 尚需关闭所选 HOST／TARGET／feature 配置的完整传递提供者、生成配置、适用许可／通知、接口及成功／失败测试关系；Rust／Go bootstrap、C/C++ ABI／原子／unwind／链接、构建与测试工具及兼容平台矩阵各按自己的精确身份对应。既定二进制信任根保留，不无限追溯重建旧编译器。
2. M14/T00 尚需补全 CPython 标准库、解释器 PAL、包安装／隔离构建／原生扩展及 Lean/Lake 的外部配置／工具／库／测试依赖；所选生态语料需要闭合，但完整 CPython 支持不等于逐包审计任意 PyPI 发布物。
3. 共用来源／许可／接口记录由 M07 维护，M14 只增补具体引擎消费约束；精确版本、配置和 HOST／TARGET 角色相同才可复用。M08/T00 审的是本地共享实现，不重复计算第三方运行库审计。

关闭条件沿用 [审计交叉范围与成果复用](../../../plans/archive/system.md#审计交叉范围与成果复用)：每个适用要求有固定来源／配置／许可、真实接口、正反测试与 skip 条件、实现责任和后续验收入口。已明确而未实现／未运行的义务可交接为 SPECIFIED_NOT_RUN；未知依赖或语义继续 AUDIT_OPEN，不靠改标签结案。

部分 `cpython-provider-audit.json` 条目把未知配置／来源与后续构建／执行验收写在同一 closure 中，例如 native-build-recipes、sqlite-extension-test、installed-platform-data、configuration-matrix。本轮保留原条目与检查门；续作应分清前者的 T00 责任和后者的实现验收责任，不能将目标运行条件整体提升为当前审计的实施前置。CRT／TLS／sysroot／标准库归 M07 后续，跨核机制归 M08，兼容／装载／网络／桌面归 M10–M13，引擎移植与设备联合验收归 M14 后续；T00 不要求提前完成这些实现或逐函数形式化证明。

## 验证与发布

- 专项检查：Cargo／getrandom 171 项、stdlib 115 项、Lean 430 项、父契约 31 项通过；专项与完整套件有重叠，不相加为独立覆盖数。
- 新鲜受控离线 Cargo metadata 解析 PASS；实际固定归档源码核验、父子契约绑定、文档链接及空白检查 PASS。未导入或运行上游源码。
- 冻结后完整 Python 工具回归 **2,179 项、2 项错误、无其他失败**。仍是 checkpoint 的 `activate` 签名登记与 `OW-NEG-10` 源锚点错误；完整套件为 FAIL，本批整体 QUALIFIED，required／feature 和形式化验收未授予。
- 1,288 个输入首尾一致，并逐一与干净提交中的 Git blob 对应。仅审计文档／工具／测试变化；生产内核、运行时和形式化规格未变，未进行新 Rust／QEMU／实机、TFTP、继电器或 Linear 操作。

源码提交 `b94670fa4773ae9058c01ca3c06ae4dfe4063538`（`test(audit): map entropy, callables and compiler target contracts`）已推送 `origin/docs/audit-closure`，远端引用回读一致。main 仍为已合并 checkpoint `75dd5e1`；本批推送不表示新增 main 合并或 T00 结案。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/audit-closure-integration/20261013T201436.624500Z/summary.json`（QUALIFIED） | `dee8154558fe1006a867364fed00dedc7b71a7921f9935b5ab369327010a6e65` |
| 同目录 `commit-binding.json`（PASS） | `cad027c054ac4587ed24e6e8078cab353952d0615cce7db37a24936cfbec4ab9` |
| `artifacts/runtime-cargo-resolution/20261013-getrandom-source/run.json`（PASS） | `97281d6c2df26007bf66dab1b40652489bd7f919971d0b207779af5a026018c5` |
| `artifacts/runtime-cargo-audit/20261013-getrandom-final/summary.json`（PASS） | `e00b8ffb5578b60d70ac55658d3479a7473fd49dd14fb2f110a05de4da213ed0` |

## 下一步

继续补 M07/T00 与 M14/T00 的未闭合配置、来源、许可及接口／测试关系，先整理提供者条目内的审计与实现责任，再推进已准备的 Meson 构建后端本地源码及测试对应。准备笔记不计入本批完成范围。每批完成适用验证后先提交推送，再转入其他目标；M08 新共享实现仍须先做适用并发复核。

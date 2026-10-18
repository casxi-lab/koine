# 初始化历史模型、兼容性与正控边界

本批接续 [OW 完整源码入口与初始化叶子](2026-10-17-object-wait-source-closure.md)。本条记录已终态的历史模型重核、联合导入失败和正控续跑；后续私有修复候选不改变功能验收状态。

## 历史实际模型与类型差异

从固定 `f64f308dc44fe9c86a1af56ba95913fb3df65d88` 的完整 520 份生产源码重新提取原 21 个 OW 根，生成实际 `ObjectWait` 模型，再编译字节未变的原 `ObjectWaitProof/Spec.lean` 和 `PoolInit.lean`。Charon、Aeneas、三个模块编译与公理审计共六个命令均退出 0；四项原 OW-11 定理检查通过，全部六个编译输出和安装前后校验被绑定。这是 OW-11 的重核，不能表述为原 21 个根的全部义务已证明。

根独立审查逐份比对 Git 对象中的 520 份源码、六个历史输入、命令与输出、完整编译产物和四项定理公理；旧收据未改写。实际新旧类型比较发现，旧 `AuthorityKind` 只有 `Frame`、`Spawner`、`Device`，当前还包含 `Memory`、`Threads`；新增两种在本分支实际 base `d1e58983b0debe629c8580c34ba996522e60dbb8` 已存在。

因此原“将全部新状态投影为旧池且所有共享字段原样保留”的总映射条款不能成立。新私有提案 `SYS-POOL-INITIALIZATION-COMPATIBILITY-001/v1` 使用真实当前嵌套类型组成 11 字段公共观察空间：历史状态逐字段注入并要求全域单射，当前状态保留全部共享表和新权限标签，只对 activation 的选中 key 作明确观察。完整构造参数域不增加权限标签、可达性、owner 或 serial 前提；原新状态 12 字段精化及四项负控不变。新提案不冒充原 direct-to-old alpha 条款已证明，激活兼容仍独立 OPEN。

实际联合检查 `20261017-compatibility-check-01` 已终态退出 1：历史模型、原 Spec、原 OW-11、当前模型、当前 14 定理的前五条编译命令均退出 0；第六条在桥接文件首个 import 处因 `instDiscriminantErrorIsize` 全局实例重名而失败，尚未检查 81 条桥接声明，也未执行 99 项公理审计。安装前后验证通过，11 个编译输出保持绑定；收据 SHA `2bc794319d4fdd51b75d650d662b096712c2f3c918f4703d2617aa7e5210a5f7`。

独立诊断定位到 Aeneas `Data/Discriminant.lean`：辅助函数使用完整 `declName`，实例却匿名生成，因此不同模型中的同名枚举会冲突。诊断收据 SHA `c833e1fa974c6acb70676592870ecff5e91f979b58f43e3c8a2fcc6aec45b43c`。候选桥接 03 只将 `@[simp]` 与 `theorem` 分行，使固定清单解析器看见全部 81 声明；它不修复命名冲突，也没有取得证明结果。最小工具修复需独立审查、资格验证以及新旧模型和原证明链重新编译；不能通过改写生成模型、删除属性或复用含冲突实例的旧 sidecar 绕过。

## 正控、资源停止与独立续跑

原六案计划先执行两个正控，再执行对象 generation=2、activation generation=0、activation generation=2、active slot 0 非空四项源码变异。第一正控包括透明 `bool::then_some` 依赖，已完成 14 定理、五个编译输出、683 源码、安装前后和私有 backend 全检查；它是同组初始化定理的再执行，不增加定理数量。

系统盘可用容量受压时，控制器在第二正控进入提取前被安全停止，真实退出 1，聚合状态保留 `STOPPED_INCONCLUSIVE`。第二正控没有工具命令或 backend，随后四项负控均 `NOT_RUN`；原 705 文件清单及收据回读保持不变。资源中断及其后置检查诊断不能算语义负控。

后续私有包装器只处理 stock prepare 之后、第一次 Lean 之前新建且未用的缓存。它核对独立固定的命令前缀、owner、完整 seed/inventory、文件 mode 和 inode 独立性，克隆到外盘后才清理本案新的临时副本。已有完成缓存、旧证据、封存 helper 和工具安装不移动、不改写。13 项微型夹具与独立复审通过，仅证明这一执行边界的限定检查；每个真实运行仍须完整 stock finish/validate。

续跑驱动复核原第一正控的完整 705 文件、收据、六条命令、14 项定理、公理、五个编译输出、源码和工具身份，并在始末复验原安装/backend。17 项收据检查夹具通过，仅为驱动验证。第一正控明确标为复用，之后执行新第二正控和四项变异；失败必须定位到冻结 `new_refines` 定理，并另编译仅导入变异生成模型的字段反例，不能把工具失败或超时当作契约拒绝。

续跑 `20261017-negative-continuation` 已终态 `STOPPED_INCONCLUSIVE`，收据 SHA `f709bfe71bcd8eabca203aae61d18aac6a5b217f14a46e1a1643bc07f776baee`。新第二正控的 Charon、Aeneas、外盘缓存准备与实际生成模型编译通过，但冻结的 `new_refines` 在第 54 行 `rfl` 失败：新增 helper 的 `Cpu.new 0`/monadic bind 留在未解决目标中。这是正控证明未通过，既不是超时，也不能归类为语义负例成功；四项负控均未启动。安装后检验和复用基线的末次核对通过，失败夹具与日志保留。

随后只导入既有实际生成模型、无新编译输出的三个缩小诊断区分原因：`Array.make [None, None, None, None] = Array.repeat 4 None` 的 `rfl` 通过，而纯 `Result.ok` bind 的 `rfl` 和 `Cpu.new 0 = ok (some 0)` 的 `rfl` 均失败。数组表示本身不是本次障碍。新隔离夹具采用直接字面量构造：仅在完整测试源码副本中将必要字段设为 `pub(super)`/`pub(crate)`，正负共用相同可见性；正控四槽为空，负控只将首槽改为合法 receipt。生产可见性、函数根和冻结 14 定理不变；必须先实际通过新正控，才能启动四项变异。

同机资源观察记录到内存换页与其他构建的并发负载。本任务没有停止其他项目进程；环境超时保持诊断身份。曾准备的 v6 兼容检查驱动有收据前检和七项路径/编译输出护栏夹具，但未启动：旧编译依赖带有上述实例冲突，复用不能解决工具问题。

## 未完成边界

生产 `src` 未变，既有 Rust/QEMU 成绩保持原候选身份，不新增本批运行数。OW 工具修复候选仍须完成构建、真实译出、语义负例与独立资格；源码解析或 Rust metadata 通过不等于支持已实现。完整 required、feature admission、15 项共享组父义务与六个激活子依赖仍未完成，M08 不关闭。M07/T00、M14/T00 完整生态审计继续并行且未完成。

本批只新增 build 协调证据；system 版本化源码仍为 `319c86be48e2dd46f50fcbccd915619f9acce38d`，本次无生产修改、main 合并、硬件操作或 Linear 同步。

## 固定原始证据

以下路径相对 system 的 `shared-group-stop` 工作树；新失败记录不覆盖原成功或资源中断记录。

| 产物 | SHA-256 |
| --- | --- |
| `artifacts/formal/pool-initialization/20261017-compatibility-old-extraction/receipt.json` | `86a069fe90fd0c9d32a88a2c291b5ae43c294fb58ffbbcbab7c764cb335f9f81` |
| `artifacts/formal/pool-initialization/20261017-historical-model-root-review/summary.json` | `41e412739e0feb35ffc9237a77ab539417c5a03d22e198080ee02c81e0f3c881` |
| `artifacts/formal/pool-initialization/20261017-shared-view-contract-review/summary.json` | `f197896ee1a55c66abd8b2134c91eee5133c5cf6b9634f1216bbf7b9f10379d6` |
| `artifacts/formal/pool-initialization/20261017-compatibility-check-01/receipt.json` | `2bc794319d4fdd51b75d650d662b096712c2f3c918f4703d2617aa7e5210a5f7` |
| `artifacts/formal/pool-initialization/20261017-compatibility-discriminant-diagnostic-02/summary.json` | `c833e1fa974c6acb70676592870ecff5e91f979b58f43e3c8a2fcc6aec45b43c` |
| `artifacts/formal/pool-initialization/20261017-negative-execution/receipt.json` | `1690edd108de01e4a0aa3222ad8077f632fcacc949d08cfce088673975942726` |
| `artifacts/formal/pool-initialization/20261017-negative-execution/baseline-with-bool-body/receipt.json` | `d0a8c3f395fc421dd1d52287e134cac9fcefac2afa780211bc437b9f2b2a3e7d` |
| `artifacts/formal/pool-initialization/20261017-negative-continuation/receipt.json` | `f709bfe71bcd8eabca203aae61d18aac6a5b217f14a46e1a1643bc07f776baee` |
| `artifacts/formal/pool-initialization/20261017-negative-continuation-diagnosis/reduction-checks-result.json` | `7a6c7e4f9a31b615938f017b22f1a6830c2eafc9f9a22fec0ef38e6a8e268e24` |

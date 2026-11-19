# OW 完整源码入口与初始化叶子证明

本批接续 [REF 完整源码重验](2026-10-17-reference-source-closure.md)。system 提交 `319c86be48e2dd46f50fcbccd915619f9acce38d` 已推送到 `feat/shared-group-stop` 并精确回读。本页记录配套 build 协调证据。OW 实际完整运行因 Aeneas lifetime 支持缺口失败；独立初始化叶子的五个实际命令与 14 项定理检查通过。共享组仍为 **RUNTIME_VALIDATED_FORMAL_OPEN**，这两项结果不能合并成 OW 或 feature 验收通过。

## 源码入口修复与适用检查

八个变更文件包含 OW runner／validator、测试与技术说明，以及独立初始化契约、Lean 证明和共享组依赖链接。OW 快照保留完整 `src` 的 683 个普通文件，拒绝符号链接和特殊文件；Charon 编译快照的原始 `src/lib.rs`，精确绑定 entry、cwd、argv、源码字节与 LLBC 声明来源。LLBC 必须显式 `has_errors=false`，文件 ID 和本地透明依赖不能借用或遗漏。变异仍须保留完整输入清单，只修改唯一指定目标；原 21 个公共根、旧契约、证明清单、14 个负控定义、targets、policy 和封存安装不变。

宿主夹具检查为 OW 57 项、formal gate 41 项，共 **98 项 PASS**；它们覆盖输入漂移、根／路径／命令伪造、畸形 LLBC、缺失或重复变异锚点、额外依赖修改和收据分类，不是 98 项实际源码证明。旧 `OW-NEG-10` 与 `OW-NEG-13` 的文本锚点已不匹配当前表示，检查器继续拒绝，不能跳过或算作定理拒绝。该限制和后述工具失败分别保留。

本批没有修改生产 `src`；不新增 Rust 测试、固件或 QEMU 执行数量。此前 [激活修复与运行矩阵](2026-10-17-activation-migration.md) 的成绩保留原候选身份，不改记为本批重跑。

## 实际 OW 运行失败

`artifacts/formal/object-waits/20261017-full-source-qualified/` 使用封存安装 `work/formal-20261017/installation.json`，SHA-256 为 `6422334960eb82e2d92b99a68d47983f56b16995260af8cc129427b9f5e08ff6`。driver 会话 `84951` 已真实退出 1。

- Charon 退出 0，确认全部 21 个实际根；54 个本地函数均有透明函数体，11 个嵌入本地源码文件与快照一致。
- Aeneas 退出 2，在 `core/src/option.rs:633` 对应的高阶函数／自由 lifetime 处理进入 `TypesAnalysis.ml:968` 失败。叶收据明确为 `Aeneas extraction failed; this is not a proof rejection`。
- 顶层 `FAILED / Proof obligation mapping changed` 是 Aeneas 失败早于 `proof_manifest` 写入后的次生 wrapper 诊断；原证明清单没有改变。它不能替代上述首个工具失败，也不是发现业务定理反例。
- 683 个源码哈希前后一致，`source_stability=SUCCESS`；`proof_execution=NOT_RUN`，`claimed_completed_obligations=[]`。14 个真实源码负控全部 **NOT_RUN**，不能以夹具测试或 REF 负控代替。

本批不修改生产调用形式或弱化规范绕过 lifetime 缺口。工具修复、独立资格、当前 OW 重新提取与完整证明仍须继续；已有 [隔离诊断](2026-10-17-qualified-group-stop-tools.md#激活-lifetime-失败的隔离诊断) 的成功控制组不构成该完整根集的支持证明。

独立回读通过 35 项检查，并以实际 runner 的 `source_audit` 重新核对结果一致；它确认上述失败分类与空完成声明，不把工具失败升级为证明通过。

## 初始化契约与完整重跑

独立 `SYS-POOL-INITIALIZATION-MIGRATION-001/v1` 固定旧 `OW-11@f64f308dc44fe9c86a1af56ba95913fb3df65d88` 的来源，规定 generic P/T、64-bit usize 和全部构造参数上的精确成功／拒绝结果。新池的 12 个字段、四个空 activation 槽、对象和 activation 两种初值为一的供给、十个零计数器均独立规定；旧类型空间和完整参数域的兼容桥另列义务。它不允许以成功构造、owner-valid 或非零 serial 缩小入口域。

早期 source-entry 诊断失败及后续首份 14 定理收据原件保留。首份检查确实成功，但独立审查发现其收据漏列 `PoolInit.olean.private` 与 `PoolInit.olean.server`；审查时补读哈希不等于原运行已绑定，因此没有回填该收据来冒充完整链。

新的 `artifacts/formal/pool-initialization/20261017-complete-leaf-check/` 从完整源码重新开始，会话 `24000` 真实退出 0，状态为 **INITIALIZER_LEMMAS_CHECKED_NO_FEATURE_ACCEPTANCE**：

- Charon、Aeneas、生成 Lean 编译、独立证明编译和公理审计五个命令全部退出 0；唯一入口是实际 `ObjectPool::new`，683 份源码与原始 `src/lib.rs` 被绑定。
- 14 项定理检查涵盖完整精化、拒绝条件、成功值／所有字段、无 modeled outer failure、零计数器和成功／拒绝 witnesses；实际公理只含 `propext`、`Classical.choice`、`Quot.sound`，生成模块无新增 axiom 或 opaque 声明。
- 五个实际编译产物全部在生成后及下游消费前后绑定：`PoolInit.olean`、其 `.private`／`.server`、`PoolInit.ir` 和 `PoolInitialization.olean`。封存安装完整校验前后均通过。

首次检查与 fresh 重跑是同一组 14 项定理的两次执行，不累计为 28 项。

新的独立只读审查通过 38 项检查：核对一个实际根、八个透明本地函数、九个嵌入源码文件、全部五个编译产物及 34,041 个最终私有 backend 条目的哈希／mode；没有重跑形式化工具。该审查确认 fresh 收据自身的 sidecar 完整性，不回填或改写早期收据。

本次契约 SHA 为 `51604e82911601a000bc9666773014e16248f5847625b0c610870bed91ed77b8`，证明 SHA 为 `14718e3ad51716516e4ea7f9aa5daf4f8167b783fee62e6fe878f7a35620ed83`，实际生成模块 SHA 为 `9945e7256286eb6e2d0ec6ee20af035ae82514713dab4e8fa53bdcd80b58a3e2`。

旧类型兼容证明和四个实际 Rust 负控仍为 **NOT_RUN**，required target 注册为 **NOT_DONE**：必须保留 `OW-NEG-10` 的对象种子 1→2，再分别检查 activation serial 1→0、1→2 和非空 activation 槽。投影隐藏 serial，不能替代完整新状态精化。这个构造器叶子也不证明 bootstrap、对象创建、发布、dispatch、receipt 结算或供给跨生命周期保持。

## 迁移边界与未完成门

独立 admission 审查以实际 review base `d1e58983b0debe629c8580c34ba996522e60dbb8` 区分继承问题和本分支变化：旧库存为 569 项，base／受审 candidate 的保守输入数为 891／892。candidate 的 428 个偏离项中，403 项继承且本分支未改，24 个既有文件由本分支修改，另新增一个文件。25 个分支变化包含 15 个审查 JSON、3 个 Rust 测试及 7 个运行时文件；这不是 428 个新增 M08 审计前置，也不是证明覆盖计数。

旧 `activate` 路径失配在实际 base 已存在。当前 additive migration 不能表达新的表示和非等价激活语义；不能靠把 569 个哈希刷新成 892 个获得验收。后续版本化协议应保留旧义务／原件与历史未证明范围，对 M08 实际入口的完整依赖闭包单独要求当前证据；无关历史路径保持未证明，不扩大为本批前置，也不借此宣称完成。旧 OW-13 与新激活入口的兼容域证明、独立全域精化和生命周期义务须分开。

当前 `319c86b` 的 formal 元数据检查退出 0，结果仅 `METADATA_ONLY`；feature 元数据检查退出 1，仍为 `Ambiguous or changed proven signature: pub fn activate(`。本批未运行完整 required 聚合或完整 feature admission；最近完整 required 拒绝仍是 `5b557a65` 的历史运行，当前 OW 单目标失败单独登记。

15 个共享组父义务、六个激活子依赖仍全部 **OPEN**，M08 未完成。只以前置核实直接相关审计为门槛；M07/T00、M14/T00 完整生态审计继续并行且未完成。本批没有 main 合并、硬件操作或 Linear 同步。

## 原始证据

下列路径相对 system `shared-group-stop`；失败、早期不完整收据与新完整重跑各自保留，互不覆盖。

| 产物 | SHA-256 |
| --- | --- |
| `artifacts/formal/object-wait-continuation/20261017-source-boundary/review.json` | `f33e0ab94fa42d48b6bcc4255360f129a995ace7065c864a0fed82a274642bd8` |
| `artifacts/formal/object-wait-continuation/20261017-successor-review/summary.json` | `2ec36c31ad1b4b49544e772e981e395abddb3c589c1c7a9f085bcb33f29cd57a` |
| `artifacts/formal/object-wait-continuation/20261017-full-source-independent-review/summary.json` | `86c8af65cc5b868c67ec16ab9dfc469481715e800434795637c9900a3e5e3974` |
| `artifacts/formal/object-wait-continuation/20261017-full-source-qualified/driver.json` | `3c567a7518f849b8b625a134782fdaac46781fff5f07b986cd2bb1145e8750aa` |
| `artifacts/formal/object-waits/20261017-full-source-qualified/receipt.json` | `4c5e79c88c9b1c3e13e816a3698b37eea8b50a9905e937028ea4c43bddd6685b` |
| `artifacts/formal/object-waits/20261017-full-source-qualified/baseline/receipt.json` | `eeb704ca65caa5adfd18bee896a5d8e944fcf465615381930cceba7dfb00a2be` |
| `artifacts/formal/pool-initialization/20261017-complete-leaf-check/receipt.json` | `7a8d6bdb5008d5ec4e9a885627cd2779fb899a195ae48fa49d43bff1cc3adfef` |
| `artifacts/formal/pool-initialization/20261017-initial-proof-retry1/receipt.json` | `b1f53f3519982895b8aaa46d64ecab325a3a3edc8f28ac696f7576240e8bd7da` |
| `artifacts/formal/pool-initialization/20261017-initial-proof-independent-review/summary.json` | `5d836e1f8631fc7ad7d2e677ac1d8de10df014d27ab71d1162dd5c7adde25a33` |
| `artifacts/formal/pool-initialization/20261017-source-entry/receipt.json` | `d6f50e0c23fde78c2c5df36dd9d180f21f5c244f85413f265e55707a859250a5` |
| `artifacts/formal/object-wait-continuation/20261017-metadata-checks/receipt.json` | `2b5be0febb858a7c2cca9236485c7d51ceddbfbbd9757e777477e3d8d214e47a` |
| `artifacts/formal/pool-initialization/20261017-complete-leaf-independent-review/summary.json` | `5434dcf39782e0b657c379c8b3d34ecf3f045b1323dbf9ea12b88a5e89641bcf` |
| `artifacts/formal/pool-initialization/20261017-complete-leaf-independent-review/review.md` | `76e0836b186e1f7d5e875ab86e8f7112a29feeba4a4b2b3373b4a45184e24683` |

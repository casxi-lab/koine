# 函数项语义证明：已有生成模型的正控结果

本批接续 [实际源码翻译与生成模型检查](2026-10-20-function-item-source-translation.md)，推进共享组停止所需形式化工具的独立语义验证。对象是实际 Rust 测试入口生成的 Lean 模型，不是生产内核入口的完整精化；M08、完整 required 与 feature 准入保持开放。

## 原执行中断与收据修复

10 月 20 日正控执行的原收据保持不变，SHA256 为 `432c6db40a1a1ce19ea9429f769e1dc1e62fc4a237a3d5d87a0e66692b66cac8`。恢复时原会话已不存在、原末次校验 PID 不在进程表；收据仅有 37 条完成命令，末次安装校验仍记 RUNNING，没有退出码、后置校验完成项或结束时间。其 stdout 当前含成功 JSON，仅是未绑定日志的观察，不追认原执行成功。原收据提前写出的 OBSERVATIONS 状态不作为终态接受。

只读复核重验 693 个输入、58 个产物与 74 份已完成命令的日志；确认六个 Option case 各有一个多余 simp 参数，算术依赖失败使三个 fallible 与 custom 证明未运行。复核包 `artifacts/formal/tool-candidates/20261022-function-item-semantic-interruption-review-01/summary.json` 的 SHA256 为 `9eccac3099947698c256cbef407268153c9b0dc06ec1484f291f5233ba2cd3a0`。

新执行器在全部命令结束、两项后置检查完成后才写终态，并以原子替换保存完整 JSON 快照；中断、未结束命令和后置失败不能提升为成功收集。八项纯 Python 状态控制包含原中断收据和“证明失败但收集完成”的区别，均匹配预期。

## 实际正控结果

冻结方案 `20261022-function-item-semantic-positive-plan-01` 的 manifest SHA256 为 `455adcd595c9e98900505745bc5ede7d2b6494f2a1733cddaa3e0a99187ac6f2`，执行器为 `bc35e674eb1926c49fb4622dc03c9b318ef79e4bddf7992277678916bfb17bed`。session 67115 实际 exit 0，表示完整收集，不表示所有证明通过。新收据 `work/function-item-semantic-positive-20261022-01/receipt.json` 为 `a2cdb630f4ffcfe40235f335ea3baa13058fc8f64967ef9a29ffd7ef29b2da19`；terminal、collection_completed、finalization_completed 均 true，结束时间已记录。

| 范围 | 实际结果 |
| --- | --- |
| direct、function_item、generic_item、some_none、none_some、receiver_roundtrip、named_local | 七个 case 的 26 条原定理编译成功，stdout/stderr 为空，产生新非空主 `.olean`；公理查询覆盖全部原目标，仅含允许的三个基础公理，无 sorryAx |
| Arithmetic | 实际 exit 1，仅三处未完成归约目标，公理查询 NOT_RUN |
| fallible_success、fallible_failure、fallible_item、custom_impl | 各自 Spec/Probe 编译成功；Arithmetic 依赖重现相同三类目标，后续证明和公理查询 NOT_RUN |
| 完整收集 | 44 条命令：39 次 exit 0、五次算术 exit 1；30 次源模块编译成功、七次公理查询成功 |
| 前／后安装校验 | PID 64444／71139 均实际 exit 0，空 stderr，输出同一封存安装身份；最终输入／输出及后置安装检查均 MATCH，errors 为空 |

收据绑定 756 个输入、70 个编译产物与 88 份原始输出。所有 Lean 调用继续使用 strict warning、case 独立路径及原封存九库；旧编译产物未被复制为本轮证明。五次算术失败的完整日志保留，七组成功结果与五组未完成结果分别记录。

独立只读 reader 实际 exit 0，逐项重建命令次序、模块状态、精确公理清单及输入／产物绑定，未发现证据完整性阻断；不重跑 Lean 或安装扫描。复核包 `20261022-function-item-semantic-positive-independent-review-01/summary.json` 的 SHA256 为 `66a8249c8bfd67a616fb753d5647b98a7b06fc60e552b76d97b28fbd98674307`。原中断收据再次确认未变且未被接受。

本轮保持原 Spec、全部实际生成 Probe 和 61 条定理陈述；Option 仅删除六个实际诊断指出的冗余参数，算术与 Custom 只修改证明步骤。完整 Result、整数溢出、函数项选定调用者以及状态传递范围均不变。独立源码审查复核 102 个文件；摘要 `20261022-function-item-semantic-proof-independent-review-01/summary.json` 为 `480d3153e9bf6b447ea1609f29ba179c02bfe02b665d424f16c6bb4acc6382b6`。

## 算术与可失败调用的增量结果

后续只运行算术依赖、三个 fallible case 和 custom case 的 35 个目标；七组 Option 的 26 个目标继续绑定首轮完整收据与独立复核，不复制或导入旧编译产物，也不计作本轮新增。两版增量执行器 SHA256 均为 `2d061d262f42b37396b563e2457bdece87583b6035aa35083e3f08a839d8035b`，原 Spec、Probe、61 条定理陈述和输入域保持不变。

第二版 `work/function-item-semantic-positive-20261022-02/receipt.json` 的 SHA256 为 `0f9a307d02857f975088d2d263544477c5affbf2a5ffccb52fe78d9399ef0a1b`。原三处算术目标消失，但五次算术编译均被同一条无效 `change` tactic 的严格诊断拒绝；16 条命令中 11 次 exit 0、五次 exit 1，没有新增通过定理。收集与前后检查完整结束，独立复核 `20261022-function-item-semantic-positive-incremental-review-02/summary.json` 为 `dfd939bc841c929c3cccb3d2d1ffe6b7dc498d65a2fd7fd7cd041828b9511fe1`；保留该失败，不关闭 lint。

第三版只删除这两行无作用的 `change`。冻结包 `20261022-function-item-semantic-positive-plan-03` 的 manifest SHA256 为 `438ec234d52924ace29b2ef2bf59c7ccb34b7fe8d8a9d4c265a8c33a1dd73e5a`。session 59663 实际 exit 0；终态收据 `work/function-item-semantic-positive-20261022-03/receipt.json` 为 `3d2efe47c228fcf41ba6e62f1d5043b311251cde1c9596b99eac4f97adad3c97`，三个完成标志均 true。

| 增量范围 | 实际结果 |
| --- | --- |
| Arithmetic | 七条整数转换、溢出与算术组合定理通过；基础公理审计完整匹配 |
| fallible_success、fallible_failure、fallible_item | 每组五条、合计 15 条实际模型定理通过，保留完整 Result、选定 callee、任意 receiver 与溢出语义；基础公理审计完整匹配 |
| custom_impl | 依赖均编译成功；证明模块在两次调用的绑定归约处剩一个未解目标，并有五个多余 simp 参数诊断。没有接受该模块的 13 个目标，公理审计 NOT_RUN |
| 完整收集 | 24 条命令：23 次 exit 0、一次 custom exit 1；17 次源模块编译成功、四组公理审计通过，新增 22 个目标 |
| 前／后安装校验 | PID 79261／89112 均 exit 0、空 stderr，返回同一封存身份；最终输入／产物与后置安装检查均 MATCH，errors 为空 |

收据绑定 1,015 个输入、33 个编译产物与 48 份原始输出。独立只读 reader 实际 exit 0，核对终态、原始命令／日志、新产物、完整公理及保留的 Option 证据；复核 `20261022-function-item-semantic-positive-incremental-review-03/summary.json` 的 SHA256 为 `06f5e9a69b4f8de2aeb9595bf39f2c085c677aae9198ea4507f8aae6bb064364`。累计已有 48／61 个目标通过，其中本批新增 22 个、此前 26 个；覆盖十个实际 Rust 模型根及算术依赖，不能记为全部 61 个目标或全部 13 个正控根完成。

## Custom 状态化调用的增量结果

后续仅运行 custom_impl 的 13 个原目标，Spec、实际 Probe、Arithmetic 与修订证明在独立新目录编译。修订只用现有 `bind_tc_eq` 归约实际绑定，并移除诊断指出的多余参数；13 个原陈述、任意 U64 输入、完整 Result／溢出行为，以及两次调用的状态 0→1→2 传递保持不变。旧 Option 26 条与算术／fallible 22 条只作精确历史引用，不重新计数或导入旧编译产物。

冻结包 `20261022-function-item-semantic-positive-custom-plan-01` 的 manifest SHA256 为 `ed03e9cd9e5c0dfab635d61635ed1c849d7917db93ce207566b05b17df679e80`，root-freeze 为 `5a070045ba9940dc129a615757a7af41ffea20a123b6c5bed7d472b53529869a`。session 54478 实际 exit 0；完整终态收据 `work/function-item-semantic-positive-custom-20261022-01/receipt.json` 为 `46ca945c6a655dcd7ad1c6178a64157aeab2ca6cad53a9ca3bf261cf93660afa`。

| 本次范围 | 实际结果 |
| --- | --- |
| 四个源模块 | 全部新编译成功，严格警告开启，stdout/stderr 均为空，产生新非空主 olean |
| Custom 13 个精确声明 | 全部公理查询匹配，仅含 propext、Classical.choice、Quot.sound；没有 sorryAx 或新软件假设 |
| 完整收集 | 七条命令全部 exit 0；三个完成标志均 true，errors 为空；前后输入／产物及封存工具检查均 MATCH |
| 证据绑定 | 605 个输入、八个编译产物、14 份原始输出，原中断与失败收据保持原状 |

独立只读 reader 实际 exit 0，重建当前命令／日志／公理／产物与完整 61 条目标列表，并确认历史 48 条未计作本次结果。复核包 `20261022-function-item-semantic-positive-custom-independent-review-01/summary.json` 的 SHA256 为 `755fe1be171661829ac1d4c9db47d3bef07b9466a65e5b96af1c0b9d19ef27b9`。本批证明源为 `88545214fe5a7ee35ec1bd7a793ed7bf91a706160283f9eb492e97a378a05809`。

已有生成模型对应的全部 61 条原定理已分别通过：旧 48 条加本次 13 条，覆盖 11 个已有正控 Rust 模型根及算术依赖。原完整计划有 13 个正控根，closure 与 captures 尚未覆盖，不能据此宣布完整矩阵或工具资格完成。

## 后续与验收边界

已有模型的 61 条正控陈述已完成；对应语义负控的正控前提现已具备，负控仍未运行。后续继续实际反例检查和 closure／captures 来源及翻译覆盖。只重验受修订影响的范围，未变且已通过的结果继续绑定各自完整收据，不重复记作新增成绩。

本批未运行语义负控，也未关闭 closure/captures 来源缺口、fallible_failure 翻译 warning 或 Iterator.any 的未证明公理。候选翻译工具仍未封存或获得完整资格。完整对象等待、激活构造及调用组合、15 项父义务和六个激活子依赖保持 OPEN；没有新增生产 Rust、Rust/QEMU/Pi 5 验收，M08 未完成。

## 三项错误契约的语义负控

后续使用三份已完成正控收据，分别选择 function_item、fallible_item、custom_impl 及独立算术依赖。四个前置 case 的 29 个历史目标只做来源核对，不重新计为新增。三个案例各自完整复制原 source／编译产物，共 37 个文件（14 个源码、23 个既有产物）；不在不同案例间替换 Probe 或编译产物。原 Spec、实际生成模型、反例陈述和三个错误方程均保持不变，本批未重新提取 Rust。

冻结方案 `artifacts/formal/tool-candidates/20261022-function-item-semantic-negative-plan-04/` 的 manifest SHA256 为 `472c054a0e1451a4160eb1a2831d3c635741149ed01a16a92bb06692d5fb2ca9`，root-freeze 为 `c764964f78c292bda0d921f5ad0d616bd3fd0631b3652d1a3c57d4edc47b581b`。session 6660 实际 exit 0；终态收据 `work/function-item-semantic-negative-20261022-01/receipt.json` 的 SHA256 为 `a0ff465f03873c5aa678faa2c050d351afcbc4a80ffd6a401ad283816294b5ea`。11 条命令包括两次安装校验、三次反例编译、三次公理查询及三次错误契约编译，八次 exit 0、三次预期 exit 1；完成标志全部为 true，errors 为空，两项后置检查均 MATCH。

先完成三个反例模块及精确 2／3／2、共七条定理的公理查询，随后才运行三个错误契约。公理仅含 propext、Classical.choice、Quot.sound；反例编译诊断为空。收据绑定 1,273 个输入、22 份原始输出和 29 个编译产物，其中 23 个为精确历史副本、六个为本次新产物。三个失败契约均未生成编译产物。

| 错误契约 | 已编译的具体反例 | 原始拒绝的完整命题差异 |
| --- | --- | --- |
| 将 Option 结果取反 | Some(0) 实际为 ok true，错误方程为 ok false | optionSome(x) 与其布尔取反不同 |
| 丢失加一及溢出 | 输入 0 实际为 ok 1，而非 ok 0；MAX 实际为 integerOverflow，而非 ok MAX | increment(x) 与 natToU64(x.val) 不同 |
| 凭空增加状态增量 | 输入 1 实际为 ok 5，而非 ok 7 | natToU64(2*x.val+3) 与 natToU64(2*x.val+5) 不同 |

三次原始诊断均为已解析正控定理的结论与目标结论不匹配，分别位于 Negative.lean 第 14、12、13 行。独立审查结合完整 Result、实际生成执行体、四个具体输入及七条已核反例，确认它们是预定的错误契约拒绝；没有将一般类型错误、导入／语法／标识符／lint／超时或工具故障当作语义通过。有状态模型实际传递状态 0→1→2 并相加两次输出，不额外加上最终状态；captures 是另一独立规格，不由本例验收。

独立只读 reader 实际 exit 0，重建所有命令、旧正控来源、37 个独立副本、精确公理、产物和终态；摘要 `20261022-function-item-semantic-negative-independent-review-02/summary.json` 为 `8617c7f2c8d20820e4daa4041a3df4898fd5da0088c553103283661065c4aec0`。独立语义审查摘要 `20261022-function-item-semantic-negative-semantic-review-01/summary.json` 为 `63ff368929cd548b2274b10302a6765fbe4d3ec17280076eb96e627cb0a69b5d`。根审查再次核对原始命题与 125 个语义文件绑定，限定接受这三项负控；单独判定 `20261022-function-item-semantic-negative-root-verdict-01.json` 为 `976278fabfeab36e2790a641b89cfcc7016020939e1358903bec12b447ded715`。上述复核和判定均位于 system 的 `artifacts/formal/tool-candidates/`；原执行收据的 PENDING 标记保持不变。

本批新增七条反例定理及三项限定错误契约拒绝，已有 61 条正控保持原计数。closure／captures、原翻译 warning、Iterator.any 未证明公理、工具完整资格与封存仍开放；三个 closure 来源入口的新续作方案仅静态准备，未执行。没有改动生产 Rust，没有新增运行时／QEMU／Pi 5 验收，也未完成 required／feature、15 项父义务或六个激活子依赖；M08 仍未关闭。


## 无捕获闭包证明与捕获模型类型失败

2026-10-23，接续[三项闭包入口续作](2026-10-20-function-item-source-translation.md#三项闭包入口续作与独立复核)，仅检查两个独立 case：closure 的原 Spec／实际 Probe／四条新证明与精确公理查询，及 captures 原样 Probe 的类型检查。生成模型、原全域规格与四条声明均不修改，不复制既有编译产物；历史 61 条只引用原收据，不重复计数。iterator 不在本批范围。

冻结方案 `artifacts/formal/tool-candidates/20261023-function-item-closure-lean-plan-01/` 的 manifest SHA256 为 `e8cc1d04add530685515f823d8ca631b4cc7ad83370e66d6a59328e02774e5bb`，driver 为 `993ddd6ace85fa7a942103a29d99487b64c95dd88d6f31d3bbab219063e80ec6`，root-freeze 为 `185ef05525173e98595e8ed932cfc0c40084d882dafcb12043fa549f7164d11e`。独立静态复核确认 18 个 manifest 成员、20 个作者文件、两个隔离目录与七条命令；365 个 pins 由根逐项重哈希，完整 argv／cwd／env／timeout／sidecar 向量独立重建一致。

实际 session 12544 以 exit 0 完整结束，收据 `work/function-item-closure-lean-20261023-01/receipt.json` SHA256 为 `c1843ffa7f70eee37f3d89c129c2bfda491fc93ddcbd2ce26e15d9fb3242472d`。七条命令中六次 exit 0、captures Probe 一次 exit 1；三个完成标志为 true，errors 为空，两个后置检查 MATCH。前后完整安装校验均 exit 0、空 stderr；所有 Lean 调用保留 strict warning、单线程与 120 秒上限。

closure 的 Spec、实际 Probe 和 Proof 均新编译成功，stdout/stderr 为空。四条定理分别证明实际 FnOnce 的完整返回值、FnMut 的 Output × Self、两次调用保持真实 Self，以及所有 Option U64 输入的根方程；没有非空、成功或其他新增前提。精确四项公理查询只含 propext、Classical.choice、Quot.sound，没有 sorryAx。证明源 SHA256 为 `1ab4cbeee1e656fc6bfc3e9eeaef8dada37a457562d54779c2afee73ad91b8a0`。

captures 的三处真实 Lean 诊断与先前静态发现对应：

| 位置 | 真实类型冲突 |
| --- | --- |
| Probe.lean 66:4 | FnOnce 方法返回 Result (U64 × closure)，固定字段要求 Result U64 |
| Probe.lean 75:14 | FnMut 方法返回 Result (U64 × closure × backward)，固定字段要求 Result (U64 × closure) |
| Probe.lean 81:47 | 外层解构二元组，但 generic twice 的声明只返回 U64 |

该原始 stdout 只含这三处类型错误，stderr 为空，没有超时、导入、标识符、语法或 warning 错误。captures 没有生成 olean，也没有运行证明或公理查询；这是转换后的接口不一致，不是语义负控通过。原 `natToU64(2*x.val+5)`、状态 0→1→2、最终捕获值读取与全部溢出要求保持不变。

独立只读 reader 实际 exit 0，核对 424 个输入、七个新编译产物、14 份原始输出、完整命令与终态；摘要 `20261023-function-item-closure-lean-independent-review-01/summary.json` 为 `9285a9afa4f44888ef415fe59ed472840e86823efa601618c0709464be48e08f`。独立语义复核摘要 `20261023-function-item-closure-lean-semantic-review-01/summary.json` 为 `086eb71130319c99ca37edf5eebe2c9d1ec84f17939abf90e31a88655a1fe92e`；根重新核对 31 个语义输入。根判定 `20261023-function-item-closure-lean-root-verdict-01.json` 为 `8ca488897fd610e9e195e7a91fac3c14ce7eb4f58761fdd90d217a3f62435f88`。上述复核位于 system 的 `artifacts/formal/tool-candidates/`；原执行／reader 中的起始未覆盖列表和待归因标记保留，当前增量以该独立判定为准。

已有 61 条与本批四条合计 65 条工具夹具局部定理，覆盖 12 个正控 Rust 根及算术依赖；原 13 根计划仍缺 captures 的完整正控。工具源码静态调查发现可复用 Charon partial monomorphization，但捕获 region 的 Unknown 分类及专化 FnOnce／FnMut 的 builtin 映射均需处理，不能仅追加选项或删除返回状态。该修复方向和契约草案只作静态准备，未实施、未运行；摘要 `20261023-function-item-captures-specialization-review-01/summary.json` 为 `8415632b42acdc0292832e4b0aefa48816c750cc1b64a78be166c85b354d7d25`。

本批没有新增生产 Rust、运行时／QEMU／Pi 5 或工具资格验收。captures 的完整语义及后续状态负控、iterator any、原 warning、候选封存、完整 OW、激活构造及调用组合、required／feature、15 个父义务与六个激活子依赖继续 OPEN；M08 未完成。


## 捕获闭包专化候选构建与离线测试依赖

2026-10-23，针对 captures 的三处实际类型错误，完成 Charon 捕获载荷分类与 Aeneas 专化 FnOnce／FnMut 的联合候选。原 captures 全域规格、状态 0→1→2、最终捕获读取、完整 Result 和全部溢出路径保持不变。候选仅修改工具副本中的 11 个既有文件；独立设计与源码复核通过，不将静态复核计作语义验证。Charon 分类对未知或不支持的区域保守拒绝，保留可变证据；Aeneas 核对原始 trait 身份、残余参数、精确父关系和完整方法输入／输出。17 项分类测试只覆盖分类器，仍不能替代实际专化图、来源和 Lean 证明。

冻结方案 `artifacts/formal/tool-candidates/20261023-function-item-captures-build-plan-01/` 的 manifest SHA256 为 `c6aa44a8f02295583556f06f9f8cd1aa042ac54363704386e4384cb3a045a7f7`，driver 为 `6bcc596d45443f0053f992127d9004ebc6a243cec021ca4126471ff7f6189ed6`，root-freeze 为 `ea2111e21f7f546aa4d2145012c5ae031cfbb4f33fac3a0e12bb06b1d269bdb0`。完整 2,206 文件源码独立物化，Cargo registry／git 和 Dune 缓存分别复制并核对内容及 inode 隔离；实际构建禁止网络并保留 locked／offline、单任务和固定工具身份。

实际 session 43518 以 exit 1 结束；终态收据 `work/function-item-captures-candidate-build-20261023-01/receipt.json` SHA256 为 `88fa9e821558adef2f24ae3c3d27924e24b42d88835e50d4f924da42b9da2239`。七条实际命令中六条 exit 0，分类测试 Cargo 命令 exit 101。Charon release bins 编译成功，但测试在获取依赖时报告离线缺少 `crossbeam-deque 0.8.6`；stdout 为空，17 项测试均未运行。这是测试依赖不足，不是分类断言失败或语义负控通过。Aeneas 与四项动态链接检查均未运行，完整候选构建失败。

前后安装校验均 exit 0、空 stderr，七个后置相位 MATCH；2,206 文件源码、110 个输入记录及五棵原始缓存／工具树保持不变。收据 outputs 为空；两个新 Charon 文件仅属未接受的部分产物，现有 Aeneas／AdapterFixture 文件与复制的 candidate07 缓存相同，不能计作 candidate09 新构建。

独立只读 reader 的 session 32348 实际 exit 0，重新核对完整源码和原始树，结论为 `INTEGRITY_VERIFIED_FAILED_BUILD_EVIDENCE`；摘要 `20261023-function-item-captures-build-independent-review-01/result/summary.json` 为 `b38493c4834f30ed7032e4721583be3798cc9432959eb4d2b8fd0c1111847718`。独立失败范围复核摘要 `20261023-function-item-captures-build-failure-review-01/summary.json` 为 `bae26070723880473178520acb6632fcdd81d0ee8e7ee48f994ff4497939d0a9`，确认未运行测试及旧 Aeneas 缓存边界。根判定 `20261023-function-item-captures-build-root-verdict-01.json` 为 `9827312c88514d095df722d4b7f984fd4520ccb592738f2e0f1fbfc78d2c9c75`。三项复核均位于 system 的 `artifacts/formal/tool-candidates/`；原失败收据保持不变。

下一次构建须在新目录补齐 Cargo.lock 校验和绑定的测试依赖，再实际执行全部 17 项测试和 Aeneas 构建；不删除 dev-dependencies、不修改 lock 或移除离线约束。专化来源审计及单 captures 抽取方案尚未开放执行；没有新 LLBC、Lean 证明、工具资格或 M08 验收，已有 65 条局部工具夹具定理不增加。生产 Rust、运行时／QEMU／Pi 5、完整 required／feature、15 项父义务及六个激活子依赖的既有边界保持。


## 捕获分类测试通过与严格构建失败

2026-10-23，补齐并独立复核 15 个 Cargo.lock／registry index 校验和绑定的归档，只增补到新构建私有 registry；12 个 HTTPS 获取、三个本地缓存复用，原 lock、分类测试和 11 个工具源码覆盖文件均未改变。依赖供应收据 `work/function-item-captures-dependency-supply-20261023-01/receipt.json` 为 `30437778b78356add03293a1d0f471e70d94c95ad788e92ac245e580dd3aef2c`，独立复核摘要为 `2fd33b689de61a26847f98d4558df680b2eccc47fdccbabf4dd5cce81327c9b3`；这只接受归档来源，不预先授予构建或语义验收。

新冻结方案 `artifacts/formal/tool-candidates/20261023-function-item-captures-build-plan-02/` 的 manifest 为 `5963455bc487d6b495b295d1396ae32d9bab9f4328b165f46f0f57b12d38f348`，driver 为 `04f5196b346ec967654a4f3dfd012ab3f0ddd5084ffa8ed04f2372491cbd4fed`，root-freeze 为 `b31ba140a3db19b891ff543210dd27c7420bd2ef0db80900a50a68c8021a3a78`。除已复核的依赖增补外，独立复制并核对旧 Rust target 缓存的内容、权限和 inode 隔离；保留 locked／offline、单任务及固定工具身份。

实际 session 77437 以 exit 1 结束。新终态收据 `work/function-item-captures-candidate-build-20261023-02/receipt.json` 为 `a747964d623bd9ebd3d4f7fd04ef26d4500ec83ad7be61899aa8f365b7cc91d1`；九条实际命令为八条 exit 0、一条 Aeneas 构建 exit 1。Charon release bins 与分类测试命令均 exit 0，原始 stdout 精确包含全部 17 个冻结测试名及 `17 passed; 0 failed; 0 ignored; 20 filtered out` 的对应计数；20 个过滤项未运行。此前离线依赖阻断已解除，但分类单元测试不证明实际闭包专化图、来源或精化。

Aeneas 已实际尝试构建，失败不能标为 NOT RUN。完整 stderr 唯一错误块是 `Main.ml:44` 的 `matches_name_with_generics` 未使用，触发严格 warning 32 错误；候选替换其唯一调用后保留了旧 helper，属于工具源码清理缺陷。没有观察到本次依赖、网络、sandbox 或超时失败。四项后续 otool 检查未运行；`main.exe` 仍是 candidate07 缓存字节，AdapterFixture 虽出现变更文件但未执行或接受，收据 outputs 仍为空。

前后安装校验均 exit 0、输出一致且 stderr 为空，八个后置相位 MATCH。完整 2,206 文件源码、253 个前后输入记录及六棵原始缓存／工具树保持一致。独立完整性 reader 的 session 80708 实际 exit 0，核对 321 个绑定文件并给出 `INTEGRITY_VERIFIED_COMPLETE_FAILED_BUILD_EVIDENCE`；归档摘要 `20261023-function-item-captures-build-independent-review-02/result/summary.json` 为 `42fa726482f16ad2d2ffbba178a3e301c90f2475b156502f7930115d84d9831a`。独立失败范围摘要 `20261023-function-item-captures-build-failure-review-02/summary.json` 为 `d132e342652cda830165a8deedab56b8567631cf52ec93bafae8fe013ca6331c`，根另重新核对其 51 个输入。根判定 `20261023-function-item-captures-build-root-verdict-02.json` 为 `b927641b96df8bdf77d9e0625dacc9cdb9ff4a822afddb881e0f2a6521d51569`；以上复核均归档于 system 的 `artifacts/formal/tool-candidates/`。

本批接受完整失败证据及 17 项分类测试结果，未接受完整候选。下一步须在新源码版本清理未使用 helper，保持严格 warning，再独立复核和构建；Charon-only 方案继续禁用，不能用本次失败构建放行抽取。原失败收据和规格保持不变，没有新增 LLBC、Lean 定理、生产 Rust、QEMU／Pi 5 或工具资格；65 条已有工具夹具定理、完整 required／feature、15 项父义务与六个激活子依赖的开放边界保持，M08 未完成。


## 捕获专化候选严格构建成功

2026-10-23，在新的工具源码版本中仅删除 Main.ml 已无调用的 `matches_name_with_generics` 七行块，保留严格 warning 策略及原 captures 全域规格。完整 2,206 文件映射与前次候选相比只有 `src/Main.ml` 改变，新文件 SHA256 为 `d7e8c46a802e6f5a3696b4188e5b7704207133cc164743e3911c81bf030f1d8c`；其余十个覆盖文件、17 项分类测试、Cargo.lock 和已供应的 15 份依赖归档均保持。独立清理复核及构建静态复核通过；原失败收据不改写。

新冻结方案 `artifacts/formal/tool-candidates/20261023-function-item-captures-build-plan-03/` 的 manifest 为 `e5b1130a9f707a54c656f5b11f7ba2f07120a84683b4e7be503ef49065dfb266`，driver 为 `48a9f7a585d4290924700d9a95205a0a9768e6994200b5720266c6a3d2dd3843`，root-freeze 为 `32b6fb869c1cfa6d3b748cea916944cd22019d3b209e72e8dd1dbcc2c9237d1b`。继续使用独立副本、原冻结缓存、locked／offline、单任务和固定工具身份，未复用失败构建的部分 Aeneas 产物。

实际 session 71598 以 exit 0 完整结束，收据 `work/function-item-captures-candidate-build-20261023-03/receipt.json` 为 `03a6271323263bc76defc4152dceea6b7f77a01a9f725131b21e4eb45efee266`。13 条命令全部 exit 0：Charon release bins、17 项分类测试、Aeneas／AdapterFixture 构建、四项 otool 和前后安装校验均完成。原始测试输出精确匹配全部冻结名称，17 passed、0 failed、20 filtered；过滤项未运行。Aeneas 的 64 行 stderr 为编译／归档／链接 trace，无实际诊断块，原 unused-helper 严格编译错误已解除。四个非空可执行文件作为本次未资格候选产物固定，其中新 main.exe SHA256 为 `40a446ab9a5c4a2cf4f2151a45d3ecf7e3052136b5a8b0ec01c1b01546ea09cb`；AdapterFixture 仅构建，未执行。

三个完成标志为 true、errors 为空、八个后置相位 MATCH。完整源码、425 个前后输入记录及六棵原始缓存／工具树一致，四份缓存副本的文件 inode 隔离保持。独立 reader 的 session 68243 实际 exit 0，核对 502 个绑定及 24,228 项检查，摘要 `20261023-function-item-captures-build-independent-review-03/result/summary.json` 为 `c7f5154b007caf5d0cb75dcd57959c8b098b4a1b56cde9e36e2a3682559e65a5`。独立终态范围摘要 `20261023-function-item-captures-build-terminal-review-03/summary.json` 为 `7414bae8cdce6ccb6ec28911bc79022434bbe00ab641089693b40bc711be4b1c`；根另重哈希 reader 的 502 个及范围复核的 495 个绑定。根判定 `20261023-function-item-captures-build-root-verdict-03.json` 为 `2fab00262db5981b072ae1e7f961fe7c87b1277a2f423e336beea676f37790f3`。上述复核均归档于 system 的 `artifacts/formal/tool-candidates/`。

本批只接受未资格候选构建成功、分类单元测试和证据一致性。实际专化图及来源、captures 的完整语义、Aeneas 语义控制和 Lean 证明仍未验收；Charon-only 抽取方案保持禁用，须另行冻结后才能执行。没有新增 LLBC、Lean 定理、生产 Rust、运行时／QEMU／Pi 5 或工具资格。已有 65 条工具夹具定理不增加，iterator、完整 required／feature、15 项父义务及六个激活子依赖继续开放，M08 未完成。


## 捕获专化抽取的前置参数拒绝

2026-10-23，使用已构建的 candidate09，只对原 captures Rust 入口运行 Charon 和前后完整安装校验，不调用 Aeneas、Lean 或未完成的专化来源审查器。冻结方案 `artifacts/formal/tool-candidates/20261023-function-item-captures-charon-diagnostic-plan-04/` 的 manifest 为 `24a80d4a77967ece2f178d1ecab60bb93e12c336a382b6d3afe0598865886283`，driver 为 `acfa57d9eece940761b6b32fed6777eb25aba55bc52d651d985949f22c5c6fdc`，root-freeze 为 `f5d2c3a8d95d64dfbe828da32e347fb6bec90186fb7fbf82d40c1e0995d68308`。原源码、完整 Result／状态／溢出规格和工具构建身份保持不变。

实际 session 84499 以 exit 0 结束；这只表示诊断收集完成。收据 `work/function-item-captures-charon-diagnostic-candidate09-20261023-01/receipt.json` 为 `0cf028456ff98364289631a0be14c09cc39f8de244ee7fc399b562b88154b556`，三条命令退出码为 0／1／0，case 明确为 `CHARON_FAILED_NOT_A_SEMANTIC_NEGATIVE`。Charon stdout 为空，完整 113 字节 stderr 只报告 `--monomorphize-mut=except-types` 必须配合 `--remove-adt-clauses`。全输出目录没有 LLBC，case 目录仅有原 Rust 快照；未进入 captures 翻译，不能计作语义负控通过。

两次完整安装校验均 exit 0、输出相同且 stderr 为空，六个后置相位 MATCH。236 个 pins、283 个文件观测、完整 2,206 文件工具源码和 opam／native 保存的前后记录一致。独立终态复核逐一重哈希源码及原始流，摘要 `20261023-function-item-captures-charon-diagnostic-terminal-review-01/summary.json` 为 `26a2dff10073c8d9046965daffc82f0f89eb900e5a828808f66adbcfb2817d71`；根另核对全部 2,504 个绑定。两条 validator 的实际 argv 使用 `.venv/bin/python`，冻结向量却记为它解析后的 Homebrew 路径；两者对应相同已绑定 inode／字节，但不能称三条 argv 字面全等。原计划及收据不改写，后续方案须准确记录实际调用路径。根判定 `20261023-function-item-captures-charon-diagnostic-root-verdict-01.json` 为 `d29e6d30e83da9e704cf12a1623ea52ae9f77057bedaf00b01323dd99513bcfe`；上述复核归档于 system 的 `artifacts/formal/tool-candidates/`。

源码检查定位到单 target wrapper 在 `bin/charon/main.rs:228` 先调用 validate，而 driver 在 `bin/charon-driver/driver.rs:315` 才应用 Aeneas preset；该 preset 本来会启用 remove-adt-clauses 和 lift-associated-types。下一配方需显式传入这两项以满足前置校验，不能只补第一项；preset 后续再追加通配符，预期序列化 lift 列表为两个 `*`，须在新方案中精确绑定并由实际输出核对。关联类型展开用 any 匹配选择 trait，重复模式不新增一次变换。此方向仍是静态诊断，尚未重跑；不修改工具源码、Rust 或独立规格。

本批只接受配置失败证据及完整收集结果，没有实际专化图、LLBC、Lean 定理、工具资格或 M08 验收。65 条已有工具夹具定理不增加；完整 captures 语义、iterator、required／feature、15 项父义务及六个激活子依赖继续开放。下一次实际执行须使用新冻结配方与新输出目录，保留本次原始失败。


## 捕获专化原始 LLBC 收集成功

2026-10-23，保留上次前置参数失败，在新目录执行已修正并独立审阅的 Charon-only 配方。显式传入 `--remove-adt-clauses` 和 `--lift-associated-types=*`，仍使用同一候选工具、原 captures Rust 与完整 Result／状态／溢出规格。冻结包 `artifacts/formal/tool-candidates/20261023-function-item-captures-charon-diagnostic-plan-06/` 的 manifest 为 `ee3895cc4ee543b59d230f8bcdbf1d07d6551af356d153aec9af6455da1b0419`，driver 为 `6861ffc9b3a0ac66c65c58ba105db3b13410f49a755dee59eb74af32c51673e4`，root-freeze 为 `f452dddd28330ed3c7259aa0ccfd6fb4ecead90f9332cf0305195ff64ae7b003`。两个 validator 的冻结向量已使用实际 `.venv/bin/python` 调用路径。

实际 session 81488 以 exit 0 完整结束。收据 `work/function-item-captures-charon-diagnostic-candidate09-20261023-02/receipt.json` 为 `20b0b47a8c17f25888af9c25c1c82e04c5d950d27b5fdc11ce25a08601d7902e`；三条命令全部 exit 0，terminal、collection_completed、finalization_completed 均 true，errors 为空，六个后置相位 MATCH。Charon stdout/stderr 均为空；唯一新 LLBC 为 `cases/11-captures/probe.llbc`，175,248 字节，SHA256 `61c81bea1852f8e89e6d7d8bda6d9cf20b827c0b7416f228ca415ee151b738db`。`has_errors` 明确为 false，完整 options 按类型敏感 JSON 比较与预期相同，包括两个 `*`；原始产物未编辑。case 状态为 `RAW_LLBC_COLLECTED_UNACCEPTED_SOURCE_GRAPH_OPEN`。

独立终态复核核对 363 个 pins、416 个输入观测、2,206 个工具源码文件、六份原始流及保存的环境前后记录；本次三组 argv／cwd／env 均字面匹配。复核摘要 `20261023-function-item-captures-charon-diagnostic-terminal-review-02/summary.json` 为 `1a12a87ffa3f44125a03d692436721dff0696be8debb1c4993de0c8cb37123e8`；根重新核对其 2,632 个绑定、全部输入／输出文件身份、原始流及完整选项。配方发布复核 `20261023-function-item-captures-charon-diagnostic-release-review-06/summary.json` 为 `bf28153e7d763932e855ce36854042c226224ba5695b8b2d9d9ccc1dc6416cdd`，417 个绑定重验一致。根判定 `20261023-function-item-captures-charon-diagnostic-root-verdict-02.json` 为 `ee1ef240336c19b686c95be7e9645c853a6271bfe40a0fbfd1050ea1d811bc77`，只接受原始收集及证据完整性。上述包均位于 system 的 `artifacts/formal/tool-candidates/`。

独立只读图观察定位到实际 `twice`、FnOnce、FnMut 和 Destruct 四个专化 origin，记录原始方法身份、真实调用字典、空 region binder、全部 body 差异和 unwind 路径，未执行现有或新审查器。观察摘要 `20261023-function-item-captures-actual-graph-observation-01/summary.json` 为 `64ab6711aae0ce54383bced775f50ce7f26448b789883dd575bdd84d4f223a90`，16 个输入绑定已复核。该观察不能替代完整来源图验收：审查器仍须补全泛型字典代换、方法 origin 对应、layout hash 域、vtable 元数据边界及真实图变异反控；这些新表示不能通过擦除 region、忽略字段或一般 dangling-reference 例外放行。

本批未调用 Aeneas 或 Lean，没有新模型类型检查、语义证明、公理审计或工具资格。已有 65 条工具夹具定理不增加；captures 全域规格及后续负控、iterator、required／feature、15 项父义务与六个激活子依赖仍开放。没有新增生产 Rust、运行时／QEMU／Pi 5 验收，M08 未完成。下一步先按实际图实现并独立审阅有界来源审查器和结构反控，再推进翻译与证明。


## 捕获来源审查正控的属性 Span 拒绝

2026-10-23，完成有界来源审查器、34 项结构反控与执行器的独立静态审阅后，运行首批 Python-only 来源审查。冻结方案 `artifacts/formal/tool-candidates/20261023-function-item-captures-source-audit-plan-01/` 的 manifest 为 `daa76eb2422c7691da9680224b69791bd158905e63a9b3b4378f40298a21198f`，driver 为 `e27b1fbc5066549714ce0b9bc1e801f5f939fdcd0d6a5c0b2b10a4b3712ad155`，root-freeze 为 `d60b0ed4bea5a1f03a677d7d24d350e1f9993f18b0c29293f1d8151279d0f7ee`。93 个冻结成员、161 个输入绑定及完整调用向量经回读匹配；独立 release review 摘要为 `8503bc00fafefb6756c00331ce4f6406668cf5d264fc6e49aaa56bbd150360e1`。执行器强制两个正控先通过、保留完整返回证据比较、回收中断 worker 并复核私有输入，sandbox 限定新输出目录写入并拒绝网络。

父进程实际 exit 1。收据 `work/function-item-captures-source-audit-20261023-01/receipt.json` 的 SHA256 为 `462831fc695fd3625bac2ed5d96b06c003bf05b949bbc9530fec07d0c7d9cef4`；terminal、collection_completed、finalization_completed 均 true，errors 为空。原始 LLBC 与仅重新编码 JSON 的副本两个正控均实际 exit 3，stderr 为空，精确返回 `ValueError: Untagged outside span`；无超时或中断。全部 34 项逻辑反控和两项辅助 helper 观察均为 `NOT_RUN_POSITIVE_FAILED`，反控通过数为零，成功返回证据等价尚未到达。161 个输入前后身份和摘要、两个私有副本及四份原始流已重新核对。

独立只读终态审查为 `COMPLETE_FAILED_POSITIVE_COLLECTION_NO_CONTROL_COVERAGE`：13 项检查、172 个绑定匹配，摘要 `20261023-function-item-captures-source-audit-independent-review-01/summary.json` 为 `437d809747e0ddcfab84bd0d704af02e1f69b82c8c7e0ae8f5ecb8a01a79527b`。根判定 `20261023-function-item-captures-source-audit-root-verdict-01.json` 为 `b7d4c25625e8c821e6b3c9e47839a74422882ad63e9c0dabe26557f37c3b04cc`。上述复核与判定保存在 system 的 `artifacts/formal/tool-candidates/`；原收据、冻结审查器及反控不修改。

静态定位到 Charon 的 `Attribute::Builtin(TrackCaller(Span))`：新旧 LLBC 各有八处合法 `item_meta.attr_info.attributes[i].Builtin.TrackCaller` 属性，首处为 fun14；审查器只对字段名 span/generated_from_span 选择 span 域，遗漏该显式类型位置。后续需按真实 Rust 序列化定义补全精确属性位置的解码与反控，不能对任意同名字段或任意 Untagged 放行。修复及实际重验尚未完成。本批没有调用 Charon、Aeneas、Lean 或安装 validator，没有新语义定理、工具资格、生产 Rust、QEMU 或 Pi 5 验收；65 条工具夹具定理与 M08 的全部未完成义务保持原边界。


## 捕获来源审查正控的合成局部位置拒绝

2026-10-25，按真实属性类型位置补全 TrackCaller Span 解码后，运行第二批 Python-only 来源审查；上一批属性拒绝及冻结产物保持不变。使用独立静态审阅过的 source03 和新增四项属性反控；本次完整执行配方由根审查，未声称重新取得一次独立完整配方审查。冻结方案 `artifacts/formal/tool-candidates/20261025-function-item-captures-source-audit-plan-01/` 的 driver 为 `ef4826464dea334c82bb9bf6a7e66450e388b73022b180c749b023aedcc56c3b`，manifest 为 `c51ff671450e03d2686a9c5a120fa80e854f69c7d64204f960eea9e5b0c6d071`，root-freeze 为 `3f183aecedc5432b3b6ef1c5617180ae80c29c72997bc78512b22fc5e711c1c1`。106 个冻结成员、189 个输入绑定及 42 项计划观察均已回读。

父进程实际 exit 1。收据 `work/function-item-captures-source-audit-20261025-01/receipt.json` 为 `02962d9941f2b51e27e42437faf30938c76a28b63df0a155eb6f43ea062f8eb4`；三个完成标志及输入后置匹配均 true，errors 为空。原始与重新编码 JSON 两个正控均实际 exit 3，stderr 为空，精确返回 `ValueError: local span outside embedded bytes`；无超时或中断。38 项逻辑反控及两项 helper 观察全部为 `NOT_RUN_POSITIVE_FAILED`，没有正控成功比较或反控通过。根重新核对 189 个输入的身份和摘要、四份原始流及两个私有副本；副本前置保障为 worker 内摘要门，不追认一份不存在的复制前 stat 记录。

独立只读终态与来源复核核对 16 个绑定，确认两个失败及直接生成来源；该限定复核不冒充完整 189 项独立审计。归档 `20261025-function-item-captures-source-audit-independent-review-01/summary.json` 为 `a64e29da4860dc2a970b16a2b727bdf1b62f0d2e94569d7a1178035dba621278`。新旧 LLBC 中实际 call_mut 的 local2 均为 tupled_args，使用精确 file0／起止 0:0／无 generated_from_span 的合成位置；直接来源为 translate_closures.rs 的 tuple 参数插入，经 Locals::new_var 调用 Span::dummy。普通源码位置继续要求合法行号和字节范围。

已准备 source04，仅承认完整局部变量形状和精确合成位置，并要求该位置唯一归属于真实根闭包图解析得到的 mut_fun；保留完整历史函数体及最终全图比较。独立静态审查结论为 NO STATIC BLOCKER，11 个成员和 69 个外部绑定匹配；归档 `20261025-function-item-captures-dummy-span-static-review-04/summary.json` 为 `a0fad9abdfb179519d6b85d313802c2cd2bae42bcdf62a1af19df8410627214f`。未导入或执行新审查器，正控与针对合成位置的反控仍待运行。候选源码保存在 `20261025-function-item-captures-specialized-source-audit-04/`，source SHA256 为 `64aec73b18440248c03f0eef484647318411366510003854b17b75cd09c90030`。

根判定 `20261025-function-item-captures-source-audit-root-verdict-01.json` 为 `c233a0aebbd7d83a24602f46ce960de1153ffcd3a1363847ffc3b474204337f1`；上述归档均在 system 的 `artifacts/formal/tool-candidates/`。本批仅接受完整失败证据、来源定位及限定静态审查，没有新增 Charon／Aeneas／Lean 执行、语义定理、工具资格、生产 Rust、QEMU 或 Pi 5 验收。65 条工具夹具定理、15 项父义务及六个激活子依赖的原边界保持，M08 未完成。

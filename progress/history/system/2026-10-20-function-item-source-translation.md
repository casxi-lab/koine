# 函数项候选07：真实 Rust 测试入口翻译

日期：2026-10-20。system `feat/shared-group-stop@b3b0713a807d43ea4a5a5f9afc5b0c0614e6acdf`，协调分支 `docs/shared-group-stop`。本批接续[候选07表示检查](2026-10-20-function-item-substitution-diagnostic.md)，使用同一未封存 main，不修改生产 Rust、工具源或独立规格。

冻结范围为11份完整 Rust 测试源、25个独立抽取入口：13个正向／保持行为入口、10个不支持／既有高阶约束入口和两个 iterator 诊断。它们是证明工具的源级测试入口，不是25项内核功能证明。独立契约保留全部 Option／U64 输入及溢出情况，FnMut 返回 Output 在前、Self 在后，并要求实际生成适配器、调用者和副作用对应；具体见冻结 `20261020-function-item-qualification-plan-02`。生成 Lean 不等于类型检查、语义证明或工具资格。

## 首轮校验进程失败与限定修订

首轮 session 14641 / 控制器 exit 1，在任何 Rust case 之前终止。封存校验 before PID 54251、after PID 54524 均实际 exit 0，stdout 均报告5,748个源码文件和89,399个运行输入匹配；但两次 stderr 各含70条系统 Git 的 xcrun 临时缓存写入拒绝，因此严格空 stderr 条件均失败。最终状态 `INPUT_STABILITY_OR_FINALIZATION_FAILED` 保留，cases=0；Charon、Aeneas、Lean 均未启动。此处不能把内层校验的 JSON 或 exit 0 当作本轮通过。

源码核对确认 `installation.git()` 固定使用 `/usr/bin/git`，另建最小环境，只透传 HOME，未透传 TMPDIR；改外层 PATH 无法改变该行为。封存模块保持原样。第一次独立 Git smoke 只允许当前 Darwin 用户临时目录内 `xcrun_db-<字母数字>` 文件，实际 PID 55627 / exit 0 返回精确 HEAD，但 rename 到最终 `xcrun_db` 文件仍被拒，故为 FAIL。第二次只再允许同目录精确 `xcrun_db` 文件，PID 55814 / exit 0、精确 HEAD 与空 stderr 均符合原预期；缓存存在／摘要变化和原输入身份均保留。

修订02新增单独 `validation.sb`，仅两个完整封存校验命令选择它；它在原沙箱上追加上述一条有首尾界限的文件名正则和一条精确文件规则。Charon/Aeneas 仍使用原 `build.sb`，网络拒绝、封存安装只读、严格 stderr、每命令超时、11份源、25根、独立规格及分类规则均未改变。没有放开整个临时目录，也没有过滤错误文本。

| 前置记录（system `work/` 下） | 结果 | 收据 SHA256 |
| --- | --- | --- |
| `function-item-rust-translation-candidate07-20261020-01` | 抽取前终止，0 case | `50839e3b6d2284e49e264ba2dca50bcbebfa60d266f436da1a54b0cecfefec23` |
| `function-item-rust-validation-git-smoke-20261020-01` | 精确 HEAD、rename 错误，FAIL | `4804df3bac98361af6bbc86b006e0b0e8ae26f921ebfebaa95788b304b3401ff` |
| `function-item-rust-validation-git-smoke-20261020-02` | 精确 HEAD、空 stderr，PASS | `b3e947ebc9cb467394499be8e116fc0e36cdbdae5ad9c8bbfeeb6f81c17b3740` |

root 对首轮收据重哈希122个绑定输入及四份原始输出，逐行确认140条错误仅为上述缓存拒绝；绑定输入与候选源码 after 均 MATCH，完整校验阶段仍按严格判据记 FAILED。复核包 `artifacts/formal/tool-candidates/20261020-function-item-rust-preflight-failure-root-review/summary.json` SHA256 为 `46ab787485fc1bd004e7a0fa65081d36aa4a16ddd0a4525e932fd193f3b55968`。

## 第二轮实际结果

修订02实际 session 39974 / 控制器 exit 0，仅表示25个入口的观察收集完成。49条命令包含两次完整封存校验、25次 Charon 和22次 Aeneas。全部 Charon exit 0；Aeneas 为12次 exit 0、10次 exit 2，另外三项在源审计时停止，未启动 Aeneas。前后完整封存校验均满足 exit 0、空 stderr 及原5,748／89,399文件身份；五项最终检查 MATCH，控制器 errors 为空。

| 分类 | 入口 | 实际边界 |
| --- | --- | --- |
| 10项生成观察 | `direct`、`function_item`、`generic_item`、`named_local`、`some_none`、`none_some`、`receiver_roundtrip`、`fallible_success`、`fallible_item`、`custom_impl` | 原日志协议通过，生成文件保留；尚无 Lean 类型或独立语义验收 |
| 10项拒绝待审 | `shared_payload`、`shared_return`、`returned_mutable_borrow`、`early_bound_borrow`、`multiple_arguments`、`aggregate_output`、`unit_output`、`borrow_outlive`、`regions_outlive`、`types_outlive` | 均为 Aeneas exit 2；具体守卫、源码位置和完整错误须独立核对，非零本身不构成负控通过 |
| 3项源审计未决 | `closure`、`captures`、`iterator_closure` | 本地 compiler shim 的 body span 指向 core 源，冻结审计器拒绝；未运行翻译 |
| 2项输出协议未决 | `fallible_failure`、`iterator_item` | Aeneas exit 0，但报告未知外部定义 warning，严格协议拒绝 |

原始收据为 system `work/function-item-rust-translation-candidate07-20261020-02/receipt.json`，SHA256 `0cb65ec92243614767fafa0c5785a20f7445bddc11b046e9c5dc805623a2a639`，状态为 `25_ROOT_OBSERVATIONS_RECORDED_PENDING_REVIEW_NO_ACCEPTANCE`。冻结方案 `artifacts/formal/tool-candidates/20261020-function-item-rust-translation-candidate07-plan-02/summary.json` SHA256 为 `abfa9aafcd7988155a318ae63ff3cbbe84a1bae96fceb108fe4d4e6854b32385`；驱动为 `352b2559013a85dcfcd6b4204497a2733d04eb6b696a50bb03361a6ab823ec9a`。独立规格、源码测试矩阵和候选 main 身份保持不变。

root 重哈希125个绑定输入、89个生成产物、49条命令的98份原始输出，并核对25个唯一入口、11份原源、各命令退出和前后完整安装结果相等。复核包 `artifacts/formal/tool-candidates/20261020-function-item-rust-campaign02-root-review/summary.json` SHA256 为 `ca038479c0b972a1978b47098f75c6e8608fcd2ba03d5b775a9c6b7fce3f2520`。这是执行来源回读，没有重跑编译器或 Lean。

## 未决原因与后续证明范围

三项源审计失败均涉及 compiler `TraitImpl call_once` 的 body span：`closure`、`captures` 为本地 fun22，`iterator_closure` 为 fun23；唯一首次存储的外部 span Value 在 `/body/Structured/span/Value/1/data`，指向 `/rustc/library/core/src/ops/function.rs:250:4–250:70`。原始 item metadata 仍指本地 closure。这是冻结的“全部本地声明 span 必须属于 lib.rs”规则与编译器 shim 来源的具体冲突，当前记录保持拒绝。后续须绑定 shim 身份、完整来源和允许的精确位置；不能全局放宽本地声明来源检查。

两项 exit 0 的未决日志都含 ANSI 93 的 unknown-external warning，原协议只允许39／91／92控制码，因此报 unexpected terminal controls。该警告本身有语义意义，不能只去除颜色或允许新控制码便宣布成功。`iterator_item` 生成了实际 `Iterator.any` axiom，继续只作诊断；`fallible_failure` 没有词法 axiom/opaque 命中，但未知外部定义及其完整依赖仍需核对，不能以词法清单为空代替 Lean 公理审计。

十项实际拒绝的首错误已回读：shared payload 在 early generic 中含 region；early-bound borrow 含 nonlocal lifetime；multiple arguments 不符合单个 scalar／局部绑定共享引用输入；四种 shared/mutable/aggregate/unit 输出不符合 scalar 输出限制。三个原有 outlive 根仍在 `TypesAnalysis.ml:1021` 拒绝 higher-ranked 与 free lifetime 之间的约束。全部原始 stdout/stderr 保留，未将控制器收集成功提升为语义负控验收。

实际生成的函数项适配器须按其固定 callee 证明：Option／命名本地函数的 `call_mut self x` 调用选定 callee 并返回 `(output, self)`，不能把任意 self 参数改当实际被调函数。真正 `BuiltinFnMut` 的任意函数语义与这种固定函数项语义分开；后续证明必须引用实际生成符号和真实 Result／副作用。当前仅完成源码和符号的只读审查准备。

Lean 警告策略方案02已冻结，尚未执行。它保留无警告正控、普通 warning 正控、`-DwarningAsError=true` 升级拒绝三项固定预期；只在安装校验进程添加同样两条精确缓存权限，Lean 自身仍使用原沙箱。该包 `20261020-function-item-lean-warning-plan-02/summary.json` SHA256 为 `beb88e3e0ce6b1cd9db5055c8b811b8d4c42b5ba904c95f96c2b428685721df9`，manifest 为 `523a296aab868c25f00b05c9369b7a9343ed502c74d3b3565c48f39556ff0a6f`，driver 为 `fd73c6439cf6dcfbea60e17135273c3ee6d7bfe4d7eb89e8d68314eea1a630ac`。冻结不等于执行或验收。

本批没有修改生产 Rust，没有新增 Rust／QEMU／Pi 5 验收。候选工具仍未封存，Lean 类型检查、独立语义及新工具资格未完成；完整 OW、激活、构造链、required／feature 门与15项父义务、六个激活子依赖继续 OPEN。

## 独立入口审查与 Lean 警告策略实测

25根独立只读审查随后完成，两个实际 Python reader 均 exit 0。审查逐项绑定原11份完整 Rust 源、嵌入源文本、入口定义与透明 body；核对12份生成正文、实际函数项适配器的固定 callee，以及 custom Counter 的名义类型／impl／方法。十项拒绝均匹配完整 stdout、精确 Rust span、工具守卫位置及 exit 2，且没有生成 Probe.lean；原始 stderr 与栈保留。结论为预期不支持域的拒绝观察，语义负控、Lean 证明和工具资格未因此通过。

原字节审查包位于 system `artifacts/formal/tool-candidates/20261020-function-item-rust-campaign-independent-review-01/`，16个成员由 inventory 绑定。`package-summary.json` SHA256 为 `d6a744e937611c880a41bc00d5c64847077a5ba2e29a4c9e983aec69e745ee86`，inventory 为 `993583cba22e9505c1c2c12fee9ce7388d1efe100d17d87cea3ab98a948ac69f`。reader 开发时两次枚举／预期列号错误及最终通过输出都保留，不把这些 reader 错误当作翻译器或语义负控结果。来源修订另须解析 span 的 Deduplicated 引用；唯一首次存储 Value 的位置不代表所有引用位置都已获得来源证明。

已冻结的 warning 方案02随后按原命令实际执行：session 54984 exit 0，结果 `PINNED_WARNING_POLICY_OBSERVED_NOT_QUALIFICATION`。三个实际 Lean 进程依次为 PID 58989、59018、59019；固定控制全部匹配：

| 控制 | 原始结果 | 编译产物 |
| --- | --- | --- |
| 无警告且 `warningAsError=true` | exit 0，stdout/stderr 均为空 | 一个非空 NoWarning.olean |
| 同一 warning 源，选项 false | exit 0，唯一第7行第0列 warning 标记，stderr 空 | 一个非空 WarningControl.olean |
| 同一 warning 源，选项 true | exit 1，相同位置唯一 error 标记，stderr 空 | 无任何五类编译产物 |

两份 warning 源逐字相同。安装校验 before PID 58803、after PID 59028 均 exit 0、空 stderr，输出同一封存安装身份；最终输入／输出和安装检查均 MATCH，errors 为空。真实收据 `work/function-item-lean-warning-policy-20261020-01/receipt.json` SHA256 为 `ffc70199dccbc93927bfca13d01f6897e806efbfb5804702b99794af963cfcbf`。root 独立核对五条命令的真实 argv、三个精确 LEAN_PATH、完整诊断与五类 sidecar 枚举，重哈希64个绑定输入、两个产物、十份输出并核对文件身份；未重跑 Lean 或大型安装扫描。两文件 root 复核包 `20261020-function-item-lean-warning-root-review/summary.json` 为 `c35309b457528cea6ba31e3b39d1f75050fe51f15571019afbd74dc45cd4d096`。

本批只确认固定 Lean 的警告拒绝策略可以按预期执行。真实生成 Probe.lean 的类型检查、公理闭包及独立语义仍未运行；三项 closure 来源与两项翻译 warning 保持原失败记录，所有内核 required／feature 及 M08 完成状态不变。

## 实际生成模型编译与公理查询

在上述 warning 控制通过后，按冻结方案实际执行生成模型检查，session 16616 / 控制器 exit 0。28条真实命令包含两次完整安装校验、13次源模块编译和13次公理查询模块编译；12份实际生成的 Probe 与原独立 Spec 均保持原字节，分别使用独立 case 目录及仅含该目录与九个原封存库的 LEAN_PATH。所有源模块编译均 exit 0、stdout/stderr 为空，并产生新的非空主 .olean。全部查询编译也为 exit 0、空 stderr，原始 stdout 精确覆盖68个冻结名称，无额外、重复或缺失记录。

这68项由65个已审生成声明、额外的 Iterator.any 自身和两个原 Spec 定理组成，不能称为68项新的语义定理。所有查询均没有 sorryAx；Spec 和11份生成模型的指定声明仅依赖允许的基础公理，iterator_item 的根与 any 自身仍依赖实际未证明公理 `FnItemProbe.core.slice.iter.Iter.Insts.CoreIterTraitsIteratorIteratorSharedAT.any`。其编译成功不关闭该外部语义缺口。fallible_failure 本次指定声明未发现范围外公理，但原 Aeneas 翻译 warning 仍记 `TRANSLATION_WARNING_UNRESOLVED`；本批未更改原翻译器、日志协议或旧收据。

安装校验 before PID 60387、after PID 60685 均 exit 0、空 stderr，输出同一安装身份；最终两个检查均 MATCH，errors 为空。前后校验使用原两条精确 xcrun 缓存例外，Lean 使用网络拒绝／原输入只读的独立 profile。实际收据 `work/function-item-generated-lean-20261020-01/receipt.json` SHA256 为 `8671a0c5acfaa6f58b3e36b95a99e0861baad7d4dd08e34b5d47689267bb5568`，状态为 `GENERATED_LEAN_OBSERVATIONS_RECORDED_NO_ACCEPTANCE`。冻结包 `20261020-function-item-generated-lean-plan-01/summary.json` 为 `f357e0312752b6a0243a0bd083fccf88ddb263f2dc86422f7d14013f04db8f2b`，manifest 为 `b68d3f45e0cb123ffbcfe31c26eb967bb4b26692bc88dd4981a4d74cdd076305`。

root 另行实际执行只读 reader，重哈希408个绑定输入、62个编译产物及56份原始输出，核对28条精确 argv、逐次新产物、13个隔离模块与68项查询；未重启 Lean 或安装扫描。复核包 `20261020-function-item-generated-lean-root-review/summary.json` 为 `58d0e38e1f2da7f644242fe055ab1552d3b5ec6cd7e4856530c50ba5daad273a`。其结论是编译及公理观察与原始证据一致，独立语义精化和语义负控仍 NOT_RUN。

独立只读审查再次核对同一408输入、62产物、28条命令和56份日志，确认相同68项查询及两项原翻译 warning 的未决边界，无阻塞问题；未重新编译。四文件审查包 `20261020-function-item-generated-lean-independent-review-01/summary.json` SHA256 为 `937b0e28a801a9b652a6d74cade7663af89310ba21b340e32ca1583acfb4759c`。

本批推进了真实生成模型的可编译性及指定声明的公理检查；三项 closure 来源、两项翻译 warning 的原分类保持不变。没有新增生产 Rust、Rust/QEMU/Pi 5 结果，也没有授予候选工具资格。完整 OW、激活构造链、required／feature 门、15项父义务和六个激活子依赖继续 OPEN。

## 三项闭包入口续作与独立复核

2026-10-22 执行，10-23 保存复核记录。本批只续作原矩阵中的 closure、captures、iterator_closure 三根、两份 Rust 源；原 25 根／11 源不重复计数。保持候选07、完整 Rust、原 Spec 和输出协议不变，仅使用已独立审阅的精确 compiler shim 来源例外：绑定名义 closure、FnOnce／FnMut impl、实际本地 callee、完整签名与转发体，以及封存的 core `function.rs` 和 rustc `shim.rs`。来源检查不构成编译器转换或生命周期转换的语义证明。

冻结方案 `artifacts/formal/tool-candidates/20261022-function-item-closure-continuation-plan-01/` 的 driver SHA256 为 `bab579c8f39677e53be5a00af1a344a517bd40c5a940e6aa7c0c1ae51c810f97`，root-freeze 为 `aaf89a146b455f05072193c30d9cbd1a00a0accd7a1c38ee8a082a060180091e`。12 个 manifest 成员、15 个作者文件与 241 个 pins 均绑定；独立静态审查核对 34 项及全部八条潜在命令。该静态摘要为 `6db840338c58dbf611ced37c588b0bc46979c7c117a7889e2e2046a867ad05c4`。

实际 session 50472 以 exit 0 完整结束。收据 `work/function-item-closure-continuation-candidate07-20261022-01/receipt.json` 的 SHA256 为 `fbdc722c0f0493b64bf104864ef06c30ba0d25fdc159ebdf3ac7e38a6921e557`。八条命令为两次完整安装校验、三次 Charon 和三次 Aeneas，均 exit 0；三个完成标志为 true，errors 为空，六项后置检查均 MATCH。前后安装保持 5,748 个源／89,399 个运行输入身份，候选 main 与源树不变。

| 入口 | 实际生成观察 | 尚未完成的检查 |
| --- | --- | --- |
| closure | 来源及原精确输出协议通过；生成 Unit 环境、Option.is_some 调用及保持 Self 的 FnMut 返回 | Lean 类型检查、完整 Option 规格精化及公理审计 NOT_RUN |
| captures | 来源及原精确输出协议通过；保留捕获增量与 backward 返回代码 | 静态发现三个接口矛盾：FnOnce 额外返回捕获值、FnMut 额外返回 backward 函数、twice 声明 Result U64 而根解构二元组；真实 Lean 诊断 NOT_RUN |
| iterator_closure | 来源通过并生成模型，实际 stdout 含 unknown-definition Warn | 原协议仍拒绝 ANSI 93／额外 Warn 记录；实际 any 公理保留，类型与语义均未验收 |

captures 的原全域方程仍为 `natToU64(2*x.val+5)`，必须保留两次调用的状态 0→1→2、最终 n 读取及所有溢出路径。静态接口矛盾不能通过手改生成体、替换为 custom 模型或缩小输入域消除；后续先原样类型检查，再修复真实转换边界。

独立只读 reader 已实际 exit 0，重建 253 个输入、13 个产物、16 份原始输出、三条真实 nominal shim 链及完整终态；摘要 `20261022-function-item-closure-continuation-independent-review-01/summary.json` 为 `ffa18aa8ac1362a3ef32a81f102512706c1f279800f6f454cc1d5004df73dc58`。独立语义审查逐项核对实际源、LLBC、三份生成正文、原规格和日志；摘要 `20261022-function-item-closure-semantic-review-01/summary.json` 为 `edb82e6eeb0310e3387772c8a19b90f6bec9ca92edd5d427f122f631a8e301c7`，38 个语义输入由根重新核对。上述审查包位于 system 的 `artifacts/formal/tool-candidates/`。根判定 `20261023-function-item-closure-continuation-root-verdict-01.json` 为 `fb9fb436ce6e6b7288eb20922e01332579a93057bcfa4c0dc83f2101b61bc2bd`，仅接受这批来源和翻译观察；原 PENDING 收据保留。

本批没有新增 Lean 证明、生产 Rust、Rust／QEMU／Pi 5 或工具资格结果。已有 61 条函数项正控及其负控保持独立历史计数。closure/captures 的完整语义、iterator 未知依赖、工具封存、完整 OW、激活构造和调用组合、required／feature、15 个父义务与六个激活子依赖继续 OPEN；M08 未完成。

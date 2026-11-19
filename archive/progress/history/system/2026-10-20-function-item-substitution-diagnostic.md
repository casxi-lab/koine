# 函数项适配器：绑定变量修复的隔离诊断

日期：2026-10-20。system 基线 `b3b0713a807d43ea4a5a5f9afc5b0c0614e6acdf`，分支 `feat/shared-group-stop`；协调分支 `docs/shared-group-stop`。

本批只涉及私有工具候选和诊断产物；system 生产源码、versioned 契约/证明、政策与封存安装均未修改。新候选尚未获得工具资格或 feature admission。

实际旧签名观测显示：把 `Self = TFnDef` 代入方法 binder 时，旧 Charon 把函数项内部的局部 `Bound(0, 0)` 错移为 `Bound(1, 0)`；随后移除方法 binder，FnMut 的内部区域被捕获为 receiver 的 `Free 1`，FnOnce 的空方法 binder 则触发 `Not_found`。候选05新增对 `Charon/Substitute.ml` 的明确源码覆盖：lifted substitution 直接保留输入局部 Bound0，其余输入按层替换；输出以 cutoff 保留内部绑定、移动外部绑定，并同样处理 `tr_self`。普通/区域 binder（含空 binder）增加层级，使用 Free 参数的 item binder 不增加层级。原五个 Aeneas 候选文件、完整签名 guard 和独立语义规格未放宽。

两次独立构建分别以单 job 完成，均有真实 exit 0；各生成 main、AdapterFixture、SubstitutionEntry、SignatureDiagnostic 四个非空程序。两棵源码各 2,206 文件，精确差异仅为 `Substitute.ml` 和旧/新 API 入口；oracle 与签名打印器完全相同。2,201 个封存来源文件、完整 opam/native 输入、原 COW 缓存及全部执行绑定的前后检查均一致。COW 缓存仍为 `UNQUALIFIED_DIAGNOSTIC_CACHE_REUSE`，平台/SDK/dyld 完整依赖闭包仍 OPEN。

独立 oracle 的实际结果为：旧版 exit 1，72 项中 37 PASS、10 MISMATCH、5 EXCEPTION、20 DID_NOT_REJECT；只有指定的 10 项逐值匹配手写旧 AST，作为约定反例，另外 25 项失败只保留观察。候选 exit 0，72 项全部 PASS，两版期望元数据一致。独立签名模式两进程均 exit 0：旧版完整复现上述原始失败；候选 FnMut/FnOnce（ID 23/24）均 COMPLETE，六个结构相等判定全为 true，外层控制器也逐字段核对，唯一 ABI 对应仍为 rust-call → Rust。严格输出控制另有 19 项 synthetic Python 测试通过；它们不计作替换语义用例。

后续 AST 阶段仍以 FAILED 终态保留：baseline 适配器检查 PASS，另外 15 项 guard/control PASS（包括修正 TypeVar 标签后触达的原拒绝 guard）；完整 baseline 翻译 exit 2，在 `SymbolicToPureTypes.ml:560` 的 `compute_back_ty_num_levels` 遇到尚未支持的 `TFnDef | TFnPtr` 分支，报 `Arrow types are not supported yet`。因此 `value-type-generic-mismatch` 为 NOT_RUN。该收据共 18 条：16 PASS、1 UNEXPECTED_RESULT、1 NOT_RUN；源码、opam、native 的 after 校验均 MATCH，不能把 guard 通过写成完整翻译通过。

| 收据（路径均在 system `work/` 下） | 真实会话 / 控制器退出 | SHA256 |
| --- | --- | --- |
| `function-item-substitution-baseline-build-20261020-01/receipt.json` | 84180 / 0 | `0df1eb81328672daf03de9fa8b8d10925ab361005b8660c5ffb37e8db882ac5f` |
| `function-item-substitution-candidate-build-20261020-01/receipt.json` | 36787 / 0 | `ebd1c88854c84c2a942bc91dce55fcd26a090ebaa30c15a4923bb956df8120b6` |
| `function-item-substitution-oracle-20261020-01/receipt.json` | 54753 / 0 | `5a4e8a92ae0b7460b8ae729f1c3d7e95c0e0ecca24a7cbaf3bc078f975e6079e` |
| `function-item-substitution-signature-20261020-01/receipt.json` | 94782 / 0 | `9fbad4b3f9a8421c408114a24017126b4d0eaa1bbf8b8571c1cfa8987dbdd778` |
| `function-item-substitution-ast-20261020-01/receipt.json` | 78186 / 1 | `6fffc316aa38fe274853409697457001d143f01cbe4a375d6a24e5b82040cd9e` |

这些结果分别只支持“私有候选编译成功”“结构替换 oracle 符合冻结判据”“实际签名修复已观察到”及上述有限 guard 控制。syntactic AST fragments 不等于完整 crate 类型检查；计划的 25 个 Rust 实际根与 Lean 独立语义验证尚未运行，借用/HRTB 排除边界、工具资格及 actual OW/activation 精化验收均不能由本批推导。该轮阻断位于工具的 backward-type 分解，不以删除 guard、修改生产调用或改写规格绕过。

## 后向类型叶节点候选06

候选06在05之上只改 `SymbolicToPureTypes.ml` 的两个分支：`TFnDef` 先经原 `open_loan_free_fn_def` 检查，再沿用 `save_count outer_regions` / `stop outer_regions ty`；`TFnPtr` 继续按原错误拒绝。函数项本身不保存借用，但外围可变借用的层级及归还类型必须保留；不能用常数零或 `None` 代替外围处理。完整 callee 安全性、输出和副作用判据仍由原适配器及正向翻译检查，本地叶节点检查不独立覆盖这些条件。

私有构建完成四条实际命令，均 exit 0，产生 main 与原 AdapterFixture 两个程序。root 复核重哈希 66 个绑定文件、2,206 个源码文件、两个程序和八份原始日志，并核对三组 before/after inventory 相等。候选 main SHA256 为 `329b8ece3766c48f9b2c2d6ffa3600ba1317037580780e46739eca2b10539682`。构建仍使用未获资格的私有 COW 缓存。

AST 阶段再次得到 16 PASS、1 UNEXPECTED_RESULT、1 NOT_RUN。完整 baseline 翻译越过原后向 `Arrow types` 错误，但实际 exit 2，日志定位到 `CFnDef` operand → `InterpUtils.mk_fresh_symbolic_tvalue_opt_span` 的 `ty_is_rty` 断言（`InterpUtils.ml:167`）。源码、opam、native after 均 MATCH。root 另复核 17 条实际命令、34 份原始输出和绑定文件；最后的 `value-type-generic-mismatch` 仍因 baseline 失败未运行。该日志只确定分类断言失败，尚不能据此判断输入内部区域仍为 `Bound`，还是已被预处理擦为 `RErased`。

独立预期的聚焦回归使用真实 baseline LLBC、完整 prepasses 与 `Interp.compute_contexts`，不以替代上下文绕过分析。21 组、37 次实际 API 调用包含一项正向类型比较、八种外围借用/元组形状及六类输入的两处精确拒绝。期望的 `Option<T> → Result Bool`、元组和逐层归还类型由 oracle 手写，不调用被测翻译函数生成。候选06的实际 oracle exit 0，21 组全部 PASS，12 次拒绝同时匹配错误文件、完整消息、无 span 及登记数；尤其混合外围借用保留第零层的函数类型/`u64` 元组与下一层 `u64`，覆盖了新函数项分支，而非仅走外围提前返回。

相同 oracle 链接05库的实际进程 exit 1：21 组中 8 PASS、13 FAIL；有 21 条登记错误。控制器 exit 0 仅表示诊断完整保存，不把非零 oracle 当作负控通过。候选及对照各在独立 COW 副本中只重编译并链接夹具，原库不重建；三个编译/链接命令均 exit 0。root 对两版各重哈希 18 个绑定输入、2,206 个源码文件、执行程序和 12 份原始输出，另比较原 source/cache、opam、native 的三组 inventory 前后相等，复制树仅允许两个夹具路径和五个编译产物变化。此复核未再次扫描大型原始运行库树；执行驱动的完整 after inventory 保留。

第一次回归准备在编译前因复制缓存中的只读 `AdapterFixture.ml` 写入失败；其 `allowed` 集合尚未建立，终态另误报已替换源夹具为非允许变化。该 `INPUT_STABILITY_FAILED` 收据、原始错误及目录全部保留，原 source/cache、opam、native after 均 MATCH。修订02只在新副本中先声明两个允许夹具路径、核对缓存文件为单链接普通文件后 unlink/exclusive-create（0600）；oracle 源、预期和编译 argv 均未变。第一次未产生编译或 oracle 执行结果，不计语义失败或通过。

| 新收据（路径均在 system `work/` 下） | 真实会话 / 控制器退出 | SHA256 |
| --- | --- | --- |
| `function-item-backward-candidate-build-20261020-01/receipt.json` | 49920 / 0 | `2f3c7161c1b6a7156835d5b9b91c274af44b7ca2d1b12c28f97218eeca642d7c` |
| `function-item-backward-ast-20261020-01/receipt.json` | 80051 / 1 | `36446c85e7ab0d4d2baf7c9ca44321abf59df7e013a33d355368ee3dc7b29289` |
| `function-item-backward-oracle-candidate06-20261020-01/receipt.json` | 53771 / 1 | `b5917d302953a299e1ce26d6e28de951c38b0206d6dfa4d3390aebd4e043c368` |
| `function-item-backward-oracle-candidate06-20261020-02/receipt.json` | 98421 / 0；oracle 0 | `aaec35d8796524fb8406d15660d89cf480b16ea6db90fd5b834ec770fd378069` |
| `function-item-backward-oracle-baseline05-20261020-02/receipt.json` | 11479 / 0；oracle 1 | `e9e23c2f8214ce530b410f3524fcb05466584cd774552ab073f0db8fa66c324b` |

候选/对照完整报告 SHA256 分别为 `7911c718a58a4a18bd402435834b100b32a13065b3a5383982d691c2497eef14`、`49347b18565d5aa95a66116d1a8f32b114ff201bc696cf9727746295079943e0`。冻结方案 `artifacts/formal/tool-candidates/20261020-function-item-backward-oracle-plan-02/summary.json` 为 `91bcfa800ff87e7b3d43f62aa677c3c1ba4d244679efbce7996ae0d3408f7975`；构建/AST root 复核包 summary 为 `b4b4a6a2bbad80a27daa585f5898e0b931412a1c5988d50cf595126232d94961`，oracle 来源 root 复核包 summary 为 `01ace6228561494094f4399cc419cbb7cbad36c5bcf55d1f5e7c8cb141615ff3`。

独立实值审查另完成 15 项只读检查：两版完整 Pure 树与原始日志逐项比对，确认06的混合归还类型及12处精确拒绝；05的21条登记错误均为旧 `Arrow types are not supported yet`，其中13组不符合冻结预期，不能计作负控通过。两版预期、实际 setup 签名和函数项元数据完全一致。审查未重复运行编译器或 ML 程序，七文件包 `artifacts/formal/tool-candidates/20261020-function-item-backward-independent-review-01/summary.json` SHA256 为 `71daf9a44a25ca09a65d9d01d480253ef8f37e71aec5ce2e9231ef5a259ce433`。

本次只确认受限后向类型分解的实际结果，完整翻译仍 FAILED。下一步先观察实际 `CFnDef` 常量、局部类型在预处理/擦除前后的表示，并检查 rty/ety、区域查询与投影的一致性；不移除 sanity 或把所有 Bound 一律放行。25 个实际 Rust 根、Lean 独立语义验证、新工具资格和 OW/activation 完整精化仍 NOT_RUN/OPEN，M08 及所有父/子义务状态不变。

## 实际函数项的类型表示观察

候选06的单次隔离观察已完整收集：实际 session 62679 / observer PID 45648 均 exit 0。37 条类型记录分别调用 14 个 API，另有一次常量符号值构造，共 519 项观察；441 次返回、25 次 `CFailure`、53 次普通异常及 25 条登记错误全部保留。`COLLECTED` 仅表示完整收集，不把这些返回或拒绝计作语义 PASS。三条夹具编译/链接命令均 exit 0；原库没有重建，四项 after 校验 MATCH，控制器 errors 为空。报告完整性检查另有七项 synthetic 控制，它们不是类型语义用例。

raw/full-prepass 快照各覆盖实际 crate 的 24 个函数和唯一 `fun11/CFnDef0` 常量；structured locals 从9项增至15项，新增项来自适配器。实际常量是 `Fun21<U64>`，与 shim 签名中的 `Fun21<T0>` 参考类型分开记录。该常量的 raw `cv.ty` 内部为 `Bound(0,0)`，独立 `CFnDef.ptr` 参数却是 `RBody 10`；完整预处理后两者都成为 `RErased`。因此不能要求两种原始表示相同，也不能根据 shim 签名推测实际 operand。

实际 postpass `cv.ty` 得到 `rty=false / ety=true`；用真实声明上下文、所属函数参数与原常量 span 建立的空诊断环境调用 `mk_fresh_symbolic_tvalue`，再次在 `InterpUtils.ml:167` 得到 `CFailure`。这定位了断言的输入，空环境不等于完整解释执行。FnMut23 的 receiver local 外层及内部区域均已擦除；FnOnce24 的函数项 local 内部区域也已擦除。

矩阵另确认：对合法内部 Bound 的参考函数项，`Substitute.erase_regions` 保留原类型，而 `TypesUtils.ty_erase_regions` 擦除内部区域；合法内部 `RErased` 的函数项经过 refresh 会被改成 `Free 100`。普通 `Static` 引用在两种 eraser 中原本就不同：TypesUtils 擦为 Erased，Substitute 保留 Static。后续修复不得顺带统一外围语义或全局放行 Bound；投影 compare/union 尚未运行。

- 实际收据：`work/function-item-representation-observation-20261020-01/receipt.json`，SHA256 `55f6062e73f4d98aa88bc5622a44820e2bc6a76e5dc8451b0aaf5ecb2619c8a6`。
- 完整报告：同目录 `report.json`，SHA256 `1b65f0484993a2e27c146f833ed694a7ba49107aa428808ed36405f77c3e2312`。
- 冻结方案：`artifacts/formal/tool-candidates/20261020-function-item-representation-observation-plan-02/summary.json`，SHA256 `883fb49719836874301d84c42224bf844685acf0bb6c11bafa5aa0578421c10f`。
- root 来源复核：`artifacts/formal/tool-candidates/20261020-function-item-representation-root-review/summary.json`，SHA256 `ea980bd4c892c2a775fffbe6fd4f6d954cee6a5800049f463e5b8a0dce44711e`。重哈希19个绑定输入、2,206个源码文件、执行程序及12份原始输出；三组原始 inventory 前后相等，私有副本仅七个指定路径变化。未重复扫描大型原运行库树或运行编译器/观察程序。

独立观察审查完成15项只读检查，逐项绑定原 LLBC 唯一常量、完整前后 AST、实际 span、519项观察与25条原始错误，并确认新增 shim locals 同样擦除了内部 binder。六文件包 `artifacts/formal/tool-candidates/20261020-function-item-representation-independent-review-01/summary.json` SHA256 为 `3dfac002522ea91757b4113a3efca43c5f8e231a5b5a0e9517907bdea27cfc84`；没有重跑编译器、ML或证明器。

当前只有三文件修复草稿，尚未编译或验证：TypesUtils 的受守卫函数项叶节点、PrePasses 类型 binder 保留及 Contexts 同语义擦除委托；常量指针参数的原擦除行为保留。完整翻译、25个实际 Rust 根、Lean 独立语义、新工具资格及 OW/activation 验收仍未完成，所有功能义务状态不变。

## 候选07：类型内局部绑定保留

候选07在06之上只修改三个工具源文件。TypesUtils 的区域分类、查询、擦除和 refresh 遇到函数项时，先调用原 `open_loan_free_fn_def` 守卫，再把其内部局部 binder 作为叶节点保留；外围引用继续沿用原处理。PrePasses 只保留类型中的受守卫 binder，独立 `CFnDef.ptr` 的原始 body-region 擦除不变。Contexts 的同语义擦除委托给 TypesUtils；没有改用会保留普通 Static 的 Substitute。既有 Charon 替换、后向类型处理、适配器安全性／输出／副作用守卫、独立规格和生产 Rust 均未修改。比较／合并投影的函数项支持仍未单独验证。

新私有构建的实际 session 2596、Dune PID 47517 均 exit 0，单 job 编译耗时 184.03 秒；四条命令全部成功，产生 main 和原 AdapterFixture。候选包包含56个文件、八项源覆盖，实际源码仍为2,206个文件。main SHA256 为 `d4cb966256eb0cd9022ab838a9e4d953d6f35644f9b88a797e07c18d718de7e9`。root 重哈希71个绑定输入、全部源码、两个程序和八份日志，比较三组 inventory 前后相等。封存安装、原缓存、opam/native 均未变，诊断缓存仍未获资格。

AST 执行 session 78551 exit 0：原16项 AST 控制（含 baseline 适配器）与两项完整翻译控制全部符合预期，合计18条记录。正常翻译 PID 48876 exit 0，生成 `Probe.lean` 的 SHA256 为 `7e80f1080851fa1e46faa95a1ff2b5e3031dbded5fcfdbb15837ade0854203be`；词法清单无 axiom/opaque。最后的泛型不匹配控制实际 exit 2，原始日志精确匹配唯一 `Function-item value/type generic-depth mismatch`、`SymbolicToPureExpressions.ml:1650` 与指定源码 span；非零退出本身不是通过依据。root 重哈希18条命令的36份原始输出、五个绑定输入和生成文件。这里尚未执行 Lean 类型检查或内核公理审计。

原后向 oracle 源与期望保持逐字不变，在07库的新副本中重编译／链接后实际 PID 51013 exit 0：21组、37次调用及12项精确拒绝再次通过，完整报告与06逐字相同。原表示观察器同样保持不变，实际 PID 51535 exit 0，收集519项观察（455 RETURN、24 CFailure、40普通异常）。唯一实际常量 `Fun21<U64>` 的类型内部 Bound 现被完整预处理保留，独立指针区域仍按原规则擦除；实际符号值构造由旧 CFailure 变为 RETURN。观察器仍只标记 COLLECTED，不能把全部观察当作语义通过。

两项 replay 各执行三条实际夹具编译／链接命令；命令配方保留原06编译 trace 的来源身份，不声称在07原构建中重新观察过未运行的命令。两个新副本各仅允许两个夹具路径和五个编译产物变化，原库未重建。root 各重哈希18个绑定输入、2,206个源码文件、执行程序和12份日志，并比较三组原 inventory 前后一致；大型原始依赖树没有在独立复核阶段重复扫描，执行驱动完整 after 检查保留。

| 新收据（路径均在 system `work/` 下） | 真实会话 / 控制器退出 | SHA256 |
| --- | --- | --- |
| `function-item-representation-candidate-build-20261020-01/receipt.json` | 2596 / 0 | `006de3f0b5599b14dc274f08a9376de87bfc0dd038c5d4d164ee73941c66879f` |
| `function-item-representation-ast-20261020-01/receipt.json` | 78551 / 0 | `ca25823379321a4eaa8ccdd2830aafa7c2f07e88cbae014bf010e1996d8681a1` |
| `function-item-backward-oracle-candidate07-20261020-01/receipt.json` | 21309 / 0 | `62d81ef366beafe8882df80d9570d10692b6c053424fad67047da67c9ec90854` |
| `function-item-representation-observation-candidate07-20261020-01/receipt.json` | 48202 / 0 | `34a563d192d6b7599becb2531fe2ba5d212d74e884289c1bf2fafcb534cdd7a3` |

候选包 `artifacts/formal/tool-candidates/20261020-function-item-transparent-adapters-representation-07/summary.json` SHA256 为 `01c5680e728ade587b75fbe5edbdd5249ea8bbd6dbeb64d55ddd3517ec3b8c0c`；构建／AST root 复核包 `20261020-function-item-representation-build-ast-root-review/summary.json` 为 `13ee3c7dc24bc2a9b2ad6f46b9814a8160539751212046b0a3bd409003b03948`。原后向报告 SHA256 仍为 `7911c718a58a4a18bd402435834b100b32a13065b3a5383982d691c2497eef14`，新观察报告为 `b86534a1373dd9c4c8e57e119a3c53ad3a9ec07fffeda96d0a3afe31a1f1d35d`。


独立手写预期的表示 oracle 另在新副本中运行：session 42374、实际 PID 52636 均 exit 0。15组、135次直接 API 调用全部通过，包含104个值、四个既有查询异常及27个精确守卫拒绝；无意外异常。它比较实际完整预处理后的常量、15个局部类型、普通局部记录元数据、原签名及实际符号值构造的源类型和值类型；同时检查内部 Bound/Erased、外围 Free/Static/Erased、普通 Bound、fresh ID 数量与非法函数项的完整错误/span/登记数。完整预处理和真实声明上下文实际运行；构造检查仍使用空诊断环境，不声称完整动态解释重放。期望 AST 不由被测函数生成。

该收据 `work/function-item-representation-oracle-candidate07-20261020-01/receipt.json` SHA256 为 `ab55ffe891969f6023b8589206f91fc24c1f6e84a2d993514843369d2b8fd41d`，报告为 `559f7a2c348fcf400b32d972edb9fcf3ce3a2042436f647e5d76682148d1fc8b`。冻结执行包 `20261020-function-item-representation-oracle-candidate07-plan-01/summary.json` 为 `fc054a59a2c40e48f1d8866709a16cdd1799bded308df7fc8269afedd97cfbd2`，ML 为 `cf6b55f9db39c8fc28e2c57cfe8f53a4657866a50b340b6629ed41740ada88eb`。18项 synthetic 报告协议控制单独通过，不计入135次类型语义调用。root 重哈希24个绑定输入、2,206个源码文件、程序和12份日志；三组原 inventory 一致，复制树仅七个允许路径改变。三项 replay 来源复核包 `20261020-function-item-candidate07-replay-root-review/summary.json` 为 `603454fdf913244d13d26c3fb3ce59558b5e1f118980b50e73842caf8a82df14`。

AST 独立审查重新解析全部18份命令输出并核对实际错误输入差异，确认原16 controls及严格协议未变、TypeVar修订保留；包 `20261020-function-item-candidate07-ast-independent-review/summary.json` 为 `49a71b3d0c3bee44207af707be162e66f502574c5aa672313a8481e4bf819a48`。审查没有重跑编译器或翻译器。

三项独立实值审查另完成21组只读断言（不是新增API测试）：后向结果逐项比对完整Pure树；观察器的140项受影响函数项结果独立核对，其余378项保留旧结果（18条错误仅对应固定源码行号位移），另核对实际构造；新oracle的135项actual与expected均与独立构造的完整树比较，并绑定原LLBC签名、泛型和声明span。完整错误stdout及空stderr另行核对。14文件原件包 `artifacts/formal/tool-candidates/20261020-function-item-candidate07-independent-review-01/summary.json` SHA256 为 `724ef52a7ad332d68eabcb6c82d1d36a0f87844040ada6fdd76b23a44fe59e21`，未重跑编译器或ML。

候选07仍为未封存的诊断工具。25个真实 Rust 测试入口、Lean 类型／独立语义检查及新工具资格尚未运行；实际 OW、激活、完整构造链与 required/feature 门仍未完成，15项父义务及六个激活子依赖保持 OPEN。下一步沿用原11个Rust源、25根和独立规格执行源绑定的翻译矩阵；不以成功生成诊断 Lean 代替源码精化或功能准入。

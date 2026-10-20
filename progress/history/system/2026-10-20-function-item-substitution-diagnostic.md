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

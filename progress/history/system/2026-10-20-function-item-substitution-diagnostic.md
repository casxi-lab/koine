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

这些结果分别只支持“私有候选编译成功”“结构替换 oracle 符合冻结判据”“实际签名修复已观察到”及上述有限 guard 控制。syntactic AST fragments 不等于完整 crate 类型检查；计划的 25 个 Rust 实际根与 Lean 独立语义验证尚未运行，借用/HRTB 排除边界、工具资格及 actual OW/activation 精化验收均不能由本批推导。下一阻断位于工具的 backward-type 分解，不以删除 guard、修改生产调用或改写规格绕过。

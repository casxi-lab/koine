# 对象等待编译闭包与来源身份修复

日期：2026-10-23（America/Los_Angeles）。当前状态只维护在 [System 项目页](../../projects/system.md)。

system 从 `work/shared-thread-cancel@c5268598d079a03ff7b91c4c98df698d977a8646` 续作，最终提交为 `768429d2dcb9b65095894ec8d04ea9e5e2d26feb`。本批修复 OW 的提取编译及证据边界，未修改生产 Rust、冻结语义合同或 Lean 证明；不将工具修复视为 [SYS-ACT-001](../../../docs/proposals/activation-admission.md) 的形式化准入。

## 修复范围与冻结身份

本批选择性复用 `319c86be48e2dd46f50fcbccd915619f9acce38d` 的编译与来源绑定方案，并补齐当前 REF 已采用的路径及宏来源校验。修改限八个工具、测试与说明／登记文件：`scripts/check-formal.py`、`scripts/verify-object-waits.py`、`tests/test_formal_gate.py`、`tests/test_object_wait_proof.py`、`verification/object-waits/runner.py`、同目录 `README.md` 与 `target.json`，以及 `verification/targets.json`。

- 父驱动和叶子都冻结完整 `src/` 的 684 个普通文件：652 个 Rust 文件及 32 个非 Rust 文件；复制与复核保持原字节。提取直接使用副本中未改写的 `src/lib.rs`，保留原宿主、无 feature、非 test 配置。复制文件集合大于实际证明根，不代表固件配置或全内核证明。
- OW 输入登记仅追加两个直接／递归 Rust pattern 和 32 个非 Rust 精确路径，共 34 项。每个实际复制输入都须被登记；新增未登记的文件类型或无扩展名文件拒绝。外层快照拒绝 Git 忽略且未跟踪的源码、符号链接和特殊文件；已跟踪的忽略路径及删除仍被记录。
- LLBC 校验绑定嵌入字节、文件 ID、所有五类本地声明的主 span 和可选宏来源 span，并核对真实根所在文件及 nominal owner；两个同名 `restrict` 入口须分别保留 ThreadHandle 与 ProcessHandle 的名义 owner，不能以同一类型的同名方法重复顶替；编译器翻译仍属于信任边界。每个 mutant 保留完整输入集合，只准改变指定文件的一次替换；复制及审阅期间的新增、删除或内容变化均拒绝。
- `ObjectPool::activate` 的真实定义定位到 `src/objects/activation.rs`；公开根清单不变。原 21 个根、66 个定理、13 项义务、14 项源码负例及 `production_sources` 不变，其他两个 registry 目标不变。716 个生产与冻结证明输入保持原字节，旧合同、proof manifest、Lean 源和工具 pins 未替换。

旧 OW-NEG-10 仍期待初始化中的 `active: None`，OW-NEG-13 仍期待 `lifecycle.rs` 中的旧激活赋值。当前数组／receipt 表示不满足这些 anchor；两项继续作为必需控制保留，缺失时拒绝，不能计作 Lean 语义负例成功。其迁移须独立审阅，不能为了获得绿色结果删除、跳过或改写旧义务。

## 本批实际验证

原始产物位于 system 的 `artifacts/object-wait-closure/20261024T035414Z/`；目录时间为 UTC。初次应用记录 `applied.json` 的 SHA-256 为 `fbd5e67d33957fe8c4f8a9ff022206bdf1f7ca2d70e6ddbeb319308d2b6a3357`，保存八文件初始身份及 716 项不变输入；后续运行保留各自输入快照。

| 检查 | 结果与边界 |
| --- | --- |
| 适用工具回归 | `units.json`／`units.log`：实际执行 237 项，236 passed／1 error；唯一错误为 `test_all_actual_registered_body_grammars_are_admitted`，原因是 `Ambiguous or changed proven signature: pub fn activate(`。未宣称全套通过或已重跑 |
| 既有错误归因 | `feature-baseline.json`／`feature-baseline.log`：在精确 `c5268598d079a03ff7b91c4c98df698d977a8646` 的原始文件上，单独执行同一原始 unittest，再现相同 1 error。该诊断不增加上述 237 项总数，不代表 feature 准入通过 |
| 单测结果归类 | 237 项，236 passed／1 error；该 error 为精确 c5268598 基线已复现的原始 feature 签名错误，全套未通过、未声称重跑 |
| formal 元数据 | METADATA_ONLY；不等于实际提取或证明 |
| feature check 与 run | 两项实际 REJECTED，原因仍为 `Ambiguous or changed proven signature: pub fn activate(`；没有刷新旧签名／legacy hash 绕过准入 |
| 完整 required 实际门 | REJECTED；wait-core VERIFIED_SCOPED_REFINEMENT（36 个定理）；thread-references VERIFIED_SCOPED_REFINEMENT（24 个定理／7 项义务／4 项实际源码语义负例）；OW baseline FAILED；OW stages charon=SUCCESS、preflight=SUCCESS、source_stability=SUCCESS；OW proof_execution=NOT_RUN；OW 诊断：Aeneas extraction failed; this is not a proof rejection；聚合诊断：Complete proof runner failed: object-waits; see /Volumes/Repository/projects/calculator/repos/casxi-system/artifacts/formal/object-waits/20261024T042646.720371Z-object-waits-launch.log |
| 精确最终提交形式化 | NOT RUN；上述门针对提交前候选，不改写为最终提交执行 |
| 最终结果与输入绑定 | `summary.json`，SHA-256 `e704243ae83830dd458e1890213858693e7c1e6a5b7970a3a82b8c8a1d9ed0ab`；分项日志、输入与实际执行时点以该汇总及其原始收据为准 |
| 提交及发布 | system `768429d2dcb9b65095894ec8d04ea9e5e2d26feb`；system 已推送到既有 origin/work/shared-thread-cancel，system-remote-readback.json 的精确远端 ref 与该提交一致，本地工作区干净 |

本批不新增 Rust library、目标构建、QEMU 或硬件运行。前批 [激活准入](2026-10-23-activation-admission.md) 的宿主及 QEMU 结果保留其历史候选／镜像身份；本批生产字节不变只建立源码关系，不将它们改写为新提交运行，也不外推为本批 formal 接受。工具失败、生成代码错误、未执行的 Lean 及缺失 anchor 必须与真实 theorem 拒绝分别记录。

## 未闭合范围

完整编译输入、真实来源定位和有限工具回归不证明当前激活数组／serial 表示满足旧 OW-13。两个实际入口的全域精化、完整错误帧、旧／新兼容、初始化／quiesce_on／终止／退出／reap 及实际调用者闭包继续依照独立规格推进；SMP、弱内存、二进制及硬件仍是各自责任。不得以新前提缩小原量词、增加可信软件假设或改写冻结历史证据。

M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED。生态审计仍为 64 批，Python 56/289 已对应、233 行未映射，既有 27 个原测试体／42 个展开用例、7 个未运行根和六组包安装审计边界不变。本次第六十九批属于形式化工具边界修复，不增加生态审计批数，也不授予完整运行时、全内核形式化或 T00 验收。

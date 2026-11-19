# 共享组工具资格与当前源码提取

本批接续 [激活依赖修复与映射](2026-10-17-activation-migration.md)，当前源码为已推送的 system `5b557a65e0ab628f6c33e526bc73039753e94d41`。工具已完成资格与封存；共享组功能状态仍为 **RUNTIME_VALIDATED_FORMAL_OPEN**。没有 main 合并、Pi 5 操作或 Linear 同步。

## 私有工具资格

原控制会话真实退出码为 0，依次完成 `BUILT_UNQUALIFIED`、`QUALIFIED_TOOLS`、`QUALIFIED_INSTALLATION`。冷构建 56 个命令成功，原始 backend 1,726 jobs、修补 backend 1,719 jobs 完成；这些 job 数是工具构建结果，不是源码证明数量。

资格测试执行 61 个命令，9 个固定用例 × 两种 translator 配置，共 18 个预定结果：11 项证明、4 项预期定理拒绝、2 项预期不支持、1 项预期命名失败。拒绝类别均按固定规则核验，通用非零退出不算通过。运行文件、源码、工具、公理及前后稳定性完成检查。

安装位于 system `shared-group-stop/work/formal-20261017/installation.json`，SHA-256 为 `6422334960eb82e2d92b99a68d47983f56b16995260af8cc129427b9f5e08ff6`；选择时必须同时提供路径和该摘要。原 `work/formal` 中断目录保留，原 receipt 摘要未变；本次没有重启或覆盖旧尝试。封存安装只读使用，`formal_acceptance=false`，不接受任何新功能。

## 八组实际入口

在 `shared-group-stop` 上复制当前完整 `src` 字节并使用原始 library crate，以显式 qualified bundle 运行八组根；pilot 真实退出 0，终态 `DIAGNOSTICS_COMPLETE_NO_ACCEPTANCE`。八组 Charon 均退出 0，`has_errors=false`、精确根及嵌入源码审计通过。工具安装前后、源快照、工作树、工具与证明哈希回读一致。

| 实际入口组 | 当前结果 | 保留边界 |
| --- | --- | --- |
| activation：new / activate / activate_on | Aeneas 拒绝 | 高阶 lifetime 与 free lifetime 约束，定位到标准库 `Option::is_some` 函数项回调；未生成 Lean |
| ownership | 生成代码与五个 helper 均通过 Lean 编译、公理审计 | 只接受这些局部引理的检查结果；未注册 target、没有源码负控与 Manager／native 组合证明 |
| lifecycle / group-close / completion | Aeneas 拒绝 | `src/objects/lifecycle.rs` 停止路径的借用上下文合并尚不支持 |
| budget | 生成 Lean；另一次独立类型检查成功并产生非空 `.olean` | 保留四个未知公理：Option and_then、filter、PartialEq.eq 和 slice Iter.position；无精化资格 |
| retirement | Aeneas 拒绝 | 循环内提前返回尚不支持 |
| notice | Aeneas 拒绝 | stop 邮箱的原始指针操作尚不支持 |

五个 Owner 引理使用当前提取及合格 backend，允许公理仅为 `propext`、`Classical.choice`、`Quot.sound`。它们不证明调用者可达性、预算、硬件捕获、完整 Manager 组合、原子／弱内存或任何父义务。无生成 Lean 的案例不以空未知公理列表冒充审计通过。所有翻译失败均为工具边界，不能作为有效语义负控。

## 激活 lifetime 失败的隔离诊断

同一封存工具上的五个最小 fixture 将问题缩小到函数项回调：direct、closure、iterator_closure 均完成 Charon／Aeneas 与生成 Lean 类型检查；function_item、iterator_item 均在同一高阶 lifetime 约束处拒绝。这里的报错位置是 `Option::is_some`，不是 `as_ref`。显式 closure 的 iterator 对照仍含未知 `Iterator::any` 公理，因此不能把换写 closure 当作 activation 证明已经可行。

只读分析进一步发现 FnDef binder 在类型分析、region hierarchy 与纯类型转换中还有各自的拒绝条件，纯 builtin `is_some` 另涉及提升到 Result 的处理。后续工具修复须保持这些层的一致语义并重新独立审查／资格测试，不能只删第一处检查、抹掉 lifetime 或增加 opaque 公理。首次无效 `--wfail` 调用保留为失败尝试，纠正为当前 Lean 支持的 warning-error 选项后才记录三个控制组类型检查成功。

诊断位于 `artifacts/formal/group-stop-pilot/20261017-activation-lifetime-diagnostic/`，`summary.md` SHA-256 为 `61bd7dc693290f846d62f4fed06b98ab99e66ab126c33138a490cfd52483e6b4`，`final-audit.json` 为 `66a54aabb9b91a1ec33f2b7c5ef64207bbae9ea47c45a7beee692fd35514f447`。41 项回读检查、34 个产物哈希及命令绑定通过，结束后的完整安装校验通过。未改生产、封存工具、正式资格输入或契约；本诊断不新增功能证明或工具支持声明。

## 真实 required 与 feature 检查

为保留旧工具目录，在规范布局建立独立 `shared-group-proof` 工作树，detached 于相同 `5b557a65`，有本仓独立 `.venv`；其新 `work/formal` 链接到已封存 prefix。两个工作树的当前源码与受检提交一致。完整 required 命令显式选择该安装，并使用实际 review base `d1e58983b0debe629c8580c34ba996522e60dbb8`。

- `wait-core`：`VERIFIED_SCOPED_REFINEMENT`，36 项定理；提取、Lean、公理及源码稳定性检查均通过。
- `thread-references`：基线 Charon 编译失败，旧 runner 仅复制 objects，无法解析当前依赖的 `crate::smp`。叶收据为 FAILED；上层 validator 的最终错误为 `Proof obligation mapping changed`，它是失败产物不具完整证明字段后的拒绝，不表示本批改了契约。四个 REF 源码负控均未运行。
- required 聚合：真实退出 1、`REJECTED`；fail-fast 后 object-waits 未运行。
- feature 元数据检查：真实退出 1、`REJECTED`，仍为 `Ambiguous or changed proven signature: pub fn activate(`。未运行完整 feature admission。

本批没有生产源码变化，`src` 与已验运行候选 `bfabae9` 相同，因此不重复新增 Rust／QEMU 数量。15 个父义务和六个激活子依赖均保持 OPEN；当前工具结果不关闭 M08 或扩张旧证明范围。

## 精确证据与续作

主要工作树均在 `projects/calculator/worktrees/casxi-system/`；下列第一组相对 `shared-group-stop`，第二组相对 `shared-group-proof`：

| 工作树 | 产物 | SHA-256 |
| --- | --- | --- |
| shared-group-stop | `artifacts/activation-migration/20261017/qualified-summary.json` | `66e4536a70b9541c1626f4371e7b7da5b1f3e3e0dc9e750180558592a65929aa` |
| shared-group-stop | `artifacts/formal/tool-recovery/20261017-cold/closure.json` | `7b8c3f57f0eceaca472d1546ec73265e5b23e620761f54a13f8c73cf130ae197` |
| shared-group-stop | `artifacts/formal/group-stop-pilot/20261017-qualified/receipt.json` | `065afef22f195a0a02238a5b556752451a2645eaf39a3c3b514553ae4d05c919` |
| shared-group-stop | 同 pilot 的 `budget-generated-check/receipt.json` | `859efe91024374f5398ca1d0b8f7a912ac480149768f57efd0bffa265a7253b3` |
| shared-group-proof | `artifacts/formal/gates/20261017T233119.191257Z-beebe682/receipt.json` | `29e3e19f50260d78957b2f0102c0acd49e952b7198e3250a454f18f252a65bec` |
| shared-group-proof | `artifacts/formal/runs/20261017T233119Z-6d1e1270/receipt.json` | `4a42e805c0132e4cb9d6d4a3c98eb889aed2704ecade5657b3deb4c1357cf244` |

聚合 summary 同时绑定工具、资格、pilot 独立审查、预算派生检查、required driver、REF 目标／叶收据及 feature check。原始日志、快照和 private backend 路径须保留，不能将归档 JSON 当作可移植证明证书。

下一步先修 REF 的完整实际源码快照与入口：复制完整 `src`、编译原始 `lib.rs`，同步命令、源字节、变异副本及 validator 闭合，原契约和全池 frame 不变。再尝试全部原有 REF 证明及四个真实源码负控。OW 初始化表示适配、activation 全域新规格／兼容证明和版本化 admission 迁移分别审阅，不能只移动路径或刷新 baseline。工具 lifetime、借用合并、循环与原始指针支持问题保留原始失败并在工具边界处理，不用 opaque 软件公理或更窄输入域绕过。

M07/T00、M14/T00 的完整生态审计仍属另一并行工作线，保持未完成且最终范围不缩减。

后续 REF 完整源码入口修复与当前精化验证见 [REF 源码闭合记录](2026-10-17-reference-source-closure.md)；本页原失败、工具资格和输入身份保留。

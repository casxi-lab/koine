# 线程引用证明的实际编译闭包修复

日期：2026-10-23（America/Los_Angeles）。当前状态只维护在 [System 项目页](../../projects/system.md)。

源码已提交并推送为 `718aef2873f6d85905f3eea2afd687c2409955d3`，远端 `work/shared-thread-cancel` 精确回读一致。提交后独立重跑 REF 基线与四项真实源码负例，再调用正式 `validate_receipt`，返回 **VERIFIED_SCOPED_REFINEMENT**；24 项定理及 REF-01–07 通过，四项负例均为 EXPECTED_PROOF_REJECTION，1,623 个源码输入及 HEAD 在运行和验证期间保持一致。

| 最终本地证据（相对 system 根目录） | SHA-256 |
| --- | --- |
| `artifacts/formal/references/20261024T023347.913400Z/receipt.json` | `ea019c9b7d484f15b14741edb4cd77648d5b457df751f7cc788035d7a67ebc1c` |
| `artifacts/reference-closure/20261023T011747Z/postcommit-validation.json` | `3e27dc4381b81e4abf2a40d5b559929d478d14a30ee2168dad0d2b7174db9446` |
| `artifacts/reference-closure/20261023T011747Z/summary.json` | `07d153a8aff057bdf59996ea63fec516405315c7630b83bd710dde5f280360b6` |
| `artifacts/reference-closure/20261023T011747Z/final-ref-independent-review.json` | `d0bf90f921e83d5e3142964ba9adaa39aff85e838ea75382d0e4044be6f4c16c` |

本批 system 的发布证据为 `artifacts/reference-closure/20261023T011747Z/system-remote-readback.json`，SHA-256 `bdf74041ddcd8ab7813c68fd90d9cf1b545df4cdd16234f1f444ab99701aeaa7`，绑定验证摘要、推送日志及准确远端提交。此前本地汇总中的未推送状态保留其生成时刻的事实，发布回读由这份后续收据证明。首次自动审批因授权证据缺失拒绝；核对用户既有“每批验证后提交推送”的原消息及两个现有私有 origin 后，复核通过，随后才实际推送。提交后的完整 required gate 未重跑；下列完整门是相同源码候选的提交前历史拒绝结果，不能当作当前 HEAD 的聚合验收。

本批修复线程引用 REF 工具对当前生产代码编译依赖的遗漏。复制输入与提取入口现在完整绑定 `objects`、`smp`、`scheduler` 的 68 个 Rust 文件，并检查准确的入口声明、LLBC 内嵌本地源码与函数位置。编译依赖增加不扩大证明根：仍只证明实际 `retain_thread_ref`、`release_thread_ref` 的既有范围，保留泛型 P/T、64 位 usize、全池错误帧、全部既有义务、24 个定理及四个原始 Rust 语义负例。生产 Rust、REF 独立规格及 Lean 证明没有修改。

本批七个工具／测试／文档文件的提交前输入基于 system `7ea7571e4bc5ab5390a846f2cdc00a3b02da23d4`；完整门禁按实验分支共同基线 `bd5112b4c07d96b0c96c6e49f647caa21eac1d53` 运行。提交前收据位于 system `artifacts/reference-closure/20261023T011747Z/`，各次命令保存原始日志、输入摘要和执行期间稳定性检查。该目录的时间戳为 UTC，不能替代最终提交身份。

## 已核对的提交前结果

| 项目 | 实际结果 | 证据 |
| --- | --- | --- |
| REF 工具回归 | 65 tests，OK | `reference-tests-2.log`、同名 JSON |
| formal gate 回归 | 42 tests，OK | `gate-tests-2.log`、同名 JSON |
| scope migration 回归 | 27 tests，OK | `scope-tests.log`、同名 JSON |
| feature gate 组合回归 | 执行 62 tests，1 error；不是全通过 | `feature-tests.log`、同名 JSON |
| feature check | REJECTED：旧注册入口仍匹配 `pub fn activate(` | `feature.log`、同名 JSON |
| wait-core 实际精化 | VERIFIED_SCOPED_REFINEMENT；36 个定理 | `artifacts/formal/runs/20261023T012027Z-8d1b72ac/receipt.json` |
| thread-references 实际精化 | VERIFIED_REFERENCE_REFINEMENT；基线 24 个定理通过，四个负例均 EXPECTED_PROOF_REJECTION | `artifacts/formal/references/20261023T012604.363467Z-16efb3ba/receipt.json` |
| 完整 required formal gate | REJECTED；object-waits 未通过 | `artifacts/formal/gates/20261023T012026.781538Z-fedaa36b/receipt.json` |

表中的测试日志相对于 `artifacts/reference-closure/20261023T011747Z/`；其余路径相对于 system 根目录。REF 提交前汇总收据 SHA-256 为 `a743c3d7c1a3677bf7dde02e26ce5e1ab66d9148912b705bab43404d4246ca70`；完整门禁收据为 `e78d25e67308d97eb1bbd0620d0891807866070e87104957c294eff58a82d61a`。这些是提交前结果；新 HEAD 的 REF 精化与独立收据验证见上表，未继承历史聚合接受。

完整门禁已经实际运行到 object-waits，未将该目标跳过。其旧提取入口仍只声明 objects，Charon 日志出现三项 unresolved `crate::smp` 编译错误；叶收据记录 `Charon extraction failed or requested sysroot was not used`，上层另报告 `Proof obligation mapping changed`。证据保存在 `artifacts/formal/object-waits/20261023T020229.772346Z-27786afe/`。这是提取／验证路径失败，尚不是新 Lean 定理反证，也不是成功的语义负例。REF 的通过不能替代 OW 的必需迁移，`whole_kernel_proved` 仍为 false。

审阅中关于 Charon dedup 的疑点已用固定源码和五份真实历史 LLBC 排除：本次检查的 `ItemMeta.span` 字段使用 stateless 序列化，合法输出为 Untagged；不需要修改序列化参数或放宽解析。固定二进制、源码片段和历史输出身份保存在 `span-encoding-review.json`。独立审阅结论见 `review.json`，该结论本身不作为形式证明或经过认证的批准。

## 实际激活诊断与下一步直接依赖

另保存了主机诊断 `artifacts/reference-closure/20261023T011747Z/activation-probe/`。它复制当前 68 个 Rust 输入，只在复制的 objects/mod.rs 末尾增加构造／观察助手，原 activate/activate_inner 实现保持原样。仓库配置的 Rust 1.99.0 主机编译和执行均成功完成诊断：有效 bootstrap 对照返回 Ok、Ready 变 Running、激活代数由 1 变 2；人工构造的 owner 缺失状态触发 Option unwrap panic，owner slot 越界状态触发索引 panic。完整 stdout、stderr、命令和摘要均保留。

这些是安全 Rust 可表示但未证明能经公开生产 API 到达的池状态。诊断使用主机 `panic=unwind`，不是 Charon/Lean 证明、QEMU、真机或故障可利用性结论；前后观察字段相等也不是完整池帧证明。只读源码审阅还确认当前 owner 检查只读槽位和 Alive 状态，未核对完整 pool/slot/generation 身份；这一额外结论尚未新增执行用例。实际修复未在本批实施。

后续按内核直接依赖推进：先比较并复用另一 system 分支 `feat/shared-group-stop@bfabae935232c0f29aaf786a5653b6ddb294d782` 已有的 activation owner／原始 CPU 修复，以及 `verification/group-stop/activation-migration.md` 的独立规格。该规格将全部 owner 查找失败统一为 InvalidState，明确两入口错误优先级、全部 256 个原始 CPU 值、所有可表示池／句柄与完整帧；当前分支尚未包含这些修复。本轮不另定 WrongPool／StaleHandle 策略。比较后按当前调用与表示差异移植适用改动，在当前分支重新执行回归、实际提取及适用证明／集成验证。OW 的独立全域精化与旧／新兼容关系分别处理，不缩小原输入域，不刷新历史哈希冒充重证。

交叉核对来源为另一 build 工作树 `shared-group-stop` 的 `progress/history/system/2026-10-17-activation-migration.md`。其中 40 项聚焦、1,064 项 Rust 和 52 次 QEMU 只用于定位既有工作，不计为当前分支新增验收，也不替代当前分支回归。另一分支 REF 的 683 个完整 src 文件／原始 src/lib.rs 路线与本批 68 个文件／显式模块入口路线保持独立源码和收据；本批仍仅记录自身的 REF 编译闭包修复。

计划表达应明确：T00 的全生态来源／配置／原生验收闭合与实际内核机制、相关证明可以并行推进。下一项内核能力以自身所依赖的具体契约与验证为准，不要求先完成全部生态审计；触及现有证明范围则必须修复并重证其影响闭包。共享线程取消／故障实验已有成绩和未覆盖竞争继续单列，不能由此次 REF 工具修复升级为正式完整并发验收。

## 本批不改变的边界

M07/T00、M14/T00 仍开放，生态审计仍为已登记的 64 批；Python 源码语义映射仍为 56/289 已对应、233 行未映射；既有宿主测试为 27 个原测试体／42 个展开用例，七个尚未运行的 Python 根不变。本批没有新增上游测试根、生态来源闭合、原生运行时／系统信任、目标 Python、内核镜像、QEMU 或实机成绩。第六十七批是内核直接依赖工具与诊断进展，不计作第六十五批生态审计，也不关闭 T00。

最终本地结果已按准确提交、源输入和收据摘要核对；system 发布及远端回读见上文独立收据；build 协调记录经本仓检查后提交推送。本批没有 main 合并、Linear 同步或新增硬件操作。

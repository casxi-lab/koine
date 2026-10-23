# 真实 Owner 停止回执与结算证明

本批接续 [共享组故障／取消](2026-10-16-shared-group-stop.md) 与 [激活依赖修复](2026-10-17-activation-migration.md)，直接证明实际 `Owner::observe_stop`、`Owner::settle` 的局部元数据语义。system 提交 `a1d2fb25c5479845ebb4278a633be6d6e5be07c2` 保存 `verification/group-stop/OwnerReceipts.lean` 和英文技术说明；15 项父义务、六个激活子依赖、完整 required/feature 与 M08 仍未完成。

## 规格与实际源码边界

两份独立规格覆盖所有可表示的 Owner 和 Claim，包括全部 raw CPU 值，不增加外部 identity/generation 与状态内 Claim 一致的前提。`observe_stop` 仅在完整 Claim 匹配的 Stopping 状态成功并改为 Stopped；`settle` 仅在完整 Claim 匹配的 Stopped 状态成功，cancelled 为真时改为 Terminal，否则改为 Ready。成功保留其余字段；其他输入返回 Stale 并保留整个 Owner。重复观察、重复结算均拒绝。

新增 15 条定理包含实际 Claim/State 相等及不等比较、两个入口的全域精化、完整成功／失败 frame、无外层失败、匹配停止、取消后终态以及重复操作拒绝。生成接口的返回值先于更新后的 Owner，原双层 Result 结构完整保留。局部元数据成功不表示硬件已捕获线程、预算已结算或调用顺序正确。

模型来自既有合格工具提取 `artifacts/formal/group-stop-pilot/20261017-qualified/`：LLBC SHA256 为 `af050bed9fad2670ef372dc7e3598cb92361e1adfd055cddd702268c0d25d8b6`，生成 `GroupStop.lean` 为 `0b7daf5fa74c7ed90c2f43c6fde812faff0937d636db8bc7e9fff24c2d1d809f`。本批重新核对五个精确根、九个透明本地函数体，以及当前源码／原快照／LLBC 内嵌的 `src/smp/ownership.rs`、`src/smp/mod.rs`、`src/lib.rs` 三份字节一致性；没有重新运行 Charon 或手工改写模型。编译使用新目录及新产物，不复用旧 olean。

## 首轮失败与限定修复

首轮 session 39271 实际 exit 0，仅表示收集完整。收据 `work/group-stop-owner-positive-20261022-01/receipt.json` 的 SHA256 为 `0dc132500eb3c0410a9f5a2b4e89c99ffd3d9c366e519f16b5f145c9500021c9`。七条命令中六次 exit 0、一次新证明 exit 1；旧取消五条定理重新编译和公理检查通过，新 15 条未接受、公理检查 NOT_RUN。

实际失败是四个带 Claim 状态构造器的比较归约、一个 cancelled 布尔分支归约以及一条多余 simp 参数。修订只限制 Claim 比较展开的局部范围、补全布尔分类，并去除已诊断的多余参数；两份规格和全部 15 个陈述逐字保持不变。原失败日志保留，严格警告检查未关闭。独立复核 `20261022-group-stop-owner-positive-independent-review-01/summary.json` 的 SHA256 为 `a9d269bbd521579f345738370a46574ce99f3377b42945c47cce5746afdbb569`。

## 第二轮实际通过结果

冻结包 `artifacts/formal/tool-candidates/20261022-group-stop-owner-positive-plan-02/` 的 manifest SHA256 为 `85c2167d68f2061d3e22264ca9d814031043b15bce8a745024cf131be4260c70`，root-freeze 为 `757078632c92bccf6467e4b14de402c1fead95e71cd8e6f902f1b283e135577a`。本轮只运行新 receipts 15 个目标；旧取消五条保留精确历史引用，不重复记作新增结果。

session 11688 实际 exit 0；终态收据 `work/group-stop-owner-positive-20261022-02/receipt.json` 的 SHA256 为 `44c6d5ab7a839bd0d85d179c7ce4ff83df187a45a256b567241107b24d0f1bc5`。terminal、collection_completed、finalization_completed 均 true，结束时间已记录，errors 为空。

| 检查 | 实际结果 |
| --- | --- |
| 实际生成 GroupStop 与 OwnerReceipts | 两个模块新编译成功，严格警告开启，stdout/stderr 均为空，生成新非空 olean |
| 15 个精确声明的独立公理查询 | 全部匹配，仅依赖 propext、Classical.choice、Quot.sound，无 sorryAx 或新软件假设 |
| 实际命令 | 五条全部 exit 0；前校验、两个源模块、公理查询、后校验完整结束 |
| 证据绑定 | 162 个输入、六个编译产物、十份原始输出；最终输入／产物及封存工具后置检查均 MATCH |
| 独立只读复核 | 实际 exit 0；命令、日志、源关系、陈述／规格及新产物重建一致，不重跑编译器或 validator |

独立复核包 `20261022-group-stop-owner-positive-independent-review-02/summary.json` 的 SHA256 为 `1bbc76d03fa425997f00bbc48bdd4d26f6d9b35231fca1a6198536aaa1d1341b`。版本化 `OwnerReceipts.lean` 与已编译的冻结源逐字相同，SHA256 为 `a54e69114d8fb84e315906034b34afbc5b73ac482cbabf1899198434f9364de0`，另保留版本化绑定产物。独立提交前审查确认完整输入域、实际模型对应及文档边界，没有阻断。

## 尚未闭合的工作

Owner 局部辅助层已有旧取消五条与新回执／结算 15 条分别通过检查；这 20 条不代替生产调用组合或共享组功能验收。四项真实 Rust 变异负控已设计，尚未执行；实际硬件捕获、精确预算、complete/settle 调用顺序、跨核同步、构造与激活、完整生命周期及有限执行轨迹证明仍需完成。required 注册和完整门未重跑，feature 元数据仍 REJECTED。

[函数项工具语义证明](2026-10-22-function-item-semantic-proofs.md) 的 48／61 结果保持独立计数，不能与本批生产 Owner 辅助定理合并为工具或内核验收总数。本批没有修改生产 Rust，没有新增 Rust/QEMU/Pi 5 或性能结果；M07/T00、M14/T00 完整生态审计继续并行且未完成。

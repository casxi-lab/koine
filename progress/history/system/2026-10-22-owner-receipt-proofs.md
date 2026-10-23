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

## 真实 Rust 四项语义负控

后续在未修改生产 Rust 的前提下，使用同一封存安装重新提取实际基线及四个独立变异。每份副本包含完整 683 个源码文件；基线字节保持原样，每个变异只对 `src/smp/ownership.rs` 做一次预先审阅的精确替换。五次提取均核对原五个根、九个透明本地函数体和三份内嵌源码，基线生成模型与历史模型逐字相同。

实际 session 90706 以 exit 0 完成。收据 `work/group-stop-owner-rust-negative-20261022-01/receipt.json` 的 SHA256 为 `cc3ed257a01f18af8d27400421db7544aba995af0b6226a73e304d5ed6f3bb8c`。42 条命令包括十次提取／翻译、30 次 Lean 调用和两次安装校验；38 次 exit 0，四次原证明按预期 exit 1。terminal、collection_completed、finalization_completed 均 true，errors 为空，前后输入／产物及封存工具检查全部 MATCH。收据绑定 4,477 个输入、56 个编译产物和 84 份原始输出；失败证明没有产生编译产物。

基线重新编译并审计原取消五条与回执／结算 15 条，这 20 条是重验，不增加原定理计数。每个变异先编译实际生成模型、原规格／比较引理和独立反例，再审计三个比较引理及两个完整返回值反例；四例共八条反例定理、20 项按模型分别计数的审计目标，只有三个允许的基础公理。反例不导入失败的 OwnerReceipts 模块，也不替换实际执行体。随后在独立新目录编译同一变异模型及逐字未改的原 15 条证明。

| 注入的 Rust 缺陷 | 已证明的实际反例 | 原证明的直接拒绝位置 |
| --- | --- | --- |
| 将 observe_stop 的 Stopping 判断改为 Running | 未请求停止的 Running 回执被成功接受并改为 Stopped；原规格要求 Stale 且整个 Owner 不变 | observe_stop_refines，第 67 行的状态条件矛盾 |
| 不匹配回执分支错误返回 Ok | 两个 Claim 仅 CPU 不同，完整比较仍在；错误分支返回成功，原规格要求 Stale | observe_stop_refines，第 67 行的错误返回矛盾 |
| settle 在 Stale 返回前写入 Ready | 失败返回值仍为 Stale，但 Owner 从 Running 改为 Ready，违反整个 Owner 保持 | settle_refines，第 74 行的完整记录等式未成立 |
| settle 的 cancelled 分支改为 Ready | 匹配的 Stopped 且 cancelled=true 得到 Ready，原规格要求 Terminal | settle_refines，第 79 行归约为 true=false |

独立只读 reader 实际 exit 0，重新构造命令、依赖、所有源码／产物绑定、精确公理清单与完整终态，未发现完整性阻断；摘要 `artifacts/formal/tool-candidates/20261022-group-stop-owner-rust-negative-independent-review-01/summary.json` 为 `6376d585e08422bbb366c01df6cd69bd6f379c9c70e898baf8ba021d30145196`。独立语义审查逐案核对实际生成入口、完整 Result／Owner 反例及原始错误，确认四次拒绝来自预定语义矛盾，非语法、类型、lint、超时或工具故障；`20261022-group-stop-owner-rust-negative-semantic-review-01/summary.json` 为 `f5242b35635f610dd676184360d5b3a4ebc57698f8d80dc6eb5c3361c6273ffb`。根审查复核相同原始证据与 133 个语义绑定，接受这四项限定负控；执行器原有 PENDING 标记保持原状，单独的 exit 1 不作为通过依据。下游 success/error frame 与 cancelled-terminal 是同一反例违反的语义后果，未被记为各自单独的编译拒绝。

冻结执行计划 `20261022-group-stop-owner-rust-negative-plan-01` 的 manifest 为 `bbcbbe9dbd993f4362993c6c75e907c8412714d942e00fc53c52fa2afcdbed40`，root-freeze 为 `b0a81563b11efc6ad11803e56b75fb5382d8ca8e846b0d3f8884732dad7b5070`。当前 system 仍为 `a1d2fb25c5479845ebb4278a633be6d6e5be07c2`；没有改动生产、原规格或证明，没有新增运行时／QEMU／Pi 5 验收，也没有新工具资格或封存。四项注入缺陷不代表发现了四个现有生产缺陷，有限负控不证明完整变异覆盖。

本批完成 Owner 局部辅助层的这四项真实源码负控；硬件捕获、精确预算、调用组合、激活及完整生命周期、并发／机器层义务仍 OPEN。required 注册和完整门未完成，feature 元数据仍 REJECTED，M08 未关闭。函数项 61 条正控保留各自独立结果，其语义负控及 closure/captures 等边界不由本批关闭。

# 函数项语义证明：Option 正控与算术归约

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

## 后续与验收边界

算术实际错误已缩小到两处 `Result.ofOption` 归约和一处 `U64.ofNatCore` 值投影。下一修订仅补这三处，仍保持全部原声明；在实际重新编译、公理检查通过前保持 NOT_RUN。后续只重验受修订影响或被依赖失败阻断的 case；未改源码及依赖且已通过的 Option 结果通过精确收据绑定保留，不重复记作新增结果。

本批未运行语义负控，也未关闭 closure/captures 来源缺口、fallible_failure 翻译 warning 或 Iterator.any 的未证明公理。候选翻译工具仍未封存或获得完整资格。完整对象等待、激活构造及调用组合、15 项父义务和六个激活子依赖保持 OPEN；没有新增生产 Rust、Rust/QEMU/Pi 5 验收，M08 未完成。

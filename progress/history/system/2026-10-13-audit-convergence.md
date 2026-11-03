# 审计粒度与后续验收边界

日期：2026-10-13（America/Los_Angeles）。接续[随机数／函数工具／编译目标审计](2026-10-13-entropy-callables-target-audits.md)。M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围保持 COMPLETE / PASS。E03、E05/E06 继续暂缓。

## 范围修正

此前执行将依赖／接口审计扩大为通用上游实现及测试辅助库的递归深审，未能有效关闭顶层交付。现按[审阅粒度与有限交付](../../../plans/archive/system.md#t00-审阅粒度与有限交付)收敛：固定全部必需配置、实际依赖、许可、系统接口及适用测试；源码深审集中于移植／修改代码、ABI/FFI、相关 unsafe、并发、所有权和失败清理。平台无关算法采用明确的固定上游信任边界，不要求逐函数重新审阅。

完整 Rust/C/C++/Go、CPython、Lean 及兼容环境目标保留；未映射模块仍需接口、依赖和测试处置。依赖自己的测试、基准、fuzz 或 CI 不自动成为新审计入口。共用平台契约按精确版本和配置复用；未知来源、许可或接口不能靠标为后续执行而关闭。

## 本批交付

- CPython 提供者原有 10 项缺口分别列出 source audit 与 native acceptance：前者均 AUDIT_OPEN，后者 REQUIRED / NOT_RUN。剥离两个新增字段后，整个原清单逐值不变；未宣称任何未知项已关闭。
- Lean 清理七处仍把既有审阅范围列为未审的残余文字，更新五个受影响范围指纹及父契约绑定。1,246 来源、150 家族、135 测试记录、107 项发现保持不变；未决提供者审计和原生执行状态保留。
- 父契约明确平台边界与上游信任范围。CPython 原有 40 个模块的详细记录保留，249 个必需原生模块仍 UNMAPPED；新粒度不自动改变它们的状态。
- 计划整理 M07、M14 的有限交付组；每批按关闭的交付或具体未决依赖汇报，不能以叶子记录／测试数量代替任务完成。

## 验证与发布

- 冻结后的提供者 13 项、Lean 430 项、父契约 31 项专项测试通过。
- CPython 提供者实际归档核验、Lean 47 份固定归档核验和父子输入绑定通过；本地文档链接及空白检查通过，未导入或执行上游代码。
- 1,288 个版本化输入验证前后不变，与提交 Git blob 对应。提交绑定第一次调用因相对路径参数未生成收据；改用绝对路径后通过，无源码或验证输入变化。
- 本批范围检查 PASS；没有新增运行时、内核或形式化源码变化，未重跑完整工具套件。上一批完整 2,179 项回归中的 `activate` 签名登记与 `OW-NEG-10` 源锚点两项错误仍未解决，完整 required/feature 与形式化验收不成立。没有新 Rust、QEMU、实机、TFTP、继电器或 Linear 验收。

system 提交 `139ad1ea1fa0acb5aaab7b20cd5715d968d4b54d`（`docs(audit): bound platform review and separate native acceptance`）已推送 `origin/docs/audit-closure`，远端引用回读一致；main 保持 checkpoint `75dd5e1`。本批不关闭 T00，也不新增 main 合并。

以下收据路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/audit-convergence/20261013T203853.403803Z/summary.json` | `7084404398e5c41f1215e8ca2a1e90da297d8af1c69465f3da99bfe54ed88be6` |
| 同目录 `commit-binding.json` | `7d08705f75863900594dd85278f53619975ba4f102a8eb79b3936c2b921dff4e` |
| `artifacts/lean-residual-reconciliation/20261013T203544.044639Z/source/summary.json` | `656daf5dd29341fce405420cc7a64fab1243c49840ecea2b82ae46f576ed69ab` |

## 下一步

按计划的有限交付组核对 M07/T00、M14/T00 剩余配置／依赖／许可／接口／适用测试，复用已经完成的精确记录。先关闭实际平台边界的未知项，不继续逐函数扩张通用算法和测试辅助库审阅。定义完整的未来实现与测试义务交给原任务；未定义部分仍留在 T00。完成适用审计后再进入一般应用入口、共享运行时机制与多核实现，每批新进展验证后先提交推送。

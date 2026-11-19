# System 存储恢复语义与 GNU 配置输入审查

日期：2026-10-13（America/Los_Angeles）。M07/T00、M14/T00、M08/T00 均为 **IN PROGRESS / QUALIFIED**，当前仅优先收敛这三项及审查发现的实现错误。三项完整关闭后先验证并合并源码，再恢复其他运行时／多核实现；E03、E05/E06 暂缓。完整 CPython 生态要求保持不变。前批见 [种子、Lean 与所有权审查](2026-10-13-seed-lean-ownership-audits.md)，关闭标准见 [System 计划](../../../plans/archive/system.md#本阶段收敛与关闭检查)。

## 本批结果

| 任务 | 已补齐的有限范围 | 仍未关闭 |
| --- | --- | --- |
| M07/T00 | 固定 GNU config 提交的 config.sub 已取得并独立核对；commit → tree → config.guess/config.sub 对象关系、SHA-256 和原始长度均验证。种子审计为 1,142 个源成员、4 个 Git 对象及 185 个原始输入。 | Rust/Go/LLVM bootstrap 与配置闭包、所选 provider 的实际构建消费关系、对象／补丁许可归属及完整接口测试映射；完整审计仍 INCOMPLETE。 |
| M14/T00 | 本批未扩大已提交的引擎验收范围，前批 178 源成员与 26 组 Lean 测试映射保留。 | 完整 CPython 生态的模块／包构建／配置与平台 provider，以及 Lean 配置、wrapper、Lake、native 共享状态、测试及 FFI 语义。 |
| M08/T00 | 新增 9 条存储／恢复语义记录，覆盖 22 个完整核心模块、50 个输入、14 个明确站点；包括媒体授权、快照发布／重放、私有交换、激活和停止／排空顺序。 | 并行与串行 controller、通用 supervisor/root 回调、FDT／诊断辅助及全部启用入口组合；上游 runtime 语义由依赖审计继续覆盖。 |

十份并发审查共明确认领 796 个去重站点：795 个属于 911 项 unsafe/assembly 清单，另 1 个为链接布局；清单内还余 116 个未明确认领站点。数量不等于完成比例，安全 Rust 的状态和调用组合仍须完整审查，文件绑定不授予并行准入。

审计关闭要求每条依赖、配置、许可、接口语义和测试关系已明确。已完整指定但尚未实现的目标适配归后续任务；未知配置或未审查接口不能这样移交。上游重建、完整引擎执行与 Pi 5 验收的 NOT RUN 状态，不自动等同于未完成的源码审计。

## 两项存储修复

1. 幂等 COMMIT 先前构造 degraded=false，虽然没有写入或修复损坏的非活动槽。现在读取 Store 的真实恢复状态；精确重放保留 degraded，真正的新提交成功后才可清除。
2. 重放比较检测到非零填充后先前返回 Conflict 并保持可写；随后的写入可能先破坏唯一健康回退槽。现在返回 Corrupt 并要求恢复，后续保存不能执行写入或取消回调。普通不同有效载荷仍是 Conflict。

两个回归均有修复前失败，修复后通过；未将日志解析或文档检查当作原生故障复现。定向 28 项 storage 与 7 项 recovery 测试通过。GNU 配置校验器的 48 项定向检查包含重哈希替换、错误对象关系、缺失输入、重复／截断树的负例。

## 验证与提交

- Rust 全量主机测试：**1,018 PASS，6 ignored**。
- Python 全量检查：**946 PASS**。
- 格式、主机 Clippy、VirtIO 目标构建／Clippy、ELF 检查通过。
- 完整持久存储模拟：前序冷启动的两轮既有回归及 **15 次持久存储启动 PASS**，使用完整 extended 模式。
- 最终文档整合：143 项静态清单、186 文件／911 项 unsafe 清单、十份并发绑定、88 个本地文档链接及空白检查通过。

模拟 ELF SHA-256 为 `c3c850956857bd0c2f48ba8c294fca65f27a23018c9dbc5188a28b74172bfc74`。运行验证之后仅修改 README 和语义索引并增加两份存储审查文档；代码／测试输入保持一致，最终文档另行核验。这是 QEMU 结果，未新增 Pi 5、TFTP、继电器或物理介质操作。

本地提交：

- `f30d8aa7d3f86d63ce44187d20ae26841e3cdcaf`：快照重放与恢复状态修复。
- `5a01e3704dd5a0d973693cc3b5fcf86dcaedc81b`：GNU 配置源对象验证。
- `18bc7120ba5139a0a962880721b0cb9237a72a0d`：完整存储／恢复所有权审查。

最终 1,116 个输入与工作区及 `18bc712` Git blob 一致，tree 为 `54e75b51796a0b2cf218404f1af73c3f6a9ca977`。system 工作区已核对干净；未合并 main、未推送、未同步 Linear。首轮文档整合检查因传入绝对 manifest 路径被校验器拒绝，修正调用为仓库相对路径后在新目录完整重跑；这不是源内容漂移，也未覆写失败输出。

以下路径相对 `casxi-system`：

| 记录 | SHA-256 |
| --- | --- |
| `artifacts/storage-recovery-audit/20261013T114010.818140Z/summary.json` | `96a0dbb7cd7f6c65836189ccc7c39ed2f10da4ed575b8afff129c30084654912` |
| `artifacts/storage-padding-regression/20261013T114752.432257Z/summary.json` | `fa01fe2f1b258cd0ecf3cc61a061b384558dfea7ed859503050405599573a8cd` |
| `artifacts/storage-recovery-audit/20261013T114758.010426Z/summary.json` | `f2a19f532bf9dfc6710e6b00e773f4eabd004bc4b08510968ba5ba863cd65bee` |
| `artifacts/runtime-seed-audit/20261013T114327.858826Z/summary.json` | `259ef9ff17957d57fd75b31d78b24c4e44eed9c82bd917e1100690970f29fa9a` |
| `artifacts/storage-replay-validation/20261013T114836.294224Z/summary.json` | `e964899f1d0fecfa1986d60aa955959efb87f32e661e0eee6680b2d6c56eba86` |
| `artifacts/qemu-persistent/20261013T115158.181530Z/summary.json` | `ce7f7311cf34b8908dd972ea9e2ac226e2d7e2d89e99e46794fb01a97ffc787a` |
| `artifacts/storage-audit-integration/20261013T115908.563469Z/summary.json` | `283cdb82a6909c3f5699203a701314fe7ef9a883f2267e35394648348531bdee` |
| `artifacts/storage-audit-integration/20261013T115908.563469Z/commit-binding.json` | `24ad7327fc54834070dcd68cbd91dd9ccfee505034631e001515e1ec817179fb` |
| `artifacts/storage-audit-integration/20261013T115908.563469Z/inventory-correspondence.json` | `7122a3397b9fe9067ee0605621abd24f73ab49fbc7bac64fddf0cf1cf9228763` |

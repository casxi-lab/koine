# System 目标配置、CPython 范围与架构审查

日期：2026-10-13（America/Los_Angeles）。三项 T00 仍为 IN PROGRESS / QUALIFIED；本记录不关闭任务或授予一般并行准入。当前优先级为完成三项审计，全部关闭后先合并源码，再恢复其他目标，详见 [执行门槛](../../../plans/archive/system.md#本阶段收敛与关闭检查)。E03、E05/E06 继续暂缓。

## 范围与待关闭项

用户明确要求完整 CPython 生态，已修正 CAP-13、运行时契约、接口、M14/T00 和 Python 完整链路验收；MicroPython 不能替代这一要求。具体能力由 [运行时契约](../../../../docs/architecture/runtime-integration.md) 维护。此前“CPython 仅为可选生态”的解释不再适用，不回写旧测试结果为完整 CPython 验收。

| 任务 | 本次具体进展 | 仍需关闭 |
| --- | --- | --- |
| M07/T00 | 三类 target／sysroot 分离，16 项 provider／ABI 要求绑定 67 个上游与 12 个本地输入；完整 CPython 纳入公共运行时约束 | GCC/binutils/GNU 运行库源锁，完整配置的 host/target/helper 传递图和许可证归属，接口与测试语义矩阵及包构建依赖 |
| M14/T00 | 完整 CPython 标准库／包／原生扩展义务明确，109个源成员、297个模块名称及18个pip vendor清单绑定；Lean/Lake 的本地库和工具依赖继续审计 | 目标配置、配置后的传递依赖与许可、PAL 与全部未映射测试；名称清单、源绑定及少数样例均不等于语义闭合 |
| M08/T00 | 新增 14 条架构论证与 327 个显式底层站点；修复最大深度 capability 派生链的命名空间额度回收 | 资源／对象／权限／设备／运行时等其余适用语义、独立探针及入口汇总；需要合并现场清单与所有论证，不以局部计数代替全量审查 |

[ADR-0008](../../../../docs/decisions/0008-native-runtime-providers.md) 记录完整原生 glibc/NPTL/rtld 与 LLVM 运行时提供者设计；初始 newlib 和 Linux 兼容配置分别保留。源码选型不是可构建、可运行或许可闭环结论。

## 实现与验证

- `70a234752e33d40ffca26ce66c527dcbf571dbef`：`State::prune` 在派生链深度用尽全部 G 次扫描时，也执行命名空间和 move 状态收尾。公开 API 回归先复现 spaces=2 而预期0；修复后确认引用归零、空间可再次分配与旧代次失效。移除节点条件和统一引用预检不变。
- `43f481b`：架构论证覆盖集成启动、永久页表、缓存／代码发布、上下文、异常、usercopy 及共用原语的实际调用者；82 个输入、154 个引用、327 个显式站点。358 个绑定站点中31个未认领项明确保留；这些数字不是全内核完成比例。
- `2159f14`：原生与 Linux 运行时 target／provider 契约；编译／目标执行 NOT RUN，完整审计 INCOMPLETE。

- `6771aaa76e9818f4428cbd351e2b995d0a290ceb`：完整 CPython／Lean 目标契约及范围一致性。297个顶层标准库名称中289个为原生必需、8个为明确异平台原生模块；全部模块的详细语义仍标为未映射，不能据名称清单结案。15项能力、26依赖节点、16项PAL义务和8组测试入口保留14项明确审计／实现缺口。绑定 pip wheel 内18项vendor清单和notice并不等于其行为或许可已完整审查。

修复验证：1,010 项 Rust 主机测试通过、6项依赖固定 DTB 的测试 ignored；新增缺陷用例已从失败转为通过。主机与目标 lint、完整镜像构建、单次 QEMU 启动中的两轮 capability 及既有交错回归通过。镜像 SHA-256 为 `cf42e869799883de5fe15a4f5d56b6c66547266515e9ff34a65dfb353c761764`。未进行新的 Pi 5、TFTP、继电器或存储操作。

第一次目标构建选用了缺少 `aarch64-unknown-none` 库的主机 Rust 安装而失败；核对后使用已安装的仓库本地固定工具链，重建与模拟通过。保留原始失败，不算目标代码失败，也不把旧镜像成绩归给新镜像。

## 原始记录

以下路径均相对 `casxi-system`，文件保持私有权限。

| 收据 | 结果／边界 | SHA-256 |
| --- | --- | --- |
| `artifacts/capability-cleanup-audit/20261013T083006.291710Z/summary.json` | 主机回归通过；首次目标构建因工具链路径失败。`before-fix.json` 明确为原失败工具输出的转录，不是再次执行 | `21295a8b78ac3327dcd96c3da85dd76b92825a992f7ec4cfcfd8e839734be8fc` |
| `artifacts/capability-cleanup-audit/20261013T083325.107611Z/summary.json` | 固定仓库工具链构建、目标 lint 和两周期 QEMU PASS | `ba0b746153521e64877202a6bd81c26ab1ba10e32eeb17bc1bbfc7d5bf726eff` |
| `artifacts/concurrency-architecture-review/20261013T083831.235445Z/summary.json` | 绑定有效、108 协议测试 PASS；回读 Rust 输入后复用上述主机执行结果 | `f25819a97a3c34e51052ee8ed67cc6a95d885ff81dd92dddb9dde3401cc24680` |
| `artifacts/runtime-target-contract/20261013T083347.275955Z/summary.json` | 契约源输入核对；8项验证器测试通过，native configure/build/run未执行 | `1fa7b6d923a191dc0bd52752efb162da1f7eec27b68e9fb0fae1474783e0ba7b` |
| `artifacts/engine-target-contract/20261013T084814.264991Z/summary.json` | 109源成员／pip内嵌清单绑定有效；9项验证器测试PASS，完整引擎审计未完成 | `06d49c59d57e04fc1d98d7a18ea5fd735df318056f92d9eb720fbe0dfda248b0` |
| `artifacts/audit-priority-validation/20261013T084911.565938Z/summary.json` | 最终778项Python检查、两份并发绑定、引擎绑定与空白检查PASS；426个本地Markdown路径通过（不含远程URL／锚点） | `18ac893d9fb3baf6a5cb839b7a03fb2bae8fadbba406a5bf6539625939084d18` |

最终1,073个输入执行前后相同，提交后逐一与Git blob及工作区字节核对，`commit-binding.json` PASS；tree为 `0630989ee83a349278be93d169c0747cd080e730`，system工作区干净。新引擎绑定另回读16个输入均一致。首次新引擎验证因两种源锁格式的字段差异失败，修正验证器并补回归后通过，失败收据 `artifacts/engine-target-contract/20261013T084725.242035Z/summary.json` 保留。

源码在功能分支分项本地提交；本次不合并 main、不推送、不更新 Linear。下一步继续收敛三项 T00，全部关闭后执行已授权的合并。

## 合并基线核对

本次结束时本地 `main` 与 `origin/main` 远端跟踪缓存均为 `2d64c78516779885d8200a4d5fe02430372b5b2f`（形式化集成），不是旧轮询基线。未 fetch 或联网核实远端。相对当前 `feat/runtime-foundations@6771aaa`，本地 main有11个独有提交、功能分支有49个独有提交。本次没有合并、重放或覆盖这些独立提交。三项审计闭合与正式合并前，需复核 main 新增范围对共同契约、接口和测试的影响，并验证最终合并结果；不能把当前分支局部审查外推为未知目标分支已覆盖。

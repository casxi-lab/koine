# System 运行库依赖与资源所有权审计

日期：2026-10-13（America/Los_Angeles）。三项 T00 仍为 IN PROGRESS / QUALIFIED；当前只优先完成这三项，全部关闭后先合并源码，再恢复运行时和多核实现。关闭条件见 [System 计划](../../../plans/archive/system.md#本阶段收敛与关闭检查)。E03、E05/E06 继续暂缓。

## 审计范围与剩余项

| 任务 | 本轮完成的有限范围 | 尚未关闭的审计要求 |
| --- | --- | --- |
| M07/T00 | GNU 新增 7 个源码固定项；5 个配置、17 个组件、123 个源文件、14 个源包与 29 个测试／工具对应；明确 C/C++/Fortran/OpenMP 及主机／目标依赖 | bootstrap 与生成工具完整传递图、配置后的对象与逐文件许可、GNU/LLVM 跨语言运行库唯一性、数值包和二进制测试语料依赖、剩余接口及对抗测试语义 |
| M14/T00 | 新增 11 个外部库归档和 2 个 IANA 数据／工具归档；16 个提供库、98 个源输入和 32 个测试函数的配置、平台语义及限制对应 | Tk 显示／字体传递图、主机生成器与原生构建配置、配置文件许可归属、平台数据及 CA 信任、完整 CPython／Lean PAL 与测试对应、包构建与原生扩展依赖 |
| M08/T00 | 页面／堆预约、对象、能力及 ASID 共 31 个核心生产模块，16 项语义记录、80 个输入、182 个引用和 44 个明确站点；修复权限转移配额缺陷 | 运行时／ABI、设备／IRQ／DMA、完整预算与外层等待／转借、VM／共享别名以及全部启用路径的聚合覆盖与内存序审查 |

这些数量不是完整审计的完成比例。GNU 与 CPython 的原生 configure/build/run 均为 NOT RUN；源码、许可证正文和测试函数绑定不代表完整配置许可归属或目标执行。完整 CPython 生态仍为必需；297 个模块的完整语义对应继续保留未完成状态，32 个所选测试函数不关闭整个模块。

运行时和引擎父级契约已更新源码锁并引用子审计。父级验证器核对自身输入；GNU、CPython 子审计由各自验证器和独立收据核对，不能把父级单独通过说成子清单完整性验证。

资源审查的 74 个绑定词法站点中，30 个未认领站点继续显式保留；完整文件摘要不等于每一条语义均已审查。已知且已明确语义与验收责任的实现义务可以留给后续 Task；未解析的依赖、配置和接口不能据此移出 T00。

## 修复与本地提交

- `ac15fd82430bba90207b9feacd82f68dcff1d0b1`：权限转移的接收方在提交前占用 live 配额；待决 move 的来源在成功提交前保留回滚容量。插入授权及新线程准入使用实际已占用额度，公开可见计数语义不变。关闭的派生节点仍按既有规则占用节点额度。
- `b418219`：资源所有权及能力生命周期审查与并发索引。
- `63c012470b6074d562bd150540ed6e84f59586a0`：GNU／CPython 源码、配置、许可和所选测试对应，验证器及父级契约更新。

新增配额测试使用 live=1、nodes=4，使节点限制不能掩盖 live 配额缺陷；覆盖隐藏接收、待决 move、取消／撤权及已关闭来源的接收预约。修复前实际运行 1 项通过、3 项失败；修复后 1,014 项 Rust 主机测试通过，6 项 ignored 单独保留。主机／目标 lint、目标构建、9 项权限转移协议测试及一次 QEMU 启动中的两轮转移和既有等待／转借回归通过。固件 ELF SHA-256：`81036d1de21ee57de00b0802250191c8d95f3ffe54c3e2302ea7cb1d81a0a1e6`。

最终 800 项 Python 检查通过；143 项静态声明清单、186 文件／911 处 unsafe／汇编清单及三份并发绑定检查通过。首次全量检查出现一次 `fdtoverlay` 10 秒超时；失败原样保留，在时限和源码不变的条件下，24 项相关检查及全量 800 项复核通过，没有将超时隐藏为 PASS。新验证器包含 GNU 10 项、CPython 12 项测试。

最终 1,084 个验证输入与 Git blob 和工作区逐一一致，tree 为 `800e022b0b690cc44e26cc10f64efad057427caf`；system 工作区干净。配额修复另有 680 个实际源码输入的提交绑定。资源审查引用的 59 项测试与这次 1,014 项通过日志对应，不重复计算为新的测试执行。

本轮无 Pi 5、TFTP、继电器或存储操作；本地提交未合并、未推送，未更新 Linear。

## 原始记录

下列路径均相对 `casxi-system`；原始日志和归档留在实现仓库。

| 收据 | 结果与边界 | SHA-256 |
| --- | --- | --- |
| `artifacts/capability-quota-audit/20261013T090803.945441Z/summary.json` | 主机修复回归与 lint；同目录保留修复前失败 | `86d69881fc897c2221ef6e403e7b66ff44b44eb0c62501554c2be43b5407cca0` |
| `artifacts/capability-quota-audit/20261013T090803.945441Z/target-summary.json` | 目标构建／lint、协议及 QEMU 回归通过 | `ef1fdc74d886e9c4395c314c3fab78e3d5b14803008724f5dbdbf52f47ccfd57` |
| `artifacts/gnu-runtime-audit/20261013T093220.081463Z/summary.json` | GNU 源绑定通过；完整审计 INCOMPLETE | `4b076ab280b4c7eee80eeb223b4be04ea86a7c9ef11be98dd03a77ad65aca84c` |
| `artifacts/cpython-provider-audit/20261013T093306.024018Z/summary.json` | CPython 提供库源绑定通过；目标执行 NOT RUN | `70039f813d4c3390724685fe6736e78294c4acf63965c11ff5e47ea95845844a` |
| `artifacts/concurrency-resource-review/20261013T093335.923369Z/summary.json` | 资源语义绑定与已有实际测试对应；全内核 INCOMPLETE | `5f8f2969071c0438eba886fed7a1fa808653f82d838e4d4d9c53cd76cbfb55e6` |
| `artifacts/provider-contract-validation/20261013T093321.749310Z/summary.json` | 父级运行时／引擎契约输入核对通过 | `b0310231d1d9f90006f868ffaf81cdefeea3a3cec8645d2b6d8ec4cc997066a3` |
| `artifacts/provider-resource-validation/20261013T093501.601298Z/summary.json` | 首次 Python 检查因设备树工具超时 FAIL | `cf45be3b671a1b35c7f955805c297677ce7c2edc047d680c8ca4fb52ceb91b2f` |
| `artifacts/provider-resource-validation/20261013T094019.596934Z/summary.json` | 原时限相关及全量复核、静态／unsafe／并发绑定 PASS | `7a2d1b92cc547d045a9468991ba7a38a70a8360b7f371ea0d739698c77b173e9` |
| `artifacts/provider-resource-validation/20261013T094019.596934Z/commit-binding.json` | 1,084 个验证输入与提交及工作区一致 | `6f1d1dda7176b530cf96b9723042b90edd4ee7929ea57d187a55f51a097ea551` |
| `artifacts/merge-impact-audit/20261013T091440.294956Z/summary.json` | 只读集成影响；不是正式门执行或合并 | `f746427ab49e2c4b4a1eb9985a28176c3ad9d6c883d40df1acba053d2860a051` |

## 合并准备与下一步

本次只读比对固定于 `main@2d64c78516779885d8200a4d5fe02430372b5b2f` 与修复前 `feat/runtime-foundations@6771aaa`。共同变更有 6 条路径，功能分支变更与 main 形式化保护清单有 96 条路径相交；这是源路径影响检查，正式 feature/formal 门均未执行，也没有刷新基线以绕过门。

合并需保留当前逐核 activation／serial 和已验多核行为，同时整合 main 的对象等待语义提取及本地 Lean／Charon／Aeneas 门；旧的单一 active 槽不能覆盖当前逐核实现。正式审计关闭后，以届时实际 main 和功能分支重新核对、执行适用门并验证合并结果。此次未联网核实远端，不能把缓存分支当作实时远端状态。

下一批仍按三个 T00 分工推进：补配置后的主机／目标／生成工具传递关系和许可归属，补完整引擎 PAL 与尚未对应测试，补设备／运行时／预算／VM 等剩余并发语义，最后汇总全部适用范围。三项全部关闭后先合并源码；合并后再推进一般应用入口、CRT／sysroot 与通用多核剩余实现。

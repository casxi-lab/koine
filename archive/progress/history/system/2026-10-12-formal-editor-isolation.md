# Lean 编辑器隔离与工具复核修复

日期：2026-10-12（America/Los_Angeles）。本记录补充 [批准后推进](2026-10-12-formal-continuation.md) 中的工具工程工作，归属既有 `system/V00/T02`。当前任务状态仅见 [System 项目页](../../archive/system.md)，关闭条件仍按 [System 计划](../../../plans/archive/system.md)；本记录不新增里程碑或扩大既有验收范围。

## 候选与改动边界

- system 独立工作树 `formal-wait-editor`，分支 `fix/formal-wait-editor`，本地提交 `e28c2c15b32ed750b6cfc28e77ea7adf131d68e7`（`fix(formal): separate editor and proof execution caches`），从 main 集成候选 `e1d424ca04d120de0c200e0a004929e086613a18` 派生。
- 本次记录时仅已本地保存，尚未推送、执行该候选的 hosted CI 或合并。原 `lean-wait-refinement@dc00047` 与 `formal-main-integration@e1d424c` 的工作树、链接及正在执行的验证均未由本次修复改动；它们的运行结果须分别验收，不能移用到新候选。
- 生产 Rust、数学规格与定理、required 目标义务及 18 项实际源码负例保持不变，571 项受保护输入保持一致，未刷新遗留基线。修复范围是编辑器/正式运行的工程与缓存隔离、收据验证绑定，以及同次工具安装复核的重复扫描。

## 编辑器与正式工程隔离

正式 wait runner 为每次运行建立私有 Lake 工程，复制并绑定该次规格、证明源、生成模型、工具链及工程配置，命令在私有工程执行。标准 `verification/waits` 工程则使用编辑器专属的后端、生成输入与输出路径；正式 runner 不发布或更新编辑器链接。正式生成 Lean 内容与既有收据不因日常编辑而改写，正式工程或缓存被篡改仍须拒绝。

升级旧布局时，准备器只迁移能够核实为旧 runner 管理、且对应运行已成功完成的 `.lake` 链接；保存原正式缓存的字节，另发布编辑器缓存。普通目录、未知或外逃链接、`RUNNING` 收据均拒绝，不盲目删除目标。调用方提供的后端副本只作为只读种子，身份与独立性检查通过后再创建本次专属可写副本，不把另一次正式运行的后端直接发布为编辑器缓存。wait-core 种子另核对其完整字节/模式清单，既有修补后端继续执行各自登记的身份检查。

这属于已登记工程路径和缓存的隔离，不是文件系统沙箱。准备前仍需停止相关 Lean 编辑器任务并在准备后重启，避免存活进程沿旧的模块搜索路径继续访问历史缓存；不能据此声称任意外部进程已失去写权限。

## 同次安装复核的扫描调整

`qualification` 的证据、命令、诊断与输入检查先执行，完整 source/runtime 清单在该调用末尾重新读取；`validate_bundle` 先核对完整安装元数据和目标身份，再使用这次 fresh 全量扫描的结果，以内存比较确认封存身份与已验证资格身份一致。由此删除同一次 bundle 调用中的第二次全树扫描，保留各 leaf、target、aggregate 与 feature 阶段原有的复核调用。

该调整没有引入跨调用缓存、按路径/mtime 复用结果、跳过文件或放宽运行时哈希；连续调用仍各自重新读取完整内容。两个清单扫描不是原子文件系统快照，也不宣称阻止任意并发外部写入。本轮没有以局部测试推断完整门的总耗时已经达标。

## 本轮验证与证据

- 12 组工具、准入与回归测试共 **289 PASS、零 skip**；涵盖隔离迁移、只读种子复制、正式项目篡改拒绝，以及扫描期间同大小/恢复 mtime 的内容变化、连续调用漂移、清单增删/链接与取消。单元收据为 `UNIT_SUITE_PASSED`，`formal_acceptance=false`。
- 使用独立复制的固定 Lean/Lake 与后端执行 tiny fixture：私有正式工程构建、公理审计、标准编辑器构建及文件检查均 exit 0。六棵树的完整前后清单显示原始后端、独立只读种子、正式运行树、遗留正式运行树和编辑器后端均未改变，只有编辑器工程输出变化。烟测使用小型模型与定理，**不是实际 Rust 模块的新证明**，结果为 `SMOKE_PASSED`、`formal_acceptance=false`。
- 烟测初次进入编辑器阶段前发现临时夹具缺少脚本目录，补齐夹具后继续；此前成功的正式工程命令没有重复执行。原始记录保留这次夹具恢复，不把它描述为从头无中断的完整证明运行。
- 原始日志、命令/cwd/退出码、清单及独立审查留在 system 修复工作树的 `artifacts/formal/diagnostics/editor-tooling-repair-20261012/`，未搬入 build。

| 证据文件（相对上述目录） | SHA-256 |
| --- | --- |
| `manifest.json` | `8610a1284ba6eff4dbeb7466731eb18f3abdf44e9e8a316de105cf5a7e70d6e2` |
| `units/receipt.json` | `c33238b5b688fca1fbdc8e7a1a0ef042ac05bc9e449b6cac63367ca91e014dc6` |
| `smoke/result.json` | `a04156c3e150a984fe6929be288ee3fcbc8c7b50dd74da1d9ba8f2784a2ff16e` |

## 尚需重验

7 项 bootstrap 构建输入不变，20 项 qualification 输入中有 6 项变化：`scripts/verify-wait-refinement.py`、`verification/tooling/README.md`、`verification/tooling/installation.py`、`verification/tooling/qualify.py`、`verification/waits/lakefile.lean` 和 `verification/waits/lake-manifest.json`。因此可保留原冷构建证据，但旧资格与 seal 不能作为新候选的资格；须独立重新 qualification、封存，并执行绑定新候选的完整功能/证明门与 CI。既有 f 安装及其旧证据未重封存或改写。

本轮工具测试和 tiny Lake 烟测只验收上述修复的工程边界，不关闭 `system/V00/T02`，不新增真实 Rust 精化通过声明，也不改变 V00/T05、并发、机器码与硬件层的未完成范围。后续正式结果应在新的执行记录中按精确候选登记。

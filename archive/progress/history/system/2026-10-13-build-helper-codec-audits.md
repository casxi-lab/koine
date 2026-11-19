# System 编译辅助、Flit、归档与 CJK 提供库审计

日期：2026-10-13（America/Los_Angeles）。**M08/T00 当前已启用本地实现 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 本批继续集中三个 T00，没有推进其他实现。三项全部关闭后先合并源码，再恢复后续任务，遵循[关闭条件与执行顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查)。前批见[生产图、构建前端与提供库审计](2026-10-13-provider-frontend-audits.md)。

## M07/T00：cc 完整本地编译辅助契约

cc 1.2.65 的固定上游 commit、24 个 tree 和 97 个 blob 与发行包逐项核对；保留 HTTPS 来源边界，不宣称独立 PGP 签名人认证或历史编译重建。60 个成员覆盖 17 个库文件、根测试与 argv shim、27 个 native fixture 文件及配置／许可，11 组语义关联 121 个测试定义。

这关闭了发行包省略的本地测试来源缺口。编译参数、缓存、临时文件、输出发布、并行 jobserver 及取消后子进程回收均有明确契约；九项原生故障／生命周期验收为 NOT_RUN。外部编译器／头文件／运行库、测试 helper 的锁定以及 jobserver／libc 完整语义仍 AUDIT_OPEN，完整 M07/T00 未关闭。30 项新校验测试、49 项图校验及 61 项父校验通过；实际来源／官方二进制核验包含 355 个首尾输入。所选 Cargo 生产图及原官方二进制身份保持。

## M14/T00：Flit 完整本地构建后端

105 个发行包成员全部绑定：17 个包成员、81 个测试／夹具、7 个根配置／许可／维护文件。68 个测试定义含七个 unittest 类方法；121 个函数体索引、装饰器／guard／异常断言与完整辅助文件一起绑定。整份构建链审计达到 24 组语义、298 个测试定义。旧十三包、239 个测试记录和完整 build 前端记录保留；仅细化原 Flit 缺口及关联描述。

动态导入与进程全局状态、元数据、路径权限、sdist／wheel 发布、RECORD 一致性、editable、bootstrap、内嵌 tomli 与维护入口均有本地语义对应。根 BSD-3-Clause、tomli MIT 和内嵌版本正则 BSD-2-Clause 通知分别保留。生成 SPDX 的 648 个许可 ID／76 个例外 ID 已绑定，但原始数据／生成器、tomli 精确来源与版本正则原始修订仍开放。十二项明确原生验收保持 NOT_RUN，五组外部来源／提供库／测试工具缺口保持 AUDIT_OPEN。

## M14/T00：leantar 完整本地源码

完整读取并绑定本地五个 Rust 源文件与全二十个发行成员；新增六组接口／资源／归档语义、两条仅 workflow harness 的记录和十项源码观察。Lean 子审计共 1,054 个输入、106 组契约、110 条测试记录、79 项发现；旧 858／100／108／69 条及顺序逐值保留。224 项本地校验与 46 份固定归档核验通过。

静态 manifest 投影按默认 zstd／zstd-dict 区分 41 个外部包、43 个 host／target 节点和 55 条边，排除 29 个仅在锁文件中的包；这不是实际 Cargo 执行，也不是可用的 Casxi SDK。最终缓冲写失败、截断归档、映射输入稳定性、负 MPZ 长度、资源限制与特性相关格式均保留原生负例要求。五组第三方语义／配置／许可及字典／样本来源缺口仍开放；未把源码观察视为已复现问题或目标实现。

## M14/T00：CJK 原生编码提供库

新增 `_multibytecodec` 及六个 `_codecs_*` 区域提供库的完整核心源码，19 组语义覆盖状态、回调、capsule／module 所有权、错误与并发、映射表示及生成来源。标准库子审计共 18 个模块、69 组语义、268 个来源；旧 11 模块／50 组语义／232 来源／877 测试定义／909 函数记录保留。57 条既有测试关系连接 478 个具体 selector，另有七个有限消费测试；不把它们当作完整 email／XML 模块审计。

59 个生成数组与随归档提供的数据对应检查通过；八份外部原始映射及其许可、GB18030 完整来源许可、解释器原语和额外测试输入仍开放。独立复核补入 origpending 晚期失败所有权候选，保持未执行状态。50 项本地校验、实际 268 个来源核验与旧记录保全通过。**271 个其他必需模块仍未映射，完整 CPython 生态要求不变，M14/T00 未关闭。**

## 联合验证与本地提交

1,351 项本地 Python 测试、五组实际来源核验、文档链接与空白检查通过。1,153 个验证输入首尾一致并与最终 Git blob 对应，工作区干净；tree 为 `1b3673beeb44d38e2c4cfb4f77e0504397856d65`。父契约保留原 owner 与关联，精确绑定 18 个 CPython 模块、69 组记录及 106 个 Lean 家族，局部源码完成仍与完整依赖开放、原生 NOT_RUN 分开。

第一轮联合检查因结束时两个 CJK 审计文件发生已知范围补正而拒绝：所有子命令成功，但输入快照失配，不能采用该轮整体结果。原收据保留。冻结最终字节、刷新父哈希后重新完成全量联合检查及提交绑定。限定独立复核覆盖新关联、Flit 发布／路径语义与 CJK 所有权失败路径；没有将其描述成第二次完整上游源码审计。

本地提交：

- `98527e14d64b5bf0e8e7523f908a139f9a1243c8`：docs(runtime): map complete cc helper and test sources。
- `a855a5ae332cb13af96693a6be6babd42a0b7a60`：docs(python): map complete local Flit backend contracts。
- `45be5213c7f168de37fed65d4c087c61c1131d1c`：docs(engine): bind archive and CJK provider contracts。

自 `e9e2dfd` 并发审计基线以来，内核运行时代码未变；M08/T00 当前范围结论保持。无新 Rust／QEMU／Pi 5 或上游执行成绩，没有 main 合并、推送、Linear 修改或硬件操作。E03、E05/E06 继续暂缓。

以下路径相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T162456.429569Z/summary.json` | `4ff98e4960b958ab86fceb5136459d6c4e2cb0537fb6663fb56de52e5124c61d` |
| `artifacts/upstream-audit-integration/20261013T162456.429569Z/commit-binding.json` | `6162b73e42820a68fcfa38a143a8a7dc3eb69b75d8e3d8dc27ed73d46ec6acfa` |
| `artifacts/runtime-cargo-audit/20261013-cc-source-closure/summary.json` | `bd1d17a1c030e72660d2eb165756157898c0c15258f5efcc3a9cc810debe9de3` |
| `artifacts/lean-pal-leantar-integration/20261013T-final-check/summary.json` | `cf4de71471959e4e6c59aab29259630ff1edbbdd0e2f5c0291459128752e4100` |
| `artifacts/python-backend-flit-integration/20261013T162210.484602Z/preservation-summary.json` | `40420522bbc44f9213943e8df4a36833f9f113c9d8230b8115caa343ed75f946` |
| `artifacts/python-stdlib-cjk-integration/20261013T162400.107204Z/summary.json` | `23be7388a0952f5f7e2273e8f7b19aee6f674e51431ab73a3bfded72d18ce6c4` |
| `artifacts/python-stdlib-cjk-integration/20261013T162400.107204Z/preservation-summary.json` | `d802fc93b38b07fa86e7d3546125a5212dac7f3fcab61e0303c76957536c2201` |
| `artifacts/upstream-audit-integration/20261013T162329.126487Z/summary.json` | `00d79540544ef38e1b3cc15ede0cdadbcf31826baa6031594f23d3ada7fd5ceb` |

继续按原顺序收敛 M07/T00 的其余工具链传递依赖／配置／许可／接口和 M14/T00 的剩余标准库、解释器 PAL 及完整包构建链。已明确但尚未实现的原生验收可列 NOT_RUN；来源、配置或语义仍未知的项目继续作为审计缺口，不能据此提前关闭或合并。


## 状态复核与报告一致性

本地提交 `2a3fa1bffaa2228a6df3ab8e4ae95a62a7140760` 修正 CPython 审计报告：旧脚本仍将 `required_native_remaining` 写死为 278，而已审查清单和父契约实际为 18 个已映射模块、271 个未映射必需模块。现在从已校验的具名清单生成数量，并移除两处陈旧的重复叙述；原始收据保留，其旧数量字段不得用于当前状态。

新增端到端回归先复现 `278 != 271`，修正后 76 项相关 Python 测试通过。固定归档的 268 个成员核验 PASS、首尾输入 MATCH；父契约为 CONTRACT_INPUTS_VERIFIED，完整审计仍 INCOMPLETE，目标／上游执行仍 NOT_RUN。此轮未重跑全量 Rust、Python 或 QEMU／实机测试，上一批全量验证继续按原提交与范围引用。

以下路径相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/python-stdlib-audit/20261013T163513.420511Z/summary.json` | `6eac18cb8b94c1406256ca32eccfbbbf040869841500c775e70590a61d8c0ce4` |
| `artifacts/engine-target-contract/20261013T163513.920531Z/summary.json` | `dc86f7e88ea1e29414116734ac7b653b98314fa01df3eb3413a7e74071595962` |

当前源码与二十份并发审查输入相对 `e9e2dfd` 未漂移，M08/T00 当前本地启用范围保持 COMPLETE / PASS。M07/T00 的配置、提供库、传递许可与接口／测试闭环，以及 M14/T00 的剩余模块、解释器 PAL、包构建链和原生提供库仍为审计缺口；这次状态校正不关闭任何缺口。继续执行三项 T00 全部完成后先合并源码的顺序。

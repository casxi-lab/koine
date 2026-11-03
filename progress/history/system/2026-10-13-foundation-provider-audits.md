# System 构建令牌、基础模块与压缩封装审计

日期：2026-10-13（America/Los_Angeles）。本批继续只处理三个 T00 的审计范围。**M08/T00 当前已启用本地实现 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 三项全部关闭后先合并源码，再恢复后续实现，遵循[关闭条件与顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查)。完整 CPython 生态要求保持，MicroPython 不替代它；E03、E05/E06 继续暂缓。前批见[编译辅助与提供库审计](2026-10-13-build-helper-codec-audits.md)。

## M07/T00：jobserver 与 cc 测试依赖选择

jobserver 0.1.34 的全部 22 个发行成员、25 个接口／提供者函数体、31 个测试／示例入口和九组本地语义已绑定。七项原生回归仍 NOT_RUN，涵盖令牌寿命、描述符继承、辅助线程取消、SIGUSR1 与归还失败。辅助线程的有限重试不保证 join；导入描述符复制后的外传编号仍依赖原描述符寿命，不能泛化为无条件安全。

cc 根包测试的静态选择分别固定 Linux x86-64／AArch64 的 default（12 节点／11 边）与 parallel（13／14）图及排除原因。旧生产图、二进制身份、cc 审计和原对象值完整保留；这不是实际 Cargo 运行。jobserver 自身较旧测试 helper 的闭包、cc helper 完整语义／许可、独立 cc-test 的 which 选择，以及其余工具链／libc／std 审计仍开放。

## M14/T00：CPython 基础模块

新增 `abc`、`_abc`、`_py_abc`、`_weakrefset`、`_collections_abc` 的完整核心源码与 15 组语义，绑定 144 个所选测试定义及 181 个实际 selector。包括双 ABC 后端、弱引用生命周期、缓存失效、集合协议及 Callable 相关语义；测试工厂、继承、配置 guard 与外部解释器提供者边界分别记录。

当前标准库子审计为 23 模块／84 组语义／284 个来源，**仍有 266 个必需模块未映射**。旧 18 模块、69 组记录和原源码／测试关联完整保留。类型系统、GC／弱引用原语、线程配置及其他消费者测试仍为 AUDIT_OPEN；全部原生与上游执行为 NOT_RUN。模块计数由具名清单和父级分类一致性校验产生。

## M14/T00：Flit 来源与测试材料

十一份固定上游输入建立 Tomli 1.2.3 wheel、sdist 与原始仓库的精确字节对应；内嵌改动仅为四处导入替换和一个元数据末尾换行。遗漏于发行包的测试源码及 457 个 TOML 输入已对应：212 个拒绝断言、243 个值比较、两个缺失 JSON oracle 的预期失败；这些是未执行测试的定义，不是 457 个通过结果。

SPDX 固定 3.26.0 数据和完整生成器逐项对应 648 个许可 ID／76 个例外；数据许可归属仍开放，不由 SPDX 文档的 CC0 规则推断。版本正则与固定引入源码和历史 PEP 模式的适配对应已核对，关闭该来源边；其余四条提供库／数据／测试工具边继续 AUDIT_OPEN。旧十三包、172 个源码输入、298 个测试定义及完整 build 前端记录保留，仅细化三条语义的限制和对应来源缺口。

## M14/T00：Lean 压缩封装

zstd 0.13.3 的完整 35 个本地成员映射为六组契约和 33 个实际测试函数，覆盖字典寿命、批量缓冲、原始上下文、pull reader 与 push writer。全体 Lean 子审计达到 1,089 来源／112 家族／120 测试记录／84 项发现；原 1,054／106／110／79 条逐项保留。

prepared dictionary 的所有者借用关系、flush／EOF 区分和零缓冲无进展均有明确源码观察与未执行原生回归。完整 zstd-safe／C 库、目标配置／SDK、未随包发布的 fixture 及字典来源仍开放，局部 wrapper 审计不关闭这些依赖。

## 验证与提交

最终冻结版本通过 **1,419 项 Python 工具测试、五组实际来源核验、文档链接与空白检查**；1,157 个输入首尾一致并与提交中的 Git blob 逐项绑定。独立限定复核覆盖新增模块／PAL 关联、Flit 来源和 Lean wrapper；发现的一处开放项计数已修正为四。旧记录保全另有机器报告。

本批未改 `e9e2dfd` 并发审计基线对应的内核运行时代码，M08/T00 当前范围结论保持。没有新 Rust／QEMU／Pi 5 或上游执行成绩，未进行 main 合并、推送、Linear 修改或硬件操作。

本地提交：

- `b16fb949036f491499b25463b2e2a14b5f2c4123`：docs(runtime): bind jobserver lifecycle and cc test graph。
- `39769d5905315115cb819da81e3bd6bab41480bf`：docs(python): bind Flit vendored origins and fixture contracts。
- `cef468ee66647cf2e27b94f6720ffd6b6894dc81`：docs(engine): map ABC foundations and zstd wrapper semantics。

以下路径相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T170141.745857Z/summary.json` | `6eb7ab339f5014256b2d0dab85d6f7ead53062cca6b23f29eb6f296a368ee5fe` |
| `artifacts/upstream-audit-integration/20261013T170141.745857Z/commit-binding.json` | `55e7c48109215948780b1c5921775f0c66c16d1ce5f5b409249f55dd6894e3ba` |
| `artifacts/python-backend-origin-integration/20261013T165657.377898Z/preservation-summary.json` | `057f00bafb0d0d104ad3a9ad4b5834a10478952d594d841d9c035430e4523e43` |
| `artifacts/python-stdlib-foundation-integration/20261013T165630.422292Z/preservation-summary.json` | `28fa05316c38ccc56a6bf7b8ef05ec91905caf1da2659157a5cac079c6ab66c4` |
| `artifacts/lean-pal-zstd-integration/20261013T165337.756566Z/preservation-summary.json` | `93fe77b38cb8a1a4c5f75fc3fa9672451f750e3c257c989568d180cbb07648ae` |

## 下一条依赖

优先继续 M07/T00 的已选工具链传递依赖、有效生成配置、嵌套许可与完整接口／测试关系，以及 M14/T00 剩余 CPython 模块、解释器 PAL、原生提供者和完整包构建链。已知且可执行的后续原生验收可以保留 NOT_RUN；未知的来源、配置或语义仍是审计缺口。三个 T00 全部完成前不合并源码，也不恢复后续运行时／多核实现。

# System 依赖配置、所有权与测试来源审计

日期：2026-10-13（America/Los_Angeles）。继续执行[三个审计关闭后先合并源码](../../../plans/archive/system.md#本阶段收敛与关闭检查)的顺序。**M08/T00 当前已启用本地源码 COMPLETE / PASS；M07/T00、M14/T00 仍 IN PROGRESS / QUALIFIED。** 完整 CPython 生态要求保持，E03、E05/E06 暂缓。前批见[基础模块与压缩封装审计](2026-10-13-foundation-provider-audits.md)。

## 已补齐的有限范围

- M07/T00：绑定 jobserver 自带测试锁，以及 cc-test／which 测试的显式候选版本图。两个 Linux host 各五个 profile；22 个已选 registry 来源、which／env_home 的 28 个完整本地成员、49 个测试／文档入口、四组语义和五项未执行原生验收。区分 resolver、workspace patch／path 来源、CUDA 环境变量与 emcc 探针。实际离线 Cargo 对照、完整 libc／rustix 等提供者语义和外部 host `which` 身份仍开放。
- M14/T00：补入 `weakref`／`_weakref` 的七个完整核心源码、直接测试及继承的映射协议。当前标准库为 **25 模块、96 组语义、301 个来源，264 个必需模块仍未映射**。弱引用提升、回调、终结、GC 与无 GIL 锁约束对应到具体源码；后续操作数失效时的引用保留轨迹是源码观察，尚未原生复现。解释器／GC／线程等提供者边界保持开放。
- M14/T00：zstd-safe 的 15 个完整发行成员、九个测试定义和七组契约已对应，当前 profile 五项启用、四项排除。六条缺失 wrapper fixture 路径定位到固定原始仓库；其嵌套 safe／sys 版本与生产依赖不同，BSD-3-Clause 绑定文件许可与根 MIT 分开。压缩语料权利来源、深层 C 库和完整目标配置仍开放。Lean 子审计现有 1112 来源／119 家族／121 测试记录／90 项发现。
- M14/T00：Tomli 复制的 323 个 compliance 数据文件及 MIT 许可与声明的固定源版本逐字节一致。新增完整集合／内容／许可漂移拒绝检查；extras/burntsushi 和测试运行器来源仍开放。SPDX 上游 issue 的固定讨论快照保留为未解决许可材料，不把建议或个人评论当作统一授权。

## 验证边界

冻结后的 **1,484 项本仓 Python 工具测试、五组实际来源核验、文档链接与空白检查 PASS**。1,159 个输入在校验首尾一致，随后与已提交 Git blob 绑定。旧模块、记录与来源的保全由各单元核对；交叉复核限定于弱引用清理、Flit 来源、Cargo 配置与压缩库 feature／fixture 边界，不称全库独立审计。

首次统一校验的 1,484 项测试和四个子审计通过，但父级因新增来源后未更新锁摘要而失败。已修正该单字段绑定，实际父级核验通过后重新执行全套冻结校验；首次失败收据保留。Cargo 交叉复核发现的 custom Sys 输入过滤限定也已修正并补拒绝测试。

本批没有执行上游源码或原生目标，没有新增内核／Rust／QEMU／Pi 5 验收。相对已审查并发基线 `e9e2dfd` 的内核运行时代码没有变化。没有合并 main、推送、Linear 修改或硬件操作。

本地提交：

- `191704e1a1fcbd4f1a5907a3763bf864a5a8b398`：docs(runtime): bind test helper selection and lookup contracts。
- `a170e50b4339f34b42a85a2316dc0638bbeb4e07`：docs(python): verify copied compliance corpus provenance。
- `b7b9b2aa1eff20870c9825fbb00fdae180bfd4f1`：docs(engine): map weakref and safe compression ownership。

以下收据路径相对 `casxi-system`：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/upstream-audit-integration/20261013T172751.620780Z/summary.json` | `84055d04b056583fa6d6876774a9c9f423661f6ccaf2b2d3b5e61ebaca168b7a` |
| `artifacts/upstream-audit-integration/20261013T172751.620780Z/commit-binding.json` | `dd9b20b7843e99e1d29a58c64b33c7d489eed95370db19a31c5db1ed1565ea6f` |
| `artifacts/upstream-audit-integration/20261013T172600.645849Z/summary.json` | `6468b313b00ddeeba0509488c4a587cef5eb7fc23b135b466ace763b92f702ad` |
| `artifacts/runtime-cargo-audit/20261013-test-helper-source-v2/summary.json` | `284fffcd845142f130617362b962b3ed75ccb6ead1c80967e32076dc43254801` |
| `artifacts/lean-pal-zstd-safe-integration/20261013-safe-source-verification/summary.json` | `04f3e930cd6b1ba3bf5dc0a953bae9b16cc121950e4a16f2074f71c9c605140e` |
| `artifacts/python-stdlib-audit/20261013T172234.090118Z/summary.json` | `462076ea6fa3a6b5aa58aff4a8964e14acb98e679784bd7a57b7016910109604` |
| `artifacts/python-backend-corpus-integration/20261013T171644.165167Z/preservation-summary.json` | `b54a28a085d61c1a578e6515ca0c7d0c5b3085bb391676d1afeeaba56a228fed` |

## 下一条依赖与合并条件

继续收敛 M07/T00 的完整传递提供者、生成配置、嵌套许可和接口／测试对应，以及 M14/T00 的剩余 CPython 模块、解释器 PAL、深层 native 提供者和完整包构建链。已知后续原生验收可明确保留 NOT_RUN；未知来源、配置与语义仍为 AUDIT_OPEN。三个 T00 全部关闭后先进行源码合并，合并完成后才恢复后续运行时／多核实现。

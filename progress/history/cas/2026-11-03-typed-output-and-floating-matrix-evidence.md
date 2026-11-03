# 类型化集合输出限额与浮点矩阵核验

cas/0.5/F05/T06、T08 已修复接收方整数位数检查。cas/0.5/F06/T05、T07 已完成三个配置的矩阵回归，cas/0.5/V07/T03 已验证正数规格化的八条源码对应。下列结果分别按功能输入、数学规格、源码和正式门记录。

## 类型化列与表

旧候选 `a496b108` 生成行数、列数和分类索引时可返回接收环境容纳不下的整数。四个回归在旧实现上运行，三个用例失败。分类列给出索引 2，计数操作给出 3，零位限额仍可得到分母为 1 的有理数 0。已有的位置错误、取消和工作预算优先级用例通过。

修复在结果准入和复制前检查整数位数。分子为零也要为分母 1 留一位。直接取单元格、按表列名或位置取单元格、行列计数以及环境替换回滚均经过公开调用。对位数足够的计数值，从零到足额逐档对照修复前后的结果与实际工作计费。相同四个测试在修复树 `eaf8dc5c` 全部通过。最终候选 `2f753910` 仅补上公共接口说明和测试索引。

集合值的 41 条原命题和显式前提已经重审。成本的 29 条原命题已全部通过内核和逐条依赖检查，其中保留先前通过的 6 条，本次读取其余 23 条。24 个生成的固定字符串长度命题经逐名类型核对、96 条独立事实和两个反例检查后登记到候选。两个正式目标将从最终候选重新提取实际源码。集合值检查 41 条原命题和 5 个指定变异，成本检查 29 条和 3 个指定变异。

正式原生检查的调试测试在修复版跑过 7 个具名公开命令用例，并实际逐行回放 35 条终端输入。第一次运行在后续检查工具自身的 Git 文件清单测试失败，验证副本缺少 Git 元数据。在真实工作树 `2f753910` 单独重验，原失败项通过。

## 浮点矩阵

复 SVD 修复后的三个配置分别是 ARM debug、ARM release 和 Rosetta x86-64/FMA release。先前有差异的 17 个复数分量在三个配置上均给出负零。每个配置共 171 项，其中 169 项沿用相同实现和夹具的结果，两个受最后测试辅助代码影响的用例分别在三个配置重新编译并通过。27 个原始案例的 83 行输出和 34 个主平方根参考矩阵的 246 个分量均已跨配置比对。18 条 SVD 数学结论和 3 条最小范数结论通过内核和逐条审计。矩阵修复树为 `eda3266e`，`3c46444b` 只更新目标说明和证明页。

`binary64-elementary` 的实际十一槽提取有 27 个透明函数和 6 个原有原语切口。四个透明函数归入已证明的键，余下 23 个透明函数与六个切口仍登记为未闭合。带次数的根占用目录槽，走独立入口。对受测矩阵与集成候选的审查核对了 939 个功能文件，确认复 LU 的前向参考、稠密缺陷矩阵主对数、复 QR/SVD 和多右端求解均有实际入口及独立测试。以前的 `binary64-entries` 提取与候选选定同六个根，顺序不同，仍需本候选的正式收据。

## 正数规格化与并行集成

正数规格化的独立数学模块包含 15 条引理和 1 个定义。实际提取中核实了 6 个底层定义。8 条源码对应命题已在真实生成模块通过内核和逐根依赖审计。集成候选现登记独立的 `binary64-positive-normalization` 目标，包含上述 15 加 8 条定理，正式门待验 4 个指定变异。移位舍入的成功返回、最近偶舍入对应和网格误差界这 3 条源码结论也已通过内核和逐根审计。指数分类边界、后续缩放和整条基本函数的数值误差仍开。

并行文档线的 15 个提交变基到实现主线 `e367628` 后，`9b6f603` 与变基前 `e20f245` 合入该主线的结果具有相同文件树 `43f5041d`。将上述类型化表和浮点候选叠入后，核对 1,394 个文件，文档检查通过。该组合树 `a6a99d7d` 包含 19 个证明目标、30 个独立规格和 3,445 条规格声明。

此前的[公开入口和矩阵测试](2026-11-02-foundation-continuation.md)、[类型化表与矩阵源码检查](2026-11-02-rewrite-full-and-typed-refinement.md)、[浮点源码与机器指令](2026-11-03-rewrite-collection-floating-source.md#浮点源码与机器指令)及[重写目标合并](2026-11-03-rewrite-admission-and-typed-boundary.md)分别记录了这些候选的前序范围。

## 验证记录

以下路径相对于项目组的 `artifacts/casxi-cas/`。摘要为 SHA-256。

- 旧实现的四个回归见 `scratch/f05-output-bit-boundary-rg/red.json`，摘要 `81bfe5bd992e54e5fbb63264b5926a5cef8793493062333b4418afd8ceafa79e`。
- 修复后的相同回归见 `scratch/f05-output-bit-boundary-rg/green.json`，摘要 `8d28d4cca382157aaaccef607e1a3e8e0915954f993d28a9aed69c8214ae9741`。
- 生产审查见 `handoff/2026-11-03-f05-receiver-limits-final/production-review/implementation-review.json`，摘要 `b97429799f65d01a56eaa9d4ad2e4ac90d1b8626b0c72b81de32809d6c3d5c21`。
- 成本 29 条见 `scratch/foundation-after2552-table-vector-map/typed-costs/receipt.json`，摘要 `ee1405d7689cf934a048c832373257ef3caca0e6bb7a3e0755f41fa787e91f93`。
- 字符串长度见 `scratch/foundation-after-2542-20261103/typed-literal-24/receipt.json`，摘要 `a472c98f8f9eaa5decd943d27b36a55ff2ba7b667f1806d44d7026e016e0fb32`。
- 矩阵三配置及数学结论见 `scratch/foundation-matrix-selection-recovery-20261103/matrix-2542-minimal-resume-eda3/receipt.json`，摘要 `dc5edb7a7eb266e4e467bbc7b11c92ab74c732bc85df7271ba2ecd80b4754160`。
- 正数规格化见 `scratch/foundation-after-2548-20261103/positive-normalization/positive-normalization/receipt.json`，摘要 `c0a9254772813043e5c04bf9592640fcb044d1fcd42da261dc158746fbac14b6`。
- 并行组合核对见 `handoff/2026-11-02-parallel-compatibility/domains-9b6f603-typed2f753910-matrix3c46444b/RESULT.json`，摘要 `c0f9daa1e64c2b21f3ac91ea5188da1514a72bc2e74e99c7b4f3982d85da0aaa`。
- 修复版公共用例和终端回放见 `scratch/f05-output-bit-boundary-rg/public-terminal-final.json`，摘要 `3ec763cf8f1e4c5a929f809f88dbccf05ca42800eb30bd8939c139bba4d00965`。
- 真实 Git 工作树的文件清单测试见 `scratch/foundation-git-gate-and-proof-continuations/checkout-guard/receipt.json`，摘要 `715cbbc7b6913a4468a0df22b0780703cdae86f7c8a4df0e2f6384dece893abe`。
- 三个移位舍入源码结论见 `scratch/foundation-git-gate-and-proof-continuations/round-shift/round-shift/receipt.json`，摘要 `9dca7271be57482b3267b86c9868cf949024fd7e1a38705e0a604a8807bfbd3b`。
- 矩阵生产审查见 `handoff/2026-11-03-binary64-registry-boundary/production-review.json`，摘要 `22e6e9abf76248667a2a907f685bb4e06f3590b6d798bfcc7b6357241d33ba37`。

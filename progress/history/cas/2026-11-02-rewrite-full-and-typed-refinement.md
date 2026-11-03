# 重写完整门与类型化表的源码验证

以下结果核对至 2026-11-02 22:59（太平洋时间）。

## 重写引擎

2026-11-02 22:16（太平洋时间），#2180 在干净提交 `8bb1790ce3f2d5af5d985705ce409261b60728ef` 上完成顺序慢测，耗时 6 小时 11 分 24 秒。12 个步骤全部通过。正式收据为 `REQUIRED_TARGETS_VERIFIED`，17 个目标全部通过，资格回归通过，无失败项。其中 `rewrite-pattern-cache` 通过 26 个证明根并拒绝 8 个源码变异，`rewrite-ac` 通过 29 个证明根并拒绝 3 个源码变异。收据覆盖根模式缓存和交换结合匹配的对应分支，完整搜索语义与策略证明另行跟踪。

慢测期间 CAS 主线经 PR #72 前进到 `29226d1`。该合并树与加速线受检提交 `746f8bf` 相同。重写的后继候选接入新检查工具，沿用[两项合并条件](2026-11-02-parallel-merge-conditions.md#两项合并条件)。除两个重写目标外，`result-states` 的实际编译清单也包含这次改动的 `BigInt`、`Rational` 模型。三个受影响目标合计 97 个证明根、40 个变异。检查工具自己的 175 项具名回归可从提交前工作区测试的实际测试程序与输出逐项核对。

## 类型化表

树 `ab3ef423` 通过 21 项受影响的 Rust 测试。随后对标量多项式求值及 Sturm 符号变化的循环作提取兼容修复。树 `a075e3dd` 通过 3 个 Sturm 原生用例。原 12 个集合值入口使用原计费切点，无新增排除，Charon 与 Aeneas 均通过，翻译空洞为零。生成的类型、函数及数组复制证明模块通过 Lean 构建。手写集合值证明在表载荷复制处分派到了列构造器，原 41 个根的整体审计由这处错误阻断。外部声明的分类、提供者与各证明根所达的依赖另行审查。

树 `32f568ec` 的集合成本诊断保留原 29 个根。存储长度、数组成本、列成本分步、数值单元成本和列头算术五个模块已编译，6 个原登记根已审计。标量存储提供者与列模式成本两个模块仍须修复。公开命令与真实终端在相同表候选的值与成本检查通过后复验。

位图在树 `e6250ea3` 上使用两个实际 Rust 入口，覆盖构造校验和行位置查找。4 项原生测试包括全部 512 个九行掩码的 4,608 个行位置。3 个 Lean 源码定理分别证明按低位优先读取、字节越界失败与独立解码器的一致性，逐根审计只见三个标准公理。将 Rust 位序反转后的生成代码仍可编译，但证明在内核给出的 `missing_at_bit` 声明范围内留下未解目标。原始错误日志另含同一声明内三个简化提示。此次定向结果为 `SCOPED_PACKED_BITS_VERIFIED`。完整行索引与表成本证明继续跟踪。

## 浮点矩阵

树 `f27b5b0e` 对复 SVD 参考测试中的四处整数常量显式指定大整数类型。生产数值代码同 `9c7cd77f`。ARM debug 和 ARM release 各通过 27 项，覆盖修复后的主矩阵对数、复 LU、复 QR、复 SVD 及其派生入口。Rosetta x86-64/FMA 构建期间，进程监督器读取 Darwin 进程身份遇到权限错误并中断。本次保存了两个 ARM 配置的测试与快照，跨配置比对及后续数学检查等待 x86 构建续跑。

## 指数函数的缩放

树 `d404542e` 的两个真实 Rust 测试通过，分别核对移位舍入与跨正规数边界的缩放。两处实际源码变异分别把半数一律向上舍入、把移位数 53 的结果一律置零，均由指定的库测试拒绝。完整数学模块只编译一次，8 条关于尾数、最近偶数及缩放误差的声明全部通过内核与逐根公理审计。先前对同一生产代码中的 `round_shift` 与 `scale_power_of_two` 已完成无切点提取，两个生成定义均通过内核检查。将真实函数的执行连接到数学舍入结论，以及完整指数函数的误差界，仍待源码精化。

## 原始收据

以下路径相对项目组的 `artifacts/casxi-cas/`。重写完整门的原始慢测摘要 SHA-256 为 `2000f6bd64c2d2cc6d0c9d0f6a7e28acea11efe197a200a574ffd5b2f2b1a599`，正式收据为 `c4a3568f83053d9225e959085e6eb44e709a1c788b23defe29e0a9fdbb8814cf`。

| 记录 | SHA-256 |
| --- | --- |
| `scratch/rewrite-reviewed-full-20261102/receipt.json` | `ada9d5c41f21f766b4f60fdf3c4beaeb2973ba4ae265d6efe29feab4ed9f92ca` |
| `scratch/foundation-after-2180-20261102/t06-native-next/receipt.json` | `13469eac878d76eb7e7d9d4f3f244c879eca8de7cbbda90c71054045ee1b1c2d` |
| `scratch/foundation-after-2445-20261103/sturm-values-41/receipt.json` | `41313be2d95ab27cdd6595cf17832131d97784314775e80c613554e62f88b10e` |
| `scratch/foundation-after-2445-20261103/typed-cost-29/receipt.json` | `7b885cde62f7ac41c75de43ba12ebd2562340fa5e776b9c82aae6919900d1344` |
| `scratch/foundation-after-2445-20261103/packed-bits-verdict/receipt.json` | `c59e618fa96c325fbbe7314c2f543f8b70149ec48dd462ad9d4a34b5cff146e1` |
| `scratch/foundation-after-2445-20261103/matrix-successor/matrix-successor/receipt.json` | `55c47aa62a28905a6cc4a7310628caa6a0327bab04eda2a8de8dee82446df261` |
| `scratch/foundation-after-2445-20261103/exp-recovery/receipt.json` | `08753c8b404c2ecddb6331bccb7b1a853536b43918d84d330b77aa2d6be5ce15` |

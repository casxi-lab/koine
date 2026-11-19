# 2026-10-09：单变量精确因式分解验收

- 日期/时区：2026-10-09（America/Los_Angeles）。
- Task：`cas/M06/T00`–`cas/M06/T03`；定义见 [CAS 计划](../../../plans/archive/cas.md)，当前状态见 [CAS 项目](../../archive/cas.md)。
- 实现：`feat/polynomial-factorization` / `3a29984e912f975cd83bb5da77a83f72aa5d6a45`，父提交为 v0.2 主机验收版本 `e6a9d347f7713549b510d9a50350219061d53a13`。
- 结论：cas/M06 与四个任务 COMPLETE / PASS，仅本地主机范围；v0.3 的 M07 实根与 M08 方程尚未执行，包版本仍为 0.2.0，未对外发布。

## 数学与实现范围

`Polynomial::square_free` 返回按重数分组的平方自由分解；`Polynomial::factor` 返回 Q[x] 的完整首一不可约因子表。两个结果类型分开，均拥有有理系数、因子及正整数重数，提供只读访问与受检 `recompose`。常数（含零）用原系数和空因子表表示，不由零的空表推断根集。因式分解沿用有理系数单变量多项式输入域，不接受符号系数或带原分母禁用点的分式。

实现先用精确导数/GCD 提取重复因子，再作本原整数化、良素数搜索、Berlekamp 零空间分解、线性多因子 Hensel 提升及精确子集重组。最多比较三个良约化以减少模因子数，若某次约化不可约则直接返回。提升模数超过保守因子系数界两倍后进行中心重构；按子集大小递增并做整数整除检验，只有完整搜索完成才返回不可约结果。技术文档保留系数界与重组完整性的理由，不以乘回原式单独宣称不可约。

路径参考了 [FLINT 因式分解文档](https://flintlib.org/doc/fmpz_poly_factor.html) 与 [SymPy 算法源码](https://github.com/sympy/sympy/blob/sympy-1.14.0/sympy/polys/factortools.py)，生产算法为本仓受检 Rust 实现，没有运行外部 CAS 或使用浮点近似。Cargo.lock 和所有数值依赖保持不变。

## 入口、环境与资源

新增一次性命令与 REPL 命令 `factor`、`squarefree`，均支持尾部 `--var NAME`。环境保存有类型的分解结果，复用时直接编码为受检乘积，保留单位、因子和重数；不重解析显示字符串。版本、立即赋值、取消和失败原子性沿用原环境契约。

| 请求 | 实测结果 |
| --- | --- |
| `factor x^4-1` | `(x - 1)*(x + 1)*(x^2 + 1)` |
| `factor (2*x+1)*(3*x-2)*(x^2+1)` | `6*(x - 2/3)*(x + 1/2)*(x^2 + 1)` |
| `squarefree (x-1)^2*(x+1)^2` | `(x^2 - 1)^2`，该因子并非不可约 |
| `factor x^4+1`、`factor x^4-10*x^2+1` | 分别保留高次不可约因子 |
| 存入分解，再 `:get`、`expand` | 保留类型化分解并可重新展开 |
| 对已赋值名字执行 `factor x/x` | 明确拒绝，原绑定/版本保持，会话继续 |
| 对带原定义域禁用点的已存分式执行 `factor` | 拒绝非多项式路径，后续分式求值仍可用 |

各阶段共享请求 Context；素数搜索、有限域消元、提升、重组及临时申请均计 work。新增 `max_factor_cells=65,536` 限制单个临时向量/矩阵的系数槽位；结果沿用节点、项数、位数、次数、重数与载荷限制。该额度不是总内存/RSS 上限。错误不返回部分分解；BigInt 原语、复制/格式化与分配器仍保留原有协作/OOM 限制。

真实 PTY 已验证分解、赋值、查询、展开、失败后旧值保留、平方自由命令和退出。记录为 `casxi-cas/artifacts/factorization-pty.json`；因为故意注入失败赋值，退出码 1 是预期结果。另有运行中取消测试及过期截止检查，没有宣称最坏停止延迟。

## 验证身份

完整入口为 `python3 scripts/validate.py --with-factor-reference`；以下路径相对 `casxi-cas`。

| 项目 | 身份/结果 |
| --- | --- |
| 源码 | 83 个文件，验证期间未变化，提交后逐文件哈希匹配，CAS 工作区干净 |
| 收据 | `artifacts/validation/20261009T192709.002916Z/summary.json` |
| 收据 SHA256 | `fabf0bf447cc0254afda347d05c43fbc90fdc0a99c7523bed382047d07edda14` |
| 主机 | arm64 macOS 26.5.2，Rust/Cargo 1.99.0；未重新读取 CPU/频率/温度 |
| 完整入口 | 20 个步骤全部 PASS；Rustfmt、默认/all-features Clippy、夹具、测试、基线及参考 CAS |
| debug / release | 各 8 项单元、71 项集成、5 项 doctest，共各 84 项 PASS |
| Python | 原 11 项工具测试及全部夹具生成一致性检查 PASS |
| 独立构造 | 320 组 Fraction 乘积；一次因子、Eisenstein 与圆分不可约因子、有理系数、重数与平方自由分组；Rust 参考语料额度为 5,000,000 work |
| 有限域 | F2/F3/F5 上 1–4 次所有平方自由首一多项式，独立穷举试除验证因子不可约与乘积；另测接近 u32 上界的素数 |
| 参考 CAS | SymPy 1.14.0，强制 Python 数值后端；320 组夹具的两种分解一致；debug/release 各 172 输入 × 2 命令 = 344 次真实 CLI 对照，均无资源拒绝 |
| 参考收据 | `artifacts/factor-reference-debug.json`、`artifacts/factor-reference-release.json`，包含各观察、源码/二进制哈希与参考版本 |
| 边界 | 代表输入的所有不足 work 额度拒绝、恰好额度成功、scratch 槽位精确边界、更严接收限制、取消/截止、错误后环境不变 PASS |
| 交付核对 | `artifacts/factorization-delivery-checks.json`；43 个本地链接、2 个锚点、日志/二进制哈希与提交后源码身份 PASS |
| 协调核对 | `artifacts/factorization-coordination-checks.json`；新计划、状态、依赖和文档核对 |

SymPy 与 mpmath 仅装在该组件忽略的 `.venv`，固定版本由 `scripts/factor-reference-requirements.txt` 定义；普通验证无需第三方 Python 库。开发首次编译发现一处方法名拼写与测试导入问题，修复后编译通过；首轮数学算例、独立参考和最终完整验证均通过。

## 性能与接续边界

新增 16 组主机基线：一次因子、重因子、Eisenstein 不可约、多项式非首一乘积，参数规模 2/4/6/8，每例 100 次计时样本。请求额度统一为 5,000,000 work，包含解析、展开、分解、格式化、答案比较和销毁；公共默认额度仍为 100,000。最大参数下四类 work 分别为 14,762 / 1,364 / 10,146 / 23,871，对应中位耗时约 0.169 / 0.062 / 0.074 / 0.372 ms，精确分位数见原始日志。

这些是新负载的起点，不是加速、峰值内存或硬尾延迟保证；原 M02 冻结门仍绑定旧二进制。经典子集重组可能指数级增长，二次 Hensel、格重组和规模分派可在画像后分别比较；汇编继续按 [协同设计](../../../../docs/architecture/cas-system-codesign.md) 的完整负载与设备门验收。

本次只推进 CAS 和对应协调记录，未修改内核、访问硬件、创建远程、推送、添加 submodule 或同步 Linear。协调仓库并行存在独立 System 提交，已保留。下一项为 cas/M07/T00 的精确实根表示与根数契约，之后接续隔离/细化及 M08 方程；M06 通过不表示 v0.3、完整 CAS 或设备路径交付。

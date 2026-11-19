# 2026-10-09：v0.5 进阶规划与单变量微积分验收

- 日期/时区：2026-10-09（America/Los_Angeles）；原始收据使用 UTC，目录日期为 2026-10-10。
- 范围：登记 v0.5 的 cas/M14–M27，并完成 cas/M14/T00–T03；计划与覆盖映射见 [CAS 计划](../../../plans/archive/cas.md) 和 [参考研究](../../../docs/research/cas-advanced-functions.md)。
- 实现 checkout：`casxi-cas/artifacts/worktrees/exact-matrices`；从已验收 v0.4 的 `69d7146` 新建 `feat/algebra-advancement`，原矩阵分支保留。
- 功能提交：`9e9b161dcedac25a46da5b17b85a0b6439c5fb2d`；当前包仍是 0.4.0，v0.5 总体验收尚未完成。

## 版本决定与本批交付

用户将 v0.5 定为完善 v0.1–v0.3 的进阶能力版本；v0.6 / v0.7 用于新增能力域。此前矩阵专项 v0.5 候选由该安排替代。新登记的 14 个里程碑/41 个任务覆盖精确数域、函数/假设、多元代数、求解、微积分、数论及交互，不把未实现项挪到后续版本。仅 M14 在本批完成，M15–M27 仍 PLANNED / NOT RUN。

首批提供三个公开库方法及对应环境/CLI/REPL：

| 功能 | 行为 |
| --- | --- |
| `Polynomial::integral` / integrate | 返回常数项为零的有理系数多项式原函数；`3*x^2+2*x+1` 得 `x^3+x^2+x` |
| `Polynomial::definite_integral` / defint | 有限有理端点上的有向精确定积分；`x^2` 从 1 到 0 为 `-1/3` |
| `RationalFunction::derivative` / rat-diff | 商法则后规范化，保留全部原条件；`(x^2-1)/(x-1)` 的导数为 1，仍排除 x=1 |

不向原函数隐式加入符号 C；通解族留在后续函数/微积分结果模型中。相同端点及零多项式仍检查原始输入和中间额度。原始有理端点在约分前检查位数/零分母，接收请求重验被约掉的域条件；输入、结果快照及失败赋值保持原子性。旧 diff 仍是多项式入口。

## 参考与独立验证

参考了 FLINT 的多项式/代数数/Arb 文档及 SymPy 的多项式、假设、集合求解/ODE 和 SciPy 数值误差接口。具体来源及读取版本见参考研究。原函数零常数约定参考 FLINT；实现仍是本项目稀疏 Rust 多项式和受检精确算术，没有新增运行时依赖或照搬上游 C 对象模型。

`scripts/generate_calculus_cases.py` 以种子 `0xCA5_1400` 构造 128 个已知原函数，再用精确五点 Newton–Cotes 求积独立检查定积分；另有 64 个部分分式/可去点构造在五个点上的 320 条导数/域答案。所有数值由标准库 Fraction 生成；另覆盖不可约二次分母、非首一分母、稀疏高次和次数溢出。

新测试验证所有选定不足 work 额度和恰好足够额度、更严位数/次数/项数/总系数/条件限制、原始有理端点、运行中取消、截止、输入不变、陈旧请求、赋值回滚及类型保持。独立答案之外才做导数/积分等内部恒等式复核。

| 验证 | 结果与范围 |
| --- | --- |
| `python3 scripts/validate.py --functional-only` | PASS，21 步，未执行计时基准 |
| 格式/Clippy | PASS，普通与 all-features 静态目标 |
| Rust debug / release | PASS，各 149 项，含 9 项新增数学/接口测试及旧矩阵回归 |
| Python | PASS，34 项原工具测试；新增生成器确定性检查通过 |
| 真实 POSIX PTY | PASS，debug/release 各 34 条命令；旧矩阵会话后继续积分/求导、域错误和回滚 |
| 源身份 | 验证期间 135 文件不变；提交前暂存区及提交后 git 对象逐文件匹配同一收据 |
| 文档与计划 | 本地链接检查及协调文档检查通过；独立 CAS 编号/依赖审计见原始产物 |

## 固定证据

以下路径均相对于本次功能 checkout。

| 证据 | 路径或 SHA-256 |
| --- | --- |
| 主收据 | `artifacts/validation/20261010T002908.122958Z/summary.json` |
| 主收据摘要 | `cb7f9af8bd0afab8f0c0253423c0edb91fc9a4c1e51c5587bb946f55b912192d` |
| 135 文件清单摘要 | `cf089036d14ef66ec68eb1d0ad77d61ebd624bf906b25cb9b679a8cb67024d44` |
| 多项式夹具 | `fixtures/calculus_polynomial.tsv`；`1d3e14dfab29a6a35c0526796a6532cfb6326b8fc11053c1560c3b26522357b7` |
| 分式夹具 | `fixtures/calculus_rational.tsv`；`7355e65c305289f9d7710c0d01f62b6c36aab8e9fbcabd06fed15b9d5efed6ed` |
| 生成器 | `scripts/generate_calculus_cases.py`；`a6240370b3c83da90fe90faf7ec0260abf9713d140f84274db7cb192769ca376` |
| Debug PTY JSON | 主收据同目录 `matrix-pty-debug.json`；`04b124286d4f47387937763b92edf15c8f0d2fe1e5126d999e21490c7e21a33d` |
| Release PTY JSON | 主收据同目录 `matrix-pty-release.json`；`7cfa8bede9ec4aeba7ec81c0265825a5dfc73d734e8093653c3eb80198082595` |
| 提交对象对应 | `artifacts/calculus-commit-check.json`；135/135 文件匹配 |
| 计划审计 | `artifacts/v05-plan-audit.json`；项目内编号唯一、依赖已定义且无环 |

测试在提交前 dirty 工作树执行，收据如实保存旧 HEAD 和修改列表；提交后只做对象摘要核对，不宣称所有测试在提交后重跑。工具链/平台详情由主收据固定。

## 初次测试问题与剩余范围

初次测试程序错误地比较了零分母的原始 BigRational，触发其库内除零；另一个测试将恰好足够的 6 个系数额度误判为不足。分别改为按已知错误种类比较、使用不足的 5 个额度后通过，原记录保留于 `artifacts/calculus-initial-tests.log`。生产算法不需要对应绕过或特殊处理。

本次只完成 M14。一般函数积分、有理函数积分、不等式、代数数运算、复根、多元代数、函数假设、高精度数值和其他进阶工作继续按 M15–M27 验收。没有声称 0.5.0 已发布、上游源码审计或参考 CAS 新运行结果，也没有性能候选采用、系统/硬件验收或外部同步。性能主线可在该固定功能提交上建立新基线；448 条正确性记录不代表完整性能分布。

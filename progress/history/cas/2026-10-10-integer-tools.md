# 2026-10-10：整数数论与组合工具

## 范围与状态

功能提交 `3d7ab2c7ed2bbb61f8b8cae3512580bc80ba3697`；cas/M24/T00–T02 COMPLETE / PASS。M25 开始，M26–M27 保持 PLANNED / NOT RUN；包版本仍为 0.4.0。仅本地主机功能验收，没有性能计时、main 合并、远程发布或 Linear 写入。

新增整数 GCD/LCM/Bezout、正模数下的模幂与可选逆、非互素 CRT。统一非负 gcd/lcm、零值、规范剩余类和模一零环约定；负指数必须有逆，不相容 CRT 保留独立状态。模乘在完整乘积可能超出位宽时使用有界加倍，避免建立超大临时数。

素性使用前十二个素数作固定强 Miller–Rabin 基底；小因子或测试见证证明合数，通过且严格小于 `318665857834031151167461` 才标为已证明素数。达到或超过此界限只标 probable prime；固定基底不带随机独立测试的概率承诺。该界限本身是能通过全部基底的合数，已作为对抗测试。没有密码学或恒定时间声明。

整数分解保存符号单位、排序后的已证明素因子/指数，以及单列的未完成合数或 probable-prime 余因子。试除与固定种子 Pollard rho 有方法停止上限，每个结果精确重组核对；方法上限与请求资源/取消/截止分开，后者仍返回错误，不降格为部分成功。零无有限素因子分解，正负单位为空完整分解。未实现任意大整数的素性证明证书。

阶乘、二项式和下降排列均要求非负整数；空乘积为一，k>n 为零。大输出采用已证明的位数下界提前拒绝，二项式先精确消因子再相乘。所有算法复用同一 Context，保留保守中间位数限制。Rust/CLI/环境/REPL 贯通，聚合成员直接返回拥有式值；旧值复制、严格接收限制、失败/陈旧请求/取消回滚均验收。一般用户函数内调用仍由 M26 联合验收。

## 验证

独立 Python `math` 与内置 `pow` 验证整数算术、逆、排列组合；穷举非互素 CRT；固定种子随机大整数与 SymPy 1.14.0 独立素性/因子对照。Rust 另用 Pascal 递推、下降乘积、穷举剩余类、Bezout 恒等式与精确重组，不以实现输出反推期望。测试包含 W/W−1、接收位宽、超大输出提前失败、预取消、运行中取消及截止。真实 PTY 曾发现无参数 CRT 被当作符号，修复后完整冻结验收通过。

| 项目 | 结果 |
| --- | --- |
| 冻结入口 | `python3 scripts/validate.py --functional-only --with-integer-reference --with-analysis-reference`，32 步 PASS |
| Rust / Python | debug/release 各 265 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 268 条连续命令 PASS |
| 参考执行 | 每个构建各 994 项整数、254 项符号分析请求 PASS |
| 文档链接 | 27 文件、107 个本地链接 PASS |
| 主收据 | `artifacts/validation/20261010T081938.456779Z/summary.json` |
| 收据 SHA-256 | `4c8f84acf55a7edb8a05fb110a1a190a46666fd6cfde8283f49578b279001b59` |
| 242 文件清单 SHA-256 | `793d541323d9cfa67438a864c81161cde7433f390401811eefb2855f8e2a4bd1` |
| 提交核对 | `artifacts/integer-commit-check.json`，暂存与提交对象 242/242 匹配 |

接口比较参考 [GMP 整数数论](https://gmplib.org/manual/Number-Theoretic-Functions)；确定性界限依据 [Sorenson–Webster 定理 1.1](https://arxiv.org/abs/1509.00864)。实现没有复用 GMP 的素性算法，生产依赖未增加。下一项推进限定微分方程方法、初值、平衡/奇异解、未求值积分和独立代回。

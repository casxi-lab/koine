# 2026-10-09：多元多项式与保域有理函数

## 范围与状态

功能提交 `5153ed404b8b4380767dcf5bfd08c985af6e519f`；cas/M19/T00–T02 COMPLETE / PASS。M20 开始，M21–M27 仍 PLANNED / NOT RUN。包保持 0.4.0，v0.5 尚未整体验收；本次未执行性能计时、采用候选、合入 main、远程发布或 Linear 同步。

显式 PolynomialRing 保存 Q、变量顺序和 lex/grlex/grevlex 单项式序；不同域拒绝隐式混合。规范稀疏多项式支持展开、偏导、零常数偏积分、精确求值和同时代入。多除数按输入顺序返回拥有式商列表与余数；该顺序除法不宣称 Groebner 基。

完整 Q 分解使用坐标次数界内的混合进制 Kronecker 编码、完整单变量分解、穷尽子乘积重组及精确除法确认；所有候选穷尽后才能判为不可约。首一因子、重数与有理单位独立保存，GCD 首一化。编码次数与组合搜索可能远大于原输入，预算不足返回错误，不以部分分解替代完整结果。

多元有理函数约分但保留原非零条件；求导、零乘积、零次幂与同时代入不丢失原域。所有替换式自身的定义域均保留。Rust、环境、CLI 和 REPL 接通五类值，域生成元局部遮蔽绑定。共享单请求额度覆盖解析、输入/中间存储、算法和提交，取消或失败保持已有环境值。

## 验证

独立 Python Fraction 字典运算生成 96 组三变量展开、偏导、积分、点值和交换代入答案，以及 24 组已知不可约因子与重数；三个单项式序均测试。固定样例覆盖顺序除法差异、互素和重复因子、空变量域、空除数列表、保域约分及不可用代入。资源检查覆盖接收时增长限制、原始有理数合法性、运行中取消、截止与原子回滚。

实际参考使用本 checkout 的独立 `.venv`，锁定 SymPy 1.14.0 / mpmath 1.3.0、Python ground types。debug/release 各 495 次真实 CLI 请求，对照展开、偏导、积分、同时代入、各序分解和顺序商余；全部请求成功，不把超限当作匹配。参考接口见 [SymPy 多项式](https://docs.sympy.org/latest/modules/polys/reference.html)、[FLINT 多元排序](https://flintlib.org/doc/mpoly.html)；运行时没有外部 CAS 依赖。

| 项目 | 结果 |
| --- | --- |
| 冻结功能入口 | `python3 scripts/validate.py --functional-only --with-multivariate-reference`，28 步 PASS |
| Rust / Python | debug/release 各 199 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 144 条连续命令 PASS |
| 独立参考执行 | debug/release 各 495 项 SymPy 对照 PASS |
| 主收据 | `artifacts/validation/20261010T044658.727214Z/summary.json` |
| 收据 SHA-256 | `fc00dc6f244c123f24edaa0813a5f96beafacd70605eb362f6b316b9c2f72036` |
| 191 文件清单 SHA-256 | `0972784f718f80c68d7cd750dfe31984a3ee0a8473904e202dd70a43c606c261` |
| 提交核对 | `artifacts/multivariate-commit-check.json`，暂存与提交对象 191/191 匹配 |

最终验收期间源码未变化；格式、默认/全部 features Clippy、全体 debug/release 回归、真实 PTY 和参考执行全部通过。结果仅为主机功能验收，不推导性能收益、硬资源上界或平台/设备验收。

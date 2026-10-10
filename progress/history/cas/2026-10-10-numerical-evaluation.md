# 2026-10-10：可控精度数值求值与证明包络

## 范围与状态

功能提交 `873d1d9219d520aaf486af59fa15c1b2b336c75d`；cas/M22/T00–T02 COMPLETE / PASS。M23 开始，M24–M27 保持 PLANNED / NOT RUN；包版本仍为 0.4.0。功能 checkout 沿用迁移后的 `projects/calculator/worktrees/casxi-cas/exact-matrices`。仅本地主机功能验收，没有性能计时、优化采用、main 合并、远程发布或 Linear 写入。

近似值是显式类型，目标有效位数、工作精度、误差目标、舍入与正确舍入证书分开。实区间和复矩形按有理端点向外舍入，五种二进制舍入模式覆盖符号与中点；精确 f64 转换只保存已有 binary64 值。精确有理数/实复代数数和函数可显式数值化，输入不确定性、原定义域、假设快照和主值分支均保留；增加保护位不重置请求预算。

初等核使用有证明的级数余项、实根整数格点包络、主值幅角与区间传播，不用两个近似结果的差代替误差证明。自适应保护位有明确上限，收敛、精度不足、域未判定、迭代上限与无括根分别返回状态。资源、取消和截止仍是错误。近似结果被继续使用时保留整个包络，不能隐式冒充精确标量。

数值求根先证明整个闭区间内定义、连续和实值，以及端点零值或异号；二分区间证明至少一个根，不证明唯一性或全部根。有限区间求积先证明连续域，使用七次 Taylor 积分及八阶导数余项包络，其他连续族采用区间值乘宽度；不宣称瑕积分。方向、停止准则、原始测量不确定性和中途状态均保留。四类拥有式数值结果贯通 Rust、环境、CLI 和 REPL，失败赋值不改变旧值或版本。

## 验证

独立 Fraction 格点枚举覆盖五种舍入；768 位 mpmath 1.3.0 对照实复初等函数、主值切口、大参数约化、严重消减、根与积分。存储不确定矩形另以独立网格样本核对包含关系。参考数值是交叉核对，区间证明来自实现的数学误差界。测试包括非二进制有理端点/中点的精确根、未能判断的函数恒等式符号、严格误差目标与正确舍入分离、接收限制、work 的 W/W−1 边界、运行中取消、截止和原子回滚。

| 项目 | 结果 |
| --- | --- |
| 冻结入口 | `python3 scripts/validate.py --functional-only --with-numerical-reference --with-function-reference --with-advanced-equation-reference`，34 步 PASS |
| Rust / Python | debug/release 各 241 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 221 条连续命令 PASS |
| 参考执行 | 每个构建各 399 项数值、272 项函数、211 项进阶方程请求 PASS |
| 文档链接 | 25 文件、103 个本地链接 PASS |
| 主收据 | `artifacts/validation/20261010T070022.721774Z/summary.json` |
| 收据 SHA-256 | `4a4f4bf117be362817b1ad8f89043f23520b4bcc64f5a82a47c2eec6b4993b53` |
| 223 文件清单 SHA-256 | `a24b334ee8c3d1c505e3518902aed396a6f9550658c588b8cd0f9fa65e97426e` |
| 提交核对 | `artifacts/numerical-commit-check.json`，暂存与提交对象 223/223 匹配 |

参考接口约定见 [Arb 实球](https://arblib.org/arb.html)、[Arb 复球](https://arblib.org/acb.html) 和 [mpmath 精度](https://mpmath.org/doc/current/basics.html)。生产依赖未增加。区间相关性与切口可导致包络无法收紧；目标位数不单独保证误差，数值方法成功也不构成符号恒等或全部根证明。下一项推进有理函数/限定初等积分、单侧极限、Taylor/Laurent 级数和明确收敛边界的定积分。

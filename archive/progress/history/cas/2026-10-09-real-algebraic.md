# 2026-10-09：精确实代数数标量

## 范围与状态

功能提交 `0f42236288b485affa97650bd4c0d5b0eed707ba`；cas/M17/T00–T02 COMPLETE / PASS。功能 checkout 与性能主线独立；未执行计时基准或采用性能候选。当前包仍为 0.4.0，M18 已开始，M19–M27 尚未验收；main 仍是此前批准的 M14 基线。

`RealAlgebraic` 将最小多项式和精确根选择作为可复用标量，规范嵌入有理数并去除根的发生重数。四则、数学比较、正负整数幂、实 n 次根及精确求值保持 exact；偶根只取非负实支，负数奇根保留负号，整数幂沿用 0^0=1。候选结式采用有证明次数界的 Newton 插值，完整 Q 分解后以精确区间唯一选根。最小多项式、源定义域排除和接收资源限制均保留。

Rust/环境/CLI/REPL 增加 alg、alg-root、radical、alg-compare、minpoly、alg-at。受限 root/radical 语法避免内部名称捕获；已保存代数标量可直接参与普通算术，并可进入区间端点和集合包含。根列表可选取为标量，refine 返回同值新证书，失败赋值与陈旧版本不提交。一般符号函数及复数没有在本次声称完成。

## 验证

固定种子 `0xCA5_1700` 以 Python Fraction 系数对独立计算 128 个 a+b*sqrt(p) 数域答案，并核对独立最小多项式与指定实根；另有跨二次数域、共轭选取、高次实根式、整数幂、代数点原排除、变量/证书变化、语法深度及名称隔离。资源测试覆盖分阶段不足 work 采样、恰好足够额度、次数/位数/存储接收限制、截止及运行中取消；不把这些测试解释为硬取消上界。

接口与算法参考 [SymPy 最小多项式/数域](https://docs.sympy.org/latest/modules/polys/numberfields.html) 与 [Sage 精确代数数](https://doc.sagemath.org/html/en/reference/number_fields/sage/rings/qqbar.html)。本次采用独立构造答案，网页资料不等于参考 CAS 执行；没有增加运行时依赖。

| 项目 | 结果 |
| --- | --- |
| 功能入口 | `python3 scripts/validate.py --functional-only`，24 步 PASS |
| Rust / Python | debug/release 各 173 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 85 条命令，连续算术、根复用、集合成员与失败恢复 PASS |
| 主收据 | `artifacts/validation/20261010T035148.594900Z/summary.json` |
| 收据 SHA-256 | `3802687d4921ab6e47468e51c2e357a370943cde2c98a24add629994e78a4749` |
| 164 文件清单 SHA-256 | `0d603d0ba1ab39954934eaf47f806c9fddb430d10aacf731048ac10fa1db0f60` |
| 提交核对 | `artifacts/real-algebraic-commit-check.json`，暂存与提交对象 164/164 匹配 |

验证在提交前冻结工作树执行，提交后核对对象身份。后续复数、扩域及 v0.5 整体验收仍独立；无设备、硬资源、并行或性能收益结论。

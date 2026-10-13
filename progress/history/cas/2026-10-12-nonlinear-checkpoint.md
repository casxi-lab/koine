# 2026-10-12 非线性模型、求根、拟合与优化检查点

本记录保存 cas/F32–F36 的主机功能检查点。用户已授权推进 F32–F40；F37–F39 和 F40 综合验收继续进行，本记录不关闭整个 0.4 功能批次，也不构成候选或正式发布。

## 固定身份

- 实现工作树 `projects/calculator/worktrees/casxi-cas/nonlinear-modeling`，分支 `feat/nonlinear-modeling`。
- 基线 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9`；本地实现提交 `753b992fd0f90f9e14ac31c9ed8b559e86b76f24`。
- 开发包 `0.4.0-dev.1`。未推送、合并、发布或写入 Linear。
- 收据 `artifacts/validation/20261012T161935.217520Z/summary.json`；SHA-256 `5876e81c56f5671eff5d4d5d411d15dec8a0e2feb5bc2f26604bf48dfb873268`。
- 源码清单 SHA-256 `f4b7f331e9d4e4d5313358b136d5ee258ccc52cdd6dc17a9495f2b8c7b5e98d1`；480 文件的暂存集合与每个 blob 已逐项匹配收据，细节在同目录 `commit-binding.json`。

## 检查点范围

| 目标 | 当前实现与证据边界 |
| --- | --- |
| cas/F32 | 拥有式实标量/向量模型、变量/参数顺序、梯度/Jacobian/Hessian/方向导数/div/curl、点/盒求值与保守稀疏 Jacobian；保留原域、参数快照及共享 Context |
| cas/F33 | 阻尼 Newton、回溯及 LM 后备，原残差/步长/秩/精度分开；候选点不声称存在性或唯一性 |
| cas/F34 | 区间残差排除、Krawczyk/收缩与精确点见证；可重放覆盖树、未知区域、证据合并去重；搜索终止不自动成为完整枚举 |
| cas/F35 | 非负权重含零权、二分之一加权残差平方目标、QR 增广 LM、局部秩/不可辨识方向、原残差与拥有式预测；不提供未经支持的唯一性或统计置信声明 |
| cas/F36 | BFGS 与投影梯度盒约束、曲率重置/可行性/活动集/原目标复算；驻点候选不称为已验证极小值、全局最优或无界证明 |

组件技术约定在 `docs/models.md`、`docs/nonlinear.md`、`docs/root-boxes.md`、`docs/fitting-optimization.md`。上述功能后续随 IVP、敏感度和动态拟合组合再次验收；不把本检查点等同于 F40。

## 已运行验证

复现命令：`.venv/bin/python scripts/validate.py --functional-only --with-all-references --correctness-timeout-seconds 1800`。

- 77 步 PASS，`source_unchanged=true`。
- debug/release 各 431 项 Rust 测试（含 doctest）与 443 条真实主机 PTY 命令通过。
- 22 组参考在两种构建全部通过，包括 F00–F31 旧能力，以及新增非线性、根盒与拟合参考。新增参考各构建分别记录 32、64、55 条观察，包含实际命令、输出、独立答案、工具及二进制/源码哈希。
- 独立参考固定 SymPy 1.14.0、mpmath 1.3.0、python-flint 0.9.0、NumPy 2.5.4、SciPy 1.17.0；全部使用 CAS 工作树自己的 `.venv`，Rust 运行时未加入这些依赖。
- 格式、默认/全特性 Clippy、夹具、Python 检查与本地文档链接通过。
- 本轮不运行性能计时基准；资源画像和性能移交仍由 F40 与独立 P 主线按各自范围处理。

## 后续边界

继续 F37 的 Dormand–Prince 5(4)、匹配稠密输出和连续事件；F38 后向 Euler/BDF2 与显式稠密/稀疏后端；F39 正则平衡敏感度、前向敏感度及动态拟合。F40 仍需核对逐方法契约、组合/失败路径、资源移交、最终源码/工具/二进制绑定与版本资格。System/EL0、GUI、设备、并行和性能采用均不包含在本检查点。

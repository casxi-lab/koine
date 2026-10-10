# 2026-10-09：本地 main 合并与单变量代数进阶

## 已批准的合并

用户批准合并并继续推进至 cas/M27。本地 `casxi-cas/main` 从 `455ee2372d04468bd258598b5bdbe5f72492f0de` 快进至 `9e9b161dcedac25a46da5b17b85a0b6439c5fb2d`；合并前证明祖先关系、main 未被 checkout 占用、功能工作树干净，逐文件核对 M14 收据的 135 个源码对象。`casxi-build/main` 从 `884b5bb0bd9496d06e2fcfddee58c0d47be7994c` 快进至对应已批准记录 `8e12d9ad8c5b4c7bd0883bcf2b57f43123a958ae`。当时协调分支上的后续 System 提交 `259811a` 未包含在此次 main 更新内。

合并使用已验证祖先关系及旧对象比较的引用更新；现有功能、性能、System 和协调 checkout 不切换，实验分支保留，无远程发布。原始记录在功能 checkout 的 `artifacts/main-merge.json`。随后继续在 `feat/algebra-advancement` 开发，包版本待 M27 总验收后提升。

## M15 的实现范围

扩展 GCD 返回具名 Bezout 系数与首一 GCD；结式采用 Sylvester 符号约定，判别式区分零/常数、一次和高次。部分分式在 Q 上使用首一不可约分母及幂，保留多项式部分、规范分子和完整原排除条件。多项式/有理函数复合按一次替换处理，Rust API 可跨变量命名；同步代入重验包括未用绑定在内的全部输入，替换式与外层原定义域均保留。

CLI/REPL 增加 gcdex、resultant、discriminant、apart、compose、rat-compose；Bezout/部分分式为拥有式环境值。部分分式可继续用于有理表达式并保留定义域；Bezout 不隐式作为标量。接收资源限制、版本、取消与失败赋值回滚沿用同一 Context 和提交边界。

## 验证方法

生成器种子 `0xCA5_1500`，标准库 Fraction 独立构造 99 组 Sylvester 行列式/判别式答案；64 组部分分式直接由一次、不可约二次/三次分母幂和分子构造，并额外加入 x=11 的可去点。验收比较具体分母、幂、分子及多项式部分，重组只作为附加检查。Bezout 用超过恒等式次数的有理点与已知公共因子核对。

测试覆盖跨变量及同时代入、替换导致恒等零除数、两侧排除点、每个不足 work 额度及恰好足够额度、取消/截止、输入不变、接收限制、会话陈旧版本及失败回滚。完整结果与固定提交见下表。

接口参考 [SymPy 多项式文档](https://docs.sympy.org/latest/modules/polys/reference.html)；本次成功读取文档，FLINT 页面读取失败不作为新增审计证据。未引入运行时 CAS 依赖，未执行新的计时或采用性能候选。

## 迁移后续作

本次迁移按 registry.json 将功能 checkout 转入 `~/Documents/Repository/projects/calculator/worktrees/casxi-cas/exact-matrices`，协调仓库转入 `projects/calculator/repos/casxi-build`。核对物理挂载、登记卷 UUID、Git 双向 worktree 关系、分支及 HEAD 后，从撤销前的 22 文件备份逐文件核对 SHA-256 并恢复 M15 工作；性能分支与旧版本基线未变。此前暂停的验收未计作完成，本次在新路径重新运行功能验证。

## 固定验收结果

功能提交 `2552ad77802db3aaf6a5887179363ebca2ab78cf`，cas/M15/T00–T02 COMPLETE / PASS；CAS main 仍保留已批准的 M14 基线。包版本为 0.4.0，M16–M27 未完成。

| 项目 | 结果 |
| --- | --- |
| 功能验证 | `python3 scripts/validate.py --functional-only`，22 步 PASS，无计时基准 |
| Rust / Python | debug/release 各 155 项 Rust；34 项 Python 工具测试 |
| 真实终端 | debug/release 各 46 条命令 PASS，包含定义域错误与失败赋值恢复 |
| 主收据 | 功能 checkout 的 `artifacts/validation/20261010T031640.723625Z/summary.json` |
| 收据 SHA-256 | `a6fd9aa44b103a147d4b33596973312f03ee8a4d737a1d5d9bd58cebef9fe19c` |
| 144 文件清单 SHA-256 | `a101b3eb1b377be4a8bd6391e14001addf3d43c6203f90abd1fdee8edc20f278` |
| 提交对应 | `artifacts/advanced-algebra-commit-check.json`；暂存区与提交对象 144/144 文件匹配 |

验证在提交前工作树执行，提交后只核对对象身份。此前暂停导致的旧验收未完成状态保留，不计作本次 PASS；恢复后的全套独立通过。M16 的精确端点/集合及不等式接续，不将此记录作为后续里程碑验收。

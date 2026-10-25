# 固定 Python provider 源码自举

日期：2026-10-25（America/Los_Angeles；原始产物使用 UTC）。对应 `system/M07/T00`、`system/M14/T00`，均保持 IN PROGRESS / QUALIFIED。当前状态只维护在 [System 项目页](../../projects/system.md)。

这是生态审计／执行交接第七十批，从 [truststore 系统 CA 批次](2026-10-25-truststore-system-ca.md) 的 `a6ca6e70a41e6eb933561baeac742d933210e2cc` 继续。System 分支 `work/python-source-bootstrap`，提交 `711bfb3361368370b7e12db78b25d23f63684833` 已推送并精确回读，工作区干净。本批未合入 main。用户此前要求的 checkpoint 合并已由 [system PR #4](https://github.com/erthoaers/casxi-system/pull/4) 和 [build PR #50](https://github.com/erthoaers/casxi-build/pull/50) 完成，见 [集成记录](2026-10-25-runtime-checkpoint-integration.md)。

## 已实现与实际执行

新增离线执行 recipe `scripts/python_source_bootstrap.py`、隔离 worker、产物校验和回归；技术入口为 System `docs/python-source-bootstrap.md`。复用既有十三包 backend 契约中的精确 source archive、PyPI release metadata、配置及许可映射，不更改版本选择。

| 构建对象 | 固定版本 | 完整源档案常规成员 | wheel 中对应源码的 package 成员 |
| --- | --- | --- | --- |
| flit-core | 4.1.0 | 105 | 17 |
| packaging | 26.3 | 105 | 23 |
| pyproject-hooks | 1.3.3 | 63 | 5 |
| pyproject-metadata | 0.12.1 | 44 | 7 |
| build | 1.6.1 | 86 | 14 |

共绑定 403 个源档案成员，五个 wheel 的 66 个 package 成员与原源码逐字节对应。八项声明的 License-File 均检查目标 bytes；这不表示完整来源、分发许可或系统发行验收完成。

先只从 Flit 源码加载 in-tree backend，生成并校验种子 wheel；随后实际运行未经改写的 `bootstrap_install.py`，将其安装到本次私有目录并回读全部成员。安装后的 backend 对五个项目分别使用两份独立源码目录构建；两轮 wheel 完全相同，Flit 自身也复现种子 wheel。Flit 自身这一步显式选择已安装 backend 以检查自举固定点，与通常读取 `backend-path=['.']` 的 PEP 517 路径分开说明。

五个新构建 wheel 组成独立运行目录。新构建的 `build.ProjectBuilder` 使用新构建的 pyproject-hooks/Flit，实际调用 `get_requires_for_build_wheel` 和 `build_wheel` 两个子进程 hook，再构建 pyproject-metadata，产物与直接 backend 路径逐字节相同。总计生成十二次 wheel；未执行 editable、扩展编译或全部上游测试。

每个操作使用本仓 CPython 3.14.8 的 `-I -S -B`，私有 HOME/TMPDIR、空 PATH 和固定 `SOURCE_DATE_EPOCH=1704067200`。实际导入的 provider 路径及字节、宿主标准库模块和解释器摘要均记录并回读。审计 hook 拒绝网络及非具名子进程；它是固定可信源码的观察守卫，不是操作系统沙箱。宿主解释器、标准库、动态库和操作系统仍在信任边界内。

实际 backend 变异返回 `unbound-provider==1` 时，在写出 wheel 前因未绑定动态依赖拒绝；不自动下载或消费宿主包。十三项新回归还包括重算合法 RECORD 后的源码篡改、遗漏成员、许可缺失、metadata 版本/要求/重复身份、额外启动文件和平台标签。其余 33 项 backend 与 20 项 wheel checker 回归通过，共 66 项。

## 证据与失败保留

最终批次目录为 System `artifacts/python-source-bootstrap-batch/20261025T185704.010555Z/`。`validation.json` SHA-256 为 `8c4a5da5ebad92ce4ca4926a03ad5db8f4427cbb44c8826b408d57d5a7e972a6`；冻结 1,668 个源码输入，快照 SHA-256 `48f26d51e44c6f49d538f9691f795b4c5b160683212a2a10fca2f51d8cde8551`。全部命令、输出和输入回读保存在该目录。backend source、engine contract、文档链接及 whitespace 检查通过。

实际自举收据为 `artifacts/python-source-bootstrap/20261025T185705.242397Z/summary.json`，SHA-256 `84ec0c57e9f3160ea1f3fad21df0c7dcdf96f50112e72533c752cbec4d81267c`，状态 `PASS_HOST_SOURCE_BOOTSTRAP`。收据包含全部 source 成员、产物成员、解释器及实际导入摘要、各操作日志/终态和反例。`candidate-to-commit.json` 绑定验证快照与最终提交；`system-remote-readback.json` 保存精确远端 ref。

两个早期失败保留：`artifacts/python-source-bootstrap/20261025T185251.384473Z/` 因将旧配置/许可子清单误当完整 source 清单而拒绝；修正为从固定完整档案导出并复用原配置校验。`20261025T185345.640235Z/` 在首个 wheel 后遇执行器参数名冲突。`20261025T185357.032571Z/` 的试运行通过；补强产物/日志回读后完整重跑，最终统计只使用上面的冻结验证收据。

## 内核工具与形式化边界

本批仅新增宿主构建工具、测试及文档，无生产 Rust、证明或提取输入修改。相对 `a6ca6e7` 的正式影响检查返回 `METADATA_ONLY`，三个 required target 的受影响列表均为空。完整 required/feature 本次未执行，不继承旧收据为新提交的证明；既有完整门 REJECTED、OW 提取失败及 feature 旧 activate 登记问题保持原边界。

独立 higher-ranked 工具实验仍保留在 System `artifacts/higher-ranked-diagnosis/20261025T161900.916276Z/v15/checkpoint.json`，SHA-256 `41a5c9f93e96792741ce6137bcc3085a3b735a5f2135915ba5bb9234ab36f1cc`，状态 `DIAGNOSTIC_CHECKPOINT_NOT_QUALIFIED`。v15 修复显式参数替换时错误处理隐式 Self 证据的 panic，独立 Charon 完整测试与 Clippy 已通过；未采纳为封存工具。实际内核 specialized 提取仍产生五个类型错误，严格 source audit 拒绝，Aeneas/Lean 未执行。剩余问题涉及泛型 trait 方法的签名与对应实现同步特化，不能只替换实参证据，也不能通过移除业务约束消除错误。

## 保留范围

本批将上述五个固定 provider 的具体源码自举路径从未执行推进到宿主资格通过；并未关闭完整 provider 构建、历史 wheel 发行过程、编译器/sysroot、原生 CPython 或完整生态验收。pip 测试仍使用独立 Flit 3.12.0，不能以本批 4.1.0 代替。标准库映射仍为 56/289、274 组语义对应、233 行未映射；既有 vendor 执行仍为 33/34 原根。Pygments 产品选择仍待回复，六组 packaging AUDIT_OPEN 保持。

M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED。完整生态审计与内核机制并行，后续实现只以前置的直接未知依赖为门槛；宿主自举不作为 Casxi 原生执行或内核正式证明。

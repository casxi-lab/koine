# 队列、上下文、编译执行与 Cargo 解析审计

日期：2026-10-13（America/Los_Angeles）。接续[已合并 checkpoint](2026-10-13-runtime-audit-checkpoint.md)，本批仍只推进 M07/T00 与 M14/T00；M08/T00 当前已启用本地实现范围保持原结论。内核、运行时实现和形式化规格未修改，E03、E05/E06 继续暂缓。

## 范围与剩余缺口

| 任务 | 本批新增 | 尚未关闭 |
| --- | --- | --- |
| M07/T00 | 使用固定 Cargo/rustc 1.98.0，对 fastrand 2.0.1 的原始测试清单执行受控离线解析，核对 resolver 1 静态选择 | 完整 HOST/TARGET 传递提供者、有效生成配置、选中文件许可与全部接口／测试对应；本批不是完整 Cargo 或运行时依赖闭包 |
| M14/T00：CPython | queue、_queue、contextvars、_contextvars 的 16 组语义及 105 个测试定义、234 个选择器、114 个原生函数体对应 | 完整目标配置、解释器／GC／HAMT 等共享提供者、其他标准库、包安装和原生扩展生态；原生执行仍未验 |
| M14/T00：Lean/Lake | cc 1.2.17 的 HOST 编译执行、管道／子进程退场、并行准入、探测缓存、对象／归档发布及临时文件所有权 | 完整 cc 编译器／目标／flags 选择、外部 SDK／主机库／工具、上游测试工程依赖；不是完整 cc 或 Lean 原生链路结案 |

CPython 现有 38 个模块、162 组语义、371 个来源和 1,740 个测试定义；251 个必需模块尚未映射。原有 34 模块及相关记录完整保留；这些计数不是完整 CPython 生态的完成百分比。Lean 子审计现有 1,240 来源、145 家族、132 测试记录、105 项发现，47 个归档；原有记录与范围保留。

共用依赖的复用规则已写入 [System 计划](../../../plans/archive/system.md#审计交叉范围与成果复用)：M07 拥有共用运行时／系统接口，M14 增补引擎消费配置与语义，M08 拥有本地内核共享状态。只有版本、配置和 HOST/TARGET 身份相同的结果才能复用，不把同一审查计算成两次闭包。来源、配置或语义未知继续 AUDIT_OPEN；已完整定义但待实现的目标测试列 SPECIFIED_NOT_RUN，不为了关闭 T00 提前实施完整 M10–M14。

## 审计细节与边界

- Cargo 实际解析对应 49 包、86 条全目标边；两个 Linux 投影各有 9 包、12 条活动边。原始过滤 metadata 保留 13 条 dep-kind，其中一条 WASM 条件因同包对已有活动边而仍被序列化；按固定 Cargo 源码的条件投影后为 12，未将它算成活动边。
- 解析使用固定官方 Darwin 工具包、未经改写的上游清单及 49 个固定归档，不运行 build.rs、上游测试或 native 编译。Darwin 工具是新增明确的二进制信任边界，不替代原 Linux 提供者审查。进程仅允许固定 Cargo/rustc，网络被禁止；临时 HOME/CARGO_HOME、祖先配置拒绝、输入前后回读、输出／超时限制、失败收据与清理分别检查。
- CPython 覆盖阻塞队列、关闭／任务计数、原生环形队列及直接交付、上下文切换／快照、ContextVar 缓存、token 生命周期与 watcher。记录实际测试盲点：一个 shutdown 辅助函数未传递 immediate 参数；token 异常测试中的恢复断言位于 raise 之后。源码候选及共享提供者缺口仍开放，不声称已经复现或执行上游测试。
- cc 的六个家族为完整选定函数体审查，保留 stdout/stderr 顺序读取、spawn 与 guard 建立、kill 后 reap、缓存上下文及归档原地发布等边界。该选定簇无上游注册测试体；两个 no_run 文档示例没有当作执行通过的测试。

## 验证与发布

本批 source／binary 核验、父契约、文档链接与空白检查 PASS；独立重新运行受控 Cargo 解析 PASS。冻结后的完整 Python 工具回归为 **2,114 项、2 项错误、其余通过**：`activate` 的旧签名登记和 `OW-NEG-10` 源锚点仍被拒绝，与 checkpoint 的两项错误相同。完整 Python 套件保持 FAIL，审计批次整体为 QUALIFIED；不授予完整 required／feature 或新的形式化验收。

首轮完整回归另外有两项 Cargo graph 正例错误：旧测试夹具仅读取归档输入，没有读取新验证器要求的 `graph.LOCAL`。生产 collector 已提供这些输入。为夹具补同一份本地输入后，49 项 graph 测试通过，再次完整回归仅保留上述两项既有错误。首轮失败收据保留，未删测试或放宽验证要求。

最终 1,286 个源码／工具／文档输入逐一绑定提交 Git blob，工作区干净；无源码漂移。`src/`、架构／固件、Cargo 构建配置及 `verification/` 无变化，未新增并行准入。本批不执行新 Rust／QEMU／实机回归，也不将 checkpoint 的既有硬件结果移用于新的范围。

源码提交 `e69ec286126b719a5a245cdc3b8c9d2868e91553`（`test(audit): bind Cargo resolution and engine source contracts`）已推送至 `origin/docs/audit-closure`，远端引用回读一致。这是 checkpoint 后的独立审计增量；main 仍为已合并的 `75dd5e1`。所有失败收据保留；本批不执行实机、TFTP、继电器或 Linear 操作。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/audit-closure-integration/20261013T193619.557161Z/summary.json`（首轮 FAIL） | `130b4ffff7b4d618056069018fb9ee21c0523973c23296abac241889d4b0ee3a` |
| `artifacts/audit-closure-integration/20261013T194057.067313Z/summary.json`（QUALIFIED） | `ed8780236f6cd90f4ed199e002c51b8b54d5cde25cb858026ed290bf63cf5aa7` |
| 同目录 `commit-binding.json`（PASS） | `033e7a8ba5ae9b03c22d89d581543fd11fabb612185ff7e721f653c3dc22dad2` |
| `artifacts/runtime-cargo-resolution/integration-final-v2-20261013T1941/run.json`（新解析 PASS） | `0837f1363f0c7678e08569afc43cb6fac0201cd436a8ef247ffb27433c89d32d` |

## 后续入口

继续优先收敛 M07/T00 与 M14/T00 的未闭合来源、配置、许可和语义／测试关系。当前标准库模块与有限工具簇的局部映射不关闭所有调用方或共享提供者；明确的未来实现义务按既有任务表交付。新的审计增量完成适用验证后先提交推送，再转入其他目标；M08/T00 在新增或修改本地共享路径时做增量复核。

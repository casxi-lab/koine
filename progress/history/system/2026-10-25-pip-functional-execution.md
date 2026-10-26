# pip 原始功能用例与真实子进程执行

日期：2026-10-25（America/Los_Angeles；原始产物使用 UTC）。对应 `system/M07/T00`、`system/M14/T00`，均保持 IN PROGRESS / QUALIFIED。当前状态只维护在 [System 项目页](../../projects/system.md)。

这是生态审计／执行交接第六十八批，从 `d49b51a86b653cf9a7799af52e8f8647bf1b800c` 继续，System 分支为 `work/pip-functional-execution`，最终提交 `c8f399a1157f0519131fdf946eac3301949332bd`。前次用户要求的 checkpoint 已通过 [system PR #4](https://github.com/erthoaers/casxi-system/pull/4) 与 [build PR #50](https://github.com/erthoaers/casxi-build/pull/50) 合入 main；本批为合并后的继续工作，未另行合入 main。

## 已执行的原始范围

固定 pip 26.2.1 的三项原测试：`test_build_env_isolation`、`test_new_resolver_conflict_requirements_file` 和 `test_uninstall_without_record_fails`。函数体和装饰器保持原字节，适用的原 conftest 自动夹具、安装器、环境创建、数据、结果对象与文件系统比较继续使用；明确投影排除未选择的服务器导入与夹具。pip wheel 的全部 450 个 `pip/` 成员与固定源档案逐字节对应。

构建隔离保留两种 installer 与两种 isolation 的四个组合；resolver 保留本地冲突 wheel 和 requirements-file 诊断；卸载保留七个 INSTALLER 参数、实际安装、删除 RECORD、原始拒绝／提示和 `assert_all_changes`。共 12 个独立用例，分别在原 `virtualenv` 与标准库 `venv` 两种外层环境选择下运行，24 次正向参数执行全部通过。实际 editable install 仍使用原 `pip_src`／`pip_editable_parts`，没有替换 pip、resolver、环境创建或文件系统。

新增 12 对固定 provider source／wheel，检查官方发行元数据、RECORD、478 个 Python 成员的源对应、通知、入口与启动文件；图中 13 条活动依赖边、66 条当前环境／extra 未选边明确保留。flit-core 3.12.0 满足 pip 的 `>=3.11,<4`，独立 backend 目录的 4.1.0 不被错误复用；packaging 26.3 满足 virtualenv，原核心 runner 继续保留 26.2。pytest-cov 实际注册选项，coverage 收集禁用；原会话夹具仍安装固定纯 Python coverage wheel。完整 provider 构建与历史 wheel 构建来源未验收。

pytest-subket 的 `pytest_socket.pth` 与上游 0.8.1 Git 提交 `03be584ea952792e751d946dfa2bf07395662e22` 原文件完全一致；其 sdist 缺失该文件的事实保留。Setuptools 生成启动文件按原 recipe 和 installer 的结尾换行对应。私有环境的实际 site 启动加载幂等观察模块，不增加 import 搜索目录；子进程使用真实 Popen 参数、输出与退出状态。

每个正向 profile 的 12 次真实 socket 创建均由原 pytest_socket 启动阻止；四个隔离用例各有四条真实预污染探针，确认 system site、user site、额外 `.pth` 与 PYTHONPATH 路径可导入，再执行原生成脚本的导入拒绝和系统路径断言。virtualenv profile 观察到 72 份进程报告、73 个实际子进程，其中两次原 base-interpreter discovery 查询按原脚本、二进制与 cookie 输出绑定；它们的内部模块观察仍为 NOT_RUN。两个正向 profile 各保留 35 次原命令、七次拒绝卸载的内容与条目不变，所有子进程正常回收。

固定 Homebrew sitecustomize 属于宿主配置的一部分，启动文件清单和解释器前后摘要匹配；没有修改宿主启动文件或信任库。观察器属于测试插桩，不提供操作系统级沙箱。

## 反例与最终所选执行

四个语义控制只修改一次性 pip 副本：两种隔离方法分别保留污染路径，resolver 更改冲突提示，卸载更改拒绝提示。分别由原始调用阶段拒绝两项、两项、一项与七项参数；setup／teardown 正常，保留真实断言行证据，来源守卫不以摘要变化冒充语义失败。

原 `assert_all_changes` 只比较条目与大小，等长内容改写可逃过其比较。新增 SHA-256 快照捕获拒绝卸载前后的内容差异。等长改写 WHEEL 与移除原 socket 启动文件两项观察控制均保持原 pytest 12 用例通过，但被独立观察门拒绝；分别记录 `uninstall changed contents or entries` 和 `socket startup probe not blocked`。文件权限、完整元数据、崩溃／掉电原子性仍未验收。

集成 qualification 最终覆盖 32/34 个原根、56 个独立用例、31 项语义控制与 3 项观察控制。原 19 组核心测试保留，新增功能 profile 有两个正向运行与六个反例运行；合计 55 个实际运行，父收据的 48 条记录含一条嵌套功能收据，不将嵌套汇总再次算作实际执行。182 项聚焦回归与 packaging／engine／runtime 来源绑定通过。

## 原始证据及失败保留

主证据目录为 System `artifacts/pip-functional/20261025T131140.644430Z/`，冻结 1,654 个源码输入。`validation.json` 保存实际命令、状态与日志摘要，`evidence-readback.json` 只表示回读匹配。最终 vendor 收据为 `artifacts/python-vendor-tests-qualification/20261025T131259.124043Z/summary.json`，SHA-256 `5b9f4126bfdcede008cae1890b4419534f8eba75e3b62fe2e1e8cc6b64612f87`；嵌套 pip functional 收据为 `artifacts/python-pip-functional-qualification/20261025T131427.398529Z/summary.json`，SHA-256 `cf749f05cea5fdf34b8062b952803242bc1b1f1e8ce887b6c073d7e3f25dcf48`。各运行保存原 pytest 报告、policy、子进程图、启动探针、内容快照与原始输出。

预执行尝试保留在 `artifacts/python-pip-functional-qualification/20261025T124624.700052Z/`、`20261025T124859.005082Z/` 与 `20261025T125136.156932Z/`：先后发现入口相对路径、Requests 合法 alias／生成 pkg 的来源识别，以及原 helper 的字符串集合 repr 顺序问题。这些尝试没有完整通过收据；集合修正只规范化比对顺序，原实际执行源码和断言未改。`20261025T125505.443306Z/` 的独立初步通过也保留，最终集成结果只使用上述冻结候选的新收据。

## 形式化与原生边界

formal metadata 为 METADATA_ONLY；feature check／run 仍因既有 `Ambiguous or changed proven signature: pub fn activate(` 而 REJECTED。完整 required 在独立 `worktrees/casxi-system/pip-functional-check` 执行，使用已有封存工具，manifest SHA-256 为 `ce260c8af9329b06c575116e7f6907fc87d80af215a87b19d23e01666cc3c375`。

本次完整门从 `2026-10-25T13:11:58.767547+00:00` 运行至 `2026-10-25T14:00:38.663400+00:00`，聚合为 REJECTED。收据 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/pip-functional-check/artifacts/formal/gates/20261025T131159.932712Z-0489dc01/receipt.json`，SHA-256 `2433b66b56e1d036cecdf63f409eb01fa5fda14f9f6d6a9979b5d92c755b6f96`。wait-core 的 36 个定理与 REF 的 24 个定理／7 项义务／4 项真实源码负例通过各自限定范围。OW preflight、Charon 与 source_stability 成功，但 Aeneas 在 higher-ranked／free lifetime 约束处失败，Lean proof_execution 为 NOT_RUN；这是工具提取失败，不是证明拒绝。OW 收据 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/pip-functional-check/artifacts/formal/object-waits/20261025T135759.878167Z-7cfbe295/baseline/receipt.json`，SHA-256 `1971944d7ba4c1a8fe455f6d14d028f9e7dda3e33010c79719d3870fe8f05700`。候选与活动目录的 1,654 个输入前后保持一致，终态见 `formal-terminal.json`。

形式化门绑定提交前基点与候选字节，`candidate-to-commit.json` 对应最终提交的同一源码清单；精确最终 HEAD 的形式化另跑为 NOT_RUN。完整门与功能准入未通过，没有新增生产 Rust、QEMU、Pi 5 或 Casxi 原生进程验收。

## 发布与剩余范围

System `c8f399a1157f0519131fdf946eac3301949332bd` 已推送 `origin/work/pip-functional-execution`，精确远端回读一致，回读时工作区干净。提交及回读分别在 `system-commit.json` 与 `system-remote-readback.json`；本批未合入 main。

尚未执行的原根为已裁剪的 Pygments Terminal256Formatter 和 truststore 自定义 CA。后者仍需要明确准入的隔离信任 backend 及真实依赖／异步执行，不能修改宿主全局信任来代替。固定 34 根选择及六组 packaging AUDIT_OPEN 保留。标准库仍为 56/289 模块、274 组语义已对应，233 行未映射；本批没有新增模块映射。

完整原生 libc／pthread、target／CRT／sysroot、CPython configure／构建／执行、剩余 provider／许可、安装／扩展／TLS／GUI、Lean/Lake 和完整运行时生命周期继续开放。完整生态审计与内核功能并行；后续机制只核实其直接未知依赖。

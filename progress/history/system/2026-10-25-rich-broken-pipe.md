# Rich 真实断管与独立子进程证据

日期：2026-10-25（America/Los_Angeles；原始产物使用 UTC）。对应 `system/M07/T00`、`system/M14/T00`，均保持 IN PROGRESS / QUALIFIED。当前状态只维护在 [System 项目页](../../projects/system.md)。

这是生态审计／执行交接第六十七批，从前批 `73501e38415e156a8b7f62d4ffe4b1b3dce4c62f` 继续，System 分支为 `work/vendor-rich-pipe`，最终提交 `d49b51a86b653cf9a7799af52e8f8647bf1b800c`。前次用户要求的 checkpoint 已通过 [system PR #4](https://github.com/erthoaers/casxi-system/pull/4) 与 [build PR #50](https://github.com/erthoaers/casxi-build/pull/50) 合入 main；本批为其后的继续工作，未另行合入 main。

## 实际完成的有限范围

固定 Rich 原测试 `tests/test_console.py::test_brokenpipeerror` 的函数与 Windows guard 原字节，保留两次 `which`、一次非管道 producer 预检、两个实际子进程、父端管道关闭、communicate／wait 与两个原始退出状态断言。完整原 color reset 自动夹具保留。仅在投影模块中显式替换 subprocess import，所有操作继续转发给真实进程，没有合成状态码或伪造 BrokenPipeError。

pip 自带 Rich 的演示入口实际存在，但导入已裁剪的 Markdown 模块。因此把原命令 `python -m rich` 显式适配到有限 Console producer；收据记录精确原始／有效 argv。该入口只验证保留的断管实现，不恢复或验收完整演示 CLI、Markdown、Syntax。实际 `which` 查找私有链接，producer 直接执行固定解释器，consumer 直接执行固定 `/usr/bin/head -1`；解释器、which 和 head 均前后摘要绑定，不使用环境中的 Rich 或 Python 包兜底。

producer 用 `-I -S -B`、不启用优化，独立绑定解释器、policy、worker、实际 Console 方法与所有从夹具加载的模块来源。正常预检写出固定首行及 512 条 4,096 字节 payload，连换行总计 2,097,691 字节；验证器要求完整输出。管道执行捕获真实 `EPIPE`／BrokenPipeError、原 `Console.on_broken_pipe` 入口、SystemExit 与 quiet／stdout 转入 `/dev/null` 的真实清理路径。consumer 必须恰好读到固定首行并正常退出。每个子进程 20 秒截止，无自动重试；进程全部回收、描述符全部关闭，强制清理会导致拒绝。

最终正向管道 producer 在完成三条 payload 后观察到断管，以 1 退出；head 以 0 退出。该调度结果只是本次执行记录，验收条件仍保留有限输出范围，不固定要求第三条断管。

## 两类实际反例及完整所选执行

语义反例只在一次性副本把真实 handler 的 `SystemExit(1)` 改成 `SystemExit(2)`。仍实际发生断管和清理，原第 1016 行断言拒绝 `2 == 1`；第 1017 行因前一断言失败没有执行，不把它记作第二次断言通过。setup／teardown 正常，来源守卫不靠变异摘要拒绝来冒充语义失败。

独立观察反例只在管道 producer 中引入真实缺失模块导入。预检仍成功；producer 抛出 ModuleNotFoundError 并以 1 退出，head 以 0 退出且没有读到首行。原两条退出状态断言实际通过，但新增观察门拒绝该无关错误。该项为 `EXPECTED_OBSERVER_REJECTION`，其 pytest 状态仍明确保留 `PASS_SELECTED_EXECUTION`；不计作原断言失败或真正断管成功。

最终版本化 qualification 实际运行 19 组、29/34 个原根、44 个展开用例，全部正向通过；27 个语义反例按原断言拒绝，另一个观察反例按独立证据门拒绝。Rich 三个运行各创建五个真实子进程，共十五个，全部正常回收，没有超时或强制清理。完整所选执行状态为 `PASS_HOST_SELECTED_VENDOR_TESTS`。171 项聚焦回归通过，packaging／engine／runtime 绑定与源码回读通过；完整 harness／native 仍保持开放。

首次父级检查发现两处旧计数断言：packaging 仍期待 28 个根，engine 仍期待 46 个输入；分别在 37 项套件中有一项失败。更新为 29 与 50 后，最终 171 项检查全过。旧失败的工具输出观察保存在 `initial-check-observation.json`，明确不是伪造的原始日志；此前临时 pilot 和第一版 qualification 也保留，最终收据不混用它们的输入身份。

## 原始证据与正式门

原始产物保留在 System。主证据目录为 `artifacts/rich-broken-pipe/20261025T110816.763901Z/`；`candidate.json` 冻结 1,647 个源码输入，`validation.json` 保存逐命令结果与原始日志摘要，`evidence-readback.json` 仅表示独立回读、不表示再次执行。

最终 vendor execution 为 `artifacts/python-vendor-tests-qualification/20261025T111038.236917Z/summary.json`，SHA-256 `8bc4c7572241f5c31a9a6b22786e7c5c2ed9e3d6febd560477af994005ad4aa9`。其中 `selected-rich_pipe_case`、`reject-rich-broken-pipe-exit-status` 与 `reject-observer-rich-import-failure` 各保留 runner、profile、policy、实际子进程日志与独立 child 报告；来源和原始命令均可回读。

formal metadata 为 METADATA_ONLY；feature check／run 仍因既有 `Ambiguous or changed proven signature: pub fn activate(` 而 REJECTED。完整 required 在独立 `worktrees/casxi-system/vendor-rich-pipe-check` 执行，基点为 `73501e3`，候选字节与活动目录一致，继续使用 SHA-256 `ce260c8af9329b06c575116e7f6907fc87d80af215a87b19d23e01666cc3c375` 的既有封存工具；没有降低义务或修改工具。

完整 required 聚合为 REJECTED，wrapper exit 1；实际运行时间为 2026-10-25T11:08:58.217924+00:00 至 2026-10-25T11:50:06.991657+00:00。聚合收据 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/vendor-rich-pipe-check/artifacts/formal/gates/20261025T110859.689933Z-069df0df/receipt.json`，SHA-256 `c9150350a719bf6550c4bb95cb6048888e154326a6f361b110399ccb24d5c583`。wait-core 的 36 个定理和 REF 的 24 个定理／7 项义务／4 项实际源码反例通过各自限定范围。OW 的 preflight／Charon／source_stability 成功，但 Aeneas 仍在 higher-ranked lifetime 与 free lifetime 约束处退出，Lean proof_execution 为 NOT_RUN。OW 收据 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/vendor-rich-pipe-check/artifacts/formal/object-waits/20261025T114722.847667Z-adab3fed/baseline/receipt.json`，SHA-256 `6b6fd5daa7c7266d180c48439cd69c33c73d6a3d28fc0569962af41dd80391e2`；它是工具提取失败，不是证明拒绝或语义反例通过。完整正式门未验收，未重跑覆盖失败、修改生成模型或减少义务。隔离候选和活动目录全部 1,647 项输入前后匹配；终态及日志摘要见主证据目录的 `formal-terminal.json`。

正式门绑定提交前基点与候选字节，`candidate-to-commit.json` 将最终提交绑定到同一源码清单；精确最终 HEAD 的完整门另跑为 NOT RUN。没有新增生产 Rust、QEMU、Pi 5 或 Casxi 原生进程运行验收。

## 发布与剩余范围

System `d49b51a86b653cf9a7799af52e8f8647bf1b800c` 已推送到 `origin/work/vendor-rich-pipe`，精确远端回读一致，回读时工作区干净。提交及远端读回分别保存在主证据目录的 `system-commit.json` 与 `system-remote-readback.json`；本批没有合入 main。

尚未执行的五个原根为 pip 的构建环境隔离、resolver requirements 冲突和无 RECORD 卸载三项功能测试，Pygments 已裁剪的 Terminal256Formatter，以及 truststore 的自定义 CA 测试。它们仍要求真实 provider／subprocess／文件系统或被明确准入的隔离 trust backend；固定 34 根选择与六组 packaging AUDIT_OPEN 没有缩减。

标准库仍为 56/289 个模块、274 组语义已对应，233 行未映射，没有新增模块映射。完整原生 libc／pthread、target／CRT／sysroot、CPython configure／构建／执行、剩余 provider／许可、安装／扩展／TLS／GUI、Lean/Lake 和完整运行时生命周期仍开放。完整生态审计继续并行；后续内核机制只核实自己的直接依赖，不等待所有生态缺口先关闭。

# 完整 CPython 宿主线程运行时验证

日期：2026-10-25（America/Los_Angeles；原始制品使用 UTC）。对应 `system/M07/T00`、`system/M14/T00`；两任务保持 IN PROGRESS / QUALIFIED。当前状态只维护在 [System 项目页](../../projects/system.md)。

按用户要求，前一检查点已通过 [system PR #4](https://github.com/erthoaers/casxi-system/pull/4) 合入 `main@6d5674463b9d88c5f0d5fc14298024ea4714756f`，协调记录经 [build PR #50](https://github.com/erthoaers/casxi-build/pull/50) 合入 `main@c31e4e05835aaa26e48390a767eb08193a6c9b77`；两者精确远端 ref 均已回读。本批从该 System main 继续，最终提交为 `73501e38415e156a8b7f62d4ffe4b1b3dce4c62f`，分支 `work/cpython-thread-runtime`；发布状态见后文。

这是生态审计／执行交接第六十六批，补齐已有线程 admission 适配在真实完整宿主解释器中的 join／shutdown 消费者验证。七个版本化文件增加可复现构建器、执行器、观察结果判定器、独立消费者、判定器回归与技术说明；没有新增生产 Rust、上游补丁或模块语义映射。先前 C-body 夹具的原始状态保留，新结果使用独立的宿主解释器范围。

## 固定输入与三种完整解释器

固定 CPython 3.14.8 归档的全部 5,130 个普通文件；按 resources、waits、lifecycle、startup、clocks、stack、conditions、admission、sync、names 顺序应用十个已有 overlay。原始源码和补丁源码分别保存，所有原文件前后摘要匹配；原始对照不应用 overlay。完整宿主配置包括原始 GIL、补丁 GIL、补丁 free-threaded，均使用 `--with-pydebug --without-ensurepip`，最后一种另加 `--disable-gil`。实际解释器查询确认 Py_DEBUG=1 及对应 GIL 状态。

宿主为 Darwin arm64，使用 Apple Clang 17.0.0 与显式选择的 macOS 26.2 SDK。SDKROOT 只设置于自有进程，不修改全局 Xcode 配置。Casxi 专有 configure 分支与 pthread 提供者没有执行。三个构建均记录 114 个模块：36 built-in、72 shared、6 missing、0 failed on import；缺失项为 `_gdbm`、`_hashlib`、`_lzma`、`_ssl`、`_tkinter`、`_zstd`，不据此宣称完整宿主生态构建成功。

## 实际消费者与保留的原始失败

补充程序调用完整解释器真实的 `_thread._ThreadHandle`、`start_joinable_thread`、`join` 与 `_shutdown`。原始版本的普通非 daemon 启动／join／shutdown 正控通过；重复启动同一非 daemon handle 被拒绝，worker 实际返回且 join 完成后，shutdown 卡住。八秒 faulthandler 堆栈定位到 shutdown，预先声明的三十秒截止到达后由自有进程组 SIGTERM 结束，exit -15。该项记录为 `EXPECTED_REGISTRY_FAILURE`，仍保留 timed_out=true，不是普通 PASS。

此负控不接受 setup 失败、遗漏 join、错误 GIL 模式、任意异常／崩溃或成功返回作为替代。判定器要求完整阶段顺序与实际 shutdown 堆栈；对应反例回归检查了这些拒绝条件。既有 admission overlay 把 shutdown list 插入移到 NOT_STARTED → STARTING 的唯一赢家之后；重复启动不再改动原 worker 的登记。

补丁 GIL 和 free-threaded 各自通过普通 shutdown、重复启动后 shutdown、并发 start／join 三类消费者。每种模式的并发用例执行四轮，每轮十二个 start 竞争者恰有一名赢家、十一名重复拒绝、八名 joiner 完成、一个 worker callback，然后 shutdown 返回。共七个正常通过的进程和一个原始失败对照，每个配置一次尝试，没有自动重试。有限交错不证明所有调度或完整 runtime drain。

## 四个完整上游模块

实际构建并运行 `Programs/_testembed`，调用固定 CPython 的原 regrtest，使用默认资源选择。每个 profile 覆盖 `test_thread` 35、`test_threading` 228、`test_threading_local` 22、`test_embed` 83，共 368 个唯一用例记录。报告校验完整模块／数量、唯一身份、零 failure/error、每模块至少一项执行及 XML 与进程结果一致性；保留每个 skip 的原始原因。

| Profile | 通过 | 跳过 | 失败／错误 |
| --- | ---: | ---: | ---: |
| `patched-gil` | 357 | 11 | 0 |
| `baseline-gil` | 357 | 11 | 0 |
| `patched-free-threaded` | 355 | 13 | 0 |

共同 skip 包含内存资源、平台、上游已跳过的嵌入场景及缺少可观察接口等原原因。free-threaded 额外跳过 `test_interrupt_main_subthread`（上游标记 gh-118433）与 `test_specialized_static_code_gets_unspecialized_at_Py_FINALIZE`（requires specialization）；这两项没有执行通过。精确名称／原因以执行收据的 skips 数组为准，不由 skip 文案反推当前用户权限或编译器插桩状态。

表内 skips 不计作执行通过，三个 profile 的相同测试身份不重复计作新增语义覆盖。这里只运行这四个完整模块，不是完整 CPython 上游套件。新判定器的 16 项回归，加上 admission／sync／names、engine contract、runtime catalog 相关回归合计 94 项通过；README 与新技术页相对链接及空白检查通过。聚焦检查的观察来源和边界记于 `focused-observation.json`，原始命令输出在本次执行会话中返回，没有伪造为单独保存的原始日志。

## 证据与形式化边界

原始产物归 System：下表 `artifacts/` 路径相对于主 checkout，完整正式门另列隔离工作树的绝对位置。

| 证据 | 实际结果 |
| --- | --- |
| `artifacts/cpython-thread-runtime/20261025T090509Z/receipt.json` | 初次临时构建器在 SDK 预检失败，未开始源码构建；失败保留 |
| `artifacts/cpython-thread-runtime/20261025T090853Z/receipt.json` 与 `execution-1/receipt.json` | 临时验证构建器三种宿主构建及选定执行通过；用于确认实际问题和后续工具化，不冒充最终版本化脚本执行 |
| `artifacts/cpython-thread-runtime/20261025T094224.066890Z/receipt.json` | 最终版本化构建器：`HOST_BUILDS_COMPLETE_TESTS_NOT_RUN`；SHA-256 `f87b82f64b1eb9ca07b2b06ca10a5449373b41e68966d22983479b5b311ee086` |
| `artifacts/cpython-thread-runtime/20261025T094224.066890Z/execution-20261025T094955.650477Z/receipt.json` | 最终版本化执行器：`PASS_HOST_SELECTED_RUNTIME`；SHA-256 `8625ca134649bb4a052ffabc51dfa27bc9c09a7134e94682e10f04651185ad0f`；输入回读 MATCH |
| `artifacts/cpython-thread-runtime/20261025T094224.066890Z/metadata-results.json` | formal check 为 METADATA_ONLY；feature check／run 仍因旧 `pub fn activate(` 签名登记 REJECTED |
| `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-system/cpython-thread-runtime-check/artifacts/cpython-thread-runtime-gate/receipt.json` | 完整 required 为 REJECTED，wrapper exit 1；wait-core／REF 限定通过，OW 提取失败；候选输入前后相等 |

完整 required 门在独立工作树 `worktrees/casxi-system/cpython-thread-runtime-check` 执行，基点为已合入的 `6d5674463b9d88c5f0d5fc14298024ea4714756f`，1,643 项候选源码与活动工作树逐字节相等。选定工具仍为前批封存安装，SHA-256 `ce260c8af9329b06c575116e7f6907fc87d80af215a87b19d23e01666cc3c375`；没有修改工具或弱化任何义务。

本批聚合门为 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/cpython-thread-runtime-check/artifacts/formal/gates/20261025T094225.407885Z-183c9cb0/receipt.json`，SHA-256 `90c1ffee920bea9af26fc2dbced80c33a1f8f86628b345379565fb487c524c6e`，最终 REJECTED。wait-core 的 36 个定理、REF 的 24 个定理／7 项义务／4 项真实源码反例通过各自限定范围。OW 的 preflight／Charon／source_stability 为 SUCCESS，但 Aeneas 报不支持 higher-ranked lifetime 与 free lifetime 的约束；退出 2，尚未进入 Lean，13 项义务全部 NOT_RUN，不能记为证明拒绝或语义负例通过。原始 OW 收据为 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/cpython-thread-runtime-check/artifacts/formal/object-waits/20261025T102119.740172Z-d38139c4/baseline/receipt.json`，SHA-256 `efbc67d358e677ddd045c1b62797c8422dd0c20559d1cad2c655ff160bfa727e`。终态汇总 `artifacts/cpython-thread-runtime/20261025T094224.066890Z/formal-terminal.json`（SHA-256 `0916b25023fd80c6e0c705ccfb6df43a59d76f2e962631600013a3a7e7d1f212`）绑定目标收据、原始日志与源码回读。

外层在 2026-10-25 09:42:24 至 10:24:03 UTC 执行；完整门返回 1，隔离工作树和活动候选的全部 1,643 项源码均保持原字节。没有重跑替换失败、修改生成模型、更新旧 anchor 或缩减义务。

正式门绑定提交前基点与候选字节，最终提交通过源码清单回读绑定；精确最终 HEAD 的全门另跑为 NOT RUN。历史检查点的 Rust／QEMU／硬件结果保留原输入身份，本批不声称新增 Rust、QEMU、Pi 5 或 Casxi 原生运行验收。

## 提交与剩余范围

System `73501e38415e156a8b7f62d4ffe4b1b3dce4c62f` 已推送至 `origin/work/cpython-thread-runtime`，精确远端 ref 与本地提交一致，回读时工作区干净；本批没有合入 main。提交树为 `f294eb6a40b480fc65b68dcc3255f7f776a1def9`，`artifacts/cpython-thread-runtime/20261025T094224.066890Z/candidate-to-commit.json` 确认 1,643 项源码与冻结验证输入一致。`system-commit.json` 和 `system-remote-readback.json` 分别记录提交与远端发布，不将提交前的验证改写为最终 HEAD 另跑。此前 main 检查点已按用户要求通过 PR 合并，本批是其后的继续工作。

标准库仍为 56/289 个模块、274 组语义已对应，233 个必需模块未映射；此次只修正项目页滞后的 50／266／239 数字，不增加覆盖计数。pip 28/34 原测试根、六个剩余原根及六组 packaging AUDIT_OPEN 保持不变。

完整原生 libc／pthread、固定 target／CRT／sysroot、原生 CPython configure／构建／执行、剩余标准库与提供者／许可、包安装／扩展／TLS／GUI、Lean/Lake 及完整 runtime drain 仍开放。宿主解释器运行不关闭它们，也不关闭 M07/T00、M14/T00 或形式化验收。完整生态审计并行推进；后续内核机制只以前置核实自己的直接依赖为开工条件。

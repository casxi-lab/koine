# truststore 原始系统 CA 测试与隔离 Linux 执行

日期：2026-10-25（America/Los_Angeles；原始产物使用 UTC）。对应 `system/M07/T00`、`system/M14/T00`，均保持 IN PROGRESS / QUALIFIED。当前状态只维护在 [System 项目页](../../projects/system.md)。

这是生态审计／执行交接第六十九批，从 `c8f399a1157f0519131fdf946eac3301949332bd` 继续，System 分支为 `work/truststore-system-ca`，最终提交 `a6ca6e70a41e6eb933561baeac742d933210e2cc`。用户要求的 checkpoint 已通过 [system PR #4](https://github.com/erthoaers/casxi-system/pull/4) 与 [build PR #50](https://github.com/erthoaers/casxi-build/pull/50) 合入 main；本批为合并后的继续工作，未另行合入 main。

## 实际执行范围

固定 truststore 0.10.4 的原始 `tests/test_custom_ca.py::test_urllib3_custom_ca`。异步函数体、装饰器和完整 `tests/conftest.py` 保持原字节；只将具名 import 指向 pip 内的 truststore／urllib3／requests。真实 mkcert 安装、签发、aiohttp HTTPS 服务、`asyncio.to_thread`、urllib3 请求、原 status 200 断言和原始 teardown 全部执行。没有替换平台分派或给客户端显式加载临时 CA。

执行环境是独立 AArch64 Ubuntu 24.04 QEMU/HVF guest。固定 20261017 官方镜像及 HTTPS 校验和、CPython 3.14.8 源档案、mkcert 1.4.4 源档案与依赖；镜像签名验证及镜像构建复现为 NOT_RUN。CPython 在 guest 内使用私有前缀、固定日期输入和 `--with-ensurepip=no` 从源构建，构建检查显示 114 个模块中 36 个内建、77 个共享、1 个不适用，disabled／missing／import-failed 均为零。这是 Linux 参考解释器构建，不能计作 Casxi 移植。

mkcert 由 Go 1.27.1 交叉构建，保留原 go.mod／go.sum，使用 `CGO_ENABLED=0`、`-mod=readonly`、`-trimpath`、`-buildvcs=false`，保存模块下载／校验／选择及最终二进制 build info；未使用或声称复现历史发行二进制。十个新增纯 Python provider 的 108 个 Python 成员和通知与固定源档案对应，连同五个核心 pytest provider 的依赖图包含 16 条活动边、36 条未选边。历史 wheel 构建来源和完整 provider 源构建未验收。

准备阶段可联网安装固定版本的 17 项开发包；正式 qualification 使用新的磁盘 overlay、QEMU `restrict=on` 和仅回环 SSH 转发，无宿主文件共享，首次启动前已生成并固定 SSH host key。运行时使用 `-I -S -B`、明确 provider 路径与 pytest-asyncio 插件、原 strict asyncio／warnings 策略。`TRUST_STORES=system` 只选择 guest 系统 CA；SSL_CERT_FILE／SSL_CERT_DIR 等 CA 覆盖变量缺席。宿主信任库未修改。

## 原断言与反例

一个原始正向测试通过；三项语义控制分别移除默认信任锚、在请求前撤销系统 CA、更改 HTTP status。前两项实际得到 SSLCertVerificationError／CERTIFICATE_VERIFY_FAILED，后一项触发原 status 断言。五项观察控制分别改变 SSLContext hostname 模式、跳过卸载、跳过原测试、提前返回绕过原断言、替换实际被测模块来源，均被对应守卫拒绝。hostname 控制只证明配置变化可被检测，urllib3 仍可能独立校验 hostname，不能据此声称存在 hostname 漏洞。

真实 TLS peer DER 与原 fixture 签发的证书对应，CERT_REQUIRED、模块来源和 provider 路径均被核对。`threading.settrace_all_threads` 覆盖已存在的 executor 线程，保留原客户端和服务器断言行；新增回归使用真实预启动 ThreadPoolExecutor 检查该观察路径。各次运行的原 collection、setup／call／teardown、skip／xfail、源码摘要、服务器关闭、子进程回收及仅剩 MainThread 分别核对。

原 mkcert uninstall 确实撤销 CA 信任，但 Ubuntu 更新留下两个失效链接。先保留原 teardown 的目录差异和默认信任验证失败，再由外层运行真实 uninstall 及 `update-ca-certificates --fresh`；每次都要求文件内容及链接清单恢复为初始值。跳过卸载控制保留 CA 仍受信任的原始失败证据，再执行外层清理。虚拟机正常关闭、SSH 转发关闭；强制清理或超时不合格。私钥、CA 私钥、seed 和磁盘保留在忽略的私有工作目录，只导出允许的公开证据。

最终组合覆盖 33/34 个原测试根、57 个独立用例、34 项语义控制及 8 项观察控制。共 64 个实际运行：47 个原核心运行、8 个 pip 功能运行、9 个 Linux guest 运行。父收据的 49 条记录包含两条嵌套汇总，不重复计作运行。193 项聚焦回归及 vendor／packaging／engine／runtime 输入绑定通过；原 [pip 功能测试](2026-10-25-pip-functional-execution.md) 的范围保留。

## 证据及失败保留

主证据目录为 System `artifacts/truststore-system-ca/20261025T153925.176883Z/`，冻结 1,664 个源码输入。`validation.json` 保存实际命令及日志摘要；`evidence-readback.json` 只表示回读匹配，同时核对准备磁盘、解释器、host tools、固件及正常 guest shutdown。最终 vendor 收据为 `artifacts/python-vendor-tests-qualification/20261025T154026.634523Z/summary.json`，SHA-256 `0d5de3fafde05109b6bdcac2e4a0ced7124fd9b478086eb5d627942eeba54745`；pip functional 收据为 `artifacts/python-pip-functional-qualification/20261025T154130.027553Z/summary.json`，SHA-256 `a8178d5c1ef02b33bb5ee997e16734f908d1eb4f9c9be3db9ad23ee563420595`；guest 收据为 `artifacts/python-truststore-guest-qualification/20261025T154601.359404Z/summary.json`，SHA-256 `3b71a158e17df976318890deca1e355dba5bc1f750084876f5dafd273acd1a6b`。

准备清单为 `/Volumes/Repository/projects/calculator/repos/casxi-system/work/truststore-guests/prepared-20261025T145819.925403Z/prepared.json`，SHA-256 `1d6820bccdbbad5c7640a667f6d5f0c3dfc547788725621bebaba7f2bb33ba52`；包含固定包版本、configure／make／install 日志和解释器配置。早期独立试运行保留在 `artifacts/truststore-guest-pilot/20261025T143744.264445Z/`，只作为未集成的有限结果。正式 recipe 的首次准备失败保留在 `work/truststore-guests/prepared-20261025T145503.615288Z/`：macOS HVF 拒绝 QEMU 的 dump-guest-core 参数，修正为进程局部 core-file 限额后重新准备。

`artifacts/python-truststore-guest-qualification/20261025T150139.879331Z/` 保留第一次版本化执行：原 pytest 正向通过，但 trace hook 提前返回导致原断言行未观察到，独立守卫正确拒绝。修复 trace hook 后，`20261025T150530.303996Z/` 的九次独立执行通过；最终统计只使用冻结后重新执行的上述组合收据。

最初组合运行 `artifacts/truststore-system-ca/20261025T150945.387777Z/` 已通过 193 项单元测试和 64 次实际运行，后续发现上级 gaps 文字仍保留七个未执行根及尚未固定 guest provider 的旧描述。该候选 required 在等待／REF 部分结果后通过进程管理器取消，收据标为 interrupted／REJECTED，不作为完整门终态；原冻结树 `worktrees/casxi-system/truststore-system-ca-check` 和全部产物保留。描述及其输入摘要修正后，在新的 final-check 工作树冻结并重新执行本节记录的整套验证。

## 形式化边界

formal metadata 为 METADATA_ONLY；feature check／run 仍因既有 `Ambiguous or changed proven signature: pub fn activate(` 而 REJECTED。完整 required 在独立 `worktrees/casxi-system/truststore-system-ca-final-check` 执行，使用封存工具 manifest SHA-256 `ce260c8af9329b06c575116e7f6907fc87d80af215a87b19d23e01666cc3c375`。

本次完整门从 `2026-10-25T15:39:40.817658+00:00` 运行至 `2026-10-25T16:14:07.074169+00:00`，聚合为 REJECTED。收据 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/truststore-system-ca-final-check/artifacts/formal/gates/20261025T153941.438049Z-7485a1f7/receipt.json`，SHA-256 `45a86f2d72f4bd08fc1194226ee50506581dbbc673a3eb81c22e65fc5880d46e`。wait-core 的 36 个定理及 REF 的 24 个定理／7 项义务／4 项实际源码反例通过各自限定范围。OW preflight、Charon 与 source_stability 成功，Aeneas 在 higher-ranked／free lifetime 约束处失败，Lean proof_execution 为 NOT_RUN；这是提取工具失败，不是证明拒绝。OW 收据 `/Volumes/Repository/projects/calculator/worktrees/casxi-system/truststore-system-ca-final-check/artifacts/formal/object-waits/20261025T161142.518718Z-8a6710f8/baseline/receipt.json`，SHA-256 `ff1bb7e0533c3f90981f29e5b4519dee7c1b9849c8d64a11a476aebc1fcfe681`。

两个工作目录的 1,664 个源码输入在运行前后保持一致。`candidate-to-commit.json` 绑定最终提交与冻结字节；精确最终 HEAD 另跑形式化为 NOT_RUN。完整门与功能准入未通过，本批没有新增生产 Rust、Casxi QEMU 内核、Pi 5 或 Casxi 原生进程验收。

## 发布和后续范围

System `a6ca6e70a41e6eb933561baeac742d933210e2cc` 已推送 `origin/work/truststore-system-ca` 并精确远端回读，回读时工作区干净。本批未合入 main，提交与远端回读见 `system-commit.json`、`system-remote-readback.json`。

尚未执行的原根只剩 pip 已裁剪的 Pygments Terminal256Formatter。现有来源审查要求先决定产品范围；不得由 runner 的完整 Pygments 代替 pip 被测模块，也不得静默删去第 34 根。产品选择仍待用户回复。

六组 packaging AUDIT_OPEN 保持；标准库仍为 56/289 模块、274 组语义已对应、233 行未映射，本批未新增模块映射。完整 libc／pthread、target／CRT／sysroot、CPython 原生 configure／构建／执行、provider／许可、包安装／扩展／TLS／GUI、Lean/Lake 和运行时生命周期继续开放。完整生态审计与内核功能并行；后续机制只核实其直接未知依赖。

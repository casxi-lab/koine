# pip 自签名 TLS 选定测试与证书寿命修复

日期：2026-10-23（America/Los_Angeles；原始制品目录使用 UTC）。对应 `system/M07/T00`、`system/M14/T00` 的选定上游测试执行与平台交接；两任务仍 IN PROGRESS / QUALIFIED。当前状态只维护在 [System 项目页](../../archive/system.md)。

本批从 system `work/shared-thread-cancel@768429d2dcb9b65095894ec8d04ea9e5e2d26feb` 准备隔离宿主快照，最终主库提交为 `1909414ed8e880b795e19285c9d36fa3f3e88869`；已推送至既有 origin/work/shared-thread-cancel，精确远端 ref 回读与此提交一致，本地工作区干净。这是生态审计第六十五批，关闭的是原 34 根清单中一个具名测试的宿主夹具／正反执行缺口，不关闭完整 TLS、包安装审计或原生运行时。此前 [命令错误与真实 TLS 夹具](2026-10-15-audit-convergence.md#python-命令错误与真实-tls-夹具) 的原件和失败边界保持。

## 有限增量与执行边界

新增 `pip:tests/unit/test_network_session.py::TestConnectionErrors.test_self_signed_ssl`，固定来源中的原函数、装饰器和断言保持原字节，body SHA-256 为 `96b148edbcc7bd35225f1372758d6ba95a0a8539440db36dc58305d9d272b6b6`。沿用选中 pip 配置、全局 hooks／autouse、临时目录生命周期和相关提供者；有限 stdlib TLS 服务端使用固定 CPython 自签名证书材料，不声称执行 cryptography 签发器或 Werkzeug 服务。

真实本地握手中，客户端拒绝不受信任的证书，观察到 verify code `18` 与服务端 `TLSV1_ALERT_UNKNOWN_CA`；原 pip 异常类型和消息断言实际执行。profile 同时核对两端连接身份、监听器／客户端／服务端关闭及 worker 停止。新增语义反例只在真实 `SSLVerificationError` 构造后修改渲染诊断，由原消息断言拒绝；不关闭证书校验、不加入信任，也不伪造 SSL 错误。

14 个候选文件涉及该提供者、选定测试映射、包安装／engine／runtime 绑定及对应回归。生产内核与原 upstream 测试体未修改。原有 27 根继续保留；重复 targeted 运行不增加唯一根或用例数。完整选定 vendor profile 的“完整”仅指本清单的 18 组，不代表完整上游套件或完整测试辅助库审计。

## v1 失败与 v2 修复

首次快照 `/private/tmp/casxi-work/b70-pip-tls-draft/runs/b70-pip-tls-first` 已发生真实 TLS，原测试调用记录 `PASS_SELECTED_EXECUTION`，但 targeted wrapper 的实际退出码为 `1`，原始日志报 `ValueError: TLS fixture copy changed`，本次验证按 FAILED 记录，诊断负例当次 NOT_RUN。该失败归因为执行后证书寿命检查：原 pip 临时目录 finalizer 在 `--keep-tmpdir=false` 时删除 pytest basetemp；v1 将证书放在该目录下，导致测试进程退出后的独立观察器找不到证书。原测试成功不抵销执行后条件失败；不把事后归因标签写成原始收据状态。

v2 将观察用 PEM 复制到运行目录下的自有 `tls-credentials/`：目录权限 `0700`、文件权限 `0600`，摘要与固定证书相等。原 pytest basetemp 仍被原清理逻辑删除，原测试体及 cleanup 都未改写。正例和诊断反例均回读证书副本、实际连接关闭及 worker 停止；`first-failure-readback.json` 保留 v1 路径、日志、原测试哈希和失败归因，v2 不追认 v1 通过。

## 隔离快照的实际验证

v2 快照为 `/private/tmp/casxi-work/b70-pip-tls-draft-v2/runs/b70-pip-tls-v2-first`。这些运行发生在完整复制的宿主快照中，来源基点、14 项候选字节、固定缓存／解释器和准备器由 `preparation.json` 绑定；不依赖共享缓存 symlink。准备记录中的 NOT_RUN 是准备时点，不冒充后续执行结果；后续以下实际收据分别记录执行。

| 检查 | 实际结果与限定范围 |
| --- | --- |
| 预检与聚焦单测 | `artifacts/b70-validation/preflight.json`、`units.json`：exit 0；单测 48 项通过 |
| 新增 TLS targeted | `artifacts/b70-validation/targeted.json`：真实原测试及诊断反例通过选定验收，未增加唯一覆盖计数 |
| 选定 vendor 完整 profile | `artifacts/python-vendor-tests-qualification/20261024T043945.516530Z/summary.json`，SHA-256 `aa376012deb950ddbe4e96aaccd9a0eccdbec74660d25436d260b06f2c99f471`：18 个正例组、28 个原根、43 个展开用例；26 项语义反例，合计 44 项检查 |
| 反例边界 | 26 项反例均在原 call-time 语义断言失败，setup／teardown 通过并匹配预期诊断；部分较早断言会阻止后续行执行，不声称反例都覆盖完整断言路径 |
| 输入稳定性 | 四个执行 wrapper 各自绑定 1,669 项快照输入，前后相等；该数量不是最终主库输入数，qualifier 自身另绑定 61 项输入 |
| 独立只读审阅 | `b70-execution-review.json`，SHA-256 `6df931d1c29eed9349c873c74bec7a36f85912b203be373abc4d7fb83ac83a27`：NO_BLOCKING_FINDINGS_IN_REVIEWED_SCOPE；实际 profile、模式、日志及源码字节回读，不是新增执行 |

快照绑定的输入、v1/v2 原始产物、准备／来源清单、14 项候选字节、审阅及执行 wrapper 的持久归档：system `artifacts/python-pip-tls-integration/20261024T044520Z/evidence-archive/`；归档 SHA-256 `62c44968b64476ac06a09799ad6fc7996f70f6b213c23173439389fd86bbc0c8`，文件清单 SHA-256 `7a0e758f4579b1f8f22b91872f30f9ed888655475527068585f5cfe51b51bff2`。归档保留绑定输入和证据，不是可独立运行的完整 macOS 环境。归档清单保留原始绝对路径与成员摘要；归档／复制只保存已有证据，不产生新的运行或资格结果。原始测试工程及产物归 system，不移入 build。

## 主库整合、形式化与发布

| 检查 | 本批最终实际状态 |
| --- | --- |
| 主库整合及适用回归 | 152 项相关单测通过；vendor、packaging、engine、runtime 四项来源／绑定检查通过各自有限范围。14 项候选已精确整合，1,625 个 Git 源码输入保持不变；本批 delta formal metadata 为 METADATA_ONLY，不能代替证明执行 |
| 正式 required 门 | REJECTED，wrapper exit 1；`wait-core` 在复制私有 backend 时因 ENOSPC 导致 preflight FAILED。Charon、Aeneas、Lean、axiom audit 均 NOT_RUN，REF／OW 未到达。gate 为 `artifacts/formal/gates/20261024T044837.886346Z-e32c54e4/receipt.json`；gate 没有 after 摘要，输入稳定性由外层 wrapper 与独立 1,625 项回读确认。receipt 回读同样拒绝不完整聚合。本次不完整临时副本经 owner 与失败收据核对后清理，保留清理清单、seed 和原始失败证据；下一步修复私有 backend 的存放位置 |
| feature check／run | check／run 均 exit 1、REJECTED：`Ambiguous or changed proven signature: pub fn activate(`；保留既有签名与审查边界，不刷新旧基线 |
| 精确最终提交形式化 | NOT RUN；本次失败运行绑定提交前 768429d 基点及候选字节，不能改称最终提交执行 |
| 最终证据汇总与输入绑定 | system `artifacts/python-pip-tls-integration/20261024T044520Z/summary.json`，SHA-256 `5dc7ffc7b04bc08fcdc64b1223f898e05ddcb926501a441ed0157e17541a0aef`；绑定 1,625 项主库源码及本批执行／归档证据；提交与发布由 system-commit.json、system-remote-readback.json 分别记录 |
| 提交与发布 | system `1909414ed8e880b795e19285c9d36fa3f3e88869`；已推送至既有 origin/work/shared-thread-cancel，精确远端 ref 回读与此提交一致，本地工作区干净 |

本批候选已实际执行 required 门：`artifacts/python-pip-tls-integration/20261024T044520Z/formal.json` 退出码为 `1`，gate `20261024T044837.886346Z-e32c54e4` 为 REJECTED 且 `targets=[]`。首个 wait-core `20261024T044838Z-24109545` 在准备私有 backend 副本时因 `Errno 28: No space left on device` 失败；Charon 提取、Aeneas 翻译、Lean 与 axiom audit 均 NOT_RUN，REF／OW 未到达。该基础设施失败必须保留，不以 B69 的 wait-core／REF 成功或 OW 翻译失败替代。外层 wrapper 与独立回读确认 1,625 项候选源码摘要相等；内层 gate 没有 after 摘要，leaf 的稳定性阶段也未运行，不将外层结论写成内层已完成。已按该次 owner／receipt 身份清理的仅是失败的临时副本；原收据、来源 seed 与快照保留，清理不追认正式门通过。

上述检查分别绑定各自实际输入与收据，未执行项保持 NOT RUN。历史 [对象等待编译闭包](2026-10-23-object-wait-compilation-closure.md) 的 scoped wait-core／REF 结果、OW 的 Aeneas 翻译失败及 feature 拒绝保持其原输入身份，不继承为本批候选通过。没有新内核行为、QEMU、Casxi 原生 TLS／包安装或硬件验收。

## 剩余范围

选定原根清单仍为 34 项，本批有限宿主对应达到 28 项，其余 6 项保持未验；完整辅助库、依赖／复制来源与全部适用测试对应仍须独立收敛。Python 标准库仍为 56/289 已对应、233 行未映射；六组 packaging 审计保持 AUDIT_OPEN。完整上游套件、Casxi 原生构建／执行、TLS 信任服务及完整生态均未由此关闭。

后续按 [T00 有限交付](../../../plans/archive/system.md#t00-审阅粒度与有限交付) 处理仍未知的配置、依赖、许可、接口和测试对应，已明确的平台行为按 SPECIFIED_NOT_RUN 交接。此项宿主夹具成果不是线程／等待／VM 内核实现的统一前置门，也不授予 M07/T00、M14/T00 或完整形式化结案。

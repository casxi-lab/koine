# 功能成熟度生命周期、历史标签与持续性能检测

日期：2026-10-10（America/Los_Angeles）。用户明确要求以相邻三个 minor 分别交付一批功能的 alpha、详细基准 beta 和首轮优化正式成熟；首轮之后的显著优化或大代码/功能变更可进入 minor，小而兼容的优化可基于首次成熟版本发布 patch。本记录保存本次采用的新约定和实际操作结果，规则唯一入口是 [版本计划](../../../plans/archive/cas-versions.md)。

## 已核实的历史来源

| 标签 | 本地 main 上的源码目标 | 历史身份与资格边界 |
| --- | --- | --- |
| `v0.1.0` | `69d7146f3ff13dcd568feda11979b270a65dc851` | 新编号基础功能完整点，历史 Cargo/CLI 仍为 0.4.0；[原功能验收](2026-10-09-linear-algebra-v04.md) 20 步 PASS，源码清单绑定 128 文件。只建立新编号的源码映射，不改写历史包和测量 |
| `v0.2.0` | `1fb3165f6a86be4d91efc9b509f5c381e90c75f9` | 冻结点、包号 0.2.0；[版本切换](2026-10-10-version-cutover.md) 28 步 PASS、262 文件绑定。0.2 新功能属于 alpha，未完成 P06 深度性能基准 |
| `v0.3.0` | 不创建 | 功能与性能分支尚未整合和完成完整候选验收；开发包同号不表示已发布 |

本次核对时上述前两点在本地 main 历史中；性能 `a1fd4df` 与已提交功能 `0c5f0c5` 均不在 main 历史中。用户本次明确授权新增历史版本标签，覆盖旧规划默认不追造标签的限制；标签必须说明它们现在建立，不宣称当年已有同号 GitHub Release。远端和本地引用须在实际操作时重新核对，标签结果见下节。

新生命周期不追认历史性能资格：0.1 批次在 0.2 应有的完整详细基准存在历史缺口；后续补测按实际源码和运行记录登记。此前已采用的根/矩阵优化仍属于 0.3；0.2 引入功能则在 0.3 做详细基准、在 0.4 完成首轮优化。P04 保持 COMPLETE / QUALIFIED，P05 保持暂停的 IN PROGRESS / QUALIFIED，P06 保持 PLANNED / NOT RUN。

## 本轮执行结果

下表分开记录已完成检查、外部阻断和未满足的发布资格；源码/工具验证、性能信号和正式发布不能互相替代。

| 项目 | 当前登记 |
| --- | --- |
| 历史标签创建与远端回读 | 已发布并逐项回读：`v0.1.0` tag 对象 `caa082ce67e922dcf3fa30101938264011dde496`，剥离目标 `69d7146`；`v0.2.0` tag 对象 `62d13930654c718172f0856bd94d21b8049337d6`，剥离目标 `1fb3165`。远端 main 保持 `dfe60be` |
| 自动检测实现提交 | CAS `5133e04263618a3f9526c77a04039771128ef281`，`ci/release-qualification` 已推送；[PR #1](https://github.com/erthoaers/casxi-cas/pull/1) 已创建，未合并。技术入口 `docs/release-performance.md`、`docs/release-policy.md`；执行入口 `.github/workflows/performance.yml`、`scripts/release_performance.py` 与 `scripts/release_policy.py` |
| 本地工具和数学回归 | 提交后 clean `5133e04` 的 `artifacts/validation/20261010T224103.592360Z/summary.json`：28 步 PASS、270 文件、`git_status` 为空，Rust debug/release 各 283 项，Python 74 项（含新增 release 工具 40 项）；collector 已重新审计该原始收据并绑定源码 |
| GitHub Actions 可执行状态 | [run 38092273711](https://github.com/erthoaers/casxi-cas/actions/runs/38092273711)，job `114330974726` 在执行任何步骤前因账户支付/支出额度被拒绝启动；运行状态按 NOT RUN / 外部阻断记录，不是数学或性能测试 FAILED |
| 本地端到端 monitor | `artifacts/release-performance-local-20261010/receipt.json`；detached `1fb3165` 对照 clean `5133e04`，40 个 run、两套 38 + 56 案例的采集及原始重审完成。`status=COMPLETE`、`result=MONITOR_ONLY`；统计为 INCONCLUSIVE，0 failures / 126 uncertainties，不能登记性能 PASS 或优化收益 |
| 完整 RC 性能资格 | 对同份 monitor 实际生成 `0.3.0-rc.1` manifest 并执行 qualify：退出码 2、`status=NOT_QUALIFIED`、`raw_audited=true`。监测模式、样本/包号、缺完整覆盖/参考计时、缺 0.3 功能源码等均阻止资格；本次负向门禁符合预期，不表示执行了 strict RC 实验 |
| 协调文档验证 | 最终文档检查 PASS（118 篇、679 链接，31 个 CAS 里程碑、123 任务、31 历史别名）；CAS tracks 16 项 PASS，`git diff --check` 与暂存检查 PASS；只本地提交，不推送 |

提交后 clean-source 主收据 SHA-256：`7baaa4a130ad94fc8ba3f522575563a63147f8fc6a3dd6be83ca13ade7fc5087`；源码清单 SHA-256：`5433041db385df97b7214926ee0529205b7a8152f20239fd2041d0b4619021b2`。提交前必需检查 `artifacts/validation/20261010T223731.163959Z/summary.json` 另保留，SHA-256 为 `ae8ebcd0d69b4f1f24bc2a0083e4bbbc02fbb4a2772021c3a80fcea14da1ca9c`；其 270 文件曾逐一与最终提交复核一致，不能混作提交后的主收据。这次普通功能验证未开启全部外部参考；strict workflow 已接入仓库自己的固定参考环境与全部参考正确性入口，但云端尚未实际执行，不能写成已通过。

本地端到端采集的完整身份：

| 证据 | SHA-256 |
| --- | --- |
| `receipt.json` | `8c11f6e192e52283449aea5b7761585144670230cb7bb9bb399402927bcaf868` |
| `release-manifest.json` | `d328f4333a409fd7a9d7474491bdbeac7f9211af37a1506d10d0d8417ffde747` |
| `qualification.json` | `39d15eb05044df156426e4cd901f13e623b185770b44839cda74abbb271de1ff` |

采集固定同轮工具链、两边源码、harness、8 个原生/插桩程序及全部原始数据；结束时源码未变，qualify 重新审计原始观测和 clean-source 功能收据。两套工具的现有 94 案例是部分主机回归集合，未测能力仍保持缺口；0 个确定回退不等于非退化，126 项不确定性没有改成通过，也没有追加运行到通过。

本轮给出可运行的持续监测与保守资格阻断框架。完整功能批次的分层画像、同语义参考性能适配和已成熟版本证据回放尚未齐备，所以当前整个版本仍不能取得 RC 性能资格。该本地 monitor 不恢复 P05/P06 算法实验、不评价本轮性能主线的旧优化收益。

GitHub job 的原始注释为：

> The job was not started because recent account payments have failed or your spending limit needs to be increased. Please check the Billing & plans section in your settings

本次未重跑该 job，也未更改账户支付设置或额度。PR 保持未合并，远端 main 保持 `dfe60be1997c74572d4622a8acd93c26a51c4f46`；持续计划在默认分支上的生效以及 CI 合入，需要对具体改动取得 main 合入授权，账户阻断另由账户所有者处理。

## 工作树与接续身份

| 用途 | 工作树与固定状态 |
| --- | --- |
| 发布检测实现 | `projects/calculator/worktrees/casxi-cas/release-qualification`；`ci/release-qualification` / `5133e04263618a3f9526c77a04039771128ef281`，本次已核对 clean |
| 本地采集对照 | `projects/calculator/worktrees/casxi-cas/release-ci-baseline`；detached `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`，用于端到端 monitor，不移动冻结 tag |
| 既有优化主线 | `projects/calculator/worktrees/casxi-cas/v02-performance`；`perf/v03-optimization` / `a1fd4df`，不合入本次 CI 分支 |

持续检测的目标与限制见 [RC 与 CI 方法](../../../plans/archive/cas-performance-next.md#发布候选与持续性能检测)。普通托管回归信号、同 job 配对及噪声检查、详细专项画像与跨库比较分别声明；当前没有配置专用受控 runner，不能把通过 A/A 校准理解成机器环境已被完全控制；缺少生命周期/取消或某批功能完整基准时保持明确缺口。保存失败和噪声，不自动重试到通过，不凭 CI 颜色发布标签。

本次不恢复 P05 的 stash、不整合 0.3 功能与性能分支、不消费功能协调工作树的未提交规划。既有 [P04 与 P05 证据](2026-10-10-p04-p05-completion.md) 和 [0.3 归属修正](2026-10-10-performance-version-03.md) 保持历史身份。

远端执行边界：原拟同时将 main 快进到冻结 0.2.0 并发布标签；自动审批拒绝了共享默认分支变更，因为用户明确授权打标签但尚未明确授权推进 main。随后仅执行已授权的两个 tag 推送并回读一致，没有修改远端分支。`v0.2.0` 属于本地 main 历史，远端 main 尚未包含该版本身份切换提交；后续 CI 合入须在具体改动与验证就绪后取得授权。

## GitHub Actions 重试（attempt 2）

按用户“重试一下”的明确指令，重新执行同一 [run 38092273711](https://github.com/erthoaers/casxi-cas/actions/runs/38092273711) 的失败任务。第二次 attempt 的 job 为 `114335700137`，平台记录开始时间为 `2026-10-10T23:07:01Z`、结束时间为 `2026-10-10T23:07:04Z`；平台 conclusion 为 `failure`，但 `steps=[]`，实际测试步骤仍未启动。其 annotation 与 attempt 1 相同：

> The job was not started because recent account payments have failed or your spending limit needs to be increased. Please check the 'Billing & plans' section in your settings

本次仍按 NOT RUN / 账户支付或支出额度外部阻断登记，没有新增功能测试、性能采集、统计结果或 RC 资格证据；平台 failure 不等于数学或性能测试 FAILED。上文 attempt 1、本地 monitor 的 COMPLETE / MONITOR_ONLY、INCONCLUSIVE 和 NOT_QUALIFIED 结果全部保留，不由此次重试替换。未修改支付设置、额度、标签或默认分支，PR #1 未合并；P05 保持暂停，P06 未开始。


## Homelab 自托管 runner 接续（2026-10-10）

用户选择 `homelab` 作为 runner 宿主，随后明确批准限定 GitHub App 的创建/安装及私钥生成/导入、撤销首个未使用私钥，以及精确私有候选镜像的上传和临时运行验证。Homelab 的部署与操作权威记录是 `homelab-build/progress/workstreams/software-delivery/milestones/08-cas-runner.md`；本页只维护 CAS 接入身份与资格边界，不复制其完整私有原始证据。

| 项目 | 接续检查点 |
| --- | --- |
| CAS 实现与远端 | `dcf885a09299114fdde4c13a20078a696edea392` 已推送至既有 [PR #1](https://github.com/erthoaers/casxi-cas/pull/1)，API 回读 head 一致、仍为 open / 未合并；base 仍为 `dfe60be1997c74572d4622a8acd93c26a51c4f46` |
| 本地检查 | `artifacts/validation/20261010T232827.684697Z/summary.json`：28 步 PASS、83 项 Python 测试、274 个源码文件、`source_unchanged=true`。这是提交前收据，记录旧 HEAD 和未提交差异；提交后已逐一核实文件集合与哈希均等于 clean `dcf885a`，不伪称提交后 clean-source 主收据 |
| 最新托管运行 | [run 38096243920](https://github.com/erthoaers/casxi-cas/actions/runs/38096243920)，job `114342623362` 的平台 conclusion 为 failure，实际 `steps=0`；仍是同一账户支付/支出额度阻断，测试结论保持 NOT RUN |
| 运行器接入 | 仓库变量可选择 `casxi-perf-linux-x64`，默认仍为托管 Ubuntu；只接收仓库所有者发起的同仓 PR，使用统一性能并发组。全局并发可能替换旧 pending run，不宣称每次提交都已测量 |
| 证据与宿主观测 | 新增固定持久卷/标记、可用空间、路径与 attempt 冲突检查，保存两边 Git bundle 和原路径恢复信息；本地恢复测试通过。每个原生计时进程前后记录 cgroup/CPU affinity/负载及允许的节点/镜像身份，不调整统计阈值 |
| Homelab 镜像 | attempt 02 为 BUILD_PASS，镜像内 Rust 1.99.0、Python 3.12.3、UID 1001 冒烟通过；OCI manifest 为 `sha256:8591d76afcb8adcd77786547cb669735644e706a021796cb2f78f2a9ed44543c`。构建、导出及原临时资源清理结果见 Homelab M08，不能据此写成受限 Kubernetes runtime PASS |
| Homelab 临时运行 | 精确私有候选暂存 PASS、摘要保持、匿名读取拒绝，随后在受限 Kubernetes Pod 中 RUNTIME_PASS；原生 imageID 与上述 manifest 一致，暂存及运行资源 cleanup 均 PASS。受现有验证命名空间配额限制，本次为 1 CPU / 1 GiB 工具链与权限冒烟，不是正式 runner 资源或 CAS 性能验收 |
| GitOps 审阅 | `homelab@b7181e2` 已推送至 [Draft PR #144](https://github.com/erthoaers/homelab/pull/144)，仍未合并，ARC 配置保持未启用；本次临时运行不代替共享 GitOps 同步 |
| App 边界 | 私有 App 仅安装到 `casxi-cas`，权限为仓库 Administration 写入与 Metadata 读取，webhook 关闭；受保护私钥仅以 SOPS 密文进入 GitOps，首个未使用私钥已撤销。App API 认证不代替 Flux 解密或 ARC 注册验收 |

提交前验证收据 SHA-256 为 `d71752da2d6a629323c47b5754c592f25dba018deb548591911317acf769d6b9`，源码清单为 `6830de77d70845b5c79e37d040f2e5ea4433b86865182f531e3d0952d4b8e885`。首次同轮验证的各项检查通过但检测到编辑期间源码变化，保留其失败收据；上述第二次固定源码验证才是此次 PASS 依据。新增挂载/路径/恢复与 cgroup 测试不表示实机持久卷、隔离或持续性能运行已经验收。

精确候选暂存与临时原生运行已按用户明确批准完成，包清单 SHA-256 为 `7c6ae089c768b14e498493af0d53d09b61636711c4b1f195e2ecd92803018f31`；操作收据与清理详情由 Homelab M08 统一维护。ARC 部署、实际 self-hosted workflow、证据跨 runner 销毁保留和正式 RC 资格仍未验收。新 Linux/x86 节点仍与其他服务共享，不与历史 Mac 时长混算；即使监控运行成功，现有 94 案例仍不覆盖完整功能批次。

本轮不改变既有标签、远端 main、P05 暂停状态、P06 NOT RUN、历史 monitor 的 INCONCLUSIVE 或 NOT_QUALIFIED 结果，也不恢复旧优化实验。后续共享 GitOps/main 合入与正式发布授权单独核对，不从候选上传许可推定。

## Homelab 实际运行、观测修复与受限验收（2026-10-10）

用户随后明确批准正式镜像发布、ARC 启用、真实工作流与证据跨 runner 销毁验证，以及验证后的限定合并。正式镜像独立校验、GitOps 同步与运行器部署的权威记录仍为 Homelab M08；[Homelab PR #144](https://github.com/erthoaers/homelab/pull/144) 已合并为 `b24425493e3ed045174b82cbbd7d5bdd24b9ceac`。CAS 仓库变量已回读为 `CASXI_PERF_RUNNER=casxi-perf-linux-x64`。本段实际运行时间为 2026-10-11 UTC，仍属 2026-10-10 America/Los_Angeles。

### 三次固定源码运行

以下全部使用冻结 `v0.2.0` 源码 `1fb3165f6a86be4d91efc9b509f5c381e90c75f9` 作对照，每次固定 40 个进程 run、38 + 56 个案例。分支 HEAD 与 GitHub 实际检出的 PR 合并提交分别记录；不能把合并提交冒充原分支 HEAD，也不能因 workflow 绿色而登记性能 PASS。

| 运行 | 分支 HEAD / 实际 PR checkout | 功能与基础设施 | 性能信号与观测边界 |
| --- | --- | --- | --- |
| [38096243920 / attempt 2](https://github.com/erthoaers/casxi-cas/actions/runs/38096243920) | `dcf885a09299114fdde4c13a20078a696edea392` / `a242fb8df3fd3ae621d1fd919989b7c5c34e28a4` | 28 步、83 项 Python、Rust debug/release 各 283 项 PASS；采集、归档和上传成功 | COMPLETE / MONITOR_ONLY；统计 INCONCLUSIVE，0 failures / 144 uncertainties。58 份 `cpu.stat` 全部因合法带点字段被拒绝而缺失；此观测缺口保留 |
| [38099468621 / attempt 1](https://github.com/erthoaers/casxi-cas/actions/runs/38099468621) | `de5fbfd2b3649f627d3dfc8c1db980abbc38acdf` / `314cb1dcdc2c0894509968e2f06ed6ccb0cf64f1` | 28 步、85 项 Python PASS；采集、归档和上传成功 | COMPLETE / MONITOR_ONLY；统计 INCONCLUSIVE，0 failures / 118 uncertainties。58 份 CPU 统计字段齐全、无 cgroup 解析错误 |
| [38100374305 / attempt 1](https://github.com/erthoaers/casxi-cas/actions/runs/38100374305) | `3557dfe3b34d14313bff484495fb02487a6b3d27` / `39489201d79622bb6cd0777ea20888e2469f8d99` | 28 步、97 项 Python、Rust debug/release 各 283 项 PASS；工作流于 `01:15:42Z` 成功结束 | COMPLETE / MONITOR_ONLY；统计 **FAILED，1 failure / 111 uncertainties**。原始 58 份观测重新计算 telemetry health 为 PASS，0 warnings / 0 required errors；严格 RC 步骤均跳过 |

第一次实机检查确认 Linux `7.0.0-31-generic` 输出合法的 `core_sched.force_idle_usec`。`de5fbfd` 只放宽点分段字段名，保留重复、负数及畸形字段拒绝，并用完整实机字段形状回归；本地 `artifacts/validation/20261011T004254.340349Z/summary.json` 28 步、85 项 Python PASS，274 文件哈希与提交后一致。后续 `3557dfe` 增加可见的观测健康状态：monitor 明确显示缺失/错误，strict 对自托管 Linux 的必需 CPU 观测缺口拒绝资格，并从原始快照重算，不信任缓存的 PASS。两次修复均未更改数学算法、测量计划或统计阈值。

最终统计门禁唯一判定失败项是 `resources/balanced_sum_256: p95 regression bound`：候选/对照比值 `1.336805`，95% 区间 `[1.312453, 1.495613]`，中位绝对变化 `+16017 ns`；111 项不确定判断同时保留。冻结基点至最终源码的 `src/`、`benches/`、`fixtures/`、`rust-toolchain.toml` 无差异，Cargo 两文件仅包版本从 0.2.0 改为 0.3.0-dev.1；这是源码事实，不能证明该 p95 失败属于噪声。本轮不追加至通过、不调整阈值，未来受控调查与本次基础设施验收分开。

### 源码绑定、归档与资格边界

最终实际 PR checkout 与审阅 HEAD 的树均为 `d05f40be85c3412b20faebef296ad57b74a53258`；276 个源码文件逐一匹配，功能与采集结束均记录源码未变。最终原始证据保存在 CAS 实现仓库 `artifacts/release-ci-validation/homelab-run-38100374305-attempt-1/downloaded-artifact/`，紧凑审计为同目录上层的 `result-inspection.json`，工作流日志、完整步骤和 runner 销毁回读并列保存；未再运行数学验证、性能采集或 qualify。

| 最终证据 | SHA-256 |
| --- | --- |
| `release-performance/receipt.json` | `102b253cb15470a37e41783f7ae87a5448853376468be8ed92ecd7c36c80a62e` |
| `release-performance/functional/summary.json` | `6f61048086e7893d51c8bda3e2538617e710b6b6e970ae5dd750dacc37488d69` |
| 功能源码清单 | `abab6f24c0ae8daf00c7ac0facd38c3bbac987176a82c94dc49fa937ba91400b` |
| 销毁前持久归档 `archive.json` | `60718f9230da08b853c79a655b396fe71ade5847bd8555bf46f7b46741255d36` |

真实运行使用摘要固定的原生 Linux/x86 镜像和共享节点，CPU 配额为 2，affinity/有效 cpuset 为 0–15；最终 28 个计时进程区间的 `throttled_usec` 差值均为零。这不表示独占 CPU、固定频率、固定温度或完全无干扰，也不与历史 Mac 测量混算。最终 ephemeral Pod 与 ARC EphemeralRunner 已确认均不存在；GitHub 上传是另一个保存副本，不代替 PVC 验证。

独立跨销毁恢复验证绑定第一次 `dcf885a` / `a242fb8` 运行：原 runner 删除后，用新建的只读挂载 Pod 重新核对全部 238 个归档文件、两边 Git bundle、原路径恢复后的源码、功能收据及原始统计，归档哈希前后一致，EVIDENCE_SURVIVAL_PASS，临时验证资源 cleanup PASS。该历史证明不改写第一次 CPU 观测缺失，也不冒称对最终 `3557dfe` 再执行了同一恢复测试。后续运行各自的工作流持久化校验与上传通过；源代码、Git bundle 和 inventory 仍以 PVC 为权威，GitHub artifact 只包含功能与性能产物。

本次可接受范围是基础设施、源码/证据绑定和观测链路；部分 94 案例的 monitor 不是整个 CAS 的 RC 验收，最终统计 FAILED 明确保留。完整能力覆盖、正式 strict 运行和相关参考性能仍有缺口；故障注入及长期运行边界见 Homelab M08，不能从本次成功流程推定。P04 的既有 QUALIFIED 不变，P05 继续暂停、P06 仍 NOT RUN；历史标签不移动，也不发布 0.3.0。已授权的基础设施合并已实际执行并回读，身份如下；最终统计 FAILED 没有因此改写。

| 合并与回读 | 实际身份 |
| --- | --- |
| [Homelab-build PR #122](https://github.com/erthoaers/homelab-build/pull/122) | `2026-10-11T01:22:34Z` 合并，提交 `9f9c2cc4caa9e0f475c41fae8f385ba113c66e2f`，审阅 head `7f246489`；Homelab M08 的受限 QUALIFIED 与未测门槛由该仓维护 |
| [CAS PR #1](https://github.com/erthoaers/casxi-cas/pull/1) | `2026-10-11T01:22:53Z` 合并，远端 main 回读为 `0e4f810018e6ea60a1ce7d2b78739a52bb8c0f53`；父提交为原 main `dfe60be1997c74572d4622a8acd93c26a51c4f46` 与审阅 head `3557dfe3b34d14313bff484495fb02487a6b3d27` |
| 合入源码绑定 | main 的树为 `d05f40be85c3412b20faebef296ad57b74a53258`，与最终运行实际 PR checkout `39489201`、审阅 head `3557dfe` 完全相同；上述收据属于合并前固定运行，不冒称合并后新运行已经完成 |

持续检测现已进入默认分支。本次只合入发布/观测基础设施及包的开发版本标识，没有整合另两条功能/性能分支；0.3.0 仍未发布，完整 RC 验收未取得。此协调记录仅在既有性能证据分支本地提交，不推送、不同步 Linear。

合并后回读确认两个 annotated tag 对象及剥离目标均未变化，runner 变量仍为 `casxi-perf-linux-x64`。main 自动 push 触发 [run 38101640722](https://github.com/erthoaers/casxi-cas/actions/runs/38101640722)，创建于 `2026-10-11T01:22:55Z`、head 为 `0e4f810`；本次收尾回读时 IN PROGRESS，没有新增测试结论，不等待或重试该运行来替换上述统计 FAILED。主 CAS checkout 仍在 clean `test/reviewed-root-work-contracts`，仅获取 `origin/main`，未切换或覆盖其他主线工作树。

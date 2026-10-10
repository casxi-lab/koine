# 功能成熟度生命周期、历史标签与持续性能检测

日期：2026-10-10（America/Los_Angeles）。用户明确要求以相邻三个 minor 分别交付一批功能的 alpha、详细基准 beta 和首轮优化正式成熟；首轮之后的显著优化或大代码/功能变更可进入 minor，小而兼容的优化可基于首次成熟版本发布 patch。本记录保存本次采用的新约定和实际操作结果，规则唯一入口是 [版本计划](../../../plans/cas-versions.md)。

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

持续检测的目标与限制见 [RC 与 CI 方法](../../../plans/cas-performance-next.md#发布候选与持续性能检测)。普通托管回归信号、同 job 配对及噪声检查、详细专项画像与跨库比较分别声明；当前没有配置专用受控 runner，不能把通过 A/A 校准理解成机器环境已被完全控制；缺少生命周期/取消或某批功能完整基准时保持明确缺口。保存失败和噪声，不自动重试到通过，不凭 CI 颜色发布标签。

本次不恢复 P05 的 stash、不整合 0.3 功能与性能分支、不消费功能协调工作树的未提交规划。既有 [P04 与 P05 证据](2026-10-10-p04-p05-completion.md) 和 [0.3 归属修正](2026-10-10-performance-version-03.md) 保持历史身份。

远端执行边界：原拟同时将 main 快进到冻结 0.2.0 并发布标签；自动审批拒绝了共享默认分支变更，因为用户明确授权打标签但尚未明确授权推进 main。随后仅执行已授权的两个 tag 推送并回读一致，没有修改远端分支。`v0.2.0` 属于本地 main 历史，远端 main 尚未包含该版本身份切换提交；后续 CI 合入须在具体改动与验证就绪后取得授权。

## GitHub Actions 重试（attempt 2）

按用户“重试一下”的明确指令，重新执行同一 [run 38092273711](https://github.com/erthoaers/casxi-cas/actions/runs/38092273711) 的失败任务。第二次 attempt 的 job 为 `114335700137`，平台记录开始时间为 `2026-10-10T23:07:01Z`、结束时间为 `2026-10-10T23:07:04Z`；平台 conclusion 为 `failure`，但 `steps=[]`，实际测试步骤仍未启动。其 annotation 与 attempt 1 相同：

> The job was not started because recent account payments have failed or your spending limit needs to be increased. Please check the 'Billing & plans' section in your settings

本次仍按 NOT RUN / 账户支付或支出额度外部阻断登记，没有新增功能测试、性能采集、统计结果或 RC 资格证据；平台 failure 不等于数学或性能测试 FAILED。上文 attempt 1、本地 monitor 的 COMPLETE / MONITOR_ONLY、INCONCLUSIVE 和 NOT_QUALIFIED 结果全部保留，不由此次重试替换。未修改支付设置、额度、标签或默认分支，PR #1 未合并；P05 保持暂停，P06 未开始。

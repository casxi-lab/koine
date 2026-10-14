# CAS 性能主线：当前状态

> **已归档（2026-10-13）**：本页是 0.1–0.4 阶段性能里程碑 cas/P00–P07 的状态记录，不再新增里程碑或任务。归档时仍在进行的 0.4 任务（如 cas/P06/T06 与 cas/P07 的 T00–T04）可以在本页记录结案，其余工作在性能恢复时按阶段编号另行规划。

- 更新时间：2026-10-12（America/Los_Angeles）；项目 `cas`，工作状态 IN PROGRESS。0.4 阶段的性能责任已按 [0.4 性能责任记录](../history/cas/2026-10-12-v04-performance-responsibilities.md) 启动。
- 定义见 [性能计划](../../plans/archive/cas-performance.md)，负载/实验规则见 [检测与优化方法](../../plans/archive/cas-performance-next.md)，旧别名见 [编号映射](../../plans/cas-id-migration.md)。
- **最新用户约定与交付**：测试只记录结果，发布由人或 agent 审阅；参考引擎计时不进入每轮 CI。用户明确认为约 4%–6% 的变化不应机械阻断，根 agent 已保留区间、绝对时间和历史失败，接受这些局部成本。主分支 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9` 的自然 CI `38230430941`、完整上传原件、源码与报告复算一致；旧 strict 的 primary/basic/core/matrix/advanced 原件、数学与资源审阅已完成。单独发布决定为 QUALIFY，已于 `2026-10-12T11:01:15Z` 新建并回读不可变 `v0.3.0` annotated tag，旧标签不变。高级默认预算拒绝、六组热点缺口和未实现的通用参考缓存导入继续披露；不宣称整个 P06 全覆盖完成。见 [最终原件审阅与发布决定](../history/cas/2026-10-10-v03-integration.md#高级原件审阅完成与-030-发布决定)。
- **0.3.0 已完成 agent 发布审阅并固定来源标签**，包号和 CLI 一致；以下整合过程为历史记录：已审候选 `0fb719a894ba60dfb3abb0a49cfe15959fc0b3d6` 已通过 PR #2 合入当时的 `main@16fa3b7d1d7cca5a8237ca684c93b25716e6c7c0`，二者 tree 相同；随后 PR #3 的工具修复合入 `0791b79`，PR #4 的执行成本工具修复曾合入 `5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`；本轮 PR #5 的报告职责修改合入 `6778083f29705fd32978454ce23dd09eeeb06aa0`，随后 PR #6 的原件审阅器修复将 main 更新为 `8705d9665d3c6ed416fe438cd6d3f018dfb6b0c9`；P05 的 primitive-content 分流与预算工具已从 `perf/v03-optimization` 合入。0.2.0 冻结于 `1fb3165`。P04 实测源码仍为 `988dc2d`，组合对照 `6e18830`，原始包号与测量身份保留；版本归属已修正，已在本地集成工作树合入固定后续功能，布局修复后的完整功能验证 `20261011T051032.072880Z` 已 PASS（72 命令，debug/release 各 400 Rust 测试及各 19 组独立参考），最终 Linux 补充报告与发布审阅已完成，限定结论见上方最终记录；历史来源见 [版本修正](../history/cas/2026-10-10-performance-version-03.md) 与 [根验收](../history/cas/2026-10-10-p04-p05-completion.md)。
- P03 历史采用组合 `7e08e1d` 保持原身份；有限域缓冲、宽度比较与仅用于二分/细化的整数符号已移植至冻结 0.2 功能基点之上的性能分支，已作为 0.3.0 候选改动合入。完整移植的两项默认 count 失败促使 Sturm 恢复有理求值；旧 strict/A/A 结果和本轮 65 项紧 work 边界新增拒绝均保留，收益不累加。
- P04 已 COMPLETE / QUALIFIED：接受端点复用，拒绝另五个原型；最终组合 full 细化 p50 改善中位数 36.90%，分配减少 36.05%，默认无新增失败、峰值不增加，局部 API/尾部回退保留。用户已授权继续完成 0.3.0；P05 从原检查点恢复，P06 的 beta 基准工具已实现并合入，P05 原冻结分流计时已完成但原峰值门失败，新 primitive-content 分流已通过 12,608 条数学/默认资源记录，18,912 条独立分配完成，3,152 对峰值均不超过基线；P06 正式采集步骤现已成功结束，完整原件已恢复；矩阵与 basic/core 数学/raw/统计复算已完成，高级面板的完整审阅和有限范围发布接受也已完成。
## 历史观察摘要

以下条目保留各次检查点当时的状态；当前交付结论以上方摘要与下方任务表为准。

- 发布生命周期按相邻三个 minor 安排功能 alpha、详细基准 beta 和首轮优化成熟；0.2 新功能的基准目标为 0.3、首轮优化目标为 0.4。发布检测与 Homelab runner 最终实现 `3557dfe` 已完成真实 CI，28 步/97 项 Python PASS，58 份 CPU 观测完整；独立持久卷跨 runner 销毁恢复按原运行身份通过。最终 monitor 保持 COMPLETE / MONITOR_ONLY，统计 **FAILED（1 failure / 111 uncertainties）**，不能视作性能 PASS 或 RC 资格；此前观测缺失和修复前运行结果保留。基础设施已由 PR #1 合入远端 main `0e4f810`，树与最终实测源码一致；完整来源、边界和收据见 [发布与 CI 记录](../history/cas/2026-10-10-release-lifecycle-and-ci.md#homelab-实际运行观测修复与受限验收2026-10-10)。
- 完整性能 runner 镜像已按批准摘要正式发布为 GAR `v0.1.1@sha256:9bb801b4…`，全部 17 层独立回读、受限 runtime 与临时资源清理 PASS；PR #125/#149 已合并，Helm revision 2 / ACTIVATION_PASS，新 scale set 的镜像与环境摘要一致。镜像启用时 PVC 20 GiB/work 24 GiB 保持不变，后续证据卷扩容见下文；首个 job 已确认实际 imageID 摘要、持久 marker 与当时可用空间，Pulling/Pulled 事件不证明全部镜像层冷拉，容量快照也不代替完整执行预算。此结果不授予 CAS 性能或 RC 资格，证据见 [本轮接续](../history/cas/2026-10-10-v03-integration.md#最终组合验证与完整-runner-正式发布检查点)。
- [CAS PR #2](https://github.com/erthoaers/casxi-cas/pull/2) 的首次 monitor [38111843352](https://github.com/erthoaers/casxi-cas/actions/runs/38111843352) 已完成：工作流 SUCCESS，收据 COMPLETE / MONITOR_ONLY，原始重放一致但分析 **FAILED（1 failure / 153 uncertainties）**。唯一硬失败为 `error_infinite_1` 峰值 `1,895 → 2,023 B`（+6.75%）；Linux 功能与 58 份 telemetry 检查 PASS。该失败检查点曾将 PR 转 draft 并停止合并。原 QUEUED 检查点、失败收据与具体来源保留在 [完成结果](../history/cas/2026-10-10-v03-integration.md#首次新候选-monitor-完成与上下文布局修复工程检查点)。
- 上述峰值增量已定位到新增 `Limits` 字段令 `Context` 增大 32 B，容量为 4 的上下文向量放大为 128 B。修复 `134b292` 已将 `call_frames` 向量头改为首次调用时才分配；Mac 冻结 harness 工程观测为 `2,023 → 1,959 B`，相对原基线仍为 +3.38%。函数边界结果/work 相同，首次函数调用新增 24 B / 1 次分配、复用不重复增加、最终 drop 为零；新 Linux monitor 同样测得 `1,959 B`，已消除这项 +5% 峰值门的硬失败；源码与完整本地功能已验，strict 正式接受仍未取得。
- 新源码的非 development work 审计绑定 24 个案例 / 144 条默认与紧预算记录，原 work 结果不变、53 个归档文件摘要 PASS；`0fb719a` 只更新生产源码身份，没有新增计量豁免。新 monitor [38113959136](https://github.com/erthoaers/casxi-cas/actions/runs/38113959136) 已 COMPLETE / MONITOR_ONLY，原始重放一致，分析 **INCONCLUSIVE（0 failures / 161 uncertainties）**；Linux 功能 33 条命令及 58 份 telemetry PASS。PR #2 随后于 `05:38:34 UTC` 合并；main 自动 monitor [38115443337](https://github.com/erthoaers/casxi-cas/actions/runs/38115443337) 也已完成原始审核，COMPLETE / MONITOR_ONLY / **INCONCLUSIVE（0 failures / 112 uncertainties）**。两次结果独立保留，不以不确定项减少认定已通过统计门。完整来源见 [Linux 结果与合并记录](../history/cas/2026-10-10-v03-integration.md#布局修复的-linux-monitor-结果与合并检查点)。
- 首次 strict [38116825481](https://github.com/erthoaers/casxi-cas/actions/runs/38116825481) 已于 `2026-10-11T06:34:48Z` 以工作流 FAILURE 结束，固定 head `16fa3b7` / baseline `1fb3165`。完整 Linux 功能 72 条命令与 basic 计划冻结 PASS；矩阵准备阶段因 Giac 库身份列表共享引用被 Python/Sage 库列表追加污染而失败，成本/容量预检、正式采样与 RC 资格均 NOT RUN。持久证据 verify / upload 与随后 runner 删除后的独立回读均 PASS；4,170 个文件在 PVC 上完整核验，Actions 重叠 4,128 个全匹配，另 42 个仅在 PVC 核验、没有完整本地备份。限定结论见 [持久证据回读](../history/cas/2026-10-10-v03-integration.md#失败-strict-的持久证据回读完成)。保留旧监控和本次失败，P05/P06 不结案、未建发布 tag，见 [准备失败与修复](../history/cas/2026-10-10-v03-integration.md#首次-strict-准备失败与修复检查点)。
- Giac 库身份引用隔离与提前失败收据修复 `15646fae32d3fe740a345bb263a9d11a9968b0f9` 已经 [PR #3](https://github.com/erthoaers/casxi-cas/pull/3) 于 `07:29:24 UTC` 合并为 `main@0791b79b174ea5a2c9cc97505c5a0480d05565f0`，tree 与已审工具修复完全相同。完整本地功能 72 命令 PASS，Python 实际执行通过 315 项，另有 1 个 setUpClass skip；另行真实 SageMath/Giac 7 项无跳过 PASS。只改四个工具/测试文件，Rust 生产实现、冻结基线和门槛不变。PR monitor [38119721137](https://github.com/erthoaers/casxi-cas/actions/runs/38119721137) 已 COMPLETE / MONITOR_ONLY / **FAILED（1 个 p95 硬失败、171 项不确定）**；`rational_sum_512` 尾部调查确认少量长请求与同二进制跨批波动，但原因未知，失败不降格。工具合并不代表性能接受，详见 [尾部调查](../history/cas/2026-10-10-v03-integration.md#giac-修复-monitor-完成与有理数尾部调查)。
- 合并后自动 main monitor [38121536429](https://github.com/erthoaers/casxi-cas/actions/runs/38121536429) 已完成，COMPLETE / MONITOR_ONLY / **INCONCLUSIVE（0 failures / 136 uncertainties）**；逐 raw 重放一致，58 份 telemetry 与 Linux 33 条功能命令 PASS。独立源码/功能/原件审计 PASS，八个二进制与前次 PR/main 监控完全相同。`rational_sum_512` p95 比 `1.0211`、`dense_rational_8` p50 比 `1.0496`，但各自区间仍跨相应门，本次不确定与前次 PR 的 p95 FAILED 分别保留，不能宣称尾部已解决。诊断报告和未执行的受控计划已归档组件 `artifacts/diagnostics/v03-followup-0791b79/`，见 [新 main 完成结果](../history/cas/2026-10-10-v03-integration.md#修复合并后的-main-monitor-完成与第二次-strict-启动)。
- 第二次 strict [38121567540](https://github.com/erthoaers/casxi-cas/actions/runs/38121567540) / job `114421088238` 已于 `2026-10-11T10:07:39Z` 结束，工作流 FAILURE，正式证据 INCOMPLETE / NOT_QUALIFIED。固定 head `0791b79`、baseline `1fb3165`、release_version `0.3.0` 不变；完整 Linux 功能 72 命令、basic/work review、矩阵准备与 advanced 冻结均通过。独立核验候选 442 / 基线 262 文件与各自 Git blob/tree 相同，功能与准备档案的已列索引哈希通过。advanced 工程成本步骤被模型阻止：最大诊断进程间隔 `5.5234 s` 外推为约 `253.39 h` bookkeeping，得到每批 `120,848.96 s`，超过固定 `7,200 s` 上限；这是工程模型误投影，不是 CAS 实测耗时或数值算法回退。整体成本/容量门和正式采样未运行，规范化/manifest/qualification 因缺正式输入失败，原 NOT_QUALIFIED 不改写。成本模型修复已独立提交并通过源绑定完整本地功能验证；第三次 strict 的两轮完整工程探测已完成且独立成本复算一致，随后整体门因证据容量不足阻断，见下方接续检查点。P05/P06 不结案，未建 tag。本次 durable verify/upload 及删除后独立证据/源码回读均 PASS：PVC 的 35,019 文件全部核验，Actions 的 34,977 文件逐项匹配，另 42 文件仅在 PVC；临时 reader 已清理，详见 [成本准备失败与原件核验](../history/cas/2026-10-10-v03-integration.md#第二次-strict-成本模型失败与准备原件核验)。
- advanced 执行成本修复 `7bbdabb` 已通过 [CAS PR #4](https://github.com/erthoaers/casxi-cas/pull/4) 合并为 `main@5e94d46e5f5fb93192e5e9b7f828370e531aa5a7`，与完整本地 72 命令、442 源文件验证的 tree 相同。PR monitor [38133656744](https://github.com/erthoaers/casxi-cas/actions/runs/38133656744) 工作流 SUCCESS，但统计结果为 COMPLETE / MONITOR_ONLY / **FAILED（2 项 p50 失败、129 项不确定）**：`dense_rational_8` p50 比 `1.066449`、`solve_identity_6` 比 `1.065253`，原件逐哈希与统计重放一致；八个计算二进制与前一 main monitor 相同，失败不改为噪声或接受。合并后 main monitor [38135425509](https://github.com/erthoaers/casxi-cas/actions/runs/38135425509) 已 COMPLETE / MONITOR_ONLY / **INCONCLUSIVE（0 failures / 177 uncertainties）**，独立原始统计、功能与 58 份 telemetry 重放一致，八个计算二进制仍与 PR monitor 相同；dense/identity 两项 p50 比为 `1.047345` / `1.039754`，区间仍跨门，不改写旧 FAILED。第三次 [strict 38135554829](https://github.com/erthoaers/casxi-cas/actions/runs/38135554829) / attempt 1 已于 `15:12:35Z` FAILURE：72 条完整功能与准备来源独立核验通过，修复后的 advanced v2 工程探测及四成本组件 READY；独立重推 54,830 输入 / 48 项算式一致，但总预算因证据空间 `11,103,629,312 B < 18,996,413,804 B` 被阻止。时间和 workspace 检查通过，正式采样 18–21 全部 SKIPPED，原 NOT_QUALIFIED 保留。88,095 个原文件已保存并核验；删除 runner 后的 PVC proof 最初两次创建被自动审批拒绝；用户直接批准后两个 reader 均在固定 600 s 超时，当时完整持久化验收仍未证明，临时 Pod 均已按 UID 清理；之后第三 reader 全链及独审已 PASS，见下方接续。20→40 GiB 修复已形成 [Homelab #151](https://github.com/erthoaers/homelab/pull/151) / [homelab-build #127](https://github.com/erthoaers/homelab-build/pull/127)，本地检查、方案静态复核及 Homelab 8 / build 7 项适用 CI 已全部通过，两 PR 已获批合并，API 配额、卷与实际文件系统扩容至 40 GiB 的后验和独审已通过。用户已批准创建只读容器和清理旧失败证据；实际第二 reader 已采用目录 FD 遍历，但仍在 600 s 超时，最后进度为 80,000 文件 / 3,298,622,781 B；117 文件封存及独立超时身份链核验通过，不能称完整 proof PASS。两旧失败已形成完整可恢复压缩包，本地重复展开清理使可用空间增加约 3.57 GB；限定 PVC 清理已完成 39,197 文件 / 3,522,357,247 B，两空根保留，可用空间增加 3,588,083,712 B，临时 Pod 已按 UID 清理。用户已直接批准 40 GiB 扩容及配套执行；实际扩容验收已通过，新 strict 见下方接续，旧阶段事实见 [成本与容量检查点](../history/cas/2026-10-10-v03-integration.md#第三次-strict-成本复算通过但证据容量阻断) 、[批准与备份记录](../history/cas/2026-10-10-v03-integration.md#用户批准只读容器和旧失败证据清理后的检查点) 及 [PVC 清理完成](../history/cas/2026-10-10-v03-integration.md#两次旧失败-strict-的证据盘清理完成)。
- 第三 reader 的完整只读 proof 与扩容后的全量重读、容量和 UID 清理均经独审 PASS：88,137 文件 / 4,575,771,723 B 保持，40 GiB 卷实测可用约 33.29 GiB；原两个 600 s 超时保留。两份扩容 PR 已合并，新 [strict 38169945173](https://github.com/erthoaers/casxi-cas/actions/runs/38169945173) / attempt 1 已在固定 main `5e94d46`、baseline `1fb3165`、version `0.3.0` 启动，尚无发布资格；见 [扩容验收与新运行](../history/cas/2026-10-10-v03-integration.md#40-gib-实际扩容验收与新-strict-启动)。
- 扩容后的 strict `38169945173` 已于 `2026-10-12T05:40:26Z` 终态 FAILURE，job 实际 9 h 46 min 05 s。容量门和补充采集 19–21 SUCCESS，主成对统计 INCONCLUSIVE；矩阵导出因符号链接与实际路径混用失败，随后 manifest/qualify 缺输入而失败。durable verify SUCCESS，upload 报 `Maximum call stack size exceeded`，Actions artifacts 为零。随后固定 RO subPath 恢复的 193,574 文件 / 9,097,391,613 B 全部与原 inventory 和四顶层原件一致，临时 Pod 已按 UID 清理。候选 442 / 基线 262 源文件已恢复，显式本地路径映射后的主统计、72 功能及 telemetry 复算一致，历史 INCONCLUSIVE / 0 failures / 207 uncertainties 不改写；完整补充审阅仍未完成。见 [终态与耗时](../history/cas/2026-10-10-v03-integration.md#扩容后-strict-终态完整日志与实际耗时) 及 [完整回收与主复算](../history/cas/2026-10-10-v03-integration.md#旧-strict-完整回收主统计复算与-ci-合并)。
- 协调仓已将固定 `2625d297c5d1043088c426890410beac617b2dfe` 推送至独立分支 `docs/cas-v03-validation`，并建立 [casxi-build draft PR #2](https://github.com/erthoaers/casxi-build/pull/2)：OPEN / draft，base `d73e2c6`，43 文件（40 文档、3 跟踪校验脚本）及已提交 F24–F31 移交；另一个工作树的 5 个 0.4 草稿未纳入。绑定前一提交 `a3f8b46` 的 128 文档 / 16 跟踪测试及完整 diff 检查 PASS，随后 `2625d29` 单句状态修正的文档/暂存检查再次 PASS；PR 回读未返回检查项，不称远端 CI 通过。本次只发布协调草稿，strict、P05/P06 与正式版本资格仍按上述未完成边界，见 [草稿 PR 与验证记录](../history/cas/2026-10-10-v03-integration.md#协调记录远端草稿-pr-已建立)。
- P04 验收协调起点 `34175809cfbc7ddb54644f7e590f20e546cd6050`；实现和原始证据位于独立 CAS 工作树，本仓保存限定结论。后续功能提交需独立整合与组合回归，不能沿用旧时长。P04 当次未执行远程发布或 Linear 同步；此次历史标签与 CI 分支的独立发布见上述记录，不改变旧成绩。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| cas/P00 | COMPLETE | PASS | 47 组独立答案/边界、原生计时与分配分离、阶段存活量、200 次运行中取消和五类函数采样；仅主机合成负载 |
| cas/P01 | COMPLETE | PASS | 完整请求、分配与峰值优化通过冻结门；相邻规模热点、代码生成及汇编准入评估完成；自定义汇编与设备验收仍未执行 |
| cas/P02 | COMPLETE | PASS | 56 组独立语料、原生与分配各 33,600 次观测、800 次运行中取消及 14 份真实函数栈；形成优化次序，仅主机画像 |
| cas/P03 | COMPLETE | QUALIFIED | 三项工程采用与组合回归完成，T16 PASS，建立最新功能基点上的 116 项新基线；历史 strict 失败和 A/A 证据不足保留，采用不代表所有负载非退化，公共分母仍排除 |
| cas/P04 | COMPLETE | QUALIFIED | 路径/热点、六个独立原型、采用/拒绝与冻结功能基点上的组合全负载验收完成；交付归属 0.3.0；仅端点复用进入默认，65 项紧 work 拒绝及局部 API/p95 回退保留，见 [根验收](../history/cas/2026-10-10-p04-p05-completion.md) |
| cas/P05 | COMPLETE | QUALIFIED | 根 agent 接受首轮矩阵优化和精确主分支的组合移交；1,576 请求全量原件/数学、130 成对案例层、资源/生命周期/取消已审阅。rank full p50 约 +8.73% / +2.24 μs 等局部回退明确接受，旧 FAILED 不改写；仅声明主机范围，见 [最终审阅](../history/cas/2026-10-10-v03-integration.md#高级原件审阅完成与-030-发布决定) |
| cas/P06 | IN PROGRESS | QUALIFIED | 0.3 已审阅的 beta 基准范围限制保持；0.4 阶段首轮候选实验完成（T05），整合提交 `2203c68` 在 Homelab 的全量自身配对达标（T06 进行中）。六组热点缺口的阶梯语料与默认预算声明已在整合分支，但 Callgrind 未采集（T01/T02）；证书存储缺 matrix 采集器接入与真实归档验证（T07）。整合提交已合入 `main@0d919e7`，见 [0.4 性能责任记录](../history/cas/2026-10-12-v04-performance-responsibilities.md) |
| cas/P07 | IN PROGRESS | NOT RUN | 0.3 引入的 F24–F31 矩阵与线性代数扩展批次；2026-10-12 立项并开始 T00–T02 的语料、方法清单与采集工具，正式采集、参考支持与审阅尚未执行；详细基准属 0.4、原定 0.5 的首轮优化（T05–T06）因 2026-10-13 起性能节奏暂停而不再排期，见 [0.4 性能责任记录](../history/cas/2026-10-12-v04-performance-responsibilities.md) |

## 已执行任务

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| cas/P00/T00 | COMPLETE | PASS | 38 组成功、9 组错误的确定性生成语料，独立整数/Fraction 和闭式多项式答案；验收时 debug/release 各 19 项集成测试及 1 项 doctest，见 [画像验收](../history/cas/2026-10-09-resource-profiles.md) |
| cas/P00/T01 | COMPLETE | PASS | 3 轮、每成功算例各 600 次原生/分配观测；阶段存活量和销毁后申请保留量；200 次运行中取消，测量开销单独保留 |
| cas/P00/T02 | COMPLETE | PASS | 五类本机调用栈叶采样、编译器/源码/夹具/二进制身份和优化准入门；没有以分项计时代替函数自身成本 |
| cas/P01/T00 | COMPLETE | PASS | 整数构造与算术避免冗余约分；470 组独立边界答案、原有预算/错误与工作量一致；五组对照覆盖 38 例，目标相邻规模和非目标回退门通过，见 [整数路径验收](../history/cas/2026-10-09-integer-paths.md) |
| cas/P01/T01 | COMPLETE | PASS | 系数累加、交叉约分、有界字面量转换和内联操作数栈通过全部 38 例冻结门；稠密存储原型因峰值门未采用，见 [最终优化验收](../history/cas/2026-10-09-m02-optimization.md)；[此前失败](../history/cas/2026-10-09-coefficient-memory.md) 保留 |
| cas/P01/T02 | COMPLETE | PASS | 最终二进制的六规模三轮自身采样与代码检查完成；GCD/右移通过热点筛选，便携参考、CPU/ABI、越界/抢占及整机收益门已定义；实际汇编和 Pi 5 准入 NOT RUN，见最终优化验收 |
| cas/P02/T00 | COMPLETE | PASS | 13 类成功负载各四规模及 4 类错误，独立因子/根/域答案；测量器拒绝缺失、污染及生命周期异常，见 [代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) |
| cas/P02/T01 | COMPLETE | PASS | 每例每模式 3 轮共 600 次观测，七阶段分配/峰值/释放、work 与工具开销；四类各 200 次取消，十万位细化 API 返回 p99 约 16.09 ms 的边界单独保留 |
| cas/P02/T02 | COMPLETE | PASS | 七类相邻规模共 14 份原生函数栈和源码/二进制哈希；比较规范化、有限域临时存储与 GCD/右移候选已排序，尚无本轮生产优化收益或设备汇编验收 |
| cas/P03/T00 | COMPLETE | PASS | 比较候选通过独立顺序、所有选定 work/位数边界与错误优先级检查；生产收益验收另归 T02，见 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) |
| cas/P03/T01 | COMPLETE | PASS | 有限域候选通过 600 组独立商余/GCD、全部选定不足额度与旧路径对照、全量回归和参考 CAS；完整性能验收另归 T02 |
| cas/P03/T02 | COMPLETE | FAILED | 历史比较五对未达标，存储十五对仍有两个错误 p95 失败；旧门结果保持 FAILED，工程采用与组合改由明确授权的 T16 完成 |
| cas/P03/T03 | COMPLETE | FAILED | 三项独立实现、功能和全负载测量完成；条件/预计算目标 p50 慢约 1%–4%，缓冲本轮快约 13%–16%且分配减少约 56%–57%，仅缓冲本轮全门 PASS |
| cas/P03/T04 | COMPLETE | FAILED | 全部功能 PASS；近邻根小整数交叉积命中约 87%–89%，位长零命中；目标 p50 仅改善约 2%且 p95 回退，完整门 FAILED |
| cas/P03/T05 | COMPLETE | FAILED | 三项数学及全负载观测完成；整数符号快约 52%–55%，仅 work 契约阻止采用；公共分母另有控制/峰值失败，二次隔离快约 13%–18%但契约与错误 p95 失败 |
| cas/P03/T06 | COMPLETE | FAILED | 七项各 29 步功能/参考验证 PASS、全部 56 例及四类取消收齐，证据完整性 PASS；本轮全门 1 PASS / 6 FAILED，保留全部失败与历史边界，见 [七项实验记录](../history/cas/2026-10-09-algebra-experiment-series.md) |
| cas/P03/T07 | COMPLETE | PASS | 整数符号新资源契约、高次数/高位数与不足预算/优先级通过；29 步、debug/release 各 118 Rust 与 34 Python PASS；完整性能结果另见 T10 |
| cas/P03/T08 | COMPLETE | PASS | 首个有限端点才准备、原子失败/复用/更严接收限制通过；29 步与各 121 Rust PASS，近邻根/细化目标快约 51%–63%，count 规模 8 峰值恢复基线；限当前 56 例 |
| cas/P03/T09 | COMPLETE | QUALIFIED | 27 组/324 进程及 460,800 观测收齐并独立重算；完整 A/B 与部分 A/A 错误尾部越门，说明上下文敏感，未建立分配器因果或采用资格 |
| cas/P03/T10 | COMPLETE | FAILED | 两候选全量参考 PASS，六对完整负载及四类取消收齐；整数 1 个错误 p95 失败、按需分母时间/峰值 PASS，该次未覆盖的压力取消/外部语料现见 T12/T13；历史见 [新契约与尾部验收](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) |
| cas/P03/T11 | COMPLETE | PASS | 2,325 个不同多项式、11,625 请求，固定来源/许可/分组/40 性能对；独立系数与分组审计、生成复现、框架与 29 步回归 PASS，具体测试结果另归 T12 |
| cas/P03/T12 | COMPLETE | FAILED | 五版 58,125 请求无错误答案/未验证项；公共分母在保留集 T64 的 roots/solve 由成功退化为超限。四候选各完成 40 项请求的六对对照，均有时间回退，公共分母另有两项峰值退化，见外部语料记录 |
| cas/P03/T13 | COMPLETE | FAILED | 数学/资源与 29 步回归、旧 56 例完整输出一致性 PASS；细化取消 p99 从 98.9 ms 降至 37.9 us，旧正常负载仍有一项 p95 回退，扩展对照也未过门，该次候选未采用 |
| cas/P03/T14 | COMPLETE | QUALIFIED | 前瞻工具与新 64 例验证完成；固定 48 对 × 3 测量入口的 A/A 收齐，232 指标中 114 PASS、118 证据不足。本轮有限实验已完成，测量资格未建立；A/B、分配与取消 NOT RUN，该次候选未采用，见 [校准记录](../history/cas/2026-10-09-prospective-performance-acceptance.md) |
| cas/P03/T15 | COMPLETE | QUALIFIED | 47 项工具测试、150 命令及 450 原始文件完整性通过；24 对同基线、四块六排列及全部 116 请求收齐并独立复算。外部首样本尾部权重 43.87%，实际后/先 p95 中央 90% 为 -38.85%～+104.02%；没有统一顺序方向或已验证系统因果，未建立新的采用资格，见 [尾部与时序诊断](../history/cas/2026-10-09-tail-order-diagnostics.md) |
| cas/P03/T16 | COMPLETE | PASS | 三项优化提交 `7e08e1d`；41 步、debug/release 各 221 Rust、34 Python 与四类参考 PASS；11,945 外部/已知回归请求无新增错误或超限，116 项新基线、69,600 原生/37,200 分配及 800 取消完整，所有请求堆释放。ACCEPTED 工程采用，旧 strict 失败不改写，见 [整合记录](../history/cas/2026-10-09-integrated-algebra-kernels.md) |
| cas/P03/T17 | COMPLETE | QUALIFIED | 相同 96 请求与五种实现、25 进程和 82,400 观测完整；精确证书、身份与独立统计复算 PASS。限已揭示的主机完整请求，直接 FLINT 只测 28 项分解；全压力重复计时、纯内核和内存比较未运行，见 [参考库比较](../history/cas/2026-10-09-reference-library-comparison.md) |
| cas/P03/T18 | COMPLETE | QUALIFIED | Giac 补充 114 项边界/输入核验与六实现 508 组精确证书 PASS；固定 36 进程、121,920 观测收齐，508 项 p50/p95 和 3,048 项分批 p50 复算一致。限指定版本和主机完整请求，全压力、纯内核及跨库内存未测，见 [Giac 比较](../history/cas/2026-10-10-giac-reference-comparison.md) |
| cas/P04/T00 | COMPLETE | PASS | 固定源码/库和精确证书；822 项预检通过，Casxi 插桩前后输出/work 一致，Giac 开启版匹配原库、关闭版独立验根；见 [路径检测](../history/cas/2026-10-10-giac-path-diagnostics.md) |
| cas/P04/T01 | COMPLETE | QUALIFIED | 固定八批 76,800 观测、384 组请求统计与 3,072 组分批中位数核对，12 份函数栈完成；细化组关闭 Newton 的 p50 仅增加约 0.52%，重复约分为首要候选热点；宿主干扰和插桩边界保留 |
| cas/P04/T02 | COMPLETE | QUALIFIED | GCD、整数 Sturm、单因子符号与端点复用各自完成数学/默认及紧额度/T64/取消、八组原生与独立分配实验；接受端点复用，另三项因新增默认失败拒绝，见 [根实验记录](../history/cas/2026-10-10-p04-p05-completion.md) |
| cas/P04/T03 | COMPLETE | FAILED | Descartes/Mobius 连分式与保区间 Newton 完成独立实验和精确证书；前者有 366 项默认新增失败，后者 48 项高精度目标每批慢超过 5%，均拒绝本轮原型，成熟算法启发式并未据此被否定 |
| cas/P04/T04 | COMPLETE | QUALIFIED | 代码 `988dc2d`；50 步全部参考及新增回归后的 28 步通过，默认完成集合相同、T64 与 1,600 次取消完成；八组 659,456 原生/6,816 分配观测独立复算一致，full 细化 p50 改善 36.90%、分配减少 36.05%；紧额度/API/尾部边界保留，P04 关闭后暂停 |
| cas/P05/T00 | COMPLETE | PASS | 冻结新 0.2 功能提交 `1fb3165`；核对历史矩阵模块相同而 Context/其他性能源码不同，明确完整/API 请求、精确 QQ/完整仿射证书与适配边界，见 [矩阵记录](../history/cas/2026-10-10-matrix-performance.md) |
| cas/P05/T01 | COMPLETE | PASS | 1,059 个原矩阵 + 32 个新保留矩阵，合计 6,725 请求；固定种子/哈希/分组、Fraction/排列定义与解空间完整性检查；392 项计时请求，已知 332 例另作回归，压力与默认拒绝单列 |
| cas/P05/T02 | COMPLETE | QUALIFIED | 历史 v1 四版本资源/生命周期/取消保留；最终源绑定矩阵面板已复算 2,395 资源限制、480 取消、384 生命周期观测。基线 guarded-29/det 超时与压力未跑项如实保留，根 agent 接受限定组合基线，见 [最终审阅](../history/cas/2026-10-10-v03-integration.md#高级原件审阅完成与-030-发布决定) |
| cas/P05/T03 | COMPLETE | QUALIFIED | 历史六实现 12 批 / 72 进程 / 7,209,504 原生观测和新增 80 请求五参考精确证据保持原来源；最终组合数学已审，不把旧跨库时长转记为新组合性能，参考仅作背景 |
| cas/P05/T04 | COMPLETE | QUALIFIED | `6e18830` 的行列式消元保持采用；Bareiss v1、按行清分母、scratch 转移分别完成实验并拒绝，原分流八批计时完成，43 个目标各批 p50 改善，但 5 个目标峰值回退；新 primitive-content 准入通过全 1,576 请求两层/两预算/两来源的 12,608 条数学记录，18,912 条独立分配完成、3,152 对峰值均不超过基线，P05 独立源树与最终组合完整功能入口已通过；本次 Linux 功能/准备索引与固定源码独立核验通过；第三次 strict 成本组件 READY 后由容量门阻断，扩容已验收，新 strict `38169945173` 的矩阵采集步骤 SUCCESS，旧导出/资格失败保留；正式原件已回收，新来源绑定派生目录完成 130 成对案例层及 1,576 请求全量原件/数学/统计/资源复算，rank full p50 比 1.087305 的历史失败和噪声不确定保留，根 agent 已单独接受局部回退并完成 P05 最终发布审阅，旧失败保留 |
| cas/P05/T05 | COMPLETE | QUALIFIED | 最终组合原件/数学/资源审阅与精确 main 功能完成，根 agent 按报告取舍接受 `8705d966` 并固定 `v0.3.0`；218 Rust 与两 Cargo 文件、八主基准二进制与完整补充来源对应，未扩张为所有工具/宿主同一 |
| cas/P06/T00 | COMPLETE | PASS | 原源码、语料、运行时和 13 能力 / 15 组覆盖矩阵全绑定；声明、实际结果、支持与未支持分别记录，2,624 案例层完整复算 |
| cas/P06/T01 | COMPLETE | QUALIFIED | 0.3 已审阅的数学、时间/内存/资源/取消保持；complex、number_fields、real_algebraic、real_sets 的相邻规模阶梯已加入语料，2026-10-13 在 Linux runner 上对整合源码采集，四组各录到两个相邻规模的 Callgrind 画像，15 组 30 份全部 RECORDED，原件逐成员核对、覆盖在本机重算一致。限定：一次运行、成本探针未通过、重放未在第二台机器复跑，见 [采集结果](../history/cas/2026-10-12-v04-performance-responsibilities.md#advanced-套件画像采集的结果与复核) |
| cas/P06/T02 | COMPLETE | QUALIFIED | equations、systems 两组的相邻规模热点已在同一次 runner 采集中录到（`f-solve` 0/1、`msolve` 3/4）；numerics 的 63 个默认预算拒绝改为显式声明、扩大预算配对承担成功证据，声明差异 0，默认预算下正常独立实例 49 个（下限 48）。限定同 T01，见 [采集结果](../history/cas/2026-10-12-v04-performance-responsibilities.md#advanced-套件画像采集的结果与复核) |
| cas/P06/T03 | COMPLETE | QUALIFIED | 批次 C 的符号分析、整数、ODE、用户函数分层原件/数学/资源及各两规模热点已审阅；支持方法与未支持范围保持，首次优化仍归 0.4 |
| cas/P06/T04 | COMPLETE | PASS | 固定原引擎/适配器/后端和输入的 6,018 supported 单元完整原始输出重放，7,102 unsupported 单元保留，reference failures 为零；外部计时只供参照，通用历史证书导入器仍未实现 |
| cas/P06/T05 | COMPLETE | QUALIFIED | 三个首轮候选（二进有理数归一化、截止时间时钟轮询、二进除法与求值点规范化）各自独立分支并在运行前登记目标；Homelab runner 上一次性完成 A/A 与四组成对比较，五组契约变化均为 0，三个候选与组合全部达标：numerics 组中位比 0.199，全体 full 层中位比组合为 0.685，524 个计时案例无一变慢。限定：每档前 2 例的子集（532 个输入）、仅一次运行、无 Callgrind；候选 D 使 integers 组中位比升至 1.010，主套件 `resources` 的跨运行比较约 +1%，留待 T06 复核；未作采用决定，见 [运行结果](../history/cas/2026-10-12-v04-performance-responsibilities.md#homelab-运行结果与候选结论) |
| cas/P06/T06 | IN PROGRESS | QUALIFIED | 整合提交 `2203c68` 完整功能验证 85/85 通过并经 PR #8 合入 `main`；Homelab 全量同轮配对（1,436 输入）契约变化 0、全体 full 层中位比 0.659、无输入变慢；画像基线（参考引擎与 Callgrind）已于 2026-10-13 在 runner 上采集并核对。依赖的 T07 未完成，故不关闭，见 [采集结果](../history/cas/2026-10-12-v04-performance-responsibilities.md#advanced-套件画像采集的结果与复核) |
| cas/P06/T07 | IN PROGRESS | QUALIFIED | 证书存储、导出与导入已合入 `main`；advanced、basic/core 与 matrix-extension 套件可用。2026-10-13 首次在真实完成的 Linux 归档上导出具备发布资格的存储（5,460 条），本机 `verify` 通过。缺旧 matrix 采集器的接入，以及在 runner 上以该存储复跑观察命中，见 [采集结果](../history/cas/2026-10-12-v04-performance-responsibilities.md#advanced-套件画像采集的结果与复核) |
| cas/P07/T00 | IN PROGRESS | NOT RUN | 八个能力族的覆盖矩阵与方法清单编制中；功能移交 `0c5f0c5`、已发布 `8705d966` 与当前 `main@d87d2bc` 的逐文件差异核对尚未登记 |
| cas/P07/T01 | IN PROGRESS | NOT RUN | F24–F29 精确矩阵扩展的语料、阶梯与采集工具在独立分支实现中；未做正式采集 |
| cas/P07/T02 | IN PROGRESS | NOT RUN | F30–F31 数值与稀疏矩阵的语料、阶梯与采集工具在独立分支实现中；未做正式采集 |

P04 的全部有限实验与组合移交已完成，证据见 [根验收与矩阵检查点](../history/cas/2026-10-10-p04-p05-completion.md)。用户已恢复 0.3.0 剩余工作；P05 按精确 stash 身份与恢复说明接续，原暂停记录保留。P06 的原件审阅与限定发布接受已经完成，T01/T02 热点缺口及 0.4 优化仍开放；本轮整合入口见 [0.3 接续记录](../history/cas/2026-10-10-v03-integration.md)。

## 下一步

0.4 的性能责任按 [0.4 性能责任记录](../history/cas/2026-10-12-v04-performance-responsibilities.md) 推进。首轮候选实验（T05）完成；整合提交 `2203c68` 的功能验证与 Homelab 全量自身配对达标，并经 PR #8 合入 `main@0d919e7`（T06 进行中）。尚未完成：

1. 参考研究工作流的改造：让它识别 `matrix-extension` 套件、新的 1,436 输入语料与证书存储，并把新套件纳入执行预算与证据容量模型；这是下面第 2、3 项的前提，预计需要在 runner 上迭代。
2. cas/P06/T01–T02 与 T06 的画像基线：在 runner 上对整合提交重新冻结并采集 advanced 套件（含 Callgrind 的 30 个热点案例与参考引擎），关闭六组热点缺口。
3. cas/P07/T01–T04：矩阵扩展套件 757 个输入的全量冻结/采集、Callgrind、参考比较与审阅；`release-policy.json` 是否登记八个能力在此阶段决定。
4. cas/P06/T07：matrix 采集器的证书接入，以及在一份真实完成的 Linux 研究归档上的导出与命中验证。
5. 候选 D 在通用整数/有理数路径上约 1% 回退的成因复核；更快的多精度 GCD 与 QIR 留作后续候选。
6. 0.4 候选的 RC 与发布审阅：上述性能责任收口并在精确候选上完成两条主线的审阅之后才评估。

用户已许可在 Homelab 上运行实际性能测试，本轮为此推送了 `ci/advanced-pair-study` 与 `perf/v04-integration` 两个分支并触发两次工作流；用户随后决定合并，整合分支已经 PR #8 合入 `main`；标签、发布与 Linear 同步仍需单独授权。默认预算拒绝不是成功样本，未支持参考单元不排名；0.3 发布接受的范围限制在收口前继续有效。

所有临时 reader/reviewer/resize/cleanup 均已按 actual UID 清理；本轮未重复性能采集、未删除更多原件。旧 strict 的原件仍在 PVC，完整临时展开不冒充长期备份，新 main 的完整 Actions 原件已核验，但未额外做 runner 销毁后的 PVC reader。协调记录推送及 PR #2 合并已获用户明确批准，先前自动审批拒绝保留为历史；执行结果以远端 PR 回读为准，不再作为当前授权待答边界。实际标签与审阅证据见 [最终记录](../history/cas/2026-10-10-v03-integration.md#高级原件审阅完成与-030-发布决定)。

## 历史检查点

当前 0.3.0 性能开发检查点见本页开头；cas/P03/T16 记录历史组合。以下概述和收据描述 P02 及相邻历史实验，保留当时功能边界；`5153ed4` 是历史功能基点，当前已提交能力读功能主线和对应提交技术文档。

P02 历史检查点中的 `casxi-cas` 是普通 Rust `std` package，提供库、`eval`、`expand`、`diff`、`simplify`、`subs`、`divrem`、`gcd`、`cancel`、`at`、`factor`、`squarefree`、`roots`、`count-roots`、`refine`、`solve` 一次性命令及 `repl` 连续交互入口。该检查点使用 `num-bigint` 0.4.8、`num-rational` 0.4.2、`num-traits` 0.2.19，依赖由 Cargo.lock 固定。解析结果采用私有后序节点数组，多项式采用独立稀疏表示；符号结果是私有有界树，不强制展开或使用全局缓存。有理函数的非零条件随值保存和复用；因式分解拥有独立的系数、首一因子与重数，完整分解和平方自由结果类型分开。实根是拥有式精确值，包含重数与可细化的有理隔离区间。方程解集区分空集、有限实根和原允许域内恒等成立，精确保留所有源定义域条件；根/根数/解集可存储和查询，根与解集可继续细化，不能隐式用于标量算术。环境中的名字按当前快照解析一次，赋值完成计算与预算检查后才提交，旧结果拥有独立数据。数学/公开接口语义以实现仓库技术文档为准。

主机环境为 Rust/Cargo 1.99.0、arm64 macOS 26.5.2。基础实现见 [启动验收](../history/cas/2026-10-09-bootstrap.md)，画像与优化历史分别见 [画像验收](../history/cas/2026-10-09-resource-profiles.md)、[整数路径验收](../history/cas/2026-10-09-integer-paths.md) 和 [P01 优化验收](../history/cas/2026-10-09-m02-optimization.md)。符号、分式、环境、分解与实根分别见 [F01 验收](../history/cas/2026-10-09-symbolic-expressions.md)、[F02 验收](../history/cas/2026-10-09-rational-functions.md)、[F03 验收](../history/cas/2026-10-09-calculation-environment.md)、[F04 验收](../history/cas/2026-10-09-polynomial-factorization.md)、[F05 验收](../history/cas/2026-10-09-real-roots.md)。历史 [方程及 v0.3 验收](../history/cas/2026-10-09-real-equations.md) 绑定 99 个源码文件：debug/release 各 8 项单元、93 项集成及 7 项 doctest，共各 108 项；11 项 Python 测试、180 组独立方程与 1,880 个定义域样本、两个构建各 256 次方程/288 次实根/344 次分解 SymPy CLI 对照、全部旧回归及新增 16 组方程/会话基线通过。SymPy 仅位于组件自己的验证环境，生产依赖不变。新基线不构成 P01 冻结相对性能门的再次验收；历史加速比例不直接推广到当前二进制。调研与性能支线见 [成熟数值库与 CAS 优化方法](../../docs/research/cas-optimization.md)。

[新增代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) 绑定 P02 时的 107 个源码文件，debug/release 各 109 项 Rust 测试、17 项 Python 测试及完整验证入口 23 步通过。该次生产源码、锁定依赖与原算术测量器未变，F06 的参考 CAS 结果作为历史证据保留，画像时没有重跑 SymPy。新画像区分请求堆字节、阶段存活量和真实调用栈：近邻根的 GCD/右移叶占比约 64%–68%，多无理根的分配器叶占比约 22%–27%；当时测量发现的细化取消长延迟尚待生产优化，后续独立实验与本次整合分别见 T13/T16。所有测量范围内分配最终释放，不据此推定 RSS 或硬内存上界。

此前的 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) 交付对照工具：当时 109 个源码文件、debug/release 各 109 项 Rust 测试和 22 项 Python 测试通过。比较实验保留在 `perf/rational-comparison-candidate` / `b795a6f`，存储实验保留在 `perf/algebra-comparison-storage` / `37a4542`；该次均未验收为生产优化。全部原生/分配样本保持 work 一致和最终零保留，失败门与追加测量一并保留。有限域实验另有 29 步完整入口及三类 SymPy 对照通过，当时生产算法仍使用 P02 的冻结实现。

[七项独立实验](../history/cas/2026-10-09-algebra-experiment-series.md) 从同一生产基线分别完成条件约简、固定模数预计算、缓冲复用、比较快速路径、整数符号、公共分母及二次隔离。各候选完整功能入口与三类参考 CAS 均 PASS；五组交替对照合计 784,000 个原生、156,800 个分配及 56,000 个有效取消观测，源码/提交/日志/二进制完整性 PASS。缓冲候选本轮通过完整门，但相同实现的历史错误尾部失败未被消除，取消尾部也不构成普遍改善。整数符号的全部时间/内存门通过，24 个负载 work 变化使采用门 FAILED；公共分母和二次隔离的契约与其他失败单列。全部候选当时保留在独立本地分支，未组合，也未改变默认生产实现；本次工程接续另见 T16。

[新契约与尾部接续](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) 已完成独立数学/资源审阅、源绑定计量资格与两条六对完整实验。整数细化改善约 50%–54%，唯一错误控制 p95 增加 396.5 ns 超过 209 ns 门；按需公共分母四目标改善约 51%–63%，全 56 例时间/峰值门通过。缓冲尾部完整矩阵中 A/A 也出现回退，不能据此豁免 A/B 或旧十五对失败。该次全部细化取消停在准备缓存前的 work=23；宽度比较路径已由本轮独立实验接续。该次 56 例由少数参数化家族组成，重复样本不代表问题多样性；随后扩展语料已完成，具体结果与采用限制见本页任务表及外部语料记录。

本性能支线尚无系统 EL0/IPC 集成、硬资源隔离、并行代数算法、CAS 汇编后端或 Pi 5 验收。旧 P02 记录中积分、不等式、实复代数数、复根及多变量代数的“未实现”属于历史范围；`5153ed4` 已包含这些方向中的已提交功能，具体支持范围和剩余缺口以功能主线及该提交技术文档为准，不在此重复整套功能状态。单变量分解的经典重组可能需要指数级工作；有理 Sturm 余式存在系数增长，近邻根需要多轮细化。超限返回错误，不返回伪完整结果。环境仅在内存中持续，版本限于单个环境实例；会话/作业身份及异步旧结果过滤仍由未来调用方负责。R02 的主机数学基础与画像已闭环，但 R03、完整 CAS 和最终 CAP 目标保持各自验收；逻辑额度不是 RSS/硬内存限制，协作检查不是最坏取消时延保证。

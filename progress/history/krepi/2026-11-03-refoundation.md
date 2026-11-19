---
kind: founding
date: 2026-11-03
projects: [krepi]
adrs: [ADR-0017]
---

# krepi 重新立项（2026-11-03）

- 日期：2026-11-03（America/Los_Angeles）。
- 依据：负责人在本会话中审阅 System 全计划复核后作出的决定，见 [ADR-0017](../../../docs/decisions/0017-krepi-refoundation.md)。
- 基线：复核读取 casxi-build main@28a9f5b、casxi-system main@154566a、casxi-cas main@29226d1。本批协调文档在 casxi-build 的 `docs/krepi-refoundation` 分支上起草，起点为 main@4a1cd1c。casxi-system 的冻结点为 main@ec8305c，它与 154566a 之间 `src/` 没有提交。
- 性质：规划记录。本次不执行任何实现任务，不授予任何 PASS。

## 复核

复核在本会话中完成，产出一份中文 HTML 报告。报告保存在会话的临时材料里，没有入库；它的结论写进了 ADR-0017 的背景、[目标全集](../../../plans/krepi-target-scope.md)（DR01–DR48 与 0.2–0.5 阶段内容）、[旧编号对照](../../../plans/krepi-id-migration.md) 与本记录的教训表。

- **范围**：System 计划的全部 31 个里程碑（已结案的 M00–M03，以及 M04–M20、V00–V09）和 226 个六列任务行，状态取自当时的 System 状态页。需求分四类：产品能力目录 CAP-01–23 与内核形式化目标；跨项目阶段 R00–R06 与接口清单 IF-01–22；ADR 写定的约束；实现中发现的需求，从 ADR-0001–0016、`progress/history/system/` 的历史记录与状态页发现登记中整理出 48 项。
- **方法**：依赖深度与移交数由脚本从计划任务表解析。依赖深度只计未完成任务构成的链，含自身，整里程碑引用按该里程碑的全部任务展开；移交数是其他里程碑任务“不含”列中点名该任务的条目数。
- **局限**：没有运行任何测试、证明门或实机；硬件收据在 Git 忽略的目录里，本地没有；两个仓库是浅克隆；CAS、UI、硬件项目的计划没有逐项审查；阶段划分没有估算工期。

### 主要发现

ADR-0017 的背景列出了总量。另有以下几项：

- **范围错位**：COW、文件映射与 MAP_SHARED、共享与 PI futex 这些内核机制放在 system/M10；平台 ABI v1、全平台验收、性能准入与整机热能放在 system/M14；威胁模型在 system/M18 后期。
- **隐性长杆**：system/M18/T00 经 system/M15/T07 卡住 CPython、Lean 与本机工具链；system/M12/T02 卡住 system/M10/T03、system/M13/T01 与 system/M14/T05；`casxi-ui` 未建仓，卡住 R04。
- **R03 链**：system/M15/T00 → T08 → T09 → T01 → T02 → T03 → system/M09/T04。其中 system/M15/T01（64 进程容量）与 system/M15/T02（动态线程）经 system/M15/T03 带入，R03 本身用不到。
- **单核先行**：system/M15 只验单核，跨核行为集中在 system/M08/T07 一行纲要，它收到 7 项移交。
- **覆盖矩阵**：CAP-14、CAP-16、IF-07 没有任务；CAP-13、CAP-22、CAP-23、IF-10、IF-22 的任务放错了层或依赖；48 项实现中发现的需求里，缺失的是 DR11（固件一致性约定未写进可信基），错位的是 DR05（大映像装载依赖可写文件系统）与 DR20（SMP 与设备 profile 互斥成环）。
- **过程类缺口**：DS-16 偶发 panic 没有缺陷任务；实现仓库文档漂移没有任务；Linear 既未同步也未停用。

### 做法与选择

报告给出三种做法：A 全量重建，现行编号全部归档冻结，按新编号重写；B 保留全部编号，只加阶段门表与覆盖矩阵；C 混合，已结案、进行中和已细化的任务保留编号，122 个纲要行迁入目标全集，新工作按阶段编号。报告推荐 C。负责人选择 A，并决定代码在新仓库一并重建，阶段从 0.1 起编号（报告第 4 节的 0.2–0.6 依次对应 krepi 的 0.1–0.5）。

报告还列出不论选哪种做法都要先做的五件事。在 [0.1 计划](../../../plans/krepi-0.1.md) 中：CI 与固定工具链由 krepi/0.1/F00/T01、F00/T02 承担；ADR-0013 决策 6 的暂停随重新立项取消；连接方式、POSIX 层架构、威胁模型与电源管理四个决策分别在 F01/T04、F01/T02、F01/T00 与 F01/T05。另外两件（解开 OD-09 环、拆分 system/M15/T03 以缩短 R03）是对旧任务行的修改，随计划冻结不再执行。

## 落地

### 规划文件

| 文件 | 内容 |
| --- | --- |
| [ADR-0017](../../../docs/decisions/0017-krepi-refoundation.md) | 重新立项的决策、取舍与复核条件 |
| [plans/krepi.md](../../../plans/krepi.md) | 项目总则：编号规则、阶段索引、规则与护栏 |
| [plans/krepi-0.1.md](../../../plans/krepi-0.1.md) | 0.1 阶段计划：8 个里程碑、37 个任务与推进队列 |
| [plans/krepi-target-scope.md](../../../plans/krepi-target-scope.md) | 目标全集：DR01–DR48 与 0.2–0.5 阶段内容，不分配编号 |
| [plans/krepi-id-migration.md](../../../plans/krepi-id-migration.md) | 旧 system/… 编号的去向 |
| [progress/projects/krepi-0.1.md](../../projects/krepi-0.1.md) | 0.1 状态与待负责人决定事项 OD-K01–OD-K07 |

新建目录 `progress/history/krepi/`，本记录是其中第一份。

### 移动的文件

- `plans/system.md` 移到 [plans/archive/system.md](../../../archive/plans/archive/system.md)；`progress/projects/system.md` 移到 [progress/archive/system.md](../../../archive/progress/archive/system.md)。
- 两份文件内部的相对链接按新位置改写。引用它们的 138 个 Markdown 文件改写了链接，包括 ADR、架构与治理文档、提案、`progress/history/system/` 的历史记录、路线图、工作区与 Linear 登记；历史记录只改链接路径，正文不改。`scripts/check-docs.py` 读取的计划与状态页路径改为两个归档路径。
- 移动后运行 `python3 scripts/check-docs.py` 通过，计划解析仍得到 31 个里程碑、226 个任务。

### 新仓库

krepi、kosmo、kalyx 三个仓库在本会话的云端工作环境中以 `main` 初始化，`core.hooksPath` 指向 `.githooks`，带 commit-msg 钩子；内容是英文的 README、AGENTS.md、CONTRIBUTING.md 与 `.gitignore`。krepi 另有架构、形式化验证、文档、测试与移植约定的文档骨架，以及 `verification/` 下的 `targets.json`、`models.json`、`legacy.json` 空注册表；kosmo 另有 `docs/scope.md`。README 从使用者角度介绍产品与它要做的事，并如实写明仓库刚建立、没有可构建或运行的代码；kalyx 的 README 写明 CAS 目前在 casxi-cas 开发，以及迁入 kalyx 的安排。

| 仓库 | 初始提交 | 文件数 | 临时分支 |
| --- | --- | --- | --- |
| krepi | `ac5b5f0add47c32069315d5404f93a46ad94d352` | 15 | casxi-build `staging/krepi` |
| kosmo | `f123dcdc2922609fac1d1d02bf19dd63fc0f2519` | 6 | casxi-build `staging/kosmo` |
| kalyx | `772b04f485c4768e31a7a5ee7418908cff89005b` | 5 | casxi-build `staging/kalyx` |

- 提交前核对：三个仓库的文档不含中文、里程碑、任务、CAP、IF、DR、OD 或 ADR 编号，`git diff --cached --check` 无输出。
- 钩子负例：三个仓库各以提交说明 `initial import` 尝试提交一次，钩子都以 “header does not follow Conventional Commits” 拒绝，没有产生提交；随后以 `docs: initialize the <仓库> repository` 提交成功。
- 本会话不能在 GitHub 组织 casxi-lab 下建库（会话的 GitHub 授权只覆盖 erthoaers 下的三个仓库），所以三个初始提交先推到 casxi-build 的临时分支。负责人在本地建库后把临时分支原样推为各仓库的 `main`，再删除临时分支；推送后的状态以 [0.1 状态](../../projects/krepi-0.1.md) 为准。

### 旧仓库冻结

- 注释标签 `legacy/2026-11-03` 已在 casxi-system 本地创建，指向 main@ec8305c（casxi-system PR #55 的合并提交），标签说明为 “Frozen prototype tree of the casξ operating system; development continues in casxi-lab/krepi”。
- 冻结说明在分支 `chore/legacy-freeze` 的提交 100230f（`docs: mark the repository as frozen`）上：README 顶部说明仓库已冻结，开发转到 casxi-lab/krepi，标签处的树保留作参考与搬运来源；AGENTS.md 顶部加一条，要求不再加提交，搬运到 krepi 时写移植记录。该提交已开 [casxi-system PR #56](https://github.com/erthoaers/casxi-system/pull/56)。
- 本记录写成时，PR #56 尚未合并。标签推送被会话的网络策略拒绝（HTTP 403），标签只在本会话的本地 checkout 中，需要负责人在本地按同一说明重新创建并推送。

### 取消与关闭

- system/M20/T04 于 2026-11-03 关闭，见 [批 3 记录](../../../archive/progress/history/system/2026-11-03-m20-t04-pi5-delete.md)。
- 随重新立项取消：system/M20/T05–T08，[ADR-0013](../../../docs/decisions/0013-system-rust-test-tooling.md) 决策 6 的生态审计暂停，system/M07/T00 与 system/M14/T00 的审计登记任务。审计记录留在旧树，按需查阅。
- 旧计划的其余任务不再推进，它们的去向见 [旧编号对照](../../../plans/krepi-id-migration.md)。

## 教训与护栏

下表概括复核报告第 7 节。“现状”是复核时的情况；“新规则中的护栏”指 [任务边界与防扩张规则](../../../docs/governance/task-scoping.md) TS-01–TS-19（继续适用）、项目总则的十条护栏（ADR-0017 决策 12）与 0.1 计划中的具体任务。

| 教训 | 催生的规则 | 现状 | 新规则中的护栏 |
| --- | --- | --- | --- |
| 范围靠 ADR 扩张，快过任务编写：六天内从计算器扩成带 SMP、标准库、完整 POSIX/Linux/桌面、Go 与形式化的平台 | ADR-0015 | 仍开放：122 个纲要行、32 项待决定 | 护栏 1：扩张范围的 ADR 同一次提交更新目标全集与覆盖矩阵 |
| 判据开放，分母在执行中才发现（289 个模块、358 个桩、938 处 cfg） | TS-02、TS-06、ADR-0016 | 规则已有；system/M07/T00、system/M14/T00 停在 56/289 | 沿用 TS-02、TS-06；两项审计任务已取消 |
| 既不许延后也不许另立任务，“记录一条开放边”却算批次成果：system/M07/T00 跑了 70 批，最后 5 批计数没动 | TS-07 第 2 项、TS-09 | 已关闭 | 沿用 TS-07、TS-09 |
| 审计滑向移植：补丁、覆盖层、宿主 ASan/TSan、在 Linux 客户机里构建 CPython | TS-12 | 已关闭 | 审计只在实现任务开工时做，只产出 KNOWN、HANDOFF、UNKNOWN 记录 |
| 审计工具膨胀：每份记录配一个 Python 校验器（45 个），第 70 批绑定 1,668 个输入，之后整套约 10 万行工具要改写 | ADR-0013 决策 6、TS-12 | 仍开放：system/M20/T06–T07、OD-01 | M20 剩余任务取消；krepi 的测试与工具用 Rust，不搬运 Python 工具 |
| 功能与证明耦合：main 上 required 门 REJECTED 后，功能批次变成修工具、修证明 | TS-13、TS-14、TS-16，ADR-0016 决策 5 | 规则已有；门修复在 system/V07 | 沿用 TS-13、TS-14、TS-16；V00/T05 要求门为红不能合并，豁免必须入库 |
| “修工具，不为工具改生产 Rust”与 Aeneas 的提取阻断冲突 | OD-02 | 未决 | 护栏 6：可证明 Rust 子集，由 F01/T06 写成编码规范 |
| 门为红时仍合并：PR #1–#4 分别在本地完整门 REJECTED、带 2 个已知错误、Python 全套 4 个失败与 85 个错误、required 门未跑完时合并 | TS-07 第 7 项、TS-10、system/V07/T03、system/M17/T00 | 仍开放：main 门 REJECTED | F00/T02 分支保护与 required 检查；V00/T05 合并门纪律 |
| 托管 CI 的 20 美元预算用完后，取消运行、禁用 workflow、删除分支保护 | system/M17/T00（自托管）、system/V07/T05、OD-05 | 仍开放：三个仓库都没有 CI | F00/T02 自托管 runner，主机与授权待 OD-K01 |
| 长寿分支：形式化基线 f64f308 与 SMP 重构 84726cd 平行演进，已证范围指向被移走的代码 | TS-17、system/V07/T03、system/V07/T01 | 部分开放 | V00/T05：required 证明门进入 CI |
| 证据与工具在 Git 之外：收据在 `artifacts/` 与 `work/`，封存的形式化安装只在一台 Darwin 主机，RP1 板级运行器是私有 `work/` 脚本 | TS-11、system/V07/T03 D1、system/M17/T00 D2、system/M17/T03 D4 | 仍开放 | 护栏 4：只认 CI 或 HIL 产出、入库可取的收据（F00/T05） |
| 清单与检查器漂移：实验加了 static 与 unsafe 却没更新清单，摘要被机械刷新，检查器只报第一个过期输入 | 触发检查第 2 行、system/M17/T08 | 仍开放，只有纲要 | F00/T05：清单由工具生成；护栏 10 |
| 重构没有边界：system/M20/T03 第 12–22 批中有 10 批是计划外的风格修改 | TS-15 | 已关闭 | 沿用 TS-15 |
| 状态页过期：五个排序来源，状态页 163 KB，单行 16,875 字节 | TS-17、TS-19 | 已关闭 | 沿用；0.1 推进队列是唯一排序来源；护栏 10 |
| 状态语义错误：暂停的任务显示 IN PROGRESS，已结案的 V05、V06 挂着持续性义务，历史 PASS 用现在时描述 | TS-18、TS-05、TS-16 | 已关闭 | 沿用；护栏 10：状态从收据派生 |
| 没有 PR 预算和停止规则；等负责人决定时 agent 继续干；产品选型埋在执行任务里 | TS-03、TS-07 第 8 项、TS-10、待决定表 | 仍开放：OD-01–OD-32 | 预算 S/M/L；架构与选型集中在决策里程碑 F01；待决定事项编为 OD-K 登记在状态页 |
| 新规则没被读到：TS-06 合入后，system/M20/T04 在没有开工记录、依赖未满足时落了提交（DS-17） | TS-06、AGENTS.md | 已关闭 | 沿用 TS-06 开工记录 |
| 所谓“迁移”只是把 Python 测试换个位置 | ADR-0013 决策 4（双跑一致） | 仍开放：M20 最多还剩 16 个 PR | krepi 的测试从一开始用 Rust，不做二次迁移 |
| 编号反复：M15–M19 先改为 V00–V04，宣布不得复用，后来又分给功能里程碑 | ADR-0015 决策 1 | 已关闭；旧记录要按日期读 | 按阶段编号，编号不复用 |
| Linear 冻结在 10-09：15 个里程碑、0 个 issue，本地已有 226 个任务 | 无 | 无归属 | OD-K05：恢复同步或在跟踪约定里明确停用 |
| 实现仓库文档与代码漂移：README 与测试文档引用已删除的测试，`xtask check --slow` 并不存在 | 只有 DS-06 有归属 | 无归属 | F00/T01：`cargo xtask check` 含文档与链接检查 |
| 依赖图缺陷：暂停的 system/M07/T00 曾是 33 个任务的验收根，兼容链过度串行，OD-09 环 | ADR-0015 决策 4、ADR-0016 决策 4 | 部分开放：OD-07、OD-09 | 护栏 9：脚本检查环与链深；护栏 5：单镜像原则 |
| 硬件门依赖负责人手动断电、看 LED | 网络启动、继电器、system/M17/T02、TS-11 | 部分开放：11-01 仍在目视确认 LED | F00/T04：继电器上电与回读、网络启动生效确认 |
| 计数前后不一：56/289 个模块、“233 行”与 249 行分区；ADR-0013 写 45 个校验器，项目页数字不同 | DS-08、ADR-0015 更正 | 仍开放 | F00/T05：清单由工具生成；护栏 10 |
| 新预算可能过紧 | ADR-0016 的复核条件 | 监视中 | ADR-0016 的复核条件继续适用（ADR-0017 复核条件） |

报告同节列出的技术约束在 krepi 中的落点：

- 单镜像原则（DR20）：护栏 5，F04/T04。
- 固件与实验台登记（DR16、DR17）：护栏 7，F00/T04 的固件/EEPROM/BL31 版本登记表。
- 时间无关的测试（DR45）：护栏 8。
- 可信基写明（DR11、DR22）：V00/T04 的可信基声明，含固件一致性约定、无 IOMMU 的 DMA 驱动与固件 mailbox。
- 可证明的 Rust 子集（DR34）：护栏 6，F01/T06。

报告认为值得保留的做法：多个只读审阅代理加专门的反驳代理再做独立复审；按规范回放生产代码（在 activate 路径上找到真实缺陷，DR06）；测试改写的双跑一致规则；冻结分母、PR 预算和停止规则。其中最后一项随 TS 规则继续适用；双跑一致在 krepi 中对应 krepi/0.1/F00/T03 补齐 legacy 记录的行为差异测试（DR48）。

## 未做

- casxi-lab 下的三个远程仓库尚未创建；三个初始提交只在 casxi-build 的临时分支上，三个仓库都还没有 CI（krepi/0.1/F00/T02，OD-K01）。
- 标签 `legacy/2026-11-03` 尚未推送，PR #56 尚未合并（截至本记录写成时）。
- kalyx 没有迁入 CAS 代码；casxi-cas 没有改动。迁移时点待 OD-K06。
- casxi-system 除冻结说明分支与标签外没有改动。
- Linear 远程未同步，见 [Linear 登记](../../linear.md)，处理方式待 OD-K05。
- OD-K01–OD-K07 未代为决定。
- 复核报告本身没有入库。

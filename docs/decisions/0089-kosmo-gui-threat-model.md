---
kind: adr
date: 2026-12-10
status: accepted
projects: [kosmo, krepi]
relations:
  - {type: supplements, adr: ADR-0020, part: "新增 GUI 威胁模型与可信基清单"}
  - {type: applies, adr: ADR-0051, part: "复核条件第 6 条：按 S18 复核决策 19、22、26、27"}
  - {type: extends, adr: ADR-0051, part: "决策 19、22：0.1 既定 5 个可信模块不变，自 0.2 起扩充为 0.2 完整 L9 可信模块清单"}
  - {type: implements, adr: ADR-0033, part: "决策 19 的 A6 与决策 31 的 L9"}
  - {type: consistent-with, adr: ADR-0052, part: "决策 31 与决策 40"}
delivers: ["kosmo/0.2/F00/T01#D1", "kosmo/0.2/F00/T01#D2", "kosmo/0.2/F00/T01#D3", "kosmo/0.2/F00/T01#D4", "kosmo/0.2/F00/T01#D5"]
concludes: [OD-U117]
basis: [progress/history/kosmo/2026-12-10-f00-t01-start.md]
---

# ADR-0089：kosmo GUI 威胁模型与可信基清单（S18）

- 日期：2026-12-10（America/Los_Angeles）；负责人的决定作于 2026-12-10。
- 编号：0089。写作时 `origin/main`（koine@`ccfedc4d`）与开 PR 前第 1 次复查时 `origin/main`（koine@`cf4cdc25`）上最大的编号均为 0088（[ADR-0088](0088-koine-single-gate-review.md)）；当前全部开放 PR 仅维护 PR koine#1137，四源（`origin/main`、开放 PR、本地与远端分支及本机各 worktree）均无占用 0089 或更高编号的草稿（`台账生效表` 为空，按旧规查空号）。检查脚本要求编号连续，合并之前再复查一次，先合并者取号；与 `kosmo/0.2/F00/T03` 错开送审；若被占用，本 ADR 顺延并在同一 PR 内替换全部引用。
- 状态：已采纳（已完成 `Krepi 0.1` 送审前征询、级 0 审阅与负责人最终批准，开 PR 后合并前再告知 `Krepi 0.1`）。标“负责人已定（OD-U117，DEC-0x）”的各条直接来自下列选型决定；标“规则推出”的各条由已定输入、冻结的开工附表及既有 ADR 推出。
- 后续变更：暂无。
- 依据：回答原文与题稿保存在项目组工件目录（不入库）：
  1. `OD-U117` 第 1 组（`artifacts/kosmo/owner-answers/owner-answers-kosmo-20261211T0616Z.json`，`answered_before` `2026-12-11T06:16:17Z`；题稿 `artifacts/kosmo/0.2-f00-t01/q-04a-l9-tcb.md`，SHA-256 `ee722ffced381c5bddad268b33afe0a9462caf588385858b07838bd4226443a2`）：
     - `DEC-01`（推荐项）：`(Recommended) 逻辑状态归可信标示纯核心 kosmo-indicator（D1），像素绘制单列为 kosmo-server Tier A 外层受信呈现模块`
     - `DEC-02`（推荐项）：`(Recommended) 列为 krepi 0.6 外部引用对象（仅登记边界假设与门第 8 项输入，A2 留在 kosmo 工程）`
     - `DEC-05`（推荐项）：`(Recommended) 沿用：0.2 仍与 kosmo-server 同进程、维持可拆分 WindowPolicy 边界，留待以后复核`
  2. `OD-U117` 第 2 组（`artifacts/kosmo/owner-answers/owner-answers-kosmo-20261211T0617Z.json`，`answered_before` `2026-12-11T06:17:46Z`；题稿 `artifacts/kosmo/0.2-f00-t01/q-04b-pure-cores.md`，SHA-256 `5279f5b8a12c0ded2e65624201388ee58e4cd57ad8365d1b64ce5dceb6879fb5`）：
     - `DEC-03`（推荐项）：`(Recommended) 复制时整份封存交付（Eager snapshot on copy）`
     - `DEC-04`（**非推荐项**；原推荐项为“0.2 不要协议对象，机制与角色只在测试构建存在”）：`在 kosmo-proto 预留 Capture 槽位但绑定返回 Unsupported`
  3. 最终批准（`artifacts/kosmo/owner-answers/owner-answers-kosmo-20261211T0658Z.json`，`answered_before` `2026-12-11T06:58:17Z`；题稿 `artifacts/kosmo/0.2-f00-t01/q-05-adr0089-approve.md`，SHA-256 `ad7f86fb9d8b9b8d58107114b8dba8bae6041850028f65fa50252d529cc4afe9`）：
     - Q1（推荐项）：`(Recommended) 批准 ADR-0089，完成合并前告知 Krepi 0.1、空号复查与 CI 后由本会话合并`
  4. 任务行 `kosmo/0.2/F00/T01`（`koine@ccfedc4d:plans/kosmo-0.2.md:289`）与 [开工记录](../../progress/history/kosmo/2026-12-10-f00-t01-start.md)（koine#1132）及冻结附表 `progress/data/kosmo-0.2/f00-t01-d1-threats.tsv`（22 行，SHA-256 `a25cafe032200540514e4c97bd9b43d824447917c2d537fd123f84e3a6401180`）、`f00-t01-decisions.tsv`（10 行，SHA-256 `17134f5843be119fdd38302eb90cb538cc73725680e8874319a5d84fa5287dd8`）、`f00-t01-readings.tsv`（10 行，SHA-256 `3a3dfe1f92afd598f77311640f7aafbae87466ac463daf7dfbbff5e3326aeff2`）。
  5. 既有决定与计划：[ADR-0020](0020-krepi-threat-model-integrity.md)（krepi 威胁模型，无 GUI 一节）、[ADR-0033](0033-kosmo-long-term-plan.md)（决策 19 A6 与决策 31 L9）、[ADR-0051](0051-kosmo-display-stack.md)（决策 19、22、26、27 与复核条件第 6 条）、[ADR-0052](0052-krepi-long-term-plan.md)（决策 31 与决策 40）、[krepi 0.6 目标](../../plans/krepi-target-v0.6.md) 与 [kosmo 0.2 实例化记录](../../progress/history/kosmo/2026-12-09-0.2-instantiation.md)。
- 关系：
  - 补充 [ADR-0020](0020-krepi-threat-model-integrity.md)（新增 GUI 威胁模型与可信基清单；不改变 ADR-0020 任一句的读法，不涉及 `reinterprets`，ADR-0020 正文不改、页首不加注记）。
  - 重新确定 [ADR-0051](0051-kosmo-display-stack.md) 复核条件第 6 条的适用（逐条复核决策 19、22、26、27）；扩展 [ADR-0051](0051-kosmo-display-stack.md) 决策 19、22：0.1 既定 5 个可信模块不变，自 0.2 起扩充为 0.2 完整 L9 可信模块清单；ADR-0051 正文不改、页首不加注记。
  - 落实 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 19 的 A6（GUI 可信基与受信呈现）与决策 31 的 L9（由 0.2 GUI 威胁模型 ADR 复核并定界）。
  - 与 [ADR-0052](0052-krepi-long-term-plan.md) 决策 31（1.0 前不声明保密性）及决策 40（kosmo 0.5 四个状态机 A2 收据只作 krepi 0.6 退出门第 8 项输入、不作判据）一致。
  - 交付 `kosmo/0.2/F00/T01` D1–D5（批 1）；对 `OD-U117` 作出结论。
- 基线：koine@`ccfedc4d`（koine#1132 合并提交）；kosmo@`d6ffa00b`（kosmo#72、kosmo#73、kosmo#74 合并后 `main`；较开工基线 `kosmo@0849fab9`，`layout.toml` 0 改动，`docs/architecture.md` 的 `Trusted core and execution` 与 `Components` 显示栈各行内容 0 改动、行号整体偏移 `-9`）。
- 公开性：本 ADR 在私有的 koine 仓库中。批 2（D6）写入公开仓库 `kosmo` 的 `docs/security.md` 与 `docs/architecture.md` `Trusted core and execution` 一节须用纯技术英文，不出现计划、任务、ADR、提案、锁定面或目标全集代码编号，不出现私有仓库名，推送前做 0 命中检索且相对链接失效为 0。

## 背景

1. **为什么先定。** 0.2 的三个新纯核心（`kosmo/0.2/F01/T03`、`kosmo/0.2/F01/T04`）、既有核心增补（`kosmo/0.2/F01/T02`）、服务器剪贴板中介与受信呈现（`kosmo/0.2/F05/T01`、`kosmo/0.2/F06/T00`）以及 0.2 补充 ADR（`kosmo/0.2/F00/T03`）均以 L9 与 S18 边界为前置（`koine@ccfedc4d:plans/kosmo-0.2.md:136`、`:150–154`、`:289`）。同时，本 ADR 为 `CAP-19` 提供威胁模型需求来源，并作 `krepi 0.6`「EL0 可信基可执行规格」的实例化输入（`koine@ccfedc4d:plans/krepi-target-v0.6.md:7`、`:53`）。
2. **既有基线与零不一致核对。**
   - [ADR-0020](0020-krepi-threat-model-integrity.md) 当前仅有内核与 EL0 系统级威胁模型（资产 `A1`–`A12`、对手 `T1`–`T7`、边界 `B1`–`B10`、性质 `I1`–`I3`/`U1`–`U4`/`R1`–`R3`/`F1`–`F3`），没有 GUI 一节（`koine@ccfedc4d:docs/decisions/0020-krepi-threat-model-integrity.md:26–36`）。
   - [ADR-0051](0051-kosmo-display-stack.md) 定下 0.1 的三档分界、5 个可信模块、纯核心规则、同进程可拆分 `kosmo-wm` 与预渲染位图受信呈现，并在复核条件第 6 条指定由本 ADR 逐条复核决策 19、22、26、27（`koine@ccfedc4d:docs/decisions/0051-kosmo-display-stack.md:1625`）。
   - 核对 `kosmo@d6ffa00b:layout.toml:153–265`、`kosmo@d6ffa00b:docs/architecture.md:2665–2735`（`Trusted core and execution`）与 `:4303–4316`（`Components` 显示栈各行）对照 ADR-0051 决策 19、22：既有 5 个可信模块、`kosmo-proto` 入口非 TCB、B/C 档与 `kosmo-server-headless` 中 `copy_rows` `unsafe` 孤岛的描述完全一致，不一致为 **0**（`kosmo-scene` 有界穷举照 UD-109 标 `planned`，去向目标全集 0.5 的 Z07）。
3. **冻结口径与零原型。** 开工记录冻结 `D1` 威胁分母 `N = 22`（`GT-01`–`GT-22`，只减不增），设计选择 5 项（`DEC-01`–`DEC-05`，每项 `≤3` 候选），纯设计分析与基线核对无需原型（原型数 **0**），锁定面核对严格只定 **L9** 一行（`LOCK-01`）。

## 决策

### D1 GUI 威胁模型（补充 ADR-0020）

1. **与 ADR-0020 的分界及编号不复用规则（规则推出，依据 `RD-01`、`RD-02` 与 `Krepi 0.1` 征询答复第 1、3–5 点）。**
   - 本 ADR 以 `supplements` 关系为 [ADR-0020](0020-krepi-threat-model-integrity.md) 新增 GUI 一节，**不改变 ADR-0020 任何一句的读法**（含 `T3` 定义与 `:28` 受信名单，非 `reinterprets`），不改动 ADR-0020 正文或页首注记（`koine@ccfedc4d:docs/governance/metadata.md:120`、`:131`；`koine@ccfedc4d:docs/decisions/0033-kosmo-long-term-plan.md:42`）。
   - 以下内核与系统级条目继续保留在 ADR-0020，本 ADR 不重复：
     - 内核隔离 `I1`–`I3`（`I3` 按 [ADR-0034](0034-krepi-process-posix-linux-baseline.md) 读，`koine@ccfedc4d:docs/decisions/0020-krepi-threat-model-integrity.md:16`）、capability 不可伪造 `U1`–`U4` 与 `P15`、撤权生效 `R1`–`R3`、信息流边界 `F1`–`F3`（`F1`–`F3` 是将来证明保密性的前提，不是保密性定理，`:35`）；
     - 系统信任边界 `B1`–`B10`（`B9` 按 0.7 读，`:16`）、验证与更新路径 `L-A`、`K-A`、`U-A`、资产 `A9`（受限模式状态，`:27`）及执行权规则与受限模式撤回 `E-B`、`X2`（`:51`、`:52`；“在服务入口执行”出自 `IF-17` 与 `SL05`，见 `koine@ccfedc4d:plans/krepi-target-scope.md:112`、`koine@ccfedc4d:plans/krepi-target-codes.md:610`，不在 ADR-0020）；
     - 驱动 DMA 边界 `B5`、`R3` 与受信名单中的「做 DMA 的驱动」（`:28`、`:29`、`:34`；[ADR-0035](0035-krepi-storage-boot-device-trust.md) 决策 9，`koine@ccfedc4d:docs/decisions/0035-krepi-storage-boot-device-trust.md:103`）；
     - ADR-0020 决策 10 的 DR23 两条边界（CRC 不是认证；A/B 仅在预先批准的映像之间选择，`:56–58`）。
   - 本 ADR 只定义显示服务器可信核心的 GUI 语义隔离与同进程分档边界。GUI 资产使用独立前缀 `GA1`–`GA8`，信任边界使用独立前缀 `GB1`–`GB6`，威胁使用独立前缀 `GT-01`–`GT-22`，与 ADR-0020 的 `A1`–`A12`、`B1`–`B10` 零碰撞、不复用编号。对手沿用 ADR-0020 `T1`–`T4` 在 GUI 域实例化，不重铸 `T` 编号。

2. **GUI 资产、对手与信任边界（规则推出，依据 `RD-02`、`RD-03` 与 `Krepi 0.1` 征询答复第 7、15–25 点）。**
   - **资产（`GA1`–`GA8`）**：
     - `GA1`：焦点与输入流归属（哪个客户端收到按键与输入事件，含焦点代次与合成释放）。
     - `GA2`：客户端与系统层像素隔离（客户端缓冲与私有副本边界、跨 surface 像素不互窜）。
     - `GA3`：前台身份与可信路径呈现（可信标示区、受限模式状态、采集标示与核对键揭示的真实归属）。
     - `GA4`：剪贴板与跨应用传输内容（焦点与新近输入序号门控、受限模式边界隔离）。
     - `GA5`：屏幕像素读取授权（截屏/采集角色、期限、不可采集替代与采集标示绑定）。
     - `GA6`：授权与系统对话框完整性（不被覆盖、遮挡、点击劫持或伪造）。
     - `GA7`：停止与切换可达性（产品可靠性要求，确保停止键与外壳退化入口可达；不作为形式化安全可用性定理）。
     - `GA8`：服务器会话与缓冲配额（有界队列、surface/缓冲/字节配额与抗单客户端拖垮）。
   - **对手（沿用 ADR-0020 `T1`–`T4` 的 GUI 实例化；说明 `T5`–`T7` 不实例化原因）**：
     - `T1`（不可信 GUI 客户端）：任意非特权应用，可发送畸形协议帧、伪造或过时句柄/序号、在提交后篡改或缩减共享缓冲、洪泛请求、试图越界放置或遮挡系统界面。
     - `T2`（共谋客户端）：多个应用配合绕过焦点、剪贴板、会话身份或截屏授权约束。
     - `T3`（可信基之外的服务与模块）：`kosmo-shell`、`kosmo-wm`、`kosmo-compositor`、未来兼容服务与非可信输入法/无障碍服务，或失联/崩溃的外围服务；可给出错误布局、画面错乱或停滞，不得破坏 Tier A 核心规则。
     - `T4`（恶意内容载荷）：恶意字体、图像、剪贴板载荷或工作进程绘制内容，内容本身不带权限，不得进入可信核心解析路径。
     - **`T5`–`T7` 不在 GUI 域实例化**：`T5`（网络与交换对手，随 `B9` 的改读按 0.7 读；ADR-0020 `:28` 原文仍写 0.4，不改读原句）不在 0.2 本地显示服务器威胁面内；`T6`（离线改写介质）与 `T7`（构建与供应链）列于 ADR-0020 决策 1 的不覆盖范围（`koine@ccfedc4d:docs/decisions/0020-krepi-threat-model-integrity.md:30`）；可信核心映像与预渲染位图资产的完整性依托 `L-A` 与签名更新（`:50`；`koine@ccfedc4d:plans/krepi-target-v0.6.md:48`）。
   - **信任边界（`GB1`–`GB6`）**：
     - `GB1`：客户端 ↔ 显示协议入口（`kosmo-proto`）与传输层（主机传输/krepi IPC 共享缓冲）。
     - `GB2`：协议入口、Tier B（合成器、输入管线、后端）及 Tier C（`kosmo-wm`） ↔ Tier A 可信核心窄接口（只读 `&self` 查询与值消息，无核心可变引用）。
     - `GB3`：`kosmo-shell`（独立外壳进程、持外壳特权扩展角色） ↔ 可信核心（仍须服从保留区、可信层、焦点与停止键约束）。
     - `GB4`：显示服务器 ↔ krepi 驱动 / 策略服务 / supervisor（含明确区分已承接、待定与未承诺前提）：
       1. **显示与输入驱动分界及交付时点**：输入与显示驱动在 `krepi 0.2` 交付（`koine@ccfedc4d:plans/krepi-target-v0.2.md:49`，不在 0.1）。按 ADR-0035 决策 9（`koine@ccfedc4d:docs/decisions/0035-krepi-storage-boot-device-trust.md:103–104`），**只有显示驱动与 xHCI 主机驱动**按「做 DMA 的驱动」进 krepi 可信基，且**仅就「设备只访问该驱动持有的 DMA 缓冲」一项受信，其余行为按 `T3`**；类驱动、I²C 键盘驱动与 GPIO 按键驱动不编程 DMA，**不在 krepi 可信基**（`koine@ccfedc4d:docs/decisions/0049-krepi-display-input-connections.md:51`）。驱动与非可信基服务在 `krepi 0.2` 为 A1（契约已测试，`koine@ccfedc4d:plans/krepi.md:237`），做 DMA 驱动的 A2 规格先行于 `0.3`、EL0 可信基 A2 交付于 `0.6`（`koine@ccfedc4d:plans/krepi.md:239`）；类驱动/键盘/按键驱动（除非 Q-056 另定）持续为 A1。输入独占授予与显示双持有者授予由 **root 服务清单**表达（0.2 先行、0.6 做 A2 规格，`koine@ccfedc4d:plans/krepi-target-v0.6.md:53`），换实例时的重新授予由**设备服务**执行（`koine@ccfedc4d:plans/krepi-target-v0.6.md:53`、`koine@ccfedc4d:plans/krepi-target-v0.2.md:50`），不由驱动授权。
       2. **停止键紧急路径（`GT-14`，krepi 待定项 Q-056）**：长按由输入驱动识别并直通 root supervisor 控制端点（`koine@ccfedc4d:plans/krepi-target-v0.2.md:49`、`:50`）；停止键识别者及其通往 root supervisor 的能力是否进 krepi 可信基**未定**（krepi 待定 `Q-056`，在 `krepi 0.2` 实例化时问、最晚 `0.6` 实例化，`koine@ccfedc4d:docs/decisions/0052-krepi-long-term-plan.md:892`、`:1295`），长按时长、紧急动作与长按后是否仍送按下/释放亦待定（`koine@ccfedc4d:plans/krepi-target-v0.2.md:49`）。因此 `GT-14` **不以输入驱动已在 krepi 可信基为前提**；「停止仍有效」是 HIL 判据，不写作已检查的安全性质（`koine@ccfedc4d:docs/research/krepi-target/fv-formal-scope-methods.md:1151`）。
       3. **策略状态、短码与 `krepi 0.2–0.5` 退化口径（`GT-07`、`GT-15`）**：受限状态与短码的查询及变化通知**只在 `krepi 0.6`**（需求 36，`koine@ccfedc4d:plans/krepi-target-scope.md:535`：`SL17`、`SL18`、`SL05`）；`krepi 0.2` 只有默认放行的统一策略检查点（`koine@ccfedc4d:plans/krepi-target-v0.2.md:50`），**不提供受限模式状态或通知**。在 `krepi 0.2–0.5` 无策略来源时，显示服务器按失败即关闭向 `kosmo-indicator` 喂入 `PolicyState::Unknown`（不画作“正常”；若未来设备版本需常量默认状态，须另走对 krepi 需求更新）。区分「认证端点」（`koine@ccfedc4d:docs/architecture/application-platform.md:46`，调用者身份来源）与受限状态订阅通道：状态来源 `SL05`/`SL17` 在 0.6 为 A2，但向 kosmo 投递状态的订阅接口 `SL18` 为 **A1**（`koine@ccfedc4d:plans/krepi-target-codes.md:294`），故 `GT-15` 的失败即关闭**只防失联与重启，防不了状态来源自身谎报**（来源如实是前提，自 `0.6` 起由可信基组件承担来源）。策略摘要短码仅用数字与十六进制字符，具体格式由 `krepi 0.6` 队首先给 kosmo（`koine@ccfedc4d:plans/krepi-target-v0.6.md:7`，krepi 待定）。
       4. **`epoch` 分界（`GT-16`）**：区分两个不同量——（i）**显示服务器实例 `epoch`**（至少为 1、后启动较大，由 supervisor 经 `IF-18` 给出，`koine@ccfedc4d:plans/krepi-target-v0.2.md:50` 已承接；按 `koine@ccfedc4d:docs/decisions/0051-kosmo-display-stack.md:430` 决策 23 服务器**只比较相等、不做加一**），与（ii）**设备服务 `epoch`**（`IF-24`，持有者交接时变化，`koine@ccfedc4d:docs/decisions/0051-kosmo-display-stack.md:431`），后者更换不改变前者。
       5. **共享缓冲读取故障与 `copy_rows` 待重看项（`GT-10`）**：「只读授予与复制期间撤权不致命」属 **kosmo 需求，`krepi 0.2` 已承接**（`IF-19`，`koine@ccfedc4d:plans/krepi-target-v0.2.md:47`），具体做法细节 krepi 待定（`koine@ccfedc4d:plans/krepi-target-v0.2.md:93`）。本 ADR 只假设「`copy_rows` 读取失败作为返回值返回、不致服务器崩溃」（`koine@ccfedc4d:docs/decisions/0051-kosmo-display-stack.md:505` 决策 28），**绝不假设内核延迟撤销**（延迟撤销与 `koine@ccfedc4d:docs/decisions/0020-krepi-threat-model-integrity.md:34` `R1` 相抵）。此外，写扫描缓冲的 `unsafe` 代码与 `copy_rows`（`AP14`）在 krepi 现行规划中写作「不进可信基」、将于 `krepi 0.2` 实例化时重看（`koine@ccfedc4d:plans/krepi-target-v0.2.md:51`），在此登记为待重看前提。
       6. **krepi 尚未承诺事项（不作本 ADR 前提）**：剪贴板清空与进入受限模式的先后次序、角色撤回接口、「进出受限模式的请求只来自受信界面」（仅研究取向），均未获 krepi 承诺；若后续版本需要，须按跨项目需求更新流程另提。
     - `GB5`：Linux 兼容服务 / Xwayland（0.8 启用） ↔ 原生显示协议与相邻应用（单安全上下文独立普通客户端实例，禁止暴露特权协议）。
     - `GB6`：文档宿主区域 ↔ 计算/编程工作进程（宿主区域画布配额与跨进程嵌入插槽边界）。

3. **GUI 威胁清单 `GT-01`–`GT-22`（规则推出，与 `f00-t01-d1-threats.tsv` 1:1 一致）。**
   - 22 项威胁逐项对应资产、对手、边界、对策组件、验证方法及后续目标全集去向（0.6、0.7 次序浮动项仅写代码，不写浮动版本号）：

   | 编号 | 威胁 | 资产 | 对手 | 边界 | 对策组件 | 验证方法 | 后续去向 |
   | --- | --- | --- | --- | --- | --- | --- | --- |
   | `GT-01` | 伪造系统界面：恶意应用在自身表面绘制仿冒外壳、受限模式标示或系统对话框欺骗用户或监考者 | `GA3`、`GA6` | `T1`、`T2` | `GB1`、`GB2`、`GB3` | `kosmo-scene`（保留区不可相交约束）；`kosmo-indicator`（纯函数可信状态）；`kosmo-server` 受信呈现模块（顶层最后自绘）；`kosmo-focus`（保留核对键揭示所有者） | 契约正反例；像素金样；性质测试；有界穷举（0.2 `F01/T02`、`F01/T04`、`F06/T00`） | 目标全集 0.4 的 H05；目标全集 0.5 的 S15、H10、Z07 |
   | `GT-02` | 窃取按键：后台或非焦点程序窃听其他应用收到的按键输入 | `GA1` | `T1`、`T2` | `GB1`、`GB2` | `kosmo-focus`（唯一焦点持有者，仅向持有者投递按键，离开时发合成释放并清按下键集） | 契约正反例；有界穷举冻结向量（0.1/0.2 `F01/T02`） | 目标全集 0.4 的 K04；目标全集 0.5 的 K04、Z07 |
   | `GT-03` | 抢焦点与旧代次输入劫持：应用在用户输入时擅自夺取焦点或利用过时焦点代次消费输入 | `GA1`、`GA3` | `T1`、`T2` | `GB1`、`GB2`、`GB3` | `kosmo-focus`（焦点仅因用户输入/窗口策略/持有者消失/新近输入代次改变，单调不回绕 `epoch` 与 `FocusGen`）；`kosmo-ui`（两级焦点合成代次丢弃旧事件） | 契约正反例；有界穷举冻结向量（0.2 `F01/T02`、`F03/T01`） | 目标全集 0.4 的 K04；目标全集 0.5 的 K04、Z07 |
   | `GT-04` | 点击劫持与遮挡：透明或越界覆盖层、弹出层遮挡系统对话框或诱导误操作 | `GA6`、`GA3` | `T1`、`T2` | `GB1`、`GB2`、`GB3` | `kosmo-scene`（五层栈序、Overlay/Shell 与 Popup 锚点及父边界约束、Trusted 最高层）；`kosmo-wm`（分角色放置策略） | 契约正反例；生成序列性质测试（0.2 `F01/T02`、`F03/T02`） | 目标全集 0.4 的 H14；目标全集 0.5 的 S05、H14、W11、W12、Z07；目标全集 0.8 的 K10；目标全集 1.0 之后的 K10 |
   | `GT-05` | 读他人像素：未授权应用截屏、读回合成结果、静默录屏或窃取敏感界面像素 | `GA5`、`GA2`、`GA3` | `T1`、`T2`、`T3` | `GB1`、`GB2`、`GB4` | `kosmo-capture`（角色与期限校验、不可采集 surface 替代、采集标示与活动采集充要绑定、发布构建可授予角色为 0）；`kosmo-server` 仅测试构建机制；`kosmo-proto` 预留 `Capture` 槽位且 0.2 绑定返回 `Unsupported`（决策 10） | 纯核心有界穷举冻结向量；发布构建角色为 0 检查；测试构建替代金样与标示亮灭；预留绑定返回 `Unsupported` 负例（0.2 `F01/T00`、`F01/T04`、`F06/T00`） | 目标全集 0.5 的 S12；目标全集 0.8 的 S12、Z07 |
   | `GT-06` | 剪贴板嗅探与注入：后台应用静默读剪贴板、用过旧输入序号触发读取或交付中篡改内容 | `GA4` | `T1`、`T2` | `GB1`、`GB2` | `kosmo-clipboard`（仅焦点客户端加新近输入序号可读设、类型与字节有界并计入提供方配额、复制时整份封存不可变快照）；`kosmo-server` 剪贴板中介外层 | 契约正反例；资源边界测试；有界穷举冻结向量；跨客户端脚本（0.2 `F01/T03`、`F05/T01`） | 目标全集 0.4 的 S13、W10；目标全集 0.5 的 S13、Z07；目标全集 0.8 的 S13；目标全集 1.0 之后的 S13 |
   | `GT-07` | 剪贴板跨越受限模式边界：受限前数据被带入受限模式或受限期间数据被带出 | `GA4`、`GA3` | `T1`、`T2` | `GB2`、`GB4` | `kosmo-clipboard`（接收策略服务通知在进入与退出受限模式时强制清空剪贴板，与外壳无关） | 纯核心清空接口与有界穷举（0.2 `F01/T03`）；策略联动测试（0.5） | 目标全集 0.5 的 S13、H10、W16、Z07 |
   | `GT-08` | 合成输入注入：普通客户端向其他程序发送伪造按键或输入事件 | `GA1` | `T1`、`T2` | `GB1`、`GB2` | `kosmo-server` 会话与角色模块；设备端口分界（客户端协议不设注入消息，脚本输入仅经设备端口测试后端进入） | 协议与角色契约负例；评审（0.1 `d1_sessions.rs`、`d4_shell_extension.rs`；0.2 `F01/T00`、`F03/T02`） | 目标全集 0.4 的 S03、K01；目标全集 1.0 之后的 W08 |
   | `GT-09` | 身份伪造与特权角色自升：客户端自报身份或申请提升为外壳、截屏等特权角色 | `GA3`、`GA5`、`GA6` | `T1`、`T2` | `GB1`、`GB3`、`GB4` | `kosmo-server` 会话与角色模块（身份仅取认证端点或主机授予表、角色不可自升、外壳角色全局唯一、应用发特权扩展被拒） | 契约正反例；凭据新鲜度有界穷举（0.1 `d1_sessions.rs`、`d4_shell_extension.rs`；0.2 `F03/T02`） | 目标全集 0.4 的 S03 |
   | `GT-10` | 共享缓冲并发篡改或缩减撤权（TOCTOU 与 SIGBUS）：客户端提交后修改或缩减共享内存导致撕裂他人或崩溃服务器 | `GA2`、`GA8` | `T1`、`T2` | `GB1`、`GB4` | `kosmo-surface`（缓冲状态机）；`kosmo-server-headless` 与设备集成 `copy_rows`（锁存逐字拷贝入私有副本后 `Released`，不构造切片，读失败判 `BufferFault` 关会话） | 契约正反例；有界穷举冻结向量（0.1 `kosmo-surface`）；跨进程映射故障负例（0.1 `F08/T04`） | 目标全集 0.4 的 S04、I08；目标全集 0.5 的 S04、Z07 |
   | `GT-11` | 畸形协议帧解析攻击：恶意字节、越界长度或损坏尺寸导致解码 panic 或内存耗尽 | `GA2`、`GA8` | `T1`、`T4` | `GB1` | `kosmo-proto`（`forbid(unsafe_code)`、零分配有界解码、嵌套深度上限、检查算术）；`kosmo-server` 入站校验 | 超长截断与未知标签负例；确定性模糊测试 10,000 与 1,000 组（0.1/0.2 `F01/T00`） | 目标全集 0.4 的 S01 |
   | `GT-12` | 拖慢或拖垮服务器（配额内 DoS）：消息洪泛、超大缓冲申请或慢读阻塞拖垮其他客户端 | `GA8`、`GA7` | `T1`、`T2` | `GB1`、`GB2` | `kosmo-surface` 与 `kosmo-scene` 配额计数；`kosmo-server` 每客户端有界队列、按客户端轮转、满溢沿用决策 13 丢普通事件标溢出、强杀回收 | 洪泛负例（请求/提交/大消息）；轮转公平性质测试；强杀回收回归（0.2 `F05/T00`） | 目标全集 0.4 的 S17；目标全集 0.5 的 S17、Z15 |
   | `GT-13` | 恶意内容打垮服务端：构造字体、图像或工作进程绘制载荷崩溃显示服务器可信核心 | `GA2`、`GA3` | `T4`、`T1` | `GB1`、`GB2`、`GB6` | 可信核心不解析字体图片与文档；受信呈现仅拷贝构建期预渲染位图（零 `kosmo-text`/`kosmo-render` 依赖）；工作进程受限画布配额 | 静态布局依赖负例（0.2 `F06/T00` D1）；评审 | 目标全集的 C13（内联图像）；目标全集 0.8 的 C13（小组件） |
   | `GT-14` | 停止键被吞或外壳卡死阻塞：应用抓取停止键或外壳无响应导致无法停止失控作业 | `GA7`、`GA1` | `T1`、`T3` | `GB1`、`GB3`、`GB4` | `kosmo-focus`（键位表前按 HID 物理码截获保留键、禁抓取、短按发前台会话）；`kosmo-server` 受信呈现与外壳卡死退化；长按直通 krepi 驱动至 supervisor | 保留键不可抓取负例；外壳卡死故障注入脚本（0.1/0.2 `F06/T00`）；HIL 测量（0.4/krepi 0.2） | 目标全集 0.4 的 K05、H05；目标全集 0.5 的 K05、Z07 |
   | `GT-15` | 策略服务失联或重启致标示失效开放（fail-open）：未知受限状态被错误画为正常 | `GA3` | `T3` | `GB2`、`GB4` | `kosmo-indicator`（`PolicyState::Unknown` 必输出非正常失败关闭态）；`kosmo-server` 重启先取策略状态且保留区先于应用恢复 | 策略替身失联故障注入；杀进程重启脚本；纯核心有界穷举（0.2 `F01/T04`、`F06/T00`、`F07/T00`） | 目标全集 0.5 的 S15、H10、Z07 |
   | `GT-16` | 旧 epoch 句柄与事件重放：服务器重启后客户端继续提交旧实例句柄或消费残留输入事件 | `GA1`、`GA2` | `T1`、`T3` | `GB1`、`GB4` | `kosmo-focus` 与 `kosmo-surface` 非零单调 `epoch` 校验；`kosmo-client` 丢弃旧 `epoch` 事件并整帧重建 | 重连与 `epoch` 一致性正反例；杀进程旧 `epoch` 注入测试（0.2 `F07/T00`） | 目标全集 0.4 的 S14 |
   | `GT-17` | 同进程非可信模块故障越界：Tier B 合成器或 Tier C 窗口策略缺陷污染输入路由或可信区像素 | `GA1`、`GA3` | `T3` | `GB2` | 窄接口（B/C 仅持只读查询或值消息、无核心可变引用）；`kosmo-compositor` 不写保留区；受信呈现末帧覆写；故障范围如实声明 | 静态依赖方向检查 K5/K9；`kosmo-wm` 替身替换测试；保留区性质测试（0.1/0.2 `F03/T02`、`F06/T00`） | 目标全集 0.4 的 S14 |
   | `GT-18` | 通知伪装：应用发送伪造系统更新或状态通知误导用户或抢占焦点 | `GA3`、`GA6` | `T1`、`T3` | `GB3` | `kosmo-shell`（通知由外壳在非可信外壳层排版并标注来源、禁抢焦点，受限模式期间抑制应用通知） | 通知不抢焦点与视图模型脚本（0.1 `F09/T02`）；评审；受限抑制测试（0.5） | 目标全集 0.4 的 H07；目标全集 0.5 的 H07、H10 |
   | `GT-19` | 跨进程嵌入插槽令牌伪造与重放：伪造或重放嵌入令牌劫持宿主区域或越界绘制 | `GA2`、`GA3`、`GA6` | `T1`、`T2` | `GB1`、`GB2`、`GB6` | `kosmo-proto` 0.2 仅预留 7 号对象且绑定返回 `Unsupported`；启用时可信核心校验令牌寿命代次与转交路径，核对键标出归属 | 预留绑定返回 `Unsupported` 负例（0.2 `F01/T00` D3）；完整令牌伪造与重放负例只登记 | 目标全集的 S06 |
   | `GT-20` | 超大或恶意光标遮挡：客户端设置超大光标 surface 遮挡其他应用或系统界面 | `GA3`、`GA6` | `T1` | `GB1`、`GB2` | 0.2 无光标协议；启用时设定即复制到服务器私有副本、强制光标尺寸上限且受可信保留区裁剪 | 只登记（0.2 无光标）；启用时尺寸上限与保留区裁剪负例 | 目标全集 0.8 的 S11 |
   | `GT-21` | 兼容服务被攻破横向扩散：Linux 程序利用 Wayland 兼容服务或 Xwayland 漏洞波及其他应用或访问特权接口 | `GA1`、`GA2`、`GA4`、`GA5` | `T1`、`T3` | `GB1`、`GB5` | 每 Linux 应用或安全上下文独立兼容实例（普通客户端，不进可信核心，禁暴露截屏/数据控制/锁屏/输入法等特权协议） | 只登记（0.2 无兼容服务）；启用时兼容协议模糊测试与双应用隔离负例 | 目标全集 0.8 的 J07、J08、J12、J13 |
   | `GT-22` | 特权角色滥用：恶意输入法或无障碍服务记录全部输入或注入伪造操作 | `GA1`、`GA4`、`GA6` | `T3` | `GB1`、`GB4` | 特权角色仅由系统策略按最小权限授予且受限模式可撤回；0.2–0.4 不授予输入法或无障碍角色 | 只登记（0.2 无此类角色）；启用时角色授予与受限撤回负例 | 目标全集 0.5 的 K09；目标全集 1.0 之后的 K09、W08 |

   - 精确读法补充（不改动冻结附表 `f00-t01-d1-threats.tsv` 分母与原文）：
     - `GT-05`、`GT-06`：上表对策与验证列已同步反映 `OD-U117` 选型（`GT-05` 纳入 `DEC-04` 预留 `Capture` 槽位与 `Bind -> Unsupported` 负例，决策 10；`GT-06` 细化为 `DEC-03` 复制时整份封存交付，决策 8），冻结附表原文不改。
     - `GT-14`：输入驱动是否在 krepi 可信基属 `Q-056` 待定项，长按直通路径以 HIL 判据验收而非已检查安全性质（决策 2 `GB4` 第 2 项）。
     - `GT-15`：受限状态订阅接口 `SL18` 在 `krepi 0.6` 为 A1，失败即关闭只防失联与重启、不防来源谎报；`krepi 0.2–0.5` 无策略来源时呈 `PolicyState::Unknown`（决策 2 `GB4` 第 3 项）。
     - `GT-16`：按 `koine@ccfedc4d:docs/decisions/0051-kosmo-display-stack.md:430` 决策 23，显示服务器实例 `epoch` 的单调非零性由 supervisor 保证，服务器只比较相等、不做加一（决策 2 `GB4` 第 4 项）。

4. **明确不覆盖范围与非声明边界（规则推出，依据 `RD-04`、ADR-0020 决策 1/X5、ADR-0052 决策 31 与 `Krepi 0.1` 征询答复第 6 点）。**
   - **继承自 ADR-0020 决策 1 的不覆盖项**（`koine@ccfedc4d:docs/decisions/0020-krepi-threat-model-integrity.md:30`）：物理攻击与硬件篡改；侧信道（帧率、合成耗时、缓存/TLB、功耗/电磁）；离线改写启动介质（`T6`）；工具链与供应链（`T7`）；超出预算与配额规则的拒绝服务。
   - **GUI 域特有不覆盖项**：外部相机拍屏；应用在自身合法区域内进行纯视觉近似的认知欺骗（须依赖可信保留区与核对键辨识）；安全意义上的绝对可用性时间界（停止键延迟属产品与 HIL 测量判据，不作形式化可用性定理）。
   - **保密性与全局流边界**（ADR-0020 `X5`，按 ADR-0052 决策 31 `koine@ccfedc4d:docs/decisions/0052-krepi-long-term-plan.md:791` 读）：1.0 之前不声明保密性或无干扰结论，ADR-0020 声明的全局流是封闭清单。本 GUI 一节**不在该封闭清单之外另加全局流**；剪贴板清空（`GT-07`）、截屏授权（`GT-05`）、可信标示（`GT-01`/`GT-15`）均只写成**服务级的授权或完整性规则**（对应 `B4`；`koine@ccfedc4d:docs/decisions/0020-krepi-threat-model-integrity.md:36` 不声明服务级语义）。

### D2 GUI 可信基与 0.2 可信模块清单（L9）

5. **0.2 GUI 可信基清单与可信模块清单（受信呈现归属负责人已定：`OD-U117` `DEC-01`；0.1 既有 5 项及仓库核对规则推出；与 krepi TCB 分界依据 `Krepi 0.1` 答复第 8、11、25 点）。**
   - **可信基范围与跨项目边界**：GUI 可信基（Tier A）仅包含 `display/` 中的可信核心（6 个 D1 纯核心 crate 与 `kosmo-server` 中的 Tier A 外层模块）。**GUI 的可信基清单只对 GUI 性质成立，不加入 krepi 的 EL0 可信基名单**（`koine@ccfedc4d:docs/decisions/0019-krepi-layout-tiers-checkpoints.md:54`）；显示设备服务的持有者（显示服务器）只写像素、不编程 DMA，不进 krepi 可信基（`koine@ccfedc4d:docs/decisions/0035-krepi-storage-boot-device-trust.md:108`）；从 krepi 视角看，显示服务器属 `T3`（`koine@ccfedc4d:docs/decisions/0020-krepi-threat-model-integrity.md:28`），只就 GUI 服务语义受信，与 `B4` 一致。`kosmo-proto`（入口）、`kosmo-compositor`（B 档）、输入管线（B 档）、`kosmo-server-headless` 与 `kosmo-server-host`（B 档）、`kosmo-wm`（C 档）及 `kosmo-shell`（独立外壳进程）均在 GUI 可信基之外。
   - **受信呈现单列（`DEC-01` 所选）**：逻辑状态归可信标示纯核心 `kosmo-indicator`（`display/indicator`，D1）；像素位图绘制单列为 `kosmo-server` Tier A 外层`受信呈现`模块（由 `kosmo/0.2/F06/T00` 交付，A1），保持纯核心零像素缓冲与零位图资产。
   - **0.2 完整 L9 可信模块清单（9 项 = 0.1 既定 5 项 + 0.2 新增 3 个纯核心 + 外层`受信呈现`）**：

   | 模块 | 档与位置 | 0.2 验证等级（长期目标） | 持有状态 | 输入 | 输出 | 不做 | 应对威胁 | 交付/更新任务 |
   | --- | --- | --- | --- | --- | --- | --- | --- | --- |
   | 会话与角色 | A（`kosmo-server` 外层模块） | A1（保持 A1） | 每会话认证身份、角色集合、配额上限 | 连接与端点身份、授予表、策略变更通知、会话关闭 | 角色校验、`Welcome` 接口表、关闭子对象释放 | 不信自报身份；不允许客户端自升角色；不设输入注入角色 | `GT-08`、`GT-09` | 0.1 `F08/T03`；0.2 `F03/T02` |
   | 缓冲与 surface 生命周期 | A（`kosmo-surface`，D1 纯核心；外层复制入口在 `kosmo-server`） | A1（0.5 Z07 A2） | 缓冲表、surface 角色状态、`epoch`、每会话 surface/缓冲/字节配额计数 | 建立、提交、取代、锁存、复制完成/故障、销毁、会话关闭 | 恰一次 `Released`、配额拒绝、违规（含 `BufferFault`） | 不持指针；不读映射像素 | `GT-10`、`GT-12`、`GT-16` | 0.1 `F08/T02`、`F08/T03` |
   | 视图树 | A（`kosmo-scene`，D1 纯核心） | A1（0.5 Z07 A2） | 逻辑输出、五层栈序、保留区、视图放置与父边界 | 建/毁视图、窗口策略放置决定、输出与保留区配置 | 合成用只读场景、命中测试、拒绝违规放置 | 不制定布局策略；不写像素 | `GT-01`、`GT-04`、`GT-12`、`GT-17` | 0.1 `F08/T01`；0.2 `F01/T02` |
   | 焦点与输入路由 | A（`kosmo-focus`，D1 纯核心） | A1（0.5 Z07 A2） | 焦点持有者、`FocusGen`、`epoch`、按下键集、前台会话、保留键表 | 键事件、E1 `InputRecord`、策略焦点决定、持有者消失、带输入序号请求 | `Enter`/`Leave`、合成释放、定向键事件、拒绝旧代次 | 不解析键义；不读时钟 | `GT-02`、`GT-03`、`GT-14`、`GT-16` | 0.1 `F08/T01`；0.2 `F01/T02` |
   | 全局键的服务器一段 | A（状态 `kosmo-focus`；接线 `kosmo-server` 外层） | A1（状态 0.5 Z07 A2；接线保持 A1） | 保留键表（停止键、核对键、切换键）、短按状态 | 键位表前命中的 E1 保留键物理码 | 前台会话取消请求、外壳切换报告、核对键状态 | 不识别保留键长按（归 krepi 驱动）；不可被抓取 | `GT-01`、`GT-14` | 0.1 `F08/T01`、`F08/T03`；0.2 `F06/T00` |
   | 剪贴板中介 | A（`kosmo-clipboard`，`display/clipboard` D1 纯核心；外层中介在 `kosmo-server`） | A1（0.5 Z07 A2） | 封存快照、类型与版本标签、提供方配额计数、受限模式标志、待读计数 | 复制/粘贴请求、焦点与新近输入序号核验、提供方退出、受限模式通知 | 不可变封存快照、拒绝码、配额变更、受限清空指令 | 不做延迟回拉；不信任非焦点或旧序号；不依赖外壳清空 | `GT-06`、`GT-07`、`GT-12` | 0.2 `F01/T03`、`F05/T01` |
   | 可信标示 | A（`kosmo-indicator`，`display/indicator` D1 纯核心） | A1（0.5 Z07 A2） | `TrustedState`（策略态、活动采集态、前台登记标识、外壳退化态、核对键态、保留区配置） | 策略状态更新/失联、采集态通知、前台变更、外壳卡死信号、核对键触发 | 确定性 `IndicatorDrawPlan`（槽位与固定资产键） | 不持像素缓冲或位图；不解析字体图片；未知态不输出正常 | `GT-01`、`GT-13`、`GT-14`、`GT-15` | 0.2 `F01/T04` |
   | 截屏授权 | A（`kosmo-capture`，`display/capture` D1 纯核心；仅测试构建入口在 `kosmo-server`） | A1（0.8 Z07 A2） | 构建剖面（Release/Test）、授权角色与过期时刻、活动采集集、不可采集 surface 集 | 授权/撤销、开始/结束采集、`MonoTime`、不可采集标记、会话关闭 | 允许/拒绝判定、替代掩码指令、采集标示亮灭信号 | 发布构建零可授予角色、零真实采集入口；不读像素 | `GT-05` | 0.2 `F01/T04`、`F06/T00` |
   | 受信呈现 | A（`kosmo-server` 外层模块，单列自 `DEC-01`） | A1（保持 A1） | 固定预渲染位图资产表（只读）、保留区损伤标记 | `kosmo-indicator` 输出的 `IndicatorDrawPlan`、合成后输出缓冲 | 每帧末帧向保留区写入预渲染位图 | 不依赖 `kosmo-text`/`kosmo-render`；不解析字体图片；不读客户端数据；不用硬件平面 | `GT-01`、`GT-13`、`GT-14`、`GT-15`、`GT-17` | 0.2 `F06/T00` |

   - **非可信基组件分档与基线零不一致核对**：对照 `kosmo@d6ffa00b:layout.toml:153–265`、`kosmo@d6ffa00b:docs/architecture.md:2665–2735` 与组件表 `:4303–4316`：
     - 入口（非 TCB）：`kosmo-proto`（`display/proto`，D0 `pure-core` `export` `provisional`，A1 含模糊测试）。
     - B 档（非 TCB）：`kosmo-compositor`（D2，A0）、输入管线（`kosmo-server` 模块，A0）、`kosmo-server-headless`（D3，A0，含仅限只读映射与 `copy_rows` 的 `unsafe` 孤岛）、`kosmo-server-host`（D3，A0）。
     - C 档（非 TCB）：`kosmo-wm`（D2，A0，仅依赖 `kosmo-types`）。
     - 独立外壳进程（非 TCB）：`kosmo-shell`（`desktop/shell`，A0）。
     - 与 `kosmo@d6ffa00b` 现有布局表、架构文档与组件表逐项核对，不一致为 **0**（0.2 新增的 3 个 D1 纯核心与外层`受信呈现`由 `F01/T03`、`F01/T04`、`F06/T00` 建 crate/模块并随 `F08/T00` 核对组件表）。

6. **跨项目可信基登记：建议列为 `krepi 0.6` 外部引用对象（负责人已定：`OD-U117` `DEC-02`；跨项目边界细化依据 `Krepi 0.1` 答复第 9–14 点）。**
   - **kosmo 立场与建议定义（`krepi 待定`）**：按 `DEC-02`，kosmo 建议将 `kosmo` 可信核心列为 `krepi 0.6`「EL0 可信基可执行规格」（`koine@ccfedc4d:plans/krepi-target-v0.6.md:17`、`:53`）的**外部引用对象**；因“外部引用对象”尚非 krepi 既有类别，是否采纳由 `krepi 0.6` 实例化的计划变更最终定夺（`koine@ccfedc4d:plans/krepi-target-v0.6.md:7`、`:53`）。其定义如下：
     - **不进入** `krepi 0.6` EL0 可信基对象清单的分母与 krepi 验证工程，**不计入** `krepi 0.6` 退出门第 6 项「EL0 可信基对象清单各有可执行规格」（`koine@ccfedc4d:plans/krepi-target-v0.6.md:62`，避免 kosmo 侧晚到阻塞 krepi 门；该推论随 `krepi 0.6` 实例化确认）；
     - 仅在 `krepi 0.6` 名单汇总（`FV12`）与发布声明中引用，用于追踪 `GB4` 跨项目边界假设（决策 2）及 `krepi 0.6` 退出门第 8 项收据输入（`koine@ccfedc4d:plans/krepi-target-v0.6.md:64`；ADR-0052 决策 40 `koine@ccfedc4d:docs/decisions/0052-krepi-long-term-plan.md:908`，`D55`：只作输入、不作判据，晚到时登记发现并写进首个发布声明）。
   - **逐模块验证等级与时点（不将整个可信核心笼统写作 A2）**：按 `koine@ccfedc4d:plans/kosmo-target-scope.md:1078`，`kosmo` 可信核心在 `kosmo 0.1–0.4`（覆盖 `krepi 0.2–0.5` 期间）全部为 **A1**；四个状态机（焦点与输入路由、surface/缓冲与视图树、可信标示、剪贴板中介）在 `kosmo 0.5` 达 **A2**；截屏授权在 `kosmo 0.8` 达 **A2**；`kosmo-server` Tier A 外层模块（会话与角色、受信呈现等）保持 **A1**。所有 A2 Lean 规格留在 `kosmo` 自己的 Lean 工程（ADR-0033 A6 (a)），不进 `krepi` 验证工程。
   - **端口止界与无跨工程连接定理**：可信核心的边界止于设备与传输端口，端口与驱动交接处的胶水位于 `krepi` 集成入口，其等级由 `krepi` 按角色定（`koine@ccfedc4d:plans/kosmo-target-scope.md:1078`）。列为外部引用对象不意味着存在跨工程连接定理；EL0 与内核定理的组合及跨工程连接定理属 1.0 之后的具名余项（`koine@ccfedc4d:docs/decisions/0052-krepi-long-term-plan.md:789`）。
   - **区分两项“晚到”处置**：（i）本 GUI 威胁模型 ADR 若晚于 `krepi 0.6` 实例化到达，其处置随 `krepi 0.6` 实例化确认（`koine@ccfedc4d:plans/krepi-target-v0.6.md:7`；注：`Krepi 0.1` 此次答复第 14 点已更正其 2026-12-09 答复，`koine@ccfedc4d:plans/krepi-target-scope.md:777` 只及于四个状态机收据与 CAP-23 kosmo 界面部分，不含 GUI ADR）；（ii）`kosmo 0.5` 四个状态机 A2 收据晚于 `krepi 0.6` 门到达时，按 ADR-0052 决策 40（`D55`）登记发现并写进声明。

### D3 三个新增纯核心的边界（L9）

7. **三个纯核心的共用规则（规则推出，依据 `RD-07` 与 ADR-0051 决策 25）。**
   - 三个新 crate 均位于 `display/` `D1`，在 `layout.toml` 中登记为 `pure-core = true`、`export = false`、`publish = false`、**不设 `provisional`**、无 `same-layer` 边；目录名照 K17 去 `kosmo-` 前缀。
   - 依赖与纯度：零外部依赖、仅依赖 `kosmo-types`（不依赖 `kosmo-proto` 或彼此，由 K9、K15、K21 机械核对）；无构建脚本与过程宏；`#![no_std]`（可用 `alloc`）、`#![forbid(unsafe_code)]`；无内部可变性、不读时钟（时刻经 `MonoTime` 输入）、不取随机、不用浮点、不用哈希容器；全部步进函数 `step(&mut self, input) -> Outputs` 为全函数不 panic，只读查询为 `&self`。
   - 验证落点：各在对应 `features/display/` 文档写编号需求并附有界穷举冻结向量（≤2 MB，附重新生成命令），供 `0.5 Z07`（`kosmo-clipboard`、`kosmo-indicator`）与 `0.8 Z07`（`kosmo-capture`）A2 规格重放。

8. **剪贴板中介纯核心 `kosmo-clipboard`（交付模型负责人已定：`OD-U117` `DEC-03`；其余边界规则推出）。**
   - **crate 暂名与层**：`kosmo-clipboard`，路径 `display/clipboard`（`display/` D1，纯核心、不导出、不暂定）。
   - **交付模型（`DEC-03` 所选）**：**复制时整份封存交付（Eager snapshot on copy）**。客户端复制时立即将有界类型化载荷封存为服务器不可变快照；粘贴时由服务器同步交付该封存快照，不向提供方发起二次异步拉取。该选择免除 `F00/T03`（L8）与 `F01/T00` 的双向拉取/超时/取消协议，保持单步状态机并消除复制-粘贴 TOCTOU 与提供方退出丢数（`GT-06`、`GT-12`）。
   - **持有状态**：当前封存快照（载荷字节、类型标签列表、版本标签、提供方会话键、字节计数）、受限模式标志、每会话剪贴板配额与全局待处理读取计数、容量上限（单份最大字节数、最大类型数、最大待处理读取数）。
   - **输入**：`SetSnapshot { session, focused_session, input_serial, min_fresh_serial, types, payload, version }`、`ReadSnapshot { session, focused_session, input_serial, min_fresh_serial, wanted_type }`、`ProviderExit { session }`、`ProviderRevoke { session }`、`RestrictedModeChanged { entered: bool }`。
   - **输出**：`SnapshotStored { version, charged_bytes }`、`SnapshotDelivered { session, mime_or_type, version, payload }`、`Denied { session, reason }`（非焦点、旧序号、超配额/字节/类型/待读上限、无匹配类型或空）、`QuotaDelta { session, delta_bytes }`、`Cleared { reason }`。
   - **外层负责的副作用（`kosmo-server`，`F05/T01`）**：协议帧编解码与转发、维护与查询 `kosmo-focus` 的当前焦点会话与最新输入序号、按 `QuotaDelta` 计入提供方配额、从策略服务转发受限模式进入/退出通知并保证与 `kosmo-shell` 状态无关。
   - **不变式清单**：
     - `CB-I1`（焦点与新近输入序号门控）：仅当 `session == focused_session` 且 `input_serial >= min_fresh_serial` 时允许设置或读取；后台或过旧序号请求恒被拒且不改状态（`GT-06`）。
     - `CB-I2`（封存不可变与提供方退出存活）：`SetSnapshot` 成功后快照不可变，提供方退出（`ProviderExit`）不破坏已有封存快照的合法读取，仅按规则释放后续归属（或按 `ProviderRevoke` 显式撤回）。
     - `CB-I3`（配额与有界容量）：单份字节数、类型数与待处理读取数严格不超过构造上限；封存字节计入提供方配额，覆盖或清空时精确归还，超限拒绝且状态不变（`GT-12`）。
     - `CB-I4`（受限模式双向清空）：每次进入或退出受限模式均立即清空当前快照与待读状态并归还配额，不得跨受限边界保留数据（`GT-07`）。
     - `CB-I5`（版本与类型单调一致）：快照版本标签单调递增，读取仅返回快照声明的类型集合内条目。
     - `CB-I6`（确定与全函数）：相同输入序列产出相同输出与配额变化，任何越界/非法输入不 panic。
   - **替身接口**：外层传入的值结构体替身（焦点与序号快照源、受限模式事件源、容量/配额配置），核心不持有 trait 对象。

9. **可信标示纯核心 `kosmo-indicator` 与外层受信呈现边界（归属负责人已定：`OD-U117` `DEC-01`；边界规则推出，`CORE-01`）。**
   - **crate 暂名与层**：`kosmo-indicator`，路径 `display/indicator`（`display/` D1，纯核心、不导出、不暂定）。
   - **持有状态**：`TrustedState`（策略状态 `PolicyState { Normal, Restricted { short_code, elapsed_s }, Unknown }`、活动采集标志 `capture_active: bool`、前台应用登记标识 `Option<AppId>`、外壳健康状态 `ShellHealth { Healthy, Unresponsive }`、核对键按住标志 `check_key_held: bool`、每个输出的保留区矩形配置）。
   - **输入**：`PolicyUpdated(PolicyState)`、`PolicyDisconnected`、`CaptureActiveChanged(bool)`、`ForegroundAppChanged(Option<AppId>)`、`ShellHealthChanged(ShellHealth)`、`CheckKeyChanged(bool)`、`OutputReservedConfigured { output, rect }`。
   - **输出**：确定性 `IndicatorDrawPlan`（按输出分组的有序绘制指令列表：背景条、状态徽章/失败关闭告警、受限短码与计时字形键序列、采集亮灭图标键、外壳退化停止/切换入口键、核对键开启时的前台真实归属键；全部仅引用固定资产键与坐标，不含像素字节）。
   - **外层负责的副作用（`kosmo-server` Tier A 受信呈现模块，`F06/T00`）**：在具备策略通道的版本（`krepi 0.6` `SL18` 或主机测试替身）读取策略状态（重启时先取策略状态再画，失联即转 `PolicyDisconnected`）；在 `krepi 0.2–0.5` 等尚无受限状态来源的环境中按失败即关闭送入 `PolicyState::Unknown`（不画作“正常”）；持有构建期预渲染位图资产表（零 `kosmo-text`/`kosmo-render` 依赖）；在每帧软件合成最后一遍按 `IndicatorDrawPlan` 直接把位图写入保留区（覆盖于合成器输出之上）；仅由服务器保留键路径喂入 `CheckKeyChanged`，绝不向客户端协议暴露核对键设置或查询接口。
   - **不变式清单**：
     - `IN-I1`（纯函数确定性）：相同 `TrustedState` 与保留区配置重复求值必得逐项相同的 `IndicatorDrawPlan`，结果不依赖任何客户端输入或历史渲染状态（`GT-01`）。
     - `IN-I2`（失败即关闭）：初始状态及收到 `PolicyDisconnected` 后状态恒为 `PolicyState::Unknown`，此时 `IndicatorDrawPlan` 必包含非正常/未知告警指令，绝不输出“正常”态（`GT-15`）。
     - `IN-I3`（采集标示充要绑定）：输出计划中的采集标示开启当且仅当 `capture_active == true`（`GT-05`）。
     - `IN-I4`（外壳卡死退化可达）：当 `ShellHealth::Unresponsive` 时，输出计划必显式呈现服务器自绘的停止与切换退化入口（`GT-14`）。
     - `IN-I5`（核对键真实揭示）：当 `check_key_held == true` 时，输出计划必呈现可信核心记录的前台应用真实归属标识，不可被客户端表面覆盖（`GT-01`）。
     - `IN-I6`（零越界绘制）：全部绘制指令的目标矩形均严格落在对应输出的保留区之内，且全函数不 panic（`GT-17`）。
   - **替身接口**：测试与 `F06/T00` 使用策略状态注入替身（可模拟正常、受限与失联）和 `IndicatorDrawPlan` 断言/位图映射替身。

10. **截屏授权纯核心 `kosmo-capture` 与 0.2 协议槽位预留（协议槽位负责人已定：`OD-U117` `DEC-04`，**非原推荐项**；边界规则推出）。**
    - **crate 暂名与层**：`kosmo-capture`，路径 `display/capture`（`display/` D1，纯核心、不导出、不暂定）。
    - **协议对象槽位（`DEC-04` 所选：选项 2，非原推荐项）**：
      - 在 `kosmo-proto` 预留 1 个 `Capture` 协议对象槽位，0.2 中对该对象的 `Bind` 请求**一律返回 `Unsupported` 且会话保持**（无真实采集请求或像素回传消息生效）。
      - **严格 L9/L8 锁定面边界（`LOCK-01`）**：本 ADR 只定 L9，**不**在此分配 L8 线协议对象编号。本决定作为明确输入交给 `kosmo/0.2/F00/T03` D3（L8，按“12 号起按加入次序一次定号”一次定下 `Capture` 预留对象号与 `wayland_table` 行）及 `kosmo/0.2/F01/T00`（与 7–11 号预留对象同口径落实 `Bind -> Unsupported` 负例与对照表检查）。
      - **发布构建零入口约束不变**：发布构建（non-test build）中可授予的截屏角色仍恒为 0、真实采集入口恒为 0（对齐 `kosmo/0.2/F06/T00` D4）；0.2 中 `kosmo-capture` 的功能经纯核心测试、有界穷举冻结向量（`F01/T04`）与仅测试构建的服务器采集替身（`F06/T00`）验证；完整采集接口、同意对话框（`0.8 H14`）、门户（`0.8 J12`）与 `CAP-17` 导出留待目标全集 0.8 的 `S12`。
    - **持有状态**：`BuildProfile { Release, Test }`、授权记录表（会话键、授予范围、过期时刻 `MonoTime`）、活动采集表 `ActiveCapture`、标记为不可采集（`uncapturable`）的 surface 集合、上限参数。
    - **输入**：`GrantRole { session, scope, expires_at, now }`、`RevokeRole { session }`、`StartCapture { session, target, now }`、`StopCapture { capture_id }`、`Tick { now }`、`SetUncapturable { surface, uncapturable }`、`SessionClosed { session }`。
    - **输出**：`CaptureAllowed { capture_id, mask_surfaces }`、`CaptureDenied { session, reason }`（发布构建拒绝、无角色、授权过期、超上限）、`CaptureStopped { capture_id, reason }`、`IndicatorCaptureActive(bool)`。
    - **外层负责的副作用（`kosmo-server`，`F06/T00` 仅测试构建）**：发布构建固定以 `BuildProfile::Release` 构造且不编译/不暴露任何采集调用路径；测试构建仅向 `kosmo-capture` 允许的会话执行合成结果读取，且必须对 `mask_surfaces` 中的不可采集 surface 区域写入统一替代内容；将 `IndicatorCaptureActive(bool)` 实时同步给 `kosmo-indicator`。
    - **不变式清单**：
      - `CP-I1`（发布构建零授权）：当 `BuildProfile::Release` 时，任何 `GrantRole` 与 `StartCapture` 均恒返回拒绝，`ActiveCapture` 恒为空（`GT-05`）。
      - `CP-I2`（无角色与过期必拒）：无有效角色或 `now >= expires_at` 时 `StartCapture` 必被拒；`Tick { now }` 推进至到期时立即终止对应活动采集并输出 `CaptureStopped`（`GT-05`）。
      - `CP-I3`（不可采集强制替代）：凡标记 `uncapturable` 的 surface 均恒出现在允许输出的 `mask_surfaces` 集合中，采集结果不得包含其真实像素（`GT-05`）。
      - `CP-I4`（采集标示充要绑定）：输出给 `kosmo-indicator` 的 `IndicatorCaptureActive` 为 `true` 当且仅当 `ActiveCapture` 非空；最后一条活动采集停止、过期或会话关闭时必同步输出 `false`（`GT-05`）。
      - `CP-I5`（会话关闭清理）：`SessionClosed` 立即撤销该会话全部角色与活动采集，不留悬挂句柄。
      - `CP-I6`（有界与全函数）：授权表与活动采集数受构造上限约束，任何输入序列不 panic。
    - **替身接口**：授权与 `MonoTime` 注入替身（供 `F01/T04` 有界穷举）、测试构建像素替代与标示同步替身（供 `F06/T00` 替代金样与标示亮灭验证）。

### D4 ADR-0051 复核条件第 6 条与锁定面核对（L9）

11. **ADR-0051 复核条件第 6 条逐条结论（决策 26 负责人已定：`OD-U117` `DEC-05`；决策 22 随 `DEC-01`；决策 19、27 规则推出）。**
    - **决策 19（分档与窄接口，`REV-01`）——沿用。** 理由：A/B/C 三档定义、`kosmo-proto` 入口非 TCB 以及 B/C 档仅经 `&self` 与值消息与核心交互的窄接口完全容纳 0.2 新增的 3 个 A 档纯核心与外层受信呈现模块，且与 `kosmo@d6ffa00b` 零不一致。
    - **决策 22（可信模块清单，`REV-02`）——改为：自 0.2 起在 0.1 既定 5 个可信模块基础上扩展为决策 5 的 0.2 完整 L9 可信模块清单（0.1 既定 5 项及边界不变）。** 理由：落实 ADR-0051 复核条件第 6 条（由 S18 给出 0.2 可信标示区、截屏授权与剪贴板中介的需求来源）及 `DEC-01`（单列 `kosmo-server` Tier A 外层`受信呈现`模块），并逐项补齐 `GT-01`–`GT-22` 威胁来源。
    - **决策 26（`kosmo-wm` 是否拆进外壳进程，`DEC-05`）——沿用。** 理由：负责人 `DEC-05` 定 0.2 仍与 `kosmo-server` 同进程、维持可拆分的 `WindowPolicy` 值消息边界，Tier A 核心独立拒绝违规放置；该选择对齐 `kosmo/0.2/F03/T02` D3 替身测试，避免在 0.2 引入跨进程异步策略 IPC 与竞态，同进程故障范围（策略 panic 结束服务器、0.2 由 S14 重连恢复）照实写入架构与安全文档，留待后续版本复核。
    - **决策 27（受信呈现，`REV-03`）——沿用。** 理由：软件合成末帧贴构建期预渲染位图、不用硬件平面、失败即关闭、零 `kosmo-text`/`kosmo-render` 依赖的路线不变；决策 9 补齐了逻辑状态（`kosmo-indicator`）与像素绘制（外层受信呈现）的分界；UD-55 OFL-1.1 核对与资产生成方式归 `kosmo/0.2/F00/T03` D4。

12. **锁定面核对（规则推出，`LOCK-01`）。**
    - 本 ADR 只定 **L9** 一行，冲突为 **0**；引用其他锁定面（L4–L8、L10–L12）只写名称与所在任务，不改他行。详细对照表见下文「锁定面核对」一节。

### D5 跨项目征询、ADR 空号核对与零原型

13. **跨项目征询与合并前告知（规则推出，依据 `RD-09`）。**
    - 送审前已于 `2026-12-11T06:14:47Z` 向 `Krepi 0.1 [a9cd95]` 发出征询（原文 `artifacts/kosmo/0.2-f00-t01/b1-krepi-consult-draft.md`，SHA-256 `8d9676ce81afe10ac3dcbb527fc60ec88054a1b6cd4c9955276da7c1f0860cad`；送达回执 `artifacts/kosmo/0.2-f00-t01/b1-krepi-consult-sent.md`）。
    - **`Krepi 0.1 [a9cd95]` 答复（已收到并全部采纳）**：`2026-12-11T06:33:24Z` 收到答复，归档于 `artifacts/kosmo/0.2-f00-t01/b1-krepi-reply.md`（SHA-256 `e0942636a7e44b5ce27dc7b7a0500a2912b79e73f3144e9887d868aeb5d2b661`；对方逐条核对记录 `artifacts/krepi/kosmo02-s18-consult-2026-12-11/verdict.md`）。结论：**三点方向与 ADR-0020、krepi 0.2/0.6 规划一致，无冲突，不需 krepi 负责人决定**；所提 25 项措辞与边界细化（严守“不写输入驱动进 krepi 可信基、不写 krepi 0.2 提供受限状态、不假设内核延迟撤销、不改变 ADR-0020 任一句读法”四条底线，补齐 ADR-0020/0034/0035/0049/0052 精确出处、逐模块 A1/A2 时点、`DEC-02` 作为 kosmo 建议且不计入 0.6 门第 6 项分母、Q-056/AP14 待定项及 0.2–0.5 无策略来源退化口径）已全数吸收至决策 1–6 与决策 9。
    - 本 ADR 经级 0 审阅与负责人批准、合并之前，再向 `Krepi 0.1` 发出合并前告知并将记录写入批 1 历史记录。

14. **ADR 空号双查与零原型（规则推出，依据 `RD-09`）。**
    - 候选号 `0089` 已在写作时经 4 源核对无占用，开 PR 之前与合并之前各再查一次 `origin/main` 与开放 PR；本 ADR 涉及的所有设计选择均在候选表内完成比较（每项 `≤3` 候选），无需原型（原型数 **0**）。

## 候选比较表（`DEC-01`–`DEC-05`，原型 0）

| 项 | 判据 | 候选（≤3） | 收益 | 代价与影响 | 结论 |
| --- | --- | --- | --- | --- | --- |
| `DEC-01` | D2 | **（a）逻辑状态归 `kosmo-indicator`（D1 纯核心），像素绘制单列为 `kosmo-server` Tier A 外层受信呈现模块（所选，原推荐）** | 保持纯核心零像素/位图资产；1:1 对齐 `F01/T04`（A1→0.5 A2）与 `F06/T00`（A1 外层，级 2）及 ADR-0051 决策 19/27 | `F08/T00` 组件表增加 1 行外层可信模块，需 `CORE-01` 绘制指令接口 | 所选（`OD-U117`） |
| `DEC-01` | D2 | （b）合并为单一模块“可信标示与受信呈现”（纯核心加外层） | 清单维持 8 项 | 模糊 0.5 Z07 A2 纯状态机与 A1 外层位图绘制边界 | 不采纳 |
| `DEC-01` | D2 | （c）为受信呈现另建独立 D1 纯核心 crate | 隔离位图布局 | 与 `plans/kosmo-0.2.md`（3 个新纯核心）和 `F01/T04`（2 crate）冲突，需计划变更 | 不采纳 |
| `DEC-02` | D2 | **（a）建议列为 `krepi 0.6`「EL0 可信基可执行规格」外部引用对象（不进分母与验证工程，不计入 0.6 门第 6 项，仅登记边界假设与门第 8 项输入，A2 留在 `kosmo` 工程；是否采纳由 `krepi 0.6` 实例化定）（所选，原推荐）** | 对齐 `plans/krepi-target-v0.6.md` 与 `Krepi 0.1` 答复，保证 `GB4` 假设在 `krepi 0.6` 实例化与声明中可追踪且不耦合证明门 | `krepi 0.6` 实例化时需确认是否采纳并在 `FV12` 维护跨项目引用条目 | 所选（`OD-U117`） |
| `DEC-02` | D2 | （b）不列入 `krepi 0.6` 对象清单，仅在门第 8 项输入表关联收据 | `krepi 0.6` 对象表纯内部化 | 弱化 `GB4` / `GT-07` / `GT-14` / `GT-15` 跨项目假设的可追踪性 | 不采纳 |
| `DEC-03` | D3 | **（a）复制时整份封存交付（Eager snapshot on copy）（所选，原推荐）** | 逐字对齐 `F01/T03` D2；免去 `F00/T03`（L8）与 `F01/T00` 双向拉取/超时/取消协议；保持单步状态机（0.5 Z07）并消除 TOCTOU 与提供方退出丢数 | 未粘贴的复制也在有界配额内拷贝一份（0.2 文本/公式载荷可接受） | 所选（`OD-U117`） |
| `DEC-03` | D3 | （b）延迟拉取后封存（Lazy pull on paste） | 未粘贴时不拷贝内存 | 迫使 L8/`F01/T00` 增加双向拉取线协议与模糊测试，增加异步挂起状态机与超时复杂度 | 不采纳 |
| `DEC-03` | D3 | （c）混合（小载荷复制封存、大载荷延迟拉取） | 兼顾大载荷内存 | 协议、模糊测试、穷举状态与边界用例翻倍，0.2 无明显收益 | 不采纳 |
| `DEC-04` | D3 | （a）0.2 不要协议对象，机制与角色只在测试构建存在（原推荐） | 0.2 L8/`F01/T00` 零线格式变动，发布构建零入口保障最强 | 对象号推迟至 `0.8 S12` 分配 | 不采纳 |
| `DEC-04` | D3 | **（b）在 `kosmo-proto` 预留 `Capture` 槽位但绑定返回 `Unsupported`（所选，非原推荐）** | 随 0.2 一次性定号（`F00/T03` D3，12 号起）提前钉住 `Capture` 槽位与 `wayland_table` 行，同时保持 0.2 绑定恒拒、发布构建 0 角色 0 真实入口 | 向 `F00/T03` D3（L8）与 `F01/T00` 增加 1 个预留对象号、`wayland_table` 行与 `Unsupported` 负例 | 所选（`OD-U117`，非原推荐） |
| `DEC-04` | D3 | （c）0.2 即完整加入 `Capture` 协议对象（非测试构建拒绝） | 提前演练采集线格式 | 与 `F06/T00` 不含（`0.8 S12`）冲突，且在 `0.8 H14`/`J12` 冻结前过早锁死线格式 | 不采纳 |
| `DEC-05` | D4 | **（a）沿用 ADR-0051 决策 26：0.2 仍与 `kosmo-server` 同进程、维持可拆分 `WindowPolicy` 边界，留待以后复核（所选，原推荐）** | 对齐 `F03/T02` D3 替身测试，避免向 `F00/T03`/`F01/T00`/`F03/T02` 引入跨进程异步策略 IPC 与竞态 | `kosmo-wm` panic 仍终止服务器进程（0.2 由 S14 重连恢复），故障范围照实声明 | 所选（`OD-U117`） |
| `DEC-05` | D4 | （b）改为 0.2 即拆入独立外壳进程 | 更早隔离策略 panic | 迫使 `F00/T03`/`F01/T00` 新增异步策略 IPC 并大幅超出 `F03/T02` 预算 | 不采纳 |

## 锁定面核对（D4，`LOCK-01`）

本 ADR 只定 **L9** 一行，冲突为 **0**；引用他行只写名称与所在任务，不改他行。

| 编号 | 锁定面 | 定于本 ADR | 0.2 实现行 | 改动或复核条件 | 冲突 |
| --- | --- | --- | --- | --- | --- |
| L9 | GUI 威胁模型与可信基清单、0.2 可信模块清单（9 项）、三个新纯核心边界（`kosmo-clipboard`、`kosmo-indicator`、`kosmo-capture`）与 ADR-0051 复核条件第 6 条结论 | 决策 1–12 | `kosmo/0.2/F01/T02`、`kosmo/0.2/F01/T03`、`kosmo/0.2/F01/T04`（级 2）；服务器外壳 `kosmo/0.2/F05/T01`、`kosmo/0.2/F06/T00`（级 2） | 见下文「复核条件」第 1–5 条 | 0 |

引用的其他锁定面（只写名称与所在任务，本 ADR 不改任何一条）：

| 编号 | 锁定面 | 所在任务或定处 | 本 ADR 引用之处 |
| --- | --- | --- | --- |
| L4 | 事件记录 | `kosmo/0.1/F00/T01` D4（ADR-0043）；0.2 核对归 `kosmo/0.2/F00/T03` D5 | `InputRecord`、`MonoTime`（决策 2、5、7、10） |
| L5 | 平台边界 | `kosmo/0.1/F00/T01` D4（ADR-0043） | 主机传输边界隔离说明（决策 5） |
| L6 | 框架架构 | `kosmo/0.1/F00/T02` D1（ADR-0045）；0.2 增补归 `kosmo/0.2/F00/T03` D1 | 两级焦点代次协作与剪贴板 trait 下游对齐（决策 3 `GT-03`、`DEC-03`） |
| L7 | 渲染、文字与确定性 | `kosmo/0.1/F00/T02` D2（ADR-0045）；0.2 增补归 `kosmo/0.2/F00/T03` D2 | 受信呈现零 `kosmo-text`/`kosmo-render` 依赖与 B21 字体规则（决策 5、9、11） |
| L8 | 显示协议 v0（暂定） | `kosmo/0.1/F00/T03` D1（ADR-0051）；0.2 兼容追加归 `kosmo/0.2/F00/T03` D3 | `kosmo-proto` 入口非 TCB、`BufferFault`、`Capture` 预留槽位（`>= 12` 编号与 `wayland_table` 行交 `F00/T03` D3 一次定号）与 7 号嵌入预留（决策 3、5、8、10） |
| L10 | 设备端口与客户端传输 | `kosmo/0.1/F00/T03` D3（ADR-0051）；0.2 核对归 `kosmo/0.2/F00/T03` D5 | `copy_rows` 读故障安全与设备端口无注入边界（决策 2、3、5） |
| L11 | 仓库布局 | ADR-0033 决策 21 | `display/` D1 纯核心规则、`pure-core`/`export`/`provisional` 字段与 K9/K15/K21（决策 5、7） |
| L12 | 键位表与停止键的服务器一段 | `kosmo/0.1/F00/T03` D3（ADR-0051）；0.2 核对归 `kosmo/0.2/F00/T03` D5 | 键位表前按 HID 物理码截获保留停止键与核对键（决策 3 `GT-14`、决策 5） |

## 不采纳的方案

- **`DEC-01`**：不采纳（b）合并“可信标示与受信呈现”（模糊 0.5 Z07 A2 纯状态机与 A1 外层位图绘制的分界）与（c）为受信呈现单建 D1 纯核心 crate（与 0.2 三个新纯核心规划及 `F01/T04` 冲突）。
- **`DEC-02`**：不采纳（b）不列入 `krepi 0.6` 对象清单（弱化 `GB4` 跨项目假设在 `krepi 0.6` 实例化与声明中的可追踪性）。
- **`DEC-03`**：不采纳（b）延迟拉取后封存与（c）混合模式（均迫使 L8/`F01/T00` 增加双向拉取线协议与模糊测试，并使 `F01/T03` 与 `0.5 Z07` 增加异步挂起与超时状态机）。
- **`DEC-04`**：不采纳原推荐项（a）0.2 完全不预留协议对象（负责人选定选项（b）在 0.2 随 L8 一次定号预留 `Capture` 槽位且绑定返回 `Unsupported`，提前固定槽位）与（c）0.2 即完整加入 `Capture` 协议对象（与 `F06/T00` 排除项冲突且过早锁死 0.8 同意与门户线格式）。
- **`DEC-05`**：不采纳（b）0.2 即把 `kosmo-wm` 拆入独立外壳进程（迫使 `F00/T03`/`F01/T00` 引入异步策略 IPC 并大幅超出 `F03/T02` 预算）。

## 未改变的事项

- [ADR-0020](0020-krepi-threat-model-integrity.md) 与 [ADR-0051](0051-kosmo-display-stack.md) 的正文及页首注记不改；ADR-0051 决策 22 中 0.1 的 5 个既定可信模块不变。
- L1–L8、L10–L12 的规则与锁定归属不改；`kosmo/0.2/F00/T03` 与其余任务行的完成判据不改；`kosmo@d6ffa00b` 代码在批 1 不改；冻结附表 `f00-t01-*.tsv` 不改。
- 不在本 ADR：三个纯核心实现（`F01/T03`、`F01/T04`）、L6–L8 增补与 UD-55 OFL-1.1 核对及决策 13 复核（`F00/T03`）、受限模式策略（目标全集 0.5 的 S12、S13、S15）、四个状态机 A2 规格（目标全集 0.5 的 Z07）、截屏授权 A2（目标全集 0.8 的 Z07）及真实采集接口（目标全集 0.8 的 S12）。

## 后果与取舍

- **收益**：在首个 0.2 可信核心代码之前锁定完整 GUI 威胁模型（22 项不复用编号）、0.2 九项 L9 可信模块清单与三个 D1 纯核心边界；`DEC-03` 整份封存交付使剪贴板状态机与 L8 协议保持简洁可穷举；`DEC-04` 预留 `Capture` 槽位提前稳定 L8 对象编号空间，同时保持发布构建 0 角色 0 真实入口；`DEC-02` 在 `krepi 0.6` 保持 `GB4` 假设可追踪而不耦合证明门。
- **代价**：`F00/T03` D3（L8）与 `F01/T00` 需为 `Capture` 预留槽位分配 1 个 `>= 12` 对象号、加 1 行 `wayland_table` 与 `Bind -> Unsupported` 负例；`F08/T00` 组件表需维护外层`受信呈现`行；`DEC-03` 对未粘贴复制仍产生有界配额内的一份快照拷贝；`DEC-05` 下 `kosmo-wm` 与服务器同进程，其 panic 仍终止服务器进程（0.2 由 S14 重连恢复）。
- **风险与缓解**：
  1. `DEC-04` 预留的 `Capture` 槽位若被误赋予 0.2 真实绑定或角色，将破坏 `GT-05` 发布构建零入口保证。缓解：`F01/T00` 强制 `Bind -> Unsupported` 负例，`F01/T04` 与 `F06/T00` 强制发布构建可授予角色恒为 0 与入口恒为 0 检查。
  2. 同进程 `kosmo-wm` 或 `kosmo-server-headless` `copy_rows` 缺陷导致服务器进程退出或崩溃。缓解：窄接口（K5/K9）、`copy_rows` 独立 `unsafe` 模块级 2 审阅、S14 重连恢复与公开文档如实声明故障范围。
  3. 仅登记威胁（`GT-19`–`GT-22`）在未来版本启用对应功能时遗漏负例。缓解：在目标全集对应代码与复核条件第 5 条显式绑定启用门槛。

## 复核条件

1. **0.5 `Z07` A2 规格定稿**：`kosmo-focus`、`kosmo-surface`/`kosmo-scene`、`kosmo-indicator`、`kosmo-clipboard` 四个状态机写成 Lean A2 规格时，若发现不变式或边界与本 ADR 冲突，另写 ADR 修订 L9。
2. **`kosmo-wm` 拆分时机**：进入设备版本外壳恢复（目标全集 0.4 的 H11）或后续安全复核评估把 `kosmo-wm` 拆入独立外壳进程时，复核决策 11（决策 26 沿用结论）。
3. **0.8 `S12` 启用真实截屏**：目标全集 0.8 的 S12 配合同意对话框（H14）与门户（J12）激活 `Capture` 协议对象及 CAP-17 导出时，复核决策 10 的发布构建零角色约束与 `kosmo-capture` A2 规格。
4. **`krepi 0.6` 实例化与 `GB4` 假设冲突**：`krepi 0.6` 实例化「EL0 可信基可执行规格」或 `krepi 0.2` 冻结 `IF-18`/`IF-19`/`IF-24` 时，若 `GB4` 第 1–5 项任一边界假设或待定前提不成立，复核决策 2、6 与受影响威胁条目。
5. **新特权角色、硬件平面或兼容服务启用**：启用跨进程嵌入（S06）、光标协议（0.8 S11）、Wayland/Xwayland 兼容服务（0.8 J07/J08）、输入法/无障碍特权角色（K09/W08）或硬件平面多平面扩展时，复核对应 `GT-19`–`GT-22` 的对策与验证方法。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随 `kosmo/0.2/F00/T01` 批 1 PR 合入（预算 M，≤2 PR 中的第 1 个，级 0，经负责人批准后合并）。同一 PR 包含批 1 记录 [2026-12-10-f00-t01-batch1.md](../../progress/history/kosmo/2026-12-10-f00-t01-batch1.md) 与 [0.2 阶段状态](../../progress/projects/kosmo-0.2.md)（任务行、下一步、已决定 `OD-U117`）。
- **给下游的输入（不改各任务判据，由对应任务开工记录照纳入）**：
  - `kosmo/0.2/F00/T03` D3（L8）与 `kosmo/0.2/F01/T00`：按决策 8（`DEC-03` 整份封存，无双向拉取协议）设计剪贴板协议对象；按决策 10（`DEC-04`）在 12 号起一次定号中为 `Capture` 预留 1 个对象槽位、登记 `wayland_table` 行并实现 `Bind -> Unsupported`（与 7–11 号预留对象同口径）。
  - `kosmo/0.2/F01/T03`：按决策 7、8 交付 `display/clipboard`（`kosmo-clipboard`，D1 纯核心、冻结向量 ≤2 MB）。
  - `kosmo/0.2/F01/T04`：按决策 7、9、10 交付 `display/indicator`（`kosmo-indicator`）与 `display/capture`（`kosmo-capture`）两个 D1 纯核心及冻结向量。
  - `kosmo/0.2/F05/T01`：按决策 5、8 交付 `kosmo-server` 剪贴板中介外层。
  - `kosmo/0.2/F06/T00`：按决策 5、9、10 交付 `kosmo-server` Tier A 外层`受信呈现`模块（对接 `kosmo-indicator`）及仅测试构建的截屏机制（发布构建 0 角色 0 入口）。
  - `kosmo/0.2/F08/T00`：按决策 5 核对组件表新增 3 个纯核心与外层`受信呈现`行，L9 对照不一致为 0。
- **批 2（D6）**：本 ADR 合入后，在 `kosmo` 开第 2 个 PR 新建 `docs/security.md` 并更新 `docs/architecture.md` `Trusted core and execution`（`F00/T02` PR 1 `kosmo#72` 已合入，合并次序前提已满足；纯技术英文、零私有代码/编号/仓名、0 命中检索、相对链接失效 0、0 s CI 增量份额）。

## 负责人的回答

以下照录负责人经提问工具作出的 `OD-U117` 全部决定（原文见项目组工件目录 `kosmo/owner-answers/`，不入库）：

| 日期（LA） | 项 | 决策 | 所选（原文） | 备注 |
| --- | --- | --- | --- | --- |
| 2026-12-10 | `DEC-01` | 5、9、11 | `(Recommended) 逻辑状态归可信标示纯核心 kosmo-indicator（D1），像素绘制单列为 kosmo-server Tier A 外层受信呈现模块` | 推荐项（`owner-answers-kosmo-20261211T0616Z.json` Q1） |
| 2026-12-10 | `DEC-02` | 6 | `(Recommended) 列为 krepi 0.6 外部引用对象（仅登记边界假设与门第 8 项输入，A2 留在 kosmo 工程）` | 推荐项（`owner-answers-kosmo-20261211T0616Z.json` Q2） |
| 2026-12-10 | `DEC-05` | 11 | `(Recommended) 沿用：0.2 仍与 kosmo-server 同进程、维持可拆分 WindowPolicy 边界，留待以后复核` | 推荐项（`owner-answers-kosmo-20261211T0616Z.json` Q3） |
| 2026-12-10 | `DEC-03` | 8 | `(Recommended) 复制时整份封存交付（Eager snapshot on copy）` | 推荐项（`owner-answers-kosmo-20261211T0617Z.json` Q1） |
| 2026-12-10 | `DEC-04` | 10 | `在 kosmo-proto 预留 Capture 槽位但绑定返回 Unsupported` | **非推荐项**（`owner-answers-kosmo-20261211T0617Z.json` Q2） |
| 2026-12-10 | ADR 批准 | 全部 | (Recommended) 批准 ADR-0089，完成合并前告知 Krepi 0.1、空号复查与 CI 后由本会话合并 | 推荐项（`owner-answers-kosmo-20261211T0658Z.json` Q1）；级 0 审阅 `pass`（`b1-r1.md`），开 PR 后合并前告知 `Krepi 0.1` |

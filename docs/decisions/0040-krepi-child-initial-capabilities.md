---
kind: adr
date: 2026-11-11
status: accepted
projects: [krepi]
relations:
  - {type: revises, adr: ADR-0020, part: "决策 3 的 P2"}
  - {type: within, adr: ADR-0021, part: "OM-2、OM-3、OM-7"}
  - {type: within, adr: ADR-0034, part: "决策 1"}
basis: [progress/history/krepi/2026-11-11-f04-t08-start.md]
---

# ADR-0040：krepi 子进程的初始 capability 与 capability 槽规则（修订 ADR-0020 的 P2）

- 日期：2026-11-11（America/Los_Angeles）；负责人的决定作于 2026-11-11。
- 编号：0040。写作时 main（`7ed97f3`，#324 的合并提交）上最大的编号是 0039（[ADR-0039](0039-kyto-form-families-and-cm5-platform.md)），本机 casxi-build 的各 worktree、本地分支与 origin 的分支中都没有占用 0040 的草稿；检查脚本要求编号连续，开 PR 与合并前再查一次，先合并者取号。
- 状态：已采纳（负责人 2026-11-11 以结构化问题批准，连同下文标“读法”的各条与 `krepi/0.1/F04/T08` 开工记录停止条件第 11 项；经批准后合并）。本 ADR 与 `krepi/0.1/F04/T08` 的开工记录及其计划变更在同一个 PR 中提交。标“负责人已定”的各条直接来自下列决定，写明题号；标“规则推出”的各条由决定按规则或先例推出；标“读法”的各条随本 ADR 请负责人批准。规则以本 ADR 与 ADR-0020 的其余部分为准；`krepi/0.1/F04/T08` 的 krepi PR 2 合并后，对使用者以 krepi `docs/security.md` Internal choices 一节的 Slots 一条为准。
- 后续变更：暂无。
- 依据：负责人 2026-11-11 在协调会话中以结构化问题作出的两项决定，原文在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/krepi/f04-t08/start-answers.md`（不入库），问题、选项与所选见 [开工记录](../../progress/history/krepi/2026-11-11-f04-t08-start.md#开工时的决定2026-11-11)：
  1. Q2（子进程的初始 capability）：“(a) 派生项加播种（推荐）：固定槽放创建者条目的派生项（权利由掩码给出），至多播种 4 项，都可撤；启动信息逐次 call 每次 16 字节；需要计划变更：capabilities 契约两处（CC:92–93 等）、objects 需求一处（OR:438–439）、P:322（F04/T08）与 P:452（V05/T00）。”
  2. 定稿后的确认，问题 A（SE:204–207 的 Slots 一条与 ADR-0020 P2 的字面）：所选“SE 加分句，同时修订 ADR-0020 的 P2”，未取推荐（推荐项是 SE 加分句、ADR 不改、登记一条发现）。协调会话据此记下：另写一份修订 ADR-0020 P2 的 ADR，由负责人批准，与开工记录同时提交；那条发现不登记。

  问题 A 所取的不是推荐项。定稿时为 P2 拟登记的发现没有登记，本 ADR 不占用发现编号。同一轮的问题 B（计划变更超出回答所列的部分）取全部接受，不属本 ADR。
- 关系：
  - **修订 [ADR-0020](0020-krepi-threat-model-integrity.md) 决策 3 的 P2。** 加上子进程的初始 capability 这一情形（决策 1）；P2 的原文与 ADR-0020 的其余决策不改（决策 2）。ADR-0020 的正文不改，页首的“后续变更”一条追加注记，随本 PR 加入。
  - 在 [ADR-0021](0021-krepi-object-abi-vm-execution.md) 的 OM-2、OM-3（句柄是调用者表的槽号加该槽的代次）、OM-7（初始 capability 在子进程提交的同一写集内）与 [ADR-0034](0034-krepi-process-posix-linux-baseline.md) 决策 1（进程从启动消息得到 pid，POSIX 父进程不持有子进程的内核 capability）之内（规则推出）。
  - 随附的 krepi 文字改动不由本 ADR 另加：SE 的分句与 capabilities 契约、objects-capabilities 域页面的各处已由 `krepi/0.1/F04/T08` 开工时的 [计划变更](../../plans/krepi-id-migration.md#krepi01f04t08-开工时的计划变更2026-11-11) 加进它的任务行（D2、D4），在它的 krepi PR 2 中改写；本 ADR 给出 SE 分句依据的规则。
  - 本 ADR 只记录负责人决定，与开工记录同一个 PR，按 TS-03 不计入任何任务预算。
- 基线：casxi-build main@`7ed97f3`（本 ADR 所在分支的基点）；krepi main@`7b131a5`（krepi #42 的合并）。下文 A20:n 指 ADR-0020 第 n 行（本 PR 只在它页首已有的“后续变更”一条中追加文字，行号不变）；SE:n、CC:n、OC:n、OR:n 分别指 krepi@`7b131a5` 的 `docs/security.md`、`docs/domains/objects-capabilities/capabilities/contract.md`、`docs/domains/objects-capabilities/objects/contract.md` 与 `docs/domains/objects-capabilities/README.md` 第 n 行；P:n 指 [krepi 0.1 计划](../../plans/krepi-0.1.md) 第 n 行。本 ADR 不改 krepi。
- 公开性：本 ADR 在私有的 casxi-build 中。写进 krepi 的文字按 [krepi 交付计划](../../plans/krepi.md#项目边界) 的“文档语言与角度”一条：不写里程碑、任务、提案与决策编号，不提私有仓库；SE 的分句与契约只写规则本身。

## 背景

1. **P2 的字面。** A20:28 写：“P2 capability 槽由调用者指定：创建、复制、派生、接收由调用者给出自己表中的目标槽，内核只查它空闲；四类操作各多一个 ABI 参数，进 `krepi/0.1/F04/T00` 的 v1 清单。”SE:204–207 写同一规则：“A capability that an operation creates, copies, derives or receives goes to the slot of the caller's own table that the caller names, and the kernel only checks that the slot is free.”
2. **Q2 (a) 的做法。** 子进程一个 capability 都没有时既不能接收也不能调用（开工记录 Q2）。负责人所取的做法（开工记录“执行者写定”第 17、19 条）：创建者的子进程提交（`spawn_commit`）在一个写集内建立子进程与子线程，把它们的首个 capability 以全部权利装进创建者表中由创建者命名的两个槽，这是 P2 原文的“创建”；同一写集还在子进程表的两个固定槽放入这两个新条目的派生项，权利等于创建者在 `spawn_begin` 中给出的掩码，掩码为 0 时该槽不放；并把创建者以 `spawn_grant` 暂存的至多 4 项（`SPAWN_GRANTS`）以复制放进子进程表中创建者命名的槽，每项要 GRANT，只减权，保留 badge。两种放入都经 capabilities 组件的预留与提交（CC:92–93、:495–551），放入的都是源的后代，可被撤回。
3. **字面不包含这一情形。** `spawn_commit` 是创建者自己的操作，它放入的是子进程的表，不是调用者自己的表；固定槽由创建规则给出，也不由调用者命名。“子进程开始之前没有自己的操作”说的是子进程，回应不了创建者的这次操作。开工记录按逐项列举的标准不把它写成读法，建议 SE 加一个分句、ADR-0020 不改、登记一条发现；负责人取 SE 加分句并同时修订 P2（依据 2）。root 的首批 capability 同样不由 root 命名，由内核在 root 的启动中放进固定槽（CC:360–363、:782–783）；启动不是 EL0 发起的操作，P2 原文的四类操作不含它。

## 决策

1. **P2 加上子进程的初始 capability（负责人已定，问题 A；规则的内容来自 Q2 (a)，槽的细则来自开工记录“执行者写定”第 17、19 条，标“规则推出”的各句由此推出）。** P2 改为下列三点，第一点是原文：
   - capability 槽由调用者指定：创建、复制、派生、接收由调用者给出自己表中的目标槽，内核只查它空闲；四类操作各多一个 ABI 参数，进 `krepi/0.1/F04/T00` 的 v1 清单；
   - 在 EL0 发起的操作中，子进程的初始 capability 是唯一的另一种放入：创建组件的子进程提交在建立子进程的同一写集内、子进程第一次运行之前，把它们放进子进程的表，只落在两种槽中。一是创建规则固定的槽，恰好两个，进程与线程各一个，放创建者表中子进程与子线程新条目的派生项，权利等于创建者给出的掩码，掩码为 0 时该槽不放；固定槽的位置由创建契约写出，开工记录写定为槽 0、1。二是创建者命名的播种槽，至多 4 个，以复制（不是移动）放入创建者所持条目的派生项，每项要 GRANT，只减权，保留 badge。内核不选择这些槽，只查每个槽在子进程表的范围内且空闲，播种槽互不相同，也不与固定槽相同（规则推出）；
   - 这些 capability 都是创建者所持条目在派生树中的后代：持有其源或源的祖先且带 REVOKE 者撤权时，按 P16 与 R1、R2 一并撤回它们（规则推出）。

   下面一段规则推出。root 的首批 capability 不在这三点之内，本 ADR 不改：它们由内核在 root 的启动中放进固定槽（CC:360–363、:782–783，开工记录“执行者写定”第 20 条）。除 root 的启动与上面的情形外，没有操作把 capability 放进别的进程的表而槽又不由该表所属的进程给出：接收放进的是接收方自己的表中、由接收方在等待接收时给出的槽（原文的“接收”）。P2 只约束放入；关闭、撤权与销毁中的拆表删除条目，不在 P2 之内，不变。原文的 ABI 一句不变；另外，创建者表中的两个目标槽与每个播种槽是子进程组调用的参数，固定槽不是参数。这些调用的分工：`spawn_begin`、`spawn_segment`、`spawn_abort` 按开工记录的 Q1 读作 `krepi/0.1/F04/T00` 的装载请求调用，`spawn_grant` 与 `spawn_commit` 归 `krepi/0.1/F04/T02`（开工记录“与并行任务和下游任务的关系”）。
2. **不变的部分（规则推出；U1 一项是读法）。**
   - capability 槽不由内核选择：内核按固定规则选择的仍只有 P1 的对象槽与 P12 的 ASID；子进程表的槽由创建规则或创建者给出，F1 不受影响。
   - U1 的三条来路不变（读法，随本 ADR 请负责人批准）：子进程的初始 capability 属第一条来路“持转授权者经共享通道转给它”。推导：创建者在 `spawn_commit` 的写集中经 `install` 持有子进程与子线程的 capability，带该种类的全部权利，含 GRANT（开工记录“执行者写定”第 17 条）；播种的每一项也要求创建者的源带 GRANT（第 17、19 条）。这次提交读作创建者与子进程之间由内核中介的共享通道，固定槽与播种都是持 GRANT 的创建者从自己的源经这条通道把派生项交给子进程。子进程不经第二、三条来路得到它们：它在第一次运行之前没有自己的操作，也不是一次 call 的接收者。所以 SE:105–112 的 Confinement 不改；`krepi/0.1/F04/T08` PR 2 的评审不接受这一读法时，按其开工记录的停止条件第 11 项处置。
   - U2：固定槽与播种都只减权。U4 与 P15：播种保留 badge，固定槽的进程与线程 capability 没有 badge。
   - P19 与 F3：返回给 EL0 的仍只有创建者表中的句柄；子进程不从内核得到槽号，它的初始句柄按固定槽的规则与创建者和 SDK 的约定得知（开工记录“执行者写定”第 19 条与 KD-160）；槽号、代次与 ASID 仍不是可观察输出。
   - ADR-0020 的其余决策与决策 3 的其余各条不变。

## 不采纳的方案

- **SE 加分句，ADR-0020 不改，登记一条发现（问题 A 的推荐项）。** 安全页改写之后，P2 的字面要到下一次修订 ADR-0020 才与它一致，其间读者要靠发现登记才知道 P2 不含这一情形。负责人取同时修订 P2（依据 2）。
- **只按读法，SE 与 ADR-0020 都不改（问题 A 的第 3 种做法）。** 读法是“两处约束的是槽不由内核选择”。定稿评审认为这一读法与字面不符，其中一位指出它回应不了创建者把 capability 放进别的进程的表这件事；`krepi/0.1/F04/T08` 批 2 的评审若再提出，D2 会按其开工记录的停止条件第 9 项停下。
- **子进程初始 capability 的其他做法（Q2 的另两项，见 [计划变更](../../plans/krepi-id-migration.md#krepi01f04t08-开工时的计划变更2026-11-11) 的 D2 一条）。** 提交时另建一个绑定到子线程的启动 endpoint：计划变更与 P2 的字面问题都相同，另多一个对象及其配额与释放；不放：子进程不能接收也不能调用，要改 `krepi/0.1/F04/T01` 与 `krepi/0.1/F05/T00` 的任务行。

## 后果

- **安全页。** krepi SE:204–207 的 Slots 一条由 `krepi/0.1/F04/T08` 的 PR 2 加一个分句，写出决策 1 的第二点，不写槽号（槽号由创建契约写出）；第三点的后代与撤回已由 SE 的 Effective revocation（SE:121–130）与 Cascading revocation（SE:251–254）覆盖，不另写（任务行 D2 已含这一句）。英文措辞由该 PR 写定，按“公开性”只写规则。
- **两份契约 Determinism 一节的 Slots 一条（读法，随本 ADR 请负责人批准）。** CC:779–783 与决策 1 一致，不改：首句写一个入口放进表中的每个 capability 的槽都是参数，由该入口的调用者给出；`reserve` 的槽在 IPC 中是接收方命名的接收槽，在子进程提交中由创建组件按创建规则或创建者的命名给出，都是参数；它链接的 SE 规则加上分句后仍是这条规则的出处；末句只写 root 的固定槽，不是穷举。OC:695–697 的末句（“The slot of a capability is the caller's choice, a rule of the capabilities component”）同理不改：caller 指入口的调用者，子进程的槽是 `creation` 传给 `reserve` 的参数。PR 2 的评审若认定这两条须写明子进程的固定槽，那是计划变更所列 12 处之外的改动，按开工记录的停止条件第 9 项处置，不在 PR 中先改。
- **capabilities 契约与域页面的其余各处。** CC:92–93 的 Called by、CC:117–120 的组合者、Transfer 一节的 CC:497–500、:504–506、:550–551 与 OR:438–439 由同一计划变更改写，写法与决策 1 一致：子进程的预留与提交在创建的同一写集内，槽由创建规则固定或由创建者命名。CC:330–332（没有源而进表的只有 `install`）不改，因为初始 capability 都是派生项。
- **停止条件。** 写 SE 的分句、capabilities 契约各处或创建契约时，须偏离决策 1 或须改本 ADR 未修订的 A20 条目（如 U1、U2、P19、F3）时，按开工记录的停止条件第 11 项在 D2 停止，交负责人；改 `SPAWN_GRANTS` 或固定槽的数目同样要修订本 ADR（停止条件第 4、11 项）。
- **下游。** `krepi/0.1/V05/T00`（capability 组件的规格，P:452）以改写后的 capabilities 契约 @ 提交为来源，规格中预留的目标槽是参数，对 IPC 与子进程提交两种调用者同样只查范围与空闲；`krepi/0.1/V09/T00`（创建组件的规格，P:505）D1 的“三组创建调用的配额扣减、权利检查、中途失败回滚与容量”含子进程的初始 capability，槽与后代关系按决策 1。两行的任务行不改，各自的开工记录按本 ADR 读 P2。
- **代价。** P2 多一种情形；安全页的 Slots 一条与 capabilities 契约要按两种调用者写，创建组件的规格要证明初始 capability 只落在决策 1 的槽、都是创建者条目的后代。
- **收益。** P2 与安全页的字面一致，不留待修订的发现；两份契约 Determinism 一节的 Slots 一条按本 ADR 的读法与它们一致。

## 复核条件

- 0.2 加入线程创建、共享内存对象或其他把 capability 放进别的进程的表的方式时（目标全集 0.2「线程、等待、上调与用户拷贝」「内存对象 v2」）：复核 P2 的情形是否仍只有决策 1 的两种。
- 改动固定槽的数目或播种的上限（4）时：另写 ADR 修订本 ADR 的决策 1。

复核结论写入新的 ADR，不追改本 ADR。

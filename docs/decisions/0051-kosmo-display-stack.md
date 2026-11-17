---
kind: adr
date: 2026-11-16
status: accepted
projects: [kosmo]
relations:
  - {type: implements, adr: ADR-0033, part: "决策 31 的 L8、L9、L10 与 L12 中由本 ADR 写定的部分"}
  - {type: within, adr: ADR-0033, part: "决策 17 的 A4 (c)；决策 18 的 A5 (a)；决策 19 的 A6 子项 (i)、(iii)；决策 20 的 A8 (c)；决策 21 的 A7 (b)；决策 32；决策 33 的 B13、B20、B21、B25、B26、B30、B50、B53、B56、B59、B74"}
  - {type: reinterprets, adr: ADR-0033, part: "决策 19 中“可信核心（纯核心与服务器中可信核心的外层）”的“纯核心”"}
  - {type: reinterprets, adr: ADR-0033, part: "决策 33 的 B30 中“显示服务器至少到 R04 用单线程事件循环”"}
  - {type: applies, adr: ADR-0049, part: "决策 10 交来的 L8、L10、L12 的核对；决策 1–4 写定、决策 10 列为输入的端口细节"}
  - {type: implements, adr: ADR-0043, part: "组件表第 34 行的 crate；锁定面核对对齐第 2、3 项；锁定面表中 L8–L10、L12 的引用之处"}
  - {type: implements, adr: ADR-0045, part: "决策 18 中归 L9 的焦点代次与 epoch；决策 44 第 1 点中 display/ 是否纳入；锁定面核对对齐第 1 项"}
delivers: [kosmo/0.1/F00/T03#D1, kosmo/0.1/F00/T03#D2, kosmo/0.1/F00/T03#D3, kosmo/0.1/F00/T03#D4, kosmo/0.1/F00/T03#D5]
basis: [docs/proposals/kosmo-display-stack.md, progress/history/kosmo/2026-11-15-f00-t03-start.md, progress/history/kosmo/2026-11-15-krepi-adr0049-notice.md]
---

# ADR-0051：kosmo 0.1 的显示栈：协议 v0、可信核心与执行模型、端口与主机形态

- 日期：2026-11-16（America/Los_Angeles）；负责人的决定经提问工具作出（见“依据”与文末“负责人的回答”）：开工时的六题（Q1–Q6）作于 2026-11-15；本 ADR 的 Q7–Q25 作于 2026-11-16（Q17 当日重问一次，以重问的回答为准；Q18 依赖 Q7、Q8 的所选，按所选重拟后另问）。
- 编号：0051。评审后修订时与写入负责人回答时（都在 2026-11-16）origin/main 都是 `faa3151`（以 `git ls-remote` 核对），其上最大的编号仍是 0050（kyto 的 ADR-0050，开工之后合入）；本机各 casxi-build worktree、本地分支与 origin 的分支中都没有 `docs/decisions/0051*`。检查脚本要求编号连续，开 PR 与合并前按当时的 origin/main 再查一次，先合并者取号。
- 状态：accepted；负责人经提问工具批准（文末“负责人批准”一行）。标签：
  - “负责人已定”加出处：来自“依据”所列的既有决定（ADR-0033 的 A、B 组，开工记录的 Q1–Q6），不再比较；“已定”一栏引的是这些决定与已冻结的输入；其中 ADR-0033 标“设计定”“推荐默认”的，照该 ADR 写明。
  - “负责人已定（Qn，2026-11-16）”“负责人已定（Qn 第 m 项，2026-11-16）”：负责人对本 ADR 第 n 题或一并确认题第 m 项的回答；所选候选在候选表加粗、标“（所选）”，所选不是推荐时推荐标“（原推荐）”，未选的列在“不采纳的方案”。Q18 按 Q7、Q8 的所选重拟后于同日回答。
  - “规则推出”：由已定输入、已冻结的任务行与开工数据、所锁工具链与依赖的文档推出。
  - 题号：Q1–Q6 是开工记录的六题（下文也写作“开工 Qn”），Q7 起是本 ADR 的题。开工数据的决策项清单也有 Q1–Q10，正文写作“决策项 Q1”等，引文照录；清单的 P1–P6、R1–R6 与 ADR-0045 的平台接口 P1–P7、框架规则 R1–R11 同名，正文写作“决策项 P3”“平台接口 P3”；各节标题中的清单项一律写作“决策项”。
- 后续变更：2026-11-16 [ADR-0052](0052-krepi-long-term-plan.md)（krepi 长期规划）改变四处的读法：决策 32 所引 ADR-0033 的 B30 一处与复核条件第 8 条两处的“krepi 0.3 的满载验收”读作 krepi 0.6 的门的满载交互一项；候选比较里“krepi：0.2 的写时复制子对象”一处读作 0.4（ADR-0052 决策 25、39）。它交给 krepi 的需求的处置见 ADR-0052 决策 53。其余按 krepi 现行阶段号写的句子照 ADR-0052 决策 25 的通则读。kosmo 的页由 kosmo 的计划变更改写。原文保留决策历史，正文不改。
- 依据：
  - 负责人 2026-11-15 指示“继续推 F00/T03”（开工记录）。开工的六题经提问工具回答，原文在项目组工件目录 `kosmo/0.1-f00-t03/decisions.md`，不入库：Q1「只计 v0 对象，N=6 (Recommended)」；Q2「不计入 N，归 F09/T00 (Recommended)」；Q3「改动分界才触发 (Recommended)」；Q4「只算 ADR-0049 写定的端口细节 (Recommended)」；Q5「三项，含交来的项 (Recommended)」；Q6「三个候选，加 SDL3」（非推荐项，推荐是两个候选、不列 SDL3）。
  - 本 ADR 的 Q7–Q25 与批准（见“负责人的回答”），原文与题面在工件目录的 `decisions.md` 与 `adr-draft/questions.md`。2026-11-16 回答了 Q7–Q25，两题取非推荐项：Q7「P3-a 多变长段」、Q8「P4-b 绑定时定版本」。Q17 先答「客户端用 rustix」；原题没有写出导出 crate 零外部依赖属 ADR-0033 决策 21（L11），重问后答「手写零依赖 (Recommended)」，取代前一回答。Q18 按 Q7、Q8 的所选重拟后回答「按推荐一并确认 (Recommended)」。
  - 负责人 2026-11-09 的回答（ADR-0033；原文在项目组工件目录 `kosmo-long-term-2026-11-08/decisions.md`，不入库）：A4 的 (c) 自有协议附 Wayland 对照表、A5 的 (a) 设备服务式分界、A6 的可信基与受信呈现、A7 的 (b) 工作区与依赖政策、A8 的 (c) 停止键路径（决策 17–21）；B 组「74 条整体接受（推荐默认）。」本 ADR 用到 B13、B20、B21、B25、B26、B30、B50、B53、B56、B59、B74（ADR-0033 决策 33 的表）。
  - krepi 的 [ADR-0049](0049-krepi-display-input-connections.md)（合并提交 `d10c2b0`，在开工基线上；[告知记录](../../progress/history/kosmo/2026-11-15-krepi-adr0049-notice.md)），按开工 Q4 作输入。
  - 任务行 `kosmo/0.1/F00/T03`（[0.1 阶段计划](../../plans/kosmo-0.1.md) @ `634c85f`）与 [开工记录](../../progress/history/kosmo/2026-11-15-f00-t03-start.md)：D1 分母 6（对象 Session、Buffer、Surface、AppView、Seat、Keyboard），决策项 34 项（P1–P6、C1–C7、Q1–Q10、H1–H5、R1–R6），主机窗口库 3 个候选（数据文件 `progress/data/kosmo-0.1/f00-t03-*.tsv`，下文“开工数据”）；纳入 UD-33，处置 UD-37。
  - ADR-0043、ADR-0045 交来的对齐项与 [显示栈提案](../proposals/kosmo-display-stack.md)（`kosmo/0.1/F04/T02`）的 14 项立场。
  - 研究：`docs/research/kosmo-target/` 的 s、k、i、h 各域，按“文件 @ 提交”引用，不改研究文档。
  - 起草稿、核实记录、拼装记录、原型与测量的原始数据在项目组工件目录 `kosmo/0.1-f00-t03/`（下文“工件目录”），不入库。
- 关系：
  - 落实 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 31 的 L8、L9、L10 与 L12 中由本 ADR 写定的部分，在决策 17–21 的 A4 (c)、A5 (a)、A6、A8 (c)、A7 (b)，决策 32 与所列 B 组各条之内选择。
  - 改变读法（正文不改）：ADR-0033 决策 19 中可信基的“纯核心”读作可信核心的纯核心，布局意义上的纯核心 `kosmo-proto` 不因此进可信基（决策 19 第 4 点，负责人已定（Q19 第 1 项，2026-11-16））；决策 33 的 B30 中单线程的“显示服务器”读作执行服务器模块的线程，嵌套后端的窗口线程是端口实现的一部分（决策 51 第 5 点，负责人已定（Q15，2026-11-16））。负责人取了这两处读法，ADR-0033 的“后续变更”随本 PR 加注记。ADR-0033 决策 20 的“取消焦点内的作业”按同一决策中“前台会话的登记”读（决策 24 第 7 点），不改变其读法，不作关系。
  - 按 [ADR-0049](0049-krepi-display-input-connections.md) 决策 10 办理 L8、L10、L12 的核对，以决策 1–4 写定、决策 10 列为输入的端口细节为输入（决策 58）；ADR-0049 正文不改，不加注记。
  - 写定 [ADR-0043](0043-kosmo-edit-structure-versions-jobs-events.md) 留给本 ADR 的组件表第 34 行与对齐第 2、3 项（决策 16、35、41、43），以及 [ADR-0045](0045-kosmo-framework-rendering-determinism.md) 决策 18 归 L9 的焦点代次与 epoch、决策 44 第 1 点交来的 `display/` 是否纳入与对齐第 1 项（见“锁定面核对”）；两个 ADR 正文不改，不加注记。
  - 交付 `kosmo/0.1/F00/T03` 的 D1–D5（批 1），D6 的 kosmo PR 在批 2。不改其他任务的判据：给下游的事项分为读法、建议、对 krepi 的需求与新义务，新义务按 Q25 登记为 UD-53–UD-55（见“执行与证据”）。
- 基线：casxi-build main@`b381b74`，行号按它；它与开工基线 `634c85f` 只差开工 PR 改的 `progress/` 下六个文件，所引的 `plans/`、`docs/` 行号两者相同。评审后修订时与写入负责人回答时 origin/main 都是 `faa3151`，其上所引文件只有 `plans/krepi-target-scope.md` 改过，所引的第 286、392 行未变。任务行冻结在 `634c85f`。kosmo@`760285d`；krepi@`e099b40`（只读 `docs/architecture.md`）。crates.io 包引作 `包@版本:路径:行`（版本按原型的 `Cargo.lock`），标准库引作 `rust-src@1.99.0:路径:行`，macOS SDK 的头文件引作 `MacOSX26.5.sdk:路径:行`，Linux 的接口按 man-pages 6.19 的手册页与节名（副本在工件目录 `draft/.refs-d2/`），Linux 内核头文件按 torvalds/linux@`aebb727`，Cargo Book 按 cargo 1.99.0 的提交 rust-lang/cargo@`5f94df4`（本机工具链不带 Cargo Book，经 GitHub API 取）。
- 公开性：本 ADR 在私有的 casxi-build 中。批 2 写进 kosmo `docs/architecture.md` 的文字按 `kosmo@760285d:AGENTS.md`：英文，不写计划、任务、决策、锁定面与代码编号，不写私有仓库名，写明 v0 暂定；推送前对每个提交的树与说明做私有仓库名检索，0 命中。

## 背景

1. **为什么先定。** L8 的首个代码在 `kosmo/0.1/F08/T00`，L9 的在 `kosmo/0.1/F08/T01`、`kosmo/0.1/F08/T02`，L10 的在 `kosmo/0.1/F08/T03`、`kosmo/0.1/F08/T04`、`kosmo/0.1/F08/T01`，L12 的在 `kosmo/0.1/F08/T03`、`kosmo/0.1/F08/T01`（`docs/decisions/0033-kosmo-long-term-plan.md:264`–`:268`）。锁定之后改动是计划变更或 ADR（`docs/decisions/0033-kosmo-long-term-plan.md:253`「以后改动它是计划变更或 ADR」）。L8 另是暂定的：`plans/kosmo-0.1.md:110`「暂定的只是 kosmo 自己的对象模型与线格式，以及受 krepi 一侧硬件结论影响的端口细节」。
2. **已定输入。**
   - 协议路线（A4 的 (c)）：`docs/decisions/0033-kosmo-long-term-plan.md:162`「会话即 capability，身份来自内核给出的对端标签，特权角色逐项授予；每个协议对象在 Wayland 对照表中有一行」。
   - 分界（A5 的 (a)）：`docs/decisions/0033-kosmo-long-term-plan.md:169`「krepi 的显示驱动以“显示设备服务”提供输出枚举、扫描缓冲的分配、原子提交、完成与 vblank 事件」；`docs/decisions/0033-kosmo-long-term-plan.md:170`「键位表、多层键、长按（保留停止键的长按除外，决策 20）与按键重复在 kosmo 服务器，服务器同时下发物理码与键义」。
   - 可信基与受信呈现（A6）：`docs/decisions/0033-kosmo-long-term-plan.md:180`「可信标示、全局停止与切换入口的受信呈现由服务器自绘（预渲染位图）」。
   - 停止键路径（A8 的 (c)）：`docs/decisions/0033-kosmo-long-term-plan.md:190`「短按经 kosmo 服务器，取消焦点内的作业」。
   - 工作区与依赖政策（A7 的 (b)）：`docs/decisions/0033-kosmo-long-term-plan.md:197`「主机窗口库只在嵌套后端 crate 的放行项中」；crate 集合 `docs/decisions/0033-kosmo-long-term-plan.md:198`「0.1 共 29 个 crate（`desktop/` 3、`framework/` 15、`display/` 11）」。
   - B 组：单线程事件循环（B30）、构建脚本与许可（B20）、端口与依赖方向（B25）、嵌套与无头后端（B53）、每项 ≤3 个候选与 ≤1 个原型（B13）等，原文见各决策。
   - ADR-0049（`d10c2b0`）：开工记录冻结时已合入，以其结论为输入（决策 58）。
   - ADR-0043、ADR-0045 交来的对齐项，原文见“锁定面核对”。
   - 开工记录：负责人的六项回答写在各条；D1 的对象清单 15 行（v0 6 项）、决策项 34 项、主机窗口库 3 个候选在开工数据中冻结。
3. **限制与核对。** 只定 L8–L10 三行，并落实 L12 中由本 ADR 写定的部分（开工 Q5）；L1–L7、L11 与 L12 的其余部分只引用名称与所在任务（“锁定面核对”）。每个决策项都有已定输入之内的内容或候选，每项 ≤3 个候选。比较的范围有三处读法：
   - 决策项清单为缓冲封存冻结了任务行点名的两个候选（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:13`「≤2 个候选（任务行点名）」），本 ADR 按任务行的“≤3 个候选”另写 C6-c（macOS 的 Mach 接口有这一做法，比较时要看到）。
   - 开工记录写 D3 只有两项比较（`progress/history/kosmo/2026-11-15-f00-t03-start.md:27`「D3 只有任务行点名的两项比较（短按的判定点、取消请求的发往对象），其余照已定分界落实。」），又把 Fn 层纳入（`:30`「键位表引擎的形状（Q6）含 Fn 层的作用：纳入 UD-33，候选为按住、锁存与锁定。」）；“两项”读作已定分界中任务行点名的两项，Fn 层另比较。
   - 决策项清单只给 H3 列了候选；主线程与服务器事件循环的关系（H3 每个候选的一栏）与主机上缓冲的传法（H4 的已定部分写明研究的写法 `progress/data/kosmo-0.1/f00-t03-decisions.tsv:28`「研究的写法（作起点，不是已定）」）各比较三种做法，因为它们决定要不要 `unsafe`、新的外部包与线程。负责人在 Q15、Q16 取了推荐的窗口线程式与 H4-a（2026-11-16）。

   原型 1 个，在工件目录，不进任何仓库（“原型”）。没有一项要改 L1–L7、L11 或 L12 中不归本任务的部分；设备端口的各项与 ADR-0049 没有不合之处；停止条件都没有触发（`progress/history/kosmo/2026-11-15-f00-t03-start.md:62`–`:67`）。
4. **测量。** 主机窗口库的依赖闭包、构建脚本与 macOS 上的共享内存行为由原型测得，只作本机核对，不作收据；Linux 一侧没有构建，结论来自依赖解析与读码（“原型”与决策 52、54）。没有测量依据的常数各自写明，由下游任务的开工记录照冻结。
5. **起草与拼装。** 四个起草组（D1 协议 v0、D2 可信核心与执行模型、D3 已定分界的落实、D4 主机形态）各配一次核实；D5 随拼装写成，组间交接的各项在拼装时逐项对齐（工件目录 `adr-draft/assembly-log.md`）。各组的推荐与负责人的题都按本 ADR 的编号重编。

## 决策

### D1 协议 v0（L8，暂定）

#### 对象、编号与生命周期（决策项 P1、P2）

1. **对象清单：v0 恰有 6 个对象（负责人已定，开工记录 Q1、Q2；Seat 与 Keyboard 分列为负责人已定（Q18 第 1 项，2026-11-16））。**

    - 已定：`progress/history/kosmo/2026-11-15-f00-t03-start.md:24`「N 只计 v0 的对象，按对象计，共 6 项：Session、Buffer、Surface、AppView、Seat、Keyboard（负责人 Q1）。各对象的消息由 ADR 写定。」；`:25`「只预留的 5 个对象（EmbeddedView；Pointer、Touch；TextInput、ImeSession）在清单中留名，不计入 N，0.1 不写它们的代码。」；`:26`「ShellView 不计入 N：它是外壳特权扩展的对象，由 `kosmo/0.1/F09/T00` 定义（负责人 Q2）。」
    - 规则：

      | 状态 | 对象（清单行） | 本 ADR 的条目 |
      | --- | --- | --- |
      | v0（N = 6） | Session（O1）、Buffer（O2）、Surface（O3）、AppView（O4）、Seat（O8）、Keyboard（O9） | 决策 3–8 |
      | 只预留（5 个，不计入） | EmbeddedView（O5）；Pointer、Touch（O10）；TextInput、ImeSession（O11） | 决策 17 |
      | 不在 0.1（7 个） | Popup（O6）；DataOffer、DataSource（O12）；Output（O13）；FrameCredit、PresentationFeedback（O14）；Capture（O15） | 决策 17，原因照清单的 `basis` 列 |
      | 外壳扩展（不计入） | ShellView（O7）与 S16 所列其余扩展对象 | 决策 15、16 |

    - Seat 与 Keyboard 照清单分列（`progress/data/kosmo-0.1/f00-t03-d1-objects.tsv:9`「Seat 与 Keyboard 对应不同的 Wayland 接口，所以分列」）。清单冻结为“只减不增”（`progress/data/kosmo-0.1/README.md:33`「`status_in_v0` 为 `v0` 的 6 项计入 D1 的 N，此后只减不增」），所以本 ADR 可以照 `progress/data/kosmo-0.1/f00-t03-d1-objects.tsv:9`「ADR 把座位并进 Keyboard 时清单减 1」把 N 减为 5。推荐不并，N 保持 6：对照表一行一个对象，Seat 对 `wl_seat`、Keyboard 对 `wl_keyboard`；0.2 的 Pointer、Touch 与能力事件挂在 Seat 上，以 Seat 接口的新版本加入（决策 7、11、17），不必改 Keyboard。

2. **编号空间：接口号、操作码与对象标识（负责人已定（Q18 第 2 项，2026-11-16））。**

    - 已定：`docs/research/kosmo-target/s-display-server.md:63`「客户端只能引用自己会话中的对象」；`docs/architecture/application-platform.md:41`「代次耗尽退役槽位，不静默回绕」。
    - 接口号（`u16`，每个对象种类一个）：
      - `0` 不用；
      - `0x0001`–`0x00FF` 核心清单：v0 为 1 Session、2 Buffer、3 Surface、4 AppView、5 Seat、6 Keyboard；7–11 留给决策 17 的 5 个只预留对象；12 起按加入次序分配给以后的核心对象；
      - `0x0100`–`0x01FF` 外壳特权扩展（决策 15）；
      - `0x0200`–`0xFEFF` 留给以后的扩展，每个扩展一段 256 个号，由加入该扩展的协议修订分配；`0xFF00`–`0xFFFF` 保留。
      - 号段只表示归属（核心清单或某个扩展），不表示权限；授权一律按会话的角色（决策 15）。
    - 操作码（`u16`）：每个接口一个空间，请求与事件各自从 0 编号；只增，不复用。
    - 线上的宽度（P3-a，决策 10 第 1、2 点）：帧头中的操作码占 16 位；消息体中的接口号与其他窄于 32 位的值各占一个 4 字节的字，高位为 0。编号空间本身不随线格式改变。
    - 对象标识（`u32`）：
      - `0` 表示“无”，不能作目标或引用；`1` 是会话自身，随连接存在；
      - 客户端新建对象的标识在 `[2, 2^31)` 内，且须大于它在本会话中用过的所有标识，所以标识从不复用，销毁不需要“删除确认”的往返；
      - `[2^31, 2^32 − 1)` 留给服务器创建的对象（v0 没有）；`2^32 − 1` 保留；
      - 标识用尽时客户端只能结束会话；扩展对象用同一标识空间、同一规则。
    - 理由：单调标识使“失效句柄”在线上一律表现为未知对象（决策 9），不必区分“已销毁”与“从未存在”；与 L1 的节点标识同一写法（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:69`「由一个编辑缓冲区递增分配，从不复用」）。

3. **Session（接口 1）（生命周期与已定部分为规则推出；消息与 Ping、Pong 为负责人已定（Q18 第 3 项，2026-11-16））。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:162`「会话即 capability，身份来自内核给出的对端标签，特权角色逐项授予；每个协议对象在 Wayland 对照表中有一行」；`docs/architecture/application-platform.md:41`「调用者身份来自认证端点，不能信任消息自报 AppId」；`docs/research/kosmo-target/s-display-server.md:138`「带服务器 epoch；关闭释放全部子对象；角色不可自升」；下游 `plans/kosmo-0.1.md:324`「会话建立时从模拟的认证身份取身份、按策略授予角色与配额」、`plans/kosmo-0.1.md:324`「会话关闭后存活的子对象数为 0（1 例）」。
    - 生命周期：已连接 →（Hello 被接受，回 Welcome）已建立 →（客户端断开、协议违规、服务器结束）已关闭。Hello 被拒（主版本不同）时只回拒绝、结束连接，不建会话。已连接状态下除 Hello 之外的任何消息、已建立之后再发 Hello，都是状态违规。关闭时释放全部子对象；未归还缓冲的归还义务随会话失效（`docs/research/kosmo-target/s-display-server.md:414`「每次提交恰好一次 `Released`，或在会话结束时一并失效」）。
    - 消息（“调用”是同步调用，“队列”走每帧有界队列，见决策 12；调用的消息体都以 `queued_before: u64` 开头；新建对象的调用都带新对象的 `version`，决策 11 第 3 点；段的写法见决策 10 第 3 点）：

      | 消息 | 方向 | 路径 | 字段 | 规则 |
      | --- | --- | --- | --- | --- |
      | `Hello` | 客户端 → 服务器 | 调用 | `major: u16`；`session_version: u32`（客户端支持的 Session 最高版本） | 第一条消息，`queued_before` 须为 0；没有应用标识，也没有任何能请求角色的字段；不带接口表（决策 11 第 2 点） |
      | `Welcome` | 服务器 → 客户端 | `Hello` 的回复 | `epoch: u64`；`formats: u32`（可接受的像素格式码的位集，决策 4）；`output_width: u32`、`output_height: u32`（0.1 唯一输出的逻辑尺寸）；`session_version: u32`（本会话 Session 对象的版本）；接口表：一个段，至多 `MAX_INTERFACES` 个（`interface: u16`，`version: u32`，即服务器为本会话提供的该接口的最高版本） | 决策 11 第 2 点 |
      | `Reply` | 服务器 → 客户端 | 其余调用的回复 | `status: u16`（0 为成功，否则是决策 9 的 A 类码）；`detail: u32` | `detail`：主版本不同时为服务器的主版本；`Unsupported`、`PermissionDenied` 时为所涉接口号；`QuotaExceeded` 时为配额种类（1 surface 数、2 视图数、3 缓冲数、4 缓冲字节数；`CreateAppView` 可因 2 或 4 被拒，私有副本计入缓冲字节数，决策 29 第 4 点）；其余为 0 |
      | `Bind` | 客户端 → 服务器 | 调用 | `interface: u16`、`version: u32`、`new_id: u32` | 取得一个接口的根对象，对象的版本取 `version`（决策 11 第 3 点）：v0 只有 Seat 可绑定；扩展的根对象也经它取得（决策 15）；所提供但不可绑定的接口（如 Buffer）回 `InvalidArgument` |
      | `CreateBuffer` | 客户端 → 服务器 | 调用 | `new_id: u32`、`version: u32`；`width`、`height`、`stride: u32`；`format: u16`；随调用附 1 个内存对象 | 决策 4 |
      | `CreateSurface` | 客户端 → 服务器 | 调用 | `new_id: u32`、`version: u32` | 计入 surface 配额 |
      | `CreateAppView` | 客户端 → 服务器 | 调用 | `new_id: u32`、`version: u32`、`surface: u32` | 决策 6 |
      | `Ping` | 服务器 → 客户端 | 队列（普通事件） | `serial: u32` | 序号在会话内严格增大 |
      | `Pong` | 客户端 → 服务器 | 队列 | `serial: u32` | 须是已发出、尚未回应的一个序号，否则状态违规 |
      | `Violation` | 服务器 → 客户端 | 队列（预留槽） | `reason: u16`（决策 9 的 B 类码）、`opcode: u16`、`object: u32` | 会话关闭之前的最后一条消息，随后服务器结束连接 |

    - 读法与理由：
      - `Hello`、`Reply` 的布局在所有主版本中不变，主版本不同的客户端也能读到拒绝与服务器的主版本；`Welcome` 的布局在一个主版本之内不变（决策 11 第 5 点）。`Hello` 不带接口表：服务器在 `Welcome` 中列出所提供的接口与各自的最高版本，客户端在 `Bind` 或创建对象时定每个对象的版本（P4-b，决策 11）。Session 对象随连接存在、不经 `Bind`，所以它的版本取 `Hello` 的 `session_version` 与服务器所支持的较小者，由 `Welcome` 告知。
      - `Welcome` 不带研究草图中的会话号、角色与配额（`docs/research/kosmo-target/s-display-server.md:331`「回 `Welcome{session, epoch, interfaces, roles, quotas}`」）：0.1 没有它们的消费者，同 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:148`「不设设备标识与序号，标准同一：0.1 没有消费者」；角色由所提供的接口体现（外壳扩展只提供给外壳会话）。`formats` 与输出尺寸的消费者是框架平台接口 P7：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:209`「0.1 只有可接受的像素格式与输出尺寸」。
      - `epoch` 的值归 L9，由启动服务器的一方给出、可信核心持有（决策 23；`docs/decisions/0045-kosmo-framework-rendering-determinism.md:161`「值的产生与耗尽归 L9（显示栈 ADR）」）；0.1 没有重连，一个会话只见到一个 epoch。
      - `Ping` 与 `Pong`（负责人已定（Q18 第 3 项，2026-11-16））：0.1 的消费者是外壳的无响应判定，`plans/kosmo-0.1.md:339`「启动中、运行、无响应、已退出四种状态由故障注入的客户端产生」；研究写的判定方式是 `docs/research/kosmo-target/h-desktop-environment.md:1136`「应用在时限内不处理输入或不回应外壳的探测」。研究把探测与回应的定稿放在桌面环境协议（`docs/research/kosmo-target/h-desktop-environment.md:1180`「桌面环境协议的“首帧就绪”与“探测与回应”（H16）」），0.1 用的是协议 v0 的会话（`docs/research/kosmo-target/h-desktop-environment.md:1378`「首帧就绪与探测在 H16 定稿，0.1 的呈现用协议 v0 的会话与外壳特权扩展的生命周期报告（判断）」），所以 v0 在 Session 上给出机制，H16 定稿时按决策 11 以兼容修订扩充。何时探测、时限多长、怎样报告给外壳，由 `kosmo/0.1/F09/T00` 的扩展消息与策略定（阈值见 `docs/research/kosmo-target/h-desktop-environment.md:1189`「阈值在测量后由负责人定」）；协议只给机制。不采纳的做法：不加消息、由服务器看事件是否被取走。它省 2 种消息，但没有事件可取的空闲应用无从判定，判定随事件流量变化，满载与空闲时都可能误判。

4. **Buffer（接口 2）（规则推出；格式码与字段为负责人已定（Q18 第 4 项，2026-11-16））。**

    - 已定：缓冲描述属 L7，`docs/decisions/0045-kosmo-framework-rendering-determinism.md:360`「`BufferDesc { width: u32, height: u32, stride: u32, format: PixelFormat }`」；格式集合 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:358`「`PixelFormat` 恰有 `Rgba8Premul`、`Xrgb8888`、`Rgb565`、`Argb8888Premul`」；下游 `plans/kosmo-0.1.md:323`「每次提交恰好一次归还或随会话失效、归还后服务器不再访问」；研究 `docs/research/kosmo-target/s-display-server.md:378`「或被同一 surface 更新的提交取代（不读即归还）」。扫描缓冲不是协议对象（`docs/decisions/0033-kosmo-long-term-plan.md:170`「扫描缓冲由显示设备服务分配并授给持有者」）；Buffer 只指客户端缓冲。
    - 创建：`Session.CreateBuffer` 带 `BufferDesc` 的四个字段与恰好 1 个随调用附上的内存对象（主机上的传法归决策 54，krepi 上归 0.4 的传输，形状归 L10 的客户端传输端口）。帧中没有内存对象的值，只由传输附带（`docs/research/kosmo-target/i-platform-integration.md:454`「协议层不出现任何主机或 krepi 的类型」）。服务器按 L7 的规则校验描述，另校验格式在 `Welcome.formats` 中、内存对象不小于 `stride × height`；不合时回 `InvalidArgument`，状态不变。缓冲数与字节数计入配额（`plans/kosmo-0.1.md:323`「每个会话的缓冲数与字节数上限写入开工记录」）。v0 没有缓冲池的偏移与“用途”标志：0.1 只有复制语义，没有消费者。
    - 像素格式码（`u16`）：0 不用，1 `Rgba8Premul`、2 `Xrgb8888`、3 `Rgb565`、4 `Argb8888Premul`（按 L7 列出的次序）；其余值越界。线上只用 L7 的四个名称与这四个码，不另设格式。DRM fourcc 的对应只写在对照表的 Buffer 一行：`Rgba8Premul` 对 `ABGR8888`、`Xrgb8888` 对 `XRGB8888`、`Rgb565` 对 `RGB565`、`Argb8888Premul` 对 `ARGB8888`，两种预乘格式另注“颜色分量已预乘”。依据：L7 的内存次序（`docs/decisions/0045-kosmo-framework-rendering-determinism.md:359`「`Xrgb8888` 内存中依次为 B、G、R、X」，同行「`Rgba8Premul` 依次为 R、G、B、A」）与 Linux 的 `include/uapi/drm/drm_fourcc.h`（torvalds/linux@`aebb727`，2026-11-16 核对）：`DRM_FORMAT_ABGR8888` 为「[31:0] A:B:G:R 8:8:8:8 little endian」（第 181 行），`DRM_FORMAT_XRGB8888` 为「[31:0] x:R:G:B 8:8:8:8 little endian」（第 175 行），`DRM_FORMAT_ARGB8888` 为「[31:0] A:R:G:B 8:8:8:8 little endian」（第 180 行），`DRM_FORMAT_RGB565` 为「[15:0] R:G:B 5:6:5 little endian」（第 167 行）。
    - 生命周期（协议可见的状态）：可写 →（被某次 `Surface.Commit` 引用）已提交 →（服务器读完或被同一 surface 更新的提交取代）收到 `Released` → 可写。服务器内部的“使用中”不在线上。服务器一侧在客户端取走这条 `Released`（事件队列的读位置越过它，决策 12 第 6 点）之后才把缓冲当作可写；在此之前引用它的提交或销毁是状态违规（客户端在收到 `Released` 之前本来就不能这样做）。所以每个缓冲至多一条未取走的 `Released`，不读事件却反复提交的客户端不能让必达事件超出预留。
    - 消息：

      | 消息 | 方向 | 路径 | 字段 | 规则 |
      | --- | --- | --- | --- | --- |
      | `Destroy` | 客户端 → 服务器 | 队列 | — | 只在可写时合法；已提交而未收到 `Released` 时销毁是状态违规 |
      | `Released` | 服务器 → 客户端 | 队列（预留槽） | `commit_seq: u64` | 每次提交恰好一次，或随会话关闭失效；之后服务器不再访问该缓冲 |

    - 读法：一个缓冲同时至多被一次未归还的提交引用；在已提交状态再次引用它是状态违规。“只在可写时销毁”使 `plans/kosmo-0.1.md:323` 的“恰好一次归还或随会话失效”不另出第三种情形。封存的做法（复制或撤写映射）归 L9 的缓冲封存（决策 28、29）；协议的语义与它无关：收到 `Released` 之后客户端才能再写，之前改写只影响它自己（`docs/research/kosmo-target/s-display-server.md:392`「若复制尚未开始，后果只是该客户端自己的画面撕裂，不影响其他客户端」）。

5. **Surface（接口 3）（负责人已定（Q18 第 4 项，2026-11-16））。**

    - 已定：`docs/research/kosmo-target/s-display-server.md:109`「待定状态与当前状态、原子提交相同；提交另带序号与引起它的追踪号」；`docs/research/kosmo-target/s-display-server.md:415`「损伤矩形裁剪到缓冲范围、合并到上限个数」；`docs/research/kosmo-target/s-display-server.md:480`「Wayland 规定一个 surface 同一时间只能有一个角色，一旦被赋予角色，在整个生命期内固定」。
    - 提交是一条消息：`Commit { seq: u64, buffer: u32, damage }`，`damage` 是一个段（决策 10 第 3 点），至多 `MAX_DAMAGE` 个矩形（`x`、`y`、`width`、`height`，各 `u32`，缓冲坐标）。待定状态就是这条消息本身，原子性由构造成立；以后加入的待定属性（输入区域、变换等）以单独的请求写入待定状态，在下一次 `Commit` 生效。
      - `seq` 在每个 surface 内严格增大，否则状态违规；`buffer` 须是本会话可写的 Buffer（`0` 越界，v0 不能“卸下”内容）；
      - 矩形解码为共享类型 crate 的损伤矩形类型（L7）：宽或高为 0 的丢弃，越出缓冲的部分裁剪；
      - 新的提交取代尚未读取的上一次提交，被取代的缓冲不读即归还，它的损伤并入取代它的提交（决策 28 第 2 点）；
      - 只有已被赋予角色的 surface 才能提交，否则状态违规。
    - 生命周期：无角色 →（`CreateAppView`）应用视图 →（AppView 被销毁）角色已失效，只能销毁。一个 surface 终身至多一个角色。
    - 消息：`Commit`（客户端 → 服务器，队列）；`Destroy`（客户端 → 服务器，队列，任何状态都合法：一并销毁其 AppView；已提交而未归还的缓冲在服务器停止访问之后各收到一次 `Released`）。Surface 在 v0 没有事件。

6. **AppView（接口 4）（规则推出；无确认的配置为负责人已定（Q18 第 4 项，2026-11-16））。**

    - 已定：`docs/research/kosmo-target/s-display-server.md:141`「只有应用角色可建；不能覆盖可信标示区」；首个窗口策略 `plans/kosmo-0.1.md:338`「首个策略为应用全屏、每页一个区域（B50）」；`docs/decisions/0049-krepi-display-input-connections.md:57`「扫描硬件做不到的旋转，由 kosmo 在软件合成时执行」。
    - 创建：`Session.CreateAppView { new_id, surface }`。会话没有应用角色时回 `PermissionDenied`；`surface` 已有角色或角色已失效时状态违规；视图数计入配额（`docs/research/kosmo-target/s-display-server.md:512`「每个客户端的视图数与嵌套深度有上限，计入配额」）。
    - v0 没有放置、层次与栈序的请求：放置由窗口策略决定，可信核心执行放置约束（L9，决策 22、26）；客户端在协议上没有可违反的放置。
    - 事件 `Configure { width: u32, height: u32 }`（普通事件）：视图的逻辑尺寸（已含服务器在合成时执行的旋转），在 `CreateAppView` 的回复之前入队，尺寸改变时再发。尺寸是提示，客户端按它提交；与尺寸不同的缓冲怎样合成归合成规则（L9，决策 29 第 3 点），协议不判错。v0 不设确认：研究的两步配置（`docs/research/kosmo-target/s-display-server.md:1263`「两步配置：xdg-shell 的 configure 与确认，外壳提议、应用确认、再提交，避免中间状态被看到」）随 0.2 的窗口模型（S16 定稿、H02）以 AppView 接口的新版本加入；0.1 的首个策略是全屏，尺寸只在输出改变时改变。
    - 消息：`Configure`（服务器 → 客户端）；`Destroy`（客户端 → 服务器，队列）。视图销毁后焦点按策略回落（L9，决策 22）。

7. **Seat（接口 5）（负责人已定（Q18 第 4 项，2026-11-16））。**

    - 已定：`docs/research/kosmo-target/k-input-focus.md:197`「层状态是座位级的，由服务器持有，每个交给客户端的事件附快照」；`docs/decisions/0049-krepi-display-input-connections.md:48`「每个 USB HID 设备（USB 接口）一个类驱动进程，经 IPC 取报告，运行该设备的输入设备服务」。
    - 规则：一个会话至多一个 Seat，经 `Session.Bind { interface: 5 }` 取得（第二次是状态违规）。Seat 是逻辑座位，合并服务器所持的全部键盘类输入设备服务；协议中看不到设备，也没有设备标识。层状态的快照随每个键事件的 `mods` 下发（决策 8），Seat 本身不另发。
    - 消息：`GetKeyboard { new_id, version }`（调用；一个 Seat 至多一个 Keyboard，第二次是状态违规）；`Destroy`（队列，一并销毁其 Keyboard）。
    - v0 不设能力事件：0.1 只有键盘，没有消费者；指点与触摸在 0.2 预留时（决策 17）以 Seat 接口的新版本加入能力事件。

8. **Keyboard（接口 6）与 `KeyEvent` 的线格式（规则推出；追踪号为负责人已定（Q18 第 5 项，2026-11-16）；`Overflow` 随决策 13）。**

    - 已定：
      - L4：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:149`「`KeyEvent { usage, meaning: KeyMeaning, mods: ModSet, action: KeyAction, time: MonoTime, synthetic: bool }`」与同行「焦点代次、epoch 与追踪号由 L6、L9、L8 在外层附加。」；`:150`「高 8 位保留给层状态，含义归 L12」；`:151`「`NamedKey` 是 `u16` 编号表，只增、不改已有编号」；`:152`「重复与长按只由 kosmo 显示服务器产生」；`:154`「线格式属 L8，设备服务 IPC 属 IF-24」。
      - 交给 L8 的：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:371`「`KeyEvent` 的线格式与追踪号」。
      - 下游：`plans/kosmo-0.1.md:324`「物理码与键义同时下发」；`plans/kosmo-0.1.md:322`「离开焦点时按下的键各收到释放」；`plans/kosmo-0.1.md:325`「服务器断开时客户端得到可区分的错误、不 panic（1 例）；旧 epoch 的事件被客户端丢弃（1 例）」；框架一侧 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:215`「追踪号 0.1 不带」。
    - 事件（服务器 → 客户端）：

      | 消息 | 路径 | 字段 |
      | --- | --- | --- |
      | `Enter` | 普通事件 | `surface: u32`、`epoch: u64`、`gen: u64` |
      | `Leave` | 普通事件 | `surface`、`epoch`、`gen`（离开前的值） |
      | `Key` | 普通事件 | `surface`、`epoch`、`gen`；`usage_page: u16`、`usage_id: u16`；`meaning_kind: u16`、`meaning_value: u32`；`mods: u16`；`action: u8`；`synthetic: u8`；`time: u64` |
      | `Overflow` | 预留槽 | 无字段（决策 13） |

      另有请求 `Destroy`（客户端 → 服务器，队列）。生命周期：由 `Seat.GetKeyboard` 建立，`Destroy` 或所属 Seat 销毁时结束，之后不再发出事件；建立时焦点已在本会话的视图上的，服务器随即发 `Enter`。
    - 编码规则：
      - 外层印记是（`surface`，`epoch`，`gen`）：`epoch` 与 `gen` 是共享类型 crate 中的 `u64` 新类型，值由 L9 产生（`docs/decisions/0045-kosmo-framework-rendering-determinism.md:161`「焦点代次与 epoch 在共享类型 crate」），线上按 `u64` 编码。
      - `KeyEvent` 的字段逐个编码，不增不减：`usage` 为两个 `u16`；`meaning_kind` 1 为 `Char`（`meaning_value` 须是 Unicode 标量值）、2 为 `Named`（`meaning_value` 的低 16 位是 `NamedKey` 编号，高 16 位为 0）；`mods` 原样，低 8 位按 L4 的 HID 修饰键字节，高 8 位中凡 L12 在该 Keyboard 对象的版本中没有定义的位须为 0；`action` 0 Press、1 Release、2 Repeat、3 LongPress；`synthetic` 只能是 0 或 1，且为 1 时 `action` 须为 Release；`time` 为 `MonoTime` 的纳秒数，原样转交。按决策 10 第 2 点每个字段占一个字（`epoch`、`gen`、`time` 占两个字），`u16`、`u8` 字段所在字的高位为 0，所以 v0 的 `Key` 是 64 字节，`Enter` 与 `Leave` 是 28 字节。
      - 服务器向一个 Keyboard 对象只发它的版本中已有的 `NamedKey` 编号与 `KeyAction` 值；`NamedKey` 的新条目随 Keyboard 接口的新版本加入，一次修订可以加入多条（v0 的条目是决策 43 第 4 点的九条，属 Keyboard 的版本 1；不改 L4 的编号规则，只把它接到对象的版本上，同决策 11 第 4 点）。
      - 焦点改变的次序：对离开方按下的每个键先发 `synthetic` 的 Release（旧印记），再发 `Leave`，然后向新焦点发 `Enter`。`Enter` 不带按下键的列表与修饰快照：0.1 的框架不保存按键状态（`docs/decisions/0045-kosmo-framework-rendering-determinism.md:166`「0.1 中框架不保存按键状态」）。
      - 停止键短按与保留键不作为 `Key` 下发（`plans/kosmo-0.1.md:322`「不作为普通键送给客户端（1 例）」）；核心协议没有全局键的消息，报告给外壳经外壳扩展（决策 15）。协议没有读取他人输入或伪造输入的对象（`docs/research/kosmo-target/k-input-focus.md:65`「协议中没有读取别的客户端输入的对象，也没有给别的客户端伪造输入的请求」）。
      - 键义由服务器解析，协议没有键位表对象与文字字段；研究草图的键位表标识（`docs/research/kosmo-target/k-input-focus.md:255`「每个事件带键位表标识，客户端缓存键位表信息时按标识失效」）没有 0.1 的消费者，不带。给 Linux 程序的 XKB 键位表是兼容服务的事，记在对照表的 Keyboard 一行。
    - 追踪号（负责人已定（Q18 第 5 项，2026-11-16））：v0 的 `Key` 与 `Surface.Commit` 都不带追踪号；以后随 IF-20 的服务器追踪点（目标全集 0.2 的 S09）以 Keyboard 与 Surface 接口的新版本在 `Key` 与 `Commit` 的参数表末尾追加 `trace: u64`，属兼容修订。理由：0.1 没有消费者，框架一侧已写“追踪号 0.1 不带”；按决策 11 第 4 点追加参数不破坏兼容，以旧版本建立的对象照旧版本的参数表。不采纳的做法：v0 就带 `trace: u64`、0.1 填 0。它使 0.2 不必为此升版，但 0.1 要写不用的字段、用例与“填 0”的语义。
    - 客户端规则：丢弃 `epoch` 不等于 `Welcome.epoch` 的事件；丢弃来源对象或 `surface` 已由它销毁的事件；收到 `Overflow` 视全部键为释放、焦点已离开，直到下一个 `Enter`。

9. **错误：两类与错误码表（分类规则推出；码表为负责人已定（Q18 第 6 项，2026-11-16））。**

    - 已定：`plans/kosmo-0.1.md:209`「每个对象的生命周期与可区分的错误（只有协议违规关闭会话）」；`docs/architecture/application-platform.md:38`「主版本不匹配拒绝，次版本按声明的可选字段/能力扩展。未知操作、无权限、失效句柄、无效参数、无内存、队列满、超时、取消和应用故障须可区分。」；`docs/research/kosmo-target/s-display-server.md:64`「引用不存在的对象、违反状态机这类协议违规才关闭会话并给出原因；队列满是背压，不是错误。」；下游 `plans/kosmo-0.1.md:321`「超长、越界、未知对象与未知操作各 1 个负例，返回可区分的错误、不 panic」与「错误码表的每个错误码各 1 例」。
    - 分类：
      - **A 类，调用的结果（会话保持）**：只由同步调用经 `Reply.status` 返回，状态不变。唯一的例外是 `VersionMismatch`：它在会话建立之前，没有会话可保持，服务器回复后结束连接（决策 3）。
      - **B 类，协议违规（会话关闭）**：服务器经预留槽发 `Violation { reason, opcode, object }` 后结束连接。
      - 队列中的请求（`Commit`、`Pong`、各 `Destroy`）不产生 A 类结果：要么生效，要么是 B 类违规。所以 A 类只在调用上出现，客户端总能同步地知道结果。
    - 错误码（`u16`，一张表；A 类 1–63，B 类 64–127，其余保留）：

      | 码 | 名称 | 类 | 何时 |
      | --- | --- | --- | --- |
      | 1 | `VersionMismatch` | A | `Hello` 的主版本与服务器不同；`detail` 为服务器的主版本；随后结束连接 |
      | 2 | `Unsupported` | A | `Bind` 的接口服务器不支持（含只预留与未分配的号）；`Bind` 或创建对象的调用所请求的 `version` 高于 `Welcome` 为该接口所列的版本；创建对象的调用所需的接口没有列在 `Welcome` 中（决策 11 第 3 点） |
      | 3 | `PermissionDenied` | A | 服务器支持该接口，但本会话的角色不允许（外壳扩展，它不列在本会话的 `Welcome` 中）；`CreateAppView` 时会话没有应用角色；外壳扩展的请求会违反核心的放置约束 |
      | 4 | `QuotaExceeded` | A | 超出会话的配额；`detail` 为配额种类 |
      | 5 | `InvalidArgument` | A | 格式正确但值不成立：缓冲描述不过 L7 的校验、格式不在 `formats` 中、内存对象过小或个数不为 1、内存对象不满足传输的要求（Linux 主机上缺 `F_SEAL_SHRINK`，macOS 主机上不是 POSIX 共享内存对象，决策 54） |
      | 6 | `OutOfMemory` | A | 服务器为本次调用分配自身状态失败 |
      | 64 | `Truncated` | B | 帧短于帧头或短于它声明的长度；按目标对象的版本所定的参数表读到帧尾仍未读完（含段的计数所示的内容超出帧尾，决策 10 第 4 点） |
      | 65 | `TooLong` | B | 帧长超过 `MAX_FRAME`；参数表读完之后帧中还有字节；段的计数超过该段的上限 |
      | 66 | `OutOfRange` | B | 字段越界：未知的枚举码、置了保留位或未定义的 `mods` 位、窄值所在字的高位或段的补齐不为 0、帧长不是 4 的倍数、非法的标量值或字符串、应为非零的标识或版本为 0 |
      | 67 | `UnknownOperation` | B | 操作码在目标对象的版本中没有定义 |
      | 68 | `UnknownObject` | B | 目标或所引用的标识不是本会话的活对象（含已销毁的） |
      | 69 | `WrongKind` | B | 标识是活对象，但种类不是该处所要的 |
      | 70 | `BadNewId` | B | 新标识不在客户端的范围内，或不大于用过的标识 |
      | 71 | `StateViolation` | B | 请求在对象的当前状态下不允许（各对象条目所列），或 `queued_before` 与队列不符；请求队列中未处理的帧超过 `C_R`（客户端越过 `QueueFull`，决策 54 第 4 点） |
      | 72 | `BufferFault` | B | 服务器从客户端缓冲复制时读不到（krepi 上的撤权、主机上的映射故障，或矩形越出内存对象），决策 28 第 4 点 |
    - 各对象的错误（64–70 对任何消息都可能出现，下表只列其余的）：

      | 对象 | 调用的 A 类结果 | 状态违规（71）的情形 |
      | --- | --- | --- |
      | Session | `Hello`：1；`Bind`：2、3、5；`CreateBuffer`：2、4、5、6；`CreateSurface`：2、4、6；`CreateAppView`：2、3、4、6 | `Hello` 之前的消息、第二次 `Hello`；`Pong` 的序号不对；`queued_before` 与队列不符；第二个 Seat；`CreateAppView` 的 surface 已有角色或角色已失效 |
      | Buffer | 见 `CreateBuffer` | 已提交而它的 `Released` 尚未被取走时销毁或再被提交引用 |
      | Surface | 见 `CreateSurface` | 无角色或角色已失效时提交；`seq` 不增大 |
      | AppView | 见 `CreateAppView` | — |
      | Seat | `GetKeyboard`：2、6 | 第二个 Keyboard |
      | Keyboard | — | — |

    - `BufferFault` 不随某条消息出现：锁存时复制失败即发，`Violation` 的 `object` 是该缓冲，`opcode` 是引用它的 `Commit` 的操作码。
    - 调用触发 B 类违规时不回 `Reply`：服务器发 `Violation` 并关闭会话，客户端的这次调用得到 `Disconnected`。
    - 传输结果（不是线上的码，由客户端传输端口返回，形状归 L10，决策 47 第 3 点）：`QueueFull`（每帧队列满，背压，会话保持）、`Timeout`（调用在截止前没有回复）、`Disconnected`（会话已结束或服务器不在，附结束原因：服务器发来的 `Violation`、客户端解码服务器消息失败，或连接中断）。
    - 与平台规则的对应：未知操作 → `UnknownOperation`；无权限 → `PermissionDenied`；失效句柄 → `UnknownObject`；无效参数 → `InvalidArgument`；无内存 → `OutOfMemory`；队列满 → `QueueFull`；超时 → `Timeout`；取消与应用故障在 v0 的显示协议中没有对应的请求（作业的取消属 L3，应用故障表现为会话结束）。
    - 客户端一侧：服务器的消息解码失败时，客户端结束会话并以 `Disconnected` 报告原因，不 panic（`plans/kosmo-0.1.md:325`）。调用超时之后结果未知，客户端结束会话、不重试（`docs/research/kosmo-target/s-display-server.md:118`「区分“超时”与“结果未知”」）。

#### 线格式、版本与传输（决策项 P3–P6）

10. **线格式与有界解码（负责人已定（Q7，2026-11-16），P3-a 多变长段，不是推荐项：起草时推荐 P3-b 定长为主，见候选表；参数与段的细则、规范编码为负责人已定（Q18 第 15 项，2026-11-16）；常数为负责人已定（Q18 第 8 项，2026-11-16））。**

    - 已定：`plans/kosmo-0.1.md:321`「有界解码：长度、计数与嵌套的上限写入契约」与「`kosmo-proto` 只依赖共享类型 crate，外部依赖为 0，`no_std` 加 `alloc`、`forbid(unsafe_code)`」；`docs/architecture/application-platform.md:36`「跨边界只传固定宽度整数、显式长度字节串、对象句柄和已定义结构」；`docs/architecture/application-platform.md:37`「结构定义大小、版本、字段宽度、字节序、对齐、保留位和最大长度」；`docs/research/kosmo-target/s-display-server.md:169`「校验在私有快照上做，不把并发可写的共享字节变成 Rust 引用」；评审按级 2，`docs/decisions/0033-kosmo-long-term-plan.md:352`「显示协议的线格式与版本协商（含外壳特权扩展）」。所选的 P3-a 以 Wayland 的线格式为样子：`docs/research/kosmo-target/s-display-server.md:124`「线协议的消息头是 32 位发送者对象 ID、16 位大小与 16 位操作码」，消息体可含多个带长度前缀、4 字节对齐的段（候选表）。
    - 规则（按 P3-a）：
      1. **帧头。** 8 字节：`object: u32`（请求的目标或事件的来源）、`opcode: u16`、`length: u16`（整帧字节数，含帧头）。小端。`length` 是 4 的倍数，不小于 8，不超过 `MAX_FRAME`。
      2. **参数与字。** 消息体是该消息的参数，按消息定义的次序排列；消息定义（参数的种类、次序与各段的上限）由目标对象的接口与版本给出（决策 11）。每个参数占整数个 4 字节的“字”：`u32` 一个字；`u64` 两个字，小端（低字在前）；`u16`、`u8` 与枚举码的值放在一个字中，高位为 0。不按字段的大小另行对齐，参数之间没有填充。
      3. **段。** 变长的参数是段：先是一个字的计数，后是内容，再补 0 到 4 字节的倍数。段有三种：字节串（计数为字节数）、字符串（计数为字节数；内容是 UTF-8，不含 U+0000，不带结尾的 NUL）与定长元素的数组（计数为元素个数；元素由字组成）。一条消息可以有多个段，段可以在参数表的任何位置；段中不再有段（嵌套上限为 1 层）。每个段的计数有上限，写在消息定义中；解码先比较计数与上限，再求内容的长度，所以求长度不会溢出。v0 只有两个段：`Surface.Commit` 的损伤（矩形数组，上限 `MAX_DAMAGE`，决策 5）与 `Welcome` 的接口表（上限 `MAX_INTERFACES`，决策 3）；v0 没有字节串与字符串，它们留给以后的版本（例如 0.2 的文字输入与剪贴板类型）。
      4. **规范编码（P3-a 另加的一条）。** 每条被接受的帧恰有一种编码。P3-b 的布局由消息定义唯一确定；P3-a 中段的边界由帧中的计数决定，所以另加一条：按消息定义从头读完全部参数时，必须恰好读到帧尾，即帧长等于 8 加各参数的编码长度之和，段的编码长度是一个字加内容长度向上取到 4 的倍数；读到帧尾仍未读完是 `Truncated`（64），读完之后帧中还有字节是 `TooLong`（65），段的计数超过上限也是 65。此外，段的补齐字节与窄值所在字的高位都须为 0，字符串是合法的 UTF-8，枚举码、位集的保留位与标量值照旧受检查（`OutOfRange`，66）。由此，对任何被接受的帧，先解码再编码得到原字节；对任何消息，先编码再解码得到原值。
      5. **解码只读私有副本、不分配。** 传输先把一帧（不超过 `MAX_FRAME`）复制进私有内存再交给解码器。解码不在堆上分配：段解码为借用这份私有副本的视图（字节串为切片，字符串核对之后为 `&str`，数组为逐元素已核对的只读视图），或按该段的上限内联；分配上限为 0。每条消息的段数由消息定义给出、不由帧决定，解码的工作量与帧长成正比。
      6. 内存对象一类的能力不进帧，由传输随调用附带（决策 4）。
      7. 0.1 的常数（`kosmo-proto` 的常数，改动是 L8 的修订）：`MAX_FRAME = 512`；`MAX_DAMAGE = 16`；`MAX_INTERFACES = 32`。v0 最长的消息是满载的 `Welcome`（8 + 8 + 4 × 4 + 4 + 32 × 8 = 292 字节），其次是满载的 `Commit`（8 + 8 + 4 + 4 + 16 × 16 = 280 字节）。`MAX_FRAME` 只能随 Session 接口的新版本增大（按本会话 Session 对象的版本取值，决策 11）。
    - 写入契约的上限（`kosmo/0.1/F08/T00` D2 的“长度、计数与嵌套”）：长度是 `MAX_FRAME`；计数是逐段的上限（v0 为 `MAX_DAMAGE` 与 `MAX_INTERFACES`）；嵌套是 1 层（段中没有段）。
    - 解码的输入是一帧与本会话的对象表（标识 → 接口与版本）：先由帧头的 `object` 查出接口与版本（不是本会话的活对象即 68），再由该接口在该版本下的 `opcode` 定参数表（未定义即 67），然后按第 1–4 点逐个参数读与检查（64–66）。`Hello` 在 Session 对象有版本之前到达，它的参数表在所有版本与主版本中相同（决策 11 第 5 点）。所以解码失败的种类是决策 9 的 64–68，合 `plans/kosmo-0.1.md:321`「超长、越界、未知对象与未知操作各 1 个负例」；消息体中所引用标识的 68、69 与新标识的 70 在解码时或分发时检查，结果相同。服务器对任何解码失败都关闭该会话，客户端对任何解码失败都结束会话。扩展消息按同一规则解码（决策 15）。
    - 所选的取舍（候选表 P3-a 一行）：与 Wayland 最近，兼容服务逐条翻译时少一层转换；以后的字符串与字节串直接是段，不必以版本另加元素类型。代价是解码器要处理多个段的计数、补齐与上限，可信基入口的代码与检查比 P3-b 多；规范编码靠第 4 点另加的一条；`kosmo/0.1/F08/T00` D2 的上限按段计，条数随段增加。Wayland 中描述符随消息外带的语义在 krepi 上没有对应，内存对象照第 6 点由传输附带，与所选无关。

11. **版本与协商（负责人已定（Q8，2026-11-16），P4-b 绑定时定版本，不是推荐项：起草时推荐 P4-a 逐接口次版本，见候选表；版本的细则为负责人已定（Q18 第 16 项，2026-11-16）；冻结前的修订规则为负责人已定（Q18 第 10 项，2026-11-16））。**

    - 已定：`docs/architecture/application-platform.md:38`「主版本不匹配拒绝，次版本按声明的可选字段/能力扩展。」；下游 `plans/kosmo-0.1.md:321`「主版本不同即拒绝，次版本取双方都支持的部分（开工记录冻结 K 例）」；冻结点 `docs/architecture/interfaces.md:33`「v0 冻结于 kosmo `v0.4.0-dev.1`」与「v1 冻结于 kosmo 1.0」。所选的 P4-b 照 Wayland：`docs/research/kosmo-target/s-display-server.md:118`「Wayland 的接口逐个带版本，对象的实际版本由绑定时的参数决定」，另加整个协议的主版本（候选表）。
    - 规则（按 P4-b）：
      1. **主版本与接口的版本。** 整个协议一个主版本，v0 为 0。每个接口（含扩展的每个接口）有版本号（`u32`），从 1 起，0 不用；版本只记兼容修订，接口的一次兼容修订使它的版本加一。
      2. **建立会话。** `Hello` 带客户端的主版本与它支持的 Session 最高版本，不带接口表。主版本不同即回 `VersionMismatch` 并结束连接（决策 3）。主版本相同时，Session 对象的版本取 `Hello` 所给与服务器所支持的较小者，写进 `Welcome.session_version`；`Welcome` 另列服务器为本会话提供的接口（服务器支持且本会话的角色允许）与各自的最高版本，Session 总在其中。
      3. **对象在建立时定版本。** 经 `Session.Bind` 取得的根对象，与经创建请求（`CreateBuffer`、`CreateSurface`、`CreateAppView`、`Seat.GetKeyboard`，以后的扩展同此）建立的对象，版本都取请求中的 `version`，终身不变；同一接口的不同对象可以处在不同版本，会话的对象表按对象存版本。客户端取自己支持的最高版本与 `Welcome` 为该接口所列版本中的较小者。服务器只核对：`version` 为 0 是 `OutOfRange`（66）；接口没有列在 `Welcome` 中时，服务器支持而本会话的角色不允许的回 `PermissionDenied`，其余回 `Unsupported`；`version` 高于所列的版本回 `Unsupported`（决策 9）。新对象的版本不受建立它的对象的版本约束（按候选表 P4-b 的写法，创建请求也带版本）。
      4. **版本加一能做的。** 只做兼容的增补：新增请求与事件的操作码、枚举值、`NamedKey` 条目与 `mods` 位，或在已有消息的参数表末尾追加参数（可以是段，决策 10 第 3 点）。收发两方按对象的版本确定每条消息的参数表；服务器只向一个对象发它的版本中已有的消息、枚举值与条目，客户端同样。
      5. **不变的布局。** 帧头、`Hello` 与 `Reply` 的布局在所有主版本中不变，`Welcome` 的布局在一个主版本之内不变（决策 3）；Session 的新版本只加新的消息，不改这三条。
      6. **冻结（`v0.4.0-dev.1`）之前。** 由复核触发、经负责人批准的不兼容修订不改主版本（仍为 0），也不为此改接口的版本（第 1 点），以新的固定提交登记（IF-23 一行与对照表）；冻结之前没有跨提交的对端，krepi 在设备上锁定 kosmo 的标签（`docs/decisions/0033-kosmo-long-term-plan.md:73`「krepi 的集成入口以 submodule 锁定 kosmo 的标签提交」），兼容服务在 0.8 才入库（`docs/proposals/kosmo-display-stack.md:46`「Wayland 兼容服务在目标全集 0.8 的 J07」），所以不设跨不兼容修订的协商。其余修订只做兼容修订（`docs/research/kosmo-target/s-display-server.md:172`「其余只做兼容修订」）。冻结之后按接口变更流程；v1 随 1.0。
    - 读法（`kosmo/0.1/F08/T00` D3）：判据 `plans/kosmo-0.1.md:321`「主版本不同即拒绝，次版本取双方都支持的部分」按 P4-b 读：“次版本”是主版本之下各接口的版本；“取双方都支持的部分”在每个对象建立时成立，即对象的版本不高于客户端所支持的（客户端选取，第 3 点），也不高于服务器在 `Welcome` 中所列的（服务器核对），Session 对象的版本由服务器取两者的较小者（第 2 点）。判据的字面不改；K 例照旧由该任务的开工记录冻结，P4-b 下按对象计（例如 `Bind` 与创建请求的版本等于、低于、高于所列的版本与为 0，Session 的版本取较小者的两个方向），比 P4-a 多。
    - 所选的取舍（候选表 P4-b 一行）：与 Wayland 相同，同一接口的不同对象可以用不同的版本，兼容服务按对象对应。代价是会话的对象表按对象存版本，`Bind` 与创建请求都带版本，消息的字段与负例增多（`kosmo/0.1/F08/T00` D3 的用例数）。

12. **传输规则（三条规则为任务行已定；划分、次序与容量为负责人已定（Q18 第 7、8 项，2026-11-16））。**

    - 已定：`plans/kosmo-0.1.md:209`「传输规则（低频操作同步调用、每帧有界队列、服务器不同步等待客户端）」；`docs/research/kosmo-target/s-display-server.md:65`「建立会话、建缓冲池一类低频操作用同步调用与回复」与同行「为焦点离开、epoch 变更与停止反馈预留容量」「服务器从不同步等待客户端」；`docs/architecture/microkernel.md:116`「控制和完成队列分别分配容量，保留退出/取消通知空间」；`docs/research/kosmo-target/i-platform-integration.md:514`「要求低频操作有界、每帧消息走有界队列」；下游 `plans/kosmo-0.1.md:324`「服务器不同步等待客户端，一个客户端停止读取时其他客户端照常处理（1 例）」；`docs/decisions/0045-kosmo-framework-rendering-determinism.md:256`「交显示栈 ADR：传输端口要有带截止的等待」。
    - 规则：
      1. **两条路径。** 每个会话有调用路径（同步调用与回复）与一对每帧有界队列（请求队列：客户端 → 服务器；事件队列：服务器 → 客户端）。
      2. **划分。** 需要结果的低频操作是调用：`Hello`、`Bind`、`CreateBuffer`、`CreateSurface`、`CreateAppView`、`Seat.GetKeyboard`（以后的扩展同此）。不产生 A 类结果的操作走请求队列：`Surface.Commit`、`Session.Pong` 与各对象的 `Destroy`。所有事件走事件队列。读法：任务行的“低频操作同步调用”读作需要结果的低频操作；销毁虽然低频，但只有生效或违规两种结局，走队列使它与此前的提交保持次序。
      3. **次序。** 每个会话同时至多一个未回复的调用；调用的消息体以 `queued_before: u64` 开头，即客户端在本会话中此前成功放入请求队列的帧数。服务器先把请求队列处理到这个数（这些帧已在队列中，不需要等客户端），再处理调用；队列中的帧少于这个数时为状态违规。由此，一个会话的全部请求按客户端发出的次序处理。
      4. **回复。** 每个会话为回复留一个槽（至多一个未回复的调用）。调用引起的事件（如 `Configure`）在回复之前放入事件队列。请求队列处理到 `queued_before` 之后，服务器随即处理该调用并回复，不另等客户端；处理到那里要几轮，按第 10 点的执行模型。
      5. **服务器不等客户端。** 服务器从不因写回复或事件而阻塞；同步等待只在“客户端 → 服务器 → 设备服务”一个方向（设备一侧归 L10）。
      6. **事件队列的容量。** 事件队列是一个先进先出的环，容量 `C_E + R`：占用少于 `C_E` 时才能放普通事件（`Enter`、`Leave`、`Key`、`Configure`、`Ping`），必达事件（`Released`、`Overflow`、`Violation`）可以用到 `C_E + R`。`R = B_max + 2`：`B_max` 是会话的缓冲数配额（每个缓冲至多一条未取走的 `Released`，决策 4），2 是 `Overflow` 与 `Violation` 各一条（同一时刻至多一条未取走的 `Overflow`，决策 13；会话一生一条 `Violation`）。这两处计数都要服务器读得到事件队列的读位置，且客户端取走一条事件之后放入的请求，服务器读到它时已能看到这次取走（对传输的要求，两端的落实在决策 47 第 5 点；krepi 一侧随 UD-39 的补充，见“执行与证据”）。读法：研究要求的“为焦点离开预留容量”由 `Overflow` 的预留槽承担，`Leave` 与合成的释放被丢弃时，客户端经 `Overflow` 得知焦点已离开、按键都已释放（决策 8）；epoch 变更（0.2 的重连）与停止反馈在 v0 没有发给应用的消息。普通部分满时按决策 13。
      7. **请求队列满。** `C_R` 个帧槽；满时客户端的放入返回 `QueueFull`，什么也不发出，会话保持，由客户端以后重试（框架一侧的呈现可返回 `Busy`：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:216`「没有空闲缓冲时返回 `Busy`」）。
      8. **截止。** 客户端的调用带截止，等待可带截止（`None` 只在框架以 `None` 调用平台接口 P2 时，与平台接口 P2 同；形状归 L10，决策 47 第 3 点）；调用超时按决策 9 结束会话。服务器对客户端不设超时，无响应由 `Ping` 判定（决策 3）。
      9. **私有副本。** 帧从共享内存复制到私有内存后再解码（决策 10）。
      10. 每轮每个会话处理的请求帧数与会话间的轮转属执行模型（L9，决策 31 第 2 点）；本规则只要求处理不跨会话阻塞。
      11. 0.1 的常数：`C_E = 64`、`C_R = 64`（推荐，由 `kosmo/0.1/F08/T00` 的开工记录照冻结；`B_max` 由 `kosmo/0.1/F08/T02` 的开工记录给出）。容量按帧计，每帧不超过 `MAX_FRAME`；P3-a 的帧长可变，不改这些数。进程内实现与主机传输（决策 47 第 6 点、决策 54）、krepi 上的端点与共享队列（目标全集 0.4 的 I09）都按同一组规则实现。

13. **事件队列普通部分满时（会话保持、服务器不阻塞为规则推出；做法为负责人已定（Q18 第 9 项，2026-11-16））。**

    - 已定：服务器不等客户端（决策 12）；只有协议违规关闭会话（`plans/kosmo-0.1.md:209`）；队列满是背压、不是错误（`docs/research/kosmo-target/s-display-server.md:64`「队列满是背压，不是错误。」）；按键不合并（`docs/research/kosmo-target/s-display-server.md:1368`「按键事件不合并，指针移动可以合并」）。决策项清单把这一项列为不比较（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:6`「待 ADR 写定（不比较）：哪些操作是同步调用，每帧队列的容量与预留，队列满时的背压」）。
    - 规则：
      1. 普通事件找不到普通槽时，会话进入溢出：在预留部分放一条 `Overflow`；这一条普通事件与此后的普通事件都丢弃，不缓存、不重放。
      2. 溢出期间必达事件（`Released`、`Violation`）照常进预留部分。
      3. 服务器发现客户端已取走这条 `Overflow`（事件队列的读位置越过它）时结束溢出：对溢出期间丢过 `Configure` 的视图补发当前的 `Configure`；焦点在该会话的视图上时补发当前的 `Enter`。状态类事件补发当前值，`Key`、`Leave` 与 `Ping` 不补。队列先进先出，`Overflow` 被取走时它之前的事件都已取走，之后只有溢出期间放入的必达事件（至多 `R` 条），所以补发与此后的普通事件有位置可用；下一段溢出只能在上一条 `Overflow` 被取走之后开始，同一时刻至多一条未取走的 `Overflow`（决策 12 第 6 点的 `R`）。
      4. 客户端按决策 8 处理 `Overflow`：视全部键为释放、焦点已离开，直到下一个 `Enter`。所以溢出期间丢掉的 `Leave` 与合成释放不必单独送达。
      5. 服务器为此只按会话记三样：是否在溢出中，这条 `Overflow` 在队列中的位置，哪些视图丢过 `Configure`。
    - 不列为候选：把普通部分满定为协议违规、发 `Violation` 后关闭会话（同 Wayland 与研究 0.2 的写法，`docs/research/kosmo-target/s-display-server.md:1330`「另一个客户端不读事件：它的出站队列达到上限后会话被断开，服务器不为它阻塞」）。它与上引已定的“只有协议违规关闭会话”“队列满是背压，不是错误”不合，0.1 又没有重连，一时卡住的客户端会直接退出；它属 0.2 的 S17，登记为 UD-53（负责人已定（Q25，2026-11-16））。

14. **Wayland 对照表的格式（规则推出；格式细节为负责人已定（Q18 第 11 项，2026-11-16））。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:162`「每个协议对象在 Wayland 对照表中有一行」；`plans/kosmo-0.1.md:321`「每个协议对象一行（对应的 Wayland 接口或“无”、翻译难度，共 N 行）」；`plans/kosmo-0.1.md:338`「扩展的每个对象在 Wayland 对照表各有一行并标暂定」；研究的示意 `docs/research/kosmo-target/s-display-server.md:107`「| kosmo 对象 | Wayland 对应 | 语义差 | 翻译难度 |」；`docs/research/kosmo-target/s-display-server.md:171`「对照表与协议同一提交维护；对象增删而对照表没有对应行时，覆盖检查失败」。
    - 格式：一行一个协议对象，按接口号排序；六列：kosmo 对象、接口号、状态、Wayland 对应（接口名与所属协议，或“无”）、语义差（一句）、翻译难度（低、中、高，属判断）。状态取三值之一：`v0（暂定）`、`外壳扩展 v0（暂定）`、`只预留`。表在 kosmo 中写英文，不写计划编号。
    - 0.1 的内容：核心 6 行（`kosmo/0.1/F08/T00` D5 的 N 行）加外壳扩展各行（`kosmo/0.1/F09/T00` D1）；只预留对象的行在 0.2 加入（决策 17）。覆盖检查：对照表的行与接口表（接口号与状态）一一对应，同一提交维护；检查的写法（例如 `kosmo-proto` 的单元测试读表对照）由 `kosmo/0.1/F08/T00` 定。
    - 核心 6 行的初稿（Wayland 一列照对象清单的 `wayland` 列，Seat 与 Keyboard 取清单所注的拆分后对应；语义差为本 ADR 的判断；状态一列都是 `v0（暂定）`，下表省去）：

      | kosmo 对象 | 号 | Wayland 对应 | 语义差 | 难度 |
      | --- | --- | --- | --- | --- |
      | Session | 1 | `wl_display`、`wl_registry`（加 security-context） | 身份来自认证端点，Wayland 核心没有身份（`docs/research/kosmo-target/s-display-server.md:318`「security-context-v1 由沙箱给其中的连接附加引擎名、应用 ID 与实例 ID 的元数据」）；只有协议违规关闭会话，而 Wayland `docs/research/kosmo-target/s-display-server.md:118`「它的协议错误是致命错误，一个错误结束整个连接」；另加整个协议的主版本，对象在绑定或创建时定版本（同 Wayland） | 低 |
      | Buffer | 2 | `wl_buffer`（`wl_shm` 或 dma-buf） | 每次提交恰好一次 `Released`；Wayland 的规则是 `docs/research/kosmo-target/s-display-server.md:398`「Wayland 的规则是提交之后合成器可以随时访问像素，收到释放事件之后客户端才能重用」；格式按 DRM fourcc 对应（决策 4） | 中 |
      | Surface | 3 | `wl_surface` | 内容与损伤在一条 `Commit` 中提交，带序号；Wayland 分 attach、damage、commit 三个请求（未核实） | 低 |
      | AppView | 4 | `xdg_toplevel` | 位置与尺寸只由窗口策略定，0.1 没有配置确认 | 低 |
      | Seat | 5 | `wl_seat` | 一个会话一个逻辑座位，v0 不报能力 | 中 |
      | Keyboard | 6 | `wl_keyboard` | 服务器下发物理码与键义，不给键位表；Wayland `docs/research/kosmo-target/s-display-server.md:124`「`wl_keyboard.keymap` 以只读映射的描述符给出 xkb 键位表」，重复参数经 `docs/research/kosmo-target/k-input-focus.md:320`「重复速率与延迟经 `repeat_info` 告知客户端」，kosmo 的重复由服务器产生；兼容服务要为 Linux 程序生成 XKB 键位表 | 中 |

#### 外壳特权扩展与预留（开工 Q2；决策项 P1 的预留与计数）

15. **外壳特权扩展的规则（范围负责人已定，开工记录 Q2；各条为规则推出或负责人已定（Q18 第 12 项，2026-11-16））。**

    - 已定：`progress/history/kosmo/2026-11-15-f00-t03-start.md:26`「D1 只写扩展的规则（只授予外壳角色、编号空间、版本、对照表中扩展的行标暂定）与扩展所在的 crate。」；`plans/kosmo.md:16`「外壳特权扩展是其中只授予外壳会话的部分」；`docs/architecture/interfaces.md:33`「外壳特权扩展与桌面环境给应用的服务（合称桌面环境协议）属于本接口，不另设编号」；下游 `plans/kosmo-0.1.md:338`「特权扩展只授予外壳会话，应用会话请求即被拒（1 个负例）；扩展的每个对象在 Wayland 对照表各有一行并标暂定；扩展消息的解码按 `kosmo-proto` 的有界解码规则」；等级 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:200`「| 34 | 外壳特权扩展 | 由显示栈 ADR 定 | 协议扩展 | A1（扩展消息解码含模糊测试） | F09/T00 |」。
    - 规则：
      1. **只授予外壳角色。** 扩展的接口只在本会话有外壳角色时出现在 `Welcome` 中；没有外壳角色的会话 `Bind` 扩展的号得到 `PermissionDenied`，会话保持（`docs/research/kosmo-target/s-display-server.md:311`「请求外壳扩展的对象得到“无权限”，会话保持」）。角色由会话与角色模块按外壳策略授予（L9，`kosmo/0.1/F08/T03` D1），客户端无从请求。研究的“同一时刻只有一个外壳会话”（`docs/research/kosmo-target/s-display-server.md:300`「同一时刻只有一个外壳会话（判断）」）是授予规则，由 L9 写定（决策 22 的会话与角色规则第 3 点），本条不定。
      2. **编号空间。** 扩展的接口号在 `0x0100`–`0x01FF`，由 `kosmo/0.1/F09/T00` 从 `0x0100` 起依次分配；操作码各接口自有；扩展对象的标识与核心共用会话的标识空间与单调规则（决策 2）；扩展的根对象经 `Session.Bind` 取得。
      3. **版本。** 扩展的每个接口在协议主版本之下各有版本，0.1 从 1 起，定法同核心（决策 11）：只对外壳会话在 `Welcome` 中列出扩展的接口与服务器的最高版本，扩展的对象在 `Bind` 或创建时定版本；修订规则同核心：由复核触发、经负责人批准的可以不兼容，其余只做兼容修订；随 v0 在 `v0.4.0-dev.1` 冻结。0.2 的定稿（`docs/research/kosmo-target/s-display-server.md:1314`「0.2：定稿：显隐、层次、焦点转移与报告（随 H16）」）是冻结之前按同一规则的修订。
      4. **对照表。** 扩展的每个对象一行，状态写 `外壳扩展 v0（暂定）`（决策 14）。
      5. **同一套规则。** 扩展消息用同一帧头、参数与段的编码、有界解码（决策 10）、错误分类（决策 9）与传输规则（决策 12），调用与队列的划分按决策 12 第 2 点，所以可能被拒的放置请求是调用。扩展请求若违反核心的放置约束，回 `PermissionDenied`（`docs/research/kosmo-target/s-display-server.md:475`「外壳请求把应用视图放到可信层之上：请求被拒，外壳得到“无权限”」），会话保持。
      6. **事件的路径（协议一侧）。** 扩展事件走外壳会话自己的事件队列；扩展的必达事件由 `kosmo/0.1/F09/T00` 列出并加进该会话的预留部分 `R`。`kosmo-client` 怎样把它们交给外壳（不经框架平台接口 P2）是 ADR-0045 交来的对齐项，按决策项清单落在决策项 Q9（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:34`「带截止的等待与外壳扩展事件的路径落在 Q9」），由决策 47 第 7 点与 `kosmo/0.1/F09/T00` 定；本条只是协议一侧。
      7. **计数。** 扩展的对象与消息不计入 N，由 `kosmo/0.1/F04/T03` 登记时另计（`plans/kosmo-0.1.md:265`「对象与消息的条数（含外壳特权扩展的对象，B26）」）。

16. **外壳特权扩展所在的 crate（负责人已定（Q9，2026-11-16），A）。**

    - 已定：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:163`「外壳特权扩展视显示栈 ADR」；crate 集合固定，`plans/kosmo-0.1.md:155`「共 29 个 crate（`desktop/` 3 个、`framework/` 15 个、`display/` 11 个）」；`plans/kosmo-0.1.md:107`「显示协议 v0 只在 `kosmo-proto`（D0、导出、纯核心，布局表标为暂定），它只依赖共享类型 crate。」
    - 所选 A：扩展的线上定义（接口号、消息类型、编解码）是 `kosmo-proto` 中的一个模块，与核心同一暂定标记、同一模糊测试入口；服务器一侧的角色检查与分发在 `kosmo-server`，策略在 `kosmo-wm`，客户端 API 在 `kosmo-client`，外壳经 `kosmo-sdk` 使用。组件表第 34 行的 crate 写 `kosmo-proto`（扩展的线上定义与编解码）、`kosmo-server`（扩展的角色检查与分发）与 `kosmo-client`（扩展的客户端 API），交付任务照旧是 `F09/T00`；三者因此都是混合 crate（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:163`「混合 crate（`kosmo-math-model`、`kosmo-math-kalyx`、`kosmo-server`；外壳特权扩展视显示栈 ADR）出现多行」）。不写进第 26、30 行：那两行的交付任务是 `F08/T03`、`F08/T04`，而扩展的服务器与客户端部分由 `F09/T00` 交付。策略仍在第 32 行的 `kosmo-wm`。
    - 读法（随 A，Q18 第 14 项）：`plans/kosmo-0.1.md:107`「服务器分发、客户端库与外壳特权扩展依赖它」读作扩展的服务器与客户端实现依赖 `kosmo-proto`，扩展的线上定义在其中；不改计划，负责人要改字面时交下一次 kosmo 计划变更。

17. **只预留的对象与不在 0.1 的对象（状态负责人已定，开工 Q1；编号与行的预留为负责人已定（Q18 第 13 项，2026-11-16））。**

    - 已定：`plans/kosmo-0.1.md:321`「嵌入插槽、输入法与指点对象（只预留，目标全集 0.2 的 S06、K09、K10）」；`docs/research/kosmo-target/k-input-focus.md:931`「0.2 在显示协议中预留文字输入与输入法会话的对象（含对照表的行），不实现输入法。」；`docs/research/kosmo-target/k-input-focus.md:1008`「0.2 在显示协议与 E1 记录中预留指点与触摸的对象与字段，不实现路由。」；`docs/research/kosmo-target/s-display-server.md:597`「协议为 EmbeddedView 与插槽预留对象位置与对照表一行，不实现机制。」
    - 只预留的 5 个：接口号 7 EmbeddedView、8 Pointer、9 Touch、10 TextInput、11 ImeSession，由本 ADR 与 `kosmo-proto` 的契约（feature 文档的编号表）记为保留；0.1 中 `kosmo-proto` 不为它们定义类型或消息，这些号不出现在任何 `Welcome` 中，`Bind` 得到 `Unsupported`。0.2 按这些号加入对象、消息与对照表的行，行的内容取对象清单：EmbeddedView 为“无、高”，Pointer 与 Touch 为 `wl_pointer`、`wl_touch` 与“中”，TextInput 与 ImeSession 为 text-input-v3、input-method-v2 与“中”。ImeSession 属输入法角色，授权仍按角色（决策 2）。Seat 的能力事件随 Pointer、Touch 一起加入（决策 7）。
    - 不在 0.1 的 7 个（Popup；DataOffer、DataSource；Output；FrameCredit、PresentationFeedback；Capture）：不预留号，加入时从 12 起依次分配，原因照对象清单的 `basis` 列（`progress/data/kosmo-0.1/f00-t03-d1-objects.tsv:7`、`:13`–`:16`：多 surface、剪贴板、输出与帧事件在 0.2，截屏授权在 0.2 起、0.8 才开放）。

18. **消息总表与计数（规则推出）。**

    - 对象 6 个；消息 23 种：Session 10（`Hello`、`Welcome`、`Reply`、`Bind`、`CreateBuffer`、`CreateSurface`、`CreateAppView`、`Ping`、`Pong`、`Violation`），Buffer 2，Surface 2，AppView 2，Seat 2，Keyboard 5（`Enter`、`Leave`、`Key`、`Overflow`、`Destroy`）。负责人在 Q18 第 3 项中改为不加 `Ping`、`Pong` 时少 2 种。
    - 错误码 15 个（A 类 6、B 类 9），传输结果 3 个（不在线上）。P3-a 与 P4-b 不改这些数：段是参数的编码，版本是 `Hello`、`Bind` 与创建请求的参数。
    - 用途：`kosmo/0.1/F08/T00` D1 的“对象与消息”即这 6 个对象与这些消息，每种消息 1 个往返用例；`kosmo/0.1/F04/T03` D1 的条数在此之上加外壳扩展。

### D2 可信核心与执行模型（L9）

#### 分档与可信模块（决策项 C1、C2）

19. **三档与“纯核心加外壳”的分界（三档的定义与可信基的范围负责人已定，A6；模块的分档与落点负责人已定（Q19 第 1 项，2026-11-16））。**

    - 已定：
      - 可信基的范围：`docs/decisions/0033-kosmo-long-term-plan.md:180`「可信基只含 `display/` 中的可信核心（纯核心与服务器中可信核心的外层）；窗口策略模块与服务器同进程，不进可信基；`desktop/` 不依赖服务器 crate。」；写法：`docs/decisions/0033-kosmo-long-term-plan.md:181`「可信核心从第一行起按“纯核心加外壳”写，纯核心规则与暂定标记由 `cargo xtask check` 机械执行」。
      - 三档的含义：`docs/research/kosmo-target/s-display-server.md:66`「A 档决定输入交给谁、屏幕上什么可信，是 GUI 可信基；B 档影响可用性与画面正确，不决定授权；C 档是策略与外观。」；`docs/research/kosmo-target/s-display-server.md:217`「可信核心是 A 档的纯核心加上服务器中纯核心之外的部分里接线的可信部分；B 档与 C 档在可信基之外，只经窄接口与核心交互。」
      - crate 集合固定：`docs/decisions/0033-kosmo-long-term-plan.md:198`「0.1 共 29 个 crate（`desktop/` 3、`framework/` 15、`display/` 11）」；`plans/kosmo-0.1.md:155`「输入管线与键位表在 0.1 是 `kosmo-server` 的模块」。
      - 合并的故障范围：`docs/architecture/microkernel.md:51`「kosmo 显示服务器内的合成与输入路由同进程」，同行「合并后的故障范围必须如实声明」。
    - 规则：
      1. **可信核心** = A 档的三个纯核心 `kosmo-scene`、`kosmo-focus`、`kosmo-surface`（`display/` D1）加外层：`kosmo-server` 中的 A 档模块（会话与角色、执行核心转移的请求分发、全局键的接线、缓冲的复制入口，0.2 起加受信呈现）。可信基只含这两部分。
      2. **0.1 的模块与分档**（“组件表行”指 ADR-0043 决策 22 的行号，等级照该表）：

         | 模块 | 档 | crate | 首个代码 | 组件表行与等级 |
         | --- | --- | --- | --- | --- |
         | 会话与角色（身份、角色集合、配额的授予与检查） | A（外层） | `kosmo-server` 的模块 | `kosmo/0.1/F08/T03` D1 | 26，A1 |
         | 请求分发中执行核心转移的部分 | A（外层） | `kosmo-server` | `kosmo/0.1/F08/T03` | 26，A1 |
         | 缓冲与 surface 生命周期、配额计数 | A（纯核心） | `kosmo-surface` | `kosmo/0.1/F08/T02` D1、D2 | 24，A1 |
         | 视图树、栈序、遮挡与放置约束 | A（纯核心） | `kosmo-scene` | `kosmo/0.1/F08/T01` D2 | 22，A1 |
         | 焦点路由、焦点代次、前台会话、保留键表与全局键的服务器一段 | A（纯核心） | `kosmo-focus` | `kosmo/0.1/F08/T01` D3、D4 | 23，A1 |
         | 全局键的接线（停止请求经 supervisor 停止请求端口，切换的报告经外壳扩展） | A（外层） | `kosmo-server` | `kosmo/0.1/F08/T03`（停止请求端口与无头后端的替身，决策 46 第 5 点）、`kosmo/0.1/F09/T01` D2 | 26，A1 |
         | 缓冲的复制入口（共享内存只经这里调用的复制函数读，决策 28） | A（外层） | `kosmo-server` 调用传输的复制函数 | `kosmo/0.1/F08/T03`（进程内）、`kosmo/0.1/F08/T04`（主机传输） | 26，A1 |
         | 输入管线：E1 记录到键义、多层键、重复与长按的计时 | B | `kosmo-server` 的模块 | `kosmo/0.1/F08/T03` D2 | 27，A0 |
         | 软件合成、损伤、格式转换、私有副本的存放、合成时的旋转 | B | `kosmo-compositor` | `kosmo/0.1/F08/T02` D3 | 25，A0 |
         | 设备端口的接线、无头与嵌套后端 | B | `kosmo-server`、`kosmo-server-headless`、`kosmo-server-host` | `kosmo/0.1/F08/T03`、`kosmo/0.1/F08/T05` | 26、28、29 |
         | 窗口与布局策略 | C | `kosmo-wm` | `kosmo/0.1/F09/T00` D2（之前的接口与替身策略见决策 26 第 8 点） | 32，A0 |
         | 协议解码（入口，不属三档） | 入口 | `kosmo-proto` | `kosmo/0.1/F08/T00` | 21，A1（含模糊测试） |

         “首个代码”按 crate 的建立次序（`plans/kosmo-0.1.md:153`）：`kosmo-server` 与无头后端由 `kosmo/0.1/F08/T03` 建，`kosmo-wm` 由 `kosmo/0.1/F09/T00` 建。排在它们之前的任务以测试替身代替所缺的部分：`kosmo/0.1/F08/T01` D4 只核对 `kosmo-focus` 给出的停止决定（决策 46 第 5 点），`kosmo/0.1/F08/T02` 以测试给出的复制函数与测试驱动的轮核对（决策 28 的读法、决策 32 第 5 点），`kosmo/0.1/F09/T00` 之前的服务器用替身策略（决策 26 第 8 点）。

         0.2 起才有的 A 档模块：可信标示区与受信呈现（S15、H05），截屏授权与剪贴板中介（S12、S13，纯核心可与 `kosmo-surface` 同层，`docs/research/kosmo-target/s-display-server.md:249`「以后 S12、S13 的纯核心可同层」）；B 档：帧调度与呈现反馈、输出管理、重连（S08–S10、S14）。
      3. **窄接口**：B、C 档只经两条路与核心交互：读纯核心的只读查询（`&self`），向外层送消息、由外层把它变成核心的输入；B、C 档不持有核心状态的可变引用。`kosmo-compositor` 依赖纯核心，纯核心不依赖它（`plans/kosmo-0.1.md:323`「`kosmo-compositor` 依赖纯核心、纯核心不依赖它」）。
      4. **入口**：`kosmo-proto` 解析不可信的字节，它的缺陷最多使该会话的请求被误判，越不过核心的规则（`docs/research/kosmo-target/s-display-server.md:68`「它们出错最多排错窗口或翻译错一个应用，越不过“谁的像素画在哪里、输入交给谁”的规则」）；约束是 `forbid(unsafe_code)`、有界解码与模糊测试（决策 10）。它不在可信基的清单里，但按 A1 写。读法：它在布局表中是纯核心（`plans/kosmo-0.1.md:153`「`kosmo-proto`（D0 导出、纯核心、暂定）」），而 ADR-0033 决策 19 的“可信核心（纯核心与服务器中可信核心的外层）”中的纯核心读作可信核心的纯核心，即研究的 `docs/research/kosmo-target/s-display-server.md:217`「可信核心是 A 档的纯核心」，所以布局意义上的纯核心不因此进可信基。
      5. **故障范围**：kosmo `docs/architecture.md` 写明同进程的三处：合成器的缺陷可以让画面错乱，不能让输入交给错误的客户端（`docs/research/kosmo-target/s-display-server.md:232`「合成器的缺陷可以让屏幕错乱，但不得让输入交错给错误的客户端，这要求 A 档与 B 档之间只经窄接口。」）；窗口策略模块的缺陷会拖垮服务器（决策 26）；任何模块的 panic 都结束服务器进程，0.1 没有重连（目标全集 0.2 的 S14）。
    - 会话与角色的落点（负责人已定，Q19 第 1 项）：作为 `kosmo-server` 中的 A 档模块，按纯核心的写法（只经输入与输出、不做输入输出、不读时钟）写，但不另建 crate、不受布局检查的纯核心一步约束；配额的计数放在持有对象的纯核心中（surface 数与缓冲数、字节数在 `kosmo-surface`，视图数在 `kosmo-scene`）。不采纳的做法：把角色集合也写进某个纯核心，照研究的 `docs/research/kosmo-target/s-display-server.md:344`「角色集合与配额是可信状态的一部分，写进纯核心」。理由：crate 集合固定，三个纯核心中没有一个以会话为对象，把角色放进 `kosmo-surface` 会把与缓冲无关的语义带进目标全集 0.5 的 A2 规格（`docs/decisions/0033-kosmo-long-term-plan.md:181` 所列的四个 A2 状态机不含会话与角色）；任务行 `plans/kosmo-0.1.md:324`「会话建立时从模拟的认证身份取身份、按策略授予角色与配额」也把它放在服务器装配。与研究的这一处偏离只在本 ADR 写明。

20. **全局键按物理码在键位表之前识别（规则推出，依据 K05 与任务行）。**

    - 已定：`docs/research/kosmo-target/k-input-focus.md:558`「停止键的识别依据输入设备服务配置中登记的物理码，不依赖键位表的可配置部分」；`plans/kosmo-0.1.md:322`「停止键短按在路由之前被截获，只生成对焦点会话的“取消焦点内作业”请求」与「保留键不可被客户端抓取（1 例）」；分界 `docs/decisions/0033-kosmo-long-term-plan.md:170`「键位表、多层键、长按（保留停止键的长按除外，决策 20）与按键重复在 kosmo 服务器」。
    - 规则：
      1. 保留键表（停止键与以后的切换、主页一类的系统键）是 `kosmo-focus` 的状态，键以 HID 用法码（E1 的 `usage`）登记；设备上取自输入设备服务配置中登记的物理码（端口一侧归 L10，决策 35 第 3 点），主机上取自服务器的配置。外壳与应用都不能改它（外壳经扩展只能配置外壳动作，`docs/research/kosmo-target/k-input-focus.md:558`「外壳经特权协议只能配置切换、主页一类的外壳动作，不能改停止键」）。
      2. 保留键表按输入记录（E1 的 `InputRecord`）的 `usage` 识别，在键位表之前（决策 39 第 2 点的管线）：焦点核心先按记录的 `usage` 查保留键表，命中的记录交停止键的服务器一段（决策 44），不进键位表引擎与路由、不作为 `Key` 下发（决策 8），也不能被抓取；没有命中的记录才进引擎。所以保留键不必在键位表中有条目（决策 39 第 6 点）。
      3. 交付键事件的 `usage` 是物理码，恒等于 E1 记录的 `usage`：这由 L4 与已定分界推出（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:149`「即 IF-04 的形状加物理码与键义」；`docs/decisions/0033-kosmo-long-term-plan.md:170`「服务器同时下发物理码与键义」），不是本条给键位表引擎加的规则（引擎的形状归 L12，决策 39–43）。
      4. 短按的判定点与服务器一段的去重归 L12（决策 44），取消请求的发往对象归决策 45；本条只定识别的位置与依据。
    - 理由：分档使键位表在 B 档；停止键的识别不能依赖 B 档的正确性。

21. **合成一侧共用转换函数、不抖动（规则推出，依据 ADR-0045 决策 42 与 X6；答复 ADR-0045 的两个对齐项）。**

    - 已定：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:361`「服务器与 `kosmo-render` 共用它与向量」，同行「不抖动（X6）」；`docs/decisions/0045-kosmo-framework-rendering-determinism.md:397`「RGB565 只在提交时按决策 42 第 5 点转换，不抖动」；kosmo 已写 `kosmo@760285d:docs/architecture.md:1574`「copies rows within one format, never dithers」；研究 `docs/research/kosmo-target/s-display-server.md:655`「格式转换与可选的有序抖动只在提交时做；抖动必须确定，这是像素金样的前提。」
    - 规则：
      1. `kosmo-compositor` 的全部格式转换（客户端缓冲到私有副本，决策 29；合成缓冲到设备的扫描格式）只调用 `kosmo-types` 的那一个转换函数，不另写转换；`kosmo/0.1/F08/T02` D3 的转换金样用同一组向量（`plans/kosmo-0.1.md:323`「共享类型 crate 的 K 种像素格式各有转换金样」，K = 4 按 ADR-0045 决策 42 的读法）。
      2. 合成一侧也不抖动（`kosmo/0.1/F08/T02` 答“也不抖动”）。以后要有序抖动，须先改 L7 的转换规则（ADR-0045 决策 42 第 5 点），不在 L9 中另开。
    - 理由：服务器与框架同一转换，主机上的金样与以后的设备结果才能逐字节对照；抖动是 L7 的规则，不是合成器的选项。

22. **0.1 的可信模块清单与各模块的边界（清单负责人已定，A6 子项 (i)，由任务行给出；边界与授予规则负责人已定（Q19 第 4 项，2026-11-16））。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:183`「0.1 的可信模块清单由显示栈 ADR 按子项 (i) 写」；清单 `plans/kosmo-0.1.md:209`「0.1 的可信模块（会话与角色、缓冲与 surface 生命周期、视图树、焦点与输入路由、全局键的服务器一段）」；决策项清单 `progress/data/kosmo-0.1/f00-t03-decisions.tsv:9`「待 ADR 写定（不比较）：各模块的边界与焦点代次、epoch 的产生与耗尽规则」。
    - 0.1 的可信模块恰为下列五个（ADR 的清单；GUI 威胁模型 ADR 是它的复核条件，见“复核条件”）：

      | 模块 | 所在 | 持有的状态 | 输入 | 输出 | 不做 |
      | --- | --- | --- | --- | --- | --- |
      | 会话与角色 | `kosmo-server` 的模块（A 档外层） | 每会话：身份（认证端点给出；主机上为模拟身份）、角色集合、配额上限 | 连接与身份、授予表、会话关闭 | 角色检查的结果、`Welcome` 中提供的接口（决策 11）、关闭时的子对象释放 | 不信消息自报的身份；不接受客户端请求角色 |
      | 缓冲与 surface 生命周期 | `kosmo-surface` | 缓冲表（所有者、状态、提交序号）、surface 的角色状态、每会话的 surface 数、缓冲数与字节数（含私有副本，决策 29） | 建立、提交、取代、锁存、复制完成、销毁、会话关闭 | 恰好一次的 `Released`（决策 4）、配额拒绝、违规 | 不持指针、不读像素（`docs/research/kosmo-target/s-display-server.md:434`「不持指针；外壳代码负责映射与复制」） |
      | 视图树 | `kosmo-scene` | 输出、层（背景、应用、外壳、覆盖、可信）、视图、栈序、放置 | 建视图、策略的放置决定（决策 26）、销毁 | 合成用的只读场景、命中测试、被拒的放置 | 不决定放置（策略决定），只执行约束 |
      | 焦点与输入路由 | `kosmo-focus` | 持有者、焦点代次、epoch、按下键集合、前台会话 | 交付键事件、输入记录（只用于查保留键表，决策 20 第 2 点）、策略的焦点决定、持有者消失、带输入代次的请求 | `Enter`、`Leave`、合成的释放、送给持有者的键、被拒的请求 | 不解析键义（B 档已解析）；不读时钟 |
      | 全局键的服务器一段 | 状态在 `kosmo-focus`（保留键表，决策 20），接线在 `kosmo-server` | 保留键表；短按判定所需的状态（形状归 L12，决策 44） | 命中保留键的输入记录 | 对前台会话的“取消焦点内作业”请求（发往对象归决策 45）、给外壳的切换报告 | 不识别保留键的长按（`plans/kosmo-0.1.md:322`「服务器不识别保留键的长按（1 个负例，长按归 krepi 驱动）」） |

    - 决策 19 第 1 点所列外层的四项分属这五个模块：会话与角色即第一个；全局键的接线是“全局键的服务器一段”的外层；缓冲的复制入口（何时复制哪个缓冲、复制失败即判违规）是“缓冲与 surface 生命周期”的外层；执行核心转移的请求分发按所转的核心分属各模块。主机上真正读映射内存的 `copy_rows` 是客户端传输端口服务器一端的实现（决策 47 第 4 点），在 B 档的后端 crate `kosmo-server-headless` 中（决策 55；krepi 上在集成入口），不在这五个模块之内，它的缺陷见风险第 10 条。

    - 会话与角色的规则（答复决策 15 交来的授予规则）：
      1. 角色在会话建立时一次授予：外层以认证得到的身份查授予表（主机上是服务器启动时给出的表，测试中是模拟身份表；设备上的来源随 krepi 的应用登记，目标全集 0.4），按表授予；之后只由策略与 krepi 策略服务的通知改变（`docs/research/kosmo-target/s-display-server.md:332`「角色集合只能由外壳策略与 krepi 策略服务的通知改变，客户端请求不能改变它」）。0.1 没有改变角色的来源，角色在会话一生不变。
      2. 0.1 只有两种角色：应用（`CreateAppView` 所需）与外壳（外壳扩展所需）。截屏、输入法、无障碍与注入不在 0.1；注入不是角色，主机与无头后端的脚本输入经设备端口进入，与客户端会话无关。
      3. 外壳角色同一时刻至多授予一个存活的会话（取研究的判断 `docs/research/kosmo-target/s-display-server.md:300`「同一时刻只有一个外壳会话（判断）」）：已有存活的外壳会话时，又一个有权取得外壳角色的身份建立会话，只得到表中的其余角色；先前的外壳会话关闭之后才能再授予。
      4. 角色不可自升（`plans/kosmo-0.1.md:324`「角色不可自升（1 个负例）」）；会话关闭时释放全部子对象（决策 3）。
    - 放置约束（答复决策 6 交来的“可信核心执行放置约束”）：应用视图只在应用层；外壳的视图只在外壳层，只经外壳扩展建立（`kosmo/0.1/F09/T00`）；覆盖层在 0.1 没有视图（弹出层在 0.2）；可信层只有服务器自己的受信内容（`plans/kosmo-0.1.md:339`「外壳画进可信层的请求被拒（1 个负例）」）；配置了保留区时，可信层之外的各层都不与保留区相交（0.2 起，决策 27）。违反约束的放置决定被核心拒绝并计数，状态不变（决策 26）。
    - 焦点回落（答复决策 6 的“视图销毁后焦点按策略回落”）：持有者的视图被销毁或会话关闭时，焦点核心先使持有者为“无”（代次加一，决策 24），再把“持有者消失”交给窗口策略，策略给出新的持有者时再按决策 24 改变；策略不给时焦点保持为无（`docs/research/kosmo-target/k-input-focus.md:473`「持有者消失时焦点回到外壳策略指定的目标。」）。

23. **epoch（类型负责人已定，ADR-0045 决策 18；值的来源与不变负责人已定（Q19 第 5 项，2026-11-16））。**

    - 已定：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:161`「焦点代次与 epoch 在共享类型 crate」，同行「值的产生与耗尽归 L9（显示栈 ADR）」；`docs/architecture/microkernel.md:152`「服务实例使用新 epoch 和新端点；旧句柄、回复和队列不能自动指向新实例。」；`docs/research/kosmo-target/s-display-server.md:347`「会话 epoch 随服务器实例变化；旧 epoch 的句柄在新实例中一律无效（S14）。」；kosmo 的写法 `kosmo@760285d:docs/architecture.md:1137`「values are produced and change, and what happens when they run out, is defined」，`kosmo@760285d:docs/architecture.md:1138`「with the display server's trusted core」。
    - 规则：
      1. epoch 是服务器实例的标识，不由服务器产生：启动服务器的一方给出（设备上是 supervisor 给这一服务实例的 epoch，怎样交给服务器属 krepi 的启动与恢复接口 IF-18，`docs/architecture/interfaces.md:28`「服务依赖/epoch、死亡/重启」；主机上是启动参数，无头测试中是注入的常数）。它保存在 `kosmo-focus` 的构造参数中，服务器一生不变，所有会话见到同一个值（决策 3 的 `Welcome.epoch`）。
      2. 值至少为 1；0 不是有效的 epoch。不同实例的 epoch 不同、后启动的较大，由给出方保证；服务器只比较相等，不做加一，所以服务器一侧没有耗尽的情形。
      3. 它与设备服务的 epoch（IF-24，持有者交接时变化）不是同一个量：后者归 L10（决策 37），服务器换设备服务实例时不改自己的 epoch。
      4. 0.1 没有重连，客户端在一个会话中只见到一个 epoch；旧 epoch 的事件由 `kosmo-client` 丢弃（决策 8 的客户端规则），新 epoch 的重连在目标全集 0.2 的 S14。
    - 读法：认 ADR-0045 的读法 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:161`「服务器一级焦点代次的取值与改变规则属 L9」与「epoch 同属 L9」；所以不发生同行「显示栈 ADR 不认这一读法时，由 L6 在共享类型中定义焦点代次，服务器照用」的情形。

24. **服务器一级的焦点代次与前台会话（单调与原因负责人已定，由任务行给出；初值、粒度与耗尽负责人已定（Q19 第 6 项，2026-11-16））。**

    - 已定：`plans/kosmo-0.1.md:322`「焦点只因用户输入、外壳策略或带最近输入代次的请求而改变，每次改变代次严格增大」与「离开焦点时按下的键各收到释放」；`docs/architecture/application-platform.md:41`「代次耗尽退役槽位，不静默回绕」；研究 `docs/research/kosmo-target/k-input-focus.md:470`「每次焦点变化代次加 1；代次耗尽时按 krepi 对代次的规则退役，不静默回绕。服务器重启换 epoch，客户端看到的是（epoch，代次）二元组。」；前台 `docs/research/kosmo-target/s-display-server.md:1301`「“前台会话”由窗口策略决定、由核心记录」；ADR-0043 的分工 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:372`「焦点核心消费 `KeyEvent`，合成释放带 `synthetic`，焦点代次在外层」。
    - 规则：
      1. 0.1 一个座位、一个代次计数器，在 `kosmo-focus` 中，`FocusGen(u64)`（共享类型 crate 的新类型）。启动时持有者为无、代次为 0。
      2. 持有者每改变一次（含变为无）代次加 1；持有者不变的请求不改代次。每个送达的 `Enter`、`Leave`、`Key` 带送出时的（epoch，代次）（决策 8 的外层印记）。
      3. 改变的原因只有四种：用户输入（经全局键报告给外壳、由策略作出决定）、窗口策略的决定、持有者消失、带最近输入代次的请求（0.1 的应用协议没有这种请求；外壳扩展若有，由 `kosmo/0.1/F09/T00` 定，仍经焦点核心）。外壳的请求也经焦点核心，由核心执行代次与释放的规则（`docs/research/kosmo-target/k-input-focus.md:459`「但它的请求也经焦点核心，由核心执行代次与释放的规则」）。读法：任务行只列三种原因（上引 `plans/kosmo-0.1.md:322`），“持有者消失”取研究的 IN-3（`docs/research/kosmo-target/k-input-focus.md:417`「原因只能是用户的焦点操作、外壳的请求、持有者消失，或客户端的请求附带尚未用过的令牌」）：已销毁的视图不能继续持有焦点（决策 6），所以读作任务行三种原因之外必需的一种，由 `kosmo/0.1/F08/T01` 的开工记录照冻结（读法，见“执行与证据”）。
      4. 改变的次序：对离开方按下的每个键发合成的释放（`synthetic` 为真，带旧印记），再发 `Leave`，再向新持有者发 `Enter`（决策 8）。按下键集合随之清空。
      5. 耗尽：持有者消失引起的改变（变为无）总是执行、代次加 1；其余原因的改变只在加 1 之后的代次小于 `u64::MAX` 时执行，否则被拒绝，持有者与代次不变并计数。所以 `u64::MAX` 只留给持有者消失：代次到 `u64::MAX` 时持有者必为无，此后焦点不再改变，直到服务器以新 epoch 重启；每一次改变代次都严格增大（`plans/kosmo-0.1.md:322`「每次改变代次严格增大」）。纯核心的构造可以给定起始代次，测试从 `u64::MAX − 2` 起核对这三种情形（普通改变被拒、持有者消失用去最后一个值、此后不再改变）。
      6. 前台会话（停止键短按的目标）是 `kosmo-focus` 中单独的一项：由窗口策略的“前台会话”决定设定（决策 26 第 3 点），核心记录；它所在的会话关闭时变为无。0.1 的首个策略把它设为全屏应用视图的会话（`plans/kosmo-0.1.md:338`「首个策略为应用全屏、每页一个区域（B50）」），`kosmo/0.1/F09/T00` 之前由替身策略设定（决策 26 第 8 点）；外壳的切换器取得焦点时前台会话不变（研究 `docs/research/kosmo-target/s-display-server.md:1251`「哪个会话是“前台”（停止键短按的目标）」由窗口策略决定）。
      7. 读法：`plans/kosmo-0.1.md:322`「只生成对焦点会话的“取消焦点内作业”请求」中的“焦点会话”读作前台会话。焦点在应用视图上时两者相同，`kosmo/0.1/F08/T01` D4 的用例都是这种情形；只在焦点在外壳的视图（切换器）上时不同（`kosmo/0.1/F09/T01` D2），这时取消外壳自己的作业没有意义。由 `kosmo/0.1/F08/T01` 的开工记录照冻结（读法，见“执行与证据”）。
    - 理由：代次只比较相等（框架一侧 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:161`「框架只比较相等」），单调、不回绕即可；`u64` 实际耗不尽，拒绝改变的写法与 ADR-0043 区域一级的规则同形（同行「越过上限时拒绝该次焦点改变」）。

#### 纯核心规则（决策项 C3）

25. **纯核心规则（依赖与暂定的两条负责人已定，任务行与 ADR-0033 决策 21、32；其余负责人已定（Q19 第 7 项，2026-11-16））。**

    - 已定：`plans/kosmo-0.1.md:209`「纯核心规则（只依赖锁定的共享类型 crate，不依赖标为暂定的 crate）」；布局表的定义 `kosmo@760285d:layout.toml:81`「no_std, no unsafe code, no build script, no external dependency and no」与 `kosmo@760285d:layout.toml:82`「interior mutability, depending only on pure-core crates.」，`kosmo@760285d:layout.toml:84`「crates never depend on a provisional crate.」；下游 `plans/kosmo-0.1.md:322`「`no_std`、`forbid(unsafe_code)`、无内部可变性、只依赖共享类型 crate」；检查 `plans/kosmo-0.1.md:108`「K15“纯核心 crate 依赖标为暂定的 crate 即失败”」；研究 `docs/research/kosmo-target/k-input-focus.md:66`「输入输出与计时由外壳代码处理」。
    - 规则（适用于 `kosmo-scene`、`kosmo-focus`、`kosmo-surface`，以后同层的可信纯核心同此）：
      1. **依赖**：只依赖 `kosmo-types`（任务行的“只依赖共享类型 crate”）；三个核心互不依赖；不依赖 `kosmo-proto`（暂定，K15）与任何外部包；没有构建脚本与过程宏。跨核心的事实由外层作为输入传入（例如“surface 已销毁”同时交给 `kosmo-scene` 与 `kosmo-focus`）。
      2. **属性**：`#![no_std]`，可以用 `alloc`；`#![forbid(unsafe_code)]`；没有内部可变性（`Cell`、`RefCell`、原子类型、`OnceCell` 一类都不用），状态只经 `&mut self` 的步进函数改变。
      3. **有界**：每个集合的容量由构造参数给出（客户端数、每会话的对象数，来自配额）；超出时步进函数返回可区分的拒绝，状态不变。
      4. **确定**：不读时钟（时刻是输入中的 `MonoTime`）、不取随机数、不用浮点；不用哈希容器（用 `BTreeMap` 一类有序容器或数组）；同一输入序列给出同一输出序列，冻结向量据此重放。
      5. **全函数**：任何输入序列都不 panic：算术用检查的运算，不对来自输入的值 `unwrap`、不越界下标；错误是返回值。
      6. **接口形状**：每个核心一个步进函数 `step(&mut self, input) -> Outputs`，输出是有界的值列表，没有回调，不持有外层的 trait 对象；查询是 `&self` 的只读函数，合成器经它读场景（决策 19 第 3 点）。
      7. **标识**：核心内的对象键是各核心自己的 `u64` 新类型，值由外层分配，在一个 epoch 内不复用（取与决策 2 相同的单调规则）；外层负责协议对象标识与核心键的对应。
      8. **检查**：第 1、2 条由 `cargo xtask check` 的布局一步按布局表的定义执行（`kosmo/0.1/F00/T00`，K15 的负例由 `kosmo/0.1/F08/T00` D4 复跑）。其中“只依赖 `kosmo-types`、三个核心互不依赖”比纯核心的定义更窄，由层次与登记共同执行：D1 之下的 D0 只有 `kosmo-types` 与 `kosmo-proto`，后者由 K15 排除；同层依赖要在布局表的 `same-layer` 中列出（`kosmo@760285d:layout.toml:12`「crates of lower layers of its own workspace, on crates of its own layer」），三个核心的条目都不列 `same-layer`；第 3–7 条靠评审（级 2，可信核心的状态机）与 A1 的测试（编号需求的正反例、有界穷举、冻结向量）。
    - 不采纳的做法：把跨核心的键（会话键、surface 键）加进 `kosmo-types`。它省去外层的对应，但 `kosmo-types` 是“锁定的共享类型 crate”（`plans/kosmo-0.1.md:290`「几何、逻辑时间、焦点代次与 epoch 标识、事件记录」），加类型要改 `kosmo/0.1/F06/T00` 交付的内容；各核心自定键类型不碰它。

#### 窗口策略模块（决策项 C4）

26. **窗口策略模块与服务器同进程、按可拆分写（负责人已定，A6 子项 (i)；接口的形状负责人已定（Q19 第 8 项，2026-11-16））。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:180`「窗口与布局策略模块先与服务器同进程，模块边界按可拆分写」；下游 `plans/kosmo-0.1.md:338`「模块经显式消息与服务器交互，以替身策略替换后服务器的测试不变（1 例）」；研究 `docs/research/kosmo-target/s-display-server.md:1275`「进程内的策略接口：`on_new_view`、`on_focus_request`、`layout(outputs, views) -> placements`」，`docs/research/kosmo-target/s-display-server.md:1299`「`kosmo-wm` 在 `display/` D2，与服务器同进程、按可拆分的接口写；不依赖纯核心以外的服务器内部状态。」，`docs/research/kosmo-target/s-display-server.md:1251`「无论策略怎样决定，可信核心都执行放置约束：不得覆盖可信标示区，弹出层不得越出允许的范围，受信 surface 在最上层（S05）。」
    - 规则：
      1. **档与位置**：`kosmo-wm` 是 C 档，在 `display/` D2，不在可信基；它只依赖 `kosmo-types`，不依赖 `kosmo-server` 与三个纯核心。这比研究（上引 `:1299`，许它依赖纯核心）更窄：策略只经第 3 点的消息看到状态，拆进外壳进程时不必带走核心的类型；消息中的视图与会话用策略自己的标识，由外层对应（同决策 25 第 7 条）。
      2. **接口在下层**：策略的 trait（暂名 `WindowPolicy`）与它的输入、输出消息类型定义在 `kosmo-wm` 中；`kosmo-server`（D3）依赖 `kosmo-wm`，对策略 trait 泛型；首个策略与测试的替身策略实现同一 trait。
      3. **输入消息**（服务器 → 策略）：视图出现（会话、视图、所属会话的角色）、视图消失、会话关闭、持有者消失、全局键的报告（切换一类，停止键除外）、外壳扩展转来的请求（由 `kosmo/0.1/F09/T00` 定）、输出的尺寸。**输出决定**（策略 → 服务器）：放置（视图、层、矩形）、焦点（视图或无）、前台会话（会话或无）、栈序。都是普通值。
      4. **核心执行约束**：外层把每个决定变成核心的输入；违反放置约束或焦点规则的决定被核心拒绝、计数，状态不变（决策 22）。策略不能把输入交给不持有焦点的视图，也不能绕过代次与释放的规则（决策 24）。
      5. **不碰像素与输入内容**：策略看不到客户端的缓冲与键事件，只看到上面的消息（`docs/research/kosmo-target/s-display-server.md:1261`「窗口管理器不碰像素」）。
      6. **执行**：在服务器的事件循环中同步调用（2 级，决策 30），每次调用的工作有界；不做输入输出、不读时钟（需要的时刻在消息中给出）、不起线程。它的 panic 结束服务器进程，这一故障范围写进 kosmo 的架构文档（`docs/research/kosmo-target/s-display-server.md:271`「窗口策略模块与服务器同进程，它的缺陷会拖垮服务器，这一故障范围如实写进 kosmo 的架构文档。」）。
      7. **以后拆分**：拆进外壳进程时，这些消息成为外壳扩展的一部分（`docs/research/kosmo-target/s-display-server.md:256`「模块之间在进程内也写成显式的消息或 trait，以后拆进程时变成外壳协议。」）；拆分不在 0.1，是 GUI 威胁模型或以后版本的复核项。
      8. **`kosmo-wm` 建立之前**（读法）：`kosmo-wm` 由 `kosmo/0.1/F09/T00` 建（`plans/kosmo-0.1.md:153`；ADR-0043 组件表第 32 行），而 `kosmo/0.1/F08/T03` 的服务器测试、`kosmo/0.1/F08/T04` D2 的焦点进入与离开、`kosmo/0.1/F07/T01` D1–D3 都在它之前，要有策略给出放置、焦点与前台会话（决策 24 第 6 点）。`kosmo-wm`（D2）不能依赖 `kosmo-server`（D3），所以 trait 最终要在 `kosmo-wm` 中（第 2 点），不能留在 `kosmo-server` 由 `kosmo-wm` 实现。读作：在 `kosmo-wm` 建立之前，`kosmo/0.1/F08/T03` 先把第 2 点的 trait 与消息类型暂写在 `kosmo-server` 的一个模块中，替身策略写在 `kosmo-server-headless`（规则由该任务的开工记录写定，例如每个应用视图全屏、焦点与前台会话给最近建立的应用视图的会话），`kosmo/0.1/F08/T04`、`kosmo/0.1/F08/T05` 与 `kosmo/0.1/F07/T01` 的服务器程序照用；`kosmo/0.1/F09/T00` 建 `kosmo-wm` 时把 trait 与消息类型移进去、写首个策略，以它 D2 的“以替身策略替换后服务器的测试不变”核对这一次移动（`plans/kosmo-0.1.md:338`「模块经显式消息与服务器交互，以替身策略替换后服务器的测试不变（1 例）」）。这样 crate 表与组件表的交付任务不改。不采纳的写法：由 `kosmo/0.1/F08/T03` 先建 `kosmo-wm` 的 trait 与替身策略。它省一次移动，但改 crate 表的首个任务，属计划变更（TS-06），要另经负责人。

#### 受信呈现（决策项 C5）

27. **可信标示与停止、切换入口的受信呈现由服务器以预渲染位图自绘（自绘与预渲染位图负责人已定，A6 子项 (i)、(iii)；做法负责人已定（Q19 第 9 项，2026-11-16）；首个代码在目标全集 0.2）。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:180`「可信标示、全局停止与切换入口的受信呈现由服务器自绘（预渲染位图）」；`docs/research/kosmo-target/s-display-server.md:270`「服务器自绘只用预渲染位图（停止与切换入口、可信标示），不依赖 `framework/` 的文字 crate。」；0.1 不交受信呈现 `plans/kosmo-0.1.md:11`「受信呈现、剪贴板、重连、多 surface 与覆盖层、帧时钟与动画调度（0.2）」，`docs/research/kosmo-target/s-display-server.md:1238`「0.2：机制与预渲染位图。」；硬件平面已有结论 `docs/decisions/0049-krepi-display-input-connections.md:88`「UD-28 中以 HVS 独立平面作标示的设想要经决策 3 的多平面扩展才成立」，负责人 A6 子项 (iii) 不采用硬件平面 `docs/research/kosmo-target/s-display-server.md:1177`「另加硬件指示灯（改 kyma 选型）与由 krepi 显示驱动以独立硬件平面合成保留区两个候选不采用」；开工记录 `progress/history/kosmo/2026-11-15-f00-t03-start.md:28`「UD-28 作为受信呈现（C5）的比较输入，不作判据。」
    - 规则（0.1 只写规则，0.1 的代码中可信层存在但为空）：
      1. **层与区**：可信层在所有层之上（`docs/research/kosmo-target/s-display-server.md:1209`「可信层在所有层之上；每个输出保留若干行（行数可配置，固定在可信配置中）；没有“覆盖可信层的全屏”角色。」）。配置了保留区时，其余各层都裁掉保留区（决策 22 的放置约束）。
      2. **谁写像素**：可信层的像素由 `kosmo-server` 外层的受信呈现模块（A 档，研究的 crate 表 `docs/research/kosmo-target/s-display-server.md:252`「H05 的受信呈现」）写入合成缓冲；合成器（B 档）合成其余各层、不写保留区，受信呈现模块在每帧最后写受信内容（`docs/research/kosmo-target/s-display-server.md:660`「最后合成、覆盖在一切之上；它的损伤与应用的损伤分开跟踪」）。保留区的像素只是可信状态的函数（`docs/research/kosmo-target/s-display-server.md:1224`「保留区的内容是可信状态的纯函数，不读任何客户端数据」），所以合成器的缺陷改不了它。
      3. **只贴位图**：受信呈现只把固定资产表中的位图贴到固定位置，不解析字体与图片、不排版、不依赖 `kosmo-text` 与 `kosmo-render`。资产在构建时生成，随服务器二进制，像素格式与描述用 `kosmo-types` 的类型；运行时没有生成。资产用服务器自己的内存（`docs/research/kosmo-target/s-display-server.md:413`「受信 surface（可信标示区、停止与切换入口）与输出缓冲用服务器自己的内存」）。
      4. **软件合成**：受信内容由服务器在软件合成中写入，不用硬件平面（ADR-0049 决策 3 每个输出一个平面；负责人 A6 子项 (iii) 不采用硬件平面）。UD-28 作比较输入的结论：0.1 与 0.2 没有可比较的另一条路；ADR-0049 的多平面扩展到来时，只复核 L8、L10（`docs/decisions/0049-krepi-display-input-connections.md:56`「kosmo 要用硬件平面（如 UD-28 的保留区）时，在 0.2 之后以 IF-24 的扩展在 HVS 路径上加多平面」），不重开受信呈现的做法。
      5. **失败即关闭**：可信状态未知时，标示不显示“正常”（`docs/research/kosmo-target/s-display-server.md:1226`「服务器重启后先取策略状态再画；取不到时画“状态未知”（失败即关闭）。」）。
      6. **可变内容的来源**（研究交本 ADR 取舍，`docs/research/kosmo-target/s-display-server.md:1211`「应用名称一类可变文字由受信的一方（例如安装时的系统界面）预先渲染成位图并随应用登记保存，或用固定字形集的极小位图字体（研究的判断，由显示栈设计 ADR 取舍）。」）：
         - 数字、十六进制短码、计时与状态符号（受限模式的短码与计时，A6 子项 (iii)）用资产表中的固定字形集：每个字形一张位图，按固定步进排列，不做整形。字形是 kosmo 自绘的位图（随仓库 MIT），不从 OFL 字体生成：由 OFL 字体生成的位图字形集是否算 OFL-1.1 的修改版本，未核实（登记为 UD-55，负责人已定（Q25，2026-11-16）），而 B21 写定 `docs/decisions/0033-kosmo-long-term-plan.md:299`「只用不改动的 OFL-1.1 字体文件」。
         - 应用的显示名称取应用登记中由受信一方预先渲染、随登记保存的名称位图（研究的前一种）；它是应用登记的一个显示字段，作为对 krepi 的需求随 `kosmo/0.1/F04/T04` D1 的“应用描述的显示字段”一项提出（由该任务开工时纳入或拒绝）。主机上（0.2）由替身登记给出。
         - 固定的界面文字（“停止”“切换”一类）与图标是构建时由两款字体渲染的位图资产（渲染出的图像不是字体文件）。
         - 不采纳的做法：应用名称也用固定字形集排出。它不需要 krepi 的登记字段，但字形集之外的文字（界面语言另定，`docs/decisions/0033-kosmo-long-term-plan.md:337`「界面语言在首个设备版本之前另定（它决定字体体积与是否要中文输入法）」）无法显示，字形集随语言膨胀，可信核心要持有它。

#### 缓冲封存（决策项 C6）

28. **缓冲封存：提交时复制（负责人已定（Q10，2026-11-16），C6-a；候选与三个平台的做法见候选表）。**

    - 已定：`plans/kosmo-0.1.md:209`「缓冲封存（提交时复制或撤写映射，≤3 个候选，每个候选写 macOS、Linux 与 krepi 上的实现方式，以及是否需要 `unsafe` 或新的外部包）」；krepi 的规则 `docs/architecture/microkernel.md:119`「跨不可信域传不可变输入时撤掉生产者及其他可写别名后才交付消费者；无法保证时复制。」；`docs/architecture/application-platform.md:40`「先验证复制路径，再对照共享路径，零拷贝收益等待性能证据」；封存要 krepi 提供的部分是对 krepi 的需求 `docs/decisions/0033-kosmo-long-term-plan.md:236`「像素缓冲的封存是 kosmo 对 krepi 的需求（决策 25 的共享缓冲一项），不写进 IF-19 的约定」，krepi 目标全集同样列为 kosmo 的需求 `plans/krepi-target-scope.md:392`「共享缓冲上的撤权与租约，以及像素缓冲在提交时的封存（IF-19）」；研究 `docs/research/kosmo-target/s-display-server.md:386`「研究推荐提交时复制，有性能证据后再考虑撤写映射」。
    - 规则（按 C6-a）：
      1. **语义**：客户端缓冲的内容在服务器复制时被取走；复制完成即发 `Released`（决策 4），此后服务器不再读这个缓冲。合成只读服务器自己的私有副本（决策 29），从不读客户端缓冲。复制之前客户端的改写只撕裂它自己的画面（`docs/research/kosmo-target/s-display-server.md:392`「若复制尚未开始，后果只是该客户端自己的画面撕裂，不影响其他客户端。」）。
      2. **时机**：处理 `Commit`（2 级）只把缓冲记为已提交；同一 surface 更新的提交到达时，较早的、尚未复制的那次不读即归还（决策 5），它的损伤并入较新的一次。复制在该输出的下一次锁存时做（决策 32）：锁存取每个 surface 最新的一次提交，按片把它的（合并后的）损伤从客户端缓冲复制进私有副本，复制完的缓冲随即 `Released`，然后才合成。所以一帧之中私有副本不变，同一帧内的多次提交只取最新一次（`docs/research/kosmo-target/s-display-server.md:729`「满载时宁可丢掉中间帧，只合成每个 surface 的最新提交。」）。
      3. **只经一处读取**：共享内存只在一个复制函数中读（参数为缓冲、源矩形与目标），它由传输的实现提供：进程内通道用安全 Rust 实现，主机分进程的实现在主机传输服务器一端所在的 `kosmo-server-headless` 中（决策 55），是 kosmo 中唯一读映射内存的 `unsafe` 代码，单独成模块、单独审查（`docs/research/kosmo-target/s-display-server.md:268`「这一层若需要 `unsafe`，单独成模块、单独审查，放在服务器中纯核心之外的部分，不在纯核心里。」）；krepi 上由集成入口实现。复制按字读，不形成 `&[u8]`（`docs/research/kosmo-target/s-display-server.md:433`「并发可写的字节不能变成 `&[u8]`」）。`kosmo-server`、`kosmo-compositor` 与三个纯核心都 `forbid(unsafe_code)`。这个函数是 L10 客户端传输端口服务器一端的方法 `copy_rows`（决策 47 第 4 点）。主机传输的客户端一端另有建内存对象与写自己映射的代码（决策 54 第 2 点），不读服务器的内存。
      4. **读取失败**：复制函数报告读不到（krepi 上的撤权、主机上的映射故障）时，服务器不崩溃，判该会话违规并关闭它（`docs/research/kosmo-target/s-display-server.md:393`「服务器不崩溃，只把这次读取判为该客户端违规、关闭该会话」）；违规的原因码是 L8 的 `BufferFault`（决策 9 的码 72）。传输要保证这种失败是返回值、不是信号：Linux 主机上要求缓冲带 `F_SEAL_SHRINK`；macOS 主机上要求描述符是 POSIX 共享内存对象：本机核对中，生产者仍持有映射时它的大小在第一次 `ftruncate` 之后不能再改；生产者解除映射之后能否缩小未核实（决策 54 的表，风险第 11 条）；krepi 上的做法见候选表。
      5. **对 krepi 的需求**（交 `kosmo/0.1/F04/T04` D1 的“共享缓冲上的撤权与租约（含显示栈 ADR 所选的缓冲封存方式要 krepi 提供的部分）”，`plans/kosmo-0.1.md:266`）：客户端可以把共享内存对象以只读授予服务器（权限衰减）；服务器对一个已提交缓冲的一次复制期间，客户端的撤权或死亡不使服务器收到致命故障，最多使这次复制返回失败。做法由 krepi 定；研究列了三种（`docs/research/kosmo-target/s-display-server.md:427`「提交时以移交方式把读权交给服务器、归还时交回（推荐）；服务器以 krepi 0.2 的用户故障处理做可恢复的复制，出错只判该客户端违规；内核把“正在被读的授予”延迟撤销到服务器归还为止」）。在 C6-a 下 kosmo 一侧倾向第三种：读的窗口只是一次复制，第一种每次提交都要一次带 capability 转授的 IPC，而 `docs/architecture/microkernel.md:112`「快速路径不包含 capability 转授」。这一倾向与研究的推荐不同，只作需求文档中的说明。
    - 不采纳的做法（C6-a 之内的时机）：处理 `Commit` 时（2 级）即复制、随即 `Released`。它使“已提交内容”的字面最强、`Released` 最早，但同一帧中被更新的提交取代的内容也要复制：洪泛的客户端每帧提交 P 次就有 P 次复制，复制量随损伤面积、不能作为一个有界的请求片，合成随之被挤占；研究的取向是 `docs/research/kosmo-target/s-display-server.md:729`「满载时宁可丢掉中间帧，只合成每个 surface 的最新提交。」所以“提交时复制”读作“提交之后、归还之前，在锁存时复制”（读法，见“执行与证据”）。
    - 读法：`plans/kosmo-0.1.md:323`「客户端在提交后改写缓冲不影响已提交内容（1 例）」中的“已提交内容”读作服务器复制取走的内容；用例在复制之后、客户端取走 `Released` 之前改写缓冲，合成结果不变。复制之前的改写只撕裂该客户端自己的画面，不在这 1 例中（由 `kosmo/0.1/F08/T02` 的开工记录照冻结）。`kosmo/0.1/F08/T02` 时还没有 `kosmo-server` 与传输（决策 19 的表），这 1 例以测试给出的复制函数（从测试持有的字节切片复制，安全 Rust）代替传输的 `copy_rows`，在 `kosmo-surface` 与 `kosmo-compositor` 上核对。

29. **私有副本、尺寸不符的缓冲与配额（随决策 28 的 C6-a；负责人已定（Q19 第 10 项，2026-11-16）；答复决策 6 交来的“与尺寸不同的缓冲怎样合成”）。**

    - 已定：`docs/research/kosmo-target/s-display-server.md:384`「服务器把损伤区域复制进自己的合成缓冲后立即归还客户端缓冲」；`docs/research/kosmo-target/s-display-server.md:1343`「服务端不为客户端的请求分配无界内存，客户端用自己的配额分配缓冲」；`plans/kosmo-0.1.md:323`「每个会话的缓冲数与字节数上限写入开工记录，超出被拒绝且状态不变（1 个负例）」。
    - 规则：
      1. 每个应用视图（以后每个有内容的视图）有一份私有副本，存放在 `kosmo-compositor` 中，格式恒为 `Rgba8Premul`，尺寸为该视图 `Configure` 的尺寸（决策 6；0.1 的首个策略全屏，即输出的逻辑尺寸）。它是该 surface 在合成中的内容来源；视图改尺寸（0.2 起的输出改变）时重新分配。
      2. 先复制、后转换：转换函数的源是字节切片（`docs/decisions/0045-kosmo-framework-rendering-determinism.md:361`「源描述与字节、源矩形、目标」），而共享内存不能形成 `&[u8]`（决策 28 第 3 点），所以转换不直接读客户端缓冲。客户端缓冲是 `Rgba8Premul` 时，复制函数直接把损伤的行段写进私有副本；其余格式先逐行复制进外层的行暂存区（私有内存，一行 `stride` 字节），再经 `kosmo-types` 的转换函数写入私有副本（决策 21）。`Rgb565` 的客户端缓冲经 `Rgba8Premul` 再到 `Rgb565` 的输出时，按决策 42 第 5 点的两个公式推算往返不变（只按公式推算，没有跑向量），可由 `kosmo/0.1/F08/T02` D3 的转换金样覆盖。
      3. 尺寸不符：缓冲与视图左上角对齐，超出视图的部分裁掉；视图中缓冲没有覆盖的部分保持私有副本原有的像素，视图建立时私有副本为不透明黑（`Rgba8Premul` 的 0、0、0、255）。协议不判错（决策 6）。
      4. 配额：私有副本的字节数计入该会话的缓冲字节数配额，在 `CreateAppView` 时计入（超出即 `QuotaExceeded`，配额种类为缓冲字节数，决策 9 的码 4），视图销毁时退还；计数在 `kosmo-surface`。
      5. 读法：研究的 `docs/research/kosmo-target/s-display-server.md:1367`「服务器为每个 surface 只保存元数据与损伤」与第 1 点不同：有层叠时（外壳层的切换器盖在应用上又移走），重合成需要下层的内容，而客户端缓冲已经归还。偏离只在本 ADR 写明，研究不改。

#### 执行模型（决策项 C7）

30. **单线程事件循环与四级优先（单线程、优先队列与分片合成负责人已定，B30；级数与轮的次序负责人已定（Q20 第 1 项，2026-11-16））。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:308`「显示服务器至少到 R04 用单线程事件循环加优先队列与分片合成，“合成慢时丢帧，不拖慢输入与停止”由显示栈 ADR 定」；研究 `docs/research/kosmo-target/k-input-focus.md:474`「输入路由与全局键在最高的普通优先级，合成慢时丢帧，不推迟路由」，`docs/research/kosmo-target/k-input-focus.md:568`「停止键的处理在服务器的控制优先级中执行，为其预留队列容量；单线程时靠优先队列与分片合成保证短按的即时反馈（B30）。」，`docs/research/kosmo-target/k-input-focus.md:356`「重复与长按的计时在输入的优先级中处理，合成慢时丢帧、不推迟输入」；krepi 的控制端点 `docs/architecture/microkernel.md:69`「控制端点有预留消息/对象和 CPU 预算，不排在普通输出洪泛之后」；决策项清单 `progress/data/kosmo-0.1/f00-t03-decisions.tsv:14`「待 ADR 写定（不比较）：优先级的级数、分片的粒度、帧预算的注入方式」。
    - 规则：
      1. 服务器一个线程、一个事件循环，全部模块（含窗口策略模块与合成）都在这个线程上运行，不起线程。
      2. 四级，数小的先：
         - **0 控制**：停止键与其他保留键的服务器一段（决策 20），停止请求的发出与它的回报（发往对象归决策 45，kosmo 一侧的 supervisor 停止请求端口归 L10，决策 46）；
         - **1 输入**：其余输入记录经键位表、多层键到焦点核心并放进客户端的事件队列；重复与长按的定时；设备端口的显示事件（完成、缓冲释放、epoch 一类，归 L10，决策 34）；
         - **2 请求**：客户端的请求帧与调用（决策 12），窗口策略的调用（决策 26），外壳扩展的请求；
         - **3 合成**：锁存、复制（决策 28）、合成片与设备提交（决策 32）。
      3. **轮**：每轮依次做：(a) 0、1 级取尽当时已到的全部工作（各输入设备端口的队列有界，IF-24；多个端口之间的取法归 L10，决策 35 第 7 点）；(b) 2 级按会话轮转（决策 31）；(c) 3 级做一片。(b) 中每做完一片就查 0、1 级的来源，有新工作即先按 (a) 做完，再从中断处继续 (b)；(c) 之后本轮结束，下一轮从 (a) 开始。所以新到的输入至多等一片，2 级的请求至多等 3 级的一片，3 级每轮至少前进一片，每一轮都轮到全部会话（决策 31 第 3 点的推论以此为前提）。没有可做的工作时，以最近的定时（重复、长按、帧截止）为截止，等任一来源（各端口不阻塞，等待只在根 trait 的 `wait` 一处，决策 33 第 3 点）。
      4. **控制不排队**：一条输入记录命中停止键时，它的服务器一段在读到它的那一步执行、请求随即发出，不等同一批的其余记录路由完；服务器发往 supervisor 端口的请求有预留容量。记录按到达次序处理，不跨记录重排（重排会改变键状态的次序）。
      5. **不阻塞**：服务器从不同步等待客户端（决策 12 第 5 点）；对 supervisor 端口与设备端口的调用不阻塞事件循环，回报作为 0、1 级的事件到达。
    - 理由：0 级与 1 级分开，使停止的请求不排在键位表、多层键与客户端事件的处理之后，合 K05 的“控制优先级”；2 级在 3 级之前且每会话有界，3 级每轮只做一片，客户端的调用不必等一整帧做完才轮到，合成也不会被请求或输入挤到不前进。不采纳的做法：0、1 级有新工作即结束本轮、下一轮重新开始。它使被打断的轮轮不到排在后面的会话，决策 31 第 3 点的轮数推论不成立；输入频繁时 3 级可能一直轮不到。

31. **分片、轮转与帧预算（负责人已定（Q20 第 2、3 项，2026-11-16））。**

    - 已定：`docs/research/kosmo-target/s-display-server.md:267`「服务器从不同步等待客户端；对每个客户端每帧的处理量有上限并按客户端轮转（S17）。」；`docs/research/kosmo-target/s-display-server.md:734`「单线程执行模型下，帧调度是事件循环中的一个定时源，优先级低于输入；合成按片进行，片间检查输入队列（B30）。」；下游 `plans/kosmo-0.1.md:323`「合成超出注入的帧预算时按显示栈 ADR 的规则丢帧，同一时段内输入路由的处理次数不变（1 例）」，`plans/kosmo-0.1.md:324`「开工记录冻结的洪泛场景（客户端甲每帧提交 P 次）中，客户端乙的输入在写定的循环数内处理（1 例，B30）」；决策 12 第 10 点把每轮每个会话处理的请求帧数与会话间的轮转交执行模型。
    - 规则：
      1. **片**：2 级的一片是一个请求帧（含它引起的窗口策略调用）；3 级的一片是锁存之后的复制（决策 28 第 2 点）或合成中至多 `SLICE_PX` 个像素，复制与合成同一粒度，都按损伤矩形、矩形内自上而下的行段切分，次序固定（先复制、后合成）。0.1 的常数 `SLICE_PX = 16384`（800 × 480 的整帧约 24 片）。
      2. **轮转**：2 级每轮从上一轮之后的下一个会话开始（按会话键的次序），每个会话至多 `REQ_PER_ROUND = 8` 片；一个会话的请求按它发出的次序处理（决策 12 第 3 点）。由 0、1 级的事件（如持有者消失）引起的窗口策略调用在该事件的处理中做，工作同样有界。
      3. **推论（洪泛）**：客户端甲不论提交多少，客户端乙的输入在到达之后的下一个检查点（至多一片之后，决策 30 第 3 点）于 1 级中路由；乙在队列中的 q 个请求帧在 ⌈q / 8⌉ 轮内处理；甲多出的提交留在甲自己的请求队列中，满时甲得到 `QueueFull`（决策 12 第 7 点）。`kosmo/0.1/F08/T03` D4 的“写定的循环数”按这一推论写入它的开工记录。
      4. **帧预算**：每个输出一个预算 T（纳秒），取自该输出的刷新间隔，由设备端口的输出描述给出（T 为 10¹² ÷ 刷新率（毫赫）四舍五入到整纳秒，决策 34 第 2 点）：设备上是设备服务报告的模式（QEMU 上是设备服务以计时器生成的 vblank 的间隔，`docs/decisions/0049-krepi-display-input-connections.md:44`「显示设备服务按模式的刷新率用计时器生成 vblank 事件」）；无头与嵌套后端是启动配置给出的模拟输出的模式，缺省 60 000 mHz，即 16,666,667 ns，测试注入（决策 48 第 2 点）。嵌套后端不取主机窗口的刷新间隔：`docs/research/kosmo-target/i-platform-integration.md:325`「主机的垂直同步不代表设备；帧节奏取 I06 的设备模型。」
      5. **时钟**：服务器只读一个单调时钟，与重复、长按的计时同一来源（`MonoTime`）；时钟经注入，真实时钟由后端 crate 构造（L5：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:158`「真实时钟只在边界 crate 中构造」）；每轮开始时与每片之后各读一次。无头测试用虚拟时钟，只由测试驱动方推进；另可注入“每片耗时”，使合成在虚拟时间中变慢：`kosmo/0.1/F08/T02` D4 由测试驱动方注入（决策 32 第 5 点），`kosmo/0.1/F08/T03` 起由无头后端注入。
      6. 0.1 的常数（`SLICE_PX`、`REQ_PER_ROUND`、默认 T）都没有测量依据，由 `kosmo/0.1/F08/T02`、`kosmo/0.1/F08/T03` 的开工记录照冻结；在 Pi 5 上测过之后调整数值不改规则（目标全集 0.4 的 S07）。

32. **丢帧：合成慢时丢帧，不拖慢输入与停止（B30 交本 ADR 定；负责人已定（Q20 第 4、5 项，2026-11-16））。**

    - 已定：B30（`docs/decisions/0033-kosmo-long-term-plan.md:308`）；研究的执行模型 `docs/research/kosmo-target/s-display-server.md:266`「合成按片进行，每片之间检查输入队列；合成超出帧预算时丢帧（只合成每个 surface 的最新提交），同一时段输入路由的处理次数不变。」；研究的用例 `docs/research/kosmo-target/s-display-server.md:614`「合成一帧超出注入的帧预算时丢掉这一帧，同一时段内输入路由与停止键的处理次数不变，未推送的损伤并入下一帧」；即时反馈 `docs/research/kosmo-target/k-input-focus.md:569`「即时反馈不等 supervisor 的回执；反馈由服务器以预渲染位图画在可信区，不经应用与外壳。」
    - 规则：
      1. **至多一帧**：每个输出同一时刻至多一帧在做、至多一次未完成的设备提交。
      2. **锁存**：一个输出有待合成的损伤、没有在做的帧、上一次设备提交已完成时，3 级为它开始一帧：取每个 surface 最新的一次已提交缓冲（决策 28 第 2 点）；这一帧的损伤是自上一帧以来各 surface 的损伤、视图树的改变与受信内容的改变之并；记下锁存时刻 L，截止为 L + T。
      3. **做完再提交**：一帧的复制与合成按片做完（最后一片）即作为一次设备提交交出（只交更新区域，`docs/research/kosmo-target/s-display-server.md:642`「设备一侧只收到更新区域列表」）。过了截止仍未做完的帧不放弃，继续按片做完再交；其间错过的截止就是丢掉的帧。
      4. **不排队、只取最新**：锁存之后到达的提交不并入在做的帧，留到下一次锁存；下一次锁存时每个 surface 只取最新的一次，较早的不读即归还、损伤并入（决策 28 第 2 点）。所以合成慢时，单位时间里的帧数下降，客户端的 `Released` 随之推迟（单缓冲的客户端随之降帧率），服务器不积压。
      5. **输入与停止不受影响**：0、1 级每轮先做、取尽（决策 30），片的工作有上限，合成从不等待，帧不排队；所以同一时段内 0、1 级处理的记录数与路由次数只取决于到达的记录，不取决于合成的快慢。前提是输入设备端口的队列不溢出；溢出由设备服务以丢失标记报告（E1 的 `Dropped`），不由合成引起。停止键的请求在 0 级发出，与在做的帧无关。可核对的形式（供 `kosmo/0.1/F08/T02` D4 的 1 例）：注入的每片耗时使一帧超过 T 时，同一时段内交出的帧数少于经过的截止数，而 0、1 级处理的记录数与路由次数和不注入时相同。`kosmo/0.1/F08/T02` 时还没有服务器的循环（`kosmo-server` 由 `kosmo/0.1/F08/T03` 建，决策 19 的表），这 1 例由测试驱动方代替循环：每轮先把当轮到达的输入记录经 `kosmo-focus` 路由，再让合成做一片，虚拟时钟按注入的每片耗时前进。为此第 1–4 点的帧状态（至多一帧、锁存、截止、做完再交、只取最新）放在 `kosmo-compositor` 中，由调用方给出时刻与复制函数，不依赖 `kosmo-server`；`kosmo/0.1/F08/T03` 的循环调用同一份，循环本身由它 D4 的公平与洪泛用例核对（读法，由 `kosmo/0.1/F08/T02` 的开工记录照冻结）。不采纳的读法：这 1 例改由 `kosmo/0.1/F08/T03` 的循环核对。它更直接，但把判据从一个任务移到另一个任务，是判据的改动（TS-06）。
      6. **受信区不等应用的帧**（0.2 起有受信内容）：保留区与其余各层不相交（决策 27），它的更新不等在做的帧：在没有未完成设备提交的下一时刻，受信呈现模块写保留区并单独提交这块区域；在做的帧随后照常交出（它的更新区域不含保留区）。停止的即时反馈因此不随合成变慢。
    - 不采纳的做法：超过截止即放弃这一帧，损伤并入下一帧重做（研究用例 `docs/research/kosmo-target/s-display-server.md:614` 的字面）。它让下一帧用上更新的内容，但已做的片作废；客户端持续提交、而一帧的合成又总超过 T 时，每一帧都被放弃，画面永远不更新（活锁）。本 ADR 把研究的“丢掉这一帧”读作“这一截止不出新帧”，“未推送的损伤并入下一帧”由第 4 点承担。
    - 以后：krepi 有线程化运行时之后，输入路由与合成可以分成两个执行上下文（`docs/research/kosmo-target/s-display-server.md:266`「以后有线程运行时，输入路由（控制类、保证型预算）与合成（GUI 类、可降为尽力服务）分成两个执行上下文。」）；B30 写明其前提（`docs/decisions/0033-kosmo-long-term-plan.md:308`「若服务器在 krepi 0.3 的满载验收之前要两个执行上下文」），见复核条件第 8 条。

### D3 已定分界的落实（L10、L12）

#### 端口的结构（决策项 Q1、Q2、Q9、Q10 的共同部分）

33. **两层、落点、不阻塞与唯一的等待（两层已定：B25（推荐默认）与 ADR-0033 决策 31 的 L10 一行（设计定，随该 ADR 批准）；落点与不阻塞为规则推出；根 trait 负责人已定（Q22 第 1 项，2026-11-16））。**

    - 已定：
      - 两层：`docs/decisions/0033-kosmo-long-term-plan.md:266`「kosmo 定义、krepi 集成入口实现的设备端口 trait 与 krepi 规定的设备服务 IPC 接口（IF-24）分为两层」，同行「supervisor 停止请求端口（kosmo 一侧的 trait；supervisor 控制端点的 IPC 接口与受限 capability 由 krepi 规定，与设备端口和 IF-24 一样分两层）」。
      - 方向（B25）：`docs/decisions/0033-kosmo-long-term-plan.md:73`「kosmo 定义设备端口、客户端传输端口、作业与文档后端的端口和一致性测试」，同行「kosmo 不依赖 krepi 的 crate」。
      - 等级：`docs/decisions/0033-kosmo-long-term-plan.md:184`「设备一侧：kosmo 的设备端口为 A1 加一致性测试与模糊测试」；组件表 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:192`「| 26 | 会话与设备端口 | `kosmo-server` | 端口 | A1（入站消息含模糊测试） | F08/T03 |」。
      - 研究的落点：`docs/research/kosmo-target/i-platform-integration.md:668`「**设备端口 trait**（`kosmo-server` 中，kosmo 定义）」。
      - 单线程（B30）：`docs/decisions/0033-kosmo-long-term-plan.md:308`「显示服务器至少到 R04 用单线程事件循环加优先队列与分片合成」；决策 30 第 3 点要端口提供不阻塞的查询与带截止的等待，并要求“等任一来源”。
      - 方向规则：`kosmo@760285d:docs/architecture.md:751`「- `display/` depends on no other product workspace.」，`kosmo@760285d:docs/architecture.md:752`「- `framework/` depends on `display/` only through its export crates.」，`kosmo@760285d:docs/architecture.md:754`「facade `kosmo-sdk` and the client library, and on no crate of `display/`.」；`xtask/` 不用 path 依赖（`kosmo@760285d:docs/architecture.md:745`「workspaces and without path dependencies.」）。
    - 规则：
      1. **两层。** kosmo 一侧是 Rust trait 与普通值，签名中不出现 krepi、IPC 或主机的类型；IF-24 与 supervisor 控制端点的 IPC 由 krepi 规定、在 krepi 中版本化；两层之间的胶水在 krepi 的集成入口。trait 只在 L10 的改动程序下改，IF-24 改版由集成入口适配（`docs/research/kosmo-target/i-platform-integration.md:753`「两层分开：trait 与 IF-24 各有版本；IF-24 改版时由集成入口适配，trait 只在 kosmo 的锁定面改动时变。」）。
      2. **落点。** 设备端口（显示、输入）、会话传输（客户端传输端口的服务器一端，决策 47）与 supervisor 停止请求端口的 trait 都在 `kosmo-server`（`display/` D3）的端口模块；客户端传输端口的客户端一端在 `kosmo-client`（`framework/` F0，决策 47）。端口自己的值类型（实例与输出的标识、设备服务的 epoch、事件与错误、对端身份）定义在同一模块，不加进 `kosmo-types`；端口只引用 `kosmo-types` 已有的 `InputRecord`、`HidUsage`、`MonoTime`、`PixelFormat` 一类类型，不改 L4、L7。
      3. **根 trait（暂名 `ServerHost`）。** 服务器对一个根 trait 泛型。它以关联类型与访问方法给出全部显示设备实例（决策 34）、全部输入设备实例（决策 35）、会话传输（决策 47）与停止请求端口（决策 46），另有两个方法：`now(&self) -> MonoTime`（服务器的单调时钟读数，决策 31 每轮开始与每片之后读它）与 `wait(&mut self, deadline: Option<MonoTime>) -> ServerWaitEnd`（`Ready`、`Deadline`、`Idle`；暂名与平台接口 P2 及客户端一端的 `WaitEnd` 分开，那里的变体是 `Events`、`Deadline`、`Idle`，决策 47 第 3 点）。各端口的方法都不阻塞；`wait` 是服务器唯一会阻塞的调用，任一来源（设备事件、输入记录、会话的帧与连接、停止回报）有工作即返回 `Ready`。无头后端从不阻塞：没有工作时按截止是否已到返回 `Deadline` 或 `Idle`，时钟只由测试驱动方推进（同 ADR-0045 决策 28 的无头后端）。实现方：无头后端 `kosmo-server-headless`、嵌套后端 `kosmo-server-host`（窗口事件与主机传输经唤醒句柄合进一次等待，决策 51 第 3 点、决策 54 第 6 点）、以后 krepi 的集成入口（krepi 上怎样以一次等待覆盖多个端点归 krepi）。
      4. **时钟域。** 输入记录的 `time`、设备事件的时间与 `now()` 同一单调时钟域（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:153`「一个输入路径一个单调时钟域」）；IRQ 时间戳到这一时钟域的换算由端口的实现做（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:373`「设备端口交出 `InputRecord`、换算 IRQ 时间戳，提供丢失之后重同步用的状态查询」）。
      5. **实例集合。** 显示与输入实例在根的值构造时给定，0.1 中不增加；实例的 epoch 改变与消失见决策 35 第 6 点、决策 37，热插拔以后以兼容修订加入。
      6. **不碰外部内存。** `kosmo-server` 写 `forbid(unsafe_code)`（决策 28 第 3 点）；读写外部内存（扫描缓冲、客户端缓冲）只经端口的方法（决策 34 第 3 点、决策 47 第 4 点），实现这些方法所需的 `unsafe` 在后端 crate 或 krepi 的集成入口。
      7. **入站的值都校验。** 端口交来的句柄、标识、计数与数组长度由服务器按本节的上限校验，未知的句柄与越界的值按端口错误处理、不 panic；这是 `kosmo/0.1/F08/T03` D3 对设备事件序列做模糊测试的对象。
      8. **方法与事件的条数**（供 `kosmo/0.1/F04/T03` D2 的“端口操作与事件的条数”）：根 2 个方法（另有取各端口的访问方法）；显示一侧 6 个操作、5 种事件（决策 34）；输入一侧 4 个操作、2 种事件（决策 35）。客户端传输与停止请求端口另计（决策 46、47）。
    - 理由：单线程的服务器不能分别阻塞在几个端口上。一个根、一次等待，与框架一侧一个后端一个根值、只经平台接口 P2 的一个 `wait` 等待的做法一致（`docs/decisions/0045-kosmo-framework-rendering-determinism.md:197`「根 trait 以其余端口为父 trait」）；这里不用父 trait，因为显示与输入各有多个实例，改以关联类型与访问方法给出。不采纳的做法：每个端口各带一个带截止的等待。它让服务器在等一个端口时看不到其他来源，与决策 30 的“等任一来源”不合。

#### 设备端口（决策项 Q1–Q5）

34. **显示设备端口（分界负责人已定，A5 (a)；ADR-0049 决策 1–4 写定的部分负责人已定、不标暂定；操作、事件与错误的形状负责人已定（Q22 第 2 项，2026-11-16）；其余暂定，决策 57）。**

    - 已定：
      - 分界：`docs/decisions/0033-kosmo-long-term-plan.md:169`「krepi 的显示驱动以“显示设备服务”提供输出枚举、扫描缓冲的分配、原子提交、完成与 vblank 事件」，同行「kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者。」；`docs/decisions/0033-kosmo-long-term-plan.md:170`「扫描缓冲由显示设备服务分配并授给持有者。」
      - 任务行：`plans/kosmo-0.1.md:209`「设备端口 trait 的形状按显示设备服务（输出枚举、扫描缓冲由设备服务分配、原子提交、完成、vblank 与缓冲释放事件、面板电源、epoch）」。
      - ADR-0049：`docs/decisions/0049-krepi-display-input-connections.md:47`「显示按显示引擎分进程，各运行一个显示设备服务」，同行「两路 HDMI 共页，所以不按输出分。」；`docs/decisions/0049-krepi-display-input-connections.md:52`「每个输出扫描一个平面」；`docs/decisions/0049-krepi-display-input-connections.md:57`「显示设备服务的输出枚举写明各输出的扫描硬件能做的变换：HVS 为 0°、180° 与镜像，RP1 DSI 没有。」；`docs/decisions/0049-krepi-display-input-connections.md:44`「QEMU 设备没有硬件 vblank，显示设备服务按模式的刷新率用计时器生成 vblank 事件。」
      - 格式集合属 L7：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:358`「`PixelFormat` 恰有 `Rgba8Premul`、`Xrgb8888`、`Rgb565`、`Argb8888Premul`」。
      - IF-24 中仍由 krepi 定的：`docs/architecture/interfaces.md:34`「其余（扫描缓冲的映射、更新区域、面板电源、热插拔与 epoch、LED、完成事件的时间来源）是 ui 的需求（kosmo 对 krepi 的需求 v1），由 system 定」。
    - 规则（trait 暂名 `DisplayDevice`，一个值是一个显示设备服务实例）：
      1. **实例与输出。** 一个实例对应一个显示设备服务，有自己的 epoch（`DeviceEpoch`，`u64` 新类型，只比较相等），含 1 至 `MAX_OUTPUTS` 个输出（0.1 取 4）。BCM2712 上一个实例带两路 HDMI 输出，每个 RP1 DSI、QEMU 的 virtio-gpu 各一个实例（ADR-0049 决策 2 写定的部分）。
      2. **输出枚举 `info()`。** 实例的 epoch、能力位（决策 36 的可缺项：有无 `Vblank`、有无 `Released`、每输出可分配的扫描缓冲数 `max_scanouts`、有无面板电源），以及每个输出的标识、当前模式（宽、高、以毫赫计的刷新率；决策 31 第 4 点的帧预算 T 取 10¹² ÷ 刷新率（毫赫）四舍五入到整纳秒，60 000 mHz 时为 16,666,667 ns，与该点的缺省相同）、可扫描的格式（L7 四种的子集）与扫描硬件能做的变换（平面上 8 种对称变换的子集，恒含恒等；ADR-0049 的“镜像”指哪一轴由 IF-24 写，交需求 v1，见“执行与证据”）。v0 只有当前模式，没有模式列表与模式切换（决策 38）。
      3. **扫描缓冲。** `alloc_scanout(output, format) -> Result<Scanout, DeviceError>`：尺寸取当前模式，返回句柄与步长；缓冲由设备服务分配（已定），服务器不提供页。服务器不映射扫描缓冲：`write_scanout(scanout, rect, src, src_stride) -> Result<(), DeviceError>` 把服务器私有的、已转成扫描格式的合成结果按矩形复制进扫描缓冲；扫描缓冲的映射是 IF-24 中由 krepi 定的细节，藏在这个方法之后。
      4. **原子提交。** `commit(output, scanout, damage) -> Result<CommitId, DeviceError>`：`damage` 是更新区域列表，至多 `MAX_COMMIT_RECTS` 个（0.1 取 16，与 L8 的 `MAX_DAMAGE` 同值），更多时服务器先合并；同一输出同一时刻至多一个未完成的提交，再提交返回 `Busy`（背压，不是错误）。提交以输出为单位原子生效：这次提交的扫描缓冲与更新区域在 `Completed` 时一起生效；提交的是另一个扫描缓冲时，`Completed` 之前设备不显示这次提交的任何部分。只有一个扫描缓冲时（决策 36 第 9 条），`write_scanout` 写的就是正在扫描的缓冲，写入可能在提交之前已被扫描到，端口不保证这一情形不撕裂。跨输出的原子提交不在 v0。提交没有平面参数：每个输出一个平面（ADR-0049 决策 3）。
      5. **面板电源。** `set_power(output, PanelPower)`（开、待机、关）；实例不提供时返回 `Unsupported`（决策 36）。0.1 只有一致性套件调用它；亮度与熄屏的策略在目标全集 0.5 的 S10。
      6. **事件。** `take_events(out) -> usize`，不阻塞、每次至多 `out` 的长度条：`Completed { commit, time }`、`Vblank { output, time }`、`Released { scanout }`、`HolderLost`、`EpochChanged { epoch }`；枚举与各变体标 `#[non_exhaustive]`，热插拔、时间来源与以后的模式事件以兼容修订加入。`time` 在决策 33 第 4 点的时钟域。完成事件是否标明时间来源由 IF-24 定，v0 不带这一字段（没有 0.1 的消费者；呈现反馈在目标全集 0.2 的 S09）。QEMU 上由计时器生成的 vblank 与硬件 vblank 在端口中是同一种事件。
      7. **错误。** `DeviceError`（`#[non_exhaustive]`）：`Busy`、`Unsupported`、`NotHolder`（决策 37）、`StaleHandle`（旧 epoch 的句柄）、`InvalidArgument`、`Exhausted`（扫描缓冲数超过 `max_scanouts`）、`Failed`。
      8. **旋转。** 服务器选定的方向不在该输出的变换集合中时，由服务器在软件合成时旋转（ADR-0049 决策 4，决策 38）；v0 没有请求硬件变换的操作。
    - 不采纳的做法：照研究草图让分配“授予映射权”、服务器直接合成进扫描缓冲（`docs/research/kosmo-target/i-platform-integration.md:683`「分配可扫描、可 DMA 的缓冲，授予映射权，返回句柄与步长」）。它省一次按损伤的复制，但 `kosmo-server` 要读写外部内存、出现 `unsafe` 或映射的抽象，与决策 28 第 3 点的“只经一处”不合；以后要零拷贝时以兼容修订加映射方法。

35. **输入设备端口（分界负责人已定，A5 (a)；ADR-0049 决策 2 写定的部分负责人已定、不标暂定；逐实例的队列与其余形状负责人已定（Q22 第 3 项，2026-11-16）；其余暂定，决策 57）。**

    - 已定：
      - 分界：`docs/decisions/0033-kosmo-long-term-plan.md:169`「输入驱动以“输入设备服务”提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述」。
      - L4：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:148`「丢失之后由服务器经设备状态查询重同步；设备描述与状态查询属 L10。」；交来的对齐项 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:381`「设备端口若在 0.1 就把多个输入设备合进一个队列，E1 记录要加设备标识，经 L4 的改动程序加入（决策 19 不设该字段）。」
      - ADR-0049：`docs/decisions/0049-krepi-display-input-connections.md:48`「每个 USB HID 设备（USB 接口）一个类驱动进程，经 IPC 取报告，运行该设备的输入设备服务」；`docs/decisions/0049-krepi-display-input-connections.md:49`「后者运行自己的输入设备服务」（GPIO 按键驱动）。
      - IF-24：`docs/architecture/interfaces.md:34`「配置中登记保留停止键」。
      - 决策 20 第 1 点：保留键的物理码在设备上取自输入设备服务的配置，端口一侧见本条第 3 点。
    - 规则（trait 暂名 `InputDevice`，一个值是一个输入设备服务实例）：
      1. **逐实例各一个队列。** 每个输入设备服务是一个实例，有自己的 epoch、描述、记录队列与状态查询；端口不把多个实例合成一个队列。所以 E1 记录不加设备标识，L4 不变（答复 ADR-0043 对齐第 3 项）；实例由服务器按端口的值区分。
      2. **记录。** `take_records(out) -> usize`，不阻塞，按到达次序交出 `InputRecord`（L4），每次至多 `out` 的长度条，一包可以跨两次调用；`time` 已按决策 33 第 4 点换算。
      3. **描述 `info()`。** epoch；类别（`Keyboard`，或只有按键的 `Buttons`，如 GPIO 按键驱动）；布局提示（选键位表用，决策 39 第 5 点；两族产品键盘同码时靠它区分，`progress/history/kosmo/2026-11-11-kyto-two-families.md:47`「设备描述要能区分两族；设备描述属 IF-24，由 krepi 定。」）；该实例配置中登记的保留键（用法码与种类，0.1 只有停止键）。座位的保留键表是各实例所登记用法码的并集，按用法码识别（决策 20 第 1 点）。去抖方式与 LED 不在 v0（没有 0.1 的消费者）。
      4. **状态查询。** `query_state(out) -> Result<(), DeviceError>`：交出该实例当前按下的用法码集合，至多 `MAX_PRESSED` 个（0.1 取 32）。
      5. **丢失之后。** 读到 `Dropped` 时，服务器丢弃该实例到下一个 `PacketEnd` 为止的记录，再查询状态，对“服务器认为按下、实例报告已释放”的键合成释放（`synthetic`）；不为“实例报告按下、服务器没见过按下”的键补发按下，也不因查询结果补发停止键的请求（决策 44）。依据研究 `docs/research/kosmo-target/k-input-focus.md:89`「对“服务器认为按下、设备报告已释放”的键合成释放，避免“粘住的键”」。
      6. **实例换 epoch 或消失。** 事件 `take_events(out)`：`EpochChanged { epoch }` 与 `Removed`（`#[non_exhaustive]`）。两者都使服务器对该实例按下的键合成释放、清空它的按下集合与未成包的记录，旧 epoch 的记录一律丢弃；该实例上按住的层键视为释放（决策 40 第 5 点）。实例的增加（热插拔）不在 v0，IF-24 的热插拔由 krepi 定，以后以兼容修订加入。
      7. **多实例的取用次序**（答复决策 30 第 3 点交来的“多个端口之间的取法”）：每轮先取描述中登记了保留键的实例，再按构造时的次序取其余；每个实例取到当时已到的末尾。包不交错：一个实例的一包在它的 `PacketEnd` 到达之前不交给键位表，其他实例的整包可以先处理（研究 `docs/research/kosmo-target/k-input-focus.md:162`「没有包结束标记的记录不交给键位表」）；命中保留键的记录仍在读到时处理（决策 30 第 4 点）。
      8. **座位。** 0.1 一个座位，全部 `Keyboard` 与 `Buttons` 实例都属于它（与决策 7 一致）。同一用法码在几个实例上同时按下时，只交出第一次按下，最后一次释放时交出释放（决策 39 第 4 点）。
    - 理由：每个 HID 设备一个服务已由 ADR-0049 写定，逐实例取用只是照实例的数目给端口；0.1 没有一个需要设备标识的消费者。不采纳的做法：端口把全部实例合成一个队列、E1 经 L4 的改动程序加设备标识。它让服务器只取一处，但要改 L4、要 krepi 一侧合并多个服务的事件，丢失标记与重同步仍要按设备拆开。

36. **krepi 0.2 最小帧缓冲子集的剖面与退化行为（子集负责人已定，A5 (a)；剖面与退化行为负责人已定（Q22 第 4 项，2026-11-16）；暂定，决策 57）。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:171`「krepi 0.2 先实现其中的最小帧缓冲子集：单平面、固定模式、更新区域列表、完成通知、单一持有者。」；任务行 `plans/kosmo-0.1.md:209`「krepi 0.2 最小帧缓冲子集的剖面（可缺的操作与事件、缺时服务器的退化行为）」；下游 `plans/kosmo-0.1.md:324`「无头后端按显示栈 ADR 的子集剖面配置时，标为子集的条目通过、其余按写定的退化行为（各 1 例）」；登记 `plans/kosmo-0.1.md:265`「端口操作与事件的条数、最小帧缓冲子集剖面的条数」。
    - 规则：剖面写决策 34 的每个操作与事件在子集中是“必有”还是“可缺”。可缺的由实例的能力位报告，服务器据能力位选退化行为，不靠“等不到事件”推断。共 11 条：

      | # | 条目 | 子集中 | 缺时服务器的行为 |
      | --- | --- | --- | --- |
      | 1 | 输出枚举（当前模式、格式、变换、能力位） | 必有 | — |
      | 2 | 扫描缓冲的分配（每输出至少 1 个） | 必有 | — |
      | 3 | `write_scanout` | 必有 | — |
      | 4 | 带更新区域列表的提交 | 必有 | — |
      | 5 | `Completed` | 必有 | — |
      | 6 | `HolderLost` 与 `EpochChanged`（子集中只因设备服务重启出现） | 必有 | — |
      | 7 | `Vblank` | 可缺 | 帧的截止按当前模式的刷新率由服务器计时得出（决策 31 的帧预算），不等 vblank；上一次提交 `Completed` 之后即可提交下一帧 |
      | 8 | `Released` | 可缺 | 一个输出上某次提交的 `Completed` 视为它之前那次提交所用扫描缓冲的释放；只有一个扫描缓冲时，`Completed` 之后即可再写 |
      | 9 | 每个输出第 2 个扫描缓冲 | 可缺 | 单缓冲：只在没有未完成的提交时把损伤写进扫描缓冲、再提交；不保证不撕裂 |
      | 10 | 面板电源 | 可缺 | 不调用 `set_power`，面板一直开着 |
      | 11 | 恒等之外的硬件变换 | 可缺 | 方向全由软件合成（决策 38）；0.1 的方向恒为恒等 |

      - 单一持有者：子集中没有第二持有者；交接（决策 37）按完整设备服务写，由无头后端的“交接”配置另行核对（`plans/kosmo-0.1.md:324`「另加最小恢复客户端接管扫描输出（epoch 变化）1 例」）。
      - 固定模式与单平面：v0 的端口本来只有当前模式、每输出一个平面（决策 34、38），不列为剖面条目。
      - 无头后端的子集配置：第 7–11 条全缺，第 1–6 条照常；`kosmo/0.1/F08/T03` D3 对第 7–11 条各 1 例退化行为。
      - 必有的依据：第 1–5 条是已定五项（更新区域列表、完成通知）与服务器能提交的前提。第 6 条不在已定五项之中，列为必有是因为设备服务换实例后旧句柄不能再用（`docs/architecture/microkernel.md:152`「服务实例使用新 epoch 和新端点；旧句柄、回复和队列不能自动指向新实例。」），服务器要据此重新分配扫描缓冲；研究的草案也把它列入子集（`docs/research/kosmo-target/i-platform-integration.md:690`「`epoch_changed` 是」）。这一条是对 krepi 0.2 的需求，交 `kosmo/0.1/F04/T04`（见“执行与证据”）。
    - 不采纳的做法：照研究草图把面板电源与 `Released` 列为子集必有（`docs/research/kosmo-target/i-platform-integration.md:687`「| `set_power(output, on/standby/off)` | 面板电源 | 是 |」，`docs/research/kosmo-target/i-platform-integration.md:689`「| 事件 `released(buffer)` | 缓冲不再被设备读取 | 是 |」）。已定的子集只列五项，把它们定为必有就是给 krepi 0.2 加义务，而两者缺时服务器一侧都有退化行为（第 8、10 条，第 6 条没有）；本 ADR 列为可缺并写退化行为，研究不改。

37. **持有者交接与服务器不在时（分界负责人已定，A5 (a) 与子项“服务器不在时的显示”；ADR-0049 决策 4 推出的一点负责人已定；交接时服务器的行为负责人已定（Q22 第 5 项，2026-11-16）；暂定，决策 57）。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:172`「服务器不在时，显示设备服务保留最后一帧（R04 即如此）」，同行「只显示预渲染位图与状态码，不接输入、不做排版」；`docs/decisions/0049-krepi-display-input-connections.md:57`「最小恢复客户端不经 kosmo 合成，其预渲染位图须按面板的原生方向准备」；交接的设备服务一侧由 krepi 规定，`docs/proposals/kosmo-display-stack.md:95`「两个持有者之间怎样交接（主持有者缺席的判定、恢复客户端何时显示、kosmo 服务器重启后怎样取回）未定：显示设备服务一侧由 krepi 规定」；研究 `docs/research/kosmo-target/s-display-server.md:1136`「设备服务换 epoch（驱动重启，或恢复客户端接管扫描输出后交回）：服务器重新导入扫描缓冲并整帧重画。」；重连不在 0.1，`docs/research/kosmo-target/s-display-server.md:1162`「**0.2：协议、客户端库与杀进程测试。**」。
    - 规则：
      1. **服务器不在时。** 最后一帧由显示设备服务保留，服务器为此不做事：退出时不清屏、不撤销最后一次提交。无头后端在服务器停止后保留最后提交的帧，供测试读回。
      2. **失去持有（`HolderLost`）。** 第二持有者接管扫描输出，或设备服务不再为这个服务器服务。此后该实例的扫描缓冲与提交句柄都作废：未完成的提交当作已结束、不再等它的 `Completed`；服务器不再写扫描缓冲、不再提交，也不为这些输出合成（合成从不等待，决策 32）。客户端、输入与停止键的服务器一段不受影响：恢复客户端不接输入，输入设备服务的持有者仍是服务器。失去持有期间若仍调用写或提交，返回 `NotHolder`，服务器不重试。
      3. **重新持有（`EpochChanged { epoch }`）。** 设备服务以新 epoch 交回扫描输出（或重启后再交给服务器）。旧 epoch 的句柄一律作废，`EpochChanged` 之后端口不再交出旧 epoch 的事件（对端口实现的要求）；服务器重新读 `info()`、重新分配扫描缓冲，对每个输出整帧合成，以整个输出为更新区域提交一次。服务器不假定交回时屏幕上的内容。输出的尺寸或格式变了时按新的枚举配置；0.1 是固定模式，无头后端不模拟这种情形。
      4. **两个 epoch。** 设备服务的 epoch 与服务器的 epoch（决策 23）是两个量：交接不改服务器的 epoch 与焦点代次，v0 也没有发给客户端的消息（答复决策 23 第 3 点）。
      5. **不同时写。** 服务器只在持有期间写与提交（第 2、3 点）；谁持有、何时交回由 krepi 规定（IF-24）。kosmo 不实现、不调用最小恢复客户端，也不为它准备位图（它的位图按面板原生方向准备，ADR-0049 决策 4）。
      6. 输入设备服务的持有者在交接中不变；服务器重启与客户端重连在目标全集 0.2、0.4 的 S14。
    - 理由：研究的风险 `docs/research/kosmo-target/i-platform-integration.md:778`「交接规则写不清时，两个持有者可能同时写扫描输出。」。把“失去”与“交回”分成两个事件、服务器在两者之间不写，是 kosmo 一侧能保证的部分。不采纳的做法：只有一个 `EpochChanged`，交回之前服务器照常提交、由设备服务拒绝。它少一种事件，但失去持有期间的每次提交都被拒，服务器分不清“被接管”与“设备故障”。

38. **模式的策略在服务器、执行在驱动（分界负责人已定，A5 (a)；ADR-0049 决策 4 负责人已定、不标暂定；v0 端口不含模式列表、模式切换、亮度操作与背光为规则推出，负责人已定（Q22 第 8 项，2026-11-16），这一部分暂定，决策 57）。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:170`「模式的策略（选模式、旋转、亮度策略）在 kosmo，执行（时钟、PHY、扫描 DMA 与模式切换）在驱动」；`docs/decisions/0049-krepi-display-input-connections.md:57`「扫描硬件做不到的旋转，由 kosmo 在软件合成时执行。」；IF-05 `docs/architecture/interfaces.md:15`「扫描硬件做不到的旋转由 ui 在合成时执行」。
    - 规则：
      1. 选模式、方向与亮度的策略在服务器，执行在设备服务。v0 端口没有模式列表、模式切换与亮度操作，服务器只用 `info()` 给出的当前模式（krepi 0.2 子集是固定模式）。运行时的模式切换、旋转与热插拔在目标全集的 S10（0.2 起），届时以兼容修订给端口加模式列表与请求硬件变换的操作。
      2. 方向：选定的方向在输出的变换集合中时，以后经端口请求硬件变换；不在时，服务器在软件合成中旋转，提交的扫描缓冲已是面板原生方向。0.1 的方向恒为恒等，合成不旋转。
      3. 亮度与熄屏的策略在 kosmo、背光的机制在 krepi（B56）；v0 端口不含背光。
    - 理由：分界与旋转的规则都已定；0.1 只在主机上、固定模式，没有方向与亮度的消费者，端口只给出 ADR-0049 写定的变换集合。

#### 键位表引擎（决策项 Q6；L12，决策项 R6）

39. **键位表引擎：位置、管线与数据模型（分界负责人已定，A5 (a) 与子项“键位表、多层键与组合”；范围负责人已定，开工记录 Q5；形状负责人已定（Q21 第 1 项，2026-11-16））。**

    - 已定：
      - 分界：`docs/decisions/0033-kosmo-long-term-plan.md:170`「键位表、多层键、长按（保留停止键的长按除外，决策 20）与按键重复在 kosmo 服务器，服务器同时下发物理码与键义」。
      - 位置：`plans/kosmo-0.1.md:155`「输入管线与键位表在 0.1 是 `kosmo-server` 的模块」。
      - 范围：`progress/history/kosmo/2026-11-15-f00-t03-start.md:36`「“L12 中由本 ADR 写定的部分”读作括注的三项」，同行列出键位表引擎的形状所含各项，并「不含保留停止键的长按时长与紧急动作（负责人 Q5）。」
      - 研究：`docs/research/kosmo-target/k-input-focus.md:287`「引擎的形状在 0.1 的显示栈设计 ADR 中写定」；数据的写法 `docs/research/kosmo-target/k-input-focus.md:255`「由实现任务决定，研究没有推荐其一」。
      - 框架一侧的分工：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:173`「服务器键位表属 L12」，同行「`ModSet` 高 8 位不参与匹配」。
    - 规则：
      1. **位置。** 引擎是 `kosmo-server` 的输入管线模块（B 档，A0，组件表第 27 行）；与时间有关的判定只用 `now()` 的读数与记录的时间，不读真实时钟。
      2. **管线。** 一个实例的记录 → 保留键表（`kosmo-focus`，决策 20；命中的交停止键的服务器一段，决策 44，不进引擎）→ 引擎（按下集合、PC 修饰键、层状态、解析、重复与长按的计时）→ 交付键事件 `KeyEvent`（L4）→ 焦点核心（决策 22）。
      3. **数据模型。** 键位表是常量数据，每张有一个标识与一组键定义；键以 HID 用法码（物理码）为键。每个键恰为三种之一：
         - **层键**：Shift、Alpha 或 Fn（决策 40），只改层状态；
         - **PC 修饰键**：键盘页 0x07 的 0xE0–0xE7，改 `ModSet` 低 8 位，按下与释放照常交出（第 4 点）；
         - **普通键**：对该表能产生的每个层集合（Shift、Alpha、Fn 的子集）给一条条目，条目是一个键义、按 PC 第 2 级（任一 PC Shift 按下）分开的两个键义，或明确为空；另有计时种类，取不重复、可重复、可长按三者之一（决策 42）。
         PC 的大写锁定、数字锁定与 AltGr 一类的第 3 级不在 0.1（美式主机键位表用不到；界面语言与布局在首个设备版本之前另定，B59）。组合键、序列键、死键与粘滞键不在 0.1 的引擎，以后按 L12 的改动程序加入。数据的源写法（直接写成 Rust 常量，或由 kosmo 自有的文本表生成）由 `kosmo/0.1/F08/T03` 定，但须恰好表达这一模型。
      4. **解析与交出。**
         - 普通键按下时，以当时的层集合（状态不为“关”的层键，决策 40）查该键的条目，再按 PC 第 2 级取键义。没有条目或条目为空的不交出（`KeyMeaning` 没有“无”），它的释放也不交出。按下任一普通键（有无键义都算）都消耗锁存的层（决策 40 第 2 点）。
         - 键义在按下时定：同一次按下的释放、重复与长按都带按下时的键义，之后的层与修饰键变化不改它。
         - 层键 v0 不交出：它的作用只见于此后键事件的键义与 `mods` 高 8 位（决策 41）。以后有消费者（兼容服务要原始键码，目标全集的 J10）时，以 Keyboard 接口的新版本加 `NamedKey` 条目并交出，属兼容修订（决策 8 的规则）。
         - PC 修饰键交出按下与释放（含合成的释放），键义是决策 43 第 4 点的四个条目之一，左右两键同一条目、由 `usage` 区分；不重复、不长按。依据：L4 规定两处运行的脚本由交付层投影到 E1、比较服务器算出的修饰键（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:155`「交付层到 E1 的投影取用法码、按下与释放和时刻」，同行「服务器算出的键义或修饰键与脚本不同即测试失败」），而 `KeyEvent` 必带键义（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:149`「meaning: KeyMeaning」）；修饰键不交出，交付层的脚本就写不出修饰键的行，投影出的 E1 记录没有 Shift，美式主机键位表上要 Shift 的字符（如 `kosmo/0.1/F03/T01` 场景中 `x^2` 的 `^`，`plans/kosmo-0.1.md:249`「输入 `x^2`、对 `x` 求导并提交（作业甲）」）经无头服务器运行时得不到脚本中的键义（`kosmo/0.1/F07/T01` D1；读法见“执行与证据”）。
         - 座位级计数：同一用法码在几个实例上同时按下，只交出第一次按下，最后一次释放时交出释放（决策 35 第 8 点）。
         - 焦点：每个交出的按下记下当时的焦点代次；焦点改变时，这次按下的重复与长按计时作废，此后它不再产生任何事件（它的物理释放也不交给新焦点）；合成释放与 `Leave` 由焦点核心发（决策 24 第 4 点）。
      5. **选表。** 每个输入实例按描述中的布局提示选一张键位表，表由服务器的配置给出（主机上是启动参数，测试中注入）；0.1 只有主机键位表（决策 43），布局提示不认识时也用它。层状态是座位级的，跨实例共用（研究 `docs/research/kosmo-target/k-input-focus.md:197`「层状态是座位级的，由服务器持有，每个交给客户端的事件附快照」）。
      6. **检查。** 每张表由单元测试核对（属 `kosmo/0.1/F08/T03` D2）：每个普通键在该表能产生的每个层集合下恰有一条条目（可以明确为空）；一个键只属一种；不同时可重复与可长按；保留键的用法码不出现在表中（研究 `docs/research/kosmo-target/k-input-focus.md:266`「保留键不出现在可配置部分（K05）」）。这一条只能对缺省的保留键核对；设备描述或启动参数给出的保留键若在所选的表中有条目，按第 2 点的管线次序由保留键表先截获，该条目不可达，不另设规则。
      7. **设置。** 输入类设置的权威在服务器（`docs/decisions/0033-kosmo-long-term-plan.md:334`「输入类设置（重复、长按、键位表、层状态）的权威在 kosmo 显示服务器」）；0.1 的参数与表在服务器构造时给定，运行时不改、不持久化（设置界面在目标全集 0.4 的 H08，持久化在 0.5）。层状态的变化不报告给外壳（层指示在目标全集的 H06）。
    - 理由：表是数据，换键盘只换表；按层集合精确查表，使第 6 点的检查可以逐格穷举。不采纳的做法：查不到当前层集合的条目时回落到较少的层（例如 Shift 加 Alpha 回落到 Alpha）。它让表更短，但回落的次序本身成了要写定与测试的规则，产品键盘的层设计也要迁就它；精确查表由检查保证每格都写到。

40. **层键与层状态机；Fn 层的作用（Shift、Alpha 两层与锁定负责人已定，A5 子项；状态机负责人已定（Q21 第 2 项，2026-11-16）；Fn 层负责人已定（Q13，2026-11-16），(a) 按住生效）。**

    - 已定：`docs/research/kosmo-target/k-input-focus.md:200`「逻辑键的层状态（shift、alpha、锁定）与长按由 kosmo 服务器持有，驱动只送按下与释放」（该行记的是负责人 A5 子项的回答）；UD-33 `progress/projects/kosmo-0.1.md:129`「Fn 是按住、锁存还是锁定，由该 ADR 定」；开工记录 `progress/history/kosmo/2026-11-15-f00-t03-start.md:30`「候选为按住、锁存与锁定。」；三种动作 `docs/research/kosmo-target/k-input-focus.md:224`「修饰键有设置（按住时生效）、锁存与锁定三种动作」；Fn 层的来由 `docs/decisions/0039-kyto-form-families-and-cm5-platform.md:56`「紧凑 QWERTY 键盘，数学键在 Fn 层」；kosmo 给 kyto 的评审答复 `progress/history/kosmo/2026-11-11-kyto-two-families.md:42`「Fn 作为有自己物理码的键原样上报。」。
    - 规则：
      1. 层键三个：Shift、Alpha（计算器的 `shift`/`2nd` 与 `alpha`）与 Fn。每个层键的状态取 关、按住、锁存、锁定 之一（`ModSet` 中的编码见决策 41）；层集合是状态不为“关”的层键。
      2. **Shift 与 Alpha：锁存-锁定三态机**（`docs/research/kosmo-target/k-input-focus.md:226`「每个层修饰键是三态机：关、锁存、锁定。」）：关时按下 → 锁存；锁存时按下普通键 → 先按含该层的层集合解析，再回到关；锁存时再按同一层键 → 锁定；锁定时按下层键 → 关。层键的释放不改状态。
      3. **Fn（负责人已定（Q13，2026-11-16），(a)）：按住生效。** 按下 → 按住，释放 → 关；按住期间按下的普通键都按含 Fn 的层集合解析，Fn 不因普通键而清除。Fn 的按下与释放不改 Shift、Alpha；锁存的 Shift 或 Alpha 在 Fn 按住期间照第 2 点被下一个普通键消耗。
      4. **焦点改变。** 锁存的层清除，锁定的层保留（`docs/research/kosmo-target/k-input-focus.md:267`「研究的推荐：锁定层保留（它是用户可见的模式），锁存层清除」），按住的层随物理按键保持。
      5. **实例换 epoch 或消失。** 该实例上按住的层键视为释放（Fn 回到关）；锁存与锁定不变。服务器重启时层状态复位（重启从目标全集 0.2 起才有）。
      6. 引擎只实现两种动作：锁存-锁定（Shift、Alpha）与按住（Fn）。只锁存、纯锁定与粘滞键不在 0.1，以后按 L12 的改动程序加入。
      7. 0.1 的主机键位表没有层键（决策 43），层状态机由 `kosmo/0.1/F08/T03` D2 的测试键位表核对（0.1 没有用户可见的调用者，登记为 UD-54，负责人已定（Q25，2026-11-16））。
    - 理由（Fn 取 (a)）：Fn 层由翻盖的紧凑 QWERTY 引入，那是双手打字的键盘，按住 Fn 加一个键是笔记本键盘的通行用法（通行做法，未逐一核对）；按住生效没有模式，松开即回到基本层，不需要指示；单手的计算器用法由 Shift、Alpha 的锁存-锁定承担。三个候选的代价见候选表。

41. **`ModSet` 高 8 位的层状态含义（交本 ADR 写定：ADR-0043 决策 19 与对齐第 2 项；编码负责人已定（Q21 第 3 项，2026-11-16））。**

    - 已定：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:150`「高 8 位保留给层状态，含义归 L12」；`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:380`「`ModSet` 高 8 位的层状态含义由它写定，需要多于 8 位时经 L4 的改动程序加宽」；kosmo 已写 `kosmo@760285d:docs/architecture.md:683`「are reserved for layer state, defined with the key maps. More bits are a」；框架不读高 8 位（决策 39 所引 ADR-0045 决策 20）；决策 8 要求 Keyboard 对象的版本中没有定义的高位为 0。
    - 规则：
      1. 位 8–9 为 Shift，位 10–11 为 Alpha，位 12–13 为 Fn；每两位取 0 关、1 按住、2 锁存、3 锁定。位 14–15 保留，v0 恒为 0。Shift、Alpha 只取 0、2、3；Fn 只取 0 与 1（Q13 取 (a) 按住生效）。
      2. 低 8 位按 L4：位 i 表示用法码 0x07:0xE0+i 在座位中按下（任一实例；用法码已核对，见页首；位次按 HID 修饰键字节，未核实）。PC 修饰键自己的按下事件的 `mods` 已含它的位，释放事件的已不含（第 3 点）。
      3. 快照的时刻：`mods` 是交出该事件时座位的状态，即处理完产生该事件的记录或到期的计时之后。所以被这次按下消耗的锁存层在它的 `mods` 中已是 0；重复与长按取产生时的状态；合成释放取合成时的状态。
      4. 8 位够用：三个层键各两位，余 2 位。以后的层键超出时经 L4 的改动程序加宽（ADR-0043 对齐第 2 项）。
    - 理由：每个层键占固定的两位，读某一层不必知道其他层；四个值覆盖三种动作与“关”，Fn 的三个候选都不改编码。快照取“之后”的状态，一条规则管全部事件种类；被消耗的层的作用已在键义之中。不采纳的做法：只给“本键按哪个层集合解析”（每层一位）。它更省位，但看不出锁定与锁存，以后外壳的层指示（H06）还要另取状态。

42. **重复与长按：键位表数据、参数形状与主机默认值（重复与长按在服务器负责人已定，A5 子项“按键重复”；哪些键与参数归 L12：ADR-0043 决策 19；形状与默认值负责人已定（Q21 第 4、5 项，2026-11-16））。**

    - 已定：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:152`「哪些键与参数归 L12」，同行「保留停止键的长按归 krepi 驱动，不进 E1，服务器也不为它产生 LongPress」；`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:153`「服务器产生的事件取计划时刻」；`docs/decisions/0033-kosmo-long-term-plan.md:173`「键盘固件的重复要关掉」；下游 `plans/kosmo-0.1.md:324`「长按与重复（服务器按注入时钟产生）到焦点核心；物理码与键义同时下发；焦点改变时重复停止（1 例）」；框架一侧 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:132`「不进定时表的：重复与长按（L4、L12）」；研究 `docs/research/kosmo-target/k-input-focus.md:345`「一个键要么可重复、要么可长按，不同时两者」；研究的示例值 `docs/research/kosmo-target/k-input-focus.md:308`「500 ms 之后每秒 30 次删除（参数是示例）」与 `docs/research/kosmo-target/k-input-focus.md:316`「例如 600 ms，参数是示例」；`docs/research/kosmo-target/k-input-focus.md:377`「默认值要在设备上测量后定」。
    - 规则：
      1. **数据。** 每个普通键的计时种类恰为不重复、可重复、可长按之一（决策 39 第 3 点）；层键、PC 修饰键与保留键都不重复、不长按。
      2. **参数（座位级，暂名）。** `RepeatParams { delay: u64, interval: u64 }` 与 `LongPressParams { threshold: u64 }`，单位纳秒，都大于 0；`InputSettings { repeat: Option<RepeatParams>, long_press: LongPressParams }`，`repeat` 为 `None` 即不重复。用间隔而不用速率：计划时刻都是整数纳秒，不经除法与舍入。
      3. **重复。** 可重复键于 `t0` 按下时，第 k 次重复（k ≥ 1）的计划时刻为 `t0 + delay + (k − 1) × interval`，事件的 `time` 取计划时刻。只有最近按下的可重复键重复：按下另一个普通键即停止前一个的重复；释放、焦点改变、实例换 epoch 或消失、丢失后的重同步显示它已释放时也停止。服务器迟到（一轮开始时已过了几个计划时刻）时只交出一次重复，`time` 取已过的最后一个计划时刻，其余略去并计数，负载之后不补发成串的重复。重复是普通事件，事件队列的普通部分满时按决策 13 丢弃（L4 的 `Repeat` 没有计数，不合并）。
      4. **长按。** 可长按键按住到 `t0 + threshold`（恰在这一时刻也算）时交出一次 `LongPress`，`time` 取这一计划时刻；在此之前释放的只有按下与释放，之后释放的另交出释放；焦点改变即作废。判定只看时间，不看处理的先后：读到释放记录时，计划时刻不晚于它的 `time` 而尚未交出的长按先交出、再交出释放（重复同此，按第 3 点至多补一次），所以释放恰在 `t0 + threshold` 时也有一次 `LongPress`，与研究的边界用例一致（`docs/research/kosmo-target/k-input-focus.md:364`「阈值前 1 个时钟单位释放不产生长按，恰在阈值产生一次长按」）。
      5. **计时。** 引擎给出最近的计划时刻，服务器以它作 `wait` 的截止之一（决策 30 第 3 点）；计时在输入优先级（决策 30 的 1 级）处理。
      6. **主机默认值**（主机键位表与无头后端的缺省，测试可注入）：重复延迟 500 ms、间隔 33 ms（约每秒 30 次）、长按阈值 600 ms。取研究的示例值，不是测量值；设备上的默认值在设备上测量后定（`docs/research/kosmo-target/k-input-focus.md:377`「默认值要在设备上测量后定」），随目标全集 0.4 的 K03 写入。
      7. **主机的重复。** 嵌套后端丢弃主机窗口库交来的重复（L4 已定），只用服务器的重复。
    - 理由：一个键只取一种计时，用户按住时可以预期结果；只让最近按下的键重复、迟到只补一次，都是为了单线程服务器在负载之后不一次交出成串的删除。不采纳的做法：以速率（每秒次数）作参数、0 表示不重复（研究草图 `docs/research/kosmo-target/k-input-focus.md:339`「pub struct RepeatParams { pub delay: Duration, pub rate_hz: u16 }」）。它与设置界面的说法一致，但 1/30 s 不是整数纳秒，计划时刻要舍入；设置界面可以把间隔显示成速率。

43. **主机键位表、`Cancel` 的映射、`NamedKey` 条目与主机上的保留停止键（主机键的映射交本 ADR：ADR-0045 决策 22；条目由本 ADR 提出：ADR-0043 决策 19；表的内容与所提条目负责人已定（Q21 第 6、7 项，2026-11-16））。**

    - 已定：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:188`「`Cancel` 是应用一级的取消键，与停止键的服务器一段分开（`kosmo/0.1/F08/T01` D4）；主机键的映射由显示栈 ADR 定。」；框架的五个条目与命令的可重复标志在 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:181`–`:185`（`Left`、`Right`、`Delete` 可重复，`Execute`、`Cancel` 不可重复），字符的 `InsertText` 可重复在 `:186`；`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:151`「条目由持有 L6 与 L12 的任务（`kosmo/0.1/F00/T02`、`kosmo/0.1/F00/T03` 及按它们实现的任务）提出。」；研究 `docs/research/kosmo-target/k-input-focus.md:259`「0.1：无跨项目前提；主机键位表按 PC 键盘与一套暂定的计算器逻辑键写。」；kosmo 已写 `kosmo@760285d:docs/architecture.md:1192`「of the stop key. The host keys that produce these meanings are defined with」；决策 20 第 1 点：主机上的保留键取自服务器的配置。
    - 规则：
      1. **主机键位表（暂名 `HOST_US`）。** 美式 ANSI 布局的 PC 键盘，键盘页 0x07（用法码已对 IOKit 的 `IOHIDUsageTables.h` 核对，见页首；`kosmo/0.1/F08/T05` 写主机键码的映射表时照用）；没有层键，层集合恒为空：

         | 主机键 | 用法码 | 键义 | 计时 |
         | --- | --- | --- | --- |
         | 字母 a–z | 0x04–0x1D | `Char`：第 1 级小写、第 2 级大写 | 可重复 |
         | 数字 1–0 | 0x1E–0x27 | `Char`：第 1 级数字，第 2 级为美式布局上同一键的符号 | 可重复 |
         | 空格 | 0x2C | `Char(' ')` | 可重复 |
         | 主键区标点 | 0x2D–0x31、0x33–0x38 | `Char`：两级按美式布局 | 可重复 |
         | 小键盘的 `/ * - +`、数字与小数点 | 0x54–0x57、0x59–0x63 | `Char`（不看数字锁定） | 可重复 |
         | 左、右方向键 | 0x50、0x4F | `Named(Left)`、`Named(Right)` | 可重复 |
         | Backspace | 0x2A | `Named(Delete)` | 可重复 |
         | Return、小键盘 Enter | 0x28、0x58 | `Named(Execute)` | 不重复 |
         | Escape | 0x29 | `Named(Cancel)` | 不重复 |
         | 左右 Ctrl、Shift、Alt、GUI | 0xE0–0xE7 | PC 修饰键：`Named(ModCtrl)`、`Named(ModShift)`、`Named(ModAlt)`、`Named(ModGui)`（左右同一条目） | 不重复 |

         其余键（Tab、上下方向键、向前删除、功能键、大写与数字锁定等）没有条目、不交出：0.1 没有它们的消费者。
      2. **`Cancel` 的映射。** Escape → `Named(Cancel)`，即应用一级的取消（框架绑定到 `CancelJob`，ADR-0045 决策 22）；Escape 不是保留键，与停止键无关。
      3. **主机上的保留停止键。** 服务器配置的缺省为 F12（0x07:0x45），启动时可改；它不在主机键位表中（决策 39 第 6 点的检查；改成表中有条目的键时按该点末句）。macOS 上 F12 是否要配合 fn 才交给窗口未核实，由 `kosmo/0.1/F08/T05` 的本机核对记下。
      4. **`NamedKey` 条目（答复 ADR-0043 对齐第 2 项）。** 0.1 的键位表用 ADR-0045 决策 22 的五条（`Left`、`Right`、`Delete`、`Execute`、`Cancel`），本 ADR 另提出 PC 修饰键的四条（暂名 `ModShift`、`ModCtrl`、`ModAlt`、`ModGui`，按 ADR-0045 决策 21 修饰的四类，`docs/decisions/0045-kosmo-framework-rendering-determinism.md:175`「绑定写所需的 Shift、Ctrl、Alt、GUI（`ModSet` 低 8 位，左右不分）」），编号随 L4 的规则在写进 `kosmo-types` 时分配，只增。0.1 的消费者是两处运行的事件脚本（决策 39 第 4 点；读法见“执行与证据”）；ADR-0045 决策 22 的最小键位表没有它们的绑定，框架收到时按决策 21 的查找不匹配任何命令；本条不给框架加规则。名称前加 `Mod`，与以后计算器层键可能用到的条目分开。其余不提出：层键 v0 不交出（决策 39 第 4 点），上下方向键、向前删除与模板一类的计算器键义没有 0.1 的消费者。设备键盘的条目（目标全集 0.4、0.5 的 K02）由承接它们的任务按同一规则提出，只增。
      5. **两边一致。** 可重复的键与框架命令的可重复标志一致（`Left`、`Right`、`Delete` 与字符可重复，`Execute`、`Cancel` 不重复），所以行为不靠框架过滤重复。
      6. **主机键码。** 主机键码到用法码的映射表在嵌套后端（`kosmo/0.1/F08/T05`），按物理位置映射，不按主机布局给出的字符；非美式布局的主机键盘因此得到美式布局的字符，这是 0.1 的限制，写进 feature 文档。
    - 理由：主机键位表只覆盖 0.1 有消费者的键义（字符、五个命名键与 PC 修饰键的四条）；Escape 作应用的取消、F12 作停止键，两者分开，合 ADR-0045 决策 22 的写法（上引 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:188`）；F12 在常见 PC 键盘上都有（没有功能键行的紧凑键盘除外，未核实各型号），所以做成可改。

#### 停止键的服务器一段（决策项 Q7、Q8、Q10；短按一段属 L12，决策项 R6）

44. **短按的判定点与服务器一段的去重规则（路径负责人已定，A8 (c)；交本 ADR 写定、≤3 个候选：ADR-0033 决策 20；负责人已定（Q11，2026-11-16），(i) 按下即判定）。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:190`「短按经 kosmo 服务器，取消焦点内的作业」，同行「短按的判定点、服务器一段的去重规则与短按时取消请求的发往对象（作业服务的协作取消，或 supervisor 的控制端点）由显示栈 ADR 写定（≤3 个候选，负责人批准）」，同行「驱动识别长按之后是否仍向持有者送按下与释放，由 krepi 定」；`docs/decisions/0049-krepi-display-input-connections.md:86`「扫描格式的集合与停止键路径不变，krepi 一侧看不到对 L8、L12 的约束。」；L4 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:152`「保留停止键的长按归 krepi 驱动，不进 E1，服务器也不为它产生 LongPress」；研究 `docs/research/kosmo-target/k-input-focus.md:570`「服务器不识别保留停止键的长按（长按归 krepi 驱动），但要写定长按期间服务器一段的行为（按所选的去重规则）」；下游 `plans/kosmo-0.1.md:322`「按显示栈 ADR 写定的短按判定点与去重规则，保留键按下后长按期间服务器一段的行为（1 例）」；范围 `progress/history/kosmo/2026-11-15-f00-t03-start.md:36`「不含保留停止键的长按时长与紧急动作（负责人 Q5）。」
    - 规则（按 (i)）：
      1. **判定点。** 服务器读到保留停止键的 `Press` 记录（按决策 20 由保留键表在键位表之前识别）即判为一次短按，在读到它的那一步向前台会话发出停止请求（决策 30 第 4 点，0 级）。判定不看按住多久：服务器一段不需要长按时长、不读时钟、不设计时器。
      2. **服务器一段的去重。**
         - 一个按下沿至多一个请求；保留键不重复、不长按（决策 42 第 1 点），按住期间不会再有请求。
         - `Release` 记录不发请求，也不撤销已发的请求。
         - 长按期间与驱动识别长按之后，服务器一段不做任何事。驱动之后是否仍送这个键的按下与释放由 krepi 定：送来的释放照上条忽略；中间没有释放的再一次 `Press` 是新的按下沿，照第 1 点发请求。
         - 丢失后的重同步：状态查询显示停止键按下、服务器却没读到它的 `Press` 时，不补发请求（决策 35 第 5 点）。
         - 相继的两次短按各发一个请求，服务器一段不合并。
         - 没有前台会话时不发请求，只计数；是否给外壳反馈、用哪条扩展消息，随外壳扩展的消息由 `kosmo/0.1/F09/T00` 定。
      3. **两条路径的去重在接收方。** 短按的请求与长按的紧急路径都到达时，由接收方只发布一个终态：设备上按决策 45（负责人已定（Q12，2026-11-16），(b)）是 supervisor（同一会话的并发停止合并，紧急停止是取消的超集，每个作业只发布一个终态；微内核架构只列一个 supervisor，`docs/architecture/microkernel.md:56`「root supervisor / 进程管理器」，所以短按与直通 root supervisor 的长按到同一个接收方）；主机上替身调用的按会话取消本来幂等（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:141`「不等终态，幂等」）。设备一侧是对 krepi 的需求，由 `kosmo/0.1/F04/T04` D1 写进需求 v1。
      4. **对 krepi 的需求（随第 3 点）。** 输入驱动不为长按的判定推迟保留键 `Press` 的转交（否则第 1 点的即时性不成立，复核条件第 12 条）。
      5. **反馈。** 0.1 没有受信呈现（目标全集 0.2 的 S15、H05）；请求的回报（决策 46）由服务器经外壳扩展转给外壳显示（`kosmo/0.1/F09/T01` D2）。以后的即时反馈由受信呈现在发出请求的同一步画出（决策 32 第 6 点）。
      6. **`kosmo/0.1/F08/T01` D4 的那 1 例**按本条写：给出停止键的 `Press` 记录，把时间推进到远超任何长按时长，再给出它的 `Release` 记录；恰好一个停止请求（即 `kosmo-focus` 给出的一个停止决定，决策 46 第 5 点），没有交给客户端的事件，没有 `LongPress`；随后再给出一条 `Press`，得到第二个请求（新的按下沿）。驱动识别长按之后不再送释放的情形（第 2 点第 3 条的“中间没有释放的再一次 `Press`”）可由该任务的开工记录另加，同一规则。
    - 理由：(i) 反馈最快，合 A8 (c) 短按一段的写法（提案 `docs/proposals/kosmo-display-stack.md:108`「服务器在路由之前截获停止键，知道前台会话，给出即时反馈」）；判定不依赖长按时长，正合负责人 Q5 把长按时长与紧急动作留在本 ADR 之外；服务器一段没有计时，`kosmo-focus` 的纯核心不读时钟（决策 22）照旧成立；不论 krepi 怎样定长按之后的事件，服务器的行为不变。代价是长按时先发出一次短按的取消，要接收方去重；研究的分析同此（`docs/research/kosmo-target/k-input-focus.md:548`「按即时反馈的要求，(i) 或 (iii) 较合适；去重最好放在 supervisor 一侧」）。(ii)、(iii) 的代价见候选表。

45. **短按时取消请求的发往对象（交本 ADR 写定：ADR-0033 决策 20；设备与主机上的执行者负责人已定，任务行；负责人已定（Q12，2026-11-16），(b) supervisor 的控制端点）。**

    - 已定：任务行 `plans/kosmo-0.1.md:209`「短按时取消请求的发往对象（作业服务的协作取消，或 supervisor 的控制端点；设备上的取消由 krepi 的作业服务与 supervisor 执行，主机上由实现同一 supervisor 停止请求端口的替身调用作业层的取消端口）」；微内核架构 `docs/architecture/microkernel.md:69`「普通协作取消通过作业服务；超时/强制停止由 kosmo 的显示服务器（全局停止入口由服务器自绘）直接请求 supervisor 的独立控制端点」，同行「执行取消的一方（协作取消为作业服务，强制停止为 supervisor）由 krepi 规定」，同行「控制端点有预留消息/对象和 CPU 预算，不排在普通输出洪泛之后」；krepi 保留的部分 `docs/decisions/0033-kosmo-long-term-plan.md:72`「supervisor 的控制端点与只能停止所属会话的受限 capability」；L3 的取消端口 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:141`「`cancel_session(&mut self, session: SessionId) -> CancelCount`」；下游 `plans/kosmo-0.1.md:309`「由实现 supervisor 停止请求端口的主机替身调用焦点客户端作业层的取消端口」。
    - 规则（按 (b)）：
      1. **设备上。** 服务器经停止请求端口（决策 46）把请求发往 supervisor 的控制端点，用该会话的受限停止 capability（只能停止所属会话）；supervisor 先请作业服务协作取消，超出宽限再终止隔离的工作进程，分阶段回报。由谁执行、宽限多长、capability 怎样交给服务器，由 krepi 规定（L10 的另一层）。
      2. **主机上。** 实现同一端口的替身对前台会话的客户端（任务行的“焦点客户端”，读法同决策 24 第 7 点）的作业层调用 `cancel_session`（L3，ADR-0043 决策 17），回报“已受理”。
      3. **应用一级的取消不经这条路。** `Cancel` 键（决策 43）经框架的 `CancelJob` 走应用自己作业层的协作取消，与停止键无关。
      4. **前台会话的登记**（UD-32）不在 v0 端口：它的消费者是紧急路径的 kosmo 一侧（目标全集 0.4 的 K05）；届时以带缺省实现的方法加进停止请求端口（兼容修订），需求由 `kosmo/0.1/F04/T04` D1 写进需求 v1。
    - 理由：微内核架构把两种停止分给两个入口：普通协作取消经作业服务，超时与强制停止由显示服务器直接请求 supervisor 的独立控制端点、不依赖作业服务继续响应（上引 `docs/architecture/microkernel.md:69`）；停止键的短按归哪一种，同一行留给本 ADR（「kosmo 一侧停止请求端口 trait 的形状与由谁发起停止请求由 kosmo 的显示栈设计 ADR 定」）。应用平台给停止按钮写的是先取消、超限再终止（`docs/architecture/application-platform.md:117`「停止按钮先请求取消，超限时终止隔离工作进程」），研究的例子同此（`docs/research/kosmo-target/k-input-focus.md:511`「以焦点会话的受限停止 capability 向 supervisor 请求取消该会话焦点内的作业」）；(b) 一次请求覆盖两段，超限后的强制停止本来就归 supervisor，控制端点有预留容量与 CPU 预算。短按与长按都到 supervisor，两条路径的去重在一处（决策 44 第 3 点）。服务器持有的是 krepi 按会话授出、只能停止所属会话的受限 capability（ADR-0033 决策 2），不是作业服务上取消任一会话的一般权力。读法：应用平台 `docs/architecture/application-platform.md:93`「停止键短按经 kosmo 的显示服务器，取消焦点内的作业；强制停止经 supervisor 的控制端点执行」把短按与强制停止分写，(b) 读作短按的请求由 supervisor 先转成协作取消，强制停止只在超限之后，与这句不冲突。(a) 的代价见候选表。

46. **supervisor 停止请求端口的 trait 形状（kosmo 一侧的 trait；两层已定：ADR-0033 决策 31 的 L10 一行，设计定，随该 ADR 批准；形状负责人已定（Q22 第 6 项，2026-11-16））。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:266`「supervisor 停止请求端口（kosmo 一侧的 trait；supervisor 控制端点的 IPC 接口与受限 capability 由 krepi 规定，与设备端口和 IF-24 一样分两层）」；0.1 计划的 L10 一行少了这一括注（UD-41，`progress/projects/kosmo-0.1.md:134`「`plans/kosmo-0.1.md:97` 的 L10 一行少了 ADR 中“supervisor 控制端点的 IPC 接口与受限 capability 由 krepi 规定”的括注」，以 ADR-0033 为准）；交本 ADR 的部分 `docs/architecture/microkernel.md:69`「kosmo 一侧停止请求端口 trait 的形状与由谁发起停止请求由 kosmo 的显示栈设计 ADR 定」（由谁发起见第 4 点）；研究草图 `docs/research/kosmo-target/k-input-focus.md:554`「pub struct StopRequest { pub session: SessionId, pub scope: StopScope /* FocusedJobs */, pub trace: TraceId }」；下游 `plans/kosmo-0.1.md:322`「经模拟的 supervisor 端口核对（1 例）」，`plans/kosmo-0.1.md:339`「状态反馈显示（各 1 例）」。
    - 规则（trait 暂名 `StopPort`，在 `kosmo-server` 的端口模块，决策 33）：
      1. **请求。** `request(&mut self, req: StopRequest) -> Result<StopId, StopError>`，不阻塞。`StopRequest { peer: PeerId, scope: StopScope }`：`PeerId` 是会话传输在接受连接时给出的对端身份（决策 47 第 4 点；设备上来自认证端点，主机上是模拟身份），端口的实现据它找到该会话的受限 capability（设备）或替身所配的取消对象（主机）；`StopScope` v0 只有 `FocusedJobs`（`#[non_exhaustive]`）。追踪号不在 v0（服务器追踪点在目标全集 0.2 的 S09）。
      2. **回报。** `take_reports(out) -> usize`，不阻塞；`StopReport { id, progress }`，`StopProgress` v0 为 `Accepted` 与 `Rejected(StopRejected)`（`#[non_exhaustive]`）。supervisor 的分阶段回报（研究 `docs/research/kosmo-target/k-input-focus.md:555`「pub enum StopProgress { Requested, CancelAcknowledged, WorkersStopped, ResourcesReusable, Terminal(Outcome) }」）在目标全集 0.4 的 K05 以兼容修订加入。
      3. **容量。** 端口为请求预留容量（决策 30 第 4 点）；满时 `request` 返回 `StopError::Full`，服务器计数并报告外壳，不重试、不阻塞。
      4. **接线。** `kosmo-focus` 给出“对前台会话停止”的决定（纯值，决策 22），外层 `kosmo-server` 取前台会话的 `PeerId` 调用 `request`（决策 19 的“全局键的接线”）。
      5. **实现。** trait 与无头后端中记下请求的替身随 `kosmo-server`、`kosmo-server-headless` 由 `kosmo/0.1/F08/T03` 写，供它的测试用。`kosmo/0.1/F08/T01` 时还没有这两个 crate：它 D4 的“模拟的 supervisor 端口”读作记下 `kosmo-focus` 所给停止决定（第 4 点的纯值）的测试替身，`kosmo-focus` 不依赖本 trait（读法，由该任务的开工记录照冻结）。调用作业层取消端口的主机替身与计算器的作业层不在同一进程，要一条主机上的进程间通道（决策 56 第 4 点）：取消消息与客户端一端的处理者钩子由 `kosmo/0.1/F08/T04` 定，替身（在 `kosmo-server-headless` 中）与 `kosmo` 一侧的处理者由 `kosmo/0.1/F07/T01` 写。设备上由 krepi 的集成入口实现。
      6. 条数（供 `kosmo/0.1/F04/T03` D2）：2 个方法、2 种回报。

#### 客户端传输端口（决策项 Q9）

47. **客户端传输端口：两端的 trait 形状（客户端传输端口属 L10：ADR-0033 决策 31；带截止的等待与外壳扩展事件的路径交本 ADR：ADR-0045 决策 31；要求由 L8 的传输规则推出；形状负责人已定（Q22 第 7 项，2026-11-16）；随 L8 暂定，决策 57）。**

    - 已定：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:256`「交显示栈 ADR：传输端口要有带截止的等待；外壳扩展事件的路径由它与 `kosmo/0.1/F09/T00` 定。」；`docs/decisions/0045-kosmo-framework-rendering-determinism.md:254`「单线程，`wait` 以同一截止调用传输端口的带截止等待」；kosmo 已写 `kosmo@760285d:docs/architecture.md:1343`「transport's wait with the same deadline, so the client transport port must」；下游 `plans/kosmo-0.1.md:325`「进程内通道实现（确定、时间可注入）与主机传输（按显示栈 ADR）通过客户端一侧一致性套件」，同行「`kosmo-client` 是导出 crate，直接外部依赖为 0」；传输规则 `plans/kosmo-0.1.md:209`「传输规则（低频操作同步调用、每帧有界队列、服务器不同步等待客户端）」（L8，决策 12 写定细节）；IF-23 `docs/architecture/interfaces.md:33`「传输与对端身份由 system 提供」；研究 `docs/research/kosmo-target/i-platform-integration.md:454`「协议层不出现任何主机或 krepi 的类型」。
    - 规则：
      1. **两端。** L10 的“客户端传输端口”读作成对的两个 trait：客户端一端 `ClientTransport`（`kosmo-client`）与服务器一端 `SessionTransport`（`kosmo-server` 的端口模块）。两端各自独立实现。按 kosmo 的方向规则，没有一个 crate 能同时依赖 `kosmo-client` 与服务器 crate（决策 33 所引 `kosmo@760285d:docs/architecture.md:751`、`:752`、`:754` 与 `:745`；服务器 crate 不是导出 crate，`plans/kosmo-0.1.md:153`），所以两端的进程内实现各自对替身测试，真实的客户端与服务器只经主机传输在两个进程之间相连（读法，见“执行与证据”）。服务器一侧接受会话、收内存对象与复制缓冲的接口就是这对 trait 的后一半，复制函数是它的方法（决策 28 第 3 点）。
      2. **帧与能力。** 两端只搬运字节帧，不解码（帧的格式属 L8，在 `kosmo-proto`）。传输以消息为单位、保留帧的边界，一条消息恰是一帧，帧长的上限是构造参数（取 L8 的 `MAX_FRAME`）；收到的帧复制进调用方的私有缓冲再交出（决策 10 第 5 点）。内存对象一类的能力不进帧、只随调用附带（决策 4），两端都以关联类型 `Memory` 表示。trait 的签名因此不依赖 `kosmo-proto` 的类型，L8 的对象模型改动不改这两个 trait。
      3. **客户端一端 `ClientTransport`**（一个值是一个会话的连接；建立连接是构造，不是 trait 的方法）：

         | 方法（暂名） | 作用 |
         | --- | --- |
         | `call(frame, memory: Option<Self::Memory>, deadline: MonoTime, reply) -> Result<(), TransportError>` | 同步调用：发一帧、至多附一个内存对象，等它的回复到截止；同一时刻至多一个调用（决策 12 第 3 点） |
         | `send(frame) -> Result<(), TransportError>` | 放进请求队列（`C_R` 个槽），满时 `QueueFull`、什么也不发出 |
         | `take_event(out) -> Result<bool, TransportError>` | 不阻塞地取一条事件；取走即计入服务器可读的读位置 |
         | `wait(deadline: Option<MonoTime>) -> Result<WaitEnd, TransportError>` | 等到有事件、截止已到或断开；`WaitEnd` 为 `Events`、`Deadline`、`Idle`，与平台接口 P2 同 |
         | `create_memory(len) -> Result<Self::Memory, TransportError>`；`memory_mut(&m) -> Result<&mut [u8], TransportError>` | 建可随调用转授的内存对象，取得它的可写视图（客户端在这里写缓冲的像素） |

         截止是 `MonoTime`，与框架时钟（平台接口 P3）同一时钟域；`wait` 的截止与平台接口 P2 一样可为 `None`（框架以 `None` 调用平台接口 P2 时）。`TransportError`（`#[non_exhaustive]`）：`QueueFull`、`Timeout`、`Closed`、`TooLarge`、`Exhausted`。调用超时之后连接即关闭、迟到的回复不交出；`kosmo-client` 把这些与自己检出的解码失败、服务器发来的 `Violation` 合成决策 9 的三种传输结果（`QueueFull`、`Timeout`、`Disconnected` 附结束原因）。条数：6 个方法。
      4. **服务器一端 `SessionTransport`**（全部方法不阻塞，等待在根的 `wait`，决策 33 第 3 点）：

         | 方法（暂名） | 作用 |
         | --- | --- |
         | `accept() -> Option<Accepted>` | 新连接与对端身份 `PeerId`（设备上来自认证端点，主机上是模拟身份） |
         | `take_call(conn, out) -> Option<Call<Self::Memory>>` | 取该会话未回复的调用：帧与附带的内存对象 |
         | `take_queued(conn, out) -> Option<usize>` | 按次序取请求队列的下一帧 |
         | `reply(conn, frame)` | 用该会话唯一的回复槽回复 |
         | `post(conn, frame)` | 放一条事件；事件环有 `C_E + R` 个槽，普通与必达事件的分配由服务器按决策 12 第 6 点计数 |
         | `events_taken(conn) -> u64` | 客户端已取走的事件数（读位置） |
         | `close(conn)`；`ended() -> Option<ConnId>` | 服务器关闭会话；对端已断开的连接 |
         | `copy_rows(mem, src, dst, dst_stride) -> Result<(), CopyFault>`；`drop_memory(mem)` | 共享内存唯一的读取处（决策 28 第 3 点）：按源的偏移、步长、每像素字节数与矩形复制进服务器的私有字节；越界或读取失败返回 `CopyFault`，服务器判该会话违规（决策 28 第 4 点） |

         条数：10 个方法。
      5. **两端共同的要求**（决策 12）：一条消息恰是一帧；调用之前放入请求队列的帧，在服务器取到该调用时都已可取（决策 12 第 3 点的 `queued_before`）；客户端取走一条事件之后放入的请求或调用，服务器读到它时 `events_taken` 已计入这次取走；每会话一个回复槽、`C_R` 个请求槽、`C_E + R` 个事件槽，容量是构造参数（取 L8 的常数与会话的缓冲数配额）。进程内实现、主机传输与以后 krepi 上的实现都满足同一组要求。
      6. **进程内实现。** 客户端一端在 `kosmo-client`，确定、时间可注入、只用安全的 Rust：它的对端是测试给出的替身，`call` 在同一线程内经构造时给定的推进函数取得回复，推进到对端空闲仍无回复即为 `Timeout`，不看墙钟；`wait` 不阻塞，同无头后端。服务器一端的进程内实现在 `kosmo-server-headless`，对端是以 `kosmo-proto` 编码的替身客户端。主机传输两端的实现与放置在决策 54、55：主机传输要映射共享内存，需要平台类型、外部包或手写 FFI 的 `unsafe`。`kosmo-server` 写 `forbid(unsafe_code)`（决策 28 第 3 点），所以服务器一端在 `kosmo-server-headless`。客户端一端在 `kosmo-client`：框架的两个后端是核心库、写 `#![forbid(unsafe_code)]`（ADR-0045 决策 26 第 6 点），`kosmo` 程序的登记类别已写定（ADR-0043 决策 20），而 `kosmo-client` 直接外部依赖为 0（`plans/kosmo-0.1.md:325`），按 L5 默认是不得用 `std::os` 一类平台类型的核心库，由建它的 `kosmo/0.1/F08/T04` 登记为边界（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:159`「预期边界：`kosmo-server-host`、`kosmo-testkit` 与承载主机传输和进程入口的 crate」，同行「其余由创建它的任务登记」），以手写 FFI 实现（负责人已定（Q16、Q17，2026-11-16））；客户端一侧的实现还要能被 `desktop/` 的外壳与计算器取得（它们只经 `kosmo-sdk` 与 `kosmo-client` 依赖 `framework/`，`kosmo@760285d:docs/architecture.md:754`「facade `kosmo-sdk` and the client library, and on no crate of `display/`.」）。
      7. **外壳扩展事件的路径**（ADR-0045 决策 31 交来的一半，与 `kosmo/0.1/F09/T00` 共定）：扩展事件与核心事件走同一会话、同一事件队列、同一传输（决策 15 第 6 点）；`kosmo-client` 按帧头所指对象的接口分流：核心接口的事件交 `kosmo-backend-display`（经平台接口 P2），扩展接口的事件交外壳在建立会话时登记的接收方，不经平台接口 P2。传输不区分两者。接收方的 API，以及外壳怎样在同一轮中取扩展事件，由 `kosmo/0.1/F09/T00` 定。
    - 理由：传输只搬字节帧，使暂定的对象模型改动不触及传输端口；两端成对写，使 L8 对传输的每条要求在两端各有一处落实。不采纳的做法：trait 搬运 `kosmo-proto` 的消息类型（研究草图 `docs/research/kosmo-target/i-platform-integration.md:469`–`:474` 的 `RequestFrame` 一类）。它让实现少一次编码，但 L10 的 trait 随暂定的 L8 改，krepi 的集成入口也要跟着改。

### D4 主机形态

#### 两种后端（决策项 H1）

48. **无头与嵌套两种服务器后端，以及主机上的设备模型（两种后端负责人已定，B53 与任务行；代码共用为规则推出；设备模型与输入实例负责人已定（Q23 第 1 项，2026-11-16），其中照 ADR-0049 决策 1–4 写的部分负责人已定，开工 Q4）。**

    - 已定：
      - B53：`docs/decisions/0033-kosmo-long-term-plan.md:331`「默认只做嵌套与无头后端（两者都在 0.1，嵌套后端是主机窗口的唯一入口）」。
      - 任务行：`plans/kosmo-0.1.md:209`「无头与嵌套两种服务器后端；嵌套后端只经一个窗口接口 trait 使用主机窗口，托管 CI 只经该接口的替身测试」。
      - ADR-0043 决策 21：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:162`「主机窗口只经嵌套服务器出现（`kosmo/0.1/F00/T03` D4、`kosmo/0.1/F08/T05`）」。
      - ADR-0049 决策 1–4，开工记录 `progress/history/kosmo/2026-11-15-f00-t03-start.md:34` 写定为不标暂定：
        - `docs/decisions/0049-krepi-display-input-connections.md:44`「QEMU 设备没有硬件 vblank，显示设备服务按模式的刷新率用计时器生成 vblank 事件。」
        - `docs/decisions/0049-krepi-display-input-connections.md:47`「显示按显示引擎分进程，各运行一个显示设备服务」
        - `docs/decisions/0049-krepi-display-input-connections.md:52`「每个输出扫描一个平面」
        - `docs/decisions/0049-krepi-display-input-connections.md:57`「扫描硬件做不到的旋转，由 kosmo 在软件合成时执行。」
      - 研究：
        - `docs/research/kosmo-target/i-platform-integration.md:573`「合成、焦点与输入管线的代码在两种后端之间完全共用，后端只在设备端口一层不同；否则嵌套模式与无头测试会分叉。」
        - `docs/research/kosmo-target/i-platform-integration.md:574`「主机的垂直同步不代表设备，时序取设备模型」
        - `docs/research/kosmo-target/i-platform-integration.md:576`「测试一律用无头后端」
    - 规则：
      1. **同一个根端口。** 无头后端 `kosmo-server-headless`（`kosmo/0.1/F08/T03`）与嵌套后端 `kosmo-server-host`（`kosmo/0.1/F08/T05`）各实现一次决策 33 的根 trait（暂名 `ServerHost`），以及它带出的显示、输入、会话传输与停止请求端口。`kosmo-server`、`kosmo-compositor` 与三个纯核心在两种后端下是同一份代码，后端只在端口一层不同。
      2. **主机上的设备模型。** 两种后端都按 ADR-0049 的形状模拟显示设备服务：
         - **实例与输出**：一个模拟的显示引擎是一个实例。嵌套后端的每个主机窗口是该实例的一个输出，端口容许至多决策 34 的 `MAX_OUTPUTS` 个；0.1 的服务器只用 1 个（协议 v0 的 `Welcome` 只带唯一输出的尺寸，决策 3；输出对象与多输出在目标全集 0.2 的 S10），所以缺省与 0.1 的运行都是 1 个。
         - **模式**：输出的当前模式（宽、高、以毫赫计的刷新率）由启动配置给出，缺省刷新率 60 000 mHz。
         - **格式**：扫描格式是 L7 四种中的一种。缺省 `Xrgb8888`；模拟产品屏时可取 `Rgb565`。
         - **变换**：可扫描的变换集合由配置给出，缺省只有恒等。所以 0.1 中非恒等的方向都走服务器的软件旋转（ADR-0049 决策 4）。
         - **平面**：每个输出一个平面。
         - **定时**：`Vblank` 与 `Completed` 由后端以计时器按模式的刷新率在后端的时钟上产生，与 QEMU 上的设备服务同法，不取主机的垂直同步。
         - **能力位**：嵌套后端报告完整的能力位，面板电源为关时窗口显示黑色。无头后端的能力位与子集剖面、交接配置照决策 36、37。
         - **不模拟带宽**：0.1 不模拟带宽与 TE 节奏。理由：研究所列的 SPI 屏已被排除（`docs/decisions/0049-krepi-display-input-connections.md:59`「不含 RP1 的 SPI 屏与 DPI」），0.1 也没有消费者。研究 `docs/research/kosmo-target/i-platform-integration.md:523` 写嵌套后端「可以模拟产品屏（分辨率、RGB565 转换、旋转、SPI 的带宽与 TE 节奏）」，与 ADR-0049 决策 5 不合，研究不改。
      3. **主机上的输入实例。** 嵌套后端有一个 `Keyboard` 类的输入实例，代表主机键盘。它的描述是：布局提示为主机美式键位表（决策 43 的 `HOST_US`）；登记的保留停止键取服务器配置，缺省 F12（决策 43 第 3 点）。无头后端的实例由测试在构造时给出。
      4. **测试与本机核对的分工。** 服务器与客户端的判据在无头后端上核对。嵌套后端自己的判据（`kosmo/0.1/F08/T05` D2、D3）在托管 CI 上只经窗口接口的替身核对（决策 50），虚拟显示可用时另加 1 例。macOS 主机上开窗的运行只记本机核对（`docs/decisions/0033-kosmo-long-term-plan.md:364`「主机窗口中的运行只作本机核对」）。
    - 理由：同一个根端口让嵌套模式与无头测试不分叉，见上引研究第 573 行。设备模型取 ADR-0049 的形状，是为了让主机先走设备上的路径（软件旋转、计时器 vblank、单平面）；主机的垂直同步不进入服务器的帧节奏。
    - 不采纳的做法：嵌套后端以主机窗口报告的刷新间隔作帧预算。它让帧节奏随主机显示器变，与研究的“时序取设备模型”不合；决策 31 第 4 点照本条写。

49. **无头服务器一侧的运行器：时间行与检查点行（ADR-0045 决策 30 交来的对齐项；写法负责人已定（Q23 第 2 项，2026-11-16））。**

    - 已定：
      - ADR-0045：
        - `docs/decisions/0045-kosmo-framework-rendering-determinism.md:250`「无头服务器一侧的运行器要能解释后两种（对齐项）」
        - `docs/decisions/0045-kosmo-framework-rendering-determinism.md:236`「时钟与输入只来自驱动方」
        - 放行计划不看时刻：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:249`「不用虚拟时刻（经无头服务器运行时，`kosmo/0.1/F07/T01` D1，服务器一侧的时刻不一定传到客户端的 P3）」
      - kosmo 已写：`kosmo@760285d:docs/architecture.md:1329`「checkpoint lines, which the runner on the display server side must interpret」。
      - L4 的投影：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:155`「交付层到 E1 的投影取用法码、按下与释放和时刻，同一时刻的行成一包、以 PacketEnd 结束」。
      - 下游：
        - `plans/kosmo-0.1.md:309`「同一事件脚本以 E1 记录注入无头服务器，路由到计算器客户端」
        - `plans/kosmo-0.1.md:324`「合成结果的像素摘要两次运行逐字节相同（1 例）」
        - `plans/kosmo-0.1.md:294`「kosmo 测试代码中 `std::thread::sleep` 与 `SystemTime::now` 的调用为 0」
      - 研究的驱动接口：`docs/research/kosmo-target/i-platform-integration.md:554`「pub trait ServerTestDriver {」。
    - 规则：
      1. **分工。** 脚本的文本只由框架一侧的运行器（`kosmo-testkit`，L6）解析。服务器一侧的运行器不读脚本文本，理由是 `display/` 不能依赖 `framework/`（`kosmo@760285d:docs/architecture.md:751`「- `display/` depends on no other product workspace.」）。服务器一侧的运行器是无头后端的驱动接口，只收四个命令：
         - 注入一条 E1 记录；
         - 把虚拟时钟推进到 t；
         - 跑到空闲，一次称为一步；
         - 取一个输出的像素摘要：照 ADR-0045 的 X10 对缓冲描述与原始字节求 SHA-256（`docs/decisions/0045-kosmo-framework-rendering-determinism.md:401`「像素的比较对缓冲描述与原始字节求 SHA-256、不经图像编码」），用精确锁定的包计算、不手写（负责人已定（Q17，2026-11-16）；手写的例外只有决策 54 第 2 点）；包与放行项由 `kosmo/0.1/F08/T03` 定。

         只测服务器的用例（`kosmo/0.1/F08/T03`）在进程内直接调用这四个命令。跨进程的用例（`kosmo/0.1/F08/T04` D2、`kosmo/0.1/F07/T01`）经决策 56 的控制连接发出。
      2. **键盘行。** 框架一侧按 L4 的投影把键盘行变成 E1 记录，同一时刻的行成一包、以 `PacketEnd` 结束，逐条注入。两处运行的脚本中只有按下与释放的键盘行（ADR-0045 决策 30 第 3 点的读法）。
      3. **时间行 t。** 服务器一侧把无头后端的虚拟时钟推进到 t，t 只增；途中到期的定时（重复、长按、帧截止）按时间次序处理。客户端一侧把注入的时钟（平台接口 P3）推进到同一个数值。两者是不同的时钟域（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:153`「一个输入路径一个单调时钟域」）。测试取同一个数值只为脚本好写，放行计划不看时刻。
      4. **检查点行。** 先按决策 56 第 3 点把两侧跑到共同空闲。然后服务器一侧对每个输出取合成结果的像素摘要，客户端一侧写出三层记录。服务器空闲的定义是三条同时成立：
         - 0–3 级都没有工作；
         - 在当前虚拟时刻没有到期的定时；
         - 没有未完成的设备提交，即无头后端的 `Completed` 在当前虚拟时刻都已交出。

         为使第三条在检查点上必能成立，两处运行的脚本在无头后端上以“提交即完成”的设备模型运行：`Completed` 在提交的同一虚拟时刻交出，与框架无头后端的呈现同法（`docs/decisions/0045-kosmo-framework-rendering-determinism.md:238`「`present` 记下缓冲与更新区域并立即归还」）。按刷新率计时的模型（决策 48 第 2 点）留给帧预算与丢帧的用例（决策 32 第 5 点：`kosmo/0.1/F08/T02` D4 由测试驱动方计时，`kosmo/0.1/F08/T03` 起在无头后端上）以及嵌套运行。
      5. **不睡眠、不读墙钟。** 服务器一侧的运行器与无头服务器程序的逐步模式（决策 56）都只用虚拟时钟。
    - 理由：脚本格式归 L6 与 `kosmo/0.1/F06/T04`。服务器一侧只收命令，两个工作区就不必各写一个脚本解析器，`display/` 也不依赖框架。四个命令中，注入、推进时钟与取摘要对应研究草图的 `inject`、`advance`、`capture`；“跑到空闲”是本 ADR 加的，检查点要它。草图另有 `kill_server` 与 `set_device_model`：杀进程由测试驱动方直接对子进程发出，设备模型由启动配置给出（决策 48 第 2 点）。

#### 窗口接口（决策项 H2）

50. **窗口接口 trait、主机输入的归一与替身（“只经一个窗口接口、托管 CI 只经替身”负责人已定，任务行与 ADR-0033 的“嵌套后端”一行；接口的形状、归一与替身负责人已定（Q23 第 3 项，2026-11-16））。**

    - 已定：
      - `docs/decisions/0033-kosmo-long-term-plan.md:364`「在 `display/` D3 单列一个 crate，窗口库只在它的放行项中；CI 只编 Linux 后端并经窗口接口的替身测试，虚拟显示可用时加 1 例，主机窗口中的运行只作本机核对」。
      - 下游：`plans/kosmo-0.1.md:326`「嵌套后端经窗口接口 trait 实现设备端口；以窗口接口的替身通过服务器侧一致性套件（`kosmo/0.1/F08/T03` D3 的 K 条），托管 CI 上不开窗口」。
      - L4：
        - `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:152`「主机归一丢弃主机的重复与指点事件」
        - `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:153`「主机嵌套后端是归一时注入时钟的读数」
      - 研究：
        - `docs/research/kosmo-target/i-platform-integration.md:326`「映射的单元测试经中间结构喂入，不依赖窗口库的事件类型能否在测试中构造」
        - `docs/research/kosmo-target/i-platform-integration.md:325`「主机窗口的 HiDPI 缩放不进入 kosmo 的逻辑坐标」
        - `docs/research/kosmo-target/i-platform-integration.md:277`「窗口标题与关于页写明“预览，不代表设备行为”。」
        - `docs/research/kosmo-target/k-input-focus.md:91`「归一层只保留第一次按下与最后的释放，丢弃主机的重复」
      - 主机键码按物理位置映射：决策 43 第 6 点。
    - 规则：
      1. **接口。** trait 暂名 `HostWindow`，在 `kosmo-server-host` 内部，不导出。嵌套后端只经它使用主机窗口：

         | 方法（暂名） | 作用 |
         | --- | --- |
         | `open(spec) -> Result<WindowId, HostWindowError>` | 开一个窗口。`spec` 含设备像素的宽高、整数放大倍数、标题；标题含“预览，不代表设备行为” |
         | `present(id, frame) -> Result<(), HostWindowError>` | 交一帧。`frame` 是设备分辨率、主机格式 `Xrgb8888` 的像素（行、宽高、步长）与更新区域；放大在接口之下做 |
         | `take_events(out) -> usize` | 不阻塞地取主机事件 |
         | `close(id)` | 关窗口 |

         主机事件 `HostEvent`（`#[non_exhaustive]`）有四种：
         - `Key { usage, down, host_repeat }`：`usage` 是键盘页 0x07 的 HID 用法码；
         - `FocusLost { id }`、`FocusGained { id }`；
         - `CloseRequested { id }`。

         指点事件不经接口，在接口之下丢弃（L4）。接口是单线程的，跨线程的部分在实现之内（决策 51）。
      2. **接口之下：窗口库适配。** 只有这一层出现窗口库的类型。它做三件事：
         - 把窗口库的物理键码按数据表映射为 HID 用法码，没有映射的键丢弃。映射的单元测试直接构造窗口库的键码值，不构造窗口库的事件。W1 的 `KeyCode` 是普通的枚举值。
         - 按整数倍、最近邻放大，不插值，写进窗口库的缓冲。
         - 以主机的物理像素定窗口的尺寸，主机的缩放因子不进入 kosmo 的坐标。
      3. **接口之上：嵌套后端的核心。** 这一层在托管 CI 上经替身核对：
         - 主机键事件的归一：
           - 每个用法码记按下状态。已按下时再来的按下（含 `host_repeat`）丢弃；未按下时的释放丢弃。
           - 留下的每个事件成一条 E1 记录加 `PacketEnd`，时刻是归一时读后端时钟的值。嵌套运行时后端时钟是真实的单调时钟。
         - 失去焦点：在输入实例的队列中放一条 `Dropped` 加 `PacketEnd`，并清空按下集合。服务器随后按决策 35 第 5 点查询状态，查到的为空，于是由服务器对仍按下的键合成释放（`synthetic`）。
         - 决策 48 的设备模型（计时器、提交与完成）。
         - 把扫描缓冲的格式转成主机的 `Xrgb8888`。转换用 L7 共用的转换函数，与合成一侧同一份。像素摘要取转换之前的扫描缓冲。
      4. **替身。** `HostWindow` 的替身没有线程，也不依赖窗口库：它记下交来的帧（可取摘要），由测试注入 `HostEvent`。`kosmo/0.1/F08/T05` D2 以它跑服务器侧一致性套件。
      5. **关窗口。** `CloseRequested` 使嵌套服务器程序停止，各客户端得到断开（决策 51 第 4 点）。
    - 理由：
      - 接口画在窗口库类型的外面，归一、设备模型与格式转换才能不开窗口地在 CI 上核对。只有键码映射与放大留在接口之下，两者都可以不经事件构造来测。
      - 失去焦点按“丢失”报告，重用服务器已有的重同步路径（决策 35 第 5 点），合成释放只在服务器一处产生。研究写的是由归一层合成释放（`docs/research/kosmo-target/k-input-focus.md:91`「主机窗口失去焦点时对仍按下的键合成释放」），本 ADR 改由服务器合成，客户端收到的结果相同，合成释放只在服务器一处产生、带 `synthetic`。

#### 主线程与窗口库（决策项 H3）

51. **主线程与服务器事件循环：窗口线程式（负责人已定（Q15，2026-11-16）；服务器单线程负责人已定，B30；“窗口线程不是服务器的线程”是读法，随 Q15 确认，ADR-0033 加注记）。**

    - 已定：
      - B30：`docs/decisions/0033-kosmo-long-term-plan.md:308`「显示服务器至少到 R04 用单线程事件循环加优先队列与分片合成」。
      - 研究：
        - `docs/research/kosmo-target/i-platform-integration.md:324`「主线程：macOS 的窗口系统要求在主线程处理事件，服务器的单线程事件循环（B30）要与窗口库的事件循环协调，由显示栈设计 ADR 写定。」
        - 风险 `docs/research/kosmo-target/i-platform-integration.md:344`「主线程约束可能迫使服务器在主机上的事件循环与设备上不同。」
      - 决策 33 第 3 点：根的 `wait` 是服务器唯一会阻塞的调用，嵌套后端怎样合进一次等待由本条写定。决策 30 第 1 点：服务器的全部模块在一个线程上。
      - 设备上的设备服务在另外的进程：`docs/decisions/0049-krepi-display-input-connections.md:47`「显示按显示引擎分进程，各运行一个显示设备服务」。
      - 三个候选库的线程要求（测量，逐候选见候选表 H3 的事实表）：
        - W1：`winit@0.30.13:src/event_loop.rs:83`「***For cross-platform compatibility, the [`EventLoop`] must be created on the main thread,」；`softbuffer@0.4.8:src/backends/cg.rs:135`「// `NSView`/`UIView` can only be accessed from the main thread.」
        - W2：minifb 在 Rust 一侧不检查线程，macOS 上直接调 AppKit（`minifb@0.29.0:src/native/macosx/MacMiniFB.m:454`「event = [NSApp nextEventMatchingMask:NSEventMaskAny untilDate:[NSDate distantPast] inMode:NSDefaultRunLoopMode dequeue:YES];」），按上引 softbuffer 注释所说的 AppKit 规则也只能在主线程用（未在本机试）；取事件只有不阻塞的 `update()`（`minifb@0.29.0:src/lib.rs:513`「pub fn update(&mut self) {」），没有带截止的等待与跨线程唤醒。
        - W3：`sdl3-sys@0.7.3+SDL-3.4.20:src/generated/init.rs:224`「/// [`SDL_INIT_VIDEO`] implies [`SDL_INIT_EVENTS`], should be initialized on the main thread」；`SDL_WaitEventTimeout` 只在主线程调用（`sdl3-sys@0.7.3+SDL-3.4.20:src/generated/events.rs:2724`「/// This function should only be called on the main thread.」），`SDL_PushEvent` 可从任意线程调用（`sdl3-sys@0.7.3+SDL-3.4.20:src/generated/events.rs:2767`「/// It is safe to call this function from any thread.」）。
    - 规则：
      1. **主线程归窗口库。** 嵌套服务器程序（`kosmo-server-host` 的程序入口，决策 55）启动时：
         - 先建服务器线程，服务器的事件循环在它上面运行；它是唯一执行服务器模块的线程（决策 30 第 1 点照旧）。
         - 再把主线程交给窗口库的事件循环。W1 即 `run_app`。
      2. **窗口线程只做窗口的事。** 它开关窗口、显示帧，把主机事件转成 `HostEvent` 放进一个有界队列，并唤醒服务器的等待。它不读写服务器的任何状态。
      3. **两个方向的交接。**
         - 服务器到窗口线程：`present` 把帧复制进窗口一侧持有的缓冲，每个窗口至多一帧待显示，然后唤醒窗口的事件循环。W1 经 `EventLoopProxy::send_event`：`winit@0.30.13:src/event_loop.rs:567`「pub fn send_event(&self, event: T) -> Result<(), EventLoopClosed<T>> {」。
         - 窗口线程到服务器：`HostEvent` 进有界队列，再经主机传输给的唤醒句柄（决策 54 第 6 点）使根的 `wait` 返回 `Ready`。
         - 所以服务器仍只在根的 `wait` 一处阻塞，主机的套接字与窗口事件在同一次等待中。`HostWindow` 的真实实现就是服务器线程一侧的这个句柄。
      4. **停止。** 窗口线程收到 `CloseRequested` 后，经同一队列通知服务器。服务器结束事件循环、关闭全部会话（客户端得到断开），线程退出后主线程结束窗口库的事件循环。
      5. **B30 的读法。** 窗口线程是端口实现的一部分，相当于设备上另外的设备服务进程（上引 ADR-0049 决策 2）。它不执行服务器的模块，所以服务器仍是单线程事件循环。
    - 理由：
      - 服务器在三种后端上同形：无头、嵌套、krepi 都只在根的 `wait` 阻塞，研究担心的“主机上的事件循环与设备上不同”不出现。
      - 三个候选库都能这样用：W1 用 `run_app` 加代理唤醒，W2 在窗口线程中按固定频率调 `update()`，W3 用 `SDL_WaitEventTimeout` 加 `SDL_PushEvent`。
      - 主线程的约束只落在程序入口一处。
    - 不采纳的做法：泵取式与回调式，代价见候选表。

52. **主机窗口库：W1 winit 0.30.13 加 softbuffer 0.4.8，Linux 只开 x11（负责人已定（Q14，2026-11-16），W1；三个候选一并测为负责人已定，开工 Q6）。**

    - 已定：
      - 候选与版本：`progress/history/kosmo/2026-11-15-f00-t03-start.md:32`「W3 研究不推荐，负责人定一并测（Q6）」，同行「版本在起草期间不追新，安全公告与构建失败除外。」
      - B20：`docs/decisions/0033-kosmo-long-term-plan.md:298`「禁止编译 C/C++ 或在构建时下载的构建脚本，例外逐个审查；按目标平台集合求值」。
      - 执行：kosmo 的 deps 一步对构建脚本的判法。
        - `kosmo@760285d:CONTRIBUTING.md:457`「- the package declares `links`, which usually names the native library that its」
        - `kosmo@760285d:CONTRIBUTING.md:460`「- they include `cc`, `cmake`, `cxx-build` or `autotools`, which compile C or」
        - `kosmo@760285d:CONTRIBUTING.md:462`「bindings to C headers, or `pkg-config`, `vcpkg` or `system-deps`, which look」
      - 许可的旧写法也要例外：`kosmo@760285d:CONTRIBUTING.md:420`「case, such as `Or`; and the legacy form of crates.io with `/`, such as」。
      - 风险已登记：`docs/decisions/0033-kosmo-long-term-plan.md:430`「找不到满足许可与构建脚本规则的候选时按 TS-07 第 8 项交负责人」。
      - 下游的停止条件：`plans/kosmo-0.1.md:326`「窗口库的闭包或构建脚本不满足 B20 时按 TS-07 第 8 项停止交负责人」。
    - 规则：
      1. **所选。** `kosmo-server-host` 的直接外部依赖恰为两项：
         - `winit = "=0.30.13"`，`default-features = false`，特性 `rwh_06`、`x11`；
         - `softbuffer = "=0.4.8"`，`default-features = false`，特性 `x11`、`x11-dlopen`。

         macOS 一侧不需要特性。
      2. **闭包**，按 deps 一步的口径：Linux 47 个，macOS 44 个，并集 74 个，只在集合外平台出现的 87 个不列入。按实际构建的特性解析是 64 个：`cargo metadata` 的解析把弱依赖特性（`dep?/feat`）带出的可选依赖也算在内，kosmo 的 deps 一步按前者（`kosmo@760285d:CONTRIBUTING.md:272`「Normal, build and dev dependencies all count, optional dependencies of members」），放行清单的条数以前者为准。数字是 2026-11-16 的解析，`kosmo/0.1/F08/T05` 开工时按当时的解析写入开工记录。
      3. **例外。** `display/` 的放行清单要 7 条，负责人在 Q14 选 W1 即批准这 7 条，逐个审查随之完成（Q14 的题面写明；B20 的读法见本点末，负责人已定（Q14，2026-11-16））：

         | 包 | 例外 | 事实 | 理由（写入放行清单） |
         | --- | --- | --- | --- |
         | objc-sys 0.3.5 | links | 声明 `links = "objc_0_3"`，只在 macOS 链接系统的 libobjc：`objc-sys@0.3.5:build.rs:126`「println!("cargo:rustc-link-lib=dylib=objc");」 | macOS 自带的 Objective-C 运行库，窗口系统的绑定都要它；不编译 C，不下载 |
         | x11-dl 2.21.0 | 原生代码（pkg-config） | pkg-config 只读 libdir，读不到记为 None：`x11-dl@2.21.0:build.rs:35`「let libdir = match pkg_config::get_variable(pcname, "libdir") {」；在 Linux 上链接 libdl：`:52`「println!("cargo:rustc-link-lib=dl");」 | X11 库在运行时以 dlopen 载入；构建时不要 X11 的开发包 |
         | tiny-xlib 0.2.5 | 原生代码（pkg-config） | dlopen 特性下只读 libdir：`tiny-xlib@0.2.5:build.rs:55`「if env::var_os("CARGO_FEATURE_DLOPEN").is_some() {」 | 同上 |
         | bitflags 1.3.2 | 许可 | `MIT/Apache-2.0`，只在 macOS | 旧写法，读作 `MIT OR Apache-2.0` |
         | foreign-types 0.5.0 | 许可 | 同上 | 同上 |
         | foreign-types-macros 0.2.4 | 许可 | 同上 | 同上 |
         | foreign-types-shared 0.3.1 | 许可 | 同上 | 同上 |

         闭包中其余 10 个带构建脚本的包，deps 一步不报。它们只探测 rustc 的版本或输出 cfg，不编译 C/C++，不在构建时下载（读码，`prototype/out/b20-w1-x11.txt`）。

         读法（B20 与 deps 一步，负责人已定（Q14，2026-11-16））：deps 一步按构建依赖判定，没有编译 C 的包也报，例如 wayland-backend 的 cc 只在 `log` 特性下用（`wayland-backend@0.3.17:build.rs:5`「if std::env::var("CARGO_FEATURE_LOG").ok().is_some() {」），x11-dl 与 tiny-xlib 的 pkg-config 只读 libdir。B20 写的是“禁止编译 C/C++ 或在构建时下载的构建脚本，例外逐个审查”；本 ADR 读作上表 7 条随 Q14 的回答完成逐个审查，所以 `plans/kosmo-0.1.md:326`「窗口库的闭包或构建脚本不满足 B20 时按 TS-07 第 8 项停止交负责人」只在出现表外例外时触发。
      4. **Linux 的系统库。**
         - 构建时：不要 X11 的开发包，只链接 libdl。
         - 运行时以 dlopen 载入：libX11.so.6、libXcursor.so.1、libX11-xcb.so.1、libXi.so.6（winit 打开这四个库：`winit@0.30.13:src/platform_impl/linux/x11/xdisplay.rs:71`–`:74`；库名在 x11-dl 中，如 `x11-dl@2.21.0:src/xlib.rs:25`「x11_link! { Xlib, x11, ["libX11.so.6", "libX11.so"], 767,」）；libxkbcommon.so.0 与 libxkbcommon-x11.so.0；libxcb.so.1（明细与出处见工件目录中的 `draft/D4-hostlibs-measured.tsv`）。
         - 托管 runner：Ubuntu noble 有这些库与 xvfb 的包；xvfb 的 noble 页列出 arm64 构建（2:21.1.12-1ubuntu1，2026-11-16 取）。其余库的 arm64 构建与 runner 镜像是否预装未核实，由 `kosmo/0.1/F08/T05` D3 写入开工记录。
      5. **macOS。** 本机核对：构建通过，没有开窗。开窗由 `kosmo/0.1/F08/T05`、`kosmo/0.1/F07/T01` D5 本机核对，不作收据。
      6. **Wayland。** Linux 一侧 0.1 只开 x11，在 Wayland 桌面上经 XWayland 运行（各桌面未核实）。以后要原生 Wayland 时，加 `wayland` 与 `wayland-dlopen` 两个特性。按 w1-min 的测量，闭包多 26 个，原生代码例外多 2 个（wayland-backend、wayland-sys），许可例外多 3 个。这些要负责人另批。
      7. **版本。** 本 ADR 冻结的是上述版本与特性。以后升级按放行的规则办理。升级后需要本表之外的例外时，`kosmo/0.1/F08/T05` 或当时的任务按 TS-07 第 8 项交负责人。
    - 理由：
      - 三个候选中只有 W1 的构建脚本不编译 C、不在构建时下载，B20 在实质上满足，所要的例外都是“查找或链接操作系统自带的库”。
      - 它的键码按物理位置，带重复标志与焦点事件，决策 43 第 6 点与决策 50 的归一可以照写。事件循环可以阻塞并由别的线程唤醒，合决策 51。
      - Linux 一侧以 dlopen 取库，构建时不要开发包，托管 runner 上可以用 Xvfb。
      - x11 与 wayland 都开的闭包多 26 个、例外多 5 条，Xvfb 又只给 X11，所以 0.1 只开 x11。
      - 代价：闭包最大，有 7 组同名多版本：bitflags、objc2、objc2-foundation、objc2-quartz-core、rustix、linux-raw-sys、syn。winit 0.31 将改 API（`docs/research/kosmo-target/i-platform-integration.md:343`「winit 0.31 的 API 变化。」）。

#### 按 crate 放行（决策项 H5）

53. **窗口库只由嵌套后端 crate 直接依赖、按 crate 放行（负责人已定，A7 子项 (b)；包名与落实为规则推出，负责人已定（Q23 第 4 项，2026-11-16））。**

    - 已定：
      - `docs/decisions/0033-kosmo-long-term-plan.md:197`「主机窗口库只在嵌套后端 crate 的放行项中」，同行「服务器中纯核心之外的部分与主机后端只许按 crate 放行的少数包（子项 (b)）」。
      - kosmo 已写：`kosmo@760285d:docs/architecture.md:764`「layout table allows for each of them, and a host window library only in the」，`:765`「nested backend crate.」。
      - 下游：`plans/kosmo-0.1.md:326`「`display/` 中只有本 crate 直接依赖窗口库（布局检查的负例 1 个）」。
      - crate 表：`plans/kosmo-0.1.md:153`「`kosmo-server-host`（D3，窗口库只在这里，`kosmo/0.1/F08/T05`）」。
    - 规则：
      1. 本 ADR 所称的窗口库是 `winit` 与 `softbuffer` 两个包（Q14 取 W1）。`display/` 中只有 `kosmo-server-host` 的放行项含它们，其他 crate 不直接依赖它们；`framework/` 与 `desktop/` 的闭包不含它们。
      2. 没有 crate 依赖 `kosmo-server-host`：它在 D3，是程序与后端。窗口库的闭包只经它进入 `display/` 的锁文件与放行清单，决策 52 的 7 条例外写在 `display/` 的放行清单中。
      3. `kosmo-server-host` 的直接外部依赖只有这两项。它要用的套接字、共享内存与唤醒经同层依赖 `kosmo-server-headless` 取得（决策 55），所以主机传输的包（决策 54）不进它的放行项。
      4. 布局检查的负例（`kosmo/0.1/F08/T05` D1）以第 1 点的包名为准。检查怎样知道包名，由该任务定（交该任务，见“执行与证据”）。
    - 理由：照已定规则落实。把主机传输放在另一个 crate，使嵌套后端的放行项只有窗口库，审查时窗口库的闭包与系统接口包分开看。

#### 主机传输（决策项 H4）

54. **主机上分进程时缓冲的传法：共享内存加描述符传递，服务器一端用 rustix，客户端一端以手写 FFI 放在 `kosmo-client`（负责人已定（Q16，2026-11-16），H4-a；客户端一端的写法负责人已定（Q17，2026-11-16），重问后取手写零依赖）。**

    封存的语义是提交时复制，属 L9，由决策 28 定；本条只写它在主机上的实现。

    - 已定：
      - 任务行：`plans/kosmo-0.1.md:209`「主机上客户端与服务器分进程时缓冲的传法写 macOS 与 Linux 的实现方式」。
      - 研究：`docs/research/kosmo-target/s-display-server.md:437`「主机上客户端与服务器分进程时缓冲的传法（共享内存的映射与封存），显示栈设计 ADR 要分别写 macOS 与 Linux 的做法，以及是否需要 `unsafe` 或新的外部包。」
      - 研究的写法只作起点：`docs/research/kosmo-target/i-platform-integration.md:494`「主机传输（研究的建议）：UNIX 域套接字加共享内存（Linux 的 memfd、macOS 的 `shm_open`），模拟 krepi 的语义：调用与回复、合并的通知、共享内存中的单生产者单消费者队列、以描述符传递模拟 capability 转授、以发送方关闭描述符模拟 move 语义。」
      - 传输端口要有带截止的等待：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:254`「单线程，`wait` 以同一截止调用传输端口的带截止等待」。
      - IF-23 的传输由 krepi 提供：`docs/architecture/interfaces.md:33`「传输与对端身份由 system 提供」。主机传输只是它在 krepi 之前的替身。
      - 其余决策的要求：决策 4 规定内存对象随调用恰好附带一个；决策 12 与决策 47 第 5 点列了传输的要求；决策 28 第 3、4 点规定复制只经一处、读取失败是返回值而不是信号；决策 47 写了两端的方法。
      - 标准库做不到：描述符传递在 1.99.0 不稳定，而且只在 Linux 一类目标上（决策 28 所引 `rust-src@1.99.0:library/std/src/os/unix/net/mod.rs:31`、`:32`）；标准库也没有 `mmap` 与 `poll`。
      - 客户端一端能放在哪里，受两条已定规则限制（放置见决策 55）：
        - `kosmo-client` 零外部依赖：`plans/kosmo-0.1.md:325`「`kosmo-client` 是导出 crate，直接外部依赖为 0」。
        - 框架的两个后端是核心库、不许 `unsafe`（负责人已定，ADR-0045 决策 26 第 6 点）：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:227`「`kosmo-platform` 与两个后端写 `#![forbid(unsafe_code)]`，不标纯核心。」；kosmo 已写 `kosmo@760285d:docs/architecture.md:1263`「- `kosmo-platform` and both backends read no files and are core libraries; they」。
    - 规则：两个平台的做法如下表。表中的“本机核对”出自 `prototype/out/shm-probe-macos.txt` 与 `prototype/out/fdkind-probe-macos.txt`（后者见原型 `README.md` 第 4 节）。

      | 项 | Linux | macOS |
      | --- | --- | --- |
      | 连接 | `AF_UNIX`、`SOCK_STREAM` | 同左。`SOCK_SEQPACKET` 不可用，本机核对：「socketpair_seqpacket: errno 43 (Protocol not supported (os error 43))」 |
      | 帧的边界 | 每条传输消息是定长的头（种类、长度、计数，见第 4 点）加一个 L8 帧；按长度分帧，长度不超过 L8 的 `MAX_FRAME` | 同左 |
      | 建内存对象（客户端，`create_memory(len)`） | `memfd_create(MFD_CLOEXEC \| MFD_ALLOW_SEALING)`，`ftruncate(len)`，再加 `F_SEAL_SHRINK \| F_SEAL_GROW \| F_SEAL_SEAL`（决策 28 所引 man-pages） | `shm_open(O_CREAT \| O_EXCL \| O_RDWR, 0600)`，名字取短而唯一的值，随即 `shm_unlink`，再 `ftruncate(len)` 一次。本机核对只覆盖生产者仍持有读写映射的情形：这时缩小与扩大都返回「errno 22 (Invalid argument (os error 22))」，大小仍为 262144；生产者解除映射之后（或从未映射时）能否缩小，未核实（风险第 11 条） |
      | 客户端写像素（`memory_mut`） | `mmap(PROT_READ \| PROT_WRITE, MAP_SHARED)` 一次 | 同左 |
      | 传递（随 `CreateBuffer` 的调用） | 内存对象的描述符以 `SCM_RIGHTS` 附在该调用消息上，每次恰好一个（决策 4） | 同左，本机核对：「sendmsg_scm_rights: ok」 |
      | 服务器的核对 | `F_GET_SEALS` 须含 `F_SEAL_SHRINK`，否则回 `InvalidArgument`（决策 28）；`fstat` 的大小不小于 `stride × height`（决策 4）。封存只有 memfd 能加（man-pages `F_ADD_SEALS(2const)`「Currently, file seals can be applied only to a file descriptor」），所以这一核对同时排除了普通文件 | 描述符须是 POSIX 共享内存对象，且 `fstat` 的大小不小于 `stride × height`；不合回 `InvalidArgument`。只核对大小不够：客户端可以改传一个普通文件，再把它截短，服务器读映射时收到 SIGBUS，本机核对「regular_child_read_after_shrink: signal 10」。本机上共享内存对象的 `fstat` 没有文件类型位，普通文件是 `S_IFREG`：「shm_fstat: st_mode 0o600, S_IFMT bits 0o0, is S_IFREG false, size 262144」。以“没有文件类型位”判定是本机观察，不是文档写明的保证（未核实） |
      | 服务器映射 | `mmap(PROT_READ, MAP_SHARED)` 一次，随即关闭描述符；`drop_memory` 时解除映射 | 同左。生产者关闭之后映射仍可读，本机核对：「child_read_after_producer_close: exit 0」 |
      | 复制（`copy_rows`，决策 28 第 3 点） | 从只读映射逐字读进服务器的私有字节，先核对矩形与步长在对象之内，越界回 `CopyFault`。通过上一行核对的对象不能缩小，所以读取不会因对方的改动而收到信号 | 同左 |
      | 等待（服务器） | 进程的全部描述符（监听、各会话、唤醒、控制连接）放进一次 `poll(2)`，超时取自截止。套接字都不阻塞；写不进的字节留在该连接的待发队列，等可写再发，服务器不因写而阻塞 | 同左。本机核对：「poll_after_send: returned 1 revents 0x1」 |
      | 等待（客户端） | 只有一个连接：标准库的 `UnixStream` 加读超时，超时取自截止 | 同左 |
      | 对端已关闭 | 发送带 `MSG_NOSIGNAL`，得到 `EPIPE` | 套接字设 `SO_NOSIGPIPE`，本机核对：「send_to_closed_peer: errno 32 (Broken pipe (os error 32))」 |

      1. **服务器一端：系统接口包 rustix。** 服务器一端（`kosmo-server-headless`，决策 55）用 `rustix = "=1.1.6"`，`default-features = false`，特性按原型所测为 `std`、`net`、`mm`、`shm`、`fs`、`event`（服务器不建对象，`shm` 可由 `kosmo/0.1/F08/T04` 去掉）。
         - rustix 以安全的接口给出：
           - 收描述符：`rustix@1.1.6:src/net/send_recv/msg.rs:181`「ScmRights(AncillaryIter<'a, OwnedFd>),」
           - 查封存：`rustix@1.1.6:src/fs/fcntl.rs:57`「pub fn fcntl_get_seals<Fd: AsFd>(fd: Fd) -> io::Result<SealFlags> {」
           - `poll`：`rustix@1.1.6:src/event/poll.rs:45`
         - 只有映射要 `unsafe`：`rustix@1.1.6:src/mm/mmap.rs:87`「pub unsafe fn mmap<Fd: AsFd>(」。服务器一端的 `unsafe` 只在两处：只读映射、`copy_rows` 读映射内存，各成一个模块，单独审查。
         - 闭包按 deps 一步的口径：Linux 5 个、macOS 4 个、并集 5 个（rustix、linux-raw-sys、bitflags、libc、errno）；实际构建时 Linux 上为 rustix、linux-raw-sys、bitflags，macOS 上为 rustix、libc、errno、bitflags。都没有构建脚本例外与许可例外（`prototype/out/exceptions.txt`）。这 5 个都在 W1 所选组合的闭包中：`kosmo/0.1/F08/T04`（队列第 29 位）加入主机传输时 `display/` 的放行清单先多这 5 个，`kosmo/0.1/F08/T05`（第 30 位）加窗口库时不因主机传输再多。
         - 不用 libc：libc 只有 1 个包，但描述符传递的辅助数据要手算 `CMSG_*`，每个系统调用都是 `unsafe`，`unsafe` 会散在 `kosmo-server-headless` 的多处。
      2. **客户端一端：在 `kosmo-client` 中以手写 FFI 实现。** `kosmo-client` 零外部依赖、框架后端不许 `unsafe`（上引两条已定规则），所以客户端一端不能用 rustix 或 libc，也不能放进 `kosmo-backend-display`（决策 55）。
         - 连接、读写与带超时的等待用标准库的 `UnixStream`（`std::os::unix::net`）；错误码经 `std::io::Error::last_os_error()` 取得，不另声明 `errno`。
         - 以 `extern "C"` 声明标准库缺的调用：Linux 的 `memfd_create`、`fcntl`（加封存）、`ftruncate`、`mmap`、`sendmsg`；macOS 的 `shm_open`、`shm_unlink`、`ftruncate`、`mmap`、`sendmsg`。
         - `msghdr`、`cmsghdr` 与辅助数据的对齐两种系统不同，各写一份 `repr(C)` 布局：Linux（glibc）的长度字段是 `size_t`（`libc@0.2.191:src/unix/linux_like/linux/gnu/mod.rs:74`「pub msg_controllen: size_t,」），按 `usize` 对齐（`libc@0.2.191:src/unix/linux_like/mod.rs:1770`「(len + size_of::<usize>() - 1) & !(size_of::<usize>() - 1)」）；macOS 是 `socklen_t`（`libc@0.2.191:src/unix/bsd/mod.rs:98`「pub msg_controllen: crate::socklen_t,」），按 4 字节对齐（`libc@0.2.191:src/unix/bsd/apple/mod.rs:4480`「const fn __DARWIN_ALIGN32(p: usize) -> usize {」）。macOS 一侧的布局没有 CI，只有本机核对。
         - 这些声明、调用与读写映射在一个只于 Linux 与 macOS 编译的模块中（`cfg(any(target_os = "linux", target_os = "macos"))`），单独审查；`kosmo-client` 的 trait、进程内实现与其余模块不用 `unsafe`。`framework/` 的放行清单不增加。
         - 手写的依据与做法（负责人已定（Q17，2026-11-16）：先答「客户端用 rustix」，重问后答「手写零依赖」，以重问为准）：负责人“用维护良好、精确锁定的包，不手写通用功能”的规则在本 ADR 中只有这一处已定的例外。理由是导出 crate 没有直接外部依赖，这由 ADR-0033 决策 21 写定，属 L11（`docs/decisions/0033-kosmo-long-term-plan.md:198`「导出 crate 没有直接外部依赖」），`kosmo/0.1/F08/T04` D4 照此冻结；改用包要改 L11，不在本 ADR 之内。手写的部分照三条写：FFI 单独成上一条所说的模块；`repr(C)` 布局以编译期断言核对大小与字段偏移，对照系统头文件；按级 2 评审（`docs/decisions/0033-kosmo-long-term-plan.md:352`「设备端口与客户端传输端口」）。其余各处照规则用包，或不属通用功能：服务器一端用 rustix（第 1 点），像素摘要用 SHA-256 的包（决策 49）；`kosmo-proto` 的编解码与传输一级的计数、取消消息是 kosmo 自己的格式。
      3. **一个内存对象只传一次。** 客户端保留自己的描述符与映射。服务器在会话中以内存对象的句柄指代它（决策 4），之后的提交只是普通的队列帧，不带描述符。会话结束时服务器解除全部映射。
      4. **计数随帧。**
         - 客户端到服务器的消息头带客户端已取走的事件数 `events_taken`。所以服务器读到一条请求时，已能看到这次取走（决策 12 第 6 点与决策 47 第 5 点的要求）。
         - 服务器到客户端的消息头带服务器已取走的请求帧数。客户端据此与 `C_R` 算出 `QueueFull`。
         - 服务器在一轮中取走请求而没有别的消息要发时，发一条只带计数的确认，同一轮至多一条。计数是累计值，所以待发队列中至多留一条未发出的确认，新的一条替换它。
         - 客户端一端同样：取走了事件而没有别的消息要发时，在 `wait` 阻塞之前发一条只带计数的确认（规则推出：决策 47 第 3 点“取走即计入服务器可读的读位置”、决策 12 第 6 点）；否则只读事件、不发请求的客户端会让服务器误判事件队列已满而进入溢出，也看不到 `Overflow` 被取走。
         - 每会话一个回复槽（决策 12 第 4 点）。
         - 两个方向都有界：服务器一个连接的待发队列至多是事件环的 `C_E + R` 条、一条回复与一条确认，客户端不读时服务器的内存不增长；服务器读入的未处理请求帧超过 `C_R` 时，客户端已越过 `QueueFull`，按协议违规处理（决策 12 第 7 点）。
      5. **截止。** 客户端的 `call` 与 `wait` 把截止换成套接字的读超时，服务器的根 `wait` 换成 `poll` 的超时。超时是截止减去注入时钟的当前读数：嵌套与生产运行时由程序入口注入真实的单调时钟，`kosmo-client` 自己不构造它（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:158`「真实时钟只在边界 crate 中构造」，`kosmo-client` 只登记本地套接字与共享内存，决策 55 第 2 点）；逐步模式下截止是虚拟的（决策 56 第 2 点）。
      6. **唤醒句柄。** 主机传输的服务器一端给出一个可在别的线程调用的唤醒句柄，内部是一对本地套接字中的写端。嵌套后端的窗口线程经它唤醒根的 `wait`（决策 51 第 3 点）。
    - 理由：
      - 做法与决策 4、12、28、47 的假设一致：内存对象随调用附带，复制函数在传输的服务器一端，服务器只读一次映射。
      - 主机上以描述符传递模拟 capability 的转授，与设备上的形状相近（研究第 494 行）。
      - 服务器程序单线程，靠 `poll` 等任一来源，不另起线程。
      - 服务器一端所需的包都在 W1 的闭包中，没有构建脚本例外；客户端一端不加包，`kosmo-client` 仍零依赖。
      - macOS 上共享内存对象能否被缩小，本机核对只回答了生产者仍持有映射的情形：这时定了大小之后不能再改。服务器另核对描述符是共享内存对象，在这一情形下 `copy_rows` 不会因对方缩小对象而收到信号，所以不取 Mach 内存条目的退路（决策 28 第 4 点与候选表 C6-a 的 macOS 一栏照此写）。生产者先解除映射再缩小的情形没有测：若能缩小，恶意的本机客户端可使服务器读映射时收到信号而结束（风险第 11 条，复核条件第 17 条）。
      - 与 H4-b 相比：H4-b 两端都没有 `unsafe`，但服务器要按连接起读写线程，每次提交多两次整缓冲的复制，主机上也没有描述符传递（候选表）。本 ADR 认为把 `unsafe` 限在两个 crate 中单独审查的模块里，换来服务器单线程、提交不复制像素、与设备上的形状相近，更合主机传输的用途；`kosmo/0.1/F08/T04` 本来就按级 2 评审（客户端传输端口，B74）。这是取舍，负责人在 Q16 取了 H4-a。
    - 代价：
      - `unsafe` 在两个 crate：服务器一端两处（rustix 的映射与读映射内存），客户端一端一个模块（手写的系统调用声明、两种系统的 `msghdr` 布局与读写映射）。客户端一端在 A1 的导出 crate `kosmo-client` 中，macOS 一侧的布局只有本机核对。
      - `kosmo-client` 要登记为边界（决策 55 第 2 点），不再是默认的核心库。
      - Linux 与 macOS 建内存对象与核对的路径不同；macOS 上判定共享内存对象靠本机观察（未核实），大小不能再改只在生产者仍持有映射时核对过。

55. **主机传输的放置、会合点、身份与程序入口（放置为规则推出，客户端一端的写法负责人已定（Q16、Q17，2026-11-16）；会合点、身份、程序入口与交付任务负责人已定（Q23 第 5 项，2026-11-16））。**

    - 已定：
      - `kosmo-client` 零依赖：`plans/kosmo-0.1.md:325`「`kosmo-client` 是导出 crate，直接外部依赖为 0」。
      - `kosmo-server` 写 `forbid(unsafe_code)`：决策 28 第 3 点。
      - 框架的两个后端是核心库、写 `#![forbid(unsafe_code)]`（负责人已定）：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:227`「`kosmo-platform` 与两个后端写 `#![forbid(unsafe_code)]`，不标纯核心。」；后端对传输泛型：`kosmo@760285d:docs/architecture.md:1342`「generic over the transport. It is single-threaded: `wait` calls the」。
      - crate 集合固定：`docs/decisions/0033-kosmo-long-term-plan.md:198`「0.1 共 29 个 crate（`desktop/` 3、`framework/` 15、`display/` 11）」。
      - L5 的登记：
        - `kosmo` 程序的类别已写定：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:159`「边界为 `kosmo`（标准流、参数、退出码、真实时钟）」；其余由建 crate 的任务登记：同行「其余由创建它的任务登记」。
        - 预期边界：同行「预期边界：`kosmo-server-host`、`kosmo-testkit` 与承载主机传输和进程入口的 crate」；kosmo 已写：`kosmo@760285d:docs/architecture.md:828`「`kosmo-testkit` and the crates of the host transport and process entry are」，`:829`「expected to be boundary crates.」
      - 不进核心库：`kosmo@760285d:docs/architecture.md:811`「- External window, terminal, async-runtime, `libc` and system font discovery」。
      - 方向：`kosmo@760285d:docs/architecture.md:754`「facade `kosmo-sdk` and the client library, and on no crate of `display/`.」。
      - 模拟身份：`plans/kosmo-0.1.md:324`「会话建立时从模拟的认证身份取身份」。
      - 跨进程的下游：
        - `plans/kosmo-0.1.md:325`「对无头服务器：建立会话、建 surface、提交缓冲、收输入事件与焦点进入和离开」
        - `plans/kosmo-0.1.md:325`「进程内通道实现（确定、时间可注入）与主机传输（按显示栈 ADR）通过客户端一侧一致性套件」
      - 队列：`kosmo/0.1/F08/T04` 第 29 位、`kosmo/0.1/F08/T05` 第 30 位（`plans/kosmo-0.1.md:389`、`:390`）；`kosmo/0.1/F08/T05` 只依赖 `kosmo/0.1/F08/T03`（`plans/kosmo-0.1.md:326`）。
      - 决策 47 第 1 点的读法：客户端库与服务器不能链进同一进程，真实的客户端与服务器只经主机传输在两个进程之间相连。
    - 规则：
      1. **放置。**
         - 服务器一端、无头服务器程序与逐步模式（决策 56）在 `kosmo-server-headless`（`display/` D3）。`kosmo-server-host` 经同层依赖用它的服务器一端。`kosmo-server` 不含主机传输。
         - 客户端一端在 `kosmo-client`（`framework/` F0，导出），只在 Linux 与 macOS 上编译，零外部依赖（决策 54 第 2 点）。它的 trait 与进程内实现不变。
         - `kosmo-backend-display` 照旧是核心库、写 `forbid(unsafe_code)`，对传输泛型，不含主机传输。
         - `kosmo` 程序以 `kosmo-client` 的构造函数建立主机传输的客户端一端（`desktop/` 可以直接依赖客户端库，上引第 754 行），注入它构造的真实时钟，交给经 `kosmo-sdk` 取得的显示服务器后端。`kosmo-sdk` 怎样再导出后端的构造由 `kosmo/0.1/F08/T04` 定。
      2. **平台边界的登记（L5）。** 由建 crate 的任务按本条的类别登记：
         - `kosmo-client`（`kosmo/0.1/F08/T04` 建）：本地套接字与共享内存；
         - `kosmo-server-headless`（`kosmo/0.1/F08/T03` 建）：本地套接字、共享内存，以及程序入口的参数、环境与退出码。主机传输随 `kosmo/0.1/F08/T04` 加入，类别在建 crate 时就按本条登记；
         - `kosmo-server-host`（`kosmo/0.1/F08/T05` 建）：窗口库、线程、真实时钟，以及程序入口的参数、环境、退出码与子进程；
         - `kosmo` 程序不加类别：它只以参数取得会合点（第 6 点），真实时钟本已登记。
      3. **交付任务。** 主机传输两端、无头服务器程序的入口与逐步模式（决策 56）随 `kosmo/0.1/F08/T04` 交付，因为它的 D1 要主机传输通过客户端一侧套件，D2 要对另一个进程中的无头服务器运行。`kosmo/0.1/F08/T03` 只交服务器一端的进程内实现（决策 47 第 6 点）。由 `kosmo/0.1/F08/T04` 的开工记录写明，判据不改。嵌套服务器程序接受客户端，用的是 `kosmo/0.1/F08/T04` 已交付的服务器一端：它排在 `kosmo/0.1/F08/T05` 之前；两者都要的运行（`kosmo/0.1/F07/T01` D5）依赖两者。不取由 `kosmo/0.1/F08/T03` 交付程序入口的写法：该任务的判据都在进程内（决策 49 第 1 点），没有主机传输的服务器一端，单独的程序入口没有对端可接；两种写法都不改判据。
      4. **会合点。**
         - 服务器在启动参数给出的路径上监听；嵌套服务器不给路径时，取每用户运行目录中的缺省路径（Linux 的 `$XDG_RUNTIME_DIR`，macOS 的 `$TMPDIR`），退出时删除。
         - 另一个路径 `<路径>.shell` 只给外壳。
         - 客户端以参数得到路径，不读环境变量。
         - 测试为每个用例取临时目录中唯一的路径。
      5. **主机上的身份。**
         - 对端身份 `PeerId` 按接受的次序分配。
         - 角色按连接所经的路径：经 `.shell` 的会话以外壳的身份建立，其余以应用的身份建立。这就是 `kosmo/0.1/F08/T03` D1 的“模拟的认证身份”。
         - 主机上不核对对端进程的凭据。
      6. **程序入口。** 两个服务器程序都接受监听路径、模拟输出的配置与服务器的 epoch（决策 23 第 1 点：主机上是启动参数）。
         - 无头服务器程序 0.1 只有逐步模式（决策 56），由测试驱动方启动，不启动客户端。
         - 嵌套服务器程序可以在 `--` 之后接一个客户端命令：服务器把 `--display <路径>`（暂名）附在该命令之后启动它，服务器结束时不等它。
         - `kosmo` 程序启动计算器的子命令（由 `kosmo/0.1/F07/T00` 建）带 `--display <路径>` 时经主机传输连接该服务器，不带时照旧经无头框架运行。这一参数由 `kosmo/0.1/F07/T01` 加入：作为显示服务器的客户端运行在 `kosmo/0.1/F07/T00` 的“不含”之中（`plans/kosmo-0.1.md:308`「作为显示服务器的客户端运行（`kosmo/0.1/F07/T01`）」）。用参数、不用环境变量，是因为 `kosmo` 登记的类别有参数、没有环境（上引 ADR-0043 决策 20）。
         - 运行命令由 `kosmo/0.1/F07/T01` D5 写进 feature 文档。
    - 理由：
      - 放置由已定的约束推出：`kosmo-server` 不得有 `unsafe`；`kosmo-backend-display` 是核心库、不得有 `unsafe`；`kosmo-client` 不得有外部依赖；crate 集合不能加；`kosmo` 程序的登记类别已写定。客户端一端还要能被 `desktop/` 的程序取得、被 `kosmo/0.1/F08/T04` 的客户端一侧套件测到，在这些约束之内只有 `kosmo-client`（以手写 FFI 实现，负责人已定（Q17，2026-11-16），见决策 54 第 2 点）。
      - `kosmo/0.1/F08/T04` 要的另一进程中的服务器只能在 D3 的后端 crate 中，而它不依赖 `kosmo/0.1/F08/T05`、又排在它之前，所以服务器一端在 `kosmo-server-headless`。
      - 以路径区分角色，不要凭据检查，也不要另立协议消息，合“模拟的认证身份”。
    - 不采纳的放法：
      - 客户端一端放在 `kosmo-backend-display`：与 ADR-0045 决策 26 第 6 点（核心库、`forbid(unsafe_code)`，负责人已定）不合，要改 L6。
      - 客户端一端放在 `kosmo` 程序（`desktop/` S2）并用 rustix：`kosmo` 的登记类别由 ADR-0043 决策 20 写定，加本地套接字与共享内存要改 L5；`kosmo/0.1/F08/T04` 的主机传输套件也要搬到 `desktop/`。

56. **两个进程的逐步推进与停止替身的通道（负责人已定（Q23 第 6 项，2026-11-16））。**

    它落实决策 47 第 1 点的读法（客户端与无头服务器在两个进程中）、决策 46 第 5 点的主机替身与决策 49。

    - 已定：
      - 下游：
        - `plans/kosmo-0.1.md:309`「同一事件脚本以 E1 记录注入无头服务器，路由到计算器客户端」
        - `plans/kosmo-0.1.md:309`「两个客户端各有一个运行中的作业」
        - `plans/kosmo-0.1.md:309`「由实现 supervisor 停止请求端口的主机替身调用焦点客户端作业层的取消端口」
        - `plans/kosmo-0.1.md:309`「服务器被杀时客户端得到可区分的错误」
      - 作业层：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:141`「只在持有线程上调用」。
      - 停止请求端口的形状：决策 46，v0 的回报只有受理与被拒。
    - 规则：
      1. **逐步模式。** 无头服务器程序以逐步模式启动时：
         - 不读墙钟，只有虚拟时钟；
         - 只在收到驱动方的命令时前进；
         - 驱动方经一条控制连接发决策 49 的四个命令，连接的路径在启动时给出；
         - 等命令时仍把各连接已到的字节读进该连接的接收缓冲，只读不处理，所以客户端的写不会因套接字的发送缓冲满而卡住（读入的量按决策 54 第 4 点有界）。

         “跑到空闲”这一步的做法：
         - 命令带上客户端在每个会话上已发出的传输消息数。服务器先读到这些消息都已收到，不依赖内核何时交付（本机观察到 `send` 一返回即可读，`prototype/README.md` 第 3 节，但这不是保证）；
         - 再按决策 30、31 的轮做到空闲；
         - 回复本步取走的请求帧数与发出的事件数。
      2. **客户端一端的逐步钩子。** 客户端一端的主机传输在测试构建中可以挂一个逐步钩子，这是该实现的固有方法，不进 `ClientTransport` trait（L10 不变）。挂了钩子时：
         - `call` 发出调用之后不按真实时间阻塞，而是经钩子请驱动方让服务器走一步，再取回复；
         - `wait` 不阻塞；
         - 截止是虚拟的。
      3. **检查点。** 驱动方交替做两件事：
         - 让服务器走一步；
         - 把客户端一侧跑到空闲（ADR-0045 决策 28 第 3 点）。

         直到某一轮两个方向都没有帧移动为止，即服务器取走 0 个请求帧、发出 0 个事件，客户端也没有发出消息。然后按决策 49 第 4 点取记录。

         两个进程都只在命令或钩子之下前进，服务器按会话键的次序轮转（决策 31），所以两次运行相同。一个测试进程中有两个客户端时同样成立：它们的消息在本步之前都已发出。
      4. **停止替身的通道。**
         - 主机上的 supervisor 停止请求端口（决策 46）由 `kosmo-server-headless` 中的替身实现。它把（`PeerId`，范围）变成一条传输一级的“取消”消息，发到该会话的连接上。这条消息不是 L8 的帧。
         - 连接存在时报受理，不存在时报被拒。
         - 客户端一端把它交给进程入口登记的处理者：`kosmo` 程序，或测试的驱动方。处理者在作业层的持有线程上调用 `cancel_session`。这个处理者也是固有方法，不进 trait。
         - 嵌套运行与逐步模式走同一条路。
         - 分工：`kosmo/0.1/F08/T04` 定取消消息与客户端一端的处理者钩子（第 5 点），`kosmo/0.1/F07/T01` 在 `kosmo-server-headless` 中写这一替身、在 `kosmo` 一侧写处理者（决策 46 第 5 点）。
      5. **格式的归属。** 控制连接的命令与传输一级的消息种类（计数确认、取消）都只在主机上，不属 L8。它们的编码由 `kosmo/0.1/F08/T04` 的开工记录与 feature 文档写定，两端照写。
    - 理由：
      - 两个进程逐字节相同，只能让两边都在测试的控制下前进。只靠时间或内核交付的次序，`kosmo/0.1/F07/T01` 的“两次运行相同”没有保证。
      - 停止经会话连接本身送达，`PeerId` 与连接一一对应，不需要另一条通道与身份对照；设备上的取消仍经 supervisor 与作业服务（决策 45）。
    - 不采纳的做法：由内核的交付次序决定“已收到”。它在本机看起来成立，但不是 POSIX 的保证；在负载下两个套接字之间的次序也没有约束。

### D5 暂定、复核与锁定面核对

D5 的复核条件见“复核条件”一节，锁定面核对见“锁定面核对”一节；本节的决策是暂定的范围、ADR-0049 与提案的核对，以及交来的一项对齐与一项读法。

#### 暂定的范围（决策项 R1、R3）

57. **暂定的范围与标记的位置（规则推出，依据 ADR-0033 决策 17、32 与开工 Q4；写法负责人已定（Q24 第 1 项，2026-11-16））。**

    - 已定：`docs/decisions/0033-kosmo-long-term-plan.md:162`「暂定的只是 kosmo 自己的对象模型与线格式，以及受 krepi 一侧硬件结论影响的端口细节」；`progress/history/kosmo/2026-11-15-f00-t03-start.md:34`「受它约束、不标暂定的只有 ADR-0049 决策 1–4 写定、决策 10 列为输入的端口细节」，同行「协议的对象模型与线格式（L8）与 IF-24 中仍由 krepi 定的细节照旧暂定。」；隔离的目的 `plans/kosmo-0.1.md:109`「协议只把核心的状态投影到线格式」。
    - 规则：

      | 决策 | 暂定 | 依据 |
      | --- | --- | --- |
      | 1–18（L8，含外壳扩展的规则 15、16） | 暂定 | kosmo 自己的对象模型与线格式；ADR-0049 写定的端口细节都在 L10，没有一项落在 L8（决策 58） |
      | 19–32（L9） | 不标 | 不是协议，也不是受硬件结论影响的端口细节；改动按锁定面的规则（计划变更或负责人 ADR）。受 L10 暂定细节影响的只有接口点（设备端口的事件与不阻塞的查询、复制函数所在的端口），它们的形状在 L10 |
      | 33（端口的结构） | 不标 | kosmo 自己的结构，不随 krepi 的硬件结论变：读作不在 `plans/kosmo-0.1.md:110` 所说的“受 krepi 一侧硬件结论影响的端口细节”之中（背景第 1 条）。这一读法在开工 Q4 的字面之外，负责人已定（Q24 第 1 项，2026-11-16） |
      | 34、35 中 ADR-0049 写定的六点：每个显示引擎一个实例（一个实例可有多个输出）；每个输入设备一个实例（停止键可在单独的 GPIO 实例）；输出枚举带扫描硬件能做的变换；做不到的旋转由服务器合成；每个输出一个平面；vblank 由设备服务给出（QEMU 上由计时生成） | 不标 | 开工 Q4 |
      | 34、35 的其余（操作、事件、错误与描述字段）、36、37 | 暂定 | IF-24 中仍由 krepi 定的细节与两个持有者的交接 |
      | 38 的分界与第 2 点的旋转 | 不标 | 分界已定（A5 (a)）、ADR-0049 决策 4 |
      | 38 中 v0 端口的形状（第 1 点的“没有模式列表、模式切换与亮度操作”，第 3 点的“不含背光”） | 暂定 | 六点之外的 L10 端口形状；面板电源一类仍由 krepi 定（IF-24），模式切换在目标全集的 S10 |
      | 39–44（L12） | 不标 | 不是协议，也不是受硬件结论影响的端口细节 |
      | 45、46 | 不标 | 已定的停止键路径之内 kosmo 一侧的 trait；supervisor 一侧的 IPC 由 krepi 规定，属另一层。同 33 读作不是受 krepi 硬件结论影响的端口细节，在开工 Q4 的字面之外，负责人已定（Q24 第 1 项，2026-11-16） |
      | 47 | 暂定（随 L8） | 它落实 L8 的传输规则（决策 12） |
      | 48–56（主机形态） | 不标 | 不对应锁定面行（决策 61）；决策 48 照 ADR-0049 写的部分不标暂定；决策 54 第 4 点按 L8 的传输规则计数与分帧，随 L8 修订 |

    - 不算暂定的是所用的已定输入：协议路线（A4 的 (c)：会话即 capability、身份来自对端标签、角色逐项授予、每个对象一行对照）、停止键路径与驱动和服务器的分界。
    - 标记的位置：暂定的 crate 只有 `kosmo-proto`（`plans/kosmo-0.1.md:107`「显示协议 v0 只在 `kosmo-proto`」），外壳扩展的线上定义按 Q9 所选的 A 也在其中；`kosmo-server` 与 `kosmo-client` 不在布局表标暂定，它们中暂定的端口细节写在 feature 文档与 kosmo `docs/architecture.md` 的显示栈一节（D6），由复核条件办理。纯核心不依赖端口类型：端口类型都在 `kosmo-server` 与 `kosmo-client`，三个纯核心不依赖它们（决策 25）。
    - 布局表中 `kosmo-proto` 的暂定条件（`kosmo@760285d:layout.toml:83`「the condition under which the crate stops being provisional; pure-core」）建议写作 “until display protocol v0 is frozen at v0.4.0-dev.1”（英文，不写计划编号），由 `kosmo/0.1/F08/T00` D4 写入。

#### ADR-0049 与提案（决策项 R1、R2、R4）

58. **ADR-0049 的输入与冻结之后的核对（规则推出，依据任务行 D5 与开工 Q3、Q4）。**

    - 已定：`plans/kosmo-0.1.md:209`「开工记录冻结时 `krepi/0.1/F01/T04` 的 ADR 已合入的，以其结论为输入，受它约束的部分不标暂定，所用提交写入开工记录」，同行「冻结之后、本 ADR 送审之前合入的，逐项对照下述复核条件，结果写入 ADR 的风险一节，不合之处各登记一条发现」；ADR-0049 的合并提交在开工基线上，`progress/history/kosmo/2026-11-15-f00-t03-start.md:14`「合并为 `d10c2b0`，在基线上」；`docs/decisions/0049-krepi-display-input-connections.md:83`「`kosmo/0.1/F00/T03` 未开工，按其 D5 以本 ADR 的结论为输入，L8、L10、L12 的核对由该任务办理」；停止条件 `progress/history/kosmo/2026-11-15-f00-t03-start.md:67`「设备端口的某项与 ADR-0049 不合：登记发现、交负责人，本任务不改分界。」
    - 逐项核对（按开工 Q4：只有 ADR-0049 写定的端口细节不标暂定）：

      | ADR-0049 的结论 | 本 ADR 的落点 | 核对 |
      | --- | --- | --- |
      | 决策 1：`docs/decisions/0049-krepi-display-input-connections.md:44`「QEMU 设备没有硬件 vblank，显示设备服务按模式的刷新率用计时器生成 vblank 事件。」 | 34 第 6 点（与硬件 vblank 同一种事件）；36 第 7 条；31 第 4 点（设备上帧预算的来源之一）；48 第 2 点（主机后端同法）；L8 不涉（v0 没有帧事件，目标全集 0.2 的 S08、S09） | 一致；不标暂定 |
      | 决策 2：`docs/decisions/0049-krepi-display-input-connections.md:47`「显示按显示引擎分进程，各运行一个显示设备服务」 | 34 第 1 点（一个实例可有多个输出）；48 第 2 点 | 一致；不标暂定 |
      | 决策 2：`docs/decisions/0049-krepi-display-input-connections.md:48`「每个 USB HID 设备（USB 接口）一个类驱动进程，经 IPC 取报告，运行该设备的输入设备服务」；`:49` 的 GPIO 按键驱动 | 35 第 1、3、7 点（逐实例，只有按键的实例属 `Buttons`）；30 第 3 点（1 级取尽多个输入端口）；7（Seat 是服务器一侧的合并，协议中没有设备） | 一致；不标暂定 |
      | 决策 3：`docs/decisions/0049-krepi-display-input-connections.md:52`「每个输出扫描一个平面」 | 34 第 4 点（提交没有平面参数）；27 第 4 点（受信内容在软件合成中写入）；L8 没有平面的概念 | 一致；不标暂定；多平面见复核条件第 5 条 |
      | 决策 4：`docs/decisions/0049-krepi-display-input-connections.md:57`「扫描硬件做不到的旋转，由 kosmo 在软件合成时执行。」 | 34 第 2、8 点（变换集合在输出枚举中）；38 第 2 点；19 的表（旋转是 `kosmo-compositor` 的职责）；6（`Configure` 的尺寸是旋转之后的逻辑尺寸） | 一致；不标暂定；“镜像”的轴交需求 v1 |
      | 决策 4 推出：`docs/decisions/0049-krepi-display-input-connections.md:57`「最小恢复客户端不经 kosmo 合成，其预渲染位图须按面板的原生方向准备」 | 37 第 5 点（kosmo 不为它准备位图） | 一致 |
      | 决策 10：`docs/decisions/0049-krepi-display-input-connections.md:86`「扫描格式的集合与停止键路径不变，krepi 一侧看不到对 L8、L12 的约束。」 | 34 第 2 点（L7 四种的子集）；20、22（全局键一段）；39–44 | 一致 |
      | 决策 10 列为输入：`docs/decisions/0049-krepi-display-input-connections.md:88`「多个服务实例（每个显示引擎、每个 HID 设备的类驱动、I²C 键盘驱动与 GPIO 按键驱动各一个）、各输出的扫描格式与变换、生成的 vblank」 | 实例：34 第 1 点、35 第 1 点（I²C 键盘驱动的实例属 `Keyboard`）；格式与变换：34 第 2 点；vblank：34 第 6 点；同行的旋转与单平面见上两行；同行 UD-28 的独立平面要经决策 3 的多平面扩展，见 27 第 4 点与复核条件第 5 条 | 一致；不标暂定 |
      | 决策 10 的核对：`docs/decisions/0049-krepi-display-input-connections.md:84`「事件形态不变，L4 的条件不成立」；`:85`「渲染路径的硬件一侧为 CPU 软件渲染，L7 的条件不成立」 | L4、L7 本次不触发；它们的复核条件以后的执行者仍缺（UD-38，`progress/history/kosmo/2026-11-15-f00-t03-start.md:44`「UD-38 的执行者空缺不归本任务，ADR 的复核条件照 ADR-0049 的核对写明 L4、L7 本次不触发。」） | 不属本 ADR |

    - 结论：不合之处 0，停止条件没有触发，不登记 ADR-0049 方面的发现。
    - 冻结之后、送审之前：拼装时（2026-11-16，origin/main@`549794a`）、评审后修订时与写入负责人回答时（同日，origin/main 都是 `faa3151`）都没有新的 `krepi/0.1/F01/T04` 的 ADR 合入。其间合入的 ADR-0050 是 kyto 的（DWC2 设备口），与 ADR-0049 的关系是决策 5、8 一致，不在本 ADR 的输入（决策 1–4、10）之内。送审与合并前再查一次；有新的 `krepi/0.1/F01/T04` 的 ADR 合入时，逐项对照“复核条件”，结果写入“后果与取舍”的风险，不合之处各登记一条发现。

59. **设备端口假设与提案 14 项的逐项对应（规则推出，依据任务行 D5；决策项 R4）。**

    - 已定：`plans/kosmo-0.1.md:209`「设备端口假设逐项对应 `kosmo/0.1/F04/T02` 的立场」；提案一览 `docs/proposals/kosmo-display-stack.md:24`–`:37`；`progress/history/kosmo/2026-11-15-f00-t03-start.md:37`「设备端口假设逐项对应提案 `docs/proposals/kosmo-display-stack.md` @ `634c85f` 的 14 项立场。」
    - 对应：

      | 提案的项 | 本 ADR 的落点 | 对应 |
      | --- | --- | --- |
      | 1 协议路线 | 1–18（协议 v0 与外壳扩展的规则）；47（对端身份由传输给出；krepi 上的传输在目标全集 0.4） | 一致 |
      | 2 分界形态 | 33–37（服务器是输入设备服务唯一的持有者、显示设备服务的持有者；子集的剖面与交接由本 ADR 写定） | 一致 |
      | 3 模式的策略与执行 | 38 | 一致 |
      | 4 扫描输出与像素格式 | 34 第 2–4 点（扫描缓冲由设备服务分配；格式取 L7 四种的子集）；4（线上的格式码） | 一致 |
      | 5 事件形态与时间来源 | 34 第 6 点（完成与 vblank）、35 第 2 点（E1 记录）、8（`KeyEvent` 的线格式）；时间来源不在 v0、由 IF-24 定 | 一致（提案 `docs/proposals/kosmo-display-stack.md:72` 列为未定） |
      | 6 键位表与多层键 | 39–41、43；Fn 层按 UD-33 由本 ADR 定（40） | 一致 |
      | 7 按键重复 | 42（驱动与固件不重复；服务器按注入时钟产生） | 一致 |
      | 8 扫描缓冲的分配与持有者 | 34 第 3 点、37 | 一致：交接的设备服务一侧由 krepi 规定 |
      | 9 服务器不在时的显示 | 37 第 1、6 点（重连在目标全集 0.2 的 S14） | 一致 |
      | 10 停止键路径 | 20、22、44–46 | 一致：驱动长按之后的事件与前台会话的登记仍由 krepi 定、交需求 v1 |
      | 11 渲染路径 | 不涉设备端口：受信呈现自绘、软件合成（27），合成器在 B 档（19）；端口上只有每输出一个平面（34 第 4 点）；主机上按同一设备模型（48） | 一致 |
      | 12 端口与依赖方向 | 33、46、47（kosmo 定义、krepi 集成入口实现，不依赖 krepi 的 crate） | 一致 |
      | 13 设备上的线程 | 不涉设备端口的形状：单线程四级（30–32）；端口不阻塞、唯一的等待（33 第 3 点）；主机上窗口线程式（51） | 一致 |
      | 14 用户活动信号 | 0.1 的端口不设假设 | 一致（提案 `docs/proposals/kosmo-display-stack.md:147` 列为未定） |

#### 交来的对齐与读法（决策项 R5）

60. **G8 的检查覆盖 `display/`（答复 ADR-0045 决策 44 第 1 点；负责人已定（Q24 第 2 项，2026-11-16））。**

    - 已定：`docs/decisions/0045-kosmo-framework-rendering-determinism.md:375`「“确定性路径”指写出版面坐标、布局树、显示列表、字形位置、覆盖率或像素的 kosmo 代码」，同行「`display/` 是否纳入由显示栈 ADR 定」；决策 46 的建议 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:388`「根配置对全仓生效，比决策 44 第 1 点宽，告知显示栈 ADR。」
    - 规则：
      1. `display/` 纳入：`kosmo-compositor`（格式转换、合成与旋转）与以后写像素的服务器模块（受信呈现，0.2 起）是确定性路径；`kosmo-types` 本已在范围内。`display/` 的其余 crate 同样按决策 44 第 3 点的禁用清单检查，与决策 46 建议的根配置一致。
      2. 来源：`display/` 在 0.1 不需要超越函数：三个纯核心不用浮点（决策 25 第 4 点），格式转换只用 `kosmo-types` 的转换函数（决策 21），旋转只在平面的 8 种对称变换之内、按像素下标重排（决策 34 第 2 点），帧预算与计时是整数纳秒（决策 31、42）。`display/` 不能依赖 `framework/`（`kosmo@760285d:docs/architecture.md:751`「- `display/` depends on no other product workspace.」），所以不用 `kosmo-render` 中的包装模块；以后 `display/` 要超越函数时，另以 ADR 定其来源。
      3. 检查与负例的执行者与 UD-46 相同，仍待下一次 kosmo 计划变更或 `kosmo/0.1/F06/T01` 的开工记录（见“执行与证据”中 UD-46 的补充）。

61. **主机形态的规则不对应锁定面行（读法；负责人已定（Q24 第 3 项，2026-11-16））。**

    - 已定：锁定面表把 L8–L10 分给本任务的 D1–D3（`plans/kosmo-0.1.md:95`–`:97`），D4 没有行；任务行又要求 D4 的规则写进 kosmo `docs/architecture.md`（`plans/kosmo-0.1.md:209`「kosmo 的 PR 把 D1–D4 写进 `docs/architecture.md` 的显示栈一节」）。
    - 读法：决策 48–56 不是锁定面，`kosmo/0.1/F05/T00` D4 的 L1–L12 对照不覆盖它们，改动按一般的 ADR 程序办理。其中落实他行的部分照所落实的行：设备模型与端口的实现照 L10，主机传输的计数与分帧照 L8 的传输规则（决策 54 第 4 点），窗口线程照 B30 的读法（决策 51 第 5 点）。负责人要它们受锁定面的约束时，归 L10（端口在主机上的实现），但这要改锁定面表的措辞，属计划变更。

## 候选表

各表推荐在第一行，是起草时的比较记录；所选的一行加粗、标“（所选）”，所选不是推荐时（Q7、Q8）推荐标“（原推荐）”。“受影响的下游判据”省去前缀 `kosmo/0.1/`。

### D1 协议 v0

只有两项按决策项清单比较：决策项 P3（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:4`「ADR 可取其一或另写，≤3」）与决策项 P4（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:5`「版本的粒度 ≤2 个候选」）。决策项 P1、P2、P5、P6 的 `compare` 列为 `-`，P2、P5 写明「待 ADR 写定（不比较）」（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:3`、`:6`），它们按决策一节写定，随 Q18 一并确认；其中有别的做法可说的三处（无响应的探测、追踪号、事件队列满），在决策 3、8、13 写明不采纳的做法与理由。另有扩展所在的 crate：它不是决策项清单的一行，由开工记录（负责人 Q2）与 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:200` 交来，候选 ≤3。

**决策项 P3 线格式与有界解码（Q7）。** 研究没有列候选，只给两种参照（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:4`）；P3-c 是本 ADR 另写的第三种。

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| P3-b 定长为主（原推荐） | 8 字节帧头；每种消息在协商的次版本下长度确定；只有末尾一个计数有上限的定长元素数组；无字符串、无嵌套；规范编码；解码零分配 | 合研究的取向 `docs/research/kosmo-target/s-display-server.md:169`「消息尽量定长，变长部分有上限」，先例 `docs/research/kosmo-target/s-display-server.md:169`「Qubes 的 GUI 协议除少数几种外都是定长消息，解析代码因此很小，可以作参照」；长度检查即“等于”；解码零分配，F08/T00 D2 的分配上限为 0；规范编码使往返与模糊测试可以逐字节比较 | 新字段只能在次版本中追加到定长部分的末尾；0.2 的文字输入与剪贴板要有界字节串时，另以次版本加一种“计数加字节”的元素类型；帧头的对象与操作码之外不能带通用参数 | F08/T00 D1、D2；F09/T00 D1；F08/T04 D1；F08/T03 D3（入站消息的模糊测试） |
| **P3-a Wayland 式变长（所选）** | 决策 10：同样的帧头（`docs/research/kosmo-target/s-display-server.md:124`「线协议的消息头是 32 位发送者对象 ID、16 位大小与 16 位操作码」），消息体可含多个带长度前缀、4 字节对齐的字符串与数组；规范编码另加帧长与各段一致的一条（决策 10 第 4 点） | 与 Wayland 最近，兼容服务逐条翻译时少一层转换 | 解码器要处理多个变长段、逐段上限与对齐，可信基入口的代码与检查更多；描述符随消息外带的语义在 krepi 上没有对应，仍要另写；规范编码要另加规则 | 同上，另有 F08/T00 D2 的上限条数增加 |
| P3-c 自描述字段 | 字段带标签与长度（TLV），未知标签可跳过 | 次版本增加可选字段不需布局规则；旧解码器可跳过新字段 | 零外部依赖要自写 TLV；嵌套与逐字段上限使解码器最大；同一消息有多种编码，往返与模糊测试要先规范化；可信基入口的攻击面最大 | 同上，另有 F08/T00 D2 的嵌套上限与模糊测试的组织 |

起草时推荐 P3-b：每种消息在版本下长度确定，长度检查即“等于”，解码器最小。负责人取 P3-a（Q7，2026-11-16）：与 Wayland 最近，以后的字符串与字节串直接是段；所列代价在决策 10 第 3–5 点中写定，规范编码另加的一条在第 4 点。

**决策项 P4 版本与协商（Q8）。** 决策项清单给这一项 ≤2 个候选，即下表两行。

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| P4-a 一个主版本、逐接口次版本（原推荐） | 研究的推荐（`docs/research/kosmo-target/s-display-server.md:155`「整个协议一个主版本，每个接口一个次版本」，同行「服务器在会话建立时列出它支持的接口与次版本」）：`Hello` 与 `Welcome` 带接口表，次版本取双方的较小者 | 直接满足 F08/T00 D3 的两条；扩展有自己的版本（负责人 Q2 的“版本”）；只预留对象与追踪号可在 0.2 以各自接口的次版本加入，不动其余接口 | `Hello`、`Welcome` 带接口表；客户端与服务器各存每个接口的协商次版本 | F08/T00 D3；F08/T04 D1；F09/T00 D1 |
| **P4-b 逐对象版本，另加主版本（所选）** | 决策 11。Wayland 式：对象的版本在 `Bind` 时给定（`docs/research/kosmo-target/s-display-server.md:118`「Wayland 的接口逐个带版本，对象的实际版本由绑定时的参数决定」），另加整个协议的主版本以满足 F08/T00 D3 | 同一接口的不同对象可以用不同版本 | 0.1 没有这种需要；会话表按对象存版本；`Bind` 与创建请求都带版本，消息与负例增多 | F08/T00 D3 的用例数；F08/T04 D1；F09/T00 D1 |

起草时推荐 P4-a：直接对应判据的两条，每个接口一个协商的次版本。负责人取 P4-b（Q8，2026-11-16）：同 Wayland，对象在绑定或创建时定版本，同一接口的对象可以不同；判据按决策 11 的读法，用例按对象计。

**外壳特权扩展所在的 crate（Q9）。** 不列为候选：新建 `kosmo-proto-shell` 一类的 crate。它改变 0.1 的 crate 集合（`docs/decisions/0033-kosmo-long-term-plan.md:198`「0.1 共 29 个 crate（`desktop/` 3、`framework/` 15、`display/` 11）」），属 L11，不在本 ADR 之内。

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| **A `kosmo-proto` 中的模块（所选）** | 决策 16 | 一份定义、一个解码入口、一个暂定标记；F09/T00 D1 的“按 `kosmo-proto` 的有界解码规则”字面成立；扩展的模糊测试与核心同一框架；不加 crate | 应用也编进扩展的编解码（不给应用任何权力，授权在服务器）；F09/T00 要改 F08/T00 建的 crate；`plans/kosmo-0.1.md:107` 的一句要按读法读（决策 16） | F09/T00 D1；F08/T00 D1、D4；F04/T03 D1；组件表第 34 行（本任务 D6）；F05/T00 D4 |
| B `kosmo-proto` 中特性开关后的模块 | 同 A，另加默认关闭的 `shell` 特性，`kosmo-server` 与 `kosmo-client` 的同名特性打开它，只有外壳经 `kosmo-sdk` 打开 | 不用扩展的程序不编进它 | 同一次构建中 Cargo 取各依赖方所开特性之并（Cargo Book《Features》的 Feature unification 一节，cargo 1.99.0 的提交 rust-lang/cargo@`5f94df4` 中 `doc/book/src/reference/features.md` 第 260–261 行：「When a dependency is used by multiple packages, Cargo will use the union of all features enabled on that dependency when building it.」），`desktop/` 中外壳与计算器一起构建时，计算器所用的 `kosmo-proto` 也带着扩展，隔离不成立；`cargo xtask check` 要覆盖开与关两种组合 | 同 A，另有 `cargo xtask check` 的特性组合 |
| C 服务器与客户端两侧各写 | 扩展的消息类型与编解码在 `kosmo-server`（服务器一侧）与 `kosmo-client`（客户端一侧）各写一份，只用 `kosmo-proto` 的帧头与解码原语 | `kosmo-proto` 只含核心，`plans/kosmo-0.1.md:107` 字面成立 | 同一消息两份定义，要靠一致性套件对照；扩展不在标为暂定的 crate 中，暂定标记要另写在两个 crate 的文档里；两个解码器都要模糊测试 | F09/T00 D1；F08/T03 D3；F08/T04 D1；F04/T03 D1 |

### D2 可信核心与执行模型

只有决策项 C6 按清单比较。清单冻结的是任务行点名的两种（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:13`「≤2 个候选（任务行点名）」）；任务行准许至多 3 个（`plans/kosmo-0.1.md:209`「≤3 个候选」），本 ADR 另写第三种 C6-c（内核或系统替服务器保留提交时的内容），因为 macOS 的 Mach 接口有这一做法，而它在 Linux 与 krepi 上没有对应，比较时要看到；负责人在 Q10 取 C6-a（2026-11-16），C6-c 留作比较记录。

**决策项 C6 缓冲封存（Q10）。** 三个候选的协议语义相同（决策 4：每次提交恰好一次 `Released`，收到之后才能再写，`kosmo@760285d:docs/architecture.md:1346`「writing a buffer again only after its release」），差别在服务器何时、怎样读客户端缓冲，以及 `Released` 何时发出。

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| **C6-a 提交时复制（所选）** | 决策 28、29：锁存时把最新一次提交的损伤从客户端缓冲复制进该视图的私有副本，随即 `Released`；合成只读私有副本 | 三个平台同一做法；字面满足 `docs/architecture/microkernel.md:119` 的“无法保证时复制”；研究推荐；合成与纯核心不碰共享内存，`unsafe` 只在传输的一个复制函数中；客户端单缓冲即可；对 krepi 的需求最少（只读授予加读取期间撤权不致命） | 每帧复制损伤面积的字节（按键回显 320 × 20 × 4 = 25,600 B；800 × 480 整帧 1,536,000 B；1080p 约 8.3 MB，`docs/research/kosmo-target/s-display-server.md:457`「1080p XRGB8888 一帧约 8.3 MB，整帧复制的成本要在 Pi 5 上实测；缓解：只复制损伤区域。」）；每个视图一份私有副本（800 × 480 时 1,536,000 B），计入会话配额；复制之前的改写会撕裂该客户端自己的画面 | F08/T02 D1（“已提交内容”的读法）、D2（私有副本计入配额）、D3（转换金样）、D4；F08/T04 D1（主机传输与复制函数）；F04/T04 D1（只读授予、读取期间撤权不致命）；F07/T01 D5 |
| C6-b 撤写映射 | 提交时撤掉生产者与其他可写别名，服务器在合成中直接读客户端缓冲，持有它到被更新的提交取代且没有在做的帧用它时才 `Released`，同时交回写权 | 服务器不复制、不持私有副本；内容在 `Released` 之前严格不变（F08/T02 D1 的字面最强） | macOS 上做不到强制；Linux 上撤不回、只能每帧一个新的封存缓冲；krepi 要新的内核操作与每帧的 TLB 维护（代价未测，`docs/research/kosmo-target/s-display-server.md:435`「零拷贝要么每帧撤销客户端的写映射（每帧的 TLB 维护，代价未测）」）；客户端至少两个缓冲；合成器要读共享内存，`unsafe` 或封存视图的抽象进 B 档；macOS 要另留复制的路 | F08/T02 D1、D2（每会话至少两个缓冲的配额）、D3；F08/T04 D1；F04/T04 D1（新的撤写与交回操作）；F07/T01 D5 |
| C6-c 写时复制快照 | 锁存时由系统替服务器建一份提交时内容的私有快照（写时复制），随即 `Released`；快照作为该 surface 的内容保留到下一次锁存 | macOS 上不必逐字节复制，客户端没改写的页不占第二份内存 | 只有 macOS 有对应；Linux 上没有找到快照原语，要退回 C6-a，同一服务器两套路径；krepi 的写时复制子对象对共享对象的语义未定；按页粒度；每次锁存一次映射与解除映射；快照的实际隔离性未在本机试过 | F08/T02 D1、D3；F08/T04 D1（主机传输要给出 Mach 内存条目）；F04/T04 D1（共享对象的写时复制子对象） |

各候选在三个平台上的做法：

**C6-a 提交时复制。**

- macOS（主机）：客户端以 `shm_open`（随即 `shm_unlink`）、`ftruncate`、`mmap(PROT_READ | PROT_WRITE, MAP_SHARED)` 建共享内存，或以 Mach 内存条目（`mach_make_memory_entry_64`，标志 `MAP_MEM_NAMED_CREATE`，`MacOSX26.5.sdk:usr/include/mach/memory_object_types.h:287`）建，主机传输取前者（决策 54）；传法归决策 54（描述符经 UNIX 域套接字的 `SCM_RIGHTS`：macOS `unix(4)`「Any valid descriptor may be sent in a message.」；Mach 端口要另一条 Mach 消息通道）。服务器在 `CreateBuffer` 时映射一次：`mmap(PROT_READ, MAP_SHARED)`，或 `mach_vm_map` 的当前与最大保护都为 `VM_PROT_READ`、`copy` 为假；锁存时复制，缓冲销毁时解除映射。不需要封存原语。本机核对（原型 `prototype/out/shm-probe-macos.txt`，决策 54 的表）：生产者仍持有读写映射时，POSIX 共享内存在第一次 `ftruncate` 之后缩小与扩大都返回 `EINVAL`；生产者关闭之后服务器的映射仍可读。所以在所测的情形下不需要 Mach 内存条目的退路；生产者解除映射之后能否缩小没有测（未核实，风险第 11 条）。但客户端可以改传普通文件再截短，服务器读映射时收到 SIGBUS（`prototype/out/fdkind-probe-macos.txt`「regular_child_read_after_shrink: signal 10」），所以服务器先确认描述符是 POSIX 共享内存对象；以 `fstat` 没有文件类型位判定是本机观察，不是文档写明的保证（未核实）。
- Linux（主机）：客户端以 `memfd_create(MFD_ALLOW_SEALING | MFD_CLOEXEC)`、`ftruncate` 建，加 `F_SEAL_SHRINK | F_SEAL_GROW | F_SEAL_SEAL` 之后 `mmap(PROT_READ | PROT_WRITE, MAP_SHARED)`，描述符经 `SCM_RIGHTS` 传。服务器以 `F_GET_SEALS` 核对含 `F_SEAL_SHRINK`，不含即 `InvalidArgument`（决策 9 的码 5），并按决策 4 核对内存对象不小于 `stride × height`（Linux 上即 `fstat` 的大小；映射越过文件末尾的页一访问就是信号，`mmap(2)` 的 SIGBUS 一条「Attempted access to a page of the buffer that lies beyond the end of the mapped file.」）；`mmap(PROT_READ, MAP_SHARED)` 一次；复制同上。依据（man-pages 6.19）：`memfd_create(2)` NOTES 的 File sealing 一节「The latter possibility leaves the local process vulnerable to SIGBUS signals when an attempt is made to access a now-nonexistent location in the shared memory region.」；`F_ADD_SEALS(2const)` 的 `F_SEAL_SHRINK` 一条「If this seal is set, the file in question cannot be reduced in size.」；不加 `MFD_ALLOW_SEALING` 时 `memfd_create(2)`「If this flag is not set, the initial set of seals will be F_SEAL_SEAL」。不用 `F_SEAL_WRITE`：内容的改写由复制兜住。
- krepi（0.4 起，设备首版）：客户端建共享 VM 对象（krepi 0.2 的条目 `plans/krepi-target-scope.md:286`「内存对象 v2」，其中「共享 VM 对象（MAP_SHARED 的内核机制）」，状态未实例化；`docs/decisions/0021-krepi-object-abi-vm-execution.md:81`「0.2 起：COW 为链深与每步工作量有界的子对象；共享为同一对象映射进多个地址空间」；krepi 一侧 `krepi@e099b40:docs/architecture.md:481`「Copy-on-write, shared and」，`krepi@e099b40:docs/architecture.md:482`「file-backed objects and EL0 pagers are not provided at first.」），以只读的派生 capability 授予服务器（`krepi@e099b40:docs/architecture.md:218`「Copying or delegating a capability can only」，`krepi@e099b40:docs/architecture.md:219`「reduce its rights.」），服务器映射一次只读；页在最后一个映射结束之前不回收（`docs/decisions/0021-krepi-object-abi-vm-execution.md:84`「共享对象的页在最后一个映射与引用确认结束后回收」）。每次提交只是普通的队列帧，不带 capability。要 krepi 提供：复制期间客户端撤权或死亡不使服务器收到致命故障（决策 28 第 5 点；`krepi@e099b40:docs/architecture.md:681`「neither: every user fault of a thread in EL0 terminates its process as」——这是 krepi 初版没有用户故障处理时的情形）。租约：研究所列三种处理（`docs/research/kosmo-target/s-display-server.md:427`）中，C6-a 的读窗口只是锁存后的一次复制，第三种（把正在被读的授予延迟撤销到这次复制结束）或第二种（可恢复的复制）即够，第一种每次提交的移交不必要（决策 28 第 5 点）。客户端死亡若不撤销它派生给服务器的授权（`docs/architecture/application-platform.md:41`「关闭引用与撤销派生授权分开」），页按上引 VM-4 在服务器的映射结束之前不回收；客户端死亡时是否撤销派生授权、撤权时怎样对待正在读的映射，要 krepi 定（krepi 的这两点未核实）。
- `unsafe` 与外部包：三个纯核心、`kosmo-server`、`kosmo-compositor` 都不需要；进程内实现不需要（安全 Rust，例如加锁的共享缓冲或随提交移交所有权，由 `kosmo/0.1/F08/T03`、`kosmo/0.1/F08/T04` 各自定，决策 47 第 6 点）。主机分进程需要：标准库没有 `mmap`（在 `rust-src@1.99.0:library/std/src` 中检索不到 `mmap` 与 `memfd` 的公开函数），描述符传递的辅助数据在 1.99.0 仍未稳定且只在 Linux 一类目标上（`rust-src@1.99.0:library/std/src/os/unix/net/mod.rs:31`「#[cfg(any(doc, target_os = "android", target_os = "linux", target_os = "cygwin"))]」，`rust-src@1.99.0:library/std/src/os/unix/net/mod.rs:32`「#[unstable(feature = "unix_socket_ancillary_data", issue = "76915")]」），所以主机传输要 `unsafe`：服务器一端用 rustix 1.1.6（闭包与构建脚本已核对，决策 54 第 1 点），客户端一端在零依赖的 `kosmo-client` 中手写 FFI（决策 54 第 2 点，Q17）；主机传输不用 Mach 接口；系统接口包按 crate 放行（`docs/decisions/0033-kosmo-long-term-plan.md:197`「服务器中纯核心之外的部分与主机后端只许按 crate 放行的少数包（子项 (b)）」）。这一需要对三个候选相同（H4 本身就要描述符传递），C6-a 只多一个复制函数。krepi 上的复制由集成入口实现，kosmo 不依赖 krepi 的 crate（B25）。
- 代价：见上表。

**C6-b 撤写映射。**

- macOS：服务器撤不掉另一进程中的映射。改映射保护的 `mach_vm_protect` 以目标任务为第一个参数（`MacOSX26.5.sdk:usr/include/mach/mach_vm.defs:168`「target_task	: vm_task_entry_t;」），服务器没有客户端的任务端口（取得它要什么权限，未核实）；客户端自己以 `mprotect` 或 `mach_vm_protect` 降为只读是自愿的：当前保护只受最大保护限制（`MacOSX26.5.sdk:usr/include/mach/mach_vm.defs` 第 161–162 行「the maximum protection limits the accesses that may be given in the current protection.」），即使它降低了这一映射的最大保护，它仍持有可写的共享内存对象或内存条目，可以再映射一份可写的。所以 macOS 上撤写映射无从强制，只能信任客户端或退回 C6-a。
- Linux：封存不能撤回、只能每帧一个新缓冲。`F_ADD_SEALS(2const)`：「Furthermore, seals can never be removed, only added.」；加 `F_SEAL_WRITE` 要先撤掉全部共享可写映射：「Using the F_ADD_SEALS operation to set the F_SEAL_WRITE seal fails with EBUSY if any writable, shared mapping exists.」所以做法是：每帧客户端 `memfd_create`、`ftruncate`、映射、画、`munmap`、加 `F_SEAL_WRITE | F_SEAL_SHRINK | F_SEAL_SEAL`、传描述符；服务器 `F_GET_SEALS` 核对后映射只读、合成时直接读；`Released` 之后客户端只能关闭它，不能再写。新的 memfd 从零页开始，客户端每帧要画全部内容或先复制上一帧，局部更新的好处随之没有；每帧多出建立、映射、解除映射与描述符传递的系统调用。`F_SEAL_FUTURE_WRITE` 不合用：它留着已有的可写映射，「but the contents of the file can still be modified via shared writable mappings that were created prior to the seal being set.」，它的用途是「one process can create a memory buffer that it can continue to modify while sharing that buffer on a "read-only" basis with other processes.」，正与封存生产者相反。
- krepi：要新的内核操作。0.1 没有共享对象（同上 `krepi@e099b40:docs/architecture.md:481`–`:482`）；设备 DMA 缓冲的封存只禁止新增映射与释放（`krepi@e099b40:docs/architecture.md:1096`「Before a buffer is given to a device it is sealed:」，`:1097`「while the device holds it, no mapping is added, its memory attributes do」），不撤已有的可写映射。C6-b 要 krepi 提供“提交时撤掉生产者对共享对象的可写映射、归还时交回”，按两阶段撤权（pending 之后新的写入被拒，completed 在解除映射、TLB 失效与引用排空之后；照 krepi 对 release 的写法 `krepi@e099b40:docs/architecture.md:479`「it is pending, new accesses are refused at once, and it reports completion」，与 `docs/architecture/microkernel.md:120`「页权限转移由内核执行；撤销和 TLB 完成前禁止复用。」）；ADR-0021 VM-4 已有每对象的可写映射计数（`docs/decisions/0021-krepi-object-abi-vm-execution.md:84`「每个对象记录可写与可执行映射的计数」），可据以核对“没有可写别名”。读的窗口跨多帧，研究推荐的移交租约（`docs/research/kosmo-target/s-display-server.md:427`）在这里合用，代价是每帧一次带 capability 转授的 IPC。
- `unsafe` 与外部包：Linux 的每帧封存缓冲与 macOS 的退路都要主机传输 crate 的 `unsafe` 与外部包（同 C6-a）；另外合成器要直接读共享内存，要么 `kosmo-compositor` 中有 `unsafe`，要么传输给出“已封存的只读视图”（只有内核保证不变时形成 `&[u8]` 才成立，Linux 封存的 memfd 可以，macOS 不行），B 档因此依赖传输的抽象。
- 代价：见上表；研究的取向是测量之后再考虑（`docs/research/kosmo-target/s-display-server.md:386`）。

**C6-c 写时复制快照。**

- macOS：锁存时服务器以 `mach_vm_map(..., copy = TRUE, cur = max = VM_PROT_READ)` 映射客户端的内存条目，得到提交时内容的私有快照（`MacOSX26.5.sdk:usr/include/mach/mach_vm.defs` 第 343–345 行「If desired (copy is TRUE), the memory range will be filled with a copy of the data from the memory object; this copy will be private to this mapping in this target task.」），随即 `Released`；快照保留到下一次锁存，再 `mach_vm_deallocate`。要求传输给出 Mach 内存条目（或服务器从自己的映射建条目，未核实）。是否按页惰性复制、客户端随后经共享映射的写入在实际中是否与快照隔离，未在本机试过（未核实）。
- Linux：在 `memfd_create(2)`、`F_ADD_SEALS(2const)` 与 `mmap(2)` 中没有找到对共享内存取写时复制快照的原语（没有找到不等于不存在，其余手册未查）。`MAP_PRIVATE` 不是快照（`mmap(2)` 的 `MAP_PRIVATE` 一条「It is unspecified whether changes made to the file after the mmap() call are visible in the mapped region.」），所以 Linux 主机上退回 C6-a。
- krepi：0.2 的写时复制子对象（`docs/decisions/0021-krepi-object-abi-vm-execution.md:81`）是为私有副本设计的；共享对象的写时复制子对象能否与父对象经其他映射的写入隔离，ADR-0021 没有写，要 krepi 定（新的需求）。租约：服务器只在建快照的一步用到客户端的授予，三种处理中第二、三种即够；快照建成之后是否独立于客户端的撤权，同样要 krepi 定。
- `unsafe` 与外部包：macOS 上的 Mach 映射要 `unsafe` 与外部包（同 C6-a），另有 Linux 上的 C6-a 一套。
- 代价：见上表。

所选 C6-a（推荐，Q10 取它）：它是三个平台上唯一同一做法的候选，字面满足 krepi 的“无法保证时复制”，把读共享内存的代码限在一个复制函数中，客户端单缓冲即可；代价（复制与私有副本）有界、可在 Pi 5 上测量，测量之后若复制成本不可接受，按复核条件第 7 条另以 ADR 考虑 C6-b（届时 krepi 的撤写操作是前提）。

### D3 已定分界的落实

只有三项按决策项清单比较：Fn 层的作用、短按的判定点与取消请求的发往对象（决策项清单 `progress/data/kosmo-0.1/f00-t03-decisions.tsv:20`–`:22` 的 `compare` 列；短按的三个候选即研究的表 `docs/research/kosmo-target/k-input-focus.md:544`–`:546`）。其余各项不比较，在决策中写明不采纳的做法：每端口各自等待（决策 33）、服务器映射扫描缓冲（决策 34）、多实例合成一个队列（决策 35）、面板电源与 `Released` 列为子集必有（决策 36）、交接只用一个事件（决策 37）、查表回落（决策 39）、高 8 位每层一位（决策 41）、以速率作参数（决策 42）、传输搬运协议类型（决策 47）。

**Fn 层的作用（Q13，决策 40）。**

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| **(a) 按住生效（所选）** | Fn 按下即按住、释放即关；按住期间的普通键按含 Fn 的层集合解析 | 合翻盖紧凑 QWERTY 的双手打字与笔记本 Fn 键的习惯；没有模式，松开即回到基本层，不需要指示；与 Shift、Alpha 的锁存-锁定并存 | 引擎多一种动作（按住）与 `ModSet` 的值 1；Fn 加一个键要两键同按，单手用户要等以后的粘滞键设置；要有释放次序的用例（先松 Fn 再松键，键义不变） | `kosmo/0.1/F08/T03` D2（多层键的用例加 Fn 按住的情形）；目标全集翻盖产品键盘的表（编程与证明版的 K02） |
| (b) 锁存，只对下一个键 | Fn 按下即锁存，下一个普通键按含 Fn 的层集合解析后回到关；锁存时再按 Fn 即关 | 单手可用；与计算器 shift 的用法同形 | 连续输入几个 Fn 层的数学符号要每次先按 Fn；习惯按住 Fn 的用户按住时连按两个键，第二个回到基本层；引擎多一种动作（只锁存） | 同上，`kosmo/0.1/F08/T03` D2 改为锁存的用例 |
| (c) 锁定 | Fn 按下在关与锁定之间切换 | 连续输入数学符号不必反复按 Fn | 引擎多一种动作（纯锁定）；有模式：忘了关就打错字，打普通字母也受影响；要可见的指示（外壳的层指示 H06，或由主机点亮的键盘指示灯，见 kosmo 给 kyto 的评审意见 `progress/history/kosmo/2026-11-11-kyto-two-families.md:54`「层锁定指示灯由主机按 kosmo 的层状态点亮。」） | 同上；目标全集 H06；`kyto/0.1/E00/T04`（指示灯，只作评审意见） |

**短按的判定点（Q11，决策 44）。**

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| **(i) 按下即判定（所选）** | 读到保留停止键的 `Press` 即发请求；释放、长按期间与之后都不再发；两条路径的去重在接收方 | 反馈最快；判定不依赖长按时长（负责人 Q5 把它留在本 ADR 之外）；服务器一段没有计时，纯核心不读时钟照旧成立；不论 krepi 长按之后送不送按下与释放，行为不变 | 长按时先发出一次短按的取消，再有紧急路径；要 supervisor 合并同一会话的并发停止、紧急停止为超集、每个作业只发布一个终态；驱动不得为长按判定推迟 `Press` 的转交（两条都是对 krepi 的需求） | `kosmo/0.1/F08/T01` D4（长按期间 1 例：一个请求、没有 `LongPress`）；`kosmo/0.1/F07/T01` D2；`kosmo/0.1/F09/T01` D2；`kosmo/0.1/F04/T04` D1（去重与按下立即转交） |
| (ii) 释放且短于长按时长时判定 | 读到 `Release` 且它与 `Press` 的时间差小于长按时长时才发请求 | 两条路径互斥，接收方不必去重 | 反馈要等到释放，按住接近长按时长时晚一个长按时长；服务器要知道长按时长，而它由负责人在测量之前定、不在本 ADR，输入设备的描述要加这一参数；驱动识别长按之后若不再送释放，服务器要计时兜底，计时进不了不读时钟的纯核心；服务器与驱动要用同一阈值与同一时间戳，在边界上可能两条都发或都不发 | `kosmo/0.1/F08/T01` D4（用例全改：按下无请求、短于阈值的释放有请求、长于阈值的无）；`kosmo/0.1/F07/T01` D2；`kosmo/0.1/F04/T04` D1（长按时长进设备描述、长按之后仍送释放）；决策 35 的描述字段 |
| (iii) 按下即判定，长按识别后服务器一段补发撤销或升级 | 同 (i)；另在收到 supervisor 的紧急路径通知后，把停止的状态改为紧急停止 | 反馈最快，界面状态与实际动作一致 | 多一种 supervisor 到服务器的通知与一个状态；0.1 没有紧急路径（目标全集 0.4 的 K05），这条通知与状态在 0.1 只有替身产生；服务器卡住时补发无从谈起，仍要 supervisor 的状态回报；(i) 的接收方去重照样需要 | 同 (i)；另 `kosmo/0.1/F08/T01` D4 加通知之后的状态 1 例；停止请求端口多一种回报（决策 46） |

**短按时取消请求的发往对象（Q12，决策 45）。** 决策项清单给两个候选（`progress/data/kosmo-0.1/f00-t03-decisions.tsv:22`「≤2 个候选（任务行与 ADR-0033 决策 20 点名）」）。

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| (a) 作业服务的协作取消 | 设备上端口的实现把“取消该会话焦点内的作业”发给 krepi 的作业服务 | 与应用自己的取消同一条路，合 `docs/architecture/microkernel.md:69`「普通协作取消通过作业服务」；krepi 一侧少一个入口 | 依赖作业服务继续响应，作业服务卡住时短按无效、只剩长按（微内核架构把不依赖作业服务的一路给了超时与强制停止，`docs/architecture/microkernel.md:69`「不依赖作业服务继续响应」）；超限后的强制终止要服务器另向 supervisor 请求，应用平台给停止按钮写的先取消、超限再终止（`docs/architecture/application-platform.md:117`）因此要经两个入口；作业服务要另设一项授权，让显示服务器可以按会话取消；两条停止路径到两个接收方，去重与进度分在两处 | `kosmo/0.1/F04/T04` D1（作业服务接受显示服务器的按会话取消与它的授权）；`kosmo/0.1/F09/T01` D2（回报只有受理）；主机上不变 |
| **(b) supervisor 的控制端点（所选）** | 设备上端口的实现以该会话的受限停止 capability 请求 supervisor；supervisor 先请协作取消，超限终止隔离的工作进程，分阶段回报 | 一次请求覆盖先取消、超限再终止两段，超限后的强制停止本来归 supervisor（`docs/architecture/microkernel.md:69`）；控制端点有预留消息与 CPU 预算；不依赖作业服务；短按与长按到同一个接收方，去重在一处；服务器只持 krepi 按会话授出、只能停止所属会话的受限 capability | krepi 要提供按会话授给服务器的受限停止 capability、并发停止的合并与分阶段回报（需求 v1）；supervisor 控制端点的 IPC 由 krepi 规定 | `kosmo/0.1/F04/T04` D1（受限 capability、合并与回报，连同 UD-32 的前台会话登记）；`kosmo/0.1/F09/T01` D2（0.1 的回报为受理或被拒）；主机上不变（`kosmo/0.1/F08/T01` D4、`kosmo/0.1/F07/T01` D2） |

### D4 主机形态

**决策项 H3 主机窗口库（决策 52，Q14）。** 数字为 2026-11-16 的测量，原始数据在工件目录（`draft/D4-hostlibs-measured.tsv`、`prototype/out/`，不入库）；D4 判据要逐个写的五项见表下的事实表。闭包按 deps 一步的口径，写作 Linux / macOS / 并集。

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| **W1 winit 0.30.13 加 softbuffer 0.4.8，Linux 只开 x11（所选）** | 决策 52 第 1 点的特性；主线程按决策 51 | 构建脚本不编译 C/C++，不下载。Linux 构建时不要开发包（dlopen）。键码按物理位置，有重复标志与焦点事件。事件循环可阻塞、可跨线程唤醒。Xvfb 可用。macOS 构建本机核对通过 | 闭包 47 / 44 / 74，三者中最大。7 组同名多版本。例外 7 条（links 1、原生代码 2、许可 4）。原生 Wayland 不在 0.1。winit 0.31 将改 API | `kosmo/0.1/F08/T05` D1（放行项 2 条、闭包 74 条、例外 7 条）、D2、D3（Xvfb 1 例）；`kosmo/0.1/F07/T01` D5 |
| W2 minifb 0.29.0 | 默认特性，或只开 x11；窗口线程按固定频率调 `update()` | 闭包小：只开 x11 时 10 / 6 / 10，默认 37 / 6 / 37。接口简单 | 构建脚本在 Linux 上编译 C（`minifb@0.29.0:build.rs:60`–`:63`），在 macOS 上编译 3 个 Objective-C 文件（本机核对：产出 `libminifb_native.a`），这与 B20 的实质不合，只能作例外。X11 上按 keysym 取键（`minifb@0.29.0:src/os/posix/x11.rs:1136`），随主机布局变，与决策 43 第 6 点“按物理位置”不合。没有重复标志。不能阻塞等待，也不能跨线程唤醒，只能轮询 | `kosmo/0.1/F08/T05` D1：编译 C 的例外按 `plans/kosmo-0.1.md:326` 交负责人；决策 43 第 6 点在 Linux 上做不到 |
| W3 SDL3（sdl3 0.22.1、sdl3-sys 0.7.3+SDL-3.4.20） | 默认特性链接系统的 SDL3，或 `build-from-source` | Rust 一侧闭包最小（默认 6 / 6 / 6）。扫描码就是 HID 用法码。有重复字段与失焦事件。`SDL_WaitEventTimeout` 可配 `SDL_PushEvent` | 默认 `links = "SDL3"`，经 pkg-config、vcpkg 找系统库，找不到时直接 `-lSDL3`；`build-from-source` 以 cmake 编译 SDL 的 C 源码。两种都与 B20 不合。Ubuntu noble 没有 SDL3 的包，托管 runner 上只能编译 C。macOS 要先装 Homebrew 的 SDL3（本机没有）。SDL3 本身的 C 代码不在 cargo 的放行与许可检查之内 | `kosmo/0.1/F08/T05` D1（links 与原生代码例外，C 库在放行清单之外）、D3（CI 要装 cmake 并编译 SDL3） |

**决策项 H3 各候选的事实（D4 判据的五项）。** 测于 2026-11-16，Linux 一侧都没有构建，结论来自依赖解析与读码；引文照测量表录入。

| 候选 | Linux 后端所需的系统库 | 构建脚本（B20） | 闭包（Linux / macOS / 并集） | 主线程约束与服务器事件循环 | macOS 一侧的构建 |
| --- | --- | --- | --- | --- | --- |
| W1（所选组合 w1-x11） | 构建时不要 X11 的开发包，只链接 libdl（`x11-dl@2.21.0:build.rs:52`「println!("cargo:rustc-link-lib=dl");」）；运行时以 dlopen 载入 libX11.so.6、libXcursor.so.1、libX11-xcb.so.1、libXi.so.6、libxkbcommon.so.0、libxkbcommon-x11.so.0、libxcb.so.1（出处见决策 52 第 4 点） | 13 个包带构建脚本，都不编译 C/C++、不在构建时下载；deps 一步要 3 个构建脚本例外（objc-sys 的 links，x11-dl 与 tiny-xlib 的 pkg-config 只读 libdir）与 4 个许可例外（决策 52 第 3 点） | 47 / 44 / 74；按 `cargo tree` 为 64；只在集合外平台出现的 87 个不列入 | `EventLoop` 只能在主线程上建，softbuffer 在 macOS 上只能在主线程用（决策 51 的引文）；事件循环可阻塞，也可由别的线程唤醒（`winit@0.30.13:src/event_loop.rs:567`「pub fn send_event(&self, event: T) -> Result<(), EventLoopClosed<T>> {」）。按决策 51：主线程交给 `run_app`，服务器在另一线程，只在根的 `wait` 阻塞 | 本机核对（macOS 26.5.2）：w1-default 的 `--lib` 构建通过（macOS 一侧的闭包与所选的 Linux 特性无关）；没有开窗 |
| W2 minifb 0.29.0 | 构建时在 Linux 上编译 `src/native/posix/scalar.c`，要 C 编译器（`minifb@0.29.0:build.rs:58`–`:63`）；运行时以 dlopen 载入 x11 一侧的 libX11 与 libXcursor（`minifb@0.29.0:src/os/posix/x11.rs:77`、`:84`），wayland 一侧的 libwayland-client.so.0 与 libxkbcommon.so.0（`minifb@0.29.0:src/os/posix/xkb_ffi.rs:86`「XkbCommon::open("libxkbcommon.so.0")」）；可选的 GL 路径另要 libEGL.so.1 等，缺时可恢复（`minifb@0.29.0:src/os/posix/gl.rs:521`） | 构建依赖 cc 不是可选的：macOS 上编译 3 个 Objective-C 文件（`minifb@0.29.0:build.rs:49`「if target.contains("darwin") {」至 `minifb@0.29.0:build.rs:55`「.compile("libminifb_native.a");」），Linux 上编译 C，与 B20 不合，只能作例外；原生代码例外 w2-x11 为 2 个、默认特性 4 个 | 只开 x11：10 / 6 / 10；默认特性：37 / 6 / 37 | 只能在主线程用（决策 51 的引文，未在本机试）；只有不阻塞的 `update()`，没有带截止的等待与跨线程唤醒，窗口线程只能按固定频率轮询 | 本机核对：构建通过，构建脚本产出 `libminifb_native.a`；没有开窗 |
| W3 SDL3（sdl3 0.22.1、sdl3-sys 0.7.3+SDL-3.4.20） | 默认特性要系统的 libSDL3：经 pkg-config（`sdl3-sys@0.7.3+SDL-3.4.20:build-common.rs:550`「if let Ok(lib) = pkg_config::Config::new()」）与 vcpkg 查找，找不到时直接以 `-lSDL3` 链接；SDL3 再经它自己的 X11 或 Wayland 后端取系统库（未逐个核对）；Ubuntu noble 没有 SDL3 的包（2026-11-16 取） | `sdl3-sys@0.7.3+SDL-3.4.20:Cargo.toml:19`「links = "SDL3"」；默认链接系统库，`build-from-source` 以 cmake 与 cc 编译 C 源码（`sdl3-sys@0.7.3+SDL-3.4.20:build.rs:1`「#[cfg(feature = "build-from-source")]」），两种都与 B20 不合；SDL3 本身的 C 代码不在 cargo 的检查之内 | 默认特性：6 / 6 / 6；`build-from-source`：20 / 20 / 20；SDL3 的 C 库不计 | 视频子系统应在主线程初始化，`SDL_WaitEventTimeout` 只在主线程调用，`SDL_PushEvent` 可从任意线程调用（决策 51 的引文）；泵取式与窗口线程式都可行 | 未在本机构建：本机没有 SDL3，`pkg-config` 与 `cmake` 不在 PATH 中；要先装 Homebrew 的 SDL3 |

**决策项 H3 主线程与服务器事件循环的关系（决策 51，Q15）。**

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| **M3 窗口线程式（所选）** | 主线程跑窗口库的事件循环；服务器在另一线程，只在根的 `wait` 阻塞；窗口事件进有界队列，并唤醒那次等待 | 服务器在无头、嵌套、krepi 三处同形。三个候选库都可以。macOS 的主线程要求只落在程序入口 | 多一个线程，要负责人认可 B30 的读法（决策 51 第 5 点）。每帧多一次复制，即交给窗口线程的那一次。每个库各写一个窗口线程 | `kosmo/0.1/F08/T05` D2（替身没有线程，不受影响）、D3；`kosmo/0.1/F07/T01` D5 |
| M2 泵取式 | 服务器占主线程；根的 `wait` 以超时泵取窗口库 | 只有一个线程 | winit 在 macOS 上泵取时，NSApplication 在两次泵取之间停转，在回调之外绘制会有缩放残影（`winit@0.30.13:src/platform/pump_events.rs:90`–`:105`）。minifb 只能轮询。套接字的就绪要另想办法并进窗口库的等待，各库做法不同 | `kosmo/0.1/F08/T05` D2、D3 |
| M1 回调式 | 窗口库占主线程；服务器的一轮在窗口库的回调中运行 | 只有一个线程；是 winit 的常规用法 | 服务器不能在根的 `wait` 中阻塞，主机上的事件循环与无头、设备上不同（研究第 344 行的风险）。决策 33 要另加“只跑一轮”的入口，是 L10 的改动 | 决策 33；`kosmo/0.1/F08/T03`、`kosmo/0.1/F08/T05` |

**决策项 H4 主机上缓冲的传法（决策 54，Q16）。**

| 候选 | 做法 | 优点 | 代价 | 受影响的下游判据 |
| --- | --- | --- | --- | --- |
| **H4-a 共享内存加描述符传递（所选）** | 决策 54 的表：流式套接字；memfd 加封存，或 `shm_open` 定长；描述符随 `CreateBuffer` 传递；服务器核对对象之后只读映射一次，锁存时复制；服务器一端用 rustix、以 `poll` 等待，客户端一端在 `kosmo-client` 中以手写 FFI 实现（决策 55） | 与研究的起点和决策 4、12、28、47 的假设一致。传输不复制像素。描述符传递模拟 capability 的转授。服务器程序单线程。服务器一端的包都在 W1 的闭包中，没有构建脚本例外；`kosmo-client` 仍零依赖 | 服务器一端两处 `unsafe`；客户端一端在 A1 的导出 crate `kosmo-client` 中有一个 `unsafe` 模块：手写的系统调用声明、两种系统的 `msghdr` 布局与读写映射，macOS 一侧只有本机核对。`kosmo-client` 要登记为边界。Linux 与 macOS 建对象与核对的路径不同，macOS 上判定共享内存对象靠本机观察（未核实） | `kosmo/0.1/F08/T04` D1（主机传输通过客户端一侧套件）、D2、D4（`kosmo-client` 仍零依赖）；`kosmo/0.1/F07/T01` D1；`kosmo/0.1/F08/T02` D1（复制的语义不变） |
| H4-b 只用标准库，内容随帧复制 | 用 `std::os::unix::net`；内存对象只在客户端本地，下一次发送之前把改过的对象整个送去，服务器存一份暂存。客户端一端放在 `kosmo-client`（登记为边界），只有一个连接，以读超时等待；服务器一端在 `kosmo-server-headless`，按连接起读写线程，经一个通道等待 | 两端都没有 `unsafe`，没有新包，Linux 与 macOS 同一份代码；客户端一端放进零依赖的 `kosmo-client` 不另付代价 | 标准库没有 `poll`，服务器要读线程；读线程阻塞读时同一套接字不能另设非阻塞写（克隆共用选项：`rust-src@1.99.0:library/std/src/os/unix/net/stream.rs:185`「data, and options set on one stream will be propagated to the other」），所以写也要线程。每次提交多两次整缓冲的复制（800 × 480 × 4 = 1,536,000 B）。主机上没有共享内存与描述符传递，与 krepi 的形状差得更远。`copy_rows` 读的是暂存，读取失败的路径只能以替身测。客户端在发送之后的改写对服务器不可见，比设备上严 | 同左；决策 28 第 3 点中主机一栏的写法要改 |
| H4-c 共享内存中的队列与通知 | 请求队列与事件环都放在共享内存中，单生产者单消费者；唤醒经套接字；缓冲同 H4-a | 最接近 krepi 的共享队列与通知 | `unsafe` 最多：跨进程共享内存上的原子操作与内存次序。代码最多。两个平台的唤醒做法不同。测试也最难 | `kosmo/0.1/F08/T04` D1（要核对的最多） |

## 锁定面核对（D5；决策项 R5、R6）

依据：`plans/kosmo-0.1.md:209`「只定 L8–L10 三行，并落实 L12 中由本 ADR 写定的部分（键位表引擎的形状、短按的判定点与服务器一段的去重规则），冲突为 0」；做法 `docs/decisions/0033-kosmo-long-term-plan.md:270`「每份设计 ADR 的锁定面核对判据要求对照表写进 ADR、冲突为 0」。L12 中由本 ADR 写定的部分按开工 Q5 读作括注的三项，其中键位表引擎的形状含 ADR-0043、ADR-0045 交来的项与 Fn 层（`progress/history/kosmo/2026-11-15-f00-t03-start.md:36`「“L12 中由本 ADR 写定的部分”读作括注的三项」）。

| 编号 | 锁定面 | 定于本 ADR | 首个代码 | 改动或复核的条件（ADR-0033 决策 31） | 冲突 |
| --- | --- | --- | --- | --- | --- |
| L8 | 显示协议 v0（暂定）：对象模型、线格式、版本协商、错误、传输规则、对照表格式 | 对象与生命周期 1、3–8、17、18；编号与线格式 2、10；错误 9；版本协商 11；传输规则 12、13；对照表 14；外壳扩展的规则与 crate 15、16；暂定 57 | `kosmo/0.1/F08/T00` | `docs/decisions/0033-kosmo-long-term-plan.md:264`「决策 12 的复核；0.1 登记；0.4 的 dev.1 冻结」（复核条件第 1、3 条）；另加第 2、5、13、14 条 | 0 |
| L9 | 可信核心分界：同进程可拆分、0.1 的可信模块清单、纯核心规则、预渲染位图自绘、执行模型（B30）、缓冲封存 | 分档与可信模块 19–24；纯核心规则 25；同进程可拆分 26；预渲染位图自绘 27；缓冲封存 28、29；执行模型 30–32 | `kosmo/0.1/F08/T01`、`kosmo/0.1/F08/T02` | `docs/decisions/0033-kosmo-long-term-plan.md:265`「0.2 的 GUI 威胁模型 ADR」（复核条件第 6 条）；另加第 1、7–10 条 | 0 |
| L10 | 端口：设备端口 trait 与 IF-24 分两层；最小帧缓冲子集的剖面与持有者交接；客户端传输端口；supervisor 停止请求端口 | 两层、落点与根 trait 33；显示设备端口 34；输入设备端口 35；子集剖面 36；持有者交接 37；模式 38；supervisor 停止请求端口 45、46；客户端传输端口 47 | `kosmo/0.1/F08/T03`、`kosmo/0.1/F08/T04`、`kosmo/0.1/F08/T01` | `docs/decisions/0033-kosmo-long-term-plan.md:266`「决策 12 的复核；krepi 0.2 实例化时的 IF-24」（复核条件第 1、4 条）；另加第 5、12、13 条 | 0 |
| L12（本 ADR 写定的部分） | 键位、重复与停止键的服务器一段：键位表引擎的形状（含 `ModSet` 高 8 位、`NamedKey` 条目、可重复与可长按的键、参数形状与主机默认值、主机键位表与 `Cancel`、Fn 层）；短按的判定点与服务器一段的去重规则 | 引擎 39；层键与 Fn 40；`ModSet` 高 8 位 41；重复与长按 42；主机键位表、`Cancel` 与 `NamedKey` 43；短按 44 | `kosmo/0.1/F08/T03`、`kosmo/0.1/F08/T01` | `docs/decisions/0033-kosmo-long-term-plan.md:268`「决策 12 的复核；长按时长与紧急动作由负责人在测量前定」（前半为复核条件第 1 条，后半不归本 ADR，见第 11 条）；另加第 10、12 条 | 0 |

| 编号 | 锁定面 | 定于 | 本 ADR 引用之处（只写名称） |
| --- | --- | --- | --- |
| L3 | 作业层 | `kosmo/0.1/F00/T01` D3（ADR-0043 决策 11–18） | 按会话取消的端口 `cancel_session`、幂等与持有线程（决策 44–46、56） |
| L4 | 事件记录 | `kosmo/0.1/F00/T01` D4（ADR-0043 决策 19） | `KeyEvent`、`ModSet`、`NamedKey` 的编号规则、`MonoTime`、`InputRecord`、`HidUsage`、`Dropped`、`synthetic`，交付层到 E1 的投影（决策 8、20、35、39–43、49、50） |
| L5 | 平台边界 | `kosmo/0.1/F00/T01` D4（ADR-0043 决策 20、21） | 新 crate 由建它的任务登记，`kosmo` 程序的类别不变（决策 47、55） |
| L6 | 框架架构 | `kosmo/0.1/F00/T02` D1（ADR-0045） | 平台接口 P2 的等待与 `WaitEnd`、平台接口 P7 的格式与尺寸、运行器与检查点、命令的可重复标志、高 8 位不参与匹配、两个框架后端是核心库（决策 3、41、43、47、49、55） |
| L7 | 渲染、文字与确定性 | `kosmo/0.1/F00/T02` D2（ADR-0045） | `PixelFormat`、`BufferDesc`、损伤矩形、转换函数与向量、两款字体与 B21、G8 的检查（决策 4、5、21、27、29、34、50、60） |
| L11 | 仓库布局 | ADR-0033 决策 21 | crate 集合不变；纯核心定义与 K15；方向规则；按 crate 放行与目标平台集合；同层边 `kosmo-server-host` → `kosmo-server-headless` 由 `kosmo/0.1/F08/T05` 在布局表列明（决策 16、25、33、47、52–55、57） |
| L12（其余） | 保留停止键的长按时长与紧急动作 | 负责人在测量前定 | 本 ADR 不写；决策 44 按 (i) 使它不进服务器 |

L1、L2 不被引用。各决策落在哪一行、引用了哪些行：

| 决策 | 定的锁定面 | 引用的他行（只写名称与所在任务） |
| --- | --- | --- |
| 决策 1、17 | L8 对象模型 | — |
| 决策 2 | L8 对象模型、线格式 | — |
| 决策 3 | L8 对象模型、错误、传输 | L9 可信核心分界（`kosmo/0.1/F00/T03` D2）：epoch 的值、角色的授予；L6 框架架构（`kosmo/0.1/F00/T02` D1）：平台接口 P7 的格式与尺寸 |
| 决策 4 | L8 对象模型、线格式 | L7 渲染、文字与确定性（`kosmo/0.1/F00/T02` D2）：`PixelFormat` 与 `BufferDesc` 及其校验；L9：缓冲封存（决策 28）；L10 端口（`kosmo/0.1/F00/T03` D3）：内存对象随调用的传法 |
| 决策 5 | L8 对象模型、线格式 | L7：损伤矩形类型；L9：合成与角色 |
| 决策 6 | L8 对象模型 | L9：放置约束、焦点回落、与尺寸不符的缓冲的合成 |
| 决策 7 | L8 对象模型 | L10：输入设备服务的合并（决策 35） |
| 决策 8 | L8 线格式（`KeyEvent` 的线格式与追踪号） | L4 事件记录（`kosmo/0.1/F00/T01` D4）：`KeyEvent`、`ModSet`、`NamedKey`、`MonoTime`；L9：焦点代次与 epoch 的值；L12 键位、重复与停止键的服务器一段（负责人决定，落实于 `kosmo/0.1/F00/T03` D3）：`mods` 高 8 位的含义、`NamedKey` 条目、停止键与保留键不下发；L6：平台接口 P2 的事件 |
| 决策 9 | L8 错误 | L10：传输结果的形状（决策 47） |
| 决策 10 | L8 线格式 | L11 仓库布局（ADR-0033 决策 21）：`kosmo-proto` 零外部依赖 |
| 决策 11 | L8 版本协商 | — |
| 决策 12、13 | L8 传输规则 | L9 执行模型（决策 31）：每轮处理量与轮转；L10：客户端传输端口与带截止的等待（决策 47）、主机传输（决策 54） |
| 决策 14 | L8 对照表格式 | — |
| 决策 15、16 | L8（外壳扩展的规则与所在 crate） | L9：角色的授予（`kosmo/0.1/F08/T03` D1 的会话与角色）；L10：扩展事件交给外壳的路径（决策 47 第 7 点）；L11：crate 集合不变 |
| 决策 18 | L8（计数） | — |
| 决策 19 | L9 0.1 的可信模块清单（分档与落点）；纯核心加外壳的分界 | L11 仓库布局（ADR-0033 决策 21）：crate 集合与层不变；L8 显示协议 v0（`kosmo/0.1/F00/T03` D1）：协议解码是入口 |
| 决策 20 | L9 0.1 的可信模块清单（全局键的服务器一段的识别位置） | L4 事件记录（`kosmo/0.1/F00/T01` D4）：E1 记录（`InputRecord`）与交付键事件的 `usage`；L12 键位、重复与停止键的服务器一段（负责人决定，落实于 `kosmo/0.1/F00/T03` D3）：判定点与去重；L10 端口（`kosmo/0.1/F00/T03` D3）：保留键的配置来源 |
| 决策 21 | L9 纯核心之外的合成规则中与转换有关的一处 | L7 渲染、文字与确定性（`kosmo/0.1/F00/T02` D2）：转换函数与 `PixelFormat` |
| 决策 22 | L9 0.1 的可信模块清单与边界 | L8：`Welcome` 的接口、`QuotaExceeded`；L10：supervisor 停止请求端口；L12：短按的判定 |
| 决策 23、24 | L9 可信模块清单（焦点代次与 epoch 的产生、改变与耗尽；前台会话） | L6 框架架构（`kosmo/0.1/F00/T02` D1）：框架一级的核对；L8：外层印记的线格式；L10：设备服务的 epoch |
| 决策 25 | L9 纯核心规则 | L11：布局表的纯核心定义与 K15；L4、L7：`kosmo-types` 的内容不变 |
| 决策 26 | L9 同进程可拆分 | L8：外壳扩展的请求（`kosmo/0.1/F09/T00`）；L11 仓库布局（ADR-0033 决策 21）：crate 集合与 `kosmo-wm` 的建立任务不变（第 8 点） |
| 决策 27 | L9 预渲染位图自绘 | L7：两款字体与 B21；L8、L10：ADR-0049 的多平面扩展 |
| 决策 28、29 | L9 缓冲封存 | L8：`Released`、`Commit` 的取代与损伤、违规码；L10：复制函数所在的端口、客户端传输端口；L7：`BufferDesc` 与转换 |
| 决策 30–32 | L9 执行模型（B30） | L10：设备端口与 supervisor 端口的不阻塞查询与带截止的等待；L8：传输规则（决策 12）；L6：框架的单线程事件循环不受影响 |
| 决策 33 | L10 端口：两层、落点、根 trait 与等待 | L9 可信核心分界（`kosmo/0.1/F00/T03` D2）：执行模型的轮与等待；L4 事件记录（`kosmo/0.1/F00/T01` D4）：`MonoTime` 与时钟域；L11 仓库布局（ADR-0033 决策 21）：方向规则，crate 集合不变 |
| 决策 34 | L10 显示设备端口 | L7 渲染、文字与确定性（`kosmo/0.1/F00/T02` D2）：`PixelFormat` 四种；L9：只经一处读写外部内存、`forbid(unsafe_code)`；L8 显示协议 v0（`kosmo/0.1/F00/T03` D1）：`MAX_DAMAGE` 同值 |
| 决策 35 | L10 输入设备端口 | L4：`InputRecord`、`HidUsage`、合成释放的 `synthetic`；L9：保留键表、执行模型的取用 |
| 决策 36、37 | L10 最小帧缓冲子集的剖面与持有者交接 | L9：服务器的 epoch、丢帧 |
| 决策 38 | L10（v0 端口不含模式切换） | L9：合成中的旋转 |
| 决策 39–43 | L12 键位表引擎的形状 | L4：`KeyEvent`、`ModSet` 低 8 位、`NamedKey` 的编号规则、两处运行的脚本的投影；L6 框架架构（`kosmo/0.1/F00/T02` D1）：命令的可重复标志、高 8 位不参与匹配；L8：`NamedKey` 与 `mods` 的位随 Keyboard 接口的版本 |
| 决策 44 | L12 短按的判定点与服务器一段的去重 | L9：保留键表与前台会话在 `kosmo-focus`、0 级；L3 作业层（`kosmo/0.1/F00/T01` D3）：按会话取消幂等 |
| 决策 45、46 | L10 supervisor 停止请求端口 | L3：`cancel_session`；L9：全局键的接线 |
| 决策 47 | L10 客户端传输端口 | L8：帧、传输规则与常数；L6：平台接口 P2 的等待与 `WaitEnd`；L9：复制函数；L5 平台边界（`kosmo/0.1/F00/T01` D4）：主机传输所在的边界 crate |
| 决策 48 | 无（决策 61）。是 L10 设备端口在主机上的两个实现 | L10 端口（`kosmo/0.1/F00/T03` D3）：根 trait、显示与输入端口、子集剖面与交接；L7 渲染、文字与确定性（`kosmo/0.1/F00/T02` D2）：四种格式；L9 可信核心分界（`kosmo/0.1/F00/T03` D2）：帧预算的取法 |
| 决策 49 | 无（决策 61）。是 ADR-0045 交来的对齐项在服务器一侧的落实 | L4 事件记录（`kosmo/0.1/F00/T01` D4）：投影与时钟域；L6 框架架构（`kosmo/0.1/F00/T02` D1）：脚本的行与运行器；L9：执行模型与空闲 |
| 决策 50 | 无（决策 61）。`HostWindow` 是 `kosmo-server-host` 内部的接口 | L4：主机归一、`Dropped`、`synthetic`；L10：输入端口的重同步；L12 键位、重复与停止键的服务器一段（负责人决定，落实于 `kosmo/0.1/F00/T03` D3）：主机键位表与保留停止键；L7：共用的转换 |
| 决策 51 | 无（决策 61） | L9：单线程与唯一的等待；L10：根的 `wait` |
| 决策 52、53 | 无（决策 61）。是按 crate 的放行项与例外 | L11 仓库布局（ADR-0033 决策 21）：放行、许可与目标平台集合；B20 |
| 决策 54 | 无（决策 61）。是 L10 客户端传输端口在主机上的实现 | L10：两端的方法与 `Memory`；L8 显示协议 v0（`kosmo/0.1/F00/T03` D1）：帧、传输规则与常数；L9：复制函数与封存；L6 框架架构：两个框架后端是核心库、写 `forbid(unsafe_code)`（ADR-0045 决策 26 第 6 点），本条照它把客户端一端放在 `kosmo-client` |
| 决策 55 | 无（决策 61） | L5 平台边界（`kosmo/0.1/F00/T01` D4）：新 crate 由建它的任务登记，`kosmo` 程序已写定的类别不变；L6：`kosmo-backend-display` 是核心库、对传输泛型；L11：方向与同层依赖，crate 集合不变 |
| 决策 56 | 无（决策 61） | L10：停止请求端口与传输端口；L3 作业层（`kosmo/0.1/F00/T01` D3）：`cancel_session` 与持有线程；L6：检查点与空闲 |
| 决策 57–61 | D5：暂定的范围与标记、ADR-0049 与提案的核对、G8 的范围、主机形态的读法 | L4、L7：ADR-0049 的核对中不成立的复核条件（UD-38）；L6、L7：G8 的检查（`kosmo/0.1/F00/T02` D2）；L11：布局表中 `kosmo-proto` 的暂定条件 |

冲突为 0：每条决策只落在 L8–L10 与 L12 中归本 ADR 的部分之内，主机形态不对应锁定面行（决策 61）；引用他行只写名称与所在任务。没有一条改 L1–L7、L11 或 L12 的其余部分：端口类型不进 `kosmo-types`（决策 33 第 2 点），纯核心不往 `kosmo-types` 加类型（决策 25），`ModSet` 只用 L4 留给 L12 的高 8 位中的 6 位（决策 41），`NamedKey` 只按 L4 的规则增加 PC 修饰键的四条、不改已有编号（决策 43 第 4 点），crate 集合不变（决策 16、55），框架的两个后端仍是核心库、`kosmo` 程序的登记类别不加（决策 55）。会改他行的做法都没有列为候选：新建扩展 crate（L11，决策 16 的候选表前）、主机传输的客户端一端放进 `kosmo-backend-display`（L6，决策 55 的不采纳的放法）；PC 修饰键不交出则要改 L4 的投影规则（决策 43，Q21 第 1、6 项）。

交来的对齐项与答复（由定这些行的 ADR 或任务核对，不一致时按所涉锁定面的改动程序处理）：

| 来源 | 所属 | 答复 |
| --- | --- | --- |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:371`「`KeyEvent` 的线格式与追踪号」 | L8 | 决策 8：逐字段编码、外层印记（`surface`、`epoch`、`gen`）；追踪号 v0 不带（Q18 第 5 项） |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:372`「焦点核心消费 `KeyEvent`，合成释放带 `synthetic`，焦点代次在外层」 | L9 | 一致：焦点核心的输入是交付键事件（决策 22）；离开焦点时的释放由焦点核心合成、`synthetic` 为真（决策 24 第 4 点）；代次与 epoch 由外层附加（决策 8 的印记） |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:373`「设备端口交出 `InputRecord`、换算 IRQ 时间戳，提供丢失之后重同步用的状态查询；停止请求端口的替身调用决策 17」 | L10 | 决策 33 第 4 点、决策 35 第 2、4、5 点、决策 45 第 2 点 |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:375`「键义与 `NamedKey` 的条目；`ModSet` 高 8 位的层状态含义；可重复与可长按的键及参数」 | L12 | 决策 41–43 |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:380`「`ModSet` 高 8 位的层状态含义由它写定」 | L12 | 决策 41：三层各两位，位 14–15 为 0，不需加宽 |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:380`「键位表用到的 `NamedKey` 条目由它提出，只增。」 | L12 | 决策 43 第 4 点：用 ADR-0045 的五条，另提出 PC 修饰键的四条（`ModShift`、`ModCtrl`、`ModAlt`、`ModGui`，暂名） |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:381`「设备端口若在 0.1 就把多个输入设备合进一个队列」 | L10、L8 | 决策 35 第 1 点：不合，逐实例各一个队列，E1 不加设备标识，L4 不变；协议中看不到设备（决策 7） |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:200`（组件表第 34 行，crate “由显示栈 ADR 定”） | 组件表 | 决策 16（负责人已定（Q9，2026-11-16），A）：第 34 行写 `kosmo-proto`（扩展的线上定义与编解码）、`kosmo-server`（角色检查与分发）与 `kosmo-client`（客户端 API），交付任务仍是 `kosmo/0.1/F09/T00` |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:159`「预期边界：`kosmo-server-host`、`kosmo-testkit` 与承载主机传输和进程入口的 crate」 | L5 | 决策 55 第 2 点：`kosmo-server-headless`、`kosmo-client` 与 `kosmo-server-host` 的类别；`kosmo` 程序不加类别 |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:152`「主机归一丢弃主机的重复与指点事件」与 `:153`「主机嵌套后端是归一时注入时钟的读数」 | L4 | 决策 50 第 3 点：一致 |
| `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:162`「主机窗口只经嵌套服务器出现」 | L5 | 决策 48、53：一致 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:759`「四种格式的名称、DRM 读法、X 写 0xFF 与共用的转换（决策 42）」 | L8、L9、L10 | 决策 4：线上只用 L7 的四个名称与码 1–4，DRM 读法只写在对照表的 Buffer 一行；决策 21：合成一侧只调用 `kosmo-types` 的转换函数，X 写 `0xFF` 随它；决策 34 第 2 点：扫描格式是 L7 四种的子集。服务器不据像素值作协议判定 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:759`「传输的带截止等待与外壳扩展事件的路径（决策 31）」 | L10 | 决策 47 第 3 点（`wait` 带截止，与平台接口 P2 同）与第 7 点（扩展事件在 `kosmo-client` 中按接口分流，接收 API 由 `kosmo/0.1/F09/T00` 定）；协议一侧在决策 12 第 8 点、决策 15 第 6 点；主机上在决策 54 第 5 点 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:759`「时间行与检查点行（决策 30）」 | L6 与本 ADR | 决策 49：服务器一侧的运行器收命令、不读脚本文本；跨进程经决策 56 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:759`「主机键位表与 `Cancel`（决策 22）」 | L12 | 决策 43：Escape → `Cancel`，主机键位表的内容 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:759`「焦点代次与 epoch（决策 18）」 | L9 | 决策 23、24；线上的一半在决策 8。认 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:161`「服务器一级焦点代次的取值与改变规则属 L9」，L6 不必在共享类型中另定义焦点代次 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:759`「G8 的检查是否覆盖 `display/`（决策 44、46）」 | 本节（R5） | 决策 60：覆盖 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:759`「`kosmo/0.1/F08/T02` 是否也不抖动（X6）」 | L9 | 决策 21 第 2 点：不抖动 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:751`「不含暂定协议的类型（决策 26）；格式名称（决策 42）」 | L8 被 L6、L7 引用之处 | 一致：协议类型不进平台接口，由 `kosmo-backend-display` 映射（它 `docs/decisions/0045-kosmo-framework-rendering-determinism.md:255`「可依赖暂定的协议 crate 与 `kosmo-client`」）；平台接口 P2 的 `Configure { surface, size }` 由 `AppView.Configure` 映射，`Released { surface }` 由 `Buffer.Released` 映射 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:752`「焦点代次与 epoch 的值（决策 18）；转换函数与向量（决策 42）」 | L9 被 L6、L7 引用之处 | 决策 23、24；决策 21 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:753`「传输端口带截止的等待（决策 31）」 | L10 被 L6 引用之处 | 决策 47 第 3 点 |
| `docs/decisions/0045-kosmo-framework-rendering-determinism.md:755`「重复与长按（决策 13）；键位表的分工与主机键的映射（决策 20、22）」 | L12 被 L6 引用之处 | 决策 42（重复与长按只在服务器计时，不进框架的定时表）、决策 43 |

## 原型（D4）

工件目录的 `prototype/`（crate `f00t03-hostlibs`）：本任务唯一的原型（`progress/history/kosmo/2026-11-15-f00-t03-start.md:57`「原型至多 1 个：D4 的依赖闭包与构建脚本核对，放在项目组工件目录 `kosmo/0.1-f00-t03/`，不进任何仓库，构建经 `heavy.sh`。」）。独立的 Cargo 工作区，工具链 1.99.0，依赖都是 crates.io 的精确版本，`Cargo.lock` 随原型保存（236 个条目，2026-11-16 解析），下载的源码在原型自己的 `cargo-home/` 中。

- 内容：W1–W3 的各种特性组合（W1 默认、x11 与 wayland 都开、只开 x11、只开 wayland；W2 默认、只开 x11、只开 wayland；W3 默认与 `build-from-source`），主机传输可能用到的 libc 与 rustix，以及两个只用 libc 的探针 `shm-probe`、`fdkind-probe`（macOS 上共享内存与描述符种类的本机核对）。脚本只读 `cargo metadata --locked --offline`，对 `kosmo@760285d:layout.toml:37` 的两个目标各取一次闭包，按 kosmo 的 deps 一步（`kosmo@760285d:CONTRIBUTING.md:457`–`:466`）判构建脚本与例外。
- 运行：不编译的步骤不经锁；会编译的步骤经 `heavy.sh --short` 运行（探针与 W1、W2 默认组合的 `--lib` 构建）。本机的 1.99.0 没有 `aarch64-unknown-linux-gnu` 的标准库，Linux 一侧没有构建；W3 没有在本机构建（本机没有 SDL3，`pkg-config` 与 `cmake` 不在 PATH 中）。
- 结果（2026-11-16，只作本机核对，不作收据）：

  | 组合 | Linux | macOS | 并集（deps 一步的口径） | 并集（`cargo tree`） | 带构建脚本的包 | 例外：links / 原生代码 / 许可 |
  | --- | --- | --- | --- | --- | --- | --- |
  | w1-default | 90 | 44 | 116 | 105 | 22 | 1 / 4 / 7 |
  | w1-min | 73 | 44 | 100 | 89 | 20 | 1 / 4 / 7 |
  | **w1-x11（所选）** | 47 | 44 | **74** | 64 | 13 | 1 / 2 / 4 |
  | w1-wayland | 63 | 44 | 90 | 80 | 18 | 1 / 2 / 7 |
  | w2-default | 37 | 6 | 37 | 36 | 10 | 0 / 4 / 2 |
  | w2-x11 | 10 | 6 | 10 | 10 | 3 | 0 / 2 / 0 |
  | w2-wayland | 36 | 6 | 36 | 35 | 9 | 0 / 3 / 2 |
  | w3-default | 6 | 6 | 6 | 6 | 3 | 1 / 2 / 1 |
  | w3-source | 20 | 20 | 20 | 12 | 7 | 5 / 6 / 1 |
  | h4-libc | 1 | 1 | 1 | 1 | 1 | 0 / 0 / 0 |
  | h4-rustix | 5 | 4 | 5 | 5 | 2 | 0 / 0 / 0 |

  （“w1-x11（所选）”：负责人在 Q14 取 W1，2026-11-16。）
- 读码的结论：W1 的构建脚本都不编译 C、不在构建时下载，链接的系统库只有 macOS 的 libobjc 与 Linux 的 libdl；W2 的 minifb 在 macOS 上编译 3 个 Objective-C 文件（本机产出 `libminifb_native.a`），在 Linux 上编译 `scalar.c`；W3 默认链接系统的 SDL3，`build-from-source` 以 cmake 编译 SDL 的 C 源码。H4 的两个包与 w1-x11 的闭包相比新增 0 个。
- 探针（macOS 26.5.2，aarch64）：`AF_UNIX` 的 `SOCK_SEQPACKET` 不支持，`SCM_RIGHTS` 可用；生产者仍持有读写映射时，POSIX 共享内存在第一次 `ftruncate` 之后缩小与扩大都返回 `EINVAL`（输出名为 `ftruncate_shrink_after_map`、`ftruncate_grow_after_map`），生产者解除映射之后再缩小的情形没有测；生产者解除映射并关闭之后接收方的映射仍可读；`SO_NOSIGPIPE` 下对已关闭的对端写入得到 `EPIPE`；`poll(2)` 对流式套接字可用。共享内存对象的 `fstat` 没有文件类型位，普通文件是 `S_IFREG`；普通文件被截短之后，读旧长度末尾的进程收到 SIGBUS。数据的落点：决策 52、54 与候选表。
- 原始输出在 `prototype/out/`，测量各栏在 `draft/D4-hostlibs-measured.tsv`；命令写在 `prototype/README.md`。

## 不采纳的方案

- 各题未选的候选（候选表保留比较记录）：
  - 决策 10：P3-b 定长为主（起草时的推荐；每种消息只有末尾一个数组、没有字符串，离 Wayland 较远，兼容服务逐条翻译时多一层转换，以后的字符串与字节串要以版本另加元素类型）、P3-c（零依赖要自写 TLV，解码器最大，同一消息有多种编码），Q7 取 P3-a。决策 11：P4-a 逐接口次版本（起草时的推荐；一个会话中同一接口只有一个协商的次版本，不能逐对象定版本，与 Wayland 不同），Q8 取 P4-b。决策 16：B（Cargo 合并依赖方所开的特性，外壳与计算器一起构建时隔离不成立）、C（同一消息两份定义），Q9 取 A。
  - 决策 28：C6-b（macOS 上做不到强制，Linux 上每帧一个新的封存缓冲，krepi 要新的内核操作与每帧的 TLB 维护）、C6-c（只有 macOS 有对应，Linux 退回复制，同一服务器两套路径），Q10 取 C6-a。
  - 决策 44：(ii)（反馈要等释放，服务器要知道长按时长并计时兜底，边界上可能两条都发或都不发）、(iii)（多一种 supervisor 到服务器的通知与一个状态，0.1 没有紧急路径，去重照样需要），Q11 取 (i)。决策 45：(a)（作业服务卡住时短按无效，超限终止要另经 supervisor，去重分在两处），Q12 取 (b)。决策 40：(b) 锁存（连续输入要每次先按 Fn）、(c) 锁定（有模式，要可见的指示），Q13 取 (a)。
  - 决策 52：W2（构建脚本编译 C 与 Objective-C，X11 上按 keysym 取键，不能阻塞等待）、W3（要系统的 SDL3 或由构建脚本编译 SDL 的 C 源码，Ubuntu noble 没有 SDL3 的包），Q14 取 W1。决策 51：泵取式（winit 在 macOS 上两次泵取之间停转）、回调式（服务器不能在根的 `wait` 中阻塞，要改 L10），Q15 取窗口线程式。决策 54：H4-b（服务器要按连接起读写线程，每次提交多两次整缓冲的复制，主机上没有描述符传递）、H4-c（跨进程的原子操作，`unsafe` 与代码最多），Q16 取 H4-a；客户端一端改用 rustix（导出 crate 没有直接外部依赖由 ADR-0033 决策 21 写定，属 L11，用包要改 L11），Q17 先答「客户端用 rustix」，重问后取「手写零依赖」。
  - 新义务：Q25 的“随本 ADR 改判据”与“逐项另议”，Q25 取「登记三条 UD」。Q18–Q24 的“逐项再问”未取，七题都按推荐一并确认。
- 不作候选的（理由在所注的决策中）：新建 `kosmo-proto-shell` 一类的 crate（改 L11，决策 16 的候选表前）；事件队列普通部分满即判协议违规（与“只有协议违规关闭会话”“队列满是背压”不合，决策 13）；v0 就带追踪号、0.1 填 0（决策 8）；不加 `Ping`、`Pong`（决策 3）；把角色集合写进纯核心（决策 19）；把跨核心的键加进 `kosmo-types`（决策 25）；应用名称也用固定字形集（决策 27）；处理 `Commit` 时即复制（决策 28）；0、1 级有新工作即结束本轮（决策 30）；超过截止即放弃这一帧（决策 32）；每个端口各带一个等待（决策 33）；服务器映射扫描缓冲（决策 34）；多个输入实例合成一个队列（决策 35）；面板电源与 `Released` 列为子集必有（决策 36）；交接只用一个 `EpochChanged`（决策 37）；查表回落到较少的层（决策 39）；高 8 位每层一位（决策 41）；以速率作重复参数（决策 42）；传输搬运 `kosmo-proto` 的消息类型（决策 47）；嵌套后端以主机窗口的刷新间隔作帧预算（决策 48）；客户端一端放进 `kosmo-backend-display` 或 `kosmo` 程序（改 L6 或 L5，决策 55）；由内核的交付次序决定“已收到”（决策 56）；由 `kosmo/0.1/F08/T03` 先建 `kosmo-wm` 的 trait 与替身策略（改 crate 表的首个任务，决策 26 第 8 点）；`kosmo/0.1/F08/T02` D4 的丢帧改由 `kosmo/0.1/F08/T03` 的循环核对（改判据，决策 32 第 5 点）。
- 起草、核实与拼装中换掉的写法（原因见工件目录的核实记录与拼装记录）：版本粒度的第三个候选与队列满的候选比较（决策项清单写明不比较或 ≤2 个）；溢出在普通部分空出一半时结束；`Released` 一放入服务器就把缓冲当作可写；读到调用的同一轮必须回复；0、1 级有新工作即结束本轮；焦点代次耗尽时持有者变为无而代次不变；复制即转换一次完成；锁存时的复制整个算一片；PC 修饰键不交出、本 ADR 不提 `NamedKey` 条目；主机传输两端都不在 `kosmo-client` 与 `kosmo-server`；客户端一端放在 `kosmo-backend-display`；`kosmo` 程序读环境变量取会合点；macOS 上只核对大小；嵌套后端以主机窗口报告的刷新间隔作帧预算；无头服务器的程序入口由 `kosmo/0.1/F08/T03` 交付；macOS 上以 Mach 内存条目作退路。

## 未改变的事项

- ADR-0033 的正文与锁定面表（“关系”所列的两处读法只加注记）；L1–L7、L11 与 L12 中不归本 ADR 的部分（保留停止键的长按时长与紧急动作，负责人在测量前定）；29 个 crate；B13、B20、B21、B25、B30、B53。
- 其他任务的判据：没有改写任何任务行；给下游的读法、建议与需求由各任务的开工记录纳入或拒绝，新义务按 Q25 处置。开工数据文件不改，对象清单仍是 15 行、N = 6。
- 研究文档、krepi 与 kalyx。与研究的偏离只在本 ADR 写明：`Welcome` 不带会话号、角色与配额（决策 3）；键事件不带研究草图的追踪号、键位表标识与文字（决策 8）；会话与角色在服务器的 A 档模块而不在纯核心（决策 19）；`kosmo-wm` 只依赖 `kosmo-types`（决策 26）；每个视图一份私有副本（决策 29）；“丢掉这一帧”读作这一截止不出新帧（决策 32）；面板电源与 `Released` 在子集中可缺（决策 36）；失去焦点由服务器合成释放（决策 50）；嵌套后端不模拟 SPI 的带宽（决策 48）；研究 I03 的示例把 Esc 写作停止键短按（`docs/research/kosmo-target/i-platform-integration.md:286`「按 Esc 时，事件经键位表成为停止键的短按」），本 ADR 以 Escape 为 `Cancel`、F12 为主机上的停止键（决策 43）。kosmo 仓库在批 1 不改。
- 不在本 ADR：协议与服务器的实现（`kosmo/0.1/F08/T00` 起）；嵌套后端（`kosmo/0.1/F08/T05`）；外壳特权扩展的消息（`kosmo/0.1/F09/T00`）；对 krepi 的需求 v1（`kosmo/0.1/F04/T04`）；协议 v0 与设备端口 v0 的登记（`kosmo/0.1/F04/T03`）；GUI 威胁模型（目标全集 0.2 的 S18）；剪贴板中介与截屏授权（S13、S12）；krepi 一侧的比较（`krepi/0.1/F01/T04`）；开发键盘与产品键盘的键位表（目标全集 0.4、0.5）。留给以后：受信呈现的代码（0.2 的 S15、H05）；重连（S14）；帧调度与呈现反馈（S08、S09）；`display/` 中超越函数的来源（决策 60）；核对与新义务的执行者（UD-38、UD-46，新义务按 Q25）。

## 后果与取舍

- **收益。** L8–L10 与 L12 中归本 ADR 的部分在首个代码之前写定。协议的线格式与版本取 Wayland 的形状（多变长段、对象在绑定或创建时定版本），兼容服务逐条翻译时少一层转换，以后的字符串与字节串直接是段；解码仍零分配，每条帧恰有一种编码（帧长与各段一致的一条），模糊测试与往返可以逐字节比较；只有协议违规关闭会话，队列满与慢客户端不丢会话。可信核心的三个纯核心只依赖 `kosmo-types`、不读时钟、不用浮点与哈希容器、任何输入都不 panic，可以穷举核对；共享内存只在一个复制函数中读。执行模型使输入与停止的处理次数不取决于合成的快慢。端口分两层、服务器只在一处等待，无头、嵌套与 krepi 上同形；键位表是数据，换键盘只换表；停止键短按的服务器一段不计时。主机窗口库的构建脚本不编译 C，主机传输服务器一端的包都在窗口库的闭包之内。
- **代价。** 解码器要处理多个段的计数、补齐与上限，可信基入口的代码与检查比定长为主多，唯一编码靠另加的一条；会话按对象存版本，`Bind` 与创建请求都带版本，`kosmo/0.1/F08/T00` 的负例与版本用例随之增多。每帧复制损伤面积，每个视图一份私有副本，计入会话配额；设备上 `write_scanout` 每帧再多一次按损伤的复制。协议与执行模型的常数没有测量依据。主机传输在两个 crate 中有 `unsafe`，`kosmo-client` 要登记为边界（Q16、Q17）。窗口库的闭包 74 个、7 组同名多版本、例外 7 条；嵌套服务器多一个窗口线程（Q15）。PC 修饰键的四条 `NamedKey` 与层状态机、长按在 0.1 没有框架一侧的绑定或用户可见的调用者。一批核对与需求交给下游与 krepi，在归属任务纳入之前没有执行者。
- **风险**：
  1. 协议设计的错由 kosmo 承担（`docs/research/kosmo-target/s-display-server.md:192`「协议设计的错由 kosmo 自己承担」）；P3-a 的解码器多一类缺陷来源：段的计数与帧长不一致、补齐与逐段上限（决策 10 第 3、4 点），缓解是 `kosmo/0.1/F08/T00` D2 的负例与模糊测试逐段覆盖、按级 2 评审；P4-b 使同一接口的对象可以处在不同版本，收发两方都要按对象取参数表（决策 11 第 4 点）。外壳扩展放进 `kosmo-proto`（Q9 取 A）后，暂定 crate 的范围包括扩展，扩展在 0.2 定稿时的修订与核心共用一个暂定标记。
  2. `R = B_max + 2` 依赖“每个缓冲至多一条未取走的 `Released`”（服务器在 `Released` 被取走之前不把缓冲当作可写，决策 4）“同一时刻至多一条未取走的 `Overflow`”（决策 13 第 3 点）“会话一生一条 `Violation`”三条，前两条又依赖服务器读得到事件队列的读位置；分发若写错，预留会不够而服务器只能阻塞或丢必达事件。缓解：`kosmo/0.1/F08/T03` 的级 2 评审，三条写成可穷举核对的性质（含“不读事件却反复提交”的客户端）。
  3. 焦点离开的预留改由 `Overflow` 承担（决策 12 第 6 点的读法），溢出期间的 `Leave` 与合成释放不单独送达；客户端若不按决策 8 处理 `Overflow`，会以为焦点与按键还在。缓解：`kosmo-client` 的客户端一侧一致性套件（`kosmo/0.1/F08/T04` D1）含一条溢出用例。
  4. 传输的要求（`queued_before`、调用之前的帧可取、事件的读位置、回复槽、预留部分、随调用转授一个内存对象，决策 47 第 5 点）要 krepi 的传输支持；这是对 krepi 的传输需求，随 UD-39 的补充交 `kosmo/0.1/F04/T04`，不满足时按复核条件第 13 条。主机传输与 krepi 并不等价（描述符传递对 capability 的转授、`poll` 对 krepi 的通知），唯一的核对是 krepi 的 CI 重跑客户端一侧套件：`docs/research/kosmo-target/i-platform-integration.md:512`「krepi 的 CI 重跑客户端一侧套件是唯一的核对」。
  5. 常数没有测量依据：协议的 `MAX_FRAME`、`MAX_DAMAGE`、`C_E`、`C_R`，执行模型的 `SLICE_PX`、`REQ_PER_ROUND` 与默认帧预算。Wayland 的经验是上限太小会误杀客户端（`docs/research/kosmo-target/s-display-server.md:1349`「上限的数值要按实际负载定，太小会误杀正常客户端」）；按决策 13 与 32，误设只造成丢事件、改变帧率与时延，不丢会话，不改变输入的处理次数。
  6. 0.1 没有重连：服务器结束或会话被判违规时应用退出（`plans/kosmo-0.1.md:309`「服务器被杀时客户端得到可区分的错误，应用不 panic」）；同进程的窗口策略 panic 也结束服务器（决策 26）。缓解：策略的工作有界、无输入输出，替身策略的测试，故障范围写进文档。
  7. 进程内实现只对替身（决策 47 第 1、6 点），真实的客户端与服务器只在两个进程中经主机传输相连；跨进程的逐字节相同依赖控制连接、逐步钩子与计数屏障三者都写对（决策 56）。缓解：`kosmo/0.1/F08/T04` D2 先以一个客户端核对，`kosmo/0.1/F07/T01` 再加第二个。
  8. 复制的成本与内存：每帧复制损伤面积、每个视图一份私有副本（决策 28、29），设备上 `write_scanout` 再复制一次（800 × 480 × 4 = 1,536,000 B 的整帧是上界）；大屏、多视图时内存翻倍，Pi 5 上的成本未测。缓解：只复制损伤，私有副本计入会话配额，复核条件第 7 条。
  9. 复制之前的改写：客户端在提交与锁存之间改写缓冲，它自己的画面会撕裂（协议已写明客户端不应这样做）；合成慢时这一窗口变长。只影响该客户端，`Released` 之前改写属客户端违约，不需服务器检测。
  10. `unsafe` 的位置：服务器一端读映射内存的 `copy_rows` 与只读映射是 kosmo 中唯一读外部内存的 `unsafe`，缺陷会让服务器读到别的内存或崩溃；H4-a 下客户端一端的手写 FFI 与写映射在 A1 的导出 crate `kosmo-client` 中，两种系统的 `msghdr` 布局写错时不一定在测试中暴露，macOS 一侧又没有 CI。缓解：都单独成模块、按级 2 评审（`docs/decisions/0033-kosmo-long-term-plan.md:352`「设备端口与客户端传输端口」），布局以编译期的大小与偏移断言对照系统头文件，服务器一端对矩形与步长的边界做模糊测试。
  11. macOS 上的对象判定：服务器以 `fstat` 没有文件类型位判定 POSIX 共享内存对象，这是本机观察，不是文档写明的保证（决策 54 的表）。某个 macOS 版本改了这一点时，判定会拒绝合法的对象（建缓冲失败，不会收到信号），由本机核对发现（复核条件第 17 条）。另一处未核实：本机核对只覆盖生产者仍持有读写映射时不能改大小（探针缩小对象时没有解除生产者的映射）；客户端先解除映射（或从未映射）再缩小对象的情形没有测。若这时能缩小，恶意的本机客户端可使服务器读映射时收到 SIGBUS 而结束；主机传输只在开发主机上，不是设备上的安全边界。缓解：送审之前或由 `kosmo/0.1/F08/T04` 开工时，在同一原型中加一次运行补测（不算第 2 个原型），能缩小时按复核条件第 17 条处理。
  12. 合成慢时：帧做完再交（决策 32 第 3 点），交出的帧是锁存时的内容，可能已被更新的提交取代，下一帧随即锁存最新的；3 级每轮一片（决策 30 第 3 点），2 级很忙（多会话同时洪泛）时一帧要跨很多轮，帧率随之下降，输入与请求的处理不受影响，合成仍每轮前进。焦点代次耗尽后不再改变焦点（决策 24 第 5 点）：`u64` 实际耗不尽，规则只为全函数与测试而写。
  13. 端口假设与 krepi 冻结的 IF-24 不同：决策 34–37 暂定，按复核条件第 4 条对照；`write_scanout` 与能力位让大部分差别在集成入口中适配。
  14. (i) 之下长按会先触发一次短按的取消：使用者先看到“正在停止”，随后是紧急路径的结果；界面要如实显示（受信呈现在目标全集 0.2，紧急路径的 kosmo 一侧在 0.4 的 K05）。
  15. 主机键位表只有美式布局，非美式主机键盘得到美式的字符；主机默认的重复与长按参数不是测量值。层键 v0 不交出，要原始键码的客户端（兼容服务）以后以 Keyboard 接口的新版本加入；PC 修饰键交给客户端，0.1 的框架对它们没有绑定；层状态机与长按在 0.1 没有用户可见的调用者（UD-54）。
  16. 窗口库的闭包与维护：74 个包、7 组同名多版本，`display/` 的锁文件与审计面随之变大（`docs/decisions/0033-kosmo-long-term-plan.md:430`「`display/` 的锁文件含窗口库的闭包，可信基所在工作区的审计面变大」）。缓解：窗口库只在一个 crate 中，例外逐条写理由，升级按放行的规则。
  17. Linux 一侧未在本机构建：结论来自依赖解析与读码；dlopen 的库名与构建时不要开发包两点，由 `kosmo/0.1/F08/T05` D3 在托管 runner 上首次构建时核对，不合即登记发现。只开 x11 时 Wayland 桌面要有 XWayland（各桌面未核实）。窗口线程式依赖窗口库在主线程上运行它自己的事件循环，macOS 的某个版本另有要求时由本机核对发现。
  18. 预览被当作设备证据。缓解：窗口标题写明“预览，不代表设备行为”，门只认托管 CI（`docs/decisions/0033-kosmo-long-term-plan.md:285`「kosmo 的门只认托管 CI」）。
  19. 执行者缺口：L4、L7 的复核条件没有执行者（UD-38）；G8 的检查与负例的执行者未定（UD-46，决策 60 把 `display/` 纳入范围）；新义务在 Q25 处置、归属任务纳入之前没有执行者。
  20. `kosmo/0.1/F08/T04` 的规模：决策 54–56 让它交付主机传输两端（服务器一端与两种系统的手写 FFI）、无头服务器程序与逐步模式、控制连接、逐步钩子、计数确认与取消消息，比计划设想的规模（`plans/kosmo-0.1.md:325`「M；≤2 PR；评审按级 2（客户端传输端口，B74）」）多。缓解：开工时按 TS-07 衡量，超出时按 TS-07 停止交负责人。

## 复核条件

按开工 Q3 的“改动”读法写（`progress/history/kosmo/2026-11-15-f00-t03-start.md:35`「负责人复核并改动了 A5 或 A8 的分界才触发，复核后不改分界的不触发（负责人 Q3）。」）。

1. **ADR-0033 决策 12（锚 T04）的复核。** 锚 T04 已由 ADR-0049 触发、由本 ADR 吸收（决策 58）。以后只在负责人按 `krepi/0.1/F01/T04` 登记的发现复核并改动了 A5 或 A8 的分界时触发，复核后不改分界的不触发。任务行写的条件：`plans/kosmo-0.1.md:209`「该 ADR 或负责人按其登记的发现对 A5、A8 分界的复核，改变开发显示路径、驱动形态、渲染路径的硬件一侧、事件或扫描输出格式时，复核 L8、L10 与受影响的 `kosmo/0.1/F08` 任务」。受影响的任务：`kosmo/0.1/F08/T00`、`kosmo/0.1/F08/T01` D4、`kosmo/0.1/F08/T03` D2–D3、`kosmo/0.1/F08/T04` D1、`kosmo/0.1/F08/T05` D2。L9 与 L12 中受影响的条目一并列出：A8 改动时决策 20、22 的全局键一段、决策 30 的控制级与决策 44；A5 改动时决策 30 的设备事件、决策 31 的帧预算来源与决策 19 的设备后端。L9 不是暂定（决策 57），这些条目的改动经复核行的“显示栈 ADR 的补充”（`plans/kosmo-0.1.md:118`）办理，经负责人批准。主机形态随 L10 的设备端口与 L8 的传输规则改，决策 48–56 自己的机制（窗口接口、主线程、窗口库、主机传输的做法）不因此复核。本次 ADR-0049 的触发中 L4、L7 的条件按 krepi 的核对不成立，它们以后的执行者仍缺（UD-38）。
2. **修订的兼容性。** 由复核触发的修订可以不兼容，经负责人批准；其余修订只做兼容修订（`plans/kosmo-0.1.md:209`「由复核触发的修订可以不兼容，经负责人批准，其余修订只做兼容修订」）。冻结之前的不兼容修订不改主版本，以新的固定提交登记（决策 11 第 6 点）；外壳扩展同一规则（决策 15 第 3 点）。
3. **登记与冻结。** 0.1 登记（`kosmo/0.1/F04/T03` D1）：以固定提交登记 v0 的 6 个对象、决策 18 的消息数与外壳扩展的条数，写“v0 暂定”与本节的条件；设备端口 v0 的条数与子集剖面的条数随 `kosmo/0.1/F04/T03` D2（决策 33 第 8 点、36、46 第 6 点、47）。v0 在与 krepi 0.2 配对的版本的 dev.1 冻结（`plans/kosmo-0.1.md:209`「v0 在与 krepi 0.2 配对的版本的 dev.1 冻结」）；冻结时复核决策 10 的常数与决策 12 的队列容量是否有 krepi 传输上的测量依据。
4. **krepi 0.2 实例化时的 IF-24。** 把决策 34–37 与 krepi 冻结的 IF-24（含最小帧缓冲子集）逐项对照（目标全集 0.4 的 I08）。IF-24 的操作能映射到端口的，端口不改、由集成入口适配；不能映射的（例如子集缺了决策 36 列为必有的一条），按 L10 的改动程序处理。“镜像”的轴随需求 v1 的答复写入决策 34 第 2 点的变换集合。
5. **硬件平面（ADR-0049 决策 3）。** `docs/decisions/0049-krepi-display-input-connections.md:114`「kosmo 要用硬件平面时，按决策 3 以 IF-24 的扩展在 HVS 路径上加多平面，并复核 kosmo 的 L8、L10。」复核 Surface 与 AppView 是否要新的待定属性（平面、变换），按决策 11 以接口的新版本加入的属兼容修订；显示设备端口加平面的配置，以兼容修订加入；主机的设备模型随 L10 改（决策 48）。受信呈现的做法不因此重开（负责人 A6 子项 (iii) 不采用硬件平面），要重开须负责人另行决定。
6. **GUI 威胁模型 ADR（L9 的条件）。** `docs/decisions/0033-kosmo-long-term-plan.md:265`「0.2 的 GUI 威胁模型 ADR」：它合入时复核决策 19 的分档、决策 22 的可信模块清单（0.2 起加入的可信标示区、截屏与剪贴板中介由它给出需求来源）、决策 27 的受信呈现与决策 26 是否把窗口策略拆进外壳进程。
7. **Pi 5 上的复制与合成成本（决策 28）。** 目标全集 0.4 的 S07 在 Pi 5 开发显示上测合成耗时与推送字节时，一并测锁存时的复制；复制使按键回显或整帧更新超出帧预算时，另以 ADR 复核封存方式（C6-b 以 krepi 提供撤写与交回的操作为前提），并按测量调整决策 31 的常数（调常数不改规则）。
8. **两个执行上下文（B30）。** 服务器在 krepi 0.3 的满载验收之前要把输入路由与合成分成两个执行上下文时，按 B30（`docs/decisions/0033-kosmo-long-term-plan.md:308`「若服务器在 krepi 0.3 的满载验收之前要两个执行上下文」）以 krepi 0.2「线程化运行时、熵与挂钟」为 0.5 的前提，复核决策 30–32；嵌套后端的窗口线程式不变，只是服务器线程变为两个（决策 51）。
9. **krepi 0.2 的共享缓冲（决策 28 第 5 点）。** krepi 0.2 前复核或实例化对“只读授予”与“读取期间撤权不致命”给出否定答复时，复核决策 28 在 krepi 上的一栏（例如改用 krepi 0.2 的用户故障处理做可恢复的复制，`krepi@e099b40:docs/architecture.md:763`「- **Fault handler.** A synchronous exception of a thread in EL0 that is a」）。
10. **界面语言（B59）与产品键盘。** 首个设备版本之前定下的界面语言含中日韩或从右到左的文字时，复核决策 27 的字形集与名称位图的做法；带来死键或第 3 级时复核决策 39。kyto 两族的键盘选型 ADR（横握 `kyto/0.1/E00/T01`、翻盖 `kyto/0.1/E00/T04`）合入时，核对层键与 Fn 的动作在决策 40 之内；要组合键、序列键或别的动作时按 L12 的改动程序加入。
11. **长按时长与紧急动作**（`docs/decisions/0033-kosmo-long-term-plan.md:268`「长按时长与紧急动作由负责人在测量前定」）。负责人定下时核对决策 44：按 (i)，长按时长不进服务器，服务器一段不改；紧急动作若含重启显示服务器，交目标全集 0.4 的 K05、S14。
12. **krepi 对停止键事件的两项决定**（ADR-0033 决策 20 交 krepi 的“长按之后是否仍送按下与释放”，与决策 44 第 4 点“按下立即转交”的需求）：前者按 (i) 不影响服务器；后者被拒、驱动推迟 `Press` 时，短按的即时性不成立，复核决策 44。supervisor 控制端点的 IPC 与受限 capability 由 krepi 规定时（需求 v1 的答复，或目标全集 0.4 的 K05），核对决策 45、46 的请求与回报；分阶段回报与前台会话的登记以兼容修订加入。
13. **krepi 上的传输**（目标全集 0.4 的 S01、I09；UD-39）：krepi 的 IPC 不能满足决策 47 第 5 点的某项（例如读位置的可见次序）时，复核 L8 的传输规则（决策 12）与决策 47。
14. **慢客户端的断开（目标全集 0.2 的 S17）。** S17 定“每客户端有界队列与断开规则”时复核决策 13（UD-53）。
15. **窗口库的版本。** 以下三种情形之一出现时，按放行的规则换版本：winit 0.31 正式发布并要采用，有影响所选闭包的安全公告，工具链升级后构建失败。换版本后需要决策 52 表外的例外的，按 TS-07 第 8 项交负责人。
16. **原生 Wayland。** 托管 runner 只能提供 Wayland 的虚拟显示，或开发主机没有 XWayland 时，按决策 52 第 6 点经负责人加 `wayland` 特性。
17. **主机共享内存的语义。** macOS 或 Linux 改变共享内存对象的大小规则或 `fstat` 的报告时（例如 macOS 允许缩小已映射的对象），重跑原型的 `shm-probe` 与 `fdkind-probe`；补测生产者解除映射之后能否缩小（风险第 11 条）时同此。结果不合决策 54 的，登记一条发现，并复核决策 28 第 4 点在 macOS 主机上的做法。
18. **主机的设备模型。** ADR-0049 决策 5 排除的 SPI 屏若被重新纳入，带宽模型另由计划变更加入（决策 48 第 2 点）。

复核结论写入新的 ADR 或复核行，不追改本 ADR。

## 执行与证据

- 本 ADR 是 `kosmo/0.1/F00/T03` 的 PR 1（M，≤2 PR，级 0）。同一 PR：0.1 状态页（F00/T03 一行、导言、下一步；发现登记按 Q25 加入 UD-53–UD-55，补写 UD-28、UD-32、UD-38、UD-39、UD-41、UD-46，UD-33 按 Q13 的回答（(a) 按住生效）移到“已处置”）与批 1 的记录，须从 README 可达；ADR-0033 的“后续变更”注记两处（决策 19 的“纯核心”，Q19 第 1 项；决策 33 的 B30，Q15；两处读法负责人都已取）。
- Q7–Q17、Q19–Q25 的回答已写进对应的决策、候选表与“负责人的回答”（2026-11-16）；Q18 按 Q7、Q8 的所选重拟后再问，回答写入之后负责人批准，PR 合并。
- 给下游的事项不改判据（条目与出处在工件目录 `adr-draft/findings.md`）：
  - 读法（由各任务的开工记录照冻结）：`kosmo/0.1/F08/T00` 的暂定条件写法、`C_E`、`C_R` 与错误码用例的形式，D2 的上限按段计，D3 的“次版本取双方都支持的部分”按 P4-b 读作对象建立时的版本不高于双方所支持的、K 例按对象计（决策 9、10、11、12、57）；`kosmo/0.1/F08/T01` 的“焦点会话”读作前台会话、“持有者消失”是第四种原因、短按 1 例的写法、D4 的“模拟的 supervisor 端口”读作记下 `kosmo-focus` 停止决定的测试替身（决策 24、44、46）；`kosmo/0.1/F08/T02` 的“已提交内容”及以测试给出的复制函数核对、`B_max`、`SLICE_PX` 与默认帧预算、D4 的丢帧 1 例由测试驱动的轮在 `kosmo-compositor` 的帧状态上核对（决策 28、31、32）；`kosmo/0.1/F08/T03` 的洪泛循环数与 `REQ_PER_ROUND`、设备端口一致性套件按决策 34–37 的全部条目冻结、IRQ 时间戳（UD-41 的最后一处）、建 `kosmo-server-headless` 时的边界类别、测试键位表核对层状态机、策略 trait 先写在 `kosmo-server` 而替身策略在 `kosmo-server-headless`、停止请求端口与无头后端的替身、像素摘要照 ADR-0045 的 X10 用精确锁定的包求 SHA-256（决策 26、31、33、40、46、49、55，像素摘要按 Q17）；`kosmo/0.1/F08/T04` 交付主机传输两端、无头服务器程序的入口与逐步模式，建 `kosmo-client` 时登记为边界，客户端库与服务器不能链进同一进程，定取消消息与客户端一端的处理者钩子，规模按 TS-07 衡量（决策 47、55、56，风险第 20 条）；`kosmo/0.1/F08/T05` 的 7 条例外与闭包条数、runner 上的库与 Xvfb、窗口库名单怎样进布局检查、F12 在 macOS 上能否交给窗口（决策 43、52、53）；`kosmo/0.1/F06/T04`、`kosmo/0.1/F07/T00`、`kosmo/0.1/F07/T01` 的两处运行的事件脚本写修饰键的行（决策 39、43）；`kosmo/0.1/F07/T01` 的 `--display <路径>`、两个进程的逐步推进、停止替身与 `kosmo` 一侧的处理者、运行命令，以及 D4 的调用关系探针在服务器进程中的结果怎样并入本场景的调用链（决策 47 第 1 点、55、56）；`kosmo/0.1/F09/T00` 的探测与无响应报告、扩展的必达事件、接收 API、没有前台会话时的反馈、组件表第 34 行，以及建 `kosmo-wm` 时把策略 trait 与消息类型从 `kosmo-server` 移入（决策 3、15、16、26 第 8 点、44、47）；`kosmo/0.1/F04/T03` 的对象、消息、错误码、端口与剖面的条数（复核条件第 3 条）。
  - 建议（不约束下游）：`Commit` 的损伤数组为空时的含义、调用附带了内存对象而该调用不收内存对象时的结果，由 `kosmo/0.1/F08/T00` 的契约写定；溢出结束、补发 `Enter` 之后，客户端可能收到溢出期间按下的键的 `Release` 或 `Repeat`，怎样丢弃留给 `kosmo/0.1/F08/T04` 的一致性套件（决策 13）。
  - 对 krepi 的需求（交 `kosmo/0.1/F04/T04` D1，都在其“至少含”的停止键路由、设备服务、共享缓冲与传输几类之内，开工时纳入或拒绝）：输入驱动不为长按判定推迟保留键 `Press` 的转交；supervisor 合并同一会话的并发停止、紧急停止为超集、分阶段回报；按会话授给服务器的受限停止 capability；IF-24 一侧的能力位、`HolderLost` 与 `EpochChanged` 的语义（子集第 6 条为必有）、IRQ 时间戳的换算、状态查询、逐实例的描述与保留键登记、“镜像”的轴；共享内存对象的只读授予与一次复制期间撤权或死亡不致命；应用登记中由受信一方预渲染的名称位图（决策 27、28、34–37、44–46）。传输一类写进 UD-39 的补充（决策 12、47 第 5 点），前台会话的登记写进 UD-32 的补充（决策 45 第 4 点）。
  - 新义务（负责人已定（Q25，2026-11-16），登记为发现）：UD-53 慢客户端的断开与“只有协议违规关闭会话”（决策 13，目标全集 0.2 的 S17）；UD-54 层状态机与长按在 0.1 没有用户可见的调用者（决策 40、42，下一次 kosmo 计划变更或负责人）；UD-55 由 OFL 字体生成位图字形集是否算修改版本（决策 27，目标全集 0.2 的 S15）。编号在 PR 时按状态页核对。
- 告知（本 ADR 合并后交）：krepi 会话，ADR-0049 的核对结论（决策 58，不合之处 0）与交需求 v1 的各项；kyto 会话，Fn 层的作用与 `ModSet` 的层状态（决策 40、41），供两族键盘选型 ADR 参考。
- 批 2（D6）：kosmo 的 PR 把决策 1–56 的规则写进 `docs/architecture.md` 的显示栈一节（英文，不写编号，写明 v0 暂定），相对链接失效为 0。已有的几句与本 ADR 对齐：`kosmo@760285d:docs/architecture.md:683`（`ModSet` 高位“defined with the key maps”，按决策 41）、`:1137`–`:1138`（epoch 与焦点代次的值由显示服务器的可信核心定义，按决策 23、24）、`:1192`（主机键的映射，按决策 43）、`:1343`（传输的带截止等待，按决策 47）。组件表的两行随之改说明（交付任务不改）：`kosmo@760285d:docs/architecture.md:1831` 的无头服务器后端另含主机传输的服务器一端、无头服务器程序与逐步模式，其中只读映射与 `copy_rows` 两个模块有 `unsafe`，由 `kosmo/0.1/F08/T04` 加入（ADR-0043 组件表第 28 行的交付任务仍是建 crate 的 `kosmo/0.1/F08/T03`）；`kosmo@760285d:docs/architecture.md:1833` 的客户端库另含主机传输的客户端一端，以手写 FFI 实现、登记为边界（决策 54、55；ADR-0043 组件表第 30 行）。
- 证据在工件目录 `kosmo/0.1-f00-t03/`：起草稿与核实记录（`draft/`）、拼装记录、题面与发现（`adr-draft/`）、原型（`prototype/`）、开工准备（`start-prep/`）与 `decisions.md`。

## 负责人的回答

负责人经提问工具回答，原文在工件目录的 `decisions.md`（不入库）。下表照录所选选项的原文，按日期与题号排列；开工的六题（Q1–Q6）同时写在开工记录的各条中。

| 日期 | 题 | 决策 | 所选（原文） |
| --- | --- | --- | --- |
| 2026-11-15 | 开工 Q1 | 1、17、18 | 只计 v0 对象，N=6 (Recommended) |
| 2026-11-15 | 开工 Q2 | 1、15、16 | 不计入 N，归 F09/T00 (Recommended) |
| 2026-11-15 | 开工 Q3 | 58，复核条件 | 改动分界才触发 (Recommended) |
| 2026-11-15 | 开工 Q4 | 34–38、57、58 | 只算 ADR-0049 写定的端口细节 (Recommended) |
| 2026-11-15 | 开工 Q5 | 39–44，锁定面核对 | 三项，含交来的项 (Recommended) |
| 2026-11-15 | 开工 Q6 | 52 | 三个候选，加 SDL3 |
| 2026-11-16 | Q7 | 10 | P3-a 多变长段 |
| 2026-11-16 | Q8 | 11 | P4-b 绑定时定版本 |
| 2026-11-16 | Q9 | 16，Q18 第 14 项 | A 与核心同 crate (Recommended) |
| 2026-11-16 | Q10 | 28、29 | C6-a 提交时复制 (Recommended) |
| 2026-11-16 | Q11 | 44 | (i) 按下即判定 (Recommended) |
| 2026-11-16 | Q12 | 45 | (b) 控制端点 (Recommended) |
| 2026-11-16 | Q13 | 40、41 | (a) 按住生效 (Recommended) |
| 2026-11-16 | Q14 | 52、53 | W1 winit 组合 (Recommended) |
| 2026-11-16 | Q15 | 51 | 窗口线程式 (Recommended) |
| 2026-11-16 | Q16 | 54、55 | H4-a 共享内存 (Recommended) |
| 2026-11-16 | Q17 | 49、54、55 | 客户端用 rustix（被同日的重问取代） |
| 2026-11-16 | Q17（重问） | 49、54、55 | 手写零依赖 (Recommended) |
| 2026-11-16 | Q18 | 1–18 | 按推荐一并确认 (Recommended)（按 Q7、Q8 的所选重拟后回答） |
| 2026-11-16 | Q19 | 19–29 | 按推荐一并确认 (Recommended) |
| 2026-11-16 | Q20 | 30–32 | 按推荐一并确认 (Recommended) |
| 2026-11-16 | Q21 | 39–43 | 按推荐一并确认 (Recommended) |
| 2026-11-16 | Q22 | 33–38、45–47 | 按推荐一并确认 (Recommended) |
| 2026-11-16 | Q23 | 48–50、53、55、56 | 按推荐一并确认 (Recommended) |
| 2026-11-16 | Q24 | 57、60、61，复核条件 | 按推荐一并确认 (Recommended) |
| 2026-11-16 | Q25 | 13、27、40、42；“执行与证据”的新义务 | 登记三条 UD (Recommended) |

非推荐项三处：开工 Q6（推荐是两个候选、不列 SDL3）；Q7（推荐 P3-b 定长为主，决策 10 照 P3-a 改写）；Q8（推荐 P4-a 逐接口次版本，决策 11 照 P4-b 改写）。Q17 先取非推荐项「客户端用 rustix」；原题没有写出“导出 crate 零外部依赖”属 ADR-0033 决策 21（L11），同日以补足的题面重问，取「手写零依赖 (Recommended)」，取代前一回答（决策 54 第 2 点）。Q23 回答时的题面写着“客户端一端按 Q17 用 rustix”；Q23 各项只定客户端一端的放置（第 5 项），不定它的写法，写法按重问的 Q17。

一并确认的各项：Q18–Q24 各项与决策的对应见工件目录 `adr-draft/questions.md`。Q18 已按 Q7、Q8 的所选重拟为 16 项（第 15、16 项是 P3-a、P4-b 的细则），同日按推荐一并确认。

负责人批准：2026-11-16，经提问工具，「批准，合并 (Recommended)」。

---
kind: adr
date: 2026-11-27
status: accepted
projects: [krepi]
relations:
  - {type: reinterprets, adr: ADR-0023, part: "第 1.2 节 G-47、G-51"}
concludes: [OD-K34]
basis: [progress/history/krepi/2026-11-27-f00-t09-plan-change.md]
---

# ADR-0068：krepi check 工作流的形式化一步在单独作业中运行（改变 ADR-0023 G-47、G-51 的读法）

- 日期：2026-11-27（America/Los_Angeles）；负责人的决定作于同日。
- 编号：0068。写作时 main（`cc7ff1a0`，koine #709 的合并提交）上最大的编号是 0067（[ADR-0067](0067-krepi-gate-lanes-and-parts.md)）；本机各 worktree、本地分支与 origin 的全部分支中都没有占用 0068 的草稿。检查脚本要求编号连续，开 PR 与合并前再查一次，先合并者取号。
- 状态：已采纳（经负责人批准后合并，第 116 项）。标“负责人已定”的各条直接来自负责人第 108、112、114、115 项（OD-K34），写明题号；决策 4、5 标“规则推出”，由第 116 项以该次回答为准批准 ADR 的内容一并确认；标“规则推出”的各条由决定按 ADR-0023 与 krepi `docs/conventions/testing.md` 的现行规则推出。
- 后续变更：暂无。
- 依据：负责人 2026-11-27 在协调会话（`krau1`）中以结构化问题作出的决定。回答原文在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/krepi/v01-t01/owner-answers.md`（不入库），所据的时长分析在 `artifacts/krepi/kd267/timing.md`。与本 ADR 有关的各项照录如下（第 108–113 项的未选项在同一文件的“补记”一条，据提问原文补写），其余见 [计划变更记录](../../progress/history/krepi/2026-11-27-f00-t09-plan-change.md)：
  1. 第 108 项：“提速做法：选‘套件与形式化各成作业’（非推荐项；推荐的是只把 QEMU 启动套件移成并行作业）。QEMU 启动套件与形式化一步（含拉镜像）各移成 check 工作流中的单独作业；已告知负责人这与‘形式化一步必须在 check 收据里’的现行规则相抵、可能要 ADR、超出 S 级。”
  2. 第 112 项：“ADR：另写 ADR-0068（推荐）。本计划变更的 PR 中加一份 ADR，修订 ADR-0023 G-51 的 CI 读法：PR 快速线的形式化一步在同一工作流的单独作业运行，check summary 要求它通过；本机 `cargo xtask check` 仍三线并行，`--skip-formal` 仍记 NOT_RUN、CI 仍不接受。做法同 ADR-0067 修订 ADR-0023 的先例。”
  3. 第 114 项（核对之后另问，与第 115、116 项同问）：两个新作业的时限选“形式化 17，套件 10”（推荐项）：“check 作业 17 min，形式化作业 17 min，QEMU 启动套件作业 10 min，check summary 3 min，最长链 17+3=20 min；各作业命令的截止照 ci.rs 的规则（作业时限前 1–2 min，拉镜像的作业另扣 3 min）。”
  4. 第 115 项：ADR-0068 的读法选“同意两处”（推荐项）：“(1) G-51：一次运行只在形式化作业的收据中形式化一步为 passed、且 check summary 成功时才算通过；只运行指定分道的 check 不是 --skip-formal，未运行的分道记 not run 并注明选项，这样的收据单独不作证据。(2) G-47：只是 formal check 与 formal vectors 移进 check 工作流的形式化作业；formal guard 与 formal fast 照旧在 formal 工作流；‘计入 20 min’在 check 工作流里读作沿 needs 的最长链。”
  5. 第 116 项：合并选“审完后自行合并”（推荐项）：“以本次回答为准批准 ADR-0068 的内容；核对意见改入、CI 通过后由协调会话合并，之后停下。”
- 关系：改变 [ADR-0023](0023-krepi-proof-gate.md) 第 1.2 节 G-47、G-51 的读法（决策 2、3），条文不改；ADR-0023 的其余需求不改。第 112 项说的是“修订 ADR-0023 G-51 的 CI 读法”，它所选的写法是 `--skip-formal` 仍记 NOT_RUN、CI 仍不接受，即条文照旧、只改怎样读；[文档元数据](../governance/metadata.md#adr) 的关系表中这是 `reinterprets`（“改变……的读法，正文不改”），不是改写条文的 `revises`。ADR-0023 的正文不改，页首“后续变更”一条的注记随本 PR 加入。本 ADR 只记录负责人决定，按 TS-03 不计入任何任务预算。
- 基线：koine main@`cc7ff1a0`；krepi main@`d6d66bd`（`krepi/0.1/V00/T15` 批 4 的合并）。A23:n 指 koine 上述提交中 ADR-0023 的第 n 行，KP:n 指同一提交的 [krepi 交付计划](../../plans/krepi.md)；KT:n 指 krepi `docs/conventions/testing.md` 在 `d6d66bd` 上的第 n 行，CK:n、FM:n 指同一提交的 `.github/workflows/check.yml`、`formal.yml`，CI:n 指同一提交的 `xtask/src/check/ci.rs`。
- 公开性：本 ADR 在私有的 koine 仓库中。krepi 中的文字照它自己的文档规则写，不写本 ADR 的编号、计划编号与私有名称。

## 背景

1. krepi 的 PR 线与 main 线是同一个工作流 `check.yml`（KT:319–343）。它的作业 `cargo xtask check` 依次拉证明工具镜像（3 min 时限，CK:91–92）、运行 `cargo xtask check`、要求收据中的形式化一步为 passed（CK:98，KT:325–326），再在同一作业中运行 QEMU 启动套件 `cargo xtask qemu-boot`（CK:101，KT:329–331、:367–368）；`check summary` 在 `cargo xtask check`、`image`、`suite` 三个作业之后运行，三者都成功才成功（KT:341–342）。krepi main 的规则集要求 `cargo xtask check`、`check summary` 与 `formal` 工作流的六个检查（[状态页](../../progress/projects/krepi-0.1.md#下一步)“下一步”导言）。
2. 现行规则：xtask 的单元测试要求每个运行 check 的作业在它之前 3 min 内拉固定镜像、在它之后要求形式化一步（KT:394–396，CI:3302），任何 workflow 都不写 `--skip-formal`（KT:396–397，CI:3213）；PR 线沿 `needs` 的最长链上时限之和不超过 20 min（KT:381–383，CI:23、:125）。
3. 作业的时长：main `d6d66bd` 的推送运行 46013002552 中，`cargo xtask check` 作业为 17 min 07 s（时限 19 min，是 `krepi/0.1/V00/T15` 批 1 的临时处置），其中拉镜像 123 s，`cargo xtask check` 506 s（三道并行，形式化一道 466.6 s，其余各道至多 128 s），QEMU 启动套件 361 s（18 次运行，每次跑满 20 s 的窗口）。这是发现登记 [KD-267](../../progress/projects/krepi-0.1.md#发现登记) 的情形。
4. ADR-0023 中相关的条文：G-47 写 PR 快速作业运行 `formal check`、`formal guard`、`formal vectors` 与 `formal impact --base`，计入 20 min（A23:207）；G-51 写 `--skip-formal` 记 NOT_RUN、CI 不接受，形式化步骤缺工具时判 TOOL_FAILURE（A23:211）。现在 G-47 的四条命令分在两个工作流：check 的形式化一步运行 `formal check` 与 `formal vectors`，`formal guard` 与列出受影响目标的一步在 `formal` 工作流的作业 `formal guard`、`formal fast` 中运行（FM:1–5、:1210–1211、:1312–1313），后两者是 required 检查，`check summary` 不等它们；KP:247 的“分层”一行把四条合称快速作业，与非形式化快速线一起不超过 20 min。G-51 与 DR42“证明门是 `cargo xtask check` 与 CI 的必经步骤”（[目标全集](../../plans/krepi-target-scope.md) DR42 一行）在 check 工作流中由“同一作业的收据中形式化一步为 passed”来保证。

## 决策

1. **形式化作业**（负责人已定，第 108、112、114 项）。PR 线与 main 线（`check.yml`）中，拉证明工具镜像、只运行 `cargo xtask check` 的形式化一道，并要求收据中的形式化一步为 passed，这三步在同一工作流中一个单独的作业里进行；`cargo xtask check` 作业运行其余各道，不拉镜像。`check summary` 在形式化作业之后运行，要求它成功。QEMU 启动套件另成作业，同样由 `check summary` 等待；它不涉及 ADR-0023 的条文，由 [计划变更记录](../../progress/history/krepi/2026-11-27-f00-t09-plan-change.md) 所立的任务行写定。各作业的时限：`cargo xtask check` 作业与形式化作业各 17 min，QEMU 启动套件作业 10 min，`check summary` 3 min，各作业命令的截止照 `ci.rs` 的截止规则（第 114 项）。
2. **G-51 的读法**（负责人已定，第 112、115 项）。条文不改，读作：
   - `--skip-formal` 照旧记 NOT_RUN，任何 workflow 都不写它；
   - “CI 不接受”读作：PR 线与 main 线的一次运行，只在它的形式化作业的收据中形式化一步为 passed、且 `check summary` 成功时才算通过；
   - 只运行指定分道的 `cargo xtask check` 不是 `--skip-formal`：它把未运行的分道记为 `not run` 并注明所用的选项，这样的收据单独不作证据；
   - 本机不带选项的 `cargo xtask check` 照旧含形式化一步，三道并行；形式化步骤缺工具时照旧判 TOOL_FAILURE。
3. **G-47 的读法**（负责人已定，第 115 项）。条文不改：只是 `formal check` 与 `formal vectors` 移进 check 工作流的形式化作业；`formal guard` 与 `formal fast` 照旧是 `formal` 工作流的作业；“计入 20 min”在 check 工作流里读作沿 `needs` 的最长链上时限之和不超过 20 min，即 KT:381–383 与 CI:23 的现行做法。KP:247 随本 ADR 照此改写。
4. **DR42**（规则推出）。不改：本机的 `cargo xtask check` 照旧以形式化一步为必经步骤；CI 中由 required 的 `check summary` 经形式化作业保证，`formal guard` 与 `formal fast` 照旧是 required 检查。
5. **其余各线**（规则推出）。完整线、夜间线与 `cache` 工作流中运行 check 的作业照旧在同一作业中拉镜像、运行含形式化一道的 check 并要求形式化一步，G-51 照原读法适用于它们（每周线不运行 check，KT:357–358）；xtask 的单元测试对这些作业照旧，对 PR 线与 main 线改为核对决策 1、2。

## 不采纳的方案

- 只把 QEMU 启动套件移成并行作业（第 108 项的推荐项）：不碰 ADR-0023，`cargo xtask check` 作业约 11 min；负责人选两者都移。
- 套件内并行运行（第 108 项的第三项）：要改搬运来的 `qemu_boot` 模块与它的移植记录，主机时钟下并发运行可能不稳。
- 只在任务行写明读法、不写 ADR（第 112 项的第二项）：会被读成没有 ADR 就改了 ADR 的规则；退回只移套件（第三项）：负责人未取。
- 时限：check 作业收紧到 10 min；两个新作业都取 10 min（形式化作业约 10.5 min，会超时）（第 114 项的另两项）。
- 分道选项的读法交给开工记录写定（第 115 项的第二项）：负责人选在本 ADR 中写定。

## 未改变的事项

- ADR-0023 的条文与其余需求；ADR-0067 的门（`formal` 工作流）的作业结构、判定与收据结论，包括 `formal fast` 与 `formal guard`。
- krepi main 规则集的 required 检查：新作业由 `check summary` 等待，不另加 required 检查。
- QEMU 启动套件的窗口（20 s）与运行方式；形式化一步内部的命令与镜像。
- 分道选项的名字、收据中记分道的字段、已知失败台账读哪份收据：由执行的任务在开工记录中写定，须满足决策 2。

## 后果与取舍

- 收益：按 [计划变更记录](../../progress/history/krepi/2026-11-27-f00-t09-plan-change.md) 的估计，`cargo xtask check` 作业由约 17 min 降到约 4 min，最长的形式化作业约 10.5 min，QEMU 启动套件作业约 7 min；`krepi/0.1/V00/T15` 的 19 min 与 1 min 临时时限可以撤销。
- 代价：一次运行多两个作业（runner 分钟数多出两份准备时间，约 1 min 与 0.5 min）；形式化作业另构建一次 xtask；收据由一份变为两份，读收据的地方（已知失败台账、运行记录）要知道去哪一份找形式化一步。G-51 由“同一收据”改为“同一运行”的保证，证据链多了 `check summary` 一环。

## 复核条件

- 形式化作业的墙钟超过其时限的 80%，或 check 工作流沿 `needs` 的最长链的时限之和要超过 20 min。
- 规则集的 required 检查有增删，或 `check summary` 不再等待形式化作业。
- 快速线的形式化一步改到 `formal` 工作流，或 G-47、G-51 的条文被另一份 ADR 修订。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 与 `krepi/0.1/F00/T09` 的 [计划变更记录](../../progress/history/krepi/2026-11-27-f00-t09-plan-change.md) 在同一个 koine PR 中提交。同一 PR 还有 ADR-0023 页首的注记、KP:247 的改写（[文档元数据](../governance/metadata.md) 页首：规则页随 ADR 同 PR 改）、新的任务行与推进队列、旧编号对照新的一节、状态页的“已决定”与发现登记。只记录负责人决定，按 TS-03 不计入任何任务预算。
- 审查：起草之后由 1 名没有参与起草的核对者核对（修订后可提交），核对出的、要负责人定的几处以第 114–116 项问过，其余由协调会话改入；改入后由另 1 名确认者确认（修订后可提交，各条由协调会话改入）。照第 116 项，CI 通过后由协调会话合并。PR 开出时照 [koine 交付计划](../../plans/koine.md#任务行与执行)“共享页面的改动”一条告知各线，推送之前已告知 Koine 0.2。
- 合入后：`krepi/0.1/F00/T09` 写开工记录；krepi 的 PR 1 移 QEMU 启动套件并恢复时限，PR 2 实现决策 1 中形式化作业的部分与决策 2、5；krepi `docs/conventions/testing.md` 与 `docs/formal-verification.md` 随改。

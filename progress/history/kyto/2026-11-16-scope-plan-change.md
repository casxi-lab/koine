---
kind: plan-change
date: 2026-11-16
task: kyto/0.1/E00/T02
tasks: [kyto/0.1/E00/T02, kyto/0.1/E00/T04]
baseline: [casxi-build@549794a, kyto@2736a16]
artifacts: [progress/data/kyto-0.1/e00-t02-doc-locations.tsv]
absorbs: [MD-18, MD-22]
findings: [MD-21, MD-22]
resolves: [MD-18, MD-22]
---

# kyto 0.1 计划变更：kyto 范围文档的两处并入 `kyto/0.1/E00/T02`、`kyto/0.1/E00/T04` 的 D6（2026-11-16）

- 日期：2026-11-16（America/Los_Angeles）；负责人的决定作于同日。
- 性质：负责人批准的计划变更（TS-06），经负责人批准后合并（合并的许可逐任务给出，计划变更与 ADR 不在其内）。不开工任何任务，不授权采购，不授予任何 PASS。按 TS-03 不计入任何任务预算，是 [kyto 0.1 推进队列](../../../plans/kyto-0.1.md#推进队列) 的 P0 一类条目。kyto 的计划变更不设旧编号对照，逐处改动登记在本记录（先例：[收据读取的计划变更记录](2026-11-13-h00-t02-receipt-reading-plan-change.md)、[runner 的计划变更记录](2026-11-15-m00-t00-runner-plan-change.md)）。`kyto/0.1/E00/T02` 已开工，开工记录冻结的判据、读法与清单中受影响的各处由本记录改读（见“会话推出”）；`kyto/0.1/E00/T04` 没有开工记录，没有冻结的分母受影响。
- 依据：
  - 状态页的 MD-18；起草本变更时发现的 MD-22；krepi 远期规划会话起草的转交稿（登记为 MD-21）；
  - 负责人 2026-11-16 经提问作答：第 46 批（下一项、MD-18、krepi 转交）与第 47 批（MD-22、告知）；
  - 原话与选项在项目组工件目录 `kyto/0.1-line/decisions.md` 第 46、47 批，不入库。
- 基线：casxi-build main@`549794a`，下文的行号都是该提交的行号；kyto main@`2736a16`（只读）。

## 负责人的决定与落点

| 决定（经提问作答；所选标签照原文） | 推荐项 | 落点 |
| --- | --- | --- |
| 下一项：“暂不开工” | 否（推荐“开工 H01/T00”） | 活动位 `kyto/0.1/H01/T00`、`kyto/0.1/E00/T03`、`kyto/0.1/E00/T04` 都不开工；本变更不改推进队列与“下一步” |
| MD-18：“计划变更交 E00/T04 D6” | 否（推荐“kyto 文档维护 PR”） | `kyto/0.1/E00/T04` D6；MD-18 已处置 |
| krepi 转交：“现在登记为发现 (Recommended)” | 同 | 状态页登记 MD-21 |
| MD-22：“计划变更交 E00/T02 D6 (Recommended)” | 同 | `kyto/0.1/E00/T02` D6 与其冻结的 doc-locations；MD-22 登记并处置 |
| 告知：“合入后直接告知 (Recommended)” | 同 | 见“送审” |

## 事实

- **Keyboard 一行（MD-18）。** kyto `docs/scope.md:78` 写 “Press, release and repeat, modifier keys and combinations, and the response to cancel reach the software through krepi's input driver”。已定的分界：krepi 的输入驱动以输入设备服务交出规范化事件（HID 用法码、按下与释放、IRQ 时间戳等）；键位表、多层键、长按（保留停止键的长按除外）与按键重复在 kosmo 的服务器；停止键的短按经 kosmo 服务器取消焦点内的作业，保留停止键的长按由 krepi 的输入驱动识别、直通 root supervisor（[随 kosmo 显示栈定位的计划变更](../../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 第 2、3 条，`plans/krepi-id-migration.md:924–925`；[接口契约](../../../docs/architecture/interfaces.md) IF-04，`:14`）。这一句两族通用；`kyto/0.1/E00/T01` D6（`plans/kyto-0.1.md:109`）只改 Keyboard 一行中横握的部分（其开工记录读法 R34），`kyto/0.1/E00/T04` D6（`:112`）只改翻盖的部分。
- **Connection hardware 一行（MD-22）。** kyto `docs/scope.md:86` 写 “The compute module's USB 2.0 port is brought out only on the service port, for flashing, recovery and USB device mode if the device offers it. Which connections the device offers to a computer follows krepi's decision”。[ADR-0050](../../../docs/decisions/0050-kyto-dwc2-device-port.md) 决策 1、2 已把 DWC2 经一颗 USB 2.0 1:2 切换器分到 USB-C 充电口（默认，只作设备）与带盖服务口；[ADR-0049](../../../docs/decisions/0049-krepi-display-input-connections.md) 决策 8 已定产品要 USB 设备模式，随 ADR-0050 生效。ADR-0050 在“未改变的事项”中列出 kyto 仓库；充电器 D+、D− 检测的处理交 `kyto/0.1/E00/T02` 的选型 ADR（ADR-0050 决策 4）。没有任务的 D6 包含这一行：`kyto/0.1/E00/T02` D6（`plans/kyto-0.1.md:110`）改的是 Power 一行（`docs/scope.md:79`）。
- **`kyto/0.1/E00/T02` 的冻结。** 该任务 2026-11-15 开工，D1–D4 已由批 1 的停止记录勾选，D5、D6 未勾选，任务 BLOCKED（等两族形态 ADR）。开工记录冻结 doc-locations 8 项（[`e00-t02-doc-locations.tsv`](../../data/kyto-0.1/e00-t02-doc-locations.tsv)，“此后只减不增”）；D6 要改 L5–L8 四处 kyto 文档位置（读法 R32），“D6 只改 doc-locations 所列 4 处”（R33）；“D6 要第 2 个 kyto PR 或 doc-locations 之外的位置”是它的停止条件（[开工记录](2026-11-15-e00-t02-start.md)“停止条件”）。
- **转交稿（MD-21）。** krepi 远期规划中负责人 2026-11-16 的答复 D38–D41（关机后定时上电、掉电预警、内部 USB 集线器、满载验收），由该会话起草为给 kyto 的转交稿，等负责人转交或授权发送；原文在项目组工件目录 `krepi-long-term-2026-11-13/decisions.md` 与 `design/relay-kyto-2026-11-16.md`，不入库。krepi 的新 ADR 尚未合入。转交稿另有“后来又定的”几条（D42 起：krepi 的版本结构改为十版，kyto 计划页按 krepi 旧阶段号写的版本表与锚要由 kyto 的计划变更改写；横握首轮联测、CM5 加官方 IO 板的矩阵、续航与输入可靠性的门项），以及待转的评审意见 RC-26、RC-27；第 46 批题面只问了四项答复，这几条不在 MD-21 内，等 krepi 的新 ADR 附旧新对照表送 kyto 评审时处理（转交稿所写）。kyto 目标全集中对应的代码：W07（RTC、待机与唤醒）、W06（异常断电、欠压与掉电预警）、C08（存储介质的硬件一侧）、C19（USB 拓扑与端口分配）、W10（热设计）。

## 会话推出

按规则推出、未单独提问的各条，负责人批准本 PR 即接受：

1. **E00/T04 D6 的写法。** 加一句：同一 PR 按已定的分界改写 Keyboard 一行中两族通用的输入事件一句，把分界的四点写进判据（按下与释放含修饰键经驱动；按键重复、长按、组合与多层键在显示服务器；停止键的短按经显示服务器取消焦点内的作业；保留停止键的长按由驱动识别、直通 root supervisor），出处写两条依据。“修饰键的按下与释放作为 HID 用法码经驱动交出、组合属键位表”是会话的读法：第 2 条与 IF-24（`docs/architecture/interfaces.md:34`）只写驱动交出 HID 用法码与按下、释放，键位表与多层键在服务器；kyto 文档的措辞（英文，不写编号与过程）在该 PR 中定。该任务的开工记录照新的 D6 冻结。
2. **E00/T02 D6 的写法。** 加一句：同一 PR 按 ADR-0049 决策 8、ADR-0050 与本任务的选型 ADR 改写 Connection hardware 一行中 DWC2 只引到服务口的一句，以及其后“对电脑提供哪些连接由 krepi 定”的一句（krepi 已由 ADR-0049 决策 8 定下要 USB 设备模式；设备类与 VID:PID 仍由 krepi 0.5 的 IF-16 规格 ADR 定，ADR-0049 决策 8 的后果与 ADR-0050“未改变的事项”）。改写后仍写明设备类由 krepi 定。同一行的其余部分（无线、以太网、`WL_nDisable` 与 `BT_nDisable`）不在其内。
3. **E00/T02 冻结清单的扩大（TS-06）。** 开工记录冻结的 D6 自本 PR 的合并提交起按新文字读（D6 未勾选，不重开），D1–D5 仍照 @`a50c524` 原文。doc-locations 由 8 项增为 9 项：加 L9（kyto `docs/scope.md:86`，所在 PR 为批 2），本 PR 同时改数据文件与数据说明中该文件一行；“此后只减不增”自本 PR 的合并提交起对 9 项适用。开工记录的改读：R32 的 “L5–L8” 读作 “L5–L9”，L9 按上一条写，状态仍为 `planned`，R32 其余要求（英文、不写编号与过程、推送前检索、托管 CI、级 0）照旧；R33 的 “D6 只改 doc-locations 所列 4 处” 读作 “5 处”。D6 仍为 1 个 kyto PR；停止条件按 9 项读。readings 文件不改（先例：runner 的计划变更记录“会话推出”第 4 条）。
4. **交付物与其余。** 两行交付物的“ADR 定下的规则写入 kyto 的文档”改为“ADR 定下的规则与 D6 所列的已定写法写入 kyto 的文档”，E00 一节导言（`plans/kyto-0.1.md:100`）加一句注明，使交付物与 D6 一致（TS-01）；两个任务的判据条数（D1–D6）、依赖、预算（各 M，≤2 PR）与不含列不变；D6 都未勾选，没有重开的判据；`kyto/0.1/E00/T02` 的停止记录与解除条件不变；依赖图不变，链深不变。
5. **MD-21 的建议归属。** 第 46 批的读法（定时上电交 `kyto/0.1/E00/T02` 的选型 ADR，另三项交 kyto 0.2）按目标全集的代码写细：① 选型 ADR（D5）写明“关机”一档、RTC 闹钟的唤醒路径与待机电流对关机保持时间的影响，不加判据，已合入的电源提案不改，之后归 W07；② W06、C08，在横握主板的设计输入冻结之前；③ C19，在 0.2 裁决共用核心的设计输入之前；④ W10，在横握的产品热设计开工之前；②–④ 由 kyto 0.2 实例化的计划变更纳入或拒绝。写法以 krepi 远期规划的新 ADR 为准。

## 改动的任务行（新旧对照）

### kyto/0.1/E00/T02（`plans/kyto-0.1.md:110`）

| 项 | 原 | 新 | 批准 |
| --- | --- | --- | --- |
| D6 | ADR 合并后 1 个 kyto PR 改写 `docs/scope.md` 首段、Power 一行、Open questions 的 “Battery and power circuit” 一条与 README Status 一节中器件尚未选定的部分 | 末尾加一句：同一 PR 按 ADR-0049 决策 8、ADR-0050 与本任务的 ADR 改写 Connection hardware 一行中 CM5 的 USB 2.0 口（DWC2）只引到服务口的一句，与其后对电脑提供哪些连接由 krepi 定的一句 | MD-22（第 47 批）；两句的范围会话推出 |
| 交付物 | ……与负责人选型 ADR；ADR 定下的规则写入 kyto 的文档（D6 所列位置） | “ADR 定下的规则”改为“ADR 定下的规则与 D6 所列的已定写法” | 会话推出 4 |
| D1–D5、不含、依赖、预算 | — | 不变 | — |

### kyto/0.1/E00/T04（`plans/kyto-0.1.md:112`）

| 项 | 原 | 新 | 批准 |
| --- | --- | --- | --- |
| D6 | ADR 合并后 1 个 kyto PR 改写 `docs/scope.md` 首段、Keyboard 一行中翻盖的部分、Open questions 的 “Screen and keyboard” 一条的翻盖键盘部分与 README Status 一节中器件尚未选定的部分 | 末尾加一句：同一 PR 按已定的分界改写 Keyboard 一行中两族通用的输入事件一句（按下与释放含修饰键经 krepi 的输入驱动；按键重复、长按、组合与多层键在 kosmo 的显示服务器；停止键的短按经显示服务器取消焦点内的作业；保留停止键的长按由 krepi 的输入驱动识别、直通 root supervisor），出处为随 kosmo 显示栈定位的计划变更第 2、3 条与 IF-04 | MD-18（第 46 批）；四点的写法会话推出 |
| 交付物 | ……与负责人选型 ADR；ADR 定下的规则写入 kyto 的文档（D6 所列位置） | “ADR 定下的规则”改为“ADR 定下的规则与 D6 所列的已定写法” | 会话推出 4 |
| D1–D5、不含、依赖、预算 | — | 不变 | — |

### 其余改动

- [kyto 0.1 阶段计划](../../../plans/kyto-0.1.md)：
  - 页首（:3）加一句本次计划变更；E00 一节导言（:100）加一句；
  - 推进队列 P0 一行（:140）登记本次计划变更。
- [kyto 0.1 状态](../../projects/kyto-0.1.md)：
  - 更新时间（:3）改为 2026-11-16；首段（:7）加一句；
  - `kyto/0.1/E00/T02` 一行（:30）加本次计划变更的链接，“两份形态 ADR（`kyto/0.1/M00/T01`、`kyto/0.1/M00/T02` D4）”缩为“两族形态 ADR”，使第 4 列不超过 300 个字符；
  - `kyto/0.1/E00/T04` 一行（:32）加本次计划变更的链接；
  - MD-18（:83）状态改为 ABSORBED，移到“已处置”子表，建议归属列改写为处置；发现列照原文保留；
  - 登记 MD-21（OPEN）与 MD-22（ABSORBED，登记即处置）。
- [kyto 0.1 数据文件](../../data/kyto-0.1/README.md)：`e00-t02-doc-locations.tsv` 加 L9，说明（:39）注明本次扩大。

## 不在本变更

- kyto 仓库：两处由两个任务的 D6 PR 改写；`docs/scope.md:78`、`:86` 在那之前照旧。
- [kyto 目标全集](../../../plans/kyto-target-scope.md)：ADR-0050 已改写「连接方式硬件」等行；MD-21 的 ②–④ 由 kyto 0.2 实例化的计划变更处置。
- `kyto/0.1/E00/T01` 的 D6（只改横握的部分，不变）；krepi 与 kosmo 的页面。
- 活动位任务的开工（第 46 批“暂不开工”）。

## 送审

本变更只改 kyto 的计划行、状态页与 `kyto/0.1/E00/T02` 的一个数据文件，不改 krepi、kosmo 的页面，不改已定的分界。合入后按第 47 批用一条短消息告知 krepi 远期规划会话（只作告知，不要求答复）：

- 转交稿已由 kyto 登记为 MD-21，去处如上文“会话推出”第 5 条；
- 写法以 krepi 远期规划的新 ADR 为准，该 ADR 合入后 kyto 按它核对 MD-21；
- 转交稿所说的两条评审意见（RC-26、RC-27）仍等该会话发来。

## 检查与评审

- 检查：`scripts/check-docs.py`（含护栏 9 的依赖图检查）与 `git diff --check`，输出写在 PR 描述中。
- 评审：级 0，1 轮、1 个视角（未参与起草的评审者），7 项，没有阻断与 major，都已采纳，见上文：会话推出 2 把“由 krepi 定”说成已全部定下（设备类仍由 IF-16 规格 ADR 定）；“一句”“两句”的计数各处不一；交付物与新 D6 不一致（TS-01）；E00/T02 已冻结的 D6 自何时按新文字读没有写；YAML 头缺 `artifacts`；MD-21 的复述漏了两处，转交稿中未登记的几条没有交代；D6 中停止键两点的细节与修饰键的读法。意见原文在项目组工件目录 `kyto/0.1-line/reviews/`。

---
kind: reply
date: 2026-11-13
tasks: [kosmo/0.1/F00/T01]
findings: [UD-44, UD-45]
---

# krepi 会话对 B38 告知的答复

- 日期：2026-11-13（America/Los_Angeles）补记；答复写于 2026-11-12。
- 来源：`kosmo/0.1/F00/T01` 的 B38 告知，原文见 [ADR-0043](../../../docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md#执行与证据)。
  - krepi 会话已换账号，答复与它为负责人写的转话稿都在项目组工件目录 `krepi/notices/`：`krepi-2026-11-12-kosmo-b38-race-reply.md` 与 `krepi-2026-11-13-kosmo-b38-relay-prompt.md`。
  - 答复没有转到 kosmo 会话。kosmo 会话 2026-11-13 从工件目录和 krepi 发现登记的 KD-180（[krepi 0.1 状态](../../projects/krepi-0.1.md#发现登记)）读到，按 F00/T01 [关闭记录](2026-11-13-f00-t01-close.md)“到达后补记”在此补记。
- 性质：不作判据；不改 ADR-0043、ADR-0044。

## 答复

1. **竞态规则：一致。**
   - 取消先被受理的一侧，与 kalyx 契约的 Cancellation first 及 `krepi/0.1/F06/T00` D4 的转换相同。
   - 谁先谁后，kalyx 契约交给 krepi 的 Job 契约决定；krepi 一侧没有与“先受理者胜”相反的材料。
   - 完成先被受理的一侧按 kalyx 表 1 与多请求规则，krepi 的 Job 与 worker 只按字节转发行。
2. **D4 的“DeadlineExceeded → resource_exhausted”对 cancel_requested 例外，取 cancelled。** `krepi/0.1/F06/T00` 写契约时写入映射；kosmo 不需要按 L2 的复核条件复核。
3. **请 kosmo 一侧补四点：**
   1. CPU 预算：没有已受理取消的作业，CPU 预算耗尽的强杀终于 resource_exhausted；在 cancel_requested 中终于 cancelled。资源作用域其他耗尽的终态由 Job 契约写定，核心不先假定。
   2. cancelled 与 resource_exhausted 都可能带“被强杀”标注，它不是结果行，核心要能接受。
   3. 多请求作业中，取消受理之前已发布的行 krepi 不撤回；“结果丢弃”只作用于受理之后到达的报告。
   4. 排队期间截止是否计时，由 `krepi/0.1/F06/T00` 的契约写定，核心不先假定。

## kosmo 一侧的处理

逐点对照 ADR-0043、ADR-0044、kosmo `docs/architecture.md`@`145628c` 与 kalyx 契约：分析与反驳式核对各 5 个 agent，结果在项目组工件目录 `kosmo/b38-reply-2026-11-13/`。

- **两个确认项**：都是肯定答复，ADR-0043 复核条件第 2 条不触发。
- **第 1 点**：前两半已由决策 10 第 3 点、决策 16 与表 D 的表外情形覆盖，规则相合。
  - 不足：表 D 没有为 CPU 预算单列一行，kosmo 公开文档也只写了强杀的映射。
  - 其他耗尽在 0.1 中没有输入，kosmo 不为它们定终态。
  - 登记 UD-44。
- **第 2 点**：核心能接受标注。
  - 不足：决策 10 第 3 点“记录只记 cancelled”与表 D 的“都标强杀”写法不一；决策 15 的回报字面上不含请求中途的强杀。
  - 登记 UD-45。
- **第 3 点**：已覆盖。
  - 主机桩一个作业的行只随唯一的 `Finished` 交回。
  - 因取消而丢弃的，只是取消受理之后收到的回报。
  - “cancelled 不带行”只约束 kosmo 的终态记录，与 krepi 不撤回不矛盾。
  - 设备上分块交付的行与截断字节数在 0.4 换成 krepi 的 Job 协议时再定，按复核条件第 3 条处理。
- **第 4 点**：已覆盖。
  - 纯核心不读时钟，排队只发生在后端。
  - `submit` 受理时定绝对截止，是作业层外壳的规则（决策 13 第 3 点）。
  - “截止在派发通道中照常流逝”只是主机桩的做法。
- **回执**：2026-11-13 交负责人转交 krepi 会话，不需答复。文字在工件目录 `kosmo/b38-reply-2026-11-13/notify-krepi.md`。

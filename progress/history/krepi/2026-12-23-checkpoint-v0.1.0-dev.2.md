---
kind: checkpoint
date: 2026-12-23
tag: krepi@v0.1.0-dev.2
commit: krepi@ea4f29f
findings: [KD-452, KD-453]
---

# 检查点记录：krepi v0.1.0-dev.2

- 日期：2026-12-23（America/Los_Angeles；下文时刻为 UTC）。由会话“Krepi 0.1”准备（OD-K137，代替“当时不持有活动任务的会话”一条，先例 OD-K55），只核对已有收据，不另行运行；不是任务，不占活动位。依据为 [0.1 阶段计划](../../../plans/krepi-0.1.md#版本检查点) 的七项与 `v0.1.0-dev.2` 一行第 5 列，以及 [krepi 交付计划](../../../plans/krepi.md#版本检查点)。原始材料在项目组工件目录 `artifacts/krepi/checkpoint-v0.1.0-dev.2/`（不入库）。ktema 私有：只写提交与 SHA-256，实验台写作 `<bench>`。
- 标签：krepi 注释标签 `v0.1.0-dev.2`，标签对象 `65824b2e`，指向 main `ea4f29f`（krepi#143 的合并提交，树 `216eb1e5`），2026-12-23T13:20:35Z 以 noreply 身份推送；回读 `git ls-remote` 与 GitHub 上的标签对象一致，说明与负责人看过的全文逐字节相同（SHA-256 `77d8f925aa959d485176a68410a8dea66dd732f9a05ba9ea2a4f2bfa0c1e5088`）。授权见 [ADR-0019](../../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 决策 3；不建 GitHub release。
- 体量：超过 8 KiB 的警告线，因为照交付计划写入标签说明全文。

## 检查点门核对

1. **任务。** 台账快照（`ledger` 分支 `2a57f5af`）中本检查点 17 个任务都是 COMPLETE / PASS，最后关闭的是 `krepi/0.1/V04/T01`（[关闭记录](2026-12-23-v04-t01-close.md)）。
2. **CI。** `ea4f29f` 的 push 运行 check [51327167666](https://github.com/casxi-lab/krepi/actions/runs/51327167666) success，含 QEMU 启动套件与形式化作业。
3. **门。** 最近一个运行完整门的 PR 是 krepi#143（head `f96d8cb`），它的合并就是 `ea4f29f`，两者树相同，其后没有别的 PR。formal [51317418385](https://github.com/casxi-lab/krepi/actions/runs/51317418385) 中 6 项与 check [51316489292](https://github.com/casxi-lab/krepi/actions/runs/51316489292)（第 2 次尝试）中 2 项 required 检查都过，合计 8 项，四项硬门通过，full 51317418517 也 success；合并收据 VERIFIED、complete，1,203 个单元，豁免 0，计划态陈述 0，`merge/record.json` 的 SHA-256 为 `04f07544335ada5f9266cd66bab60a59fa1597223bf1924618ffcd603894744b`。运行整体为 failure，只因不必需的 `formal scoped ipc`（计划态目标，代码还没有）。main 的 formal 51327167766 判 CURRENT。每周的 fresh 运行在 krepi#143 合并之后还没有跑过，所以没有 REJECTED；最近一次 51150741669（12-22，`cdbf4f7`）早于它，不作本提交的证据。打标签前（13:20Z）复核：仍没有新的每周运行，main 仍是 `ea4f29f`。
4. **OPEN。** `krepi@ea4f29f:verification/open.json` 共 206 项（dev.1 为 143），每项都写 `carrier` 与 `stage`：0.2 的 204 项，0.1 的 2 项（`kernel/src/capabilities` 与 `capabilities.rs`，由 `krepi/0.1/V05/T01` 承接）。照 [ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md) 决策 27 与 dev.1 记录的读法，204 项中四个条目名下的 133 项实际由 0.3 承接，对象生命周期一组 71 项留在 0.2；公开仓库的登记行不改，标签说明不写承接版本。其中 17 项登记的是还没有写的代码（creation 4、lifecycle 7、dispatch 3、vm 3）。精化已 COMPLETE 的五个目标（fdt、page-tables、objects、context、budget-ledger）`unclosed` 都为空，冻结入口的 OPEN 为 0。
5. **夜间 HIL。** 最近一次于 2026-12-23T11:17:21Z 在 `<bench>` 上运行，登记表第 2 行，`self-test` 3/3、`pi5-default` 10/10、`pi5-test` 3/3、`pi5-object-table` 3/3，PASS，判定为 evidence。它跑的是上一个 main 提交 `3ef6cae`，**不是** `ea4f29f`：两者之间 `kernel/` 与 `hil/` 没有改动，两次 CI（51265077513、51327167666）的三个 Pi 5 镜像逐字节相同，也就是上板的三个。收据为 ktema `eedf218`，`receipt.json` 的 SHA-256 为 `0b69fe08ddb104ed65c722478be142b4af5d006d66959aa838f50377c323e318`；判定为 `ea835f5`，`judgement.json` 为 `e8757a34e08fbfd14fb23ba6f35d5f5d01b5f8f8e8752d81d47875335db01c34`。本检查点的任务只有 `krepi/0.1/F03/T00` 有 HIL 负载（`pi5-object-table`），已在回归清单中；`pi5-default` 启动时建 capability 表与对象表、装每 CPU 记录（账本与调度器）；线程调度、EL0 与 capability 的查找、派生、撤权在 Pi 5 上没有跑过。负责人认可用这份收据，说明中照实写了（OD-K138）。
6. **里程碑。** 完整落在本检查点的 `krepi/0.1/V02`、`krepi/0.1/V03`、`krepi/0.1/V04` 都是 COMPLETE / PASS，退出条件见 [V02/T01](2026-12-10-v02-t01-close.md)（里程碑改状态在 [V02/T02](2026-12-13-v02-t02-close.md)）、[V03/T01](2026-12-19-v03-t01-close.md)、[V04/T01](2026-12-23-v04-t01-close.md) 的关闭记录。
7. **标签说明。** 已证目标 5 个（64、31、19、5、9 个根）；OPEN 数 206；组件 17 项，每项写一个等级；写明 “This is not a verified kernel”。

第 5 列：V02–V04 见第 6 项；`krepi/0.1/V02/T03` D3 的决定（OD-K64）记在 [它的关闭记录](2026-12-11-v02-t03-close.md#负责人的决定)；三件复核见下节。七项与第 5 列都满足：第 5 项照字面满足，夜间运行的是上一个提交；第 7 项的说明经负责人看过全文并授权；三件复核都有结论。“复查两个数”自 0.2 起，本检查点不复查。

## 组件清单与等级的读法

照 OD-K55 的读法取 `krepi@ea4f29f:docs/architecture.md` 的 “Module order in the core” 一表，加所链组件目录中不在表中的 boot。表现有 18 行，新增的 `capabilities_rig` 与 `scheduling_rig` 只为测试镜像组合模块，没有组件目录，不计入，说明中另写一句：C = 16 + 1 = 17，与 dev.1 是同样的 17 项（死照字面为 19）。Role 都是 A3。Now 相对 dev.1：objects、context、ledger 由 A2 到 A3；capabilities、ipc 到 A2（规格车道在第 3 项的收据中 VERIFIED；ipc 还没有代码，向量还没有 Rust 一侧可比）；address_space、scheduler 到 A0（有代码与测试，没有规格；没有找到模糊测试，不写 A1）。按 17 项算由负责人随授权认可（OD-K138）；各项等级写在他们看过并授权的说明中，取法没有另问。

ipc 的规格另有两条中级发现未关：KD-391（线程槽 owner 的读法与 objects、creation 契约不一致，公开的 ipc `proof.md` 已写明）、KD-415（完成时写回结果与 waits 契约不一致）；都不是陈述为假，由 `krepi/0.1/V06/T01` 等承接。

## 负责人同时复核的三件事

材料截到 12-23T13:02Z，在工件目录。结论与没有选的见 OD-K139；下面是依据。

1. **检查点的切分。** 不动：dev.3、dev.4、`v0.1.0` 分别完成 3/11、0/15、1/21，依赖成立，新加的任务归得对；再加一个检查点只早约 4 个模型单位。
2. **A2 的审查强度。** 加到两名审查者：V02–V07 的 12 个规格与陈述 PR 共有主要发现 11 条，都已确认（到 krepi#139 第 3 轮、krepi#142 第 1 轮为止），只留需求视角只看得到 3 条。0.1 在做的事不受影响。
3. **`krepi/0.1/F06/T01` 的前置。** 不提到 8 个精化与组合行之前：它还缺 19 项，最长链 9 级，5 个活动位时提前不省时间。[ADR-0024](../../../docs/decisions/0024-kalyx-refoundation.md#复核条件) 的条件没有一条要求现在改队列。

ADR-0019、ADR-0024 的“复核条件”写复核结论写入新的 ADR，0.1 计划写记入本记录。本会话的读法（没有另问负责人）：维持原决定的只记在这里；改规则的另写 ADR 与计划变更。

## 负责人的决定

- OD-K137（回答 `krepi-610` 第 1 题）：照上次由本会话准备，打标签之前先给负责人看全文、等授权（推荐项）。
- OD-K138（回答 `krepi-611` 第 1 题，SHA-256 `b202170a4a3d8281ced56722dfb86eba59b2709b1aaba6ebb25ccedf5f9fb0b8`）：看过说明全文之后选“授权，照这份说明打”（推荐项；未选：等下一次夜间测试再打、说明要改），连同第 5 项的收据与组件按 17 项算；本记录过了 CI 由本会话合并。
- OD-K139（同一文件第 2–4 题，都选推荐项）：
  - A2 的审查加到两名审查者：一名看需求，一名看 Lean 严格性，至少一名换另一家；另要契约与代码的对照表、改错试验、直接核登记的原文；负责人仍抽查。未选：维持一名、与 A3 一样严。ADR 与计划变更另给负责人批准，最迟在 0.2 开始之前（KD-453）。
  - 检查点的切分不动。未选：`v0.1.0` 之前再加一个、dev.3 只收功能与规格。
  - `krepi/0.1/F06/T01` 的前置不提前。并行数减到 4 或更少，或最长链上的前置能开工却没有名额时，再问负责人。未选：前置先做。

## 发现

- （低）KD-452：`krepi@ea4f29f:README.md:168` 写 `v0.1.0-dev.1` 为最近的检查点，打标签后过时；同页状态表 scheduler 一行只写在主机上测试过，漏了 QEMU 的 `budget-schedule`。承接 `krepi/0.1/V00/T17`，此前有任务改 README 的由它顺改（同 KD-449）。
- （低）KD-453：OD-K139 第一条要改的规则还没有写：`plans/krepi.md`“验证分级”中 A2 的审查，连同一份 ADR；kosmo、kalyx 照用这条规则的，改之前告知。
- 已登记、不另取号：`krepi@ea4f29f:verification/targets.json` 中目标 capabilities 的说明仍写 “the functions do not exist yet”，而代码已有，即 KD-424，由 `krepi/0.1/V05/T01` 在目标正式登记时改。

## 之后

- 状态页检查点表 `v0.1.0-dev.2` 一行写标签与 `ea4f29f`，收据列链接本记录。
- KD-395（高，OPEN）照旧由 `krepi/0.1/F04/T09` 承接：QEMU 的 debug 镜像启动时越栈，CI 只构建 release，不在七项之内。

## 标签说明（与 krepi 标签相同）

```text
krepi 0.1.0-dev.2

The second checkpoint of krepi 0.1: the object table with its write
sets, an address space for each process with the entry from EL0 and the
return to it, the switch of thread contexts with their floating-point
state, and scheduling by budgets; and proofs that the code of the object
table, of the saved user context and of the budget ledger refines its
specification.

This is not a verified kernel. Five proof targets of the provable core
are proved under the premises of their proof paths (the proof.md pages
below); the rest of the kernel is tested, specified or planned, as
listed below. There are no system calls, no IPC and no resident root
yet: programs run at EL0 only in test images on QEMU virt.

Proved targets (registered in verification/targets.json; VERIFIED in the
receipt below). Each root refines its specification below
Krepi.Spec.<Module>; the theorems are below
Krepi.Proofs.<Module>.Refinement:
- fdt (Fdt): the 64 roots of the module fdt;
  docs/domains/boot-platform/fdt/proof.md.
- page-tables (PageTables): the 31 roots of the module page_tables, and
  the eight functions of fdt that direct_map reaches;
  docs/domains/memory/page-tables/proof.md.
- objects (Objects): the 19 roots of the module objects;
  docs/domains/objects-capabilities/objects/proof.md.
- context (Context): the 5 roots of the module context, without the
  assembly that saves and restores the registers;
  docs/domains/boot-platform/context/proof.md.
- budget-ledger (BudgetLedger): the 9 roots of the module ledger,
  without the write-back and the discard of its copies, and the
  functions of objects that they reach;
  docs/domains/scheduling/budget-ledger/proof.md.
No theorem states that the kernel composes these entries as the
specifications do, or how long an entry takes.

Receipt, VERIFIED and complete, with the axiom allowlist, leanchecker
and comparator passing and no waivers: the full gate of pull request
#143, whose merge is this commit and whose head has the same tree,
  https://github.com/casxi-lab/krepi/actions/runs/51317418385
  (merge/record.json, SHA-256
  04f07544335ada5f9266cd66bab60a59fa1597223bf1924618ffcd603894744b).
The run shows as failed only because its scoped run of the planned
target ipc, which is not required, stops: the code of that target does
not exist yet. When this tag was made, the weekly fresh run of the gate
had not run on this commit.

Open obligations: verification/open.json holds 206 entries (code 100,
unsafe 67, register state 24, assembly 9, MMIO 6). Each names the proof
that is to close it; 2 of them, the code of the module capabilities, are
to be closed by the refinement of the target capabilities in 0.1. 17
entries name planned code that does not exist yet.

Verification levels: A0 tested; A1 contract tested; A2 executable
specification ("specification checked", not "verified"); A3
refinement of the production code, with a target and a receipt; A4
composition and system properties. "Role" is the level that the role
of the component calls for: a privileged kernel component is at A3 or
lists what is not proved as open obligations. "Now" is what this
commit delivers; "-" means that no level is reached yet.

Components (docs/architecture.md at this commit: the module order in
the core, without its two test compositions, and the component
directory boot below the subject domains that it links; 17 items):

  Component      Role  Now  Evidence
  boot           A3    A0   host tests, QEMU boot suite and nightly
                            run on a Raspberry Pi 5; code in
                            krepi-arch and the board crates
  fdt            A3    A3   target fdt
  page_tables    A3    A3   target page-tables; six functions of the
                            module outside the target are open
                            obligations
  objects        A3    A3   target objects; 19 functions of the module
                            outside the target are open obligations
  context        A3    A3   target context; the save and restore of
                            the FP/SIMD and TLS registers are open
                            obligations
  ledger         A3    A3   target budget-ledger; the write-back and
                            the discard of the copies are open
                            obligations
  capabilities   A3    A2   specification checked; code with host
                            tests and a QEMU test image, its
                            refinement not yet proved
  ipc            A3    A2   specification checked; no code yet
  address_space  A3    A0   host tests and QEMU test images; no
                            specification yet
  scheduler      A3    A0   host tests and a QEMU test image; no
                            specification yet
  loader         A3    -    planned
  KernelRoot     A3    -    planned
  vm             A3    -    requirements and contract; no code yet
  waits          A3    -    requirements and contract; no code yet
  lifecycle      A3    -    requirements and contract; no code yet
  creation       A3    -    requirements and contract; no code yet
  dispatch       A3    -    requirements and contract; no code yet

The two test compositions, capabilities_rig and scheduling_rig, serve
test images only; no module refers to them, and their code is listed as
open obligations. So is the code of krepi-arch and of the board crates,
with its assembly, unsafe, MMIO and register-state sites. The ABI crate
and the SDK crate define no interface yet; the resident root, the
services and the drivers are planned.

Tests on this commit: cargo xtask check and the QEMU boot suite pass,
https://github.com/casxi-lab/krepi/actions/runs/51327167666. The last
nightly hardware run on a Raspberry Pi 5 before this tag, on 2026-12-23,
ran the previous commit of main, 3ef6cae, not this one, and passed every
entry of its regression list (its receipt is not public). The three Pi 5
images that CI built from the two commits are byte for byte the same.
```

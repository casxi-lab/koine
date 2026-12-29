---
kind: checkpoint
date: 2026-12-29
tag: krepi@v0.1.0-dev.3
commit: krepi@39271a1
findings: [KD-574]
answers: [krepi-659]
prs: [krepi#190]
merges: [krepi@39271a1]
---

# 检查点记录：krepi v0.1.0-dev.3

- 日期：2026-12-29（America/Los_Angeles；下文时刻为 UTC）。由会话“Krepi 0.1”准备（照 OD-K137 的做法，代替“当时不持有活动任务的会话”一条），只核对已有收据，不另行运行；不是任务，不占活动位。依据为 [0.1 阶段计划](../../../plans/krepi-0.1.md#版本检查点) 的七项与 `v0.1.0-dev.3` 一行第 5 列，以及 [krepi 交付计划](../../../plans/krepi.md#版本检查点)。原始材料在项目组工件目录 `artifacts/krepi/checkpoint-v0.1.0-dev.3/`（不入库）。ktema 私有：只写收据的提交、SHA-256、运行时刻与结论。
- 标签：krepi 注释标签 `v0.1.0-dev.3`，标签对象 `be8f7525`，指向 main `39271a1`（krepi#190 的合并提交，树 `2e476e4a`），2026-12-29T09:13:33Z 以 noreply 身份推送；回读 `git ls-remote` 与 GitHub 上的标签对象一致，说明与工件目录中的定稿逐字节相同（SHA-256 `676f03661c759e9a232f135976989c7d28672a5f009bea96a9d1e1abcf66694a`）。授权：负责人 2026-12-29T08:53:10Z 同意先合 krepi#190、再打标签（OD-K202，`krepi-659`，回答文件 `artifacts/krepi/answers/owner-answers-krepi-659.json`，SHA-256 `ebad31a9103af089ab00b417eb64fcd4c289853959ea50e30c4b960720f46112`），另见 [ADR-0019](../../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 决策 3；不建 GitHub release。与 dev.2 不同：说明全文没有单独给他看，提问时写明了内容与本机路径。
- 体量：过 8 KiB 警告线，因为写入标签说明全文。

## 检查点门核对

1. **任务。** 台账快照（`ledger` 分支 `b4216f01`）中本检查点 13 个任务都是 COMPLETE / PASS，最后关闭的是 `krepi/0.1/V06/T02`（[关闭记录](2026-12-28-v06-t02-close.md)）。
2. **CI。** `39271a1` 的 push 运行 check [52487210092](https://github.com/casxi-lab/krepi/actions/runs/52487210092) success，含 QEMU 启动套件与形式化作业。
3. **门。** 最近一个运行完整门的 PR 是 krepi#187（head `fd107ba3`，合并 `056c1d76`，树相同）：formal [52429268370](https://github.com/casxi-lab/krepi/actions/runs/52429268370) 四项硬门通过，full 52429268402 success；合并收据 VERIFIED、complete，1,916 个单元，豁免 0，计划态陈述 0，`merge/record.json` 的 SHA-256 为 `cf9119f599ba2428ad22286495d1af891971d1fea7f1822a071732793c98d8d3`。其后只有 krepi#188 与 krepi#190，只改文档与图，路径比较都判为不受影响（52439609314、52485714943）。main 上 `056c1d76` 的收据复核为 CURRENT（formal 52434789468）；标签所在提交的 formal 52487210033 success，判为不受影响，本身不作 CURRENT 的证据。每周的 fresh 运行在 krepi#187 合并之后、打标签之前没有跑过，所以没有 REJECTED；最近一次 51150741669（12-22，`cdbf4f7`）早于它，不作本提交的证据。
4. **OPEN。** `krepi@39271a1:verification/open.json` 共 209 项（dev.2 为 206），每项都写 `carrier` 与 `stage`：0.2 的 207 项，0.1 的 2 项（`kernel/src/creation` 与 `creation.rs`，由 `krepi/0.1/V09/T01` 承接）。其中 15 项登记的是还没有写的代码（lifecycle 7、dispatch 3、vm 3、creation 2）。照 [ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md) 决策 27 与前两份检查点记录的读法，207 项中对象生命周期一组 71 项留在 0.2，其余 136 项实际由 0.3 承接；标签说明不写这 207 项的承接版本。精化已 COMPLETE 的八个目标中七个 `unclosed` 为空；目标 ipc 的 `unclosed` 有 129 个函数，都属 waits、scheduler 与 context，它的冻结入口都已证。八个组件冻结入口的 OPEN 都为 0：capabilities、ipc、waits 见第 6 项的关闭记录，其余五个见 [dev.2 的检查点记录](2026-12-23-checkpoint-v0.1.0-dev.2.md) 第 4 项。
5. **夜间 HIL。** 最近一次于 2026-12-28T11:17:35Z 运行，登记表第 2 行，`self-test` 3/3、`pi5-default` 10/10、`pi5-test` 3/3、`pi5-object-table` 3/3，PASS，判定为 evidence。它跑的是 main 提交 `d36116d2`，**不是** `39271a1`：两者之间 `kernel/` 与 `hil/` 没有改动，两次 CI（52245756620、52487210092）的三个 Pi 5 镜像逐字节相同。收据为 ktema `e603fd8`，`receipt.json` 的 SHA-256 为 `3d67c8e38d6b598c0e86755fffbdb65bcbe68f2f21d2f183b1c5aa208c4446b1`；判定为 `763b39d`，`judgement.json` 为 `c6ab16156493167410ed8dff23e12736bf41ad2099d31f32fc0d3e4f7b3752b9`。读法同 dev.2（OD-K138）。本检查点的任务没有 Pi 5 的 HIL 负载：capability 表只在 `pi5-default` 启动时建，capability 的操作、IPC 与等待在 Pi 5 上没有跑过，说明照实写了。
6. **里程碑。** 完整落在本检查点的 `krepi/0.1/V05`、`krepi/0.1/V06`、`krepi/0.1/V07` 的任务都是 COMPLETE / PASS；main 的门收据、冻结入口的 OPEN 与向量对照见 [V05/T01](2026-12-24-v05-t01-close.md)、[V06/T01](2026-12-25-v06-t01-close.md)、[V06/T02](2026-12-28-v06-t02-close.md)、[V07/T01](2026-12-26-v07-t01-close.md) 的关闭记录。
7. **标签说明。** 已证目标 8 个（64、31、19、5、9、12、18、10 个根）；OPEN 数 209；组件 17 项，每项写一个等级；写明 “This is not a verified kernel”。

第 5 列即第 6 项。七项都满足；第 5 项照字面满足，夜间运行的是更早的提交。

## 组件清单与等级的读法

照 OD-K55、OD-K138 的读法取 `krepi@39271a1:docs/architecture.md` 的 “Module order in the core” 一表，加所链组件目录中不在表中的 boot。表现有 19 行，三个只为测试镜像组合模块的 `capabilities_rig`、`scheduling_rig`、`ipc_rig` 不计入，说明中另写一句：C = 16 + 1 = 17，与前两次是同样的 17 项。Role 都是 A3。Now 相对 dev.2：capabilities、ipc 由 A2 到 A3；waits 由“-”到 A3；creation、dispatch、loader、vm 由“-”到 A2；KernelRoot 由“-”到 A0。

- ipc 的 A3 连同八条假设：五条由目标 waits 在它自己的定义上证明，三条关于调度器，没有定理。
- dispatch 的 A2 只及解码：`entry`、`resume`、`compose_return` 没有规格，说明中写明。
- 三条组合定理不说明内核怎样组合这些入口；它们的条件由调用者给出，没有定理保证，说明中写明。

## 负责人的决定

OD-K202（`krepi-659`）：同意先合并只改 README 与架构图的小 PR，再在合并后的 main 上打 `v0.1.0-dev.3` 并推送（推荐项；未选：先看说明全文、先不打）。

## 核对

标签说明与 README 的改动由两名没有参与起草的核对者（强）各核一遍：一名核数字与事实，一名核有没有说过头与公开文字。必改 1、应改 7、小节 4，两人有重复，都已采纳；数字没有错的，必改的一处是原稿暗示三条组合定理说明了内核的组合。本记录另由一名确认者核过：必改 0、应改 3、小节 4，都已改。

## 发现

- （低）KD-574：`krepi@39271a1:.github/assets/architecture.svg` 与深色一份的核心部分没有 `address_space` 一格，README 的替代文字也没有写它，而模块早已有代码与测试；“Module order in the core” 一表除三个测试组合外的其余 15 项都在图上。承接 `krepi/0.1/V08/T01`，它登记目标时本来要改这两张图。

## 之后

- 状态页检查点表 `v0.1.0-dev.3` 一行写标签与 `39271a1`，收据列链接本记录。
- KD-395（高，OPEN）照旧由 `krepi/0.1/F04/T09` 承接：QEMU 的 debug 镜像启动时越栈，CI 只构建 release，不在七项之内。KD-563（高，OPEN，还没有承接）也不在：手写 Lean 文件能在构建时运行代码。

## 标签说明（与 krepi 标签相同）

```text
krepi 0.1.0-dev.3

The third checkpoint of krepi 0.1: capabilities with their derivation,
revocation and transfer; calls, receives and one-shot replies with the
loan of a budget; notifications, deadlines and wait sets; and proofs
that the code of these three components refines its specification, with
three theorems on whole transactions of IPC.

This is not a verified kernel. Eight proof targets of the provable core
are proved under the premises of their proof paths (the proof.md pages
below), one of them, ipc, also under assumptions on functions that it
does not prove; the rest of the kernel is tested, specified or planned,
as listed below. There are no system calls and no resident root yet, so
no program reaches IPC or the waits: programs run at EL0 only in test
images on QEMU virt.

Proved targets (registered in verification/targets.json; VERIFIED in the
receipt below). Each root refines its specification below
Krepi.Spec.<Module>, except one root of waits and one of ipc, as said
there; the theorems are below Krepi.Proofs.<Module>.Refinement:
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
- budget-ledger (BudgetLedger): the 9 roots of the module ledger, and
  the functions of objects that they reach; the write-back and the
  discard of its copies are proved in the target ipc;
  docs/domains/scheduling/budget-ledger/proof.md.
- capabilities (Capabilities): the 12 roots of the module capabilities;
  docs/domains/objects-capabilities/capabilities/proof.md.
- waits (Waits): the 18 roots of the module waits, of which
  Completion::write refines the specification of the saved context,
  below Krepi.Spec.Context;
  docs/domains/ipc-waits/waits/proof.md.
- ipc (Ipc): the 10 roots of the module ipc, nine entries and finish,
  which ends a write set, has no function in the specification and has a
  theorem of its own; and three theorems on one entry in a write set of
  its own, with the write-back or the discard after it. No loan changes
  what a budget holds, and at most one thread can run on a budget. A
  call or a receive ends with one outcome, and an entry that finds it
  ended changes nothing. When a capability is being revoked, the
  settlement of a call or a receive that waits through it ends that wait
  alone, and no entry begins another through it. The three hold on
  conditions that the caller of the entries is to give, which no theorem
  shows of the kernel. Seven of the roots and the three theorems rest on
  assumptions, eight in all, on functions that the target does not
  prove: five on the waits, which the target waits proves on its own
  copy of the definitions, with a check that both state the same, and
  three on the scheduler, which no theorem proves;
  docs/domains/ipc-waits/ipc/proof.md.
No theorem, those three included, states that the kernel composes these
entries as the specifications do, and none says how long an entry takes.

Receipt, VERIFIED and complete, with the axiom allowlist, leanchecker
and comparator passing and no waivers: the full gate of pull request
#187,
  https://github.com/casxi-lab/krepi/actions/runs/52429268370
  (merge/record.json, SHA-256
  cf9119f599ba2428ad22286495d1af891971d1fea7f1822a071732793c98d8d3).
The two pull requests after it, #188 and #190, change documents
and diagrams alone, and the gate judged them not to affect it. When this
tag was made, the weekly fresh run of the gate had not run since #187.

Open obligations: verification/open.json holds 209 entries (code 100,
unsafe 70, register state 24, assembly 9, MMIO 6). Each names the proof
that is to close it; 2 of them, the code of the module creation, are to
be closed by the refinement of the target creation in 0.1. 15 entries
name planned code that does not exist yet.

Verification levels: A0 tested; A1 contract tested; A2 executable
specification ("specification checked", not "verified"); A3
refinement of the production code, with a target and a receipt; A4
composition and system properties. "Role" is the level that the role
of the component calls for: a privileged kernel component is at A3 or
lists what is not proved as open obligations. "Now" is what this
commit delivers; "-" means that no level is reached yet.

Components (docs/architecture.md at this commit: the module order in
the core, without its three test compositions, and the component
directory boot below the subject domains that it links; 17 items):

  Component      Role  Now  Evidence
  boot           A3    A0   host tests, QEMU boot suite and nightly
                            run on a Raspberry Pi 5; code in
                            krepi-arch and the board crates
  fdt            A3    A3   target fdt
  page_tables    A3    A3   target page-tables; six functions of the
                            module outside the target are open
                            obligations
  objects        A3    A3   target objects; two functions of the
                            module outside the target are open
                            obligations
  context        A3    A3   target context; the save and restore of
                            the FP/SIMD and TLS registers are open
                            obligations
  ledger         A3    A3   target budget-ledger; one function of the
                            module outside the target is an open
                            obligation
  capabilities   A3    A3   target capabilities
  ipc            A3    A3   target ipc, under the assumptions above;
                            the two constructors of its state are open
                            obligations
  waits          A3    A3   target waits; the two constructors of its
                            state and the function that gives the
                            endpoint of a source are open obligations
  creation       A3    A2   specification checked; the boot of the root
                            has code with host tests and a QEMU test
                            image, not proved; the rest has no code yet
  dispatch       A3    A2   specification of the decoding of a call
                            checked; the three entries that compose a
                            transition have none; no code yet
  loader         A3    A2   specification checked; no code yet
  vm             A3    A2   specification checked; no code yet
  address_space  A3    A0   host tests and QEMU test images; no
                            specification yet
  scheduler      A3    A0   host tests and a QEMU test image; no
                            specification yet
  KernelRoot     A3    A0   host tests and a QEMU test image; no
                            specification yet
  lifecycle      A3    -    requirements and contract; no code yet

The three test compositions, capabilities_rig, scheduling_rig and
ipc_rig, serve test images only; no module outside them refers to them,
and their code is listed as open obligations. So is the code of
krepi-arch and of the board crates, with its assembly, unsafe, MMIO and
register-state sites. The ABI crate and the SDK crate define no
interface yet; the resident root, the services and the drivers are
planned.

Tests on this commit: cargo xtask check and the QEMU boot suite pass,
https://github.com/casxi-lab/krepi/actions/runs/52487210092. The last
nightly hardware run on a Raspberry Pi 5 before this tag, on 2026-12-28,
ran the commit d36116d2 of main, not this one, and passed every entry of
its regression list (its receipt is not public). No kernel code changed
between the two, and the three Pi 5 images that CI built from them are
byte for byte the same. On the board the default image builds the
capability tables at boot; no entry of the list uses a capability, IPC
or the waits: those run on the host and on QEMU virt.
```

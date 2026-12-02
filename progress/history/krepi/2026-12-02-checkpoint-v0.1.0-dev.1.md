---
kind: checkpoint
date: 2026-12-02
tag: krepi@v0.1.0-dev.1
commit: krepi@ff01f41
---

# 检查点记录：krepi v0.1.0-dev.1

- 日期：2026-12-02（America/Los_Angeles；下文时刻为 UTC）。核对由协调会话“Krepi 0.1”进行，只核对已有收据，不另行运行；核对与打标签不是任务，不占活动位。“负责人第 n 项”指项目组 `artifacts/krepi/v01-t01/owner-answers.md` 中负责人回答的编号；照负责人第 282 项，负责人的决定代替“当时不持有活动任务的会话”一条，期间 `krepi/0.1/F03/T00` 不开批。依据为 [0.1 阶段计划](../../../plans/krepi-0.1.md#版本检查点) 的检查点门七项与 `v0.1.0-dev.1` 一行的第 5 列，以及 [krepi 交付计划](../../../plans/krepi.md#版本检查点)“标签与发布说明”一条（标签说明的内容同样写进本记录，见文末）。原始输出（两份门收据、标签说明、两份核对报告、负责人的题面与回答、标签回读）在项目组工件目录 `artifacts/krepi/checkpoint-v0.1.0-dev.1/`（不入库）。ktema 私有：只写提交与 SHA-256，实验台写作 `<bench>`。
- 标签：krepi 注释标签 `v0.1.0-dev.1`，标签对象 `ec38e760`，指向 main `ff01f41`（krepi#99 的合并提交），2026-12-02T17:26:17Z 以 noreply 身份推送；回读 `git ls-remote` 与标签对象一致，说明与负责人看过的全文逐字节相同（SHA-256 `07d9053c2db021fef4c5c20586e5eedc6df1b55229253c77e880773adfe8fd7e`）。授权见 [ADR-0019](../../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 决策 3；不建 GitHub release（`krepi/0.1/F00/T06` D4 另行授权）。
- 体量：约 12 KB，超过 8 KiB 的警告线：照上面“标签与发布说明”一条，标签说明全文写入本记录。

## 检查点门核对

1. **任务。** 状态页在 koine `8125965a` 上，`v0.1.0-dev.1` 一行所列 32 个任务都是 COMPLETE / PASS，最后关闭的是 `krepi/0.1/F02/T02`（[关闭记录](2026-12-02-f02-t02-close.md)）。
2. **CI。** `ff01f41` 的 push 运行 check [46860057227](https://github.com/casxi-lab/krepi/actions/runs/46860057227) success，含 QEMU 启动套件。
3. **门。** 合入 `ff01f41` 之前最近一个运行完整门的 PR 是 krepi#98（head `5be7d65`）：formal [46829243871](https://github.com/casxi-lab/krepi/actions/runs/46829243871) 与 full 46829243855 中 8 项 required 检查都过，四项硬门（公理白名单、`leanchecker`、comparator、`formal guard`）通过，作业 `formal merge` 的收据 VERIFIED、complete；运行整体为 failure，只因不必需的 `formal scoped budget-ledger`、`formal scoped context` 红（计划态目标，见 [批 2 记录](2026-12-02-f02-t02-batch2.md)）。该收据 `merge/record.json` 的 SHA-256 为 `36f6ae61a413bd59f638f7e6cd61f82028a5369a769819088a512b6cd1a70c21`。此后合入的只有 krepi#99，只改 10 个文档文件，formal 46858017972 按路径判定不受影响（`formal run` skipped，四个结论检查 success）。之后 main 每周的 fresh 运行 [46869247875](https://github.com/casxi-lab/krepi/actions/runs/46869247875)（schedule，`ff01f41`，11:14–11:46Z）的收据 VERIFIED、complete，`merge/record.json` 的 SHA-256 为 `df25c4a5aaba2e21d63d7f95236d7e1db7904ec2cebef33f0e71b0b723b4e369`；没有 REJECTED。
4. **OPEN。** `krepi@ff01f41:verification/open.json` 共 143 项，每项都写 `carrier` 与 `stage`：0.2 的 141 项，0.1 的 2 项（`kernel/src/objects` 与 `objects.rs`，承接者为目标 objects 的精化）。照 [ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md) 决策 27，141 项中四个条目名下的 117 项实际由 0.3 承接，对象生命周期一组 24 项留在 0.2；0.1 的门照该决策末条按字面成立，公开仓库的登记行不改，标签说明也不写这 141 项的承接版本。精化已 COMPLETE 的组件为 fdt 与 page-tables，冻结入口的 OPEN 为 0（读法同 [`krepi/0.1/V01/T01` 关闭记录](2026-11-28-v01-t01-close.md) 中 `krepi/0.1/V01` 退出条件的第 (2) 项：两个目标的 `unclosed` 为空）；两份契约下的 16 项是 `krepi_arch::mmu` 适配的 8 项、QEMU virt 板接线的 3 项与 `page_tables` 中目标之外的 5 个函数，都不在目标的根中。
5. **夜间 HIL。** 标签之前最近一次夜间运行于 2026-12-02T11:17:11Z 在 `<bench>` 上跑 krepi `ff01f41`、登记表第 2 行：`self-test`、`pi5-default`、`pi5-test` 三项都是 PASS，判定为 evidence；回归清单含 `krepi/0.1/F02/T02` 的负载（`pi5-default` 与 `pi5-test`）。收据单独提交为 ktema `8bb3aad`，`receipt.json` 的 SHA-256 为 `eeb54ffd286160da25598e4e1a72f6a188f097cadccfa77cb0d94d3a91dbcfd2`；判定单独提交为 `7af3cdf`，`judgement.json` 的 SHA-256 为 `9f704bf3a362c66370479335534cc5edf40f7c583fb5263371d360f4c6380d17`。
6. **里程碑。** 完整落在本检查点的 `krepi/0.1/F00` 与 `krepi/0.1/V01` 在状态页上都是 COMPLETE / PASS，退出条件的核对见各自最后关闭任务的关闭记录；第 5 列的夜间清单一条见第 5 项。
7. **标签说明。** 已证目标为 fdt（64 个根）与 page-tables（31 个根），VERIFIED 取自第 3 项的两份收据；OPEN 数 143；组件 17 项，每项写一个等级；说明写明 “This is not a verified kernel”，不用“内核已验证”一类说法。

七项都满足。`plans/krepi.md`“检查点的授权与复查”一条的“复查两个数”出自 ADR-0052 决策 6，管 0.2 起各版；0.1 没有上一版的未证义务，本检查点不复查。

## 组件清单与等级的读法

组件清单（C = 17）取 `krepi@ff01f41:docs/architecture.md` 的 “Module order in the core” 一表（14 行，含 kernel root），加该页所链 [subject domains](https://github.com/casxi-lab/krepi/blob/ff01f416315f45887f25017e243e68dcd466697d/docs/domains/README.md) 下、不在该表中的组件目录 boot、address-space 与 scheduler（`krepi@ff01f41:docs/domains/`，15 个组件目录，其余 12 个与表中的行相同）。boot 的代码在 `krepi-arch` 与两个板 crate 中；ABI crate 与 SDK crate 还没有接口，常驻 root、服务与驱动是计划中的，说明写明，不计入。每项写两个等级：“Role”是 [验证分级](../../../plans/krepi.md#验证分级) 按角色定的等级，17 项都是特权内核组件，为 A3（未证的部分登记为 OPEN）；“Now”是本提交达到的等级：fdt、page_tables 为 A3，objects、context、ledger 为 A2（它们的规格车道在第 3 项两份收据中都是 VERIFIED），boot 为 A0，其余 11 项写“-”（还没有达到任何等级）。这一读法是负责人第 283 项授权的内容（OD-K55）。

## 负责人的决定

- **OD-K55**：负责人第 282 项（12-02T15:58Z）由本会话写标签说明与本记录、核对 1–2 个代理，负责人看过标签说明并授权推送后打标签，本记录 CI 过后请负责人批准合并（推荐项；未选：交给 Krepi 0.1 证明会话、先不打）；负责人第 283 项（17:25Z）在看过标签说明全文之后选“授权，照这份说明打”（推荐项；未选：说明要改、先不打），连同上文“组件清单与等级的读法”；第 284 项（同一次提问）选本记录的 PR 在 CI 的 check 与 extractor 都过后由本会话合并（推荐项；未选：CI 过后负责人再看）。

## 发现

- （低）`krepi@ff01f41:verification/targets.json` 中目标 objects 的说明仍写 “the functions do not exist yet”，而 `kernel/src/objects` 已有代码。

## 之后

- 状态页检查点表 `v0.1.0-dev.1` 一行：标签列写标签与它指向的 `ff01f41`，收据列链接本记录。
- 下一个检查点 `v0.1.0-dev.2` 的任务照推进队列进行，不等本记录。

## 标签说明（与 krepi 标签相同）

```text
krepi 0.1.0-dev.1

The first checkpoint of krepi 0.1: the engineering base, the proof gate
in continuous integration, boot on QEMU virt and on the Raspberry Pi 5,
and proofs that the code of the device-tree module (fdt) and of the
page-table logic refines its specification.

This is not a verified kernel. Two proof targets of the provable core
are proved under the premises of their proof paths
(docs/domains/boot-platform/fdt/proof.md,
docs/domains/memory/page-tables/proof.md); the rest of the kernel is
tested, specified or planned, as listed below.

Proved targets (registered in verification/targets.json; VERIFIED in
both receipts below):
- fdt: the 64 roots of the module fdt, each refining its specification
  below Krepi.Spec.Fdt; the theorems are below
  Krepi.Proofs.Fdt.Refinement.
- page-tables: the 31 roots of the module page_tables, each refining
  its specification below Krepi.Spec.PageTables, and the eight
  functions of fdt that direct_map reaches; the theorems are below
  Krepi.Proofs.PageTables.Refinement.

Receipts, both VERIFIED and complete, with the axiom allowlist,
leanchecker and comparator passing and no waivers:
- the weekly fresh run of the formal gate on this commit,
  https://github.com/casxi-lab/krepi/actions/runs/46869247875
  (merge/record.json, SHA-256
  df25c4a5aaba2e21d63d7f95236d7e1db7904ec2cebef33f0e71b0b723b4e369);
- the full gate of pull request #98, the last pull request before this
  commit that ran it,
  https://github.com/casxi-lab/krepi/actions/runs/46829243871
  (merge/record.json, SHA-256
  36f6ae61a413bd59f638f7e6cd61f82028a5369a769819088a512b6cd1a70c21).
  The run shows as failed only because its two scoped runs of the
  planned targets context and budget-ledger, which are not required,
  stop: the code of those targets does not exist yet. Pull request
  #99, merged after it, changed documentation only.

Open obligations: verification/open.json holds 143 entries (unsafe 56,
code 49, register state 24, assembly 8, MMIO 6). Each names the
proof that is to close it; 2 of them, the code of the module objects,
are to be closed by the refinement of the target objects in 0.1.

Verification levels: A0 tested; A1 contract tested; A2 executable
specification ("specification checked", not "verified"); A3
refinement of the production code, with a target and a receipt; A4
composition and system properties. "Role" is the level that the role
of the component calls for: a privileged kernel component is at A3 or
lists what is not proved as open obligations. "Now" is what this
commit delivers; "-" means that no level is reached yet.

Components (docs/architecture.md at this commit: the module order in
the core and the component directories below the subject domains that
it links; 17 items):

  Component      Role  Now  Evidence
  boot           A3    A0   host tests, QEMU boot suite and nightly
                            run on a Raspberry Pi 5; code in
                            krepi-arch and the board crates
  fdt            A3    A3   target fdt
  page_tables    A3    A3   target page-tables; five functions of the
                            module outside the target are open
                            obligations
  objects        A3    A2   specification checked; code with host
                            tests; target objects registered, not
                            yet proved
  context        A3    A2   specification checked; no code yet
  ledger         A3    A2   specification checked; no code yet
  loader         A3    -    planned
  KernelRoot     A3    -    planned
  address_space  A3    -    requirements and contract; no code yet
  scheduler      A3    -    requirements and contract; no code yet
  capabilities   A3    -    requirements and contract; no code yet
  vm             A3    -    requirements and contract; no code yet
  waits          A3    -    requirements and contract; no code yet
  ipc            A3    -    requirements and contract; no code yet
  lifecycle      A3    -    requirements and contract; no code yet
  creation       A3    -    requirements and contract; no code yet
  dispatch       A3    -    requirements and contract; no code yet

The code of krepi-arch and of the board crates, with its assembly,
unsafe, MMIO and register-state sites, is listed as open obligations.
The ABI crate and the SDK crate define no interface yet; the resident
root, the services and the drivers are planned.

Tests on this commit: cargo xtask check and the QEMU boot suite pass,
https://github.com/casxi-lab/krepi/actions/runs/46860057227; the
nightly hardware run on a Raspberry Pi 5 at this commit, on
2026-12-02, passed every entry of its regression list (its receipt is
not public).
```

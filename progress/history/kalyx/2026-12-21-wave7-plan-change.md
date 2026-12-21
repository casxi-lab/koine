---
kind: plan-change
date: 2026-12-21
tasks: [kalyx/0.3/V03/T00, kalyx/0.3/V05/T02]
baseline: [koine@989ec8758, kalyx@36b9372e, casxi-cas@f2d2fba]
resolves: [OD-C69, OD-C70]
---

# 计划变更记录：kalyx 0.3 Wave 7（OD-C69 与 OD-C70）

- 2026-12-21（LA；UTC `2026-12-21T17:21:00Z`）；轻量计划变更（TS-06），按 TS-03 不计入任务预算；台账模式不动指向页 [kalyx-0.3.md](../../projects/kalyx-0.3.md)。
- 依据：负责人对 `OD-C69`（A1–A2，台账 `seq 7924`/`7925`）与 `OD-C70`（A3–A4，台账 `seq 7926`/`7927`）全选推荐项；回答文件 `artifacts/kalyx/0.3-v03-t00/owner-answers-kalyx-20261221T1725Z.json`（SHA-256 `c172612e994fdc83d45098e99163e1ebdd783fa6170a76376d04ced56471aa02`）。
- 基线：`koine@989ec8758`（`koine#1480`）、`kalyx@36b9372e`（`kalyx#162`）、`casxi-cas@f2d2fba`。

## 决定摘要（OD-C69 A1–A2，OD-C70 A3–A4）

1. **`OD-C69` A1（`V03/T00` D2 修订）**：盘点 `casxi-cas@f2d2fba:verification/Casxi/Spec/Enclosures.lean`（2,881 行、186 条定理），去 4 个 0.5 节（545 行）与 2 个 A1 框架节（333 行）余 13 个核心 X3 节（含导言 2,003 行，原陈述/定义/见证 1,106 非空行 + D3/D4 约 120 行）。按 `kalyx@36b9372e` Lean 4.35 `wc -l` 倍率（`Context` 1.20×/1.67×、`Binary64` P1 1.49×/2.28×），预计陈述 1,450–1,650 / 证明 1,350–1,750 行，越过原陈述 1.5×（1,200 行）。修订 D2 为**陈述约 1,600（1.5× 2,400，上限 4,000）/ 证明约 1,800（1.5× 2,700，上限 4,500）**，维持单任务与原预算（`M，≤4 PR`，完整门 `≤2`，同 `OD-C65`/`OD-C66`）。
2. **`OD-C69` A2（`V03/T00` 排除与 D3）**：确认同时排除 4 个 0.5 节（545 行）与 2 个 A1 框架节（333 行：`Result statuses and the assessment` 202 行含 0.6 `noBracket`、`Adaptive precision` 131 行中 `nextGuard` 与 `kalyx@36b9372e:src/numerical/driver.rs` 不符），并移除过时的 `maxSeriesBound` / `sumSeriesChecked`（约 40 行，`casxi-cas@f2d2fba:verification/Casxi/Spec/Enclosures.lean:1117-1153`、`1283-1296`），按 D3 写入原样接受 `maximum` → `.iterationLimit`、零工作量预校验与 `Undecided` 状态。
3. **`OD-C70` A3（`V05/T02` D2 与排除）**：盘点 `casxi-cas@f2d2fba:verification/Casxi/Spec/Encoding.lean`（8,001 行含 6,472 行证明、399 条定理），排除快照全节（1,662 行，归 1.0 `X7-SNAP`）与精确矩阵（约 621 行，归 0.4），Part 1 承接约 5,020 行（含约 3,530 行原证明）与 0.3 新增 44 种类/枚举表/`binary64`/`ErasedPoly`，Lean 4.35 预计陈述 2,400–2,750 / 证明 3,600–4,200 行，越过原证明 1.5×（2,400 行）。修订 D2 为**三份合计 5,200 / 6,200（原 4,500 / 4,000），本份陈述约 2,500（1.5× 3,750，上限 6,250）/ 证明约 3,800（1.5× 5,700，上限 9,500）**，维持单任务与原预算（`M，≤4 PR` 含证明 `≤2`，完整门 `≤2`）。
4. **`OD-C70` A4（`0x4E` 决定 8 计费，联动 `F03/T00`）**：`0x4E` `ErasedPolynomial` 在 `kalyx/0.3/F03/T00`（D5）与 `kalyx/0.3/V05/T02`（D4）中统一按 `CAS-ENC-001` 决定 8 对零与常数多项式均计变量名长度 `l`（`zeroAbc = (1, 4 + l)` 加环头），保 `ENC-R07` 同公式与线长 `O(cost)` 上界；0.2 裸 `PolynomialRing::storage`（`kalyx@36b9372e:src/polynomial/terms.rs:167-177`）维持 `(1, 4)` 不改并在契约注明。

## 冻结源切分汇总

### `Enclosures.lean`（2,881 行，`casxi-cas@f2d2fba:verification/Casxi/Spec/Enclosures.lean`）

| 分区 | 节名与行段 | 行数 |
| --- | --- | --- |
| 导言 | 文件头、导入与命名空间（L1–63） | 63 |
| 核心（13 节） | `Errors, result states and outcomes`（L64–87，24）、`Machine widths`（L88–106，19）、`Real enclosures`（L107–154，48）、`Outward rounding`（L155–235，81）、`Interval arithmetic`（L236–552，317）、`Complex rectangles`（L553–594，42）、`Monotone kernels`（L595–690，96）、`The series contract`（L691–882，192）、`Error bounds of the evaluators`（L883–1086，204）、`The summation loop` 去 `maxSeriesBound`/`sumSeriesChecked` 约 40 行（L1087–1297，211）+ `Progress of the summation`（L1298–1373，76）、`Domains of the real kernels`（L1506–1855，350）、`Accounting`（L2602–2881，280） | 1,940（含导言 2,003） |
| 排 0.5（4 节） | `The start search`（L1374–1505，132，`NUM-R16`）、`Method regions and dispatch`（L1856–2030，175，`NUM-R14`）、`Cancellation and the method echo`（L2233–2363，131，`NUM-R17`）、`Binary splitting`（L2495–2601，107，`NUM-R09`） | 545 |
| 排 A1（2 节） | `Result statuses and the assessment`（L2031–2232，202，`NUM-R07` 评估与 0.6 `noBracket`）、`Adaptive precision`（L2364–2494，131，`NUM-R08`） | 333 |

### `Encoding.lean`（8,001 行，`casxi-cas@f2d2fba:verification/Casxi/Spec/Encoding.lean`）

| 分区 | 节名、行段与值种类分工 | 行数 |
| --- | --- | --- |
| 导言 | 文件头与导入（L1–142） | 142 |
| Part 1（`V05/T02`） | `Bytes/rejections/budgets`（L143–218，76）、`Field readers`（L219–535，317）、`Int/Frac`（L536–806，271）、`Ident/Str`（L807–1125，319）、`Limits`（L1126–1214，89）、非矩阵/集合 `Atoms/Measures/Canonical/Interp`（约 780）、`Codec`（L2390–4991 约 2,070）、`Stored values`（L4992–5348，357）、非快照 `Context forms`（L6705–7323 约 459）、Part 1 见证（约 280）；覆 44 可构造种类 + 4 留位 | 约 5,020 |
| Part 2（`V05/T03`） | `Repeated items`（L2727–2792，66）+ `str`/`list`（约 490）+ 新写 6 种类（`0x44..=0x49`） | 约 556 |
| Part 3（`V05/T04`） | 新写 3 种类（`0x4A`、`0x4B`、`0x4D`）+ 高阶迭代器（`0x05`/`0x06`）；三份合覆 53 + 4 = 57 槽位 | 0（新写） |
| 排快照（1.0） | `Snapshots`（L5349–6259，911）+ `Environments of collection values`（L6260–6704，445）+ `Context forms` 快照条款（约 160）+ 快照见证（L7797–7942，146） | 1,662 |
| 排矩阵（0.4） | `Matrix entries`（L2969–3139，171）+ 各节矩阵分支（约 450） | 约 621 |

## 变更与核对

| 位置（`koine@989ec8758`） | 原文摘要 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@989ec8758:plans/kalyx-0.3.md:390`、`:398`（`V03/T00`） | 仅去 0.5 四节（545 行）；D2 800/1,500；D3 未注删 `maxSeriesBound`/`sumSeriesChecked` | 同去 2 个 A1 节（333 行，余 13 节 2,003 行）；D2 1,600/1,800（1.5× 2,400/2,700，上限 4,000/4,500）；D3 删过时上界并原样 `maximum` | 负责人（`OD-C69` A1–A2） |
| `koine@989ec8758:plans/kalyx-0.3.md:429`（`V05/T02`） | 仅注快照 911 行；D2 三份 4,500/4,000、本份 1,800/1,600；D4 仅称复认决定 8 | 去快照全节（1,662 行）与精确矩阵（约 621 行）；D2 三份 5,200/6,200、本份 2,500/3,800（1.5× 3,750/5,700，上限 6,250/9,500）；D4 载明 `0x4E` 决定 8 并联动 `F03/T00` | 负责人（`OD-C70` A3–A4） |

- 不变项：62 行预算表（209 PR、完整门 50、变更线 313.5）、`V03/T00` 与 `V05/T02` 预算（`M，≤4 PR`，完整门 `≤2`）、`V05/T03`–`T04` 估计、依赖与推进队列均不变。
- 核对：严格 2 文件（本记录与 [0.3 阶段计划](../../../plans/kalyx-0.3.md)），零改指向页 [kalyx-0.3.md](../../projects/kalyx-0.3.md)；经 `heavy.sh --short` 跑 `ci-extract`、`vitest-checkout`、`id verify`（日志 `artifacts/kalyx/0.3-v03-t00/wave7-planchg-*.log`）。

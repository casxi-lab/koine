# 2026-10-25 CAS 第六批：超几何级数求值器的规格、素域除法的机器字区域、计费定律与素域求逆、系数域接口的扩充提取、多参数调用节点与遗留函数的改列（cas/0.5/F03/T02、cas/0.5/V02/T01、cas/0.5/V02/T02、cas/0.5/F02/T03、cas/0.5/V04/T02）

本批接着 [第五批记录的待决定事项](2026-10-22-interval-target-registry-items-and-prime-gcd.md#待决定事项)。负责人 2026-10-22 对这些事项作出决定（见下文）后，五条线并行：

- D：CAS-NUM-001 版本 3，超几何级数求值器的规格与契约（cas/0.5/F03/T02 的规格部分）；
- E：CAS-FIELD-001 版本 3，素域带余除法的机器字区域（cas/0.5/V02/T02 的规格前提）；
- B：计费定律与素域求逆的请求上下文义务（cas/0.5/V02/T02）；
- A：系数域接口的扩充提取（cas/0.5/V02/T01）；
- C：多参数调用节点（cas/0.5/F02/T03）。

之后又多出两项改动：

- 负责人 2026-10-26 授权本批修改 `verification/legacy.json` 的列出项，由此有一个遗留清单的提交（cas/0.5/V04/T02 的前置部分）；
- C 线变基到新的 main 时，要让 casxi-cas PR #57 合入的语法匹配器适应新的调用节点，这是 `rewrite-matcher` 目标的范围变更。

原计划的叠放没有合并。实际合并的是六组改动叠成的一条分支，见“合入路径”。

本记录是执行记录；代码、证明、测试与文档改动在 casxi-cas，两份提案与计划的改动在本仓库。

## 范围

D、E、B、A、C 五条线各自从 `main@395baf2` 建立工作树。原计划按这一次序叠放到 `main@6537519`（casxi-cas PR #56 合并之后），以顶端分支 `refactor/call-arguments` 的一个 PR 合并。顶端的完整检查进行期间 main 前进了，所以这一叠放没有合并（见“合入路径”）。

实际合并的分支是 `verify/foundation-six`，基于 `main@ebb18df`，共 13 个提交，分为六组，见下表。它先在工作树 `worktrees/casxi-cas/foundation-six` 中拣选到 `main@e4449b6`，再在工作树 `worktrees/casxi-cas/foundation-six-rebase` 中变基到 `main@ebb18df`（见“合入路径”）。

| 组 | 内容 | 原提交 | 合并分支中的提交 |
| --- | --- | --- | --- |
| 1 | D：超几何级数求值器的规格 | `3b54169`（基于 `395baf2`）；本仓库 `cc0cf37` | `310859f` |
| 2 | E：素域除法的机器字区域 | `61fd8c9`（基于 `395baf2`）；本仓库 `fc72f56` | `e63715c` |
| 3 | B：前提检查与计费定律下的素域求逆 | `3429504`、`67a4cd5`、`5aa5982`（基于 `395baf2`） | `1048e15`、`c8704ae`、`0d7ea28` |
| 4 | A：系数域接口的扩充提取 | `09fa8c4`（基于 `395baf2`） | `b68c395` |
| 5 | 遗留函数改列为已证明 | `73cb4c4`（基于 `main@35b91a5` 上的 `c75cd3e`），修订为 `5fd577d`，改正提交说明的折行后为 `fe8ef85` | `461ed04` |
| 6 | C：多参数调用节点，含匹配器的适配 | `d9725da`、`2b30f61`（基于 `395baf2`）；适配、修正与删键的 `9d5c689`、`2dd5684`、`8bc18f4`（`main@35b91a5` 上 `1721d7e` 之后）；最后一个提交是叠放时新加的 | `fdd884e`、`c63199a`、`65813f0`、`23ff990`、`a6380ed`、`284edf4` |

第 6 组的六个提交依次是：

- 访问器重构；
- 根次数作为调用节点的参数；
- 匹配器的适配；
- `Builder::call` 把次数为 2 的 `rootn` 调用构造为 `sqrt`；
- 删除移走的 `Builder::raw_call` 的遗留键；
- `docs/api-changes.md` 在命令行一节写明根次数。

工作树与分支：

| 组 | casxi-cas 工作树与分支 | 本仓库 |
| --- | --- | --- |
| 1 | `worktrees/casxi-cas/num-spec-v3`、`verify/num-spec-v3` | `worktrees/casxi-build/num-spec-v3`、`docs/num-spec-v3` |
| 2 | `worktrees/casxi-cas/field-spec-words`、`verify/field-spec-words` | `worktrees/casxi-build/field-spec-words`、`docs/field-spec-words` |
| 3 | `worktrees/casxi-cas/verify-charge-laws`、`verify/charge-laws` | — |
| 4 | `worktrees/casxi-cas/verify-field-ops`、`verify/field-ops` | — |
| 5 | `worktrees/casxi-cas/legacy-proves`、`verify/legacy-proves` | — |
| 6 | 原线 `worktrees/casxi-cas/call-arguments`、`refactor/call-arguments`；变基与匹配器的适配在 `worktrees/casxi-cas/call-args-rebase-scout`、`refactor/call-arguments-main` | — |

前四组的分支现在指向变基到 `main@35b91a5` 的版本。`refactor/call-arguments` 仍指向原计划的叠放顶端 `6e1b96f`。

其余说明：

- 合并：`verify/foundation-six` 经 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 合并（`bac5410`）。只在它的顶端 `284edf4` 跑完整检查，检查通过（见“结果”）。
- 本仓库：工作树 `worktrees/casxi-build/cas-foundation-groundwork`，分支 `docs/cas-foundation-wave-six`（自 `main@c31e4e0`，其间六次并入 main，最近一次为 `main@8e02ef3`）。
  - 并入两份提案分支 `docs/num-spec-v3`（`cc0cf37`）与 `docs/field-spec-words`（`fc72f56`），两次合并都没有冲突。
  - 之后按 E 线修改复核的意见改正 CAS-FIELD-001 的文字，按 D 线复核的细节意见改正 CAS-NUM-001 的 NUM-R13 与 NUM-R16 两行，写入两份提案的审查结论，加上本记录、状态页与工作区页。
  - 实际合入路径确定之后，按它改写本记录、状态页、工作区页与两份提案的合并说明。
- 报告：`artifacts/casxi-cas/handoff/2026-10-23-wave6/` 与 `2026-10-24-wave6/`。
  - 前一个目录的文件名中的任务标签是猜测，有几个与内容不符（例如 `wf_cc687613-05-charge-laws-review.json` 是 D 线的审查，`wf_cc687613-06-charge-laws-impl.json` 是 E 线的作者报告），以内容为准。
  - 后一个目录另有遗留清单的报告（`L-*`）、匹配器的报告（`C-rebase-scout`、`C-matcher-*`、`C-finish`、`C-final-review-*`）、变基与叠放的报告（`R-rebase*`、`S-stack*`、`S-verify-*`，以及变基到 `main@ebb18df` 的 `R2-*`）与交接说明 `HANDOFF-2026-10-26.md`。

## 方式

- 两条规格线（D、E）：一个作者写规格与契约，独立审查者分别从需求（规格忠实性）与 Lean 严谨性两种视角做语义审查（D 线两对，E 线一对），修订代理按意见修订，再由独立复核者复核。审查者核对正例、拒绝行为与反例；新增前提、缩小输入域、减弱结论或扩大可信边界都须展示语义差异与理由。
- 三条实现线（B、A、C）：一个实现代理完成，一个独立审查代理反驳（含自加的变异与自行重跑门），修订代理按意见修订，再由独立代理复核或核查。B 线的信任步骤、A 线新增的可信边界与 C 线 `function-registry` 目标的改写另按要求独立审查，见各节。
- 遗留清单：先由侦查代理逐个函数列出分支与覆盖它们的登记定理，再由两种视角（陈述与分支）的核查代理各自尝试反驳；实现之后经两次独立审查。
- 匹配器的适配：侦查代理在变基后的工作树中完成适配，范围审查与对抗审查分别独立进行，修订之后再做代码与证明两路的最终审查。
- 叠放与变基：拣选到新的 main 之后由一个独立代理核查；调用节点线叠上之后，再由三个独立代理分别从 range-diff 与冲突解决、登记表逐条目的三方比较、检查与形式化范围三个角度核查；变基到 `main@ebb18df` 之后，由三个独立代理分别核查冲突解决、检查与 `xtask` 语义，语义核查另做一次两个目标的单目标运行。核查只读，不改分支。
- 会话额度多次耗尽，被中断的代理由新代理在原工作树的未提交改动上接着完成，见“事故”。
- 重任务都经 `artifacts/casxi-cas/locks/heavy.sh`（全机三个槽位）运行，每次运行后删除 `cargo-target` 与运行目录中的 backend、stage、mutants，只保留收据与日志。系统盘写满之后，临时副本一律放在 Repository 盘的 `artifacts/casxi-cas/scratch/<名称>`，不再放 `/tmp`。

## 负责人的决定

2026-10-22，负责人对第五批的待决定事项作出以下决定：

1. cas/0.5/V02/T02 的请求上下文义务：
   - D1 正向模拟：提取出的代码的每次返回，都是按文档次序写的 Lean 运行在代码实际观测下的结果。
   - D2 计费定律：写成纯 Lean 模块，由 `context-budget` 证明，消费目标把它作为前提。这是信任步骤的变更，须独立复核。
   - D3 修订规格：为超过 $2^{32}$ 个系数的操作数陈述机器字区域，容许 `ResourceLimit`（与 `Polynomials.MvGcdWords`、`AlgebraicNumbers.wordPrimes` 同样处理），不缩小输入域。
2. 侦查方案中的改写 R10：以不改变行为的方式改写 `src/number.rs` 的 `preflight`，再做 cas/0.5/V02/T01 的扩充提取。
3. cas/0.5/F02/T03：
   - 公开行为的变化接受为 ADR-0010 的例外，写入 casxi-cas `docs/api-changes.md`；
   - 无法判定是否为整数的次数报 `UnsupportedSymbolic`，判定不是正整数的次数报 `OutsideDomain`；
   - `function-registry` 目标的改写须独立做范围审查。
4. cas/0.5/F03/T02–T05：
   - 求值器模块在首个特殊函数调用之前显式容许死代码；
   - 计划行按契约理解：精度不足只由评估给出，不收敛是适用区域的判定；
   - T02 先写 CAS-NUM-001 版本 3 的规格与契约，经语义审查，实现以后再做。

2026-10-26，负责人对遗留清单作出决定：

- 此前的交接说 `verification/legacy.json` 由另一会话维护，实际上没有会话负责它；F04–F06 的会话也说明它不维护这个文件。
- 负责人选择由本批一并修改其范围内的列出项：
  - 过时的键 `Builder::raw_call` 与 `elementary.rs#small`；
  - 区间方法；
  - `round` 与 `compare`；
  - `Monomial::cmp` 与 `partial_cmp`。
- 一个函数只有在登记的定理覆盖它的每个分支时，才移入 `proves`。
- 修改须经独立审查。
- 其他遗留项（其余过时的键、`round_rational`）不在授权之内，只报告，见“待决定事项”。

2026-10-26，负责人对 cas/0.5/F02/T03 次数判定的解读作出决定（此前列在“待决定事项”中）：

- 接受实现采用的按类别的规则：次数不是数时，其值的类别排除每个正整数报 `OutsideDomain`，否则报 `UnsupportedSymbolic`。
- 后者包括作用域判定为正整数的符号次数（如假设为 `{integer, positive}` 的 $y$，或 $y$ 假设为零时的 `rootn(x, y + 1)`），也包括已判定不是正整数、而值的类别不排除正整数的次数（如 $y$ 假设为负数时的 `rootn(x, y + 1)`；按 2026-10-22 决定 3 的字面，它应报 `OutsideDomain`）。
- 由此 cas/0.5/F02/T03 结案，由 PLANNED 改为 COMPLETE / PASS（见“状态”）；[0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05f02-函数注册表) 中 2026-10-22 决定的说明改为这一规则，并保留原措辞。

## 超几何级数求值器的规格

D 线写出 CAS-NUM-001 版本 3，是 cas/0.5/F03/T02 在实现之前的规格任务（需求 NUM-R12–R17）。

### 内容

casxi-cas 提交 `3b54169`（合并分支中为 `310859f`）改动五个文件：

- 新规格模块 `Casxi.Spec.Hypergeometric`，141 个登记定理：精确与区间参数的项比、极点及其有界判定（DLMF 15.2.5 的截断约定）、方法区域、比值主控、起点与严格尾界、起点搜索与求和两段迭代、求和器的实例义务与衰减义务、校验次序、随包络返回的回显，以及提高上限；
- `Casxi.Spec.Enclosures` 纯增量新增 25 个定理（由 161 个增至 186 个）：任意符号项的对称比值界、求和的进展与提高上限、起点搜索、方法区域与分派、相消估计与方法回显；版本 2 的定义与定理一个不变；
- 求值器契约 `docs/conventions/numerical-evaluators.md` 新增“Hypergeometric series”一节，`docs/domains/cross-cutting/README.md` 的相消估计一句与契约对齐；
- `verification/targets.json` 按源码次序登记全部新定理。

本仓库提交 `cc0cf37` 把提案升为版本 3（需求行、差异表、审查与设计决定），并按负责人的决定改写计划行 cas/0.5/F03/T02–T04，注记保留原措辞。唯一的语义类变化在契约正文：损失位数估计由 $\log_2$ 的比值改为两个整数位数之差，结果含零时不给估计。

规格的构建与公理审计经 `cargo xtask formal run --target series-summation`（收据 `20261023T064040Z`）：`TARGET_VERIFIED`，14 个登记规格模块以警告即错误构建，审计 2594 个登记定理只出现标准公理，导入 `Casxi.Spec.Enclosures` 的 `series-summation` 通过，32 个变异全部被拒绝。`interval-arithmetic` 不导入规格模块，只在注释中引用 `Casxi.Spec.Enclosures`，不受影响。独立复核（`wf_cc687613-10`，见下文）的对象是提交之前的工作区。提交 `3b54169` 的 317 个形式输入与这份收据逐一相同（本记录写作时重算）；契约 `docs/conventions/numerical-evaluators.md` 与 `docs/domains/cross-cutting/README.md` 不是形式输入，这一比较不覆盖它们。

### 语义审查

审查分三步，结论是通过：

- 第一对审查（规格忠实性与 Lean 严谨性两种视角，报告 `wf_cc687613-02`、`-03`）以作者门控过的初稿为对象（未提交，收据 `20261023T002943Z`，Enclosures 180 个、Hypergeometric 73 个定理），两人都附修改意见接受。
  - 共同的应修项：契约与 NUM-R14 说迭代上限只在上限不够时出现，Lean 却只对起点搜索证明了这一点。Lean 严谨性视角的探针构造了不收缩的候选项，它们满足求和器的全部义务，却在每个上限下到达迭代上限；另一探针举出区域内起点超过 `maxSeriesBound` 的级数。
  - 其他应修项：求值器的各段没有组合成一条陈述；差异表把损失位数定义的改变记为文档；若干条件定理没有见证；两条需求行缺反例；极点检查先于捷径（与区域）没有 Lean 见证；提案说 `interval-arithmetic` 也导入 `Casxi.Spec.Enclosures`，不准确。
  - 细节项之一：“每点都有极点”的判定其实可以证明完备。
- 作者按意见修订时中断，留下未完成的修订（门运行之后又改了两个 Lean 文件）。第二对审查（`wf_cc687613-04`、`-05`）以这份工作区为对象，两人都判为拒绝。
  - 阻塞项：工作区不是被门控、被文档描述的那一版；修订版以警告即错误编译失败（7 处证明）；29 个定理没有登记；契约与提案仍描述旧版本；收据因此过期。
  - Lean 严谨性视角（`-05`）以七处局部修补使修订版以警告即错误编译通过，确认它的数学正确，并指出退回门控的版本同样不能接受；需求视角（`-04`）给出两种方案（恢复门控版本后按应修项修改，或完成修订版），两种都须另做一次规格审查。
  - 应修项：契约中一个闭式写错（ $z = 1/2$ 处的项值被当成了系数）；相消估计的误差解释说过了头；截断边界 $m = M$ 在起点搜索中会出现 $0/0$；回显与级数的项和求值器的结果没有联系；求和缺少衰减义务；没有提高上限的定理；不计费的模型没有列为未覆盖；没有区间参数的端到端见证；两条需求行的正例用了求值器拒绝的 $\mathit{bits} = 0$ 与不是二的幂的因子。
- 修订（`wf_cc687613-08`）按审查建议的方案二完成修订版，不退回旧版：
  - 修好证明，按源码次序登记全部定理；
  - 加入衰减义务 `HypDecay`；求值器返回包络与回显，回显的项界连到 `hypTerm`；
  - 加入提高上限的定理、截断之后的项取点零的规则与 `divisor_ne_zero`、区间参数的端到端见证；
  - 按最终源码重写契约与提案，差异表加上语义一行；
  - 重跑门（收据 `20261023T064040Z`）。
  - 拒绝两项：合并前的完整门与 `cargo xtask check` 留给叠放的顶端；起点搜索与求和保持分别计数（契约写明一个超几何级数至多加入约 $2n$ 项）。
- 独立复核（`wf_cc687613-10`）判为通过。
  - 复核的检查：重算收据的 317 个输入摘要，都与工作区一致；在副本中以警告即错误独立编译四个模块；对 327 个登记定理的公理审计只出现标准公理。
  - 逐项确认两对审查的阻塞项与应修项都已解决，拒绝的两项理由成立，修订没有引入新的语义问题。

复核留下 7 条细节意见，都不阻塞：

1. 计划注记与设计决定把死代码的决定记为也覆盖 T03–T05，复核认为这超出了转达给它的决定。负责人 2026-10-22 的决定确实覆盖 cas/0.5/F03/T02–T05，记录无误。
2. 契约中区间所含最大非正整数的式子缺少在零处的截断；Lean 的 `leastNat` 是对的。
3. 衰减义务应写成实例必须满足的义务，NUM-R16 的精化义务漏列搜索项、初始部分和与衰减义务。
4. 三个端到端见证的起点都是 $N = 0$。
5. 实例义务对每个起点量化，比需要的强。
6. `majorant_witness` 的注释多说了一句。
7. 计划行 T02 用同一个“未决”表示极点的未决状态与区域的未决。本仓库已在计划行改正，并在注记中写明。

第 1 条由负责人的决定解决；第 2、3 条在本仓库提案中的部分（NUM-R13 的式子改为 $-\max(0, \lceil -\sup b \rceil)$，NUM-R16 的精化义务补上搜索项、初始部分和与衰减义务）与第 7 条已在本仓库改正；契约中的第 2、3 条与第 4 至 6 条留给 casxi-cas 下次修改这些文件时处理。

### 未覆盖

- 求值器的实现：crate 内部模块 `src/numerical/hypergeometric.rs`，带死代码预期；以及测试、差分证据与实现审查。实现审查以本版本的规格为准。
- 规格的模型不计费：起点搜索与求和的计费、请求错误与钩子的失败不在模型中，“步不失败”只在这一模型中成立。
- 实例义务与各判定的精化属于 cas/0.5/V04/T03。
- 实现之前要加的资格用例：求和器实例的钩子经带 `?` 的下标循环辅助函数读取参数向量。
- 功能域文档第二批会迁移 `docs/conventions/numerical-evaluators.md`，新的一节随之迁移。

## 素域除法的机器字区域

E 线写出 CAS-FIELD-001 版本 3，处理第五批的 D3：版本 2 的 `Polynomials.PrimeDivRemImplements` 对一切操作数量化，而库以 `u32` 表示次数，也不检查除式的长度。

### 内容

casxi-cas 提交 `61fd8c9`（合并分支中为 `e63715c`）：

- `verification/Casxi/Spec/Polynomials.lean`：
  - 新定义 `PrimeDivWords`：被除式或除式超过 $2^{32}$ 个系数；`primeDivRemCheck` 对非零除数经 `SizeCheck.orAbove` 加入这一区域，与 `MvGcdWords` 的写法相同；
  - 区域内只陈述返回值的部分正确性：可以报告 `ResourceLimit`，返回的值仍须是商与余式；义务的输入域不缩小；
  - `primeDivRemCheck_not_rejects` 新增两个长度前提，`primeDivRemCheck_words` 证明这两个前提是必要的；
  - 新增四个登记定理：`primeDivRemCheck_words`、边界的必须返回见证 `primeDivRem_boundary_witness`、区域内的见证 `primeDivRem_words_witness`，以及证明守卫的结果满足义务的 `primeDivRemImplements_guarded_witness`。
- `Casxi.Spec.Polynomials` 由 188 个定理增至 192 个，13 个规格模块由 2428 个增至 2432 个。
- 系数域契约 `docs/conventions/coefficient-fields.md` 与功能文档 `docs/features/algebra/factorization.md` 写明区域及区域内仍容许的结果；契约的 Current deviations 新增一行。

本仓库提交 `fc72f56` 把提案升为版本 3：差异表把范围变更（成功义务减弱、新增前提）与含义随检查改变的名称逐项列出；计划行 cas/0.5/V02/T02 写明精化须连同守卫一起落地。

### 库在区域内的行为与守卫

作者在 `395baf2` 的临时导出上按陈述的上限运行库（在 $\mathbb F_7$ 上直接调用 `univariate::div_rem` 与 `univariate::remainder`），发现区域内的结果不止 `ResourceLimit`，所以只改规格不能使代码符合：

- $x \div x^{2^{32}}$ 在默认上限下 panic；
- 暂存单元上限调到 $2^{33}$ 时返回错误的值；
- $x^{2^{32} + 1}$ 对 $x$ 求余在每个所试预算下都用尽预算，反复做步骤直到计费失败。

各行的上限与工作量见提案的“库在机器字区域的行为”一表。

最小的守卫是在 `begin_division` 中、零除数检验之后、第一次预留之前，当被除式或除式的长度超过 $2^{32}$ 时不计费地报告 `ResourceLimit`。本版本不实现守卫：守卫由 cas/0.5/V02/T02 与 `PrimeDivRemImplements` 的精化一同落地，连同区域各例与边界 $1 \div x^{2^{32} - 1}$ 在陈述上限下的回归测试，以及删去守卫与两个方向上差一的三个守卫变异，并另作实现审查。

其余素域义务不需要区域：

- 求逆没有长度；
- 乘积、首一化、缩放、GCD 与求幂没有请求上下文的陈述；
- 整数约化按 `usize` 下标遍历。

公开运算在任何上限下都不以区域内的操作数调用素域除法（由代码推出），所以守卫不需要 API 变更的记录。

### 审查

- 首轮两种视角（`wf_cc687613-07` 需求视角、`-09` Lean 严谨性视角）都附修改意见接受，没有阻塞意见。
  - 需求视角在 `395baf2` 的临时导出上重现了库的各行；三条应修项：设计说明过时、差异表漏列需求一行、守卫的后续缺边界回归与差一变异。
  - Lean 严谨性视角由代码重新推出各行，另以五个探针核对：区域容许守卫的结果；区域内的错误值被排除；版本 2 的检查对 $1 \div x^{2^{32}}$ 不拒绝；反复做步骤不满足义务；被除式一侧的边界同样被强制。
  - 两人都按规范核对了范围变更：义务的输入域不缩小，新前提是必要的，区域与 `u32` 能表示的次数恰好一致。没有另设单独的范围复核。
- 修订：第一位修订者在报告之前因会话额度停下，所要求的修改已经做完（Lean 部分 10 月 23 日，提案与计划 10 月 24 日）。接手的修订者（`E-fix`）逐项核对后全部保留，改正两处措辞，提交 `61fd8c9` 与 `fc72f56`。
  - `univariate-arithmetic` 的单目标运行 `20261025T071629Z` 由前一位修订者启动，接手时仍在运行，结束时为 `TARGET_VERIFIED`（18 项义务，40 个变异全部被拒绝），输入就是提交的文件；`monomial-orders` 的 `20261023T082416Z` 也与提交的输入一致。
  - 更早的一次运行 `20261025T051718Z` 在第 29 个变异时被终止，没有收据。
- 修改复核（`E-recheck`，对象 `61fd8c9` 与 `fc72f56`）判为接受，没有阻塞意见。
  - 重现库的各行与守卫下的结果，两个方向上差一的守卫分别拒绝必须返回的边界、放过会 panic 的 $x \div x^{2^{32}}$；
  - 重算两份收据的全部 316 个输入摘要，都与当时的文件一致。
  - 首轮的 Lean 探针随其临时副本删除，不能重新编译：其中三项现在是登记的定理，由形式化运行覆盖；其余各项与一个差一守卫的检查由复核在 `E-recheck-evidence/ERecheckProbes.lean` 中重述，因重任务槽位一直被占用而没有编译。
  - 留下一条应修与六条细节意见，都只涉及本仓库的提案文字，已在本分支改正：首轮审查的证据来源；守卫下的测试数（不含临时探针的 36 与 80 个测试）；FLD-R08 一行的两个单元格；契约一行漏列的精化说明；反复做步骤一例的依据；其他素域义务中精化定理的范围；关于重新编译探针的说法。
  - 提案中 D3 的链接改为指向本记录的“负责人的决定”。

### 未覆盖

- 守卫没有实现，`PrimeDivRemImplements` 的精化在守卫落地之前不能成立。
- 两种情形只由代码推出、没有运行，因为每一轮要写入约 16 GiB，等于本机的全部内存：暂存单元上限高于 $2^{32}$ 时 $1 \div x^{2^{32}}$ 反复做步骤；被除式一侧恰有 $2^{32}$ 个系数时必须返回。
- 上限调高时，Berlekamp 分解在次数超过 $2^{31}$ 时预留 $d^2$ 个单元会因容量溢出而 panic。这是另一处偏差，规格对分解没有请求上下文的义务。
- 乘积与数乘对超过 $2^{32}$ 个系数的第一因子或被缩放的形式有同样的截断，只在暂存单元上限高于 $2^{32}$ 时到达；规格对它们没有请求上下文的陈述，以后的版本若给出陈述，应使用同样的区域，并在 `begin_product` 与 `begin_scale` 中加守卫（见提案的“其他素域义务与请求上下文关系”）。

## 计费定律与素域求逆的义务

B 线按 D1、D2 证明第一个请求上下文义务：提取出的素域求逆 `Field::inverse` 精化 `Fields.PrimeInverseImplements`。

### 设计

- 纯 Lean 模块 `Casxi.Proofs.ChargeLaws`（不导入生成代码）陈述计费的定律：
  - 每次返回的计费等于规格的 `Spec.Context.charge` 在这次计费读到的观测下的结果，并保持上下文的其余部分；
  - 成功的计费在任何不小于其后工作量的预算下以同样方式成功；
  - 读到的观测由参数 `readings` 给出，另有把规格的连续计费与代码的计费对应起来的引理。
- `context-budget` 对其提取出的 `Context::charge` 证明这些定律（`ContextChargeLaws.charge_laws`，预算一条为 `ContextChargeBudget.charge_budget`）。这是纯增量改动：新增义务 `charge-laws`，目标由 22 项义务、74 个定理、20 个变异增至 23 项、77 个、21 个，已有的定理与变异不变。
- `prime-field` 切断了计费，把定律作为前提 `Laws readings`，并以正向模拟证明 `inverse_implements`：代码返回时，结果与上下文是按文档次序的运行 `inverseRun` 在代码自己的计费读到的观测下的结果，所以它不会报告任何计费都没有报告的上下文失败。
  - 零操作数报 `FactorizationFailure` 且不计费；非零操作数在 $p - 2$ 的每个二进制位上计一个单位。
  - 目标由 4 项义务、14 个定理、4 个变异增至 5 项、27 个、9 个。新变异：零测试之前计费；循环之前计费；每步计两个单位；只在奇数位计费；不计费就报告取消。
- 前提登记在 `verification/targets.json` 的新字段 `premises`：
  - 前提重述的定理；
  - 被切断的函数；
  - 七个复制的定义；
  - 前提的参数 `readings`。
- 检查分三处：
  - `cargo xtask formal check` 比较复制的定义与前提文本；
  - 门对所跑目标所取或所提供的每个前提运行同一文本检查；两个目标同跑时（全门就是如此），另比较双方 Lean 展开后的项；任何不一致判为 `PROOF_FAILURE`，结果记入收据；
  - `cargo xtask formal impact` 把新前提与前提条目的任何改动报告为需要复核。
- 库测试 `inverses_charge_one_unit_per_exponent_bit_and_nothing_for_zero` 在见证陈述的上限上运行：
  - $\mathbb F_7$ 中 $3$ 的逆为 $5$，计 3 个单位，预算 2 时报 `ResourceLimit`；
  - $0$ 的逆在预算 0 与已取消的上下文中都报 `FactorizationFailure`，工作量 0；
  - 模数 $p = 4294967291$ 时每次求逆计 32 个单位。
- `docs/formal-verification.md` 新增“Refinement under the request context”一节，说明正向模拟、计费定律、两种检查各覆盖什么，以及审查清单。

### 审查与信任步骤的两次复核

- 实现阶段在工作流重启后由第二个代理接着第一个代理留下的未提交改动核对并补齐（报告 `wf_d8f9859a-01`、`-05`）。其中把预算定律拆到不导入 `ContextCharge` 的模块，使新变异 `charge-rejects-the-budget` 能单独打到它。
- 对抗审查（`wf_d8f9859a-07`）接受，信任步骤成立：前提恰是 `charge_laws` 的结论换成本目标的名字，七个副本逐字相同，两个目标生成的类型逐字节相同，前提比 `context-budget` 实际证明的还弱。三条应修项：
  1. 模拟中的观测是存在量词。审查者在 scratch 模块中证明，不计费、直接返回取消的代码也满足旧陈述。
  2. 复制的定义没有机械检查。
  3. 变异 `inverse-skips-charge` 只因未知常量被拒，不能说明陈述的强度。
- 修订（`B-fix`，提交 `3429504`、`67a4cd5`）：
  - 观测改为代码自己的计费在自己留下的上下文上读到的观测，新陈述蕴含旧陈述；新变异 `inverse-fabricates-cancellation` 正是审查的反例，在新陈述下被拒绝；
  - 加入 `premises` 字段与 `formal check` 的文本比较；
  - 换掉只因未知常量被拒的变异。
- 信任步骤的第一次独立复核（`B-recheck`，对象 `67a4cd5`）接受。
  - 复核者用 `pp.all` 打印双方的项，在名字对应之后逐字比较：前提的体与 `charge_laws` 的类型相同，七个副本与原定义相同。
  - 用 scratch 定理证明伪造的取消在新陈述下被排除。
  - 三条应修项都关于机械防护：门与 `cargo xtask check` 不运行前提检查；文本比较有盲点（只比到第一个空行、前提自己的参数不比、名字解析看不见）；副本清单可以缩小而不被发现。
- 修订（`B-fix-2`，提交 `5aa5982`）：第一位修订者因会话额度停在半途，接手者逐项核对后补齐。
  - 门运行前提检查，两目标同跑时比较展开项；
  - 声明整段比较，登记前提的参数；
  - 由陈述推出必需的副本集合，要求与登记的清单完全相等。
  - 两目标合跑 `20261026T000409Z`：文本与展开项都是 `SAME`，双方各 242 行。
- 信任步骤的第二次独立复核（`B-recheck-2`，对象 `5aa5982`）接受，没有应修项，判断不变。
  - 新守卫下 T1–T6 与 B1–B6 的缺陷都使检查失败；同一脚本在 `67a4cd5` 上重现了上轮的盲点。
  - 放入两处缺陷（副本 `kindOf` 的两个分支对调，以及一个带引号的同名 `ChargeLaws`）后两目标同跑（`20261026T010716Z`）：两个目标都照常构建、全部变异被拒绝，状态却是 `PROOF_FAILURE`，五条失败都来自前提检查。这说明有些前提偏离只有这两种检查能发现。

### 未覆盖

- `Polynomials.PrimeDivRemImplements`：要连同 E 线的守卫一起做，复用 `ChargeLaws` 的观测引理，并在 `premises` 中登记自己的前提与参数。
- 其余运算的请求上下文义务：扩展 GCD（要先改写 `finite::Field::subtract`）、映射、有理数与数域。
- 文本检查只是过近似：看不见经 `open`、双方共同导入的模块、生成代码或宏的名字解析。展开项检查只在两个目标同跑时运行，单目标运行记为 `NOT_COMPARED`。审查清单第 1 条要求全门或两目标合跑的收据中两种检查都是 `SAME`。
- 第二次复核的四条细节意见没有处理：
  - 文档对文本检查的说明比实现宽（带引号的名字、`class inductive`、属性行）；
  - `premises.rs` 的模块说明有一句过时；
  - 展开项检查对生成结构只按字段位置比较；
  - 打印展开项的 Lean 元程序自身没有回归样例。
- `formal impact` 现在对本分支报 `REVIEW_REQUIRED`（新前提），这是设计如此。

## 系数域接口的扩充提取

A 线按负责人决定 2 与 CAS-FIELD-001 版本 2 扩充 cas/0.5/V02/T01 的提取，都放在 `univariate-arithmetic` 目标内（两个生成目标不能导入同一 Lean 模块）。

### 改写与提取

- 新增 12 个提取根：`FieldElement` 的四则、`NumberField::element`、`FieldPolynomial` 的 `div_rem`、`gcd` 与 `from_rational_polynomial`、映射框架 `field::map`、`modular::reduce`，以及 `IntegerResidues`、`RationalCoefficients` 的映射实现。提取包含这些运算所做的存储与变量名检查（`polynomial_cost`、`storage_cost` 与输入复核），它们是版本 2 陈述的度量的对象。
- 十处不改变行为的改写，结果、错误（种类、位置、消息）、检查与计费的次序和工作量都不变：
  - 次数方法、`leading_coefficient` 与次数测试改用 `match`，不再调用闭包；
  - `check_input`、`FieldPolynomial::storage_cost` 与 `rebind` 的循环移入辅助函数；
  - `polynomial_cost` 改为循环调用新的一步 `add_polynomial_cost`；
  - `NumberField::reduce` 的第二个分支移入 `reduce_degree`；
  - `subtract_shifted` 用 `shifted_multiple` 构造倍式；
  - `small_residue` 改用 `to_u64` 与界检查；
  - `src/number.rs` 的 `preflight` 直接调用饱和加法，`binary` 用 `match` 完成除法。

  改写后有理数与数域运算内部的位数检查不再被切断。
- 迁移测试把每个改写的函数与 `395baf2` 的逐字副本对照：每个预算、调低的限额、取消与过期的截止。对照按值，也按 Debug 文本（这是修订时加的）；共享的对照工具服务全 crate 的 19 个迁移模块。见证测试按陈述的上限运行规格的必须返回见证（`fieldDivRem`、`fieldGcd`、`intResidues`、`ratCoefficients` 与 $\mathbb{Q}(\sqrt{2})$ 的各例）。新代码形状的 8 个资格用例记录失败与修正后的写法。
- 目标的登记：
  - 切断点由 25 个减为 9 个，各有理由：上下文的四个方法、`finite::Field::subtract`、`expression::valid_symbol`，以及三个代数数函数；
  - 新增 77 个无约束外部项（另去掉 3 个）与 15 个字符串长度的受信公理模式；
  - 新增 6 项义务：`rational-checks`、`rational-arithmetic`、`rational-primitives`、`number-field-elements`、`number-field-polynomials`、`coefficient-maps`；
  - 定理由 186 个增至 280 个，变异由 40 个增至 62 个；
  - `proves` 新增 17 个新函数与非遗留函数；被陈述的遗留函数都留在 `unclosed`，`verification/legacy.json` 未动。
- 定理是结构性的：每个函数写成依次列出其调用的一个等式，每个循环每个分支一个定理。有理数的检查原语写成其算术分支的 Lean 镜像加上对恰为该值的位数检查。
- 基准：`395baf2` 与候选在同一主机上各交替跑五次。退休指令数的中位数变化在 −1.01% 与 +0.04% 之间，答案与工作量相同。这只是整进程计数，不据此宣称加速。

### 对抗审查

`A-review` 不接受，没有阻塞项，三条应修项：

1. `binary_validates` 与 `coefficient_product_validates` 中被检查的值是存在量词，与函数算出的值无关，比义务的文字弱。
2. 迁移测试只按 `PartialEq` 比较，返回非规范有理数的改写也能通过。审查者的行为变异中有一个因此存活。
3. 切断 `RealAlgebraic::rational` 的理由不成立：它只是一个取值函数，试验提取可以翻译。

其余五条细节项包括：`shifted_multiple` 的措辞；受信公理的理由没有写明共享；外部声明文件末尾多一个空行；所引资格用例不对；热点改写没有性能证据。审查者另加 11 个形式化变异（10 个在所列定理中被拒绝，1 个按设计被接受）与 11 个行为变异（9 个被检出）。

### 可信边界的独立审查

`formal impact` 对新增的 77 个外部项与 15 个受信模式报 `REVIEW_REQUIRED`，因此另做了一次可信边界审查，两种视角加一次交叉核对：

- 视角一（`A-tb-statements`，从目标的陈述出发）接受，两条应修都是措辞。
  - 77 项都与目标声称的内容相容：它们只在前提中命名一次调用的结果，或只出现在无条件等式的右边，或不出现在任何陈述中；
  - 受信公理只陈述字面量长度的界；
  - 但 Lean 对同一字面量共享一份证明，理由中“只服务本函数的字面量”的说法偏窄。
- 视角二（`A-tb-externals`，从生成的外部声明与公理审计出发）接受，一条应修是措辞，一条细节项。
  - 每个外部项都是库的条目，值域为 `Result` 或 `Type`，可以同时满足；
  - 安装的外部声明与模板只差已审查的两个向量模型；
  - `used_by` 恰好是 49 个定理；
  - 细节项：6 个新的本地切断点 `formal impact` 不计数。
  - 这一视角的 Lean 检查在 `verify-field-ops` 编辑器 .olean 的写时复制副本上运行，与门的审计逐个定理一致；自己的独立重建先排队等重任务槽位，随后系统盘写满而中止，也没能清理自己的工作树（见“事故”）。
- 交叉核对（`A-tb-cross`）修改后接受，没有阻塞项。
  - 以 Lean 4.31 的源码与对生成代码的 Lean 检查确认：每次使用字面量都生成一个公理（45 个公理、23 个不同的字面量），依赖只按不同的字面量计；恰有 7 个定理依赖它们不到达的函数的公理。
  - 驳回或更正了五处说法：视角一三处、视角二一处，以及对抗审查（`A-review`）细节项中“a”的使用者名单。
  - 要求重写三条受信理由、目标说明中受信公理一句与契约中一句，重跑门，并由独立代理复核新措辞。

### 修订与核查

- 前两位修订者先后在报告之前停下，内容修改都已做完；第二位在最后一次修改输入后跑了门（`20261025T110721Z`：`TARGET_VERIFIED`，资格回归 QUALIFIED，280 个定理审计通过，62 个变异全部被拒绝）。第三位修订者（`A-fix`）逐项核对后保留全部修改，没有改内容，重跑其余检查、测量基准并提交 `09fa8c4`。
- 修订的内容：
  - 有理数原语改为等式 `binary_eq`、`coefficient_product_eq` 与 `accumulate_eq`，取代较弱的两条；审查中按设计被接受的符号变异现在被拒绝；
  - 迁移对照加上 Debug 文本；
  - `RealAlgebraic::rational` 不再切断，与 `RealRoot::rational` 一起登记为 `unclosed` 的遗留函数，新增 `real_algebraic_rational_eq`；
  - 按交叉核对重写受信理由与说明；
  - 补上四个由内核检查的字面量长度定理；
  - 去掉外部声明文件末尾的空行。
- 核查（`A-verify`，对象 `09fa8c4`）接受，只剩一条细节意见：三个代数数切断点的理由合起来正确，但没有逐个函数写明阻挡它的条目。
  - 改编审查者的探针，证明被检查的值就是函数算出的值；
  - 另写 4 个表示变异，有 Debug 对照时都被检出、没有时都存活；
  - 试验提取确认上下文之外的五个切断点（三个代数数函数、`valid_symbol` 与 `finite::Field::subtract`）都是必要的，所列诊断属实，登记的 9 个切断点下的提取与门生成的代码逐字节相同；
  - 以 Lean 检查确认受信理由的每个使用者；
  - 自加 6 个形式化变异（运行 `20261026T004842Z`），都只在预期的定理中被拒绝；
  - 接受可信边界的放宽：77 个外部项与 15 个模式，以及 `formal impact` 不计数的 5 个新本地切断点。

### 未覆盖

- 计划行要求的多元环有序除法与首一 GCD（`MultiPolynomial::divide`、`gcd`）尚未提取。
- 定理只陈述调用次序与外部调用返回的值，不陈述数学正确性；对 `Fields.Implements` 与各检查的精化属于 cas/0.5/V02/T02。
- 被陈述的遗留函数仍为 `unclosed`：数域元素运算、`NumberField::element`、`reduce`、`inverse`、`rational`，`FieldPolynomial` 的带余除法、GCD 与 `from_rational_polynomial`，`rebind`、`preflight`、`binary`、`accumulate`、`coefficient_product`、`small_residue`、`modular::reduce`、`RealAlgebraic::rational`、`RealRoot::rational`，以及有理数多项式的算术。
- 定理对被切断函数的任何行为都成立：`valid_symbol`，以及代数数的 `mathematically_equals`、`ComplexAlgebraic::storage_cost` 与 `RealAlgebraic::from_rational`（三个代数数函数属于 cas/0.5/V02/T05）。
- `formal impact` 不报告新的本地切断点；改动 `xtask` 是每个目标的门输入，留给单独的改动。

## 多参数调用节点

C 线完成 cas/0.5/F02/T03 的实现。次数判定按次数值的类别处理，负责人 2026-10-26 确认了这一规则（见“负责人的决定”）。

### 实现

- 第一个提交（`d9725da`，合并分支中为 `fdd884e`）不改变行为：
  - 构造器（`Builder`）之外的调用点都经 `Kind::call()` 与 `Kind::root_degree()` 读取调用，单参数调用经 `Builder::unary_node` 与 `Builder::unary` 构造，以注册表标识为键；
  - 新的冻结表 `tests/data/symbolic/root_calls.tsv` 在 `395baf2` 上写出 1782 次请求的结果与工作量。
  - 审查者在 `395baf2` 与 `d9725da` 上各跑 9360 次请求，结果与工作量逐字节相同。
- 第二个提交（`2b30f61`，合并分支中为 `c63199a`）：
  - 调用节点为 `Kind::Call(FunctionId, Vec<Term>)`，按记录的元数与参数角色每个位置一个参数；`Function` 枚举删除，迁移对照经测试专用的 `heads.rs` 使用原来的调用头。
  - `rootn` 的次数是普通参数，按表达式解析，随表达式规范化；规范化的调用以不超过 `max_exponent` 的整数字面量保存，次数 2 仍是 `sqrt`，次数 1 是操作数本身。
  - 次数字面量在构造节点时检查，其他次数在解析之后检查：规范化为数的次数按字面量检查；不是数的次数，其值的类别排除每个正整数时报 `OutsideDomain`，否则报 `UnsupportedSymbolic`。
  - `sqrt` 的次数 2 在构造节点与接收存储的值时对 `max_exponent` 检查。
  - 读取次数的各处对非字面量的次数都不 panic。

### 公开行为的变化与 ADR-0010 的例外

按负责人决定 3，这些变化接受为 [ADR-0010](../../../../docs/decisions/0010-cas-foundations-and-formal-verification.md) “既有行为除接口清理声明的破坏性变化外保持不变”的例外，逐项写入 casxi-cas `docs/api-changes.md` 的“Root degrees as call arguments”一节，各有前后对照：

- 错误种类：负数、非整数与过大的次数，原来是带位置的 `Syntax` 错误，现在分别是不带位置的 `OutsideDomain` 或 `ResourceLimit`； $\pi$、 $i$ 与类别排除正整数的符号报 `OutsideDomain`，其余符号次数报 `UnsupportedSymbolic`。
- 新接受的输入：`rootn(x,2.0)` 给出 `sqrt(x)`，算出的次数（如 `rootn(x,1+2)`）规范化为字面量，会话中绑定的次数名被解析。
- 报错次序：字面量次数仍在解析时检查，其他次数在解析之后检查，所以 `rootn(x,-1)+foo(y)` 现在报未知函数。
- 存储与限额：
  - 次数是一个节点，`rootn(x,3)` 需要 5 个节点与 40 字节（原为 4 与 29）；
  - 次数字面量受 `max_integer_bits` 约束，解析时与接收存储的值时都是；
  - 次数位置不是表达式时的语法消息改变；
  - 被搁置的形式保留原样的次数。
- 工作量：解析 `rootn(x,3)` 计 57 个单位（原为 47），`rootn(x,2)` 计 50（原为 47）；不含 `rootn` 的请求工作量不变。冻结表中只有所列 9 个来源的结果改变。

### 审查

- 实现阶段在工作流重启后由第二个代理接着第一个代理的改动完成，自己只改了文档与测试（报告 `wf_d8f9859a-02`、`-03`）。
- 独立审查（`wf_d8f9859a-04`）不接受。
  - 阻塞项：`sqrt` 的隐含次数 2 不再在构造节点与接收值时对 `max_exponent` 检查，不含 `rootn` 的输入因此改变了结果。
  - 三条应修项是 `docs/api-changes.md` 漏列的变化：`max_integer_bits` 适用于次数字面量；空次数位置的消息；被搁置的形式接受无效的次数。
  - 另一条应修项：第一个提交把遗留函数 `Builder::raw_call` 移入测试，要转告遗留清单的维护者（这个键后来按负责人 2026-10-26 的授权由本批删去，见“匹配器的适配与 rewrite-matcher 的范围变更”）。
  - 审查者的 9 个 Rust 变异中 8 个被检出。
- 修订（`wf_d8f9859a-06`）新增 `check_degree` 修复阻塞项，补齐文档与测试；拒绝两项：不在解析时规范化闭合的次数（会进一步改变报错次序与计费），保留 `RootComposition` 的防御性回退。
- 复核（`C-recheck`）接受。
  - 阻塞项已解决：8640 次公开请求覆盖五个 `max_exponent` 取值，与 `395baf2` 相比结果没有差别，工作量只在 `rootn` 的来源上不同。
  - 两条应修项：接收存储的 `rootn` 调用时受 `max_integer_bits` 约束这一变化未列出；其他组件的文档仍描述原来的调用头布局。
  - 17 个 Rust 变异中 15 个被检出，存活的 2 个都在不可达的代码上。
- 修订（`C-fix`，第一位修订者停在半途）：提交 `2b30f61`。
  - 补上接收时的规则；
  - 按最小改动改正重写组件中已经不成立的句子：`docs/domains/cross-cutting/rewriting/` 的契约、规格、证明与需求文档，`verification/Casxi/Spec/Rewriting.lean` 的三处文档注释，资格 crate 的两处注释；
  - 补上一个单元测试，并去掉 `integration.rs` 中最后一处会 panic 的读取。
- 核查（`C-verify`，对象 `2b30f61`）接受，四条细节意见。
  - 38 个输入、8 种作用域的探针重现 `docs/api-changes.md` 表中的每一行；
  - `Rewriting.lean` 去掉注释后与 `395baf2` 相同；
  - 自己的运行 `20261026T004353Z` 与修订者的 `20261025T225312Z` 输入摘要相同。

### function-registry 目标改写的范围审查

身份部分由调用头改为根的记录。`formal impact` 报告六项范围变更：删去的四个定理 `id_root`、`head_id`、`head_root` 与 `sqrt_head`，以及不再被证明的 `Function::id` 与 `Function::head`。改写的全部内容是：

- 义务 `heads` 改为 `roots`；
- 定理 `id_root`、`head_id`、`head_root`、`sqrt_head` 由 `root_record_spec`、`root_record_arity` 与 `root_record_semantics` 取代；
- `Function::id` 与 `Function::head` 不再存在，离开 `proves`，`registry::root_record` 加入；
- 变异 `root-id`、`sqrt-head`、`rootn-head-degree` 由 `root-record-degree` 与 `root-record-otherwise` 取代；
- 目标由 48 个定理、33 个变异变为 47 个与 32 个。

独立审查与复核两次判断这一范围变更可以接受，核查确认复核接受之后 `FunctionRegistry.lean`、`Items.lean` 与 `targets.json` 没有再改：

- `root_record_spec` 一对一取代 `id_root`；
- 节点现在保存注册表标识，`head_id` 的身份部分由构造保证；
- `sqrt_head` 的内容由 `root_record_spec` 在次数 2 处与 `root_record_semantics`（经规格的 `sqrt_eq_rootn`）给出，与规格语义的联系更强；
- 真正失去的是 `head_root`，即次数被带进节点。它现在依赖未提取的 `call_node` 与 `root_call`，由测试检查而不再证明；义务说明、`FunctionRegistry.lean` 的模块注释与 `function-registry.md` 如实写明这一点，审查者在这条路径上的 Rust 变异全部被检出；
- 两个新变异都使三条新定理的陈述为假，而不只是使证明断掉；
- 没有新的外部项、受信公理或模型；`RECORDS`、`ITEMS` 与 `Casxi.Spec.Functions` 不变，条目表的事实全部重新通过。

### 未覆盖

- 作用域判定为正整数的符号次数报 `UnsupportedSymbolic`：调用节点只保存字面量次数，这样的次数不受支持。这是负责人 2026-10-26 确认的按类别的规则给出的结果；核查补充的两个 `rootn(x, y + 1)` 的例子（ $y$ 假设为零或为负数）同样报 `UnsupportedSymbolic`，见“负责人的决定”。
- 资格 crate 的 `shared_term` 用例仍按原来的调用头建模；`Kind::Call(FunctionId, Vec<Term>)` 的用例由首个提取 `Term` 的任务补上。
- 核查的其余细节意见：
  - `docs/conventions/documentation.md` 中“等待其他工作”的例子指向已完成的工作；
  - 三处“与规范化给出的错误相同”只对错误种类成立。

## 匹配器的适配与 rewrite-matcher 的范围变更

casxi-cas PR #57（`main@35b91a5`）合入了语法匹配器（cas/0.5/F04/T01 与 cas/0.5/V05/T01）。这个匹配器按原来的调用头读取调用：调用头带着根的次数，调用只有一个参数。C 线的两个提交（叠放到 `main@6537519` 的版本 `49b2ac5`、`6e1b96f`，补丁与原提交相同）变基到 `main@35b91a5` 时，侦查（`C-rebase-scout`）在工作树 `call-args-rebase-scout` 中解决冲突：

- `49b2ac5` 变为 `daf0a1c`：`src/symbolic/functions.rs` 中 main 新加的 `FormalBindings` 与本线的访问器在同一处，两者都保留；
- `6e1b96f` 变为 `1721d7e`：重写组件契约的“尚未实现”一表中，main 删去一行、本线删去另一行，两行都删去；功能文档的测试清单保留双方；功能索引留待重新生成。

不改匹配器时，`1721d7e` 在库中有 6 处编译错误，`rewrite-matcher` 的登记也不能通过 `formal check`（`Function::id` 不再是生产函数）。

### 适配

提交 `9d5c689`（合并分支中为 `65813f0`）的改动：

- 匹配器按 `Kind::Call(FunctionId, Vec<Term>)` 读取调用：
  - 调用模式要求注册表标识相同且恰有一个参数；
  - 新的模式节点 `PatternNode::Root` 只匹配有两个参数、第二个参数是等于模式次数的数的 `rootn` 调用；
  - 结构相等要求标识相同、参数个数相同；调用的子节点是它的全部参数，所以次数是一对被比较的子节点；
  - `same_head` 只比较 11 个注册表标识，`sqrt` 与 `rootn` 不同。
- `RewriteMatcher.lean`：删去 `same_head_root`，改写七个定理，新增 `match_goal_root`、`match_goal_root_degree`、`match_goal_root_head` 与 `match_goal_root_other`。四个新定理覆盖根模式分支的每一种情形。目标增至 80 个定理（`matcher-steps` 76 个，`matcher-charges` 4 个）。
- 登记：
  - `unclosed` 去掉 `Function::id`；
  - 变异 `root-degree-ignored` 改为删去根分支中对次数的比较（搜索一侧），新增 `call-arguments-not-walked`（调用只当作一个子节点，结构相等一侧），两者合起来覆盖原变异的两半，共 8 个变异；
  - 义务 `matcher-steps` 的说明随之改写；
  - 无约束项、模型、切断点与 `proves` 不变。
- `models.json` 中 `Arc` 模型的 `used_by` 加入四个根定理。修订者以 Lean 元程序按常量可达重新计算：80 个登记定理中 76 个到达 `Arc` 模型（原为 72 个）。不到达的是 `same_head_iff`、`same_rational_eq`、`same_symbol_eq` 与 `agreement_eq`。结果与登记一致。
- 行为在 crate 内部（没有库外调用者，不需要 `docs/api-changes.md` 的条目）：
  - 搜索的匹配、步数与失败位置不变；
  - 结构相等比较两个首部相同的 `rootn` 调用时多计一个单位（相等时 3 个而不是 2 个，次数不同时 2 个而不是 1 个），`sqrt` 与首部不同的调用不变；
  - 单独调用 `check_degrees` 时，没有次数的 `call(Rootn, x)` 不再报 `OutsideDomain`；`Pattern::new` 仍在构造检查 1 中以 `Syntax` 拒绝它。
- 次数现在经有理数的比较判定，与字面量指数相同，而不再是提取出的 `u32` 等式。这个比较本来就是无约束项，所以这是已有可信项的新用法，不是新的可信项。

`formal impact` 对 `rewrite-matcher` 只报一项范围变更：删去 `same_head_root`。

### 审查

- 范围审查（`C-matcher-scope`）判定这一范围变更可以接受：
  - `same_head_root` 由 `same_head_iff` 推出，没有自己的内容；它的内容现在由结构相等一侧的 `same_node_call`、`children_call`、`child_call` 与 `same_node_number`，以及搜索一侧的 `match_goal_root` 与 `match_goal_root_degree` 给出；
  - 改写的定理都不弱于原来的；
  - 可信边界不变；
  - 一条应修项（证明路径的变异表缺新变异一行）与五条细节意见。
- 对抗审查（`C-matcher-review`）接受：
  - 在 `main@35b91a5` 与适配后的树上对照探针，确认匹配器在布局允许处保持文档描述的行为；所有差别都由布局强制、在 crate 内部，并已写入重写组件的契约与证明路径；
  - 审查者加上自己的变异后独立运行，14 个变异全部被拒绝；
  - 三条应修项：模式测试没有经 rustfmt 格式化，会使 `cargo xtask check` 的第一步失败；证明路径的变异表缺一行；`sqrt` 模式次数上限的新分支没有测试；
  - 另有六条细节意见。
- 修订（`C-finish`，第一位修订者停在半途）：
  - 两次审查的应修项都已处理；加上测试 `check_charges` 与 `argument_counts`，修订者的 19 个 Rust 变异全部被检出；重新计算上面的 `used_by`；
  - 在分支 `refactor/call-arguments-main` 上提交 `9d5c689`；
  - `2dd5684`（合并分支中为 `23ff990`）：`Builder::call(Rootn, [u, Number(2)])` 经 `root_call` 构造为 `sqrt(u)`，与 `call_node` 一致；没有库调用者传入新的次数 2，所以规范形与公开接口不变；
  - `8bc18f4`（合并分支中为 `a6380ed`）：`Builder::raw_call` 自 `daf0a1c` 起只是测试专用的 `calculus/migration.rs` 的辅助函数，删去它在 `verification/legacy.json` 中的键（负责人 2026-10-26 授权的列出项）。
- 最终审查以 `8bc18f4` 为对象，两路都接受，只有细节意见：
  - 代码与测试一路（`C-final-review-code`）对照布局与契约核对匹配器与构造器的修正，确认每个新分支都有测试；
  - 证明、登记与文档一路（`C-final-review-proof`）逐个核对生成代码的分支与新定理，确认每个变异都由它所列的定理拒绝，证明路径与登记一致。
- 单目标运行：
  - `rewrite-matcher` 的 `20261026T114432Z` 为 `TARGET_VERIFIED`，80 个定理审计通过，8 个变异全部被拒绝。之后的改动只有 `builder.rs`（没有目标到达）、测试代码、`matcher.rs` 模块注释的重排与 `legacy.json`。
  - `function-registry` 的 `20261026T084352Z` 为 `TARGET_VERIFIED`，32 个变异全部被拒绝。它的输入是变基后的 `1721d7e` 加上侦查最初的最小匹配器改动（未提交，只改 `matcher.rs`、`pattern.rs`、两者的测试与 `targets.json` 的登记键），收据的 334 个输入中只有这 5 个文件与 `1721d7e` 不同。
  - 侦查在适配完成之前的两次 `rewrite-matcher` 运行（`20261026T082850Z`、`20261026T094716Z`）为 `PROOF_FAILURE`。
- 重写组件的负责会话（F04–F06）说明匹配器与 `rewrite-matcher` 可以由本批修改，它在那里没有未合并的工作。它要求核对两项：
  - 证明路径中 `rewrite-matcher` 一行逐个列出的 38 个无约束项，以及 `Function` 删除之后契约与需求文档的措辞；
  - 按常量可达重新计算 `used_by`。

  修订确认前者已经一致；后者见上。

### 未覆盖

- 只有叠放的顶端经过检查：`1721d7e`（合并分支中为 `c63199a`）单独不能编译，它的功能索引也比重新生成的多计一个定理。
- 根模式的次数存了两份：`numbers` 中的有理数与 `check_degree` 读取的 `u32`。两者相等是 `PatternBuilder::root` 的不变式，只由模式测试检查。
- 新的参数个数检查（调用分支与 `same_node` 中）由定理与 Rust 测试保护，没有登记对应的形式化变异。
- `Builder::call_node` 把带字面量次数的 `rootn` 调用经 `root_call` 截到记录的元数，多余的参数被丢弃而不报错。解析器先检查元数，只有 crate 内部的调用者能传入这样的参数列表。

## 遗留函数改列为已证明

本批按负责人 2026-10-26 的决定修改遗留清单。这是 cas/0.5/V04/T02 的前置部分：状态页原来把“把区间方法移出遗留清单”列为该任务所需的一项。侦查与核查以 `main@35b91a5` 上的 `c75cd3e` 为参照树，实现与审查的提交都建在它之上。

### 侦查与核查

- 区间方法（`L-scout-interval`）：`interval-arithmetic` 的 `unclosed` 中有 `src/numerical/interval.rs` 的 46 个遗留键与 `src/numerical.rs#round`。其中 40 个 `RealBall` 与 `ComplexBall` 方法可以移动：
  - 37 个各由其生成定义的一个无条件等式覆盖，等式依次列出函数体的每次调用与每个分支，每个 `?` 写成 `tryError` 或 `tryCheck`（`from_bounds` 另有 `from_bounds_reversed`）；
  - `RealBall::reciprocal`、`RealBall::pow` 与 `ComplexBall::pow` 由分情形的定理覆盖，前提穷尽存储检查的结果、`contains_zero`、`is_singleton` 与 `is_real` 的真假，以及互补的上限条件；
  - 其余前提只固定不是 Rust 分支的结果：字面量的 `String::from`、被切断的 `Context::limits` 与已证明的 `magnitude`。已在 `proves` 中的 `real_power` 与 `complex_power` 用的是同样的约定。
- 序与比较（`L-scout-orders-compare`）：这一组没有可以移动的函数，原因见下文“未移出的项”。
- 过时的键与停止规则（`L-scout-stale-gate`）：
  - `src/numerical/elementary.rs#small` 的摘要与基线 `cb073fe` 中 `elementary.rs` 的停止规则相同，这个函数后来随求和器移到 `src/numerical/summer.rs`；
  - `summer.rs#small` 不在遗留清单中，`formal check` 把它列为未验证；
  - `series-summation` 的义务 `stop-rule` 中登记的定理覆盖它的每个分支：`power_two` 失败（`small_threshold_fails`）、`compare` 失败（`small_compare_fails`）与三种比较结果（`small_compares`）；唯一的附加前提由 `threshold_exponent` 证明恒成立。
- 陈述视角（`L-verify-interval-statements`、`L-verify-stale-gate-statements`）与分支视角（`L-verify-interval-branches`、`L-verify-stale-gate-branches`）的核查都没能反驳这 41 个候选。

### 改动

提交 `73cb4c4`（`verify/legacy-proves`）：

- 40 个 `RealBall` 与 `ComplexBall` 方法由 `interval-arithmetic` 的 `unclosed` 移入 `proves`，并删去它们在 `verification/legacy.json` 中的键；
- `summer.rs#small` 由 `series-summation` 的 `unclosed` 移入 `proves`；它不在遗留清单中，所以直接列入 `proves`，不先加入清单；
- 删去过时的键 `elementary.rs#small`；
- 定理、义务、变异、受信公理的名称、提取根、切断点与模型都不变。只改了三个受信公理（`from_bounds`、`RealBall::reciprocal`、`RealBall::pow`）的理由文字、两个目标的说明、两个证明模块的注释，以及把这些函数称为遗留或未闭合的文档；
- `series-summation` 切断的 `RealBall` 方法仍在它的 `unclosed` 中，与 `Context::charge` 在其他目标中的处理相同。

以 `c75cd3e` 为基，`formal check` 的已证明函数由 191 个增至 232 个，遗留函数由 2494 个减为 2454 个，没有证明的新函数由 210 个减为 209 个。`formal impact --base c75cd3e` 为 `NO_SCOPE_REDUCTION`，只列出两个证明模块的注释改动。

`Builder::raw_call` 的键在调用节点线中删去（见上节）。拣选到 `main@e4449b6` 之后，`legacy.json` 恰是 main 的版本少 42 个键：40 个区间方法、`elementary.rs#small` 与 `Builder::raw_call`，没有增加或改动的键。

### 审查

- 第一次独立审查（`L-review`，对象 `73cb4c4`）接受：
  - 自行对照源码与定理核对分支覆盖；
  - `legacy.json` 只少 41 个键，没有增加的键，也没有改动的摘要；
  - 未授权与未覆盖的项都没有动；
  - 两条应修项：功能文档 `elementary-enclosures.md` 中一句仍说区间代码的写法“限制其证明”；这棵树还没有门运行。另有三条细节意见。
- 修订（`L-fix`）改写这句话与细节意见所指的措辞，提交改为 `5fd577d`。门运行不在该工作流之内，留给叠放顶端的完整检查。
- 第二次独立审查（`L-review-2`，对象 `5fd577d`）接受。它逐个函数重做覆盖核对，确认没有移出的函数理由成立；只剩门运行与一行过长的提交说明。`fe8ef85` 只把这一行重新折行，树与 `5fd577d` 相同。

现在 `interval-arithmetic` 的 `proves` 有 45 个函数（40 个为本批移入），31 个变异；`series-summation` 的 `proves` 有 22 个函数，32 个变异。很多移入的方法没有专门的变异，准则不要求变异。`from_bounds`、`RealBall::reciprocal` 与 `RealBall::pow` 的定理依赖已登记的字面量 `decide +native` 公理（`ComplexBall::pow` 复用 `pow` 的字面量证明），没有增加公理；先例是 `prime-field` 的 `Field::inverse`。

### 未移出的项

按“登记的定理覆盖每个分支”的准则，授权范围内的以下函数没有移出：

- `Monomial::cmp`（`monomial-orders`）：`cmp_eq` 以块和不溢出 `u64` 为前提。以下两种情形没有登记的定理陈述：块序下长度相同而块和溢出时 `compare_blocks` 失败、`cmp` 随之失败；一方为块序、另一方的序不同、长度相同且块和溢出时返回序的比较。
- `Monomial::partial_cmp`：`partial_cmp_eq` 要求长度不超过 $2^{32}$。
- `src/numerical.rs#compare`：`interval-arithmetic` 与 `series-summation` 都翻译它，但没有登记的定理以它为对象，它的计费、位数检查与回退分支都没有陈述。
- `src/numerical.rs#round`：定理以 `precision_bits`、`validate` 与 `floor_log2` 成功为前提，除法、余数检验、最近偶舍入的判断、进位与结果的构造都没有陈述。
- 五个访问器 `RealBall::lower`、`upper`、`bits` 与 `ComplexBall::real`、`imaginary`：没有定理陈述它们。
- `RealBall::from_f64` 与 `RealBall`、`ComplexBall` 的两个 `Display::fmt`：属于授权的区间方法，但没有目标提取它们，没有定理陈述它们。

不在授权范围内而留下的有：`extrema`（没有定理陈述它，它也不是区间方法）；`src/numerical.rs#round_rational`（见“待决定事项”）。

### 未覆盖

- 定理是结构性的：没有定理说区间包含运算的精确值，也没有说 `round` 正确舍入。包含性与舍入契约仍属于 cas/0.5/V04/T02。
- 这两个目标的登记改变后，此前的收据都已过期。改动由合并分支顶端 `284edf4` 的完整检查覆盖，两个目标都通过，见“结果”。
- `verification/legacy.json` 的说明（只有登记的目标证明一个函数时，条目才离开清单）与 `xtask/src/formal/legacy.rs` 的注释没有提到删除不再是生产函数的过时键。这不在授权之内，没有改。
- `src/algebra/factorization/finite_storage_tests.rs` 经 `#[path]` 引入，被当作生产代码，它的 6 个测试函数的键在遗留清单中。这是早已存在的情况。

## 合入路径

### 原计划：叠放到 6537519

五条线按 D、E、B、A、C 叠放到 `main@6537519`，顶端分支为 `refactor/call-arguments`，提交依次是 `93862f5`、`7577214`、`e89e579`、`6bceb58`、`366e64b`、`2ec03dc`、`49b2ac5`、`6e1b96f`。这些提交只在这条旧分支上，没有合并；本记录引用它们只为说明这一阶段的叠放、检查与之后的变基。

- 叠放时只有 A 线的提交与原提交不同：`2ec03dc` 在 `docs/conventions/coefficient-fields.md`、`docs/features/README.md` 与 `docs/formal-verification.md` 中并入了 B 线在同处的改动，代码、证明与 `targets.json` 的改动与 `09fa8c4` 相同；其余各提交的补丁与原提交相同。
- 顶端 `6e1b96f` 的完整检查（`20261026T015337Z`）九步通过，证明门 `20261026T021049Z` 为 `REQUIRED_TARGETS_VERIFIED`：9 个目标，228 个变异全部被拒绝，前提的文本与展开项比较都是 `SAME`。
- 检查期间 casxi-cas PR #57 合并（`main@35b91a5`，2026-10-26 07:23 UTC），所以这一叠放要变基，这次检查不能作为合并依据。

### 变基到 35b91a5

- D、E、B、A 四条线依次变基到 `main@35b91a5`，提交为 `3e2d491`、`4ce006e`、`2cb65c6`、`d325f11`、`99e9af0`、`c75cd3e`。它们与 `6537519` 上的六个提交补丁逐个相同（range-diff 全为 `=`），各线的分支随之指向这些提交。
- `c75cd3e` 上的完整检查（`20261026T081253Z`）九步通过，证明门 `20261026T082839Z` 为 `REQUIRED_TARGETS_VERIFIED`：10 个目标，236 个变异全部被拒绝，前提比较都是 `SAME`。这次检查只用于提前发现问题：检查期间 casxi-cas PR #58 合并（`main@e4449b6`）。
- 遗留清单的提交写在 `c75cd3e` 之上（见“遗留函数改列为已证明”）。
- C 线的两个提交另行变基到 `main@35b91a5`，再加上匹配器的适配等三个提交：`daf0a1c`、`1721d7e`、`9d5c689`、`2dd5684`、`8bc18f4`（分支 `refactor/call-arguments-main`，见“匹配器的适配与 rewrite-matcher 的范围变更”）。

### 拣选到 e4449b6

本节的提交号都是 `main@e4449b6` 上的版本，是这一阶段的审查对象。

- `R-rebase` 把七个提交 `3e2d491` 至 `fe8ef85` 按次序拣选到 `main@e4449b6` 上的新分支 `verify/foundation-six`（工作树 `foundation-six`），保留原提交说明与作者：
  - 只有 `c75cd3e` 有文本冲突，在 `docs/formal-verification.md`、`verification/qualification/cases.json` 与 `verification/qualification/src/lib.rs` 中，都保留双方的改动；
  - `targets.json` 与 `models.json` 自动合并，结果与按条目的三方合并工具的输出逐条相同；`docs/features/README.md` 以 `cargo xtask docs index` 重新生成，结果相同；
  - main 没有改动 `xtask/`，前提检查的两个提交不需要适配；前提检查在 main 新增的两个集合值目标上也通过；
  - `formal impact --base e4449b6` 列出 93 项，与原线相对 `35b91a5` 的结果逐字节相同，都已审查。
- 独立核查（`R-rebase-review`，对象为拣选后的 `90e04c0`）接受：
  - 登记表中没有被双方都改动的条目，每个结果条目等于 main 或本批的版本；
  - range-diff 中第 1、2、3、7 个提交为 `=`，第 4 至 6 个只在上下文行上不同；
  - 只有一方改动的 125 个文件与该方逐字节相同；双方都改动的 7 个文件没有丢失或重复的行；
  - 唯一的应修项是合并后的树还没有跑过证明门。
- `S-stack` 把调用节点线的五个提交 `daf0a1c` 至 `8bc18f4` 拣选到 `90e04c0` 之上：
  - 没有文本冲突；
  - 双方都改动的七个文件逐个核对：`targets.json` 与按条目合并的输出逐字节相同；`models.json` 只多 `Arc` 的四个 `used_by`；`legacy.json` 按键合并后只多删去 `Builder::raw_call`；
  - range-diff 的五个提交都是 `=`。
- 第一轮核查的 range-diff 视角发现，`docs/api-changes.md` 的命令行一节只把集合值列为改变命令语法与输出的例外，与根次数一节矛盾。修订在叠放顶端加了只改这个文件的提交 `0b8acd7`，使五个拣选提交保持 `=`。第二轮修订没有改动分支。
- 第三轮的三个核查视角都以 `0b8acd7` 为对象，都接受，唯一的应修项仍是没有门运行：
  - range-diff 与冲突解决（`S-verify-rangediff-3`）：五个拣选提交与原提交的补丁、说明与作者都相同；
  - 登记表（`S-verify-registries-3`）：每个条目与 `35b91a5`、`e4449b6`、`90e04c0`、`8bc18f4` 的三方结果一致；
  - 检查与形式化范围（`S-verify-checks-3`）：见“结果”。

### 变基到 ebb18df 与合并

另一会话的分支 `perf/formal-mutant-builds`（casxi-cas PR #59，改动 `xtask` 的 `lean.rs`、`run.rs`、`toolchain.rs` 与 `docs/formal-verification.md`）经合并提交 `ebb18df` 进入 main：每个变异的构建以同一运行中目标构建的副本为种子，生成的定义与证明模块由一次 Lake 调用构建，每次 Lake 调用都关闭 Lake 的制品缓存（见 [证明门的变异构建加速记录](2026-10-26-formal-mutant-builds.md)）。

- `R2-rebase` 在新工作树 `worktrees/casxi-cas/foundation-six-rebase` 中把这 13 个提交按次序重放到 `main@ebb18df` 上，结果是游离的头指针 `284edf4`；提交说明、作者与作者日期都与原提交相同。
  - 只有第三组中让证明门按文本与展开项比较前提的提交（`main@e4449b6` 上为 `df29807`，重放后为 `0d7ea28`）有冲突，在 `docs/formal-verification.md` 的收据一段与状态表，以及 `xtask/src/formal/run.rs` 的一行导入中。双方都保留：收据一段保留 main 的全文，另加一句说明收据也记录每个前提的检查结果；状态表中 `TARGET_VERIFIED` 与 `PROOF_FAILURE` 两行取本批的写法，`TOOL_FAILURE` 一行取 main 的写法；导入行同时保留两边的导入。
  - 其余 12 个提交的 range-diff 都是 `=`。与重放之前的顶端相比，树只在 main 改动的四个文件中不同。
  - 两边的代码相接处不需要改动：前提模块属于 `prime-field` 的证明模块；前提项的检查在种子清单之前运行，写在种子目录之外；本批新加的 Lake 调用同样经工具链的环境，制品缓存也是关闭的。
- 三个独立核查都接受：
  - 冲突解决（`R2-verify-resolution`）没有发现问题：main 与本批的内容都没有丢失、重复或矛盾。
  - 检查（`R2-verify-checks`）：`cargo fmt`、两种 clippy、`cargo test -p xtask`（94 个，即本批的 90 个加 main 的 4 个）、`symbolic::functions` 的库测试（92 个通过、3 个忽略）与 `cargo xtask docs check` 都通过；`cargo xtask formal check` 的输出与重放之前逐字节相同；相对 `main@ebb18df` 的 `formal impact` 除基线一行外与相对 `main@e4449b6` 的结果逐行相同，同样是 100 行需要审查，所以“结果”中各行的审查出处不变。三条细节意见：变基的结果还没有分支指向它；同一工作树中下面这次单目标运行不是门运行，`284edf4` 的合并依据只用完整检查自己的收据；PR 正文要按 `S-verify-checks-3` 的审查对照说明 impact 的各行。
  - `xtask` 语义（`R2-verify-semantics`）：逐项核对了上面两边代码相接处的三点，并在同一工作树中经 `heavy.sh` 对 `prime-field` 与 `context-budget` 做了一次单目标运行（`20261027T012906Z`，不是门运行），结果为 `TARGET_VERIFIED`：
    - `prime-field` 的 9 个与 `context-budget` 的 21 个变异都以同一运行中目标构建的副本为种子，全部被拒绝，没有 `INCONCLUSIVE`；
    - `prime-field` 前提的文本与展开项比较都是 `SAME`（两侧各 242 行）；变异之后重新计算的种子散列没有变化；收据的 363 个输入与 `284edf4` 的干净树相同；
    - 三条细节意见都是可选的，分支没有因此改动：收据没有直接记录种子二次散列的结果（main 的代码）；`xtask/src/formal/lean.rs` 的模块文档没有提到前提项的打印，`docs/formal-verification.md` 的收据一节没有列出 `premise_terms` 记录（后两处是本批加入前提项的打印时没有同步的文字，重放之前已经存在）。
- 之后 `verify/foundation-six` 改为指向 `main@ebb18df` 上的 `284edf4`，检出在工作树 `foundation-six`；工作树 `foundation-six-rebase` 游离于同一提交，完整检查在其中进行。完整检查与 PR 都以 `284edf4` 为对象。

顶端 `284edf4` 的完整检查满足合并条件（见“结果”），之后经 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 合并（`bac5410`）。

## 结果

各线在各自分支最终输入上的单目标运行都经 `heavy.sh` 运行。前八行基于 `395baf2`，后两行是 C 线变基到 `main@35b91a5` 之后的运行：

| 线 | 目标 | 运行 | 结果 | 定理 | 变异 |
| --- | --- | --- | --- | --- | --- |
| D | `series-summation`（规格构建与审计） | `20261023T064040Z` | `TARGET_VERIFIED` | 审计 2594 | 32 |
| E | `univariate-arithmetic` | `20261025T071629Z` | `TARGET_VERIFIED` | 186 | 40 |
| E | `monomial-orders` | `20261023T082416Z` | `TARGET_VERIFIED` | 46 | 9 |
| B | `prime-field` | `20261025T231527Z` | `TARGET_VERIFIED` | 27 | 9 |
| B | `context-budget` | `20261025T233352Z` | `TARGET_VERIFIED` | 77 | 21 |
| B | 两者合跑 | `20261026T000409Z` | `TARGET_VERIFIED`，前提的文本与展开项都是 `SAME` | — | 30 |
| A | `univariate-arithmetic` | `20261025T110721Z` | `TARGET_VERIFIED` | 280 | 62 |
| C | `function-registry` | `20261025T225312Z` | `TARGET_VERIFIED` | 47 | 32 |
| C | `function-registry`（变基后的 `1721d7e` 与侦查的最小匹配器改动） | `20261026T084352Z` | `TARGET_VERIFIED` | 47 | 32 |
| C | `rewrite-matcher`（匹配器的适配） | `20261026T114432Z` | `TARGET_VERIFIED` | 80 | 8 |

遗留清单的提交没有单目标运行（相关工作流不运行重任务），由完整检查覆盖。

各线的测试在自己的分支上通过：B 在 `5aa5982` 上 1208 个，A 在 `09fa8c4` 上 1213 个，C 在 `2b30f61` 上 1199 个；debug 与 release 都是 0 失败，三者各自的基线不同。调用节点线变基并适配之后，`8bc18f4` 上 debug 测试 1287 个通过、0 失败、29 个忽略。

完整检查：

- 原计划的顶端 `6e1b96f` 与变基到 `main@35b91a5` 的 `c75cd3e` 各有一次通过的完整检查（见“合入路径”），检查期间 main 都前进了，两者都不是合并依据。
- `main@e4449b6` 上的 `90e04c0` 开始过一次完整检查（`20261026T141720Z`），没有完成：只有前八步的日志，两次形式化运行（`20261026T143529Z`、`20261026T152905Z`）都没有收据，不能作为证据。

拣选到 `main@e4449b6` 的顶端 `0b8acd7` 上的轻量检查（`S-verify-checks-3`）都通过：

- `cargo fmt`、两种 clippy、`cargo test -p xtask`（90 个）、`symbolic::functions` 的库测试（92 个通过、3 个忽略；以 `--ignored` 另跑这 3 个慢测试也通过）与 `cargo xtask docs check`。
- `cargo xtask formal check` 为 `METADATA_ONLY`：14 个规格模块，244 个已证明、2451 个遗留、327 个没有证明的新函数，只列出 5 个范围外的过时键（见“待决定事项”）。
- `cargo xtask formal impact --base e4449b6` 为 `REVIEW_REQUIRED`，共 100 行，每行都有接受它的审查：
  - `univariate-arithmetic` 的 77 个无约束外部项与 15 个受信公理模式：A 线可信边界的审查与核查；
  - `prime-field` 的新前提：B 线信任步骤的两次复核；
  - `function-registry` 的六行：C 线的范围审查；
  - `rewrite-matcher` 删去的 `same_head_root`：匹配器的范围审查与对抗审查。
- `formal impact` 另列 365 行 `removed: … (new, unverified)`，其中 360 行是假行：impact 的基线一侧扫描改过的测试文件时不排除测试模块，11 个只含测试的文件里仍然存在的测试函数因此被列为删除。真正删除的 5 个都已由 C 线的审查与授权的遗留修改覆盖：
  - `Function::degree`、`Function::head` 与 `Function::id`，移入测试专用的 `heads.rs`；
  - `Builder::raw_call`，移入测试专用的 `calculus/migration.rs`；
  - 改名的测试 `call_heads_map_to_their_records`。
- impact 不报告义务、变异、切断点、提取根与受信理由的改动。这些改动逐个条目与各自审查过的提交相同。

合并依据是变基到 `main@ebb18df` 之后的完整检查。合并的条件是：在合并分支顶端 `284edf4` 的干净工作树上经 `heavy.sh` 运行 `cargo xtask check --slow`，九步都通过；其中的证明门为 `REQUIRED_TARGETS_VERIFIED`，登记的每个目标与规格模块都通过，每个变异都被拒绝、没有 `INCONCLUSIVE`，`prime-field` 前提的文本与展开项比较都是 `SAME`。`284edf4` 的 `verification/targets.json` 登记 12 个目标、14 个规格模块与 241 个变异：

- `c75cd3e` 的完整检查之后登记又改变的四个目标是 `interval-arithmetic`（31 个变异）、`series-summation`（32 个）、`rewrite-matcher`（8 个）与 `function-registry`（32 个）；
- 本批新增的 31 个变异中，`prime-field` 的 5 个与 `context-budget` 的 1 个已在 `R2-verify-semantics` 的运行 `20261027T012906Z` 中按 main 的种子构建运行并被拒绝；其余 25 个（`univariate-arithmetic` 22 个、`function-registry` 2 个、`rewrite-matcher` 1 个）在这次检查中第一次按种子构建运行。

这次检查在工作树 `foundation-six-rebase` 中运行（2026-10-27T01:57:43Z 至 04:27:59Z，UTC），满足上面的每一项条件：

- 检查收据 `artifacts/validation/20261027T015743Z/summary.json`：结果为 pass，HEAD 为 `284edf4`，`dirty` 为 false，九步的退出状态都是 0，其中形式化一步用时 8124 秒；debug 与 release 各 1,466 项测试通过（含以 `--include-ignored` 运行的慢测试，0 失败），文档测试 11 项。
- 证明门运行 `artifacts/formal/runs/20261027T021235Z/receipt.json`：`REQUIRED_TARGETS_VERIFIED`，`complete` 为 true，`failures` 为空，资格回归为 `QUALIFIED`；14 个登记规格模块以警告即错误构建并通过公理审计；12 个目标都构建并通过公理审计；241 个变异全部为 `REJECTED`，没有 `INCONCLUSIVE`，每个变异都以同一运行中本目标构建的副本为种子，上面的 25 个也在其中。
- `prime-field` 的前提 `Casxi.Proofs.PrimeField.Charges.Laws` 重述 `context-budget` 的 `Casxi.Proofs.ContextChargeLaws.charge_laws`，文本与展开项比较都是 `SAME`（两侧各 242 行）。
- 收据的 363 个输入与提交 `284edf4` 中的文件逐一相同（本记录写作时按 `git show` 重算）；工具链为封存的 `darwin-arm64-lean-4.31.0-aeneas-d119a47-prefix-v1`，安装摘要 `a54fcab1…`。会话负责人在检查之后运行 `cargo xtask formal receipt`，对这份收据报 `CURRENT`，运行 `cargo xtask formal tools --full` 重新散列封存的安装，与封存一致；两条命令的输出没有另存。本记录的事实核查（报告 `T3-build-review-facts-1`）按 `xtask` 判定收据是否过时的条件逐项重算（状态与完整性、输入摘要、363 个输入、安装摘要），结论相同。
- 运行之后删去了运行目录中的 backend、stage 与 mutants 以及 `artifacts/formal/cargo-target`，收据与日志保留（见“协调事项”）。

## 状态

本批在 [0.5 阶段状态](../../archive/cas-0.5.md) 中设定的值如下。合并分支顶端 `284edf4` 的完整检查（收据 `artifacts/validation/20261027T015743Z`）满足“结果”中的合并条件，这些值随分支的合并生效。

- cas/0.5/F02/T03 由 PLANNED 改为 COMPLETE / PASS：计划行的三项都已实现，依赖已结案；公开行为的变化经负责人接受为 ADR-0010 的例外；次数判定按负责人 2026-10-26 确认的按类别的规则（见“负责人的决定”），计划中决定的说明已改为这一规则；功能回归与证明门以 `284edf4` 的完整检查为准。
- cas/0.5/F03/T02 由 PLANNED 改为 IN PROGRESS / QUALIFIED：规格与契约经语义审查通过，实现待做。
- cas/0.5/V02/T01 由 IN PROGRESS / PASS 改为 IN PROGRESS / QUALIFIED：扩充的提取部分完成，多元环的有序除法与 GCD 待做；已验部分与未验部分并存，按跟踪约定记为 QUALIFIED 并列出通过条件与未覆盖项（原来的 PASS 只针对当时交付的 `univariate-arithmetic` 范围）。
- cas/0.5/V02/T02 保持 IN PROGRESS / QUALIFIED：依赖的 V02/T01 未结案，素域求逆的请求上下文义务已证明，带余除法的义务待守卫。
- cas/0.5/V04/T02 由 PLANNED 改为 IN PROGRESS / QUALIFIED：依赖的 V04/T01 已结案；前置部分（40 个区间方法与停止规则 `small` 列入 `proves`）已完成，由 `284edf4` 的完整检查覆盖（`interval-arithmetic` 的 31 个与 `series-summation` 的 32 个变异都被拒绝）；区间运算的包含性、舍入契约、求和器包络与内核的包含性都还没有开始。
- 里程碑 F02、F03、V01、V02、V03、V04 与任务 V00/T03、V00/T05、V03/T01、V03/T02、V04/T00、V04/T01 的说明随之更新，状态值不变；F02 的说明写明 T03 已完成，里程碑仍为 IN PROGRESS / NOT RUN，因为 T04–T07 还没有完成。

## 待决定事项

以下事项需要负责人决定，均不阻塞本批的合并（2026-10-26 已决定的 cas/0.5/F02/T03 次数判定见“负责人的决定”）：

- 重写组件：C 线删去了“直到调用节点把次数作为参数”这一解除条件（条件已满足），模式中次数只能是字面量这一收窄因此成为长期的收窄，规格文档另给了理由。保留还是解除，是重写组件负责人的范围决定。
- `src/numerical.rs#round_rational`：登记的 `round_rational_eq` 是它调用链的无条件等式，覆盖它的每个分支，满足移入 `proves` 的准则；但它不在 2026-10-26 的授权之内，没有移动。
- 范围外的过时遗留键：`formal check` 报它们的函数不再存在，本批没有删除：
  - `src/algebra/factorization/finite.rs#Field::remainder_in_place`、`src/context.rs#Context::call_frames` 与 `src/context.rs#Context::with_command`；
  - PR #58 带来的 `src/environment.rs#Environment::collection` 与 `src/repl.rs#work_option`。
- `formal impact` 的基线一侧不排除测试模块，产生假的删除行（见“结果”）。这是 `xtask` 的改进项。

## 协调事项

- 遗留清单：
  - 本批按授权处理了列出项，见“遗留函数改列为已证明”。
  - `models.json` 的 `used_by` 按常量可达登记，而 casxi-cas `docs/formal-verification.md` 说它列出“证明依赖其定义”的定理；`Arc` 的 76 个使用者中有 4 个只到达结构本身。口径的说明仍待统一。
  - A 线新近有定理陈述的遗留函数（见上文“未覆盖”）仍为 `unclosed`；移出遗留清单需要负责人另行授权。
- `univariate-arithmetic`：带余除法的精化（连同 E 线的守卫）会改 A 线刚改过的同一目标条目、`models.json` 与证明模块。要在本批合并之后做，重新计算 `used_by` 并重跑门。
- 重写组件：
  - 本批合并（`bac5410`）之后，F04–F06 的会话已不在本机的会话列表中，没能通知；下面两项留待它的负责人处理。完整检查加速的会话已收到合并通知，它的后续分支从 `bac5410` 或更新的 main 开始。
  - cas/0.5/V05/T01 的状态行仍写 `matcher-steps` 73 个定理、7 个变异与 `Arc` 的 72 个使用者；匹配器适配之后分别是 76、8 与 76。这一行由它的负责人更新，本批没有改。
  - [CAS-REWRITE-001](../../../docs/proposals/cas-rewrite-engine.md) 仍有三处以 cas/0.5/F02/T03 为模式中次数只能是字面量这一收窄的解除条件：目标 `rewrite-matcher` 一行（义务的前提 S10）、S10 的差异一行与 S9、S10 的未覆盖一行。cas/0.5/F02/T03 已结案，casxi-cas 的重写组件文档已删去这一条件（见“待决定事项”）。这三处由提案的负责人连同那项范围决定一起更新，本批没有改。
  - C 线对重写组件文档、`Rewriting.lean` 三处文档注释与资格 crate 两处注释的最小改动，已由匹配器的两次审查与最终的证明审查对照新布局核对。
- 功能域文档第二批会迁移 `docs/conventions/` 下的数值求值器、系数域与函数注册表三份契约，本批改动的段落随之迁移。
- 本仓库的 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#外部依赖与可信边界) 列出可信边界的各类项目，还没有写入 D2 引入的跨目标前提（消费目标以另一目标证明的定理为前提）。补写时以 casxi-cas `docs/formal-verification.md` 的“The charge laws”一节与其审查清单为准；本批没有改动该契约。
- 遗留的工作树与临时目录：A 线可信边界第二视角的工作树 `worktrees/casxi-cas/tb-externals-lens2`、`artifacts/casxi-cas/scratch/tb-externals-lens2` 与 `scratch/field-ops-fix` 在 2026-10-26 核对时已不在盘上；本批的工作树、`scratch/C-matcher-fix` 与各工作树中的检查输出已于合并后清理，收据已归档，见 [工作树清理](#工作树清理)。停下的 A 线修订者的 `scratch/A-fix` 仍在，没有删除。
- 工具：第五批转告的变异 `named-skips-last-byte` 的 `fails` 仍待收紧。
- 没有同步 Linear。

## 工作树清理

两个 PR 合并后（casxi-cas [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) → `bac5410`，本仓库 PR #93 → `5587985`），用户 2026-10-27 看过清单后确认清理。06:02Z 至 06:37Z 之间移除了以下工作树：

- casxi-cas 的 11 个工作树：
  - HEAD 已在 `origin/main` 中的三个：`foundation-six`（`verify/foundation-six`，`284edf4`）、`foundation-six-rebase`（游离于同一提交）与 `field-spec-v2`（`a92339d`）；
  - 提交按 patch-id 全在 main 中的三个：`num-spec-v3`（`3e2d491`）、`field-spec-words`（`4ce006e`）与 `call-args-rebase-scout`（`8bc18f4`）；
  - 变基前的版本，各提交由 main 中同主题、同作者的提交取代的五个：`verify-charge-laws`（`99e9af0`）、`verify-field-ops`（`c75cd3e`）、`legacy-proves`（`fe8ef85`）、`verify-interval`（`feef81b`，由 `3908ee5` 取代），以及原计划的 `call-arguments`（`refactor/call-arguments`，`6e1b96f`，本身没有合并）。
- 本仓库的 `num-spec-v3` 与 `field-spec-words`。

各工作树的本地分支已删除，远端分支保留。本仓库长期使用的 `cas-foundation-groundwork` 保留，它检出的 `docs/cas-foundation-wave-six` 已由 PR #93 合并，本地分支已删除。

移除前逐个核对了以下几点：

- HEAD 在 `origin/main` 中，或 HEAD 的每个提交按 patch-id 或同主题、同作者的提交已在 `origin/main` 中；
- 工作区干净；
- 没有进程打开其中的文件；
- 未占用重任务锁；
- 近 90 分钟内没有写入：`foundation-six-rebase` 因此等到 06:36Z；
- 没有其他 checkout 的符号链接指向它们。

被取代的提交与 main 中对应提交的差异，只来自合入路径所述变基时解决的冲突。各工作树被忽略的 `artifacts/`，移除前已按原相对路径复制到 `projects/calculator/archives/disk-cleanup/20261027T060200Z/evidence/<仓库>/<工作树>/artifacts/`（相对 Repository 根）。复制共 50,290 个文件，各附 `manifest.json` 记录 SHA-256，复制后已逐个复核。本记录引用的收据都在其中：

- 合并依据的检查摘要 `validation/20261027T015743Z/summary.json`、门运行 `20261027T021235Z` 与定向运行 `20261027T012906Z` 的收据，以及 `heavy.sh` 的输出 `full-check.log`，都在 `foundation-six-rebase` 下；
- `c75cd3e` 上的完整检查 `20261026T081253Z` 在 `verify-field-ops` 下；
- `6e1b96f` 上的完整检查 `20261026T015337Z` 在 `call-arguments` 下；
- 没有完成的那次检查 `20261026T141720Z` 与两个运行目录在 `foundation-six` 下。

`scratch/C-matcher-fix` 中，除源码副本 `tree/` 外的 39 个文件复制到归档的 `evidence/scratch/C-matcher-fix/`，然后删除了整个目录。这些文件是检查日志、提交信息草稿和运行 `20261026T114432Z` 的 `formal-rewrite-matcher.log`。构建与证明缓存没有保留，需要时重新生成。Repository 盘的可用空间由约 590 GiB 增至约 631 GiB。恢复步骤见归档目录的 `README.md`，实际结果以同目录的 `cleanup-result.json` 为准。

## 事故

- 会话额度多次耗尽，工作流因此几次中断与重启，被中断的工作由新代理在原工作树的未提交改动上接着完成：
  - 接手者的报告写明因额度停下的：E 线的第一位修订者（据 `E-fix`）与 B 线第二轮的第一位修订者（据 `B-fix-2`）；
  - 接手者的报告写明前一个代理停下、没有写明原因的：A 线的前两位修订者（据 `A-fix`）、C 线最后一轮的第一位修订者（据 `C-fix`）；
  - 接手者的报告只写明保留了前一个代理留下的改动、没有写明前者为何停下的：E 线的第一位作者（据 `wf_cc687613-06`）、A 线的第一位实现者（据 `wf_d8f9859a-08`）；
  - 工作流重启后重新运行的阶段：B 线与 C 线的实现阶段由第二个代理接着第一个代理的改动完成；D 线的修订在半途中断，第二对审查看到的因此是未完成的修订。
  - 匹配器的第一位修订者停在半途，接手者（据 `C-finish`）核对后保留了它的改动。

  接手的代理都先核对已有改动，保留正确的部分再补齐；被中断的运行目录随后删除，停下的修订者留下的部分临时目录仍在（见“协调事项”）。
- 系统盘写满：
  - 内置系统盘的可用空间降到 0 字节，所有工具都无法运行，直到用户腾出空间。占用主要来自 `/private/tmp` 下 casxi-system 的形式化后端副本与审查副本；C 线复核时 `/private/tmp` 约有 126 GB 其他会话的文件，其中约 70 个 `casxi-formal-backend-*` 目录。
  - 期间 A 线可信边界第二视角的审查者遇到 ENOSPC，无法清理自己的工作树；C 线复核者的 4 个文档测试因 ENOSPC 失败，改用数据盘上的 `TMPDIR` 重跑后通过；A 线对抗审查期间系统盘曾满约一小时。
  - 经用户批准，清理了约 131 GB：后端副本、审查副本与开发者缓存。此后临时副本一律放在 Repository 盘的 `artifacts/casxi-cas/scratch/<名称>`。
- 重任务槽位长时间被占用，几项审查中的编译没能运行：E 线修改复核重述的探针、A 线视角一的 Lean 交叉检查，以及 E 线修订者的编辑器构建（已有两次同输入的通过构建）。审查结论依据已有的门运行与收据，报告中都如实写明。
- 审查者的偏差，都已如实报告，没有影响受审的工作树：
  - B 线第一次复核者在自己的游离工作树中误执行一次带 `--no-verify` 的临时提交 `bb405a0`，立即撤回，工作树随后删除；该对象不可达、没有推送，也没有改动 Git 配置。
  - A 线对抗审查者因变量拼错，一度在 `repos/casxi-cas/395baf2` 建立了工作树，随即删除。
  - C 线首次审查者误用了更早一个会话留在 `/tmp/review-call-args` 的目录：在其中检出同一提交并复制了 `heads.rs`，其余未动。
  - 变基到 `main@ebb18df` 之后的检查核查者（据 `R2-verify-checks`）有一条命令带着残留的片段，执行了 `rm -f $HOME/.x`；这个文件不是它创建的，也不应存在，没有影响任何工作树、仓库或产物路径。

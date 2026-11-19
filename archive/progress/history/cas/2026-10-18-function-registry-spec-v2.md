# 2026-10-18 CAS-FUNC-001 版本 2

cas/0.5/V03/T00 的规格在 [V02、V03 与 V08 规格的独立再审](2026-10-18-component-spec-rereview.md) 中为不接受。本记录覆盖修订后的 [CAS-FUNC-001](../../../docs/proposals/cas-function-registry.md) 版本 2、它的两轮独立审查与合并。本记录是规格审查的记录，与实现审查分开。

## 交付

在 casxi-cas `verify/function-spec-v2` 分支完成，起点为 `main@b3cb469`，合并前变基到 `main@52a28d0`，共 4 个提交，经 [PR #50](https://github.com/erthoaers/casxi-cas/pull/50) 以合并提交 `a45d9bc` 进入 `main`。审查时的提交与变基后的对应：`eca3a4d` → `eceb9b8`（版本 2 初稿），`af4e63f` → `74b1d7b`（第一轮审查的修改），`085ae8c` → `26591bd`（第二轮审查的措辞修改），以及其后的 `df794eb`（最终核查的措辞修改）。

- **`Casxi.Spec.Functions`**（登记定理 120 → 187，只增不删，没有改名）：
  - 恒等式在项 `Term` 上陈述，两端只经注册表的语义 `semantics` 求值；`Identity` 与 `IdentityOnDomain` 以赋值集合为参数，集合由条目的条件决定。
  - 连续性相对记录的定义域取（`ContinuousWithin`），定义域外的点从不是跳跃，`tan`、`asin`、`acos`、`atan` 的“无割线”可以陈述。`BranchCut` 有四个合取项：割线是跳跃部分的闭包，割线之外在定义域内连续，跳跃部分中的点都在定义域内且不连续，定义域内每个不连续点都在跳跃部分中；因而割线与跳跃部分都唯一（`BranchCut.unique`、`sharp_eq`、`sharp_unique`）。
  - 分析形式的位置固定在类型中（`Place`：一元函数的操作数，`rootn` 另有次数），区域槽映射到固定的开集（`Key.region`、`region_sets`）。
  - 补上割线上的值（`ValueOnCut`，在记录自己的割线上陈述）、根的主值范围、`sqrt` 的实路径导数，以及 FUN-R04、FUN-R05 点名的拒绝定理。
  - `semantics`、`call`、`lookup`、`Key` 及其名称、元数与列表都与版本 1 逐字节相同。
- **`Casxi.Spec.Rewriting`**（登记定理 69 → 80）：新增“注册表的项”一节，把注册表的项译为重写规格的表达式，证明精化方向、不含第三种幂时两者一致，以及左端不含第三种幂的恒等式给出 `Rule.Sound` 对一个规则实例要求的扩张；模块说明补上新增一节的介绍，语义说明把“非常量指数”改为“指数不是有理字面量”。已有定义与定理都不变。CAS-REWRITE-001 随之更新（定理数、措辞与新增一节的说明）。
- **文档**：casxi-cas 约定 `docs/conventions/function-registry.md`、功能文档 `docs/features/symbolic/functions.md` 与 `src/symbolic/functions/registry/tests.rs` 的注释按版本 2 更新。
- **范围的收窄**：`Term` 没有共轭，共轭对称不再有规格形式（版本 1 的约定称可写成 `Identity`），列入提案的未覆盖清单。

## 与用户决定的偏离

再审之后用户决定 V03 只改 `Functions.lean` 的恒等式与割线形式及次要项。为落实再审 F5 的裁定（两种幂语义之间的桥接引理放在 V05 或共享模块中），版本 2 超出这一决定，扩展了 V05 登记的模块 `Rewriting.lean`：新增一节并改两处文档注释，已有定义都不变。这一偏离在合并前提请用户确认，用户表示已知晓。

## 审查与验证

### 版本 2 初稿的审查

- **对象**：casxi-cas `eca3a4d`（相对 `b3cb469` 的差异）与交接目录中的版本 2 提案文本。两名审查代理互不可见，都没有参与编写：甲对照需求与忠实度，乙检查 Lean 的严格性；复核者逐条反驳，重编探针并补写自己的探针。
- **结论**：三方均为 ACCEPT WITH CHANGES。再审的 9 项裁定全部在实质上解决，没有阻塞或主要意见。复核者确认的次要意见 8 条：
  1. 项中幂的情形由构造器选择，而库按规范化后的指数选择，因此对库的项为假的恒等式仍能登记；
  2. `BranchCut` 固定了割线，没有固定跳跃部分，而文档把跳跃部分定义为全部跳跃点；
  3. `ValueOnCut` 以割线为自由参数，退化的割线满足任何“割线上的值”，且未说明；
  4. 恒等式的赋值集合是自由参数，没有说明它从哪里来；
  5. 文档称 `extends_of_identityOnDomain` 给出 `Rule.Sound` 对规则实例的要求，实际只覆盖一个实例；
  6. V05 的提案、状态行与历史没有更新，提案中“V05/T00 不受影响”的说法不成立；
  7. 差异表称恒等式形式的改变不是范围变化，漏了共轭不再能陈述；
  8. `sin`、`cos`、`tan`、`exp` 没有实路径导数的事实，`region_sets` 的说明言过其实。
- 次序问题由同一轮核对：版本 1 的 `Functions.lean` 只有一个提交 `f9deb70`，是 cas/0.5/F02/T01（`600d038`）与 cas/0.5/V03/T01（`be605a8`）的祖先；两者的证据只用到版本 2 中未改变、也没有被认定有错的部分，不需返工。F02/T01 的实现评审在规格被接受之前进行，违反了提案的“规格先于 F02/T01 的实现评审”，这一偏离记入本记录与状态页。

### 修改与复核

- `af4e63f`：`BranchCut` 加入第四个合取项，跳跃部分恰为定义域内的不连续点；`ValueOnCut` 不再以割线为参数，改在记录自己的割线上陈述；写明恒等式的赋值集合由条目的条件决定、项中每个幂按构造器所选的情形写出、桥接引理只覆盖哪个规则实例；补上 `sin`、`cos`、`tan`、`exp` 的实路径导数（由全纯事实限制得到）；差异表写明共轭的收窄。`Functions.lean` 的登记定理由 175 增至 187。
- **复核**（两名审查者与复核者）：三方均为 ACCEPT WITH CHANGES，8 项裁定全部解决；两个模块以警告为错误编译，只含三条标准公理，`targets.json` 恰好列出两个模块的定理。剩余次要意见 3 条，都只涉及文档：
  1. 文档称登记恒等式的两端是库的规范形，但构造器会改写许多左端（复核者称每个左端，最终核查指出构造器不改写 $u^v = \exp(v \log u)$ 的左端），这一说法不成立；`Rewriting.lean` 也把这一类型不强制的义务写成了事实；
  2. 差异表第 87 行称登记的割线陈述内容不变，而 `sqrt_branchCut` 与 `rootn_branchCut` 因第四个合取项多陈述了根在 0 处连续；
  3. 上述与用户决定的偏离没有任何记录。
- `085ae8c` 改正第 1 条的措辞（只改文档与文档注释），第 2、3 条在提案中改正，第 3 条另记入本记录。

### 最终核查

- 一名未参与审查的代理核查 `26591bd` 与提案：ACCEPT WITH CHANGES。第 3 条已解决；第 1、2 条各有残留：提案“与重写规格的关系”一条仍称“规范形的两端不含这种形状”，差异表“跳跃部分”一行的理由栏仍称登记定理的内容不变，表前说明也没有提到 `sqrt_branchCut` 与 `rootn_branchCut` 的加强。新问题：新措辞“两端本身不是规范形，构造器会改写每个左端”过宽，构造器不改写 $u^v = \exp(v \log u)$ 的左端，右端 $u$、 $\lvert u \rvert$、 $1$ 都是规范形；提案状态行称复核要求的措辞修改已并入，为时过早；本记录初稿有两处不准确。都只涉及文档。
- `df794eb` 把约定中的这句改为两端不一定是规范形、构造器会改写许多左端，并举例；提案的上述各处与本记录随之改正。
- 改正后经两名未参与审查的代理（分别核对意见是否解决、新措辞是否准确）与一名复核者再核：ACCEPT WITH CHANGES。casxi-cas、提案与 CAS-REWRITE-001 说明的各项全部解决，约定中的两个例子与构造器的代码一致；剩余 2 处都在本记录的草稿中（转述复核意见时沿用了过宽的说法，漏记状态行一项），已改正。
- 审查原始结果保存在本机交接目录 `handoff/2026-10-18-spec-rereview/v03-v2/`（`review.json`、`change-check.json`），不入库。

### 门

- 完整检查：干净工作树上的最终提交 `df794eb` 上 `cargo xtask check --slow` 九步通过，debug 与 release 各 1,165 项（含慢测试），文档测试 10 项；证明门 `REQUIRED_TARGETS_VERIFIED`，包含全部登记规格与 `prime-field`、`function-registry`、`context-budget`、`univariate-arithmetic`、`result-states`、`monomial-orders`、`series-summation` 七个目标，145 个变异全部被拒绝；`cargo xtask formal receipt` 判定收据为 `CURRENT`。收据为本机 `projects/calculator/worktrees/casxi-cas/function-spec-v2/artifacts/validation/20261019T010947Z/`（证明门 `artifacts/formal/runs/20261019T011710Z/`）。
- 此前在 `26591bd` 上开始的一次完整检查，为改正约定中过宽的措辞而中止，没有结果。

## 更正

[地基组件的规格](2026-10-14-component-specs.md) 中 V03 一条称导数、实路径导数、恒等式与割线的事实形式都要求 `semantics` 在所述集合上有定义并取所述值。再审发现恒等式形式当时没有绑定注册表语义（版本 1 的主要意见 1），该条已加更正说明。

## 状态

- cas/0.5/V03/T00：COMPLETE / PASS。规格版本 2 的两轮独立审查与最终核查均为附修改接受，所要求的修改都已并入；门的结果见上。
- 随之结案：cas/0.5/V04/T00、V05/T00（`Rewriting.lean` 的 80 个定理中新增的 11 个随本规格一起审查）、F02/T01（次序偏离见上，证据不需返工）、F02/T02、V03/T01 与 F03/T01，均为 COMPLETE / PASS。cas/0.5/V03/T02 保持 IN PROGRESS / QUALIFIED，内容事实须按版本 2 的形式证明；cas/0.5/V04/T01 的依赖都已结案，本身仍在进行。
- `Rewriting.lean` 的扩展超出用户此前的决定，已提请用户确认，用户表示已知晓。未同步 Linear。

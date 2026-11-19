# 2026-10-14 CAS 地基组件的规格（cas/0.5/V02–V09 的 T00）

用户决定在 cas/0.5/V00/T04 的实现与证明之前，先完成各地基组件的规格任务（cas/0.5/V02/T00 至 cas/0.5/V09/T00）。按 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#形式化验证任务与验收依赖) 与 [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md) 的“组件规格的写法”要求，每个组件交付一份 `CAS-` 提案（本仓库 `docs/proposals/`）与一个登记在 casxi-cas `verification/targets.json` `specifications` 中的 Lean 规格模块，由门构建并做公理审计。本记录是执行记录；规格本身在 casxi-cas。

## 范围

- 仓库与分支：casxi-cas 的 `verify/component-specs`，自 `main` 的 `5406650`（PR #29 合并后）建立；本仓库的 `docs/cas-component-specs`，自 `main` 的 `1e1cd5c` 建立。提交：`60c346c`（审计解析的修复）、`0c35f67`（`Context` 的补充）、`756a223`（V02）、`f9deb70`（V03）、`a33b1e5`（V04）、`913da2d`（V05）、`29c6fb6`（V06）、`b183e27`（V07）、`3f6c1f3`（V08）、`1ac52d5`（V09）。整理提交时 casxi-cas 的 `main` 已前进到 `79f2281`（另一会话合并的 PR #30，`Context` 接口改写），分支变基到它之上，只改动 `verification/` 与 `xtask/src/formal/lean.rs`；经 [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) 合并到 `main`（`b401d4b`，用户授权代理在检查通过后自行合并）。
- 工具：固定安装 `20261014T120000Z`；`cargo xtask formal editor` 为工作树准备后端克隆，规格在 `verification/` 下用 `lake build --wfail` 迭代，门运行给出最终证据。
- 规格任务依赖 cas/0.5/V00/T04，而 T04 未结案（实现与证明未做），因此各 T00 完成后仍记 IN PROGRESS，验证结果以门为准。

## 系数域、单项式序与多项式（cas/0.5/V02/T00）

提案 [CAS-FIELD-001](../../../docs/proposals/cas-coefficient-fields.md)（需求 FLD-R01–R12）。首版的三个模块如下；独立审查后的修订与最终定理数见下文“V02 与 V03 的独立审查”：

- `Casxi.Spec.Fields`（37 个定理）：三值判零 `Tri` 及其可靠性、主元选取引理；`Canonical` 结构（表示、解释、规范谓词、唯一性与完备性）；有理数的既约分数经 Mathlib 的 `Rat.div_int_inj` 唯一，`0^0 = 1` 与零的负幂；机器字素域以 `ZMod p` 为语义、最小代表经 `ZMod.val` 单射唯一、求逆与零的不变量错误（`ZMod 7` 中 `3⁻¹ = 5` 为见证）；数域以 `AdjoinRoot m` 为语义，元素为 `%ₘ m` 的余式（经 `AdjoinRoot.mk_eq_mk` 与次数论证唯一），加减乘与求逆、相容性为等价关系且结果与 `Arc::ptr_eq` 的指针比较无关；记账 `chargeMany` 继承 `Casxi.Spec.Context` 的不变量与上限。
- `Casxi.Spec.Monomials`（25 个定理）：`lex`、`grlex` 取 Mathlib 的 `MonomialOrder.lex`、`degLex`；`grevlex` 由本规格构造（先比总次数，再在最后一个不同指数处以较小者为大），证明严格全序、良基（同总次数的单项式只有有限个，经 `WellFounded.prod_lex_of_wellFoundedOn_fiber`）、与加法相容，并打包为 Mathlib 的 `MonomialOrder`；块消元序由两个单项式序的字典积构造（补证 `α ×ₗ β` 的有序可消加法幺半群实例）；环所依赖的全序、反对称、与乘法相容、常数最小、良基，以及有序除法契约的可满足性（Mathlib `MonomialOrder.div`）；功能文档 ex1 的 `grevlex` 见证。
- `Casxi.Spec.Polynomials`（24 个定理）：单变量带余除法 `divRem` 的性质与唯一性、首一 GCD 的整除性、首一性、零约定与唯一性、互素等价于 GCD 为 `1`；既约分式在任意带规范化 GCD 的整环上唯一，单变量以首一分母实例化；部分同态 `PartialHom`（子环上的环同态）的 `apply` 与逐系数 `mapPoly`（当且仅当所有系数在定义域内时有定义，保持加法与乘法），全同态为特例。

## 函数注册表（cas/0.5/V03/T00）

提案 [CAS-FUNC-001](../../../docs/proposals/cas-function-registry.md)（需求 FUN-R01–R07）。首版模块 `Casxi.Spec.Functions`（63 个定理；审查后的修订见下文）：十一条记录的 `Key`、名称、元数与按名称查找（全函数、唯一、未登记名找不到）；`semantics : Key → List ℂ → Option ℂ` 以 Mathlib 的复函数与实反函数为语义，定义域显式（`tan` 要求 `cos ≠ 0`，`log` 要求非零，`asin`/`acos` 要求实参数在 `[-1,1]`，`rootn` 的次数为正整数，元数不符为 `none`）；四类事实的命题形式（特殊值、全纯与实路径导数、恒等式、割线外连续）；现有函数的事实逐条由 Mathlib 引理证明：13 个特殊值与 3 个未定义点、11 条导数、18 条恒等式、辐角范围与 `log`、根在非正实轴外的连续性、反函数主值范围。

## 工具缺陷：带撇号的定理名

门的公理审计把定理名后的第一个引号当作名字结尾，`zero_le'` 一类名字被报告为“未找到”。已修（`cargo xtask formal` 的 `parse_axioms` 改为在标记处结束条目，并加单元测试）；门对所有规格重跑。审查后规格里带撇号的定理都已改名，这项修复仍保留，因为 Lean 名称本身允许撇号。

## 其余组件（cas/0.5/V04–V09 的 T00）

用户开启 ultracode 后，六个组件改由工作流并行完成：每个组件一个作者代理在各自的 Lake 工程副本（`artifacts/scratch/v0N/`，后端经符号链接共享）中写规格、编译到零警告并写提案，一个独立审查代理从“规格忠实性”（对照功能文档、计划与契约：显式定义域、隐藏前提、错误与状态的划分、空真陈述、见证、提案与模块是否一致）与“Lean 严谨性”（`--wfail` 构建、逐定理公理审计、`sorry`/公理/原生判定）两方面反驳，作者再按意见修订。运行在 2026-10-14 至 2026-10-15 之间两次因用户的用量上限中断：第一轮六个作者都未完成，只留下三份草稿；第二轮完成了 V05、V09 的作者—审查—修订链与 V04、V06 的作者和审查，V07、V08 的作者与 V04、V06 的修订被中断；第三轮从磁盘上的草稿与已保存的审查意见继续，补完其余部分。作者被要求每有一个零警告版本就复制到主工作树，因此中断没有丢失已编译的内容。

| 组件 | 提案 | 模块与定理数 | 审查结论与主要修订 |
| --- | --- | --- | --- |
| cas/0.5/V04 数值求值框架 | [CAS-NUM-001](../../../docs/proposals/cas-numerical-evaluation.md)（NUM-R01–R11） | `Casxi.Spec.Enclosures`，132 | 接受；补上逐例见证（乘积、平方、倒数的错误与待定、复矩形、评估的收敛与精度不足），自适应精度改为只在精度不足或定义域待定时重试、错误与 `iteration_limit` 立即返回，二进制分裂改为 `(P, Q, T)` 递推并证明精确，补上交错级数、连分式与前向/后向递推的误差界陈述，舍入结果为 `bits` 位二进有理数 |
| cas/0.5/V05 重写引擎 | [CAS-REWRITE-001](../../../docs/proposals/cas-rewrite-engine.md)（RW-R01–R11） | `Casxi.Spec.Rewriting`，69 | 接受；修正展平列表与二元和积的对应（去掉尾随的 `+0`/`*1`）；写明 `piecewise`、`undefined` 与形式导数节点不是项、对匹配不透明；幂的零底条件按功能文档写全，规格的定义域宽于库，精化方向为“库有定义处规格有定义且同值”；节点上限只按项计，与库按项、定义域与假设计数的差异列为 T02 义务 |
| cas/0.5/V06 集合值与受控迭代 | [CAS-COLL-001](../../../docs/proposals/cas-collections.md)（COL-R01–R14） | `Casxi.Spec.Collections`，73 | 接受；键名与绑定名按 UTF-8 字节计成本，关联表缺键为错误（另设成员查询），赋值失败返回 `ResourceLimit`（含版本溢出），三值相等与矩阵转换的见证改为实算，循环体改为在计费上下文中运行并可失败 |
| cas/0.5/V07 机器浮点路径 | [CAS-FLOAT-001](../../../docs/proposals/cas-binary64.md)（FP-R01–R13） | `Casxi.Spec.Binary64`，160 | 接受；区间倒数与平方根区分错误（单点零、整体在定义域外、反向区间）与待定（跨零），`ulp 0` 不再依赖 `Int.log 2 0 = 0` 的约定值，补上非平凡的定向舍入见证，后验验证桥自行检查 `0 ≤ κ`、容差与区间方向 |
| cas/0.5/V08 稳定值编码 | [CAS-ENC-001](../../../docs/proposals/cas-stable-encoding.md)（ENC-R01–R11） | `Casxi.Spec.Encoding`，97 | 首次审查不接受（限额模型把环境级的总量上限当成单个容器的计数）；修订后解码器按节点预算在读取元素前检查声明的数量，多项式值带变量名，规范化不越过限额，补上快照与存储格式的成功与失败见证 |
| cas/0.5/V09 渐近快速算术 | [CAS-FAST-001](../../../docs/proposals/cas-fast-arithmetic.md)（FA-R01–R13） | `Casxi.Spec.FastArithmetic`，86 | 接受；有理重建改为三值结果（分数、无分数、定义域外），只在分离条件 `2ND < m` 成立时要求“无分数”可靠，不满足即定义域外；现有 `crt`（接受不互素的模数并返回 `inconsistent` 状态）不再列为 FA-R01 的入口；补上逆变换与数论变换参数的见证 |

各作者与审查代理都独立做过 `--wfail` 构建与逐定理 `#print axioms`；最终以门运行为准（见“结果”）。模块篇幅（1,186–2,107 行）超过最初的指引，审查建议拆分的意见被拒绝：拆分需要新增登记且不改变内容。代理写进 Lean 文档串的里程碑编号已按 casxi-cas 的规则删除。

## `Context` 规格的补充（cas/0.5/V01/T00）

核对计划时发现 cas/0.5/V01/T00 还要求“调用帧与临时量核算的上界”与“迭代上限作为结果状态的划分规格”，版本 1 的 `Context` 规格只有帧数上界。已补上并把 [CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 升为规格版本 2（新增 CTX-R09，CTX-R06 增加不变量）：

- 不变量 `FramesFit`：全部活动帧成本的饱和和不超过节点与字节上限；由新建上下文建立，被计费、开帧、关帧、截断与写帧成本保持（写入前检查的是新成本与外层各帧之和，证明经饱和加法的结合性）；被接纳的临时量与全部活动帧一起不超过上限，成本在 `usize` 位宽内时为充要条件。
- 迭代上限：迭代方法的通用形状 `iterate`（每次迭代先计费再执行一步），结果为完成、到达上限或计费失败；错误只来自某次计费的失败，到达上限是状态；运行保持限额、帧表与不变量，不越过工作量上限；内层上限在外层是 `innerCap` 状态而不是错误或外层自己的上限；`Failure` 只有三种。
- `Context` 的全部 53 个定理改为都登记（原先登记其中 17 个）。

## V02 与 V03 的独立审查

V02 与 V03 的四个模块由主会话写成，事后补做了一次与 V04–V09 相同两种视角的独立审查，结论为不接受：3 个阻塞问题、9 个应修项与 9 个细项。

- 阻塞：V02 缺少计划要求的多元多项式分式域（原有的通用唯一性定理要求 `NormalizedGCDMonoid`，固定版本的 Mathlib 对 `MvPolynomial` 不提供，而且类型类的规范化表达不了“按环序首一”）；`zero_cpow'` 对一切非零复指数成立，等于断言 `0^(-1) = 0`，与功能文档的 `DivisionByZero` 相反；V03 的事实形式取任意全函数而不绑定注册表的 `semantics`，Mathlib 的约定值（`log 0 = 0`、`cos = 0` 处 `tan = 0`、负数的 `Real.log`）可以冒充已登记的事实。
- 应修：错误与结果状态没有区分，也没有任何运算产生 `VariableMismatch`；记账只证明不越过上限，没有说明失败不退还此前的计费，也没有整数位数限额；块消元序只定义在 `σ₁ ⊕ σ₂` 上；多元除法只陈述存在性；FLD-R07 的余式例子写错（应为 `y`）；多项式部分没有见证；`principal_ranges` 少两条界；提案引用了不存在的 `primeField.unique`；缺少存储表示到 Mathlib 多项式的解释。

两个代理分别修复 V02 与 V03，下游六个规格使用的定义保持不变，全部下游模块以 `--wfail` 重建：

- V02：带显式规范化谓词的既约分式唯一性及其多元实例（按环序首一，单位是非零常数）；一元与多元分式域的 `Canonical`（存在性取自 `IsFractionRing.exists_reduced_fraction`）。带错误种类的运算层 `FieldError`（除零、不变量、域不匹配、资源）及优先级：数域相容等价于域相等，域不匹配先于除零；部分同态的映射失败是 `MapResult` 状态而不是错误。`chargeMany_work`（失败前已扣的计费不退还）与 `SizeChecked`（结果整数位数经 `Context.bits` 检查，定义域错误先于资源错误）。`blockFin` 及其比较与消元性质；多元除法契约 `DivideContract`（任一零除子即除零错误，空除子列表返回被除式）及其可满足性。稀疏一元、多元与稠密素域多项式表示的解释与唯一性。见证包括 `Q(√2)` 及其与另一根的不相容、三种单项式序下的首项、带余除法与 GCD、整数到 `ZMod 7` 的部分映射。定理数：Fields 90、Monomials 41、Polynomials 49。
- V03：导数、实路径导数、恒等式与割线的事实形式都要求 `semantics` 在所述集合上有定义并取所述值（更正：恒等式形式当时并没有绑定注册表语义，2026-10-18 的再审列为主要意见，由 [CAS-FUNC-001 版本 2](2026-10-18-function-registry-spec-v2.md#更正) 修正）。恒等式分为两边定义域相同的精确形式与“左边有定义处右边同值”的保持定义域形式，`(u^a)^b = u^(ab)` 只满足后者，并有定理说明精确形式不成立。指数按功能文档分三种语义；十一条记录都有 `DomainFact`。割线形式要求割线位于不连续的锐利部分与其闭包之间，并证明了 `log` 与次数至少为 2 的 `rootn` 在负实轴上跳跃。`call` 先报元数（语法）错误，再报定义域错误。补上主值范围、特殊值与 `i^n` 等事实。定理数 120。

未做而列入提案未覆盖清单的有：`sin`、`cos` 在 π/2 整数倍的完整值表，依据假设推出“k/2 为整数”的周期规则，有理完全平方的平方根求值，一般幂的导数与 `piecewise`；恒等式两边由 `semantics` 构造这一点是约定，类型不强制，列为精化证明的义务。

## 结果

- `cargo xtask check`：在 `1ac52d5` 的干净工作树上九步通过，收据 `artifacts/validation/20261015T082701Z/summary.json`（format 1.4 s、clippy 10.2 s、clippy-all-features 9.7 s、test-debug 92.5 s、test-doc 8.9 s、test-release 137.5 s、build-benches 12.7 s、docs 0.6 s、formal 334.5 s）。
- 门运行 `artifacts/formal/runs/20261015T083135Z/`：`REQUIRED_TARGETS_VERIFIED`，输入摘要 `f56baea9bbcbdc0e…`；资格回归 QUALIFIED；11 个规格模块以警告即失败的方式构建，登记的 970 个定理只依赖 `propext`、`Classical.choice` 与 `Quot.sound`（其中 33 个不依赖任何公理）；prime-field 的 4 个变异负例全部被拒绝。
- 合入 V02/V03 修复与 `Context` 补充之前，门运行 `20261015T071910Z` 对当时登记的 783 个定理也已通过（未提交的工作树，只作中间证据）。

## 决定与未覆盖项

- 规格只陈述可证明的内容；T00 中不能证明的（如 binary64 舍入的半 ulp 界与 TwoSum/TwoProduct 的精确性、各数值内核的余项界、内置改写规则逐条可靠、数论变换常数的素数与单位根性质、多模方法中坏素数的次数前提）在各提案中列为 T01–T03 的义务，并说明理由，不作为定理出现。
- 规格审查由独立代理完成，与实现审查分开；用户审阅 PR 时再次核对语义。功能文档的 `theorems` 元数据只列关于实现的定理，规格定理不列入。
- 规格任务依赖 cas/0.5/V00/T04，T04 要等 cas/0.5/F00/T01 的实现与 cas/0.5/V01/T01–T03 的证明才能结案，因此各 T00 记为 IN PROGRESS / PASS。
- cas/0.5/V10 没有规格任务：它的 T00 是跨组件组合，在各组件的精化证明之后进行。
- 没有同步 Linear。

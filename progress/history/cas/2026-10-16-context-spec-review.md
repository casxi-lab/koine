# 2026-10-16 CAS-CTX-001 规格与范围审查

[CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 是 cas/0.5/V00/T04 要求走通全流程的首个提案。[CAS 证明驱动开发规范](../../../docs/governance/cas-proof-development.md) 要求规格审查与实现审查分开记录，并要求每项范围扩大（新增前提、缩小输入域、减弱结论、删除义务、扩大可信边界）展示语义差异与理由并独立复核。规格版本 1 随形式化工程合并，版本 2 随地基组件规格合并，此前没有记录过独立的规格审查；目标 `context-budget` 的实现审查见 [请求上下文的提取与精化证明](2026-10-15-context-budget-proofs.md)。本记录是规格审查与范围复核的记录，与实现审查分开。

## 对象与方法

- **对象**：casxi-cas `main@bda63ec` 的 `verification/Casxi/Spec/Context.lean`（版本 2，53 个登记定理），本仓库 `origin/main@75e8cc6` 的提案（版本 2）；范围复核的对象是 `cargo xtask formal impact --base 52d4cb1` 对目标 `context-budget` 报告的 23 项：13 个无约束项、9 个可信公理、模型目录 `verification/externals/Context`（含 `Casxi.Models.Vector`），以及定理所带的前提。
- **审查者**：三名审查代理独立工作，互不可见，都没有参与规格或证明的编写。
  - 甲从提案出发，逐条核对 CTX-R01 至 CTX-R09 的正例、反例与入口，比较模块与代码；
  - 乙从 Lean 模块出发，逐个定义与定理查找隐藏前提、量词范围、空真陈述与版本 1 到版本 2 的漂移，形成判断后再读提案；
  - 丙复核范围项：每项是否有理由，是否有定理悄悄依赖该项不保证的行为，有无更窄的替代，登记的理由是否准确。
- **复核**：第四个代理逐条反驳三份审查的每项发现，合并重复并裁定。它在副本中用固定的 Lean 4.31.0 重跑 `context-budget`（`TARGET_VERIFIED`，19 个变异全部被拒绝，规格的公理审计只含标准公理），重新编译审查者的全部变异与探针，并为每个带非平凡前提的登记定理构造了非空实例（均只依赖标准公理）。它还用 release 二进制复现了运行时的反例。

## 结论

规格审查：**拒绝**。范围复核：**修改后批准**。

CTX-R01 至 CTX-R08 的定义与 `src/context.rs`、`command::execute` 逐行一致，模块以警告为错误构建，53 个定理全部登记，版本 1 到版本 2 只有新增。拒绝来自 CTX-R09。

### 阻断项

**CTX-R09 与代码不符，`iterate` 不能表示它点名的方法。** 提案与模块都说迭代方法的错误只来自请求，定义域等错误发生在第一次迭代之前。代码并非如此：`solve_root` 的上限就是 CTX-R09 点名的 `NonlinearOptions::max_iterations`，它在循环的每一轮先计费，再求 Jacobian，求值报告的 `Indeterminate`、`OutsideDomain` 或 `UnsupportedValue` 错误经 `evaluation_stop` 原样返回。复现结果：对 `sqrt(x)` 在 1 处求根，上限 0 时得到 `stop: IterationLimit`，上限 1 或 2 时得到 `Indeterminate` 错误。约定 `public-api.md`、功能文档 `local-roots.md` 与 `Casxi.Spec.ResultStates`（`Rejection`、`trialStep`）都写明了循环内的求值错误。复核在 Lean 中证明了 `iterate_no_err`：没有截止、没有取消且额度足够时，对任意一步，`iterate` 都不报错，所以这些运行不是 `iterate` 的实例；`iterate` 的一步也不能计费或读状态。

### 主要意见

1. **`iterate_err` 几乎空真**（由阻断降为主要）。结论中的计费与运行无关，只要有一次观测不是取消就成立。把到达上限报告为错误的变体仍满足 CTX-R09 的全部登记定理。`iterate` 的定义本身规定了上限是状态，所以降级，但登记的定理没有陈述这一点。
2. **内层上限规则**（降为主要）。版本 2 之后，模块的文档注释把规则收窄为“其他选项字段的内层上限”，与代码和约定的“同一选项字段的上限即为外层该上限的状态”一致；但提案仍写无条件的规则，这一收窄也没有记录和独立复核。`liftInner_ne_ownCap` 因模块中没有产生外层自身上限的定义而按构造成立。
3. **`enterCommand`、`beginFrame` 与 `setFrameCost` 没有成功与拒绝的见证**，一律拒绝的规格也满足它们的条件定理，违反规格阶段“不能靠一律拒绝获得空真结论”的退出条件。定义本身正确，复核已构造见证，其中包括单独可容纳、但加上外层帧后超限而被拒绝的帧成本。
4. **额度耗尽前的第二次读时钟没有陈述**。该分支可达；删除它的变体保留全部 53 个陈述。
5. **“任意连续 64 次计费至少读一次时钟”没有陈述，且按字面不成立**：一次读时钟后，63 次小额计费加一次观测到取消的计费，共 64 次都不读时钟。限定后的形式成立，复核已证明：在已设截止、未观测到期时，连续通过取消检查且不读时钟的计费至多为当前余量，从有效状态出发至多 63 次。

### 次要意见

- “`ErrorKind` 没有迭代上限种类”所引的 `failure_cases` 只枚举规格自己的 `Failure` 类型。
- 规格层面只对部分操作证明了 `Valid` 与 `FramesFit` 的保持，其余在代码层面的义务中证明。
- 提案中 CTX-R01 与 CTX-R07 的例子没有见证。
- 过时措辞：“观测到的到期为终局”（重设截止会撤销）、CTX-R05 的入口（`with_command` 已改为成对的进入与离开）、“义务按 CTX-R01–R09 登记”（CTX-R09 尚无义务）、“规格只约束错误种类与位置”（位置由精化定理陈述）。

### 范围复核

23 项都有理由，登记的理由准确：

- 没有定理依赖格式化、`Arc`、原子量、`Instant` 或 `Environment` 的性质；消息不在任何定理中。
- 8 个 `decide +native` 公理各自只陈述一个字符串字面量长度的真界；没有可用的核内替代（Aeneas 已列为待办）。
- `Casxi.Models.Vector` 的 `pop` 与 `truncate` 与 Rust 文档、`models.json` 登记及资格比较一致，比较用例包括超出长度的截断与空向量的弹出。
- 五个帧定理的 64 位前提是必要的（有 32 位反例），由 `src/lib.rs` 的 `compile_error!` 使每个构建满足。
- 另有 5 个不透明的局部截断点不在 `impact` 的报告中，也都有理由。

要求修改三处记录：提案的“可信边界”一段与登记的目标不符（`Error::new` 已证明，`Observation.lean` 没有被导入，缺少向量模型、可信公理、无约束项、截断点与 64 位前提）；`execute_restores_depth` 的前提 `hinner`（内层执行不改深度）没有写明为什么真实程序满足它；向量模型的登记没有列出依赖它的定理。

## 后续

按规范，阻断项的修改是语义变化，需要规格版本 3 并重新审查。版本 3 的设计、实现与重新审查在 casxi-cas `verify/context-spec-v3` 与本仓库 `docs/cas-context-spec-v3` 进行，结果补记在本记录。cas/0.5/V00/T04 在版本 3 通过审查、cas/0.5/V01/T03 完成之前不结案。

## 版本 3 的审查

规格版本 3 在 casxi-cas `verify/context-spec-v3`（[PR #47](https://github.com/erthoaers/casxi-cas/pull/47)）与本仓库 `docs/cas-context-spec-v3` 完成，与版本 2 的差异逐项列在提案的“版本 3 的差异”一节。`Casxi.Spec.Context` 的登记定理由 53 个增至 143 个；版本 1 与版本 2 的陈述均未删除，只有迭代一节的陈述随形状改变，迭代一节以外的陈述逐字不变（由脚本比对）。

### 设计

- CTX-R09 的新形式：在 `Casxi.Spec.Context` 中推广 `iterate`。一次迭代是它依次做的计费与计费都成功后的结论（继续、给出结果或报告方法自身的错误），观测按计费编号；结论只由迭代值决定，这一适用条件写入模块与提案。四条与运行绑定的充要刻画给出各种结局及其结束状态，`characterised_iff` 证明只有 `iterate` 满足它们，因而“把上限报告为错误”“把请求失败报告为自身错误”等变体都违反登记定理。版本 2 的形状是 `Step.ofPure`。
- 内层上限：同字段例外写入需求，`liftInner` 带同字段标志，`Casxi.Spec.ResultStates.contextState_liftInner` 把标志与选项字段对应。外层边界可以把内层自身错误分类为外层计算的值（`liftInnerWith`），计费失败与上限不受分类影响；按错误种类的规则引用 `Casxi.Spec.ResultStates` 的边界定理。
- 其余裁定：第二次读时钟、按次计费的读取谓词与限定后的窗口（含夹有取消计费的形式与满足全部前提的见证）、命令与帧的刻画、拒绝种类与见证、规格层的不变量保持、需求例子的见证、`ErrorKind` 的义务 `error-kinds` 与变异、`chargeReadings_clockReadings`、措辞与可信边界的更正、`hinner` 前提的论证、向量模型的 `used_by`。设计以先前被中断的原型 A（推广 `iterate`）为基础；原型 B（经 `Casxi.Spec.ResultStates.Method` 陈述）未采用，因为 `Method` 不建模计费，无法把错误绑定到计费。

### 第一轮再审

- **对象**：casxi-cas `9832d78`，本仓库 `32200d5`；单目标收据 `TARGET_VERIFIED`。
- **方法**：两名审查者角度不同，互不可见：甲核对需求、代码、提案与范围变更，并用 release 二进制复现运行时行为；乙检查 Lean 的严格性、非空性，并逐个构造变体。复核者逐条反驳两份报告，重新编译全部探针（警告视为错误），并独立核对版本 2 的 14 项裁定。
- **结论**：规格 REJECT，范围 ACCEPT WITH CHANGES。版本 2 的 14 项裁定全部落实。
  - 主要意见 1 条：初稿写“内层运行的自身错误保持原样”，与 `trial_domain`、`halt_status`、`matrix_halt`、`defined` 以及 `Casxi.Spec.ResultStates` 矛盾。
  - 次要意见 8 条：适用条件与库外算子的前提；窗口定理比“不计入”的措辞窄；`clockReadings` 与 `chargeReadings` 无定理联系；“终局”措辞与未标注的减弱；重现的错误种类写错；其他自身上限的形式未引用；可信边界对返回性定理说得过宽；收据不是全量门且未绑定最终的 `models.json`。
  - 另有 2 条被驳回。
- **修改**：`3a744a3`、`5ec0e87`。新增 `liftInnerWith` 及其定理，登记夹有取消计费的窗口与命令、帧的轮询引理，在 `context-budget` 证明 `chargeReadings_clockReadings`，其余按裁定改文字与标签。完整检查 `cargo xtask check --slow` 在 `3a744a3` 上通过（`REQUIRED_TARGETS_VERIFIED`，50 个变异全部被拒绝）。

### 第二轮再审

- **对象**：casxi-cas `3a744a3`，本仓库 `5ec0e87`；方法同第一轮，另逐条核对第一轮的裁定。
- **结论**：规格与范围均 ACCEPT WITH CHANGES。第一轮的全部裁定已落实，没有主要以上的意见，门的收据与提交一致。次要意见 7 条：
  - 分类规则的种类部分只由 `Casxi.Spec.ResultStates` 陈述而未引用；
  - 库外算子前提的措辞过严，所附推论不依赖前提；
  - 余量重置与 63/64 的措辞；
  - 三个说明文字；
  - 窗口见证没有陈述定理的前提；
  - 拒绝的种类只由定义给出；
  - 提案“已证明的性质”一段未更新。

## 通过

- 第二轮要求的 7 项修改在 casxi-cas `b306223` 与本仓库 `bb6621e` 完成。修改包括：窗口谓词与“不读时钟”的等价，满足全部前提的两个见证，命令、帧、帧成本、临时量与整数的拒绝种类定理，引用 `Casxi.Spec.ResultStates` 形式的分类规则，以及措辞更正。
- 一名未参与审查的独立代理复核这 7 项，结论 ACCEPT WITH CHANGES，7 项均已落实且没有被削弱的陈述。它在 Lean 中确认，只被空列表满足的窗口谓词变体、在深度上限处报 `DeadlineExceeded` 的变体都被登记陈述拒绝。它另提出两处措辞不一致，已在 casxi-cas `d956e27` 与本仓库 `908eb1c` 修正。
- 门：
  - `b306223` 上 `cargo xtask check --slow` 通过，`REQUIRED_TARGETS_VERIFIED`，收据 `20261018T044300Z` 为 `CURRENT`，50 个变异全部被拒绝；
  - 最终提交 `d956e27` 只改 Lean 说明文字，其上重跑 `cargo xtask check --slow` 通过（干净工作树，`REQUIRED_TARGETS_VERIFIED`，收据 `20261018T052225Z` 为 `CURRENT`，50 个变异全部被拒绝），经 [PR #47](https://github.com/erthoaers/casxi-cas/pull/47) 合并为 `f946630`。
- 审查原始结果（JSON）与探针保存在本机的 casxi-cas 交接产物目录 `handoff/2026-10-16-context-spec/ctx-v3-review/`，不入库。
- 规格审查至此完成；cas/0.5/V00/T04 仍待 cas/0.5/V01/T03 的实现审查后结案。

## 结果状态规格的补充与审查

cas/0.5/V01/T03 精化 `Casxi.Spec.ResultStates` 时，在 casxi-cas `verify/result-states` 上给该规格补了一节，补充部分按规范先做规格审查，再做证明；实现审查见 [结果状态边界的精化证明](2026-10-18-result-states-proofs.md)。

### 补充的内容

- `80b7d8a`：新增“积分的输出时刻”一节，定义 `between`、`timesOrdered`、`invalidOutputTimes`、`checkOutputTimes`、`previousTime` 与初值触限的灵敏度积分 `sensitivityCapped`，登记 7 个定理（135 增至 142）；文件头改写边界函数清单。对应代码 `check_output_times` 在 `148cf63` 中改为按下标遍历，行为不变。
- 规格只有新增，`git diff` 显示既有声明之外只改了文件头两段。

### 第一轮审查

- **方法**：两名审查者互不可见：甲核对文档、测试与代码，乙检查 Lean 的严格性并逐个构造变体；复核者逐条反驳并重编译全部探针（警告视为错误），另设失败的对照编译。
- **结论**：REJECT。新增定义与代码、`ivp.md`、`sensitivity.md` 和固定的测试一致，公理只有 `propext` 与 `Quot.sound`，142 个定理全部登记。
- **主要意见（A1）**：灵敏度积分的初值触限分支只检查输出时刻，跳过了积分随后对“每个分量容差非零”的检查。于是零容差的无效请求在初值触限时得到状态 `EvaluationLimit`，不触限时得到 `UnsupportedValue`，违反 `docs/api-changes.md` 的“触限且无效的请求仍是错误”与 `public-api.md` 的错误含义；补充还删掉了原先“求值之后的请求检查不建模”的免责句，使规格把这一行为写成了契约。复核者用 `sensitivity` 的 ex6 选项复现了两种结局。
- **次要意见**：B1 见证没有固定反向区间的远端与零长度区间；A2/B2 文件头把 `checkOutputTimes` 列为“无循环、被调用者全部不透明”的边界，实际是对有理数比较的循环；A3 文件头把 `certification_end` 与 `certifyStep`、`fit_end` 与 `dynamicFitEnd` 对应，代码只对应其中部分分支。

### 修改

裁定给出两种改法：写明前提并报告冲突，或修正生产代码。按已有文档的约定选后者：

- `4997a22`（生产修正）：触限分支按积分的顺序先检查增广系统的容差，再检查输出时刻；`OdeOptions::tolerances` 改为 `pub(super)`。ex6 测试与新命令行用例 `sensitivity-solve-zero-tolerance-after-a-capped-initial-value` 去掉修正后都失败；`docs/api-changes.md` 与 `sensitivity.md` 同步。未触限路径不变。
- `370a6b3`（规格）：新增 `withoutTolerance`、`zeroTolerance`、`checkTolerances` 及其定理，`sensitivityCapped` 增加容差输入并先查容差；补齐见证；文件头把输出时刻检查单列为循环，按分支描述认证结束的对应，恢复免责句；`dynamicFitEnd` 写明另一点上的最后求值只规定错误种类。登记定理增至 147 个。
- `f5650b1`：提取 `fit_end` 时误把它插在 `inner_stop` 的文档注释与函数之间，移回。

### 复审

- **方法**：两名审查者分别核对生产修正与 A1、Lean 严格性与 B1、A2/B2、A3；复核者同上。
- **结论**：ACCEPT WITH CHANGES。四项意见全部解决：触限分支检查的分量恰为积分检查的 `n + nk` 个，新增结局只有零容差的 `UnsupportedValue`；`sensitivityCapped_cases` 唯一确定定义，见证固定检查顺序并否定各个错误变体；147 个定理全部登记，`sensitivityCapped_cases` 另用 `Classical.choice`，在允许范围内。
- **次要意见 4 条**，在 casxi-cas `6ce3d7d` 与 `5d1a056` 修正：`api-changes.md` 的命令行段落与动态拟合未提容差检查；没有测试固定“先容差后输出时刻”的顺序；文件头第四条、积分一节与对应关系一节仍写“每个旧错误都对应一个状态”而无例外；`missingEvaluation` 的说明与 `dynamicFitEnd` 的新限定矛盾。
- 这 4 项修正经一名未参与审查的代理复核：RA1、RA2、RA4 已解决，RA3 的文件头与积分一节已解决；对应关系一节把触限且无效的灵敏度请求写成“唯一的例外”，与同节证明的另外三处变化（`minimumNorm_changes_iff`、`innerStop_changes_iff`、`noiseEnd_changes_iff`）矛盾。casxi-cas `8e15d85` 按复核者给出的措辞改为列出全部例外，并补正 `api-changes.md` 表前的引导句与 `fitting.md` 的内层上限一段，只改说明文字。
- 审查原始结果保存在本机交接目录 `handoff/2026-10-16-context-spec/rs-spec-review.json` 与 `rs-spec-change-check.json`，不入库。

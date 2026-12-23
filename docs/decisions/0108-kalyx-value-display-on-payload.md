---
kind: adr
date: 2026-12-22
status: accepted
projects: [kalyx]
relations:
  - {type: revises, adr: ADR-0102, part: "决策 1（DP01）选定项 A 的一句：经静态 KindDescriptor 表登记留位标记与显示/判等/编码钩子"}
concludes: [OD-C78, OD-C79]
basis: [progress/history/kalyx/2026-12-21-f03-t00-close.md]
---

# ADR-0108：kalyx 非集合值种类的显示函数放在载荷接口上（修订 ADR-0102 决策 1 的一句）

- 日期：2026-12-22（America/Los_Angeles）；负责人的决定作于同日。
- 编号：0108，由 kalyx 项目会话从台账领取。写作时 main（`koine@457c01218`）上最大的编号是 0107。
- 状态：已采纳。负责人 2026-12-22 批准本文的文字（OD-C79，回答文件 `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T0310Z.json`，SHA-256 `cbe606142a5b23a21888af561c02fac279544bd7dfdbdf3c3722eb229233cd19`，不入库）。标“负责人已定”的直接来自 OD-C78 第 1 题；标“设计定”的是写作时的选择，随本文一起批准。
- 后续变更：暂无。
- 依据：`artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T0248Z.json`（SHA-256 `5c7e3c9dfebddc883f38f4cee0cb045c9b08ae33c8c6ac1338ae3c713aa1aa18`，不入库）第 3 题，登为 OD-C78 第 1 题，选推荐项“放在载荷接口上”。选项说明：“与已合并的代码一致，改动最小，也不影响要做形式化证明的部分。需要另写一份短 ADR，说明 ADR-0102 的这一句以此为准；写好后仍请您批准。”第 2 题（`kalyx/0.3/V04/T01` D3 的补写）由同日的计划变更记录承接。已合并的判等、描述符与留位由 `kalyx/0.3/F03/T00` 交付，见其[关闭记录](../../progress/history/kalyx/2026-12-21-f03-t00-close.md)。
- 关系：修订 [ADR-0102](0102-kalyx-0.3-value-model-and-encoding.md) 决策 1 的一句，它的正文不改，页首注记随本 PR 加入。
- 基线：`kalyx@afd337d21`；下文没有写仓库的路径都在这个提交上。
- 公开性：本文在私有仓库中；写进 kalyx 的文字只写接口，不写本文与决定的编号。

## 背景

1. ADR-0102 决策 1 的选定项 A（负责人以 OD-C46 A1 选定）写“非集合原子经静态 `KindDescriptor` 表登记……留位标记与显示/判等/编码钩子”（`koine@457c01218:docs/decisions/0102-kalyx-0.3-value-model-and-encoding.md:52`）；值模型契约照写（`kalyx@afd337d21:docs/components/value/contract.md:102–107`）。
2. 已合并的代码不是这样：
   - 判等是载荷接口 `AtomPayload` 的方法 `stored_eq` 与 `value_equal`（`kalyx@afd337d21:src/value/atom.rs:44`、`:54`）；
   - 编码按种类标签分派（`kalyx@afd337d21:src/encoding.rs:156–166`）；
   - `KindDescriptor` 只有 `name`、`tag`、`origin`、`has_input_syntax`（`kalyx@afd337d21:src/value/kind.rs:85–90`），留位另在 `RESERVED_SLOTS` 表（同文件 `:359`）；
   - 统一的显示入口还没有写。
3. 这处出入登为 CD-122（中），写显示之前要定以哪边为准。

## 决策

1. **显示函数是 `AtomPayload` 的方法**（负责人已定，OD-C78 第 1 题）。它与判等同处。它是必需方法，没有默认实现，漏写的种类编译不过（设计定）。集合的载荷 `Costed`（`src/value/atom.rs:260`）因此也要实现；集合的显示由集合核以显式栈遍历。载荷的方法不得回调 `Value::display`，否则又会按嵌套深度用本机栈递归（设计定）。
2. **编码照现在按标签分派**（设计定）。种类要有编码时，由写它的任务在编码器中加一支，代价见“理由”第 2 条。
3. **描述符只留静态信息**（设计定）：上面四个字段，不放函数；留位仍在 `RESERVED_SLOTS`。
4. **ADR-0102 决策 1 的这一句以本文为准**（负责人已定，OD-C78 第 1 题；其中编码与留位两点设计定）。该决策的其余部分不变：静态描述符表、无 `dyn` 的集合核、隔离的适配模块、4 个留位。

## 理由

1. 描述符所在的 `src/value/kind.rs` 在可证明子集的模块清单中（`docs/components/value/contract.md:949–958`），`src/value/atom.rs` 不在（同页 `:960–963`）。钉住的提取工具不支持函数指针：资格用例 `function-pointers` 的预期是 `rejected`，诊断写“Function pointers are not supported yet”（`verification/qualification/cases.json:707–725`）。放在载荷上，就不必在受检的模块中加函数指针。
2. 新增种类时，登记、构造、判等与显示只需登记描述符并实现载荷接口；要编码的种类另要改编码器内部的两个枚举 `CoveredKind`、`Payload`（`src/encoding.rs:70–80`）与各处分派。它们只列编码已覆盖的种类，不是 `kalyx/0.3/F03/T00` D1 所说的值种类中心枚举；这是照现在的做法要付的代价。
3. 改动最小：不迁移已合并的判等，也不改描述符的规格（`verification/Kalyx/Spec/Value/Kinds.lean:103–112` 同样只有这四个字段）。

## 不采纳的方案

- **B：照 ADR-0102 原文放进描述符**（OD-C78 第 1 题的另一项）。要在受检的 `kind.rs` 中加函数指针，已合并的判等也要迁过去，`kalyx/0.3/F03/T02`、`kalyx/0.3/F03/T03` 的改动都变大。

## 影响

- **`kalyx/0.3/F03/T02` 批 1**：加这个方法，现有的 5 个生产实现与 4 个测试实现同改；值模型契约的描述符一句（连同“留位”一项）与 `AtomPayload` 一行随改。CD-122 由该批的记录以 `resolves` 处置；本文只定位置，不处置它。
- **`kalyx/0.3/F03/T03`**：迭代器载荷实现同一方法。两行谁后合并，谁补上。
- **以后新增值种类的任务**：照此实现显示方法。
- **`kalyx/0.3/F03/T00`**：已勾的判据不重开。
  - D1 要求新增种类不改中心枚举：照旧成立。演示测试的载荷（`src/value/tests.rs:195`）多写一个方法，不改任何枚举。
  - D3 要求含 `dyn` 的模块不进清单：方法加在本来就排除的 `atom.rs`，清单不变。
  - D6 要求公开类型与规格的对应表：描述符一行不变，`AtomPayload` 一行照上文补上显示；规格与等级 A2 不变。
- **krepi、kosmo**：不受影响，不需会签。两库（`krepi@d9b5256a5`、`kosmo@611f5992b`）都没有引用这两个名字；kosmo 依赖 kalyx 0.1.0，而 `v0.2.0` 还没有这个接口。会签过的 `Outcome` 访问器不动。

## 复核条件

- 提取工具支持函数指针与 `dyn`，并且要证明显示或判等的分派。
- 需要只凭种类、没有值就取得显示函数。
- 要让库外的种类也有编码：那时重看决策 2。

复核结论写入新的 ADR，不追改本文。

## 执行与证据

本文单独一个 koine PR，只记录负责人决定，不计入任务预算；不随附历史记录，因为没有改任务行，也没有任务的批次在此合入。`concludes` 与记录的 `resolves` 都只能列整号，所以本文与承接第 2 题的计划变更记录都列 OD-C78，各管哪一题以正文为准。

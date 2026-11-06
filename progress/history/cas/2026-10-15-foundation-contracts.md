# 2026-10-15 CAS 地基契约、性质测试工具与代码形状资格（cas/0.5/F01–F03 起步）

用户要求开始推进 cas/0.5/F01–F03 与 cas/0.5/V02–V04。按 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#功能任务与验收依赖)，三个功能里程碑都从契约任务开始：cas/0.5/F01/T00（系数域契约）、cas/0.5/F02/T00（记录模式与判定标准）、cas/0.5/F03/T00（求值框架契约），随后是 cas/0.5/F01/T01（性质测试工具）。实现任务 cas/0.5/F01/T02、cas/0.5/F02/T01 依赖这些契约，cas/0.5/F03/T01 还依赖 cas/0.5/F02/T01；证明任务 V02–V04 的 T01 要提取这些实现，因此本次只为它们做代码形状的资格回归。本记录是执行记录；契约正文、测试与资格用例在 casxi-cas。

## 范围

- casxi-cas：第一批在工作树 `worktrees/casxi-cas/foundation-groundwork`、分支 `feat/foundation-groundwork`（自 `main@ddd56cb`），四个提交 `133e463`、`2922115`、`07ad783`、`fe825c3`，经 [PR #33](https://github.com/erthoaers/casxi-cas/pull/33) 合并（`5b93413`）。第二批在工作树 `worktrees/casxi-cas/foundation-tests`、分支 `test/foundation-groundwork`，变基到 `5b93413` 后的两个提交 `04d566b`（资格用例）与 `b309112`（性质测试），经 [PR #34](https://github.com/erthoaers/casxi-cas/pull/34) 合并（`548c4f7`）。两个 PR 均由代理在检查通过后按用户授权自行合并。
- 本仓库：工作树 `worktrees/casxi-build/cas-foundation-groundwork`、分支 `docs/cas-foundation-groundwork`（自 `main@990a83e`）：三份提案的契约对应、CAS-NUM-001 版本 2、本记录与状态页。
- 并行工作：另一会话同时在 casxi-cas 的 `iteration-states`（cas/0.5/F00/T03，迭代上限改为结果状态，未提交的改动已覆盖 `src/numerical/elementary.rs`、`src/error.rs`、数值功能文档、`docs/conventions/public-api.md` 与 `docs/api-changes.md`）与 `verify-context`（cas/0.5/V01）工作。本次不改这些文件，也不改 `verification/legacy.json`；契约引出的、落在这些文件里的改动列在“协调事项”。
- 方式：先用四个只读侦查代理梳理三份单变量实现、函数知识的分布、数值内核与流程规则；每份交付物由一个作者代理完成，再由一个独立审查代理对照代码、计划与规格反驳，最后由作者修订。

## 契约（cas/0.5/F01/T00、F02/T00、F03/T00）

三份契约都是 casxi-cas `docs/conventions/` 下的规则页（沿用 cas/0.5/F00/T00 的 `public-api.md` 先例），各带“当前偏差”表与“规格对应”表，后者把契约条款对应到 Lean 定义与定理名，并列出规格未覆盖的条款；页面里不出现里程碑、需求或提案编号。三页从 `CONTRIBUTING.md` 与 `docs/architecture.md` 链入。

- `coefficient-fields.md`（系数域，约 770 行）：术语；已实现的域（有理数、模数小于 $2^{32}$ 的机器字素域、带嵌入的数域、三种单变量存储形式、多元环与单项式序、一元与受限多元有理函数、作为矩阵标量的实与复代数数）与计划中的域；零与单位约定；规格错误种类到 `ErrorKind` 的映射与四条优先级（描述现行代码：计费、取消与输入复验可能先于定义域检查失败，素域除法例外地先查除数）；父结构按定义数据判等，`Arc::ptr_eq` 快路径只改变计费；同态图边表及需要交换性测试的平行路径；三值判零与主元规则；记账规则（计费先于增长、结果与计费不依赖限额）；共享单变量接口的规则（实现者钩子承担全部计费与报错，素域实现委托已证明的 `finite::Field` 函数而不复制）；性质测试义务。审查提出两个阻塞问题（两类有理函数的条件规则写成同一条；素域零除数在偏差表与“行为保持”之间自相矛盾），修订后定为：共享接口落地时素域零除数改报 `DivisionByZero`、消息为 `zero finite-field divisor`、仍在任何计费之前检查，这是共享接口唯一允许的 crate 内部行为变化，公开操作到达不了这条分支，因此不进 API 变更。
- `function-registry.md`（函数记录，约 660 行）：注册表是编译期静态数据，每个注册名一个标识，未注册名是语法错误；身份字段；六项内容（带定义域与割线的节点、特殊值与对称、导数、级数与渐近展开、带包络的数值求值、连接规则）各自的字段、今天的知识所在与对应的 Lean 事实形式；判定标准（槽位填写或以理由标为不适用或未实现并列入审查清单，Mathlib 约定值永不可登记，无证明的事实不进入已验证集合）；现有函数的基线填写表；DLMF 为规范来源并列出偏离。注册表与规格的键一致，共 11 条（`sqrt` 与 `rootn` 分开，现有的 `Root(2)` 显示为 `sqrt`）；次数参数在解析层不是自然数字面量时报语法错误，规格的调用层对非自然数次数报定义域错误，两层都写明，把次数改为普通参数列为偏差。
- `numerical-evaluators.md`（求值框架，约 590 行）：验证顺序；结果划分（包络对每个输入点包含精确值；方法自身的迭代上限是结果状态，`main` 上仍是 `IterationLimit` 错误，按 `docs/api-changes.md` 已登记的“Iteration limits (planned)”列为偏差，不引用另一会话尚未合并的内部类型；无法判定的映射；定义域错误；资源错误优先于任何状态）；方法区域与分派（适用、不适用、待定）；误差界表示（部分和、非负或对称尾界、向外舍入、停止规则 $\mathit{tail} \le 2^{-\mathit{bits}-4}$）；级数步约定（恰好 `maximum` 次检查，上限为零立即停止，与代码一致）；精度不足从不是错误或求值器停止，只是评估结果；方法回显只在 crate 内部；记账（每一步至少计费一次，具体数量不属于契约）；各类求值器的余项界及推导要点；改动内核时必须提供的差分证据。

### V04 规格版本 2

`Casxi.Spec.Enclosures` 与代码有三处不一致，契约按代码裁定后规格随之修改，[CAS-NUM-001](../../../docs/proposals/cas-numerical-evaluation.md) 升为规格版本 2：级数步恰好检查 `maximum` 次、上限为零立即停止；指数函数按代码顺序逐端点检查数值大小（先算下端点）；每一步至少计费一次而不是恰好一次，余项可为非负或对称、部分和可为区间。新增 25 个定理（共 157 个）并登记，其余定理名保持不变。版本 2 还记录了几项设计决定：方法回显只在 crate 内部；允许提高内部精度，但初始保护位尚不按损失位数选择；一次请求内可复用常数；注册表的数值槽位只挂一个分派器，方法列表放在求值器模块；新增“不适用”状态；无法判定是结果状态；以及差分证据规则。其中方法回显与槽位安排偏离研究文档 X3 的设想，已在提案中写明，需要用户确认。

## 性质测试工具（cas/0.5/F01/T01）

在 crate 内部建立 `#[cfg(test)]` 的测试框架（共享接口尚不存在且是 crate 私有的）：测试专用的 trait 只含契约规定的元素与单变量运算，泛型检查覆盖环与域公理、规范形（对照独立模型：小有理数与剩余用 `i128`/`u64` 运算，数域用嵌入处求值）、判零可靠性、带余除法、首一 GCD 与 Bezout 等式、Leibniz 法则、幂与求值、同态律与契约列出的平行路径交换（另加组合路径 $\mathbb{Q} \to \mathbb{R} \to \mathbb{C}$ 与 $\mathbb{Q} \to K \to \mathbb{C}$），以及逐预算扫描的记账检查。三个适配器分别作为有理数、数域与素域模块的测试子模块，走真实代码路径；素域适配器直接调用已证明的 `Field::add`、`sub`、`mul`、`inverse`，`finite.rs` 只增加一行测试模块声明。crate 内部的生成器与集成测试的 `tests/support` 相同（同一 LCG 与种子报告），`docs/conventions/testing.md` 记下这条约定。

- 规模：36 个常规测试与 3 个 `#[ignore]` 慢测试；常规约 13.6 万个生成用例（素域 31 以下全部素数的三元组穷举与 65521 的全部逆元），慢测试约 21.9 万个；debug 约 8 秒，release 不到 1 秒。
- 有效性：作者与审查者在临时副本中注入了 23 个变异（适配器错误、忽略移位、不覆盖已有系数、生产代码 `NumberField::reduce` 的边界差一等），全部被检出，没有测试挂住。
- 没有发现生产代码缺陷。观察到两点：私有的 `NumberField::inverse` 在计费之前判零（公开的 `FieldElement::divide` 先计费，公开行为没有偏差），共享接口的数域求逆钩子需要定下检查顺序；无内容约化的 Euclid 算法在数域上系数膨胀较快，默认 `max_integer_bits` 下较大输入会报 `ResourceLimit`。
- 契约偏差表中“性质测试工具”与“平行路径交换测试”两行随之删除。

## 代码形状资格（为 V02–V04 的 T01 准备）

在资格回归中新增 29 个用例（共 55 个），用固定版本的 Charon/Aeneas 检验三份契约为后续代码规定的写法，结论如下：

- 系数域接口：带关联类型的 crate 私有 trait、子 trait、默认方法、以 `&self`、元素引用与 `&mut` 计量参数为参数并返回 `Result` 的方法、单循环加 `?` 与 `break` 的泛型算法都能翻译；子模块中委托私有固有方法的实现翻译为对同一生成定义的调用，已证明的素域函数可以直接复用。泛型证明一次覆盖全部实现。有理数实例会引出 27 个 `num-bigint`/`num-rational` 外部函数；`BTreeMap` 的 `iter`、`next_back`、`entry` 与 `last_key_value` 以外部声明翻译，`iter().rev()` 不能类型检查。循环之前经 `match` 提前返回会被拒绝，入口检查须放在调用者或只用 `?`。
- 函数注册表：契约原写的 `&'static str` 名称、`match` 返回 `&RECORDS[i]`、返回字符串字面量与函数指针都被拒绝；可行的写法是由 `Copy` 记录组成的静态数组，名称为零填充的定长字节数组加长度，按字节比较的下标循环查找，`record(id)` 返回副本。这样提取出的表是普通 Lean 数据，不含字符串字面量，因而不引入 `decide +native` 公理。契约已据此修改。
- 级数求和器：带 `&mut self` 钩子、在单个 `while` 循环中以 `?` 调用并经 `From` 转换错误的泛型 trait 能翻译，步进、停止、上限与零上限的泛型引理一次证明。
- 另外发现：同一证明模块不能同时导入两个含同名枚举的生成模块，日后组合两个都提取 `ErrorKind` 的目标时需要注意。

资格回归以 QUALIFIED 通过，新增的 Lean 证明模块只依赖标准公理；代码形状表与三份契约记录了这些结论。

## 结果

- 第一批：在 `fe825c3` 的干净工作树上 `cargo xtask check` 九步通过（收据 `artifacts/validation/20261015T123556Z`）；门运行 `20261015T123906Z` 为 `REQUIRED_TARGETS_VERIFIED`，995 个登记的规格定理只依赖标准公理，prime-field 的 4 个变异负例被拒绝。
- 第二批：在 `b309112` 的干净工作树上 `cargo xtask check --slow` 九步通过（收据 `artifacts/validation/20261015T140928Z`，debug 测试含忽略项共 933 个）；门运行 `20261015T141338Z` 为 `REQUIRED_TARGETS_VERIFIED`，资格回归 55 例 QUALIFIED，规格定理与 prime-field 变异负例同上。

## 决定与协调事项

- 需要用户确认的设计决定：CAS-NUM-001 版本 2 中偏离研究文档 X3 的两项（方法回显只在 crate 内部；数值槽位只挂分派器）；注册表名称改用字节数组（为提取所需）；共享接口中素域零除数改报 `DivisionByZero`。
- 另一会话的文件里待做的两处（本次未改）：`docs/conventions/public-api.md` 的偏差表应补一行“无法判定在规格中是结果状态，而 `RealBall`/`ComplexBall` 的方法与其上的公开方法返回 `Indeterminate` 错误”；`docs/features/numerics/elementary-enclosures.md` 应把级数的“terms”改为“steps”并链接契约。
- V02/V03 的 T01 还需要新的库模型：`BTreeMap` 的迭代与 `entry` 系列、有理数实例引出的 `Ratio`/`BigInt` 函数，以及解析器把名称交给字节数组注册表时的 `str::as_bytes`。
- 四个旧单元测试仍自带生成器（`src/number/dyadic_tests.rs`、`src/numerical/dyadic_tests.rs`、`src/equations/real_roots/sign/tests.rs`、`src/algebra/factorization/finite_storage_tests.rs`），按新约定在下次改动时迁移。
- 没有同步 Linear。

# CAS-ENC-001：稳定值编码的规格

- 稳定提案 ID / 规格版本：`CAS-ENC-001` / 2；修改语义时递增版本并描述差异。版本 1（`Encoding.lean`，97 个登记定理）经 2026-10-18 独立再审为不接受；版本 2 逐条回应再审的 15 项裁定，差异见下文“版本 2 的差异”。版本 2 的独立再审（同日）结论为接受附修改，11 项次要裁定所要求的修改已写入，修改复核要求的四处修改也已写入，见“版本 2 的再审与修改”。
- 责任仓库 / 支持配置：
  - 责任仓库为 casxi-cas。
  - 64 位主机：`usize` 与 `u64` 的上限为 $2^{64} - 1$，`max_degree` 为 `u32`，两个机器字为 16 字节。
  - `size_of::<Rational>()` 为 64 字节（`num-rational` 0.4.2 的 `Ratio<BigInt>`，`num-bigint` 0.4.8）。矩阵的分配上限因此是 $\lfloor (2^{63} - 1) / 64 \rfloor = 2^{57} - 1$ 个格。
  - 环境版本号为 `u64` 计数器；字节为 `0..255`；字符串是 Unicode 标量值序列，以 UTF-8 写出。
- 对应 CAP / 功能任务 / 证明任务：
  - 功能：`cas.environment.sessions`、`cas.core.exact-arithmetic`、`cas.algebra.polynomials`、`cas.linear-algebra.exact-matrices`。稳定编码本身由 cas/0.5/F07 新增，不单独对应 CAP。
  - 功能任务 cas/0.5/F07/T00–T08；证明任务 cas/0.5/V08/T00–T03。
  - 验收依赖 cas/0.5/V02/T00（有理数、位宽与计费）与 cas/0.5/V06/T00（字符串、列表、成本与环境）。本规格只复用 V02 的分数及其解释、`ratBits` 与 `chargeMany`；V02 的修订（CAS-FIELD-001 版本 2）合并后须重新核对这些定义，cas/0.5/V08/T00 在 V02/T00 结案之后才能结案。
- 提案工作状态：IN PROGRESS。
  - 版本 2 改写 casxi-cas 的 `verification/Casxi/Spec/Encoding.lean`。它的独立规格再审（2026-10-18）结论为接受附修改（ACCEPT WITH CHANGES，11 项次要裁定）；修改已写入本提案与 `Encoding.lean`；修改复核结论同为接受附修改，所要求的四处修改也已写入（见“版本 2 的再审与修改”）。规格经 casxi-cas [PR #51](https://github.com/erthoaers/casxi-cas/pull/51) 合并（`9c108ee`）；cas/0.5/V08/T00 待依赖的 cas/0.5/V02/T00 结案并重新核对复用的定义后结案。
  - 编码器、解码器、内容摘要与快照格式的实现属于 cas/0.5/F07，提取与精化证明属于 cas/0.5/V08/T01–T03（原子在 T01–T02，存储值的结果类别与快照在 T03）。
  - 证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：
  - casxi-cas 功能文档：
    - `docs/features/environment/sessions.md`：名称语法与 `max_input_bytes` 第 198–200 行，字节序第 201 行，“1×1 矩阵也不是标量”第 236 行，修改与失败第 272–283 行，限额表第 324–328 行，逻辑成本第 331–338 行，接收方重验第 343–347 行，计费约定第 351–352 行，确定性第 356 行。
    - `docs/features/core/exact-arithmetic.md`：字面量位数预检后仍须精确适合第 111–114 行，增长预检与 `2^4094` 第 115–124 行，重用时按接收方 `max_integer_bits` 重验第 128–130 行，ex5 第 157–161 行。
    - `docs/features/core/context.md`：计费量不是稳定的性能 ABI，第 143–147 行。
    - `docs/features/algebra/polynomials.md`：变量名属于相等、没有从系数构造的公开构造器第 222–224 行，只存非零系数第 323–325 行，变量须是标识符第 329–330 行，接收方重验的字段第 371–375 行。
    - `docs/features/linear-algebra/exact-matrices.md`：形状属于相等第 314–315 行，`from_row_major` 与分配上限第 318–324 行，接收方重验第 383–385 行，维数、格数与显示估计第 388–399 行，环境中的存储成本与每值限额第 412–418 行。
  - 生产代码：
    - `src/context.rs`：`Limits` 字段第 18–53 行，默认值第 55–84 行，`bits` 第 515–521 行。
    - `src/number.rs:45-47`（`validate`）；`src/expression.rs:86-92`（`valid_symbol`）。
    - `src/environment.rs`：`Value` 枚举第 192–298 行，`define` 第 376–428 行，`check` 第 522–535 行，`check_name` 第 903–917 行，`check_capacity` 第 919–930 行。
    - `src/environment/encode.rs`：`Arena` 的成本第 34–114 行，`Value::check` 第 315–415 行，`environment_cost` 第 431–548 行。
    - `src/linear_algebra/matrix.rs`：`from_row_major` 第 43–58 行，`validate` 第 194–212 行，`check_shape` 第 229–240 行，显示估计第 242–284 行；以及 `matrix/storage.rs:7-35`。
    - `src/algebra/polynomial.rs:207-230`（`insert`）与 `polynomial/algorithms.rs:67-82`（`check_input`）。
  - 现有 `src/environment/encode.rs` 的 crate 内部 `Arena` 只在内存中构造表达式节点，不是序列化。
  - 依赖规格：
    - `Casxi.Spec.Collections`（[CAS-COLL-001](cas-collections.md)，已接受）。
    - `Casxi.Spec.Fields`（[CAS-FIELD-001](cas-coefficient-fields.md)，修订中，只复用会保留的定义，见下文）。
  - [0.5 阶段计划](../../plans/cas-0.5.md#cas05f07-稳定值编码)对 cas/0.5/F07 与 cas/0.5/V08 的要求，见第 194–202 行与第 330–333 行。
  - [ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。

## 需求与非目标

下表给出使用者可观察的成功与失败、边界输入与见证。版本 2 的第一批数据型有三类：
- 原子：有理数、单变量多项式与精确矩阵；
- 字符串；
- 列表。

原子的接收方限额与功能文档、生产代码中的接收检查逐项一致。字符串与列表在生产代码中还没有对应的类型（库的 `Value` 枚举中没有它们），它们的规则只以 V06 与 `sessions.md` 为依据。

规格的接受集合由往返与可靠性两条定理唯一确定（`decode_eq_ok_iff`），所以只经受检构造器的解码器可以精化它。拒绝的种类由解码器定义中的检查次序确定；这个定义就是精化目标，ENC-R12 的次序定理检验它；种类到库错误的映射是义务 1。

非目标与承担者：
- 其余数据型与结果型：cas/0.5/F07/T05；
- 版本兼容规则：cas/0.5/F07/T02；
- 具体计费量：随实现确定（契约第 38 行），规格只要求计费表不依赖 `maxWork`，并给出成功条件；
- 摘要算法的选择与抗碰撞性：列入可信边界。

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| ENC-R01 | **分类与同值**<br>每个存储值属于三类之一：数据型、解码后可廉价重验的结果型、不可廉价验证的结果型。<br><br>**第一批数据型**<br>（1）原子：有理数、单变量多项式、矩阵。原子是 V06 `Collections.Value α` 的参数 α，规格中称 `Atom`。它不是会话意义上的“标量”：`sessions.md:236` 规定 1×1 矩阵也不是标量。<br>（2）字符串（`List Char`）与列表。它们就是 V06 的同名构造：规格给出到 `Collections.Value Atom` 的单射，证明其像良构；逆映射把元组、记录、关联表与数组映为“无”。V06 的二维数组是另一类值，随 F07/T05 加入。<br><br>**同值**<br>以 Mathlib 的解释定义：`Same v w` 当且仅当 `interp v = interp w`。<br>（1）有理数解释为 $\mathbb{Q}$ 中的数（V02 的 `Fraction.interpret`）。<br>（2）多项式解释为变量名加 $\mathbb{Q}[X]$ 中的 $\sum c_i X^{d_i}$。<br>（3）矩阵解释为形状加 `Matrix (Fin r) (Fin c) ℚ`。<br>（4）字符串解释为字符序列，列表逐项解释。<br><br>**规范形**<br>（1）有理数：既约且分母为正的分数，零为 $0/1$。<br>（2）多项式：合法标识符的变量名，加次数严格递增、系数非零的项表。这是稀疏表示，与库只存非零系数一致。<br>（3）矩阵：形状加行主序的项，项数等于形状之积，含没有项的形状。<br>（4）字符串与列表按构造规范，列表逐项。<br><br>同值当且仅当规范形相等；规范值上同值就是相等。<br><br>**结果型的同值**：类别相同且证书（载荷）同值。这是占位定义，F07/T05 逐类替换并递增本规格版本，例如以两个不同隔离区间表示的同一个根。 | **正例**<br>- `x` 的项表 `[(0, 1/2), (1, 0)]` 与 `[(0, 1/2)]` 同值且编码相同。<br>- 项 `(1, 1)` 的解释是 $X$，不是常数 $1$。<br><br>**反例**：以下各对不同值，编码也都不同：<br>- $1 \times 1$ 矩阵 `[1/2]` 与有理数 $1/2$；<br>- $0 \times 3$ 与 $3 \times 0$ 矩阵；<br>- $x/2$ 与 $y/2$。 | F07/T00 的分类表；`Value` 的全部变体逐一归类后，由 F07/T05 扩展 | **规格**：`Atom`、`Value`、`Ident`、`Value.toCollections`、`Value.ofCollections`、`Meaning`、`Value.interp`、`termsPoly`、`matInterp`、`Same`、`Canonical`、`canonicalize`、`Kind`、`Stored.Same`<br><br>**定理**：`toCollections_injective`、`ofCollections_toCollections`、`toCollections_ofCollections`、`wellFormed_toCollections`、`coeff_termsPoly_of_mem`、`termsPoly_injective`、`matInterp_injective`、`canonical_canonicalize`、`canonicalize_of_canonical`、`interp_canonicalize`、`interp_injective`、`same_iff_canonicalize`、`same_iff_eq`、`exists_canonical`<br><br>**见证**：`same_witness`、`poly_var_witness`、`shape_witness`、`meaning_witness`<br><br>目标 `stable-encoding` 由 cas/0.5/V08/T01 登记，原子的精化定理属于 cas/0.5/V08/T02；存储值的结果类别与快照的精化属于 cas/0.5/V08/T03 | F07/T08 的每类往返测试与固定向量（待建） |
| ENC-R02 | **编码器**<br>编码器对任何值都有定义：先规范化再写出。因此：<br>- 同值的两个值编码逐字节相同；<br>- 编码相同蕴含同值，即编码相同当且仅当 Mathlib 解释相等；<br>- 规范值上编码是单射；<br>- 三种编码器写出的每个数都小于 256。<br><br>存储值同理：同值的存储值编码相同；编码相同当且仅当存储值同值（类别相同且载荷同值）；载荷规范的存储值上编码是单射。 | **正例**：`encode (poly x [(0, 1/2), (1, 0)]) = encode (poly x [(0, 1/2)])`<br><br>**反例**：两个不同的规范值编码不同 | 编码器（F07/T03，待建） | **规格**：`encode`、`encodeStored`、`encodeSnapshot`<br><br>**定理**：`encode_same`、`encode_canonicalize`、`encode_eq_iff_same`、`encode_injective_of_fits`、`encode_injective`、`exists_fits`、`Fits.mono`、`encodeStored_same`、`encodeStored_eq_iff_same`、`encodeStored_injective`、`encode_lt_256`、`encodeStored_lt_256`、`encodeSnapshot_lt_256` | F07/T08 固定向量（待建） |
| ENC-R03 | **三种顶层格式**<br>都以版本字节 `1` 开头，第二个字节区分格式：<br>- 数据型值 `encode`：值标签 `0`–`4`（有理数、多项式、矩阵、字符串、列表），用于交换与摘要；<br>- 单个存储值 `encodeStored`：类别字节 `16`–`18`；<br>- 环境快照 `encodeSnapshot`：格式字节 `32`。<br><br>三组字节互不相交，三个解码器两两拒绝对方的输出。<br><br>**非法输入**<br>未知版本、未知标签、未知类别或格式字节与空输入，在任何限额下都是 `invalid`。截断与主体之后的多余字节，在它们是第一个失败的检查时为 `invalid`；在它们之前已有声明的大小或数超出限额时为 `ResourceLimit`，次序见 ENC-R12。<br><br>**版本规则**<br>只有“接受 `1`、拒绝其余”。旧版本的读取与升级等兼容规则属于 F07/T02，不在本规格内（义务 6）。<br><br>隔离区间、指针、显示文本、上下文与额度状态永不编码。 | **正例**：版本字节 `1` 被接受<br><br>**反例**：以下都是 `invalid`：<br>- 版本 `2`；<br>- 标签 `5`；<br>- 在限额内的 `encode v ++ [0]`；<br>- 交给数据型解码器的存储值与快照编码；<br>- 交给存储值解码器的数据与快照编码；<br>- 交给快照解码器的数据与存储值编码。<br><br>超出限额的 `encode v ++ [0]` 是 `ResourceLimit` | 模式文档与版本规则（F07/T02）；解码器（F07/T04） | **规格**：`version`、`formatSnapshot`<br><br>**定理**：`decode_unknown_version`、`decodeStored_unknown_version`、`decodeSnapshot_unknown_version`、`decodeStored_unknown_class`、`decodeSnapshot_unknown_format`、`decode_nil`、`decode_trailing`、`encodeValue_tag`、`decodeValue_unknown_tag`、`decode_encodeStored`、`decode_encodeSnapshot`、`decodeStored_encode`、`decodeStored_encodeSnapshot`、`decodeSnapshot_encode`、`decodeSnapshot_encodeStored`<br><br>**见证**：`decode_rejects`、`stored_witness`、`snapshot_witness`（分列于 ENC-R05、R08、R10） | 固定向量（待建） |
| ENC-R04 | **往返**<br>（1）规范且满足接收方限额（ENC-R07）的值，解码后等于原值。<br>（2）更强地，对任何规范值 v 与任何接收方限额：<br>- 主体解码器 `decodeValue` 读 v 的编码后接任意字节：满足限额时得到 v 与剩余字节，否则为 `ResourceLimit`；<br>- 顶层 `decode` 读 v 的编码：满足限额时得到 v，否则为 `ResourceLimit`；<br>- 编码之后有多余字节时：在限额内为 `invalid`，超出限额时对任意后缀为 `ResourceLimit`。<br>（3）规范编码从不被判为非法输入。<br>（4）任意值的编码解码为其规范形或 `ResourceLimit`。<br>（5）规范化不增加成本，也不越过任何逐项限额。 | **正例**<br>- $1/2$ 的字节串 `[1, 0, 0, 1, 255, 2, 255]` 解码为 $1/2$。<br>- `[1/2, "ab"]`、 $x/2$、 $1 \times 2$ 矩阵 `[1/2, 1/2]` 往返。<br>- 默认限额下 $x^{255}$、 $x^{256}$、 $2^{4094}$、 $2^{4096} - 1$、 $256 \times 0$ 矩阵往返。<br><br>**反例**：默认限额下以下都是 `ResourceLimit`：<br>- $x^{257}$；<br>- $257 \times 0$ 与 $0 \times 257$ 矩阵；<br>- $2^{4096}$。 | 编码器与解码器 | **定理**：`readCapped_encodeNat`、`readField_encodeNat`、`decodeInt_encode`、`decodeFraction_encode`、`decodeUtf8_utf8`、`decodeIdent_encode`、`decodeManyWith_encode`、`decodeTerms_encode`、`decodeEntries_encode`、`decodeValue_encode`、`decodeBody_encode`、`decode_encode_if`、`decode_encode`、`decode_encode_canonicalize`、`cost_canonicalize`、`classFits_canonicalize`、`fits_canonicalize`<br><br>**见证**：`encode_half`、`encode_poly`、`encode_vectors`、`decode_accepts`、`default_edges` | 每类往返测试（待建） |
| ENC-R05 | **唯一拼写**<br>凡被接受的字节串，其值重新编码后与输入逐字节相同；因此一个值只有一种被接受的拼写。<br><br>以下都被拒绝：尾随零数位、负零、零分母、未约分的分数、零系数、次数不严格递增、不是标识符的变量名与绑定名、非法 UTF-8。 | **正例**：`[1, 0, 0, 1, 255, 2, 255]` 重编码不变<br><br>**反例**：以下都被拒绝，各带其种类：<br>- `2/4`、负零、数位串 `[1, 0]`；<br>- 零系数项、次数 `[1, 0]` 的项表；<br>- 变量名 `2a`、空变量名；<br>- 单独的字节 `255` 作为字符串。 | 解码器 | **定理**：`readCapped_sound`、`readField_sound`、`decodeInt_sound`、`decodeFraction_sound`、`decodeUtf8_sound`、`decodeIdent_sound`、`decodeManyWith_sound`、`decodeTerms_sound`、`decodeEntries_sound`、`decodeValue_sound`、`decodeBody_sound`、`decode_sound`、`decode_eq_ok_iff`<br><br>**见证**：`decode_rejects` | 固定向量与负例（待建） |
| ENC-R06 | **拒绝且不 panic**<br>非法输入一律被拒绝且不 panic：解码器是到 `Except Rejection` 的全函数，任何字节串要么得到一个值，要么得到一种拒绝。<br><br>**受检构造**<br>值只经受检构造器产生，规范性在任何规范化构造之前检查：<br>- 分数要求正分母与互素；<br>- 多项式要求标识符变量名、严格递增的次数与非零系数；<br>- 矩阵按形状读出恰好 $r c$ 个项；<br>- 字符串要求合法 UTF-8，复用 Lean 核心已验证的 `String.fromUTF8?`。<br><br>解码所调用的生产构造器逐项列在下文“遗留依赖”。<br><br>**不依赖递归深度**<br>嵌套深度只以节点预算为界，所以不 panic 还要求解码器与解码值上的每个递归操作都不依赖原生递归深度（义务 10）。只有显式栈解码是不够的：解码器本身就须丢弃已建成的任意深度的值，例如深值之后有多余字节时，以及快照的第二阶段判为 `unverified` 时。 | **正例**：以下都被拒绝：<br>- 分母为零、`2/4`、负零；<br>- 项提前结束的矩阵、多余字节、非法 UTF-8。 | 解码器；受检构造器 | **规格**：`decode`（全函数）、`decodeFraction`、`polyOf`、`matrixOf`、`decodeUtf8`、`readBytes`、`Ident`<br><br>**定理**：`polyOf_eq_ok_iff`、`matrixOf_eq_ok_iff`、`utf8_lt_256`、`Ident.utf8_ascii`<br><br>**见证**：`utf8_witness` | 负例测试（待建）；模糊测试属于 F07/T04；深嵌套测试属于 F07/T08（义务 10）：往返、深值之后的多余字节、含深绑定而被判为 `unverified` 的快照、释放解码所得的值 |
| ENC-R07 | **接收方限额**<br>解码以限额记录 `Limits` 为参数。它扩展 `Casxi.Spec.Context.Limits`，增加 `maxInputBytes`、`maxNodes`、`maxDegree`、`maxTerms`、`maxSymbolicBytes`、`maxEnvironmentBindings`、`maxMatrixDimension`、`maxMatrixCells`；`Limits.default` 取 `src/context.rs:55-84` 的默认值。一个值被接受，当且仅当（1）与（2）同时成立。<br><br>**（1）逐项限额，即库的接收检查**<br>- 有理数：分子与分母的位长 `Nat.size` 不超过 `maxIntegerBits`。这是 V02 的 `ratBits`，也是 `number::validate` 的精确检查。<br>- 多项式：变量名不超过 `maxInputBytes`，每个次数不超过 `maxDegree`，项数不超过 `maxTerms`，每个系数在整数限额内。这就是 `Polynomial::check_input`，也是 `Value::check` 对多项式所做的全部检查（`encode.rs:357`）。指数与零多项式的常数 `0` 只计入成本：`Arena::polynomial` 对它们的位宽检查只在定义与使用时进行，不在接收时进行。<br>- 矩阵：每维不超过 `maxMatrixDimension`（含没有项的维度）；格数不超过 `maxMatrixCells` 与分配上限 $2^{57} - 1$ 中较小者；每项在整数限额内；显示估计不超过 `maxSymbolicBytes`。这就是 `Matrix::validate`（`check_shape` 加显示估计）。<br><br>**（2）每值总量**<br>值的成本不超过节点上限 `maxNodes` 与字节上限 `maxSymbolicBytes`。成本即 V06 的 `Collections.cost`，原子成本取库的存储估计，见下文“接收限额与度量”。字节总量因此是库的逻辑估计，不是编码长度：没有正次数项的多项式（零多项式与常数多项式）的变量名不计入，与 `Arena::polynomial` 只为正次数的项写出变量一致。矩阵维数在 $2^{64} - 1$ 以内时（Rust 的限额总满足），被接受的值的编码长度不超过其成本两个分量之和的两倍，加上至多 `maxNodes` 个这样的变量名及其长度字段（每个变量名至多 `maxInputBytes` 字节）；快照相应地以聚合成本与 `maxEnvironmentNodes` 为界。推导见“接收限额与度量”。字符串与列表另按 V06 的先检后分配规则，不超过 `maxEnvironmentNodes` 与 `maxEnvironmentBytes`；这一条只以 V06 与 `sessions.md:327` 为依据，因为库中尚无这两类值。<br><br>**解码器的预算**<br>解码器带节点与字节两项预算。<br>- 每个值读完已知标签，先检查剩余预算不少于该类的最小成本：有理数与多项式为 $(1, 4)$，矩阵为 $(1, 16)$，字符串与列表为 $(1, 8)$。<br>- 每个声明的大小（字符串字节数、成员数、项数、维数、格数、名称长度）在读取它所管辖的元素之前，对照对应限额与剩余预算检查。<br>- 每个数以其限额的数位上限读取。<br>- 成本在对应字段读完时扣除；列表成员依次消耗前面成员剩下的预算。<br>- 被接受的值消耗的预算恰等于其成本。 | **正例**<br>- 默认限额下的边界见 ENC-R04。<br>- 字节上限 28 时，`["ab", "cd"]`（28 字节）被接受。<br>- 两个 $1/2$ 的列表（3 个节点）在见证限额下被接受；只含列表 $[1/2]$ 的列表（同为 3 个节点）在节点上限 3 下被接受，`maxParseDepth` 为 0 也不影响：嵌套深度没有限额。<br>- 节点上限 1 时 $1/2$ 被接受。<br>- 整数上限 3 位时 $2$ 被接受（exact-arithmetic.md ex5 以 3 位得到 2）。<br>- 整数上限 3 位时 $x^8$ 被接受：指数不是接收检查。<br><br>**反例**<br>- 字节上限 28 时，`["ab", "cd", "ef"]` 在第三个成员的标签处即被拒绝，不论其后是什么。<br>- 节点上限 1 时，声明两个成员的列表在成员数处被拒绝，不论其后是什么；节点上限 2 时，上面两个 3 节点的列表都被拒绝。<br>- 字符串 `"ab"`（10 字节）在字节上限 9 与环境字节上限 9 下都被拒绝。<br>- 默认限额下，声明 8,192 个成员的列表在声明处被拒绝：每值 `max_nodes` 为 8,192，小于环境总量 65,536。<br>- 整数上限 1 位时 $1/2$ 被拒绝。 | 解码器 | **规格**：`Limits`、`Limits.default`、`allocCells`、`Atom.classFits`、`classFits`、`topBudget`、`Fits`、`minCost`、`Value.cost`、`atomCosting`、`NatFits`、`FractionFits`、`matrixText`<br><br>**定理**：`natFits_iff`、`digitCount_le_bitCap`、`ratBits_interpret`、`fractionFits_iff`、`length_utf8`、`cost_atom`、`cost_str`、`cost_list`、`one_four_le_cost`、`length_le_cost`、`decode_fits`、`decode_cost`、`decode_collection_cost`、`decodeFraction_digits_over`、`decodeValue_rat_digits_over`、`decodeValue_budget_exhausted`、`decodeValue_str_length_over`、`decodeValue_list_count_over`、`decodeValue_poly_name_over`、`decodeValue_poly_terms_over`、`decodeTerms_degree_over`、`decodeValue_matrix_dimension_over`、`decodeValue_matrix_cells_over`、`decodeValue_matrix_text_over`、`decodeEntries_text_over`<br><br>**见证**：`decode_limits`、`bytes_total_witness` | `tests/environment/sessions.rs` 的 `ex6_limits_cover_every_binding_under_the_receiving_context`；新限额用例，含没有正次数项的多项式的变量名不计入字节总量的资源用例（F07/T08，待建） |
| ENC-R08 | **结果型的重验**<br>可验证结果型在解码后用接收方的验证器重新建立断言，失败为 `unverified`，区别于非法输入与 `ResourceLimit`。`unverified` 恰出现在可验证结果的编码上，其载荷规范、在限额内且被验证器拒绝；其他输入都不是 `unverified`。<br>- 不可廉价验证的结果型解码后，`Stored.verified` 为假。<br>- 数据型照常接受，不调用验证器。<br><br>**次序**<br>验证在整个载荷的格式与限额检查之后进行。因此对规范载荷，结果完全由“是否在限额内、是否通过验证”两项决定。<br><br>被接受的结果型载荷同样规范且在限额内，重编码逐字节相同。快照中的结果型绑定同样重验（ENC-R10）。 | **正例**<br>- 验证通过的结果被接受，`Stored.verified` 为真。<br>- 不可廉价验证的结果 `Stored.verified` 为假。<br>- 验证器恒假时，数据型 $1/2$ 仍被接受。<br><br>**反例**<br>- 验证失败的可验证结果为 `unverified`。<br>- 超出限额的载荷在验证之前即为 `ResourceLimit`。 | 解码器与各域的验证器（F07/T05，待建） | **规格**：`Kind`、`Stored`、`Stored.verified`、`encodeStored`、`decodeStored`<br><br>**定理**：`Kind.ofByte_byte`、`Kind.ofByte_sound`、`decodeStored_encodeStored`、`decodeStored_sound`、`decodeStored_eq_ok_iff`、`decodeStored_over`、`decodeStored_unverified`、`decodeStored_unverified_iff`、`decodeStored_encode_ne_invalid`、`decodeStored_mono`、`decodeStored_invalid_everywhere`<br><br>**见证**：`stored_witness` | F07/T05 每类测试（待建） |
| ENC-R09 | **内容摘要**<br>内容摘要只是规范数据型编码（`encode`）的函数：<br>- 同值（Mathlib 解释相等）的值摘要相同；<br>- 解码得到的值的摘要等于其字节串的摘要。<br><br>摘要函数的抗碰撞性是密码学假设，列入可信边界，不是定理。 | **正例**：项表 `[(0, 1/2), (1, 0)]` 与 `[(0, 1/2)]` 摘要相同 | 摘要与缓存键（F07/T06，待建） | **规格**：`digest`<br><br>**定理**：`digest_same`、`digest_decode` | F07/T06 标准测试向量（待建） |
| ENC-R10 | **快照格式**<br>依次是：格式字节 `32`、环境版本号、绑定数、按名称字节序严格递增的绑定表。每个绑定是标识符名称加存储值（类别字节加载荷），可验证与不可廉价验证的结果因此在快照中保留类别。<br><br>**可达性**<br>版本号不超过 $2^{64} - 1$；绑定数不超过版本号。理由：新环境为空且版本为 0；只有成功的 `define` 能增加绑定，每次至多一个且使版本加一；`remove` 与 `clear` 只减少绑定，删除了内容时版本也加一。<br><br>**聚合量（即库与 V06 的度量）**<br>- 绑定数不超过 `maxEnvironmentBindings`；<br>- `Snapshot.cost` 定义为 V06 的 `Env.cost`（名称的 UTF-8 字节加各值的成本），不超过 `maxEnvironmentNodes` 与 `maxEnvironmentBytes`；<br>- 每个名称不超过 `maxInputBytes`；<br>- 每个值满足逐项限额，且成本不超过 `maxNodes` 与 `maxSymbolicBytes`。<br><br>**解码分两个阶段**<br>第一阶段依次检查以下各项，任一失败即停：<br>（1）版本字节与格式字节。<br>（2）环境版本：超过 $2^{64} - 1$ 为非法，不论其数位多少。<br>（3）绑定数：大于版本号为非法，不论其数位多少；超出 `maxEnvironmentBindings`，或其最小成本 $(1, 5)$ 的倍数超出环境预算，为 `ResourceLimit`。这两项都在读任何绑定之前。<br>（4）每个绑定：名称长度（超出 `maxInputBytes` 或剩余环境字节为 `ResourceLimit`，在读名称之前）；名称（UTF-8、标识符语法、按字节序严格大于前一个名称）；类别字节；值（在每值限额与剩余环境预算之内）。<br>（5）最后不能有多余字节。<br><br>第二阶段：在全部格式与限额检查通过之后，每个可验证绑定用验证器重验，失败为 `unverified`。<br><br>**结果与往返**<br>- 结果是快照；未验证绑定的名称由 `Snapshot.unverified` 给出。<br>- 被接受的快照重编码逐字节相同。<br>- 对良构、规范的快照，解码结果是：在限额内且全部通过验证时为该快照；在限额内但有验证失败时为 `unverified`；否则为 `ResourceLimit`。其他输入都不是 `unverified`。<br><br>**与 V06 环境的对应**<br>“V06 的环境在 L 内”（`EnvWithin`）的各条及其依据：<br>- 名称唯一：V06 `assign_nodup`；<br>- 名称是不超过 `maxInputBytes` 的标识符：`sessions.md:198-200`、`check_name`；<br>- 值属于本版本的类别，满足逐项限额，成本不超过每值上限：`Environment::check`、`sessions.md:343-345`；<br>- 绑定数与 `fitsLimits`：`check_capacity`、V06 `assign`；<br>- 版本不超过 `u64`，绑定数不超过版本号：可达性。<br><br>规格证明：<br>- 空环境在 L 内；<br>- V06 的 `assign` 加上会话的逐绑定检查，以及删除绑定的 `remove` 与 `clear`，都保持“在 L 内”；<br>- 在 L 内的环境，其快照（名称排序、值规范化）在 L 下被接受，解码回同一环境：版本相同，绑定互为排列且对应的值同值，聚合成本不增加；<br>- 被接受的快照对应的 V06 环境在 L 内。<br><br>环境中不规范的值因此规范化后恢复，不被排除。 | **正例**<br>- 空环境的快照 `[1, 32, 255, 255]`。<br>- 版本 2 下 `B = 0`、`a = 0` 按字节序排列的快照被接受。<br>- V06 在空环境中 `assign a := 0`（成本 $(1, 5)$）在字节上限 5 下成功，其快照在同一限额下被接受。<br>- 不可廉价验证的绑定恢复后出现在 `Snapshot.unverified` 中。<br><br>**反例**<br>- `a` 排在 `B` 之前；重名。<br>- 版本 1 带两个绑定；版本 0 带一个绑定（对任意后缀为 `invalid`）。<br>- 版本 200、默认限额下声明 129 个绑定（`ResourceLimit`）。<br>- 验证失败的可验证绑定（`unverified`）。<br>- 可验证绑定验证失败、但其后的绑定超出限额：结果为 `ResourceLimit`，因为限额先于验证。<br>- 字节上限 600 下的 `{a := 2^4000}`：成本 4,006 字节，被拒绝。 | 快照格式（F07/T07，待建）；`Environment::names` 的字节序；恢复时的接收方重验（`Environment::check`）；受检恢复入口（待建） | **规格**：`Snapshot`、`Snapshot.WF`、`Snapshot.Canonical`、`Snapshot.Fits`、`Snapshot.Verified`、`Snapshot.unverified`、`Snapshot.toEnv`、`Snapshot.cost`、`Snapshot.ofEnv`、`EnvWithin`、`encodeSnapshot`、`decodeBinding`、`decodeSnapshot`<br><br>**定理**：`Ident.lt_iff_bytes`、`decodeBinding_encode`、`decodeBinding_sound`、`decodeBindings_encode`、`decodeBindings_sound`、`decodeSnapshot_encodeSnapshot`、`decodeSnapshot_sound`、`decodeSnapshot_eq_ok_iff`、`decodeSnapshot_aggregate`、`decodeSnapshot_over`、`decodeSnapshot_unverified`、`decodeSnapshot_encode_ne_invalid`、`decodeSnapshot_unverified_iff`、`decodeSnapshot_mono`、`decodeSnapshot_invalid_everywhere`、`decodeSnapshot_version_unreachable`、`decodeSnapshot_count_unreachable`、`decodeSnapshot_count_over`、`decodeSnapshot_count_budget`、`decodeBinding_name_over`、`ofEnv_toEnv`、`ofEnv_lookup`、`cost_ofEnv`、`decodeSnapshot_ofEnv`、`toEnv_within`、`envWithin_empty`、`envWithin_assign`、`envWithin_sublist`、`assign_length_le`<br><br>**见证**：`snapshot_witness`、`env_witness`、`snapshot_measure_witness` | `tests/environment/sessions.rs` 的以下两个用例只断言 `names` 返回 `["a", "x"]`，不覆盖大小写混合的字节序：<br>- `immediate_assignment_versions_and_environment_isolation`<br>- `stale_requests_and_invalid_mutations_leave_the_environment_unchanged`<br><br>`B` 先于 `a` 的字节序用例与快照测试待建（F07/T07）。 |
| ENC-R11 | **请求上下文下的编码与解码**<br>数据值、存储值与快照的编码器和解码器都有上下文形式，共六个入口，共用 `runIn`。<br><br>**计费与失败**<br>- 计费先于结果；第一次失败（取消、超时、额度耗尽）即报告，优先于任何编码或解码结果。<br>- 接收限额的拒绝报告为 `ResourceLimit`，与额度耗尽是同一错误种类；非法输入为 `invalid`；验证失败为 `unverified`。<br>- 编码器先对接收方限额预检规范形，超出时为 `ResourceLimit` 且不产生字节。快照编码器另外对名称次序与可达性为 `invalid`。受检编码器写出的字节在同一限额下解码为规范形，其中可验证结果未通过验证时为 `unverified`。<br>- 累计工作量不超过上限，限额不变。<br><br>**计费表**<br>计费表是输入与接收限额的函数，不读 `maxWork` 与上下文状态（`sessions.md:356` 的确定性）。由此：<br>- 在没有取消、尚未到期、剩余工作量不少于计费总量时，结果就是纯函数的结果（成功条件）；<br>- 提高 `maxWork` 不改变这一结果，六个入口各有登记的定理。<br><br>具体计费量不在规格内（义务 5）。规格允许零计费表，也允许总是超出任何工作上限的计费表（例如对每个输入计费 $2^{64}$），后者在每个合法状态下都失败。排除它的只有义务 5 的线性上界，它在本模块之外。 | **正例**<br>- 新上下文下计费 1 后， $1/2$ 被接受。<br>- 同样计费 1，验证器恒假时，可验证结果 $1/2$ 的存储值与以它为绑定的快照都报告 `unverified`；快照编码入口写出 `B`、`a` 按字节序排列的快照。<br><br>**反例**<br>- 计费 9 超过工作上限 8，报告资源失败。<br>- 快照编码入口对 `a` 排在 `B` 之前的同一组绑定报告 `invalid`。<br>- 观察到取消即报告取消，即使输入非法。<br>- 节点上限 1 时，两个成员的列表报告 `ResourceLimit` 而不是非法输入。 | 编码与解码入口 | **规格**：`Schedule`、`Outcome`、`Outcome.ofDec`、`runIn`、`encodeChecked`、`encodeStoredChecked`、`encodeSnapshotChecked`、`encodeIn`、`encodeStoredIn`、`encodeSnapshotIn`、`decodeIn`、`decodeStoredIn`、`decodeSnapshotIn`（继承 `Casxi.Spec.Context` 与 `Fields.chargeMany`）<br><br>**定理**：`runIn_state`、`runIn_valid`、`runIn_work_bounded`、`runIn_limits`、`runIn_failure`、`runIn_ofDec`、`runIn_quiet`、`runIn_maxWork`、`encodeIn_maxWork`、`encodeStoredIn_maxWork`、`encodeSnapshotIn_maxWork`、`decodeIn_maxWork`、`decodeStoredIn_maxWork`、`decodeSnapshotIn_maxWork`、`encodeChecked_eq_ok_iff`、`decode_encodeChecked`、`encodeChecked_error`、`encodeStoredChecked_eq_ok_iff`、`decodeStored_encodeStoredChecked`、`encodeSnapshotChecked_eq_ok_iff`、`decodeSnapshot_encodeSnapshotChecked`、`encodeSnapshotChecked_error`、`encodeIn_value`、`encodeStoredIn_value`、`encodeSnapshotIn_value`、`decodeIn_value`、`decodeStoredIn_value`、`decodeSnapshotIn_value`<br><br>**见证**：`decodeIn_witness`、`context_kinds_witness` | 资源用例（待建），样式同 `tests/core/context.rs` |
| ENC-R12 | **错误种类**<br>解码的拒绝分三种：<br>- `invalid`：格式、规范性与可达性。包括截断、不小于 256 的数、未知版本、标签、类别或格式字节、尾随零数位、负零、零分母、未约分、零系数、次数或名称次序错误、非标识符、非法 UTF-8、环境版本超出 `u64`、绑定数大于版本号、多余字节。<br>- `resourceLimit`：ENC-R07 与 ENC-R10 的接收限额。<br>- `unverified`：ENC-R08 与 ENC-R10。<br><br>**检查次序**<br>（1）解码器自左向右读字段，在第一个失败的检查处停止。<br>（2）同一字段内先查格式，再查规范性与可达性，最后查限额。<br>（3）唯一的例外是数位上限：数或大小的数位多于其上限时，在读到上限之外的那一位即以该字段的种类拒绝，先于该字段的尾随零、负零、零系数、次序与上下界检查。大小、次数与数的种类为 `ResourceLimit`，环境版本与绑定数的种类为 `invalid`。<br>（4）已知标签先查最小成本。<br>（5）声明的大小在读取它所管辖的元素之前，对照限额与剩余预算检查。<br>（6）多项式系数的零检查在读完分子时进行，先于分母。<br>（7）验证在整个输入的格式与限额检查之后进行。<br><br>**由此可证**<br>- 规范编码在任何限额下都不是 `invalid`；超出限额的规范值是 `ResourceLimit`。数据型与存储值的编码对任何值如此。快照的编码要求快照良构（`s.WF`）：不带这一前提的陈述不成立，因为有些不良构快照的编码是 `invalid`。不可达的绑定数或版本在任何限额下都是 `invalid`；名称次序错误或重名只在其前没有绑定的检查失败时才是 `invalid`，例如整数上限 8 位时，版本 2 下 `a := 256` 排在 `B` 之前的快照是 `ResourceLimit`，因为第一个绑定的限额检查先于下一个名称的次序检查。受检快照编码器对每个不良构的快照报告 `invalid`。<br>- 数据型解码器从不返回 `unverified`；存储值与快照解码器只在 ENC-R08 与 ENC-R10 所述的输入上返回它。<br>- 单调性：在限额 L 下不是 `ResourceLimit` 的结果，在任何更大的限额下保持不变（被接受的值相同，`invalid` 仍为 `invalid`，`unverified` 仍为 `unverified`）。因此，在某组限额下为 `invalid` 的输入在任何限额下都不被接受；在某组限额下为 `ResourceLimit` 的输入在任何更小的限额下仍为 `ResourceLimit`。<br>- 拒绝的种类可以随限额变化：`2/4` 在 2 位下为 `invalid`，在 1 位下为 `ResourceLimit`。<br>- 声明的大小超出限额时，不论其后是什么都是 `ResourceLimit`。<br>- 未知的版本、标签、类别或格式字节，在任何限额与预算下都是 `invalid`。 | **正例**<br>- 节点上限 1 时，声明两个成员的列表之后跟任意字节（包括垃圾）都是 `ResourceLimit`。<br>- `[1, 9]` 是 `invalid`。<br>- `2/4` 在 2 位的整数上限下是 `invalid`：分母 4 需要 3 位，但互素检查先于位宽检查。<br>- `2/4` 在 1 位下是 `ResourceLimit`：分子 2 先于分母被读到且已超限。<br>- 分子的数位多于 $\lceil B/7 \rceil$ 时，即使末位为零（尾随零），也是 `ResourceLimit`：数位上限是例外。<br>- 零系数在 0 位整数上限下仍是 `invalid`。<br>- 验证器恒假时，可验证结果为 `unverified`。 | 解码器 | **规格**：`Rejection`、`readDigits`、`readCapped`、`readField`<br><br>**定理**：`decode_ne_unverified`、`decode_encode_ne_invalid`、`decode_encode_over`、`decode_mono`、`decode_invalid_everywhere`、`decode_resourceLimit_anti`；存储值与快照的对应定理见 ENC-R08 与 ENC-R10，`encodeSnapshotChecked_error` 见 ENC-R11；ENC-R03、R07、R10 的前缀拒绝定理<br><br>**见证**：`kinds_witness` | 错误种类用例（待建） |

活性与性能要求不适用：编码与解码是有限输入上的全函数，递归以节点预算为燃料，时间上界不在证明范围内。

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Encoding.lean`。
- 命名空间 `Casxi.Spec.Encoding`；导入 `Casxi.Spec.Context`、`Casxi.Spec.Fields` 与 `Casxi.Spec.Collections`。
- 模块、功能 ID 与全部定理名（197 个）登记在 `verification/targets.json` 的 `specifications` 中，由每次门运行构建并审计，只允许 Lean 标准公理 `propext`、`Classical.choice`、`Quot.sound`。模块中以 `theorem` 声明的公开定理恰为这 197 个，按源文件次序登记（Lean 自动生成的声明与 `Prop` 结构的字段不计）。版本 2 首次交付时为 181 个，再审之后增加 14 个，修改复核之后又增加 2 个，见“版本 2 的再审与修改”。
- 辅助引理（253 个）以 `private` 声明、不登记；登记定理的证明引用它们，因此仍在传递公理审计之内。
- 规格从上述功能文档、生产代码中已有的接收检查与上表写出，不由实现反推。
- 可行性已用编译通过的探针核对：分类型的字段读取、两阶段快照解码、多项式项的往返、单调性与上下文的成功条件。

**复用的定义**
- V06：
  - 值与成本：`Collections.Value`（字符串 `List Char` 与列表）、`Costing`、`containerCost`、`cost`、`costList`、`costFields`、`fitsLimits`、`fitsLimits_mono`。
  - 环境：`Env`、`Env.empty`、`Env.cost`、`Env.lookup`、`Env.without`、`findField`、`findField_mem`、`assign`、`assign_ok`、`assign_nodup`、`versionMax`。
  - 其他：`WellFormed`、`AllWellFormed`、`rowMajor_lt`。
- V02 中会在 CAS-FIELD-001 版本 2 保留的部分：`Fraction`、`Fraction.interpret`、`Fraction.ofRat`、`Fraction.interpret_ofRat`、`Fraction.interpret_injective`、`ratBits`，以及 `chargeMany` 和它的 `chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`。
  - V02 正在修订的 `checkBits`、`SizeChecked` 与多项式的存储表示不被使用。
  - 整数限额同时以 `Nat.size` 直接陈述（`fractionFits_iff`），V02 若改名只需机械更新。
  - `termsPoly` 与 V02 多项式解释的一致性是义务 11。
- `Casxi.Spec.Context`：`Limits`、`State`、`Failure`、`Observations`、`charge`、`poll`、`poll_limits`、`counterMax`、`initial`。

**数学语义**
- `Atom`：
  - 有理数 `Fraction`；
  - 多项式：变量 `Ident`，项表 `List (ℕ × Fraction)`，构造器带“次数严格递增”的证明；
  - 矩阵：`rows`、`cols`、行主序项表，构造器带“项数等于 `rows * cols`”的证明。
- `Value` 是 `atom`、`str (List Char)` 与 `list`，与 V06 `Collections.Value Atom` 的同名构造一一对应：
  - `Value.toCollections` 是单射；
  - `Value.ofCollections` 是它在 `scalar`、`str`、`list` 片段上的逆，对元组、记录、关联表与数组给出“无”；
  - 元组、记录、关联表与多维数组随 F07/T05 加入。
- `Ident` 是满足 `validIdent` 的 `String`，`validIdent` 与 `valid_symbol`（`src/expression.rs:86-92`）逐字符相同。标识符只含 ASCII，因此其 UTF-8 字节就是字符码，`String` 的序就是字节序（`Ident.lt_iff_bytes`，`sessions.md:201`）。快照解码器按名称的字节比较次序（`afterName`），`Snapshot.WF` 按 `String` 的序陈述，二者由 `Ident.lt_iff_bytes` 联系。
- 解释 `Value.interp` 进入归纳类型 `Meaning`：
  - 有理数到 $\mathbb{Q}$；
  - 多项式到变量名与 `Polynomial ℚ` 中的 `termsPoly`，即 $\sum C(c) X^d$；
  - 矩阵到形状与 `Matrix (Fin r) (Fin c) ℚ`：第 $(i, j)$ 项是行主序位置 $i c + j$ 的项，下标界由 V06 的 `rowMajor_lt` 给出；
  - 字符串与列表如前。
- `Same v w := v.interp = w.interp`。其性质：
  - 规范项表（次数严格递增、系数非零）由其多项式唯一确定（`termsPoly_injective`）；
  - 矩阵由形状与 Mathlib 矩阵唯一确定（`matInterp_injective`）；
  - 所以规范值上解释是单射；
  - `canonicalize` 只删去零系数项并递归进入列表，保持解释（`interp_canonicalize`）；
  - 同值等价于规范形相等（`same_iff_canonicalize`）；
  - `exists_canonical` 证明每个由有理数、标识符变量上的多项式、矩阵、字符串与列表组成的意义都有规范值，即解释是满射。

**值分类**
- `Kind` 分数据型、可验证结果型与不可廉价验证的结果型。
- `Stored` 是类别加数据载荷，结果型的载荷是证书。
- `Stored.verified` 是“不是不可廉价验证的结果”。
- 验证器作为参数 `verify : Value → Bool` 接收，规格不规定具体断言；验证器本身的正确性是各域的义务（义务 3）。
- `Stored.Same` 与结果型的成本（暂按证书载荷计）是占位定义，F07/T05 逐类替换（义务 2）。

**接收限额与度量**
- `Limits extends Context.Limits`。新增字段与默认值来自 `src/context.rs:55-84`：

  | 字段 | 默认值 |
  | --- | --- |
  | `maxInputBytes` | 65,536 |
  | `maxNodes` | 8,192 |
  | `maxDegree` | 256 |
  | `maxTerms` | 257 |
  | `maxSymbolicBytes` | 262,144 |
  | `maxEnvironmentBindings` | 128 |
  | `maxMatrixDimension` | 256 |
  | `maxMatrixCells` | 65,536 |

  继承的字段：`maxIntegerBits` 4,096、`maxEnvironmentNodes` 65,536、`maxEnvironmentBytes` 1,048,576。
- `allocCells` 是 $\lfloor (2^{63} - 1) / 64 \rfloor$，即 `check_shape` 的分配上限 `isize::MAX / size_of::<Rational>()`（`matrix.rs:238`）。
- 成本 `Value.cost v := Collections.cost atomCosting v.toCollections`。`atomCosting : Collections.Costing Atom` 取库的存储估计：
  - 有理数为 $(1, \lvert n \rvert + \lvert d \rvert + 3)$，其中 $\lvert x \rvert$ 为位长（`Arena::number`，`encode.rs:58-70`）。
  - 多项式按表达式编码（`Arena::polynomial`，`encode.rs:91-114`）。记 $\mathrm{rb}(c)$ 为系数的有理数字节量、 $\ell$ 为变量名字节数：
    - 零多项式为 $(1, 4)$；
    - 次数 0 的项为 $(1, \mathrm{rb}(c))$；
    - 次数 1 的项为 $(3, \mathrm{rb}(c) + \ell + 4)$；
    - 次数 $k \ge 2$ 的项为 $(5, \mathrm{rb}(c) + \ell + \lvert k \rvert + 12)$；
    - 项之间每个加法为 $(1, 4)$。
  - 矩阵为 $(r c + 1, 16 + \sum (\lceil \lvert n \rvert / 8 \rceil + \lceil \lvert d \rvert / 8 \rceil + 2))$（`matrix/storage.rs:16-35`）。这就是 `exact-matrices.md:412-414` 的“两个字的维数，加每个分子与分母 $\lceil \mathit{bits}/8 \rceil + 1$ 字节”。
  - 字符串 $(1, 8 + \ell)$（ $\ell$ 为 UTF-8 字节数）与列表 $(1, 8) + \sum$ 成员成本，按 V06 的 `containerCost` 规则（`Collections.lean:477-487`）。
- **字节总量与编码长度**：成本是库的逻辑估计（`sessions.md:331-338`），不是编码长度。
  - 没有正次数项的多项式（零多项式与常数多项式）的变量名不计入字节总量：`opCost` 对次数 0 不计费，零多项式为 $(1, 4)$，与 `Arena::polynomial` 只为正次数的项写出变量（`encode.rs:91-114`）一致。解码器读这样的变量名时只对照 `maxInputBytes`，不扣字节预算。
  - 由模块的度量可以手工推出下面的上界（它不是登记的定理，推导之外只经数值核对）：值 $v$ 的成本为 $(n, b)$、其中矩阵的两维都不超过 $2^{64} - 1$ 时（Rust 的限额是机器字，总满足这一点）， $\lvert \mathtt{encode}\ v \rvert \le 2 (n + b) + \sum_p (\ell_p + \nu(\ell_p))$。其中 $p$ 取遍 $v$ 中没有正次数项的多项式， $\ell_p$ 为其变量名的字节数， $\nu(\ell_p)$ 为 $\ell_p$ 的 255 进制数位数。
  - 常数 2 的来历：对值的结构归纳，证明主体不超过 $2 (n + b) - 1$ 加上式的和。每类的编码与度量逐项比较如下：
    - 自然数 $m$ 写成 $\nu(m) + 1$ 字节，且 $\nu(m) \le \lceil \lvert m \rvert / 7 \rceil \le \lvert m \rvert$（与数位上限同理， $2^7 \le 255$）。所以分数的编码 $3 + \nu(\lvert n \rvert) + \nu(d)$ 不超过其有理数字节量 $\lvert n \rvert + \lvert d \rvert + 3$；又因 $\lceil x / 7 \rceil \le 2 \lceil x / 8 \rceil$，矩阵一项的编码不超过 $3 + 2 \lceil \lvert n \rvert / 8 \rceil + 2 \lceil \lvert d \rvert / 8 \rceil$，即该项字节量的两倍减 1。
    - 字符串的编码 $2 + \nu(k) + k$ 不超过其成本 $(1, 8 + k)$ 两个分量之和的两倍减 1。
    - 列表的标签与成员数共 $2 + \nu(m)$ 字节：标签与哨兵的 2 字节总由列表自身的成本 $(1, 8)$ 支付；成员数的 $\nu(m)$ 个数位由每个成员至少 1 字节的余量支付（ $\nu(m) \le m$，空列表 $\nu(0) = 0$）。
    - 多项式一项的次数字段 $\nu(k) + 1$ 由该项的计费支付：次数 0 由系数的一个节点，次数 1 由 $\ell + 4$，更高次数由 $\lvert k \rvert + 12$。标签、名称长度、名称与项数由正次数项中计入的变量名 $\ell$ 与常数支付；没有正次数项时，名称与名称长度的数位计入上式的和。
    - 矩阵的标签与两个维数（维数在 `u64` 内时至多 21 字节）由 $(1, 16)$ 的两倍支付。
  - 每个原子至少一个节点（`one_four_le_cost`），所以上式的和至多 $n \le \mathit{maxNodes}$ 项，每项至多 `maxInputBytes` 加其数位数。在同样的维数前提下，被接受的值的编码因此至多 $2 (\mathit{maxNodes} + \mathit{maxSymbolicBytes}) + \mathit{maxNodes} \cdot (\mathit{maxInputBytes} + \nu(\mathit{maxInputBytes}))$ 字节，默认限额下为 537,436,160 字节（ $\nu(65{,}536) = 3$），而不是 `maxSymbolicBytes` 的常数倍。再审的探针给出实例：默认限额下，由 8,191 个零多项式组成、变量名各 65,536 字节的列表被接受，成本为 $(8192, 32772)$，编码超过 5.36 亿字节。
  - 快照的聚合成本为 $(N, B)$、有 $c$ 个绑定时， $\lvert \mathtt{encodeSnapshot}\ s \rvert \le 2 (N + B) + c + 22 + \sum_p (\ell_p + \nu(\ell_p))$。每个绑定多出的 1 字节是类别字节；名称计入 $B$，名称长度的数位不超过名称的字节数；22 是版本字节、格式字节，以及环境版本与绑定数两个字段（都不超过 $2^{64} - 1$，至多 9 个数位加哨兵）。上式的和至多 $N \le \mathit{maxEnvironmentNodes}$ 项，每项至多 $\mathit{maxInputBytes} + \nu(\mathit{maxInputBytes})$，同样要求矩阵维数不超过 $2^{64} - 1$；默认限额下快照的编码因此至多约 $4.3 \times 10^9$ 字节，而 `maxEnvironmentBytes` 是 1,048,576。
  - 本提案只记录这一结果（再审的方案 (a)）。未计入的字节以 `maxNodes`·(`maxInputBytes` + $\nu$(`maxInputBytes`))（快照为 `maxEnvironmentNodes`·(`maxInputBytes` + $\nu$(`maxInputBytes`))）为界，内存与输入成正比，没有放大。另一方案是对这类多项式计入一次变量名：它改变 `atomCosting`、`Value.cost` 与 `Snapshot.cost`，并使恢复时与 `Environment::check` 在相同限额下的判断不一致，除非库的估计同时改变，因此需要负责人决定，本版本不采用。库原有的缺口至多是 128 个绑定各 64 KiB；本规格新增的列表使它成倍放大。
  - 集合值功能（CAS-COLL-001）计算所得的列表使用同一度量 `Collections.cost`，同样不计这类变量名，提请 cas/0.5/V06 与 cas/0.5/F05 的负责方注意。
- 矩阵另有显示估计 `matrixText`（`matrix.rs:242-284`、`exact-matrices.md:395-399`）：
  - 空形状 $0 \times 0$ 为 2；
  - 其他空形状为 `zeros(m, n)` 的文字长度，即 $9 +$ 两维的十进制位数；
  - 非空为 $2 + 4 r + 2 r c$；
  - 每项再加 $\max(1, \lceil \lvert n \rvert / 3 \rceil) + \max(1, \lceil \lvert d \rvert / 3 \rceil) + 2$。
- 逐项限额 `classFits L : Value → Bool` 就是库的接收检查：
  - 有理数用 `number::validate`；
  - 多项式用 `Polynomial::check_input`；
  - 矩阵用 `Matrix::validate`，即 `check_shape`（含 `allocCells`）加显示估计。
  - 指数的位宽与零多项式的常数不在其中。
- 每值总量 `topBudget L v`：原子为 `(maxNodes, maxSymbolicBytes)`；字符串与列表取它与 `(maxEnvironmentNodes, maxEnvironmentBytes)` 的分量最小值。
- 二者组成 `Fits L v := classFits L v = true ∧ v.cost ≤ topBudget L v`，它是可判定的。
- 整数限额：
  - `NatFits B n := n.size ≤ B`，`FractionFits B f := ratBits f.interpret ≤ B`，其中 $B$ 取 `maxIntegerBits`；
  - 二者等价于分子与分母的位长都不超过限额（`fractionFits_iff`），即 `number::validate`（`number.rs:45-47`）与 `Context.bits`。
- 快照的聚合量 `Snapshot.cost := Collections.Env.cost atomCosting s.toEnv`，与 V06 的 `assign` 检查的量相同，并与 `Environment::define` 记录的成本（值成本加名称长度，`environment.rs:382-389`）一致。
- `Limits` 上有逐字段的序：
  - `Fits.mono` 证明放宽限额不会拒绝原来接受的值；
  - `exists_fits` 刻画哪些值在某组限额内：恰是其中每个矩阵的格数不超过 `allocCells` 的值（`WithinAlloc`）。分配上限是常数，不随限额放宽，所以格数超过它的规范矩阵不在任何限额内；
  - 不带限额前提的单射性 `encode_injective` 因此不经 `exists_fits`，而由编码的前缀无关性（辅助引理 `encodeValue_append_inj`）证明，也覆盖分配上限之外的矩阵；`encode_injective_of_fits` 另经解码器证明；
  - `decode_mono` 一族给出整个解码结果的单调性（ENC-R12）。

**编码格式**
- 自然数：以 255 进制数位（低位在前）加哨兵 `255` 写出，零是单独的哨兵。
- 整数为符号字节（`0` 非负、`1` 负）加绝对值；分数为分子加分母。
- 值主体为标签加字段：
  - 有理数（`0`）：分数；
  - 多项式（`1`）：名称（UTF-8 字节数加字节）、项数、各项的次数与系数；
  - 矩阵（`2`）：两个维数与 $r c$ 个项；
  - 字符串（`3`）：UTF-8 字节数与字节；
  - 列表（`4`）：成员数与各成员主体。
- 顶层：
  - `encode v = 1 :: encodeValue (canonicalize v)`；
  - `encodeStored s = 1 :: kind.byte :: encodeValue (canonicalize s.payload)`，类别字节 `16`–`18`；
  - `encodeSnapshot s = 1 :: 32 :: (encodeNat version ++ encodeNat count ++ 各绑定)`，绑定为名称、类别字节与载荷主体。

**字段读取**
- `readDigits k cap` 读数位到哨兵为止：数位超过 `cap` 时以种类 `k` 拒绝；遇到既不是数位也不是哨兵的字节或输入结束为 `invalid`。
- `readCapped k cap` 另拒绝尾随零数位（`invalid`）。
- `readField k limit` 以 `limit` 自身的数位数为上限，再比较 `n ≤ limit`；上限与上界共用种类 `k`。
- 声明的大小用 `readSize = readField .resourceLimit`。
- 整数以 $\lceil B / 7 \rceil$ 为数位上限。因为 $2^{7k} = 128^k \le 255^k$，位长不超过 $B$ 的数都在上限内；读到上限之外的数位即为 `ResourceLimit`，之后才做精确比较。
- 快照的环境版本用 `readField .invalid counterMax`，绑定数用 `readField .invalid 版本号`。

**解码器与检查次序**
- `decodeValue L fuel budget bs : Except Rejection (Value × (ℕ × ℕ) × List Byte)`：
  - 读到标签后先确认标签已知，否则为 `invalid`，与预算无关；
  - 再检查该类的最小成本，然后按下表逐字段检查；
  - 返回值、剩余预算与剩余字节。
- 燃料只供列表的递归使用，取初始节点预算；每个值至少一个节点，所以预算先于燃料耗尽。
- `decodeBody` 按标签选择 `topBudget`；`decode` 要求版本字节正确且主体之后没有字节。

  | 值 | 字段与检查（同一字段内：格式、规范性、限额；数位上限除外） |
  | --- | --- |
  | 任意 | 空输入或标签大于 4 为 `invalid`；最小成本超出剩余预算为 `ResourceLimit` |
  | 有理数 | 符号字节只能是 `0` 或 `1`；分子数位（上限 $\lceil B/7 \rceil$）、负零为非法、位长不超过 $B$；分母数位、分母为正且与分子互素、位长不超过 $B$；扣除 $(1, \lvert n \rvert + \lvert d \rvert + 3)$ |
  | 多项式 | 名称：长度为零非法，长度不超过 `maxInputBytes`；名称字节小于 256，UTF-8，标识符。项数不超过 `maxTerms`；项数乘最小项成本 $(1, 4)$ 不超过剩余预算；零项时扣除 $(1, 4)$。每项：次数（数位上限为 `maxDegree` 的数位数），严格大于前一次数（非法），不超过 `maxDegree`；扣除该项的变量、指数与运算符成本（ $k = 1$ 为 $(2, \ell + 4)$， $k \ge 2$ 为 $(4, \ell + \lvert k \rvert + 12)$，非首项另加一个加法 $(1, 4)$）；系数：分子读完即查非零（非法），分数在位宽内，扣除 $(1, \lvert n \rvert + \lvert d \rvert + 3)$ |
  | 矩阵 | 行数、列数各不超过 `maxMatrixDimension`；格数 $r c$ 不超过 `maxMatrixCells` 与 `allocCells` 中较小者；显示估计的框架部分不超过 `maxSymbolicBytes`；扣除 $(1, 16)$；格数乘最小项成本 $(1, 3)$ 不超过剩余预算。每项：分数在位宽内；扣除 $(1, \lceil \lvert n \rvert/8 \rceil + \lceil \lvert d \rvert/8 \rceil + 2)$；显示估计累计不超过 `maxSymbolicBytes` |
  | 字符串 | 扣除 $(1, 8)$；字节数不超过剩余字节预算，并扣除；字节小于 256，整体为合法 UTF-8 |
  | 列表 | 扣除 $(1, 8)$；成员数不超过剩余节点；四倍成员数不超过剩余字节；成员依次在剩余预算内解码 |
  | 存储值 | 版本字节；类别字节；载荷主体（整体的格式与限额，之后不能有多余字节）；可验证的载荷重验 |
  | 快照 | 版本与格式字节；环境版本（超过 $2^{64} - 1$ 非法）；绑定数（大于版本号非法；超过 `maxEnvironmentBindings`，或乘最小绑定成本 $(1, 5)$ 超过环境预算，为 `ResourceLimit`）。每个绑定：名称长度（为零非法；超过 `maxInputBytes` 或剩余环境字节为 `ResourceLimit`，并扣除）；名称（UTF-8、标识符、按字节序严格大于前一个名称）；类别字节；载荷（预算为 `maxNodes`、`maxSymbolicBytes` 与剩余环境预算的分量最小值）。不能有多余字节。以上是第一阶段 `readSnapshot`；`decodeSnapshot` 在它通过之后统一重验全部可验证绑定 |

**错误与状态**
- 解码的结果是 `Except Rejection`，`Rejection` 为 `invalid`、`resourceLimit` 与 `unverified`，次序见 ENC-R12。数据型解码器从不返回 `unverified`（`decode_ne_unverified`），`decode_mono` 的证明用到这一点；存储值与快照解码器返回 `unverified` 的输入恰如 `decodeStored_unverified_iff` 与 `decodeSnapshot_unverified_iff` 所刻画。主体解码器与快照第一阶段从不返回 `unverified`，这一点仍只由辅助引理陈述。
- 结果状态只有 `Stored.verified` 与 `Snapshot.unverified`，它们是结果的函数，不是错误。
- 上下文形式 `runIn` 先做计费，第一次失败报告为上下文的 `Failure`；否则把纯结果映射为 `Outcome`。`resourceLimit` 映射为 `failure resourceLimit`，与库中两者同为 `ResourceLimit`（`Context::limit`，`context.rs:523-529`）一致。
- 计费表 `Schedule` 是接收限额与输入的函数，其定义要求它不依赖 `maxWork`（`Schedule.work_independent`）；实现的计费表须满足这一条，精化时证明。
- `runIn_quiet` 是成功条件：没有取消、尚未到期、剩余工作量不少于计费总量时，结果就是纯结果。`runIn_maxWork` 说提高 `maxWork` 不改变它；六个入口各有登记的推论 `encodeIn_maxWork`、`encodeStoredIn_maxWork`、`encodeSnapshotIn_maxWork`、`decodeIn_maxWork`、`decodeStoredIn_maxWork` 与 `decodeSnapshotIn_maxWork`。
- 计费量不受规格约束：零计费表满足规格，总是超出工作上限的计费表也满足规格，成功条件对后者永不成立。排除后者的只有义务 5 的线性上界，它在本模块之外。
- 上下文形式取 `L.withContext s.limits`：上下文的六个字段来自状态，其余八个字段来自 `L`；二者来自同一个 Rust `Limits` 是精化前提（义务 9）。

**修改集合**
- `encode`、`decode`、`digest`、存储值与快照的编解码是纯函数，不触及环境绑定与版本。
- 上下文形式只按 `Fields.chargeMany` 改变上下文的工作量与截止轮询状态，限额不变（`runIn_limits`）；失败不退还已计费的工作量。
- 快照解码只产生快照；提交与替换环境属于会话功能。

**位宽**
- 字节严格小于 256；不是字节的数被拒绝；三种编码器只写出字节（`encode_lt_256` 等）。
- 环境版本号受 $\mathit{counterMax} = 2^{64} - 1$ 约束。
- 规格中的大小与预算是自然数。实现的机器字运算须与之一致（义务 7）：
  - **矩阵格数**：以 `checked_mul` 计算，或先界定两维再相乘（`matrix.rs:236` 已用 `checked_mul`），再与 `maxMatrixCells` 与 `allocCells` 中较小者比较。
  - **乘以最小成本的预检**：列表的 $4n$、多项式的 $4n$、矩阵的 3 乘格数、快照的 $5n$，实现以除法形式 $n \le \lfloor r / k \rfloor$（ $r$ 为剩余预算）比较，不做乘法。
  - **显示估计的框架** $2 + 4r + 2rc$：在格数检查之后计算。此时非空形状有 $r \le r c \le 2^{57} - 1$，框架不超过 $2^{60}$。每项估计与累计以 `checked_add` 计算，溢出即 `ResourceLimit`。因为每个限额都不超过 `usizeMax`，这与规格的自然数比较一致。
  - **预算**：解码器以递减的剩余预算实现，扣除前比较；单个数的字节量以 `checked_add` 计算。
  - **受数位上限约束的字段**：每个这样的字段（大小与次数，以及环境版本与绑定数）以受检运算（`checked_mul` 与 `checked_add`）在不窄于其限额的类型中由数位组装。
    - 数位上限只限制数位个数，上限内的数位组装出的数可以超出限额的类型。以 `counterMax` 为限额的环境版本有 9 个数位，可达 $255^9 - 1 \gt 2^{64}$；`maxDegree` 不超过 $2^{32} - 1$ 时次数有 5 个数位，可达 $255^5 - 1 \gt 2^{32}$。
    - 溢出时该数必大于限额，所以以该字段的种类报告，与规格读完数位之后与限额比较的结果相同：环境版本与绑定数为 `invalid`，大小与次数为 `ResourceLimit`。报告的位置也与规格一致，在读到哨兵并通过尾随零检查之后；此前输入结束仍为 `invalid`。
    - 以环绕的累加器组装会把 $2^{64} + 1$ 的 9 位拼写读成版本 1 并接受，而规格在任何限额与验证器下都判它为 `invalid`。整数的数位组装为大整数，不受此限。
  - **饱和加法**：现有 `Matrix::storage_cost` 与 `Arena::number` 使用 `saturating_add`。解码器不得依靠它们得出接收结论，否则精化须证明在接受路径上不饱和。
- `Limits.WordSized` 只含字段类型给出的范围：`usize` 字段不超过 `usizeMax`，`maxDegree` 不超过 $2^{32} - 1$，`maxIntegerBits` 与 `maxWork` 不超过 $2^{64} - 1$。
  - 它由 Rust `Limits` 到规格 `Limits` 的抽象函数自动成立，放在 V08/T02 的精化模块中，不是调用者的前提。
  - 分配上限已在 `classFits` 之内；`size_of::<Rational>() = 64` 由 F07/T04 以编译期断言固定。

**可证明设计与提取风险**
- 字节缓冲与切片索引以“消费前缀并返回剩余字节”的列表解码器建模。
- 节点与字节预算对应实现中递减的两个计数器。
- 解码器必须以显式栈实现，栈深度以节点预算为界；拒绝与丢弃时释放已建成的值、编码、规范化、成本与限额计算，以及值的复制与显示，同样不得依赖原生递归深度（义务 10）。版本 1 以 `maxParseDepth` 为燃料，版本 2 不再以它限制嵌套，见“版本 2 的差异”。
- UTF-8 检查在规格中复用 Lean 核心 `String.fromUTF8?` 及其已证明的往返与可靠性，在实现中对应 `String::from_utf8`（标准库模型）。
- 大整数与字节的互转经 `num-bigint` 的登记模型；分数以 `Ratio::new_raw` 构造，规范性已由解码器检查（契约第 81 行）。
- `Value` 的递归与提取闭包问题同 cas/0.5/V06。
- `native_decide` 与 `set_option` 都不使用。
- 规格的 `Value` 是嵌套归纳类型，不能直接派生 `DecidableEq`。因此：
  - 接受见证经往返定理与可判定的适合性条件证明；
  - 拒绝见证经可判定的拒绝种类 `rejection` 证明；
  - 固定向量以 `decide` 计算；
  - 对任意后缀成立的拒绝由一般定理给出；
  - 4,096 位的边界以一般的位长引理（例如 $\lvert 2^k \rvert = k + 1$）实例化，不计算大数。

## 依赖、变更和证明方案

**影响闭包**
- `src/environment.rs`：`Value`、有序绑定表与版本、`define`、`check`、`check_name`、`check_capacity`。
- `src/environment/encode.rs`：成本估计与 `Value::check`。内存 `Arena` 不是序列化，提取时排除其构造部分，保留成本公式的对应。
- `src/linear_algebra/matrix.rs` 与 `matrix/storage.rs`。
- `src/algebra/polynomial.rs` 与 `polynomial/algorithms.rs`。
- `src/number.rs`；`src/expression.rs`（`valid_symbol`）。
- `src/equations/real_roots.rs`：`RealRoot` 的相等包含隔离区间，编码前须规范化（F07/T01）。
- F07/T03 之后，以编码器与解码器模块为提取根。

**证明目标**
cas/0.5/V08/T01 在 F07/T03 与 F07/T04 之后新增目标 `stable-encoding`，提取原子的编码器与解码器；cas/0.5/V08/T02 证明原子的精化，义务按 ENC-R01–R12 中关于原子的部分登记。存储值的结果类别与环境快照（含两阶段恢复）的精化属于 cas/0.5/V08/T03，在 F07/T07 与 F07/T08 之后。字符串与列表的精化等待库中出现对应类型（义务 12）。

**变异负例**至少包括：
- 规范性：
  - 解码器不检查互素、接受负零、接受尾随零数位、接受零系数、接受不递增的次数；
  - 不检查标识符语法、不检查 UTF-8。
- 预算与预检：
  - 在读元素之后才检查声明的大小；
  - 在读元素之后才扣预算，或不把剩余预算传给下一个成员；
  - 已知标签不先查最小成本。
- 每值总量：
  - 以环境总量代替每值的 `maxNodes` 或 `maxSymbolicBytes`；
  - 字符串与列表不受环境总量约束；
  - 以单项上限代替字节总量。
- 逐项限额：
  - 以节点预算代替 `maxMatrixDimension`、`maxMatrixCells`、`maxDegree` 或 `maxTerms`；
  - 不检查矩阵显示估计、不检查矩阵分配上限；
  - 不检查 `maxEnvironmentBindings`；
  - 不检查绑定名或变量名的 `maxInputBytes`。
- 整数：
  - 按数位数而不是位长检查整数；
  - 整数或大小的数位上限与规格的公式不同；
  - 接收时检查指数位宽，过严：3 位下拒绝 $x^8$。
- 机器字：
  - 受数位上限约束的字段以环绕的累加器组装，例如把 $2^{64} + 1$ 的 9 位拼写读成环境版本 1 并接受。
- 错误种类与次序：
  - 把超出限额报告为非法输入，或把非法输入报告为 `ResourceLimit`；
  - 环境版本或绑定数的数位上限报告为 `ResourceLimit`；
  - 零系数检查推迟到分母之后。
- 验证：
  - 验证先于限额检查；
  - 快照逐个绑定交错验证，在后续绑定的限额检查之前验证；
  - 可验证结果型（含快照中的）跳过重验；
  - 不可廉价验证的结果当作数据型，标记为已验证；
  - 恢复入口返回错误的未验证名称表。
- 格式：
  - 接受未知版本、标签、类别或格式字节；
  - 格式字节与标签或类别重叠；
  - 接受多余字节；
  - 矩阵不检查项数；
  - 多项式不写或不比较变量名。
- 快照：
  - 快照绑定丢失类别字节；
  - 快照不检查名称次序；
  - 绑定数大于版本号；
  - 快照按编码长度而不是 `Env.cost` 计字节。
- 其他：
  - 摘要对未规范化的编码计算；
  - 计费量依赖 `maxWork`，违反 `Schedule.work_independent`。

以原生递归实现的解码器在深嵌套输入上栈溢出；以原生递归释放、编码、规范化、计算成本与限额、复制或显示解码值的实现同样如此。即使解码器用显式栈，Rust 对嵌套 `Vec<Value>` 的默认释放仍是递归的，而解码器在深值之后的多余字节处与 `unverified` 快照处须丢弃已建成的深值。栈溢出不在精化的覆盖范围内（契约的层次表），由 F07/T08 的深嵌套测试与代码审查检查（义务 10），不作为证明负例。

**遗留依赖**
解码器调用的生产构造器与检查逐项如下，在被证明前列为未闭合依赖。规格的谓词与它们一一对应；规范性在任何规范化构造之前由解码器检查。
1. `Ratio::new_raw`（`num-rational`，已登记模型）：解码器先检查分母为正与互素，再以不规范化的构造产生 `Rational`。不得使用会规范化的 `Ratio::new`，否则 `2/4` 会被静默接受。对应 `decodeFraction`。
2. `number::validate`（`src/number.rs:45-47`）：分子与分母位长的最大值不超过 `max_integer_bits`，否则 `ResourceLimit`。对应 `FractionFits`。
3. `Polynomial::insert`（`src/algebra/polynomial.rs:207-230`，crate 内部）：
   - 它校验位长、删去零系数（规范化）、检查 `max_degree` 与 `max_terms`；因为它会静默删去零系数，解码器先拒绝零系数与不递增的次数。
   - `Polynomial` 没有从系数构造的公开构造器（`polynomials.md:222-224`）。F07/T04 须新增受检构造器（例如 `Polynomial::from_terms`），检查标识符变量名、严格递增的次数、非零系数与 `check_input` 的全部限额。
   - 对应 `polyOf` 与 `classFits` 的多项式部分。
4. `Polynomial::check_input`（`algorithms.rs:67-82`）与 `Value::check`（`encode.rs:315-415`，多项式只调用 `check_input`）：变量名不超过 `max_input_bytes`、次数不超过 `max_degree`、项数不超过 `max_terms`、系数位长。对应 `classFits`。
5. `Matrix::from_row_major`（`matrix.rs:43-58`）与 `Matrix::validate`（`matrix.rs:194-212`）：
   - 先 `check_shape`：维数、`checked_mul` 的格数与分配上限（`matrix.rs:229-240`）；
   - 再查项数（`InvalidMatrix`）；
   - 然后逐项 `normalize`（位长、零分母为 `DivisionByZero`、规范化），并累计显示估计（`matrix.rs:242-284`）。
   - 它规范化而不拒绝，所以解码器先检查每项的规范性；项数由格式保证。
   - 对应 `matrixOf` 与 `classFits` 的矩阵部分。
6. 成本估计与 `max_nodes`、`max_symbolic_bytes`：`Matrix::storage_cost`（`matrix/storage.rs:16-35`）、`Arena::number`、`Arena::symbol`、`Arena::binary` 与 `Arena::polynomial`（`encode.rs:34-114`）、`Value::environment_cost`（`encode.rs:431-548`）。对应 `atomCosting` 与 `Value.cost`。
7. `String::from_utf8`（标准库模型）：对应 `decodeUtf8`。
8. `valid_symbol`（`expression.rs:86-92`）与 `check_name`（`environment.rs:903-917`，长度先于语法）：对应 `validIdent` 与 `decodeIdent`。
9. `check_capacity`（`environment.rs:919-930`）与 `Environment::check`（`environment.rs:522-535`）：检查绑定数、环境总量，以及每个绑定的 `max_nodes`、`max_symbolic_bytes`。`Environment` 没有从绑定表构造的公开入口；F07/T07 须新增受检的恢复入口（例如 `Environment::restore`），其检查与 `decodeSnapshot` 对应，包括两阶段的验证次序。
10. 各结果类的验证器与 `NumberField::new`（会做因式分解）：不在第一批数据型内，第一批数据型的解码器不调用它们，随 F07/T05 逐类加入并登记。

**其他依赖**：`num-bigint` 与 `num-rational` 的模型（已登记）；标准库 `String`、`Vec` 与切片的模型；密码学摘要的抗碰撞性作为假设列入可信边界。

**本规格之外的义务**
以下义务由 cas/0.5/V08/T02 或后续任务承担：
1. **错误种类映射**：`invalid` 与 `unverified` 在现有 `ErrorKind`（`src/error.rs:14-40`）中没有对应。F07/T02 新增两个公开错误种类 `InvalidEncoding`（非法编码）与 `VerificationFailure`（重验失败），并在模式文档中写明映射。映射须把 `invalid`、`resourceLimit` 与 `unverified` 送到三个互不相同的 `ErrorKind`，其中 `resourceLimit` 送到 `ResourceLimit`，`invalid` 送到 `InvalidEncoding`，`unverified` 送到 `VerificationFailure`。精化须证明实现的错误种类与规格的 `Rejection` 按该映射一致。
2. **其余类型**：数域元素、多元多项式、有理函数、集合值中的元组、记录、关联表与多维数组、父结构对象、浮点值，以及各结果类的编码，随 F07/T05 逐类加入。
   - 每类须给出 Mathlib 解释、规范谓词、成本与往返定理。结果类采用各自的 `storage_cost`，并替换 `Stored.Same` 与按载荷计的成本这两处占位定义。
   - 每次加入都递增本规格的版本。
3. **验证器的正确性**：`decodeStored` 与 `decodeSnapshot` 只保证重验被执行并通过。“验证通过蕴含断言成立”是各域（因式分解、消元、根隔离）的义务，登记在 cas/0.5/V08/T03。
4. **规范形修正**（F07/T01）：代数数与根的表示、冗余条件的修正前后数学相等，由对应域的规格陈述。
5. **计费**：
   - 契约只要求额度的安全性质，具体计费量不是兼容行为（契约第 38 行，`context.md:143-147`）。规格要求计费表不依赖 `maxWork`，并以 `runIn_quiet` 给出成功条件；规格本身允许任意计费量，包括零计费表与总是超出工作上限的计费表。
   - F07/T04 在模式文档中记录一个线性上界常数 $k$，使输入为 $m$ 字节时计费总量不超过 $k \cdot (m + 1)$；V08/T02 证明实现的计费表满足它。只有这一上界排除“总是耗尽额度”的计费表，它在本模块之外。由此“工作上限不少于已用量加 $k \cdot (m + 1)$ 时一定成功”成为关于实现的结论。
   - “在节点增长、数与名称复制之前计费”（`sessions.md:351-352`）是实现约定，随 F07/T04 写入代码，由代码审查与测试检查，不由精化检查：`runIn` 在纯结果之前计费全部金额，精化到 `runIn` 不能区分实现在分配之前还是之后计费。
   - 验证器的工作量同样计入计费表。
6. **版本兼容**：除“拒绝未知版本”外的兼容规则（旧版本读取、升级、混合版本快照）属于 F07/T02，规则确定后递增本规格的版本。
7. **机器字运算**：按上文“位宽”实现：
   - 格数用 `checked_mul`；
   - 乘以最小成本的预检用除法形式；
   - 累计与单个数的字节量用 `checked_add`；
   - 受数位上限约束的字段（大小、次数、环境版本、绑定数）以受检运算在不窄于其限额的类型中由数位组装，溢出以该字段的种类报告：环境版本与绑定数为 `invalid`，大小与次数为 `ResourceLimit`；
   - 不依靠饱和加法；
   - 以编译期断言固定 `size_of::<Rational>() = 64`（F07/T04）。
   - 精化以 `Limits.WordSized`（只含字段类型的范围）对应（V08/T02）。
8. **成本常数的文档化**：`sessions.md:331-338` 只说“一个数贡献分子与分母的位长、运算符为小常数”。规格采用代码的常数：每个数加 3、每个运算符 4、两个机器字 16。F07/T02 的模式文档与 `sessions.md` 须写明这些常数，使文档与规格一致。
9. **上下文限额的抽象前提**：上下文形式的 `L` 与 `s.limits` 须来自同一个 Rust `Limits`。精化关系把一个 Rust `Limits` 同时映为状态中的 `Context.Limits` 与 `L` 的其余八个字段（V08/T02）。
10. **不依赖原生递归深度**：嵌套深度只以节点预算为界，调用者可以把 `max_nodes` 设得很大。解码值上的每个递归操作都须有迭代或显式栈的形式，或写明实现所保证的深度上界：
    - 解码器（F07/T04）：以显式栈解码嵌套值，栈深度以节点预算为界；拒绝时释放已建成的部分值，以及丢弃已建成的完整值，都不递归。规格要求丢弃任意深度的完整值：深值之后有多余字节时，主体完整解码之后才读到多余字节（`invalid`）；快照的第二阶段判为 `unverified` 时，第一阶段已持有全部绑定（ENC-R10）。
    - 快照（F07/T07）：快照编码器与其受检编码入口不递归；恢复入口在拒绝与 `unverified` 时释放已持有的绑定，同样不递归。
    - 编码器、规范化、成本与逐项限额的计算（F07/T03）。
    - `Value` 的释放（`Drop`）、复制（`Clone`）与显示（`Display`），在嵌套列表可达之处（F05/T01）：Rust 对嵌套的 `Vec<Value>` 默认递归释放，`sessions.md:351-352` 说复制、格式化与释放不可中断。
    - F07/T08 增加深嵌套测试（例如在大 `max_nodes` 下嵌套十万层的列表）：往返；深值之后的多余字节；含深绑定而被判为 `unverified` 的快照；释放解码所得的值。
11. **V02 的连接**：CAS-FIELD-001 版本 2 接受之后：
    - 证明 `termsPoly` 与 V02 对库多项式的解释一致；
    - 复核复用的名称。
12. **字符串与列表的实现与精化**：库的 `Value` 尚无字符串与列表（`environment.rs:192-298`）。它们的编码器、解码器与精化随 cas/0.5/F05/T01（Rust 类型）与 cas/0.5/F07/T05 进行，归入 cas/0.5/V08/T03 的逐类型扩展。计划的 F07/T03 与 V08/T01 先覆盖原子（`plans/cas-0.5.md` 第 197、331 行）。
13. **实施任务的剩余范围**：规格已确定以下行为，实现与精化都还没有开始。
    - F07/T02：模式文档，含错误种类映射（义务 1：新增公开错误种类 `InvalidEncoding` 与 `VerificationFailure`，三种拒绝映到三个互不相同的 `ErrorKind`，`resourceLimit` 映到 `ResourceLimit`）、版本规则（义务 6）与成本常数（义务 8）。
    - F07/T03：数据值与存储值的编码器与受检编码器（`encodeChecked`、`encodeStoredChecked`）：先规范化，再对接收方限额预检，超出为 `ResourceLimit` 且不产生字节；编码、规范化、成本与限额计算不依赖原生递归深度（义务 10）。
    - F07/T04：解码器按“解码器与检查次序”的表与数位上限实现，以显式栈解码嵌套值，拒绝时与丢弃已建成的深嵌套值时不递归（义务 10），以 `Ratio::new_raw` 与新增的多项式受检构造器产生值（遗留依赖 1、3），机器字运算按义务 7，受数位上限约束的字段以不窄于其限额的类型做受检组装；数据型解码器的拒绝只有非法输入与 `ResourceLimit` 两种；模式文档记录计费的线性上界常数（义务 5）。
    - F07/T06：摘要只对 `encode` 的输出计算（`digest`）。
    - F07/T07：快照格式、快照编码器与其受检编码入口（`encodeSnapshotChecked`，对不良构的快照为 `invalid`，`encodeSnapshotChecked_error`），以及受检恢复入口：名称按字节比较，`readSnapshot` 的全部格式与限额检查通过之后才验证（遗留依赖 9）；拒绝与 `unverified` 时释放已持有的深绑定不递归（义务 10）。
    - F07/T05 与 F07/T08：其余类型与验证器（义务 2、3），以及以模块的固定向量（`encode_half`、`encode_poly`、`encode_vectors`）为准的往返测试、负例与资源用例。F07/T08 另有深嵌套测试（义务 10：往返、深值之后的多余字节、`unverified` 快照、释放），以及没有正次数项的多项式的变量名不计入字节总量的资源用例（“接收限额与度量”）。
    - F05/T01：`Value` 的释放、复制与显示不依赖原生递归深度（嵌套列表，义务 10）。
    - V08/T01（依赖 F07/T03 与 F07/T04）：登记目标 `stable-encoding`，提取原子的编码器与解码器。V08/T02：原子的精化，义务按 ENC-R01–R12 中关于原子的部分登记，并带上文的变异负例；义务 1、5（证明计费总量不超过模式文档中的线性上界）、7、9 与 `Limits.WordSized`。V08/T03（在 F07/T07 与 F07/T08 之后）：存储值的结果类别与环境快照（含两阶段恢复）的精化；义务 3 与义务 12 的逐类型扩展。

版本 1 的八项义务在版本 2 中的去向：

| 版本 1 义务 | 版本 2 |
| --- | --- |
| 1 错误种类的区分 | 规格内（`Rejection`、ENC-R12）；余下的 `ErrorKind` 映射为义务 1 |
| 2 其余数据型 | 义务 2（扩充为每类的成本与占位定义的替换） |
| 3 字符串的 UTF-8 有效性 | 关闭：规格内的 `decodeUtf8`（ENC-R06） |
| 4 验证器的正确性 | 义务 3 |
| 5 规范形修正 | 义务 4 |
| 6 标识符语法 | 关闭：`Ident`（ENC-R06、R10） |
| 7 计费点与计费量 | 义务 5（规格内增加 `Schedule` 与成功定理） |
| 8 限额字段的对应 | 规格内（`Limits` 的八个字段，ENC-R07）；余下的抽象前提为义务 9，机器字运算为义务 7 |

规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。版本 2 中的范围变更只有一项，见“版本 2 的差异”中嵌套深度一段。另有两处陈述按实现修正，因为设计中的陈述不成立：`exists_fits` 改为精确刻画，`decodeSnapshot_encode_ne_invalid` 带前提 `s.WF`；见“版本 2 的差异”中“实现对设计的偏离”一段。版本 2 的再审确认了这一范围变更与这两处修正（见“版本 2 的再审与修改”）。`Limits.WordSized` 不是新增前提：它只表达字段类型的范围，由抽象函数自动成立，在精化模块中定义（尚未定义）。

## 版本 2 的差异

版本 2 改写 `Encoding.lean` 的大部分定义与陈述，须作为新规格整体再审。下表逐条对应 2026-10-18 再审复核者的裁定（阻塞 2 项、主要 6 项、次要 7 项）。

| 再审裁定 | 严重度 | 版本 2 的改动 | 涉及的定义与定理 |
| --- | --- | --- | --- |
| R1 `decode`/`decodeStored` 没有按值的字节总量 | 阻塞 | 解码器带节点与字节两项预算，字节预算像节点预算一样传给后续成员、项与绑定。<br>- 按值的字节上限为 `maxSymbolicBytes`（R2 引入），字符串与列表另受环境总量约束。<br>- 字节度量是 V06 的 `Collections.cost`（R7），并进入 `Fits`。<br>- 已知标签先查最小成本；乘以最小成本的预检以除法形式实现（义务 7）。<br>- 证明往返、可靠性、消耗的预算恰等于成本（`decodeValue_sound`）与 `decode_cost`。<br>- 见证：字符串列表在字节总量处对任意后缀被拒，在总量内被接受。<br>- `max_symbolic_bytes` 进入限额对应。<br>- 字节度量是库的逻辑估计，不计没有正次数项的多项式的变量名。矩阵维数在 $2^{64} - 1$ 以内时，被接受的值与快照的编码长度因此只以约两倍的成本加 `maxNodes`·`maxInputBytes`（快照为 `maxEnvironmentNodes`·`maxInputBytes`）为界，见“接收限额与度量”；这一条按版本 2 再审的裁定只改文档。 | `Budget`、`charge`、`minCost`、`Value.cost`、`topBudget`、`Fits`、`decodeValue`、`decodeManyWith`、`decodeBinding`、`decode_cost`、`decode_collection_cost`、`decodeValue_budget_exhausted`、`bytes_total_witness` |
| R2 文档规定的按项接收限额被环境总量取代 | 阻塞 | 新增限额记录 `Limits extends Context.Limits`，含八个字段与默认值。<br>- `classFits` 逐项就是库的接收检查：有理数用 `number::validate`；多项式用 `check_input`（变量名、次数、项数、系数位宽，指数与零常数只计成本）；矩阵用 `Matrix::validate`（维数、格数不超过 `max_matrix_cells` 与分配上限中较小者、显示估计）。<br>- 往返与可靠性对这些限额的确切合取陈述。<br>- 见证：默认限额下 $x^{255}$、 $x^{256}$ 接受， $x^{257}$ 拒绝； $256 \times 0$ 接受， $257 \times 0$ 与 $0 \times 257$ 拒绝；每值节点上限独立于环境总量；版本 200 下 129 个绑定拒绝；3 位下 $x^8$ 接受。<br>- 文档的接收限额都在解码器内。`maxParseDepth` 不再用于值的嵌套，见下文嵌套深度一段。<br>- 其余字段不属于第一批数据型的接收检查：`max_exponent`、`max_symbolic_depth`、`max_domain_conditions` 与各类 scratch 限额。`Value::check` 对数、多项式与矩阵只调用 `number::validate`、`check_input` 与 `storage_cost`（`encode.rs:315-415`），scratch 限额只在计算时适用（`sessions.md:346-347`）。<br>- 原义务 8 关闭，余下部分见义务 7 与 9。 | `Limits`、`Limits.default`、`allocCells`、`Atom.classFits`、`decodeValue_*_over`、`decodeTerms_degree_over`、`decodeEntries_text_over`、`decodeSnapshot_count_over`、`default_edges`、`decode_limits` |
| R3 整数限额是 255 进制数位数 | 主要 | `NatFits B n := n.size ≤ B`；`FractionFits` 以 V02 的 `ratBits` 陈述，并证明等价于分子与分母的位长。<br>- 解码先以 $\lceil B/7 \rceil$ 封顶数位数，再装配并精确比较。<br>- 见证： $2^{4094}$ 与 $2^{4096} - 1$ 在 4,096 位下接受， $2^{4096}$ 拒绝；3 位下 2 接受。这些见证以一般的位长引理实例化，不用 `set_option`。<br>- 删除 ENC-R07 中借用字面量预检的理由。 | `NatFits`、`natFits_iff`、`bitCap`、`digitCount_le_bitCap`、`readCapped`、`decodeInt`、`decodeFraction`、`FractionFits`、`fractionFits_iff`、`ratBits_interpret`、`decodeFraction_digits_over`、`decodeValue_rat_digits_over`、`default_edges` |
| R4 快照字节量不是文档的总量 | 主要 | 删除整段输入的长度检查。<br>- 快照的聚合量定义为 V06 的 `Env.cost`，原子成本取库的估计（见 R7）；绑定数对照 `maxEnvironmentBindings`。<br>- `EnvWithin` 的每一条注明依据，并证明空环境、V06 `assign` 加会话的逐绑定检查、以及 `remove` 与 `clear` 保持它。<br>- 证明在 L 内的 V06 环境的快照（值规范化后）在 L 下被接受并解码回该环境，以及其逆。<br>- 改正 ENC-R10 与原义务 8 中“更严格”的说法。 | `Snapshot.cost`、`Snapshot.Fits`、`EnvWithin`、`Snapshot.ofEnv`、`decodeSnapshot_aggregate`、`decodeSnapshot_ofEnv`、`ofEnv_toEnv`、`ofEnv_lookup`、`cost_ofEnv`、`toEnv_within`、`envWithin_empty`、`envWithin_assign`、`envWithin_sublist`、`env_witness`、`snapshot_measure_witness` |
| R5 没有错误种类与检查次序 | 主要 | 解码器返回 `Except Rejection`，区分 `invalid`、`resourceLimit` 与 `unverified`。<br>- 次序写入 ENC-R12：自左向右的第一个失败检查；字段内格式、规范性先于限额；数位上限是唯一的例外，以字段自身的种类拒绝；已知标签先查最小成本；声明大小先于元素；验证在全部格式与限额检查之后。<br>- 以定理陈述：<br>（1）规范编码从不 `invalid`，超限的规范值是 `ResourceLimit`；<br>（2）单调性：不是 `ResourceLimit` 的结果在更大的限额下不变，`invalid` 因此在任何限额下都不被接受，`ResourceLimit` 在更小的限额下保持；<br>（3）超限的声明对任意后缀是 `ResourceLimit`；<br>（4）未知格式字节在任何限额下 `invalid`。<br>- （1）（2）（4）对 `decode`、`decodeStored`、`decodeSnapshot` 都有定理；（3）只在值级（`decodeValue` 一级对任意后缀陈述，经 `decode` 即可实例化）与快照级陈述，没有存储值级的定理。快照的（1）要求快照良构（`decodeSnapshot_encode_ne_invalid` 带前提 `s.WF`）；存储值与快照的“`ResourceLimit` 在更小的限额下保持”是 `decodeStored_mono` 与 `decodeSnapshot_mono` 的直接推论，以不登记的辅助引理证明。<br>- 上下文形式把限额拒绝报告为 `failure resourceLimit`，排在上下文失败之后。<br>- 每种拒绝与次序各有见证；改写“错误与状态”与原义务 1。 | `Rejection`、`readDigits`、`readField`、`decode_encode_ne_invalid`、`decode_encode_over`、`decode_mono`、`decode_invalid_everywhere`、`decode_resourceLimit_anti`、`decodeStored_mono`、`decodeStored_invalid_everywhere`、`decodeSnapshot_mono`、`decodeSnapshot_invalid_everywhere`、`Outcome`、`runIn_ofDec`、`kinds_witness` |
| R6 快照绑定只带普通值 | 主要 | 快照绑定改为名称加 `Stored`（类别字节加载荷）。<br>- `decodeSnapshot` 接收验证器，分两个阶段：第一阶段 `readSnapshot` 完成全部绑定与多余字节的格式与限额检查，通过之后才重验全部可验证绑定。<br>- 对良构、规范的快照，结果恰为“在限额内且通过验证为该快照，在限额内但验证失败为 `unverified`，否则为 `ResourceLimit`”，`_over` 与 `_unverified` 是它的推论。<br>- 结果只是快照，未验证绑定的名称由 `Snapshot.unverified` 给出。<br>- 见证含验证失败而被拒的快照，以及验证失败在前、超限绑定在后时结果为 `ResourceLimit` 的快照。 | `Snapshot`、`encodeBinding`、`decodeBinding`、`readSnapshot`、`decodeSnapshot`、`Snapshot.Verified`、`Snapshot.unverified`、`decodeSnapshot_encodeSnapshot`、`decodeSnapshot_over`、`decodeSnapshot_unverified`、`snapshot_witness` |
| R7 未使用 V06 依赖 | 主要 | 字符串与列表就是 V06 `Collections.Value` 的构造：`Value.toCollections` 单射，`Value.ofCollections` 为逆，像良构。<br>- 原子类型改名为 `Atom`，即 V06 的参数 α；`Value.ofCollections` 对元组、记录、关联表与数组给出“无”。<br>- 字符串是 `List Char`，编码为其 UTF-8，并以已验证的校验拒绝非法序列。<br>- 成本定义为 V06 的 `Collections.cost` 在 `atomCosting` 下的值。<br>- 快照对应 V06 的 `Env`（名称为 `String`，版本为 `u64`），并证明 L 内的 V06 环境往返（与 R4 一起）。<br>- 字符串与列表的规则只以 V06 与 `sessions.md` 为依据，其实现与精化见义务 12。<br>- 删除原义务 3（UTF-8 留给 F05）与原义务 6（标识符语法）。 | `Atom`、`Value.toCollections`、`ofCollections_toCollections`、`toCollections_ofCollections`、`toCollections_injective`、`wellFormed_toCollections`、`atomCosting`、`cost_str`、`cost_list`、`decodeUtf8`、`utf8_witness`、`Snapshot.toEnv`、`decodeSnapshot_ofEnv` |
| R8 同值没有联系到 Mathlib 对象 | 主要 | 新增 `Meaning` 与 `Value.interp`：<br>- 有理数到 $\mathbb{Q}$；<br>- 多项式到变量名与 `Polynomial ℚ`；<br>- 矩阵到形状与 `Matrix (Fin r) (Fin c) ℚ`；<br>- 字符串与列表如 R7。<br><br>`Same` 改为解释相等，并证明它等价于规范形相等、规范化保持解释、解释在规范值上单射且满射。<br>多项式改为稀疏项表（与库只存非零系数一致，成本按项而不是按次数增长），并在本提案记录这一选择。与 V02 多项式解释的连接见义务 11。 | `Meaning`、`termsPoly`、`matInterp`、`Value.interp`、`Same`、`interp_canonicalize`、`interp_injective`、`same_iff_canonicalize`、`exists_canonical`、`meaning_witness` |
| R9 快照编码也能作为数据值与存储值解码 | 次要 | 快照格式字节 `32`，与标签 `0`–`4` 和类别字节 `16`–`18` 不相交。证明三个解码器两两拒绝对方的输出，并更新快照的固定向量。 | `formatSnapshot`、`decode_encodeSnapshot`、`decodeStored_encodeSnapshot`、`decodeSnapshot_encode`、`decodeSnapshot_encodeStored` |
| R10 “读元素之前检查”只对列表头对任意后缀陈述 | 次要 | 对每个声明的大小给出一般定理：超出限额时对任意后缀为 `ResourceLimit`。值级的定理对任何剩余预算成立，不以该类的最小成本已通过为前提。<br>- 覆盖：项数、次数、矩阵维数、格数与显示估计（框架与逐项累计）、成员数、字符串与名称长度、整数数位数（字段级与值级）、已知标签的最小成本、快照绑定数及其最小成本、绑定名称长度。<br>- 环境版本与绑定数超出时对任意后缀为 `invalid`。<br>- 快照不再有整段长度检查（R4）。 | `readCapped_encodeNat`、`readField_encodeNat`、`decodeFraction_digits_over`、`decodeValue_rat_digits_over`、`decodeValue_budget_exhausted`、`decodeValue_str_length_over`、`decodeValue_list_count_over`、`decodeValue_poly_name_over`、`decodeValue_poly_terms_over`、`decodeTerms_degree_over`、`decodeValue_matrix_dimension_over`、`decodeValue_matrix_cells_over`、`decodeValue_matrix_text_over`、`decodeEntries_text_over`、`decodeSnapshot_version_unreachable`、`decodeSnapshot_count_unreachable`、`decodeSnapshot_count_over`、`decodeSnapshot_count_budget`、`decodeBinding_name_over` |
| R11 接受不可达的快照状态 | 次要 | 采用不变量：`Snapshot.WF` 与 `decodeSnapshot` 要求绑定数不超过版本号。<br>- 绑定数以 `readField .invalid 版本号` 读取，大于版本号时，不论数位多少，在读任何绑定之前即为 `invalid`；环境版本同样以 `invalid` 对照 $2^{64} - 1$。<br>- 证明 V06 的 `assign` 保持该不变量。<br>- `snapshot_witness` 改用版本 2，并加入版本 1 带两个绑定与版本 0 带一个绑定的拒绝；`default_edges` 的 129 个绑定用版本 200。 | `Snapshot.WF`、`readField`、`decodeSnapshot_count_unreachable`、`decodeSnapshot_version_unreachable`、`assign_length_le`、`snapshot_witness` |
| R12 编码器的成本预检与计费 | 次要 | 新增 `encodeChecked`、`encodeStoredChecked`、`encodeSnapshotChecked`：先规范化，再对接收方限额预检，超出为 `ResourceLimit`；快照编码器对名称次序与可达性为 `invalid`。<br>- 三种编码器与三种解码器都有上下文形式，共用 `runIn` 及其安全定理：工作量不超过上限、限额不变、上下文失败优先。<br>- 计费表 `Schedule` 不依赖 `maxWork`。这一条与 `runIn_quiet` 给出成功条件，并使结果不随 `maxWork` 改变（`runIn_maxWork`，以及六个入口各自的 `*_maxWork` 定理）。<br>- 它们不排除“总是耗尽额度”的计费表：规格允许任意计费量，包括零计费表，以及对每个输入计费 $2^{64}$、在每个合法状态下都失败的计费表。排除后者的只有义务 5 的线性上界，它在本模块之外，由 V08/T02 证明。<br>- 受检编码器写出的字节在同一限额下解码为规范形；`context_kinds_witness` 给出上下文形式的 `unverified` 与 `invalid`。<br>- 计费量仍不在规格内，理由与线性上界见义务 5。 | `Schedule`、`encodeChecked_*`、`decodeStored_encodeStoredChecked`、`decodeSnapshot_encodeSnapshotChecked`、`encodeSnapshotChecked_error`、`runIn_*`、`encodeIn_value`、`encodeStoredIn_value`、`encodeSnapshotIn_value`、`decodeIn_value`、`decodeStoredIn_value`、`decodeSnapshotIn_value`、`context_kinds_witness` |
| R13 遗留受检构造器未列举，承诺的见证缺失 | 次要 | “遗留依赖”逐项列出解码器调用的构造器与检查、它们对应的规格谓词，写明规范性在任何规范化构造之前检查。<br>- 包括 `Matrix::validate` 与 `Value::check`。<br>- 新增多项式受检构造器与环境恢复入口，列为 F07/T04 与 F07/T07 的范围。<br>- 补 ENC-R01 的形状见证，以及 `decodeStored` 与 `decodeSnapshot` 的未知版本定理。<br>- `NumberField::new`（会做因式分解）：版本 1 把它列为现在就未闭合的依赖；版本 2 把它的证明或登记延后到 F07/T05，随数域元素的编码加入（遗留依赖 10）。这不是范围变更：V08/T00 的条款只涉及解码所调用的构造器，版本 1 与版本 2 的解码器都不解码数域元素，不调用它。 | `shape_witness`、`decodeStored_unknown_version`、`decodeSnapshot_unknown_version` |
| R14 “不需要溢出前提”漏了矩阵两维之积 | 次要 | “位宽”逐项列出预检中的乘积与和及其机器字形式：格数用 `checked_mul`；乘以最小成本的预检用除法形式；累计用 `checked_add`；不依靠饱和加法。<br>- 分配上限进入 `classFits`。<br>- `Limits.WordSized` 只含字段类型的范围，移到精化模块，不是调用者前提。<br>- `size_of::<Rational>() = 64` 由编译期断言固定（义务 7）。 | `allocCells`、`Atom.classFits`、`decodeValue_matrix_cells_over` |
| R15 没有“编码器只写出字节”的定理，版本兼容的延后未记录 | 次要 | 新增三种编码器写出的数都小于 256 的定理；记录版本兼容规则留给 F07/T02（义务 6）。 | `encode_lt_256`、`encodeStored_lt_256`、`encodeSnapshot_lt_256` |

再审认为成立的部分保留，并有所扩展：
- 声明的大小在读元素之前对照预算检查，且对任意后缀成立：现在同时覆盖节点与字节，并推广到全部声明的大小。
- 多项式值带变量名，现为 `Ident`。
- 规范化不越过限额（`fits_canonicalize`）：成本与逐项限额都不增加。
- 存储值与快照的成功与失败见证：已扩充。
- 由往返与可靠性唯一确定 `decode` 的接受集合（`decode_eq_ok_iff`）：以“在限额内为值、否则为 `ResourceLimit`”的形式加强，并以单调性定理约束拒绝的种类。

其他语义变化与理由：

- **嵌套深度（范围变更）**
  - 变化：版本 1 以 `maxParseDepth` 限制列表的嵌套，版本 2 去掉这一限制，递归以节点预算为燃料。这一变化扩大了接受集合，需在再审中单独确认；版本 2 的再审确认它正确且已记录。
  - 理由：功能文档与 V06 都只以成本约束集合值，没有嵌套深度的限额（`sessions.md:324-328`、CAS-COLL-001 COL-R08–R09）。保留它会使 L 内的 V06 环境在 L 下无法恢复，与 R4、R7 的要求冲突。
  - 界限：每个值至少一个节点，嵌套深度以节点预算为界。调用者可以把 `max_nodes` 设得很大，所以不 panic 要求解码器与解码值上的每个递归操作都不依赖原生递归深度（义务 10）。只有显式栈解码是不够的：解码器在深值之后的多余字节处与 `unverified` 快照处须丢弃已建成的深值。
- **两阶段验证**：快照先完成全部格式与限额检查再验证，使限额检查先于验证的次序在整个快照上成立，并使结果种类不依赖绑定的先后。恢复入口须采用同样的次序（遗留依赖 9）。
- **接收时不检查指数位宽**：多项式的接收检查以 `check_input` 为准。`Arena::polynomial` 对指数与零常数的位宽检查发生在定义与使用时，不是接收检查。默认限额下二者没有区别：次数不超过 256，其位长不超过 9。
- **规范化**：三种编码器与 `Snapshot.ofEnv` 都先规范化。快照编码器只对名称次序、可达性与版本范围返回 `invalid`。
- **多项式改为稀疏项表**：编码、成本、固定向量 `encode_poly` 与 `same_witness` 随之改变；`stripZeros` 一族删除，规范化只删去零系数项。
- **名称与变量名改为 `Ident`**：空名与非标识符在解码时为 `invalid`，原义务 6 关闭。
- **实现对设计的偏离**：`Encoding.lean` 按设计写出，以下几处与设计不同。
  - `exists_fits`：设计的陈述“`Canonical v → ∃ L, Fits L v`”不成立。`Atom.classFits` 要求格数不超过 `allocCells`，这是任何限额都不能放宽的常数，所以格数超过 $2^{57} - 1$ 的规范矩阵（例如 $2^{32} \times 2^{32}$）不在任何限额内。现陈述为精确刻画 `(∃ L, Fits L v) ↔ WithinAlloc v`，新增谓词 `Atom.WithinAlloc` 与 `WithinAlloc`。`encode_injective` 仍不带限额前提，改由编码的前缀无关性证明（见“接收限额与度量”），ENC-R02 没有变弱。
  - `decodeSnapshot_encode_ne_invalid` 带前提 `s.WF`：不带前提的陈述不成立，因为有些不良构快照的编码是 `invalid`。不可达的绑定数或版本在任何限额下都是 `invalid`；名称次序错误或重名只在其前没有绑定的检查失败时才是 `invalid`，否则是先失败的检查的种类（例如 ENC-R12 中先超出整数限额的快照为 `ResourceLimit`）。受检快照编码器对每个不良构的快照报告 `invalid`（`encodeSnapshotChecked_error`）。前提下的陈述对每个良构快照成立，不要求规范，对任何限额与验证器成立。`decodeStored_encode_ne_invalid` 不带前提。
  - 快照解码写成第一阶段 `readSnapshot` 加验证阶段，行为与设计中的单个函数相同；绑定解码按名称的字节比较次序（`afterName`），`Snapshot.WF` 仍按名称的序陈述，由 `Ident.lt_iff_bytes` 联系。
  - 数据型解码器从不返回 `unverified`，由辅助引理证明，供 `decode_mono` 使用；它取代设计中计划的、关于 `unverified` 的单调性辅助引理。版本 2 再审之后，`decode` 的这一性质登记为 `decode_ne_unverified`，存储值与快照解码器返回 `unverified` 的输入登记为 `decodeStored_unverified_iff` 与 `decodeSnapshot_unverified_iff`；主体解码器 `decodeBody` 与第一阶段 `readSnapshot` 的同一性质仍只是辅助引理。
  - 值级的前缀拒绝定理对任何剩余预算成立，不以该类的最小成本已通过为前提，比设计强。
  - 见证：`decode_limits` 以“`maxParseDepth` 为 0 时，3 个节点的嵌套列表在节点上限 3 下被接受”代替版本 1 的嵌套深度条款；见证限额 `witnessLimits` 为 `Limits.generous 64`，因为字节预算下 8 不足以接受 `[1/2, "ab"]`（24 字节）与 $1 \times 2$ 矩阵（显示估计 18）；`kinds_witness` 另含“上限之内的尾随零数位是 `invalid`”；`stored_witness`、`snapshot_witness`、`env_witness` 与 `snapshot_measure_witness` 比设计多出若干条（例如 `env_witness` 也给出同一赋值在环境字节上限 4 下失败，以及所得快照在该上限下为 `ResourceLimit`）。版本 2 再审之后另有上下文形式的 `context_kinds_witness`。
  - 设计未定的陈述形式：
    - `decodeValue_matrix_cells_over` 有两条：格数超过 `maxMatrixCells` 与 `allocCells` 中较小者；以及显示估计的框架在限额内时，格数按每项最小成本 $(1, 3)$ 超出扣除 $(1, 16)$ 后的剩余预算。
    - `decodeTerms_degree_over` 有两条：次数的数位多于上限，不论数位；次数在前一次数之后且超过 `maxDegree`。`decodeValue_rat_digits_over` 同时覆盖分子与分母。
    - `decode_encode_ne_invalid` 与 `decode_encode_over` 经 `canonicalize` 对任何值陈述；`decodeStored_over` 对任何类别与验证器陈述。
    - `decodeStored_sound` 与 `decodeStored_eq_ok_iff` 另给出“可验证则 `verify` 为真”；三个 `*_invalid_everywhere` 对任何限额与验证器量化。
    - `decodeSnapshot_version_unreachable` 与 `decodeSnapshot_count_unreachable` 各有两条：超出上界的值，以及数位多于上限的数位串，对任意后缀、限额与验证器都是 `invalid`。`decodeSnapshot_count_budget` 假定绑定数既不超过版本号，也不超过 `maxEnvironmentBindings`。
    - `ofEnv_lookup`：一个名称在前后同时未绑定，绑定时两边的值互为同值。`envWithin_assign` 把标识符检查与名称的字节上界作为两个前提。
    - `runIn_quiet` 同时给出结果与工作量；六个 `*_value` 推论给出纯结果的完整刻画，比“纯结果为该值”强。
    - `bytes_total_witness` 的第二条包含第三个成员的标签字节：没有标签时输入是截断的，为 `invalid`。
  - 辅助引理以 `private` 声明。设计列出的辅助引理 `decodeManyWith_forall` 没有重新引入，其内容包含在 `decodeManyWith_sound` 中；版本 1 的名字 `readSize_encodeNat` 不再出现，对应的辅助引理名为 `readSize_encode`。另有不登记的推论：`decodeStored_resourceLimit_anti` 与 `decodeSnapshot_resourceLimit_anti`；`decode_congr`、`decodeStored_congr`、`decodeSnapshot_congr`、`encodeChecked_congr`、`encodeStoredChecked_congr` 与 `encodeSnapshotChecked_congr`，即在接收检查读取的 11 个字段上相同的限额给出相同的结果；`Schedule.amounts_maxWork` 与 `Limits.withContext_maxWork_le`。版本 2 首次交付时 `decodeIn_maxWork` 也是辅助引理，其余五个入口没有这一陈述；再审之后 `decodeIn_maxWork` 改为公开并登记，陈述不变，其余五个入口的同一陈述也已登记（`encodeIn_maxWork`、`encodeStoredIn_maxWork`、`encodeSnapshotIn_maxWork`、`decodeStoredIn_maxWork`、`decodeSnapshotIn_maxWork`），都经上述辅助引理与 `runIn_maxWork` 证明。
- **登记定理的变化**：版本 1 的 97 个登记定理在版本 2 中的去向如下，casxi-cas 的审查说明逐一列出新旧陈述。
  - 陈述形式不变的 27 个：只把 `Option` 换成 `Except`，`Same` 与 `Fits` 的含义随新定义改变。
  - 保留名称但改变陈述的 22 个。
  - 改名且改变陈述的 7 个：`decodeInt_encodeInt`、`decodeFraction_encodeFraction`、`readSize_encodeNat`、`readSize_sound`、`decodeValue_encodeValue`、`decodeBody_encodeValue`、`decodeBinding_encodeBinding`，依次成为 `decodeInt_encode`、`decodeFraction_encode`、`readField_encodeNat`、`readField_sound`、`decodeValue_encode`、`decodeBody_encode`、`decodeBinding_encode`。
  - 改为不登记的私有辅助引理的 6 个：`readDigits_spec`、`readDigits_encode`、`canonicalizeAll_eq`、`canonical_canonicalizeAll`、`encodeValues_eq`、`exists_common_bound`。
  - 删除的 35 个，由上表中的新定理取代：`decodeManyWith_forall`（其内容包含在 `decodeManyWith_sound` 的谓词中）、`readNat_encodeNat`、`readNat_sound`、`NatFits.lt`、`decodeNat_encodeNat`、`decodeNat_sound`、`nodesAll_eq`、`Value.one_le_nodes`、`length_le_sum`、`trailingOk_stripZeros`、`stripZeros_of_trailingOk`、`stripZeros_prefix`、`stripZeros_length_le`、`mem_of_mem_stripZeros`、`nodes_canonicalize`、`nodesAll_canonicalizeAll`、`fitsAt_canonicalize`、`decodeByte_encodeByte`、`decodeByte_sound`、`length_flatMap_encodeByte`、`decodeMany_encode`、`decodeMany_sound`、`decodeMany_forall`、`decode_nodes`、`FitsAt.mono`、`NatFits.generous_mono`、`FractionFits.generous_mono`、`FitsAt.generous_mono`、`fraction_fits_generous`、`Snapshot.bytes_le`、`decodeIn_state`、`decodeIn_valid`、`decodeIn_work_bounded`、`decodeIn_limits`、`decodeIn_failure`。
  - 版本 2 首次交付时登记 181 个定理：保留或改名的 56 个，新增的 125 个。再审之后共登记 195 个：新增 13 个，另把辅助引理 `decodeIn_maxWork` 改为公开并登记；修改复核之后把 `decodeStored_unknown_class` 与 `decodeSnapshot_unknown_format` 改为公开并登记，共 197 个。原有 181 个的相对次序不变，其中只有 `env_witness` 的陈述加强了一个合取项（见“版本 2 的再审与修改”）。

### 版本 2 的再审与修改

版本 2 的独立规格再审（2026-10-18）由三名审查者分别从需求与忠实性、数据编解码的 Lean 严格性、存储值与快照及上下文形式三个视角审查，复核者交叉核对。审查对象是 casxi-cas `verify/encoding-spec-v2` 的 `12f082f`、本提案当时的文本与 `sessions.md` 的 Verification 一节。审查者的 26 个探针与复核者的 5 个探针都重新编译通过，只用标准公理。结论为接受附修改（ACCEPT WITH CHANGES）：
- 版本 1 再审的 15 项裁定全部解决；
- 去掉嵌套深度限额是正确的，并已记录；它带来的保障（义务 10）不完整，见下表第 2 项；
- 两处对设计的偏离（`exists_fits` 的精确刻画与 `decodeSnapshot_encode_ne_invalid` 的前提 `s.WF`）都成立；
- 没有阻塞或主要意见；合并重复后有 11 项次要裁定。

所要求的修改都不改变已有定义或已登记陈述的含义，规格版本仍为 2；只有第 1 项的另一方案会改变 `atomCosting`，没有采用。`Encoding.lean` 的改动只有新增定理与辅助引理、把 `decodeIn_maxWork` 改为公开、加强 `env_witness`，以及相应的文档注释。修改如下：

| 再审裁定 | 修改 | 位置 |
| --- | --- | --- |
| 1 字节总量不计没有正次数项的多项式的变量名，含列表的值与快照的编码可远超 `maxSymbolicBytes` 与 `maxEnvironmentBytes`（B-1、X3） | 只改文档（再审的方案 (a)）：写明字节总量是库的逻辑估计、不计这类变量名，并由模块的度量推导被接受的值与快照的编码长度上界；F07/T08 增加资源用例；集合值计算所得的列表共用这一度量 | ENC-R07；“接收限额与度量”；R1 行；义务 13 |
| 2 义务 10 只覆盖解码器的递归（B-2、X2） | 义务 10 扩展到解码值上的每个递归操作：解码器在拒绝时与 `unverified` 快照之后释放部分与完整的值、编码器、规范化、成本与限额计算、可达之处的复制与显示；各须有迭代或显式栈的形式，或写明实现的深度上界；分派给 F07/T03、F07/T04、F07/T07、F07/T08 与 F05/T01；列出深嵌套测试 | ENC-R06；“可证明设计与提取风险”；栈溢出一段；嵌套深度一段；义务 10、13 |
| 3 R12 行关于计费表的说法过度，计费先于增长没有陈述，V08/T02 缺线性上界的证明（F1、C-1） | 改写 R12 行与 ENC-R11：不依赖 `maxWork` 与 `runIn_quiet` 给出成功条件与 `maxWork` 无关性；只有义务 5 的线性上界（本模块之外）排除总是耗尽额度的计费表；规格允许零计费表。义务 5：计费先于增长由代码审查与测试检查，不由精化检查；V08/T02 证明线性上界。没有新增可选的 `Schedule.Bounded` | ENC-R11；“错误与状态”；R12 行；义务 5、13 |
| 4 受数位上限约束的字段在机器字中组装（X-1） | 这类字段以受检运算在不窄于其限额的类型中组装，溢出以字段的种类报告；变异负例增加环绕的累加器 | “位宽”；变异负例；义务 7、13 |
| 5 没有写明新增的错误种类与互异的映射（F2） | 写明 `InvalidEncoding` 与 `VerificationFailure`，并要求三种拒绝映到三个互不相同的 `ErrorKind`，`resourceLimit` 映到 `ResourceLimit` | 义务 1、13 |
| 6 任务分派与计划不一致（F3） | 目标登记与原子的精化属于 V08/T01–T02，存储值的结果类别与快照的精化属于 V08/T03（在 F07/T07 与 F07/T08 之后）；快照编码器与其受检入口移到 F07/T07；V08/T01 增加对 F07/T04 的依赖，与计划的修订一致 | ENC-R01；“证明目标”；义务 13 |
| 7 入口的 `maxWork` 无关性与“从不 `unverified`”只有私有引理（C-2、F5(e)） | 登记六个入口的 `*_maxWork`（`decodeIn_maxWork` 由私有改为公开，陈述不变）、`decode_ne_unverified`、`decodeStored_unverified_iff` 与 `decodeSnapshot_unverified_iff`；写明主体解码器与快照第一阶段从不 `unverified`、存储值与快照的 `*_resourceLimit_anti` 仍只是辅助引理 | ENC-R08、R10、R11、R12；“错误与状态”；偏离一段 |
| 8 `s.WF` 前提的说明过度（C-3） | 改写：不带前提的陈述因有些不良构快照的编码是 `invalid` 而不成立；不可达的绑定数或版本在任何限额下 `invalid`；次序错误或重名只在其前的绑定检查都通过时 `invalid`；受检快照编码器对每个不良构的快照报告 `invalid` | ENC-R12；偏离一段 |
| 9 受检编码器的往返未登记，上下文形式的见证只有 `decodeIn`（C-4） | 登记 `decodeStored_encodeStoredChecked`、`decodeSnapshot_encodeSnapshotChecked` 与 `context_kinds_witness`（`decodeStoredIn` 与 `decodeSnapshotIn` 的 `unverified`，`encodeSnapshotIn` 的成功与 `invalid`）；`env_witness` 加上所得快照在环境字节上限 4 下为 `ResourceLimit` | ENC-R11；R12 行；偏离一段 |
| 10 若干说法多于模块的陈述（F5(a)–(d)） | （a）登记 `encodeStored_eq_iff_same` 与 `encodeStored_injective`，ENC-R02 的“存储值同理”写明三条；（b）R5 行的（3）收窄到值级与快照级；（c）复用列表改为模块实际使用的名称：删去 `usizeMax`、`ratBits_le_iff` 与 `chargeMany_work`，补上 `fitsLimits_mono`、`Env.empty`、`findField`、`findField_mem`、`assign_ok`、`AllWellFormed`、`poll` 与 `poll_limits`；（d）默认值的行号改为 `src/context.rs:55-84` | ENC-R02、R07；“复用的定义”；“接收限额与度量”；R5 行；需求依据 |
| 11 差异表缺少 `NumberField::new`（F4） | R13 行增加一条：证明或登记延后到 F07/T05，不是范围变更，因为解码器不调用它 | R13 行；遗留依赖 10 |

登记定理由 181 个变为 195 个，辅助引理由 251 个变为 255 个（新增五个 `*_congr`，`decodeIn_maxWork` 改为公开）。新增与改为公开的定理只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。`sessions.md` 的陈述没有因这些修改而改变。修改复核见下。

修改复核由两名审查者（文档与计划、Lean）与一名复核者进行，对象是 `83ba817`、修改后的本提案与计划的修订。11 项裁定全部解决；Lean 一方没有意见：已有定义与登记陈述的含义都没有改变（只有 `env_witness` 加强），新登记的 14 个定理都成立、不空真，复核者另构造了满足各前提的实例。结论为接受附修改，确认四项次要意见，都只改文本或登记，不改变定义与已登记陈述：

| 复核意见 | 修改 |
| --- | --- |
| 手工推导的编码长度上界漏了两个前提：矩阵两维不超过 $2^{64} - 1$（ $255^{31} \times 0$ 的矩阵编码 36 字节，超过上界 34），以及一般形式中的常数应为 $\nu(\mathit{maxInputBytes})$ 而不是默认限额下的 3 | “接收限额与度量”、ENC-R07 与 R1 行写明维数前提，一般形式改用 $\nu(\mathit{maxInputBytes})$；空列表的 2 字节由列表自身的 $(1, 8)$ 支付 |
| 计划行 cas/0.5/F07/T07 没有本提案分派给它的“不依赖原生递归深度” | 计划修订补上：快照编码器、其受检入口与恢复入口在拒绝与 `unverified` 时释放已读绑定，都不依赖原生递归深度 |
| R5 行与 ENC-R03、R12 称三个解码器的未知类别与格式字节都有定理，而存储值的类别字节与快照的格式字节只有私有引理 | 把 `decodeStored_unknown_class` 与 `decodeSnapshot_unknown_format` 改为公开并登记，陈述不变，ENC-R03 引用 |
| 上表第 9 项的位置多列了 ENC-R10，第 1、2 项漏列合并的意见编号 | 改正上表；“提案工作状态”中的分派写明原子与存储值、快照各属哪项任务 |

登记定理因此为 197 个，辅助引理 253 个。复核者驳回了一项（模块说明中“相同的载荷”按模块对“同值”的定义并不过度）。

## 验收与修复规则

- 规格审查与实现审查分开记录。版本 2 须经独立规格再审，规格审查者不得参与编写。再审与修改复核都为接受附修改，所要求的修改都已写入（见“版本 2 的再审与修改”）；规格合并前须通过完整检查；合并后 cas/0.5/F07/T03 的实现评审可以开始，cas/0.5/V08/T00 待依赖的 cas/0.5/V02/T00 结案并重新核对复用的 V02 定义后结案。
- 功能验收沿用 cas/0.5/F07/T08。形式化验收要求：
  - 目标 `stable-encoding` 进入 required 门并取得收据；
  - 变异负例全部被拒绝；
  - 公理审计只含标准公理、登记的无约束声明与经审查的可信项。
- 证明揭示实现违反本提案时，修复生产代码并保留回归；工具问题修工具，不弱化规格。
- 本地门、干净主机与 CI 分别记录；未运行项写 NOT RUN。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护；版本 1 的再审结论见 [规格再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md)。

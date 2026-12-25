---
kind: adr
date: 2026-11-28
status: accepted
projects: [krepi]
relations:
  - {type: revises, adr: ADR-0023, part: "第 1.2 节 G-37、G-38"}
  - {type: revises, adr: ADR-0067, part: "决策 11；第 1.2 节条目的修订表中的 G-38"}
concludes: [OD-K38]
basis: [progress/history/krepi/2026-11-28-v00-t16-start.md, progress/history/krepi/2026-11-28-v01-t01-plan-change.md, progress/history/krepi/2026-11-28-v01-t01-stop.md]
---

# ADR-0069：krepi 变异中提取不完整或生成定义建不起来的另计为 untranslated（修订 ADR-0023 G-37、G-38 与 ADR-0067 决策 11）

- 日期：2026-11-28（America/Los_Angeles）；负责人的决定作于同日。
- 编号：0069。写作时 main（`13e7d7e8`，koine #722 的合并提交）上最大的编号是 0068（[ADR-0068](0068-krepi-fast-line-jobs.md)）；本机各 worktree、本地分支与 origin 的全部分支中都没有占用 0069 的草稿。检查脚本要求编号连续，开 PR 与合并前再查一次，先合并者取号。
- 状态：已采纳（经负责人批准后合并）。标“负责人已定”的各条直接来自负责人第 140、141、146、148、150–154 项（OD-K37、OD-K38），写明题号；标“规则推出”的各条由决定按 ADR-0023、ADR-0067、krepi `docs/formal-verification.md` 的现行规则与 `krepi/0.1/V00/T16` 的任务行推出；标“设计定”的是起草时为使两种情形能机械地区分而作的选择（生成文件装不进 stage 归哪一种、判别规则 U1–U9 的条目、字段与原因的写法、上限按一个作业计、`formal check` 的几项核对），随本 ADR 审阅批准：负责人第 154 项在审阅时逐条列出、全部批准，收据不升 `schema` 另由第 153 项定。本 ADR 与 `krepi/0.1/V00/T16` 的[开工记录](../../progress/history/krepi/2026-11-28-v00-t16-start.md)在同一个 PR 中提交（第 148 项）；规则以本 ADR 为准，该任务的 krepi PR 合并后，对使用者以 krepi `docs/formal-verification.md` 的 Mutants、Judging the build of a mutant、Source mutants and survivors 与 Receipt 各节为准。
- 后续变更：2026-12-24 开工时的 [计划变更](../../progress/history/krepi/2026-12-24-v00-t18-start-plan-change.md)（KD-500，OD-K187）改决策 5 末段的一处读法，条文不改：“`cargo check` 建不起来”自 `krepi/0.1/V00/T18` 的批 1 合并起读作“`cargo build` 建不起来”。与 Charon 自己跑的是同一条命令，所以移进 `unbuildable` 的只有 rustc 自己拒绝的源码（下标越界、常量溢出一类，从前走到 Charon 才失败、记为未翻译）；rustc 接受而 Charon、Aeneas 或生成定义的构建不过的，照旧记未翻译、照旧有上限。第 150 项没有选的是把翻译不成的并入 `unbuildable`，这里不并。
- 依据：负责人 2026-11-28 在协调会话（`krau1`）中以结构化问题作出的决定。回答原文在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/krepi/v01-t01/owner-answers.md`（不入库），照录如下；第 142–145、147、149 项属排位、停点、代理额度、`krepi/0.1/V01/T01` 的预算与重跑范围，见 [计划变更记录](../../progress/history/krepi/2026-11-28-v01-t01-plan-change.md) 与开工记录：
  1. 第 140 项：“2026-11-28T11:0xZ（批 8 测量运行 46126482939 的源码变异）：fdt `logical` 103 个中 102 个被杀死、0 存活、1 个不确定（`cpus.rs:144:55`，`&&` 改 `||`，生成的 `Funs.lean` 缺 `Decidable «matches»` 建不起来），该次判 REJECTED、不写存活清单，D3 第 2 点在 fdt 上缺 `logical`；选“停止，先改门再重跑”（非推荐项；推荐的是记偏离接受、登记发现）：照 TS-07 第 5 项停在 D3 第 2 点、记 BLOCKED；计划变更新建 S 级行，把这种变异像 `cargo check` 建不起来那样计数；它合并后在临时分支上另发一次手动运行重跑 fdt `logical`，再继续批 8。未选：记偏离接受；按区间重跑缩小缺口。”
  2. 第 141 项：“2026-11-28T11:1xZ（第 140 项之后的新行）：范围与预算选“M，连登记变异一起改”（非推荐项；推荐的是 S、1 PR、把源码变异中生成代码建不起来的计入 `unbuildable`）：登记变异的同类情形（提取不完整或生成代码在证明模块之外建不起来，现在判不确定使运行失败）一并处理，预算 M。未选：S 计入不能构建；S 另设一类。”
  3. 第 146 项：“同时：V00/T16 对登记变异的处理选“专门结论但仍失败”（推荐项）：登记变异提取不完整或生成代码建不起来时，结论写明是哪一种与位置，照旧使运行失败；V01/T01 的 D3 第 1 点不改。未选：登记变异也不使运行失败。”
  4. 第 148 项：“同时：ADR 的位置选“随 V00/T16 的开工记录”（推荐项）：本 PR 不写 ADR；V00/T16 开工时以结构化问题定类名、计数、结论名等设计，写成 ADR，与开工记录同一个 PR。未选：现在就写进本 PR。”
  5. 第 150 项：“2026-11-28T13:0xZ（V00/T16 开工前的 ADR 设计①）：源码变异中提取不完整或生成定义在证明模块之外建不起来的，选“另设一类 untranslated”（推荐项）：清单与收据新加计数 `untranslated` 与同名列表（每项点位、算子、`find`、`replace`、所在运行的收据 SHA-256、原因；原因以 `extraction` 或 `generated build` 开头，写出生成文件与位置），不算杀死、存活或 `unbuildable`；生成数 = 杀死 + 存活 + `unbuildable` + `untranslated`；清单 schema 2 → 3。未选：并入 unbuildable。”
  6. 第 151 项：“同时（ADR②）：登记变异的同类情形选“状态不变，原因改头”（推荐项）：状态仍是 REJECTED，原因由 `inconclusive` 开头改为 `untranslated` 开头，写明是提取不完整还是生成定义建不起来、所在文件与行；合并、收据与金丝雀的状态集合不动。未选：新增状态 UNTRANSLATED。”
  7. 第 152 项：“同时（ADR③）：源码变异的 `untranslated` 选“设上限 5%”（推荐项）：一次运行中超过生成数的 5%（至少允许 1 个），单元不为 VERIFIED、不写清单。未选：固定上限 3 个；不设上限。”
  8. 第 153 项：“（V00/T16 开工记录核对的 M3）：收据的 `source_mutants` 加 `untranslated` 列表，选“就地扩展 schema 7”（推荐项）：照 `source_mutants` 已有的例外就地加字段，旧收据缺这个字段时读作空列表，FV 写明是同一例外。未选：升到 schema 8。”
  9. 第 154 项：“同时：ADR-0069 中起草时定的其余设计（判别规则 U1–U9；生成文件装不进 stage 归 `extraction`；上限按一个源码变异作业计 max(1, ⌊g/20⌋)；计数即列表长度；`formal check` 另核对算子归属与每次运行的上限；登记变异 Rust 编译不过时也写成 `untranslated, extraction`、照旧使运行失败）选“全部批准”（推荐项）。未选：登记变异一条另定（`does not compile`）。”
- 关系：
  - 修订 [ADR-0023](0023-krepi-proof-gate.md) 第 1.2 节的 G-37 与 G-38（G-38 为经 [ADR-0067](0067-krepi-gate-lanes-and-parts.md) 第 1.2 节条目的修订表改写后的文字），见决策 12。
  - 修订 ADR-0067 的决策 11 与它第 1.2 节条目的修订表中的 G-38 一行，见决策 12、13。
  - 两份 ADR 的正文不改，页首“后续变更”一条的注记随本 PR 加入（修订关系要求加注记，[文档元数据](../governance/metadata.md#adr)）；两份 ADR 的其余条目不改（见“未改变的事项”）。本 ADR 只记录负责人决定，与开工记录同一个 PR，按 TS-03 不计入任何任务预算。
- 基线：koine main@`13e7d7e8`；krepi main@`eacbd86`（`krepi/0.1/F00/T09` 批 1 的合并）。
  - koine：A23:n、A67:n 指上述提交上 ADR-0023、ADR-0067 的第 n 行；P:n、KP:n 指 [krepi 0.1 计划](../../plans/krepi-0.1.md)、[krepi 交付计划](../../plans/krepi.md) 第 n 行；SR 指 `krepi/0.1/V01/T01` 批 8 的 [停止记录](../../progress/history/krepi/2026-11-28-v01-t01-stop.md)，MIG 指 [旧编号对照](../../plans/krepi-id-migration.md#krepi01v01t01-批-8-中的计划变更2026-11-28) 中该次的一节。
  - krepi：FV:n 指 `docs/formal-verification.md`@`eacbd86`；F:n、CAL:n 指 `.github/workflows/formal.yml`、`formal-calibration.yml`@`eacbd86`；`*.rs` 指 `xtask/src/formal/` 下的同名文件@`eacbd86`。
  - 运行 46126482939 是 `krepi/0.1/V01/T01` 批 8 的测量运行（临时分支 `tmp/v01-t01-measure`，head `2c8e251`）；收据 M 是它的源码变异作业 `fdt --operator logical` 的收据（`runs/1795856815-8-0/receipt.json`，SHA-256 `4d8a11d6…`），日志 L 是该次第 31 条命令（`target-build`）的两份输出 `logs/0031-target-build.stdout` 与 `.stderr`；都在项目组工件目录 `artifacts/krepi/v01-t01/b8/measure/a1/mutants/fdt-2/` 下（不入库）。
- 公开性：本 ADR 在私有的 koine 仓库中。`krepi/0.1/V00/T16` 写进 krepi `docs/formal-verification.md` 的文字只写判别规则、计数、字段与结论，不写本 ADR、任务、发现与负责人决定的编号，不提私有仓库（[krepi 交付计划](../../plans/krepi.md#项目边界) 的“文档语言与角度”一条）。

## 背景

1. **触发的情形。** 运行 46126482939 中 fdt `logical` 的 103 个源码变异，102 个被杀死，`kernel/src/fdt/cpus.rs:144:55`（第二个 `&&` 改为 `||`）一个提取完整、装进了 stage，证明构建失败（SR“受阻的原因”）。日志 L 的标准输出依次是：`✖ [1836/1861] Building KrepiGen.Fdt.Funs (16s)`；一行 `trace:`；`error: KrepiGen/Fdt/Funs.lean:1619:5: failed to synthesize` 与它的续行（`Decidable «matches»`、空行与 `Hint:` 一行）；``warning: KrepiGen/Fdt/Funs.lean:1614:2: declaration uses `sorry` ``；失败摘要 `Some required targets logged failures:` 与 `- KrepiGen.Fdt.Funs`。标准错误是 `error: build failed`。Lake 以 1 退出，命令的类为 PROOF_FAILURE（收据 M 第 31 条命令）。日志中没有证明模块的作业行：失败的生成模块之后，Lake 不再构建导入它的证明模块。
2. **现在怎样判。**
   - 构建之前（FV:3527–3531，`mutants.rs` 的 `prepare`，:353–439）：提取不完整（FV:1647 起“Extraction”的 Complete 一行：Aeneas 以 0 退出、没有报 `[Error]`、至少写出一个 Lean 文件）判 “inconclusive, its extraction failed: <诊断>”（:424–427）；生成文件装不进 stage（`externals.rs` 的 `install` 给出的内层错误：审阅过的外部声明文件缺失或与模板不合，:47–112）判 “inconclusive, its generated files cannot be installed: <原因>”（:430–433）。两者都不构建。
   - 构建之后（`judge`，:445–487；`verdict`，:215–243）：通过即被接受；Lake 或它运行的 Lean 进程被杀或超时（含日志中 `error: Lean exited with code N` 且 N 大于 128，`outcome.rs:188–200`）判工具失败；其余失败读日志，满足 FV:3561–3583 的 10 条（`lean.rs` 的 `confined_errors`，:784–874）才按声明范围判被拒或存活，不满足判 “inconclusive, the build did not fail in the proofs alone: …”（:473–479）。日志 L 不满足第 4 条（两条消息在证明模块之外）、第 5 条（`KrepiGen.Fdt.Funs` 的作业为 `✖`）与第 9 条（摘要列的不是证明模块），收据 M 中单元 `mutants/fdt` 的原因即为此。
3. **两类变异的结论。** 登记变异每个一个单元，除 `VERIFIED` 外的结论都使运行失败（FV:3543–3548），inconclusive 的状态为 REJECTED。源码变异共一个单元 `mutants/<目标>`（`mutants.rs:81–83`）：`generated`（:1023–1111）计杀死、存活与 `cargo check` 建不起来的 `unbuildable`，其余的记为 “tell nothing”，有一个单元就为 REJECTED，不写草稿，命令不写清单、以 1 退出（FV:3687–3694）。所以一个这样的变异使整次运行没有存活清单（SR、KD-281）。
4. **清单、合并与核对。** 存活清单 schema 2（`mutants.rs:54`，FV:3709–3718）：`target`、`commit`、`operators`、`runs`（每次运行的目录、`run_id`、算子、`part`、`generated` 与两个 SHA-256）、计数 `generated`、`killed`、`unbuildable`、`not_unique` 与 `survivors`（每条有 `point`、`operator`、`find`、`replace`、`function`、`receipt_sha256`、`class`、`reason`）；存活的个数是 `survivors` 的长度，没有另写。命令只写自己这一次运行的清单，一个目标的清单由同一 CI 运行中各作业的清单人工合成，不由命令合并（FV:3700–3707；A67 决策 11）。`formal check` 经 `inventory.rs:441` 调 `list_problems`（`mutants.rs:1172–1242`）核对 schema、路径、各次属同一 CI 运行、算子与分次、收据不重、`generated` 等于各次之和与存活者的类、原因与所属运行；不核对 `generated` 是否等于杀死、存活与 `unbuildable` 之和。入库的清单只有校准目标的 `verification/qualification/calibration/mutants/calibration.json`（schema 2，51 = 50 + 1 + 0）；`verification/mutants/` 下还没有。
5. **收据。** `receipt.json` 为 schema 7（FV:2610）；`source_mutants` 记录有 `qualification` 与 `part`（FV“Receipt”一节的表）；FV:2776–2780 写明 schema 7 曾就地扩展、加入 `part` 与 `source_mutants`，扩展之前写的收据没有这些字段、读作 `null`。`formal merge` 只读同一运行的收据（`merge.rs:387–392` 核对 schema 7），照收据带过单元的状态与原因；状态词表在 `outcome.rs`。F:2166 与 CAL:1023 的作业摘要读清单的各计数。
6. **生成模块。** 提取以 `-namespace KrepiGen.<module> -subdir KrepiGen/<module path>` 写出生成模块（FV:1659），目标的 stage 装入 Aeneas 写的文件，模板处换成审阅过的外部声明（FV:3389–3394）；它们都在 stage 的 `KrepiGen/<module path>/` 下。fdt 的 `module` 为 `Fdt`，page-tables 为 `PageTables`。
7. **条文。** G-37（A23:187）写“提取失败为 INCONCLUSIVE……其余结论（ACCEPTED、INCONCLUSIVE、被杀）都使门失败”；G-38（经 A67:193 改写）写源码变异“经 G-37 的判定逐个运行”；A67 决策 11（A67:133–137）写同一目标各次的存活清单合并、`formal check` 核对区间不交、不缺。源码变异的这类变异不使运行失败，与 G-37 的条文不合，所以要修订条文，不只改读法（[计划变更记录](../../progress/history/krepi/2026-11-28-v01-t01-plan-change.md)“新行”一节）。
8. **之后的重跑。** 本 ADR 的实现合并之后，`krepi/0.1/V01/T01` 在同一次手动运行中重跑两个目标的全部源码变异（MIG“重测与重跑”，负责人第 147 项）；运行 46126482939 中各作业的生成数：fdt `equality` 108、`logical` 103、`method` 16，page-tables 三个算子合起来 107。

## 决策

### 类与两种情形（第 141、150、151 项）

1. **另设一类 `untranslated`（负责人已定，第 150、151 项）。** 变异的翻译（提取、装入与生成定义的构建）不成、证明模块因此无从判定的，归 `untranslated`，分两种，名字即原因的开头：`extraction` 与 `generated build`。它们不是被杀、存活或 `unbuildable`，也不是其余的 inconclusive。源码变异照决策 6–10 计数，登记变异照决策 11 写结论。
2. **`extraction`：提取不完整与生成文件装不进 stage（负责人已定：“提取不完整”，第 141、151 项；生成文件装不进 stage 归这一种为设计定，第 154 项批准）。**
   - 提取不完整：FV“Extraction”的 Complete 不成立，而提取的命令（Charon、Aeneas）都不是工具失败、没有碰到预算（这两种照旧使单元为 TOOL_FAILURE 或 BUDGET，FV“Results”）。
   - 生成文件装不进 stage：`externals::install` 给出内层错误（审阅过的外部声明文件缺失、声明了模板没有的公理、用 `sorry`、定义了没有模型提供的声明）；外层错误（读写文件失败）照旧是工具失败。
   - 理由：两者都在任何 Lean 构建之前，由提取的产物决定（Aeneas 给出的模板与审阅文件不合，是这次提取的产物与登记的外部声明不合），证明模块都没有构建；归 `generated build` 则那一种的“文件与位置”指不到 Lean 的消息。
3. **`generated build`：生成定义在证明模块之外建不起来（负责人已定：第 141、151 项；判别的条目为设计定，第 154 项批准）。** 变异的证明构建失败，Lake 与它运行的 Lean 进程都不是被杀或超时，日志不满足 FV:3561–3583 的第 1–10 条，而满足下列全部各条时，为 `generated build`。条目与第 1–10 条并列，`krepi/0.1/V00/T16` 把它们写成 FV“Judging the build of a mutant”一节中第 1–10 条之后的另一组编号的条目：
   - U1：Lake 以 1 退出（同第 1 条）；
   - U2：没有一行是 `error: Lean exited with code <n>`（同第 2 条）；
   - U3：没有一行是 `info: stdout:`、`info: stderr:` 或 `info: stdout/stderr:`（同第 3 条）；
   - U4：每条带位置的 `error:` 与 `warning:` 消息都在本目标的生成模块的文件中，即 stage 中 `KrepiGen/<module path>/` 下的文件（`<module path>` 是注册表中本目标的 `module` 换成路径，fdt 为 `KrepiGen/Fdt/`，路径含末尾的斜杠；含代替模板装入的审阅过的外部声明），其中至少一条是 `error:`；
   - U5：标 `⚠` 或 `✖` 的作业行都是本目标的生成模块，即模块名以 `KrepiGen.<module>.` 开头（含末尾的点，校准的 `KrepiGen.Calibration.` 因此不含 `KrepiGen.CalibrationPlanned.` 下的模块），其中至少一行是 `✖`；
   - U6：每个 `✖` 作业在它的作业行之后、下一行作业行之前，有一条在它自己文件中的 `error:`（同第 6 条）；
   - U7：除最后的 `error: build failed` 外，没有别的不带位置的 `error:` 或 `warning:` 行（同第 7 条）；
   - U8：日志有失败摘要 `Some required targets logged failures:`（同第 8 条）；
   - U9：摘要只列本目标的生成模块（同 U5 按模块名的前缀认），所列的每个都有一个 `✖` 作业，且有在它的文件中的 `error:`（对应第 9、10 条）。

   作业行、`trace:` 行、其余 `info:` 行与续行的读法同第 10 条之后的一段（FV:3584–3585）。第 1–10 条要求失败只在证明模块中，U4、U5、U9 要求失败只在生成模块中，两组不会同时成立。U9 比第 10 条严：摘要所列的生成模块只有 `⚠`、没有 error 时不在其内，照旧 inconclusive，不放宽现有的判定。日志 L 满足 U1–U9，判为 `generated build`。
4. **判别读的是什么（设计定，第 154 项批准）。** 只读这一个变异自己的产物：提取的结果（Complete 与诊断）、`install` 的内层错误，以及证明构建这一条命令的退出状态与日志（标准输出之后接标准错误，同 `process.rs` 中命令的 `output`）。不读别的运行、别的命令，不重跑 Lean，也不查 Lean 环境。
5. **照旧的情形（负责人已定：任务行 D1 末句与第 146 项；逐项为规则推出）。**
   - 日志不满足第 1–10 条，也不满足 U1–U9：照旧 inconclusive，例如 Lean 不以 1 结束（U2）、有进程输出（U3）、消息在生成模块与证明模块以外的文件（规格、模型、资格用例、别的目标的生成模块等）、证明模块与生成模块都有失败、没有失败摘要；原因照旧以 “inconclusive, the build did not fail in the proofs alone” 开头。登记变异照旧 REJECTED，源码变异照旧使单元不为 `VERIFIED`、不写清单。
   - 被杀或超时（含 `error: Lean exited with code N` 且 N 大于 128）照旧判 TOOL_FAILURE（G-08）；单元中有命令为工具失败或碰到预算时，照旧为 TOOL_FAILURE 或 BUDGET。
   - 声明范围不成表、模式不恰好出现一次、`fails` 中的名字不是证明模块的顶层定理，照旧（FV:3517–3557）。
   - `cargo check` 建不起来的源码变异照旧计入 `unbuildable`，没有唯一文本的点照旧计入 `not_unique`。

### 源码变异（第 150、152 项）

6. **计数与清单（负责人已定，第 150 项；字段的写法为设计定，第 154 项批准）。**
   - 属于两种情形的源码变异不判为杀死或存活，计入 `untranslated`。生成数 = 杀死 + 存活 + `unbuildable` + `untranslated`；`not_unique` 照旧不在生成数中。
   - 存活清单的 `schema` 由 2 改为 3，加一个字段 `untranslated`：每个这样的变异一条，依运行、再依点的次序，字段为 `point`（`<file>:<line>:<column>`，同存活者）、`operator`、`find`、`replace`、`receipt_sha256`（所在运行的收据，同存活者）与 `reason`。其余字段不变；`runs` 的各项不加字段，每次运行的条数由 `receipt_sha256` 数出。
   - “计数 `untranslated` 与同名列表”读作：计数是列表 `untranslated` 的长度，同存活数是 `survivors` 的长度；同一 JSON 对象中不能有两个同名的键。打印与作业摘要中写出这个数（决策 10）。
   - 原因：`extraction: not complete: <诊断>`（提取的诊断，以 `; ` 连接；提取不完整时多半没有生成文件，位置只有诊断中 Charon 与 Aeneas 报出的那些）；`extraction: generated files cannot be installed: <原因>`（`install` 的内层错误，写出审阅文件与声明）；`generated build: <文件>:<行>:<列>: <消息>`，逐条写日志中在生成模块文件里的带位置的 `error:`（消息取该行位置之后的文字），依日志次序以 `; ` 连接，多于三条时写前三条与 `…`。日志 L 的原因为 `generated build: KrepiGen/Fdt/Funs.lean:1619:5: failed to synthesize`。
   - 上限之内（决策 7），其余变异都被杀死、存活或 `unbuildable` 时，单元为 `VERIFIED`，命令照常写清单、打印各计数、以 0 退出；单元的原因为 `null`。
7. **上限按一次运行计（负责人已定：5%、至少允许 1 个，第 152 项；按一次运行即一个源码变异作业计为设计定，第 154 项批准）。**
   - 一次运行生成 g 个变异，允许的 `untranslated` 为 a = max(1, ⌊g / 20⌋)；多于 a 个即超过“生成数的 5%（至少允许 1 个）”。例：g = 103 时 a = 5，g = 16 时 a = 1。
   - 超过时，这一次运行的这类变异照其余 inconclusive 处理：单元为 REJECTED（状态集合不变），原因写 `<n> untranslated mutants, more than the <a> that <g> generated mutants allow: ` 与各条的 `<point>: <reason>`（以 `; ` 连接）；与其余 “tell nothing” 的变异同时出现时两段依次写出、以 `; ` 隔开；不写草稿与清单，命令以 1 退出。收据照样逐条列出它们（决策 8）。
   - 一次运行是一条 `formal mutants` 命令，即 A67 决策 11 的矩阵中的一个作业（一组算子，或一个算子的一个区间 `--part i/k`）。理由：第 152 项的“单元不为 VERIFIED、不写清单”说的是一次运行的单元与它写的清单，只有一次运行能决定；一个目标的清单由各作业的清单在它们结束后人工合成（背景 4），合成时各次的单元早已定了；`formal check` 在合成的清单上逐次核对同一上限（决策 9）。
   - 后果：一份 r 次运行的清单至多有 Σ max(1, ⌊gᵢ / 20⌋) 条，运行小时可多于全部生成数的 5%。按运行 46126482939 的生成数，fdt 三个作业至多 5 + 5 + 1 = 11 条（227 个中约 4.8%），page-tables 至多 5 条；按 `--part` 分成 k 次时，每次至少允许 1 个。
8. **收据（负责人已定：收据加列表为第 150 项，就地扩展 schema 7 为第 153 项）。**
   - `source_mutants` 记录加 `untranslated`：这一次运行中属于两种情形的每个源码变异，依点的次序，字段为 `point`、`operator`、`find`、`replace` 与 `reason`（收据不能写自己的 SHA-256，所以不带 `receipt_sha256`）；超过上限或单元因别的原因不为 `VERIFIED` 时照样列出；没有时为空列表。
   - 收据的 `schema` 仍为 7，照 FV:2776–2780 已有的做法就地扩展：扩展之前写的收据没有这个字段，读作空。这样读不会错：扩展之前这类变异从不计数，只会使单元为 REJECTED。不升为 8 的理由：第 150 项只写了清单的 schema 改动；升 schema 要连带改 `formal merge` 的 schema 核对、金丝雀与校准的读取，它们的含义都不变，超出两种情形（任务行“不含”的末项）。源码变异的运行是 SCOPED，不进合并，合并不读 `source_mutants`。
9. **`formal check` 的核对（负责人已定：和的核对为任务行 D2；其余为设计定，第 154 项批准）。** 在 `list_problems` 现有各项之外：
   - 只认 schema 3：schema 2 的清单与缺 `untranslated` 字段的清单都被拒绝（报 schema 不符或不能解析）；
   - `generated` 等于 `killed`、`survivors` 的个数、`unbuildable` 与 `untranslated` 的个数之和；
   - `untranslated` 的每一条：`reason` 不为空白，且以 `extraction` 或 `generated build` 开头；`receipt_sha256` 是清单中一次运行的收据；`operator` 是该次运行的算子之一；
   - 每次运行：`receipt_sha256` 为它的收据的条数不超过 max(1, ⌊该次 `generated` / 20⌋)。
10. **打印、作业摘要与校准（规则推出）。**
    - 命令打印的计数一行在 `do not build` 之后加 `<n> untranslated`。F:2166 与 CAL:1023 的作业摘要加 `\(.untranslated | length) untranslated`，两处同源，`formal-canary.yml` 与 `formal-calibration.yml` 中要求与 `formal.yml` 同源的测试随改。
    - 校准目标的清单改写为 schema 3、加 `"untranslated": []`，其余不变（51 = 50 + 1 + 0 + 0）。金丝雀不跑源码变异，不改。

### 登记变异（第 146、151 项）

11. **结论（负责人已定，第 146、151 项）。** 登记变异属于两种情形时，状态仍为 REJECTED，原因以 `untranslated, ` 开头，后接决策 6 的同一段文字，写明哪一种与所在的文件与位置，例如 `untranslated, generated build: KrepiGen/Fdt/Funs.lean:1619:5: failed to synthesize`、`untranslated, extraction: not complete: <诊断>`。它照旧使运行失败（FV:3547–3548）；`formal merge` 照旧带过单元的状态与原因，合并、收据与金丝雀的状态集合不变；`krepi/0.1/V01/T01` D3 第 1 点“结果不确定的变异按门失败计”不变。登记变异的其余结论（被拒、存活、决策 5 所列的各项）不变。登记变异不跑 `cargo check`，Rust 编译不过的登记变异提取不完整，写作 `untranslated, extraction: not complete: ` 加 rustc 的诊断（规则推出）。

### 修订的条文

12. **ADR-0023 第 1.2 节的 G-37、G-38 改为下表（规则推出）。** 写法同 ADR-0023 第 1.1 节；G-38 以 A67:193 改写后的文字为底。交付列为 `krepi/0.1/V00/T16`，测试列与该任务的 D1–D3 一致，由它的开工记录冻结。

| 编号 | 要求 | 防什么 | 来源 | 首用（交付） | 测试 |
| --- | --- | --- | --- | --- | --- |
| G-37 | 变异判定：变异的模式在文件中恰好出现一次；`fails` 中的名字都是本目标登记、并在证明模块中存在的顶层定理。只有构建失败只发生在证明模块、错误按 Lean 记录的声明范围落在点名的定理内、Lake 日志满足冻结的限定规则（Lake 状态为 1、Lean 以 1 退出、没有 `info: stdout:` 或 `info: stderr:` 等，共 N 条）时，变异才算被拒。提取不完整或生成文件装不进 stage（`extraction`），或构建只因本目标的生成模块失败、日志满足 ADR-0069 决策 3 的 U1–U9（`generated build`）的，是 `untranslated`：登记变异的结论为 REJECTED，原因以 `untranslated` 开头，写明哪一种与所在的文件与位置；源码变异照 G-38 计数。其余不能判定的为 INCONCLUSIVE，被杀或超时为工具失败。登记变异除被拒之外的结论（ACCEPTED、`untranslated`、INCONCLUSIVE、被杀）都使门失败 | ADR-0023 原列；生成代码建不起来被当成关于证明的结论（被拒或存活）；登记变异建不起来时原因与其余不确定混在一起，看不出是登记有误还是门有问题；生成模块目录以外的失败（其余手写模块、进程输出、Lean 异常退出）被当成翻译不成而放过 | ADR-0023 原列的来源；负责人第 141、146、150、151 项；运行 46126482939 中 `kernel/src/fdt/cpus.rs:144:55` 的构建日志（SR） | `krepi/0.1/V01/T01` #34 的重跑（交付 `krepi/0.1/V00/T16` #33） | ADR-0023 原列的测试照旧；登记变异两种情形各 1 例，其余 inconclusive 的原因与结论不变 1 个负例；`generated build` 以运行 46126482939 的构建日志作夹具 1 例（与 G-38 共用） |
| G-38 | 源码变异与存活分类：`cargo xtask formal mutants <目标>` 按开工记录冻结的算子清单对冻结入口生成变异，经 G-37 的判定逐个运行（SCOPED，单独的作业）。这个作业以 `needs` 接在同一 workflow 运行的资格作业之后，读同一运行的资格收据：它的提交、树与镜像摘要等于本次检出，资格作业已完成、资格用例的单元都成立，否则不运行变异、判 TOOL_FAILURE；所读收据的 SHA-256 写入本次收据。它不跑资格回归，也不跑全部组件的基础轮，只提取本目标（与导入锥所需的目标）并构建本目标证明模块的导入锥作为种子。`formal.yml` 的源码变异作业按输入的目标与分次（算子组或点的区间）展开为矩阵，同一次手动运行可以跑多个目标、每个目标多次，各作业以 `needs` 接在同一个资格作业之后，制品名互不相同；一次可以只跑一部分算子，单个算子可以按点的区间分次；每次 ≤14,400 s；同一目标的各次属同一次运行（同一 `run_id`），点集两两不交、合起来等于全部点。G-37 判为 `untranslated` 的变异不判为杀死或存活，也不计入 `unbuildable`，计入 `untranslated`，在存活清单（schema 3）中逐个写出点位、算子、`find`、`replace`、所在运行的收据 SHA-256 与原因，在收据中逐个写出点位、算子、`find`、`replace` 与原因；生成数等于杀死、存活、`unbuildable` 与 `untranslated` 之和。每一次（一个源码变异作业）的 `untranslated` 不超过 max(1, ⌊生成数 / 20⌋) 时，单元不因它们而不为 VERIFIED、照常写清单；超过时单元为 REJECTED、不写清单。合并后的存活者与 `untranslated` 连同提交、算子清单与每次收据的摘要写入 `verification/mutants/<目标>.json`；每个存活者归入缺引理、无任何定理、语义等价之一，有未分类的、各次的区间相交、缺段，生成数不等于四项之和，`untranslated` 的一条缺原因或原因不以 `extraction`、`generated build` 开头、不属清单中的运行，或每一次（一个源码变异作业）的条数超过上限，即 `formal check` 失败；“无任何定理”类的函数计入覆盖棘轮的报告。不读其他运行或其他提交的结论 | ADR-0067 所列；一个翻译不成的变异使整次运行没有存活清单（KD-281）；翻译不成的变异被当成存活或杀死；清单的计数与条目对不上；翻译不成的变异多到源码变异名存实亡 | ADR-0067 所列的来源；负责人第 140、141、150、152 项；收据 M | `krepi/0.1/V01/T01` #34 的 D3 第 2 点（交付 `krepi/0.1/V00/T16` #33） | ADR-0067 所列的测试照旧；两种情形各 1 例（`generated build` 一例照运行 46126482939 的构建日志构造）；构建日志有 `error: Lean exited with code <n>` 或进程输出时照旧 inconclusive、单元不为 VERIFIED 1 个负例；计数之和不符或缺原因的清单被 `formal check` 拒绝 1 个负例；被杀或超时的构建照旧判 TOOL_FAILURE 1 个负例；一个作业超出上限时单元不为 VERIFIED、不写清单，清单中每一次的条数超出上限时 `formal check` 拒绝，1 个负例 |

13. **ADR-0067 决策 11（规则推出）。** 第 3 点中“各次的存活清单合并后写进 `verification/mutants/<目标>.json`，连同提交、算子清单与每次收据的摘要；`formal check` 核对区间不交、不缺”之后加：各次的 `untranslated` 条目一并合并，每条带所在运行的收据 SHA-256；`untranslated` 的上限按每一次（一个作业）计（决策 7），`formal check` 在合并的清单上逐次核对，并核对生成数等于杀死、存活、`unbuildable` 与 `untranslated` 之和（决策 9）。决策 11 的其余各点与决策 10、12 不变。

### 适用范围

14. **适用范围与以后各行（规则推出）。** 本 ADR 只约束 krepi 的门。kalyx 照抄 krepi 的形式化工具（KP:279），照抄的工具停在它的照抄基线，是否照用由 kalyx 同步时另定，同 A67 决策 20；本 ADR 不改 kalyx 的计划与仓库。`krepi/0.1/V00/T16` 合并之后，各精化行跑源码变异时照本 ADR；`krepi/0.1/V01/T01` D3 第 2 点与第 8 项的读法已由 MIG 写定：被计为 `untranslated` 的变异不是存活者，不入三类分类，点位与原因写进清单，关闭记录列出。

## 不采纳的方案

- **第 140 项的推荐项与另一未选项。** 记偏离接受、登记发现：fdt 缺一份 `logical` 的清单，同类变异在 page-tables 与以后的精化行还会出现；按区间重跑：缺口缩小但不消失（SR“处置选项”）。
- **第 141 项的推荐项“S、1 PR、计入 `unbuildable`”与未选的“S 另设一类”。** 负责人选连登记变异一起改，预算 M。
- **第 146 项未选的“登记变异也不使运行失败”。** 每个登记变异要在点名的定理处失败，建不起来说明登记本身有误，不能只计数（[计划变更记录](../../progress/history/krepi/2026-11-28-v01-t01-plan-change.md)“判据的拟法”）。
- **第 148 项未选的“现在就写进计划变更的 PR”。** 设计要等开工时以结构化问题定下，写进计划变更的 PR 会拖慢停止记录的合并（[计划变更记录](../../progress/history/krepi/2026-11-28-v01-t01-plan-change.md)“负责人对起草的确认”）。
- **第 150 项未选的“并入 `unbuildable`”。** `unbuildable` 是 Rust 源码 `cargo check` 不过；混在一起就看不出翻译不成的有多少，上限也无从设。
- **第 151 项未选的“新增状态 UNTRANSLATED”。** 要改合并、收据与金丝雀的状态集合与各处的读取。
- **第 152 项未选的“固定上限 3 个”“不设上限”。** 固定个数不随运行的大小变化；不设上限则翻译不成的变异多少都不使运行失败。
- **第 153 项未选的“升到 schema 8”与第 154 项未选的“登记变异一条另定（`does not compile`）”。**
- **设计中没有取的做法（设计定，没有作为选项，第 154 项随本 ADR 批准）：**
  - 上限按一份清单计：一次运行定不了自己的单元，只能由 `formal check` 在合成之后拒绝，那时各作业已结束（决策 7）。
  - 收据升为 schema 8（决策 8）。
  - 证明模块与生成模块都有失败的日志也算 `generated build`：证明模块的失败可能正是变异被拒，混合时不能机械地说证明没有被判定，照旧 inconclusive（决策 5）。
  - 生成文件装不进 stage 归 `generated build`（决策 2）。
  - 别的目标的生成模块失败也算：本目标的变异不改别的目标的生成定义，出现时说明另有问题，照旧 inconclusive。
  - 为确认而重跑 Lean 或读 Lean 环境：判别只读这一个变异的产物（决策 4）。

## 未改变的事项

- FV“Judging the build of a mutant”的第 1–10 条与声明范围的规则；G-08 的结果分类、G-09 每个登记单元恰有一条结论；被杀与超时为工具失败。
- 状态词表与合并、收据、金丝雀的状态集合；合并记录的 schema 4；收据的 schema 7（就地扩展，决策 8）。
- `unbuildable`、`not_unique` 与存活者的三类及其核对；A67 的决策 10、12，部分、预算与 14,400 s。
- [证明驱动开发规范](../governance/proof-development.md) 中“源码变异”一条（结果不确定的登记变异按门失败计，全入口源码变异的存活者归入三类）与 [krepi 交付计划](../../plans/krepi.md) 的相应文字：登记变异的 `untranslated` 照旧使门失败，源码变异的 `untranslated` 不是存活者，这些文字照旧成立，不改。
- `krepi/0.1/V01/T01` 的判据与 MIG 中的读法。
- 生成定义为什么建不起来、怎样修提取工具（触发检查第 1 行，TS-14）：不在本 ADR 与 `krepi/0.1/V00/T16` 之内。
- kalyx（决策 14）。
- 任务行与计划的文字：本 ADR 不改。

## 后果与取舍

代价（第 1–3 条要负责人知悉）：

1. 一个 `untranslated` 的源码变异对证明什么也没说明：每次运行至多约 5% 的点没有判定，那里若缺引理就看不到；上限按运行计，一份清单合起来可多于 5%（决策 7 的例）。
2. 证明模块与生成模块都失败的日志仍是 inconclusive，仍会使一次运行没有清单（复核条件）。
3. `KrepiGen/<module path>/` 下的审阅外部声明是手写的；变异使它建不起来时也计为 `generated build`，不使运行失败。
4. 登记变异不跑 `cargo check`，Rust 编译不过的登记变异写作 `untranslated, extraction`，要看诊断才知道是编译错误。
5. 收据的 schema 7 第三次就地扩展，读者须把缺少的 `untranslated` 读作空。
6. 清单升为 schema 3，校准目标的清单随之改写；schema 2 的清单此后被 `formal check` 拒绝（入库的只有校准的一份）。

收益：

- `krepi/0.1/V01/T01` 与以后的精化行能写出完整的存活清单，一个翻译不成的变异不再使整次运行失败。
- 登记变异建不起来的原因一眼可见，与其余不确定分开。
- 别处不放宽：其余 inconclusive、被杀、工具失败与预算照旧使运行失败，证明被判定的部分不变，状态集合不变。

## 复核条件

- 一次运行实际超过上限（如 `krepi/0.1/V01/T01` 的重跑或以后的精化行）：先查生成定义为什么建不起来（触发检查第 1 行，TS-14），再考虑上限。
- 证明模块与生成模块都失败的日志，或审阅外部声明建不起来，在实际运行中出现。
- Lean、Lake 或 Aeneas 升级改变日志的写法（作业行、失败摘要、消息的位置）：U1–U9 与第 1–10 条一起重新核对（FV“Changing a tool”）。
- 目标全集 0.2「证明门的预算、复用与进展登记」实例化时，与结果库、复用一起复核。
- kalyx 同步照抄的工具时（KP:279）。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 与 `krepi/0.1/V00/T16` 的 [开工记录](../../progress/history/krepi/2026-11-28-v00-t16-start.md) 在同一个 koine PR 中提交（第 148 项，同 `krepi/0.1/V01/T02` 与 [ADR-0063](0063-krepi-board-neutral-core.md) 的先例）。同一 PR 还有：ADR-0023、ADR-0067 页首的注记；开工时的计划变更，即任务行 D2 加上限的一句与[旧编号对照](../../plans/krepi-id-migration.md#krepi01v00t16-开工时的计划变更2026-11-28)的一节（第 152 项）；状态页的本行、“下一步”与“已决定”子表的 OD-K38。koine 的规则页不改（“未改变的事项”）。只记录负责人决定，按 TS-03 不计入任何任务预算。
- 审查：照 [krepi 交付计划](../../plans/krepi.md#任务行与执行)“审查”表的开工记录一行，1 名没有参与起草的核对者，另对照负责人第 140–152 项、[ADR 模板](../../templates/adr.md)、[文档元数据](../governance/metadata.md#adr)、ADR-0023 G-37、G-38 与 ADR-0067 决策 11 逐条审本 ADR；修订之后 1 名确认者。kalyx 照抄 krepi 的工具，送审之前征询 Kalyx 0.2 的会话（同 ADR-0067）：2026-11-28 答复没有意见，kalyx main 的照抄工具没有搬变异的部分，`targets.json` 还没有登记目标，0.2 内不再同步；0.3 同步时直接取本 ADR 之后的版本，不另过渡，合并前不必再告知。之后经负责人批准合并；PR 由协调会话开出，开出时照 [koine 交付计划](../../plans/koine.md#任务行与执行) “共享页面的改动”一条告知各线。
- 合入后：`krepi/0.1/V00/T16` 的批 1 照本 ADR 实现决策 1–13，krepi `docs/formal-verification.md` 随改，在它的 PR 上跑一次校准与计入的门；它 COMPLETE 之后，`krepi/0.1/V01/T01` 回到活动位，照 MIG 重测与重跑。

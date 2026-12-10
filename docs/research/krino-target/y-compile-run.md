---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [Y01, Y02, Y03, Y04, Y05, Y06, Y07, Y08, Y09, Y10, Y11]
---

# krino 目标域 Y：编译、运行与产物

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 Y 域的代码 Y01–Y11，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收。负责人 2026-12-08 的决定（第 1–12 题，以及研究之后答复的第 16–29 题）写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；其余写作“研究的推荐”“推断”的只是推荐或推断，由写明的任务或实例化决定。代码的名称与版本落点以目标全集为准，“版本落点”一项照录，研究推导不同之处写明；研究层的读法见 [共用约定](../krino-target-foundations.md)。

引用：koine 写作 `koine@5e653aa1:路径:行`；krino 范围页写作 `krino@cfb0019:docs/scope.md:行`，正文简写“krino 范围页 :行”；Lean 源码写作 `lean4@v4.36.0:路径:行`（tag `v4.36.0`，提交 `611c117b`；读的是该标签的稀疏副本，其外的三个文件 `src/Lean/Elab/BuiltinEvalCommand.lean`、`src/Lean/Compiler/IR.lean`、`src/Lean/Shell.lean` 于 2026-12-08 经 raw.githubusercontent.com 读取原文），官方发行包的事实读自解包的 `lean-4.36.0-linux_aarch64`。研究原文与核验记录在项目组工件目录中，不入库；本文只写结论，核验所作的更正已采纳。外部资料在文末按代码分组，标“已核对”“检索摘要”“部分核对”“未核对”；结论标“已核实”“推断”“未知”。代码块中的 Rust 或伪代码形状是研究草图，只说明接口的粒度，名称都是拟定。实现现状：krino@cfb0019 只有文档（范围页写 “krino has no code yet”，`krino@cfb0019:docs/scope.md:5`），本域没有任何代码。

## 域概览

Y 域回答 krino 范围页“编译”与“运行”两行能力（`krino@cfb0019:docs/scope.md:66`、`:67`）在 Lean 上具体是什么：什么叫编译、编出什么、产物绑定哪些版本、错误指到哪里、运行报告什么、什么时候不许运行、谁有权运行，以及主机上编出来的东西算不算数。它分四组：

- **编译与解释的定义（Y01–Y03）**：PF-C 的编译定义为展开、生成 C、本机编译与链接（Y01）；`lean --run` 与 `#eval` 的 IR 解释执行是一种运行方式，不叫编译（Y02）；静态可执行文件、共享库与 `.ir` 各自的格式与语义，没有可移植的字节码（Y03）。这三条合起来就是 krino 对 krepi LG-QB18（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:983`，krepi 0.2 实例化时问）的回答，也是 krino 范围页“产物格式与可信基”这一未决问题（`krino@cfb0019:docs/scope.md:160`–`:164`）的答案草稿。
- **产物、错误与运行结果（Y04–Y06）**：产物清单绑定源码、依赖、工具链与运行库配置（Y04）；编译错误按阶段归因并指向源位置（Y05）；运行的输入、有界输出与退出原因（Y06）。
- **标签与权限（Y07、Y09、Y11）**：证明与程序分别标注，程序跑通从不算证明（Y07）；受限模式下 krino 的哪些入口要关（Y09）；运行新编出的代码要执行权，PF-R 只运行准许的产物（Y11）。
- **画布与证据的分工（Y08、Y10）**：自绘图形的程序只得到受限画布（Y08）；主机交叉编译只用于开发与 krepi 0.4 首样例，不作 CAP-21 的证据（Y10）。

与相邻域的分工（照共用约定的 [域间边界](../krino-target-foundations.md#域间边界)）：`leanc` 与运行库在设备上的移植在 E15 与 E03–E08，IR 解释器的符号查找在 E10，本域只写它们之上的语义；作业的生命周期、预算、取消与唯一终态在 J 域，本域只给编译与运行作业的阶段与结果类型；Lake 工程在 W 域，W01 复用本域的阶段记录；输出与画布在 kosmo 里的呈现在 I09；检查的语义与 `_native` 公理的处理在 S 域（S07、S09）。

版本上（照代码目录，负责人已定的六版，krino 第 5 题，2026-12-08）：0.1 主机检查台交 Y01–Y07 的主机与声明部分；0.2 运行库端口（配 krepi 0.4 的 Lean 首样例，L0）交 Y06、Y10、Y11 的首样例部分；0.3 设备上的前端交 Y02 的设备部分；0.4 设备工作台（配 krepi 0.8 与 kosmo 编程与证明版）交其余全部设备部分与 Y08、Y09；1.0 冻结 Y03 的产物声明。

## 域内共同约定

- **四种能力分开。** 展开、检查、编译、运行各记自己的支持范围与测试结果，成功的含义不同：`krino@cfb0019:docs/scope.md:82`「| Compiling | Elaborated programs, a target configuration, compiled artifacts | An executable or interpretable artifact for that target exists |」，`krino@cfb0019:docs/scope.md:83`「| Running | Artifacts, input, output, exit reason | The run finished; returning true or a successful computer algebra simplification does not establish a proposition |」。本域的结果类型与 S 域的检查结论是不同的类型，不能互相转换（Y07）。
- **用语。** “编译”只指 Y01 的四个阶段全部完成；“运行”指装载并运行一个已声明的产物（原生运行），或由 IR 解释器执行（解释运行，Y02）；“产物”指带产物清单（Y04）的文件；`.c` 是中间文件，不是产物。
- **研究基线。** Lean 的事实按 v4.36.0（2026-11-16 发布）核对；这是研究基线，不是版本决定，版本政策在 W11。
- **主机与设备的证据分开。** 每个产物与每条运行记录带“在哪里编”“在哪里运行”两个标签（Y10）；主机上的结果只作开发证据，标签说明照 Z06 写，不写“已验证”。
- **结果带版本。** 编译与运行的结果只对它的源版本、依赖版本与工具链有效：`krino@cfb0019:docs/scope.md:131`「Diagnostics and results are shown only against the source version they were」；产物清单中任一项改变，产物与以它为输入的运行记录都陈旧（Y04，G11）。
- **执行权照 ADR-0020 决策 7。** `koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`「可写文件、匿名内存与 JIT 由持可执行内存 capability 的进程加执行权，supervisor 按会话、工作区或作业授予，受限模式撤回。」本域的权限只写 krino 一侧的需求（Y11），机制与策略在 krepi。
- **主机上不声称隔离。** 0.1 的 PF-C、PF-R、PF-K 在主机上只模拟次序与状态（J01），本域在主机上的“只运行准许的产物”“受限模式”只验逻辑，不作安全声明。
- **有界。** 编译器与链接器的输出、程序的标准输出与错误输出都有上界，截断在结果中标明，上界的数值与规则在 J07。
- **位置。** 指向源码的位置一律是 UTF-8 字节半开区间（G05、G07）；指向 C 文件的位置按 C 编译器的行列原样转述，并标明是 C 文件的位置。
- **所在目录。** 本域的代码暂名 `crates/krino-build/`（代码目录的域概览），以 krino 交付计划的布局为准；Lean 工具链不进仓库（Z15）。

## 子功能

### Y01 生成 C 与本机编译链接

**功能描述**

本代码把 PF-C 的“编译”定义为四个阶段，全部完成才算“编译完成”：

1. **展开**：从固定快照（J08）读源码与依赖，展开得到 `.olean`、`.ilean` 与诊断（G 域）；这一步失败，编译在“展开”阶段失败。
2. **降为 IR**：Lean 编译器把展开后的定义经 LCNF 的 base、mono、impure 三段降为 λRC IR，存进环境（模块系统下落在 `.ir` 文件）（`lean4@v4.36.0:src/Lean/Compiler/LCNF/Passes.lean:92`–`:163`，已核实）。`noncomputable` 一类的错误在这一步出现。
3. **生成 C**：`EmitC` 为每个模块生成一个 `.c`（`lean -c`）。
4. **本机编译与链接**：`leanc` 调用 C 编译器与链接器，默认静态链接 Lean 库，得到可执行文件；带 `-shared` 时得到共享库（`lean4@v4.36.0:src/Leanc.lean:36`，已核实）。

C 文件是中间文件，本机编译与链接完成这一步，正合 `krino@cfb0019:docs/scope.md:66`「On a route through generated C, the C file is an intermediate artifact, and the local C compile and link complete the step」。产物交给 Y04 写清单，交给 Y11 登记准入。

两个部分：**主机部分**（0.1）在开发主机与托管 CI（ubuntu-24.04-arm，Z05）上用官方工具链，`leanc` 用发行包自带的 clang 与 ld.lld（已核实），“本机”即主机本身，产物标“主机编、主机运行”（Y10）；**设备部分**（0.4）在 krepi 的 PF-C worker 里运行，`leanc` 经 `LEAN_CC` 指向 krepi 的本机 clang 与 lld（krepi LG18），运行库静态库与头文件由 E15 装在设备上。

不做的事：IR 解释执行（Y02）；Lake 工程的构建（W01 复用本代码的阶段记录，但工程的依赖、锁定与脚本归 W 域）；`leanc` 与运行库的移植（E15、E03–E08）；预算与取消（J05、J04）；LLVM 位码后端（发行版不开，Y03）。

**示例**

```text
单文件程序（主机，0.1）
krino compile hello.lean --exe
  阶段 展开    完成  hello.olean、hello.ilean，诊断 0 条
  阶段 降为 IR 完成
  阶段 生成 C  完成  hello.c（中间文件，sha256 记入清单）
  阶段 本机编译 完成  hello.o
  阶段 链接    完成  → 产物 A1：ELF aarch64 静态可执行文件（sha256 …，在主机编）
状态：编译完成（产物 A1）
```

- 负例一（降为 IR 失败）：`main` 调用一个 `noncomputable def`。展开阶段没有错误，降为 IR 阶段报错，诊断指向该定义的使用处；状态“编译失败（降为 IR）”，不出现产物。具体消息文本未核对。
- 负例二（链接失败）：`@[extern "my_add"] opaque myAdd : UInt32 → UInt32 → UInt32`，工程没有给出 `my_add` 的 C 实现。前三个阶段完成，链接阶段报未定义符号 `my_add`；Y05 把它归到声明 `myAdd` 的源位置，状态“编译失败（链接）”。
- 负例三（不完整不算）：C 编译阶段因超出预算被结束（J05）。已经生成的 `.c` 不作为产物出现，状态是“编译未完成：超出预算”，不是“编译完成”。
- 负例四（设备，0.4）：使用者把一个在主机上编好的可执行文件放进工作区，要求“运行”。它不是本机 PF-C 作业的产物，没有产物清单，PF-R 拒绝运行（Y10、Y11）。

**理论基础**

- **分别编译与可移植汇编。** 每个 Lean 模块生成一个 C 翻译单元，C 编译器负责寄存器分配与指令选择；这让 Lean 不必为每个目标写后端，代价是 C 编译器与链接器进入“编译”的依赖。参考手册的原话是 “A C file is produced for each Lean module; these are then compiled to native code using a bundled C compiler”（koine 的 LG04 已核对，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:346`）。
- **编译器不在内核的检查之内。** 参考手册写编译器 “can also compile `unsafe` functions that bypass the kernel entirely”（已核实）；`@[implemented_by]` 与 `@[extern]` 在编译出的代码里替换逻辑定义，`partial` 定义在逻辑里是不透明常量。所以编译成功说明“得到了可执行的代码”，不说明任何命题（Y07）。
- **可预期的浮点语义。** 生成的 C 用 `-ffp-contract=off` 编译（`lean4@v4.36.0:src/CMakeLists.txt:209`），`lean.h` 要求 `FLT_EVAL_METHOD = 0`，否则编译即报错（`lean4@v4.36.0:src/include/lean/lean.h:107`–`:108`）（已核实）。设备上的 C 编译器要保持这两项，否则同一程序在主机与设备上的浮点结果可能不同。
- **栈保护。** 生成的 C 用 `-fstack-clash-protection` 编译，保证大栈帧也会触到保护页（`lean4@v4.36.0:src/CMakeLists.txt:206`，已核实）；这是 Y06 能报“栈溢出”的前提之一。
- **运行库配置是生成代码 ABI 的一部分。** `lean.h` 按 `LEAN_MIMALLOC` 条件编译内联的分配快路径（`lean4@v4.36.0:src/include/lean/lean.h:28`），官方 linux_aarch64 包的 `include/lean/config.h` 只定义了 `LEAN_MIMALLOC` 与 `LEAN_IS_STAGE0 0`（已核实，读解包的发行包）。所以生成的 C 必须用与运行库静态库同一配置的头文件编译（推断由条件编译直接推出），这一条写进 Y04 的清单。

**实际应用**

- **Lean 4 与 Lake。** `lean_exe` 目标默认静态链接 Lean 库（已核实）；`leanc` 是 Lean 写的薄包装：系统根取 `LEAN_SYSROOT`，否则取自身目录的上一级；设置 `LEAN_CC` 时改用外部编译器并去掉只给自带编译器的内部参数；最后以子进程运行 C 编译器（`lean4@v4.36.0:src/Leanc.lean:11`–`:14`、`:57`–`:61`、`:66`，已核实）。发行包的静态链接参数含 `-lLake -lLeanExport`（`lean4@v4.36.0:src/CMakeLists.txt:548`，已核实），产物大小要实测（Z02）。
- **BSD 的移植。** FreeBSD 与 NetBSD 的移植都要给 `leanc` 与 Lake 的编译器路径打补丁（已核实），说明“经生成 C 编译”在新系统上的主要工作在驱动与路径，而不在 C 本身。
- **其他证明系统的程序生成。** Agda 的 GHC 后端把程序译成 Haskell 后调用 `ghc`，另有 JavaScript 后端（Agda 文档，已核对）；Rocq 的抽取译成 OCaml、Haskell、Scheme，再由外部编译器编译（检索摘要）；Isabelle 的 `export_code` 生成 SML、OCaml、Haskell、Scala（检索摘要）。三者都是“生成另一种源语言，再交给外部编译器”，与 Lean 的 C 路线同构；不同的是 Lean 把运行库与 C 编译器一起随工具链分发。
- **验证过的编译器作对照。** CakeML 的编译器带有“机器码的行为等于源语言语义”的定理（检索摘要）；Lean 的编译器没有这类保证，所以 Y03 的语义声明要明说“编译出的代码不受证明保护”。
- **竞赛评测平台。** AtCoder 2025-10 的评测系统更新加入了 Lean（v4.22.0）（检索摘要）。评测平台把“编译错误”作为一种与运行结果分开的结论，是 Y05 与 Y06 分开的先例（结论分类凭通行资料，未核对）。

**接口与结果**

```rust
// 研究草图，只说明粒度
enum CompileStage { Elaborate, LowerIr, EmitC, CCompile, Link }
enum ArtifactKind { StaticExe, SharedLib }            // 格式与语义见 Y03
struct CompileRequest {
    snapshot: SnapshotRef,        // J08：源、依赖与设置的固定版本
    unit: UnitRef,                // 单个文件或证明单元；Lake 工程经 W01
    kind: ArtifactKind,
    target: TargetConfig,         // 目标三元组、运行库配置、工具链引用（Y04）
    budget: BudgetRef,            // J05：子进程继承
}
struct StageRecord { stage: CompileStage, started, finished, tool: ToolRef, exit: ToolExit, output: BoundedText }
enum CompileOutcome {
    Built { artifact: ArtifactManifest },               // 只有 Link 完成才有
    Failed { stage: CompileStage, diagnostics: Vec<Diagnostic>, attribution: Attribution }, // Y05
    Incomplete { stage: CompileStage, reason: BudgetExceeded | Cancelled | WorkerLost },     // 终态由 J03 给
}
```

保证：`Built` 只在 `Link` 阶段成功后出现；`Failed` 与 `Incomplete` 不带产物；阶段记录逐项列出所用工具的路径、版本与摘要。

**前置条件**

- 代码：G05（诊断类型）、J05（预算与子进程继承）、J08（只读快照与私有暂存）、Y04（清单）、Y05（归因）；设备部分另要 E15（`leanc`、运行库静态库与头文件在设备上的安装）、E05（运行库配置）、E02（主机上按目标配置构建的核心库）。
- 负责人已定：0.1 写代码，主机检查台含编译与运行（krino 第 1 题，2026-12-08）；端口含运行库与 Lake，放进 krino（krino 第 3 题，2026-12-08）。
- 跨项目：krepi LG18 设备本机 C/C++ 工具链（krepi 0.8「终端、shell 与本机工具链」，`koine@5e653aa1:plans/krepi-target-codes.md:420`），选 LLVM 系还是 GCC 系是 krepi 的 Q-104（0.8 实例化时问，研究推荐 LLVM 系，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1113` 一节）；krepi LG-QB18 由 krepi 0.2 实例化确认（同文件 `:983`）；krepi 0.8「Lean 与形式化工作台」的三门（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`）。

**工程要点**

- **自己驱动阶段。** 单个文件或证明单元的编译由 krino 直接驱动 `lean -o -i -c` 与 `leanc`，而不是整体调用 `lake build`：这样每个阶段有自己的记录与归因，每个子进程单独继承预算（J05）。多模块的 Lake 工程经 W01，由 Lake 驱动，但 krino 解析 Lake 的输出、仍按本代码的阶段归类。研究的推荐。
- **设备上的 `LEAN_CC`。** 设了 `LEAN_CC` 时 `leanc` 去掉 `--sysroot`、`-nostdinc` 一类内部参数（`lean4@v4.36.0:src/Leanc.lean:57`–`:61`），设备上要由 E15 用 `--print-cflags`、`--print-ldflags` 的输出加 krepi sysroot 的参数补齐，写进一处配置，主机与设备共用。
- **工作目录与暂存。** 中间文件只写 PF-C 的私有暂存（J08），作业结束时按 J08 的规则清理；产物与清单移入产物区。
- **网络。** 编译阶段不联网；依赖由快照给出（W 域）。
- **实现顺序。** 0.1：单文件可执行文件 → 多模块 → 共享库（W05、E14 的输入）；0.4：同一顺序在 PF-C worker 上重做。
- **预算。** 用户程序的生成 C 一般远小于 stage0 中最大的 5.6 MiB 单文件，但 C 编译的内存峰值要在 Z01 中实测并交 J06；`clang` 的并行度由 J05 给，不取硬件核数。
- **规模（研究推算）**：0.1 部分 1–2 个任务，0.4 部分 1–2 个任务（另计 E15）。

**验证方法**

- **独立答案来源：差分。** 同一程序经 Y02 的解释运行与本代码的原生运行，输出应逐字节相同；两条路径共用 IR 而后端不同，差异指向工具链或运行库配置的问题。冻结样例集（Z03）每个样例在主机 CI 上跑一次差分。
- **金样。** 每个阶段的记录（工具、版本、摘要）进金样；同一输入两次编译，`.c` 与产物的摘要是否逐字节相同记入 Y04 的可复现一项（结果待测）。
- **负例。** 上述四条负例；另有“只生成 C 不链接”“链接到另一配置的运行库”两条（后者期望在链接时暴露为未定义符号或被清单核对拒绝，推断）。
- **性质测试。** 阶段记录单调：后一阶段开始之前前一阶段已完成；`Built` 当且仅当 `Link` 成功。
- **等级。** 验证分级在 Z04 定；研究建议本代码为 A0（测试与金样），设备部分的证据取自 krepi 的联合测试（Z09）。

**版本落点**

0.1：主机部分；0.4：设备部分。照代码目录。主机部分是 krepi LG-QB18 的输入，宜在 krepi 0.2 实例化之前交（随 Z14 的首批）。

**风险**

- krepi 的本机工具链在 0.8 才有，选型（Q-104）若选 GCC 系，`leanc` 与 libc++ 的配合要另做（LG18 的研究已列）。
- 运行库配置不一致而链接没有报错时，错误会变成运行期的内存损坏；缓解是清单核对（Y04）先于链接。
- 静态链接 `-lLake -lLeanExport` 等库使产物偏大，设备存储预算（Z02）要实测之后再定。
- 编译器本身的缺陷（Lean 每个稳定版都有破坏性变更）会使差分测试的基线随版本漂移；差分只在同一工具链内比较。

### Y02 IR 解释执行

**功能描述**

本代码把 IR 解释执行登记为一种运行方式（“解释运行”），不叫编译，正合 `krino@cfb0019:docs/scope.md:66`「running a program by arbitrary interpretation is not called compiling」。Lean 的 IR 解释器直接执行编译器的 λRC IR，设计说明写它 “reuse the existing compiler IR instead of inventing something like a new bytecode format”，能找到同名的已编译符号就切到原生代码，调用函数的装箱版本，“without runtime code generation”（`lean4@v4.36.0:src/library/ir_interpreter.cpp:1`–`:28`，已核实）。

解释运行有三个入口，本代码逐个登记：

1. **`#eval` 一类的展开期求值**：`#eval`、`#eval!` 在展开时编译并解释一个表达式。它发生在 PF-C 的展开里，输出是展开的消息（G05），位置是该命令的字节区间；它是“程序执行”，受 Y09 约束，但不是一个单独的运行作业。`#eval` 遇到依赖 `sorryAx` 的表达式会中止，除非写 `#eval!`（`lean4@v4.36.0:src/Lean/Elab/BuiltinEvalCommand.lean:107`–`:111`，已核实）。
2. **`lean --run <file> <args>`**：先展开文件，再对得到的环境调 `runMain`（`lean4@v4.36.0:src/Lean/Shell.lean:550`–`:551`，已核实）。展开与运行在同一进程里，是范围页说的阶段合并：`krino@cfb0019:docs/scope.md:117`「If the chosen proof system merges several stages, its actual dependencies」。
3. **从 PF-C 的产物解释运行（研究的推荐，待原型）**：PF-R 中的一个小驱动程序导入 PF-C 已展开的模块，调用 `Lean.runMain`（声明在 shell 的配套模块 `lean4@v4.36.0:src/Lean/Shell.lean:25–27`，形式为 `@[extern "lean_eval_main"] opaque runMain`，不是公开接口；驱动程序要自己声明同一个 `@[extern "lean_eval_main"]` 或导入 `Lean.Shell`，在原型中确认；它不在 `Lean.IR` 中，也不在 `IR.lean`。C 端是 `lean_eval_main`，`lean4@v4.36.0:src/library/ir_interpreter.cpp:1180`–`:1184`，已核实接口存在）。这样 PF-R 不重新展开源码，阶段不合并。导入的环境是否带齐解释所需的 IR、在模块系统下怎样装载 `.ir`，是推断，要在 0.1 用原型验证。

不做的事：解释器的符号查找与设备构建（E10、E11）；以解释运行作为“编译完成”的证据（不允许）；Lean 的用户小组件（设备上不运行，见共用约定的 [未纳入目标研究的内容](../krino-target-foundations.md#未纳入目标研究的内容)）。

**示例**

```text
fib.lean：def fib : Nat → Nat … ；def main (args : List String) : IO Unit := …
krino run fib.lean --interpreted -- 30
  方式：解释运行（入口 2：lean --run，阶段合并已记录）
  标准输出：832040
状态：运行完成（退出码 0，解释运行）

同一文件中的 #eval fib 30
  → 展开消息（信息级）“832040”，位置是 #eval 命令的字节区间；状态仍是“展开完成”
```

- 负例一：`#eval myAdd 1 2`，`myAdd` 是用户的 `@[extern]` 声明而工程没有预编译（L4）。解释器在当前进程里找不到它的原生符号（`lean4@v4.36.0:src/library/ir_interpreter.cpp:855`–`:870` 的查找路径），求值报错；krino 报展开错误并说明“外部函数要预编译才能在展开期求值”。
- 负例二：`#eval (sorry : Nat)` 被 Lean 中止（上引 `:107`–`:111`）；`#eval!` 可以强行求值，但结果只是展开消息，不进任何检查状态。
- 负例三：把解释运行的结果登记为“编译完成”在类型上不可能：解释运行的结果是运行记录，方式字段为 `Interpreted`，没有产物清单。

**理论基础**

- **解释与编译共用 IR。** 解释器与 `EmitC` 读同一份 IR，所以两条路径的语义相同，性能不同；这使 Y01 的差分测试成立。解释器比原生慢多少没有找到数字（未知），要在 Z01 中与原生运行一起测。
- **解释器不做运行时代码生成。** 它经装箱版本的统一调用约定调用已编译的函数，不需要把可写内存变为可执行（上引设计说明）。所以解释运行不需要可执行内存 capability（Y11），但它仍执行使用者的程序，受限模式要在服务入口拦（Y09）。
- **阶段合并要如实记录。** `lean --run` 在一个进程里展开与运行，若它在 PF-R 中运行，PF-R 就要读源码与依赖、做展开；这与“PF-R 只运行准许的产物”（`krino@cfb0019:docs/scope.md:89`–`:91`）有张力，所以研究推荐入口 3，入口 2 只在主机期与过渡期用并标明合并。

**实际应用**

- **Lean 参考手册**（4.36.0 “Elaboration and Compilation” 2.4–2.5 节，已核实）：同一项目里刚定义、尚未编成原生代码的宏、展开器、策略与 `#eval`，以及 `lean --run`，都由解释器执行；设了 `precompileModules` 时改为装入预编译的共享库。
- **VS Code 的 Lean 扩展与 infoview**：`#eval` 的输出作为消息显示在命令处（凭通行资料，未核对）。krino 照此把它当展开消息，不当运行结果。
- **Lean 4 web editor**：在服务器上展开与求值，浏览器只显示结果（凭通行资料，未核对）；这正是 krino 范围页排除的“在另一台计算机上算好再传回”（Y10）。
- **Rocq 的 `Compute` 与 Isabelle 的 `value`**：前者在内核里归约，后者经代码生成在 ML 运行时里求值（凭通行资料，未核对）。Lean 的 `#eval` 属后一类，结果不经内核检查；与 `decide` 由内核归约得到的证明不同（Y07）。

**接口与结果**

```rust
enum RunMethod { Native, Interpreted { entry: InterpEntry } }
enum InterpEntry {
    ElabEval,          // 入口 1：在 PF-C 的展开里，结果是 Diagnostic，不是 RunRecord
    LeanRun,           // 入口 2：阶段合并，记录 merged_stages = [Elaborate, Run]
    IrDriver,          // 入口 3：PF-R 导入 PF-C 的模块，调用 runMain
}
```

解释运行作业的结果与原生运行共用 Y06 的 `RunRecord`，`method` 字段区分；入口 1 不产生 `RunRecord`，它的输出是 G05 的诊断，另带“展开期求值”标记，供 Y09 与 I11 识别。

**前置条件**

- 代码：E10（解释器的符号查找，0.3）、E11（设备上的 `lean`，0.3）、G05、Y06、Y09、J01（PF-C 与 PF-R 的分权）。
- 负责人已定：0.1 主机检查台含运行（krino 第 1 题）；L1 在 0.3（krino 第 5 题）；“可先在 krepi 0.6”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。
- 跨项目：krepi LG-QB18 写“解释执行只算 PF-R 的另一种运行方式并分开登记”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:983`），本代码的入口 1 发生在 PF-C，对这句要补一处说明（见本域返回的提案问题）。

**工程要点**

- **入口 3 的原型先做。** 0.1 先用入口 2 交可用的解释运行，同时做入口 3 的原型；原型通过后 0.4 的 PF-R 只用入口 3。
- **`--exitOnPanic`。** `lean` 有 `--exitOnPanic` 选项（`lean4@v4.36.0:src/util/shell.cpp:179`），运行作业是否用它随 Y06 的 panic 规则定。
- **心跳不一定截得住。** 展开期的 `maxHeartbeats` 能否截住 `#eval` 里的长循环未核实；取消与强杀由 J04 兜底，不依赖心跳。
- **输出。** `#eval` 的输出可以很大（打印一个大列表），按 J07 的上界截断并在消息中标明。
- **规模（研究推算）**：0.1 部分 1 个任务（含入口 3 原型），0.3 部分随 E11 不另计。

**验证方法**

- 差分：同一样例的解释运行与原生运行（Y01）输出逐字节相同。
- 负例：上述三条；另有一个不终止的 `#eval`，停止后作业只有一个终态“已取消”（J03、J04）。
- 记录：入口 2 的记录必须列出合并的阶段；入口 1 的消息必须带“展开期求值”标记（表驱动测试）。
- 等级：研究建议 A0。

**版本落点**

0.1：主机部分；0.3：设备部分。照代码目录。

**风险**

- 入口 3 若不可行，PF-R 只能用阶段合并的 `lean --run`，要在 J01 与 S12 的可信基声明中如实写明 PF-R 也展开源码。
- 展开期求值让 PF-C 执行使用者的程序：读写权限只能靠 PF-C 自己的限制（J01、J08），这是 Z08 威胁模型的一项。
- 使用者把 `#eval` 打印的 `true` 当成证明；Y07 的标签分离与 I03 的状态词汇是缓解。

### Y03 产物格式与语义声明

**功能描述**

本代码写一份“产物格式与语义声明”，回答 krino 范围页的未决问题：`krino@cfb0019:docs/scope.md:160`「- **Artifact format and trusted base.** Whether compiled artifacts are」是字节码还是原生映像、是否经生成 C，“is stated when the proof system is chosen”。范围页的能力行写 “Artifacts are bytecode or native images, as the chosen proof system supports, with their semantics stated when the proof system is chosen”（`krino@cfb0019:docs/scope.md:66`）。对 Lean 的真实答案是：**没有可移植、稳定的字节码**；可解释的形式是随工具链提交锁定的 IR，原生形式是经生成 C 得到的 ELF（已核实）。声明分格式与语义两部分。

格式（每种写明谁产出、谁可以装载、在哪一类进程里装载）：

| 形式 | 产出 | 装载与执行 | 是否算“编译产物” |
| --- | --- | --- | --- |
| 静态可执行文件（ELF，aarch64） | Y01 的链接阶段 | krepi 的装载器，在 PF-R 中运行 | 是 |
| 共享库（ELF 共享对象） | Y01 带 `-shared`；Lake 的 `precompileModules`、共享库目标（W05） | `dlopen`：PF-C 作展开期插件，或 PF-R 作程序的一部分；PF-K 永不装载 | 是（L4，0.3 起） |
| `.ir`（λRC IR） | 展开与降为 IR 的副产品 | 只由同一工具链提交的 IR 解释器执行（Y02） | 否：是解释运行的输入，不叫编译产物 |
| `.c` | Y01 的生成 C 阶段 | 不装载 | 否：中间文件 |
| `.olean`、`.ilean` | 展开 | 只在 PF-C 中作缓存（S14） | 否：展开的产物，不是编译产物 |
| LLVM 位码（`--bc`） | 发行版不开（`LLVM=OFF`） | — | 不支持 |

语义（声明逐条写明“保证什么、不保证什么”）：

1. 编译出的代码不受证明保护：内核不检查编译器，`implemented_by`、`extern`、`unsafe` 与 `partial` 在代码里可以与逻辑定义不同（已核实）。
2. 数：`Nat`、`Int` 是任意精度（GMP 或内建实现，随 E05 的配置）；固定宽度整数按位宽回绕；`Float` 是 IEEE 754 binary64，`-ffp-contract=off` 与 `FLT_EVAL_METHOD = 0`（Y01）。
3. panic：默认打印消息后以默认值继续执行，不终止（`lean4@v4.36.0:src/runtime/object.cpp:176`–`:197`，已核实）；krino 运行作业怎样处置见 Y06。
4. 错误与退出：`main` 返回 `UInt32` 时为退出码，返回 `Unit` 时退出码 0，未捕获的 IO 错误打印 “uncaught exception:” 并以 1 退出（`lean4@v4.36.0:src/Lean/Compiler/LCNF/EmitC.lean:1120`–`:1152`、`src/runtime/io.cpp:66`，已核实）。
5. 线程与任务：运行库在 `main` 之前起任务管理器（`EmitC.lean:1131`），worker 数由运行库入口决定（E06、J05）；并行任务的调度次序不保证。
6. 可装载性：产物只在与其清单中的目标三元组、C 库与运行库配置相同的系统上装载（Y04）；`.ir` 与 `.olean` 只能由同一工具链提交读取（已核实）。

不做的事：产物的绑定与陈旧（Y04）；形式化系统与版本的选择（W11、W12；krepi 0.8 队首的形式化系统 ADR）；检查器的可信基（S12）。

**示例**

- 正例：声明的第 4 条对应一个样例：`def main : IO UInt32 := pure 3`，原生运行与解释运行都报“退出码 3”。
- 负例一：把 `.ir` 文件拷到另一个工具链提交的设备上解释运行，被拒（清单中的工具链摘要不符，Y04），而不是“试一试”。
- 负例二：声明草稿写“产物为字节码或原生映像”照抄范围页；审查要求改为“Lean 没有可移植的字节码”，并把 `.ir` 列为解释运行的输入。
- 负例三：一个程序用 `@[implemented_by]` 让 `f 0` 在代码里返回 1、在逻辑里是 0；程序打印 1。声明第 1 条说明这是允许的、不是 krino 的缺陷，并说明这类替换与 `_native` 公理相关（S07）。

**理论基础**

- **字节码的意义在于稳定与可移植**：JVM、WebAssembly 一类字节码有独立于实现的规格与版本承诺；Lean 的 IR 没有格式承诺，随工具链提交锁定，所以按 krino 范围页的用语它不是“bytecode artifact”，只是解释器的输入（推断，依上文 IR 随工具链提交锁定的事实）。
- **声明是可信基声明的一部分**：S12 的逻辑可信基不含编译器（检查从不执行编译出的代码），但用了 `_native` 公理的证明把编译器、运行库与全部替换实现拉进可信基；产物的语义声明是这条说明的另一面：编译出的程序本身从来不在可信基之内，因为它不产生任何证明结论。

**实际应用**

- **Lean**：参考手册“Elaboration and Compilation”区分解释与原生两种执行；“Validating a Lean Proof”一节写原生求值的信任对象是编译器与全部 `implemented_by` 替换（已核实）。
- **Rocq 抽取**：抽取得到的 OCaml 程序同样不受证明保护，只“按抽取的正确性论证”可信（凭通行资料，未核对）；Isabelle 的代码生成文档写明生成代码依赖目标语言的语义（未核对）。三者都把“程序的正确性”与“定理的成立”分开声明，与本代码一致。
- **WebAssembly 的停发**：Lean 自 v4.16.0 停发 `linux_wasm32`（已核实），说明连官方也不维持一种可移植的执行形式；krino 不应假设有。

**接口与结果**

```rust
struct ArtifactFormatDecl {          // 声明的机器可读部分，随文档一起冻结（1.0）
    toolchain: ToolchainRef,         // Lean 版本与 githash（W11）
    forms: Vec<FormDecl>,            // 上表每行一项：kind、producer、loader、process_class、is_compiled_artifact
    semantics: Vec<SemanticClause>,  // 上列 6 条，各有编号、正文与对应样例
}
```

结果：一页声明文档（krino 的 `docs/`，随 Z16 的范围页复核）加上述机器可读表；表由测试读取，样例逐条对应。

**前置条件**

- 代码：Y01、Y02、Y04、Y06；E05（大数实现的选择决定声明第 2 条的措辞）；S12（可信基声明，两者互相引用）。
- 跨项目：krepi 0.8 队首的形式化系统与版本的负责人 ADR（`koine@5e653aa1:plans/krepi-target-v0.8.md:7`）；krepi LG-QB18（0.2 实例化时问）。本声明是 krino 对这两处的输入，不替 krepi 写判据。

**工程要点**

- 声明的每一条有一个样例（冻结在 Z03 的语料中），样例在主机 CI 上运行；声明与样例不一致时测试失败。
- 0.1 的声明部分写主机事实；0.4 的设备部分补“设备上可装载的形式”（krepi 的装载器支持哪些、共享库要什么，E14、krepi LG21）；1.0 冻结。
- 升级 Lean 版本时（E19、W11）重跑全部样例，变化写进声明的修订记录。
- 规模（研究推算）：0.1 半个任务，0.4、1.0 各随相关任务，不单列。

**验证方法**

- 每条语义一个正例与一个负例，原生运行与解释运行各跑一遍（差分）。
- 文档审查：声明中不出现“字节码产物”“已验证的程序”一类措辞（表驱动的措辞检查，与 I03 共用词表）。
- 等级：研究建议 A0。

**版本落点**

0.1：声明部分；0.4：设备部分；1.0：冻结部分。照代码目录。

**风险**

- Lean 的运行库行为（例如 panic 的默认值、任务调度）随版本变化，声明会落后于实现；缓解是样例驱动与 E19 的升级演练。
- 读者把“产物格式声明”读成“程序已验证”；声明首段写明不保证。

### Y04 产物与源码、工具链版本的绑定

**功能描述**

每个产物带一份**产物清单**，把它绑定到产生它的全部输入；运行记录引用清单的摘要。范围页的要求：`krino@cfb0019:docs/scope.md:67`「Loading and running declared artifacts with their input; output, exit reason, exceptions, stopping and budget are reported, and each artifact is tied to its source and toolchain versions」。清单的字段：

1. **源**：每个参与编译的源文件或证明单元的路径（或文档中的单元标识）、源版本与 SHA-256。
2. **依赖**：依赖的锁定（Lake 工程的 `lake-manifest.json` 摘要，W03）与每个导入模块的 `.olean` 摘要。
3. **工具链**：Lean 版本串与构建 githash（`lean --githash`；端口保留上游值，负责人已定，krino 第 21 题，所以它区分不了官方发行与端口）、工具链摘要（krino 的端口补丁集版本与构件清单摘要，E01、E02，区分构建靠它）、`leanc` 所用 C 编译器与链接器的路径、版本与摘要。
4. **运行库配置**：大数实现（GMP 或内建，E05）、`LEAN_MIMALLOC`、多线程、`config.h` 的摘要、目标三元组与 C 库；这些是生成代码 ABI 的一部分（Y01 理论基础）。
5. **编译参数**：每个阶段的完整命令行（不含环境中的秘密，本来也没有）。
6. **产物本身**：格式（Y03）、大小与 SHA-256；中间 `.c` 的摘要。
7. **出处标签**：在哪里编（主机或设备、主机交叉或设备本机，Y10），由哪个作业编（作业标识，J02）。

规则：清单中任一项改变，产物陈旧；陈旧的产物不再被 PF-R 运行，除非重新编译（G11 把陈旧传到显示）。

不做的事：检查记录的字段（S10，二者的“工具链”“依赖”字段同形，共用类型）；Lake 的锁定与依赖核对（W03）；文档中的值表示（G03）。

**示例**

```text
产物清单 A1（摘录）
  source:    hello.lean @ v7  sha256 3f…
  imports:   Init（工具链自带）
  toolchain: Lean 4.36.0  githash 611c117b…  patchset krino-0.1-p0（主机：无补丁）  manifest m7…
  cc:        clang 23.1.1（发行包自带） sha256 …；ld.lld sha256 …
  runtime:   bignum=gmp  mimalloc=on  multithread=on  config.h sha256 …  target=aarch64-linux-gnu
  artifact:  StaticExe  1.9 MiB（数值待测） sha256 9a…
  built_on:  host（ubuntu-24.04-arm）
```

- 负例一：源改了一个字节（v7 → v8），A1 标为陈旧；“运行”请求得到“产物陈旧，需重新编译”，而不是运行旧产物。
- 负例二：工具链换到补丁集 p1（E19 的重定基），githash 不变（第 21 题保留上游值）而补丁集与构件清单摘要变了，A1 陈旧；在设备上即使源未变也要重新编译。只看 githash 会漏掉这一陈旧，所以清单必须写补丁集与构件清单摘要。
- 负例三：手工把 A1 的字节改掉，PF-R 运行前比对摘要不符，拒绝运行（Y11）。

**理论基础**

- **内容寻址与构建可追溯**：产物由其输入的摘要确定，任何输入改变都产生新的产物身份；这是 Nix 一类构建系统与 Lake 的 trace 文件所用的同一原理（Lake 的增量判断依赖文件修改时间与内容哈希，已核实）。
- **配置是 ABI 的一部分**：`.olean` 头带 Lean 版本串、githash 与大整数编码标志，标志不同即拒绝装载（githash 只在开了 `CHECK_OLEAN_VERSION` 的构建中比对；端口与官方的 githash 与标志位相同，负责人已定，krino 第 21 题）（`lean4@v4.36.0:src/library/module.cpp:107`–`:142`、`:490`–`:499`，已核实）；生成的 C 与运行库之间没有这样的运行期核对，所以清单要把运行库配置写全，并在链接前核对（推断）。
- **可复现性**：同一输入两次编译是否得到逐字节相同的产物，取决于 `EmitC` 的确定性与链接器是否写入时间戳或随机的 build-id；Lean 发布流程用 stage2、stage3 验证自举的不动点（已核实），推断 `EmitC` 对同一输入是确定的，链接一步未核实，要测。

**实际应用**

- **Lake**：每个构建目标有 `.trace` 与 `.hash` 文件，Mathlib 缓存的键由 lakefile、`lean-toolchain`、`lake-manifest.json`、编译器 githash 与文件内容算出（已核实；端口保留上游 githash，所以端口与官方的缓存键相同，W10）；Lake 的本地产物缓存写 “Each toolchain has its own cache because intermediate build products are not compatible between toolchain versions”（已核实）。krino 的清单与此同构，但多了运行库配置与出处标签。
- **竞赛评测平台**：评测记录编译器版本与编译命令（凭通行资料，未核对），使同一提交的结果可以复查。
- **Kernel Arena 与 comparator** 只管证明，不管程序产物，没有可借的产物清单格式。

**接口与结果**

```rust
struct ArtifactManifest {
    sources: Vec<SourceDigest>,         // unit, version, sha256
    deps: DepsLock,                     // lake-manifest 摘要与每个导入模块的 .olean 摘要
    toolchain: ToolchainId,             // version, githash, patchset, sha256；与 S10 共用
    cc: Vec<ToolId>,                    // clang、ld.lld、ar：path, version, sha256
    runtime: RuntimeConfig,             // bignum, mimalloc, multithread, config_h_sha256, triple, libc
    stages: Vec<StageRecord>,           // Y01
    artifact: ArtifactRef,              // kind, size, sha256
    provenance: Provenance,             // built_on: Host | HostCross | Device, job: JobId
}
fn is_stale(m: &ArtifactManifest, now: &Snapshot) -> Option<StaleReason>;
```

**前置条件**

- 代码：Y01、Y03、E01（补丁集版本）、E05（运行库配置）、J02（作业标识）、J08（快照的版本）、W03（锁定摘要）、G11（陈旧的传播）；S10 与本代码共用工具链与依赖字段。
- 负责人已定：端口在 krino（krino 第 3 题），所以工具链摘要含 krino 自己的补丁集版本。

**工程要点**

- 清单的规范化照 S10（RFC 8785 JCS，全仓唯一规则），摘要用 SHA-256；清单本身的摘要即产物的身份。
- 链接之前核对：运行库静态库的配置（从其随附的配置记录读）与将要使用的 `config.h` 相同，否则阶段失败并归因为“工具链配置不一致”（Y05），不进链接。
- 主机部分（0.1）用官方工具链，补丁集记“无”；设备部分（0.4）用 E02 构建的工具链，补丁集记 krino 的版本。
- 清单要能在设备上离线核对（不联网取工具链信息）。
- 规模（研究推算）：0.1 一个任务的一部分，0.4 随设备部分。

**验证方法**

- 变异测试：对清单中每一个字段做一次单独的改变，`is_stale` 都返回对应原因（穷举字段）。
- 可复现：同一输入在同一主机上两次编译，比较 `.c` 与产物摘要；结果如实登记（相同、或差异来自哪一步），不预设结论。
- 负例：上述三条。
- 等级：研究建议 A1（性质测试覆盖全部字段）。

**版本落点**

0.1、0.4。照代码目录。内容按 E05 的源码事实写：运行库配置全部记入清单，但只有 mimalloc 开关是生成 C 的链接 ABI；大数标志是 `.olean` 格式标志与运行库行为，多线程是运行库配置。

**风险**

- 链接器写入不确定的内容时，“同一输入同一产物”不成立；那时产物身份改用清单摘要而不是产物摘要，并在 Y03 声明中写明。
- 清单过细会使无关的改变（例如编译器路径）造成陈旧；字段分“身份字段”与“记录字段”两类，只有前者参与陈旧判定。哪些字段属身份字段由 0.1 的任务定。

### Y05 编译错误的定位

**功能描述**

编译失败时，结果写明失败在哪一个阶段（Y01）、归因给谁、指向哪里：`krino@cfb0019:docs/scope.md:66`「syntax, type and dependency errors point to their location」。归因分五类：

| 归因 | 来源阶段 | 指向 | 例 |
| --- | --- | --- | --- |
| 源码 | 展开、降为 IR | 源文件或单元的 UTF-8 字节半开区间（G05） | 语法错误、类型错误、`noncomputable` |
| 依赖 | 展开（导入） | 导入语句的位置，加缺失或不兼容的模块名 | 导入的模块不存在；`.olean` 头的版本、githash 或大数标志不符 |
| 外部 C 源 | 本机编译 | C 文件的行列（标明是 C 文件） | `extern_lib` 的 C 源码错误（W04） |
| 链接 | 链接 | 引用未定义符号的 Lean 声明的源位置（经名字反解），或外部库名 | 缺少 `@[extern]` 的实现；重复定义 |
| 工具链与配置 | 本机编译、链接 | 工具链清单中的项（不指向源码） | 生成的 C 编译失败；运行库配置不一致（Y04） |

“生成的 C 编译失败”在正常情况下不应出现：生成的 C 来自 Lean 编译器，C 编译器拒绝它说明工具链、头文件或配置有问题，归因给工具链，消息说明“这不是你的源码错误”，并作为发现登记（推断）。

不做的事：诊断的类型与 UTF-16 换算（G05、G07）；Lake 工程级的错误（W 域，复用本代码的归因类型）；诊断的显示（kosmo 的 C08、C12，I06）。

**示例**

```text
负例：链接失败
  阶段 链接 失败：ld.lld: error: undefined symbol: my_add
  归因：链接 → 声明 Demo.myAdd（@[extern "my_add"]），位置 demo.lean [120, 171)
  提示：该声明要求外部 C 实现；在工程中加入提供 my_add 的 C 库（W04）
```

- 负例二：导入一个用另一个 Lean 版本编出的模块，展开阶段报 `.olean` 头不符，归因“依赖”，指向导入语句，并写出期望与实际的 githash。同一版本的官方发行与 krino 端口编出的模块头字段相同（第 21 题），装载器不报错；这种混用由 S14 的缓存键挡在作业之外，不归本代码。
- 负例三：设备上 `LEAN_CC` 指向的编译器缺少 `-ffp-contract=off` 的等价设置时，研究建议由 E15 的配置核对在编译之前报“工具链与配置”错误，而不是悄悄编出语义不同的程序。
- 负例四：C 编译器的输出有十万行；按 J07 的上界截断，结果写明“截断，原始 1.2 MiB”。

**理论基础**

- **名字修饰与反解**：生成的 C 中 Lean 声明的符号名由 `Name.mangle` 得到（`lean4@v4.36.0:src/Lean/Compiler/NameMangling.lean:35`），v4.36.0 另有 `demangleSymbol`（`lean4@v4.36.0:src/Lean/Compiler/NameDemangling.lean:318`，已核实），可把链接器报的符号还原为声明名，再经 `.ilean` 或声明的位置信息找到源区间。`@[extern "sym"]` 的符号不经修饰，要从环境的外部属性表反查（推断）。
- **错误分层**：编译器前端的错误有源位置，后端（C 编译、链接）的错误只有目标层的位置；把后者映射回源是“源映射”问题，与调试信息的行表同类。

**实际应用**

- **Lean 与 Lake**：展开错误以消息形式带位置；链接错误由 Lake 原样转述 C 工具链的输出（凭通行资料，未核对 Lake 是否做反解）。
- **竞赛评测平台**：“编译错误”作为单独结论，并把编译器输出（截断后）给提交者（未核对）；这是“编译错误不混入运行结果”的先例。
- **Rust 与 GHC 一类编译器**把链接错误中的修饰名反解后显示（凭通行资料，未核对），krino 的做法相同。

**接口与结果**

```rust
enum Attribution {
    Source { unit: UnitRef, version: SourceVersion, range: ByteRange },
    Dependency { import_at: ByteRange, module: ModuleName, problem: Missing | HeaderMismatch { expected, found } },
    ExternC { file: PathRef, line: u32, col: u32 },
    Link { symbol: String, decl: Option<DeclName>, at: Option<ByteRange>, library: Option<String> },
    Toolchain { item: ToolchainItem, detail: BoundedText },
}
```

**前置条件**

- 代码：Y01、Y04、G05、G07、J07、W04；E15（设备上的配置核对）。
- 负责人已定：0.1 主机检查台含编译（krino 第 1 题）。

**工程要点**

- 反解与归因只读已有的环境与 `.ilean`，不再展开；`.ilean` 中缺位置时只给声明名。
- 解析 clang 与 ld.lld 的输出要固定版本的格式（主机：发行包自带的版本；设备：krepi 选定的版本）；格式变化由 E19 的升级演练发现。
- 规模（研究推算）：0.1 一个任务的一部分（与 Y01 同任务），0.4 补设备上的工具链与配置一类。

**验证方法**

- 每一类归因一个样例，金样是归因结构本身（不是消息文本）。
- 反解的性质测试：对随机生成的合法 Lean 名字，`demangle(mangle(n)) = n`（若 Lean 的实现不保证，记录反例并改用环境反查）。
- 负例：上述四条。
- 等级：研究建议 A0。

**版本落点**

0.1、0.4。照代码目录。

**风险**

- 链接器消息格式随版本变化；缓解是只依赖“未定义符号名”这一项，其余原样转述。
- 把工具链错误报成源码错误会误导使用者；归因表的“工具链与配置”一类要有单独的测试。

### Y06 运行的输入、输出与退出原因

**功能描述**

运行作业装载一个准许的产物（Y11）或做解释运行（Y02），给它输入，报告输出与退出原因：`krino@cfb0019:docs/scope.md:67`「output, exit reason, exceptions, stopping and budget are reported」。

- **输入**：命令行参数；标准输入（作业开始时给定的字节，0.1 只支持这种；交互式输入经终端，属 I09 与 kosmo 的 C09，0.4）；环境变量只有 krino 给定的白名单（不继承主机环境）；可读的文件只有快照与私有暂存（J08）。
- **输出**：标准输出与标准错误分开记录，各有上界，截断标明（J07）；运行期间的进度不另设（程序自己的输出即进度）。
- **退出原因**：下表各类互斥，每个运行作业恰有一个（终态由 J03 保证唯一）。

| 退出原因 | 怎样判定 | 依据 |
| --- | --- | --- |
| 正常退出（退出码 n） | 进程退出码；`main : IO UInt32` 的返回值，`IO Unit` 为 0 | `lean4@v4.36.0:src/Lean/Compiler/LCNF/EmitC.lean:1139`–`:1152`（已核实） |
| 未捕获的 IO 错误 | 退出码 1，且标准错误以 “uncaught exception: ” 开头的一行 | `lean4@v4.36.0:src/runtime/io.cpp:66`（已核实）；与“返回 1”只能靠这行区分，是启发式，见风险 |
| 运行库内部错误 | 标准错误中的 “INTERNAL PANIC: …”（如内存耗尽），退出码 1 | `lean4@v4.36.0:src/runtime/object.cpp:92`–`:100`（已核实） |
| 栈溢出 | 标准错误 “Stack overflow detected. Aborting.” 后 `abort` | `lean4@v4.36.0:src/runtime/stack_overflow.cpp:33`、`:73`（已核实）；设备上要 E07 的保护页与故障上报 |
| 信号终止 | 进程被信号结束（含 `abort` 的 SIGABRT） | 由 krepi Job 报告（设备）或主机的 `waitpid` |
| 超出预算 | 时间、内存、输出或线程超限，Job 服务结束 worker | J05；krepi AP06、KM16 |
| 被停止 | 使用者停止：先请求取消，宽限期后强杀 | J04；I10 |
| 拒绝启动 | 产物不准许、陈旧、无执行权或受限模式 | Y04、Y09、Y11 |
| worker 丢失 | 进程不明原因消失 | J03 |

另报两项**附注**（不是退出原因）：程序运行中出现的 panic 次数（标准错误中 “PANIC” 开头的消息，Lean 的 panic 默认不终止程序，见 Y03 第 3 条）；资源用量（墙钟与 CPU 时间、内存峰值，取自 Job 的画像，J06）。

三个部分：**主机部分**（0.1）在主机上以子进程运行，`waitpid` 得到退出码与信号；**首样例部分**（0.2）在 krepi 0.4 的 Job 上运行 L0 程序（krepi 0.4 门第 1 项：`koine@5e653aa1:plans/krepi-target-v0.4.md:45`「Python 与 Lean 首个样例在 Pi 5 上经 Job 运行，可取消、可强杀，有内存画像」），退出原因取自 Job 的终态；**设备部分**（0.4）在 PF-R worker 中运行，接文档服务。

不做的事：作业状态机、取消与强杀的机制（J03、J04）；预算的取值（J05、J06）；输出的呈现（I09）。

**示例**

```text
样例 counter.lean：打印 1..5，返回 0
  标准输出：1\n2\n3\n4\n5\n
  退出原因：正常退出（0）  方式：原生运行  在主机编、主机运行
状态：运行完成（退出码 0）
```

- 负例一：`#[1,2,3][7]!` 一类的越界访问触发 panic；程序打印 “PANIC …” 后以默认值继续并以 0 退出。结果是“运行完成（退出码 0），附注：panic 1 次”；若作业设置了“panic 即终止”（见下方工程要点），则为“信号终止（SIGABRT）”。
- 负例二：一个深递归的函数在主机上触发保护页，结果“栈溢出”；同一程序在 0.2 的 krepi 0.4 上，若保护页与故障上报还没有（E07 的 0.3 部分），结果只能是“信号终止”或“worker 丢失”，两者都不得报成“正常退出”。
- 负例三：死循环程序超过时间预算，结果“超出预算（时间）”，只有这一个终态，之后没有输出更新（J03）。
- 负例四：程序向标准输出写 10 GiB；超过上界后被截断并按 J07 的规则处理（截断后继续或结束作业，由 J07 定），结果写明截断与原始大小。

**理论基础**

- **退出原因的分类**：进程的终结只有“自己退出（带状态码）”与“被信号结束”两种（POSIX 的 `waitpid` 语义）；其余各类（超出预算、被停止、拒绝启动）是作业服务一层的原因，要由服务记录，不能从退出码推出。所以退出原因的判定以 Job 服务的终态为主、进程的退出码与信号为辅（推断）。
- **panic 不终止**：Lean 的 panic 设计为“打印并返回默认值”，以免纯函数里的断言失败破坏整体运行；`LEAN_ABORT_ON_PANIC` 环境变量或 `lean_set_exit_on_panic` 可改为终止（`lean4@v4.36.0:src/runtime/object.cpp:76`–`:89`、`:114`–`:124`，已核实），`lean` 另有 `--exitOnPanic`（`src/util/shell.cpp:179`）。

**实际应用**

- **竞赛评测平台**：结论分为通过、答案错误、超时、超内存、运行错误、编译错误（凭通行资料，未核对）；“运行错误”只说明非零退出或信号，不区分语言层的异常。krino 多分出“未捕获的 IO 错误”“栈溢出”，是因为 Lean 运行库的输出可以识别。
- **Jupyter 一类笔记本**把单元的标准输出、标准错误与异常分开显示（凭通行资料，未核对）。
- **krepi 0.4 首样例**的负例：“样例抛出 Lean 的运行时错误（数组越界的受检版本），以确定的退出码结束，不是进程故障”；“栈溢出被运行库的保护页抓住并报告”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:342`）。注意 Lean 的越界在受检版本里是 panic，默认不改变退出码，这一负例的“确定的退出码”要靠 panic 即终止的设置或另一种运行时错误（推断，见本域返回的提案问题）。

**接口与结果**

```rust
struct RunRequest { artifact: ArtifactRef | InterpRef, args: Vec<String>, stdin: Bytes,
                    env: Vec<(String, String)>, panic_policy: PanicPolicy, budget: BudgetRef }
enum PanicPolicy { Continue, Terminate }      // 默认值见开放问题
enum ExitReason {
    Exited { code: u32 }, UncaughtIoError { message: BoundedText }, InternalPanic { message: BoundedText },
    StackOverflow, Signaled { signal: u32 }, BudgetExceeded { kind: Time | Memory | Output | Threads },
    Stopped, LaunchRefused { reason: RefusalReason }, WorkerLost,
}
struct RunRecord { request_digest, artifact_manifest: Digest, method: RunMethod, ran_on: Host | Device,
                   stdout: BoundedBytes, stderr: BoundedBytes, exit: ExitReason,
                   notes: RunNotes /* panic 次数、资源用量 */ }
```

**前置条件**

- 代码：Y02、Y04、Y11、J03、J04、J05、J07、J10（与 krepi Job 的接合）；设备部分另要 E06、E07（栈与故障上报）。
- 跨项目：krepi 0.4「并行作业，Python 与 Lean 首样例」门第 1 项（`koine@5e653aa1:plans/krepi-target-v0.4.md:45`）；krepi AP11 在 0.4 的部分“首样例经 Job 运行”（`koine@5e653aa1:plans/krepi-target-codes.md:620`）。

**工程要点**

- **panic 的处置**：研究推荐运行作业默认 `Continue`（与 Lean 的本义一致），在结果附注里报 panic 次数；文档或命令可以选 `Terminate`（经 `LEAN_ABORT_ON_PANIC`）。默认值是开放问题。
- **“uncaught exception” 的识别**只读标准错误的最后一个以此开头的行，且只在退出码为 1 时判定；判定不了时报“正常退出（1）”，不猜。
- **环境变量白名单**：至少控制 `LEAN_NUM_THREADS`、`LEAN_STACK_SIZE_KB`、`LEAN_ABORT_ON_PANIC`、`LEAN_BACKTRACE`；`LEAN_BACKTRACE=0` 可关掉 panic 时的回溯打印（`lean4@v4.36.0:src/runtime/object.cpp:179`–`:184`），回溯在设备上依赖 `backtrace()`，krepi 上未必有。
- **0.2 的样例**：L0 程序只用标准流与文件（krepi 的 LG04 工程要点），退出原因只用到“正常退出”“信号终止”“超出预算”“被停止”四类。
- 规模（研究推算）：0.1 一个任务；0.2 半个任务（样例与期望记录，交 krepi）；0.4 随 PF-R 的接线。

**验证方法**

- 每一类退出原因一个冻结样例与期望记录（Z03），主机上全部覆盖；0.2 在 krepi 的 Job 上覆盖可达的类别，期望记录交 krepi 作联合测试的输入（Z09）。
- 性质测试：任意输出长度下截断结果的长度不超过上界、截断标志正确。
- 差分：原生运行与解释运行的标准输出相同，退出原因同类。
- 等级：研究建议 A0；设备上的证据取 krepi 的收据。

**版本落点**

0.1：主机部分；0.2：经 krepi Job 的 L0 程序部分；0.4：设备部分。照代码目录。研究推导：0.2 部分的栈溢出一类依赖 E07 的保护页，代码目录把它放在 0.3。处置：经 Z14 首批请 krepi 在 0.4 实例化之前改写 LG04 的两条负例（栈溢出只要求“不报正常退出”；数组越界改为在“panic 即终止”的设置下以确定的退出码结束，Lean 的 panic 默认打印后继续），krepi 不改时 E07 的保护页部分提前到 0.2。

**风险**

- 退出码 1 的二义性（程序返回 1 与未捕获错误）只能启发式区分；若误判，只影响退出原因的类别，不影响“运行完成”与检查状态的分离。
- krepi 0.4 的首样例负例要求“栈溢出被保护页抓住并报告”，而 krino 的 E07 把保护页放在 0.3；两边要对齐（提案问题）。
- 标准错误被程序自己写入 “uncaught exception:” 字样即可冒充；这只影响退出原因的措辞，不影响任何证明状态（Y07）。

### Y07 证明与程序的标签分离

**功能描述**

证明项与普通可执行文件分别标注；程序运行、返回 `true`、编译成功或 CAS 化简成功都不是证明，“程序运行”与“命题已验证”不共用状态。范围页的原文：`krino@cfb0019:docs/scope.md:109`「successful compile, a program that returns true, a computer algebra」`:110`「simplification, the absence of tactic errors, a typeset proof template or a」`:111`「GUI display never counts as a passed proof, and "program ran" and」`:112`「"proposition verified" never share a status.」本代码把这条规则落到类型与数据上：

1. **两套结果类型**：本域的 `CompileOutcome`、`RunRecord`（Y01、Y06）与 S 域的检查结论、验收结论（S11）是不同的类型，没有互相转换的函数；文档值（G03）中两者的标签不同。
2. **两套状态词**：“编译完成”“运行完成（退出原因）”与“检查完成”“证明通过”各是独立的状态（I03 的词汇表）；运行记录里没有任何字段能让界面画出检查状态。
3. **四类易混的情形逐条写明**：
   - 程序的输出（含 “true”“✓”“Proof passed” 字样）只是输出文字；
   - `#eval` 的结果是展开消息（Y02），不进检查；
   - `decide` 由内核归约得到的是证明，走 S 域；`native_decide`、`decide +native`、`bv_decide` 在 Lean ≥ 4.29 里每次计算生成一条名字带 `_native` 的公理（已核实），证明成立“相对于这条公理”，由 S07 列出、S09 的默认策略不接受；它们执行的是编译出的代码，但那次执行发生在展开里，不产生运行记录；
   - kalyx 的 CAS 化简与证书：化简结果不是证明；kalyx 导出的 Lean 文件作为普通证明作业检查（负责人已定，krino 第 11 题，2026-12-08；Z12）。
4. **证明区域内的程序**：同一份 Lean 文件里既有定理又有 `main` 时，检查作业只看定理，运行作业只看产物；两份记录分别引用同一源版本，互不覆盖。

不做的事：检查结论与验收结论的状态模型（S11）；“证明通过”的显示规则（I02）；`_native` 公理的分析（S07）。

**示例**

```text
check.lean：
  def isPrime (n : Nat) : Bool := …
  theorem p97 : isPrime 97 = true := by decide        -- 内核归约
  theorem p_big : isPrime 1000003 = true := by native_decide
  def main : IO Unit := IO.println (isPrime 97)

运行作业   → 运行完成（退出码 0），标准输出 “true”。没有检查状态。
检查作业   → p97：两个检查器接受，公理 ⊆ 三条标准公理；
             p_big：列出 p_big._native.native_decide.ax_1_1 一类公理，con-ron 拒绝作答（S04），
                    默认策略不满足（S09）
```

- 负例一：程序打印 “✓ Proof passed”。界面上的检查状态不变，徽标只按文档服务核对过的检查记录绘制（kosmo 的 U14 示例同此，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:1289`）。
- 负例二：编译成功、没有策略错误，但定理用了 `sorry`。编译状态“编译完成”，检查记录未完成项非空，策略不满足；两个状态同时显示，互不影响。
- 负例三：一个“验证器”程序读入命题并输出 “valid”。它的运行记录永远只有“运行完成”，krino 不提供把运行结果提升为检查结论的路径。

**理论基础**

- **证明与计算的区分**：在依值类型论里，命题的证明是类型为该命题的项，由内核检查；程序的运行结果是值，不携带关于任何命题的信息，除非它被编码为证明项并经内核检查（如 `decide` 的归约）。编译出的代码可以与逻辑定义不同（Y03 第 1 条），所以“编译代码算出 true”至多是一个以编译器为信任对象的断言——这正是 Lean ≥ 4.29 把它表示为一条公理的原因。
- **类型层的分离**：把两类结果做成不可互转的类型，是“使错误的状态不可表示”的做法；比运行期检查更可靠，因为没有代码路径可以误连。

**实际应用**

- **Lean 与 Mathlib**：Mathlib 禁用 `native_decide`，理由是它 “trusts the entire Lean compiler”（已核实）；参考手册写外部检查器无法检查原生求值的证明（已核实）。
- **krepi 的证明门**：`native_decide`、`decide +native`、`bv_decide` 一出现就失败，除非在可信基登记（已核实）。
- **竞赛评测平台**：通过评测只说明程序在测试数据上给出期望输出，不说明算法正确（凭通行资料，未核对）；这与“程序返回 true 不是证明”同理。
- **TI-Nspire 的证明模板**只是陈述与理由的排版（krino 范围页 :185–:186），也不是机器检查的证明。

**接口与结果**

```rust
// 两族结果，各自封闭；没有 From/Into 互转
mod build { pub struct CompileOutcome; pub struct RunRecord; }
mod check { pub struct CheckConclusion; pub struct AcceptanceConclusion; } // S11
enum ResultLabel { ProgramArtifact, ProgramRun, ElaborationMessage, ProofCheck } // 文档值的标签（G03）
```

结果：标签随文档值保存；I03 的显示表按标签取词，`ProgramRun` 一行不含任何检查词。

**前置条件**

- 代码：Y01、Y02、Y06；S07、S09、S11（检查一侧）；G03（文档值）；I02、I03（显示）；Z12（kalyx 导出的文件）。
- 负责人已定：检查器立场（krino 第 4 题，2026-12-08：默认验收策略只认三条标准公理）；kalyx 证书当普通证明作业检查（krino 第 11 题）。

**工程要点**

- 结果类型放在两个 crate（`krino-build` 与 `krino-check`），互不依赖；需要并列显示时由界面层分别取数。
- 运行记录与检查记录引用同一源版本时，陈旧判定各自独立（Y04、S13）。
- 措辞检查：运行与编译的消息模板里不出现“证明”“验证”“通过”一类词（与 I03 共用禁用词表）。
- 规模（研究推算）：随 0.1 的结果类型与显示表，不单列任务。

**验证方法**

- 反例表：每种程序行为（返回 true、打印“已证明”、编译成功、`#eval` 得 true、`native_decide`）一行，期望的状态组合唯一，任何一行都不得出现“证明通过”或“策略满足”（表驱动测试，与 S11、I03 共用）。
- 编译期检查：在测试中断言两族类型之间不存在转换（例如用 `static_assertions` 一类的写法，依赖经 Z15 放行）。
- 等级：研究建议 A1（表驱动的穷举）。

**版本落点**

0.1、0.4。照代码目录。

**风险**

- 使用者仍可能把程序输出当结论；这是标示与教学的问题，I02、I07 与 kosmo 的 U08 负责可信绘制。
- 新的原生求值手段（Lean 以后加的策略）可能不带 `_native` 名字；E19 的升级演练要检查公理命名是否变化，S07 随之更新。

### Y08 受限画布

**功能描述**

需要自己作图的 Lean 程序得到受限画布，大小、命令数、缓冲与寿命由服务控制：`krino@cfb0019:docs/scope.md:137`「return typed results that kosmo's views show. A program that needs its own」`:138`「graphics gets a restricted canvas whose size, command count, buffer size and」`:139`「lifetime the service controls.」本代码只写 krino 一侧：Lean 程序怎样产出图形、krino 怎样把它交给宿主、超限时的结果。画布宿主、校验与光栅化在 kosmo 的 C13（宿主在框架里，“受限画布由可信的一方（宿主）光栅化，不由 krepi 光栅化”，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1150` 一节）；文档内的工作进程不开窗口（kosmo 的 U14，负责人 2026-11-09 已定 B52，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:1266` 一节）。

两条图形输出路径（照 kosmo 的 U14）：

1. **图像结果**：程序把 PNG 写进运行作业的结果目录并声明为图像结果；krino 把它作为类型化的图像值交文档服务（大小与像素上限由宿主定，C13 的 `ImageResult`）。
2. **绘制列表**：程序经一个专用的输出通道写绘制命令列表；krino 读出、按上限预检，交宿主校验与光栅化。研究的推荐是 krino 提供一个纯 Lean 的小库（暂名 `Krino.Canvas`）把绘制命令序列化到这个通道，不用 `@[extern]`，这样原生运行与解释运行都能用，且不需要额外的原生代码。

画布的命令格式是 IF-26 的形状（`koine@5e653aa1:docs/architecture/interfaces.md:41`「受限画布命令、授权的变量读取、事件投递、绘制预算；规定者未定」），krino 只取用，不另定一套。0.4 只做非交互的绘制列表（程序运行结束或按帧提交）；事件投递（交互）留给 IF-26 定稿之后。

不做的事：宿主、光栅化与可信边框（kosmo 的 C13）；输出与画布的呈现（I09）；小组件（kosmo 的 C13 的 0.8 部分，与 krino 无关）。

**示例**

```text
文档单元：Lean 程序画 y = sin x 的折线（200 个点）
  → Krino.Canvas.polyline … ；submit
  → krino 预检：命令 1 条、点 200 个、字节 3.2 KiB，均在授权内
  → 宿主校验并光栅化进区域内的 320 × 200 矩形；边框与来源标签“Lean 单元 U3 的输出”由宿主画
状态：运行完成（退出码 0），附图形输出 1 份
```

- 负例一：程序每帧提交 10^6 条线，超过命令数上限，宿主整体拒绝该列表；运行记录附注“绘制被拒：超出命令数”，程序本身的退出原因不变（或由 J05 按时间预算结束）。
- 负例二：程序试图连接显示服务器开窗口，被拒（B52）；krino 报“文档中的程序不能开窗口”，并指向“作为应用运行”的入口（kosmo 的 U14）。
- 负例三：程序在画布里画出“✓ 已证明”与一个对话框外形；内容只出现在画布矩形内，证明区域的检查状态不变（kosmo 的 C13 冒充负例）。
- 负例四：受限模式进入后，未结束的画布授权失效，后续提交被拒（C13 的撤权）。

**理论基础**

- **显示列表与预检**：程序只提交命令列表，校验代价与命令数成比例，上限可以事先检查（kosmo 的 C13 理论基础）。krino 在交出之前先按授权预检，是为了把超限归到本次运行的附注里，并省去无效的跨进程传输。
- **最小权限**：文档内的程序没有窗口与显示连接，只能经画布或图像结果产生图形，就伪造不了系统界面（B52 的理由）。

**实际应用**

- **TI-Nspire Lua 的 `on.paint`**、**PICO-8 的固定画布与指令预算**、**NumWorks 的 `kandinsky` 模块**（kosmo 的 C13 已列，核对标注照该节）：都是“固定画布加预算”的先例。
- **matplotlib 的非交互后端与 Jupyter 的内联图像**（kosmo 的 U14，已核对后端说明）：图像作为结果显示，是路径 1 的先例。
- **Lean 的 ProofWidgets** 在 infoview 中以 JavaScript 渲染（检索摘要，kosmo 的 C12）；设备上不运行，Lean 程序的图形只走上面两条路径。

**接口与结果**

```rust
struct CanvasGrant { size: (u32, u32), max_commands: u32, max_bytes: u32, lifetime: Lifetime } // 由宿主给出
enum GraphicOutput {
    Image { format: Png, bytes_digest, pixel_size },
    DrawList { ops_digest, ops_count, bytes, frame: u32 },
}
enum CanvasRefusal { Commands, Bytes, Revoked, Expired, NoGrant }
// RunRecord.notes 增加：graphics: Vec<GraphicOutput>, canvas_refusals: Vec<CanvasRefusal>
```

**前置条件**

- 代码：Y06（运行记录）、J07（有界输出）、I09（呈现）、I05（证明区域的提供方，0.4）。
- 跨项目：kosmo 的 C13 工作进程部分（kosmo 编程与证明版，`koine@5e653aa1:plans/kosmo-target-scope.md:741`）；kosmo 的 U14（同版）；IF-26 的命令形状，规定者未定、落点是 krepi 0.9「采集、外设控制与小组件」实例化之前（`koine@5e653aa1:docs/architecture/interfaces.md:41`），晚于 krino 0.4（见返回的提案问题与开放问题）。
- 负责人已定：主机期只做行模式，GUI 等 kosmo 编程与证明版的控件（krino 第 9 题，2026-12-08），所以 0.1–0.3 没有画布。

**工程要点**

- 专用输出通道在 PF-R 中是一个额外的文件描述符或结果目录中的一个文件，由 krino 的运行驱动程序建立；Lean 一侧只写字节。
- 绘制列表的序列化格式随 IF-26；IF-26 未定时，0.4 只交路径 1（图像结果），路径 2 的库与预检先在主机上以 IF-26 的草案形状实现、不进门（研究的推荐）。
- 图像结果只收 PNG（C13 的 0.6 部分只收位图）。
- 规模（研究推算）：0.4 一个任务（库、预检、与宿主的接线）。

**验证方法**

- 预检的性质测试：任意命令列表，预检通过当且仅当命令数与字节数都在授权内（与宿主的判定一致，用同一份测试向量）。
- 负例：上述四条；冒充负例与 kosmo 的 C13 共用。
- 等级：研究建议 A0。

**版本落点**

0.4。照代码目录。

**风险**

- IF-26 的规定者与时点未定，可能晚于 krino 0.4；缓解是先交图像结果。
- 范围页写“the service controls”，按负责人 2026-11-08 的方向 4 读作 kosmo 的宿主控制、krepi 保留沙箱；Z16 复核范围页时宜改写这一句。

### Y09 受限模式下禁止运行

**功能描述**

受限使用模式可以关掉程序执行，krepi 在每个服务入口执行；krino 列出自己的入口；界面上隐藏命令不是限制：`krino@cfb0019:docs/scope.md:128`「- A restricted usage mode can turn off program execution. krepi enforces such」`:129`「a restriction at every service entry, including the one that runs compiled」`:130`「artifacts; hiding a command in the interface is not a restriction.」

ADR-0020 把“限制在每个入口执行”分成两半：原生代码靠撤回执行授权（内核强制），脚本靠检查点与导入授权（`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:998`，SL17 的理论基础）。Lean 两半都有：原生运行属前一半；IR 解释器不生成代码（Y02），撤回执行授权截不住它，属后一半，要由服务入口拒绝。krino 的入口清单（研究的整理）：

| 入口 | 执行什么 | 撤回执行授权能否截住 | 受限模式下的处置（负责人已定，krino 第 26 题，2026-12-08） |
| --- | --- | --- | --- |
| 运行作业：原生运行（PF-R） | 编出的可执行文件 | 能 | 关：拒绝启动；已在运行的按 KO06 的撤权收场 |
| 运行作业：解释运行（入口 2、3） | IR 解释 | 不能 | 服务入口拒绝 |
| 编译作业（PF-C） | 展开（含展开期求值）、C 编译与链接 | C 编译器本身来自只读映像，不受影响；编出的代码不能运行 | 本机编译（生成 C 之后的 C 编译与链接）关，由 krepi 在服务入口拒绝；展开与导出保留，供检查 |
| 展开期求值（`#eval`、`#eval!`、`run_cmd`、用户的宏、策略与 `initialize`） | IR 解释，或装入预编译的共享库 | 前者不能，后者能 | 保留：展开离不开元程序，受限模式的说明如实声明用户的策略、宏与 `initialize` 仍会执行；krino 另在 PF-C 展开之前识别并拒绝 `#eval`、`#eval!`、`run_cmd` 一类命令作辅助（带位置的诊断）；预编译共享库形式的执行随下一行关 |
| 插件与预编译模块（`--plugin`、`--load-dynlib`、`precompileModules`） | 设备上编出的共享库 | 能 | 关：拒绝装载（随撤权自然失败，krino 另给明确原因） |
| Lake 的 `lake exe`、`lake script run` 与构建脚本 | 程序与子进程 | 部分 | 关：服务入口拒绝（W06） |
| 检查作业（PF-K） | 检查器内核（只读映像中的二进制） | 不涉及 | 允许：检查不执行使用者的代码 |

“展开期求值”一行是本代码的难点：Lean 的展开本身要运行策略与宏，关掉全部用户元程序等于关掉大部分展开；只关 `#eval` 一类命令可以做到（语法层识别），但用户定义的策略仍会在展开时执行（推断）。负责人已定（krino 第 26 题，2026-12-08）：受限模式关 PF-R、本机编译、插件与 Lake 脚本（krepi 在服务入口关）；展开期的执行保留，并在受限模式的说明中如实声明；krino 另在 PF-C 拒绝 `#eval` 一类命令，作辅助而不是安全边界。考试一类场合怕的是“用 `#eval` 算出答案”，这与 I11 的“可能泄露答案的命令”是同一件事。

不做的事：受限模式的进入、退出与核对（krepi SL17，0.6）；受限模式的界面（kosmo 的 H10，kosmo 0.5）；学习活动中的限制（I11）；策略开关清单（CAP-19 的产品规格，krepi SL-QA9）。

**示例**

```text
受限模式（关闭程序执行）下：
  krino run demo --native        → 拒绝启动：受限模式关闭了程序执行（krepi 策略服务的原因码）
  krino run demo.lean --interpreted → 拒绝启动：同上（服务入口拒绝，不依赖执行授权）
  krino check demo.lean          → 允许；检查记录照常
  文档里的 #eval fib 30          → krino 在 PF-C 展开前识别，给出带位置的诊断“受限模式下不求值”，其余展开照常
                                   （第 26 题；用户自定义的策略仍会执行，受限模式的说明写明）
```

- 负例一：界面隐藏了“运行”按钮，但通过脚本直接调用 krino 的运行服务——服务入口仍拒绝（“隐藏命令不是限制”）。
- 负例二：进入受限模式时一个程序正在运行：执行授权被撤回，进程按 KO06 的约定收场，运行记录的退出原因为“被停止（受限模式）”，不是“正常退出”。
- 负例三：受限模式下一个解释运行作业若只靠“撤回执行授权”，会照常运行——这正是本代码要列出解释入口的原因。

**理论基础**

- **完全仲裁（complete mediation）**：每一次访问都要经过检查，否则限制可以被绕过；krino 的贡献是枚举所有“执行使用者代码”的入口，krepi 在每个入口执行。
- **代码执行的两种形态**：生成并执行机器码（受 W^X 与执行权约束）与解释执行（数据驱动，不改变页的权限）。后者对内核不可见，只能在服务层拦截；SL17 的“脚本靠检查点与导入授权”就是这一层。

**实际应用**

- **TI-Nspire 的 Press-to-Test**、**NumWorks 的考试模式**（进入时删除已装应用）、**TI-84 Plus CE 取消原生程序**（检索摘要）：SL17 已列（`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:986` 一节），共同点是“设备能运行使用者带来的代码时，考试模式要么封掉它，要么被绕过”。
- **Lean 的 `#eval`** 没有全局开关：v4.36.0 的 `#eval` 只有 `eval.pp`、`eval.type`、`eval.derive.repr` 三个选项（`lean4@v4.36.0:src/Lean/Elab/BuiltinEvalCommand.lean:23`–`:34`，已核实），关掉它要靠 krino 在展开之前识别命令，或给 Lean 打补丁（推断）。

**接口与结果**

```rust
enum ExecEntry { NativeRun, InterpretedRun, CompileJob, ElabEval, PluginLoad, LakeExe, LakeScript, CheckJob }
struct EntryPolicyQuery { entry: ExecEntry, session: SessionRef }  // 交 krepi 的策略服务（SL05、SL17）
enum EntryDecision { Allowed, Refused { reason_code } }
// RunRecord.exit = LaunchRefused { reason: RestrictedMode(reason_code) }
```

结果：一张入口清单（上表的机器可读版），交 krepi 作 SL05 检查点与 SL17 受限模式规格的输入，经 Z14 提交。

**前置条件**

- 代码：Y02（解释入口）、Y06（拒绝启动的结果）、Y11（执行权）、J01、W06、I11、Z14。
- 跨项目：CAP-19（`koine@5e653aa1:docs/product/capabilities.md:61`）；krepi SL04（策略表在 0.6）、SL17（受限模式，0.6，`koine@5e653aa1:plans/krepi-target-codes.md:293`）、KO06（撤权，0.6）；kosmo 的 H10（受限模式界面，kosmo 0.5，`koine@5e653aa1:plans/kosmo-target-scope.md:290`）；CAP-19 的产品规格由谁何时定是 krepi 的 SL-QA9（0.2 实例化时问）。

**工程要点**

- 每个入口在 krino 的服务端先查策略，再建作业；查询失败（策略服务不可达）按“拒绝”处理（失败时保持受限）。
- `#eval` 一类命令的语法识别（负责人已定采纳，krino 第 26 题）在 PF-C 展开之前做，结果是一条带位置的诊断（“受限模式下不求值”），而不是整个作业失败。
- 主机期（0.1–0.3）没有 krepi 的策略服务，只用模拟的策略开关测逻辑，不作安全声明。
- 规模（研究推算）：0.4 一个任务（入口清单、查询接线与负例）；入口清单的初稿随 Z14 的首批（krepi 0.2 实例化之前）作为需求交，第二批（krepi 0.6 实例化之前）补修订。

**验证方法**

- 穷举：每个入口 × {受限、非受限} 的期望结果表，全部覆盖（与 krepi SL04 的“每类会话 × 每类来源”穷举同形）。
- 负例：上述三条。
- 联合测试在 krepi（SL17 的验收用例），krino 交入口清单与期望记录。
- 等级：研究建议 A1。

**版本落点**

0.1：入口清单部分；0.4：设备部分（按研究推导：入口清单作为需求在 krepi 0.6「安全生命周期」实例化之前交，初稿随 Z14 首批，修订随第二批；实现与验收仍在 0.4）。受限模式的入口表只在本节，I11 引用，不另列。

**风险**

- 展开期求值无法完全关掉；负责人已定（krino 第 26 题）保留并如实声明，所以 CAP-19 的声明与受限模式的说明必须写明用户的策略与宏仍会运行，`#eval` 一类命令的拒绝只是辅助；考试一类场合若要更严，只能在 krepi 一侧关掉整个证明工作台（第 26 题没有选这一项）。
- krepi 的检查点（SL05）若没有 krino 的入口，解释运行会漏过受限模式；缓解是入口清单尽早交。

### Y10 主机交叉编译与设备本机编译的分工

**功能描述**

主机交叉编译只在开发期与 krepi 0.4 首样例中使用，不作 CAP-21 的证据；设备本机编译是验收路径。范围页：`krino@cfb0019:docs/scope.md:120`「- The whole chain runs on the device. Precompiling on a host computer,」……`:125`「architecture, is no evidence of full Lean support. A build assisted by a」`:126`「host computer may be used during development, and remote computation is at」`:127`「most a later option; neither replaces the local chain.」

本代码给每个产物与运行记录两个出处标签，并写明三种情形的读法：

| 情形 | 在哪里编 | 在哪里运行 | 可作什么证据 |
| --- | --- | --- | --- |
| 主机期（0.1） | 主机 | 主机 | 只作开发证据；标签说明写“只在主机上验证”（Z06） |
| L0 首样例（0.2，配 krepi 0.4） | 主机交叉编译（生成 C 在主机，C 编译与链接对 krepi 的 sysroot） | 设备，经 krepi Job | “在设备上经 Job 运行 Lean 编出的程序”的证据（krepi 0.4 门第 1 项，CAP-21 的起点）；**不是**“在设备上编译”的证据 |
| 设备工作台（0.4） | 设备本机（PF-C） | 设备（PF-R） | CAP-21 原生路径的编译与运行证据（krepi 0.8 门第 2 项的 krino 一侧） |

另一处读法（研究的推导，代码目录没有单列部分）：0.3 的设备 `lean` 使用主机按同一配置生成的核心库 `.olean`（E11）。研究读作“工具链的分发”，不是范围页排除的“在主机上预编译”：核心库随工具链发行，官方发行包也是这样，krepi 的研究写“设备上自建工具链不作要求”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:922`）。使用者的源码与工程依赖仍须在设备上展开与编译；大型库的预编译缓存是另一个问题（W10 第 5 条：负责人已定收窄读法，krino 第 23 题，2026-12-08——krino 主机流水线构建、krepi 按签名包分发、只用于 PF-C）。

不做的事：交叉构建配方（E02）；本机编译链的移植（E15）；预编译缓存的规则（W10）；联合测试（Z09，属 krepi）。

**示例**

```text
产物 S1（0.2 首样例）：built_on = HostCross { host: aarch64-linux, sysroot: krepi-0.4 }
运行记录 R1：ran_on = Device { board: Pi 5, via: krepi Job }，退出原因：正常退出（0）
CAP-21 的证据登记：R1 记入“设备上运行”；S1 不记入“设备上编译”
```

- 负例一：标签说明写“krino 0.2 在设备上编译并运行 Lean 程序”——审查拒绝，改为“在主机上交叉编译、在设备上运行”。
- 负例二：0.4 的门要求设备本机编译，若 PF-C 实际调用了主机（远程编译），产物清单中的工具链与 `built_on` 不符，门项不算达成。
- 负例三：一个只在主机 CI 上通过的冻结样例，不能作为 krepi 0.8 门第 2 项的收据。

**理论基础**

- **交叉编译的等价性有前提**：主机与目标同为 aarch64、同字长与字节序，stage0、stage1 可在主机上照常构建，`.olean` 由主机产出即可在目标上使用，前提是大数配置与 githash 校验一致（推断；第 21 题之后两侧都开 GMP、githash 都是上游值）。但等价是推断，不是证据：设备上的 C 编译器、C 库与装载器都可能不同，所以只有设备本机的结果才证明设备能编译。
- **证据与声明的对应**：一条声明只能由与之同类的证据支撑；“能在设备上运行”与“能在设备上编译”是两条声明（四种能力分开的规则，`krino@cfb0019:docs/scope.md:74`–`:76`）。

**实际应用**

- **Lean 官方 CI** 的 WebAssembly 与 32 位作业用主机编译器按目标配置构建 stage0（已注释掉，已核实）：交叉编译是开发手段。
- **Lean 4 web editor 与 jsCoq**：前者在服务器上算，后者把 Coq 编进浏览器在本地算（凭通行资料，未核对）；krino 范围页排除前一种作为本地链的替代。
- **krepi 的首样例**本来就写“主机 Lean→C 交叉编译的静态 ELF 样例在 QEMU 与 Pi 5 运行”（`koine@5e653aa1:plans/krepi-target-v0.4.md:39`），完整 Lean 在 0.8（已核实）。

**接口与结果**

```rust
enum BuiltOn { Host { triple }, HostCross { host_triple, target_sysroot: Digest }, Device { board } }
enum RanOn { Host, Device { board, via: KrepiJob | PfR } }
enum EvidenceClass { DevOnly, DeviceRun, DeviceCompileAndRun }
fn evidence_class(m: &ArtifactManifest, r: &RunRecord) -> EvidenceClass;
```

**前置条件**

- 代码：Y04（出处标签在清单中）、Y06、E02（交叉构建配方）、E15（本机编译链）、Z06（标签说明）、Z09（联合测试的收据）。
- 负责人已定：0.2 配 krepi 0.4 的 Lean 首样例（krino 第 5 题）；0.1 在 Pi 5 8 GB 实测（krino 第 8 题，Pi 5 上的 Linux 参考，同样只作开发证据）。
- 跨项目：krepi LG04（`koine@5e653aa1:plans/krepi-target-v0.4.md:39`）、CAP-21（`koine@5e653aa1:docs/product/capabilities.md:80`）、krepi 0.8 门第 2 项（`koine@5e653aa1:plans/krepi-target-v0.8.md:54`）。

**工程要点**

- 出处标签由 PF-C 驱动程序自动填写，不接受手填；主机交叉编译的产物在设备上运行时，运行记录继承产物的 `built_on`。
- 0.2 的样例与期望记录交 krepi（Z09），krepi 的收据写“主机交叉编译”，krino 的标签说明引用该收据。
- 规模（研究推算）：随 Y04 与 0.2 的样例任务，不单列。

**验证方法**

- `evidence_class` 的穷举测试（三种 `BuiltOn` × 两种 `RanOn`）。
- 标签说明的措辞检查（Z06）：主机交叉编译的产物不得与“在设备上编译”同句出现。
- 等级：研究建议 A0。

**版本落点**

0.2：首样例部分；0.4：设备部分。照代码目录。研究推导：0.3 的核心库 `.olean` 读法写进 0.2 部分的规则文字，不另设部分。

**风险**

- 主机交叉编译的样例被读成“krino 能在设备上编译”；缓解是标签与措辞检查。
- 核心库 `.olean` 的读法若负责人不认可，0.3 要在设备上构建核心库，时间与内存要实测（Z01），可能超出 Pi 5 8 GB 的能力（未知）。

### Y11 运行的执行权与产物准入

**功能描述**

运行新编出的代码要执行权：编程与证明工作区的编译与运行作业授予，证明检查永不授予；PF-R 只运行准许的产物。规则出处：`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`（ADR-0020 决策 7：可写文件、匿名内存与 JIT 由持可执行内存 capability 的进程加执行权；“产生检查结论的 PF-K 不持有该 capability”）；krepi SL04 的策略表“至少五类会话”中，`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:347`「编程与证明工作区的编译与运行作业（授予）」，证明检查“永不授予”。

本代码写 krino 一侧的两件事：

1. **哪个进程要执行权**（研究的整理）：

| 进程 | 默认需要可执行内存 capability | 理由 |
| --- | --- | --- |
| PF-C（不带插件） | 否 | 展开期求值走 IR 解释器，“without runtime code generation”（Y02）；C 编译器与链接器来自只读映像，由提供者给执行权；编出的代码只写文件、不执行 |
| PF-C（带 `--plugin`、`precompileModules`） | 是 | 要装入设备上刚编出的共享库（E14、W05） |
| PF-R（原生运行） | 是 | 运行可写文件上的产物 |
| PF-R（解释运行） | 否 | 只解释 IR；但仍是程序执行，受 Y09 约束 |
| PF-K | 永不 | ADR-0020 决策 7 |

2. **产物准入**：PF-R 运行之前核对：产物有清单（Y04），清单摘要与运行请求中的一致，产物未陈旧，`built_on` 是本机 PF-C（设备期）或开发配置允许的来源（主机期），受限模式未关闭该入口（Y09）。任一不符，结果“拒绝启动”（Y06），原因写明。

两个部分：**首样例部分**（0.2）：krepi 0.4 交付执行权的机制，但策略表在 0.4 只有“全部不授予”一行（`koine@5e653aa1:plans/krepi-target-codes.md:609` 的 SL04 落点），可写文件系统在 0.6；所以 L0 首样例的程序不是“新编出的、在可写文件上的代码”，而是随启动包或测试镜像装入、由提供者给执行权的只读对象（推断，依 ADR-0020 决策 7 的“已校验只读来源由提供者给执行权”）。0.2 部分因此只交准入记录（样例产物的清单与摘要，供 krepi 镜像配方核对），不涉及授予。**设备部分**（0.4）：PF-R 在编程与证明工作区的运行作业中持 capability，PF-C 默认不持（负责人已定，krino 第 27 题，2026-12-08：文档内证明单元的 PF-C 默认不授执行权，只在 Lake 工程中授予，需要时报 `NeedsExecRight`），PF-K 不持；与 krepi SL04 在 0.8 的“原生生态消费者的复核”对接。

不做的事：执行权的机制与策略（krepi KM12、KO05、KO06、SL04）；运行时生成代码的处置表（krepi LG21，Lean 一侧的条目由本代码提供）；装载器（krepi RT17）。

**示例**

```text
设备（0.4），编程与证明工作区：
  PF-C 作业：展开 + 生成 C + clang + ld.lld → 产物 A7（无 capability）
  PF-R 作业：核对 A7 的清单摘要、未陈旧、built_on = Device → 以 capability 映射为可执行，运行
  PF-K 作业：读封存的导出，检查；不持 capability
```

- 负例一：PF-K 进程试图 `dlopen` 一个用户共享库——没有 capability，映射为可执行失败（ADR-0020 决策 7；krepi LG15 负例四同此）。
- 负例二：PF-R 收到一个清单摘要与文件不符的产物，拒绝启动（篡改负例）。
- 负例三：文档内作业（不是编程与证明工作区）请求原生运行，按 SL04 的策略“文档内作业（不授予）”被拒，结果说明原因与可用的入口。
- 负例四（0.2）：首样例程序以“工作区代码”身份放进可写区域运行——krepi 0.4 没有可写文件系统，也全部不授予，这条路径不存在；样例只能随镜像装入。

**理论基础**

- **W^X 与执行权**：任何别名下不能同时可写与可执行，页转为可执行前做指令缓存维护（krepi LG21 引 ADR-0021，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1278` 一节）。编译产物写在文件里，运行时以只读加执行映射，不需要“同时可写可执行”，所以 Lean 的原生运行与 W^X 相容；需要的只是把可写文件上的对象变为可执行的权利。
- **最小权限的分阶段授权**：编译、运行、检查各持完成本阶段所需的最小权利（`krino@cfb0019:docs/scope.md:85`–`:92`）；IR 解释器不生成代码，使 PF-C 在不带插件时可以不持 capability，这比“编译进程一律授予”更窄（研究的推荐）。

**实际应用**

- **Fuchsia** 给内存对象加执行权要出示专门的系统资源；**苹果**的 JIT 要 `MAP_JIT` 与授权（krepi LG21 已列，核对标注照该节）。
- **Android 10** 去掉应用私有目录的执行权（krepi SL04 已列）：工作区代码能否执行可以按策略收紧。
- **Lean 的 `lake check`、`lake comparator`** 用 bubblewrap 把构建与检查放进沙箱（已核实）；krino 以 krepi 的受限 worker 代替（W14）。

**接口与结果**

```rust
struct ExecNeed { process: PfC { plugins: bool } | PfR { method: RunMethod } | PfK, needs_exec_cap: bool }
enum AdmissionCheck { ManifestPresent, DigestMatches, NotStale, ProvenanceAllowed, EntryAllowed /* Y09 */ }
enum RefusalReason { NoManifest, DigestMismatch, Stale(StaleReason), ProvenanceNotAllowed, RestrictedMode(code), NoExecCapability }
```

结果：一张“Lean 的执行需求表”（上表），作为 krepi LG21 处置表中 Lean 一行与 SL04 在 0.8 复核的输入，经 Z14 提交。

**前置条件**

- 代码：Y02、Y04、Y06、Y09、Y10；J01（三类进程的分权）；E14（插件）、W05。
- 跨项目：ADR-0020 决策 7；krepi SL04（0.4 平凡版、0.6 定稿、0.8 复核，`koine@5e653aa1:plans/krepi-target-codes.md:609`）；krepi LG21（0.8，`koine@5e653aa1:plans/krepi-target-codes.md:423`）；krepi KM12、KO05（执行权机制，0.4）、KO06（授予策略与撤回，0.6）。

**工程要点**

- 准入核对在 PF-R 的驱动程序中，先于任何映射；核对结果写进运行记录。
- 负责人已定（krino 第 27 题，2026-12-08）PF-C 默认不持 capability：文档内的证明单元不授予，只在 Lake 工程（编程与证明工作区）中授予；需要执行权的作业报 `NeedsExecRight`（J01），与 krepi SL04 的策略表一致，只影响带插件或 `precompileModules` 的工程。带插件的展开作业单独申请（作业种类见 J02）；这样多数证明单元的展开作业权限更窄。
- 主机期只模拟准入核对（不声称隔离，J01）。
- 规模（研究推算）：0.2 半个任务（准入记录），0.4 一个任务（与 PF-R、J01 的接线）。

**验证方法**

- 准入的穷举：每一项核对单独失败时的拒绝原因正确。
- 负例：上述四条；PF-K 的装载负例与 S 域共用。
- 联合测试（设备上 capability 的实际授予与撤回）在 krepi，krino 交执行需求表与期望记录（Z09）。
- 等级：研究建议 A1。

**版本落点**

0.2：准入记录部分；0.4：设备部分（0.2 的部分名取“准入记录”：krepi 0.4 的 SL04 是“全部不授予”的平凡一版，首样例程序随启动包或测试镜像装入，由提供者给执行权；本代码在 0.2 只交产物清单与摘要供 krepi 的镜像配方核对）。执行需求表（哪些作业要执行权）随 E18 的需求包 v1 在 krepi 0.6 实例化之前交。

**风险**

- 若 PF-R 的解释运行被误认为不需要任何限制（因为不需要 capability），受限模式会漏过；Y09 列出这一入口。
- krepi 的策略表若把“编程与证明工作区”与“文档内作业”合并，证明区域内的程序运行就得不到授予；要在 SL04 的 0.6 定稿之前经 Z14 首批写明 krino 的需求（第 27 题：文档内 PF-C 不授、Lake 工程授予）。

## 域内依赖与建议顺序

依赖关系：

- Y01 → Y03、Y04、Y05：编译的定义先于产物的格式、清单与错误归因。
- Y02 与 Y01 共用 IR；Y02 的入口 3 依赖 Y04 的产物清单（导入 PF-C 的模块）。
- Y04 → Y06、Y10、Y11：运行记录、出处标签与准入都引用清单。
- Y06 → Y07、Y08：标签分离与画布的结果都挂在运行记录上。
- Y09 依赖 Y02（解释入口）与 Y11（执行权）；Y11 依赖 Y09（受限模式的入口核对）。
- 跨域：Y01 依赖 E15（设备）、J05、J08、G05；Y02 依赖 E10、E11；Y06 依赖 J03、J04、J07、J10、E07；Y07 与 S07、S09、S11、I03 共用反例表；Y08 依赖 kosmo 的 C13 与 IF-26；Y09 与 krepi SL05、SL17 对接；Y11 与 krepi SL04、LG21 对接；W01 复用 Y01、Y05 的阶段与归因。

建议顺序（与版本落点一致）：

1. 0.1：Y01 → Y04 → Y05 → Y06（主机）→ Y02（主机，含入口 3 原型）→ Y07 → Y03（声明）。Y01–Y03 的主机部分是 krepi LG-QB18 的输入，随 Z14 的首批在 krepi 0.2 实例化之前交。
2. 0.2：Y10、Y11 的首样例部分与 Y06 的 L0 部分，同 E02–E08 一起，样例与期望记录交 krepi 0.4（Z09）。
3. 0.3：Y02 的设备部分，随 E10、E11。
4. 0.4：Y01、Y04–Y07 的设备部分 → Y11 → Y09 → Y08；Y03 的设备部分。Y09 的入口清单与 Y11 的执行需求表宜提前随 Z14 的第二批交 krepi。
5. 1.0：Y03 冻结。

## 未纳入本域的内容

- `leanc`、运行库与 C++ 运行库在设备上的移植（E15、E03–E08），IR 解释器的符号查找（E10），插件与动态装载（E14）。
- Lake 工程的构建、依赖、锁定、脚本与缓存（W 域）；Lake 的外部 C 库（W04）复用本域的归因。
- 作业的种类、状态机、取消、预算与有界输出的上界（J 域）。
- 检查、公理分析与验收策略（S 域）；`_native` 公理只在 Y07 中作为“易混情形”引用。
- 输出、终端与画布在 kosmo 中的呈现，停止控制（I09、I10）；画布宿主与光栅化（kosmo 的 C13）。
- 远程计算：范围页写“至多是以后的选项”（`krino@cfb0019:docs/scope.md:126`–`:127`），不设代码。
- LLVM 位码后端与 JIT：发行版不开，Lean 也没有 JIT；本域只在 Y03 中声明不支持。
- 调试器与剖析器（krepi LG22）：krino 目标全集没有设代码。

## 参考文献

**Y01 生成 C 与本机编译链接**

- Lean FRO，Lean 4 源码 tag `v4.36.0`：`src/Leanc.lean`、`src/CMakeLists.txt`、`src/include/lean/lean.h`、`src/Lean/Compiler/LCNF/Passes.lean`，https://github.com/leanprover/lean4/tree/v4.36.0 （已核对，本地稀疏副本）。
- Lean FRO，`lean-4.36.0-linux_aarch64.tar.zst` 的 `include/lean/config.h` 与 `bin/`，https://github.com/leanprover/lean4/releases/tag/v4.36.0 （已核对，读解包的文件）。
- Lean FRO，Lean 参考手册 4.36.0 “Elaboration and Compilation”，https://lean-lang.org/doc/reference/4.36.0/ （已核对，本文转引）。
- Agda 团队，“Compilers”（Agda 文档），https://agda.readthedocs.io/en/stable/tools/compilers.html （已核对检索结果中的文档摘要；按“检索摘要”处理）。
- Rocq 团队，“Program extraction”（Rocq 参考手册 9.x），https://rocq-prover.org/doc/v9.3/refman/addendum/extraction.html （检索摘要）。
- F. Haftmann，“Code generation from Isabelle/HOL theories”（Isabelle2025），https://isabelle.in.tum.de/dist/Isabelle2025/doc/codegen.pdf （检索摘要）。
- R. Kumar、M. O. Myreen 等，CakeML 编译器后端的论文，https://www.cl.cam.ac.uk/~mom22/ （检索摘要）。
- AtCoder，2025-10 评测系统更新的 Lean 配置，https://img.atcoder.jp/file/language-update/2025-10/065-4-13-0_lean.toml （检索摘要）。

**Y02 IR 解释执行**

- Lean 4 源码 tag `v4.36.0`：`src/library/ir_interpreter.cpp`、`src/util/shell.cpp`（已核对，本地副本）；`src/Lean/Elab/BuiltinEvalCommand.lean`、`src/Lean/Compiler/IR.lean`、`src/Lean/Shell.lean`，https://raw.githubusercontent.com/leanprover/lean4/v4.36.0/ （已核对，2026-12-08 读取原文）。
- Lean 参考手册 4.36.0 “Elaboration and Compilation” 2.4–2.5 节（已核对）。

**Y03 产物格式与语义声明**

- Lean 4 源码 tag `v4.36.0`：`src/runtime/object.cpp`、`src/runtime/io.cpp`、`src/Lean/Compiler/LCNF/EmitC.lean`、`src/library/module.cpp`（已核对）。
- Lean 参考手册 4.36.0 “Validating a Lean Proof”（已核对，本文转引）。
- Lean 发行资产的变化（v4.0.0–v4.36.0），https://github.com/leanprover/lean4/releases （已核对）。

**Y04 产物与源码、工具链版本的绑定**

- Lean 4 源码 tag `v4.36.0`：`src/library/module.cpp:107–142、490–499`（已核对）。
- Mathlib，`Cache/README.md`，https://github.com/leanprover-community/mathlib4 （已核对，2026-12-08 的 master）。
- Lean 参考手册 4.36.0 Lake 章 “Environment Variables” 与本地产物缓存（已核对）。

**Y05 编译错误的定位**

- Lean 4 源码 tag `v4.36.0`：`src/Lean/Compiler/NameMangling.lean`、`src/Lean/Compiler/NameDemangling.lean`（已核对，本地副本）。

**Y06 运行的输入、输出与退出原因**

- Lean 4 源码 tag `v4.36.0`：`src/Lean/Compiler/LCNF/EmitC.lean:1120–1152`、`src/runtime/io.cpp:66`、`src/runtime/object.cpp:76–197`、`src/runtime/stack_overflow.cpp`、`src/runtime/exception.cpp`（已核对）。
- koine，krepi 目标域 LG 的 LG04 一节（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:334`–`:395`）。

**Y07 证明与程序的标签分离**

- Lean v4.29.0 发布说明与 lean4#12217（原生求值表示为每次计算一条公理），v4.35.0 的 lean4#14953（已核对，本文转引）。
- Mathlib 关于 `native_decide` 的说明与 `linter.style.native`（已核对，本文转引）。

**Y08 受限画布**

- koine，kosmo 目标域 C 的 C13 一节与 U 域的 U14 一节（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1150`、`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:1266`；其中 TI-Nspire Lua、PICO-8、NumWorks、matplotlib 的核对标注照该两节）。
- koine，接口登记 IF-26（`koine@5e653aa1:docs/architecture/interfaces.md:41`）。

**Y09 受限模式下禁止运行**

- koine，krepi 目标域 SL 的 SL04 与 SL17 两节（`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:347`、`:986`；其中 TI、NumWorks、HP 的考试模式先例的核对标注照该节）。
- Lean 4 源码 tag `v4.36.0`：`src/Lean/Elab/BuiltinEvalCommand.lean:23–34`（已核对）。
- J. H. Saltzer、M. D. Schroeder，“The Protection of Information in Computer Systems”，1975（完全仲裁原则；未核对）。

**Y10 主机交叉编译与设备本机编译的分工**

- Lean 4 `.github/workflows/ci.yml:418–441`（交叉构建的注释作业，已核对）。
- koine，krepi 目标全集 0.4（`koine@5e653aa1:plans/krepi-target-v0.4.md:39`、`:45`）与 0.8（`koine@5e653aa1:plans/krepi-target-v0.8.md:54`）。

**Y11 运行的执行权与产物准入**

- koine，ADR-0020 决策 7（`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`）。
- koine，krepi 目标域 LG 的 LG21 一节（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1278`；Fuchsia 与苹果 JIT 的核对标注照该节）。
- Lean 4 源码 tag `v4.36.0`：`src/library/ir_interpreter.cpp:1–28`（“without runtime code generation”，已核对）。

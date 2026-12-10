---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12, S13, S14]
---

# krino 目标域 S：封存、检查与可信基

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 S 域的代码 S01–S14，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收。负责人 2026-12-08 的决定写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；本域的主轴是第 4 题，其选项原文是：「封存 NDJSON 导出；con-ron 与官方内核都要接受，另分析公理/sorry/_native 并对照陈述；.olean 只作缓存；默认只认三条标准公理」。其余写作“研究的推荐”的只是推荐，由写明的任务、ADR 或版本实例化决定；写作“推断”的是由已核实的事实推出、未经实测的判断。代码的名称与版本落点以目标全集为准，“版本落点”一项照录并写明研究推导的不同之处。跨域的读法、记号与核对标注见共用约定 [`docs/research/krino-target-foundations.md`](../krino-target-foundations.md)。

内部引用钉提交，写作 `koine@5e653aa1:路径:行`、`krino@cfb0019:路径:行`、`krepi@77b1360:路径:行`；“krino 范围页 :n”是 `krino@cfb0019:docs/scope.md:n` 的简写。输入材料（调研报告、规划草案与事实核验）都在项目组工件目录，不入库；引用其结论只写结论并注明“调研报告”“事实核验”，事实核验中判为部分正确或错误的更正已采纳。外部资料写 URL、版本或日期，并标“已核对”（研究时读过原文、源码或数据）、“检索摘要”“部分核对”或“未核对”；研究时新核对的有四处：Lean v4.36.0 的导出读取器（经 GitHub API 按标签读取）、con-ron 的 `OVERVIEW.md` 与 `MainTheorem.lean`（`74a7683f`，2026-12-07）、v4.36.0 的 linux_aarch64 发行包的文件清单与其中几个可执行文件的 ELF 动态段字符串（已下载的发行包，只读，没有运行）。结论标“已核实”“推断”“未知”。代码块中的 Rust 形状是研究草图，只说明接口的粒度，名称都是拟定，不是设计。实现现状：krino@cfb0019 只有建仓时的文档，没有代码（krino 范围页 :5）。

## 域概览

S 域把“检查一个证明”从“前端展开完成”中分出来，落成一条可以独立复核的链：PF-C 一侧产出 Lean 官方 NDJSON 导出并封存（S01–S03）；PF-K 一侧在只读的封存字节上运行两个指定检查器（S04、S05），按固定规则合成检查结论（S06）；同一份字节再交给公理、`sorryAx` 与 `_native` 的分析器（S07）与陈述对照（S08）；验收策略把这些结果折算成验收结论（S09）；结果写进带绑定的检查记录（S10），按分开的两种结论建模（S11），连同可信基声明（S12）一起交出；输入改变时判定记录陈旧（S13）；`.olean` 自始至终只留在 PF-C（S14）。

负责人已定（krino 第 4 题，2026-12-08）：封存 Lean 官方 NDJSON 导出；con-ron 与官方内核（`leanchecker --from-export`）都接受才算；另有公理、`sorryAx`、`_native` 的分析器与陈述对照；`.olean` 只作 PF-C 一侧的缓存；默认验收策略只认三条标准公理。本域的每个代码都是这一题的展开，不重开选项比较；选项与比较见调研报告（选项 3 即本题所选）。

本域与 krino 范围页的对应：证明检查一行（:64）、检查记录一行（:65）、“检查读封存的证明对象”（:91–:92）、检查器作为受限进程（:93–:100）、结论的绑定与认证（:101–:107）、“证明通过”只在显式策略满足时出现（:108–:114）、检查器内核不是 casξ 的内核（:115–:116）、阶段合并如实记录（:117–:119）、表示不是序列化的运行时内存（:131–:135）。对应的产品能力是 CAP-21 中“证明对象检查”与“保存 checker、逻辑、公理/假设、库版本及资源结果”两句（`koine@5e653aa1:docs/product/capabilities.md:80`）。

各代码的层次与位置（位置是候选，crate 名是暂名，以 krino 交付计划的布局为准）：

| 代码 | 一侧 | 所在位置（候选） | 首个消费者或场景 |
| --- | --- | --- | --- |
| S01 | PF-C | `crates/krino-check/` 的导出编排；`leanexport` 本身属引擎（E 域） | 0.1 主机检查台的“检查”命令（I01） |
| S02 | PF-C | 同上，另含陈述侧的生成 | 陈述对照（S08） |
| S03 | PF-C 交 PF-K 的边界 | `crates/krino-check/` 的封存模块 | PF-K 的入口核对；0.4 起文档附件 |
| S04 | PF-K | `crates/krino-check/` 的检查器驱动；二进制来自 E13 或发行包 | 0.1 主机；0.4 的检查 worker |
| S05 | PF-K | 同上 | 同上 |
| S06 | PF-K | 同上的合成模块；钉住表在 krino 仓库 | 检查结论（S11） |
| S07 | PF-K | `crates/krino-check/` 的分析器（Rust） | 验收策略（S09）与记录（S10） |
| S08 | PF-K | 同上的对照模块 | 同上 |
| S09 | PF-K 与配置 | 策略定义在 krino 仓库（随只读映像交付） | I02 的显示规则 |
| S10 | PF-K 产出，文档服务核对 | `crates/krino-record/`（暂名） | G03 的文档值、kosmo 编程与证明版的 U08 |
| S11 | 横跨 | 同上 | I03 的状态词汇 |
| S12 | 文档与记录 | `docs/` 的声明页与记录中的可信基栏 | 标签说明（Z06）、记录面板（I07） |
| S13 | 记录与文档 | `crates/krino-record/` | G11 |
| S14 | PF-C | 构建缓存的键与目录约定 | E09、W10 |

版本上，本域的大部分在 0.1（主机检查台）交出第一版；0.3 让导出与两个检查器在设备上运行；0.4 把它们接到 krepi 的三类 worker 与文档服务；1.0 冻结组合规则、验收策略、记录格式、状态模型与可信基声明（照代码目录的落点）。

## 域内共同约定

- **用语。** “导出”指 Lean 官方 NDJSON 导出格式的文件（v4.36.0 为格式 3.1.0）；“证明侧导出”是目标定理连同证明的依赖闭包，“陈述侧导出”是证明被换成 `sorry` 之后同一组目标的依赖闭包（S02）；“封存件”是 PF-C 交给 PF-K 的那几份字节加清单（S03）；“目标定理”是一次检查请求要检查的定理名的集合；“检查结论”是检查器对封存件接受与否，“验收结论”是按某条验收策略能否算通过（S11）。这些是本文的用语，不是已定的词汇；面向使用者的措辞归 I02、I03。
- **PF-K 只读字节。** PF-K 的输入只有封存件的字节、钉住的检查器二进制与验收策略；它不装载 `.olean`，不装载用户的原生插件、构建脚本或可执行文件，不持可执行内存的权利：krino 范围页 :96–:98「The checking process never directly loads user-supplied native plugins, build scripts or arbitrary executables, and it never holds the right to make memory executable.」；`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`「产生检查结论的 PF-K 不持有该 capability。」。PF-K 的权限与端点本身归 J01、J09，本域只规定它读什么、算什么。
- **不信 PF-C 的自述。** PF-C 运行用户与依赖的元程序，能用 `debug.skipKernelTC` 或 `addDeclWithoutChecking` 不经内核加声明（调研报告，已核对 v4.36.0 源码）；所以 PF-C 交来的任何“已检查”“公理清单”“命题文本”都只是待核对的声明。`#print axioms` 对导入的声明读 `.olean` 里预先算好的清单，不能作验收证据（事实核验，已核实）。
- **两个检查器都不读导出的版本头。** v4.36.0 的读取器把首行读掉而不看内容：`LeanExport/Parse.lean:511–512`「def parseMdata : M Unit := do / let _line ← (← get).stream.getLine」（https://github.com/leanprover/lean4/blob/v4.36.0/src/LeanExport/Parse.lean ，2026-12-08 经 GitHub API 按标签读取，已核对）；con-ron 的说明写 `meta` 头的值“which con-leche skips”，con-ron 同样跳过（con-ron `OVERVIEW.md` §6.2，`74a7683f`，已核对）。所以“不认识的格式版本拒绝”只能由 krino 自己在检查器之前做（S01）。【已核实】
- **主机不声称隔离。** 0.1 的主机检查台在同一用户的普通进程里依次运行 PF-C、PF-K 的步骤，只模拟次序与状态（J01）；记录写明“主机、未隔离”，不写成设备上的检查（S10、S12）。主机上的检查只是开发与参考：krino 范围页 :125–:127「A build assisted by a host computer may be used during development, and remote computation is at most a later option; neither replaces the local chain.」。
- **失败的方向。** 本域的每个判定在不确定时取不通过：不认识的格式、版本头缺失、摘要不符、检查器出错或被杀、分析器遇到悬空引用、陈述侧展开失败，都不产生“接受”或“满足”。安全的方向是多报不通过，代价是可用性，由 Z03 的负例与 Z01 的测量控制。
- **版本钉住。** 每个 krino 版本锁一个 Lean 稳定版（W11 定政策），本域随之钉住：导出格式版本、导出器版本、两个检查器的提交与二进制摘要、标准公理的类型摘要。研究以 v4.36.0（2026-11-16 发布）为例写各节的数字，krino 0.1 实际锁哪一版由 W11 定。
- **外部检查器的事实只到 2026-12-08。** con-ron 2026-09-13 建仓，代码由 AI 编写（事实核验，已核实）；nanoda 与 lean4lean 2026-11-30 起在 master 上暂停随包附带（事实核验，已核实）；内核逻辑翻新（lean4#14977）仍在进行，下一个正式版的导出格式将是 3.2.0（事实核验，已核实；“下一个正式版”是推断）。各节凡涉及上游行为的，都按钉住的版本读。

## 子功能

### S01 NDJSON 导出与版本头

**功能描述**

在 PF-C 一侧运行 Lean 工具链自带的导出器 `leanexport`，把目标定理及其依赖闭包写成一份 NDJSON 导出，并读写它的首行版本头。导出器是 Lean 程序，它要导入并映射 `.olean`，所以只能在 PF-C（或专门的导出步骤，仍属 PF-C 的权限）运行，PF-K 只读它的输出（调研报告，已核实其代码，放置是推断）。

本代码做五件事：

1. **调用。** 以钉住工具链中的 `leanexport`，按 `leanexport <模块…> -- <常量…>` 的形式导出，模块是证明单元（主机期为文件）编译出的模块，常量是目标定理（S02 定目标的取法）。v4.36.0 的入口照此解析：`src/LeanExport.lean:14`「let (imports, constants) := args.span (· != "--")」，随后 `importModules imports {}` 与 `dumpEnv`（调研报告-scratch 中按标签读取的副本，已核对）。
2. **默认选项。** 不导出 `unsafe` 声明与 `mdata`：`LeanExport/Basic.lean:58–59` 两个开关默认为 `false`，只有命令行写 `--export-mdata`、`--export-unsafe` 才打开（`:89–90`；`:255` 在不导出 `unsafe` 时跳过这类常量）（v4.36.0，已核对）。krino 不传这两个选项；有人在配置中打开它们时，S01 拒绝产出封存件。
3. **版本头的读出与核对。** 首行是 `meta` 对象：导出器名与版本、Lean 版本与 githash、格式版本（`LeanExport/Basic.lean:433–450`；v4.36.0 写 `"lean4export"`、`"3.1.0"`、`"3.1.0"`，已核对）。S01 读出首行，按钉住表核对：导出器名、导出器版本、格式版本都在接受表中，Lean 版本与 githash 等于钉住工具链的值。任一项不符或首行不是 `meta`，即判“导出不可检查”，不进入 PF-K。
4. **结果的形态。** 产出导出文件的路径、字节数、行数、SHA-256（交 S03 封存）与解析出的版本头，作为类型化结果交给作业层（J02）。
5. **预算与失败。** 导出继承 PF-C 作业的时间、内存与输出预算（J05）；导出器非零退出、被杀、输出被截断或超出字节上限，都判导出失败，不产生部分封存件。

明确不做：不实现自己的导出器（导出器是引擎的一部分，归 E 域；E13 只管检查器的设备构建，`leanexport` 的设备运行随 E11 的前端）；不解析导出的正文（那是两个检查器与 S07、S08 的事）；不在 PF-K 中运行导出器。

与相邻代码的分工：S02 决定导出哪些常量、怎样另导一份陈述侧；S03 把字节封存；S14 管导出器读的 `.olean` 缓存；E19 演练导出格式升级（3.1.0 到 3.2.0）。

**示例**

```text
单元 u7（文件 Basic.lean，模块 Demo.Basic），目标定理 Demo.add_comm'：
  leanexport Demo.Basic -- Demo.add_comm'
  → 导出 2 个文件之一：proof.ndjson，首行 {"meta":{"exporter":{"name":"lean4export","version":"3.1.0"},
     "lean":{"version":"4.36.0","githash":"<钉住值>"},"format":{"version":"3.1.0"}}}
  → 核对通过，交 S03

负例 1：导出由另一版工具链产生，githash 与钉住值不同
  → 导出不可检查（工具链不符），不运行任何检查器
负例 2：首行的格式版本是 3.2.0，而本版只接受 3.1.0
  → 导出不可检查（格式版本不认识）；两个检查器都不读首行，若放行它们会按 3.1.0 的读法读新格式
负例 3：配置里被加上 --export-unsafe
  → 拒绝产出封存件（选项不合规）
负例 4：导出器被 OOM 杀死，文件只写了一半
  → 导出失败；半个文件不封存
```

（示例中的模块名与命令行是示意；首行字段的名字与 v4.36.0 源码一致，githash 未写出。）

**理论基础**

- **版本化的数据格式。** 证明对象跨进程、跨时间保存，必须带“这是什么格式、由什么产生”的自述，读者按自述决定能否读。krino 范围页 :132–:134「Proof objects and results are versioned: caches or attachments tagged with the proof system and input versions, never serialized runtime memory or shared pointers.」。NDJSON 导出带格式版本与工具链版本，满足这条；`.olean` 是运行时对象图的转储，不满足（S14）。
- **按白名单接受版本（fail closed）。** 读者遇到不认识的版本时有两种做法：容忍（只读认识的字段）或拒绝。对证明检查，容忍意味着“新格式里新增的、影响语义的字段被静默忽略”。3.2.0 新增的正是归纳类型的特性标志（lean4#16595，事实核验），属影响语义的字段。所以 krino 对导出格式按精确版本的白名单接受，不按“主版本相同即兼容”。【推断，依据已核实】
- **导出与检查分属两个权限域。** 导出要导入 `.olean`、执行 Lean 的环境装载，是在不可信输入上运行的代码；检查只读字节。这与 comparator 的做法一致：它在沙箱里构建并导出，判定一侧不装载 `.olean`（调研报告，已核对 comparator README）。
- **复杂度。** 导出是对依赖图的一次遍历，输出大小与闭包中表达式节点数成正比；格式按整数编号共享名字、层级与表达式（`format_ndjson.md` 第 2 段，调研报告，已核对），所以大小大致线性于闭包的去重规模。

**实际应用**

- **Lean 4 工具链**：v4.35.0（2026-10-12）起随包附带 `leanexport` 与 `leanchecker --from-export`（事实核验，已核实）。v4.36.0 的 linux_aarch64 发行包中有 `bin/leanexport`（699,760 字节）与 `src/lean/LeanExport/`（v4.36.0 linux_aarch64 发行包的文件清单，已核对）。
- **lean4export（独立仓库）**：2026-01-02 起改用 NDJSON，2026-01-16 加格式版本元数据，规范文件标题“Lean 4 export format: version 3.1.0”；2026-11-30 写入弃用说明，以工具链自带的为准（调研报告，已核对）。
- **`lake comparator` 与 `lake check`**：在沙箱里构建并导出，再把导出交给内核与外部检查器；`--solution-from-export` 一类选项允许“Using export files built in virtual machines for extra isolation”（lean4#15157，调研报告，已核对）。krino 的 S01 对应其中“导出”这一步，以 krepi 的受限 worker 代替 bubblewrap（W14）。
- **Lean Kernel Arena**：每个测试记 `sha256`、`lean4export_version`、`lean_version`、`lean_githash`（`results.json` 的 tests 字段，调研报告，已核对），与 S01 读出的字段相同，可作记录格式的参照。
- **Mathlib CI**：每天用 nanoda 检查整个 Mathlib 的导出（`daily.yml:378–416`，调研报告，已核对），说明“先导出、再由外部检查器读”是上游日常在用的流水线。
- **Coq/Rocq 的 `coqchk`、HOL Light 的证明记录、Metamath 的 `.mm` 文件**：都是“检查器读一种与前端内存表示无关的文本或文件格式”的先例（检索摘要）。Metamath 的格式本身就是规范，最接近“格式即证明对象”的做法；Lean 的 NDJSON 导出有规范文件但不是语言规范的一部分。

**接口与结果**

```rust
// 研究草图：只说明粒度
struct ExportMeta {
    exporter_name: String,      // "lean4export"
    exporter_version: String,   // "3.1.0"
    lean_version: String,       // "4.36.0"
    lean_githash: String,
    format_version: String,     // "3.1.0"
}
struct ExportArtifact {
    path: PathBuf, bytes: u64, lines: u64, sha256: [u8; 32],
    meta: ExportMeta,
    roots: Vec<LeanName>,       // 传给 `--` 之后的常量
    side: ExportSide,           // Proof | Statement（S02）
}
enum ExportError {
    MetaMissing,                       // 首行不是 meta
    FormatNotAccepted { got: String }, // 不在钉住表
    ToolchainMismatch { field: &'static str, expected: String, got: String },
    OptionNotAllowed(String),          // --export-unsafe、--export-mdata
    ExporterFailed { exit: ExitStatus, stderr_tail: BoundedText },
    BudgetExceeded(BudgetKind),        // 时间、内存、输出字节
}
```

版本头的接受表是钉住数据，随 krino 版本发布：

| Lean 版本 | 导出器名 | 导出器版本 | 格式版本 | 来源 |
| --- | --- | --- | --- | --- |
| 4.36.0 | `lean4export` | 3.1.0 | 3.1.0 | `LeanExport/Basic.lean:433–450`（v4.36.0，已核对） |
| master（2026-12-08） | `lean4export` | 3.2.0 | 3.2.0 | `LeanExport/Basic.lean:401–404`（master，事实核验，已核对）；不进 krino 的接受表，直到某个钉住版本采用它 |

结果语义：`ExportArtifact` 只说明“PF-C 产出了一份版本头合规的导出”，不说明导出内容与源码一致（那由 S08 降险）。`ExportError` 是作业的类型化错误，在 S11 的模型里归“出错”，不是“拒绝”。

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：封存的是 Lean 官方 NDJSON 导出。
- 工具链：Lean ≥4.35.0 才有随包的 `leanexport`（事实核验）；钉住哪一版由 W11 定。
- 依赖的代码：S02（导出哪些常量）、S14（导出器读的 `.olean` 缓存）、J02、J05（作业与预算）、E11（设备上的前端，`leanexport` 随其构建与运行）。
- 跨项目：krepi LG15 把 PF-K 写成读封存的 `.olean`（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`），与本题不一致，改写请求在 S14 与 Z14；PF-C 的 worker 本身由 krepi 交付（krino 范围页 :41–:46）。

**工程要点**

- **位置。** `crates/krino-check/` 的 `export` 模块（暂名）：命令行的拼装、环境变量的清理（只传 `LEAN_PATH` 与预算相关的变量）、首行的有界读取（建议首行上限 4 KiB，超出即 `MetaMissing`）、流式计算 SHA-256。
- **实现顺序。** 主机先用发行包中的 `leanexport`；接受表与 githash 从钉住数据读，不从运行环境推断；随后加预算与截断检测。
- **陷阱一：两个检查器都不核对版本头**（已核实，见共同约定），版本头的核对是 krino 自己的可信代码，属逻辑可信基中的“驱动”部分（S12）。
- **陷阱二：githash。** `CHECK_OLEAN_VERSION` 在 CMake 中默认关闭（`src/CMakeLists.txt:111`），但官方发行包是发布构建、打开它，装载时比对 githash（`.github/workflows/build-template.yml:122–126`，事实核验的更正）；负责人已定（krino 第 21 题，2026-12-08）端口保留上游 githash，发布构建照官方打开检查（E01）。所以 githash 挡得住“别的 Lean 版本”，挡不住“同版本的官方发行与 krino 端口”——两者的 githash 相同。S01 核对版本头中的 githash 等于钉住值，S14 再按 githash 与端口的构件清单摘要给缓存加键，记录另写导出器的二进制摘要（S03），三处一起挡住“混版本”与“混构建”。
- **陷阱三：私有名字。** 模块文件中的私有定理名带 `_private.<模块>.0.` 前缀（krepi 实测，`krepi@77b1360:docs/formal-verification.md:2056–2062`），目标名要取 PF-C 报告的完整名，不按源码文字拼。
- **规模。** 核心库 `init` 的完整导出 331.7 MiB，Mathlib 5.89 GiB（Lean 4.36.0 导出，调研报告，已核对；Arena 的 size_str 写 MB，实为二进制单位，事实核验）；单个用户定理的闭包大小未知，由 Z01 在主机与 Pi 5 上测（规划草案的探针）。研究的判断：只依赖核心库的定理，闭包远小于完整的 `init`，但 `Nat`、`List` 一类基础引理会把相当一部分核心库带进来。
- **设备。** 0.3 在设备上运行 `leanexport`，它与前端同属 Lean 程序，依赖 E11 的端口；0.4 放进 PF-C 的编译 worker，按 J05 继承预算。

**验证方法**

- **独立答案来源。** 版本头字段以钉住 Lean 版本的源码（`LeanExport/Basic.lean` 的 `exportMetadata`）为准；接受表的每一行写出处。
- **金样。** 对冻结样例（Z03、W13）导出，保存首行与 SHA-256；同一工具链重跑应得同样的首行（正文是否逐字节相同由 S03 测）。
- **负例。** 首行缺失、首行不是 JSON、格式版本 3.2.0、githash 不符、导出器名不符、带 `--export-unsafe`、导出器被杀与半个文件，各至少一个，期望全部“导出不可检查”或“导出失败”，没有一个进入 PF-K。
- **模糊测试。** 对首行解析器做模糊测试（任意字节、超长行、深嵌套 JSON），性质是“只在字段完全匹配接受表时返回成功”且不崩溃。
- **升级演练。** E19 用 master 的 3.2.0 导出演练：期望 S01 拒绝，直到接受表随新钉住版本更新。
- **验证等级**按 Z04 的分级定；研究的推荐是本代码作为可信驱动的一部分，单元测试与负例全覆盖。

**版本落点**

0.1：主机部分；0.3：设备部分；0.4：编译 worker 部分（照代码目录）。研究推导相同：主机上现在就能做（Lean ≥4.35.0），设备上随 E11 的前端，在 PF-C 的 worker 中随 krepi 0.8 的三类 worker（krepi LG15 在 0.8，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:996`）。

**风险**

- **格式随上游变。** 3.1.0 到 3.2.0 已在 master 上发生；每次跟版都要同时更新接受表、检查器组合（S06）与分析器的读取（S07）。缓解：E19 的按月演练与 W11 的版本政策。
- **导出器本身的缺陷。** 导出器若漏导或错导某个常量，检查器检查的是错的东西；两个检查器都接受也不能说明源码中的定理成立。缓解：S08 的陈述对照与 S10 中检查器渲染的命题文本；S12 把导出器列在“降险而非可信”的位置。
- **闭包规模。** 依赖大型库时导出可能达到 GB 级（Mathlib 整库 5.89 GiB），超出设备的存储与时间预算。缓解：只导目标闭包（S02），门不依赖整库 Mathlib（负责人已定，krino 第 8 题，2026-12-08），以 Z01 的测量定上限。

### S02 依赖闭包与陈述侧导出

**功能描述**

决定一次检查导出什么，并在证明侧之外另产一份陈述侧导出，供 S08 比较。

1. **目标的取法。** 研究的推荐：一次检查请求的目标定理默认是被检查单元中用户写出的全部 `theorem`（不含编译器生成的辅助声明，如 `._proof_1`、`._auxLemma`，它们会作为依赖进入闭包），名字由 PF-C 展开后报告；请求也可以显式缩小到某几个定理。目标集合写进记录（S10），空集合是错误。`def`、`instance`、`axiom` 不是目标：要“检查”一个定义没有意义，定义空位一类的作业另行审核（I11）。
2. **证明侧闭包。** 以目标为根调用导出器，导出“目标及其依赖”：`LeanExport/Basic.lean` 的 `dumpEnv` 文档写“Each constant is dumped with its dependencies, so the export is closed under them either way.”（v4.36.0，已核对）。闭包随目标而定，远小于整个环境；整个模块或整个库的导出只用于 Z 域的测量与 Kernel Arena 式的回归。
3. **陈述侧。** 对同一组目标，另产一份“证明被换成 `sorry`”的导出。研究给出三种生成办法；推荐默认取 (a) 源码改写加单独的 PF-C 作业，负责人已接受（krino 第 29 题，2026-12-08，写进立项 ADR 的默认表，可逐条否决）：
   - **(a) 源码改写（研究的推荐）。** PF-C 展开后报告每个目标定理证明体的 UTF-8 字节区间；krino 的可信代码把源码中这些区间换成 `sorry`，核对改写后的源码与原源码只在这些区间不同；改写后的源码在一个单独的 PF-C 作业中展开、导出。改写的正确性可以机械核对，展开与导出仍在不可信的 PF-C。
   - **(b) 模块系统的导出视图。** 对以 `module` 开头的文件，前端把定理在导出视图里登记为公理（调研报告，已核对 `AddDecl.lean:123–126`）；以 `OLeanLevel.exported` 级别导入再导出，得到的定理都是公理，即天然的陈述侧。v4.36.0 的 `leanexport` 入口没有级别选项（`importModules imports {}`，默认 `private`），要 krino 另写一个调用 `importModules (level := .exported)` 与 `dumpEnv` 的小程序（`Environment.lean` 中 `importModules` 有 `level` 参数，已核对 v4.36.0 源码；小程序可行是推断）。只适用于模块文件。
   - **(c) 单独的陈述单元。** 陈述由另一方写在单独的单元（学习活动中教师给的题面，或用户先写陈述、后写证明），相当于 comparator 的挑战文件。适合学习活动与考试（I11），不适合一般的自由证明。
4. **结果。** 两份 `ExportArtifact`（`side` 分别为 `Proof` 与 `Statement`），连同目标名单与改写区间清单，交 S03 一并封存。

明确不做：不判断陈述是否“写对了”——陈述侧挡得住“证明侧换了命题”，挡不住“命题本身写错”（S08）；不导出整个依赖库给 PF-K 作环境（闭包已经自足）。

**示例**

```text
单元 u7 中有 theorem Demo.t1 : 2 + 2 = 4 := by decide
                theorem Demo.t2 : ∀ n : Nat, n + 0 = n := fun n => rfl
  目标 = {Demo.t1, Demo.t2}；证明侧导出 = 两者及其依赖（Nat、HAdd、OfNat …）
  陈述侧（做法 a）：两段证明体换成 sorry，单独展开、导出
  → 两份导出中 Demo.t1、Demo.t2 的类型与它们引用的定义逐个相同，S08 通过

负例 1：证明体里的元程序把 Demo.t1 的声明换成 2 + 2 = 5 的“版本”（例如另加同名常量的手段）
  → 两份导出中 Demo.t1 的类型不同，S08 不通过（不论检查器是否接受）
负例 2：目标集合为空（单元只有 def）
  → 检查请求出错（没有目标），不封存
负例 3：做法 (a) 的改写结果与原源码在报告区间之外还有差异
  → 改写不合规，陈述侧不产出，记录“陈述对照未执行”，验收不满足
```

**理论基础**

- **依赖闭包。** 声明的依赖是其类型与值中出现的常量，归纳类型另连构造子与递归子；闭包是这一关系的最小不动点。导出闭包后，检查器在空环境中按依赖次序重放即可，不需要别的环境（`leanchecker --from-export` 就从 `mkEmptyEnvironment` 开始，S05）。
- **挑战与解答。** comparator 的判定模型：可信一方写挑战（陈述加 `sorry`），不可信一方写解答，判定解答中同名定理的类型与挑战一致、且类型用到的定义一致（调研报告，已核对 comparator README 的 Internals 第 4 步）。krino 没有第三方挑战时，陈述侧由同一用户的源码生成；它挡的是“证明过程改变了陈述”这一类攻击或缺陷，不提供第三方意义上的保证。
- **定理对内核不透明。** lean4#14896（2026-11-23 合并，只在 master）让定理体对内核不透明，此后一个定理的类型不再可能因其他定理的证明体而改变（调研报告，已核对）。在 v4.36.0 上定理体在内核中仍可展开，但定理的类型在展开证明之前确定，所以“陈述侧换成 `sorry` 不改变类型”在正常展开下成立；若某个定理的类型依赖证明体的展开结果，陈述侧展开会失败或得到不同的类型，S08 判不通过，方向是安全的。【推断】

**实际应用**

- **lake comparator**：配置有 `challenge_module`、`solution_module`、`theorem_names`、`definition_names`、`permitted_axioms`（comparator README，调研报告，已核对）；挑战文件是陈述加 `sorry`。
- **con-leche 与 con-ron 的 `--compare`**：不显式列定理名，“every axiom and every definition or theorem with a `:= sorry` body are holes”，解答中要有同名同类型的常量，且类型读到的一切在两边是同一常量（con-leche README；con-ron `OVERVIEW.md` §2.1，已核对）。这一规则与做法 (a)、(b) 产出的陈述侧正好对上：(a) 中被换成 `sorry` 的定理是洞，(b) 中被登记为公理的定理也是洞。
- **SafeVerify**：比较目标与提交两个 `.olean`（调研报告，已核对 README）；它的“目标文件”就是陈述侧，但读 `.olean`，与第 4 题不合。
- **竞赛评测（AIMO、miniF2F、PutnamBench 的部分提交）**：题面由出题方给出，是做法 (c)（调研报告，已核对 comparator README 与 SafeVerify README）。
- **Isabelle 的 `sorry` 与 Coq/Rocq 的 `Admitted`**：都允许“只写陈述、证明留空”的单元，检查时作为未完成项报告（未核对细节）。

**接口与结果**

```rust
struct CheckRequest {
    unit: UnitId, source_version: Version,
    targets: TargetSel,                     // AllTheorems | Named(Vec<LeanName>)
    statement_side: StatementMethod,        // RewriteToSorry | ExportedView | SeparateUnit(UnitId)
}
struct ClosureExports {
    targets: Vec<LeanName>,                 // PF-C 报告的完整名
    proof: ExportArtifact,
    statement: Result<ExportArtifact, StatementError>,
    rewrite: Option<RewriteReport>,         // 做法 (a)：区间清单与改写核对结果
}
enum StatementError {
    NoTargets,
    RewriteOutsideRanges { first_diff_byte: u64 },
    StatementElabFailed { diagnostics: Vec<DiagnosticRef> }, // 引 G05
    NotAModule,                             // 做法 (b) 用于非模块文件
}
```

`statement` 为错误时，证明侧照样封存并检查，S08 的结论为“未执行”，验收策略据此不满足（S09）。

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：另有陈述对照。
- S01（导出与版本头）；G05、G06（诊断与源版本，用于报告证明体区间与陈述侧的展开错误）；J02（陈述侧是一个单独的作业还是检查作业的一步，作业模型在 J02）。
- 做法 (b) 依赖 krino 自写的导出小程序，它属引擎一侧的 Lean 代码，归 E01 的补丁与工具登记。
- 做法 (c) 依赖文档中“陈述单元”的表示（G01、G03）与学习活动的界面（I11）。

**工程要点**

- **做法 (a) 的可信部分很小。** 改写核对只是“两段字节序列在给定区间之外相同、区间内换成固定的 `sorry`”，几十行 Rust；区间由不可信的 PF-C 报告，报告错了只会导致陈述侧展开失败或类型不同，S08 判不通过。
- **区间的来源。** 取 PF-C 展开时语法树中每个 `theorem` 声明的值部分（`:=` 之后或 `by` 块）的范围，经 G07 换算为 UTF-8 字节区间；`where` 子句、`termination_by` 与 `decreasing_by` 属证明体的一部分，一并换掉还是保留，由主机实验定。
- **两次展开的成本。** 陈述侧要再展开一次源码（不跑证明），时间通常远小于证明侧；但导入的依赖要再装载一次。研究的推荐：陈述侧与证明侧在同一 PF-C 作业的两个阶段串行完成，共用 `.olean` 缓存（S14）。
- **目标数上限。** 一个单元的定理数可以很大；目标名单与区间清单要有上限与截断标示（J07），超出时要求用户缩小目标。
- **规模。** 研究的估计：做法 (a) 的改写与核对约数百行，陈述侧作业的编排约数百行，主机测试与负例另计。

**验证方法**

- **独立答案来源。** 闭包是否完整：把证明侧导出交 `leanchecker --from-export`，从空环境重放成功即说明闭包自足（悬空引用会使重放失败）；陈述侧同样。
- **金样。** 冻结样例中每个定理的目标名单、两份导出的 SHA-256（若导出确定，见 S03）与 S08 的期望结论。
- **负例。** 空目标；改写越界；陈述依赖证明体；证明侧用 `addDeclWithoutChecking` 注入同名常量；证明侧在依赖中替换陈述用到的定义；非模块文件用做法 (b)。期望全部不满足或出错，没有“满足”。
- **性质测试。** 对任意源码与任意区间集合，改写核对接受当且仅当区间外字节相同、区间内恰为 `sorry`。
- **对照测试。** 同一组样例，krino 的陈述对照（S08）与 con-ron `--compare` 的结论一致（S08 的对照方法）。

**版本落点**

0.1、0.4（照代码目录）。0.1 做主机上的闭包导出与陈述侧（研究推荐做法 (a)）；0.4 在设备的 PF-C worker 中运行，并接上文档中的陈述单元（做法 (c) 的文档表示随 G01、G03 在 0.4）。研究推导相同。

**风险**

- **陈述侧生成办法按推荐默认取 (a)**（负责人已接受，krino 第 29 题）；以后若否决这一条，三种做法的适用面与工作量不同，会影响 0.1 的规模。
- **两次展开的不一致。** 同一源码两次展开得到不同的陈述（例如依赖了随机数或时间的元程序）会让 S08 误判不通过。方向安全，但影响可用性；缓解：记录两次展开的诊断，供用户排查。
- **陈述侧并不比证明侧更可信。** 两份导出都由 PF-C 产生，依赖中的恶意元程序可以同时影响两边（例如改写一个记号的含义）。这一残余风险写进可信基声明（S12），以检查器渲染的命题文本（S08）交用户审阅。

### S03 封存与摘要

**功能描述**

把 PF-C 交给 PF-K 的那几份字节固定下来，记 SHA-256，并给它们一份清单，使 PF-K 读到的恰是被封存的字节，记录与文档也能事后指出“检查的是哪一份”。

1. **封存对象。** 封存的是交接的那份字节本身，不是“同一输入重新导出应得的字节”：证明侧导出、陈述侧导出（若有）与一份清单。清单写：两份导出的 SHA-256 与字节数、S01 读出的版本头、目标名单、改写区间清单（S02 做法 (a)）、源码摘要、依赖锁定摘要（`lake-manifest.json` 的 SHA-256，W03）、工具链版本与 githash、工具链的构件清单摘要（原生端口时；端口保留上游 githash，第 21 题，所以要靠它区分构建）、导出器二进制摘要、产出它的 PF-C 作业标识。清单本身取 SHA-256（规范化之后，见 S10 的规范化约定），称封存摘要。
2. **PF-K 入口的核对。** PF-K 开始任何检查之前，流式重算每份导出的 SHA-256，与清单比对；不符即“封存件损坏”，不运行检查器。在主机上还要在两个检查器运行之后再核一次（防止运行期间文件被换，见工程要点）。
3. **确定性的测量。** 同一输入导出两次是否逐字节相同未知（调研报告，未知）。本代码负责测量并写明结论：若确定，记录可以只存摘要、需要时重新导出复核；若不确定，摘要只能指“交接的那份字节”，封存件必须保存下来才可重验。研究的推荐是不论测量结果如何，都按“不确定”设计（保存交接字节），确定性只作为附加的复核手段（调研报告的推断）。
4. **作为附件保存。** 0.1 在主机上把封存件存进工作区的私有目录，按封存摘要命名；0.4 起作为带版本的附件随文档保存，由 krepi 的文档服务管理其生命周期：krino 范围页 :132–:133「caches or attachments tagged with the proof system and input versions」。

明确不做：不签名（来源认证由 J09 的认证端点与文档服务核对，krino 范围页 :101–:107）；不压缩摘要所指的字节（存储时可以压缩，但摘要按未压缩的字节算，压缩方式写进清单）；不决定封存件保留多久（文档服务与存储预算定，Z02）。

**示例**

```text
PF-C 作业 J42 产出 proof.ndjson（18.2 MB）、statement.ndjson（17.9 MB）
  清单：proof sha256=a1…，statement sha256=b2…，meta={lean 4.36.0, format 3.1.0}，
        targets=[Demo.t1, Demo.t2]，source=c3…，lock=d4…，toolchain githash=e5…
  封存摘要 = SHA-256(规范化清单) = f6…
PF-K 作业 K42：读 proof.ndjson，重算 sha256=a1… → 一致，开始检查

负例 1：proof.ndjson 被改了一个字节
  → 重算摘要不符，“封存件损坏”，不运行任何检查器（这是 krepi LG15 负例一在导出上的对应）
负例 2：主机上检查期间另一进程替换了文件
  → 检查后的复核摘要不符，本次检查结论作废，记“封存件在检查期间被改动”
负例 3：同一源码重新导出，摘要与上次不同
  → 不是错误；记录仍指向被封存的那份字节；确定性测量把它记为“导出不确定”的证据
```

**理论基础**

- **以内容寻址固定对象。** 用抗碰撞散列的摘要指称字节序列，摘要相同即视为同一对象；绑定只需传摘要，验证只需重算。SHA-256 的抗第二原像强度足以防止换出“摘要相同而内容不同”的导出（标准结论，未核对具体文献）。
- **封存与不可变交付。** 摘要能发现篡改，不能阻止“检查期间被换”的竞态（TOCTOU）。设备上由 krepi 的不可变交付消除：KM14「共享缓冲的不可变交付与封存」在 0.2 给出不可变交付的语义结论（`koine@5e653aa1:plans/krepi-target-codes.md:561`）。con-ron 的正确性定理也以此为前提：文件操作的回答来自“one snapshot”，“The files' contents are not trusted”（con-ron `OVERVIEW.md` §8.2，已核对）。
- **摘要指“交接的字节”而不是“应得的字节”。** 若导出不确定，“重新导出应得的字节”没有唯一值；把摘要绑在交接的字节上，检查结论的含义（这份字节被两个检查器接受）不依赖导出的确定性。
- **可复核性。** 封存件保存下来，第三方可以用别的检查器在同一字节上重验（例如把它交给 Kernel Arena 式的其他检查器），这是检查记录可审计的前提。

**实际应用**

- **Lean Kernel Arena**：每个测试导出按 `sha256` 登记（调研报告，已核对），各检查器读同一份字节。
- **`lake comparator` 的 `--solution-from-export`、`--challenge-from-export`**：把构建、导出与判定分开，判定只读导出文件（lean4#15157，调研报告，已核对）。krino 的封存件对应这两个文件，外加清单。
- **Mathlib 的缓存**：`.olean` 缓存按输入散列寻址（`lake exe cache`，检索摘要）；它是构建缓存，不是证明对象（S14）。
- **可复现构建（Reproducible Builds）**：确定性输出是复核的手段，但多数发布流程仍以“发布时的那份字节”的摘要为准（检索摘要）。S03 的取向相同。
- **krepi 自己的证明门**：收据写入 `leanchecker` 的版本（`koine@5e653aa1:plans/krepi.md:264`），没有封存导出；它读 `.olean`，与 krino 的规定不同（S14）。

**接口与结果**

```rust
struct SealManifest {
    schema: &'static str,                    // "krino.seal/0"
    proof: Sealed, statement: Option<Sealed>,
    meta: ExportMeta, targets: Vec<LeanName>,
    rewrite: Option<RewriteReport>,
    source_digest: Digest, deps_lock_digest: Digest,
    toolchain: Toolchain { version: String, githash: String, manifest: Option<Digest> }, // 端口的构件清单摘要
    exporter_sha256: Digest, pfc_job: JobId,
    storage: Storage { compression: Option<String> },
}
struct Sealed { sha256: Digest, bytes: u64, lines: u64 }
struct Seal { manifest: SealManifest, seal_digest: Digest }   // 规范化清单的 SHA-256

enum OpenError {
    DigestMismatch { which: Side, expected: Digest, got: Digest },
    Missing(Side), NotRegularFile(Side),     // con-ron 要求普通文件，FIFO 即退出码 3
    ChangedDuringCheck(Side),                // 主机上的复核
}
fn open_for_check(seal: &Seal) -> Result<OpenedSeal, OpenError>;
```

`OpenError` 在 S11 中归“出错（封存件不可用）”，不是“拒绝”：封存件损坏说明交接出了问题，不说明证明错。

**前置条件**

- S01、S02 的产物；S10 的规范化约定（清单的摘要与记录用同一种规范化）。
- 0.4 的附件依赖 krepi 文档服务（krino 范围页 :41–:44）与 AP11 的文档级调用（`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:768`），不可变交付依赖 KM14（krepi 0.2）。
- 确定性测量属 Z01 的测量计划（规划草案的探针）。

**工程要点**

- **流式摘要。** 导出可达数百 MB，摘要与复制都流式做，内存常数级；摘要计算与检查器的读取各读一遍文件，I/O 加倍，在 SD 卡或 eMMC 上要计入时延预算（Z02）。
- **主机上的竞态。** 主机期没有不可变交付：PF-K 步骤先把封存件复制到本作业的私有目录并去掉写权限，再算摘要、运行检查器、再算一次摘要。这只降低风险，不声称隔离（共同约定）。
- **普通文件。** con-ron 要求输入是可顺序读的普通文件，FIFO 或目录是退出码 3（con-ron `OVERVIEW.md` §2.1，已核对）；所以封存件不能以管道交给检查器，krepi 上的不可变对象要能以普通文件的方式打开（作为对 krepi 的需求经 E18、Z14 提出）。
- **存储。** 每次检查保存两份导出，规模见 S01；研究的推荐是只保留每个单元最近一次的封存件与所有记录（记录小、封存件大），旧封存件清理后记录标“封存件已清理，不可重验”。保留策略由 Z02 与文档服务定。
- **规模。** 清单与核对的代码约数百行；确定性测量是一个小实验（同一工具链、同一 `.olean`，导出两次；再清空缓存重建 `.olean` 后导出）。

**验证方法**

- **负例。** 改一个字节、截断、追加一行、换成另一单元的导出、换成 FIFO、清单中摘要与文件不符、检查期间替换文件（主机）。期望全部在检查器运行之前或之后被发现，结论为“出错”，没有“接受”。
- **性质测试。** 任意字节序列与任意单字节修改，`open_for_check` 都报 `DigestMismatch`。
- **确定性实验。** 对冻结样例逐个导出两次并比较；结果写进 0.1 的测量记录，作为 S13（陈旧判定能否靠重新导出复核）的输入。
- **对照。** 封存摘要与清单的规范化字节作为金样，跨主机平台（Linux、macOS）一致。

**版本落点**

0.1：主机部分；0.4：文档附件部分（照代码目录）。研究推导相同。补充：Arena 中 `init` 的导出 331.7 MiB、`std` 557.2 MiB（事实核验）；若 Z01 测得导出逐字节确定，记录默认只存导出的摘要、大小与能重新产生它的输入摘要，全文按文档设置或空间上限保留（“封存件随文档保存”读作“可重产的封存件随文档登记”，交 0.4 实例化确认）；krepi 的不可变交付要能以普通文件顺序读取（con-ron 对 FIFO 或目录以 3 退出），经 E18 提请。设备上 0.3 运行导出与检查器时，封存仍按主机部分的私有目录做法，直到 0.4 接上文档服务；不可变交付在 krepi 0.2 有语义结论，krino 何时用上它取决于 J10 的接合。

**风险**

- **导出不确定。** 若不确定，封存件必须保存，存储压力大；缓解见工程要点的保留策略。
- **附件的规模。** 文档中大量证明单元各带数十 MB 的封存件，会挤占文档的存储；需要文档服务支持“附件可清理而记录保留”，作为对 krepi 文档服务的需求提出（Z14）。
- **主机的竞态无法根除。** 主机上的记录因此不能作设备证据，只作参考（S12）。

### S04 指定检查器 con-ron

**功能描述**

在受限进程中对封存的证明侧导出运行 con-ron，得到它的检查结论，并把检查器的身份、版本与二进制摘要写进记录。

1. **调用。** `con-ron [--jobs=<n>] -- <proof.ndjson>`；`--verified` 是默认模式，也是正确性定理唯一覆盖的模式，krino 不用 `--trusted`（con-ron `OVERVIEW.md` §2.1：“`--verified` is the default, and the only mode the theorems cover.”，已核对）。`--jobs` 取 PF-K 作业的线程预算（J05）。
2. **结论的读取。** 按退出码分四种：0 接受（输出 `accepted N declarations`）、1 拒绝（某个声明无效，或导出中的字符串不是合法 Unicode）、2 拒绝作答（输入用了检查器不支持的东西，并写明是什么）、3 出错（用法错、输入格式坏或内部故障）；内存耗尽不属其中任何一种，进程中止（con-ron `OVERVIEW.md` §2.2，已核对）。krino 另把“被信号终止”“超时被结束”“输出超限”归为出错。
3. **拒绝作答的原因。** con-ron 钉住的是“the standard and trusted axiom statements”（`OVERVIEW.md` §6.1），遇到不认识的公理即拒绝作答（事实核验）；它认得的公理集是否恰为三条标准公理没有逐条核对（事实核验的更正）；遇到资源上限（如句柄表满）以 `Native` 错误退出 2，同样是拒绝作答（`OVERVIEW.md` §1.1、§3，已核对）；`partial`、`unsafe` 的处理在 arena 的说明里读不到（事实核验），con-leche 在 `--verified` 模式下对 `partial` 定义拒绝作答（调研报告，已核对 arena stderr），con-ron 是逐项移植，研究推断相同。krino 把拒绝作答的原因（con-ron 输出的那一行，有界）原样写进记录，交 S07 交叉核对。
4. **身份。** 记录检查器名、上游提交（钉住表，S06）、二进制的 SHA-256、构建变体（全局分配器：发行包中是 mimalloc，设备构建用系统 `malloc`，见 E13）、实际参数、退出码、裁决行与资源用量。

明确不做：不用 con-ron 的 `.olean` 读取模式（`--olean`），哪怕它不映射 `.olean`、按字节解析——第 4 题定 `.olean` 只留在 PF-C（S14）；不用 `--compare` 作 S04 的结论（`--compare` 在 S08 作陈述对照的第二实现）；不在 con-ron 拒绝作答时改用 `--trusted` 或别的模式重试。

**示例**

```text
K42：con-ron --jobs=2 -- proof.ndjson
  退出 0，“accepted 1873 declarations” → 接受
负例 1：目标定理用了 sorry
  → con-ron 不接受（sorryAx 用到即报，属拒绝还是拒绝作答未核实，事实核验按说明推断为拒绝作答）
负例 2：依赖里有 axiom my_ax : 1 = 2
  → 退出 2，“declined: non-standard axiom …”（拒绝作答，不是接受）
负例 3：目标用 native_decide 证明
  → 退出 2，原因指向 …._native.native_decide.ax_1_1（arena 的 cedar 语料即此，调研报告，已核对）
负例 4：导出被构造成让检查器的句柄表溢出
  → 退出 2（Native），拒绝作答；krino 记“资源上限”
负例 5：PF-K 的内存预算太小，进程被中止
  → 出错（资源），不是拒绝
```

（裁决行的措辞照 `OVERVIEW.md` §2.2 的表；具体声明数是示意。）

**理论基础**

- **一致性定理。** con-leche 证明了：被接受的 JSON 文件中的声明在一个集合论模型中有解释，因此不会接受类型为 `False` 的定理（`main_json_model`、`main_no_False`，con-leche README，已核对）。集合论假设是 ZF（无无穷与选择公理）加一列 Grothendieck 宇宙。
- **精化到 Rust。** con-ron 在 Lean 中有一个与 Rust 数据结构对应的“twin”，证明它精化 con-leche 的纯检查器（Theorem 1）；Rust 代码经 Aeneas 翻译成 Lean，再证明精化 twin（Theorem 2）；组合起来，con-leche 的主定理逐字成立于 con-ron 的二进制（con-ron README，已核对）。README 同时写明“This is not a high assurance verification effort, given the reliance on Aeneas as a Rust-to-Lean translator.”。
- **部分正确性。** 定理只说“退出 0 意味着……”，不说一定会退出 0：“The theorems are **partial correctness**”，并且“con-ron may decline where con-leche accepts, but it never accepts where con-leche rejects.”（`OVERVIEW.md` §3，已核对）。对 krino 这正是需要的方向：可信的是接受，拒绝作答只影响可用性。
- **异源。** con-ron 不依赖 Lean 的运行时、编译器与大整数库，代之以 rustc、Rust 标准库与分配器（`OVERVIEW.md` §8.2 的可信面表，已核对）；2026 年 9 月三处被指出可能导向 `False` 的 Lean 运行时问题都写明不影响 con-ron 这类不基于 Lean 运行时的内核（调研报告，已核对）。

**实际应用**

- **Lean 发行包**：v4.36.0 的 linux_aarch64 发行包附带 `bin/con-ron`（3,833,096 字节），钉住 con-ron 的提交 `cb54c9a`（`src/CMakeLists.txt:1128–1132`，v4.36.0 源码的本地副本，已核对；发行包的文件清单，已核对）。它的 ELF 动态段只列 `libc`、`libgcc_s`、`libm`、`libpthread`、`libdl`（按字符串读出，没有运行，已核对）。
- **`lake comparator --paranoid`**：lean4#16903 之后在 master 上用 con-leche、con-ron 与 `leanchecker-paranoid`，全部接受才算接受（调研报告，已核对）。krino 的 S04 加 S05 就是其中两员。
- **Lean Kernel Arena**：con-ron（`88739d4`，`--verified --jobs=4`）在 278 个测试中 239 个正确、30 个两者皆可、9 个拒绝作答、没有接受应拒绝的（调研报告，已核对；运行日期见 事实核验的更正）。
- **nanoda**：另一个 Rust 写的外部检查器，可配置放行公理（`permitted_axioms`），Mathlib 每天用它（调研报告，已核对）。它不是本题指定的检查器，在 S06 作为检查器落后时的候选替补讨论。
- **Metamath 的多个独立验证器**（metamath.exe、mmverify.py 等，检索摘要）：同一格式、多个实现互相印证，是“格式加多检查器”的老例子。

**接口与结果**

```rust
struct CheckerId {
    name: &'static str,              // "con-ron"
    upstream_rev: String,            // "cb54c9a4…"（钉住表）
    sha256: Digest,                  // 实际运行的二进制
    variant: BuildVariant,           // 发行包 | 设备构建（系统 malloc）
}
enum CheckerVerdict {
    Accepted { declarations: u64 },
    Rejected { reason: BoundedText },
    Declined { reason: BoundedText },        // 非标准公理、partial、资源上限（Native）
    Error { kind: ErrorKind, detail: BoundedText }, // 用法、格式、内部、被杀、超时、内存耗尽、未运行
}
struct CheckerRun {
    id: CheckerId, args: Vec<String>,
    exit: ExitStatus, verdict_line: BoundedText,  // 上限 512 字符，与 con-ron 自己的截断一致
    verdict: CheckerVerdict, resources: Resources, // 墙钟、CPU、峰值常驻内存、线程数
}
```

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：con-ron 是两个指定检查器之一。
- 修订：本节读的 `OVERVIEW.md` 在 `74a7683f`（2026-12-07）；v4.36.0 随包钉住 `cb54c9a`（2026-09-13），Arena 跑的是 `88739d4e`。`--olean` 模式、§2.2 的退出码表、`--compare` 的细节是否适用于随包的 `cb54c9a` 没有核对；写进 S04、S06 判定逻辑的行为，要按 W11 锁定的随包修订重新核对（事实核验）。
- S03（打开封存件）；S06（钉住表与合成）；J01（PF-K 的权限）、J05（线程与内存预算）。
- 设备构建：E13（con-ron 关掉 mimalloc，为 krepi 目标构建，二进制来自只读镜像或签名包）。ADR-0020 决策 7 的执行权规则使检查器二进制必须来自只读来源（`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`；调研报告的推断）。
- 跨项目：krepi 的 Rust `std` 在原生路径上的文件与线程支持（CAP-22，调研报告）；Job 隔离 worker（krepi AP04、AP05 在 0.2，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:971`）。

**工程要点**

- **线程与栈。** `--jobs` 默认每个硬件线程一个、至多 16；每个 worker 线程保留 1 GiB 栈地址空间（可用 `LEAN_STACK_SIZE_KB` 改），计入 `ulimit -v`（`OVERVIEW.md` §2.1，已核对）。所以 PF-K 的地址空间上限要按“线程数 × 栈 + 堆”设，krino 显式传 `--jobs`，不让它按核数自取；在 krepi 上对应 E06 的线程与栈。
- **内存。** arena 上 con-ron 检查 Mathlib 整库 4.10 GiB、`std` 0.61 GiB、`init` 0.45 GiB（amd64 8 核 16 GB 的 runner，事实核验，已核实）；用户定理的闭包要小得多，具体由 Z01 测。内存耗尽时进程中止而不是返回拒绝，krino 必须把中止归为出错，并在记录里写明预算。
- **环境清理。** 只传 `LEAN_STACK_SIZE_KB`（若预算需要）；不传 `HOME`、网络代理等无关变量；工作目录是本作业的私有目录。
- **输出有界。** 裁决行之外的标准输出与错误输出按 J07 截断；`--progress` 只在调试时打开。
- **主机与设备的二进制不同。** 发行包的二进制按发行包摘要登记；设备构建（系统 `malloc`）摘要不同，钉住表要两行，记录写明变体。分配器只影响时间与内存，不影响裁决（`OVERVIEW.md` §8.2：“an allocator can change memory use and time, not a verdict”，已核对）。
- **规模。** 驱动、结果解析与记录约数百行；主要成本在 E13 的设备构建与 Z01 的测量。

**验证方法**

- **独立答案来源。** Kernel Arena 的测试集（`bugs/`、`tutorial/` 等，带每个测试应接受或应拒绝的标注）；从中取一个冻结子集进 Z03，期望 con-ron 的结论与 arena 公布的一致。
- **负例。** 改一个字节（由 S03 先挡住，另做一组绕过 S03 直接喂给 con-ron，期望拒绝或出错）、`sorry`、自定义公理、`native_decide`、`partial` 定义、构造的超大数字面量（`--max-nat-size` 默认 128 MiB，`OVERVIEW.md` §2.1，已核对）、内存预算过小。
- **对照。** 同一封存件，主机的发行包二进制与设备构建（E13）的结论必须相同；不同即登记为发现。
- **验证等级**按 Z04；con-ron 本身的正确性来自上游的证明，krino 只验证驱动与结果解析。

**版本落点**

0.1：主机部分；0.3：设备部分；0.4：检查 worker 部分（照代码目录）。研究推导：con-ron 只需 Rust `std`，在 krepi 原生路径上可能早于 0.8 以组件测试的形式运行（调研报告的推断），所以 0.3 的设备部分是可行的；但它检查的导出要么来自主机、要么来自设备上的前端（E11），只有后者才算本地链条（krino 范围页 :120–:127）。

**风险**

- **成熟度。** con-ron 很新、由 AI 编写，并且不是高保证验证（README 原话）；它与官方内核一起使用，正是为了互相兜底（S06）。
- **跟版。** con-ron 要跟导出格式与内核逻辑翻新；同类的 nanoda、lean4lean 已因跟不上被暂停随包（事实核验）。若某个 Lean 版本没有可用的 con-ron，S06 的退路生效。
- **拒绝作答使“都接受”不可达。** 用了自定义公理、`native_decide` 或碰到资源上限的证明，con-ron 一定不接受，按第 4 题不能算通过；这与默认策略一致，但会让一部分合法使用落到“相对于假设成立”或“不满足”（S11）。

### S05 指定检查器官方内核

**功能描述**

在受限进程中对同一份封存字节运行 Lean 官方内核的重放：`leanchecker --from-export <proof.ndjson>`，得到第二个检查结论，记录版本、githash 与二进制摘要。

1. **它做什么。** v4.36.0 的 `checkExport` 用 `LeanExport.parseStream` 读导出，从 `Lean.mkEmptyEnvironment` 开始把全部常量重放进内核，再核对 `Quot`、`Quot.mk`、`Quot.lift`、`Quot.ind` 与内核环境中的一致；接受时输出“Lean default kernel accepts the solution”并返回 0，重放失败输出“Lean default kernel rejects the solution: …”返回 1，`Quot` 核对失败输出“Quotient post-check rejects the solution: …”返回 1（`src/LeanChecker.lean:60–90`，v4.36.0，已核对）。更正（事实核验）：accepts 行在重放成功后、`Quot` 核对之前打印（`:74`），`Quot` 核对失败时先已打出 accepts 行，再输出拒绝行并以 1 退出（`:79–90`）；带 `--silent` 时两行都不打。所以结论以退出码为准，输出行只用来区分拒绝与出错。这一模式不装载任何 `.olean`（调研报告，已核实）。
2. **它不做什么。** 它不限制公理：导出中声明的 `axiom` 照样加进环境，`axiom bad : False` 与用它证明的定理都会被接受；它不看版本头（共同约定）；它不报告未完成项。所以官方内核的“接受”只说明“这份导出中的每个声明都通过了内核的类型检查”，公理与未完成项全靠 S07，这是第 4 题要求分析器的原因之一。【已核实，依源码】
3. **结论的读取。** 退出 0 为接受；退出 1 且有拒绝行（两种之一；`Quot` 核对失败时前面已有 accepts 行，不算接受）为拒绝；其余情形（读取器抛出的异常、没有预期的行、被信号终止、超时）归出错。研究推断：读取器遇到格式错误时抛出异常，Lean 的 `main` 打印未捕获的异常并以 1 退出，与“拒绝”同一退出码，所以必须靠输出行区分，不能只看退出码。
4. **身份。** 记录工具链版本与 githash、二进制名（`leanchecker` 或 `leanchecker-paranoid`）、二进制 SHA-256、参数、退出码、裁决行与资源。

二进制的选择（研究的推荐）：用同一程序的 `leanchecker-paranoid` 构建。v4.36.0 的发行包中，`bin/leanchecker` 只有 71,320 字节，动态链接 `libleanshared.so`（261,790,080 字节）、`libLake_shared.so` 与 `libInit_shared.so`；`bin/leanchecker-paranoid`（10,003,552 字节）只列 `libc`、`libdl`、`libm`、`libpthread`、`librt`，Lean 运行库与内核静态链接，并链接 `MI_SECURE=3` 的 mimalloc（ELF 动态段字符串与 `src/CMakeLists.txt:1009–1012`、`:1148–1151`，已核对；lean4#14884，调研报告，已核对）。PF-K 少一个 250 MiB 的共享库依赖、少一次动态装载，更合“只读来源的固定二进制”，在 krepi 上也不必等动态装载（krepi 0.7）。两者是同一个 `LeanChecker.lean` 程序（`leanchecker-paranoid` 的字符串中有 `--from-export`），所以仍是负责人所定的“官方内核（`leanchecker --from-export`）”；这一取舍是推荐默认“官方内核的二进制”，负责人已接受（krino 第 29 题，2026-12-08）。设备构建链入 krino 端口的 GMP（第 21 题，E13），GMP 随之进官方内核的可信基（S12）。

**示例**

```text
K42：leanchecker-paranoid --from-export proof.ndjson
  退出 0，“Lean default kernel accepts the solution” → 接受
负例 1：导出中某个定理的证明项类型不符
  → 退出 1，“Lean default kernel rejects the solution: (kernel) …” → 拒绝
负例 2：导出含 axiom bad : False，目标定理用它证出 2 = 3
  → 退出 0，接受（官方内核不限制公理）；S07 报出 bad，S09 不满足
负例 3：导出的某一行不是 JSON
  → 读取器抛异常、退出 1，但没有拒绝行 → krino 归为出错（导出格式坏），不是拒绝
负例 4：深嵌套的项使内核栈溢出
  → 运行时报栈溢出并中止 → 出错（资源）
```

**理论基础**

- **小内核原则。** Lean 的可信基是检查核心类型论的内核；前端可以很大、可以出错，只要每个定义最后都经内核检查（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:955`）。`--from-export` 把内核从前端进程中拿出来，在空环境中重放，前端进程里绕过内核的手段（`debug.skipKernelTC`、`addDeclWithoutChecking`）对它无效。
- **它的定位。** `LeanChecker.lean:144`「This is not an external verifier, simply a tool to detect "environment hacking".」（v4.36.0，已核对）。也就是说它与前端共用同一内核与运行时：前端里能触发的内核缺陷，它一样会触发。2026-07-28 的 v4.32.2 修复的 lean4#14576 “can be exploited even when using comparator”，而“The external checker nanoda does not suffer from the same bug”（事实核验，已核实）。这是第 4 题要求另一个异源检查器的理由。
- **可信基。** C++ 内核约 7,556 行（v4.36.0 的 `src/kernel/` 35 个文件），加上 Lean 运行时的对象模型、引用计数、分配器、`sharecommon` 与大整数库；2026 年 9 月有三处运行时修复明说与内核健全性有关（调研报告，已核对）。
- **单线程。** 官方内核在默认配置下不用多线程（lean4#15288 原文，调研报告，已核对），时间随闭包线性增长，没有并行可用。

**实际应用**

- **Lean 参考手册的“Validating a Lean Proof”**：梯子的第三级是 `lake build` 之后用 `lean4checker --fresh`，第四级是 `lake comparator`（调研报告，已核对）。
- **Mathlib CI**：每天 `lake env leanchecker --fresh Mathlib` 与 `Batteries`（调研报告，已核对 `daily.yml:109–114`）；那是 `.olean` 模式，krino 不用。
- **Kernel Arena 的 official**（v4.35.0，`leanchecker --from-export`）：248 正确、28 两者皆可、2 超时、没有接受应拒绝的；Mathlib 一项 2,234.4 秒、9.90 GiB（事实核验，已核实，amd64 runner）。
- **krepi 的证明门**：`leanchecker` 是硬门，版本写入收据（`koine@5e653aa1:plans/krepi.md:264`），用 `--fresh` 的 `.olean` 模式；与 krino 分别验收（krino 范围页 :28–:33）。
- **Coq/Rocq 的 `coqchk`**：对编译后的 `.vo` 重新检查，与 `leanchecker` 的 `.olean` 模式同类（检索摘要）；它同样读编译产物而不是独立格式，krino 不取这一做法。

**接口与结果**

沿用 S04 的 `CheckerId`、`CheckerVerdict`、`CheckerRun`；官方内核没有拒绝作答，`Declined` 不出现。

```rust
fn classify_leanchecker(exit: ExitStatus, stdout: &BoundedText) -> CheckerVerdict {
    match (exit.code(), first_matching_line(stdout)) {
        (Some(0), Some(Line::Accepts))       => CheckerVerdict::Accepted { declarations: 0 }, // 不报数目
        (Some(1), Some(Line::KernelRejects)) |
        (Some(1), Some(Line::QuotRejects))   => CheckerVerdict::Rejected { reason: tail(stdout) },
        _ => CheckerVerdict::Error { kind: ErrorKind::Unclassified, detail: tail(stdout) },
    }
}
```

裁决行的匹配以钉住版本的源码字符串为准，随 Lean 版本更新（E19 演练时核对）。

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：官方内核是另一个指定检查器。原文只写“官方内核”；取 `leanchecker --from-export`、构建取 `leanchecker-paranoid` 是研究的读法（事实核验）。
- Lean ≥4.35.0（`--from-export` 由 lean4#15050 在 v4.35.0 加入，事实核验，已核实）。
- S03、S06；J01、J05。
- 设备：Lean 运行库与内核在 krepi 上可用（E03–E08 的运行库端口，E13 的检查器构建）。krepi 的原生 Lean 工具链（含独立检查器）是 0.8 的 LG14（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:935`）。

**工程要点**

- **内存是主要约束。** 官方内核在 arena 上的峰值约为 con-ron 的 1.3–2.4 倍（`init` 0.58 对 0.45 GiB，Mathlib 9.90 对 4.10 GiB，事实核验，已核实）；串行运行两个检查器时，PF-K 的内存上限由官方内核决定（S06）。
- **栈。** 内核递归深，栈溢出由运行时的保护页与信号处理报出（E07）；PF-K 的栈预算按 E06 的 `LEAN_STACK_SIZE_KB` 设。
- **二进制来源。** 主机上用钉住版本发行包中的二进制；设备上由 E13 为 krepi 目标构建 `leanchecker-paranoid`（或经动态装载的 `leanchecker`），来自只读映像或签名包。
- **输出解析的脆弱性。** 裁决靠匹配英文输出行；上游改措辞会使 krino 把接受误判为出错（安全方向）。E19 的演练核对这几行。
- **规模。** 驱动与解析约百行；成本在 E13 的构建与 Z01 的测量。

**验证方法**

- **独立答案来源。** 与 S04 相同的 arena 冻结子集；期望结论与 arena 公布的 official 一致。
- **负例。** S04 的全部负例，另加“`axiom bad : False` 被接受”这一条作为正面断言：它证明 krino 不能只靠官方内核，S07 必须报出 `bad`。
- **对照。** 主机发行包与设备构建结论相同；`leanchecker` 与 `leanchecker-paranoid` 在冻结样例上结论相同（选定前做一次）。
- **解析测试。** 对 `classify_leanchecker` 做表驱动测试，覆盖三种输出行、异常输出、空输出与被杀。

**版本落点**

0.1：主机部分；0.3：设备部分；0.4：检查 worker 部分（照代码目录）。研究推导不同之处：官方内核需要 Lean 运行库与内核在设备上可用。若 E13 能把 `leanchecker-paranoid` 按 0.2 首样例的路线（主机生成 C、交叉编译、静态链接）构建到 krepi 目标，0.3 可行；能否做到未知（调研报告的未知项）。做不到时 S05 的设备部分实际落在 0.4（配 krepi 0.8 的 LG14）。处置：E13 的 0.2 部分写作“con-ron 组件测试与官方内核静态构建探针部分”；S05 的 0.3 设备部分标为浮动，探针成功才进 0.3 的门，否则移到 0.4。

**风险**

- **与前端共因。** 官方内核与前端共用内核与运行时，挡不住两者共有的缺陷；由 con-ron 兜底（S06）。
- **内存。** 依赖大型库时，官方内核的峰值内存可能超过 8 GB 设备的预算（Mathlib 整库 9.90 GiB）；门不依赖整库 Mathlib（负责人已定，krino 第 8 题，2026-12-08），Mathlib 作条件能力（W09）。
- **设备上可用的时间。** 见版本落点。

### S06 双检查器的组合、钉住与合成规则

**功能描述**

规定两个指定检查器怎样组合成一个检查结论，每个 Lean 版本用哪一对检查器，以及检查器跟不上时怎么办。

1. **合成规则。** 负责人已定（krino 第 4 题，2026-12-08）：con-ron 与官方内核都接受才算接受。研究据此给出完整的合成表（下表）：任一拒绝即拒绝；没有拒绝、但有出错的为出错；没有拒绝与出错、但有拒绝作答的为拒绝作答；两者都接受为接受。
2. **不一致。** 一个接受、另一个拒绝，结论是拒绝，同时登记一条“检查器分歧”的发现，封存件作为证据保留；分歧是检查器中至少一个有缺陷的直接证据，接受一方若错就是健全性问题，拒绝一方若错是完备性问题。是否向上游报告由负责人定（对外报告属外部往来）。
3. **运行次序与短路。** 研究的推荐：先运行 con-ron（快 5–17 倍、内存少，事实核验），再运行官方内核；串行，内存峰值取两者较大者而不是之和。主机 0.1 两者总是都运行，以收集分歧数据；设备上允许在第一个检查器“拒绝”时不运行第二个（拒绝已是终局），记“未运行（已被 con-ron 拒绝）”；con-ron 拒绝作答或出错时，官方内核照常运行，因为 S11 的“相对于假设成立”需要它的结论。
4. **钉住。** 每个 krino 版本所锁的 Lean 稳定版决定一组检查器：官方内核随工具链；con-ron 取该 Lean 发布版 `src/CMakeLists.txt` 中钉住的提交（v4.36.0 为 `cb54c9a`，已核对），因为 Lean CI 每周把随包检查器的钉住版本更新到上游最新，发布版里钉住的那一组是上游 CI 一起测过的组合（lean4#16900，调研报告，已核对；“一起测过”是推断）。钉住表随 krino 版本发布，记录引用其中一行。
5. **检查器落后时的退路。** 研究的推荐，按优先次序：(i) 不升级——留在上一个有可用组合的 Lean 版本，直到新版本有可用的 con-ron。负责人已定（krino 第 22 题，2026-12-08）锁龄不超过 6 个月，所以这种推迟有上限：锁龄到 6 个月仍没有可用的组合时，不自动换锁，也不越过上限静默留锁，而在该检查点经计划变更交负责人在“延长这一次的锁龄”与 (ii) 之间定（第 22 题与推荐默认“没有可用的 con-ron 时”的衔接）；(ii) 经负责人批准的策略变更，以另一个异源检查器替补（候选是 nanoda：Rust、独立实现、可配置放行公理；但它 2026-11-30 起暂停随包，事实核验），替补写进钉住表并改变验收策略的版本（S09）；(iii) 永不退化为只靠一个检查器得出“接受”。研究不推荐 con-leche 作替补：它与 con-ron 同一算法，且跑在 Lean 运行时上，与官方内核共享运行时，异源性最弱（con-ron README 的目标一节，已核对）。

明确不做：不加第三个必选检查器（`lake comparator --paranoid` 用三个，krino 照第 4 题用两个）；不按多数表决；不让任何一方的“接受”压过另一方的“拒绝”。

合成表（行是 con-ron，列是官方内核；官方内核没有拒绝作答）：

| con-ron 的结论 | 官方内核接受 | 官方内核拒绝 | 官方内核出错或未运行 |
| --- | --- | --- | --- |
| 接受 | 接受 | 拒绝；登记分歧 | 出错 |
| 拒绝 | 拒绝；登记分歧 | 拒绝 | 拒绝 |
| 拒绝作答 | 拒绝作答（可进 S11 的相对状态） | 拒绝 | 出错 |
| 出错 | 出错 | 拒绝 | 出错 |

钉住表（v4.36.0 一行，作为示例；krino 0.1 实际锁的版本由 W11 定）：

| Lean 版本 | 官方内核 | con-ron 提交 | 导出格式 | 可作替补的随包检查器 | 来源 |
| --- | --- | --- | --- | --- | --- |
| 4.36.0 | `leanchecker-paranoid`（随工具链） | `cb54c9a` | 3.1.0 | nanoda `4c544ed`、lean4lean `lean4-bundle-4.35`（随包）；con-leche `b46cb0e`（不推荐作替补） | `src/CMakeLists.txt:1046–1132`（v4.36.0，已核对） |

**示例**

```text
样例 A：两者都接受 → 检查结论 接受
样例 B：con-ron 拒绝作答（非标准公理 Demo.ax），官方内核接受
  → 检查结论 拒绝作答；S07 报出 Demo.ax；S11 可以给“相对于所列假设成立”
样例 C：con-ron 接受，官方内核拒绝
  → 检查结论 拒绝；登记“检查器分歧”，保留封存件 f6…；不显示任何“通过”
样例 D：Lean 4.38 发布，其中钉住的 con-ron 尚未跟上新导出格式
  → krino 不升级（留在 4.36/4.37），或经负责人批准换替补；不会出现只有官方内核接受就算“接受”的版本
```

**理论基础**

- **N 版本与共因失效。** 两个实现同时出错的概率远小于单个出错，前提是失效相互独立；独立性来自实现语言、运行时与算法的差异。con-ron 与官方内核的差异：Rust 对 C++ 与 Lean，独立的项表示与缓存，独立的导出读取器；共有的部分是导出格式的语义与 Lean 的逻辑本身。参考手册把剩余假设写作“There is no implementation bug affecting all of the used checkers simultaneously”（调研报告，已核对）。
- **合成是取交。** 接受集合取交（两者都接受）、拒绝取并（任一拒绝），是保守的合成；这样组合后的健全性至少不弱于较健全的一个，完备性不强于较不完备的一个。代价是拒绝作答与出错变多。
- **钉住与可复现。** 检查结论只对一组确定的二进制成立；记录钉住二进制摘要，才能在以后用同一组二进制重验，或在某个检查器公布缺陷后找出受影响的记录。

**实际应用**

- **`lake comparator` 的 `external_kernels` 与 `--paranoid`**：comparator README 把前提写作“The Lean kernel is correct (with `external_kernels` this can be reduced to ‘At least one of the Lean kernel or the `external_kernels` is correct’)”（调研报告，已核对）；`--paranoid` 用随包的全部检查器，全部接受才算（lean4#15145，已核对）。krino 的规则与之同构。
- **Mathlib**：每天既跑 `leanchecker --fresh` 也跑 nanoda（调研报告，已核对），是两检查器的日常做法，但两者是独立的 CI 作业，没有合成规则。
- **航空与铁路的二乘二取二（2oo2）结构**：两个通道一致才放行，任一通道报告故障即进入安全状态（检索摘要）；krino 的“任一拒绝即拒绝”取的是同一思想。
- **Lean CI 每周更新随包检查器的钉住版本**（lean4#16900）与暂停随包（lean4#16903）（事实核验，已核实）：钉住与退路的必要性来自这里。

**接口与结果**

```rust
struct PinnedCombination {
    lean_version: String, lean_githash: String,
    official: CheckerPin, con_ron: CheckerPin,   // 每项含上游提交与各变体的二进制摘要
    export_format: String,
    table_version: u32,                          // 钉住表的版本
}
enum CheckConclusion {
    Accepted, Rejected { by: Vec<CheckerName> }, Declined { by: CheckerName, reason: BoundedText },
    Error { detail: Vec<(CheckerName, ErrorKind)> },
}
struct Combined {
    conclusion: CheckConclusion,
    runs: [Option<CheckerRun>; 2],               // None 即未运行，写明原因
    disagreement: Option<FindingDraft>,          // 接受对拒绝时生成
    pin: PinRef,
}
```

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：都接受才算。
- S04、S05 的结论；W11（版本政策，允许推迟升级）；E19（按月演练，发现检查器落后）；E13（设备上的两个二进制）。
- krino 的发现登记（项目立项后按 koine 的规则建立；分歧发现的格式由 krino 的交付计划定）。

**工程要点**

- **合成是纯函数。** 输入两个 `CheckerVerdict`，输出结论；全部 16 种组合（4 × 4，官方内核一侧的“拒绝作答”不可达，但代码要处理）用表驱动测试覆盖。
- **钉住表是数据，不是代码。** 放在 krino 仓库，随版本标签发布，设备上随只读映像交付；记录写钉住表的版本与所用行。
- **分歧的证据。** 分歧时保留封存件、两份完整的有界输出与两个二进制的摘要，作为发现的附件。
- **时间。** 串行时总时间约为两者之和，官方内核占大头（mathlib 一项 2,234 秒对 172 秒，事实核验）；短路只在拒绝时生效，接受路径必须跑完两者。
- **规模。** 合成与钉住约百行代码，加钉住表与测试；成本在跟版。

**验证方法**

- **表驱动测试。** 16 种组合的期望结论，作为 1.0 冻结的规则金样。
- **注入测试。** 用假检查器（固定退出码与输出的脚本，只用于测试）制造分歧、拒绝作答、出错与超时，核对结论与发现的生成。
- **真实分歧的检索。** 在 arena 的冻结子集上同时跑两者，记录是否出现分歧（arena 的公布数据中两者都没有接受应拒绝的，调研报告）。
- **钉住核对。** 运行前核对二进制摘要等于钉住表；不等即出错，不运行。

**版本落点**

0.1：规则部分；1.0：冻结部分（照代码目录）。研究补充：钉住表的行随每个 krino 版本所锁的 Lean 版本更新（0.2–0.5 各版锁定时同步，属 W11、E19 的例行工作），设备变体的二进制摘要在 0.3、0.4 加入；这些是数据更新，不改规则。

**风险**

- **两个检查器的共同盲区。** 导出格式的语义理解错误（例如 3.2.0 新增的特性标志被两者以同样的方式误读）会让两者一起错；由 S01 的精确版本接受与 E19 的演练降低。
- **退路不可用。** 若长期没有可用的 con-ron，krino 会被钉在旧的 Lean 版本上，与 krepi 的 Lean 版本线（`koine@5e653aa1:plans/krepi.md:263` 的 v4.35.0）或库的需求冲突；由 W11 与负责人权衡。
- **成本。** 双检查器使检查时间与内存都高于单检查器；在 8 GB 设备上依赖大库的证明可能检查不完（Z01 测量后定）。

### S07 公理、sorryAx 与 _native 分析器

**功能描述**

在 PF-K 中读同一份封存的证明侧导出，独立计算每个目标定理的传递公理集合，列出 `sorryAx` 与 `_native` 公理，以及闭包中其他需要报告的事实；不读 `.olean`，不读 PF-C 报告的任何公理清单。

1. **读取。** 以 krino 自己的读取器按格式规范解析导出（研究的推荐：Rust 写、流式、与两个检查器的读取器都不同源），建立常量表：名字、种类（`axiom`、`def`、`thm`、`opaque`、`quot`、归纳类型、构造子、递归子）、类型、值、归纳块的成员与递归子规则、`safety`。
2. **可达集合。** 对每个目标 T，求 R(T)：从 T 出发，沿“类型与值中出现的常量”取最小不动点；归纳类型连同其全部构造子与递归子；构造子与递归子连回所属的归纳类型；递归子另走每条规则的右侧（`rhs`）。这比 v4.36.0 的 `collectAxioms` 多走递归子规则：后者对 `recInfo` 只走类型（`src/Lean/Util/CollectAxioms.lean:65`，已核对），而 comparator 的遍历“also follows the constructors and the recursor rules of the inductive types that it uses, which `#print axioms` does not”（`krepi@77b1360:docs/formal-verification.md:2305–2308`，已核对）。
3. **分类。** R(T) 中的 `axiom` 分四类：标准公理（`propext`、`Classical.choice`、`Quot.sound`，名字与类型都要等于钉住的类型摘要，见工程要点）；未完成项（`sorryAx`，并列出 R(T) 中直接引用它的声明，即“哪几处是 sorry”）；原生求值公理（名字中有 `_native` 组件，形如 `<声明>._native.<策略>.ax_<i>_<j>`，`krepi@77b1360:docs/formal-verification.md:2056–2062`，已核对；按来源声明与策略分组）；其他公理（用户或库自己声明的）。另报告：R(T) 中 `safety` 为 `partial` 的定义（供解释 con-ron 的拒绝作答），以及已在 v4.35.0 删除的旧原生求值常量（`Lean.ofReduceBool`、`Lean.trustCompiler` 等，事实核验）若出现即视为格式异常。
4. **一致性核对。** 分析器的结果与 S04 的拒绝作答原因交叉核对：con-ron 因“非标准公理 X”拒绝作答时，X 必须在分析器的“其他”或“原生”类中；con-ron 接受时，分析器的非标准集合必须为空（推断：con-ron 认得的公理集是否恰为三条未逐条核对，事实核验；不一致时登记发现）。不一致即出错并登记发现。
5. **输出。** 每个目标一份公理报告，交 S09 与 S10。

明确不做：不检查类型（那是两个检查器的事）；不枚举 `implemented_by` 与 `extern` 替换——导出中没有这些属性，从外部无法完整列出（调研报告，已核对 SafeVerify README 与 Zulip 的检索摘要）；它们只通过 `_native` 公理进入可信基，由 S12 写明。

**示例**

```text
目标 Demo.t1（2 + 2 = 4 := by decide）
  R(T) 中的公理：无（decide 的证明不需要公理）→ 标准 ⊆ {}，未完成 0，原生 0
目标 Demo.t3（用 Classical.em 的反证法）
  → 标准 {propext, Classical.choice, Quot.sound}（经 Classical.em 的依赖），其他 {}
负例 1：Demo.t4 := by sorry
  → 未完成项 1：Demo.t4 直接引用 sorryAx
负例 2：依赖中的 lemma L 用了 native_decide
  → 原生 1：L._native.native_decide.ax_1_1，来源 L，策略 native_decide
负例 3：导出中声明 axiom propext : False
  → 名字是标准公理、类型摘要不符 → 归“其他”，并标“冒名的标准公理”
负例 4：导出中引用了一个没有声明的常量
  → 悬空引用，出错（v4.36.0 的 collectAxioms 对找不到的常量静默跳过，`CollectAxioms.lean:67`「| none => pure ()」，已核对；krino 不照此）
负例 5：公理只经某个递归子规则的右侧被用到
  → 照样报出（#print axioms 会漏掉这一种）
```

**理论基础**

- **公理是逻辑可信基的一部分。** 检查器接受只说明“在这些公理之下”声明是良类型的；`axiom bad : False` 会被官方内核接受（S05），所以公理集合是检查结论不可分的一部分。CIC 加三条标准公理被普遍认为是一致的（con-leche 的一致性证明以 ZF 加宇宙为元理论，con-leche README，已核对）。
- **可达性是图上的最小不动点。** R(T) 是有向图中从 T 可达的结点集，线性时间可求（结点与边各一次）；导出已经按整数编号共享表达式，遍历可以按表达式编号记忆，避免指数展开。
- **为什么不能用 `#print axioms`。** 导入的声明的公理清单是写 `.olean` 时预先算好的（`CollectAxioms.lean` 的说明：“Entries are computed once by `beforeExportFn` when the olean is serialized”，事实核验，已核实），被篡改的 `.olean` 或恶意元程序可以让它少报。调研报告的结论：公理与未完成项要由检查进程在封存对象上重算（推断，依据已核实）。
- **原生求值只以公理出现。** v4.29.0 起每次原生计算生成一条专用公理，v4.35.0 删除了内核的原生求值（事实核验，已核实）；检查器从不执行编译出的代码，原生求值的可信基全在这些公理上：手册写“External checkers (lean4checker, comparator) cannot check such proofs”（事实核验，已核实）。

**实际应用**

- **`#print axioms`**：前端里的同类功能，参考手册的梯子第二级（调研报告，已核对）；krino 不用它作证据。
- **`lake check`**：“fails on any use of non-standard axioms”（lean4#14990，调研报告，已核对）。
- **comparator 的 `permitted_axioms`**：按名单放行；遍历走构造子与递归子规则（krepi 的经验，已核对）。
- **nanoda 的 `permitted_axioms` 与 `unpermitted_axiom_hard_error`**（调研报告，已核对）：检查器内置的公理过滤。con-ron 与 con-leche 内置“只许三条标准公理”，其他一律拒绝作答（事实核验，已核实）。
- **krepi 的公理审计**：按类别放行（规格只许三条标准公理，目标定理另许登记的 Aeneas 公理与原生判定公理），`native_decide` 一类出现即失败除非登记（`koine@5e653aa1:plans/krepi.md:264`；`koine@5e653aa1:docs/decisions/0023-krepi-proof-gate.md:157–158`，已核对）。它还提醒：任何模块都能不经内核声明一个名字形如 `_native` 的公理（`krepi@77b1360:docs/formal-verification.md:2062–2063` 一带），所以按名字分类只能用于报告，放行规则不能因名字而放宽。
- **Mathlib 的 `linter.style.native`**：只为提醒，注释写明 CI 中的 `lean4checker` 才是兜底（调研报告，已核对）。

**接口与结果**

```rust
struct AxiomReport {
    target: LeanName,
    closure_size: ClosureStats,                   // 常量数、表达式结点数
    standard: Vec<LeanName>,                      // ⊆ {propext, Classical.choice, Quot.sound}
    admitted: Vec<LeanName>,                      // 直接引用 sorryAx 的声明
    native: Vec<NativeAxiom>,                     // { name, source_decl, tactic, i, j }
    other: Vec<OtherAxiom>,                       // { name, type_digest, impersonates_standard: bool }
    partial_defs: Vec<LeanName>,
}
enum AnalyzerError {
    Dangling { from: LeanName, missing: LeanName },
    Malformed { line: u64, detail: BoundedText },
    TargetMissing(LeanName), TargetNotTheorem(LeanName),
    LegacyNativeConstant(LeanName),
    InconsistentWithChecker { checker: CheckerName, detail: BoundedText },
}
```

“标准公理的类型摘要”是钉住数据：对钉住的 Lean 版本，三条标准公理与 `sorryAx` 的类型按规范化的表达式结构取摘要，写进钉住表（S06）。

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：另有公理、`sorryAx` 与 `_native` 的分析器。
- S03（打开封存件）；S02（目标名单）；S06（钉住数据）。
- 导出格式规范（`format_ndjson.md`，3.1.0；调研报告，已核对）。
- 跨项目：krepi LG15 已记下检查记录的“公理”一栏要能收原生计算的自动生成名（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:960`）。

**工程要点**

- **读取器。** 研究的推荐是 krino 自写（Rust），不复用 con-ron 的 `con-ron-core`：复用会让分析器与 con-ron 共享读取器，读取器的缺陷会同时影响两者。代价是多一个要跟格式升级的读取器；用对照测试（下文）控制。
- **流式与内存。** 导出可达数百 MB；分析器只需常量表与表达式的引用关系，不需要完整的项，内存可以比检查器小得多。研究的估计：内存与闭包的表达式结点数成正比，常数小于检查器。
- **冒名的标准公理。** `leanchecker --from-export` 从空环境开始，导出里写 `axiom propext : False` 也会被重放；所以“是不是标准公理”必须按名字加类型摘要判定。con-ron 内置钉住的基础块（`Eq`、`Nat`、`Empty`、`False`、`Quot`，`OVERVIEW.md` §1，已核对），对标准公理类型的处理研究推断同样钉住，但未逐条核对，所以 krino 自己核。
- **与 con-ron 的冗余。** 在默认策略下，“公理只含三条标准公理”同时由 con-ron 的内置规则（否则拒绝作答）与分析器保证，两者互为独立实现；分析器的独有价值在于“列出是哪些”与非默认策略下的报告。
- **规模。** 读取器约一千行，可达与分类约数百行，测试另计。导出格式升级时读取器要同步（E19）。

**验证方法**

- **对照测试。** 同一导出，分析器的公理集合与 Lean 前端的 `collectAxioms`（在一个受控的测试进程中，对未篡改的样例）比较：前者应是后者的超集，差异只能来自递归子规则；对每个差异人工确认。
- **与 con-ron 的一致性。** 冻结样例与 arena 子集上，con-ron 接受当且仅当分析器的非标准集合为空、且没有 `partial`（推断的关系，用测试确认）。
- **负例。** 上文五个，加：公理藏在嵌套归纳类型的构造子里、藏在 `Quot` 的使用里、名字带 `_native` 的手写公理、`sorryAx` 只在依赖中出现、目标名不存在、目标是 `def`。
- **模糊测试。** 对读取器做格式感知的模糊测试（随机删行、改编号、造环），性质是“不崩溃、不报接受以外的成功”，悬空与环都报错。
- **验证等级**按 Z04；研究的推荐是分析器作为逻辑可信基的一部分（S12），要求单元、性质与对照三类测试都有。

**版本落点**

0.1、0.4（照代码目录）。0.1 在主机上完成分析器与负例；0.4 在设备的 PF-K worker 中运行。研究推导相同；分析器只需 Rust `std`，设备上可与 S04 同时（0.3）以组件测试运行，代码目录没有给 0.3 部分，研究不另加。

**风险**

- **分析器是单一实现。** 在非默认策略（相对于假设）下它没有独立的第二实现；它漏报一条公理，记录就少列一条假设。缓解：对照测试与负例；默认策略下有 con-ron 兜底。
- **格式升级。** 3.2.0 的新字段可能改变可达关系的定义（例如归纳类型的特性标志）；E19 演练时同步。
- **名字的稳定性。** `_native` 名字的形状是上游实现细节，可能改变；分类只用于报告，放行永不依赖名字。

### S08 陈述对照

**功能描述**

比较陈述侧与证明侧导出中每个目标定理的类型及其引用的定义，确认“被检查的定理恰是用户写下的陈述”；同时由 PF-K 从导出渲染命题文本，写进记录。

1. **比较的对象。** 对每个目标 T：陈述侧中 T 是洞（定理的值是 `sorry`，或在做法 (b) 中是公理），证明侧中 T 是定理；要求 T 在两侧的类型相同（允许层级参数改名），并且类型中出现的每个常量，连同其传递引用（定义的类型与值、归纳类型的完整块），在两侧都是“同一常量”：同名、同种类、同类型，定义同值。这与 con-ron `--compare` 的规则一致：“are accepted when the solution holds a constant of the same name and type, up to the names of its level parameters, and everything that type reads is the same constant in both”（`OVERVIEW.md` §2.1，已核对）。
2. **两个实现。** 研究的推荐：krino 的分析器（S07 的读取器）实现一份比较；另以 con-ron `--compare -- statement.ndjson proof.ndjson` 作第二实现，它有机器检查的定理 `main_compare_json_model`：退出 0 时“the challenge file has a model”（con-ron `proof/ConRon/MainTheorem.lean`，`74a7683f`，经 GitHub API 读取，已核对）。两者都通过才算陈述对照通过；不一致即出错并登记发现。默认策略下 `--compare` 对非标准公理同样拒绝作答，届时只剩 krino 的实现，结论标“单一实现”。
3. **渲染命题文本。** PF-K 从证明侧导出把每个目标的类型渲染成文本：全名、不用记号、显式写出隐式参数，长度有上限，超出时截断并附类型摘要。这份文本不受源码中记号、宏与 `notation` 的影响，是用户审阅“命题本身对不对”的依据；PF-C 给出的带记号的漂亮打印另存，标明“来自 PF-C，未经核对”。
4. **能挡住与挡不住的。** 挡得住“证明侧换了命题”：证明过程中的元程序改写、注入同名常量、替换陈述用到的定义。挡不住“陈述本身写错”：用户写错了命题、或依赖中的恶意元程序同时影响两侧的展开（S02 的风险）。后者只能由人审阅，参考手册与社区讨论都把误形式化列为剩余问题（调研报告，已核对）。

明确不做：不判断两个不同的陈述是否逻辑等价（只比结构相同）；不比较证明；不替代学习活动中由教师给出的题面（I11 用 S02 的做法 (c)）。

**示例**

```text
目标 Demo.t2 : ∀ n : Nat, n + 0 = n
  陈述侧：Demo.t2 的类型 forall (n : Nat), @Eq Nat (@HAdd.hAdd Nat Nat Nat (@instHAdd Nat instAddNat) n 0) n
  证明侧：同上；类型读到的 Nat、Eq、HAdd.hAdd、instHAdd、instAddNat … 两侧相同
  → 陈述对照通过（krino 实现与 con-ron --compare 都通过）
  记录中的命题文本：上面一行（渲染自导出）

负例 1：证明中的策略在环境里另加了一个 instAddNat'，并让证明侧的 Demo.t2 引用它
  → 两侧类型读到的常量不同，不通过
负例 2：证明侧的 Demo.t2 被元程序替换为 ∀ n, n = n 的证明
  → 类型不同，不通过
负例 3：用户把命题写成 ∀ n : Nat, n + 0 = 0 + n（与本意不同但可证）
  → 陈述对照通过；只能由用户读命题文本发现（这是“挡不住”的一类）
负例 4：陈述侧展开失败
  → 陈述对照“未执行”，验收不满足
```

（类型的渲染形式是示意；实际文本的格式由 krino 定，不是 Lean 的输出。）

**理论基础**

- **挑战与解答的语义。** comparator 与 con-leche 的 `--compare` 把陈述侧当挑战、证明侧当解答；con-leche 的主定理说的是挑战有模型，“the conclusion of the theorem says nothing about the solution … the solution is what allows the checker to *accept* the challenge, but it does not and must not affect what the challenge *means*”（con-leche README，已核对）。krino 借用这一语义：记录的“命题”是陈述侧的定理类型，证明侧只用来让它成立。
- **结构相等。** 在同一常量表中，表达式按哈希共享后，结构相等可以按结点编号比较，线性时间；con-ron 把两份输入读进同一存储，“so ‘the same’ is a handle comparison”（`OVERVIEW.md` §2.1，已核对）。
- **为什么还要比较引用的定义。** 只比类型的文字不够：同名的定义在两侧可以有不同的值（例如证明侧的环境里 `Demo.f` 被换成另一个定义），命题的含义随之改变；所以要比较类型读到的一切，直到基础常量。
- **误形式化。** 形式命题与非形式意图的一致不能被机器检查，只能靠审阅与测试（例如在小例子上求值）；社区把它列为非对抗场景下最大的问题（Zulip“Standards for Lean proofs of unsolved problems”中的意见，调研报告，已核对）。

**实际应用**

- **`lake comparator`**：比较挑战与解答中列出的定理及其用到的定义（comparator README 的 Internals，调研报告，已核对）；配置要列 `theorem_names`。
- **con-leche 与 con-ron 的 `--compare`**：不需要列名，所有公理与 `:= sorry` 的声明都是洞，有一致性定理覆盖（已核对）。
- **SafeVerify**：比较目标与提交的 `.olean`，同样只比结构（调研报告，已核对）。
- **竞赛评测**：题面（陈述）由出题方写，判定只检查提交的证明是否证明了同一陈述（AIMO 与 comparator 的来历，调研报告，已核对）。
- **Lean infoview 与 `#check`**：显示带记号的类型；记号可以被重新定义，krino 的命题文本因此另由 PF-K 渲染。

**接口与结果**

```rust
struct StatementCheck {
    target: LeanName,
    statement_type_digest: Digest, proof_type_digest: Digest,
    krino_impl: CompareOutcome, con_ron_compare: Option<CheckerRun>, // 后者在拒绝作答时为 Declined
    rendered: BoundedText, rendered_truncated: bool,
    pfc_pretty: Option<BoundedText>,        // 标明未经核对
}
enum CompareOutcome {
    Match,
    TypeDiffers { first_diff: PathInType },
    ReferencedConstDiffers { name: LeanName, aspect: Aspect }, // 种类、类型或值
    MissingInStatement(LeanName), NotAHole(LeanName),
    NotExecuted(StatementError),            // 来自 S02
}
```

陈述对照的结论进入 S09：只有每个目标都是 `Match`（且第二实现没有给出不同结论）才算通过。

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：另有陈述对照。
- S02（陈述侧导出）、S03（两份都封存）、S07（读取器）、S04（con-ron 二进制，用于 `--compare`）。
- 调研报告的 comparator 做法与推断。

**工程要点**

- **两份导出读进同一表。** 按名字建两张表，再对目标的类型做并行遍历；遇到不同即停，报告第一处差异（路径与常量名）。
- **层级参数改名。** 比较时把两侧的层级参数按位置对齐，不按名字。
- **渲染。** 渲染器只用导出中的名字与结构，写出全名与显式参数；Unicode 名字照原样，控制字符与不可见字符按 con-ron 的做法转义（`OVERVIEW.md` §2.2 的渲染规则，已核对），防止通过命题文本伪装终端或界面内容。
- **成本。** 两份导出都要读；陈述侧通常与证明侧同量级（依赖相同，少了证明体），所以 S08 使 PF-K 的读取量大约翻倍。con-ron `--compare` 要把两份导出都检查一遍，时间约为一次检查的两倍。研究的推荐：主机 0.1 两种实现都跑；设备上 con-ron `--compare` 是否每次都跑，按 Z01 的测量与 Z02 的预算定。
- **规模。** 比较与渲染约数百行；测试另计。

**验证方法**

- **对照测试。** krino 的实现与 con-ron `--compare` 在冻结样例与负例上结论一致。
- **负例。** 上文四个，加：陈述侧多一个目标、证明侧缺一个目标、同名常量在两侧种类不同（`def` 对 `opaque`）、只差层级参数名（应通过）、陈述用到的归纳类型在证明侧多一个构造子。
- **性质测试。** 对随机生成的小环境，比较结果对两侧交换是对称的（除洞的要求外），对相同输入总是通过。
- **渲染测试。** 含控制字符、双向文字与超长名字的类型，渲染结果不含未转义的控制字符，超长时截断并附摘要。

**版本落点**

0.1、0.4（照代码目录）。0.1 在主机上做两种实现与负例；0.4 在设备的 PF-K worker 中运行，并接上文档中的陈述单元。研究推导相同。

**风险**

- **使用者误以为“对照通过”就是“命题正确”。** 这是标示问题，由 I02、I03 的措辞与记录面板（I07）处理；本代码保证命题文本在记录中显眼地给出。
- **陈述侧的生成办法**（S02）未定，影响本代码在 0.1 能覆盖哪些单元。
- **`--compare` 的成本。** 若设备上跑不起两份完整检查，第二实现只能在主机或抽样运行，结论标“单一实现”。

### S09 验收策略

**功能描述**

把检查结论、公理报告与陈述对照折算成验收结论的规则，以及这些规则由谁定义、能怎样改。krino 范围页 :108「"Proof passed" appears only when an explicit acceptance policy is met.」；负责人已定（krino 第 4 题，2026-12-08）：默认验收策略只认三条标准公理。

1. **默认策略 v0（研究的推荐，落实第 4 题）。** 对一次检查的每个目标定理，以下各条都成立才算“满足”：
   - P1 封存件完整：S03 的摘要核对通过，版本头被 S01 接受，钉住的检查器组合齐全（S06）。
   - P2 两个指定检查器都接受（S06 的合成结论为“接受”）。
   - P3 公理集合是 `{propext, Classical.choice, Quot.sound}` 的子集，且三者的类型摘要等于钉住值（S07）。
   - P4 没有未完成项（R(T) 不含 `sorryAx`）。
   - P5 没有原生求值公理（R(T) 不含 `_native` 公理）。
   - P6 陈述对照通过（S08），即每个目标都是 `Match`。
   - P7 分析器与检查器之间、两种陈述对照实现之间没有不一致。
   其中 P4、P5 在逻辑上被 P3 蕴含（`sorryAx` 与 `_native` 公理都不在三条之中），仍单列，是为了不满足时给出分开的理由（“含 sorry”与“用了原生求值”对使用者的含义不同）。
2. **只能收紧。** 策略之间有一个“更严”的偏序：放行的公理是子集、要求的检查器是超集、各项布尔要求只增不减、要求的平台只升不降（主机 → 设备）。研究的推荐：文档设置与受限使用模式只能选择比默认更严的策略；任何人都不能在“满足”的意义上放宽默认策略。放宽的需要（例如用户自己的公理）只走 S11 的“相对于所列假设成立”，它永不显示为“证明通过”（I02）；负责人已定设立这一结论（krino 第 25 题，2026-12-08）。
3. **谁定义。** kosmo 的研究把这一题留给 krino 立项：`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:810`「验收策略由谁定义（krino 的配置、文档的设置还是系统策略）未写定，要在 krino 立项时决定。」。研究的推荐：三层，取最严者。(i) krino 定义默认策略与一组命名的更严策略（例如“构造性”：不许 `Classical.choice`），随 krino 版本发布，设备上随只读映像交付；(ii) 文档的设置可以从 krino 的命名策略中选一个；(iii) 受限使用模式由 krepi 的策略与会话服务传入一个策略要求（例如考试时“不许任何非标准公理且不许运行程序”），krino 取三者中最严的。用户写自定义规则的能力不在 1.0 之前。三层的划分是推荐默认“验收策略由谁定义”，负责人已接受（krino 第 29 题，2026-12-08）。
4. **策略的身份。** 每个策略有名字与版本；记录写所用策略的名字、版本与摘要（S10）。策略的内容是数据，判定代码对所有策略相同。
5. **主机的措辞。** 主机上没有文档服务与认证端点，“证明通过”永不出现（I02 定措辞）；策略照常计算，主机上的“满足”只写作“满足默认策略 v0（主机，未经文档服务核对）”一类的文字，措辞归 I02。

明确不做：不显示（I02、I03）；不定义受限模式本身（krepi 的策略服务与 kosmo 的 H10）；不判断学习活动的评分（I11：参考答案或评分不是形式证明，krino 范围页 :112–:114）。

**示例**

```text
样例 A：两者接受，公理 {propext}，无 sorry、无 _native，陈述对照通过 → 满足（默认 v0）
样例 B：同 A，但文档选了“构造性”策略，公理含 Classical.choice → 不满足（理由：Classical.choice 不在放行集合）
负例 1：含 sorry → 不满足（P4：未完成项 Demo.t4）；同时 P3 不满足，理由分列
负例 2：native_decide → 不满足（P5：L._native.native_decide.ax_1_1）；可进“相对于所列假设成立”
负例 3：用户声明 axiom choice' 并使用 → 不满足（P3）；可进“相对于所列假设成立”，假设列出 choice'
负例 4：文档设置试图放行 choice' 以显示“通过” → 拒绝该设置（策略只能收紧）
负例 5：程序运行返回 true、CAS 化简成功、编译成功 → 与验收策略无关，从不进入“满足”（Y07）
```

**理论基础**

- **机制与策略分离。** 检查器与分析器给出事实（接受与否、用了哪些公理），策略把事实映射成结论；策略可以按场合不同而机制不变。kosmo 共用约定把它列为共同的理论基础（`koine@5e653aa1:docs/research/kosmo-target-foundations.md` 的“机制与策略分离”一节）。
- **单调性。** 若策略只能在偏序上收紧，则“在某策略下满足”蕴含“在默认策略下满足”；记录在默认策略下的含义不会因文档设置而被削弱。这使“证明通过”的含义在整个系统中一致。
- **三条标准公理。** `propext`、`Classical.choice`、`Quot.sound` 是 Lean 标准库的公理，Mathlib、comparator 的默认与参考手册都只许这三条（调研报告，已核对）；con-ron 与 con-leche 也只接受这三条（事实核验）。默认策略与上游的共识一致。
- **`sorry` 与原生求值不同类。** `sorry` 是未完成；原生求值是“相信编译器、运行时与全部 `implemented_by`、`extern` 替换”（调研报告，已核对 API 文档）。两者都不能算证明，但前者是“还没证”，后者是“证明依赖额外的可信基”，理由要分开写。

**实际应用**

- **Lean 参考手册的梯子**：日常诚实使用时蓝勾加 `#print axioms` 足够，可能是恶意的证明用 `comparator --paranoid`（调研报告，已核对）。krino 的默认策略对应梯子的顶层，但以 krepi 的受限 worker 代替沙箱。
- **Mathlib**：禁用 `native_decide`（`DeprecatedSyntaxLinter.lean:31–33`，调研报告，已核对）。
- **krepi 的证明门**：按类别放行公理，原生判定出现即失败除非登记（`koine@5e653aa1:plans/krepi.md:264`，已核对）；它的放行集合比 krino 的默认宽（多了登记的 Aeneas 公理），因为对象不同，两者分别验收（krino 范围页 :28–:33）。
- **SafeVerify 与竞赛评测**：只许三条标准公理、不许 `partial` 与 `unsafe`（调研报告，已核对）。
- **kosmo 的研究草图**：`policy: Met | NotMet(reasons)`，“通过”只出现在 `Checked(Met)` 且记录经文档服务核对过的情形（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:803`）。

**接口与结果**

```rust
struct AcceptancePolicy {
    name: String, version: u32,              // "krino.default", 0
    allowed_axioms: BTreeSet<LeanName>,      // 默认 {propext, Classical.choice, Quot.sound}
    require_checkers: BTreeSet<CheckerName>, // 默认 {con-ron, lean-kernel}
    forbid_admitted: bool, forbid_native: bool,
    require_statement_match: bool,
    admit_relative: bool,                    // 是否给出“相对于所列假设成立”（受限模式可关，S11）
    require_platform: Platform,              // Host | Device；“证明通过”另要文档服务核对（I02）
}
fn stricter_or_equal(a: &AcceptancePolicy, b: &AcceptancePolicy) -> bool; // a ⊑ b
fn effective(default: &AcceptancePolicy, doc: Option<&AcceptancePolicy>,
             restricted: Option<&AcceptancePolicy>) -> Result<AcceptancePolicy, PolicyError>;
enum PolicyError { Loosens { field: &'static str }, Unknown(String) }
enum Acceptance { Met, NotMet(Vec<Reason>), HoldsRelativeTo(Vec<Assumption>), NotEvaluated(Why) } // 见 S11
```

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：默认验收策略只认三条标准公理。
- S06、S07、S08 的结果；S11 的状态模型；I02 的显示规则。
- 0.4：文档设置（G01、G03 的文档表示）、受限使用模式（krepi 的策略与会话服务，krino 范围页 :67、:128–:130；CAP-19）。

**工程要点**

- **判定是纯函数。** 输入事实与策略，输出验收结论与理由列表；理由的顺序固定（P1 到 P7），便于界面与测试。
- **策略文件。** 研究的推荐是一种小的声明式数据（JSON 或 TOML），随 krino 版本发布，带摘要；不引入表达式语言。
- **收紧的核对。** `effective` 先核对文档与受限模式的策略都比默认更严，再取最严；不满足即拒绝该策略、沿用更严的一方并报告。
- **平台的要求。** “证明通过”要求设备上的检查与文档服务的核对（I02）；策略中只写平台，核对状态由文档服务给出（J09）。
- **规模。** 判定与收紧约数百行；策略数据很小。

**验证方法**

- **表驱动测试。** 每条 P 的满足与不满足，各组合的理由列表。
- **单调性的性质测试。** 对随机生成的策略对 a ⊑ b 与随机事实，a 下满足蕴含 b 下满足。
- **负例。** 放宽的文档设置、未知策略名、受限模式比文档更宽（取更严者）。
- **与 S11 的组合表一致。** 两张表同时作 1.0 冻结的金样。

**版本落点**

0.1：默认策略 v0 部分；0.4：文档与受限模式部分；1.0：冻结部分（照代码目录）。研究推导相同。

**风险**

- **“相对于所列假设成立”被误读为通过。** 由 I02、I03 的显示规则挡住；本代码保证它永远不是 `Met`。
- **策略过严影响可用性。** 默认策略不许任何自定义公理，使用自定义公理的教学或研究用法只能得到相对状态；这是第 4 题的取向，研究不建议放宽。
- **定义者。** 三层的划分是推荐默认，负责人已接受（krino 第 29 题），写进立项 ADR 的“默认”表，以后可逐条否决；被否决时 0.4 的设计随之改。

### S10 检查记录的字段与绑定

**功能描述**

规定每次检查产出的检查记录：写什么字段、绑定什么摘要、怎样规范化与取摘要。krino 范围页 :65「Each check result records the checker, the logic and its version, an environment digest, the proposition, its dependencies, the axioms and assumptions, any unfinished (admitted) items, the library versions and the resources used.」；:101–:104「The conclusion is bound to the proposition, the source, environment and artifact digests, the checker and logic versions, and the axioms and unfinished items.」。

字段（研究的推荐，v0）：

1. **身份与模式。** 记录格式名与版本（`krino.check-record/0`）、记录标识、产出时间、平台（主机未隔离或设备）、krino 版本。
2. **请求。** 单元、源版本、源码摘要、目标定理名单、请求者（作业标识）。
3. **环境。** Lean 版本与 githash；原生端口的构件清单摘要（端口保留上游 githash，负责人已定，krino 第 21 题，githash 区分不了官方发行与端口）；依赖锁定摘要（`lake-manifest.json` 的 SHA-256）与依赖包名单（名字、来源、锁定修订）；库版本（核心库 `Init`、`Std`、`Lean` 即工具链版本，另列 Mathlib 等的修订）；工程选项摘要（影响展开的选项，如 `maxHeartbeats`）。
4. **封存。** 封存摘要与清单（S03）：两份导出的 SHA-256、字节数、版本头（导出器、格式版本）。
5. **检查器。** 两个检查器各一项：名字、上游提交、二进制 SHA-256、构建变体、参数、退出码、裁决行、结论、资源；合成结论；钉住表的版本与行（S04–S06）。
6. **命题。** 每个目标的类型摘要、PF-K 渲染的命题文本（有界）、PF-C 的漂亮打印（标明未经核对）、陈述对照的两种实现的结论（S08）。
7. **公理与假设。** 每个目标的标准公理、其他公理（含冒名标志）、未完成项、`_native` 清单、`partial` 定义（S07）。
8. **策略与结论。** 所用策略的名字、版本与摘要；检查结论与验收结论（S11）及理由。
9. **资源。** 每一阶段（导出、封存、两个检查器、分析器、对照）的墙钟、CPU 时间、峰值常驻内存与线程数；预算与是否触限（J05）。
10. **可信基。** 指向本版的可信基声明（S12）的版本与摘要，另列本次特有的假设（如 `_native` 公理所依赖的编译器与运行时）。
11. **绑定。** 记录摘要：对规范化的记录（不含本字段与文档服务的核对字段）取 SHA-256。0.4 起文档服务在核对时追加：核对的端点标识、文档版本、核对时间与结论（J09）；这些字段由文档服务写，不由 PF-K 写。

范围页的要求与字段的对应（研究的整理，供 1.0 冻结时逐项核对）：

| 范围页的要求 | 出处 | 记录中的字段 |
| --- | --- | --- |
| checker 与逻辑及其版本 | krino 范围页 :65、:103 | 第 5 项的两个检查器；第 3 项的 Lean 版本与 githash；逻辑写作“Lean 类型论加所列公理” |
| 环境摘要、库版本 | krino 范围页 :65 | 第 3 项的锁定摘要、依赖包名单与库版本 |
| 命题 | krino 范围页 :65、:102 | 第 6 项：类型摘要与 PF-K 渲染的文本 |
| 依赖 | krino 范围页 :65 | 第 3 项的依赖包名单；第 4 项的闭包导出摘要 |
| 公理与假设、未完成项 | krino 范围页 :65、:103–:104 | 第 7 项 |
| 资源 | krino 范围页 :65 | 第 9 项 |
| 源码、环境与产物摘要 | krino 范围页 :102–:103 | 第 2、3、4 项 |
| 显式的验收策略 | krino 范围页 :65、:108 | 第 8 项 |
| 阶段合并的实际可信基 | krino 范围页 :117–:119 | 第 10 项引用的 S12 声明 |

一次检查可以有多个目标定理：第 6、7 项按目标逐个给出，第 8 项给出每个目标的验收结论与整份记录的汇总（S11 的汇总规则）。记录的大小主要来自命题文本与名单，研究的估计是每个目标数 KB，远小于封存件；记录随文档保存，封存件可以按 S03 的保留策略清理。

明确不做：不定义记录在文档中的值表示（G03）、面板的显示顺序（I07）与陈旧的去向（S13）；不签名（来源由认证端点说明，krino 范围页 :106–:107「The authenticated identity shows only where a result came from, not that its logic is sound.」）。

**示例**

```text
krino.check-record/0  id=r-0091  platform=host-unisolated  krino=0.1.0
request:   unit=u7  source_version=13  source_sha256=c3…  targets=[Demo.t1, Demo.t2]
env:       lean=4.36.0 githash=e5…  lock_sha256=d4…  libs=[Init/Std/Lean 4.36.0]
seal:      seal_digest=f6…  proof=a1…(18.2 MB)  statement=b2…(17.9 MB)  format=3.1.0
checkers:  con-ron cb54c9a sha256=… exit 0 accepted 1873 declarations
           leanchecker-paranoid 4.36.0 sha256=… exit 0 accepts
           combined=Accepted  pin_table=v1 row 4.36.0
proposition: Demo.t2 type_digest=… text="forall (n : Nat), @Eq Nat (...) n"
             statement_match: krino=Match, con-ron --compare=accepted
axioms:    Demo.t1 {}；Demo.t2 {}；admitted {}；native {}；other {}
policy:    krino.default v0 sha256=…  acceptance=Met
resources: export 3.1 s / 410 MiB；con-ron 0.9 s / 120 MiB；kernel 6.8 s / 300 MiB …
tcb:       krino-tcb/0 sha256=…
record_digest: 9a…
负例：同一记录在主机上产出，却被当作设备证据提交给文档服务 → 文档服务按 platform 字段拒绝（J09）
```

（数字是示意，不是测量结果。）

**理论基础**

- **绑定与可复查。** 记录把结论与产生结论的全部输入的摘要放在一起；任何输入改变，绑定即失效（S13）。认证的来源加内容摘要，使文档服务能拒绝“自称已验证”的结果：krino 范围页 :104–:106「The document service checks the pre-bound checker endpoint and the digests and never accepts a result that a process marks as verified by itself.」。
- **规范化。** 同一记录的摘要必须与序列化细节无关；研究的推荐是 JSON 加 RFC 8785（JCS）规范化，与 koine 台账导出所用的规范化相同（`koine@5e653aa1:docs/decisions/0078-koine-table-spec.md` 决策 9 的做法，只借其规范化方法，不借其格式）。
- **记录不是证明。** 记录说明“在这些输入、这些检查器、这条策略下得到这个结论”；它的可信度来自 S12 声明的可信基，而不是记录本身。

**实际应用**

- **Lean Kernel Arena 的 `results.json`**：每个测试与每次运行记导出摘要、Lean 版本与 githash、检查器修订、结论与时间内存（调研报告，已核对）。
- **krepi 的门收据**：写入 `leanchecker` 的版本与公理审计结果（`koine@5e653aa1:plans/krepi.md:264`）。
- **in-toto 与 SLSA 的来源证明（provenance）**：把构建步骤的输入、输出摘要与执行者写成可验证的声明（检索摘要）；krino 的记录是同类的“检查来源”，但不含签名。
- **kosmo 的研究草图** `CheckRecord { checker, logic, logic_version, env_digest, proposition, deps, axioms, admitted, libraries, resources, policy, verified_by_document_service }`（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:798–799`）：本代码的字段是它的展开，两个检查器替代单个 `checker`，`verified_by_document_service` 对应第 11 项中文档服务追加的字段。对应关系作为 IF-25 证明一份 v0 的输入交 I04。

**接口与结果**

```rust
struct CheckRecord {
    format: &'static str,                 // "krino.check-record/0"
    id: RecordId, created: Timestamp, platform: Platform, krino_version: String,
    request: RequestPart, env: EnvPart, seal: SealManifest,
    checkers: [CheckerRun; 2], combined: CheckConclusion, pin: PinRef,
    propositions: Vec<StatementCheck>, axioms: Vec<AxiomReport>,
    policy: PolicyRef, acceptance: Acceptance,
    resources: Vec<StageResources>, tcb: TcbRef,
    record_digest: Digest,               // SHA-256(JCS(本记录去掉 record_digest 与 doc_service))
    doc_service: Option<DocServiceCheck>, // 0.4 起由文档服务追加
}
```

**前置条件**

- 负责人已定（krino 第 5 题，2026-12-08）：六版，1.0 配 krepi 1.0；“1.0 冻结记录格式”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。
- S01–S09、S11、S12 的结果；J05（资源）；W03（锁定摘要）。
- 0.4：krepi 文档服务的核对（AP11 在 0.8，`koine@5e653aa1:plans/krepi-target-codes.md:620`）、J09；kosmo 编程与证明版的 U08 读记录（kosmo 一侧的消费）；G03 定记录作为文档值的表示，IF-12 的补登归 G03。

**工程要点**

- **一处产出。** 记录只由 PF-K 的驱动在检查结束时一次性产出；中间状态不写记录（作业状态归 J03）。
- **有界。** 命题文本、裁决行与名单都有上限，截断处标明并附摘要（J07）。
- **兼容。** 0.x 期间记录格式可以改，每次改动加格式版本；1.0 冻结后只能加可选字段（读者忽略不认识的字段，但记录摘要按全部字段算）。
- **主机与设备的区分**写在 `platform`，不可省略。
- **规模。** 记录结构、规范化与摘要约数百行；最大的工作是与 IF-25（I04）、G03 对齐。

**验证方法**

- **金样。** 冻结样例的完整记录（去掉时间与资源这类不确定字段后）逐字节比较。
- **规范化测试。** 字段次序打乱、空白不同的同一记录，摘要相同；任一字段改变，摘要改变。
- **负例。** 缺字段、格式版本不认识、主机记录冒充设备记录、检查器摘要与钉住表不符。
- **往返。** 记录序列化后再读回，等价。

**版本落点**

0.1：记录 v0 部分；0.4：经文档服务核对部分；1.0：冻结部分（照代码目录）。研究推导相同。

**风险**

- **字段过多或过少。** 过多使记录臃肿、界面难读；过少使复查不可能。以“能否只凭记录与封存件重验”为准，界面上的取舍归 I07。
- **与 kosmo 的形态不一致。** IF-25 证明一份由 krino 规定、kosmo 会签（负责人已定，krino 第 10 题，2026-12-08）；记录字段的改动要同步 I04。
- **隐私。** 记录含源码摘要与命题文本，不含源码本身；随文档共享时，命题文本会随之暴露，这是预期行为。

### S11 检查结论与验收结论的状态模型

**功能描述**

把一次检查的结果建模为两种分开的结论，再给出两者的组合表，供 I03 的状态词汇与显示表使用。krino 范围页 :81 把证明检查的成功定义为“The designated checker accepts, with the allowed axioms and assumptions and any unfinished items recorded”；:108 把“证明通过”定义在显式验收策略上：前者是检查结论，后者是验收结论。

1. **检查结论（S06 的合成结果）。** 接受、拒绝、拒绝作答、出错四种。出错细分：封存件不可用（S03）、导出不可检查（S01）、检查器出错（用法、格式坏、被杀、超时、内存耗尽、未运行）、分析器出错（悬空、格式坏、与检查器不一致）。
2. **验收结论（S09 的判定结果）。** 满足；不满足（附理由列表）；相对于所列假设成立（附假设列表）；未评估（检查结论为出错时）。
3. **“相对于所列假设成立”的条件（负责人已定设立这一结论，krino 第 25 题，2026-12-08；条件照选项文字）。** 只在以下全部成立时给出：官方内核接受；con-ron 拒绝作答且原因是非标准公理（不是资源上限，也不是 `partial`）；分析器列出的非标准公理恰好解释 con-ron 的原因（S07 的一致性核对）；没有未完成项；陈述对照通过。假设列表 = 其他公理加 `_native` 公理，每条带名字与类型摘要（`_native` 另写其依赖的编译器与运行时，S12）。它永不显示为“证明通过”，措辞与样式归 I02、I03；受限模式可以关掉它（第 7 条）。第 25 题的选项文字：“只在官方内核接受、con-ron 因非标准公理拒绝作答、分析器列全假设时给出；受限模式可关掉”。
4. **陈旧。** 陈旧是叠加在两种结论上的第三个维度（当前或陈旧，附原因），由 S13 判定；陈旧的记录不改写其结论。
5. **唯一终态。** 一个检查作业只产出一份记录、一对结论；取消的作业不产出记录（J03）。运行中的状态（排队、导出中、检查中）是作业状态，归 J03，不是本模型的值；本模型只描述作业的终态。
6. **多个目标的汇总（研究的推荐）。** 检查结论对整份封存件只有一个（检查器检查整份导出）；验收结论按目标逐个给出，整份记录的汇总取最弱者：全部目标都满足才汇总为满足；有任何一个不满足即汇总为不满足；其余目标都满足、只有相对状态时汇总为相对状态。界面可以逐个目标展开（I07），但“证明通过”只按汇总显示（I02）。理由是一个单元的定理常互相引用，局部的“通过”容易被误读为整个单元通过。
7. **与受限模式的关系。** 负责人已定（krino 第 25 题）受限模式可以关掉这一结论：受限使用模式（例如考试）通过 S09 的策略要求把相对状态也折算为不满足（策略中 `admit_relative = false`）。研究的推荐是考试一类的模式默认关，避免“相对于假设成立”在评分场合被误读。
8. **与其他能力的状态分开。** 范围页 :78–:83 把展开、检查、编译、运行定为四种能力，各有成功的含义；本模型只是“证明检查”这一行的展开。程序运行返回 `true`、编译成功、展开完成都不产生检查结论，更不产生验收结论（krino 范围页 :111–:112「"program ran" and "proposition verified" never share a status」；Y07）。

组合表（行是检查结论；“满足”只出现在一行）：

| 检查结论 | 可能的验收结论 | 说明 |
| --- | --- | --- |
| 接受 | 满足；不满足（理由） | 接受时 con-ron 已保证只有三条标准公理、没有 `sorry`；不满足的理由只能是 P6、P7 或文档所选的更严策略（P1 不成立时检查器根本不运行，结论是出错） |
| 拒绝 | 不满足（理由：被某检查器拒绝） | 有分歧时另有发现 |
| 拒绝作答 | 相对于所列假设成立；不满足（理由） | 前者的条件见第 3 条；资源上限、`partial` 一类原因只能不满足 |
| 出错 | 未评估（原因） | 不显示任何“满足”或“不满足”，只显示出错与重试 |

**示例**

```text
(接受, 满足)              → I02 在设备且经文档服务核对时显示“证明通过”
(接受, 不满足[陈述对照不通过]) → 检查器接受了一个与陈述不同的定理
(拒绝, 不满足[con-ron 拒绝])
(拒绝作答, 相对于假设成立[choice' : ∀ α, Nonempty α → α]) → 永不显示“证明通过”
(拒绝作答, 不满足[资源上限 Native])
(出错, 未评估[封存件损坏])
负例：(出错, 满足) 是非法组合，构造它的代码路径不存在（类型上排除）
```

**理论基础**

- **结论与解释分离。** 事实（检查器的输出）与解释（策略下的意义）分层，前者可以被多种策略复用，后者可以随场合不同而事实不变；kosmo 的研究也区分“检查完成”与“证明通过”（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:818`「“运行完成”“编译完成”“检查完成”与“证明通过”各有一种样式」）。
- **三值以上的结论。** 外部检查器普遍有“拒绝作答”这一结论（Kernel Arena 的退出码 2，调研报告，已核对）；把它压成“拒绝”会丢失“输入合法但不被支持”的信息，压成“接受”则不健全。
- **代数数据类型排除非法状态。** 用和类型表示两种结论的合法组合，非法组合在类型上不可构造；组合表就是类型的定义。

**实际应用**

- **Kernel Arena**：结论分接受、拒绝、拒绝作答与超时或错误，测试另标“应接受”“应拒绝”“两者皆可”（调研报告，已核对）。
- **`lake comparator`**：退出码区分“起不来”（2）与“拒绝”（1）（lean4#14885，调研报告，已核对）。
- **Isabelle/PIDE 的状态标记**：区分“已处理”“未完成（sorry）”“出错”“仍在运行”（检索摘要）；Lean infoview 的“declaration uses `sorry`”警告也是“展开完成但未完成”的一种标示。
- **kosmo 的研究草图** `Status = Elaborated | Compiled | Ran(exit) | Checked(policy)`（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:800`）：本代码把 `Checked(policy)` 展开为两种结论；草图中没有拒绝作答与相对状态，需要在 IF-25 证明一份中补上（I04）。

**接口与结果**

```rust
enum CheckOutcome {
    Accepted    { acceptance: AcceptedAcceptance },   // Met | NotMet(reasons)
    Rejected    { by: Vec<CheckerName>, reasons: Vec<Reason> },
    Declined    { acceptance: DeclinedAcceptance },   // HoldsRelativeTo(assumptions) | NotMet(reasons)
    Error       { kind: CheckErrorKind },             // 验收未评估
}
enum Freshness { Current, Stale(Vec<StaleReason>) }  // S13
struct OutcomeView { outcome: CheckOutcome, freshness: Freshness, record: RecordId }
```

**前置条件**

- S06、S09（两种结论的来源）；S13（陈旧）；I03（状态词汇与显示表，与 kosmo 共用）。
- krino 范围页 :78–:83 的四种能力与各自的成功含义。

**工程要点**

- **模型放在记录 crate**，界面一侧只读它；kosmo 一侧经 IF-25 收到同一模型的序列化形式。
- **理由的词汇**是一张固定的表（P1–P7 加检查器与分析器的错误种类），带稳定的标识，供翻译与界面使用。
- **规模。** 模型与序列化约百行；价值在冻结与跨项目一致。

**验证方法**

- **穷举。** 对全部检查器结论、分析器结果与策略的组合，判定结果都落在组合表允许的格内；非法组合不可构造（编译期）。
- **金样。** 组合表本身是 1.0 冻结的金样，与 I03 的显示表逐行对照。
- **负例。** 资源上限导致的拒绝作答不得进入相对状态；含 `sorry` 的拒绝作答不得进入相对状态。

**版本落点**

0.1：模型部分；1.0：冻结部分（照代码目录）。研究补充：0.4 起模型经 IF-25 交 kosmo 显示，那一部分在 I03、I04 的 0.4 落点中。

**风险**

- **相对状态被误读。** 负责人已定设立（krino 第 25 题）；剩下的风险是误读为“基本通过”，由 I02、I03 的措辞与样式、永不显示为证明通过、受限模式可关三条挡住。
- **与 kosmo 的词汇不一致**会导致误导性显示；IF-25 的会签（负责人已定，krino 第 10 题，2026-12-08）是缓解。

### S12 可信基声明

**功能描述**

写明一个“满足”的检查结论依赖哪些东西是对的，分逻辑可信基与平台可信基两部分，按版本发布，记录引用它（S10 第 10 项）。krino 范围页 :98–:100「If the chosen proof system checks with native evaluation or extensions, that code and its extra assumptions belong to the declared logical trusted base and are checked separately.」；:115–:116「The checker's kernel is part of the logical trusted base. It is a different thing from the kernel of the casξ operating system.」；:117–:119「If the chosen proof system merges several stages, its actual dependencies and trusted base are recorded; three interface names do not make three isolated domains.」。

声明的内容（研究的推荐，v0）：

1. **逻辑可信基。**
   - **逻辑本身**：Lean 的类型论加三条标准公理是一致的（con-leche 的一致性证明在 ZF 加 Grothendieck 宇宙之下给出模型，con-leche README，已核对）。
   - **两个检查器的内核**：con-ron（con-leche 的一致性证明、Aeneas 翻译的忠实、rustc 与 Rust 标准库、分配器、驱动对文件快照的前提，`OVERVIEW.md` §8.2，已核对）与官方内核（C++ 内核、Lean 运行时、大整数库、把 `leanchecker` 编成 C 的 Lean 编译器与 C 编译器，调研报告，已核对）。合成规则要求两者都接受，所以一次误判需要两者同时出错（S06）；共有的是导出格式的语义。
   - **大数实现分开写（负责人已定开 GMP，krino 第 21 题，2026-12-08）。** 官方内核的 `Nat` 字面量与加速运算走 Lean 运行时的 `mpz`，开 GMP 时即 GMP（`lean4@611c117b:src/runtime/mpz.h:9–10`【已核实】），所以 **GMP 进官方内核的可信基**：设备上是 krino 为 krepi 目标构建的 GMP 6.3.0（版本、源码摘要、汇编档或通用 C 档、构建摘要，E05），主机与官方发行包是各自链入的那份 GMP。上游写明 6.3.0 以前的 GMP 能让 Lean 得出不健全的结果，并说“Independent kernels that do not depend on GMP will catch the unsoundness”（`src/CMakeLists.txt:309–313`、`:330–334`【已核实】）。con-ron 的大数是它自己的实现（Rust，不链 GMP，E13），另记一项，写明其来源与随 con-ron 的验证范围（con-ron `OVERVIEW.md` 的可信面表中有没有单列大数【未知】）。两种大数实现互相独立，所以一处大数缺陷要被两个检查器同时接受才会成为误判；声明逐项写两者，不合并成“大整数库”一项。
   - **krino 的可信代码**：S01 的版本头核对、S03 的摘要核对、S06 的合成、S07 的分析器、S08 的陈述对照、S09 的策略判定、S10 的记录产出。研究的推荐是把这些放在一个 crate 中，规模控制在数千行以内并单独审查。
   - **钉住数据**：接受表、钉住表、标准公理的类型摘要、默认策略。
   - **降险而非可信的部分**：导出器（在 PF-C，可能不诚实；陈述对照与命题文本降低其风险，但挡不住“陈述本身写错”与“依赖中的元程序同时影响两侧”，S02、S08）。
   - **额外假设（只在相对状态中出现）**：用户与库的公理逐条列出；每条 `_native` 公理意味着相信 Lean 编译器、运行时以及被求值程序中全部 `implemented_by` 与 `extern` 替换的正确性（调研报告，已核对 API 文档与手册），这些替换无法从导出中列出，只能写明其存在。
2. **平台可信基。**
   - **设备（0.4 起）**：krepi 的内核与执行权规则（PF-K 不持可执行内存的权利，ADR-0020 决策 7）、不可变交付（KM14）、Job 隔离 worker、文档服务对预绑定端点与摘要的核对（AP11、J09）、只读系统映像与签名包对检查器二进制的保护、硬件（Pi 5 或 CM5 的 CPU 与内存）。krepi 内核的规格与证明在 krepi，与 krino 分别验收（krino 范围页 :28–:33）。
   - **主机（0.1）**：主机操作系统与用户账户；没有隔离、没有不可变交付、没有认证端点。主机上的结论只是参考，不是设备证据（共同约定）。
3. **阶段合并的如实记录。** Lean 的前端在一个进程里展开并逐个调用内核，`Elab.async` 在命令行与语言服务器默认打开（调研报告，已核对）；这属阶段合并，前端里的“内核已接受”不算检查。krino 的检查只认 PF-K 中两个检查器的结论；声明写明：PF-C 的展开与导出在一个进程中（导出器与前端同属不可信），PF-K 的进程布局照 J01：一个小的协调进程持提交权、自己不解析导出，两个检查器与分析器（含陈述对照）各在一个无执行权的子进程中，协调进程只信子进程交回的有界结构化报告（按 J01 统一；研究复核之前写的是“分析器与对照在驱动进程中”）。主机上三类“进程”都是同一用户的普通进程。

明确不做：不论证 Lean 逻辑本身（引上游）；不论证 krepi 的隔离（引 krepi）；不在声明中写“已验证”一类的词（标签说明的措辞归 Z06）。

**示例**

```text
记录 r-0091（满足，设备，经文档服务核对）的可信基引用 krino-tcb/0.4：
  逻辑：Lean 类型论 + {propext, Classical.choice, Quot.sound}；
        con-ron cb54c9a（设备构建，系统 malloc，自带大数）与 leanchecker-paranoid 4.36.0
        （设备构建，GMP 6.3.0 arm64 汇编档，摘要 …）同时接受；
        krino-check 0.4.x 的驱动、分析器与对照
  平台：krepi 0.8 的 PF-K worker（无可执行内存权）、不可变交付、文档服务的端点核对
  降险：导出器在 PF-C；陈述对照两种实现通过；命题文本见记录
记录 r-0102（相对于假设成立）的额外假设：
  axiom choice' : ∀ α, Nonempty α → α
  L._native.native_decide.ax_1_1：相信 Lean 编译器、运行时与 L 求值时用到的 implemented_by/extern
负例：主机记录的可信基引用 krino-tcb/0.1-host，平台一栏写“无隔离”；
      把它写成“已在设备上检查”是错误（Z06 的标签说明规则同样禁止）
```

**理论基础**

- **最小可信基与可信路径。** 系统的保证只与其中必须正确的部分一样强；把必须正确的部分列出并压小，是证明助手（小内核）与操作系统（微内核）共同的原则（kosmo 共用约定的“可信路径与最小可信基”一节，`koine@5e653aa1:docs/research/kosmo-target-foundations.md`）。
- **de Bruijn 准则。** 证明对象可以被一个小而独立的检查器重新检查，使前端与策略不在可信基内（未核对具体文献，通行说法）。第 4 题的导出加双检查器把这条准则落到两个不同来源的检查器上。
- **两种“内核”。** 检查器的内核是一段类型检查代码，casξ 的内核是操作系统；前者的正确性由 Lean 的元理论与检查器的验证保证，后者由 krepi 的形式化保证，互不替代（krino 范围页 :28–:33、:115–:116）。
- **认证不等于正确。** 认证端点说明结果来自哪个进程，不说明逻辑正确（krino 范围页 :106–:107）；所以平台可信基保证“结论确实出自 PF-K 且输入未被篡改”，逻辑可信基保证“PF-K 的结论有意义”，两者缺一不可。

**实际应用**

- **Lean 参考手册的剩余假设**：逻辑的健全、comparator 的沙箱安全、不存在同时影响所有检查器的实现缺陷、挑战文件中的陈述不误导（调研报告，已核对）。krino 的声明照此分项，以 krepi 的隔离代替沙箱。
- **comparator README 的前提清单**：含“The Trusted Code Base of Landrun naturally includes the operating system and hardware it is running on, plus its sandboxing mechanism”（调研报告，已核对）。
- **con-ron 的可信面表**（`OVERVIEW.md` §8.2，已核对）：逐项写出“相信什么、用什么代替”，是 S12 的直接模板。
- **CompCert、seL4 的可信基声明**：列出规格、工具与硬件模型的假设（检索摘要）。
- **krepi 的 `tcb.json`**：把原生判定一类的额外假设逐条登记（`koine@5e653aa1:plans/krepi.md:264`）；krino 不允许它们进入“满足”，只进相对状态。

**接口与结果**

```rust
struct TcbDeclaration {
    id: String, version: String,            // "krino-tcb/0.1-host"、"krino-tcb/0.4"
    logic: Vec<TcbItem>, platform: Vec<TcbItem>, mitigated: Vec<TcbItem>,
    stage_merges: Vec<StageMerge>,          // 哪些步骤在同一进程
    digest: Digest,
}
struct TcbItem { what: String, version_or_digest: String, basis: Citation, verified_by: Option<String> }
struct ExtraAssumption { name: LeanName, kind: AxiomKind, implies_trust_in: Vec<String> } // 记录中逐条
```

声明以 Markdown 页（`docs/` 下）为人读的正本，另生成机读的 JSON（摘要写进记录）；两者由同一数据生成。

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）的检查器立场；S04–S10 的组成。
- 0.4：krepi 的平台事实（ADR-0020 决策 7；KM14；AP11；LG15 的三门），J01、J09。
- Z08 的威胁模型（可信基声明与威胁模型互为对照）；Z06 的标签说明引用本声明。

**工程要点**

- **与版本一起发布。** 每个 krino 版本一份声明；主机与设备各一份（0.1 只有主机的）。
- **随钉住表更新。** 检查器提交、Lean 版本变化时，声明的对应条目随之更新，声明版本加一；旧记录仍引用旧声明。
- **审查。** 声明的改动与可信代码的改动一起审查；研究的推荐是 krino 的审查规则把 `crates/krino-check/` 与声明页列为需要更高审查级别的部分（由 krino 交付计划定）。
- **规模。** 声明页数页；机读部分很小。

**验证方法**

- **一致性。** 声明列出的检查器提交与摘要等于钉住表；声明列出的 crate 与仓库布局一致（CI 核对）。
- **覆盖。** Z03 的每个负例都能指出挡住它的可信基条目；挡不住的（误形式化）在声明中明写。
- **审阅。** 声明由审查者逐条核对出处。

**版本落点**

0.1：声明 v0 部分；0.4：设备部分；1.0：冻结部分（照代码目录）。研究推导相同。

**风险**

- **声明与实现脱节。** 代码改了而声明没改；以 CI 的一致性核对与审查规则缓解。
- **使用者不读。** 声明本身不改变显示；“证明通过”的含义靠 I02 与记录面板（I07）传达。
- **AI 编写的检查器。** con-ron 与 con-leche 由 AI 在人的监督下编写（事实核验），声明要如实写明，并写明其证明覆盖的范围与不覆盖的部分（Aeneas 翻译、驱动的文件快照前提）。

### S13 检查记录的陈旧判定

**功能描述**

判定一份检查记录何时不再代表当前的源与环境，以及陈旧之后记录的去向。krino 范围页 :134–:135「Jobs bind dependency versions and content digests, so a library change makes older results stale.」；:107「A modified file is bound and checked again.」。

1. **绑定的对象（研究的推荐：整个依赖闭包；与 G11 的键分工见下）。** 记录在以下任一改变时陈旧：单元的源码摘要；依赖锁定摘要（任何依赖的任何修订）；Lean 工具链（版本、githash，或原生端口的构件清单摘要：端口保留上游 githash，负责人已定，krino 第 21 题，补丁的变化只改变清单摘要）；钉住的检查器组合（二进制摘要）；所用的验收策略版本；陈述侧生成办法（S02）。这对应调研报告的第一种语义：绑定整个依赖闭包的导出摘要，依赖中任何证明的改动都使下游记录陈旧。
2. **为什么不用模块化的陈旧。** 第二种语义是“只在导入的陈述改变时陈旧”，前提是导入的模块各自有有效的检查记录，记录成为一棵树。它要求定理对内核不透明（lean4#14896，只在 master，调研报告）；而现成的模块化检查（con-leche 与 con-ron 的 `--modular`、`--schedule`）只读 `.olean`（con-ron `OVERVIEW.md` §2.1 的命令行，已核对），与第 4 题“`.olean` 只作 PF-C 的缓存”不合。研究的推荐：1.0 之前采用整个闭包的绑定；模块化留作以后的选项，前提是有逐模块的 NDJSON 导出或负责人另行决定（推荐默认“记录的陈旧”，负责人已接受，krino 第 29 题，2026-12-08）。
3. **陈旧之后。** 记录不删除、结论不改写，只加上“陈旧”及原因（S11 的第三个维度）；陈旧的记录永不支持“证明通过”的显示（I02）；重新检查是一个新作业，产出新记录，旧记录保留在文档的历史中。工具链或检查器升级引起的陈旧，原因写“在 Lean 4.36.0、检查器组合 v1 下满足，现已升级”，使用者可以区分“证明坏了”与“工具变了”。
4. **判定的时机。** 打开文档、源码改变、依赖锁定改变、krino 升级时由 krino 计算；在文档中的传播（诊断、目标与文档值）归 G11。
5. **可选的快速复核（研究的推荐，非必需）。** 若 S03 的测量表明导出确定，工具链与检查器未变而只有“无关”改变时，可以重新导出并比较摘要，摘要相同即恢复为当前；导出不确定时不提供这一捷径。

明确不做：不在文档中显示陈旧（G11、I03）；不自动重新检查（作业由使用者或文档的后台策略发起，J 域）。

**示例**

```text
记录 r-0091 绑定 source=c3…、lock=d4…、lean githash=e5…、pin=v1、policy=default v0
  用户改了注释 → 源码摘要变 → 陈旧（源码改变）；重新检查得 r-0093
  lake update 把某依赖升了一个修订 → 陈旧（依赖改变），即使只改了依赖中某个证明
  krino 0.2 锁 Lean 4.37 → 全部旧记录陈旧（工具链改变），原结论照旧可读
负例：陈旧的记录被当作“证明通过”显示 → 不允许；I02 只认当前的记录
负例：依赖的证明被改坏，但下游记录未标陈旧 → 正是整个闭包绑定要防止的情形
```

**理论基础**

- **以摘要定义新鲜度。** 结果是输入的函数；输入的摘要不变则结果可复用，任一输入改变则结果作废。这是构建系统（Lake、Bazel、Nix）判定是否重建的同一原理；krino 把它用在检查结论上。
- **保守与精确的取舍。** 整个闭包的绑定是保守的：可能把实际上仍有效的记录标为陈旧（假阳性），但不会漏标（假阴性）。模块化的语义更精确，但要求“导入的陈述不变则下游的检查结论不变”这一性质成立——在定理对内核不透明之前，定理体可以在内核中被展开，下游检查可能依赖上游的证明体，这一性质不总成立（调研报告的推断）。
- **不可变的历史。** 记录只追加、不改写，陈旧作为新的事实附加；这与文档服务的版本模型一致（G03）。

**实际应用**

- **Lake**：工具链改变即整体重建，缓存键含编译器版本哈希（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1068` 一带，调研报告，已核对）；模块系统下只改非导出信息时下游不重建（Lean 参考手册的 Source Files and Modules，调研报告，已核对）。
- **con-leche 与 con-ron 的模块化检查**：`main_modular` 定理说每个模块在其导入的上下文中有模型（con-leche README，已核对）；读 `.olean`。
- **Isabelle/PIDE**：文档的每个版本单独处理，旧版本的结果不显示在新版本上（kosmo 研究引用，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:963`）。
- **Mathlib 的缓存与 CI**：每次提交重新构建受影响的模块，每天另做一次 `--fresh` 的完整检查（调研报告，已核对），即“增量构建加周期性的整体复核”。

**接口与结果**

```rust
struct Binding {
    source: Digest, deps_lock: Digest, toolchain_githash: String, toolchain_manifest: Option<Digest>,
    pin_table: PinRef, policy: PolicyRef, statement_method: StatementMethod,
}
enum StaleReason { Source, Dependencies, Toolchain, Checkers, Policy, StatementMethod, SealPurged }
fn freshness(record: &Binding, now: &Binding) -> Freshness;   // 逐项比较，全部相同才 Current
```

`SealPurged` 不使记录陈旧，但标明“不可重验”（S03 的保留策略）；它作为附加标志，不进 `Freshness` 的判定。

**前置条件**

- S10 的绑定字段；S03 的确定性测量（第 5 条的捷径）；G11（陈旧在文档中的传播）。
- 0.4：文档服务的版本模型与文档值（G03），J08 的版本绑定。

**工程要点**

- **比较是逐字段的摘要比较**，常数时间；难点在于“当前的绑定”从哪里来：主机上从工作区算，设备上由文档服务与作业层给出（J08）。
- **工具链升级的成批陈旧。** 每次 krino 升级 Lean 版本，所有记录同时陈旧；界面要能批量重查（I 域）、作业层要能并行而不超预算（J12）。
- **规模。** 判定约百行；成本在与 G11、J08 的接合。

**验证方法**

- **性质测试。** 任一绑定字段改变，判定为陈旧；全部相同，判定为当前。
- **场景测试。** 改注释、改依赖中的一个证明、升级工具链、换检查器、换策略，各一例，期望都陈旧并给出对应原因。
- **负例。** 陈旧的记录不能使 S09 的结果被 I02 显示为通过（与 I 域的联合测试）。

**版本落点**

0.1：规则部分；0.4：文档部分（照代码目录）。研究推导相同；模块化的陈旧不进 1.0 之前的任何版本（研究的推荐）。

**风险**

- **过度陈旧。** 依赖频繁更新的工程，记录会频繁陈旧，重新检查的成本高；以 Z01 的测量与 J12 的并行缓解，必要时再议模块化。
- **模块化的需求来得更早。** 若依赖 Mathlib 的工程成为常用场景（W09 的条件能力），整个闭包的检查在 8 GB 设备上可能做不完，模块化检查是自然的缓解，但它与第 4 题有张力（研究的判断，未定；见 W09 的条件能力）。

### S14 .olean 只作 PF-C 一侧的缓存

**功能描述**

规定 `.olean` 在 krino 中的地位：它是 PF-C 的构建缓存，按版本与输入摘要加键，只在 PF-C 内使用，从不进入 PF-K，从不作为封存件或证明对象；并据此请 krepi 改写 LG15 的相关文字。负责人已定（krino 第 4 题，2026-12-08）：`.olean` 只作 PF-C 一侧的缓存。

1. **为什么。** `.olean` 是运行时对象图的直接转储，内含以基址为参照的绝对指针，装载时只查魔数、头版本、GMP 标志（githash 的比较在 CMake 中默认关闭、官方发行的发布构建打开，事实核验；头中的 Lean 版本串不比对，事实核验），按提示地址以 `MAP_PRIVATE | MAP_FIXED_NOREPLACE` 映射、失败时退回 `malloc` 加指针修正，修正中的结构检查只是调试断言（调研报告，事实核验，已核实）。这与 krino 范围页 :133–:134「never serialized runtime memory or shared pointers」字面冲突（事实核验：文字已核实，冲突是推断），也正是 comparator 不在判定进程中装载 `.olean` 的理由：“olean files … just get mmaped into our address space and then dereferenced and are as such a potential point of attack”（调研报告，已核对）。
2. **缓存的键。** 研究的推荐：每个 `.olean` 目录按（Lean 版本、githash、工具链的构件清单摘要、大数标志（`.olean` 头中的 GMP 位）、源码与依赖的输入摘要、影响展开的选项）加键。githash 由 krino 自己核对：`CHECK_OLEAN_VERSION` 在 CMake 中默认 `OFF`、官方发行打开（事实核验），端口的发布构建照官方打开（负责人已定，krino 第 21 题，E01），krino 仍不依赖它。负责人已定端口保留上游 githash、开 GMP（第 21 题），所以官方发行与 krino 端口在同一锁上的 `.olean` 头字段相同、装载器不拒绝；键中的构件清单摘要使两者不被当作同一来源复用。大数标志不一致的 `.olean` 拒绝装载（`module.cpp:490–495`，调研报告，已核对），键中仍保留它，挡住关 GMP 的构建与外来缓存。
3. **只在 PF-C 内。** PF-C 读写自己工作区的缓存；PF-K 的输入清单只有封存件、钉住的检查器与策略（共同约定）。PF-K 的驱动在打开任何文件前核对它是清单中的项；对任何以 `.olean` 结尾或头为 `olean` 魔数的输入拒绝。
4. **外来的 `.olean`。** 下载的预编译结果、别的工作区的缓存，都是 PF-C 的不可信输入：它们影响展开与导出，但不影响检查的可信基，因为 PF-K 对整个闭包的导出重新检查。第 21 题之后官方 `.olean` 能被端口装载，这一条更要紧：它仍是不可信输入，W10 只用官方缓存与 krino 自建的缓存逐一比对，分发的仍是 krino 主机流水线构建、krepi 按签名包分发的那份（负责人已定，krino 第 23 题）。这与 krepi 研究对 Mathlib 缓存的意见方向一致：PF-K 对最终环境重放时，取来的缓存不进检查结论的逻辑可信基（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1095` 的推论；那里写的“只重放工程自己的声明”的省时做法会让缓存进可信基，krino 不采用）。“下载的预编译结果不代替本机构建”的规则（krino 范围页 :68）是构建的事，归 W10。
5. **给 krepi 的改写请求。** LG15 的示例写“PF-K 的 worker 只读封存的 `.olean` 与固定的逻辑环境”，负例一写“把 `.olean` 的一个字节改掉，PF-K 拒绝”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`，已核实）。研究的推荐改为：PF-K 只读封存的 NDJSON 导出与清单；负例一改为“把封存导出的一个字节改掉，PF-K 拒绝”（事实核验补充：`.olean` 装载器只查头部，这一负例本来也只能靠摘要实现）；另加负例“PF-K 收到 `.olean` 作输入，拒绝”。LG15 的“公理一栏要能收原生计算的自动生成名”（:960）不变。请求随 Z14 首批在 krepi 0.2 实例化之前交（LG15 在 0.8，但 krepi 0.2 实例化时负例一就会被引用，见“版本落点”）。

明确不做：不规定 `.olean` 的地址空间与映射在 krepi 上怎样实现（E09）；不规定缓存的分发与下载（W10）；不规定 Mathlib 缓存的读法（W09，随 krepi Q-108）。

**示例**

```text
PF-C 作业：工作区缓存 .lake/build/lib/lean/Demo/Basic.olean，键 = (4.36.0, 611c117b…, 清单 m7…, gmp=1, 输入 c3…/d4…)
  → 复用，展开与导出
负例 1：从另一台机器拷来的 Basic.olean，githash 相同（都是上游值，第 21 题）而构件清单摘要不同
  → 键不符，不复用，重新构建（装载器本身不会发现这一点）
负例 2：一个关掉 GMP 的对照构建产出的缓存，头中 GMP 位为 0，而工具链开 GMP
  → 键不符；装载器也会拒绝（module.cpp:490–495）
负例 3：PF-K 的输入清单里出现 Demo/Basic.olean
  → PF-K 拒绝该输入，检查出错（输入不合规）
负例 4：krepi LG15 照原文实现了“PF-K 读封存的 .olean”
  → 与 krino 不兼容；改写请求经 Z14 提出
```

**理论基础**

- **缓存与证明对象的区别。** 缓存只影响性能，内容错了最多导致错误的展开结果，而后者由下游的独立检查兜住；证明对象是被检查的对象本身，必须有规范、可独立解析。`.olean` 没有规范（con-leche README：“The `.olean` ‘format’ is not well-specified”，已核对），只适合作缓存。
- **攻击面。** 映射并解引用不可信的二进制对象图，等于把内存安全交给输入的诚实；PF-K 只读一种有规范、按行解析的文本格式，攻击面缩到读取器本身（con-ron 的读取器有全性证明：行扫描器在任何输入上返回，`OVERVIEW.md` §3，已核对）。
- **版本化的缓存。** 缓存键必须覆盖一切影响内容的输入，否则会“命中错误的缓存”；Lean 的装载器只部分核对（githash 只在打开 `CHECK_OLEAN_VERSION` 的构建中比对，版本串不比对），所以键要在 krino 一侧补全。

**实际应用**

- **comparator 与 `lake comparator`**：不在判定进程中装载 `.olean`（调研报告，已核对）。
- **`leanchecker` 的 `.olean` 模式与 SafeVerify**：在检查进程中映射 `.olean`（调研报告，已核对）；手册写它“reads the .olean files without validating their format”（调研报告，已核对）。krino 不用这一模式。
- **con-leche 与 con-ron 的 `--olean`**：按字节解析而不映射，有对“朴素解析器”的正确性证明，但与 Lean 本身的一致只能测试（con-leche README，已核对）；它避开了内存安全问题，但对象本身仍是运行时内存的转储，调研报告的选项 C，第 4 题没有选。
- **Lake 与 Mathlib 的缓存**：按输入散列寻址，工具链改变即整体重建（调研报告，已核对）。
- **krepi 自己的证明门**：在 CI 中用 `leanchecker --fresh` 重放 `.olean`（`koine@5e653aa1:plans/krepi.md:264`）；对象是 krepi 自己的工程、在受控的 CI 中运行，与 krino 的威胁模型不同，两者分别验收。

**接口与结果**

```rust
struct OleanCacheKey {
    lean_version: String, githash: String, bignum: Bignum, // Gmp | Builtin（.olean 头的标志位）
    toolchain_manifest: Digest,                           // 端口的构件清单摘要（githash 保留上游值，第 21 题）
    inputs: Digest,                                       // 源码与依赖锁定
    options: Digest,
}
enum PfkInputError { NotInManifest(PathBuf), OleanRefused(PathBuf) }
fn admit_pfk_input(path: &Path, manifest: &SealManifest) -> Result<(), PfkInputError>;
```

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）。
- S01（导出器读缓存）、S03（封存件的清单）；W10（预编译结果与缓存的规则）；E05（大数配置）；E09（`.olean` 映射与地址空间）。
- 跨项目：krepi LG15（0.8）与 LG17（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1086`，Q-108）；改写请求经 Z14。

**工程要点**

- **键的计算在 PF-C 的构建编排中**（与 W 域的 Lake 编排同处）；Lake 自己的重建判定照常工作，krino 的键在其上加一层核对（githash、构件清单摘要、大数标志）。
- **PF-K 的输入核对**在驱动打开文件之前做，按清单的路径与摘要；拒绝的输入写进记录。
- **地址空间的代价。** 在 krepi 上 `.olean` 的基址多半落在 39 位窗口之外，走 `malloc` 退路，导入的库变成匿名私有内存（调研报告，事实核验，已核实；负责人已定随首批请 krepi 提供 ≥47 位用户地址空间，krino 第 20 题，E09）；这影响 PF-C 与语言服务器的内存预算，不影响 PF-K，因为 PF-K 不装 `.olean`。这是第 4 题在资源上的一个附带好处（推断）。
- **规模。** 键与输入核对约百行；改写请求是一份文字。

**验证方法**

- **负例。** githash、构件清单摘要、大数标志或输入摘要不同的缓存都不复用；PF-K 输入清单中混入 `.olean`、混入清单外的文件，都被拒绝。
- **静态核对。** PF-K 驱动的代码中不出现对 Lean 装载接口（`importModules`、`readModuleData`）的调用；以依赖检查（`cargo` 依赖图与二进制的符号表）核对。
- **与 krepi 的对照。** krepi 0.8 的 LG15 实现与改写后的文字一致（经 Z09 的联合测试输入）。

**版本落点**

0.1：规则部分；0.4：设备部分（照代码目录）。研究推导相同；改写请求在 0.1 写好，随 Z14 的首批在 krepi 0.2 实例化之前交（放首批而不是第二批，因为 krepi 0.2 实例化时 LG15 的负例一就会被引用），与 LG15 交付物一句的分界（J01）合成一次计划变更请求。

**风险**

- **krepi 不改 LG15。** 若 krepi 0.8 照原文实现“PF-K 读 `.olean`”，krino 的 PF-K 与 krepi 的三门不兼容；缓解：尽早经 Z14 提出，并在 krino 立项 ADR 中写明。
- **缓存混用。** 键不全会导致错误的展开结果；方向上被下游检查兜住，但会表现为“莫名的拒绝”，影响可用性。

## 域内依赖与建议顺序

依赖关系（箭头读作“是……的输入”）：

- S01 → S02 → S03 → S04、S05、S07、S08；S04、S05 → S06；S06、S07、S08 → S09 → S11；S01–S11 → S10；S10 → S13；S04–S10 → S12；S14 与 S01 同在 PF-C，S14 的输入核对用 S03 的清单。
- 跨域：S10、S11 是 G03（证明对象的值表示）、I02（显示规则）、I03（状态词汇）、I04（IF-25 证明一份）与 I07（记录面板）的输入；J01、J09 给 PF-K 的权限与端点；E13 给设备上的两个检查器；W11 与 E19 驱动钉住表的更新；Z01 给闭包大小与资源的测量，Z03 给负例与金样，Z08 与 S12 互为对照；Z14 汇总 S14 的改写请求。

研究建议的顺序（0.1 之内，推断）：

1. **先打通一条最小链**：S01（主机导出与版本头）→ S03（封存与摘要）→ S04、S05（两个检查器，用发行包的二进制）→ S06（合成表）。这条链在主机上现在就能做（Lean ≥4.35.0），也是三份规划草案的探针的共同内容。
2. **再加分析与对照**：S07（分析器）、S02（陈述侧，先取做法 (a)）与 S08（两种实现）。
3. **然后定结论与记录**：S09（默认策略 v0）、S11（模型）、S10（记录 v0），三者一起与 I 域的 I02–I04 对齐，赶在 krepi 0.2 实例化之前交 IF-25 证明一份 v0（负责人已定，krino 第 5、10 题，2026-12-08）。
4. **最后写声明与规则**：S12（可信基 v0）、S13（陈旧规则）、S14（缓存规则与给 krepi 的改写请求）。
5. **测量贯穿始终**：导出的确定性（S03）、闭包大小与两个检查器的时间内存（Z01，在 Pi 5 8 GB 上），结果反馈到 J06 的预算。

0.3 以后：S01、S04、S05 的设备部分随 E11、E13；0.4 把 S01–S05、S07–S10、S12–S14 接到 krepi 的 worker 与文档服务；1.0 冻结 S06、S09–S12。

## 未纳入本域的内容

- **检查器二进制的设备构建**（con-ron 关掉 mimalloc、`leanchecker` 为 krepi 目标构建、二进制的来源）：E13。
- **导出器 `leanexport` 的移植与设备构建**：随前端，E11；导出格式的升级演练：E19。
- **PF-K 的进程权限、无可执行内存权、认证端点与结论提交**：J01、J09；作业的取消与预算：J04、J05。
- **“证明通过”的措辞与显示、状态词汇的显示表、记录面板与可信徽标**：I02、I03、I07；IF-25 证明一份的契约：I04。
- **记录作为文档值的表示与 IF-12 的补登**：G03；陈旧在诊断、目标与文档值上的传播：G11。
- **`lake check` 与 `lake comparator` 的取用与沙箱的替代**：W14；预编译结果与缓存的分发：W10；Mathlib：W09。
- **负例与金样语料、验证分级、威胁模型**：Z03、Z04、Z08。
- **krepi 自己的证明门的检查器选型**：`koine@5e653aa1:plans/krepi.md:263–266`，与 krino 分别验收（krino 范围页 :28–:33）。
- **定义空位一类的作业**（由他人填写定义的习题）：comparator 明说这类挑战可以被钻空子，需要另外的（可能是人工的）审核（调研报告，已核对）；归 I11 的学习活动，本域不设代码。
- **用户自写的验收策略语言**：1.0 之前不设（S09 的推荐），以后若要，另立代码。

## 参考文献

按代码分组；标注照研究时核对的记录。

**共同（S01–S14）**

- krino@cfb0019：`docs/scope.md`（:28–:33、:41–:46、:64–:70、:78–:83、:85–:119、:120–:135）。
- `koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:935`、`:943–:996`（LG15）、`:1086`、`:1095`；`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:750–:836`（U08）；`koine@5e653aa1:docs/product/capabilities.md:80`；`koine@5e653aa1:plans/krepi.md:263–:266`。
- 项目组工件目录中的负责人决定原话、调研报告《krino 的“证明检查”能力》与事实核验（不入库；决定的题号与原话随 [ADR-0087](../../decisions/0087-krino-project.md) 入库），以及 [krino 目标全集](../../../plans/krino-target-scope.md) 的代码目录。
- Lean 参考手册，Validating a Lean Proof，https://lean-lang.org/doc/reference/latest/ValidatingProofs/ （2026-12-08，研究时已核对）。

**S01、S02（导出与闭包）**

- Lean v4.36.0 源码：`src/LeanExport.lean`、`src/LeanExport/Basic.lean`（:58–:59、:89–:90、:255、:433–:463）、`src/LeanExport/Parse.lean`（:511–:516），https://github.com/leanprover/lean4/tree/v4.36.0 （研究时经 GitHub API 按标签读 Parse.lean，已核对；其余为 v4.36.0 源码的本地副本，已核对）。
- Lean master 的 `src/LeanExport/Basic.lean`（:401–:404，格式 3.2.0；事实核验，已核对）。
- lean4export，`format_ndjson.md`（版本 3.1.0），https://github.com/leanprover/lean4export （研究时已核对）。
- Lean PR：lean4#14885、lean4#15050、lean4#15157、lean4#16595（https://github.com/leanprover/lean4/pull/<n> ，研究时已核对）。
- Lean v4.36.0 linux_aarch64 发行包的文件清单（v4.36.0 linux_aarch64 发行包的文件清单，已核对）。

**S03（封存）**

- con-ron `OVERVIEW.md` §2.1、§8.2，https://github.com/leanprover/con-ron/blob/74a7683f/OVERVIEW.md （研究时已核对）。
- `koine@5e653aa1:plans/krepi-target-codes.md:561`（KM14）、`:620`（AP11）；`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:768`。
- Lean Kernel Arena，https://arena.lean-lang.org/results.json （2026-12-08 19:58:36 UTC，修订 `0dd08822`；研究时已核对）。

**S04、S05、S06（两个检查器与合成）**

- con-ron README 与 `OVERVIEW.md`（§1、§1.1、§2.1–§2.3、§3、§8.2），`proof/ConRon/MainTheorem.lean`，https://github.com/leanprover/con-ron （`74a7683f`，2026-12-07；研究时已核对）。
- con-leche README，https://github.com/leanprover/con-leche （`e43b32cc`，2026-12-07；研究时两次核对）。
- Lean v4.36.0：`src/LeanChecker.lean`（:60–:90、:144–:158）、`src/CMakeLists.txt`（:1009–:1012、:1046–:1151）（v4.36.0 源码的本地副本，已核对）。
- v4.36.0 linux_aarch64 发行包中 `bin/con-ron`、`bin/leanchecker`、`bin/leanchecker-paranoid`、`bin/leanexport`、`bin/nanoda_bin` 的 ELF 动态段字符串（只读，没有运行；已核对）。
- Lean PR：lean4#14884、lean4#15145、lean4#15288、lean4#16900、lean4#16903；v4.32.2 发布说明，https://lean-lang.org/doc/reference/latest/releases/v4.32.2/ （研究时已核对）。
- nanoda_lib，https://github.com/ammkrn/nanoda_lib （`7aa17cf6`，研究时已核对）。
- 二乘二取二的安全结构（检索摘要）。

**S07（分析器）**

- Lean v4.36.0 `src/Lean/Util/CollectAxioms.lean`（:37–:81；v4.36.0 源码的本地副本，已核对）；lean4#13117、lean4#12217（经 v4.29.0 发布说明）、lean4#14953（事实核验，已核对）。
- krepi@77b1360：`docs/formal-verification.md:2056–2063`、`:2303–2310`。
- `koine@5e653aa1:docs/decisions/0023-krepi-proof-gate.md:157–:158`；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:960`。
- `implemented_by` 的 API 文档，https://lean-lang.org/doc/api/Lean/Compiler/ImplementedByAttr.html （研究时已核对）；SafeVerify README，https://github.com/GasStationManager/SafeVerify （`b291b588`，研究时已核对）；Zulip“idea: `native_decide +no_implementedBy`”（检索摘要）。
- Mathlib `Mathlib/Tactic/Linter/DeprecatedSyntaxLinter.lean`（`6ac5f8c0`，研究时已核对）。

**S08（陈述对照）**

- comparator README（已归档），https://github.com/leanprover/comparator （研究时已核对）。
- con-leche README 的 `--compare` 一节；con-ron `OVERVIEW.md` §2.1 与 `MainTheorem.lean` 的 `main_compare_json_model`（研究时已核对）。
- Zulip“Standards for Lean proofs of unsolved problems”（2025-12-28 至 30，研究时已核对）。

**S09、S11（策略与状态）**

- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:798–:800`、`:803`、`:810`、`:818`；`koine@5e653aa1:docs/research/kosmo-target-foundations.md` 的“机制与策略分离”一节。
- Mathlib `daily.yml`、`build_template.yml`（研究时已核对）。

**S10（记录）**

- `koine@5e653aa1:docs/decisions/0078-koine-table-spec.md` 决策 9（RFC 8785 规范化的先例）。
- RFC 8785，JSON Canonicalization Scheme，https://www.rfc-editor.org/rfc/rfc8785 （未核对，通行资料）。
- in-toto 与 SLSA 的来源证明（检索摘要）。

**S12（可信基）**

- con-ron `OVERVIEW.md` §8（研究时已核对）；comparator README 的前提清单（研究时已核对）。
- `koine@5e653aa1:docs/research/kosmo-target-foundations.md` 的“可信路径与最小可信基”一节。
- CompCert、seL4 的可信基声明（检索摘要）；de Bruijn 准则（未核对，通行说法）。

**S13（陈旧）**

- Lean 参考手册，Source Files and Modules，https://lean-lang.org/doc/reference/latest/Source-Files-and-Modules/ （研究时已核对）；lean4#14896（研究时已核对）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:963`、`:1068`。

**S14（`.olean`）**

- Lean v4.36.0 `src/library/module.cpp`（:107–:145、:288–:294、:470–:614）、`src/runtime/compact.cpp`（:518–:688）、`CMakeLists.txt:111`（调研报告，研究时已核对；事实核验，已核对）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`、`:960`、`:1086`、`:1095`；`koine@5e653aa1:docs/research/krepi-target/km-memory-vm.md:782`。

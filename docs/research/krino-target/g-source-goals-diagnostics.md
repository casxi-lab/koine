---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [G01, G02, G03, G04, G05, G06, G07, G08, G09, G10, G11, G12, G13]
---

# krino 目标域 G：源码、目标与诊断

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 G 域的代码 G01–G13，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收。负责人 2026-12-08 的决定写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；其余写作“研究的推荐”“推断”的只是推荐或推断，由写明的任务或某版的实例化决定。代码的名称与版本落点以目标全集为准，“版本落点”一项照录，研究推导不同之处另写。跨域的读法、记号与出处写法见共用约定 [`docs/research/krino-target-foundations.md`](../krino-target-foundations.md) 的“研究层的读法”。

引用写法：koine 写作 `koine@5e653aa1:路径:行`，krino、kosmo、krepi 同理带所钉提交；`krino 范围页 :行` 简指 `krino@cfb0019:docs/scope.md:行`。Lean 源码写作 `lean4@v4.36.0:路径:行`，指 Lean v4.36.0 标签（标签提交 611c117b，2026-11-16 发布）；本文所引的 Lean 源码行都在研究时于 v4.36.0 源码的本地稀疏副本中逐行读过，标“已核对（源码）”；`src/Lean/Widget/` 不在副本中，那一个文件在 2026-12-08 经 `raw.githubusercontent.com` 读取，同样标“已核对”。外部网页写 URL 与读取日期，标“已核对”“检索摘要”“部分核对”或“未核对”；调研报告与事实核验（项目组工件目录，不入库）的外部事实照录其标注，不升级。结论另标“已核实”“推断”“未知”。代码块中的 Rust 形状是研究草图，只说明接口的粒度，不是设计；名称都是拟定。实现现状：krino@cfb0019 只有文档、提交钩子与 `xtask/`，本域没有任何代码（`krino 范围页 :5`「krino has no code yet」）。

## 域概览

G 域是形式化工作台的“数据一侧”：它把用户写的形式化源码组织成可交给 Lean 前端的输入，又把 Lean 前端（引擎在 E 域，E11、E12）给出的目标、诊断与进度整理成带版本的类型化结果，交给行模式前端（I01，0.1–0.3）与 kosmo 的视图（kosmo 的 C08、C12，kosmo 编程与证明版的 U08，0.4 起）。它对应 krino 范围页的三项能力：

- **Formal source in documents**（`krino 范围页 :61`）：形式化源码是文档中证明单元的源内容，问题之内保有自己的逻辑上下文，与其他区域共享的证明对象是带版本的值，不是运行时指针。
- **Goals and diagnostics**（`krino 范围页 :62`）：目标与诊断是对其源版本的类型化结果，每条文本诊断带源文件或单元、源版本与 UTF-8 字节半开区间，旧版本的诊断从不显示在新输入上。
- **Elaboration**（`krino 范围页 :63`）中“取结果”的一半：展开本身由 Lean 前端做，G 域只管怎样驱动它、怎样取回它的结果；展开完成不是独立的证明检查（`krino 范围页 :80`）。

本域的 13 个代码分六组：

| 组 | 代码 | 内容 |
| --- | --- | --- |
| 源与上下文 | G01、G02、G03 | 证明单元的源内容、问题内的逻辑上下文、IF-12 中证明对象的值表示 |
| 结果的类型 | G04、G05、G10 | 目标快照、诊断、展开进度 |
| 版本与陈旧 | G06、G11 | 按源版本过滤，依赖与库改变后标为陈旧 |
| 位置 | G07 | UTF-8 字节区间与 LSP 的 UTF-16 位置之间的换算 |
| 取数与会话 | G08、G09 | 经哪条通道取结果，怎样用语言服务器做增量展开 |
| 编辑器数据与测试数据 | G12、G13 | 语义记号、悬停与补全的数据；录制的 Lean 输出包 |

与本域有关的负责人决定：

- 负责人已定（krino 第 1 题，2026-12-08）：现在立项，0.1 写代码，做主机检查台。G 域在 0.1 的部分（G01 的文件部分、G03 的需求登记、G04–G11 的主机部分、G13 的首包）都是主机代码。
- 负责人已定（krino 第 5 题，2026-12-08）：六版。“0.1 给 krepi 0.2 与 kosmo 的输入在 krepi 0.2 实例化之前交”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）；IF-12 的自由更新期止于 krepi 0.2 实例化（`koine@5e653aa1:plans/kosmo-target-scope.md:953`），所以这一时点另有依据。G03 的 IF-12 补登与 G13 的录制首包是这批输入的一部分，时间最紧。
- 负责人已定（krino 第 9 题，2026-12-08）：主机期只做行模式，GUI 等 kosmo 编程与证明版的控件。所以 0.1–0.3 的 G 结果先由 I01 的行模式消费，kosmo 的 C12 在此之前只用 G13 的录制数据。
- 负责人已定（krino 第 10 题，2026-12-08）：IF-25 的证明一份由 krino 规定、kosmo 会签。G04、G05、G10 是证明一份的内容，契约与版本在 I04。
- 负责人已定（krino 第 4 题，2026-12-08）：检查只由封存导出加双检查器加分析器给出（S 域）。G 域的任何结果都不是检查结论。
- 负责人已定（krino 第 8 题，2026-12-08）：0.1 在 Pi 5 8 GB 上实测。G08 的通道比较与 G09 的会话内存在 Z01 的测量项中取数。

本研究在 Lean v4.36.0 源码中核对了驱动本域设计的几条事实（均已核对（源码））：

| 事实 | 出处 | 影响的代码 |
| --- | --- | --- |
| LSP 位置是 0 起的 UTF-16 码元，内部多用 UTF-8 字节偏移；字符列“宽松接受”，超出行长取行长 | `lean4@v4.36.0:src/Lean/Data/Lsp/BasicAux.lean:26–29` | G07 |
| 服务端没有 `positionEncoding` 协商：全副本检索为 0 处，初始化结果只声明语义记号等能力 | `lean4@v4.36.0:src/Lean/Server/Watchdog.lean:1559–1610`；事实核验 | G07 |
| 服务端内部把 CRLF 换成 LF 再建行表（行列不变，字节偏移改变） | `lean4@v4.36.0:src/Lean/Server/FileWorker.lean:1049–1050`、`src/Lean/Server/Watchdog.lean:1236–1238`、`src/Lean/Server/Utils.lean:91–92` | G01、G07 |
| `$/lean/plainGoal` 只回排版好的 Markdown 与每个目标一段字符串；结构化的目标（情形名、按类型分组的假设、结论）只经 RPC `Lean.Widget.getInteractiveGoals` | `lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:100–113`、`src/Lean/Server/FileWorker/RequestHandling.lean:189–226` | G04、G08 |
| worker 的唯一输出线程丢弃版本号小于当前最大文档版本的诊断、进度与 ilean 通知；请求的回复不丢 | `lean4@v4.36.0:src/Lean/Server/FileWorker.lean:498–527` | G06 |
| `$/lean/fileProgress` 报告仍在处理的区间，种类为“处理中”或“致命错误” | `lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:73–98` | G10 |
| 服务端提供语义记号（全文与区间两种），图例含 Lean 扩展 `leanSorryLike` | `lean4@v4.36.0:src/Lean/Server/Watchdog.lean:1584–1591`、`src/Lean/Data/Lsp/LanguageFeatures.lean:428–464` | G12 |
| 诊断有“静默”标志与 Lean 标签 `unsolvedGoals`、`goalsAccomplished` | `lean4@v4.36.0:src/Lean/Data/Lsp/Diagnostics.lean:83–94`、`:134` | G05 |
| 打开文件时 worker 调 `lake setup-file` 现场编译依赖；客户端可在 `didOpen` 中以 `dependencyBuildMode` 关掉 | `lean4@v4.36.0:src/Lean/Server/FileWorker/SetupFile.lean:71–74`、`src/Lean/Data/Lsp/Extra.lean:24–35` | G08、G09 |
| 上游明写“假定编辑器中打开的 Lean 代码可信” | `lean4@v4.36.0:src/Lean/Server/README.md:38` | G08、G09 |

## 域内共同约定

- **结果只对源版本显示。** 本域的每个结果（目标快照、诊断集、进度、语义记号、悬停）都带版本戳，消费方只接受版本戳与当前版本相等的结果：`krino 范围页 :131`「Diagnostics and results are shown only against the source version they were」；kosmo 一侧同一条规则：`kosmo@dc0f347:docs/scope.md:157`「A result or diagnostic is shown only against the source version it was」。过滤在三层都做：Lean worker 的出口（G06 的第一层），krino 的会话（第二层），kosmo 的控件（第三层）；krino 不假定另两层可靠。
- **位置一律是 UTF-8 字节的半开区间，对着源内容快照的原始字节。** `krino 范围页 :62`「Each text diagnostic carries the source file or unit, the source version and a half-open range of UTF-8 bytes」。区间 $[s, e)$ 的两端都落在 UTF-8 字符边界上；“原始字节”指 G01 交给作业的快照字节，不是 Lean 内部规范化之后的字符串（G07）。kosmo 不处理 UTF-16（研究的推荐，见 G07）。
- **展开不是检查。** 本域的结果只说明前端展开到了哪里、给出了什么目标与消息：`krino 范围页 :80`「The front end has finished; this is not an independent proof check」。本域的任何类型都没有“已证明”的字段；Lean 的 `goalsAccomplished` 一类消息照它的本义作为诊断传递，不映射到任何检查或验收状态（S11、I02、I03）。
- **类型化、有界、标明截断。** 每个结果是有上限的类型化值：目标的个数与每个类型的字节数、诊断的条数与消息长度、进度区间的个数、语义记号的条数都有上限，超限时截断并在结果中标明“截断，原有 $n$”（与 J07 的有界输出同一规则，`krino 范围页 :139`「Output, progress and messages are bounded」）。上限的数值在 0.1 的开工记录写定，本文不编造数字。
- **不序列化运行时内存。** `krino 范围页 :132–:134`「caches or attachments tagged with the proof system and input versions, never serialized runtime memory or shared pointers」。本域的结果不含 Lean RPC 的引用句柄（`WithRpcRef`，只在一个 RPC 会话内有效）、元变量与自由变量的内部编号、`.olean` 的字节；需要保存的只是 G03 登记的值。
- **上游接口是不稳定面，集中在一处适配。** Lean 的 LSP 扩展（`$/lean/*`）、RPC 方法与其编码（RPC 线格式 v1，`lean4@v4.36.0:src/Lean/Server/Watchdog.lean:1605–1607`）、诊断消息的文字与排版器的输出都随 Lean 版本改变。每个 krino 版本只锁一个 Lean 稳定版（W11），本域对上游的全部依赖集中在一个适配模块里，换版本时由 E19 的升级演练对 G13 的录制包做差异比较。
- **主机结果不是设备证据。** 主机上的展开、录制与测量只用于开发、契约与测试数据（`krino 范围页 :125–:127`「A build assisted by a host computer may be used during development, and remote computation is at most a later option; neither replaces the local chain.」）；能力行在设备链完成之前只标 `partial`（Z16）。
- **测试与时间无关。** Lean 服务端在编辑后等待 `server.reportDelayMs`（默认 200 毫秒，只能在命令行设置，`lean4@v4.36.0:src/Lean/Server/FileWorker.lean:190–196`）再报告，以减少闪烁；krino 的测试不靠睡眠等待，改用 `textDocument/waitForDiagnostics`（`lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:37–47`）与事件脚本，节流与合并只经注入的时钟。
- **目录与 crate。** 本域的代码暂放 `crates/krino-source/`（代码目录的暂名）；对 Lean 语言服务器的客户端与 RPC 适配是其中一个模块，规模变大或依赖不同时再拆 crate，不预建。新增的外部 Rust 依赖经 krino 的依赖放行（Z15）。
- **公开仓库。** 负责人已定（krino 第 6 题，2026-12-08）：立项时转公开。本域写进 krino 仓库的需求文档、录制包与测试数据只写技术内容，不写私有仓库名与计划编号（Z07）；版本与代码的对照只记在 koine。

## 子功能

### G01 证明单元作为文档的源内容

**功能描述**

形式化源码是文档中一个证明单元的源内容，随文档及其引用保存与恢复：`krino 范围页 :61`「Formal source kept as the source content of a proof unit in a document and saved and restored with the document and its references」。本代码定义证明单元的源内容是什么、怎样交给前端、怎样在主机期以文件代替：

- **源内容。** 一个证明单元是（单元标识，所属问题，内容种类，源文本，源版本，设置版本）。内容种类在 0.1 只有一种：Lean 4 源文本。源文本是合法的 UTF-8，行尾只用 LF（研究的推荐，理由见工程要点与 G07）；每次改动产生单元内单调递增的新源版本，交给作业的是不可变的快照，快照带 SHA-256 摘要。
- **单元与 Lean 模块的对应。** Lean 的编译单位是模块（一个文件），`import` 只能写在文件头。证明单元怎样对应到 Lean 模块，有三种做法：(a) 每个单元是一个模块，同一问题中的单元互相显式导入；(b) 一个问题中的各证明单元按文档次序组成一个虚拟模块，导入与选项由问题的逻辑上下文（G02）统一写在模块头，单元是模块中的一段；(c) 0.1 只定文件，0.4 实例化时再定。负责人已定（krino 第 24 题，2026-12-08）取 (b)：选项文字是“按文档次序拼成一个模块，导入与选项放问题头；编辑时只重新展开改动处及其后，与‘问题保有自己的逻辑上下文’同构”。理由：它与“问题之内保有自己的逻辑上下文”（`krino 范围页 :61`）同构，同一问题中后面的单元自然看到前面单元的定义，Lean 的增量展开按命令复用前缀快照（G09），编辑一个单元只重展开它与其后的单元；(a) 要求每次编辑前面的单元都先把它编成 `.olean` 再让后面的单元导入，交互时延与 PF-C 的构建负担都重。本文其余各节按 (b) 写；(a) 的差别只作记录。
- **组装与回映。** 按 (b)，组装器把问题头（G02）与各单元的快照依次拼成虚拟模块的文本，同时产生段表：每个单元在虚拟模块中的起止字节。前端结果的位置先在虚拟模块中换算成 UTF-8 字节（G07），再按段表映射回（单元，单元内字节区间）。落在问题头里的诊断归问题头，不归任何单元；跨越两个单元边界的区间拆成两段或归前一单元并标明（研究的推荐：归起点所在的单元，另记终点所在的单元）。
- **主机期以文件代替。** 0.1–0.3 没有文档服务。主机上一个“问题目录”代替文档中的一个问题：一个清单文件（暂名 `problem.toml`）写问题头与单元的次序，每个单元一个 `.lean` 片段文件；单个 `.lean` 文件也可直接作为只有一个单元的问题。源版本在主机上由文件内容摘要的变化推出，单调计数存在作业的私有暂存里（J08）。
- **不做的事。** 编辑器与光标（kosmo 的 C07）；保存与恢复的机制（krepi 文档服务）；Lake 工程的文件布局（W01、W02：Lake 工程是磁盘上的工程，不是文档中的单元）；检查对象的封存（S03）。

**示例**

```text
主机，问题目录 p1/：problem.toml 写 imports = ["Init"]，单元次序 [u1, u2]
  u1.lean：theorem a (n : Nat) : n + 0 = n := rfl
  u2.lean：example : 3 + 0 = 3 := a 3
`krino elab p1/` → 组装成虚拟模块：头 + u1 + u2，段表 u1=[h, h+k)、u2=[h+k, …)
  u2 中引用 a 成立；诊断与目标按段表回映到 u2 的单元内字节区间
编辑 u1（源版本 1→2）→ 虚拟模块版本前进；u1、u2 的旧结果都标为旧（G06），重新展开从 u1 起
u2.lean 第一行写 import Mathlib → krino 诊断（来源 krino，不是 Lean）：
  “导入属于问题头（G02），单元内不能写 import”，区间是该行，单元 u2
u1.lean 含非法 UTF-8 字节 0xFF（第 37 字节）→ 拒绝：SourceError::InvalidUtf8 { unit: u1, byte: 37 }，不交前端
u1.lean 用 CRLF 行尾 → 按推荐规则在导入时换成 LF，并在快照元数据中记“行尾已规范化”；严格模式下拒绝
u1 末尾写了 section S 而没有 end S → 组装器报告 krino 诊断“单元末尾有未关闭的 section”（研究的推荐，见工程要点）
```

**理论基础**

- **文档模型。** Isabelle/PIDE 把证明文档建模为一组命名节点，每个节点是一列可编辑的命令，带异步的执行进程，文档按版本标识追踪（Wenzel 的 ITP 论文与 Isabelle 源码 `document.scala` 的注释，检索摘要）。“单元是虚拟模块中的一段”与此同构：命令是展开的单位，单元是保存与编辑的单位，两者由段表联系。
- **笔记本的单元格语义。** Jupyter 一类笔记本把单元格按执行次序作用于同一个内核状态；(b) 取的是“按文档次序”而不是“按执行次序”，避免隐藏状态：任何时刻的展开结果只由当前快照的文本决定（推断）。
- **内容寻址。** 快照以 SHA-256 摘要标识，同一字节序列同一摘要；源版本是单元内的计数，摘要用于识别“内容未变”的复用（G06、G11）。
- **Lean 的模块与头。** `import` 只能出现在文件头；模块头改变时服务端重启 worker，因为导入模块的紧缩区域不受引用计数回收，只能“nuke and restart the worker process”（`lean4@v4.36.0:src/Lean/Server/README.md:40`，已核对（源码））。所以导入属于问题头，而不属于单元。

**实际应用**

- **Lean 4 与 VS Code 扩展**：单元就是磁盘上的文件，服务端按文件起 worker（`lean4@v4.36.0:src/Lean/Server/README.md:29`，已核对（源码））。
- **Lean 4 web editor（lean4web）**：浏览器中的一个编辑缓冲对应服务器上的一个文件，Lean 服务端在服务器上、以 bubblewrap 启动（https://github.com/leanprover-community/lean4web README，2026-12-08 读，已核对）。它与 casξ 相反：计算在远端，casξ 要求整条链在设备上（`krino 范围页 :120`）。
- **Isabelle/jEdit 与 PIDE**：theory 文件是源，文档模型在内存中按版本管理，编辑不锁源文本（检索摘要）。
- **Coq/Rocq 与 jsCoq**：以句子为单位的文档（未核对细节）。
- **TI-Nspire**：Notes 的证明模板只是陈述与理由的排版，不是机器检查的证明（`krino 范围页 :185–:187`）；它没有“形式化源码”这一类内容。

**接口与结果**

```rust
pub struct ProofUnit {
    pub unit: UnitId, pub problem: ProblemId,
    pub kind: SourceKind,            // 0.1 只有 Lean4Source { lean: ToolchainId }
    pub version: SourceVersion,      // 单元内单调
    pub settings: SettingsVersion,
}
pub struct SourceSnapshot { pub unit: UnitId, pub version: SourceVersion, pub bytes: Arc<[u8]>, pub sha256: Digest, pub eol_normalized: bool }
pub struct Assembly { pub text: Arc<[u8]>, pub segments: Vec<Segment>, pub header: ByteRange }   // 虚拟模块
pub struct Segment { pub unit: UnitId, pub version: SourceVersion, pub range: ByteRange }
pub enum SourceError { InvalidUtf8 { unit: UnitId, byte: u64 }, TooLarge { unit: UnitId, limit: u64 },
                       HeaderInUnit { unit: UnitId, range: ByteRange }, UnclosedScope { unit: UnitId, name: String },
                       UnknownKind, UnknownSchema { major: u16 } }
pub fn assemble(header: &ProofContext, units: &[SourceSnapshot]) -> Result<Assembly, Vec<SourceError>>;
pub fn locate(asm: &Assembly, r: ByteRange) -> Located;   // 回映到（单元，单元内区间）或问题头
```

结果：一个不可变的组装结果（交 G08、G09 驱动前端）与段表（交 G07 回映位置）；错误是类型化的 krino 诊断，与 Lean 的诊断同列（G05，来源写 krino）。

**前置条件**

- G02（问题头）、G07（位置换算）。
- 0.4 的文档部分：krepi 0.2「文档服务与应用平台」（`koine@5e653aa1:plans/krepi-target-v0.2.md:50`，文档服务与内部格式、IF-12 类型化共享值）；kosmo 编程与证明版的 C07（代码编辑器内核，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:631` 起）提供编辑与快照。
- 单元与模块的对应方式：负责人已定（krino 第 24 题，2026-12-08），一个问题的单元按文档次序组成一个虚拟模块，导入与选项放在问题头。

**工程要点**

- **实现顺序**：类型与快照 → 主机问题目录的读取 → 组装与段表 → 与 G07 合用的位置回映 → 0.4 换成文档服务的读取。
- **行尾规则**：Lean 服务端内部把 CRLF 换成 LF（`lean4@v4.36.0:src/Lean/Server/FileWorker.lean:1049–1050`），而 kosmo 的 C07 研究所引的 ropey 把 CRLF 算一个换行（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:664`）。两边都“行列不变、字节偏移改变”，最省事的做法是源内容只用 LF（研究的推荐）：导入外部文件时规范化并记下，文档中的单元从不含 CR。这一条要写进 IF-12 的登记（G03）与 IF-25（I04），并告知 kosmo。
- **作用域泄漏**：按 (b)，前一单元打开的 `section`、`namespace`、`open`、`variable` 会延续到后一单元。研究的推荐：允许 `open` 与 `variable` 按文本次序延续（这正是虚拟模块的语义），单元末尾未关闭的 `section`、`namespace` 由组装器报告为 krino 诊断，不自动补 `end`；是否自动补由 0.4 的证明区域任务定。
- **`#exit` 与模块系统关键字**：单元中的 `#exit` 会截断其后所有单元，组装器报告；v4.36.0 的模块系统使用 `module`、`public import` 一类头部语法，它们只能出现在问题头（推断，模块系统细节随 Lean 版本变化，见 W11）。
- **上限**：单元的字节数、问题中的单元数、单行长度都有上限，数值在 0.1 开工记录写定；超限拒绝，不截断源内容。
- **确定性**：组装是纯函数，同一输入逐字节同一输出；段表与摘要一起进入作业的输入绑定（J08）。
- **规模**：0.1 的文件部分估计为一个 M 级任务的一部分（类型、读取、组装与段表约数百行 Rust 加测试，推断）。

**验证方法**

- **性质测试**：任意单元文本（含多字节与四字节字符）下，组装后再按段表切回，逐字节等于各单元；任意虚拟模块中的字符边界区间回映后再映射回去不变。
- **金样**：一组主机问题目录及其组装结果与段表（入 `corpus/`，Z03 的一部分）。
- **负例**：非法 UTF-8、单元内 `import`、未关闭的 `section`、`#exit`、超限、未知内容种类与未知主版本，各至少 1 例，期望的 krino 诊断逐条写定。
- **保存与恢复**（0.4）：经文档服务保存再恢复，快照摘要不变；验证等级按 Z04（主机与设备分别记录）。

**版本落点**

0.1：文件部分；0.4：文档部分（照代码目录）。研究的补充：组装器与段表属文件部分，在 0.1 做，0.4 只换读取来源；若负责人取 (a)，0.4 的文档部分另要“单元编成模块再导入”的 PF-C 作业，规模变大。

**风险**

- 虚拟模块在长问题上编辑时延过大（改动处之后的单元都要重展开）。缓解：对应方式已定（第 24 题），0.1 在主机上用 (b) 实测编辑时延（Z01 的语言服务器测量项），超出时在虚拟模块之内优化（快照复用、按命令的增量），不改对应方式。
- 文档服务的内部格式（krepi 0.2）晚于 krino 0.4 的需要；缓解：0.4 之前一直以主机文件开发，接口按 IF-12 登记。
- Lean 的头部语法与模块系统逐月变化，组装器对头部的检查要随版本更新（E19）。

### G02 问题内的逻辑上下文

**功能描述**

一个问题之内，证明环境保有自己的逻辑上下文：`krino 范围页 :61`「within a problem, the proof environment keeps its own logical context」。本代码定义这个上下文包含什么、怎样版本化、怎样与 CAS 的问题上下文分开：

- **内容**：工具链（Lean 版本与 githash、大数配置、原生端口的构件清单摘要，W11、E05；端口保留上游 githash，负责人已定，krino 第 21 题）；库集与锁定（W12；有 Lake 工程时为工程与 `lake-manifest.json` 的摘要，W03）；导入列表；选项（`set_option` 的白名单与值，如 `maxHeartbeats`、`pp.*`）；问题头中的 `open` 与 `universe` 声明。按 G01 的 (b)，它就是虚拟模块的头。
- **版本**：上下文有自己的版本（环境版本），任何一项改变都前进；上下文版本与各单元的源版本一起构成结果的版本戳（G06）。导入或工具链改变时，Lean 服务端会重启 worker（`lean4@v4.36.0:src/Lean/Server/README.md:40`），所以上下文改变一律使该问题的全部结果陈旧（G11）。
- **与 CAS 上下文分开**：同一问题中的 CAS 变量（kalyx）不是 Lean 的名字，Lean 的定义也不进 CAS 的变量池；两者之间只经显式的、带版本的值交换（例如 kalyx 证书导出的 Lean 文件，作为普通证明作业检查，负责人已定（krino 第 11 题，2026-12-08），Z12）。问题之间默认隔离，由文档服务执行，跨问题、跨文档的复用只走显式导入或库引用（kosmo 的 N13 规则：`koine@5e653aa1:docs/research/kosmo-target/n-documents-linked-values.md:1095`）；跨文档的 Lean 库引用在 0.4 只经 Lake 工程与库集（W 域）提供。
- **影响可靠性的选项**：Lean 有 `debug.skipKernelTC`，其说明写“setting this option to true may compromise soundness because your proofs will not be checked by the Lean kernel”（`lean4@v4.36.0:src/Lean/Environment.lean:76–78`，已核对（源码））。研究的推荐：上下文的选项取白名单，这类选项不在白名单中，写在单元里时由 G05 报告为 krino 警告；检查的可靠性仍只由 S 域的封存导出与双检查器保证，不靠这条过滤。
- **不做的事**：Lake 工程的语义（W01–W08）；库集的选择（W12）；文档服务的问题隔离机制（krepi）；检查时的逻辑环境封存（S02）。

**示例**

```text
问题 P1：头 imports = [Init]，选项 maxHeartbeats = 200000
  单元 U1 定义 theorem a；单元 U2 引用 a → 成立
问题 P2 的单元引用 a → Lean 诊断 unknown identifier（措辞未逐字核实），区间在 P2 的单元内；P1 不受影响
同一问题 P1 中 CAS 区域定义 x := 3；Lean 单元写 example : x = 3 → unknown identifier；
  两者不共享名字，这是设计而不是缺陷
把 P1 的 maxHeartbeats 改为 400000 → 上下文版本前进，P1 全部目标与诊断标为旧（G06、G11），重新展开
单元中写 set_option debug.skipKernelTC true in theorem … → krino 警告“选项不在白名单”；
  展开结果照常显示，但 S 域的检查不受影响（检查读封存导出，由外部检查器重查）
问题头导入了库集之外的模块 → ContextError::ImportNotInLibrarySet，作业不启动
```

**理论基础**

- **Lean 的环境与展开上下文**：环境由导入的模块与已加入的声明组成；展开上下文另有命名空间、打开的名字、选项与宇宙变量（Lean 参考手册，未逐条核对）。逻辑上下文 = 环境的来源（工具链 + 库集 + 导入）+ 展开上下文的初值。
- **模块与信息隐藏**：问题之间的隔离与 N13 同理（Parnas 1972，转引自 kosmo 研究，未核对）。
- **版本选择**：库引用记版本与摘要，不在打开文档时悄悄换成新版本（kosmo 的 N13 所引的最小版本选择，Cox 2018，转引，未核对）；对应 Lake 的 `lake-manifest.json` 锁定（W03）。

**实际应用**

- **Lean**：文件头的 `import`；工程级选项写在 `lakefile` 的 `leanOptions`（未逐条核对）；`set_option … in` 只作用于一条命令。
- **Isabelle**：theory 头的 `imports`；session 定义库集（检索摘要）。
- **Coq/Rocq**：`Require Import` 与 `_CoqProject` 的载入路径（未核对）。
- **TI-Nspire**：变量以问题为边界（`koine@5e653aa1:docs/research/kosmo-target/n-documents-linked-values.md:1113` 附近所引的能力目录原文），这是 casξ“问题”概念的来源。

**接口与结果**

```rust
pub struct ProofContext {
    pub toolchain: ToolchainId,          // Lean 版本、githash、大数配置（与 S14、W11 共用）
    pub library_set: LibrarySetRef,      // 名字、版本、摘要（W12）；Lake 工程时含 manifest 摘要（W03）
    pub imports: Vec<ModuleName>,
    pub options: BTreeMap<OptionName, OptionValue>,   // 只取白名单
    pub preamble: String,                // 头中的 open、universe 等，交 G01 组装
    pub version: ContextVersion,
}
pub enum ContextError { ImportNotInLibrarySet(ModuleName), OptionNotAllowed(OptionName),
                        ToolchainMismatch { want: ToolchainId, have: ToolchainId }, UnknownSchema { major: u16 } }
```

结果：上下文值（随问题保存，G03 登记）；改变时的新上下文版本；错误是类型化的，作业不启动或报告为诊断。

**前置条件**

- G01（组装）、W11（版本政策）、W12（库集）、W03（锁定摘要）。
- 文档服务的问题与作用域（krepi 0.2「文档服务与应用平台」，`koine@5e653aa1:plans/krepi-target-v0.2.md:50`）；kosmo 的 N13（问题隔离、显式导入与库引用，`koine@5e653aa1:plans/kosmo-target-scope.md:761`，0.5 起）。
- 负责人已定（krino 第 11 题）：kalyx 证书导出的 Lean 文件当普通证明作业检查，不专设版本（第 11 题原文；研究曾误写为“不另设通道”，已按事实核验更正）。

**工程要点**

- **白名单而不是黑名单**：选项的白名单随 krino 版本发布，未知选项一律报告；`pp.*` 一类只影响排版的选项进入设置版本（影响 G04 的文字），不进入逻辑上下文的摘要（推断：它们不改变环境）。
- **上下文摘要**：工具链、库集、导入与逻辑相关选项的规范化序列的 SHA-256，供 G11 与 S10 引用；排版选项另算。
- **主机期**：问题目录的 `problem.toml` 就是上下文的主机表示，0.1 的 G03 登记用它的字段。
- **陷阱**：`set_option … in` 写在单元里是合法的 Lean，不能当成“改上下文”；只有问题头里的选项是上下文的一部分。
- **规模**：数据结构与校验约百余行，主要工作在与 W 域的衔接（推断）。

**验证方法**

- 表驱动：每种上下文改动 → 期望的版本前进与陈旧范围。
- 负例：库集外导入、未知选项、`debug.skipKernelTC`、工具链不符，各 1 例。
- 隔离：两个问题各定义同名定理，互不可见（主机上以两个问题目录模拟；0.4 经文档服务重测）。
- 摘要稳定性：选项的次序不同、值相同 → 摘要相同（性质测试）。

**版本落点**

0.1：表示与主机部分；0.4：文档部分（代码目录按研究推导写：上下文的表示，即问题头的导入、选项、工具链与库集，是 0.1 的 G03 登记与 G01 组装都要用的，并决定 IF-12 v1 的 Source 与 Context 两条）。

**风险**

- 若取 G01 的 (a)，逻辑上下文要分散到每个单元的头，本代码的形状改变。
- Lean 的选项名与模块系统语法逐月变化，白名单要随 W11 的版本锁定更新。
- 用户期待 CAS 变量在 Lean 中可见；措辞与界面提示归 I 域。

### G03 证明对象与结果的值表示

**功能描述**

与其他区域共享的证明对象是带版本的值，不是运行时指针：`krino 范围页 :61`「proof objects shared with other regions are versioned values, never runtime pointers」。本代码在 IF-12（文档与语义值）中补登 krino 的值表示需求，并在 0.4 实现它们：

- **补登的义务与时点**：kosmo 目标全集的 IF-12 一行写“kamp、kyklo、krino 与数据应用在各自立项时补登”，并写“krepi 0.2 实例化之前自由更新，之后按接口变更流程并经 krepi 确认”（`koine@5e653aa1:plans/kosmo-target-scope.md:953`，事实核验已核实）。kosmo 的 IF-12 v1 已为证明对象留了一行“Proof objects（L08）”，定义者写 krino（`koine@5e653aa1:plans/kosmo-target-scope.md:1058`）。所以 krino 0.1 要在 krepi 0.2 实例化之前以固定提交登记 v1。
- **登记的值种类**（研究的建议）：(1) 证明单元的源内容（G01）；(2) 问题的逻辑上下文（G02）；(3) 作业的终态摘要（每个作业一个终态，J03；含退出原因与诊断计数，不含全部诊断）；(4) 检查记录（S10 定字段，本代码只定它作为文档值的外壳：类型标签、模式版本、绑定的摘要）；(5) 封存导出的附件引用（S03：摘要与大小，字节作为带版本的附件）；(6) 共享的证明对象：一个定理在别的区域（Notes、kosmo 的检查记录面板）中被引用时的值：定理名、陈述的渲染文本、所属单元与源版本、上下文摘要、最新检查记录的引用与陈旧标记。目标快照、诊断全集、进度与语义记号是可重建的结果缓存，默认不保存（研究的推荐；与 kosmo 的 C07“源与输出分开保存”一致，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:696`）。
- **表示规则**：每个值有类型标签与模式版本（主.次）；版本标注写源、环境、设置、依赖与引擎（工具链）各版本；有上限；未知主版本拒绝，未知次版本的可选字段跳过并原样保留（照 kosmo 的 N17 登记格式，`koine@5e653aa1:docs/research/kosmo-target/n-documents-linked-values.md:1385` 起）。值中不含 Lean 的运行时对象、RPC 引用、元变量编号或 `.olean` 字节：`.olean` 只作 PF-C 一侧的缓存（负责人已定，krino 第 4 题，2026-12-08；S14）。
- **不做的事**：检查记录的字段内容（S10）；文档服务的存储与提交机制（krepi）；kosmo 显示这些值的界面（kosmo 的 U08、I07）。

**示例**

```text
登记项（需求文档中的写法，只写技术内容）：
名称：证明对象引用（shared proof object）
归属：krino 定义的内容
表示：类型标签 krino.proof-object，模式版本 1.0；字段：定理名、陈述的渲染文本（有上限）、
      单元标识、源版本、上下文摘要、检查记录引用（可空）、陈旧标记与理由
版本标注：源版本；环境版本（上下文）；依赖摘要；引擎（工具链）标识
上限：陈述文本的字节数、理由条数（数值写在开工记录）
未知类型或版本：主版本不符拒绝；次版本的可选字段跳过并原样保留
首次需要：krino 0.4（文档部分）
对应的类型与测试：ProofObjectRef；roundtrip_proof_object_ref
—
Notes 中引用定理 a 的证明对象值，a 所在单元改动后 → 值标“陈旧（源已改，版本 7→8）”，不悄悄更新为新陈述
负例：有人把 Lean RPC 会话中的引用句柄编号写进值 → 登记的类型没有这个字段，序列化拒绝
负例：值的模式版本 2.0 到达只认 1.x 的读者 → 拒绝并显示“需要更新的 krino”，原值原样保留
```

**理论基础**

- **消费方先写需求、提供方据此设计并冻结契约**：IF-12 的提供方是 krepi，krino 与 kosmo 是消费方（kosmo 的 N17 的理论基础，`koine@5e653aa1:docs/research/kosmo-target/n-documents-linked-values.md:1408`）。
- **模式演进**：登记项只增，改变已有项的含义时主版本加一（与 Protocol Buffers“字段号不复用”同一原则，转引自 kosmo 的 N17）。
- **为什么不能存 `.olean` 或运行时对象**：`.olean` 是运行时对象的转储，装载时只查文件头、版本、标志与 githash，不校验结构（事实核验，`lean4@v4.36.0:src/library/module.cpp:490`）；它与工具链的提交锁死（事实核验）。作为文档值，它既不可移植，又绕过检查。
- **引用而不是复制**：共享的证明对象记引用与摘要，被引用一方改变时引用者陈旧（G11），这是“导入的快照语义”（kosmo 的 N13）在证明对象上的对应。

**实际应用**

- **kosmo 的 IF-12 v1**：以固定提交登记 9 条（`koine@5e653aa1:plans/kosmo-target-scope.md:953` 的登记格），“以后”各行列出证明对象等待 krino 定义。这是 krino 照做的直接先例。
- **Jupyter nbformat**：输出与源一起存在笔记本里，带 MIME 类型（转引，未核对）；casξ 的规则更严：结果是带版本的缓存，不是源的一部分。
- **Isabelle 的 session heap**：把展开结果存成堆映像（未核对细节），对应 Lean 的 `.olean`；两者都是缓存而不是可交换的值。
- **Lean 的 `.ilean`**：引用信息的索引文件，是可重建的缓存（未核对细节）。

**接口与结果**

```rust
pub struct ValueHeader { pub tag: &'static str, pub schema: (u16, u16) }
pub struct VersionTags { pub source: Option<SourceVersion>, pub context: Option<ContextVersion>,
                         pub settings: Option<SettingsVersion>, pub deps: Option<Digest>, pub engine: Option<ToolchainId> }
pub enum KrinoValue {
    Source(ProofUnit, SourceSnapshotRef),       // G01
    Context(ProofContext),                      // G02
    JobOutcome(JobOutcomeSummary),              // J03 的终态摘要
    CheckRecord(CheckRecordRef),                // 字段由 S10 定
    SealedExport(AttachmentRef),                // S03
    ProofObjectRef(ProofObjectRef),
}
pub enum DecodeError { UnknownTag, MajorMismatch { have: u16, want: u16 }, OverLimit, Malformed }
```

结果：0.1 交需求文档（固定提交，条数）与每条对应的类型或测试名；0.4 实现编码与解码，接文档服务。

**前置条件**

- G01、G02、S03、S10、J03（各值的内容）。
- IF-12 的定义：`koine@5e653aa1:docs/architecture/interfaces.md:27`（文档/问题/页/区域、源/环境/设置版本、类型化变量、增量依赖、纯计算缓存键与版本提交）。
- krepi 0.2 实例化的时点（自由更新的截止，事实核验）；krepi 0.2「文档服务与应用平台」交付文档服务（0.4 的实现部分以它为前提）。
- 负责人已定（krino 第 19 题，2026-12-08，第 5 题的展开）：0.1 给 krepi 0.2 的输入在 krepi 0.2 实例化之前交；IF-12 自由更新期的截止（`koine@5e653aa1:plans/kosmo-target-scope.md:953`）是独立依据。

**工程要点**

- **需求文档的位置**：krino 仓库 `docs/requirements/typed-values.md`（暂名，与 kosmo 同名的先例），只写技术内容；版本、代码与登记提交的对照只记在 koine 的接口表（照 `koine@5e653aa1:plans/kosmo-target-scope.md:953` 的“登记”一列）。
- **每条对应一个类型或测试**：照 kosmo 的 N17 验证方法第 1 条，由脚本核对。
- **行尾与编码**：源内容只用 LF 的规则（G01）写进 Source 一条。
- **陈旧标记的语义**：由 G11 与 S13 定，本代码只给字段。
- **登记节奏**：v1 在 0.1；0.4 实现时按实际保存的内容更新为 v2（经 krepi 确认）；1.0 冻结（照代码目录）。
- **规模**：0.1 的登记是一个 S–M 级任务（需求文档加类型骨架与测试名，推断）。

**验证方法**

- 登记项与类型或测试一一对应（脚本核对，每项至少一个测试名）。
- 往返测试：每个值种类编码再解码逐字节相同；未知主版本、超限、未知标签的负例。
- 静态检查：值类型中不出现指针、句柄或 Lean 内部编号一类的字段（审查核对加类型白名单测试）。
- 0.4：经文档服务保存与重开后值不变；陈旧标记随依赖改变出现（G11 的事件脚本）。

**版本落点**

0.1：需求登记部分；0.4：实现部分；1.0：冻结部分（照代码目录）。

**风险**

- 错过 krepi 0.2 实例化之前的自由更新窗口，之后每次改动都要走接口变更流程并经 krepi 确认（事实核验）。缓解：G03 排在 0.1 的队首。
- S10 的记录字段到 1.0 才冻结，0.4 之前记录的外壳要预留扩展。
- 单元与模块的对应方式已定为 (b)（负责人已定，krino 第 24 题，2026-12-08）；IF-12 v1 的 Source 与 Context 两条按虚拟模块登记：Source 是单元在问题中的一段，Context 是虚拟模块的头（导入与选项）。

### G04 目标状态的类型化结果

**功能描述**

光标处的目标快照：在某个证明单元的某个源版本中，给定一个 UTF-8 字节位置，返回该处的证明状态，作为带版本的类型化结果：`krino 范围页 :62`「Goal states and diagnostics from elaboration, returned as typed results for the source version they were computed from」。内容：

- **定位**：单元、源版本、上下文版本、字节位置；模式（策略模式、项模式，或该处没有目标）。
- **策略模式**：每个目标的情形名（`case succ` 中的 `succ`，可空）、按类型分组的假设（若干名字共用一个类型，`let` 绑定另带值，另标“是实例”“是类型”）、结论，以及结论前的提示符（通常是 `⊢`，`conv` 目标不同）。Lean 的交互目标正是这样分组的：`InteractiveHypothesisBundle` 有 `names`、`type`、`val?`、`isInstance?`、`isType?`，`InteractiveGoal` 有 `userName?`、`goalPrefix`（`lean4@v4.36.0:src/Lean/Widget/InteractiveGoal.lean`，2026-12-08 读，已核对）。
- **项模式**：期望类型与该项的源区间（`InteractiveTermGoal` 的 `range`）。
- **前后状态**：光标在一条策略之后时给“执行后”的状态，之前给“执行前”的状态；Lean 以 `useAfter` 区分（`lean4@v4.36.0:src/Lean/Server/FileWorker/RequestHandling.lean:189–208`，已核对（源码））。“目标为空”表示该处策略状态没有剩余目标，不表示定理已证明。
- **数据形态**：kosmo 的 C12 研究列了三种：(a) 纯文本目标；(b) 带标注的结构化文本；(c) 先 (a)、接口为 (b) 预留字段，并推荐 (c)（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1127`）。本研究核对上游后的推荐是 (c) 的一个变体：**结构骨架加纯文本叶子，标注预留**。理由：上游的结构化目标本来就把情形名、假设组与结论分开，骨架不用从字符串里解析；而每个类型的文字由同一个排版器给出（`$/lean/plainGoal` 的每目标字符串就是交互目标的 `pretty`，`lean4@v4.36.0:src/Lean/Server/FileWorker/RequestHandling.lean:214–226`），叶子取纯文本即可；子项的类型与跳转（`CodeWithInfos` 的标注）预留字段，到 kosmo 的界面需要时再填。它是 IF-25 证明一份的内容，形态的最终写定在 I04，经 kosmo 会签（负责人已定，krino 第 10 题，2026-12-08）；这一形态是推荐默认“IF-25 目标快照”，负责人已接受（krino 第 29 题，2026-12-08）。
- **不做的事**：绘制、固定与跳转（kosmo 的 C12，I06 的交互数据）；“证明通过”（S 域与 I02）；目标的差异标记（`isInserted?`、`isRemoved?`）先不交，作为可选字段预留（研究的推荐）。

**示例**

```text
单元 U（源版本 s12）：
  theorem t (n : Nat) : n + 0 = n := by
    induction n with
    | zero => rfl
    | succ k ih => sorry
光标在第 4 行的 sorry 之前（UTF-8 字节 b）→
  GoalSnapshot { unit: U, source: s12, at: b, mode: Tactic,
    goals: [ { case: "succ", hyps: [ {names:["k"], type:"Nat"}, {names:["ih"], type:"k + 0 = k"} ],
               prefix: "⊢", target: "k + 1 + 0 = k + 1" } ] }
光标在第 3 行 rfl 之后 → goals: []（“无目标”，界面不得写成“已证明”）
光标在第 1 行的类型 n + 0 = n 中 → mode: Term，期望类型 Prop 与该项的区间
光标在 theorem 之前的空行 → mode: None（该处没有目标）
负例：对 s12 发出的请求在单元已是 s13 时返回 → 丢弃（G06），不交视图
负例：某个假设的类型排版后长 300 KB → 该叶子截断到上限，标“截断，原长 n 字节”，其余目标照常
（目标与类型的文字是示意，Lean 实际的排版未逐字核实）
```

**理论基础**

- **策略框架**：策略证明把一个目标（元变量）逐步换成若干子目标；每个目标带局部上下文（假设）与目标类型。展开时，信息树（InfoTree）为每条策略记录执行前后的目标列表（`goalsBefore`、`goalsAfter`），服务端按光标位置在信息树中找到策略信息再取目标（`lean4@v4.36.0:src/Lean/Server/FileWorker/RequestHandling.lean:189–208`，已核对（源码））。
- **反排版**：目标中的项由反排版器（delaborator）与排版器变成文字，`pp.*` 选项改变文字而不改变项；所以文字属于设置版本（G02），不能拿来比较逻辑内容（陈述对照在 S08，用导出而不是文字）。
- **带标注的文本**：Lean 的交互代码（`CodeWithInfos`，一种带标注的树形文本）把每个子项的位置与类型信息挂在文字片段上；这是 ProofWidgets 与 infoview 悬停的基础（Nawrocki、Ayers 与 Ebner，ITP 2023，转引自 kosmo 研究，已核对摘要）。
- **异步文档模型**：结果只对其版本有效（Isabelle/PIDE，转引自 kosmo 研究，检索摘要）。

**实际应用**

- **VS Code 的 Lean 扩展与 infoview**：显示策略状态（假设与目标）、项模式的期望类型、固定；它调用 RPC 方法取交互目标，而不是 `plainGoal`（kosmo 研究转引的 Zulip 讨论，检索摘要；方法名在 `lean4@v4.36.0:src/Lean/Server/ProtocolOverview.lean:459–466`，已核对（源码））。
- **`$/lean/plainGoal`**：回复只有 `rendered`（Markdown）与 `goals`（每目标一段字符串），没有情形名与假设的分隔（`lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:100–113`，已核对（源码））。若只用它，骨架要从字符串里解析，脆弱（推断）。
- **Lean REPL**（leanprover-community/repl，Apache-2.0）：`sorries` 带期望类型字符串，策略模式返回 `goals` 字符串列表（README，2026-12-08 读，已核对）。
- **Isabelle/jEdit**：Output 与 State 面板显示证明状态，内容带标记（markup），可悬停（检索摘要）。
- **Coq/Rocq**：coq-lsp 与 jsCoq 有目标面板（未核对接口）。

**接口与结果**

```rust
pub struct GoalSnapshot {
    pub stamp: VersionStamp,               // 单元、源版本、上下文版本、依赖摘要（G06）
    pub at: ByteOffset,
    pub mode: GoalMode,                    // Tactic | Term | None
    pub goals: Vec<Goal>,                  // Tactic 时
    pub term: Option<TermGoal>,            // Term 时
    pub truncated: Option<Truncation>,
}
pub struct Goal { pub case: Option<String>, pub hyps: Vec<HypBundle>, pub prefix: String, pub target: Leaf }
pub struct HypBundle { pub names: Vec<String>, pub ty: Leaf, pub value: Option<Leaf>, pub is_instance: bool, pub is_type: bool }
pub struct TermGoal { pub expected: Leaf, pub hyps: Vec<HypBundle>, pub range: ByteRange }
pub struct Leaf { pub text: String, pub annotations: Option<AnnotationsRef> }   // 标注预留，0.1 恒为 None
pub enum GoalError { NoInfoAtPosition, Stale, Cancelled, ServerError(String), Truncated }
```

结果：只读的值；“无目标”是 `goals` 为空的正常结果；`GoalError` 是类型化错误，不当作目标显示。字段名与 kosmo 的草图（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1106`、`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:794`）一一对应，差别只在假设按类型分组（kosmo 草图的 `Hyp { names, type }` 已经是分组的形状）与新增 `prefix`、`value`。

**前置条件**

- G08（取数的通道：结构化目标只在 RPC 或前端 API 两条通道上可得）、G07（光标位置的换算）、G06（版本过滤）、G01（段表回映）。
- I04（IF-25 证明一份的契约，负责人已定，krino 第 10 题）；kosmo 编程与证明版的 C12、U08（消费方）。
- E11、E12（设备上的前端与语言服务器，0.3）。

**工程要点**

- **取数路径**：经 RPC 时要先建 RPC 会话（`$/lean/rpc/connect`），并定期发 `$/lean/rpc/keepAlive`（`lean4@v4.36.0:src/Lean/Server/ProtocolOverview.lean:423–441`，已核对（源码）），返回值中的 `WithRpcRef` 句柄只在会话内有效，krino 立即把它们扁平化成文字，不外传（共同约定“不序列化运行时内存”）。
- **扁平化**：带标注的文本按树遍历拼成文字；文字与 `plainGoal` 的对应字符串应逐字相同（同一个 `pretty`），这一点作为测试的对照（验证方法）。
- **代价与节流**：服务端把取目标标为“代价高”的任务（`mapTaskCostly`，`lean4@v4.36.0:src/Lean/Server/FileWorker/RequestHandling.lean:193`）；光标移动时的节流在 I06，本代码保证每个请求可取消（G09）。
- **上限**：目标个数、每个叶子的字节数、假设组数各有上限，超限截断并标明。
- **排版选项**：`pp.*` 的取值进入设置版本；默认取 Lean 的默认值，不在 0.1 引入自定义排版。
- **Unicode**：目标文字大量使用 `∀`、`→`、`ℕ`、下标等字符，字体覆盖是 kosmo 的 G05（kosmo 目标全集 `koine@5e653aa1:plans/kosmo-target-scope.md:154` 一带，转引自规划草案），本代码只保证文字是合法 UTF-8。
- **规模**：类型、RPC 调用与扁平化约数百行，加录制测试（推断）。

**验证方法**

- **独立对照**：同一位置的交互目标扁平化后，与 `$/lean/plainGoal` 的 `goals` 逐条逐字相同（两条上游路径，同一排版器，可发现 krino 扁平化的错误，不能发现排版器本身的错误）。
- **金样**：G13 录制包中的目标快照（含情形名、`let` 值、实例假设、`conv` 目标、项模式、无目标、四字节字符）。
- **负例**：过期回复丢弃、位置在没有信息处、叶子超限、RPC 会话失效后重建，各至少 1 例。
- **性质测试**：任意位置请求，返回结果的版本戳等于请求时的版本戳，或结果被丢弃。

**版本落点**

0.1、0.4（照代码目录）。研究的补充：0.1 的主机部分含 RPC 取数与扁平化；0.3 设备上的取数随 G08 的 0.3 部分，0.4 交 kosmo 的 C12。

**风险**

- RPC 方法与交互目标的结构不是 Lean 承诺的稳定接口，月度版本可能改名或改字段；缓解：适配集中在一处，E19 的升级演练对 G13 录制包做差异比较（E19 已写进演练内容）。
- 数据形态若后改，kosmo 的 C12 要重写；预留字段降低但不消除这一风险（kosmo 研究的同一判断，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1147`）。
- 用户把“无目标”读成“已证明”；措辞归 I03，本代码不提供任何“已证明”的字段。

### G05 诊断的类型化结果

**功能描述**

每条文本诊断带源文件或单元、源版本与 UTF-8 字节半开区间（`krino 范围页 :62`），另带严重性与消息。本代码定义诊断的类型与诊断集：

- **诊断**：单元（或问题头）、版本戳、主区间（UTF-8 字节半开区间）、完整区间（Lean 的 `fullRange`：显示时截短的错误保留语义上的完整范围）、严重性（错误、警告、信息、提示）、代码与来源（Lean 或 krino）、消息文字（有上限）、LSP 标签（不必要、已弃用）、Lean 标签（`unsolvedGoals`、`goalsAccomplished`）、是否静默、相关位置（各自也换算成单元内字节区间）。Lean 的诊断正好带这些字段（`lean4@v4.36.0:src/Lean/Data/Lsp/Diagnostics.lean:122–151`，已核对（源码））。
- **诊断集**：某单元某版本的全部诊断，带“是否完整”：展开仍在进行时是部分的（G10 的进度未清空），清空后才是完整的；带截断计数。
- **静默消息**：Lean 把“goals accomplished”一类消息标为静默（`isSilent?`），VS Code 不画波浪线、不进“全部消息”（`lean4@v4.36.0:src/Lean/Data/Lsp/Diagnostics.lean:128–134`）。krino 照传静默标志与 Lean 标签，界面怎样显示归 kosmo 与 I03；任何诊断（包括 `goalsAccomplished`）都不映射到检查或验收状态。
- **krino 自己的诊断**：G01 的组装错误、G02 的上下文错误、G07 的位置错误以“来源 krino”进入同一个集合，严重性与 Lean 的同一套词汇。
- **不做的事**：列表的分组、过滤、跳转（kosmo 的 C12）；编辑器中的波浪线（kosmo 的 C08）；C 编译与链接错误的归因（Y05，它复用本代码的类型）；检查器的拒绝理由（S 域，属检查记录，不是展开诊断）。

**示例**

```text
单元 U（s12）第 1 行 theorem t … := by … sorry
  → { severity: Warning, range: [声明名的字节区间), message: "declaration uses 'sorry'", source: Lean }
单元 U 证明未完成
  → { severity: Error, lean_tags: [UnsolvedGoals], range: 截短区间, full_range: 整个 by 块 }
证明完成
  → 一条静默的信息诊断，lean_tags: [GoalsAccomplished]；krino 照传，状态仍是“展开完成”，不是“证明通过”
问题头的 import 找不到模块 → 归问题头（不归任何单元），严重性 Error；同时进度报告致命错误（G10）
负例：s12 的诊断在单元已是 s13 时到达 → 丢弃（G06）
负例：一个单元产生 10 万条警告（宏展开循环）→ 集合截断到上限，标“截断，原有 100000 条”
（消息原文未逐字核实）
```

**理论基础**

- **LSP 的诊断模型**：区间、严重性、代码、来源、消息、标签与相关信息（LSP 3.17，kosmo 研究已核对）。LSP 的 `publishDiagnostics` 只在参数中带可选的文档版本；krino 把版本作为必有字段。Lean 另有“增量诊断”扩展：客户端声明支持时，服务端可以只发新增的诊断让客户端追加（`isIncremental?`，`lean4@v4.36.0:src/Lean/Data/Lsp/Diagnostics.lean:159–171`；客户端能力 `incrementalDiagnosticSupport?`，`src/Lean/Data/Lsp/Capabilities.lean:72`，已核对（源码））。
- **消息日志**：Lean 的展开把消息写进消息日志，消息数据可带标签与交互内容；纯文本消息是交互消息的一个投影（`DiagnosticWith String` 与交互诊断，`lean4@v4.36.0:src/Lean/Data/Lsp/Diagnostics.lean:139–142`）。
- **展开不是检查**：`krino 范围页 :80`；“没有策略报错”从不算证明通过（`krino 范围页 :110`「the absence of tactic errors」）。

**实际应用**

- **VS Code 与 infoview**：问题面板与“Messages”；静默消息只在“Messages”中（Lean 源码注释，已核对（源码））。
- **`lean --json`** 与 **Lean REPL**：消息带 `pos`、`endPos`（行与列）、严重性与文字（调研报告已核实；REPL README，2026-12-08 读，已核对）。列按码点计（调研报告），也要换算（G07）。
- **rustc 的 JSON 诊断**：区间同时带字节偏移与行列（未核对），是“字节为主、行列为辅”的先例。
- **kosmo 的 C08 草图**：`Diagnostic { unit, version, range, severity, code, message, related }`（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:758`），本代码是它的超集。

**接口与结果**

```rust
pub struct Diagnostic {
    pub stamp: VersionStamp, pub place: Place,          // Unit(UnitId) | Header
    pub range: ByteRange, pub full_range: ByteRange,     // UTF-8 字节半开区间，对单元内的原始字节
    pub severity: Severity,                              // Error | Warning | Information | Hint
    pub code: Option<String>, pub source: DiagSource,    // Lean | Krino
    pub message: Bounded<String>,
    pub tags: Vec<LspTag>, pub lean_tags: Vec<LeanTag>,  // LeanTag::{UnsolvedGoals, GoalsAccomplished}
    pub silent: bool, pub related: Vec<Related>,
}
pub struct DiagnosticSet { pub stamp: VersionStamp, pub complete: bool, pub items: Vec<Diagnostic>, pub truncated: Option<u64> }
```

结果：诊断集是只读的值；`complete` 由 G10 的进度决定；Lean 没有给严重性时按 LSP 的约定交由客户端解释，krino 取“错误”并记下（研究的推荐，宁严勿宽）。

**前置条件**

- G07（位置）、G06（版本）、G10（完整性）、G08（通道）、G01（段表）。
- kosmo 的 C08、C12（消费方）；I04（契约）；Y05（编译错误复用本类型）。

**工程要点**

- **先不声明增量诊断**：0.1 的客户端不声明 `incrementalDiagnosticSupport`，每次收到的都是该版本的完整替换集合，语义最简单；以后为节省带宽再开，替换与追加两种语义都要测（研究的推荐）。
- **区间的原始单位**：LSP 通道给 UTF-16 的行列；`--json` 与 REPL 给 1 起的行与码点列；三者都经 G07 换算成虚拟模块的字节，再经段表回映。
- **上限与截断**：条数与消息长度有上限；截断时保留错误优先、按位置排序的前若干条（研究的推荐）。
- **去重**：同一区间同一消息只留一条（宏展开有时重复报告，推断）。
- **规模**：类型与换算约百余行（推断）。

**验证方法**

- **差分**：同一文件经语言服务器得到的完整诊断集，与 `lean` 批处理（`--json`）的诊断，按区间与消息比对，应只差位置单位（两条上游路径，独立换算）。
- **金样**：G13 中的诊断集，覆盖 `sorry`、未完成目标、静默的完成消息、问题头错误、相关位置、四字节字符附近的区间。
- **负例**：过期丢弃、超限截断、严重性缺失、区间落在问题头，各 1 例。
- **表驱动**：`goalsAccomplished` 与任何诊断组合都不改变检查状态（与 I03 的显示表联测）。

**版本落点**

0.1、0.4（照代码目录）。

**风险**

- 诊断文字随 Lean 版本改变，金样要随 E19 的演练更新；文字不参与任何判定。
- 静默消息与 Lean 标签的语义可能变化；krino 只照传，不据它们做逻辑判断。

### G06 源版本绑定与旧诊断过滤

**功能描述**

诊断与结果只对计算它们的源版本显示，旧版本的诊断不标在新输入上：`krino 范围页 :62`「a diagnostic of an older version is never shown on newer input」。本代码定义版本戳与三层过滤：

- **版本戳**：（单元，源版本，上下文版本，依赖摘要）。源版本在单元内单调；按 G01 的 (b)，一个问题的虚拟模块另有 LSP 文档版本，会话维护一张“LSP 版本 → 各单元源版本”的对照表。
- **第一层，Lean worker**：worker 的唯一输出线程在写出前丢弃版本号小于当前最大文档版本的 `publishDiagnostics`、`$/lean/fileProgress` 与 ilean 通知；源码注释写明“与回复不同，通知总可以静默丢弃”（`lean4@v4.36.0:src/Lean/Server/FileWorker.lean:498–527`，已核对（源码））。也就是说，**请求的回复（取目标、悬停、语义记号）不经这一层过滤**，旧版本的回复照样会到。
- **第二层，krino 会话**：每个请求在发出时记下当时的版本戳，回复到达时与当前版本比较，不同则丢弃；编辑时对未完成的请求发 `$/cancelRequest`（Lean 也会把旧请求标为“因编辑取消”，`lean4@v4.36.0:src/Lean/Server/RequestCancellation.lean:16–37`），但不依赖它。
- **第三层，kosmo 控件**：kosmo 的 C08、C12 只接受版本戳与当前版本相等的结果（`kosmo@dc0f347:docs/scope.md:157`）。行模式前端（I01）同样只显示当前版本。
- **“检查中”状态**：源改变后旧结果立即隐藏，状态写“结果属于版本 $n$，正在处理版本 $n+1$”（kosmo 的 U08 研究的写法，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:757`）；措辞归 I03。
- **内容相同的新版本**：撤销回到与旧版本相同的文本时，版本仍前进（kosmo 的 C07 示例）；结果可以按快照摘要与上下文、依赖相同而复用，但标的是新版本（研究的推荐）。
- **不做的事**：作业的唯一终态与“取消、失败或陈旧的作业不再发布更新”（J03）；依赖与库改变导致的陈旧（G11）。

**示例**

```text
单元 U：s12 → 编辑 → s13
  s12 的诊断通知在 s13 之后到达 → 第一层已丢弃（Lean worker 的出口）
  s12 时发出的取目标请求在 s13 之后回复 → 第一层不丢；第二层按请求时的版本戳丢弃
  界面：s12 的目标与诊断立即隐藏，显示“结果属于版本 12，正在处理版本 13”
撤销 → s14，文本与 s12 相同，上下文与依赖未变 → 可复用 s12 的诊断集，但标 s14
负例：某结果的版本戳大于当前版本（只可能是 krino 的缺陷）→ 拒绝并记内部错误，不显示
负例：两个单元同属一个虚拟模块，只编辑 U2 → U1 的结果版本戳不变，仍显示；U2 及其后的单元转为“处理中”
```

**理论基础**

- **版本化的文档模型**：Isabelle/PIDE 的事件流带显式的文档版本标识，前端只显示与当前版本相符的结果（检索摘要）。
- **单调版本与乐观并发**：版本是单调计数；结果携带它所依据的版本，消费时比较，过期即丢——与乐观并发控制中的版本校验同形（推断）。
- **请求与通知的不对称**：JSON-RPC 的请求必须有回复，通知可以丢弃；所以过滤必须在请求一方按发出时的版本做（Lean 源码注释，已核对（源码））。

**实际应用**

- **Lean worker 的输出线程**（上文第一层）。
- **kosmo 的重交输入测试**：旧作业的结果晚到时只属于旧源版本，从不替换新结果（`kosmo@dc0f347:docs/scope.md:196–201`），这是 kosmo 对 kalyx 作业已经实现的同一规则。
- **LSP 3.17 的拉取式诊断**用 `resultId` 判断上次的报告是否仍有效（kosmo 研究已核对）；Lean 用的是推送式加版本号。

**接口与结果**

```rust
pub struct VersionStamp { pub unit: UnitId, pub source: SourceVersion, pub context: ContextVersion, pub deps: Digest }
pub struct Versioned<T> { pub stamp: VersionStamp, pub value: T }
pub enum Admission { Current, Stale, Future }
pub fn admit(stamp: &VersionStamp, current: &CurrentVersions) -> Admission;
pub struct LspVersionMap { /* LSP 文档版本 → 各单元的源版本，单调 */ }
```

结果：`Current` 才交给消费方；`Stale` 丢弃并计数；`Future` 是缺陷。

**前置条件**

- G01（源版本与段表）、G02（上下文版本）、G11（依赖摘要）、G09（会话与取消）。
- kosmo 的 C08、C12 的同一规则；J03（作业层的终态与陈旧）。

**工程要点**

- **对照表的单调性**：LSP 文档版本只增；对照表在会话重启（模块头改变）时清空并从新版本开始。
- **节流不靠时间**：Lean 的 `server.reportDelayMs` 是服务端的去抖，krino 的测试以 `waitForDiagnostics` 同步，不依赖墙钟。
- **复用的条件**：快照摘要、上下文版本与依赖摘要三者都相同才复用；复用只在会话内，不跨工具链。
- **规模**：数十行逻辑，主要工作在事件脚本测试（推断）。

**验证方法**

- **事件脚本**：编辑、回复、通知的各种交错次序（提前、延后、乱序），期望“从不显示旧版本”。
- **有界穷举**：两到三个版本、若干消息的全部交错，在小模型上穷举检查不变式“显示的结果版本 = 当前版本”（研究的推荐，用 Rust 的穷举测试或模型检查器）。
- **联测**：与 Lean 真服务端跑“快速连续编辑”的脚本，统计第二层丢弃的回复数，确认第一层只覆盖通知。

**版本落点**

0.1、0.4（照代码目录）。

**风险**

- 把第一层当成全部过滤，导致旧目标显示在新文本上；本研究已核对上游只过滤通知，第二层是必需的。
- 虚拟模块中单元的版本对照出错；缓解：对照表的单调性与段表一起做性质测试。

### G07 UTF-8 字节区间与 UTF-16 位置的换算

**功能描述**

Lean 语言服务器只用 UTF-16 位置、没有位置编码协商；krino 换算成 UTF-8 字节区间，kosmo 不处理 UTF-16。本代码是位置换算的全部：

- **事实**：LSP 的 `Position` 是 0 起的行与 UTF-16 码元列，Lean 内部多用 UTF-8 字节偏移，诊断内部用 1 起的 `Lean.Position`（行、按码点计的列）；列号“宽松接受”，超出行长取行长（`lean4@v4.36.0:src/Lean/Data/Lsp/BasicAux.lean:26–29`，已核对（源码））。服务端初始化时不声明 `positionEncoding`，全副本检索为 0 处（事实核验，已核实）；按 LSP 3.17，服务端不声明时位置编码缺省为 UTF-16，UTF-16 是服务端必须支持的编码（LSP 3.17 规范，2026-12-08 读，已核对）。所以“协商 UTF-8”这条路在 v4.36.0 上不存在，换算是必需的。这回答了 kosmo 研究标“未核实”的一点（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1094`）。
- **三种换算**：(1) LSP 位置（行，UTF-16 列）↔ 虚拟模块的 UTF-8 字节偏移；(2) Lean 位置（1 起的行，码点列；来自 `--json` 与 REPL）↔ 字节偏移；(3) 虚拟模块的字节偏移 ↔（单元，单元内偏移），经 G01 的段表。
- **对着原始字节换算**：服务端内部把 CRLF 换成 LF（行列不变，字节偏移改变）。krino 永远从行列出发、对着自己持有的快照字节换算，不使用 Lean 内部的 `String.Pos` 字节偏移（例如 RPC 回复中若出现内部偏移）。按 G01 的推荐源内容只有 LF，这个差别消失，但换算器仍要对 CRLF 正确。
- **边界情形**：四字节字符（如 `𝔽`，U+1D53D）在 UTF-16 中占两个码元；位置落在代理对中间时，Lean 的换算因自然数减法饱和而“向后取整”到该字符之后（由 `lean4@v4.36.0:src/Lean/Data/Lsp/Utf16.lean:50–60` 的递归读出，推断）；krino 在严格模式下拒绝这样的位置，在容忍模式下照 Lean 的取整并记录（研究的推荐）。列号超出行长时照 Lean 的“取行长”规则。
- **UD-20 的结论**：kosmo 的发现 UD-20 已延后，解除条件是“`krino` 立项并与 kosmo 定接口或 C08、C12 实例化”（`koine@5e653aa1:progress/projects/kosmo-0.1.md:285`）。本代码给出的结论是“换算归 krino，kosmo 只收 UTF-8 字节区间”，经 I04 写进 IF-25 证明一份，由 kosmo 会签后关闭 UD-20。
- **不做的事**：字素簇与显示宽度（kosmo 的 C07、G04）；编辑器光标的移动规则（kosmo）。

**示例**

```text
一行源文本：h : 𝔽 → ∀ x, x = x
  h、空格、:、空格 各 1 字节、1 个 UTF-16 码元；𝔽 为 4 字节、2 个码元；→ 为 3 字节、1 个码元
  “→”的 LSP 列 = 1+1+1+1+2+1 = 7；它在该行的 UTF-8 字节偏移 = 1+1+1+1+4+1 = 9
  所以 LSP (行 r, 列 7) ↔ 行首 + 9 字节
负例：LSP 列 5 落在 𝔽 的代理对中间 → 严格模式拒绝 PositionError::InsideSurrogatePair；
      容忍模式照 Lean 取到 𝔽 之后（列 6，字节 8）并记一条内部警告
负例：LSP 列 999 超出行长 → 照 Lean 取行尾，并记“列号越界”
CRLF：源 "a\r\nb"（只在外部导入的文件中出现）→ LSP (1, 0) 对应原始字节 3；
      Lean 内部字节偏移是 2（规范化之后），krino 不用后者
`--json` 的位置 {line: 1, column: 7}（1 起的行、码点列）→ 同一行中第 7 个码点之后 → 字节偏移按码点逐个累加
```

**理论基础**

- **编码**：UTF-8 以 1–4 字节编码一个码点；UTF-16 以 1 个码元编码基本多文种平面的码点，以代理对（2 个码元）编码其余码点（Unicode 标准第 3 章，未逐条核对）。三种单位的换算在一行之内是线性扫描；以每行的“非 ASCII 字符表”加速后，单次换算为 $O(\log k)$，其中 $k$ 是该行非 ASCII 字符的个数（推断）。
- **LSP 3.17 的位置编码**：客户端在 `general.positionEncodings` 中列出可用编码，服务端在初始化结果中选一种，缺省 `utf-16`；`utf-8` 按字节计（已核对）。
- **为什么换算归产生方**：只有持有原始文本与服务端约定的一方能正确换算；把 UTF-16 推给 kosmo，会让 kosmo 的所有文本控件多一套单位（kosmo 研究的判断，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1126`）。

**实际应用**

- **Lean 自己的换算函数**：`lspPosToUtf8Pos`、`utf8PosToLspPos`、`utf8RangeToLspRange`、`lspRangeToUtf8Range`（`lean4@v4.36.0:src/Lean/Data/Lsp/Utf16.lean:82–103`，已核对（源码））。krino 在 Rust 中重写同样的换算，以 Lean 的行为作对照。
- **coq-lsp**：有 UTF-8 与 UTF-16 偏移的换算函数，文档写“以后支持设置协议编码”（ocaml.org 上的包文档，检索摘要），与 Lean 同样停在 UTF-16。
- **ropey**：提供 UTF-16 码元的换算函数（kosmo 研究，ropey 1.6.1 文档已核对，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:664`）。krino 不在 kosmo 一侧用它，是 krino 内部可选的实现依赖。
- **VS Code**：编辑器内部即 UTF-16，所以 LSP 的缺省是 UTF-16（推断）。

**接口与结果**

```rust
pub struct LineIndex { /* 行首字节偏移；每行的非 ASCII 字符表 */ }
impl LineIndex {
    pub fn new(bytes: &[u8]) -> Result<LineIndex, InvalidUtf8>;          // 认 LF 与 CRLF
    pub fn lsp_to_byte(&self, p: LspPosition, mode: Strictness) -> Result<ByteOffset, PositionError>;
    pub fn byte_to_lsp(&self, b: ByteOffset) -> Result<LspPosition, PositionError>;
    pub fn lean_to_byte(&self, line1: u32, col_codepoints: u32) -> Result<ByteOffset, PositionError>;
}
pub enum PositionError { LineOutOfRange, ColumnClamped, InsideSurrogatePair, NotCharBoundary }
pub enum Strictness { Strict, LeanCompatible }
```

结果：字节偏移或类型化错误；“列号被截到行尾”在容忍模式下是带警告的成功。

**前置条件**

- G01（原始字节与行尾规则、段表）。
- UD-20 的关闭经 I04 与 kosmo 会签（负责人已定，krino 第 10 题）。
- 不依赖任何设备能力。

**工程要点**

- **纯 Rust、无外部依赖**：约 200–400 行（推断），ASCII 行走快速路径。
- **一处实现，三处使用**：诊断（G05）、目标请求的光标（G04）、进度（G10）、语义记号与悬停（G12）都经同一个 `LineIndex`。
- **请求方向**：krino 发出的位置都由 UTF-8 字节位置换算而来，永远落在字符边界，不会落在代理对中间；只有接收方向需要容错。
- **版本**：`LineIndex` 与快照一一对应，随快照缓存；编辑后重建（或增量更新受影响的行）。
- **规模与顺序**：0.1 第一批就做，它是 G04、G05、G10、G13 的共同前提。

**验证方法**

- **独立答案来源**：Rust 标准库的 `str::encode_utf16().count()` 与 `char_indices()` 给出每个字符边界的 UTF-16 列与字节偏移，作对照实现（与被测代码分开写）。
- **性质测试与模糊测试**：任意 Unicode 文本（含四字节字符、组合字符、CRLF 与 LF 混合、空行、无结尾换行）上，字符边界的“字节 → LSP → 字节”往返为恒等；“LSP → 字节”对任意列（含代理对中间、越界）不崩溃，结果与 Lean 规则一致。
- **与 Lean 实测对照**：G13 录制中专设含 `𝔽`、`ℕ`、组合字符的样例，Lean 服务端报告的诊断区间换算后，落在预期的标识符上。
- **验证等级**：组件测试加性质与模糊测试；主机证据即可（纯计算，与平台无关）。

**版本落点**

0.1（照代码目录）。研究的补充：设备上不需要新的工作，0.3 的设备回归随 G08 的设备部分跑同一组测试。

**风险**

- Lean 以后加入 `positionEncoding` 协商，换算可简化；适配层要能探测能力并选择，旧路径保留到 W11 的版本线不再需要。
- 外部导入文件的 CRLF 与非法 UTF-8 若绕过 G01 的规范化，偏移会错；缓解：`LineIndex::new` 对非法 UTF-8 报错，CRLF 单独测。

### G08 取结果的通道

**功能描述**

经语言服务器的 worker、前端 API 还是 REPL 取目标与诊断；主机上比较并选定，设备上沿用。本代码比较四条通道，定 krino 的默认通道与备用通道：

- **(A) 语言服务器（LSP 加 Lean 扩展与 RPC）**：krino 作为 LSP 客户端，驱动 `lean --server`（watchdog），或自己扮演 watchdog、直接起 `lean --worker`（调研报告的设想）。可得：完整替换的诊断集（带版本）、进度（`$/lean/fileProgress`）、结构化目标（RPC `getInteractiveGoals`、`getInteractiveTermGoal`）、语义记号、悬停、补全，以及增量展开与按编辑取消（G09）。
- **(B) 前端 API**：krino 写一个链接 Lean 库的 Lean 程序（以 `Lean.Elab.runFrontend` 或 `Lean.Language.Lean.process` 为入口，调研报告已核实这两个入口为命令行与服务器共用），在同一进程内展开，再从信息树与消息日志取目标与诊断，以 JSON 输出。适合批处理，增量与取消要自己做。
- **(C) REPL**（leanprover-community/repl，Apache-2.0）：以 JSON 收发命令，环境可回溯（`env` 编号），`sorries` 带期望类型，策略模式按 `proofState` 交互，文件模式可一次给出每条策略的目标；位置是行与列（README，2026-12-08 读，已核对）。它是第三方仓库，随 Lean 版本跟进。
- **(D) `lean --json` 批处理**：只有诊断，没有目标；作为 (A) 的诊断的独立对照。
- **比较的标准**：目标的结构是否可得；诊断与进度；增量与取消；语义记号与悬停；进程模型与 PF-C 的契合（每个作业在受限 worker 中，J01）；设备上的操作系统需求（(A) 要多线程构建与子进程、管道，`lean4@v4.36.0:src/util/shell.cpp:180–185` 只在多线程构建里有 `--server`、`--worker`，调研报告已核实；(B) 只要单进程；(C) 要子进程与管道）；与 Lean 版本的耦合（(A) 是 LSP 扩展与 RPC，(B) 是 Lean 内部 API，(C) 是第三方的跟进）；维护负担。
- **研究的推荐**：交互取数以 (A) 为默认通道：主机 0.1 先驱动 `lean --server` 原样使用，krino 作 LSP 客户端；“krino 自己扮演 watchdog”在 0.3 设备部分随 E12 评估（把每个问题的 worker 映射成一个 krepi Job，J10）。(B) 作备用：设备上若子进程与管道晚于需要（krepi 0.7 的进程与管道，E12），以单进程前端先给出诊断与目标。(C) 只作测试中的交叉对照，不作产品通道（第三方跟进的滞后风险）。(D) 作诊断的差分对照。主机比较的结论写成一份决定记录，在 0.1 的任务中定；本研究不替任务定结论。
- **不做的事**：语言服务器在设备上的移植（E12）；导出与检查（S01 起，检查用封存导出，不走本通道）；作业的生命周期（J 域）。

**示例**

```text
主机比较（同一语料：G13 的样例与 W13 的冻结工程中不依赖 Mathlib 的若干文件）：
  通道 (A)：诊断集 ✓，进度 ✓，目标骨架 ✓（RPC），语义记号 ✓，编辑后增量 ✓，取消 ✓（协作式加杀进程）
  通道 (B)：诊断 ✓，目标骨架 ✓（读信息树），进度 ✗（要自己做），增量 ✗（要自己做）
  通道 (C)：诊断 ✓（行列），目标为字符串 ✓，任意光标处的目标只在文件模式下按策略给出，进度 ✗
  通道 (D)：诊断 ✓，其余 ✗
  另记：首个诊断的时延、编辑后诊断的时延、取目标的时延、取消的响应时间、各进程的 PSS（Z01 的语言服务器测量项）
负例：只用 (D) 填 IF-25 → 没有目标，G04 无法满足，被拒为唯一通道
负例：(A) 在打开文件时默认调 lake setup-file（可能执行 lakefile 与构建脚本）→ krino 在 didOpen 中声明
      dependencyBuildMode = never，依赖由单独的 PF-C 构建作业先建好（W01）
```

**理论基础**

- **从 REPL 到异步文档模型**：Wenzel 的 PIDE 论文主张把证明助手的读入-求值-打印循环换成面向文档的异步模型（检索摘要）；Lean 的语言服务器是这一路线，REPL 是旧路线。krino 的“结果只对源版本显示”与前者同构，所以交互取数选 (A)（推断）。
- **JSON-RPC 的请求与通知**：见 G06；RPC 会话需要连接与保活（`lean4@v4.36.0:src/Lean/Server/ProtocolOverview.lean:423–441`，已核对（源码））。
- **进程隔离**：每个文件一个 worker，一个 worker 损坏不影响整个服务器（`lean4@v4.36.0:src/Lean/Server/README.md:38`）；但上游假定代码可信，隔离只为稳定而不为安全，所以 krino 要把整组进程放进 PF-C 的受限 worker（J01）。

**实际应用**

- **VS Code 的 Lean 扩展**：LSP 加 RPC，取目标走 RPC（检索摘要）。
- **lean4web**：服务端的语言服务器加 bubblewrap（README，已核对）。
- **Lean REPL**：机器学习一类的自动化工具常用（未核对具体项目）。
- **Isabelle**：PIDE 同时服务 jEdit 与 VS Code 前端（检索摘要）。
- **Coq/Rocq**：从 coqtop 的 REPL 到 SerAPI 再到 coq-lsp（未核对细节）——同样的演进。
- **Agda**：编辑器经交互模式与进程通信，高亮信息由进程给出（未核对）。

**接口与结果**

```rust
pub trait ResultChannel {
    fn open(&mut self, asm: &Assembly, ctx: &ProofContext) -> Result<SessionId, ChannelError>;
    fn update(&mut self, s: SessionId, asm: &Assembly) -> Result<(), ChannelError>;      // 新版本
    fn goals_at(&mut self, s: SessionId, at: ByteOffset) -> Pending<GoalSnapshot>;       // 可取消
    fn events(&mut self) -> &mut dyn Iterator<Item = ChannelEvent>;                     // 诊断集、进度、致命错误
    fn cancel(&mut self, req: RequestId);
    fn close(&mut self, s: SessionId);
}
pub enum ChannelEvent { Diagnostics(Versioned<DiagnosticSet>), Progress(Versioned<Progress>), Fatal(Versioned<FatalInfo>) }
pub enum ChannelError { SpawnFailed, ProtocolError(String), RpcSessionLost, ServerCrashed { exit: ExitReason }, Unsupported(&'static str) }
// 实现：LspChannel（默认）、FrontendChannel（备用）、ReplChannel 只在测试中
```

**前置条件**

- E11、E12（设备上的前端与语言服务器，0.3）；E06（线程，`--server` 只在多线程构建中）。
- J01、J02、J05（作业、分权与预算）；W01（依赖由 PF-C 构建作业先建好）。
- Z01（测量方法，负责人已定，krino 第 8 题）；I01（行模式消费方，负责人已定，krino 第 9 题）。
- G01、G07。

**工程要点**

- **LSP 客户端**：JSON-RPC 的分帧（`Content-Length` 头）与 Lean 扩展的类型自写（约数百行，推断）；通用的 LSP 类型包是否引入经 Z15 的依赖放行。
- **`dependencyBuildMode`**：Lean 的 `didOpen` 扩展可选 `always`、`once`、`never`（`lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:24–35`，已核对（源码））；krino 一律用 `never`，依赖构建作为单独的、可见的 PF-C 作业，避免“打开文件即执行构建脚本”（`lean4@v4.36.0:src/Lean/Server/FileWorker/SetupFile.lean:71–74`）。没有 Lake 工程、只用核心库与库集时，搜索路径由 krino 直接给出（推断，细节随 E12）。
- **同步**：主机命令行用 `textDocument/waitForDiagnostics` 等待某版本的诊断发完（`lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:37–47`），使行模式前端的输出可复现（I01）。
- **备用通道的代价**：(B) 链接 Lean 内部 API，每个 Lean 版本都可能编译不过；只在 (A) 的设备前提不到位时启用。
- **设备**：0.3 沿用主机的选择；若 krepi 0.7 的进程与管道不足以跑 watchdog 加 worker，先用 (B)，记在 E17 的能力矩阵中。

**验证方法**

- **比较报告**：同一语料、同一 Lean 版本、同一台主机（加 Pi 5 8 GB 的参考测量），每条通道的能力与数字；结论与理由写成决定记录。
- **契约测试**：同一组断言（诊断集、目标骨架、进度序列）对录制数据与对活的服务端都跑。
- **差分**：(A) 的完整诊断集与 (D) 的诊断比对（G05）；(A) 的目标与 (C) 的目标字符串比对（同一排版器，作交叉检查）。
- **负例**：服务端崩溃（以超大递归触发栈溢出）后会话报告致命错误并可重启；RPC 会话丢失后重建。

**版本落点**

0.1：主机比较部分；0.3：设备部分（照代码目录）。

**风险**

- 设备上子进程与管道（krepi 0.7）或多线程（E06）晚到，(A) 无法在 0.3 跑；缓解：(B) 备用。
- RPC 与 LSP 扩展随月度版本改变；缓解：适配集中，E19 演练以 G13 录制差异为检测器。
- 第三方 REPL 跟进滞后；缓解：只在测试中用。
- 主机比较的结论被当成设备结论；比较报告写明主机证据的性质（`krino 范围页 :124–:125`「A small checker that runs, or a matching CPU architecture, is no evidence of full Lean support.」）。

### G09 增量展开与语言服务器的使用

**功能描述**

编辑时取消旧请求、增量重展开、每文件一个 worker；作业粒度与语言服务器会话的关系。本代码定义 krino 怎样把 Lean 语言服务器用作交互展开的后端：

- **会话**：一个打开的问题（按 G01 的 (b)，一个虚拟模块）对应一个语言服务器 worker，即一个“交互展开会话”。会话是一个长寿的 PF-C 作业（J02 的一种作业），带作业的预算、取消与唯一终态（J03：会话关闭、被停止或失败时恰有一个终态）。会话之内，每个源版本的“展开完成”是一个带版本的结果（G10 的进度清空、G05 的诊断集完整），不是作业的终态（研究的推荐，J02 已照此写）。
- **增量重展开**：编辑以 LSP 的增量变更发给服务端（服务端声明的同步方式是增量，`lean4@v4.36.0:src/Lean/Server/Watchdog.lean:1559–1565`，已核对（源码））；服务端为每条顶层命令保存快照，编辑后复用未受影响的前缀快照，从第一处改动重新展开（调研报告，已核实）。定理证明默认异步并行展开（`Elab.async` 默认为真，`lean4@v4.36.0:src/Lean/Elab/Frontend.lean:291–292`，已核对（源码））。
- **取消**：两级。请求级：编辑到来时服务端把旧请求标为“因编辑取消”，krino 另发 `$/cancelRequest`（`lean4@v4.36.0:src/Lean/Server/RequestCancellation.lean:16–37`）；展开的取消是协作式的，不调用检查点的原生代码（长时间的内核检查、`#eval` 中的用户循环）取消不了（调研报告，推断）。会话级：超出预算或用户停止时，由 J04 先请求取消、超限再结束 worker 进程（`krino 范围页 :69`「stop first requests cancellation and ends the isolated worker when the job exceeds its limit」），会话报告终态，需要时重开。
- **重启**：模块头（问题头，G02）改变时服务端重启 worker（`lean4@v4.36.0:src/Lean/Server/README.md:40`）；krino 把它当作会话内的一次“上下文改变”，全部旧结果陈旧（G06、G11）。
- **交互会话与批处理分开**：检查作业（S 域）与导出不复用交互会话的状态，而是从同一快照另起一次批处理展开与导出（研究的推荐：检查的输入要可复现，不依赖交互会话的历史）。
- **并发与内存**：同时打开的会话数受内存预算限制（J06，来自实测，负责人已定，krino 第 8 题）；多个 worker 之间经页缓存共享导入的 `.olean` 页（调研报告引 Zulip，已核实原帖），E09 的地址空间决定这一共享在设备上是否成立。
- **不做的事**：语言服务器在设备上的移植（E12）；作业状态机与停止控制（J03、J04、I10）；依赖的构建（W01）。

**示例**

```text
问题 P 有单元 U1–U5，会话已对版本 v7 展开完成
编辑 U3 → 版本 v8：U1、U2 的快照复用，进度显示从 U3 起处理中；U1、U2 的结果仍显示（版本戳未变）
U4 中 #eval 一个死循环 → 进度停在 U4；用户按停止 → J04 先请求取消（协作式无效）→ 超时结束 worker
  → 会话终态“已停止”，U1–U3 的结果仍属 v8 有效，U4 起标“未完成（已停止）”；用户再次展开时开新会话
改问题头的 imports → worker 重启，P 的全部结果陈旧，从头展开
负例：把交互会话中某版本“展开完成、没有错误”当作检查通过 → 不允许；检查是另一个作业（S 域），状态不同（I03）
负例：编辑一个字符后整份文件从头展开（快照复用失效）→ 时延测试失败，作为缺陷登记
```

**理论基础**

- **增量计算与快照树**：每条命令一个快照，构成异步的快照树，编辑后复用未受影响的节点（Lean 服务端 README 的 worker 架构一节，调研报告已核实）。这是自调整计算（self-adjusting computation）一类思想在证明文档上的工程形式（推断，未核对文献）。
- **协作式取消**：取消令牌存在线程局部变量中，热路径上的检查点抛出中断（`src/runtime/interrupt.cpp:62–99`，调研报告已核实）；不经检查点的代码只能以杀进程停止，所以“停止”必须落到操作系统（J04）。
- **为稳定而隔离**：每文件一个 worker，崩溃只影响一个文件（`lean4@v4.36.0:src/Lean/Server/README.md:38`）。

**实际应用**

- **VS Code 的 Lean 扩展**：“Restart File”与“Restart Server”两级重启；橙色进度条随编辑后退（检索摘要）。
- **Isabelle/PIDE**：持续检查整个文档，编辑不锁源文本，慢的工具可以等（检索摘要）。
- **Coq/Rocq**：STM 的异步证明处理（未核对）。
- **lean4web**：服务器上每个浏览器会话一个服务端（README，已核对）。

**接口与结果**

```rust
pub enum SessionState {
    Starting, Elaborating { version: LspVersion }, Idle { version: LspVersion },
    Restarting { reason: RestartReason },
    Closed(SessionOutcome),                       // 唯一终态：Closed | Stopped | Failed（J03）
}
pub enum RestartReason { HeaderChanged, WorkerCrashed { exit: ExitReason }, ToolchainChanged }
pub struct ElaborationDone { pub stamp: VersionStamp, pub errors: u32, pub warnings: u32, pub sorry_like: u32 }  // 结果，不是终态
```

**前置条件**

- G08（通道 (A)）、G06、G10、G01；E12（设备上的语言服务器，0.3）；E06（线程）。
- J02、J03、J04、J05、J06（作业种类、终态、取消、预算、内存）；krepi 的 Job 服务（0.4 起经 J10）。
- kosmo 编程与证明版的 C07（编辑事件与快照，0.4 的文档部分）。
- 负责人已定（krino 第 8 题）：内存预算来自 Pi 5 8 GB 的实测。

**工程要点**

- **线程预算**：`Elab.async` 用任务池，线程数经 `LEAN_NUM_THREADS` 或 `--threads` 映射到作业预算（J05、E06）。
- **去抖不靠时间**：服务端的 `server.reportDelayMs`（默认 200 毫秒，只能在命令行设置）影响交互手感，测试中以 `waitForDiagnostics` 同步。
- **编辑映射**：kosmo 的编辑是单元内的字节区间替换；按 G01 的段表换成虚拟模块的区间，再按 G07 换成 LSP 的行列。
- **内存**：每个 worker 的 PSS 按文件页与匿名页分开测（Z01 的语言服务器测量项）；0.1 记录核心库与冻结工程的会话内存，作为 J06 的输入。
- **规模**：会话管理、编辑映射与重启约数百行，事件脚本测试为主（推断）。

**验证方法**

- **复用的性质**：编辑第 $k$ 个单元后，进度报告的处理区间不早于第 $k$ 个单元的起点（G10 的记录可检）。
- **差分**：任一版本展开完成时的诊断集，与对同一文本从头批处理（`lean --json`）的诊断一致（G05 的差分）。
- **取消与停止**：死循环、深递归、超大目标三类负例，测“请求取消 → 结束 worker”的两段时延（Z01 的语言服务器测量项）。
- **重启**：改问题头、worker 崩溃、工具链改变三种重启，结果陈旧的范围符合 G06、G11。
- **验证等级**：主机为组件证据；设备上的联合测试属 krepi（`krino 范围页 :45–:46`）。

**版本落点**

0.1：主机部分；0.3：设备部分；0.4：文档部分（照代码目录）。

**风险**

- Pi 5 8 GB 上多个会话加一次 Lake 构建内存紧张（调研报告的推断）；缓解：会话数受 J06 的预算约束，空闲会话可关闭重开。
- 协作式取消对原生代码无效；缓解：停止落到结束进程（J04）。
- 设备上的子进程与多线程晚到（E12、E06），会话模型要临时退回 G08 的备用通道。

### G10 展开进度

**功能描述**

仍在处理的字节区间与致命错误；进度只对当时的源版本有效。本代码把 Lean 的 `$/lean/fileProgress` 通知（带版本的文档标识与一组区间，每个区间的种类为“处理中”或“致命错误”，`lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:73–98`，已核对（源码））整理成按单元的进度结果：

- **按单元**：区间经 G07、G01 回映到单元；每个单元的状态是“处理中”（有区间落在其中）、“已展开”（该版本的处理区间已清空，且该单元在会话中）或“致命错误”。
- **完整性**：某版本的处理区间清空，表示该版本的展开已结束，G05 的诊断集标为完整；这与“没有错误”无关，更与证明无关。
- **致命错误**：如问题头的导入失败、worker 崩溃；致命区间通常覆盖其后的全部文本（推断），对应单元标“未能展开”。
- **批处理作业**：`lean` 命令行没有逐命令的进度；批处理的展开作业只报告作业状态（J03），不报告区间（推断，基于调研报告列的命令行选项清单）。
- **有界**：区间个数有上限，超出时合并相邻区间（研究的推荐）。
- **不做的事**：进度条的绘制（kosmo 的 C12 与 U08 的 Progress）；作业状态（J03）；措辞（I03：“展开中”“展开完成”，不用“检查中”）。

**示例**

```text
版本 v8：进度 [U3 的后半，U4，U5] 处理中 → U1、U2 已展开；U3–U5 处理中
随后：[U5] → U3、U4 已展开
随后：[] → v8 展开完成；诊断集标完整（其中可能有错误）
问题头 import 一个不存在的模块 → 致命错误覆盖全文；所有单元“未能展开”
负例：v7 的进度通知在 v8 之后到达 → Lean worker 已丢弃（G06 第一层）；若到达 krino 也丢弃
负例：worker 崩溃，进度停在 [U4] → 会话报告致命错误，U4 起“未能展开”，不显示为“展开完成”
```

**理论基础**

- **进度是版本的属性**：同 G06。
- **单调性**：同一版本内，处理区间的集合大体单调缩小（推断，异步展开下未核实严格单调）；krino 不依赖单调性，只依赖“最后一次通知为空即结束”。

**实际应用**

- **VS Code 的 Lean 扩展**：编辑器边栏的橙色条显示仍在处理的区间（检索摘要）。
- **Isabelle/jEdit**：theory 面板以颜色显示未处理、运行中、已完成（检索摘要）。
- **kosmo 的草图**：`Progress { unit, source_version, processing: [ByteRange], fatal: bool }`（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:797`）；本代码的类型与之对应，另加按单元的状态。

**接口与结果**

```rust
pub struct Progress { pub stamp: VersionStamp, pub processing: Vec<ByteRange>, pub fatal: Vec<ByteRange>, pub done: bool }
pub enum UnitElabState { Pending, Processing, Elaborated, Failed }
```

**前置条件**

- G08（通道 (A) 才有逐区间进度）、G07、G01、G06；kosmo 的 U08、C12（消费方）；I03（措辞）。

**工程要点**

- **节流**：进度通知可能很频繁；krino 按版本合并，交给视图的频率由 I06 的节流决定，节流只经注入的时钟。
- **与诊断的次序**：进度清空与最后一批诊断的先后由服务端决定；krino 以 `waitForDiagnostics` 确认完整（行模式）或以“进度清空且该版本诊断已收”判断（交互）。
- **规模**：小（推断）。

**验证方法**

- 录制序列（G13）上的状态推导金样；过期丢弃与致命错误的负例；“进度清空 ⇒ 诊断集完整”的性质测试（对录制与活服务端都跑）。

**版本落点**

0.1、0.4（照代码目录）。

**风险**

- 异步展开下“进度清空”与“诊断发完”的先后不稳定；缓解：完整性以两者都到为准。
- 措辞上把“展开完成”说成“检查完成”；归 I03 的显示表检查。

### G11 依赖与库变更导致的陈旧

**功能描述**

作业绑定依赖版本与内容摘要；库改变后旧的目标、诊断与文档中的证明对象值标为陈旧：`krino 范围页 :134–:135`「Jobs bind dependency versions and content digests, so a library change makes older results stale.」本代码定义依赖戳与陈旧的传播：

- **依赖戳**：工具链标识（Lean 版本、githash、大数配置、原生端口的构件清单摘要；`.olean` 头带前三者，标志不同即拒绝装载，事实核验、调研报告；端口与官方的 githash 相同，第 21 题，所以戳中另写清单摘要）；库集的版本与摘要（W12）；Lake 工程的锁定摘要（W03）；问题上下文的版本（G02）；导入闭包的摘要（PF-C 缓存中各 `.olean` 的内容摘要按模块名排序后的摘要，S14）。
- **陈旧的判定**：任何一项改变，依赖它的结果都陈旧。按 G01 的 (b)，一个问题的单元共用导入，所以陈旧以问题为单位；共享的证明对象值（G03）带陈旧标记与理由。
- **与 S13 的分工**：检查记录何时陈旧（整个依赖闭包还是只在导入的陈述改变时）由 S13 定；本代码把同一判定用到目标、诊断、进度与文档中的证明对象值上，并负责把“陈旧”传给消费方（代码目录研究时写的域间边界，见共用约定：“S13 判定检查记录何时陈旧，G11 把陈旧传到诊断、目标与文档中的值”）。研究的推荐：0.1 对目标与诊断一律取“整个依赖闭包”的保守判定（它们本就廉价、可重算），对检查记录听 S13。
- **陈旧不是错**：陈旧结果显示为“过期”并说明原因（“库已更新”“工具链已更新”），重算只由显式命令或打开时的交互会话触发，不在后台自动重跑检查（研究的推荐，与“副作用只在显式运行时发生”同理）。
- **不做的事**：检查记录的陈旧语义（S13）；库集与版本政策（W11、W12）；文档服务的失效集合机制（krepi IF-12 的“增量依赖”）。

**示例**

```text
问题 P 的结果绑定：工具链 v4.36.0/611c117b/GMP，库集 L@3（摘要 d1），上下文 c5，导入闭包摘要 x9
krino 升级锁定的 Lean 到下一个补丁版（W11）→ 工具链标识变 → P 的全部目标、诊断与证明对象值标“过期（工具链已更新）”
库集 L 从版本 3 升到 4，P 导入的模块内容有变 → 导入闭包摘要变 → 陈旧
L 升级但 P 导入的模块逐字节未变 → 导入闭包摘要不变 → 不陈旧（只看内容，不看版本号与时间戳）
同一情形下 S13 按依赖锁定摘要判定检查记录 → 记录陈旧：目标与诊断照常显示，“证明通过”消失、提示重新检查（两个键分工：本代码的导入闭包摘要管显示与文档值，S13 的锁定摘要管可信结论）
PF-C 的 .olean 缓存被清空后按同样的输入重建 → 摘要相同 → 不陈旧
负例：旧模式的证明对象值没有依赖戳 → 一律视为陈旧，显示“来源不明，需要重算”
```

**理论基础**

- **构建系统的正确性**：以内容摘要而不是修改时间判定是否需要重建，是“验证型追踪”与“构造型追踪”一类构建系统的共同原则（Mokhov、Mitchell 与 Peyton Jones，“Build Systems à la Carte”，2018，未核对）。
- **Lean 的 `.olean` 与工具链锁定**：官方发布构建只接受同一提交产出的 `.olean`（调研报告，已核实），所以工具链改变必然使全部依赖结果陈旧。
- **增量依赖**：IF-12 的“增量依赖、纯计算缓存键”（`koine@5e653aa1:docs/architecture/interfaces.md:27`）是文档服务一侧的同一机制。

**实际应用**

- **Lake 的追踪文件**：以哈希判定模块是否需要重建（调研报告已述 Lake 的构建机制，细节未核对）。
- **Mathlib 的缓存**：按文件内容与依赖的哈希取预编译结果（调研报告已核实其机制）。
- **Bazel、Nix**：以输入摘要为键（未核对）。
- **kosmo 的 N13**：导入记下来源的版本与内容摘要，同名同版本而内容不同可由摘要识别（`koine@5e653aa1:docs/research/kosmo-target/n-documents-linked-values.md:1107`）。

**接口与结果**

```rust
pub struct DepStamp { pub toolchain: ToolchainId, pub library_set: Digest, pub manifest: Option<Digest>,
                      pub context: ContextVersion, pub import_closure: Digest }
pub enum Freshness { Fresh, Stale(Vec<StaleReason>) }
pub enum StaleReason { ToolchainChanged, LibrarySetChanged, ManifestChanged, ContextChanged, ImportChanged(Vec<ModuleName>), UnknownProvenance }
pub fn freshness(result: &DepStamp, now: &DepStamp) -> Freshness;
```

**前置条件**

- S13（检查记录的陈旧规则）、S14（`.olean` 缓存的标记）、W03、W11、W12、E05（大数配置）。
- G02、G03、G06；krepi 文档服务的失效通知（0.4）。

**工程要点**

- **导入闭包摘要的代价**：要知道闭包与各 `.olean` 的摘要；PF-C 构建时已经算过，作为缓存索引的一部分保存，交互会话只读索引（推断）。
- **模块系统**：v4.36.0 的 `.olean` 分为 exported、server、private 三级（调研报告引 `src/Lean/Environment.lean:2443–2456`，已核实）；只看导出级部分的“模块化陈旧”是 S13 的议题，本代码在 0.1 取整个闭包。
- **规模**：小到中（推断），主要在与 W、S 的接口。

**验证方法**

- 表驱动：五个维度逐一改变 → 期望的陈旧理由；“内容不变、时间或版本号变”不陈旧。
- 性质测试：依赖戳任一分量的摘要改变 ⇔ 陈旧。
- 0.4：经文档服务，库升级后文档中的证明对象值标陈旧、重开后仍标陈旧（事件脚本）。

**版本落点**

0.1、0.4（照代码目录）。

**风险**

- 过度陈旧（整个闭包）让用户频繁看到“过期”；缓解：目标与诊断可廉价重算，检查记录按 S13 的更细规则。
- 闭包摘要的计算若依赖 `.olean` 的内部结构，会随 Lean 版本变；缓解：只用文件字节的摘要。

### G12 语义记号、悬停与补全的数据

**功能描述**

Lean 语法可扩展，纯词法高亮不够；语义记号、悬停的类型与补全由服务端给出，交 kosmo 的编辑器。kosmo 的 C08 研究写“语义高亮应来自服务端（Lean 服务端是否提供 LSP 的语义记号未核实）”（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:752`）。本研究核对：v4.36.0 的服务端声明 `semanticTokensProvider`，全文与区间两种都支持（`lean4@v4.36.0:src/Lean/Server/Watchdog.lean:1584–1591`，已核对（源码））；记号类型的图例是 LSP 的标准类型加 Lean 扩展 `leanSorryLike`，其中 Lean 核心实际用到的是 keyword、variable、property、function（`lean4@v4.36.0:src/Lean/Data/Lsp/LanguageFeatures.lean:428–464`，已核对（源码））。本代码：

- **语义记号**：取全文或可见区间的记号，按 G07 换成单元内的 UTF-8 字节区间，映射到 kosmo 的 C08 草图中的 `HighlightSpan { range, class: TokenClass }`（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:757`）；Lean 的类型到 kosmo 的类的对照表由本代码给出（如 `leanSorryLike` 映射到一个醒目的类，让 `sorry` 在源中可见）。
- **悬停**：光标处的类型与文档字符串（Markdown 文本），带区间；文字有上限。
- **补全**：服务端提供补全（`completionProvider`，`lean4@v4.36.0:src/Lean/Server/Watchdog.lean:1567`）。但 kosmo 目标全集写明“补全、跳转定义与重构一类的 IDE 功能不在目标全集中，不做”（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:641`，并见 `:1286`）。所以补全的数据没有消费方；研究的推荐是本代码只交语义记号与悬停，补全作为可选能力记入需求、不承诺交付，由 kosmo 编程与证明版实例化时决定是否纳入（推荐默认“G12 的补全”，负责人已接受，krino 第 29 题，2026-12-08）。
- **不做的事**：高亮的绘制与词法后备（kosmo 的 C08）；跳转定义、引用、重命名、代码动作、内联提示（kosmo 目标全集不含）；Unicode 缩写展开（I08，负责人已定，krino 第 12 题）。

**示例**

```text
单元 U：theorem t : ∀ n : Nat, n + 0 = n := by simp
  语义记号：theorem → keyword；t → function；n → variable；by、simp → keyword（示意，实际分类未逐项核实）
  映射成 HighlightSpan，区间为单元内 UTF-8 字节；∀ 一类多字节字符前后的区间正确
单元中有 sorry → 记号类型 leanSorryLike → 映射为醒目的类
悬停在 Nat.add_zero 上 → 类型 “Nat.add_zero (n : Nat) : n + 0 = n” 与文档字符串（示意）
负例：编辑后 v7 的记号回复在 v8 到达 → 丢弃（G06 第二层），编辑器暂用词法后备
负例：一个单元有 50 万个记号 → 只取可见区间（range 请求）
```

**理论基础**

- **语义高亮**：词法高亮只看字符，Lean 的记号与语法可由用户扩展（宏、记号声明），只有展开之后才知道一个标识符是变量、函数还是关键字（kosmo 研究的判断，已核实原文）。
- **LSP 的语义记号编码**：记号以相对位置的整数数组编码，类型与修饰按图例索引（LSP 3.17，研究时未读到该节，未核对）；位置仍是 UTF-16，要经 G07 换算。

**实际应用**

- **VS Code 的 Lean 扩展**：语义高亮来自服务端（推断，由服务端声明能力）。
- **Isabelle/jEdit**：由证明器回报的标记做语义着色（检索摘要）。
- **Agda**：编辑器的高亮信息由 Agda 进程在类型检查后给出（未核对）。
- **tree-sitter**：通用的增量词法与语法高亮（kosmo 研究已核对其官网）；对 Lean 只能作词法后备。

**接口与结果**

```rust
pub struct TokenSpans { pub stamp: VersionStamp, pub spans: Vec<(ByteRange, LeanTokenType, Modifiers)> }   // 交 kosmo 前映射到 TokenClass
pub struct HoverInfo { pub stamp: VersionStamp, pub range: ByteRange, pub markdown: Bounded<String> }
pub struct CompletionData { /* 可选，未承诺；见正文 */ }
pub fn to_kosmo_class(t: LeanTokenType, m: Modifiers) -> TokenClass;   // 对照表随 IF-25 发布
```

**前置条件**

- G07、G06、G08；E12（设备取数，0.3）。
- kosmo 的 C07、C08（消费方，编程与证明版）；I04（对照表随 IF-25 证明一份发布）。

**工程要点**

- **取数时机**：编辑后先用 kosmo 的词法后备，语义记号到达且版本相符后替换；取可见区间优先。
- **对照表**：Lean 的记号类型名单随版本变化（图例由服务端在初始化时给出），对照表按名字映射，未知名字映射到“普通”类并记录。
- **悬停的 Markdown**：kosmo 是否渲染 Markdown 未定；0.4 之前只交纯文本与原始 Markdown 两个字段（研究的推荐）。
- **主机期**：数据在主机上就能取到；kosmo 开发 C08 的 Lean 高亮要用录制数据（G13 的首包应含语义记号与悬停）。
- **规模**：小（推断）。

**验证方法**

- 录制金样：G13 中的记号与悬停；换算后的区间正好覆盖对应的标识符（含多字节字符）。
- 对照表覆盖：图例中的每个名字都有映射（测试遍历服务端在初始化中声明的图例）。
- 过期丢弃与大文件的区间请求负例。

**版本落点**

0.3：设备取数部分；0.4：交 kosmo 部分（照代码目录）。处置：主机上的语义记号与悬停的录制并入 G13 的首包（G13 一节与目标全集 0.1 一节已写明），本代码不加 0.1 部分；名称中的“补全”照目录不改，但只承诺语义记号与悬停，补全只作可选数据登记、不承诺交付，因为 kosmo 目标全集写明不做补全（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:641`）。

**风险**

- 补全的范围冲突（见上）：若 krino 承诺补全而 kosmo 不做界面，工作落空；若 kosmo 以后纳入，数据形态要另议。
- 语义记号的类型名单与分类逐月可能变化；对照表按名字映射降低风险。

### G13 录制的 Lean 输出包

**功能描述**

供 kosmo 的 C12、U08 测试用的录制输出，只作测试数据，不作设备证据。kosmo 的研究在替身表中写：“录制的 Lean 输出｜krino｜证明区域的测试输入，只作测试数据，不作设备链路的证据（U08）”（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:97`），C12 写“证明目标视图在 krino 立项之前只能用录制的数据开发”（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1142`）。本代码定义录制包：

- **内容**：每个样例一个目录：源文本（原始字节）、问题头（G02）、Lean 版本与 githash、所用通道（G08）、原始的 LSP 记录（按逻辑次序的 JSON Lines，去掉时间戳）、换算后的 G 结果（目标快照、诊断集、进度序列、语义记号、悬停）、编辑事件脚本（带版本，用来测“旧结果不显示”）。
- **清单**：包的模式版本、Lean 版本、样例列表与每个文件的 SHA-256；包本身随 krino 的标签发布，kosmo 以固定提交取用。
- **标注**：清单与每个样例都写明“测试数据，不是设备证据”；krino 的标签说明不把录制包列为任何能力的证据（Z06）。
- **样例覆盖**（首包，研究的建议）：策略证明的情形与假设（`induction`）、项模式、无目标、`sorry`、未完成目标、静默的完成消息、`let` 值与实例假设、`conv` 目标、四字节字符（`𝔽`）与组合字符、CRLF（外部导入情形）、问题头导入失败（致命错误）、超大目标（截断）、快速连续编辑的事件脚本（过期丢弃）、语义记号与悬停、krino 自己的诊断（组装错误）。
- **再生**：每次 krino 锁定新的 Lean 版本（W11），以同一工具重录；新旧两版的差异就是上游输出变化的清单，供 E19 的升级演练与 I04 的版本说明使用。
- **不做的事**：kosmo 的替身与测试本身（kosmo 的 C12、U08）；设备链的证据（krepi 的联合测试与收据，Z09）；检查记录的金样（S 域与 Z03）。

**示例**

```text
corpus/lean-recordings/v4.36.0/
  manifest.json      { schema: "1.0", lean: "v4.36.0", githash: "611c117b…", channel: "lsp+rpc",
                       label: "test data, not device evidence", cases: [...], sha256: {...} }
  nat-add-zero/      source.lean  header.toml  transcript.jsonl  results.json  script.json
  astral-chars/      … 含 𝔽 的标识符与诊断区间
  fast-edits/        script.json：v1 → v2 → v3，v1、v2 的回复晚到，期望只显示 v3
负例：某样例的 results.json 由人手改过，与 transcript.jsonl 经当前 krino 换算的结果不一致 → 回放测试失败
负例：有人在标签说明中写“设备上已显示目标，见录制包”→ 不允许（Z06 的规则），录制包不是设备证据
负例：用 v4.36.0 的录制包测锁定 v4.37.x 的 krino → 清单的 Lean 版本不符，测试拒绝运行
```

**理论基础**

- **金样测试与录制回放**：把外部系统的输出录下，在测试中回放，使测试确定、快、不依赖外部进程（录制回放测试的通行做法，未核对文献）。
- **规范化**：录制中的不确定字段（时间、元变量与自由变量编号、RPC 句柄）去掉或替换为稳定的占位，才能逐字节比较（推断，具体字段在首包任务中列定）。
- **数据与证据分开**：主机录制只说明“上游在主机上这样输出”，不说明设备链可用（`krino 范围页 :120–:127`）。

**实际应用**

- **Lean 自己的服务端测试**：以测试文件驱动服务端并记录回复（`lean4@v4.36.0:src/Lean/Server/Test/Runner.lean`，已核对文件存在，细节未逐行读）。
- **kosmo 的脚本化替身**：脚本化绘图后端、文档后端、worker 等（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:90–97`）；录制的 Lean 输出是其中一行。
- **金样的先例**：kosmo 的像素金样与视图模型记录（kosmo 研究的共同约定）。

**接口与结果**

```rust
pub struct RecordingManifest { pub schema: (u16, u16), pub lean: ToolchainId, pub channel: ChannelKind,
                               pub label: &'static str, pub cases: Vec<CaseEntry> }
pub struct CaseEntry { pub name: String, pub files: BTreeMap<String, Digest>, pub covers: Vec<Coverage> }
// 工具：cargo xtask record-lean <case>…（暂名）；回放：cargo xtask replay-lean（暂名）
```

**前置条件**

- G04–G07、G10、G12 的类型；G08 的通道；W11 锁定的 Lean 版本。
- I04（IF-25 证明一份 v0：录制包是它的随附测试数据，共用约定所收的域间边界）。
- kosmo 的 C12、U08（消费方）；负责人已定（krino 第 19 题，2026-12-08，第 5 题的展开）：给 kosmo 的输入在 krepi 0.2 实例化之前交；（krino 第 6 题）krino 立项时转公开，kosmo 可直接取用公开的固定提交。

**工程要点**

- **许可**：样例源由 krino 编写，按 krino 的许可（MIT，`krino@cfb0019:LICENSE:1`）；输出中出现的核心库名字与类型来自 Lean（Apache-2.0）的输出，作为测试数据随包（推断，研究时未核对；第三方数据的许可登记归 Z15 的依赖与许可审查）。
- **重任务**：录制要运行 Lean；在共享主机上经锁脚本运行（本机规则，短任务）。
- **大小**：包有上限，超大目标样例只保存截断后的结果与原长。
- **公开仓库**：包中不写私有仓库名与计划编号（Z07）。
- **规模**：首包约 15–25 个样例（研究的估计），录制与回放工具约数百行（推断）。

**验证方法**

- **回放**：用当前 krino 代码把每个 `transcript.jsonl` 重新换算，结果与 `results.json` 逐字节相同。
- **重录稳定性**：同一 Lean 版本、同一工具重录两次，规范化之后逐字节相同。
- **覆盖核对**：清单的 `covers` 覆盖首包要求的每一类（脚本核对）。
- **消费方验收**：kosmo 以它为输入跑 C12、U08 的测试，并在 IF-25 的会签中确认（I04）。

**版本落点**

0.1：首包部分；0.4：更新部分（照代码目录）。研究的补充：每次锁定新的 Lean 版本（W11 的逐版锁定）都重录一次，它不是单独的部分，而是 E19 演练的一个输出。

**风险**

- 录制包被误当成设备证据；缓解：清单标注与 Z06 的标签说明规则。
- kosmo 需要的字段与录制的不符；缓解：首包随 IF-25 v0 由 kosmo 会签。
- 上游输出变化频繁，金样维护成本随月度版本增长；缓解：差异清单本身就是升级演练的产物，不另算工作。

## 域内依赖与建议顺序

依赖关系：

- G07 是全域的基础：G04、G05、G10、G12 的位置都经它换算；G01 的段表与它合用。
- G01 → G02 → G03：源内容、问题头、IF-12 的登记。G03 的 v1 只依赖两者的字段与 S10、S03 的外壳，可与 G04 起的工作并行。
- G08 → G09 → G04、G05、G10、G12：通道与会话给出数据，四种结果在其上整理。
- G06 横跨所有结果；G11 依赖 S13、S14 与 W 域，并把陈旧传给 G03 的值。
- G13 依赖全部结果类型与 G08 的通道，是 I04（IF-25 v0）的随附测试数据。

建议顺序（与版本落点一致）：

1. **0.1 队首**：G07 → G01 的文件部分（组装与段表）→ G05、G06（批处理诊断先跑通，`--json` 即可）→ G03 的需求登记（时间最紧，要在 krepi 0.2 实例化之前以固定提交登记）。
2. **0.1 中段**：G08 的主机比较（含 Pi 5 8 GB 的参考测量，Z01）→ G09 的主机会话 → G04（RPC 取目标）→ G10 → G11 的规则。
3. **0.1 队尾**：G13 的首包（含语义记号与悬停的录制），随 I04 的 IF-25 v0 交 kosmo 会签。
4. **0.3**：G08、G09 的设备部分（随 E11、E12），G12 的设备取数。
5. **0.4**：G01、G02 的文档部分，G03 的实现，G04–G06、G09–G11 的文档部分，G12 交 kosmo，G13 的更新。
6. **1.0**：G03 冻结（随记录格式与 IF-25 的冻结）。

## 未纳入本域的内容

- IF-25 证明一份的契约、版本与会签（I04）；本域只给其中目标、诊断与进度的数据类型。
- 视图的绘制与交互：诊断列表、目标视图、固定、跳转、节流（kosmo 的 C08、C12，I06）；“证明通过”与状态的措辞（I02、I03）。
- 检查记录的内容（S10）；导出、封存与检查（S01–S09）；检查记录的陈旧语义（S13）。
- 语言服务器与前端在设备上的移植（E11、E12）；线程与栈（E06）。
- 作业的生命周期、取消与停止、预算与内存（J01–J06）；停止控制的界面（I10）。
- Lake 工程的构建与依赖（W01–W08）；库集与版本政策（W11、W12）。
- 编译错误中 C 编译与链接的归因（Y05，复用 G05 的类型）。
- Unicode 缩写表与展开钩子（I08）。
- 跳转定义、引用、重命名、代码动作、内联提示与调用层次：Lean 服务端都提供（`lean4@v4.36.0:src/Lean/Server/ProtocolOverview.lean:183–383`），但 kosmo 目标全集没有这些界面（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1286`），不设代码。
- Lean 的用户小组件（ProofWidgets 的 JavaScript）：设备上不运行（代码目录研究时的“未纳入本目录的内容”）。

## 参考文献

**共同（Lean v4.36.0 源码，本地副本，2026-12-08 读，已核对（源码））**

- `src/Lean/Server/README.md`（watchdog 与 worker 的结构；代码可信的假定，:29–:40）。
- `src/Lean/Server/ProtocolOverview.lean`（全部 LSP 方法、Lean 扩展与 RPC 方法的清单）。
- `src/Lean/Server/Watchdog.lean`（初始化结果中的服务端能力，:1559–:1610）。
- `src/Lean/Data/Lsp/BasicAux.lean`、`src/Lean/Data/Lsp/Utf16.lean`、`src/Lean/Data/Lsp/Extra.lean`、`src/Lean/Data/Lsp/Diagnostics.lean`、`src/Lean/Data/Lsp/LanguageFeatures.lean`、`src/Lean/Data/Lsp/Capabilities.lean`。
- `src/Lean/Server/FileWorker.lean`、`src/Lean/Server/FileWorker/RequestHandling.lean`、`src/Lean/Server/FileWorker/SetupFile.lean`、`src/Lean/Server/RequestCancellation.lean`、`src/Lean/Server/Utils.lean`、`src/Lean/Elab/Frontend.lean`、`src/Lean/Environment.lean`。

**G01 证明单元作为文档的源内容**

- `krino@cfb0019:docs/scope.md`（:61、:120–:127、:185–:187）。
- Leanprover community，lean4web README，https://github.com/leanprover-community/lean4web ，2026-12-08 读（已核对）。
- M. Wenzel，“Asynchronous User Interaction and Tool Integration in Isabelle/PIDE”，ITP 2014，https://www21.in.tum.de/~wenzelm/papers/itp-pide.pdf （检索摘要）；Isabelle 源码 `src/Pure/PIDE/document.scala`，https://isabelle.in.tum.de/repos/isabelle/file/52190/src/Pure/PIDE/document.scala （检索摘要）。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:631`、`:664`（kosmo 的 C07 与 ropey 的行尾处理，转引）。

**G02 问题内的逻辑上下文**

- `koine@5e653aa1:docs/research/kosmo-target/n-documents-linked-values.md:1091–1130`（N13）。
- `koine@5e653aa1:plans/kosmo-target-scope.md:761`（N13 的落点）。
- `lean4@v4.36.0:src/Lean/Environment.lean:76–78`（`debug.skipKernelTC`）。

**G03 证明对象与结果的值表示**

- `koine@5e653aa1:plans/kosmo-target-scope.md:953`（IF-12 的登记行）、`:1058`（Proof objects 的“以后”行）。
- `koine@5e653aa1:docs/architecture/interfaces.md:27`（IF-12 的定义）。
- `koine@5e653aa1:docs/research/kosmo-target/n-documents-linked-values.md:1381` 起（N17 的登记格式与验证方法）。
- 事实核验（项目组工件目录）。

**G04 目标状态的类型化结果**

- Lean v4.36.0，`src/Lean/Widget/InteractiveGoal.lean`，https://raw.githubusercontent.com/leanprover/lean4/v4.36.0/src/Lean/Widget/InteractiveGoal.lean ，2026-12-08 读（已核对）。
- `lean4@v4.36.0:src/Lean/Server/FileWorker/RequestHandling.lean:189–246`；`src/Lean/Data/Lsp/Extra.lean:100–126`。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1061–1148`（kosmo 的 C12）；`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:750–830`（kosmo 的 U08）。
- W. Nawrocki、E. W. Ayers、G. Ebner，“An Extensible User Interface for Lean 4”，ITP 2023（转引自 kosmo 研究，已核对摘要）。
- Leanprover community，Lean REPL README，https://github.com/leanprover-community/repl ，2026-12-08 读（已核对）。

**G05 诊断的类型化结果**

- `lean4@v4.36.0:src/Lean/Data/Lsp/Diagnostics.lean:28–171`；`src/Lean/Data/Lsp/Capabilities.lean:72–98`。
- 调研报告（`lean --json` 与 REPL 的位置单位，已核实）。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:756–765`（kosmo 的 C08 诊断草图）。

**G06 源版本绑定与旧诊断过滤**

- `lean4@v4.36.0:src/Lean/Server/FileWorker.lean:498–527`；`src/Lean/Server/RequestCancellation.lean:16–37`。
- `kosmo@dc0f347:docs/scope.md:157–160`、`:196–201`。

**G07 UTF-8 字节区间与 UTF-16 位置的换算**

- Microsoft，Language Server Protocol Specification 3.17，https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/ ，2026-12-08 读（已核对位置编码一节）。
- `lean4@v4.36.0:src/Lean/Data/Lsp/Utf16.lean:24–103`；`src/Lean/Data/Lsp/BasicAux.lean:26–29`。
- `koine@5e653aa1:progress/projects/kosmo-0.1.md:285`（UD-20）。
- coq-lsp 包文档 `Lang.Utf`，https://ocaml.org/p/coq-lsp/0.2.5%2B8.20/coq-lsp.lang/Lang/Utf/index.html （检索摘要）。

**G08 取结果的通道**

- 调研报告（语言服务器的进程结构、增量、取消与位置，已核实）。
- Lean REPL README（同 G04）；lean4web README（同 G01）。
- `lean4@v4.36.0:src/util/shell.cpp:180–185`（`--server`、`--worker` 只在多线程构建中）。

**G09 增量展开与语言服务器的使用**

- `lean4@v4.36.0:src/Lean/Server/README.md:38–40`；`src/Lean/Elab/Frontend.lean:291–292`；`src/Lean/Server/FileWorker.lean:190–196`。
- 调研报告。

**G10 展开进度**

- `lean4@v4.36.0:src/Lean/Data/Lsp/Extra.lean:73–98`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:794–798`（kosmo 的 Progress 草图）。

**G11 依赖与库变更导致的陈旧**

- A. Mokhov、N. Mitchell、S. Peyton Jones，“Build Systems à la Carte”，ICFP 2018（未核对）。
- 调研报告；事实核验。

**G12 语义记号、悬停与补全的数据**

- `lean4@v4.36.0:src/Lean/Server/Watchdog.lean:1567–1591`；`src/Lean/Data/Lsp/LanguageFeatures.lean:428–464`；`src/Lean/Server/FileWorker/SemanticHighlighting.lean`。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:641`、`:752`、`:757`、`:1286`。

**G13 录制的 Lean 输出包**

- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:90–97`；`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1135`、`:1142`。
- `lean4@v4.36.0:src/Lean/Server/Test/Runner.lean`（文件存在已核对，细节未读）。
- `krino@cfb0019:LICENSE`。

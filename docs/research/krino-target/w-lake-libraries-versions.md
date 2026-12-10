---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [W01, W02, W03, W04, W05, W06, W07, W08, W09, W10, W11, W12, W13, W14, W15]
---

# krino 目标域 W：Lake 工程、库集与版本政策

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 W 域的代码 W01–W15，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收；代码、名称与落点以目标全集为准，名称照代码目录一字不改；研究层的读法见 [共用约定](../krino-target-foundations.md)。负责人 2026-12-08 的决定写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；写作“研究的推荐”“推断”的只是推荐或推断，由写明的任务、实例化或负责人的决定定。研究发现的、与负责人决定或代码目录有张力之处不改写决定，写在各节，汇总与读法见共用约定页的 [各研究之间的分歧及其读法](../krino-target-foundations.md#各研究之间的分歧及其读法)。

**引用的写法。** koine 的行号引文钉提交，写作 `koine@5e653aa1:路径:行`；实现仓库同样钉提交（`krino@cfb0019`、`krepi@77b1360`、`kosmo@dc0f347`、`kalyx@f7b1fcc`）。`krino 范围页 :行` 是 `krino@cfb0019:docs/scope.md:行` 的简写，同代码目录。Lean 源码写作 `lean4@v4.36.0:路径:行`，指标签 `v4.36.0`（提交 `611c117b`，2026-11-16 发布）的文件，在线地址为 `https://github.com/leanprover/lean4/blob/v4.36.0/<路径>#L<行>`；研究读的是该标签的稀疏克隆，所以这类引文标“已核对”。Lean 参考手册 4.36.0 的 Lake 一章（https://lean-lang.org/doc/reference/4.36.0/Build-Tools-and-Distribution/Lake/ ）读的是研究时存下的纯文本，同样标“已核对”。研究原文与核验记录在项目组工件目录中，不入库；本文只写结论，核验所作的更正已采纳。外部资料的标注照录研究时的记录（已核对、检索摘要、部分核对、未核对）；研究另用 GitHub API 在 2026-12-08 抽查了 Lean 的发行列表与五个库的许可，标“已核对（GitHub API，2026-12-08）”。结论标“已核实”“推断”“未知”。研究不做实测，只写测量方案；没有运行 Lean、Lake 或 cargo。

**实现现状。** krino@`cfb0019` 只有文档：`krino 范围页 :5`「krino has no code yet, so every capability has the status `planned`.」。本域没有任何代码。范围页对本域最直接的一行是 Lean 与 Lake 工程：`krino 范围页 :68`「downloaded prebuilt results never replace it, dependency sources are checked against locked digests, and plugins are isolated by process permissions」，以及未决的一条 `krino 范围页 :157`–`:159`「Lean and Lake are a required compatibility target. The Lean version, the library set and any other proof system have not been chosen.」。

## 域概览

W 域管“一个 Lake 工程在 krino 里意味着什么”，以及“用哪个 Lean、带哪些库、工具链装在哪里”。它分三组：

- **Lake 工程的语义**（W01–W08）：Lake 工程的构建、运行与检查怎样落成证明作业（W01）；五类工程形态各自的语义与核对办法：库导入与本地依赖（W02）、外部 git 依赖与锁定摘要（W03）、外部 C 库（W04）、共享库目标与动态插件（W05）、调用子进程与 shell 工具的脚本（W06）；离线重建与可复现（W07）；取依赖时的网络与 TLS 错误（W08）。
- **库与缓存**（W09、W10、W12）：Mathlib 与大型库的政策与测量（W09）；预编译结果与构建缓存的规则（W10）；核心库之外分发哪些库（W12）。
- **版本、门的工程集、上游检查工具与安装**（W11、W13–W15）：Lean 版本政策（W11）；门所用的冻结工程集（W13）；`lake check` 与 `lake comparator` 的取用与替代（W14）；工具链的分发与设备上的安装（W15）。

与相邻各域的分工（照共用约定的 [域间边界](../krino-target-foundations.md#域间边界)）：

- **E 域**移植 `lake` 程序本身（E16）、`leanc` 与运行库（E15、E03–E08）、插件的装载机制（E14），并做补丁重定基与升级演练（E19）；W 域规定 Lake 工程的类别、依赖、离线重建、缓存与版本政策。E05 定大数实现与 `.olean` 标志位，W10 写它对缓存可用性的后果。
- **S 域**定检查的语义：导出、封存、两个检查器、分析器、陈述对照、验收策略与检查记录（S01–S14）。W 域只把 Lake 工程接到这条链上，并写 `lake check`、`lake comparator` 的哪些部件被取用（W14）；`.olean` 只作 PF-C 一侧的缓存一条在 S14，W10 只写缓存的取得与标记。
- **J 域**定作业机制：三类进程的分权（J01）、作业种类与状态机（J02、J03）、预算（J05）、只读快照与私有暂存（J08）。W01 只写 Lake 的各种操作对应哪种作业、哪类进程。
- **Y 域**定编译与运行的语义（生成 C 再本机编译链接、产物格式、运行的退出原因）；W04 的外部 C 库与 W05 的共享库目标用它的产物与错误模型。
- **G 域**定诊断与目标的数据形态与位置换算；Lake 构建里各模块的诊断经 G 域的通道取得。
- **Z 域**：Lake 依赖的威胁模型在 Z08，W03 只写核对办法；实测方法在 Z01，W09 只写本域的测量项；对 krepi 的表态在 Z14，W09–W12、W15 给它内容；负例与金样语料在 Z03，W13 是其中“工程”一层。
- **krepi** 交付设备上的平台：shell、本机 C/C++ 工具链、git 与构建工具闭包、动态装载、网络与 TLS、Job 与隔离 worker、已安装包与签名，以及在设备上运行 Lean 与 Lake 的联合测试（`krino 范围页 :37`–`:47`）。W 域不替 krepi 写判据（TS-01），只写 krino 一侧的需求与出处。

对整个域有约束的负责人决定：

- 负责人已定（krino 第 1 题，2026-12-08）：现在立项，0.1 写代码，做主机检查台。所以 W01–W04、W07、W09–W14 的主机部分在 0.1，用官方发行包在主机上跑 Lake。
- 负责人已定（krino 第 3 题，2026-12-08）：Lean 引擎移植（含运行库与 Lake）放进 krino；选项文字写“krino 要承担按月跟进补丁”。W11 的版本政策因此由 krino 自己承担后果。
- 负责人已定（krino 第 4 题，2026-12-08）：封存 Lean 官方 NDJSON 导出；con-ron 与官方内核（`leanchecker --from-export`）都接受才算；另有公理、`sorryAx` 与 `_native` 的分析器与陈述对照；`.olean` 只作 PF-C 一侧的缓存；默认验收策略只认三条标准公理。这使 Lake 工程的检查不必整体调用 `lake check`（W14），也使大型库的预编译缓存不进逻辑可信基（W10）。
- 负责人已定（krino 第 5 题，2026-12-08）：六版及其配对（0.4 设备工作台配 krepi 0.8 与 kosmo 编程与证明版，0.5 Linux 路径与桌面联合配 krepi 0.9）。L3 Lake、L5 外部依赖在 0.4、L4 插件在 0.3、L7 官方工具链并存在 0.5 是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。
- 负责人已定（krino 第 6 题，2026-12-08）：立项时就转公开。krepi 以 submodule 锁定 krino 的提交因此成立（W15）。
- 负责人已定（krino 第 8 题，2026-12-08）：各版门不依赖整库 Mathlib；0.1 在 Pi 5 8 GB 实测，之后再议 CM5 16 GB。选项文字是“krino 各版的门只用不依赖 Mathlib 的冻结工程”（W09、W13）。
- 负责人已定（krino 第 11 题，2026-12-08）：kalyx 证书的导出目标“尽量只用核心库”，导出的 Lean 文件当普通证明作业检查（W12）。

各代码在链上的位置与首个消费者（位置是候选，crate 名是暂名，以 krino 交付计划的布局为准）：

| 代码 | 链上的位置 | 所在位置（候选） | 首个消费者或场景 |
| --- | --- | --- | --- |
| W01 | Lake 操作到作业的映射 | `crates/krino-lake/` 的作业适配 | 0.1 主机行模式的“构建、运行、检查”（I01） |
| W02 | 工程模型 | `crates/krino-lake/` 的工程模型 | 冻结工程 FP-01、FP-02 |
| W03 | 依赖解析之后的核对 | `crates/krino-lake/` 的依赖锁定 | 检查记录的“依赖与锁定摘要”（S10） |
| W04 | PF-C 中的 C 编译与链接 | 同上，产物交 Y 域 | 冻结工程 FP-04 |
| W05 | PF-C 中的原生代码装载 | 同上，装载机制在 E14 | 冻结工程 FP-05、FP-06 |
| W06 | PF-C 中的子进程 | 同上，子进程策略交 J05 | 冻结工程 FP-07 |
| W07 | 依赖镜像与离线重建 | `crates/krino-lake/` 与 `corpus/lake/` 的镜像 | 冻结工程的断网重建 |
| W08 | 依赖解析阶段的错误 | `crates/krino-lake/` 的错误分类 | 设备上的在线取依赖（0.4） |
| W09 | 大型库的政策与测量 | 政策在交付计划；测量脚本随 Z01 | 0.1 的 Pi 5 8 GB 实测 |
| W10 | 缓存的规则与标记 | `crates/krino-lake/` 的环境模板与缓存标记 | 每个 Lake 作业 |
| W11 | 版本锁 | 交付计划的版本政策一节；锁文件随 E01 的目录 | krepi 0.2 实例化前的版本输入 |
| W12 | 库集 | 交付计划；记录字段在 S10 | krepi 0.8 形式化系统 ADR 的输入 |
| W13 | 门的工程集 | `corpus/lake/` | 每版的门 |
| W14 | 上游检查工具 | 主机上的差分测试；设备上不调用 | 0.1 的差分测试 |
| W15 | 安装 | 需求在交付计划；构建产物来自 E02 | krepi Q-081 与 AP-QB19 |

## 域内共同约定

- **Lake 依赖是工作区代码。** `krino 范围页 :143`–`:145`「Dependencies that Lake fetches are workspace code: their sources are checked against locked digests, and they run under the platform's rule for executable code.」；ADR-0020 决策 11 的 X6 写同一条（`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:59`「X6：wheel 与 Lake 依赖是工作区代码，执行按决策 7，来源完整性按各生态的机制（索引的 TLS、锁定的摘要）」）。依赖、`lakefile.lean`、Lake 脚本、插件与外部 C 源码一律当作不可信的工作区代码，只在 PF-C（编译作业）或 PF-R（运行作业）中执行，永不进 PF-K。
- **配置也是代码。** `lakefile.toml` 是纯声明的，`lakefile.lean` 要经展开才能读出（Lean 参考手册 4.36.0 Lake 章：“The TOML format (lakefile.toml) is used for fully declarative package configurations. The Lean format (lakefile.lean) additionally supports the use of Lean code”，已核对）。所以读一个 `lakefile.lean` 工程的模型本身就是一次 PF-C 作业（W02）。冻结工程能用 TOML 的都用 TOML（研究的推荐）。
- **解析与构建分两步。** 取依赖（按锁定清单把依赖物化到本地）是唯一可以联网的一步；构建、导出、运行与检查都不联网。这与上游 `lake comparator` 的做法相同：`lean4@v4.36.0:src/lake/Lake/CLI/Help.lean:510`–`:512`「Only dependency resolution has a network, because it has to fetch git dependencies; the build, the export and any external kernels run in an empty network namespace.」（已核对）。
- **固定的 Lake 环境。** krino 起的每个 Lake 进程用同一份环境模板：`LAKE_NO_CACHE=true`（不下载 Reservoir 或 GitHub 的预编译归档，W10）；不经 elan，工具链由锁定的路径给出（W11）；`HOME` 指向私有暂存；`LEAN_NUM_THREADS` 取自作业预算（J05；Lake 没有作业数选项，已核实）；记录用的构建加 `--rehash`，不信任残留的 `.hash` 文件（Lake 的源码注释写它“will trust leftover `.hash` files unconditionally”，`lean4@v4.36.0:src/lake/Lake/Load/Materialize.lean:100`–`:102`，已核对）。模板的摘要进检查记录的环境摘要（S10）。
- **版本绑定。** Lake 作业的每个结果绑定：Lean 锁（版本、提交、githash、大数标志、原生端口的构件清单摘要，W11）、`lake-manifest.json` 的摘要、每个依赖的提交与内容摘要（W03）、配置文件的摘要、环境模板的摘要。任一改变，旧结果陈旧（G11、S13）。
- **主机与设备分开。** 主机部分用官方发行包，结果只作开发与对照，永不写成设备能力：`krino 范围页 :125`–`:127`「A build assisted by a host computer may be used during development, and remote computation is at most a later option; neither replaces the local chain.」。主机记录写明“主机、官方发行包”。
- **门不靠 Mathlib。** 门所用的冻结工程不依赖 Mathlib（负责人已定，krino 第 8 题，选项文字）；Mathlib 只作条件能力与测量对象（W09）。
- **测试不连公网。** 在线一面只对本地测试对端（本地 git 服务与带测试证书的 HTTPS 端点）作承诺；对公共服务的人工核对只记作观测，不进门（照 krepi NW16 的做法，`koine@5e653aa1:docs/research/krepi-target/nw-network-tls-companion.md:984`）。
- **跟随上游的版本。** Lake 的命令行、清单格式（v4.36.0 为 1.3.0）与检查命令随 Lean 每月变化。本域每个依赖 Lake 行为的规则都写明所对的 Lean 版本，换锁时由 E19 的演练逐条复核（W11）。

## 子功能

### W01 Lake 工程作为证明作业

**功能描述**

本代码把 Lake 的各种操作映射成 krino 的证明作业，使 Lake 工程的构建、运行与检查同其他作业一样有输入快照、预算、唯一终态、有界输出与类型化结果：`krino 范围页 :68`「Working on Lake projects in the workbench: their builds, runs and checks run as proof jobs, and their diagnostics, output and check records are reported like those of any other proof job.」。它不实现作业机制（J 域）、不移植 `lake`（E16），只规定“哪个 Lake 操作是哪种作业、在哪类进程里、交出什么结果、哪些操作不提供”。

映射表（研究的推荐；v4.36.0 的命令集见 `lean4@v4.36.0:src/lake/Lake/CLI/Help.lean:20`–`:47`，已核对）：

| Lake 操作 | krino 作业 | 进程类 | 结果 | 处置 |
| --- | --- | --- | --- | --- |
| 按清单物化依赖（Lake 内部的依赖解析） | 解析作业 | PF-C，唯一联网的一步 | 依赖锁定（W03） | 提供 |
| `lake update` | 更新作业 | PF-C，联网 | 新旧清单的差异，交用户确认后才写回源 | 提供，须用户显式发起 |
| `lake build` | 构建作业 | PF-C，不联网 | 产物清单（Y04）、各模块诊断（G05）、有界日志 | 提供 |
| `lake env lean <文件>` | 展开作业 | PF-C | 目标与诊断（G 域） | 提供，取数通道由 G08 定 |
| `lake exe`、运行 `lean_exe` | 运行作业 | PF-R | 输出与退出原因（Y06） | 提供；受限模式下关闭（Y09） |
| `lake test`、`lake lint` | 运行作业 | PF-R（驱动是可执行文件）或 PF-C（驱动是脚本） | 同上 | 提供，驱动类型决定进程类 |
| `lake script run` | 脚本作业 | PF-C | 输出与退出原因（W06） | 0.4 提供 |
| `lake check`、`lake comparator` | 不整体调用 | — | 由导出（PF-C）与检查（PF-K）代替（W14） | 设备上不提供；主机上作对照 |
| `lake serve` | 语言服务器会话 | PF-C | 目标、诊断与进度（G09） | 0.3 起随 E12 |
| `lake cache get`、`lake unpack`、`lake upload`、`lake cache put` | — | — | — | 不提供（W10） |
| `lake new`、`lake init` | 新建工程 | 编辑操作 | 新的源文件 | 只提供不依赖 Mathlib 的模板（W02） |
| `lake clean`、`lake shake`、`lake translate-config` | 编辑操作 | PF-C | 源或构建目录的改动 | 低优先，不进门 |

构建成功只说明构建完成，不说明证明通过：`krino 范围页 :108`–`:111`「A successful compile, a program that returns true, a computer algebra simplification, the absence of tactic errors, a typeset proof template or a GUI display never counts as a passed proof」。“检查”一个 Lake 工程，指对工程中被选中的定理做 S 域的整条链：在 PF-C 中导出依赖闭包与陈述侧，在 PF-K 中由两个检查器与分析器处理。

**示例**

```text
工程 Demo（lean_lib Demo、lean_exe demo，lakefile.toml，无外部依赖）
  构建  → 解析作业：无依赖，跳过 → 构建作业：完成；产物 3 个；诊断 0 条
        → 状态“构建完成”，不出现任何“通过”字样
  检查 Demo.Basic.add_comm' → 导出（PF-C）→ con-ron 接受、官方内核接受；公理 {propext}
        → 检查记录；按默认策略“满足”（主机上的措辞见 I02）
  运行 demo 3 4 → 运行作业（PF-R）：输出 "7"，退出码 0 → 状态“运行完成（退出码 0）”
负例一：工程有 git 依赖但没有 lake-manifest.json
  → 解析作业拒绝：NoManifest（“没有锁定清单；请先发起更新作业并确认”）
    Lake 自己在没有清单时会取最新的匹配版本并写一份新清单（手册“If no manifest is available,
    Lake fetches the latest matching versions”），krino 不让这件事在构建里悄悄发生
负例二：用户在行模式里要 lake unpack 一个预编译归档 → Refused(PrebuiltDownload)
负例三：lake test 的驱动是一个 lean_exe → 按运行作业在 PF-R 中运行；它返回 0 只记“运行完成”
```

**理论基础**

- **构建是函数。** 把构建看作从（源、锁定的依赖、工具链、配置、环境）到产物的函数，是可复现与缓存正确性的前提；把有副作用的一步（取依赖）单独拿出来，其余步骤不联网，就是“封闭构建”（hermetic build）的做法。Lake 的增量构建靠“trace”（输入哈希与修改时间的组合）判断是否过期（手册 Lake 章的 `depTrace` 条目，已核对），所以输入的完整性直接决定增量结果是否可信。
- **配置即代码。** `lakefile.lean` 在装载工作区时展开，能执行任意 Lean 代码；这与“检查进程不装用户代码”（`krino 范围页 :96`–`:98`）只有在 PF-C 与 PF-K 分开时才相容。
- **成功的含义不同。** 展开、编译、运行与检查四种成功各有含义（`krino 范围页 :78`–`:83`）；Lake 的一次 `lake build` 同时做了展开与编译，krino 把它拆成可分别报告的结果，而不是一个“构建通过”。

**实际应用**

- **Lake 本身**：`lake build` 一次完成依赖物化、展开、生成 C、编译与链接；`lake check`、`lake comparator` 把“构建并导出”放进沙箱，只有依赖解析有网络（`lean4@v4.36.0:src/lake/Lake/CLI/Check.lean:272`–`:327`，已核对）。krino 借它的分步，不借它的单进程。
- **VS Code 的 Lean 扩展与 infoview**：打开文件时由语言服务器的 worker 调 `lake setup-file` 现场构建依赖（已核实）。这是“打开即构建”，在 krino 里要落成一次 PF-C 作业，不能在展开进程里顺手执行 `lakefile.lean`（研究列出的致败路径之一）。
- **Mathlib CI**：构建在 landrun 的网络隔离下进行，CI 先验证隔离有效（`mathlib4@6ac5f8c0:.github/workflows/build_template.yml:175`–`:187`，已核实）。
- **Isabelle 的 `isabelle build`**：按 ROOT 文件构建会话并产生堆映像，另一种“构建产物即缓存”的设计（凭通行资料，未核对）。
- **Lean 4 web editor**：服务端固定工程与库集，用户只编辑单文件（凭通行资料，未核对）；它说明“工程由平台固定”是可用的产品形态，但不是 krino 的目标（krino 要在设备上处理用户自己的工程）。

**接口与结果**

```rust
// 研究草图：只说明粒度，名称都是拟定。
pub enum LakeOp {
    Resolve,                                   // 按清单物化，唯一联网
    Update { scope: UpdateScope },             // 改清单，结果是差异
    Build { targets: Vec<TargetName> },
    Elaborate { module: ModuleName },          // 取数通道见 G08
    RunExe { exe: TargetName, args: Vec<String>, stdin: InputRef },
    Driver { kind: DriverKind /* Test | Lint */ },
    Script { name: ScriptName, args: Vec<String> },
    Export { selection: DeclSelection },       // 交 S01、S02
}
pub struct LakeJobSpec { project: ProjectSnapshotRef, op: LakeOp, lock: LeanLockRef, env: LakeEnvTemplateRef, budget: BudgetRef }
pub enum LakeJobResult {
    Resolved(DepLock),                         // W03
    UpdateProposed(ManifestDiff),
    Built(BuildReport),                        // 产物清单、各模块诊断、有界日志
    Ran(RunReport),                            // Y06
    Exported(SealedExportRef),                 // S03
    Refused(LakeRefusal),
}
pub enum LakeRefusal { NoManifest, ManifestSchemaUnsupported(String), PrebuiltDownload,
                       OpNotProvided(&'static str), ToolchainMismatch { want: String, have: String } }
```

每个 Lake 作业恰有一个终态（J03）；被取消或陈旧的作业不再发布更新。`BuildReport` 按目标给出状态，按模块给出诊断（UTF-8 字节半开区间由 G07 换算），Lake 自己的日志只作有界附件（J07），不当作诊断来源。

**前置条件**

- J02、J03（作业种类与唯一终态）、J05（预算）、J08（只读快照与私有暂存）；G05、G08（诊断与取数通道）；S01–S03（导出与封存）；Y01、Y04、Y06（编译、产物、运行）。
- 负责人已定（krino 第 1 题）：0.1 是主机检查台；L3 在 0.4 是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。
- 设备部分以 E16（`lake` 的移植）与 E11（设备上的 `lean`）为前提；krepi 一侧是「Lean 与形式化工作台」的 Lake 工程与三门（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`），以及 Job 与隔离 worker。

**工程要点**

- **位置**：`crates/krino-lake/`（暂名）的作业适配层；主机上以子进程调用锁定版本的官方 `lake`，参数与环境由模板给出，不经 shell。
- **快照与构建目录**：Lake 把构建产物写在工程内的 `.lake/`（清单的 `lakeDir` 字段，`lean4@v4.36.0:src/lake/Lake/Load/Manifest.lean:198`，已核对），而 PF-C 只读快照、只写私有暂存（`krino 范围页 :86`–`:87`）。研究的推荐是把快照按写时复制放进私有暂存再构建；快照里已有的 `.lake/build` 一律不带入（W10），`.lake/packages` 只在 W03 核对通过后带入。
- **实现顺序**：解析、构建、导出、运行四种先做（0.1 的主机检查台够用）；更新、驱动与脚本其次；语言服务器会话随 G09、E12。
- **陷阱**：Lake 默认会为 `leanprover`、`leanprover-community` 作用域、尚无构建目录的依赖尝试下载 Reservoir 预编译归档（前提是 `getTryCache` 为真；Reservoir 一条还要 `getElanToolchain` 非空，设备上没有 elan 时不会自动取 Reservoir 归档；`lean4@v4.36.0:src/lake/Lake/Build/Package.lean:87`–`:97`，`LAKE_NO_CACHE` 默认为假，`src/lake/Lake/Config/Env.lean:176`，已核对），环境模板必须关掉；没有清单时 Lake 会取最新版本；`lake build` 的退出码不区分“展开错误”与“C 编译错误”，归因要靠 Y05。
- **规模**（研究推算）：主机部分 1–2 个任务、3–5 个 PR；设备部分随 0.4 的 worker 接线 1 个任务。

**验证方法**

- 映射表的表驱动测试：每个 `LakeOp` 对应唯一的进程类与权限组合；不提供的操作一律返回 `Refused`，并有对应的负例。
- 冻结工程（W13）上的金样：构建报告、产物清单与运行输出与登记的期望相同。
- 主机差分：同一工程由 krino 驱动与直接运行 `lake build` 的成败一致；不一致登记为发现。
- 性质测试：任意操作序列下每个作业恰有一个终态（J03 的性质测试复用）。
- 证据等级：0.1 是主机证据；设备证据在 0.4（Z04 的分级）。

**版本落点**

0.1：主机部分（映射表、以子进程驱动官方 `lake`、解析、构建、导出与运行四种作业）；0.4：设备部分（接 krepi 的三类 worker 与 E16 的 `lake`）。研究推导与代码目录一致。

**风险**

- Lake 每月随 Lean 变化（命令、选项、清单格式、检查命令），映射表要随 W11 的锁逐版复核；缓解：映射表写明所对的版本，E19 的演练把 Lake 的变化列入差异账。
- 包得太薄会把 Lake 的联网与下载行为带进构建作业；缓解：环境模板与断网构建测试（W10 的验证方法）。
- `lakefile.lean` 的展开本身可能很慢或很耗内存，挤占作业预算；缓解：工程模型的读取单列为一次有预算的作业（W02）。

### W02 库导入与本地依赖

**功能描述**

本代码规定 krino 怎样读一个 Lake 工程的结构：`lean_lib`（库：一个或多个模块根）、`lean_exe`（可执行文件：一个含 `main` 的根模块）、默认目标，以及以本地路径给出的依赖（清单中 `type: path` 的条目，v4.36.0 的清单 1.3.0 版另有 `copy` 字段，`lean4@v4.36.0:src/lake/Lake/Load/Manifest.lean:55`，已核对）。“库导入”指工程模块对工作区中各库模块的 `import`：核心库（`Init`、`Std`、`Lean`，随工具链）、本工程的库、本地依赖与外部依赖的库；导入的搜索路径由 Lake 算出（`lake env` 给出的 `LEAN_PATH`）。

krino 一侧的语义：

- **工程模型**：根包、配置文件（种类与摘要）、库与可执行文件、依赖条目、默认目标，构成一个带摘要的值；作业绑定它（W01 的版本绑定）。
- **本地依赖必须在快照之内**：路径依赖指向快照之外（如 `../../别的目录`）时拒绝，因为快照之外的内容不受版本绑定（J08）。
- **配置的两种格式**：`lakefile.toml` 由 krino 直接解析；`lakefile.lean` 要在 PF-C 中经 Lake 装载才能得到模型（配置即代码，域内共同约定）。
- **模板**：`lake new` 与 `lake init` 的模板有 `std`、`exe`、`lib`、`math-lax`、`math`（`lean4@v4.36.0:src/lake/Lake/CLI/Help.lean:89`–`:94`，已核对）；后两种带 Mathlib 依赖，krino 只提供前三种（W09）。
- **导入的来源进记录**：每个被导入的模块按来源分为四类——随工具链的核心库、本工程、本地依赖、外部依赖——检查记录的“依赖”一项按这四类列出（S10）。核心库的身份由 Lean 锁给出（W11），本工程与本地依赖的身份由快照摘要给出，外部依赖由 W03 的锁定给出。这样一条记录可以回答“这个定理依赖了谁写的代码”，而不只是“依赖了哪些模块名”。
- **“库导入”的读法**：范围页把“library imports”列为 Lake 工程形态的第一种（`krino 范围页 :68`），krepi 的条目没有单列（W13 的对照表）。研究的读法是：它指工程以库的形式组织并被别的模块导入，含本地路径依赖；验证它的是“改动一个库模块，下游的结果按导入图陈旧、按导入图重建”这一行为，而不只是“能编译”。
- **模块系统**：v4.36.0 的模块系统让一个模块声明自己是 `module`，导入分级（公开、私有、`import all` 一类），`.olean` 随之拆成三份（已核实；Lake 的配置另有 `requiresModuleSystem` 一项，手册 Lake 章，已核对）。对 krino 的含义是：同一个工程模型下，展开时能看见的声明取决于导入级别；陈述对照（S08）用的陈述侧导出可以直接取模块系统的导出视图（S02 的候选做法之一），所以工程模型要记下每个模块是否是 `module`。

不做的：git 依赖的核对（W03）、外部 C 库（W04）、共享库与插件（W05）、脚本（W06）。

**示例**

```text
工程 Notes：lean_lib Notes（根 Notes）、lean_exe notes、require Util from "./vendor/Util"
  读模型 → { config: toml(sha256 …), libs: [Notes], exes: [notes], deps: [Util: path ./vendor/Util] }
  改 vendor/Util/Util/Basic.lean → 依赖 Util.Basic 的 Notes 模块的旧诊断与记录标为陈旧（G11）
负例一：require Secret from "../../keys" → Refused(PathOutsideSnapshot)
负例二：Notes/A.lean 与 Notes/B.lean 互相 import → Lean 报导入成环，作为 A 的诊断返回，不是作业崩溃
负例三：lakefile.lean 在配置时读环境变量决定源目录 → 模型读取作业照常完成，
        但环境模板固定、不传该变量，结果可复现；记录写配置文件摘要与模板摘要
```

**理论基础**

- 模块之间的导入构成有向无环图；增量重建与陈旧判定都沿这张图的传递闭包走。一个模块的结果依赖它导入的全部模块的源摘要，所以“改一个本地依赖”要使下游全部陈旧。
- Lean 4 的模块系统把 `.olean` 分成导出、服务器与私有三级，导入有级别（`lean4@v4.36.0:src/Lean/Environment.lean:2443`–`:2456`，已核实）。导入级别改变可见的声明，但不改变导入图本身；陈旧判定是按整个依赖闭包还是按导入的陈述，由 S13 定。

**实际应用**

- **Lake**：手册把包、库、可执行文件、外部库与自定义目标列为五种目标（Lake 章“Targets”一节，已核对）。
- **Cargo 的路径依赖与工作区**：路径依赖与版本依赖并存，`Cargo.lock` 只锁后者（凭通行资料，未核对）。krino 对路径依赖的态度相同：它们属于快照，靠快照摘要绑定。
- **Agda 的 `.agda-lib` 与 Coq/Rocq 的 `_CoqProject`**：都以声明的库根加搜索路径组织导入（凭通行资料，未核对）；Lean 的特点是配置文件可以是任意 Lean 代码。

**接口与结果**

```rust
pub struct ProjectModel {
    root: PackageName,
    config: ConfigFile,                 // { kind: Toml | Lean, digest: Sha256 }
    libs: Vec<LeanLib>,                 // { name, roots, globs }
    exes: Vec<LeanExe>,                 // { name, root_module }
    deps: Vec<DepEntry>,                // Path { rel, copy } | Git { … }（W03）
    default_targets: Vec<TargetName>,
    manifest: Option<ManifestDigest>,
}
pub enum ModelError { ConfigUnreadable(BoundedText), PathOutsideSnapshot(RelPath),
                      TemplateNeedsMathlib(&'static str), UnknownTargetKind(String) }
```

`lakefile.lean` 的模型由 PF-C 中的一个小 Lean 程序经 Lake 的 API 装载工作区后输出（推断：Lake 以 Lean 库的形式提供 `Lake` 模块，发行包带 `libLake.a` 与 `libLake_shared.so`，已核实；具体用哪组 API 要试做）。

**前置条件**

- W01；J08（快照）；G01（主机期以文件代替文档中的证明单元）；G11（陈旧）。
- 设备部分：E11、E16；krepi 0.6 的可写文件系统（`koine@5e653aa1:plans/krepi-target-v0.8.md:48` 的前提栏）。

**工程要点**

- `lakefile.toml` 用 Rust 的 TOML 解析器直接读，字段照所锁 Lean 版本的 Lake 配置；未知字段不报错，但记入模型的“未识别字段”以便 E19 的演练发现新字段。
- `lakefile.lean` 的读取作业要有预算；Lake 会把配置编译成 `.lake/lakefile.olean` 缓存（`--reconfigure` 让它重新展开，见 `Help.lean:59`），这份 `.olean` 同样只在 PF-C 中使用。
- 搜索路径以 Lake 算出的为准：主机上在 PF-C 中运行 `lake env`，取 `LEAN_PATH` 与 `PATH`（上游 `lake check` 同样这样取，`lean4@v4.36.0:src/lake/Lake/CLI/Check.lean:272`–`:300`，已核对），不自己拼路径；拼出来的路径与 Lake 的不一致时，展开与构建会看见不同的模块。
- `copy` 形式的路径依赖（1.3.0 新加）把依赖复制进工作区，复制品与原目录可能分叉；模型记下复制品的摘要，原目录的改动不自动使结果陈旧（推断：`copy` 的确切语义没有逐行读，换锁时核对）。
- 实现顺序：先 TOML 的模型与路径依赖（FP-01、FP-02），再 `lakefile.lean` 的读取作业，最后模块系统的标记。
- 规模（研究推算）：主机 1 个任务、2–3 个 PR；设备随 0.4。

**验证方法**

- W13 的 FP-01、FP-02 的模型金样；TOML 与 Lean 两种配置写同一工程，模型相同。
- 负例：快照外的路径依赖、导入成环、带 Mathlib 的模板。
- 性质测试：对与工程无关的文件（快照外、`.lake/` 内）的改动不改变模型摘要。

**版本落点**

0.1：主机部分（工程模型、TOML 解析、`lakefile.lean` 经 PF-C 读取、本地依赖）；0.4：设备部分。研究推导与代码目录一致。

**风险**

- Lake 的配置模式随版本变化（例如 1.3.0 加的 `copy`）；缓解：模型记录未识别字段，演练时补。
- 读 `lakefile.lean` 依赖 Lake 的内部 API，API 不稳定；缓解：只取最小的几项（包名、目标、依赖），并在每次换锁时重跑金样。
- 模块系统仍在演进，导入级别的语义可能在几个版本内改变，影响陈述侧导出的取法；缓解：S02 保留“证明换成 `sorry`”这一不依赖模块系统的做法作后备。

### W03 外部 git 依赖与锁定摘要

**功能描述**

本代码写 krino 怎样核对 git 依赖：依赖的来源按锁定的摘要核对（`krino 范围页 :68`、`:143`–`:145`），依赖是工作区代码。威胁模型（谁能篡改什么、篡改后果）在 Z08，本代码只写核对的办法。

清单的事实（v4.36.0，`lean4@v4.36.0:src/lake/Lake/Load/Manifest.lean`，已核对）：清单格式版本 1.3.0（`:57`）；每个 git 条目有 `url`、`rev`、可选的 `inputRev`（分支或标签，`lake update` 用）、`subDir`、`scope`、`inherited`（`:59`–`:150`）；根清单列出全部传递依赖。物化时 Lake 的行为（`src/lake/Lake/Load/Materialize.lean:37`–`:107`，已核对）：已在该提交上就跳过取数（“Avoids errors when offline”）；`rev` 是完整 SHA-1 且本地已有该提交时直接检出；检出后清掉未跟踪文件；**工作树有本地改动时只发警告**（`:105`–`:107`「repository has local changes」）。

krino 的核对（研究的推荐）：

1. 没有清单，或清单格式的主版本高于所锁 Lake 的，拒绝（Lake 自己对后者也报错，`Manifest.lean:229`–`:233`）。
2. 每个 git 条目的 `rev` 必须是 40 位十六进制的完整提交号；分支名或短号拒绝。
3. 物化之后：`HEAD` 等于 `rev`；工作树干净，未跟踪文件为零（Lake 只警告，krino 当作错误）。
4. 另算第二个摘要：对物化后的源树（排除 `.git` 与构建目录，路径排序、带文件模式）算 SHA-256，记入检查记录。理由：git 的提交号是 SHA-1，强度如实声明（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1035`「git 的提交哈希就是 Lake 清单里的“锁定摘要”；它的强度取决于仓库用的哈希算法，声明里如实写。」）。
5. 改写来源（镜像）只许改 URL、不许改 `rev`（W07）；实际使用的 URL 记入结果。
6. **经 Reservoir 声明的依赖**：配置里只写作用域与包名、不写 git URL 的依赖，由 Lake 在解析时向 Reservoir 查询来源与版本（`lean4@v4.36.0:src/lake/Lake/Load/Materialize.lean:213`–`:244`，已核对：缺作用域时报错，查不到版本时报错）。krino 只在更新作业里允许这一步联网；查到的结果照样落成清单里的 git 条目，之后与普通 git 依赖一样按 `rev` 核对。构建与检查从不访问 Reservoir。
7. **传递依赖**：根清单列出全部传递依赖，`inherited` 标出哪些来自依赖的清单；核对对每一条做，不只是直接依赖。依赖自己的清单与根清单不一致时，以根清单为准（Lake 的行为），记录只写根清单的结果。

核对的时点：解析作业结束、构建作业开始之前各做一次；构建作业开始时的那次只读、不联网，防止解析与构建之间依赖目录被改动。核对的结果（`DepLock`）是构建作业输入的一部分，构建作业的结果绑定它的摘要。

**示例**

```text
清单：Foo  git  url=https://example.org/foo.git  rev=3f2a…c901（40 位）  inputRev=main
  物化（镜像 file:///mirror/foo.git）→ HEAD=3f2a…c901、干净
  → LockedDep { name: Foo, rev: 3f2a…c901, url_used: file:///mirror/foo.git, tree_sha256: 9b1e… }
负例一：有人改了 .lake/packages/Foo/Foo/Basic.lean → Lake 只警告；krino：Dirty(["Foo/Basic.lean"])，作业失败
负例二：rev=main（分支名）→ RevNotFullSha，“清单必须锁到完整提交号”
负例三：镜像里没有 3f2a…c901 → RevNotFound（离线时）或交 W08 分类（在线时）
负例四：package-overrides 把 Foo 改到另一个 rev → OverrideChangesRev，拒绝
```

**理论基础**

- **内容寻址**：git 的提交号是提交对象的 SHA-1，提交对象含树的号，树含文件块的号，所以提交号绑定了整棵源树。它的强度等于 SHA-1 在该用途上的抗碰撞性。SHA-1 已有实际碰撞（2017 年的 SHAttered 与 2020 年的选择前缀碰撞），git 用带碰撞检测的 SHA-1 实现缓解（凭通行资料，未核对）。所以 krino 加一个 SHA-256 的源树摘要作记录用，不替换 Lake 的锁定，只增加可审计的一项。
- **锁定与解析分开**：`inputRev` 是“想要的版本”，`rev` 是“锁定的结果”；只有更新作业把前者解析成后者（W01）。这与 Cargo、Go 模块的锁文件同理。

**实际应用**

- **Lake**：手册写“Manifests should be considered part of the package's code and should normally be checked into source control”（Lake 章“Manifest”，已核对）；`lake comparator` 与 `lake check` 要求工程带清单，因为依赖在沙箱里解析且不能写回工程目录（`Help.lean:433`–`:435`，已核对）。
- **Cargo**：`Cargo.lock` 对注册表依赖记 SHA-256 校验和，对 git 依赖只记提交号（凭通行资料，未核对）。
- **Go 模块**：`go.sum` 对模块内容记哈希，另有公共校验和数据库（凭通行资料，未核对）。
- **Nix 的固定输出派生**：按内容的 SHA-256 锁源码（凭通行资料，未核对）。krino 的第二摘要与它同一思路。

**接口与结果**

```rust
pub struct DepLock { manifest_digest: Sha256, schema: String /* "1.3.0" */, entries: Vec<LockedDep> }
pub struct LockedDep {
    name: PackageName, inherited: bool,
    source: LockedSource, // Path { rel } | Git { url_declared, url_used, rev: GitSha1, input_rev: Option<String>, subdir: Option<RelPath> }
    tree_sha256: Sha256,
}
pub enum DepCheckError {
    NoManifest, SchemaUnsupported(String), RevNotFullSha { dep: PackageName, rev: String },
    RevMismatch { dep: PackageName, expected: GitSha1, found: GitSha1 },
    Dirty { dep: PackageName, paths: Vec<RelPath> }, Untracked { dep: PackageName, paths: Vec<RelPath> },
    OverrideChangesRev { dep: PackageName }, MirrorNotRegistered { url: String },
}
```

`DepLock` 进检查记录的“依赖与锁定摘要”（S10），并作为陈旧判定的输入（S13、G11）。

**前置条件**

- W01、W02、W07；J08。
- 设备部分：krepi 的 git（「终端、shell 与本机工具链」的构建工具闭包 LG19，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1176`）与网络（NW16）；ADR-0020 决策 11 的 X6。

**工程要点**

- 核对用 git 的底层命令（`rev-parse HEAD`、`status --porcelain`），在 PF-C 内、物化之后、构建之前做；只读。
- 源树摘要按文件内容计算，代价与依赖大小成正比；对已核对、未改动的依赖按（`rev`、目录的 inode 与修改时间）缓存结果，缓存失效时重算（推断：Mathlib 级的依赖一次全算要秒到分钟级，未测）。
- 带子模块的依赖：Lake 对 git 子模块的处理没有在源码里找到（未知），冻结工程不用子模块。
- 构建目录要排除在源树摘要之外：依赖目录里会出现它自己的 `.lake/build`，Lake 在检出时清掉未跟踪文件（`Materialize.lean:96`–`:103`），但构建之后又会生成；摘要只算 git 跟踪的文件，按 `git ls-files` 的列表读内容。
- 部分克隆：Lake 对完整 SHA-1 的提交先在本地找、找不到再取（`Materialize.lean:60`–`:68`），部分克隆下“找”本身也可能触发取数；离线核对时把这种取数当作网络访问拒绝（W07 的齐备判定先行）。
- 规模（研究推算）：主机 1 个任务、2–3 个 PR。

**验证方法**

- 篡改测试：改文件、加未跟踪文件、改清单的 `rev`、用分支名、改写来源换 `rev`，各一条负例，全部被拒并给出唯一的错误变体。
- 性质测试：同一 `rev` 的两次独立克隆，源树摘要相同；任意一个字节的改动使摘要不同。
- 与 Lake 的对照：Lake 接受而 krino 拒绝的情形只有“本地改动”“未跟踪文件”“分支名或短号”与“改写来源换 `rev`”几类，登记为已知差异；除此之外两者的接受与拒绝应一致，不一致登记为发现。
- 传递依赖的覆盖：在一个三层依赖的夹具里篡改最底层的依赖，核对必须指出该层。

**版本落点**

0.1：主机部分（核对规则、第二摘要、错误类型）；0.4：设备部分（在 krepi 的 git 与 PF-C worker 上）。研究推导与代码目录一致。

**风险**

- SHA-1 的强度；缓解：第二摘要、声明里如实写。
- 设备上的 git 依赖 krepi 0.8 的工具闭包；git 的输出格式随版本变化；缓解：只用稳定的底层命令与 `--porcelain` 输出。
- Lake 改清单格式（主版本升级）；缓解：清单格式版本进锁（W11），换锁时演练。

### W04 外部 C 库

**功能描述**

本代码规定 Lake 工程中的外部 C 库在 krino 里怎样编、怎样链、出错怎样归因。手册的定义：“External libraries are non-Lean static libraries that will be linked to the binaries of the package and its dependents, including both their shared libraries and executables.”（Lake 章“Targets”，已核对）。它们由 `lakefile.lean` 的 `extern_lib` 声明（`lean4@v4.36.0:src/lake/Lake/DSL/Syntax.lean:351`–`:369`，已核对）；在 v4.36.0 的 TOML 配置解码器里没有找到对应字段（推断：在 `Lake/Load/Toml.lean` 中检索不到 `extern`），所以带外部 C 库的工程一定是 `lakefile.lean`。典型写法是一个自定义目标用 Lake 的 API 编译 C 源、打包成静态库，Lean 侧以 `@[extern "c_name"]` 声明外部函数。

krino 一侧的语义：

- **在 PF-C 中编**：C 编译器与归档器是 PF-C 起的子编译器，继承预算、权限更少（`krino 范围页 :87`–`:89`「the sub-compilers, linkers and build scripts it starts inherit the same budget with fewer permissions」）。
- **编译器的来源**：Lake 先看 `LEAN_CC`、`LEAN_AR`，没有才用发行包自带的工具，再退到 `CC`、`cc`（手册“Environment Variables”，已核实）。主机上用发行包自带的 clang；设备上用 krepi 的本机 clang 与 lld（E15、krepi LG18），由环境模板显式给出，不靠查找次序。
- **错误归因**：C 的语法与链接错误指向 C 文件或链接命令，不记在 Lean 模块上（Y05）。
- **产物与语义**：静态库是中间产物，最终产物的格式与绑定在 Y03、Y04。
- **对证明的含义**：`@[extern]` 的函数对内核是不透明的常量；凡借本机求值得出的证明（`native_decide` 等）以 `_native` 公理出现，由分析器列出（S07），默认策略不满足（S09）。
- **展开期也可能调用 C**：手册写 `precompileModules`、`precompileLibrary` 与 `precompileImports` 都“enables the interpreter to run functions marked @[extern]”（Lake 章的配置项，已核对）。也就是说，一旦打开预编译，`#eval` 与元程序在展开期就能调用外部 C 函数，C 代码随之在 PF-C 中执行；这时它受 W05 的执行权规则约束。
- **构建记录的完整性**：Lake 的 `weakLeancArgs` 与 `weakLinkArgs`“do not affect the trace of the build result, so they can be changed without triggering a rebuild”（手册 Lake 章，已核对）。它们改变产物却不改变 Lake 的构建记录，所以不能只靠 Lake 的增量判断来决定产物是否陈旧；krino 的产物清单（Y04）把这两项的值一并计入摘要（研究的推荐）。

**示例**

```text
FP-04：ffi.c 定义 uint64_t krino_add(uint64_t a, uint64_t b)
       Lean：@[extern "krino_add"] opaque cAdd : UInt64 → UInt64 → UInt64
  构建 → clang 编 ffi.c → 归档 libffi.a → 链入 lean_exe → 运行输出 "5"
负例一：ffi.c 第 3 行少分号 → C 诊断 { file: ffi.c, 区间, tool: Cc }，Lean 模块无诊断
负例二：theorem t : cAdd 2 3 = 5 := by native_decide
       → 检查：分析器列出 _native 公理；默认策略“不满足（含本机求值假设）”
负例三：moreLinkArgs 要 -lcurl，设备的 sysroot 里没有 → 链接失败 MissingSystemLib("curl")
```

**理论基础**

- Lean 的外部函数接口：生成的 C 与手写 C 之间按 `lean.h` 的对象表示与引用计数约定交接（“借用”与“拥有”的参数）；违反约定导致内存错误而不是类型错误。这是程序的风险，不是证明的风险，因为程序与证明分开标注（Y07）。
- 可信基：外部 C 代码在 PF-C（若在展开期被调用）与 PF-R 中执行，不在 PF-K 中执行；它能影响的只有导出里的内容，而导出由两个检查器重新检查（S 域）。
- 外部函数与证明的关系：`@[extern]` 常与 `implemented_by` 一样，给一个逻辑上的定义配一个运行时的实现；内核只看逻辑上的定义（对 `opaque` 来说什么也看不到），运行时走 C。所以“程序算出来是 5”与“定理说是 5”是两回事，前者是运行结果，后者要证明；靠运行结果关掉目标的做法以 `_native` 公理留下痕迹（已核实）。
- 链接的顺序与可见性：外部库是静态库，链接时“will be linked to the binaries of the package and its dependents”（手册），依赖方的可执行文件与共享库也会带上它；所以一个依赖里的外部 C 库会进入下游所有程序，产物清单要列出这一传递关系（Y04）。

**实际应用**

- **Lake**：`extern_lib` 与自定义目标；手册写“Custom targets contain arbitrary code to run a build, written using Lake's internal API”（已核对）。
- **Cargo 的 `build.rs` 加 `cc` 包**：最常见的“包里带 C”的做法，同样在构建期执行任意代码（凭通行资料，未核对）。
- **krepi 的冻结 Lake 工程**含“extern C 库”一类（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`，已核实），所以设备上的 C 编译与链接是 krepi 联合测试的一部分。

**接口与结果**

```rust
pub struct ExternLibReport {
    name: TargetName, sources: Vec<(RelPath, Sha256)>,
    toolchain: CToolchainId /* 主机：发行包 clang；设备：krepi clang+lld */, flags_digest: Sha256,
    output: Option<ArtifactRef>, diagnostics: Vec<CDiag>,
}
pub struct CDiag { file: RelPath, range: Option<ByteRange>, severity: Severity, message: BoundedText, tool: CTool /* Cc | Ar | Ld */ }
pub enum ExternLibError { CompileFailed, ArchiveFailed, LinkFailed, MissingSystemLib(String), CompilerMissing }
```

**前置条件**

- Y01、Y04、Y05；W01、W02（只有 `lakefile.lean` 能声明）。
- 设备部分：E15（`leanc` 与运行库静态库在设备上的配置）；krepi LG18（设备本机 C/C++ 工具链，0.8）。

**工程要点**

- 用 Lake 的详细日志（`-v` 显示命令调用，`Help.lean:71`）取出实际的编译与链接命令，归因到文件；clang 诊断的列号以字节计（凭通行资料，未核对），换算成 UTF-8 字节区间直接。
- 冻结工程只用 C99 与 libc，不引第三方 C 库，避免许可与 sysroot 的问题（许可交 E01、krepi LG24）。
- 静态库是否逐字节确定取决于归档器的确定模式（未核对），由 W07 测。
- 编译器的身份进记录：主机上是发行包自带的 clang（LLVM 23.1.1，已核实），设备上是 krepi 的 clang 与 lld；同一 C 源在两边编出的目标文件不同是预期的，W13 的期望只比较运行输出，不比较 C 产物的摘要。
- 子编译器的预算：clang 的单个编译进程可能占数百 MB（推断，未测）；Lake 起的 C 编译并行度受 `LEAN_NUM_THREADS` 以外的因素影响与否没有核实（未知），由 J05 在 PF-C 的总预算里限住。
- 实现顺序：先在主机上让 FP-04 构建、运行并把错误归因到 C 文件；再加 `weakLinkArgs` 一类入摘要；设备部分只换编译器来源与 sysroot。
- 规模（研究推算）：主机 1 个任务、2 个 PR。

**验证方法**

- FP-04 在主机与设备上各构建、运行一次，输出相同；负例三条。
- 错误归因测试：C 错误、链接错误、Lean 错误各一，诊断落在正确的文件与工具上。
- 摘要完整性测试：只改 `weakLinkArgs`，Lake 不重建，而 krino 的产物清单摘要改变、旧的运行结果标为陈旧。
- 预编译下的外部函数：打开 `precompileModules` 后在展开期 `#eval cAdd 2 3`，作业必须是获准执行原生代码的编译作业，否则按 W05 的错误失败。

**版本落点**

0.1：主机部分（发行包自带 clang、错误归因、FP-04）；0.4：设备部分（krepi 的本机工具链）。研究推导与代码目录一致。

**风险**

- 设备上的 C 工具链在 krepi 0.8，晚于 krino 的大部分设备工作；缓解：主机部分先做全，设备部分只换编译器来源。
- 用户的 C 库要的头文件或系统库不在 krepi 的 sysroot；缓解：错误类型写明缺什么，支持范围声明（E17）列出 sysroot 提供的库。

### W05 共享库目标与动态插件

**功能描述**

本代码规定 Lake 工程中的共享库目标与动态插件在 krino 里的语义与准入。Lake 能从生成的 C 编出共享库（手册列出的 `shared` 产物：“The shared library produced by the C compiler from the leanArts”，已核对）；`precompileModules` 把模块预编译成共享库并在展开下游模块时以 `--load-dynlib` 装入；包与库的配置另有 `plugins`、`dynlibs` 字段（手册 Lake 章的配置项，已核对），`lean` 有 `--plugin` 选项。它们的共同点是：**在展开期执行工程自带的原生代码**。

krino 的规则（研究的推荐，依范围页与 ADR-0020）：

- **只在获准的编译作业里装载**：装载共享库与插件要执行权，编程与证明工作区的编译与运行作业授予，证明检查永不授予（Y11；krepi SL04、LG21）。没有执行权的编译作业遇到插件，明确失败，并提示可以关掉 `precompileModules` 改用解释执行。
- **PF-K 永不装载**：`krino 范围页 :96`–`:98`「The checking process never directly loads user-supplied native plugins, build scripts or arbitrary executables, and it never holds the right to make memory executable.」；ADR-0020 决策 7 同一条（`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`）。PF-K 的输入只有封存的导出（负责人已定，krino 第 4 题），所以它没有任何装载插件的入口。
- **插件影响不到结论的逻辑，但影响得到陈述**：插件能做的最坏的事是让 PF-C 产出一份坏导出：要么含被检查器拒绝的项，要么把陈述换掉，要么加一条公理。第一种由两个检查器拒绝；第三种由分析器列出（S07）；第二种只有在陈述侧导出**不经同一插件产生**时才由陈述对照挡住（S08）——若陈述侧与证明侧在同一个装了插件的 PF-C 进程里导出，插件可以把两边一起换掉。研究的推荐是：陈述侧导出在一个不装工程插件、不预编译的单独 PF-C 作业里产生（或取自文档中保存的陈述），并把检查器从导出渲染的命题文本记入记录，供人核对（交 S02、S08 定）。插件仍是可用性与安全的风险（它在 PF-C 里有执行权），归 Z08。
- **共享库作为产物**：共享库目标也可以是给 PF-R 运行的产物（程序以 `Dynlib.load` 一类方式装入），其格式与语义在 Y03。

装载的机制（`dlopen`、`RTLD_GLOBAL`、未解析符号的装载期绑定、共享库 TLS、`-rdynamic`）在 E14，不在本代码。

**示例**

```text
FP-06：库 Tac 设 precompileModules := true，定义一个策略 my_simp；库 Use 导入 Tac 并在证明里用 my_simp
  构建（编译作业，已获执行权）→ libTac.so → 展开 Use 时 --load-dynlib libTac.so → Use 的诊断 0 条
  检查 Use.thm → 导出（PF-C）→ PF-K 的参数里没有 --plugin、--load-dynlib → 两检查器接受
负例一：编译作业没有执行权 → PluginError::ExecRightMissing（“关闭 precompileModules 可改用解释执行”）
负例二：my_simp 被改成往环境里加一条 axiom 并用它关掉目标
  → 导出里有这条公理 → 分析器列出 → 默认策略“不满足（非标准公理）”
负例三：插件在展开期崩溃 → 展开作业终态 Failed(Crashed)，界面可编辑，其他作业不受影响
```

**理论基础**

- **元程序在展开期运行**：Lean 的策略、宏与展开器是 Lean 程序，展开就是执行它们；预编译只改变执行方式（原生代码代替 IR 解释），不改变“展开时执行工程代码”这一事实。所以展开的结果不是独立检查（`krino 范围页 :63`「finishing it is not an independent proof check」）。
- **小核原则**：可信基只含一个小而独立的检查器，展开器、策略与插件都在可信基之外；通称 de Bruijn 准则（凭通行资料，未核对出处）。负责人已定的双检查器加分析器（krino 第 4 题）就是按这条原则把 PF-C 的一切排除在逻辑可信基外。

**实际应用**

- **`lake comparator`**：“none of its `.olean` files is ever loaded into Lake's own address space”（`lean4@v4.36.0:src/lake/Lake/CLI/Help.lean:429`–`:430`，已核对），同一原则用在 `.olean` 上。
- **Lean 参考手册 Validating Proofs**：把“恶意的”证明（含未审查的 AI 生成证明）列入威胁模型，推荐导出加外部检查器（已核实）。
- **Coq/Rocq 的插件**：编译期由 `coqc` 装载原生插件（凭通行资料，未核对）；它说明“插件在编译期执行”在别的证明助手里同样存在。

**接口与结果**

```rust
pub struct NativeLoadPlan {
    job: JobId, class: ProcClass,             // 只能是 Compile
    dynlibs: Vec<ArtifactRef>, plugins: Vec<ArtifactRef>,
    exec_grant: ExecGrantRef,                 // krepi 的执行权授予
}
pub enum PluginError {
    ExecRightMissing, ForbiddenInClass(ProcClass),
    NotBuiltFromSnapshot(ArtifactRef),        // 插件必须由本次快照构建，不收外来的 .so
    AbiMismatch { built_with: LeanLockRef, running: LeanLockRef },
    LoadFailed { lib: ArtifactRef, reason: BoundedText },
}
```

**前置条件**

- E14（L4 在设备上，0.3）；Y03、Y11；J01；W01、W02。
- 负责人已定（krino 第 4、5 题）；krepi LG21（运行时生成代码与执行权的使用）、SL04、0.7「glibc 与动态装载」。

**工程要点**

- 插件与预编译模块必须由同一锁（W11）构建；Lean 不对插件做版本协商，版本不符多半表现为崩溃（推断），所以 `AbiMismatch` 由 krino 在装载前按产物清单（Y04）比对，而不是等崩溃。
- 外来的 `.so`（快照里预先放好的）不装载：只装本次快照构建出的产物。这同时满足 W10 的“预编译结果不代替本机构建”。
- 预编译的三个开关：`precompileModules`（每个模块一份共享库）、`precompileLibrary`（整个库一份）与 `precompileImports`（把导入编成共享库），手册对三者都写“speeds up evaluation of metaprograms and enables the interpreter to run functions marked @[extern]”（Lake 章，已核对）。krino 对三者一视同仁：任何一个打开，展开作业就需要执行权。
- 语言服务器会话里的插件：打开一个依赖预编译库的文件时，worker 也会装载这些共享库；所以语言服务器会话属于获准执行原生代码的 PF-C 会话（E12、G09），它的执行权随文档作用域授予、随会话结束收回。
- 设备上的插件部分（0.3）先用 `lean --plugin` 与 `--load-dynlib` 的单文件场景验证 E14；Lake 工程部分（0.4）再接 `precompileModules`。
- 规模（研究推算）：0.3 一个任务的一部分；0.4 1 个任务、2 个 PR。

**验证方法**

- FP-05（共享库目标被程序装载）与 FP-06（预编译策略库）在主机与设备上各构建一次。
- 参数审计：PF-K 的每次启动参数与环境里不含 `--plugin`、`--load-dynlib` 与任何工程产物路径（自动化测试）。
- 负例：无执行权、外来 `.so`、锁不符、插件加公理、插件崩溃。

**版本落点**

0.3：设备插件部分（随 E14，`lean` 的插件与动态库装载在 krepi 的动态装载上验证）；0.4：Lake 工程部分（`precompileModules`、`plugins`、`dynlibs` 进 Lake 作业）。研究推导：主机上 FP-05、FP-06 在 0.1 就能跑，而代码目录没有给本代码 0.1 的部分，W13 主机版却要覆盖“共享库目标与动态插件”。研究提出两种办法：给本代码补“0.1：主机部分”，或在 W13 主机版中注明这两类只在主机上作参照。处置取后者，见 [W13](#w13-冻结工程集) 的版本落点：维持代码目录的落点，这两类在 0.1 只作参照工程、不进门；差异在承接 W13 主机版的任务开工时复核，由 0.1 阶段状态的发现登记承接（见共用约定页的 [域文档与代码目录](../krino-target-foundations.md#域文档与代码目录)）。

**风险**

- krepi 的动态装载（0.7）与执行权的策略晚到；缓解：0.3 的门只写 krino 一侧的组件证据，平台缺的写作浮动内容（负责人已定，krino 第 18 题，2026-12-08）。
- 插件在语言服务器会话里崩溃会拖垮会话；缓解：会话与作业分进程，崩溃只结束该 worker（E12）。

### W06 Lake 脚本与子进程

**功能描述**

本代码规定调用子进程与 shell 工具的 Lake 脚本、自定义目标与测试驱动在 krino 里的语义，以及 Lake 本身依赖的外部程序。Lake 的脚本是 `lakefile.lean` 里的 Lean 程序（手册：“Lake provides scripts, which are programs that can use the Lake API to perform arbitrary tasks”，已核对），可以起任意子进程；自定义目标同样能执行任意代码。

Lake 本身调用的外部程序（已核实）：

| 程序 | Lake 的用途 | krino 的处置（研究的推荐） |
| --- | --- | --- |
| `git` | git 依赖的克隆、取数与检出 | 只在解析与更新作业中，经 W03 核对 |
| `curl`、`tar` | 下载与解开云端构建归档（`releaseRepo`、`buildArchive`） | 关掉（W10） |
| `leantar` | Reservoir 与远端产物缓存、Mathlib 缓存 | 关掉；只在 W09 的条件能力中按 W10 第 5 条（负责人已定，krino 第 23 题）的签名包形式用；官方缓存只在主机流水线上作比对（W10 第 6 条） |
| `gh` | 上传构建归档 | 不提供 |
| `samply`、`gzip` | 性能剖析 | 不提供 |
| `bwrap` | `lake check`、`lake comparator` 的沙箱 | 不用，由 krepi 的受限 worker 代替（W14） |
| `npm` | ProofWidgets 在 TypeScript 源改动时重建前端 | 不提供；设备上不运行 Lean 小组件的 JavaScript |
| `sh` 与 shell 工具 | 用户脚本自己调用 | 设备上靠 krepi 的 shell 与工具闭包 |

krino 的规则：

- 脚本与自定义目标在 PF-C 中执行，子进程继承同一预算、权限更少（`krino 范围页 :87`–`:89`）。
- 子进程的环境照 `lake comparator` 的思路清空，只传入登记的变量（参照 `lean4@v4.36.0:src/lake/Lake/CLI/Check.lean:167`–`:202` 的 `--clearenv`、只读绑定根目录、私有 `HOME`、`--die-with-parent`，已核对），`PATH` 只含锁定的工具目录。
- 构建阶段不联网（域内共同约定）；脚本要联网时明确失败。
- 外部程序的清单按“冻结工程实际调用了什么”反推（krepi LG19 的缓解办法，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1224`），作为给 krepi 的工具需求（Z14）。
- **进程树作为一个整体**：脚本起的子进程、子进程再起的进程都算在同一作业的预算里；取消作业时先请求取消，超时再结束整棵进程树（J04），不留孤儿进程。上游沙箱用 `--die-with-parent` 与 `--new-session` 达到同样效果，krino 在设备上依赖 krepi Job 的进程归属。
- **输出有界**：脚本与子进程的标准输出与错误输出计入作业的输出上界，超出截断并在结果中标明（J07）。
- **脚本的结果不是证明**：脚本运行成功只记“运行完成”或“构建完成”；脚本生成的 Lean 文件照常展开与检查，它的来源（由哪个脚本、哪次运行生成）进记录，便于追查。

不做的：`lake` 程序的移植与它起子进程的平台接口（E16、E12 的 `posix_spawn`），工具本身的移植（krepi LG19）。

**示例**

```text
FP-07：script genVersion 运行 `git rev-parse HEAD` 并写 Generated/Version.lean；
       自定义目标 bundle 用 `tar -cf` 打包 docs/
  脚本作业（PF-C）→ 子进程 git、tar 在预算内结束 → 构建作业使用 Generated/Version.lean
负例一：脚本在构建阶段运行 curl → ScriptError::NetworkDenied { tool: "curl" }，作业失败并说明“构建阶段不联网”
负例二：脚本循环起子进程 → 子进程数或内存超出预算 → 终态 BudgetExceeded，父作业与界面不受影响（J05）
负例三：脚本调用 npm → ToolMissing("npm")，并列出本版提供的工具清单
```

**理论基础**

- **构建脚本是供应链的入口**：构建期执行的代码有与用户代码相同的权力，所以要以“权限更少、预算继承”的方式约束（`krino 范围页 :87`–`:89`），而不是假定可信。
- **封闭性**：清空环境、固定 `PATH`、断网，使同一脚本在不同机器上看见相同的世界，是 W07 可复现的前提。
- **最小权限**：子进程能做什么由它拿到的能力决定，而不是由它“自称”要做什么决定；在 krepi 上，PF-C worker 起的子进程继承的是 worker 已被授予的能力的子集（`krino 范围页 :87`–`:89` 的“fewer permissions”），所以脚本拿不到网络、拿不到快照外的文件，也拿不到批准证明的入口（`:89`「it has no way to approve a proof」）。

**实际应用**

- **`lake comparator` 的沙箱参数**：只读绑定 `/`，`/home`、`/root`、`/tmp` 用 tmpfs，`--clearenv`、`--unshare-all`、`--die-with-parent`、`--new-session`，网络只给依赖解析（`lean4@v4.36.0:src/lake/Lake/CLI/Check.lean:167`–`:202`，已核对）。krino 在设备上用 krepi 的受限 worker 达到同样的边界。
- **Mathlib CI 的 landrun 隔离**（已核实）。
- **Cargo 的 `build.rs`**：构建期执行任意代码，生态以审计与沙箱补救（凭通行资料，未核对）。
- **krepi LG19**：构建工具闭包（make、CMake、Ninja、pkg-config、git、打补丁与解包工具），并规定按可用内存给默认并行度（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1176`、`:1202`）。

**接口与结果**

```rust
pub struct ToolClosure { lock: LeanLockRef, tools: Vec<ToolReq> }
pub struct ToolReq { name: &'static str, needed_for: Vec<LakeOpKind>, network: bool, provided_by: Provider /* Krepi | Toolchain | NotProvided */ }
pub struct SubprocPolicy { path: Vec<AbsPath>, env_allow: Vec<String>, net: bool, budget: SubBudgetRef, exec_right: bool }
pub enum ScriptError {
    ToolMissing(String), NetworkDenied { tool: String }, BudgetExceeded(BudgetKind),
    ShellUnavailable, ExitNonZero { code: i32, stderr_tail: BoundedText },
}
```

**前置条件**

- W01、W02；J01、J05；E16（设备上的 `lake` 与子进程）。
- krepi LG19（构建工具闭包，0.8）、RT20（shell 与基础工具，0.7）、NW16（联网接线，0.8）。

**工程要点**

- 清单的来源：主机上对 W13 的冻结工程跑 `strace -f`，记下全部子进程、文件与网络访问（研究的测量做法），清单进 E18 的平台需求包与 Z14 的请求。研究不做实测，只把这一测量写进 Z01 的方案。
- Lake 起子进程时会传一组 `LAKE_*` 与 `LEAN_*` 变量（`lean4@v4.36.0:src/lake/Lake/Config/Env.lean:287`–`:300` 一带列出 Lake 导出的环境，已核对）；允许传入的变量逐个登记。上游在沙箱里另设 `LEAN_ABORT_ON_PANIC=1`（`Check.lean:280`–`:283` 一带），使 Lean 程序在 panic 时立即中止而不是继续运行；krino 的脚本作业照此设置，panic 作为脚本失败的原因进结果（研究的推荐）。
- 测试与检查驱动：`lake test`、`lake lint` 的驱动可以是可执行文件、库或脚本（手册 Lake 章“Test and lint drivers”，已核对）；驱动是脚本时按本代码的规则在 PF-C 中运行，是可执行文件时按运行作业在 PF-R 中运行（W01 的映射表）。
- 实现顺序：先清单与策略（主机上由 `strace` 得出），再把脚本作业接进 PF-C，最后接 krepi 的 shell 与工具闭包。
- 规模（研究推算）：0.4 1 个任务、2–3 个 PR。

**验证方法**

- 主机：`strace` 得到的实际调用集合是登记清单的子集（测试脚本）；FP-07 的输出金样。
- 设备：FP-07 在 PF-C worker 中运行；负例三条。
- 性质：清空环境后，同一脚本两次运行的输出相同。

**版本落点**

0.4：全部。研究推导：主机上 FP-07 在 0.1 就能跑，W13 主机版要覆盖这一类，而代码目录没有给本代码 0.1 的部分。研究提出两种办法：补“0.1：主机部分”（清单与规则），或在 W13 主机版中注明。处置同 [W05](#w05-共享库目标与动态插件)：取后者，维持代码目录的落点，见 [W13](#w13-冻结工程集) 的版本落点。

**风险**

- 用户脚本调用清单之外的工具；缓解：缺什么就明确报什么，支持范围声明（E17）列出清单。
- 设备 shell 的行为与主机不同（krepi 的 shell 不是 bash 时更明显）；缓解：冻结工程的脚本只用 POSIX shell 的子集。

### W07 离线重建与可复现

**功能描述**

本代码交付“从锁定的来源离线重建并可复现”的办法与判据：依赖齐备时，断网、清掉构建目录后重建，得到与在线构建相同的产物摘要（krepi LG16 的示例，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1012`）；“齐备”的判定是一条命令，不是经验（同页 `:1037`）。

Lake 已有的机制（v4.36.0，已核对）：

- 已在锁定提交上时跳过取数：`lean4@v4.36.0:src/lake/Lake/Load/Materialize.lean:55`「Skip fetch if already on revision. Avoids errors when offline.」。
- **依赖改写**：`.lake/package-overrides.json` 或 `--packages` 给出的条目优先于清单，可把依赖从一个来源改到另一个来源而不改配置与清单（手册 Lake 章“Package overrides”：“Lake's package overrides allow a package dependency to be redirected from one source to another without modifying any package configurations or manifests”）；`LAKE_PKG_URL_MAP` 按包名改 URL（`src/lake/Lake/Config/Env.lean:206`–`:209`）；本地路径可作 URL（`Materialize.lean:89`–`:95`）。
- `LAKE_NO_CACHE`、`--rehash`、`--no-build`（目标不是最新时立即退出，可用作“是否已是最新”的判定）。

krino 的办法（研究的推荐）：

- **镜像**：每个 git 依赖在镜像目录里有一份裸仓库或 git bundle，镜像登记表写（包名、`rev`、bundle 的 SHA-256）；改写来源只许改 URL、不许改 `rev`（W03）。
- **齐备判定**：一条命令对照清单与镜像登记表，列出缺的（包、`rev`），在构建之前给出，而不是构建到一半才失败。
- **可复现的分级**：按产物类别声明期望并实测——导出 NDJSON（S03 测逐字节确定）、`.olean`、`.ilean`、生成的 `.c`、目标文件、静态库与可执行文件。哪些类别逐字节相同、哪些只是语义相同，以测量为准（未知：Lean 的 `.olean` 是否逐字节确定，没有找到明文）。

**示例**

```text
FP-03（一个 git 依赖）在线构建一次 → 记下产物摘要表 A
断网；删 .lake/build → 重建 → 摘要表 B；A = B
再删 .lake/packages → 按 .lake/package-overrides.json 从镜像 file:///corpus/mirror/ 重新物化 → 重建 → C = A
负例一：镜像缺依赖 Bar@7c1e… → 齐备判定：NotReady { missing: [(Bar, 7c1e…)] }，不开始构建
负例二：两次干净构建的 Foo.olean 摘要不同 → 登记为不确定性发现，附两份的头字段与差异位置，不静默接受
负例三：改写文件把 Foo 指到另一个 rev → OverrideChangesRev（W03），拒绝
```

**理论基础**

- **可复现构建**：同样的源、构建环境与构建步骤，任何一方都能重建出逐位相同的产物（reproducible-builds.org 的定义，凭通行资料转述，未核对原文）。它的三个条件——输入固定、工具固定、过程不取不受控的环境——在 krepi LG16 里也写过（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1016`）。
- **离线是一等路径**：网络不是工具可用的前提，离线仓库与已缓存的依赖是一等路径（krepi NW16 的工程要点，`koine@5e653aa1:docs/research/krepi-target/nw-network-tls-companion.md:967`）。

**实际应用**

- **Lake 的依赖改写**：手册举的场景正是“some companies require that all dependencies are audited prior to use, and not everyone always has access to the Internet”（已核对）。
- **Mathlib 缓存的键**不含平台（已核实），说明“同一 Lean 提交在不同平台上产出相同的 `.olean`”至少是上游的工作假设（推断：没有找到明文保证，研究记为未知）。
- **Debian 的可复现构建与 Nix**：以重建对比与内容寻址验证可复现（凭通行资料，未核对）。

**接口与结果**

```rust
pub struct MirrorEntry { package: PackageName, rev: GitSha1, bundle: RelPath, bundle_sha256: Sha256 }
pub enum OfflineReadiness { Ready { mirror: MirrorRef }, NotReady { missing: Vec<(PackageName, GitSha1)> } }
pub struct RebuildRecord {
    inputs: DepLock, lock: LeanLockRef, env: Sha256,
    artifacts: BTreeMap<ArtifactPath, Sha256>,
    expected_identical: Vec<ArtifactClass>, diffs: Vec<ArtifactDiff>,
}
```

**前置条件**

- W03、W01；S03（导出的确定性）；Y04（产物清单）；J08。
- 设备部分：krepi LG16 的离线重建（联合测试属 krepi，`krino 范围页 :68` 末句）；E16。

**工程要点**

- 主机配方（0.1）：在 aarch64 Linux 主机上以网络命名空间断网（macOS 主机做不到同样的断网，主机配方以 Linux 为准）；同一配方在 CI 的 `ubuntu-24.04-arm` 上跑（Z05）。
- 修改时间与哈希：Lake 的构建记录结合哈希与修改时间（手册：“composite hash and modification time”），缓存的哈希文件默认被信任，`--rehash` 让它重算（手册“--rehash”，已核对）；从镜像恢复的依赖修改时间与原来不同，记录用的离线重建一律加 `--rehash`，避免因时间戳而误判为最新或误判为过期。`--old` 只按修改时间判断、不重建下游（同处），krino 的作业永不使用。
- 可复现的分级（研究的推荐，实测后改）：

  | 产物类别 | 期望 | 不相同时的处理 |
  | --- | --- | --- |
  | 导出 NDJSON | 逐字节相同（S03 实测） | 登记发现；封存与摘要仍取 PF-C 交出的那份字节 |
  | 可执行文件与共享库 | 逐字节相同（待测） | 登记发现；运行结果仍按产物清单绑定 |
  | `.olean`、`.ilean`、`.ir` | 未知，实测后定 | 只作 PF-C 缓存，不影响检查结论（S14） |
  | 生成的 `.c` 与目标文件 | 未知，实测后定 | 同上 |

- 齐备判定也查工具：离线重建除了源，还要 W06 清单中的工具在本机可用；缺工具与缺源一样在构建之前报出。
- 冻结工程的 git 依赖用确定的方式生成（固定作者、提交时间与内容），使提交号可预先登记（W13）。
- 构建时间与存储：镜像只含冻结工程的依赖，体积小；Mathlib 不进镜像（W09）。
- 规模（研究推算）：主机 1 个任务、2–3 个 PR；设备随 0.4。

**验证方法**

- 双构建对比：两次干净构建、在线与离线各一次、两个主机之间各一次，比较产物摘要表。
- 齐备判定的负例；改写文件的负例。
- 不确定性的处理：发现不同的产物类别，先登记再决定是否从“期望逐字节相同”中拿掉（拿掉要写明理由）。

**版本落点**

0.1：主机配方部分（镜像、齐备判定、可复现的测量与分级）；0.4：设备部分（在 krepi 的 PF-C worker 上断网重建）。研究推导与代码目录一致。

**风险**

- Lean 的产物不逐字节确定；缓解：可复现的判据以导出与可执行文件为主，`.olean` 只作 PF-C 的缓存（S14），它的不确定不影响检查结论。
- 镜像的维护成本随依赖数增长；缓解：门只用冻结工程的小镜像。
- 主机与设备的产物天然不同（编译器、C 库与构件清单不同；githash 照第 21 题都等于上游提交），“主机构建与设备构建摘要相同”不是可复现的判据；可复现只在同一平台、同一锁之内比较（研究的判断）。跨平台只比较导出中除首行 `meta`（含 githash）之外的声明部分与运行输出；声明部分是否相同本身也是一项待测的事实（推断它相同，因为两边是同一源码与同一 Lean 提交加格式中立的补丁，第 21 题）。

### W08 网络与 TLS 错误

**功能描述**

本代码把取依赖时的 DNS、连接、TLS 与证书错误变成类型化的作业错误。Lake 自己不实现网络，它起 git 与 curl 两个子进程（krepi NW16 的理论基础，`koine@5e653aa1:docs/research/krepi-target/nw-network-tls-companion.md:948`；已核实）；Lake 对取数失败只给一句不分类的错误：`lean4@v4.36.0:src/lake/Lake/Load/Materialize.lean:76`–`:80`「failed to fetch the package revision」（已核对）。所以分类必须由 krino 做。网络只出现在解析与更新作业里（W01），构建阶段的联网企图归 W06 的 `NetworkDenied`。

错误类（研究的推荐）：域名解析失败、连接失败（拒绝或不可达）、超时、TLS 握手失败、证书无效（不受信任、过期、名字不符）、HTTP 状态（如 404、403）、协议错误（如 HTTP/2 流错误）、远端可达但没有该提交、要认证、策略拒绝联网。

分类的来源按可靠性排序：

1. krepi 的网络诊断（NW15 的可读诊断，`koine@5e653aa1:docs/research/krepi-target/nw-network-tls-companion.md:944`），若 krepi 给出结构化的错误，优先用它。
2. 工具的退出码：curl 的退出码有固定含义（如 6 解析失败、7 连接失败、28 超时、35 TLS 握手、60 证书无法验证、18 传输不完整；凭通行资料，未核对）。
3. git 的错误文本：在 `LC_ALL=C` 下按版本登记的模式匹配，作最后的手段。

规则：TLS 校验失败永不退化为不校验（krepi LG16 的负例二，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1012`）；krino 永不设置关闭证书校验的 git 配置或环境变量。错误文字给出主机名、阶段与原因，原始输出只作有界附件（J07）。

各类错误的来源、措辞与重试（研究的推荐；措辞的定稿在 I03）：

| 错误类 | 主要来源 | 给使用者的意思 | 重试 |
| --- | --- | --- | --- |
| 域名解析失败 | krepi 诊断；curl 退出码 6；git 文本 | 找不到这台主机，检查网络或镜像地址 | 不自动重试 |
| 连接失败 | krepi 诊断；curl 7 | 主机拒绝或不可达 | 有界重试 |
| 超时 | curl 28；作业计时 | 某一阶段超时 | 有界重试 |
| TLS 握手失败 | krepi 诊断；curl 35 | 无法建立安全连接 | 不自动重试 |
| 证书无效 | krepi 诊断；curl 60 | 证书不受信任、过期或名字不符；不提供跳过 | 不重试 |
| HTTP 状态 | curl 的 HTTP 码 | 服务端拒绝（403）或没有（404） | 不重试 |
| 协议错误 | curl 18 等 | 传输中断，可改用 HTTP/1.1 | 有界重试 |
| 缺提交 | git 取数成功但找不到 `rev` | 远端没有清单锁定的版本 | 不重试 |
| 要认证 | git 文本；HTTP 401 | 需要凭据；krino 不保存凭据 | 不重试 |
| 策略拒绝 | krepi 的策略服务 | 当前设置不允许联网 | 不重试 |

（curl 的退出码凭通行资料，未核对，实现时以所锁 curl 版本的文档为准。）重试的次数与间隔是作业设置，计入预算（J05）；重试耗尽后的终态是 `Failed`，原因取最后一次的错误类。

**示例**

```text
设备离线时发起更新作业 → DnsFailure { host: "example.org" }；作业 Failed，没有开始构建
镜像的证书过期 → CertInvalid { host, kind: Expired }；提示“证书过期”，不提供“忽略证书”的按钮
取 Mathlib 缓存时 curl 退出码 18（HTTP/2 流错误，Pi 5 上有人遇到，已核实）
  → Protocol { host, detail: "HTTP/2 stream error" }；重试至多 N 次（N 登记在作业设置）
负例：远端可达但没有该提交 → RevNotFound { url, rev }，与网络错误分开
```

**理论基础**

- **证书校验**：按证书链构造与名字比对判断服务端身份（RFC 5280 的路径校验与 RFC 6125 的名字比对；凭通行资料，未核对）；TLS 只说明通道的对端是谁，不说明内容可信，所以内容仍按锁定摘要核对（krepi NW16 的负例二，`nw-network-tls-companion.md:944`「走了 TLS 不等于内容可信」）。
- **错误是值**：把失败写成穷尽的和类型，界面（I03）与记录才能对每种情形给出确定的措辞，测试才能覆盖每一种。

**实际应用**

- **pip** 对证书问题给出可读的诊断（krepi NW16 的负例一）。
- **Lake** 的取数错误不分类（见上）。
- **Pi 5 上取 Mathlib 缓存**：有人遇到 HTTP/2 流错误，绕法是强制 HTTP/1.1（https://github.com/JeanFrancoisBrunet/Lean ，已核实）。
- **git 与 curl 的“跳过校验”开关**：git 的 `http.sslVerify` 配置与 `GIT_SSL_NO_VERIFY` 环境变量、curl 的 `-k` 选项都能关掉证书校验（凭通行资料，未核对）。它们是网上最常见的“修法”；krino 的环境模板与子进程策略（W06）显式清掉这类变量，脚本试图设置时作为策略拒绝。
- **VS Code 的 Lean 扩展**：依赖取数失败时把 Lake 的原始输出放进输出面板（凭通行资料，未核对）；krino 要给出分类后的一句话，原始输出只作附件。

**接口与结果**

```rust
pub enum NetError {
    Dns { host: String }, Connect { host: String, port: u16, kind: ConnectKind },
    Timeout { host: String, phase: NetPhase }, TlsHandshake { host: String },
    CertInvalid { host: String, kind: CertKind /* Untrusted | Expired | NameMismatch | Other */ },
    Http { host: String, status: u16 }, Protocol { host: String, detail: BoundedText },
    RevNotFound { url: String, rev: GitSha1 }, AuthRequired { host: String }, Denied { policy: PolicyRef },
}
pub struct ResolveFailure { dep: PackageName, url_used: String, tool: NetTool /* Git | Curl */, exit: i32, error: NetError, raw: BoundedText }
```

**前置条件**

- W01、W03、W07；J07；I03（措辞）。
- krepi NW14、NW15（0.7）与 NW16（0.8）；LG19 的 git；Q-107 不影响原生路径。

**工程要点**

- 测试对端：本地 git 服务与带测试 CA 的 HTTPS 端点，场景照 NW16 的验证方法（`nw-network-tls-companion.md:974`）。
- 信任库：git 与 curl 都要指向系统的信任库路径，不用自带的根证书（NW16 的主机检查）；krino 不另带信任库。
- 离线优先：解析作业先做 W07 的齐备判定，齐备就不联网；只有缺依赖或用户显式发起更新时才联网。这样大多数日常构建根本不会遇到本代码的错误。
- 代理与强制门户：首版只承诺直连，代理与门户写进已知限制（同 NW16 的工程要点）。
- git 的错误文本随版本与语言变化：只在 `LC_ALL=C` 下匹配，模式表按 git 版本登记，未匹配的归“未分类”并保留原文。
- 规模（研究推算）：0.4 1 个任务、2 个 PR。研究推导：分类表与测试对端可以在 0.1 的主机上先做，但不进 0.1 的门（代码目录的落点是 0.4，照录）。

**验证方法**

- 每种错误一个场景（无 DNS、连接被拒、超时、证书过期、名字不符、不受信任、404、缺提交、HTTP/2 流错误），各映射到唯一的变体；未分类的比例作为指标。
- 设备上在 krepi 的测试对端上跑同一组（联合测试属 krepi，krino 交场景与期望）。

**版本落点**

0.4：全部。研究推导见工程要点。

**风险**

- 分类依赖工具输出，脆弱；缓解：优先用 krepi 的结构化诊断，模式表随 W11 的锁复核。
- 代理、强制门户与只有 IPv6 的网络（NW16 写为已知限制）；缓解：照 NW16 写进已知限制。

### W09 Mathlib 与大型库

**功能描述**

本代码定 Mathlib 一类大型库在 krino 中的地位、测量与可用条件。负责人已定（krino 第 8 题，2026-12-08）：门不依赖整库 Mathlib，0.1 在 Pi 5 8 GB 实测，之后再议 CM5 16 GB；选项文字是“krino 各版的门只用不依赖 Mathlib 的冻结工程；0.1 在 Pi 5 8 GB 实测；请 kyto 把 CM5 16 GB 列为候选”。本代码把它写成四条政策与一份测量方案：

1. **门**：每版的门只用不依赖 Mathlib 的冻结工程（W13）。
2. **条件能力**：依赖 Mathlib 的工作在满足三个条件时提供：(i) 所依赖的部分在登记的内存预算之内（以实测为准）；(ii) Mathlib 的构建产物以准许的方式在本机可得（W10，与 krepi 的 Q-108 相连）；(iii) 目标定理的依赖闭包导出能在预算内由两个检查器检查完。不满足时明确拒绝并说明哪一条，不悄悄退化。
3. **整库导入不承诺**：至少在 8 GB 上不承诺 `import Mathlib`。
4. **复议 16 GB 的触发条件预先登记**（Z02）：0.1 的实测之后，若典型的部分导入样例在 PF-C 中的峰值超过登记的份额，或其闭包检查超出预算，就提请负责人复议，并经 Z13 告知 kyto。份额的取值是研究的推荐：证明编译器不拿整板标称内存（`krino 范围页 :141`–`:142`「the proof compiler never gets the board's whole nominal memory」），候选是可用内存的一半，由 Z02 在测量之前登记。

已知事实（标注照录）：

- Mathlib v4.36.0 有 8,712 个 `.lean` 文件、源码 95.5 MiB，依赖 8 个包（已核实）；构建产物约 5.4 GB（2025-07）或 5.94 GiB，缓存下载约 0.4 GiB（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1072`）。
- 在设备上从源码构建约 24–26 个处理器小时（同页 `:1021`）；研究按 M3 Ultra 的 9.4 个 CPU 小时外推 Pi 5 为 25–35 个 CPU 小时（推断）。
- 内存：社区维护者 2025-12-23 说“in October, I learned that 8 GB of RAM were not enough to reliably do import Mathlib”，同一贴接着说“The module system and other fixes have helped somewhat”——这是 2025 年 10 月的情况，不宜当作现状；只导入 `Mathlib.Data.Set.Basic` 的文件占 861 MiB；依赖部分 Mathlib 的小工程一例 2.6 GiB（已核实或沿用 koine）。Pi 4/5 上的实测没有找到（未知）。
- 检查的代价：Kernel Arena 的 mathlib 一项，官方内核 2234.4 s、9.90 GiB，con-ron 171.6 s、4.10 GiB（2026-11-22 与 11-30 的运行，runner 是 amd64 8 核 16 GB，只作量级参考）；mathlib 导出 5.89 GiB（同上；Arena 写 MB，实为二进制单位）。推论（推断）：在负责人已定的“两个都接受才算”之下，依赖闭包接近整库 Mathlib 的证明，在 8 GB 上连官方内核这一侧都放不下；部分导入的闭包小得多，要实测。
- 设备：手上的 CM5 是 8 GB、32 GB eMMC（`koine@5e653aa1:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:64`）；CM5 另有 16 GB 型号。

**示例**

```text
Pi 5 8 GB，工程 P 导入 Mathlib.Data.Set.Basic，Mathlib 产物已按准许的方式在本机
  展开：峰值在预算内 → 目标与诊断正常
  检查 P.thm：导出闭包 → con-ron 与官方内核都接受、都在预算内 → 记录写 Mathlib 标签与产物来源
负例一：import Mathlib（8 GB）→ 作业触及内存预算 → 终态 BudgetExceeded { memory }，
        提示“整库导入不受支持，可改为导入所需模块”；设备与界面不受影响
负例二：清单锁的 Mathlib 标签与本机产物的标签不同 → TagMismatch，不悄悄从源码构建整个库
        （krepi LG17 的负例一，koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1064）
负例三：有人给冻结工程 FP-01 加了 Mathlib 依赖 → 门的工程集检查失败（W13）
```

**理论基础**

- **文件页与匿名页**：`.olean` 按提示地址映射时是可共享、可回收的文件页，退回 `malloc` 时变成私有的匿名页（E09）。“几 GB”的读数大多是映射的文件页，真正的压力来自匿名页，所以测量必须分开记（研究的读法，`krino 范围页 :140`–`:141`「Memory budgets are set from measurements on real samples」）。
- **闭包与检查代价**：检查一个定理要重放它的整个依赖闭包（S02），代价大致随闭包大小增长（推断）；所以“只导入所需模块”同时降低展开与检查的代价。

**实际应用**

- **Mathlib 缓存**（`lake exe cache get`）：键由 `lakefile.lean`、`lean-toolchain`、`lake-manifest.json`、Lean 的 git 哈希与内容哈希算出，不含平台；`.ltar` 里有 `.olean`、`.ilean`、`.trace`、`.c`；有主仓库与 fork 两级信任，有自建端点的 `stage`、`unstage` 流程（已核实）。
- **Pi 5 16 GB 加 NVMe 的使用报告**：Lean 4.35.0 加 Mathlib 缓存可用，没有数字（已核实）。
- **Mathlib 的每日 CI**：用 `leanchecker --fresh` 检查 Mathlib 与 Batteries，并用 nanoda 检查整个 Mathlib 的导出（已核实）——说明整库检查是数据中心级的作业。
- **Lean 4 web editor**：在服务端提供带 Mathlib 的环境（凭通行资料，未核对），代价在服务器上；krino 的设备没有这个选项（远程计算至多是以后的选项，`krino 范围页 :126`–`:127`）。

**接口与结果**

```rust
pub struct LargeLibPolicy { gate_excludes: Vec<PackageName> /* ["mathlib"] */, conditional: Vec<ConditionalLib>, reconsider: Vec<Trigger> }
pub struct ConditionalLib { lib: PackageName, tag: String, acquisition: Acquisition, budget: MemBudgetRef, measured: Option<MeasureRef> }
pub enum Acquisition { LocalBuild, SignedPackage(PackageRef) /* W10 第 5 条，负责人已定（krino 第 23 题） */, LinuxPath /* 0.5 */ }
pub enum LargeLibRefusal { NotInstalled, TagMismatch { want: String, have: String }, OverBudget { phase: Phase, measure: MeasureRef }, AcquisitionNotAllowed }
```

测量方案（0.1，Pi 5 8 GB；方法、工具与采样照 Z01，本代码只列本域的项；在 Pi 本机上跑，不占共享主机的重任务槽）：

| 项 | 内容 | 记录 |
| --- | --- | --- |
| MW1 | 取 Mathlib 缓存（与 W11 所锁版本同名的标签），HTTP/1.1 与 HTTP/2 各一次 | 字节数、时间、失败率 |
| MW2 | 导入阶梯：`Mathlib.Order.Basic`、`Mathlib.Data.Set.Basic`、`Mathlib.Analysis.SpecialFunctions.Pow.Real`、`import Mathlib`；冷热各一次 | 导入时间、峰值 RSS、PSS、匿名页与文件页 |
| MW3 | 每一级各取一个定理，导出依赖闭包，用 con-ron 与 `leanchecker --from-export` 检查 | 导出大小、两检查器的时间与峰值 |
| MW4 | 语言服务器打开 1、2 个依赖 Mathlib 的文件，做一次编辑 | 各 worker 的 PSS、诊断延迟 |
| MW5 | 不用缓存构建一个子目标（如 `Mathlib.Order.Basic` 及其闭包），按 CPU 时间外推 | CPU 时间、峰值内存、温度 |
| MW6 | 在 4 KiB 页、39 位地址的内核上重复 MW2 的一级 | 匿名页是否显著增大（E09） |

主测用 16 KiB 页、47 位地址的 `kernel_2712`，对照用 `kernel8`（已核实）；记录温度与降频。

**前置条件**

- 负责人已定（krino 第 8 题）；Z01（测量方法）、Z02（阈值登记）、Z13（告知 kyto）；J06（内存预算来自实测）；W10、W11、W12；E09。
- krepi 的 Q-108（`koine@5e653aa1:plans/krepi-target-v0.8.md:83`「依赖 Mathlib 的工程是否进设备上的验收？」）、LG17、已安装包与签名（ST07、SL13，0.6）、文件后备页的回收（KM09）。krino 只交立场与测量，不替 krepi 写判据。

**工程要点**

- Mathlib 的标签必须与 W11 所锁的 Lean 版本同名；跟进补丁版时 Mathlib 的标签一起动。
- 测量的冷启动要清页缓存；Pi 5 要主动散热，记录降频，否则数字不可比。
- 设备上的条件能力（0.4）取决于三件外部的事：krepi 的 Q-108、缓存产物的生成方（W10）与已安装包机制；在它们到位之前，0.4 只交“拒绝并说明”的那一半。
- Linux 路径（0.5）：官方工具链与官方 Mathlib 缓存的 githash 与大数标志一致，可以直接用（W10），Mathlib 的整库工作宜经 Linux 路径（研究的建议），但仍受同一条“下载的预编译结果”规则约束，见 W10。第 21 题之后原生端口的 githash 与大数标志也与官方一致；原生路径上的分发形式仍照第 23 题（W10 第 5 条），官方缓存只作比对（W10 第 6 条）。
- 规模（研究推算）：0.1 政策 1 个 PR，测量随 Z01 的任务；0.4 1 个任务；0.5 1 个任务的一部分。

**验证方法**

- 测量可重复：每项三次，报中位数与极差；冷热分开。
- 阈值在测量之前登记（Z02），测量之后不改阈值、只改结论。
- 负例三条；条件能力的拒绝每种原因各一条。

**版本落点**

0.1：政策与测量部分；0.4：条件能力部分；0.5：Linux 路径部分。研究推导与代码目录一致。

**风险**

- Mathlib 两年内构建代价约翻倍（推断），8 GB 上的可用面会缩小；缓解：只承诺部分导入，按锁的版本重测。
- 第 8 题的两种读法（题面“门不依赖整库”与选项文字“不依赖 Mathlib”）会影响能否用一个部分导入的工程作门项；本文照选项文字写，即推荐默认“第 8 题的读法”，负责人已接受（krino 第 29 题，2026-12-08），写进立项 ADR 的默认表，以后可逐条否决。
- krepi 的 Q-108 给出与 krino 立场不同的答案；缓解：在 krepi 0.8 实例化之前经 Z14 交立场与 0.1 的测量。

### W10 预编译结果与构建缓存的规则

**功能描述**

本代码定“哪些预编译结果与缓存可以用、怎样标记、什么时候拒绝”。规则（前四条依范围页与负责人决定；第五条是负责人已定的收窄读法，krino 第 23 题，2026-12-08；第六条是第 21 题的后果）：

1. **下载的预编译结果不代替本机构建**：`krino 范围页 :68`「downloaded prebuilt results never replace it」；`:120`–`:122`「Precompiling on a host computer, downloading prebuilt results, syntax coloring alone, a checker without the front end and compiler, or computing on another computer and sending the answer back never replaces it.」。
2. **Lake 的下载入口一律关掉**：每个 krino 起的 Lake 进程设 `LAKE_NO_CACHE=true`。理由是 Lake 默认会尝试下载：`LAKE_NO_CACHE` 默认为假（`lean4@v4.36.0:src/lake/Lake/Config/Env.lean:176`），于是对作用域为 `leanprover` 或 `leanprover-community`、尚无构建目录的依赖会去取 Reservoir 的归档（还要 `getTryCache` 为真、`getElanToolchain` 非空），对设了 `preferReleaseBuild` 的依赖会去取 GitHub 发行归档（`src/lake/Lake/Build/Package.lean:87`–`:97`，已核对）。`lake cache get`、`lake unpack` 与 `lake exe cache get` 不提供（W01）。
3. **本机构建的缓存可以用，只在 PF-C 内**：本设备 PF-C 作业自己产出的 `.olean`、`.ilean`、`.ir`、`.c` 与目标文件是缓存，按 Lean 版本、githash、大数标志与输入摘要标记，只在 PF-C 中使用，不进 PF-K（负责人已定，krino 第 4 题；S14）。Lake 的实验性产物缓存（`LAKE_ARTIFACT_CACHE`，手册：“This is an experimental feature … disabled by default”，已核对）保持关闭，待评估（研究的推荐）。
4. **兼容性约束**：`.olean` 的头带 Lean 版本串、githash 与大数编码的标志位，标志位不符拒绝装载；发布构建打开 `CHECK_OLEAN_VERSION`，只接受同一提交产出的 `.olean`（已核实；`lean4@v4.36.0:src/library/module.cpp:490` 只查头、版本、标志与 githash）。负责人已定（krino 第 21 题，2026-12-08）端口只用格式中立的补丁、保留上游 githash 并开 GMP，所以端口能装官方发行与官方 Mathlib 缓存产出的 `.olean`，只在补丁不中立或关 GMP 时不能。能装不等于可以用：下载的官方缓存仍受第 1、2 条约束，原生路径上不作分发形式，用处是第 6 条的比对。Lake 的 `LEAN_GITHASH` 覆盖（`src/lake/Lake/Config/Env.lean:184`、`:225`–`:232`）只改 Lake 的构建记录，注释写它用来“replace the Lean version used by a library … without completely rebuilding it”，不改 `.olean` 装载时的检查（推断：装载检查在 C++ 的 `module.cpp`，与 Lake 无关）。
5. **大型库缓存的收窄读法（负责人已定，krino 第 23 题，2026-12-08）**：选项文字是“工程自己的文件在本机构建；大型库缓存由 krino 主机流水线按端口同一配置构建、krepi 按签名包分发，只用于 PF-C；PF-K 仍检查整个依赖闭包的导出”。来历：krepi LG17 的研究提出把“下载预编译结果不能代替本地编译”读作“对被验收的工程自己的文件、以及至少一个不依赖缓存的冻结工程成立”，大型库的预编译缓存作为依赖的分发形式可以用（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1086`）；这一读法“随 Q-108 由负责人确认后写进 Lean 条目”（同行），研究时未定，现已由第 23 题定下，经 Z14 首批告知 krepi。理由：负责人已定的第 4 题使这一读法在逻辑上站得住——PF-K 检查的是依赖闭包的导出，Mathlib 的声明随闭包一起被两个检查器重新检查，缓存只影响 PF-C 与导出，不进逻辑可信基；剩下的是产品规则（整条链在设备上）与代价（闭包的检查时间与内存）。
6. **与官方缓存逐一比对（第 21 题的后果）**：端口保留上游 githash、开 GMP、补丁中立，所以 krino 主机流水线按端口同一配置构建的大型库缓存与官方缓存（如 Mathlib 的 `lake exe cache get` 所取的那份）键相同。流水线逐文件比较两者的头字段与字节，作可复现性与补丁中立性的检查，比对结果写进缓存包的清单；差异逐条解释（不中立的补丁、上游的不确定性或配置差异）。比对只在主机流水线上做；官方缓存不进签名包，不在设备上用，第 23 题的分发形式不变。

**示例**

```text
工程依赖 Batteries（作用域 leanprover-community）→ Lake 默认会取 Reservoir 归档；
  krino 的环境 LAKE_NO_CACHE=true → 本机从源构建；记录“缓存来源：无”
负例一：依赖的配置写 preferReleaseBuild := true → 照样本机构建；结果附注
        “依赖声明了预编译发布，已按规则本机构建”
负例二：快照里带着别处构建的 .lake/build → 快照不带入构建目录（W01）；若仍出现外来 .olean：
        头字段与本机工具链相同时装载器不拒绝（第 21 题），krino 按缓存键拒绝复用
        → ConfigMismatch { field: producer }；头字段不同时装载器也拒绝
比对：主机流水线为锁 v4.36.0 构建的 Mathlib 缓存与官方缓存逐文件比较 → 头字段全同，字节差异 0 处
        （示意）→ 清单记“与官方缓存一致”；krepi 按签名包分发 krino 构建的那份
负例三：一份 Mathlib 缓存的大数标志与本机工具链不同 → ConfigMismatch { field: gmp }，拒绝
```

**理论基础**

- **缓存的正确性 = 键的完整性**：键要覆盖所有影响产物的输入（源、依赖、工具链提交、配置、环境）；键不全就会把旧产物当新产物用。Lake 的 trace 与 Mathlib 缓存的键都是这一思路。
- **缓存与可信基**：缓存若进检查一侧，它就成了可信基的一项（krepi LG17 的工程要点：“若为省时只重放工程自己的声明，取来的缓存就进了检查结论的逻辑可信基”，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1095`）。负责人已定 `.olean` 只作 PF-C 一侧的缓存，所以缓存只是代价问题，不是正确性问题。

**实际应用**

- **Lake 的 Reservoir 与 GitHub 发行归档**、实验性的本地与远端产物缓存（手册 Lake 章“Artifact Caches”，已核对；“Each toolchain has its own cache because intermediate build products are not compatible between toolchain versions”）。
- **Mathlib 缓存**：上游自己也只靠缓存分发 Mathlib 的构建产物（krepi LG17 引研究的跨域整理）。
- **krepi 自己的证明工具链**：新锁没有缓存时镜像构建超时（`lg-language-platforms.md:1076`），缓存的可得性是外部依赖。

**接口与结果**

```rust
pub struct CacheTag { lean_version: String, githash: [u8; 20], gmp: bool, toolchain_manifest: Sha256, input_digest: Sha256, producer: Producer }
pub enum Producer { ThisDeviceBuild { job: JobId }, SignedPackage(PackageRef) /* 第 5 条，第 23 题：krino 主机流水线构建、krepi 签名分发 */ }
pub enum OfficialCrossCheck { SameBytes, SameHeaderOnly { differing: Vec<PathBuf> }, Differs { field: TagField } } // 第 6 条，只在主机流水线上
pub enum CacheDecision { UseLocal(CacheTag), Rebuild(RebuildReason), Refuse(CacheRefusal) }
pub enum CacheRefusal { DownloadNotAllowed, ConfigMismatch { field: TagField }, UnsignedPackage, ForeignBuildDir }
```

检查记录（S10）加一项“缓存来源”：本次作业用到的每类缓存及其 `Producer`。

**前置条件**

- S14（`.olean` 只作 PF-C 的缓存）、E05（大数实现与标志位）、E01（补丁格式中立、githash 保留上游值）、W11（锁）、W09；J08。
- 负责人已定（krino 第 4、21、23 题）；krepi LG17、Q-108（`koine@5e653aa1:plans/krepi-target-v0.8.md:83`）。

**工程要点**

- 环境模板（域内共同约定）是这条规则的执行点；每次换锁，E19 的演练核对 Lake 有没有新的下载入口（例如 Mathlib 说将来由通用的 `lake cache` 取代 `lake exe cache`）。
- 负责人已定第 5 条（krino 第 23 题）：Mathlib 一类大型库的缓存由 krino 主机流水线按端口同一配置构建（每个锁一次，几十个处理器小时），krepi 按已安装包签名分发，只用于 PF-C；同一流水线把它与官方缓存逐一比对（第 6 条）。官方缓存在原生路径上不作分发形式，只在 Linux 路径上可直接用。这改变了 krepi LG17 的 LG-QB17“由 krepi 的发布流程在主机上生成”的前提（那时端口还不在 krino），经 Z14 首批告知 krepi。
- 主机 0.1：主机用官方发行包，W09 的测量可以用官方 Mathlib 缓存；这只是测量，记录写明“主机、官方缓存”，不作设备证据。
- 本机缓存的清理：缓存按锁分目录，换锁之后旧锁的缓存整体删除，不跨锁复用（Lake 手册同样写各工具链的缓存互不兼容）；可写卷空间紧张时缓存先删（它是可重建的）。
- 规模（研究推算）：0.1 1 个 PR（规则与环境模板）；0.4 1 个任务的一部分。

**验证方法**

- 断网构建：W13 的全部冻结工程在断网下构建成功，证明没有隐藏的下载；主机上用 `strace` 核对构建作业没有起 curl 或 leantar。
- 负例：`preferReleaseBuild`、外来构建目录、标志位不符、未签名的缓存包。
- 记录核对：每条检查记录的“缓存来源”与实际一致（金样）。

**版本落点**

0.1：规则部分；0.4：设备部分。研究推导与代码目录一致。

**风险**

- Lake 在以后的版本里加新的下载入口；缓解：换锁时逐版审计。
- 第 5 条已定（第 23 题）；剩下的风险是缓存包的体积与签名分发落在 krepi 的已安装包机制上（Q-081、ST07），每个锁要重建一次；缓解：Z14 交尺寸参考值，换锁按 W11 的节奏而不是每月。
- 比对发现字节差异而查不出原因（上游的不确定性或不中立的补丁）。缓解：差异写进清单，缓存包仍可分发（它只用于 PF-C，PF-K 检查整个闭包的导出），补丁的中立性问题转 E01。

### W11 Lean 版本政策

**功能描述**

本代码定 krino 用哪个 Lean、多久动一次、补丁版怎样跟进，以及与 krepi 的几条 Lean 版本线的关系。它是政策；补丁重定基与升级演练的工程在 E19，检查器组合的钉住在 S06。

上游的事实（标注照录，已采纳核验的更正）：

- **节奏**：大体每月一个稳定版，常在月中，常与最后一个候选版相同；稳定版发出后立即出下一版的 rc1（https://leanprover-community.github.io/contribute/tags_and_branches.html ，已核对）。2026 年 4 月没有新的次版本。2026-12-08 时最新稳定版是 v4.36.0（2026-11-16），最新候选版是 v4.37.0-rc2（2026-12-02）（已核对，GitHub API，2026-12-08）。
- **破坏性变更**：次版本的发行说明有 breaking 一段（v4.34.0、v4.35.0、v4.36.0），补丁版 v4.33.1 没有（“只对次版本成立”是从三个次版本与 v4.33.1 一例归纳的推断）。
- **补丁版**：多数出在当前这一线，但不只是：v4.28.1 于 2026-04-14 发布，在 v4.29.0（2026-03-27）之后（纠正了“补丁版只出在当前线”）。
- **LTS**：没有找到 LTS 或兼容承诺的声明，也没有找到否认（未知）。
- **可靠性修复**：v4.32.2（2026-07-28）修内核可靠性问题，发行说明写明即使用 comparator 也能利用（`koine@5e653aa1:plans/krepi.md:263`）。
- **与负责人第 4 题相关的下限**：v4.35.0 起随包附带 `leanexport`、`--from-export` 与外部检查器，v4.34.0 没有 LeanExport；导出格式在 v4.36.0 是 3.1.0，在 master 上是 3.2.0；lean4#16903（2026-11-30 合并）暂停随包附带 nanoda 与 lean4lean，con-leche、con-ron 与 `leanchecker-paranoid` 仍随包。

krepi 一侧有三件与 Lean 版本相关的事，它们与 krino 的关系不同：

| krepi 的事项 | 出处 | 与 krino 的关系 |
| --- | --- | --- |
| krepi 自己的证明工具链钉 v4.35.0（下限 ≥4.32.2） | `koine@5e653aa1:plans/krepi.md:263`；`krepi@77b1360:verification/lean-toolchain`（内容 `leanprover/lean4:v4.35.0`） | 无关：内核证明与 krino 分别验收（`krino 范围页 :28`–`:33`） |
| 应用一侧的 Lean 版本，负责人 ADR，在 krepi 0.2 队首、0.4 首样例开工之前要有结论 | `koine@5e653aa1:plans/krepi-target-v0.2.md:7`；`koine@5e653aa1:plans/krepi-target-v0.4.md:7`；两条版本线分写是研究的 LG-QB1（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:206`） | 端口在 krino（负责人已定，krino 第 3 题），首样例用的就是 krino 端口的版本：krino 的锁是这份 ADR 的输入 |
| 形式化系统与版本（含库集）的负责人 ADR，在 krepi 0.8 队首 | `koine@5e653aa1:plans/krepi-target-v0.8.md:7`、`:48` | krino 交需求与立场（Z14 的第二批） |

研究的例子“Lean 出了新的月度版本：钉住的版本不动，除非库缓存或 krino 需要”（`lg-language-platforms.md:1448`）是 LG24 刷新规则下的例子，不是已采纳的计划规则。

政策（研究的推荐）：

1. **锁的单位**：一个“Lean 锁”包括稳定版标签与提交、githash（端口保留上游值，负责人已定，krino 第 21 题）、端口补丁序列的摘要与构件清单摘要、导出格式版本、清单格式版本、随包检查器的组合与二进制摘要（S06）、同名的 Mathlib 标签（只在用到时，W09）。每个 krino 版本实例化时写定一个锁，记在交付计划与锁文件里。
2. **下限**：不低于 v4.35.0（负责人第 4 题要 `leanexport`、`--from-export` 与 con-ron），自然也不低于 v4.32.2。
3. **补丁版必须跟进**：所锁次版本的补丁版在登记的期限内跟进（候选：下一批之内或 14 天，取先到者）；修可靠性或安全问题的，立即跟进。补丁版改变 githash，旧记录按 S13 陈旧。
4. **按月跟进，不按月换锁**（负责人已定，krino 第 22 题，2026-12-08）：每个新稳定版出现时，E19 每月在主机上把补丁序列前移到新版并跑演练（含中立性检查，第 21 题），记跟进成本（第 3 题的选项文字“krino 要承担按月跟进补丁”）；补丁版必跟；这一步保持补丁可用，不移动锁。
5. **换锁的触发**：版本实例化；可靠性修复没有回到所锁的次版本；所锁版本随包的检查器组合不再可用；导出格式改变而所锁版本的导出无法被选定的检查器读取；krepi 的 ADR 要求；kalyx 的导出目标要求（Z12）；以及计划内的换锁：负责人已定（krino 第 22 题）每个检查点评估一次是否换锁，锁龄不超过 6 个月，换次版本经计划变更。
6. **与 krepi 的关系**：krino 的锁经 Z14 交给 krepi 0.2 的应用侧 Lean ADR 与 krepi 0.8 的形式化系统 ADR；两者都由负责人定，krino 不替 krepi 写结论。端口在 krino 之后，“应用一侧的版本”实际就是 krino 端口所在的版本（推断）；负责人已定（krino 第 22 题，2026-12-08）krepi 0.2 的应用一侧 Lean 以 krino 的锁为输入，经 Z14 首批交。
7. **1.0 冻结的是政策**：1.0 冻结政策的条文与记录里版本字段的格式，不冻结某个版本；每个 casξ 发布写明所用的 Lean 锁。
8. **工程不能自带版本**：工程的 `lean-toolchain` 必须等于锁的标签；不等时拒绝，不自动下载（设备上没有 elan，W15）；依赖若在清单中声明 `fixedToolchain`（清单 1.2.0 起的字段，`lean4@v4.36.0:src/lake/Lake/Load/Manifest.lean:54`，已核对）且与锁不同，同样拒绝。

**示例**

```text
krino 0.1 实例化：锁 v4.36.0（提交 611c117b，导出格式 3.1.0，清单 1.3.0，随包检查器组合登记）
出现 v4.36.1 → 期限内跟进；githash 改变 → 依赖旧锁的检查记录陈旧，排重检
出现 v4.37.0 → E19 演练：补丁前移、导出格式是否到 3.2.0、随包检查器是否变化，记成本；锁不动
某次内核可靠性修复只发在 v4.37.x → 触发换锁，经计划变更
负例一：工程的 lean-toolchain 写 leanprover/lean4:v4.30.0 → ToolchainMismatch { want: v4.30.0, have: v4.36.1 }
负例二：依赖 Foo 的清单声明 fixedToolchain 且要 v4.37.0 → DepFixedToolchain { dep: Foo }
```

**理论基础**

- **钉住与跟随的取舍**：钉住省跟进，但安全修复要自己回移，库与用户工程被一起锁住，跨度越大跳版越贵；跟随每月有成本，但每次都小（推断）。krino 的折中是“补丁版必跟、次版本在检查点评估换锁（锁龄不超过 6 个月）、每月演练保持补丁可移”，负责人已定（krino 第 22 题）。
- **版本是记录的一部分**：`.olean` 按提交锁死（W10），导出格式有显式版本（S01），检查器各自支持一定范围的导出格式；所以版本不只是构建输入，也是检查结论的条件（S10）。

**实际应用**

- **Mathlib** 为每个稳定版与候选版打同名标签，主干总在最新候选版上（已核实）。
- **FreeBSD 与 NetBSD 的树外移植**每个稳定版跟一次，FreeBSD 的 ports 当天跟到 4.36.0（已核实）：说明跟进本身不贵，贵在第一次（krepi LG01 的实际应用）。
- **krepi 的证明门**：钉一个版本，另有每周的工具链金丝雀作业只记录破坏、不阻断合并（`koine@5e653aa1:plans/krepi.md:268`），是“演练与换锁分开”的现成先例。
- **elan 与 `lean-toolchain` 文件**：按工程自动下载对应版本（已核实）；设备上不用它（W15）。

**接口与结果**

```rust
pub struct LeanLock {
    tag: String, commit: GitSha1, githash: [u8; 20] /* = commit，第 21 题 */, gmp: bool /* = true */,
    port_series: Sha256, port_manifest: Sha256,
    export_format: SemVer, manifest_schema: SemVer,
    checkers: Vec<CheckerPin>,        // S06：名字、版本、二进制摘要
    mathlib_tag: Option<String>,      // W09
    locked_at: Date, reason: LockReason,
}
pub enum LockReason { VersionInstantiation(KrinoVersion), PatchFollow { from: String }, Soundness { advisory: String },
                      CheckerBreak, ExportFormat, KrepiAdr(String), KalyxTarget, Planned }
pub enum ToolchainCheck { Ok, ProjectRequests { want: String, have: String }, DepFixedToolchain { dep: PackageName, want: String } }
```

**前置条件**

- E19（演练与成本账）、E01（锁文件所在的目录与补丁登记）、S06（检查器组合）、S13（陈旧）、W09、W12、Z14。
- 负责人已定（krino 第 3、4、5 题）；krepi LG01、LG24、LG-QB1（研究的推荐）；`koine@5e653aa1:plans/krepi.md:263`。

**工程要点**

- 锁文件放在端口目录（E01）下，CI 核对四者一致：锁文件、安装的工具链、检查器二进制摘要、语料中期望记录所写的版本。
- 跟进补丁版的期限与负责人授权：补丁版跟进是常规维护；换次版本走计划变更（研究的推荐）。
- 0.1 实例化时，v4.37.0 可能已发布（按节奏推断在 12 月中旬）；0.1 的锁取实例化当时的最新稳定版，且满足下限与检查器组合（S06）的要求。
- 规模（研究推算）：0.1 1 个 PR（政策）加锁文件；之后每版 1 个 PR，补丁跟进每次 1 个 PR。

**验证方法**

- CI 的一致性检查（上面四者）；工程 `lean-toolchain` 与锁不符的负例。
- 每次换锁：W13 的冻结工程与 Z03 的语料全部重跑，期望记录只允许版本字段变化，其余变化逐条解释（E19 的差异账）。

**版本落点**

0.1：政策部分；0.2、0.3、0.4、0.5：逐版锁定部分；1.0：冻结部分。研究推导：krepi 0.2 实例化之前要交给 krepi 的版本输入属 0.1 的政策部分（经 Z14 的首批）。“跟进”与“换锁”分开：每月由 E19 在主机上演练、补丁版必跟；每个检查点评估一次是否换锁，锁龄不超过 6 个月，换锁经计划变更，负责人已定（krino 第 22 题，2026-12-08）。

**风险**

- 漂移：0.1 到 0.4 之间以年计（推断），锁的版本与上游相距越来越远；缓解：每月演练，计划内换锁。
- 随包检查器的变动（如 lean4#16903）使所锁版本之后的版本缺少选定的检查器；缓解：S06 写退路，换锁前核对组合。
- krepi 的应用侧 ADR 与 krino 的锁不一致；缓解：Z14 在 krepi 0.2 实例化之前交锁与理由。

### W12 库集的选择

**功能描述**

本代码定核心库之外随设备分发哪些库，并写成 krino 对 krepi 0.8 形式化系统 ADR（“形式化系统与版本的 ADR”，`koine@5e653aa1:plans/krepi-target-v0.8.md:7`）的输入。范围页把库集列为未定（`krino 范围页 :24`–`:26`「Lean and Lake are a required compatibility target; the Lean version, the library set and any other proof system have not been chosen.」）；Lean 是必需目标，其他证明系统不在范围。

事实：发行包的核心库是 `Init`、`Std`、`Lean` 与 Lake 自己的库（`libInit.a`、`libStd.a`、`libLean.a`、`libLake.a` 等，已核实）。Mathlib 的 8 个依赖是 plausible、LeanSearchClient、importGraph、proofwidgets、aesop、Qq、batteries、Cli（已核实）。Mathlib、Batteries、Aesop、Qq（quote4）、Plausible 与 Lean 本身都是 Apache-2.0（已核对，GitHub API，2026-12-08）。

研究的推荐：

- **设备的系统一侧只带核心库**：`Init`、`Std`、`Lean` 与 Lake 的库随工具链安装（W15），是每个工程都能用的库。
- **其他库是工作区依赖**：Batteries、Aesop、Qq 等由工程按清单取得（W03、W07），不由系统分发；理由是更新面最小（锁每次移动只动工具链）、许可与版本由工程自己锁定、门不依赖它们。
- **Mathlib 是条件能力**（W09），分发方式待 W10 第 5 条与 krepi Q-108。
- **不随设备的**：ProofWidgets 的小组件要在 infoview 里跑 JavaScript，设备上不运行（kosmo 研究判断设备上不运行它们，除非以后另行决定嵌入 JavaScript 引擎，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:788`）；名字表明是检索服务客户端的 LeanSearchClient（行为未核对）不随设备。
- **kalyx 的导出**：负责人已定（krino 第 11 题）导出目标“尽量只用核心库”，与上面一致（Z12）。
- **库的版本进记录**：每条检查记录写每个库的名字、版本或标签、提交、来源（随工具链、工作区依赖、签名包）与许可（S10 的“库版本”）。

候选的库集（研究比较的三种，供 krepi 0.8 形式化系统 ADR 的需求附件）：

| 候选 | 系统分发 | 好处 | 代价 | 研究的判断 |
| --- | --- | --- | --- | --- |
| 甲：只有核心库 | `Init`、`Std`、`Lean`、Lake 的库 | 更新面最小，与 kalyx 导出目标、门的工程集一致；许可只有 Apache-2.0 | 常用的策略库要按工程取得，离线时要先有镜像 | 推荐 |
| 乙：核心库加 Batteries 与 Aesop 一类的常用库 | 另加若干个包 | 开箱可用的策略更多 | 每个包随锁移动；版本与工程自己锁的版本可能冲突（系统一份、工程一份） | 不推荐作为系统分发；可作工作区依赖 |
| 丙：核心库加 Mathlib 的签名包 | 另加 5–6 GiB 的产物 | 可以“做真正的数学” | 存储、内存与检查代价（W09）；W10 第 5 条待定 | 只作条件能力 |

乙的版本冲突值得单独说明：Lake 以工程的清单为准取依赖，系统若另带一份同名库，两份的版本可能不同，工程看见哪一份取决于搜索路径（推断）。所以“常用库”宜留在工作区依赖一侧，由清单唯一地锁定。

**示例**

```text
工程只用 Std.HashMap 与 Lean 的元编程 → 核心库，无需取依赖；记录“库：Init、Std、Lean（随工具链 v4.36.x）”
工程 require batteries → 按清单从镜像取得 → 记录“batteries @ <rev>（工作区依赖，Apache-2.0）”
负例一：工程用 ProofWidgets 的小组件 → 展开与检查照常；小组件不显示，给出一条信息“设备上不运行 Lean 小组件”
负例二：用户要建 Coq/Rocq 或 Isabelle 工程 → 不支持，范围之外
负例三：库的许可不在登记表里 → 构建照常，记录标“许可未登记”，发布检查失败（E01、krepi LG24）
```

**理论基础**

- **环境即前提**：检查结论相对于一个逻辑环境成立；库集越小，环境越容易说清，公理也越少（库可以声明自己的公理，由分析器逐条列出，S07）。
- **分发面与维护线**：每多分发一个库，就多一条随锁移动的维护线（krepi LG24 的风险：“维护线只增不减”）。

**实际应用**

- **Lean 发行包**只带核心库，其他一律经 Lake 取得（已核实）。
- **Mathlib** 的依赖链说明“数学库”实际是九个包的组合。
- **Isabelle 与 AFP、Coq Platform**：都把核心系统与扩展库分开分发（凭通行资料，未核对）。
- **Metamath** 的检查器极小、库与检查器完全分开（凭通行资料，未核对），说明“系统只带检查所需的最小部分”的产品形态。

**接口与结果**

```rust
pub enum LibOrigin { ToolchainCore, WorkspaceDep(LockedDep), SignedPackage(PackageRef) }
pub struct LibId { name: String, version: String, commit: Option<GitSha1>, license: SpdxId }
pub struct LibrarySet { lock: LeanLockRef, core: Vec<LibId>, packaged: Vec<(LibId, PackageRef)>, policy_rev: u32 }
pub struct LibSetRequest { proof_system: "Lean 4", version_policy: W11Ref, core_only_gate: bool, conditional: Vec<PackageName>, excluded: Vec<(PackageName, Reason)> }
```

`LibSetRequest` 是给 krepi 0.8 形式化系统 ADR 的需求附件的形状（经 Z14）。

**前置条件**

- W11、W09、W03、W10；S07、S10；Z12、Z14。
- 负责人已定（krino 第 8、11 题）；krepi LG01（0.8 的形式化系统决定）、Q-108；kalyx 0.4 的 P7（`koine@5e653aa1:plans/kalyx-target-scope.md:176`「P7 证书由独立检查器重验，并可导出给形式化工具」）。

**工程要点**

- 许可登记与 E01、krepi LG24 的许可清点共用一张表；Apache-2.0 的库在 krino 的放行范围内（研究的推断，以 krino 依赖政策为准，Z15）。
- 核心库的公理：核心库自身声明 `propext`、`Classical.choice`、`Quot.sound` 与 `sorryAx` 等公理（三条标准公理即来自核心库）；库集一旦扩大，分析器要能把“来自哪个库的公理”标出来，方便使用者判断（S07）。
- `Std` 的范围随版本变化：Lean 近年把一些原在外部库的内容移进核心库的 `Std`（凭通行资料，未核对具体内容），所以“只用核心库”能做的事随锁变化；支持范围声明（E17）按锁写。
- 主机部分（0.1）列出库集与许可表，并用 FP-01–FP-03 验证“只用核心库”与“工作区依赖”两种来源都进记录；设备部分（0.4）把核心库随工具链包安装（W15）。
- 给 krepi 0.8 的输入在 0.3 期间经 Z14 的第二批交（本代码没有 0.3 的部分，内容来自 0.1 的主机部分）。
- 规模（研究推算）：0.1 1 个 PR；0.4 1 个任务的一部分；1.0 1 个 PR。

**验证方法**

- 记录核对：W13 与 Z03 每条期望记录的“库版本”与锁、清单一致。
- 许可检查：发布前的检查对每个分发的库核对许可。
- 负例三条。

**版本落点**

0.1：主机部分；0.4：设备部分；1.0：冻结部分。研究推导与代码目录一致；对 krepi 0.8 ADR 的输入经 Z14 在 0.3 期间交。

**风险**

- 使用者期待开箱即有 Mathlib；缓解：支持范围声明写清 Mathlib 是条件能力（E17）。
- krepi 的形式化系统 ADR 选了更宽的库集，与 krino 的分发面不一致；缓解：在 ADR 起草时交需求附件并参与评审（Z14）。

### W13 冻结工程集

**功能描述**

本代码交付门所用的冻结 Lake 工程：覆盖范围页列出的六种形态，外加摘要核对，不依赖 Mathlib（负责人已定，krino 第 8 题），分主机与设备两版，各绑定 W11 的锁。

形态的对照（krepi 的条目列的是五类加摘要核对）：

| 形态 | `krino 范围页 :68` | krepi 0.8「Lean 与形式化工作台」（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`） | 本域代码 |
| --- | --- | --- | --- |
| 库导入（含本地依赖） | library imports | 未单列 | W02 |
| 外部 git 依赖 | external git dependencies | 外部 git 依赖 | W03 |
| 外部 C 库 | external C libraries | extern C 库 | W04 |
| 共享库目标 | shared-library targets | 共享库目标 | W05 |
| 动态插件 | dynamic plugins | 动态插件 | W05 |
| 调用子进程与 shell 工具的脚本 | Lake scripts that call subprocesses and shell tools | 调用子进程的 Lake 脚本 | W06 |
| 摘要核对 | dependency sources are checked against locked digests | 依赖的来源按锁定的摘要核对 | W03 |

工程（研究的推荐；名称是暂名）：

| 编号 | 内容 | 形态 | 配置 |
| --- | --- | --- | --- |
| FP-01 | `lean_lib` 加 `lean_exe`，只用核心库；含几条只用标准公理的定理 | 库导入 | TOML |
| FP-02 | 根包加一个本地路径依赖的库 | 库导入、本地依赖 | TOML |
| FP-03 | 一个外部 git 依赖（确定生成的夹具仓库，经镜像取得） | 外部 git 依赖、摘要核对 | TOML |
| FP-04 | `extern_lib` 加 `@[extern]` 函数 | 外部 C 库 | Lean |
| FP-05 | 共享库目标，由可执行文件在运行时装载 | 共享库目标 | Lean |
| FP-06 | `precompileModules` 的策略库，被下游证明使用 | 动态插件 | Lean |
| FP-07 | 调用 `git`、`tar` 与 `sh` 的脚本与自定义目标 | 脚本 | Lean |

负例变体（Lake 一层；证明一层的负例在 Z03）：

| 编号 | 变体 | 期望 | 所测代码 |
| --- | --- | --- | --- |
| FN-01 | FP-03 的清单 `rev` 改成另一提交 | `RevMismatch` | W03 |
| FN-02 | FP-03 的依赖目录里改一个文件 | `Dirty` | W03 |
| FN-03 | FP-03 删掉清单 | `NoManifest` | W01、W03 |
| FN-04 | FP-03 断网且镜像缺依赖 | `NotReady`，构建不开始 | W07 |
| FN-05 | 依赖声明 `preferReleaseBuild` | 本机构建并附注，无下载 | W10 |
| FN-06 | FP-07 的脚本在构建阶段访问网络 | `NetworkDenied` | W06 |
| FN-07 | FP-06 在无执行权的编译作业中 | `ExecRightMissing` | W05 |
| FN-08 | FP-01 的 `lean-toolchain` 与锁不符 | `ToolchainMismatch` | W11 |
| FN-09 | 给 FP-01 加 Mathlib 依赖 | 语料自检失败 | W09、W13 |

每个工程带：源与清单的摘要、所锁的 Lean 锁、期望的产物摘要（只对 W07 判定为确定的类别）、期望的运行输出、选定定理的期望检查记录（S10，时间与资源字段除外）。

krino 自己的门用它们；krepi 的联合测试是否取用它们由 krepi 定，krino 只把设备版作为输入交出（Z09，`krino 范围页 :45`–`:47`）。

**示例**

```text
门运行（主机版，0.1）：FP-01…FP-07 各构建一次；FP-03 断网重建，摘要表相同；
  FP-01 的 3 条定理检查，记录与金样一致（版本字段除外）；8 条负例各得到预期的错误变体
门运行（设备版，0.4）：同一组工程在 krepi 的 worker 上；FP-04 用 krepi 的 clang
负例：有人改了 FP-03 夹具仓库的一个提交 → 预先登记的提交号对不上 → 语料自检失败，门不开始
```

**理论基础**

- **金样测试**：冻结输入与期望输出，换锁或换平台时只看差异。
- **覆盖**：每种形态至少一个工程、至少一条负例；形态之间尽量不混，这样一种形态出问题时能定位（krepi LG16 的缓解办法：“冻结工程按形态分开，各自过门”，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1054`）。
- **夹具的确定性**：git 提交号取决于作者、时间与内容；固定这三者，夹具仓库的提交号就可以预先登记。

**实际应用**

- **krepi LG16** 的冻结工程（至少覆盖五种形态，`lg-language-platforms.md:1027`）。
- **Kernel Arena** 的测试语料（含 `bugs/` 一类的负例）是检查一层的冻结语料，W13 是工程一层的对应物。
- **Lean 仓库自己的 Lake 测试**（`tests/` 下有 Lake 的测试，研究所用的稀疏克隆没有取到，未核对内容）。

**接口与结果**

```rust
pub enum Form { LibraryImport, LocalDep, GitDep, ExternC, SharedLib, Plugin, Script, DigestCheck }
pub struct FrozenProject {
    id: &'static str, forms: Vec<Form>, edition: Edition /* Host | Device */,
    lock: LeanLockRef, sources: Sha256, manifest: Option<Sha256>,
    expect: Expectations,
}
pub struct Expectations { artifacts: BTreeMap<ArtifactPath, Sha256>, outputs: Vec<GoldenOutput>,
                          records: Vec<GoldenRecord>, negatives: Vec<NegativeCase> }
pub struct CorpusSelfCheck { forms_covered: BTreeSet<Form>, missing: Vec<Form>, fixtures_ok: bool }
```

**前置条件**

- W02–W08、W11；S10；Z03（证明一层的负例）、Z09（交给 krepi）。
- 负责人已定（krino 第 8 题）；krepi 0.8「Lean 与形式化工作台」的条目文字。

**工程要点**

- 位置：`corpus/lake/`（暂名，随 Z03 的语料目录）；夹具仓库由脚本生成，不把 `.git` 目录直接放进仓库。
- 设备版与主机版是同一组源，只是期望里平台相关的字段（产物摘要、可执行文件格式）分开。
- 换锁时重录金样（E19），重录的差异逐条解释。
- 夹具仓库的生成：脚本以固定的作者、提交者、时间与内容建库，`GIT_AUTHOR_DATE`、`GIT_COMMITTER_DATE` 一类变量固定（凭通行资料，未核对变量名之外的细节），生成后核对提交号与登记相符；镜像以 git bundle 存放，bundle 的 SHA-256 进镜像登记表（W07）。
- 时间与内存：每个工程的构建时间与峰值内存在 Pi 5 上各测一次（随 Z01），作为设备版的预算依据；只用核心库的工程预计在分钟级（推断，未测）。
- 主机版与 Z03 的关系：Z03 的证明负例（`sorry`、自定义公理、`native_decide`、证明侧换陈述等）可以放进 FP-01 的变体里，由 S 域判定；W13 只保证工程一层的覆盖。
- FP-04–FP-07 是 `lakefile.lean`：读模型本身是 PF-C 作业（W02），工程集的自检也要在 PF-C 中做。
- 规模（研究推算）：0.1 1 个任务、2–3 个 PR；0.4 1 个任务、1–2 个 PR。

**验证方法**

- 语料自检：每种形态覆盖、每个夹具的提交号与登记相符、每个工程不依赖 Mathlib（扫清单）。
- 门本身就是验证：主机版在 0.1 的门，设备版在 0.4 的门。
- 每条负例 FN-01–FN-09 的期望变体唯一，测试断言变体而不是断言错误文字，避免措辞调整打断门。
- 交叉核对：主机版的结果与 W14 的上游参照对照一次（只对能用上游命令判定的工程）。
- 证据等级：主机版是主机证据，设备版是设备证据；两者在标签说明中分开写（Z06）。

**版本落点**

0.1、0.4（主机版与设备版）。处置：W05、W06 不加 0.1 部分；主机版中共享库、插件与脚本三类只作参照工程，不进 0.1 的门，进门的是库导入、外部 git 依赖、外部 C 库与摘要核对。冻结工程按范围页 :68 的六种形态写（krepi 0.8 条目的五类加库导入），引用 krepi 时照对方原文写五类。

**风险**

- Lake 的变化使夹具失效；缓解：换锁时随 E19 修。
- 设备版的 FP-07 要 krepi 的 shell 与工具闭包（0.7、0.8），FP-04 要本机 C 工具链（0.8）；缓解：设备版按形态分开过门，缺平台能力的形态写作“krepi 到位才进门”。

### W14 lake check 与 lake comparator 的取用与替代

**功能描述**

本代码定 krino 怎样对待上游的检查沙箱（L6）：`lake check` 与 `lake comparator`。事实（v4.36.0，`lean4@v4.36.0:src/lake/Lake/CLI/Help.lean:416`–`:575` 与 `src/lake/Lake/CLI/Check.lean`，已核对）：

- `lake comparator` 判定“解答中每个点名的定理与挑战的陈述相同、只用许可清单内的公理、被内核接受”；`lake check` 构建默认目标、导出、经内核重放，遇非标准公理即报错。
- 工程被当作不可信输入：配置的展开、构建与导出都在 `bwrap` 沙箱里，`.olean` 永不装进 Lake 自己的地址空间；需要非特权用户命名空间或 setuid 的 bubblewrap。沙箱的参数：只读绑定 `/`、`/home` 等用 tmpfs、`--clearenv`、`--unshare-all`、`--die-with-parent`，只有依赖解析有网络（`Check.lean:167`–`:202`、`:272`–`:327`）。
- `--from-export`、`--challenge-from-export`、`--solution-from-export` 接受 `leanexport` 产出的 NDJSON，用途之一写着“Using export files built in virtual machines for extra isolation”；导出器固定为本工具链的 `leanexport`，不可配置。
- `--paranoid` 再用随包的其他检查器各查一遍，v4.36.0 的帮助列出 `leanchecker-paranoid`、`lean4lean`、`nanoda`、`con-leche`、`con-ron`（`Check.lean:572`–`:580`）；lean4#16903 之后 master 上随包的只有 con-leche、con-ron 与 `leanchecker-paranoid`。
- `--inadvisably-no-sandbox` 关掉沙箱，“can compromise the result fully”；环境变量 `COMPARATOR_BWRAP` 可指定沙箱程序。
- 退出码：0 接受，1 拒绝，2 起不来（缺 `bwrap`、缺清单或配置）。
- 定义空位类的挑战“can be gamed without additional oversight”，要另外的（可能是人工的）审核（已核实）。

krino 的取用（研究的推荐，选项比较见下）：**取部件，不整体调用。** 导出由 `leanexport` 在 PF-C 中做（S01、S02）；`leanchecker --from-export` 与 con-ron 在 PF-K 中各自运行（S04、S05）；比较陈述与核对公理的逻辑以上游 `Lake.Check.Compare` 与 `Lake.Check.Axioms`（两个文件共约 200 行 Lean）为参照，由 krino 的分析器与陈述对照实现（S07、S08）；沙箱由 krepi 的受限 worker 代替（J01）。主机上，上游的 `lake check` 与 `lake comparator` 作为差分测试的参照。

| 做法 | 设备上 | 主机上 | 研究的判断 |
| --- | --- | --- | --- |
| 甲：取部件，krepi 的 worker 代替沙箱 | 可行 | 可行 | 推荐；与三门的分权一一对应 |
| 乙：在 PF-K 中以两个 `--*-from-export` 加 `--inadvisably-no-sandbox` 运行 `lake comparator` | `lake` 本身是一个大的 Lean 程序，在 PF-K 中运行它扩大了检查一侧的可信基；两份都来自导出时它是否仍读工作区配置，没有核实（未知） | 可作参照 | 不推荐作为设备路径 |
| 丙：以 `COMPARATOR_BWRAP` 指向一个把 bwrap 参数翻译成 krepi worker 请求的垫片 | bwrap 的语义（命名空间、绑定挂载）是 Linux 的，翻译不完整就是虚假的隔离 | 不需要 | 不推荐 |

**示例**

```text
主机（aarch64 Linux，有 bwrap）：FP-01 的定理
  krino：导出 → con-ron 接受、官方内核接受、公理 ⊆ 三条标准公理 → 默认策略满足
  参照：lake check → 退出码 0 → 一致
差分发现：krino 判满足而 lake check 退出码 1 → 登记为发现，查是 krino 的分析器漏报还是上游误报
负例一：设备的终端里用户运行 lake check → 缺 bwrap，退出码 2（上游行为）；krino 的“检查证明”命令才是受支持的路径，终端里的输出不产生检查记录
负例二：用户在终端加 --inadvisably-no-sandbox → 上游照它的规则运行；结果不进文档、不产生记录
```

**理论基础**

- **构建与检查分开**：不可信的代码只在构建一侧运行，检查一侧只读导出、运行小的检查器；这是 de Bruijn 准则在系统层的落实（同 W05）。
- **沙箱也是可信基**：comparator 的说明把操作系统、硬件与沙箱机制列入可信基（“The Trusted Code Base of Landrun naturally includes the operating system and hardware it is running on, plus its sandboxing mechanism”，已核实）。krino 用 krepi 的隔离代替 bwrap，可信基声明（S12）相应写 krepi 的隔离机制。

**实际应用**

- **Lean 参考手册 Validating Proofs** 的阶梯：蓝勾、`#print axioms`、`lean4checker --fresh`、可信的挑战加 `lake comparator`，恶意场合用 `--paranoid`（已核实）。
- **AIMO 与 Kaggle 的评测**：comparator 为它们而写（已核实）。
- **krepi 的证明门**：`lake comparator` 是合并前的硬门（`koine@5e653aa1:plans/krepi.md:265`），并遇到过“bubblewrap 不能在 runner 或容器里运行”（`koine@5e653aa1:docs/decisions/0023-krepi-proof-gate.md:438`）。
- **SafeVerify**：重放、三条标准公理、不许 `partial` 与 `unsafe`（已核实）。

**接口与结果**

```rust
pub enum UpstreamOracle { LakeCheck { from_export: Option<SealedExportRef> }, LakeComparator { config: ComparatorConfig } }
pub struct OracleRun { lean: LeanLockRef, exit: u8 /* 0 | 1 | 2 */, output_tail: BoundedText }
pub struct DiffCase { project: ProjectRef, krino: AcceptanceVerdict, oracle: OracleRun, agree: bool, finding: Option<FindingRef> }
```

上游步骤到 krino 代码的对照：依赖解析 → W01 的解析作业；沙箱内构建 → PF-C 构建作业；`leanexport` → S01、S02；内核重放 → S05；外部检查器 → S04；陈述比较 → S08；公理核对 → S07；放行清单 → S09；沙箱 → J01 与 krepi 的受限 worker。

上游的判定与 krino 的状态怎样对应（研究的推荐，供差分测试判定“是否一致”）：

| 上游 | krino 的检查结论（S11） | krino 的验收结论（S09，默认策略） |
| --- | --- | --- |
| 退出码 0 | 两检查器接受 | 满足 |
| 退出码 1，原因是非标准公理 | con-ron 拒绝作答、官方内核接受 | 不满足（或“相对于所列假设成立”，S06、S11 定） |
| 退出码 1，原因是内核拒绝 | 拒绝 | 不满足 |
| 退出码 1，原因是陈述不符 | 检查接受，但陈述对照不通过 | 不满足 |
| 退出码 1，原因是构建失败 | 没有导出，作业失败 | — |
| 退出码 2 | 不适用（上游起不来） | — |

上游的 `permitted_axioms` 刻意不设默认值，“it is what the verdict means, so the challenge author states it”（`Help.lean:470`–`:472`，已核对）；krino 的默认策略相当于把它固定为三条标准公理（负责人已定，krino 第 4 题）。上游的 `definition_names`（定义空位）在 krino 里没有对应：学习活动中“由他人填写定义”的作业要另外审核（I11），不由本代码处理。

**前置条件**

- S01、S02、S04–S09；J01；E13（检查器的设备构建）。
- 负责人已定（krino 第 4 题）；krepi 的隔离 worker（LG15、SL04，0.8）。

**工程要点**

- 主机参照只在 aarch64 Linux 上跑（需要 bwrap）；托管 CI 上 bwrap 可能起不来（krepi 的先例），CI 上的参照改用 `--from-export` 配合一次性虚拟机，或只在本机跑（研究的推荐，Z05 定）。
- 上游 `Lake.Check` 的逻辑随版本变化，换锁时对照（E19）；差分语料用 W13 加 Z03 的负例加 Kernel Arena 的子集。
- 规模（研究推算）：0.1 1 个任务的一部分（差分测试）；0.4 1 个 PR（设备上的说明与终端提示）。

**验证方法**

- 差分测试：同一语料上 krino 的验收结论与上游参照的退出码对照；不一致逐条登记为发现，查明后才关闭。
- 负例：缺清单、缺 bwrap、非标准公理、陈述被换。

**版本落点**

0.1：主机部分（差分参照）；0.4：设备部分（取部件的设备路径与终端里上游命令的处置）。研究推导与代码目录一致。

**风险**

- 上游的语义与 krino 的验收策略不完全一致（例如上游不分“拒绝作答”），差分会有预期之内的不一致；缓解：预先登记已知差异的类别。
- 上游把更多逻辑并进 Lake（例如新的导出视图），部件的边界移动；缓解：换锁时复核。

### W15 工具链的分发与设备上的安装

**功能描述**

本代码定工具链在设备上装哪些部分、多大、放在哪里、怎样进系统映像、怎样更新，以及 Linux 路径上官方发行包与原生端口的分装。它给 krepi 的两题提供 krino 一侧的输入：大件内容放 A/B 槽内还是槽外（Q-081，`koine@5e653aa1:plans/krepi-target-v0.5.md:63`「大件内容（本机工具链、Lean 工具链、Mathlib 缓存、Linux 用户态）放在 A/B 槽内还是槽外，卷槽取多大？」，最晚在分区布局定稿之前问），以及 kamp、kyklo、krino 怎样进镜像（AP-QB19，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:799`）。

事实：官方 linux_aarch64 发行包压缩 609 MB、解包 3,126 MiB（约 3.05 GiB）；CM5 是 32 GB eMMC（`koine@5e653aa1:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:64`）。发行包的组成（已核实）与原生设备安装的取舍（研究的推荐；“需要”与否随实测修正）：

| 组成 | 大小 | 原生设备 |
| --- | --- | --- |
| `lean`、`lake`、`leanc`、`leanexport`、`leanchecker`、con-ron | `lean`、`lake` 很小（靠共享库）；con-ron 3.7 MiB | 需要（L1、L1″、L2、L3） |
| 核心库 `.olean`、`.olean.private`、`.olean.server` | 330.5、1,331.3、31.6 MiB | 需要；私有部分在不同导入级别下是否都要读，待测 |
| `.ir` | 373.1 MiB | 需要（编译器与 IR 解释器，推断） |
| `.ilean` | 85.5 MiB | 可选（语言服务器的引用查找） |
| `libleanshared.so` | 249.7 MiB（带调试信息） | 需要；去掉调试信息后的大小未测 |
| `libInit.a`、`libStd.a`、`libLean.a`、`libLake.a` | 27、31、332、24 MiB | 编译程序时需要（L2）；`libLean.a` 只在程序链接 `Lean` 时需要 |
| 自带 LLVM（`libLLVM`、`libclang-cpp`、`clang`、`ld.lld`） | 71.2、62.2、5.3 MiB 等 | 不需要：原生路径用 krepi 的本机工具链（E15、krepi LG18） |
| `lib/glibc/` 链接存根 | 2.8 MiB | 不需要（原生路径） |
| lean4lean、con-leche、nanoda、`leanchecker-paranoid` | 39.9、20.4、1.3、9.5 MiB | 默认不需要（S06 的组合是 con-ron 与官方内核） |
| CaDiCaL | 1.0 MiB | 随 E05 对 `bv_decide` 的决定 |
| `leantar` | 2.4 MiB | 只在 W09 的条件能力获准后需要 |
| `src/lean/` | 28.5 MiB | 可选 |

推断：原生设备安装约 2.4–2.9 GiB，主要是核心库的产物；精确值随 E02 的构建与 Z02 的预算测量给出。

krino 的立场（研究的推荐，交 krepi 定）：

- **装在 A/B 槽外，作为签名的已安装包**（krepi ST07、SL13）。理由：工具链按补丁版跟进（W11），放在槽内意味着每次补丁版都是一次系统更新、且槽内两份各占约 3 GiB（推断：32 GB eMMC 上两份工具链加两份系统映像会很紧）；放在槽外则可独立更新。代价是工具链与 krino 应用的版本耦合要由记录绑定来保证：每条记录写工具链摘要，不符即陈旧（S13）。
- **同时至多两个版本**：当前锁与上一个锁并存，直到依赖旧锁的记录重检完或用户放弃；之后删旧版。
- **只读与可写分开**：工具链在只读位置，用户工程的构建产物与 `.olean` 在可写卷（krepi ST11）；`.olean` 的映射要求文件系统支持按提示地址映射（E09）。
- **怎样进镜像**：krino 已定转公开（负责人已定，krino 第 6 题），krepi 的集成入口可以按 submodule 锁定 krino 某个版本标签所指的固定提交（AP-QB19 研究的推荐；submodule 锁的总是提交，标签只作可读名；krepi LG01 的负例二不再成立）。这一项的技术内容归本代码，Z09、Z14 只引用与转交。工具链的二进制由 krino 端口的配方构建（E02），krepi 的集成入口构建或取用签名的产物。
- **设备上不用 elan**：elan 按工程自动下载工具链，与 W10、W11 的规则相抵；版本切换由已安装包完成。
- **Linux 路径（0.5）**：官方发行包装在 Linux 兼容环境中，与原生端口分开前缀，`.olean` 不混用（E20），检查经文件交接进原生 PF-K（J13）。

**示例**

```text
设备更新：工具链包 v4.36.1 替换 v4.36.0 → 依赖旧 githash 的记录陈旧，排重检作业；
          旧包保留到重检完成或用户确认放弃，然后删除
负例一：包签名不符 → 安装被拒（krepi SL13）
负例二：eMMC 剩余空间不足以放新包与构建暂存 → InsufficientSpace { need, have }，不开始安装
负例三：Linux 路径的官方包与原生包装到同一前缀 → PathConflict，拒绝
```

**理论基础**

- **A/B 更新与包安装**：A/B 槽保证系统更新的原子性与回退，代价是每份内容存两份；独立的包有自己的版本与签名，可单独更新与回退（凭通行资料，未核对具体系统的实现）。
- **内容寻址的安装**：按摘要识别工具链，记录绑定摘要而不是路径，换包不会让旧记录误判为新。

**实际应用**

- **elan** 按版本把工具链放在各自的目录（已核实）——“多版本并存、按版本选用”的现成做法，krino 在设备上以已安装包代替它的下载。
- **官方发行包**把编译用的 LLVM 与 glibc 存根一起带上（`script/prepare-llvm-linux.sh`，已核实）；原生路径不需要这一部分。
- **krepi LG17** 的推荐：大件按已安装包签名，全机一份，与 Lean 版本锁定（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1087`）。

**接口与结果**

```rust
pub struct ToolchainPackage {
    lock: LeanLockRef, path: InstallPath /* NativePort | LinuxOfficial */,
    components: Vec<Component>, total: Bytes, signature: SignatureRef,
}
pub struct Component { name: String, bytes: Bytes, sha256: Sha256, required_for: Vec<Layer> /* L1、L1″、L2、L3 … */ }
pub enum InstallError { SignatureInvalid, InsufficientSpace { need: Bytes, have: Bytes }, LockMismatch, PathConflict }
pub struct StorageRequest { per_version: Bytes, max_versions: u8, slot_preference: SlotPreference, update_cadence: Cadence }
```

`StorageRequest` 是交给 krepi Q-081 的输入形状（经 Z14）。

**前置条件**

- E02（构建产物）、E15、E17、E20；W11（锁与补丁跟进）、S13（陈旧）、Z02（存储预算）、Z14。
- 负责人已定（krino 第 5、6 题）；krepi Q-081、ST07、SL13、ST11、AP-QB19。

**工程要点**

- 组件表按每个锁自动生成（构建 E02 之后统计大小与摘要），作为发布产物的一部分。
- 原生端口的工具链与官方发行包不同：githash 与大数标志相同（负责人已定，krino 第 21 题：保留上游 githash、开 GMP），但补丁序列、构件清单不同，可执行文件链接 krepi 的 C 库而不是 glibc；所以设备上的组件表只能由 krino 自己的构建产出，不能从官方包裁剪得到。官方包的统计只用来估算。
- 原地更新的风险：`.olean` 是按地址映射的文件（E09），正在运行的作业映射着旧文件时不能就地覆盖；新版本装到新目录，切换指针，旧目录在没有作业使用之后删除（研究的推荐）。
- 去掉调试信息、去掉不需要的检查器与 LLVM 之后的大小，0.1 就能在主机上从官方包估出来（只读统计，不运行），供 krepi 0.5 实例化时的 Q-081 用；本代码没有 0.1 的部分，这一输入经 Z02、Z14 交（见版本落点）。
- 规模（研究推算）：0.4 1 个任务、2 个 PR；0.5 1 个 PR。

**验证方法**

- 安装、升级、并存与删除的测试；签名、空间、前缀冲突三条负例。
- 大小报告与实测一致（每个锁一次）。
- 记录绑定测试：换包之后旧记录陈旧，重检后恢复。

**版本落点**

0.1：立场与尺寸部分；0.4：设备部分；0.5：Linux 路径部分（按研究推导：krepi 0.5 实例化时就要 Q-081 的输入，最晚在分区布局定稿之前，可能早于 krino 0.4；0.1 部分只交官方包的只读统计与槽内槽外的立场，经 Z14 首批）。

**风险**

- Q-081 的答案是“槽内”，每次补丁版跟进都变成系统更新；缓解：krino 在问题提出之前交立场与尺寸。
- 32 GB eMMC 放不下工具链、Linux 路径的官方包、Mathlib 与用户数据；缓解：Mathlib 只作条件能力，Linux 路径的官方包可选安装，尺寸写进支持范围声明。

## 域内依赖与建议顺序

依赖关系（箭头读作“是……的输入”）：

- W11 → W09、W10、W12、W13、W15：锁定的版本决定 Mathlib 的标签、缓存的兼容、库的版本、冻结工程的金样与安装包。
- W01 → W02–W08：作业映射是各种形态的落脚点。
- W02 → W03 → W07：先有工程模型，再核对依赖，再做镜像与离线重建；W08 只在 W03 的在线一面出现。
- W04、W05、W06 依赖 Y 域（编译与产物）、E 域（E14、E15、E16）与 J 域（执行权、预算）。
- W10 依赖 S14 与 E05；W09 依赖 W10、Z01、Z02。
- W13 汇总 W02–W08 的形态；W14 依赖 S 域的整条链，用 W13 加 Z03 作差分语料。
- W15 依赖 E02 的构建产物与 W11 的跟进节奏；它与 W09、W12 一起给 Z14 的请求。

建议顺序（与版本落点一致）：

1. 0.1 先做政策与规则：W11 的政策与首个锁（krepi 0.2 实例化之前要交给 krepi 的版本输入）、W10 的规则与环境模板、W12 的主机库集、W09 的政策与测量方案。
2. 0.1 的工程主线：W01 → W02 → W03 → W07 → W04；W13 的主机版随它们长出来；W14 的差分参照在 S 域的链通了之后接上。
3. 0.1 的实测：W09 的测量项随 Z01 在 Pi 5 8 GB 上做，结果进 Z02 与 Z14，并决定是否提请复议 16 GB。
4. 0.2、0.3：W11 的逐版锁定；W05 的设备插件部分随 E14 在 0.3。
5. 0.4：W01–W08 的设备部分、W06、W08、W09 的条件能力、W10、W12 的设备部分、W13 的设备版、W14 的设备路径、W15。
6. 0.5：W09 的 Linux 路径部分、W11 的锁定、W15 的 Linux 路径部分。
7. 1.0：W11 的政策与 W12 的库集冻结。

## 未纳入本域的内容

- `lake` 程序本身的移植（子进程、文件锁与时间戳、并行度入口）：E16。
- 补丁的重定基、升级演练与跟进成本账：E19；本域只写政策（W11）。
- 工具链的交叉构建配方与自举：E02；本域只写装哪些部分（W15）。
- 大数实现、mimalloc 与 OpenSSL 的配置：E05；本域只写对缓存的后果（W10）。
- 插件与共享库的装载机制：E14；本域只写准入（W05）。
- 导出、检查器、分析器、陈述对照、验收策略与记录：S 域；本域只写 Lake 工程怎样接上去（W01、W14）。
- Lake 依赖、插件与脚本的威胁模型：Z08；本域只写核对办法（W03）。
- 作业机制、预算与执行权：J 域；krepi 的 Job 服务、隔离 worker、执行权与已安装包机制：krepi。
- git、shell、构建工具与本机 C/C++ 工具链的移植：krepi LG18、LG19、RT20。
- 在设备上运行 Lean 与 Lake 的联合测试：krepi（`krino 范围页 :45`–`:47`）；krino 只交冻结工程与期望（W13、Z09）。
- elan：设备上不用（W15），主机上只作开发便利，不进 krino 的作业。
- 在 Reservoir 或 GitHub 上发布 krino 的包、上传构建归档：不做（W01、W10）。
- Lean 的用户小组件（ProofWidgets 的 JavaScript）在设备上运行：不做（W12；I 域的说明）。
- 其他证明系统：不在范围（`krino 范围页 :24`–`:26`；W12）。

## 参考文献

**共用**

- Lean FRO 与贡献者，Lean 4 源码，标签 `v4.36.0`（提交 `611c117b`，2026-11-16），https://github.com/leanprover/lean4/tree/v4.36.0 （已核对：该标签的稀疏克隆）。
- Lean FRO，Lean 参考手册 4.36.0，Lake 一章，https://lean-lang.org/doc/reference/4.36.0/Build-Tools-and-Distribution/Lake/ （已核对：研究时存下的纯文本）。
- krino@`cfb0019`：`docs/scope.md`。koine@`5e653aa1`：`plans/krepi-target-v0.8.md`、`docs/research/krepi-target/lg-language-platforms.md`、`docs/decisions/0020-krepi-threat-model-integrity.md`。

**W01 Lake 工程作为证明作业**

- `lean4@v4.36.0:src/lake/Lake/CLI/Help.lean`（命令集与 `lake check`、`lake comparator` 的说明）、`src/lake/Lake/CLI/Check.lean`（沙箱内的依赖解析与构建）、`src/lake/Lake/Build/Package.lean:87`–`:97`（自动下载预编译归档的条件）、`src/lake/Lake/Config/Env.lean:176`（`LAKE_NO_CACHE` 的默认值）（已核对）。
- leanprover-community，mathlib4 的 `.github/workflows/build_template.yml`（提交 `6ac5f8c0`，2026-12-08 读，已核对）。
- Lean 4 语言服务器打开文件时调用 `lake setup-file`（已核实）。

**W02 库导入与本地依赖**

- `lean4@v4.36.0:src/lake/Lake/Load/Manifest.lean`（清单格式 1.3.0 与 `copy` 字段）、`src/lake/Lake/CLI/Help.lean:89`–`:94`（模板）（已核对）。
- Lean 参考手册 4.36.0 Lake 章“Package configuration”“Targets”（TOML 与 Lean 两种配置）（已核对）。
- `lean4@v4.36.0:src/Lean/Environment.lean:2443`–`:2456`（模块系统的三级 `.olean`，已核实）。

**W03 外部 git 依赖与锁定摘要**

- `lean4@v4.36.0:src/lake/Lake/Load/Manifest.lean:40`–`:57`、`:195`–`:251`；`src/lake/Lake/Load/Materialize.lean:37`–`:107`（已核对）。
- Lean 参考手册 4.36.0 Lake 章“Manifest”（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1035`、`:1054`（锁定摘要的强度）。
- SHAttered（2017）与 SHA-1 选择前缀碰撞（2020）；git 的 SHA-1 碰撞检测（凭通行资料，未核对）。
- Cargo 的 `Cargo.lock`、Go 的 `go.sum`、Nix 的固定输出派生（凭通行资料，未核对）。

**W04 外部 C 库**

- Lean 参考手册 4.36.0 Lake 章“Targets”（外部库的定义）与“Environment Variables”（`LEAN_CC`、`LEAN_AR`）（已核对）。
- `lean4@v4.36.0:src/lake/Lake/DSL/Syntax.lean:351`–`:369`（`extern_lib`）（已核对）。
- `koine@5e653aa1:plans/krepi-target-v0.8.md:48`（冻结 Lake 工程含 extern C 库）。

**W05 共享库目标与动态插件**

- Lean 参考手册 4.36.0 Lake 章（`shared` 产物、`precompileModules`、`plugins`、`dynlibs`）（已核对）。
- `lean4@v4.36.0:src/lake/Lake/CLI/Help.lean:429`–`:430`（`.olean` 不进 Lake 的地址空间）（已核对）。
- `koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`（ADR-0020 决策 7）。
- Lean 参考手册 Validating Proofs（4.36.0，已核实）。

**W06 Lake 脚本与子进程**

- Lean 参考手册 4.36.0 Lake 章：Lake 依赖的外部程序（已核实）。
- `lean4@v4.36.0:src/lake/Lake/CLI/Check.lean:167`–`:202`（沙箱参数）（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1176`、`:1202`、`:1224`（LG19）。

**W07 离线重建与可复现**

- `lean4@v4.36.0:src/lake/Lake/Load/Materialize.lean:55`、`:89`–`:95`；`src/lake/Lake/Config/Env.lean:206`–`:209`（`LAKE_PKG_URL_MAP`）（已核对）。
- Lean 参考手册 4.36.0 Lake 章“Package overrides”（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1012`、`:1016`、`:1037`（LG16）；`koine@5e653aa1:docs/research/krepi-target/nw-network-tls-companion.md:967`（离线是一等路径）。
- Reproducible Builds 项目的定义（https://reproducible-builds.org/ ，凭通行资料，未核对原文）。

**W08 网络与 TLS 错误**

- `lean4@v4.36.0:src/lake/Lake/Load/Materialize.lean:76`–`:80`（不分类的取数错误）（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/nw-network-tls-companion.md:936`–`:984`（NW16）。
- JeanFrancoisBrunet，Lean on Raspberry Pi 5 的笔记，https://github.com/JeanFrancoisBrunet/Lean （页面无日期，已核实）。
- curl 退出码、RFC 5280、RFC 6125（凭通行资料，未核对）。

**W09 Mathlib 与大型库**

- 负责人已定（krino 第 8 题，2026-12-08），原话见 [ADR-0087](../../decisions/0087-krino-project.md)。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1021`、`:1056`–`:1111`（LG16、LG17）；`koine@5e653aa1:plans/krepi-target-v0.8.md:83`（Q-108）；`koine@5e653aa1:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:64`。
- Zulip 存档，“desktop processors for using lean and other proof assistants”，Michael Rothgang，2025-12-23，https://leanprover-community.github.io/archive/stream/113488-general/topic/desktop.20processors.20for.20using.20lean.20and.20other.20proof.20assistants.html （已核实原帖；说的是 2025 年 10 月的情况）。
- Lean Kernel Arena，https://arena.lean-lang.org/results.json （meta 2026-12-08 19:58:36 UTC，修订 `0dd08822`；运行日期 2026-11-22 与 11-30；已核实）。
- mathlib4 `Cache/README.md`（2026-12-08 的 master，已核实）；Raspberry Pi CM5 产品简报（修订 2026-11-02，已核实）。

**W10 预编译结果与构建缓存的规则**

- `lean4@v4.36.0:src/lake/Lake/Build/Package.lean:72`–`:97`、`src/lake/Lake/Config/Env.lean:176`–`:184`、`:225`–`:232`、`src/library/module.cpp:490`（已核对）。
- Lean 参考手册 4.36.0 Lake 章“Artifact Caches”“Environment Variables”（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1076`、`:1086`、`:1087`、`:1095`（LG17）。
- 大型库缓存的收窄读法：负责人已定（krino 第 23 题，2026-12-08）。

**W11 Lean 版本政策**

- GitHub releases API，leanprover/lean4（2026-12-08 读：v4.36.0 2026-11-16，v4.37.0-rc1 2026-11-18，v4.37.0-rc2 2026-12-02，已核对）。
- leanprover-community，“Tags and branches”，https://leanprover-community.github.io/contribute/tags_and_branches.html （2026-12-08 读，已核对）。
- Lean 发行说明 v4.32.2、v4.33.1、v4.34.0、v4.35.0、v4.36.0（研究时存下的副本，已核实）。
- lean4#16903（2026-11-30 合并）；`src/LeanExport/Basic.lean`（v4.36.0 为 3.1.0，master 为 3.2.0）。
- `koine@5e653aa1:plans/krepi.md:263`、`:268`；`krepi@77b1360:verification/lean-toolchain`；`koine@5e653aa1:plans/krepi-target-v0.2.md:7`；`koine@5e653aa1:plans/krepi-target-v0.4.md:7`；`koine@5e653aa1:plans/krepi-target-v0.8.md:7`；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:206`、`:1448`。

**W12 库集的选择**

- GitHub repos API：leanprover-community/mathlib4、batteries、aesop、quote4、plausible 与 leanprover/lean4 的许可均为 Apache-2.0（2026-12-08 读，已核对）。
- 官方发行包的核心库与 Mathlib 的依赖（`lake-manifest.json`），研究时读取（已核实）。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:788`；`koine@5e653aa1:plans/kalyx-target-scope.md:176`。
- Isabelle 与 AFP、Coq Platform、Metamath（凭通行资料，未核对）。

**W13 冻结工程集**

- `koine@5e653aa1:plans/krepi-target-v0.8.md:48`（五类加摘要核对）；`krino 范围页 :68`（六种形态）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1027`、`:1054`（LG16）。
- Lean Kernel Arena 的语料。

**W14 lake check 与 lake comparator 的取用与替代**

- `lean4@v4.36.0:src/lake/Lake/CLI/Help.lean:416`–`:575`、`src/lake/Lake/CLI/Check.lean`、`src/lake/Lake/Check/Compare.lean`、`src/lake/Lake/Check/Axioms.lean`（已核对）。
- leanprover/comparator README（已归档，已核实）；lean4#14885、lean4#14990、lean4#15005、lean4#15145、lean4#15156、lean4#15157（已核实）。
- `koine@5e653aa1:plans/krepi.md:265`；`koine@5e653aa1:docs/decisions/0023-krepi-proof-gate.md:438`。

**W15 工具链的分发与设备上的安装**

- 官方 linux_aarch64 发行包的组成、自带工具链与 elan（研究时读取发行包的文件清单，已核实）。
- `koine@5e653aa1:plans/krepi-target-v0.5.md:63`（Q-081）；`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:799`（AP-QB19）；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1087`。
- `koine@5e653aa1:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:64`。

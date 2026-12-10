---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [E01, E02, E03, E04, E05, E06, E07, E08, E09, E10, E11, E12, E13, E14, E15, E16, E17, E18, E19, E20, E21]
---

# krino 目标域 E：引擎端口

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 E 域的代码 E01–E21，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收；代码的名称与版本落点以目标全集为准，“版本落点”一项照录。负责人 2026-12-08 的决定写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；研究的推荐写作“研究的推荐”，由写明的任务、实例化或立项 ADR 决定。跨域的读法、记号与核对标注见共用约定 [`docs/research/krino-target-foundations.md`](../krino-target-foundations.md)。

出处的写法：koine 写作 `koine@5e653aa1:路径:行`；krino 范围页写作 `krino@cfb0019:docs/scope.md:行`，下文简写“krino 范围页 :行”；krepi 仓库写作 `krepi@77b1360:路径`。Lean 上游源码统一按标签 v4.36.0（提交 `611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9`，2026-11-16 发布）读，写作 `lean4@611c117b:路径:行`；本文所引的 Lean 源码行，凡标【已核实】的都是研究时在 v4.36.0 源码的本地稀疏副本中逐行读到的，标“转引调研报告”的是调研报告已核实、研究时未重读的。官方发行包的统计（文件清单、`.olean` 头、动态符号）是研究时对已下载的 v4.36.0 linux_aarch64 官方发行包的静态读取，没有运行任何 Lean 程序、Lake、cargo 或检查器。外部资料按代码分组列在文末参考文献，标“已核对”“检索摘要”“部分核对”“未核对”；研究原文（调研报告、规划草案与事实核验）在项目组工件目录中，不入库，本文引它们时只写结论与“研究的推荐”一类的限定，事实核验中判为部分正确或错误的更正一律采纳。结论标【已核实】【推断】【未知】。代码块中的 Rust 形状是研究草图，只说明接口的粒度，名称都是拟定。实现现状：krino@cfb0019 只有文档、logo、提交钩子与 `xtask/` 的 `cargo xtask check`（`rust-toolchain.toml` 钉 Rust 1.99.0），本域没有任何代码。

## 域概览

E 域是 Lean 引擎的移植：把上游 Lean 4 的运行库、编译器与前端、内核、语言服务器、`leanc`、`lake` 与随包的独立检查器做成能在 casξ 的操作系统 krepi 上原生运行的构件，并维护这套构件长期跟随上游。负责人已定（krino 第 3 题，2026-12-08）：Lean 引擎移植（含运行库与 Lake）放进 krino，对 krepi 计划中的 Q-065（`koine@5e653aa1:plans/krepi-target-scope.md:744`、`koine@5e653aa1:plans/krepi-target-v0.2.md:104`）提前作答；选项文字写明“krino 须先转公开、先有计划；krino 要承担按月跟进补丁”。负责人已定（krino 第 6 题）：立项时就转公开，所以公开的 krepi 可以用 submodule 锁定 krino 的提交（krepi 的 LG01 负例二）。

本域的读法是“引擎一侧到平台为止”。krino 范围页把分工写成：引擎移植的源码与组件测试归引擎的组件，krepi 交付平台适配层、引擎的平台适配、构建配方与联合测试（krino 范围页 :165–:170；`koine@5e653aa1:plans/krepi-target-scope.md:793`）。第 3 题把端口放进 krino 之后，研究的推荐是这样切：**krino 交付**上游基线、补丁序列、引擎自己的构建配方（产出对 krepi sysroot 编译链接好的静态库、可执行文件与核心库 `.olean`）、引擎的组件测试与支持范围声明；**krepi 交付**平台适配层（PAL）、sysroot 与 C 库、动态装载器、进程与映射语义、镜像配方（把 krino 的构件装进只读映像或包）与联合测试。krepi 计划中 LG14「原生 Lean 工具链的移植」的内容随之一分为二，这一条要写进立项 ADR，并经 Z 域的 Z14 请 krepi 以计划变更改写（见 E01、E18 与 [域内依赖与建议顺序](#域内依赖与建议顺序)）。

本域按调研报告的分层读：

| 层 | 内容 | krino 版本（第 5 题定六版；各层的分配是对第 5 题的展开，负责人已定，krino 第 19 题，2026-12-08） | 主要代码 |
| --- | --- | --- | --- |
| L0 | 主机上把 Lean 程序编成 C，交叉编译并静态链接运行库，在设备上运行 | 0.2（配 krepi 0.4 首样例） | E02–E08、E21 |
| L1 | 设备上的 `lean`：解析、展开、内核检查、写 `.olean` 与 `.ilean`、`#eval`、`lean --run` | 0.3（可先在 krepi 0.6） | E09–E11 |
| L1′ | 语言服务器：watchdog 与每个文件一个 worker | 0.3 | E12 |
| L1″ | 独立检查器：con-ron 与 `leanchecker --from-export` | 0.3（con-ron 组件测试在 0.2） | E13 |
| L2 | 设备本机编译：`leanc`、运行库静态库与头文件接 krepi 的 clang 与 lld | 0.4 | E15 |
| L3 | `lake` 可执行程序 | 0.4 | E16 |
| L4 | 插件、共享库目标与动态装载 | 0.3 | E14 |
| L5 | 外部依赖与缓存（git、curl、tar、`leantar`、网络与 TLS） | 0.4 | E04 的网络部分、E16；语义在 W 域 |
| L6 | 上游检查沙箱 `lake check`、`lake comparator` | 0.4（以 krepi worker 代替，W14） | 不在本域 |
| L7 | 原样运行官方 Linux 发行包 | 0.5（配 krepi 0.9） | E20 |

横切三项：E17 是分层能力矩阵与“支持到什么程度”的如实声明；E18 是交给 krepi 的平台需求包；E19 是按月跟进与升级演练；E01 与 E21 是端口仓库布局与组件测试。

与本域有关的其他已定事项：

- 负责人已定（krino 第 1 题）：0.1 写代码，做主机检查台。本域在 0.1 只交规则、需求与演练（E01 的目录与补丁规则、E09 的需求、E17 的定义、E18 的需求 v1、E19 的主机演练），不交设备构件。
- 负责人已定（krino 第 4 题）：封存官方 NDJSON 导出，con-ron 与官方内核（`leanchecker --from-export`）都接受才算。两个检查器的设备构建在本域 E13，它们读什么、怎样合成结论在 S 域。
- 负责人已定（krino 第 7 题）：N=2，不设证明角色。本域的验证全是构建、测试与测量，没有形式证明。
- 负责人已定（krino 第 8 题）：各版门不依赖整库 Mathlib；0.1 在 Pi 5 8 GB 实测，之后再议 CM5 16 GB。本域的组件测试只用核心库（Init、Std、Lean、Lake）与不依赖 Mathlib 的冻结样例。

## 域内共同约定

- **上游基线写全。** 每处写所钉的上游时写“标签加 40 位提交”，例如 v4.36.0 = `611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9`；只写版本号不够，因为标签可以移动、`.olean` 头记的是提交（`lean4@611c117b:src/library/module.cpp:127–130`【已核实】）。krino 每个版本锁哪个稳定版是 W 域 W11 的政策，本域只写跟进与演练（E19）。
- **补丁一律格式中立（负责人已定，krino 第 21 题，2026-12-08）。** 负责人选了“只用格式中立的补丁并开 GMP”，选项文字写“保留上游 githash，可复用官方缓存；补丁永远格式中立难以保证，GMP 多出许可与移植工作”（推荐项是“补丁后提交作 githash，发布构建开检查，设备用内建大数”，负责人没有选）。所以每个补丁都不得改变主机 stage1 产出的 `.olean` 的格式、头字段（魔数、格式版本、标志位、Lean 版本串、githash、基址的取法，`lean4@611c117b:src/library/module.cpp:107–142`【已核实】）与其中对象的编码；上游把 `USE_GMP` 与 `CHECK_OLEAN_VERSION` 明列为“generate incompatible .olean format”的选项（`lean4@611c117b:CMakeLists.txt:25–27`【已核实】），这两个开关都照官方发布构建取值（开 GMP、发布构建开检查，E02、E05）。第 21 题之前研究列的“格式相关”一类补丁（改大数编码、改 `.olean` 基址的取法）不再允许；做不到中立的补丁要走计划变更，不能只登记。补丁登记仍分类：**平台**（只改目标上运行的 C/C++ 代码：libuv、信号、自身路径、子进程，只进目标构建）、**构建**（CMake 与配方）、**前端**（会进主机 stage1 的改动：`src/Lean`、`src/lake` 等 Lean 源码与写 `.olean` 的 C++ 代码，每个都要过 E01 的中立性检查）。研究的推荐：改 `src/Init`、`src/Std` 的补丁一律走计划变更，因为使用者的库直接导入它们，官方缓存中内联的代码会与之不一致【推断】。混淆目标构建与主机构建仍是交叉构建最常见的错误来源【推断，依调研报告】。
- **githash 保持为上游值（负责人已定，krino 第 21 题，2026-12-08）。** Lean 的 `githash` 取自构建树 git 的 HEAD 提交：`get_git_head_revision` 只读 HEAD，不看工作树里未提交的改动（`lean4@611c117b:src/CMakeLists.txt:724–742`，`src/cmake/Modules/GetGitRevisionDescription.cmake:84` 起【已核实】），结果经 `src/githash.h.in` 的 `#define LEAN_GITHASH "@GIT_SHA1@"` 进入 `lean --githash`、`Lean.githash` 与每个 `.olean` 的头（`module.cpp:331`、`:352`【已核实】）。本域的做法（E01）：构建树是上游标签的 git 克隆，HEAD 停在标签提交，补丁序列以 `git apply` 打在工作树上、不提交，于是产物的 githash 等于上游提交（v4.36.0 为 `611c117b…`），与官方发行包相同；端口的身份不再靠 githash，而靠构件清单（上游提交、补丁序列摘要、配置档、sysroot 与 GMP 构建的摘要、每个文件的摘要，E02）。第 21 题之前研究写的“补丁逐个提交、产物的 githash 是补丁序列末端的提交、与官方可辨”作废。
- **主机证据与设备证据分开。** krino 范围页 :120–:127 写：主机预编译、下载的预构建结果、只有检查器没有前端，或者处理器架构相同，都不代替设备上的本地链；“A small checker that runs, or a matching CPU architecture, is no evidence of full Lean support.”（:124–:125）。本域每个代码的验证方法分“主机”“QEMU”“设备（Pi 5、CM5IO）”三处写，主机结果只作开发证据。
- **krino 不替 krepi 写判据。** 本域对 krepi 的东西只写需求与出处（E18），不写 krepi 的任务判据（TS-01）；krepi 的 PAL、sysroot、镜像配方与联合测试的验收在 krepi。
- **重任务经锁。** 在本机共享主机上构建 Lean、跑上游测试与测量，一律经 `heavy.sh`（项目组规则）；托管 CI 只用 `ubuntu-24.04-arm`（ADR-0029 决策 4，`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:40`）。研究没有跑任何构建，只写测量方案。
- **公开文字。** krino 立项即公开（第 6 题），补丁、配方与支持范围声明都是公开文字：不写私有仓库名、内部路径与计划编号（Z07）。补丁头写的上游议题号、Lean 的 PR 号可以写。
- **许可。** Lean 是 Apache-2.0，OpenSSL 3 是 Apache-2.0，libuv 是 MIT，GMP 是 LGPLv3 或 GPLv2 由接受者选（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1459` 转引的已核对结果）；krino 自身是 MIT（krino@cfb0019:LICENSE）。修改 Apache-2.0 文件要在被改的文件上写明改动（Apache License 2.0 第 4 条 (b)，凭已有知识，未核对条文）。补丁登记的“许可”一栏逐个写（E01）。负责人已定开 GMP（第 21 题），GMP 静态链入 `lean`、官方内核与 L0 程序；官方发行包同样静态链入 GMP（`libleanshared.so` 的未定义符号中没有 GMP 的符号，另附 `lib/libgmp.a`），并在 `LICENSES` 中写明“The GNU MP library is distributed under the GNU LGPL license v3”（v4.36.0 linux_aarch64 官方发行包 中的 v4.36.0 包，研究时读包清单与 `LICENSES` 第 1176 行【已核实】）；krino 照此取 LGPLv3，义务与处理见 E05。
- **验证等级。** krino 的验证分级在 Z04；本文暂照 krepi 与 kosmo 的读法写 A0（构建与测试证据）与 A1（边界说明即契约），本域没有 A2 以上的组件。

## 子功能

### E01 端口仓库布局、上游基线与补丁集

**功能描述**

E01 规定 Lean 端口在 krino 仓库中的位置与形状：

- 目录（暂名 `engine/`）里放什么：上游基线文件、补丁序列、补丁登记、构建配方（E02）、第三方许可清单与支持范围声明（E17）。上游源码本身不进仓库：stage0 一项就有 2,813 个文件、616.4 MiB（调研报告，已核实），只按提交取回并核对。
- 上游基线：标签、40 位提交、取回方式（git 克隆，不是源码包，因为构建要 `git rev-parse HEAD:stage0`，`lean4@611c117b:src/CMakeLists.txt:672–677`【已核实】，且 githash 要取 HEAD 上的上游提交，见共同约定）。
- 中立性规则（负责人已定，krino 第 21 题，2026-12-08）：每个补丁不得改变 `.olean` 的格式、头字段、githash 与标志位；做不到中立的补丁走计划变更；每次新增或改动补丁、每月演练（E19）都跑中立性检查（见“工程要点”）。
- 补丁序列：按可上游化方式写的、有序的补丁文件，每个补丁一件事、带头字段；补丁登记逐个写类别、层、上游状态与许可。
- krino 与 krepi 的构建配方怎样分界：krino 的配方从“上游提交、补丁序列、配置、krepi sysroot（带摘要）”产出一套带清单的引擎构件；krepi 的镜像配方只消费这套构件（经 submodule 锁 krino 的标签或提交），不改引擎源码。
- 许可核对：上游与每个随构建链入的第三方库（GMP、libuv、mimalloc、CaDiCaL、OpenSSL、libc++ 一族）各一行。

不做：PAL、sysroot、镜像配方与联合测试（krepi）；Lean 版本政策（W11）；补丁的跟进节奏（E19）。

**示例**

```text
engine/upstream.toml   tag = "v4.36.0", commit = "611c117bfaf7…e9", url = "https://github.com/leanprover/lean4"
engine/patches/series  0001-cmake-krepi-system-name.patch
                       0002-runtime-libuv-lazy-event-loop.patch
                       0003-runtime-io-fs-without-libuv.patch
                       0004-library-interp-linktime-symtab.patch
登记一行：0003 | 类别 平台 | 层 L0 | 作用于 src/runtime | 上游状态 待提交 | 许可 Apache-2.0（改动声明已加）
构建：cargo xtask engine apply（暂名）克隆 v4.36.0，HEAD 停在 611c117b，逐个 git apply 到工作树、不提交
      → githash = 611c117b（与官方发行包相同）；工作树相对 HEAD 的差异摘要 = 补丁序列摘要，写进构件清单
中立性：host-ref 档产出的核心库 .olean 与官方 linux_aarch64 包逐个比较头字段，影响集之外逐字节比较
```

负例一：有人直接改 `stage0/stdlib/` 下生成的 C 来绕开一个 bug，登记检查拒绝：stage0 是上游检入的生成物，只能随上游的 stage0 更新而变，补丁只能改源码。负例二：在补丁已逐个提交的分支上构建（HEAD 不是上游标签提交），或把上游源码放进没有自己 `.git` 的目录、让 CMake 向上找到 krino 仓库的 `.git`（`get_git_head_revision` 带 `ALLOW_LOOKING_ABOVE_CMAKE_SOURCE_DIR`，`src/CMakeLists.txt:726`【已核实】），产物的 githash 不等于上游提交，配方检查拒绝发布（见共同约定）。负例三：补丁头没有“上游状态”一栏，或补丁正文出现私有仓库名，CI 失败。负例四：一个改 `.olean` 基址取法的补丁（E09 在第 21 题之前列的路线 (b)），中立性检查发现头字段或字节与官方不同，CI 失败；这类补丁只能经计划变更再议（第 21 题）。

**理论基础**

- **补丁序列。** quilt 与 git 的“补丁序列加基线”模型：基线固定，序列有序，每个补丁对前一状态做最小的改动；跟进上游时把序列重定基到新标签（E19）。补丁越小、越接近上游代码风格，重定基越便宜，被上游合并的机会也越大（“upstream first”）。
- **补丁标注。** Debian 的 DEP-3 给补丁头定了 `Description`、`Origin`、`Forwarded`、`Applied-Upstream` 等字段；Yocto 要求每个补丁写 `Upstream-Status`（Pending、Submitted、Backport、Denied、Inappropriate 加理由）（均凭已有知识，未核对条文）。krino 的登记取二者的交集，外加“类别”（平台、构建或前端；第 21 题之后不再有“格式相关”一类）、“层”（L0–L7）与“中立性证据”。
- **格式身份与源码身份分开。** githash 只说明“格式与上游某个提交相同”，在开了 `CHECK_OLEAN_VERSION` 的构建中决定 `.olean` 能否被装载（`lean4@611c117b:src/library/module.cpp:490–495`【已核实】）；端口的源码身份是“基线提交加补丁序列”的摘要，记在构件清单里。负责人已定（krino 第 21 题）两者分开：官方 `.olean` 与端口产出的 `.olean` 可以互装，这正是“可复用官方缓存”；代价是装载器不再能区分两者，区分靠构件清单与记录（E02、S10、S14）。
- **格式中立。** 一个补丁对 `.olean` 中立，指在同一输入上，打补丁前后的主机 stage1 产出相同的 `.olean`：头字段相同，对象的布局与编码相同；只改目标运行库（例如 libuv 的处置、信号）的补丁天然中立，因为运行库的 C++ 代码不进 `.olean`；改 Lean 源码的补丁会改变被改模块自己的 `.olean` 内容，只能证明“影响集之外不变”【推断】。

**实际应用**

- **FreeBSD ports `math/lean4`**：4.36.0 版 `files/` 下 21 个文件，其中运行库的 5 处补丁（`io.cpp`、`object.cpp`、`process.cpp`、`stack_overflow.cpp`、`thread.h`）各有 `src/` 与 `stage0/src/` 两份，另有 CMake 与测试脚本的补丁（FreeBSD ports `math/lean4/`，研究时核对文件清单【已核实】）。读法：原生自举的移植要把运行库补丁打两遍，因为 stage0 也要在目标上运行。krino 走交叉构建（E02），stage0 在 aarch64 Linux 主机上运行，平台补丁只需打 `src/`；格式相关的补丁同样只打 `src/`，但要进主机 stage1【推断】。
- **NetBSD pkgsrc `math/lean4`**：到 4.35.0，8 个补丁；上游 PR lean4#14543“fix: build on NetBSD”（2026-07-24）与 issue lean4#14587 至今未合、未关（调研报告，已核实）。读法：上游不急于合平台补丁，端口要按“长期自带”来做预算。
- **上游自己的平台分支**：运行库按 `LEAN_WINDOWS`、`__APPLE__`、`LEAN_EMSCRIPTEN` 分支，其余一律按 Linux 写（调研报告，已核实）。krepi 分支的写法宜仿 Windows 与 Emscripten：加一个平台宏，而不是改 Linux 分支。
- **Haiku 的 CPython 补丁集、Termux 的 Python 12 个补丁**：跟进本身不贵，贵在第一次（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:189–191`）。

**接口与结果**

```rust
// 研究草图：补丁登记的一行
struct PatchEntry {
    seq: u16,                      // 序列号，等于 series 中的次序
    file: String,                  // "0003-runtime-io-fs-without-libuv.patch"
    class: PatchClass,             // Platform | Build | Frontend（第 21 题之后没有 Format 一类）
    layer: Layer,                  // L0..L7
    applies_to: Vec<SourceArea>,   // SrcRuntime | SrcLibrary | SrcLean | Lake | Cmake | Tests
    upstream: UpstreamStatus,      // Pending | Submitted { pr } | Accepted { commit } | Inappropriate { reason }
    license: License,              // 被改文件的许可；改动声明是否已加
    neutrality: Neutrality,        // HeaderEq | BytesEqOutside { affected: Vec<LeanModule> } | Pending
}
struct UpstreamBaseline { tag: String, commit: [u8; 20], fetched_tree: [u8; 20] }
```

结果：`engine/` 目录与登记；登记检查（序列与登记一致、头字段齐全、能在基线上干净应用、无私有名）；许可清单。错误：`PatchDoesNotApply { seq, hunk }`、`RegistryMismatch`、`MissingUpstreamStatus`、`GithashNotUpstream`（HEAD 或生成的 `githash.h` 不等于上游提交）、`WorkTreeNotSeries`（工作树相对 HEAD 的差异不等于补丁序列）、`NotFormatNeutral { module, field }`。

**前置条件**

- 负责人已定（krino 第 3、6 题）：端口在 krino，立项即公开。
- krepi 一侧要改的文字：Q-065 的两个上限同时有效，“最晚在第一批上游补丁入库之前”（`koine@5e653aa1:plans/krepi-target-v0.2.md:104`）与“首样例在 0.4，归属要在首样例开工之前定”（`koine@5e653aa1:plans/krepi-target-scope.md:744`），先到者约束（事实核验）。第 3 题已答，krepi 的计划文字要由 krepi 的计划变更改写（Z14）。
- ADR-0007 决策 6：“CAS、UI 和语言引擎的实现及组件测试留在对应仓库”（`koine@5e653aa1:docs/decisions/0007-userspace-standard-libraries.md:35`）。LG 域推荐的第二种做法（公开的移植与配方仓库）原文写“Python 组件与 Lean 端口的仓库日后立项时，引擎本身的移植源码按 ADR-0007 决策 6 移过去，平台适配与配方留在移植与配方仓库”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:205`），与第 3 题的结果相容。
- krepi 的 LG01（引擎与版本、组件归属，0.2 与 0.8）、LG24（上游跟进、许可核对与支持范围声明，每版例行）。
- krino 范围页 :165–:170 的开放问题要改写为“端口在 krino；krepi 交付 PAL、平台适配、镜像配方与联合测试”（Z16）。

**工程要点**

- **目录（暂名）**：`engine/upstream.toml`、`engine/patches/series` 与 `*.patch`、`engine/patches/registry.toml`、`engine/recipes/`（E02）、`engine/licenses/`、`engine/support.md`（E17 的声明）。xtask 子命令（暂名）`cargo xtask engine fetch | apply | check-patches | build | test | rebase`；`build` 与 `test` 是重任务。
- **githash 的做法（第 21 题）。** `engine fetch` 以 git 克隆上游标签，核对 HEAD 等于 `upstream.toml` 的 40 位提交；`engine apply` 用 `git apply` 把补丁序列打在工作树上，不提交，HEAD 不动。配置之后核对 CMake 生成的 `githash.h` 等于上游提交、`lake-githash`（`git rev-parse HEAD:stage0`，`src/CMakeLists.txt:669–721`【已核实】）等于上游的 stage0 树哈希；构建之后核对 `lean --githash` 与任一 `.olean` 头的 githash 字段等于上游提交。不走 `-DGIT_SHA1=…` 覆盖的路：`src/CMakeLists.txt` 中的 `set(GIT_SHA1 …)` 会盖过缓存变量（推断，依 CMake 的变量作用域）；若“工作树不提交”证明脆弱，备选是一个只改 CMake、让 githash 取自 `upstream.toml` 的构建补丁，它本身中立但要随上游维护（研究的推荐，作备选）。补丁不得碰 `stage0/`，所以 Lake 的 trace 键也等于上游。
- **`CHECK_OLEAN_VERSION` 的政策（第 21 题）。** 照官方发布构建（`.github/workflows/build-template.yml:122–127`【已核实】）：凡发布的配置档（`host-ref`、`krepi-l*`）都开 `CHECK_OLEAN_VERSION=ON`，装载时只接受 githash 等于上游提交的 `.olean`，即同一锁上官方发行与 krino 端口的产物，拒绝别的版本与开发构建的产物；开发期的临时构建可以关，但其产物不发布、不进缓存。版本串照官方：不设 `LEAN_SPECIAL_VERSION_DESC`，`LEAN_VERSION_IS_RELEASE` 取标签上的 1（`src/CMakeLists.txt:13–21`【已核实】），使头中的版本串与官方相同（官方稳定版不设特殊描述是推断）。
- **中立性检查（新增或改动补丁、每月演练时都跑）。** (1) 头字段：`host-ref` 档产出的每个核心库 `.olean` 的固定头（88 字节：魔数、格式版本、标志位、版本串、githash、基址）与官方 linux_aarch64 发行包中同名文件逐字段相等；(2) 逐字节：补丁登记写明它改动的 Lean 模块，连同反向依赖记为影响集，影响集之外的 `.olean` 与 `.ilean` 与官方逐字节相同；只改运行库的补丁影响集为空，全部模块都要相同；(3) 差异出现时先查是否来自上游自己的不确定性（`.olean` 是否逐字节确定【未知】，E02），排除后判为不中立，补丁不进序列，要保留就走计划变更。研究的推荐：检查作为 `engine check-patches` 的一部分，在周期作业中跑（Z05），结果记进跟进账（E19）。
- **构建分支在仓库外。** 上游克隆与应用了补丁的构建分支放在 krino 仓库之外的工作目录（本机放 Repository 盘的 artifacts 或 worktree，不放 `/tmp`；CI 放运行器的工作目录），只有补丁与登记进仓库。
- **补丁规模的预算。** 参照 FreeBSD 的 21 个文件与 NetBSD 的 8 个补丁，研究的推荐把 L0–L4 的平台补丁总数控制在约 20 个、每个补丁一件事；超出时先考虑能否改由 krepi 的 C 库提供接口（例如 `pthread_getattr_np`、`clearenv`），而不是改 Lean。
- **分界写进配方。** krino 的配方输入写死“krepi sysroot 的摘要”，krepi 的镜像配方输入写死“krino 构件清单的摘要”；两边都不读对方的工作树。
- **陷阱**：stage0 的生成 C 不能补；`src/runtime` 的改动不会自动进 `stage0/src/runtime`（交叉构建时也不需要）；上游每次“update stage0”都可能让补丁的上下文失配（E19）。
- **规模（研究推算）**：0.1 一个小任务（目录、登记格式、检查），此后每版随各层补丁增长。

**验证方法**

- 主机：`check-patches` 在基线提交上逐个干净应用；登记与序列一一对应；每个补丁头字段齐全；全文检索私有仓库名为 0 命中（Z07 的检索模式）；HEAD 等于上游提交，工作树相对 HEAD 的差异摘要与登记一致；`lean --githash` 与 `.olean` 头的 githash 等于上游提交；中立性检查（头字段与影响集外的逐字节比较）通过。
- 负例：故意放一个改 `stage0/stdlib` 的补丁、一个缺“上游状态”的补丁、一个 HEAD 不在上游提交上的构建、一个改 `.olean` 基址取法的补丁，四者都被拒。
- 许可：清单覆盖构件清单中的每个第三方静态库。等级：A0。

**版本落点**

照代码目录：0.1：目录与补丁规则部分；0.2：运行库补丁部分；0.3：前端与插件补丁部分；0.4：编译链与 Lake 补丁部分。krino 尚未实例化，不写任务编号。研究推导的差别：krepi 0.4 的 Q-066 写“宜在去掉 OpenSSL 的试构建之后问，试构建仍在 0.2 做”（`koine@5e653aa1:plans/krepi-target-v0.4.md:67`）；端口在 krino 时这次试构建的补丁也落在 krino，可能早于 krino 0.2。0.1 的“目录与补丁规则”部分正好给它一个去处；立项 ADR 写明 krepi 0.2 的试构建若先落下 Lean 补丁，按本节的格式与中立性规则迁入（重审提案 B 项）。

**风险**

- 补丁随上游漂移，每月重定基（E19）；上游不合平台补丁（NetBSD 先例）。缓解：补丁小、一件事一个；只在“上游状态”为 Submitted 之后才算可上游化。
- 公开补丁误写私有信息。缓解：检索门。
- 补丁做不到中立（选项文字已写明“补丁永远格式中立难以保证”）。缓解：补丁只改运行库与构建文件为先；中立性检查每次跑；做不到的走计划变更（第 21 题）。
- 装载器不再区分官方与端口的 `.olean`，外来的 `.olean` 可能被当作本机产物复用。缓解：缓存键与记录写构件清单摘要（S14、S10），外来 `.olean` 只作 PF-C 的不可信输入，PF-K 不装 `.olean`。
- krepi 的计划文字没有随第 3 题改写，两边各做一份配方。缓解：Z14 的首批请求在 krepi 0.2 实例化之前交。

### E02 主机交叉构建配方与自举阶段

**功能描述**

E02 是 krino 的引擎构建配方：在 aarch64 Linux 主机上从上游提交加补丁序列构建 stage0 与 stage1，按目标的配置（大数、映射、多线程、mimalloc、githash 校验）产出核心库的 `.olean`、`.ilean`、`.ir` 与生成的 C，最后一步用 clang 对 krepi 的 sysroot 编译运行库与生成的 C 并链接。配方写明输入（上游提交、补丁序列、配置档、krepi sysroot 与其摘要、LLVM 版本、主机映像摘要）、输出（构件清单与各文件摘要）与可复现的要求。分三部分交付：0.2 交运行库与核心库的静态库（L0 首样例要的那部分）；0.3 交设备上的 `lean` 与两个检查器；0.4 交 `leanc` 与 `lake`。

主机交叉编译只在开发期与 krepi 0.4 首样例中使用，不作 CAP-21 的证据（krino 范围页 :120–:127；Y 域 Y10）；它产出的“设备上的工具链”另在设备上验收。

**示例**

```text
输入：upstream = v4.36.0@611c117b；patches = series@<krino 提交>；profile = krepi-l0
      （USE_GMP=ON、USE_MIMALLOC=OFF、MMAP=ON、MULTI_THREAD=ON、CHECK_OLEAN_VERSION=ON；HEAD = 上游提交）
      sysroot = krepi-sysroot-<版本>.tar（sha256 …）；gmp = 6.3.0 的 krepi 目标静态库（E05，sha256 …）
      clang = 主机 LLVM <版本>
步骤：stage0（检入的 C，主机编译器，主机配置）→ stage1 的 lean（主机，profile 的格式相关配置）
      → 核心库 .olean 与 .c → clang --target=aarch64-<krepi> --sysroot=<sysroot> 编译 .c 与 src/runtime/*.cpp
      → llvm-ar 打包 libleanrt.a、libInit.a、libStd.a → 构件清单（每个文件的 sha256）
```

负例一：stage1 用 `USE_GMP=ON`、目标运行库为了省事用 `USE_GMP=OFF`（第 21 题之后两侧都必须开），设备上 L1 装载核心库时报“incompatible header”（`lean4@611c117b:src/library/module.cpp:490–495`【已核实】）；配方检查在构建前就拒绝这种组合。负例二：sysroot 的摘要与清单不符，配方停止。负例三：两次干净构建的 `libleanrt.a` 摘要不同，又找不到差异来源，构建不发布。

**理论基础**

- **自举。** `stage0/src` 是检入的 C 运行库副本，`stage0/stdlib` 是整个标准库与编译器预先生成的 C；先编出 stage0 的 `lean`，用它把当前 Lean 源码编成 stage1 的 `.olean` 与 C，再与当前 C++ 源码链成 stage1 的 `lean`；stage2、stage3 用于验证不动点，发布用 stage2（调研报告，转引 `doc/dev/bootstrap.md` 与 `.github/workflows/ci.yml:444–447`）。格式变化时 stage1 不能读自己的库，要到 stage2。
- **交叉的切点。** stage0 与 stage1 的 `lean` 必须在构建主机上运行，因为它们要把 Lean 源码编成 `.olean` 与 C；只有“编译生成的 C 与 C++ 运行库并链接”一步换成目标编译器。主机与目标都是 aarch64、小端、64 位时，字长、字节序与对齐一致，`.olean` 的内存布局可直接在目标上使用（调研报告，推断）。
- **格式相关配置要一致。** `.olean` 头的标志位 bit 0 记录大数编码（`lean4@611c117b:src/library/module.cpp:114–120`【已核实】），装载时标志位必须相等；所以主机 stage1 的大数配置必须等于目标运行库的配置；负责人已定（krino 第 21 题）两侧都开 GMP，与官方发布构建一致。mimalloc 开关进 `lean.h` 的内联分配路径（`lean.h` 中唯一来自 `config.h`、影响分配路径的开关是 `LEAN_MIMALLOC`，7 处【已核实】；`lean.h` 另按 `LEAN_EXPORTING`、`LEAN_TSAN`、`NDEBUG`、`FLT_EVAL_METHOD` 分支，与构建配置无关，事实核验的更正），所以生成的 C 与运行库必须同一 mimalloc 配置。
- **可复现构建。** 固定时间戳（`SOURCE_DATE_EPOCH`）、去掉路径（`-ffile-prefix-map`）、确定性归档（`llvm-ar D`）是可复现构建的常规手段（reproducible-builds.org，凭已有知识，未核对）。`.olean` 本身是否逐字节确定【未知】（调研报告同列为未知），要测。

**实际应用**

- **上游 CI 的交叉作业**：被注释掉的 WebAssembly 与 32 位作业就是“stage0 用主机编译器、按目标的字长与大数配置（`-m32`、`USE_GMP=OFF`、`MMAP=OFF`）构建，以保证 `.olean` 兼容”（`.github/workflows/ci.yml:418–441`，转引调研报告）；`build-template.yml` 有 `cross_target`/`LEAN_PLATFORM_TARGET` 通道（`:131–134`，转引调研报告）。
- **官方发布构建**：在 Nix 的 `oldGlibcAArch` 环境里做，使产物只依赖旧版 glibc 符号（`.github/workflows/ci.yml:413`，转引调研报告）；发布构建打开 `CHECK_OLEAN_VERSION`（`.github/workflows/build-template.yml:122–127`，转引调研报告），而 CMake 默认是关（`lean4@611c117b:src/CMakeLists.txt:111`【已核实】）。
- **时间**：v4.36.0 发布流水线的 Linux aarch64 作业（`ubuntu-24.04-arm`）stage0 加配置 stage1 10.7 分钟，目标阶段（含 stage1，发布为 stage2）34.0 分钟，测试 19.7 分钟，整个作业 81 分钟（调研报告，已核实）。
- **FreeBSD 的 `patch-CMakeLists.txt`**：把构建时联网取 mimalloc、CaDiCaL 源码与预编译 `leantar` 改成本地源码（调研报告，已核实）。krino 的离线可复现构建要做同样的事。
- **Yocto、Buildroot 一类交叉构建系统**：主机工具与目标 sysroot 分开，配方带摘要（凭已有知识，未核对）。

**接口与结果**

```rust
// 研究草图
struct BuildProfile {
    name: String,                  // "krepi-l0" | "krepi-l1" | "krepi-l2" | "host-ref"
    use_gmp: bool, use_mimalloc: bool, mmap: bool, multi_thread: bool,
    check_olean_version: bool,
    target: TargetTriple,          // aarch64-<krepi 目标名>，名称由 krepi 的 RT03 定
}
struct BuildInputs { upstream: UpstreamBaseline, series_digest: Digest, profile: BuildProfile,
                     sysroot: Digest, gmp: Digest, llvm: ToolVersion, host_image: Digest }
// githash 恒等于上游提交（第 21 题），构件的身份是清单本身的摘要
struct ArtifactManifest { githash: [u8; 20], inputs: BuildInputs, files: Vec<(PathBuf, Sha256)>, digest: Digest }
```

错误：`FormatConfigMismatch`（主机 stage1 与目标的格式相关配置不同，或与官方发布构建不同）、`GithashNotUpstream`（E01）、`SysrootDigestMismatch`、`NonReproducible { file }`、`NetworkFetchAttempted { url }`（离线构建中出现联网）。

**前置条件**

- E01（基线与补丁序列）；W11（锁哪个稳定版）。
- krepi：RT03 的 sysroot、目标定名与移植配方（0.2、0.7）；RT05 的 newlib 线程化与静态 TLS（0.2）；LG02 的 PAL 头文件（0.4）；LG04 的首样例定义（0.4）。目标三元组的名字由 krepi 定（RT03，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:177` 所说的系统名）。
- krino 范围页 :120–:127（主机辅助构建只用于开发）；Y10。

**工程要点**

- **配置档**：`host-ref`（主机参考，与目标同一补丁序列与格式相关配置，供“主机参考记录”对照）、`krepi-l0`、`krepi-l1`（加前端与检查器）、`krepi-l2`（加 `leanc` 与 `lake`）。0.2 的 `krepi-l0` 取 `USE_GMP=ON`（负责人已定，krino 第 21 题；GMP 的 krepi 目标构建见 E05）、`USE_MIMALLOC=OFF`（研究的推荐，理由见 E05），`MMAP=ON` 而在设备上观察退回路径（E09）。
- **只构建到需要的阶段。** L0 只要运行库与 `Init`（加样例用到的 `Std`）的静态库；不必为 L0 构建 `libLean.a`（官方包中 332 MiB，调研报告）。
- **离线**：mimalloc、CaDiCaL 与 `leantar` 的取回改为本地源码或关掉（`INSTALL_LEANTAR`、`INSTALL_CADICAL` 两个选项在 `lean4@611c117b:src/CMakeLists.txt:84–86`【已核实】）；构建在断网的命名空间里跑一次以证明不联网。
- **CMake 的 Linux 分支**：`-fPIC`、rpath、`-Bsymbolic`、`-ldl`、`-rdynamic` 只对 `CMAKE_SYSTEM_NAME MATCHES "Linux"` 生效（调研报告）；要加 krepi 的系统名分支（E01 的第一个补丁），否则交叉构建会按“未知系统”静默缺参数。
- **资源**：GitHub 4 核 16 GB 运行器上完整发布构建约 45 分钟（调研报告）；本机共享主机经 `heavy.sh`，`--need` 按并行度给；8 GB 的 Pi 5 上不在设备上自建工具链（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:922` 已写“设备上自建工具链不作要求”）。
- **缓存**：stage0 的结果按 `git rev-parse HEAD:stage0` 的树哈希缓存（上游就以它作 Lake 的 githash，`lean4@611c117b:src/CMakeLists.txt:669–677`【已核实】）；stage1 与目标阶段按“补丁序列摘要 + 配置档 + sysroot 摘要 + GMP 构建摘要”缓存（githash 已不随补丁变化，不能作键，第 21 题）。
- **规模（研究推算）**：0.2 一个中等任务（配方与 L0 档），0.3、0.4 各随所在层加一档。

**验证方法**

- 主机：同一输入两次干净构建，构件清单逐文件比对，差异逐项解释或消除；`host-ref` 档跑 stage2 与 stage3 不动点（只在主机配置上，作补丁没有破坏自举的证据）；对 krepi sysroot 链接时未解析符号清单为空（LG04 的验证写法）。
- 负例：格式相关配置不一致（含与官方发布构建不一致）、sysroot 摘要不符、离线构建中联网、githash 不等于上游提交，四者都被拒；E01 的中立性检查在 `host-ref` 档上通过。
- QEMU 与 Pi 5：L0 样例在 `host-ref` 与 `krepi-l0` 两档上输出逐字节相同（E21、Y10）。等级：A0。

**版本落点**

照代码目录：0.2：运行库静态库部分；0.3：设备 `lean` 与检查器部分；0.4：`leanc` 与 `lake` 部分。与研究推导一致。

**风险**

- krepi sysroot 的 ABI 在 0.2 到 0.7 之间改变（newlib 到 glibc，RT09），配方要换一档重来。缓解：档位按 krepi 的 sysroot 版本命名，L0 档只承诺对 newlib。
- 主机构建资源与时间超出预期，CI 运行器排队。缓解：缓存 stage0；L0 档不构建 `libLean.a`。
- `.olean` 不确定，导致摘要绑定失效（S 域的封存不依赖 `.olean`，但 E21 的金样依赖）。缓解：先测，不确定就只绑定构件的功能测试结果。

### E03 C++ 运行库与异常展开

**功能描述**

Lean 的运行库、内核与 `.olean` 装载用 C++ 写（C++20，`lean4@611c117b:src/CMakeLists.txt:274` 一带，转引调研报告），错误靠异常传递（运行库 `.cpp` 中 `throw ` 24 处【已核实】）。E03 交付在 krepi 上链接这些代码所需的静态 C++ 运行库切片：libc++、libc++abi 与 libunwind，单一展开域，静态链接；并写明它与 krepi 交付的完整 C++（krepi 0.8「完整 C++、Go 与上游门」的 LG05）的关系。

代码目录把切片写成“L0 只要异常与展开，L1 起要 locale 与 iostream”。研究时读源码的结果要求把这句收紧【已核实】：运行库本身（不只是前端）就包含 `<iostream>` 与 `<sstream>`（`src/runtime/io.cpp:34–36`、`thread.h:8`、`process.cpp:9`、`memory.cpp:9`、`debug.cpp:7–8`、`stackinfo.cpp:8`、`exception.cpp:8`、`sstream.h:8`），运行库 `.cpp` 中 `std::cerr`/`std::cout` 共 26 处，线程封装直接用 `std::mutex`、`std::condition_variable` 与 `std::thread::hardware_concurrency()`（`src/runtime/thread.h:30–53`），时间用 `std::chrono` 34 处；另一方面，运行库、内核、库与工具代码中没有 `setlocale`、`std::locale`、`imbue`、`std::filesystem`、宽字符、`typeid` 与 `dynamic_cast`（各 0 处）。所以 L0 的切片是“异常与展开 + 线程原语 + 只用“C”locale 的流”，L1 起增加的是内核与库所用的更多容器与算法，而不是具名 locale（代码目录的部分名照此写）。

**GMP 与同一静态映像（负责人已定开 GMP，krino 第 21 题，2026-12-08）。** GMP 的 krepi 目标构建在 E05；它与本节的切片链进同一个静态映像，所以本节要写明两者的边界：GMP 是 C 库，不用 C++ 运行库与异常（Lean 只经 `gmp.h` 的 C 接口调用它，运行库中没有 `gmpxx` 与 `mp_set_memory_functions` 的使用【已核实，`src/runtime/mpz.h:9–10`、`src/include/lean/lean_gmp.h:8` 只包含 `gmp.h`】），所以 GMP 的内存直接来自 C 库的 `malloc`、`realloc`、`free`，不经 Lean 的分配器；GMP 内部的致命错误（内存不足、尺寸溢出、除零一类）以 `abort` 或 `SIGFPE` 结束进程，不抛 C++ 异常（凭已有知识，未核对 GMP 6.3.0 源码），这类结束由 E07 报告为进程故障。单一展开域与 `operator new` 的唯一性不受影响。GMP 的临时内存默认按大小在栈上或堆上分配（`alloca` 一类，凭已有知识，未核对），E06 的栈预算要把它算进去。

**示例**

```text
L0 样例（E21）：Lean 程序里数组越界的受检版本 → 运行库抛出 → 生成的 main 捕获 → 确定的退出码
切片清单：libc++（LOCALIZATION=ON、THREADS=ON 走 pthread、WIDE_CHARACTERS 待试、FILESYSTEM=OFF）
         libc++abi（异常、RTTI 所需的类型信息）、libunwind（静态、单一展开域）
```

负例一：用 `LIBCXX_ENABLE_LOCALIZATION=OFF` 构建 libc++，`io.cpp` 因 `<iostream>` 编译失败（推断，由上面的包含关系推出）；这是“只要异常切片”不够的直接证据。负例二：异常穿过一个没有展开信息的 C 回调，程序按规则 `std::terminate`，不是破坏栈。负例三：同一进程装入两份展开库，被符号唯一性检查拒绝（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:404` 所引 ADR-0009 的规则）。

**理论基础**

- **表驱动展开。** AArch64 上 C++ 异常用 Itanium C++ ABI 的两阶段展开：抛出时展开库按返回地址查 `.eh_frame` 与 `.eh_frame_hdr`，先搜索处理器、再逐帧清理（Itanium C++ ABI 的异常处理章，凭已有知识，未核对条文）。静态程序没有动态链接器给出的模块表，展开库靠链接器给的符号（如 `__eh_frame_hdr_start`）或 `dl_iterate_phdr` 的静态实现找到展开表（libunwind 的裸机配置，凭已有知识，未核对）。
- **流与 locale。** libc++ 的 iostream 建立在 `std::locale` 之上，至少要“C”locale；libc++ 通过平台的 locale 基础接口（`newlocale`、`uselocale`、`strtod_l` 等）实现它。llvm-project 主线的 `libcxx/include/__locale_dir/locale_base_api.h` 已有 `_LIBCPP_LIBC_NEWLIB` 一支，包含 `__locale_dir/support/newlib.h`（研究时经 GitHub API 读主线头文件，2026-12-08【已核实】）；newlib 上只用“C”locale 是可行的读法【推断】。
- **单一展开域。** 一个进程只有一份展开库与一份 `operator new`；静态链接时由链接顺序保证，动态时由符号唯一性保证。

**实际应用**

- **官方 Linux 发行包**：静态链 libc++ 与 libc++abi（`script/prepare-llvm-linux.sh:65`，转引调研报告），libunwind 静态链入；`libleanshared.so` 内 libc++ 符号 1,084 个、libstdc++ 0 个（调研报告，已核实）。
- **krepi 0.1 的链接面探测**：运行库引用 C++ 运行库 97 个（newlib 一侧）或 101 个（glibc 一侧）符号（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:350`）。97 个是首样例切片的下界。
- **libc++ 官方平台表**：有一行“Embedded (picolibc): arm”，并写“libc++ should work on any platform that provides a fairly complete C Standard Library”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:354` 所引，已核对）。
- **FreeBSD、NetBSD 的 Lean 移植**：用系统的 C++ 运行库，不自带切片（调研报告）。
- **krepi 的 LG04 推荐**：C++ 异常切片进首样例，范围只到“静态链接、单一展开域、运行库够用的那部分 libc++”，标为受限配置（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:375`）。

**接口与结果**

```rust
// 研究草图：切片清单是构件清单的一部分
struct CxxSlice {
    libcxx: LlvmVersion,
    options: Vec<(String, bool)>,   // LIBCXX_ENABLE_LOCALIZATION=ON, ..._THREADS=ON, ..._FILESYSTEM=OFF …
    abi: CxxAbi,                    // libc++abi
    unwind: UnwindConfig,           // Static { eh_frame_hdr: LinkerSymbols | DlIteratePhdr }
    provides: Vec<Symbol>,          // 符号提供者表：每个符号只有一个提供者
    restricted: bool,               // 受限配置标记：有异常但不是完整标准库
}
```

结果：切片的构建配方、符号提供者表、受限配置声明（进 E17 的支持范围）。错误：`UnresolvedCxxSymbol { name }`、`DuplicateProvider { name }`、`UnwindTablesNotFound`（运行时抛出却找不到展开表）。

**前置条件**

- krepi：RT05（newlib 线程化、pthread 与静态 TLS，0.2）——libc++ 的线程支持走 pthread；RT08（熵与挂钟，0.2）——`std::chrono` 要 `clock_gettime`；LG04 的 Q-066（Lean 首样例的三项运行库依赖怎样落地，`koine@5e653aa1:plans/krepi-target-v0.4.md:67`，0.4 实例化时问）；LG05（完整 C++，0.8）。
- 已定：krepi 0.4 门第 1 项要 Lean 首样例在 Pi 5 上经 Job 运行（`koine@5e653aa1:plans/krepi-target-v0.4.md:45`）。
- E02（配方）；E21（运行库子集作验证）。

**工程要点**

- **GMP 的 C 库面（0.2）**：GMP 的静态库要的 C 库接口（分配、`abort`、`memcpy` 一类，以及只在格式化输出时才链入的 `stdio`）列进本节的符号提供者表，与 libc++ 的需求一起交 E18；链接顺序是 Lean 运行库、GMP、libc++、libc++abi、libunwind、C 库（研究的推荐，试构建时核对）。
- **0.2（L0）切片**：libc++ 开 LOCALIZATION（只“C”locale）、THREADS（pthread）、不开 FILESYSTEM；宽字符开关先关、试构建失败再开（Lean 运行库没有宽字符，但 libc++ 的流在关宽字符时的可用性未试【未知】）。
- **0.3（L1）**：内核与库用到的标准库面更大，研究的推荐是同一切片的“完整部分”：照 libc++ 的默认配置（除 FILESYSTEM 视 krepi 的文件接口而定），仍是静态、单一展开域、仍在 newlib 上（若 L1 先在 krepi 0.6，见 E11）。
- **0.4 起转用 krepi 的完整 C++**：L2 与 L4 要让用户的 `extern_lib`、插件与引擎共享同一个展开域与 `operator new`；那时 krepi 的 LG05（glibc 上的静态与动态 libc++）已在，krino 不再自带切片，研究的推荐是 0.4 的构件改链 krepi 的 libc++。
- **符号提供者表**：每个符号一个提供者，`operator new`、`__cxa_*`、`_Unwind_*` 逐个核对。
- **陷阱**：newlib 的 `free_sized` 与 `lean.h` 的声明可能冲突（`lean.h` 在 C23 之前自行声明 `free_sized`，`lean4@611c117b:src/include/lean/lean.h:579–587`【已核实】；运行库在 `src/runtime/object.cpp:65` 给出弱定义【已核实】；FreeBSD 新版头文件就因修饰不同而冲突，调研报告）。
- **规模（研究推算）**：0.2 一个中等任务；0.3 一个小任务；0.4 以后改为消费 krepi 的 LG05，不另计。

**验证方法**

- 主机：交叉链接后未解析符号为空；符号提供者表无重复；最小 C++ 程序（抛出、跨函数展开、析构、捕获、`std::mutex` 与 `std::condition_variable`、`std::ostringstream`）在 QEMU 上通过（LG04 的验证写法加上流与线程两项）。
- QEMU 与 Pi 5：L0 样例的受检错误路径（E21）；四核上并发静态初始化。
- 负例：无展开信息的回调、重复的展开库、LOCALIZATION=OFF 的构建失败记录。等级：A0。

**版本落点**

照代码目录：0.2：异常、线程原语与 C locale 流的切片部分；0.3：完整部分（0.2 的部分名按源码证据写）。0.4 起研究的推荐改用 krepi 的 LG05，不再自带（代码目录没有 0.4 部分，不需改落点）。

**风险**

- libc++ 在 newlib 上的流与线程配置没有人公开试过（LG04 的研究也写“没有任何一样在 newlib 上试过”，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:380`）。缓解：0.1 的主机演练里先对 newlib 的头文件做一次“只构建”（E19 与 Z14 的试构建）。
- 切片与 krepi 0.8 的完整 C++ 并存时出现两个展开域。缓解：0.4 起只用 krepi 的 libc++，构件清单检查展开库只有一份。
- 首样例的“受限配置”被读成“C++ 已支持”。缓解：E17 的声明写明。

### E04 libuv 的处置与事件循环

**功能描述**

libuv 是 Lean 运行库自 v4.12.0 起的硬依赖（非 WebAssembly 构建 `find_package(LibUV 1.0.0 REQUIRED)`，`lean4@611c117b:src/CMakeLists.txt:402`【已核实】）。E04 交付 libuv 在 krepi 上的处置，分三部分落地：

- **初始化与文件元数据（0.2）。** 每个 Lean 进程（连编出的用户程序）启动时 `lean_initialize_runtime_module` 依次初始化分配器、调试、对象、IO、线程、互斥锁、进程、栈溢出保护、libuv、CaDiCaL（`lean4@611c117b:src/runtime/init_module.cpp:23–37`【已核实】）；libuv 的初始化取默认循环、建递归互斥锁、条件变量与 `uv_async`，再以 `lthread` 起一个事件循环线程（`src/runtime/uv/event_loop.cpp:26–33`【已核实】）。`IO.FS` 的 `metadata`、`symlinkMetadata`、硬链接、删除、临时文件与临时目录走 libuv 的同步调用：`uv_fs_stat`（`src/runtime/io.cpp:1148`）、`uv_fs_lstat`（:1168）、`uv_fs_link`（:1250）、`uv_os_tmpdir`（:1263、:1309）、`uv_fs_mkstemp`（:1292）、`uv_fs_mkdtemp`（:1338）、`uv_fs_unlink`（:1356）【已核实】；普通的文件打开走 POSIX 的 `open` 与 `fdopen`（事实核验）。此外，**所有** IO 错误的解码都经 libuv 的错误表：C 库的 `errno` 先被换成 libuv 的错误码（`lean_crt_to_uv_err`，`io.cpp:167`），再用 `uv_strerror` 生成文字（`io.cpp:256–257`、`:370–372`）【已核实】。所以“首样例只用标准流与文件就只影响初始化”的说法（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:376`）要补一句：打开失败的错误路径也碰到 libuv。
- **事件循环真正运行（0.3）。** 研究时的代码目录草稿把这一部分叫“子进程与管道部分”，入库的部分名已按本条改。研究时读源码的结果【已核实】：v4.36.0 的运行库没有调用 `uv_spawn`、`uv_pipe`、`uv_tty`、`uv_poll` 或 `uv_fs_event`，Lean 的 `IO.Process` 走 `process.cpp` 自己的 `fork` 与 `execvp`（`src/runtime/process.cpp:453–460`），不经 libuv（子进程归 E12）。0.3 真正要的是事件循环在 krepi 上转起来：`uv_async` 的唤醒（libuv 在没有 `eventfd` 的系统上用管道）、定时器（`uv/timer.cpp`）、信号（`uv/signal.cpp`）与系统信息（`uv/system.cpp` 的 `uv_os_*`、`uv_cpu_info`、`uv_get_total_memory` 等）。所以部分名读作“事件循环、定时器与信号部分”。
- **网络（0.4）。** `Std.Internal.UV` 的 TCP、UDP、DNS（`uv/tcp.cpp`、`udp.cpp`、`dns.cpp`）。Lake 取依赖不经它，而是调外部的 git 与 curl（W 域），但用户程序可以用。

不做：krepi 的 `poll`、`epoll` 就绪协议（krepi 的 KI16，0.5、0.7、0.9）与网络服务（krepi「网络与 TLS」，0.7）。

**示例**

```text
0.2，补丁路线：Lean 程序 IO.FS.removeFile "a.txt"
  → 补丁后的 io.cpp 用 POSIX unlink，失败时 errno=ENOENT → 仍按 libuv 的错误码表译成 noFileOrDirectory
  → 输出与主机参考相同
0.3，平台文件路线：Lean 程序 IO.sleep 100 与一个 uv 定时器
  → libuv 的通用 poll 后端在 krepi 的 poll 上等待 → 定时器在约 100 ms 后触发
```

负例一：只关掉 `initialize_libuv` 而不改 `io.cpp`，程序调 `IO.FS.metadata` 时进入未初始化的 libuv 结构——补丁的测试必须覆盖这 7 个调用点，而不只是启动。负例二：补丁路线下程序调 `Std.Internal.UV.TCP`，得到确定的“不支持”错误（`unsupportedOperation` 一类），不是崩溃（LG 域约定 7 的“明确失败”）。负例三：单线程构建（`MULTI_THREAD=OFF`）下 `lthread` 同步执行传入的函数（`src/runtime/thread.h:133–140`，转引调研报告），事件循环的 `run()` 不返回，进程在初始化时挂住（调研报告推断）；配方拒绝这种组合。

**理论基础**

- **事件循环与反应器模式。** libuv 以一个循环线程跑 I/O 多路复用（Linux 的 epoll、BSD 的 kqueue，其余系统共用 `posix-poll.c` 的 `poll` 后端），异步请求在循环里完成；同步 `uv_fs_*`（回调为空、循环可为空）直接在调用线程上执行 POSIX 调用，不需要循环（libuv 文档的 File system 一节，凭已有知识，未核对）。所以文件元数据这条路径与事件循环在逻辑上可分。
- **自管道。** 在没有 `eventfd` 的系统上，跨线程唤醒循环靠一对管道（self-pipe trick）；信号处理同理，把信号转成管道上的字节（凭已有知识，未核对）。这就是 libuv 对平台的“poll、管道、线程、信号”四项要求的来源（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:351`）。

**实际应用**

- **上游的 Emscripten 一支**：`LEAN_EMSCRIPTEN` 下 libuv 只编译不初始化，版本函数返回占位值；但那种构建自己仍以外部工程编译并链接 libuv v1.48.0（带一个补丁）（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:351`，已核对）。它是“关初始化”补丁的上游样板。
- **libuv 的平台文件**：Hurd、Haiku、QNX 各只加一个 172–178 行的平台文件与几个共用的“无此功能”文件，共用 362 行的 `posix-poll.c`（同上 :351，行数实测）。
- **FreeBSD 与 NetBSD 移植**：用系统的 libuv（各自的移植集合里有），不打 libuv 补丁（调研报告）。
- **krepi 的 LG04 推荐**：首样例先试“关掉初始化、I/O 原语明确失败”的补丁，补丁过大或碰到运行库核心路径时改写平台文件（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:371`）。按本节的源码证据，补丁至少要碰 `io.cpp` 的 7 个调用点与错误解码，已经“碰到核心路径”【推断】。

**接口与结果**

```rust
// 研究草图：E04 给 E17 与 E18 的处置记录
enum LibuvDisposition {
    Patched { init: InitMode, fs_sync: FsSyncImpl, errors: ErrorTable },   // 0.2 的候选之一
    PlatformFile { backend: PollBackend::PosixPoll, platform_lines: u32 }, // 0.2 或 0.3 的候选
}
enum InitMode { Eager, LazyOnFirstAsync, Never }
enum FsSyncImpl { Libuv, Posix }      // stat/lstat/link/unlink/mkstemp/mkdtemp/tmpdir
enum ErrorTable { Libuv, VendoredLibuvTable }   // 错误码与文字仍按 libuv 的表，保证与主机输出一致
```

结果：处置记录、补丁或平台文件、调用点覆盖表（每个 `uv_*` 调用点是“可用”“明确失败”还是“未触及”）。错误：`UvUnsupported { api }`（明确失败的类型化错误）。

**前置条件**

- krepi：Q-066（三项运行库依赖怎样落地，0.4 实例化时问，`koine@5e653aa1:plans/krepi-target-v0.4.md:67`）；LG04（0.4）；RT05（线程，0.2）；平台文件路线另要 KI16 的 `poll` 就绪协议（0.5 起）、管道（0.7 的服务层）与信号（RT12、KI14，0.7）；网络部分要 krepi「网络与 TLS」（0.7）。
- 事实核验：临时目录用 `uv_os_tmpdir`、普通打开不经 libuv、1 GiB 是默认栈（已采纳）。
- E02（配方）、E21（覆盖 7 个调用点的测试）。

**工程要点**

- **研究的推荐（0.2）**：补丁路线，三处改动：(1) 事件循环改为第一次异步使用时才起（`LazyOnFirstAsync`），L0 样例不会触发；(2) `io.cpp` 的 7 个同步调用改为 POSIX（`stat`、`lstat`、`link`、`unlink`、`mkstemp`、`mkdtemp`，临时目录读 `TMPDIR` 再退到固定路径，语义照 `uv_os_tmpdir`）；(3) 错误码与文字保留 libuv 的表——把 libuv 的 `uv-common.c` 中错误名与文字的表单独编入（MIT，几百行），而不是链接整个 libuv。这样 L0 的输出与主机参考逐字节相同。补丁规模未试构建【未知】；规划草案的非 glibc 静态构建探针在 musl 静态构建上量它。
- **研究的推荐（0.3）**：改为平台文件路线，接回真的 libuv（通用 `poll` 后端加 krepi 平台文件），撤掉 (1)(2) 两处补丁，(3) 随之不需要。前提是 krepi 0.7 的 `poll`、管道与信号到位；若 L1 先在 krepi 0.6（第 5 题），0.6 上仍用补丁路线，L1 的语言服务器（E12）等 0.7。
- **`uv_setup_args`**：`libuv.cpp:27` 在启动时调它改进程标题【已核实】；平台文件路线要给它一个空实现。
- **网络（0.4）**：libuv 的 TCP、UDP 在 krepi 的套接字上；DNS 经 krepi 的名字服务。
- **陷阱**：libuv 在 Linux 上默认用 `epoll`、`eventfd`、`inotify`，这正是官方二进制的 38 个 Linux 专有接口的主要来源（调研报告）；平台文件路线去掉它们，L7 路线（E20）则要 krepi 的兼容层提供它们。
- **规模（研究推算）**：0.2 一个中等任务（补丁加覆盖测试），0.3 一个中等任务（平台文件），0.4 一个小任务。

**验证方法**

- 主机：补丁后的运行库在 `host-ref` 档上跑上游涉及 `IO.FS` 元数据、临时文件与错误文字的测试，输出与未打补丁的上游逐字节相同。
- QEMU 与 Pi 5：7 个调用点各一个 Lean 样例（成功与失败各一）；网络、定时器在 0.2 上各一个“明确失败”的负例；0.3 上定时器、信号、跨线程唤醒各一个正例。
- 调用点覆盖表与 `libleanshared.so` 中 500 个 `uv_` 函数（调研报告）的交叉核对：未触及的函数在 E17 的声明中列为“不支持”。等级：A0。

**版本落点**

照代码目录：0.2：初始化与文件元数据部分；0.3：事件循环、定时器与信号部分；0.4：网络部分（0.3 的部分名按源码证据写：Lean 的子进程不经 libuv，`process.cpp` 直接用 `fork`，子进程归 E08、E12）。

**风险**

- 补丁每月随上游前移（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:394` 已列）；上游在 `io.cpp` 里继续把文件操作迁到 libuv，补丁越来越大。缓解：0.3 尽早换平台文件路线。
- krepi 的 `poll` 与信号晚于 0.7。缓解：补丁路线可以一直撑到 L1，但语言服务器与网络等它。
- 错误文字不一致导致主机参考对不上。缓解：保留 libuv 的错误表。

### E05 第三方库配置 GMP、OpenSSL、mimalloc 与 CaDiCaL

**功能描述**

E05 决定四个第三方库在 krepi 构件中的配置，并写明每个决定的后果：

- **GMP（负责人已定，krino 第 21 题，2026-12-08）。** 负责人选“只用格式中立的补丁并开 GMP”，没有选推荐项的“设备用内建大数”。`USE_GMP` 本是上游默认，要求 GMP ≥ 6.3.0，上游写明更早的版本“contain bugs that can make Lean produce unsound results”（`lean4@611c117b:src/CMakeLists.txt:103–106`、`:299–335`【已核实】）；关掉时用 Lean 自带的 `mpn.cpp`/`mpz.cpp`（调研报告，已核实），第 21 题之后只留作对照。`.olean` 头的标志位 bit 0 记“持久化的大数用 GMP 还是 Lean 自带编码”（`src/library/module.cpp:114–120`【已核实】），装载时标志位不同即拒绝（:490–495）；GMP 的大数在 `.olean` 中按 `__mpz_struct` 加 `mp_limb_t` 数组原样落盘（`src/runtime/compact.cpp:390–400`【已核实】），所以 GMP 的肢体宽度（aarch64 为 64 位）与“无 nail”的配置也属于格式。官方 v4.36.0 包的 `Init.olean` 与 `Init/Prelude.olean` 头的标志位都是 1、githash 都是 `611c117b…`（研究时读文件头【已核实】）；官方包把 GMP 静态链进 `libleanshared.so`（其未定义符号中没有 GMP 的符号），另附 `lib/libgmp.a`（1,141,968 字节）供 `leanc` 链接用户程序（v4.36.0 linux_aarch64 官方发行包 的未定义符号表与包清单【已核实】）。开 GMP、补丁中立、githash 保留上游值（E01）三者合起来，端口产出的 `.olean` 与官方的兼容键相同。
- **GMP 在 krepi 目标上的移植（0.2 起，第 21 题的后果）。** 设备上的 `lean`、官方内核与 L0 程序都要一份对 krepi sysroot 交叉构建的 GMP 静态库，由 krino 的配方产出（E02 的输入 `gmp`），不用任何系统 GMP。内容见下文各项：构建方式（汇编与通用 C）、测试、许可义务与对 L0 的影响。
- **OpenSSL 3。** 自 v4.32.0 起构建期硬要求 `find_package(OpenSSL 3 REQUIRED COMPONENTS Crypto SSL)`（`src/CMakeLists.txt:412`【已核实】）；v4.36.0 运行库只用版本宏（`src/runtime/openssl.cpp`），官方 `libleanshared.so` 中 OpenSSL 符号为 0；master 增加了调 `OpenSSL_version_num()` 的 `lean_openssl_linked_version`，合入后会真正链接 libcrypto（调研报告，已核实）。
- **mimalloc。** `USE_MIMALLOC` 默认开，构建时从 GitHub 取 v3.4.5；分配快路径内联进生成的 C（`lean.h` 中 `LEAN_MIMALLOC` 7 处【已核实】）。关掉时 `lean.h` 改用 `free_sized`（`lean.h:589–597`【已核实】）。
- **CaDiCaL。** 构建时取 rel-2.1.2 源码编译，静态链进库，另装 `bin/cadical`；运行时在启动时 `initialize_cadical()`（`init_module.cpp:36`【已核实】）；供 `bv_decide` 等 SAT 求解。

分两部分：0.2 定配置并落到 L0（含 GMP 的移植，首样例要用）；0.3 让设备上的整套库（核心库 `.olean`、静态库、检查器）用同一配置一致重建。

**示例**

```text
krepi-l0 档：USE_GMP=ON（gmp-6.3.0 的 krepi 目标静态库）、USE_MIMALLOC=OFF、OpenSSL 只满足构建期（版本宏）、CaDiCaL 照编
  → 核心库 .olean 的标志位为 1，githash 为上游提交 611c117b（与官方相同，第 21 题）
  → L0 样例做一段大整数运算（2^4096 的十进制展开），输出与 host-ref 档相同，耗时分开登记
设备上（0.3）装一份官方包产出的 .olean（标志位 1、githash 611c117b）
  → 头字段相同，可以装载；krino 仍只在 PF-C 内把外来 .olean 当不可信缓存（S14、W10）
GMP 的移植：gmp-6.3.0（源码包按 SHA-256 固定）→ configure --host=aarch64-<krepi 目标> ABI=64
      --enable-static --disable-shared --disable-cxx，汇编取 mpn/arm64
  → 对照档 --disable-assembly（通用 C）；GMP 自带的测试集在主机、QEMU 与 Pi 5 上跑，两档输出逐字节相同
```

负例一：只在主机 stage1 开 GMP、目标运行库为了省事关掉（见 E02 负例一），设备上装载核心库报“incompatible header”。负例四：GMP 以 32 位肢体（`ABI=32` 一类）或带 nail 的配置构建，`.olean` 中的大数布局与官方不同；头字段相同而 E01 的逐字节比较报差异，配方拒绝——GMP 的配置必须与官方构建一致。负例五：用 6.3.0 以下的 GMP 并加 `FORCE_GMP` 构建，配方拒绝（上游写明可能不健全，`src/CMakeLists.txt:309–313`）。负例二：开 mimalloc 编出的用户程序（生成的 C 内联了 `mi_*`）链接关 mimalloc 的运行库，链接失败或运行时分配器不一致——生成的 C 与运行库的 mimalloc 配置必须一致。负例三：在 OpenSSL 链入 libcrypto 的上游版本上照旧“只满足构建期”，链接缺符号。

**理论基础**

- **大数编码是持久格式。** `.olean` 是运行时对象的紧缩转储（事实核验），大数对象在其中按所选实现的内存表示落盘，所以编码不同的两份库不能互读；这不是性能问题，是格式问题。
- **生成 C 的 ABI。** 研究时读 `lean.h` 的条件编译：来自 `config.h` 的分配相关开关只有 `LEAN_MIMALLOC`，没有 GMP 与多线程的宏【已核实；事实核验：另有 `LEAN_EXPORTING`、`LEAN_TSAN`、`NDEBUG` 等与构建配置无关的分支】。所以生成的 C 的 ABI 依赖 mimalloc 开关，不依赖 GMP 开关；大数对象经运行库的不透明函数操作。调研报告写“运行库的配置（mimalloc、GMP、多线程）是编译出的 C 代码的 ABI 的一部分”，按源码只对 mimalloc 成立；它对 Y 域 Y04 的影响见共用约定的分歧一节。
- **mpn 层与汇编。** GMP 分层：mpn 是自然数肢体数组上的运算，mpz、mpq 在其上；mpn 的热点（乘法、加减、移位、除法）按处理器写汇编，没有汇编的平台用 `mpn/generic` 的通用 C；配置脚本按 `--host` 的处理器名选目录，`--disable-assembly` 强制只用通用 C（GMP 手册的安装一章，凭已有知识，未核对条文）。aarch64 有 `mpn/arm64` 目录（凭已有知识，未核对 6.3.0 的源码树）；按处理器细分的调优目录是否覆盖 Pi 5 的 Cortex-A76【未知】，默认取通用 arm64 汇编。
- **许可（负责人已定开 GMP 之后的义务）。** GMP 由接受者在 LGPLv3 与 GPLv2 之间选（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1459` 转引的已核对结果）。取 GPLv2 会让静态链入 GMP 的 `lean`（Apache-2.0）整体落在 GPLv2 之下，而 Apache-2.0 与 GPLv2 不相容（FSF 的通行看法，凭已有知识，未核对条文）；官方发行包取的是 LGPLv3（`LICENSES` 第 1176 行【已核实】），krino 照此。LGPLv3 第 4 条对“组合作品”（静态链接即是）的义务（凭已有知识，研究时未核对条文；条文由 krepi 的许可分析核对，经 Z14 首批提请，见第 31 题的选项文字）：(a) 显著说明使用了 GMP、GMP 受 LGPL 约束；(b) 随附 GPLv3 与 LGPLv3 的文本；(c) 运行时若显示版权声明，一并显示 GMP 的；(d) 二选一：提供 GMP 的“最小对应源码”与能让使用者用修改过的 GMP 重新链接的应用代码（源码或目标文件），或者用共享库机制；(e) 若按 GPLv3 第 6 条本须提供“安装信息”（用户产品），则提供为安装重链接后的组合作品所必需的那部分。krepi 的 SL23 原定分析这一项（`lg-language-platforms.md:394`）。

**实际应用**

- **FreeBSD 与 NetBSD**：都关掉 mimalloc；FreeBSD 记的原因是“many tests print messages like: … stack overflow”（FreeBSD ports `math/lean4/Makefile:61`【已核实】）。GMP 用系统的。
- **上游被注释的 32 位与 WebAssembly 作业**：`USE_GMP=OFF`（调研报告）。
- **Mathlib 缓存**：缓存键含 Lean 的 githash（调研报告，已核实）。第 21 题之前研究写“只有保留上游 githash、补丁格式中立且开 GMP 这一种组合才可能装官方 `.olean`”——负责人已定（krino 第 21 题）正是这一组合，所以官方缓存与 krino 自建的缓存键相同。第 23 题仍规定分发形式：大型库缓存由 krino 主机流水线按端口同一配置构建、krepi 按签名包分发、只用于 PF-C；官方缓存的用处是逐一比对，作可复现性与中立性的检查（W10）。
- **官方发行包与 GMP**：静态链接 GMP、附 `libgmp.a` 与 LGPLv3 文本（见上文“功能描述”），是 krino 照做的先例。
- **leanchecker-paranoid**：官方包里另有链 `MI_SECURE=3` 的 mimalloc 的偏执版检查器（调研报告，已核实），关掉 mimalloc 时这一版不适用。

**接口与结果**

```rust
// 研究草图：配置决定作为构件清单的一部分
struct ThirdPartyConfig {
    bignum: Bignum,            // Gmp { version, asm: Arm64 | GenericC, source_sha256 }（第 21 题）；Builtin 只作对照
    openssl: OpenSsl,          // BuildTimeOnly | LinkedLibcrypto { version } | Krepi { provider }
    allocator: Allocator,      // Mimalloc { version, secure: u8 } | System
    sat: Sat,                  // Cadical { version } | Omitted
}
// .olean 兼容键：flags 与 githash，两者都进 E17 的支持范围声明与 S 域的检查记录
struct OleanCompat { flags: u8, githash: [u8; 20], lean_version: String }
```

**前置条件**

- 负责人已定（krino 第 21 题，2026-12-08）：开 GMP，补丁中立，保留上游 githash。
- krepi：Q-066（`koine@5e653aa1:plans/krepi-target-v0.4.md:67`，“宜在去掉 OpenSSL 的试构建之后问，试构建仍在 0.2 做”）；LG04 的推荐原为首样例用内建大数（`:371`），第 21 题之后改为 GMP，经 Z14 首批告知 krepi；首样例的运行库依赖由 Q-066 的三项变为四项（加 GMP）；krepi 0.2 的 sysroot 要提供 GMP 所需的 C 库接口（E03、E18）；LG14 写 OpenSSL 3 若 krepi 的 TLS 库选型（NW02）不是 OpenSSL，则 Lean 自带一份（`:918`）；SL23 的许可分析（0.5）。
- 规划草案的探针：GMP 开关与 githash 校验对官方缓存可用性的影响；W10、W11（缓存与版本政策）。

**工程要点**

- **配置**：0.2 与 0.3 都取 `USE_GMP=ON`（负责人已定，krino 第 21 题）；`USE_MIMALLOC=OFF`（研究的推荐：mimalloc 的 `mmap`、`madvise` 语义与 TLS 在 krepi 上未验证，两个 BSD 移植都关；mimalloc 开关不影响 `.olean` 格式，`CMakeLists.txt:25–30` 不把它列为格式选项，所以与第 21 题不冲突）；OpenSSL 在 v4.36.0 只满足构建期（可以对一份最小的 OpenSSL 头文件与空库构建；去掉 `find_package` 的一行补丁属构建类，对 `.olean` 中立）；CaDiCaL 照编（纯 C++，`bv_decide` 是用户可见功能，裁掉要在 E17 声明）。
- **GMP 的构建（研究的推荐）**：取 GMP 6.3.0 的源码包，按 SHA-256 固定（`engine/upstream.toml` 另列一行，Z15）；交叉配置 `--host=aarch64-<krepi 目标>`、`ABI=64`、`--enable-static --disable-shared`、`--disable-cxx`（Lean 不用 `gmpxx`）、不开 nail，`--with-pic` 视 krepi 的映像形态而定。GMP 的 `config.sub` 认不认 krepi 的目标名【未知】：认不出时以一个构建类补丁加入目标名（GMP 补丁与 Lean 补丁同一套登记与许可栏），而不是冒用 Linux 的三元组。汇编：默认用 `mpn/arm64` 的汇编；另构建一份 `--disable-assembly` 的通用 C 档作对照，两档在 GMP 自带的测试集与 Lean 的大数样例上输出逐字节相同才发布汇编档；汇编档在 krepi 上出问题时退回通用 C 档，这只影响性能，不影响 `.olean` 格式（两档的肢体宽度与布局相同）。主机的 `host-ref` 档也用同一份源码与配置构建 GMP（不用主机系统的 GMP），使主机参考与设备只差平台。
- **GMP 的测试**：GMP 的测试集交叉构建后在 krepi 开发镜像上经 Job 运行（QEMU 与 Pi 5），krepi 不是 Linux，不能用用户态 QEMU；主机上以同一配置原生跑一遍作参照。记录汇编档与通用 C 档的测试结果与耗时。
- **许可的处理（研究的推荐）**：照官方发行包取 LGPLv3。第 4 条 (a)(b)：构件清单、release 与 krepi 的镜像附许可汇总，写明 GMP 与 LGPLv3，随附 GPLv3 与 LGPLv3 全文（Z06、Z15）。(d)：选“提供对应源码与可重链接的应用代码”一支——krino 公开，Lean 源码、补丁序列、配方、GMP 源码包的摘要（及任何 GMP 补丁）都在公开仓库，任何人可以照配方用修改过的 GMP 重建；release 另附 GMP 源码包或在同一处提供。(e)：casξ 是面向使用者的设备，krepi 以签名包与不可变交付装软件；使用者若不能把自己重链接的 `lean` 装上设备，可能不满足“安装信息”义务（推断，要许可审查）。这与 kosmo 对 Qt 的同类问题相同（`koine@5e653aa1:docs/decisions/0033-kosmo-long-term-plan.md:222`，“LGPL-3.0 的再链接义务与签名映像的关系”，已核实），krepi 的 ADR-0023 G-04 已要求镜像附第三方许可声明与源码提供（如 GMP 的 LGPL，`koine@5e653aa1:docs/decisions/0023-krepi-proof-gate.md:119`，已核实）。研究的推荐：经 Z14 首批请 krepi 把 GMP 列进 SL23 的许可分析，并在签名包的设计中给出使用者安装自建构件的途径（例如设备所有者自己的签名密钥）；在 krepi 答复之前，krino 的 release 只作开发者下载，不作为设备上的预装件声明合规。
- **对 L0（krepi 0.4 首样例）的影响**：首样例的 Lean 程序静态链入 GMP，所以 GMP 的 krepi 目标构建、测试与许可说明都是 krino 0.2 的交付，与 krepi 0.4 门第 1 项同时要；GMP 只要 C 库与 `abort`，不要线程与文件系统，对 krepi 0.2 的 sysroot 没有新的大项（E03、E18）；静态链接只链入用到的目标文件，样例的体积增量以实测登记（官方 `libgmp.a` 为 1,141,968 字节，上限参考）；LG04 原推荐的“首样例用内建大数”要经 Z14 首批告知改为 GMP，krepi 0.4 的 Q-066（“三项运行库依赖”）加 GMP 一项。
- **OpenSSL 的跟进**：E19 每月演练时检查 master 的 `lean_openssl_linked_version` 是否进了所锁的稳定版；进了之后 Lean 运行库要链 libcrypto，krepi 的 TLS 库若是 OpenSSL 3 就共用（LG-QB23 的推荐）。v4.37.0-rc2 是否已含该改动【未知】。
- **一致重建（0.3）**：核心库 `.olean`、`libInit.a`/`libStd.a`/`libLean.a`、`leanchecker` 全用同一档构建、链同一份 GMP；构件清单写 `OleanCompat` 与 GMP 的摘要。E20 的 L7 路线（官方包）与原生端口的兼容键相同（标志位 1、上游 githash，第 21 题），装载器不再挡住混装，所以两条路径按 E20 的规则以目录与构件清单分开。
- **陷阱**：`free_sized` 的声明冲突（E03）；关 mimalloc 后 `leanchecker-paranoid` 不存在，S 域的检查器组合不能写它。
- **规模（研究推算）**：0.2 一个小任务（GMP 移植与 L0 落地），0.3 一个小任务（一致重建与性能复核）。

**验证方法**

- 主机：`host-ref` 与 `krepi-l0` 两档的 `.olean` 头逐个读出，标志位为 1、githash 等于上游提交；交叉装载正例（官方 `.olean` 装进 krino 的构建、krino 的装进官方构建）成功，这是第 21 题的目的；标志位不同的负例（关 GMP 的对照构建）得到“incompatible header”。
- GMP：测试集在主机、QEMU 与 Pi 5 上通过；汇编档与通用 C 档在测试集与大数样例上输出逐字节相同；性能分开登记（汇编与通用 C 各一列，主机与设备各一行）。
- 许可：构件清单中的 GMP 一行列出版本、源码摘要、许可（LGPLv3）与源码提供方式；release 与镜像附许可汇总；SL23 的结论到了附上。等级：A0。

**版本落点**

照代码目录：0.2：GMP 移植与 L0 部分；0.3：库的一致重建部分。与研究推导一致。0.2 部分原名“决定与 L0 部分”，改为现名是因为大数实现已由负责人定为 GMP（krino 第 21 题，2026-12-08），0.2 要做的是 GMP 的移植、测试与许可说明。

**风险**

- GMP 的汇编在 krepi 上出错或与通用 C 结果不同（健全性问题：上游写明有缺陷的 GMP 能让 Lean 得出不健全的结果）。缓解：通用 C 对照档与测试集；con-ron 的大数实现与 GMP 无关，双检查器的合成兜住单边的大数错误（S12）。
- GMP 的许可义务与 krepi 的签名包冲突（LGPLv3 第 4 条 (e)）。缓解：Z14 首批交 krepi 的许可分析；未解决前 release 不声明设备预装合规。
- 上游把 OpenSSL 变成运行时依赖，而 krepi 的 TLS 库不是 OpenSSL。缓解：E19 的演练提前发现，经 E18 交 krepi。
- 补丁永远格式中立难以保证（第 21 题的选项文字）：某次跟进中出现必须改格式的补丁。缓解：E01 的中立性检查早发现；走计划变更，在那之前不合入。

### E06 线程、栈与线程局部存储

**功能描述**

E06 交付 Lean 运行库在 krepi 上的线程、栈与线程局部存储（TLS）配置：

- **线程。** pthreads；任务管理器的 worker 数取 `LEAN_NUM_THREADS`，否则取硬件并发数（`src/runtime/object.cpp:1106–1113`，转引调研报告）；硬件并发数经 `std::thread::hardware_concurrency()`（`src/runtime/thread.h:53`【已核实】）；`lean` 另有 `--threads` 选项（`src/util/shell.cpp`，转引调研报告）。
- **栈。** 64 位上每个线程默认预留 1 GiB 栈（`src/runtime/thread.cpp:27–28` 的 `LEAN_DEFAULT_THREAD_STACK_SIZE`【已核实】），可经环境变量 `LEAN_STACK_SIZE_KB` 改（`thread.cpp:150–160`【已核实】）与 `--tstack` 选项；主线程栈大小取 `getrlimit(RLIMIT_STACK)`（调研报告）。事实核验已更正：1 GiB 是默认值，可改。
- **TLS。** 心跳、递归深度、取消令牌、mimalloc 缓存都放在 `__thread`/`thread_local` 里；Linux 上运行库以 `-ftls-model=initial-exec` 编译（`src/CMakeLists.txt:601`、`:614`【已核实】）。
- **单线程配置的风险。** `MULTI_THREAD=OFF` 时 `lthread` 同步执行传入的函数（`thread.h:133–140`，转引调研报告），libuv 的事件循环在 `lthread` 里跑（E04），推断会卡在初始化；该配置不在官方 CI 里（调研报告）。

分 0.2 与 0.3 两部分：0.2 是 L0 程序的线程与栈；0.3 是前端、语言服务器与检查器的线程与栈。

**示例**

```text
Job 授予 2 个并行额度、内存上限 512 MiB → krino 的 worker 启动参数 LEAN_NUM_THREADS=2、LEAN_STACK_SIZE_KB=65536
→ 运行库起 2 个任务线程 + 1 个事件循环线程（0.3）+ 主线程，各预留 64 MiB 栈的虚拟地址、按需提交
```

负例一：不设 `LEAN_STACK_SIZE_KB`，进程起 6 个线程各预留 1 GiB，在 krepi 现行的 256 GiB EL0 窗口里（`koine@5e653aa1:docs/research/krepi-target/km-memory-vm.md:286`）单个进程就占 6 GiB 虚拟地址；8 个这样的进程（语言服务器加几个 worker）就占去五分之一窗口——这本身不是错误，但若 krepi 的栈预留不是按需提交，物理内存立刻耗尽，必须作为负例测。负例二：深递归的展开在 64 MiB 栈上触到软件栈深检查，报“deep recursion”，而不是进程故障（E07）。负例三：`MULTI_THREAD=OFF` 的构建在启动时挂住（预期的负例，配方拒绝）。

**理论基础**

- **按需提交。** 大的栈预留只占虚拟地址，物理页在第一次触及时由缺页提交；保护页在预留区的底端（凭已有知识，未核对）。Lean 取 1 GiB 是为深递归的展开与内核检查留余量。
- **TLS 模型。** initial-exec 模型假定 TLS 块在启动时就在静态 TLS 区里，访问只要一次相对线程指针的偏移；装载器要为启动时就装入的模块（以及之后 `dlopen` 的、用 initial-exec 的模块）预留静态 TLS 余量（Drepper，“ELF Handling For Thread-Local Storage”，凭已有知识，未核对）。L0 与 L1 都是静态链接，只有一个 TLS 块；L4 的插件（E14）才牵涉余量。
- **并行度不是配额。** Lean 的线程池大小“is not a hard limit”，为免死锁可临时超出（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:248`，已核对手册与源码）；所以 Job 的额度要按“软上限（`LEAN_NUM_THREADS`）加 krepi 的硬上限”两层给（J05）。

**实际应用**

- **FreeBSD 补丁 `thread.h`**：线程号与栈相关的 BSD 差异（FreeBSD ports `math/lean4/patch-src_runtime_thread.h`，文件存在【已核实】，内容未逐行读）。
- **NetBSD 补丁**：`gettid` 改 `pthread_self`（调研报告）。
- **krepi 的 RT05**：newlib 线程化、pthread 库与静态 TLS（0.2，代码目录 `koine@5e653aa1:plans/krepi-target-codes.md:375`）；krepi 的 LG02 写线程池大小由 PAL 给、首样例可固定为 1（`lg-language-platforms.md:379`）。
- **Python 3.13 的 `PYTHON_CPU_COUNT`、Go 1.25 的 cgroup 感知 `GOMAXPROCS`**：由外部告知并行度的同类入口（`lg-language-platforms.md:248`）。

**接口与结果**

```rust
// 研究草图：E06 给 J05 的运行库入口（krino 的 worker 在 exec 之前设置）
struct LeanRuntimeKnobs {
    num_threads: u16,          // LEAN_NUM_THREADS
    stack_size_kib: u32,       // LEAN_STACK_SIZE_KB；0 表示用默认 1 GiB
    main_stack_rlimit: u64,    // RLIMIT_STACK，经 krepi 的资源限制接口
}
```

结果：每层的推荐值表（L0、L1、L1′、L1″）、krepi 一侧的需求（按需提交、保护页、静态 TLS），进 E18。错误：线程创建失败报 `ThreadSpawnFailed { errno }`，由运行库的 IO 错误路径返回。

**前置条件**

- krepi：RT05（0.2）；KS13（语言运行时与工具链的并行度和预算继承，0.8）；KM 域的按需提交与栈布局；`getrlimit` 在 RT15（0.7）。事实核验（已采纳）。
- J05（预算到运行库入口的映射）、J06（内存预算来自实测）。

**工程要点**

- **研究的推荐**：L0 程序 `LEAN_NUM_THREADS` 取 Job 的并行额度（首样例可为 1），`LEAN_STACK_SIZE_KB` 取 8–64 MiB 的一个实测值；L1 的 `lean` 取 256 MiB 起测，按 Z01 的测量下调；不改 Lean 源码的默认值，只用环境变量与选项（零补丁）。
- **`hardware_concurrency` 的来源**：libc++ 在 POSIX 上读 `sysconf(_SC_NPROCESSORS_ONLN)`（凭已有知识，未核对）；krepi 返回物理核数时，没设 `LEAN_NUM_THREADS` 的程序会按 4 起线程池。研究的推荐：krino 的 worker 总是显式设置，不依赖它。
- **TLS**：L0、L1 静态链接、initial-exec 不改；L4 的插件在 E14 处理。
- **陷阱**：栈预留若被 krepi 当作立即提交，会把 8 GB 设备压垮；必须作为 E18 的第一批需求。
- **规模（研究推算）**：0.2、0.3 各一个小任务，主要是测量与参数。

**验证方法**

- QEMU 与 Pi 5：1、2、4 个线程的 L0 样例（与 krepi 0.4 的“1/2/4 个 worker”同一组，`koine@5e653aa1:plans/krepi-target-v0.4.md:39`）；栈预留的物理内存画像（预留前后的匿名页之差应接近触及的页数）；深递归负例。
- 主机：同一参数下的 `host-ref` 输出对照。等级：A0。

**版本落点**

照代码目录：0.2、0.3。与研究推导一致。

**风险**

- krepi 的栈与保护页布局与 Lean 的假定不同（FreeBSD 发现主线程与新线程的保护页位置不同，调研报告）。缓解：E07 的保护页测试同时覆盖主线程与新线程。
- 线程数超过 Job 额度被 krepi 拒绝创建，运行库不能优雅退化。缓解：显式设置线程数。

### E07 信号、栈溢出与故障上报

**功能描述**

Lean 运行库在 Linux 上这样处理栈溢出：为 `SIGSEGV`、`SIGBUS` 装 `SA_SIGINFO|SA_ONSTACK` 的处理器（`src/runtime/stack_overflow.cpp:106–112`【已核实】），每个线程用 `sigaltstack` 建备用信号栈（:90、:96），处理器用 `pthread_getattr_np` 取栈底（:60），判断故障地址是否落在栈下方一页的保护页里，是则打印栈溢出并中止；生成的 C 以 `-fstack-clash-protection` 编译（`src/CMakeLists.txt:206`【已核实】），保证大栈帧也会先触到保护页；另有软件的栈深检查（`stackinfo.cpp`，阈值是栈大小减 128 KiB）与内核的递归深度上限（`interrupt.cpp`）（调研报告）。回溯只在 glibc 与 macOS 上用 `backtrace()`（`object.cpp:26–30`，转引调研报告）。

E07 交付这套机制在 krepi 上的等价物，分两步：0.2 先只靠软件栈深检查（栈溢出若越过软件检查，进程以故障结束，由 Job 报告“故障”而不是“栈溢出”）；0.3 接上保护页与故障上报（krepi 的用户故障处理）。

**示例**

```text
0.2：Lean 程序 def f : Nat → Nat | 0 => 0 | n+1 => f n + 1；#eval 等价的编译程序 f 10000000
  → 软件栈深检查在阈值处抛出 → 程序以确定的退出码与“stack overflow”消息结束
0.3：同一程序但递归帧很大、越过软件检查
  → 触到保护页 → krepi 把故障投递给用户故障处理 → Lean 的处理器判定为栈溢出 → 打印并中止
  → Job 的终态是“异常退出（栈溢出）”，带消息
```

负例一（0.2 的已知限制）：越过软件检查的溢出在 0.2 上是进程故障，Job 的终态是“故障”；E17 的声明写明这一限制（LG04 的负例二“栈溢出被运行库的保护页抓住并报告”在 0.2 上不能满足，见下文版本落点）。负例二：普通的空指针解引用不在保护页里，处理器把它交回默认动作，进程以故障结束，不被误报为栈溢出。负例三：主线程与新线程的保护页位置约定不同，判定写错一侧，栈溢出被报成普通故障——测试同时覆盖两种线程。

**理论基础**

- **保护页与备用栈。** 栈溢出时原栈已不可用，信号处理必须在另一块栈上运行，所以要 `sigaltstack`；判定靠“故障地址是否在当前线程栈的保护页内”，这要知道栈的边界（`pthread_getattr_np` 是 GNU 扩展）。
- **栈碰撞保护。** 一个大于保护页的栈帧可能直接跳过保护页写到别的映射上；`-fstack-clash-protection` 让编译器按页探测，保证先触到保护页（凭已有知识，未核对）。
- **微内核上的故障投递。** krepi 没有 POSIX 信号之前，用户态故障经“上调区与用户 fault handler”投递给线程（krepi 的 KI06，0.2）；POSIX 信号层（RT12）与信号所需的上调支撑（KI14）在 0.7。

**实际应用**

- **FreeBSD 补丁 `stack_overflow.cpp`**：主线程与新线程的保护页位置约定不同，补丁同时接受两种（调研报告，已核实）。
- **Windows 分支**：栈溢出用向量化异常处理（调研报告），是非 POSIX 平台的上游先例。
- **Emscripten 分支**：栈信息用 Emscripten API（调研报告）。
- **krepi 的 LG04**：首样例的负例二写“栈溢出被运行库的保护页抓住并报告”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:342`）。

**接口与结果**

```rust
// 研究草图：E07 给 Job 与 Y 域 Y06 的退出原因分类
enum EngineFault {
    StackOverflowSoft,                 // 软件栈深检查抛出，可捕获，确定的退出码
    StackOverflowGuard,                // 保护页命中，处理器打印并中止
    Fault { addr: u64, kind: FaultKind }, // 其他故障，交回默认动作
}
```

结果：krepi 上的保护页判定实现（补丁：krepi 分支取栈边界与故障地址的方式）、负例集、给 E18 的需求（每线程保护页、备用栈或等价的故障投递栈、取栈边界的接口）。

**前置条件**

- krepi：KI06（上调区与用户 fault handler，0.2）；KI14 与 RT12（POSIX 信号，0.7）；RT05（线程与栈）；LG02（PAL 的“分配与垃圾回收和栈”一类边界，0.4）。
- E06（栈大小）；E21（负例作组件测试）。

**工程要点**

- **0.2**：零补丁或一处补丁——在 krepi 分支下不装 `SIGSEGV` 处理器（newlib 上没有信号），只依赖软件栈深检查；`-fstack-clash-protection` 照开（只需编译器支持）。
- **0.3**：若 krepi 0.7 的 POSIX 信号已到位，照 Linux 分支走，只补 `pthread_getattr_np`（由 krepi 的 C 库提供，或补丁改用 krepi 的取栈边界接口）；若 L1 先在 krepi 0.6，则补丁直接接 KI06 的用户故障处理。研究的推荐是后者的补丁做成可选的平台分支，0.7 之后删去。
- **回溯**：`backtrace()` 只在 glibc 与 macOS 上用，krepi 上先不提供，故障报告只带消息与地址。
- **陷阱**：软件栈深检查的阈值依赖“栈大小减 128 KiB”，栈大小必须是运行库确知的值（E06 的显式设置保证这一点）。
- **规模（研究推算）**：0.2 一个小任务（负例与声明），0.3 一个小到中等任务（保护页判定）。

**验证方法**

- QEMU 与 Pi 5：软件栈深负例（0.2）；保护页负例，主线程与新线程各一（0.3）；空指针负例不被误报。
- 主机：同一组负例在 `host-ref` 上的退出码与消息作对照。等级：A0。

**版本落点**

照代码目录：0.2：软件栈深部分；0.3：保护页与故障上报部分。研究推导的差别：krepi LG04 的负例二要求首样例的栈溢出“被保护页抓住并报告”；按本节，0.2 只保证软件检查范围内的报告，越过的情形是故障。若 krepi 0.4 的门要求保护页，E07 的保护页部分要提前到 0.2，前提是 KI06 在 0.2 可用。处置：落点不改；0.2 的已知限制写进 E17 的支持范围声明，并经 Z14 首批请 krepi 在 0.4 实例化之前改写 LG04 的两条负例（栈溢出只要求“不报正常退出”，数组越界改用“panic 即终止”的设置），见 Y06。krepi 不改时，保护页部分提前到 0.2（目标全集的未决事项）。

**风险**

- krepi 的用户故障处理与 Lean 的判定逻辑不兼容，补丁变大。缓解：判定逻辑本身很小（几十行），补丁只换“取栈边界”与“装处理器”两处。
- 越过软件检查的溢出在 0.2 期间被用户看到为“崩溃”。缓解：E17 声明与 Y06 的退出原因分类。

### E08 自身路径、时钟、随机数与用量等小接口

**功能描述**

E08 交付 Lean 运行库对操作系统的一组小接口在 krepi 上的落实：

- **自身路径。** `IO.appPath` 在 Linux 上读 `/proc/<pid>/exe`（`src/runtime/io.cpp:1405–1411`；研究时核对到 `:1411` 的 `snprintf(path, PATH_MAX, "/proc/%d/exe", pid)`【已核实】）；`lean` 启动时用它定位 `lib/lean`，找不到就无法初始化搜索路径（`src/Lean/Util/Path.lean:90–119`，转引调研报告）；`leanc`、服务器另认 `LEAN_SYSROOT`（语言服务器找 worker 先取 `IO.appPath`，再看 `LEAN_SYSROOT` 与 `LEAN_WORKER_PATH`，`src/Lean/Server/Watchdog.lean:1663–1670`【已核实】）。调研报告指出 `LEAN_SYSROOT` 不足以覆盖 `lean` 自己的初始化（`getBuildDir` 只看 `IO.appDir`）。
- **随机数。** Linux 读 `/dev/urandom`（`io.cpp:877–928`【已核实】）；`Std.Internal.UV` 另有 `uv_random`。
- **时钟与时区。** `std::chrono` 的 `steady_clock` 与 `system_clock`（运行库 34 处【已核实】）；`uv_hrtime`；`Std.Time` 的时区数据读 `TZ`、`/etc/localtime` 与 zoneinfo 目录（调研报告）。
- **资源限制。** 主线程栈取 `getrlimit(RLIMIT_STACK)`（E06）。
- **用量轮询。** `--memory` 的限额靠轮询：先 `getrusage` 的峰值常驻内存（`src/runtime/memory.cpp:79`），再读 `/proc/self/statm`（:97）【已核实】。
- **系统信息。** `uv_os_*`、`uv_cpu_info`、`uv_get_total_memory`、`uv_uptime`、`uv_exepath`（经 libuv，E04 的 0.3 部分）。

分 0.2（L0 程序会用到的：随机数、时钟、标准流之外的小接口）与 0.3（`lean` 本身要的：自身路径、`getrlimit`、用量轮询、时区）。

**示例**

```text
0.3：设备上 lean Foo.lean
  → 运行库要 IO.appPath 定位 /<安装前缀>/lib/lean
  → krepi 分支的补丁改为读 krepi 提供的“本进程映像路径”接口（或装载器写进 auxv 的路径）
  → 搜索路径正确，import Init 成功
--memory=2048 的 lean 进程 → 运行库每次轮询读 krepi 的用量接口 → 超过即抛“out of memory”的 Lean 错误
```

负例一：`IO.appPath` 返回空或错，`lean` 启动即失败“could not find Lean installation”一类（措辞未核实），E21 的启动测试必须覆盖。负例二：`/dev/urandom` 不可用时，`IO.getRandomBytes` 返回类型化的 IO 错误（`io.cpp:879` 的 `decode_io_error`【已核实】），不是崩溃。负例三：`--memory` 的轮询在 krepi 上读不到用量，限额静默失效——必须作为负例测，并在 E17 声明“`--memory` 只是软限额，硬限额在 krepi 的 Job”。

**理论基础**

- **自身路径的来源。** 进程自身映像的路径在 Linux 上由内核经 procfs 给出，在 BSD 上经 sysctl 或 procfs，在没有伪文件系统的系统上通常由装载器在启动时传入（如 ELF 的辅助向量 `AT_EXECFN`）（凭已有知识，未核对）。
- **单调时钟与墙钟。** 超时与心跳要单调时钟；`system_clock` 要墙钟；krepi 的熵与挂钟由 RT08（0.2）接入运行时。
- **软限额与硬限额。** 运行库的 `--memory` 是轮询的软限额，`maxHeartbeats` 是确定性的逻辑预算，都不是操作系统强制的（调研报告）；硬限额在 krepi 的 Job（AP06）。

**实际应用**

- **FreeBSD**：`IO.appPath` 改读 `/proc/<pid>/file`，并要求挂载 procfs（“build Lean requires /proc to be mounted”，FreeBSD ports `math/lean4/Makefile:78`【已核实】）；`patch-src_runtime_io.cpp` 存在【已核实】。
- **NetBSD**：同类补丁在 `process.cpp` 与 CMake（调研报告）。
- **OpenBSD**：2021 年 Lean 4 因找不到 `/proc` 而构建失败（检索摘要，调研报告）。
- **Windows 分支**：随机数用 `BCryptGenRandom`（调研报告），是非 POSIX 来源的上游先例。

**接口与结果**

```rust
// 研究草图：E08 给 E18 的小接口清单（每项写 Lean 用法、Linux 来源、krepi 候选、所在层）
struct SmallInterface { name: &'static str, lean_use: &'static str, linux: &'static str,
                        krepi_candidate: &'static str, layer: Layer, patch: Option<u16> }
// 例：("self_exe_path", "IO.appPath → lib/lean", "/proc/<pid>/exe", "装载器传入的映像路径", L1, Some(5))
```

结果：清单、krepi 分支的补丁（自身路径、用量轮询各一处）、负例。

**前置条件**

- krepi：RT08（熵与挂钟，0.2，即 krepi 0.2「线程化运行时、熵与挂钟」）；RT15（用户身份、资源限制与进程自省，0.7）；RT18（文件、映射、locale 与时间语义的库一侧，0.7）；时区数据随只读映像（0.5 起，LG05 的工程要点）；LG02 的 PAL“时间与随机”一类边界。
- E04（`uv_os_*` 一组随事件循环部分）；E06（`getrlimit`）。

**工程要点**

- **研究的推荐**：自身路径做成一个最小补丁：krepi 分支下 `IO.appPath` 先读 krepi 的“本进程映像路径”接口，没有时读 `LEAN_SYSROOT` 拼 `bin/lean`——这样同一补丁在 krepi 0.6 与 0.7 都能用；补丁可上游化（与 FreeBSD 的分支同形）。
- **用量轮询**：krepi 分支读 krepi 的进程用量接口；没有时 `--memory` 声明为不可用，Job 的硬限额照常。
- **时区**：krepi 上的 zoneinfo 路径由镜像配方定（krepi 交付），krino 只要求 `TZ` 与一个路径约定。
- **陷阱**：`IO.appPath` 失败会让 `lean` 在初始化时就停，错误信息不指向原因；E21 的启动测试要先于其他测试。
- **规模（研究推算）**：0.2、0.3 各一个小任务。

**验证方法**

- QEMU 与 Pi 5：每个小接口一个 Lean 样例（正例与负例），输出与 `host-ref` 的格式一致（数值本身因时间、随机而不同，只比形态）；`lean` 的启动测试；`--memory` 负例。等级：A0。

**版本落点**

照代码目录：0.2、0.3。与研究推导一致。

**风险**

- krepi 在 0.6 没有“本进程映像路径”接口，`lean` 只能靠 `LEAN_SYSROOT`，而 `getBuildDir` 只看 `IO.appDir`。缓解：补丁覆盖这一点；经 E18 首批需求提出。
- 时区数据缺失导致 `Std.Time` 的测试失败。缓解：E17 声明，镜像配方补齐。

### E09 .olean 映射与用户地址空间

**功能描述**

Lean 的 `.olean` 是运行时对象的紧缩转储，为了零拷贝装载与多进程共享，按文件头记的基址映射回内存。E09 交付这条路径在 krepi 上的需求与设备落实：

- **机制**【已核实】：写 `.olean` 时，基址由模块名的哈希对 `0x7f0000000000` 取模、再按 64 KiB 对齐得出（`lean4@611c117b:src/library/module.cpp:273`、`:288–294`），写进文件头；装载时以 `mmap(base, size, PROT_READ|PROT_WRITE, MAP_PRIVATE|MAP_FIXED_NOREPLACE, fd, 0)` 映射（:528–535），没落在基址就 `munmap`，退回 `malloc` 整个文件、`read` 进来并修正指针（:536–560）。源码注释写明“an overlapping/non-compatible base address does not prevent the module from being imported, merely from using `mmap` for that”（:283–284）。所以放不到基址的后果是内存与装载时间变差，不是装载失败（事实核验）。映射是私有、可写的（v3 快照还要改写映射里的指针，:504 一带的注释），所以页是写时复制的。
- **地址范围**：取模的上界 `0x7f0000000000` 约 127 TiB，约 2^47；研究时读官方包的两个文件头，`Init.olean` 的基址是 `0x3c8b30c0000`（约 3.8 TiB），`Init/Prelude.olean` 是 `0x31fc9d500000`（约 50 TiB）【已核实】，两者都远在 39 位地址空间（512 GiB）之外。
- **规模**：`lib/lean` 下 2,591 个模块，其中四个库 2,584 个（Init 668、Std 499、Lean 1,252、Lake 165），另 7 个是工具模块（LakeMain、LeanChecker、LeanExport 三个、LeanIR、Leanc，事实核验的更正）；三部分合计 `Init` 349.0 MiB、`Std` 276.0 MiB、`Lean` 978.0 MiB、`Lake` 85.3 MiB（研究时按官方包清单求和，`.olean`、`.olean.private`、`.olean.server` 三部分，不含 `.ir` 与 `.ilean`【已核实】）。v4.36.0 读模块时把现有的三部分都映射进来（`src/Lean/Environment.lean:2443–2456`，转引调研报告）。
- **krepi 的现状**：进程在 EL0 的页落在 39 位区域里的 256 GiB 窗口，VM 窗口只有其中 1 GiB 的一格，放大窗口要重排布局契约（`koine@5e653aa1:docs/research/krepi-target/km-memory-vm.md:286`）；KM02「容量重定与大内存布局」在 0.2 做容量格式与页表池的结构修改、在 0.8 做原生矩阵之前的取值重定（`koine@5e653aa1:plans/krepi-target-codes.md:558`）；km 研究自己写“基址的取值范围若超出窗口，别处生成的缓存在 krepi 上一个也放不到请求的地址”（`km-memory-vm.md:782`）。

分两部分：0.1 交需求（给 krepi 0.2 实例化之前的 KM02 结构修改）；0.3 在设备上落实（映射命中率与退回代价的实测）。

**示例**

```text
需求 v1 的一行：Lean 进程需要“按提示地址映射、地址被占则失败而不覆盖”的文件后备私有映射，
  提示地址分布在 [0, 0x7f0000000000) 内、64 KiB 对齐；失败时 Lean 自行退回私有内存
设备上（0.3），krepi 窗口仍为 256 GiB：
  按均匀哈希估算，256 GiB / 127 TiB ≈ 0.2%，2,584 个库模块中约 5 个能落到基址
  → 一个只 import Init 的 lean 进程，Init 的三部分约 349 MiB 几乎全部变成私有匿名内存
  → 语言服务器开 3 个文件就是 3 份（推断，按“三部分全映射”的读法）
```

负例一：krepi 的映射在地址被占时静默覆盖原映射（没有 `MAP_FIXED_NOREPLACE` 语义），Lean 把 `.olean` 映射到别的东西上面，进程随后损坏——这是必须拒绝的语义，不是性能问题。负例二：krepi 忽略提示地址、返回别处的地址，Lean 的后检查（`buffer == base_addr`）发现不符，`munmap` 后退回，正确但慢。负例三：关掉 `MMAP`（构建选项，`src/CMakeLists.txt:100`【已核实】）作过渡，全部走 `malloc`+`read`，正确但没有共享。

**理论基础**

- **基于位置的序列化。** `.olean` 把对象图按指针原样落盘，只要映射在同一基址，指针无需修正；这是“零拷贝装载”的来源，代价是依赖地址空间布局（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:902` 所引手册“thus the file can be directly memory-mapped”）。
- **页缓存共享。** 多个进程以私有方式映射同一文件，未写的页共享同一物理页；所以“几 GB”的 Mathlib 导入主要是可回收的文件页（调研报告推断，2023 年 Zulip 帖子：打开第二个同样导入的文件内存不翻倍，已核实原帖）。退回路径把这些页变成每进程私有的匿名内存，既不共享也不可回收。
- **概率估算。** 基址近似均匀分布在约 127 TiB 内，任意一个固定大小 W 的窗口容纳的比例约为 W / 127 TiB；W = 256 GiB 时约 0.20%，W = 512 GiB（39 位）时约 0.39%，W = 1 TiB 时约 0.79%（事实核验更正规划草案的“1 TiB 可提示窗口”时用的就是这个比例）【推断，依 module.cpp:288–294】。

**实际应用**

- **Raspberry Pi 官方内核**：Pi 5 专用的 `kernel_2712`（16 KiB 页）是 47 位用户虚拟地址，4 KiB 页的 `kernel8`（`bcm2711_defconfig`）是 39 位（调研报告，已核实 raspberrypi/linux `rpi-6.18.y`）。在 Linux 上做参考测量时两个内核要对照测（Z01 的地址空间对照）。
- **Windows 分支**：用 `MapViewOfFileEx` 映射到基址，对齐取 64 KiB 的分配粒度（`module.cpp:271–273` 的注释【已核实】）。64 KiB 对齐因此兼容 4、16、64 KiB 页。
- **Lean FRO 2024 讲稿**：零拷贝映射让导入 Mathlib 的分配从 4.6 GB 降到 243 MB（检索摘要，讲稿 PDF 访问 404，调研报告）。
- **Go 在 Windows 上的提示地址做法**：先按地址预留、失败再给 0（`km-memory-vm.md:782` 所引）。

**接口与结果**

```rust
// 研究草图：E09 给 E18 与 krepi KM02 的映射需求
struct OleanMappingNeed {
    hint_range: core::ops::Range<u64>,   // 0 .. 0x7f00_0000_0000
    align: u64,                          // 64 KiB
    semantics: MapSemantics,             // PrivateFileBacked { fixed_noreplace: true, writable_cow: true }
    reclaimable: bool,                   // 文件页在内存紧张时可回收
    shared_across_processes: bool,       // 同一文件的未写页共享
}
// E09 在设备上的测量结果（交 Z01 与 J06）
struct MappingReport { modules: u32, hits: u32, fallback_bytes: u64, file_pages: u64, anon_pages: u64 }
```

**前置条件**

- krepi：KM02（0.2 的结构修改、0.8 的取值重定）；KM08（文件后备对象与 EL0 pager 协议，0.4）；KM09（文件后备页的回收，0.4、0.6）；KM11（映射语义集合，0.4、0.7、0.9）；KM24（内存画像）。
- 负责人已定（krino 第 20 题，2026-12-08）：随首批需求请 krepi 提供 ≥47 位用户地址空间，作 KM02 重排的输入；选项文字写明“不动 .olean 格式，内存不成倍增长”。负责人已定（krino 第 21 题）：补丁只能格式中立，改基址取法的补丁不允许。
- Z01 的地址空间对照（39 位与 47 位）；规划草案的基址探针（读 `.olean` 头的基址，算落在窗口内的比例，模拟各路线）。
- J06（内存预算来自实测）。

**工程要点**

- **路线（负责人已定，krino 第 20 题，2026-12-08）**：(a) 随 Z14 首批请 krepi 在 KM02 的重排里为 Lean 进程提供 ≥47 位用户地址空间，即覆盖 `[0, 0x7f0000000000)` 的提示范围，并支持“提示地址被占则失败、不覆盖”；这是 KM02 重排的输入，krepi 怎样排由 krepi 定。(c) 在 krepi 提供之前，退回路径照常工作（`MMAP=ON` 而放不到基址的模块退回 `malloc`），或整体关 `MMAP` 过渡；`MMAP` 不是格式选项（`CMakeLists.txt:25–30` 不列它），两者都与第 21 题相容，代价是内存，按 J06 实测。第 21 题之前研究列的 (b)（krino 打补丁把基址的取模上界改成 krepi 的窗口）改变 `.olean` 头与布局，违反第 21 题的中立规则，不再作备选；只在 krepi 不提供 ≥47 位、且退回路径的内存超出预算时，经计划变更重议。基址探针的测量仍做，给 krepi 的需求附 (a) 与 (c) 的内存与命中率数字。
- **被排除的 (b) 的细节（留作计划变更时的参考）**：补丁只改 `module.cpp:293` 一行的取模上界与一个基准偏移，但它改变每个 `.olean` 的基址，官方 `.olean` 与端口的不再同布局，第 21 题要的“复用官方缓存”随之失去。
- **测量**：每个 `lean` 进程记“模块数、命中数、退回字节数、文件页、匿名页”（Z01）；在 Linux 上用 `kernel_2712` 与 `kernel8` 对照，在 krepi 上与 Linux 对照。
- **陷阱**：krepi 若把私有可写的文件映射实现为“立即复制整页”，共享就没有了，命中也无用；需求里要写“写时复制”。
- **规模（研究推算）**：0.1 一个小任务（需求与 基址探针的主机部分），0.3 一个中等任务（设备测量与选定的路线）。

**验证方法**

- 主机：基址探针——从官方包与 krino 构建的 `.olean` 读出全部基址，统计落在给定窗口内的比例与相互重叠；在 Linux `kernel_2712` 与 `kernel8` 上各跑一次 `import Init`、`import Lean` 的内存画像（Z01 的导入与地址空间对照两项）。
- QEMU 与 Pi 5（0.3）：命中率、退回字节数、两个进程导入同一模块时的匿名页与文件页；负例：地址被占时不覆盖。等级：A0（krepi 一侧的映射语义是 A3，在 krepi）。

**版本落点**

照代码目录：0.1：需求部分；0.3：设备部分。研究推导的差别：“L1 可先在 krepi 0.6”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08），而 krepi 的 KM02 取值重定在 0.8；若 krepi 在 0.6、0.7 之前没有按第 20 题的请求放大窗口，0.3（以及 krepi 0.6 上的 L1）只能走退回路径（路线 (b) 已被第 21 题排除），内存代价见示例，作为 E17 的已知限制。

**风险**

- krepi 的窗口不放大，L1 与语言服务器在 8 GB 设备上被私有内存吃满（三份规划草案都列为高风险）。缓解：第 20 题已定随首批请 krepi 提供 ≥47 位；基址探针的数字先行；在那之前按退回路径的实测定预算（J06），超出时经计划变更重议路线 (b)（第 21 题）。
- krepi 只能部分放大（例如 1 TiB 的窗口），大多数模块仍走退回路径（1 TiB 只容纳约 0.8%，事实核验）。缓解：需求写明 47 位的理由与 基址探针的数字，不接受“放大一点”当作满足。
- 退回路径的代价被低估。缓解：J06 的预算按实测的匿名页定。

### E10 IR 解释器的符号查找

**功能描述**

Lean 的 IR 解释器执行编译器的 λRC IR；遇到同名的已编译函数时切到原生代码（`interpreter.prefer_native`，默认真），调 `@[extern]` 函数也只能经已编译的代码。它找已编译代码的办法是在当前进程里按改编后的符号名查找：`dlsym(RTLD_DEFAULT, sym)`（`lean4@611c117b:src/library/ir_interpreter.cpp:361`【已核实】；设计说明在同文件 :1–28，“checking for the mangled symbol via dlsym/GetProcAddress”，:24【已核实】）。Linux 上为此以 `-rdynamic` 链接可执行文件（`src/CMakeLists.txt:640`【已核实】）。

用到解释器的场合：同一项目里刚定义、尚未编成原生代码的宏、展开器、策略与 `#eval`；导入模块的 `initialize` 代码（未预编译时）；`lean --run`（调研报告，转引参考手册）。所以连“只有前端、内核与解释器”的最小 `lean`（L1）也需要对自身做符号查找。

E10 交付没有动态装载器时的替代：在链接期生成一张“符号名 → 地址”的表，补丁让解释器在 krepi 分支下查这张表。规模【已核实，研究时统计】：官方 `libleanshared.so` 导出 235,771 个已定义的动态符号，其中 229,125 个是 Lean 的改编名（`l_`、`lp_`、`_init_l_`、`initialize_` 开头），94,633 个是 `_boxed` 版本；`libLake_shared.so` 另有 15,481 个。

**示例**

```text
设备上 lean --run Main.lean，Main 调 IO.println（已编译在 libInit 里）
  → 解释器查 "l_IO_println___boxed"（示意）→ 链接期表中二分查找命中 → 调原生函数
#eval (myFun 3)，myFun 在本文件中定义 → 表中查不到 → 走 IR 解释
```

负例一：表里漏了某个 `@[extern]` 实现的符号，`#eval` 调它时报“could not find native implementation”一类错误（措辞未核实），不是崩溃；E21 用核心库里的 `@[extern]` 清单逐个核对。负例二：表与可执行文件不是同一次链接的产物（地址错位），第一个调用就崩溃——构建检查必须比对表与可执行文件的构建标识。负例三：把表做成运行时可写，PF-K 一类进程里被篡改——表放在只读段。

**理论基础**

- **解释器与原生代码混合执行。** 解释器以“装箱”版本作统一的调用约定，避免运行时生成代码（“without runtime code generation”，调研报告转引 `ir_interpreter.cpp` 的设计说明）；这使它可以在不持可执行内存权的进程里运行，只要所需的原生函数都在映像里（调研报告）。
- **静态符号表。** 静态链接的程序没有 `.dynsym` 可查；常见做法是两遍链接：第一遍链出可执行文件，取其符号表生成一个排好序的 C 数组，第二遍把数组链进去（地址由链接器解析为重定位），查找用二分（凭已有知识，未核对；Emscripten 的 `MAIN_MODULE=2` 是另一种“声明要导出的符号”的做法，调研报告）。

**实际应用**

- **Emscripten 分支**：`dlsym` 靠 `MAIN_MODULE=2`（调研报告，已核实）。
- **Windows 分支**：`GetProcAddress`；共享库因 DLL 符号上限拆成三段（调研报告，已核实）。
- **Lake 的 `supportInterpreter`**：`lean_exe` 设它为真时在 Linux 上以 `-rdynamic` 链接，好让可执行文件里运行前端（调研报告，转引手册）。
- **krepi 的 LG21**：运行时生成代码与执行权的处置表把“Lean 的动态插件”列在内（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1282`）；解释器本身不生成代码，不在那张表的“生成代码者”里【推断】。

**接口与结果**

```rust
// 研究草图：链接期生成的表（C 侧是只读数组）
#[repr(C)] struct SymEntry { name: *const u8, name_len: u32, addr: *const () }
// 生成器：读第一遍链接产物的符号表，筛选 Lean 改编名与 @[extern] 实现，按名排序
struct SymtabManifest { exe_build_id: [u8; 20], entries: u32, filter: SymFilter }
```

结果：生成器（xtask 子命令）、解释器补丁（krepi 分支下先查表）、表的覆盖检查。错误：表与可执行文件的构建标识不符时拒绝启动。

**前置条件**

- krepi：LG14（原生 Lean 工具链，0.8；分工见 E01）；LG21（0.8）；动态装载器 RT17（0.7）——有了它之后可以改回 `dlsym`（L4 的形态，E14）。
- Y 域 Y02（IR 解释执行作为一种运行方式的语义）。

**工程要点**

- **筛选**：只放解释器会查的名字（Lean 改编名的装箱版本与 `@[extern]` 的实现名），不放 libc++、libuv 的符号；装箱版本约 9.5 万个（按官方包的统计），表的字符串加指针估计十几 MiB【推断】，要实测。
- **研究的推荐**：L1 在 krepi 0.6（无动态装载）上用表；0.7 之后若 `lean` 改为动态链接的形态（E14），解释器恢复 `dlsym`，表作为静态构建的选项保留。
- **补丁**：只改 `ir_interpreter.cpp:341–362` 的查找函数一处，加一个平台分支；可上游化的写法是“若定义了链接期表的弱符号就先查它”。
- **陷阱**：链接器的死代码消除会删掉没被引用的函数，而解释器要的恰恰是“可能被引用”的函数；第一遍链接要保留所有 Lean 导出符号（`--export-dynamic` 的等价或 `--undefined` 列表）。
- **规模（研究推算）**：0.3 一个中等任务。

**验证方法**

- 主机：生成器对 `host-ref` 档的动态构建与静态构建各生成一次，表的内容与 `.dynsym` 中同类符号的集合相等；覆盖检查：核心库的 `@[extern]` 清单全在表里。
- QEMU 与 Pi 5：`lean --run` 与 `#eval` 的样例，调到原生函数与走解释各一；负例：缺符号、表与映像不符。等级：A0。

**版本落点**

照代码目录：0.3。与研究推导一致。

**风险**

- 表太大，静态 `lean` 的映像与内存都增大。缓解：筛选；按需只放装箱版本。
- 上游改动符号改编规则，生成器失效。缓解：E19 的月度演练跑覆盖检查。

### E11 设备上的前端与内核

**功能描述**

E11 交付 L1：设备上的 `lean` 可执行文件，在设备上完成解析、展开（含策略执行）、内核检查，写出 `.olean` 与 `.ilean`，执行 `#eval` 与 `lean --run`；核心库的 `.olean` 由主机按同一补丁序列与同一配置（E02 的 `krepi-l1` 档）生成，随构件安装到设备上。范围页的“Elaboration”一行要求“Parsing, elaboration and tactic execution on the device, from the source and its fixed dependencies”，并写“Elaboration is reported as its own result; finishing it is not an independent proof check”（krino 范围页 :63）；所以 E11 只交前端与前端进程里的内核，不交独立检查（E13）。

E11 是 E03–E10 在 L1 上的汇合：完整切片的 C++（E03）、libuv 的处置（E04）、一致重建的库（E05）、线程与栈（E06）、栈溢出（E07）、自身路径与用量（E08）、`.olean` 映射（E09）与解释器的符号表（E10）。`lean` 的命令行（`--run`、`-o`、`-i`、`-c`、`--memory`、`--timeout`、`--json`、`--deps` 等，`src/util/shell.cpp:160–191`，转引调研报告）照上游，不另设。

负责人已定（krino 第 5 题）：L1 在 0.3（配 krepi 0.7）；“L1 可先在 krepi 0.6”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。

**示例**

```text
设备上（krepi 0.6 或 0.7 的开发镜像）：
  lean Hello.lean -o Hello.olean -i Hello.ilean
    Hello.lean：theorem t (n : Nat) : n + 0 = n := by simp；#eval (2^100 : Nat)
  → 退出码 0，诊断为空，#eval 输出 1267650600228229401496703205376
  → Hello.olean 的头：标志位与 githash 等于设备上核心库的值
lean --run Main.lean（打印 "hello"）→ 解释执行（E10），输出 hello
```

负例一：源文件有类型错误，诊断带文件、行列，`lean` 以非零退出（诊断的字节区间换算在 G 域）。负例二：`Hello.olean` 被截断一个字节，再次 `import Hello` 时报“failed to read file …”（`module.cpp:484–488` 的读失败路径【已核实】），不是进程故障（LG14 的负例二）。负例三：设备上的 `lean` 能跑，不能写成“设备上支持 Lean”：E17 的声明写的是 L1 的范围，Lake、本机编译与插件不在内（krino 范围页 :124–:125）。

**理论基础**

- **前端与内核的关系。** Lean 的前端在同一进程里展开并逐个定义调用内核（`addDecl`）；默认并行展开（`Elab.async` 默认真，`src/Lean/Elab/Frontend.lean:291–292`，转引调研报告）。这是范围页说的“阶段合并”（:117–:119），所以展开完成不是独立检查（S 域另用导出与双检查器）。
- **主机生成的库在设备上用。** 同一补丁序列、同一配置、同为 aarch64 小端 64 位时，主机产出的 `.olean` 在设备上可装载（调研报告推断）；krino 的配方以构件清单（补丁序列摘要、配置档、sysroot 与 GMP 的摘要）与标志位保证“同一构建”（E01、E05）；githash 照第 21 题保留上游值，区分不了构建。范围页把“主机预编译”列为不代替本地链（:120–:122），核心库的 `.olean` 是工具链的一部分、不是用户的工作，研究的读法是它属于“工具链分发”而不是“预编译用户结果”【推断】；用户自己的模块在设备上展开（Y10 写主机交叉编译不作 CAP-21 的证据）。

**实际应用**

- **官方 aarch64 Linux 发行**：`bin/lean` 很小，主体在 `libleanshared.so`（249.7 MiB，带调试信息）与 `libInit_shared.so`（调研报告，已核实）。krepi 0.6 上没有动态装载器，研究的推荐是静态 `lean`；大小【未知】，要测（剥离后的大小是 Z02 的存储预算输入）。
- **FreeBSD 的原生构建**：4.36.0 测试 4,568 个中 2 个失败（FreeBSD ports `math/lean4/Makefile:130`【已核实】）——展开、内核与解释器在一个非 Linux 的 POSIX 系统上可以几乎全过。
- **Lean 4 web editor、VS Code 扩展**：都在服务端运行同一个 `lean`；设备上本地运行是 casξ 的要求（范围页 :120–:127）。

**接口与结果**

```rust
// 研究草图：E11 交给 J 域与 G 域的是一个可执行文件与它的调用约定
struct LeanFrontendInvocation {
    exe: PathBuf, sysroot: PathBuf,           // 安装前缀；LEAN_SYSROOT
    args: Vec<String>,                         // 照上游命令行
    knobs: LeanRuntimeKnobs,                   // E06
    search_path: Vec<PathBuf>,                 // LEAN_PATH：核心库与依赖
}
struct LeanFrontendOutcome { exit: ExitReason, stdout: Bounded, stderr: Bounded, olean: Option<Digest>, ilean: Option<Digest> }
```

**前置条件**

- 负责人已定（krino 第 5 题）：L1 在 krino 0.3（配 krepi 0.7）；“可先在 krepi 0.6”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。
- krepi：可写存储（「存储栈」在 0.6，写 `.olean`）；KM08、KM09、KM11（映射，0.4 起）；KM02（地址空间，E09）；KI06（用户故障，0.2）；RT05（线程）；LG14（0.8，分工见 E01）；CAP-21。
- E03–E10、E02 的 `krepi-l1` 档、E21 的前端子集。

**工程要点**

- **两种落地**：krepi 0.6 上的静态 `lean`（newlib、无动态装载、E10 的表、E04 的补丁路线）；krepi 0.7 上可换动态形态（glibc、`dlopen`，为 E14 铺路）。研究的推荐：0.3 先做静态形态，因为它的前提最少、与 L0 同一条链；动态形态随 E14。
- **安装布局**：`<前缀>/bin/lean`、`<前缀>/lib/lean/`（核心库三部分加 `.ilean`、`.ir`），照上游布局，`IO.appPath` 的补丁（E08）据此定位。核心库 `.olean` 部分约 1.7 GiB（三部分），加 `.ir` 373 MiB、`.ilean` 86 MiB（调研报告）；`.olean.private` 是否都要随设备分发（只有用私有级导入时才用）是 W15 的存储问题。
- **并行展开**：`Elab.async` 默认真，线程数按 E06 的显式设置。
- **规模（研究推算）**：0.3 一个大任务（汇合与设备上的 E21 前端子集），可拆为“静态 lean 能启动并 import Init”与“前端子集通过”两步。

**验证方法**

- 主机：`krepi-l1` 档的 `lean` 在 QEMU 上跑 E21 的前端子集；`host-ref` 档作输出对照。
- QEMU 与 Pi 5：上面的正例与三个负例；内存画像（文件页与匿名页分列，E09 的映射报告）；`#eval` 与 `--run` 各一组。
- 设备上的结果只作 krino 的组件证据；krepi 0.8 门第 2 项的 CAP-21 原生路径收据由 krepi 的联合测试取得（Z09）。等级：A0。

**版本落点**

照代码目录：0.3。研究推导的差别：按负责人已定的第 5 题展开（krino 第 19 题，2026-12-08）“L1 可先在 krepi 0.6”，按本节，0.6 上的 L1 要靠补丁路线（E04）、链接期符号表（E10）与软件栈深检查（E07），并受 E09 的地址空间限制；L1 的设备证据在 krepi 0.6 只能是开发镜像上的组件证据，见共用约定的分歧一节。

**风险**

- 静态 `lean` 过大（几百 MiB），装不进镜像或启动慢。缓解：剥离、测量、必要时改动态形态。
- 主机生成的核心库与设备上的 `lean` 不是同一构建（补丁序列或配置不同）。githash 都等于上游（第 21 题），装载器只在标志位不同时拒绝，别的不一致发现不了。缓解：配方把两者放在同一构件清单里，安装时按清单摘要核对。
- 被读成“设备支持 Lean”。缓解：E17。

### E12 设备上的语言服务器

**功能描述**

E12 交付 L1′：设备上的 `lean --server`，即 watchdog 进程加“每个打开的文件一个 `lean --worker` 子进程”的结构（`src/Lean/Server/README.md:27–40`，转引调研报告）。上游的实现要点【已核实处注明】：

- watchdog 用 `IO.Process.spawn` 起 `lean --worker <args> <uri>`，标准输入输出为管道、标准错误直通（`Watchdog.lean:80–85`、`:844–845`，转引调研报告）；worker 路径先取 `IO.appPath`，再看 `LEAN_SYSROOT`（`<sysroot>/bin/lean`）与 `LEAN_WORKER_PATH`（`Watchdog.lean:1663–1670`【已核实】）。
- `IO.Process.spawn` 在运行库里是 `fork` 加 `execvp`，子进程里 `clearenv`、`setenv`、`chdir`、`setsid`、`dup2`（`src/runtime/process.cpp:440–515`，其中 `fork` 在 :453、`clearenv` 在 :460、`setsid` 在 :506–507【已核实】）；不经 libuv（E04）。
- worker 打开文件时调 `lake setup-file` 现场编译依赖并取得搜索路径（`src/Lean/Server/FileWorker/SetupFile.lean:71–80`【已核实】）；lake 的路径由 `Lean.determineLakePath` 决定：先看环境变量 `LAKE`，再看 `LEAN_SYSROOT/bin/lake`，否则取 `IO.appDir/lake`（`src/Lean/Util/LakePath.lean:14–21`【已核实】）；lake 的路径不存在时，worker 按“没有 lakefile”处理（`SetupFile.lean:78–80`【已核实】）。
- 服务器只在多线程构建里有（`--server`、`--worker` 只在 `LEAN_MULTI_THREAD` 下存在，`src/util/shell.cpp:180–185`，转引调研报告）。
- 多个 worker 导入同样的模块时，经页缓存共享 `.olean` 页（调研报告）——前提是 E09 的映射命中。

E12 只交引擎一侧：让这套进程结构在 krepi 上能运行。取结果的通道选哪种（语言服务器、前端 API 还是 REPL）是 G 域 G08 的事，增量展开与作业粒度是 G09，作业的权限是 J 域。

**示例**

```text
设备上（krepi 0.7）：krino 的 PF-C worker 以 LAKE=/nonexistent 起 lean --server
  → 客户端 didOpen A.lean（只 import Init）→ watchdog posix_spawn 一个 lean --worker
  → worker 调 determineLakePath → 路径不存在 → noLakefile → 按核心库搜索路径展开
  → publishDiagnostics 带文档版本 3；编辑到版本 4 → 旧请求被取消、版本 3 的诊断在出口被丢弃
```

负例一：worker 在 PF-C 里自行调 `lake setup-file` 执行 lakefile 与构建脚本，越过了“依赖解析与构建是单独的作业”（krino 范围页 :85–:89 的分权）；E12 的配置让 `LAKE` 指向不存在的路径或 krino 的替身，替身只返回预先由单独作业算好的搜索路径，不执行代码。负例二：`fork` 在多线程进程里分配内存后死锁（NetBSD 补丁与上游 issue lean4#14587 就是这个，调研报告）——补丁改用 `posix_spawn`。负例三：worker 因展开中的原生循环不响应取消，watchdog 只能杀进程；J 域的停止先请求取消、超限再结束 worker（范围页 :69）。

**理论基础**

- **一个文件一个进程。** README 给的理由：一个 worker 的损坏不影响整个服务器；导入模块的紧缩区域不受引用计数回收，只能“nuke and restart the worker process”来释放（调研报告）。这与 casξ 的“隔离 worker”同构。
- **`posix_spawn` 与 `fork`。** 在多线程进程里 `fork` 之后只能调用 async-signal-safe 的函数，`setenv`、`chdir`、写 `std::cerr` 都不是；`posix_spawn` 把环境、工作目录、文件描述符与会话的设置作为属性交给系统一次完成，没有这个问题，也不要求系统有廉价的 `fork`（凭已有知识，未核对 POSIX 条文；NetBSD 补丁“在 fork 之前构造好环境”是同一问题的局部修法，调研报告）。
- **协作取消。** `IO.CancelToken` 存进线程局部变量，`check_interrupted()` 在热路径上检查（`src/runtime/interrupt.cpp:62–99`，转引调研报告）；不调用检查点的原生代码取消不了。

**实际应用**

- **VS Code Lean 扩展与 infoview**：客户端起 `lake serve` 或 `lean --server`，infoview 经 RPC 取目标（kosmo 的 C12 研究所引，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1099`）；设备上没有 VS Code，客户端是 krino 自己（G 域）。
- **Isabelle/PIDE**：证明器在后台持续处理文档的各个版本，前端只显示与当前版本相符的结果（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1092` 所引，检索摘要）；Lean 的 worker 在出口丢弃旧版本的诊断（`FileWorker.lean:498–527`，转引调研报告）。
- **上游 `lake check`、`lake comparator`**：把默认内核放在“a privilege separated process”中（lean4#15055，调研报告，已核实）——上游自己也在把展开与检查分进程。

**接口与结果**

```rust
// 研究草图：E12 交给 G08、J 域的是进程结构与它对平台的要求
struct ServerProcessModel {
    watchdog: LeanFrontendInvocation,           // lean --server
    worker_path: WorkerPath,                    // AppPath | Sysroot | Explicit(LEAN_WORKER_PATH)
    lake: LakeSetup,                            // Disabled | Shim { precomputed: SetupResult } | Real
    spawn: SpawnImpl,                           // ForkExec | PosixSpawn（补丁）
}
```

**前置条件**

- krepi 0.7「服务层（进程服务、装载器、PTY、管道）」：RT14（fork、`posix_spawn` 与 exec，0.7）、RT11（描述符表与多路等待，0.7）、RT13（环境进程服务，0.7）；`waitpid`、`kill`、进程组。
- E11（`lean` 本身）、E09（多进程共享映射）、E04 的 0.3 部分（事件循环在多线程 `lean` 里运行）。
- G08（取结果的通道）、G09（增量展开与作业粒度）。

**工程要点**

- **研究的推荐**：(1) `process.cpp` 的 `fork`+`execvp` 改为 `posix_spawn`（含 `setsid`、`chdir`、文件动作）——一个局部、可上游化的补丁（调研报告），同时解决 `clearenv` 不是 POSIX 的问题（在父进程里构造好环境数组）；`gettid` 改为 krepi 的线程号接口（NetBSD 改 `pthread_self`）；(2) 不让 worker 执行 lakefile：以 `LAKE` 指向 krino 的替身，替身读单独的 PF-C 作业算好的搜索路径（W 域）；(3) watchdog 与 worker 都按 E06 显式设线程数与栈。
- **内存**：每个 worker 一份前端状态，导入的 `.olean` 页在 E09 命中时共享；Z01 的语言服务器测量项量 1、2、4 个文件的 PSS。
- **陷阱**：服务器要多线程构建（`MULTI_THREAD=ON`），与 E04、E06 一致；worker 的标准错误直通，要接到 J 域的有界输出。
- **规模（研究推算）**：0.3 一个中等任务（spawn 补丁、Lake 替身、设备测量）。

**验证方法**

- 主机：`host-ref` 档上以一个最小的 LSP 客户端脚本打开 1、2、4 个文件，做编辑与取消，记录延迟与内存（Z01 的语言服务器测量项）；`posix_spawn` 补丁在 Linux 上跑上游的进程测试。
- QEMU 与 Pi 5：同一脚本；负例：worker 被杀后 watchdog 的恢复、`fork` 死锁场景不再出现、`LAKE` 替身不执行任何代码。等级：A0。

**版本落点**

照代码目录：0.3。与研究推导一致；它依赖 krepi 0.7 的进程与管道，与 krino 0.3 配 krepi 0.7 一致。若 L1 先在 krepi 0.6，语言服务器不随它，等 0.7。

**风险**

- 上游语言服务器假定编辑器里的代码可信（README 原话，调研报告），与 krino 的分权不契合。缓解：Lake 替身与 J 域的分进程。
- `posix_spawn` 补丁与上游后续改动冲突。缓解：提交上游。
- 设备上 worker 的内存超预算。缓解：E09 与 J06。

### E13 独立检查器的设备构建

**功能描述**

负责人已定（krino 第 4 题）：封存 Lean 官方 NDJSON 导出；con-ron 与官方内核（`leanchecker --from-export`）都接受才算。E13 交付这两个检查器为 krepi 目标构建的二进制（L1″），以及它们在设备上的组件测试；它们读什么、怎样合成结论在 S 域（S04–S06）。检查器的二进制来自只读系统映像或签名包，不装用户代码；PF-K 不持可执行内存 capability（ADR-0020 决策 7，`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`）。

两个检查器的平台需求差别很大：

- **con-ron**（Rust）：核心 crate `con-ron-core` 没有外部依赖，只用 `std::sync::Arc` 与 `str::as_bytes`；驱动 crate `con-ron` 未经验证，默认用 mimalloc 作全局分配器，可用 `--no-default-features` 改回系统分配器；release 开 `overflow-checks`（调研报告，已核实 README 与 `Cargo.toml`）。它只需要 Rust `std` 的文件读取、分配与可选的线程，不需要 C++ 运行库、GMP、libuv、OpenSSL 与 glibc（调研报告）。v4.36.0 钉 con-ron `cb54c9a4e5f604a678b0230f96b8358b9fd73c82`，以 `cargo build --release --locked` 构建（`lean4@611c117b:src/CMakeLists.txt` 第 1128–1136 行一带【已核实】）。
- **`leanchecker --from-export`**（Lean 程序，调 C++ 内核）：读 NDJSON，从 `mkEmptyEnvironment` 开始把全部常量重放进内核，再核对 `Quot` 相关常量；这一模式**不装载任何 `.olean`**（`src/LeanChecker.lean:60–90`，调研报告，已核实）。官方包里的 `leanchecker` 静态链 Lean 库，9.5 MiB（调研报告）。

分两部分：0.2 交 con-ron 的组件测试（在 krepi 的 Rust 目标上检查主机产出的导出）；0.3 交两个检查器的设备构建与组件测试。

**示例**

```text
0.2（krepi 0.4 的开发镜像，QEMU 与 Pi 5）：
  主机：leanexport 导出一个只依赖 Init 的定理闭包 → t.ndjson（sha256 记录）
  设备：con-ron t.ndjson（--no-default-features 构建，二进制来自只读映像）→ accept
  同一导出改一个字节 → reject 或解析错误（不是 accept）
  用了自定义公理的导出 → decline（con-ron 遇不认识的公理拒绝作答，事实核验）
0.3：leanchecker --from-export t.ndjson（krepi-l1 档构建）→ 接受；与 con-ron 读同一份字节
```

负例一：检查器二进制来自用户可写的路径，PF-K 不给它执行权（krepi 的执行权规则）——E13 的构件只经只读映像或签名包分发。负例二：设备上的 con-ron 能检查主机的导出，被写成“设备上能检查证明”——范围页写只有检查器没有前端不代替本地链（:120–:127），E17 声明它只是组件证据（规划草案都这样写）。负例三：用开着 mimalloc 的 con-ron 在 krepi 上运行，分配器的 `mmap` 语义不符而失败；构建档强制 `--no-default-features`。

**理论基础**

- **异源双检。** Rust 检查器与前端只共享导出格式与逻辑定义，能挡住“前端与检查器共有的内核或运行时缺陷”（调研报告）；con-ron 经 Aeneas 证明精化 con-leche 的纯检查器，con-leche 有集合论模型的一致性证明（事实核验的补充）。官方内核与前端同源，但随工具链零额外维护（调研报告）。
- **检查器不生成代码。** 两者都是预先编译的程序，运行时不生成机器码；`--from-export` 与 Rust 检查器都只读字节流，不映射不可信的 `.olean`（调研报告）。所以它们能在不持可执行内存权的 PF-K 里运行，只要二进制本身来自已校验的只读来源（ADR-0020 决策 7：已校验只读来源的对象由提供者给执行权）。

**实际应用**

- **官方发行包**：v4.35.0 起随包附带 lean4lean、nanoda、con-leche、con-ron、leanchecker-paranoid（事实核验）；lean4#16903（2026-11-30 合并）之后 master 暂停随包附带 nanoda 与 lean4lean，con-leche、con-ron、leanchecker-paranoid 仍随包（事实核验）。上游的 CMake 注释写“`cargo` links with whatever `cc` is on `PATH`. In a standalone build, link the Rust checkers through `leanc`”（`src/CMakeLists.txt` 第 1060 行一带【已核实】）。
- **Kernel Arena**：mathlib 一项官方内核 2,234.4 s、9.90 GiB，con-ron 171.6 s、4.10 GiB（2026-11-22 与 11-30 的运行，amd64 8 核 16 GB 运行器，只作量级参考，事实核验）；大型语料上 con-ron 快 5–17 倍、内存四到八成（事实核验）。
- **Mathlib 的每日 CI**：`lake env leanchecker --fresh Mathlib`（调研报告）。
- **krepi 自己的证明门**：用独立检查器重放，整体重放约 2.5 GiB（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:961`）。

**接口与结果**

```rust
// 研究草图：E13 的构件条目（S04、S05 读它们的版本与摘要）
struct CheckerArtifact {
    name: CheckerName,                  // ConRon | LeanChecker
    source: CheckerSource,              // ConRon { commit } | Lean { githash }
    build: CheckerBuild,                // Cargo { target, features: ["--no-default-features"], locked: true }
                                        // | LeanStatic { profile: "krepi-l1" }
    binary_sha256: [u8; 32],
    distribution: Distribution,         // ReadOnlyImage | SignedPackage
}
```

**前置条件**

- 负责人已定（krino 第 4 题）。
- krepi：RT04（Rust std 的原生移植，0.2 与 0.7）；RT03（目标定名）；AP04、AP05（Job 与取消，0.2）；KM14（不可变交付，0.2）；只读系统映像 ST05（0.5）与已安装包 ST07（0.6）；LG15（证明三门，0.8）；ADR-0020 决策 7。
- S04、S05（检查器的运行与读法）；规划草案的 Rust 检查器可移植性探针。

**工程要点**

- **con-ron（0.2）**：以 krepi 的 Rust 目标构建，`--no-default-features`、`--locked`；依赖经 `cargo vendor` 离线；钉住随 krino 所锁 Lean 版本在 CMake 中钉的提交（升级 Lean 时一起换，调研报告）。二进制在 krepi 0.4 的开发镜像里由只读启动包或开发映像提供；0.5 起进只读系统映像。
- **`leanchecker`（0.3）**：`--from-export` 模式不装 `.olean`，所以它不需要 E09 的映射与 E10 的符号表；它是一个编译好的 Lean 程序，链接 `libLean.a`（含 C++ 内核）与 GMP（负责人已定开 GMP，krino 第 21 题；内核的 `Nat` 字面量与加速运算走 GMP，所以 GMP 进官方内核的可信基，S12）。研究的推断：它可以走 L0 的路线（主机编成 C、交叉编译、静态链接）比 L1 更早上设备，所需的是 E03 的完整 C++ 切片与 `libLean` 的静态库——调研报告把这一点列为【未知】，本节把“不需要 `.olean`”这一条补上，剩下的未知是 `libLean` 的初始化在没有 `.olean` 时是否全部可用。研究的推荐是把它作为 0.2 的可选组件测试。
- **资源**：PF-K 的内存上限按 Arena 的量级与 Z01 的设备测量定（J06）；官方内核单线程（lean4#15288，调研报告）。
- **陷阱**：Rust 目标的 `std` 在 krepi 0.2 只有切片（文件与线程的完整度看 RT04）；con-ron 的驱动若用到 `std::thread` 的并行，切片不够时以单线程运行。
- **规模（研究推算）**：0.2 一个中等任务（con-ron 的构建与组件测试），0.3 一个中等任务（`leanchecker` 的设备构建与两检查器的组件测试）。

**验证方法**

- 主机：检查器可移植性探针——con-ron 关 mimalloc 对一个非 glibc 的静态 Rust 目标（musl 作代理）构建，列出所用的 `std` 接口；`leanchecker` 的 `krepi-l1` 档在 QEMU 上启动。
- QEMU 与 Pi 5：冻结导出集（核心库的若干定理闭包，S 域与 Z03 的负例：改一个字节、`sorry`、自定义公理、`native_decide`、证明侧换陈述）在设备上的接受、拒绝与拒绝作答与主机结果逐项一致；时间与内存登记。
- 只算组件测试，不算 CAP-21 的验收（规划草案的写法）。等级：A0。

**版本落点**

照代码目录：0.2：con-ron 组件测试与官方内核静态构建探针部分；0.3：两个检查器部分（0.2 的部分名照此写）。`leanchecker --from-export` 不装 `.olean`，探针试把 `leanchecker-paranoid` 按 L0 路线静态构建到 krepi 目标；探针只作组件证据、不进 0.2 的门；探针失败时 S05 的设备部分移到 0.4（配 krepi 0.8 的 LG14）。检查器二进制的钉住表归 S06，来源与摘要的政策归 Z15，本代码只管构建，三者不重叠。

**风险**

- con-ron 新（2026-09-13 建仓），代码由 AI 在人的密切监督下写成（事实核验）；跟不上导出格式与内核逻辑的翻新时，上游会暂停随包（nanoda、lean4lean 的先例）。缓解：钉住随包组合；S06 写检查器落后时的退路。
- krepi 的 Rust `std` 切片不够。缓解：0.2 先在 QEMU 上验，缺的接口经 E18 提出。
- 设备上检查大闭包超时或超内存。缓解：门只用核心库的冻结样例（第 8 题）。

### E14 插件、共享库目标与动态装载

**功能描述**

E14 交付 L4：Lean 在设备上的动态装载能力。上游的用法【已核实处注明】：

- `--load-dynlib`、`--plugin` 与 `Lean.loadDynlib` 都走 `dlopen(path, RTLD_LAZY | RTLD_GLOBAL)`（`lean4@611c117b:src/library/dynlib.cpp:84`【已核实】，:78 的注释“Both dynlibs and plugins are loaded with RTLD_GLOBAL”）；取符号用 `dlsym`（:106）。
- Lake 的 `precompileModules`、`precompileLibrary` 把模块或整个库编成共享库，在导入时装入，“speeds up evaluation of metaprograms and enables the interpreter to run functions marked @[extern]”（调研报告，转引手册）；`extern_lib` 可以是共享库。
- 共享库里未解析的 Lean 符号在 Linux 上留到装载时由已装入的 `libleanshared.so` 提供（`src/CMakeLists.txt:663` 一带的注释“Linux ignores undefined symbols in shared libraries by default”，转引调研报告）。
- 运行库以 initial-exec TLS 编译（`src/CMakeLists.txt:601`【已核实】），装入的共享库若也用 initial-exec，装载器要有静态 TLS 余量。
- 可执行文件以 `-rdynamic` 导出符号（`:640`【已核实】），供插件与解释器（E10）解析。
- 带闭包的紧缩区域（`--incr-save` 快照，`.olean` 头 v3）用 `dl_iterate_phdr` 找各库基址做重定位（`src/runtime/compact.cpp:104`，转引调研报告）。

E14 让这些在 krepi 的动态装载器上成立，并给出执行权的落法：插件与预编译模块是用户的原生代码，装载它们要执行权，只在 PF-C（构建与展开）与 PF-R（运行）里授予，PF-K 永不装（krino 范围页 :96–:100；ADR-0020 决策 7）。Lake 工程中共享库目标与插件的语义在 W 域 W05。

**示例**

```text
设备上（krepi 0.7 的动态形态 lean）：
  lake 构建了 libMyTactics.so（precompileModules）→ PF-C 中 lean --plugin libMyTactics.so Foo.lean
  → 装载器：libMyTactics.so 中未解析的 lean_* 符号绑定到 lean 可执行文件导出的符号
  → 作业持有工作区的可执行内存授权 → 映射为可执行 → 策略按原生代码执行
PF-K 中的 leanchecker 永不接受 --plugin；它的进程没有可执行内存 capability
```

负例一：PF-K 的进程试图装载用户的原生插件，被拒（它不持可执行内存 capability，LG15 的负例四，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`）。负例二：受限模式撤回执行权之后，已装入的插件得到确定的错误而不是任意崩溃（LG21 的负例一）。负例三：插件用了 initial-exec TLS 而装载器没有静态 TLS 余量，`dlopen` 以“cannot allocate memory in static TLS block”一类的错误失败（glibc 的同类错误，凭已有知识，未核对）——E14 要测这一条。

**理论基础**

- **ELF 动态链接。** `RTLD_GLOBAL` 让装入库的符号参与后续的全局符号解析；共享库中未解析的符号由装载时已在全局作用域里的对象提供；`RTLD_LAZY` 把函数符号的绑定推迟到第一次调用（System V ABI 与 ELF 规范，凭已有知识，未核对）。Lean 依赖这三条 ELF 语义，非 ELF 或语义不同的装载器要逐条对齐。
- **执行权。** “只有带执行权的内存对象能映射为可执行……可写文件、匿名内存与 JIT 由持可执行内存 capability 的进程加执行权，supervisor 按会话、工作区或作业授予，受限模式撤回……产生检查结论的 PF-K 不持有该 capability”（ADR-0020 决策 7，`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`）。设备上编出的插件是“可写文件”一类，要 capability。
- **TLS 余量。** initial-exec 模型的模块必须在静态 TLS 区里有位置；动态装入时只能用预留的余量（Drepper，凭已有知识，未核对）。

**实际应用**

- **NetBSD 补丁**：把 CMake 的 Linux 分支（`-fPIC`、rpath、`-Bsymbolic`、`-ldl`、`-rdynamic`、`libLake_shared` 的链接方式）扩到 NetBSD（调研报告）。
- **Windows 分支**：`LoadLibrary`/`GetProcAddress`，共享库拆三段（调研报告）。
- **苹果的 `MAP_JIT` 与 Fuchsia 的“给 VMO 加执行权”**：执行权要单独授权的同构设计（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1294–1297`）。Lean 的插件不生成代码，只装载编好的代码，比 JIT 简单。
- **krepi 的 LG21**：处置表把“Lean 的动态插件”列为要逐处对上执行权规则的一处（`:1282`）。

**接口与结果**

```rust
// 研究草图：E14 的处置记录（交 E18、LG21 与 J 域）
struct DynloadDisposition {
    lean_exe_form: ExeForm,                 // StaticWithSymtab（E10） | DynamicExportAll（-rdynamic）
    dlopen_flags: (bool /*lazy*/, bool /*global*/),
    undefined_symbol_binding: bool,         // 共享库的未解析符号由已装入对象提供
    static_tls_surplus: u32,                // 字节
    exec_right: ExecRight,                  // GrantedTo(PfC | PfR) ；PfK 永不
}
```

**前置条件**

- krepi：RT17（动态链接器、动态 TLS 与 `dlopen`，0.7）；RT16（EL0 装载器，0.5、0.7）；KO05、KM12（执行权机制，0.4）；KO06（授予策略与受限模式撤回，0.6）；SL04（执行授权策略：0.6 策略表、0.8 原生生态消费者的复核）；LG21（0.8，KM13 已并入）。
- E10（静态形态的符号表）、E11（`lean`）、E06（TLS）。
- W05（Lake 工程的共享库目标与插件的语义）。

**工程要点**

- **研究的推荐**：0.3 在 krepi 0.7 上做 `lean` 的动态形态：运行库、`libInit`、`libStd`、`libLean` 静态链进可执行文件，以导出全部符号的方式链接（`-rdynamic` 的等价），插件的未解析符号绑定到可执行文件——不另做 `libleanshared.so`，少一个共享库与它的 TLS 问题。若 krepi 的装载器不支持“可执行文件导出符号供插件解析”，退回上游的形态（`libleanshared.so` 共享库）。
- **执行权的落法**：E14 只写“哪个进程装载、要什么权”，授予与撤回由 krepi 与 J 域执行；PF-K 的构件（E13）在构建期就不链入 `dynlib.cpp` 的装载路径之外的东西是不必要的——`leanchecker` 不装插件（`withImportModules` 的 `loadExts := false`，调研报告），由进程权限保证即可。
- **CMake**：E01 的系统名补丁让 `-fPIC`、`-ldl` 等在 krepi 上生效；`-Bsymbolic` 在单一可执行文件形态下不需要。
- **陷阱**：`compact.cpp` 的 `dl_iterate_phdr` 在静态形态下也要可用（`--incr-save` 快照）；krepi 的 C 库要给静态程序提供它，或 E17 声明快照不支持。
- **规模（研究推算）**：0.3 一个中等任务。

**验证方法**

- 主机：在 Linux 上以“单一可执行文件导出全部符号”的形态构建 `host-ref`，跑上游的插件与 `precompileModules` 测试，证明这一形态在 Linux 上成立。
- QEMU 与 Pi 5（krepi 0.7）：`--load-dynlib` 与 `--plugin` 各一个正例；三个负例（PF-K 拒装、撤回执行权、TLS 余量不足）。等级：A0（执行权本身是 krepi 的 A3）。

**版本落点**

照代码目录：0.3。研究推导的差别：插件要执行权的授予策略与原生生态消费者的复核（SL04 的 0.8 部分、LG21 在 0.8）；krino 0.3 配 krepi 0.7 时，执行权的机制（0.4）与策略表（0.6）已在，但“原生生态消费者”的复核在 0.8。0.3 可以在开发镜像上以工作区授权验证，正式的授权口径等 krepi 0.8。处置：0.3 只做随包库的 `dlopen`（无执行权变更），第三方插件的正式支持等 krepi 0.8 之后，写进 E17 的支持范围声明。

**风险**

- krepi 的装载器与 Lean 依赖的 ELF 语义（RTLD_GLOBAL、未解析符号的装载期绑定）不一致。缓解：E18 把三条语义逐条写进需求；主机先验证单一可执行文件形态。
- 插件路径被误开给 PF-K。缓解：进程权限是判据，不靠命令行检查。

### E15 设备本机编译链的引擎一侧

**功能描述**

E15 交付 L2 的引擎一侧：设备上的 `leanc`、运行库与核心库的静态库与头文件在设备上的安装与配置，以及它们与 krepi 本机 clang、lld 的衔接。编译的定义（展开、生成 C、本机编译与链接）与产物语义在 Y 域 Y01–Y05；krepi 的本机 C/C++ 工具链本身是 krepi 的 LG18（0.8）。

`leanc` 是 Lean 写的薄包装（`src/Leanc.lean`，调研报告，已核实）：默认编译器是包内的 `ROOT/bin/clang`，附加 `--sysroot ROOT -nostdinc -isystem ROOT/include/clang` 等内部参数；除非传 `-shared`，否则按静态方式链接 Lean 库；设置 `LEAN_CC` 时改用外部编译器并去掉内部参数；`--print-cflags`、`--print-ldflags` 输出供外部构建系统用的参数。官方 Linux 包里 `leanc` 链接用户程序时静态链 GMP、libunwind、libuv、libssl、libcrypto（`script/prepare-llvm-linux.sh:82`，转引调研报告）。生成的 C 以 `-fstack-clash-protection`（`src/CMakeLists.txt:206`【已核实】）与 `-ffp-contract=off`（`:209–210`，转引调研报告）编译。

**示例**

```text
设备上（krepi 0.8）：lean -c Main.c Main.lean → leanc Main.c -o main
  leanc（krino 的配置）：CC = krepi 的 clang；--sysroot = krepi 的本机 sysroot；
  -I <前缀>/include（lean.h）；链接 <前缀>/lib/lean/libInit.a libStd.a libleanrt.a，
  加 libc++、libc++abi、libunwind（krepi 的 LG05）、libuv（E04 的平台文件档）
  → ./main 输出与 host-ref 相同
```

负例一：`leanc` 仍去找包内的 `ROOT/bin/clang`（krino 不随带第二套 LLVM），报“compiler not found”——krino 的 `leanc` 配置必须指向 krepi 的 clang（LG14 的推荐：“应让它用 LG18 的本机工具链，不随带第二套”，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:908`）。负例二：生成的 C 用开 mimalloc 的 `lean.h` 编译、链接关 mimalloc 的运行库，失败（E05）——安装的 `lean.h` 与静态库必须是同一档。负例三：krepi 的 clang 不认 `-fstack-clash-protection`，`leanc` 编译失败——E18 把它列为需求。

**理论基础**

- **生成 C 的编译路线。** “A C file is produced for each Lean module; these are then compiled to native code using a bundled C compiler”（`lg-language-platforms.md:346` 所引手册，已核对）；`.c` 是中间产物，本机编译与链接完成这一步（krino 范围页 :66）。
- **生成 C 的 ABI。** 安装的 `lean.h` 与运行库静态库是生成 C 的 ABI（E05：来自 `config.h` 的分配相关开关只有 `LEAN_MIMALLOC`）；`leanc` 只是把这三者（编译器、头文件、库）接起来。

**实际应用**

- **NetBSD 补丁**：改 `Leanc.lean` 与 Lake 的编译器路径（调研报告）。
- **Lake 调 C 编译器**：先看 `LEAN_CC`、`LEAN_AR`，没有才用包内工具，再退到 `CC`/`cc`（调研报告，转引手册）。
- **官方包**：自带 clang、ld.lld、llvm-ar（LLVM 23.1.1）与只用于链接的 glibc 存根（调研报告）；krino 在 krepi 上不随带它们。

**接口与结果**

```rust
// 研究草图：设备上的 leanc 配置（安装时写入，或经 LEAN_CC 等环境变量）
struct LeancConfig {
    cc: PathBuf, ar: PathBuf,                 // krepi 的 clang、llvm-ar
    sysroot: PathBuf,                         // krepi 的本机 sysroot
    cflags: Vec<String>,                      // -I<前缀>/include -fstack-clash-protection -ffp-contract=off …
    ldflags: Vec<String>,                     // -L<前缀>/lib/lean -lInit -lStd -lleanrt -lc++ -lc++abi -lunwind …
    profile: String,                          // 必须等于运行库的构建档（E02）
}
```

**前置条件**

- krepi 0.8 队首的本机工具链选型：Q-104（LLVM 系还是 GCC 系）与 Q-105（C/C++ 之外的本机工具链）（`koine@5e653aa1:plans/krepi-target-v0.8.md:7`、`:79`–`:80`）。`leanc` 假定 clang 一类驱动；krepi 若选 GCC 系，E15 要多一层驱动适配（研究复核时补）。
- krepi：LG18（设备本机 C/C++ 工具链，0.8）；LG05（完整 C++，0.8）；LG14（0.8，分工见 E01）；SL04（运行新编出的代码要执行权，归 Y11）。
- E02 的 `krepi-l2` 档；E03（0.4 起改链 krepi 的 libc++）；E04（libuv）；E05（配置一致）。
- Y01（编译的定义）；Y10（主机交叉编译与设备本机编译的分工）。

**工程要点**

- **研究的推荐**：`leanc` 以补丁或安装期配置指向 krepi 的 clang（补丁形态仿 NetBSD）；运行库与核心库的静态库按 `krepi-l2` 档安装；`--print-cflags`、`--print-ldflags` 的输出写进构件清单，供 Lake（E16）与 Y 域使用。
- **存储**：`libLean.a` 332 MiB、`libStd.a` 31、`libInit.a` 27、`libLake.a` 24 MiB（官方包，调研报告）；普通用户程序只链 `libInit`、`libStd` 与运行库，`libLean.a` 只在 `supportInterpreter` 一类程序里要；是否随设备装 `libLean.a` 是 W15 与 Z02 的存储问题。
- **陷阱**：静态链接用户程序时 GMP 与 libuv 的许可随用户程序分发（E05 的许可一栏）。
- **规模（研究推算）**：0.4 一个中等任务。

**验证方法**

- 主机：`krepi-l2` 档的 `leanc --print-cflags`、`--print-ldflags` 与构件清单一致；在 QEMU 上编译并运行 E21 的编译子集。
- Pi 5、CM5IO：编一个小程序的各步时间与内存（Z01 的小程序编译测量项），产物运行输出与 `host-ref` 一致。等级：A0。

**版本落点**

照代码目录：0.4。与研究推导一致。

**风险**

- krepi 的 clang 版本与 Lean 所钉的 LLVM 版本差很多，生成的 C 遇到编译器差异。缓解：E19 的演练用 krepi 的 clang 版本编一次。
- 存储不够装全部静态库。缓解：W15、Z02。

### E16 Lake 可执行程序的移植

**功能描述**

E16 交付 L3 的引擎一侧：`lake` 可执行程序在 krepi 上运行。负责人已定（krino 第 3 题）：端口含 Lake。Lake 工程的语义（五类工程、锁定摘要、离线重建、网络与 TLS 错误、缓存）在 W 域；E16 只管 `lake` 这个程序本身能跑：

- **链接形态**：官方 `lake` 默认动态链 `libLake_shared.so`（15.1 MiB）与 `libleanshared`，也可静态链接（`libLake.a` 24 MiB）（调研报告）。
- **子进程**：Lake 起 `lean`、`leanc`、`ar` 与自定义脚本，取依赖时起 `git`、`curl`、`tar`、`leantar`（调研报告）；全部经 `IO.Process.spawn`，即 E12 的 `posix_spawn` 补丁。
- **文件锁与时间戳**：锁文件用“独占创建”忙等（`src/lake/Lake/Util/Lock.lean:28` 的 `busyAcquireLockFile`【已核实】，`:52` 的 `withLockFile`【已核实】）；增量判断依赖修改时间与内容哈希（调研报告）。
- **并行度**：`lake` 没有作业数选项，帮助文本只有 `--fail-fast`（`src/lake/Lake/CLI/Help.lean:63`【已核实】）；并行度只经 `LEAN_NUM_THREADS` 等运行时入口给（调研报告）。

**示例**

```text
设备上（krepi 0.8）：PF-C 作业在冻结工程目录里运行 lake build
  环境：LEAN_NUM_THREADS = Job 的并行额度；LEAN_CC、LEAN_AR = krepi 的 clang、llvm-ar；
        LAKE、LEAN_SYSROOT = krino 的安装前缀
  → lake 起 lean 展开各模块、leanc 编译、ar 打包 → .lake/build 下的产物与 trace
同一工程第二次 lake build → 时间戳与哈希未变，零个模块重建
```

负例一：两个 Lake 进程同时构建同一工程，第二个在锁文件上忙等，不损坏产物；忙等的 CPU 占用要在 J 域的预算里有上限（忙等本身是上游行为）。负例二：文件系统的修改时间精度不够或不单调，Lake 误判为未改，产物陈旧——E18 写“修改时间至少纳秒或微秒精度、单调”的需求，E21 的 Lake 子集测一次。负例三：`lake` 起 `git` 失败（设备上没有 git 或没有网络），报类型化的错误（W08），不是挂住。

**理论基础**

- **增量构建。** Lake 为每个产物写 trace（输入的哈希与修改时间），重建与否看 trace 是否改变；trace 的 githash 用 stage0 的树哈希（`src/CMakeLists.txt:669–677` 的注释“It is also the githash Lake always needs to use for its traces”【已核实】）。所以 krino 构建的 `lake` 与官方 `lake` 的 trace 不通用，切换工具链会触发全量重建（E20 的并存要写明）。
- **锁与并发。** 独占创建的锁文件依赖文件系统的 `O_EXCL` 语义在并发下原子（凭已有知识，未核对）。

**实际应用**

- **FreeBSD 补丁**：测试脚本 `patch-tests_lake_tests_old_test.sh`、`patch-tests_lakefile.toml`（FreeBSD ports `math/lean4/`【已核实】文件存在）——Lake 的测试也要随平台调。
- **NetBSD**：issue lean4#14587“lake sometimes hangs on NetBSD”至今未合、未关（调研报告）；根因是多线程进程里 `fork` 之后分配内存（调研报告）——E12 的 `posix_spawn` 补丁同时解决 Lake 的这一类挂住。
- **Alpine（musl）上 `lake new` 失败**（2023 Zulip，检索摘要，调研报告）。

**接口与结果**

```rust
// 研究草图：Lake 在设备上的调用约定（W 域与 J 域用）
struct LakeInvocation {
    exe: PathBuf, form: LakeForm,            // Static | DynamicLibLakeShared
    env: Vec<(String, String)>,             // LEAN_NUM_THREADS, LEAN_CC, LEAN_AR, LAKE, LEAN_SYSROOT
    project_dir: PathBuf,
}
```

**前置条件**

- krepi：LG16（Lake 工程的设备上构建与离线重建，0.8）；RT14（进程，0.7）；可写存储（0.6）；shell 与 GNU 基础工具（RT20，0.7）——Lake 脚本调 shell 工具时要；git、curl、tar 的本机版本（krepi 的 LG19，0.8）。
- E11（`lean`）、E12（`posix_spawn` 补丁）、E15（`leanc`）、E14（`precompileModules`）。
- W01（Lake 工程作为证明作业）。

**工程要点**

- **研究的推荐**：`lake` 静态链接（`libLake.a`），与 0.3 的单一可执行文件形态一致；`leantar`（Rust）在主机上交叉构建为 krepi 目标或只在主机上用（LG14 的缓解，`lg-language-platforms.md:941`），设备上不依赖它的前提下 Lake 的本地构建照常（它只影响缓存打包）。
- **忙等锁**：保持上游行为，J 域给作业时间上限；不改 Lake。
- **陷阱**：Lake 的 trace 用 stage0 树哈希，krino 的补丁不碰 stage0，树哈希不变；负责人已定（krino 第 21 题）工具链的 githash 也保留上游值，所以 krino 构建的 Lake 与官方 Lake 的 trace 同源。补丁中立时两边产出的 `.olean` 应当相同（E01 的检查核对这一点），但 `leanc` 编出的本机代码（共享库、可执行文件）链接 krepi 的 C 库，与官方不同。研究的推荐：krino 构建的 Lake 不与官方 Lake 共用 `.lake` 目录（E20），构件清单写明“trace 键与官方相同、本机产物不同”这一事实【推断，依 `src/CMakeLists.txt:669–677` 与 `:724–742`】。
- **规模（研究推算）**：0.4 一个中等任务。

**验证方法**

- 主机：`host-ref` 档的静态 `lake` 跑上游 Lake 测试的一个子集（E21）。
- Pi 5、CM5IO：W13 的冻结工程（只用核心库）构建、重建为零、并发锁、子进程负例；时间与内存登记。等级：A0。

**版本落点**

照代码目录：0.4。与研究推导一致。

**风险**

- Lake 依赖的外部程序在 krepi 0.8 不齐（LG19）。缓解：W 域的离线配方；E16 只验本地构建。
- 忙等锁在单核或低优先级下拖慢整机。缓解：J 域的预算。

### E17 分层能力矩阵与支持范围声明

**功能描述**

E17 交付一张逐版更新的表：L0–L7 每层要求的操作系统能力、落在 krino 哪一版、所配的 krepi 版本、krepi 计划中这些能力所在的版本，以及每层在主机、QEMU、设备上的测试结果；并交付每版的支持范围声明（分母、通过、不适用、缺口、已知限制）。它是“支持到什么程度”的唯一如实出处：README、范围页的状态列与标签说明都引它（Z06、Z16）。

两条已定的规则写进声明的首段：

- “A small checker that runs, or a matching CPU architecture, is no evidence of full Lean support.”（krino 范围页 :124–:125）；krepi 的 LG14 负例三同此（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:898`）。
- “A required capability that does not work yet stays marked as incomplete.”（krino 范围页 :123–:124）。

最小可跑集定义为 **L1 加 L1″**：设备上的 `lean`（前端、内核、IR 解释器）加两个独立检查器，核心库 `.olean` 由主机按同一配置生成；不含 Lake、`leanc`、插件与网络（调研报告的建议定义）。它覆盖范围页的“展开、目标与诊断、证明检查”三项，不覆盖“编译”（L2）与“Lean 与 Lake 工程”（L3–L5）。

**示例**

| 层 | 操作系统能力（摘要） | krino 版本 | 所配 krepi 版本 | krepi 计划中能力所在（研究读） | 测试结果 |
| --- | --- | --- | --- | --- | --- |
| L0 | 线程、静态 TLS、`malloc` 与 `mmap`、带异常与流的 C++、时钟、标准流与文件；libuv 补丁；GMP（krepi 目标构建，第 21 题）；软件栈深 | 0.2 | 0.4 | 0.2 的 RT05、RT08；0.4 的 LG02、LG04 | 待 0.2 填 |
| L1 | 文件后备映射（提示地址、不覆盖、可回收）、约 47 位地址、按需提交的大栈、故障投递、自身符号表、自身路径、可写文件系统 | 0.3 | 0.7（可先 0.6） | 0.4 的 KM08、KM11；0.2 与 0.8 的 KM02；0.6 的存储；0.2 的 KI06 | 待 0.3 填 |
| L1′ | 子进程与管道、`waitpid`、`kill`、多进程共享映射 | 0.3 | 0.7 | 0.7 的 RT11、RT13、RT14 | 待 0.3 填 |
| L1″ | 同 L1（`leanchecker`）；Rust `std`（con-ron） | 0.3（con-ron 0.2） | 0.7（con-ron 0.4） | 0.2 与 0.7 的 RT04 | 待填 |
| L2 | 本机 clang、lld、sysroot；执行刚编出的代码 | 0.4 | 0.8 | 0.8 的 LG18、LG05；SL04 | 待 0.4 填 |
| L3 | 大量子进程、文件锁、时间戳 | 0.4 | 0.8 | 0.8 的 LG16；0.7 的 RT20 | 待 0.4 填 |
| L4 | `dlopen` 的 ELF 语义、共享库 TLS、导出符号、执行权 | 0.3 | 0.7 | 0.7 的 RT17；0.8 的 LG21、SL04 | 待 0.3 填 |
| L5 | git、curl、tar、`leantar`、DNS、TCP、TLS | 0.4 | 0.8 | 0.7「网络与 TLS」；0.8 的 LG19、NW16 | 待 0.4 填 |
| L6 | 上游沙箱以 krepi 的受限 worker 代替 | 0.4（W14） | 0.8 | 0.8 的 LG15 | 待 0.4 填 |
| L7 | glibc ≥ 2.27 的 ABI、Linux 系统调用、`/proc`、47 位地址 | 0.5 | 0.9 | 0.9 的 LG23 与 LX 域 | 待 0.5 填 |

（表中“操作系统能力”取调研报告，“krepi 计划中能力所在”是本研究按 krepi 代码目录读出的，不是 krepi 的承诺。）负例：某版的声明写“设备上支持 Lean”而没有分层与分母，不被接受（LG24 的负例一同理）。

**理论基础**

- **分层验收。** 范围页把展开、检查、编译、运行列为四项分别验收、各记支持范围与测试结果的能力（:74–:76）；分层矩阵是同一原则在操作系统能力上的展开。
- **分母。** “完整”要有分母才可判定（LG24 的理论基础，`lg-language-platforms.md:1452`）；每层的分母是冻结的测试子集（E21）与冻结样例（Z03）。

**实际应用**

- **Lean 参考手册的 Supported Platforms**：分 Tier 1、Tier 2（“cross-compiled but not tested by our CI”）（调研报告，已核对）。krino 的声明可借用“构建了但没在设备上测”这一档。
- **FreeBSD ports 的 Makefile 注释**：逐版写“N% tests passed, M tests failed out of K”与失败的测试名（FreeBSD ports `math/lean4/Makefile:126–130`【已核实】）——这正是 E17 的“测试结果”一栏要的形状。
- **CPython 的 WebAssembly 平台说明**：如实列出不可用的模块（`lg-language-platforms.md:247`）。

**接口与结果**

```rust
// 研究草图：一层一行，逐版一列
struct LayerRow { layer: Layer, os_needs: Vec<OsNeed>, krino_version: Version, krepi_pairing: Version,
                  results: Vec<(Version, Venue /*Host|Qemu|Pi5|Cm5io*/, TestSummary)> }
struct TestSummary { denominator: u32, passed: u32, not_applicable: u32, failed: Vec<(TestId, Reason)> }
struct SupportStatement { version: Version, rows: Vec<LayerRow>, known_limits: Vec<String> }
```

**前置条件**

- krepi：LG24（上游跟进、许可核对与支持范围声明，每版例行）；Q-098（原生 Go 与原生 Lean 的复核，0.8 实例化之前，`koine@5e653aa1:plans/krepi-target-v0.8.md:77`）——若 krepi 缩小或推迟原生 Lean，矩阵中 L1 以后各层的“所配 krepi 版本”要改。
- CAP-21（`koine@5e653aa1:docs/product/capabilities.md:80`）；krino 范围页 :74–:76、:123–:125；调研报告。
- E21（测试结果的来源）；Z06（标签说明引它）；Z16（README 与范围页的状态）。

**工程要点**

- **位置**：`engine/support.md`（暂名）一份，逐版追加；表的机器可读形态由 xtask 从 E21 的测试结果生成，避免手抄。
- **0.1 的定义部分**：表头、分层、每层的分母规则与“最小可跑集”的定义；测试结果一栏全为“待填”。
- **1.0 的冻结部分**：分层与分母冻结，以后只追加结果。
- **规模（研究推算）**：0.1 一个小任务；此后每版一个小任务（随发布）。

**验证方法**

- 文档检查：每层每版有结果或“NOT RUN 及原因”；数字与 E21 的原始结果一致（自动核对）；声明中不出现“完整支持”一类无分母的说法（检索）。等级：A0。

**版本落点**

照代码目录：0.1：定义部分；0.2、0.3、0.4、0.5：逐版更新部分；1.0：冻结部分。与研究推导一致。补充：本代码的分层矩阵是逐组件“主机验证或设备验证”状态的唯一主表，Z04 的等级表、Z06 的标签说明与 Z16 的能力行都引它，不另登记；0.3 的设备检查只有两个检查器的检查结论，分析器、陈述对照与验收（S07–S09）没有 0.3 的设备部分，声明中写作 0.3 的已知限制；声明的写法采用 krepi LG-QB21 的统一模板（若 krepi 定下），通过线照 LG-QB6 的“冻结分母内、预期失败清单之外全部通过”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1463`、`:474`）。

**风险**

- 矩阵与 krepi 的实际进度脱节（krepi 移版或缩小原生 Lean）。缓解：“所配 krepi 版本”一栏随 krepi 的计划变更更新，并经 Z14 通报。
- 声明被市场化地简写。缓解：README 只引声明，不复述。

### E18 与 krepi PAL 的接口与平台需求包

**功能描述**

E18 交付给 krepi 的平台需求包：Lean 引擎在 krepi 上需要哪些平台能力，按 krepi 运行时契约的七类边界（分配与垃圾回收和栈、C/C++ ABI 与异常、文件与模块和产物、标准流、时间与随机、线程与锁和线程局部存储、装载与子任务，`koine@5e653aa1:plans/krepi-target-v0.4.md:39` 的条目文字）加三项（地址空间与映射、符号查找、进程与执行权）分类，每条写 Lean 的用法与源码出处、所在层、krino 需要的时点与 krepi 计划中可能承接的代码。需求包随 krepi 各版实例化分批交：v1 在 krino 0.1（krepi 0.2 实例化之前）；首样例批在 krino 0.2（krepi 0.4 实例化之前）；更新批在 0.3、0.4（krepi 0.7、0.8 实例化之前）。

E18 只写需求，不写 krepi 的判据（TS-01）；它与 krepi 的平台适配和镜像配方分界：krepi 的 PAL、C 库、装载器与映像是 krepi 交付，krino 不改 krepi 的代码。Z14 是对 krepi 的表态与计划变更请求的清单与渠道，E18 是其中技术内容的来源。

**示例**

| 类 | 需求（摘要） | Lean 出处 | 层 | krino 需要的时点 | krepi 可能承接 |
| --- | --- | --- | --- | --- | --- |
| 分配与栈 | 大栈预留按需提交、底端保护页；`mmap`、`munmap`、`mprotect` | `thread.cpp:28`、`stack_overflow.cpp` | L0、L1 | 0.2 | KM 域、RT05、LG02 |
| C/C++ ABI 与异常 | 静态 libc++ 切片：异常、线程原语、“C”locale 的流；`free_sized` 不冲突 | `io.cpp:34–36`、`thread.h:30–53`、`lean.h:579–597` | L0 | 0.2 | LG04、Q-066、LG05 |
| 文件与模块 | 文件后备私有映射、提示地址、不覆盖、写时复制、可回收；`stat`、`link`、`unlink`、`mkstemp`、`mkdtemp`、`TMPDIR` | `module.cpp:528–560`、`io.cpp:1148–1356` | L0、L1 | 0.2（文件），0.3（映射） | KM08、KM09、KM11、ST13 |
| 标准流 | 每会话的标准输入输出与错误；有界 | 运行库 | L0 | 0.2 | LG02、AP11 |
| 时间与随机 | 单调时钟、墙钟、熵源、时区数据路径 | `io.cpp:877`、`std::chrono` | L0 | 0.2 | RT08 |
| 线程与 TLS | pthread、静态 TLS（initial-exec）、并行度由外部给 | `CMakeLists.txt:601`、`object.cpp:1106–1113` | L0 | 0.2 | RT05、KS13、LG02 |
| 装载与子任务 | `posix_spawn`（含 `setsid`、`chdir`）、`waitpid`、`kill`、进程组；`dlopen` 的三条 ELF 语义；静态 TLS 余量 | `process.cpp:440–515`、`dynlib.cpp:84` | L1′、L3、L4 | 0.3 | RT14、RT17、RT16 |
| 地址空间 | ≥47 位用户地址空间，覆盖 `[0, 0x7f0000000000)` 的提示范围（负责人已定，krino 第 20 题；改窗口的格式补丁已被第 21 题排除） | `module.cpp:288–294` | L1 | 0.1 交需求，0.3 用 | KM02 |
| 符号查找 | 没有 `dlsym(RTLD_DEFAULT)` 时可用链接期表；有动态装载器时可执行文件导出符号 | `ir_interpreter.cpp:361` | L1 | 0.3 | RT17 |
| 执行权 | 插件与新编出的代码在 PF-C、PF-R 中可获授权；PF-K 永不 | ADR-0020 决策 7 | L2、L4 | 0.3、0.4 | KO05、KO06、SL04、LG21 |
| 故障投递 | 线程的故障地址与栈边界可取；备用栈或等价 | `stack_overflow.cpp:53–117` | L1 | 0.3 | KI06、KI14、RT12 |
| 自省 | 本进程映像路径、内存用量、资源限制 | `io.cpp:1411`、`memory.cpp:79–97` | L1 | 0.3 | RT15 |

负例：需求包里写“krepi 0.4 的门须通过 Lean 的语言服务器”一类判据，被拒——那是 krepi 的判据，E18 只写需求与出处。

**理论基础**

- **准入。** krepi 的运行时契约要求“准入先选一组真实小样例，分别测栈、峰值内存、耗时、文件/运行时依赖、取消、故障退出和库加载”（`lg-language-platforms.md:262` 所引）。E18 的需求按真实源码逐条给出，正是准入的输入。
- **接口先于实现。** 需求以平台中立的语义写（“提示地址被占则失败不覆盖”），不写 Linux 的调用名作为要求；Linux 的调用名只作出处。

**实际应用**

- **调研报告**：Lean 运行库按类的操作系统依赖与 glibc 接口面（365 个未定义动态符号，其中 362 个带 GLIBC 版本，另 3 个是 `__gmon_start__`、`__register_frame_info`、`__deregister_frame_info`；“38 个 glibc 或 Linux 专有”是调研报告的分类，未逐个复核，事实核验）是需求包的原始来源。
- **FreeBSD、NetBSD 移植的难点清单**（调研报告的 12 条）：每条都有补丁作证据，是“krepi 若不提供就由 krino 补丁”的另一侧。
- **krepi 的 IF-14 运行时准入**：“PAL 的 C ABI/GC/栈/标准流/文件/按需 TLS 与线程，产物装载、停止/隔离；PY 与 PF-C/PF-R/PF-K 必需闭环”（`koine@5e653aa1:docs/architecture/interfaces.md:29`）。E18 是 krino 一侧对 IF-14 的输入。

**接口与结果**

```rust
// 研究草图：需求包的一条
struct PlatformNeed {
    category: PalCategory,          // 七类加 AddressSpace | SymbolLookup | ExecRight
    statement: String,              // 平台中立的需求
    lean_source: Vec<SourceRef>,    // lean4@611c117b:路径:行
    layer: Layer, needed_by: Version,   // krino 版本
    krepi_candidates: Vec<String>,  // krepi 代码，只作研究的读法
    fallback: Option<String>,       // krepi 不提供时 krino 的补丁路线（若有）
}
struct NeedsPackage { version: u16, batch: Batch, needs: Vec<PlatformNeed> }
```

**前置条件**

- krepi：LG02（平台适配层与运行时准入，0.4 与 0.8）；KM02（`koine@5e653aa1:plans/krepi-target-codes.md:558`）；SL04；IF-14；Q-065 已答（第 3 题）。
- krino 范围页 :35–:40（krepi 将提供的平台）。
- E03–E16 的每一节（需求的来源）；Z14（渠道）。

**工程要点**

- **v1 的内容（0.1）**：L0 与 L1 的全部需求，其中地址空间（E09）与栈的按需提交（E06）是最急的两条，因为 KM02 的结构修改在 krepi 0.2。
- **首样例批（0.2）**：L0 的实测结果（准入测量的 Lean 一半：栈、峰值内存、文件页与匿名页、取消、故障退出），交 krepi 0.4 的 KM24 与 LG02。
- **更新批（0.3、0.4）**：L1′、L4、L2、L3 的需求与 L1 的设备实测。
- **形态**：krino 仓库里的一页（暂名 `engine/platform-needs.md`），每批一个版本号；交给 krepi 时引 krino 的提交。
- **规模（研究推算）**：0.1 一个小任务；此后每批一个小任务。

**验证方法**

- 文档检查：每条需求有 Lean 源码出处（钉 Lean 提交）与层；krepi 的承接只写代码与出处，不写判据（检索“须”“必须通过”一类判据措辞）。
- 交付后：krepi 实例化的计划变更引用了需求包的版本（Z14 跟踪）。等级：A0。

**版本落点**

照代码目录：0.1：需求 v1 部分；0.2：首样例部分；0.3、0.4：更新部分。与研究推导一致。需求包 v1 另含各域提出的条目：C++ 运行库切片含 iostream/sstream（C locale）与线程原语（E03）；≥47 位用户地址空间，作 KM02 重排的输入（E09；负责人已定，krino 第 20 题）；GMP 的目标构建所需的 C 库接口与 GMP 的许可事项（E03、E05；第 21 题）；用量查询代替 `/proc/self/statm`，否则 `--memory` 软上限静默失效（E08、J05）；首样例的栈溢出与 panic 行为（E07、Y06）；协作取消所需的 worker 接口 C 头文件与 `@[extern]` 绑定（J04、J10）；不可变交付能以普通文件顺序读取（S03，con-ron 对 FIFO 以 3 退出）；文件后备页的记账（KO-QB14，J06）。

**风险**

- krepi 的实例化早于需求包的某一批。缓解：v1 一次写全 L0 与 L1；以后的批只增补。
- 需求写成 Linux 调用名，krepi 照抄 Linux 语义而不是按需求。缓解：平台中立的写法。

### E19 按月跟进上游与升级演练

**功能描述**

负责人已定（krino 第 3 题）：端口放进 krino，选项文字写明“krino 要承担按月跟进补丁”。E19 交付这件例行工作的做法：

- **跟进**：每个上游稳定版与补丁版发出后，把补丁序列重定基到新标签，主机上重建（E02 的 `host-ref` 与当前所需的目标档），跑 E21 的主机子集，记差异账。
- **演练**：对已知要来的格式与逻辑变化先做一次。当下的两件：导出格式由 3.1.0 到 3.2.0（v4.36.0 与 v4.37.0-rc2 写 3.1.0，master 合入 lean4#16595 后写 3.2.0，新增归纳特性标志，事实核验、调研报告）；内核逻辑翻新的总议题 lean4#14977 仍开着（调研报告与事实核验的外部来源表）。演练要回答：补丁冲突几处、改几行、随包的检查器组合（CMake 中钉的 con-ron、con-leche 等提交）怎样一起换、S 域的导出读取与分析器要不要改。
- **中立性核对**（负责人已定，krino 第 21 题）：每次跟进与演练都跑 E01 的中立性检查——新版本上 `host-ref` 档产出的核心库 `.olean` 与同版本官方发行包比较头字段，影响集之外逐字节比较；结果进跟进账。不中立的补丁不进序列，要保留就走计划变更。
- **记账**：每次跟进的工时、冲突数、改动行数、失败的测试与原因、中立性检查的结果，写进一本跟进账；它是 W11 版本政策与 Z 域预算的输入。

不做：版本政策本身（锁哪个稳定版、补丁版必须跟、多久跳一次，在 W11）；krepi 自己的证明工具链（`krepi@77b1360:verification/lean-toolchain` 钉 `leanprover/lean4:v4.35.0`【已核实】，与 krino 无关，krepi 的 LG-QB1 推荐两条 Lean 版本线各自升级，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:206`）。

**示例**

```text
2026-12 中旬 v4.37.0 发布（社区文档：稳定版通常在月中，常与最后一个 rc 相同，事实核验所引）
  → cargo xtask engine rebase v4.37.0：0001 干净；0003（io.cpp）上下文失配 1 处，手改 4 行；
    0004（ir_interpreter）干净
  → host-ref 重建 52 分钟（示意），E21 主机子集：通过 N、失败 2（与上月相同的 2 项）
  → 中立性：githash = v4.37.0 的上游提交；2,5xx 个核心库 .olean 头字段与官方包相同，影响集外逐字节相同
  → 跟进账一行：v4.36.0→v4.37.0，冲突 1，改 4 行，工时 1.5 小时，检查器组合：con-ron cb54c9a→<新提交>
演练（0.1）：在 master 上导出 3.2.0 格式，con-ron 与 leanchecker --from-export 各读一次，S 域的读取代码改动量
```

负例一：跟进时发现 v4.32.2 一类的内核可靠性修复（“A malicious meta program can trick the kernel into accepting a proof of False … The bug can be exploited even when using comparator”，事实核验所引发行说明），而 krino 所锁的版本更早——这时补丁版必须跟进（W11），E19 的演练成本决定能多快跟上。负例二：上游补丁版发在旧线上（v4.28.1 于 2026-04-14 发布，在 4.29.0 之后，事实核验的更正），E19 的跟进脚本不能假定“补丁版只在当前线”。负例三：只跟主机不跟设备，设备上的构件与主机演练的版本不同而不自知——跟进账写明每档的版本。

**理论基础**

- **持续重定基。** 树外补丁的维护成本与“距上一次跟进的跨度”近似成正比：跨度越大，冲突越多（Haiku、FreeBSD 的经验：跟进本身不贵，贵在第一次，`lg-language-platforms.md:189`、`:1457`）。所以每月小步跟进比每季大步跳便宜【推断】。
- **没有 LTS。** 没有找到 Lean 的 LTS 声明，FRO 2026-09 至 2027-02 的路线图也没有提（事实核验的更正：“没有 LTS”只能记【未知】）；每个次版本都有破坏性变更段，补丁版 v4.33.1 没有（事实核验）。

**实际应用**

- **发布节奏**：2026 年的稳定版 v4.31.0（06-15）、v4.32.0（07-13）、v4.32.1（07-22）、v4.32.2（07-28）、v4.33.0（08-10）、v4.33.1（08-21）、v4.34.0（09-14）、v4.34.1（09-24）、v4.35.0（10-12）、v4.36.0（11-16）；候选 v4.37.0-rc1（11-18）、rc2（12-02）（调研报告，已核实）；4 月没有新的次版本（事实核验）。
- **FreeBSD ports**：4.36.0 在上游发布当天（2026-11-16）更新（调研报告，已核实）；Makefile 逐版记测试结果（E17）。
- **NetBSD pkgsrc**：落后一版（到 4.35.0，2026-10-17）（调研报告）。
- **Mathlib**：为每个稳定版与 rc 打同名 tag，master 总在最新 rc 上（调研报告）。
- **krepi 的 LG24**：“Lean 出了新的月度版本：钉住的版本不动，除非库缓存或 krino 需要”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1448`；事实核验：这是研究的例子，不是已采纳的规则）。

**接口与结果**

```rust
// 研究草图：跟进账的一行
struct TrackingEntry {
    from: UpstreamBaseline, to: UpstreamBaseline,
    conflicts: Vec<(u16 /*patch seq*/, u32 /*hunks*/)>, lines_changed: u32,
    rebuild: Vec<(String /*profile*/, Duration, bool /*ok*/)>,
    tests: TestSummary,                          // E21 的主机子集
    checker_pins: Vec<(CheckerName, String, String)>,   // 旧提交、新提交
    export_format: (String, String),             // "3.1.0" → "3.2.0"
    neutrality: NeutralityResult,                // 头字段与逐字节比较的结果（第 21 题）
    effort_hours: f32,
}
```

**前置条件**

- 负责人已定（krino 第 3 题）；负责人已定（krino 第 21 题）：补丁格式中立，中立性在演练中核对；负责人已定（krino 第 22 题，2026-12-08）：每月在主机演练，检查点评估是否换锁，锁龄不超过 6 个月，krepi 0.2 的应用一侧 Lean 以 krino 的锁为输入。
- krepi：LG24（每版例行）；`koine@5e653aa1:plans/krepi.md:263`（krepi 证明工具链取 v4.35.0、下限 ≥ 4.32.2，与 krino 的线分开）。
- 规划草案的两个探针：v4.36 到 v4.37 的跟进成本，多版本差异账（每季度一次）；W11（政策）。
- E01（补丁序列）、E02（配方）、E21（测试子集）。

**工程要点**

- **深度（负责人已定，krino 第 22 题，2026-12-08）**：每月对新稳定版在主机上重定基、重建、跑主机子集与中立性检查（自动化，CI 的周期作业上跑，本机经 `heavy.sh`），补丁版必跟；换锁（换次版本）不随演练发生，而在每个检查点评估一次，锁龄不超过 6 个月，换锁经计划变更（W11）。设备上的重验只在换锁时做（推荐默认“E19 的深度”，负责人已接受，krino 第 29 题）。rc 不跟，只在 rc 期间看一次 master 的格式变化（为演练）。
- **检查器组合**：跟随所锁 Lean 版本在 CMake 中钉的检查器提交一起换（调研报告）；con-ron 的新提交要过 S 域的负例集再启用。
- **0.1 的主机演练**：v4.36.0 → v4.37.0 一次真实跟进（补丁序列在 0.1 还很小，主要量配方与检查链的成本）加一次 3.2.0 导出格式的演练。
- **陷阱**：上游“update stage0”的提交会大面积改 `stage0/`，但 krino 不补 stage0（E01），所以不受影响；`src/` 中被补丁触及的文件若被上游重构，冲突会成片出现（`io.cpp` 一带最可能）。
- **规模（研究推算）**：0.1 一个中等任务（第一次演练）；此后每月约 1–4 小时的例行（推断，要由跟进账校正）。

**验证方法**

- 跟进账逐月有记录；每次跟进的产物过 E01 的补丁检查与 E21 的主机子集；演练的结论（改动行数、受影响的 S 域代码）有记录。
- 指标：连续三个月的跟进工时与冲突数，作为 W11 政策复核的输入。等级：A0。

**版本落点**

照代码目录：0.1：主机演练部分；0.2、0.3、0.4、0.5、1.0：逐版例行部分。与研究推导一致。补充：演练内容加“以 G13 的录制包重录并比较差异”，作为 LSP 扩展、RPC 交互目标结构、语义记号图例与排版输出变化的检测器；“跟进”（每月主机演练、补丁版必跟）与“换锁”（W11，检查点评估、锁龄不超过 6 个月、经计划变更）分开，负责人已定（krino 第 22 题，2026-12-08）；演练加中立性检查（第 21 题）。

**风险**

- 补丁随层数增加而增多，每月工时超过 N=2 的承受范围（第 7 题）。缓解：补丁上游化；跟进账提前暴露。
- 上游格式或内核逻辑大改（lean4#14977），检查器组合暂停随包（nanoda、lean4lean 的先例，事实核验）。缓解：S06 的退路；E19 的演练先做。
- 上游的改动让某个补丁再也做不到中立（第 21 题选项文字所说的难处）。缓解：演练提前发现；在换锁之前经计划变更决定。

### E20 Linux 路径上官方工具链的并存

**功能描述**

E20 交付 L7：官方的 `lean-<版本>-linux_aarch64` 发行包不重编、经 krepi 的 Linux 兼容层运行，与 krino 的原生端口分开安装、分开使用。krepi 的 0.9 门第 3 项写“未修改的 Linux 程序在兼容环境里运行（官方 Go 工具链、官方轮子、官方 Lean 发行包）；CAP-13、CAP-21 里用 Linux 路径验收的部分（包安装、二进制扩展、官方 Lean 工具链）在本版关闭”（`koine@5e653aa1:plans/krepi-target-v0.9.md:63`）。krino 一侧要交的是：两套工具链怎样并存、`.olean` 怎样不混用、记录怎样写明所走的路径。负责人已定（krino 第 21 题，2026-12-08）端口保留上游 githash 并开 GMP，所以两条路径的 `.olean` 兼容键相同，装载器不再挡住混用；“不混用”改由目录分开、构件清单与记录的路径字段保证。

官方包的事实【已核实，调研报告与研究时读文件头】：压缩包 609,060,873 字节，解包 3,126 MiB；`libleanshared.so` 有 365 个未定义动态符号，其中 362 个带 GLIBC 版本、最高 `GLIBC_2.27`；调研报告把其中 38 个归为 glibc 或 Linux 专有（多数来自 libuv 的 Linux 后端；分类未逐个复核，事实核验）；`.olean` 头的标志位为 1（GMP）、githash 为 `611c117b…`；`bin/lean`、`bin/lake` 的 RUNPATH 是 `$ORIGIN/../lib:$ORIGIN/../lib/lean`。

**示例**

```text
设备上（krepi 0.9 的兼容环境）：
  /opt/lean-linux-4.36.0/bin/lake build（冻结工程，只用核心库）→ 构建、运行、检查成功
  krino 的原生安装 /<前缀>/bin/lean 指向同一工程 .lake 下由官方工具链产出的 .olean
    → 头字段相同（标志位 1、githash 611c117b，第 21 题），装载器不拒绝；
      krino 的作业按本节规则只用原生路径自己的构建目录，缓存键中的构件清单摘要不符即不复用（S14）
  → krino 的作业记录：path = Linux, toolchain = lean-4.36.0-linux_aarch64（sha256 …）
官方路径产出的导出（leanexport 的 NDJSON）→ 经文件交接给原生的 PF-K（J13）
```

负例一：同一个 `.lake` 目录先被官方 `lake`、后被原生 `lake` 构建，trace 与产物互相覆盖——E20 规定两条路径各用自己的构建目录（或在工程外的工作副本里）。负例二：Linux 路径上的检查结论被记作原生路径的验收——两条路径分别验收（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1396` 的负例二），记录写明路径。负例三：Linux 进程直接向文档服务提交检查结论——krepi 的 Q-107 研究推荐 1.0 之前 Linux 进程不调用文档与 Job（事实核验），交接只经文件（J13）。

**理论基础**

- **兼容层的价值是“上游制品原样可用”**：发行包是上游为 aarch64 Linux 发布并测试过的，兼容层保真到哪里，它就可用到哪里（`lg-language-platforms.md:1400`）。
- **`.olean` 的身份。** 标志位与 githash 构成装载器眼中的兼容键（E05）。第 21 题之前研究写原生端口与官方包的键必不同、两边的库天然不能互装；负责人已定（krino 第 21 题）保留上游 githash 并开 GMP 之后，两边的键相同，库可以互装——这是“可复用官方缓存”的目的，代价是装载器不再防错。混用与否改由 krino 的缓存键（构件清单摘要，S14）与记录的路径字段管；补丁中立时，两边产出的 `.olean` 本应相同（E01 的检查），混用的风险主要在来源不明，而不在格式。

**实际应用**

- **WSL 1**：用上游项目自己的测试套件作兼容层的场景测试（`lg-language-platforms.md:1407`）。
- **elan**：按项目的 `lean-toolchain` 自动下载对应的发行包（调研报告）；设备上固定工具链、离线使用时不需要它（推断）。
- **官方包自带的 C 工具链**：clang、ld.lld 与只用于链接的 glibc 存根（`lib/glibc/`，“use for linking … but not for running”，`script/prepare-llvm-linux.sh:56–61`，转引调研报告）——在兼容层里 `leanc` 照旧用它们。

**接口与结果**

```rust
// 研究草图：工具链实例与它的路径（J 域与 S 域的记录引它）
enum ToolchainPath { Native, Linux }
struct ToolchainInstance {
    path: ToolchainPath, prefix: PathBuf, lean_version: String,
    githash: [u8; 20], olean_flags: u8, package_sha256: Option<[u8; 32]>,   // Linux 路径记官方包摘要
    manifest: Option<Digest>,   // 原生路径记 krino 的构件清单摘要；githash 两边相同，不能区分路径
}
```

**前置条件**

- krepi：LG23（Linux 路径上的语言生态验收，0.9）；LX 域的兼容运行时（0.9）；0.9 门第 3 项；Q-107（Linux 进程的通路，0.8 实例化时问，`koine@5e653aa1:plans/krepi-target-v0.8.md:82`）；Q-081（大件内容的存放，`koine@5e653aa1:plans/krepi-target-v0.5.md:63`）。
- J13（产物的交接）；W15（工具链的安装位置）；S10（记录的路径字段）。
- 事实核验：0.9 的门不点名 krino；krino 的 0.5 收据写作“引用 krepi 0.9 门第 3 项的 Linux 路径收据”（代码目录研究时的疑问之一，处置见共用约定）。

**工程要点**

- **研究的推荐**：官方包作为“验收时安装的可选包”（`lg-language-platforms.md:1408` 的建议），不随机预装；安装在与原生前缀不同的目录；krino 的作业按工程声明的路径选工具链，默认原生。
- **检查**：PF-K 永远用原生构建的检查器（E13），Linux 路径只产出导出（J13）；官方包自带的 con-ron、`leanchecker` 在 Linux 路径上可以跑，但不提交结论。
- **陷阱**：Lake 的 trace githash 用 stage0 树哈希（E16），第 21 题之后工具链的 githash 也相同，原生与官方 `lake` 的 trace 同源；所以构建目录必须分开，不能靠 trace 或 `.olean` 头判断路径。
- **规模（研究推算）**：0.5 一个中等任务（并存规则、路径字段、冻结工程在两条路径各跑一次）。

**验证方法**

- QEMU 与 Pi 5、CM5IO（krepi 0.9）：W13 的冻结工程在官方包上构建、运行、导出；导出交接给原生 PF-K 检查；三个负例。
- 主机：同一冻结工程在真实 Linux 上用官方包跑一次作基准结果（`lg-language-platforms.md:1438` 的缓解）。等级：A0。

**版本落点**

照代码目录：0.5。与研究推导一致。

**风险**

- 兼容层的缺陷表现为上游软件内部难以定位的错误（`lg-language-platforms.md:1438`）。缓解：逐项与真实 Linux 的基准对照。
- 存储：官方包解包约 3 GiB，加原生工具链，32 GB eMMC 吃紧（事实核验：CM5 有 0/16/32/64 GB eMMC 的型号）。缓解：可选包；W15。

### E21 引擎的组件测试与上游测试集

**功能描述**

krino 范围页写“The port of the proof system itself and its component tests belong to the engine's own component”（:22–:24），开放问题一节写“The source of a language engine port and its component tests belong to the engine's component”（:165–:167）；第 3 题之后，引擎的组件在 krino，所以 E21 交付引擎的组件测试：上游测试集在端口上的子集与通过率，按层分三部分（0.2 运行库子集；0.3 前端与检查器；0.4 编译链与 Lake），与 krepi 的联合测试分开登记（联合测试属 krepi，krino 范围页 :45–:47；Z09）。

上游测试集的规模：4.36.0 有 4,568 个测试，FreeBSD 上 2 个失败（`cacheTransfer/test.sh`、`ltarStable/test.sh`）（FreeBSD ports `math/lean4/Makefile:130`【已核实】）；官方 CI 上 Linux aarch64 跑测试 19.7 分钟（调研报告）。上游的测试由 CTest 驱动，测试脚本依赖 bash 与 `tests/util.sh`（FreeBSD 给 `tests/util.sh`、`tests/CMakeLists.txt` 打补丁【已核实】文件存在）。

**示例**

```text
0.2（L0，QEMU 与 Pi 5）：选自上游的编译类测试 + krino 的 L0 样例
  每个测试：主机上 lean -c 生成 C → 交叉编译 → 设备上运行 → 输出与 host-ref 的期望输出逐字节比对
  结果：分母 60、通过 58、不适用 1（用到 TCP）、失败 1（原因：栈溢出走故障而非报告，E07 的已知限制）（示意）
0.3（L1、L1″）：上游展开测试的只核心库子集在设备上的 lean 上跑；Kernel Arena 测试子集给两个检查器
0.4（L2、L3）：编译链与 Lake 的测试子集
```

负例一：某个测试在设备上失败，被从分母里悄悄删去——分母冻结，删除要写原因并进 E17 的“不适用”。负例二：测试需要 bash，而 krepi 0.6 没有 shell——这不是 Lean 的失败；E21 的设备测试由 krino 的测试运行器（不依赖 shell）执行，上游脚本类测试在有 shell 之前记“不适用（平台：无 shell）”。负例三：用主机上的通过率冒充设备上的通过率——E17 分列主机、QEMU、设备。

**理论基础**

- **金样测试。** 上游的大部分测试是“运行 `lean`，把输出与 `.expected.out` 比对”（凭对上游测试目录的一般了解，未逐个核对）；这种测试可以由一个简单的运行器在没有 shell 的系统上执行。
- **主机参考。** 同一补丁序列、同一配置的 `host-ref` 档给出期望输出，设备上的差异就只来自平台（E02）；与上游期望输出的差异另记（来自补丁）。
- **组件测试与联合测试分开。** 组件测试证明引擎在平台上的行为；联合测试证明引擎、平台与界面一起满足用户流程（krepi 的门）。两者分别登记，避免同一结果被计两次（Z09）。

**实际应用**

- **FreeBSD 的测试记录**：逐版写通过率与失败测试名，并附一个逐个运行测试的脚本 `run-tests-one-by-one.sh`（FreeBSD ports `math/lean4/`【已核实】文件存在）。
- **Kernel Arena**：外部检查器的测试集与每日结果（事实核验）；它的 `bugs/` 子集是检查器的负例来源（规划草案的探针）。
- **krepi 的 LG14**：“QEMU：Lean 自带测试的冻结子集（FreeBSD 的维护者记到 4,218 个测试中 2 个失败……可作通过线的参照）”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:931`）。按第 3 题，这个“冻结子集”的组件测试归 krino，krepi 的联合测试引用它。

**接口与结果**

```rust
// 研究草图
struct ComponentSuite {
    layer: Layer, version: Version,
    tests: Vec<TestCase>,                     // 冻结的分母
    runner: Runner,                           // KrinoRunner（无 shell） | UpstreamCtest（主机）
}
struct TestCase { id: String, source: TestSource /*Upstream { path } | Krino { path }*/,
                  expected: Digest, needs: Vec<OsNeed> }
// 结果写进 E17 的 TestSummary
```

**前置条件**

- krino 范围页 :22–:24、:165–:170（组件测试归引擎组件）；第 3 题。
- krepi：LG14（0.8）中“Lean 自带测试的冻结子集”的研究建议；联合测试（Z09）；可写存储与 shell（RT20，0.7）影响哪些测试可在设备上跑。
- E02（`host-ref` 档）、E17（结果的去处）、Z03（负例与金样语料）。

**工程要点**

- **运行器**：krino 写一个不依赖 shell 的测试运行器（Rust，在 krepi 的 Rust 目标上构建；暂名 `engine-test-runner`），读冻结的测试清单，在设备上起 `lean`、比对输出；主机上仍可用上游的 CTest 作对照。
- **子集的选法**：只依赖核心库；不需要网络与 shell；按层标注所需的操作系统能力（E17 的“OsNeed”）。0.2 选编译类与运行库类测试；0.3 选展开、内核、解释器与检查器测试（Kernel Arena 的只核心库子集）；0.4 选 `leanc` 与 Lake 测试。
- **分母冻结**：每版开工时冻结，增删要写原因；不适用的测试计数单列。
- **规模（研究推算）**：0.2 一个中等任务（运行器与 L0 子集），0.3、0.4 各一个中等任务（子集扩充与设备运行）。

**验证方法**

- 主机：同一子集在 `host-ref` 上 100% 通过（或逐项写明上游已知失败），作为设备结果的基准。
- QEMU 与 Pi 5、CM5IO：子集通过率与失败原因；运行器本身的负例（期望输出被篡改时报失败）。等级：A0。

**版本落点**

照代码目录：0.2：运行库子集部分；0.3：前端与检查器部分；0.4：编译链与 Lake 部分。与研究推导一致。

**风险**

- 上游测试依赖 Linux 的细节（路径、`/proc`、shell），设备上可跑的子集很小，通过率的意义有限。缓解：分母按层冻结，krino 自己的样例补足。
- 测试时间在设备上过长（官方 CI 的 4 核 ARM 上 19.7 分钟）。缓解：子集；夜间运行。

## 域内依赖与建议顺序

依赖关系（箭头读作“是……的输入”）：

- E01 → E02 → E03–E08（L0 的运行库各项）→ E21 的运行库子集；E17、E18 汇总它们。
- E03、E04、E05、E06、E07、E08 → E11；E09、E10 → E11（L1 的两项平台关键）。
- E11 → E12（语言服务器）、E14（插件）、E13 的 `leanchecker` 部分；E13 的 con-ron 部分只依赖 krepi 的 Rust `std`，可与 L0 并行。
- E11、E14、E15 → E16（Lake）；E03（改链 krepi 的 libc++）、E05 → E15。
- E19 横跨全域：每次跟进都过 E01 的检查与 E21 的子集。
- E20 只依赖 E05（兼容键）与 E17（声明），与原生端口的进度无关。
- 对其他域：E13 → S04、S05；E11、E12 → G08、G09；E15 → Y01；E10 → Y02；E16 → W01；E06、E08 → J05；E18 → Z14；E17 → Z06、Z16。

建议顺序（与版本落点一致）：

1. **0.1**：E01 的目录与补丁规则；E09 的需求与 E18 的需求 v1（交 krepi 0.2 实例化之前，最急）；E17 的定义；E19 的主机演练（v4.36.0 → v4.37.0 与 3.2.0 导出格式）。0.1 不交设备构件；规划草案的非 glibc 静态 L1 构建探针与基址探针是 E03、E04、E09、E10 的主机证据，研究的推荐是作为 0.1 的主机任务做，结果进 E18 的 v1。
2. **0.2**（配 krepi 0.4 首样例）：E02 的运行库部分 → E03 的切片 → E04 的补丁路线 → E05 的决定 → E06、E07、E08 的 L0 部分 → E21 的运行库子集；E13 的 con-ron 组件测试并行；E18 的首样例批。
3. **0.3**（配 krepi 0.7，L1 可先在 0.6）：E05 的一致重建 → E09 的设备部分、E10 的符号表 → E11 → E12（等 krepi 0.7 的进程与管道）、E14（等 0.7 的 `dlopen`）、E13 的两个检查器 → E04 的事件循环部分 → E21 的前端与检查器子集。
4. **0.4**（配 krepi 0.8 与 kosmo 编程与证明版）：E03 改链 krepi 的 libc++ → E15 → E16 → E04 的网络部分 → E21 的编译链与 Lake 子集。
5. **0.5**（配 krepi 0.9）：E20。
6. **每版**：E17 的更新、E19 的例行；**1.0**：E17 冻结。

E 域篇幅大，共用约定的研究顺序建议分两人（E01–E10 运行库与平台，E11–E21 前端、检查器、编译链、Lake 与跟进）；负责人已定 N=2（第 7 题），这一分法同样可作立项后任务切分的参照【推断】。

## 未纳入本域的内容

- **krepi 的平台适配层本身、镜像配方与联合测试**：krepi 交付（krino 范围页 :35–:47）；本域只写需求（E18）与分界（E01）。
- **检查的语义**：导出的格式、闭包与封存（S01–S03），两个检查器的运行、钉住与合成（S04–S06），分析器、陈述对照、验收策略、记录与可信基（S07–S14）。E13 只做二进制。
- **编译产物的语义**：编译的定义、产物格式、绑定、错误定位、运行的退出原因、证明与程序的标签分离、受限画布、受限模式（Y01–Y11）。E15 只让 `leanc` 可用，E10 只做符号查找。
- **Lake 工程的语义与版本政策**：五类工程、锁定摘要、离线重建、网络与 TLS 错误、Mathlib、缓存、版本政策、库集、冻结工程集、`lake check` 与 `lake comparator` 的取用、工具链的分发（W01–W15）。E16 只移植 `lake` 程序，E19 只做跟进与演练。
- **作业、进程与权限**：PF-C、PF-R、PF-K 的分权，作业模型、取消、预算、内存预算、交接（J01–J13）。E06、E08 只给运行库入口，E14 只写哪个进程要什么权。
- **目标与诊断的取数**：取结果的通道、增量展开、UTF-8 与 UTF-16 的换算（G07–G09）。E12 只让语言服务器在 krepi 上运行。
- **测量方法与预算**：Z01、Z02；本域的“测量”都按 Z01 的方法做。
- **krepi 自己的证明工具链**：`krepi@77b1360:verification/lean-toolchain`（钉 v4.35.0），与 krino 无关。
- **设备上自建 Lean 工具链**：不作要求（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:922`），本域不设代码。
- **LLVM 后端（`--bc`）**：发行版不开（`LLVM` 选项默认关，`lean4@611c117b:src/CMakeLists.txt:76`【已核实】），不移植。
- **WebAssembly、32 位与其他体系结构**：casξ 只有 aarch64；RISC-V 是 krepi 1.1 之后的命名目标（ADR-0065），不在本域。

## 参考文献

**全域共用**

- leanprover/lean4，标签 v4.36.0（提交 `611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9`，2026-11-16），https://github.com/leanprover/lean4/tree/v4.36.0 ；研究时读它的本地稀疏副本（已核对：本文标【已核实】的各行）。
- Lean 4.36.0 官方 linux_aarch64 发行包，https://github.com/leanprover/lean4/releases/download/v4.36.0/lean-4.36.0-linux_aarch64.tar.zst ；研究时读它的文件清单与解出的文件（已核对：清单求和、`.olean` 头、`llvm-nm` 动态符号统计，2026-12-08）。
- 调研报告《Lean 4 与 Lake 移植……》与《krino 的“证明检查”能力》（2026-12-08，项目组工件目录，不入库）：本文“转引调研报告”的出处；其外部来源的核对标注照录。事实核验（2026-12-08，同在工件目录）中判为部分正确或错误的更正已采纳。
- koine 的 krepi 目标域 LG 研究，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md`（LG01 :173–:229、LG02 :231–:281、LG04 :334–:394、LG05 :396–:445、LG14 :890–:941、LG15 :943–:1002、LG21 :1278–:1328、LG23 :1388–:1438、LG24 :1440–:1491）。
- krepi 代码目录 `koine@5e653aa1:plans/krepi-target-codes.md`；krepi 目标全集 `koine@5e653aa1:plans/krepi-target-scope.md`（版本结构 :232–:250、:744、:793）。
- krino 范围页 `krino@cfb0019:docs/scope.md`。

**E01 端口仓库布局、上游基线与补丁集**

- FreeBSD ports `math/lean4`，https://github.com/freebsd/freebsd-ports/tree/main/math/lean4 （4.36.0，2026-11-16；本地 FreeBSD ports `math/lean4/`，已核对文件清单与 Makefile）。
- NetBSD pkgsrc `math/lean4`，https://github.com/NetBSD/pkgsrc/tree/trunk/math/lean4 （到 4.35.0；转引调研报告，已核对）；lean4#14543、issue lean4#14587（转引调研报告，已核对）。
- Debian，DEP-3“Patch Tagging Guidelines”，https://dep-team.pages.debian.net/deps/dep3/ （未核对）。
- Yocto Project，“Patch Upstream Status”，https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html （未核对）。
- Apache Software Foundation，Apache License 2.0，https://www.apache.org/licenses/LICENSE-2.0 （第 4 条 (b)，未核对条文）。
- `koine@5e653aa1:docs/decisions/0007-userspace-standard-libraries.md:35`；`koine@5e653aa1:plans/krepi-target-v0.2.md:104`。

**E02 主机交叉构建配方与自举阶段**

- lean4 `doc/dev/bootstrap.md`、`.github/workflows/ci.yml`、`.github/workflows/build-template.yml`（v4.36.0，转引调研报告，已核对）。
- GitHub Actions 运行 43873551661（v4.36.0 发布流水线）各作业耗时（转引调研报告，已核对）。
- Reproducible Builds，“SOURCE_DATE_EPOCH”规范，https://reproducible-builds.org/specs/source-date-epoch/ （未核对）。

**E03 C++ 运行库与异常展开**

- LLVM 项目，libc++ 主线 `libcxx/include/__locale_dir/locale_base_api.h`（含 `_LIBCPP_LIBC_NEWLIB` 一支），https://github.com/llvm/llvm-project/blob/main/libcxx/include/__locale_dir/locale_base_api.h （2026-12-08 经 GitHub API 读，已核对）。
- LLVM 项目，libc++ 平台支持说明（转引 `lg-language-platforms.md:354` 的 [L24]，已核对）。
- Itanium C++ ABI，Exception Handling，https://itanium-cxx-abi.github.io/cxx-abi/abi-eh.html （未核对）。
- lean4 `script/prepare-llvm-linux.sh`（转引调研报告，已核对）。

**E04 libuv 的处置与事件循环**

- libuv 文档，File system 与 Event loop 两节，https://docs.libuv.org/ （未核对）。
- libuv 源码的平台文件与 `posix-poll.c`（转引 `lg-language-platforms.md:351` 的 [L50]，已核对构建脚本，行数实测）。
- lean4 `src/runtime/io.cpp`、`init_module.cpp`、`uv/event_loop.cpp`、`libuv.cpp`、`process.cpp`（v4.36.0，已核对）。

**E05 第三方库配置 GMP、OpenSSL、mimalloc 与 CaDiCaL**

- lean4 `src/CMakeLists.txt`、顶层 `CMakeLists.txt`、`src/library/module.cpp`、`src/include/lean/lean.h`、`src/runtime/openssl.cpp`（v4.36.0，已核对）；master 的 `lean_openssl_linked_version`（转引调研报告，已核对）。
- Mathlib `Cache/README.md`（缓存键含 githash；转引调研报告，已核对）。
- GMP、OpenSSL、libuv 的许可（转引 `lg-language-platforms.md:1459` 的 [L48]，已核对）；mimalloc 与 CaDiCaL 的 MIT 许可（凭已有知识，未核对）。

**E06 线程、栈与线程局部存储**

- lean4 `src/runtime/thread.cpp`、`thread.h`、`object.cpp`、`src/CMakeLists.txt`（v4.36.0，已核对或转引调研报告）。
- Ulrich Drepper，“ELF Handling For Thread-Local Storage”，2013 年版，https://www.akkadia.org/drepper/tls.pdf （未核对）。
- Lean 参考手册关于线程池大小“is not a hard limit”（转引 `lg-language-platforms.md:248` 的 [L22]，已核对）。

**E07 信号、栈溢出与故障上报**

- lean4 `src/runtime/stack_overflow.cpp`、`stackinfo.cpp`、`interrupt.cpp`（v4.36.0，已核对或转引调研报告）。
- FreeBSD 补丁 `patch-src_runtime_stack__overflow.cpp`（本地 FreeBSD ports `math/lean4/`，文件存在，内容转引调研报告）。
- GCC/Clang `-fstack-clash-protection` 文档（未核对）。

**E08 自身路径、时钟、随机数与用量等小接口**

- lean4 `src/runtime/io.cpp`、`memory.cpp`、`src/Lean/Util/Path.lean`、`src/Lean/Server/Watchdog.lean`（v4.36.0，已核对或转引调研报告）。
- FreeBSD `Makefile` 关于 procfs 的说明（本地，已核对）。

**E09 .olean 映射与用户地址空间**

- lean4 `src/library/module.cpp`（v4.36.0，已核对）；官方包 `Init.olean`、`Init/Prelude.olean` 的头（研究时读取，已核对）。
- raspberrypi/linux `rpi-6.18.y` 的 `bcm2712_defconfig`、`bcm2711_defconfig`（转引调研报告，已核对）。
- Lean Zulip，“Lean eats 6 GB of RAM on WSL in Windows”，2023-12-11（转引调研报告，已核对原帖）；Lean FRO 2024 讲稿（检索摘要，PDF 404）。
- `koine@5e653aa1:docs/research/krepi-target/km-memory-vm.md:286`、`:782`；`koine@5e653aa1:plans/krepi-target-codes.md:558`。

**E10 IR 解释器的符号查找**

- lean4 `src/library/ir_interpreter.cpp`（v4.36.0，已核对）；官方包 `libleanshared.so`、`libLake_shared.so` 的动态符号统计（研究时以 `llvm-nm -D --defined-only`，已核对）。
- Lean 参考手册 4.36.0，“Elaboration and Compilation”，https://lean-lang.org/doc/reference/4.36.0/Elaboration-and-Compilation/ （转引调研报告，已核对）。

**E11 设备上的前端与内核**

- lean4 `src/util/shell.cpp`、`src/Lean/Elab/Frontend.lean`、`src/library/module.cpp`（v4.36.0，转引调研报告或已核对）。
- Lean 参考手册 4.36.0，Supported Platforms，https://lean-lang.org/doc/reference/4.36.0/platforms/ （转引调研报告，已核对）。

**E12 设备上的语言服务器**

- lean4 `src/Lean/Server/README.md`、`Watchdog.lean`、`FileWorker.lean`、`FileWorker/SetupFile.lean`、`src/Lean/Util/LakePath.lean`、`src/runtime/process.cpp`（v4.36.0，已核对或转引调研报告）。
- lean4#15055（`lake check` 把默认内核放进特权分离的进程，转引调研报告，已核对）。
- The Open Group，POSIX `posix_spawn`（未核对）。

**E13 独立检查器的设备构建**

- leanprover/con-ron README 与 `Cargo.toml`（2026-12-07 的 `74a7683f`，转引调研报告，已核对）；leanprover/con-leche README（转引调研报告，已核对）。
- lean4 `src/LeanChecker.lean`（转引调研报告，已核对）；`src/CMakeLists.txt` 中钉住的检查器提交（v4.36.0，已核对）。
- Lean Kernel Arena，https://arena.lean-lang.org/results.json （meta 2026-12-08 19:58:36 UTC，`0dd08822`；转引事实核验，已核对）。
- lean4#16903（2026-11-30 合并，暂停随包附带 nanoda 与 lean4lean；转引事实核验，已核对）。

**E14 插件、共享库目标与动态装载**

- lean4 `src/library/dynlib.cpp`、`src/runtime/compact.cpp`、`src/CMakeLists.txt`（v4.36.0，已核对或转引调研报告）。
- Lean 参考手册 4.36.0，Lake 章（`precompileModules`、`supportInterpreter`），https://lean-lang.org/doc/reference/4.36.0/Build-Tools-and-Distribution/Lake/ （转引调研报告，已核对）。
- `koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`。

**E15 设备本机编译链的引擎一侧**

- lean4 `src/Leanc.lean`、`script/prepare-llvm-linux.sh`（v4.36.0，转引调研报告，已核对）。
- Lean 参考手册 4.36.0，Lake 章“Environment Variables”（`LEAN_CC`、`LEAN_AR`，转引调研报告，已核对）。

**E16 Lake 可执行程序的移植**

- lean4 `src/lake/Lake/Util/Lock.lean`、`src/lake/Lake/CLI/Help.lean`（v4.36.0，已核对）；`Lake/Util/Git.lean`、`Lake/Util/Url.lean`（转引调研报告，已核对）。
- FreeBSD 的 Lake 测试补丁（本地，文件存在）。

**E17 分层能力矩阵与支持范围声明**

- 调研报告（分层与最小可跑集，2026-12-08）。
- `koine@5e653aa1:docs/product/capabilities.md:80`（CAP-21）。
- FreeBSD `Makefile` 的逐版测试记录（本地，已核对）。

**E18 与 krepi PAL 的接口与平台需求包**

- `koine@5e653aa1:docs/architecture/interfaces.md:29`（IF-14）；`koine@5e653aa1:plans/krepi-target-v0.4.md:39`（七类边界的条目文字）。
- 调研报告（操作系统依赖、glibc 接口面、移植难点；已核实）。

**E19 按月跟进上游与升级演练**

- GitHub releases API，https://api.github.com/repos/leanprover/lean4/releases （2026-12-08 读；转引调研报告、事实核验，已核对）。
- Lean 社区，“Tags and branches”，https://leanprover-community.github.io/contribute/tags_and_branches.html （转引事实核验，已核对）。
- `LeanExport/Basic.lean` 的 v4.36.0 与 master 两版（导出格式 3.1.0 与 3.2.0；转引事实核验，已核对）；lean4#16595（转引调研报告，已核对）；issue lean4#14977（转引事实核验，已核对仍开着）。
- Lean FRO 路线图 Y4-1，https://lean-lang.org/fro/roadmap/y4-1 （转引调研报告，已核对）。
- `koine@5e653aa1:plans/krepi.md:263`；`krepi@77b1360:verification/lean-toolchain`（已核对）。

**E20 Linux 路径上官方工具链的并存**

- `koine@5e653aa1:plans/krepi-target-v0.9.md:63`；`koine@5e653aa1:plans/krepi-target-v0.8.md:82`（Q-107）；`koine@5e653aa1:plans/krepi-target-v0.5.md:63`（Q-081）。
- 官方包的 ELF 依赖与 glibc 接口面（转引调研报告，已核实）。
- Raspberry Pi CM5 产品简报（修订 2026-11-02），https://datasheets.raspberrypi.com/cm5/cm5-product-brief.pdf （转引事实核验，已核对）。

**E21 引擎的组件测试与上游测试集**

- FreeBSD `Makefile` 的测试记录与 `run-tests-one-by-one.sh`（本地，已核对）。
- lean4 `tests/` 目录与 CTest 驱动（转引调研报告的流水线耗时，测试结构未逐个核对）。
- Lean Kernel Arena 的测试集，https://github.com/leanprover/lean-kernel-arena （转引调研报告，已核对）。

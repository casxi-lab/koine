---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [Z01, Z02, Z03, Z04, Z05, Z06, Z07, Z08, Z09, Z10, Z11, Z12, Z13, Z14, Z15, Z16]
---

# krino 目标域 Z：横切工程、验证与跨项目衔接

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 Z 域的代码 Z01–Z16，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收；代码的名称与版本落点照代码目录，一字不改；研究层的读法见 [共用约定](../krino-target-foundations.md)。

负责人 2026-12-08 在规划讨论中回答的决定（第 1–12 题，以及研究之后答复的第 16–29 题）写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；研究自己的推荐写作“研究的推荐”，推断写作“推断”。研究的调研报告、规划草案与核验记录在项目组工件目录中，不入库；本文只写结论，核验所作的更正已采纳。

内部引用一律钉提交：koine 写作 `koine@5e653aa1:路径:行`，krino 写作 `krino@cfb0019:路径:行`，下文 `krino 范围页 :行` 指 `krino@cfb0019:docs/scope.md:行`；kosmo、kalyx、krepi 同样带提交。Lean 源码写作 `lean4@v4.36.0:路径:行`（标签提交 `611c117b`），按该标签的稀疏副本核对。外部资料按代码分组列在文末参考文献，研究时标“已核对”“检索摘要”“部分核对”“未核对”的照录；本文没有重新联网核对，凡转引的外部事实都随原标注。结论标“已核实”（研究读到原文或在本地副本上实测）、“推断”或“未知”。文中的 Rust、TOML 与文本片段是研究草图，只说明粒度与形状，名称都是拟定。

krino 现状（已核实）：仓库只有文档、标志、提交钩子与 `xtask/` 的 `cargo xtask check`，共 5 个提交（`krino@cfb0019`，最早 `ccea756`，2026-11-08）；`krino@cfb0019:AGENTS.md:75`「krino itself has no code yet; the only Cargo package is the repository-task」。本域所写的测量、语料、检查、CI 步骤与跨项目登记都还不存在。

## 域概览

Z 域是横切域。它不交付用户能力，而规定 krino 怎样测量与定预算、用什么语料与负例取得证据、怎样给组件定级、怎样在 CI 与本机运行重任务、怎样发布与转公开、怎样防御，以及怎样同 krepi、kosmo、kalyx、kyto 衔接。krino 的特殊之处有三：其一，它的核心产品是“可信的检查结论”，所以证据纪律（主机证据与设备证据之分、“证明通过”的措辞、可信基的声明）本身就是产品的一部分；其二，负责人已把 Lean 引擎移植放进 krino（第 3 题），krino 从此是 krepi 的提供方，而不只是 krepi 平台上的一个应用；其三，krino 的设备版本全部配对在别的项目的门上（第 5 题），跨项目的收据、表态与计划变更请求是它每一版的关键路径。

本域的 16 个代码分五组：

1. **测量与预算**（Z01、Z02）：主机与 Pi 5 的实测方法；启动、取消、响应的时延预算与工具链、库、封存件的存储预算。
2. **证据与验证**（Z03、Z04）：冻结的负例与金样语料；组件的验证等级与主机、设备证据的分别。
3. **仓库工程与发布**（Z05、Z06、Z07、Z15、Z16）：CI 与重任务；标签与标签说明；立项时转公开的暴露复核；仓库布局、依赖政策与工具链固定；范围页、README 与功能文档的状态。
4. **安全**（Z08）：威胁模型。
5. **跨项目衔接**（Z09–Z14）：krepi 的联合测试与收据；整机流程 4 的 krino 部分；kosmo 框架的取用；kalyx 证书的导出目标；kyto 的内存档与键盘意见；对 krepi 的表态与计划变更请求。

与相邻各域的分工：

- 被测量、被验证的对象在各自的域。检查的语义（导出、双检查器、分析器、陈述对照、策略、记录）在 S 域；本域的 Z03 只冻结语料与期望，Z04 只给它们定级。作业的预算与内存预算的换算在 J05、J06；Z01 给出测量方法，Z02 给出整体的时延与存储预算。
- 引擎端口的技术内容在 E 域：给 krepi 的平台需求包是 E18，支持范围声明是 E17，按月跟进是 E19；Z14 只把它们连同 S14、W09、W12、J13 的请求汇成对 krepi 的表态清单与渠道。
- 界面与 kosmo 控件的分工在 I 域（I04 的 IF-25 证明一份、I05 的证明区域、I08 的缩写表）；Z11 只写取用 kosmo 框架的机制、复核与发现的了结。
- Lake 工程与版本政策在 W 域：冻结工程集是 W13，Mathlib 的政策是 W09，工具链在设备上的安装是 W15；Z03 的语料与 W13 的冻结工程分开，Z02 的存储预算读 W15 的落点。

对整个域有约束的负责人决定：

- 负责人已定（krino 第 1 题，2026-12-08）：现在立项，0.1 写代码做主机检查台。所以 0.1 起就要有 CI、语料、测量与发布纪律（Z03–Z07、Z15），不是只写计划。
- 负责人已定（krino 第 3 题，2026-12-08）：Lean 引擎移植（含运行库与 Lake）放进 krino，对 krepi Q-065 提前作答；选项原文写“krino 须先转公开、先有计划；krino 要承担按月跟进补丁”。Z14 的首批请求、Z15 的 `engine/` 布局、Z06 的引擎组件标签说明由此而来。
- 负责人已定（krino 第 5 题，2026-12-08）：六版，0.1 主机检查台、0.2 配 krepi 0.4、0.3 配 krepi 0.7、0.4 配 krepi 0.8 与 kosmo 编程与证明版、0.5 配 krepi 0.9（Linux 路径与桌面联合）、1.0 只配 krepi 1.0。“0.1 的输入在 krepi 0.2 实例化前交”与“流程 4 收据即 krepi 0.8 门第 3 项”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。负责人已定（krino 第 18 题，2026-12-08）：各版的门只认 krino 一侧的组件证据，krepi 的收据只引用，未到时写“设备验收：等待”。Z09、Z10 的收据与 Z14 的三批请求都按这个配对与 krepi 的决定点排。
- 负责人已定（krino 第 6 题，2026-12-08）：立项时就转公开。Z07 的暴露复核是转公开的前提。
- 负责人已定（krino 第 7 题，2026-12-08）：活动位数 N=2，不设证明角色。Z04 由此不设 A2 及以上的形式化门。
- 负责人已定（krino 第 8 题，2026-12-08）：各版的门不依赖整库 Mathlib；0.1 在 Pi 5 8 GB 实测，之后再议 CM5 16 GB。Z01 与 Z13 由此而来。
- 负责人已定（krino 第 10、11、12 题，2026-12-08）：IF-25 证明一份由 krino 规定、kosmo 会签；kalyx 证书由 krino 在 kalyx 0.4 实例化前表态导出目标、导出的 Lean 文件当普通证明作业检查；Unicode 符号用缩写展开，并作为意见提给 kyto 的键盘选型。Z11、Z12、Z13 承接其中的跨项目部分。

各代码的主要位置与首个消费者（目录与 crate 都是暂名，以 krino 交付计划的布局为准；Z15）：

| 代码 | 主要位置 | 首个消费者 |
| --- | --- | --- |
| Z01 | `docs/measurements/` 的方法页与 `xtask measure` 的采样脚本；测量记录（TSV）存在协调记录中 | 0.1 的 Pi 5 8 GB 参考测量；J06 的内存预算 |
| Z02 | krino 交付计划的“预算”一节；版本计划的阈值登记 | 0.4 的设备预算；krepi 的 Q-081 |
| Z03 | `corpus/` 下的样例、负例、期望记录与清单 | 0.1 的主机检查链（S01–S08） |
| Z04 | krino `docs/architecture.md` 的组件表；标签说明 | 0.1 的每个检查点门 |
| Z05 | `.github/workflows/check.yml`；`xtask` 的 lean 步骤与工具链缓存 | 0.1 第一个带 Lean 的 PR |
| Z06 | 注释标签与标签说明；GitHub release 另行授权 | `v0.1.0` |
| Z07 | 转公开的核对单与回读记录（协调记录） | 立项后的首个 krino 任务 |
| Z08 | `docs/security.md`（暂名）；威胁与缓解对照表 | 0.1 的检查链与行模式前端 |
| Z09 | 对 krepi 的联合验收输入（固定提交登记） | krepi 0.4 门第 1 项的 Lean 首样例 |
| Z10 | 流程 4 的 krino 场景与期望记录 | krepi 0.8 门第 3 项 |
| Z11 | 立项 ADR 的复核结论；0.4 的 kosmo 依赖（submodule 或 crates.io） | 0.4 的证明区域 |
| Z12 | 给 kalyx 的导出目标需求文档 | kalyx 0.4 实例化 |
| Z13 | 给 kyto 的意见两份（CM5 变体、键盘） | kyto 0.3 队首的 CM5 变体比较；kyto 键盘选型 |
| Z14 | 对 krepi 的表态清单（两批）与 krino 一侧的平台需求文档 | krepi 0.2 实例化、krepi 0.8 实例化 |
| Z15 | 仓库根的布局表、依赖放行清单、`engine/upstream.toml`、`toolchain/lean.toml` | 0.1 第一个程序包 |
| Z16 | `README.md`、`docs/scope.md`、`docs/features/` | 立项后的首个 krino 任务 |

## 域内共同约定

- **只认托管 CI 的收据。** krino 的门与判据只认托管 runner `ubuntu-24.04-arm` 上 required 检查 `cargo xtask check` 的运行（`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:40`「CI 只用 GitHub 托管的 `ubuntu-24.04-arm` runner」）；本机与 Pi 5 上的运行写“本机核对”或“参考测量”，不作门的证据（研究的推荐，照 kosmo 护栏 4 的做法）。现行 CI 只有一个作业：`krino@cfb0019:.github/workflows/check.yml:17`「runs-on: ubuntu-24.04-arm」。
- **设备证据归 krepi。** 联合测试属 krepi：`krino 范围页 :45`–`:47`「The joint tests that run Lean and Lake on the device belong to krepi. The proof checker's internal workings are not part of krepi.」设备上的结果由 krepi 的 CI 与 HIL 收据证明，在 krino 的检查点记录中引用，不写成 krino 的判据（研究的推荐，同 kosmo 的 B07）。krino 在 krepi 开发镜像上自己跑的组件测试（E21）是组件证据，不是 CAP-21 的证据。
- **主机证据不冒充设备证据。** `krino 范围页 :120`–`:127`「The whole chain runs on the device. … A build assisted by a host computer may be used during development」。主机上从不出现 “Proof passed”（I02）；主机只模拟隔离与权限的次序和状态，不声称做到了隔离（J01）；主机测得的时延与内存只作参考（Z01、Z02）。
- **判据有限、可判定。** 语料、样例、负例、测量项与清单都以“清单文件 @ 提交，共 N 项”冻结：`koine@5e653aa1:docs/governance/task-scoping.md:23`「判据不使用“完整”“全部适用”“所有”“持续”“直到”“不遗漏”“任意”这类开放词」。
- **跨项目只写出处。** 别的项目的门与判据只写出处，不替对方写：`koine@5e653aa1:docs/governance/task-scoping.md:22`「TS-01 任务行即全部范围。」krino 交给 krepi、kosmo、kalyx、kyto 的是需求、输入与意见，用不用、怎样用由对方的任务行定。
- **测量先于定数。** `krino 范围页 :179`–`:182`「No numeric targets for start-up, cancellation or response time have been set; they are set after measurements on a prototype.」本域不写任何数值阈值；阈值在测量之后由负责人定，并在门的测量运行之前登记（Z02）。
- **公开仓库的写法。** krino 自立项起公开（第 6 题）。krino 仓库中的文档与注释不写计划、任务、接口、能力与阶段的编号，也不写私有仓库名：`krino@cfb0019:AGENTS.md:64`–`:68`「Keep milestone, task, proposal and decision numbers, capability and interface codes, stage codes, agent narratives, review histories and evidence ledgers in the project's coordination records outside this repository.」测量记录、语料的审查结论、暴露复核与跨项目登记的对照只记在 koine。
- **版本落点照录代码目录。** “版本落点”一项照代码目录与目标全集的“拆分的代码”写，部分名照录；研究推导与目录分配不同之处在该项写明，汇总与读法见共用约定页的 [域文档与代码目录](../krino-target-foundations.md#域文档与代码目录)；与负责人决定有张力之处不改写决定，汇总见同页的 [研究时对负责人决定的疑问](../krino-target-foundations.md#研究时对负责人决定的疑问)。

## 子功能

### Z01 主机与 Pi 5 的实测方法

**功能描述**

Z01 规定 krino 怎样取得资源与时间的数字：测什么、在什么环境测、用什么工具采样、怎样记录，以及数字怎样交给预算（J06、Z02）、给 krepi 的需求（E18、Z14）与给 kyto 的意见（Z13）。它不定预算，也不定阈值。krino 的规则是 `krino 范围页 :140`–`:142`「Memory budgets are set from measurements on real samples; the proof compiler never gets the board's whole nominal memory.」负责人已定（krino 第 8 题，2026-12-08）：0.1 在 Pi 5 8 GB 实测，之后再议 CM5 16 GB。

测量项分三组（研究的推荐；M1–M10 只是本文的称呼，承接任务改为 krino 的测量项名）：

- **工具链与前端**：解包与 `lean --version`；处理只 `import Init` 与 `import Lean` 的文件（M1）；`LEAN_NUM_THREADS=1/2/4` 下展开并检查一个中等核心库文件（M2）；`lean -c` 到 `leanc` 到运行的小程序（M3）；语言服务器打开 1、2、4 个文件并编辑一次（M6）。
- **Mathlib 与构建**（条件能力，不进门，第 8 题）：取缓存（M4）；导入 `Mathlib.Data.Set.Basic`、一个中等模块与整库（M5）；无缓存构建一个子目标并外推（M9）；从源码构建 Lean 的 stage1（M8）。
- **检查器闭包**（研究补的一组）：对冻结样例（Z03）导出目标声明的依赖闭包，记导出字节数与声明数，同一输入导出两次比 SHA-256（导出是否逐字节确定，研究列为未知）；对同一份导出分别跑 con-ron 与 `leanchecker --from-export`，记墙钟、CPU 与峰值内存；分析器（S07）与陈述对照（S08）的时间；两检查器串行的总时间。
- **地址空间对照**：在 39 位与 47 位用户地址空间的内核上各重复一个导入点（M10），验证 `.olean` 映射退回路径的内存代价（E09）。

**示例**

- 0.1 的参考测量：Pi 5 8 GB，Raspberry Pi OS 64 位，`kernel_2712`（16 KiB 页、47 位地址），NVMe；冻结样例 `core/nat-add-comm` 的导出 2 次 SHA-256 相同，闭包若干声明、若干 KiB；con-ron 与官方内核都接受，各记墙钟与峰值 RSS；同一导入在 `kernel8`（4 KiB 页、39 位）上匿名页明显增大——若是这样，就成为 KM02 需求的实测证据。
- 被拒的情形：用 16 GB 板以 `systemd-run -p MemoryMax=8G` 测得的数字，记录里没有写“模拟”，不被接受为 8 GB 档的结果；冷启动没有先清页缓存的运行，不能与另一次冷启动比较；温度记录显示降频的运行，标为“降频”，不进对照。

**理论基础**

- **文件页与匿名页分开。** `.olean` 靠映射实现零拷贝装载与多进程共享（`lean4@v4.36.0:src/library/module.cpp:286`–`:294`，已核实），映射进来的只读文件页可回收、可共享；真正挤占内存的是匿名页。v4.36.0 的模块系统读模块时会把已有的三级部分都映射进来（`lean4@v4.36.0:src/Lean/Environment.lean:2443`–`:2456`，已核实），虚拟地址与 RSS 都会偏大。所以只记峰值 RSS 会把共享页重复计入多个进程；PSS 按共享方均摊，Anonymous 一栏才对应“这个作业独占多少”。这与 krepi LG 研究的验收写法一致（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:931`）。
- **39 位与 47 位。** `.olean` 基址由模块名哈希取模 `0x7f0000000000` 得出、64 KiB 对齐（`lean4@v4.36.0:src/library/module.cpp:273`、`:288`、`:293`–`:294`，已核实）；放不到基址时退回 `malloc` 加指针修正，不是致命错误（同处 `:528`–`:575`）。树莓派 4 KiB 页的内核只有 39 位用户地址，Pi 5 专用的 16 KiB 页内核是 47 位（已核实原配置）。推断：39 位上大多数 `.olean` 走退回路径，内存翻倍、不共享。M10 正是为验证这一推断。
- **冷与热。** 冷启动前清页缓存（`echo 3 > /proc/sys/vm/drop_caches`），热启动不清；两者回答不同的问题（首次打开与重复打开）。
- **模拟内存档的偏差。** `mem=` 启动参数让内核只看见那么多物理内存，接近真机；cgroup 的 `MemoryMax` 把页缓存也计入限额、并在接近上限时回收文件页，行为与真机不同（推断，未核对 cgroup v2 文档的原文）。两种模拟都要在记录中注明，优先用真板。
- **降频。** Pi 5 在高温时降频，`vcgencmd get_throttled` 的位记录是否发生过降频；降频的运行时间不可比（推断）。

**实际应用**

- 研究的实测方案（`/usr/bin/time -v`、每秒采样 `/proc/<pid>/smaps_rollup`、`vcgencmd`、主测 `kernel_2712`、对照 `kernel8`、NVMe 与 microSD 各一次）是本代码的底稿（研究自标“推断”的方案）。
- Lean Kernel Arena 以 GNU `time` 记墙钟与最大常驻内存，在 8 vCPU、16 GB 的 amd64 runner 上跑（已核实）。它的数字是 x86 上的量级参考，不能当作 Pi 5 的数。
- 社区的 8 GB 观察：“in October, I learned that 8 GB of RAM were not enough to reliably do import Mathlib”，同帖接着说 “The module system and other fixes have helped somewhat”（2025-12-23，已核实原帖）；只能当作 2025 年 10 月的情况，不当现状。Pi 4/5 上构建 Lean、构建 Mathlib、`import Mathlib` 的实测没有找到（记未知）。
- kosmo 对 Pi 5 的参考测量同样只作参考、设备数字由 krepi 的 HIL 给出（kosmo 的 Z13–Z15，`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:1007`）；krino 照同一分工。

**接口与结果**

测量记录是一张 TSV（照 ADR-0078 决策 7 的数据文件方言，存在协调记录中，研究的推荐），每行一次运行：

```text
run_id  date  board  ram_gib  ram_simulated  kernel  page_kib  va_bits  storage
lean_version  lean_githash  item  sample  sample_sha256  threads  cold
wall_s  cpu_s  max_rss_kib  pss_kib  anon_kib  file_kib  throttled  max_temp_c
exit  note
```

- `ram_simulated` 为 `none`、`mem=` 或 `MemoryMax`；`throttled` 为 `get_throttled` 的原值；`item` 是测量项名（如 `export-closure`、`check-con-ron`、`import-mathlib`）。
- 采样脚本放在 krino 的 `xtask measure`（暂名）：只调用 `time`、读 `/proc`，不依赖 krino 的程序包，所以 0.1 早期也能用；结果文件写到被忽略的 `artifacts/`，由会话复制进协调记录。
- 结果分三种：参考测量（Pi 5 Linux，0.1）、组件测量（krepi 开发镜像上 krino 自己跑，0.3、0.4）、设备收据（krepi 的 KM24 与 HIL，引用）。只有第三种是设备证据。

**前置条件**

- 负责人已定（krino 第 8 题，2026-12-08）。
- 板：Pi 5 整板与 CM5 加 CM5IO 是开发板，CM5 为 8 GB 内存、32 GB eMMC（`koine@5e653aa1:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:64`，已核实）。Pi 5 整板的内存档在 koine 中没有读到，负责人已答（krino 第 32 题，2026-12-08）：8 GB。负责人已定（krino 第 28 题，2026-12-08）：以 Pi 5 整板为主测，在 CM5 8 GB 加 CM5IO 上复测；选项文字写明前提是 Pi 5 整板为 8 GB，CM5 与产品同模块作对照，要赶在 kyto 0.3 比较内存档之前。
- 冻结样例与冻结工程：Z03、W13；Lean 版本：W11 锁定的那一版（0.1 用发行包，不用移植版）。
- krepi 一侧的设备测量：KM24 在 0.4 交“首样例的内存画像与板上复验”（`koine@5e653aa1:plans/krepi-target-codes.md:564`，已核实）；krino 只交样例与期望的测量项，不替 krepi 写判据（TS-01）。
- 实机不可用时照 TS-11：相应判据记 NOT RUN（`koine@5e653aa1:docs/governance/task-scoping.md:43`）。

**工程要点**

- **顺序。** 0.1：先在主机上做检查器闭包一组（与 S01–S08 的原型同批，可以在任何 aarch64 Linux 主机上跑），再上 Pi 5 跑 M1–M3、M5、M6、M10 与闭包一组；M4、M8、M9 是条件项，按时间允许做。0.2：Lean 首样例（L0 程序）的内存画像由 krepi 的 Job 给出（KM24），krino 交样例与期望。0.3、0.4：krino 在 krepi 开发镜像上重复闭包一组与前端一组，作为组件测量。
- **预算与规模。** 0.1 的参考测量约 1 个任务、1–2 个 PR（方法页与脚本 1 个，记录在 koine）；Pi 5 上的墙钟以小时计（M8 的 stage1 构建估 1–2 小时，推断）。
- **重任务。** 在本机共用主机上跑 Lean、Lake 与 cargo 经本机的锁脚本（项目组本机规则，不入任何仓库）；在 Pi 5 本机上跑不经锁（推断）。
- **陷阱。** 发行包解包后 3,126 MiB，microSD 上解包与导入都慢，I/O 敏感项要两种存储各测；`/proc/<pid>/smaps_rollup` 对子进程不累加，语言服务器与 Lake 要按进程树逐个采样再求和；`leanchecker` 与 `lean` 在发行包中都是动态链接的 ELF，`leanchecker` 仅 71,320 字节（研究在发行包的本地副本上用 `file` 与文件大小读到，已核实）；运行库在 `libleanshared.so` 中（已核实），所以推断共享库的文件页在检查进程里同样出现，要按文件页计。
- **确定性。** 测量运行不进 CI 的判据（墙钟阈值不进 CI，见“域内共同约定”）；CI 里只跑确定性的部分（导出两次的 SHA-256 是否相同、记录除资源字段外是否逐字节相同）。

**验证方法**

- 方法本身的验证：同一板、同一冷热条件重复 3 次，记离散；`time -v` 的峰值 RSS 与 `smaps_rollup` 的采样峰值对照，差异超过一个采样间隔的变化量时记一条发现（研究的推荐）。
- M10 是方法对一个已知推断的检验：若 39 位与 47 位上匿名页没有显著差异，就推翻研究对 16 KiB 页内核的推断，并改写 E09 交给 krepi 的需求。
- 记录的格式由 `xtask` 的单元测试核对（列数、枚举值、必填）；测量数字本身不进 CI。
- 等级：A0（工具与脚本；Z04）。

**版本落点**

0.1：Pi 5 8 GB 的 Linux 参考部分。方法页、采样脚本与参考测量（Pi 5 整板主测、CM5 8 GB 加 CM5IO 复测，负责人已定，krino 第 28 题；含检查器闭包一组与 39/47 位对照），结果交 J06（Pi 5 8 GB 参考部分）、Z13 与 Z14 首批。

0.2：首样例部分。L0 程序的测量项与期望交 krepi，内存画像引 krepi 0.4 门第 1 项的收据（Z09）。

0.3、0.4：设备部分。在 krepi 开发镜像上重复前端一组与检查器闭包一组，作为组件测量；设备预算的依据（Z02 的 0.4 部分）。

**风险**

- 负责人已定（krino 第 28 题）两块都测：Pi 5 整板主测，CM5 8 GB 加 CM5IO（Raspberry Pi OS）复测，作为与产品同一模块的对照。第 28 题的前提是 Pi 5 整板为 8 GB，负责人已答（krino 第 32 题，2026-12-08）：8 GB。0.1 的测量记录仍记下板上读到的内存档。
- Pi 5 的 Linux 与 krepi 的差异很大（地址空间、映射语义、调度、文件系统）：参考测量只给量级与形状，不能直接搬成 krepi 上的预算；缓解是 0.3、0.4 在开发镜像上复测，并把差异写进 E18。
- 闭包导出的大小未知：Arena 中整个 `Init` 的导出是 331.7 MiB、`Std` 557.2 MiB（已核实），用户定理的闭包是其子集但具体大小未知；若很大，S03 的“封存件作为带版本的附件随文档保存”会撑大文档（见 Z02；怎样随文档保存是目标全集 0.4 的实例化题）。
- 测量占用硬件时间：Pi 5 同时是 krepi 的实验台，排期要与 krepi 的会话协调（推断）。

### Z02 性能、存储与时延预算

**功能描述**

Z02 定 krino 的整体预算项：交互时延（启动、首个诊断、编辑后的诊断、光标处的目标、取消与强杀）、作业时间（导出与双检查、编译与链接、冻结 Lake 工程的构建）、内存（每类 worker 的匿名页与文件页，由 J06 换成作业预算），以及存储（工具链、核心库、检查器二进制、封存件与检查记录、Mathlib 等条件库）。规则是“先测量后定数，阈值预先登记”：0.1 只取参考值，设备预算在 0.4 由测量定出、在门的测量运行之前登记，1.0 冻结。

本代码不做的事：不定 J05 的预算映射（`LEAN_NUM_THREADS`、`--memory`、`maxHeartbeats`），不定 W15 的安装位置，不定 kosmo 的输入到呈现时延（kosmo 的 Z13）；它给这些代码一个共同的预算表与登记规则。

**示例**

- 预算表的一行（草图，数值待测）：`cancel-ack`：从停止请求到 worker 报告“已收到取消”的时延；测量于 Pi 5 8 GB 参考与 krepi 开发镜像；阈值“待登记”；登记的提交与日期。
- 存储预算的一行：Lean 工具链（krino 移植版，含核心库 `.olean` 各部分与检查器）；参考值是官方发行包解包 3,126 MiB，其中核心库的 `.olean` 330.5 MiB、`.private` 1,331.3 MiB、`.server` 31.6 MiB、`.ir` 373.1 MiB、`.ilean` 85.5 MiB（已核实）；移植版的数字在 0.2、0.3 重测。
- 被拒的情形：在门的测量运行之后才写下阈值，并恰好取在测得的值之上——不接受，阈值要先登记；把 x86 runner 上 Arena 的数字直接写成设备预算——不接受。

**理论基础**

- **交互时延的量级。** 0.1 s 内感觉即时、1 s 内思路不断、10 s 以上要进度与取消（Nielsen 1993，转引 kosmo Z13 的参考文献，该处标已核对）。krino 的时延项按这三档归类：目标视图随光标的更新属第一、二档，检查与编译属第三档（要进度、可停止，`krino 范围页 :139`–`:140`「Output, progress and messages are bounded, and the stop control stays usable.」）。
- **取消是协作的。** Lean 语言服务器的取消是协作式的，编辑会取消旧版本的请求与展开（已核实）；协作取消有一段宽限期，超过才强杀 worker（J04）。所以取消时延分两段登记：请求到确认、确认或宽限期满到进程结束。
- **存储是三层。** 只读系统映像中的工具链与库（与 A/B 槽有关，krepi 的 Q-081）、用户工作区中的工程与构建产物、文档中的封存件与检查记录。三层的增长方式不同：第一层随版本跳变，第二层随工程数，第三层随检查次数线性增长。
- **封存件的大小。** S03 规定封存对象取 PF-C 交给 PF-K 的那份导出字节。导出是 NDJSON 文本；Arena 中 `init` 导出 331.7 MiB、`std` 557.2 MiB、`mathlib` 5.89 GiB（已核实；Arena 写 MB，实为二进制单位）。用户定理的闭包只是子集（导出时给出声明清单），但量级未知；所以“每次检查都把导出随文档保存”的存储代价要先测（Z01 的闭包一组）。推断：只保存摘要、在需要复核时按确定的导出重新产生，比保存全文省得多，前提是导出逐字节确定（S03 要测）。

**实际应用**

- krepi 已登记 Lean 工具链与 Mathlib 缓存放 A/B 槽内还是槽外的问题：`koine@5e653aa1:plans/krepi-target-v0.5.md:63`「大件内容（本机工具链、Lean 工具链、Mathlib 缓存、Linux 用户态）放在 A/B 槽内还是槽外」（已核实）。工具链若放槽内，占两份。CM5 的 eMMC 是 32 GB（ADR-0039），两份 3 GiB 级的工具链约占五分之一（推断）。
- Mathlib：构建产物 5.4 GB（2025-07）或 5.94 GiB（koine 记），缓存下载约 376 MiB（已核实原页面或沿用 koine）；设备上从源码构建约 24–26 个处理器小时（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1021`，已核实）。这些属条件能力，不进门（第 8 题）。
- 检查时间的量级：Arena 在 x86 上，con-ron 在 `std` 上 10.0 s、0.61 GiB，官方内核 87.9 s、0.92 GiB（已核实）；Pi 5 的单核比 runner 慢若干倍，倍数未知。
- kosmo 的做法：时延、帧与内存的数值阈值由负责人在测量前定，不在任何代码中（kosmo Z 域“未纳入本域的内容”，`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:1607`–`:1617`）。krino 范围页的写法是“测量之后定”（`:179`–`:182`）。两者不矛盾：先测参考值，再定阈值，阈值在门的那次测量之前登记。

**接口与结果**

预算表（研究草图）：

```text
budget_id     kind      measured_on        reference_run   threshold   registered_at
startup-lean  latency   pi5-8g, krepi-dev  <run_id>        pending     —
first-diag    latency   …
cancel-ack    latency   …
cancel-kill   latency   …
check-small   duration  …
pfk-peak      memory    …   (anon_kib 与 file_kib 分列)
toolchain     storage   …
seal-per-check storage  …
```

- `threshold` 只有 `pending` 或一个带单位的数；`registered_at` 是登记阈值的 koine 提交（计划变更记录）。
- 超出预算的作业结果是资源错误，不是“未通过”：`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:986`「内存上限与时间上限要登记，超限是资源错误，不是“未通过”」（已核实，同一节的工程要点）。

**前置条件**

- Z01 的测量；J06 的换算；W15 的安装位置；S03 的封存件保存方式。
- krepi：Q-081（0.5 实例化时问）、KM24 的内存画像；kosmo：输入到呈现的时延链由 kosmo 的 Z13 与 IF-20 负责，krino 只给“作业结果到达”的时间点。

**工程要点**

- 预算表写在 krino 交付计划（koine）的“预算”一节，阈值经负责人批准的计划变更登记，不写进 krino 仓库的代码（公开仓库只写技术规则，如“超出预算报告资源错误”）。
- 0.1 不定阈值，只登记参考值；0.4 实例化时以 0.3 的组件测量与 0.1 的参考值为依据定设备阈值；1.0 冻结并在发布声明中写明。
- 存储预算要把封存件的保存策略算进去：研究推荐默认只把导出的摘要、大小与可重新产生的输入摘要随记录保存，导出全文按策略（文档设置或空间上限）保留，超出上限的旧导出可删、记录标注“导出未保留，可按摘要重新产生”（推断；依赖 S03 的确定性结论）。
- 规模：0.1 约半个任务（与 Z01 同批写参考值），0.4 一个 S 级任务登记阈值，1.0 随定版复核。

**验证方法**

- 阈值在门的测量运行之前登记：核对登记提交早于测量运行的日期。
- 设备上的阈值核对由 krepi 的收据或 krino 的组件测量给出，按 Z01 的方法；超出时写发现，报负责人看是否调整阈值（经计划变更）还是优化实现。
- 等级：不适用（规则与数据）。

**版本落点**

0.1：参考部分。参考值随 Z01 的 0.1 部分登记，不定阈值。

0.4：设备预算部分。设备阈值在 0.4 门的测量之前登记，存储预算与 krepi 的 Q-081 答复对齐。

1.0：冻结部分。阈值与存储预算随定版冻结，写进发布声明。

**风险**

- 封存件随文档保存的存储代价可能远大于预期（见“理论基础”）；缓解是 Z01 先测闭包大小，S03 的保存策略据此定。
- krepi 的 A/B 槽决定（Q-081）若把工具链放进槽内，eMMC 32 GB 吃紧；缓解是 Z14 首批交存储数字，Z13 请 kyto 在 CM5 变体比较中同时看 eMMC 容量（研究的推荐，不在第 8 题的原文中）。
- 设备阈值依赖 krepi 的调度与文件系统，krepi 的版本前进会改变数字；缓解是阈值按 krepi 的版本标注，复测走 Z01。

### Z03 负例与金样语料

**功能描述**

Z03 冻结 krino 的语料：用来证明“检查链会接受正确的、拒绝错误的、对做不到的事如实拒绝作答”的样例、负例与期望记录。它服务 S 域（检查）、J 域（作业的终态）、Y 域（程序不是证明）与 Z09（给 krepi 的联合验收输入），是 0.1 主机检查台最主要的证据来源。负例的首批取 krepi LG15 的四条负例、研究整理的冻结负例集与探针内容；Kernel Arena 的子集作外部对照。

不做的事：Lake 工程的冻结集在 W13；检查器本身的正确性不由 krino 的语料证明（检查器是上游组件，krino 只登记出处与摘要，Z04）；陈述写错（形式化与原意不符）无法由机器发现，语料只登记这条限制（S08）。

**示例**

首批（0.1）语料的清单草图，每项写期望的检查结论与验收结论（状态模型见 S11）：

| 项 | 内容 | 期望的检查结论 | 期望的验收结论（默认策略） |
| --- | --- | --- | --- |
| 正例一 | 只用核心库的定理（如自然数加法交换律） | con-ron 接受，官方内核接受；公理为空或在三条标准公理之内 | 满足 |
| 正例二 | 用到 `Classical.choice` 的定理 | 两者接受；公理含 `Classical.choice` | 满足 |
| 负例一 | 封存后的导出改一个字节 | 摘要不符，不送检查器 | 出错（封存不符），不显示通过 |
| 负例二 | 定理用 `sorry` | 官方内核接受；con-ron 拒绝作答（`sorryAx` 是公理，推断）；分析器列出 `sorryAx` | 不满足（未完成项） |
| 负例三 | 自定义 `axiom` | 官方内核接受；con-ron 拒绝作答（已核实）；分析器列出该公理 | 不满足（非标准公理） |
| 负例四 | `native_decide` | 官方内核接受；con-ron 拒绝作答；分析器列出 `_native` 公理 | 不满足（原生求值） |
| 负例五 | 依赖中以绕过内核的方式注入的错误声明 | 两检查器重放闭包，拒绝 | 不满足（拒绝） |
| 负例六 | 证明侧把命题换成更弱的命题 | 检查器可能接受；陈述对照不符 | 不满足（陈述不符） |
| 负例七 | 程序返回 `true`、编译成功 | 不产生检查记录 | 不适用；状态只为“运行完成”（Y07） |
| 负例八 | 不终止的展开或程序 | 超出预算，先取消后强杀 | 作业终态“被停止”，没有检查记录（J03、J04） |
| 负例九 | 导出首行的格式版本不认识 | 拒绝读入 | 出错（格式不支持）（S01） |
| 负例十 | 截断的 NDJSON | 解析失败 | 出错，不是“拒绝”（S11） |

另有 Kernel Arena 的 `bugs/` 子集：上游登记的“在某个检查器（含官方内核）中真实发现过的可靠性缺陷或崩溃”，期望为拒绝（已核实）。

**理论基础**

- **“拒绝”“拒绝作答”与“出错”要分开。** Arena 的退出码约定是 0 接受、1 拒绝、2 拒绝作答（已核实）。con-ron 遇到不认识的公理时拒绝作答而不是拒绝：“an axiom it does not recognise makes it decline the stream rather than reject it”（已核实）。所以负例二到四的期望不是“两者都拒绝”，而是“官方内核接受、con-ron 拒绝作答、分析器列出”，合成的结论由 S06 的规则给出。把拒绝作答错当成拒绝，会把“证明正确但用了自定义公理”误报为“证明错误”。
- **分析器不读 `.olean` 的预算清单。** `#print axioms` 对导入的声明读 `.olean` 序列化时预先算好的清单（`lean4@v4.36.0:src/Lean/Util/CollectAxioms.lean:31`–`:45`、`:101`–`:131`，已核实），所以负例五一类的注入要靠检查器重放闭包来挡，分析器只读导出（S07）。
- **原生求值只表现为公理。** 自 lean4#14953 起原生求值表现为 `_native` 公理，外部检查器无法复核：“External checkers (lean4checker, comparator) cannot check such proofs”（已核实）。负例四验证这一点被如实报告。
- **陈述对照的边界。** 负例六能挡住“证明侧换了命题”，挡不住“陈述本身写错”；Lean 参考手册把“定理是否有有效证明”与“陈述的含义”分开，Lean 只能检查前者（已核实）。

**实际应用**

- krepi LG15 的四条负例：改一个字节、占位证明、程序返回 `true`、PF-K 试图装载插件（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`，已核实）。其中“改 `.olean` 的一个字节”在负责人选定封存导出之后改为“改导出的一个字节”（S14，第 4 题）；插件一条是平台权限的负例，属 J01 与 krepi 的联合测试。
- Lean Kernel Arena：278 个测试（150 个应接受、98 个应拒绝、30 个两者皆可），其中 `bugs/` 41 个、`tutorial/` 141 个（2026-12-08 生成的 `results.json`，已核实）；官方内核与 con-ron 在本轮都没有“接受了应拒绝的”（同处）。仓库的许可在研究中未读到（未核对）；取用前要核对。
- Mathlib CI 每天跑 `leanchecker --fresh` 并用 nanoda 检查整个 Mathlib 的导出（已核实）；SafeVerify 检查重放、三条标准公理、不许 `partial` 与 `unsafe`（同处）。krino 的语料与这些做法对齐，但规模小得多。
- krepi 的证明门以 comparator 的 `permitted_axioms` 排除 `sorryAx`（ADR-0023，已核实）；krino 的默认策略同样排除。

**接口与结果**

语料的目录与清单（研究草图，名称拟定）：

```text
corpus/
  manifest.tsv        # id, kind, path, lean_version, expect_check, expect_accept, note
  core/<id>/Main.lean, lean-toolchain, expect.record.json
  neg/<id>/...        # 每个负例一个目录，附构造方法（如何改字节、如何注入）
  arena/<id>.ndjson.zst + SOURCE  # 外部导出，附来源 URL、版本与摘要
  jobs/<id>/...       # 不终止、超输出等作业负例
```

- `expect_check` 取值：`accept`、`reject`、`decline`、`error:<种类>`，按检查器分列（`con-ron=decline;official=accept`）；`expect_accept` 取值：`met`、`not-met:<理由>`、`n/a`。
- 期望记录（金样）是 S10 的检查记录去掉资源字段与时间后的规范化 JSON；比较时逐字节相同。资源字段只登记上界，不进金样。
- 每个 Lean 版本一份清单；跟进新版本时（E19）重跑，期望改变的项逐项写理由。

**前置条件**

- S01–S11 的接口（导出、封存、检查器、分析器、陈述对照、策略、记录与状态模型）；J03、J04 的终态与取消；Y07 的标签分离。
- 负责人已定（krino 第 4 题，2026-12-08）：默认验收策略只认三条标准公理。
- Lean 版本（W11）与检查器组合（S06）。

**工程要点**

- **构造可复现。** 负例不手改文件入库，而是入库“正例加构造脚本”：改字节的位置与新值、注入的方式（例如用 `debug.skipKernelTC` 或 `addDeclWithoutChecking` 在依赖模块中加入错误声明，推断写法）由 `xtask corpus build` 生成，生成物进被忽略的 `artifacts/`，其摘要进清单。
- **规模。** 0.1 首批约 12–20 项（正例 3–5、负例 10 左右、Arena 子集 5–10 个小导出），每项只依赖核心库，以便在托管 CI 里跑完（Z05）；Arena 的大语料（`mathlib` 5.89 GiB）不进 CI。
- **外部导出的取用。** Arena 的导出是不可信数据：只作为 PF-K 的输入，不在 PF-C 中执行；存放时压缩并记 SHA-256 与来源。
- **陷阱。** 负例二的期望依赖“`sorryAx` 使 con-ron 拒绝作答”这一推断，要在首批中实测确认；`partial` 与 `unsafe` 的处理未知，先作为“待测”项登记，结果写进 S06 的规则。导出默认不含 `unsafe` 与 `mdata`（S01），语料要包含“依赖闭包里有 `partial` 定义”的样例来测拒绝作答。

**验证方法**

- 语料自身的核对：清单与目录一一对应、每项有期望、构造脚本可重放（同一输入两次生成的摘要相同）；由 `xtask` 的检查步骤机械核对。
- 语料对检查链的作用：每个负例都必须让链给出期望的结论；任何一项不符写一条发现，当前任务不改期望（TS-08）。
- 单点变异：对分析器与策略求值做变异（删去一条公理的判定、把 `decline` 当作 `reject`），语料应至少有一项失败；这是检验语料“咬得住”的办法（研究的推荐，照 kosmo 评审中单点变异的做法）。
- 等级：语料是 A1 组件（分析器、策略求值、记录绑定）的契约测试与负例来源（Z04）。

**版本落点**

0.1：首批部分。主机上的正例、十条左右负例、Arena 小子集与期望记录。

0.2：补充 L0 程序的运行负例（返回 `true`、超时、超输出）与给 krepi 0.4 首样例的期望。

0.3：补充设备上的前端与检查器负例（地址空间退回路径下的结果一致、拒绝作答在设备上同样报告）。

0.4：补充文档与端点的负例（未认证的会话提交结论被拒、文件改动后旧记录陈旧）与流程 4 的场景（Z10）。

0.5：补充 Linux 路径交接的负例（J13：交接的导出摘要不符被拒）。

1.0：复核全部期望，随记录格式冻结。

**风险**

- 期望写错（例如把拒绝作答写成拒绝）会使测试“通过”而语义错误；缓解是每个期望写出依据（核验结论、上游说明或实测），评审核对。
- 每月的 Lean 版本可能改变负例的结论（例如内核翻新、导出格式 3.2.0）；缓解是 E19 的演练先跑语料，变化逐项登记。
- Arena 子集的许可未核对；未核对前只引用其公开数据、不入库其文件。
- 语料只覆盖核心库：依赖 Mathlib 的工程在设备上不进门（第 8 题），所以 Mathlib 相关的负例（缓存的 githash 或大数标志不符、部分导入）只作条件测试，在 W09。

### Z04 验证分级

**功能描述**

Z04 给 krino 的每个组件定验证等级（逐组件“主机验证或设备验证”的状态以 E17 的分层矩阵为唯一主表，本代码与 Z06、Z16 都引它），写明登记在哪里、标签说明怎样写，以及主机证据与设备证据怎样分列。等级的定义取 krepi 交付计划的验证分级：`koine@5e653aa1:plans/krepi.md:223`「等级按组件的角色定，不按所在仓库定。」A0 是测试与收据，A1 是 `requirements.md` 与 `contract.md`、契约测试与负例、对不可信输入的模糊测试，A2 是可执行的 Lean 规格（`koine@5e653aa1:plans/krepi.md:227`–`:229`，已核实）。负责人已定（krino 第 7 题，2026-12-08）：不设证明角色。研究的推荐是 krino 到 1.0 只用 A0 与 A1，形式证明（A2 及以上）不进 krino 的门；1.0 复核时再议。

研究推荐的等级表（按角色）：

- **A1**：NDJSON 导出的读入与版本头核对（S01）、封存与摘要（S03）、公理与 `sorryAx`、`_native` 分析器（S07）、陈述对照（S08）、验收策略的求值（S09）、检查记录的绑定与陈旧判定（S10、S13）、检查结论与验收结论的状态模型（S11）、作业状态机与唯一终态（J03）、UTF-8 与 UTF-16 位置的换算（G07）。它们或读不可信输入，或决定“证明通过”能否出现。
- **A0**：行模式前端（I01）、取结果的通道适配（G08）、编译与运行的编排（Y 域）、Lake 的编排（W 域）、测量与语料工具（Z01、Z03 的脚本）、引擎端口的补丁与配方（E 域；以上游测试子集与组件测试为证据，E21）。
- **不定级、只登记出处**：两个指定检查器（con-ron、`leanchecker`）与导出器 `leanexport` 是上游组件，krino 不给它们定等级，只在记录与标签说明中写版本、提交与二进制摘要，并引用上游的证据（con-ron 对 con-leche 的精化证明、Arena 的结果）。

**示例**

`v0.1.0` 的标签说明逐组件写：“导出读入 A1（契约、负例 9 项、对 NDJSON 的性质测试与模糊测试）；分析器 A1；策略求值 A1；行模式前端 A0；检查器：con-ron（提交、SHA-256）与 `leanchecker`（Lean v4.x.y，githash 与二进制摘要）随 Lean 发行包，未由 krino 定级；全部只在主机上运行，设备验收：无。”不写“已验证”，不写“Proof passed”。

被拒的写法：“krino 的证明检查已经过形式验证”——krino 没有 A2 以上的组件，检查器的精化证明属上游 con-ron，不能借来说 krino。

**理论基础**

- **按角色定级。** 等级反映组件对什么性质负责（`koine@5e653aa1:plans/krepi.md:223`）。krino 的检查链中，决定结论的“逻辑可信基”是两个检查器内核与分析器（S12）；分析器与策略求值虽小，却直接决定“证明通过”能否显示，所以取 A1 并要求负例与模糊测试。
- **A1 的模糊测试要求。** A1 包括“对不可信输入的模糊测试”（`koine@5e653aa1:plans/krepi.md:228`）。krino 的不可信输入是导出（可能是构造的恶意导出，Z08）、Lean 输出的 JSON（经语言服务器取得）、用户的 Lake 清单；它们的读入组件都要带模糊测试。
- **为什么不做 A2。** A2 是可执行的 Lean 状态机与规格测试定理（`:229`），要有人写规格、有人审；负责人不设证明角色（第 7 题），N=2 的人力也不宜承担。krepi 自己对三门（LG15）的等级也是 A1（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:992`「等级：A1」，已核实）。作业状态机的取消与回收在 krepi 一侧是 A2（`koine@5e653aa1:plans/krepi.md:236`），krino 的作业状态机建在它之上，取 A1 并以 krepi 的 A2 为前提（推断）。
- **主机证据与设备证据。** 等级与环境正交：同一个 A1 组件，主机上的契约测试通过不代表设备上通过；标签说明按环境分列（krepi 的“与板的档次”一条，`koine@5e653aa1:plans/krepi.md:243`）。

**实际应用**

- kalyx：功能一律按 A0–A1 关闭，证明只落在地基上（kosmo Z06 转引 `plans/kalyx.md`）；kosmo：可信核心以外取 A0–A1，A2 只落在显示服务器的可信核心（`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:436` 一节）。krino 没有相当于可信核心的状态机，不需要 A2（推断）。
- Cedar 的经验：证明找到 4 个缺陷、差分随机与性质测试找到 21 个（kosmo Z 域参考文献，该处标已核对）。说明 A1 的测试是主要的缺陷来源。
- comparator 与 SafeVerify 都是小程序，靠测试与社区使用建立信任，没有形式证明（已核实其做法）。

**接口与结果**

- krino `docs/architecture.md`（暂名）的组件表：组件（crate 或目录）、角色、等级、达到的版本、证据（feature 文档的契约与编号需求、负例数、模糊测试入口、语料清单）。任务行的“V：”与它一致。
- 标签说明：逐组件写等级；写明只在主机上验证的部分、设备验收的状态（引用 krepi 的收据）；上游检查器写版本与摘要、注明未由 krino 定级（Z06）。

**前置条件**

- 负责人已定（krino 第 7 题，2026-12-08）。
- 设计 ADR（krino 0.1 的首个决策任务，推断）给出组件表的首版。
- Z03 的语料是 A1 的负例来源。

**工程要点**

- A1 组件的 feature 文档写编号需求，每条指向测试名（同 kosmo 的做法）；公开仓库中的需求编号是仓库内的编号，不是计划编号（Z15 的写法规则）。
- 模糊测试：`cargo-fuzz` 需要 nightly（kosmo Z08 参考文献，该处标已核对），而 krino 固定 1.99.0 稳定版（`krino@cfb0019:rust-toolchain.toml:3`）。研究的推荐：required 检查中跑稳定版的性质测试（生成随机与变异的 NDJSON 行），`cargo-fuzz` 放在单独的、非 required 的作业或本机运行，结果写发现（推断）。
- 引擎端口（C 与 C++ 的补丁）不按 A1 写契约；证据是上游测试子集的通过率与组件测试（E21），等级记 A0，并在支持范围声明中写明（E17）。

**验证方法**

- 每个检查点门核对组件表逐组件写了等级、标签说明与组件表一致。
- A1 的证据在托管 CI 中通过：契约测试、Z03 的负例、性质测试；模糊测试的运行记录在协调记录中。
- 1.0 复核：等级表是否仍合适、是否有组件要升 A2（推荐默认“到 1.0 只用 A0–A1，1.0 时复核”已由负责人接受，krino 第 29 题；1.0 的复核结果报负责人）。

**版本落点**

0.1：分级部分。0.1 的等级表由设计 ADR 写进组件表，各实现任务的“V：”照它写。

1.0：复核部分。定版时复核等级表与标签说明的写法。

**风险**

- 等级用语膨胀：把 A1 写成“已验证”，或把上游检查器的精化证明说成 krino 的；缓解是标签说明的模板与评审核对（Z06）。
- 不设 A2 使“证明通过”的显示规则只有测试作证据；缓解是规则小而表驱动（I03、S09），负例与变异测试覆盖每一行。
- 引擎端口的补丁按 A0 管理，补丁错误可能影响检查结论（如运行库的大数实现）；缓解是检查结论由两个独立检查器给出，其中 con-ron 不依赖 Lean 运行库（S12）。

### Z05 CI 与重任务

**功能描述**

Z05 规定 krino 的托管 CI 跑什么、怎样装 Lean 工具链、怎样缓存、时间预算多少，以及本机的重任务怎样运行。规则的底线是 ADR-0029 决策 4：CI 只用 GitHub 托管的 `ubuntu-24.04-arm`，`main` 的规则集要求 `cargo xtask check` 一项检查（`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:40`，已核实）。krino 现行的 CI 只有这一个作业，装 Rust、跑 `cargo xtask check` 并上传收据（`krino@cfb0019:.github/workflows/check.yml:14`–`:42`，已核实）。

0.1 起 krino 有了要调用 Lean 的代码与语料（S、G、Y、Z03），CI 要在不改规则集名字的前提下装上 Lean 发行包并跑检查链。本代码定：工具链的获取与核对、缓存键、哪些 Lean 步骤进 required 检查、时间预算、非 required 的周期作业（引擎端口的构建与上游测试子集、模糊测试）、本机重任务的规则。

**示例**

- 一个 PR 改了分析器：`cargo xtask check` 依次跑现有的格式、提交、文档、工作流检查，再跑 `lean` 步骤：按 `toolchain/lean.toml` 下载或从缓存取 `lean-4.x.y-linux_aarch64.tar.zst`，核对 SHA-256，解包到 `target/lean/`；对 `corpus/` 的主机语料跑导出、双检查器、分析器与陈述对照，期望记录逐字节相同；写进收据。
- 被拒的情形：工具链的下载摘要与 `toolchain/lean.toml` 不符，检查失败并报告“工具链摘要不符”，不改用 `elan` 取最新版；某个负例在 CI 上需要 Mathlib，不能进 required 检查，移到条件测试。
- 每周的周期作业：从源码构建端口的 stage1（E02），跑上游测试子集（E21），结果作为附件上传，不阻断 PR。

**理论基础**

- **规则集只认一个名字。** 规则集的 required_status_checks 是 `cargo xtask check`（ADR-0029 决策 4）。加一个新的 required 作业要改规则集，要负责人批准（照 kosmo 的时间预算规则：要拆作业或加 required 检查时由负责人批准，`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:65`–`:76` 的“时间预算”一条）。所以研究推荐把 Lean 步骤放进同一个 `cargo xtask check`，而不是另开 required 作业。
- **工具链由摘要钉住。** 发行包按提交锁死 `.olean`（`CHECK_OLEAN_VERSION`，已核实），检查器随发行包钉住在一起测过的提交（已核实）；所以 CI 装的工具链必须与 W11 锁定的版本与摘要完全一致，否则检查记录里的“Lean 版本与 githash”与真实运行不符。负责人已定（krino 第 21 题，2026-12-08）：端口只用格式中立的补丁，保留上游 githash，所以 githash 区分不了官方发行包与 krino 端口；记录与锁另写工具链的二进制摘要与端口的构件清单摘要（E01、S10）。
- **托管 runner 的容量。** 公开仓库的 arm64 Linux runner 为 4 vCPU、16 GB 内存、14 GB SSD，作业上限 6 小时，仓库缓存默认上限 10 GB（kosmo Z 域参考文献共用一节，该处标已核对；本文未重新核对）。Lean 发行包压缩 609 MB、解包 3,126 MiB（已核实），放得下；从源码构建 Lean 在同类 4 核 ARM 运行器上约 45 分钟、测试约 20 分钟（已核实），不宜每个 PR 都跑。
- **公开后免计费。** 私有期间每次运行计入组织的 Actions 分钟（ADR-0029 决策 4）；负责人已定立项时转公开（第 6 题），公开仓库的 arm64 runner 免费（GitHub 2025-01-16 的更新说明，kosmo Z 域参考文献，检索摘要）。

**实际应用**

- kosmo 的时间预算：`cargo xtask check` 在托管 runner 上目标 10 min、上限 20 min，超过上限的 80% 登记发现（负责人为 kosmo 定的 B17，kosmo Z 域“域内共同约定”）。krino 可以照抄这一形状，数值由 krino 立项时定（研究的推荐）。
- Mathlib 的 CI 在网络隔离下构建，并先用 curl 验证隔离有效（已核实）；它每天单独跑 `leanchecker --fresh` 与 nanoda 的全库检查，不在每个 PR 上跑（同处）。krino 把大语料与端口构建放进周期作业，是同一种分层。
- Lean 上游 CI 每周一自动把 con-ron、lean4lean、nanoda 等检查器的钉住版本更新到上游最新（lean4#16900，已核实）；krino 的周期作业可以在 Lean 的 rc 上跑语料，作为 E19 升级演练的早期信号。

**接口与结果**

- `toolchain/lean.toml`（暂名）：

```toml
version = "4.x.y"
githash = "<40 位>"
archive = "lean-4.x.y-linux_aarch64.tar.zst"
archive_sha256 = "<64 位>"
url = "https://github.com/leanprover/lean4/releases/download/v4.x.y/…"
checkers = { con-ron = "<sha256>", leanchecker = "<sha256>", leanexport = "<sha256>" }
```

  例：研究下载的 v4.36.0 包，压缩包 609,060,873 字节、SHA-256 `35471998…fdb3e726`，包内 `con-ron` 3,833,096 字节、SHA-256 `79cea62c…d57c03ff`，`leanchecker` 的 SHA-256 `a9c9e6e0…6c7a06`（在本地副本上计算，已核实；上游是否发布官方摘要未核对）。
- 收据：`cargo xtask check --receipt` 现有的收据加 `lean` 一节：工具链版本与摘要、语料清单的摘要与项数、每项的结论与是否与期望相同、步骤用时。
- 缓存键：`lean-${version}-${archive_sha256}`；命中时仍核对解包后关键二进制的摘要（缓存是可写的，推断）。

**前置条件**

- ADR-0029 决策 4；W11 的版本锁定；Z03 的语料；Z15 的布局。
- required 检查的范围与时间预算：负责人已接受推荐默认（krino 第 29 题，2026-12-08），核心库小语料进 required 检查（目标 10 min、上限 20 min），大语料与端口构建放周期作业。
- 公开（Z07）之后的计费读法；Actions 设置的责任人：`koine@5e653aa1:plans/koine.md:58` 只管“动态 workflow”（Dependabot、Copilot 审查、GHAS）启用前的试运行，没有项目会话的仓库转告负责人，不是一般的“Actions 设置责任人”规定；krino 立项后 Actions 设置由 krino 的项目会话在负责人授权内管（推断）。

**工程要点**

- **步骤次序。** 先跑不需要 Lean 的步骤（格式、提交、文档、Rust 测试），再装工具链跑 Lean 步骤，失败早报。
- **不在 CI 中用 `elan`。** 直接下载钉住的发行包并核对摘要，避免 `elan` 解析出别的版本；`lean-toolchain` 文件只给语料与 Lake 工程用，`xtask` 核对它与 `toolchain/lean.toml` 一致。
- **周期作业**（非 required）：端口的交叉构建与上游测试子集（E02、E21，从 0.2 起）、`cargo-fuzz`（Z04）、在 Lean rc 上跑语料（E19）、较大的 Arena 导出。作业结果作为附件，失败写发现，不阻断合并。
- **本机重任务。** 在本机共用主机上跑 `cargo`、`lake build`、`lake env lean` 与 Python 主机测试经项目组的锁脚本（本机规则，不入任何仓库）；Pi 5 本机的测量不经锁（Z01）。
- **预算。** 研究的推荐：Lean 步骤在 0.1 的首批语料上目标 5 min 以内（核心库的小样例、两个检查器各跑一遍）；整个检查的数值预算照 kosmo 的形状由负责人定。
- **规模。** 0.1 约一个 S 到 M 级任务：工具链获取与缓存、`lean` 步骤、收据一节，1–2 个 PR。

**验证方法**

- `xtask` 的工作流检查步骤（`krino@cfb0019:xtask/src/workflows.rs` 已有）扩展到核对：新增的作业 `runs-on` 只用 `ubuntu-24.04-arm`、action 以完整提交 SHA 钉住、周期作业没有被设为 required。
- 摘要不符、缓存损坏、下载失败三种负例在 `xtask` 的测试中以假下载模拟。
- 收据的 `lean` 一节由检查点门核对（工具链版本与 W11 一致）。
- 等级：A0（工具）。

**版本落点**

0.1。工具链获取与核对、`lean` 步骤进 required 检查、周期作业的框架；以后各版只加语料与周期项，不另设落点。

**风险**

- Lean 步骤拖长 required 检查，超过时间预算；缓解是只把核心库的小语料放进 required，其余放周期作业。
- 上游重新发布或撤下某个发行包（摘要变化）；缓解是摘要不符即失败并写发现，不自动接受新包；必要时在协调记录中保存一份发行包的副本摘要（推断）。
- 托管 runner 的规格或计费政策改变；缓解是周期作业的规模可调，required 检查保持小。

### Z06 发布、标签与标签说明

**功能描述**

Z06 规定 krino 每一版怎样打标签、标签说明写什么、GitHub release 与二进制发布怎样授权（标签说明中逐组件的主机或设备状态引 E17 的主表，不另登记）。负责人第 2 题（立项 ADR 写定完整版本结构，照 kalyx ADR-0024）由立项 PR 承担，不进代码；各版的门写在立项 ADR 与目标全集中，本代码只按门打标签。负责人已定（krino 第 1、5 题，2026-12-08）：0.1 起写代码，六版各有门；研究的推荐是每版过门时在 `main` 上 CI 通过的合并提交打注释标签 `v0.y.0`，设检查点的另打 `v0.y.0-dev.N`，每个标签都由负责人逐个授权（TS-11），立项与实例化的 ADR 不预先授权标签（照 kosmo 的规则，`koine@5e653aa1:plans/kosmo.md:163`，已核实）。

标签说明就是发布说明，逐组件写：等级（Z04）、只在主机上验证的部分、设备验收的状态（引 krepi 的收据，不写 krino 自己的设备判据）、Lean 版本与 githash、检查器组合（名字、提交、摘要）、导出格式版本、支持范围声明的摘要（E17）、已知的拒绝作答类别，以及引擎端口的补丁数、上游基线与构件清单摘要（E01；githash 照第 21 题保留上游值，端口的身份靠构件清单摘要）。不写“已验证”“verified”“Proof passed”一类笼统说法。

**示例**

`v0.1.0` 的标签说明（草图）：

```text
krino 0.1.0: host checking bench.
Runs on a host computer only; nothing in this release runs on the casξ device.
Lean 4.x.y (githash …); checkers bundled with that release:
  con-ron <commit> (sha256 …), leanchecker (same githash);
export format 3.1.0.
Components and test levels: export reader, axiom analyser, statement
comparison, acceptance policy and check record: contract-tested with
negative samples; line-mode front end: tested.
A host check that meets the default policy is reported as
"policy met on host"; "Proof passed" is never shown on a host.
Known declines: custom axioms, native evaluation (`_native`), sorry.
```

被拒的写法：“krino 0.1 verifies Lean proofs”；“Lean 4 fully supported”——前者把主机检查说成验证，后者违反 `krino 范围页 :124`–`:125`「A small checker that runs, or a matching CPU architecture, is no evidence of full Lean support.」

**理论基础**

- **标签是声明。** 标签说明是对外的唯一发布说明，读者据此判断能信什么；所以措辞纪律（S11、I02 的状态词汇）要延伸到标签说明。krepi 的规则：`koine@5e653aa1:plans/krepi.md:108`「标签说明就是发布说明：写明已证目标、OPEN 数与各组件的验证等级，不用“内核已验证”一类说法」（已核实）。
- **主机与设备分列。** kosmo 的范围页明写主机运行不检验系统调用隔离、设备驱动、内存上限与掉电（`kosmo@dc0f347:docs/scope.md:116`「A host run does not test system-call isolation, device drivers, memory limits or power loss.」，已核实）；krino 的标签说明同样逐组件写明在哪种环境验证过。
- **公开仓库的写法。** 标签说明在公开仓库中，不写计划编号与私有仓库名（`krino@cfb0019:AGENTS.md:64`–`:68`）；对应的门项与收据只记在 koine 的检查点记录中。

**实际应用**

- kosmo：每个标签须负责人授权，在检查点门的其余各项满足之后逐个授权；标签说明逐组件写验证等级（`koine@5e653aa1:plans/kosmo.md:163`）。
- krepi：GitHub release 与 release asset 另行授权（`koine@5e653aa1:plans/krepi.md:108` 引 `krepi/0.1/F00/T06` D4，已核实）。
- Lean 发行包自带 `LICENSE` 与汇总第三方许可的 `LICENSES` 文件（发行包的文件清单，已核实存在；内容未读）；krino 若在 release 中分发端口的二进制，要附同样的许可汇总（推断）。

**接口与结果**

- 注释标签 `v0.y.0`、`v0.y.0-dev.N`；标签说明的模板（英文、无计划编号）与一张核对单（koine 检查点记录中逐项勾选：等级与组件表一致、主机与设备分列、引用的 krepi 收据存在、措辞检索无“verified”“Proof passed”）。
- 版本号跟随标签：打标签的提交上 krino 各 crate 的 `Cargo.toml` 与 `krino --version` 等于标签（照 kosmo，`koine@5e653aa1:plans/kosmo.md:164`，推荐默认）。
- 二进制发布（端口的运行库、`lean`、检查器的 krepi 目标构建）：只在负责人授权的 release 中，附许可汇总与摘要；构件静态链入 GMP（第 21 题），所以同时附 GMP 的源码（或书面提供）、LGPLv3 与 GPLv3 文本、以及能重链接的目标文件或完整源码与配方（E05）；krepi 的镜像取它们时以固定提交与摘要取（E13、Z09）。
- 各版标签说明中“主机”与“设备”两栏的内容（研究草图）：

| 版本 | 只在主机上验证的部分 | 设备验收的状态（引用） | 支持范围（E17） |
| --- | --- | --- | --- |
| 0.1 | 全部：检查链、编译与运行、行模式前端 | 无 | 只有主机，官方发行包 |
| 0.2 | 检查链与前端仍只在主机 | L0 程序经 krepi 的 Job 运行（krepi 0.4 门第 1 项的收据） | L0 |
| 0.3 | 文档与端点 | 设备上的前端与两个检查器的组件测试（在 krepi 开发镜像上，组件证据） | L0、L1、L1′、L1″、L4 |
| 0.4 | 无新增 | 流程 4 的设备收据（krepi 0.8 门第 3 项，或其移版后的收据）；原生路径的接合（krepi 0.8 门第 2 项） | L0–L5 |
| 0.5 | 无新增 | Linux 路径官方工具链的收据（krepi 0.9 门第 3 项） | 加 L7 |
| 1.0 | 无新增 | krepi 1.0 联合验收中 krino 到位部分的收据 | 冻结 |

- 检查点：负责人第 1 题的选项文字写 0.1 约 12–16 个任务；负责人已定（krino 第 17 题，2026-12-08）0.1 定为 18 个任务、设 `v0.1.0-dev.1`（在主机检查链、记录 v0 与给 kosmo、krepi 的输入完成之后，PR 上限约 72），以便 krepi 0.2 实例化之前有一个可锁定的标签提交交出 IF-12、IF-25 v0 与平台需求包；其余各版在实例化时定（照 kosmo“多于约 25 个任务或有早锁定需要的版本设检查点”的推荐默认，`koine@5e653aa1:plans/kosmo.md:163`）。
- crates.io：krino 是应用，不是给第三方用的库，研究推荐全部 crate `publish = false`（与现在的 `xtask` 一致，`krino@cfb0019:xtask/Cargo.toml`），不占名、不发布；以后若 IF-25 证明一份的类型要给 kosmo 用，再由负责人决定是否发布一个只含类型的 crate（推断）。

**前置条件**

- 负责人已定（krino 第 1、5 题）；TS-11（`koine@5e653aa1:docs/governance/task-scoping.md:43`）。
- Z04 的等级表；E17 的支持范围声明；Z09 的 krepi 收据。

**工程要点**

- 标签说明在打标签之前写在检查点记录中，由会话评审；负责人授权的是“这个提交、这份说明”。
- 措辞检索在 `xtask` 中做成一项检查：标签说明草稿与 `docs/` 中出现 `verified`、`Proof passed` 时要求白名单（例如 I02 中描述规则的句子），其余失败（研究的推荐）。
- 已打的标签不移动、不删除（照 krepi，`koine@5e653aa1:plans/krepi.md:108`）。

**验证方法**

- 检查点门核对：标签说明与组件表一致、引用的收据存在于 krepi 的记录中、措辞检查通过。
- 打标签后回读：`git cat-file -p <tag>` 的说明与记录中的草稿逐字相同。
- 等级：不适用（流程）。

**版本落点**

0.1、0.2、0.3、0.4、0.5、1.0。每版的门之后各打一次；0.2 起的标签说明引用该版配对的 krepi 收据（Z09）。

**风险**

- 配对的 krepi 收据未到（例如 krepi 0.8 门第 3 项移到 0.9），而 krino 要过门：标签说明只能写“设备验收：等待 krepi 收据”；缓解是 krino 的门不以 krepi 收据为判据（负责人已定，krino 第 18 题，2026-12-08；Z09）。
- 标签说明被当作营销文字而放宽；缓解是模板与机械检查。

### Z07 公开仓库的暴露复核

**功能描述**

负责人已定（krino 第 6 题，2026-12-08）：立项时就转公开。ADR-0029 决策 3 规定了转公开的做法：`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:39`「转公开时照 `krepi/0.1/F00/T07` 的做法：先对全部提交做暴露复核（作者与提交 trailer、私有仓库检索模式、内部路径与主机名、密钥扫描），转公开后启用 secret scanning 与 push protection，fork PR 的工作流审批设为 `all_external_contributors`，并回读。」（已核实）同一 ADR 的复核条件另有“转公开时”一条，要复核 README 与 `docs/scope.md`（`:55`–`:58`，已核实）。负责人的回答本身就是转公开的授权（TS-11）。

Z07 把这些写成 krino 的核对单，并给出研究的预查结果与处置建议。此后的公开文字不写私有仓库名与计划编号。

**示例**

研究的预查（2026-12-08，只读，已核实）：

- krino 共 5 个提交；远端可达的引用有 `refs/heads/main`（`cfb0019`）、`refs/pull/1/head`（`f49d9a4`）与 `refs/pull/2/head`（`e808119`）（`git ls-remote` 的结果）。
- 提交说明中没有 `Co-Authored-By` 或 “Generated with” 一类 trailer（全部 5 个提交的正文检索为 0）。
- 以临时检索模式查私有仓库名，5 个提交的树中各有 1 处：`krino@cfb0019:README.md:86`「- **kyklo** (`casxi-lab/kyklo`): the casξ dynamic geometry application. A」；kyklo 现为私有仓库。正式的检索模式存在 koine，以它为准；研究所用的模式只作预查。
- 由此推出：两个 PR 引用指向的提交都含这一行，GitHub 不允许删除 PR（`koine@5e653aa1:progress/history/krepi/2026-11-04-f00-t07-close.md:54`「GitHub 不允许删除 PR。`refs/pull/1/head` 仍指向……」，已核实），所以即使把 `main` 改写为干净的根提交，这一提及仍可经 PR 引用取得。

被拒的做法：先转公开、再改 README；或把复核只做在 `main` 上而不查 PR 引用。

**理论基础**

- **公开之后不可撤回。** 公开仓库的内容可能被克隆、缓存与索引，转回私有不能收回已经暴露的内容；所以复核要在转公开之前，覆盖所有可达的引用，而不只是 `main` 的当前树（推断，一般常识）。
- **改写历史的收益取决于可达引用。** krepi 的先例改写了三仓的历史，是因为初始提交带有工具署名与会话链接等多类暴露（`koine@5e653aa1:progress/history/krepi/2026-11-04-f00-t07-close.md:39`，已核实），而 PR 引用仍留下残留并由负责人接受（`:54`）。krino 的唯一命中同时在 `main` 与两个 PR 引用上，改写 `main` 不减少暴露面（推断，由上述事实推出）。
- **密钥扫描与推送保护是事后的第二道防线。** 它们挡后来的提交，不挡历史；历史靠转公开之前的扫描（ADR-0029 决策 3 的次序）。

**实际应用**

- `krepi/0.1/F00/T07`：作者与 trailer、私有仓库提及（分母逐行列出）、内部路径与主机名、gitleaks `--log-opts=--all` 四项复核；改写历史后再扫；转公开后启用 secret scanning 与 push protection 并回读，读取告警（`koine@5e653aa1:progress/history/krepi/2026-11-04-f00-t07-close.md:26`–`:60`，已核实）。三仓的 CONTRIBUTING 新增 “Private repositories” 一节写明规则与检索模式（`:30`）。
- kosmo 对联合验收输入的登记要求该提交上“计划代码与私有仓库名的检索命中为 0”（kosmo 的 Z16，`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:1214` 一节）。krino 的公开文字照同一规则。

**接口与结果**

核对单（协调记录中逐项勾选，研究草图）：

| 项 | 做法 | 研究的预查 |
| --- | --- | --- |
| 可达引用 | `git ls-remote` 列出全部引用；逐个引用做下列各项 | 3 个引用 |
| 作者与 trailer | 列出全部提交的作者、提交者与正文 trailer | trailer 0 处；作者未在本文列出 |
| 私有仓库提及 | koine 所存的检索模式，对每个可达提交的树检索 | 临时模式 1 处（README:86），5 个提交都有 |
| 内部路径与主机名 | 检索本机路径与主机名的模式 | 未做 |
| 密钥扫描 | gitleaks（钉版本与摘要）`--log-opts=--all` | 未做 |
| 处置 | 向前修复，不改写历史（负责人已定，krino 第 16 题）；PR 引用中的 kyklo 残留已由负责人接受 | 见“工程要点” |
| 转公开 | `gh repo edit … --visibility public` 后回读 | — |
| 仓库设置 | secret scanning、push protection、fork PR 审批 `all_external_contributors`，回读 | — |
| 告警 | 读取 secret scanning 告警 | — |

**前置条件**

- 负责人已定（krino 第 6 题，2026-12-08）；ADR-0029 决策 3 与复核条件。
- Z16 的 README 复核：负责人已定（krino 第 16 题，2026-12-08），0.1 的首个任务删去 README:86 并在 CONTRIBUTING 加私有仓库一节，在转公开之前合并。
- 立项 PR 已合并（转公开发生在开工立项之后；推断，第 6 题写“立项时”）。

**工程要点**

- **次序（负责人已定，krino 第 16 题，2026-12-08）。** (1) 0.1 的首个任务（T00）做 Z16 的 README 与范围页复核，删去 `krino@cfb0019:README.md:86` 中私有仓库 kyklo 的那一项，并在 CONTRIBUTING 加 “Private repositories” 一节；(2) 该 PR 合并后，用 koine 所存的正式检索模式加 gitleaks（钉版本与摘要，`--log-opts=--all`）复核全部可达提交，含 `refs/pull/1/head` 与 `refs/pull/2/head`；(3) 负责人接受 PR 引用中的残留：第 16 题的选项文字已写明接受“只透露‘存在 kyklo 仓库’”的残留，所以复核只命中这一处时不再另问；(4) 转公开，启用 secret scanning 与 push protection，fork PR 审批设为 `all_external_contributors`，三项逐个回读，并读取告警。负责人的第 6 题回答是转公开的授权（TS-11），第 16 题定了执行方式。
- **处置的选择。** 唯一命中在两个 PR 引用上也有，负责人已定（krino 第 16 题）“向前修复”：不改写历史，以一个提交删去该行，历史中的残留由负责人接受；改写 `main` 只增加风险（强推、`refs/pull/*` 与新 `main` 不再共享历史）而不减少暴露（推断）。第 16 题只接受了 kyklo 这一处残留；完整复核若另有命中（例如作者身份或密钥），停在转公开之前，另问负责人是否改写历史。
- **此后的写法。** `CONTRIBUTING.md` 的 “Private repositories” 一节写规则与检索模式的位置（照 krepi，`:30`）；`xtask` 的文档检查加一项对私有仓库名的检索（研究的推荐；模式本身只在 koine，krino 中只写“不写私有仓库名”的规则，照“公开仓库不写私有仓库名，也不写其模式”的组内做法，推断）。
- **规模。** 一个 S 级任务（复核与转公开不产生 krino 的 PR，记录在 koine），加 Z16 的 1 个 PR。

**验证方法**

- 转公开前：核对单各项有结果，命中为 0 或残留经负责人接受。
- 转公开后：回读可见性、secret scanning 与 push protection 为 `enabled`、fork PR 审批的设置值；读取告警为 0 条或逐条处置。
- 每个检查点门核对新的公开文字没有计划编号与私有仓库名（检索命中为 0）。

**版本落点**

0.1。立项后、首批代码之前完成；以后各版只由检查点门复核写法。

**风险**

- 预查只用了临时模式，正式模式可能命中更多（例如内部主机名）；缓解是正式复核用 koine 所存的模式与 gitleaks。
- kyklo 的名字本身经 PR 引用留在公开历史中：若 kyklo 日后也公开，这一残留自然消失；若不公开，残留的含义只是“存在一个名为 kyklo 的仓库”，负责人已接受（krino 第 16 题，2026-12-08）。
- 转公开之后，端口的补丁（E01）与上游往来会把 krino 的名字带进 Lean 上游的讨论；公开文字的技术角度写法（AGENTS.md）要延续到上游 PR 的描述中（推断）。

### Z08 威胁模型与安全

**功能描述**

Z08 写 krino 的威胁模型：要保护什么、对手是谁、信任边界在哪里、每个威胁由哪个代码缓解、剩下哪些假设。它覆盖的威胁有：不可信的 Lake 依赖与脚本、插件、恶意的证明对象与构造的导出、展开时执行的任意元程序、检查器的资源耗尽，以及上游语言服务器“假定代码可信”这一前提。负责人已定的检查器立场（第 4 题）是本模型的核心缓解：封存导出、两个检查器都接受、分析器与陈述对照、`.olean` 不进 PF-K、默认只认三条标准公理。

0.1 写 v0（主机），0.4 写设备部分（对齐 krepi 的 ADR-0020），1.0 冻结。本代码不实现隔离：进程权限、端点与提交路径在 J01、J09，平台的执行权与隔离属 krepi。

**示例**

- 一个 Lake 工程的依赖在 `lakefile.lean` 中运行 `IO.Process.spawn` 删除用户文件：在设备上，PF-C 的 worker 只读快照、写私有暂存，子进程继承预算并减权（`krino 范围页 :85`–`:89`）；在主机 0.1 上没有隔离，行模式前端在构建不可信工程之前给出明确提示（研究的推荐）。
- 一份构造的导出让检查器分配大量内存：PF-K 的预算超限，结论为资源错误，不是“未通过”，也不是“接受”（S11）。
- 一个 AI 生成的证明用 `debug.skipKernelTC` 在依赖中加入未检查的声明：两个检查器重放闭包，拒绝（Z03 负例五）。
- 被拒的说法：“前端没有报错，所以证明是对的”——展开时的内核检查与 PF-K 的独立检查不是一回事（`krino 范围页 :80`）。

**理论基础**

- **资产。** (1) 检查结论的完整性：只有满足显式策略、经文档服务核对的记录才显示“证明通过”；(2) 设备与用户数据：不可信的代码不能越出它的作业权限；(3) 可用性：作业不阻塞界面，停止控件始终可用（`krino 范围页 :136`–`:140`）；(4) 记录的可追溯：结论绑定命题、源、环境与产物的摘要（`:101`–`:107`）。
- **对手。** Lean 参考手册把威胁模型分为诚实与恶意，恶意包括“unreviewed AI-generated proofs”（已核实）。krino 的对手：恶意的证明作者（试图让“证明通过”出现在错误的命题上）；恶意的依赖作者（Lake git 依赖、脚本、插件）；构造导出或 `.olean` 的人（试图让检查器崩溃或误判）；资源耗尽者（让作业或检查器拖垮设备）。
- **展开就是执行代码。** Lean 的策略、宏、`#eval`、`initialize` 与 Lake 脚本都在展开或构建时执行任意代码；上游语言服务器明说假定编辑器里的代码可信、不做沙箱（已核实）。所以 PF-C 是运行不可信代码的进程，它的输出（导出）对 PF-K 而言也是不可信输入。
- **`.olean` 是运行时内存的转储。** 装载时只查头部、版本、标志与 githash（githash 只在打开 `CHECK_OLEAN_VERSION` 的构建中比对），不校验结构（`lean4@v4.36.0:src/library/module.cpp:490`，已核实）。这是第 4 题把 `.olean` 限在 PF-C 一侧的安全理由（S14）。
- **检查器的缺陷。** v4.32.2 修了一个内核可靠性缺陷：恶意元程序可让内核接受 `False`，发布说明写明即使用 comparator 也能利用（`koine@5e653aa1:plans/krepi.md:263`，已核实）。两个异源检查器都接受才算（第 4 题），把剩余风险降到“所有检查器同时出错”，这正是参考手册列出的剩余假设之一（已核实）。
- **剩余假设**（参考手册，已核实）：Lean 逻辑的可靠性；沙箱安全（在 krino 中换成 krepi 的进程隔离）；没有同时影响所有检查器的缺陷；陈述本身不误导。

**实际应用**

- ADR-0020 决策 7：只有带执行权的内存对象能映射为可执行；产生检查结论的 PF-K 不持有可执行内存 capability（`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`，已核实）。决策 11 的 X6：wheel 与 Lake 依赖是工作区代码，执行按决策 7，来源完整性按各生态的机制（锁定的摘要），写进 0.4 的两个条目（同文件 `:59`，已核实）。
- `lake comparator` 用 bubblewrap 沙箱，另有 `--inadvisably-no-sandbox`（已核实）；Mathlib 的 CI 在 landrun 网络隔离下构建（已核实）。krino 在设备上以 krepi 的受限 worker 代替沙箱（W14）。
- SafeVerify 与 comparator 被证明市场与竞赛评测用来对付 AI 生成的证明（已核实）；comparator 的说明承认“由他人填写定义”的挑战可以被钻空子（已核实），krino 的学习活动据此另审（I11）。

**接口与结果**

威胁与缓解对照表（v0 草图）：

| 威胁 | 进入点 | 缓解（代码） | 主机 0.1 | 设备 0.4 |
| --- | --- | --- | --- | --- |
| 证明侧换命题 | 源码 | 陈述对照（S08） | 有 | 有 |
| 未完成项、自定义公理、原生求值 | 源码 | 分析器、默认策略（S07、S09） | 有 | 有 |
| 绕过内核的声明注入 | 源码或依赖 | 两检查器重放闭包（S04–S06） | 有 | 有 |
| 构造的导出攻击检查器 | PF-C 输出 | 摘要封存、导出读入的模糊测试、资源预算（S03、Z04、J05） | 部分（无进程限额） | 有 |
| 构造的 `.olean` | 缓存 | `.olean` 不进 PF-K（S14） | 有 | 有 |
| 依赖与脚本执行任意代码 | Lake | 锁定摘要、减权的子进程（W03、J01） | 只核对摘要，无隔离 | 有 |
| 插件装进检查进程 | Lake、命令行 | PF-K 不装插件、无执行权（J01、E14） | 约定 | 平台强制 |
| 资源耗尽 | 任一作业 | 预算、取消与强杀（J04、J05） | 部分 | 有 |
| 自称已验证 | 工作进程 | 只认认证端点（J09）；徽标由可信方绘制（I07） | 不适用（主机永不显示通过） | 有 |
| 检查器共同缺陷 | 检查器 | 异源双检查器，跟进补丁版（S06、W11） | 有 | 有 |

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）；ADR-0020 决策 7、11；krino 范围页 :85–:107、:143–:145。
- krepi 的进程隔离与执行权（SL04 等，krepi 交付）；kosmo 的可信徽标（I07 所引的 kosmo 控件）。

**工程要点**

- **位置。** krino 仓库中的 `docs/security.md`（暂名，英文、无计划编号）写对照表与剩余假设；koine 中只记对照表与代码的映射。
- **主机期的诚实。** 0.1 的主机检查台运行用户的 Lean 代码就是以用户的权限执行任意代码；v0 写明这一点，行模式前端对“构建不可信工程”给出提示，CI 只跑本仓库的语料与外部导出（导出只作数据读入）。
- **导出读入的加固。** NDJSON 读入有大小、行长、嵌套与名字表规模的上界，超限是“出错”；读入组件 A1 并带模糊测试（Z04）。
- **跟进安全修复。** 补丁版必须跟进（W11）；E19 的演练含“内核可靠性修复”的类别。
- **规模。** v0 约半个任务（随 S 域的首个任务写）；0.4 一个 S 级任务对齐 krepi 的威胁模型。

**验证方法**

- 每条威胁至少一个 Z03 的负例或 J、W 域的测试与之对应；对照表的“缓解”列每格可追到测试名。
- 设备部分的强制（执行权、隔离）由 krepi 的收据证明（Z09），krino 只引用。
- 等级：文档；所引的 A1 组件按 Z04。

**版本落点**

0.1：v0 部分。主机的对照表、剩余假设与主机期的限制说明。

0.4：设备部分。与 krepi 的执行权、隔离与认证端点逐条对齐，补设备负例。

1.0：冻结部分。随记录格式与验收策略冻结。

**风险**

- 主机检查台被当作安全的检查环境使用（例如检查来路不明的工程）；缓解是 v0 与行模式前端的提示，标签说明写明（Z06）。
- 两个检查器共享导出器（`leanexport` 在 PF-C 一侧）：导出器的缺陷会同时影响两者；陈述对照只能挡“换命题”，挡不住导出器把错误的项写成正确的样子——但那样的导出在两个检查器中都要通过类型检查，误判需要导出器与检查器的配合缺陷（推断）。
- 设备隔离的强制依赖 krepi 的交付进度；在此之前 krino 的设备组件测试不声称隔离（J01）。

### Z09 krepi 的联合测试与收据

**功能描述**

联合测试属 krepi：`krino 范围页 :45`–`:47`（已核实）；krepi 目标全集同样写“引擎源码与组件测试归各自组件；krepi 交付 PAL、平台适配、构建配方与联合验收”（`koine@5e653aa1:plans/krepi-target-scope.md:793`，已核实）。负责人已定（krino 第 3 题）把引擎端口放进 krino 之后，krino 是“引擎组件”的所在，所以引擎的组件测试（E21）在 krino，联合测试仍在 krepi。

Z09 规定 krino 交给 krepi 联合测试的输入，以及 krino 各版引用哪些 krepi 收据：

- **输入**：冻结样例（Z03 的正例与负例）、冻结 Lake 工程（W13）、期望记录（S10 的金样）、期望的作业行为（取消、强杀、终态，J03、J04）、端口的二进制与摘要（E13、E15、E16），以及支持范围声明（E17）。
- **收据**（按负责人已定的配对，第 5 题）：krepi 0.4 门第 1 项（krino 0.2）；krepi 0.8 门第 2、3 项（krino 0.4）；krepi 0.9 门第 3 项（krino 0.5）；krepi 1.0 的联合验收（krino 1.0）。

krino 不替 krepi 写判据（TS-01）；krepi 的门锁 krino 是单向的等（照 kosmo 对配对的读法），krino 的门引用 krepi 的收据，研究推荐不把它写成 krino 自己的判据（见“风险”）。

**示例**

- krino 0.2 交给 krepi 0.4 的输入：一个 L0 样例程序（Lean 源、主机交叉编译出的静态 ELF 与其摘要、期望的标准输出与退出码）、一个会超出预算的样例（期望先取消后强杀、终态唯一）、期望的内存画像测量项（Z01）。krepi 0.4 门第 1 项的原文：`koine@5e653aa1:plans/krepi-target-v0.4.md:45`「Python 与 Lean 首个样例在 Pi 5 上经 Job 运行，可取消、可强杀，有内存画像。在哪里取得：Pi 5。」（已核实）krino 0.2 的检查点记录引用这份收据。
- krino 0.4 引用 krepi 0.8 门第 3 项：`koine@5e653aa1:plans/krepi-target-v0.8.md:55`「整机流程 4（编程与证明）的设备收据，锁 kosmo 编程与证明版的标签。队尾门项：标签或证明工作台应用未到时移到 0.9 的首个检查点，并在联合验收里重验（D59）。在哪里取得：CM5IO、横握整机。」（已核实）
- 被拒的写法：krino 0.4 的判据写“krepi 0.8 门第 3 项 PASS”——这把对方的门写成了自己的判据；若对方移版，krino 0.4 就关不了。

**理论基础**

- **以数据交换契约。** 一方发布带期望的输入（按摘要固定的数据），另一方重放，两侧不互相依赖代码（kosmo Z16 的理论基础，`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:1214` 一节）。krepi 以 submodule 锁 krino 的固定提交取输入与端口（AP-QB19 的研究推荐，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:799`，已核实）；公开的 krepi 不能锁私有提交（LG01 负例二），这是第 6 题转公开的理由之一。
- **主机证据不是设备证据。** krino 的期望记录与设备无关（检查记录去掉资源字段后与设备无关，推断：检查器的结论不依赖浮点环境与线程数，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:986`），所以同一份金样可以在主机上与设备上比较。
- **只有一处门项点名 krino。** 核验指出：只有 krepi 0.8 门第 3 项是 krepi 已写定、与 krino 相关的门项：门项原文（`v0.8:55`）写“证明工作台应用”，krino 的名字在同版 `:29` 的队尾门项说明里（已核实）；krepi 0.9 门第 3 项讲官方 Lean 发行包经 Linux 路径，没有点名 krino（`koine@5e653aa1:plans/krepi-target-v0.9.md:63`）；0.9 的“桌面联合验收”只写两个真实桌面应用（`:53`），含 krino 的联合测试只在研究 AP14 的说明中；krepi 1.0 写六样组件“不是本版前提”，到位的进联合验收、缺的限定关闭（`koine@5e653aa1:plans/krepi-target-v1.0.md:22`，已核实），门在 `:38`–`:41`。

**实际应用**

- kosmo 的 Z16：kosmo 交事件脚本、期望记录与区域摘要，登记在目标全集的接口表，形式同 IF-12；“是否使用、怎样使用由 krepi 的任务行决定”（`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:1214` 一节）。krino 照同一形式。
- kosmo 的 B07：设备上的结果由 krepi 的 CI 与 HIL 收据证明，在 kosmo 的检查点记录中引用，不作 kosmo 的判据（同文件“域内共同约定”）。
- krepi LG14 的验证方法里已列“Lean 自带测试的冻结子集”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:931`，已核实）；端口在 krino 之后，这一子集的组件部分归 E21，krepi 只在联合测试中引用。

**接口与结果**

- **登记行**（koine，krino 目标全集的接口表，研究草图）：`krino@<40 位 SHA>:<路径>`、条数（样例数、负例数、冻结工程数、期望记录数）、对应的 Lean 版本与端口提交；该提交在 krino `main` 上、托管 CI 通过。krino 仓库中的文件只写技术内容，不写计划编号与代码。
- **收据引用**（krino 的检查点记录）：krepi 记录的路径与提交、门项、取得的板（Pi 5、CM5IO、横握整机），以及与 krino 期望的对照（相同、不同的项逐条）。
- **端口交付**：端口的二进制以 release 资产或固定提交加构建配方交给 krepi（Z06 的授权规则），krepi 的镜像配方取用（E01、E18 的分界）。

**前置条件**

- krino 范围页 :45–:47；krepi 目标全集 :793；负责人已定（krino 第 3、5、6 题）。
- krepi 0.4 门第 1 项（`v0.4:45`）、0.8 门第 2、3 项（`v0.8:54`、`:55`）、0.8 实例化的第 15 题（流程 4 的设备收据由谁编排，`v0.8:90`）、0.9 门第 3 项（`v0.9:63`）、0.9 首个检查点（若流程 4 移来，`v0.9:42`）、1.0 门（`v1.0:38`–`:41`）。
- krino 一侧：Z03、W13、S10、E17、J03、J04。

**工程要点**

- 输入随版本逐步登记，不提前写死以后的格式：0.2 只登记 L0 样例；0.4 登记流程 4 的场景（Z10）与冻结工程；0.5 登记 Linux 路径交接的样例（J13）。
- 端口与输入同一提交：krepi 锁 krino 的提交时，端口源、配方与期望是同一份，避免“端口新、期望旧”。
- 负责人已定（krino 第 18 题，2026-12-08）：krino 的门对 krepi 收据的写法是“引用（若已有）”，判据只覆盖 krino 自己交的输入已登记、krino 的组件测试已通过；krepi 收据未到时，标签说明写“设备验收：等待”（Z06）。
- 规模：每个配对版一个 S 级的登记任务（0.2、0.4、0.5、1.0）。

**验证方法**

- 登记行的固定提交在 krino `main` 上、托管 CI 通过；该提交上计划编号与私有仓库名的检索命中为 0（Z07）。
- 期望记录在 krino 的 CI 上用主机检查链重放，逐字节相同；设备上的结果由 krepi 的收据给出。
- krepi 收据与 krino 期望不一致时，krino 写一条发现并告知 krepi 的项目会话，不改期望（TS-08）。

**版本落点**

0.2：L0 样例与期望的登记；引用 krepi 0.4 门第 1 项。

0.4：流程 4 场景、冻结工程与检查样例的登记；引用 krepi 0.8 门第 2、3 项（或第 3 项移到 0.9 后的首个检查点）。负责人已定（krino 第 18 题，2026-12-08）：krepi 的收据只引用、不作 krino 各版门的判据；缺的平台能力在 krino 一侧写作浮动内容；krino 的门只以 krino 自己的输入已登记、组件测试已通过为判据，收据未到时标签说明写“设备验收：等待”（同 kosmo 的 B07、B08）。krepi 1.0 的门在 `koine@5e653aa1:plans/krepi-target-v1.0.md:38`–`:41`；`:22` 写 krino 等六样组件“不是本版前提”，不是门。

0.5：Linux 路径样例的登记；引用 krepi 0.9 门第 3 项的 Linux 路径收据。是否进 krepi 0.9 的联合验收由 krepi 0.9 实例化定（经 Z14 提请）。

1.0：引用 krepi 1.0 联合验收中流程 4 的重验与 krino 到位部分的收据。

**风险**

- krepi 0.8 门第 3 项是队尾门项，可以移到 0.9 的首个检查点，移来后再不到由负责人以 ADR 限定关闭（`v0.8:29`，已核实）：krino 0.4 若以它为判据，就可能被拖到 krepi 0.9；所以负责人已定（krino 第 18 题，2026-12-08）门不以它为判据，只引用。
- 流程 4 的设备收据由谁编排没有定（`v0.8:90`，已核实）：krino 交场景，但没有人执行时收据不会出现；经 Z14 第二批提请。
- krepi 0.9 与 1.0 的门不点名 krino：krino 0.5、1.0 的“配对”只是 krino 一侧的安排，是否进 krepi 的验收要 krepi 的计划变更。

### Z10 整机流程 4 的 krino 部分

**功能描述**

整机流程 4 是 `koine@5e653aa1:docs/product/capabilities.md:101`「在文档运行 Python 或证明作业 → 查看有版本诊断 → 超限时停止 → GUI 可继续编辑 → 保存源内容及明确的结果状态。」（已核实）krino 的部分是 `krino 范围页 :153`「The proof job: elaboration, checking, compiling or running in an isolated worker, goals and diagnostics for the matching source version, and the final state of the job with its check record.」；编辑器、终端与停止控件是 kosmo 的（kosmo 的 Z21），取消与限额由 krepi 的 Job 服务执行。

Z10 给出流程 4 中 krino 部分的场景、输入与期望，在 0.4 取得设备收据（krepi 0.8 门第 3 项；“流程 4 收据即 krepi 0.8 门第 3 项”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）；收据只引用、不作 krino 0.4 门的判据，负责人已定（krino 第 18 题），见 Z09），在 1.0 随 krepi 的联合验收重验。

**示例**

场景（研究草图，名称拟定）：

```text
文档 D：Lean 单元 L1（核心库定理 T 与程序 P），Python 单元 U1
1  打开 D：L1 展开，诊断集 v1 为空，光标处目标可见
2  编辑 L1 引入类型错误 → 诊断集 v2：一条错误，UTF-8 字节半开区间；v1 的结果不再显示
3  修正 → 诊断集 v3 为空；光标处目标更新
4  检查证明 T → PF-K 记录：两个检查器接受、公理 ⊆ 三条标准公理、陈述对照通过；
   文档服务核对端点与摘要之后，状态为“证明通过”
5  运行 P（不终止）→ 超出预算 → 请求取消 → 宽限期后强杀 → 终态“被停止（强制）”
   整个过程中公式区与 Notes 可编辑，页面可以切换
6  保存、关闭、重开 D：源内容、T 的检查记录（带版本的值）与 P 的终态都在
负例：P 返回 true → 状态“运行完成（退出 0）”，不出现“证明通过”；
      在 4 进行中强杀检查作业 → 终态“被取消”，没有记录提交
```

**理论基础**

- **流程是端到端的组合。** 流程 4 的五步各由不同的项目承担：作业的语义（krino）、作业的执行与限额（krepi 的 Job）、界面的可编辑与停止控件（kosmo）、文档的保存（krepi 的文档服务）。收据只能在整机上取得，所以属 krepi（Z09）。
- **门项不要求“证明通过”。** krepi 0.8 门的读法写“它的五步用原生路径就能验”（`koine@5e653aa1:plans/krepi-target-v0.8.md:64`，已核实）；五步中没有“证明通过”这一步，“不要求证明通过”是核验的推断。研究的推荐：krino 的场景仍包含第 4 步，因为它是 krino 的核心价值，但这一步是否进 krepi 的收据由 krepi 定（TS-01）。
- **结果只对其源版本有效。** 第 2、3 步检查的是“旧版本的诊断不标在新输入上”（`krino 范围页 :62`、`:131`），与 kosmo 对 W02 的版本规则一致（kosmo Z21 的理论基础）。

**实际应用**

- kosmo 的 Z21：机制版（kosmo 0.4，随 R04 例 3，用测试 worker）与完整版（编程与证明版）共用停止控件与输出视图（`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:1521` 一节，已核实；该研究写的“与 krepi 0.4 配对”是旧配对，现行为 krepi 0.8）。krino 的场景与 kosmo 的场景是同一流程的两半，期望要能拼接。
- Jupyter 的中断与重启、Lean infoview 的目标与诊断（kosmo Z21 的实际应用，核对标注随该处）。

**接口与结果**

- krino 交：场景中 krino 部分的作业脚本（作业请求、预算、期望的终态序列）、期望的检查记录（S10 的金样）、期望的诊断集（带源版本与字节区间，G05）、期望的状态词（I03）。
- kosmo 交：界面一侧的事件脚本与视图模型记录（kosmo 的 Z16、Z21）。
- krepi 编排与执行：由 krepi 0.8 实例化的计划变更写明（`v0.8:90`）；krino 经 Z14 提请把 krino 与 kosmo 的两半合成一份场景。
- 结果：krepi 的设备收据（CM5IO、横握整机），在 krino 0.4 的检查点记录中引用。
- 五步与承担方的对照（研究草图）：

| 流程步骤 | krino 的部分（代码） | kosmo 的部分 | krepi 的部分 |
| --- | --- | --- | --- |
| 在文档运行证明作业 | 作业请求与类型化结果（J02、G01）；检查（S04–S11）；编译与运行（Y01、Y02） | 区域、命令与焦点分派（I12 所引的 kosmo 控件） | Job 服务、隔离 worker、文档服务 |
| 查看有版本诊断 | 诊断与目标的类型与版本绑定（G04–G06），UTF-8 字节区间（G07） | 诊断列表与目标视图（C08、C12） | — |
| 超限时停止 | 协作取消与终态（J03、J04） | 停止控件（C11、H05） | 预算与强杀 |
| GUI 可继续编辑 | 作业不阻塞界面、不直接驱动显示（I05） | 框架的作业层 | 调度 |
| 保存源内容及明确的结果状态 | 记录作为带版本的值（G03、S10），状态词（I03） | 文档与区域的保存 | 文档服务 |

- 期望的终态序列（作业层面，研究草图）：检查作业 `queued → running → sealed → checking → checked(record)`；被停止的运行作业 `queued → running → cancel-requested → killed`；每个作业恰有一个终态，终态之后没有更新（J03）。场景中每个作业的序列都写进期望，供 krepi 的收据逐项对照。

**前置条件**

- 负责人已定（krino 第 19 题，2026-12-08，第 5 题的展开）：流程 4 收据即 krepi 0.8 门第 3 项。负责人已定（krino 第 18 题，2026-12-08）：krino 0.4 的门只以 krino 自己的输入已登记、组件测试已通过为判据，收据到了就引用，未到时标签说明写“设备验收：等待”（同 kosmo 的 B07、B08）。
- krino：G 域（诊断与目标）、J 域（作业、终态、取消）、S 域（记录与策略）、I05（证明区域）、I10（停止控制）。
- kosmo 编程与证明版的 C07–C12、U08（证明区域）与标签；krepi 0.8「完整 CPython 生态」与「Lean 与形式化工作台」（流程 4 由两者共同承担，`v0.8:64`）。

**工程要点**

- 场景只用核心库（第 8 题：门不依赖整库 Mathlib），程序 P 用 L2（设备本机编译）或 IR 解释（Y02），两种运行方式各一份期望（Y 域的标签分离）。
- 期望与设备无关：时延与内存不进期望，只进 Z02 的预算核对。
- 主机上先用 krino 的行模式前端（I01）与 kosmo 的录制回放跑通 krino 的一半（G13 的录制数据作 kosmo 的输入，只作测试数据，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:97`，已核实）。
- 规模：0.4 一个 M 级任务（场景、期望、与 kosmo 的拼接、登记），1.0 一个 S 级的重验登记。

**验证方法**

- 主机：krino 一半的作业脚本在 CI 上以主机后端运行，终态序列与记录逐字节符合期望；负例两条（返回 `true` 不出现证明通过；检查中强杀没有记录）。
- 设备：krepi 的收据；与期望不一致时写发现。
- 等级：场景是 J03（A1）与 S10（A1）的集成测试，本身记 A0。

**版本落点**

0.4：设备收据部分。场景与期望登记，引用 krepi 0.8 门第 3 项（或其移到 0.9 首个检查点后的收据）。

1.0：重验部分。引用 krepi 1.0 联合验收中流程 4 的重验（`v1.0:20`）。

**风险**

- 三个项目的进度都要到位：kosmo 编程与证明版的标签、krino 0.4 的证明区域、krepi 0.8 的原生 Lean；任何一方晚到，门项移到 krepi 0.9（只移一次）。
- 编排者未定（`v0.8:90`）；krino 先把场景写成可由任一方执行的数据。
- Q-098 若缩小原生 Lean，流程 4 的证明一步在设备上没有后端（推断）；经 Z14 第二批交“流程 4 需要原生 Lean 的哪些部分”。

### Z11 kosmo 框架的取用

**功能描述**

krino 的界面建在 kosmo 框架上：`koine@5e653aa1:plans/kosmo.md:244`「三者的界面建在 kosmo 框架上……它们经 crates.io 取用 kosmo 的框架 crate（每次发布由负责人授权）；在 kosmo 首次发布之前立项的，按 submodule 锁定 kosmo 的标签提交过渡。」（已核实）Z11 规定 krino 怎样取用、何时取用，以及立项触发的复核与跨项目登记怎样了结。

内容：(1) 渠道：kosmo 首次发布之后经 crates.io，以 `=` 精确锁定，只经 SDK 门面依赖；之前按 submodule 锁 kosmo 的标签提交。(2) 复核：开工立项触发 ADR-0033 第 456 行的复核条件（`koine@5e653aa1:docs/decisions/0033-kosmo-long-term-plan.md:456`「kamp、kyklo、krino 之一在首次发布之前立项（决策 22）」；ADR-0052 决策 44 写明这两条复核“按开工立项读”，`koine@5e653aa1:docs/decisions/0052-krepi-long-term-plan.md:1005`，已核实）。(3) 登记与了结：IF-12 补登、IF-25 证明一份、框架需求与区域协议（`koine@5e653aa1:plans/kosmo-target-scope.md:967`，已核实），以及 kosmo 的发现 UD-20、UD-26 的解除条件。(4) U08 的执行分工：kosmo 给证明区域的宿主、控件与可信徽标，krino 作区域提供方（I05）。

**示例**

- 立项 ADR 中的复核结论（研究草图）：“krino 0.1–0.3 只做行模式（第 9 题），不依赖 kosmo 的任何 crate；krino 首次取用 kosmo 框架在 0.4。届时 kosmo 若已首次发布，经 crates.io 取用；若未发布，按 submodule 锁 kosmo 编程与证明版的早期检查点标签过渡，首次发布后切到 crates.io。”
- 被拒的做法：krino 0.1 为了以后方便先加一个指向 kosmo `main` 的 submodule——不锁标签、又在没有调用者时引入依赖，违反“锁定标签提交”的过渡规则。

**理论基础**

- **与第三方走同一渠道。** ADR-0033 决策 22 的理由：kamp 等与第三方走同一个渠道，框架的对外接口从一开始就有真实的外部消费者；长期以 submodule 取用会让一个镜像中出现两份不同版本的框架（`koine@5e653aa1:docs/decisions/0033-kosmo-long-term-plan.md:208`–`:210`，已核实）。
- **精确锁定与跟进。** kosmo 全仓统一版本、内部依赖 `=`；外部仓库同时依赖两个 kosmo 版本时 Cargo 无法合并，三仓要随 kosmo 的版本一起升级（规则已核实、“随版跟进”是研究的判断）。
- **稳定承诺分层。** 平台后端接口与应用模型在 krepi 0.8 冻结为 v1；组件、布局与主题的 API 到 kosmo 1.0 才稳定（`koine@5e653aa1:plans/kosmo.md:83`，已核实）。krino 0.4 用到的 C07、C08、C12 在 kosmo 1.0 之前是不稳定 API。
- **时间上的巧合。** kosmo 的首次发布随 SDK 第一层（J01、J02）在编程与证明版（`koine@5e653aa1:plans/kosmo-target-scope.md:305`–`:306`，已核实），而 C07、C08、C12、U08 也在这一版；所以 krino 要用的控件在首次发布那一版才第一次出现，版内只能从早期检查点标签取（推断）。

**实际应用**

- kamp、kyklo 与 krino 同受这条规则；kyklo、kamp 现在没有 Project，规则还没有被执行过（已核实）。krino 是第一个开工立项的三仓之一，它的复核结论会成为另外两者的先例（推断）。
- kosmo 自己的规则（K7）只约束 kosmo 不带 submodule（`koine@5e653aa1:plans/kosmo.md:67`）；krino 的依赖政策要自己写（Z15）。

**接口与结果**

- 立项 ADR 的一段：ADR-0033:456 的复核结论（如上例）。
- 告知 kosmo 的项目会话（kosmo 由负责人用另一工具推进，消息经负责人转达，已核实）：IF-12 补登（G03）、IF-25 证明一份 v0（I04，第 10 题：krino 规定、kosmo 会签）、UD-20 的解除条件已满足的说明（krino 立项并与 kosmo 定接口：诊断用 UTF-8 字节半开区间，换算在 krino，G07）、UD-26 的解除条件（krino 首个改 README 与范围页的任务开工，Z16）。UD-20、UD-26 是 kosmo 的发现，由 kosmo 登记关闭（`koine@5e653aa1:progress/projects/kosmo-0.1.md:285`、`:290`，现为 DEFERRED）。
- 0.4 的 krino `Cargo.toml`：`kosmo-sdk = "=x.y.z"`（或 submodule 的 path 依赖，指向锁定的标签提交）。
- 框架需求（随“框架需求、区域协议与 IF-25”一行登记，kosmo 研究的表，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:590`，已核实其为研究的推荐）：krino 自己负责形式化源码单元、目标与诊断视图的装配、检查记录的显示与证明作业的提交；要框架提供代码编辑器（C07、C08）、诊断列表与证明目标视图（C12）、输出视图（C10）、停止控件（C11）与作业客户端；要桌面环境提供全局停止。
- 时间线（研究草图，按事件不按日期）：

| kosmo 的事件 | krino 的动作 |
| --- | --- |
| krino 立项（现在） | ADR-0033:456 的复核结论；IF-12 补登、IF-25 v0、框架需求登记；UD-20、UD-26 的告知 |
| kosmo 做 C12 的主机部分（编程与证明版，或提前） | 交录制的 Lean 输出（G13）与 IF-25 v0 的样例 |
| 编程与证明版的早期检查点标签 | 若首次发布未到，krino 0.4 按 submodule 锁这个标签 |
| kosmo 首次发布（J02，编程与证明版） | krino 切到 crates.io 的 `=` 锁定 |
| kosmo 每版发布 | krino 以单独任务升级并跑证明区域的测试 |
| kosmo 1.0 | 组件 API 稳定，升级频率降低 |

**前置条件**

- 负责人已定（krino 第 9、10 题，2026-12-08）。
- kosmo 编程与证明版：C07、C08、C12、U08、J01、J02 与早期检查点（`koine@5e653aa1:plans/kosmo-target-scope.md:564`、`:578`，已核实：证明区域以 krino 立项为前提）。
- krino 的依赖政策（Z15）。

**工程要点**

- **不早引入。** 0.1–0.3 不依赖 kosmo；I01 的行模式前端只依赖 krino 自己的 crate。
- **只经门面。** krino 的布局检查（Z15）规定只许依赖 `kosmo-sdk`（研究的推荐，照 kosmo U 域的“只经门面”）。
- **submodule 的位置。** 若需要过渡，submodule 放在 `third_party/kosmo/`（暂名），path 依赖指向它；krepi 以 submodule 锁 krino 时会出现嵌套 submodule，研究推荐过渡期尽量短（推断）。
- **公开与私有。** krino 立项即公开（第 6 题），kosmo 公开，submodule 两边都可取；“私有 krino 依赖公开 kosmo”的顾虑不再存在。
- 规模：0.1 的复核与告知在立项 PR 与一份告知中完成，不占 krino 的 PR；0.4 的取用随证明区域的任务。

**验证方法**

- 0.1：立项 ADR 中有复核结论；kosmo 的项目会话确认收到（记录在 koine）。
- 0.4：krino 的布局检查核对 kosmo 只经门面、版本 `=` 锁定或 submodule 锁在标签提交上；CI 通过。
- 等级：不适用（流程与依赖规则）。

**版本落点**

0.1：登记与复核部分。ADR-0033:456 的复核结论写进立项 ADR；UD-20、UD-26 与框架需求的告知。IF-12 补登与 IF-25 v0 的登记动作归 G03、I04，本代码只管告知渠道与 ADR-0033 复核。

0.4：取用部分。首次取用 kosmo 框架（crates.io 或 submodule 过渡）。

**风险**

- kosmo 编程与证明版的次序浮动（与结构化数学版的先后按前提到达），C12、U08 晚到会拖 krino 0.4；缓解是 krino 0.1 起交录制数据（G13）与 IF-25 v0，让 kosmo 能先做 C12。
- kosmo 0.y 的改动要逐版跟进；缓解是只经门面、精确锁定，升级作为 krino 的单独任务。
- 跨项目往来经负责人转达，周期长（推断）；缓解是把告知合成少数几批（Z14 同理）。

### Z12 kalyx 证书的导出目标

**功能描述**

负责人已定（krino 第 11 题，2026-12-08）：“kalyx 0.4 实例化前 krino 交导出目标需求（Lean 4、版本跟随 krino、尽量只用核心库）；导出的 Lean 文件在 krino 里按普通证明作业检查，不专设版本。”kalyx 0.4 的门第 4 项是 `koine@5e653aa1:plans/kalyx-target-scope.md:176`「P7 证书由独立检查器重验，并可导出给形式化工具；证据源为分解重组、实根隔离、代数数判零……Groebner 与理想成员、F6 的素性。」（已核实）

Z12 写这份需求的内容与形式：目标系统与版本、可用的库、命题与证明的写法限制、文件与清单的形式、krino 怎样检查、结果怎样显示，以及 kalyx 的 CI 用什么版本。它不定 kalyx 的证书格式（kalyx 的 P3、P7），也不定显示的措辞（I03）。

**示例**

- 一份因式分解证书的导出：`Main.lean` 中 `theorem kalyx_factor_… : (x^2 - 1 : Int[X]) = (x - 1) * (x + 1)`——核心库没有多项式环，这种写法要 Mathlib。只用核心库时，导出要把多项式写成系数列表上的显式计算并在定理中陈述其等式，或由 kalyx 随导出附一个小的自包含支持库（推断，见“风险”）。
- 素性证书（如 Pratt 证书）需要模幂与阶的引理，核心库中没有现成的数论引理；同上。
- krino 的处理：作为普通证明作业，展开、导出、两个检查器、分析器与陈述对照；验收按默认策略（第 4 题）。若导出用了 `native_decide`，分析器列出 `_native` 公理，默认策略不满足——所以需求中写明“不用原生求值”。
- 被拒的情形：kalyx 的结果对象中带“已证明”字段——kalyx 研究已写“库的结果类型里没有由库自己置位的‘已证明’字段”（`koine@5e653aa1:docs/research/cas-target/p-interchange.md:542`，已核实），krino 也不认这类字段。

**理论基础**

- **导出证书不等于已证明。** `koine@5e653aa1:docs/research/cas-target/p-interchange.md:542`「向形式化工具导出，是把证书翻译成该工具中的命题和证明脚本；证明是否成立由该工具的内核检查决定。」（已核实）krino 的检查给出的是“Lean 检查器接受了 kalyx 导出的命题与证明”，不是“kalyx 的算法正确”。
- **三种“成立”。** kalyx 独立检查器的重验、Lean 检查器的接受、Q7 一类的代数证明（附非退化条件）是三种不同的结论（推断，依据已核实条文）；krino 只给第二种，显示上与第一种分开（I03）。
- **陈述对照的局限。** kalyx 把自己的结论翻译成 Lean 命题，翻译错了（命题不是原问题）krino 挡不住；陈述对照只挡“证明侧换了命题”（S08）。所以需求要求导出附上“原问题的陈述”与“Lean 命题”的对应说明，供人审阅（推断）。
- **版本跟随。** Lean 每月发版且有破坏性变更（已核实）；导出的 Lean 文件锁在一个版本上，krino 换版本时 kalyx 的导出要随之能在新版本上展开。

**实际应用**

- kalyx 研究拟定的接口：`export_formal(certificate, target: FormalTarget, …) -> FormalScript`，只生成文本；参考检查器是独立程序，结论连同检查器标识与版本由调用方保存（`koine@5e653aa1:docs/research/cas-target/p-interchange.md:580`–`:585`，已核实）。验证方法：“在持续集成中用固定版本的证明助手处理一组导出的脚本，全部通过；一组故意错误的陈述全部失败”（`:607`，已核实；这是研究的验证方法，不是门）。
- Lean 社区以“证书加内核检查”的做法处理外部计算的结果（如多项式算术的反射证明），常依赖 Mathlib（未核对具体项目，一般了解）。

**接口与结果**

需求文档（krino 交 kalyx，研究草图）：

| 项 | 需求 |
| --- | --- |
| 目标系统 | Lean 4 |
| 版本 | 跟随 krino 当时锁定的稳定版（W11）；kalyx 的 CI 用同一版本的官方发行包与其中钉住的检查器 |
| 库 | 只用核心库（`Init`、`Std`）；需要更多时，由 kalyx 随导出附一个自包含的支持库（源码随导出、作为依赖闭包的一部分检查），不依赖 Mathlib |
| 写法限制 | 不用 `sorry`、自定义 `axiom`、`native_decide` 与 `decide +native`、`implemented_by` 与 `extern`；公理只出现三条标准公理 |
| 文件与清单 | 一个目录：Lean 源、`lean-toolchain`、清单（每个定理的名字、对应的证书摘要、kalyx 的版本、原问题的陈述文本） |
| krino 的处理 | 普通证明作业；检查记录写明来源为 kalyx 导出（清单中的证书摘要） |
| 结果的显示 | Lean 检查的结论与 kalyx 独立检查器的结论分开显示，措辞由 I03 定 |

**前置条件**

- 负责人已定（krino 第 11 题，2026-12-08）；kalyx 0.4 门第 4 项；kalyx 研究的 P7（`p-interchange.md:542`、`:580`–`:585`、`:607`）。
- krino 的 W11（版本政策）与 S09（默认策略）。
- 时点：kalyx 0.4 实例化之前；kalyx 的项目会话由负责人用另一工具推进，告知经负责人转达。

**工程要点**

- 需求文档写在 krino 仓库还是 koine：kalyx 与 krino 都公开，技术需求可以写在 krino 的 `docs/`（不写计划编号），登记与对应关系记在 koine（研究的推荐）。
- 0.1 交需求；krino 不为 kalyx 设专门的版本（第 11 题）；0.4 设备上检查 kalyx 导出与检查别的 Lean 文件一样，Z03 的语料中加一两份 kalyx 导出的样例（当 kalyx 有导出时）。
- 支持库的检查：随导出附的支持库是依赖闭包的一部分，同样经两个检查器与分析器；它不能有自定义公理。
- 规模：0.1 一份需求文档（S 级，可并入 Z14 首批的同一任务）。

**验证方法**

- kalyx 一侧：kalyx 的 CI 按需求用固定版本处理导出（kalyx 的验证方法，TS-01 只引出处）。
- krino 一侧：拿到 kalyx 的样例导出后，在 krino 的主机检查链上作为普通作业跑通；一份故意错误的陈述被拒（照 kalyx 研究的负例）。
- 等级：不适用（需求文档）。

**版本落点**

0.1：需求部分。导出目标需求交 kalyx，时点在 kalyx 0.4 实例化之前。

0.4：设备上按普通证明作业检查部分。不设专门的版本或代码；样例进语料。

**风险**

- “尽量只用核心库”与证书种类的需要有张力：Groebner 与理想成员、素性的证书需要的代数与数论引理不在核心库中（推断）；kalyx 要么附自包含的支持库（规模与维护在 kalyx），要么依赖 Mathlib（与第 8 题“门不依赖整库 Mathlib”冲突，只能作条件能力）。处置：给 kalyx 的导出目标需求允许附一个钉住版本、自包含、无自定义公理的支持库，作为依赖闭包的一部分检查，依赖 Mathlib 的导出只作条件能力（见目标全集的 [跨项目条目](../../../plans/krino-target-scope.md#kalyx)）。
- 核心库中大数的内核计算依赖 `Nat` 字面量的内核加速（一般了解，未核对）；大证书的检查时间与内存在设备上可能超出预算，要在 Z01 的检查器闭包一组中测一份。
- kalyx 0.4 的实例化时点未知；若早于 krino 0.1 的需求交付，kalyx 只能自选版本。

### Z13 kyto 的内存档与键盘意见

**功能描述**

Z13 把 krino 对硬件的两项需要作为意见交给 kyto：(1) 请 kyto 在 CM5 变体的比较中把 16 GB 内存列为候选（负责人已定，krino 第 8 题，2026-12-08：“请 kyto 把 CM5 16 GB 列为候选”）；(2) 设备上输入 Lean 的 Unicode 符号靠缩写展开，作为意见提给 kyto 的键盘选型（负责人已定，krino 第 12 题）。两者都是意见与输入，不改 kyto 的判据（TS-01）。

研究补充一项：同一比较中 eMMC 容量与 krino 的存储预算（Z02）有关，建议随内存档一并给出数字（研究的推荐，不在第 8 题的原文中）。

**示例**

- 给 kyto 的 CM5 变体意见（草图）：“krino 0.1 在 8 GB 板上的参考测量（附测量记录的提交）：只用核心库的展开、检查与编译在 8 GB 上可行；依赖 Mathlib 部分模块的文件峰值匿名页若干；整库导入在 8 GB 上的结果……。请在 0.3 队首的 CM5 变体比较中把 16 GB 列为候选，并写明 eMMC 容量与 Lean 工具链（解包约 3.1 GiB）、Mathlib 构建产物（约 5.4–5.94 GB）的关系。”
- 给 kyto 键盘选型的意见：“编写 Lean 时，反斜杠键与常用 ASCII 符号（`\`、`:`、`=`、`|`、`_`、`(`、`)`、`{`、`}`、`[`、`]`、`<`、`>`）的输入效率决定代码编辑是否可用；Unicode 符号由编辑器的缩写展开输入（如 `\forall` → `∀`），不要求键帽上有数学符号。”
- 被拒的做法：把“支持 16 GB”写成 kyto 比较提案的判据，或要求 kyto 的键盘有专门的 Lean 符号键——两者都越过了意见的边界。

**理论基础**

- **8 GB 的风险。** 研究的推断：只用核心库的工作在 8 GB 可行，部分导入 Mathlib 可行，整库导入在 8 GB 不可靠，16 GB 可以整库导入；社区维护者 2025-10 的观察“8 GB 不足以可靠地 `import Mathlib`”（带时间引用）。官方内核检查整个 Mathlib 的导出需 9.90 GiB，con-ron 4.10 GiB（x86 上）。负责人已定门不依赖整库 Mathlib（第 8 题），所以 16 GB 是“让 Mathlib 作为条件能力可用”的余量，不是门的前提。
- **CM5 的型号。** CM5 有 2/4/8/16 GB 内存与 0/16/32/64 GB eMMC 的型号；16 GB 型号约 375–415 美元（依官方产品简报修订 2026-11-02，已核实）。已购的开发用 CM5 为 8 GB、32 GB eMMC（`koine@5e653aa1:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:64`，已核实）。
- **缩写展开。** Lean 编辑器的通行做法是输入反斜杠加名字、按空格或 Tab 展开为 Unicode 符号（VS Code Lean 扩展的缩写功能，一般了解，未核对缩写表的规模）。这把符号输入从键盘移到编辑器，键盘只需高效地输入 ASCII（推断）。

**实际应用**

- kyto 的 CM5 变体由 0.3 队首的一份比较提案与负责人 ADR 定：`koine@5e653aa1:docs/decisions/0041-kyto-long-term-plan.md:158`「两线用同一个 CM5 订货号，由 0.3 队首、横握主板 v1 开工之前的一份比较提案与负责人 ADR 定（内存、eMMC 容量、有无无线、是否 Lite），输入是负责人已购型号的开箱记录与 0.2 的 CM5IO 实测」（已核实）。所以 krino 的意见正好是这份比较的输入，时点是 kyto 0.3 实例化之前。
- kyto 的横握键盘选型 `kyto/0.1/E00/T01` 在进行中（IN PROGRESS，D5 等横握形态 ADR，`koine@5e653aa1:progress/projects/kyto-0.1.md:29`，已核实）；翻盖键盘是 `kyto/0.1/E00/T04`（`koine@5e653aa1:plans/kyto-0.1.md:112`，已核实）。kosmo 的研究已指出“编写代码与终端所需的文本输入”没有进键盘比较的判据，建议以评审意见提出、不改其判据（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:714`，已核实）。krino 的意见与 kosmo 的这条合并提出最省往来（推断）。
- kosmo 的输入法接口 K09 在 kosmo 0.5（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:690`「输入法：K09（0.2 只在协议中预留对象，0.5 随 Notes 与语言范围给出接口……）」，已核实）；展开钩子在 C07 或 K09 中由 kosmo 给出（I08）。

**接口与结果**

- 意见一（CM5 变体）：一页，附 Z01 的测量记录提交、Z02 的存储参考值；交 kyto 的项目会话，作为 kyto 0.3 队首比较提案的输入。
- 意见二（键盘）：一段，作为 kyto 键盘比较提案或选型 ADR 的评审意见；附 I08 的缩写表规模与最常用的 ASCII 符号清单。
- 两份意见在 koine 中登记（krino 一侧的记录），kyto 是否采纳由 kyto 的任务行定。

**前置条件**

- 负责人已定（krino 第 8、12 题，2026-12-08）。
- Z01 的 0.1 参考测量（意见一的证据）；I08 的缩写表（意见二的附件）。
- kyto 0.3 队首的 CM5 变体比较（ADR-0041 决策 21）；kyto 键盘选型任务（E00/T01、E00/T04）。

**工程要点**

- 时点：意见二要赶在键盘选型 ADR 合入之前（横握键盘的 D5 等横握形态 ADR，现在仍可提）；kyto 的键盘选型 `kyto/0.1/E00/T01` 正在进行（批 2，`koine@5e653aa1:progress/projects/kyto-0.1.md:29`），所以意见二在立项 ADR 合入后立即交 kyto 的项目会话，不等 0.1 的任务开工；意见一要赶在 kyto 0.3 实例化之前，且以 krino 0.1 的测量为证据，所以 krino 0.1 的测量应排在推进队列的前部（推断）。
- 意见只写需要与证据，不写型号建议之外的产品判断（例如价格取舍由负责人与 kyto 定）。
- 键盘意见的附件（研究草图）：Lean 源码中高频的 ASCII 记号——`:=`、`=>`、`->`（可由缩写或连字显示为 `→`）、`|`、`_`、`.`、`(`、`)`、`{`、`}`、`[`、`]`、`⟨`（缩写 `\<`）、`--` 注释、`@[` 属性；缩写展开要用的反斜杠键；Tab 或空格作为展开键；方向键与选区（编辑与目标视图随光标更新，I06）。每项写“出现频率高、必须单键或一次组合键可达”这一需要，不写键位。
- 缩写表的规模：Lean 编辑器的缩写表有上千条（一般了解，未核对具体数），但常用的只有几十条（`\forall`、`\exists`、`\to`、`\and`、`\or`、`\not`、`\le`、`\ge`、`\ne`、`\N`、`\Z`、`\R`、`\alpha` 等，推断）；I08 交的缩写表按使用频率分层，kyto 只需要知道“键盘不承担这些符号”。
- 内存意见的结构：(a) 8 GB 档上可做与不可做的工作（按 Z01 的测量项逐行）；(b) 16 GB 档预计增加的能力（整库导入 Mathlib、多文件语言服务器与 Lake 构建并行，推断，待 16 GB 实测核对）；(c) eMMC 容量与 Z02 的存储参考值；(d) 未测项与其影响。
- 规模：两份意见合计一个 S 级任务，或并入 Z01 与 I08 的任务。

**验证方法**

- 意见已送达并在 kyto 的比较提案或评审记录中出现（引用 kyto 的记录）；不出现不算 krino 的失败，只登记发现并报负责人。
- 等级：不适用。

**版本落点**

0.1。两份意见都在 0.1 交出；16 GB 的再议在测量之后（第 8 题）。

**风险**

- kyto 0.3 实例化早于 krino 的测量：意见只能基于研究的推断与社区数字；缓解是把 Pi 5 8 GB 的测量排在 krino 0.1 的前部。
- 16 GB 型号的价格高于 8 GB 约一倍以上（依产品简报的价格区间，推断），比较中可能不被选；那样 Mathlib 在设备上只能部分导入，W09 的条件能力随之收窄。
- 键盘意见被当作对键帽的要求；缓解是写明“符号由编辑器展开，键盘只需 ASCII 高效”。

### Z14 对 krepi 的表态与计划变更请求

**功能描述**

负责人已定把 Lean 引擎移植放进 krino（第 3 题），这对 krepi 的 Q-065 提前作答，同时改变了 krepi 计划中若干条目的读法。Q-065 在 krepi 的计划中，立项 ADR 记录负责人的决定，krepi 的计划文字要经计划变更，并告知 krepi 的项目会话。Z14 把 krino 要对 krepi 表态与请求计划变更的事项汇成清单，按 krepi 的决定点分三批交：首批在 krepi 0.2 实例化之前，凡 krepi 在 0.6 及以前要决定的事项都并入首批作为需求；第二批在 krepi 0.5、0.6、0.7 实例化之前补更新（受限模式入口清单的修订、SL04 策略表的执行需求、Q-081 的立场更新、“L1 可先在 krepi 0.6”所需平台能力的前移评估）；第三批在 krepi 0.8、0.9 实例化之前（Q-098、Q-107、Q-108、形式化系统 ADR、AP11 的两步绑定与预绑定端点、桌面联合验收的提请）。“给 krepi 0.2 与 kosmo 的输入在 krepi 0.2 实例化前交”是对第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）。清单加一列“对方的决定点”，按它排，不按 krino 的版本排。

Z14 只是清单与渠道：各项的技术内容在 E18（平台需求包）、E09（地址空间）、E01（分界）、S14（`.olean` 的读法）、W09（Mathlib）、W11（版本线）、W12（库集）、J13（Linux 路径交接）与 Y01、Y02（编译与运行的定义）。krino 不改 krepi 的计划页；krepi 的计划变更由 krepi 的项目会话起草、负责人批准（推断，照“koine 不负责其他项目的计划内容”的同理）。

**示例**

首批（krepi 0.2 实例化之前，研究草图）：

| 事项 | krepi 一侧的出处 | krino 的表态或请求 | 技术内容 |
| --- | --- | --- | --- |
| Q-065 的答复 | `koine@5e653aa1:plans/krepi-target-v0.2.md:104`；`koine@5e653aa1:plans/krepi-target-scope.md:744` | 引擎端口（含运行库与 Lake）在 krino；请改写“归属待定”一行 | E01 |
| 端口与配方的分界 | `koine@5e653aa1:plans/krepi-target-scope.md:793`；krino 范围页 :165–:170 | 引擎源码、补丁、引擎的构建配方与组件测试在 krino；PAL、平台适配、镜像配方与联合测试在 krepi | E01、E02、E18 |
| LG14 的拆分 | `koine@5e653aa1:plans/krepi-target-v0.8.md:48`（LG14 在本版） | LG14 的引擎一侧由 krino 交付，krepi 保留平台一侧 | E11–E16 |
| KM02 的地址空间 | `koine@5e653aa1:plans/krepi-target-codes.md:558`；`koine@5e653aa1:docs/research/krepi-target/km-memory-vm.md:782` | 负责人已定（krino 第 20 题，2026-12-08）：随首批需求请 krepi 提供 ≥47 位用户地址空间（覆盖 `[0, 0x7f0000000000)` 的提示范围），按提示地址映射且失败不覆盖、64 KiB 对齐，作 KM02 重排的输入；不动 `.olean` 格式（第 21 题），内存不成倍增长 | E09 |
| 平台需求包 v1 | krepi 0.2 的 PAL 与 0.4 首样例 | 七类边界中 Lean 用到的部分、栈、映射、符号查找 | E18 |
| 两条 Lean 版本线（LG-QB1） | `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:206` | 同意分两行；krino 属应用一侧，按 krino 的版本政策跟进 | W11 |
| PF-C 的定义（LG-QB18） | `lg-language-platforms.md:983` | 同意“展开加生成 C 加本机编译链接”，IR 解释是运行方式 | Y01、Y02 |
| krino 怎样进镜像（AP-QB19） | `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:799` | krino 公开，集成入口以 submodule 锁 krino 某个版本标签所指的固定提交；需求以固定提交登记 | W15 |
| 首样例的运行库依赖（Q-066）与试构建 | `koine@5e653aa1:plans/krepi-target-v0.4.md:67` | 去 OpenSSL 的试构建若在 krepi 0.2，补丁落在 krino；请写明由 krino 提供 | E02–E05 |
| LG15 的措辞与交付物分界 | `lg-language-platforms.md:951`、`:967` | PF-K 读封存的导出而不是 `.olean`；负例一改为“改掉封存导出的一个字节，PF-K 拒绝”，另加“PF-K 收到 `.olean` 作输入，拒绝”；交付物一句改为 krepi 交 worker 类别、权限配置与不可变交付机制，krino 交 worker 里运行的程序与每个作业的角色声明 | S14、J01 |
| 首样例的两条负例（LG04） | `lg-language-platforms.md:342` | 栈溢出只要求“不报正常退出”（0.2 只有软件栈深检查）；数组越界改为在“panic 即终止”的设置下以确定退出码结束（Lean 的 panic 默认打印后继续） | E07、Y06 |
| 首样例“可取消”的读法（0.4 门第 1 项） | `koine@5e653aa1:plans/krepi-target-v0.4.md:45`；AP07 在 0.4 | krino 0.2 交小的 `@[extern]` 绑定层与“协作取消”“只能强杀”两类样例；头文件晚到时读作“经 Job 取消，宽限后强杀” | J04、J10 |
| 受限模式的入口清单与执行需求（SL04、SL17，krepi 0.6） | `koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:347`、`:998` | 入口清单初稿（含 IR 解释执行撤不掉执行授权一事）；负责人已定（krino 第 26 题）：受限模式在服务入口关 PF-R、本机编译、插件与 Lake 脚本，展开期执行保留并如实声明；负责人已定（krino 第 27 题）：PF-C 默认不持执行权，只在 Lake 工程中授予，文档内作业不授予、需要时报 `NeedsExecRight` | Y09、Y11、J01 |
| 平台需求的补充项 | KM14（0.2）、KO-QB14、`/proc/self/statm` | 不可变交付能以普通文件顺序读取；文件后备页的记账；用量查询的替代 | E18、S03、J06、E08 |
| 版本线与缓存的前提（LG-QB1、LG-QB17） | `lg-language-platforms.md:206`、`:1087` | 应用一侧 Lean 版本以 krino 的锁为输入（负责人已定，krino 第 22 题）；原生路径的大型库缓存由 krino 主机流水线按端口同一配置构建、krepi 按签名包分发、只用于 PF-C（负责人已定，krino 第 23 题），因端口保留上游 githash 且开 GMP（第 21 题），这份缓存可与官方缓存逐一比对作可复现性检查；版本刷新规则加“krino 的锁变化”这一触发 | W10、W11 |
| PF-C 与运行的定义（LG-QB18） | `lg-language-platforms.md:983` | 展开期求值属 PF-C；PF-R 的解释运行导入 PF-C 的模块、不重新展开；`lean --run` 时记录写明合并的阶段 | Y01、Y02 |
| 大件存放（Q-081） | `koine@5e653aa1:plans/krepi-target-v0.5.md:63` | 交工具链与库的存储参考值 | Z02、W15 |
| GMP 的许可与签名包（第 21 题） | SL23 的许可分析（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:394`）；不可变交付 KM14；签名包 | krino 的 `lean`、检查器与 L0 运行库静态链入 GMP（LGPLv3）；请 krepi 的许可分析与签名包设计处理 LGPLv3 第 4 条的再链接与“安装信息”义务（使用者能装回重链接的构件），并在镜像中附许可声明与源码提供（ADR-0023 的 G-04 是 krepi 已有的同类规则） | E05、Z15 |

第二批（krepi 0.5、0.6、0.7 实例化之前）：受限模式入口清单与执行需求表的修订（Y09、Y11）、Q-081 立场的更新（W15）、“L1 可先在 krepi 0.6”所需平台能力（KM02 的映射语义、LG02 的 Lean 部分）前移到 0.6 或 0.7 的评估请求（E09、E11）、首样例之后的平台需求更新（E18）。

第三批（krepi 0.8、0.9 实例化之前）：Q-098（原生 Lean 要哪些部分：研究推荐底线为 L1 加 L1″，流程 4 另要 L2 与语言服务器，E17）、Q-107（Linux 进程不给文档与 Job 通路时，Linux 路径的导出经文件交接进原生 PF-K，J13）、Q-108（Mathlib 作条件能力、门不依赖整库，W09，第 8 题）、形式化系统与版本 ADR 的参与（krino 评审或起草 Lean 一节，W12）、0.8 实例化第 13 题（原生 Lean 与 Lake 的设备上构建做到什么程度）与第 15 题（流程 4 的设备收据由谁编排，Z10）、KM02 在 0.8 的取值重定、AP11 的预绑定端点是 krino 的 PF-K 会话与两步绑定（开作业时登记作用域与源版本，封存后补登导出摘要，J09），以及 krino 进 krepi 0.9 桌面联合验收的提请（I13）。

**理论基础**

- **截止由对方的事件定。** Q-065 的两个上限同时有效：“最晚在第一批上游补丁入库之前”（`v0.2:104`）与 ADR-0052 决策 44 放宽后的“0.4 的首样例开工”（先到者约束，已核实）。端口在 krino 之后，第一批上游补丁就是 krino 的补丁，所以首批表态要赶在 krepi 0.2 实例化（其中的去 OpenSSL 试构建）之前（推断）。
- **形式化系统 ADR 在 0.8 队首，起草与评审者没有写。** `koine@5e653aa1:plans/krepi-target-v0.8.md:48` 写“形式化系统与版本的负责人决定”；原文没有写谁评审（已核实）。krino 是这份 ADR 最大的消费者，参与要在 0.8 实例化的计划变更中写明（推断）。
- **公开仓库与锁定。** 公开的 krepi 以 submodule 锁私有仓库违反子模块规则（LG01 负例二，已核实）；第 6 题使 krino 公开，消除了这一障碍。

**实际应用**

- kosmo 的“对 krepi 的显示与设备需求 v1”（`kosmo/0.1/F04/T04`）是同类做法：需求文档放在 kosmo 仓库、只写技术内容，登记与对应关系在 koine（kosmo 的 Z16 引用，`koine@5e653aa1:docs/research/kosmo-target/z-engineering-verification.md:1214` 一节）。
- IF-12 的登记规则：krepi 0.2 实例化之前自由更新，之后按接口变更流程并经 krepi 确认（`koine@5e653aa1:plans/kosmo-target-scope.md:953`，已核实）；krino 的 IF-12 补登（G03）与首批同时交，避开变更流程。

**接口与结果**

- **krino 一侧的文档**：krino 仓库中的平台需求文档（英文、无计划编号，E18 的内容），按版本登记固定提交；对应的 Q 号与条目只在 koine。
- **表态清单**：koine 中的一页（或 krino 交付计划的一节），两批各一张上表；每项写“已交给 krepi 的项目会话的日期”“krepi 的处置（采纳、计划变更的记录、未采纳的理由）”。
- **渠道**：krino 的项目会话写清单与需求文档；告知 krepi 的项目会话；krepi 的计划变更由 krepi 起草、负责人批准；负责人的决定（如 Q-065 的答复）记在 krino 立项 ADR 中，krepi 的计划变更引用它。

**前置条件**

- 负责人已定（krino 第 3、4、5、8 题，2026-12-08）。
- 技术内容：E01、E09、E17、E18、S14、W09、W11、W12、W15、J13、Y01、Y02、Y09 的 0.1 部分（首批）、0.2 部分（第二批）与 0.3 部分（第三批）。
- krepi 的进度：krepi 0.1 在 41/94 时暂停，0.2 有进入条件（已核实）；0.2 实例化的日期未知。

**工程要点**

- **一批一次。** 每批合成一份清单一次交出，避免零散的往来（推断）。
- **先表态、后需求。** 首批中 Q-065 的答复与分界是负责人的决定，krino 立项 ADR 一合并即可告知；技术需求（E18、E09）随 krino 0.1 的任务交付，可以晚于立项，但在 krepi 0.2 实例化之前。
- **后两批的触发。** krepi 0.4 的门或 0.5 实例化的消息触发第二批，krino 0.2 的任务中设一行“第二批表态”；krepi 0.7 的门或 0.8 实例化的消息触发第三批，krino 0.3 的任务中设一行“第三批表态”（研究的推荐）。krepi 某版实例化早于 krino 相应版本时，由 krino 的项目会话按清单单独交，不等 krino 的版本。
- 规模：首批一个 S 到 M 级任务（清单、需求文档 v1、告知）；第二、三批各一个 S 级任务。

**验证方法**

- 每项都有 krepi 一侧的出处与 krino 一侧的技术内容；送达有记录。
- krepi 的计划变更合入后，核对改写后的文字与 krino 的表态一致；不一致写发现。
- 等级：不适用。

**版本落点**

0.1：首批请求部分；0.2：第二批请求部分；0.3：第三批请求部分。首批在 krepi 0.2 实例化之前交出，第二批在 krepi 0.5 实例化之前，第三批在 krepi 0.8 实例化之前。

**风险**

- krepi 0.2 的实例化早于 krino 0.1 的技术需求：首批中只有负责人的决定，没有技术内容；缓解是把 E09、E18 的 0.1 部分排在推进队列前部。
- krepi 的项目会话现在“暂不开工”（已核实），表态可能长时间得不到处置；缓解是清单在 koine 中可见，krepi 实例化时按清单处理。
- 第二批的事项中有 krepi 自己的待决题（Q-098、Q-107、Q-108），krino 的输入只是输入，负责人可能作出不利于 krino 的决定（例如缩小原生 Lean）；缓解是 E17 写清每一层对应的用户能力，让负责人在知道代价的前提下决定。

### Z15 仓库布局、依赖政策与工具链固定

**功能描述**

Z15 定 krino 仓库的目录与 crate 布局、Rust 依赖的放行规则、Lean 上游源码与发行包的固定方式、检查器二进制的来源与摘要，以及“Lean 工具链不进仓库”的规则。krino 现在只有 `xtask/` 一个独立工作区，依赖两个精确锁定的包（`krino@cfb0019:xtask/Cargo.toml`：`serde_json = "=1.0.154"`、`yaml-rust2 = "=0.13.0"`，已核实），Rust 工具链固定为 1.99.0（`krino@cfb0019:rust-toolchain.toml:3`，已核实）。krino 的范围页没有任何依赖政策（已核实），要在立项时写。

**示例**

目录草图（暂名，以 krino 交付计划为准）：

```text
crates/              # 产品工作区
  krino-check/       # S 域：导出读入、分析器、陈述对照、策略、记录
  krino-job/         # J 域
  krino-source/      # G 域
  krino-build/       # Y 域
  krino-lake/        # W 域
  krino-cli/         # I01 行模式前端（0.1）
  krino-view/        # I04 IF-25 证明一份的类型与向量（0.1）
  krino-region/      # I05 证明区域（0.4）
  krino-app/         # I13 证明工作台应用（0.4）
engine/              # E 域：不是 cargo 工作区
  upstream.toml      # 上游标签、提交、源码包摘要
  patches/           # 可上游化的补丁序列与登记表
  recipes/           # 引擎的交叉构建配方
corpus/              # Z03
toolchain/lean.toml  # Z05：发行包版本、githash 与摘要
xtask/               # 独立工作区（现状）
docs/
```

crate 暂名的统一表（汇总各域的提议）：`krino-check`（S 域，含记录；S 域提的 `krino-record` 并入它，记录与策略判定同属可信代码，放一个 crate 单独审查，S12）、`krino-job`（J）、`krino-source`（G）、`krino-build`（Y）、`krino-lake`（W）、`krino-cli`（I01）、`krino-view`（I04）、`krino-region`（I05）、`krino-app`（I13）；缩写表数据放 `data/abbreviations/`（I08，第三方数据单独成目录，附许可文本与来源提交）。crate 随首个用到它的任务出现，不预建。

被拒的做法：把 Lean 发行包或上游源码树提交进仓库；用 `git submodule` 引入 `leanprover/lean4`（体积大，且 krepi 以 submodule 锁 krino 时成为嵌套 submodule）；依赖一个 crates.io 之外的 git 来源而不经放行。

**理论基础**

- **依赖方向与放行。** 依赖规则只防误加，不防有意隐藏（kosmo 交付计划对机械检查局限的说明，kosmo Z 域“域内共同约定”转引）；但它让每个新依赖都经过一次显式的放行与许可核对。krino 的检查链在可信基上（S12），其依赖更应少而精确。
- **工具链按摘要固定。** `.olean` 与工具链按提交锁死（已核实）；检查记录要写 Lean 版本与 githash（S10）。所以 Lean 的版本只能有一处定义，CI、语料与 Lake 工程都从它读出（Z05）。端口保留上游 githash（负责人已定，krino 第 21 题），所以端口另以构件清单摘要钉住（E01、E02）。
- **上游源码按摘要取。** 上游标签可以被移动（一般常识），所以 `engine/upstream.toml` 同时记标签、提交与源码包的 SHA-256，配方取源时三者都核对（推断）。

**实际应用**

- kosmo 的布局检查（K1–K18）：没有出仓的 path、没有已跟踪的 submodule（K7，`koine@5e653aa1:plans/kosmo.md:67`，已核实），依赖只来自 crates.io 并精确锁定；krino 可以照抄其中适用的条，另加 Z11 的 kosmo 过渡例外。
- FreeBSD ports 的 `math/lean4`：21 个补丁文件随 port 保存，上游源码由 port 按版本与摘要下载（已核实）；这是“补丁在仓、源码按摘要取”的先例。
- Lean 发行包从 v4.35 起自带检查器与导出器：研究在 v4.36.0 包中读到 `bin/con-ron`、`bin/leanchecker`、`bin/leanchecker-paranoid`、`bin/leanexport`、`bin/nanoda_bin`、`bin/lean4lean`、`bin/con-leche`（已核实）。所以主机期的检查器二进制直接取自钉住的发行包，不另外构建。

**接口与结果**

- **布局表**（krino `docs/architecture.md` 或仓库根，暂名）：每个 crate 的角色、等级（Z04）、允许的依赖。
- **放行清单**：每个第三方 crate 一行（版本 `=`、许可、放行理由、允许使用它的 crate）；许可放行 MIT、Apache-2.0 等宽松许可，其余逐个审（研究的推荐）。Rust crate 之外，引擎构建链入的第三方 C 库同样登记：GMP（LGPLv3 或 GPLv2，负责人已定开 GMP，krino 第 21 题）不是宽松许可，按 E05 的义务逐项审，许可汇总与源码提供随构件发布。
- **`engine/upstream.toml`**：`tag`、`commit`、`source_sha256`、补丁序列的摘要。
- **`toolchain/lean.toml`**：见 Z05；检查器的摘要（以 v4.36.0 为例，`con-ron` 的 SHA-256 为 `79cea62c…d57c03ff`，在本地副本上计算）。
- **规则句**（写进 krino 的 `CONTRIBUTING.md`，英文）：Lean 工具链与 Mathlib 不进仓库；生成物在被忽略的 `artifacts/` 或 `target/`（现行规则，`krino@cfb0019:AGENTS.md:69`–`:71`）。
- **依赖政策的条文**（研究草图，照 kosmo 的 K 规则取适用者，编号只在 krino 的文档中）：
  1. 第三方 Rust 依赖只来自 crates.io，版本以 `=` 精确锁定，`Cargo.lock` 入库。
  2. 每个依赖在放行清单中有一行，写许可与允许使用它的 crate；`krino-check`（S 域）的依赖最少，原则上只许序列化与摘要（如 `serde_json`、一个 SHA-256 实现）。
  3. 没有已跟踪的 submodule、没有出仓的 path 依赖；例外只有 kosmo 首次发布之前的过渡（Z11），例外写明解除条件。
  4. 不依赖 krepi 或 kosmo 以外的 casξ 仓库的 crate；不依赖私有仓库。
  5. Lean 的上游源码、发行包与 Mathlib 不进仓库，只以 `engine/upstream.toml` 与 `toolchain/lean.toml` 的摘要固定。
  6. 构建脚本（`build.rs`）与过程宏要单独放行，并写明它们在构建时做什么（与 Z08 的“构建即执行代码”一致）。
- **检查器二进制的来源**：主机期取自钉住的官方发行包（摘要在 `toolchain/lean.toml`）；设备上由 E13 为 krepi 目标构建，二进制来自只读镜像或签名包（ADR-0020 决策 7 的读法），其构建配方在 `engine/recipes/`，产物摘要随 release 登记（Z06）。两处的摘要都写进检查记录（S10）。

**前置条件**

- ADR-0029（建仓与 CI，决策 4）；`krino@cfb0019:AGENTS.md:75`–`:80`「The change that adds the first krino code also adds it to the check and updates `CONTRIBUTING.md` and these instructions.」（已核实）。
- Z05（工具链获取）；Z11（kosmo 的过渡例外）；E01（补丁规则）。

**工程要点**

- **工作区的分法。** 产品 crate 一个工作区，`xtask/` 保持独立（现状如此）；`engine/` 不是 cargo 工作区（上游是 CMake 与 C++）；以后若要把检查器为 krepi 目标构建（E13），其构建入口在 `engine/recipes/`，不把上游 Rust 检查器的源码复制进 krino（推断）。
- **布局检查进 `cargo xtask check`。** 第一个程序包的 PR 同时加布局与放行的检查（AGENTS.md 的现行要求）。
- **公开写法。** 布局表与放行清单的理由只写技术内容，不写计划编号。
- 规模：0.1 的首个设计任务写布局与政策（随设计 ADR），检查实现 1 个 PR。

**验证方法**

- `xtask` 的布局检查：只允许布局表中的 crate、只允许放行清单中的依赖与版本、没有未放行的 git 或 path 依赖（kosmo 过渡例外除外）、`toolchain/lean.toml` 与语料的 `lean-toolchain` 一致、`engine/upstream.toml` 的字段齐全。
- 负例：加一个未放行的依赖、改一个版本为非精确、加一个 submodule，检查各自失败。
- 等级：A0（工具）。

**版本落点**

0.1。布局、依赖政策与工具链固定在 0.1 定下；以后各版只加 crate 与放行项。

**风险**

- 上游 Lean 每月发版，`toolchain/lean.toml` 与 `engine/upstream.toml` 每月改动；缓解是 E19 的跟进流程统一改两处并重跑语料。
- 检查器取自发行包，跟随上游钉住的提交；若负责人要求固定另一个检查器提交，就要自己构建并记录摘要（S06 的退路）。
- 放行清单随 0.4 的 kosmo 依赖急剧变大（kosmo 的依赖闭包）；缓解是只经 `kosmo-sdk` 门面、放行按门面整体登记（推断）。

### Z16 范围页、README 与功能文档的状态

**功能描述**

Z16 规定 krino 的 `README.md`、`docs/scope.md` 与 `docs/features/` 怎样随立项与各版更新（能力行的主机或设备状态引 E17 的主表）：立项后的首个任务复核 README 与范围页中过时之处（ADR-0029 的复核条件，`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:57`「三个仓库中任何一个的工作启动、另立项目时，复核其 README 与 `docs/scope.md` 是否仍与本仓库的能力、接口和边界一致。」，已核实；kosmo 的发现 UD-26 的解除条件“三仓各自立项或首个修改其 README/范围页的任务开工”，`koine@5e653aa1:progress/projects/kosmo-0.1.md:290`，已核实）；此后各版按能力行的状态规则更新，并划清主机与设备的分界。

**示例**

首个任务要改的地方（已核实）：

| 位置 | 现文 | 改法（研究的推荐） |
| --- | --- | --- |
| `krino@cfb0019:README.md:8`–`:9` | “built on the Raspberry Pi 5” | 产品为 CM5 加自研载板，开发板为 Pi 5 与 CM5 加 IO 板（ADR-0039） |
| `krino@cfb0019:README.md:83`–`:85`；范围页 :48–:51 | kosmo 是 “the casξ user interface and shell”；check proof 经 “krepi's GUI bridge” | kosmo 是桌面环境与 GUI 框架，krino 的界面建在框架上；焦点与命令分派属 kosmo（UD-26） |
| `krino@cfb0019:README.md:74`–`:78`；范围页 :37–:47 | “the GUI bridge” | krepi 的文档服务与应用平台 |
| `krino@cfb0019:README.md:86`–`:87` | 写了私有仓库 kyklo 的路径 | 删去，并在 `CONTRIBUTING.md` 加 “Private repositories” 一节（负责人已定，krino 第 16 题；Z07） |
| 范围页 :165–:170 | 端口在哪个仓库“not yet recorded” | 端口（含运行库与 Lake）在本仓库；krepi 提供平台适配、镜像配方与联合测试（第 3 题） |
| 范围页 :157–:159 | 证明系统、版本与库集未选 | Lean 与 Lake；版本按版本政策（W11）；其他证明系统不在范围 |
| 范围页 :175–:177 | GUI 栈与 kosmo 的位置未定 | 已定：kosmo 的框架与显示栈 |
| 范围页 :178 | 屏、键盘与形态未选 | 部分已定（形态族与 CM5），器件在硬件项目中选 |
| 范围页能力表 | 只有设备能力行 | 加 “Host checking bench” 一行，写明主机运行不检验隔离、设备内存与掉电（照 kosmo 的 “Host preview”） |

被拒的做法：在设备部分跑通之前把“Proof checking”一行改为 `partial`，理由是主机上能检查——设备能力行在设备部分跑通之前保持 `planned`，主机进度记在主机一行（研究的推荐）。

**理论基础**

- **范围页是用户的契约。** 范围页写“完整目标与每项能力的状态”，状态 `planned`、`partial`、`implemented` 各有定义，`partial` 要由功能文档写明哪部分可用（`krino 范围页 :7`–`:14`，已核实）。主机能做的事若记在设备能力行上，读者会以为设备上可用。
- **主机与设备的分界。** `krino 范围页 :123`–`:125`「A required capability that does not work yet stays marked as incomplete. A small checker that runs, or a matching CPU architecture, is no evidence of full Lean support.」所以主机检查台的进度不能让设备能力行变成 `partial`。
- **复核是一次性的，状态是逐版的。** ADR-0029 的复核在立项与转公开时各触发一次；能力行的状态在每个让能力变化的 PR 中同改（`krino 范围页 :13`–`:14`「When a capability is implemented, the same change gives its row the new status」）。

**实际应用**

- kosmo 的范围页有 “Host preview” 一行：`kosmo@dc0f347:docs/scope.md:116`「Host preview | kosmo on a host computer: … A host run does not test system-call isolation, device drivers, memory limits or power loss.」（已核实）krino 的主机一行照此写。
- krepi 的 README 与范围页在转公开时改写了私有仓库提及（`koine@5e653aa1:progress/history/krepi/2026-11-04-f00-t07-close.md:30`，已核实）。
- koine 内部的命名不一（“形式化工作台”与“证明工作台”，已核实）不在 krino 仓库，由立项 PR 在 koine 一侧择一（不属本代码）。

**接口与结果**

- 首个任务的 PR：README 与范围页的改写（上表各行）、新增 “Host checking bench” 能力行、`CONTRIBUTING.md` 的 “Private repositories” 一节（Z07）。
- 各版：能力行状态的变化随实现 PR 同改；每个功能文档写明“只在主机上运行”或“设备上经 krepi 验收”；版本门核对范围页与组件表、标签说明一致（Z04、Z06）。
- 能力行与 krino 代码的对应只记在 koine（公开仓库不写代码）。
- 能力行与版本的对应（研究草图；状态在设备部分跑通之前保持 `planned`）：

| 范围页能力行 | 最早可能离开 `planned` 的版本 | 依据 |
| --- | --- | --- |
| Host checking bench（新增） | 0.1 | 主机检查台 |
| Running（设备） | 0.2 起 `partial`（L0 程序在设备上经 Job 运行） | krepi 0.4 门第 1 项 |
| Compiling（设备） | 0.4 起 `partial`（L2 设备本机编译与链接） | 主机交叉编译不作 CAP-21 的证据（Y10），所以 0.2 不改这一行 |
| Elaboration、Goals and diagnostics、Proof checking | 0.3 `partial`（设备前端与检查器的组件测试） | E11–E13；文档接合要到 0.4 |
| Formal source in documents、Check records、Proof jobs in documents | 0.4 | krepi 0.8 的文档服务与 checker 绑定（AP11） |
| Lean and Lake projects | 0.4 `partial`（L3、L5） | krepi 0.8 门第 2 项；Linux 路径部分在 0.5 |
| Parallel jobs | 0.4 | J12 |
| 以上各行 `implemented` | 1.0 或更晚 | 联合验收与支持范围冻结 |

**前置条件**

- ADR-0029 的复核条件；kosmo 的 UD-26（DEFERRED，解除条件见上）；负责人已定（krino 第 3、6、9、16 题）：第 16 题定首个任务删 README:86 并加 CONTRIBUTING 的私有仓库一节，之后才复核与转公开。
- Z07（转公开的次序：先改 README 再转公开）。

**工程要点**

- 首个任务是 S 级，1 个 PR；它同时满足 ADR-0029 的复核、UD-26 的解除条件与 Z07 的前置，三者在一个 PR 里了结（研究的推荐）。
- UD-26 由 kosmo 关闭：krino 在 PR 合并后告知 kosmo 的项目会话（Z11），不在 krino 的记录中把它写成“已关闭”。
- 以后各版：每版门之前核对一次能力行与功能文档；`xtask` 的文档检查（现有 `xtask/src/docs.rs`）可以加一条“设备能力行在设备收据登记之前不得为 `partial` 以上”的规则——研究的推荐，实现时要能从仓库内判断“设备收据已登记”，否则只作评审项。

**验证方法**

- 首个任务：上表各行逐条有改动；私有仓库名检索为 0；kosmo 的项目会话确认收到。
- 各版：检查点门核对范围页状态与组件表、标签说明一致；评审核对“主机进度没有写进设备能力行”。
- 等级：不适用（文档）。

**版本落点**

0.1：复核部分。立项后首个任务的复核与改写，加主机一行。

0.2、0.3、0.4、0.5、1.0：逐版状态部分。各版门之前更新能力行与功能文档的状态。

**风险**

- 范围页的“whole chain runs on the device”与 0.1–0.3 的主机工作在读者眼中矛盾；缓解是主机一行写明它是开发与参考，不替代设备链（`:126`–`:127`）。
- 首个任务若晚于转公开，过时文字与私有仓库名会公开；缓解是 Z07 的次序。
- 设备能力行的状态依赖 krepi 的收据，krepi 的门项移版时能力行要等；这是如实的状态，不是缺陷。

## 域内依赖与建议顺序

依赖关系（箭头读作“是……的输入”）：

- Z15 → Z05 → Z03：布局与工具链固定先于 CI 的 Lean 步骤，CI 先于语料进 required 检查。
- Z03 → Z04、Z09、Z10：语料是 A1 的负例来源，也是给 krepi 的联合验收输入与流程 4 场景的底稿。
- Z01 → Z02、Z13、Z14：测量是预算、给 kyto 的意见与给 krepi 的需求（E18 的存储与内存部分）的证据。
- Z16 → Z07：README 的复核与私有仓库名的删除先于转公开。
- Z08 依赖 S 域（检查链）与 J01（权限），并为 Z06 的标签说明提供“主机期的限制”一句。
- Z11、Z12、Z13、Z14 是四个方向的跨项目衔接，互不依赖，但都要在对方的实例化之前交：Z14 首批与 Z11 在 krepi 0.2 实例化与 kosmo 编程与证明版实例化之前，Z12 在 kalyx 0.4 实例化之前，Z13 在 kyto 0.3 实例化与键盘选型 ADR 之前。
- Z09、Z10 依赖 krepi 的收据，是 0.2 起各配对版的末端。

建议顺序（与版本落点一致，【推断】）：

1. 立项 PR 合并后的首个任务：Z16 的复核（含删去私有仓库提及），随即 Z07 的暴露复核与转公开。
2. 0.1 前部：Z15 的布局与政策（随设计 ADR）、Z05 的 Lean 步骤、Z04 的等级表、Z03 的首批语料（与 S 域的原型同批）、Z08 的 v0。
3. 0.1 中部：Z01 的检查器闭包一组（主机）与 Pi 5 参考测量；Z02 的参考值；Z13 的两份意见。
4. 0.1 末部：Z14 首批（与 E09、E18 的 0.1 部分同交）；Z11 的登记与告知；Z12 的导出目标需求；Z06 的 `v0.1.0` 标签说明。
5. 0.2：Z09 的 L0 样例登记与 krepi 0.4 收据引用；Z01、Z03 的首样例部分。
6. 0.3：Z14 第二批；Z01、Z03 的设备部分（组件测量）。
7. 0.4：Z10 的流程 4 场景与收据引用；Z11 的取用；Z02 的设备阈值；Z08 的设备部分；Z09 的登记。
8. 0.5：Z09 的 Linux 路径样例；Z03 的交接负例。
9. 1.0：Z02、Z08 冻结；Z04 复核；Z10 重验；Z06 的定版标签说明。

## 未纳入本域的内容

- 被测量、被验证的对象本身：检查链在 S 域，作业在 J 域，目标与诊断在 G 域，编译与运行在 Y 域，Lake 与版本政策在 W 域，界面在 I 域，引擎端口在 E 域。
- 作业的预算映射与内存预算的换算在 J05、J06；本域只给测量方法与整体预算表。
- 冻结 Lake 工程集在 W13；Mathlib 的政策在 W09；工具链在设备上的安装位置在 W15。
- 平台需求包的技术内容在 E18；支持范围声明在 E17；按月跟进与升级演练在 E19。
- krepi、kosmo、kalyx、kyto 的判据、门与任务（照 TS-01 只写出处）；设备上的测量、HIL、联合测试与它们的收据归 krepi。
- 时延、内存与存储的数值阈值：由负责人在测量之后、门的测量运行之前定，不在任何代码中。
- A2 及以上的形式化验证：负责人不设证明角色（第 7 题），1.0 之前不设代码；1.0 复核时再议（Z04）。
- koine 一侧的立项工作（atlas 认识 krino、读法表加列、元数据的项目键等）：属 koine 的立项 PR 与 koine 的任务，不是 krino 的代码。

## 参考文献

**共用（多个代码引用）**

- Lean FRO, Lean 4 v4.36.0 源码（标签提交 `611c117b`）, <https://github.com/leanprover/lean4/tree/v4.36.0>（稀疏副本，本文所引各行已核对）。
- Lean FRO, Lean 4 v4.36.0 发行包 `lean-4.36.0-linux_aarch64.tar.zst`, <https://github.com/leanprover/lean4/releases/tag/v4.36.0>（本地副本；大小与包内文件、本文所列摘要已核实；上游是否发布官方摘要未核对）。
- Lean FRO, Lean Reference Manual 4.36.0, “Validating a Lean Proof”, <https://lean-lang.org/doc/reference/latest/ValidatingProofs/>（已核对）。
- Lean Kernel Arena, `results.json`（meta 2026-12-08 19:58:36 UTC，revision `0dd08822`）, <https://arena.lean-lang.org/results.json>；README, <https://github.com/leanprover/lean-kernel-arena>（已核对；许可未核对）。
- GitHub, “GitHub-hosted runners reference”、“Actions limits”、“Dependency caching reference”（转引 kosmo Z 域参考文献共用一节与 Z01 一节，该处标已核对；本文未重新核对）。

**Z01 主机与 Pi 5 的实测方法**

- Raspberry Pi Ltd, raspberrypi/linux `rpi-6.18.y` 的 `bcm2712_defconfig` 与 `bcm2711_defconfig`（已核对原配置）。
- Michael Rothgang, Zulip “desktop processors for using lean and other proof assistants”, 2025-12-23, <https://leanprover-community.github.io/archive/stream/113488-general/topic/desktop.20processors.20for.20using.20lean.20and.20other.20proof.20assistants.html>（已核对原帖；说的是 2025-10 的情况）。
- J.-F. Brunet, Pi 5 16 GB 上使用 Lean 4.35.0 与 Mathlib 缓存的记录, <https://github.com/JeanFrancoisBrunet/Lean>（已核对原页面，无数字、无日期）。

**Z02 性能、存储与时延预算**

- Jakob Nielsen, “Response Times: The 3 Important Limits”, 1993, <https://www.nngroup.com/articles/response-times-3-important-limits/>（转引 kosmo Z13 参考文献，该处标已核对）。
- Lean Kernel Arena 的语料大小与检查时间（见共用）。

**Z03 负例与金样语料**

- Lean FRO, lean4#14953（删去 `reduceBool` 等，原生求值改为 `_native` 公理）, <https://github.com/leanprover/lean4/pull/14953>（已核对）。
- Lean FRO, `src/Lean/Util/CollectAxioms.lean`（v4.36.0）, L31–L45、L101–L131（已核对）。
- leanprover-community, mathlib4 的 `Mathlib/Tactic/Linter/DeprecatedSyntaxLinter.lean` 与 `daily.yml`（2026-12-08 读取，已核对）。
- SafeVerify 与 comparator 的说明（已核对其做法）。

**Z04 验证分级**

- Craig Disselkoen 等, “How We Built Cedar: A Verification-Guided Approach”, FSE Companion 2024, <https://arxiv.org/abs/2407.01688>（转引 kosmo Z 域参考文献，该处标已核对）。
- rust-fuzz, “cargo-fuzz Setup”, <https://rust-fuzz.github.io/book/cargo-fuzz/setup.html>（转引 kosmo Z08 参考文献，该处标已核对：需要 nightly）。
- leanprover, con-ron 仓库元数据（建仓 2026-09-13）与 Arena 的检查器说明（AI 编写、对 con-leche 的精化证明）, <https://api.github.com/repos/leanprover/con-ron>（已核对）。

**Z05 CI 与重任务**

- GitHub, “Linux arm64 hosted runners now available for free in public repositories”, 2025-01-16（转引 kosmo Z12 参考文献，检索摘要）。
- Lean FRO, lean4#16900（每周更新检查器的钉住版本）与 lean4#16903（暂停随包附带 nanoda、lean4lean）, <https://github.com/leanprover/lean4/pull/16903>（已核对）。
- leanprover-community, mathlib4 `.github/workflows/build_template.yml`（landrun 网络隔离，已核对）。

**Z06 发布、标签与标签说明**

- 本代码没有另外的外部资料；Lean 发行包内的 `LICENSE` 与 `LICENSES`（发行包的文件清单，已核实存在，内容未读）。

**Z07 公开仓库的暴露复核**

- GitHub 对 PR 引用不可删除的行为，以 krepi 转公开记录中的观察为据（`koine@5e653aa1:progress/history/krepi/2026-11-04-f00-t07-close.md:54`，已核实）；GitHub 文档未另核对。

**Z08 威胁模型与安全**

- Lean FRO, v4.32.2 发行说明（内核可靠性缺陷，恶意元程序可让内核接受 `False`，即使用 comparator 也能利用）, <https://github.com/leanprover/lean4/releases/tag/v4.32.2>（已核对）。
- Lean FRO, `lake comparator` 的帮助文本（bubblewrap 沙箱与 `--inadvisably-no-sandbox`）, `src/lake/Lake/CLI/Help.lean`（v4.36.0）L429–L430、L501、L508（已核对）。
- Lean FRO, `src/library/module.cpp`（v4.36.0）L490（`.olean` 装载只查头部，已核对）。

**Z09 krepi 的联合测试与收据**

- 本代码没有外部资料。

**Z10 整机流程 4 的 krino 部分**

- 本代码没有另外的外部资料；Jupyter 与 Lean infoview 的先例见 kosmo Z21 的参考文献（核对标注随该处）。

**Z11 kosmo 框架的取用**

- 本代码没有外部资料。

**Z12 kalyx 证书的导出目标**

- 本代码没有另外的外部资料；VS Code Lean 扩展的缩写与外部计算加内核检查的社区做法为一般了解，未核对。

**Z13 kyto 的内存档与键盘意见**

- Raspberry Pi Ltd, “Raspberry Pi Compute Module 5 product brief”（修订 2026-11-02）, <https://datasheets.raspberrypi.com/cm5/cm5-product-brief.pdf>（已核对；产品页被挡，未读）。

**Z14 对 krepi 的表态与计划变更请求**

- 本代码没有外部资料。

**Z15 仓库布局、依赖政策与工具链固定**

- FreeBSD ports `math/lean4`（21 个补丁文件，4.36.0）, <https://github.com/freebsd/freebsd-ports/tree/main/math/lean4>（已核对；2026-11-16 的提交）。

**Z16 范围页、README 与功能文档的状态**

- 本代码没有外部资料。

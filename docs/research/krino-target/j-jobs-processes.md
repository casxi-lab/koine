---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [J01, J02, J03, J04, J05, J06, J07, J08, J09, J10, J11, J12, J13]
---

# krino 目标域 J：作业与进程

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 J 域的代码 J01–J13，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不是计划，不代表方案已被采纳或任何功能已验收。负责人 2026-12-08 的决定写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；其余写作“研究的推荐”“研究的判断”的只是推荐或判断，由写明的任务、实例化或负责人决定；推断写作“推断”。研究发现的与负责人决定、版本落点或其他域的张力不改写决定，只在各节的“风险”中点出，汇总在共用约定 [`docs/research/krino-target-foundations.md`](../krino-target-foundations.md) 的分歧一节；代码的名称与版本落点以目标全集为准，跨域的读法、记号与核对标注见共用约定。

输入：调研报告、规划草案与事实核验（均在项目组工件目录，候选研究，不入库；事实核验中判为部分正确或错误的更正已采纳），负责人决定原话（权威，随 ADR-0087 入库）。草案中的探针与风险编号只在工件目录中用，引用时只写“规划草案的探针”一类的结论。代码块中的 Rust 形状是研究草图，只说明接口的粒度，不是设计；名称都是拟定。实现现状：krino@cfb0019 只有文档、`rust-toolchain.toml` 与仓库骨架，本域没有任何代码（`krino@cfb0019:docs/scope.md:5`「krino has no code yet, so every capability has the status `planned`」）。

## 域概览

J 域管“证明作业怎样跑”：一次展开、导出、检查、编译、运行或 Lake 构建，从请求到唯一终态之间的生命周期，以及它跑在哪一类进程、带什么权利、用多少资源、读什么、写到哪里、结论交给谁。它不管每类作业算出了什么：检查的语义在 S 域，目标与诊断在 G 域，编译与运行在 Y 域，Lake 工程在 W 域。

krino 范围页把这些要求写成了规则，本域逐条承接：

- 三类进程分权：`krino@cfb0019:docs/scope.md:85`–`:92`「Compiling, running and checking happen in separate worker processes, each authorized for its own step. Compiling reads a fixed snapshot of source and dependencies, read-only, with a private scratch area; the sub-compilers, linkers and build scripts it starts inherit the same budget with fewer permissions, and it has no way to approve a proof. Running executes only permitted artifacts and returns their results; it cannot submit proof conclusions or commit to the document. Checking reads sealed proof objects, the logical environment and dependencies.」（J01、J05、J08）
- 作业的生命周期：`krino@cfb0019:docs/scope.md:69`「Each job carries its document scope, source, environment and settings versions and a resource budget. Output is bounded; stop first requests cancellation and ends the isolated worker when the job exceeds its limit; cancelled, failed or stale jobs publish no further updates; each job publishes exactly one final state, and the document keeps the source and reports that state」（J02–J04、J07、J08）
- 认证的检查端点：`krino@cfb0019:docs/scope.md:101`–`:107`（J09）。
- 有界输出与内存预算：`krino@cfb0019:docs/scope.md:139`–`:142`「Output, progress and messages are bounded, and the stop control stays usable. Memory budgets are set from measurements on real samples; the proof compiler never gets the board's whole nominal memory.」（J06、J07）
- 并行作业：`krino@cfb0019:docs/scope.md:70`（J12）。

机制在 krepi：Job 服务（协议、预算、取消、强杀、隔离 worker）、文档服务（作用域、版本、结论提交的核对）、执行权与资源作用域都由 krepi 交付（`krino@cfb0019:docs/scope.md:41`–`:45`），本域只写 krino 怎样用它们、要它们给什么。主机期（0.1）没有 krepi，本域在主机上实现一个**模拟**：同样的状态机、同样的角色与次序、同样的预算字段，用主机操作系统的进程、进程组与资源限制执行，但不声称隔离（负责人已定，krino 第 1 题、第 9 题，2026-12-08：0.1 是主机检查台、行模式）。

各版的分布照代码目录：0.1 写规则、主机模拟与 Pi 5 8 GB 的参考预算（J01–J08、J12）；0.2 随 krepi 0.4 的 Lean 首样例把 L0 程序接进 krepi 的 Job（J04、J05、J06、J10）；0.3 只有设备上的内存画像（J06）；0.4 接 krepi 0.8 的三类 worker、文档服务与认证端点（J01–J12）；0.5 写 Linux 路径产物的交接（J13）。

## 域内共同约定

- **引文。** `krino 范围页 :n` 指 `krino@cfb0019:docs/scope.md:n`。krepi 的代码首次出现带“krepi”，此后写裸码（形状与 krino 不同）；kosmo 的代码一律写作“kosmo 的 W14”。krepi 的条目写作 krepi「名称」，如 krepi「并行作业，Python 与 Lean 首样例」（0.4）、krepi「Lean 与形式化工作台」（0.8）。Lean 源码按 v4.36.0（`611c117b`，2026-11-16）的本地副本核对，链接写成 `https://github.com/leanprover/lean4/blob/v4.36.0/<path>#L<n>`，标“已核对（本地副本）”。
- **角色与进程。** PF-C、PF-R、PF-K 是 krepi 的三门（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:947`）；本域把它们读作三类**进程角色**。一个作业由一个或多个角色进程完成：检查请求要 PF-C（导出）与 PF-K（检查），编译加运行要 PF-C 与 PF-R。角色是权利的单位，作业是生命周期的单位，二者不混。
- **作业是服务请求。** 检查证明不是系统调用，是服务请求（krino 范围页 :69「a check is a service request, not a system call of its own」）；作业不阻塞界面、不直接驱动显示，只交类型化结果（krino 范围页 :136–:137）。
- **终态四种。** 与 kosmo 的 W14 和 krepi 的 Job 契约对齐：`completed`、`failed`、`cancelled`、`resource_exhausted`（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1147`；kosmo 的 B38 经 KD-180 告知 krepi，`koine@5e653aa1:progress/projects/krepi-0.1.md:189`；KD-180 为 OPEN，只供 `krepi/0.1/F06/T00` 写 Job 契约时参考，krepi 未定，事实核验的更正）。krino 的语义结论（检查器拒绝、展开出错、程序非零退出）都在 `completed` 的类型化结果里，不另设终态；`failed` 只指基础设施的失败（worker 崩溃、内部错误、协议错误）。这是研究的推荐，理由见 J03。
- **资源错误不是“未通过”。** 超时、超内存、被停止都是资源或控制的结局，不是检查结论（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:986`「内存上限与时间上限要登记，超限是资源错误，不是“未通过”」）。
- **主机模拟不是证据。** 主机上的隔离、预算与取消只说明次序与状态正确，不作 CAP-21 或 krepi 门的证据（krino 范围页 :120–:127；`kosmo@dc0f347:docs/scope.md:116` 写主机运行不检验系统调用隔离、内存上限与掉电）。标签说明与记录写“主机模拟”（Z06）。
- **数值后定。** 本域不预设任何时延、内存与输出上限的数值：`krino@cfb0019:docs/scope.md:179`–`:182`「No numeric targets for start-up, cancellation or response time have been set; they are set after measurements on a prototype.」草图中的数只说明量级，测量方法在 Z01，整体预算在 Z02。
- **目录。** 本域的代码暂放 `crates/krino-job/`（暂名，以 krino 交付计划的布局为准），纯核心（状态机、预算合成、绑定核对）不依赖主机或 krepi 的任何接口，后端（主机、krepi）作为外壳；crate 随首个任务的第一份代码出现，不预建。

## 子功能

### J01 三类工作进程的分权

**功能描述**

J01 规定 krino 的每个工作进程属于哪一个角色、持有哪些权利、不持有哪些权利，并给出主机上的模拟与 0.4 接 krepi worker 时的映射。三个角色照 krino 范围页 :85–:100 与 krepi LG15：

- **PF-C（编译一侧）**：读固定快照中的源码与依赖（只读），写私有暂存（J08）；运行展开（含元程序、策略与 `#eval`）、`leanexport` 导出与陈述侧导出（S01、S02）、`lean -c` 生成 C 与 `leanc` 的本机编译链接（Y01）、Lake 构建（W01）；它起的子编译器、链接器与构建脚本继承同一预算、权利更少（J05）；**没有**批准证明的通道，不能向文档提交检查结论。
- **PF-R（运行一侧）**：只装载并运行经准入的产物（Y11），读输入、写有界的标准流（J07），报告退出原因；**不能**提交检查结论，也不能直接写文档（`krino@cfb0019:docs/scope.md:90`–`:91`「it cannot submit proof conclusions or commit to the document」）。
- **PF-K（检查一侧）**：只读封存对象（S03 封存的 NDJSON 导出）与固定的逻辑环境；运行 con-ron、`leanchecker --from-export` 与分析器（S04、S05、S07）；**从不**装载用户的原生插件、构建脚本或任意可执行文件，**从不**持有可执行内存的权利（krino 范围页 :96–:98；ADR-0020 决策 7，`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`「产生检查结论的 PF-K 不持有该 capability」）；它是唯一能提交检查结论的角色，提交经认证端点（J09）。

负责人已定（krino 第 4 题，2026-12-08）`.olean` 只作 PF-C 一侧的缓存，所以 J01 另写一条：PF-K 的进程既不映射也不读取任何 `.olean`（S14）。这一条在 krino 文字里是规则，在 krepi LG15 的现行文字里是反的（LG15 写 PF-K“只读封存的 `.olean`”，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`），改写经 Z14 提请。

J01 还要写清两件范围页没有展开、但 Lean 的实际行为逼出来的事（研究的判断）：

1. **PF-C 运行的是不可信代码。** 展开会执行元程序：宏、展开器、策略、`#eval`、导入模块的 `initialize` 代码，经 IR 解释器或预编译的共享库执行（调研报告，已核实）。上游语言服务器写明它假定编辑器里的代码可信（`Lean/Server/README.md:38`「we assume Lean code opened in an editor is trusted」，已核对（本地副本））。krino 不能这样假定：Lake 依赖是工作区代码（`krino@cfb0019:docs/scope.md:143`–`:145`），所以 PF-C 的输出（`.olean`、导出、诊断、生成的 C）一律当作对手可控的数据。PF-K 不信 PF-C，是这条规则的直接后果。
2. **执行权按角色与会话分档。** krepi SL04 的策略表把“文档内作业”列为不授予、“编程与证明工作区的编译与运行作业”列为授予、“证明检查”列为永不授予（`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:347`）。PF-C 需要执行权的场合只有两种：展开时装载 `--plugin`、`--load-dynlib` 或 `precompileModules` 编出的共享库（E14、W05），以及 Lake 构建运行它刚编出的可执行文件（如 `lean_exe` 作构建脚本）。只靠 IR 解释器的展开与 `leanc` 编译（编译器来自只读映像）不需要执行权（推断，依调研报告与 SL04 的示例）。PF-C 分两档：默认档不持执行权，遇到需要执行权的工程报类型化错误 `NeedsExecRight`；工作区档持执行权，只在编程与证明工作区（Lake 工程）中给。负责人已定（krino 第 27 题，2026-12-08）：文档内证明单元的 PF-C 默认不授执行权，只在 Lake 工程中授予；需要时报 `NeedsExecRight`；与 krepi SL04 的策略表一致，只影响带插件的工程。

不做的事：J01 不实现隔离机制（进程、地址空间、capability、执行权，都在 krepi）；不定检查的语义（S 域）；不定产物的准入规则（Y11）。

**示例**

- 一个检查请求：PF-C 进程在快照上展开 `Foo.lean`，导出 `Foo.bar` 的依赖闭包与陈述侧，交出两份字节；krino 把它们封存（S03），经不可变交付交给 PF-K；PF-K 依次跑 con-ron、`leanchecker --from-export` 与分析器，合成结论（S06）后经认证端点提交。PF-C 的进程在交出字节之后就结束，它对结论没有任何写入路径。
- 一个编译加运行请求：PF-C 生成 C 并编出静态可执行文件，交出产物与清单（Y04）；PF-R 装载这份产物、喂入输入、收集有界输出与退出码；“程序运行”的状态与“命题已验证”不共用（Y07）。
- 负例：恶意依赖的 `initialize` 在 PF-C 里改写 `.olean` 缓存，想让下一次检查“看到”一个已证的假定理。因为 PF-K 不读 `.olean`、`leanchecker --from-export` 从空环境重放全部常量（调研报告，已核实：「这一模式不装载任何 `.olean`」），伪造的声明在 PF-K 里被重新检查，被拒；陈述被换的情形由陈述对照挡（S08）。
- 负例：PF-K 的进程试图 `dlopen` 工作区里的一个库，映射可执行段时被 krepi 拒绝，错误映射为“没有执行许可”（SL04 的负例，`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:324`）；krino 把它记为 `failed`（基础设施违规），并登记为发现，而不是“检查拒绝”。
- 负例：一个 PF-R 进程向文档服务发一个自称“已验证”的结论；文档服务只认预绑定的 PF-K 会话（J09），拒绝。
- 主机上（0.1）：同一个检查请求跑在三个普通进程里；krino 的记录写“角色次序模拟，主机未隔离”，行模式不显示“Proof passed”（I02）。

**理论基础**

- **最小权限与权限分离。** Saltzer 与 Schroeder 的最小权限原则；把一条逻辑上的信任界线变成操作系统的进程界线，是 OpenSSH 的权限分离与浏览器的站点隔离的同一思路。LG15 的理论基础原话：`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:955`「把编译、运行、检查分成三个进程是把这条逻辑上的界线变成操作系统上的界线」。
- **小内核可信基（de Bruijn 准则）。** 证明助手的可信基是小的检查内核，前端可以很大、可以出错（LG15 同节）；所以只有检查一侧需要“干净”，前端一侧只要“关得住”。
- **数据只沿一个方向越过界线。** 对手可控的一侧（PF-C）只交出可在另一侧完全重新核对的数据（NDJSON 导出），另一侧不信任它的任何断言。Lean 上游的 `lake check` 正是这样写的：`src/lake/Lake/CLI/Check.lean:30`–`:32`「The code being judged is adversarial input: it is built and exported inside a `bwrap` sandbox, and no `.olean` produced from it is ever mapped into the process that reports the verdict. Only the resulting NDJSON export crosses the boundary.」（已核对（本地副本））。
- **阶段合并要如实记录。** Lean 的前端在同一进程里展开并逐个调用内核，三个接口名不等于三个隔离域（krino 范围页 :117–:119）；PF-K 用独立进程重放导出满足隔离，前端里的“内核已接受”只作展开的结果，不作检查的结论。

**实际应用**

- **Lean `lake check` 与 `lake comparator`**：在 `bwrap` 沙箱里构建并导出，只把导出带出沙箱，在沙箱外用内核检查；沙箱默认无网络（`Check.lean:94`「Whether the child gets a network at all」），只给项目目录的 `.lake` 写权（`Check.lean:348`–`:352`）；另有 lean4#15055 把默认内核放进“a privilege separated process”（调研报告，已核实）。krino 取它的分工，以 krepi 的受限 worker 代替 `bwrap`（W14）。
- **Lean 语言服务器**：watchdog 加每文件一个 worker 进程，动机是隔离崩溃而不是隔离恶意（`Lean/Server/README.md:38`，已核对（本地副本））。这是 krino 不能照搬的地方。
- **Isabelle/PIDE**：证明器在后台持续处理文档各版本，界面只显示与当前版本相符的结果（kosmo 研究已引，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:963`）；不分权。
- **Coq/Rocq 的异步证明**：`coqidetop` 可把证明交给 worker 进程并行检查（`-async-proofs`；未核对），目的是性能，不是分权。
- **竞赛评测平台**（DOMjudge、Codeforces 一类）：编译与运行分在不同的沙箱步骤，提交结论的是评测机而不是被评测的程序（凭通行资料，未核对）。
- **Chromium 站点隔离**：渲染进程不可信，只有浏览器进程能做敏感决定；Lean 服务器 README 自己引了它（同上 :38）。

**接口与结果**

```rust
pub enum Role { Compile, Run, Check }                // PF-C、PF-R、PF-K
pub enum ExecTier { None, Workspace }                // PF-C 的两档；PF-K 恒为 None
pub struct RoleManifest {                            // 每个角色进程的声明，随作业记录
    pub role: Role, pub exec: ExecTier,
    pub reads: Vec<SnapshotRef>, pub writes: ScratchRef,
    pub may_spawn: SpawnRule,                        // PF-C：只限只读映像中的工具链；PF-K：只限两个检查器
    pub may_submit_conclusion: bool,                 // 只有 Check 为真
    pub enforcement: Enforcement,                    // HostSimulated | Krepi { worker_class }
}
pub enum RoleViolation { ExecDenied, ForbiddenRead(PathClass), ForbiddenSpawn, ForbiddenSubmit }
```

结果：每个作业记录它用到的角色、每个角色的声明与执行方式（主机模拟或 krepi worker 类别）；违规是 `failed` 的一种原因并登记为发现。`enforcement = HostSimulated` 的记录永远不进“Proof passed”的判定（I02）。

研究的推荐：PF-K 的“检查器会话”由一个很小的 Rust 协调进程（暂名 `krino-check`）持有，它只解析两个检查器与分析器给出的有界结构化报告，自己不解析导出；con-ron、`leanchecker` 与分析器各在自己的 PF-K 子进程里读导出（三者都不持执行权）。理由：导出解析是对手可控数据的主要攻击面，解析器出错只影响一个子进程的报告，而合成规则（S06）要求两个检查器都接受，单个子进程被攻破不能单独造成“接受”。这是对 S04–S07 的进程布局建议，语义仍归 S 域。

**前置条件**

- 负责人已定（krino 第 4 题，2026-12-08）：封存导出、双检查器、分析器、`.olean` 只作缓存（原文）；“只在 PF-C 一侧”是研究的读法（事实核验）。
- krepi：LG15（三门与证明进程的分权，0.8，`koine@5e653aa1:plans/krepi-target-codes.md:417`）、SL04（执行授权策略，0.4、0.6、0.8、0.9，`koine@5e653aa1:plans/krepi-target-codes.md:280`）、KO05 与 KO06（可执行内存 capability 的机制与授予）、KM14（共享缓冲的不可变交付与封存，0.2、0.9）、AP11（checker 绑定，0.8）。krepi 的条目原文：`koine@5e653aa1:plans/krepi-target-v0.8.md:48`「PF-C、PF-R、PF-K 三类进程的分阶段授权与认证的检查端点」。
- 本项目：S01–S05、S07（各角色里跑什么）、J05（预算）、J08（快照与暂存）、J09（端点）、Y11（产物准入）。

**工程要点**

- **0.1 的主机模拟**：每个角色一个独立的操作系统进程（不是一个进程里的三个模块），交接只经文件（封存字节写入只读目录）与有界的结构化报告；不共享内存、不传指针。这样主机实现已经按 0.4 的边界切好，换后端时不改作业逻辑。主机上可以选用 Linux 的 namespace、seccomp 或 `bwrap` 加固，但记录一律写“主机模拟”，不因用了它们而写“隔离”（研究的推荐）。
- **角色自检**：PF-K 一侧在启动时断言自己的命令行与环境里没有任何 `.olean` 路径、`LEAN_PATH` 为空、没有 `--plugin`/`--load-dynlib`；违反即 `failed`。这是次序与配置的测试，不是隔离。
- **与 krepi 的分界**：krepi 交付 worker 类别、权限配置与不可变交付的机制；krino 交付角色里运行的程序（`lean`、`leanexport`、检查器、`krino-check`）与每个作业的角色声明。LG15 的现行文字把“三个 worker 程序、权限配置、封存与摘要绑定的办法”都列为 krepi 的交付物（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:967`），与此有重叠，需在立项 ADR 与 krepi 的计划变更里写定分界（见风险）。
- **规模（研究推算）**：0.1 的角色声明、主机进程模拟与自检约 1 个任务（3–4 个 PR）；0.4 的 krepi worker 映射并入 J10 的任务。

**验证方法**

- 主机（A1）：角色声明的单元测试；“PF-K 不读 `.olean`”的负例（在 PF-K 的搜索路径里放一个 `.olean`，断言它没有被打开：主机上用 `strace` 或 `fanotify` 一类工具记录打开的文件，只作测试夹具）；“PF-R 提交结论被拒”的负例；“PF-C 的输出被篡改后 PF-K 拒绝”的负例（与 Z03 的语料共用）。
- 设备（0.4）：krepi 的门对三门的收据（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`），krino 只引用；krino 自己的设备测试：PF-K 进程试图映射可执行段被拒、试图打开 `.olean` 被拒。
- 等级：krino 一侧 A1（契约与负例），隔离本身的等级由 krepi 给出。

**版本落点**

0.1：主机模拟部分（角色、声明、次序、自检与负例）；0.4：krepi worker 部分（接 krepi 0.8 的三类 worker 与执行权策略）。照代码目录。研究另推：PF-C 两档执行权的规则在 0.1 写定（只是规则文字），0.4 落到 krepi 的会话类别。写定的分工：PF-K 的进程布局以本节为准（协调进程持提交权、不解析导出；两个检查器与分析器各在无执行权的子进程），S12 的可信基声明引用本节；交互展开会话属 PF-C，`didOpen` 一律设 `dependencyBuildMode = never`，依赖由单独、可见的 PF-C 构建作业先建好（G08、Z08）。

**风险**

- **与 krepi LG15 的分工重叠**：LG15 的交付物写“三个 worker 程序”，若 krepi 按字面实现一套自己的 worker 程序，krino 的角色进程就要适配两次。缓解：立项 ADR 写明“krepi 交付 worker 类别与权限配置，krino 交付其中运行的程序”，经 Z14 请 krepi 改 LG15 的交付物一句。
- **文档内不授执行权的代价**（负责人已定，krino 第 27 题）：带插件或 `precompileModules` 的工程在文档里跑不了，报 `NeedsExecRight` 并指向编程与证明工作区的 Lake 工程；换来的是文档内作业的攻击面更小。界面要把这一原因说清（I 域），否则使用者会以为是故障。
- **主机模拟被误读为隔离**：缓解是记录字段 `enforcement` 与标签说明的措辞（Z06）。
- **阶段合并**：若将来为省内存把导出并进检查进程（PF-K 读 `.olean` 再导出），就违背负责人第 4 题；任何这类优化都要先过 S12 的可信基声明。

### J02 作业种类与作业模型

**功能描述**

J02 列出 krino 的作业种类，定作业的粒度，并给每种作业一个类型化的结果形状（结果的语义在 S、G、Y、W 各域）。研究的推荐是七种：

| 种类 | 做什么 | 角色 | 结果的语义所在 |
| --- | --- | --- | --- |
| 展开 | 从快照展开一个单元或文件，产出诊断、目标快照与展开对象（`.olean`、`.ilean` 留在 PF-C 缓存） | PF-C | G04、G05 |
| 交互展开会话 | 编辑时的增量展开：一个长寿命的会话，内含多次请求（取目标、悬停、补全） | PF-C | G08、G09 |
| 导出 | `leanexport` 导出目标声明的依赖闭包与陈述侧，交封存 | PF-C | S01–S03 |
| 检查 | 在封存导出上跑两个检查器与分析器、陈述对照，合成结论 | PF-K | S04–S11 |
| 编译 | 展开、生成 C、本机编译链接，产出带清单的产物 | PF-C | Y01、Y03–Y05 |
| 运行 | 装载产物或 IR 解释执行，带输入，报告输出与退出原因 | PF-R | Y02、Y06 |
| Lake 构建 | 按锁定的依赖构建 Lake 工程的目标，含外部 C 库、脚本与子进程 | PF-C（工作区档） | W01–W08 |

用户层面的一次请求（“检查证明”“编译并运行”“构建工程”）是一个**复合作业**：父作业持有预算与唯一终态，子作业按依赖次序执行（检查请求 = 展开 → 导出 → 检查；编译并运行 = 编译 → 运行）。子作业的终态是父作业内部的事件，只有父作业的终态对外发布（J03）。

粒度（研究的推荐）：**一次用户请求一个父作业**；交互展开会话是一种长寿命作业，会话里的单个请求（取光标处目标、悬停）不是作业，而是会话内带取消令牌的请求；文件不是作业的单位。这与一份规划草案的探针（“作业等于一次检查请求，语言服务器只作增量编辑的加速，不作流程 4 的前提”）一致，与上游“每个打开的文件一个 worker”（调研报告）不同。理由：流程 4 要的是“在文档中运行证明作业、读带版本的诊断、超限时停止、保存明确的结果状态”（krino 范围页 :153），这些都以一次请求为单位；把会话当作业，终态就要等到会话关闭，停止键的语义也会含糊。

不做的事：J02 不定各种作业的语义；不定交互会话怎样取数（G08）；不定 Lake 工程的类别（W 域）。

**示例**

- 用户在文档的证明单元上按“检查证明”：父作业 `check#41` 带文档作用域、三个版本与预算；子作业 `elab`（PF-C）→ `export`（PF-C）→ `check`（PF-K）。`check` 的结果是检查结论与验收结论（S11）；父作业的终态 `completed`，类型化结果是检查记录（S10）。
- 用户编辑中：交互会话 `session#7` 一直在运行；光标移动产生“取目标”的请求，编辑使旧请求被取消（`RequestCancellationToken` 的 `cancelByEdit`，`Lean/Server/FileWorker.lean:607`，已核对（本地副本））；这些请求不各自发布终态，只返回带源版本的结果（G06）。
- 负例：把“展开完成”当作检查结论。展开作业的结果只有诊断与目标，类型上不含“接受/拒绝”，状态词汇也不同（I03、krino 范围页 :80「this is not an independent proof check」）。
- 负例：运行作业的结果里出现“返回 true”，被任何一层读成证明通过。运行结果的类型没有任何字段可以转成检查结论（Y07）。
- 退化：一个只有 `#eval` 的文件“检查”请求，导出闭包里没有定理；检查子作业照跑并给出“没有可检查的定理”的结论（S 域定措辞），父作业仍 `completed`。

**理论基础**

- **作业是带版本的请求。** kosmo 的 W14 与 krepi 的 AP04 都把作业定义成“带作用域、源版本、环境版本、设置版本、操作、输入与预算的请求”（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1136`；`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:357` 一段的 (a)）。krino 的作业是这一协议的一个使用者，不另造协议。
- **复合作业是一棵树，终态向上合成。** 父作业的结果由子作业的结果按固定规则合成（检查请求：任一前置子作业失败则父作业带“未进入检查”的原因完成或失败，见 J03 的合成表），这是有限状态的组合，可以穷举。
- **分阶段验收。** 展开、检查、编译、运行“各记自己的支持范围与测试结果，成功的含义不同”（krino 范围页 :74–:83）；作业种类按阶段切，是为了让每个阶段的结果在类型上分开。

**实际应用**

- **Lean 语言服务器**：每文件一个 worker、请求级取消，粒度是“文件 + 请求”（调研报告，已核实）。
- **Lean `lean` 命令行与 Lake**：一次 `lean Foo.lean` 是“展开一个文件”；Lake 把构建拆成按模块的任务（调研报告）。
- **Jupyter**：一次 `execute_request` 对应一次执行，内核是长寿命会话；状态 `busy/idle` 属会话（kosmo W14 一节已引）。
- **Isabelle/PIDE**：文档的每次编辑产生一个新版本，执行按版本调度，旧版本的执行被取消（凭通行资料，未核对）。
- **Bazel 的 action**：一次构建是一张 action 图，每个 action 有固定输入摘要与输出；父目标的成败由 action 合成（凭通行资料，未核对）。
- **Kernel Arena**：一次评测是“检查器 × 测试”的一格，结果分接受、拒绝、拒绝作答与出错（`results.json` 的 checkers 说明，已核实于事实核验）。

**接口与结果**

```rust
pub enum JobKind { Elaborate, Session, Export, Check, Compile, Run, LakeBuild }
pub struct JobRequest {
    pub id: JobId, pub parent: Option<JobId>, pub kind: JobKind,
    pub scope: Scope,                       // 文档、问题、单元；主机上是文件路径与“无文档”
    pub versions: Versions,                 // 源、环境、设置三个版本（kosmo 的 W02 的写法）
    pub snapshot: SnapshotRef,              // J08
    pub budget: Budget,                     // J05
    pub policy: Option<PolicyId>,           // 只有 Check 用（S09）
}
pub enum JobResult {                        // 各变体的内容由所在域定义
    Elaborated(ElabResult), Exported(SealedExport), Checked(CheckRecord),
    Compiled(ArtifactManifest), Ran(RunOutcome), Built(LakeBuildResult),
}
```

结果信封（每种作业都有）：作业标识、父作业、三个版本、终态、类型化结果、资源用量（墙钟、CPU、峰值匿名页与文件页、线程数）、截断标记（J07）与执行方式（J01 的 `enforcement`）。

**前置条件**

- kosmo 的 W14（作业客户端与版本化结果，0.1：主机作业层与协议桩；0.4：换 krepi Job 协议，`koine@5e653aa1:plans/kosmo-target-scope.md:732`）：krino 0.4 的证明区域经它提交作业（I05）。
- krepi AP04（Job 协议：请求、事件流与终态，0.2，`koine@5e653aa1:plans/krepi-target-codes.md:311`）。
- 本项目：G、S、Y、W 各域的结果类型；I01（行模式命令把作业种类暴露为命令）。

**工程要点**

- 作业种类是一个封闭的枚举，新增种类走 krino 的 ADR；结果变体与种类一一对应，类型上不能把 `Ran` 当 `Checked`。
- 0.1 的主机实现：作业层是一个单进程的调度器（Rust），子作业是它起的角色进程；交互会话在 0.1 用上游 `lean --server` 或前端 API（G08 选定），作为一个 `Session` 作业挂在调度器下。
- 与 kosmo 的 W14 对齐字段名与三个版本的写法，0.4 换 krepi 协议时 krino 的作业层只换后端（W14 一节写了同样的目标：`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1136`「以后换成 krepi 的 Job 协议，作业层不改」）。
- 规模（研究推算）：种类、请求与结果信封 1 个任务（2–3 个 PR）。

**验证方法**

- 主机（A1）：每种作业至少一个正例与一个负例（与 Z03 的语料共用）；类型层面的“不可转换”用编译期测试（试图把 `RunOutcome` 交给检查结论的接口应编译失败）。
- 复合作业的合成：按 J03 的合成表穷举子作业终态的组合，父作业恰有一个终态。
- 设备（0.4）：流程 4 的 krino 部分（Z10）在设备上跑通各种作业，收据随 krepi 0.8 门第 3 项（`koine@5e653aa1:plans/krepi-target-v0.8.md:55`）。

**版本落点**

0.1、0.4。0.1 定种类、粒度与主机实现；0.4 把作业经 kosmo 的 W14 与 krepi 的 Job 接到证明区域。照代码目录。补充：作业种类加“交互展开会话”（长寿作业），会话的终态是关闭、停止或失败；每个源版本的“展开完成”是带版本的结果（G05、G10），不是终态。

**风险**

- **粒度选错**：若流程 4 的设备实现最后选了“每文件一个长寿命 worker”（上游的做法），停止与终态的语义要重写。缓解：J02 把交互会话单列一种，流程 4 只用请求级作业。粒度按推荐默认“作业粒度”（一次用户请求一个父作业，交互展开会话单列为长寿作业），负责人已接受（krino 第 29 题，2026-12-08）。
- **复合作业与 krepi Job 的嵌套**：krepi 的 Job 是否支持父子作业与嵌套预算（KS06 的嵌套额度只讲并行额度）尚待 krepi 0.2 的 AP04 定稿；不支持时 krino 在一个 krepi Job 内自己调度子进程，预算整体计在父 Job 名下。

### J03 作业状态机与唯一终态

**功能描述**

J03 定每个作业的状态机：`queued → running → (cancel_requested) → 终态`，终态四种：`completed`、`failed`、`cancelled`、`resource_exhausted`，是吸收态；每个作业恰好发布一个终态；终态之后不再发布任何更新；取消、失败或陈旧的作业不再发布更新（krino 范围页 :69）。J03 另定：

- **完成与取消的竞态**：照 kosmo 的 B38（经 KD-180 告知 krepi；KD-180 为 OPEN，krepi 的 Job 契约未定），先受理者胜；取消先被受理的作业终于 `cancelled`，此后到达的完成报告、截止或强杀报告都不改变这一点，结果丢弃（`koine@5e653aa1:progress/projects/krepi-0.1.md:189` 的 KD-180；`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1172`）。
- **陈旧**：源、环境或设置的版本前进后，旧版本上的作业是陈旧的。研究的推荐是陈旧不设第五种终态，而由作业层对旧作业发出取消，终态 `cancelled`、原因 `Superseded`；它在被取消之前已经发出的中间结果仍只属于旧版本（G06）。理由：与 kosmo、krepi 的终态集合一致，不需要改两边的协议。
- **语义结局在结果里**：检查器拒绝、展开有错误、程序非零退出、Lake 构建失败，都是 `completed` 带相应的类型化结果；`failed` 只用于基础设施（worker 崩溃且不是被强杀、协议违规、角色违规、内部断言）；`resource_exhausted` 用于预算耗尽（CPU、墙钟、内存、输出之外的硬上限）。
- **复合作业的合成表**：父作业在所有子作业终态之后才发布自己的终态；子作业的 `cancelled`、`resource_exhausted`、`failed` 向上传播为父作业的同名终态（附子作业标识），子作业的 `completed` 带语义失败（如展开有错误使导出不能进行）时，父作业 `completed`，结果写“未进入检查：展开有错误”。

不做的事：不定终态的显示措辞（I03）；不定检查结论与验收结论的状态（S11）。

**示例**

- 正常：`check#41` 依次 `queued → running → completed`，结果是检查记录；记录里检查结论为“拒绝”，终态仍是 `completed`。
- 竞态：用户在检查子作业刚算完、结论尚未提交的瞬间按停止；取消先被受理，终态 `cancelled`，已算出的结论丢弃，**不提交**到文档（J09 不会收到这份结论）。若提交先被受理（结论已入文档），之后的取消回报“已是终态”。
- 陈旧：源版本从 12 变 13，`check#41`（版本 12）被作业层取消，终态 `cancelled`（`Superseded`）；kosmo 的视图不会把版本 12 的诊断标在版本 13 的输入上（G06、kosmo 的 W14）。
- 负例：一个 worker 在终态之后又送来一条诊断；作业层丢弃，并计入“迟到消息”计数（测试用）。
- 负例：展开因 `maxHeartbeats` 耗尽而报错。这是展开的语义结果（一条诊断），终态 `completed`，不是 `resource_exhausted`（J05 解释两者的区别）。
- 负例：PF-K 子作业的检查器进程因栈溢出崩溃；终态 `failed`（原因“检查器崩溃”），不是“拒绝”；记录写明，验收不满足（S11）。

**理论基础**

- **吸收态与唯一终态**：状态机的终态是吸收态；“恰好一个终态”是一条安全性质（至多一个）加一条活性性质（终会有一个，在 worker 被强杀时由作业层合成）。kosmo 的 W14 已写出同一状态机（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1147`「唯一终态的状态机：`queued → running → completed / failed / cancelled / resource_exhausted`，终态是吸收态」）。
- **终态映射是有限函数**：终态由（结果种类、取消状态、截止是否已到、是否被强杀）决定，定义域是有限集，可以穷举（同上节：「组合数在几十个量级」）。krino 的复合作业把它扩成树上的合成，状态数仍是有限的。
- **取消与失效分开**：LSP 把 `RequestCancelled` 与 `ContentModified` 分成两个错误码（kosmo W14 一节已引）；krino 把“用户停止”与“被新版本取代”记为同一终态的两种原因，而不是两种终态。
- **结论只发布一次**：检查结论的提交是有副作用的动作，只能在父作业确定走向 `completed` 之后、终态发布之前做，且与取消竞争；这是“提交即终态”的两阶段写法。

**实际应用**

- **kosmo 的 W14**：同一状态机与 B38 的竞态规则，主机上做有界穷举（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1188`）。
- **krepi 的 AP04、AP05**：五类事件流、取消与终态留保留容量，取消的四个时刻（取消确认、停止发布、最后一个 worker 停止、资源可复用，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:407` 一节）。
- **LSP**：被取消的请求仍必须应答（krepi AP04 一节已核对 [R17]）。
- **Jupyter**：`execute_reply` 的 `aborted` 状态已弃用，含糊的终态被去掉（kosmo W14 一节已引）。
- **竞赛评测平台**：判题结果把“答案错误”与“超时”“超内存”“运行错误”“评测机错误”分开，后者不算选手错（凭通行资料，未核对）；krino 的“资源错误不是未通过”同此。

**接口与结果**

```rust
pub enum State { Queued, Running, CancelRequested, Terminal(Terminal) }
pub enum Terminal { Completed, Failed(FailReason), Cancelled(CancelReason), ResourceExhausted(Resource) }
pub enum CancelReason { UserStop, Superseded, ParentCancelled, SessionClosed }
pub enum Resource { CpuTime, WallClock, Memory, Threads, Output }
pub fn step(s: State, e: Event) -> (State, Vec<Effect>);          // 纯函数，可穷举
pub fn compose(children: &[Terminal], results: &[ResultSummary]) -> Terminal;  // 复合作业的合成
```

不变量：(1) 每个作业恰一个 `Terminal`；(2) 终态之后 `step` 只产生 `Effect::Drop`；(3) `CancelRequested` 之后不出现 `Completed`；(4) 检查结论的提交（`Effect::Submit`）至多一次，且只在走向 `Completed` 的路径上；(5) 父作业的终态晚于全部子作业的终态。

**前置条件**

- kosmo 的 W14 的状态机与 B38（负责人 2026-11-09 已定，kosmo）。
- krepi 的 Job 契约（`krepi/0.1/F06/T00`，尚未在 krepi@77b1360 中落成文档；kosmo B38 已经 KD-180 告知 krepi，KD-180 为 OPEN，竞态规则由 krepi 的 Job 契约定）、AP04（0.2）、AP05（0.2、0.5）。
- 本项目：J02（种类与复合作业）、J09（提交的时机）、S11（语义结论的状态）。

**工程要点**

- 按“纯核心加外壳”写：`step` 与 `compose` 不碰进程、时钟与 IO，测试经可控后端安排事件次序，不用墙钟（kosmo 的护栏 8 的同一做法）。
- 父作业持有一个“提交闸”：检查子作业的结论先交给父作业，父作业在同一个状态转移里决定“提交并终于 completed”还是“已取消、丢弃”，避免结论提交与取消交错。
- 迟到消息计数与终态的保留容量：终态与取消确认走与数据分开的通道（J07）。
- 规模（研究推算）：状态机、合成与穷举测试 1 个任务（2–3 个 PR）。

**验证方法**

- 主机（A1）：有界穷举：作业数、子作业深度、事件种类（完成、取消、截止、强杀、迟到消息、版本前进）与到达次序的范围冻结在开工记录，穷举全部交错，断言五条不变量；结果与 kosmo 的 W14 的穷举表逐行对照（同一事件序列，终态相同）。
- 与 krepi 的一致性：kosmo 研究建议的“协议向量交换”（krepi 发布带期望终态的事件轨迹，按 SHA 固定，消费方重放，`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1189`）同样适用于 krino；krino 0.4 重放 krepi 的轨迹。
- 设备（0.4）：流程 4 的“超限时停止”“结果状态明确”两步（Z10）。

**版本落点**

0.1、0.4。0.1 交纯核心、主机实现与穷举；0.4 对齐 krepi 0.8 时的 Job 契约并重放向量。照代码目录。

**风险**

- **krepi 的终态集合与竞态规则改变**：krepi 0.2 的 AP04 若取与 KD-180 不同的规则，krino 与 kosmo 都要改；缓解是两边都按纯核心写，只换转换表。
- **陈旧不设终态**：若 kosmo 或 krepi 要求区分“陈旧”与“用户取消”的终态，`CancelReason` 要升为终态；现按推荐默认“被新版本取代的作业”（`cancelled`，原因 Superseded，不新设终态），负责人已接受（krino 第 29 题），以后可逐条否决。
- **复合作业的部分结果**：导出成功、检查被取消时，封存的导出是否保留（供重试）由 S03 定；J03 只保证不提交结论。

### J04 取消、强杀与停止

**功能描述**

J04 定 krino 的作业怎样停下来：先请求取消，超过宽限期仍未停下则结束 worker（krino 范围页 :69「stop first requests cancellation and ends the isolated worker when the job exceeds its limit」）。它要把这一规则落到 Lean 的实际机制上，并说明哪些计算根本不能协作取消。

1. **协作取消。** Lean 的展开取消是协作式的：`IO.CancelToken` 存在线程局部变量里，`check_interrupted()` 在热路径上检查并抛出（`src/runtime/interrupt.cpp:78`–`:107`，已核对（本地副本））；语言服务器另有按请求的取消令牌，分“被 `$/cancelRequest` 取消”与“被编辑取消”两种（`src/Lean/Server/RequestCancellation.lean:17`–`:40`，已核对（本地副本））。krino 的 PF-C worker 收到取消请求时设置令牌。
2. **不能协作取消的计算。** 不经检查点的原生代码取消不了：长时间的内核检查、编译后程序里的用户循环、`#eval` 里调用的原生代码、C 编译器与链接器、两个检查器（con-ron、`leanchecker`）本身，都只能杀进程（调研报告的推断，由机制推出）。所以 krino 对 PF-R 与 PF-K 的取消，宽限期之后一律强杀；PF-C 先协作、后强杀。
3. **强杀整棵进程树。** Lake 构建与 `leanc` 会起子进程（`lean`、`clang`、`ld.lld`、Lake 脚本调用的 `git`、`tar`）；强杀要整组终止，不留孤儿。Lean 自己的 `IO.Process` 在子进程以 `setsid` 起时用 `killpg(pid, SIGKILL)`（`src/runtime/process.cpp:392`–`:396`，已核对（本地副本））；krepi 一侧是 KO03 的整组终止与强杀。
4. **被强杀的 worker 不复用。** 强制停止之后不再使用可能损坏的进程状态（krepi AP05 一节引的协同设计原则：`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:407` 一节的“理论基础”）；交互展开会话的 worker 被强杀后由作业层重建，会话的增量状态丢失，界面要如实告知（kosmo 的 C11）。
5. **四个时刻。** 取消的计时按 krepi AP05 研究推荐的四个时刻上报：取消确认、停止发布、最后一个 worker 停止、资源可复用；主机上同样记这四个时刻，作 Z02 的时延测量（数值不预设）。
6. **与停止控制对接。** 行模式下 Ctrl-C 与 `stop` 命令（I10）、设备上区域内的停止与全局停止（kosmo 的 C11、H05）都落到本代码的同一入口：按作业取消或按会话取消（krepi AP04 的 (g)）。

不做的事：J04 不实现强杀（krepi 的 AP05、KO03）；不做停止的界面（I10、kosmo 的 C11、H05）。

**示例**

- 展开一个陷入 `simp` 循环的定理：用户按停止，作业层设置取消令牌；`simp` 在下一个检查点抛出 `interrupted`，worker 报“已停止”，终态 `cancelled`（`UserStop`），四个时刻都在宽限期内。
- 编译出的程序 `main := loop` 在 PF-R 里运行：没有检查点，宽限期一到 worker 被强杀，终态 `cancelled`，标注“被强杀”（KD-180 中 kosmo 请 krepi 考虑的标注，krepi 未定）。
- Lake 构建中途停止：`lake` 与它起的三个 `lean` 进程、一个 `clang` 进程整组被杀；作业层核对进程组为空后才报“最后一个 worker 停止”。
- 负例：worker 回报“取消已接收”，作业层就宣布已停止。不允许：`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:407` 一节引的协同设计原文「返回“取消已接收”不能冒充计算已经停止」；“已停止”只在第三个时刻之后报。
- 负例：检查子作业被取消时两个检查器都已接受、结论尚未提交；结论丢弃，不提交（J03 的竞态规则）。
- 退化：取消一个仍在排队的作业，直接终于 `cancelled`，没有 worker 要停。

**理论基础**

- **先协作、限时、后强制。** 协作取消及时但依赖被取消一方配合；非协作取消靠进程边界，不依赖配合但只能整体销毁（krepi AP05 一节的“理论基础”）。Erlang/OTP 的子进程关闭是同一模式：先发退出信号，限时内没有确认就无条件终止，缺省 5000 毫秒（krepi AP05 一节，标“已核对”）。
- **心跳不是取消。** Lean 的 `maxHeartbeats` 是确定性的计算上限（按分配次数计，用户面的数是内部计数的千分之一，`src/Lean/Util/Heartbeats.lean:24`–`:26`，已核对（本地副本）），超出时展开报错；它是可复现的“逻辑预算”，不是停止机制（J05）。
- **安全点。** 协作取消只在安全点生效，安全点之间的最长间隔决定协作取消的时延上界；内核检查与原生代码里没有安全点，所以时延上界只能由宽限期给出。

**实际应用**

- **VS Code Lean 扩展与语言服务器**：编辑时旧请求 `cancelByEdit`（`src/Lean/Server/FileWorker.lean:607`，已核对（本地副本））；“Restart File”整体重启 worker（凭通行资料，未核对）。
- **Lean 4 web editor**：服务端运行语言服务器，长时间计算的处理方式未核对。
- **Isabelle/jEdit**：编辑使旧版本的执行被中断（凭通行资料，未核对）。
- **Jupyter**：中断内核经 control 通道送达，卡死的内核只能重启（krepi AP05 一节，已核对 [R15]）。
- **kosmo 的 C11**：区域内的停止分两段，状态显示“运行中 → 正在停止 → 终态之一”（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:984`–`:985`）。
- **竞赛评测平台**：超时即杀，不尝试协作停止（凭通行资料，未核对）。

**接口与结果**

```rust
pub enum CancelScope { Job(JobId), Session(SessionId) }
pub struct CancelReceipt { pub accepted: usize, pub already_terminal: usize }   // 不等终态，幂等
pub enum StopMode { Cooperative { grace: Duration }, KillOnly }               // PF-C 取前者，PF-R、PF-K 取后者（grace 仍用于收尾）
pub struct StopTimeline { pub acked: Instant, pub publishing_stopped: Option<Instant>,
                          pub last_worker_stopped: Option<Instant>, pub reusable: Option<Instant>,
                          pub killed: bool }
```

结果：作业的终态带 `CancelReason` 与 `StopTimeline`；记录里写“被强杀”与四个时刻（主机上写“主机时刻”）。

**前置条件**

- krepi：AP05（取消、强制停止与 worker 回收，0.2、0.5，`koine@5e653aa1:plans/krepi-target-codes.md:312`）、AP04 的按会话取消、KO03（整组终止与强杀，0.2）、KO10（受限停止 capability，0.2）；krepi 0.4 门第 1 项「Python 与 Lean 首个样例在 Pi 5 上经 Job 运行，可取消、可强杀，有内存画像」（`koine@5e653aa1:plans/krepi-target-v0.4.md:45`）。
- kosmo：C11（区域内的停止控件，0.4）、H05（全局停止的呈现）。
- 本项目：J03（终态与竞态）、I10（停止控制）、E07（栈溢出与故障上报：被信号杀死与崩溃要可区分）。

**工程要点**

- **主机（0.1）**：每个角色进程以新进程组起（`setsid`），强杀用 `killpg(SIGKILL)`；协作取消经 worker 的控制管道送一条消息，worker 设置 `IO.CancelToken`。PF-C 若用上游 `lean --server`，取消经 LSP 的 `$/cancelRequest`；若用前端 API（G08），由 krino 的 Lean 侧驱动程序持令牌。
- **L0 程序的取消（0.2）**：krepi 0.4 的首样例要求“可取消”。L0 程序是主机交叉编译的原生可执行文件，没有 Lean 的展开器，`IO.CancelToken` 不会被外部设置；要协作取消，样例要经 `@[extern]` 读 krepi worker 接口的“取消标志”（krepi KD-328 所说的“读取消标志”一项，`koine@5e653aa1:progress/projects/krepi-0.1.md:242`）。研究的推荐：0.2 的样例集至少含一个“协作取消”样例（经这一 FFI 读标志）与一个“只能强杀”样例（死循环），二者的终态与时刻分别登记。
- **宽限期**：按角色设，不设全局一个数；数值后定（Z02）。
- **规模（研究推算）**：0.1 的主机取消与时刻 1 个任务（2–3 个 PR）；0.2 的样例与 FFI 读标志并入 J10 的任务。

**验证方法**

- 主机（A1）：死循环、`simp` 循环、输出洪泛、内存增长四类夹具，各重复若干次（照 krepi 0.1 的“20 次”写法，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:407` 一节的工程要点）：终态正确、进程组为空、主机内存与句柄回到基线；与 J03 的穷举共用事件模型。
- 0.2：krepi 0.4 门第 1 项的收据由 krepi 产生，krino 只引用；krino 交样例与期望（J10）。
- 设备（0.4）：流程 4 的“超限时停止、界面保持可编辑”（Z10）。

**版本落点**

0.1：主机部分；0.2：经 krepi Job 部分（L0 样例的取消与强杀）；0.4：设备部分（三类 worker）。照代码目录。

**风险**

- **协作取消在设备上的时延不可承诺**：0.4 之前没有设备数据（kosmo W14 一节的同一风险，`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1199`）。
- **检查器被强杀的频度**：大闭包上官方内核单线程、耗时长（Kernel Arena 的 mathlib 一项官方内核 2234.4 s，事实核验，已核实），停止只能强杀，用户等待的是宽限期而不是检查点；界面要说明“检查器不可中断，将强制结束”。
- **L0 样例的协作取消依赖 krepi 的 C 头文件**：worker 接口的 C 头文件随 krepi AP07 在 0.4（`koine@5e653aa1:plans/krepi-target-codes.md:314`）；若晚到，krino 0.2 的样例只有“只能强杀”一种，krepi 0.4 门第 1 项的“可取消”要由 krepi 读作“经 Job 取消，宽限后强杀”。

### J05 预算与额度

**功能描述**

J05 定一个 krino 作业的资源预算从哪里来、怎样分给子作业与子进程、怎样映射到 Lean 与检查器的入口。规则：

- **预算取自父作用域。** 作业的预算由提交它的作用域（文档的问题、编程工作区、行模式的会话）给出，不超过父作用域的余额；预算的五个量照 krepi AP06：累计 CPU 时间、周期额度、并行上限、已提交页与内存上限、墙钟截止，分别记账、互不替代（`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:465`）。krino 另加一项“输出上限”（J07）。
- **子进程继承预算并减权。** PF-C 起的子编译器、链接器与构建脚本继承同一预算、权利更少（krino 范围页 :87–:89）；在 krepi 上，资源作用域是进程树里的一棵配额子树（krepi KO17 的推荐，`koine@5e653aa1:docs/research/krepi-target/ko-objects-capabilities.md:1074`），子进程天然在同一棵子树里。
- **并行度不读硬件。** Lean 的任务管理器在没有 `LEAN_NUM_THREADS` 时取硬件并发数（`src/runtime/object.cpp:1106`–`:1113`，已核对（本地副本））；krino 必须总是显式设置它，取“允许的 CPU 集合与 Job 并行额度中较小的一个”（krepi KS13 的定义，`koine@5e653aa1:docs/research/krepi-target/ks-scheduling-time.md:845`）。检查器的线程数同样作为预算的一部分并写进记录（调研报告）。
- **`--memory` 是软上限。** Lean 的 `--memory` 靠轮询：先查 `getrusage` 的峰值 RSS，再读 `/proc/self/statm`（`src/runtime/memory.cpp:139`–`:150`，已核对（本地副本））。krino 把它设在硬上限之下，让展开在被杀之前以“内存不足”的异常体面结束；但它量的是 RSS（含驻留的文件页），与 krepi 的“已提交页”口径不同，换算见 J06。
- **`maxHeartbeats` 不是资源预算。** 它是确定性的逻辑上限，会改变展开的结果（超出即报错），用户在源文件里用 `set_option maxHeartbeats` 设置；研究的推荐是：J05 不从资源预算推出它、不覆盖用户的设置，只把作业实际生效的值记进设置版本（J08）与检查记录（S10）。研究时代码目录草稿的内容一列把它列为“映射”的一项，本文读作“记录其值”，研究复核时草稿已照此改（见[共用约定页](../krino-target-foundations.md#各研究之间的分歧及其读法)）。
- **栈是地址空间，不是内存。** 每线程默认 1 GiB 栈（`src/runtime/thread.cpp:24`–`:30`，已核对（本地副本）），可用 `LEAN_STACK_SIZE_KB` 改（同文件 :155）；它占虚拟地址，按需提交时不占物理内存。J05 只记它，地址空间与按需提交的要求在 E06、E18。

不做的事：J05 不实现记账与强制（krepi AP06、KS03、KO17）；不定数值（J06、Z02）。

**示例**

- 文档里的一个问题有 2 核、3 GiB 的额度，其中 Python 作业正用 1 核、1 GiB；用户提交检查请求，作业层给它 1 核、2 GiB：PF-C 子作业 `LEAN_NUM_THREADS=1`、`--memory` 设为测量换算出的软上限；PF-K 子作业的 con-ron 线程数 1。
- Lake 构建：`lake` 起三个 `lean` 进程并行编译模块；三个进程同在作业的资源作用域里，总和受同一上限约束，而不是每个各拿一份（KS13 的“子进程的预算继承”）。
- 负例：一个作业没有设 `LEAN_NUM_THREADS`，在 4 核板上起了 4 个工作线程，抢走 CAS 作业的核。作业层在启动 worker 前断言这一变量已设，没有就拒绝启动（`failed`，内部错误），并作为测试。
- 负例：把 `maxHeartbeats` 按“剩余 CPU 时间”动态调低，使同一文件在负载重时报错、负载轻时通过。不允许：同一源、同一设置版本的展开结果必须与负载无关。
- 退化：父作用域余额不足以启动最小的 PF-K（检查器的内存下限），作业在排队阶段就终于 `resource_exhausted`（`Memory`），不启动检查器。

**理论基础**

- **层级配额**：资源按树切分，子节点之和不超过父节点（cgroup v2 的层级模型、krepi KO17 的配额子树）；嵌套并行时库内线程池的大小取所获额度，不取 `available_parallelism()`（krepi KS06 的规则，`koine@5e653aa1:docs/research/krepi-target/ks-scheduling-time.md:462`）。
- **确定性预算与资源预算分开**：`maxHeartbeats` 让展开的成败可复现，是源的语义的一部分；CPU、内存、墙钟是环境的约束，只能让作业以资源错误结束，不能改变语义结论。把二者混用会让同一证明的检查记录随负载而变。
- **软上限在硬上限之下**：软上限给应用一个体面退出的机会（Lean 的 `memory_exception`），硬上限由系统执行；二者之间的差额要覆盖轮询间隔内的增长（`LEAN_CHECK_MEM_THRESHOLD` 次分配检查一次，同文件 :141–:143）。

**实际应用**

- **Lean 自身**：`--threads`、`--memory`、`--timeout`、`--tstack` 等命令行选项（`src/util/shell.cpp:167`–`:182`，已核对（本地副本）；调研报告）；`maxHeartbeats` 与 `maxRecDepth`（调研报告）。
- **Kernel Arena**：检查器以固定线程数运行（arena 用 4 线程，调研报告），结果记时间与最大常驻内存（事实核验）。
- **Mathlib CI**：构建在固定规格的机器上，长时间的证明靠 `maxHeartbeats` 限制（凭通行资料，未核对）。
- **systemd 与 cgroup v2**：`systemd-run -p MemoryMax= -p CPUQuota=` 在 Linux 上给一组进程设上限；调研报告用它在 16 GB 板上模拟 4/8 GB（已核实于调研报告，具体选项语义未核对）。
- **竞赛评测平台**：按题给时间与内存上限，超出判 TLE/MLE（凭通行资料，未核对）。

**接口与结果**

```rust
pub struct Budget {
    pub cpu_time: Option<Duration>, pub cpu_rate: Option<Ratio>,   // 累计 CPU 与周期额度
    pub parallelism: u16,                                           // 并行上限；必填
    pub committed_pages: ByteSize, pub memory_soft: Option<ByteSize>, // 硬上限与 --memory 软上限（J06 换算）
    pub deadline: Option<Deadline>, pub output: OutputLimits,       // 墙钟与 J07
}
pub struct LeanKnobs { pub num_threads: u16, pub memory_mb: Option<u64>, pub stack_kb: Option<u64> }
pub fn split(parent: &Budget, kind: JobKind, profile: &MemoryProfile) -> Result<Budget, Insufficient>;
pub fn knobs(b: &Budget) -> LeanKnobs;                              // 不含 maxHeartbeats
```

结果：每个作业记录授予的预算、实际用量（墙钟、CPU、峰值匿名页、峰值 RSS、线程数）与生效的 Lean 入口值；资源错误写哪一个量耗尽。

**前置条件**

- krepi：AP06（Job 的预算、记账与内存上限，0.2、0.6）、AP07（并行 Job 与嵌套额度，0.4）、KO17（资源作用域与耗尽规则，0.2）、KS03（跨核记账与 Job 预算的汇总，0.3）、KS06（并行 Job 的预算语义与嵌套额度，0.4）、KS13（语言运行时与工具链的并行度和预算继承，0.8）。代码与落点见 `koine@5e653aa1:plans/krepi-target-codes.md:31`、`:109`、`:112`、`:119`、`:313`、`:314`。
- 本项目：J06（内存数值）、J07（输出）、E06（线程与栈）、E08（`--memory` 的用量轮询在 krepi 上的来源）。

**工程要点**

- **主机（0.1）**：用 cgroup v2（经 `systemd-run --user --scope` 或直接写 cgroupfs）给每个作业一个作用域，设 `memory.max`、`cpu.max`、`pids.max`；没有 cgroup 时退回 `setrlimit`（CPU 时间、文件大小），并在记录里写“主机预算未强制内存”。不用 `RLIMIT_AS`：1 GiB 线程栈与 `.olean` 的大映射会让它误杀（推断，依 thread.cpp 与 module.cpp）。
- **`--memory` 在 krepi 上会静默失效**：`check_memory` 在 `get_current_rss()` 返回 0 时直接返回、不抛异常（`src/runtime/memory.cpp:149`，已核对（本地副本））；krepi 上没有 `/proc/self/statm` 时它读到 0，软上限就形同虚设。研究的推荐：E08 给出用量查询的替代，在此之前 krino 在设备上只依靠 krepi 的硬上限，记录写“软上限不可用”。
- **检查器的内存下限**：PF-K 的两个检查器各有一个启动所需的最小内存（随闭包大小增长）；作业层在排队阶段据 J06 的画像判断能否启动，不能就早退，免得启动后被杀。
- **规模（研究推算）**：预算结构、切分与 Lean 入口映射 1 个任务（2–3 个 PR）；0.2、0.4 的映射并入 J10。

**验证方法**

- 主机（A1）：切分函数的性质测试（子之和不超父、并行度必填、不出现 `maxHeartbeats` 字段）；`LEAN_NUM_THREADS` 缺失的负例；cgroup 下的超内存夹具终于 `resource_exhausted`（`Memory`），且检查结论字段为空。
- 0.2：L0 样例在 krepi 上以 1、2、4 的并行额度运行，读到的并行度等于额度（与 krepi KS06、AP07 的验收对照）。
- 设备（0.4）：krepi KS13 的子进程预算继承在 Lake 构建上的收据由 krepi 给出，krino 引用。

**版本落点**

0.1：主机部分；0.2：首样例部分；0.4：设备部分。照代码目录。本代码的映射是 `LEAN_NUM_THREADS` 与 `--memory`；`maxHeartbeats` 只记录、不由预算推出（研究复核时代码目录草稿的内容一列已照此写）。补充 krepi LG-QB12：构建工具的默认并行度取“Job 并行额度”与“可用内存 ÷ 每作业 2 GB”中的小者（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1202`），J05 的并行度映射照此加内存除数，2 GB 的数在 Z01 测量后换成实测值。

**风险**

- **`maxHeartbeats` 的读法与代码目录不一致**：代码目录写“`LEAN_NUM_THREADS`、`--memory`、`maxHeartbeats` 的映射”；本文推荐 `maxHeartbeats` 只记录、不映射。若按字面映射，会破坏检查记录的可复现性（共用约定的分歧一节已按此读）。
- **口径不一**：Lean 的软上限量 RSS，krepi 的上限量已提交页；不换算就会出现“软上限从不触发”或“过早触发”。缓解在 J06。
- **嵌套并行的分配**：PF-C 内部的 `Elab.async` 并行展开与 Lake 的多进程并行都要从同一并行额度里分，分法由测量定（J12）。

### J06 内存预算来自实测

**功能描述**

J06 把测量结果换算成作业的内存预算：`krino@cfb0019:docs/scope.md:140`–`:142`「Memory budgets are set from measurements on real samples; the proof compiler never gets the board's whole nominal memory.」负责人已定（krino 第 8 题，2026-12-08）0.1 在 Pi 5 8 GB 实测，各版的门不依赖整库 Mathlib，实测之后再议 CM5 16 GB。J06 定三件事：

1. **画像的口径**：每种作业的内存画像把文件页（`.olean` 映射、可共享、可回收）与匿名页（展开与检查真正分配的内存）分开记，另记峰值 RSS 与 PSS（调研报告）。理由：`.olean` 按提示地址映射为私有可写映射（`MAP_PRIVATE|MAP_FIXED_NOREPLACE`，事实核验，已核实），未写的页是文件页、可在进程间共享；常见的“几个 GB”大多是这类页（调研报告的读法，推断）。
2. **换算**：从冻结样例的测量得到每种作业的预算。研究草拟的换算（数值全部后定，系数在测量前预先登记，Z02）：
   - 硬上限（已提交页）`A_kind = P_high(匿名页峰值) × (1 + m)`，`P_high` 取冻结样例集中的高分位，`m` 是预登记的余量；
   - Lean 的 `--memory` 软上限 `S_kind = A_kind + F_kind`，`F_kind` 是同一样例的驻留文件页峰值（因为 `--memory` 量的是 RSS，J05）；
   - 证明作业在整机中的份额 `P_proof ≤ 板载内存 − R_系统 − R_界面 − R_并行作业`，各项保留量来自 krepi 与 kosmo 的画像；任何时候都不取板载标称内存。
3. **退回路径的代价**：`.olean` 放不下提示地址时退回 `malloc` 加读入加指针修正，不是致命错误，但内存按进程私有、装载变慢（事实核验，已核实）。在 39 位用户地址空间上大多数模块会走退回路径（调研报告，推断），匿名页显著增大。所以 J06 的每个设备画像都要注明走的是映射还是退回路径；krepi 的 KM02（地址空间布局，取值在 0.8）到位之前，设备上的预算按退回路径定。

不做的事：J06 不定测量方法（Z01）；不定整机的时延与存储预算（Z02）；不实现内存上限（krepi AP06、KM16）。

**示例**

- 参考板（负责人已定，krino 第 28 题，2026-12-08）：Pi 5 整板主测，CM5 8 GB 加 CM5IO 复测（与产品同模块作对照），都跑 Raspberry Pi OS；画像的 `board` 一栏照实写。Pi 5 8 GB、Raspberry Pi OS、`kernel_2712`（16 KiB 页、47 位）：只导入 `Init` 与 `Std` 的冻结样例，PF-C 展开的匿名页峰值与文件页峰值分开登记；同一样例在 `kernel8`（39 位）上再测一次，匿名页的差值就是退回路径的代价（Z01 的地址空间对照）。
- 检查请求的画像：con-ron 与官方内核在同一导出上的峰值分别登记。参照量级：Kernel Arena 上官方内核检查 Lean 核心库 init 约 0.58 GiB、std 约 0.92 GiB（amd64，调研报告，已核实），con-ron 的内存约为官方内核的四到八成（事实核验，已核实）；设备上的绝对值未知。
- 负例：照“8 GB 板，留 2 GB 给系统”给证明作业 6 GB。不允许：份额必须由画像推出，系统、界面与并行作业的保留量各有出处。
- 负例：把映射了 3 GB `.olean` 的 PF-C 作业的峰值 RSS 当作它的内存需求，给每个并行的 PF-C 作业各 3 GB。共享的文件页只算一次（整机预算表里），不计入每个作业的已提交页上限。
- 退化：某个冻结样例在 8 GB 上无论如何放不下（例如整库 `import Mathlib`，社区维护者 2025 年 10 月的说法是“8 GB of RAM were not enough to reliably do import Mathlib”，事实核验的更正：带时间引用，不当现状）。它不进门的分母（负责人第 8 题），画像登记为“超出 8 GB 档”，作为 CM5 16 GB 讨论的输入（Z13）。

**理论基础**

- **工作集与共享页**：进程的内存需求是匿名工作集加上不能被回收的文件页；共享的只读文件页按 PSS 分摊（调研报告的工具与口径）。
- **统计上界**：预算取样例分布的高分位加余量，而不是平均值；余量与分位在测量前登记，防止看到数据之后挑阈值（Z02 的“先测量后定数，阈值预先登记”）。
- **退化路径要计价**：系统在压力下走的退回路径（`malloc` 加修正）改变了内存的性质（私有、不可共享），预算必须按最坏可能走的路径定，否则设备上的“首个大导入”会越界。

**实际应用**

- **Lean 社区的经验**：只导入 `Mathlib.Data.Set.Basic` 的文件 861 MiB；依赖 Mathlib 的文件约 6 GB，第二个同样导入的文件不翻倍（共享 `.olean` 页）；零拷贝 mmap 使导入 Mathlib 的分配从 4.6 GB 降到 243 MB（调研报告的表，标注照录：前两条已核实原帖，后一条检索摘要）。
- **krepi 的验收写法**：语言运行时的内存画像要把文件页与匿名页分开（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:931`，调研报告已引）；KM24 的首样例内存画像在 0.4（`koine@5e653aa1:plans/krepi-target-codes.md:99`）。
- **Kernel Arena**：每个检查器在每个语料上记最大常驻内存（事实核验）。
- **cgroup v2 的内存记账**：页缓存计入所属 cgroup（凭通行资料，未核对），这是主机模拟时文件页会被算进作业上限的原因，主机预算要据此调整。
- **Android 的低内存终止**：按进程的优先级与 PSS 回收（凭通行资料，未核对）；krino 的“份额不取标称内存”同理。

**接口与结果**

```rust
pub struct MemoryProfile {
    pub sample: SampleId, pub job: JobKind, pub board: BoardClass,     // Pi5_8G（主测）、CM5_8G_CM5IO（复测，第 28 题）、Pi5_8G_simulated ……
    pub kernel_va_bits: u8, pub olean_path: MapPath,                   // Mapped | Fallback
    pub anon_peak: ByteSize, pub file_peak: ByteSize, pub rss_peak: ByteSize, pub pss_peak: ByteSize,
    pub threads: u16, pub wall: Duration, pub cpu: Duration,
    pub method: MeasurementRef,                                        // Z01 的方法与原始日志的 SHA-256
}
pub struct BudgetTable { pub version: u32, pub margin: Ratio, pub quantile: Quantile,
                         pub rows: Vec<(JobKind, SampleClass, ByteSize /*A*/, ByteSize /*S*/)> }
```

结果：一张带版本的预算表，每行可追到画像与测量记录；作业的预算由表查出（J05 的 `split`），表的版本写进作业记录。

**前置条件**

- 负责人已定（krino 第 8 题，2026-12-08）。
- 本项目：Z01（测量方法：工具链与前端、Mathlib 与构建、检查器闭包与地址空间对照四组测量项）、Z02（阈值预登记）、W13（冻结工程集）、E09（映射与退回路径）。
- krepi：KM24（内存画像，0.4、0.6、0.8）、KM16（内存耗尽的处理与保留量）、KM02（地址空间，0.8 定取值，`koine@5e653aa1:plans/krepi-target-codes.md:558`）、AP06 的五个量。krepi 0.4 门第 1 项要求首样例“有内存画像”（`koine@5e653aa1:plans/krepi-target-v0.4.md:45`）。

**工程要点**

- **0.1**：在 Pi 5 8 GB 的 Linux 上取参考画像，并在 CM5 8 GB 加 CM5IO 上复测（负责人已定，krino 第 28 题；Z01 执行），产出第一版预算表；主机（开发机）上的数字不外推到 A76 与 8 GB（规划草案的风险理由，推断）。表中每行注明“Linux 参考，非 krepi 设备”。
- **0.2**：L0 首样例（原生小程序）的画像：主要是运行库、mimalloc 与程序自身；交 krepi KM24 作首样例画像的输入，krepi 在板上复验。
- **0.3、0.4**：设备上的画像，按映射或退回路径分别登记；0.4 的表进入 krepi 0.8 的流程 4。
- 测量是重任务：在共享主机上做时经本机的锁脚本；Pi 本机上运行不经锁（调研报告的推断）。
- **规模（研究推算）**：0.1 的换算与预算表 1 个任务（M，与 Z01 的测量任务相邻）；之后各版每版约 1 个 PR 更新表。

**验证方法**

- 换算的单元测试：给定画像，表的每一行可重算；余量与分位改变时表的版本必须改变。
- 回放：用画像中的样例在主机 cgroup 中按表的上限运行，断言不越界（A1，主机）；在 Pi 5 上重跑一次，断言 `resource_exhausted` 的比例不超过预登记值。
- 负例：把文件页计入每作业上限的错误换算，在多作业并行的夹具中会过早耗尽，测试要能区分。

**版本落点**

0.1：Pi 5 8 GB 参考部分；0.2：首样例画像部分；0.3：退回路径的设备画像部分；0.4：设备部分（0.3 的部分名这样写的理由：krepi KM02 的地址空间在 0.8 才重定，0.3 的设备画像几乎必然走 `.olean` 的 `malloc` 退回路径，数字不作 0.4 的预算，0.4 重测）。前置条件补充：krepi 的内存耗尽规则 Q-049（`koine@5e653aa1:plans/krepi-target-v0.2.md:90`）决定首样例超限时的结局；文件后备页的记账（KO-QB14）决定“文件页只算一次”能否成立，经 Z14 首批提请。

**风险**

- **0.3 的设备画像不具代表性**：krino 0.3 配 krepi 0.7，而 KM02 的取值在 krepi 0.8（研究时已列为对负责人决定的疑问，见共用约定）；0.3 的画像几乎必然走退回路径，数字只能作“上界”，不能作 0.4 的预算。缓解：0.3 的表注明路径，0.4 重测。
- **口径对不上 krepi**：krepi 上文件后备页记在哪一项由 KO-QB14 定（`koine@5e653aa1:docs/research/krepi-target/ko-objects-capabilities.md:1074`），若文件页被记入每进程的已提交页，J06 的“文件页只算一次”就不成立，并行的语言服务器 worker 会过早耗尽。经 Z14 提请 krepi 在 0.2 实例化时考虑。
- **8 GB 不够**：部分依赖 Mathlib 的工程在 8 GB 上与界面、CAS 并行时很紧（调研报告的判断，推断）；负责人第 8 题已把整库 Mathlib 移出门，风险只落在条件能力（W09）。

### J07 有界输出、进度与消息

**功能描述**

J07 定作业产出的每一类流的上界与截断规则，并要求截断在结果中标明（krino 范围页 :139–:140「Output, progress and messages are bounded, and the stop control stays usable」）。krino 的流比一般程序多：

| 流 | 来源 | 上界的维度 | 截断规则（研究的推荐） |
| --- | --- | --- | --- |
| 标准输出与标准错误 | PF-R 的程序、Lake 脚本、`leanc` 与链接器的输出 | 字节、行、单行长度 | 保留头部与尾部，中间以“已丢弃 N 字节、M 行”替代；按 UTF-8 边界切 |
| 诊断 | 展开（错误、警告、信息、`#eval` 与 `#print` 的输出） | 条数、每条的字节 | 按源位置排序保留前若干条；各严重性的总数永远准确；超长消息截断并标明 |
| 目标快照 | 取光标处目标 | 每个目标的字节、目标个数 | 超长的假设与结论截断并标明；目标个数超过上限时只给前若干个与总数 |
| 进度 | 展开的进度区间、Lake 的构建进度 | 消息速率 | 合并到最近一次，只保留最新 |
| 检查器报告 | con-ron、`leanchecker`、分析器 | 字节 | 结构化报告有固定上限；自由文本日志截断，记录写“日志截断” |
| 终态与丢弃计数 | 作业层 | 不设上限，保留容量 | 永不丢弃 |

规则：截断在生产方做（worker 侧限速），作业层与 kosmo 的视图各自再有一道上限；终态与丢弃计数走与数据分开的通道；截断的事实进入结果信封（`Truncated { stream, dropped_bytes, dropped_items }`），检查记录里若检查器的日志被截断，记录写明（S10）。截断从不影响检查结论：结论来自结构化报告，不来自日志。

不做的事：J07 不做输出的呈现（I09、kosmo 的 C10）；不定数值（Z02）。

**示例**

- 程序 `main := forever (IO.println "x")` 在 PF-R 里运行：worker 侧限速，作业层收到的块带“此前丢弃 N 字节”；用户按停止后终态行“已停止（强制）”照样到达（kosmo 的 C10 的同一场景，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:911`–`:916`）。
- 一个文件里 `#print` 一个巨大的项：诊断的那一条消息被截断到上限并标“消息已截断（原长 L 字节）”；其他诊断不受影响。
- 一个有 5000 条错误的文件：保留按源位置的前若干条，结果写“错误 5000 条，显示 K 条”；严重性计数准确，所以“有错误”这一事实不会因截断而丢失。
- 负例：截断使 `sorry` 的警告丢失，用户以为没有未完成项。不会发生：未完成项来自分析器的结构化报告（S07），不来自诊断文本；诊断截断只影响显示。
- 负例：程序输出转义序列伪造界面（`"\x1b[2J证明通过"`）。krino 原样交出字节并标明“非终端输出”，由 kosmo 的 C10 在显示时剥除或可见化（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:904`）；krino 自己的状态词汇与输出流分开（I03）。

**理论基础**

- **有界缓冲与头尾保留**：内存上界与输出总量无关，丢弃必须计数（kosmo C10 一节的理论基础，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:924`）。
- **限速在生产方**：令牌桶限速，任意长度为 t 的时间窗内至多 rt + b 字节（同节 :925）；只在界面一侧限速，管道与队列仍会被填满。
- **控制通道与数据分开**：终态与取消有保留容量（krepi AP04 引的协同设计：「取消队列和终态报告必须有保留容量」，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:353` 一节的理论基础）。
- **语义不依赖显示**：任何可能被截断的流都不能是结论的来源；这是“记录字段来自结构化报告”的设计约束。

**实际应用**

- **kosmo 的 C10**：头尾保留、丢弃计数、终态行总是显示、非终端输出（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:902`–`:904`）。
- **Jupyter**：IOPub 的数据率与消息率上限，初次显示时裁剪输出（kosmo C10 一节，检索摘要）。
- **Lean 语言服务器**：诊断按文件发布，旧版本的诊断在出口丢弃（`src/Lean/Server/FileWorker.lean:498`–`:527`，调研报告，已核实）；没有诊断条数的上限（未核对）。
- **VS Code 的输出通道与问题面板**：问题面板对每个文件的诊断数有显示上限（凭通行资料，未核对）。
- **竞赛评测平台**：输出超过上限判“输出超限”（凭通行资料，未核对）；krino 不把它当语义错误，而是资源错误或截断标记，由作业种类决定（运行作业的输出超限是截断，不是失败）。

**接口与结果**

```rust
pub struct OutputLimits { pub stdout_bytes: ByteSize, pub stderr_bytes: ByteSize, pub max_line: ByteSize,
                          pub diagnostics: u32, pub diag_bytes: ByteSize, pub goal_bytes: ByteSize,
                          pub progress_hz: u16 }            // 数值后定
pub struct Truncated { pub stream: StreamKind, pub dropped_bytes: u64, pub dropped_items: u64 }
pub struct SeverityCounts { pub error: u32, pub warning: u32, pub info: u32 }   // 永远准确
```

结果：结果信封里的 `truncations: Vec<Truncated>` 与 `severity_counts`；行模式（I01）显示截断标记，kosmo 的视图按 C10 显示。

**前置条件**

- krepi：AP04 的五类事件流与有界队列（0.2）；krepi 0.1 的 Job 服务 v0 已有“stdout、诊断与产物三条有界队列，洪泛时截断并报告丢弃字节数，终态不丢”（kosmo C10 一节引 `casxi-build@51cefbdc:plans/krepi-0.1.md:363`）。
- kosmo：C10（作业输出视图与输出有界，0.4）。
- 本项目：G05（诊断的类型）、G04（目标快照的形态）、S10（记录写明日志截断）、I09（呈现）。

**工程要点**

- worker 侧：PF-C 的 Lean 驱动程序在把消息交出之前截断（Lean 内部的 `MessageLog` 不设上限，未核对，krino 在出口截断）；PF-R 的标准流经作业层的有界管道。
- UTF-8：截断点落在码点边界；跨块的不完整字节由接收方保留（kosmo C10 的示例）。
- 诊断排序：先按严重性保留全部错误的计数，再按源位置保留前若干条；目标快照的截断不改变目标的个数字段。
- **规模（研究推算）**：上限结构与截断 1 个任务（2 个 PR）；0.4 对齐 krepi 的事件流并入 J10。

**验证方法**

- 主机（A1）：洪流夹具（程序输出 100 MB、5000 条诊断、10 MB 的单条消息）：作业层内存有上界，终态与丢弃计数准确，严重性计数准确；UTF-8 跨块、超长行的单元测试。
- 负例：截断不改变检查结论（同一导出，日志截断与否，记录的结论字段相同）。
- 设备（0.4）：随流程 4 的“输出有界、界面可编辑”（Z10）。

**版本落点**

0.1、0.4。0.1 主机上的截断与标记；0.4 对齐 krepi 的事件流与 kosmo 的 C10。照代码目录。

**风险**

- **上限过小**：诊断上限过小会让大文件的错误难以定位；数值测量后由负责人或计划变更调整（kosmo C10 一节的同一风险）。
- **字段不对齐**：krepi 的事件流若没有丢弃计数字段，kosmo 与 krino 都无法如实显示；krepi 0.1 的 v0 已写明报告丢弃字节数，0.4 核对字段。

### J08 只读快照、版本绑定与私有暂存

**功能描述**

J08 定作业读什么、写到哪里。规则（krino 范围页 :86–:87、:69、:134–:135）：

- **只读快照。** 每个作业读一个固定的快照：源（证明单元或文件的内容）、依赖（Lake 锁定的包与核心库）、工具链（Lean 版本、githash、大数与 mimalloc 等配置、原生端口的构件清单摘要）、设置（选项，含实际生效的 `maxHeartbeats`、验收策略的标识）。快照以内容摘要标识，作业运行期间不变；作业带三个版本号（源、环境、设置）与对应的内容摘要。
- **版本绑定。** 结果只对计算它的版本有效（G06）；“作业绑定依赖版本与内容摘要，库改变使旧结果陈旧”（krino 范围页 :134–:135）。J08 交出摘要，陈旧的判定在 S13（检查记录）与 G11（诊断与文档值）。
- **私有暂存。** PF-C 有一个私有、可写、随作业创建与清理的暂存目录：Lake 的构建输出、临时文件、生成的 C、`.olean` 与 `.ilean`、导出的中间文件都写在这里。暂存不跨作业共享，作业终态之后清理；要留下的东西经明确的“提升”离开暂存：封存的导出（S03）、编译产物（Y04）、带标记的 `.olean` 缓存（S14，只供 PF-C 使用）。
- **临时目录与缓存路径的接线。** Lean 的临时文件与目录经 `uv_os_tmpdir` 取（`src/runtime/io.cpp:1263`、`:1309`，已核对（本地副本）；事实核验的更正），所以 krino 为每个 PF-C 进程设 `TMPDIR` 指向暂存；Lake 的构建目录是包配置的 `buildDir`（默认 `.lake/build`，`src/lake/Lake/Config/PackageConfig.lean:63`），Lake 另认 `LAKE_CACHE_DIR`、`LAKE_ARTIFACT_CACHE` 等环境变量（`src/lake/Lake/Config/Env.lean:135`、`:176`–`:180`，已核对（本地副本））。快照只读、而 Lake 要在工程目录下写 `.lake/`，这一矛盾由“只读快照加可写覆盖层”解决（研究的推荐，见工程要点）。

不做的事：J08 不定 Lake 依赖的锁定与核对（W03）；不定封存（S03）；不实现存储（krepi 的存储栈与文档服务）。

**示例**

- 检查请求：快照 = {单元源摘要 `s:9f…`，核心库与依赖的锁定摘要 `e:41…`，工具链 `v4.36.0`、githash `611c117b`、GMP 开（负责人已定，krino 第 21 题）、构件清单 `m:7a…`（端口保留上游 githash，靠它区分构建），设置摘要 `o:07…`}；PF-C 在暂存里写 `.olean` 与导出；导出提升为封存件，暂存清理。
- 交互会话：用户每次编辑产生新的源版本；会话里的请求带当时的源版本，旧版本的请求被取消（J03 的 `Superseded`）。
- 负例：两个并行作业共用一个 `.lake/build`，一个作业的半成品 `.olean` 被另一个读到。不会发生：暂存私有；共享的只有带输入摘要标记的缓存（S14），写入是原子的。
- 负例：作业运行中用户改了依赖的源；作业仍读它的快照，结果绑定旧的依赖摘要，完成后被 G11 标为陈旧。
- 负例：Lake 脚本试图写快照里的源文件；只读，失败，作为脚本的错误报告（W06）。

**理论基础**

- **封闭构建（hermetic build）**：动作的输入由内容摘要完全确定，输出只写到私有目录，结果可按输入摘要缓存与复现（Bazel、Nix 的共同做法，凭通行资料，未核对）。
- **快照隔离**：作业读一个一致的快照，不受并发修改影响；版本前进不改变正在运行的作业的输入，只使它的结果陈旧。
- **缓存投毒的界线**：PF-C 一侧的缓存可以被不可信代码写坏，但只影响 PF-C 的可用性与诊断；PF-K 从空环境重放导出，不读缓存，所以投毒不能造成错误的“接受”（推断，依调研报告与 J01）。

**实际应用**

- **`lake check`**：沙箱里只给项目目录的 `.lake` 写权，其余路径只读或以 tmpfs 遮蔽（`src/lake/Lake/CLI/Check.lean:348`–`:352`，已核对（本地副本））。
- **Nix**：构建在沙箱里，输入来自只读存储，输出写私有构建目录，完成后原子地进入存储（凭通行资料，未核对）。
- **Bazel 的远程执行**：action 的输入以摘要标识，输出目录私有（凭通行资料，未核对）。
- **Isabelle/PIDE**：文档的每个版本是不可变的快照，执行绑定版本（凭通行资料，未核对）。
- **Mathlib 缓存**：`.olean` 缓存按 Lean 版本与源摘要组织（调研报告）；krino 的 PF-C 缓存同理，但只在 PF-C 内用（S14）。

**接口与结果**

```rust
pub struct Snapshot { pub source: Digest, pub deps: Digest, pub toolchain: ToolchainId, pub settings: Digest }
pub struct ToolchainId { pub version: String, pub githash: String, pub bignum: BignumCfg, pub mimalloc: bool,
                         pub manifest: Option<Digest> } // 端口的构件清单摘要：githash 保留上游值（第 21 题）
pub struct Versions { pub source: u64, pub env: u64, pub settings: u64 }
pub struct Scratch { pub root: PathBuf, pub tmpdir: PathBuf, pub build_dir: PathBuf }   // 主机上的路径；设备上是 krepi 的私有目录句柄
pub enum Promotion { SealedExport(Digest), Artifact(Digest), PfcCache(CacheKey) }
```

结果：作业记录里的 `Snapshot` 与 `Versions`；暂存在终态后清理，记录写清理是否完成；提升的对象各有摘要。

**前置条件**

- 本项目：S03（封存）、S13、G11（陈旧）、S14（PF-C 缓存）、W03（锁定摘要）、W07（离线重建）、E04（libuv 与临时目录）。
- krepi：文档服务（源与版本，0.2「文档服务与应用平台」）、存储栈的私有工作目录（ST17 在 0.6 的部分，krepi AP04 一节提到“Job 产物与工作区的持久化”，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:353` 一节的“接口与结果”）、KM14（不可变交付）。

**工程要点**

- **主机（0.1）**：快照用只读目录（硬链接或复制，文件权限只读），PF-C 的工程目录是快照之上的一个可写覆盖：把工程复制到暂存（小工程）或用 overlayfs（有权限时），把 `.lake/` 指向暂存；`TMPDIR`、`LAKE_CACHE_DIR` 指向暂存或 PF-C 缓存目录。研究的推荐是先用复制（简单、可移植），测量后再决定是否换覆盖层。
- **不改用户的 lakefile**：重定向构建目录靠环境与覆盖层，不改写用户的配置文件（改写会改变源摘要）。是否存在不改配置就能改 `buildDir` 的入口未核对，W 域确认。
- **设备（0.4）**：快照与暂存是 krepi 存储与文档服务提供的对象；krino 只声明需要（只读的快照句柄、私有可写目录、终态后回收）。
- **规模（研究推算）**：快照、摘要与暂存 1 个任务（2–3 个 PR）。

**验证方法**

- 主机（A1）：并行两个作业，断言暂存不交叉、快照不变；作业中途修改源，断言结果绑定旧摘要；终态后暂存为空（被强杀的作业同样被清理）；Lake 脚本写快照失败。
- 性质：同一快照、同一设置，两次展开的诊断相同；导出逐字节相同与否由 S03 测。
- 设备（0.4）：随流程 4 的“保存源内容与明确的结果状态”（Z10）。

**版本落点**

0.1：主机部分；0.4：设备部分。照代码目录。

**风险**

- **Lake 对工程目录的写入**：Lake 在工程目录下写 `.lake/`、`lake-manifest.json` 的更新与锁文件（调研报告的“文件系统”一行），覆盖层做不好会把写入漏到快照里；缓解是快照在操作系统层面只读，漏写就失败。
- **复制的成本**：大工程（依赖 Mathlib）的复制在设备上代价大；0.4 依赖 krepi 能否提供写时复制的工作目录（未知），经 Z14 提请。

### J09 认证的检查端点与结论提交

**功能描述**

J09 定检查结论怎样进入文档：只有认证的检查器会话提交结论；文档服务核对预绑定的端点与摘要，不接受任何进程自称“已验证”；认证只说明来源，不说明逻辑正确；文件改动之后重新绑定、重新检查（krino 范围页 :101–:107）。原文：`krino@cfb0019:docs/scope.md:101`–`:107`「Only an authenticated checker session submits a check conclusion. The conclusion is bound to the proposition, the source, environment and artifact digests, the checker and logic versions, and the axioms and unfinished items. The document service checks the pre-bound checker endpoint and the digests and never accepts a result that a process marks as verified by itself. The authenticated identity shows only where a result came from, not that its logic is sound. A modified file is bound and checked again.」

J09 把这一规则拆成三步（研究的推荐）：

1. **预绑定**：检查作业创建时，krino（证明区域的提供方，I05）向文档服务登记一份**期望**：作业标识、证明单元与源版本、封存导出的摘要（S03）、陈述侧导出的摘要（S02）、两个检查器与分析器二进制的摘要（S04、S05、S07，来自只读映像或签名包，E13）、验收策略的标识（S09）。文档服务据此为这个作业准备一个只接受提交一次的端点，并由 krepi 的 Job 服务在创建 PF-K worker 时把这个端点的会话句柄转授给它（krepi AP11 的“会话句柄在创建 worker 时由 Job 服务按请求里的作用域转授”，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:755`）。
2. **提交**：PF-K 的检查器会话（J01 推荐的 `krino-check` 协调进程）经句柄提交检查记录（S10）。文档服务核对：来源是这个句柄；记录里的导出摘要、检查器摘要与策略标识等于预绑定的期望；源版本仍是当前版本或被明确标为对旧版本的结论。任何一项不符就拒绝，并记一条安全事件。
3. **重新绑定**：源、依赖、工具链或检查器任一改变，旧的绑定作废，旧记录由 S13 判为陈旧；新的检查请求重新预绑定。

J09 不判定逻辑：记录被接受只说明“这是预绑定的检查器会话在预绑定的输入上给出的”，结论是否满足策略由 S09 与 S11，是否显示“证明通过”由 I02。主机期（0.1）没有文档服务也没有端点，记录永远不经核对，所以主机上永远不出现“Proof passed”（I02；kosmo 的 U08「“通过”的字样只出现在 `Checked(Met)` 且记录经文档服务核对过的情形」，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:803`）。

不做的事：J09 不实现文档服务的核对（krepi AP11 的 (c)）；不定记录字段（S10）；不画可信徽标（kosmo 的 U08、I07）。

**示例**

- 正常：检查作业 `check#41` 预绑定 {导出 `x:5c…`、陈述侧 `y:12…`、con-ron `cr:…`、`leanchecker` `lc:…`、策略 `default-v0`}；PF-K 提交的记录字段全相等，文档服务接受；kosmo 的证明区域显示结论，并由可信的一方画徽标（I07）。
- 负例：PF-C 的进程（展开时运行了恶意元程序）伪造一条“已接受”的记录发给文档服务。它没有 PF-K 的会话句柄，被拒（krepi AP11 的负例：「checker 绑定的伪造结论负例」，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:763`）。
- 负例：PF-K 提交的记录里导出摘要与预绑定不同（例如检查的是另一份导出）。被拒，记安全事件。
- 负例：用户在检查运行中修改了证明单元；作业被 `Superseded` 取消（J03），提交闸关闭，不提交；即使提交先到，文档服务也按源版本把它记成对旧版本的结论，旧版本的结论在新版本上显示为陈旧（G06、S13）。
- 负例：检查器二进制被替换为一个总是接受的程序。二进制摘要与预绑定不符，被拒；若攻击者同时控制了预绑定的摘要来源（只读映像），这已超出 J09，属平台可信基（S12、Z08）。

**理论基础**

- **来源认证不是正确性**：认证回答“谁说的”，不回答“对不对”；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:955`「认证的进程身份只证明结果的来源，不证明逻辑正确」。正确性来自检查器的可信基（S12）与双检查器的合成（S06）。
- **能力而非身份**：提交权是一个按作业转授、只能用一次的能力（会话句柄），而不是“PF-K 这个程序名”；这避免了“任何能冒充 PF-K 的进程都能提交”。krepi AP11 的理论基础：「“脚本能动哪些文档变量”由转授给 worker 的会话句柄决定，而不是由解释器里的检查决定」（`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:736`）。
- **绑定到摘要**：结论绑定输入的内容摘要，任何输入改变都使绑定失效；这是“修改过的文件要重新绑定”的机制（LG15 的工程要点：「检查记录绑定源码、环境与产物的摘要，任何一项变了记录就过期」，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:985`）。

**实际应用**

- **`lake check` 与 comparator**：报告结论的进程不映射被检查代码产生的任何 `.olean`，只读导出（`src/lake/Lake/CLI/Check.lean:30`–`:32`，已核对（本地副本））；结论直接打印给调用者，没有文档与端点的概念。
- **竞赛评测平台**：结论由评测机写入数据库，选手的程序没有写权（凭通行资料，未核对）。
- **Mathlib CI**：CI 的结论绑定提交的 SHA（凭通行资料，未核对），与 krino 的“绑定摘要”同构。
- **远程证明（remote attestation）**：度量值（二进制摘要）与身份一起被核对，身份本身不说明行为正确（凭通行资料，未核对）。
- **Isabelle/PIDE、VS Code infoview**：结论只在编辑器进程内显示，没有提交与核对的环节；krino 多出的一层来自文档要保存“明确的结果状态”（krino 范围页 :153）。

**接口与结果**

```rust
pub struct Binding {                                  // 预绑定的期望，由区域提供方登记
    pub job: JobId, pub unit: UnitId, pub source_version: u64,
    pub export: Digest, pub statement_export: Digest,
    pub checkers: [BinaryDigest; 2], pub analyzer: BinaryDigest, pub policy: PolicyId,
}
pub enum SubmitError { NotBoundEndpoint, DigestMismatch(Field), AlreadySubmitted, StaleVersion }
pub fn verify(binding: &Binding, record: &CheckRecord) -> Result<(), SubmitError>;   // 纯函数，主机可测
```

研究的推荐：`verify` 是纯函数，放在 krino 的检查记录 crate（S10）里，文档服务调用同一份规则的实现或照它的规格实现；0.1 就可以在主机上测它（只作规则测试），端点本身在 0.4。

**前置条件**

- krepi：AP11（语言运行时与文档、Job 的接合，0.8 的“文档级调用与 checker 绑定”，`koine@5e653aa1:plans/krepi-target-codes.md:318`）；AP09、AP10（类型化共享值与受控提交）；krepi「Lean 与形式化工作台」（0.8）的“认证的检查端点”一句（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`）。
- 本项目：S03（封存摘要）、S10（记录字段）、S09（策略）、E13（检查器二进制来源）、J01、J03（提交闸）、I05（区域提供方登记）。
- kosmo：U08（证明区域与检查记录）、I07 的徽标由可信一方绘制。

**工程要点**

- 预绑定的时机在 PF-C 交出导出之后、PF-K 启动之前：导出的摘要此时才知道。所以一个检查请求在文档服务一侧有两步：开作业（作用域、源版本），封存后补登期望（导出摘要），然后才创建 PF-K worker。
- 预绑定的登记者是 krino 的区域提供方（应用会话），它不是 PF-C；PF-C 只交出字节，摘要由作业层计算（S03）。
- 端点只接受一次提交；被取消的作业关闭端点。
- **规模（研究推算）**：0.4 的接线 1 个任务（2–3 个 PR）；`verify` 的纯函数随 S10。

**验证方法**

- 主机（A1）：`verify` 的穷举负例：每个字段各改一处、重复提交、旧版本提交。
- 设备（0.4）：krepi AP11 的“checker 绑定的伪造结论负例，保存重开后绑定仍在”（`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:763`）由 krepi 取收据；krino 的设备测试：PF-C、PF-R 伪造提交被拒；改源后旧记录显示陈旧。

**版本落点**

0.4。照代码目录。研究另推：绑定核对的纯函数作为 S10 记录 v0 的一部分在 0.1 写出并测试（不改代码目录的落点，只是 S10 的内容）。

**风险**

- **预绑定由谁登记**：若文档服务要求预绑定在作业创建时一次给全（含导出摘要），检查请求就要拆成两个作业（导出、检查）各自登记；krepi AP11 的协议定稿时要对齐，经 Z14 提请。
- **检查器二进制的来源**：0.4 之前检查器不在只读映像里（E13 的“只读镜像或签名包”在 krepi 的签名包 SL13（0.6）之后才有），预绑定的二进制摘要无从核对来源；0.4 之前只能写“摘要已记录，来源未经平台核对”。

### J10 与 krepi Job 服务的接合

**功能描述**

J10 把 krino 的作业协议（J02–J08）映射到 krepi 的 Job 服务：请求字段、预算、事件流、取消与强杀、隔离 worker 的类别、终态与内存画像。它分两段：

- **0.2：L0 程序部分**。配 krepi 0.4「并行作业，Python 与 Lean 首样例」：主机上把 Lean 程序交叉编译成静态 ELF（L0，主机 Lean→C 交叉编译、静态链接运行库，`koine@5e653aa1:plans/krepi-target-v0.4.md:39` 的条目原文「主机 Lean→C 交叉编译的静态 ELF 样例在 QEMU 与 Pi 5 运行」），在 Pi 5 上作为 krepi 的 Job 运行。krino 交付样例集、期望输出与期望记录、取消与强杀夹具、内存画像（J06），以及让 Lean 程序读 krepi worker 接口（取消标志、标准流会话、并行额度与内存上限，krepi KD-328 所列三项）的一个小的 `@[extern]` 绑定层。krepi 0.4 门第 1 项「Python 与 Lean 首个样例在 Pi 5 上经 Job 运行，可取消、可强杀，有内存画像」（`koine@5e653aa1:plans/krepi-target-v0.4.md:45`）的收据由 krepi 产生，krino 引用。
- **0.4：三类 worker 部分**。配 krepi 0.8：krino 的 PF-C、PF-R、PF-K 角色进程登记为 krepi 的 worker 类别（执行权按 SL04 的会话类别），作业请求经 krepi 的 Job 协议提交，事件流对齐 AP04 的五类，取消对齐 AP05 的四个时刻，预算对齐 AP06 的五个量，内存画像交 KM24。

映射表（研究草图，字段名以 krepi AP04 的定稿为准）：

| krino（J02–J08） | krepi Job（AP04–AP07） | 说明 |
| --- | --- | --- |
| 作用域、单元、三个版本 | 请求的作用域、单元标识、源版本、环境版本、计算设置版本 | AP04 的 (a) |
| 作业种类与输入 | 操作与输入 | krino 的种类作为操作名 |
| `Budget` 的五个量 | AP06 的五个量 | 输出上限另走事件流的队列上限 |
| `parallelism` | AP07 的并行额度 | `LEAN_NUM_THREADS` 取额度（KS13） |
| 复合作业的子作业 | 同一 Job 内的多个 worker，或父子 Job | 取决于 AP04 是否支持父子 Job（J02 的风险） |
| 诊断、目标、进度、标准流、结果 | 五类事件流：诊断、进度、标准输出、分块结果、终态 | AP04 的 (b) |
| `Terminal` 四种 | Job 的终态 | kosmo B38 的竞态规则（KD-180，krepi 未定） |
| `StopTimeline` | AP05 的四个时刻 | |
| 角色与执行档 | worker 类别与执行授权 | SL04 的会话类别 |
| `MemoryProfile` | KM24 的内存画像 | |

不做的事：J10 不实现 Job 服务、隔离 worker 与执行权（krepi 交付）；不写 krepi 的判据（TS-01，只写出处）。

**示例**

- 0.2 的样例集（研究的推荐）：(a) `hello`：标准输出一行、退出码 0；(b) `sum`：读标准输入、写结果；(c) `loop`：死循环，只能强杀；(d) `coop`：循环中经绑定层读取消标志，协作退出；(e) `flood`：输出洪泛，验截断与终态；(f) `grow`：内存持续增长，验内存上限与 `resource_exhausted`；(g) `tasks`：用 `Task.spawn` 起若干任务，验 `LEAN_NUM_THREADS` 等于并行额度（作 krepi KS06 嵌套额度的第二个实例，不替代 krepi 自己的“批量独立求值”）。每个样例附期望记录（输出摘要、退出原因、终态）。
- 0.4：一个检查请求在 krepi 上是一个 Job（或父子 Job），含一个 PF-C worker（文档内作业档，无执行权）与一个 PF-K worker（永不授执行权）；用户按停止，Job 服务按 AP05 先协作取消 PF-C、宽限后强杀，PF-K 直接强杀。
- 负例：L0 样例读硬件并发数起了 4 个线程，而 Job 只给了 1；样例 (g) 的期望记录断言线程数等于额度，不等即失败。
- 负例：样例 (c) 被强杀后，同一 worker 被复用跑下一个样例。krepi AP05 的复用规则不允许（被强杀的进程不复用）；krino 的样例脚本不假定复用。

**理论基础**

- **端口与适配器**：krino 的作业层只依赖一个后端端口（提交、事件、取消），主机后端与 krepi 后端是两个适配器；kosmo 的 W14 用同一做法（kosmo 定义端口，krepi 的集成入口实现，负责人 2026-11-09 已定 B25，`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1173`）。
- **协议向量**：两侧不互相依赖代码，只交换带期望终态的事件轨迹（kosmo W14 一节的建议，`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1189`）。
- **样例即判据的输入**：krepi 0.4 门第 1 项的“可取消、可强杀、有内存画像”只能在具体样例上取；krino 交的是样例与期望，判据由 krepi 写（TS-01）。

**实际应用**

- **kosmo 的 W14**：0.1 用主机作业层与协议桩，0.4 换 krepi Job 协议，作业层不改（`koine@5e653aa1:plans/kosmo-target-scope.md:732`）。
- **krepi AP11 的 (a)**：语言 worker 经 Job 运行，权限只有项目目录、标准流与显式批准的设备服务端点（`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:728`）。
- **Jupyter 内核协议**：前端与内核经消息协议通信，内核是独立进程（krepi AP04 一节已核对 [R15]）。
- **LSP 的取消与部分结果**：被取消的请求仍要应答；部分结果经进度通知分批送达（krepi AP04 一节已核对 [R17]）；对应 krino 的“取消也有终态”与“分块结果”。

**接口与结果**

```rust
pub trait JobBackend {                                         // 主机后端与 krepi 后端各实现一份
    fn submit(&mut self, r: JobRequest) -> Result<(), SubmitError>;
    fn cancel(&mut self, scope: CancelScope) -> CancelReceipt;
    fn events(&mut self) -> &mut dyn Iterator<Item = JobEvent>;
}
pub enum JobEvent { Progress(JobId, Progress), Stdout(JobId, Chunk), Diagnostics(JobId, Chunk),
                    Result(JobId, Chunk), Terminal(JobId, Terminal, Versions, StopTimeline) }
// 0.2：L0 样例的 Lean 绑定层（草图）
// @[extern "krepi_worker_cancel_requested"] opaque cancelRequested : BaseIO Bool
// @[extern "krepi_worker_parallelism"]      opaque parallelism     : BaseIO UInt32
```

结果：0.2 交样例集、期望记录与绑定层（在 krino 仓库，随 E 域的端口）；0.4 交 krepi 后端适配器与协议向量的重放测试。

**前置条件**

- 负责人已定（krino 第 3、5 题，2026-12-08）：端口在 krino；0.2 配 krepi 0.4 的 Lean 首样例。
- krepi：AP04（Job 协议，0.2）、AP05（取消与回收，0.2）、AP06（预算，0.2、0.6）、AP07（并行 Job 与嵌套额度、worker 接口的 C 头文件，0.4）、AP11（0.4：首样例经 Job 运行；0.8：文档级调用与 checker 绑定）、KM24（内存画像）、LG02（平台适配层与运行时准入，0.4、0.8）、SL04（会话类别）；接口登记 IF-02（求值）、IF-11（应用/作业）、IF-14（运行时准入）（`koine@5e653aa1:docs/architecture/interfaces.md:17`、`:26`、`:29`）。krepi 0.4 实例化时问 Lean 首样例的依赖（Q-066，`koine@5e653aa1:plans/krepi-target-v0.4.md:39` 的“前提与待决定”格）。
- 本项目：E02–E05（L0 的运行库端口与交叉构建）、E18（平台需求包）、J03–J07、Z09（联合测试的输入）。

**工程要点**

- 0.2 的绑定层是 krino 写的一个小 C 文件加 Lean 声明，链接到样例里；C 一侧调用 krepi 的 worker 接口（C 头文件随 AP07）。krepi 的 C 头文件未到时，绑定层只有桩，样例 (d)、(g) 记 NOT RUN（TS-11 的写法）。
- 协议向量：krino 从 krepi 取带期望终态的事件轨迹（数据文件，按 SHA 固定），在主机上重放到 krino 的作业层，断言终态一致；这是 0.4 接线之前就能做的一致性检查。
- 与 E18 的分工：J10 写“作业怎样用 Job”，E18 写“引擎要平台给什么”（地址空间、栈、映射、符号查找）；两者都经 Z14 交 krepi。
- **规模（研究推算）**：0.2 的样例集、期望与绑定层 1 个任务（3–4 个 PR）；0.4 的 krepi 后端与向量重放 1–2 个任务（3–5 个 PR）。

**验证方法**

- 主机（A1）：主机后端与 krepi 后端共用一套端口一致性测试；协议向量重放。
- 0.2：krepi 0.4 门第 1 项的收据（Pi 5），krino 在 0.2 的标签说明里引用（Z06），不自取。
- 0.4：krepi 0.8 门第 2、3 项的收据（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`、`:55`），krino 引用。

**版本落点**

0.2：L0 程序部分；0.4：三类 worker 部分。照代码目录。

**风险**

- **0.2 与 krepi 0.4 的时间耦合**：krino 0.2 是 krepi 0.4 的提供方；krepi 0.4 开工时 krino 0.2 必须已有样例与绑定层，否则 krepi 的门第 1 项等 krino。研究时已把 Q-065 的较早上限列为对负责人决定的疑问（见共用约定）；J10 的样例集可以先于 E 域的完整运行库在 0.1 写好主机版（研究的推荐，不改落点）。
- **worker 接口的 C 头文件晚到**：见工程要点；样例 (d) 的协作取消可能只能在 krepi 0.4 的余部验。
- **复合作业的映射未定**：取决于 AP04 是否有父子 Job（J02 的风险）。

### J11 与 krepi 文档服务的接合

**功能描述**

J11 定证明作业与 krepi 文档服务之间的路径：检查证明命令是服务请求，不是系统调用（krino 范围页 :69）；作业带问题作用域与文档版本；结果怎样回到文档。研究推荐的路径：

1. **命令到达**：用户在证明区域按“检查证明”，命令经 kosmo 的焦点分派送到焦点区域（I12），区域提供方是 krino（I05）。
2. **作业提交**：krino 的应用会话以文档会话的名义向 krepi 的 Job 服务提交作业，作用域是这个文档的这个问题，带证明单元的标识与三个版本（J02、J10）；作业的持有者是文档会话，不是视图（kosmo W14 一节引的应用平台契约：「作业由应用/文档会话持有，页面销毁后按明确的后台策略继续或取消」，`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1179`）。
3. **读源**：PF-C 读的源是文档服务按源版本给出的证明单元内容（G01），连同问题内的逻辑上下文（G02）；不是 krino 自己保存的副本。
4. **结果回文档**：三类结果三条路径——(a) 诊断与目标是带源版本的瞬时结果，经作业事件流交给 kosmo 的视图，不写进文档（G04–G06）；(b) 检查记录只经 PF-K 的会话句柄提交（J09），文档服务按 AP10 的版本核对写入，作为带版本的值随文档保存（G03、S10）；(c) 编译产物与运行结果由 krino 的应用会话（不是 PF-R）作为带版本的值提交，标签与检查记录分开（Y07）。
5. **文档保存源与终态**：作业结束后文档保留源内容并报告终态（krino 范围页 :69「the document keeps the source and reports that state」）；流程 4 的“保存源内容与明确的结果状态”就是这一步（krino 范围页 :153）。

不做的事：J11 不实现文档服务（krepi AP08–AP11）；不定证明对象的值表示（G03、IF-12）；不定焦点分派（I12、kosmo 的 W12）。

**示例**

- 用户在问题 P3 的证明单元 U2 上按“检查证明”：作业作用域 {文档 D、问题 P3、单元 U2}，源版本 12；检查记录作为 U2 的“检查记录”值写入，带版本 12 的源摘要；用户改 U2 之后，该值显示为陈旧（S13、G11）。
- 用户关闭证明区域的视图：作业属文档会话，按后台策略继续；完成后记录照常写入，下次打开时显示。
- 负例：PF-R 运行的程序试图经文档服务写 U2 的值。PF-R 没有文档写权（krino 范围页 :90–:91；krepi AP11 的负例「Python worker 拿不到全局文档写权」同理，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:732`），被拒。
- 负例：一个 Python 单元把字符串 `"verified"` 写进 U2 的检查记录值。值类型不符且来源不是预绑定的 PF-K 会话，被拒（J09）。
- 退化：文档服务暂时不可用（服务重启，krepi AP02）；作业照常完成，结论提交失败，终态 `completed` 但结果写“结论未入文档”，界面不显示“证明通过”。

**理论基础**

- **服务请求而非系统调用**：检查是一次带作用域、版本与预算的服务请求，权限由会话句柄的范围决定（krepi AP11 的理论基础：接合的授权点在进程边界，不在语言内部，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:736`）。
- **单一写者与乐观并发**：文档服务是单一写者，并发提交按版本核对串行化（krepi AP11 的工程要点，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:758`）；迟到的旧版本结果不覆盖新版本。
- **瞬时结果与持久值分开**：诊断与目标是可重算的视图数据，检查记录是要随文档保存与恢复的值；分开处理使文档不膨胀、旧诊断不进文档。

**实际应用**

- **Jupyter**：内核对笔记本文件没有写权，文档由前端持有（krepi AP11 一节，部分未核对）。
- **Isabelle/PIDE**：文档模型在前端，证明器在后台处理文档版本，结果按版本回到前端（kosmo 与 krepi 研究已引）。
- **TI-Nspire 的 Lua**：文档内脚本的权限靠“不给库”，是进程内的限制（krepi AP11 一节，已核对）；krino 不取这种做法。
- **VS Code 的 infoview**：目标与诊断是语言服务器的瞬时结果，不写进源文件（凭通行资料，未核对）。

**接口与结果**

```rust
pub struct DocScope { pub document: DocId, pub problem: ProblemId, pub unit: UnitId }
pub enum DocCommit {                                   // 只有两条写路径
    CheckRecord { via: CheckerSessionHandle, record: CheckRecord },   // J09
    ProgramResult { via: AppSessionHandle, value: VersionedValue },   // 编译、运行的结果，标签分开
}
pub enum DocCommitError { VersionConflict { current: u64 }, NotPermitted, ServiceUnavailable }
```

结果：作业的结果信封写明“诊断与目标：未入文档（瞬时）”“检查记录：已入文档 / 未入文档（原因）”。

**前置条件**

- krepi：krepi「文档服务与应用平台」（0.2）中的 AP08（文档模型、作用域与内部格式）、AP09（类型化共享值与值表示登记，0.4、0.9）、AP10（受控重算、依赖图与提交历史，0.4）、AP11（0.8 的文档级调用与 checker 绑定）；IF-12（文档/语义值，`koine@5e653aa1:docs/architecture/interfaces.md:27`）。
- kosmo：W12（区域协议）、W14（作业客户端）、U08（证明区域与检查记录）。
- 本项目：G01–G03、J09、I05、I12、S10。

**工程要点**

- krino 0.1 没有文档服务：行模式以文件代替证明单元（G01 的主机部分），结果写在 krino 自己的记录目录，记录字段 `committed_via = none`。0.4 接文档服务时，同一记录改经 J09 提交。
- 检查记录作为文档值的表示（带版本的值，不是运行时指针）在 G03 与 IF-12 的补登；J11 只定路径。
- 证明对象（封存导出）是否作为附件随文档保存由 S03 定；J11 要求附件与记录绑定同一摘要。
- **规模（研究推算）**：0.4 的文档接合 1 个任务（2–3 个 PR）。

**验证方法**

- 主机（A1）：用一个文档服务的替身（只作测试）验证两条写路径与版本冲突；PF-R 的写入被拒。
- 设备（0.4）：流程 4 的“保存源内容与明确的结果状态”“保存重开后绑定仍在”（krepi AP11 的验证方法，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:763`），收据随 krepi 0.8 门第 3 项。

**版本落点**

0.4。照代码目录。

**风险**

- **文档服务的接口晚于 krino 0.4 的需要**：AP11 的 checker 绑定在 krepi 0.8；krino 0.4 配 krepi 0.8，时间对齐，但若 krepi 0.8 的队尾门项移到 0.9（`koine@5e653aa1:plans/krepi-target-v0.8.md:29`），krino 0.4 的流程 4 收据随之移动。
- **值表示未登记**：IF-12 没有证明对象与检查记录的值表示（G03 的补登，负责人第 5 题要在 krepi 0.2 实例化之前交）；晚交则 AP09 的值表示登记里没有 krino 的类型。

### J12 并行作业与可拆分工作

**功能描述**

J12 定 krino 的作业怎样与别的作业并行、krino 自己拆分哪些工作、怎样证明拆分后的结果正确（krino 范围页 :70「Proof jobs running on their own cores at the same time as computer algebra, plotting and Python jobs, within the budget of their parent scope. Independent compilation units are one kind of work that can be split; krino states which work it splits and tests that the split results are correct」）。

- **作业间并行**：证明作业与 CAS、绘图、Python 作业在父作用域的额度内同时运行，各占自己的核；并行额度由 krepi 授予（AP07、KS06），krino 不读硬件并发数（J05）。
- **krino 声明的可拆分工作**（研究的推荐，三类）：
  1. **Lake 构建的模块**：独立的编译单元（Lean 模块）按导入图并行展开与编译；拆分单位是模块，依赖次序由导入图给出。
  2. **检查请求内的独立子作业**：两个检查器与分析器读同一份封存导出，彼此独立，可以并行；默认串行（内存峰值），额度与内存允许时并行（推荐默认“两个检查器的调度”，负责人已接受，krino 第 29 题，2026-12-08）。
  3. **模块化检查**（条件）：若 S13 选模块化的陈旧语义，大工程的检查可以按模块拆成多个 PF-K 进程，每个模块的记录引用其导入模块的记录（调研报告：con-leche 已有按模块检查并每模块起一个新进程的模式；定理对内核不透明的 lean4#14896 只在 `master`，推断）。
- **不拆的工作**：单个文件的展开不由 krino 拆分；Lean 自己的并行展开（`Elab.async` 默认开，调研报告）是进程内的线程并行，受 `LEAN_NUM_THREADS` 约束，不算 krino 的拆分。
- **拆分正确性的测试**：拆分前后的结果相同。对 Lake 构建：不同并行度下产物与导出的摘要相同（以 S03 的确定性测试为前提）；对检查：串行与并行的检查结论相同；对模块化检查：模块化结论与整体结论相同（在冻结样例上）。

不做的事：J12 不实现并行 Job（krepi AP07）；不定 Lake 的调度（W 域）；不定模块化检查的语义（S13）。

**示例**

- 4 核 Pi 5：一个 Python 作业占 1 核、一个绘图作业占 1 核，证明作业得 2 核；Lake 构建以 2 个 `lean` 进程并行编译模块，检查请求在构建之后串行跑两个检查器。
- 拆分正确性：冻结工程在并行度 1、2、4 下构建，导出摘要相同；若不同，登记为发现（导出不确定，S03），拆分的承诺撤回。
- 负例：并行跑两个检查器使峰值超过作业的内存上限，作业终于 `resource_exhausted`。作业层应在排队阶段据画像（J06）选择串行，不该让这种情况发生；测试断言选择正确。
- 负例：Lake 构建在额度为 1 时仍起了 4 个 `lean` 进程（读了硬件并发）。krepi 的资源作用域在设备上会限住总量，但主机上要由 krino 的测试抓住：断言同时存活的 `lean` 进程数不超过额度。Lake 的并行度入口是否可由环境设定未核对（E16、W 域确认）。
- 退化：父作用域只有 1 核，所有拆分退化为串行，结果相同。

**理论基础**

- **任务图调度**：可拆分工作是一张有向无环图，在 p 个核上的完成时间受关键路径与总工作量约束（Brent 定理一类结论）；拆分只在独立子图之间做。
- **结果不变性**：拆分是性能优化，不能改变语义；“拆分结果正确”是一条元性质（对任意合法的拆分，结论相同），可用性质测试抽样检查，在小工程上穷举拆分。
- **确定性的前提**：比较拆分前后的结果需要输出确定；导出逐字节确定与否是 S03 要测的事，J12 以它为前提。
- **嵌套额度**：进程内线程池的大小取所获额度（krepi KS06，`koine@5e653aa1:docs/research/krepi-target/ks-scheduling-time.md:462`），不改变 worker 线程的浮点环境（krepi「并行作业，Python 与 Lean 首样例」的条目原文，`koine@5e653aa1:plans/krepi-target-v0.4.md:39`）。

**实际应用**

- **Lake**：按模块并行构建（调研报告）。
- **`leanchecker` 默认模式**：按模块并行（`IO.asTask`），`--fresh` 单模块单线程（调研报告，已核实）。
- **con-leche 的 `main_modular`**：按模块检查并能每模块起一个新进程以限制内存（调研报告，已核实）。
- **Coq/Rocq 的异步证明与 `vio`/`vos` 编译**：证明体可推迟并行检查（凭通行资料，未核对）。
- **Mathlib CI**：大规模并行构建，结果以缓存分发（调研报告）。
- **krepi 的“批量独立求值”**：krepi 0.4 的具名可拆分作业类型（`koine@5e653aa1:plans/krepi-target-v0.4.md:39`），krino 的模块构建是第二个使用者。

**接口与结果**

```rust
pub enum SplitKind { LakeModules, CheckerFanout, ModularCheck }
pub struct SplitPlan { pub kind: SplitKind, pub units: Vec<UnitRef>, pub edges: Vec<(usize, usize)>,
                       pub parallelism: u16 }
pub struct SplitEvidence { pub kind: SplitKind, pub sample: SampleId,
                           pub serial_digest: Digest, pub split_digests: Vec<(u16, Digest)> }  // 按并行度
```

结果：krino 的“可拆分工作声明”（一页文档，随交付计划）列出三类拆分、各自的前提与证据；作业记录写实际的拆分与并行度。

**前置条件**

- krepi：AP07（并行 Job 与嵌套额度，0.4）、KS06（0.4）、KS13（0.8）、KS03（跨核记账，0.3）；krepi「并行作业，Python 与 Lean 首样例」（0.4）。
- 本项目：J05、J06、S03（确定性）、S13（模块化检查的语义）、W01（Lake 工程作为作业）、E16（Lake 的并行度入口）。

**工程要点**

- 0.1 在主机上做拆分声明与证据（冻结工程在 1、2、4 的并行度下构建与导出）；0.4 在设备上重做，证据随作业记录。
- 检查器的扇出默认串行；当 J06 的画像表明两个检查器的峰值之和在上限内时才并行。
- 模块化检查只在 S13 选定模块化语义之后启用；在此之前声明里写“不拆”。
- **规模（研究推算）**：声明与主机证据 1 个任务（2 个 PR）；0.4 的设备证据随 Z10。

**验证方法**

- 主机（A1）：并行度 1、2、4 下的摘要比较；性质测试：对冻结小工程的随机拓扑排序，构建结果相同；串行与并行的检查结论相同。
- 负例：引入一个故意不确定的导出（例如依赖哈希表遍历次序的元程序），断言比较能发现差异。
- 设备（0.4）：证明作业与 Python 作业同时运行一次（LG15 的工程要点：「独立的 Python 作业与证明作业同时运行要单独验一次」，`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:987`），收据由 krepi 取，krino 交样例。

**版本落点**

0.1：主机部分；0.4：设备部分。照代码目录。

**风险**

- **导出不确定**：若导出随线程数或调度变化，“拆分结果相同”只能比较检查结论，不能比较摘要；S03 的确定性测试结果决定 J12 的证据形式。
- **8 GB 上的并行收益有限**：内存而不是核数可能是瓶颈（调研报告的判断，推断）；拆分的默认要保守。

### J13 Linux 路径产物的交接

**功能描述**

J13 定 krino 0.5 配 krepi 0.9 时，Linux 路径上官方工具链产出的东西怎样进入原生的检查。背景：krepi 0.9 的门第 3 项是「未修改的 Linux 程序在兼容环境里运行（官方 Go 工具链、官方轮子、官方 Lean 发行包）；CAP-13、CAP-21 里用 Linux 路径验收的部分（包安装、二进制扩展、官方 Lean 工具链）在本版关闭」（`koine@5e653aa1:plans/krepi-target-v0.9.md:63`）；Linux 兼容环境里的进程要不要一条调用文档与 Job 的通路是 krepi 0.8 实例化时问的 Q-107（`koine@5e653aa1:plans/krepi-target-v0.8.md:82`），研究的推荐是 1.0 之前不做（`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:751`）。

在 Q-107 不给通路的前提下，J13 的推荐做法（研究的推荐）：

1. **只交文件，不交进程。** 用户在 Linux 环境的终端里用官方工具链（E20）展开并导出（`leanexport`，S01），把 NDJSON 导出与陈述所在的源文件经存储的文件导入（powerbox 一类的用户授权）放进文档，作为证明单元的附件。不存在从 Linux 进程到文档或 Job 的程序通路。
2. **原生 PF-K 照常检查。** krino 把导入的导出当作对手可控的数据封存（S03），由原生 PF-K 跑两个检查器与分析器；导出首行 `meta` 的 Lean 版本与 githash 写进记录，不认识的格式版本拒绝（S01）。
3. **陈述对照用原生 PF-C。** 陈述侧导出要由原生的 PF-C 从文档里的陈述源产生（S02、S08）；若原生 PF-C 不可用（例如 krepi Q-098 把原生 Lean 缩小），陈述对照记为“未做”，按默认策略（S09）验收不满足。
4. **记录写明路径。** 检查记录写“导出来自 Linux 路径的官方工具链，展开未在 krino 的作业中进行，未受 krino 的预算与分权”；`.olean` 两边不混用（E20：第 21 题之后两边的 githash 与大数标志相同，装载器不再挡，靠目录分开与缓存键中的构件清单摘要，S14）。
5. **措辞。** 这类记录在验收满足时的措辞与原生路径区分（I02、I03 定词）；是否允许它显示为“证明通过”是 0.5 实例化时要问的题（目标全集 0.5 一节；研究的推荐：接受，原生 PF-C 从文档中的陈述源做陈述对照，措辞注明“Linux 路径导出”）。

不做的事：J13 不实现 Linux 兼容层（krepi LX 域）；不定官方工具链的安装（E20、W15）；不为 Linux 进程设计通路（Q-107 归 krepi）。

**示例**

- 用户在 Linux 终端里 `lake build` 一个工程并 `lake env leanexport Foo.lean -- Foo.bar > foo.ndjson`（命令形状照调研报告的说明，未在 Linux 路径上实测）；经文件导入把 `foo.ndjson` 与 `Foo.lean` 放进文档；按“检查证明”，原生 PF-C 从 `Foo.lean` 产生陈述侧导出，原生 PF-K 检查 `foo.ndjson`，记录写“Linux 路径导出”。
- 负例：导出的 `meta` 写着 krino 不认识的格式版本（例如 3.2.0 而 krino 钉的检查器只认 3.1.0，事实核验）。拒绝，记录写“导出格式不受支持”，不跑检查器。
- 负例：导出与源不对应（用户导入了另一个工程的导出）。陈述对照不通过（S08），验收不满足。
- 负例：一个 Linux 程序试图直接写文档的检查记录值。没有通路，也没有句柄，不可能；即使经文件导入一份伪造的“记录”，文档服务也只认预绑定的 PF-K 会话（J09）。
- 退化：Q-107 后来给了 Linux 进程一条窄通路，krino 可以把 Linux 环境里的 `lean` 作为 PF-C 的一种 worker（只限 PF-C，永不作 PF-K）；J13 的文件交接仍保留为离线做法。

**理论基础**

- **以数据代替通路**：跨信任域的最小接口是“一份可完全重新核对的数据”；导出正是这种数据，PF-K 从空环境重放，不信任产生它的一方（J01 的同一原理）。
- **出处记录**：检查记录要如实写出结论所依赖的东西（krino 范围页 :21「keeps a record of what each result rests on」）；Linux 路径的展开不在 krino 的分权与预算之内，这一事实属于出处。
- **陈述的锚**：导出本身不能证明“它证明的是用户想要的命题”；陈述对照把导出锚定在文档里的陈述源上（S08）。

**实际应用**

- **`lake check` 与 comparator**：导出跨边界、检查在另一侧，正是这一做法；comparator 另比较挑战与解答的陈述（调研报告）。
- **Kernel Arena**：检查器读别处产生的导出文件（事实核验）。
- **Mathlib CI 的 `leanchecker --fresh`**：在同一工具链上重放（调研报告）；krino 的 Linux 路径交接是跨工具链构建的版本，要求两边的 Lean 版本在检查器的支持范围内（调研报告的推断，一份规划草案同）。
- **证书检查**：SAT 求解器输出 DRAT 证书、由独立的小检查器检查，求解器不受信任（凭通行资料，未核对）。

**接口与结果**

```rust
pub enum ExportOrigin { NativeJob(JobId), LinuxPathImport { file: AttachmentId, toolchain: ToolchainId } }
pub struct ImportedExport { pub origin: ExportOrigin, pub digest: Digest, pub meta: ExportMeta }
pub enum StatementSide { NativePfc(Digest), NotAvailable }   // NotAvailable 时 S09 默认策略不满足
```

结果：检查记录多一个字段 `export_origin`；状态与措辞由 I03 按它区分。

**前置条件**

- krepi：LX 域的 Linux 兼容环境（0.9）、LG23（Linux 路径上的语言生态验收，0.9，`koine@5e653aa1:plans/krepi-target-codes.md:425`）、Q-107、存储的文件导入与 powerbox 转授（AP13）。
- 本项目：E20（官方工具链并存）、S01（导出与版本头）、S02、S08（陈述侧与陈述对照）、S03（封存附件）、S09（策略）、I03（措辞）。

**工程要点**

- 导入的导出不经 PF-C，所以 J08 的快照与 J05 的预算对它不适用；记录里这几栏写“不适用（Linux 路径）”。
- 检查器的版本范围：krino 钉的检查器组合（S06）要覆盖 Linux 路径所装官方工具链的导出格式；两边的 Lean 版本不同时，按 W11 的版本政策处理（钉同一版本是最简单的做法）。
- **规模（研究推算）**：0.5 的交接 1 个任务（2 个 PR）。

**验证方法**

- 设备（0.5）：在 krepi 0.9 的 Linux 环境里用官方工具链导出冻结样例，经文件导入交原生 PF-K，检查结论与原生路径的导出相同（同一 Lean 版本时）；格式版本不符、导出与源不对应两条负例。
- 收据：krepi 0.9 门第 3 项的 Linux 路径收据由 krepi 取；krino 的这一交接是否进 krepi 0.9 的联合验收由 krepi 0.9 实例化定（事实核验：krepi 0.9 的门不点名 krino），经 Z14 提请。

**版本落点**

0.5。照代码目录。

**风险**

- **krepi 0.9 的门不点名 krino**：krino 0.5 配 krepi 0.9，但 krepi 0.9 门第 3 项只写官方 Lean 发行包，不写 krino（事实核验，已核实）；J13 的设备收据可能没有对应的 krepi 门项（研究时已列为对负责人决定的疑问，见共用约定）。
- **原生 PF-C 不可用**：若 Q-098 缩小原生 Lean，Linux 路径导出只能检查、不能做陈述对照，按默认策略不满足；这会让 Linux 路径的检查在界面上永远不是“证明通过”。是否接受在 0.5 实例化时问负责人（目标全集 0.5 一节）。
- **用户混淆**：“Linux 终端里 `lake build` 成功”与“krino 检查通过”是两回事；措辞与状态由 I03 区分，J13 只保证记录写明路径。

## 域内依赖与建议顺序

依赖关系：

- J01 是全域的地基：J02 的作业种类按角色执行，J05 的预算、J08 的快照与暂存按角色分配，J09 的提交只给 PF-K。
- J02 → J03：作业种类与复合作业决定状态机的合成表。
- J03 → J04：取消是状态机的一部分；J04 的四个时刻与强杀是外壳。
- J05 ← J06：预算的数值来自 J06 的画像与预算表；J06 依赖 Z01 的测量方法与 W13 的冻结工程。
- J07 依赖 G04、G05 的结果类型；J08 依赖 S03（封存）、S14（缓存）、W03（锁定）。
- J09 依赖 S10（记录）、S03（摘要）、E13（检查器二进制）与 J03 的提交闸；J11 依赖 J09 与 G01–G03。
- J10 依赖 E02–E05（L0 的运行库与交叉构建）与 J03–J07；J12 依赖 J05、J06 与 S03 的确定性测试；J13 依赖 E20、S01、S02、S08。
- 跨项目：kosmo 的 W14（作业客户端）与 krepi 的 AP04–AP07、AP11 是本域在设备上的承接方；竞态规则 kosmo 已定（B38），经 KD-180 告知 krepi，krepi 未定（KD-180 为 OPEN）。

建议顺序（与版本落点一致）：

1. 0.1：J01（角色与主机模拟）→ J02、J03（种类、状态机与穷举）→ J04、J05、J07、J08（取消、预算、输出、快照的主机实现）→ J06（Pi 5 8 GB 参考预算表，与 Z01 的测量相邻）→ J12（拆分声明与主机证据）。J10 的样例集可在 0.1 末尾先写主机版（研究的推荐）。
2. 0.2：J10 的 L0 程序部分（样例、期望、绑定层）、J04 与 J05 的首样例部分、J06 的首样例画像。
3. 0.3：J06 的设备画像（注明映射或退回路径）。
4. 0.4：J10 的三类 worker 部分 → J01 的 krepi worker 部分 → J09、J11（端点与文档）→ J02–J05、J07、J08、J12 的设备部分。
5. 0.5：J13。

## 未纳入本域的内容

- 每类作业产出的语义：检查与可信基（S01–S14）、目标与诊断（G01–G13）、编译与运行（Y01–Y11）、Lake 工程（W01–W15）。
- 停止控制的界面（I10）、输出的呈现（I09）、“证明通过”的措辞与状态词汇（I02、I03）、检查证明命令的焦点分派（I12）。
- 测量方法（Z01）、整机的时延与存储预算（Z02）、负例与金样语料（Z03）、威胁模型（Z08）、krepi 的联合测试与收据（Z09）、对 krepi 的表态与计划变更请求的清单（Z14）。
- 运行库层的线程、栈、用量查询与临时目录的移植（E04、E06、E08），检查器的设备构建（E13），官方工具链的并存（E20）。
- krepi 的 Job 服务、文档服务、隔离 worker、资源作用域、执行权与强杀的机制本身（krepi 交付，krino 范围页 :41–:45）。
- 远程计算：范围页写“至多是以后的选项”（krino 范围页 :126–:127），本域不设远程作业。

## 参考文献

**J01 三类工作进程的分权**

- `krino@cfb0019:docs/scope.md:85`–`:100`、`:117`–`:119`、`:143`–`:145`（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:943`–`:1003`（LG15，已核对）；`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:316`–`:350`（SL04，已核对）；`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`（ADR-0020 决策 7，已核对）；`koine@5e653aa1:plans/krepi-target-v0.8.md:48`（已核对）。
- Lean FRO，`src/lake/Lake/CLI/Check.lean`，v4.36.0，https://github.com/leanprover/lean4/blob/v4.36.0/src/lake/Lake/CLI/Check.lean#L30 （已核对（本地副本））。
- Lean FRO，`src/Lean/Server/README.md`，v4.36.0，https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Server/README.md#L38 （已核对（本地副本））。
- lean4#15055（`lake check` 的权限分离进程），转引调研报告（已核实于调研报告）。
- J. H. Saltzer、M. D. Schroeder，“The Protection of Information in Computer Systems”，1975（未核对）。
- Chromium，Site Isolation 设计文档（未核对）。

**J02 作业种类与作业模型**

- `krino@cfb0019:docs/scope.md:69`、`:74`–`:83`、`:136`–`:137`、`:153`（已核对）。
- `koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1132`–`:1199`（kosmo 的 W14，已核对）；`koine@5e653aa1:plans/kosmo-target-scope.md:732`（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:353`–`:406`（AP04，已核对）。
- Lean FRO，`src/Lean/Server/FileWorker.lean`，v4.36.0，L607（已核对（本地副本））。
- 规划草案的作业粒度探针（项目组工件目录，候选研究，不入库）。
- Kernel Arena，results.json 的 checkers 说明，https://arena.lean-lang.org/results.json ，2026-12-08 取得（已核实于事实核验）。

**J03 作业状态机与唯一终态**

- `koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1147`、`:1172`、`:1188`–`:1189`（已核对）。
- `koine@5e653aa1:progress/projects/krepi-0.1.md:189`（KD-180，已核对）。
- `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:407`–`:460`（AP05，已核对）。
- Microsoft，Language Server Protocol Specification 3.17（`RequestCancelled`、`ContentModified`），转引 krepi 与 kosmo 研究（已核对于原研究）。
- Jupyter，Messaging documentation（`execute_reply` 的 `aborted` 弃用），转引 kosmo W14（已核对于原研究）。

**J04 取消、强杀与停止**

- Lean FRO，`src/runtime/interrupt.cpp` L17–L107，`src/Lean/Server/RequestCancellation.lean` L17–L40，`src/runtime/process.cpp` L392–L396，`src/Lean/Util/Heartbeats.lean` L24–L26，v4.36.0（已核对（本地副本））。
- `koine@5e653aa1:plans/krepi-target-v0.4.md:45`（已核对）；`koine@5e653aa1:progress/projects/krepi-0.1.md:242`（KD-328，已核对）。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:979`–`:1060`（kosmo 的 C11，已核对）。
- Erlang/OTP，Supervisor 的 shutdown 规格（缺省 5000 毫秒），转引 krepi AP05（已核对于原研究）。

**J05 预算与额度**

- Lean FRO，`src/runtime/object.cpp` L1106–L1113，`src/runtime/memory.cpp` L77–L152，`src/runtime/thread.cpp` L24–L30、L155，`src/util/shell.cpp` L167–L182，v4.36.0（已核对（本地副本））。
- `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:461`–`:515`（AP06）、`:516`–`:560`（AP07）；`koine@5e653aa1:docs/research/krepi-target/ko-objects-capabilities.md:1070`（KO17）；`koine@5e653aa1:docs/research/krepi-target/ks-scheduling-time.md:458`（KS06）、`:841`（KS13）（已核对）。
- 调研报告（检查器线程与资源，项目组工件目录）。
- Linux kernel，Control Group v2 文档（`memory.max`、`cpu.max`、`pids.max`），https://docs.kernel.org/admin-guide/cgroup-v2.html （未核对）。

**J06 内存预算来自实测**

- `krino@cfb0019:docs/scope.md:140`–`:142`、`:179`–`:182`（已核对）。
- 调研报告（项目组工件目录；外部数字的标注照录）。
- 事实核验（项目组工件目录，已核实）。
- `koine@5e653aa1:plans/krepi-target-codes.md:99`（KM24）、`:558`（KM02）；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:931`（已核对）。
- Zulip 存档，“desktop processors for using lean and other proof assistants”，2025-12-23 的帖子，https://leanprover-community.github.io/archive/stream/113488-general/topic/desktop.20processors.20for.20using.20lean.20and.20other.20proof.20assistants.html （已核实于 事实核验，带时间引用）。

**J07 有界输出、进度与消息**

- `krino@cfb0019:docs/scope.md:139`–`:140`（已核对）。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:895`–`:978`（kosmo 的 C10，已核对）。
- `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:353`–`:406`（AP04 的五类事件流与保留容量，已核对）。
- Lean FRO，`src/Lean/Server/FileWorker.lean` L498–L527（旧版本诊断在出口丢弃），转引调研报告（已核实于调研报告）。

**J08 只读快照、版本绑定与私有暂存**

- `krino@cfb0019:docs/scope.md:69`、`:86`–`:87`、`:131`–`:135`（已核对）。
- Lean FRO，`src/runtime/io.cpp` L1263、L1309，`src/lake/Lake/Config/PackageConfig.lean` L63，`src/lake/Lake/Config/Env.lean` L135、L176–L180，`src/lake/Lake/CLI/Check.lean` L348–L352，v4.36.0（已核对（本地副本））。
- 事实核验（项目组工件目录，`uv_os_tmpdir` 的更正）。
- Nix 手册的沙箱构建；Bazel Remote Execution API（未核对）。

**J09 认证的检查端点与结论提交**

- `krino@cfb0019:docs/scope.md:101`–`:107`（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:724`–`:775`（AP11，已核对）；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:955`、`:985`（已核对）。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:803`、`:810`（kosmo 的 U08，已核对）。

**J10 与 krepi Job 服务的接合**

- `koine@5e653aa1:plans/krepi-target-v0.4.md:39`、`:45`（已核对）；`koine@5e653aa1:plans/krepi-target-codes.md:311`–`:318`（AP04–AP11 的落点，已核对）。
- `koine@5e653aa1:docs/architecture/interfaces.md:17`、`:26`、`:27`、`:29`、`:51`（IF-02、IF-11、IF-12、IF-14 与共同标识，已核对）。
- `koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1173`、`:1189`（B25 与协议向量，已核对）。
- `koine@5e653aa1:progress/projects/krepi-0.1.md:189`、`:242`（KD-180、KD-328，已核对）。

**J11 与 krepi 文档服务的接合**

- `krino@cfb0019:docs/scope.md:69`、`:90`–`:91`、`:153`（已核对）。
- `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:728`–`:763`（AP11，已核对）。
- `koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1179`（已核对）。
- `koine@5e653aa1:plans/krepi-target-v0.8.md:29`、`:55`（已核对）。

**J12 并行作业与可拆分工作**

- `krino@cfb0019:docs/scope.md:70`（已核对）。
- 调研报告（项目组工件目录）。
- `koine@5e653aa1:plans/krepi-target-v0.4.md:39`（已核对）；`koine@5e653aa1:docs/research/krepi-target/ks-scheduling-time.md:462`（已核对）；`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:987`（已核对）。
- R. P. Brent，“The Parallel Evaluation of General Arithmetic Expressions”，1974（未核对）。

**J13 Linux 路径产物的交接**

- `koine@5e653aa1:plans/krepi-target-v0.8.md:82`（Q-107，已核对）；`koine@5e653aa1:plans/krepi-target-v0.9.md:63`（已核对）；`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:751`（已核对）。
- 事实核验（项目组工件目录，已核实）。
- 调研报告（项目组工件目录）；一份规划草案的同一判断（项目组工件目录，候选研究）。

---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
codes: [I01, I02, I03, I04, I05, I06, I07, I08, I09, I10, I11, I12, I13]
---

# krino 目标域 I：界面与交互

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文展开 [krino 目标全集](../../../plans/krino-target-scope.md) 的 [代码目录](../../../plans/krino-target-scope.md#代码目录) 中 I 域的代码 I01–I13，每个代码一节，按功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项写。本文是候选研究，不代表方案已被采纳或任何功能已验收；代码、名称与落点以目标全集为准。

写法照 [共用约定](../krino-target-foundations.md)，与 kosmo 目标研究（`koine@5e653aa1:docs/research/kosmo-target-foundations.md` 的“研究层的读法”）相同：

- 负责人 2026-12-08 的决定写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../../decisions/0087-krino-project.md)；研究的推荐写作“研究的推荐”，推断写作“推断”。研究发现的对决定的疑问不改写决定，写在 [未纳入本域的内容](#未纳入本域的内容) 之前的各节“风险”中；汇总、读法与承接见共用约定页的 [各研究之间的分歧及其读法](../krino-target-foundations.md#各研究之间的分歧及其读法)。
- 裸码一律指 krino 的代码；kosmo 的代码写作“kosmo 的 C12”“kosmo 编程与证明版的 U08”；krepi 的代码首次出现带“krepi”（AP11、SL04）；kyto 的任务写作 `kyto/0.1/E00/T01`。
- 行号引文钉提交：`koine@5e653aa1:路径:行`；`krino 范围页 :行` 是 `krino@cfb0019:docs/scope.md:行` 的简写。kosmo 研究文档按入库时的 krepi 旧编号写成（如“krepi 0.4「Lean 与形式化工作台」”），本文转述时按现行编号读（该条目现在 krepi 0.8，`koine@5e653aa1:plans/krepi-target-v0.8.md:48`），原文照录处注明旧号。
- 外部资料写 URL 与版本或日期，标“已核对”（研究或核验时读过原文或源码）、“检索摘要”、“部分核对”、“未核对”（凭通行资料）。Lean 源码凡标“已核对”的，读的是 v4.36.0（`611c117b`）的本地副本或该标签的原文件。结论标“已核实”“推断”“未知”。
- 代码块中的 Rust 或伪代码是研究草图，只说明接口的粒度，名称都是拟定；crate 名都是暂名。

## 域概览

I 域是 krino 与使用者之间的一层：使用者怎样发出展开、取目标、检查、编译、运行与停止，以及每一种结果怎样被说出来、画出来。它有三个时期，界面形态各不相同：

| 时期 | krino 版本 | 界面形态 | 依据 |
| --- | --- | --- | --- |
| 主机检查台 | 0.1 | 主机上的命令行与行模式；没有图形界面 | 负责人已定（krino 第 1、9 题，2026-12-08） |
| 设备上的引擎 | 0.2、0.3 | 无 krino 自己的图形界面；设备上的运行经 krepi 的 Job（0.2）与 shell（0.3）发起，krino 的命令行是唯一的前端（推断，见 I01 的版本落点） | 负责人已定（krino 第 5 题）；kosmo 的 C07、C08、C12 都在编程与证明版（`koine@5e653aa1:plans/kosmo-target-scope.md:169`–`:174`） |
| 设备工作台 | 0.4 起 | 建在 kosmo 控件上的证明区域与证明工作台应用 | 负责人已定（krino 第 9 题选项文字：“krino 0.4 在 kosmo 控件上做证明区域”） |

本域的代码分属四组：

- **措辞与契约**：“证明通过”的显示规则与主机措辞（I02）、状态词汇与显示表（I03）、IF-25 证明一份（I04）。它们在 0.1 定 v0，是本域其余代码与 kosmo 的输入。
- **主机前端**：行模式前端与命令（I01）、行模式下的停止（I10 的 0.1 部分）、目标视图交互的录制部分（I06 的 0.1 部分）。
- **设备工作台**：证明区域的提供方（I05）、目标视图与诊断列表的交互数据（I06）、检查记录面板与可信徽标的数据（I07）、终端与运行输出（I09）、停止控制（I10）、检查证明命令（I12）、证明工作台应用（I13）。
- **输入与限制**：Unicode 缩写表与展开钩子（I08）、学习活动与考试模式中的限制（I11）。

与相邻各域的分工（照共用约定的 [域间边界](../krino-target-foundations.md#域间边界)）：

- **G 域**定目标、诊断、进度的数据类型、位置单位的换算与取数通道（G04–G10）；I04 定它们在 IF-25 中的契约与版本，I06 定光标与视图的交互。G13 的录制数据是 I04 的随附测试数据。
- **S 域**定验收策略的语义（S09）、检查记录的字段（S10）与结论的状态模型（S11）；I02 定“证明通过”的显示规则，I03 定措辞与显示表，I07 定记录在面板中的次序与徽标的数据。
- **J 域**定作业状态机、取消与强杀、有界输出、认证端点与文档服务的接合（J03、J04、J07、J09、J11）；I10、I09、I12 是它们在界面上的入口与呈现。
- **Y 域**定运行的退出原因、受限画布与受限模式要关的入口（Y06、Y08、Y09）；I09 呈现，I11 写限制在学习活动与考试中的读法。
- **Z 域**的 Z11 定取用 kosmo 框架的机制，Z13 把键盘意见交 kyto，Z10 定流程 4 的 krino 部分。
- **kosmo** 给控件与可信绘制：代码编辑器 C07、高亮与诊断显示 C08、终端 C09、输出视图 C10、区域内停止 C11、诊断列表与目标视图 C12、受限画布 C13、证明区域与检查记录 U08、工作进程界面政策 U14、区域协议 W12、全局停止 H05、受限模式界面 H10、输入法 K09。本域只写 krino 交给它们的数据与 krino 一侧的规则，不重写控件。

对整个域有约束的负责人决定（2026-12-08）：

- 第 1 题：现在立项，0.1 写代码，做主机检查台。
- 第 9 题：主机期只做行模式，GUI 等 kosmo 编程与证明版的控件；选项文字还写“不增加 kosmo 的计划变更”。
- 第 10 题：IF-25 的证明一份由 krino 规定、kosmo 会签；选项文字写“写进立项 ADR，同时改 interfaces.md 的规定方一句”。
- 第 12 题：Unicode 符号用缩写展开，krino 给缩写表，kosmo 在编辑器或输入法给展开钩子，并作为意见提给 kyto 的键盘选型。
- 第 4 题：默认验收策略只认三条标准公理，两个检查器都接受才算；这是 I02、I03 所显示的结论的来源。

各代码的位置与首个消费者（位置是候选，crate 名是暂名，以 krino 交付计划的布局为准）：

| 代码 | 所在位置（候选） | 首个消费者或场景 |
| --- | --- | --- |
| I01 | `crates/krino-cli/` | 0.1 的主机演示与托管 CI 的会话脚本 |
| I02 | `crates/krino-view/`（纯函数） | I01 的输出；以后 kosmo 的 U08 |
| I03 | `crates/krino-view/`（显示表） | 同上 |
| I04 | `crates/krino-view/` 的类型与 `docs/interfaces/if-25-proof.md`（暂名）的契约文字与测试向量 | kosmo 的 C12、U08 |
| I05 | `crates/krino-region/` | 整机流程 4 的证明区域 |
| I06 | `crates/krino-view/`（查询状态机）与 `crates/krino-region/` | kosmo 的 C12 |
| I07 | `crates/krino-view/`（记录视图模型） | kosmo 的 U08 |
| I08 | `data/abbreviations/`（暂名）与需求文档 | kosmo 的 C07 或 K09；kyto 的键盘选型 |
| I09 | `crates/krino-region/` | kosmo 的 C10、U12 |
| I10 | `crates/krino-cli/`（0.1）与 `crates/krino-region/`（0.4） | 行模式的 Ctrl-C；kosmo 的 C11 |
| I11 | `crates/krino-region/` 与给 krepi 的入口清单 | CAP-19、CAP-20 |
| I12 | `crates/krino-region/` | kosmo 的焦点分派 |
| I13 | `crates/krino-app/`（与 I05 同一个应用） | krepi 0.8 门第 3 项所等的证明工作台应用 |

版本上，本域分布在 0.1、0.4、0.5 与 1.0：0.1 有 I01–I04、I06、I08、I10 的主机部分；0.4 有 I02–I13 的设备部分；0.5 有 I11 的学习活动部分与 I13 的桌面联合部分；1.0 冻结 I02–I04。0.2、0.3 没有本域的代码（照代码目录；研究推导的不同见 I01）。

## 域内共同约定

- **措辞由 krino 定，样式由 kosmo 定。** 每种状态有一个稳定的记号（如 `check.accepted`），krino 给记号的含义与默认英文文字，kosmo 给样式（图标、颜色、位置）。不同状态族不共用样式：`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:818`「“运行完成”“编译完成”“检查完成”与“证明通过”各有一种样式。」。界面语言在 kosmo 的首个设备版本之前另定（kosmo 的 B59，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md` 的 C02 一节），所以 krino 只交记号与英文默认文字，中文是本文的描述用语，不是界面文字。krino 是公开仓库，公开文字用英文（推断，照 kosmo、krepi 的先例）。
- **可信结论不由工作进程自称。** `krino 范围页 :104`–`:106`「The document service checks the pre-bound checker endpoint and the digests and never accepts a result that a process marks as verified by itself.」。所以“证明通过”与徽标只按文档服务核对过的记录显示，工作进程只交结构化数据（I02、I07）。
- **结果只对源版本显示。** `krino 范围页 :131`「Diagnostics and results are shown only against the source version they were computed from.」。每条进入界面的结果带源版本，旧版本的结果不标在新文本上（I04、I06）。
- **主机不是设备证据。** 主机上跑通的东西只算开发辅助：`krino 范围页 :125`–`:127`「A build assisted by a host computer may be used during development, and remote computation is at most a later option; neither replaces the local chain.」。录制的 Lean 输出只作测试数据：`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:97`「| 录制的 Lean 输出 | krino | 证明区域的测试输入，只作测试数据，不作设备链路的证据（U08） |」。
- **作业不阻塞界面。** `krino 范围页 :136`–`:137`「Proof jobs never block the GUI and never drive the display directly; they return typed results that kosmo's views show.」。行模式同理：命令行前端只读作业结果，不在前端线程里展开或检查。
- **测试与时间无关。** 照 kosmo 的护栏 8（`koine@5e653aa1:plans/kosmo.md:198`「测试与时间无关。截止时间经注入的时钟读取，作业的先后由可控的测试后端安排」），本域的节流、合并与宽限期在测试中按事件计数，墙钟只在设备测量中出现。
- **只用按键。** 设备上的每个操作都有键位（kosmo 的 B55）；本域交出的交互数据（I06、I12）不以指点为前提。
- **契约不共享代码。** kosmo 的框架不依赖 krino 的 crate（框架不依赖应用，推断，照 `koine@5e653aa1:plans/kosmo.md:244` 所写“三者的界面建在 kosmo 框架上……三者的应用与其中的计算在各自仓库”）。所以 IF-25 以契约文字加测试向量交付：krino 仓库存放 JSON 测试向量，kosmo 在自己的测试中锁定所取的向量版本（I04）。

## 子功能

### I01 主机行模式前端与命令

**功能描述**

I01 是 krino 0.1 唯一的前端：主机上的命令行程序 `krino`（暂名），以子命令或行模式会话发出展开、取光标处目标、检查、编译、运行与停止，输出人读的行与机读的记录。负责人已定（krino 第 9 题，2026-12-08）：“只做行模式，GUI 等 kosmo”；选项文字是“krino 主机期用命令行/行模式前端；krino 0.4 在 kosmo 控件上做证明区域；不增加 kosmo 的计划变更”。

两种用法：

- **子命令**：`krino elab <file>`、`krino goal <file> <pos>`、`krino check <file> <decl>`、`krino compile <target>`、`krino run <artifact>`、`krino show <job>`；每次一个作业，退出码表达结论（见接口一项）。供脚本与 CI 使用。
- **行模式会话**：`krino session` 从标准输入逐行读命令、写结果到标准输出，命令之间保留作业与源版本的状态；整行读入，不读写终端属性。供演示与会话脚本测试使用，做法照 kosmo 0.1 的行模式（`koine@5e653aa1:docs/research/kosmo-target/i-platform-integration.md:360`「只用 `std`，整行读入，不读写终端属性。它是 0.1 唯一在 `v0.1.0-dev.1` 就可交互的入口，也是管道与会话脚本测试的入口。」）。

输出分两层：人读的行（照 I03 的记号与默认文字）与机读的记录（`--json`，每行一个照 I04 序列化的对象）。机读记录与 G13 的录制包同一种格式，所以录制包就是行模式会话的输出（推断）。

位置的写法：`<pos>` 接受 UTF-8 字节偏移（`@b1234`）或“行:列”（`12:5`，列按 Unicode 码点计，便于人读）；前端在调用 G07 的换算之后只把 UTF-8 字节偏移交给作业，界面层不出现 UTF-16。

明确不做：编辑器（使用者用自己的编辑器改文件，`krino` 只读文件快照）；补全、跳转与重构（Lean 的编辑器扩展已有，见 G12）；原始终端模式与行内编辑（kosmo 的 I04 把原始模式列为 0.3 可选，krino 没有对应需求）；图形界面（第 9 题）。

**示例**

会话（命令名、输出措辞都是示意，由承接任务的开工记录冻结；场景照研究的演示场景）：

```text
$ krino session < demo.txt
> elab Demo.lean
elab.done  Demo.lean@s1  errors 0  warnings 1   [host]
  warning Demo.lean:4:18-4:23 (bytes 77..82): declaration uses 'sorry'
> goal Demo.lean 4:18
goal  Demo.lean@s1 @b77  tactic
  case succ
  k : Nat
  ih : k + 0 = k
  ⊢ k + 1 + 0 = k + 1
> check Demo.lean add_zero'
check  con-ron: declined (non-standard axiom: sorryAx)   official kernel: accepted
acceptance  not met: unfinished 1 (sorryAx)   policy standard/v0
> check Demo.lean add_zero
check  con-ron: accepted   official kernel: accepted
acceptance  met   policy standard/v0
status  Policy met (host check, no document service)
> run Demo:main
run.done  exit 0   stdout 1 line: "true"
> eval-forever Loop.lean
job j7 running ... ^C
job j7 stopping (cancel requested)
job j7 cancelled
```

负例与被拒的情形：

- `check` 的结论满足策略，行模式也从不打印“Proof passed”（I02）。
- `run` 返回 `true` 只打印运行完成与退出原因，不进入任何检查状态。
- `goal Demo.lean 4:99`：位置超出行尾，打印 `error: position out of range`，退出码非零，不提交作业。
- `goal` 的位置落在证明之外：打印“此处没有策略证明”，与证明已完成时的“no goals”区分（Lean 的 `$/lean/plainGoal` 也分这两种：不在策略证明处返回 null，完成时返回 “no goals”，见 I06）。
- 未知命令：`error: unknown command`，会话继续。

**理论基础**

- **多前端共核。** 前端不持有状态，状态全在作业层与视图模型；同一事件脚本经行模式与以后的证明区域得到相同的视图模型记录。kosmo 的 I04 写明这一原则（`koine@5e653aa1:docs/research/kosmo-target/i-platform-integration.md:381`「多前端共核：前端不持有状态，状态全在核心」），Jupyter 的 Notebook、Lab 与控制台共用同一个内核协议是先例（kosmo 研究，已核对）。
- **人读与机读分开。** Unix 工具惯例是把给人看的文字与给程序读的格式分开（如 `git` 的 porcelain 与 plumbing），以免措辞调整破坏脚本（未核对出处，通行做法）。Lean 本身也这样：`lean --json` 以 JSON 输出消息（v4.36.0 `src/util/shell.cpp:190` 有 `json` 选项，已核对）。
- **会话脚本是可复现的证据。** 会话脚本经管道送入构建出的程序、两次运行逐字节相同，是 kosmo 0.1 行模式的验收办法（`kosmo/0.1/F03/T02` D1–D5，`koine@5e653aa1:docs/research/kosmo-target/i-platform-integration.md:423`），对 krino 同样适用：它把 0.1 的七个演示场景变成托管 CI 上的回归测试。
- **退出码只是摘要。** 退出码表达“这一次的作业是否满足所问”的布尔摘要，完整结论在记录里；以退出码把“验收满足”与“检查器拒绝作答”“出错”分开，避免脚本把“没跑成”读成“不满足”（推断）。

**实际应用**

- **Lean 与 Lake 的命令行**：`lean <file>` 展开并打印消息，`lean --json` 输出机读消息，`lean --run` 解释执行（已核对选项存在，v4.36.0 `src/util/shell.cpp`）；`lake build`、`lake env` 驱动工程（已核对）。它们是 krino 主机实现的下层，不是 krino 的前端。
- **leanprover-community/repl**：以 JSON 往返命令与环境快照的 Lean REPL，供机器学习与工具使用（检索摘要，未核对当前版本）；它说明“按命令粒度取结果”可行，krino 的取数通道选择在 G08。
- **独立检查工具的命令行**：`leanchecker --from-export`、comparator、SafeVerify 都以命令行加退出码给结论（已核对）。
- **Isabelle 的 `isabelle build`、Coq/Rocq 的 `coqc`、Agda 的批处理模式**：证明助手都有批处理入口，交互另走编辑器协议（未核对细节，通行做法）。
- **kosmo 的 I04**：0.1 的行模式只用 `std`、整行读入，是负责人已定的范围（`koine@5e653aa1:docs/research/kosmo-target/i-platform-integration.md:409`）。krino 要读 Lean 的 JSON 输出，必然要 JSON 解析的依赖，所以“只用 `std`”不能照搬，由 Z15 的依赖政策放行（推断）。

**接口与结果**

```rust
pub enum Command {
    Elab { unit: UnitPath },
    Goal { unit: UnitPath, at: PosSpec },              // PosSpec = Byte(u64) | LineCol { line, col_codepoints }
    Check { unit: UnitPath, decl: Name, policy: Option<PolicyRef> },
    Compile { target: TargetRef },
    Run { artifact: ArtifactRef, stdin: Option<PathBuf> },
    Show { job: JobId },
    Stop { job: Option<JobId> },                        // 会话中；子命令模式下由 Ctrl-C 产生（I10）
    Quit,
}
pub fn run_lines(input: impl BufRead, out: impl Write, session: &mut Session) -> ExitCode;
pub struct OutRecord { job: JobId, kind: RecordKind, unit: Option<UnitPath>,
                       source_version: Option<SourceVersion>, payload: If25Value }   // --json 的一行
```

退出码（研究的推荐，冻结在承接任务）：

| 退出码 | 含义 |
| --- | --- |
| 0 | 作业完成，所问的结论为“是”（展开无错误；检查的验收满足；编译完成；运行以 0 退出） |
| 1 | 作业完成，结论为“否”（展开有错误；验收不满足；运行非零退出） |
| 2 | 检查器拒绝作答，或只能得到“相对于所列假设成立” |
| 3 | 作业出错（工具链缺失、导出格式不认识、内部错误） |
| 4 | 作业被停止或超出预算 |
| 64 | 命令写法错误，没有提交作业 |

结果：每个作业在标准输出写一行终态与一份记录；“Proof passed”这个记号在主机构建中不存在（I02 的工程要点）。

**前置条件**

- 负责人已定（krino 第 1、9 题）。
- 作业模型与唯一终态（J02、J03）；取消（J04）；有界输出（J07）。
- 取数通道（G08）：主机上比较语言服务器的 worker、前端 API 与 REPL 之后选定；I01 只依赖 G04–G06 的类型，不依赖通道本身。
- 检查链（S01–S11）、编译与运行（Y01、Y02、Y06）。
- 措辞与序列化（I02–I04）。
- 主机上的 Lean 工具链来自官方发行包（Z15 定版本与摘要），托管 CI 只用 `ubuntu-24.04-arm`（ADR-0029 决策 4，`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:40`）。

**工程要点**

- **位置与顺序**：`crates/krino-cli/` 只做解析命令、调用作业层与渲染输出；状态机与显示表在 `crates/krino-view/`，以后证明区域复用。实现顺序：先 `elab` 与 `goal`（只要 G 域与作业层的主机实现），再 `check`（等 S 域），再 `compile`、`run`；会话模式最后。
- **确定性**：默认输出不含时间戳、绝对路径与进程号；`--json` 的键序固定；资源用量写进记录但不进人读行，以免会话脚本的期望随机器变化。
- **停止**：子命令模式下 Ctrl-C 要变成取消请求而不是直接终止 `krino` 本身（I10）；`std` 不提供信号处理，要一个精确锁定的小依赖或以子进程组实现，由 Z15 放行（推断）。
- **主机标记**：每一行终态在主机构建中带 `[host]`，与设备记录区分；记录中的 `platform` 字段写明主机系统与架构。
- **规模**：研究估计 1 个 M 级任务（不超过 4 个 PR，照 TS-03），不含 S、G、Y 域的实现。
- **陷阱**：Lean 的消息文字每月可能变，会话脚本的期望只比对 krino 自己的输出与结构化字段，不逐字比对 Lean 的消息正文（消息正文进录制包，按 Lean 版本分开存放）。

**验证方法**

- 会话脚本：七个演示场景各一份，经管道送入构建出的 `krino`，标准输出与期望逐字节相同，两次运行相同；托管 CI 运行，macOS 只记“本机核对”。
- 每个命令 1 个正例与至少 1 个负例（写法错误、位置越界、不存在的声明、未装工具链）。
- 表驱动：退出码与终态的对应穷举；任何输入都不产生“Proof passed”（与 I02 的测试共用）。
- 验证等级 A0（测试），照 Z04。

**版本落点**

0.1：主机部分；0.3：设备 shell 部分（按研究推导：0.2 与 0.3 没有 krino 自己的图形界面，设备上的 L1 要经 krepi 的 shell 运行 `lean` 与检查器，行模式前端在 0.3 仍是唯一的前端，E11、E21 的组件测试以它作入口）。主机的 `show` 命令按 S10 的字段次序打印记录；徽标与绑定的显示在 I07（0.4）。

**风险**

- 使用者期待编辑器式的体验，命令行显得简陋；与 VS Code 的 Lean 扩展重复（研究列出的风险）。缓解：I01 定位为检查台与测试入口，编辑交给使用者自己的编辑器。
- Lean 输出格式每月变，主机实现要随版跟改（E19、W11）。
- 主机命令行的作业模型若与设备上的 krepi Job 不同，0.4 要返工；缓解是 J 域的端口与契约测试共用一套（研究的主机守则）。

### I02 证明通过的显示规则与主机措辞

**功能描述**

I02 写“证明通过”在什么条件下出现，以及不满足这些条件时用什么措辞。规则的出处：

- `krino 范围页 :108`–`:114`「"Proof passed" appears only when an explicit acceptance policy is met. A successful compile, a program that returns true, a computer algebra simplification, the absence of tactic errors, a typeset proof template or a GUI display never counts as a passed proof, and "program ran" and "proposition verified" never share a status. A geometric observation, or a reference answer or score in a learning activity, is not a formal proof either.」
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:803`「结果：“通过”的字样只出现在 `Checked(Met)` 且记录经文档服务核对过的情形；检查记录作为带版本的值随文档保存，源或依赖改变后标为过期。」

研究的推荐把这两条合成三个合取条件，缺一不可：

1. **验收满足**：按一条显式的验收策略（默认策略照负责人已定，krino 第 4 题：两个检查器都接受、公理是三条标准公理的子集、没有 `sorryAx`、没有 `_native`、陈述对照通过；语义在 S09），验收结论为“满足”。
2. **经文档服务核对**：记录由认证的检查器会话提交，文档服务核对了预绑定端点与摘要（J09；krepi 的 AP11 在 0.8 交“文档级调用与 checker 绑定”，`koine@5e653aa1:plans/krepi-target-codes.md:620`）。
3. **不陈旧**：记录所绑定的源版本、依赖摘要、工具链与检查器仍是当前的（S13、G11）。

不满足时的措辞（研究的推荐，英文为默认文字，交 I03 的显示表）：

| 情形 | 记号 | 默认文字 |
| --- | --- | --- |
| 条件 1 满足，没有文档服务（主机；0.2、0.3 的设备运行；krepi 0.8 之前） | `accept.met.unbound` | Policy met (host check, no document service) |
| 条件 1 满足，文档服务拒绝了这份记录 | `accept.met.rejected_by_service` | Policy met, record not accepted: <reason> |
| 条件 1、2 满足，但已陈旧 | `accept.stale` | Stale: re-check needed |
| 验收为“相对于所列假设成立”（负责人已定设立，永不显示为证明通过，受限模式可关；krino 第 25 题） | `accept.relative` | Holds relative to listed assumptions (n) |
| 验收不满足 | `accept.not_met` | Policy not met: <reasons> |
| 三个条件都满足 | `proof.passed` | Proof passed (policy: <name>/<version>) |

另一条规则：形式检查状态与任何排版好的证明文字分开显示（`krino 范围页 :65` 所在一行「the formal check status is shown apart from any typeset proof text」）。所以证明区域里的 Notes 式证明模板、Lean 的文档注释、程序输出中的“✓ Proof passed”都只是内容，不改变状态。

谁画：“证明通过”与徽标由可信的一方（kosmo 的 U08）按文档服务的状态绘制；krino 只交数据（I07）。I02 在 krino 一侧是一个纯函数：给定验收结论、绑定状态与新鲜度，给出一个记号。

**示例**

```text
主机，D1（正确定理）：两检查器接受，公理 ⊆ {propext, Classical.choice, Quot.sound}
  → accept.met.unbound   "Policy met (host check, no document service)"
设备 0.4，同一定理，记录经文档服务核对
  → proof.passed          "Proof passed (policy: standard/v0)"
设备 0.4，使用者随后在证明里加了一个空格（源 s14 → s15）
  → accept.stale；徽标消失；状态行“检查记录属于 s14，正在检查 s15”
D3（native_decide）：分析器列出一个 _native 公理，con-ron 拒绝作答
  → accept.relative       "Holds relative to listed assumptions (1)"，永不显示 Proof passed
展开无错误、Lean 消息“Goals accomplished”
  → 只有 elab.done；没有任何验收状态
程序在输出中打印“✓ Proof passed”
  → 输出视图按内容样式显示这行；区域的状态不变（负例）
工作进程伪造一份带 verified 标记的记录交文档服务
  → 文档服务拒绝；区域显示 accept.met.rejected_by_service 或不显示记录（负例，联合测试归 krepi）
```

**理论基础**

- **检查结论与验收结论分开。** 检查结论回答“指定检查器在这份封存对象上接受与否、用到哪些公理与未完成项”；验收结论回答“按某条策略能否显示 Proof passed”（研究的推荐，范围页已这样分）。“证明通过”是验收结论加来源认证加新鲜度三者的合取。
- **来源认证不等于逻辑正确。** `krino 范围页 :106`–`:107`「The authenticated identity shows only where a result came from, not that its logic is sound.」所以“经文档服务核对”只排除了冒充，逻辑正确性仍由策略与检查器的可信基承担（S12）。
- **可信标示要防伪。** kosmo 的 H10 与 S15 用“可信一方绘制、应用画不到”的原则处理受限模式标示；证明徽标是同一类问题，只是发生在文档区域内部（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md` 的 U08 一节“结论的显示本身是可信标示”，研究的判断）。
- **前端反馈不是独立检查。** Lean 参考手册的验证梯子把“编辑器的蓝色双勾或 `lake build` 无错”放在最低一级，恶意场景要外部检查器（Validating Proofs，已核对）。

**实际应用**

- **Lean 的编辑器**：展开完成时 infoview 显示目标已完成一类的消息，编辑器显示完成标记（检索摘要，见 kosmo 研究的 U08 一节）。这是展开阶段的反馈，krino 显示为 `elab.done`，不显示验收。
- **comparator 与 SafeVerify**：只在挑战文件的陈述、允许的公理与重放都通过时给出通过（已核对）；它们没有“经文档服务核对”的一层，因为它们不在文档系统里。
- **Kernel Arena**：结果分接受、拒绝与拒绝作答（已核对说明），说明“拒绝作答”必须是独立的显示，不能并入“不满足”。
- **TI-Nspire**：Notes 的证明模板是陈述与理由的排版，不是机器检查（`koine@5e653aa1:docs/product/capabilities.md` 的 TI 参考事实，kosmo 研究转引）。

**接口与结果**

```rust
pub enum Binding { Unbound { why: UnboundReason },               // Host | DeviceWithoutService | LinuxPath
                   Verified { record_digest: Digest },
                   Rejected { reason: ServiceRejection } }
pub enum Freshness { Current, Stale { since: StaleCause } }
pub fn pass_display(acc: &AcceptanceConclusion, b: &Binding, f: &Freshness) -> StatusToken;
// 只有 (Met, Verified, Current) 映射到 proof.passed；其余各格见上表
```

`Binding::Verified` 只能由文档客户端在核对成功后构造（类型的构造函数不公开），主机构建不编译文档客户端，所以主机二进制里没有能产生 `proof.passed` 的路径（研究的推荐）。

**前置条件**

- 负责人已定（krino 第 4 题）：默认策略的内容。
- S09（策略语义）、S10（记录）、S11（两层结论）、S13（陈旧判定）、J09（认证端点与提交）。
- kosmo 编程与证明版的 U08（绘制方）；krepi 0.8 的 AP11（checker 绑定）。
- 措辞的冻结在 1.0（负责人已定（krino 第 19 题，2026-12-08，第 5 题的展开）：1.0 冻结验收策略与 IF-25）。

**工程要点**

- `pass_display` 放在 `crates/krino-view/`，是全函数，表驱动；状态表的每一格在测试中都列出。
- 主机默认文字避免 “verified” 一词出现在主机输出的任何位置，以免被扫读成“已验证”（研究的判断）；标签说明同样不写“已验证”（Z06）。
- 0.2、0.3 的设备运行同样没有文档服务的绑定（AP11 的绑定在 krepi 0.8），用 `accept.met.unbound`，`UnboundReason` 写 `DeviceWithoutService`。
- Linux 路径（0.5）的官方工具链产出只经文件交接进原生 PF-K（J13）；只要最终记录由原生 PF-K 经认证端点提交，三条件照常适用；若 Q-107 的结论使 Linux 一侧没有文档通路，`UnboundReason::LinuxPath` 用于直接在 Linux 环境里跑的检查。

**验证方法**

- 表驱动：验收结论（满足、不满足、相对于假设、无）× 绑定（未绑定三种、已核对、被拒）× 新鲜度（当前、陈旧）穷举，恰有一格得到 `proof.passed`。
- 性质测试：随机生成的记录在没有 `Binding::Verified` 时从不得到 `proof.passed`。
- 负例语料（Z03）逐个过 I02：`sorry`、自定义公理、`native_decide`、改一个字节的导出、换了陈述、程序返回 true、不终止作业，全部不得到 `proof.passed` 与 `accept.met.*` 之外的误标。
- 设备上的伪造负例（伪造的结论被文档服务拒绝）是 krepi 的联合测试（AP11 的验证方法写“checker 绑定的伪造结论负例”，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:763`）。
- 视觉上可区分的核对（徽标与工作进程文字）是 kosmo 的审查核对（U08、U14）。

**版本落点**

0.1：主机措辞部分；0.4：设备部分；1.0：冻结部分。研究推导：0.2、0.3 的设备运行沿用主机措辞（未绑定），不另设部分。本节的功能描述写三个条件（显式策略满足、记录经文档服务核对、记录不陈旧；研究时代码目录草稿的内容一列原写两条，研究复核时照此改，见[共用约定页](../krino-target-foundations.md#各研究之间的分歧及其读法)），并把“主机上永不出现”放宽为“凡没有经文档服务核对的运行一律用‘策略满足（未经文档服务核对）’一类措辞”：主机、krepi 0.8 之前的设备与没有绑定的 Linux 路径都属此类（krepi AP11 的 checker 绑定在 0.8，`koine@5e653aa1:plans/krepi-target-codes.md:620`）。

**风险**

- 使用者把“Policy met (host check)”读成证明通过；措辞与样式要经用户测试。
- krepi 0.8 的 checker 绑定若晚到或语义改变，0.4 的“证明通过”无法出现；按 krepi 0.8 门第 3 项可移到 0.9 首个检查点一次（`koine@5e653aa1:plans/krepi-target-v0.8.md:29`）。
- “相对于所列假设成立”在 con-ron 拒绝作答时只由官方内核与分析器得出；负责人已定设立这一结论，永不显示为证明通过，受限模式可以关掉（krino 第 25 题，2026-12-08）。剩下的风险是措辞若让人以为“基本通过”，会削弱默认策略；所以 `accept.relative` 的样式与 `proof.passed` 明显不同，文字写“相对于所列假设”并列出假设数。

### I03 状态词汇与显示表

**功能描述**

I03 给出 krino 所有对外状态的词汇：每个状态一个稳定记号、含义、默认英文文字、严重程度与样式槽，按状态族分组；不同族不共用样式。`krino 范围页 :74`–`:76`「Elaboration, proof checking, compiling and running are separate capabilities. Each records its own supported range and test results, and success means something different for each」。

状态族（研究的推荐；检查与验收两族照 S11 的两层模型，研究时代码目录草稿的内容一列曾写作一族“检查完成（满足、不满足、拒绝作答）”，已照本节改，见风险一项）：

| 族 | 记号（示意） | 含义 |
| --- | --- | --- |
| 作业 | `job.queued`、`job.running`、`job.stopping`、`job.cancelled`、`job.cancelled_forced`、`job.budget_exceeded`、`job.failed` | 作业的生命周期与唯一终态（J03、J04） |
| 展开 | `elab.running`、`elab.done`（附错误与警告计数）、`elab.fatal` | 前端处理完成，不是独立检查 |
| 编译 | `compile.done`、`compile.failed` | 产物存在（Y01–Y05） |
| 运行 | `run.exited(code)`、`run.signaled(sig)`、`run.exception`、`run.budget_exceeded`、`run.stopped` | 运行结束及其退出原因（Y06） |
| 检查结论 | 每个检查器：`check.accepted`、`check.rejected`、`check.declined`、`check.error`；合成：`check.both_accepted`、`check.disagree` | 指定检查器对封存对象的回答（S04–S06） |
| 验收结论 | `accept.met`、`accept.not_met(reasons)`、`accept.relative(assumptions)` | 按策略的结论（S09、S11） |
| 绑定与新鲜度 | `accept.met.unbound`、`accept.met.rejected_by_service`、`accept.stale`、`source.checking_next(n)` | I02 的几种情形；源版本的状态行 |
| 证明通过 | `proof.passed` | I02 的三个条件都满足 |

每族的样式不复用（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:818`）；“运行完成”与“证明通过”永不共用状态（`krino 范围页 :111`–`:112`「"program ran" and "proposition verified" never share a status」）。

显示表是一张数据表（记号 → 默认文字、严重程度、样式槽、是否可附计数、是否终态），I01 用它渲染文字，kosmo 用同一张表的记号选样式。

作业族与 kosmo 的 C11 的作业状态一一对应（研究的推荐；kosmo 一侧的状态照 `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:985`）：

| krino 的记号 | kosmo 的 C11 状态 | 说明 |
| --- | --- | --- |
| `job.queued` | — | C11 没有排队态，区域显示“等待中”由 krino 的摘要行给出 |
| `job.running` | 运行中 | — |
| `job.stopping` | 正在停止 | 显示已等待的事件数或时间（设备上是时间） |
| `job.cancelled` | 已取消 | 协作取消成功 |
| `job.cancelled_forced` | 已取消（强制） | 宽限期后由 krepi 结束 worker |
| `job.budget_exceeded` | 资源耗尽 | 超出时间、内存或输出预算 |
| `job.failed` | 失败 | 作业本身出错（工具链缺失、worker 崩溃）；展开有错误不是作业失败，而是 `elab.done` 附错误计数 |
| 各族的完成态 | 完成 | C11 只有一个“完成”，krino 按族细分 |

“展开有错误”与“作业失败”的区分是本表最容易错的一处：Lean 对一份有类型错误的源码会正常结束并给出诊断，这是展开族的结果；只有前端崩溃、超出预算或被停止才是作业族的终态（推断，照 `krino 范围页 :80` 对展开成功的定义）。

一个区域或一行输出在同一时刻只显示一个“最高层”的摘要记号，次序是：作业终态（若作业未完成或以停止、失败结束）> 证明通过或其否定（I02）> 验收结论 > 检查结论 > 编译与运行 > 展开。细节在记录面板（I07）与诊断列表中。这个次序本身是显示表的一部分，随 IF-25 版本。

**示例**

```text
con-ron 接受，官方内核接受，公理 {propext}，无 sorryAx → check.both_accepted；accept.met
con-ron 拒绝作答（自定义公理 my_ax），官方内核接受，分析器列出 my_ax
  → check.declined + check.accepted；accept.relative([my_ax])
con-ron 接受，官方内核拒绝 → check.disagree；accept.not_met(["checkers disagree"])；另登记为发现（S06）
程序 main 返回 true 并以 0 退出 → run.exited(0)；没有 check.* 与 accept.*
展开中有一处致命解析错误 → elab.fatal；目标视图显示进度中的致命区间（G10）
作业被停止 → job.cancelled；不再出现 elab.done 或 check.*（唯一终态，负例：晚到的 elab.done 被丢弃）
```

**理论基础**

- **各能力的成功含义不同。** 范围页的表（`krino 范围页 :78`–`:83`）逐行写了“成功意味着什么”：展开成功“is not an independent proof check”，运行成功“returning true … does not establish a proposition”。状态族一一对应这张表。
- **闭合的和类型。** 每族的状态是一个闭合枚举，加状态是契约的次版本变更，改含义是主版本变更；穷举匹配让编译器发现漏写的显示格（通行做法）。
- **颜色不是唯一线索。** 无障碍准则要求信息不只靠颜色传达（WCAG 2.x 成功准则 1.4.1，未核对条文）；所以样式槽至少包含图标或文字的区别，不只是颜色，这由 kosmo 定。
- **拒绝作答是第三值。** con-ron 遇不认识的公理“declines the stream rather than reject it”（已核对），所以检查结论是至少四值的（接受、拒绝、拒绝作答、出错），不能压成布尔。

**实际应用**

- **Kernel Arena**：检查器对每个测试给出接受、拒绝或拒绝作答（已核对）。
- **持续集成的检查结论**：托管 CI 的检查运行有成功、失败、中性、取消、超时等多个结论值（GitHub Checks 的 conclusion 枚举，未核对条文），说明“没跑成”与“跑了但不通过”要分开。
- **Lean 的诊断严重程度**：错误、警告、信息三级（LSP 的 DiagnosticSeverity，已核对 kosmo 研究的转引）；krino 的展开族只用它的计数，不把诊断级别混进检查族。
- **Isabelle/jEdit**：以颜色标出未处理、处理中、已完成与失败的区段（未核对细节）；对应 krino 的进度与 `source.checking_next`。

**接口与结果**

```rust
pub enum StatusToken { Job(JobState), Elab(ElabState), Compile(CompileState), Run(RunState),
                       Check { checker: CheckerId, result: CheckResult } , CheckCombined(Combined),
                       Accept(AcceptState), Proof(ProofPassed) }
pub struct DisplayRow { token: &'static str, family: Family, default_en: &'static str,
                        severity: Severity, style_slot: StyleSlot, terminal: bool, counts: bool }
pub const DISPLAY_TABLE: &[DisplayRow];                // 版本随 IF-25
```

结果：一张随 IF-25 版本的显示表；kosmo 按 `style_slot` 取样式，按 `token` 判断能否画徽标（只有 `proof.passed` 可以）。

**前置条件**

- S11（两层结论模型）、J03（作业终态）、Y06、Y07（运行退出原因与标签分离）、G10（进度）。
- kosmo 编程与证明版的 U08 的状态样式；kosmo 的 C11 的作业状态（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:985`「运行中 → 正在停止（已请求取消，显示已等待的时间）→ 终态之一（完成、失败、已取消、已取消（强制）、资源耗尽）；终态唯一。」），作业族的记号要与它一一对应。

**工程要点**

- 显示表是代码中的常量，同时导出为 TSV 放进 IF-25 的测试向量，kosmo 锁定所取的版本。
- 记号用 ASCII 的点分小写，稳定不译；默认文字可改，改文字不升契约版本，改记号或含义要升。
- 0.1 只用到作业、展开、编译、运行、检查、验收与未绑定七族；`proof.passed` 在 0.1 只在表中定义，主机构建不会产生它。
- 规模：S 级任务（1 个 PR），与 I02 同一任务也可以。

**验证方法**

- 穷举测试：每个状态枚举值在显示表中恰有一行；不同族的 `style_slot` 不重复。
- 快照测试：显示表导出的 TSV 与仓库中的期望相同，变更要在同一 PR 中更新 IF-25 的变更记录。
- 与 kosmo 的契约测试：kosmo 侧用锁定的显示表版本，跑一遍“记号 → 样式”的穷举，缺样式即失败（kosmo 的测试，krino 交向量）。
- 负例：运行族的任何记号都不能出现在检查族的位置（类型层面保证）。

**版本落点**

0.1：词汇部分；0.4：kosmo 显示部分；1.0：冻结部分。本节的显示表分七族（研究复核时代码目录草稿的内容一列已照此改）：作业、展开、编译、运行、检查结论（接受、拒绝、拒绝作答、出错）、验收结论（满足、不满足、相对于所列假设成立）、证明通过。与 J03 终态的对应：`completed` 按结果族显示；`failed` → `job.failed`；`cancelled`（原因为用户停止或被新版本取代）→ `job.cancelled`；`cancelled` 加“被强杀”标注 → `job.cancelled_forced`；`resource_exhausted` → `job.budget_exceeded`。`job.*` 只是显示记号，不增设终态。

**风险**

- 把“检查完成（满足、不满足、拒绝作答）”写成一族会混淆检查结论与验收结论，且漏掉“相对于所列假设成立”与“出错”；照 S11 分两族（本节功能描述已这样写；“相对于所列假设成立”的设立由负责人已定，krino 第 25 题）。
- 状态太多，kosmo 的样式不够区分，使用者记不住；缓解是界面上只显示最高一层的摘要（验收或终态），细节在记录面板（I07）。
- 界面语言未定（kosmo 的 B59），默认英文文字到设备上可能要译；记号稳定可以降低这一风险。

### I04 IF-25 证明一份

**功能描述**

IF-25 是视图数据契约（`koine@5e653aa1:docs/architecture/interfaces.md:40`「| IF-25 视图数据契约 | cas / ui / 绘图 / 几何 / 证明 | 规定者由 kalyx 0.7 实例化之前的内核与交互分界 ADR 定（ui 的立场：由数据的提供方规定）：绘图数据、几何区域、证明目标与诊断的形态与版本 | 绘图数据在 kalyx 0.7 实例化之前；几何与证明在 kyklo、krino 立项时 |」）。负责人已定（krino 第 10 题，2026-12-08）：证明一份由 krino 规定、kosmo 会签；选项文字写“写进立项 ADR，同时改 interfaces.md 的规定方一句；kosmo 的立场本就是‘由数据提供方规定’”。

I04 的内容是这一份契约本身：

- **对象**：目标快照（`GoalSnapshot`）、诊断（`Diagnostics`）、进度（`Progress`）、检查记录视图（`CheckRecordView`）、状态（I03 的记号）与查询（I06 的 `GoalQuery`）；每个对象带源版本，结果对象另带作业标识。
- **共用字段**：照 kosmo 研究的共用信封（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:101` 所在一条：版本戳含源、环境、设置三个版本，再加视图版本；诊断含单元、源版本、UTF-8 字节半开区间、严重程度、消息）。
- **位置单位**：只有单元内的 UTF-8 字节半开区间 $[s, e)$；换算由 krino 做（G07），kosmo 不处理 UTF-16。这满足 kosmo 发现 UD-20 的解除条件之一“krino 立项并与 kosmo 定接口”（`koine@5e653aa1:progress/projects/kosmo-0.1.md:285`，DEFERRED，OD-U112）；关闭由 kosmo 登记，krino 只告知。
- **目标的数据形态**：照 kosmo 研究的推荐 (c)：先交排版好的纯文本，接口为带标注的结构化文本预留字段（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1127`）。形态选择的数据来源在 G04。
- **上界与截断**：每个对象有大小上界（目标数、假设数、每条文字的字节数、诊断条数），超出时带截断标记与被省略的计数，并给出“展开”查询所需的句柄（J07 的有界规则在契约中的体现）。
- **版本与协商**：契约版本写作 `proof/v0`（0.1）、`proof/v1`（0.4）、1.0 冻结；同一主版本内只加字段（新字段可缺省），改含义或删字段升主版本；消费者遇不认识的主版本以只读快照显示并报“不兼容版本”（与 kosmo 的 W12 版本协商同一读法，`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:981`）。
- **治理**：krino 写契约文字与测试向量；kosmo 的项目会话会签（v0 在 krino 立项时，v1 在 kosmo 编程与证明版实例化时）；koine 的接口登记中 IF-25 一行改写规定方一句（立项 ADR 的同一 PR 或随附计划变更）。

不在 I04：目标与诊断的数据类型本身（G04、G05）；IF-12 中证明对象作为文档值的表示（G03，另一个接口，krepi 0.2 实例化之后改动要经 krepi 确认，`koine@5e653aa1:plans/kosmo-target-scope.md:953`）；作业的输出流（kosmo 的 C10 的输出块信封，I09 只写映射）。

**示例**

契约测试向量中的一条（JSON，字段名示意）：

```json
{"contract":"proof/v0","kind":"goal_snapshot","unit":"Demo.lean","source_version":12,
 "env_version":3,"settings_version":1,"at_byte":77,"mode":"tactic",
 "goals":[{"case":"succ","hyps":[{"names":["k"],"type":"Nat"},{"names":["ih"],"type":"k + 0 = k"}],
           "target":"k + 1 + 0 = k + 1","annotations":null}],
 "truncated":null}
```

负例向量（消费者必须拒绝或按规则降级）：

- 诊断区间 `[82, 77)`（终点小于起点）：拒绝该条，计入“格式错误的条目”。
- 区间端点落在多字节字符内部（如 `∀` 的第 2 个字节）：拒绝该条。
- `contract` 为 `proof/v9`：只读快照显示“不兼容版本”，不解析载荷。
- 出现 `line`/`character` 一类 UTF-16 位置字段：不是契约字段，忽略并计数（测试 kosmo 不依赖它们）。
- `goals` 为空与 `goals` 为 null 区分：前者“没有剩余目标”，后者“此处不是策略证明”。

**理论基础**

- **提供方规定的契约。** 数据的含义只有提供方最清楚（证明目标的格式随 Lean 版本变），消费方以会签保证可显示性；这与 kosmo 的立场一致（`koine@5e653aa1:docs/architecture/interfaces.md:40`）。
- **消费方驱动的契约测试。** 双方各自实现，共享测试向量作为契约的可执行部分（consumer-driven contract testing 的做法，如 Pact，未核对）；krino 不能让 kosmo 依赖自己的 crate，所以向量是唯一的共享物。
- **模式演化。** 只加可缺省字段、保留字段名不复用、主版本协商，是序列化格式演化的通行规则（Protocol Buffers 的字段规则，未核对条文）。
- **带版本的结果。** PIDE 只显示与当前版本相符的结果（Wenzel，ITP 2014，检索摘要）；LSP 的 `publishDiagnostics` 带文档版本号（LSP 3.17，已核对 kosmo 研究的转引）。

**实际应用**

- **Lean 的语言服务器**：`$/lean/plainGoal` 返回以 Markdown 排版的目标与每个目标的字符串（`rendered` 与 `goals` 两个字段；不在策略证明处返回 null，完成时 `rendered` 为 “no goals”），`$/lean/plainTermGoal` 返回期望类型与区间（v4.36.0 `src/Lean/Data/Lsp/Extra.lean:100`–`:124`，已核对）；结构化的目标经 RPC 方法 `Lean.Widget.getInteractiveGoals` 取得（`src/Lean/Server/ProtocolOverview.lean:459`，已核对）。所以 (c) 的纯文本可直接来自前者，预留的结构化字段以后来自后者（推断，取数通道在 G08）。
- **Lean 的位置**：语言服务器只用 UTF-16 位置，没有 `positionEncoding` 协商（已核对）；Lean 消息的 `Position.column` 按码点计（`src/Lean/Data/Position.lean:79`–`:83` 的 `toColumn` 逐字符步进，已核对）；内部是 UTF-8 字节偏移（`src/Lean/Data/Lsp/BasicAux.lean:26`–`:28` 的注释，已核对）。三种单位并存，正是契约只用一种的理由。
- **Jupyter 的消息协议**：协议有版本号，前端与内核协商（kosmo 研究，已核对），是“多前端读同一契约”的先例。

**接口与结果**

```rust
pub struct Stamp { unit: UnitId, source: SourceVersion, env: EnvVersion, settings: SettingsVersion }
pub struct GoalSnapshot { stamp: Stamp, at_byte: u64, mode: Mode,                 // Tactic | Term
                          goals: Option<Vec<Goal>>,                                // None = 此处不是策略证明
                          truncated: Option<Truncation> }
pub struct Goal { case: Option<String>, hyps: Vec<Hyp>, target: Text, annotations: Option<AnnotRef> }
pub struct Diagnostics { stamp: Stamp, items: Vec<Diagnostic>, truncated: Option<Truncation> }
pub struct Diagnostic { range: ByteRange /* [s, e) */, severity: Severity, message: Text, code: Option<String> }
pub struct Progress { stamp: Stamp, processing: Vec<ByteRange>, fatal: Vec<ByteRange> }
pub struct CheckRecordView { record_digest: Digest, summary: StatusToken, fields: Vec<RecordField> } // I07
pub struct Truncation { omitted_items: u64, omitted_bytes: u64, expand: ExpandHandle }
```

交付物：契约文字一页（对象、字段、语义、上界、版本规则、负例），JSON Schema 一份，测试向量一组（正例来自 G13 的录制包，负例手写），显示表 TSV（I03）。

**前置条件**

- 负责人已定（krino 第 10 题）。
- G04（目标形态）、G05（诊断）、G06（版本过滤）、G07（换算）、G10（进度）；S10、S11（记录与结论）；I03（记号）。
- kosmo 一侧：C12 与 U08 的研究草图（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:793`–`:803`；`koine@5e653aa1:docs/research/kosmo-target/c-controls.md` 的 C12 一节接口）；“kamp、kyklo、krino（各自立项时）｜框架需求、区域协议与 IF-25 视图数据契约”一行（`koine@5e653aa1:plans/kosmo-target-scope.md:967`）。
- 接口登记的改写：IF-25 的规定者现在由分界 ADR 定，分界 ADR 的参与方不含 krino（已核实）；立项时要同时改写该句并经 kosmo 会签。

**工程要点**

- **位置**：类型在 `crates/krino-view/`；契约文字与向量在 krino 仓库的 `docs/interfaces/`（暂名），英文，公开。
- **时点**：v0 在 krino 0.1 交，与 IF-12 补登同批（负责人已定（krino 第 19 题，2026-12-08，第 5 题的展开）：给 krepi 0.2 与 kosmo 的输入在 krepi 0.2 实例化之前交）；IF-25 本身没有 krepi 一侧的截止点，但 kosmo 的 C12 在 krino 立项之前“只能用录制的数据开发”（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1142`），越早交越少返工（推断）。
- **会签的形式**：kosmo 项目会话对契约 PR 的评审意见，记进 koine 的记录；会签不是 kosmo 的计划变更（与第 9 题“不增加 kosmo 的计划变更”相容，推断）。
- **Lean 版本**：向量按 Lean 版本分目录；契约字段不随 Lean 版本变，文字内容随之变。
- **规模**：v0 一个 M 级任务（契约、Schema、向量、会签），v1 一个 S 到 M 级任务。

**验证方法**

- G13 录制包中的每个对象都通过 Schema 校验；序列化与反序列化往返逐字节相同。
- 性质测试：随机文本与随机编辑序列下，契约中的每个区间都落在 UTF-8 字符边界、`s ≤ e ≤ len`。
- 负例向量全部被拒或按规则降级（krino 的解析器与 kosmo 的解析器各跑一遍）。
- 版本协商：旧消费者读新次版本（忽略新字段）、新消费者读旧次版本（字段缺省）、遇新主版本降级为只读。
- 会签记录存在且引用契约的提交。

**版本落点**

0.1：v0 部分；0.4：v1 部分；1.0：冻结部分。另：kosmo 结构化数学版的首个里程碑是“视图数据契约（IF-25）的主机切片”，排在该版队首、分界 ADR 合入之后（`koine@5e653aa1:plans/kosmo-target-scope.md:585`，B67）。证明一份 v0 先于 IF-25 的公共外壳时，外壳定稿后作一次对齐修订（字段改名与版本规则对齐，不放宽语义），记为 v0.x，不算 v1；1.0 冻结的是对齐后的证明一份。v0 另写明：源内容只用 LF，外部导入时规范化并记下（Lean 服务端内部把 CRLF 换成 LF，ropey 把 CRLF 算一个换行，两边的字节偏移会不一致）；目标快照取“结构骨架加纯文本叶子，标注预留”（G04）；验收结论含拒绝作答、相对于所列假设成立与出错（未评估），多个目标定理时的汇总规则照 S11。

**风险**

- 分界 ADR（kalyx 0.7 之前，参与方 kalyx、kosmo、kamp、kyklo）若另作规定，与立项 ADR 冲突；缓解是立项时就改写 `interfaces.md:40` 并请分界 ADR 采纳（研究的建议）。
- kosmo 的 C12 在编程与证明版实例化时可能改草图，v1 要随之调整。
- Lean 的目标排版每月可能变，录制包要按版本重录（E19、G13）。
- 契约膨胀成 IDE 协议（补全、跳转）；目标全集没有这些，I04 只收目标、诊断、进度与记录。

### I05 证明区域的提供方

**功能描述**

设备上，krino 的证明区域是文档页面上的一块，由 krino 作为提供方应用显示与编辑，内容存在 krepi 的文档服务。kosmo 的区域协议定义提供方与宿主之间的往来（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:965`「一个区域是“页面上的一块，由某个提供方应用显示与编辑，内容存在文档服务”。区域协议定义提供方应用与宿主之间的全部往来，与传输方式无关」）。I05 写 krino 作为提供方的那一半：

- **登记**：krino 的应用描述中登记所提供的区域类型（暂名 `krino.proof`，带版本），应用描述的字段见 `koine@5e653aa1:docs/architecture/application-platform.md:66`（“提供的区域类型与应用间调用”）。
- **装配**：区域内用 kosmo 的控件：代码编辑器 C07 显示证明单元的源内容，C08 画诊断下划线，C12 显示诊断列表与光标处目标，C11 显示区域内的停止，记录面板与徽标由 U08 一侧绘制（I07）。krino 不自建编辑器或目标视图（第 9 题；研究警告“三仓各建控件、界面不一致”，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:644`）。
- **krino 持有的状态**：源内容与源版本在文档服务（G01）；krino 持有作业句柄、最近一次结果的视图模型、固定的目标、记录面板的展开状态（可重建的视图状态随文档保存，`ViewState`）。
- **不阻塞、不直接驱动显示**：区域的事件循环只收发视图模型与命令；展开、检查、编译在 PF-C、PF-K、PF-R 中运行（J01），结果以类型化值回来（`krino 范围页 :136`–`:137`）。
- **崩溃与版本**：提供方崩溃时宿主显示呈现快照占位；文档所需的区域版本高于 krino 时以快照只读显示（W12 的规则）。

U08 由谁执行没有写定：U08 是 kosmo 的代码，在编程与证明版（`koine@5e653aa1:plans/kosmo-target-scope.md:260`），但“证明区域（U08、C12）以 krino 立项为前提；诊断列表与证明目标视图是框架的内容控件，krino 的界面建在框架上”（`koine@5e653aa1:plans/kosmo-target-scope.md:578`）。研究的推荐：kosmo 负责控件、徽标的可信绘制规则与状态样式；krino 作为区域提供方，负责区域装配、目标、诊断与记录的数据、IF-25 与验收策略。这一分工是推荐默认“U08 的执行分工”，负责人已接受（krino 第 29 题，2026-12-08），作为 kosmo 编程与证明版实例化的输入，不单独改 kosmo 的计划。

**示例**

```text
文档 D 第 2 页插入一个证明区域：
  宿主发 Attach{region, size, read_only:false}；krino 回 FirstFrame
  krino 从文档服务读证明单元 u 的源内容（版本 s3），交 PF-C 展开；区域显示 elab.running
  PF-C 交回 s3 的诊断与进度；C08 画下划线，C12 列出诊断
使用者编辑 → s4；s3 的结果立即隐藏，状态行“正在检查 s4”
krino 进程崩溃 → 宿主显示 s4 时的呈现快照，标“提供方未响应”；krino 重启后重新附着
文档由更新的 krino 保存（区域类型 krino.proof@2），旧 krino（@1）打开 → 只读快照，提示“需要更新的证明工作台”
负例：宿主当前的区域类型集合没有 krino.proof → AttachResult::UnsupportedType；页面显示占位
```

**理论基础**

- **复合文档的教训。** kosmo 从 OLE、OpenDoc 等先例归纳：组合不以合进一个进程为前提，先有固定的第一方区域类型，文档格式只有一个所有者，提供方缺席时用呈现快照（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:990`）。证明区域照这些规则做。
- **每个区域是提供方自己的 surface。** kosmo 的 B45；它也避开了“宿主链接应用的区域组件”的依赖方向问题（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:643`）。krino 立项时转公开（第 6 题），依赖方向的问题不再是公开与私有的问题，但框架仍不应依赖应用（推断）。
- **异步文档模型。** 证明器在后台处理文档的各个版本，前端只显示与当前版本相符的结果（PIDE，检索摘要）。区域的视图模型就是“当前版本的结果或检查中”。

**实际应用**

- **VS Code 的 Lean 扩展**：infoview 是独立的 webview 面板，与编辑器分开，经语言服务器的 RPC 取数（检索摘要，kosmo 研究转引）；对应 krino 的“区域内装配 C07 与 C12”。
- **Lean 4 web editor**：浏览器里的 Monaco 编辑器加 infoview，语言服务器在服务端运行（未核对细节）；它是“远程计算”，krino 的范围页不以它代替本地链（`krino 范围页 :120`–`:127`）。
- **Jupyter**：单元的输出由内核产生、前端显示，前端与内核分进程（已核对 kosmo 研究的转引）。
- **Isabelle/jEdit 的输出面板**：随光标显示该处的证明状态（未核对细节）。

**接口与结果**

```rust
impl kosmo_sdk::RegionApp for ProofRegion {                 // W12 的研究草图
    fn descriptor(&self) -> RegionDescriptor;               // type: "krino.proof", version, commands: [CheckProof, Stop, PinGoal, ...]
    fn view(&self, m: &RegionModel) -> impl View<RegionMsg>; // C07 + C08 + C12 + C11 + 记录摘要行
    fn command(&mut self, id: CommandId, args: &dyn CommandArgs, fx: &mut Effects) -> Handled;
    fn view_state(&self) -> ViewState;                      // 固定的目标、面板展开、滚动位置
}
pub struct RegionModel { unit: UnitRef, shown: Option<Stamp>, next: Option<SourceVersion>,
                         goals: Option<GoalSnapshot>, diags: Diagnostics, progress: Progress,
                         job: Option<JobView>, record: Option<CheckRecordView> }
```

结果：区域附着、首帧、视图版本随源版本推进；作业结果只进视图模型；保存时只保存 `ViewState`，不保存运行时句柄。

**前置条件**

- 负责人已定（krino 第 9 题）。
- kosmo：W12（0.4 同进程、0.5 跨进程，`koine@5e653aa1:plans/kosmo-target-scope.md:730`）；W13 应用模型；W14、W15 作业与文档客户端；C07、C08、C12（编程与证明版）、C11（0.4）；U08（编程与证明版）。krino 是另一个进程，最早用跨进程区域（W12 的 0.5 部分，推断）。
- kosmo 的区域类型集合：W12 研究写“先只做固定的第一方区域类型；第三方区域要等区域类型的版本与权限规则写定”（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:1027`），所列固定集合是“计算、函数图、几何、表格、Notes、程序、问题”，没有“证明”（`:990`）。证明区域要进这个集合，或由 kosmo 写定第三方区域的规则。
- krepi：文档服务的区域记录（IF-12）、AP11 的 0.8 部分、krepi 0.8「Lean 与形式化工作台」。
- krino：I04 v1、J10、J11、G01；Z11（经 submodule 或 crates.io 取用 kosmo）。

**工程要点**

- **位置**：`crates/krino-region/`，只经 `kosmo-sdk` 依赖框架（kosmo 的“只经门面”规则，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:80`）。
- **顺序**：先在 kosmo 的无头后端上用录制数据跑区域（不要设备）；再接 krepi 的 Job 与文档服务；最后在设备上跑流程 4。
- **跟进成本**：kosmo 的组件与布局 API 到 kosmo 1.0 才稳定，krino 要逐版跟改（`koine@5e653aa1:plans/kosmo.md:244` 所在一条与 B11）。
- **规模**：研究估计 2–3 个 M 级任务（附着与装配、作业接合、崩溃与版本）。
- **陷阱**：区域关闭不停止作业（kosmo 的规则：作业属于文档会话，按显式的后台策略继续或取消）；krino 不能在关闭回调里隐式取消。

**验证方法**

- kosmo 的虚拟应用测试套件（附着、焦点代次、输入路由、视图版本、关闭回收）换成 krino 的区域运行一遍。
- 无头后端加事件脚本：视图模型记录两次运行逐字节相同；旧版本的结果从不出现在新版本的视图模型中。
- 崩溃注入：提供方进程被杀，宿主显示快照，重启后重新附着，文档不丢源内容。
- 设备：整机流程 4 的收据由 krepi 0.8 门第 3 项取得（Z10），krino 在检查点记录中引用。

**版本落点**

0.4：全部。

**风险**

- U08 的执行分工悬空，两边都以为对方做（未知）。
- 证明区域不在 kosmo 的固定区域类型集合里；要 kosmo 加一类区域，与第 9 题选项文字“不增加 kosmo 的计划变更”有张力。处置同 [I08](#i08-unicode-缩写表与展开钩子) 的钩子：证明区域类型与 U08 的分工作为 kosmo 编程与证明版实例化的输入提交，不单独改 kosmo 的计划（目标全集“跨项目条目”的 kosmo 一表）。
- kosmo 编程与证明版与结构化数学版的次序浮动，编程与证明版若晚，krino 0.4 与 krepi 0.8 门第 3 项都等它；该门项可移到 krepi 0.9 首个检查点一次。

### I06 目标视图与诊断列表的交互数据

**功能描述**

I06 写 kosmo 的 C12 与 krino 之间的交互：光标怎样变成目标查询、查询怎样合并与取消、结果怎样按版本过滤、诊断列表怎样过滤与跳转。数据类型在 G04–G06，契约在 I04，本代码只写交互的状态机与上界。

- **查询**：光标移动产生 `GoalQuery{unit, source_version, at_byte}`；同一单元同时只有一个在途查询，新查询到来时撤回旧的（最新者胜）；固定的查询另算，不随光标撤回。
- **合并**：连续的光标移动按事件计数合并（如每 N 个移动事件或光标停在一处时才发），不按墙钟；设备上的节流参数在测量后定（Z02）。
- **版本过滤**：源版本变化时，旧版本的目标与诊断立即隐藏，显示“检查中 vN+1”；可以显示“诊断属于版本 n，正在检查版本 n+1”的状态行，但旧诊断不标在新文本上（kosmo 研究的规则，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md` 的 C12 一节工程要点）。
- **三种“没有目标”**：此处不是策略证明（查询结果为空值）、目标已全部完成（空列表）、尚未展开到此处（进度中）。三者措辞不同。
- **诊断列表**：按单元分组；“此处”与“全部”两种过滤；选中一条跳到 C07 中的字节位置；条数有上界，超出显示计数。
- **展开大目标**：截断的目标带展开句柄，使用者按键展开时再发一次查询（有预算、可取消）。
- **录制部分（0.1）**：在主机上按脚本化的光标轨迹录下查询与回应，交 kosmo 作 C12 的测试输入（G13 的一部分）。

录制的轨迹至少覆盖这几类情形（研究的推荐，由承接任务冻结）：

| 情形 | 为什么要录 |
| --- | --- |
| 光标在策略块内逐字符移动 | 合并规则与“同一策略块内目标不变”的缓存 |
| 光标跨过 `by` 与项模式的边界 | 策略模式与项模式（期望类型）的切换 |
| 非 ASCII 标识符与符号（`∀`、`ℕ`、下标、中文注释） | 字节区间与字符边界的换算（G07） |
| 证明中途编辑（插入、删除、整段粘贴） | 旧结果丢弃、固定位置的映射 |
| 多个目标与 `case` 标签 | 分支名的显示 |
| 很大的目标（长的假设列表） | 截断与展开句柄 |
| 致命解析错误之后的位置 | 进度中的致命区间与“尚未展开到此处” |

**设备上的读法。** 在设备上，目标查询经语言服务器的 worker（E12）或 G08 选定的通道送到 PF-C；每次查询都是一次有预算的请求（J05），不另起作业（研究的推荐：目标查询太频繁，不值得每次走作业的完整生命周期，但仍受父作用域的额度约束）。查询的时延分两段测：从光标事件到查询发出（kosmo 一侧），从查询发出到回应（krino 与 Lean 一侧）；两段分开测才能知道卡在哪一边（Z01、Z02）。

**示例**

```text
源 s12，光标依次落在字节 77、78、79、80（一个标识符内移动）
  → 合并为一次查询 @b80；回应 GoalSnapshot(s12, @b80)
使用者输入一个字符 → s13；@b80 的 s12 回应晚到 → 丢弃（版本不符）
光标在 theorem 关键字上 → goals = null → “此处不是策略证明”
光标在最后一个策略之后 → goals = [] → “没有剩余目标”
固定第 3 行的目标，光标移到第 10 行 → 固定的视图保留 s13 下第 3 行的目标，标“已固定”；
  源改到 s14 → 固定的查询以 s14 重发（同一字节位置若因编辑移动，按编辑映射到新位置；映射不到则标“已失效”）
负例：查询的字节位置在 `∀` 的第二个字节 → 前端先对齐到字符边界，krino 拒绝未对齐的查询
```

**理论基础**

- **最新者胜与取消。** 交互查询只关心当前光标；旧查询的结果不只是多余，还可能误导，所以撤回并丢弃（LSP 的 `$/cancelRequest` 是同类机制，已核对 kosmo 研究的转引）。
- **按事件计数的合并。** 以事件计数代替去抖动计时，使测试与时间无关（kosmo 的护栏 8）；设备上再把计数阈值换算成实测的时延。
- **位置映射。** 固定的位置在编辑后要沿编辑映射（与 C07 的编辑序列同一套区间变换）；映射不到时宁可失效也不显示错位的目标（推断）。
- **展开是长任务。** 目标的计算可能触发类型类搜索与展开（Lean 的 `getInteractiveGoals` 以 `mapTaskCostly` 计算，`src/Lean/Server/FileWorker/RequestHandling.lean:189`–`:194`，已核对），所以查询要有预算与取消。

**实际应用**

- **VS Code 的 infoview**：光标移动、光标处诊断变化或文件开始与结束处理时发 `Lean.Widget.getInteractiveGoals`（`src/Lean/Server/ProtocolOverview.lean:457`–`:461` 的描述，已核对）；infoview 有“固定”功能（检索摘要）。
- **Proof General 与 Isabelle/jEdit**：随光标或处理位置显示证明状态（未核对细节）。
- **LSP 的拉取式诊断**：`resultId` 判断上次的报告是否仍然有效（LSP 3.17，已核对 kosmo 研究的转引）。

**接口与结果**

```rust
pub enum GoalQueryEvent { CursorMoved { unit, version, at_byte }, Pin { unit, at_byte }, Unpin(PinId),
                          Expand(ExpandHandle), SourceChanged { unit, new: SourceVersion, edits: EditMap },
                          Response(GoalSnapshot), Cancelled(QueryId) }
pub struct GoalQueryState { in_flight: Option<QueryId>, coalesce_count: u32, pinned: Vec<Pin>,
                            shown: Option<GoalSnapshot>, status: Current | Checking(SourceVersion) }
pub fn step(s: &mut GoalQueryState, e: GoalQueryEvent) -> Vec<Effect>;   // Effect = SendQuery | CancelQuery | Show | Hide
```

结果：一个纯状态机（`crates/krino-view/`），区域与录制工具共用；`Effect` 由区域转成对作业层的请求。

**前置条件**

- G04、G05、G06（类型与过滤）、G08（取数通道）、G09（增量展开与取消旧请求）、G10（进度）；I04（契约）。
- kosmo 的 C12（编程与证明版）、C07 的编辑映射。
- 设备上的语言服务器（E12，0.3）与作业接合（J10、J11，0.4）。

**工程要点**

- 合并阈值、截断上界在 0.1 先取保守的固定值，录在契约中；设备值在 Z02 测量后定。
- 缓存：同一源版本内，同一策略块的目标可以缓存；源版本一变全部作废。
- 录制工具：读取一份光标轨迹脚本，经主机实现发查询，写出 I04 的记录；轨迹与录制结果按 Lean 版本分目录（G13）。
- 规模：S 到 M 级任务（状态机与录制工具），设备部分并入 I05 的任务。

**验证方法**

- 模型测试：随机的事件序列下，`shown` 的源版本总是等于当前版本或为空；从不同时有两个在途查询。
- 竞态：回应晚于编辑到达、取消与回应交叉，两种次序各 1 例。
- 录制回放：kosmo 的 C12 用录制包回放，视图模型与期望相同（kosmo 的测试）。
- 设备：光标到目标显示的时延在 Pi 5 上测（Z01、Z02），只测量，阈值在测量前由负责人定。

**版本落点**

0.1：录制部分；0.4：设备部分。

**风险**

- Pi 5 上语言服务器的时延与内存不明（未测，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:833`）；目标视图可能卡顿。
- 录制包随 Lean 版本漂移，kosmo 的测试要随之更新。
- 固定位置的映射规则复杂，出错时显示错位的目标；宁可失效。

### I07 检查记录面板与可信徽标的数据

**功能描述**

I07 写设备上检查记录面板显示什么、按什么次序，以及徽标的数据从哪里来。

- **面板的字段与次序**（研究的推荐；字段集合照 S10，次序是本代码的事）：
  1. 摘要行：I02 的记号（证明通过、策略满足但未绑定、相对于假设成立、不满足、陈旧），策略名与版本。
  2. 命题：检查器从导出渲染的命题文本（S08），与源码中的陈述分开显示；过长时截断并给摘要。
  3. 公理与假设：按标准公理、自定义公理、`_native` 公理、`sorryAx` 分组列出。
  4. 未完成项。
  5. 检查器：两个检查器各自的结论、版本与二进制摘要；不一致时标出。
  6. 环境：Lean 版本与 githash、导出格式版本与导出摘要、依赖与锁定摘要、库版本。
  7. 资源：时间、内存峰值、输出量。
  8. 绑定：文档服务的核对结果、提交时间与会话标识（只说明来源）。
- **徽标**：徽标的状态只由文档服务核对过的记录推出（I02 的 `proof.passed` 或其否定），由可信的一方绘制（kosmo 的 U08）；Lean 工作进程交来的只是结构化数据，它的文本输出与受限画布画不出与徽标相同的样子（kosmo 的 U14，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:1274`「Lean 工作进程：编译、运行与检查是分阶段授权的独立进程，交给证明区域（U08）的是结构化的目标、诊断与检查结论」）。
- **记录面板的数据来自文档服务中的记录值**，不来自工作进程的文字：面板的视图模型由 `CheckRecordView`（I04）生成，`CheckRecordView` 由记录值生成。
- **两种命题文字并列时**：面板第 2 项显示的是检查器从封存导出渲染的命题（S08 记录的文本），不是源码中的陈述。两者通常相同；当源码用了记号或宏，而导出渲染的是展开后的项时，文字会不同。研究的推荐是面板只显示导出渲染的一份，并在旁边给“与源码陈述对照”的入口（显示陈述对照的结论，S08），而不是把源码文字当作命题——因为陈述对照挡的正是“证明侧换了命题”（代码目录 S08 一行）。
- **面板在三个时期的样子**：0.1 的行模式以 `show <job>` 打印同样的字段与次序（没有徽标，第 8 项写“no document service”）；0.2、0.3 的设备运行同样没有绑定；0.4 起第 8 项才有文档服务的核对结果。字段次序在 0.1 就定，0.4 只加绑定一项的内容（推断）。
- **陈旧的显示**：陈旧的记录保留全部字段，以“陈旧”摘要与变灰表示，并写明陈旧的原因（源改变、依赖改变、工具链改变、检查器改变，照 S13 的分类）；不自动删除，因为使用者可能要对照旧记录与新记录（研究的推荐）。

**示例**

```text
摘要：Proof passed (policy: standard/v0)
命题：∀ (n : Nat), n + 0 = n                        [渲染自导出 sha256 9f3c…]
公理：标准 propext；自定义 —；_native —；sorryAx —
未完成项：无
检查器：con-ron 0.x accepted（bin 4ab1…）；official kernel v4.36.0 accepted（githash 611c117b）
环境：export 3.1.0（sha256 9f3c…）；deps lock 7d21…；libraries Init, Std
资源：2.1 s，312 MiB，0 B 输出
绑定：document service verified，session c7…（only identifies the source）
依赖库更新之后：摘要改为“Stale: re-check needed”，徽标消失，其余字段保留并变灰
负例：工作进程在输出中打印同样的“Proof passed”——面板与徽标不变，输出视图按内容样式显示
```

**理论基础**

- **来源与正确是两回事。** 面板第 8 项单列“只说明来源”，照 `krino 范围页 :106`–`:107`。
- **剩余假设要列出。** Lean 参考手册在“金标准”之后仍列出剩余假设（逻辑的可靠性、沙箱、所有检查器没有同一个缺陷、陈述不误导；已核对）；面板把这些在可信基声明（S12）中链接，不在每份记录里重复。
- **逐层展开。** 摘要在前、细节在后，使用者先看到结论，需要时再看依据（渐进披露，通行界面原则，未核对出处）。
- **标示会被忽略。** 去掉 HTTPS 标示时研究对象并没有因此停止输入密码（Schechter 等，IEEE S&P 2007，检索摘要，kosmo 的 H10 一节转引）；所以徽标的目标是“可以按程序核对”，面板就是核对的程序（研究的判断）。

**实际应用**

- **comparator 与 SafeVerify**：报告列出检查器、允许的公理与比较结果（已核对）。
- **Lean 的 `#print axioms`**：列出声明依赖的公理；对导入的声明读 `.olean` 中预先算好的清单（已核对），所以面板的公理一项来自 PF-K 的分析器（S07），不来自 `#print axioms`。
- **Kernel Arena 的结果页**：每个检查器的版本、结论与资源（已核对数据）。
- **代码托管平台的“已验证”提交标记**：只说明签名来源，不说明代码正确（通行事实，未核对条文）；与面板第 8 项同理。

**接口与结果**

```rust
pub struct RecordPanel { summary: StatusToken, policy: PolicyRef, proposition: Text,
                         axioms: AxiomGroups, unfinished: Vec<Name>, checkers: [CheckerLine; 2],
                         env: EnvLines, resources: Resources, binding: BindingLine,
                         stale: Option<StaleCause>, truncated: Option<Truncation> }
pub enum BadgeState { Passed, NotPassed, Stale, Unbound }    // 只由文档客户端读出的记录推出
```

**前置条件**

- S07、S08、S10、S11、S12、S13；J09、J11；I02、I03、I04。
- kosmo 编程与证明版的 U08（徽标与面板的绘制）、U14（工作进程界面政策）。
- krepi 0.8 的 AP11（checker 绑定）与文档服务对记录值的保存（IF-12，G03）。

**工程要点**

- 面板的视图模型在 `crates/krino-view/` 由记录值生成，是纯函数；区域只把它交给 U08 的控件。
- 记录的大小有上界：命题文本与依赖清单截断并给摘要，展开时从文档服务读完整记录。
- 字段次序随 IF-25 版本；1.0 与记录格式一起冻结（S10）。
- 0.1 的行模式 `show <job>` 打印同样的字段与次序（I01），所以次序表实际在 0.1 就要定，而代码目录把 I07 只落在 0.4。读法：维持代码目录的落点；0.1 的行模式怎样排记录的字段、要不要先定次序表，在承接行模式的任务开工时复核，由 0.1 阶段状态的发现登记承接（见共用约定页的 [域文档与代码目录](../krino-target-foundations.md#域文档与代码目录)）。

**验证方法**

- 金样：Z03 的每个负例与正例各有一份期望的面板视图模型。
- 表驱动：`BadgeState` 只在记录经核对、未陈旧且验收满足时为 `Passed`。
- 冒充负例：工作进程的输出与画布中出现徽标样式的内容，区域的徽标状态不变（kosmo 的审查核对与 krepi 的联合测试）。
- 记录变旧：改依赖摘要后面板显示陈旧（与 S13、G11 的测试共用）。

**版本落点**

0.4：全部。0.1 的字段次序由 I01 的 `show` 命令与 I04 v0 的记录视图按 S10 承担，本代码不另加 0.1 部分。

**风险**

- 信息过多，使用者只看徽标；面板的摘要行要足够说清“相对于假设”与“未绑定”。
- “文档服务已核对”被误读为“已证明正确”；面板第 8 项的措辞要经用户测试。
- 记录值很大（依赖多的工程），在设备上读与渲染费时。

### I08 Unicode 缩写表与展开钩子

**功能描述**

Lean 源码大量使用 Unicode 符号，而设备的键盘不能直接输入它们。负责人已定（krino 第 12 题，2026-12-08）：“缩写展开：krino 给表、kosmo 给钩子”；选项文字：“类似 Lean 编辑器的 \forall → ∀；kosmo 在编辑器或输入法提供展开钩子；同时作为意见提给 kyto 的键盘选型”。

I08 交三样东西：

1. **缩写表**：一份带版本的数据文件，每行一个缩写与展开（如 `forall` → `∀`、`N` → `ℕ`、`to` → `→`），附来源、许可与对应的 Lean 编辑器表的提交。研究的推荐是以上游 Lean 编辑器扩展的表为基础（见实际应用），按提交锁定，另加 krino 的少量补充。
2. **钩子的需求**：交 kosmo 的需求文本（不是 kosmo 的设计）：引导键（默认 `\`）、唯一前缀时立即替换、遇分隔符（空格、Tab、标点）时提交最长匹配、`$CURSOR` 占位（展开后光标落在成对括号中间）、未知缩写原样保留、反向查询（光标处符号怎样输入）、按语言注册（Lean 源单元启用，其他单元可选）、撤销把一次展开作为一个撤销步骤。
3. **对 kyto 的意见**：键盘要能方便地打出引导键 `\` 与常用 ASCII 符号（`<`、`>`、`-`、`=`、`/`、`|`、`(`、`)`、`[`、`]`、`{`、`}`），交 kyto 的键盘选型作评审意见，不改其判据（Z13 承接渠道）。

另一条事实降低了依赖：Lean 核心语法的常用符号都有 ASCII 写法（`forall`/`∀`、`fun`/`λ`、`->`/`→`、`exists`/`∃`、`<=`/`≤`、`>=`/`≥`、`/\`/`∧`、`\/`/`∨`、`<->`/`↔`，见理论基础）；所以没有缩写展开时仍能写核心 Lean，但读到的目标与 Mathlib 一类库的记号（`ℕ`、`ℝ`、`≠`、`×`）仍是 Unicode（推断）。

主机期（0.1）不需要钩子：使用者用自己的编辑器。0.1 交表与需求；0.4 在设备上随证明区域接入 kosmo 的钩子。

**示例**

```text
在 C07 的 Lean 单元中输入：\forall n, n + 0 = n
  输入 `\forall` 后键入空格 → `∀ n, n + 0 = n`
输入 `\to`：`to` 是 `top`、`toea` 等的前缀 → 不立即替换；键入空格才提交为 `→`
输入 `\N` 后空格 → `ℕ`（Mathlib 记号；核心 Lean 写 `Nat`）
输入 `\<>` → `⟨|⟩`，光标在两个尖括号之间（$CURSOR 模板）
负例：输入 `\foo` 后空格 → 原样保留 `\foo`，单元显示“未知缩写”（不报展开错误）
负例：在字符串字面量里输入 `\n` → 照上游的做法也会尝试展开；需求写明在字符串与注释中是否展开由钩子按语法区段决定（研究的推荐：字符串字面量中不展开）
撤销：展开 `\forall` 后按撤销 → 回到 `\forall`，再撤销才删去字母
```

**理论基础**

- **前缀树与最长匹配。** 缩写表是一棵前缀树；输入一个字符是 $O(1)$ 的下行，提交是取当前结点的展开。当前缀同时是完整缩写与更长缩写的前缀时（如 `to` 与 `top`），只有遇分隔符才能确定，这就是“唯一前缀时立即替换，否则等分隔符”的规则。上游表中这种前缀歧义很多（见实际应用的统计），所以立即替换不能是唯一的提交方式。
- **输入法与编辑器变换的区别。** 输入法（kosmo 的 K09）在文字进入应用之前处理，适合系统级的组合；编辑器变换（C07 内）知道语法区段与撤销分组。缩写展开要知道“是否在字符串里”与撤销粒度，放在编辑器一侧更合适（研究的判断）。
- **TeX 的控制序列。** `\forall`、`\to` 的写法来自 TeX，数学使用者熟悉（通行事实）。
- **相似字符。** 表中有外形相近的字符（如 `∣`（U+2223，整除）与 `|`），展开时若不显示码点提示，读者可能分不清；这是可读性问题，Lean 的语法把它们当不同记号（推断）。

**实际应用**

- **VS Code 的 Lean 4 扩展**（已核对，2026-12-08 读取 `leanprover/vscode-lean4` master@`1ff3e6b8`，扩展 `package.json` 版本 0.0.245）：设置项 `lean4.input.leader` 默认 `\`、`lean4.input.eagerReplacementEnabled` 默认开启（“Enable eager replacement of abbreviations that uniquely identify a symbol”）、`lean4.input.customTranslations` 允许使用者加缩写；缩写表在 `lean4-unicode-input/src/abbreviations.json`。研究对该表的统计（已核对，脚本只读 JSON）：1,865 个缩写，1,324 种不同的展开，26 个带 `$CURSOR` 的模板，119 个展开多于一个字符，1,269 个缩写是另一个缩写的延长（前缀歧义），最长的缩写 25 个字符；常用项如 `forall`→`∀`、`to`→`→`、`N`→`ℕ`、`and`→`∧`、`ne`→`≠`、`|-`→`⊢`。仓库的许可是 Apache License 2.0（仓库根 `LICENSE`，已核对）。
- **Lean 核心的 ASCII 写法**（已核对，v4.36.0 原文件）：`src/Lean/Parser/Term.lean:385` 的 `unicodeSymbol "∀" "forall"`、`:510` 的 `unicodeSymbol "λ" "fun"`、`:371`、`:1047` 的 `" → " " -> "`；`src/Init/Notation.lean:375`、`:377` 的 `≤`/`<=`、`≥`/`>=`，`:404`、`:405` 的 `∧`/`/\`、`∨`/`\/`；`src/Init/Core.lean:193`、`:195` 的 `<->` 与 `↔`；`src/Init/NotationExtra.lean:89`、`:90` 的 `∃` 与 `exists`。`≠`（`src/Init/Core.lean:870`）与 `×`（`src/Init/Notation.lean:273`）只有 Unicode 记号。
- **Lean 4 web editor**：使用同一种反斜杠缩写输入（未核对）。
- **Emacs 的 Agda 与 Lean 模式**：以 quail 输入法实现 `\forall` 一类的输入（未核对细节）。
- **Isabelle/jEdit**：符号以 `\<forall>` 形式存储，编辑器提供符号补全与 ASCII 缩写（未核对细节）。
- **Coq/Rocq、HOL Light、Metamath**：以 ASCII 记号为主，Unicode 多由记号声明或排版提供（未核对细节）；它们说明“ASCII 优先”可以回避输入问题，但 Lean 的库与目标输出是 Unicode 的。
- **Julia**：REPL 与编辑器以 LaTeX 式缩写加 Tab 输入 Unicode（kosmo 研究转引，`koine@5e653aa1:docs/research/kosmo-target/e-math-editing.md:663`）。

**接口与结果**

缩写表文件（研究的推荐；TSV，照 koine 的数据文件方言之外的 krino 自有格式）：

```text
# krino abbreviations v1; source vscode-lean4@1ff3e6b8 lean4-unicode-input/src/abbreviations.json; license Apache-2.0
abbrev	expansion	origin
forall	∀	upstream
to	→	upstream
<>	⟨$CURSOR⟩	upstream
```

钩子的需求（交 kosmo，形状示意）：

```rust
pub trait AbbrevHook {                                  // kosmo 的 C07 一侧实现，krino 给表
    fn on_char(&mut self, ch: char, ctx: &SyntaxContext) -> Option<Edit>;   // 唯一前缀时立即替换
    fn on_separator(&mut self, ctx: &SyntaxContext) -> Option<Edit>;        // 提交最长匹配
    fn reverse(&self, symbol: char) -> Vec<&str>;                           // 反向查询
}
```

结果：krino 交表与需求文本；kosmo 在 C07（或 K09）实现钩子；kyto 收到键盘意见。

**前置条件**

- 负责人已定（krino 第 12 题）。
- kosmo 的 C07（编程与证明版）；K09 的输入法接口在 kosmo 0.5（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:230`「输入法：K09（0.2 只在协议中预留对象，0.5 随 Notes 与语言范围给出接口，中文输入法引擎在 1.0 之后）。」）；G05 的数学字体覆盖展开出的符号（kosmo 的 0.3）。
- kyto 的键盘选型：`kyto/0.1/E00/T01` 现在 IN PROGRESS（“D1–D4 随横握重做的计划变更重开，批 2 为补充”，`koine@5e653aa1:progress/projects/kyto-0.1.md:29`）。kosmo 研究早已建议把文本输入作为意见提给键盘选型（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:690`）。
- Z13（意见的渠道）、Z15（数据文件的许可与依赖政策）。

**工程要点**

- **许可**：上游表是 Apache-2.0，krino 是 MIT；照搬要保留许可与来源说明（Apache-2.0 第 4 条的署名与 NOTICE 要求，未核对条文细节），或者 krino 自写一份。研究的推荐：数据文件单独放在 `data/abbreviations/` 并附上游许可文本与来源提交，由 Z15 的许可检查放行（推荐默认“缩写表”，负责人已接受，krino 第 29 题，2026-12-08）。
- **锁定与跟进**：表按上游提交锁定；升级 Lean 时同时比对上游表的增删（E19 的例行项），差异进变更记录。
- **大小**：上游表约 37 KB（研究下载的文件大小），在设备上可以整表常驻。
- **时点**：键盘意见现在就该交（kyto 的选型在进行），不必等 krino 0.4；表与需求在 0.1。
- **规模**：S 级任务（表的生成脚本、格式检查、需求文本、意见）。

**验证方法**

- 表的格式检查：没有重复缩写；展开是合法的 Unicode 标量值，不含控制字符；`$CURSOR` 每个展开至多一个；与锁定的上游提交逐项一致（补充项另列）。
- 展开器的性质测试（krino 写参考实现，作为 kosmo 实现的对照）：任意输入序列下，结果与“遇分隔符取最长匹配”的朴素实现相同；立即替换只在唯一前缀时发生；撤销后文本恢复。
- 反向查询：表中每个展开至少查得到一个缩写。
- 设备上的可用性（打一段 Lean 源的按键数）在 0.4 随用户测试量，只测量。

**版本落点**

0.1：缩写表与需求部分；0.4：设备部分。

**风险**

- kosmo 不在 C07 里做钩子（第 9 题选项文字“不增加 kosmo 的计划变更”与本题有张力；处置是钩子作为 kosmo 编程与证明版实例化的输入提交，不单独改 kosmo 的计划）；退路是 krino 在自己的区域里包一层（违背“不自建编辑器”的推荐）。
- 键盘没有方便的 `\` 或括号键，缩写展开也难用；kyto 的选型若已结束，意见只能进下一轮。
- 许可处理不当，公开仓库带入未声明的 Apache-2.0 内容。
- 相似字符造成可读性问题；反向查询与码点提示缓解。

### I09 终端与运行输出的呈现

**功能描述**

I09 写设备上程序输出与终端怎样呈现：

- **作业的输出**：PF-R 运行的程序、展开期 `#eval` 的输出、Lake 构建的日志，都作为作业的有界输出流（J07）进 kosmo 的输出视图 C10：stdout 与 stderr 按块序号交错、stderr 不同样式、头尾保留中间以“已丢弃 N 字节、M 行”替代、终态行总是显示、控制字符与转义序列剥除或转成可见形式（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md` 的 C10 一节）。
- **终态行**：照 Y06 的退出原因（退出码、信号、异常、超出预算、被停止）与 I03 的运行族记号；“运行完成”永不与检查状态共用（I02）。
- **终端**：使用者在 kosmo 的终端（C09、U12，接 krepi 的 PTY 与 shell）里直接运行 `lake`、`lean` 或编出的程序。这时程序是“作为应用运行”的身份（kosmo 的 U14 的 `RunIdentity::Application`），不是证明作业：它的输出不进文档，不产生检查记录，也不能使任何区域显示验收或证明通过（研究的推荐）。`krino 范围页 :68` 所说“Lake 工程的构建、运行与检查都作为证明作业”指经 krino 发起的那一条路（W01）。
- **富输出**：需要自己作图的程序得到受限画布（Y08），在 kosmo 的 C13 中呈现；I09 只写映射，不写画布。

三种输出来源的去向不同（研究的推荐）：

| 来源 | 进程 | 去向 | 随文档保存什么 |
| --- | --- | --- | --- |
| 展开期的 `#eval` 与 `IO.println` | PF-C | 作为该命令位置上的消息进诊断列表（信息级），过长时截断；不进输出视图 | 不保存（可由展开重建） |
| PF-R 运行编出的程序 | PF-R | 输出视图（C10），一次运行一个输出区 | 终态与输出摘要；是否保存全部输出由文档设置决定（kosmo 的 C07 一节：“文档默认只保存输出摘要与终态”） |
| 经 krino 发起的 Lake 构建 | PF-C 及其子进程 | 输出视图，按构建目标分组；诊断另进诊断列表 | 终态、诊断与构建记录 |
| 终端里使用者自己运行的命令 | 作为应用运行 | 终端（C09） | 不进文档 |

展开期输出放进诊断列表而不进输出视图，是因为它属于源码的某个位置、随源版本失效，与 Lean 编辑器把 `#eval` 结果显示为该行的消息一致（推断）；运行的输出属于一次作业，不随源版本失效，只随作业保存。

**示例**

```text
#eval (List.range 1000000).foldl (· + ·) 0 并逐行打印中间值
  → 输出视图显示前 200 行与后 200 行，中间“已丢弃 9.8 MB、999,600 行”；终态行“run.exited(0)”
程序向 stdout 写 ESC[2J 与伪造的“Proof passed”横幅
  → 转义序列剥除，文字按内容样式显示；区域状态不变（负例）
终端中运行 `lake build && lake env leanchecker --from-export out.ndjson` 打印“ok”
  → 只是终端输出；证明区域没有任何状态变化（负例）
程序被停止 → 终态行“run.stopped”（区域停止）或“job.cancelled_forced”（宽限期后强杀）
```

**理论基础**

- **有界与终态不丢。** 输出可以截断并报告，不能静默丢失终态（kosmo 的 C10 所引的应用平台规则）。
- **终端转义注入。** 终端与日志查看器若解释不可信程序输出中的转义序列，程序就能伪造界面（终端转义注入是公开报道过的问题类，未核对具体条目）；所以输出视图不是终端，剥除控制字符。
- **运行身份决定权限与语义。** kosmo 的 B52 与 U14：文档内的工作进程与作为应用运行的程序走不同的界面路径；同理，终端里的检查不是文档中的检查结论（推断）。

**实际应用**

- **VS Code 的 Lean 扩展**：`#eval` 的输出显示为消息（检索摘要）；大量输出时编辑器变慢是常见抱怨（未核对）。
- **Jupyter**：输出有速率限制，超过时丢弃并提示（`iopub_data_rate_limit`，未核对当前默认值）。
- **CI 的日志视图**：截断长日志、终态单独显示（通行做法）。
- **kosmo 的 U12**：作业流控制台（无 PTY，结果经作业的有界流）与 PTY 上的终端应用两种形态（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md` 的 U12 一节）。

**接口与结果**

```rust
pub enum OutputSource { Run(JobId), ElabEval { unit, version }, LakeBuild(JobId) }
pub struct OutputChunk { job: JobId, stream: Stdout | Stderr | Progress, seq: u64, bytes: Bytes,
                         dropped_bytes_before: u64, dropped_lines_before: u64 }   // C10 的信封
pub struct FinalLine { job: JobId, token: StatusToken /* run.* 或 job.* */, exit: Option<ExitReason> }
```

结果：作业的输出按块进 C10；终端输出只在 C09 中，不经 krino。

**前置条件**

- J07（有界规则与上界）、Y06（退出原因）、Y08（受限画布）、J02（作业种类）。
- kosmo 的 C09、C10、U12、U13、U14；krepi 的 PTY 与 shell（krepi 0.8「终端、shell 与本机工具链」，PTY 与 shell 在 0.7 先行，`koine@5e653aa1:plans/kosmo-target-scope.md:564`）。

**工程要点**

- 输出块的上界与头尾保留量由 J07 定；0.4 先用保守的固定值。
- 不合法的 UTF-8 字节以替换字符显示，原始字节计入丢弃统计之外（推断）。
- 终端里的 Ctrl-C 与区域的停止不是一回事（kosmo 的 C11 研究：终端区域内的停止先发 INTR，宽限期后结束前台进程组，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1040`，原文写“与 krepi 0.4 配对的版本”，按现行读作编程与证明版）。
- 规模：并入 I05 的任务（S 级的映射与测试）。

**验证方法**

- 洪流测试：脚本化 worker 产生大量输出，头尾与丢弃计数正确，终态行总在。
- 转义注入负例：输出中的 ESC 序列不改变视图，伪造的徽标文字不改变区域状态。
- 终端负例：终端里运行检查器不改变任何区域的状态（审查核对）。

**版本落点**

0.4：全部。

**风险**

- 使用者在终端里跑了检查，以为文档中的证明也通过了；措辞与说明缓解。
- PTY 的信号能力（INTR、进程组）未定，终端里停止 Lake 可能只停前台进程。

### I10 停止控制

**功能描述**

停止控制始终可用：`krino 范围页 :139`–`:140`「Output, progress and messages are bounded, and the stop control stays usable.」；`krino 范围页 :69` 所在一行「stop first requests cancellation and ends the isolated worker when the job exceeds its limit; cancelled, failed or stale jobs publish no further updates; each job publishes exactly one final state」。I10 是这条规则在两个时期的入口：

- **行模式（0.1）**：子命令模式下，第一次 Ctrl-C 向当前作业发取消请求（J04 的协作取消：Lean 前端的取消令牌与心跳），显示“正在停止”；在宽限事件之后仍未结束，或使用者第二次按 Ctrl-C，结束作业的子进程组（主机上的强杀），终态“已取消（强制）”。会话模式下另有 `stop [job]` 命令。`krino` 本身不因第一次 Ctrl-C 退出。
- **设备（0.4）**：区域内的停止（kosmo 的 C11）只停这个区域的作业；全局停止（kosmo 的 H05、K05）作用于前台会话；两者同时到达只产生一次取消请求。krino 把两种入口都映射到 J04，宽限期由 krepi 的作业策略给出，krino 与 kosmo 都不自己计时决定强杀（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md` 的 C11 一节接口：“宽限期由 krepi 的作业策略给出，kosmo 只显示，不自己计时决定强杀”）。
- **终态**：停止与完成竞争时只发布一个终态；kosmo 的 B38 取“取消先被受理则终于取消并丢弃结果”。检查作业被停止时不产生检查记录（不会有半份记录）。

停止在各类作业上的后果（研究的推荐，语义归 J04，本表只写界面要说清的部分）：

| 作业 | 停止之后 | 界面要说明的 |
| --- | --- | --- |
| 展开（语言服务器的 worker） | 该文件的展开中止；下一次编辑或显式“重新展开”时从头或从快照继续 | 诊断与目标停在“未完成”，不显示为错误 |
| 导出与检查（PF-C 导出、PF-K 检查） | 没有记录；封存件若已写出则作废 | “检查已取消”，与“不满足”区分 |
| 编译 | 产物不登记；中间文件留在私有暂存，随暂存清理 | “编译已取消” |
| 运行（PF-R） | 程序结束；已写的文件不回滚 | “运行已停止”，写明是否强制 |
| Lake 构建 | 已完成的目标保留其产物与记录，未完成的作废 | 列出已完成与未完成的目标数 |

强杀语言服务器的 worker 之后，下一次展开要重新装载依赖的 `.olean`，在设备上可能很慢；界面应在停止确认时说明“将重新展开”（推断，代价由 Z01 测量）。

**示例**

```text
行模式：krino run Loop:main（不终止）
  ^C → "job j7 stopping (cancel requested)"；Lean 程序不检查取消 → 宽限事件到 → 结束子进程组
  → "job j7 cancelled (forced)"；退出码 4
行模式：krino elab Slow.lean（展开中的长策略）
  ^C → 取消令牌置位；前端在下一次心跳检查时中止 → "job j8 cancelled"
设备：证明区域中检查作业 k 在 PF-K 中运行，按区域的停止
  → 已请求取消；PF-K 结束 → 终态 job.cancelled；没有检查记录；源内容不变
竞态：停止恰在 PF-K 完成时送达
  → 取消先受理：job.cancelled，结果丢弃；完成先受理：check.* 与 accept.*，停止请求作废（只有一个终态）
负例：对已结束的作业按停止 → 无事发生，不产生第二个终态
```

**理论基础**

- **协作取消与抢占终止。** Lean 的展开以心跳计量资源（`maxHeartbeats`），前端在心跳处检查取消（研究所读的 Lean 运行时资料，检索摘要）；编译出的程序与紧循环的原生代码可以不检查取消，所以只靠协作取消不够，要有宽限期后的强杀（与 kosmo 的 C11 对 CPython 的分析同构，已核对其所引的 Python 文档）。
- **唯一终态。** 取消请求与终止完成分开报告；完成与取消竞争只发布一个终态（应用平台规则，kosmo 研究转引）。
- **控制通道独立。** 停止请求不能排在输出之后（Jupyter 的控制通道，已核对 kosmo 研究的转引）；行模式下 Ctrl-C 经信号到达，不经标准输入，天然独立。

**实际应用**

- **VS Code 的 Lean 扩展**：编辑时前端取消旧的展开；有“重启文件”与“重启服务器”命令（检索摘要）。
- **Jupyter**：中断（发 SIGINT 或控制通道消息）与重启内核两级（已核对 kosmo 研究的转引）。
- **`lake build` 的 Ctrl-C**：终止构建子进程（未核对细节）。
- **kosmo 的 C11**：两段停止与状态显示；kosmo 的 I04 行模式中按键取消作业的做法（原始模式）。

**接口与结果**

```rust
pub struct StopRequest { job: JobId, scope: StopScope /* Region | Global | LineInterrupt */, seq: u64 }
pub enum StopOutcome { CancelRequested, AlreadyFinal, Forced }      // 终态仍只由 J03 发布
// 行模式：fn on_sigint(&mut self) -> StopRequest；第二次 SIGINT → scope 升为强制
```

**前置条件**

- J03（唯一终态）、J04（取消与强杀）、J05（预算）；I03（作业族记号）。
- kosmo 的 C11（0.4）、H05、K05；krepi 的 Job 取消与强杀（krepi 0.4 门第 1 项“可取消、可强杀”，`koine@5e653aa1:plans/krepi-target-v0.4.md:45`）。

**工程要点**

- 主机上以子进程组运行 `lean`、`lake` 与编出的程序，强杀结束整个进程组，避免遗留孙进程（推断）。
- 信号处理需要一个小依赖，由 Z15 放行；Windows 不是主机目标（同 kosmo）。
- 设备上 krino 不实现强杀，只发请求；强杀由 krepi 的 Job 执行。
- 规模：0.1 并入 I01 的任务；0.4 并入 I05。

**验证方法**

- 状态机测试：开始前停止、运行中停止、停止与完成竞争（两种受理次序各 1 例）、忽略取消直到强杀；每种只有一个终态。
- 冻结的不终止样例（Z03）：不终止的 `#eval`、不终止的程序、不终止的检查（构造的大导出），停止后无后续更新。
- 设备上的停止时延由 krepi 的收据取得，krino 不另立设备证据。

**版本落点**

0.1：行模式部分；0.4：设备部分。

**风险**

- Lean 编出的原生代码不检查取消，只能强杀；强杀会丢失语言服务器的会话状态，重新展开费时。
- 区域停止、全局停止与终端 Ctrl-C 三种入口并存，使用者分不清停的是什么；措辞要与 kosmo 的 H05 一起定。

### I11 学习活动与考试模式中的限制

**功能描述**

I11 写形式化工作台在两类场景中的限制与措辞：

1. **学习活动中的措辞**：`krino 范围页 :112`–`:114`「A geometric observation, or a reference answer or score in a learning activity, is not a formal proof either.」学习活动的作答、自检与评分（kosmo 的 U19，CAP-20）不进入 krino 的检查与验收词汇；一道“用 Lean 证明”的习题，其作答状态（已提交、已完成）与 krino 的验收结论分开显示，“证明通过”仍只按 I02 的三个条件出现。
2. **受限使用模式（CAP-19）**：`krino 范围页 :128`–`:130`「A restricted usage mode can turn off program execution. krepi enforces such a restriction at every service entry, including the one that runs compiled artifacts; hiding a command in the interface is not a restriction.」krino 交一份自己的入口清单给 krepi（照 Y09），写明每个入口在受限模式下的默认处置；界面上的禁用只是呈现。下表是 Y09 入口表的摘录，以 Y09 为准（入口表只在 Y09 维护）：

   | krino 的入口 | 受限模式“关闭程序执行”时 | 执行者 |
   | --- | --- | --- |
   | PF-R 运行编出的产物（Y06） | 拒绝 | krepi 的服务入口 |
   | 本机编译与链接（Y01） | 拒绝（编出产物也无用，且调用外部工具） | krepi 的服务入口 |
   | 插件与共享库装载（E14、W05） | 拒绝；可执行内存权由 supervisor 撤回 | krepi（ADR-0020 决策 7“受限模式撤回”） |
   | Lake 取依赖与运行 Lake 脚本（W03、W06） | 拒绝 | krepi 的服务入口 |
   | 展开期的求值命令（`#eval` 一类） | 拒绝：krino 在 PF-C 展开之前识别并给出带位置的诊断，作辅助（负责人已定，krino 第 26 题） | krino（PF-C） |
   | 展开（解析、策略与宏的执行） | 保留，并在受限模式的说明中如实声明展开期仍执行用户的元程序（第 26 题） | — |
   | 检查（PF-K） | 保留（检查不是运行用户程序） | — |

3. **可能泄露答案的命令**：在考试或作业中，库搜索类策略（如 `exact?`、`apply?`）与自动化策略可能直接给出证明。它们是否算“泄露答案”由 CAP-20、CAP-19 的产品规格定；研究的判断是：在 PF-C 里按名字禁用策略只是学习辅助，不是安全边界，因为使用者可以在源码里定义自己的宏或策略绕开名字检查；唯一可靠的边界是验收策略（公理、陈述对照）与 krepi 在服务入口的限制。
4. **定义空位一类的习题**：若习题让学生补全定义再证明性质，学生可以选一个使定理平凡的定义；comparator 明说这类挑战可以被钻空子，需要另外的（可能是人工的）审核（已核实）。krino 对这类作业在记录中标“需审核”，不显示“证明通过”之外的额外保证。陈述由出题者经陈述侧导出固定（S02、S08），学生改陈述会被陈述对照挡住。

**示例**

```text
考试前进入受限模式（关闭 CAS 与程序执行）：
  证明区域中按“运行” → krepi 的服务入口拒绝，界面显示“受限模式：程序执行已关闭”（类型化的错误）
  经命令面板或快捷键发出同一命令 → 仍被拒绝（负例：隐藏命令不是限制）
  按“检查” → 照常检查；“证明通过”照常按 I02 显示
学习活动“证明 n + 0 = n”：出题者给陈述侧导出
  学生用 simp 完成 → Proof passed（策略 standard/v0）；活动单独显示“已完成”
  学生把陈述改成 True 再证明 → 陈述对照失败 → accept.not_met（"statement changed"）（负例）
  学生用 sorry → accept.not_met；活动可显示“未完成”，与证明状态分开
定义空位：要求补 f 使 ∀ n, f n ≥ n；学生补 f n := n → 证明平凡 → 记录标“需审核”
```

**理论基础**

- **执行与呈现分离。** 受限模式必须在服务入口执行，不只隐藏菜单（kosmo 的 H10 一节转引的应用平台规则）。
- **展开就是执行。** Lean 的宏、策略与 `#eval` 都在展开期运行用户写的元程序（IR 解释执行，见 E10、Y02）；所以“关闭程序执行”对 Lean 不能简单读作“关闭 PF-R”，要写明展开期的解释执行算不算。负责人已定（krino 第 26 题，2026-12-08）：受限模式关 PF-R、本机编译、插件与 Lake 脚本；展开期的执行保留并如实声明；krino 另在 PF-C 拒绝 `#eval` 一类命令作辅助。
- **陈述的忠实。** “misformalization is the biggest problem for non-adversarial situations”（Zulip 讨论，已核实）；在教学中，出题者固定陈述、krino 对照陈述，是防止学生改题的唯一机制。
- **标示与考试认可无关。** kosmo 的文案规则：受限模式“implies no approval for any examination”（`koine@5e653aa1:docs/research/kosmo-target/h-desktop-environment.md:771`）。

**实际应用**

- **TI-Nspire 的 Press-to-Test**：LED 指示限制状态，退出后恢复设置（kosmo 研究，已核对）。
- **Lean 的教学游戏**：自然数游戏一类的 Lean 4 游戏按关卡解锁可用的策略（未核对细节）；它们以前端规则限制策略，是学习辅助。
- **comparator**：为 AIMO 一类竞赛设计，挑战文件固定陈述，比较陈述与允许的公理（已核对）。
- **kosmo 的 U19**：自检只在作者允许时出现，结果样式与“证明通过”不同（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md` 的 U19 一节）。

**接口与结果**

```rust
pub enum KrinoEntry { Elaborate, EvalAtElab, Compile, Run, LoadPlugin, LakeFetch, LakeScript, Check }
pub struct RestrictionTable { rows: Vec<(KrinoEntry, Disposition /* Allow | Deny | Pending */, Enforcer)> }
pub struct ActivityProofTask { statement_export: Digest, policy: PolicyRef,
                               definition_holes: bool /* true → 记录标“需审核” */ }
```

结果：给 krepi 的入口清单（随 Y09）；证明区域在受限模式下查询策略状态（kosmo 的 W16）并呈现禁用原因；学习活动的作答状态与证明状态两列显示。

**前置条件**

- CAP-19、CAP-20（`koine@5e653aa1:docs/product/capabilities.md:61`、`:62`）。
- Y09（入口清单的承接代码）、S02、S08、S09。
- kosmo 的 H10（0.5）、W16 的受限模式部分（0.5）、U19（0.8）。
- krepi 的受限模式规格与执行（SL 域的 SL17、SL18，「安全生命周期」在 0.6）；「本地作答与自检」在 krepi 0.9，CAP-20 产品规格的 ADR 是该版队首的决策任务（`koine@5e653aa1:plans/krepi-target-scope.md:423`）。

**工程要点**

- 入口清单是 krino 的数据，随 Y09 交 krepi；krino 的界面只读策略状态，不自己执行限制。
- 学习活动的部分要等 CAP-20 的产品规格，krino 0.5（配 krepi 0.9）承接；0.4 只做受限模式部分。
- 规模：0.4 一个 S 级任务；0.5 一个 S 到 M 级任务（视产品规格）。

**验证方法**

- krepi 的联合测试：受限模式下每个被拒的入口经任何路径（命令、快捷键、终端）都被拒（krepi 执行，krino 交用例）。
- krino 的单元测试：入口清单完整（每个作业种类都有一行）；策略状态变化时界面的禁用呈现正确。
- 学习活动：改陈述、`sorry`、定义空位三个负例。

**版本落点**

0.4：受限模式部分；0.5：学习活动部分。

**风险**

- CAP-20 的产品规格没有排期，学习活动的部分可能落空。
- 展开期执行保留（负责人已定，krino 第 26 题），使用者可能误以为“关闭程序执行”覆盖了全部用户代码；缓解：受限模式的说明与界面文字写明“展开时仍执行策略与宏，`#eval` 一类命令被拒绝”，不写“已关闭全部程序执行”。
- 使用者把受限模式读成考试认可。

### I12 检查证明命令与焦点分派

**功能描述**

`krino 范围页 :69` 所在一行「Proof jobs started from a document, for example with the check proof command delivered to the focused region; a check is a service request, not a system call of its own. Each job carries its document scope, source, environment and settings versions and a resource budget.」I12 写这条命令从按键到服务请求的路径：

1. **声明**：证明区域的描述符声明语义命令 `CheckProof`（及 `Stop`、`PinGoal` 等）；kosmo 把语义命令只送焦点区域，区域未声明的命令由宿主拒绝（`koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:975`）。
2. **送达**：命令带焦点代次；代次已过（焦点在命令到达之前已移走）的命令丢弃。
3. **请求**：krino 的区域把命令变成对 krepi 文档服务的服务请求：问题作用域、证明单元、源版本、环境与设置版本、验收策略、预算（取自父作用域，J05）；文档服务与 Job 建立 PF-C 的导出作业与 PF-K 的检查作业（J10、J11）。
4. **去重**：同一（单元、源版本、策略）已有在途或已完成且未陈旧的检查时，不再建新作业，返回已有的作业或记录（幂等，研究的推荐）。
5. **结果**：结论由认证的检查器会话提交（J09），区域经文档客户端读到记录，更新 I07 的面板与 I02 的状态。

检查的范围（研究的推荐，待决）：默认检查光标所在的顶层声明及其依赖闭包（与 S02 的“只导目标声明及其依赖闭包”一致）；另有“检查整个单元”的命令。三种做法的比较：

| 做法 | 记录数 | 陈旧的粒度 | 代价 |
| --- | --- | --- | --- |
| 光标处的声明及其闭包（推荐） | 每个被检查的定理一份 | 只在该定理的闭包改变时陈旧（若 S13 取模块化判定） | 导出与检查只涉及闭包，设备上最省；使用者要对每个定理分别按检查 |
| 整个单元 | 每个单元一份，内含多个定理 | 单元内任一处改动即陈旧 | 一次检查全部，记录粗；一处 `sorry` 使整份不满足 |
| 使用者选择（在单元内勾选） | 介于两者之间 | 同所选 | 界面多一层选择，只用按键时操作多 |

光标不在任何定理内时（如在 `import` 行），“检查”给出 `NothingToCheck` 并提示改用“检查整个单元”。

**谁可以发起**：只有区域的提供方（krino）代使用者发起；文档中的其他区域（如 Notes 或 Python 单元）不能代为发起证明检查，但可以读已提交的记录作为共享值（G03）。这条推断来自 krino 范围页“只有认证的检查器会话提交结论”与“作业带文档作用域”两句，具体授权由 krepi 的会话策略执行。

krino 范围页写“The check proof command reaches the focused region through krepi's GUI bridge”（`krino 范围页 :50`–`:51`），按 kosmo 的定位改读：焦点与语义命令在 kosmo 的显示服务器与框架，服务请求在 krepi（Z16 的改写项）。

**示例**

```text
焦点在证明区域，光标在 theorem add_zero 内，按“检查”键
  → CheckProof{gen 41} 送到 krino.proof 区域 → 服务请求 {scope P3, unit u, s13, env e3, policy standard/v0, budget from P3}
  → PF-C 导出 → PF-K 检查 → 记录提交 → 面板显示
在请求发出前焦点移到 Notes 区域（代次 42）→ gen 41 的命令丢弃（负例）
焦点在 Notes 区域时按“检查” → Notes 未声明 CheckProof → 宿主拒绝，提示“此处没有可检查的证明”（负例）
连按两次“检查” → 第二次返回同一作业（去重）
源改到 s14 后再按 → 新作业；s13 的记录标陈旧
```

**理论基础**

- **焦点代次。** 旧代次的输入不进新视图（kosmo 的 K04 与 W12 的规则），防止命令落到使用者已离开的区域。
- **服务请求而非系统调用。** 检查是文档服务的一项服务，授权在会话与作用域上（krepi 的 AP11，`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:736` 一段：接合的授权点在进程边界）。
- **幂等键。** 以（单元、源版本、策略）为键使重复请求无副作用（分布式系统的通行做法）。

**实际应用**

- **编辑器的命令与键位**：VS Code 以命令标识与键位表分派命令到当前焦点的编辑器（通行做法）；Lean 扩展没有“检查证明”命令，因为编辑即展开（检索摘要），krino 的“检查”是展开之外的独立一步。
- **Jupyter 的 `execute_request`**：前端把执行请求发给内核，带会话与消息标识（已核对 kosmo 研究的转引）。
- **comparator 的调用**：一次比较对应一次独立进程运行（已核对）。

**接口与结果**

```rust
pub struct CheckProofCmd { focus_gen: u64, at: Option<ByteOffset>, scope: CheckScope /* DeclAtCursor | WholeUnit */ }
pub struct CheckRequest { problem: ProblemScope, unit: UnitRef, stamp: Stamp, target: CheckTarget,
                          policy: PolicyRef, budget: BudgetRef, idempotency: (UnitRef, SourceVersion, PolicyRef) }
pub enum CheckRequestError { NotFocused, StaleFocus, NothingToCheck, Restricted(Reason), BudgetDenied }
```

**前置条件**

- kosmo 的 W12（语义命令只送焦点区域）、W04（命令）、K06（焦点）、K08（键位）。
- krepi 的文档服务与 Job（J10、J11；AP11 的 0.8 部分）。
- I05（区域描述符）、J09（结论提交）、S02（闭包）、S09（策略）。

**工程要点**

- 命令在区域描述符中声明，键位由 kosmo 的键位表给出；krino 不自己抓键。
- 预算取自父作用域；问题作用域内的并行作业共享额度（J12）。
- 规模：并入 I05 的作业接合任务。

**验证方法**

- kosmo 的区域测试套件：命令只送焦点区域、旧代次丢弃、未声明的命令被拒。
- 去重：并发与重复的检查请求只产生一个作业。
- krepi 的联合测试：服务请求的作用域越权被拒。

**版本落点**

0.4：全部。

**风险**

- 检查范围（光标处声明还是整个单元）的选择影响记录的数量与陈旧判定，要早定（交待决问题）。
- 范围页的“GUI bridge”过时写法若不改，读者以为 krepi 有图形桥（Z16）。

### I13 证明工作台应用

**功能描述**

krepi 0.8 门第 3 项所等的“证明工作台应用 krino”（`koine@5e653aa1:plans/krepi-target-v0.8.md:29`「队尾门项所等的：kosmo 编程与证明版的标签与证明工作台应用 krino（门第 3 项）」；`koine@5e653aa1:plans/krepi-target-scope.md:61` 把 CAP-21 的不由 krepi 交付的部分写作“工作台应用 krino”）。I13 写 krino 作为一个建在 kosmo 框架上的应用，在文档区域之外提供的东西：

- **应用身份**：一个应用标识（暂名 `krino`），在启动器中出现（kosmo 的 H03），同一应用也是证明区域的提供方（I05）——一个应用、两种入口，不另起进程种类（研究的推荐）。
- **工程浏览**：打开 Lake 工程（kosmo 的 H13 文件浏览含 Lean 工程），列出模块、目标与依赖，发起工程级的构建、运行与检查（W01–W04），结果同其他证明作业。
- **检查记录浏览**：按工程或文档列出检查记录，按陈旧、策略、检查器过滤；打开一份记录即 I07 的面板。
- **设置与说明**：只读显示当前的验收策略（定义方见 S09）、Lean 版本与库集（W11、W12）、可信基声明（S12）、缩写表（I08 的反向查询）。
- **0.5 的桌面联合部分**：与 krepi 0.9 的“桌面联合验收”配合；Linux 路径（E20）的导出经文件交接进原生 PF-K（J13）时，从本应用发起导入与检查。

不做：IDE 功能（补全、跳转、重构）；在应用中运行 Lean 的用户小组件（ProofWidgets 不运行，`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:1328`）。

**示例**

```text
启动器中打开“krino” → 工程列表；打开冻结工程 W13-A（五类之一：外部 git 依赖）
  → 依赖按锁定摘要核对通过 → 构建作业 → 诊断列表；检查 theorem t → 记录面板
lake-manifest.json 中某依赖的摘要不符 → W03 的类型化错误“依赖来源与锁定摘要不符”，构建不开始（负例）
依赖库更新后打开记录浏览 → 依赖该库的 12 份记录标陈旧，可批量重检
受限模式中打开 → “运行”“构建”显示禁用及原因；“检查”可用
0.5：从 Linux 路径导入一份导出文件 → 原生 PF-K 检查 → 记录写明“导出来自 Linux 路径的官方工具链”
```

**理论基础**

- **运行身份。** kosmo 的 B52：作为应用运行的程序按应用的权限开窗口；文档内的工作进程只经区域。工作台应用是前者，证明区域是后者，同一个提供方应用承担两者（推断）。
- **工程模型。** Lake 的工程、目标与锁定文件是工作台的自然单位（W 域）；文档中的证明单元是另一种单位（G01）。两者的检查记录共用 S10 的格式。

**实际应用**

- **VS Code 加 Lean 扩展**：打开 Lake 工程、按文件展开、调用 `lake`（检索摘要）。
- **Isabelle/jEdit**：Theories 面板列出理论的处理状态（未核对细节）。
- **CoqIDE、jsCoq**：独立的证明 IDE 与浏览器中的 Coq（未核对细节）。
- **kosmo 的 U06**：kamp、kyklo、krino 建在框架上的需求表；krino 一行写“形式化源码单元、目标与诊断视图的装配、检查记录的显示、证明作业的提交”（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:590`）。

**接口与结果**

```text
AppDescriptor { app_id: "krino", version, regions: ["krino.proof@1"],
                commands: [OpenProject, Build, Run, CheckProof, ShowRecords, Stop],
                capabilities: [DocumentClient, JobClient, FileAccess(project dirs)],
                entries: [Launcher, FileType(".lean"), FileType("lakefile.*")] }
```

结果：一个可在启动器中打开、可作区域提供方的应用；它的标签被 krepi 0.8 门第 3 项锁定（Z10）。

**前置条件**

- kosmo 的 W13（应用模型）、H03（启动器的登记）、H13（文件浏览）、U06（框架需求的读法，在结构化数学版）、J01、J02（SDK 与首次发布，编程与证明版）。
- krepi 0.8「Lean 与形式化工作台」与门第 3 项；krepi 0.9 的“桌面联合验收”（`koine@5e653aa1:plans/krepi-target-v0.9.md:53` 只写“以 kosmo 框架构建的两个真实桌面应用”，没有点名 krino）。
- krino：I05、I07、W01–W04、J13（0.5）。

**工程要点**

- **位置**：`crates/krino-app/`（暂名）是程序入口，链接 `krino-region` 与工程浏览；与区域同一进程。
- **顺序**：0.4 先做区域（流程 4 只需区域），工程浏览与记录浏览随后；krepi 0.8 门第 3 项锁定的是应用的标签，应用至少要能在启动器中打开并提供区域（推断）。
- **规模**：0.4 一到两个 M 级任务；0.5 一个 S 到 M 级任务。
- **陷阱**：kosmo 的 U06 在结构化数学版，若编程与证明版先到，“建在框架上的应用”的部分需求可能还没写定（`koine@5e653aa1:plans/kosmo-target-scope.md:258`）。

**验证方法**

- kosmo 的应用模型测试（登记、生命周期、重建）用 krino 跑一遍。
- 冻结工程集（W13）在应用中逐个构建、运行与检查，与命令行（I01）的记录逐字段相同（除平台字段）。
- 整机流程 4 的设备收据（krepi 0.8 门第 3 项）在检查点记录中引用（Z10）。

**版本落点**

0.4：应用部分；0.5：桌面联合部分。读法：0.5 部分是研究的建议，krepi 0.9 的桌面联合验收不点名 krino（`koine@5e653aa1:plans/krepi-target-v0.9.md:53`），是否进入由 krepi 0.9 实例化决定，经 Z14 第三批提请；kosmo 的 U06 在结构化数学版，与编程与证明版的先后浮动，0.4 的门不以 U06 为前提。

**风险**

- 范围膨胀成 IDE；目标全集没有补全与重构，任务的“不含”要写明。
- krepi 0.9 的桌面联合验收不点名 krino，0.5 的桌面联合部分是否进 krepi 的验收由 krepi 0.9 实例化定（经 Z14 提请）。
- 门第 3 项移到 krepi 0.9 首个检查点之后仍不到，由负责人以 ADR 限定关闭（`koine@5e653aa1:docs/decisions/0052-krepi-long-term-plan.md:439`）。

## 域内依赖与建议顺序

依赖（箭头读作“是……的输入”）：

- S11 → I03 → I02 → I01、I07；G04–G07、G10 → I04 → I06、I05；I03 → I04。
- J03、J04 → I10；J07、Y06 → I09；J09、J11 → I12、I07；Y09 → I11。
- kosmo 的 C07、C08、C11、C12、W12、U08 → I05 → I12、I09、I10（设备部分）、I13。

建议顺序（研究的推荐）：

1. **0.1 先交契约与措辞**：I03、I02（同一个 S 级任务），随后 I04 v0（M 级，含会签），与 G13 的首个录制包、I06 的录制部分同批交 kosmo；时间要求是 krepi 0.2 实例化之前（负责人已定，krino 第 19 题，2026-12-08，第 5 题的展开）。
2. **0.1 的前端**：I01 与 I10 的行模式部分（M 级），用来跑 0.1 的七个演示场景。
3. **0.1 的输入**：I08 的表与需求（S 级），键盘意见现在就交 kyto（`kyto/0.1/E00/T01` 在进行）。
4. **0.4**：I05 → I12 → I07、I09、I10 → I13；I11 的受限模式部分随 Y09。
5. **0.5**：I11 的学习活动部分（等 CAP-20 产品规格）、I13 的桌面联合部分。
6. **1.0**：I02–I04 冻结，与 S09、S10 同时。

## 未纳入本域的内容

- **kosmo 的控件、徽标的绘制与输入法本身**：C07–C13、U08、K09、H05、H10 在 kosmo；本域只写 krino 交给它们的数据与规则。
- **目标与诊断的数据类型、位置换算、取数通道**：G04–G08。
- **验收策略的语义与记录的字段**：S09、S10。
- **kosmo 框架的取用机制**（submodule、crates.io、ADR-0033 的复核）：Z11。
- **IDE 功能**（补全、跳转定义、重构）：目标全集没有；语义记号与悬停的数据在 G12，只交 kosmo 的编辑器。
- **设备上运行 Lean 的用户小组件（ProofWidgets 的 JavaScript）**：不运行，除非负责人另行决定嵌入 JavaScript 引擎（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:788`）。
- **主机上的图形界面**：负责人已定（krino 第 9 题）不做；研究草案提出的“主机工作台窗口”（插入 kosmo 的主机版本）没有采纳。
- **界面语言与翻译**：随 kosmo 的 B59 另定；本域只交记号与英文默认文字。
- **kalyx 证书的显示**：导出的 Lean 文件当普通证明作业检查（负责人已定，krino 第 11 题），显示同其他证明；“证书经 kalyx 的独立检查器重验”这一种“成立”的措辞不在 krino（研究指出现有文字没有规定，归 kosmo 与 kalyx）。

## 参考文献

**I01 主机行模式前端与命令**

- krino 范围页：`krino@cfb0019:docs/scope.md:57`–`:83`、`:120`–`:127`。
- kosmo 的 I04：`koine@5e653aa1:docs/research/kosmo-target/i-platform-integration.md:354`–`:433`（行模式只用 `std`、会话脚本测试）。
- Lean 的命令行选项：https://github.com/leanprover/lean4/blob/v4.36.0/src/util/shell.cpp#L190（`json`，已核对本地副本 v4.36.0 `611c117b`）。
- leanprover-community/repl：https://github.com/leanprover-community/repl（检索摘要，未核对当前版本）。
- ADR-0029 决策 4：`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:40`。

**I02 证明通过的显示规则与主机措辞**

- `krino 范围页 :65`、`:101`–`:114`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:803`、`:810`、`:822`。
- krepi 的 AP11：`koine@5e653aa1:plans/krepi-target-codes.md:620`；`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:724`–`:768`。
- Lean 参考手册 Validating Proofs：https://lean-lang.org/doc/reference/latest/ValidatingProofs/（4.36.0，已核对）。
- Kernel Arena 的检查器说明：https://arena.lean-lang.org/results.json（2026-12-08 19:58:36 UTC，`0dd08822`，已核对）。

**I03 状态词汇与显示表**

- `krino 范围页 :74`–`:83`、`:111`–`:112`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:818`；`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:985`。
- WCAG 2.x 成功准则 1.4.1 Use of Color：https://www.w3.org/WAI/WCAG21/Understanding/use-of-color（未核对）。
- GitHub Checks API 的 conclusion 值：https://docs.github.com/en/rest/checks/runs（未核对）。

**I04 IF-25 证明一份**

- `koine@5e653aa1:docs/architecture/interfaces.md:40`、`:73`。
- `koine@5e653aa1:plans/kosmo-target-scope.md:953`、`:967`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:101`、`:793`–`:803`；`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1126`、`:1127`、`:1142`。
- kosmo 的 UD-20：`koine@5e653aa1:progress/projects/kosmo-0.1.md:285`。
- Lean 源码（v4.36.0，已核对）：https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Data/Lsp/Extra.lean#L92-L124；https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Server/ProtocolOverview.lean#L457-L467；https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Data/Position.lean#L75-L94；https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Data/Lsp/BasicAux.lean#L26-L28；Lean 的语言服务器不协商 positionEncoding（已核对）。
- LSP 3.17 规范：https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/（已核对，kosmo 研究转引）。
- Pact 契约测试：https://docs.pact.io/（未核对）。

**I05 证明区域的提供方**

- `koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:965`、`:975`、`:981`、`:990`、`:1003`–`:1012`、`:1021`、`:1027`。
- `koine@5e653aa1:docs/architecture/application-platform.md:66`。
- `koine@5e653aa1:plans/kosmo-target-scope.md:260`、`:564`、`:578`、`:730`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:80`、`:643`、`:644`。
- Wenzel，“Asynchronous User Interaction and Tool Integration in Isabelle/PIDE”，ITP 2014（检索摘要，kosmo 研究转引）。

**I06 目标视图与诊断列表的交互数据**

- Lean 源码（v4.36.0，已核对）：https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Server/FileWorker/RequestHandling.lean#L189-L226；https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Server/ProtocolOverview.lean#L457-L461。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md` 的 C12 一节（`:1061`–`:1148`）。
- `koine@5e653aa1:plans/kosmo.md:198`（护栏 8）。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:833`。

**I07 检查记录面板与可信徽标的数据**

- `krino 范围页 :65`、`:101`–`:107`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:1274`、`:1328`。
- `#print axioms` 读 `.olean` 中预先算好的清单：https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Util/CollectAxioms.lean（已核对）。
- Schechter 等，“The Emperor's New Security Indicators”，IEEE S&P 2007（检索摘要，kosmo 研究转引）。

**I08 Unicode 缩写表与展开钩子**

- 负责人已定（krino 第 12 题，2026-12-08），原话见 [ADR-0087](../../decisions/0087-krino-project.md)。
- VS Code 的 Lean 4 扩展：https://github.com/leanprover/vscode-lean4（master@`1ff3e6b8`，2026-12-02 提交，2026-12-08 读取；`lean4-unicode-input/src/abbreviations.json`、`vscode-lean4/package.json` 0.0.245、`LICENSE` Apache-2.0；已核对）。
- Lean 源码 v4.36.0（已核对）：https://github.com/leanprover/lean4/blob/v4.36.0/src/Lean/Parser/Term.lean#L371（与 #L385、#L510、#L1047）；https://github.com/leanprover/lean4/blob/v4.36.0/src/Init/Notation.lean#L375-L406；https://github.com/leanprover/lean4/blob/v4.36.0/src/Init/Core.lean#L193-L195（与 #L870）；https://github.com/leanprover/lean4/blob/v4.36.0/src/Init/NotationExtra.lean#L89-L90。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:230`、`:690`、`:714`、`:1121`；`koine@5e653aa1:docs/research/kosmo-target/e-math-editing.md:663`。
- kyto 的键盘选型：`koine@5e653aa1:progress/projects/kyto-0.1.md:29`（`kyto/0.1/E00/T01`）。
- Apache License 2.0：https://www.apache.org/licenses/LICENSE-2.0（未核对条文细节）。

**I09 终端与运行输出的呈现**

- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md` 的 C09、C10 一节（`:799`–`:978`）与 `:1040`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md` 的 U12、U14 一节（`:1096`、`:1266`–`:1346`）。
- `krino 范围页 :68`、`:137`–`:140`。

**I10 停止控制**

- `krino 范围页 :69`、`:139`–`:140`。
- `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:983`–`:985` 与 C11 一节（B38）。
- `koine@5e653aa1:plans/krepi-target-v0.4.md:45`。
- Jupyter 消息协议：https://jupyter-client.readthedocs.io/en/latest/messaging.html（已核对，kosmo 研究转引）。

**I11 学习活动与考试模式中的限制**

- `krino 范围页 :112`–`:114`、`:128`–`:130`。
- `koine@5e653aa1:docs/product/capabilities.md:61`、`:62`。
- `koine@5e653aa1:docs/research/kosmo-target/h-desktop-environment.md:760`–`:771`；`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:1648`–`:1722`。
- `koine@5e653aa1:plans/krepi-target-scope.md:423`。
- comparator 的说明（定义空位）与 Zulip 上的讨论（已核实）。

**I12 检查证明命令与焦点分派**

- `krino 范围页 :50`–`:51`、`:69`。
- `koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:975`。
- `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:736`。

**I13 证明工作台应用**

- `koine@5e653aa1:plans/krepi-target-v0.8.md:29`、`:55`；`koine@5e653aa1:plans/krepi-target-scope.md:61`；`koine@5e653aa1:plans/krepi-target-v0.9.md:53`。
- `koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:590`；`koine@5e653aa1:plans/kosmo-target-scope.md:258`。
- `koine@5e653aa1:docs/decisions/0052-krepi-long-term-plan.md:439`。

# 2026-10-26 CAS 完整检查加速：证明门的变异构建（A2、A1）

casxi-cas 的完整检查（`cargo xtask check --slow`）近来一次要 5.0–6.5 h，绝大部分时间花在证明门逐个构建变异负例上。本批先分析时间花在哪里，再在 casxi-cas 实现两项不需要负责人决定的加速：每个变异只调用一次 Lake（报告中的 A2），变异的构建从同一次运行中目标自己的构建开始（A1）。审查中另发现并修正了一个原有隐患：Lake 默认读取本机共享的构件缓存，`--no-cache` 挡不住。

改动的是 cas/0.5/V00/T03 建立的 required 门（[计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程)），不对应新的计划任务，cas/0.5/V00/T03 的状态不变。本记录是执行记录；代码、测试与 `docs/formal-verification.md` 的改动在 casxi-cas，按其约定用英文、不含计划编号。

## 范围

| 仓库 | 工作树与分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | `worktrees/casxi-cas/formal-mutant-builds`、`perf/formal-mutant-builds`（自 `main@e4449b6`） | `4073c97`、`d4ee400`、`310138d`、`2901547`、`41f09db`、`64c7e1a`、`f83e1ae`，见 [七个提交](#七个提交) | [PR #59](https://github.com/erthoaers/casxi-cas/pull/59) / `ebb18df` |
| casxi-cas（只读） | `worktrees/casxi-cas/check-speed-study`，游离在 `e4449b6` | 无 | 不适用 |
| 本仓库 | `worktrees/casxi-build/formal-mutant-builds`、`docs/cas-formal-mutant-builds`（自 `main@abbcfb0`） | 本记录、[工作区](../../../../progress/WORKSPACE.md) 一行，以及 [0.5 阶段状态](../../archive/cas-0.5.md) 中的链接、PR #59 的一句与“下一步”第 8 项 | 经本仓库 PR 合并 |

其余说明：

- 方式：分析分四个只读方向测量（Lean 构建、证明门流水线的代码、Rust 测试、各次检查的耗时），再由四名审查者逐项反驳，综合为分析报告。实验在 scratch 目录和只读工作树中进行，不改任何分支。实现由作者代理完成；每组提交由独立审查者审查，作者修复后再由复核者审查，直到接受，见 [审查](#审查)。代理开工前先查 `git status` 与 `git log`。重任务（`cargo test`、Clippy、`lake build`、试提取、`cargo xtask formal run`、`cargo xtask check`）都经项目组 `artifacts/casxi-cas/locks/heavy.sh` 限流，形式化命令使用固定安装 `artifacts/casxi-cas/formal-tools/20261014T120000Z`。
- 材料：分析报告 `artifacts/casxi-cas/scratch/check-speed/final.md`（中文，含按治理分组的加速路径、组合估计、待决问题与验证实验），候选清单与核查结论在同目录 `result.json`，各次耗时的统计在 `timing/`，实验在 `e1/`、`e3/`、`a4/`，目标运行的比对在 `validate/`，完整检查的比对脚本是 `compare_full.py`，各轮作者与审查的原始结果在 `impl-result.json` 与 `a1*/`、`a2*/`。交接是 `artifacts/casxi-cas/handoff/2026-10-26-check-speed/HANDOFF.md`。这些都在本机项目组目录下，不入库。
- 合并：按负责人授权，完整检查通过后由代理自行合并自己的 PR。分支顶端 `f83e1ae` 的完整检查通过（见 [分支顶端的完整检查](#分支顶端的完整检查)）之后，代理于 2026-10-27T01:18:07Z 开 PR #59，01:18:48Z 用 `gh pr merge 59 --merge --match-head-commit f83e1ae…` 以合并提交的方式合并（不压缩、不变基）。合并提交 `ebb18df` 的两个父提交为 `e4449b6` 与 `f83e1ae`，树与 `f83e1ae` 相同；合并前的核对见 [七个提交](#七个提交) 末段。F01–F03 会话在等这次合并再变基并开始自己的完整检查，所以 PR 开出时用的是已填入完整检查结果、尚在审查中的正文（存于 `artifacts/casxi-cas/scratch/check-speed/pr/pr59-body-as-merged.md`）；合并后用 `gh pr edit 59 --body-file` 换成审查定稿的正文（`pr/body.md`），合并提交的信息只有默认的 Merge 行与 PR 标题，不含正文，不受影响。合并后已把合并提交告知该会话。

## 缘由与分析摘要

本节摘自分析报告 `artifacts/casxi-cas/scratch/check-speed/final.md`（在本机项目组目录下）：时间分布与三个根本原因见其第 1 节，加速路径见第 2 节，组合估计见第 3 节，待决问题见第 4 节。

基线是集合值线顶端 `832cbc2` 上的完整检查（见 [集合值的完整检查](2026-10-25-f04-f06-t01.md#集合值的完整检查)），该提交的树与合并后的 `main@e4449b6` 相同。九步共 22,054 s（6.1 h），其中证明门 21,099 s。同期另两次完整检查：重写引擎线 `8b2a203` 为 18,039 s，机器浮点线 `bf36fbe` 为 23,331 s。基线收据已在磁盘清理时归档：检查收据 `projects/calculator/archives/disk-cleanup/20261026T140225Z/evidence/casxi-cas/collection-targets/artifacts/validation/20261026T072452Z/summary.json`，门运行 `.../collection-targets/artifacts/formal/runs/20261026T074048Z/receipt.json`（相对 Repository 根）。

| 时间 | 秒 | 占比 | 依据 |
| --- | --- | --- | --- |
| 证明门：213 个变异，串行，平均 91.4 s | 19,477 | 88.3% | 测得 |
| 其中证明模块的 Lean 构建 | 约 10,850 | 约 49% | 估计 |
| 上一行中，不依赖生成代码、却在每个变异中从零重建的规格、模型与辅助模块 | 约 5,400 | 约 24% | 估计 |
| 其中新建 stage 与生成代码的构建（原来的第一次 Lake 调用） | 约 3,500 | 约 16% | 估计 |
| 其中 Aeneas（85% 在 `univariate-arithmetic`） | 约 3,280 | 约 15% | 估计 |
| 其中复制包与 Charon 编译整个 crate | 约 1,850 | 约 8% | 估计 |
| 证明门：12 个目标的基础轮 | 945 | 4.3% | 测得 |
| 证明门：准备 27 s 与资格回归 530 s | 557 | 2.5% | 测得 |
| 证明门：规格的构建与审计 | 119 | 0.5% | 测得 |
| debug 测试（约 410–450 s 来自 30 个 `#[ignore]` 慢测试） | 631 | 2.9% | 测得与估计 |
| release 测试（编译 199 s） | 269 | 1.2% | 测得 |
| 格式、两次 Clippy、文档测试、基准构建与文档检查 | 56 | 0.3% | 测得 |

“测得”来自收据、检查摘要或日志的修改时间；“估计”把当时另一次正在运行的门的分项比例套到基线上。占比都相对于检查总时间 22,054 s。变异的四个分项（Lean 构建、stage 与生成代码、Aeneas、复制与 Charon）之和为 19,480 s，与测得的 19,477 s 相符；约 5,400 s 那一行包含在约 10,850 s 之内，不另计。

三个根本原因：

1. **变异循环是串行的**（`xtask/src/formal/run.rs`）。拟合下每个变异约耗 26.6 s 加该目标基础构建秒数的 0.96 倍（ $R^2 = 0.83$ ）。
2. **每个变异的 stage 都从空的 Lake 构建目录开始。** 原模块文档写明 “no earlier build output is reused”。而在当时正在运行的一次门中，882 个与生成代码无关的模块，其 olean 在规格、目标与变异三种 stage 之间逐字节相同，依赖哈希也相同。
3. **机器争用很重。** 每多一个并发的重任务，每个变异约多 25.5 s（回归，95% 置信区间 9.7–41.3 s，与构建规模混在一起）。同一份 `univariate-arithmetic` 生成输出，Aeneas 在 14 次运行中耗时 2.8–58.3 s。Aeneas 默认开 Domainslib 线程池，charon-driver 默认开 rustc 并行前端，所以 Aeneas 这一桶主要是争用造成的。

报告第 2 节把加速路径按治理分为三组：无需决定（A1–A11）、需要改文档（B1–B5）、需要负责人决定（C1–C8）。按第 3 节以基线负载所作的估计，报告建议的第一批（A2、A1，加 A3、A5、A6 与 B1）可把完整检查降到约 12,600–13,800 s（3.5–3.8 h），A4 有效时约 9,900–13,800 s；这些都是估计。本分支只做了其中的 A2 与 A1，A3、A5、A6 见 [下一批无需决定的工作](#下一批无需决定的工作)，B1 见 [待决问题](#待决问题)：报告估计 A1 省 7,000–8,000 s，A1 之后 A2 再省 650–700 s。跨运行复用证明结果（C5）与 CFV-03 的“干净的自有证明重建”冲突，删减或抽样变异违背 CFV-03 的“有意义的变异负例”，报告建议都不采纳。

## 过程

### 实验

- **单次构建的判定规则（E1）。** 用与证明工程相同布局的小 Lake 工程做夹具，测得 Lake 4.31 在 `--wfail` 下的行为：生成模块只出 warning 时，Lake 仍继续构建下游的证明模块；生成模块出 error 时，下游不再构建；失败模块的导入者被静默跳过；无关模块照样构建。因此把生成代码与证明模块合进一次调用后，不能再用“构建失败且点名定理出错”判 REJECTED：夹具中有 4 例按这种朴素合并会由 INCONCLUSIVE 变成 REJECTED。由此定出下文的判定规则，并用真实日志验证：16 次已记录运行中的 460 对变异日志（生成构建与证明构建）按新规则合并判定，369 对能取得当时的证明源码，结论与失败定理和原收据逐一相同，另 91 对缺少当时的源码，只核对了错误位置与门不触发，也都一致；242 份资格用例的 ill-typed 日志按两组证明模块单独判定 484 次，与随机抽取的 5 份真实 REJECTED 证明日志按两种次序合并判定 2,420 次，全部判为 INCONCLUSIVE。48 行夹具中 15 行结论与旧流程不同，全部是旧流程的 ACCEPTED 或 REJECTED 变为 INCONCLUSIVE（规格模块失败、导入的文件缺失、Lean 中止或被杀、证明模块失败却没有本文件的 error），没有一行由 INCONCLUSIVE 变为 REJECTED。证据在 `scratch/check-speed/e1/`。
- **Aeneas 的顺序模式（E3）。** 把 `univariate-arithmetic`、`series-summation` 与 `function-registry` 的 LLBC 只读复制到 scratch，默认模式与 `-sequential` 交替运行（共 14 次，每次经 `heavy.sh`）。三个目标的输出在两种模式与每次重复中逐字节相同。顺序模式在两个大目标上快 2.4–3.5 倍（`univariate-arithmetic` 中位 44.41 s 对 12.53 s，用户态 CPU 约少 20 倍；`series-summation` 11.5 s 对 4.8 s），在小目标 `function-registry` 上慢约 0.2 s；默认模式的耗时随负载在 40.6–62.5 s 之间波动，顺序模式在负载 50 时仍为 12.5–15.7 s。证据在 `scratch/check-speed/e3/`。
- **A4 的顺序预检。** 把本分支三次目标运行与另一会话 `verify-field-ops` 的一次完整门运行（`20261026T082839Z`，只读；只有 10 个目标与 102 个资格用例保留了提取输出，236 个变异的没有保留）中可重做的 468 次提取，用顺序模式重做：生成文件 1,823 个全部相同；456 次判为一致（其中个别只是日志行的次序不同），12 次日志不同。12 次是四次运行中各三个资格用例：`const-str-names` 与 `static-str-table` 只是日志文字不同，诊断不变；资格用例 `registry-str-names` 少了两行预期诊断（`[Error] Unreachable` 与 `evaluate` 一行 “Could not translate the body of function …”），因为顺序模式下 Aeneas 更早抛出异常，资格回归会因此失败。所以 A4 没有并入，见 [A4 未并入的原因](#a4-未并入的原因)。证据在 `scratch/check-speed/a4/`。

### 停止锁外的 charon-driver

分析发现一个锁外的 charon-driver（pid 74260）已运行 16 h 以上，CPU 95–97%，RSS 0.8–0.9 GB，其父进程的父进程为 1，工作目录长时间没有写入，基线检查全程都在运行。它是 casxi-system 的 `shared-group-stop-followup` 留下的。报告估计它最多使一次完整检查多约 850 s，但不能证明它已挂住，所以代理没有自行处理。经用户批准后停止了它（当时已运行约 17 h），其父进程 74249 随之退出。

### 实现

先做 A2，再做 A1。作者在每一步之后运行 `cargo fmt --all -- --check`、`cargo clippy --locked -p xtask --all-targets -- -D warnings`、`cargo test --locked -p xtask` 与 `cargo xtask docs check`，都经 `heavy.sh`：`2901547` 上 79 项测试通过，`f83e1ae` 上 80 项通过（新增的种子测试计入，删去的清单测试不计）。A2 的作者另用一个提交前删去的临时测试运行 Rust 读取器，与 E1 的 Python 分类器交叉核对：940 行（20 个 E1 夹具，加 460 对真实日志各按合并与只看证明构建两种形式）结论一致；1,322 份资格用例的 ill-typed 日志，单独以及与一份真实 REJECTED 证明日志按两种次序合并，共 3,966 行，全部判为 INCONCLUSIVE（`scratch/check-speed/a2/`，审查者在 `a2-review/` 复现，见 [审查](#审查)）。补测时，作者对六个防御分支逐个临时改坏代码，确认对应测试失败后再恢复。工作区范围的 Clippy 与测试由分支顶端的完整检查覆盖。提交信息经 `.githooks/commit-msg` 检查，不含计划编号与署名行。

## 七个提交

`perf/formal-mutant-builds` 在 `e4449b6` 之上的提交，只改 `xtask/src/formal/lean.rs`、`run.rs`、`toolchain.rs` 与 `docs/formal-verification.md`（4 个文件，增 708 行、删 54 行）：

| 提交 | 标题 | 内容 |
| --- | --- | --- |
| `4073c97` | perf(formal): build each mutant with one Lake call | A2：每个变异把 `CasxiGen.<M>.Funs` 与目标的证明模块合进一次 `lake build --no-cache --wfail`，模块列表与目标自身的构建相同；新增 `lean::confined_errors` 读日志、`run::verdict` 判定；收据为每个构建过的变异记录构建的命令、耗时与日志（`build`） |
| `d4ee400` | docs(formal): state which messages make a mutant inconclusive | 文档写明哪些消息使变异 INCONCLUSIVE，证明模块中的 warning 不算；收据一句改为“对每个构建过的变异” |
| `310138d` | fix(formal): treat output besides Lean's messages as inconclusive | Lake 记录的 Lean 或其他进程在消息之外的输出（`info: stdout:`、`info: stderr:`、`info: stdout/stderr:`）判为 INCONCLUSIVE；此前 panic 之后点名定理报错、Lean 以 1 退出时会判 REJECTED |
| `2901547` | test(formal): cover more shapes of failed mutant builds | 补测带 `./` 前缀的路径、模型模块的 ℹ 作业行、两类文件中的 `info:` 消息、Lake 自己的 `warning:` 行、汇总列出没有作业行的非证明模块，以及出现在其他作业块中的证明文件错误 |
| `41f09db` | perf(formal): seed mutant builds from the target build | A1：目标以 `--wfail` 构建通过、公理审计运行之后，把目标 stage 的 Lake 构建目录哈希为 `seed-manifest.json`；每个变异的 stage 在构建前用 `cp -cR` 克隆这个目录（`Stage::seed_from`，目标目录已存在时拒绝）；最后一个变异之后重新哈希，内容、大小有变或增删文件即工具失败；收据记录目标的 `seed` 与每个变异的 `seeded_from`；文档改写 |
| `64c7e1a` | fix(formal): turn off Lake's artifact cache for every Lake call | `Tools::environment()` 设 `LAKE_ARTIFACT_CACHE=false`，门运行中的每一次 Lake 调用（目标与变异的构建、公理审计、资格回归的构建）都不读本机共享的构件缓存 |
| `f83e1ae` | refactor(formal): write the seed manifest as an inventory | `seed-manifest.json` 改用 `process::inventory_json` 写出，与 `installation.json` 的文件清单同一格式（按路径记大小、时间与 SHA-256），删去第二种清单格式 |

PR：[PR #59](https://github.com/erthoaers/casxi-cas/pull/59)，合并提交 `ebb18df`（2026-10-27T01:18:48Z）。完整检查结束后 `origin/main` 仍为 `e4449b6`，分支不需要合并 `main`，完整检查也不需要重跑；合并提交的第一父提交就是 `e4449b6`，可见合并时 `main` 仍在那里。F01–F03 会话（`verify/foundation-six`）可能改到 `run.rs`、匹配器或登记表，合并前已告知它本分支改动的四个文件。

## 审查

审查者把提交中的判定函数原样抽进独立的测试工具，用 E1 夹具、真实日志与自造的日志比对新旧流程，并对照固定安装中 Lake 4.31 的源码核对重放与缓存的行为；审查者没有改动工作树。

| 审查 | 对象 | 结论 | 发现与处理 |
| --- | --- | --- | --- |
| A2 的独立审查 | `e4449b6..4073c97` | CHANGES | 代码可靠：940 行（20 个夹具，加 460 对真实日志各按合并与只看证明构建两种形式）与 E1 的分类器一致，3,966 行资格日志全部 INCONCLUSIVE；论证了不存在新规则判 REJECTED 而旧流程判 INCONCLUSIVE 或 ACCEPTED 的输出。1 项次要：文档称“证明模块的 error 以外的任何东西”使变异 INCONCLUSIVE，字面上包括证明模块中的 warning，而代码正确地忽略它们。细节 4 项：Lean 的 `info: stderr:` 输出被跳过；`declaration_at` 的归属不精确（原有代码）；若干防御分支没有测试；收据一句不准确。`d4ee400`、`310138d`、`2901547` 改正，`declaration_at` 留作后续 |
| 复核 | `2901547` | ACCEPT | 约 25 份自造日志中，重放 warning 的 Aeneas 模块、绝对路径、facet 作业行、只在汇总中出现的生成模块、ANSI 颜色、空输出等都判 INCONCLUSIVE，`././` 前缀与非预期加预期定理同时失败等保持旧结论；920 份真实变异日志中只有已知的几类行。另提细节 5 项，未改，见 [已知后续问题](#已知后续问题) |
| A1 的独立审查 | `41f09db` | CHANGES | 种子机制可靠：只在依赖哈希相同且产物存在时重放，绝对路径只出现在不参与哈希的说明中，重建的模块先清旧产物，失败的基础构建不会被用作种子。1 项次要：文档承诺的“运行不使用运行以外的构建产物”没有被强制，Lake 4.31 的 `Package.isArtifactCacheReadable` 默认为真，`--no-cache` 只挡住下载；这是原有隐患，原模块文档已有同样的说法；审查时两个缓存目录都不存在，隐患没有实际发生，见 [CFV-03 的解释](#cfv-03-的解释)。细节 1 项：清单成了第二种格式。`64c7e1a`、`f83e1ae` 改正 |
| 复核 | `f83e1ae` | ACCEPT | 两项都已解决：环境变量经 `envToBool?` 作用于工作区，`lakefile.lean` 没有另设；门运行中所有 Lake 调用都用 `Tools::environment()`。可选的细节 1 项：新的单元测试运行 `/bin/cp -cR`，在 Linux 的 GNU cp 上 `-c` 含义不同，测试可能失败 |

## 判定规则

以下与 `f83e1ae` 的 `xtask/src/formal/lean.rs`（`confined_errors`）、`run.rs`（`verdict`、`run_target`）与 `docs/formal-verification.md` 一致。

每个变异：复制包，替换登记的文本（必须恰好出现一次，否则门失败），重新运行 Charon 与 Aeneas；提取失败判 INCONCLUSIVE。之后新建该变异的 stage，用目标构建的克隆作种子，再以一次 `lake build --no-cache --wfail` 构建 `CasxiGen.<M>.Funs` 与目标的全部证明模块。

- Lake 以 0 结束：ACCEPTED，即变异存活，门失败。
- Lake 以非 0 结束时，以下任一情况判 INCONCLUSIVE，门失败：
  - Lake 的退出状态不是 1；
  - 证明模块以外的模块（生成定义、模型、规格或辅助模块）的作业行标为 ⚠ 或 ✖，即失败或出 warning，`--wfail` 下 warning 也使构建失败；
  - 证明模块源文件以外的任何文件中出现带位置的 `error:` 或 `warning:` 消息（`info:` 消息不计）；
  - `error: Lean exited with code N` 中的 $N$ 不是 1，例如中止的 134 与被杀的 137；
  - Lean 或其他进程在消息之外写出输出（`info: stdout:`、`info: stderr:` 或 `info: stdout/stderr:`），例如 panic；
  - 其他 `error:` 或 `warning:` 行，即 Lake 自己的报错，例如文件缺失或导入错误；结尾的 `error: build failed` 除外；
  - 证明模块标为 ✖，却没有本文件中的 error；
  - 没有失败汇总（`Some required targets logged failures:`），或汇总列出证明模块以外的模块，或汇总列出的证明模块既不是 ⚠，也不是带本文件 error 的 ✖。
- 以上都不成立时，证明模块文件中的每条 error 按行号归到从文件开头到错误所在行（含该行）中最后一个去掉行首缩进后以 `theorem `、`lemma `、`def ` 或 `private theorem ` 开头的行所声明的名字（`declaration_at`；这不一定是错误所在的声明，见 [已知后续问题](#已知后续问题)）。登记的 `fails` 中任一定理在内时判 REJECTED，收据记下全部失败定理；否则判 ACCEPTED，门失败。证明模块中的 warning（例如期望错误旁边一个没用到的 `simp` 参数）不影响判定。
- 种子：目标以 `--wfail` 构建通过、公理审计运行之后、第一个变异之前，目标 stage 的构建目录按路径记下大小、时间与 SHA-256，写成运行目录中的 `targets/<目标>/seed-manifest.json`；最后一个变异之后重新哈希，文件内容（SHA-256）或大小改变、新增或缺失都记为工具失败（两边都有摘要时不比较修改时间，只改修改时间不算），门的状态为 `TOOL_FAILURE`。目标的基础构建失败时直接返回，不会被用作种子；公理审计发现的问题（定理缺失或公理不允许）记为 PROOF 类失败，不阻止播种，变异照常运行。
- 收据：每个目标多 `seed`（构建目录与清单的相对路径、清单的 SHA-256 与文件数）；每个构建过的变异多 `seeded_from` 与 `build`（命令、耗时与日志）。

变异的 INCONCLUSIVE 与 ACCEPTED 都记为 NEGATIVE 类失败，没有工具失败与 STALE 时门的状态为 `PROOF_FAILURE`，与改动之前相同（`run.rs` 的判定次序：没有失败为通过，否则依次为 `TOOL_FAILURE`、`STALE`、`PROOF_FAILURE`）。工具失败在两个方向上都不作为关于代码的证据。新规则只会比旧流程更严：审查与 E1 都没有找到新规则判 REJECTED、旧流程判 INCONCLUSIVE 或 ACCEPTED 的输出。这一结论有一个前提（E1 指出）：没有证明模块位于 `CasxiGen.<M>.Funs` 的导入闭包之内，也没有证明模块以外的 `Casxi` 模块依赖 `CasxiGen.<M>`。E1 用 `scripts/closure.py` 在 `e4449b6` 上核对 12 个目标，前提成立（本分支不改 `verification/`）；门不强制这一点。前提不成立时，可能出现旧流程判 INCONCLUSIVE、新规则判 REJECTED 的情况：例如变异弄坏了位于 `Funs` 导入闭包内的一个证明模块，旧流程的第一次 Lake 调用（只构建 `Funs`）失败；新流程中 `Funs` 作为它的导入者被静默跳过（E1 的夹具 e），汇总只列这个证明模块。A2 审查者认为这种 REJECTED 仍是证明模块自己在点名定理中失败，不违反门的规则。

## CFV-03 的解释

[CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md#通用验收门) 的 CFV-03（证明检查）要求交付“实际重新提取与生成、干净的自有证明重建、全部公开定理及其传递公理依赖的审计、前置条件与语义假设审查、源码稳定性和有意义的变异负例”，拒绝条件是“`sorry`、未批准的公理、隐藏前提或缩小输入域、旧生成物、只证明成功分支、工具失败冒充有效反例或冒充通过”。[可信边界](../../../../docs/architecture/cas-formal-verification.md#外部依赖与可信边界) 中“Lean 内核与 Mathlib”一行把“Lake 与预编译缓存”列为可信项，其检测与缩小途径包括“干净重建与包版本固定”。

种子机制下这一条仍然成立：

- **只在同一次运行内、只用目标自己的干净构建。** 种子是同一次运行中该目标刚刚以 `--wfail` 构建通过的构建目录，位于本次运行目录之内；目标构建失败时不播种。不跨运行复用项目自有 Lean 模块的构建产物，也不复用任何证明结果（预编译的 Aeneas 库与 Mathlib 来自固定安装，见下文；Charon 的 cargo 目标目录各次运行共用，见下一条）。
- **每个变异仍实际重新提取与生成。** 每个变异都在自己的包副本上重新运行 Charon 与 Aeneas，生成定义不复用；变异的 stage 也是新建的，只有 Lake 构建目录来自克隆。Charon 编译 crate 时用的 cargo 目标目录 `artifacts/formal/cargo-target/targets` 在检出目录下、不在运行目录内，各次运行共用，这与改动之前相同（`run.rs` 的 `prepare`）；LLBC 与生成定义仍在每个变异新建的工作目录中重新产生。
- **Lake 只在源码与导入的哈希都相同时重放。** Lake 4.31 只在保存的依赖哈希等于新算出的哈希、且产物存在时重放一个模块；哈希覆盖 Lean 版本、源文件内容、选项、模块名、包与 Lean 参数，以及每个导入的产物哈希；修改时间只在 `--old` 下起作用，绝对路径只在不参与哈希的说明中。所以变异改动的生成定义及所有导入它们的模块都重新构建，未改动的规格、模型与辅助模块重放的是同一次运行中刚构建出的结果。重放只复现目标构建的干净日志，不会在点名定理中凭空产生错误，因此种子不会造成错误的 REJECTED（理论上的例外需要 64 位哈希碰撞）。重放的生成模块 olean（`Types`、`TypesExternal` 与 `FunsExternal`）中，Aeneas 的 `rustTypesArray` 等条目记有目标 stage 中生成文件的绝对路径；该文件与变异 stage 中的逐字节相同，证明不读取这一路径，判定不变，只影响外观。
- **共享构件缓存对每次 Lake 调用关闭。** Lake 4.31 默认会从本机与其他构建共享的构件缓存恢复模块，`--no-cache` 只挡住下载。这一隐患早于本分支，原模块文档 “no earlier build output is reused” 并未被强制。但它当时只是潜在的：审查者指出 Lake 在门的环境中会用的两个缓存目录 `~/.elan/toolchains/leanprover--lean4---v4.31.0/lake/cache` 与 `~/.cache/lake` 在审查时与写本记录时都不存在，它们所在的已有目录（该工具链目录与 `~/.cache`）的修改时间停在 2026-10-11，此后没有增删条目，所以此前的门运行（包括基线 `20261026T074048Z`）没有读到外部缓存。`64c7e1a` 让门运行中的每一次 Lake 调用都带 `LAKE_ARTIFACT_CACHE=false`，把这一点变成强制。现在项目自有的模块只来自本次运行；预编译的只有 Aeneas 库与 Mathlib，来自固定安装，与改动之前相同。
- **种子不变的检查。** 种子目录在全部变异之后重新哈希，内容、大小有变或增删文件即工具失败；收据记录种子清单与每个变异的来源，事后可以核对。

因此本分支既没有使用旧生成物，也没有跨运行复用项目自有 Lean 模块的构建产物或证明结果；它改变的是同一次运行内的构建次序，不改变 CFV-03 的含义。casxi-cas `docs/formal-verification.md` 新增的一段写明了这一点。门的输入（`xtask/src/`）变了，按 [构建与变更纪律](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 须取得绑定当前输入的完整新收据，即 [分支顶端的完整检查](#分支顶端的完整检查)，其门收据为 CURRENT。

## 证据

### 目标运行

在 `f83e1ae` 上分别运行 `heavy.sh cargo xtask formal run --target <目标>`，都为 `TARGET_VERIFIED`，收据中没有失败。收据原在 casxi-cas worktree `formal-mutant-builds` 内的 `artifacts/formal/runs/<运行>/receipt.json`，工作树移除后在归档中，见 [工作树清理](#工作树清理)。逐个变异与基线门收据 `20261026T074048Z` 比对：

| 目标 | 运行 | 变异 | 结论、失败定理与预期失败 | 变异阶段，基线 / 本分支 |
| --- | --- | --- | --- | --- |
| `prime-field` | `20261026T201144Z` | 4 | 4/4 相同，都为 REJECTED | 159 s / 83 s |
| `monomial-orders` | `20261026T203211Z` | 9 | 9/9 相同，都为 REJECTED | 539 s / 224 s |
| `univariate-arithmetic` | `20261026T204625Z` | 40 | 40/40 相同，都为 REJECTED | 6,509 s / 1,557 s |

- 其他比对：三次运行与基线不同的输入只有 `xtask/src/formal/lean.rs`、`run.rs` 与 `toolchain.rs`，三者都等于 `f83e1ae` 的文件；目标的 `generated_sha256`、分类与审计出的公理都与基线相同。`llbc_sha256` 不同，因为 LLBC 中记有一次工作树路径。
- 种子：三个目标的种子分别为 72、68 与 150 个文件，变异的 `seeded_from` 都是该目标的构建目录；运行结束时门的复查没有发现种子变化，`monomial-orders` 与 `univariate-arithmetic` 另在运行后逐字节核对了种子目录与清单。
- 重放：`monomial-orders` 的 9 个变异与 `univariate-arithmetic` 的 40 个变异中，规格、模型与辅助模块都只重放、没有重建；重建的只有生成定义与依赖它们的证明模块。`monomial-orders` 的 `order-variants-swapped` 改动了生成的 `Types.lean`，`Types` 也随之重建。`univariate-arithmetic` 的变异都只改动 `Funs.lean`，重建到第一个失败的证明模块为止：17 个到 `Casxi.Proofs.UnivariateArithmetic`，20 个到其下的 `Dense`，3 个到 `DenseGcd`。
- 耗时：变异阶段指从目标的公理审计结束到下一个目标开始（或运行结束）。基线的数取自 `scratch/check-speed/timing/gate_timing.out`（按日志修改时间），本分支的数取自收据的结束时间与审计日志的修改时间。每个变异的 Lean 构建，`monomial-orders` 平均 16.7 s（基线估计约 51 s），`univariate-arithmetic` 平均 22.3 s（基线估计约 107 s）。两次运行时机器比基线时空闲，目标的基础构建只用了基线的约 0.7 倍时间（基线 43.5 s、本分支 30.0 s，基线 148.2 s、本分支 104.6 s）。变异阶段未折算快 2.4 倍与 4.2 倍，按 0.7 折算约 1.7 倍与 3.0 倍；只看每个变异的 Lean 构建，未折算约 3 倍与 5 倍，按 0.7 折算约 2.1 倍与 3.4 倍。这两次运行期间每分钟采样一次 `heavy.sh` 的槽与平均负载（`scratch/check-speed/validate/load.tsv`），两个目标的变异阶段期间没有其他重任务占槽。
- 比对脚本与输出：`scratch/check-speed/validate/`（`py/compare.py`、`py/mutants.py`、`py/timing.py`、`monomial-mutants.txt`、`univariate-mutants.txt`）。写本记录时用 `scratch/check-speed/record/verify_targets.py` 从收据重新核对了上表的数字。

### 分支顶端的完整检查

在 `f83e1ae` 的干净工作树上，于后台（`nohup`）运行 `heavy.sh cargo xtask check --slow`，2026-10-26T21:42:23Z 取得 `heavy.sh` 的槽 1；总日志 `artifacts/casxi-cas/scratch/check-speed/full-check-f83e1ae.log`，末行为 `exit 0`。两份收据原在 casxi-cas worktree `formal-mutant-builds` 被忽略的 `artifacts/` 下，下表是当时的路径；工作树移除后，它们在归档中的同一相对路径下，见 [工作树清理](#工作树清理)：

| 收据 | 绝对路径 | SHA-256 | 开始 | 结束 |
| --- | --- | --- | --- | --- |
| 检查摘要 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/formal-mutant-builds/artifacts/validation/20261026T214223Z/summary.json` | `d7651b4db39cb7f7660c45d4ef8829b91a52db0cc2fa4c59c34a25f4da3ae749` | 2026-10-26T21:42:23Z | 2026-10-27T00:57:27Z |
| 门运行 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/formal-mutant-builds/artifacts/formal/runs/20261026T215521Z/receipt.json` | `2748c91c8770ecf67ce0370d2fafc3dcbdb3a2690d5f077de7995a2a81b154e9` | 2026-10-26T21:55:21Z | 2026-10-27T00:57:27Z |

- 结果：检查摘要的 `result` 为 `pass`，`slow` 为 true，`formal` 为 `RUN`，`git.head` 为 `f83e1aeab97ce70e0e7a5ad5b83e4a943f5326be`、`dirty` 为 false，rustc 1.99.0（`b940084d7` 2026-09-28）。九步全部以 0 结束：debug 与 release 各 1,421 项测试，比基线的 1,417 项多 4 项，都在 xtask（76 项变为 80 项）；文档测试 11 项。证明门为 `REQUIRED_TARGETS_VERIFIED`，`complete` 为 true，没有失败；资格回归为 `QUALIFIED`；12 个目标的 213 个变异全部被拒绝。之后在同一干净工作树上运行 `cargo xtask formal receipt artifacts/formal/runs/20261026T215521Z/receipt.json`，输出 `receipt: CURRENT`。
- 与基线的比对：`python3 -I artifacts/casxi-cas/scratch/check-speed/compare_full.py <门收据> <检查摘要>` 以 0 结束，输出存为同目录的 `full-check/compare.out`。状态 `REQUIRED_TARGETS_VERIFIED`，完整，没有失败；与基线不同的输入只有 `xtask/src/formal/lean.rs`、`run.rs` 与 `toolchain.rs`；资格用例 100/100 一致（生成文件的哈希、是否符合预期、完整性、诊断与差异），状态 `QUALIFIED`；12 个目标的 `generated_sha256` 与审计出的公理都与基线相同；213 个变异的结论与失败定理 213/213 一致；末行 `NO PROBLEMS`。
- 种子：12 个目标的种子为 52–150 个文件，门的复查没有发现种子变化。各变异那一次 Lake 构建的耗时（收据中的 `build`）合计 5,998.8 s。
- 耗时的来源：九步的秒数取自检查摘要；门内各段与各目标的数字由 `scratch/check-speed/timing/gate_timing.py` 按收据与日志修改时间算出，算法与基线相同（`full-check/new_timing.py`，输出 `full-check/timing.out`）；两次门运行期间的并发由 `full-check/concurrency.py` 统计（输出 `full-check/concurrency.out`），只计磁盘上能找到的 casxi-cas 证明门运行与完整检查的 cargo 部分；它不读 `heavy.sh` 的锁（锁不留日志，槽目录在任务退出时删除），本次完整检查期间也没有采样槽，所以锁下其他不留收据的重任务（`lake build`、`cargo test`、试提取、casxi-system 的检查等）与锁外的负载都不在统计之内。

| 步骤 | 基线 `832cbc2`（s） | `f83e1ae`（s） |
| --- | --- | --- |
| format | 1.2 | 1.2 |
| clippy | 14.7 | 12.0 |
| clippy-all-features | 11.1 | 7.5 |
| test-debug | 630.5 | 484.3 |
| test-doc | 11.1 | 9.9 |
| test-release | 268.6 | 246.7 |
| build-benches | 16.1 | 14.4 |
| docs | 2.1 | 2.0 |
| formal | 21,099.0 | 10,925.9 |
| 合计 | 22,054.4 | 11,704.0 |
| 证明门中 213 个变异的阶段（按日志修改时间） | 19,477 | 9,493 |

门内其他各段，基线对本次：资格回归 530 s 对 475 s，规格的构建与审计 119 s 对 123 s，12 个目标的 Lake 构建 661 s 对 506 s。各目标的变异阶段（定义同上文目标运行；各目标取整，合计按日志修改时间算出）：

| 目标 | 变异 | 种子文件 | 变异阶段，基线 / 本次（s） | 每个变异，基线 / 本次（s） | 目标的 Lake 构建，基线 / 本次（s） | 基线期间重叠的其他运行（平均） |
| --- | --- | --- | --- | --- | --- | --- |
| `prime-field` | 4 | 72 | 159 / 73 | 39.7 / 18.3 | 24.8 / 16.3 | 1.00 |
| `function-registry` | 33 | 52 | 2,301 / 1,408 | 69.7 / 42.7 | 35.1 / 19.9 | 1.05 |
| `context-budget` | 20 | 118 | 1,479 / 544 | 73.9 / 27.2 | 173.3 / 33.7 | 1.99 |
| `univariate-arithmetic` | 40 | 150 | 6,509 / 2,257 | 162.7 / 56.4 | 148.2 / 77.1 | 1.74 |
| `result-states` | 29 | 112 | 1,880 / 756 | 64.8 / 26.1 | 36.9 / 27.8 | 1.00 |
| `monomial-orders` | 9 | 68 | 539 / 216 | 59.9 / 24.0 | 43.5 / 27.1 | 1.00 |
| `series-summation` | 32 | 88 | 4,120 / 1,409 | 128.7 / 44.0 | 33.5 / 28.2 | 1.54 |
| `interval-arithmetic` | 31 | 64 | 1,754 / 2,004 | 56.6 / 64.6 | 23.9 / 57.6 | 1.00 |
| `binary64-eft` | 3 | 82 | 267 / 173 | 89.0 / 57.7 | 84.3 / 122.1 | 1.00 |
| `rewrite-matcher` | 7 | 78 | 279 / 394 | 39.9 / 56.3 | 24.6 / 42.9 | 1.00 |
| `collection-values` | 3 | 72 | 121 / 160 | 40.3 / 53.2 | 17.7 / 31.4 | 1.00 |
| `collection-costs` | 2 | 72 | 69 / 100 | 34.6 / 49.9 | 15.2 / 22.1 | 1.00 |
| 合计 | 213 |  | 19,477 / 9,493 |  | 661 / 506 |  |

总耗时由 22,054.4 s（6.13 h）降到 11,704.0 s（3.25 h），为基线的 53%；证明门由 21,099.0 s 降到 10,925.9 s，其中变异阶段由 19,477 s 降到 9,493 s。报告按基线负载估计 A1 省 7,000–8,000 s、A2 再省 650–700 s。两次检查都在共用的机器上运行，负载不同，总耗时之比混有负载的差别，不能直接与这一估计对照：

- 基线的门运行期间，磁盘上能找到的、与之重叠的证明门运行与完整检查的 cargo 部分平均 1.43 个（`verify-field-ops` 的完整门运行重叠 18,228 s，另有 `call-arguments` 的门运行与 `call-args-rebase-scout` 的五次只跑单个目标（`--target`）的运行等）。
- 本次没有找到与之重叠的此类运行（cargo 各步与门运行期间都为 0）；运行期间，其他重任务与锁外的负载都没有计量。门结束约 80 s 后（00:58:47Z），1、5、15 分钟的平均负载为 7.6、14.7、19.1（10 核），后两个值含门本身最后一段的负载；`vm.swapusage` 显示 swap 已用 13,511.88M（共 14,336.00M）。约 7 s 后，`ps` 列出两个 casxi-system 的 `xtask record` 进程，都已运行 24 分 37 秒，即约自 00:34Z 起；当时锁目录中没有槽，它们不在 `heavy.sh` 的锁下。`ps` 当时的读数为 99.1% 与 98.1% 的 CPU，这是 macOS 的近期衰减平均，不是它们全程的占用。按启动时间，它们只与 `interval-arithmetic` 变异阶段的最后约 200 s 及其后的四个目标重叠。
- 前七个目标的变异阶段缩短到基线的 34–61%。最后五个目标（`interval-arithmetic`、`binary64-eft`、`rewrite-matcher`、`collection-values` 与 `collection-costs`）的 Charon、Aeneas 与目标的 Lake 构建都比基线慢，而这几步不受变异构建方式的影响；其中四个的变异阶段与每个变异的耗时也比基线慢，`binary64-eft` 的变异阶段仍比基线快（基线 267 s，本次 173 s）。`interval-arithmetic` 的基础轮在 00:02–00:04Z 运行（按运行目录的生成与日志的修改时间），那时已经变慢（Charon 6.9 s 对 18.0 s，Aeneas 15.7 s 对 38.3 s，Lake 构建 23.9 s 对 57.6 s），比上述两个进程启动早约 30 分钟，当时的负载来源不明。这与运行后段另有负载相符，但没有测量。
- 因此更干净的比较是上文在同一提交上的目标运行，尤其是 `monomial-orders` 与 `univariate-arithmetic` 两次：按每分钟的槽采样，变异阶段期间没有其他重任务占槽，并按目标基础构建的耗时折算了负载。

检查结束后 `origin/main` 仍为 `e4449b6`；合并提交 `ebb18df` 的树与 `f83e1ae` 相同（`0327e66`），合并不改变源码，这一次检查绑定合并后的源码。

## A4 未并入的原因

A4 是限制工具内部的并行度，其中只测了 Aeneas 的 `-sequential`。它的输出逐字节相同，在两个大目标上快 2.4–3.5 倍，耗时也不再随负载大幅波动。但顺序模式下 Aeneas 对资格用例 `registry-str-names` 更早抛出异常，诊断少了 `verification/qualification/cases.json` 中预期的两行，资格回归会失败。启用它就要改这个用例的预期诊断，这改变了资格回归的预期，属于负责人决定的事项，因此没有并入本分支。

## 待决问题

报告第 4 节列出全部 11 项建议；本批之后需要负责人决定的是：

1. **A4：Aeneas 的顺序模式。** 是否把 `registry-str-names` 的预期诊断改为顺序模式的输出并启用 `-sequential`（在 `xtask/src/formal/extract.rs` 的提取命令中传入）。启用后 Aeneas 这一桶估计还能省数百到上千秒。charon 的 `-Zthreads` 与 `LEAN_NUM_THREADS` 未测。
2. **heavy.sh 的锁策略。** 报告建议先修锁本身：回收过期槽是“先查后删”（脚本第 10–12 行），两个等待者可能拿到同一个槽；`HEAVY_SLOTS` 由每个调用者自己设，各调用者看到的槽数可能不一致；没有排队次序，需要多个槽的任务可能一直等不到。之后再定：并行的阶段按阶段多占槽；只跑单个目标（`--target`）的运行与试提取用 `nice` 或 `taskpolicy -b` 降低优先级；casxi-system 的重任务以及直接运行的 cargo 与 lake 也纳入锁，并加按 swap 判断的内存准入。报告不建议全程独占：按同一线性模型，整机吞吐会降低 31–41%。并行工作进程（worker，A8）的个数与占用的槽数随此一并决定（报告建议 2 个工作进程、占 2 个槽）。
3. **完整检查的启动时机与合并列车。** 2026-10-18 以来归档的 `check --slow` 中，有 31,772 s（17%）花在最终没有合并的 head 上。报告建议只在已评审、下一个要合并的 head 上启动完整检查，迭代时用 `--target` 或 `--skip-formal`，证明契约不变。合并列车省的是机器时间，不缩短单次检查；列车必须作为一个 PR 合并，否则 main 上会出现没有收据的合并提交，其中一个失败会把所有 PR 再挡 5–6 h。报告建议在两个以上 PR 同时就绪时试行。
4. **B1：慢测试只在 release 中运行。** 把 `--include-ignored` 只加在 release 测试上（casxi-cas `xtask/src/check.rs`），按基线负载估计省 410–450 s，按机器浮点线那次的负载约省 1,000 s。代价是 33 处 `debug_assert` 不再在大规模扫描中检查；8,191 层深的集合值栈测试建议留在 debug（约 25 s）。[测试约定](../../../docs/governance/cas-documentation-and-testing.md#确定性与资源) 要求慢测试由 `cargo xtask check --slow` 显式运行，这一点仍然满足。要改的文档：casxi-cas 的 `docs/conventions/testing.md` 与 `CONTRIBUTING.md`，以及本仓库记录中“debug 与 release 各 N 项”的写法（debug 会少 30 项）。备选是测试 profile 用 `opt-level = 1`，保留 `debug_assert` 与溢出检查，未测。B2、B3（证明门与 cargo 步骤并发、debug 与 release 两条测试线并发）与 [测试入口](../../../docs/governance/cas-documentation-and-testing.md#唯一的测试框架与入口) 中“依次运行”的写法不同，同样要先改文档。

## 下一批无需决定的工作

- **A3：被杀或超时的工具进程判为工具失败。** `xtask/src/formal/process.rs` 用 `code().unwrap_or(-1)`，被信号杀掉的证明构建在旧流程中会被当成 ACCEPTED；`run_logged` 没有超时；用 `?` 传播的错误会直接终止整个门且不写收据。本分支在 `run_target` 中新增的几处也属于这一类：提前读取证明源码、遍历并哈希种子目录、写出 `seed-manifest.json` 并计算其 SHA-256、`seed_from` 的克隆，以及最后一个变异之后的重新哈希；例如磁盘满时克隆失败，整个门中止且不写收据，而不是记为工具失败。本分支的判定规则已把变异构建中非 1 的 Lake 状态判为 INCONCLUSIVE，A3 处理其余的调用处（包括上述新增的几处）、超时与错误传播；它是并行化的前提，本身不提速。
- **A5：资格回归的提取并行**，9 个 ill-typed 构建合成一次 Lake 调用，估计省 150–270 s。
- **A6：Charon 提取时设 `CARGO_INCREMENTAL=0`**，时间估计 0–200 s，每次门约少写 30–50 GB；资格回归与目标共用提取，要比对 `generated_sha256`。
- **A7、A8：目标内两段流水或有界的工作进程池。** 按改动前的流水线估计，分别最多省约 5,600 s 与 4,500–9,500 s，A1、A2 之后收益会变小；都要先采样 `Spec.Polynomials`、`Binary64` 与资格回归构建的内存峰值；A8 须先做 A3，其个数与占槽随上文第 2 项决定。

## 已知后续问题

- **`declaration_at` 的归属不精确**（`xtask/src/formal/run.rs`，原有代码，本分支沿用）。它把一条 error 算到从文件开头到错误所在行（含该行）中最后一个去掉行首缩进后以 `theorem `、`lemma `、`def ` 或 `private theorem ` 开头的行所声明的名字。Lean 把声明一级的错误（例如 `:= rfl` 的 “Not a definitional equality”）放在命令的开头。声明带文档注释或属性时，开头是文档注释或属性的第一行，这类错误因此被算到它之前最后一个能识别的声明（通常是前一个定理）头上；没有文档注释或属性时，开头就是关键字行，归属正确。它不认识的声明（`noncomputable def`、`abbrev`、`instance`、单行的 `@[simp] theorem`）与 `omit ... in` 前缀中的错误，同样会被算到之前最后一个能识别的声明头上。被算到的定理若是该变异登记的预期失败，变异可能被误判为已拒绝。
  - 现有树中，被算到某个登记为预期失败的定理、且在变异构建中可能出错的行段共 209 处，被算到 207 个不同的预期定理：206 处是能识别的声明的文档注释起点；2 处是不认识的定义 `chargeEach`（`CollectionValues` 153–160）与 `pointValue`（`FunctionRegistry/Items` 272–285），都含其文档注释；1 处是 `ResultStatesTimes` 309–310，即 `omit [LinearOrder τ] in` 与 `loop_end` 文档注释的起点，后者可能带 `loop_end` 声明一级的错误。不计入的是在变异构建中不可能出错的静态行：被算错的 5 个文件末尾的 `end`、24 个模块文档的起点，以及 `CollectionValues:450` 的 `variable {A : Type}`；它们不提及任何生成代码，在目标构建中原样通过。
  - 交接写的 3 处与 PR #59 合并时的正文写的四处（合并时的正文存于 `artifacts/casxi-cas/scratch/check-speed/pr/pr59-body-as-merged.md`）都不完整：`CollectionValues:155` 与 `FunctionRegistry/Items:275` 包含在上述两段定义内，`ResultStatesTimes:309` 包含在 309–310 内，`CollectionValues:450` 是静态的，不计入。
  - 完整检查中遇到两次。`SeriesSummation.lean:62:0` 是 `halt_from` 的文档注释起点（声明在第 65 行），错误被算到 `residual_same`（变异 `halt-from-caps`）；`CollectionCosts.lean:171:0` 是 `container_eq` 的文档注释起点，错误被算到 `add_cost_eq`（变异 `cost-structure-without-overhead`）。两次都只是收据的 `failed_theorems` 多了一个错误的名字，两个名字都不是该变异的预期失败；用真实声明重算全部 213 个变异，结论没有一个改变。基线收据 `20261026T074048Z` 中有同样的两个多余名字。
  - 核对方法：用 Python 移植 `declaration_at`，它从门运行 `20261026T215521Z` 各变异的 `lean-build.log` 逐一复现了收据的 `failed_theorems`；另写一个 Lean 词法分析器，把 12 个目标的 21 个证明模块分成命令，取每个命令中能带消息、却被算到别的名字的行。脚本与完整清单（含被算到的定理与预期它失败的变异）在 `artifacts/casxi-cas/scratch/check-speed/decl-verify/adjudicate/`（`final.json`、`final_short.json` 与 `spans.json`）。
  - 213 个变异登记的 300 处预期失败（213 个不同的定理）都以它能识别的形式声明，都是第 0 列的 `theorem`。目标的基础轮也用它，改动它会改变错误的归属，要单独修、单独审查，并跑一次完整的门。
  - 209 处的起始行见下表（文件相对 `verification/Casxi/Proofs/`，略去 `.lean`；行号是文档注释或命令的第一行，三段写出范围）。

| 文件 | 处数 | 起始行 |
| --- | --- | --- |
| `Binary64Eft` | 1 | 173 |
| `CollectionCosts` | 3 | 176、575、606 |
| `CollectionValues` | 14 | 101、109、118、128、153–160、162、208、272、289、350、426、1186、1223、1453 |
| `Context` | 8 | 199、560、591、615、660、670、695、711 |
| `ContextCharge` | 2 | 168、571 |
| `ContextCommands` | 2 | 191、360 |
| `ContextFrames` | 4 | 399、557、683、831 |
| `FunctionRegistry` | 11 | 129、135、143、170、263、289、354、461、520、529、537 |
| `FunctionRegistry/Items` | 9 | 141、177、272–285、287、336、494、757、774、1011 |
| `IntervalArithmetic` | 27 | 239、277、325、344、405、562、585、665、717、758、813、883、892、910、927、983、1013、1135、1256、1292、1305、1390、1408、1423、1492、1524、1565 |
| `MonomialOrders` | 9 | 132、215、302、474、483、493、646、742、780 |
| `PrimeField` | 5 | 48、87、107、136、257 |
| `ResultStates` | 22 | 199、208、218、225、235、249、261、269、286、300、334、365、373、383、391、440、452、470、568、637、679、703 |
| `ResultStatesTimes` | 5 | 130、288、309–310、321、590 |
| `RewriteMatcher` | 10 | 179、185、320、404、448、468、487、810、878、979 |
| `SeriesSummation` | 34 | 68、356、368、381、408、419、439、451、510、519、561、576、593、610、632、668、1158、1168、1207、1265、1280、1517、1541、1638、1652、1675、1712、1774、1797、1831、1852、1879、1898、1956 |
| `UnivariateArithmetic` | 20 | 146、196、226、243、262、269、278、294、640、765、917、965、1040、1073、1094、1114、1175、1289、1388、1405 |
| `UnivariateArithmetic/Dense` | 18 | 271、288、303、452、505、588、623、641、774、804、883、916、938、1236、1386、1408、1456、1483 |
| `UnivariateArithmetic/DenseGcd` | 5 | 66、80、96、111、143 |
| 合计 | 209 |  |

其余后续问题：

- **I/O 错误使整个门中止、不写收据。** `run_target` 中用 `?` 传播的错误会直接终止整个门，而不是记为工具失败。本分支新增的几处也属于这一类：提前读取证明源码、遍历并哈希种子目录、写出 `seed-manifest.json` 并计算其 SHA-256、`seed_from` 的克隆，以及最后一个变异之后的重新哈希；例如磁盘满时克隆失败，门中止且不写收据。这些留给 A3 一并处理，见 [下一批无需决定的工作](#下一批无需决定的工作)。
- **安装器的构件缓存。** `toolchain::setup` 用 `base_environment()` 构建 Aeneas 库，没有设 `LAKE_ARTIFACT_CACHE`。这对已封装的安装没有影响，Mathlib 的构建缓存在那里已是登记的可信输入；以后新建安装时是否也关闭，待决定。
- **复核留下的可选项**，都未改：证明文件的 error 出现在其他模块的作业块中时仍被计入（Lake 4.31 只会在本模块的块中写出真实错误，块外的只能是消息文字）；文档中“a message in generated code or a model”比规则宽，规则忽略 `info:` 消息；`Verdict::Inconclusive` 的文档注释仍写 “errors”，用户文档已改为 “messages”；没有一个判定测试同时有非预期与预期定理失败；种子测试的 `/bin/cp -cR` 在 Linux 上可能失败。

## 工作树清理

用户 2026-10-27 确认后，casxi-cas 的两个工作树已于 05:06Z 移除：

- `formal-mutant-builds`：`perf/formal-mutant-builds`，HEAD `f83e1ae`，已包含在 `origin/main`（`ebb18df`）。本地分支已删除，远端分支保留。
- `check-speed-study`：游离在 `e4449b6`，没有分支和产物。

移除前逐个核对了以下几点：

- HEAD 已包含在 `origin/main`；
- 工作区干净；
- 没有进程打开其中的文件；
- 未占用重任务锁；
- 近 90 分钟内没有写入；
- 没有其他 checkout 的符号链接指向它们。

本记录引用的收据原在 `formal-mutant-builds` 被忽略的 `artifacts/` 下，移除前已按原相对路径复制到 `projects/calculator/archives/disk-cleanup/20261027T050407Z/evidence/casxi-cas/formal-mutant-builds/artifacts/`（相对 Repository 根）。归档内容：

- 三次目标运行 `20261026T201144Z`、`20261026T203211Z` 与 `20261026T204625Z`，以及门运行 `20261026T215521Z` 的收据、种子清单与日志；
- 检查摘要 `validation/20261026T214223Z/`；
- 生成的 Lean 代码。

与上一次清理不同，这次还保留了每个变异目录中的日志与生成代码，包括 [已知后续问题](#已知后续问题) 引用的变异 `lean-build.log`；只去掉变异的 `stage`、`package` 与 Charon 的 `.llbc`。

归档共 6,707 个文件，约 151 MiB，附 `manifest.json`，记录各文件的 SHA-256，复制后已逐个复核。上文两份完整检查收据的 SHA-256 与归档中的副本相同。构建与证明缓存没有保留，需要时重新生成；移除前 `du -sh` 读得 Charon 的 `cargo-target` 约 99 GiB、`target/` 约 3.3 GiB（见归档的 `sizes.txt`），工作树移除本身释放约 108.6 GiB。Repository 盘的可用空间由约 482 GiB 增至约 591 GiB。

本仓库的 `formal-mutant-builds` 工作树在本记录合并后移除。项目组的 `artifacts/casxi-cas/scratch/check-speed/` 按用户选择原地保留。恢复步骤见归档目录的 `README.md`，实际结果以同目录的 `cleanup-result.json` 为准（本仓库工作树移除后标为完成）。`scratch/check-speed/` 中的部分核对脚本写死了原工作树路径，重跑前要先恢复工作树与证据；按目录生成时间算出的时刻不能从归档复算，见该 `README.md`。

## 状态

- 不对应新的计划任务；cas/0.5/V00/T03 保持 COMPLETE / QUALIFIED，当前状态以 [0.5 阶段状态](../../archive/cas-0.5.md) 为准。
- casxi-cas：`perf/formal-mutant-builds` 经 [PR #59](https://github.com/erthoaers/casxi-cas/pull/59) 合并（`ebb18df`）；分支顶端 `f83e1ae` 的完整检查九步通过，门为 `REQUIRED_TARGETS_VERIFIED`，收据为 CURRENT。
- 本记录经本仓库的 PR 合并。未同步 Linear。

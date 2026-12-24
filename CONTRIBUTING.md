# 开发与 Git 约定

## 仓库职责

每个子项目独立提交、构建和验证。本仓库的文档入口见 [README](README.md)，进度与编号规则见 [跟踪约定](docs/governance/tracking.md)。

## 目录与语言

koine 仓库（原 casxi-build，[ADR-0054](docs/decisions/0054-koine-project.md)）分两部分：仓库根照本页与 [AGENTS](AGENTS.md) 的中文协调规则；`atlas/`（atlas 的代码、测试与部署）与 `.github/workflows/atlas-image.yml` 照下文 [实现仓库文档与初始化要求](#实现仓库文档与初始化要求) 的英文规则，具体写在 [`atlas/README.md`](atlas/README.md) 的“Rules for this directory”一节。`atlas/` 不是独立仓库，不另设 AGENTS 与 CONTRIBUTING；仓库根的文档检查（`atlas/` 的抽取器）不把 `atlas/` 下的文件当作文档，它们由 `atlas/` 自己的测试检查：CI 中类型检查、单元测试与 `atlas/deploy` 的测试在工作流 `check` 中运行；镜像工作流沿用 `check` 的结果、不重跑类型检查与单元测试（OD-D576），PR 上只构建站点与镜像，main 上另在镜像的 Python 上跑 `atlas/deploy` 的测试，并跑冒烟测试再发布。

## 文档信息归属

| 信息 | 唯一维护位置 | 其他文件怎么引用 |
| --- | --- | --- |
| 最终需求与范围 | `docs/product/capabilities.md` | 使用 CAP 编号与链接，不复制完整能力目录 |
| 技术语义、约束与验收方法 | `docs/architecture/` 对应专题（只写跨项目契约与索引，实现仓库的架构与形式化文档见下一行）；CAS 组件语义以 kalyx 各组件的 `contract.md` 为准，冻结的 casxi-cas `docs/domains/` 只作输入 | 接口页做索引，计划引用契约，不重复技术正文 |
| 实现仓库的架构与形式化文档 | 各实现仓库的 `docs/architecture.md`、`docs/formal-verification.md` 与组件、功能文档（如 kosmo 的 `docs/features/`；kyto 没有 `docs/architecture.md`，为 `docs/scope.md` 与 `docs/bench/`）：本仓库组件的目标架构、设计规则与验证的组织；内核的目标架构与形式化组织以 krepi 的这两页为准（[ADR-0058](docs/decisions/0058-koine-architecture-split.md)） | koine 的 `docs/architecture/` 只写跨项目契约（接口、公式转换、协同设计、应用与标准库平台、硬件平台与总图）与索引，以 `仓库@提交:路径#节` 引用实现仓库的节，不复制其技术正文，处置与索引的写法见 [文档类别与生命周期](docs/governance/documents.md#架构页与-legacy-文档的处置)；实现仓库的文档不提及也不链接 koine |
| 为什么采纳/替代一个方向 | `docs/decisions/` | ADR 保留日期和替代关系，当前执行结果另读项目页 |
| System 功能提案与需求追踪 | `docs/proposals/`（另含 kosmo 显示栈提案 [`docs/proposals/kosmo-display-stack.md`](docs/proposals/kosmo-display-stack.md)）；执行登记在对应实现仓库，krepi 组件的需求与契约在 krepi `docs/domains/` | 使用稳定提案/需求 ID，引用 krepi 阶段任务编号（2026-11-03 之前的提案为归档的 M/V 编号）与真实入口/义务，不复制项目状态 |
| CAS 提案记录（冻结前，只用于历史） | `docs/proposals/cas-*.md`；需求、规格、证明路径与契约在冻结的 casxi-cas `docs/domains/` | 只记提案 ID、版本、差异、审查结论与任务映射，不复制需求与规格正文；kalyx 不新写 CAS 提案记录 |
| 仓库/版本/跟踪规则 | `docs/governance/` | AGENTS 只给约束摘要与入口 |
| 文件的类别、生命周期、冻结清单与归档规则 | [`docs/governance/documents.md`](docs/governance/documents.md) | 检查与抽取器读它的类别表与冻结清单；其他页引用类别键与生命周期状态，不另写路径规则 |
| 冻结材料（只适用于冻结的 System、CAS 与 kyma） | 归档目录 `archive/`；迁移之前在原处，由 [冻结清单](docs/governance/documents.md#冻结清单) 列出 | 正文不再修改；迁移时只按 [迁移的例外](docs/governance/documents.md#迁移的例外) 改路径 |
| 做什么、依赖什么、何时算完成 | `plans/` | 不填写当前 PASS 数量或不断追加检查点 |
| 现在完成到哪里 | `progress/projects/` 的项目或主线页 | 每个阶段一页，如 `krepi-0.1.md`、`kalyx-0.1.md`；总览仅聚合项目/R 阶段，WORKSPACE 只定位本地 checkout |
| 一次操作/验证的事实 | `progress/history/` | 项目页链接准确条目；原始测试工程与产物留在所属仓库 |
| 外部 ID 与最近同步 | `progress/linear.md` | 旧同步回读归历史，未同步的本地安排明确标注 |

先找到已有的权威专题再补充；同一事实不再追加到多个文件。移动内容后更新所有内部引用；新增文件必须从入口链可达（检查见 [入口可达](docs/governance/documents.md#入口可达)），未来任务不预建空记录。过长的历史按技术主题拆分，原日期/编号/提交/制品身份及限制保持。历史记录与 ADR 的正文不改写；与之并列的例外是迁移冻结材料时，指向被移动文件的链接与反引号路径、不带提交而指向被移动文件的 `路径:行` 引文，以及被移动文件中指向不移动文件的链接只改路径部分，其余文字不动，钉住提交的引用不改（[迁移的例外](docs/governance/documents.md#迁移的例外)，[ADR-0055](docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 12）；拆分 krepi 0.1 两页的那一批另有一项（同一节第 4 项，[ADR-0066](docs/decisions/0066-koine-page-split-review.md) 决策 6）。

## 数学式

本仓库和各实现仓库的 Markdown 文档用 LaTeX 书写数学式，由 GitHub 与编辑器渲染，不用普通文本或代码格式写公式。实现仓库在自己的英文约定中写明同一规则，冻结的 casxi-cas 见其 `docs/conventions/documentation.md`，记号表以该文件为准。Rust 文档注释仍用普通文本，因为 rustdoc 不渲染 LaTeX。

- **公式与代码的分界**：公式、恒等式、不等式与误差界、条件、集合与区间、复杂度，以及正文提到的变量、常数和数学对象用 LaTeX。用户输入的语法、命令行与交互环境的输入输出、程序输出、Rust 项、标识符、文件路径和选项值仍用代码格式。说明解析器接受什么时引用输入代码，说明数学值时用 LaTeX，例如 `solve(x^2 = 2, x)` 返回 $\pm\sqrt{2}$。会话记录等原样输入输出继续放在代码块中。
- **行内公式**：写作 `$...$`，在同一行内写完。开头的 `$` 前是空格、半角 `(` 或行首；`$` 内侧不留空格；结尾的 `$` 后不紧跟字母、数字或 `_`；公式以 `)` 结尾时，后面也不紧跟 `)`。
- **中文排版**：行内公式与中文之间加空格。公式紧跟中文标点（如 `，`、`：`、`（`）时，在标点后加一个空格，否则 GitHub 不识别开头的 `$`；结尾的 `$` 后可以直接接中文标点。
- **独立公式**：用信息串为 `math` 的代码围栏书写较长、多行或对齐的公式和矩阵，`\begin{pmatrix}` 等环境只出现在这里，不使用 `$$`。`math` 围栏不放在列表项内，否则 GitHub 可能把它显示为代码；先结束列表。
- **行内内容**：GitHub 先在 `$...$` 内执行 Markdown 转义与强调，所以行内公式不含反斜杠加 ASCII 标点（如 `\{`、`\,`、`\\`），不含 `* | < > & ~`，只用 ASCII 字符。依次改写为 `\lbrace`、`\rbrace`、`\thinspace`、`\ast`、`\lt`、`\gt`、`\le`、`\ge`、`\sim`、`\lvert x \rvert`、`\lVert v \rVert`、`\mid`；希腊字母和符号用 `\pi`、`\Gamma` 等命令，中文说明写在公式外。`math` 围栏内只要求 ASCII。
- **下标与强调**：GitHub 还会跨公式配对同一段落中的下划线。跟在 `}`、`)` 或 `]` 后的 `_`（如 `\mathbb{F}_p`、`(x)_k`）会开始强调，后面位于 `{` 或 `\` 前的 `_`（如 `a_{ij}`）会结束强调。同一段落两者都有时，前者去掉括号写作 `\mathbb F_p`、`\hat x_i`，或把下标提前写作 `y_i^{\mathrm{new}}`。
- **位置**：标题和链接文字不含公式，以免锚点和链接改变。正文中的字面美元符号放在代码格式中。
- **GitHub 渲染器**：GitHub 拒绝部分宏，包括 `\operatorname`、`\phantom`、`\unicode` 与 `\DeclareMathOperator`，也不加载 `newcommand`、`html`、`bbox`、`require` 扩展；非标准函数名写作 `\mathop{\mathrm{lc}}(f)`，后接上下标或撇号时加 `\nolimits`。每份文档的公式按每个公式 1、每个 `{` 1 计数，累计超过 2000 后其余公式不再渲染，单个公式超过 1000 个 `{` 也不渲染；超出时拆分文档。

`atlas/` 的抽取器检查分隔符、字符、下标、位置与渲染器规则（error 级的 `math-*` 诊断，逻辑在 `atlas/extractor/sources/math.ts`）；它不能识别仍以普通文本或代码格式书写的公式，这由审阅发现。`progress/history/`、`archive/progress/archive/` 与 `archive/plans/archive/` 中已有的记录不为改写记号而修改，新写的记录遵循本节。

## 证明驱动的功能开发

内核新增功能和语义变化先写出需求与契约，再建立独立规格、实际 Rust 精化及调用组合：krepi 中写在组件的 `requirements.md` 与 `contract.md`。冻结前的旧树曾按当时的开发规范填写 [功能提案](templates/feature-proposal.md)，由代码、规格、证明、回归与固定输入收据共同构成正式功能准入；旧树已不接受改动，这些记录只用于阅读历史。krepi 不设正式功能准入标记：有证明任务的组件依次交付契约、规格、实现与精化，F 任务按任务行判据关闭，规格、证明与门由 V 任务交付，声明只列出已 VERIFIED 的部分（[ADR-0018](docs/decisions/0018-krepi-0.1-plan-change.md)），见 [任务边界规则](docs/governance/task-scoping.md) 与 [krepi 形式化验证的组织](plans/krepi.md#形式化验证的组织)。Lean 4 + Charon/Aeneas 为实现证明主线，历史双后端比较不再成为持续维护要求。

build 维护规范、提案及 krepi 阶段计划（归档的 M/V 计划已冻结）；krepi 维护可机器检查的需求/义务/依赖登记和所有证明实现。修改前审查影响闭包，未证明的新行为不能靠已有 required 全绿准入；规范弱化、输入缩域与 TCB 增量明确审查。真实实现违反既定需求时由 F 侧任务修复并保留反例回归（TS-08、TS-13；krepi 的缺陷与重设计通道见 ADR-0018）；工具失败不通过修改业务意图规避。严格门是否已经在本地/干净环境/真实 CI 部署分别记录，不以本规范代替执行证据。

## 实现仓库文档与初始化要求

以下规则适用于全部实现仓库：`krepi`、`kosmo`、`kalyx`、`kamp`、`krino`、`kyklo`、`kyto`、冻结的 `casxi-cas` 与 `casxi-system`、已归档的 `kyma`、koine 的工具 `atlas`（[ADR-0042](docs/decisions/0042-document-metadata.md) 决策 17；立项后为 koine 仓库的 `atlas/` 目录，按目录照本节规则写，见 [ADR-0054](docs/decisions/0054-koine-project.md) 决策 3），以及今后建立的 Python 等组件（产品名与仓库见 [仓库地图](docs/governance/repositories.md#产品名)）。`koine` 是协调仓库，继续使用现有中文规划、决策、里程碑和进度记录，不套用实现仓库的文档清理规则。

- **语言**：实现仓库的全部文档和注释采用英文，包括 README、`docs/`、`AGENTS.md`、`CONTRIBUTING.md`、代码注释、脚本注释和 docstring。提交信息沿用英文 Conventional Commits。产品本地化文本与测试输入是功能数据，不受文档语言规则限制。
- **内容**：文档描述当前技术设计、架构、接口、数据模型、安全约束、支持范围、已知限制、构建使用方式和可复现测试方法。明确区分已实现能力与计划要求，保留理解实现所需的技术理由和取舍。
- **过程记录**：实现仓库的文档和注释不写 agent 执行过程、Milestone/工作包编号、“某人决定”、历史证据台账或“由某方案改为某方案”等经过。文档按技术主题命名，不按工作阶段命名。项目进度、决策经过和跨仓库结果引用由 `koine` 与相应 Linear 项目维护。
- **测试归属**：实现、测试代码、夹具和验证方法仍属于对应组件；原始测试输出按该仓库的生成物规则保存。移除过程叙述不等于移除测试、安全说明或实际限制，也不把测试工程搬到协调仓库。
- **规则落地**：新仓库必须有自己的英文 `AGENTS.md` 与 `CONTRIBUTING.md`，写明这些要求并补充组件特有的约束。不要直接复制 `koine` 的中文协调约定作为实现仓库的约定。
- **Git 初始化**：新仓库以 `main` 初始化，启用本地提交钩子，检查文档、注释、相对链接和适用测试后创建首个规范提交。初始化只在建仓时执行；正常修改保留历史，不把重新初始化 Git 作为常规清理步骤。

新实现仓库可采用以下英文规则，并补充自身的构建和测试命令：

```markdown
- Write all documentation and code comments in English.
- Describe the current technical design, interfaces, invariants, supported behavior,
  limitations, and reproducible build and test procedures. Distinguish implemented
  features from requirements. Keep project-tracking labels and chronological work
  narratives out of technical documentation and comments; keep operational
  records in the project's coordination repository. Preserve technical rationale
  and safety constraints.
- Keep implementation tests and fixtures in this repository. Store generated
  outputs according to the repository's artifact policy.
- Use English Conventional Commit subjects of at most 72 characters and enable
  the local .githooks/commit-msg hook. Preserve Git history during normal work.
```

## 提交信息

沿用现有 self-website、cryptolab-golang 项目的 Conventional Commits 规则：

```text
<type>[(scope)][!]: <description>
```

- 类型：`feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`、`revert`。
- 标题最多 72 个字符，scope 可选，使用小写字母、数字、点、下划线、斜杠或连字符。
- 有正文时标题之后空一行再写正文：Git 把第一段（到第一个空行为止）整个读作标题，钩子拒绝标题的下一行不是空行的提交信息（注释行与 `git commit -v` 剪刀线以下的内容不算）。
- 标题描述实际改动；沿用现有项目的简洁英文标题，正文按需要解释原因与验证。
- 破坏兼容性的变更用 `!` 标记并在正文说明；Git 生成的 Merge、Revert、fixup、squash 消息按既有钩子规则放行。

示例：

```text
docs(plan): establish casxi multi-repository baseline
feat(uart): add polling serial input
test(cas): cover rational normalization boundaries
fix(ui): preserve the cursor in incomplete fractions
build(deps): pin the validated CAS revision
```

## 本地启用

在当前仓库根目录执行：

```sh
git config --local core.hooksPath .githooks
git config --local --get core.hooksPath
```

[`.githooks/commit-msg`](.githooks/commit-msg) 必须为可执行文件。钩子文件会随 Git 版本化，`core.hooksPath` 是每个 checkout 的本地配置；克隆或创建子模块后仍需在相应仓库检查。父仓钩子不代替子仓钩子。

新 casxi 仓库首次提交前，复制该钩子、将示例改成相应项目用语并启用本地配置。不要通过全局 hooksPath 或跳过钩子来替代仓库规则。

## 分支与提交粒度

- 新仓库以 `main` 为默认分支；初始化只在新仓建立时执行。
- 后续按交付目标使用 `docs/`、`work/`、`fix/`、`refactor/` 等主题分支；一个里程碑可以包含多次提交。
- 跨仓库改动各自提交；先提交和验证被依赖仓库，再更新直接父仓的 submodule 指针。
- 建立远程协作后，krepi 任务的一个 PR 对应一个 Task ID 的一批，批次记录在 YAML 头之后的第一行写明本批勾选的判据，同时写进 YAML 头（[TS-09](docs/governance/task-scoping.md#开工与执行)），并在进度记录交叉引用；提交、推送、合并、镜像生成和真机验收分别记录。
- krepi、kalyx、kosmo、kyto、kamp、krino、kyklo 与 koine 的任务做完一批，先提交并推送，由 PR 上的 CI 验证（[检查以 CI 为准](docs/governance/tracking.md#一次工作的记录流程)），再推进下一批。
- 不改写其他任务的工作，不默认创建远程仓库或推送。远程操作按实际任务授权范围执行。不由规划自动触发采购、远程创建、发布或写卡。

## 提交前检查

第 1 项的命令由 PR 上的 CI 跑，列在这里供复现用，平时不在本机跑（[记录流程](docs/governance/tracking.md#一次工作的记录流程) 的“检查以 CI 为准”一条，OD-D648）。在本机跑的是第 2、3 项与几秒钟内结束的单个测试；CI 没有的几套也在本机跑，经 heavy.sh：改 [`tools/heavy/`](tools/heavy/README.md#tests) 或 [`tools/archive-offload/`](tools/archive-offload/README.md#tests) 时各自的测试；改 `atlas/native/` 时在 Mac 上编一次原生模块、跑 `tests/ledger/agent-socket.test.ts` 与 `tests/ledger/cwd-helper.test.ts`（CI 只编、只测 Linux 一支）；任务行要求的真数据包上的端到端测试。

1. 检查本次变更与仓库职责是否一致。仓库根的文档检查都是 `atlas/` 抽取器的诊断（页面形状、阶段编号、状态行、依赖、发现登记、旧编号对照、进度总览、链接与锚点、数学式、文档类别与入口可达、行号引文、System 编号与 ADR、能力、接口的编号、YAML 头，以及冻结的 CAS 材料的锁与 CAS 编号的引用）；本仓库没有 Python 检查，worktree 仍不建 `.venv`（[ADR-0086](docs/decisions/0086-koine-single-gate.md)）；台账的测试与本地服务端另按 [`atlas/deploy/requirements.txt`](atlas/deploy/requirements.txt) 以 `--require-hashes` 把驱动装到 `atlas/deploy/.pydeps`（被忽略，每个 worktree 一份），另要一个临时的 PostgreSQL 17（`atlas/deploy/pgtemp.py`，起法见 [`atlas/README.md`](atlas/README.md#local-postgresql)）。复现时用与 CI 的作业 `check` 同一组的命令，都在 `atlas/` 中，每个 worktree 先 `npm ci` 一次：文档的检查为 `npm run -s ci-extract -- --rev <提交> --work <新目录>`（与 CI 同一个入口，读所给的提交，改动要先提交）；`atlas/` 与它读的规则页、工作流的检查为 `npm run typecheck`、`npm run -s native:build` 与 `npx vitest run`，`atlas/deploy` 的为 `cd deploy && PYTHONPATH=.pydeps PSYCOPG_IMPL=binary python3 -m unittest discover -s tests -t .`。只复现一组检查时，只运行它的测试：阶段编号、状态、推进队列、旧编号对照的锁与进度总览为 `npx vitest run tests/stages`，数学式为 `tests/math`，链接与锚点为 `tests/links`，冻结的 CAS 材料为 `tests/documents/frozen-lock.test.ts tests/documents/cas-refs.test.ts tests/documents/cas-run.test.ts`，提交信息的钩子为 `tests/hooks`，[文档元数据](docs/governance/metadata.md) 的规则或 YAML 头的检查为 `tests/records tests/lib/metadata.test.ts`，[文档类别与生命周期](docs/governance/documents.md) 的类别表、冻结清单或它们的检查（含入口可达）为 `tests/documents`，页面形状（行尾空格、围栏、标题数、表的列数）、行号引文与 [已知清单](citations-known.tsv)、System 编号或 ADR、能力与接口编号的检查为 `tests/pages tests/citations tests/system tests/adrs tests/plans`。复现还没有提交的改动的诊断，在 `atlas/` 中 `npm run sync -- --worktree .. --out <工件目录>/data` 读本 worktree，再以 `npm run -s query -- diagnostics <路径> --data <工件目录>/data` 查看所改文件的诊断（[用法](atlas/README.md#use)）。
2. 在本仓库运行 `git diff --check`；暂存后运行 `git diff --cached --check`。
3. 修改钩子时检查 shell 语法，并验证有效标题、无类型、空描述、超长标题与 Git 特殊消息。
4. 实现仓库的构建、测试与设计检查同样以它自己的 CI 为准；本仓库引用结果，遵循 [验证记录规范](docs/governance/tracking.md)。

目标为 main 的 PR、合并队列与推送到 main 的提交上，CI 工作流 `.github/workflows/check.yml` 由汇总作业 `check` 与它 `needs` 的各作业组成，规则集只要求 `check`（[ADR-0086](docs/decisions/0086-koine-single-gate.md)，[ADR-0101](docs/decisions/0101-koine-check-parallel-jobs.md)）。各作业读 GitHub 为该 PR 建的测试合并提交（合并 head，第一父为 main 的头），合并队列中（`merge_group`，OD-D461）读队列为该 PR 建的合并提交（第一父为 main 的头或队列中排在它前面的一项），推送到 main 时读该提交：判定作业 `changes` 定这次运行的范围，与 `extractor` 同时起，vitest 各片、`deploy` 与 `vitest-checkout` 在它之后起；`extractor` 做对本次改动的 `git diff --check`（PR 上为 PR 基点与 head 的合并基到 head，合并队列中为第一父到所读的提交）、`atlas/` 的 `npm ci`、类型检查与抽取器，每次都跑；单元测试分 4 片、每片一个作业（`vitest 1/4`–`vitest 4/4`），`deploy` 跑 `atlas/deploy` 的测试，两者都按锁定文件装台账的驱动、为台账的用例准备 service 容器中的 PostgreSQL 17，各片另编原生模块。PR 与合并队列中改动全在 `progress/`、`plans/` 下时（与 diff-check 同一范围，改名与删除的新旧路径都要在内），`changes` 判为 `records`：vitest 各片与 `deploy` 跳过，另由 `vitest-checkout` 跑读检出中这两处的测试文件（清单 [`atlas/ci/checkout-tests.tsv`](atlas/ci/checkout-tests.tsv)）；其余运行（推送到 main、改动为空或读不出的都在内）判为 `full`，`vitest-checkout` 跳过。汇总作业 `check` 读各作业的结果，`changes` 与 `extractor` 通过，且 `full` 时 vitest 各片与 `deploy` 通过、`records` 时 `vitest-checkout` 通过（其余的为跳过）才通过；各作业各有时限，写在工作流中；结构与判定见 [`atlas/README.md`](atlas/README.md#the-workflow-check) 的 The workflow check 一节。PR 在它通过之后合并：先进队，队列中的运行也通过才合并（[koine 交付计划](plans/koine.md#任务行与执行)“共享页面的改动”与“合并”两条）。其中抽取器一步从本仓库的 `atlas/` 运行抽取器，另以匿名克隆读公开的实现仓库（名单是 [`atlas/extractor/lib/repos.ts`](atlas/extractor/lib/repos.ts) 的 `PUBLIC_REPOS`；私有的仓库缺席，各为一条 warning）；error 级诊断为 0，且 warning 级诊断与所读提交上仓库根的登记表 [`extractor-warnings.tsv`](extractor-warnings.tsv) 逐条相符才通过：登记表之外的 warning、没有对应 warning 的登记行（过期的登记）与发现编号不在任何阶段状态页发现登记（含“已处置”子表）中的登记行都挡合并，info 不挡。登记表每条 warning 一行，同样的 warning 有几条就几行，列为代码、出处（仓库键与路径，不含行号）、消息（作业的工作目录写作 `<work>`，再把每段数字写作 `#`）、登记的依据（发现编号）与登记日期；写法、认定与日志的格式见 [`atlas/README.md`](atlas/README.md#use) 的 Use 一节。PR 引出新的 warning 时，在同一 PR 中改掉；不改的，在登记表加一行，并在本项目当前阶段状态页的发现登记中登记，把编号写进该行。消掉已登记 warning 的 PR 同时删去它的登记行。作业 `extractor` 每次读这些仓库的 `origin/main`，所以它们 main 上的改动也会引出登记表之外的 warning，或消掉已登记的 warning、使登记行过期：此后 koine 的每个 PR 都因此失败，直到在 koine 的 PR 中照上面的做法加登记行（并登记发现）或删去过期的行，或由该仓库消掉新 warning。公开仓库克隆失败时多出的 `repo-missing` 也是登记表之外的 warning，重跑作业即可（合并队列中的运行因此失败时，PR 被移出队列，重新进队），不登记。本机以 Use 一节所写的入口命令 `npm run -s ci-extract -- --rev <提交> --work <新目录>`（在 `atlas/` 中运行）重现；登记表从所给的提交读，改了它要先提交。两个解析器的比较（目标全集 0.2 的 K04）与共用样例由 `koine/0.3/A01/T01` 批 3 退役（ADR-0074 决策 5），余下 13 个比较项的去处见 [`a01-t01-d4.tsv`](progress/data/koine-0.3/a01-t01-d4.tsv)；仓库根的 Python 检查由 `koine/0.3/A01/T03` 退役。

规范参考：[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)。

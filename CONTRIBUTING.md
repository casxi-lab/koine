# 开发与 Git 约定

## 仓库职责

每个子项目独立提交、构建和验证。本仓库的文档入口见 [README](README.md)，进度与编号规则见 [跟踪约定](docs/governance/tracking.md)。

## 文档信息归属

| 信息 | 唯一维护位置 | 其他文件怎么引用 |
| --- | --- | --- |
| 最终需求与范围 | `docs/product/capabilities.md` | 使用 CAP 编号与链接，不复制完整能力目录 |
| 技术语义、约束与验收方法 | `docs/architecture/` 对应专题 | 接口页做索引，计划引用契约，不重复技术正文 |
| 为什么采纳/替代一个方向 | `docs/decisions/` | ADR 保留日期和替代关系，当前执行结果另读项目页 |
| 功能提案与需求追踪 | `docs/proposals/`；执行登记在对应实现仓库 | 使用稳定提案/需求 ID，引用 M/V 与真实入口/义务，不复制项目状态 |
| 仓库/版本/跟踪规则 | `docs/governance/` | AGENTS 只给约束摘要与入口 |
| 做什么、依赖什么、何时算完成 | `plans/` | 不填写当前 PASS 数量或不断追加检查点 |
| 现在完成到哪里 | `progress/projects/` 的项目或主线页 | CAS 的 F/P 各自维护，项目页仅聚合入口和版本位置；总览仅聚合项目/R 阶段，WORKSPACE 只定位本地 checkout |
| 一次操作/验证的事实 | `progress/history/` | 项目页链接准确条目；原始测试工程与产物留在所属仓库 |
| 外部 ID 与最近同步 | `progress/linear.md` | 旧同步回读归历史，未同步的本地安排明确标注 |

先找到已有的权威专题再补充；同一事实不再追加到多个文件。移动内容后更新所有内部引用；新增文件必须从入口链可达，未来任务不预建空记录。过长的历史按技术主题拆分，原日期/编号/提交/制品身份及限制保持。

## 证明驱动的功能开发

内核新增功能和语义变化遵循 [开发规范](docs/governance/proof-development.md)，先填写 [功能提案](templates/feature-proposal.md)，再建立独立规格、实际 Rust 精化及调用组合。代码、规格、证明、回归与固定输入收据共同交付；正式验收同时满足相关 M 行为门和 V 义务。Lean 4 + Charon/Aeneas 为实现证明主线，历史双后端比较不再成为持续维护要求。

build 维护规范、提案及 M/V 计划；system 维护可机器检查的需求/义务/依赖登记和所有证明实现。修改前审查影响闭包，未证明的新行为不能靠已有 required 全绿准入；规范弱化、输入缩域与 TCB 增量明确审查。真实实现违反既定需求时直接修复并保留反例回归；工具失败不通过修改业务意图规避。严格门是否已经在本地/干净环境/真实 CI 部署分别记录，不以本规范代替执行证据。

## 实现仓库文档与初始化要求

以下规则适用于 `casxi-system` 和今后建立的实现仓库，包括 `casxi-cas`、`casxi-ui`、`casxi-hardware`、`casxi-mechanical`，以及绘图、Python、形式化工具等组件。`casxi-build` 是协调仓库，继续使用现有中文规划、决策、里程碑和进度记录，不套用实现仓库的文档清理规则。

- **语言**：实现仓库的全部文档和注释采用英文，包括 README、`docs/`、`AGENTS.md`、`CONTRIBUTING.md`、代码注释、脚本注释和 docstring。提交信息沿用英文 Conventional Commits。产品本地化文本与测试输入是功能数据，不受文档语言规则限制。
- **内容**：文档描述当前技术设计、架构、接口、数据模型、安全约束、支持范围、已知限制、构建使用方式和可复现测试方法。明确区分已实现能力与计划要求，保留理解实现所需的技术理由和取舍。
- **过程记录**：实现仓库的文档和注释不写 agent 执行过程、Milestone/工作包编号、“某人决定”、历史证据台账或“由某方案改为某方案”等经过。文档按技术主题命名，不按工作阶段命名。项目进度、决策经过和跨仓库结果引用由 `casxi-build` 与相应 Linear 项目维护。
- **测试归属**：实现、测试代码、夹具和验证方法仍属于对应组件；原始测试输出按该仓库的生成物规则保存。移除过程叙述不等于移除测试、安全说明或实际限制，也不把测试工程搬到协调仓库。
- **规则落地**：新仓库必须有自己的英文 `AGENTS.md` 与 `CONTRIBUTING.md`，写明这些要求并补充组件特有的约束。不要直接复制 `casxi-build` 的中文协调约定作为实现仓库的约定。
- **Git 初始化**：新仓库以 `main` 初始化，启用本地提交钩子，检查文档、注释、相对链接和适用测试后创建首个规范提交。初始化只在建仓时执行；正常修改保留历史，不把重新初始化 Git 作为常规清理步骤。

新实现仓库可采用以下英文规则，并补充自身的构建和测试命令：

```markdown
- Write all documentation and code comments in English.
- Describe the current technical design, interfaces, invariants, supported behavior,
  limitations, and reproducible build and test procedures. Distinguish implemented
  features from requirements. Keep project-tracking labels and chronological work
  narratives out of technical documentation and comments; use casxi-build for
  operational records. Preserve technical rationale and safety constraints.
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

`.githooks/commit-msg` 必须为可执行文件。钩子文件会随 Git 版本化，`core.hooksPath` 是每个 checkout 的本地配置；克隆或创建子模块后仍需在相应仓库检查。父仓钩子不代替子仓钩子。

新 casxi 仓库首次提交前，复制该钩子、将示例改成相应项目用语并启用本地配置。不要通过全局 hooksPath 或跳过钩子来替代仓库规则。

## 分支与提交粒度

- 新仓库以 `main` 为默认分支；初始化只在新仓建立时执行。
- 后续按交付目标使用 `docs/`、`work/`、`fix/`、`refactor/` 等主题分支；一个里程碑可以包含多次提交。
- 跨仓库改动各自提交；先提交和验证被依赖仓库，再更新直接父仓的 submodule 指针。
- 建立远程协作后，以可独立审阅的里程碑组织 PR，并在进度记录交叉引用；提交、推送、合并、镜像生成和真机验收分别记录。
- 不改写其他任务的工作，不默认创建远程仓库或推送。远程操作按实际任务授权范围执行。

## 提交前检查

1. 检查本次变更与仓库职责是否一致；运行 `.venv/bin/python scripts/check-docs.py` 检查链接、锚点、任务/状态和依赖。首次运行用 `python3 -m venv .venv` 建立本仓环境，脚本没有第三方依赖。修改 CAS 编号/状态校验逻辑时，另运行 `.venv/bin/python scripts/test_cas_tracks.py` 验证正常迁移及重复、缺依赖、错误结案、历史别名与版本覆盖反例。
2. 在本仓库运行 `git diff --check`；暂存后运行 `git diff --cached --check`。
3. 修改钩子时检查 shell 语法，并验证有效标题、无类型、空描述、超长标题与 Git 特殊消息。
4. 实现仓库运行自己的构建、测试与设计检查；本仓库引用结果，遵循 [验证记录规范](docs/governance/tracking.md)。

规范参考：[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)。

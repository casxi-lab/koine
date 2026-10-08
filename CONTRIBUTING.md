# 开发与 Git 约定

## 仓库职责

每个子项目独立提交、构建和验证。本仓库的文档入口见 [README](README.md)，进度记录规则见 [progress/CONTRIBUTING.md](progress/CONTRIBUTING.md)。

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

- 新仓库以 `main` 为默认分支；本次本地初始化提交建立基线。
- 后续按交付目标使用 `docs/`、`work/`、`fix/`、`refactor/` 等主题分支；一个里程碑可以包含多次提交。
- 跨仓库改动各自提交；先提交和验证被依赖仓库，再更新直接父仓的 submodule 指针。
- 建立远程协作后，以可独立审阅的里程碑组织 PR，并在进度记录交叉引用；提交、推送、合并、镜像生成和真机验收分别记录。
- 不改写其他任务的工作，不默认创建远程仓库或推送。本次初始化保持本地。

## 提交前检查

1. 检查本次变更与仓库职责是否一致，核对相对链接和规划/实际状态。
2. 在本仓库运行 `git diff --check`；暂存后运行 `git diff --cached --check`。
3. 修改钩子时检查 shell 语法，并验证有效标题、无类型、空描述、超长标题与 Git 特殊消息。
4. 实现仓库运行自己的构建、测试与设计检查；本仓库引用结果，遵循 [验证记录规范](progress/CONTRIBUTING.md)。

规范参考：[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)。

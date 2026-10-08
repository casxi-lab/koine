# 开发与 Git 约定

## 仓库职责

每个子项目独立提交、构建和验证。本仓库的文档入口见 [README](README.md)，进度记录规则见 [progress/CONTRIBUTING.md](progress/CONTRIBUTING.md)。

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
docs(plan): establish calculator multi-repository baseline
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

新 Calculator 仓库首次提交前，复制该钩子、将示例改成相应项目用语并启用本地配置。不要通过全局 hooksPath 或跳过钩子来替代仓库规则。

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

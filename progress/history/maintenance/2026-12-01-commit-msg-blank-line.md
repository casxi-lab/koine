---
kind: maintenance
date: 2026-12-01
resolves: [DD-164, OD-D130]
---

# 2026-12-01：提交信息钩子要求标题之后空一行（DD-164，OD-D130）

- 日期/时区：2026-12-01（America/Los_Angeles）；负责人的决定在 2026-11-30（UTC 2026-12-01T03:5xZ）。
- 依据：负责人以 OD-D130 选推荐项（见[负责人的决定](#负责人的决定)）：DD-164 另开维护 PR，钩子要求标题之后的一行为空，[提交信息](../../../CONTRIBUTING.md#提交信息)一节加一句，加测试。按这一决定，本 PR 作为维护项办理：不对应任何任务行，不占活动位，不计入任何任务的预算；不写 ADR。改钩子时的检查照[提交前检查](../../../CONTRIBUTING.md#提交前检查)第 3 项。
- 执行：作者代理（1 名）在负责人本机的 worktree `worktrees/koine/dd164-hook`（分支 `koine/dd164-commit-msg-blank-line`，基点 main@`a8929c24`）中执行，先用 Skill 工具调用 `koine-record`：`e520ee38` 为钩子、测试与 CONTRIBUTING 的一句，其后的提交为本记录与状态页。PR 编号与合并提交由协调会话补写，`prs`、`merges` 不另写。原始输出、对照脚本与改回的副本在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-02/dd164/author/`（不入库，下称工件目录）。
- 工作状态：本分支的改动与作者一侧的检查已完成；复核与合并在后，检查通过之后由协调会话合并（OD-D130）。

## 问题

DD-164（[koine 0.2 状态](../../projects/koine-0.2.md#已处置)，`koine/0.2/G01/T00` 的开工记录登记，协调会话所见）：改动前的钩子只取第一个既不以 `#` 开头、也不全是空白的行作标题（koine@a8929c24:.githooks/commit-msg:10），核对它的类型、描述与长度，之后的行都不看。Git 却把提交信息的第一段（到第一个空行为止的各行）连成一行作标题（`git log --format=%s`）。标题之后不空一行就写正文时，钩子照样放行，Git 读出的标题却远超 72 个字符：koine#760 中的提交 `f3b886f0` 第一行是 `docs(krepi): start krepi/0.1/V04/T00`，`git log -1 --format=%s f3b886f0` 读出 517 个字符。[提交信息](../../../CONTRIBUTING.md#提交信息)一节写了“标题最多 72 个字符”，没有写标题之后空一行。

## 负责人的决定

**OD-D130**（2026-11-30，即 UTC 2026-12-01T03:5xZ；协调会话以问题工具问一组题，题面与回答存档在项目组工件目录的 `koine-02/owner-answers-20261201-batches.json`；同组的 OD-D127–OD-D129 由各自的 PR 登记）：

- 题面（原文）：“DD-164：koine 的 commit-msg 钩子只核对第一个非空行，标题后没空行时 git 把整段读成标题（koine#760 里有一例 518 个字符）。怎样处理？”
- 选项：(1) “开维护 PR 修钩子 (Recommended)：钩子要求标题之后的第二行为空，CONTRIBUTING“提交信息”加一句，加测试；作者 1 + 复核 1，会话合并；告知各实现仓库同名钩子由各线自改”；(2) “交 koine 下一个改仓库根规则的任务”；(3) “留到 0.3”。
- 回答：选 (1)，即推荐项。
- 题面的“518 个字符”是 `git log -1 --format=%s f3b886f0 | wc -c` 连行尾换行符的计数，标题本身 517 个字符，同 DD-164。
- 选项中的“第二行”本 PR 读作标题的下一行：标题之前有空行或注释行时从标题起算（设计定）。
- 登在 [koine 0.2 状态](../../projects/koine-0.2.md#已决定)“已决定”子表 OD-D129 之后，写法照该表已有的行（决定日期、结论中的题面要点与另两项、记入链接本节）。

## 改动

| 位置 | 改动 |
| --- | --- |
| `.githooks/commit-msg` | 先按 Git 去掉注释时的读法取提交信息（koine@e520ee38:.githooks/commit-msg:10–18）：`git commit -v` 写在 diff 之上的剪刀线（整行为 `# ------------------------ >8 ------------------------`）连同其下的全部内容去掉，再去掉以 `#` 开头的行；标题照旧是余下第一个不全是空白的行。新加一条核对（koine@e520ee38:.githooks/commit-msg:50–60）：标题的下一行若有，必须为空或只有空白，否则以 1 结束，说明 Git 把第一段整个读作标题、要在标题与正文之间空一行 |
| `scripts/test_commit_msg_hook.py`（新） | 钩子的测试，见[测试](#测试)；CI 的作业 `check` 逐个运行 `scripts/` 下的 `test_*.py`，本文件随之运行，工作流不改 |
| [CONTRIBUTING](../../../CONTRIBUTING.md#提交信息)“提交信息”一节 | 在“标题最多 72 个字符”一条之后加一条（一句）：有正文时标题之后空一行再写正文，Git 把第一段整个读作标题，钩子拒绝标题的下一行不是空行的提交信息（注释行与 `git commit -v` 剪刀线以下的内容不算） |
| [koine 0.2 状态](../../projects/koine-0.2.md) | DD-164 改 RESOLVED，移到“已处置”子表末尾，“建议归属”末尾加 OD-D130 与本记录，承接任务列照旧为“—”；“已决定”在 OD-D129 之后加 OD-D130 一行；更新时间改为 2026-12-01 |

**照旧的行为。** Merge、Revert、fixup!、squash! 开头的标题在各项核对之前放行（标题下一行不空也放行）；类型、空描述与 72 个字符的核对与报错不变，次序都在新的一条之前；标题之前的空行与注释行照旧略过；读不到文件照旧拒绝。[测试](#测试)的提交信息表中，标题下一行不空的 4 条之外的 28 条在改动前的钩子上也都照预期。

**钩子读法的三处，各自的理由。**

1. 剪刀线：Git 在 `-v` 时从这一行截断（钩子在整理之前运行，拿到的文件带剪刀线与 diff，工件目录 `probe/hook-saw.txt`）。改动前只取一行，用不到这一部分；现在要看标题的下一行，不截断时，标题写在模板第一行的提交信息去掉注释之后，紧接标题的是 diff 的第一行（`diff --git …`），会被当作正文而拒绝。
2. 注释行：在编辑器中，Git 的模板第一行是空行（`probe/saved-template.txt`），把标题写在这一行时，标题的下一行就是注释；Git 默认的整理方式（strip）删去注释，标题照旧是这一行。把注释算作非空行会挡住这种最常见的写法，所以照旧略去注释，同 Git 的这一整理方式；正文前隔一行注释时，Git 删去注释后正文紧接标题，钩子同样拒绝。
3. 只有空白的行：Git 整理时去掉行尾空白，这样的行成为空行，也是段落的分界，所以算作空行。

**不改的（照旧的假设）。**

- 注释字符按 `#`，同改动前：`core.commentChar` 设成别的字符时，注释行与剪刀线都不认。改动前钩子只看标题一行，结果不受影响；现在要看标题的下一行，在编辑器里把标题写在模板第一行时，下一行是以该字符开头的注释，钩子拒绝，而改动前放行（复核以 `core.commentChar=;` 在临时仓库中实测，项目组工件目录 `koine-02/dd164/review/flows-output.txt`；设为 `auto` 时 Git 选 `#`，不受影响）。本机的 Git 配置没有设这一项。
- `git commit -m`、`-F` 不经编辑器时，Git 默认的整理方式（whitespace）保留以 `#` 开头的行，钩子仍把它们当注释略去：标题的下一行以 `#` 开头、再下一行为空时，钩子放行，Git 读出的标题却连着那一行（`probe/` 中以 `-F` 提交 `docs(x): t`、`# c`、`body` 三行，读出 `docs(x): t # c body`；这一条钩子拒绝）。这是上面第 2 处的代价，不改。
- [提交前检查](../../../CONTRIBUTING.md#提交前检查)第 3 项（改钩子时验证的几种情形）与第 1 项（各检查另运行的测试）不改：OD-D130 只给“提交信息”一节加一句；第 1 项没有列各测试的问题已登为 DD-153（OPEN），本 PR 不处理，新测试同其他 `test_*.py` 一样由 CI 运行。
- 同页“实现仓库文档与初始化要求”一节给新实现仓库的英文规则（“Use English Conventional Commit subjects of at most 72 characters …”）不改：实现仓库的同名钩子由各线自改（下节）。

## 测试

`scripts/test_commit_msg_hook.py`，`unittest`，照 CI 以 `.venv/bin/python -B` 运行：

- **提交信息表。** 32 条，每条以三种方式运行钩子：经它的 shebang（Git 的运行方式；本机的 `/bin/sh` 为 bash 3.2，CI 的 Ubuntu 为 dash），以及 PATH 上有的 `dash` 与 `bash`。放行 18 条：只有标题（另有无结尾换行的一条）、标题空行正文、`feat!:`、恰 72 个字符、前导空行、标题下一行只有空白、结尾只有空白的行、标题前后的注释、标题写在编辑器模板第一行、`git commit -v` 的只有标题与有正文两条、剪刀线以下紧跟的文字、Merge 两条（其一标题下一行不空）、Revert、fixup!、squash!（标题下一行不空）。拒绝 14 条：标题下一行不空 4 条（直接接正文；照 `f3b886f0` 的前几行；正文前隔一行注释；`git commit -v` 中标题下一行是正文），不合写法 8 条（空描述、无描述、无类型、未知类型、大写 scope、只有注释、空的提交信息、`git commit -v` 中没写提交信息），超长 2 条（73 个字符，及其后有正文）。
- **其他。** 钩子可执行；读不到文件时拒绝。
- **经 Git。** 临时仓库以 `core.hooksPath` 指向本仓库的 `.githooks`，编辑器把提交信息写在模板第一行：`git commit -v` 只有标题与有正文的两次提交成功，`git log -1 --format=%s` 等于标题；标题下一行是正文的一次失败，HEAD 不动。`git commit -m` 给两个 `-m`（Git 以空行相连）成功，一个 `-m` 中标题下一行是正文的失败。

**修复前失败。** 先写测试，在改动前的钩子上运行（工件目录 `fail-before/`：`git show origin/main:.githooks/commit-msg` 取出的钩子与新测试组成的副本）：失败 14 处，即标题下一行不空的 4 条在三种运行方式下各一处，加经 Git 的两个用例；其余 28 条都照预期。改动之后全部通过（`pass-after/output.txt`）。

**逐处。** 改好之后每次只把一处改回，其余照新（`isolate/`，`summary.txt`）：

| 改回的一处 | 失败的用例 |
| --- | --- |
| 不截剪刀线（只去注释） | `git commit -v` 只有标题、剪刀线以下紧跟文字（三种运行方式各一）；经 Git 的 `git commit -v` 只有标题 |
| 只有空白的行算作非空 | 标题下一行只有空白（三种各一） |
| 不去注释（只截剪刀线） | 标题前后的注释、标题写在编辑器模板第一行、`git commit -v` 只有标题（三种各一）；经 Git 的 `git commit -v` 只有标题 |

**真实的历史。** 改动前后的钩子各读一遍 main@`a8929c24` 历史上 3,016 个提交的提交信息（`git log --format=%B`，`history/scan.py`，输出 `history/koine-a8929c24.txt`）：2,991 个两边都放行；24 个两边都拒绝，都是改动前就不合规则的旧提交（2026-11-12 至 2026-11-19，多为并入的 atlas 历史中超过 72 个字符的标题，`history/koine-a8929c24-old-rejects.txt`）；只有 `f3b886f0` 由放行变为拒绝。

## 实现仓库的同名钩子

照 OD-D130，实现仓库的同名钩子由各线自改，本 PR 不动它们。作者在各主 checkout 中只读 `origin/main`（`git show`、`git log`，未另行 fetch），钩子与 koine 改动前的钩子相比只有示例几行不同，同样只核对第一行；kalyx、kosmo 与 kyto 的 `cargo xtask check` 另有提交信息一步，照同样的读法只取标题，CI 上同样放行这种提交信息。以 koine 的新钩子读各自 main 的历史，没有一个提交由放行变为拒绝（`history/<仓库>-<提交>.txt`）：

| 仓库 | 读的 `origin/main` | 钩子 | `cargo xtask check` 的提交信息一步 | 历史上由放行变为拒绝 |
| --- | --- | --- | --- | --- |
| krepi | `661a67ab` | 同 koine 改动前，示例 2 行不同（最后改动于 `4eff5f6`） | 没有 | 0 / 754 |
| kalyx | `4e048768` | 同上，示例 2 行不同（`af403dd`） | 有：kalyx@4e048768:xtask/src/commits.rs:180–188 写明“as the hook reads it”，只取第一行 | 0 / 391 |
| kosmo | `1950a5ab` | 同上，示例 2 行不同（`d3eb41c`） | 有：kosmo@1950a5ab:xtask/src/commits.rs:178–184，同 | 0 / 549 |
| kyto | `855423c0` | 同上，示例 4 行不同（`c2a2c7d`） | 有：kyto@855423c0:xtask/src/commits.rs:178–184，同 | 0 / 173 |

kamp、krino、kyklo 的 `origin/main` 也有同样的钩子与 `xtask/src/commits.rs`；它们没有阶段的线，不在 OD-D130 所说的告知之内，只记在这里。

## 检查

在本记录与状态页的提交 `45852278` 上运行，重任务经 `heavy.sh --short`，临时目录在工件目录中（工件目录 `checks-45852278/`；运行前后 `git status --porcelain` 都为空）：

| 检查 | 结果 |
| --- | --- |
| 钩子的 shell 语法：`sh -n`（本机为 bash 3.2）、`dash -n`、`bash -n` | 都通过；shellcheck 本机没有安装，没有运行 |
| `.venv/bin/python -B scripts/check-docs.py` | PASS（`markdown=1252`、`anchors=7688`、`metadata=805`、`document_unreachable=0`、`citations_unlisted=0`），无警告 |
| `git diff --check origin/main...HEAD`（`origin/main` 为 `a8929c24`） | 无输出 |
| `scripts/` 的 12 个 `test_*.py`，照 `check.yml` 逐个运行 | 都 OK，共 444 个，其中 `test_commit_msg_hook.py` 5 个 |
| `ci-extract --rev 45852278` | 实体 9,051、边 2,349；warning 6 条与登记表相符（未登记 0、过期 0、未定义 0） |
| `ci-compare --rev 45852278` | 19 项都相同（差异 0 of 19）；`findings` 626、`od-decided` 204 |
| 数据包：`--worktree ..`，`ATLAS_CACHE=off`，其他仓库读各主 checkout 的 `origin/main` | error 0，warning 只有 `search-budget`；`active-slot-mismatch` 0；本记录、状态页与 CONTRIBUTING 都没有诊断；DD-164 是“已处置”中 RESOLVED 的发现，OD-D130 是已决定的实体，决定者为本记录 |

`atlas/` 没有改动，它的类型检查与单元测试不运行（CI 也只在它有改动时运行）。本节由之后的提交填写，之后的提交只改本记录；最后一个提交上重跑的 check-docs、`git diff --check`、`ci-extract` 与 `ci-compare` 的读数写在 PR 正文。

## 告知

协调会话（Koine 0.2 [cbaef1]）在 koine#796 开出之后、2026-12-01T22:4xZ 以会话消息告知 krepi、kalyx、kosmo、kyto 四线，各线不需回复（全文在项目组工件目录 `koine-02/dd164/coord/notice-open.txt`）：

- 共享页面：本 PR 只改 koine 的钩子、测试、CONTRIBUTING 的一句、本记录与 koine 0.2 状态页，不改各项目的页面；CI 通过之后由会话合并。
- 缺口：照 OD-D130，四线的同名钩子（及 kalyx、kosmo、kyto 的 `cargo xtask check` 提交信息一步）有同样的缺口，由各线自改，何时、怎样改、在哪个任务或维护项中改由各线自定；附上[实现仓库的同名钩子](#实现仓库的同名钩子)一节的读数与本 PR 的改法要点，以及“不改的”两处取舍（注释字符写死为 `#`；`-m`、`-F` 时 Git 保留以 `#` 开头的行），并提醒实现仓库中不提及、不链接 koine。
- 合并之后另告知合并提交。

## 审查

照 OD-D130，作者 1 + 复核 1；复核提交改正时另加 1 名核对（协调会话照 OD-D108 的做法安排），都是没有参与编写的代理。

- 复核（1 名）：对准 `1e93f27f`，结论“改正之后通过”。R1-1（“不改的”第 1 条补写 `core.commentChar` 设成别的字符时的实测）由复核改正，提交 `f60efc46`；R1-3（`-m`、`-F` 时 Git 保留以 `#` 开头的行）、R1-4（CI 用 GNU sed，本机只有 BSD sed）、R1-5（[提交前检查](../../../CONTRIBUTING.md#提交前检查)第 3 项不列新情形，第 1 项不列各测试的问题已登为 DD-153）是提示，不改；R1-2、R1-6 交协调会话。报告全文在项目组工件目录 `koine-02/dd164/review/review.md`。
- 核对（1 名，因复核提交了改正）：对准 `f60efc46`，结论“通过”，没有改正；在临时仓库中独立重做 `core.commentChar=;` 的两次提交，确认 R1-1 的句子；V-1（`auto` 时若模板中有以 `#` 开头的行，Git 改选 `;`）与 R1-3 同类，不是本 PR 引入的，不改。全文在项目组工件目录 `koine-02/dd164/verify/verify.md`。
- 协调会话：R1-2（钩子把注释字符写死为 `#`，设了别的 `core.commentChar` 时拒绝只写标题的编辑器提交）不登记为发现：“不改的”第 1 条已写明这一取舍；出错时是拒绝而不是放行，标题后空一行或改用 `-m` 即可通过；本机与 CI 都不设这一项；改为读 Git 配置超出 OD-D130。告知四线时一并说明（见[告知](#告知)）。R1-6：PR 正文的检查读数写协调会话最后一次运行的。协调会话把 main（`3e003cc3`）合进分支（`d812ecb7`；冲突只在状态页发现登记：main 上新登的 DD-165 保留，DD-164 照本 PR 移到“已处置”），重跑检查之后开 PR，CI 通过之后合并（OD-D130）。

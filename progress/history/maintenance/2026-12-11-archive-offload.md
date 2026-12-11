---
kind: maintenance
date: 2026-12-11
findings: [DD-310]
resolves: [OD-D468, OD-D469, OD-D470, OD-D471, OD-D472]
---

# 2026-12-11：归档外移工具 archive-offload（OD-D468–OD-D472）

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 依据：负责人的决定 OD-D468–OD-D472（见[负责人的决定](#负责人的决定)）。维护 PR，照 OD-D327 派强档，写作 1 + 复核 1；不对应任务行，不占活动位，不计入任何预算，检查与审查都过之后由项目会话合并；不写 ADR（见[别处不改](#别处不改)）。先例：[`tools/heavy/`](../../../tools/heavy/README.md)（本机工具，测试在本机经 heavy.sh 跑）。
- 设计：项目组工件目录 `artifacts/archive-offload-design/20261211T102618Z/DESIGN.md`（第 2 版），SHA-256 `4f1a75e739c43c1021d78d05553105a3615887c117e17bd10ca19a6c8544fba5`；工具照其第 8.1 节写。
- 执行：作者代理 1 名，分支 `koine/maint-archive-offload`，基点 koine@`1870f4f9`（koine#1156 的合并），先用 Skill 工具调用 `koine-line` 与 `koine-record`；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/archive-offload-writer-prompt.md`，SHA-256 `f042033c27c5a609f36f69bef4a94d170f8e8800059517f2ba2d37c97bd16103`；原始输出在 `doc-governance-2026-11-17/koine-03/archive-offload/writer/`（不入库，下称工件目录）。

## 问题

Repository 盘上的清理归档共 93.6 GiB（OD-D468 题面），都是唯一一份、未加密。负责人问能否把它们存到 GCS 省空间；设计第 2 版定了做法，缺的是工具本身：打包、加密、上传、核对、经负责人逐波批准后删本地负载、留存根与恢复。

## 负责人的决定

五题都由会话 repository-73 [b54d6a] 以问题工具问，koine 0.3 项目会话接手后登号（OD-D472）。回答文件在 `doc-governance-2026-11-17/koine-03/archive-offload/answers/`，转存时只加了 `number` 与各题的 `od` 键；原件留在设计目录。

- `owner-answers-archive-offload-20261211T1737Z.json`，SHA-256 `8d062ca9d7128a7ece54d7f6cc18f5e1b768402b249786331d4dfd463e9dce38`（原件同名，SHA-256 `04537ea2ac355e4bd3e9cfc0cce272f33f1ff6356462d31e219156d93e1958ed`），`answered_before` 2026-12-11T17:37:27Z：
  - **OD-D468**（第 1 题）选推荐项：calculator 的三类归档外移到 GCS、盘上留存根，先回填，回填结束三个月后再定日常节奏。
  - **OD-D469**（第 2 题）选“Reuse as is”，不是推荐项（推荐项为新建专用项目）：复用 `obsidian-373501`，接受并记下题面所列的风险。
  - **OD-D470**（第 3 题）首答推荐项“Locked 5 years, session runs it”；负责人随即在对话中说“不需要 locked 5年”，会话以问题工具追问，选推荐项“不加封，三个月后再议”（更正 `answered_before` 2026-12-11T17:42:14Z，文件中的 `first_answer` 与 `correction`）。
  - **OD-D471**（第 4 题）选推荐项：本机工作钥匙加另一台机器上的离线 breakglass。
- `owner-answers-archive-offload-20261211T1738Z.json`，SHA-256 `c262341b51c947479d5abfabc786a2e49003263b36a616b0813ea2b1a930eb62`（原件同名，SHA-256 `c84a87765fd281464dce34ba494580c7db7c6c99a4d2a8f6a4b5689884ac202c`），`answered_before` 2026-12-11T17:38:41Z：**OD-D472**（第 5 题）选推荐项：由 koine 0.3 项目会话运营，工具 PR 作维护 PR，逐波提问、回答登 OD-D。

## 改法

| 位置 | 改动 |
| --- | --- |
| `tools/archive-offload/archive-offload.py`（新） | 工具，单文件，Python 3.12+，只用标准库；外部程序只经子进程，版本范围在配置中、启动时查 |
| `tools/archive-offload/archive-offload`（新，可执行） | 包装：从自己的真实目录运行 `archive-offload.py` |
| `tools/archive-offload/archive-offload.toml`（新） | 路径、桶、程序与版本范围、压缩、限额、资格、引用扫描、秘密筛查、审计 |
| `tools/archive-offload/{README,RECOVERY,DEPLOY}.md`（新） | 唯一的用法文档；不用工具的手工恢复（也上传到桶）；部署、一次性设置与第 0 波 |
| `tools/archive-offload/SHA256SUMS`（新） | 前五个文件的 SHA-256，`doctor` 与部署核对 |
| `tools/archive-offload/tests/`（新） | 假 `gcloud` 与测试，本机跑、不进 CI |
| [`README.md`](../../../README.md) | 目录表加 `tools/archive-offload/` 一行，链到工具的 README |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”加 OD-D468–OD-D472 五行（在 OD-D459 之后），不带任务，记入本记录；发现登记加 DD-310（OPEN） |

## 工具与测试的要点

- 命令照设计第 8.1 节：`doctor`、`plan`、`run`、`status`、`where`、`restore`、`pin`、`audit`、`drill`、`gc-report`、`selftest`；没有加封命令，也没有单独的删除命令，本地负载只在 `run --approval FILE` 的批准核对与冻结核对之后删。删除集合为 V1 成员 ∩ 同一 plan 的 manifest ∩ 按 generation V3 过的块 ∩ 负责人选“删”，减去留盘与 pin。
- 重步骤（引用扫描、plan、打包、V4、删除、大的恢复）作为同一脚本的内层子命令经 heavy.sh 跑，批次锁的 fd 以 `pass_fds` 继承并核对；顶层见 `HEAVY_LEASE` 即拒绝；heavy.sh 以 125 加“NOT run”退出时照原样报告、不改为锁外运行；工具自己从不以 125 退出。
- 测试（`tests/`，unittest）：假 `gcloud` 只建不覆盖、失败一律退 1、拒收错的 `--content-md5`、按 `#generation` 读、服务账号不能删，负责人可删可恢复；假 heavy.sh；age 钥匙在测试临时目录里生成，`TMPDIR` 在 Repository 盘上。用例覆盖设计所列各项：全流程与撤销外移、冻结（新条目、原地改写而 mtime 不变、对象被删、桶断言、新引用后 pin）、续跑、unlink 之后日志之前崩溃、锁继承与孤儿子进程、heavy.sh 退 125、重新 plan、链接不跟随与目录换成链接、只读文件、长路径、非 ASCII 名、原地恢复遇到已存在条目、批准核对时对象已不在、`gc-report` 不列已批准尝试、上传失败与 name taken、V3 截断、各种挂起原因、批准绑定不符、`selftest --remote` 与 0.13 的演练。

## 别处不改

- ADR、CI 与 CONTRIBUTING 不改。“本仓库没有 Python 检查”（koine@1870f4f9:README.md:48、koine@1870f4f9:CONTRIBUTING.md:127、koine@1870f4f9:.github/workflows/check.yml:1–2）指文档的检查：ADR-0086 退役的是仓库根 `scripts/` 的 Python 检查，新的判定写进抽取器（koine@1870f4f9:docs/decisions/0086-koine-single-gate.md:45），`atlas/deploy` 的 Python 测试在其范围之外（同页 :79）、由 `check` 跑（koine@1870f4f9:.github/workflows/check.yml:171–176）；本工具不做文档检查，`tools/*/**` 是“本机工具”一类（koine@1870f4f9:docs/governance/documents.md:33），测试照 heavy 的先例只在本机跑（koine@1870f4f9:tools/heavy/README.md:501–506）。另一说：照字面，合并后仓库里有一组 CI 不跑的 Python 测试，与“一个门、本机与 CI 同一组命令”的用意不一致，工具以后的改动可能在测试失败时合并。取第一说，不问负责人；后一说记为下面的低级发现。
- 项目组的 `AGENTS.md` 与 `REPOSITORY-LAYOUT.md` 不在仓库中；设计第 8.2 节的规则改动另经负责人批准，不在本 PR。
- 设计目录、`archives/` 与云端都不动；不部署。

## 检查

在 koine@`188e68f5` 与 koine@`3c30b5c0` 上（`atlas/` 自基点未改；后者只改工具的 README、RECOVERY、`SHA256SUMS` 与测试文件头的说明），其后只改本记录；最终 head 的数据包与 `ci-extract` 见 PR 正文。重任务经 `heavy.sh`，日志在工件目录 `logs/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck`；vitest `tests/stages tests/links tests/pages tests/citations` | 通过；13 个文件 311 例全过 |
| `--worktree` 数据包（koine@`188e68f5`） | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 与 `link-*` 都为 0，`document_unreachable=0`；状态页没有诊断，本记录只有 info `record-size`；OD-D468–OD-D472 为 decided、不带任务、决定者为本记录；DD-310 读作 open |
| 工具测试，unittest 40 例 | 经 `heavy.sh --short`（工具代码同 koine@`188e68f5`）全过，909 s，超过 15 分钟；照派单改不加 `--short`，在 koine@`3c30b5c0` 上重跑，全过，596 s（日志 `logs/t8-3c30b5c0.log`） |
| merge-tree | 对 main koine@`1870f4f9` 与 koine#1157 无冲突；对 koine#1154，状态页“已决定”冲突一处（两边都在 OD-D459 之后加行），照编号留 OD-D459–OD-D461、OD-D468–OD-D472 |
| 外部程序（`command -v` 与 `--version`） | zstd 1.5.7、age 1.3.2、age-keygen、bsdtar 3.5.3、shasum 6.02、Python 3.14.8，fish、zsh、bash 都在；gcloud 583.0.0 只跑了 `--version`；没有装任何东西 |

## 发现

- DD-310（中，OPEN）：上传服务账号读不到桶设置与桶 IAM，冻结核对与 `audit --remote` 只能判失败，部署之后删不了任何批次；见状态页。编号是占位，由项目会话定。
- （低）设计第 3.1 节把 `v1/_meta/RECOVERY.md`、`v1/_meta/recipients.txt` 写成定名；服务账号不能覆盖，内容一改就传不上去。工具改用以内容 SHA-256 命名（`RECOVERY-<sha256>.md`、`recipients-<sha256>.txt`），RECOVERY 与 README 照此写。
- （低）设计第 12 节 0.13 未定：软删除恢复后 generation 变不变。工具不跟随改变的 generation（删前停、删后报），`audit --remote --include-test` 供第 0 波实测；若会变，另做映射。
- （低）koine 的规则页没有写 `tools/` 下工具的本机测试何时跑、结果记在哪里（见[别处不改](#别处不改)的另一说）；本 PR 照 heavy 的先例写进本记录与工具的 README。

## 审查

〔待派〕

## 合并后要做的事

由项目会话（OD-D472）做，每一步照 [`DEPLOY.md`](../../../tools/archive-offload/DEPLOY.md)：

1. 一次性设置命令先给负责人看，同意后由负责人执行；DD-310 的做法同时问。
2. 部署到项目组的 `artifacts/archive-offload/`（核对 `SHA256SUMS` 后整文件改名替换），写 `recipients.txt` 与 `site.toml`。
3. 第 0 波（0.1–0.13）全部通过；canary（`disk-cleanup/20261027T060200Z`）；之后逐波回填，每波一个问题，回答登 OD-D。
4. 设计第 8.2 节的项目组规则改动，canary 之后经负责人批准。
5. 三个月后（约 2027-03-11）就加封再问负责人（OD-D470）。

## 告知

本 PR 改共享页面 `README.md` 与 `progress/projects/koine-0.3.md`。照 [koine 交付计划](../../../plans/koine.md#任务行与执行)的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：根 README 的目录表多一行，规则不变，各项目正在写的记录不受影响。

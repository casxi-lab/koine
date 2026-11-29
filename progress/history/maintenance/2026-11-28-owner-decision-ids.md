---
kind: maintenance
date: 2026-11-28
resolves: [OD-D108, OD-D114]
---

# 2026-11-28：负责人决定项的编号放宽为 2–3 位数字（OD-D108）

- 日期/时区：2026-11-28（America/Los_Angeles）。
- 依据：负责人 2026-11-28 经提问的回答（OD-D108，见[负责人的决定](#负责人的决定)）。[文档元数据](../../../docs/governance/metadata.md) 首段要求：增改种类、键或枚举值时，在同一个 PR 中改规则页、模板、检查脚本与测试，并写一份维护记录；这次改的是“引用的写法”表中编号的写法，照同样的做法办理（OD-D108 所选的一项即如此），本记录即这一份。按负责人的决定，本 PR 作为维护项办理：不对应任何任务行，不占活动位，不计入任何任务的预算；不写 ADR。
- 执行：作者代理（1 名）在负责人本机的 worktree `worktrees/koine/od-ids`（分支 `koine/owner-decision-ids`，基点 main@`ca3ebd08`）中执行：`a638a20c` 为规则页、检查脚本与测试，`815ddec4` 为抽取器与测试，其后的提交为本记录与状态页。PR 编号与合并提交由协调会话补写，`prs`、`merges` 不另写。原始输出、对照脚本与数据包在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-02/od-ids/`（不入库，下称工件目录）。
- 工作状态：本分支的改动与作者一侧的检查已完成；复核 1 名（复核提交改正时另加 1 名核对）、负责人的批准与合并在后。合并之后 koine#739 与后续记录才合并。

## 问题

koine 的负责人决定编号已用到 OD-D107（OD-D100 起的几项还只在协调会话的工件目录与未合并的分支上），而[文档元数据](../../../docs/governance/metadata.md#引用的写法)“引用的写法”表把负责人决定项定为“`OD-`，可选的 `K`、`C`、`U`、`M` 或 `D`，2 位数字”（发现编号早已是 2–3 位），检查脚本与抽取器也都只认 2 位：

- check-docs：YAML 头的 `resolves` 写 OD-D100 起的编号时报“… is neither a finding nor an owner-decision ID”，ADR 的 `concludes` 报“… is not an owner-decision ID”。
- 抽取器：状态页“待负责人决定”与“已决定”两表中 OD-D100 起的行报 warning `od-bad-id`、不成为实体；这条 warning 不在登记表 `extractor-warnings.tsv` 中，作业 `extractor` 的门不过。正文中的三位编号整个读不出：两位之后紧跟数字，“后面不是数字”的边界不成立；跨过两位的区间只读出起点。
- 照题面，这挡住 koine#739（`koine/0.2/G00/T02` 的关闭）、`koine/0.2/G00/T01` 批 1 的记录与两份新计划变更。

## 负责人的决定

**OD-D108**（2026-11-28；协调会话“Koine 0.2 [25ce4c]”以问题工具问一题，题面与回答存档在工件目录的 `owner-answers.json`）：

- 题面（原文）：“koine 的负责人决定编号已用到 OD-D107，但规则页 metadata.md 的编号表把“负责人决定项”定为“OD-、可选字母、2 位数字”，检查脚本与抽取器共约 11 处都写死了 2 位（发现编号 DD-1xx 早已允许 3 位）。从 OD-D100 起检查报错、warning 门不过，挡住 G00/T02 的关闭（koine#739）、G00/T01 批 1 的记录与两份新计划变更。怎样处理？”
- 选项：(1) “另开维护 PR 放宽为 2–3 位 (Recommended)：不属任务、不计预算，写维护记录：metadata.md 编号表一格改为“2–3 位数字”（同发现编号），检查脚本与抽取器的正则与测试同改；作者 1 + 复核 1，经负责人批准后合并，合并之后再合 #739 与后续记录；各线不受影响”；(2) “计划变更并入 A00/T01 批 2”；(3) “先不动，暂停写这些记录”。
- 回答：选 (1)，即推荐项。
- 登在 [koine 0.2 状态](../../projects/koine-0.2.md#已决定)“已决定”子表的最后一行，写法照该表已有的行（决定日期、结论中的题面要点与另两项、记入链接本节）；这一行本身是三位编号的第一个实例。

**OD-D114**（2026-11-28，即 UTC 2026-11-29T03:0xZ；协调会话在复核、核对与检查通过、PR koine#743 开出之后以问题工具问一题，存档在工件目录的 `owner-answers-merge.json`）：批准合并本维护 PR，含作者定的 5 处（无字母的归档编号一并放宽、抽取器缓存版本 2→3、规则页例格加 OD-D108、记录写 `resolves`、冻结的样例副本不改）。选“批准合并，含作者定的 5 处 (Recommended)”，另两项为“批准，但不动无字母的归档编号”“先不合并”。

## 改动

| 位置 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#引用的写法)“引用的写法”表 | “负责人决定项”一行的写法由“2 位数字”改为“2–3 位数字”，例加 `OD-D108`；其余各格、别的行与各节不改 |
| `scripts/check_metadata.py` | `OWNER_DECISION`（`resolves` 与 `concludes` 的判定）由 `OD-[KCUMD]?\d{2}` 改为 `OD-[KCUMD]?\d{2,3}`，同 `FINDING`；两者都整串匹配（`fullmatch`），四位编号不认；常量上加一行注释 |
| `scripts/test_check_metadata.py` | `test_owner_decision_ids_take_two_or_three_digits`：`resolves` 接受两位与三位的 `OD-D`、`OD-K` 的两位、无字母的三位编号与一个发现编号，ADR 的 `concludes` 接受三位编号；拒绝四位编号、一位编号与字母不在表中的三位编号 |
| `atlas/extractor/sources/status.ts` | `OD_ID`（两张表的编号格）与 `OD_REFS`（“待负责人决定”导言中的编号与区间，两端）改为 `\d{2,3}`；`OD_REFS` 的注释加区间的三位例 |
| `atlas/extractor/timeline.ts` | `OD_ID`（历史版本页快照的编号格）改为 `\d{2,3}`；`TIMELINE_PARSER_VERSION` 由 2 改为 3：照该常量的注释，缓存的页快照对含三位编号的页含义变了，旧的缓存条目不再命中（CI 不带缓存；带缓存的运行换上本版本之后，第一次重新解析历史） |
| `atlas/extractor/main.ts` | `OD_ID`（从历史读删去的待决行）改为 `\d{2,3}` |
| `atlas/extractor/join.ts` | `OD_ID`（历史中的待决行与登记时间表）改为 `\d{2,3}`；`missingReason` 中无字母的归档编号（System 的待决登记）改为 `OD-\d{2,3}`，同规则页的“可选的字母”；诊断文字不改 |
| `atlas/extractor/sources/adrs.ts` | `OD_RE`（ADR 正文中结案的编号）与决策标题注中“…的结论”的匹配改为 `\d{2,3}` |
| `atlas/extractor/sources/records.ts` | `FINDING_ID` 中负责人决定项的一支（记录正文中的编号与区间）改为 `\d{2,3}` |
| `atlas/shared/ids.ts` | `RE_OD`（文本中的引用，站点与反向链接用）改为 `\d{2,3}` |
| `atlas/tests/` 五个文件 | 每处一个新用例（下节），`tests/records/records.test.ts` 另加一条区间展开的断言；`tests/status/status.test.ts` 中读真实仓库、断言实体编号形状的一行同改为三位（合并 koine#739 之后真实数据就有三位编号） |
| [koine 0.2 状态](../../projects/koine-0.2.md#已决定) | “已决定”加 OD-D108 一行，链接本记录；其他行不改 |

边界的写法都不变：抽取器各处原有的“后面不是数字”（`(?![0-9A-Za-z_])`、`NA`）或行首行尾锚定照旧，量词由 `{2}` 改为 `{2,3}` 之后，三位编号整个认出，四位编号在两种长度下后面都还是数字，不认。

**检索与核对过、不改的。** 检索命令与输出在工件目录的 `grep-rules.txt` 与 `grep-code.txt`（在 main@`ca3ebd08` 上）：

- 规则页与模板：`docs/governance/`、`templates/`、`CONTRIBUTING.md`、`AGENTS.md`、`README.md`、`plans/koine.md`、`plans/koine-0.2.md` 与 `tools/skills/` 中写到 OD 位数的只有上面这一格；`concludes` 与 `resolves` 两行和批次记录模板只说“负责人决定项”，不写位数；模板中没有 OD 编号。
- `scripts/check_metadata.py` 的 `CONCRETE`（模板中像具体值的写法）只判 `OD-`、可选的字母与第一个数字，不限位数；`scripts/check_krepi_stages.py` 只在说明文字中提到 OD-D90，不判 OD 编号；`check-docs.py` 与其余脚本没有 OD 的模式。
- `atlas/shared/model.ts` 中的 OD 只在注释与类型中；`timeline.ts` 的 `OD_PROJECT` 一处只取前缀字母；站点 `atlas/src/` 中只有 `views/lists/quality/model.ts` 的 `/^OD-\d+$/`（不限位数）；站点按编号排序的几处都比较数值（`views/lists/decisions/DecisionsView.tsx` 的 `numOf` 取编号末尾的数，`views/entity/related.ts` 的 `odNumber` 与 `views/overview/model.ts` 的 `openOwnerDecisions` 用 `numeric: true`），三位编号排在两位之后；端到端测试只用 `OD-K`、`OD-U` 的两位编号。站点不改，所以不跑端到端测试（共用判据 AT 的这一条只管改站点的 PR）。
- `atlas/tests/fixtures/lib/metadata.md` 是 `metadata.md` 在 koine `10790da4` 上的副本（测试文件页首写明），其中同一格照旧，不跟着改。
- koine#741 新加的 `scripts/parser_facts.py` 与 `atlas/ci/facts.ts`、`compare.ts` 不在本分支的基点上，本分支写作期间合入 main（`ce28fe04`）。照协调会话的核对，它们复用原有解析器、不另写 OD 的模式：`parser_facts.py` 取状态页两张待决表的首格，不判编号的形状；抽取器一侧只取 `OD_ID` 认得的行，本 PR 放宽之后，两边对三位编号的行相同。比较一步待协调会话把 main 合进本分支之后再核对。

## 测试

- **修复前失败。** 先写测试、后改代码，在改代码之前的树上运行（工件目录 `fail-before/`）：`scripts/test_check_metadata.py` 的新用例失败，报 3 条错误（`concludes` 的 OD-D104、`resolves` 的 OD-D104 与无字母的三位编号）；`atlas/` 的 10 个新用例都失败（`fail-before/atlas.txt`），改代码之后都通过（`pass-after/atlas-new.txt`）。
- **逐处。** 改好之后每次只把一处改回两位、其余照新，运行该处的新用例（工件目录 `scripts/isolate.py`，输出 `pass-after/isolate.txt`）：10 处各自失败，改回之后各自通过：

| 改回的一处 | 失败的用例 |
| --- | --- |
| `join.ts` 的 `OD_ID` | `join.test.ts`：历史中删去的三位待决行成为实体，登记时间表中的三位编号不计为归档行 |
| `join.ts` 的 `missingReason` | `join.test.ts`：无字母的三位编号是归档编号，四位编号不是 |
| `main.ts` 的 `OD_ID` | `timeline/registers.test.ts`：从删去前一版的页读出三位编号的待决行 |
| `adrs.ts` 的 `OD_RE` | `adrs.test.ts`：“对 … 作出结论”“由本 ADR 结案”“结案 …”中的三位编号，四位编号不读 |
| `adrs.ts` 的决策标题注 | `adrs.test.ts`：决策标题注“（… 的结论）”中的三位编号 |
| `records.ts` 的 `FINDING_ID` | `records.test.ts`：记录正文中跨过两位的区间与三位编号，四位编号不读 |
| `status.ts` 的 `OD_ID` | `status.test.ts`：两张表中的三位编号成为实体，四位编号报 `od-bad-id` |
| `status.ts` 的 `OD_REFS` | `status.test.ts`：导言中跨过两位的区间展开为三项 |
| `timeline.ts` 的 `OD_ID` | `timeline/registers.test.ts`：页快照取三位编号的行，四位编号报 `od-bad-id` |
| `shared/ids.ts` 的 `RE_OD` | `records.test.ts`：`scanRefs` 整个读出三位编号，四位与一位编号不读 |

- **全部测试**：见[检查](#检查)。

## 真实数据的前后对照

照共用判据 AT 与 `koine/0.2/A00/T01` 批 1 的做法，以 main@`ca3ebd08` 与本分支 `815ddec4` 的 `atlas/`（各以 `git archive` 导出到工件目录 `at/`，共用本 worktree 的 `node_modules`）各运行一次抽取器，`ATLAS_CACHE=off`，经 `heavy.sh --short`；比较脚本为工件目录 `scripts/compare.py`：

- **真实数据**：读推送程序的镜像（`CASXI_REPOS` 指向它，只读；koine `ca3ebd08`、krepi `27cd7100`、kalyx `b7949395`、kosmo `881cc3a4`、kyto `855423c0`，另五个仓库同读，前后相同）。两边各 98 个文件；`core.json` 只差生成时间，`manifest.json` 只差生成时间与 `core.json` 的摘要；实体 8,883、边 2,301、诊断 444，逐条相同，差异 0（`at/compare-real.txt`）。main 上没有三位编号，这正是预期。
- **加了一行的副本**：从镜像克隆 koine 到工件目录 `at/koine-od104`（停在 `ca3ebd08`），只在工作区给 `progress/projects/koine-0.2.md` 的“已决定”加一行 OD-D104（不提交、不入库），两边都以 `--worktree` 读它。差异只来自这一行被认出（`at/compare-od104.txt`、`at/od104-other-files.txt`）：本分支多一个实体 OD-D104（已决定，记入的链接为决定者）；少一条 warning `od-bad-id`（main 上这一行报它）；`backlinks.json` 多 OD-D104 一项（来自状态页这一行）；`search.json` 多 OD-D104 一条，另有 3 条的压缩文本换了几个词（搜索文本按全库的文档频率挑选，见 `atlas/extractor/search.ts`），`search-budget` 消息中的字节数随之多 163；边不变。

## 各线不受影响

- 只放宽、不收紧：两位编号在新的模式下照旧都认，检查脚本与抽取器对现有编号的判定不变。main@`ca3ebd08` 上各项目的负责人决定编号都是两位（krepi 至 `OD-K38`、kalyx 至 `OD-C06`、kosmo 至 `OD-U44`、kyto 至 `OD-M05`、koine 至 `OD-D98`），真实数据的前后对照差异为 0；其后 main 上新加的 OD-D99 与 OD-M06 也是两位。
- 规则页只改这一格的位数，不改编号的前缀、各线的编号方式与已有引用；其他项目的页与记录都不改。
- 四条线现在的编号离三位都还远；以后用到三位时，检查与抽取器已经认得，不必再改。

## 检查

在本记录的提交 `90c54a37` 上运行，重任务经 `heavy.sh --short`（工件目录 `checks-90c54a37/`；运行前后 `git status --porcelain` 都为空）：

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py` | PASS（`markdown=1200`、`anchors=7265`、`metadata=753`、`document_unreachable=0`），无警告；本记录 `resolves` 中的 OD-D108 与状态页的 OD-D108 一行都没有报错 |
| `git diff --check ca3ebd08 HEAD` | 无输出 |
| `scripts/` 的 9 个 `test_*.py`，照 `check.yml` 逐个运行 | 都 OK，共 364 个 |
| `atlas/` 的 `npm run typecheck` | 通过 |
| `atlas/` 的 `npx vitest run` | 空的 `CASXI_REPOS` 下 730 个通过、78 个跳过；推送程序的镜像下 806 个通过、2 个跳过（镜像的各仓库头前后相同） |
| `atlas/deploy` 的 `python3 -m unittest discover -s tests -t .` | 61 个 OK |
| `ci-extract --rev 90c54a379`（工件目录 `ci-90c54a37/`） | 实体 8,717、边 2,301；warning 6 条与登记表相符（未登记 0、过期 0、未定义 0），没有 `od-bad-id` |
| 数据包：`--worktree ..`，`ATLAS_CACHE=off`，读推送程序的镜像（工件目录 `data-90c54a37/`） | error 0，warning 只有 `search-budget`；`active-slot-mismatch` 0，`od-bad-id` 0；本记录、状态页与规则页都没有诊断；OD-D108 是已决定的实体，决定者为本记录，本记录的 `resolves` 为 OD-D108 |

本节由之后的提交填写，之后的提交只改本记录；最后一个提交上重跑的 check-docs、`git diff --check`、`ci-extract` 与数据包的读数写在 PR 正文。

## 审查

照 OD-D108，作者 1 + 复核 1，复核提交改正时另加 1 名核对，都是没有参与编写的代理。

1. 复核对准作者的 `a00a5ad8`，结论“改正之后通过”：意见 R1–R8；R1（“依据”一条把 `metadata.md` 首段的适用范围说宽了，改为照原文引述）、R2（各项目现行编号的读数钉到 main@`ca3ebd08`，补一句其后新加的 OD-D99、OD-M06 也是两位）改正于 `57fbddf5`，R3 改草稿；R4（在临时克隆中试合 main@`ce28fe04`：只有本页一处冲突，check-docs PASS，warning 门相符，`ci-compare` 19 项相同，`od-decided` 两边各 154 项、都含 OD-D99 与 OD-D108）、R5（旧抽取器对记录 `resolves` 中的三位编号另报 warning `join-dangling-ref`，与 `od-bad-id` 同源）、R6（各处 OD 字母类与边界的写法本 PR 之前就不一致，本 PR 只改位数）、R7（作者定的 5 处都同意）、R8（本 PR 自己的编号与合并提交不写进 YAML 头）不改。复核用 `git grep` 自己检索了 `scripts/`、`atlas/` 与规则页中判定或提取 OD 编号的各处（项目组工件目录 `koine-02/od-ids/review.md`）。
2. 核对对准 `57fbddf5`，结论“通过”，没有另加改正（`verify.md`）。
3. 协调会话（“Koine 0.2”）先用 Skill 工具调用 `koine-record`，核对三名代理都先调用了所列的 skill、读数与报告相符，补写本节，合入 main（`koine/0.2/A00/T01` 批 2 的比较门已在 main 上）后重跑检查与比较；照 OD-D108 经负责人批准后合并。

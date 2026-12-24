---
kind: adr
date: 2026-12-08
status: accepted
projects: [koine]
relations:
  - {type: revises, adr: ADR-0042, part: "决策 1、4、9、10"}
  - {type: reinterprets, adr: ADR-0042, part: "其余决策中的“检查脚本”"}
  - {type: revises, adr: ADR-0054, part: "决策 4"}
  - {type: implements, adr: ADR-0074, part: "决策 5"}
  - {type: applies, adr: ADR-0055, part: "决策 1、4、12"}
delivers: [koine/0.3/A01/T03#D3]
concludes: [OD-D314, OD-D318, OD-D332, OD-D334]
basis: [progress/history/koine/2026-12-08-a01-t03-start.md, progress/history/koine/2026-12-08-a01-t03-plan-change.md, progress/history/koine/2026-12-08-a01-t03-batch1.md, progress/history/koine/2026-12-08-a01-t03-dd261-plan-change.md]
---

# ADR-0086：koine 仓库根的 Python 检查退役，CI 只有一个作业

- 日期：2026-12-08（America/Los_Angeles）；负责人的决定作于 2026-12-08。
- 编号：0086。写作时 main（koine@`812274fb`，koine#1049 的合并）上最大的编号是 0085；origin 的分支与本机 koine 的本地分支、worktree 中都没有占用 0086 的 ADR 文件。`koine/0.3/A01/T03` 的开工记录为本 ADR 预写 0085，已由 koine#1036 取用，照批 1 记录顺延为 0086。开 PR 与合并之前由项目会话再查，先合并者取号；被占时本 ADR 顺延，同一 PR 替换全部引用。
- 状态：已采纳（经负责人批准后合并）。标“负责人已定”的直接来自依据中的回答，写明题号；标“规则推出”的由回答、任务行或所引的 ADR 推出；标“设计定，随本 ADR 审阅”的是写作时自定、没有单独提问的写法，负责人批准本 ADR 即接受，也可以逐条否决。
- 后续变更：2026-12-10 [ADR-0088](0088-koine-single-gate-review.md) 改变复核条件第 1 条的读法：“时限的 80%”照现行的 20 分钟（koine#1104，OD-D400、OD-D401）读，线为 960 s；该 ADR 是第 1 条的复核结论：单一作业与 20 分钟时限不变，再超过时由项目会话再问负责人（OD-D436）。正文不改。 2026-12-11 负责人 OD-D461（[计划变更](../../progress/history/koine/2026-12-11-merge-queue-plan-change.md)）：决策 4 的作业另在合并队列中运行（`merge_group`，读队列为 PR 建的合并提交，第一父为 main 的头或队列中排在前面的一项），作业名、runner 与时限不变；决策 5 的规则集加合并队列、关掉 strict，必过检查仍只有 `check`。正文不改。 2026-12-15 [ADR-0101](0101-koine-check-parallel-jobs.md)（OD-D567、OD-D572）修订决策 4：一个作业改为作业 `extractor`、vitest 4 片（每片一个作业）、`deploy` 与汇总作业 `check`（`needs` 其余全部作业，任一不为 success 即失败），各作业各设时限；“不按改动的路径跳过任何一步”改为：PR 与合并队列中改动全在 `progress/`、`plans/` 下时 vitest 与 `deploy` 不跑、读检出中这两处的测试文件另跑（该 ADR 决策 13）；都由 `koine/0.3/A04/T04` 实施；规则集仍只要求 `check`（决策 5 不变）；该 ADR 是复核条件第 1 条的复核结论；决策 10、11、13 中的“作业 `check`”“一个作业”“唯一的作业 `check` 通过”自同时起读作工作流 `check`，复核条件第 1 条的线为该 ADR 决策 7。正文不改。 2026-12-22 负责人 OD-D648（[维护记录](../../progress/history/maintenance/2026-12-22-od-d648-ci-only.md)）改变决策 6 的读法：“本机的提交前检查”所列的命令不再在本机跑，由 PR 上的 CI 跑，命令仍是同一组，留作复现用。正文不改。 2026-12-24 [ADR-0125](0125-koine-runner-four-cores.md) 是复核条件第 2 条（runner 的规格改变，2 核变 4 核）的复核结论：门与 runner 的标签不变。正文不改。
- 依据：回答文件在项目组工件目录 `doc-governance-2026-11-17/koine-03/`（不入库），时刻为 UTC；各题原文与另两项见开工记录与状态页“已决定”。
  1. [ADR-0074](0074-koine-data-layer.md) 决策 5（负责人依据 7 题“解析器”）：仓库根的检查改写为抽取器的诊断，CI 只剩一个门；冻结材料的检查改写或改为摘要锁定，在 S07 的 ADR 中定；同一 PR 修订 ADR-0042 决策 1、4、9、10 与 ADR-0054 决策 4，改 koine 交付计划两处。
  2. OD-D314（`owner-answers-od-d314.json`，SHA-256 `3fd24a711c61636e0ae638b2965f8e0f84864d228ef0105193b4f0c4d2580576`，08:22:03Z 之前）：第 2 题选“两者组合”，第 3 题选“实测后定时限”，都是推荐项。
  3. OD-D318（`owner-answers-od-d318.json`，SHA-256 `4e4e3616de0d7923788b06799e2917e6bbf3a1d4b1acfc5142f2d22a160d3aed`，09:23:15Z 之前）：第 1 题“锁 26 份”、第 2 题“都读测试合并提交”、第 3 题“只改排法，余量 +50%”、第 4 题“三批，余 1”、第 5 题“现在批准，合并前一刻写”，都是推荐项。
  4. OD-D332（`owner-answers-od-d331.json` 第 2 题，SHA-256 `2378df88e9d7acc0baa8dc817044ad4cf590f51e897e3a2d51038361924ceb3f`，18:52:54Z）：DD-261 选推荐项“并入 A01/T03 批 2”，所选项的说明为“在 cas.ts 钉住锁的 SHA-256（取开工记录里的值，自造库由参数注入）；批 2 的 ADR-0086 写明锁只经 ADR 增改”。
  5. OD-D334（`owner-answers-od-d333.json` 第 2 题，SHA-256 `61baaffe2f1f91e03e6bb3893a58e44a6e0e7ad53eee99025b9e566588b1e7cc`，21:41:19Z）：本 ADR 合并前怎样批准，选推荐项：复核 1 名，没有中级以上意见即合并，有中级以上意见时改后再问负责人（同 ADR-0085 的 OD-D320；另一项为审完再问负责人批准）。
  6. 四份去处表：[`a01-t00-port-map.tsv`](../../progress/data/koine-0.3/a01-t00-port-map.tsv)（138 行）、[`a01-t01-port-map.tsv`](../../progress/data/koine-0.3/a01-t01-port-map.tsv)（290 行）、[`a01-t02-port-map.tsv`](../../progress/data/koine-0.3/a01-t02-port-map.tsv)（126 行）与 [`a01-t03-port-map.tsv`](../../progress/data/koine-0.3/a01-t03-port-map.tsv)（117 行）。
- 关系：修订 [ADR-0042](0042-document-metadata.md) 决策 1、4、9、10 与 [ADR-0054](0054-koine-project.md) 决策 4；改变 [ADR-0042](0042-document-metadata.md) 其余决策中“检查脚本”的读法（决策 10）；落实 [ADR-0074](0074-koine-data-layer.md) 决策 5；把 [ADR-0055](0055-koine-document-categories-lifecycle.md) 决策 1、4、12 用到类别表与冻结的 CAS 材料（类别表在规则页、冻结材料的正文无人可改、迁移的例外）。前三份 ADR 的正文不改，页首“后续变更”一条的注记随本 PR 加入。
- 基线：koine@`fd15f730`（本批开批时的 main）；开工提交 koine@`507fe91f`。
- 公开性：本 ADR 与所改的页都在私有的 koine 仓库中；不改公开仓库。

## 背景

1. 0.3 之前 koine 的文档检查有两套：仓库根 `scripts/` 中的 Python 检查（入口 `check-docs.py`，YAML 头的检查要 `requirements.txt` 锁定的 PyYAML，装进各 worktree 自己的 `.venv`）与 `atlas/` 的抽取器；CI 有作业 `check` 与 `extractor` 两个，规则集 27544034 都要求。
2. `koine/0.3/A01/T00`–`koine/0.3/A01/T02` 把三组判定移进抽取器（三份去处表共 554 行）；开工提交上，行的 Python 名仍在原文件中的只剩 `check-docs.py` 的 6 行（开工记录 D2）。仍在运行的 Python 判定只有冻结的 CAS 材料的三个检查（`check_cas_records.py`、`check_cas_stages.py`、`check_cas_tracks.py`）。
3. 批 1（koine#1041）照 OD-D314 第 2 题与 OD-D318 第 1 题加了锁定与 cas 引用的诊断（本任务去处表 117 行）。复核发现锁本身不受核对（DD-261）：同一个 PR 改锁定文件、又改锁中的摘要，或删去锁后照当前文件重写，`frozen-digest` 就不报。
4. 单作业的时长：开工时的探测（koine#1020）中，抽取器与单元测试并行、单元测试分 3 片的整个作业最长 682 秒（[计划变更](../../progress/history/koine/2026-12-08-a01-t03-plan-change.md)）。

## 决策

### 退役与冻结材料

1. **仓库根的 Python 检查退役（负责人已定：依据 1；执行为规则推出）。** `scripts/` 下全部 8 个文件与 `requirements.txt` 删去；仓库根的文档检查都是 `atlas/` 抽取器的诊断，新的判定只写进抽取器。三组去处表的每一行都有去处：548 行在开工提交上已由所属任务取去，`check-docs.py` 中的 6 行（A01/T00 的 no 12，A01/T02 的 no 1、2、4、8、10）随删去；本任务去处表的 117 行由批 1 的诊断与锁定承接（逐行核对在本 PR 正文，批次记录引用）。`atlas/deploy` 的 Python 测试不在此列、照旧（任务行）。由 `koine/0.3/A01/T03` 批 2 实施，自其合并日的次日生效（DA）。
2. **冻结的 CAS 材料取两者组合（负责人已定：OD-D314 第 2 题、OD-D318 第 1 题）。** 三个检查读作定义的 17 份与被核对 cas 引用的 9 份归档页，以开工提交上的 SHA-256 清单（[`a01-t03-frozen-lock.tsv`](../../progress/data/koine-0.3/a01-t03-frozen-lock.tsv)，26 行）锁定，由诊断 `frozen-digest`（error）核对；现行页（`archive/`、`history`、`decisions` 之外）引用的 cas 编号必须有定义，改写为 `cas-ref-undefined`、`cas-range-invalid` 与 `cas-range-undefined`（error），定义从冻结文件读（批 1 实施）。与生命周期的 `doc-frozen-edited`、`doc-frozen-basis`（warning）并存：越过迁移的例外改一份锁定文件两者都报；只在例外之内改（链接的路径）、移动或删去时只有 `frozen-digest` 报（ADR-0055 决策 4、12）。
3. **锁与它钉住的 SHA-256 只随决策 ADR 改（负责人已定：OD-D332；常量与注入的写法为设计定，随本 ADR 审阅）。** 抽取器钉住锁文件本身的 SHA-256（`atlas/extractor/sources/cas.ts` 的常量 `FROZEN_LOCK_SHA256`，等于开工记录 `artifact_sha256` 中锁的一项）：锁缺失，或它的 SHA-256 与钉住的不同，`frozen-digest` 报 error，消息要求还原、写明冻结文件与锁都不改。所以同一个 PR 改锁定文件又改锁中的摘要、删去锁后照当前文件重写、删去或改动锁中的一行，都挡合并（DD-261）。增减锁定的文件、改锁或钉住的值，要一份决策 ADR，在同一 PR 中改锁、常量与测试。测试以环境变量 `ATLAS_FROZEN_LOCK_SHA256` 给自造的库钉它自己的值；CI 的入口 `ci-extract` 不传它，也不把环境中的它传给抽取器，所以门总按常量核对。

### 一个作业

4. **CI 只有一个作业 `check`（负责人已定：OD-D318 第 2 题；时限为 OD-D314 第 3 题与 OD-D318 第 3 题，排法与数值见计划变更）。** `.github/workflows/check.yml` 在目标为 main 的 PR 与推送到 main 的提交上运行，读 `github.sha`（PR 上为测试合并提交，第一父为 main 的头），不按改动的路径跳过任何一步：对本次改动的 `git diff --check`（PR 上为 PR 基点与 head 的合并基到第二父），`atlas/` 的 `npm ci`、类型检查与原生模块，抽取器与单元测试（vitest 分 3 片）并行，`atlas/deploy` 的测试。时限 18 分钟（开工读数最长 682 秒加 50%，上限 20 分钟）；本 PR 上的用时照计划变更的判法与 main 上重跑两次的基准比较（DD-237）。镜像的构建与发布仍由 `atlas-image.yml` 承担。
5. **规则集 27544034 只要求 `check`（负责人已定：OD-D318 第 5 题）。** 本 PR 审完、合并之前一刻由项目会话把必过检查改为只有 `check`，回读（`enforcement: active`、`bypass_actors: []`、必过检查只有 `check`）后合并，回读写入关闭记录。`pull_request` 的运行读测试合并提交中的工作流，开着的 PR 在本 PR 合并之后的下一次运行就是新的作业。
6. **本机的提交前检查与作业 `check` 同一组命令，不建 `.venv`（规则推出：决策 1、4；写法为设计定，随本 ADR 审阅）。** 每个 worktree 在 `atlas/` 中 `npm ci` 一次；文档的检查以 `npm run -s ci-extract -- --rev <提交> --work <新目录>` 读所给的提交，未提交的改动以 `--worktree` 数据包与查询命令核对；改 `atlas/` 或它读的规则页、工作流时另运行类型检查、原生模块与 `npx vitest run`，改 `atlas/deploy` 时运行它的测试；另运行 `git diff --check`。写法在 [CONTRIBUTING](../../CONTRIBUTING.md#提交前检查) “提交前检查”第 1 项（按单一的门重写，0.2 的 DD-153 随之消失），koine 的批内检查（[读法表](../governance/task-scoping.md#读法表) TS-10 koine 一格）即这一组。

### 修订

7. **ADR-0042 决策 1（规则推出：依据 1）。** “内容用 PyYAML 的安全加载解析”改为：内容由抽取器的解析层（`atlas/parse/frontmatter.ts`）按 YAML 1.2 读，结果必须是映射，重复的键是错误；不加引号的日期等读法照 [文档元数据](../governance/metadata.md#块的写法) 的“解析”一条。块的写法、`kind` 与字段表不变。
8. **ADR-0042 决策 4（规则推出：依据 1）。** 锁定 PyYAML 一条废止：`requirements.txt` 删去，worktree 不建 `.venv`；YAML 的解析包是 `atlas/` 的依赖，版本与完整性哈希由 `atlas/package-lock.json` 锁定、`npm ci` 安装，升级时锁文件与 `atlas/` 的测试在同一个 PR 中改。
9. **ADR-0042 决策 9（规则推出：依据 1）。** “check-docs 先去掉 YAML 头”改为：抽取器的标题计数、数学式、链接、表宽与编号引用都只读 YAML 头之后的正文，行号照文件；ADR-0008、ADR-0009 与 0008 的历史入口的规定、行尾空格的检查覆盖 YAML 头，都照旧，由抽取器判定。
10. **ADR-0042 决策 10（规则推出：依据 1）。** YAML 头的检查由 `scripts/check_metadata.py` 改为抽取器的诊断（`atlas/extractor/sources/front-matter.ts`，`koine/0.3/A01/T00` 移植），测试在 `atlas/tests/records/` 与 `atlas/tests/lib/metadata.test.ts`，在作业 `check` 中运行；核对的各项不变。ADR-0042 其余决策（如决策 5）与现行规则页中泛称的“检查脚本”，自本 ADR 起读作抽取器的诊断与它的测试；ADR-0042 的正文不改。
11. **ADR-0054 决策 4（规则推出：依据 1）。** CI 的起步（规则集上运行 check-docs、`git diff --check` 与检查脚本测试的必过检查，先不含抽取器）由决策 4、5 的一个作业 `check` 取代：含抽取器，不再运行 check-docs 与检查脚本的测试。决策 4 中 ADR-0042 两条复核条件的结论与 YAML 规则的归属不变。
12. **koine 交付计划两处（规则推出：依据 1 与任务行）。** [koine 交付计划](../../plans/koine.md#仓库与工具) “仓库与工具”一表仓库根一行不再列 `scripts/` 与 PyYAML，写明文档的检查都是抽取器的诊断；“检查的唯一来源”一条改为规则的文字只在 `docs/governance/` 的规则页、判定只在抽取器，规则与它的诊断、测试在同一个 PR 中改。

### 说法与读法

13. **其余说法照去处清单改（规则推出：任务行 D4；类别表一行为设计定，随本 ADR 审阅）。** [`a01-t03-d4.tsv`](../../progress/data/koine-0.3/a01-t03-d4.tsv) 74 处中改写 51、删去 4，不改的 19 处照该行 `note`（移植出处、历史事实与点名本任务的计划）。[类别表](../governance/documents.md#类别表) 删去 `check` 一行：它的路径规则（`scripts/*.py`、`tests/*.py`）不再命中文件；类别表以规则页为唯一之家（ADR-0055 决策 1），该决策中的统计表是当时的数目，正文不改。清单之外，规则页上写“作业 `extractor`”的四处（`koine@812274fb:docs/governance/documents.md:8`、`koine@812274fb:docs/governance/documents.md:142`、`koine@812274fb:docs/governance/metadata.md:46` 与 `koine@812274fb:docs/governance/metadata.md:56`）在本 PR 改为作业 `check` 中的抽取器一步；0.3 阶段计划共用判据 DA 的“作业 `check` 与 `extractor` 通过”，自本 ADR 起读作唯一的作业 `check` 通过（读法同开工记录 D3）。
14. **告知四个项目（规则推出：DA 第 3 条与开工记录 D3）。** 退役只改 koine 提交前检查的命令，不改其他项目的写法，所以只告知、不征询：合并之前由项目会话告知 krepi、kalyx、kosmo 与 kyto 的项目会话，新的 koine worktree 不建 `.venv`，提交前检查的命令改为决策 6 的一组，各项目自己仓库的检查与 koine 页上它们的写法不变。

## 不采纳的方案

- OD-D314 第 2 题的“只做摘要锁定”（现行页的 cas 引用不再核对）与“全部改写为诊断”（冻结的内容不再改，却要维护整套判定）；第 3 题的“保留 10 分钟”与“直接定 20 分钟”。
- OD-D318 第 1 题的“只锁 17 份定义”与“锁归档目录 48 份”；第 2 题的“head 跑测试，另取合并提交”与“都读 PR head”；第 3 题的“另拆最慢的两三个文件”与“只并行不分片”；第 5 题的“届时再问”与“批 2 暂留 extractor 作业”。理由见各题所选项与另两项的说明（开工记录与状态页“已决定”）。
- OD-D332 的“改归门的任务”（声明了摘要的数据文件在记录合入之后再改动即报）与“只登记，暂不改”。
- 钉住的值从开工记录的 `artifact_sha256` 读（设计定，随本 ADR 审阅）：记录与锁可以在同一个 PR 中一起改，挡不住 DD-261 的两种改法；常量在代码中，改它要改 `atlas/`，测试核对它等于开工记录中的值。

## 未改变的事项

- `doc-frozen-edited`、`doc-frozen-basis` 与它们的登记（`extractor-warnings.tsv`）、冻结清单、迁移的例外（ADR-0055）。
- `atlas/deploy` 的 Python 测试；镜像的工作流 `atlas-image.yml`；kamp、krino、kyklo 的提交钩子（任务行“不含”）；新规格的门（目标全集 0.3 的 S11）。
- 历史记录与 ADR 中提到 `scripts/`、check-docs 与 `.venv` 的文字（不改写）；阶段计划与状态页中这类登记与历史。

## 后果与取舍

- 收益：一个解析器、一个门，本机与 CI 同一组命令；不再有 Python 环境与 PyYAML 的哈希要维护；锁本身受核对，冻结的 CAS 材料与锁只能经 ADR 改。
- 代价：每个 PR 都跑完整的单元测试，只改文档的 PR 也要等约 9–11 分钟；单作业的时长随测试增长，时限只有 18 分钟、上限 20 分钟；增减冻结的 CAS 材料要写 ADR；规则集写入到本 PR 合并之间合并的 PR 不经过作业 `extractor`（OD-D318 第 5 题所选项的代价）。

## 复核条件

- 作业 `check` 在 main 上的用时超过时限的 80%，或 DD-237 的判法超线。
- runner 的规格改变（核数、架构），或 GitHub 改变 `pull_request` 运行读测试合并提交的做法。
- 要增减冻结的 CAS 材料，或冻结材料迁移、退役（决策 3）。
- 新规格的门（S11）要另设作业。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

本 ADR 随 `koine/0.3/A01/T03` 批 2 的 PR 合入，同一 PR：`scripts/` 与 `requirements.txt` 的删去、单作业的工作流、`cas.ts` 钉住锁的 SHA-256 与用例（DD-261 的 [计划变更](../../progress/history/koine/2026-12-08-a01-t03-dd261-plan-change.md)）、D4 的各处说法、三份 ADR 的注记与 koine 交付计划两处。该 PR 是本任务第 2 个 `atlas/` 的 PR，计入任务预算（M，≤3）。元数据规则要求的维护记录由批 2 的批次记录承担。合并之前由 1 名未参与编写的代理审查（OD-D334），项目会话写规则集并告知四个项目（决策 5、14）；合并之后的规则集回读、main 上下一次 push 的运行与 `skills-live` 的快进由关闭一批做。

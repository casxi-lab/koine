---
kind: adr
date: 2026-12-15
status: accepted
projects: [koine]
relations:
  - {type: revises, adr: ADR-0086, part: "决策 4 的一个作业、抽取器与 3 片单元测试并行的排法与时限，及“不按改动的路径跳过任何一步”"}
  - {type: applies, adr: ADR-0086, part: "复核条件第 1 条：作业 check 的用时超过复核线，结论为拆成并行作业"}
  - {type: reinterprets, adr: ADR-0086, part: "决策 10、11 中的“作业 check”“一个作业 check”，决策 13 所定 DA 的“唯一的作业 check 通过”，复核条件第 1 条的线"}
  - {type: partially-supersedes, adr: ADR-0088, part: "决策 1–3：维持单一作业、时限 20 分钟与复核线 960 s"}
  - {type: applies, adr: ADR-0088, part: "决策 4：超过 960 s 时由项目会话再问负责人，本 ADR 记所选的拆作业"}
  - {type: reinterprets, adr: ADR-0098, part: "决策 6 中“CI 的作业 check”：读作运行用到 PostgreSQL 的测试的各作业"}
concludes: [OD-D567, OD-D569, OD-D572, OD-D573]
basis: [progress/history/koine/2026-12-15-a04-t04-plan-change.md, progress/history/koine/2026-12-15-a05-t05-start.md]
---

# ADR-0101：koine 的作业 check 拆成并行作业，规则集仍只要求汇总作业 check

- 日期：2026-12-15（America/Los_Angeles）；负责人的决定作于 2026-12-15。
- 编号：0101。写作时取 0100（main koine@`c07f5268` 上最大为 0099）；kyto 的 koine#1288 同取 0100、先合并（koine@`7a10f1f6`），照先合并者取号，本 ADR 在合并之前顺延为 0101，同一 PR 替换全部引用；改正 1 时 main（koine@`7a10f1f6`）上最大为 0100，origin 的分支与开着的 PR 中没有别的 0101（2026-12-16T01:35Z 查）；合并之前由项目会话再查一次，被占时依次顺延。
- 状态：已采纳（负责人 2026-12-15 以 OD-D569 批准，依据 5；同日以 OD-D572 把决策 13 并进本 ADR、以 OD-D573 定读检出的子进程用例改读夹具，依据 6；经负责人批准后合并）。标“负责人已定”的各条直接来自 OD-D567、OD-D572 或 OD-D573；标“规则推出”的由这几项、现行规则或先例推出，所依的写在标签里；标“设计定”的是写作或照复核 1 改正时自定、没有单独提问的写法，负责人以 OD-D569 照复核 1 的意见一并接受（依据 5；清单在本 PR 正文）；决策 13 中的设计定写于 OD-D569 之后，负责人以不登号的回答 T0302Z 照改正 2 一并接受（依据 6；清单在本 PR 正文，改正 3 照核对 2 收紧的几处在清单中标出）。
- 后续变更：2026-12-19 负责人 OD-D612、OD-D614（[维护记录](../../progress/history/maintenance/2026-12-19-atlas-test-shards-od-d608.md)）与 2026-12-22 负责人 OD-D646（[维护记录](../../progress/history/maintenance/2026-12-22-od-d646-od-d647.md)）收窄决策 7 的“由项目会话再问负责人”：vitest 各片与 `extractor` 引起的超线，由项目会话照 `atlas/README.md`（The workflow check、Unit test shards 两节）处理、不另问；其中提时限照决策 6 的公式，取 main 最近两次完整推送运行，至多 20 分钟。其他作业的超线、分片数与 20 分钟仍不够的，照旧问负责人。`extractor` 的时限随之为 11 分钟（其后照同一做法再提，现行值以 `.github/workflows/check.yml` 为准）。正文不改。 2026-12-22 负责人 OD-D648（[维护记录](../../progress/history/maintenance/2026-12-22-od-d648-ci-only.md)）改变决策 9 的读法：这组命令不再在本机跑，由 PR 上的 CI 跑，留作复现用。正文不改。 2026-12-24 [ADR-0121](0121-koine-public.md) 改变“公开性”一条与背景 4 的读法：koine 自 2026-12-23 起是公开仓库，标准托管 runner 的分钟不再计费；作业的拆法与时限不因此改，runner 规格的复核由 `koine/0.4/A05/T05` 写结论。正文不改。 同日 [ADR-0125](0125-koine-runner-four-cores.md) 是复核条件第 2 条（runner 的规格改变，2 核变 4 核）的复核结论：片数与各时限不变；修订决策 4 中刷新用时表时各文件用时的取法（改由 vitest 逐份报出），并改变 2026-12-19 一条所说的登记地方（不再在 DD-391 补记）与“表帮不上忙”条件的算法。正文不改。
- 依据：下文 `art:` 指项目组工件目录中的 `doc-governance-2026-11-17/koine-03/`（不入库）；时刻为 UTC。
  1. OD-D567（`art:owner-answers-koine-20261215T2233Z.json`，SHA-256 `953d6a0b4b696c606f6277ba2b1492c0472c224760a4692c88fc7c78854c6d78`，`answered_before` 22:33:12Z）：负责人问 `check` 为什么要 15 分钟以上、能不能拆成并行作业；项目会话以问题工具问一题，选推荐项“先探测，再写 ADR”，所选项的说明为“开一个不合并的探测 PR：抽取器、vitest 各片、deploy 测试各自一个作业，加汇总作业 check；在 runner 上实测用时与 runner 分钟数，据此写 ADR（改 ADR-0086 决策 4）交你批，批了再由一个 S 级任务改”（另两项为“改用更大的 runner”“维持现状”）。题面的读数：runner `ubuntu-24.04-arm`、`nproc` 2；三次 PR 运行抽取器 674–827 s、vitest 3 片 788–940 s、deploy 51–53 s、作业 901–1,012 s（三份作业日志存 `art:ci-timing/`）；main 上 push 运行 49659740134 1,005 s、49639186356 999 s、49631405405 944 s、49631137753 1,041 s、49528339522 782 s；ADR-0086 复核条件第 1 条照 ADR-0088 读为 960 s，已超过，照 OD-D436 由项目会话再问，本题即是。
  2. 探测：分支 `koine/probe-check-split`（基点 koine@`83bfa590`，草稿 koine#1284，不合并）上三个提交 `3c8352ec`（c1：抽取器、vitest 3 片与 deploy 各一个作业，加汇总作业 `check`）、`dca34aef`（c2：vitest 改为 4 片）、`d57e6ce6`（c3：c2 上 vitest 与 deploy 的检出改为 depth 1），各跑两次（a1、a2），由 `art:check-split-probe/read-run.sh`（只用 GET）读出六份读数 `art:check-split-probe/run-c{1,2,3}-a{1,2}.txt`，SHA-256 依次为 `358cf873da95b625f5dc1d2a8a363d2a87072b83c352b0ec730458402b7b1d58`、`40953b9a88967ef711ae358463713e062faed3c8777d6ad2af66727e46516f7f`、`d040a80c34fa434223e9636873f1cd544d227022dcda3467c5608437562db028`、`b4506806ebf124666be84d71cc095c90cbe91c195195cb67c0c157fb0c81e490`、`a6f036c6b6306366bd4d932eb44fe52ad73b75e9565cae80d13b53a07bc5f046`、`e4d5bbd461ec6914ceaee306791c55ed0d7a8c9375031c98fdf7dbe348b0d0f0`；探测的设计与预估在 `art:check-split-probe/report.md`（SHA-256 `8c15e1975a214e3426846751de9e88190a46f9aeae4ecafcfec4a6973b837d3a`）。
  3. [ADR-0088](0088-koine-single-gate-review.md) 决策 4（OD-D436）：超过 960 s 时另问，届时的选项是加片、拆作业或换更大的 runner。
  4. `koine/0.3/A05/T05` 的[开工记录](../../progress/history/koine/2026-12-15-a05-t05-start.md)（koine#1281）：批 1 在作业 `check` 中加 PostgreSQL 17 的 service 容器与驱动的安装，把 `atlas/deploy` 的测试移进并行的一段，head 上任一次超过 1,140 s 先在该 PR 内调。
  5. OD-D569–OD-D571（`art:owner-answers-koine-20261216T0125Z.json`，SHA-256 `ac16efd84c211f80457a07315e2183dac4373420520ff6e6d5ac265291309310`，`answered_before` 2026-12-16T01:25:57Z）：复核 1 之后项目会话以问题工具问三题，都选推荐项：OD-D569（第 1 题）“批准，改正后合并”，批准本 ADR 与计划变更，照复核改正（顺延为 0101、复核的中级意见与采纳的低级意见）并照另两题改，设计定清单照复核意见接受，核对 1 与 CI 都过、合并前再告知各项目之后由项目会话合并（另两项为“批准，改完先给我看”“不批准，维持单作业”）；OD-D570（第 2 题，`koine/0.3/A04/T04` 的 D4 停止线固定为 432 s）与 OD-D571（第 3 题，`koine/0.3/A04/T05` 的首载为搜索时才加载）改计划，记入计划变更记录，不改本 ADR 的决策。
  6. OD-D572（`art:owner-answers-koine-20261216T0216Z.json`，SHA-256 `58af02ce89db13d010fd980b11a634297e42bba20fd0d84311d3dbb7928cf3fa`，`answered_before` 2026-12-16T02:16:00Z）：负责人问纯记录的 PR 为什么也要跑 vitest；项目会话以问题工具问一题，题面为“PR 改动全在 progress/、plans/ 下时，vitest 的步骤直接成功退出（抽取器、diff-check 照跑；碰到 docs/governance/、atlas/、.github/、citations-known.tsv 就照常跑全量）”；负责人先选推荐项“koine#1290 合并后另做”（同目录 `owner-answers-koine-20261216T0212Z.json`，SHA-256 `8d20dce093ba6949af12ecdbea184c8936018dcde695aa4927beb2e19303b337`，留作原始回答），随即更正为“现在并进 koine#1290”（另一项为“维持现状”）。题面称 main 上 166 个测试文件没有一个读这两处，实有两类读者：
     - 5 个测试文件直接读检出中这两处的实物：写决策 13 时复核查出（`art:od-d567-d568/fix2/`：清单 `test-reads.tsv`，SHA-256 `4c4dc6bfb9344f48d53effd0a68962c6db3353bba68a4acff75d645e4c184353`；静态扫描 `scan-tests.py` 与动态追踪 `trace/`，在 koine@`8e623411` 与 `33fe55e7` 上各跑一次，本机没有原生模块与 PostgreSQL，按它们门控的用例被跳过）。
     - `atlas/tests/ledger/test-service.test.ts` 的 3 个用例（`--reconcile` 一例，r12 的“默认起法五行”与“只起 koine”两例）经子进程 `atlas/ledger/test-service.ts` 把检出的总览、各项目当前阶段页与计划拷进临时 koine 再读：核对 2 以静态审读报出，改正 3 之前项目会话所开的读者追踪在 main koine@`c100e3d5` 上以两种查法确认（`art:od-d567-d568/fix3-trace/result.json`，SHA-256 `04540e9d69c1620f09f39967889e8674cea78fbd3949efeb5a8b504e590c8354`）：全量 vitest 与 `atlas/deploy` 测试的动态追踪（环境照 CI：原生模块、PostgreSQL 与驱动都在，`LEDGER_NATIVE_REQUIRED=1`，含子进程、git、拷贝与 stdin；只有要 sudo 的 1 例没有运行，静态审读它不碰检出），与从锚到检出根的非测试模块一侧的静态审读；两者在 5 个文件之外都只查出这 3 例，其余都不读，`atlas/deploy/tests` 不读。`koine/0.3/A04/T04` 把这 3 例改为读夹具（决策 13）。
     - 更正与回答：项目会话把题面的更正报负责人，两次以问题工具问：T0302Z（`art:owner-answers-koine-20261216T0302Z.json`，SHA-256 `07c840b60cd9fbebec4f2eaf73fff3600abd741706d07dc184946e6c526d3390`，`answered_before` 2026-12-16T03:02:22Z；落实方式与设计定清单的确认，不登号）选推荐项“照决策 13 继续”，保留白名单、另跑读白名单的 5 个文件，设计定各处照改正 2 接受（另两项为“改完先给我看”“撤回 OD-D572”）；OD-D573（`art:owner-answers-koine-20261216T0354Z.json`，SHA-256 `aa5a95f97d54de04fcdd8c0531fb9ea6134b6a670ad63c5330eb07382582a6cb`，`answered_before` 2026-12-16T03:54:34Z）问 test-service 的 3 例怎样处理，选推荐项“改为读夹具”：由 `koine/0.3/A04/T04` 的同一个 PR 给 `test-service.ts` 加 `--seed`，这 3 例改从测试夹具取种子，断言不变，`vitest-checkout` 仍只跑 5 个文件（另两项为“小作业也跑这个文件”“撤回 OD-D572”）。
     - 运行构成：`art:od-d567-d568/fix2/runs/`（2026-12-01 以来合入 main 的 493 个 PR 中只改这两处的 331 个，截止 2026-12-14 的最近 200 次 PR 运行（自 2026-12-12T06:14Z 起）中 114 次）。
- 关系：修订 [ADR-0086](0086-koine-single-gate.md) 决策 4 的一个作业、并行的排法与时限，以及“不按改动的路径跳过任何一步”（决策 13），并把 ADR-0086 复核条件第 1 条用到这次复核、作出结论；部分取代 [ADR-0088](0088-koine-single-gate-review.md) 决策 1–3，并把 ADR-0088 决策 4 用到这次再问、记下结果；改变 ADR-0086 决策 10、11、13 中“作业 `check`”“一个作业”“唯一的作业 `check`”的读法与复核条件第 1 条的线（决策 7、10）；改变 [ADR-0098](0098-koine-ledger-postgresql.md) 决策 6 中“CI 的作业 `check`”的读法（决策 5）。三份 ADR 的正文不改，页首“后续变更”一条的注记随本 PR 加入，ADR-0088 的 `status` 改为 `partially-superseded`。
- 基线：koine@`a87e15ff`；探测的分支见依据 2。不改 `.github/` 与 `atlas/`（由 `koine/0.3/A04/T04` 改）。
- 公开性：本 ADR 与所改的页都在私有的 koine 仓库中；不改公开仓库。

## 背景

1. [ADR-0086](0086-koine-single-gate.md) 决策 4 把 CI 并成一个作业 `check`：抽取器与 vitest 3 片四个进程在后台同时运行，之后是 `atlas/deploy` 的测试；[ADR-0088](0088-koine-single-gate-review.md) 维持单一作业与 20 分钟时限，复核线读作 960 s，再超过时另问（依据 3）。规则集 27544034 只要求 `check`（ADR-0086 决策 5；必过检查的 `context` 为 `check`、`integration_id` 15368，2026-12-15T23:56Z 以 GET 回读），合并队列照 OD-D461（`max_entries_to_build` 3、`check_response_timeout_minutes` 30）。
2. 现状：main 上五次 push 运行中三次超过 960 s（依据 1）。runner 只有 2 个核，四个进程挤在上面：抽取器在争用下 674–827 s，单独运行时（下表的作业 `extractor`）286–326 s。
3. 探测的读数（依据 2；作业秒数为 job 的 `started_at` 到 `completed_at`，墙钟为第一个作业开始到 `check` 结束，计费分钟为各作业向上取整到分钟之和）：

   | 方案 | 墙钟（a1 / a2） | runner 秒数 | 计费分钟 | 最长的作业 |
   | --- | --- | --- | --- | --- |
   | 现行：单作业 | 同作业：PR 901–1,012 s，main 782–1,041 s | 同作业 | 14–18（多为 17） | —（并行一步等最慢的一片） |
   | c1：3 片 | 458 / 431 s | 1,455 / 1,575 | 28 / 30 | vitest 3/3（449 / 422 s） |
   | c2：4 片 | 353 / 335 s | 1,527 / 1,469 | 29 / 28 | vitest 4/4 344 s / `extractor` 326 s |
   | c3：4 片，vitest 与 deploy 检出 depth 1 | 317 / 350 s | 1,508 / 1,615 | 29 / 30 | vitest 3/4（308 / 341 s） |

   六次中作业 `extractor` 286–326 s、`deploy` 59–66 s、汇总作业 `check` 3–4 s；4 片时各片 207–344 s，每次运行中最慢一片与 4 片平均之比 1.07–1.19；检出一步 depth 0 为 4–6 s、depth 1 为 2–4 s；排队 4–5 s。六次都 success。
4. koine 是私有仓库，托管 runner 的分钟计费；用量的口径是 [koine 交付计划](../../plans/koine.md#仓库与工具)“私有仓库的用量”一条（目标全集 K05，`koine/0.3/G01/T00`）：每个阶段门按仓库与 SKU 读一次组织账单的 Actions 分钟。
5. `koine/0.3/A05/T05` 正在写批 1，要在作业 `check` 里加 PostgreSQL 的 service 容器（依据 4）。
6. ADR-0086 决策 4 定作业 `check` 不按改动的路径跳过任何一步；只改 `progress/`、`plans/` 的 PR 约占 PR 运行的 57%、合入 main 的 PR 的 67%（依据 6），每次也照付全部 vitest 与 `deploy`。

## 决策

### 作业的划分

1. **拆成四类作业（负责人已定：OD-D567 所选项的拆法；片数为设计定，见决策 4）。** `.github/workflows/check.yml` 的作业：
   - `extractor`：检出、对本次改动的 `git diff --check`、装 Node.js、`npm ci`、类型检查与抽取器（`npm run -s ci-extract -- --rev "$GITHUB_SHA" --work …`，命令不变）；不装 Python、不编译原生模块（抽取器的入口不载入它们，依据 2 的报告）。
   - `vitest`：4 片，每片一个作业（matrix，作业名 `vitest <i>/4`，`fail-fast: false`，一片失败时其余照常跑完）；各片检出、装 Python 与 Node.js、`npm ci`、原生模块，运行 `npx vitest run --reporter=verbose --shard=<i>/4`，环境变量 `LEDGER_NATIVE_REQUIRED`、`LEDGER_PEER_SUDO` 照现行。
   - `deploy`：检出、装 Python，在 `atlas/deploy` 运行 `python3 -m unittest discover -s tests -t .`。
   - 汇总作业 `check`（决策 2）。
   - 另有判定作业 `changes` 与作业 `vitest-checkout`（决策 13）。

   `on:`（含 `merge_group`）、concurrency、`defaults`、runner `ubuntu-24.04-arm`、`permissions: contents: read`、作业级的 `PYTHONDONTWRITEBYTECODE` 与 action 按完整提交 SHA 的钉住都照现行；干活的作业各保留计时的函数与“各段的秒数”一步。
2. **汇总作业 `check`，规则集与合并队列不改（负责人已定：OD-D567 的“加汇总作业 check”；判定的写法为规则推出：GitHub 把跳过的必过检查当作通过）。** 作业 id 与名字都是 `check`，`needs` 列出其余全部作业，`if: ${{ always() }}`，`permissions: {}`，不检出；只有一步，读 `needs` 中每个作业的 `result`，有一个不是 `success`（失败、取消或跳过）就以非 0 结束（只改 `progress/`、`plans/` 的运行中的例外与全量运行中 `vitest-checkout` 的跳过，见决策 13）。不写 `always()` 时，前面的作业一失败汇总作业就被跳过，跳过的 `check` 会让规则集放行。规则集 27544034 的必过检查仍只有 `check`（ADR-0086 决策 5），合并队列的参数（OD-D461）不改；其余作业在 PR 上显示为检查，不是必过检查。一个单元测试读入库的工作流，核对汇总作业的 `needs` 含其余每个作业、`if` 为 `always()`，以后加作业忘了写进 `needs` 时它失败（设计定；随决策 13 扩展）。
3. **检出照现行，都取全部历史（设计定，照读数）。** c3 与 c2 的墙钟（317 / 350 s 对 353 / 335 s）与 runner 秒数（1,508 / 1,615 对 1,527 / 1,469）之差都在同一提交两次运行的差之内，depth 1 每个作业只省 1–3 s；四类作业都照现行 `fetch-depth: 0`，`extractor` 本来就要第一父链、合并基与 `origin/ledger`，其余照它，不为几秒钟引入两种检出。
4. **vitest 4 片，不设 `--maxWorkers`，用时表按单独作业重测（设计定，照读数）。** 4 片比 3 片墙钟短约 80–120 s，runner 秒数与计费分钟在同一范围（表 3）；4 片时最慢一片（344 / 341 s）已与 `extractor`（286–326 s）相近，重测平衡之后关键路径约为 `extractor`，再加片墙钟降不到它之下，每片却多约 20 s 的 runner 秒数与 1 个计费分钟。`--maxWorkers` 照 vitest 的默认（2 核时每片 1 个 worker）：用时表的刷新办法按每片一个 worker 依次结束的结果行算各文件的用时（`atlas/README.md` 的 Unit test shards 一节），两个 worker 未经探测。分片的两条规则（`atlas/ci/test-shards.ts`，片数 n 照用）不改；用时表 `atlas/ci/test-shards.tsv` 是在四进程争用下量的（`koine/0.3/A04/T02`），改为从各片单独一个作业的运行重测：整表替换，取一次测试全部通过的完整运行，从各 vitest 作业“单元测试（第 i 片，共 4 片）”一步的日志读（不再有 `[vitest <i>/3]` 的前缀）；实施的 PR 上 main 还没有新结构，取该 PR 自身的一次运行，此后照旧取 main 上的运行。重测之后两次运行中，每次最慢一片与 4 片平均之比不超过 1.15（同 OD-D407）。

### PostgreSQL 的 service 容器

5. **装在 `deploy` 与 vitest 各片（规则推出：ADR-0098 决策 6、OD-D562；装在哪几个作业为设计定）。** 用到 PostgreSQL 的是 `atlas/deploy` 的测试与起本地服务端的 vitest 用例；后者落在哪一片由用时表与散列规则定，所以每片都装，不为它另把文件钉在某一片（那要改分片规则）；`extractor` 与 `check` 不装。容器的镜像摘要、环境变量与驱动的 `--require-hashes` 安装照 `koine/0.3/A05/T05` 所定；ADR-0098 决策 6 中“CI 的作业 `check`”自 `koine/0.3/A04/T04` 合并起读作这几个作业。代价是容器每次运行起 5 个而不是 1 个，读数由 `koine/0.3/A04/T04` 量。次序：推荐 `koine/0.3/A05/T05` 批 1 先合并（它在单一作业上装好），`koine/0.3/A04/T04` 再把容器与驱动移进这几个作业；反过来时，`koine/0.3/A05/T05` 照本条在这几个作业中加，它的任务行与开工记录不改。

### 时限与复核线

6. **每个作业各设时限（规则推出：OD-D314 第 3 题、OD-D318 第 3 题“实测后定、余量 +50%”与 20 分钟的上限；下限 5 分钟为设计定）。** 每个作业的 `timeout-minutes` 取 `koine/0.3/A04/T04` 两次读数中该作业较长的一次乘 1.5、向上取整到分钟，不少于 5、不超过 20。照探测 c2、c3 的最大值估：`extractor` 326 s → 9 分钟，vitest 各片 344 s → 9 分钟，`deploy` 66 s 与 `check` 4 s → 5 分钟；终值由该任务的两次读数定（PostgreSQL 先装好时含它）。
7. **新的复核线（规则推出：ADR-0088 决策 3 的 80% 读法；以汇总的墙钟计为设计定）。** main 上一次 push 运行中，汇总的墙钟（第一个作业的 `started_at` 到 `check` 的 `completed_at`，即依据 2 读数脚本的“墙钟”）超过各作业时限中最大者的 80%（照决策 6 的估值为 9 分钟的 80%，即 432 s），或某个作业的用时超过它自己时限的 80%，即超线；一次即算，由项目会话再问负责人（同 ADR-0088 决策 4），届时的选项（加片、调整划分、更大的 runner、提时限）不预定。自 `koine/0.3/A04/T04` 合并起取代 ADR-0088 决策 3 的 960 s；此前 960 s 照旧，已超过的这一次由 OD-D567 回答。

### 代价、本机与告知

8. **代价（规则推出：表 3 与背景 4）。** 每次运行的 runner 秒数由 782–1,041（PR 901–1,012、main 782–1,041）增到 1,455–1,615，约为现行的 1.5–1.6 倍；计费分钟由 14–18（多为 17）增到 28–30（7 个作业各向上取整，汇总作业也计 1 分钟；决策 13 的判定作业另计 1 分钟，全量运行为 29–31）；每个 PR 每次推送的运行、合并队列中的一次与推送到 main 的一次都如此（只改 `progress/`、`plans/` 的运行约 8–10 分钟，见决策 13），读数照“私有仓库的用量”的口径（背景 4），不写价格。被取消的运行（PR 的新推送取消旧运行，截止 2026-12-14 的最近 300 次运行（自 2026-12-12T19:50Z 起）中 28 次）也按已开始的各作业分别向上取整，汇总作业在取消后照 `always()` 运行并计 1 分钟，取消得越晚越接近一次完整运行的 28–30 分钟；按月的增量在 `koine/0.3/A04/T04` 合并之后的第一个阶段门照“私有仓库的用量”读一次。批准时的读数（都以 GET 读，账单只留分钟）：运行清单 `art:od-d567-d568/rev1/check-runs-1212-1214.tsv`（SHA-256 `1049a1ac2818315b1b51b640097d9f6d7863f7f2f5aee7b4d4b3377d0784ddc6`）；组织账单中 koine 的 Actions Linux ARM 在 2026-12-01–16 为 18,222 分钟，含其他工作流（`art:od-d567-d568/rev1/billing-minutes-2026-12.txt`，SHA-256 `aeb17b279c4fea1e050425072fdb713eed2e510583a9f32948916930fc729055`）。并发：每次运行同时有 6 个干活的作业（汇总作业在它们之后）；合并队列 `max_entries_to_build` 3，队列中最多同时 18 个，另加 PR 与推送的运行；组织的并发上限没有写在 koine 中，超过时作业排队，排队秒数由读数脚本读出（探测中 4–5 s）。
9. **本机的提交前检查不变（规则推出：ADR-0086 决策 6）。** 本机仍运行同一组命令（[提交前检查](../../CONTRIBUTING.md#提交前检查) 第 1 项，读法表 koine 一列 TS-10 一格），不按作业拆；`CONTRIBUTING.md` 中讲作业 `check` 的一段由 `koine/0.3/A04/T04` 照新结构改写。
10. **现行页面中“作业 `check`”的读法（规则推出：决策 1、2；纳入 `koine/0.3/A04/T04` 的范围与本 PR 改阶段门为设计定）。** 自 `koine/0.3/A04/T04` 合并起，规则页、计划与 `CONTRIBUTING.md` 中“作业 `check`”（如 0.3 阶段计划共用判据 DA 的“作业 `check` … 通过”）读作工作流 `check`：汇总作业 `check` 与它 `needs` 的各作业；0.3 阶段门第 5 项的文字随本 PR 改写为同一读法；现行页面中写“一个作业”“唯一的作业”的句子（如 `AGENTS.md` 第 5 条、`tools/skills/koine-line/SKILL.md` 第 18 步、工作流页首的注释）由 `koine/0.3/A04/T04` 改写。ADR-0086 决策 10、11 中的“作业 `check`”“一个作业 `check`”与决策 13 所定的“唯一的作业 `check` 通过”同此改读。
11. **由 `koine/0.3/A04/T04` 实施（负责人已定：OD-D567 的“批了再由一个 S 级任务改”；编号与次序为设计定）。** 本 ADR 不改工作流；S 级、1 个 `atlas/` 的 PR，自其合并起生效（开着的 PR 在其后的下一次运行即用新结构，`pull_request` 读测试合并提交中的工作流）。
12. **告知各项目（规则推出：ADR-0086 决策 14 的先例）。** 必过检查名、合并条件与各项目的写法都不变，只有墙钟变短，所以只告知、不征询：`koine/0.3/A04/T04` 合并之前，由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话，PR 上会多出几个作业的检查，必过的仍只是 `check`；只改 `progress/`、`plans/` 的 PR 上 vitest 各片与 `deploy` 显示为跳过（决策 13）。

### 只改 `progress/`、`plans/` 的运行

13. **PR 与合并队列中改动全在 `progress/`、`plans/` 下时，vitest 4 片与 `deploy` 不跑，`extractor` 照跑，读检出中这两处的测试文件另跑（负责人已定：OD-D572 的白名单、vitest 不跑、抽取器与 diff-check 照跑，OD-D573 的经子进程读检出的用例改读夹具；其余各项的标签写在各项）。**
   - **白名单**（负责人已定）：`progress/` 与 `plans/`，按路径前缀比较。别的目录不放进来：`templates/` 有测试读检出中的实物（`atlas/tests/records/templates.test.ts`），`docs/decisions/` 等不在负责人所定之内；要扩大另写 ADR（复核条件）。
   - **不跑的作业**：vitest 4 片（负责人已定）与 `deploy`（设计定：`atlas/deploy/tests` 读 `atlas/deploy` 与 `atlas/` 中的 3 个源文件和 1 个夹具目录，git 只对临时仓库运行，不读白名单内的路径，依据 6）。`extractor`（diff-check、类型检查与抽取器）照决策 1，每次都跑。
   - **读检出的测试另跑**（设计定）：依据 6 的复核查出 5 个测试文件读检出中白名单内的实物：`atlas/tests/stages/stages.test.ts`（`plans/*.md`、`progress/projects/*.md`、`progress/README.md`，照本检出的计划与状态页跑阶段的检查，要求没有诊断；抽取器带已关闭的阶段与台账跑同样的检查，结果可能不同）、`tests/stages/ledger.test.ts`（`plans/krepi-id-migration.md`）、`tests/plans/code-lists.test.ts`、`tests/documents/cas-refs.test.ts` 与 `tests/documents/frozen-lock.test.ts`（`progress/data/koine-0.3/` 的三份冻结表与 `progress/history/koine/2026-12-08-a01-t03-start.md`）。只改白名单的 PR 能改变它们的结果，所以这种运行另有作业 `vitest-checkout`：检出、装 Node.js、`npm ci`，以 `npx vitest run` 跑入库清单（`atlas/ci/` 中，文件名由 `koine/0.3/A04/T04` 定）所列的文件，不分片，不装 Python、原生模块与 PostgreSQL；全量运行中跳过它（各片已含这些文件）。不收窄白名单：剔出这些文件所读的路径之后，2026-12-01 以来只改白名单的 331 个 PR 只剩 3 个（依据 6）。
   - **经子进程读检出的用例改读夹具**（负责人已定：OD-D573 的 `--seed`、3 例改从测试夹具取种子、断言不变、由 `koine/0.3/A04/T04` 的同一个 PR 做、清单仍是上面 5 个文件；其余为设计定）：`atlas/tests/ledger/test-service.test.ts` 的 3 个用例经子进程 `atlas/ledger/test-service.ts` 在 `--reconcile` 下把检出的总览、各项目当前阶段页与计划拷进临时 koine（依据 6），只改白名单的 PR 能改变它们的结果，而它们要原生模块、驱动与 PostgreSQL。`koine/0.3/A04/T04` 的同一个 PR：`test-service.ts` 加 `--seed <目录>`（种子的来源，只与 `--reconcile` 同用；不给时照旧取检出），`test-service.test.ts` 中带 `--reconcile` 的各处起法都传它，种子取自新夹具（如 `atlas/tests/fixtures/test-service/seed/`），断言不变；`docs/governance/` 的 `metadata.md`、`tracking.md` 仍取检出（不在白名单内，改了照旧走全量）。这 3 例此后只在全量运行的 vitest 各片中跑，`vitest-checkout` 不装原生模块、驱动与 PostgreSQL。
   - **机制**（设计定）：判定作业 `changes` 检出全部历史，只用 git 与 shell（不装 Node.js），输出 `scope`（`records` 或 `full`）；vitest 与 `deploy` 以 `needs: changes`、`if: needs.changes.outputs.scope == 'full'` 在作业层面跳过，`vitest-checkout` 的 `if` 为 `== 'records'`；汇总作业 `check` 照决策 2 `needs` 全部作业、`if: always()`，判定为：`changes` 与 `extractor` 都 success，且 `scope` 为 `full` 时 vitest 4 片与 `deploy` 都 success、`vitest-checkout` 为 skipped，为 `records` 时 `vitest-checkout` success、vitest 4 片与 `deploy` 都为 skipped；其余组合（`changes` 失败、取消或跳过，`scope` 为别的值，`records` 中有一片运行了，等等）一律失败。负责人所选项的字面是“vitest 的步骤直接成功退出”，这里以作业层面的跳过实现，实质相同：vitest 4 片不跑（读检出的几个测试文件另由 `vitest-checkout` 跑），抽取器与 diff-check 照跑。比较作业内一步判定之后直接成功退出（下称作业内退出）：每个开始了的作业至少计 1 分钟、被跳过的作业不计，作业内退出时只改白名单的运行中 vitest 4 片与 `deploy` 仍各起 runner、各计 1 分钟，job 级的 PostgreSQL 容器（决策 5）也照起（`services` 不能按步骤的输出取舍），读检出的测试并进其中一片，约 12–13 分钟；本条约 8–10 分钟（`changes` 1、`extractor` 5–6、`vitest-checkout` 1–2、`check` 1），全量运行多 `changes` 的 1 分钟（29–31），vitest 与 `deploy` 等它结束，墙钟约多 15 s（排队 4–5 s、检出 4–6 s，依据 2）。按截止 2026-12-14 的最近 300 次运行（自 2026-12-12T19:50Z 起；推送 68 次为全量，PR 164 次与合并队列 68 次照只改白名单的比例（PR 运行 57%、合入 main 的 PR 67%，依据 6）估，合计约 46%）平均，本条约 20 分钟、作业内退出约 21 分钟，不分的 28–30 分钟。复杂度：作业内退出要改两个作业定义中每一步的条件，本条多一个作业与汇总的一组条件。决策 2 所防的是汇总作业本身被跳过、规则集放行，本条不改它的 `if: always()`；新加的“skipped 当作通过”只在 `changes` success 且输出 `records` 时成立，`changes` 失败或取消时 vitest、`deploy` 与 `vitest-checkout` 都被跳过，汇总作业失败。取本条：只改白名单的运行不起 5 个 runner 与 5 个容器、平均计费更低；代价是全量运行墙钟约多 15 s。
   - **适用的事件**（规则推出：OD-D572 讲 PR 的改动，合并队列读的是同一 PR；推送一律全量为设计定）：`pull_request` 与 `merge_group`。推送到 main 一律 `full`，main 上的读数照旧可比，决策 7 的复核线与 `koine/0.3/A04/T04` 的 D4 都照全量运行读。合并队列中只看这一项的改动。
   - **改动怎样算**（设计定）：与 diff-check 同一范围：PR 上为 PR 基点与 head 的合并基到第二父，合并队列中为第一父到所读的提交。以 `git diff --name-only --no-renames -z` 列出，改名与删除的旧路径、新路径都在列，都要在白名单内；改动为空，或读不出范围或 diff（缺提交、git 失败、别的事件）时一律 `full`，`changes` 照常 success。
   - **防线**（设计定）：(1) 一个单元测试静态核对两侧。测试一侧扫描 `atlas/tests/**/*.ts` 与 `atlas/deploy/tests/**/*.py`：以 `import.meta.url`、`__file__` 定位而落在检出根或白名单内的路径（含模板字串的前缀、`resolve(<atlas>, '..')` 一类的根，以及以 `process.cwd()`、`Path.cwd()`、`os.getcwd()` 加 `..` 段或 `cwd` 为 `..` 的子进程定位的路径），以及以 `../` 走出 `atlas/` 的路径字面量，只许出现在清单所列的文件中。模块一侧：`atlas/` 中锚到检出根的非测试模块（依据 6 在 koine@`c100e3d5` 上列出 `ledger/test-service.ts`、`ledger/write/main.ts`、`ledger/import/main.ts`、`ledger/rollback/main.ts`、`ledger/rebuild.ts`、`parse/main.ts`、`ci/main.ts`、`scripts/write-ledger-spec.ts`、`scripts/write-fixture-bundle.ts`），凡能以默认路径读到白名单内的，测试调用它们（import、起子进程、npm 脚本）时必须显式传路径，或该测试在清单中；具体到 test-service，带 `--reconcile` 的起法都要带 `--seed`；这些模块以入库名单维护，名单之外新出现的锚定模块使核对失败，直到归类。两侧各在一个入库样例（少列一个文件、少传一处路径）上失败。它不覆盖经 git 或运行时才定的路径所读的实物。依据 6 的追踪查过一次：改正 2 的追踪在没有原生模块与 PostgreSQL 的本机上，按它们门控的用例没有被追踪；改正 3 之前的追踪环境照 CI（原生模块、PostgreSQL 与驱动都在，只缺要 sudo 的 1 例），另以模块一侧的静态审读对照，查出的只有 test-service 的 3 例。此后由本条与复核条件管。(2) 决策 2 的单元测试扩展：`changes`、`vitest-checkout` 在汇总作业的 `needs` 中；vitest、`deploy` 与 `vitest-checkout` 的 `needs` 与 `if` 如上；汇总的判定对上面每种组合给出所定的结果；判定的脚本在合成仓库上对只改白名单、另改一处、改名进出白名单、删除、空改动与读不出各给出所定的 `scope`。(3) `changes` 的“各段的秒数”一步打印事件、范围、改动的路径数与 `scope`，`full` 时另打印第一个白名单之外的路径或原因。
   - **时限**（规则推出：决策 6）：`changes` 与 `vitest-checkout` 照决策 6 定，估计都取下限 5 分钟。
   - **代价与收益**（规则推出：依据 2、6 的读数）：只改白名单的运行计费约 8–10 分钟（全量 29–31），墙钟约为 `extractor` 的 290–330 s 加汇总作业，约 300–340 s（全量照探测约 330–370 s）；与拆分之前的单作业（PR 上 900–1,010 s、14–18 分钟）比，墙钟约为三分之一、计费约 0.6 倍。test-service 的 3 例改读夹具之后这些读数不变；若照 OD-D573 的另一项把它们留在 `vitest-checkout`，这种运行约 12–17 分钟（依据 6 的 `result.json`）。全量运行除 `changes` 外不变。D4 的停止线 432 s（OD-D570）与决策 7 的线不变，都照全量运行读，墙钟含 `changes`。
   - 由 `koine/0.3/A04/T04` 一并实施（D2）；`CONTRIBUTING.md`、工作流页首注释中“不按改动的路径跳过任何一步”的句子由它改写。本机的提交前检查不变（决策 9）。

## 不采纳的方案

- **维持现状**（OD-D567 的另一项）：已超过复核线，每个 PR 等约 15–17 分钟，余量随测试增长再缩。
- **改用更大的 runner**（OD-D567 的另一项）：要在组织一级加大型 runner（K05 的组织设置，经负责人批准），分钟按核数计更高的倍率；抽取器单线程，4 核上单作业的墙钟也不低于抽取器加安装的约 300 s，计费分钟不比拆分省。
- **只把 vitest 拆开、抽取器留在作业 `check` 中**：`check` 要么 `needs` 各片、先等它们再跑抽取器（墙钟约为两者之和），要么规则集另要求各片的检查（改必过检查名，各项目的合并条件跟着变）；拆成对等的作业加汇总作业两样都不用。
- **3 片**：墙钟多约 80–120 s，runner 秒数与计费分钟并不更少（表 3）。
- **vitest 与 deploy 检出 depth 1、多于 4 片、`--maxWorkers` 设为 2**：理由见决策 3、4。
- **每个 PR 都跑全量**（OD-D572 的“维持现状”）：只改白名单的运行（约 46%）每次多付约 20 分钟，读白名单的 5 个测试文件之外查不出东西。
- **本 PR 合并后另做**（OD-D572 的推荐项，负责人先选、随即更正）：负责人改为现在并进。
- **作业内一步判定之后直接成功退出、收窄白名单**：理由见决策 13。
- **test-service 的 3 例留在 `vitest-checkout`**（OD-D573 的另一项）：这个作业要另装 PostgreSQL、驱动与原生模块，只改白名单的运行约 12–17 分钟；“默认起法五行”一例仍拷各项目的活页，各项目只改记录的 PR 可能被它挡住。
- **撤回 OD-D572**（T0302Z 与 OD-D573 的另一项）：负责人两次都选继续。

## 未改变的事项

- 规则集 27544034、合并队列的参数（OD-D461）、`atlas-image.yml` 与其他工作流；ADR-0086 决策 1–3、5、6 与复核条件第 2–4 条；ADR-0088 决策 5。
- 本机的提交前检查与读法表 koine 一列 TS-10 一格所列的命令（该格“唯一的作业 `check`”一语照决策 10 由 `koine/0.3/A04/T04` 改写）；分片的两条规则。
- `koine/0.3/A05/T05` 的任务行与开工记录（决策 5 只定拆分之后容器装在哪里）。

## 后果与取舍

- 收益：墙钟约由 780–1,040 s（PR 900–1,010 s）降到 320–460 s，koine 上各项目的 PR 与合并队列中的每一项都快；离新的复核线有约 80–115 s 的余量（4 片时；加上 `changes` 约少 15 s）。只改 `progress/`、`plans/` 的运行（约 46%）计费约 8–10 分钟（决策 13）。
- 代价：全量运行的计费分钟约为现行的 1.7–1.8 倍，按截止 2026-12-14 的最近 300 次运行的构成平均约 1.2 倍（决策 13）；读检出的测试清单、test-service 的种子夹具与汇总作业的一组条件要维护（单元测试守住）；全量运行占 6 个干活的 runner，并发受组织的上限约束；PR 上的检查多出 8 个（含 `changes` 与 `vitest-checkout`）；`needs` 的名单要维护（单元测试守住）；全量运行中 PostgreSQL 容器每次起 5 个；用时表的刷新办法改写。

## 复核条件

- 决策 7 的复核线超线。
- runner 的规格改变（核数、架构），或 GitHub 改变跳过的必过检查、`needs` 与 `always()` 的语义。
- 门要另设作业，或要改必过检查名。
- 合并队列的分组改为只看组首的检查（`grouping_strategy` HEADGREEN）时（决策 13“合并队列中只看这一项的改动”依赖 ALLGREEN）。
- 白名单要扩大，或要撤去决策 13 的清单、撤去或收窄它的静态核对（扫描的范围与所认的定位写法）时，另写 ADR。有测试开始读白名单内的路径时，静态核对报出，由那个测试的 PR 把它加进清单，不另写 ADR（清单只会让只改白名单的运行多跑测试）。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

本 ADR 随一个只记录负责人决定的计划变更 PR 合入（[计划变更记录](../../progress/history/koine/2026-12-15-a04-t04-plan-change.md)），不属任何任务行、不计预算（TS-03，读法表 koine 一格）。同一 PR：ADR-0086、ADR-0088、ADR-0098 页首“后续变更”的注记；0.3 阶段计划新建 `koine/0.3/A04/T04`（实施本 ADR）与 `koine/0.3/A04/T05`（OD-D568），阶段门第 5 项与随之改的各处，`koine/0.3/A04/T04` 的 D2 中只改记录的运行（决策 13）；0.3 状态页“已决定”加 OD-D567–OD-D573。合并之前由 1 名未参与编写的代理复核、改正后 1 名核对（OD-D327），经负责人批准（OD-D569，OD-D572 并进，决策 13 的设计定由 T0302Z 接受，OD-D573 定 test-service 的处理）后合并。

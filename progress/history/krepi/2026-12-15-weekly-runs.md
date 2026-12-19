---
kind: review
date: 2026-12-15
---

# krepi 每周运行记录：2026-12-14 至 2026-12-20

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：krepi 0.1 的项目会话（2026-12-14 接手），2026-12-15 10:30–10:40 UTC 前后查看。负责人 2026-12-15 选现在写本记录、由本会话起草、1 名复核（回答 `krepi-461`）。本周之后的查看追加在本记录。
- 回答号是项目组工件目录 `artifacts/krepi/answers/` 下的文件（不入库）。
- 范围：接上一份。[上一份记录](2026-12-08-weekly-runs.md)那次查看（2026-12-08 08:33–08:41 UTC）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取：
  - 金丝雀 `formal-canary.yml`：1 次，见下表；下次为周六 2026-12-19 09:17 UTC；
  - 校准 `formal-calibration.yml`：1 次，见下表；下次为周三 2026-12-16 13:23 UTC；
  - 门的每周 fresh 运行 `formal.yml`：1 次，即上一份记录所说 12-08 的一次，见下表；下次为周二 2026-12-15 12:37 UTC，查看时还没到；
  - `nightly.yml`（`43 10 * * *`）：7 次，见下表；
  - `usage.yml`：0 次，下次为 2027-01-02；
  - `weekly.yml`（`29 11 * * 0`）与 `cache.yml`（`47 8 * * 1`）：各 1 次，见下表（不在“金丝雀与校准”一条之内，照全部定时运行列出）。
- 七个工作流在 GitHub 上都是 active；查看范围内 krepi main 由 `77b13603` 前进到 `42f3de69`（krepi#104 至 krepi#118），七个工作流的 cron 都没有改（krepi#115 给 `nightly.yml` 加了 drt 作业，krepi#112、krepi#114、krepi#117 放宽了 `weekly.yml` 的时限）。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 48189482973（2026-12-08T23:44:00Z–12-09T00:14:09Z） | main `77b13603` | `formal merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `54ac46d2…b1820b`），合成墙钟 1,552.3 s：链只有 fdt 道一部分，1,515.0 s，合并 37.3 s；其余 9 部分（资格 1,503.5 s、4 道、4 个分片）也都 VERIFIED、complete，10 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；781 个单元都是 VERIFIED（基础 568、资格 146、目标 60、comparator 7），三项检查都过，`checks` 五项都为 true，计划态陈述 0，没有豁免；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT and fresh | 不重跑，不登记 |
| 校准 48471029454（2026-12-10T04:19:00Z–04:45:23Z） | main `76456649` | `calibration merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `523a4140…a5a7ba`），合成墙钟 1,409.7 s：链只有资格，1,373.3 s，合并 36.4 s；校准道与 3 个分片也都 VERIFIED、complete，5 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；192 个单元都 VERIFIED（基础 14、资格 146、目标 31、comparator 1），三项检查都过，计划态陈述 0，没有豁免；计划态示例 SCOPED（作业 `planned example`），comparator 的两个负例被拒，都是设计 | 不重跑，不登记 |
| 金丝雀 49049486361（2026-12-13T01:08:40Z–01:54:32Z） | main `9d286b42` | `verdict.json` 判 BROKEN at `gate`（SHA-256 `577a448f…3ba63f`）：门以 1 退出、REJECTED；明细只列资格用例的 8 个单元，与 12-05 的一次相同。作业日志另读出：fdt 与 page-tables 两道的基础构建仍以 PROOF_FAILURE 失败，krepi 自己的模块中仍分别有 12 处、8 处错误或警告，两道的单元分别 147 个、134 个 REJECTED，comparator 各 2 个 NOT_RUN；objects 道这次也失败：基础构建在 `Krepi/Proofs/Objects/Refinement/CapacitiesLemmas.lean:198:46` 报 `(kernel) deterministic timeout`（1 处，该模块构建 933 s 后失败），134 个单元 REJECTED，comparator 2 个 NOT_RUN；context、budget-ledger 两道通过。5 个目标分片中 fdt/1、fdt/2、page-tables/1 与这次新有的 objects/1（objects 由 krepi#109 登为正式目标）的目标构建同样失败，其中 fdt/1、fdt/2 的收据是 TOOL_FAILURE（同 12-05 的一次）；page-tables/2 建镜像时下载 GMP 连不上 `ftp.gnu.org` 而没有运行。所测工具：Aeneas 主线 `b89ab1e`、Lean v4.36.0、Charon 0.1.341 `f981ec1`、Rust `nightly-2026-11-25` | KD-238 照旧 OPEN，追加本次；不重跑，见下 |
| `nightly` 7 次，48172132593 至 49492407409（2026-12-08T22:03Z 至 12-15T07:55Z） | 各次运行时的 main（`77b13603` 至 `42f3de69`） | success；按同期延迟读作 12-08 至 12-14 各一次，分别晚约 11.3、14.4、17.1、17.0、15.6、15.5、21.2 小时 | — |
| `weekly` 49199502921（2026-12-14T02:35:49Z–02:46:36Z） | main `c2e2c865` | success；12-13 的一次，晚约 15.1 小时 | — |
| `cache` 49473044754（2026-12-15T05:41:41Z–05:42:01Z） | main `42f3de69` | success；12-14 的一次，晚约 20.9 小时 | — |

## 结论与处理

- **金丝雀。** 仍是 KD-238 所登的破坏：固定工具链之后的主线不能原样通过门。新的一处在 objects 道：`ownerIds_valid` 以 `decide +kernel` 证明（`krepi@9d286b42:verification/Krepi/Proofs/Objects/Refinement/CapacitiesLemmas.lean:198`），这一句由 krepi#108 加入（`776cb88`，12-10 合并为 `ce40e2f1`）。在固定工具链（Lean v4.35.0 等）下，krepi#108 合并前门的检查都过；在金丝雀的工具下内核检查超时。金丝雀同时换了 Lean、Aeneas（连同它的 Mathlib）、Charon 与 Rust nightly，`ownerIds` 又由提取出的常量组成，超时由哪一项引起这次没有分离。12-05 的一次测的 `77b13603` 还没有这个模块，objects 道通过。这一处要在升级时修，计入升级的成本。
- **升级的估计。** 照 krepi `docs/formal-upgrade.md` 的分诊，与 CURRENT 合并记录逐单元对照：krepi#114 的 head `a9c907f3` 的 `formal merge` 记录（运行 49046147947，827 个单元都 VERIFIED，SHA-256 `3cccc19a…0d6f2`；推送 `9d286b42` 时 `formal receipt review` 判它 CURRENT）。在那里 VERIFIED、在金丝雀不是的单元有 512 个：基础 415、目标 83、资格 8（即上述 8 个用例）、comparator 6；其中 14 个是 page-tables/2 没有运行而缺的。门的工具失败 1 个（`target/fdt`）。上一次逐单元对照是 11-21 的 186 个。升级照触发检查第 1 行由负责人决定，KD-238 是常设登记（OD-K56），本次只把运行与读数追加到它，不另登发现。
- **page-tables/2 没有运行。** 建镜像时连不上 `ftp.gnu.org`，属网络故障，规则允许重跑 1 次。这次不重跑：金丝雀的结论在第一个没有通过的部分返回（`krepi@9d286b42:docs/formal-upgrade.md:149–150`；KD-252），本次在门处已是 BROKEN，分片的结果不改变结论。不登记发现。
- **定时运行的延迟。** 本范围内各次比 cron 晚 11.1–21.2 小时（门约 11.1、校准约 14.9、金丝雀约 15.9、`weekly` 约 15.1、`cache` 约 20.9 小时，`nightly` 见上表），都在 24 小时之内出现（24 小时是负责人为校准定的界线，见 [2026-12-03 的查看](2026-12-01-weekly-runs.md#2026-12-03-的查看)的第 308 项），没有缺的一次。规范的“金丝雀与校准”一条不讲迟到，不登记发现。
- **复核。** 复核 1（强）看 `koine@033a6a35`：changes，低 7 条都采纳，改正在 `koine@418bba28`；其中逐单元对照是作者照分诊加的。确认 1（轻，负责人 `krepi-463` 定）看 `koine@418bba28`：通过，7 条都照改，重跑对照脚本得同样的数；另提记录超过 8 KiB（低，可选），已收短。报告在项目组工件目录 `artifacts/krepi/weekly-1215/review/`：`rec-W1.md`，SHA-256 `b08f1f7aa0621e7da28f0e10a65e4e15848585d0831b7293fdc2bdd19613945c`；`rec-V1.md`，SHA-256 `b3d69f0954cbd2a5dbb69f6ac4899f7eaa62c6bff6e527370f5369cda503e9ec`。
- 制品、作业日志与对照用的合并记录在项目组工件目录 `artifacts/krepi/weekly-1215/`（不入库）。

## 2026-12-19 的查看

- 查看者：krepi 0.1 的项目会话（2026-12-18 接手），2026-12-19 08:35 UTC 前后查看。负责人 2026-12-19 选现在就记 12-15 以来的运行，本周的金丝雀与 `weekly` 下次再记（约 2 个代理；回答 `krepi-494`，项目组工件目录 `artifacts/krepi/answers/` 下，不入库，SHA-256 `3cf62562d2272d4c8c0396ea52379fd14f4fb1ec0c29fc9041ddf8def8c42b14`）；复核 1（强）、确认 1（轻）照 [krepi 交付计划](../../../plans/krepi.md#任务行与执行)“审查”一条（级 0；会话自写，核对者不低于作者，决策 11）。
- 范围：2026-12-15 10:30–10:40 UTC 那次查看之后的全部定时运行，读法同上：
  - 金丝雀 0 次，下次为周六 2026-12-19 09:17 UTC，查看时还没到；
  - 门的每周 fresh 运行与校准各 1 次，见下表；下次依次为周二 2026-12-22 12:37 UTC 与周三 12-23 13:23 UTC；
  - `nightly` 4 次，见下表；
  - `weekly`、`cache`、`usage.yml` 0 次，下次依次为 2026-12-20 11:29、12-21 08:47 与 2027-01-02 06:19 UTC。
- 七个工作流在 GitHub 上都是 active；查看范围内 krepi main 由 `42f3de69` 前进到 `8d334ea4`（krepi#119 至 krepi#122），没有改 `.github/workflows/`。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 49731705482（2026-12-16T06:04:55Z–06:39:52Z） | main `42f3de69` | `formal merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `2e865b6d…231190`），合成墙钟 1,863.8 s：链只有资格一部分，1,824.0 s，合并 39.8 s；其余 10 部分（5 道、5 个分片）也都 VERIFIED、complete，11 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；829 个单元都是 VERIFIED（基础 587、资格 151、目标 83、comparator 8），三项检查都过，`checks` 五项都为 true，计划态陈述 0，没有豁免；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT and fresh | 不重跑，不登记 |
| 校准 49913663609（2026-12-16T21:50:40Z–22:10:57Z） | main `42f3de69` | `calibration merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `aa26861a…2eed67`），合成墙钟 1,056.4 s：链只有资格，1,016.3 s，合并 40.1 s；校准道 217.2 s，3 个分片 95.2、62.1、87.6 s；5 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；197 个单元都 VERIFIED（基础 14、资格 151、目标 31、comparator 1），三项检查都过，计划态陈述 0，没有豁免；计划态示例 SCOPED（作业 `planned example`），comparator 的两个负例被拒（作业 `calibration lane calibration`），都是设计 | 不重跑，不登记 |
| `nightly` 4 次，49721541091 至 50338402134（2026-12-16T04:51Z 至 12-18T16:28Z） | 依次 main `42f3de69`、`42f3de69`、`9a8f1c35`、`8d334ea4` | success，各 4 个作业都 success；按同期延迟读作 12-15 至 12-18 各一次，分别晚约 18.1、9.3、6.2、5.8 小时 | — |

- 门与校准都 VERIFIED，不重跑，不登记。门的资格作业 1,824.0 s，比 12-08 的一次（1,503.5 s）与 `krepi@42f3de69:verification/shards.json:5–9` 记的测量（1,597.6 s，运行 48695328707）长；krepi#109、krepi#116 新加的 5 个资格用例（143 → 148 个，单元 146 → 151 个）在门中合计约 41 s，同一提交上校准的资格部分（同样 151 个资格单元）只用 1,016.3 s，所以增加的时间多半不是新用例带来的，这次没有分离原因。资格作业在 L2（2,880 s）之内（`over_seconds` 为 false），合成墙钟 1,863.8 s 在 L3（2,880 s）之内（`over_80_percent` 为 false），最大内存峰值（分片 fdt/2 的 10,560,937,984 B）在 L4（13,372,738,764 B）之内（`over_memory` 为 false）；L2–L4 见 [`krepi/0.1/V00/T07` 开工记录](2026-11-12-v00-t07-start.md) 与 `krepi@42f3de69:docs/formal-verification.md:1406–1410`。
- 延迟：本范围内各次比 cron 晚 5.8–18.1 小时（门约 17.5、校准约 8.5 小时，`nightly` 见上表），都在 24 小时之内（24 小时是负责人为校准定的界线，见 [2026-12-03 的查看](2026-12-01-weekly-runs.md#2026-12-03-的查看) 的第 308 项），没有缺的一次，不登记发现。
- 金丝雀：本范围内没有运行，KD-238 照旧 OPEN；12-19 的一次与 12-20 的 `weekly` 在下一次查看中记。
- 复核：复核 1（强）看 `koine@85abe5a5`（当时另起了一份 2026-12-19 的记录）：changes，中 1、低 5，都采纳：照 [文档元数据](../../../docs/governance/metadata.md#历史记录)“追加的一节”改为追加在本记录（追加之后不超过 16 KiB），其余是措辞、出处与漏项，改正在 `koine@6d6e146a`。确认 1（轻）看 `koine@6d6e146a`：通过，6 条都照改，没有新问题。报告在项目组工件目录 `artifacts/krepi/weekly-1219/review/`：`W1/rec-W1.txt`，SHA-256 `5eba81fb01d5afc82fde10fdb4352cfea1965954246ad7ffa10ab6d90d384d54`；`V1/handback-V1.txt`，SHA-256 `98b6aab88f1c3c283606da116c476dd6b3a907504dbd58e46ca4186604d64181`。
- 制品、作业日志与合并记录在项目组工件目录 `artifacts/krepi/weekly-1219/`（不入库）。

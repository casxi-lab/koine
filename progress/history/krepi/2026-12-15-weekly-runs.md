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
  - `usage.yml`：0 次，下次为 2027-01-02。
- 五个工作流在 GitHub 上都是 active；查看范围内 krepi main 由 `77b13603` 前进到 `42f3de69`（krepi#104 至 krepi#118），其中 krepi#115 改了 `nightly.yml` 的 drt 作业，五个工作流的 cron 都没有改。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 48189482973（2026-12-08T23:44:00Z–12-09T00:14:09Z） | main `77b13603` | `formal merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `54ac46d2…b1820b`），合成墙钟 1,552.3 s：链只有 fdt 道一部分，1,515.0 s，合并 37.3 s；资格 1,503.5 s，其余 4 道（page-tables 587.1 s、objects 231.2 s、budget-ledger 204.5 s、context 139.2 s）与 4 个分片（fdt/1 1,022.2 s、fdt/2 1,016.5 s、page-tables/1 915.2 s、page-tables/2 888.2 s）也都 VERIFIED、complete，10 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；781 个单元都是 VERIFIED（基础 568、资格 146、目标 60、comparator 7），axioms、leanchecker、comparator 三项检查都过，`checks` 的五项都为 true，计划态陈述 0，没有豁免；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT and fresh | 不重跑，不登记 |
| 校准 48471029454（2026-12-10T04:19:00Z–04:45:23Z） | main `76456649` | `calibration merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `523a4140…a5a7ba`），合成墙钟 1,409.7 s：链只有资格，1,373.3 s，合并 36.4 s；校准道 296.7 s，3 个分片 97.6、88.8、90.8 s；5 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；192 个单元都 VERIFIED（基础 14、资格 146、目标 31、comparator 1），三项检查都过，计划态陈述 0，没有豁免；计划态示例 SCOPED（作业 `planned example`），comparator 的两个负例（陈述不符、非法公理 `propext`）被拒（校准道作业日志），都是设计 | 不重跑，不登记 |
| 金丝雀 49049486361（2026-12-13T01:08:40Z–01:54:32Z） | main `9d286b42` | `verdict.json` 判 BROKEN at `gate`（SHA-256 `577a448f…3ba63f`）：门以 1 退出、REJECTED；它的明细只列资格用例 8 个不是 VERIFIED 的单元，与 12-05 的一次是同样 8 个。作业日志另读出：fdt 与 page-tables 两道的基础构建（`lake build --no-cache --wfail +Krepi`）仍以 PROOF_FAILURE 失败，krepi 自己的模块中仍分别有 12 处、8 处错误或警告，两道的单元分别 147 个、134 个 REJECTED，comparator 各 2 个 NOT_RUN；objects 道这次也失败：基础构建在 `Krepi/Proofs/Objects/Refinement/CapacitiesLemmas.lean:198:46` 报 `(kernel) deterministic timeout`（krepi 自己的模块中 1 处，该模块构建 933 s 后失败），134 个单元 REJECTED，comparator 2 个 NOT_RUN；context、budget-ledger 两道通过。5 个目标分片中 fdt/1、fdt/2、page-tables/1 与本周新有的 objects/1 的目标构建同样失败，page-tables/2 在建镜像时下载 GMP 连不上 `ftp.gnu.org` 的 443 端口而没有运行。所测工具：Aeneas 主线 `b89ab1e`、Lean v4.36.0、Charon 0.1.341 `f981ec1`、Rust `nightly-2026-11-25` | KD-238 照旧 OPEN，追加本次；不重跑，见下 |
| `nightly` 48172132593、48445444955、48708667917、48926588443、49055552669、49196616421、49492407409（2026-12-08T22:03Z 至 12-15T07:55Z） | 各次运行时的 main（`77b13603` 至 `42f3de69`） | success；按同期延迟读作 12-08 至 12-14 各一次，分别晚约 11.3、14.4、17.1、17.0、15.6、15.5、21.2 小时 | — |

## 结论与处理

- **金丝雀。** 仍是 KD-238 所登的破坏：固定工具链之后的主线不能原样通过门。fdt 与 page-tables 两道的处数与资格用例的 8 个都同 12-05 的一次。新的一处在 objects 道：`ownerIds_valid` 以 `decide +kernel` 证明（`krepi@9d286b42:verification/Krepi/Proofs/Objects/Refinement/CapacitiesLemmas.lean:198`），这一句由 krepi#108 加入（`776cb88`，12-10 合并为 `ce40e2f1`）。在固定的 Lean v4.35.0 下，krepi#108 合并前门的检查都过；在 Lean v4.36.0 下内核检查超时。12-05 的一次测的是 `77b13603`，那时还没有这个模块，objects 道通过。这一处要在升级时修，计入升级的成本。升级照触发检查第 1 行由负责人决定，KD-238 是常设登记（OD-K56），本次只把运行与读数追加到它，不另登发现。
- **page-tables/2 没有运行。** 原因是建镜像时连不上 `ftp.gnu.org`，属网络故障，规则允许重跑 1 次。这次不重跑：金丝雀的结论在第一个没有通过的部分返回（KD-252），本次在门处已是 BROKEN，分片的结果不改变结论。不登记发现。
- **定时运行的延迟。** 本范围内各次比 cron 晚 11.1–21.2 小时（门约 11.1、校准约 14.9、金丝雀约 15.9 小时，`nightly` 见上表），都在 24 小时之内出现，没有缺的一次。规范的“金丝雀与校准”一条不讲迟到，不登记发现。
- 制品与作业日志在项目组工件目录 `artifacts/krepi/weekly-1215/`（不入库）。

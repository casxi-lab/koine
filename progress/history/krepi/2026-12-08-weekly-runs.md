---
kind: review
date: 2026-12-08
resolves: [KD-335]
---

# krepi 每周运行记录：2026-12-07 至 2026-12-13

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：krepi 0.1 的项目会话（2026-12-08 接手），2026-12-08 08:33–08:41 UTC 查看。负责人 2026-12-08 选先做不属任务的待办、本记录由本会话起草、1 名复核（回答 `krepi-349`、`krepi-350`）。本周之后的查看追加在本记录。
- 回答号在项目组工件目录（不入库）：`krepi-347` 起是 `artifacts/krepi/answers/` 下的文件，`krepi-346` 及以前是 `artifacts/krepi/v01-t01/owner-answers.md` 的项号。
- 范围：接上一份。[上一份记录](2026-12-01-weekly-runs.md)最后一次查看（2026-12-03 18:50 UTC 前后）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取：
  - 金丝雀 `formal-canary.yml`：1 次，见下表；下次为周六 2026-12-12 09:17 UTC；
  - 校准 `formal-calibration.yml`：0 次，下次为周三 2026-12-09 13:23 UTC；
  - 门的每周 fresh 运行 `formal.yml`：0 次，下次为周二 2026-12-08 12:37 UTC，查看时还没到；
  - `nightly.yml`（`43 10 * * *`）：4 次，见下表；
  - `usage.yml`：0 次，下次为 2027-01-02；上一份记录所登 12-02 那次的重跑也在本范围内，见下表。
- 五个工作流在 GitHub 上都是 active；查看范围内 krepi main 前进到 `77b13603`（krepi#102、krepi#103），没有改它们的 cron。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 金丝雀 47550715666（2026-12-05T17:56:15Z–18:40:48Z） | main `77b13603` | `verdict.json` 判 BROKEN at `gate`（SHA-256 `59dd594d…3b082bb176`）：门以 1 退出、REJECTED；它的明细只列资格用例 8 个不是 VERIFIED 的单元（`atomics`、`collection-value-instance`、`match-machine`、`match-machine-arc`、`nested-index-call`、`shared-pointers`、`shared-term`、`term-layout-cut`）。作业日志另读出：fdt 与 page-tables 两道的基础构建（`lake build --no-cache --wfail +Krepi`）以 PROOF_FAILURE 失败，krepi 自己的模块中分别有 12 处、8 处错误或警告，两道的单元分别 147 个、134 个 REJECTED，comparator 各 2 个 NOT_RUN。所测工具：Aeneas 主线 `7d2dc39`、Lean v4.36.0、Charon 0.1.336 `e24d723`、Rust `nightly-2026-11-25`。作业中资格、上述两道与 4 个目标分片失败，objects、context、budget-ledger 三道通过 | KD-238 照旧 OPEN，追加本次 |
| `nightly` 47408169620、47556663779、47949918049（2026-12-04T19:25Z、12-05T18:56Z、12-08T00:01Z） | main `77b13603` | success；按同期延迟读作 12-04、12-05、12-07 的一次，分别晚约 8.7、8.2、13.3 小时 | — |
| `nightly` 47687828918（2026-12-06T18:51:39Z，读作 12-06 的一次，晚约 8.1 小时） | main `77b13603` | 作业 `nightly cargo xtask check --slow` 失败：步骤 `Pull the pinned proof-tool image` 3 分钟超时，收据没有上传；同一运行的镜像与套件作业都过 | 不登记，见下 |
| `usage` 47058383385 第 2 次尝试（2026-12-03T19:03:57Z–19:15:59Z，重跑 12-02 的定时运行） | `444b131` | failure：读取一步又在读 krepi 一次运行的作业列表时得到 HTTP 502，整步以 1 退出，2026-11 的汇总仍没有生成 | 回答 `krepi-332` 选的重跑；之后见下文 KD-335 |

## 结论与处理

- **金丝雀。** 仍是 KD-238 所登的破坏：固定工具链之后的主线不能原样通过门。fdt 与 page-tables 两道在 krepi 自己模块中的错误或警告处数与 11-28 的一次相同，资格用例由 7 个增到 8 个。升级照触发检查第 1 行由负责人决定，KD-238 是常设登记（OD-K56），本次只把运行与读数追加到它，不另登发现。
- **`nightly` 12-03 的一次。** 上一份记录写它到查看时还没有出现。12-03 至 12-07 五个 cron 日只出现 4 次运行，按同期延迟读，12-03 的一次一直没有出现；若把 47408169620 读作 12-03 的一次（晚约 32.7 小时），缺的就是 12-04 的一次，两种读法都只缺一次。12-08 的一次到查看时 cron 还没到。`nightly` 不在“金丝雀与校准”一条之内，不登记发现。
- **`nightly` 12-06 的失败。** 只是拉取固定镜像超时，`cargo xtask check` 本身没有运行。之后 12-07 的一次 success，同一镜像摘要照常拉取，按一次性的托管侧延迟读，不登记发现。连续两次出现同一超时时再登。
- **组织级 SHA 钉住。** 查看范围内 krepi 没有排队中的运行，失败的运行都另有原因（上表与 PR 上的门作业），没有一次因 action 未钉住而被拒。
- **KD-335 处置为 RESOLVED。**
  - 重跑：回答 `krepi-332` 选重跑 12-02 的那次；第 2 次尝试仍因 HTTP 502 失败（上表）。
  - 修复：回答 `krepi-333` 选先修重试再补，做一个不属任务的 krepi 维护 PR。krepi#102 给 `usage.yml` 的读取加了重试与 120 分钟时限，回答 `krepi-341` 授权合并（合并为 `f5234c0`，2026-12-03T20:20:58Z）。
  - 补跑：即 KD-335 建议归属所列、在 main 上以 `month=2026-11` 手动补跑。main `f5234c0` 上的 47197161184（20:33–21:16Z）success；读取中 7 个请求遇 HTTP 502，共重试 8 次，都恢复；2026-11 的月度汇总已生成并上传。
- 制品与复核抓下的作业日志在项目组工件目录 `artifacts/krepi/weekly-1208/`（不入库）。

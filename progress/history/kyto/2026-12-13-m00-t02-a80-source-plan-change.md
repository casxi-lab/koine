---
kind: plan-change
date: 2026-12-13
task: kyto/0.1/M00/T02
baseline: [koine@846683f8, kyto@855423c]
artifacts: [progress/data/kyto-0.1/m00-t02-sources.tsv]
artifact_rows: {progress/data/kyto-0.1/m00-t02-sources.tsv: 24}
artifact_sha256: {progress/data/kyto-0.1/m00-t02-sources.tsv: 38e6860bdf4be3d452f115217f6aca36872c4de65f62194ba0dc02c71daacca1}
reviews: [{round: 1, role: review, commit: koine@733a715f, verdict: pass, sha256: 244e2b2345d9bd910366e5bd18ae70062275cd332520da15af2f7f5e8120101e}]
---

# kyto 0.1 计划变更：`kyto/0.1/M00/T02` 出处清单增列 CSOT A80 规格书标称值（2026-12-13）

- 日期：2026-12-13（America/Los_Angeles）；负责人的决定（第 190 批，`OD-M11`）作于同日。
- 性质：负责人批准的 TS-06 计划变更（非 ADR），不修改 [ADR-0095](../../../docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 与已合入的 `kyto/0.1/E00/T00`、`E00/T03` 提案，不改写已合入的 [M00/T02 开工记录](2026-12-13-m00-t02-start.md) YAML 与正文（`koine@846683f8:docs/governance/metadata.md:289`），不碰 `plans/kyto-target-scope.md`，不重开任何判据，不改任务预算与推进队列，不授权采购（TS-11），不授予任何 PASS；按 TS-03 不计入任务预算，属 [kyto 0.1 推进队列](../../../plans/kyto-0.1.md#推进队列) P0。
- 依据：负责人在 `kyto/0.1/M00/T02` 开工记录（`koine#1237`，合入 `koine@846683f8`）之后、批 1 起草之前提供 6.67″ 柔性 AMOLED 产品规格书 PDF（`Model Name: A80`，Ver 1.0，2023-09-15，39 页；本地非入库归档 `artifacts/kyto/0.1-m00-t02/sources/csot-a80-20261213/csot-a80-v1.0-20230915.pdf`，SHA-256 `46be65ca4edff214a017a9d723fcea02197ebc7b6777f2edab65081de9aac470`）。经提问（第 190 批，1 题；原始回答存项目组工件目录 `kyto/0.1-line/owner-answers/owner-answers-kyto-190.json` 与 `decisions.md` 第 190 批，不入库），负责人选定“本地归档，同时为 M00/T02 开一份计划变更把 A80 规格书（仅机械外形/FPC 宽度/视角标称值）加入 m00-t02-sources.tsv 后再开批 1”（推荐项为仅本地归档不走计划变更），登为 `OD-M11`。
- 基线：`koine@846683f8`、`kyto@855423c`。

## 事实

1. **型号对应**：`CSOT A80` Ver 1.0（2023-09-15；图纸 Rev 01，2023.09.16）的 40 针主 FPC 引脚表（p.6–7，含第 6 脚 `VOTP(DUMMY)` 与第 27/29 脚 `DSI-S2+/-`）、有效显示区（`154.560 × 69.552 mm`，`2400 × 1080 SPR`）与弯折前外形（`165.160 × 71.532 mm`，`MOD W/O CG`）与 `E00/T03` 补充一归档的东星强 `DXQ667003-V0` 截图逐项一致；规格书印刷标明 `Driver IC: 云英谷 VTDR6130`、`TP IC: FT3658U`、`Connector: BF035-I40B-C08-D`（p.5、p.6、p.32）。
2. **机械外形、FPC 宽度与视角标称值**：
   - 机械图（p.32–34）：面板本体 `156.700 × 71.532 mm`（AA 周边左/右 `0.990 mm`、顶 `0.900 mm`、下至面板边 `1.240 mm`），COP 弯折前外形 `165.160 × 71.532 mm`，展平带 Driver FPC 全长 `200.587 ± 0.3 mm`（FPC 伸出 `37.072 ± 0.3 mm`、**最大宽 `76.044 ± 0.3 mm`**），背面 Driver FPC 元器件区高 **`H = 1.14 mm Max`**；纯模组叠层 `POL 106 μm + Panel 40 μm + BP 88 μm = 0.234 mm`（含双面保护膜 `0.334 mm`，无盖板玻璃）。三套翻盖屏盖纵深 `85.0 / 86.6 / 88.0 mm`（内空 `82.0 / 83.6 / 85.0 mm`）均已容纳 `76.044 mm` FPC 宽度，既有 `165.16 × 74.46 × 1.65 mm` 双包络不需修改。
   - 光学表（p.26–28）：标称视角 **`80° 时 CR ≥ 1000:1`**（暗室 25 °C、`CS2000A`、距屏 500 mm）。
3. **保密水印**：全文 39 页带 `CSOT Confidential` 水印，p.9/p.18 带 `FocalTech confidential` 水印，p.17/p.19/p.22/p.23 带 `NOVATEK CONFIDENTIAL NO DISCLOSURE` 水印；PDF 严格保存在本地非入库目录，绝不提交进任何 Git 仓库。

## 改动

| 位置（`koine@846683f8`） | 原 | 新 |
| --- | --- | --- |
| `progress/data/kyto-0.1/m00-t02-sources.tsv` | 23 项（开工记录冻结） | 24 项：第 1–23 项不变，新增 `csot-a80-ds`（SHA-256 `46be65ca…`，仅限机械外形、FPC 宽度与视角标称值） |
| `koine@846683f8:progress/data/kyto-0.1/README.md:54` | 开工记录冻结，此后只减不增 | 维护列补记本次 TS-06 计划变更（`OD-M11`）准许 `23 → 24` 项 |
| `koine@846683f8:plans/kyto-0.1.md:3` | 止于 ADR-0095 计划变更链接 | 末尾追加本次计划变更链接（任务行 `:126`、判据、预算与推进队列均不变） |
| `koine@846683f8:progress/projects/kyto-0.1.md:35`、`:76` | `M00/T02` 行仅链开工记录；已决定止于 `OD-M10` | `M00/T02` 行追加本记录链接；“已决定”子表新增 `OD-M11` |

## 会话推出

1. **读法改读（仅限 `kyto/0.1/M00/T02`）**：`m00-t02-readings.tsv` R06 与 R26 对 6.67″ `DXQ667003-V0` 机械外形、FPC 宽度与视角的标称输入除 `E00/T03` 补充一 P31/P36 外，准许补充引用 `m00-t02-sources.tsv` 新增项 `csot-a80-ds`（须注明保密水印与 `OD-M11` 核准范围，严禁转贴或复现规格书原图、保密表格与时序波形；电气/时序/功耗页不纳入本任务，留作 0.2 参考）。一般 R03 规则与已合入的 `E00/T00`、`E00/T03` 提案均不变。
2. **开工记录不动与新冻结**：已合入的 [开工记录](2026-12-13-m00-t02-start.md) YAML 与正文照 `koine@846683f8:docs/governance/metadata.md:289` 保持不变；`m00-t02-sources.tsv` 自本 PR 起以 24 项冻结（条目数与摘要见本记录 YAML），其余三份 `m00-t02-*.tsv` 不变。
3. **合并权限与告知**：本变更属非 ADR 的 TS-06 计划变更（变更本身已由第 190 批负责人批准），按 `koine@846683f8:plans/kyto.md:152` 与第 189 批授权，经级 0 独立审查且托管 CI 通过后由会话入合并队列合入；因涉及共享页 `plans/kyto-0.1.md` 与 `progress/projects/kyto-0.1.md`（不碰 `plans/kyto-target-scope.md`），开 PR 时同步告知 `koine` 项目会话。

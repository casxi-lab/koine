---
kind: maintenance
date: 2026-12-10
resolves: [OD-D413]
---

# 2026-12-10：krino 在 atlas 的颜色取自 logo（OD-D413）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D413（见[负责人的决定](#负责人的决定)）：开维护 PR，照 OD-D327 派，写作 1 + 复核 1，改正后加核对 1；不对应任何任务行，不占活动位，不计入任何任务的预算，检查与审查都过之后由协调会话合并；不写 ADR。先例是 [OD-D321、OD-D329 的维护记录](2026-12-08-reviews-and-deleted-paths.md)。
- 执行：作者代理 1 名，分支 `koine/maint-krino-colour`，先用 Skill 工具调用 `koine-line`、`koine-record` 与 `dataviz`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-krino-colour/`（不入库，下称工件目录）。

## 问题

- OD-D358、OD-D359（[koine 0.3 状态](../../projects/koine-0.3.md#已决定)；`koine/0.3/A02/T02` D5，[开工记录](../koine/2026-12-08-a02-t02-start.md#负责人的决定)）：立项后没有自己样式的项目照键表行序取 lane 5 起与分类色第 6 槽起。krino 于 2026-12-08 立项（[ADR-0087](../../../docs/decisions/0087-krino-project.md)），在站点上取 lane 5 与第 6 槽的绿色，浅 `#008a17`、深 `#0aac23`（koine@bc8a5e9c:atlas/shared/config.ts:84、`:117`）。
- 五个在建项目的浅色一档与各自 logo 的色块逐字相同（`STYLES`，koine@bc8a5e9c:atlas/shared/config.ts:33–48）；krino 的 logo 色块是 `#6250D6`（krino@cfb0019:.github/assets/logo.svg:1，krino#1 由 `#C42E58` 改来）。第 7 槽的紫色浅 `#6a4ce2`、深 `#9887ef`（koine@bc8a5e9c:atlas/shared/config.ts:85）与它几乎相同：正常视觉 ΔE（OKLab ×100）浅 2.3、深 1.6。

## 负责人的决定

- **OD-D413**：负责人在对话中问“krino 在 atlas 里的代表色换成 logo 的颜色可以吗”，项目会话“Koine 0.3 [3feee0]”查明现行规则与 logo 色之后，以问题工具问一题：krino 在 atlas 里的代表色怎样定。选项：(1)“改为 logo 色，开维护 PR”（推荐）：`config.ts` 给 krino 自己的样式，浅色 `#6250D6` 同 logo，深色照相邻对校验另定，白字，lane 5 不变；同一 PR 换掉第 7 槽里与它几乎相同的紫色 `#6a4ce2`；README 与测试随改，其余新项目仍照 OD-D358；照 OD-D327 派，不占活动位、不计预算，改共享页先告知各项目；站点上要等新镜像由 homelab PR 换上，那个 PR 照例经负责人批准。(2)“改规则：立项项目一律取 logo 色”：走计划变更改 OD-D358。(3)“维持现状（绿色）”。回答选 (1)；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d413.json`，SHA-256 `05aa9033ce01936e7ed5665d95919ae91ad87a064feaff967b95c78d05a5c1f9`，`answered_before` 2026-12-10T10:43:48Z；题面导言同目录 `questions-od-d413.md`，SHA-256 `024dbbfa79820f62b14a6c4e444f822612e47f98f7f94460ca6b7308e7666902`。
- 它修订 OD-D358、OD-D359 对 krino 的适用，只改颜色：lane、标签与角色照旧。其余新项目照旧照 OD-D358、OD-D359：照键表行序取 lane 与第 6–8 槽，槽用尽取中性灰；kamp、kyklo 未立项时照旧是灰色的只建仓样式。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/shared/config.ts` 新表 `LOGO_COLORS` | 只有 krino：浅 `#6250d6`（logo 色块，同五个项目浅色的取法），深 `#9085e9`（参考调色板同一色相的深色一档，同五个项目），两种模式都是白字 |
| 同文件 `projectStyles` | 立项后没有自己样式的项目先查 `LOGO_COLORS`，查不到再取下一个槽；有 logo 色的不占槽，krino 之后立项的仍从第 6 槽取起。lane、标签、角色与仓库照旧（krino 为 lane 5，标签与角色取实体） |
| 同文件 `NEW_SLOTS` | 第 7 槽由紫色换成青色：浅 `#1f9bba`、深 `#0a819d`，都是白字；第 6、8 槽不变 |
| 同文件，不改的 | `STYLES`、`ownStyle`、`addedOf`、`NEW_LANE` 不改。krino 的灰色样式仍只在未立项时用、立项后丢掉，不会画两次 |
| `atlas/README.md` 的 Project styles 一条 | 照实改写：krino 的颜色取自 logo、不占槽；第 7 槽为青色及缘由；校验覆盖 krino 在各槽之间的任何位置 |
| `atlas/tests/site/project-styles.test.ts` | `AT_START` 的值不变（它钉 `STYLES`），注释写明 krino 的灰色仍是未立项时的样式；加四例：krino 立项后取 logo 色、不取槽，标签与角色取实体；之后立项的取第 6 槽；与 kamp、kyklo 一起立项时三种行序下各自的 lane 与颜色，各画一次；新的第 7 槽与墨色。“第 6–8 槽依次取”一例改为 krino 夹在中间、不占槽 |
| `atlas/tests/plans/kzeta.test.ts` | 核对后不改：其中 krino 未立项 |

## 配色校验

照 `dataviz` skill 的方法，用它带的校验器 `validate_palette.js`（SHA-256 `25df43beb77674dad34348b9fe338d5a47f568e08bcf51b38780e51386cf866e`，副本在工件目录 `validator/`）跑相邻对，浅色画在 `#fcfcfb`、深色画在 `#1a1a19` 上，输入与输出在工件目录 `validation/`。

| 颜色 | 浅 | 对表面 | 白字 | 深 | 对表面 | 白字 | 墨色 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| krino | `#6250d6` | 5.62 | 5.77 | `#9085e9` | 5.57 | 3.13 | 两种都白 |
| 第 7 槽 | `#1f9bba` | 3.17 | 3.25 | `#0a819d` | 3.85 | 4.53 | 两种都白 |

- 次序：lane 0–4 为五个在建项目；lane 5 起照键表行序，krino 可在第 6–8 槽之间任何位置。14 种次序（槽取 0–3 个，krino 在各个位置或未立项）两种模式各跑一次，28 次都过（`orders.txt`）。两种模式的 CVD 与浅色的正常视觉，最差的相邻对仍在五个项目之间（浅 CVD 9.1、正常 19.6；深 CVD 8.4）；深色的正常视觉最差的是 krino 对第 7 槽 17.8（两者相邻时），仍 ≥15；新的相邻对中 CVD 最差的是深色的第 7 槽对第 8 槽 9.3（`pairs.txt`）。
- 第 7 槽的取法：OKLCH 色相与其余八色都差 34° 以上，取九色中最大的空档（aqua 与 blue 之间）；对可能相邻的 krino 与第 6、8 槽过 CVD ≥8、正常 ≥15，两种模式都 ≥3:1。它与 krepi、kalyx 的正常视觉 ΔE 约 11.6–12.9（`slot7-all-pairs.txt`），低于 15；第 7 槽最早在 lane 6，碰不到 lane 0–4，lane 与标签也总在颜色旁边。

（低）墨色的说法与实际不符：`atlas/README.md` Project styles 一条与 `atlas/shared/config.ts` 写“3:1 用白字，否则近黑”，但 kalyx 浅色 `#1baf7a` 用白字，对比度 2.82（APCA 仍是白字较好）。本 PR 之前即如此，不改。

（低）`atlas/shared/config.ts` 与 `atlas/README.md` 说的“参考调色板”没有写版本：五个项目与 krino 的两档取自 dataviz skill 的一版（本记录所用的校验器同版，第 6、8 槽为 `#008300`、`#e34948`/`#e66767`）；`NEW_SLOTS` 第 6、8 槽与另一版的第 6、8 槽逐字相同。本 PR 之前即如此，不改。

## 检查

在 koine@`db5170de` 上运行，重任务经 `heavy.sh`，日志在工件目录：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck`、`native:build` | 通过 |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录与所改各页没有诊断；OD-D413 的决定者为本记录 |
| vitest 全跑（`LEDGER_NATIVE_REQUIRED=1`） | 2648 个通过、3 个跳过；4 个失败都在 `tests/ledger/test-service.test.ts`，因工件目录下的 TMPDIR 超过 socket 路径的上限，换短 TMPDIR 重跑该文件 6 个都通过 |
| `ci-extract`：克隆中以 main 的 koine@`44a12a30` 为第一父合本分支 | 通过，warning 5 条与登记表相符 |

合入 main koine@`f9a91fda` 并改正之后，协调会话在 koine@`598e7638` 上重跑 diff-check、typecheck、`--worktree` 数据包（error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0）、merge-tree 与模拟合并 `18bdf8d8` 上的 `ci-extract`，都过（工件目录 `checks-coord/598e7638/`、`sim-598e7638/`）；其后只改本记录，全量 vitest 由 CI 跑。

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`cff1b64f`，结论“改后可合并”：中 1（深色正常视觉最差的相邻对是 krino 对第 7 槽 17.8，不在五个项目之间），低 5；独立复算 326 种键表行序都过相邻对校验，第 7 槽取青色成立，无须负责人定。报告在工件目录 `reviewer/report.md`，SHA-256 `ee5fa2e266a246678111280ce9d064b6d84ac5727d57e3fe65c654162c4b5866`。协调会话照改了中 1 与低 1–5（低 1 在 PR 正文，低 4 改 `LOGO_COLORS` 的注释）。核对 1 名（未参与编写与复核）看 koine@`af6a66fb`，结论“通过”，低 2（上面第二条“（低）”改写为参考调色板没有钉版本；PR 正文一行读数的写法），都已照改；报告在工件目录 `verifier/report.md`，SHA-256 `1a8d80590c1fbc37781ffb91275330e81d4278e79057b16fcc4b1746f7629bf5`。

## 告知

本 PR 改共享页面 `progress/projects/koine-0.3.md`（“已决定”加 OD-D413 一行）。照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 的“共享页面的改动”，开 PR 时由协调会话告知 krepi、kalyx、kosmo、kyto 的项目会话，并告知 krino 的项目会话它在站点上的颜色：开 PR 的告知在 2026-12-10T17:43:41Z 之前发出（与 koine#1113–koine#1116 同一则），合并之前另告。站点上看到新颜色，要等 main 发布的新镜像由 homelab PR 换上，那个 PR 经负责人批准。

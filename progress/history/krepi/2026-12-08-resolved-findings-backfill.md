---
kind: review
date: 2026-12-08
baseline: [koine@f372bbeb]
prs: [casxi-build#249, casxi-build#382, casxi-build#401, casxi-build#460, casxi-build#469, koine#646, koine#648, koine#841, krepi#26, krepi#100, kosmo#11, kalyx#26]
merges: [krepi@cbcb10e, krepi@444b131, kosmo@1cf95eb, kalyx@a9e8382]
resolves: [KD-18, KD-20, KD-27, KD-42, KD-62, KD-70, KD-71, KD-80, KD-93, KD-95, KD-134, KD-259, KD-313]
---

# krepi 0.1 发现的补记录：13 条 RESOLVED（2026-12-08）

- 日期：2026-12-08（America/Los_Angeles）。
- 性质：补记录，`kind: review`，不带 `task`（[ADR-0082](../../../docs/decisions/0082-koine-findings-ledger.md) 决策 6；[ADR-0081](../../../docs/decisions/0081-koine-record-fields.md) 决策 27）。13 条发现在 [krepi 0.1 状态页](../../projects/krepi-0.1.md#已处置) 的已处置表中已是 RESOLVED，但没有任何记录的 `resolves` 列出它们；导入器照状态页读的宣称不含 RESOLVED，这 13 条由对账器从本记录推出。本记录逐条写处置它的 PR 与合并提交，以及把状态页改为 RESOLVED 的 PR。状态页只在 13 行的处置一格末尾加本记录的链接，不改状态与其余文字；不改计划与任务行，不开工任务，不计任何任务的预算。
- 依据：负责人决定 `krepi-349`（补记录现在做）与 `krepi-350`（本会话起草，1 名复核；记录自行合并），回答文件在项目组工件目录 `artifacts/krepi/answers/`（不入库）。ADR-0082 依据 5 记 krepi 的答复：请 koine 在导入的候选表生成之前告知时点，补写由 krepi 先问负责人（现由 `krepi-349` 定为现在做）；决策 25 定补记录由各项目自己写，C01 的候选确认中核对它已合并。
- 基线：`koine@f372bbeb`。13 行在 `koine@f372bbeb:progress/projects/krepi-0.1.md:271–469` 的已处置表中，状态都是 RESOLVED；同一提交上 `progress/history/` 各记录的 `resolves` 都不含这 13 条。承接任务除 KD-27（`kosmo/0.1/F00/T04`）与 KD-70、KD-71（`krepi/0.1/F00/T06`）外都是“—”；这两个任务都已关闭，补记录不要求承接为空（ADR-0082 决策 6）。

## 逐条

| 发现 | 处置它的 PR 与合并提交 | 处置 | 改为 RESOLVED |
| --- | --- | --- | --- |
| KD-18 | casxi-build#460，`casxi-build@d044c54d`（2026-11-17） | `casxi-build@d044c54d:docs/architecture/kernel-formal-verification.md:90` 与 `:160` 写出 ADR-0021 决策 4 选定的执行模型 (a) | casxi-build#469 |
| KD-20 | casxi-build#249，`casxi-build@d3c97daa`（2026-11-08） | `docs/architecture/cas-system-codesign.md` 把写时复制移出优化清单，改为指向 ADR-0021 的 VM-1 与 0.2「内存对象 v2」 | casxi-build#382 |
| KD-27 | kosmo#11，`kosmo@1cf95eb`（2026-11-14）；kalyx#26，`kalyx@a9e8382`（2026-11-10） | 两仓的 `xtask/src/receipt.rs` 改用 `serde_json` 写收据：kosmo 一半是 `kosmo/0.1/F00/T04#D5`，kalyx 一半是 `kalyx/0.2/V00/T00` | casxi-build#401 |
| KD-42 | krepi#100，`krepi@444b131`（2026-12-02） | 不属任务的维护 PR（OD-K56）：`.githooks/commit-msg` 的标题照 Unicode 字符计，不随 shell 与 locale；其余仓库的同名钩子转各线 | koine#841 |
| KD-62 | 同 KD-18 | `casxi-build@d044c54d:docs/architecture/cas-system-codesign.md:45` 写定采用 futex 式的地址等待，含义照 [ADR-0034](../../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 4 | casxi-build#469 |
| KD-70 | krepi#26，`krepi@cbcb10e`（2026-11-09） | 经计划变更（casxi-build#272）并入 `krepi/0.1/F00/T06` 批 3：运行记录对名字含表达式的作业也读出时限（[批 3 记录](2026-11-09-f00-t06-batch3.md)） | casxi-build#382 |
| KD-71 | 同 KD-70 | 同一计划变更并入批 3：`.github/scripts/deadline.sh` 把 INT、TERM 转给主命令，被取消的 check 上传了 `interrupted` 收据 | casxi-build#382 |
| KD-80 | 同 KD-18 | [ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md) 决策 38 的 B1-27：目标全集 IF-21 第 2 项写明“内核建立时的初始状态”；krepi 一侧此前已由 krepi#28（`krepi@c3a40c7`）写入 | casxi-build#469 |
| KD-93 | 同 KD-18 | ADR-0052 决策 48 的 B2-26：页归属表归 `krepi/0.1/V01/T00`；直接映射启动后不拆块，与 S6a 一致 | casxi-build#469 |
| KD-95 | 同 KD-18 | 目标全集 DR09 的三处措辞照核对结果改写，编号与含义不变 | casxi-build#469 |
| KD-134 | 同 KD-18 | ADR-0052 决策 31（D25）：调用依赖错误列为第三类声明的全局流，ipc 契约不改；krepi `docs/security.md` 的两处另登 KD-206 | casxi-build#469 |
| KD-259 | koine#646，`koine@24d761be`（2026-11-24） | [ADR-0065](../../../docs/decisions/0065-krepi-portability.md) 决策 21：可移植性原则自 0.2 实例化起生效，0.1 的任务行、判据、预算与审查不变 | koine#648 |
| KD-313 | 同 KD-42 | 同一维护 PR：标题之后须为空行，Merge、Revert、`fixup!`、`squash!` 照旧放行 | koine#841 |

- 改为 RESOLVED 的 PR 与合并提交：
  - casxi-build#469（`casxi-build@35e390a4`，2026-11-17）：ADR-0052 征询中 krepi 0.1 答复，casxi-build#460 合入之后改状态页时，把它回答或顺带改了的六条移进已处置（`koine@f372bbeb:docs/decisions/0052-krepi-long-term-plan.md:1508`），本 PR 照此移行；
  - casxi-build#382（`casxi-build@0532da58`，2026-11-13）：KD-20 的行在处置它的 casxi-build#249 中照当时的做法删去；KD-70、KD-71 的行在把它们并入批 3 的计划变更 casxi-build#272 中删去，早于处置它们的 krepi#26；本 PR 把三行恢复为 RESOLVED；
  - casxi-build#401（`casxi-build@5d793e86`，2026-11-14）；
  - koine#648（`koine@86eab107`，2026-11-24）：`krepi/0.1/V01/T01` 的[停止记录](2026-11-24-v01-t01-stop.md)照 ADR-0065 移行，写明处置者是 ADR-0065，所以没有列入 `resolves`；
  - koine#841（`koine@a99e7693`，2026-12-02）。
  - 每一个都逐个读了合并前后的状态页：合并前该行不是 RESOLVED（或已被删去），合并后是。
- 本记录只写 `resolves`，不写 `findings`：13 条都已在状态页登记。

## 审查

- 级 0，1 轮、1 个视角、1 个代理（负责人决定 `krepi-350`）。另有 1 个检索代理先取证，本会话逐条以 `gh pr view` 与合并前后的状态页核对后写入；检索给的 koine 一侧提交是 PR 的 head，已换成合并提交。
- 第 1 轮看 `koine@a9b28927`：修改后可提交，必改 2、建议 2、nit 4；必改、建议与 nit 1–3 都已采纳并改在本记录中，nit 4 只供参考、不要求改。必改是 KD-18、KD-62 的行号引文改为钉提交，以及依据 5 的请求方向写反；建议是写明 casxi-build#469 移行所依的答复，以及分开写三行被删的两种情形。状态页与 YAML 头不改。报告存在项目组工件目录 `artifacts/krepi/backfill-13/review/`（报告 `record-level0.md`，SHA-256 `33814beed32f45059e96907d908e50806935787af7a784a7b5e15e1c905c1f08`）。

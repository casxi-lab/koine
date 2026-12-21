// SYNTHETIC sample registers (T15, `## 样件登记`) for the cases of koine/0.3/A04/T06 (0.3's DD-438; 护栏 8): the five
// samples of a closed kyto 0.1 page and one new sample of kyto 0.2, invented (no row of kyto's real page). The git
// pages are tests/status/samples.test.ts's, the pointer pages tests/ledger/read-export.test.ts's.

/** T15's header and delimiter row. */
export const SAMPLE_HEADER = ['| 样件（型号） | 依据 | 数量 | 状态 | 记录 |', '| --- | --- | --- | --- | --- |'];

/** The five rows of the closed kyto 0.1 page, one of each state and none to four record links. */
export const ROWS_01 = [
  '| 开发板甲（样例） | 负责人自备，[ADR-0901](../../docs/decisions/0901-sample-board.md) 决策 1；用途：开发板 | 各 1 | 已开箱 | [到货记录](../history/kyto/2026-11-11-board-arrival.md)、[开箱记录](../history/kyto/2026-11-11-board-unboxing.md) |',
  '| 测量板乙（样例） | 负责人 2026-11-08 的采购授权（TS-11）；用途：实验台 | 2 | 已到货 | [下单记录](../history/kyto/2026-11-14-meter-order.md)、[到货记录](../history/kyto/2026-11-18-meter-arrival.md) |',
  '| 评估板丙（样例） | 负责人自备；用途：评估 | 1 | 已下单 | [下单记录](../history/kyto/2026-11-14-eval-order.md) |',
  '| 面板丁（样例） | 负责人 2026-12-15 的采购授权（TS-11） | 2 块 | 已授权未下单 | [决策记录](../history/kyto/2026-12-15-e00-t00-decision.md) |',
  '| 微控制器戊（样例） | 负责人 2026-12-15 的采购授权（TS-11） | 5 颗 | 已授权未下单 | — |',
];

/** The one new sample of kyto 0.2 (shape (ii)). */
export const NEW_ROW = '| 试验板己（样例） | 负责人 2026-12-21 的采购授权（TS-11） | 1 | 已授权未下单 | — |';

/** `## 样件登记` with `rows`, as a page writes it (a sentence, then T15). */
export const sampleSection = (rows: readonly string[]): string[] =>
  ['## 样件登记', '', '负责人授权的样件登记在此（样例）。', '', ...SAMPLE_HEADER, ...rows, ''];

/**
 * The five samples of ROWS_01 but their id and source (D3 (a): before and after the fix the same, the id aside): title
 * (the model, plain), basis, quantity and state (the cells as written) and records (the 记录 links, resolved).
 */
export const SAMPLES_01 = [
  {
    kind: 'sample', project: 'kyto', title: '开发板甲（样例）', basis: '负责人自备，[ADR-0901](../../docs/decisions/0901-sample-board.md) 决策 1；用途：开发板',
    quantity: '各 1', state: '已开箱', records: ['progress/history/kyto/2026-11-11-board-arrival.md', 'progress/history/kyto/2026-11-11-board-unboxing.md'],
  },
  {
    kind: 'sample', project: 'kyto', title: '测量板乙（样例）', basis: '负责人 2026-11-08 的采购授权（TS-11）；用途：实验台',
    quantity: '2', state: '已到货', records: ['progress/history/kyto/2026-11-14-meter-order.md', 'progress/history/kyto/2026-11-18-meter-arrival.md'],
  },
  { kind: 'sample', project: 'kyto', title: '评估板丙（样例）', basis: '负责人自备；用途：评估', quantity: '1', state: '已下单', records: ['progress/history/kyto/2026-11-14-eval-order.md'] },
  {
    kind: 'sample', project: 'kyto', title: '面板丁（样例）', basis: '负责人 2026-12-15 的采购授权（TS-11）', quantity: '2 块', state: '已授权未下单',
    records: ['progress/history/kyto/2026-12-15-e00-t00-decision.md'],
  },
  { kind: 'sample', project: 'kyto', title: '微控制器戊（样例）', basis: '负责人 2026-12-15 的采购授权（TS-11）', quantity: '5 颗', state: '已授权未下单', records: [] },
];

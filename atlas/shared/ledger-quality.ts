// The ledger group of /quality (koine/0.3/A05/T02 D3; ADR-0076 decision 15: `/quality` 加台账诊断): the
// diagnostic codes it shows, in the order of the task row, with the label of each. The extractor writes
// all but the first (extractor/ledger-quality.ts); `ledger-reconcile-mismatch` is the reconciler's
// (koine/0.3/A05/T01: its hourly self-check and the periodic review, whose diagnostics the pusher adds to
// the bundle), which /quality only shows (a sample diagnostic stands in until it is wired).

export const LEDGER_QUALITY: readonly { code: string; label: string }[] = [
  { code: 'ledger-reconcile-mismatch', label: '对账不符' },
  { code: 'ledger-claim-rejected', label: '被驳回的宣称' },
  { code: 'ledger-claim-stale', label: '待证过久而 PR 已关闭' },
  { code: 'ledger-export-lag', label: '导出滞后' },
  { code: 'ledger-shadow-diff', label: '影子差异' },
  { code: 'ledger-pr-unlinked', label: '未关联的 PR' },
];

/** Whether a diagnostic code belongs to the ledger group of /quality. */
export const isLedgerQuality = (code: string): boolean => LEDGER_QUALITY.some(x => x.code === code);

/** Days a claim may stay pending before /quality lists it (`ledger-claim-stale`). */
export const CLAIM_STALE_DAYS = 3;

/** The reason the reconciler writes when it rejects the pending claims of a pull request closed without merging (koine/0.3/A05/T01 D1). */
export const CLOSED_WITHOUT_MERGE = /was closed without merging/;

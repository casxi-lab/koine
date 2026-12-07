// The reasons of `claim.reject` events that a reader recognises, in one place: the reconciler writes them
// (atlas/ledger/reconcile/reconcile.ts, koine/0.3/A05/T01 D1) and the ledger group of /quality reads them
// (atlas/extractor/ledger-quality.ts, `ledger-claim-stale`; koine/0.3/A05/T02 D3, review 1 M3). A change of
// the wording changes both sides, so no reader reads a fact from free text that only happens to match.

const CLOSED = /^the pull request (\S+) was closed without merging$/;

/** The reason of the rejection of a pending claim whose pull request (`koine#<n>`) closed without a merge. */
export function closedWithoutMergeReason(pullRequest: string): string {
  return `the pull request ${pullRequest} was closed without merging`;
}

/** Whether `reason` is closedWithoutMergeReason's: the claim's pull request closed without a merge. */
export function isClosedWithoutMerge(reason: string | undefined): boolean {
  return CLOSED.test(reason ?? '');
}

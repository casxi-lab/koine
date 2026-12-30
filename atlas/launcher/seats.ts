// Whether one more task may be opened (koine/0.4/A02/T01, design rows 70 to 77). The fourth batch counts here: the limits
// from the config, the tasks of the roster that the ledger has as open, and the sessions the accounts have beside these.

/** What is full, for a session to be opened in this account: all seats together, or the account's. Nobody counts yet. */
export function whatIsFull(_account: number): 'total' | 'account' | undefined {
  return undefined;
}

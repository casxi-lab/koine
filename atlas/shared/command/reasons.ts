// Why the verifier refused a command (koine/0.4/A02/T00 D2): our own short codes, written in its audit log and
// reported to the site, which says each in words. Never a text of the package that checks the signature: those
// carry values of the message and change with its versions.

export const REASONS = [
  // the command
  'too-large', 'malformed', 'not-enabled',
  // the passkey and its assertion
  'no-assertion', 'assertion-form', 'key-unknown', 'key-revoked', 'type', 'origin', 'cross-origin', 'rp-id', 'user-present', 'user-verified', 'challenge', 'signature',
  // when, and whether it was here before
  'expired', 'early', 'nonce-used', 'number-taken', 'replayed',
  // what it is about
  'object-mismatch', 'question-unknown', 'question-altered', 'question-answered', 'not-an-option', 'answer-number-taken',
  'withdrawn', 'answer-stands', 'not-withdrawable', 'already-withdrawn', 'already-started',
  // the ledger's guards; and a command signed before anything could be written there, or before the Mac's record of what was signed was made anew
  'ledger', 'trial', 'before-recovery',
  // another command for the same task is not over yet
  'in-hand',
] as const;
export type Reason = (typeof REASONS)[number];
/** Of a command that is void since its passkey is revoked (`key-revoked` too), and only on the Mac: nothing shows whether it was done, or the ledger does not take that it is void. */
export const HERE = 'key-revoked-here';

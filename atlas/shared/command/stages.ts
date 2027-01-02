// How far a command of the owner's has got on its way to being carried out (koine/0.4/A02/T01, design rows 45 to 49 and 58;
// progress/data/koine-0.4/a02-t01-states.tsv), and what each stage allows. That is one thing, and what the ledger says of the command
// another (the verifier's `Status`): neither moves the other. A command that waits for the ledger, or is withdrawn, void, refused or
// used by a batch, says so itself and needs no stage.

export interface Rule {
  /** Nothing more comes of it here: another command for the same task is taken. */
  over: boolean;
  /**
   * Whether it can still be taken back: `later`, once it is known whether the launcher has it; `ledger`, for it was not done and
   * will not be, so that only what the ledger says of it changes. What can be taken back is void, too, when its passkey is revoked.
   */
  withdraw: 'yes' | 'later' | 'no' | 'ledger';
}

export const STAGES = {
  /** Accepted, and not handed to the launcher, or come back from it. */
  queued: { over: false, withdraw: 'yes' },
  /** Written down as handed over; the launcher may have it. */
  given: { over: false, withdraw: 'later' },
  /** The session's record has it. */
  delivered: { over: false, withdraw: 'no' },
  done: { over: true, withdraw: 'no' },
  'not-followed': { over: true, withdraw: 'no' },
  'no-report': { over: true, withdraw: 'no' },
  merged: { over: true, withdraw: 'no' },
  /** It ended before anything of it was sent. */
  'not-done': { over: true, withdraw: 'ledger' },
  /** Nobody can tell whether it was done. */
  unknown: { over: true, withdraw: 'no' },
  /** About a whole stage: the owner hands it to the project session himself. */
  relayed: { over: true, withdraw: 'ledger' },
  /** Taken from the ledger when the verifier's own files were lost: as good as used. */
  counted: { over: true, withdraw: 'no' },
} as const satisfies Record<string, Rule>;
export type StageName = keyof typeof STAGES;

/**
 * What a command in the queue waits for: a session that cannot take it now, 继续 of its task, the ledger agent (or that it is
 * a newer one, reads the plan of the task's stage, or has read the main that the command was signed on), the launcher.
 */
export const WAITS = ['busy', 'paused', 'ledger', 'agent-old', 'plan-unread', 'main-old', 'launcher', 'launcher-old', 'app-closed', 'app-signed-out', 'app-account', 'app-unread', 'handing', 'old-open', 'no-note'] as const;
/** Those of them that are of the Antigravity App (koine/0.4/A02/T04): it does not run, nobody is signed in, somebody else is (`detail`: which account, or `other`), or it cannot be read. */
export const AWAY = ['app-closed', 'app-signed-out', 'app-account', 'app-unread'] as const satisfies readonly Waits[];
export const isAway = (reason: string | undefined): reason is (typeof AWAY)[number] => AWAY.some(w => w === reason);
/** And those of a handing over (koine/0.4/A03/T01): the stage is being handed over; the old session, which is one of the app, is still open; it is closed, and there is no note, or `detail` of them. */
export const HANDING = ['handing', 'old-open', 'no-note'] as const satisfies readonly Waits[];
export const isHanding = (reason: string | undefined): reason is (typeof HANDING)[number] => HANDING.some(w => w === reason);
export type Waits = (typeof WAITS)[number];
/** A start with this in the place of a workspace is for the App, and its account one of the App's; `antigravity-1` is that in a `detail`. */
export const ANTIGRAVITY = 'antigravity';
/** The steps that are said in a session there. All else but a stop and a restart is not done in one. */
export const APP_STEPS: readonly unknown[] = ['open-batch', 'write-stop', 'close', 'unblock'];

/** Why one was not done that the launcher did not end: its own reasons are in launcher/protocol.ts. */
export type Ended =
  | 'premise' // what it was signed for has changed since
  | 'no-account' // the start of a task by an advance: a dispatch names the account
  | 'before-launcher' // signed while there was nobody to carry it out; `detail` removed: there was, and nobody any more before it was handed over
  | 'no-launcher' // five minutes old, and the launcher has not been there
  | 'too-late' // five minutes old, and something else held it up
  | 'too-old'; // of a handing over: a day old

/** A stage as the site is told of it. */
export interface Stage {
  at: StageName;
  reason?: string;
  detail?: string;
  /** Of `delivered`: its turn is over without a word, and a command in the background may still have it report, or the ledger may. */
  over?: true;
  /** Of `queued`: since when it waits for this. Of a message that got there, whatever came of it: when it did (UTC, to the second). */
  since?: string;
}

// What the ledger agent and those who ask it have in common, and nothing of either.

/** Milliseconds of the clock that all processes of the machine share and that nobody sets: a moment one of them names is the same for another. */
export const machineMs = (): number => Number(process.hrtime.bigint() / 1_000_000n);

/** Tasks that the verifier names in one question. */
export const TASKS = 200;

/** Milliseconds of the clock that all processes of the machine share and that nobody sets: a moment one of them names is the same for another. */
export const machineMs = (): number => Number(process.hrtime.bigint() / 1_000_000n);

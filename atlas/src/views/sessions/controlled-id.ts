/** Where on /sessions the card of a session of the launcher's is, by the first eight characters of its id. */
export const controlledId = (session: string): string => `controlled-${session}`;

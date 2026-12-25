// One `git fetch` at a time in a clone (koine/0.4/A05/T01 D4, DD-546). The agent's reading of main, the reconciler and the
// import fetch the same clone, and one event of GitHub's wakes the first two together: of two fetches at once, the second
// may find the lock of `origin/main` taken and fail. So each waits for those asked before it in this process, however they
// ended; each has a time limit of its own (exec.ts), so none waits for good.

const last = new Map<string, Promise<unknown>>();

/** `git fetch origin` in the clone `repo`, by `run`, once those asked before are done. */
export async function fetchOrigin(repo: string, run: (args: string[]) => Promise<unknown>): Promise<void> {
  const fetched = (last.get(repo) ?? Promise.resolve()).then(() => run(['fetch', '--quiet', 'origin']));
  last.set(repo, fetched.catch(() => undefined));
  await fetched;
}

// Pull requests closed without merging (koine/0.3/A05/T01 D1, inventory row 7; OD-D279 question 3):
// git cannot tell a closed pull request from an open one, so the reconciler reads GitHub's REST API
// with a fine-grained token of the agent's user, for koine only, with Pull requests: Read and nothing
// else (deploy/README.md, Deployment items). It reads the closed pull requests updated after the last
// one it handled (pages of 100, newest first, until one is older), keeps those closed without a
// merge, and the files each changed; and, when it needs them, the files of the open ones. A token
// that is missing or refused is an alarm, never a rejection.

export interface ClosedPull {
  number: number;
  /** `closed_at`, `YYYY-MM-DDTHH:MM:SSZ`. */
  closedAt: string;
  files: string[];
}

export interface PullsReader {
  /** Pull requests closed without a merge after `since` (a `closed_at`), oldest first. */
  closedUnmerged(since: string | undefined): Promise<ClosedPull[]>;
  /** The files the open pull requests change. */
  openFiles(): Promise<Set<string>>;
}

export interface GithubOptions {
  /** `owner/name`. */
  repo: string;
  token: string;
  api?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

interface PullJson { number: number; closed_at: string | null; merged_at: string | null; updated_at: string }

export function githubPulls(o: GithubOptions): PullsReader {
  if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(o.repo)) throw new Error(`not a repository: ${o.repo}`);
  const api = (o.api ?? 'https://api.github.com').replace(/\/$/, '');
  const f = o.fetch ?? fetch;
  async function get<T>(path: string): Promise<T> {
    const r = await f(`${api}${path}`, {
      headers: { authorization: `Bearer ${o.token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
      signal: AbortSignal.timeout(o.timeoutMs ?? 30_000),
    });
    if (!r.ok) throw new Error(`GitHub ${path.split('?')[0]}: ${r.status}`);
    return (await r.json()) as T;
  }
  async function files(n: number): Promise<string[]> {
    const out: string[] = [];
    for (let page = 1; page <= 30; page++) {
      const batch = await get<{ filename: string }[]>(`/repos/${o.repo}/pulls/${n}/files?per_page=100&page=${page}`);
      out.push(...batch.map(x => x.filename));
      if (batch.length < 100) break;
    }
    return out;
  }
  return {
    async closedUnmerged(since) {
      const found: PullJson[] = [];
      for (let page = 1; ; page++) {
        const batch = await get<PullJson[]>(`/repos/${o.repo}/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=${page}`);
        for (const p of batch) if (p.closed_at && !p.merged_at && (since === undefined || p.closed_at > since)) found.push(p);
        // updated_at ≥ closed_at: once a page reaches back to `since`, no later page holds a newer close.
        if (batch.length < 100 || (since !== undefined && batch[batch.length - 1].updated_at <= since)) break;
      }
      found.sort((a, b) => (a.closed_at! < b.closed_at! ? -1 : a.closed_at! > b.closed_at! ? 1 : a.number - b.number));
      const out: ClosedPull[] = [];
      for (const p of found) out.push({ number: p.number, closedAt: p.closed_at!.replace(/\.[0-9]+Z$/, 'Z'), files: await files(p.number) });
      return out;
    },
    async openFiles() {
      const out = new Set<string>();
      for (let page = 1; ; page++) {
        const batch = await get<PullJson[]>(`/repos/${o.repo}/pulls?state=open&per_page=100&page=${page}`);
        for (const p of batch) for (const x of await files(p.number)) out.add(x);
        if (batch.length < 100) break;
      }
      return out;
    },
  };
}

// Pull requests closed without merging (koine/0.3/A05/T01 D1, inventory row 7; OD-D279 question 3):
// git cannot tell a closed pull request from an open one, so the reconciler reads GitHub's REST API
// with a fine-grained token of the agent's user, for koine only (deploy/README.md, Deployment items).
// It reads the closed pull requests updated at or after the last close it handled (pages of 100,
// newest first, until one is older), keeps those closed without a merge, and the files each changed;
// and, when it needs them, the files of the open ones. Only the repository's own pull requests count, those whose
// head is a branch of it: koine is public, and one from a fork, by anyone, neither rejects a claim nor keeps one from
// being rejected (DD-520); its files are not asked for. A token that is missing or refused is an
// alarm, never a rejection; GitHub's rate limit (403 or 429 with `retry-after`, or no requests left
// until `x-ratelimit-reset`) is `RateLimited`, and the reconciler waits until then (review 1 L4).

export interface ClosedPull {
  number: number;
  /** `closed_at`, `YYYY-MM-DDTHH:MM:SSZ`. */
  closedAt: string;
  files: string[];
}

/** GitHub asked to wait: `retryAfter` seconds, or until `reset` (`YYYY-MM-DDTHH:MM:SSZ`). */
export class RateLimited extends Error {
  constructor(readonly retryAfter: number | undefined, readonly reset: string | undefined) {
    super(`GitHub's rate limit: wait ${reset !== undefined ? `until ${reset}` : `${retryAfter ?? 60} s`}`);
  }

  /** When to ask again, from the time now. */
  until(now: string): string {
    if (this.reset !== undefined) return this.reset;
    return `${new Date(Date.parse(now) + (this.retryAfter ?? 60) * 1000).toISOString().slice(0, 19)}Z`;
  }
}

export interface PullsReader {
  /** The repository's own pull requests closed without a merge at or after `since` (a `closed_at`), oldest first. */
  closedUnmerged(since: string | undefined): Promise<ClosedPull[]>;
  /** The files its own open pull requests change. */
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

/** `head.repo`: the repository its branch is in; null when that fork is gone. `base.repo`: the one it is a pull request of. */
interface PullEnds { head: { repo: { full_name: string } | null }; base: { repo: { full_name: string } } }
interface PullJson extends PullEnds { number: number; closed_at: string | null; merged_at: string | null; updated_at: string }

export const GITHUB_API = 'https://api.github.com';

/** What every request to GitHub's REST API carries. A token that cannot be in a header is refused here: `fetch` would name it whole in its error, which goes to the log. */
export function githubHeaders(token: string): { authorization: string; accept: string; 'x-github-api-version': string } {
  if (!/^[\x21-\x7e]+$/.test(token)) throw new Error('the GitHub token is not one line of printable characters');
  return { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
}

/** Whether its branch is in the repository itself, not in a fork (DD-520): by GitHub's name for both, which a rename changes and a config may not follow. */
export const ownPull = (p: PullEnds) => p.head.repo?.full_name === p.base.repo.full_name;

/** The wait that the headers of a 403 or a 429 ask for; undefined when they name none. */
export function rateLimited(headers: Headers | undefined): RateLimited | undefined {
  const h = (k: string) => headers?.get(k) ?? null;
  const after = h('retry-after');
  const reset = h('x-ratelimit-reset');
  if (after !== null && /^[0-9]+$/.test(after)) return new RateLimited(Number(after), undefined);
  if (h('x-ratelimit-remaining') === '0' && reset !== null && /^[0-9]+$/.test(reset)) return new RateLimited(undefined, `${new Date(Number(reset) * 1000).toISOString().slice(0, 19)}Z`);
  return undefined;
}

export function githubPulls(o: GithubOptions): PullsReader {
  if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(o.repo)) throw new Error(`not a repository: ${o.repo}`);
  const api = (o.api ?? GITHUB_API).replace(/\/$/, '');
  const f = o.fetch ?? fetch;
  async function get<T>(path: string): Promise<T> {
    const r = await f(`${api}${path}`, {
      headers: githubHeaders(o.token),
      signal: AbortSignal.timeout(o.timeoutMs ?? 30_000),
    });
    const wait = r.status === 403 || r.status === 429 ? rateLimited(r.headers) : undefined;
    if (wait) throw wait;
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
        // At or after `since`: another pull request may close in the same second as the last one handled.
        for (const p of batch) if (ownPull(p) && p.closed_at && !p.merged_at && (since === undefined || p.closed_at.replace(/\.[0-9]+Z$/, 'Z') >= since)) found.push(p);
        // updated_at ≥ closed_at: once a page reaches back before `since`, no later page holds a newer close (the whole page, forks' too).
        if (batch.length < 100 || (since !== undefined && batch[batch.length - 1].updated_at < since)) break;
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
        for (const p of batch.filter(ownPull)) for (const x of await files(p.number)) out.add(x);
        if (batch.length < 100) break;
      }
      return out;
    },
  };
}

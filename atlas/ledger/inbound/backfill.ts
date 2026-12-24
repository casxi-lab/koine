// The backfill of the server's run table (koine/0.4/A00/T00 D3; atlas/deploy/README.md, GitHub's events). GitHub does
// not send a lost delivery again, and a repository without a webhook sends none, so every minute the ledger agent
// reads the same objects from GitHub's REST API and posts them to the server: the head of main, the pull requests
// by their last change, and the checks and reviews of those that are open or closed a short while ago. Whose an
// object is and which of two versions stays, the server alone decides, by the rules it has for a delivery; here a
// value is only cut to the fields the server reads.
//
// - GitHub is asked with the ETag of its last answer. A 304 costs nothing of the hourly limit and sends nothing. An
//   ETag is used for ten minutes: GitHub's times are whole seconds, so of two deliveries of one second the wrong
//   one may stay in the table, and only an answer that comes whole can mend it.
// - An ETag is kept once the server has the rows it stands for; else a post that failed would be a 304 for ever.
// - A table under another name is empty: every ETag is dropped, and the next round reads and sends everything.
// - What fails holds as little as it can, and is tried again after a time that doubles, up to ten minutes. A commit
//   whose checks do not come holds no other commit's; a kind the token may not read (a 403 on the checks) no other
//   kind; a repository no other one. A row the server refuses is left out, and the rest is sent. GitHub's rate
//   limit and a refused token hold everything, being the token's; so does a server that does not answer or does
//   not know the path, since nothing can be sent.
//
// It runs in the agent's process beside the sessions' requests, not in their turn, and never throws: what goes wrong is
// in its `status`.

import { checkServerUrl } from '../agent/server.ts';
import { GITHUB_API, githubHeaders, ownPull, RateLimited, rateLimited } from '../reconcile/github.ts';
import { InboundError, noAnswerReason, type GivenRow, type InboundServer } from './client.ts';
import { later, troubled, type Trouble } from './wake.ts';

const PAGE = 100;
const ETAG_SECONDS = 600;
/** The repositories' ten minutes end in five different rounds: asked for whole all in one, they would take most of its minute. */
const ETAG_SPREAD = 5;
/** How far back the first listing goes: a pull request closed before has no place in the table. */
const LISTED_SECONDS = 30 * 86_400;
const LISTED_PAGES = 30;
const OPEN_PAGES = 5;
/** How long after its close a pull request's checks and reviews are still read, those of the commit it became too: they end after the merge. */
const LINGER_SECONDS = 1800;
/** A commit of the repository's own is read until its checks have ended and the server has them, also when nothing else asks for it any more: for so long, and so many. */
const UNFINISHED_SECONDS = 6 * 3600;
const UNFINISHED_READ = 30;
/** Of one commit's checks, or one pull request's reviews. */
const EACH_PAGES = 10;
/** So many paths that fail one after the other: it is GitHub then, and the others are left for the next round. */
const FAILED_PATHS = 2;
/** The pull requests whose checks and reviews are read, the last changed first. Anyone can open one from a fork, so those are few. */
const OWN_READ = 60;
const FORKS_READ = 10;
/** The server takes 500 rows and 1 MiB at once. */
const MAX_ROWS = 500;
const MAX_BYTES = 900_000;
/** The rows of one repository left out in a round; with more of them refused, it is not the rows. */
const MAX_REFUSED = 20;
const ANSWER_MS = 15_000;
const FIRST_RETRY_SECONDS = 30;
const LAST_RETRY_SECONDS = 600;

interface Pull {
  number: number; state: string; draft: boolean; merged_at: string | null; merge_commit_sha: string | null; updated_at: string; closed_at: string | null;
  head: { sha: string; ref: string; repo: { full_name: string } | null }; base: { repo: { full_name: string } };
}
interface Commit { sha: string; commit: { committer: { date: string } } }
interface Check { id: number; name: string; head_sha: string; status: string; conclusion: string | null; started_at: string | null; completed_at: string | null }
interface Review { id: number; pull_request_url: string; state: string; commit_id: string | null; submitted_at: string; author_association: string }

interface Objects { push: Commit; pull_request: Pull; check_run: Check; pull_request_review: Review }
type Kind = keyof Objects;

/** The fields the server uses of each kind (its README has the list). */
const CUT: { [K in Kind]: (v: Objects[K]) => Objects[K] } = {
  push: v => ({ sha: v.sha, commit: { committer: { date: v.commit.committer.date } } }),
  pull_request: v => ({
    number: v.number, state: v.state, draft: v.draft, merged_at: v.merged_at, merge_commit_sha: v.merge_commit_sha, updated_at: v.updated_at, closed_at: v.closed_at,
    head: { sha: v.head.sha, ref: v.head.ref, repo: v.head.repo && { full_name: v.head.repo.full_name } }, base: { repo: { full_name: v.base.repo.full_name } },
  }),
  check_run: v => ({ id: v.id, name: v.name, head_sha: v.head_sha, status: v.status, conclusion: v.conclusion, started_at: v.started_at, completed_at: v.completed_at }),
  pull_request_review: v => ({
    id: v.id, pull_request_url: v.pull_request_url, state: v.state, commit_id: v.commit_id, submitted_at: v.submitted_at, author_association: v.author_association,
  }),
};

/** GitHub answered with another status than 200 or 304. */
class Refused extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}
/** GitHub refuses the token itself. */
class TokenRefused extends Error {}
class NoAnswer extends Error {}

/** What GitHub gave last for a path, when, and under which ETag. */
interface Kept { etag: string; at: string; values: unknown[] }
type Part = 'main' | 'pulls' | 'checks' | 'reviews';
/** The rows of the last round in which the server refused some: how many, and why the last of them. */
interface RowsRefused { at: string; rows: number; reason: string }
interface Repo {
  name: string;
  etagSeconds: number;
  kept: Map<string, Kept>;
  /** The newest `updated_at` of the last listing that went through: the next goes back to it. */
  since?: string;
  /** The head of main and the pull requests as last listed: while a list fails, the checks and reviews of these are read. */
  main?: Commit[];
  pulls?: Pull[];
  /** The commits whose checks are not known to have all ended and to be stored, and until when they are read for it. */
  unfinished: Map<string, string>;
  /** When each kind was last read, every path of it, and stored. */
  read: Partial<Record<Part, string>>;
  refused?: RowsRefused;
  /** By the kind, by the path of one commit's checks or one pull request's reviews, or `all`. */
  troubles: Record<string, Trouble>;
}
/** What one round read of a repository; `whole`: the kinds of which every path was read; `ended`: the commits whose checks have all ended. */
interface Round { rows: GivenRow[]; kept: Map<string, Kept>; whole: Part[]; ended: string[]; since?: string }
/** A round: the requests to GitHub, how many of them were a 304, the rows sent, and what GitHub says is left of the hour's requests. */
interface Counts { at: string; requests: number; unchanged: number; rows: number; left?: number }

export interface BackfillStatus {
  table?: string;
  /** The last round that ended. */
  last?: Counts;
  github?: Trouble;
  server?: Trouble;
  repos: Record<string, { read: Partial<Record<Part, string>>; refused?: RowsRefused; troubles?: Record<string, Trouble> }>;
}

export interface BackfillDeps {
  /** `owner/name`, as in the server's list. */
  repos: readonly string[];
  token: string;
  server: Pick<InboundServer, 'fill'>;
  api?: string;
  fetch?: typeof fetch;
  /** `YYYY-MM-DDTHH:MM:SSZ`. */
  now(): string;
  log?(m: string): void;
}

export interface InboundConfig { repos: string[]; tokenFile: string; everyMs: number; api?: string }

/** `inbound` of the agent's config. */
export function inboundConfig(value: unknown): InboundConfig {
  const c = value as { repos?: unknown; tokenFile?: unknown; everySeconds?: unknown; api?: unknown } | null;
  if (typeof c !== 'object' || c === null) throw new Error('inbound is not an object');
  const { repos, tokenFile, everySeconds = 60, api } = c;
  if (!Array.isArray(repos) || repos.length === 0 || !repos.every(r => typeof r === 'string' && /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(r))) throw new Error('inbound.repos is not a list of owner/name');
  if (typeof tokenFile !== 'string') throw new Error('inbound.tokenFile is not a path');
  if (typeof everySeconds !== 'number' || !Number.isInteger(everySeconds) || everySeconds < 10 || everySeconds > 3600) throw new Error(`inbound.everySeconds is a whole number from 10 to 3600, not ${JSON.stringify(everySeconds)}`);
  return { repos: [...new Set(repos as string[])], tokenFile, everyMs: everySeconds * 1000, ...(api === undefined ? {} : { api: checkServerUrl(String(api)).toString() }) };
}

/** The rows in posts the server takes. */
export function* posts(rows: readonly GivenRow[]): Generator<GivenRow[]> {
  let post: GivenRow[] = [];
  let bytes = 0;
  for (const row of rows) {
    const n = Buffer.byteLength(JSON.stringify(row)) + 1;
    if (post.length === MAX_ROWS || (post.length > 0 && bytes + n > MAX_BYTES)) {
      yield post;
      [post, bytes] = [[], 0];
    }
    post.push(row);
    bytes += n;
  }
  if (post.length > 0) yield post;
}

export class Backfill {
  private readonly repos: Repo[];
  private readonly api: string;
  private readonly headers: Record<string, string>;
  private busy = false;
  private table: string | undefined;
  /** How often the table was another one: what was read before the last time is not kept. */
  private tables = 0;
  private github: Trouble | undefined;
  private server: Trouble | undefined;
  private counts: Counts = { at: '', requests: 0, unchanged: 0, rows: 0 };
  private last: Counts | undefined;

  constructor(private readonly d: BackfillDeps) {
    this.repos = d.repos.map((name, i) => ({ name, etagSeconds: ETAG_SECONDS - 60 * (i % ETAG_SPREAD), kept: new Map(), unfinished: new Map(), read: {}, troubles: {} }));
    this.api = (d.api ?? GITHUB_API).replace(/\/$/, '');
    this.headers = githubHeaders(d.token);
  }

  /** For the agent's `status`. */
  status(): BackfillStatus {
    return structuredClone({
      ...(this.table === undefined ? {} : { table: this.table }), ...(this.last ? { last: this.last } : {}),
      ...(this.github ? { github: this.github } : {}), ...(this.server ? { server: this.server } : {}),
      repos: Object.fromEntries(this.repos.map(r => [r.name, { read: r.read, ...(r.refused ? { refused: r.refused } : {}), ...(Object.keys(r.troubles).length === 0 ? {} : { troubles: r.troubles }) }])),
    });
  }

  /** The table's name in an answer of the server's, the waker's too: another one than before has none of the rows sent; one that `lost` some may lack any. */
  tableIs({ name, lost }: { name: string; lost: boolean }): void {
    if (this.table !== undefined && (lost || this.table !== name)) {
      this.tables++;
      this.d.log?.(`ledger inbound: the server's run table ${lost ? 'lost rows' : 'is a new one'}: everything is read and sent again`);
      for (const r of this.repos) {
        r.kept.clear();
        delete r.since;
      }
    }
    this.table = name;
  }

  /** One round over the repositories; none while one is under way, or while GitHub or the server is to be left alone. */
  async tick(): Promise<void> {
    if (this.busy || this.waits(this.github) || this.waits(this.server)) return;
    this.busy = true;
    this.counts = { at: this.d.now(), requests: 0, unchanged: 0, rows: 0 };
    try {
      for (const r of this.repos) {
        if (this.waits(r.troubles.all)) continue;
        try {
          await this.round(r);
          delete r.troubles.all;
        } catch (e) {
          // A 400 is about a row of this repository, or the repository itself.
          if (e instanceof InboundError && e.status !== 400) return void (this.server = this.fails(this.server, e, 'the run table'));
          if (this.waits(this.github)) return;
          r.troubles.all = this.fails(r.troubles.all, e, r.name);
        }
      }
    } finally {
      this.last = this.counts;
      this.busy = false;
    }
  }

  private waits(t: Trouble | undefined): boolean {
    return t !== undefined && this.d.now() < t.again;
  }

  private fails(was: Trouble | undefined, e: unknown, what: string): Trouble {
    const now = this.d.now();
    const reason = (e as Error).message;
    if (reason !== was?.reason) this.d.log?.(`ledger inbound: ${JSON.stringify(what)}: ${JSON.stringify(reason)}`);
    const t = troubled(was, reason, now, FIRST_RETRY_SECONDS, LAST_RETRY_SECONDS);
    const asked = e instanceof RateLimited ? e.until(now) : '';
    return asked > t.again ? { ...t, again: asked } : t;
  }

  private async round(r: Repo): Promise<void> {
    const round: Round = { rows: [], kept: new Map(), whole: [], ended: [] };
    const { tables } = this;
    let cut: unknown;
    try {
      await this.read(r, round);
    } catch (e) {
      cut = e; // what was read before it is sent all the same
      if (e instanceof RateLimited || e instanceof TokenRefused) this.github = this.fails(this.github, e, 'GitHub');
    }
    await this.send(r, round.rows);
    if (tables === this.tables) {
      r.kept = cut === undefined ? round.kept : new Map([...r.kept, ...round.kept]);
      r.since = round.since ?? r.since;
      for (const sha of round.ended) r.unfinished.delete(sha);
    }
    for (const part of round.whole) r.read[part] = this.d.now();
    if (cut !== undefined) throw cut;
  }

  /** The server takes all rows of a post or none: one it refuses is left out, and the others are sent again. */
  private async send(r: Repo, rows: readonly GivenRow[]): Promise<void> {
    let refused: RowsRefused | undefined;
    for (const post of posts(rows)) {
      while (post.length > 0) {
        try {
          const a = await this.d.server.fill(post);
          this.server = undefined;
          this.counts.rows += post.length;
          this.tableIs({ name: a.table, lost: false });
          break;
        } catch (e) {
          const row = e instanceof InboundError && e.row !== undefined && (refused?.rows ?? 0) < MAX_REFUSED ? post[e.row - 1] : undefined;
          if (row === undefined) throw e;
          post.splice((e as InboundError).row! - 1, 1);
          const v = row.value as { id?: number; number?: number; sha?: string };
          refused = { at: this.d.now(), rows: (refused?.rows ?? 0) + 1, reason: `${row.kind} ${v.id ?? v.number ?? v.sha}: ${(e as Error).message.replace(/row [0-9]+: /, '')}` };
        }
      }
    }
    if (refused === undefined) return;
    if (refused.reason !== r.refused?.reason) this.d.log?.(`ledger inbound: ${JSON.stringify(r.name)}: a row left out: ${JSON.stringify(refused.reason)}`);
    r.refused = refused;
  }

  private async read(r: Repo, round: Round): Promise<void> {
    const main = await this.part(r, 'main', () => this.list(r, round, 'push', 'commits?sha=main&per_page=1'));
    if (main) {
      r.main = main;
      round.whole.push('main');
    }
    const pulls = await this.part(r, 'pulls', () => this.pulls(r, round));
    if (pulls) {
      r.pulls = pulls;
      round.whole.push('pulls');
    }
    const now = this.d.now();
    // Back from when all of it was last read and stored: during a long outage a pull request may have closed at its start.
    const since = [r.read.pulls, r.read.checks, r.read.reviews].filter(at => at !== undefined).sort()[0] ?? now;
    const recent = later(since, -LINGER_SECONDS);
    const live = (r.pulls ?? []).filter(p => p.state === 'open' || (p.closed_at ?? '') >= recent);
    const mine = live.filter(ownPull).slice(0, OWN_READ);
    const theirs = live.filter(p => !ownPull(p)).slice(0, FORKS_READ);
    const followed = [...mine, ...theirs];
    // The commit a pull request became is a head of main that may have moved on before its checks ended.
    const became = followed.flatMap(p => (p.merged_at !== null && p.merge_commit_sha !== null ? [p.merge_commit_sha] : []));
    const own = new Set([...(r.main ?? []).map(c => c.sha), ...mine.map(p => p.head.sha), ...became]);
    for (const [sha, until] of r.unfinished) if (until <= now) r.unfinished.delete(sha);
    for (const sha of [...r.unfinished.keys()].filter(sha => !own.has(sha)).slice(-UNFINISHED_READ)) own.add(sha);
    for (const sha of own) if (!r.unfinished.has(sha)) r.unfinished.set(sha, later(now, UNFINISHED_SECONDS));
    const commits = [...new Set([...own, ...theirs.map(p => p.head.sha)])];
    const checks = await this.part(r, 'checks', () => this.each(r, round, 'check_run', commits, sha => `commits/${sha}/check-runs`, (sha, all) => {
      if (all.every(c => c.status === 'completed')) round.ended.push(sha);
    }));
    if (checks) round.whole.push('checks');
    const reviews = await this.part(r, 'reviews', () => this.each(r, round, 'pull_request_review', followed.map(p => p.number), n => `pulls/${n}/reviews`));
    if (reviews) round.whole.push('reviews');
  }

  /** One of the four, unless it is to be left alone; what fails for it alone is its own trouble. */
  private async part<T>(r: Repo, part: Part, read: () => Promise<T>): Promise<T | undefined> {
    if (this.waits(r.troubles[part])) return undefined;
    try {
      const got = await read();
      delete r.troubles[part];
      return got;
    } catch (e) {
      // GitHub that does not answer the first question is asked no other.
      if (e instanceof RateLimited || e instanceof TokenRefused || (e instanceof NoAnswer && part === 'main')) throw e;
      r.troubles[part] = this.fails(r.troubles[part], e, `${r.name} ${part}`);
      return undefined;
    }
  }

  /** The pull requests changed since the last listing, and the open ones, which may have changed long before. */
  private async pulls(r: Repo, round: Round): Promise<Pull[]> {
    const since = r.since ?? later(this.d.now(), -LISTED_SECONDS);
    const found = new Map<number, Pull>();
    let newest: string | undefined;
    const pages = async (query: string, most: number, until: string) => {
      for (let page = 1; page <= most; page++) {
        const got = await this.list(r, round, 'pull_request', `pulls?${query}&per_page=${PAGE}&page=${page}`);
        for (const p of got) if (!found.has(p.number)) found.set(p.number, p);
        newest ??= got[0]?.updated_at;
        if (got.length < PAGE || got[got.length - 1].updated_at < until) break;
      }
    };
    // `state=all`: without it a close that was not delivered is not in the list
    await pages('state=all&sort=updated&direction=desc', LISTED_PAGES, since);
    await pages('state=open&sort=updated&direction=desc', OPEN_PAGES, '');
    round.since = newest ?? since;
    return [...found.values()];
  }

  /**
   * The checks of each commit, or the reviews of each pull request; `got` is given each one's. One GitHub no longer has
   * gives nothing. One that fails is a trouble of its own path, and the others are read, those without a trouble first.
   * False when not every one was read.
   */
  private async each<K extends 'check_run' | 'pull_request_review', X>(
    r: Repo, round: Round, kind: K, of: readonly X[], pathOf: (x: X) => string, got?: (x: X, values: Objects[K][]) => void,
  ): Promise<boolean> {
    const paths = new Set(of.map(pathOf));
    const end = kind === 'check_run' ? '/check-runs' : '/reviews';
    for (const path of Object.keys(r.troubles)) if (path.endsWith(end) && !paths.has(path)) delete r.troubles[path];
    const failedBefore = (x: X) => Number(r.troubles[pathOf(x)] !== undefined);
    let failed = 0;
    let whole = true;
    for (const x of [...of].sort((a, b) => failedBefore(a) - failedBefore(b))) {
      const path = pathOf(x);
      if (this.waits(r.troubles[path])) {
        whole = false;
        continue;
      }
      try {
        const values: Objects[K][] = [];
        for (let page = 1; page <= EACH_PAGES; page++) {
          const more = await this.list(r, round, kind, `${path}?per_page=${PAGE}&page=${page}`);
          values.push(...more);
          if (more.length < PAGE) break;
        }
        got?.(x, values);
      } catch (e) {
        if (e instanceof RateLimited || e instanceof TokenRefused || (e instanceof Refused && e.status === 403)) throw e;
        if (e instanceof Refused && (e.status === 404 || e.status === 422)) got?.(x, []);
        else {
          r.troubles[path] = this.fails(r.troubles[path], e, `${r.name} ${path}`);
          if (++failed === FAILED_PATHS) return false;
          whole = false;
          continue;
        }
      }
      delete r.troubles[path];
      failed = 0;
    }
    return whole;
  }

  /** The objects at a path of the repository, sent with this round when GitHub gives them anew. */
  private async list<K extends Kind>(r: Repo, round: Round, kind: K, path: string): Promise<Objects[K][]> {
    const now = this.d.now();
    const was = r.kept.get(path);
    const got = await this.ask(`/repos/${r.name}/${path}`, was && now < later(was.at, r.etagSeconds) ? was.etag : '');
    if (got === undefined) {
      round.kept.set(path, was!);
      return was!.values as Objects[K][];
    }
    const items = (kind === 'check_run' ? (got.body as { check_runs: unknown }).check_runs : got.body) as Objects[K][];
    const values = items.map(v => CUT[kind](v));
    round.kept.set(path, { etag: got.etag, at: now, values });
    // A review its writer has not submitted yet has no time; only the writer's own token is given it.
    for (const value of values) if ((value as unknown as Partial<Review>).state !== 'PENDING') round.rows.push({ kind, repo: r.name, value });
    return values;
  }

  /** GitHub's answer to a path, or undefined for a 304. */
  private async ask(path: string, etag: string): Promise<{ etag: string; body: unknown } | undefined> {
    const { counts } = this;
    counts.requests++;
    let res: Response;
    let text: string;
    try {
      res = await (this.d.fetch ?? fetch)(`${this.api}${path}`, {
        headers: { ...this.headers, ...(etag === '' ? {} : { 'if-none-match': etag }) }, signal: AbortSignal.timeout(ANSWER_MS),
      });
      text = await res.text();
    } catch (e) {
      throw new NoAnswer(`GitHub does not answer: ${noAnswerReason(e)}`);
    }
    const left = res.headers.get('x-ratelimit-remaining');
    if (left !== null) counts.left = Number(left);
    if (res.status === 401) throw new TokenRefused('GitHub refuses the token (401)');
    if (res.status === 403 || res.status === 429) {
      // The limit on many requests at once may come without a header, and then says so in words.
      const limit = rateLimited(res.headers) ?? (res.status === 429 || /rate limit/i.test(text) ? new RateLimited(undefined, undefined) : undefined);
      if (limit) throw limit;
    }
    if (res.status !== 200 && res.status !== 304) throw new Refused(`GitHub answers ${res.status} for ${path.split('?')[0]}`, res.status);
    this.github = undefined;
    if (res.status === 304) {
      counts.unchanged++;
      return undefined;
    }
    return { etag: res.headers.get('etag') ?? '', body: JSON.parse(text) };
  }
}

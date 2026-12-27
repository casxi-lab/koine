// The agent's side of GitHub's events (koine/0.4/A00/T00 D2, D3 and D6; ledger/inbound/): the backfill, what wakes the
// reconciler, and its rounds. "Row n" is a row of progress/data/koine-0.4/a00-t00-inbound-cases.tsv. What a delivery and
// a backfill store is read from the real server (python3, deploy/atlas_server/inbound.py; deploy/tests/test_inbound.py
// has its own cases); GitHub is the test service's stand-in (ledger/test-service.ts, pullsStandIn). Nothing sleeps or
// measures time to put two things in order: the backfill's clock is moved by the case, the waker's pauses are only
// noted, and that something did not wake is told after a later event that did. Each case has a repository of its own.

import { createHmac, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Backfill, inboundConfig, posts, type BackfillDeps } from '../../ledger/inbound/backfill.ts';
import { InboundError, inboundServer, type GivenRow, type InboundServer, type TableAt, type TableRow } from '../../ledger/inbound/client.ts';
import { later, rounds, Waker, type WakerDeps } from '../../ledger/inbound/wake.ts';
import { startLedgerServer, stopProcess, type LocalServer } from '../../ledger/local-server.ts';
import { pullsStandIn, type PullsFile, type RepoInFile } from '../../ledger/test-service.ts';

const SPEC_FILE = fileURLToPath(new URL('../fixtures/ledger/spec.json', import.meta.url));
const KINDS = ['pull_request', 'check_run', 'push', 'pull_request_review'];
const REPOS = Array.from({ length: 40 }, (_, i) => `example/r${i}`);
/** A repository no other case has. */
const fresh = (() => {
  let n = 0;
  return () => REPOS[n++];
})();

let dir: string;
let server: LocalServer;
let table: InboundServer;
beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'ib-'));
  server = await startLedgerServer({ dir, spec: SPEC_FILE, quiet: true, hooks: REPOS });
  table = inboundServer(server.upload, server.ledgerToken);
}, 60_000);
afterAll(async () => {
  if (server) await stopProcess(server.child);
  rmSync(dir, { recursive: true, force: true });
}, 20_000);

const ends: (() => unknown)[] = [];
afterEach(async () => {
  for (const end of ends.splice(0)) await end();
});

/** An HTTP server on the loopback until the case ends. */
async function listening(s: Server): Promise<string> {
  await new Promise<void>(r => s.listen(0, '127.0.0.1', () => r()));
  ends.push(() => new Promise<void>(r => {
    s.close(() => r());
    s.closeAllConnections();
  }));
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
}

/** A promise and what resolves it. */
function signal<T = void>(): { came: Promise<T>; come(v: T): void } {
  let come!: (v: T) => void;
  const came = new Promise<T>(r => (come = r));
  return { came, come };
}

// --- GitHub's objects, with what the table does not keep ---------------------------------------------------------

/** The case's present: the server drops what closed a month before its own clock. */
const NOW = `${new Date().toISOString().slice(0, 17)}00Z`;
const at = (seconds: number) => later(NOW, seconds);
const sha = (c: string) => c.repeat(40);
const [A, B, C, D] = ['a', 'b', 'c', 'd'].map(sha);

function pull(repo: string, number: number, o: { head?: string; state?: string; merge?: string; updated?: string; from?: string | null } = {}) {
  const { head = A, state = 'open', merge, updated = at(0), from = repo } = o;
  return {
    id: 900 + number, number, state, title: 'a title', body: 'a text', user: { login: 'someone' }, draft: false, author_association: 'NONE',
    created_at: at(-600), updated_at: updated, closed_at: state === 'closed' ? updated : null, merged_at: merge === undefined ? null : updated, merge_commit_sha: merge ?? D,
    head: { label: 'x:topic', ref: 'topic', sha: head, repo: from === null ? null : { id: 2, full_name: from } }, base: { ref: 'main', sha: C, repo: { id: 1, full_name: repo } },
  };
}
const commit = (head: string, when: string) => ({ sha: head, node_id: 'x', commit: { message: 'a text', author: { date: when }, committer: { name: 'x', date: when } }, parents: [] });
const check = (id: number, head: string, conclusion: string | null = null) => ({
  id, name: `build ${id}`, head_sha: head, external_id: '', status: conclusion === null ? 'in_progress' : 'completed', conclusion, started_at: at(0), completed_at: conclusion === null ? null : at(30),
  output: { title: 'a title' }, app: { slug: 'x' }, pull_requests: [],
});
const review = (repo: string, id: number, number: number, state = 'APPROVED') => ({
  id, user: { login: 'someone' }, body: 'a text', state, commit_id: A, submitted_at: at(10), author_association: 'MEMBER', pull_request_url: `https://api.github.com/repos/${repo}/pulls/${number}`,
});

// --- the two sides -----------------------------------------------------------------------------------------------

/** GitHub delivers one object, as it does; `changed`: how many rows it moved. */
async function deliver(repo: string, event: string, value: Record<string, unknown>): Promise<number> {
  const body = JSON.stringify({ action: 'any', repository: { full_name: repo }, sender: { login: 'someone' }, ...value });
  const secret = readFileSync(server.hooks!.secretFile, 'utf8');
  const res = await fetch(`${server.hooks!.url}/github`, {
    method: 'POST', body, signal: AbortSignal.timeout(20_000),
    headers: { 'content-type': 'application/json', 'x-github-event': event, 'x-github-delivery': randomUUID(), 'x-hub-signature-256': `sha256=${createHmac('sha256', secret).update(body).digest('hex')}` },
  });
  const answer = (await res.json()) as { changed: number };
  expect(res.status, JSON.stringify(answer)).toBe(202);
  return answer.changed;
}
const deliverPull = (repo: string, p: ReturnType<typeof pull>) => deliver(repo, 'pull_request', { pull_request: p });
const deliverCheck = (repo: string, c: ReturnType<typeof check>) => deliver(repo, 'check_run', { check_run: c });
/** A push says the commit's time with its offset. */
const deliverPush = (repo: string, c: ReturnType<typeof commit>, before = sha('0')) => deliver(repo, 'push', {
  ref: 'refs/heads/main', before, after: c.sha, deleted: false, head_commit: { id: c.sha, timestamp: c.commit.committer.date.replace('Z', '+00:00') },
});
const deliverReview = (repo: string, r: ReturnType<typeof review>, p: ReturnType<typeof pull>) => deliver(repo, 'pull_request_review', { review: { ...r, state: r.state.toLowerCase() }, pull_request: p });

const never = () => AbortSignal.timeout(20_000);
const top = async (): Promise<TableAt> => {
  const { table: name, cursor } = await table.wait(undefined, KINDS, 0, never());
  return { table: name, cursor };
};
/** The repository's rows, without the cursors and its name; by kind. */
async function rowsOf(repo: string): Promise<Record<string, unknown>[]> {
  const { table: name } = await top();
  const all: TableRow[] = [];
  for (let from = 0; ;) {
    const { rows, more, cursor } = await table.wait({ table: name, cursor: from }, KINDS, 0, never());
    all.push(...rows!);
    if (more !== true) break;
    from = cursor;
  }
  return all.filter(r => r.repo === repo).map(({ repo: _r, cursor: _c, ...r }) => r as Record<string, unknown>).sort((a, b) => String(a.kind).localeCompare(String(b.kind)));
}

/** The backfill of `data`, with a clock that stands still until it is moved; `asked`: the requests to GitHub; `sent`: the posts. */
async function filler(data: PullsFile, o: { repos?: string[]; fill?: BackfillDeps['server']['fill']; fetch?: typeof fetch } = {}) {
  const s = pullsStandIn(data);
  const asked: { path: string; etag: boolean; status: number }[] = [];
  s.on('request', (req, res) => {
    const n = asked.push({ path: req.url!, etag: req.headers['if-none-match'] !== undefined, status: 0 });
    res.on('finish', () => (asked[n - 1].status = res.statusCode));
  });
  const api = await listening(s);
  const sent: GivenRow[][] = [];
  const clock = { t: 0 };
  const b = new Backfill({
    repos: o.repos ?? Object.keys(data.repos ?? {}), token: 'a-token', api, now: () => at(clock.t), ...(o.fetch ? { fetch: o.fetch } : {}),
    server: { fill: rows => (sent.push([...rows]), (o.fill ?? table.fill)(rows)) },
  });
  return { b, asked, sent, clock, api, round: async (seconds = 60) => ((clock.t += seconds), b.tick()) };
}

/** What fetches the paths that `bad` does not name from the stand-in, and answers those with a 502 or not at all. */
const failing = (bad: (path: string) => boolean, how: 502 | 'no answer'): typeof fetch => async (url, init) => {
  if (!bad(String(url))) return fetch(url, init);
  if (how === 'no answer') throw new TypeError('fetch failed', { cause: { code: 'ETIMEDOUT' } });
  return new Response('{}', { status: how });
};
/** All four kinds read `seconds` after the start. */
const readAt = (seconds: number) => ({ main: at(seconds), pulls: at(seconds), checks: at(seconds), reviews: at(seconds) });
/** Which commits' checks were asked for. */
const checked = (asked: readonly { path: string }[]) => asked.flatMap(a => /\/commits\/([0-9a-f]+)\/check-runs/.exec(a.path)?.[1] ?? []);

/** A waker whose koine is `repo`, once it waits; `woken`: how often it asked for a round. */
async function waker(repo: string, on: Pick<InboundServer, 'wait'> = table) {
  let woken = 0;
  let waked = signal();
  let cursor = -1;
  let asks: { from: number; come(): void }[] = [];
  /** Resolves once it waits for what comes after `from`: it has judged all that came before. */
  const past = (from: number) => {
    const { came, come } = signal();
    if (cursor >= from) come();
    else asks.push({ from, come });
    return came;
  };
  const w = new Waker({
    repo, now: () => at(0), table: () => undefined, sleep: () => new Promise(r => setTimeout(r, 10)), // a pace for its tries, no order
    wake: () => {
      woken++;
      waked.come();
    },
    server: {
      wait: (from, ...rest) => {
        cursor = from?.cursor ?? -1;
        for (const a of asks) if (cursor >= a.from) a.come();
        asks = asks.filter(a => cursor < a.from);
        return on.wait(from, ...rest);
      },
    },
  });
  const ran = w.run();
  ends.push(() => (w.stop(), ran));
  await past(0);
  return {
    w, woken: () => woken, past,
    /** Resolves when `event` woke it. */
    by: async (event: () => Promise<unknown>) => {
      waked = signal();
      await event();
      await waked.came;
    },
  };
}

// --- D3: the backfill --------------------------------------------------------------------------------------------

/** A pull request, its check and its review, and the head of main. */
function everything(repo: string) {
  const p = pull(repo, 1);
  return { p, main: commit(B, at(5)), c: check(5, A, 'success'), r: review(repo, 7, 1) };
}
const inGithub = (repo: string, e = everything(repo)): RepoInFile => ({ main: e.main, pulls: [e.p], checks: { [A]: [e.c] }, reviews: { 1: [e.r] } });
async function deliverAll(repo: string, e = everything(repo)): Promise<number[]> {
  return [await deliverPull(repo, e.p), await deliverPush(repo, e.main), await deliverCheck(repo, e.c), await deliverReview(repo, e.r, e.p)];
}

describe('the backfill of the run table (D3)', () => {
  it('what was not delivered comes with the next round, a minute later, with the fields a delivery stores (rows 24–27)', async () => {
    const [heard, missed] = [fresh(), fresh()];
    const data: PullsFile = { repos: { [missed]: {} } };
    const f = await filler(data);
    await f.b.tick();
    expect([await rowsOf(missed), f.sent]).toEqual([[], []]);
    expect(await deliverAll(heard)).toEqual([1, 1, 1, 1]);
    data.repos![missed] = inGithub(missed); // the same happens here, and nothing is delivered
    await f.round(60);
    const rows = await rowsOf(missed);
    expect(rows.map(r => r.kind)).toEqual(['check_run', 'pull_request', 'pull_request_review', 'push']);
    expect(rows).toEqual(await rowsOf(heard));
    expect(rows[1]).toEqual({ kind: 'pull_request', number: 1, state: 'open', head: A, branch: 'topic', fork: false, updatedAt: at(0), closedAt: null, mergeCommit: null, additions: null, deletions: null, changedFiles: null });
    // sent cut to what is read there: no title, no text, no author
    expect(JSON.stringify(f.sent)).not.toMatch(/a title|a text|someone/);
    expect(f.b.status()).toEqual({ table: (await top()).table, last: expect.objectContaining({ at: at(60), rows: 5 }), repos: { [missed]: { read: readAt(60) } } });
  });

  it('delivered first and read after, or read first and delivered after: one row, and the cursor moves once (rows 28, 29)', async () => {
    const [first, second] = [fresh(), fresh()];
    await deliverAll(first);
    let was = await top();
    await (await filler({ repos: { [first]: inGithub(first) } })).b.tick();
    expect(await top()).toEqual(was);
    await (await filler({ repos: { [second]: inGithub(second) } })).b.tick();
    expect((await top()).cursor).toBe(was.cursor + 4);
    was = await top();
    expect(await deliverAll(second)).toEqual([0, 0, 0, 0]);
    expect(await top()).toEqual(was);
    expect((await rowsOf(second)).length).toBe(4);
  });

  it('a pull request from a fork is marked as one, with its check and its review, also when the fork is gone (row 30)', async () => {
    const repo = fresh();
    const forks = [pull(repo, 1, { from: 'stranger/one' }), pull(repo, 2, { head: B, from: null })];
    await (await filler({ repos: { [repo]: { pulls: forks, checks: { [A]: [check(1, A)] }, reviews: { 1: [review(repo, 3, 1)] } } } })).b.tick();
    expect((await rowsOf(repo)).map(r => [r.kind, r.fork ?? r.origin, r.branch])).toEqual([
      ['check_run', 'fork', undefined], ['pull_request', true, null], ['pull_request', true, null], ['pull_request_review', 'fork', undefined],
    ]);
  });

  it('GitHub\'s rate limit is in the status and is waited for: nothing is asked before its end, and all is read after it (row 31)', async () => {
    const [one, two] = [fresh(), fresh()];
    const data: PullsFile = { repos: { [one]: inGithub(one), [two]: inGithub(two) }, fail: { status: 403, headers: { 'retry-after': '300' } } };
    const f = await filler(data);
    await f.b.tick();
    expect(f.asked.length).toBe(1); // the limit is the token's: the second repository is not asked for either
    expect(f.b.status().github).toEqual({ reason: 'GitHub\'s rate limit: wait 300 s', since: at(0), tries: 1, again: at(300) });
    delete data.fail;
    await f.round(299);
    expect(f.asked.length).toBe(1);
    await f.round(1);
    expect(f.b.status().github).toBeUndefined();
    expect([(await rowsOf(one)).length, (await rowsOf(two)).length]).toEqual([4, 4]);
  });

  it('a refused token, and the limit GitHub tells in words alone, hold all repositories; each try after a longer wait, ten minutes at most (row 31)', async () => {
    const repo = fresh();
    const data: PullsFile = { repos: { [repo]: {} }, fail: { status: 401 } };
    const f = await filler(data);
    const waits: number[] = [];
    for (let i = 0; i < 7; i++) {
      await f.b.tick();
      const again = f.b.status().github!.again;
      waits.push((Date.parse(again) - Date.parse(at(f.clock.t))) / 1000);
      f.clock.t += waits[i];
    }
    expect([f.b.status().github!.reason, f.asked.length]).toEqual(['GitHub refuses the token (401)', 7]);
    expect(waits).toEqual([30, 60, 120, 240, 480, 600, 600]);
    const words = createServer((_q, res) => void res.writeHead(403).end('{"message": "You have exceeded a secondary rate limit."}'));
    const b = new Backfill({ repos: [repo], token: 't', api: await listening(words), now: () => at(0), server: table });
    await b.tick();
    expect(b.status().github).toMatchObject({ reason: 'GitHub\'s rate limit: wait 60 s', again: at(60) });
  });

  it('one repository, or one kind of its objects, that GitHub does not give holds nothing else (row 31)', async () => {
    const [secret, unlisted, good] = [fresh(), 'example/unlisted', fresh()];
    // a token without the right to read a private repository's checks
    const data: PullsFile = { repos: { [secret]: inGithub(secret), [unlisted]: inGithub(unlisted), [good]: inGithub(good) }, fail: { path: `${secret}/commits/`, status: 403 } };
    const f = await filler(data);
    await f.b.tick();
    const { repos, github } = f.b.status();
    expect(github).toBeUndefined();
    expect(repos[secret]).toEqual({ read: { main: at(0), pulls: at(0), reviews: at(0) }, troubles: { checks: expect.objectContaining({ reason: `GitHub answers 403 for /repos/${secret}/commits/${B}/check-runs`, again: at(30) }) } });
    expect((await rowsOf(secret)).map(r => r.kind)).toEqual(['pull_request', 'pull_request_review', 'push']);
    // the server's own refusal of a repository that is not in its list
    expect(repos[unlisted].troubles!.all!.reason).toBe('the server answers 400: row 1: the repository is not in this server\'s list');
    expect([repos[good], (await rowsOf(good)).length]).toEqual([{ read: readAt(0) }, 4]);
  });

  it.each([502, 'no answer'] as const)('one commit whose checks do not come (%s) holds neither the head of main nor another commit\'s checks, however long it fails (row 31)', async how => {
    const repo = fresh();
    let bad = [A];
    const mine: RepoInFile = {
      main: commit(D, at(0)), pulls: [pull(repo, 1), pull(repo, 2, { head: B, updated: at(-1) }), pull(repo, 3, { head: C, updated: at(-2) })],
      checks: { [A]: [check(1, A)], [B]: [check(2, B)], [C]: [check(3, C)] },
    };
    const f = await filler({ repos: { [repo]: mine } }, { fetch: failing(p => bad.some(s => p.includes(`/${s}/`)), how) });
    const checks = async () => (await rowsOf(repo)).filter(r => r.kind === 'check_run').map(r => [r.id, r.status]);
    await f.b.tick();
    expect((await checks()).sort()).toEqual([[2, 'in_progress'], [3, 'in_progress']]);
    const { read, troubles } = f.b.status().repos[repo];
    expect([read, Object.keys(troubles!)]).toEqual([{ main: at(0), pulls: at(0), reviews: at(0) }, [`commits/${A}/check-runs`]]);
    for (let i = 0; i < 30; i++) await f.round(60);
    expect(f.asked.filter(a => a.path.includes('sha=main')).length).toBe(31);
    mine.checks![C] = [check(3, C, 'success')];
    await f.round(60);
    expect((await checks()).sort()).toEqual([[2, 'in_progress'], [3, 'completed']]);
    bad = [];
    await f.round(600);
    expect([(await checks()).length, f.b.status().repos[repo]]).toEqual([3, { read: readAt(f.clock.t) }]);
    // two that fail one after the other end the round's checks, and are the last of the next one's
    bad = [D, A];
    mine.checks![B] = [check(2, B, 'success')];
    await f.round(60);
    expect(await checks()).toContainEqual([2, 'in_progress']);
    expect(f.b.status().repos[repo].read.checks).toBe(at(f.clock.t - 60));
    await f.round(60);
    expect(await checks()).toContainEqual([2, 'completed']);
    // both are asked for until they come, also when main and the pull request have gone on; given up after six hours, their troubles go too
    [mine.main, mine.pulls] = [commit(B, at(60)), []];
    await f.round(60);
    expect(Object.keys(f.b.status().repos[repo].troubles!)).toEqual([D, A].map(s => `commits/${s}/check-runs`));
    await f.round(6 * 3600);
    expect(f.b.status().repos[repo].troubles).toBeUndefined();
  });

  it('a row the server refuses is left out and named in the status, and the rest is stored; with too many of them the repository waits (row 31)', async () => {
    const repo = fresh();
    const odd = { ...check(6, A), status: 7 };
    const f = await filler({ repos: { [repo]: { ...inGithub(repo), checks: { [A]: [odd, check(5, A, 'success')] } } } });
    await f.b.tick();
    expect((await rowsOf(repo)).map(r => [r.kind, r.id])).toEqual([['check_run', 5], ['pull_request', undefined], ['pull_request_review', 7], ['push', undefined]]);
    const { refused, ...rest } = f.b.status().repos[repo];
    expect(rest).toEqual({ read: readAt(0) });
    expect(refused).toEqual({ at: at(0), rows: 1, reason: expect.stringMatching(/^check_run 6: the server answers 400: status /) });
    const n = f.sent.length;
    await f.round(60);
    expect(f.sent.length).toBe(n);

    const many = await filler({ repos: { [repo]: { pulls: Array.from({ length: 30 }, (_, i) => pull(repo, 1 + i)) } } }, { fill: () => Promise.reject(new InboundError('the server answers 400: row 1: no', 400, 1)) });
    await many.b.tick();
    expect(many.b.status().repos[repo]).toEqual({ read: {}, troubles: { all: expect.objectContaining({ reason: 'the server answers 400: row 1: no', again: at(30) }) } });
    expect(many.sent.length).toBe(21);
  });

  it('while the list of pull requests fails, the checks and reviews of those last listed are read (row 31)', async () => {
    const repo = fresh();
    let bad = false;
    const mine = inGithub(repo);
    const f = await filler({ repos: { [repo]: mine } }, { fetch: failing(p => bad && p.includes('/pulls?'), 502) });
    await f.b.tick();
    bad = true;
    mine.checks![A].push(check(6, A));
    mine.reviews![1].push(review(repo, 8, 1));
    await f.round(60);
    expect((await rowsOf(repo)).map(r => r.id)).toEqual([5, 6, undefined, 7, 8, undefined]);
    expect(f.b.status().repos[repo]).toEqual({ read: { ...readAt(60), pulls: at(0) }, troubles: { pulls: expect.objectContaining({ reason: `GitHub answers 502 for /repos/${repo}/pulls` }) } });
  });

  it('a limit in the middle of a round: what was read before it is stored, and the rest comes after it (row 31)', async () => {
    const repo = fresh();
    const data: PullsFile = { repos: { [repo]: inGithub(repo) }, fail: { path: '/pulls/1/', status: 403, headers: { 'retry-after': '300' } } };
    const f = await filler(data);
    await f.b.tick();
    expect((await rowsOf(repo)).map(r => r.kind)).toEqual(['check_run', 'pull_request', 'push']);
    const { github, repos } = f.b.status();
    expect([github!.again, repos[repo]]).toEqual([at(300), { read: { main: at(0), pulls: at(0), checks: at(0) } }]);
    delete data.fail;
    const n = f.asked.length;
    await f.round(300);
    expect(f.asked.slice(n).map(a => a.status)).toEqual([304, 304, 304, 304, 304, 200]);
    expect((await rowsOf(repo)).length).toBe(4);
  });

  it('strangers\' pull requests, however many, take no place from the repository\'s own: 60 of its own are followed, and 10 from forks', async () => {
    const repo = 'example/one';
    const head = (n: number) => n.toString(16).padStart(40, '0');
    const own = Array.from({ length: 62 }, (_, i) => pull(repo, 1 + i, { head: head(1 + i), updated: at(-1000 - i) }));
    const forks = Array.from({ length: 80 }, (_, i) => pull(repo, 101 + i, { head: head(101 + i), updated: at(-i), from: `stranger/r${i}` }));
    const f = await filler({ repos: { [repo]: { pulls: [...own, ...forks] } } }, { fill: async rows => ({ table: 'aaaaaaaaaaaaaaaa', cursor: 1, changed: rows.length }) });
    await f.b.tick();
    expect(checked(f.asked)).toEqual([...own.slice(0, 60), ...forks.slice(0, 10)].map(p => p.head.sha));
    expect(f.asked.filter(a => a.path.includes('/reviews')).length).toBe(70);
  });

  it('a check that ends long after the merge, when main has moved on, is read to its end, for six hours at most', async () => {
    const repo = fresh();
    const merged = pull(repo, 2, { head: C, state: 'closed', merge: D });
    const mine: RepoInFile = { main: commit(D, at(0)), pulls: [merged], checks: { [C]: [check(7, C)], [D]: [check(6, D)] } };
    const f = await filler({ repos: { [repo]: mine } });
    const row = async (id: number) => (await rowsOf(repo)).find(r => r.id === id)!.status;
    await f.b.tick();
    mine.main = commit(B, at(60));
    await f.round(2 * 3600);
    let n = f.asked.length;
    await f.round(60); // the merge is long before the last round now
    expect(checked(f.asked.slice(n))).toEqual([B, D, C]);
    mine.checks![D] = [check(6, D, 'success')];
    await f.round(60);
    expect([await row(6), await row(7)]).toEqual(['completed', 'in_progress']);
    n = f.asked.length;
    await f.round(60);
    expect(checked(f.asked.slice(n))).toEqual([B, C]);
    n = f.asked.length;
    await f.round(4 * 3600);
    expect(checked(f.asked.slice(n))).toEqual([B]);
  });

  it('checks that ended in a round whose rows the server did not take are read again until it has them', async () => {
    const repo = fresh();
    const mine: RepoInFile = { main: commit(A, at(0)), checks: { [A]: [check(1, A)] } };
    let down = false;
    const f = await filler({ repos: { [repo]: mine } }, { fill: rows => (down ? Promise.reject(new InboundError('the server does not answer: ECONNREFUSED')) : table.fill(rows)) });
    const status = async (id = 1) => (await rowsOf(repo)).find(r => r.id === id)!.status;
    await f.b.tick();
    mine.main = commit(B, at(60)); // from here on nothing but the check that has not ended asks for A
    await f.round(60);
    mine.checks![A] = [check(1, A, 'success')];
    down = true;
    await f.round(60);
    expect(await status()).toBe('in_progress');
    down = false;
    await f.round(60);
    expect(await status()).toBe('completed');
    const n = f.asked.length;
    await f.round(60);
    expect(checked(f.asked.slice(n))).toEqual([B]);
    // also when they had ended the first time they were read, and the pull request has another head by the next round
    mine.pulls = [pull(repo, 1, { head: C })];
    mine.checks![C] = [check(3, C, 'success')];
    down = true;
    await f.round(60);
    mine.pulls = [pull(repo, 1, { head: D, updated: at(1) })];
    down = false;
    await f.round(60);
    expect(await status(3)).toBe('completed');
  });

  it.each([['/check-runs', 2], ['/pulls?', 2], ['/reviews', 3]])('while %s alone fails, for longer than a closed pull request is followed: what was merged meanwhile is read after it', async (what, missed) => {
    const repo = fresh();
    let bad = false;
    const mine: RepoInFile = { main: commit(B, at(0)), pulls: [pull(repo, 1)], checks: {} };
    const f = await filler({ repos: { [repo]: mine } }, { fetch: failing(p => bad && p.includes(what), 502) });
    await f.b.tick();
    bad = true;
    await f.round(60);
    Object.assign(mine, { main: commit(C, at(130)), pulls: [pull(repo, 1, { state: 'closed', merge: D, updated: at(120) })], checks: { [A]: [check(1, A, 'success')], [D]: [check(2, D, 'success')] }, reviews: { 1: [review(repo, 3, 1)] } });
    for (let i = 0; i < 45; i++) await f.round(60);
    expect((await rowsOf(repo)).some(r => r.id === missed)).toBe(false);
    bad = false;
    for (let i = 0; i < 11; i++) await f.round(60); // it is tried again within ten minutes
    expect((await rowsOf(repo)).filter(r => r.kind === 'check_run' || r.kind === 'pull_request_review').map(r => r.id).sort()).toEqual([1, 2, 3]);
    expect(f.b.status().repos[repo]).toEqual({ read: readAt(f.clock.t) });
  });

  it('after an outage of any length, the checks of what was merged at its start are read', async () => {
    const repo = fresh();
    const own = pull(repo, 1);
    const mine: RepoInFile = { main: commit(B, at(0)), pulls: [own], checks: {} };
    const data: PullsFile = { repos: { [repo]: mine } };
    const f = await filler(data);
    await f.b.tick();
    data.fail = { status: 403, headers: { 'retry-after': String(3 * 3600) } };
    await f.round(60);
    // merged a minute later, and its checks ended; main went on
    mine.pulls = [pull(repo, 1, { state: 'closed', merge: D, updated: at(120) })];
    mine.checks = { [A]: [check(1, A, 'success')], [D]: [check(2, D, 'success')] };
    mine.main = commit(C, at(7200));
    delete data.fail;
    await f.round(3 * 3600);
    expect((await rowsOf(repo)).filter(r => r.kind === 'check_run').map(r => [r.id, r.status])).toEqual([[1, 'completed'], [2, 'completed']]);
    const n = f.asked.length;
    await f.round(60);
    expect(checked(f.asked.slice(n))).toEqual([C]);
  });

  it('commits followed for a check alone: the last 30, and none of a fork\'s', async () => {
    const repo = 'example/one';
    const head = (n: number) => n.toString(16).padStart(40, '0');
    const mine: RepoInFile = { checks: {} };
    const f = await filler({ repos: { [repo]: mine } }, { fill: async rows => ({ table: 'aaaaaaaaaaaaaaaa', cursor: 1, changed: rows.length }) });
    for (let i = 1; i <= 35; i++) {
      mine.main = commit(head(i), at(i));
      mine.checks![head(i)] = [check(i, head(i))];
      await f.round(60);
    }
    mine.pulls = Array.from({ length: 10 }, (_, i) => pull(repo, 1 + i, { head: head(101 + i), from: `stranger/r${i}` }));
    for (let i = 101; i <= 110; i++) mine.checks![head(i)] = [check(i, head(i))];
    let n = f.asked.length;
    await f.round(60);
    const kept = Array.from({ length: 30 }, (_, i) => head(5 + i));
    expect(checked(f.asked.slice(n))).toEqual([head(35), ...kept, ...mine.pulls.map(p => (p.head as { sha: string }).sha)]);
    mine.pulls = [];
    n = f.asked.length;
    await f.round(60);
    expect(checked(f.asked.slice(n))).toEqual([head(35), ...kept]);
  });

  it('the repositories are asked for whole in different rounds', async () => {
    const [one, two] = [fresh(), fresh()];
    const f = await filler({ repos: { [one]: inGithub(one), [two]: inGithub(two) } });
    await f.b.tick();
    const whole: Record<string, number[]> = { [one]: [], [two]: [] };
    for (let i = 1; i <= 10; i++) {
      const n = f.asked.length;
      await f.round(60);
      for (const repo of [one, two]) if (f.asked.slice(n).some(a => a.path.includes(`${repo}/`) && !a.etag)) whole[repo].push(i);
    }
    expect(whole).toEqual({ [one]: [10], [two]: [9] });
  });

  it('GitHub that does not answer, and a server that does not or has not the path, are tried again; no ETag is kept of rows that were not stored (row 31)', async () => {
    const repo = fresh();
    const gone = createServer((_q, res) => void res.destroy());
    const quiet = new Backfill({ repos: [repo], token: 't', api: await listening(gone), now: () => at(0), server: table });
    await quiet.tick();
    expect(quiet.status().repos[repo].troubles!.all!.reason).toMatch(/^GitHub does not answer: /);

    let down: Error | undefined = new InboundError('the server answers 404: not found', 404);
    const f = await filler({ repos: { [repo]: inGithub(repo) } }, { fill: rows => (down ? Promise.reject(down) : table.fill(rows)) });
    await f.b.tick();
    expect(f.b.status().server).toEqual({ reason: 'the server answers 404: not found', since: at(0), tries: 1, again: at(30) });
    const before = f.asked.length;
    await f.round(29);
    expect(f.asked.length).toBe(before); // GitHub is not asked for what cannot be sent
    down = undefined;
    await f.round(1);
    expect([f.b.status().server, (await rowsOf(repo)).length]).toEqual([undefined, 4]);
  });

  it('a 304 sends nothing and moves nothing (row 32)', async () => {
    const repo = fresh();
    const f = await filler({ repos: { [repo]: inGithub(repo) } });
    await f.b.tick();
    const [posted, read] = [f.sent.length, f.asked.length];
    const was = await top();
    await f.round(60);
    expect(f.asked.slice(read).map(a => [a.etag, a.status])).toEqual(Array.from({ length: read }, () => [true, 304]));
    expect([f.sent.length, await top()]).toEqual([posted, was]);
    expect(f.b.status().last).toMatchObject({ requests: read, unchanged: read, rows: 0 });
  });

  it('two deliveries of one second that arrive in the wrong order leave the older one in the table; ten minutes after its last whole answer GitHub is asked without an ETag, and that mends it (row 32)', async () => {
    const repo = fresh();
    const [older, newer] = [pull(repo, 1), pull(repo, 1, { head: B })];
    expect(newer.updated_at).toBe(older.updated_at);
    const f = await filler({ repos: { [repo]: { ...inGithub(repo), pulls: [newer] } } });
    const head = async () => (await rowsOf(repo)).find(r => r.kind === 'pull_request')!.head;
    await f.b.tick(); // the backfill has it right, and has GitHub's ETags
    const read = f.asked.length;
    expect(await deliverPull(repo, newer)).toBe(0);
    expect(await deliverPull(repo, older)).toBe(1);
    expect(await head()).toBe(A);
    // the rounds that hear `304` leave it so
    for (let i = 1; i < 10; i++) await f.round(60);
    expect(f.asked.slice(read).every(a => a.etag && a.status === 304)).toBe(true);
    expect([f.asked.length, await head()]).toEqual([10 * read, A]);
    // the tenth minute
    await f.round(60);
    expect(f.asked.slice(10 * read).map(a => [a.etag, a.status])).toEqual(Array.from({ length: read }, () => [false, 200]));
    expect(await head()).toBe(B);
    // and with ETags again
    await f.round(60);
    expect(f.asked.slice(11 * read).map(a => a.status)).toEqual(Array.from({ length: read }, () => 304));
  });

  it('with no webhook ever, the table fills from the backfill alone, of every repository and of all four kinds (row 33)', async () => {
    const [one, two] = [fresh(), fresh()];
    const from = await top();
    const merged = pull(one, 2, { head: C, state: 'closed', merge: D, updated: at(-60) });
    const long = pull(one, 3, { head: sha('e'), state: 'closed', updated: at(-7200) });
    // the checks of the commit it became end after the merge; those of one closed two hours ago are not asked for
    const more = { ...inGithub(one), pulls: [pull(one, 1), merged, long], checks: { [A]: [check(5, A, 'success')], [D]: [check(6, D)], [sha('e')]: [check(8, sha('e'))] } };
    const f = await filler({ repos: { [one]: more, [two]: inGithub(two) } });
    await f.b.tick();
    expect((await rowsOf(one)).map(r => [r.kind, r.number ?? r.id ?? r.head, r.state ?? r.status])).toEqual(expect.arrayContaining([
      ['check_run', 5, 'completed'], ['check_run', 6, 'in_progress'], ['pull_request', 1, 'open'], ['pull_request', 2, 'merged'], ['pull_request', 3, 'closed'], ['pull_request_review', 1, 'approved'], ['push', B, undefined],
    ]));
    expect((await rowsOf(one)).length).toBe(7);
    expect((await rowsOf(two)).length).toBe(4);
    expect((await top()).cursor).toBe(from.cursor + 11);
  });

  it('a close long after the pull request\'s last page is found: pages are read back to the last listing; an open one is read however old', async () => {
    const repo = fresh();
    const old = pull(repo, 1, { updated: at(-90 * 86_400) });
    const many = Array.from({ length: 150 }, (_, i) => pull(repo, 10 + i, { head: C, state: 'closed', updated: at(-7200 - i) }));
    const f = await filler({ repos: { [repo]: { pulls: [old, ...many] } } });
    await f.b.tick();
    expect((await rowsOf(repo)).length).toBe(151);
    const listed = f.asked.filter(a => a.path.includes('state=all')).length;
    expect(listed).toBe(2);
    // nothing changed since: the first page is enough
    await f.round(60);
    expect(f.asked.filter(a => a.path.includes('state=all')).length).toBe(listed + 1);
  });

  it('a table under another name, or one that lost rows, is filled from the start, whoever saw it first', async () => {
    const repo = 'example/one';
    let name = 'aaaaaaaaaaaaaaaa';
    const f = await filler({ repos: { [repo]: inGithub(repo) } }, { fill: async rows => ({ table: name, cursor: 1, changed: rows.length }) });
    await f.b.tick();
    const whole = f.sent.flat();
    await f.round(60);
    expect(f.sent.flat().length).toBe(whole.length);
    f.b.tableIs({ name: 'bbbbbbbbbbbbbbbb', lost: false }); // the waker's answer
    name = 'bbbbbbbbbbbbbbbb';
    await f.round(60);
    expect(f.sent.flat().slice(whole.length)).toEqual(whole);
    // seen in the answer to a post: what was read before it is not kept
    name = 'cccccccccccccccc';
    await f.round(600);
    const n = f.sent.flat().length;
    await f.round(60);
    expect(f.sent.flat().slice(n)).toEqual(whole);
    // an older copy of the table, under the same name
    f.b.tableIs({ name, lost: true });
    await f.round(60);
    expect(f.sent.flat().slice(n)).toEqual([...whole, ...whole]);
  });

  it('a review its writer has not submitted is left out; the posts stay under the server\'s limits', async () => {
    const repo = fresh();
    const { submitted_at: _s, ...pending } = review(repo, 8, 1, 'PENDING');
    const f = await filler({ repos: { [repo]: { pulls: [pull(repo, 1)], reviews: { 1: [review(repo, 7, 1), pending] } } } });
    await f.b.tick();
    expect((await rowsOf(repo)).filter(r => r.kind === 'pull_request_review').map(r => r.id)).toEqual([7]);
    const row = (text: string): GivenRow => ({ kind: 'push', repo, value: text });
    expect([...posts(Array.from({ length: 1001 }, () => row('x')))].map(p => p.length)).toEqual([500, 500, 1]);
    expect([...posts([row('x'.repeat(500_000)), row('é'.repeat(250_000)), row('x')])].map(p => p.length)).toEqual([1, 2]);
    expect([...posts([])]).toEqual([]);
  });

  it('the config: repositories, a token\'s file, a whole number of seconds, GitHub\'s URL not in clear', () => {
    const good = { repos: ['a/b', 'a/c', 'a/b'], tokenFile: '/t' };
    expect(inboundConfig(good)).toEqual({ repos: ['a/b', 'a/c'], tokenFile: '/t', everyMs: 60_000 });
    expect(inboundConfig({ ...good, everySeconds: 10, api: 'http://127.0.0.1:1' })).toMatchObject({ everyMs: 10_000, api: 'http://127.0.0.1:1/' });
    for (const bad of [null, 'x', {}, { ...good, repos: [] }, { ...good, repos: ['a'] }, { repos: good.repos }, { ...good, everySeconds: 5 }, { ...good, everySeconds: '60' }, { ...good, api: 'http://api.example' }]) {
      expect(() => inboundConfig(bad), JSON.stringify(bad)).toThrow();
    }
    // a token `fetch` would refuse is not in the error, as it is in `fetch`'s own
    for (const token of ['one\ntwo', 'a token', '']) {
      expect(() => new Backfill({ repos: ['a/b'], token, now: () => at(0), server: table })).toThrow(/^the GitHub token is not one line of printable characters$/);
    }
  });
});

// --- D2 and D6: what wakes the reconciler ------------------------------------------------------------------------

describe('what wakes the reconciler (D2, D6)', () => {
  it('a new head of main, and a pull request of koine\'s own closed without a merge; nothing done to one from a fork, no check, no review, no other repository (rows 22, 34)', { timeout: 60_000 }, async () => {
    const [koine, other] = [fresh(), fresh()];
    const w = await waker(koine);
    const strange = (o: Parameters<typeof pull>[2]) => pull(koine, 9, { from: 'stranger/one', ...o });
    for (const p of [strange({}), strange({ head: B, updated: at(1) }), strange({ head: B, updated: at(2), state: 'closed' }), pull(koine, 8, { from: null }), pull(koine, 8, { from: null, state: 'closed', updated: at(3) })]) {
      expect(await deliverPull(koine, p)).toBe(1);
    }
    const own = pull(koine, 1);
    await deliverPull(koine, own);
    await deliverCheck(koine, check(1, A));
    await deliverReview(koine, review(koine, 2, 1), own);
    await deliverPush(other, commit(A, at(0)));
    await deliverPull(other, pull(other, 1, { state: 'closed' }));
    await deliverPull(koine, pull(koine, 2, { head: B, state: 'closed', merge: D })); // its push wakes, not its close
    await w.past((await top()).cursor);
    expect(w.woken()).toBe(0);
    await w.by(() => deliverPush(koine, commit(D, at(10))));
    expect(w.woken()).toBe(1);
    await w.by(() => deliverPull(koine, { ...own, state: 'closed', closed_at: at(20), updated_at: at(20) }));
    expect(w.woken()).toBe(2);
    await w.by(() => deliverPush(koine, commit(C, at(30)), D));
    expect([w.woken(), w.w.status()]).toEqual([3, { ...(await top()), woken: at(0) }]);
  });

  it('a push that was not delivered wakes it when the backfill reads the new head; a check, a review and a fork\'s close read so do not (rows 25–27, 30)', async () => {
    const repo = fresh();
    const data: PullsFile = { repos: { [repo]: { pulls: [pull(repo, 1), pull(repo, 2, { from: 'stranger/one' })] } } };
    const f = await filler(data);
    await f.b.tick();
    const w = await waker(repo);
    data.repos![repo] = { pulls: [pull(repo, 1), pull(repo, 2, { from: 'stranger/one', state: 'closed', updated: at(20) })], checks: { [A]: [check(1, A)] }, reviews: { 1: [review(repo, 3, 1)] } };
    await f.round(60);
    expect((await rowsOf(repo)).length).toBe(4);
    await w.past((await top()).cursor);
    expect(w.woken()).toBe(0);
    data.repos![repo].main = commit(B, at(30));
    await w.by(() => f.round(60));
  });

  it('a wake starts a round at once; one that comes during a round is not lost, and another follows it, one for all that came (rows 34, 35)', async () => {
    let started = 0;
    let go = signal();
    let begun = signal();
    const r = rounds(async () => {
      started++;
      begun.come();
      await go.came;
    });
    const end = () => {
      const last = go;
      go = signal();
      begun = signal();
      last.come();
    };
    r.wake();
    expect(started).toBe(1); // before anything else runs: no timer
    r.poll(); // the timer's, during a round: nothing to make up for
    r.wake();
    r.wake();
    end();
    await begun.came;
    r.poll();
    end();
    await new Promise(res => setImmediate(res)); // the second has ended, and nothing follows it
    expect(started).toBe(2);
    r.poll();
    expect(started).toBe(3);
    end();
  });

  it('a wait that is cut, and a server that starts again, go on from the last cursor; without the path, or with the token refused, it is asked less and less (row 36)', async () => {
    const seen: string[] = [];
    const answers: RequestListener[] = [];
    const json = (status: number, v: unknown): RequestListener => (_q, res) => void res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(v));
    const all = signal();
    const held = signal();
    const last = signal();
    answers.push(
      json(200, { table: '1111111111111111', cursor: 7 }),
      json(200, { table: '1111111111111111', cursor: 9, rows: [], more: false }), // nothing in time
      (_q, res) => void res.destroy(), // cut
      json(503, { error: 'the server is stopping' }), json(404, { error: 'not found' }), json(401, { error: 'a valid token is required' }),
      ...Array.from({ length: 5 }, () => json(404, { error: 'not found' })),
      json(200, { table: '1111111111111111', cursor: 10, rows: [{ kind: 'push', repo: 'example/one', cursor: 10, head: A }], more: false }),
      json(200, { table: '2222222222222222', cursor: 5, reset: true }),
      json(200, { table: '2222222222222222', cursor: 0, reset: true }), // the same table, an older copy
      (_q, res) => (res.on('close', () => last.come()), held.come()), // held until the client goes
    );
    const base = await listening(createServer((req, res) => {
      seen.push(req.url!);
      if (seen.length === answers.length) all.come();
      answers[seen.length - 1](req, res);
    }));
    const pauses: number[] = [];
    let woken = 0;
    const names: string[] = [];
    const seenAt = ({ name, lost }: { name: string; lost: boolean }) => void names.push(`${name}${lost ? ' lost rows' : ''}`);
    const deps: WakerDeps = { repo: 'example/one', server: inboundServer(base, 't'), wake: () => woken++, table: seenAt, now: () => at(0), sleep: async s => void pauses.push(s) };
    const w = new Waker(deps);
    const ran = w.run();
    await all.came;
    const from = (table_: string, cursor: number) => `/api/inbound/wait?table=${table_}&after=${cursor}&kinds=push,pull_request&timeout=50`;
    expect(seen).toEqual(['/api/inbound/wait', from('1111111111111111', 7), ...Array.from({ length: 10 }, () => from('1111111111111111', 9)), from('1111111111111111', 10), from('2222222222222222', 5), from('2222222222222222', 0)]);
    expect(pauses).toEqual([1, 5, 10, 20, 40, 80, 160, 300, 300, 300]);
    expect([woken, w.status()]).toEqual([3, { table: '2222222222222222', cursor: 0, woken: at(0) }]);
    expect([...new Set(names)]).toEqual(['1111111111111111', '2222222222222222', '2222222222222222 lost rows']);
    await held.came;
    w.stop(); // the agent stops: the wait it holds ends with it
    await Promise.all([ran, last.came]);
    expect(seen.length).toBe(answers.length);
  });

  it('what goes wrong is in the status until an answer comes', async () => {
    const paused = signal();
    const go = signal();
    const w = new Waker({
      repo: 'example/one', wake: () => undefined, table: () => undefined, now: () => at(0),
      server: { wait: async () => Promise.reject(new InboundError('the server answers 404: not found', 404)) },
      sleep: () => (paused.come(), go.came),
    });
    const ran = w.run();
    await paused.came;
    expect(w.status()).toEqual({ trouble: { reason: 'the server answers 404: not found', since: at(0), tries: 1, again: at(5) } });
    w.stop();
    go.come();
    await ran;
  });

  it('the real server started again on the same volume: a wait goes on where it was, and what came meanwhile wakes (row 36)', { timeout: 120_000 }, async () => {
    const own = mkdtempSync(path.join(tmpdir(), 'ib-'));
    ends.push(() => rmSync(own, { recursive: true, force: true }));
    const repo = 'example/one';
    const start = async () => {
      const s = await startLedgerServer({ dir: own, spec: SPEC_FILE, quiet: true, hooks: [repo] });
      ends.unshift(() => stopProcess(s.child));
      return { s, client: inboundServer(s.upload, s.ledgerToken) };
    };
    let now = await start();
    const w = await waker(repo, { wait: (...a) => now.client.wait(...a) });
    const was = w.w.status().table;
    await stopProcess(now.s.child);
    now = await start();
    // the row is there before the next answer: no order to keep between the two
    await w.by(() => now.client.fill([{ kind: 'push', repo, value: commit(A, at(0)) }]));
    expect([w.woken(), w.w.status().table]).toEqual([1, was]);
  });
});

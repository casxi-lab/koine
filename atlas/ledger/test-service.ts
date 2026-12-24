// The ledger's test service (koine/0.3/A05/T00 D4, inventory row 79): one command starts, on this
// machine, the atlas server with a new ledger, the ledger agent with a test key, its working-directory
// helper (koine/0.3/A05/T03 D3; both as this user, which stands for the owner and for the agent's user
// alike), and the export to a temporary koine repository, for koine/0.3/A03/T01 D5 and
// koine/0.3/A05/T01 D5 to run against:
//
//   npm run -s ledger:test-service -- --dir <new directory> [--state <project>:<stage>:<state> …]
//                                     [--worktrees <dir>] [--every <seconds>] [--fetch <seconds>]
//                                     [--site <dir>] [--reconcile [--poll <seconds>] [--pulls <file> [--inbound]] [--seed <dir>]]
//
// --dir must not exist or be empty, and short (the sockets are <dir>/sock/s and <dir>/cwd/s; macOS allows 104 bytes).
// Everything lives in it and stays after the service stops: the server's data and ledger file
// (ledger.db), the server's spec (spec.json, written once from this checkout's metadata.md as the image's is, so a
// project founded later on the temporary koine's main is not in it: koine/0.4/A05/T02 D4), the tokens, the test key (key.pem; its public half is the only row of the temporary
// koine's atlas/ledger/keys/), the temporary koine (origin.git: main holds this checkout's
// metadata.md, tracking.md with the --state rows in its effectivity table, by default the rows of
// this checkout's table (defaultStates; koine/0.3/A04/T03 D5), and the key directory), the agent's
// clone of it (koine/), the export's clone (export/), whose
// pushes land in origin.git's `ledger`, and the agent's state. --worktrees is where the writing tool
// must run (default: the worktrees root two levels above this checkout; the agent recognises the
// project from the working directory of the process on its socket, read through the helper); --every is the export's
// interval (default 2 seconds); --fetch how often the agent fetches the temporary koine's main (default
// the agent's 5 minutes; a test that merges into origin.git's main, such as a rollback pull request
// changing the effectivity table, gives a few seconds: koine/0.3/A05/T02 no 128). --site is a built site
// (`npm run build`) for the pages port to serve, which else has one empty page (ledger/live-bench.ts).
//
// --reconcile also runs the reconciler, the import and the mirror in the agent (koine/0.3/A05/T01 D5:
// the counterexamples of the reconciler), from the temporary koine's first commit (`reconcile.since`)
// every 10 seconds (--poll gives another number, up to 3600: a round that comes sooner was woken): a test merges
// records into origin.git's main. The first commit then also holds
// this checkout's progress/README.md and, of each --state project, its current stage's status page and
// stage plan (the overview's link) and the plan of its row's stage, with the milestone pages of a split
// stage (seedFiles), which the import of each project at that commit and the plan view read: a record
// of any of them is reconciled, and a reference to another project's number has that project's floor
// (0.3's DD-374). With no --state, a table that does not read or has no row is a usage error.
// --seed <dir> takes those files (progress/README.md, progress/projects/, plans/) from <dir> instead of this checkout
// (koine/0.3/A04/T04, OD-D573): a test that gives it does not read the checkout's progress/ or plans/, so a change
// there does not change its result (ADR-0101 decision 13); metadata.md and tracking.md still come from this checkout.
// It goes with --reconcile only, and <dir> must hold progress/README.md.
// --pulls <file> gives it pull requests
// closed without a merge: the service answers GitHub's REST paths the reconciler asks
// (ledger/reconcile/github.ts) on the loopback from that JSON file, read again at each request:
// { "closed": [{ "number", "closed_at", "merged_at", "updated_at", "files": [path, …], "head_repo"? }],
//   "open": [{ "number", "files": [path, …], "head_repo"? }] }. "head_repo" is the repository the pull request's branch
// is in: absent, koine itself; "<owner>/<name>", a fork; null, a fork that is gone. The reconciler reads only koine's
// own (koine/0.4/A00/T00 D4, DD-520).
//
// --inbound (koine/0.4/A00/T00 D2 and D3; deploy/README.md, GitHub's events) runs GitHub's events for the repositories
// under "repos" in the --pulls file, koine (casxi-lab/koine) among them for what wakes the reconciler: the server takes
// deliveries on a hooks port of its own, and the agent has an `inbound` section, so it reads them from the stand-in every
// 10 seconds, posts them to the server and waits on its run table:
// { "repos": { "<owner>/<name>": { "main": <commit>, "pulls": [<pull request>], "checks": { "<commit>": [<check run>] },
//   "reviews": { "<number>": [<review>] } } }, "fail": { "path"?, "status", "headers"? } }
// with GitHub's own objects, cut to the fields deploy/README.md lists; a pull request may have "files", its paths. A
// repository given here is answered from here alone, so koine's closed and open pull requests are too. "fail" answers every
// path that contains its "path" (without one, every path) with that status and those headers. The stand-in gives
// ETags and answers 304. A delivery is a POST to the ready line's `hooks` signed with the secret in `hooksSecret`:
//   curl -X POST "$hooks/github" -H 'content-type: application/json' -H "x-github-event: push" \
//     -H "x-github-delivery: $(uuidgen)" -H "x-hub-signature-256: sha256=$(openssl dgst -sha256 -hmac "$(cat "$hooksSecret")" \
//     -r body.json | cut -d' ' -f1)" --data-binary @body.json
//
// When everything listens it prints one JSON line on stdout: { ready, socket, server, pages, origin,
// export, owner, worktrees, since, github, hooks, hooksSecret, serverPid, cwdHelper } (since: the reconciler's start, or
// null; github: the stand-in's URL, or null; hooks: the hooks port's URL, or null; serverPid: the server's process, which a test may stop and continue to
// make homelab unreachable, koine/0.3/A03/T01 inventory no 80; cwdHelper: the helper's socket). The logs of the server, the
// helper and the agent go to stderr. SIGINT or SIGTERM stops them; if one of them exits, the others are stopped and the
// service exits 1. Needs python3, git, the native module (`npm run -s native:build`), the PostgreSQL driver in
// deploy/.pydeps and a temporary PostgreSQL 17 named by ATLAS_LEDGER_TEST_PG and ATLAS_LEDGER_TEST_PG_PASSWORD
// (deploy/pgtemp.py; atlas/README.md, Local PostgreSQL).

import { execFileSync, type ChildProcess } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { chmodSync, chownSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parseCtx } from '../extractor/lib/context.ts';
import { parseTableSpec } from '../extractor/lib/spec.ts';
import { parseProgressReadme } from '../extractor/sources/status.ts';
import { effectivityRows } from './agent/effectivity.ts';
import { tableSpecOf, withSpec } from './import/read.ts';
import { publicPem } from './export/keys.ts';
import { secretFile, startLedgerServer, startProcess } from './local-server.ts';
import { fixtureText } from './fixtures.ts';
import { PEERCRED_PATH } from './agent/socket.ts';
import { ledgerSpec, serverSpec } from './spec-json.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));
const ROOT = path.resolve(ATLAS, '..');
const STATE = /^([a-z][a-z0-9-]*):([0-9]+\.[0-9]+):(影子|台账|已回退)$/;

const log = (m: string) => process.stderr.write(`test-service: ${m}\n`);

/** The repository the stand-in answers for. */
export const PULLS_REPO = 'casxi-lab/koine';

/** `head_repo`: where its branch is; absent, PULLS_REPO itself, null, a fork that is gone. */
interface PullInFile { number: number; files: string[]; head_repo?: string | null }
type GithubObject = Record<string, unknown>;
/** A repository with GitHub's own objects, as far as they are read (ledger/inbound/backfill.ts); `files`: the paths a pull request changes. */
export interface RepoInFile {
  main?: GithubObject;
  pulls?: (GithubObject & { number: number; state: string; updated_at: string; files?: string[] })[];
  checks?: Record<string, GithubObject[]>;
  reviews?: Record<string, GithubObject[]>;
}
export interface PullsFile {
  closed?: (PullInFile & { closed_at: string; merged_at: string | null; updated_at: string })[];
  open?: PullInFile[];
  repos?: Record<string, RepoInFile>;
  fail?: { path?: string; status: number; headers?: Record<string, string> };
}

/** A pull request's `head` and `base` as GitHub answers them, as far as the reconciler reads them. */
const ends = (p: PullInFile) => ({
  head: { repo: p.head_repo === null ? null : { full_name: p.head_repo ?? PULLS_REPO } }, base: { repo: { full_name: PULLS_REPO } },
});

/** The answer to a path under /repos/<owner>/<name>/ from that repository's objects; undefined for one GitHub has not. */
function fromRepo(repo: RepoInFile, path: string, query: URLSearchParams): unknown {
  const per = Number(query.get('per_page') ?? 30);
  const from = (Number(query.get('page') ?? 1) - 1) * per;
  const page = (all: readonly unknown[] = []) => all.slice(from, from + per);
  if (path === 'commits') return page(repo.main ? [repo.main] : []);
  if (path === 'pulls') {
    const state = query.get('state') ?? 'open';
    return page((repo.pulls ?? []).filter(p => state === 'all' || p.state === state).sort((a, b) => (a.updated_at < b.updated_at ? 1 : a.updated_at > b.updated_at ? -1 : 0)));
  }
  const m = /^(commits|pulls)\/([0-9a-f]+)\/(check-runs|reviews|files)$/.exec(path);
  if (m?.[3] === 'check-runs') return { total_count: (repo.checks?.[m[2]] ?? []).length, check_runs: page(repo.checks?.[m[2]]) };
  if (m?.[3] === 'reviews') return page(repo.reviews?.[m[2]]);
  if (m?.[3] === 'files') return page((repo.pulls ?? []).find(p => p.number === Number(m[2]))?.files?.map(filename => ({ filename })));
  return undefined;
}

/**
 * GitHub's REST paths the reconciler (ledger/reconcile/github.ts) and the backfill (ledger/inbound/backfill.ts) read,
 * answered from `file` (read at each request; a test in the same process gives the object itself): the closed and the
 * open pull requests, one page, and each one's files; and what `repos` holds, page by page. With ETags, as GitHub.
 */
export function pullsStandIn(file: string | PullsFile): Server {
  return createServer((req, res) => {
    const send = (status: number, body: unknown, headers: Record<string, string> = {}) => {
      const text = JSON.stringify(body);
      const etag = `"${createHash('sha256').update(text).digest('hex')}"`;
      const same = status === 200 && req.headers['if-none-match'] === etag;
      res.writeHead(same ? 304 : status, { 'content-type': 'application/json', etag, ...headers });
      res.end(same ? undefined : text);
    };
    let data: PullsFile;
    try {
      data = typeof file === 'string' ? JSON.parse(readFileSync(file, 'utf8')) as PullsFile : file;
    } catch (e) {
      return send(500, { message: (e as Error).message });
    }
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (data.fail && url.pathname.includes(data.fail.path ?? '')) return send(data.fail.status, { message: 'as the file says' }, data.fail.headers);
    const [, name, rest] = /^\/repos\/([^/]+\/[^/]+)\/(.+)$/.exec(url.pathname) ?? [];
    const repo = name === undefined ? undefined : data.repos?.[name];
    if (repo) {
      const body = fromRepo(repo, rest, url.searchParams);
      return body === undefined ? send(404, { message: 'Not Found' }) : send(200, body);
    }
    const base = `/repos/${PULLS_REPO}/pulls`;
    const page = Number(url.searchParams.get('page') ?? '1');
    if (url.pathname === base) {
      const state = url.searchParams.get('state');
      if (page > 1) return send(200, []);
      if (state === 'closed') return send(200, (data.closed ?? []).map(p => ({ ...p, files: undefined, head_repo: undefined, ...ends(p) })));
      if (state === 'open') return send(200, (data.open ?? []).map(p => ({ number: p.number, closed_at: null, merged_at: null, updated_at: '', ...ends(p) })));
    }
    const m = new RegExp(`^${base}/([0-9]+)/files$`).exec(url.pathname);
    if (m) {
      const p = [...(data.closed ?? []), ...(data.open ?? [])].find(x => x.number === Number(m[1]));
      if (!p) return send(404, { message: 'Not Found' });
      return send(200, page > 1 ? [] : p.files.map(filename => ({ filename })));
    }
    send(404, { message: 'Not Found' });
  });
}

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s ledger:test-service -- --dir <new directory> [--state <project>:<stage>:<state> …] [--worktrees <dir>] [--every <seconds>] [--fetch <seconds>] [--site <dir>] [--reconcile [--poll <seconds>] [--pulls <file> [--inbound]] [--seed <dir>]]`);
  process.exit(2);
}

/**
 * The --state values the service starts with when none is given: the rows of the effectivity table (T55) of
 * `tracking`, read with the table spec of `metadata` by the one reader of the table (agent/effectivity.ts), in the
 * table's order (koine/0.3/A04/T03 D5).
 */
export function defaultStates(tracking: string, metadata: string): string[] {
  return effectivityRows(tracking, metadata).map(r => `${r.project}:${r.stage}:${r.state}`);
}

/**
 * The files of this checkout that the temporary koine's first commit holds with --reconcile, besides metadata.md and
 * tracking.md: `overview` (progress/README.md) and, of each project of `states`, the current stage's status page and
 * stage plan the overview links (plans/<p>-<x.y>.md beside progress/projects/<p>-<x.y>.md), with the milestone pages
 * of both (`<p>-<x.y>-<m>.md`, ADR-0066), and the stage plan of the row's own stage with its milestone pages, as the
 * agent's plan view reads the stages of the overview and of the effectivity table (agent/koine-main.ts, ledger/plan.ts
 * `readPlan` with `extra`); those of `files` (this checkout's paths). A project the overview links no status page for
 * has only its row's plan (koine/0.3/A04/T03 D5, review 1).
 */
export function seedFiles(states: readonly string[], overview: string, metadata: string, files: readonly string[]): string[] {
  const read = withSpec(tableSpecOf(metadata, '0'.repeat(40)), () => parseProgressReadme(overview, { repo: 'casxi-build', path: 'progress/README.md', sha: '0'.repeat(40) }));
  const have = new Set(files);
  const stage = (dir: string, stem: string) => {
    const milestone = new RegExp(`^${dir}/${stem.replace(/\./g, '\\.')}-[a-z][0-9]{2}\\.md$`);
    return [`${dir}/${stem}.md`, ...files.filter(f => milestone.test(f)).sort()].filter(f => have.has(f));
  };
  const out = ['progress/README.md'];
  for (const state of states) {
    const row = STATE.exec(state);
    if (!row) continue;
    const [, project, own] = row;
    const page = read.projects.find(p => p.project === project)?.statusPage;
    const m = page === undefined ? null : /^progress\/projects\/([a-z][a-z0-9-]*-[0-9]+\.[0-9]+)\.md$/.exec(page);
    if (m && m[1].slice(0, m[1].lastIndexOf('-')) === project) for (const dir of ['progress/projects', 'plans']) out.push(...stage(dir, m[1]));
    out.push(...stage('plans', `${project}-${own}`));
  }
  return [...new Set(out)];
}

/**
 * The --state values: those given, else `defaultStates`. A table that does not read, or has no row, throws the
 * usage error's message: the service would start with no project (koine/0.3/A04/T03 D5, review 1).
 */
export function statesOf(given: readonly string[] | undefined, tracking: string, metadata: string): string[] {
  if (given !== undefined) return [...given];
  let states: string[];
  try {
    states = defaultStates(tracking, metadata);
  } catch (e) {
    throw new Error(`the effectivity table of docs/governance/tracking.md does not read (${(e as Error).message}); give --state`);
  }
  if (states.length === 0) throw new Error('the effectivity table of docs/governance/tracking.md has no row; give --state');
  return states;
}

/** tracking.md with `rows` as the effectivity table's rows (T55), in place of the rows it has. */
export function withEffectivity(tracking: string, rows: readonly string[]): string {
  const lines = tracking.split('\n');
  const at = lines.findIndex(l => l === '## 台账生效表');
  const sep = lines.findIndex((l, i) => i > at && l === '| --- | --- | --- |');
  if (at === -1 || sep === -1) throw new Error('tracking.md has no effectivity table');
  let end = sep + 1;
  while (end < lines.length && lines[end].startsWith('|')) end++;
  lines.splice(sep + 1, end - sep - 1, ...rows);
  return lines.join('\n');
}

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, {
  cwd, encoding: 'utf8',
  env: { ...process.env, GIT_AUTHOR_NAME: 'test service', GIT_AUTHOR_EMAIL: 'test-service@koine.invalid', GIT_COMMITTER_NAME: 'test service', GIT_COMMITTER_EMAIL: 'test-service@koine.invalid' },
});

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      dir: { type: 'string' }, state: { type: 'string', multiple: true }, worktrees: { type: 'string' }, every: { type: 'string' },
      fetch: { type: 'string' }, reconcile: { type: 'boolean' }, poll: { type: 'string' }, pulls: { type: 'string' }, inbound: { type: 'boolean' },
      seed: { type: 'string' }, site: { type: 'string' },
    },
  });
  if (!values.dir) usage('--dir is required');
  const dir = path.resolve(values.dir);
  if (existsSync(dir) && readdirSync(dir).length > 0) usage(`${dir} is not empty`);
  if (Buffer.byteLength(path.join(dir, 'sock', 's')) > 100) usage(`${dir} is too long for a socket path`);
  const metadata = readFileSync(path.join(ROOT, 'docs', 'governance', 'metadata.md'), 'utf8');
  const tracking = readFileSync(path.join(ROOT, 'docs', 'governance', 'tracking.md'), 'utf8');
  let states: string[];
  try {
    states = statesOf(values.state, tracking, metadata);
  } catch (e) {
    usage((e as Error).message);
  }
  for (const s of states) if (!STATE.test(s)) usage(`--state ${s} is not <project>:<stage>:影子|台账|已回退`);
  const every = Number(values.every ?? 2);
  if (!Number.isInteger(every) || every < 1 || every > 30) usage('--every is 1 to 30 seconds');
  const fetchSeconds = values.fetch === undefined ? undefined : Number(values.fetch);
  if (fetchSeconds !== undefined && (!Number.isInteger(fetchSeconds) || fetchSeconds < 1 || fetchSeconds > 300)) usage('--fetch is 1 to 300 seconds');
  if (values.seed !== undefined && !values.reconcile) usage('--seed goes with --reconcile');
  const from = values.seed === undefined ? ROOT : path.resolve(values.seed);
  if (values.seed !== undefined && !existsSync(path.join(from, 'progress', 'README.md'))) usage(`--seed ${from} holds no progress/README.md`);
  const site = values.site === undefined ? undefined : path.resolve(values.site);
  if (site !== undefined && !existsSync(path.join(site, 'index.html'))) usage(`--site ${site} holds no index.html`);
  if (!existsSync(PEERCRED_PATH)) usage(`${PEERCRED_PATH} is not built: npm run -s native:build`);
  if (values.pulls !== undefined && !values.reconcile) usage('--pulls goes with --reconcile');
  const pullsFile = values.pulls === undefined ? undefined : path.resolve(values.pulls);
  if (values.poll !== undefined && !values.reconcile) usage('--poll goes with --reconcile');
  const poll = Number(values.poll ?? 10);
  if (!Number.isInteger(poll) || poll < 10 || poll > 3600) usage('--poll is 10 to 3600 seconds');
  if (values.inbound && pullsFile === undefined) usage('--inbound goes with --pulls');
  const inboundRepos = values.inbound ? Object.keys((JSON.parse(readFileSync(pullsFile!, 'utf8')) as PullsFile).repos ?? {}) : undefined;
  if (inboundRepos?.length === 0) usage('--inbound: the --pulls file names no repository under "repos"');
  const worktrees = realpathSync(values.worktrees ?? path.resolve(ROOT, '..', '..'));

  mkdirSync(dir, { recursive: true, mode: 0o700 });
  chmodSync(dir, 0o700);
  mkdirSync(path.join(dir, 'tmp'), { mode: 0o700 });
  chmodSync(path.join(dir, 'tmp'), 0o700);
  mkdirSync(path.join(dir, 'sock'));
  chmodSync(path.join(dir, 'sock'), 0o750);
  mkdirSync(path.join(dir, 'cwd'));
  chmodSync(path.join(dir, 'cwd'), 0o750);
  // The helper's directory has the agent's primary group, which it checks: here this user's (a new
  // directory takes its parent's group on macOS, so it is set).
  chownSync(path.join(dir, 'cwd'), process.getuid!(), process.getgid!());
  const { privateKey } = generateKeyPairSync('ed25519');
  const keyFile = secretFile(path.join(dir, 'key.pem'), privateKey.export({ type: 'pkcs8', format: 'pem' }) as string);

  // The temporary koine: main with this checkout's pages, the --state rows and the test key.
  const { spec: table } = parseTableSpec(metadata, parseCtx('0'.repeat(40)));
  if (!table) throw new Error('metadata.md gives no table spec');
  writeFileSync(path.join(dir, 'spec.json'), fixtureText(serverSpec(ledgerSpec(table)))); // as the image carries it (scripts/write-ledger-spec.ts)
  const seed = path.join(dir, 'seed');
  mkdirSync(path.join(seed, 'docs', 'governance'), { recursive: true });
  mkdirSync(path.join(seed, 'atlas', 'ledger', 'keys'), { recursive: true });
  cpSync(path.join(ROOT, 'docs', 'governance', 'metadata.md'), path.join(seed, 'docs', 'governance', 'metadata.md'));
  if (values.reconcile) {
    // the overview and the stage pages: from --seed, else from this checkout
    const files = ['progress/projects', 'plans'].flatMap(d => (existsSync(path.join(from, d)) ? readdirSync(path.join(from, d)).map(n => `${d}/${n}`) : []));
    for (const p of seedFiles(states, readFileSync(path.join(from, 'progress', 'README.md'), 'utf8'), metadata, files)) {
      mkdirSync(path.dirname(path.join(seed, p)), { recursive: true });
      cpSync(path.join(from, p), path.join(seed, p));
    }
  }
  writeFileSync(path.join(seed, 'docs', 'governance', 'tracking.md'), withEffectivity(tracking, states.map(s => {
    const [, project, stage, state] = STATE.exec(s)!;
    return `| ${project} | ${stage} | ${state} |`;
  })));
  writeFileSync(path.join(seed, 'atlas', 'ledger', 'keys', 'keys.tsv'), 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t-\tthe test service\'s key\n');
  writeFileSync(path.join(seed, 'atlas', 'ledger', 'keys', 'test.pem'), publicPem(privateKey));
  git(seed, 'init', '-q', '-b', 'main');
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'test service: koine main');
  git(dir, 'clone', '-q', '--bare', seed, 'origin.git');
  git(dir, 'clone', '-q', 'origin.git', 'koine');
  git(dir, 'clone', '-q', '--bare', 'origin.git', 'export');
  chmodSync(path.join(dir, 'export'), 0o700);
  const since = values.reconcile ? git(seed, 'rev-parse', 'HEAD').trim() : undefined;

  const children: ChildProcess[] = [];
  let stopping = false;
  const stop = (code: number) => {
    stopping = true;
    for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill('SIGTERM');
    setTimeout(() => {
      for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL');
      process.exit(code);
    }, 3000).unref();
    if (children.every(c => c.exitCode !== null || c.signalCode !== null)) process.exit(code);
  };
  process.on('SIGINT', () => stop(0));
  process.on('SIGTERM', () => stop(0));
  const watch = (name: string, c: ChildProcess) => {
    children.push(c);
    c.on('exit', code => {
      if (stopping) {
        if (children.every(x => x.exitCode !== null || x.signalCode !== null)) process.exit(0);
        return;
      }
      log(`${name} exited ${code}; stopping`);
      stop(1);
    });
  };

  try {
    // The stand-in for GitHub (--pulls), on the loopback, before the agent reads its config.
    let github: string | undefined;
    if (pullsFile) {
      const s = pullsStandIn(pullsFile);
      await new Promise<void>(resolve => s.listen(0, '127.0.0.1', () => resolve()));
      github = `http://127.0.0.1:${(s.address() as { port: number }).port}`;
    }
    const server = await startLedgerServer({ dir, spec: path.join(dir, 'spec.json'), site, ...(inboundRepos ? { hooks: inboundRepos } : {}) });
    watch('server', server.child);
    const ledgerToken = server.ledgerTokenFile;
    // The working-directory helper, bundled as installed (ledger/cwd-helper/), serving this user as the agent's.
    const helperBundle = path.join(dir, 'cwd-helper.mjs');
    execFileSync(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), '--cwd-helper', helperBundle], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });
    const cwdHelper = path.join(dir, 'cwd', 's');
    const helper = await startProcess('cwd-helper', process.execPath, [helperBundle, '--socket', cwdHelper, '--agent-uid', String(process.getuid!()), '--peercred', PEERCRED_PATH], { cwd: dir, env: { PATH: process.env.PATH ?? '/usr/bin:/bin' } }, /listening on /);
    watch('cwd-helper', helper.child);
    const bundle = path.join(dir, 'agent.mjs');
    execFileSync(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), bundle], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });
    const socket = path.join(dir, 'sock', 's');
    const config = path.join(dir, 'config.json');
    const githubToken = github ? secretFile(path.join(dir, 'github-token'), 'test-service-token\n') : undefined;
    writeFileSync(config, JSON.stringify({
      socket, owner: process.getuid!(), worktrees, server: server.upload, tokenFile: ledgerToken, keyFile,
      state: path.join(dir, 'state'), koine: path.join(dir, 'koine'), peercred: PEERCRED_PATH, cwdHelper,
      ...(fetchSeconds === undefined ? {} : { fetchMinutes: fetchSeconds / 60 }),
      export: { repo: path.join(dir, 'export'), everySeconds: every, name: 'test service export', email: 'test-service@koine.invalid' },
      ...(since ? {
        reconcile: {
          since, everySeconds: poll,
          ...(github ? { github: { repo: PULLS_REPO, tokenFile: githubToken, api: github } } : {}),
        },
      } : {}),
      ...(inboundRepos ? { inbound: { repos: inboundRepos, tokenFile: githubToken, everySeconds: 10, api: github } } : {}),
    }, null, 2));
    chmodSync(config, 0o644);
    const agent = await startProcess('agent', process.execPath, [bundle, '--config', config], { cwd: dir, env: { PATH: process.env.PATH ?? '/usr/bin:/bin', TMPDIR: path.join(dir, 'tmp') } }, /listening on /);
    watch('agent', agent.child);
    process.stdout.write(`${JSON.stringify({
      ready: true, socket, server: server.upload, pages: server.pages, origin: path.join(dir, 'origin.git'), export: path.join(dir, 'export'),
      owner: process.getuid!(), worktrees, since: since ?? null, github: github ?? null,
      hooks: server.hooks?.url ?? null, hooksSecret: server.hooks?.secretFile ?? null, serverPid: server.child.pid ?? null, cwdHelper,
    })}\n`);
  } catch (e) {
    log((e as Error).message);
    stop(1);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(e => {
    log((e as Error).message);
    process.exit(1);
  });
}

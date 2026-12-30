// The ledger agent's process (launchd keeps it running as its own user; deploy/launchd/ledger-agent.plist
// and atlas/deploy/README.md, Ledger agent). It is installed as one file: `npm run -s ledger:agent
// -- <out.mjs>` bundles this entry with the locked esbuild (ledger/agent/bundle.mjs), so at run time
// only Node, that file and the native module are needed, each with its SHA-256 recorded; no
// node_modules and no transpiler cache:
//   node <ledger-agent.mjs> --config <file>
// The config is JSON: socket (its directory must be the agent's, not writable by group or others),
// owner (the owner's uid), worktrees (their root's real path), server (the upload port's URL, https
// or http on the loopback), tokenFile and keyFile (the ledger token; the Ed25519 signing key,
// PKCS #8 PEM; both 0600, the agent's), state (its own 0700 directory), koine (the agent's own koine clone,
// fetched every fetchMinutes, default 5), peercred (the installed native module, an absolute path;
// no default), cwdHelper (the working-directory helper's socket, an absolute path; no default:
// koine/0.3/A05/T03 D3, OD-D388, ledger/cwd-helper/; the agent recognises each writer's project from
// the working directory the helper reads, and refuses every write while the helper does not answer).
// TMPDIR must be the agent's own 0700 directory; the config and peercred.node must be
// regular files of root or the agent that no one else may write. The plan view and the active slots
// (koine/0.3/A03/T01: atlas/shared/ledger/next.ts over the plan ledger/plan.ts reads from the clone's
// main, on the ledger's projection) serve the guards and the export's tasks.tsv.
//
// With `export` in the config (batch 3, ledger/export/): repo (the export's own clone of koine, the
// agent's 0700 directory; its `origin` takes pushes to `ledger` with the export's deploy key),
// everySeconds (1 to 30, default 10), and optionally name and email (the commits' author). The
// export verifies with the key directory of the koine clone's main and compares with this agent's
// mirror; its state and alarm are in the answer to `status`.
//
// With `reconcile` in the config (koine/0.3/A05/T01, ledger/reconcile/): since (the commit to start
// after, the import's; 40 hex digits), everySeconds (10 to 3600, default 60: `git ls-remote` of main,
// a fetch of the koine clone only when it moved), and github (repo, `owner/name`, and tokenFile: a
// fine-grained token of the agent's user for koine only, Metadata and Pull requests: Read; 0600, the
// agent's; optionally api, GitHub's REST API's URL, which only the test service sets), for pull
// requests closed without a merge. At its first start it primes from the root of
// main to since (and rebuilds a lost state from the ledger's events); it reads the effectivity table of each commit it reconciles from that commit's first
// parent, not from main's head. The reconciler checks itself every hour; its state and alarms are in
// the answer to `status`, HEAD.json's `reconciled_through` is its last commit whose events the export
// has written, and T57's `recorded_in` is where it found each decision first recorded (records'
// `resolves`, ADRs' `concludes`). The plan view at each commit is the one of koine/0.3/A03/T01 (the
// plan read at that commit of the clone, on the ledger's projection then), and the findings view the
// findings projection then (its batch 3); a finding disposed of after a cutover that the ledger does
// not hold is refused (`no-such-finding`, koine/0.3/A05/T04), and only a view not wired holds the
// commit with the alarm `plan-unknown`.
//
// With `reconcile`, the import and the continuous mirror run too (koine/0.3/A05/T02, ledger/import/),
// in turn with the reconciler one commit at a time (review 1 M1): the projects whose rows the commit `since` holds are
// imported at it, the reconciler's first start waits for the import (it reads the import's held
// closes, DD-224), and every later commit of main the reconciler reached is imported again for the
// projects whose row reads 影子 or 已回退 on its first parent; the export renders each imported
// project's status page (status.md) from the ledger. `reconcile.confirmed`, optional, is a TSV of the
// values the projects confirmed for the candidate table (subject, field, value, optionally record). The import's state
// is in the answer to `status` (`import`); the cutover of a project waits until its cutover commit is
// imported again. The import's replay reads the plan at each commit as the reconciler does.
// The confirmed values are read once, at the start: a changed file takes effect after a restart.
// `import`, optional (koine/0.3/A05/T03 D1): `answers`, a list of `{ dir, recursive }`, the directories
// of the owner's answer files the import and the mirror fill the decided decisions from (relative to
// `import.artifacts`, or absolute, and in it; `artifacts` by default `artifacts/` beside `worktrees`),
// checked at the start and read again at each commit imported or followed (ledger/import/answers.ts);
// without it no answer file is read (OD-D389). The agent's user must be able to read them: one it
// cannot read holds the mirror with the alarm `answers-unread` in `status` (ledger/import/mirror.ts).
//
// With `inbound` in the config (koine/0.4/A00/T00, ledger/inbound/): repos (a list of `owner/name`, those of the
// server's --hooks-repos), tokenFile (a GitHub token that may read them, deploy/README.md, Deployment items; 0600,
// the agent's), everySeconds (10 to 3600, default 60) and optionally api, as reconcile.github's. The agent then reads
// those repositories from GitHub and posts what it read to the server's run table, and, with reconcile.github, waits
// on that table to start a round of the reconciler, and to read main's plan and records again (DD-546), as soon as
// koine's main moves or a pull request of koine's own closes without a merge. Both use a client of their own and hold
// neither the sessions nor the rounds; what
// goes wrong is in the answer to `status` (`inbound`).
//
// With `verifierSocket` in the config (koine/0.4/A02/T00), an absolute path in a directory that is the agent's alone (0700),
// the verifier, which runs as the same user, hands over the owner's signed commands there (agent.ts `owner`). Without it
// nothing of the owner's can be written.

import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Exporter, startExport } from '../export/exporter.ts';
import { LedgerRepo } from '../export/repo.ts';
import type { ExportView } from '../export/snapshot.ts';
import { Agent } from './agent.ts';
import { agentExportView } from './export-view.ts';
import { followMain, KoineMain } from './koine-main.ts';
import { checkInstalledFile, checkPrivateDir, checkSocketDir, checkTmpDir, readSecret } from './secrets.ts';
import { checkServerUrl, httpServer } from './server.ts';
import { peerProcess } from './cwd.ts';
import { procOf } from './proc.ts';
import { privateKey } from './sign.ts';
import { listen, loadNative } from './socket.ts';
import { Store } from './store.ts';
import { SPEC_GATE_FROM } from '../../extractor/spec-gate.ts';
import { leadGroups } from '../exec.ts';
import { tasksNow, viewOn } from '../plan.ts';
import { CliGit } from '../reconcile/git.ts';
import { githubPulls } from '../reconcile/github.ts';
import { reconcileViews } from '../reconcile/views.ts';
import { reconcileEveryMs, Reconciler, RECONCILER_ACTOR, SELF_CHECK_MS, type ReconcileState } from '../reconcile/reconcile.ts';
import { importAnswersConfig } from '../import/answers.ts';
import { IMPORTER_ACTOR, parseConfirmed, type Confirmed } from '../import/importer.ts';
import { alternate, Mirror, type MirrorState } from '../import/mirror.ts';
import { Backfill, inboundConfig } from '../inbound/backfill.ts';
import { inboundServer } from '../inbound/client.ts';
import { rounds, Waker } from '../inbound/wake.ts';

const log = (m: string) => console.error(`${new Date().toISOString().slice(0, 19)}Z ${m}`);

/** The values the projects confirmed for the import's candidate table: a TSV with the columns subject, field, value (and optionally record). */
function readConfirmedFile(file: string): Confirmed[] {
  checkInstalledFile(file);
  return parseConfirmed(readFileSync(file, 'utf8'));
}

async function main(): Promise<void> {
  leadGroups(); // before any git: what the agent starts ends with it, and at a time limit with all it started (DD-531)
  const i = process.argv.indexOf('--config');
  if (i === -1 || !process.argv[i + 1]) throw new Error('usage: node <ledger-agent.mjs> --config <file>');
  const configFile = process.argv[i + 1];
  checkInstalledFile(configFile);
  const c = JSON.parse(readFileSync(configFile, 'utf8')) as Record<string, string | number>;
  checkTmpDir(process.env.TMPDIR);
  checkSocketDir(path.dirname(String(c.socket)));
  if (c.verifierSocket !== undefined) {
    if (typeof c.verifierSocket !== 'string' || !path.isAbsolute(c.verifierSocket)) throw new Error('the config names no absolute path for verifierSocket');
    checkPrivateDir(path.dirname(c.verifierSocket), 'the directory of verifierSocket');
  }
  const key = privateKey(readSecret(String(c.keyFile)));
  const token = readSecret(String(c.tokenFile));
  const server = httpServer(String(c.server), token);
  if (typeof c.peercred !== 'string' || !path.isAbsolute(c.peercred)) throw new Error('the config names no absolute path for peercred');
  checkInstalledFile(c.peercred);
  if (typeof c.cwdHelper !== 'string' || !path.isAbsolute(c.cwdHelper)) throw new Error('the config names no absolute path for cwdHelper (the working-directory helper\'s socket)');
  const native = loadNative(c.peercred);
  const readPeer = native.peercred;
  const peer = peerProcess(procOf(native), { socket: c.cwdHelper, owner: Number(c.owner), readPeer });
  const koine = new KoineMain(String(c.koine));
  try {
    await koine.fetch();
  } catch (e) {
    log(`ledger agent: fetching koine failed, reading the clone as it is: ${JSON.stringify((e as Error).message)}`);
  }
  let main = await koine.read();
  // The state directory: the agent's own, 0700 (made so when new), before anything in it is read.
  mkdirSync(String(c.state), { recursive: true, mode: 0o700 });
  checkPrivateDir(String(c.state), 'state');
  const store = new Store(String(c.state));
  const now = () => `${new Date().toISOString().slice(0, 19)}Z`;
  let exporter: Exporter | undefined;
  let reconciler: Reconciler | undefined;
  let mirror: Mirror | undefined;
  let backfill: Backfill | undefined;
  let waker: Waker | undefined;
  /** Ask for a round of the reconciler now, for a change of the repository `repo` (reconcile.github's). */
  let wakes: { repo: string; wake(): void } | undefined;
  const ex = c.export as unknown as Record<string, unknown> | undefined;
  if (ex !== undefined) {
    if (typeof ex !== 'object' || ex === null || typeof ex.repo !== 'string' || !path.isAbsolute(ex.repo)) throw new Error('export.repo is not an absolute path');
    checkPrivateDir(ex.repo, 'export.repo');
    const repo = new LedgerRepo(ex.repo, { identity: { name: String(ex.name ?? 'atlas ledger export'), email: String(ex.email ?? 'ledger-export@koine.invalid') } });
    // The plan's tasks and the active slots of main's plan on the exported projection (koine/0.3/A03/T01);
    // T61 from the findings projection (its batch 3, DD-213); the status page rendered from the imported
    // facts and the projection (koine/0.3/A05/T02).
    // The view is agent/export-view.ts's (a test reads the same wiring; review 1 M-2).
    const view = (): ExportView => agentExportView({
      main: () => main,
      taken: prefix => store.projects().flatMap(p => store.project(p).taken[prefix] ?? []),
      // T57's recorded_in and the rendered page's 记入: where the reconciler found each decision recorded (DD-222, OD-D284; DD-240).
      recordedIn: d => reconciler?.recordedIn(d),
    });
    exporter = new Exporter({
      spec: () => main.spec, keys: () => main.keys, view, server, mirror: () => store.mirror(), projection: (seq, spec) => agent.projectionAt(seq, spec), repo, now, reconciledThrough: seq => (reconciler ? reconciler.reconciledThrough(seq) : 0), log,
      written: { load: () => store.exportWritten(), save: w => store.saveExportWritten(w) },
    });
  }
  const agent = new Agent({
    spec: main.spec, store, server, key, worktrees: String(c.worktrees), plan: (state, events) => viewOn(main.spec, main.plan, state, events),
    effectivity: p => main.effectivity.get(p), now, log, exportStatus: exporter ? () => exporter!.status() : undefined, koineMain: () => main.commit,
    // The reconciler's state, with the mirror's alarm beside it: a stopped mirror holds the reconciler (`stopped: mirror`; verification 1 N5).
    keys: () => main.keys, reconcileStatus: () => {
      const st = reconciler?.status();
      const alarm = mirror?.alarmNow();
      return st && alarm ? { ...st, mirror: alarm } : st;
    },
    mirrored: (p, commit) => mirror?.mirrored(p, commit), importStatus: () => mirror?.status(),
    inboundStatus: () => backfill && { backfill: backfill.status(), ...(waker ? { wake: waker.status() } : {}) },
    // main's files, for the check of the cell texts (ledger/cells.ts; koine/0.3/A05/T06 D4)
    files: () => main.files,
    reread: () => following.reread(),
    tasksNow: (state, events, tasks) => tasksNow(main.spec, main.table, main.plan, state, events, tasks), mainHas: commit => koine.has(commit, main.commit),
  });
  const rc = c.reconcile as unknown as Record<string, unknown> | undefined;
  if (rc !== undefined) {
    if (typeof rc !== 'object' || rc === null || typeof rc.since !== 'string' || !/^[0-9a-f]{40}$/.test(rc.since)) throw new Error('reconcile.since is not a commit');
    const every = reconcileEveryMs(rc.everySeconds);
    const gh = rc.github as Record<string, unknown> | undefined;
    // `api` (the test service's stand-in for GitHub, ledger/test-service.ts): https, or http on the loopback, as the server.
    const api = gh?.api === undefined ? undefined : checkServerUrl(String(gh.api)).toString();
    const pulls = gh === undefined ? undefined : githubPulls({ repo: String(gh.repo), token: readSecret(String(gh.tokenFile)).trim(), ...(api ? { api } : {}) });
    const confirmed = typeof rc.confirmed === 'string' ? readConfirmedFile(rc.confirmed) : undefined;
    // The answer files' directories (koine/0.3/A05/T03 D1), checked now: each a directory in the artifacts directory.
    const answers = importAnswersConfig(c.import, String(c.worktrees));
    // The plan at each commit the import, the mirror and the reconciler judge (koine/0.3/A03/T01), and
    // the findings view: one wiring, which the periodic review takes too (ledger/reconcile/views.ts).
    const { planAt, planReady, check, findingsAt } = reconcileViews(String(c.koine), () => main.spec, () => main.table);
    // The import and the continuous mirror (koine/0.3/A05/T02): before each reconciler round, never past it.
    mirror = new Mirror({
      spec: () => main.spec, repo: String(c.koine), git: new CliGit(String(c.koine)),
      write: compute => agent.runInternal('importer', IMPORTER_ACTOR, compute), planAt, planReady, effectiveDay: () => SPEC_GATE_FROM,
      state: { load: () => store.importState() as MirrorState | undefined, save: st => store.saveImportState(st) },
      since: rc.since, target: () => {
        const t = reconciler?.reconciledThrough();
        return typeof t === 'string' ? t : undefined;
      },
      confirmed: confirmed ? () => confirmed : undefined, answers, now, log,
    });
    reconciler = new Reconciler({
      spec: () => main.spec, git: new CliGit(String(c.koine)), pulls, events: () => store.mirror(),
      write: compute => agent.runInternal('reconciler', RECONCILER_ACTOR, compute), planAt, planReady, check, findingsAt,
      effectiveDay: () => SPEC_GATE_FROM,
      state: { load: () => store.reconcileState() as ReconcileState | undefined, save: st => store.saveReconcileState(st) },
      imported: () => mirror!.held(),
      mirroredThrough: () => mirror!.through(),
      since: rc.since, now, log,
    });
    // The mirror and the reconciler in turn, one commit at a time, until neither moves (review 1 M1). Each tells an error
    // thrown in its tick as its alarm (DD-471, DD-530); the mirror's throws when its state does not save.
    const quiet = { imported: [], mirrored: 0 };
    const round = () => alternate(
      { tick: () => mirror!.tick().catch(e => (log(`ledger import: ${(e as Error).message}`), quiet)) },
      { tick: () => reconciler!.tick().catch(e => (log(`ledger reconciler: ${(e as Error).message}`), { reconciled: 0, closed: 0 })) },
    );
    const { poll, wake } = rounds(round);
    setInterval(poll, every).unref();
    if (gh !== undefined) wakes = { repo: String(gh.repo), wake };
    setInterval(() => void reconciler!.selfCheck().catch(e => log(`ledger reconciler: self-check failed: ${(e as Error).message}`)), SELF_CHECK_MS).unref();
  }
  const following = followMain(koine, main.commit, m => {
    main = m;
    agent.setSpec(m.spec);
  }, Number(c.fetchMinutes ?? 5) * 60_000, log);
  await agent.refresh().catch(e => log(`ledger agent: refresh failed: ${(e as Error).message}`));
  setInterval(() => void agent.refresh().catch(e => log(`ledger agent: refresh failed: ${(e as Error).message}`)), 60_000);
  if (exporter) {
    startExport(exporter, Number((ex as Record<string, unknown>).everySeconds ?? 10) * 1000);
    void exporter.tick();
  }
  if (c.inbound !== undefined) {
    const ib = inboundConfig(c.inbound);
    const table = inboundServer(String(c.server), token);
    const filling = (backfill = new Backfill({ repos: ib.repos, token: readSecret(ib.tokenFile), server: table, api: ib.api, now, log }));
    // Both end with the process: the server sees the connection of a wait it holds close.
    void filling.tick();
    setInterval(() => void filling.tick(), ib.everyMs).unref();
    if (wakes) {
      const { repo, wake } = wakes;
      // One event wakes both: what a merged record allows (its task's next batch) the reconciler confirms, and the guards
      // read the record on main (DD-546). Neither waits for the other, but for a fetch of their one clone (../fetch.ts).
      waker = new Waker({ server: table, repo, wake: () => (wake(), following.wake()), table: at => filling.tableIs(at), now, log });
      void waker.run();
    }
  }
  await listen({ path: String(c.socket), owner: Number(c.owner), readPeer, peer, handle: (r, cwd) => agent.handle(r, cwd), log });
  if (c.verifierSocket !== undefined) await listen({ path: String(c.verifierSocket), owner: process.getuid!(), readPeer, handle: r => agent.owner(r), log, mode: 0o600 });
  log(`ledger agent: listening on ${String(c.socket)}${c.verifierSocket === undefined ? '' : ` and, for the verifier, on ${String(c.verifierSocket)}`} (koine main ${main.commit.slice(0, 8)})`);
}

main().catch(e => {
  log(`ledger agent: ${(e as Error).message}`);
  process.exit(1);
});

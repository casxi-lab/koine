// The large sample of koine/0.3/A05/T00 D5 (inventory row 84): how long a rebuild of the ledger from
// the `ledger` branch takes (target: 30 minutes, ADR-0076 decision 9), and with it what grows with the
// ledger in the export (batch 3's review L6: each batch replays every event; a restart reads the whole
// branch) and in the agent (batch 2's low finding: each request replays the whole mirror):
//
//   npm run -s ledger:bench -- --dir <new directory> [--count <n>] [--seed <n>] [--spec <ledger spec JSON>]
//
// 1. The events: the fixed-seed generator of the fixtures (ledger/fixtures.ts, randomChain: every
//    kind, the three modes, leases, notices, claims; one event a minute), signed again with a key made
//    for the run and chained again.
// 2. The branch as the export leaves it after running that long: one events file per UTC day of the
//    events' `at`, each line an event's JCS text, and HEAD.json; one commit pushed to a bare repository
//    in --dir.
// 3. The export (ledger/export/, as the agent runs it): a new exporter's first tick loads the branch
//    (a restart); then one more event, exported in one batch (the cost of every batch at this size).
// 4. The agent: the replay of its mirror each request made before DD-217, and since DD-217 the one
//    projection and index it keeps (built once at start, then one event at a time; a request with
//    queued events judges on a copy), which the export reads too; the kept projection's digest is
//    compared with the replay's.
// 5. The rebuild (ledger/rebuild.ts): the branch read and checked as the rebuild reads it, its events
//    posted into a new ledger of the atlas server on the loopback (python3, a new schema in the temporary
//    PostgreSQL 17 that ATLAS_LEDGER_TEST_PG names, one transaction per request; start it with
//    `deploy/pgtemp.py start --durable` for a reading to compare), read back and the projection's digest compared.
// Prints one JSON object (also written to <dir>/bench.json): the count and size of the events, each
// step's time in milliseconds, the process's peak resident memory, and the machine (Node, CPU,
// platform). The copies of the events are dropped between steps, so at most two are held at once.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, type KeyObject } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { jcs } from '../shared/ledger/jcs.ts';
import { FactsIndexer } from '../shared/ledger/facts.ts';
import { applyEvent, cloneProjection, emptyProjection, groupOfEvent, replay, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { httpServer } from './agent/server.ts';
import { signEvent } from './agent/sign.ts';
import { loadBranch } from './export/branch.ts';
import { Exporter } from './export/exporter.ts';
import { parseKeyDirectory, publicPem } from './export/keys.ts';
import { LedgerRepo } from './export/repo.ts';
import { KNOWN, type SnapshotType } from './export/snapshot.ts';
import { randomChain } from './fixtures.ts';
import { eventHash } from './hash.ts';
import { startLedgerServer, stopProcess } from './local-server.ts';
import { digestOf, projectionDigest, rebuild } from './rebuild.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));

/** The events signed with `key` and chained again (their content otherwise as generated). */
export function resign(events: readonly LedgerEvent[], key: KeyObject): LedgerEvent[] {
  let prev = '0'.repeat(64);
  return events.map(e => {
    const { seq, prev: _p, hash: _h, sig: _s, ...body } = e;
    const ev = { ...body, sig: signEvent(key, body), seq, prev } as unknown as LedgerEvent;
    ev.hash = eventHash(ev);
    prev = ev.hash as string;
    return ev;
  });
}

/** The files of a `ledger` branch the export would have left: one events file per UTC day of the events' `at`, and HEAD.json. */
export function branchFiles(events: readonly LedgerEvent[], exportedAt: string): Map<string, string> {
  const days = new Map<string, string[]>();
  for (const ev of events) {
    const day = String(ev.at).slice(0, 10);
    if (!days.has(day)) days.set(day, []);
    days.get(day)!.push(`${jcs(ev)}\n`);
  }
  const files = new Map([...days].map(([day, lines]) => [`events/${day}.jsonl`, lines.join('')]));
  const last = events[events.length - 1];
  files.set('HEAD.json', `${jcs({ seq: last.seq, hash: last.hash, reconciled_through: 0, exported_at: exportedAt })}\n`);
  return files;
}

const timed = async <T>(f: () => Promise<T> | T): Promise<[T, number]> => {
  const t = performance.now();
  const r = await f();
  return [r, Math.round(performance.now() - t)];
};

const peakMiB = () => Math.round(process.resourceUsage().maxRSS / 1024);

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, count: { type: 'string' }, seed: { type: 'string' }, spec: { type: 'string' } } });
  if (!values.dir) {
    console.error('usage: npm run -s ledger:bench -- --dir <new directory> [--count <n>] [--seed <n>] [--spec <ledger spec JSON>]');
    process.exit(2);
  }
  const dir = path.resolve(values.dir);
  if (existsSync(dir) && readdirSync(dir).length > 0) throw new Error(`${dir} is not empty`);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const count = Number(values.count ?? 500_000);
  const seed = Number(values.seed ?? 20261206);
  if (!Number.isSafeInteger(count) || count < 400) throw new Error('--count is an integer of at least 400 (the generator covers every kind from there)');
  const specFile = path.resolve(values.spec ?? path.join(ATLAS, 'tests', 'fixtures', 'ledger', 'spec.json'));
  const spec = JSON.parse(readFileSync(specFile, 'utf8')) as LedgerSpec;
  const report: Record<string, unknown> = {
    count, seed, spec: path.relative(ATLAS, specFile), node: process.version, cpu: os.cpus()[0]?.model, cpus: os.cpus().length,
    memoryGiB: Math.round(os.totalmem() / 2 ** 30), platform: `${os.platform()} ${os.release()}`,
  };
  const step = (name: string, ms: number) => {
    report[name] = ms;
    console.error(`ledger bench: ${name} ${ms} ms (peak ${peakMiB()} MiB)`);
  };

  // 1. The events.
  const { privateKey } = generateKeyPairSync('ed25519');
  const [generated, generateMs] = await timed(() => randomChain(spec, seed, count));
  step('generateMs', generateMs);
  const [events, signMs] = await timed(() => resign(generated, privateKey));
  step('signMs', signMs);
  const firstGenerated = generated[0];
  generated.length = 0;
  report.eventsBytes = events.reduce((n, e) => n + Buffer.byteLength(jcs(e)) + 1, 0);

  // 2. The branch.
  execFileSync('git', ['init', '-q', '--bare', path.join(dir, 'origin.git')]);
  execFileSync('git', ['clone', '-q', '--bare', path.join(dir, 'origin.git'), path.join(dir, 'export')], { stdio: 'ignore' });
  const repo = new LedgerRepo(path.join(dir, 'export'), { identity: { name: 'bench', email: 'bench@koine.invalid' }, timeoutMs: 1_800_000 });
  const lastAt = String(events[events.length - 1].at);
  const [, branchMs] = await timed(async () => {
    const files = branchFiles(events, lastAt);
    report.eventsFiles = files.size - 1;
    const tip = await repo.commit(null, files, `ledger: export seq 1-${count}`, lastAt);
    if ((await repo.push(tip)) !== 'pushed') throw new Error('the bench could not push its branch');
  });
  step('writeBranchMs', branchMs);

  // 3. The export, and 4. the agent's replay.
  let digestAll: string;
  {
    const all = events;
    const keys = parseKeyDirectory(new Map([['keys.tsv', 'key\tfirst_seq\tlast_seq\tnote\nbench\t1\t-\t-\n'], ['bench.pem', publicPem(privateKey)]]));
    let clock = Date.parse(lastAt) + 60_000;
    const live = { seq: 0, p: emptyProjection(), ix: new FactsIndexer(spec) };
    const keep = (ev: LedgerEvent) => {
      applyEvent(spec, live.p, ev);
      live.ix.add(ev);
      live.seq = ev.seq;
    };
    const exporter = new Exporter({
      spec: () => spec, keys: () => keys, server: { after: async (seq: number) => ({ seq: all.length, events: all.slice(seq, seq + 500) }) }, mirror: () => all, repo,
      projection: (seq, s) => (s === spec && seq === live.seq ? live.p : undefined),
      view: () => ({ columns: (t: SnapshotType) => KNOWN[t], stages: new Map(spec.projects.map(p => [p, '0.3'])), planTasks: () => undefined, inActiveSlot: () => undefined }),
      now: () => `${new Date((clock += 1000)).toISOString().slice(0, 19)}Z`, reconciledThrough: () => 0, remoteEveryMs: 0,
    });
    const [loaded, loadMs] = await timed(() => exporter.tick());
    if (loaded.state !== 'idle' || loaded.head.seq !== count) throw new Error(`a new exporter's first tick ended ${JSON.stringify(loaded)}`);
    step('exportLoadMs', loadMs);
    const [p, replayMs] = await timed(() => replay(spec, all));
    step('agentReplayMs', replayMs); // what the agent did with its mirror on each request before DD-217 (batch 2's low finding)
    const [, startMs] = await timed(() => all.forEach(keep));
    step('agentKeptStartMs', startMs); // once, when the agent starts (DD-217)
    const [, copyMs] = await timed(() => [cloneProjection(live.p), live.ix.clone()]);
    step('agentWorkingCopyMs', copyMs); // a request while events are queued: the kept state copied
    const [, indexMs] = await timed(() => live.ix.index());
    step('agentIndexMs', indexMs); // the index a plan view reads, once per judgement
    // One more event: the first one again under a new id, its expect the subject's last seq in its group.
    const { seq: _q, prev: _p, hash: _h, sig: _s, corrects: _c, ...firstBody } = firstGenerated;
    const group = groupOfEvent(spec, firstGenerated) === 'shadow' ? p.groups.shadow : p.groups.main;
    const body = {
      ...firstBody, id: `bench-extra-${seed}`, at: `${new Date(clock).toISOString().slice(0, 19)}Z`,
      expect: Object.hasOwn(group.subjects, firstGenerated.subject) ? group.subjects[firstGenerated.subject] : 0,
    };
    const extra = { ...body, sig: signEvent(privateKey, body), seq: count + 1, prev: all[count - 1].hash } as unknown as LedgerEvent;
    extra.hash = eventHash(extra);
    all.push(extra);
    const [, keepMs] = await timed(() => keep(extra));
    step('agentKeptOneMoreMs', keepMs); // the kept projection and index after one more stored event
    const [one, oneMs] = await timed(() => exporter.tick());
    if (one.state !== 'exported' || one.head.seq !== count + 1) throw new Error(`the export of one more event ended ${JSON.stringify(one)}`);
    step('exportOneMoreMs', oneMs);
    digestAll = projectionDigest(spec, all);
    report.keptSame = digestOf(live.p) === digestAll;
  }
  events.length = 0;

  // 5. The rebuild into a new ledger.
  const server = await startLedgerServer({ dir: path.join(dir, 'server'), spec: specFile, quiet: true });
  try {
    const client = httpServer(server.upload, server.ledgerToken, { timeoutMs: 600_000 });
    const tip = (await repo.run(['rev-parse', 'refs/remotes/origin/ledger'])).out.trim();
    const [branch, readMs] = await timed(() => loadBranch(repo, tip));
    step('rebuildReadBranchMs', readMs);
    const [r, postMs] = await timed(() => rebuild(spec, client, branch.events));
    step('rebuildPostAndCheckMs', postMs);
    report.rebuildMs = readMs + postMs;
    report.rebuilt = r.posted;
    report.digest = r.digestAfter;
    report.digestSame = r.digestBefore === r.digestAfter && r.digestAfter === digestAll;
  } finally {
    await stopProcess(server.child);
  }
  report.peakRssMiB = peakMiB();
  writeFileSync(path.join(dir, 'bench.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(e => {
    console.error(`ledger bench: ${(e as Error).stack ?? (e as Error).message}`);
    process.exit(1);
  });
}

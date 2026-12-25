// Rebuilding the ledger from the `ledger` branch (koine/0.3/A05/T00 D5, inventory rows 81–83 and 86;
// koine's docs/governance/metadata.md, 导出、对账与重建: the exported events as verified on the branch
// are what counts, and a server that differs from them is rebuilt from them):
//
//   npm run -s ledger:rebuild -- --repo <clone> --server <upload URL> --token-file <file> [--ref <ref>]
//     [--mirror <agent state dir>] [--koine <agent's koine clone> | --metadata <metadata.md> | --spec <JSON>] [--check]
//
// Installed, it runs as one file the way the agent does (`npm run -s ledger:rebuild:bundle`,
// ledger/agent/bundle.mjs): `<node> ledger-rebuild.mjs <the same options>`, with no node_modules and
// no transpiler (atlas/deploy/README.md, Rebuilding the ledger).
//
// It reads the branch (`--ref`, default the clone's refs/remotes/origin/ledger, else ledger) as the
// export loads it (export/branch.ts: only the export's files, JCS lines, the chain, HEAD.json), and,
// with --mirror, the agent's mirror (mirror.jsonl in its state directory): its events up to the
// branch's head must be the branch's, and those after it (stored on the server, not yet exported)
// must continue the chain (row 82). The ledger spec, for the projection, is that of the agent's koine
// clone's main (--koine), of a metadata.md, a ledger spec JSON, or this checkout's metadata.md.
// - --check: reads every event of the server and compares: `same` (exit 0); `ahead` (exit 3) when
//   the server holds that chain and more after it (the agent stopped before its mirror caught up, or,
//   without --mirror, the export's normal lag): no rebuild, the agent reads up first; else
//   `different` (exit 1) with the first seq that differs (row 86: then rebuild).
// - otherwise: the server must hold no event (a new schema, --ledger-schema, --ledger-init); the
//   events are posted in order, at most 100 a request, with "rebuild": true, so they keep their seq,
//   prev and hash and the server checks the chain (row 81); then every event is read back, page by
//   page, and must be the one posted (JCS text, event by event: this is the check), and the digest
//   of the projection replayed from what the server returned (the SHA-256 of its JCS text) is printed
//   beside the one of the events posted as a summary to compare later (row 83). The projection is
//   compared through its digest, never a snapshot file: T58's `next` depends on the agent's
//   handed-out numbers (batch 3, design decision 14).
// The agent is stopped while this runs (its mirror and queue must not move); started again, it
// reads the server into its mirror (now the same) and posts what waits in its queue (row 82;
// atlas/deploy/README.md, Rebuilding the ledger). Run it as the agent's user, which reads the
// agent's state and the ledger token.
//
// Prints one JSON line with the counts and the digests. Exit codes: 0 done or same, 1 refused or
// different, 2 usage, 3 ahead.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { parseCtx } from '../extractor/lib/context.ts';
import { parseTableSpec } from '../extractor/lib/spec.ts';
import { jcs } from '../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../shared/ledger/kinds.ts';
import { applyEvent, emptyProjection, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { httpServer, type LedgerServer } from './agent/server.ts';
import { readSecret } from './agent/secrets.ts';
import { loadBranch } from './export/branch.ts';
import { LedgerRepo } from './export/repo.ts';
import { eventHash } from './hash.ts';
import { ledgerSpec, replayExport, serverSpec } from './spec-json.ts';

/** The SHA-256 (hex) of the JCS text of a projection. */
export const digestOf = (projection: unknown): string => createHash('sha256').update(jcs(projection), 'utf8').digest('hex');

/** The SHA-256 (hex) of the JCS text of the projection of `events`, those of a project `spec` does not know yet too (replayExport; 0.4's DD-529). */
export const projectionDigest = (spec: LedgerSpec, events: readonly LedgerEvent[]): string => digestOf(replayExport(spec, events));

/** Every event the server holds, in seq order. */
export async function serverEvents(server: Pick<LedgerServer, 'after'>): Promise<LedgerEvent[]> {
  const out: LedgerEvent[] = [];
  for (;;) {
    const r = await server.after(out.length);
    if (r.events.length === 0) return out;
    out.push(...r.events);
  }
}

/** The first seq at which two chains differ (by JCS text, or one ending first); undefined when they are the same. */
export function firstDifference(a: readonly LedgerEvent[], b: readonly LedgerEvent[]): number | undefined {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i >= a.length || i >= b.length || jcs(a[i]) !== jcs(b[i])) return i + 1;
  }
  return undefined;
}

/** The events of the agent's mirror after the branch's head; throws when the mirror does not continue the branch. */
export function mirrorAfter(branch: readonly LedgerEvent[], mirror: readonly LedgerEvent[]): LedgerEvent[] {
  const n = Math.min(branch.length, mirror.length);
  const differ = firstDifference(branch.slice(0, n), mirror.slice(0, n));
  if (differ !== undefined) throw new Error(`the agent's mirror differs from the ledger branch at seq ${differ}`);
  const extra = mirror.slice(branch.length);
  let prev = branch.length ? (branch[branch.length - 1].hash as string) : ZERO_HASH;
  extra.forEach((ev, i) => {
    if (ev.seq !== branch.length + i + 1 || ev.prev !== prev || ev.hash !== eventHash(ev)) throw new Error(`the agent's mirror does not continue the branch's chain at seq ${String(ev.seq)}`);
    prev = ev.hash as string;
  });
  return extra;
}

/** The events of a mirror.jsonl (the agent's store keeps it; a torn last line is left out). */
export function readMirror(stateDir: string): LedgerEvent[] {
  const file = path.join(stateDir, 'mirror.jsonl');
  if (!existsSync(file)) return [];
  const text = readFileSync(file, 'utf8');
  return text.slice(0, text.lastIndexOf('\n') + 1).split('\n').filter(Boolean).map(l => JSON.parse(l) as LedgerEvent);
}

export interface RebuildResult { posted: number; seq: number; digestBefore: string; digestAfter: string }

/**
 * Post `events` (the branch's, then the mirror's after it) into an empty server and check what it then
 * holds: read back page by page (nothing kept but the projection), each event must be the one posted,
 * by its JCS text. The two digests (of the projection of the events posted and of those read back)
 * then agree as a matter of course; they are the summary printed and compared later, not a second
 * check. The projection the server itself keeps is compared in the tests (`GET /api/ledger/state`).
 */
export async function rebuild(spec: LedgerSpec, server: Pick<LedgerServer, 'after' | 'rebuild'>, events: readonly LedgerEvent[], batch = 100): Promise<RebuildResult> {
  if (!server.rebuild) throw new Error('the server client cannot rebuild');
  const first = await server.after(0);
  if (first.seq !== 0) throw new Error(`the server holds ${first.seq} events: rebuild into an empty ledger (a new schema, --ledger-schema, --ledger-init)`);
  const digestBefore = projectionDigest(spec, events);
  for (let i = 0; i < events.length; i += batch) {
    const part = events.slice(i, i + batch);
    const ans = await server.rebuild(part);
    // Each event stored anew (201): a 200 would be a duplicate id, which a chain on an empty ledger never has.
    const bad = ans.results.find(r => r.status !== 201);
    // One transaction a request: the results before the refused one are rolled back, those after it skipped (DD-382).
    const refused = ans.results.find(r => r.status !== 201 && !r.rolledBack && !r.skipped) ?? bad;
    if (ans.status !== 200 || bad || ans.results.length !== part.length) {
      throw new Error(`the server refused the rebuild at seq ${part[refused?.index ?? 0]?.seq ?? '?'}: ${refused?.error ?? ans.error ?? `status ${ans.status}`}`);
    }
  }
  const p = emptyProjection();
  const wide = serverSpec(spec); // as projectionDigest replays them
  let n = 0;
  for (;;) {
    const r = await server.after(n);
    if (r.events.length === 0) break;
    for (const ev of r.events) {
      if (n >= events.length || jcs(ev) !== jcs(events[n])) throw new Error(`after the rebuild the server's event at seq ${n + 1} is not the one posted`);
      applyEvent(wide, p, ev);
      n++;
    }
  }
  if (n !== events.length) throw new Error(`after the rebuild the server holds ${n} events, not the ${events.length} posted`);
  const digestAfter = digestOf(p);
  if (digestBefore !== digestAfter) throw new Error('the projection after the rebuild differs from the one before');
  return { posted: events.length, seq: n, digestBefore, digestAfter };
}

/** The ledger spec of a metadata.md's text. */
function specOfText(text: string, where: string, commit = '0'.repeat(40)): LedgerSpec {
  const { spec } = parseTableSpec(text, parseCtx(commit));
  if (!spec) throw new Error(`${where} gives no table spec`);
  return ledgerSpec(spec);
}

/** The ledger spec of a metadata.md. */
export const specOf = (metadataFile: string): LedgerSpec => specOfText(readFileSync(metadataFile, 'utf8'), metadataFile);

/** The ledger spec of `origin/main` in a koine clone (the agent's, as the agent reads it). */
export function specOfKoine(clone: string): LedgerSpec {
  const git = (...args: string[]) => execFileSync('git', ['-C', clone, ...args], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: 60_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  const commit = git('rev-parse', 'origin/main').trim();
  return specOfText(git('show', `${commit}:docs/governance/metadata.md`), `${clone} origin/main`, commit);
}

/** How the server's events compare with the branch's and the mirror's. */
export function compare(events: readonly LedgerEvent[], held: readonly LedgerEvent[]): { check: 'same' | 'ahead' | 'different'; firstDifference: number | null } {
  const differ = firstDifference(events, held);
  if (differ === undefined) return { check: 'same', firstDifference: null };
  if (differ === events.length + 1 && held.length > events.length) return { check: 'ahead', firstDifference: null };
  return { check: 'different', firstDifference: differ };
}

async function main(): Promise<number> {
  const { values } = parseArgs({ options: { repo: { type: 'string' }, ref: { type: 'string' }, server: { type: 'string' }, 'token-file': { type: 'string' }, mirror: { type: 'string' }, koine: { type: 'string' }, metadata: { type: 'string' }, spec: { type: 'string' }, check: { type: 'boolean' } } });
  const sources = [values.koine, values.metadata, values.spec].filter(v => v !== undefined).length;
  // This checkout's metadata.md, when there is one (not beside an installed bundle).
  const checkout = fileURLToPath(new URL('../../docs/governance/metadata.md', import.meta.url));
  if (!values.repo || !values.server || !values['token-file'] || sources > 1 || (sources === 0 && !existsSync(checkout))) {
    console.error('usage: npm run -s ledger:rebuild -- --repo <clone> --server <upload URL> --token-file <file> [--ref <ref>] [--mirror <agent state dir>] [--koine <koine clone> | --metadata <metadata.md> | --spec <ledger spec JSON>] [--check]');
    return 2;
  }
  const spec = values.spec ? (JSON.parse(readFileSync(values.spec, 'utf8')) as LedgerSpec)
    : values.koine ? specOfKoine(values.koine) : specOf(values.metadata ?? checkout);
  const repo = new LedgerRepo(values.repo, { identity: { name: 'rebuild', email: 'rebuild@koine.invalid' } });
  let ref = values.ref;
  if (!ref) ref = (await repo.run(['rev-parse', '--verify', '-q', 'refs/remotes/origin/ledger'], { ok: [1] })).out.trim() ? 'refs/remotes/origin/ledger' : 'ledger';
  const tip = (await repo.run(['rev-parse', '--verify', `${ref}^{commit}`])).out.trim();
  const branch = await loadBranch(repo, tip);
  const extra = values.mirror ? mirrorAfter(branch.events, readMirror(values.mirror)) : [];
  const events = [...branch.events, ...extra];
  const server = httpServer(values.server, readSecret(values['token-file']), { timeoutMs: 60_000 });
  if (values.check) {
    const held = await serverEvents(server);
    const c = compare(events, held);
    console.log(JSON.stringify({ ...c, branch: branch.head.seq, mirrorAfter: extra.length, server: held.length }));
    return c.check === 'same' ? 0 : c.check === 'ahead' ? 3 : 1;
  }
  const started = Date.now();
  const r = await rebuild(spec, server, events);
  console.log(JSON.stringify({ rebuilt: r.posted, branch: branch.head.seq, mirrorAfter: extra.length, seq: r.seq, digestBefore: r.digestBefore, digestAfter: r.digestAfter, ms: Date.now() - started }));
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().then(code => process.exit(code), e => {
    console.error(`ledger rebuild: ${JSON.stringify((e as Error).message)}`);
    process.exit(1);
  });
}

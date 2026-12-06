// Rebuilding the ledger from the `ledger` branch (koine/0.3/A05/T00 D5, inventory rows 81–83 and 86;
// koine's docs/governance/metadata.md, 导出、对账与重建: the exported events as verified on the branch
// are what counts, and a server that differs from them is rebuilt from them):
//
//   npm run -s ledger:rebuild -- --repo <clone> --server <upload URL> --token-file <file>
//                                [--ref <ref>] [--mirror <agent state dir>] [--metadata <metadata.md>] [--check]
//
// It reads the branch (`--ref`, default the clone's refs/remotes/origin/ledger, else ledger) as the
// export loads it (export/branch.ts: only the export's files, JCS lines, the chain, HEAD.json), and,
// with --mirror, the agent's mirror (mirror.jsonl in its state directory): its events up to the
// branch's head must be the branch's, and those after it (stored on the server, not yet exported)
// must continue the chain (row 82).
// - --check: reads every event of the server and says whether the server holds exactly that chain;
//   at the first difference it names the seq and exits 1 (row 86: then rebuild).
// - otherwise: the server must hold no event (start it on a new ledger file, --ledger-init); the
//   events are posted in order, at most 100 a request, with "rebuild": true, so they keep their seq,
//   prev and hash and the server checks the chain (row 81); then every event is read back, page by
//   page, and must be the one posted, and the digest of the projection replayed from what the server
//   holds (the SHA-256 of its JCS text) equals the one of the events posted (row 83). The projection
//   is compared through its digest, never a snapshot file: T58's `next` depends on the agent's
//   handed-out numbers (batch 3, design decision 14).
// The agent is stopped while this runs (its mirror and queue must not move); started again, it
// reads the server into its mirror (now the same) and posts what waits in its queue (row 82;
// atlas/deploy/README.md, Rebuilding the ledger). Run it as the agent's user, which reads the
// agent's state and the ledger token.
//
// Prints one JSON line with the counts and the digests. Exit codes: 0 done, 1 refused or different,
// 2 usage.

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { parseCtx } from '../extractor/lib/context.ts';
import { parseTableSpec } from '../extractor/lib/spec.ts';
import { jcs } from '../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../shared/ledger/kinds.ts';
import { applyEvent, emptyProjection, replay, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { httpServer, type LedgerServer } from './agent/server.ts';
import { readSecret } from './agent/secrets.ts';
import { loadBranch } from './export/branch.ts';
import { LedgerRepo } from './export/repo.ts';
import { eventHash } from './hash.ts';
import { ledgerSpec } from './spec-json.ts';

/** The SHA-256 (hex) of the JCS text of a projection. */
export const digestOf = (projection: unknown): string => createHash('sha256').update(jcs(projection), 'utf8').digest('hex');

/** The SHA-256 (hex) of the JCS text of the projection of `events`. */
export const projectionDigest = (spec: LedgerSpec, events: readonly LedgerEvent[]): string => digestOf(replay(spec, events));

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
 * holds: read back page by page (nothing kept but the projection), each event the one posted, and
 * the digest of the projection replayed from them the digest of the events posted.
 */
export async function rebuild(spec: LedgerSpec, server: Pick<LedgerServer, 'after' | 'rebuild'>, events: readonly LedgerEvent[], batch = 100): Promise<RebuildResult> {
  if (!server.rebuild) throw new Error('the server client cannot rebuild');
  const first = await server.after(0);
  if (first.seq !== 0) throw new Error(`the server holds ${first.seq} events: rebuild into an empty ledger (a new ledger file, --ledger-init)`);
  const digestBefore = projectionDigest(spec, events);
  for (let i = 0; i < events.length; i += batch) {
    const part = events.slice(i, i + batch);
    const ans = await server.rebuild(part);
    // Each event stored anew (201): a 200 would be a duplicate id, which a chain on an empty ledger never has.
    const bad = ans.results.find(r => r.status !== 201);
    if (ans.status !== 200 || bad || ans.results.length !== part.length) {
      throw new Error(`the server refused the rebuild at seq ${part[bad?.index ?? 0]?.seq ?? '?'}: ${bad?.error ?? ans.error ?? `status ${ans.status}`}`);
    }
  }
  const p = emptyProjection();
  let n = 0;
  for (;;) {
    const r = await server.after(n);
    if (r.events.length === 0) break;
    for (const ev of r.events) {
      if (n >= events.length || jcs(ev) !== jcs(events[n])) throw new Error(`after the rebuild the server's event at seq ${n + 1} is not the one posted`);
      applyEvent(spec, p, ev);
      n++;
    }
  }
  if (n !== events.length) throw new Error(`after the rebuild the server holds ${n} events, not the ${events.length} posted`);
  const digestAfter = digestOf(p);
  if (digestBefore !== digestAfter) throw new Error('the projection after the rebuild differs from the one before');
  return { posted: events.length, seq: n, digestBefore, digestAfter };
}

/** The ledger spec of a metadata.md. */
export function specOf(metadataFile: string): LedgerSpec {
  const { spec } = parseTableSpec(readFileSync(metadataFile, 'utf8'), parseCtx('0'.repeat(40)));
  if (!spec) throw new Error(`${metadataFile} gives no table spec`);
  return ledgerSpec(spec);
}

async function main(): Promise<number> {
  const { values } = parseArgs({ options: { repo: { type: 'string' }, ref: { type: 'string' }, server: { type: 'string' }, 'token-file': { type: 'string' }, mirror: { type: 'string' }, metadata: { type: 'string' }, spec: { type: 'string' }, check: { type: 'boolean' } } });
  if (!values.repo || !values.server || !values['token-file']) {
    console.error('usage: npm run -s ledger:rebuild -- --repo <clone> --server <upload URL> --token-file <file> [--ref <ref>] [--mirror <agent state dir>] [--metadata <metadata.md> | --spec <ledger spec JSON>] [--check]');
    return 2;
  }
  const spec = values.spec ? (JSON.parse(readFileSync(values.spec, 'utf8')) as LedgerSpec) : specOf(values.metadata ?? fileURLToPath(new URL('../../docs/governance/metadata.md', import.meta.url)));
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
    const differ = firstDifference(events, held);
    console.log(JSON.stringify({ check: differ === undefined ? 'same' : 'different', firstDifference: differ ?? null, branch: branch.head.seq, mirrorAfter: extra.length, server: held.length }));
    return differ === undefined ? 0 : 1;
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

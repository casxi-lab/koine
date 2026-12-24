// What the `ledger` branch holds, read back (koine's docs/governance/metadata.md, 导出、对账与重建): the
// export loads it before it writes (exporter.ts), and the rebuild reads its events into an empty
// ledger (ledger/rebuild.ts). Only the export's own files may be there (review M2 of batch 3): a
// `.github/` someone pushed would otherwise be carried on and started by each push; every line of
// events/*.jsonl must be the JCS text of one JSON object (verification R3-L2), the events in seq
// order a chain without a gap, and HEAD.json must name the last one. Anything else is a BranchError;
// a file listed that git does not read is not the branch's content: its error goes on to the caller as
// repo.ts throws it (koine/0.3/A05/T09 D2).

import { jcs } from '../../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { eventHash } from '../hash.ts';
import type { LedgerRepo } from './repo.ts';
import type { Head } from './verify.ts';

export const EVENTS_FILE = /^events\/([0-9]{4}-[0-9]{2}-[0-9]{2})\.jsonl$/;
/** The files the export writes under snapshot/ (snapshot.ts). */
export const SNAPSHOT_FILE = /^snapshot\/[a-z][a-z0-9-]*-[0-9]+\.[0-9]+\/(?:tasks|decisions|leases|notices|slots|findings)\.tsv$|^snapshot\/[a-z][a-z0-9-]*-[0-9]+\.[0-9]+\/status\.md$/;

/** Why a path may not be on the ledger branch (undefined when the export writes such a file). */
export function strayPath(file: string, mode: string): string | undefined {
  if (mode !== '100644') return `${JSON.stringify(file)} has mode ${mode}, not a plain file`;
  if (file === 'HEAD.json' || EVENTS_FILE.test(file) || SNAPSHOT_FILE.test(file)) return undefined;
  return `${JSON.stringify(file)} is not a file the export writes`;
}

export class BranchError extends Error {}

export interface Branch {
  events: LedgerEvent[];
  head: Head;
  /** The latest date of an events file ('' when there is none). */
  lastDate: string;
}

/**
 * The hash of each event of an events file by its own text (eventHash), in the file's order; throws BranchError unless
 * every line is the JCS text of one JSON object. It depends on `text` alone.
 */
export function eventHashes(file: string, text: string): string[] {
  if (!text.endsWith('\n')) throw new BranchError(`${file} does not end with LF`);
  return text.slice(0, -1).split('\n').map((line, i) => {
    // null, a number such as 1.5 or an array would otherwise fail later and only hold the export.
    let ev: unknown;
    let canonical: string;
    try {
      ev = JSON.parse(line);
      canonical = jcs(ev);
    } catch {
      throw new BranchError(`${file}: line ${i + 1} is not JSON within the JCS limits`);
    }
    if (ev === null || typeof ev !== 'object' || Array.isArray(ev)) throw new BranchError(`${file}: line ${i + 1} is not a JSON object`);
    if (canonical !== line) throw new BranchError(`${file}: line ${i + 1} is not its JCS text`);
    return eventHash(ev as Record<string, unknown>);
  });
}

/**
 * The branch at `tip` (empty without one); throws BranchError when it does not hold what the export writes, and `repo`'s
 * error when git does not read it. `hashes` gives `eventHashes`: a reader of one branch again and again keeps it for the
 * files that have not changed (extractor/lib/ledger-view.ts); the chain is followed over all the events every time.
 */
export async function loadBranch(repo: Pick<LedgerRepo, 'entries' | 'read'>, tip: string | null, hashes = eventHashes): Promise<Branch> {
  const read: { ev: LedgerEvent; hash: string }[] = [];
  const events: LedgerEvent[] = [];
  let head: Head = { seq: 0, hash: ZERO_HASH };
  let lastDate = '';
  if (!tip) return { events, head, lastDate };
  const entries = await repo.entries(tip);
  for (const [file, e] of entries) {
    const stray = strayPath(file, e.mode);
    if (stray) throw new BranchError(`the ledger branch holds ${stray}`);
  }
  const files = [...entries.keys()].filter(f => EVENTS_FILE.test(f)).sort();
  for (const file of files) {
    lastDate = EVENTS_FILE.exec(file)![1];
    const text = (await repo.read(tip, file)) ?? '';
    const own = hashes(file, text);
    text.slice(0, -1).split('\n').forEach((line, i) => read.push({ ev: JSON.parse(line) as LedgerEvent, hash: own[i] }));
  }
  // In seq order whatever the files' names (a branch written before review M1 of batch 3 may have a
  // name out of order); then the chain must hold from the first event without a gap.
  read.sort(({ ev: a }, { ev: b }) => (typeof a.seq === 'number' && typeof b.seq === 'number' ? a.seq - b.seq : 0));
  for (const { ev, hash } of read) {
    if (ev.seq !== head.seq + 1 || ev.prev !== head.hash || ev.hash !== hash) throw new BranchError(`the chain of the exported events breaks at seq ${head.seq + 1}`);
    head = { seq: ev.seq, hash };
    events.push(ev);
  }
  const last = (await repo.read(tip, 'HEAD.json')) ?? 'null';
  let h: Record<string, unknown> | null;
  try {
    h = JSON.parse(last) as Record<string, unknown> | null;
  } catch {
    throw new BranchError('HEAD.json is not JSON');
  }
  if (!h || h.seq !== head.seq || h.hash !== head.hash) throw new BranchError(`HEAD.json does not name the last exported event (seq ${head.seq})`);
  return { events, head, lastDate };
}

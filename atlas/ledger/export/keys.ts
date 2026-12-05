// The public key directory `atlas/ledger/keys/` (ADR-0076 decision 6; inventory row 78): the keys
// the ledger agent signs with, read from koine's main, against which the export, CI and the review
// workflow verify the events' signatures. Its files:
// - `keys.tsv`, in the dialect of the data files (tsv.ts), columns `key`, `first_seq`, `last_seq`,
//   `note`: one row per key, in seq order; the first row starts at seq 1, each next row at the seq
//   after the previous row's `last_seq`, and only the last row (the key in use) may leave
//   `last_seq` empty (`-`). An event is verified with the key whose range holds its seq, so after a
//   change of key the old events are still verified with the old key.
// - `<key>.pem` for each row: the Ed25519 public key as SPKI PEM (`-----BEGIN PUBLIC KEY-----`).
// Nothing else is in the directory. With only the header the directory holds no key and nothing can
// be verified; the keys themselves come with the PR the owner approves after the agent is
// installed (koine/0.3/C01/T00, batch 1). A change of key closes the old row at the last seq it
// signed (the agent's queue is flushed first) and adds a row for the new key, in one PR.

import { createPublicKey, type KeyObject } from 'node:crypto';

export const KEYS_DIR = 'atlas/ledger/keys';
export const KEYS_INDEX = 'keys.tsv';
export const KEYS_HEADER = ['key', 'first_seq', 'last_seq', 'note'] as const;

export interface KeyRange { key: string; first: number; last: number | null; public: KeyObject }

export class KeyDirectory {
  readonly ranges: readonly KeyRange[];

  constructor(ranges: readonly KeyRange[]) {
    this.ranges = ranges;
  }

  /** The key that signs `seq`, if any. */
  keyFor(seq: number): KeyRange | undefined {
    return this.ranges.find(r => r.first <= seq && (r.last === null || seq <= r.last));
  }
}

const KEY_NAME = /^[a-z0-9][a-z0-9-]{0,62}$/;
const SEQ = /^[1-9][0-9]*$/;

/** The key directory from its files (name → text, names without the directory); throws when the directory does not follow the format. */
export function parseKeyDirectory(files: ReadonlyMap<string, string>): KeyDirectory {
  const index = files.get(KEYS_INDEX);
  if (index === undefined) throw new Error(`${KEYS_DIR} has no ${KEYS_INDEX}`);
  if (!index.endsWith('\n') || index.includes('\r')) throw new Error(`${KEYS_INDEX}: lines end with LF, the last one too`);
  const lines = index.slice(0, -1).split('\n');
  if (lines[0] !== KEYS_HEADER.join('\t')) throw new Error(`${KEYS_INDEX}: the header is not ${KEYS_HEADER.join(', ')}`);
  const ranges: KeyRange[] = [];
  const named = new Set([KEYS_INDEX]);
  lines.slice(1).forEach((line, i) => {
    const at = `${KEYS_INDEX} line ${i + 2}`;
    const cells = line.split('\t');
    if (cells.length !== KEYS_HEADER.length) throw new Error(`${at}: ${cells.length} cells, not ${KEYS_HEADER.length}`);
    const [key, first, last] = cells;
    if (!KEY_NAME.test(key)) throw new Error(`${at}: the key name ${JSON.stringify(key)} is not lowercase letters, digits and -`);
    if (ranges.some(x => x.key === key)) throw new Error(`${at}: the key ${key} has a row already`);
    if (!SEQ.test(first)) throw new Error(`${at}: first_seq is not a seq`);
    if (last !== '-' && !SEQ.test(last)) throw new Error(`${at}: last_seq is neither a seq nor -`);
    const r = { key, first: Number(first), last: last === '-' ? null : Number(last) };
    if (r.last !== null && r.last < r.first) throw new Error(`${at}: last_seq is before first_seq`);
    const prev = ranges[ranges.length - 1];
    const expected = prev ? (prev.last === null ? undefined : prev.last + 1) : 1;
    if (expected === undefined) throw new Error(`${at}: only the last key may leave last_seq empty`);
    if (r.first !== expected) throw new Error(`${at}: first_seq is ${r.first}, not ${expected}`);
    const pem = files.get(`${key}.pem`);
    if (pem === undefined) throw new Error(`${at}: there is no ${key}.pem`);
    let pub: KeyObject;
    try {
      pub = createPublicKey(pem);
    } catch (e) {
      throw new Error(`${key}.pem is not a public key: ${(e as Error).message}`);
    }
    if (pub.type !== 'public' || pub.asymmetricKeyType !== 'ed25519' || !pem.startsWith('-----BEGIN PUBLIC KEY-----')) throw new Error(`${key}.pem is not an Ed25519 public key in SPKI PEM`);
    named.add(`${key}.pem`);
    ranges.push({ ...r, public: pub });
  });
  for (const name of files.keys()) if (!named.has(name)) throw new Error(`${KEYS_DIR}/${name} is neither ${KEYS_INDEX} nor the key of one of its rows`);
  return new KeyDirectory(ranges);
}

/** The PEM text of a public key (for writing a directory: the test service and the tests). */
export const publicPem = (key: KeyObject): string => (key.type === 'private' ? createPublicKey(key) : key).export({ type: 'spki', format: 'pem' }) as string;

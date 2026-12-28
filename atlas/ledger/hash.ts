// The chain of the ledger (事件的键: seq, prev, hash): `hash` is the SHA-256, in lowercase
// hexadecimal, of the JCS text of the event without `hash` (seq and prev included); the first
// event's prev is 64 zeros. The server computes it (atlas/deploy/atlas_server/ledger.py); the
// agent recomputes it before export (koine/0.3/A05/T00 batch 3).

import { createHash } from 'node:crypto';
import { jcs } from '../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../shared/ledger/kinds.ts';

export { ZERO_HASH };

/** The SHA-256, in lowercase hexadecimal, of a text's UTF-8 bytes. */
export const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

export function eventHash(ev: Record<string, unknown>): string {
  const { hash: _drop, ...rest } = ev;
  return sha256(jcs(rest));
}

/** Why a chain of stored events does not hold (undefined when it does). */
export function chainError(events: readonly Record<string, unknown>[]): string | undefined {
  let prev = ZERO_HASH;
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (ev.seq !== i + 1) return `event ${i + 1} has seq ${String(ev.seq)}`;
    if (ev.prev !== prev) return `event ${i + 1}: prev is not the hash of the event before`;
    if (ev.hash !== eventHash(ev)) return `event ${i + 1}: hash does not match`;
    prev = ev.hash as string;
  }
  return undefined;
}

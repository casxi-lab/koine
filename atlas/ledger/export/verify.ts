// What the export checks before an event leaves (ADR-0076 decision 6; inventory row 75): each event
// continues the chain from the exported head (its seq is the next, its `prev` the head's hash, its
// `hash` recomputed) and carries a signature that the key directory's key for its seq verifies.
// The events up to the first one that fails are exported; that one and the ones after it are not.

import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { eventHash } from '../hash.ts';
import { verifyEvent } from '../agent/sign.ts';
import type { KeyDirectory } from './keys.ts';

export interface Head { seq: number; hash: string }

/** Why an event fails: `chain` and `signature` stop the export; `no-key` holds it until main has the key. */
export interface Failure { seq: number; code: 'chain' | 'signature' | 'no-key'; reason: string }

export interface Checked { valid: LedgerEvent[]; failure?: Failure }

export function verifyRun(events: readonly LedgerEvent[], from: Head, keys: KeyDirectory): Checked {
  const valid: LedgerEvent[] = [];
  let head = from;
  for (const ev of events) {
    const seq = head.seq + 1;
    if (ev.seq !== seq) return { valid, failure: { seq, code: 'chain', reason: `event ${seq} is missing: the next event read has seq ${JSON.stringify(ev.seq)}` } };
    if (ev.prev !== head.hash) return { valid, failure: { seq, code: 'chain', reason: `event ${seq}: prev is not the hash of event ${head.seq}` } };
    if (ev.hash !== eventHash(ev)) return { valid, failure: { seq, code: 'chain', reason: `event ${seq}: hash does not match its content` } };
    const key = keys.keyFor(seq);
    if (!key) return { valid, failure: { seq, code: 'no-key', reason: `no key of ${'atlas/ledger/keys'} on main covers seq ${seq}` } };
    let ok = false;
    try {
      ok = verifyEvent(key.public, ev);
    } catch {
      ok = false;
    }
    if (!ok) return { valid, failure: { seq, code: 'signature', reason: `event ${seq}: the signature does not verify with key ${key.key}` } };
    valid.push(ev);
    head = { seq, hash: ev.hash as string };
  }
  return { valid };
}

// The registered passkeys (koine/0.4/A02/T00; design row 19): `keys.json` in the state directory, written only by
// the local commands (commands.ts) and read again at every command, so that a key revoked while the verifier runs
// counts at once. A revoked key stays in the file: its name (`k1`) is in the ledger and is not used again. So does the name of one
// whose registration was lost, which `recover` found in the ledger (koine/0.4/A02/T01): it holds a place, and nothing is signed by it.

import path from 'node:path';
import { readSecret } from '../ledger/agent/secrets.ts';
import { writeWhole } from '../ledger/agent/store.ts';
import { fingerprint } from '../shared/command/digest.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { bytesOf } from './assertion.ts';

export interface Key {
  name: string;
  /** The credential id, base64url. */
  id: string;
  /** The public key, ES256 as COSE writes it (`isEs256`), base64url. */
  publicKey: string;
  backupEligible: boolean;
  /** What the owner calls it, for him alone: never reported. */
  label: string;
  added: string;
  revoked?: string;
}

/** What is left of a key whose registration was lost: that there was one of this name, and that it counts no more. */
export interface LostKey {
  name: string;
  revoked: string;
  id?: undefined;
  publicKey?: undefined;
  label?: undefined;
  added?: undefined;
}
export type AnyKey = Key | LostKey;
/** Whether there is a key to check a signature with. */
export const isKey = (k: AnyKey): k is Key => k.publicKey !== undefined;

export const KEYS = 'keys.json';

// An ES256 key in CTAP2's canonical CBOR has one form: this head, x, this middle, y.
const COSE_HEAD = Buffer.from('a5010203262001215820', 'hex');
const COSE_MIDDLE = Buffer.from('225820', 'hex');
const SPKI_HEAD = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d03010703420004', 'hex');

/** Whether `cose` is an ES256 key on P-256, the one kind registered: its algorithm and curve are then this module's, not the message's. */
export const isEs256 = (cose: Buffer): boolean => cose.length === 77 && cose.subarray(0, 10).equals(COSE_HEAD) && cose.subarray(42, 45).equals(COSE_MIDDLE);

/** The fingerprint the page shows of the same key (shared/command/digest.ts). */
export const fingerprintOf = (cose: Buffer): Promise<string> => fingerprint(new Uint8Array(Buffer.concat([SPKI_HEAD, cose.subarray(10, 42), cose.subarray(45)])));

/** The registered keys, revoked and lost ones included; undefined when nothing was ever registered. Throws when the file is not one of ours. */
export function readKeys(dir: string): AnyKey[] | undefined {
  let text: string;
  try {
    text = readSecret(path.join(dir, KEYS));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw e;
  }
  const keys = (JSON.parse(text) as { keys?: unknown }).keys;
  if (!areKeys(keys) || keys.length === 0) throw new Error(`${KEYS} does not hold registered keys`);
  return keys;
}

/** Whether these are keys as the file has them, each by its place. */
export function areKeys(keys: unknown): keys is AnyKey[] {
  const isLost = (k: Record<string, unknown>) => Object.keys(k).sort().join() === 'name,revoked' && typeof k.revoked === 'string';
  const ok = (k: unknown, i: number) => isObj(k) && k.name === `k${i + 1}` && (isLost(k) || (!!bytesOf(k.id) && !!bytesOf(k.publicKey) && isEs256(bytesOf(k.publicKey)!)
    && typeof k.backupEligible === 'boolean' && (k.revoked === undefined || typeof k.revoked === 'string')));
  return Array.isArray(keys) && keys.every(ok);
}

export const saveKeys = (dir: string, keys: AnyKey[]): void => writeWhole(path.join(dir, KEYS), `${JSON.stringify({ keys }, null, 1)}\n`);

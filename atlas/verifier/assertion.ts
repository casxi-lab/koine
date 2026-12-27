// The checks of a passkey's answers (koine/0.4/A02/T00 D2; ADR-0072 decision 9). Every item is judged twice: here,
// with our own reason codes, and then whole by `@simplewebauthn/server`, which also checks the signature. Both
// must hold, and whatever either throws is a refusal. What the package leaves open is judged here alone:
// - it does not compare the assertion's id with the registered key's: the key is looked up here by that id, and
//   nothing of a key is ever read from the message;
// - it lets `crossOrigin: true` pass when there is no `topOrigin` (Safari sends none): a page that embeds the
//   site could ask for a signature, so `crossOrigin` is absent or false, and there is no `topOrigin`;
// - it reads base64url leniently, so that one value has several texts: only the canonical text is taken.
// Its `advancedFIDOConfig` is never given: it turns the checks of both flags off.

import { createHash } from 'node:crypto';
import { verifyAuthenticationResponse } from '@simplewebauthn/server';
import { LIMITS } from '../shared/command/command.ts';
import { base64url } from '../shared/command/digest.ts';
import type { Reason } from '../shared/command/reasons.ts';
import type { Config } from './config.ts';
import type { Key } from './keys.ts';

/** A refusal: `reason` is reported and logged, `detail` (for a person) logged only. */
export class Refused<R extends string = Reason> extends Error {
  readonly reason: R;
  constructor(reason: R, detail = '') {
    super(detail);
    this.reason = reason;
  }
}

/** What the page sends of the browser's assertion, each in base64url: these four and nothing else. */
export interface Assertion {
  id: string;
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
}

export const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The bytes of a base64url text written its one way: no padding, no other alphabet, no spare bits. */
export function bytesOf(v: unknown): Buffer | undefined {
  if (typeof v !== 'string' || v === '') return undefined;
  const b = Buffer.from(v, 'base64url');
  return b.toString('base64url') === v ? b : undefined;
}

export function readAssertion(v: unknown): Assertion {
  if (v === undefined || v === null) throw new Refused('no-assertion');
  if (!isObj(v)) throw new Refused('assertion-form', 'not an object');
  if (Buffer.byteLength(JSON.stringify(v)) > LIMITS.assertion) throw new Refused('too-large', `the assertion is longer than ${LIMITS.assertion} bytes`);
  const names = ['id', 'clientDataJSON', 'authenticatorData', 'signature'];
  if (Object.keys(v).sort().join() !== [...names].sort().join()) throw new Refused('assertion-form', `its keys are not ${names.join(', ')}`);
  for (const k of names) if (!bytesOf(v[k])) throw new Refused('assertion-form', `${k} is not canonical base64url`);
  return v as unknown as Assertion;
}

/** The checks of clientDataJSON but the challenge's, which it returns: unknown keys are the browser's right to add. */
export function checkClientData(json: string, type: string, origins: readonly string[]): unknown {
  let c: unknown;
  try {
    c = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytesOf(json)));
  } catch {
    throw new Refused('assertion-form', 'clientDataJSON is not JSON in UTF-8');
  }
  if (!isObj(c)) throw new Refused('assertion-form', 'clientDataJSON is not an object');
  if (c.type !== type) throw new Refused('type');
  if (typeof c.origin !== 'string' || !origins.includes(c.origin)) throw new Refused('origin');
  if ((c.crossOrigin !== undefined && c.crossOrigin !== false) || c.topOrigin !== undefined) throw new Refused('cross-origin');
  return c.challenge;
}

const PRESENT = 0x01, VERIFIED = 0x04, BACKUP_ELIGIBLE = 0x08, ATTESTED = 0x40;

/** The checks of authenticator data; returns whether the passkey may be backed up. `attested`: it carries a new key, as only a creation's does. */
export function checkAuthenticatorData(data: Buffer, rpId: string, attested: boolean): boolean {
  if (data.length < 37) throw new Refused('assertion-form', 'authenticator data is shorter than 37 bytes');
  if (!data.subarray(0, 32).equals(createHash('sha256').update(rpId).digest())) throw new Refused('rp-id');
  const flags = data[32];
  if (!(flags & PRESENT)) throw new Refused('user-present');
  if (!(flags & VERIFIED)) throw new Refused('user-verified');
  if (!!(flags & ATTESTED) !== attested) throw new Refused('assertion-form', 'authenticator data of the other ceremony');
  return !!(flags & BACKUP_ELIGIBLE);
}

/** Whether `key` signed `challenge` on one of `origins`; throws Refused when anything does not hold. */
export async function checkSigned(a: Assertion, key: Pick<Key, 'id' | 'publicKey' | 'backupEligible'>, challenge: Uint8Array, config: Pick<Config, 'rpId'>, origins: string[]): Promise<void> {
  const signed = checkClientData(a.clientDataJSON, 'webauthn.get', origins);
  // A passkey never changes whether it may be backed up (WebAuthn Level 3, 7.2): another answer is another authenticator's.
  if (checkAuthenticatorData(bytesOf(a.authenticatorData)!, config.rpId, false) !== key.backupEligible) throw new Refused('assertion-form', 'the backup eligibility is not the registered key\'s');
  const expected = base64url(challenge);
  if (signed !== expected) throw new Refused('challenge');
  let verified: boolean;
  try {
    ({ verified } = await verifyAuthenticationResponse({
      response: { id: a.id, rawId: a.id, type: 'public-key', clientExtensionResults: {}, response: { clientDataJSON: a.clientDataJSON, authenticatorData: a.authenticatorData, signature: a.signature } },
      expectedType: 'webauthn.get',
      expectedChallenge: expected,
      expectedOrigin: origins,
      expectedRPID: config.rpId,
      requireUserVerification: true,
      // Its counter is not kept (0 turns that check off): a synced passkey always says 0, and the nonce is what refuses a replay.
      credential: { id: key.id, publicKey: new Uint8Array(bytesOf(key.publicKey)!), counter: 0 },
    }));
  } catch (e) {
    throw new Refused('signature', (e as Error).message.slice(0, 200));
  }
  if (verified !== true) throw new Refused('signature');
}

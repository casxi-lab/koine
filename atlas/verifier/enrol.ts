// Registering a passkey (koine/0.4/A02/T00 D2; design row 19; ADR-0072 decision 9), the part that judges:
// commands.ts asks and shows. The local command gives a random text good for ten minutes; the page, on the internal origin,
// makes a passkey for one challenge computed from it, signs a second one with it (OD-D701), and gives back one
// JSON text of the two answers. What is judged here cannot tell the owner's passkey from a key some program on
// this Mac made: a creation without a certificate proves nothing of who made it. That is what the fingerprint is
// for, which the page shows and the owner types here, before the command says what it read.
//
// `fmt` is read before the package is called: with a certificate in it, the package would fetch what the message
// names. Only ES256 is taken, by the key's own bytes (keys.ts isEs256).

import { verifyRegistrationResponse } from '@simplewebauthn/server';
import { decodeAttestationObject } from '@simplewebauthn/server/helpers';
import { base64url, enrolChallenge } from '../shared/command/digest.ts';
import type { Reason } from '../shared/command/reasons.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { bytesOf, checkAuthenticatorData, checkClientData, checkSigned, readAssertion, Refused } from './assertion.ts';
import type { Config } from './config.ts';
import { type AnyKey, fingerprintOf, isEs256, type Key } from './keys.ts';

export const ENROL_FORMAT = 'atlas-enrol/1';
/** How long the random text is good. */
export const ENROL_MS = 10 * 60_000;

export type EnrolReason = Reason | 'attestation' | 'algorithm' | 'already-registered';

export interface Enrolment {
  /** What the page gave. */
  text: string;
  /** The random text the command gave, and when. */
  random: string;
  issued: number;
  now: number;
  /** The keys registered, revoked ones included. */
  keys: readonly AnyKey[];
  config: Pick<Config, 'rpId' | 'enrolOrigin'>;
}

/** The key a page's answer registers, and its fingerprint. Throws Refused. */
export async function checkEnrolment(e: Enrolment): Promise<{ key: Pick<Key, 'id' | 'publicKey' | 'backupEligible'>; fingerprint: string }> {
  const no = (reason: EnrolReason, detail?: string) => new Refused<EnrolReason>(reason, detail);
  if (e.now < e.issued || e.now - e.issued > ENROL_MS) throw no('expired');
  let v: unknown;
  try {
    v = JSON.parse(e.text);
  } catch {
    throw no('malformed', 'not JSON');
  }
  if (!isObj(v) || Object.keys(v).sort().join() !== 'attestationObject,clientDataJSON,format,id,tried' || v.format !== ENROL_FORMAT) throw no('malformed', `not ${ENROL_FORMAT}`);
  const id = bytesOf(v.id), attestation = bytesOf(v.attestationObject);
  if (!id || !attestation || !bytesOf(v.clientDataJSON)) throw no('malformed', 'a field is not canonical base64url');

  const origins = [e.config.enrolOrigin];
  const signed = checkClientData(String(v.clientDataJSON), 'webauthn.create', origins);
  let decoded: ReturnType<typeof decodeAttestationObject>;
  try {
    decoded = decodeAttestationObject(new Uint8Array(attestation));
  } catch (x) {
    throw no('malformed', (x as Error).message.slice(0, 200));
  }
  if (decoded.get('fmt') !== 'none') throw no('attestation');
  const data = Buffer.from(decoded.get('authData') ?? []);
  const backupEligible = checkAuthenticatorData(data, e.config.rpId, true);
  // After the 37 bytes: the authenticator's 16, the id with its length in 2, then the key and nothing more.
  const end = 55 + (data.length < 55 ? 0 : data.readUInt16BE(53));
  const cose = data.subarray(end);
  if (!data.subarray(55, end).equals(id)) throw no('malformed', 'the id is not the one of the authenticator data');
  if (!isEs256(cose)) throw no('algorithm');
  const expected = base64url(await enrolChallenge('create', e.random));
  if (signed !== expected) throw no('challenge');
  const key = { id: String(v.id), publicKey: cose.toString('base64url'), backupEligible };
  try {
    const r = await verifyRegistrationResponse({
      response: { id: key.id, rawId: key.id, type: 'public-key', clientExtensionResults: {}, response: { clientDataJSON: String(v.clientDataJSON), attestationObject: String(v.attestationObject) } },
      expectedType: 'webauthn.create',
      expectedChallenge: expected,
      expectedOrigin: origins,
      expectedRPID: e.config.rpId,
      requireUserPresence: true,
      requireUserVerification: true,
      supportedAlgorithmIDs: [-7],
    });
    if (r.verified !== true || r.registrationInfo.credential.id !== key.id || !cose.equals(r.registrationInfo.credential.publicKey)) throw new Error('it reads another key');
  } catch (x) {
    throw no('malformed', (x as Error).message.slice(0, 200));
  }

  const tried = readAssertion(v.tried);
  if (tried.id !== key.id) throw no('key-unknown', 'the trial was signed with another passkey');
  await checkSigned(tried, key, await enrolChallenge('try', e.random), e.config, origins);
  if (e.keys.some(k => k.id === key.id || k.publicKey === key.publicKey)) throw no('already-registered');
  return { key, fingerprint: await fingerprintOf(cose) };
}

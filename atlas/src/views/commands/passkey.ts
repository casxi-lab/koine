// Passkeys in the browser (koine/0.4/A02/T00 D1; ADR-0072 decision 9). What is signed is always a digest worked out on this
// page (shared/command/digest.ts), before the click: Safari allows a passkey only at once upon one.

import { browserSupportsWebAuthn, startAuthentication, startRegistration, WebAuthnAbortService } from '@simplewebauthn/browser';
import { base64url, fingerprint } from '@shared/command/digest';
import type { Signed } from '@/data/commands';

/** The site a passkey is bound to, which has both of the site's names; a test has its passkeys on localhost. */
const SITE = 'erthoaers.com';
const host = window.location.hostname;
const rpId = host.endsWith(`.${SITE}`) ? SITE : host;

/** A passkey is registered on the internal name alone (the verifier's `enrolOrigin`). */
export const enrolsHere = host === `atlas.lab.${SITE}` || host === 'localhost';

export const supported = browserSupportsWebAuthn();

/** What the browser is asked to allow, and after how long it is given up here: a browser may let its prompt go without a word. */
const TIMEOUT = 60_000, GIVE_UP = 90_000;

/** Take the browser's prompt away, if there is one: what it was for is no longer on the page. */
export const cancel = (): void => WebAuthnAbortService.cancelCeremony();

async function within<T>(ceremony: Promise<T>): Promise<T> {
  const timer = window.setTimeout(cancel, GIVE_UP);
  return ceremony.finally(() => window.clearTimeout(timer));
}

/** Have one of `keys` sign. */
export async function sign(challenge: Uint8Array, keys: readonly string[]): Promise<Signed['assertion']> {
  const { id, response } = await within(startAuthentication({ optionsJSON: {
    challenge: base64url(challenge), rpId, allowCredentials: keys.map(key => ({ id: key, type: 'public-key' })), userVerification: 'required', timeout: TIMEOUT,
  } }));
  return { id, clientDataJSON: response.clientDataJSON, authenticatorData: response.authenticatorData, signature: response.signature };
}

export interface Made { id: string; clientDataJSON: string; attestationObject: string; fingerprint: string }

/** Make a passkey; `keys`: those registered, of which a device makes no second. */
export async function create(challenge: Uint8Array, keys: readonly string[]): Promise<Made> {
  const { id, response } = await within(startRegistration({ optionsJSON: {
    challenge: base64url(challenge), rp: { id: rpId, name: 'atlas' },
    // Another one for each: a passkey of the same user would take the place of the one before.
    user: { id: base64url(crypto.getRandomValues(new Uint8Array(16))), name: 'atlas', displayName: 'atlas' },
    pubKeyCredParams: [{ alg: -7, type: 'public-key' }], excludeCredentials: keys.map(key => ({ id: key, type: 'public-key' })),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' }, attestation: 'none', timeout: TIMEOUT,
  } }));
  if (!response.publicKey) throw new Error('the browser gives no public key');
  const spki = Uint8Array.from(atob(response.publicKey.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  return { id, clientDataJSON: response.clientDataJSON, attestationObject: response.attestationObject, fingerprint: await fingerprint(spki) };
}

/** Why nothing was signed. A browser does not say whether it was cancelled, timed out or has no such passkey. */
export function whyNot(e: unknown): string {
  const { name, message } = e as Error;
  if (name === 'NotAllowedError' || name === 'AbortError') return '没有签成：取消了，超时了，或这台设备上没有登记过的通行密钥。可以再点一次。';
  if (name === 'InvalidStateError') return '这台设备上已经有登记过的通行密钥，不用再建。';
  if (name === 'SecurityError') return '这个地址不能用通行密钥。从你自己存的地址打开站点。';
  return `没有签成（${name}：${message}）。`;
}

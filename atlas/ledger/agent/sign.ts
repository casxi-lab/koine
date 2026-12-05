// Signatures of the ledger's events (事件的键 `sig`, ADR-0076 decision 6; inventory row 57): Ed25519
// with Node's built-in implementation, over the JCS text of the event without `seq`, `prev`, `hash`
// and `sig` itself. The signature is the 64 bytes in standard base64 (88 characters, the spec's
// `sig` shape). Anyone with the public key verifies it; the server stores it unread.

import { createPrivateKey, createPublicKey, sign as edSign, verify as edVerify, type KeyObject } from 'node:crypto';
import { jcs } from '../../shared/ledger/jcs.ts';

/** The bytes a signature covers: the JCS text of the event without the server's keys and `sig`. */
export function signedText(ev: Record<string, unknown>): string {
  const { seq: _s, prev: _p, hash: _h, sig: _g, ...rest } = ev;
  return jcs(rest);
}

/** A private key from PEM text (PKCS #8); throws unless it is an Ed25519 key. */
export function privateKey(pem: string): KeyObject {
  const k = createPrivateKey(pem);
  if (k.asymmetricKeyType !== 'ed25519') throw new Error(`the signing key is ${k.asymmetricKeyType}, not ed25519`);
  return k;
}

/** The signature of an event. */
export function signEvent(key: KeyObject, ev: Record<string, unknown>): string {
  return edSign(null, Buffer.from(signedText(ev), 'utf8'), key).toString('base64');
}

/** Whether `ev.sig` is the signature of `ev` by the key's holder. */
export function verifyEvent(key: KeyObject | string, ev: Record<string, unknown>): boolean {
  if (typeof ev.sig !== 'string') return false;
  const pub = typeof key === 'string' ? createPublicKey(key) : key.type === 'private' ? createPublicKey(key) : key;
  const sig = Buffer.from(ev.sig, 'base64');
  return sig.length === 64 && edVerify(null, Buffer.from(signedText(ev), 'utf8'), pub, sig);
}

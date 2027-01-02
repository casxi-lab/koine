// One push to a phone of the owner's (koine/0.4/A02/T03, design rows 50, 51, 59, 63 and 66 to 68), with what Node has and no package: this
// process is the one that takes his signatures. The message is encrypted for the phone (RFC 8291) and says who sends it (RFC 8292). Where it
// may go is a list of this file's: the address comes from a browser, by way of the site.

import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';
import { request, type RequestOptions } from 'node:https';

/** What a browser gives of itself: where its push service is, its public key, and a secret of the two. */
export interface Endpoint { endpoint: string; p256dh: string; auth: string }
/** The verifier's key pair, by which the push services know it (VAPID): the point and the number, both base64url. */
export interface PushKeys { publicKey: string; privateKey: string }
/** What a push service said: its status, and its `Retry-After`. */
export interface Said { status: number; after?: string }
/** Nothing of a message was written, so the service cannot have it; `cause` says why. */
export class Unsent extends Error {}

/** How long one may take, from its connection to the answer; and how long a service keeps it for a phone that is off. */
export const LIMIT_MS = 10_000;
const KEEP_S = 3600;
/** A header is used for an hour, as Apple wants it, and is good for twelve. */
const SIGNED_MS = 3600_000, GOOD_S = 12 * 3600;
/** One record of RFC 8188, and what it leaves for the text. */
const RECORD = 4096, LONGEST = 3993;

/** The address, if it is one of Apple's, Google's or Mozilla's push services, and nothing in it that another program might read otherwise. */
export function serviceOf(endpoint: string): URL {
  const u = URL.canParse(endpoint) ? new URL(endpoint) : undefined;
  const isKnown = u?.hostname === 'fcm.googleapis.com' || ['.push.apple.com', '.push.services.mozilla.com'].some(d => u?.hostname.endsWith(d));
  // As it is written again it is the same only without a port, as 443 is none.
  if (!u || !isKnown || u.protocol !== 'https:' || u.port || u.username || u.password || u.href !== endpoint) throw new Error('not the address of a push service');
  return u;
}

const b64 = (b: Uint8Array): string => Buffer.from(b).toString('base64url');
function bytes(text: string, size: number): Buffer {
  const b = Buffer.from(text, 'base64url');
  if (b.length !== size || b64(b) !== text) throw new Error(`not ${size} bytes`);
  return b;
}

/** The text for that browser alone. `once`: the key pair and the salt, which the standard's example gives and nobody else. */
export function seal(text: Uint8Array, to: Pick<Endpoint, 'p256dh' | 'auth'>, once?: { privateKey: string; salt: string }): Buffer {
  const theirs = bytes(to.p256dh, 65), secret = bytes(to.auth, 16), salt = once ? bytes(once.salt, 16) : randomBytes(16), pair = createECDH('prime256v1');
  if (text.length > LONGEST) throw new Error('the text is too long for a push');
  if (once) pair.setPrivateKey(bytes(once.privateKey, 32));
  else pair.generateKeys();
  const ours = pair.getPublicKey(), derive = (key: Uint8Array, mixed: Uint8Array, info: string | Uint8Array, size: number) => Buffer.from(hkdfSync('sha256', key, mixed, info, size));
  // `computeSecret` throws where theirs is no point of the curve.
  const key = derive(pair.computeSecret(theirs), secret, Buffer.concat([Buffer.from('WebPush: info\0'), theirs, ours]), 32);
  const cipher = createCipheriv('aes-128-gcm', derive(key, salt, 'Content-Encoding: aes128gcm\0', 16), derive(key, salt, 'Content-Encoding: nonce\0', 12));
  const head = Buffer.alloc(5);
  head.writeUInt32BE(RECORD);
  head[4] = ours.length;
  return Buffer.concat([salt, head, ours, cipher.update(text), cipher.update(Buffer.of(2)), cipher.final(), cipher.getAuthTag()]); // 2: the last record
}

export function newKeys(): PushKeys {
  const pair = createECDH('prime256v1');
  return { publicKey: b64(pair.generateKeys()), privateKey: b64(Buffer.concat([Buffer.alloc(32), pair.getPrivateKey()]).subarray(-32)) };
}

/** Says to each push service who sends, and where he can be found (`contact`, an address of the web): signed once an hour for each. */
export function signer(contact: string, { publicKey, privateKey }: PushKeys, now: () => number): (service: URL) => string {
  const point = bytes(publicKey, 65), key = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: privateKey, x: b64(point.subarray(1, 33)), y: b64(point.subarray(33)) }, format: 'jwk' });
  const signed = new Map<string, { at: number; header: string }>(), part = (v: object) => b64(Buffer.from(JSON.stringify(v)));
  return ({ origin }) => {
    const at = now(), last = signed.get(origin);
    if (last && at - last.at >= 0 && at - last.at < SIGNED_MS) return last.header;
    const said = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: origin, exp: Math.floor(at / 1000) + GOOD_S, sub: contact })}`;
    const header = `vapid t=${said}.${b64(sign('sha256', Buffer.from(said), { key, dsaEncoding: 'ieee-p1363' }))}, k=${publicKey}`;
    signed.set(origin, { at, header });
    return header;
  };
}

/**
 * Send it, until `limit`. What is answered besides the status is not read, and a redirect is an answer like any other. Node writes nothing of the message before the handshake is done and
 * the certificate looked at: what fails until then is `Unsent`, by whatever code. `reach`: for tests, where the service is instead.
 */
export function send(to: URL, body: Uint8Array, authorization: string, limit: AbortSignal, reach: RequestOptions = {}): Promise<Said> {
  return new Promise((resolve, reject) => {
    let isConnected = false;
    const fails = (e: Error) => reject(isConnected ? e : new Unsent('nothing was sent', { cause: e }));
    request(to, {
      ...reach, method: 'POST', agent: false, signal: limit,
      headers: { host: to.host, ttl: KEEP_S, urgency: 'high', authorization, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', 'content-length': body.length },
    }, answer => {
      resolve({ status: answer.statusCode!, after: answer.headers['retry-after'] });
      answer.destroy();
    }).on('socket', socket => socket.once('secureConnect', () => (isConnected = true)))
      .on('error', fails).on('close', () => fails(new Error('closed without an answer'))).end(body); // after a 101 nothing but the end comes
  });
}

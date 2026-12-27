// A passkey made of software, for the tests of what the verifier is given: it signs what a browser's would, and
// anything else a case needs (another origin, a flag off, a bit changed). The answers of a real browser are
// tests/fixtures/command/browser.json.

import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { enrolChallenge, identify } from '../../shared/command/digest.ts';
import type { Command } from '../../shared/command/command.ts';
import type { Assertion } from '../assertion.ts';
import type { Key } from '../keys.ts';

export const LAB = 'https://atlas.lab.erthoaers.com', PUBLIC = 'https://atlas.erthoaers.com', RP = 'erthoaers.com';

const sha = (b: string | Uint8Array) => createHash('sha256').update(b).digest();
const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64url');

export interface Odd {
  origin?: string;
  rpId?: string;
  /** Present 1, verified 4, may be backed up 8, is backed up 16, carries a key 64. */
  flags?: number;
  type?: string;
  /** More keys of clientDataJSON; `crossOrigin: undefined` leaves it out. */
  client?: Record<string, unknown>;
}

const clientData = (type: string, challenge: Uint8Array, o: Odd) => Buffer.from(JSON.stringify({ type: o.type ?? type, challenge: b64(challenge), origin: o.origin ?? LAB, crossOrigin: false, ...o.client }));

export class Passkey {
  readonly id = b64(randomBytes(20));
  readonly cose: Buffer;
  private readonly pair = generateKeyPairSync('ec', { namedCurve: 'P-256' });

  constructor() {
    const { x, y } = this.pair.publicKey.export({ format: 'jwk' });
    this.cose = Buffer.concat([Buffer.from('a5010203262001215820', 'hex'), Buffer.from(x!, 'base64url'), Buffer.from('225820', 'hex'), Buffer.from(y!, 'base64url')]);
  }

  /** The public key as a browser's `getPublicKey()` gives it. */
  get spki(): Uint8Array<ArrayBuffer> {
    return new Uint8Array(this.pair.publicKey.export({ type: 'spki', format: 'der' }));
  }

  key(name = 'k1'): Key {
    return { name, id: this.id, publicKey: b64(this.cose), backupEligible: true, label: 'test', added: '2027-01-01T00:00:00.000Z' };
  }

  signs(challenge: Uint8Array, o: Odd = {}): Assertion {
    const client = clientData('webauthn.get', challenge, o);
    const data = Buffer.concat([sha(o.rpId ?? RP), Buffer.from([o.flags ?? 0x1d]), Buffer.alloc(4)]);
    return { id: this.id, clientDataJSON: b64(client), authenticatorData: b64(data), signature: b64(sign('sha256', Buffer.concat([data, sha(client)]), this.pair.privateKey)) };
  }

  async signsCommand(command: Command, o: Odd = {}): Promise<Assertion> {
    return this.signs((await identify(command)).challenge, o);
  }

  /** What the page gives back at an enrolment. `fmt`, `attStmt` (CBOR) and `cose`: another attestation or key. */
  async enrols(random: string, o: Odd & { fmt?: string; attStmt?: Buffer; cose?: Buffer; tried?: Assertion } = {}): Promise<string> {
    const text = (s: string) => Buffer.concat([Buffer.from([0x60 + s.length]), Buffer.from(s)]);
    const id = Buffer.from(this.id, 'base64url');
    const data = Buffer.concat([sha(o.rpId ?? RP), Buffer.from([o.flags ?? 0x5d]), Buffer.alloc(4), Buffer.alloc(16), Buffer.from([0, id.length]), id, o.cose ?? this.cose]);
    const attestation = Buffer.concat([
      Buffer.from([0xa3]), text('fmt'), text(o.fmt ?? 'none'), text('attStmt'), o.attStmt ?? Buffer.from([0xa0]), text('authData'), Buffer.from([0x58, data.length]), data,
    ]);
    return JSON.stringify({
      format: 'atlas-enrol/1', id: this.id, clientDataJSON: b64(clientData('webauthn.create', await enrolChallenge('create', random), o)), attestationObject: b64(attestation),
      tried: o.tried ?? this.signs(await enrolChallenge('try', random)),
    });
  }
}

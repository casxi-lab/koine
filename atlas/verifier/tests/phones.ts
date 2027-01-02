// Phones of the owner's and the push service that they are at, for the tests of ../push.ts and ../pushes.ts: what is sent to one is opened with its key, as a browser does (RFC 8291).
// The service is an https server of this machine with a certificate for the three names, made for the test.

import { execFileSync } from 'node:child_process';
import { createDecipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { type IncomingMessage, type ServerResponse } from 'node:http';
import { createServer, type RequestOptions, type Server } from 'node:https';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import type { Endpoint } from '../push.ts';
import { tempDir } from './rig.ts';

const hkdf = (key: Uint8Array, salt: Uint8Array, info: string | Uint8Array, size: number) => Buffer.from(hkdfSync('sha256', key, salt, info, size));

export class Phone implements Endpoint {
  private readonly pair = createECDH('prime256v1');
  private readonly secret = randomBytes(16);
  readonly p256dh = this.pair.generateKeys().toString('base64url');
  readonly auth = this.secret.toString('base64url');
  constructor(readonly endpoint: string) {}

  /** The text of a body that was sealed for it. */
  open(body: Buffer): string {
    const salt = body.subarray(0, 16), theirs = body.subarray(21, 21 + body[20]), sealed = body.subarray(21 + body[20]);
    const key = hkdf(this.pair.computeSecret(theirs), this.secret, Buffer.concat([Buffer.from('WebPush: info\0'), this.pair.getPublicKey(), theirs]), 32);
    const d = createDecipheriv('aes-128-gcm', hkdf(key, salt, 'Content-Encoding: aes128gcm\0', 16), hkdf(key, salt, 'Content-Encoding: nonce\0', 12));
    d.setAuthTag(sealed.subarray(-16));
    const text = Buffer.concat([d.update(sealed.subarray(0, -16)), d.final()]);
    if (text.at(-1) !== 2) throw new Error('not the last record');
    return text.subarray(0, -1).toString('utf8');
  }
}

/** What a request to the service was: for which address, with which headers, and its body. */
export interface Pushed { url: string; headers: IncomingMessage['headers']; body: Buffer }

export class PushService {
  readonly got: Pushed[] = [];
  /** What it answers to one: a status, or whatever the test does with the answer. */
  answers: (p: Pushed, res: ServerResponse) => number | void = () => 201;
  private server?: Server;
  private ca?: string;
  /** How often somebody has connected. */
  connections = 0;

  async start(): Promise<this> {
    const dir = tempDir(), key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
    execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=push', '-addext',
      'subjectAltName=DNS:*.push.apple.com,DNS:fcm.googleapis.com,DNS:*.push.services.mozilla.com', '-keyout', key, '-out', cert], { stdio: 'ignore' });
    this.ca = readFileSync(cert, 'utf8');
    this.server = createServer({ key: readFileSync(key), cert: this.ca }, (req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c)).on('end', () => {
        const p = { url: `https://${req.headers.host}${req.url}`, headers: req.headers, body: Buffer.concat(chunks) };
        this.got.push(p);
        const status = this.answers(p, res);
        if (status) res.writeHead(status).end('{"reason":"a sample"}');
      });
    }).on('connection', () => void this.connections++);
    await new Promise<void>(resolve => this.server!.listen(0, '127.0.0.1', resolve));
    return this;
  }
  /** Where it is, in the place of the real ones. */
  get reach(): RequestOptions {
    return { hostname: '127.0.0.1', port: (this.server!.address() as AddressInfo).port, ca: this.ca };
  }
  stop(): void {
    this.server?.closeAllConnections();
    this.server?.close();
  }
}

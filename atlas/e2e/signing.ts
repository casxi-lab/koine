// The two sides of a signature that a spec needs (commands-page.spec.ts, launcher.spec.ts): the browser's passkey, on a virtual
// authenticator (Chrome's WebAuthn domain), and the server of /api/commands, which checks each signature as the verifier does.

import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import type { Page } from '@playwright/test';
import { readCommand, type Command } from '../shared/command/command.ts';
import type { Question } from '../shared/command/digest.ts';
import type { CommandsTopic, Row } from '../src/board/command.ts';
import type { NoticesListed } from '../src/board/notices.ts';
import { expect } from './quiet.ts';

export const sha = (b: string | Buffer) => createHash('sha256').update(b).digest();
export const b64 = (s: string) => Buffer.from(s, 'base64url');

/** A passkey in the browser, or, without `registered`, only what the page can make one with. */
export async function passkey(page: Page, registered = true, pair = generateKeyPairSync('ec', { namedCurve: 'P-256' })) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  const id = Buffer.alloc(16, 5);
  if (registered) {
    await cdp.send('WebAuthn.addCredential', { authenticatorId, credential: {
      credentialId: id.toString('base64'), isResidentCredential: true, rpId: 'localhost', userHandle: Buffer.alloc(16, 1).toString('base64'), signCount: 0,
      privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'),
    } });
  }
  return {
    id: id.toString('base64url'), key: pair.publicKey, pair,
    verified: (on: boolean) => cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: on }),
    /** The public key of the one the page made, as SubjectPublicKeyInfo. */
    made: async () => {
      const { credentials: [c] } = await cdp.send('WebAuthn.getCredentials', { authenticatorId });
      return createPublicKey(createPrivateKey({ key: Buffer.from(c.privateKey, 'base64'), type: 'pkcs8', format: 'der' })).export({ type: 'spki', format: 'der' });
    },
  };
}

/** The server of /api/commands for one page: `next` is how it takes the next command, `rows` what it has. */
export class Commands {
  rows: Row[] = [];
  /** What the sessions sent one another. */
  notices?: NoticesListed;
  questions: Question[];
  gets = 0;
  next?: 'login' | 'lost' | 'disk';
  /** What it says of itself; closed, it takes a withdrawal or nothing. */
  is: { open: boolean; why?: string; withdraw?: true } = { open: true };
  /** No answer comes to a command of this kind, and it does not arrive. */
  swallows?: Command['kind'] | 'any';
  /** What it answers to each command, for good; 401, the login has expired, also when it is asked for the list. */
  refuses?: number;
  /** The next command is refused, once this is over. */
  holds?: Promise<void>;
  /** How many commands were sent, whatever became of them. */
  tried = 0;
  readonly got: { command: Command; brief?: string }[] = [];
  private readonly key: Awaited<ReturnType<typeof passkey>>;

  constructor(key: Awaited<ReturnType<typeof passkey>>, questions: Question[]) {
    this.key = key;
    this.questions = questions;
  }

  async serve(page: Page) {
    await page.route('**/api/commands', async route => {
      const request = route.request();
      if (request.method() === 'GET') {
        this.gets++;
        if (this.refuses === 401) return route.fulfill({ status: 401, json: { error: 'login required' } });
        return route.fulfill({ json: { ...this.is, keys: this.is.why === 'unknown' ? [] : [this.key.id], questions: this.questions, commands: this.rows, ...(this.notices && { notices: this.notices }) } });
      }
      const how = this.next;
      this.next = undefined;
      this.tried++;
      if (this.holds) {
        const until = this.holds;
        this.holds = undefined;
        await until;
        return route.fulfill({ status: 503, json: { error: 'no command is taken now', why: 'halted' } });
      }
      if (how === 'login') return route.fulfill({ status: 401, json: { error: 'login required' } });
      if (this.refuses) return route.fulfill({ status: this.refuses, json: { error: 'x' } });
      if (how === 'disk') return route.fulfill({ status: 507, json: { error: 'the command cannot be kept: the disk is full' } });
      const { command: text, assertion, brief, ...more } = request.postDataJSON() as { command: string; assertion: Record<string, string>; brief?: string };
      const command = readCommand(text), digest = sha(text).toString('hex');
      // What the verifier asks of it, in short: this very text is what the passkey signed, here, with the owner verified.
      expect(more).toEqual({});
      expect(Object.keys(assertion).sort()).toEqual(['authenticatorData', 'clientDataJSON', 'id', 'signature']);
      const client = b64(assertion.clientDataJSON), data = b64(assertion.authenticatorData);
      expect(JSON.parse(client.toString())).toMatchObject({ type: 'webauthn.get', challenge: sha(text).toString('base64url'), origin: new URL(page.url()).origin });
      expect(data[32] & 5).toBe(5);
      expect(verify('sha256', Buffer.concat([data, sha(client)]), this.key.key, b64(assertion.signature))).toBe(true);
      if (this.swallows === 'any' || command.kind === this.swallows) return route.abort();
      if (!this.is.open && !(this.is.withdraw && command.kind === 'withdraw')) return route.fulfill({ status: 503, json: { error: 'no command is taken now', why: this.is.why } });
      this.got.push({ command, brief });
      const row = { number: `cmd-${command.at.replace(/[-:]/g, '')}-${digest.slice(0, 8)}`, digest, command: text, received: command.at };
      if (!this.rows.some(r => r.digest === digest)) this.rows.unshift(row);
      return how === 'lost' ? route.abort() : route.fulfill({ status: 201, json: row });
    });
  }

  topic = (more: Partial<CommandsTopic> = {}): CommandsTopic => ({ ...this.is, ...more, waiting: this.rows.filter(r => !r.status).length, recent: this.rows.slice(0, 5).map(r => [r.number, r.status ?? null]), ...(this.notices && { notices: [this.notices.list.length, this.notices.missed.length, !!this.notices.unread] }) });
}

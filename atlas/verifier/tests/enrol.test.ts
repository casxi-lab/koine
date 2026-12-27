// Registering a passkey and revoking one (koine/0.4/A02/T00 D2, cases 23 to 25): the local commands as the owner
// runs them, with a terminal the test reads and writes. Every refusal leaves `keys.json` as it was.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { enrolChallenge, fingerprint } from '../../shared/command/digest.ts';
import { bytesOf } from '../assertion.ts';
import { run } from '../commands.ts';
import { parseConfig } from '../config.ts';
import { checkEnrolment } from '../enrol.ts';
import { fingerprintOf } from '../keys.ts';
import { type Odd, Passkey, PUBLIC } from './passkey.ts';
import { removeDirs, Rig } from './rig.ts';

const rigs: Rig[] = [];
const rig = (...a: ConstructorParameters<typeof Rig>) => {
  const r = new Rig(...a);
  rigs.push(r);
  return r;
};
afterEach(() => {
  rigs.splice(0).forEach(r => r.verifier.close());
  removeDirs();
  vi.unstubAllGlobals();
});

const keysOf = (r: Rig) => (existsSync(path.join(r.dir, 'keys.json')) ? readFileSync(path.join(r.dir, 'keys.json'), 'utf8') : undefined);

/** Run `enrol`: `page` makes the pasted text of the random text shown; `confirm` answers the question after the fingerprint, given the words it asks for. */
async function enrol(r: Rig, page: (random: string) => Promise<string>, confirm: (shown: string, yes: string) => string = (_, yes) => yes) {
  const said: string[] = [];
  let asked = 0;
  const code = await run(['enrol', 'phone'], r.config, {
    say: l => void said.push(l),
    ask: async q => (asked++ === 0 ? page(said[1]) : confirm(said.at(-1)!.slice('fingerprint: '.length), /"(yes \d{4})"/.exec(q)![1])),
  }, () => r.now);
  return { code, said };
}

async function refuses(r: Rig, page: (random: string) => Promise<string>, reason: string) {
  const before = keysOf(r);
  const { code, said } = await enrol(r, page);
  expect(said.at(-1)).toMatch(new RegExp(`^refused: ${reason}[. ]`));
  expect(code).toBe(1);
  expect(keysOf(r)).toBe(before);
}

describe('enrol', () => {
  it('registers what the page made once the owner said the fingerprints are the same, and its commands are then taken', async () => {
    const r = rig(() => []);
    const page = await fingerprint(r.passkey.spki); // what the page computes, from what the browser gives it
    const { code, said } = await enrol(r, random => r.passkey.enrols(random), (shown, yes) => (shown === page ? yes : 'no'));
    expect(code).toBe(0);
    expect(said.at(-1)).toBe('registered as k1');
    expect(JSON.parse(keysOf(r)!)).toEqual({ keys: [{ name: 'k1', id: r.passkey.id, publicKey: r.passkey.cose.toString('base64url'), backupEligible: true, label: 'phone', added: new Date(r.now).toISOString() }] });
    expect(await r.send(await r.command())).toMatchObject({ status: 'accepted' });
    const other = new Passkey();
    expect((await enrol(r, random => other.enrols(random))).said.at(-1)).toBe('registered as k2');
  });

  it('takes a real browser\'s answers, and both sides have the same fingerprint of them', async () => {
    const b = JSON.parse(readFileSync(new URL('../../tests/fixtures/command/browser.json', import.meta.url), 'utf8')) as Record<string, string>;
    const r = rig(() => []);
    const made = await checkEnrolment({ text: b.enrolment, random: b.random, issued: r.now, now: r.now, keys: [], config: r.config });
    expect(made.fingerprint).toBe(b.fingerprint);
    expect(await fingerprint(new Uint8Array(Buffer.from(b.spki, 'base64url')))).toBe(b.fingerprint);
    expect(b.fingerprint).toBe(createHash('sha256').update(Buffer.from(b.spki, 'base64url')).digest('hex').slice(0, 16));
  });

  it('case 23: a random text not just given, or older than ten minutes', async () => {
    const r = rig();
    const p = new Passkey();
    await refuses(r, () => p.enrols('another random text'), 'challenge');
    await refuses(r, async random => (r.now += 600_001, p.enrols(random)), 'expired');
    await refuses(r, async random => (r.now -= 1, p.enrols(random)), 'expired');
  });

  it('case 23: an origin that is not the internal one, another rpId, a flag off, another ceremony', async () => {
    const r = rig();
    const p = new Passkey();
    const odd: [Odd, string][] = [
      [{ origin: PUBLIC }, 'origin'], [{ origin: 'https://claude-usage.erthoaers.com' }, 'origin'], [{ client: { crossOrigin: true } }, 'cross-origin'], [{ rpId: 'atlas.lab.erthoaers.com' }, 'rp-id'],
      [{ flags: 0x59 }, 'user-verified'], [{ flags: 0x5c }, 'user-present'], [{ flags: 0x1d }, 'assertion-form'], [{ type: 'webauthn.get' }, 'type'],
    ];
    for (const [o, reason] of odd) await refuses(r, random => p.enrols(random, o), reason);
    await refuses(r, async random => p.enrols(random, { tried: p.signs(await enrolChallenge('try', random), { origin: PUBLIC }) }), 'origin');
  });

  it('case 23: an algorithm other than ES256', async () => {
    const r = rig();
    const p = new Passkey();
    const eddsa = Buffer.concat([Buffer.from('a4010103272006215820', 'hex'), Buffer.alloc(32, 7)]);
    const es384 = Buffer.concat([Buffer.from('a5010203382220022158', 'hex'), Buffer.from([0x30]), Buffer.alloc(48, 1), Buffer.from('225830', 'hex'), Buffer.alloc(48, 2)]);
    // ES256's number on another curve, and its key with a byte after it.
    const curve = Buffer.concat([Buffer.from('a5010203262002215820', 'hex'), p.cose.subarray(10)]);
    for (const cose of [eddsa, es384, curve, Buffer.concat([p.cose, Buffer.from([0])]), Buffer.alloc(0)]) await refuses(r, random => p.enrols(random, { cose }), 'algorithm');
  });

  it('case 23: an attestation with a certificate, and nothing is fetched for it', async () => {
    const fetched = vi.fn(() => Promise.reject(new Error('the network was asked')));
    vi.stubGlobal('fetch', fetched);
    const r = rig();
    const p = new Passkey();
    // { alg: -7, sig: h'00', x5c: [h'00'] }
    const attStmt = Buffer.from('a363616c672663736967410063783563814100', 'hex');
    for (const fmt of ['packed', 'apple', 'fido-u2f']) await refuses(r, random => p.enrols(random, { fmt, attStmt }), 'attestation');
    await refuses(r, random => p.enrols(random, { attStmt }), 'malformed'); // "none" with a statement: the package's to refuse
    expect(fetched).not.toHaveBeenCalled();
  });

  it('case 23: a trial that does not hold, or is another passkey\'s', async () => {
    const r = rig();
    const p = new Passkey(), other = new Passkey();
    await refuses(r, async random => {
      const tried = p.signs(await enrolChallenge('try', random));
      const bytes = Buffer.from(tried.signature, 'base64url');
      bytes[bytes.length - 1] ^= 1;
      return p.enrols(random, { tried: { ...tried, signature: bytes.toString('base64url') } });
    }, 'signature');
    await refuses(r, async random => p.enrols(random, { tried: other.signs(await enrolChallenge('try', random)) }), 'key-unknown');
    await refuses(r, async random => p.enrols(random, { tried: { ...other.signs(await enrolChallenge('try', random)), id: p.id } }), 'signature');
    // The creation's own challenge signed twice.
    await refuses(r, async random => p.enrols(random, { tried: p.signs(await enrolChallenge('create', random)) }), 'challenge');
  });

  it('case 23: a passkey registered already, also a revoked one; and what is no answer of the page', async () => {
    const r = rig();
    await refuses(r, random => r.passkey.enrols(random), 'already-registered');
    expect(await run(['revoke', 'k1'], r.config, { say: () => undefined, ask: async () => '' }, () => r.now)).toBe(0);
    await refuses(r, random => r.passkey.enrols(random), 'already-registered');
    for (const text of ['', 'yes', '{}', '[]', '{"format":"atlas-enrol/0"}']) await refuses(r, async () => text, 'malformed');
    const p = new Passkey();
    await refuses(r, async random => (await p.enrols(random)).replace('{', '{"more":1,'), 'malformed');
    await refuses(r, async random => (await p.enrols(random)).replace('"id":"', '"id":"AA'), 'malformed');
  });

  it('case 24: the text swapped for another key\'s shows another fingerprint; without a yes nothing is registered', async () => {
    const r = rig();
    const page = await fingerprint(r.passkey.spki);
    const swapped = new Passkey();
    const before = keysOf(r);
    // The owner compares, and does not find his own.
    const { code, said } = await enrol(r, random => swapped.enrols(random), (shown, yes) => (shown === page ? yes : 'no'));
    expect(said.find(l => l.startsWith('fingerprint: '))).not.toBe(`fingerprint: ${page}`);
    expect([code, said.at(-1)]).toEqual([1, 'Nothing was registered.']);
    for (const word of ['', 'y', 'yes', 'yes 0000']) expect((await enrol(r, random => new Passkey().enrols(random), () => word)).code).toBe(1);
    expect(keysOf(r)).toBe(before);
  });

  it('case 25: the trial\'s assertion does not sign a command, nor a command\'s the trial', async () => {
    const r = rig();
    const random = 'a random text';
    const c = await r.command();
    const d = await r.delivery(c);
    for (const step of ['try', 'create'] as const) {
      expect(await r.receive({ ...d, assertion: r.passkey.signs(await enrolChallenge(step, random)) })).toMatchObject({ status: 'refused', reason: 'challenge' });
    }
    // Somebody gives the page a command's digest for a random text: what it signs is the digest of a text with that in it.
    const { digest } = await r.receive(d);
    expect(await r.receive({ ...d, assertion: r.passkey.signs(await enrolChallenge('try', digest)) })).toMatchObject({ status: 'accepted' }); // its first result
    expect(r.last).toMatchObject({ status: 'refused', reason: 'challenge' });
    const p = new Passkey();
    const command = await p.signsCommand(await r.command());
    await refuses(r, given => p.enrols(given, { tried: command }), 'challenge');
  });
});

describe('the other commands', () => {
  it('keys lists them with their fingerprints; revoke takes one in use; one command at a time changes them', async () => {
    const r = rig();
    const said: string[] = [];
    const t = { say: (l: string) => void said.push(l), ask: async () => '' };
    const print = await fingerprintOf(bytesOf(r.passkey.key().publicKey)!);
    expect(await run(['keys'], r.config, t)).toBe(0);
    expect(said.splice(0)).toEqual([`k1  ${print}  added 2027-01-01T00:00:00.000Z  test`]);
    expect(await run(['revoke', 'k2'], r.config, t)).toBe(1);
    await enrol(r, async random => {
      await expect(run(['revoke', 'k1'], r.config, t)).rejects.toThrow(/another process holds/);
      return new Passkey().enrols(random);
    });
    expect(await run(['revoke', 'k1'], r.config, t, () => r.now)).toBe(0);
    expect(await run(['revoke', 'k1'], r.config, t)).toBe(1);
    said.length = 0;
    await run(['keys'], r.config, t);
    expect(said[0]).toContain(`revoked ${new Date(r.now).toISOString()}`);
    for (const argv of [[], ['enrol'], ['keys', 'x'], ['forget', 'k1'], ['run']]) expect(await run(argv, r.config, t)).toBe(2);
  });

  it('the config: ADR-0072\'s names when it writes none, and no other shape', () => {
    expect(parseConfig('{"state":"/var/verifier"}')).toEqual({
      state: '/var/verifier', rpId: 'erthoaers.com', origins: ['https://atlas.lab.erthoaers.com', 'https://atlas.erthoaers.com'], enrolOrigin: 'https://atlas.lab.erthoaers.com',
    });
    for (const [text, why] of [
      ['{}', 'state'], ['{"state":"var"}', 'state'], ['{"state":"/v","origin":"x"}', 'does not know'], ['{"state":"/v","origins":[]}', 'origins'],
      ['{"state":"/v","origins":["https://atlas.erthoaers.com/"]}', 'origins'], ['{"state":"/v","enrolOrigin":"https://x.example"}', 'enrolOrigin'],
    ]) expect(() => parseConfig(text), text).toThrow(why);
  });
});

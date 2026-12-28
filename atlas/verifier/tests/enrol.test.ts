// Registering a passkey and revoking one (koine/0.4/A02/T00 D2, cases 23 to 25): the local commands as the owner
// runs them, with a terminal the test reads and writes. Every refusal leaves `keys.json` as it was.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, rmSync } from 'node:fs';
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

const asTyped = (number: string, fingerprint: string) => `${number} ${fingerprint}`;

/**
 * Run `enrol`: `page` makes the pasted text of the random text shown, and the page shows the fingerprint of `p`, the
 * owner's passkey; `answer` is what he types, given the number he is asked for and that fingerprint.
 */
async function enrol(r: Rig, page: (random: string) => Promise<string>, p = r.passkey, answer = asTyped) {
  const said: string[] = [];
  const shown = await fingerprint(p.spki);
  const code = await run(['enrol', 'phone'], r.config, {
    say: l => void said.push(l),
    ask: async (q, how) => (how === 'pasted' ? page(said[1]) : answer(/Type by hand (\d{4}),/.exec(q)![1], shown)),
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
  it('registers what the page made once the owner typed the fingerprint it shows, and its commands are then taken', async () => {
    const r = rig(() => []);
    const { code, said } = await enrol(r, random => r.passkey.enrols(random));
    expect(code).toBe(0);
    expect(said.at(-1)).toBe(`registered as k1, fingerprint ${await fingerprint(r.passkey.spki)}`);
    expect(JSON.parse(keysOf(r)!)).toEqual({ keys: [{ name: 'k1', id: r.passkey.id, publicKey: r.passkey.cose.toString('base64url'), backupEligible: true, label: 'phone', added: new Date(r.now).toISOString() }] });
    // What is signed until half a minute after commands are first written to the ledger is a trial's.
    expect(await r.send(await r.command())).toMatchObject({ status: 'refused', reason: 'trial' });
    r.now = Date.parse('2027-01-15T08:31:00Z');
    expect(await r.send(await r.command({ at: '2027-01-15T08:31:00Z' }))).toMatchObject({ status: 'accepted' });
    const other = new Passkey();
    // As the page writes it, in fours; and as a person may type it.
    const inFours = (number: string, print: string) => ` ${number}  ${print.toUpperCase().match(/.{4}/g)!.join(' ')} `;
    expect((await enrol(r, random => other.enrols(random), other, inFours)).said.at(-1)).toMatch(/^registered as k2, /);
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
    await refuses(r, random => Object.assign(new Passkey(), r.passkey, { id: new Passkey().id }).enrols(random), 'already-registered'); // its key under another id
    for (const text of ['', 'yes', '{}', '[]', '{"format":"atlas-enrol/0"}']) await refuses(r, async () => text, 'malformed');
    const p = new Passkey();
    await refuses(r, async random => `{"more":1,${(await p.enrols(random)).slice(1)}`, 'malformed');
    await refuses(r, async random => (await p.enrols(random)).replace('"id":"', '"id":"AA'), 'malformed');
  });

  it('case 24: the text swapped for another key\'s does not go with the fingerprint of the page, and the command does not say whose it has', async () => {
    const r = rig();
    const swapped = new Passkey(), page = new Passkey();
    const before = keysOf(r);
    const { code, said } = await enrol(r, random => swapped.enrols(random), page);
    expect([code, said.at(-1)]).toEqual([1, expect.stringMatching(/^Nothing was registered\. .* a program on this Mac changed the text/)]);
    expect(said.filter(l => l.startsWith('that is not the fingerprint of the passkey in the pasted text'))).toHaveLength(3);
    expect(said.join('\n')).not.toContain(await fingerprint(swapped.spki));
    expect(keysOf(r)).toBe(before);
  });

  it('case 24: without the number asked for, and the whole fingerprint, nothing is registered', async () => {
    const r = rig();
    const before = keysOf(r);
    const p = new Passkey();
    const other = (n: string) => String(((Number(n) - 1000 + 1) % 9000) + 1000);
    const answers: [(n: string, print: string) => string, RegExp][] = [
      [() => '', /does not begin with \d{4}/], [() => 'yes', /does not begin/], [(_, print) => print, /does not begin/], [(n, print) => `${other(n)} ${print}`, /does not begin/],
      [n => n, /not the fingerprint/], [n => `yes ${n}`, /does not begin/], [(n, print) => `${n} ${print.slice(0, 15)}`, /not the fingerprint/], [(n, print) => `${n} ${print}0`, /not the fingerprint/],
    ];
    for (const [answer, why] of answers) {
      const { code, said } = await enrol(r, random => p.enrols(random), p, answer);
      expect([code, said.at(-1)]).toEqual([1, expect.stringMatching(/^Nothing was registered\./)]);
      expect(said.filter(l => why.test(l))).toHaveLength(3);
    }
    expect(keysOf(r)).toBe(before);
    // A slip, and then what the page shows.
    let tries = 0;
    expect((await enrol(r, random => p.enrols(random), p, (n, print) => (++tries < 3 ? `${n} ${print.slice(0, 15)}` : `${n} ${print}`))).code).toBe(0);
    expect(tries).toBe(3);
  });

  it('a name with a control character in it is not taken', async () => {
    const r = rig();
    const before = keysOf(r);
    for (const label of ['a\u001b[2Jb', 'a\nb', 'a\u202eb', 'a\u2028b']) {
      expect(await run(['enrol', label], r.config, { say: () => undefined, ask: () => Promise.reject(new Error('it asked')) }, () => r.now)).toBe(1);
    }
    expect(keysOf(r)).toBe(before);
  });

  it('keys.json gone after a command was signed: no passkey is registered in its place', async () => {
    const r = rig();
    await r.send(await r.command());
    r.verifier.close();
    rmSync(path.join(r.dir, 'keys.json'));
    await expect(enrol(r, random => r.passkey.enrols(random))).rejects.toMatchObject({ code: 'files-missing', message: 'commands were signed and keys.json is not there' });
    expect(keysOf(r)).toBeUndefined();
    r.start();
    expect(r.verifier.halt).toMatchObject({ code: 'files-missing' });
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
    const second = new Passkey();
    const { code } = await enrol(r, async random => {
      await expect(run(['revoke', 'k1'], r.config, t)).rejects.toThrow(/another process holds/);
      return second.enrols(random);
    }, second);
    expect(code).toBe(0);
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

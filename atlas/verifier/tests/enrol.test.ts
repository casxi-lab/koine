// Registering a passkey and revoking one (koine/0.4/A02/T00 D2, cases 23 to 25): the local commands as the owner
// runs them, with a terminal the test reads and writes. Every refusal leaves `keys.json` as it was.

import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { enrolChallenge, fingerprint, identify } from '../../shared/command/digest.ts';
import { HERE } from '../../shared/command/reasons.ts';
import { bytesOf } from '../assertion.ts';
import { run } from '../commands.ts';
import { parseConfig } from '../config.ts';
import { checkEnrolment } from '../enrol.ts';
import { fingerprintOf, readKeys, saveKeys } from '../keys.ts';
import { State } from '../state.ts';
import { type Odd, Passkey, PUBLIC } from './passkey.ts';
import { AT, removeDirs, Rig } from './rig.ts';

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
    for (const argv of [[], ['enrol'], ['keys', 'x'], ['forget', 'k1'], ['run'], ['status', 'json'], ['keys', '--json']]) expect(await run(argv, r.config, t)).toBe(2);
  });

  describe('status, what is looked at before writing is allowed', () => {
    /** Both ways of asking, while the verifier runs: their one exit status, what the JSON holds and the lines. Nothing in the directory changes by it. */
    async function status(r: Rig) {
      const held = () => readdirSync(r.dir).map(f => [f, readFileSync(path.join(r.dir, f), 'latin1'), statSync(path.join(r.dir, f)).mtimeMs]);
      const before = held(), said: string[] = [], lines: string[] = [];
      const code = await run(['status', '--json'], r.config, { say: l => void said.push(l), ask: async () => '' });
      expect(await run(['status'], r.config, { say: l => void lines.push(l), ask: async () => '' })).toBe(code);
      expect([held(), said.length]).toEqual([before, 1]);
      return { code, lines, json: JSON.parse(said[0]) as Record<string, any> };
    }
    const revoked = (r: Rig, at = '2027-01-15T09:00:00.000Z') => saveKeys(r.dir, readKeys(r.dir)!.map(k => ({ ...k, revoked: at })));

    it('two signed and one taken back: 0, with each command, and the fingerprint as the page writes it', async () => {
      const r = rig(p => [p.key(), { ...new Passkey().key('k2'), revoked: '2027-01-02T00:00:00.000Z' }], true);
      const [one, two] = [await r.command(), await r.command()], back = await r.withdrawal(two);
      for (const c of [one, two, back]) expect(await r.send(c)).toMatchObject({ status: 'tried' });
      const [a, b, c] = await Promise.all([one, two, back].map(async x => (await identify(x)).number)), print = await fingerprint(r.passkey.spki);
      const { code, json, lines } = await status(r);
      expect([code, json]).toEqual([0, {
        stands: 'ready', keys: [{ name: 'k1', fingerprint: print, added: '2027-01-01T00:00:00.000Z' }, { name: 'k2', fingerprint: expect.any(String), added: '2027-01-01T00:00:00.000Z', revoked: '2027-01-02T00:00:00.000Z' }],
        signed: 2, withdrawn: 1, commands: [{ number: a, kind: 'advance', status: 'tried' }, { number: b, kind: 'advance', status: 'withdrawn' }, { number: c, kind: 'withdraw', status: 'tried' }],
      }]);
      const local = (at: string) => new Date(at).toLocaleString('sv-SE');
      expect(lines).toEqual([
        '通行密钥 2 把：', `  k1  ${print.match(/.{4}/g)!.join(' ')}  ${local('2027-01-01T00:00:00Z')} 登记  test`, expect.stringMatching(new RegExp(`^  k2  .* 登记，${local('2027-01-02T00:00:00Z')} 吊销了  test$`)),
        '签过 2 条，撤掉 1 条：', `  ${a}  推进  试签：签名有效`, `  ${b}  推进  撤掉了`, `  ${c}  撤销  试签：签名有效`,
        '签的命令不写进台账。', '都好：有通行密钥，签的都是试签的，还没有写过台账。',
      ]);
    });
    it('koine/0.4/A02/T01: how far each command is, where there was a launcher', async () => {
      const r = rig(), [a, b, c] = [await r.command(), await r.command(), await r.command()];
      for (const x of [a, b, c]) await r.send(x);
      r.verifier.close();
      const s = new State({ dir: r.dir, now: () => r.now }), [one, two] = [...s.entries.values()];
      s.setStage(one, { at: 'given', until: 5, process: 'p', journal: { id: 'j', lines: 1, last: 'x' } });
      s.setStage(two, { at: 'not-done', reason: 'elsewhere', detail: '2' });
      s.close();
      const { json, lines } = await status(r);
      expect(json.commands.map((x: Record<string, unknown>) => x.stage)).toEqual([{ at: 'given' }, { at: 'not-done', reason: 'elsewhere', detail: '2' }, undefined]);
      expect(lines.filter((l: string) => l.includes('推进')).map((l: string) => l.split('  ').at(-1))).toEqual(['已接受，已交给调度程序', '已接受，没有做（elsewhere 2）', '已接受']);
    });
    it('no passkey in use, before the first and after the last was revoked: 3', async () => {
      const none = await status(rig(() => [], true));
      expect([none.code, none.json, none.lines.at(-1)]).toEqual([3, { stands: 'no-passkey', keys: [], signed: 0, withdrawn: 0, commands: [] }, '没有在用的通行密钥。']);
      const r = rig(undefined, true);
      revoked(r);
      expect((await status(r)).code).toBe(3);
    });
    it('nothing signed yet, or all of it refused: 4', async () => {
      const r = rig(undefined, true), none = '还没有签过，或者签的都被拒绝、作废了。';
      const one = await status(r);
      expect([one.code, one.lines.at(-1)]).toEqual([4, none]);
      expect(await r.receive({ ...(await r.delivery(await r.command())), brief: '另一份说明' })).toMatchObject({ status: 'refused' });
      const two = await status(r);
      expect([two.code, two.json.commands, two.lines.at(-1)]).toEqual([4, [expect.objectContaining({ status: 'refused', reason: 'object-mismatch' })], none]);
    });
    it('a trial with a slip in it, taken back twice or come too late: 0, and the slip is listed', async () => {
      const r = rig(undefined, true), c = await r.command(), late = await r.command();
      for (const x of [c, await r.withdrawal(c), await r.withdrawal(c)]) await r.send(x);
      r.now += 301_000;
      await r.send(late);
      const { code, json, lines } = await status(r);
      expect([code, json.commands.map((x: Record<string, unknown>) => [x.status, x.reason])]).toEqual([0, [['withdrawn', undefined], ['tried', undefined], ['refused', 'already-withdrawn'], ['refused', 'expired']]]);
      expect(lines.filter((l: string) => l.includes('拒绝'))).toHaveLength(2);
    });
    it('a passkey revoked during the trial: what it signed is listed and is in no way of the rest; 4 until another has signed, then 0', async () => {
      const second = new Passkey(), r = rig(p => [p.key(), second.key('k2')], true);
      await r.send(await r.command());
      saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }, second.key('k2')]);
      await r.verifier.tick();
      const one = await status(r);
      expect([one.code, one.json.commands]).toEqual([4, [expect.objectContaining({ status: 'voided', reason: 'key-revoked' })]]);
      const c = await r.command();
      await r.receive({ ...(await r.delivery(c)), assertion: await second.signsCommand(c) });
      const two = await status(r);
      expect([two.code, two.json.commands.map((x: Record<string, unknown>) => x.status)]).toEqual([0, ['voided', 'tried']]);
    });
    it('one that is void on this Mac alone is told from one that is void in the ledger', async () => {
      const second = new Passkey(), r = rig(p => [p.key(), second.key('k2')]);
      for (const c of [await r.command(), await r.command()]) await r.send(c);
      saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }, second.key('k2')]);
      r.ledger.keepsAll = 'command-unsure';
      await r.verifier.tick();
      const { lines } = await status(r);
      expect(lines.filter((l: string) => l.includes('推进')).map((l: string) => l.split('  ')[3])).toEqual(Array(2).fill('只在这台 Mac 上作废：签它的通行密钥吊销了，看不出它做没做。没做的别照它做；要做，换一把再签。'));
      expect((await r.verifier.reports() as { reason?: string }[]).map(x => x.reason)).toEqual([HERE, HERE]);
    });
    it('one of another result, or writing was allowed: 5', async () => {
      const w = rig(undefined, true);
      await w.send(await w.command());
      w.writes = true;
      w.start();
      const after = await status(w);
      expect([after.code, after.json.writes, after.json.commands[0]]).toEqual([5, new Date(w.now).toISOString(), expect.objectContaining({ status: 'voided', reason: 'trial' })]);
      // Also with no command at all.
      const fresh = rig(undefined, true);
      fresh.writes = true;
      fresh.start();
      expect((await status(fresh)).code).toBe(5);
    });
    it('a line that is being written is not read; a log that is damaged, gone or open to others is an error, not a status', async () => {
      const r = rig(undefined, true), log = path.join(r.dir, 'nonces.jsonl');
      await r.send(await r.command());
      const whole = readFileSync(log, 'utf8');
      appendFileSync(log, '{"at":"2027-01-15T08:30:');
      expect((await status(r)).code).toBe(0);
      expect(readFileSync(log, 'utf8')).toBe(`${whole}{"at":"2027-01-15T08:30:`);
      appendFileSync(log, '\n');
      await expect(status(r)).rejects.toThrow('nonces.jsonl, line');
      chmodSync(log, 0o644);
      await expect(status(r)).rejects.toThrow('wider than 600');
      rmSync(log);
      await expect(status(r)).rejects.toThrow('ENOENT');
    });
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

// What the verifier refuses and what it keeps (koine/0.4/A02/T00 D2). A case's number is its row's in
// progress/data/koine-0.4/a02-t00-cases.tsv; that the site shows the same reason is batch 2's to test, here it is
// the result given and the audit log. A refusal is checked by its reason, and by the ledger having got nothing.

import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, fsyncSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { type Command, commandText } from '../../shared/command/command.ts';
import { identify } from '../../shared/command/digest.ts';
import { commandNumber } from '../../shared/command/numbers.ts';
import type { Reason } from '../../shared/command/reasons.ts';
import { run } from '../commands.ts';
import { checkEnrolment } from '../enrol.ts';
import { saveKeys } from '../keys.ts';
import { type Append, holdLock, Locked, State } from '../state.ts';
import { type Delivery, type Report, Unavailable } from '../verifier.ts';
import { type Odd, Passkey, PUBLIC } from './passkey.ts';
import { AT, BRIEF, removeDirs, Rig } from './rig.ts';

const rigs: Rig[] = [];
const rig = (...a: ConstructorParameters<typeof Rig>) => {
  const r = new Rig(...a);
  rigs.push(r);
  return r;
};
afterEach(() => {
  rigs.splice(0).forEach(r => r.verifier.close());
  removeDirs();
});

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../../tests/fixtures/command/${name}.json`, import.meta.url), 'utf8')) as unknown;
const { brief, samples } = fixture('commands') as { brief: string; samples: { name: string; command: Command; text: string }[] };
const refusedTexts = fixture('refused') as { case: number; name: string; text: string }[];
const browser = fixture('browser') as Record<'enrolment' | 'command' | 'random', string> & Record<'signed' | 'withoutUserVerification' | 'withoutUserPresence', object>;

/** A verifier with the browser's passkey registered, and its command as delivered with `assertion`. */
async function browserRig() {
  const r = rig(() => []);
  const { key } = await checkEnrolment({ text: browser.enrolment, random: browser.random, issued: r.now, now: r.now, keys: [], config: r.config });
  saveKeys(r.dir, [{ name: 'k1', ...key, label: 'browser', added: AT }]);
  return { r, delivery: (assertion: object): Delivery => ({ command: browser.command, assertion, brief }) };
}

/** Refused for `reason`, once in the audit, and nothing reached the ledger. */
async function refuses(r: Rig, d: Delivery, reason: Reason): Promise<Report> {
  const [audit, ledger] = [r.lines('audit').length, r.ledger.written.length];
  const report = await r.receive(d);
  expect(report).toMatchObject({ status: 'refused', reason });
  expect(r.lines('audit')).toHaveLength(audit + 1);
  expect(r.last).toMatchObject({ what: 'arrival', status: 'refused', reason, digest: report.digest });
  expect(r.ledger.written).toHaveLength(ledger);
  return report;
}

describe('a command the owner signed', () => {
  it('is taken: written to the ledger, the audit with all that was looked at, and reported', async () => {
    const r = rig();
    const c = await r.command();
    const d = await r.delivery(c);
    const { digest, number } = await identify(c);
    expect(await r.receive(d)).toEqual({ digest, number, status: 'accepted' });
    expect(r.ledger.written).toEqual([{ number, digest, key: 'k1', command: c }]);
    expect(r.last).toMatchObject({ what: 'arrival', at: '2027-01-15T08:30:14.000Z', number, command: d.command, assertion: d.assertion, key: 'k1', status: 'accepted' });
    expect(r.lines('nonces')[0]).toMatchObject({ command: d.command, brief: BRIEF, status: 'waiting' });
    expect(await r.verifier.reports()).toEqual([{ digest, number, status: 'accepted' }]);
  });
  it('is taken from both origins, and with keys of clientDataJSON the browser adds', async () => {
    const r = rig();
    expect(await r.send(await r.command(), { origin: PUBLIC })).toMatchObject({ status: 'accepted' });
    expect(await r.send(await r.command(), { client: { crossOrigin: undefined, other_keys_can_be_added_here: 'x' } })).toMatchObject({ status: 'accepted' });
  });
  it('an answer gives its number, and the audit the question that was answered', async () => {
    const r = rig();
    const c = await r.answer();
    expect(await r.send(c)).toMatchObject({ status: 'accepted', answer: 'koine-20270115T083012Z' });
    expect(r.ledger.written[0]).toMatchObject({ answer: 'koine-20270115T083012Z' });
    expect(r.last.question).toMatchObject({ decision: 'OD-D999', question: '先做哪一半？', options: ['服务端', '页面'] });
  });
  it('is taken as a real browser signs it', async () => {
    const { r, delivery } = await browserRig();
    expect(await r.receive(delivery(browser.signed))).toMatchObject({ status: 'accepted' });
  });
});

describe('refused before anything is used up', () => {
  it('case 4: no assertion, or one that lacks a field', async () => {
    const r = rig();
    const d = await r.delivery(await r.command());
    await refuses(r, { ...d, assertion: undefined }, 'no-assertion');
    await refuses(r, { ...d, assertion: null }, 'no-assertion');
    for (const field of ['id', 'clientDataJSON', 'authenticatorData', 'signature']) {
      const { [field as 'id']: _, ...less } = d.assertion as Record<string, string>;
      await refuses(r, { ...d, assertion: less }, 'assertion-form');
    }
    await refuses(r, { ...d, assertion: { ...(d.assertion as object), userHandle: 'AA' } }, 'assertion-form');
    await refuses(r, { ...d, assertion: 'yes' }, 'assertion-form');
    await refuses(r, { ...d, assertion: { ...(d.assertion as object), signature: 'A'.repeat(5000) } }, 'too-large');
    // Nothing was used up: the assertion that came late is judged on its own.
    expect(await r.receive(d)).toMatchObject({ status: 'accepted' });
  });

  it('case 5: a bit of the signature, a letter of the command, or another command\'s assertion', async () => {
    const r = rig();
    const c = await r.command();
    const d = await r.delivery(c);
    const a = d.assertion as { signature: string };
    const bytes = Buffer.from(a.signature, 'base64url');
    // A bit of r, of s, and of the DER around them.
    for (const at of [10, bytes.length - 1, 0]) {
      const bad = Buffer.from(bytes);
      bad[at] ^= 1;
      await refuses(r, { ...d, assertion: { ...a, signature: bad.toString('base64url') } }, 'signature');
    }
    await refuses(r, { ...d, command: commandText({ ...c, target: { task: 'koine/0.4/A02/T01' } }) }, 'challenge');
    await refuses(r, { ...d, assertion: (await r.delivery(await r.command())).assertion }, 'challenge');
    // Another passkey's signature under this one's id.
    const other = await new Passkey().signsCommand(c);
    await refuses(r, { ...d, assertion: { ...other, id: r.passkey.id } }, 'signature');
  });

  it('case 6: another origin', async () => {
    const r = rig();
    for (const origin of [
      'https://claude-usage.erthoaers.com', 'https://erthoaers.com', 'http://atlas.erthoaers.com', 'https://atlas.erthoaers.com:8443', 'https://atlas.erthoaers.com.evil.example',
      'https://atlas.erthoaers.com/', 'https://ATLAS.erthoaers.com', 'https://xatlas.erthoaers.com', 'null', '',
    ]) await refuses(r, await r.delivery(await r.command(), { origin }), 'origin');
    await refuses(r, await r.delivery(await r.command(), { client: { origin: ['https://atlas.erthoaers.com'] } }), 'origin');
  });

  it('case 10: a passkey never seen, and one revoked', async () => {
    const r = rig(p => [p.key(), { ...new Passkey().key('k2') }]);
    const c = await r.command();
    const d = await r.delivery(c);
    await refuses(r, { ...d, assertion: await new Passkey().signsCommand(c) }, 'key-unknown');
    saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }]);
    await refuses(r, d, 'key-revoked');
  });

  it('case 11: without user verification, as a real browser answers it; without a user present', async () => {
    const { r, delivery } = await browserRig();
    await refuses(r, delivery(browser.withoutUserVerification), 'user-verified');
    await refuses(r, delivery(browser.withoutUserPresence), 'user-present');
  });

  it('case 13: another rpId, no user present, no user verification, an assertion of a creation, a passkey that changed', async () => {
    const r = rig();
    const odd: [Odd, Reason][] = [
      [{ rpId: 'atlas.erthoaers.com' }, 'rp-id'], [{ flags: 0x1c }, 'user-present'], [{ flags: 0x19 }, 'user-verified'], [{ type: 'webauthn.create' }, 'type'],
      [{ flags: 0x5d }, 'assertion-form'], [{ flags: 0x05 }, 'assertion-form'],
    ];
    for (const [o, reason] of odd) await refuses(r, await r.delivery(await r.command(), o), reason);
  });

  it('case 14: crossOrigin true, with topOrigin and without, and topOrigin alone', async () => {
    const r = rig();
    for (const client of [{ crossOrigin: true }, { crossOrigin: true, topOrigin: 'https://evil.example' }, { crossOrigin: true, topOrigin: PUBLIC }, { topOrigin: PUBLIC }, { crossOrigin: 'false' }, { crossOrigin: null }]) {
      await refuses(r, await r.delivery(await r.command(), { client }), 'cross-origin');
    }
  });

  it('case 15: a command or an assertion written another way', async () => {
    const r = rig();
    const signed = await r.delivery(await r.command());
    for (const { text } of refusedTexts) await refuses(r, { ...signed, command: text }, 'malformed');
    const a = signed.assertion as Record<string, string>;
    for (const field of ['id', 'clientDataJSON', 'authenticatorData', 'signature']) {
      await refuses(r, { ...signed, assertion: { ...a, [field]: `${a[field]}=` } }, 'assertion-form');
      await refuses(r, { ...signed, assertion: { ...a, [field]: ` ${a[field]}` } }, 'assertion-form');
    }
    // 20 bytes of an id leave two spare bits: the next letter decodes to the same bytes.
    const last = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const spare = a.id.slice(0, -1) + last[last.indexOf(a.id.at(-1)!) + 1];
    expect(Buffer.from(spare, 'base64url').equals(Buffer.from(a.id, 'base64url'))).toBe(true);
    await refuses(r, { ...signed, assertion: { ...a, id: spare } }, 'assertion-form');
    await refuses(r, { ...signed, command: 'x'.repeat(8193) }, 'too-large');
    await refuses(r, { ...signed, brief: 'x'.repeat(32 * 1024 + 1) }, 'too-large');
    expect(r.lines('audit').at(-2)).toMatchObject({ command: 8193 });
    expect(await r.receive(signed)).toMatchObject({ status: 'accepted' });
  });

  it('case 16: the kinds that have only a format, signed as they should be', async () => {
    const r = rig();
    const kinds = new Set<string>();
    for (const { command } of samples.filter(s => !['advance', 'answer', 'withdraw'].includes(s.command.kind))) {
      kinds.add(command.kind);
      const report = await refuses(r, await r.delivery(command), 'not-enabled');
      expect(report.number).toBe((await identify(command)).number);
    }
    expect([...kinds].sort()).toEqual(['dispatch', 'handoff', 'message', 'pause', 'permission', 'release', 'restart', 'resume', 'set', 'stop']);
  });
});

describe('when it was issued', () => {
  it('case 7: 5 minutes old is taken, 1 second more is not; an answer and a withdrawal have no such limit', async () => {
    const r = rig();
    const c = [await r.command(), await r.command()];
    r.now = Date.parse(AT) + 300_000;
    expect(await r.send(c[0])).toMatchObject({ status: 'accepted' });
    r.now += 1000;
    await refuses(r, await r.delivery(c[1]), 'expired');
    r.now += 3 * 86_400_000;
    expect(await r.send(await r.answer())).toMatchObject({ status: 'accepted' });
    expect(await r.send(await r.withdrawal(c[0]))).toMatchObject({ status: 'accepted' });
  });

  it('case 12: 31 seconds early is refused, 29 is taken; an answer too', async () => {
    const r = rig();
    const c = [await r.command(), await r.command(), await r.answer()];
    r.now = Date.parse(AT) - 31_000;
    await refuses(r, await r.delivery(c[0]), 'early');
    await refuses(r, await r.delivery(c[2]), 'early');
    await refuses(r, await r.delivery(await r.withdrawal(c[1])), 'early');
    r.now = Date.parse(AT) - 29_000;
    expect(await r.send(c[1])).toMatchObject({ status: 'accepted' });
    // The one refused as early stays refused now that its time has come: the owner was told no.
    expect(await r.send(c[0])).toMatchObject({ status: 'refused', reason: 'early' });
    expect(r.ledger.written).toHaveLength(1);
  });
});

describe('the same command again', () => {
  it('case 8: a replay after its result was taken, before and after a restart, and long after; another command with its nonce', async () => {
    const r = rig();
    const c = await r.command();
    const d = await r.delivery(c);
    const first = await r.receive(d);
    await r.verifier.delivered(first);
    for (const again of [() => undefined, () => void r.start(), () => void (r.now += 3_600_000)]) {
      again();
      expect(await r.receive(d)).toEqual(first);
      expect(r.last).toMatchObject({ what: 'arrival', status: 'refused', reason: 'replayed', digest: first.digest });
      expect(r.ledger.written).toHaveLength(1);
    }
    const other = await r.command({ nonce: c.nonce, at: '2027-01-15T09:30:12Z' });
    await refuses(r, await r.delivery(other), 'nonce-used');
    r.start();
    await refuses(r, await r.delivery(other), 'nonce-used');
    r.now += 3_600_000;
    await refuses(r, await r.delivery(other), 'expired'); // the time comes before the nonce
  });

  it('case 8: a replay with a bad assertion does not change the first result either', async () => {
    const r = rig();
    const d = await r.delivery(await r.command());
    const first = await r.receive(d);
    expect(await r.receive({ ...d, assertion: undefined })).toEqual(first);
    expect(r.last).toMatchObject({ status: 'refused', reason: 'no-assertion' });
  });

  it('case 19: sent again before the result was taken: done once, noted as repeated, the first result given', async () => {
    const r = rig();
    const d = await r.delivery(await r.command());
    const first = await r.receive(d);
    r.now += 3_600_000; // the server was away for an hour
    expect(await r.receive(d)).toEqual(first);
    expect(r.last).toMatchObject({ repeated: true, status: 'accepted', digest: first.digest });
    r.start();
    expect(await r.receive(d)).toEqual(first);
    expect(r.last).toMatchObject({ repeated: true });
    expect(r.ledger.written).toHaveLength(1);
    expect(await r.verifier.reports()).toEqual([first]);
    await r.verifier.delivered(first);
    expect(await r.verifier.reports()).toEqual([]);
  });

  it('case 17: a second answer of the project in the same second, and another command with the same number', async () => {
    const r = rig();
    expect(await r.send(await r.answer())).toMatchObject({ status: 'accepted' });
    await refuses(r, await r.delivery(await r.answer({ decision: 'OD-D998' })), 'answer-number-taken');
    expect(await r.send(await r.answer({ decision: 'OD-K998', project: 'krepi' }))).toMatchObject({ status: 'accepted', answer: 'krepi-20270115T083012Z' });
    // Two commands whose digests begin alike take some 2^32 tries to find; the state is told of the first instead.
    const c = await r.command();
    const { digest, number } = await identify(c);
    expect(number).toBe(commandNumber(AT, digest));
    const text = 'another command';
    r.verifier.close();
    appendFileSync(path.join(r.dir, 'nonces.jsonl'), `${JSON.stringify({ at: AT, digest: createHash('sha256').update(text).digest('hex'), number, kind: 'advance', nonce: 'x', key: 'k1', command: text, status: 'refused' })}\n`);
    r.start();
    await refuses(r, await r.delivery(c), 'number-taken');
  });

  it('case 17: the number of an answer is taken before the ledger is asked, for good, and does not stand in its own way', async () => {
    const r = rig();
    const [a, b] = [await r.answer(), await r.answer({ decision: 'OD-D998' })];
    const write = r.ledger.write.bind(r.ledger);
    let answered = false;
    r.ledger.write = async e => { // written, and the reply lost
      await write(e);
      if (!answered) throw new Unavailable();
      return undefined;
    };
    expect(await r.send(a)).toMatchObject({ status: 'waiting' });
    await refuses(r, await r.delivery(b), 'answer-number-taken');
    r.start();
    answered = true;
    r.ledger.questions.get('OD-D999')!.answeredBy = undefined; // as if it had not been written: asked again
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted', answer: 'koine-20270115T083012Z' }, { status: 'refused' }]);
    expect(r.ledger.written.map(e => e.answer)).toEqual(['koine-20270115T083012Z', 'koine-20270115T083012Z']); // one event, by its id
    expect(r.lines('nonces').filter(l => l.takes)).toHaveLength(1);
    await refuses(r, await r.delivery(await r.answer({ decision: 'OD-D997' })), 'answer-number-taken');
  });

  it('two at the same moment are judged one after the other', async () => {
    const r = rig();
    const d = await r.delivery(await r.command());
    const both = await Promise.all([r.receive(d), r.receive(d)]);
    expect(both[0]).toEqual(both[1]);
    expect(r.ledger.written).toHaveLength(1);
    expect(r.lines('nonces').filter(l => l.command)).toHaveLength(1);
  });
});

describe('what it is about', () => {
  it('case 9: the question or an option changed, the brief is another, the withdrawn command is another', async () => {
    const r = rig();
    const a = await r.answer();
    r.ledger.questions.get('OD-D999')!.question = '先做哪一半? 并删掉另一半';
    await refuses(r, await r.delivery(a), 'object-mismatch');
    expect(r.last.question).toMatchObject({ question: '先做哪一半? 并删掉另一半' });
    const b = await r.answer({ decision: 'OD-D998' }, { at: '2027-01-15T08:30:13Z' });
    r.ledger.questions.get('OD-D998')!.options.push('都不做');
    await refuses(r, await r.delivery(b), 'object-mismatch');
    const e = await r.answer({ decision: 'OD-D997' }, { at: '2027-01-15T08:30:11Z' });
    r.ledger.questions.get('OD-D997')!.earlier.push('koine-20270115T0810Z');
    await refuses(r, await r.delivery(e), 'object-mismatch');

    const c = await r.command();
    await refuses(r, { ...(await r.delivery(c)), brief: `${BRIEF}再加一句` }, 'object-mismatch');
    await refuses(r, { ...(await r.delivery(await r.command())), brief: undefined }, 'object-mismatch');

    const [one, two] = [await r.command(), await r.command()];
    await r.send(one);
    await r.send(two);
    const { digest } = await identify(two);
    await refuses(r, await r.delivery(await r.withdrawal(one, { object: digest })), 'object-mismatch');
    expect((await r.verifier.reports() as Report[]).filter(x => x.status === 'accepted')).toHaveLength(2);
  });

  it('an answer to a question that is unknown, answered, or has no such option', async () => {
    const r = rig();
    const a = await r.answer();
    r.ledger.questions.clear();
    await refuses(r, await r.delivery(a), 'question-unknown');
    const b = await r.answer({ answeredBy: 'transcribed-1' });
    await refuses(r, await r.delivery(b), 'question-answered');
    for (const chosen of [['第三样'], ['页面', '页面']]) await refuses(r, await r.delivery(await r.answer({}, { body: { chosen } })), 'not-an-option');
    expect(await r.send(await r.answer({}, { body: { chosen: [], own: '都不要，先停' } }))).toMatchObject({ status: 'accepted' });
  });

  it('case 18: signed in time and refused for something else, it stays refused when that is put right', async () => {
    const r = rig();
    const a = await r.answer();
    const asked = r.ledger.questions.get('OD-D999')!;
    asked.question = '换过的题面';
    const d = await r.delivery(a);
    const first = await refuses(r, d, 'object-mismatch');
    asked.question = '先做哪一半？';
    expect(await r.receive(d)).toEqual(first);
    r.start();
    expect(await r.receive(d)).toEqual(first);
    // And what the ledger's guards refuse, in their words for the audit alone.
    r.ledger.refuses = 'decision-not-open';
    const c = await r.delivery(await r.command());
    const refused = await refuses(r, c, 'ledger');
    expect(r.last.detail).toBe('decision-not-open');
    r.ledger.refuses = undefined;
    expect(await r.receive(c)).toEqual(refused);
    expect(r.ledger.written).toEqual([]);
  });

  it('waits while the ledger cannot be asked, over a restart, and is judged as things are then', async () => {
    const r = rig();
    r.ledger.down = true;
    const [c, a, b] = [await r.command(), await r.answer(), await r.answer({ decision: 'OD-D998' }, { at: '2027-01-15T08:30:13Z' })];
    for (const x of [c, a, b]) expect(await r.send(x)).toMatchObject({ status: 'waiting' });
    await r.verifier.tick();
    expect(r.ledger.written).toEqual([]);
    r.start();
    r.now += 3_600_000;
    r.ledger.down = false;
    r.ledger.questions.get('OD-D998')!.question = '换过的题面';
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }, { status: 'accepted', answer: 'koine-20270115T083012Z' }, { status: 'refused', reason: 'object-mismatch' }]);
    expect(r.lines('audit').filter(l => l.what === 'later')).toHaveLength(3);
  });

  it('a command that waits is refused once its format is no longer read, and does not hold up the others', async () => {
    const r = rig();
    r.ledger.down = true;
    const [old, c] = [await r.send(await r.command()), await r.send(await r.command())];
    r.verifier.close();
    const file = path.join(r.dir, 'nonces.jsonl');
    const [first, ...rest] = r.lines('nonces');
    first.command = first.command.replace('atlas-command/1', 'atlas-command/0');
    first.digest = createHash('sha256').update(first.command).digest('hex');
    writeFileSync(file, [first, ...rest].map(l => `${JSON.stringify(l)}\n`).join(''));
    writeFileSync(path.join(r.dir, 'audit.jsonl'), '');
    r.start();
    r.ledger.down = false;
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ number: old.number, status: 'refused', reason: 'malformed' }, { digest: c.digest, status: 'accepted' }]);
  });

  it('an answer the ledger holds and the verifier did not note is accepted, not written again', async () => {
    const r = rig();
    const a = await r.answer();
    const fail: Append = (fd, text) => {
      if (text.includes('"accepted"')) throw new Error('stopped here');
      appendFileSync(fd, text);
    };
    r.append = fail;
    r.start();
    expect((await r.halted(await r.delivery(a))).code).toBe('write-failed');
    expect(r.ledger.written).toHaveLength(1);
    r.append = undefined;
    r.start();
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted', answer: 'koine-20270115T083012Z' }]);
    expect(r.ledger.written).toHaveLength(1);
  });
});

describe('withdrawals (the verifier\'s part of cases 30 to 32)', () => {
  it('takes back an advance not begun, over a restart; not twice, not one begun, not an answer, not a withdrawal', async () => {
    const r = rig();
    const c = await r.command();
    const first = await r.send(c);
    await r.verifier.delivered(first);
    const w = await r.withdrawal(c);
    expect(await r.send(w)).toMatchObject({ status: 'accepted' });
    const both = [{ digest: first.digest, status: 'withdrawn' }, { status: 'accepted' }];
    expect(await r.verifier.reports()).toMatchObject(both);
    r.start();
    expect(await r.verifier.reports()).toMatchObject(both);
    await refuses(r, await r.delivery(await r.withdrawal(c)), 'already-withdrawn');
    await refuses(r, await r.delivery(await r.withdrawal(w)), 'not-withdrawable');

    const a = await r.answer();
    await r.send(a);
    await refuses(r, await r.delivery(await r.withdrawal(a)), 'answer-stands');

    const begun = await r.command();
    const { digest } = await r.send(begun);
    r.verifier.close();
    const s = new State({ dir: r.dir, now: () => r.now });
    s.decide(digest, { status: 'handed' }); // the executor is koine/0.4/A02/T01's
    s.close();
    r.start();
    await refuses(r, await r.delivery(await r.withdrawal(begun)), 'already-started');
  });

  it('before the command: noted, and the command refused when it comes, an answer too (OD-D702)', async () => {
    const r = rig();
    const [c, a] = [await r.command(), await r.answer()];
    expect(await r.send(await r.withdrawal(c))).toMatchObject({ status: 'accepted' });
    expect(await r.send(await r.withdrawal(a))).toMatchObject({ status: 'accepted' });
    await refuses(r, await r.delivery(await r.withdrawal(c)), 'already-withdrawn');
    r.start();
    await refuses(r, await r.delivery(c), 'withdrawn');
    await refuses(r, await r.delivery(a), 'withdrawn');
    expect(r.ledger.written.map(e => e.command.kind)).toEqual(['withdraw', 'withdraw']);
  });

  it('an answer and its withdrawal at the same moment: the one that came first counts (OD-D702)', async () => {
    for (const answerFirst of [true, false]) {
      const r = rig();
      const a = await r.answer();
      const [answer, withdrawal] = [await r.delivery(a), await r.delivery(await r.withdrawal(a))];
      const got = await Promise.all((answerFirst ? [answer, withdrawal] : [withdrawal, answer]).map(d => r.receive(d)));
      expect(got).toMatchObject([{ status: 'accepted' }, { status: 'refused', reason: answerFirst ? 'answer-stands' : 'withdrawn' }]);
      expect(r.ledger.written.map(e => e.command.kind)).toEqual([answerFirst ? 'answer' : 'withdraw']);
    }
  });

  it('the one that came first counts also when both waited for the ledger, over a restart (OD-D702)', async () => {
    for (const answerFirst of [true, false]) {
      const r = rig();
      const a = await r.answer();
      const both = [a, await r.withdrawal(a)];
      r.ledger.down = true;
      for (const c of answerFirst ? both : both.reverse()) await r.send(c);
      r.start();
      r.ledger.down = false;
      await r.verifier.tick();
      await r.verifier.tick();
      expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }, { status: 'refused', reason: answerFirst ? 'answer-stands' : 'withdrawn' }]);
      expect(r.ledger.written.map(e => e.command.kind)).toEqual([answerFirst ? 'answer' : 'withdraw']);
    }
  });

  it('a command does not get past a withdrawal that came first and waits for the ledger (OD-D702)', async () => {
    for (const kind of ['answer', 'advance'] as const) {
      const r = rig();
      const c = kind === 'answer' ? await r.answer() : await r.command();
      r.ledger.down = true;
      expect(await r.send(await r.withdrawal(c))).toMatchObject({ status: 'waiting' });
      r.ledger.down = false;
      expect(await r.send(c)).toMatchObject({ status: 'waiting' });
      expect(r.ledger.written).toEqual([]);
      await r.verifier.tick();
      expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }, kind === 'answer' ? { status: 'refused', reason: 'withdrawn' } : { status: 'withdrawn' }]);
      expect(r.ledger.written.map(e => e.command.kind)).toEqual(['withdraw']);
    }
  });

  it('case 32: the Mac was away for more than 5 minutes: the withdrawal still overtakes the answer (OD-D702)', async () => {
    const r = rig();
    const a = await r.answer();
    const w = await r.withdrawal(a, { at: '2027-01-15T08:31:00Z' });
    r.now = Date.parse('2027-01-15T08:37:00Z');
    expect(await r.send(w)).toMatchObject({ status: 'accepted' });
    await refuses(r, await r.delivery(a), 'withdrawn');
    expect(r.ledger.written.map(e => e.command.kind)).toEqual(['withdraw']);
  });

  it('a withdrawal that is void, its passkey revoked while it waited, does not hold the command up', async () => {
    const second = new Passkey();
    const r = rig(p => [p.key(), second.key('k2')]);
    const c = await r.command(), w = await r.withdrawal(c);
    r.ledger.down = true;
    expect(await r.receive({ ...(await r.delivery(w)), assertion: await second.signsCommand(w) })).toMatchObject({ status: 'waiting' });
    expect(await r.send(c)).toMatchObject({ status: 'waiting' });
    r.ledger.down = false;
    saveKeys(r.dir, [r.passkey.key(), { ...second.key('k2'), revoked: AT }]);
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'voided', reason: 'key-revoked' }, { status: 'accepted' }]);
  });

  it('names a command by its whole digest and its number: a number of another moment or another digest is not its', async () => {
    const r = rig();
    const c = await r.command();
    const { digest, number } = await identify(c);
    const at = (command: string) => r.withdrawal(c, { target: { command } });
    await refuses(r, await r.delivery(await at(`${number.slice(0, -8)}00000000`)), 'object-mismatch'); // also of one that has not come
    await r.send(c);
    await refuses(r, await r.delivery(await at(`cmd-20270115T083011Z-${digest.slice(0, 8)}`)), 'object-mismatch');
    expect(await r.send(await at(number))).toMatchObject({ status: 'accepted' });
  });

  it('the command taken back has its own line in the audit, before anything of it is noted', async () => {
    const r = rig();
    const c = await r.command();
    const { digest, number } = await r.send(c);
    const written: string[] = [];
    r.append = (fd, text) => {
      const l = JSON.parse(text) as Record<string, string>;
      written.push(`${l.what ?? 'state'} ${l.status} ${l.digest === digest ? 'command' : 'withdrawal'}`);
      appendFileSync(fd, text);
    };
    r.start();
    const w = await r.send(await r.withdrawal(c));
    expect(written).toEqual(['state waiting withdrawal', 'arrival accepted withdrawal', 'later withdrawn command', 'state accepted withdrawal']);
    expect(r.last).toMatchObject({ what: 'later', digest, number, key: 'k1', status: 'withdrawn', by: w.number });
  });

  it('an answer that was refused is not one that stands', async () => {
    const r = rig();
    const a = await r.answer({}, { body: { chosen: ['没有这一项'] } });
    await refuses(r, await r.delivery(a), 'not-an-option');
    await refuses(r, await r.delivery(await r.withdrawal(a)), 'not-withdrawable');
  });
});

describe('what it keeps on disk', () => {
  it('case 20: a line that is not written stops it, for good, and nothing was done; a torn last line is cut off', async () => {
    for (const log of ['"command"', '"what"']) {
      const r = rig();
      let full = false;
      r.append = (fd, text) => {
        if (full && text.includes(log)) {
          appendFileSync(fd, text.slice(0, 40));
          throw new Error('ENOSPC: no space left on device');
        }
        appendFileSync(fd, text);
        fsyncSync(fd);
      };
      r.start();
      expect(await r.send(await r.command())).toMatchObject({ status: 'accepted' });
      full = true;
      const d = await r.delivery(await r.command({ kind: 'withdraw', target: { command: 'cmd-20270115T083000Z-00000000' }, body: {}, object: '0'.repeat(64) }));
      expect(await r.halted(d)).toMatchObject({ code: 'write-failed' });
      full = false;
      expect(await r.halted(await r.delivery(await r.command()))).toMatchObject({ code: 'write-failed' }); // a person has to look first
      r.start();
      expect(r.verifier.halt).toBeUndefined();
      expect(await r.send(await r.command())).toMatchObject({ status: 'accepted' });
      // And what was written after the cut reads back whole.
      r.start();
      expect(r.verifier.halt).toBeUndefined();
      expect(await r.verifier.reports()).toHaveLength(log === '"command"' ? 2 : 3);
    }
  });

  it('case 20: stopped between the audit\'s refusal and the status: it stays refused, whatever was put right since', async () => {
    for (const later of [false, true]) {
      const r = rig();
      const a = await r.answer();
      const q = r.ledger.questions.get('OD-D999')!;
      if (later) {
        r.ledger.down = true;
        await r.send(a);
        r.ledger.down = false;
      }
      q.question = '换过的题面';
      r.append = (fd, text) => {
        if (!text.includes('"what"') && text.includes('"refused"')) throw new Error('stopped here');
        appendFileSync(fd, text);
      };
      r.start();
      expect(later ? await r.verifier.tick() : { halt: await r.halted(await r.delivery(a)) }).toMatchObject({ halt: { code: 'write-failed' } });
      expect(r.last).toMatchObject({ what: later ? 'later' : 'arrival', key: 'k1', status: 'refused', reason: 'object-mismatch' });
      r.append = undefined;
      q.question = '先做哪一半？';
      r.start();
      await r.verifier.tick();
      expect(await r.verifier.reports()).toMatchObject([{ status: 'refused', reason: 'object-mismatch' }]);
      expect(r.lines('nonces').at(-1)).toMatchObject({ status: 'refused', reason: 'object-mismatch' });
      expect(r.ledger.written).toEqual([]);
    }
  });

  it('case 20: a refusal of one that came unsigned does not refuse, after a restart, the same command signed, which waits', async () => {
    const r = rig();
    const a = await r.answer(), d = await r.delivery(a);
    r.ledger.down = true;
    await r.receive(d);
    await r.receive({ ...d, assertion: undefined });
    expect(r.last).toMatchObject({ status: 'refused', reason: 'no-assertion' });
    r.ledger.down = false;
    r.start();
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }]);
  });

  it('a result the site takes after it has changed is not noted as taken', async () => {
    const r = rig();
    r.ledger.down = true;
    const first = await r.send(await r.command());
    r.ledger.down = false;
    await r.verifier.tick();
    await r.verifier.delivered(first);
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }]);
    r.start();
    const [now] = await r.verifier.reports() as Report[];
    await r.verifier.delivered(now);
    expect(await r.verifier.reports()).toEqual([]);
  });

  it('a later change is in the audit before its status is noted', async () => {
    const r = rig();
    r.ledger.down = true;
    await r.send(await r.command());
    r.ledger.down = false;
    const written: string[] = [];
    r.append = (fd, text) => {
      written.push((JSON.parse(text) as { what?: string }).what ?? 'state');
      appendFileSync(fd, text);
    };
    r.start();
    await r.verifier.tick();
    expect(written).toEqual(['later', 'state']);
  });

  it('once closed it does not take the state again', async () => {
    const r = rig();
    const d = await r.delivery(await r.command());
    r.verifier.close();
    for (const call of [() => r.verifier.receive(d), () => r.verifier.tick(), () => r.verifier.reports()]) await expect(call()).rejects.toThrow('the verifier is closed');
    holdLock(path.join(r.dir, 'lock')).close();
  });

  it('case 20: a file damaged before its last line stops it, and is left as it is', async () => {
    for (const name of ['nonces', 'audit'] as const) {
      const r = rig();
      for (let i = 0; i < 2; i++) await r.send(await r.command());
      r.verifier.close();
      const file = path.join(r.dir, `${name}.jsonl`);
      const text = readFileSync(file, 'utf8');
      const [first, ...rest] = text.split('\n');
      // Of a command: another text than its digest's, and its first line twice.
      const ofCommand = name === 'nonces' ? [text.replace('atlas-command', 'atlas-comment'), [first, first, ...rest].join('\n')] : [];
      for (const bad of [`x${text}`, first + rest.join('\n'), text.replace('"digest":"', '"digest":"0'), [first, '', ...rest].join('\n'), ...ofCommand]) {
        writeFileSync(file, bad);
        r.start();
        expect(r.verifier.halt).toMatchObject({ code: 'files-damaged' });
        expect((await r.halted(await r.delivery(await r.command()))).code).toBe('files-damaged');
        expect(readFileSync(file, 'utf8')).toBe(bad);
      }
    }
  });

  it('a keys.json that is not one the commands write stops it, also while it runs', async () => {
    for (const keys of ['{', '{"keys":[]}', JSON.stringify({ keys: [new Passkey().key('k2')] }), JSON.stringify({ keys: [{ ...new Passkey().key(), publicKey: 'AA' }] })]) {
      const r = rig();
      const d = await r.delivery(await r.command());
      writeFileSync(path.join(r.dir, 'keys.json'), keys);
      expect((await r.halted(d)).code, keys).toBe('files-damaged');
      r.start();
      expect(r.verifier.halt, keys).toMatchObject({ code: 'files-damaged' });
    }
  });

  it('case 20: a log cut short at the end of a line is seen where the other one tells, also of a command that was refused', async () => {
    for (const refused of [false, true]) {
      const r = rig();
      const a = await r.answer();
      if (refused) r.ledger.questions.get('OD-D999')!.question = '换过的题面';
      expect(await r.send(a)).toMatchObject({ status: refused ? 'refused' : 'accepted' });
      r.verifier.close();
      writeFileSync(path.join(r.dir, 'nonces.jsonl'), '');
      r.start();
      expect(r.verifier.halt).toMatchObject({ code: 'files-damaged' });
    }
  });

  it('case 21: a file that is gone while passkeys are registered stops it, and is not made again', async () => {
    for (const name of ['nonces.jsonl', 'audit.jsonl', 'keys.json']) {
      const r = rig();
      await r.send(await r.command());
      const file = path.join(r.dir, name);
      rmSync(file);
      expect((await r.halted(await r.delivery(await r.command()))).code).toBe('files-missing'); // while it runs
      r.start();
      expect(r.verifier.halt).toMatchObject({ code: 'files-missing' });
      expect((await r.halted(await r.delivery(await r.command()))).code).toBe('files-missing');
      expect(existsSync(file)).toBe(false);
    }
  });

  it('only one process has the state: another does not start', () => {
    const r = rig();
    expect(() => new State({ dir: r.dir, now: () => r.now })).toThrow(Locked);
    expect(() => holdLock(path.join(r.dir, 'lock'))).toThrow(Locked);
    r.verifier.close();
    holdLock(path.join(r.dir, 'lock')).close();
  });

  it('starts only on files and a directory that are its own alone', () => {
    for (const name of ['.', 'nonces.jsonl', 'audit.jsonl', 'keys.json']) {
      const r = rig();
      r.verifier.close();
      chmodSync(path.join(r.dir, name), name === '.' ? 0o750 : 0o640);
      expect(() => r.start(), name).toThrow(/mode/);
      chmodSync(path.join(r.dir, name), 0o700);
    }
    const r = rig();
    r.verifier.close();
    renameSync(path.join(r.dir, 'nonces.jsonl'), path.join(r.dir, 'elsewhere'));
    symlinkSync(path.join(r.dir, 'elsewhere'), path.join(r.dir, 'nonces.jsonl'));
    expect(() => r.start()).toThrow(/ELOOP/);
  });
});

describe('the clock', () => {
  /** A terminal that says `answers` in turn. */
  const terminal = (...answers: string[]) => {
    const said: string[] = [];
    return { said, say: (l: string) => void said.push(l), ask: async (q: string) => (said.push(q), answers.shift() ?? '') };
  };

  it('case 22: 31 seconds behind the audit stops it, also after a restart; right again it goes on by itself', async () => {
    const r = rig();
    await r.send(await r.command());
    const right = r.now;
    r.now = right - 30_000;
    expect(await r.send(await r.command())).toMatchObject({ status: 'accepted' });
    r.now = right - 31_000;
    const d = await r.delivery(await r.command());
    const [halt, lines] = [await r.halted(d), r.lines('audit').length];
    expect(halt.code).toBe('clock');
    expect(halt.message).toContain('the clock reads 2027-01-15T08:29:43.000Z and the audit\'s last moment is 2027-01-15T08:30:14.000Z');
    r.start();
    expect((await r.halted(d)).code).toBe('clock');
    expect(r.lines('audit')).toHaveLength(lines);
    r.now = right + 1000;
    expect(await r.receive(d)).toMatchObject({ status: 'accepted' });
    expect(r.verifier.halt).toBeUndefined();
  });

  it('case 22: many small steps back do not add up', async () => {
    const r = rig();
    await r.send(await r.command());
    r.now -= 20_000;
    expect(await r.send(await r.command())).toMatchObject({ status: 'accepted' });
    r.now -= 20_000;
    expect((await r.halted(await r.delivery(await r.command()))).code).toBe('clock');
  });

  it('case 22: the audit\'s moment was the wrong one: only the owner\'s yes goes past it, and it stays so', async () => {
    const r = rig();
    const right = r.now;
    const [before, refusedThen] = [await r.command(), await r.command()];
    const kept = await r.send(before);
    r.now = right + 365 * 86_400_000; // the clock is set a year ahead
    const late = await r.delivery(refusedThen);
    await refuses(r, late, 'expired');
    r.now = right + 60_000; // and set right
    const fresh = await r.delivery(await r.command());
    expect((await r.halted(fresh)).code).toBe('clock');

    const before2 = r.lines('audit');
    const no = terminal('no');
    expect(await run(['resume-clock'], r.config, no, () => r.now)).toBe(1);
    expect(no.said.join('\n')).toMatch(/2028-01-15T08:30:14\.000Z[\s\S]*2027-01-15T08:31:14\.000Z[\s\S]*behind by 31535940 seconds[\s\S]*Nothing was changed/);
    expect(r.lines('audit')).toEqual(before2);
    expect((await r.halted(fresh)).code).toBe('clock');

    expect(await run(['resume-clock'], r.config, terminal('yes'), () => r.now)).toBe(0);
    expect(r.lines('audit')).toEqual([...before2, { at: '2027-01-15T08:31:14.000Z', what: 'clock-resumed', was: '2028-01-15T08:30:14.000Z' }]);
    expect(await r.receive(fresh)).toMatchObject({ status: 'accepted' });
    r.start();
    expect(r.verifier.halt).toBeUndefined();
    expect(await r.send(await r.command())).toMatchObject({ status: 'accepted' });

    // Nothing old came back with it: the nonces are all there, and a command the wrong clock refused stays refused,
    // though it is less than 5 minutes old by the right one.
    expect(await r.send(before)).toEqual(kept);
    expect(await r.receive(late)).toMatchObject({ status: 'refused', reason: 'expired' });
    await refuses(r, await r.delivery(await r.command({ at: '2027-01-15T08:20:00Z' })), 'expired');
    // From now on the clock is measured from the owner's yes.
    r.now -= 31_000;
    expect((await r.halted(await r.delivery(await r.command()))).code).toBe('clock');
  });

  it('case 22: resume-clock passes by no other reason to stop, and does nothing while the clock is not behind', async () => {
    const r = rig();
    await r.send(await r.command());
    expect(await run(['resume-clock'], r.config, terminal('yes'), () => r.now)).toBe(1); // the verifier runs
    r.verifier.close();
    const t = terminal('yes');
    expect(await run(['resume-clock'], r.config, t, () => r.now)).toBe(1);
    expect(t.said).toEqual(['the clock is not behind the audit log: nothing to resume']);
    const audit = path.join(r.dir, 'audit.jsonl'), nonces = path.join(r.dir, 'nonces.jsonl');
    const text = readFileSync(audit, 'utf8');
    r.now -= 3_600_000;
    writeFileSync(audit, `x${text}`);
    await expect(run(['resume-clock'], r.config, terminal('yes'), () => r.now)).rejects.toMatchObject({ code: 'files-damaged' });
    writeFileSync(audit, text);
    rmSync(nonces);
    await expect(run(['resume-clock'], r.config, terminal('yes'), () => r.now)).rejects.toMatchObject({ code: 'files-missing' });
    expect(existsSync(nonces)).toBe(false);
    expect(readFileSync(audit, 'utf8')).toBe(text);
  });

  it('case 26: revoking a passkey voids what it signed and was not carried out, and what is still to come, without a restart', async () => {
    const second = new Passkey();
    const r = rig(p => [p.key(), second.key('k2')]);
    const [taken, coming] = [await r.command(), await r.command()];
    const answered = await r.send(await r.answer());
    const first = await r.send(taken);
    await r.verifier.delivered(first);
    r.ledger.down = true;
    const waiting = await r.send(await r.command());
    r.ledger.down = false;
    const d = await r.delivery(coming);
    const others = await r.command();
    expect(await r.receive({ ...(await r.delivery(others)), assertion: await second.signsCommand(others) })).toMatchObject({ status: 'accepted' });

    expect(await run(['revoke', 'k1'], r.config, terminal(), () => r.now)).toBe(0);
    await r.verifier.tick();
    await refuses(r, d, 'key-revoked');
    const reports = await r.verifier.reports() as Report[];
    expect(reports.filter(x => x.status === 'voided').map(x => [x.digest, x.reason])).toEqual([[first.digest, 'key-revoked'], [waiting.digest, 'key-revoked']]);
    expect(reports).toContainEqual(answered); // in the ledger already
    expect(r.lines('audit').filter(l => l.what === 'later')).toMatchObject([{ digest: first.digest, status: 'voided' }, { digest: waiting.digest, status: 'voided' }]);
    expect(reports.filter(x => x.status === 'accepted')).toHaveLength(2); // the answer, and the other key's
    r.start();
    expect((await r.verifier.reports() as Report[]).filter(x => x.status === 'voided')).toHaveLength(2);
  });

  it('case 26: what a revoked passkey signed is void at the next command that comes, too', async () => {
    const r = rig();
    await r.send(await r.command());
    const d = await r.delivery(await r.command());
    saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }]);
    expect(await r.receive(d)).toMatchObject({ status: 'refused', reason: 'key-revoked' });
    expect(r.lines('audit').slice(-2)).toMatchObject([{ what: 'later', status: 'voided', reason: 'key-revoked' }, { what: 'arrival', status: 'refused' }]);
  });

  it('a key revoked while the ledger was being asked is seen before the event is written', async () => {
    const r = rig();
    const a = await r.answer();
    const ask = r.ledger.question.bind(r.ledger);
    r.ledger.question = async d => {
      saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }]);
      return ask(d);
    };
    expect(await r.send(a)).toMatchObject({ status: 'voided', reason: 'key-revoked' });
    expect(r.ledger.written).toEqual([]);
  });
});

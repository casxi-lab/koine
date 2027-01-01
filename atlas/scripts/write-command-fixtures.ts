// The samples of the owner's commands (koine/0.4/A02/T00 D1; tests/fixtures/command/), all of invented content:
//
//   npm run -s command:fixtures               commands.json (one of each kind, in the order of FORMS, then the ones
//                                             that are hard to write alike) and refused.json (texts none may take)
//   npm run -s command:fixtures -- --browser  browser.json too: a passkey enrolled and used in headless Chromium
//                                             (npx playwright install chromium), whose answers are the browser's own
//
// Three programs answer them alike: the site in a browser (e2e/commands.spec.ts), the verifier (tests/command/) and
// the server (deploy/tests/test_command_samples.py). The passkey of browser.json lives in Chromium's virtual
// authenticator for the one run that writes the file and is gone with it; it is good for nothing but the tests.
// The pages of that run are answered here (`route`), so the site's names are used and nothing leaves this machine.

import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { type Command, COMMAND_FORMAT, commandText, LIMITS } from '../shared/command/command.ts';
import { base64url, enrolChallenge, fingerprint, identify, questionDigest } from '../shared/command/digest.ts';
import { commandNumber } from '../shared/command/numbers.ts';

const OUT = new URL('../tests/fixtures/command/', import.meta.url);
const write = (name: string, value: unknown) => {
  const file = fileURLToPath(new URL(name, OUT));
  writeFileSync(file, `${JSON.stringify(value, null, 1)}\n`);
  console.log(file);
};
const sha256 = (s: string | Buffer) => createHash('sha256').update(s);

const TASK = 'koine/0.4/A02/T00';
const AT = '2027-01-15T08:30:12Z';
const BRIEF = '开第 2 批：照开工记录的分批做。\n先读切片，再写代码。\n';
const QUESTION = { decision: 'OD-D999', question: '样例题：第 2 批先做哪一半？', options: ['先做服务端（推荐）', '先做页面', '两半一起'], earlier: ['koine-20270115T0815Z'] };

const samples: { name: string; command: Command }[] = [];
/** A sample: what differs from the common keys; its nonce comes from its name, so a sample stays the same when others are added. */
function sample(name: string, kind: string, rest: Pick<Command, 'target' | 'body'> & Partial<Command>): Command {
  const command: Command = { format: COMMAND_FORMAT, kind, at: AT, nonce: sha256(`nonce ${name}`).digest().subarray(0, 16).toString('base64url'), ...rest };
  samples.push({ name, command });
  return command;
}
const basis = { seq: 1234, commit: sha256('a plan').digest('hex').slice(0, 40) };
const crew = { agents: { writers: 1, reviewers: 1, verifiers: 0 }, tiers: { writers: '强', reviewers: '中' } };
const brief = sha256(BRIEF).digest('hex');
const advance = (action: string, target: Command['target'] = { task: TASK }, more = {}) => sample(`advance ${action}`, 'advance', { target, body: { action, basis, ...more }, object: brief });
const digest = (c: Command) => sha256(commandText(c)).digest('hex');
const number = (c: Command) => commandNumber(c.at, digest(c));

advance('start', undefined, crew);
const open = advance('open-batch', undefined, { batch: 2, ...crew });
advance('write-stop');
advance('close');
advance('gate', { stage: 'koine/0.4' });
advance('plan-change', { stage: 'koine/0.4' });
advance('notify');
advance('unblock');
sample('answer', 'answer', { target: { decision: QUESTION.decision }, body: { chosen: [QUESTION.options[0]], note: '样例备注' }, object: await questionDigest(QUESTION) });
sample('withdraw', 'withdraw', { target: { command: number(open) }, body: {}, object: digest(open) });
sample('pause', 'pause', { target: { task: TASK }, body: {} });
sample('resume', 'resume', { target: { task: TASK }, body: {} });
const dispatch = sample('dispatch', 'dispatch', { account: 2, target: { task: TASK }, body: { workspace: 'calculator', level: 'P1', model: 'opus', effort: 'high', admission: 'override' }, object: brief });
sample('stop', 'stop', { target: { session: '0a1b2c3d' }, body: {} });
sample('restart', 'restart', { target: { session: '0a1b2c3d' }, body: {} });
sample('message', 'message', { target: { session: '0a1b2c3d' }, body: { text: '先看第 3 节。' } });
sample('permission', 'permission', { target: { session: '0a1b2c3d', request: 'abcde' }, body: { decision: 'allow' }, object: sha256('a request').digest('hex') });
sample('handoff', 'handoff', { account: 3, target: { stage: 'koine/0.4', session: '0a1b2c3d' }, body: {} });
sample('release', 'release', { target: { command: number(dispatch) }, body: {}, object: digest(dispatch) });
sample('set', 'set', { target: { project: 'koine' }, body: { level: 'P1', weight: 2 } });
const kinds = samples.length;

const message = (name: string, text: string) => sample(name, 'message', { target: { session: '0a1b2c3d' }, body: { text } });
message('edge: 中文 and other scripts', '第 2 批：継続、계속、éa\u0301 不合并');
message('edge: emoji and characters above U+FFFF', '🚀👩‍👩‍👧‍👦 𝄞 𠮷');
message('edge: quotes and backslashes', '"引" \'q\' \\ \\n \\u0041 </script>');
message('edge: line breaks and a tab', '一\n二\n\n\t三');
message('edge: U+2028, U+2029, a zero-width and a bidirectional mark', '一\u2028二\u2029三\u200b四\u202e五');
const longest = message('edge: a text up to the limit', '长');
const room = LIMITS.command - Buffer.byteLength(commandText(longest)) + 3;
longest.body.text = '长'.repeat(Math.floor(room / 3)) + 'x'.repeat(room % 3);
sample('edge: an answer in its own words, the longest', 'answer', { target: { decision: QUESTION.decision }, body: { chosen: [], own: '自'.repeat(1000), note: '备'.repeat(1000) }, object: await questionDigest(QUESTION) });

const rows = samples.map(({ name, command }) => ({ name, command, text: commandText(command), sha256: digest(command), number: number(command) }));
write('commands.json', { brief: BRIEF, question: QUESTION, kinds, samples: rows });

// Texts no side takes: each is a sample's text changed in one place.
const text = (name: string) => rows.find(r => r.name === name)!.text;
const set = text('set'), msg = text('message'), start = text('advance start');
const nonce = rows[0].command.nonce;
const swap = (s: string, a: string, b: string) => {
  if (!s.includes(a)) throw new Error(`${a} is not in ${s}`);
  return s.replace(a, b);
};
write('refused.json', [
  { case: 3, name: 'a decimal', text: swap(set, '"weight":2', '"weight":2.5') },
  { case: 3, name: 'an integer beyond ±2^53', text: swap(set, '"weight":2', '"weight":9007199254740993') },
  { case: 3, name: 'an unpaired surrogate, escaped', text: swap(msg, '先看', '\\ud800') },
  { case: 3, name: 'an unpaired surrogate, as it is', text: swap(msg, '先看', '\ud800') },
  { case: 3, name: 'a duplicate key', text: swap(set, '"weight":2', '"weight":1,"weight":2') },
  { case: 15, name: 'another order of the keys', text: swap(swap(set, '"level":"P1",', ''), '"weight":2', '"weight":2,"level":"P1"') },
  { case: 15, name: 'a space', text: swap(set, '"weight":2', '"weight": 2') },
  { case: 15, name: 'a line break at the end', text: `${set}\n` },
  { case: 15, name: 'an exponent', text: swap(set, '"weight":2', '"weight":2e0') },
  { case: 15, name: 'an escape that is not needed', text: swap(set, '"koine"', '"\\u006boine"') },
  { case: 15, name: 'a key too many', text: swap(set, '"weight":2', '"weight":2,"why":"x"') },
  { case: 15, name: 'a key too many at the top', text: swap(set, '"target"', '"tag":"x","target"') },
  { case: 15, name: 'a nonce with padding', text: swap(start, nonce, `${nonce}==`) },
  // 16 bytes leave four spare bits in the last character: the next character of the alphabet has the same bytes.
  { case: 15, name: 'a nonce with spare bits', text: swap(start, nonce, nonce.slice(0, -1) + { A: 'B', Q: 'R', g: 'h', w: 'x' }[nonce.at(-1)!]) },
  { case: 15, name: 'the format before', text: swap(set, COMMAND_FORMAT, 'atlas-command/0') },
]);

if (process.argv.includes('--browser')) {
  const ORIGIN = 'https://atlas.lab.erthoaers.com', RP = 'erthoaers.com';
  const random = sha256('a random text').digest('base64url');
  const command = rows.find(r => r.name === 'advance start')!;
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    await context.route('**/*', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>samples</title>' }));
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('WebAuthn.enable');
    const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
      protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, defaultBackupEligibility: true, defaultBackupState: true,
    } });
    await page.goto(`${ORIGIN}/commands`);
    // In the page, as text: it is a browser's code in a file of Node's.
    const inPage = async (call: string) => {
      const answer = await page.evaluate(`${call}.then(c => {
        const bytes = b => [...new Uint8Array(b)], r = c.response;
        return { id: c.id, clientDataJSON: bytes(r.clientDataJSON), ...(r.attestationObject
          ? { attestationObject: bytes(r.attestationObject), spki: bytes(r.getPublicKey()) } : { authenticatorData: bytes(r.authenticatorData), signature: bytes(r.signature) }) };
      })`) as Record<string, string | number[]>;
      return Object.fromEntries(Object.entries(answer).map(([k, v]) => [k, typeof v === 'string' ? v : base64url(Uint8Array.from(v))]));
    };
    const bytes = (b: Uint8Array) => `new Uint8Array([${b.join()}])`;
    const { spki, ...answer } = await inPage(`navigator.credentials.create({ publicKey: {
      rp: { id: '${RP}', name: 'atlas' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'owner', displayName: 'owner' }, challenge: ${bytes(await enrolChallenge('create', random))},
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }], attestation: 'none', authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    } })`);
    const get = (challenge: Uint8Array) => inPage(`navigator.credentials.get({ publicKey: { rpId: '${RP}', challenge: ${bytes(challenge)}, userVerification: 'required' } })`);
    const spoilt = async (bits: { isBadUV?: boolean; isBadUP?: boolean }) => {
      await cdp.send('WebAuthn.setResponseOverrideBits', { authenticatorId, ...bits });
      return get((await identify(command.command)).challenge);
    };
    write('browser.json', {
      about: 'Written by scripts/write-command-fixtures.ts --browser: answers of headless Chromium\'s virtual authenticator, for a passkey that exists nowhere else. For tests only.',
      origin: ORIGIN, rpId: RP, random,
      enrolment: JSON.stringify({ format: 'atlas-enrol/1', ...answer, tried: await get(await enrolChallenge('try', random)) }),
      spki, fingerprint: await fingerprint(new Uint8Array(Buffer.from(spki, 'base64url'))),
      command: command.text,
      signed: await spoilt({}),
      withoutUserVerification: await spoilt({ isBadUV: true }),
      withoutUserPresence: await spoilt({ isBadUV: false, isBadUP: true }),
    });
  } finally {
    await browser.close();
  }
}

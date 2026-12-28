// The verifier's local commands (koine/0.4/A02/T00; design row 19), run in a terminal by the owner as the verifier's
// user, never by a session (ADR-0072 decision 9): `node <verifier.mjs> --config <file> <command>`.
//
//   keys              the registered passkeys
//   enrol <label>     register one: gives a random text, takes the page's answer, and has the owner type the
//                     fingerprint the page shows. It does not show its own before that, nor ask whether two are the
//                     same: a program of the owner's may write to his terminal, or paste what draws there, and he
//                     would compare what it drew. The number he types with it was not known when he pasted
//   revoke <key>      revoke one (`k1`): the running verifier sees it at its next command or round, and voids what
//                     that key signed and was not carried out
//   resume-clock      when the verifier stopped because the clock is behind the audit's last moment, and it is the
//                     clock that is right now: shows both, asks, and has the clock measured from now on
//
// The verifier may be running: `keys.json` is its own to read only, so the first three do not disturb it; the last
// takes the state itself, which the verifier has let go while it is stopped for its clock. A state that is not whole
// does not open here either, so no other reason to stop is passed by.

import { randomBytes, randomInt } from 'node:crypto';
import path from 'node:path';
import { checkPrivateDir } from '../ledger/agent/secrets.ts';
import { bytesOf, Refused } from './assertion.ts';
import type { Config } from './config.ts';
import { checkEnrolment, ENROL_MS } from './enrol.ts';
import { fingerprintOf, readKeys, saveKeys } from './keys.ts';
import { CLOCK_SLACK, createLogs, holdLock, Locked, State } from './state.ts';
import type { Terminal } from './terminal.ts';

const USAGE = 'usage: node <verifier.mjs> --config <file> keys | enrol <label> | revoke <key> | resume-clock | start';

/** Runs one command; its exit status. */
export async function run(argv: readonly string[], config: Config, t: Terminal, now: () => number = Date.now): Promise<number> {
  const [command, arg] = argv;
  if (argv.length !== (command === 'enrol' || command === 'revoke' ? 2 : 1)) return usage(t);
  checkPrivateDir(config.state, 'the state directory');
  switch (command) {
    case 'keys': {
      const keys = readKeys(config.state) ?? [];
      if (keys.length === 0) t.say('no passkey is registered');
      for (const k of keys) t.say(`${k.name}  ${await fingerprintOf(bytesOf(k.publicKey)!)}  added ${k.added}${k.revoked ? `  revoked ${k.revoked}` : ''}  ${k.label}`);
      return 0;
    }
    case 'enrol':
    case 'revoke': {
      const lock = holdLock(path.join(config.state, 'keys.lock'));
      try {
        return await (command === 'enrol' ? enrol(arg, config, t, now) : revoke(arg, config, t, now));
      } finally {
        lock.close();
      }
    }
    case 'resume-clock':
      return resumeClock(config, t, now);
    default:
      return usage(t);
  }
}

export function usage(t: Terminal): number {
  t.say(USAGE);
  return 2;
}

/** How often the fingerprint may be typed: a slip in 16 characters is not to cost a passkey made anew, and three guesses of the number are three in 9000. */
const TRIES = 3;

const iso = (ms: number) => new Date(ms).toISOString();

async function enrol(label: string, config: Config, t: Terminal, now: () => number): Promise<number> {
  if (/[\p{C}\p{Zl}\p{Zp}]/u.test(label)) {
    t.say('the name holds a control character. Nothing was registered.');
    return 1;
  }
  let keys = readKeys(config.state);
  if (!keys) {
    createLogs(config.state);
    keys = [];
  }
  const random = randomBytes(32).toString('base64url');
  const issued = now();
  t.say(`On ${config.enrolOrigin}, give the page this text (good until ${iso(issued + ENROL_MS)}):`);
  t.say(random);
  const text = await t.ask('Paste the text the page gives, then press Enter (it is not shown): ', 'pasted');
  let checked;
  try {
    checked = await checkEnrolment({ text, random, issued, now: now(), keys, config });
  } catch (e) {
    if (!(e instanceof Refused)) throw e;
    // The words may hold some of the pasted text: nothing of it but plain characters goes to the terminal.
    t.say(`refused: ${e.reason}${e.message ? ` (${e.message.replace(/[^\x20-\x7e]/g, '?')})` : ''}. Nothing was registered.`);
    return 1;
  }
  const number = String(randomInt(1000, 10_000));
  t.say('The web page shows the fingerprint of the passkey, 16 characters. Type what is there, and no fingerprint that appears in this terminal.');
  for (let left = TRIES; ;) {
    const typed = (await t.ask(`Type by hand ${number}, a space, and the fingerprint on the web page: `, 'typed')).replace(/\s/g, '').toLowerCase();
    if (typed === number + checked.fingerprint) break;
    left -= 1;
    t.say(typed.slice(0, 4) !== number ? `the answer does not begin with ${number}.` : 'that is not the fingerprint of the passkey in the pasted text: a slip in typing, or the text was changed on its way.');
    if (left === 0) {
      t.say('Nothing was registered. If you typed what the web page shows, a program on this Mac changed the text: find it before you run this again. After mere slips, start again: with a new text, and a new passkey on the page.');
      return 1;
    }
  }
  const name = `k${keys.length + 1}`;
  saveKeys(config.state, [...keys, { name, ...checked.key, label, added: iso(now()) }]);
  t.say(`registered as ${name}, fingerprint ${checked.fingerprint}`);
  return 0;
}

async function revoke(name: string, config: Config, t: Terminal, now: () => number): Promise<number> {
  const keys = readKeys(config.state) ?? [];
  const key = keys.find(k => k.name === name && k.revoked === undefined);
  if (!key) {
    t.say(`no passkey ${name} is in use`);
    return 1;
  }
  saveKeys(config.state, keys.map(k => (k === key ? { ...k, revoked: iso(now()) } : k)));
  t.say(`${name} (${key.label}) is revoked; what it signed and was not carried out is void`);
  return 0;
}

async function resumeClock(config: Config, t: Terminal, now: () => number): Promise<number> {
  let state: State;
  try {
    state = new State({ dir: config.state, now });
  } catch (e) {
    if (!(e instanceof Locked)) throw e;
    t.say('the verifier holds its state, so it is not stopped for its clock (if it says it is, run this again)');
    return 1;
  }
  try {
    const at = now(), latest = state.latest;
    if (latest === undefined || at >= latest - CLOCK_SLACK) {
      t.say('the clock is not behind the audit log: nothing to resume');
      return 1;
    }
    t.say(`last moment in the audit log: ${iso(latest)}`);
    t.say(`this Mac's clock now:         ${iso(at)}`);
    t.say(`the clock is behind by ${Math.round((latest - at) / 1000)} seconds`);
    t.say('Compare the clock with another one first. If the clock is wrong, set it right instead: the verifier then goes on by itself.');
    if ((await t.ask('Is the clock right now, and was the last moment in the log wrong? Type yes to go on from this clock: ', 'typed')) !== 'yes') {
      t.say('Nothing was changed.');
      return 1;
    }
    state.resumeClock();
    t.say('noted in the audit log; the verifier goes on at its next round');
    return 0;
  } finally {
    state.close();
  }
}

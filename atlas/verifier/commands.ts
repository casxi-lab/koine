// The verifier's local commands (koine/0.4/A02/T00; design row 19), run in a terminal by the owner as the verifier's
// user, never by a session (ADR-0072 decision 9): `node <verifier.mjs> --config <file> <command>`.
//
//   keys              the registered passkeys
//   status [--json]   what a session reads, and the owner looks at, before writing to the ledger is allowed (deploy/README.md,
//                     The verifier): the passkeys and what was signed so far. Its exit status says how it stands (`Stands`)
//   enrol <label>     register one: gives a random text, takes the page's answer, and has the owner type the
//                     fingerprint the page shows. It does not show its own before that, nor ask whether two are the
//                     same: a program of the owner's may write to his terminal, or paste what draws there, and he
//                     would compare what it drew. The number he types with it was not known when he pasted
//   revoke <key>      revoke one (`k1`): the running verifier sees it at its next command or round, and voids what
//                     that key signed and was not carried out
//   resume-clock      when the verifier stopped because the clock is behind the audit's last moment, and it is the
//                     clock that is right now: shows both, asks, and has the clock measured from now on
//   recover           when the verifier's files are gone, damaged or an old copy (recover.ts): makes them anew from the
//                     ledger, and asks of each passkey whether it is kept. While one is not finished no other command runs
//   push-key [--replace]  the key pair by which the push services know the verifier (pushes.ts): makes it, unless there is one, and
//                     shows the public half. Anew, each phone has to turn its notifications on once more
//
// The verifier may be running: `keys.json` is its own to read only, and `status` writes nothing, so they do not disturb it; `resume-clock`
// takes the state itself, which the verifier has let go while it is stopped for its clock. A state that is not whole
// does not open to it either, so no other reason to stop is passed by. `recover` takes the state too, and is for the others.

import { randomBytes, randomInt } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { checkPrivateDir } from '../ledger/agent/secrets.ts';
import { HERE } from '../shared/command/reasons.ts';
import type { StageName } from '../shared/command/stages.ts';
import { bytesOf, Refused } from './assertion.ts';
import type { Config } from './config.ts';
import { checkEnrolment, ENROL_MS } from './enrol.ts';
import { fingerprintOf, isKey, readKeys, saveKeys } from './keys.ts';
import { AgentLedger } from './ledger.ts';
import type { Next } from './next.ts';
import { makeKeys } from './pushes.ts';
import { recover } from './recover.ts';
import { CLOCK_SLACK, createLogs, type Entry, holdLock, isRecovering, Locked, lookAt, stageSaid, State } from './state.ts';
import type { Terminal } from './terminal.ts';

const USAGE = 'usage: node <verifier.mjs> --config <file> keys | status [--json] | enrol <label> | revoke <key> | resume-clock | recover | push-key [--replace] | start';

/** Runs one command; its exit status. `next`: by which it says what is to be typed after it. */
export async function run(argv: readonly string[], config: Config, t: Terminal, now: () => number = Date.now, next?: Next): Promise<number> {
  const [command, arg] = argv;
  const json = command === 'status' && arg === '--json', replace = command === 'push-key' && arg === '--replace';
  if (argv.length !== (command === 'enrol' || command === 'revoke' || json || replace ? 2 : 1)) return usage(t);
  // `recover` says itself, in the owner's language, that there is none.
  if (command !== 'recover' || existsSync(config.state)) checkPrivateDir(config.state, 'the state directory');
  if (command !== 'recover' && isRecovering(config.state)) {
    t.say('恢复还没有做完。先把 recover 做完，再用别的命令。');
    if (next) t.say(next.run('recover'));
    return 1;
  }
  switch (command) {
    case 'keys': {
      const keys = readKeys(config.state) ?? [];
      if (keys.length === 0) t.say('no passkey is registered');
      for (const k of keys) t.say(isKey(k) ? `${k.name}  ${await fingerprintOf(bytesOf(k.publicKey)!)}  added ${k.added}${k.revoked ? `  revoked ${k.revoked}` : ''}  ${k.label}` : `${k.name}  its registration was lost  revoked ${k.revoked}`);
      return 0;
    }
    case 'status':
      return status(config, t, json);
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
    case 'recover':
      return recover(config, t, now, config.ledger === undefined ? undefined : new AgentLedger(config.ledger), next);
    case 'push-key': {
      const { publicKey, isNew } = makeKeys(config.state, replace);
      t.say(`${isNew ? 'made' : 'there is one already, and it stays'}: ${publicKey}`);
      return 0;
    }
    default:
      return usage(t);
  }
}

export function usage(t: Terminal): number {
  t.say(USAGE);
  return 2;
}

/** How it stands before writing to the ledger is allowed, and the exit status `status` has then; 1 is an error, 2 the usage. */
const Stands = { ready: 0, 'no-passkey': 3, 'no-trial': 4, other: 5 } as const;
const KIND: Record<string, string> = { advance: '推进', answer: '回答', withdraw: '撤销', dispatch: '开工', message: '消息', pause: '先停一下', resume: '继续', stop: '停止会话', restart: '重启会话' };
const STATUS: Record<string, string> = { tried: '试签：签名有效', withdrawn: '撤掉了', waiting: '还没有写进台账', accepted: '已接受', handed: '已交给执行者', voided: '作废', refused: '拒绝' };
const STAGE: Record<StageName, string> = {
  queued: '排队', given: '已交给调度程序', delivered: '送到了', done: '照做了', 'not-followed': '没有照做，或没有做完', 'no-report': '没有回报', merged: '并进了别的回合',
  'not-done': '没有做', unknown: '不知道做没做', relayed: '由你转交', counted: '算用过',
};
const SAYS: Record<keyof typeof Stands, string> = {
  ready: '都好：有通行密钥，签的都是试签的，还没有写过台账。', 'no-passkey': '没有在用的通行密钥。', 'no-trial': '还没有签过，或者签的都被拒绝、作废了。',
  other: '不都是试签的：上面有别的结果的，或者已经写过台账了。',
};
const why = (...of: (string | undefined)[]): string => (of[0] === undefined ? '' : `（${of.filter(Boolean).join(' ')}）`);
/** What is said of a result: of a command void on this Mac alone, that the ledger does not say so. */
const resultOf = ({ status, reason, stage }: Pick<Entry, 'status' | 'reason' | 'stage'>): string =>
  (reason === HERE ? '只在这台 Mac 上作废：签它的通行密钥吊销了，看不出它做没做。没做的别照它做；要做，换一把再签。' : `${STATUS[status]}${why(reason)}${stage === undefined ? '' : `，${STAGE[stage.at]}${why(stage.reason, stage.detail)}`}`);

async function status(config: Config, t: Terminal, json: boolean): Promise<number> {
  const { entries, writes } = lookAt(config.state);
  const keys = await Promise.all((readKeys(config.state) ?? []).map(async ({ name, publicKey, added, revoked, label }) => ({ name, fingerprint: publicKey && (await fingerprintOf(bytesOf(publicKey)!)), added, revoked, label })));
  const commands = [...entries.values()].map(({ number, kind, status, reason, stage }) => ({ number, kind, status, reason, stage: stage && stageSaid(stage) }));
  const signed = commands.filter(c => c.kind !== 'withdraw').length, withdrawn = commands.filter(c => c.status === 'withdrawn').length;
  // A slip that was refused (taken back twice, or 5 minutes late), and what a passkey signed that was revoked since, stay in
  // the files, and are no result of a trial.
  const tried = commands.filter(c => c.status !== 'refused' && c.status !== 'voided');
  const stands = keys.every(k => k.revoked !== undefined) ? 'no-passkey' : writes !== undefined || tried.some(c => c.status !== 'tried' && c.status !== 'withdrawn') ? 'other' : tried.length === 0 ? 'no-trial' : 'ready';
  const since = writes === undefined ? undefined : iso(writes);
  if (json) {
    // Without the names the owner gave them: those are for him alone (keys.ts).
    t.say(JSON.stringify({ stands, keys: keys.map(({ label: _, ...k }) => k), signed, withdrawn, commands, writes: since }));
    return Stands[stands];
  }
  const local = (at: string) => new Date(at).toLocaleString('sv-SE');
  t.say(`通行密钥 ${keys.length} 把：`);
  for (const k of keys) t.say(k.fingerprint === undefined ? `  ${k.name}  登记找不到了，算已经吊销` : `  ${k.name}  ${k.fingerprint.match(/.{4}/g)!.join(' ')}  ${local(k.added!)} 登记${k.revoked === undefined ? '' : `，${local(k.revoked)} 吊销了`}  ${k.label}`);
  t.say(`签过 ${signed} 条，撤掉 ${withdrawn} 条：`);
  for (const c of commands) t.say(`  ${c.number}  ${KIND[c.kind] ?? c.kind}  ${resultOf(c)}`);
  t.say(since === undefined ? '签的命令不写进台账。' : `从 ${local(since)} 起写进台账。`);
  t.say(SAYS[stands]);
  return Stands[stands];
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

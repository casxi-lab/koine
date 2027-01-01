// The other side of the isolation test (deploy/verifier/isolation.sh; koine/0.4/A02/T00 D5): what puts something into the
// three files of a verifier that runs as a system user of its own. It plays the owner, with a passkey made of software
// that is registered by the installed bundle's own `enrol`, and then the site, which hands the running verifier one
// signed command and takes what it says of it. It runs as the verifier's user, and ends when the verifier has asked
// again after that: then nothing more is written.
//
//   node <verifier-isolation.mjs> <verifier.mjs> <config.json>
//
// On a Mac of its own it does two things more (ci/verifier-mac.sh; koine/0.4/A02/T02, cases 21 and 22). `--answer` writes the lines that
// `nonces.jsonl` has of an answer that was accepted, for there is no ledger to ask: 照做, to OD-D999. `--session` has the launcher open a
// session and say a message in it, as the verifier would of commands that it had accepted: to its user the launcher looks at no signature.
//
//   node <verifier-isolation.mjs> --answer
//   node <verifier-isolation.mjs> --session <the launcher's socket> <peercred.node>

import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { json } from 'node:stream/consumers';
import { setTimeout as sleep } from 'node:timers/promises';
import { machineMs } from '../ledger/agent/clock.ts';
import { loadPeercred } from '../ledger/agent/socket.ts';
import type { Command } from '../shared/command/command.ts';
import { briefDigest, fingerprint, identify, questionDigest } from '../shared/command/digest.ts';
import { signedAnswerNumber } from '../shared/command/numbers.ts';
import { readConfig } from './config.ts';
import { LauncherSocket, TAKE_MS } from './launcher.ts';
import { serverOf } from './loop.ts';
import { Passkey } from './tests/passkey.ts';
import { Unavailable } from './verifier.ts';

/** For the whole: the verifier asks again after 30 seconds at most, while the site is not there. */
const AT_MOST = 60_000;
const BRIEF = 'isolation test\n';

/** Register the passkey as the owner does: paste the page's text, type the number and the fingerprint. */
async function enrol(program: string, config: string, passkey: Passkey): Promise<void> {
  const child = spawn(process.execPath, [program, '--config', config, 'enrol', 'isolation test'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const ended = once(child, 'close');
  let said = '';
  child.stdout.on('data', (b: Buffer) => (said += b.toString('utf8')));
  const until = async (re: RegExp): Promise<string> => {
    for (;;) {
      const m = re.exec(said);
      if (m) return m[1]!;
      if (child.exitCode !== null) throw new Error(`enrol ended first: ${said}`);
      await Promise.race([once(child.stdout, 'data'), ended]);
    }
  };
  child.stdin.write(`${await passkey.enrols(await until(/^([\w-]{43})$/m))}\n`);
  child.stdin.end(`${await until(/Type by hand (\d{4}),/)} ${await fingerprint(passkey.spki)}\n`);
  await ended;
  if (child.exitCode !== 0) throw new Error(`enrol: ${said}`);
}

const command = (kind: string, more: Partial<Command>): Command =>
  ({ format: 'atlas-command/1', kind, at: `${new Date().toISOString().slice(0, 19)}Z`, nonce: randomBytes(16).toString('base64url'), ...more }) as Command;

async function answer(): Promise<void> {
  const question = { decision: 'OD-D999', question: '照做吗？', options: ['照做', '不做'], earlier: [] };
  const c = command('answer', { target: { decision: question.decision }, body: { chosen: ['照做'] }, object: await questionDigest(question) }), { text, digest, number } = await identify(c);
  const at = new Date().toISOString(), given = signedAnswerNumber('koine', c.at);
  const lines = [{ digest, number, kind: c.kind, nonce: c.nonce, object: c.object, key: 'k1', command: text, status: 'waiting' }, { digest, takes: given }, { digest, status: 'accepted', answer: given }];
  console.log(lines.map(l => JSON.stringify({ at, ...l })).join('\n'));
}

async function session(socket: string, native: string): Promise<void> {
  const launcher = new LauncherSocket(socket, { readPeer: loadPeercred(native), log: console.error });
  /** Hand it over until the launcher has it, and say what came of it, and in which session. */
  const carry = async (c: Command, brief?: string): Promise<string | undefined> => {
    const { text, digest, number } = await identify(c);
    for (;; await sleep(500)) {
      try {
        const { process, sessions, commands: { [digest]: now } } = await launcher.sync({ tasks: {}, done: [], commands: [digest] });
        if (now.state === 'none' || now.state === 'not-sent') await launcher.do({ command: text, ...(brief !== undefined && { brief }), until: machineMs() + TAKE_MS, process });
        else if (!['received', 'sending', 'delivered'].includes(now.state)) {
          console.log(`${number} ${c.kind}: ${[now.state, now.reason, now.detail].filter(Boolean).join(' ')}`);
          return sessions[0]?.session;
        }
      } catch (e) {
        if (!(e instanceof Unavailable)) throw e;
      }
    }
  };
  const id = await carry(command('dispatch', { target: { task: 'koine/0.4/A02/T02' }, account: 1, body: { workspace: 'shared' }, object: await briefDigest(BRIEF) }), BRIEF);
  if (id === undefined) throw new Error('there is no session');
  await carry(command('message', { target: { session: id }, body: { text: BRIEF.trim() } }));
}

async function main(): Promise<void> {
  const [program, file, native] = process.argv.slice(2);
  if (program === '--answer') return answer();
  if (program === '--session' && file && native) return session(file, native);
  if (!program || !file) throw new Error('usage: node <verifier-isolation.mjs> <verifier.mjs> <config.json>');
  const { server: address, token } = serverOf(readConfig(file));
  const passkey = new Passkey();
  const tried = command('advance', { target: { task: 'koine/0.4/A02/T00' }, body: { action: 'close', basis: { seq: 1, commit: '0'.repeat(40) } }, object: await briefDigest(BRIEF) });
  const { text, digest, number } = await identify(tried);

  let registered = () => {}, status: string | undefined;
  const ready = new Promise<void>(r => (registered = r));
  const done = new Promise<void>((resolve, reject) => {
    const site = createServer((req, res) => {
      const answer = async () => {
        const said = (await json(req)) as { keys: string[]; results: { digest: string; status: string }[] };
        if (req.headers.authorization !== `Bearer ${token}`) throw new Error('the verifier came without its token');
        await ready;
        if (status !== undefined) return resolve();
        status = said.results.find(r => r.digest === digest)?.status;
        const commands = status === undefined && said.keys.includes(passkey.id) ? [{ command: text, assertion: await passkey.signsCommand(tried), brief: BRIEF }] : [];
        res.setHeader('content-type', 'application/json').end(JSON.stringify({ commands }));
      };
      answer().catch(reject);
    });
    site.on('error', reject).listen(Number(new URL(address).port), '127.0.0.1');
  });
  await enrol(program, file, passkey);
  registered();
  await done;
  console.log(`registered k1, and signed ${number}: ${status}`);
}

setTimeout(() => {
  console.error('isolation: the verifier did not take the command in time');
  process.exit(1);
}, AT_MOST).unref();
main().then(() => process.exit(0), e => {
  console.error(`isolation: ${(e as Error).message}`);
  process.exit(1);
});

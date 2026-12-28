// The other side of the isolation test (deploy/verifier/isolation.sh; koine/0.4/A02/T00 D5): what puts something into the
// three files of a verifier that runs as a system user of its own. It plays the owner, with a passkey made of software
// that is registered by the installed bundle's own `enrol`, and then the site, which hands the running verifier one
// signed command and takes what it says of it. It runs as the verifier's user, and ends when the verifier has asked
// again after that: then nothing more is written.
//
//   node <verifier-isolation.mjs> <verifier.mjs> <config.json>

import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { json } from 'node:stream/consumers';
import type { Command } from '../shared/command/command.ts';
import { briefDigest, fingerprint, identify } from '../shared/command/digest.ts';
import { readConfig } from './config.ts';
import { serverOf } from './loop.ts';
import { Passkey } from './tests/passkey.ts';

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

async function main(): Promise<void> {
  const [program, file] = process.argv.slice(2);
  if (!program || !file) throw new Error('usage: node <verifier-isolation.mjs> <verifier.mjs> <config.json>');
  const { server: address, token } = serverOf(readConfig(file));
  const passkey = new Passkey();
  const command: Command = {
    format: 'atlas-command/1', kind: 'advance', at: `${new Date().toISOString().slice(0, 19)}Z`, nonce: randomBytes(16).toString('base64url'),
    target: { task: 'koine/0.4/A02/T00' }, body: { action: 'close', basis: { seq: 1, commit: '0'.repeat(40) } }, object: await briefDigest(BRIEF),
  };
  const { text, digest, number } = await identify(command);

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
        const commands = status === undefined && said.keys.includes(passkey.id) ? [{ command: text, assertion: await passkey.signsCommand(command), brief: BRIEF }] : [];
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

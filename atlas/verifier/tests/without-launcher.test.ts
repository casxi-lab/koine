// A verifier whose config names no launcher (koine/0.4/A02/T01, case 39): it judges every kind of command, keeps and tells what became
// of each as it did before there was one. `without-launcher.json` is what the verifier of koine@16ecafcd8 did here, field for field;
// WRITE_SAMPLE=1 writes it anew, for a change that is meant.

import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';
import type { Command } from '../../shared/command/command.ts';
import { identify } from '../../shared/command/digest.ts';
import { saveKeys } from '../keys.ts';
import { fetchCommands } from '../loop.ts';
import { AT, removeDirs, Rig } from './rig.ts';

const SAMPLE = fileURLToPath(new URL('without-launcher.json', import.meta.url));
const { brief, samples } = JSON.parse(readFileSync(new URL('../../tests/fixtures/command/commands.json', import.meta.url), 'utf8')) as { brief: string; samples: { name: string; command: Command }[] };

afterEach(removeDirs);

it('case 39: without a launcher, what is judged, kept and told is what it was before there was one', async () => {
  const r = new Rig(), seen: unknown[] = [];
  const nonce = (n: number) => Buffer.alloc(16, n).toString('base64url');
  const note = async (what: string, said: unknown = null, of = r) => seen.push({ what, said, reports: await of.verifier.reports(), holds: await of.verifier.holds() });
  /** One of every kind and action, as the page may send it. */
  const all = async (to: Rig) => {
    const out: unknown[] = [];
    for (const { name, command } of samples) {
      if (command.kind === 'answer' || command.kind === 'withdraw') continue;
      const text = ['advance', 'dispatch'].includes(command.kind) ? { brief } : {};
      out.push({ name, ...(await to.receive({ ...(await to.delivery({ ...command, at: AT })), ...text })) });
    }
    return out;
  };

  const trial = new Rig(undefined, true);
  await note('one of every kind, of a trial', await all(trial), trial);
  await note('one of every kind', await all(r));
  const close = await r.command({ nonce: nonce(1) }), again = await r.command({ nonce: nonce(2) }), start = await r.command({ nonce: nonce(3) });
  await note('two for one task', [await r.send(close), await r.send(again)]);
  await note('an answer', await r.send(await r.answer({}, { nonce: nonce(4) })));
  await note('a withdrawal', await r.send(await r.withdrawal(close, { nonce: nonce(5) })));
  r.ledger.down = true;
  await note('the ledger is away', [await r.send(start), await r.verifier.tick()]);
  r.ledger.down = false;
  r.ledger.became.set((await identify(again)).number, 'used');
  await r.verifier.tick();
  await note('it is back, and one was used');

  // What the site is sent, by the loop itself.
  const bodies: unknown[] = [];
  const site = createServer((req, res) => {
    let text = '';
    req.setEncoding('utf8').on('data', x => (text += x)).on('end', () => {
      bodies.push(JSON.parse(text));
      if (bodies.length === 1) setTimeout(() => res.end('{"commands":[]}'), 1100);
    });
  });
  await new Promise<void>(resolve => site.listen(0, '127.0.0.1', resolve));
  const end = new AbortController();
  const done = fetchCommands({ verifier: r.verifier, server: `http://127.0.0.1:${(site.address() as AddressInfo).port}`, token: 't'.repeat(40), log: () => undefined }, end.signal);
  await vi.waitFor(() => expect(bodies).toHaveLength(2), { timeout: 10_000 });
  end.abort();
  await done;
  site.closeAllConnections();
  site.close();

  saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }]);
  await r.verifier.tick();
  await note('its passkey is revoked');
  r.start();
  await note('started again');

  // The passkey is another each time, and the audit's lines hold its signatures.
  const kept = r.lines('audit').map(({ assertion: _, ...l }) => l);
  const did = JSON.parse(JSON.stringify({ seen, bodies, nonces: r.lines('nonces'), audit: kept, log: r.log }).replaceAll(r.passkey.id, 'PASSKEY').replaceAll(trial.passkey.id, 'PASSKEY')) as Record<string, unknown[]>;
  // A line for each thing that was said or written.
  if (process.env.WRITE_SAMPLE) writeFileSync(SAMPLE, `{\n${Object.entries(did).map(([k, v]) => `"${k}": [\n${v.map(x => JSON.stringify(x)).join(',\n')}\n]`).join(',\n')}\n}\n`);
  expect(did).toEqual(JSON.parse(readFileSync(SAMPLE, 'utf8')));
});

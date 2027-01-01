// The sessions in the Antigravity App (koine/0.4/A02/T04): the launcher with an App that is made up (fake-app.ts), on a Mac without processes (world.ts). "Case n" is a row of
// progress/data/koine-0.4/a02-t04-cases.tsv. With the verifier before it: verifier/tests/antigravity.test.ts.

import { afterEach, describe, expect, it } from 'vitest';
import { quoted } from '../../shared/session-text.ts';
import { signedSaid } from '../prompts.ts';
import { FakeApp, MODEL } from './fake-app.ts';
import { BRIEF, removeDirs, Rig } from './world.ts';

const apps: FakeApp[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
  removeDirs();
});

async function rig(): Promise<Rig & { app: FakeApp }> {
  const app = await FakeApp.start();
  apps.push(app);
  return new Rig({}, app) as Rig & { app: FakeApp };
}
const START = { body: { workspace: 'antigravity' } };

describe('T04: a start in the App', () => {
  it('case 9: opens one conversation, with the title, the model, the tag and the signed text, and waits for the ledger', async () => {
    const r = await rig(), d = await r.do('dispatch', START);
    expect(d.answer).toEqual({ ok: true, state: 'received' });
    await r.pass(5);
    expect(r.app.opens).toBe(1);
    expect(r.app.last).toMatchObject({ title: 'Koine 0.4 A02/T01', model: MODEL, tags: [`atlas-${d.digest.slice(0, 32)}`] });
    expect(r.app.last.steps[0].user).toBe(signedSaid(d.number, 1) + quoted(BRIEF));
    expect(await r.of(d)).toEqual({ state: 'delivered', reason: 'app-ledger' });
  });
});

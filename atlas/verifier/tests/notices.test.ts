// The notices between the sessions through the verifier (koine/0.4/A02/T02): it takes them to the site, and does nothing else for one. The
// numbers are those of progress/data/koine-0.4/a02-t02-cases.tsv.

import { afterEach, expect, it } from 'vitest';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { Chain, TASK } from './chain.ts';
import { removeDirs } from './rig.ts';

afterEach(() => {
  removeDirs();
  removeMac();
});

const TO = 'kalyx/0.3/F06/T01';
const listed = (c: Chain) => c.v.verifier.launcher!.notices!.list;

it('cases 24 and 34: a notice goes with the report until the site has it, and again when it was acknowledged; neither the queue nor a log has anything of it', async () => {
  const c = await new Chain().opened(), a = c.mac.world.last, { ledger } = c.v, asked = ledger.written.length;
  c.says({ state: 'open' }, TO);
  await c.mac.do('dispatch', { target: { task: TO }, account: 2 });
  await c.wait(1);
  const b = c.mac.world.last, entries = JSON.stringify(c.v.lines('audit'));
  b.finish('做了');
  await c.wait(2);
  a.notify(TO, '先停一下');
  await c.wait(1);
  const [{ number, rev }] = listed(c);
  expect(listed(c)).toMatchObject([{ from: { task: TASK }, to: { task: TO }, state: 'delivered', text: '先停一下' }]);
  // The site did not take it, and the verifier is started again.
  c.restart('verifier');
  await c.wait(1);
  expect(listed(c)).toMatchObject([{ number, rev }]);
  c.v.verifier.replied([], listed(c));
  expect(listed(c)).toEqual([]);
  await c.wait(2);
  expect(listed(c)).toEqual([]);
  b.ack(number);
  c.mac.wait(1);
  expect(await c.v.verifier.carry()).toMatchObject({ news: true });
  expect(listed(c)).toEqual([expect.objectContaining({ number, rev: rev + 1, ack: { at: expect.any(String) } })]);
  expect(listed(c)[0]).not.toHaveProperty('text');
  // One that the site has is no news a second time, and the earlier change of it is not that one.
  c.v.verifier.replied([], [{ ...listed(c)[0], rev }]);
  expect(listed(c)).toHaveLength(1);
  c.v.verifier.replied([], listed(c));
  await c.wait(1);
  expect([listed(c), await c.v.verifier.carry()]).toMatchObject([[], { news: false }]);
  expect([ledger.written.length, JSON.stringify(c.v.lines('audit'))]).toEqual([asked, entries]);
  expect([...c.v.log, ...c.mac.log].filter(l => l.includes('停一下'))).toEqual([]);
});

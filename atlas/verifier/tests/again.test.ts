// 先停一下 and 继续 for a session at work, from what he signs to what the site is told, through both programs (koine/0.4/A02/T04, DD-626, case 11). What the launcher does of them
// in each other case is in launcher/tests/again.test.ts.

import { afterEach, describe, expect, it } from 'vitest';
import { type Claude, removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { Chain, TASK } from './chain.ts';
import { removeDirs } from './rig.ts';

afterEach(() => {
  removeDirs();
  removeMac();
});

/** It is at work in a turn that somebody else began. */
function works(claude: Claude): void {
  claude.words('样例');
  claude.answers();
  claude.set('busy');
}
/** It is signed while the session is at work, and comes into that turn. */
async function into(c: Chain, claude: Claude, kind: 'pause' | 'resume') {
  const signed = await c.sign(kind);
  await c.wait(1);
  claude.absorb();
  await c.wait(1);
  return signed;
}

describe('先停一下 and 继续 for a session at work', () => {
  it('11: 先停一下 is done when a turn of its own is over, and an advance waits all that time, until 继续 was said', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    works(claude);
    const p = await into(c, claude, 'pause'), a = await c.sign('advance');
    claude.reports('停住了', p.number);
    await c.wait(5);
    expect([await c.of(p), c.got(p), await c.of(a), c.v.verifier.launcher!.paused]).toEqual(['delivered merged', 1, 'queued paused', [TASK]]);
    claude.yields();
    await c.wait(2);
    expect([await c.of(p), c.got(p), await c.of(a)]).toEqual(['delivered', 2, 'queued paused']);
    claude.yields();
    await c.wait(2);
    expect([await c.of(p), await c.of(a)]).toEqual(['done', 'queued paused']);
    works(claude); // the agent in the background gives back what it did
    await c.wait(60);
    const r = await into(c, claude, 'resume');
    expect([await c.of(r), c.got(r), c.got(a), c.v.verifier.launcher!.paused]).toEqual(['delivered merged', 1, 0, []]);
    claude.yields();
    await c.wait(2);
    expect([await c.of(r), c.got(r), c.got(a)]).toEqual(['done', 2, 0]);
    claude.finish();
    await c.wait(2);
    expect([await c.of(a), c.got(p), c.got(r), c.got(a)]).toEqual(['delivered', 2, 2, 1]);
  });

  it('11: and so it is where the two programs are started again in between', async () => {
    for (const which of ['launcher', 'verifier'] as const) {
      const c = await new Chain().opened(), claude = c.mac.world.last;
      works(claude);
      const p = await into(c, claude, 'pause');
      c.restart(which);
      await c.wait(2);
      claude.yields();
      await c.wait(2);
      expect([await c.of(p), c.got(p)], which).toEqual(['delivered', 2]);
      c.restart(which);
      await c.wait(2);
      claude.yields();
      await c.wait(2);
      expect([await c.of(p), c.got(p)], which).toEqual(['done', 2]);
    }
  });

  it('11: of one that came into another turn each time the site is told so, and that the session had said 停住了', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last;
    works(claude);
    const p = await into(c, claude, 'pause');
    claude.reports('停住了', p.number);
    await c.wait(1);
    for (let i = 0; i < 3; i++) {
      claude.yields();
      claude.set('busy');
      await c.wait(1);
      claude.absorb();
      await c.wait(1);
    }
    expect([await c.of(p), c.got(p)]).toEqual(['merged stuck', 4]);
  });
});

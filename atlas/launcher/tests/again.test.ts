// 先停一下 and 继续 that came into another turn: each is said again when that turn is over, as a message is (koine/0.4/A02/T04, DD-626, OD-D735). The numbers are those of its
// cases. The Mac is world.ts's; the same of messages is in messages.test.ts, and of answers in questions.test.ts.

import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { type Ask, askedOf } from '../../shared/ask.ts';
import { writeFixed } from '../files.ts';
import type { Given } from '../protocol.ts';
import { at, type Claude, removeDirs, Rig, START, Stopped, TASK } from './world.ts';

afterEach(removeDirs);

type Kind = 'pause' | 'resume';
type Signed = Awaited<ReturnType<Rig['do']>>;
const KINDS: readonly Kind[] = ['pause', 'resume'];
/** How a turn ends: with an agent in the background, for which the session's file says that it is busy still, or with nothing there. */
const ENDS = ['yields', 'finish'] as const;
const BOTH = KINDS.flatMap(kind => ENDS.map(ends => [kind, ends] as const));
/** Of one that never had a turn of its own, where the session had said 停住了 meanwhile. */
const MERGED_STUCK = 'merged stuck';

const times = (claude: Claude, c: { number: string }) => claude.got.filter(m => m.number === c.number).map(m => m.seq);
/** What became of it, in short: its state, its reason and its detail. */
async function is(r: Rig, c: Signed): Promise<string> {
  const b = await r.of(c);
  return b.state === 'none' ? b.state : [b.state, b.reason, b.detail].filter(Boolean).join(' ');
}

/** A session at rest that this can be said to: 继续 is for a task that is told to pause. */
async function ready(kind: Kind): Promise<{ r: Rig; claude: Claude }> {
  const r = new Rig(), claude = await r.opened();
  if (kind === 'resume') {
    await r.do('pause');
    claude.finish('停住了');
    r.wait(2);
  }
  return { r, claude };
}
/** The same in a turn, into which it has come. */
async function merged(kind: Kind, change: (claude: Claude) => void = () => undefined) {
  const { r, claude } = await ready(kind);
  change(claude);
  claude.set('busy');
  const c = await r.do(kind);
  r.wait(1);
  claude.absorb();
  r.wait(1);
  expect(times(claude, c)).toEqual([1]);
  return { r, claude, c };
}
/** The turn ends, and the next one has begun before anything of that is in the record; what is said then comes into that one. */
function goesOn(r: Rig, claude: Claude): void {
  claude.yields();
  claude.set('busy');
  r.wait(1);
  claude.absorb();
  r.wait(1);
}
/** The turn ends and another has begun by then, which the record has. */
function hasBegun(claude: Claude): void {
  claude.yields();
  claude.words('样例');
  claude.answers();
  claude.set('busy');
}

describe('先停一下 and 继续 that came into another turn', () => {
  const REPORTS = [undefined, '停住了', '做了'] as const;

  it.each(ENDS.flatMap(ends => REPORTS.map(says => [ends, says] as const)))('1: 先停一下 is said again as soon as that turn is over, and is done when its own is (%s, and it reports: %s)', async (ends, says) => {
    const { r, claude, c } = await merged('pause');
    r.wait(1800); // it is no matter how long ago it was signed
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered merged']);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered']);
    expect(claude.got.at(-1)).toEqual({ ...claude.got.find(m => m.number === c.number), seq: 2 });
    r.wait(900);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered']);
    if (says) claude.reports(says, c.number);
    claude[ends]();
    r.wait(1);
    expect(await is(r, c)).toBe('done');
    r.wait(700);
    expect([times(claude, c), (await r.sync()).paused]).toEqual([[1, 2], [TASK]]);
  });

  it.each(ENDS)('1: 继续 is said again as soon as that turn is over, and is done as soon as the session says something in one of its own (%s)', async ends => {
    const { r, claude, c } = await merged('resume');
    r.wait(1800);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered merged']);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), claude.status, await is(r, c)]).toEqual([[1, 2], 'busy', 'done']);
    r.wait(900);
    claude[ends]();
    r.wait(700);
    expect([times(claude, c), (await r.sync()).paused]).toEqual([[1, 2], []]);
  });

  it('1: 继续 is not done before the session says something in a turn of its own, and then it is, though that turn goes on', async () => {
    const { r, claude } = await ready('resume'), { answers } = claude;
    claude.answers = () => undefined;
    const c = await r.do('resume');
    r.wait(50);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered']);
    answers.call(claude);
    r.wait(1);
    expect([times(claude, c), claude.status, await is(r, c)]).toEqual([[1], 'busy', 'done']);
  });

  it.each(ENDS)('1: 先停一下 that had a turn of its own the first time is not said again, and is done when that is over (%s)', async ends => {
    const { r, claude } = await ready('pause'), c = await r.do('pause');
    r.wait(900);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered']);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'done']);
    r.wait(700);
    expect(times(claude, c)).toEqual([1]);
  });

  it.each(['停住了', '做了'] as const)('1: what it reports in the middle of its own turn does not end 先停一下 before that turn is over (%s)', async says => {
    const { r, claude } = await ready('pause'), c = await r.do('pause');
    r.wait(1);
    claude.reports(says, c.number);
    r.wait(60);
    expect(await is(r, c)).toBe('delivered');
    claude.yields();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'done']);
  });

  it.each(KINDS)('1: waits for the next turn to end where that has begun, and for those after it, and is said again once (%s)', async kind => {
    const { r, claude, c } = await merged(kind);
    for (let i = 0; i < 4; i++) {
      hasBegun(claude);
      r.wait(200);
      expect(times(claude, c), `${i}`).toEqual([1]);
    }
    claude.yields();
    r.wait(1);
    expect(times(claude, c)).toEqual([1, 2]);
    claude.yields();
    r.wait(700);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(KINDS)('1: said again, it is not said once more while it waits behind what the session does at that moment, however long that is (%s)', async kind => {
    const { r, claude, c } = await merged(kind);
    claude.yields();
    claude.set('busy');
    r.wait(700); // a single command, and nothing comes in before its end
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered merged']);
    claude.finish();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], kind === 'pause' ? 'delivered' : 'done']);
  });

  it.each(KINDS)('1: waits for the session to be at rest where its version does not write down that a turn has ended (%s)', async kind => {
    const { r, claude, c } = await merged(kind, claude => void (claude.marks = false));
    claude.yields();
    r.wait(900);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered merged']);
    claude.set('idle');
    r.wait(1);
    expect(times(claude, c)).toEqual([1, 2]);
    claude.finish();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(BOTH)('2: that it has not done it, said there, ends neither (%s, %s)', async (kind, ends) => {
    const { r, claude, c } = await merged(kind);
    claude.reports('没有做', c.number);
    r.wait(5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered merged']);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], kind === 'pause' ? 'delivered' : 'done']);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it('2: said in a turn of its own it ends 先停一下 at once', async () => {
    const { r, claude } = await ready('pause'), c = await r.do('pause');
    r.wait(1);
    claude.reports('没有做', c.number);
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'not-followed declined']);
    claude.finish();
    r.wait(700);
    expect(times(claude, c)).toEqual([1]);
  });

  it.each(['没有做', '停住了', '做了'] as const)('2: and so it does in the turn of its own that comes after another, whatever was said in that one (%s)', async there => {
    const { r, claude, c } = await merged('pause');
    claude.reports(there, c.number);
    r.wait(1);
    claude.yields();
    r.wait(5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered']);
    claude.reports('没有做', c.number);
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'not-followed declined']);
  });

  it.each(ENDS.flatMap(ends => (['停住了', '做了'] as const).map(says => [says, ends] as const)))('3: %s, said there, does not end 先停一下: it is said again, and is done when its own turn is over (%s)', async (says, ends) => {
    const { r, claude, c } = await merged('pause');
    claude.reports(says, c.number);
    r.wait(5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered merged']);
    claude[ends]();
    r.wait(60);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered']);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(ENDS)('3: 停住了, said there, does not end 继续: it is said again (%s)', async ends => {
    const { r, claude, c } = await merged('resume');
    claude.reports('停住了', c.number);
    r.wait(5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered merged']);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it('3: 做了, said there, ends 继续 at once', async () => {
    const { r, claude, c } = await merged('resume');
    claude.reports('做了', c.number);
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'done']);
    claude.yields();
    r.wait(700);
    expect(times(claude, c)).toEqual([1]);
  });
});

describe('another conversation in the place of its own', () => {
  it.each([false, true])('is the end of 先停一下, and not that it was done, where its turn was not over by then (it came into another before: %s)', async isMerged => {
    const { r, claude, c } = isMerged ? await merged('pause') : await (async () => {
      const { r, claude } = await ready('pause');
      return { r, claude, c: await r.do('pause') };
    })();
    r.wait(5);
    claude.set('idle', '0a1b2c3d-0000-4000-8000-000000000000');
    r.wait(5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'not-followed cleared']);
  });
});

describe('the other one is signed while it waits to be said again', () => {
  /** What it waits for, and how it got there. */
  const WAITS: Readonly<Record<string, (r: Rig, claude: Claude, c: Signed) => void>> = {
    'for the turn that it came into': () => undefined,
    'for the next turn, which has begun': (r, claude) => (hasBegun(claude), r.wait(5)),
    'for that turn, in which it said 停住了': (r, claude, c) => (claude.reports('停住了', c.number), r.wait(5)),
    'and that turn has just ended': (_, claude) => claude.yields(),
  };
  const ALL = KINDS.flatMap(kind => Object.keys(WAITS).map(what => [kind, what] as const));
  async function crossed(kind: Kind, what: string) {
    const { r, claude, c } = await merged(kind);
    r.wait(2);
    WAITS[what](r, claude, c);
    return { r, claude, c, later: await r.do(kind === 'pause' ? 'resume' : 'pause') };
  }

  it.each(ALL)('4: %s is over at once, and is not said again (it waits %s)', async (kind, what) => {
    const { r, claude, c, later } = await crossed(kind, what);
    r.wait(0.5);
    expect([await is(r, c), times(claude, later)]).toEqual(['no-report superseded', [1]]);
    claude.absorb();
    for (const ends of ['yields', 'yields', 'finish'] as const) {
      claude[ends]();
      r.wait(700);
    }
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'no-report superseded']);
  });

  it.each(ALL.filter(([, what]) => what !== 'and that turn has just ended'))('4: and the one that was signed after %s is said again itself, until it is done (the first waited %s)', async (kind, what) => {
    const { r, claude, c, later } = await crossed(kind, what);
    r.wait(1);
    claude.absorb();
    r.wait(1);
    claude.yields();
    r.wait(1);
    expect([times(claude, c), times(claude, later)]).toEqual([[1], [1, 2]]);
    claude.yields();
    r.wait(1);
    expect([await is(r, later), (await r.sync()).paused]).toEqual(['done', kind === 'pause' ? [] : [TASK]]);
  });
});

describe('a turn of its own in which the session says nothing', () => {
  const NONE: Readonly<Record<string, (claude: Claude) => void>> = {
    'nothing': claude => void (claude.answers = () => undefined),
    'an error of the API': claude => {
      const answers = claude.answers.bind(claude);
      claude.answers = () => answers({ isApiErrorMessage: true, error: 'rate_limit' });
    },
  };
  const WHAT = KINDS.flatMap(kind => Object.keys(NONE).map(what => [kind, what] as const));
  /** It has such a turn. */
  async function silent(kind: Kind, what: string, marks = true) {
    const { r, claude } = await ready(kind), { answers } = claude;
    NONE[what](claude);
    claude.marks = marks;
    const c = await r.do(kind);
    r.wait(5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered']);
    return { r, claude, c, answers };
  }

  it.each(WHAT.flatMap(of => [true, false].map(marks => [...of, marks] as const)))('5: is none that %s is done in: it is said once more, and then there is no report (%s; its end is written: %s)', async (kind, what, marks) => {
    const { r, claude, c } = await silent(kind, what, marks);
    claude.finish();
    r.wait(1.5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered']);
    claude.finish();
    r.wait(1.5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'no-report']);
    r.wait(700);
    expect(times(claude, c)).toEqual([1, 2]);
  });

  it.each(WHAT)('5: with an agent in the background %s is said again ten minutes after it, as a message is (%s)', async (kind, what) => {
    const { r, claude, c } = await silent(kind, what);
    for (const [before, after] of [[[1], 'delivered'], [[1, 2], 'no-report']] as const) {
      claude.yields();
      r.wait(598);
      expect([times(claude, c), await is(r, c)]).toEqual([before, 'delivered']);
      r.wait(4);
      expect([times(claude, c), (await r.of(c)).state]).toEqual([[1, 2], after]);
    }
  });

  it.each(WHAT)('5: after %s came into another turn it is said twice as a turn of its own, and then there is no report (%s)', async (kind, what) => {
    const { r, claude, c } = await merged(kind);
    NONE[what](claude);
    for (const [seqs, state] of [[[1, 2], 'delivered'], [[1, 2, 3], 'delivered'], [[1, 2, 3], 'no-report']] as const) {
      claude.finish();
      r.wait(1.5);
      expect([times(claude, c), await is(r, c)]).toEqual([seqs, state]);
    }
  });

  it.each(WHAT)('5: where the session says something the second time, %s is done then (%s)', async (kind, what) => {
    const { r, claude, c, answers } = await silent(kind, what);
    claude.answers = answers;
    claude.finish();
    r.wait(1.5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], kind === 'pause' ? 'delivered' : 'done']);
    claude.finish();
    r.wait(1.5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(WHAT)('5: what the session says after other words have come is nothing of %s, which is said again (%s before them)', async (kind, what) => {
    const { r, claude, c, answers } = await silent(kind, what);
    claude.answers = answers;
    claude.words('样例');
    claude.answers();
    r.wait(5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered']);
    claude.finish();
    r.wait(1.5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], kind === 'pause' ? 'delivered' : 'done']);
    claude.finish();
    r.wait(1.5);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(KINDS.flatMap(kind => [1, 2].map(nth => [kind, nth] as const)))('5: the last lines of a turn may come after its file says that the session is at rest: %s is done then, and not said again (turn %i)', async (kind, nth) => {
    const { r, claude, c, answers } = await silent(kind, 'nothing');
    if (nth === 2) {
      claude.finish();
      r.wait(1.5);
    }
    claude.set('idle');
    r.wait(0.5);
    answers.call(claude);
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([nth === 1 ? [1] : [1, 2], 'done']);
    r.wait(700);
    expect(times(claude, c)).toEqual(nth === 1 ? [1] : [1, 2]);
  });

  it('5: an advance that goes beside a command in the background is the end of 继续, which is not said again after it', async () => {
    const { r, claude, c, answers } = await silent('resume', 'nothing');
    claude.answers = answers;
    claude.finish();
    claude.set('shell');
    r.wait(2);
    const step = await r.do('advance');
    r.wait(1);
    expect([times(claude, step), times(claude, c), await is(r, c)]).toEqual([[1], [1], 'no-report']);
    claude.finish('做了');
    r.wait(700);
    expect([await is(r, step), times(claude, c), await is(r, c)]).toEqual(['done', [1], 'no-report']);
  });
});

describe('one that comes into another turn each time', () => {
  it.each(KINDS)('6: is said four times in all, and that is what is said of it then (%s)', async kind => {
    const { r, claude, c } = await merged(kind);
    for (const n of [2, 3]) {
      goesOn(r, claude);
      expect([times(claude, c).at(-1), await is(r, c)]).toEqual([n, 'delivered merged']);
    }
    goesOn(r, claude);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2, 3, 4], 'merged']);
    for (const ends of ENDS) {
      claude[ends]();
      r.wait(700);
    }
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2, 3, 4], 'merged']);
  });

  it.each(KINDS.flatMap(kind => [1, 2, 3].map(nth => [kind, nth] as const)))('6: where the session has said 停住了 in one of those turns, that is said too (%s, in turn %i)', async (kind, nth) => {
    const { r, claude, c } = await merged(kind);
    for (const n of [1, 2, 3]) {
      if (n === nth) claude.reports('停住了', c.number);
      r.wait(1);
      goesOn(r, claude);
    }
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2, 3, 4], MERGED_STUCK]);
  });
});

describe('a stop or a restart of its session', () => {
  const WHAT = BOTH.flatMap(([kind, ends]) => (['stop', 'restart'] as const).map(what => [kind, ends, what] as const));
  const all = (r: Rig, c: Signed) => r.world.claudes.flatMap(x => times(x, c));

  it.each(WHAT)('7: it is not said again once that is signed (%s, %s, %s)', async (kind, ends, what) => {
    const { r, claude, c } = await merged(kind);
    claude[ends](); // the launcher has not seen that yet
    await r[what]();
    r.wait(5);
    expect([all(r, c), await is(r, c)]).toEqual([[1], 'not-followed session-stopped']);
    r.wait(700);
    expect(all(r, c)).toEqual([1]);
  });

  it.each(WHAT)('7: nor while that goes on (%s, %s, %s)', async (kind, ends, what) => {
    const { r, claude, c } = await merged(kind);
    claude.ignores = 'term';
    await r[what]();
    r.wait(2);
    claude[ends]();
    r.wait(60);
    expect([all(r, c), await is(r, c)]).toEqual([[1], 'not-followed session-stopped']);
  });

  it.each(BOTH)('7: nor in a session that has outlived a stop: that is its end (%s, %s)', async (kind, ends) => {
    for (const when of ['after the stop', 'while it is being stopped'] as const) {
      const { r, claude, c } = await merged(kind);
      claude.ignores = 'everything';
      const stop = await r.stop();
      r.wait(10);
      if (when === 'while it is being stopped') claude[ends]();
      r.wait(8);
      expect([times(claude, c), (await r.of(c)).state], when).toEqual([[1], 'delivered']);
      r.wait(4);
      expect([await is(r, stop), times(claude, c), await is(r, c)], when).toEqual(['not-followed still-running', [1], 'merged']);
      if (when === 'after the stop') claude[ends]();
      r.wait(700);
      expect(times(claude, c), when).toEqual([1]);
    }
  });

  it.each(KINDS)('7: one that is signed after that is for the session that is still there, and is said again (%s)', async kind => {
    const { r, claude } = await ready(kind);
    claude.set('busy');
    claude.ignores = 'everything';
    await r.stop();
    r.wait(22);
    const c = await r.do(kind);
    r.wait(1);
    claude.absorb();
    r.wait(1);
    claude.yields();
    r.wait(1);
    expect(times(claude, c)).toEqual([1, 2]);
  });
});

describe('a launcher that is started again', () => {
  it.each(BOTH)('8: says it again all the same, when it waits for the turn that it came into (%s, %s)', async (kind, ends) => {
    const { r, claude, c } = await merged(kind);
    r.start();
    r.wait(600);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'delivered merged']);
    claude[ends]();
    r.wait(1);
    expect(times(claude, c)).toEqual([1, 2]);
    claude[ends]();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(KINDS.flatMap(kind => [true, false].map(isThere => [kind, isThere] as const)))('8: or for the next one, which has begun (%s; there is a launcher when that ends: %s)', async (kind, isThere) => {
    const { r, claude, c } = await merged(kind);
    hasBegun(claude);
    r.wait(5);
    if (!isThere) claude.yields();
    r.start();
    r.wait(5);
    if (isThere) {
      expect(times(claude, c)).toEqual([1]);
      claude.yields();
      r.wait(1);
    }
    expect(times(claude, c)).toEqual([1, 2]);
    claude.yields();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(KINDS)('8: or when it was said again and comes in only after that (%s)', async kind => {
    const { r, claude, c } = await merged(kind);
    claude.yields();
    claude.set('busy');
    r.wait(1);
    expect(times(claude, c)).toEqual([1, 2]);
    r.start();
    r.wait(5);
    claude.absorb();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered merged']);
    claude.yields();
    r.wait(1);
    expect(times(claude, c)).toEqual([1, 2, 3]);
    claude.yields();
    r.wait(1);
    expect(await is(r, c)).toBe('done');
  });

  /** It was said again and waits behind the next turn when the launcher is started again; that one sees the turn end, and not yet what comes of the second time: it says it a third. */
  async function thrice(kind: Kind) {
    const { r, claude, c } = await merged(kind);
    claude.yields();
    claude.set('busy');
    r.wait(1);
    claude.words('样例');
    claude.answers();
    r.start();
    r.wait(130);
    expect(times(claude, c)).toEqual([1, 2]);
    claude.record({ type: 'system', subtype: 'turn_duration', isSidechain: false, timestamp: at(0) });
    r.wait(0.5);
    expect([times(claude, c), claude.queue.map(({ m }) => m.seq)]).toEqual([[1, 2, 3], [2, 3]]);
    claude.yields(); // the second time has its own turn
    return { r, claude, c };
  }

  it.each(KINDS.flatMap(kind => [true, false].map(isThere => [kind, isThere] as const)))('8: the turn of its own counts also where it was said once more since (%s; that came into the turn: %s)', async (kind, isThere) => {
    const { r, claude, c } = await thrice(kind);
    if (isThere) claude.absorb();
    else claude.queue.splice(0);
    r.wait(5);
    expect([times(claude, c), (await r.of(c)).state]).toEqual([[1, 2, 3], kind === 'pause' ? 'delivered' : 'done']);
    claude.yields();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2, 3], 'done']);
    r.wait(700);
    expect(times(claude, c)).toEqual([1, 2, 3]);
  });

  it('8: and where the session says there that it has not done 先停一下, that is its end', async () => {
    const { r, claude, c } = await thrice('pause');
    claude.absorb();
    r.wait(5);
    claude.reports('没有做', c.number);
    claude.yields();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2, 3], 'not-followed declined']);
  });

  it('8: and in the turn of its own it waits for the end of that', async () => {
    const { r, claude, c } = await merged('pause');
    claude.yields();
    r.wait(1);
    r.start();
    r.wait(60);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'delivered']);
    claude.yields();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });

  it.each(KINDS)('8: and it says it once more after a turn of its own in which the session said nothing, and not a third time (%s)', async kind => {
    const { r, claude } = await ready(kind);
    claude.answers = () => undefined;
    const c = await r.do(kind);
    r.wait(5);
    for (const [before, after] of [[[1], 'delivered'], [[1, 2], 'no-report']] as const) {
      claude.yields();
      r.wait(5);
      r.start();
      r.wait(590);
      expect([times(claude, c), await is(r, c)]).toEqual([before, 'delivered']);
      r.wait(15);
      expect([times(claude, c), (await r.of(c)).state]).toEqual([[1, 2], after]);
    }
  });

  it.each(KINDS.flatMap(kind => ([undefined, '停住了'] as const).map(says => [kind, says] as const)))('8: and knows how often it was said, and what the session had said of it, where each launcher has said it once (%s, %s)', async (kind, says) => {
    const { r, claude, c } = await merged(kind);
    if (says) claude.reports(says, c.number);
    r.wait(1);
    for (let i = 0; i < 3; i++) {
      goesOn(r, claude);
      r.start();
      r.wait(2);
    }
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2, 3, 4], says ? MERGED_STUCK : 'merged']);
    claude.yields();
    r.wait(700);
    expect(times(claude, c)).toEqual([1, 2, 3, 4]);
  });

  it.each(BOTH)('8: where it was stopped at any step as it says it again, before and after, it is said again, four times at most (%s, %s)', async (kind, ends) => {
    for (const when of ['before', 'after'] as const) {
      for (let left = 0; ; left++) {
        const { r, claude, c } = await merged(kind), where = `${when} ${left}`;
        claude[ends]();
        r.world.fuse = { left, when };
        let isCut = false;
        try {
          r.wait(1);
        } catch (e) {
          if (!(e instanceof Stopped)) throw e;
          isCut = true;
        }
        r.world.fuse = undefined;
        if (!isCut) {
          expect(left, 'what it did in that second').toBeGreaterThan(0);
          break;
        }
        r.start();
        r.wait(130);
        const seqs = times(claude, c);
        expect(seqs.length, where).toBeGreaterThan(1);
        expect(seqs.length, where).toBeLessThanOrEqual(4);
        claude[ends]();
        r.wait(1);
        expect([times(claude, c), await is(r, c)], where).toEqual([seqs, 'done']);
      }
    }
  });
});

describe('a session whose channel server is not the one of now', () => {
  it.each([false, true])('is not told to ask anew, which an older one does not know: it would hang up (it is another one: %s)', async isOld => {
    const { r, claude, c } = await merged('pause'), told: string[] = [], tell = claude.tell.bind(claude);
    claude.reports('做了', c.number);
    if (isOld) {
      r.world.channel = 'another channel server\n';
      writeFixed(r.installed);
    }
    r.start();
    r.wait(1);
    claude.tell = m => (told.push(m.op), tell(m));
    claude.yields();
    r.wait(1);
    expect([(await r.session()).oldChannel, times(claude, c), await is(r, c), told.includes('anew')]).toEqual([isOld, [1, 2], 'delivered', !isOld]);
    claude.yields();
    r.wait(1);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'done']);
  });
});

describe('a task that is closed meanwhile', () => {
  it.each(BOTH)('9: has nothing said again that was for it (%s, %s)', async (kind, ends) => {
    const { r, claude, c } = await merged(kind);
    expect((await r.sync([], { [TASK]: { state: 'complete', at: at(0) } })).paused).toEqual([]);
    r.wait(1);
    claude[ends]();
    r.wait(700);
    expect([times(claude, c), await is(r, c)]).toEqual([[1], 'merged']);
  });

  it.each(KINDS)('9: nor what had a turn of its own in which the session said nothing (%s)', async kind => {
    const { r, claude } = await ready(kind);
    claude.answers = () => undefined;
    const c = await r.do(kind);
    r.wait(5);
    claude.yields();
    r.wait(5);
    await r.sync([], { [TASK]: { state: 'complete', at: at(0) } });
    r.wait(1300);
    expect([times(claude, c), (await r.of(c)).state]).toEqual([[1], 'no-report']);
  });
});

describe('several that wait to be said again in one session', () => {
  const ONE: Ask = { question: '要不要照第二种做？', options: [{ label: '照做', description: '今天就改' }, { label: '先不做' }], multiple: false, recommended: '照做' };
  const LEDGER = { socket: '/sample/agent.sock', worktrees: '/sample/worktrees', projects: ['koine'], koine: '/sample/koine' }, DECISION = 'OD-D901';

  it.each(BOTH)('10: 先停一下 and 继续 go first, then the messages and the answer as they were signed, one at a time (%s, %s)', async (kind, ends) => {
    const r = new Rig({ ledger: LEDGER }), claude = await r.opened();
    claude.ask(ONE);
    r.wait(0.5);
    claude.writes({ is: 'stored' }, { numbers: [DECISION] });
    r.wait(0.5);
    claude.writes({ is: 'stored', seq: 7 });
    r.wait(1);
    if (kind === 'resume') {
      await r.do('pause');
      claude.finish('停住了');
      r.wait(2);
    }
    const from = Math.ceil((r.world.now - START) / 1000), signed = at(from + 1), { question, options } = askedOf(ONE, TASK);
    const answer: Given = { digest: '1'.padStart(64, 'a'), number: `koine-${signed.replace(/[-:]/g, '').replace(/..Z$/, '01Z')}`, decision: DECISION, at: signed, question, options, chosen: [options[0]] };
    let had = false;
    /** As the verifier does, it gives the answer again and again. */
    const carry = async (seconds: number) => {
      for (let i = 0; i < seconds * 2; i++) {
        await r.launcher.handle({ op: 'answers', answers: [{ ...answer, ...(had && { had }) }] });
        had = true;
        r.wait(0.5);
      }
    };
    claude.set('busy');
    const last = await r.message('第二条', { signed: from + 2 }), first = await r.message('第一条', { signed: from });
    await carry(1);
    const c = await r.do(kind, { signed: from + 3 });
    await carry(1);
    claude.absorb();
    await carry(1);
    const order = [c, first, answer, last].map(x => x.number), before = claude.got.length;
    expect(order.map(number => times(claude, { number }))).toEqual([[1], [1], [1], [1]]);
    for (let i = 0; i < order.length; i++) {
      claude[ends]();
      await carry(30);
      expect(claude.got.slice(before).map(m => m.number), `${i}`).toEqual(order.slice(0, i + 1));
      if (order[i] === answer.number) claude.ack(answer.number);
      else if (i > 0) claude.reply('好了', order[i]);
      await carry(5); // it is read, and its turn goes on
      expect(claude.got.length, `${i}`).toBe(before + i + 1);
    }
    claude[ends]();
    await carry(700);
    expect(claude.got.slice(before).map(m => [m.number, m.seq])).toEqual(order.map(n => [n, 2]));
    expect([await is(r, c), await is(r, first), await is(r, last)]).toEqual(['done', 'done replied', 'done replied']);
  });
});

describe('where the session, or its record, cannot be read', () => {
  it.each(KINDS)('it waits, and is said again once that can be (%s)', async kind => {
    const { r, claude, c } = await merged(kind);
    writeFileSync(r.fileOf(1, claude.pid), '{');
    r.start();
    r.wait(60);
    expect([times(claude, c), (await r.of(c)).state]).toEqual([[1], 'delivered']);
    claude.yields();
    r.wait(1);
    expect(times(claude, c)).toEqual([1, 2]);
  });

  it.each(KINDS)('without a record a turn is over once the session was at rest for ten seconds: it is said again, and comes to an end (%s)', async kind => {
    const { r, claude, c } = await merged(kind);
    rmSync(path.join(claude.account, 'projects', '-sample', `${claude.id}.jsonl`));
    claude.record = () => undefined;
    claude.finish();
    r.wait(11);
    expect(times(claude, c)).toEqual([1, 2]);
    claude.finish();
    r.wait(130);
    expect([times(claude, c), await is(r, c)]).toEqual([[1, 2], 'merged']);
  });
});

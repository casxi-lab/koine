// The owner's answers on their way to the sessions that have asked (../answers-out.ts; koine/0.4/A02/T03), by the two programs of chain.ts; the numbers are those of
// progress/data/koine-0.4/a02-t03-cases.tsv. What the launcher does with one is in launcher/tests/questions.test.ts, and all the programs together are in whole.test.ts.

import { appendFileSync, chmodSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ANSWERS as AT_ONCE, type Became } from '../../launcher/protocol.ts';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { questionDigest } from '../../shared/command/digest.ts';
import { ownerAnswer, type Said } from '../answers.ts';
import { ANSWERS } from '../answers-out.ts';
import { saveKeys } from '../keys.ts';
import { Asking, ONE, TWO } from './asking.ts';
import { Chain, TASK } from './chain.ts';
import { AT, removeDirs, Rig, tempDir } from './rig.ts';

afterEach(() => {
  removeDirs();
  removeMac();
});

const MARK = 'zzmark', readPeer = loadPeercred(PEERCRED_PATH);

const begun = () => new Asking().begin();

describe('an answer, once the ledger has it', () => {
  it('A02/T03, case 15: gets to the session that has asked, and the site is told each step of it; once it is read nothing more is asked', async () => {
    const t = await begun(), [q] = await t.asked(TWO), c = await t.answer(q, { chosen: ['甲', '丙'], own: '先乙', note: MARK });
    expect(t.report(c)).toMatchObject({ status: 'accepted', answer: expect.stringMatching(/^koine-/), stage: { at: 'given' } });
    await t.wait(3);
    expect(await t.of(c)).toBe('delivered');
    const [m] = t.messages();
    expect([t.messages().length, m.number, m.seq]).toEqual([1, t.report(c).answer, 1]);
    for (const text of ['| 甲\n| 丙', '| 先乙', `| ${MARK}`, q.decision]) expect(m.text).toContain(text);
    t.c.ack(m.number);
    await t.wait(2);
    expect(t.report(c).stage).toEqual({ at: 'done', since: expect.any(String) });
    const asked = t.lines().length;
    let times = 0;
    t.wire.cut = op => void (op === 'answers' && times++);
    await t.wait(5);
    expect([times, t.lines().length]).toEqual([0, asked]);
    // What he wrote is in the command alone, as ever, and not in this file or the log.
    expect([readFileSync(t.file, 'utf8'), ...t.v.log].filter(x => x.includes(MARK))).toEqual([]);
    expect(statSync(t.file).mode & 0o777).toBe(0o600);
  });

  it('A02/T03, case 20: the site hears of each step once, also after a start, and of the last no more', async () => {
    const t = await begun(), [q] = await t.asked(ONE), c = await t.answer(q);
    const told: string[] = [], tell = async () => {
      const all = await t.v.verifier.reports();
      if ('halt' in all) throw all.halt;
      for (const r of all.filter(r => r.digest === c.digest)) told.push(r.stage!.at), await t.v.verifier.delivered(r);
    };
    for (let i = 0; i < 8; i++) {
      await tell();
      await t.wait(1);
      if (i === 4) t.c.ack(t.messages()[0].number);
    }
    await tell();
    expect(told).toEqual(['given', 'delivered', 'done']);
    t.restart('verifier');
    await t.wait(2);
    await tell();
    expect(told.length).toBe(3);
  });

  it('A02/T03, cases 16 and 17: nothing is sent where the question is another one, the option is none of it, or it is answered', async () => {
    const t = await begun(), [q, p] = await t.asked(ONE, TWO);
    t.registers(q.decision, { ...q, question: '改过的题面' });
    expect(await t.answer(q)).toMatchObject({ status: 'refused', reason: 'object-mismatch' });
    expect(await t.answer(p, { chosen: ['丁'] })).toMatchObject({ status: 'refused', reason: 'not-an-option' });
    expect(t.lines()).toEqual([]);
    expect(await t.answer(p)).toMatchObject({ status: 'accepted' });
    await t.wait(2);
    expect(await t.answer(p, { chosen: ['乙'] })).toMatchObject({ status: 'refused' });
    await t.wait(3);
    expect(t.count()).toBe(1);
  });

  it('A02/T03, case 25: of a question that no session of the launcher\'s has asked the site is told so, and the ledger has the answer', async () => {
    const t = await begun(), c = await t.answer(t.registers('OD-D800', { question: 'x', options: ['甲', '乙'] }));
    await t.wait(2);
    expect([await t.of(c), t.report(c).status, t.count()]).toEqual(['not-done not-asked', 'accepted', 0]);
  });

  it('A02/T03, case 21: waits as long as it has to, for the launcher or for its session, and says for which', async () => {
    const t = await begun(), [q] = await t.asked(ONE);
    t.wire.program = undefined;
    const c = await t.answer(q);
    await t.wait(700);
    expect(await t.of(c)).toBe('queued launcher');
    t.restart('launcher');
    await t.wait(3);
    expect(await t.of(c)).toBe('delivered');
    expect(t.messages()[0].text).toContain(`${c.command.at.slice(0, 10)} ${c.command.at.slice(11, 16)} UTC 签的`);
  }, 120_000);

  it('A02/T03, case 23: one whose passkey is revoked before it is there is not sent, and stands in the ledger', async () => {
    const t = await begun(), [q, p] = await t.asked(ONE, TWO);
    t.c.set('busy');
    const there = await t.answer(p);
    await t.wait(2);
    await t.sign('stop');
    await t.wait(2);
    const c = await t.answer(q);
    await t.wait(2);
    expect(await t.of(c)).toBe('queued session-stopped');
    saveKeys(t.v.dir, [{ ...t.v.passkey.key(), revoked: AT }]);
    await t.v.verifier.tick();
    await t.wait(2);
    expect([await t.of(c), t.report(c).status, t.report(there).status]).toEqual(['not-done key-revoked', 'accepted', 'accepted']);
    expect(t.v.ledger.written.filter(e => e.command.kind === 'answer').length).toBe(2);
    expect(t.messages().map(m => m.number)).toEqual([t.report(there).answer]);
  });

  it('A02/T03, case 22: one that was accepted before there was the file, or is known from the ledger alone, is not sent, and its state is as it was', async () => {
    const t = await begun(), [q, p] = await t.asked(ONE, TWO), old = await t.answer(q);
    rmSync(t.file);
    t.restart('verifier');
    await t.wait(2);
    const c = await t.answer(p);
    await t.wait(4);
    expect(t.report(old)).toEqual({ digest: old.digest, number: old.number, status: 'accepted', answer: t.report(old).answer });
    expect([await t.of(c), t.messages().map(m => m.number)]).toEqual(['delivered', [t.report(c).answer]]);
  });

  it('A02/T03, case 22: without a launcher nothing is told of it but that it is accepted', async () => {
    const r = new Rig(), c = await r.answer(), a = await r.send(c);
    expect(a).toEqual({ digest: expect.any(String), number: expect.any(String), status: 'accepted', answer: 'koine-20270115T083012Z' });
    expect(await r.verifier.carry()).toEqual({ busy: false, news: false });
    r.start();
    expect(await r.verifier.reports()).toEqual([a]);
  });

  it('A02/T03, case 26: the verifier is stopped before and after each line that it writes, and the two are cut off from one another: it is sent twice at most, by one number', async () => {
    for (const how of ['before', 'after', 'cut before', 'cut after'] as const) for (let left = 0; ; left++) {
      const t = await begun(), [q] = await t.asked(ONE), { v } = t;
      let n = left, wasHit = false;
      const hit = () => !wasHit && n-- === 0 && (wasHit = true);
      if (how === 'cut before' || how === 'cut after') t.wire.cut = op => (op === 'answers' && hit() ? (how === 'cut before' ? 'before' : 'after') : undefined);
      else v.append = (fd, text) => {
        const stops = hit();
        if (stops && how === 'before') throw new Error('stopped');
        appendFileSync(fd, text);
        if (stops) throw new Error('stopped');
      };
      t.restart('verifier');
      const again = async <T>(what: () => Promise<T>): Promise<T | undefined> => {
        try {
          return await what();
        } catch {
          return undefined;
        }
      };
      const { command } = await t.command('answer', { target: { decision: q.decision }, body: { chosen: [q.options[1]] }, object: await questionDigest(q) }), d = await v.delivery(command);
      for (let i = 0; i < 12; i++) {
        await again(() => v.receive(d));
        await again(() => v.verifier.tick());
        await again(() => t.wait(1));
        if (i === 9 && t.messages().length > 0) t.c.ack(t.messages()[0].number);
        if (v.verifier.halt) t.restart('verifier');
      }
      const label = `${how} ${left}`, sent = t.messages();
      expect([sent.length, new Set(sent.map(m => m.number)).size], label).toEqual([1, 1]);
      expect(v.ledger.written.filter(e => e.command.kind === 'answer').length, label).toBeGreaterThan(0);
      expect(t.report({ digest: t.lines()[0].digest as string }).stage?.at, label).toBe('done');
      if (!wasHit) break;
    }
  }, 240_000);

  it('A02/T03, design row 45: a torn last line is cut off, and a damaged one is passed over and stops nothing', async () => {
    const t = await begun(), [q] = await t.asked(ONE), c = await t.answer(q);
    await t.wait(3);
    appendFileSync(t.file, '{"at":"2027-01-15T08:30:12.000Z","digest":"');
    t.restart('verifier');
    t.c.ack(t.messages()[0].number);
    await t.wait(2);
    expect(await t.of(c)).toBe('done');
    expect(t.lines().at(-1)).toMatchObject({ digest: c.digest, stage: { at: 'done' } });
    writeFileSync(t.file, `x\n${readFileSync(t.file, 'utf8')}{"digest":"y","stage":{"at":"done"}}\n`);
    t.restart('verifier');
    await t.wait(2);
    expect([await t.of(c), t.count(), t.v.verifier.halt]).toEqual(['done', 1, undefined]);
    expect(t.v.log.some(l => l.includes('2 damaged lines'))).toBe(true);
  });

  it('A02/T03, design row 36: a launcher with another account of the questions than it had says that nobody knows', async () => {
    const t = await begun(), [q] = await t.asked(ONE), c = await t.answer(q);
    t.c.set('busy');
    await t.wait(2);
    t.wire.program = undefined;
    rmSync(path.join(t.mac.config.state, 'asked.json'));
    t.restart('launcher');
    await t.wait(2);
    expect([await t.of(c), t.count()]).toEqual(['unknown', 1]);
  });

  it('A02/T03, design row 24: of more than the launcher takes at once each has its turn, so the oldest gets to its session, and the rounds are slow again then', async () => {
    const t = await begun(), [q] = await t.asked(ONE), given: string[][] = [], real = t.wire.answers.bind(t.wire);
    t.wire.program = undefined;
    const c = await t.answer(q);
    for (let i = 0; i < AT_ONCE + 2; i++) {
      t.mac.world.now += 1000;
      await t.answer(t.registers(`OD-D${100 + i}`, { question: `第 ${i} 题`, options: ['甲', '乙'] }));
    }
    await t.carry();
    expect([...new Set(t.lines().map(l => l.digest as string))].map(digest => t.report({ digest }).stage?.reason)).toEqual(Array(AT_ONCE + 3).fill('launcher'));
    t.restart('launcher');
    // The sessions of all the others are stopped.
    t.wire.answers = async list => {
      given.push(list.map(g => g.decision));
      return { ...(await real(list.filter(g => g.decision === q.decision))), ...Object.fromEntries(list.filter(g => g.decision !== q.decision).map((g): [string, Became] => [g.digest, { state: 'received', reason: 'session-stopped' }])) };
    };
    const busy = async () => ((await t.v.verifier.carry()) as { busy: boolean }).busy;
    for (let i = 0; i < 2; i++) await busy();
    expect([given.map(l => l.length), new Set(given.flat()).size]).toEqual([[AT_ONCE, AT_ONCE], AT_ONCE + 3]);
    await t.wait(4);
    expect([await t.of(c), t.count(), await busy()]).toEqual(['delivered', 1, false]);
  });

  it('A02/T03, design row 24: one that was read by nobody is over once its session is put away', async () => {
    const t = await begun(), [q] = await t.asked(ONE), c = await t.answer(q);
    await t.wait(2);
    await t.sign('stop');
    await t.wait(2);
    t.says({ state: 'complete', by: 9 });
    await t.wait(700);
    expect([(await t.mac.sync()).sessions[0].archived !== undefined, await t.of(c)]).toEqual([true, 'no-report closed']);
    let times = 0;
    t.wire.cut = op => void (op === 'answers' && times++);
    await t.wait(5);
    expect(times).toBe(0);
  });

  it('A02/T03, design row 26: a launcher that did not answer just now is not asked after the answers, which wait for it', async () => {
    const t = await begun(), [q, p] = await t.asked(ONE, TWO), there = await t.answer(q);
    await t.wait(2);
    const c = await t.answer(p), ops: string[] = [];
    t.wire.cut = op => (ops.push(op), 'before');
    await t.carry();
    expect([ops, await t.of(there), await t.of(c)]).toEqual([['sync'], 'delivered', 'queued launcher']);
    t.wire.cut = () => undefined;
    await t.wait(2);
    t.c.absorb();
    await t.wait(2);
    expect([await t.of(c), t.count()]).toEqual(['delivered merged', 2]);
  });
});

describe('an old copy of a state directory that is put back', () => {
  /** The files of the two as they are now; putting them back, with the two started from them. */
  const copied = (t: Asking, ...which: ('verifier' | 'launcher')[]) => {
    const files = which.map(w => (w === 'verifier' ? t.file : path.join(t.mac.config.state, 'asked.json'))).map(f => [f, readFileSync(f, 'utf8')]);
    return () => {
      for (const [f, text] of files) writeFileSync(f, text);
      for (const w of which) t.restart(w);
    };
  };
  /** The session is at rest again and again, so that all comes that is to come. */
  const rests = async (t: Asking) => {
    for (let i = 0; i < 4; i++) {
      await t.wait(12);
      t.mac.world.last.finish();
    }
  };

  it('A02/T03, case 26: with both as they were while the answer waited it is not sent again, for the session has it in its record', async () => {
    for (const acks of [true, false]) {
      const t = await begun(), [q] = await t.asked(ONE);
      t.wire.program = undefined;
      const c = await t.answer(q);
      await t.wait(2);
      expect(await t.of(c)).toBe('queued launcher');
      const putBack = copied(t, 'verifier', 'launcher');
      t.restart('launcher');
      await t.wait(3);
      if (acks) t.c.ack(t.messages()[0].number);
      await t.wait(2);
      expect([await t.of(c), t.count()]).toEqual([acks ? 'done' : 'delivered', 1]);
      putBack();
      await rests(t);
      expect([await t.of(c), t.count()]).toEqual(['unknown', 1]);
    }
  });

  it('A02/T03, case 26: with the launcher\'s alone as it was before the first time, or between the two, no more than the two are sent', async () => {
    for (const when of ['queued session-stopped', 'delivered']) {
      const t = await begun(), [q] = await t.asked(ONE);
      await t.sign('stop');
      await t.wait(2);
      const c = await t.answer(q);
      await t.wait(2);
      let putBack = copied(t, 'launcher');
      await t.sign('restart');
      await t.wait(3);
      t.mac.world.last.finish('做了');
      await t.wait(2);
      if (when === 'delivered') putBack = copied(t, 'launcher');
      t.mac.world.last.finish();
      await t.wait(2);
      expect([await t.of(c), t.messages().map(m => m.seq)]).toEqual(['delivered', [1, 2]]);
      putBack();
      await rests(t);
      expect([await t.of(c), t.count()], when).toEqual(['unknown', 2]);
    }
  });

  it('A02/T03, case 26: nor is one that came into another turn first, whenever the copy is from: what the record has more often than the account says is not sent again', async () => {
    for (const which of [['launcher'], ['verifier'], ['launcher', 'verifier']] as const) for (const from of ['waiting', 'merged', 'merged and read'] as const) for (const last of ['merged', 'its own turn', 'done'] as const) {
      const t = await begun(), [q] = await t.asked(ONE), label = `${which.join()}, ${from}, ${last}`;
      t.wire.program = undefined;
      const c = await t.answer(q);
      await t.wait(2);
      let putBack = copied(t, ...which);
      t.restart('launcher');
      t.c.set('busy');
      await t.wait(2);
      t.c.absorb();
      await t.wait(1);
      if (from === 'merged') putBack = copied(t, ...which);
      if (from === 'merged and read' || last === 'done') t.c.ack(t.messages()[0].number);
      await t.wait(2);
      if (from === 'merged and read') putBack = copied(t, ...which);
      if (last !== 'merged') {
        t.c.finish();
        await t.wait(2);
      }
      if (last === 'done') {
        t.c.finish();
        await t.wait(2);
      }
      const had = t.messages().map(m => m.seq);
      expect([had, await t.of(c)], label).toEqual([last === 'merged' ? [1] : [1, 2], last === 'merged' ? 'delivered merged' : last === 'done' ? 'done' : 'delivered']);
      putBack();
      await rests(t);
      const seqs = t.messages().map(m => m.seq), isLost = which[0] === 'launcher' && (from === 'waiting' || last !== 'merged') && from !== 'merged and read' && !(which.length === 1 && last === 'done');
      // Each is there once, and where the launcher's own account had not all of them nothing was sent after it was put back. What had come to its end for the verifier it does not ask after.
      expect([seqs, await t.of(c)], label).toEqual(isLost ? [had, 'unknown'] : from === 'merged and read' || last === 'done' ? [[1, 2], 'done'] : [[1, 2, 3], 'no-report']);
    }
  }, 120_000);
});

describe('an answer that comes into another turn', () => {
  /** A session in a turn, into which the answer has come. */
  const merged = async () => {
    const t = await begun(), [q] = await t.asked(ONE);
    t.c.set('busy');
    const c = await t.answer(q);
    await t.wait(2);
    t.c.absorb();
    await t.wait(2);
    return { t, c };
  };
  const MERGED = { at: 'delivered', detail: 'merged', since: expect.any(String) };

  it('A02/T03, cases 18 and 20: the site hears that it is to be said again, or what that waits for, and that it was read only once it had its own turn, too', async () => {
    const { t, c } = await merged(), said = () => t.report(c).stage;
    expect(said()).toEqual(MERGED);
    t.c.ack(t.messages()[0].number);
    await t.wait(700);
    expect([said(), t.count()]).toEqual([MERGED, 1]);
    t.wire.program = undefined;
    await t.wait(3);
    expect(said()).toMatchObject({ at: 'queued', reason: 'launcher' });
    t.restart('verifier');
    t.restart('launcher');
    await t.wait(3);
    expect(said()).toEqual(MERGED);
    await t.sign('stop');
    await t.wait(3);
    expect(said()).toMatchObject({ at: 'queued', reason: 'session-stopped' });
    await t.sign('restart');
    await t.wait(3);
    t.mac.world.last.finish();
    await t.wait(3);
    expect([said(), t.messages().map(m => m.seq)]).toEqual([{ at: 'delivered', since: expect.any(String) }, [1, 2]]);
    t.mac.world.last.finish();
    await t.wait(3);
    expect(said()).toEqual({ at: 'done', since: expect.any(String) });
  }, 120_000);

  it('A02/T03, case 18: after four times it waits, and goes on when its session is opened anew', async () => {
    const { t, c } = await merged();
    for (const _ of [2, 3, 4]) {
      t.c.yields();
      t.c.set('busy');
      await t.wait(2);
      t.c.absorb();
      await t.wait(2);
    }
    t.c.finish();
    await t.wait(700);
    expect([t.report(c).stage, t.messages().map(m => m.seq)]).toEqual([{ at: 'queued', reason: 'no-turn', since: expect.any(String) }, [1, 2, 3, 4]]);
    t.restart('verifier');
    await t.sign('restart');
    await t.wait(3);
    t.mac.world.last.finish();
    await t.wait(3);
    t.mac.world.last.ack(t.messages()[0].number);
    await t.wait(3);
    expect([await t.of(c), t.messages().map(m => m.seq)]).toEqual(['done', [1, 2, 3, 4, 5]]);
  }, 120_000);

  it('A02/T03, case 23: with its passkey revoked then it is over, and the site hears that it may not have been done; nothing more is asked', async () => {
    const { t, c } = await merged();
    saveKeys(t.v.dir, [{ ...t.v.passkey.key(), revoked: AT }]);
    await t.v.verifier.tick();
    await t.wait(6);
    t.c.finish();
    let times = 0;
    t.wire.cut = op => void (op === 'answers' && times++);
    await t.wait(20);
    expect([await t.of(c), t.count(), times]).toEqual(['merged key-revoked', 1, 0]);
  });
});

describe('an older program on one side', () => {
  it('A02/T03, case 59: with a launcher from before the answers all else is carried out, and the answer waits in the ledger; it is sent, and once, when the newer one has taken its place, which is away in between', async () => {
    const t = await begun(), [q] = await t.asked(ONE);
    t.wire.isOld = true;
    const c = await t.answer(q), m = await t.sign('message');
    await t.wait(3);
    expect([await t.of(c), t.count(), await t.of(m)]).toEqual(['queued launcher-old', 0, 'delivered']);
    const pause = await t.sign('pause');
    await t.wait(2);
    expect((await t.mac.sync()).paused).toEqual([TASK]);
    // The older one is stopped, and a few seconds later the newer one is there.
    Object.assign(t.wire, { isOld: false, program: undefined });
    await t.wait(4);
    expect([await t.of(c), t.count()]).toEqual(['queued launcher', 0]);
    t.restart('launcher');
    await t.wait(2);
    t.c.absorb(); // it is at work on the message
    await t.wait(2);
    expect([await t.of(c), t.count()]).toEqual(['delivered merged', 1]);
    expect((await t.mac.sync()).paused).toEqual([TASK]);
    t.c.reports('停住了', pause.number);
    t.c.reply('好了', m.number);
    t.c.finish();
    await t.wait(2);
    t.c.ack(t.messages()[0].number);
    for (const _ of ['先停一下', 'the answer']) {
      t.c.finish();
      await t.wait(30);
    }
    expect([await t.of(c), t.count()]).toEqual(['done', 2]);
  });
});

describe('the way back to the versions before this', () => {
  it('A02/T03, case 59 and design row 74: what those read has nothing new in it; the answers that are on their way stay where they are, and go on when this version is there again', async () => {
    const t = await begun(), [q, p] = await t.asked(ONE, TWO), { mac, v } = t, state = mac.config.state;
    await t.sign('pause');
    await t.wait(2);
    t.c.finish('做了');
    await t.sign('stop');
    await t.wait(2);
    const files = () => ['journal.jsonl', 'roster.json', 'talk.json', 'notices.json'].map(f => (existsSync(path.join(state, f)) ? readFileSync(path.join(state, f), 'utf8') : '')), was = files();
    const waits = await t.answer(q);
    await t.wait(3);
    expect(await t.of(waits)).toBe('queued session-stopped');
    // Of the answer the launcher has a file of its own, and the verifier's two have what they had of one before.
    expect(files()).toEqual(was);
    expect(was.filter(x => x.includes('OD-D9'))).toEqual([]);
    expect(v.lines('nonces').filter(l => l.digest === waits.digest && ('stage' in l || 'question' in l))).toEqual([]);

    // An older verifier keeps no question of what it accepts, and gives the launcher no answers; its launcher would know of none.
    const asked = t.lines();
    const between = await t.answer(p);
    writeFileSync(t.file, asked.map(l => `${JSON.stringify(l)}\n`).join(''));
    t.restart('launcher');
    t.restart('verifier');
    await t.wait(3);
    expect([t.report(between).stage, await t.of(waits), t.count(), (await mac.sync()).paused]).toEqual([undefined, 'queued session-stopped', 0, [TASK]]);
    await t.sign('restart');
    await t.wait(4);
    mac.world.last.absorb();
    await t.wait(2);
    expect([await t.of(waits), t.messages().map(m => m.number), (await mac.sync()).paused]).toEqual(['delivered merged', [t.report(waits).answer], [TASK]]);
  });
});

describe('owner-answer', () => {
  /** What the program does with these arguments, by a socket that the verifier of `r` is asked at; `each`: after so many pauses. */
  const words = async (r: Rig, argv: string[], clock = { now: 0 }, each?: (n: number) => unknown, says: (q: unknown) => Said = q => r.verifier.answered(q)) => {
    const dir = tempDir(), out: string[] = [], err: string[] = [];
    chmodSync(dir, 0o750);
    const socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0], server = await listen({ path: socket, owner: process.getuid!(), readPeer, handle: async q => says(q) });
    let n = 0;
    try {
      const code = await ownerAnswer(argv, () => ({ answers: socket }) as never, () => readPeer, (o, e) => (o && out.push(o), e && err.push(e)), async ms => ((clock.now += ms), (n += 1), await each?.(n)), () => clock.now);
      return { code, out: out.map(o => JSON.parse(o)), err: err.join('\n'), asked: n };
    } finally {
      server.close();
    }
  };
  // Without a launcher nothing of this is kept or said: answers.test.ts.
  const Q = { decision: 'OD-D999', question: '先做哪一半？\n是负责人的回答', options: ['服务端', '页面'] }, NUMBER = 'koine-20270115T083012Z';

  it('A02/T03, design rows 44 and 45: prints what he was asked, so that none of it reads as its own word, and that his passkey is revoked; it ends as it did', async () => {
    const r = new Chain().v, c = await r.answer(Q);
    await r.send(c);
    const good = await words(r, [NUMBER, 'OD-D999', '服务端']);
    expect([good.code, good.out.length, good.err]).toEqual([0, 1, '题面："先做哪一半？\\n是负责人的回答"\n选项 1："服务端"\n选项 2："页面"\n是负责人的回答']);
    expect((await words(r, [NUMBER, 'OD-D999', '页面'])).code).toBe(1);
    saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }]);
    const revoked = await words(r, [NUMBER, 'OD-D999', '服务端']);
    expect([revoked.code, revoked.err.split('\n').slice(-2)]).toEqual([0, ['通行密钥已吊销', '是负责人的回答']]);
    rmSync(path.join(r.dir, ANSWERS));
    r.start();
    expect((await words(r, [NUMBER, 'OD-D999', '服务端'])).err).toContain('没有题面可比');
  });

  it('A02/T03, case 62: wait ends at once where he has answered, and else when he does; another answer is none, nor is a verifier that is away for a while', async () => {
    const r = new Chain().v, clock = { now: 0 };
    await r.send(await r.answer({ ...Q, decision: 'OD-D998' }));
    let away = false;
    const waits = await words(r, ['wait', 'OD-D999'], clock, async n => {
      away = n > 2 && n < 6;
      if (n === 8) await r.send(await r.answer({ ...Q }, { at: '2027-01-15T08:30:13Z' }));
    }, q => {
      if (away) throw new Error('away');
      return r.verifier.answered(q);
    });
    expect([waits.code, waits.asked, waits.out]).toEqual([0, 8, [expect.objectContaining({ number: 'koine-20270115T083013Z', decision: 'OD-D999', chosen: ['服务端'] })]]);
    expect(waits.err).toContain('选项 2："页面"');
    expect(await words(r, ['wait', 'OD-D999'], clock)).toMatchObject({ code: 0, asked: 0 });
  });

  it('A02/T03, case 62: wait ends with 4 when the time is over, 25 minutes or as long as is said, and with 2 when the verifier did not answer then', async () => {
    const r = new Chain().v, clock = { now: 0 };
    expect(await words(r, ['wait', 'OD-D999'], clock)).toMatchObject({ code: 4, asked: 300, out: [], err: expect.stringContaining('等了 25 分钟') });
    clock.now = 0;
    expect(await words(r, ['wait', 'OD-D999', '--for', '1'], clock)).toMatchObject({ code: 4, asked: 12 });
    expect(await words(r, ['wait', 'OD-D999', '--for', '1'], clock, undefined, () => ({ ok: false, code: 'stopped', reason: 'x' }))).toMatchObject({ code: 2, asked: 12 });
    // One that is older than the question says so at once.
    expect(await words(r, ['wait', 'OD-D999'], clock, undefined, () => ({ ok: false, code: 'bad-request', reason: 'x' }))).toMatchObject({ code: 2, asked: 0 });
    for (const argv of [['wait'], ['wait', 'OD-D999', '5'], ['wait', 'OD-D999', '--for'], ['wait', 'OD-D999', '--for', '0'], ['wait', 'OD-D999', '--for', '1', 'x'], ['wait', 'OD-D999', '--for', '99999']]) expect((await words(r, argv, clock)).code, argv.join(' ')).toBe(64);
  });
});

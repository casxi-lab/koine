// `recover` (../recover.ts; koine/0.4/A02/T01, cases 73 to 76): the verifier's files are gone, an old copy or damaged, and are made anew
// from the ledger, with the real ledger agent and its second socket, or, where what is not in the ledger counts, with the real
// launcher (chain.ts). Whatever was signed before does nothing a second time, wherever the recovery is cut off. The same in a real
// terminal is in bundle.test.ts.

import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { listen } from '../../ledger/agent/socket.ts';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import type { Command } from '../../shared/command/command.ts';
import { fingerprint, identify, questionDigest } from '../../shared/command/digest.ts';
import { FakeServer } from '../../tests/ledger/agent-fixture.ts';
import { run } from '../commands.ts';
import { readKeys, saveKeys } from '../keys.ts';
import { type Installed, nextOf } from '../next.ts';
import { recover } from '../recover.ts';
import { holdLock } from '../state.ts';
import { NoAnswer, type Terminal } from '../terminal.ts';
import type { Delivery, Report } from '../verifier.ts';
import { AgentRig, commandsIn } from './agent.ts';
import { Asking, ONE, TWO } from './asking.ts';
import { BASIS, Chain, TASK } from './chain.ts';
import { Passkey } from './passkey.ts';
import { removeDirs, Rig, tempDir } from './rig.ts';

/** The power is gone in the place of that change of a file's name, or its removal: counted from 1, once `until` is set. */
const power = vi.hoisted(() => ({ until: Infinity, changes: 0 }));
/** What was done with the files, in this order, and with which: by its name alone. */
const done = vi.hoisted(() => [] as string[]);
vi.mock('node:fs', async original => {
  const fs = await original<typeof import('node:fs')>(), names = new Map<unknown, string>();
  const name = (file: unknown) => String(names.get(file) ?? file).split('/').at(-1)!;
  /** `f`, noted once it is done. */
  const noted = <A extends unknown[], R>(what: string, f: (...a: A) => R) => (...a: A) => {
    const said = f(...a);
    done.push(`${what} ${name(a[0])}`);
    return said;
  };
  const cut = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => {
    if (++power.changes >= power.until) throw new Error('the power is gone');
    f(...a);
  };
  const openSync = (...a: Parameters<typeof fs.openSync>) => {
    const fd = fs.openSync(...a);
    names.set(fd, String(a[0]));
    return fd;
  };
  return {
    ...fs, openSync, writeFileSync: noted('write', fs.writeFileSync), fsyncSync: noted('fsync', fs.fsyncSync),
    renameSync: cut(noted('rename', fs.renameSync)), unlinkSync: cut(fs.unlinkSync),
  };
});

const ends: (() => void)[] = [];
afterEach(() => {
  power.until = Infinity;
  ends.splice(0).reverse().forEach(end => end());
  removeDirs();
  removeMac();
});

const FILES = ['nonces.jsonl', 'audit.jsonl', 'keys.json'];

/** A verifier as it might be installed, and the lines that it has the owner type. */
const HERE = { node: '/sample/node', bundle: '/sample/lib/verifier.mjs', config: '/sample/etc/config.json', user: '_sample' };
const typed = (...argv: string[]) => ['cd / && sudo -k -u _sample /sample/node /sample/lib/verifier.mjs --config /sample/etc/config.json', ...argv].join(' ');
const AGAIN = typed('recover'), STOP = 'sudo -k launchctl bootout system/sample.verifier', START = (jobs: string) => `sudo -k launchctl bootstrap system ${jobs}/sample.verifier.plist`;
/** Where launchd has its jobs, this one's among them: from the template that the installer fills in. */
function jobsOf({ base = '/sample', label = 'sample.verifier', dir = tempDir() } = {}): string {
  const text = readFileSync(new URL('../../deploy/launchd/verifier.plist', import.meta.url), 'utf8');
  writeFileSync(path.join(dir, `${label}.plist`), text.replaceAll('@LABEL@', label).replaceAll('@USER@', '_sample').replaceAll('@NODE@', '/sample/node').replaceAll('@BASE@', base));
  return dir;
}
const next = (jobs: string, over: Partial<Installed> = {}) => nextOf({ ...HERE, jobs, launchctl: '/usr/bin/false', ...over });

/**
 * The owner at his terminal: he types the number that he is asked for, or `number`, and of each passkey, by its name, what `says` has
 * for it, one after another (`keep`: with the number shown). When it has no more he closes the window.
 */
class Owner implements Terminal {
  readonly said: string[] = [];
  /** What he is to type next. */
  readonly typed: string[] = [];
  /** The names of the passkeys that he was asked about, as often as he was. */
  readonly asked: string[] = [];
  readonly tty: boolean;
  private readonly says: Record<string, string[]>;
  private readonly number?: string;
  constructor(says: Record<string, string[]> = {}, o: { number?: string; tty?: boolean } = {}) {
    this.says = Object.fromEntries(Object.entries(says).map(([k, v]) => [k, [...v]]));
    this.tty = o.tty ?? true;
    this.number = o.number;
  }
  say(line: string): void {
    (/^(cd \/ && )?sudo /.test(line) ? this.typed : this.said).push(line);
  }
  async ask(question: string, how: 'pasted' | 'typed'): Promise<string> {
    expect(how).toBe('typed');
    const number = /^要做，就手打 (\d{4})，/.exec(question);
    if (number) return this.number ?? number[1];
    const name = /^第 \d+ 把，共 \d+ 把：(k\d+)（/.exec(this.said.findLast(l => l.startsWith('第'))!)![1], word = this.says[name]?.shift();
    this.asked.push(name);
    if (word === undefined) throw new NoAnswer('broken off');
    return word === 'keep' ? /keep \d{4}/.exec(question)![0] : word;
  }
  get last(): string {
    return this.said.at(-1)!;
  }
}

const at = (r: Rig) => new Date(r.now).toISOString().replace(/\.\d+Z$/, 'Z');

/** A verifier with the passkeys k1 and k2 on the real agent, and its `recover`. */
async function setup() {
  const second = new Passkey(), server = new FakeServer(), a = await new AgentRig(server).start();
  const r = new Rig(p => [p.key(), second.key('k2')]);
  r.real = a.ledger();
  r.start();
  ends.push(() => (r.verifier.close(), a.close()));
  const config = { ...r.config, ledger: a.socket }, sent: Delivery[] = [], jobs = jobsOf();
  const send = async (c: Command, by = r.passkey): Promise<Report> => {
    const d = { ...(await r.delivery(c)), assertion: await by.signsCommand(c) };
    sent.push(d);
    return r.receive(d);
  };
  const s = {
    r, a, server, second, config, sent, send, jobs,
    /** One signed now. */
    command: (over: Partial<Command> = {}) => r.command({ at: at(r), ...over }),
    answer: async (decision: string) => {
      const q = await a.asks({ decision });
      return r.command({ at: at(r), kind: 'answer', target: { decision }, body: { chosen: [q.options[0]] }, object: await questionDigest(q) });
    },
    recovers: (t: Terminal) => run(['recover'], config, t, () => r.now, next(jobs)),
    enrols: async (p: Passkey) => {
      const said: string[] = [], shown = await fingerprint(p.spki);
      return run(['enrol', 'phone'], config, { say: l => void said.push(l), ask: async (q, how) => (how === 'pasted' ? p.enrols(said[1]) : `${/Type by hand (\d{4}),/.exec(q)![1]} ${shown}`) }, () => r.now);
    },
    /** What the ledger holds, by the digest of each. */
    held: () => commandsIn(server.events),
    /** What the verifier has of each command, by its digest. */
    has: () => new Map((r.verifier as unknown as { state: { entries: Map<string, { status: string; stage?: { at: string } }> } }).state.entries),
  };
  return s;
}
type Setup = Awaited<ReturnType<typeof setup>>;

/**
 * What the owner did in a while: an advance that stands and one that he took back, a dispatch that a batch, hence the ledger, shows no use of,
 * an answer; and an advance by k2, which he then revoked, so that it is void. `copy`: the files as they were after the first of these.
 */
async function lived(s: Setup): Promise<string> {
  const { r, send, command, second } = s, copy = tempDir();
  const crew = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } }, open = await command({ body: { action: 'open-batch', batch: 1, ...crew, basis: BASIS } });
  await send(open);
  for (const f of FILES) cpSync(path.join(r.dir, f), path.join(copy, f));
  r.now += 10_000;
  await send(await command());
  const back = await command();
  await send(back);
  await send(await r.withdrawal(back, { at: at(r) }));
  await send(await s.answer('OD-D999'));
  await send(await command(), second);
  s.a.stored(s.server, 'batch.open', TASK, { batch: 1, criteria: ['D1'], ...crew, command: (await identify(open)).number });
  saveKeys(r.dir, [r.passkey.key(), { ...second.key('k2'), revoked: new Date(r.now).toISOString() }]);
  await r.verifier.tick();
  expect([...s.held().values()].map(c => c.state)).toEqual(['used', 'stands', 'withdrawn', 'stands', 'stands', 'voided']);
  r.verifier.close();
  r.now += 60_000;
  return copy;
}
const HAS = ['handed', 'accepted counted', 'withdrawn', 'accepted', 'accepted', 'voided'];
const shortOf = (s: Setup) => [...s.held().keys()].map(d => s.has().get(d)).map(e => `${e!.status}${e!.stage ? ` ${e!.stage.at}` : ''}`);

const DOUBTED = '上一次恢复留下的记录不能用了：这一次从头来，每一把都重新问。';
const marker = (r: Rig) => path.join(r.dir, 'recovering.json');
const names = (...ids: number[]) => ids.flatMap(id => FILES.map(f => `${f}.before-${id}`));

/** The files of the state directory, each with its inode and what is in it. The locks hold nothing. */
const filesOf = (dir: string): Record<string, string> =>
  Object.fromEntries(readdirSync(dir).filter(f => f !== 'lock' && f !== 'keys.lock').sort().map(f => [f, `${statSync(path.join(dir, f)).ino} ${readFileSync(path.join(dir, f), 'utf8')}`]));

/** After it: the verifier takes what is new and nothing of what there was, and the ledger gets nothing but what is new. */
async function goesOn(s: Setup, key: Passkey): Promise<void> {
  const { r, server } = s, events = server.events.length;
  r.start();
  for (const _ of [1, 2]) expect(await r.verifier.tick()).toBeUndefined();
  expect(r.verifier.halt).toBeUndefined();
  expect(shortOf(s)).toEqual(HAS);
  const before = JSON.stringify([...s.has()].map(([d, e]) => [d, e.status]));
  for (const d of s.sent) await r.receive(d);
  expect(JSON.stringify([...s.has()].map(([d, e]) => [d, e.status]))).toBe(before);
  await r.verifier.tick();
  expect(server.events).toHaveLength(events);
  r.now += 31_000;
  const c = await s.command();
  expect(await s.send(c, key)).toMatchObject({ status: 'accepted' });
  expect(server.events).toHaveLength(events + 1);
  expect(s.held().get((await identify(c)).digest)).toMatchObject({ state: 'stands' });
}

describe('case 73: the way back from each beginning', () => {
  const lose = (r: Rig) => FILES.forEach(f => rmSync(path.join(r.dir, f)));
  it.each<[string, (s: Setup, copy: string) => void, string[]]>([
    ['the directory is empty', s => readdirSync(s.r.dir).forEach(f => rmSync(path.join(s.r.dir, f))), []],
    ['an old copy, from before k2 was revoked', (s, copy) => FILES.forEach(f => cpSync(path.join(copy, f), path.join(s.r.dir, f))), ['k1']],
    ['the registration is gone, and the ledger has a command that is void with its passkey', s => rmSync(path.join(s.r.dir, 'keys.json')), []],
    ['the logs are gone', s => FILES.slice(0, 2).forEach(f => rmSync(path.join(s.r.dir, f))), ['k1']],
    ['one is damaged', s => writeFileSync(path.join(s.r.dir, 'nonces.jsonl'), 'x\n'), ['k1']],
    ['the registration is damaged', s => writeFileSync(path.join(s.r.dir, 'keys.json'), '{"keys":[{}]}'), []],
  ])('%s', async (_, change, asked) => {
    const s = await setup(), { r } = s;
    change(s, await lived(s));
    const found = filesOf(r.dir), owner = new Owner({ k1: ['keep'] });
    expect(await s.recovers(owner)).toBe(0);
    expect(owner.asked).toEqual(asked);
    // What was there is there, under its other name.
    const now = filesOf(r.dir);
    for (const [f, was] of Object.entries(found)) expect(now[`${f}.before-1`]).toBe(was);
    expect(Object.keys(now)).toEqual([...FILES, ...Object.keys(found).map(f => `${f}.before-1`)].sort());
    expect(owner.said.filter(l => /原来的文件/.test(l))).toEqual([Object.keys(found).length > 0 ? '原来的文件都留着，名字后面加了 .before-1。' : '没有找到原来的文件。']);
    expect(owner.said).not.toContain(DOUBTED);

    let key = r.passkey;
    const keys = readKeys(r.dir)!;
    if (asked.length > 0) {
      expect(keys).toEqual([r.passkey.key(), { ...s.second.key('k2'), revoked: expect.any(String) }]);
      expect([owner.last, owner.typed]).toEqual(['恢复做完了，留下 k1。现在把验签器开起来。', [START(s.jobs)]]);
    }
    else {
      expect(keys).toEqual([{ name: 'k1', revoked: expect.any(String) }, { name: 'k2', revoked: expect.any(String) }]);
      expect(owner.last).toContain('先登记一把');
      expect(owner.typed).toEqual([typed('enrol', "'新的一把'"), START(s.jobs)]);
      expect(await s.enrols((key = new Passkey()))).toBe(0);
      expect(readKeys(r.dir)!.map(k => k.name)).toEqual(['k1', 'k2', 'k3']);
    }
    await goesOn(s, key);
  });

  it('the directory itself is gone: he is told what comes first, and nothing is made', async () => {
    const s = await setup(), owner = new Owner();
    await lived(s);
    rmSync(s.r.dir, { recursive: true });
    expect([await s.recovers(owner), owner.said, owner.typed]).toEqual([1, [
      '验签器的数据目录没有了，没有地方可以恢复。先重跑一次安装脚本（让会话给你命令），停下验签器，再来做恢复。什么都没有动。',
    ], []]);
    expect(existsSync(s.r.dir)).toBe(false);
  });

  it('nothing was ever signed, and the registration is gone: then there is none, as at first', async () => {
    const s = await setup(), { r } = s;
    r.verifier.close();
    lose(r);
    expect(await s.recovers(new Owner())).toBe(0);
    expect(existsSync(path.join(r.dir, 'keys.json'))).toBe(false);
    const p = new Passkey();
    expect(await s.enrols(p)).toBe(0);
    r.start();
    // There was nothing to make anew, so it begins like any other.
    expect(await s.send(await s.command(), p)).toMatchObject({ status: 'refused', reason: 'trial' });
    r.now += 31_000;
    expect(await s.send(await s.command(), p)).toMatchObject({ status: 'accepted' });
  });

  it('a second time: what the first one put aside, and what it made, are both still there', async () => {
    const s = await setup(), { r } = s;
    await lived(s);
    expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(0);
    const first = filesOf(r.dir);
    r.now += 1000;
    const again = new Owner({ k1: ['keep'] });
    expect(await s.recovers(again)).toBe(0);
    expect(again.asked).toEqual(['k1']);
    const second = filesOf(r.dir);
    for (const f of FILES) expect([second[`${f}.before-1`], second[`${f}.before-2`]]).toEqual([first[`${f}.before-1`], first[f]]);
    await goesOn(s, r.passkey);
  });
});

describe('a recovery that was begun, and its file', () => {
  const DAY = 24 * 3600 * 1000;

  it('it cannot be read, or lacks something: he is told, and it is all done from the beginning, by the next number', async () => {
    const s = await setup(), { r } = s;
    await lived(s);
    const whole = { id: 1, at: new Date(r.now).toISOString(), aside: true, keys: [r.passkey.key()], keep: { k1: true } }, { publicKey: _, ...part } = r.passkey.key();
    const texts = ['', '{"id":1,"at":"2027', '{}', ...['id', 'at', 'aside', 'keys', 'keep'].map(k => JSON.stringify({ ...whole, [k]: undefined })),
      ...[{ at: 'x' }, { latest: 'x' }, { keys: [part] }, { keep: { k1: 'yes' } }].map(over => JSON.stringify({ ...whole, ...over }))];
    for (const [i, text] of texts.entries()) {
      writeFileSync(marker(r), text, { mode: 0o600 });
      const found = filesOf(r.dir), owner = new Owner({ k1: ['keep'] });
      expect(await s.recovers(owner), text).toBe(0);
      expect([owner.said.filter(l => l === DOUBTED).length, owner.asked], text).toEqual([1, ['k1']]);
      expect(FILES.map(f => filesOf(r.dir)[`${f}.before-${i + 1}`]), text).toEqual(FILES.map(f => found[f]));
      expect(Object.keys(filesOf(r.dir)), text).not.toContain('recovering.json');
      r.now += 1000;
    }
    await goesOn(s, r.passkey);
  });

  it('it cannot be read, and the old audit log has its other name already: by that one the clock is still seen to be behind', async () => {
    const s = await setup(), { r } = s;
    await lived(s);
    const last = r.now + 60_000;
    appendFileSync(path.join(r.dir, 'audit.jsonl'), `${JSON.stringify({ at: new Date(last).toISOString(), what: 'time' })}\n`);
    r.now = last - 20_000;
    // Cut off when the files have their other names, and that is written down.
    Object.assign(power, { until: 6, changes: 0 });
    await expect(s.recovers(new Owner())).rejects.toThrow('the power is gone');
    power.until = Infinity;
    expect(Object.keys(filesOf(r.dir)).filter(f => !f.endsWith('.tmp'))).toEqual([...names(1), 'recovering.json'].sort());
    r.now = last - 31_000;
    // While it can be read, it has that moment itself.
    for (const text of [readFileSync(marker(r), 'utf8'), '']) {
      writeFileSync(marker(r), text);
      const files = filesOf(r.dir), owner = new Owner();
      expect(await s.recovers(owner), text).toBe(1);
      expect(owner.last).toMatch(/^先看这台 Mac 的钟准不准：.*这一次什么都没有动。$/);
      expect(filesOf(r.dir)).toEqual(files);
    }
    r.now = last - 29_000;
    expect(await s.recovers(new Owner())).toBe(0);
    expect(r.lines('nonces').at(-1)).toMatchObject({ at: new Date(last).toISOString() });
  });

  it.each([[true, 'the passkeys written since'], [false, 'files put aside by its number']])('it was put back once the recovery was over (files put aside: %s, and there are %s): what was revoked since stays so and is not asked about, the rest is, and what is there is kept', async aside => {
    const s = await setup(), { r } = s, first = new Owner({ k1: ['keep'], k2: ['keep'] }), say = first.say.bind(first);
    let text = '';
    first.say = line => {
      if (line === 'k2 留下。') text = readFileSync(marker(r), 'utf8');
      say(line);
    };
    r.verifier.close();
    expect(await s.recovers(first)).toBe(0);
    expect(JSON.parse(text)).toMatchObject({ aside: true, keep: { k1: true, k2: true } });
    r.now += 1000;
    expect(await run(['revoke', 'k1'], s.config, new Owner(), () => r.now)).toBe(0);
    const [k1] = readKeys(r.dir)!;
    expect(k1.revoked).toBe(new Date(r.now).toISOString());
    writeFileSync(marker(r), JSON.stringify({ ...JSON.parse(text), ...(aside ? {} : { aside, keep: {} }) }), { mode: 0o600 });
    const found = filesOf(r.dir), again = new Owner({ k2: ['no'] });
    r.now += 1000;
    expect(await s.recovers(again)).toBe(0);
    expect(again.said).toContain(DOUBTED);
    expect(again.asked).toEqual(['k2']);
    expect(readKeys(r.dir)).toEqual([k1, { ...s.second.key('k2'), revoked: expect.any(String) }]);
    const now = filesOf(r.dir);
    expect(Object.keys(now)).toEqual([...FILES, ...names(1, 2)].sort());
    for (const f of FILES) expect([now[`${f}.before-1`], now[`${f}.before-2`]]).toEqual([found[`${f}.before-1`], found[f]]);
  });

  it('it was begun more than a day ago: he is told when, what he said then does not count and is asked again, and that counts for a day', async () => {
    const s = await setup(), { r } = s, begun = r.now;
    r.verifier.close();
    expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(1);
    r.now = begun + DAY;
    const sameDay = new Owner();
    expect([await s.recovers(sameDay), sameDay.asked]).toEqual([1, ['k2']]);
    r.now = begun + DAY + 1000;
    const nextDay = new Owner({ k1: ['no'] });
    expect([await s.recovers(nextDay), nextDay.asked]).toEqual([1, ['k1', 'k2']]);
    expect(nextDay.said).toContain(`上一次恢复是 ${new Date(begun).toLocaleString('sv-SE')} 开始的，隔了一天以上，那时答过的不算，重新问。`);
    r.now += DAY;
    const last = new Owner({ k2: ['keep'] });
    expect([await s.recovers(last), last.asked]).toEqual([0, ['k2']]);
    expect(readKeys(r.dir)!.map(k => k.revoked === undefined)).toEqual([false, true]);
    // The registration, and the number, are those of the first time.
    expect(Object.keys(filesOf(r.dir))).toEqual([...FILES, ...names(1)].sort());
  });

  it('it was begun by a clock that was days ahead: what he said then does not count either', async () => {
    const s = await setup(), { r } = s, right = r.now;
    r.verifier.close();
    r.now = right + 2 * DAY;
    expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(1);
    r.now = right + 1000;
    const again = new Owner();
    expect([await s.recovers(again), again.asked]).toEqual([1, ['k1']]);
  });

  it('each file is on the disk before it takes the place of another', async () => {
    const s = await setup();
    await lived(s);
    done.length = 0;
    expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(0);
    const renamed = done.flatMap((d, i) => (/^rename .*\.tmp$/.test(d) ? [[d.slice(7), done.slice(i - 2, i)]] : [])) as [string, string[]][];
    expect(new Set(renamed.map(([f]) => f))).toEqual(new Set([...FILES, 'recovering.json'].map(f => `${f}.tmp`)));
    for (const [f, before] of renamed) expect(before).toEqual([`write ${f}`, `fsync ${f}`]);
  });
});

describe('what was signed before', () => {
  /** A Mac with a launcher and a session at rest; its verifier is stopped. */
  const mac = async () => {
    const c = await new Chain().opened();
    ends.push(() => c.v.verifier.close());
    return { c, recovers: (t: Terminal) => recover(c.v.config, t, () => c.v.now, c.v.ledger) };
  };
  const KINDS = ['advance', 'dispatch', 'pause', 'resume', 'stop', 'restart', 'answer', 'withdraw'];
  /** One of a kind, `later` seconds after now, as it is delivered. */
  const signed = async (c: Chain, kind: string, later = 0): Promise<Delivery> => {
    const when = new Date(Math.floor(c.v.now / 1000) * 1000 + later * 1000).toISOString().replace('.000', '');
    if (kind === 'answer') return c.v.delivery(await c.v.answer({ decision: `OD-D${900 + later + 60}` }, { at: when }));
    const { command, brief } = await c.command(kind === 'withdraw' ? 'advance' : kind, { later });
    if (kind === 'withdraw') return c.v.delivery(await c.v.withdrawal(command, { at: when }));
    const { brief: _, ...d } = await c.v.delivery(command);
    return { ...d, ...(brief === undefined ? {} : { brief }) };
  };

  it('each kind, never seen by the Mac, comes after the recovery: refused, also from a phone that is 29 seconds fast; after that it is taken', async () => {
    const { c, recovers } = await mac(), before: Delivery[] = [];
    for (const later of [-20, 0, 29]) for (const kind of KINDS) before.push(await signed(c, kind, later));
    c.v.verifier.close();
    const { length } = c.v.ledger.written, given = c.wire.given.length;
    expect(await recovers(new Owner({ k1: ['keep'] }))).toBe(0);
    c.restart('verifier');
    for (const d of before) expect(await c.v.receive(d)).toMatchObject({ status: 'refused', reason: 'before-recovery' });
    await c.wait(60);
    for (const d of before) expect(await c.v.receive(d)).toMatchObject({ status: 'refused' });
    await c.wait(2);
    expect([c.v.ledger.written.length, c.wire.given.length]).toEqual([length, given]);
    // The same kinds, signed now.
    for (const kind of ['answer', 'pause', 'withdraw']) expect(await c.v.receive(await signed(c, kind)), kind).toMatchObject({ status: 'accepted' });
  });

  it('what was signed while he looked at his passkeys is before the end, too', async () => {
    const { c, recovers } = await mac();
    c.v.verifier.close();
    // He is away for an hour before he answers.
    const slow = new Owner({ k1: ['keep'] }), ask = slow.ask.bind(slow);
    slow.ask = async (question, how) => {
      if (/keep/.test(question)) c.mac.world.now += 3_600_000;
      return ask(question, how);
    };
    expect(await recovers(slow)).toBe(0);
    const between = await signed(c, 'answer', -60), late = await signed(c, 'pause', -60);
    c.restart('verifier');
    for (const d of [between, late]) expect(await c.v.receive(d)).toMatchObject({ status: 'refused', reason: 'before-recovery' });
  });

  it('case 76: a dispatch that was done, in files from before it was carried out: sent again, or its command signed again, it is not done again; nor by the launcher, asked straight', async () => {
    const c = new Chain(), copy = tempDir();
    ends.push(() => c.v.verifier.close());
    c.says({ step: { kind: 'start' } });
    const { command, brief } = await c.command('dispatch'), { brief: _, ...d } = await c.v.delivery(command);
    const first = await c.v.receive({ ...d, brief });
    expect(first).toMatchObject({ status: 'accepted' });
    for (const f of FILES) cpSync(path.join(c.v.dir, f), path.join(copy, f));
    await c.wait(2);
    c.mac.world.last.finish('做了');
    await c.wait(2);
    const { number } = await identify(command), sessions = c.mac.world.claudes.length;
    expect([await c.of(first), c.got({ number })]).toEqual(['done', 1]);

    c.v.verifier.close();
    for (const f of FILES) cpSync(path.join(copy, f), path.join(c.v.dir, f));
    expect(await recover(c.v.config, new Owner({ k1: ['keep'] }), () => c.v.now, c.v.ledger)).toBe(0);
    c.restart('verifier');
    await c.wait(2);
    expect(await c.of(first)).toBe('counted');
    // The same once more; and the same command with another signature under it.
    for (const again of [{ ...d, brief }, { ...(await c.v.delivery(command)), brief }]) expect(await c.v.receive(again)).toMatchObject({ status: 'accepted', stage: { at: 'counted' } });
    await c.wait(20);
    expect([await c.of(first), c.got({ number }), c.mac.world.claudes.length]).toEqual(['counted', 1, sessions]);
    // Past the verifier, with the files as they were put back: the launcher knows it.
    await c.wire.do({ command: d.command, brief, until: c.mac.world.now + 10_000, process: (await c.wire.sync({ results: [], follow: [] } as never)).process });
    c.mac.wait(5);
    expect([c.got({ number }), c.mac.world.claudes.length]).toEqual([1, sessions]);
  });

  it('case 76: nor by a new command for the same task: it waits while the session of the first one is at it, and is not done once the ledger has the start', async () => {
    const c = new Chain();
    ends.push(() => c.v.verifier.close());
    c.says({ step: { kind: 'start' } });
    const first = await c.sign('dispatch');
    await c.wait(2);
    expect(await c.of(first)).toBe('delivered');
    c.v.verifier.close();
    readdirSync(c.v.dir).forEach(f => rmSync(path.join(c.v.dir, f)));
    expect(await recover(c.v.config, new Owner(), () => c.v.now, c.v.ledger)).toBe(0);
    saveKeys(c.v.dir, [...readKeys(c.v.dir)!, c.v.passkey.key('k2')]);
    c.restart('verifier');
    await c.wait(40);
    const again = await c.sign('dispatch');
    await c.wait(5);
    expect([await c.of(first), await c.of(again), c.got(again), c.mac.world.claudes.length]).toEqual(['counted', 'queued busy', 0, 1]);
    c.says({ step: { kind: 'in-flight', batch: 1 } });
    c.mac.world.last.finish('做了');
    await c.wait(5);
    expect([await c.of(again), c.got(again), c.mac.world.claudes.length]).toEqual(['not-done premise', 0, 1]);
  });

  it('koine/0.4/A02/T03, case 22: no answer is sent again that was over, and none of which no question is kept; the one that still waits for its session gets there, once', async () => {
    const t = await new Asking().begin(), [q, p, x] = await t.asked(ONE, TWO, { ...ONE, question: '哪一天？' });
    ends.push(() => t.v.verifier.close());
    const over = await t.answer(q);
    await t.wait(3);
    t.c.ack(t.messages()[0].number);
    await t.wait(2);
    const old = await t.answer(p);
    await t.wait(3);
    await t.sign('stop');
    await t.wait(3);
    const waits = await t.answer(x);
    await t.wait(2);
    expect([await t.of(over), await t.of(waits), t.count()]).toEqual(['done', 'queued session-stopped', 2]);
    t.v.verifier.close();
    // As if the second had been accepted by an older version.
    writeFileSync(t.file, t.lines().filter(l => l.digest !== old.digest).map(l => `${JSON.stringify(l)}\n`).join(''));
    const kept = readFileSync(t.file, 'utf8');
    expect(await recover(t.v.config, new Owner({ k1: ['keep'] }), () => t.v.now, t.v.ledger)).toBe(0);
    expect(readFileSync(t.file, 'utf8')).toBe(kept);
    t.restart('verifier');
    await t.wait(3);
    expect([await t.of(over), t.report(old).stage, await t.of(waits), t.count()]).toEqual(['done', undefined, 'queued session-stopped', 2]);
    await t.wait(40);
    await t.sign('restart');
    await t.wait(4);
    t.mac.world.last.finish(); // what it was told of the restart
    await t.wait(2);
    expect([await t.of(over), t.report(old), await t.of(waits), t.messages().map(m => m.number)]).toEqual(['done', expect.objectContaining({ status: 'accepted' }), 'delivered', [over, old, waits].map(c => t.report(c).answer)]);
  });
});

describe('case 74: passkey by passkey', () => {
  it.each<[string, string[], boolean]>([
    ['the number that is shown', ['keep'], true], ['anything else, and then the number', ['yes', 'keep'], true], ['a no', ['no'], false],
    ['Enter, twice', ['', ''], false], ['other words, twice', ['keep', 'keep'].map(() => '留'), false], ['the word without the number', ['keep k1', 'keep 0'], false],
  ])('%s', async (_, says, kept) => {
    const s = await setup(), { r } = s;
    r.verifier.close();
    const owner = new Owner({ k1: says, k2: ['no'] });
    expect(await s.recovers(owner)).toBe(0);
    expect(owner.asked.filter(k => k === 'k1')).toHaveLength(says.length);
    expect(readKeys(r.dir)!.map(k => k.revoked === undefined)).toEqual([kept, false]);
    r.start();
    r.now += 31_000;
    expect(await s.send(await s.command())).toMatchObject(kept ? { status: 'accepted' } : { status: 'refused', reason: 'key-revoked' });
    expect(await s.send(await s.command(), s.second)).toMatchObject({ status: 'refused', reason: 'key-revoked' });
  });

  it('he closes the window at the second: nothing is taken, no other command runs, and the next run asks of that one and not of the first', async () => {
    const s = await setup(), { r } = s;
    r.verifier.close();
    const first = new Owner({ k1: ['no'] });
    expect(await s.recovers(first)).toBe(1);
    expect(first.asked).toEqual(['k1', 'k2']);
    expect(first.typed).toEqual([AGAIN]);
    r.start();
    expect((await r.halted(await r.delivery(await s.command()))).code).toBe('recovering');
    r.verifier.close();
    const files = filesOf(r.dir);
    for (const argv of [['keys'], ['status'], ['enrol', 'x'], ['revoke', 'k2'], ['resume-clock']]) {
      const other = new Owner();
      expect([await run(argv, s.config, other, () => r.now, next(s.jobs)), other.last, other.typed], argv[0]).toEqual([1, '恢复还没有做完。先把 recover 做完，再用别的命令。', [AGAIN]]);
    }
    expect(filesOf(r.dir)).toEqual(files);
    const then = new Owner({ k1: ['keep'], k2: ['keep'] });
    expect(await s.recovers(then)).toBe(0);
    expect(then.asked).toEqual(['k2']);
    expect(then.said.find(l => l.includes('你已经答过'))).toMatch(/k1 不留。$/);
    expect(readKeys(r.dir)!.map(k => k.revoked === undefined)).toEqual([false, true]);
  });

  it('one that the ledger says was revoked is not asked about, and is named', async () => {
    const s = await setup(), copy = await lived(s);
    for (const f of FILES) cpSync(path.join(copy, f), path.join(s.r.dir, f));
    const owner = new Owner({ k1: ['no'], k2: ['keep'] });
    expect(await s.recovers(owner)).toBe(0);
    expect(owner.asked).toEqual(['k1']);
    expect(owner.said.find(l => l.startsWith('k2（test）'))).toContain('已经吊销');
    // What stands there is not void now that its passkey is not kept, there or here: it may have been done.
    const events = s.server.events.length;
    s.r.start();
    for (const _ of [1, 2, 3]) await s.r.verifier.tick();
    expect(shortOf(s)).toEqual(HAS);
    expect(s.server.events).toHaveLength(events);
  });

  it('a passkey that is a name alone opens nothing, is listed as one, and is no passkey if it is not revoked', async () => {
    const s = await setup(), { r } = s;
    await lived(s);
    rmSync(path.join(r.dir, 'keys.json'));
    expect(await s.recovers(new Owner())).toBe(0);
    r.start();
    r.now += 31_000;
    expect(await r.verifier.holds()).toMatchObject({ keys: [] });
    expect(r.verifier.stillCounts()).toEqual([]);
    for (const p of [r.passkey, s.second]) expect(await s.send(await s.command(), p)).toMatchObject({ status: 'refused', reason: 'key-unknown' });
    const t = new Owner();
    expect([await run(['keys'], s.config, t, () => r.now), await run(['status'], s.config, t, () => r.now), await run(['revoke', 'k1'], s.config, t, () => r.now)]).toEqual([0, 3, 1]);
    expect(t.said).toEqual(expect.arrayContaining([expect.stringMatching(/^k1 {2}its registration was lost/), '  k2  登记找不到了，算已经吊销', 'no passkey k1 is in use']));
    for (const change of [{ revoked: undefined }, { id: r.passkey.id }, { id: r.passkey.id, publicKey: r.passkey.key().publicKey }]) {
      const [k1, k2] = readKeys(r.dir)!;
      writeFileSync(path.join(r.dir, 'keys.json'), JSON.stringify({ keys: [{ ...k1, ...change }, k2] }));
      expect(() => readKeys(r.dir), JSON.stringify(change)).toThrow('does not hold registered keys');
      saveKeys(r.dir, [k1, k2]);
    }
  });
});

describe('cases 74 and 75: not begun, or not finished', () => {
  it('nothing is touched where it is no terminal, the number is wrong, there is no ledger, the verifier or another command is open, or the ledger agent gives not all', async () => {
    const s = await setup(), { r, a } = s;
    await lived(s);
    const files = filesOf(r.dir), dir = tempDir(), socket = path.join(path.relative('', dir), 's');
    const other = async (handle: (r: unknown) => Promise<object>) => {
      const l = await listen({ path: socket, owner: process.getuid!(), readPeer: () => ({ uid: process.getuid!(), gid: 0, pid: 0 }), handle: handle as never, mode: 0o600 });
      ends.push(() => l.close());
      return () => l.close();
    };
    const tries: [string, () => Promise<number>, RegExp, string[]?][] = [
      ['no terminal', () => s.recovers((t = new Owner({}, { tty: false }))), /只能由你本人/],
      ['another number', () => s.recovers((t = new Owner({}, { number: '0000' }))), /不是这四个数字/],
      ['nothing typed', () => s.recovers((t = new Owner({}, { number: '' }))), /不是这四个数字/],
      ['no ledger', () => run(['recover'], r.config, (t = new Owner()), () => r.now, next(s.jobs)), /没有接台账/],
    ];
    let t!: Owner;
    for (const lock of ['lock', 'keys.lock']) tries.push([lock, async () => {
      const held = holdLock(path.join(r.dir, lock));
      return s.recovers((t = new Owner())).finally(() => held.close());
    }, /验签器还开着/, [STOP, AGAIN]]);
    for (const [what, handle, re] of [
      ['an older agent', async () => ({ ok: false, code: 'bad-request', reason: 'no operation commands' }), /程序是旧的.*再来做一次（告诉会话）/],
      ['an agent that cannot tell', async () => ({ ok: false, code: 'busy', reason: 'homelab does not answer' }), /问不到台账/],
      ['the first page, and then no more', async (q: any) => {
        const all: any = await a.agent.owner({ op: 'commands', from: 0 });
        return { ok: true, commands: { of: all.commands.of, page: q.from === 0 ? all.commands.page.slice(0, 2) : [] } };
      }, /没有问全/],
      ['another ledger from the second page on', async (q: any) => {
        const all: any = await a.agent.owner({ op: 'commands', from: q.from });
        return { ok: true, commands: { of: q.from === 0 ? all.commands.of : 'f'.repeat(64), page: all.commands.page.slice(0, q.from === 0 ? 2 : undefined) } };
      }, /没有问全/],
    ] as [string, (q: unknown) => Promise<object>, RegExp][]) tries.push([what, async () => {
      const close = await other(handle);
      return run(['recover'], { ...r.config, ledger: socket }, (t = new Owner()), () => r.now, next(s.jobs)).finally(close);
    }, re, [AGAIN]]);
    tries.push(['no agent', async () => (a.close(), s.recovers((t = new Owner()))), /问不到台账/, [AGAIN]]);
    for (const [what, act, re, lines = []] of tries) {
      expect(await act(), what).toBe(1);
      expect(t.last, what).toMatch(re);
      expect(t.last, what).toMatch(/什么都没有动。$/);
      expect(t.typed, what).toEqual(lines);
      expect(filesOf(r.dir), what).toEqual(files);
    }
  });

  it('the clock is behind the last command, or the last line of the old audit that can be read: he is told, and nothing is touched', async () => {
    const s = await setup(), { r } = s;
    await lived(s);
    const files = filesOf(r.dir), right = r.now;
    // The last line is of a minute ago, and the last command of a little before that.
    r.now = right - 60_000 - 31_000;
    const t = new Owner({ k1: ['keep'] });
    expect(await s.recovers(t)).toBe(1);
    const last = new Date(right - 60_000).toLocaleString('sv-SE');
    expect([t.said.at(-2), t.last, t.typed]).toEqual([
      `这台 Mac 的钟现在是 ${new Date(r.now).toLocaleString('sv-SE')}，而记录里已经有 ${last} 的事。`,
      `先看这台 Mac 的钟准不准：慢了就校准；是准的，就等过了 ${last} 再来做。这一次什么都没有动。`, [AGAIN],
    ]);
    expect(filesOf(r.dir)).toEqual(files);
    // The log says that it was seen later than any command, and what is damaged after that is passed by.
    appendFileSync(path.join(r.dir, 'audit.jsonl'), `${JSON.stringify({ at: new Date(right + 60_000).toISOString(), what: 'time' })}\nnot a line\n`);
    r.now = right;
    expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(1);
    // Within what a clock may be behind, the later moment is what counts.
    r.now = right + 40_000;
    expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(0);
    expect(r.lines('nonces').at(-1)).toEqual({ at: new Date(right + 60_000).toISOString(), writes: true, recovered: true });
    r.start();
    r.now = right + 95_000;
    expect(await s.send(await s.command({ at: new Date(right + 89_000).toISOString().replace('.000', '') }))).toMatchObject({ status: 'refused', reason: 'before-recovery' });
    expect(await s.send(await s.command())).toMatchObject({ status: 'accepted' });
  });

  it('cut off at any change of a file, begun again, and cut off again: the verifier takes nothing until it is finished, and no answer is asked for twice, but where the passkeys were written already', async () => {
    let cuts = 0;
    for (let nth = 1; ; nth++) {
      const s = await setup(), { r } = s, copy = await lived(s);
      // k2 is in use, by the old copy and by the ledger's word that it is not: k1 alone is asked about. And one more passkey.
      const third = new Passkey();
      for (const f of FILES) cpSync(path.join(copy, f), path.join(r.dir, f));
      saveKeys(r.dir, [...readKeys(r.dir)!, third.key('k3')]);
      let found = filesOf(r.dir);
      const says = { k1: ['keep'], k3: ['no'] }, asked: string[] = [], said: string[] = [];
      const goes = async (until: number) => {
        const t = new Owner(says);
        Object.assign(power, { until, changes: 0 });
        const code = await s.recovers(t).catch((e: Error) => e.message);
        power.until = Infinity;
        asked.push(...t.asked);
        said.push(...t.said);
        return code;
      };
      const whole = async () => {
        // Its beginning is on the disk before anything is changed, and its end after everything is.
        const now = filesOf(r.dir), begun = 'recovering.json' in now;
        if (!begun) expect(FILES.map(f => now[f])).toEqual(FILES.map(f => found[f]));
        r.start();
        const halt = await r.halted(await r.delivery(await s.command()));
        expect(halt.code, `${nth}`).toBe(begun ? 'recovering' : 'files-old');
        r.verifier.close();
        // The verifier writes that it was started, and what it was given, where it is not stopped before that.
        if (!begun) found = filesOf(r.dir);
        // As it was found, by one name or the other.
        for (const f of FILES) expect([filesOf(r.dir)[f], filesOf(r.dir)[`${f}.before-1`]], `${nth} ${f}`).toContain(found[f]);
      };
      const first = await goes(nth);
      if (first === 0) break;
      cuts += 1;
      expect(first).toBe('the power is gone');
      const isWritten = [...FILES, ...names(1)].every(f => f in filesOf(r.dir));
      await whole();
      const second = await goes(nth);
      if (second !== 0) {
        await whole();
        expect(await goes(Infinity)).toBe(0);
      }
      // What he had said when it was cut off is lost only where that could not be written down.
      expect(asked.filter((k, i) => asked.indexOf(k) !== i).length, `${nth}: ${asked}`).toBeLessThanOrEqual(2);
      expect([said.includes(DOUBTED), Object.keys(filesOf(r.dir)).filter(f => !FILES.includes(f)).sort()], `${nth}`).toEqual([isWritten, names(...(isWritten ? [1, 2] : [1])).sort()]);
      if (isWritten) expect([nth, asked]).toEqual([13, ['k1', 'k3', 'k1']]);
      expect(readKeys(r.dir)!.map(k => k.revoked === undefined)).toEqual([true, false, false]);
      await goesOn(s, r.passkey);
    }
    // The beginning, three names, that they are done, two logs, two answers, two logs, the passkeys, the end.
    expect(cuts).toBe(13);
  }, 60_000);
});

describe('the clock was ahead when he recovered', () => {
  const DAY = 24 * 3600 * 1000;
  /** The files of a recovery that was made by a clock 40 days ahead; and the clock is right again. */
  const ahead = async () => {
    const s = await setup(), { r } = s, right = r.now;
    expect(await s.send(await s.command())).toMatchObject({ status: 'accepted' });
    r.now = right + 40 * DAY;
    await r.verifier.noteTime();
    r.verifier.close();
    expect(await s.recovers(new Owner({ k1: ['keep'], k2: ['keep'] }))).toBe(0);
    r.now = right + 3600_000;
    return s;
  };

  it('and he says that it is right now: what he signs is before that recovery, and one more makes it good', async () => {
    const s = await ahead(), { r } = s;
    expect(await s.recovers(new Owner())).toBe(1);
    expect(await run(['resume-clock'], s.config, { say: () => {}, ask: async () => 'yes' }, () => r.now)).toBe(0);
    r.start();
    expect(await s.send(await s.command())).toMatchObject({ status: 'refused', reason: 'before-recovery' });
    r.verifier.close();
    expect(await s.recovers(new Owner({ k1: ['keep'], k2: ['keep'] }))).toBe(0);
    r.now += 31_000;
    r.start();
    expect(await s.send(await s.command())).toMatchObject({ status: 'accepted' });
  });

  it('and what he said of the clock before that, in an older copy of the log, does not hold for it; nor does it where that does not say of which moment', async () => {
    const s = await ahead(), { r } = s, resumed = { at: new Date(r.now).toISOString(), what: 'clock-resumed' }, was = new Date(r.now + DAY).toISOString();
    for (const line of [{ ...resumed, was }, resumed, { ...resumed, was: 'x' }]) {
      writeFileSync(path.join(r.dir, 'audit.jsonl'), `${JSON.stringify({ at: was, what: 'time' })}\n${JSON.stringify(line)}\n`);
      const files = filesOf(r.dir);
      expect(await s.recovers(new Owner()), JSON.stringify(line)).toBe(1);
      expect(filesOf(r.dir)).toEqual(files);
    }
  });

  it('and the log in which he says that it is right was put aside as the tenth, after the ninth', async () => {
    const s = await ahead(), { r } = s, log = (name: string) => path.join(r.dir, name);
    const was = r.last.at as string;
    renameSync(log('audit.jsonl.before-1'), log('audit.jsonl.before-9'));
    renameSync(log('audit.jsonl'), log('audit.jsonl.before-10'));
    appendFileSync(log('audit.jsonl.before-10'), `${JSON.stringify({ at: new Date(r.now).toISOString(), what: 'clock-resumed', was })}\n`);
    expect(await s.recovers(new Owner({ k1: ['keep'], k2: ['keep'] }))).toBe(0);
  });
});

describe('what the owner is to type next, whole', () => {
  it('as this verifier is installed; its job is the one whose file starts this bundle with this config, and none is named when that is not one', () => {
    const jobs = jobsOf();
    jobsOf({ label: 'other.verifier', base: '/other', dir: jobs });
    writeFileSync(path.join(jobs, 'none.plist'), 'x');
    expect([next(jobs).run('revoke', 'k1'), next(jobs).stop(), next(jobs).start()]).toEqual([typed('revoke', 'k1'), STOP, START(jobs)]);
    // It has stopped taking commands, and runs.
    expect(next(jobs, { launchctl: '/usr/bin/true' }).start()).toBe('sudo -k launchctl kickstart -k system/sample.verifier');
    const unknown = (n: ReturnType<typeof next>) => expect([n.stop(), n.start()]).toEqual(Array(2).fill(expect.stringContaining('告诉会话')));
    unknown(next(jobs, { config: '/sample/etc/another.json' }));
    unknown(next(path.join(jobs, 'gone')));
    unknown(next(jobsOf({ label: 'sample.again', dir: jobs })));
  });

  it('a shell reads it as it was meant, whatever is in a path or a name', () => {
    const odd = { node: '/a b/node', bundle: "/it's/$HOME/verifier.mjs", config: '/say "x"/`c`\\.json', user: '_sample' };
    const line = nextOf(odd).run('enrol', '新的 *').replace('sudo ', 'printf "%s\\n" ');
    expect(execFileSync('/bin/sh', ['-c', line], { encoding: 'utf8' }).split('\n')).toEqual(['-k', '-u', '_sample', odd.node, odd.bundle, '--config', odd.config, 'enrol', '新的 *', '']);
  });

  it('one that he kept the last time is named with the line that revokes it', async () => {
    const s = await setup();
    s.r.verifier.close();
    expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(1);
    const then = new Owner({ k2: ['no'] });
    expect(await s.recovers(then)).toBe(0);
    expect(then.said.find(l => l.includes('你已经答过'))).toMatch(/k1 留下。留下的不对，就在做完以后把它吊销：$/);
    expect(then.typed).toEqual([typed('revoke', 'k1'), START(s.jobs)]);
  });
});

it('a file that a recovery wrote before it said so there is read as a trial\'s', async () => {
  const s = await setup(), { r } = s, early = await s.command();
  await lived(s);
  const d = { ...(await r.delivery(early)), assertion: await r.passkey.signsCommand(early) };
  expect(await s.recovers(new Owner({ k1: ['keep'] }))).toBe(0);
  const [nonces, audit] = FILES.map(f => path.join(r.dir, f)), text = readFileSync(nonces, 'utf8'), seen = readFileSync(audit, 'utf8');
  for (const [is, reason] of [[text, 'before-recovery'], [text.replace(',"recovered":true', ''), 'trial']]) {
    writeFileSync(nonces, is);
    writeFileSync(audit, seen);
    r.start();
    expect(await r.receive(d)).toMatchObject({ status: 'refused', reason });
    r.verifier.close();
  }
});

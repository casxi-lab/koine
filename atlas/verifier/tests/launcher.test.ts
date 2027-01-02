// The launcher's socket as the verifier uses it (../launcher.ts; koine/0.4/A02/T01, design rows 8 to 10): who is at the other end is looked at
// before a byte is sent, and what does not answer, or answers something else, has said nothing.

import { chmodSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { AppReport, AppSession, DoAnswer, Given, LeadReport, Memory, NoticesReport, Seats, SessionReport, SyncAnswer, Tuning, Unwritten } from '../../launcher/protocol.ts';
import { AT_ONCE as NOTICES } from '../../launcher/notices.ts';
import { AT_ONCE } from '../../launcher/talk.ts';
import { SHOWN as UNWRITTEN } from '../../launcher/unwritten.ts';
import { listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import type { Stage } from '../../shared/command/stages.ts';
import { unfit } from '../../shared/session-text.ts';
import { Carrier, type LauncherReport, ROOM } from '../carry.ts';
import { parseConfig } from '../config.ts';
import { LauncherSocket, NOT_SHOWN, TAKEN } from '../launcher.ts';
import { type Report, Unavailable } from '../verifier.ts';
import { removeDirs, tempDir } from './rig.ts';

const readPeer = loadPeercred(PEERCRED_PATH), me = process.getuid!();
const ends: (() => unknown)[] = [];
afterEach(() => {
  ends.splice(0).forEach(f => f());
  removeDirs();
});

const SYNC: SyncAnswer = { ok: true, process: 'p', journal: { id: 'j', lines: 1, last: 'x' }, sessions: [], paused: [], tasks: [], seats: { total: [0, 6], accounts: { 1: [0, 3] } }, memory: { swap: null, programs: [] }, commands: {} };
/** What the launcher's tests, the server's and the page's read too. */
const REPORTS = JSON.parse(readFileSync(new URL('../../tests/fixtures/launcher/reports.json', import.meta.url), 'utf8'));
const GIVEN: Given = { digest: 'f'.repeat(64), number: 'koine-20270115T083012Z', decision: 'OD-D901', at: '2027-01-15T08:30:12Z', question: '样例', options: ['甲'], chosen: ['甲'] };
const ASK = { tasks: {}, done: [], commands: [] }, DO = { command: 'the text of a command', until: 5, process: 'p' };

/** A socket in a directory of the launcher's; `mode` is the directory's, and `owner` whom it answers. */
async function at(answer: (r: any) => unknown, mode = 0o750, owner = me) {
  const dir = tempDir(), socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0], asked: any[] = [], log: string[] = [];
  chmodSync(dir, mode);
  const server = await listen({ path: socket, owner, readPeer, handle: async r => (asked.push(r), answer(r)) });
  ends.push(() => server.close());
  return { socket, dir, asked, log, launcher: (peer = readPeer) => new LauncherSocket(socket, { readPeer: peer, log: l => void log.push(l) }) };
}
const none = async (p: Promise<unknown>) => expect(await p.catch(e => e)).toBeInstanceOf(Unavailable);

describe('the launcher\'s socket', () => {
  it('asks and is answered', async () => {
    const s = await at(r => (r.op === 'sync' ? SYNC : { ok: true, state: 'received' }));
    expect([await s.launcher().sync(ASK), await s.launcher().do(DO)]).toEqual([SYNC, { ok: true, state: 'received' }]);
    expect([s.asked, s.log]).toEqual([[{ op: 'sync', ...ASK }, { op: 'do', ...DO }], []]);
  });

  it('sends nothing to another user than the directory\'s, nor where others may read or its group may write', async () => {
    const other = await at(() => SYNC);
    await none(other.launcher(() => ({ uid: me + 1, gid: 0, pid: 0 })).sync(ASK));
    expect(other.log).toEqual([expect.stringMatching(/^no answer from the launcher: uid \d+ is at the socket, and its directory is uid \d+'s$/)]);
    const wide = [];
    for (const mode of [0o770, 0o755, 0o751]) wide.push(await at(() => SYNC, mode));
    for (const s of wide) {
      await none(s.launcher().do(DO));
      expect(s.log).toHaveLength(1);
    }
    expect([other, ...wide].flatMap(s => s.asked)).toEqual([]);
  });

  it('takes nothing that is no answer, says why once, and never what was signed', async () => {
    const answers: unknown[] = [
      { ...SYNC, sessions: {} }, { ...SYNC, commands: [] }, { ...SYNC, paused: 'x' }, { ...SYNC, tasks: undefined }, { ...SYNC, journal: {} }, { ...SYNC, journal: { ...SYNC.journal, lines: 0 } }, { ok: false, code: 'bad-request', reason: 'no' }, 5,
    ];
    let next: unknown;
    const s = await at(() => next), launcher = s.launcher();
    for (next of answers) await none(launcher.sync(ASK));
    for (next of [{ ok: true, state: 'finished' }, { ok: true, state: 'none' }, { ok: false, code: 'wait', why: 'A sentence.' }, { ok: false, code: 'other' }]) await none(launcher.do(DO));
    expect(s.log).toEqual([
      'no answer from the launcher: its answer is not one to sync', 'no answer from the launcher: no', expect.stringMatching(/^no answer from the launcher: /), 'no answer from the launcher: its answer is not one to do',
    ]);
    expect(s.log.join()).not.toContain(DO.command);
  });

  it('case 10: what it does not understand of one command is that one\'s alone, and the file that is not as packaged has its name', async () => {
    const files = ['channel.mjs', 'mcp.json', 'prompt.md', 'prompt-ultracode.md'], digests = [...'0123456789'].map(d => d.repeat(64)), not = (detail: string) => ({ state: 'not-done', reason: 'not-opened', detail });
    const said = [...files.map(not), { state: 'not-done', reason: 'A sentence.', detail: '/a/path' }, { state: 'finished' }, 5, { state: 'delivered', over: true, text: 'x' }, { state: 'none' }];
    const s = await at(r => (r.op === 'sync' ? { ...SYNC, commands: Object.fromEntries(said.map((v, i) => [digests[i], v])) } : { ok: true, ...not('/a/path') }));
    const { commands } = await s.launcher().sync({ ...ASK, commands: digests });
    expect(digests.map(d => commands[d])).toEqual([...files.map(not), { state: 'not-done' }, { state: 'unknown' }, { state: 'unknown' }, { state: 'delivered', over: true }, { state: 'none' }, { state: 'unknown' }]);
    expect(await s.launcher().do(DO)).toEqual({ ok: true, state: 'not-done', reason: 'not-opened' });
  });

  it('of a session it leaves out what the site would not take, and one alone of which it is not said what it is', async () => {
    const good: SessionReport = {
      session: '0a1b2c3d', task: 'koine/0.4/A02/T01', account: 1, status: 'busy', dialog: false, otherVersion: false, oldChannel: false,
      asked: { model: 'sample-5-5', effort: 'medium', ultracode: false }, actual: { model: 'sample-5-5[1m]', effort: null, ultracode: null },
    };
    const odd = { ...good, status: 'asleep', context: 101, dialog: 1, title: 'x', asked: undefined, actual: { model: 'a b', effort: 'Very high', ultracode: 'on' } };
    const s = await at(() => ({ ...SYNC, sessions: [good, odd, { ...good, session: '/a/path' }, { ...good, task: 'x' }, { ...good, account: 10 }, 5], paused: [good.task, 'x', 5] }));
    const { sessions, paused } = await s.launcher().sync(ASK), nothing = { model: null, effort: null, ultracode: null };
    expect([sessions, paused]).toEqual([[good, { ...good, status: 'unread', asked: nothing, actual: nothing }], [good.task]]);
  });

  it('gives the seats and the memory as they are, and leaves out what is not of their form', async () => {
    let next: object = {};
    const s = await at(() => ({ ...SYNC, ...next })), launcher = s.launcher();
    for (const name of ['counted', 'unread']) {
      const { answers: _, ...said } = REPORTS[name];
      next = said;
      expect(await launcher.sync(ASK), name).toMatchObject(said);
    }
    for (const seats of [{ unread: [] }, { unread: [10] }, { total: [1], accounts: {} }, { total: [1, 6], accounts: { 10: [1, 3] } }, { total: [1, 6], accounts: { 1: [1, -3] } }, { total: [1, 6] }, 5]) {
      next = { seats };
      expect(await launcher.sync(ASK), JSON.stringify(seats)).not.toHaveProperty('seats');
    }
    for (const memory of [{ swap: 'full', programs: [] }, { swap: null }, { swap: null, programs: 'many' }, 5]) {
      next = { memory };
      expect(await launcher.sync(ASK), JSON.stringify(memory)).not.toHaveProperty('memory');
    }
    const unseen = ['a\nb', 'a\u0085b', 'a\u200bb', 'a\u202eb', 'a\u2028b', 'a\u2029b', 'a\u{e0041}b'];
    next = { memory: { swap: null, programs: [{ name: '/a/path', mb: 1 }, { name: 'sample', mb: 7168, pid: 5 }, { name: 'x', mb: '1' }, ...unseen.map(name => ({ name, mb: 1 })), { name: '程序 2.1', mb: 1 }] } };
    expect((await launcher.sync(ASK)).memory).toEqual({ swap: null, programs: [{ name: 'sample', mb: 7168 }, { name: '程序 2.1', mb: 1 }] });
  });

  it('goes by the same bounds as the site, which refuses a whole report for one thing that is beyond them', () => {
    const text = readFileSync(new URL('../../deploy/atlas_server/commands.py', import.meta.url), 'utf8');
    const pattern = (name: string) => new RegExp(`^${new RegExp(`^${name} = re\\.compile\\(r"(.*?)"\\)`, 'm').exec(text)![1]}$`).source;
    for (const name of ['WORD', 'DETAIL', 'TASK', 'STAGE', 'SESSION', 'MODEL', 'NUMBER'] as const) expect(TAKEN[name].source, name).toBe(pattern(name));
    for (const name of ['SESSIONS', 'LEADS', 'PROGRAMS', 'MOST'] as const) expect(TAKEN[name], name).toBe(Number(new RegExp(`^${name} = ([\\d_]+)`, 'm').exec(text)![1].replaceAll('_', '')));
    expect([TAKEN.TALK, TAKEN.REPLY, AT_ONCE]).toEqual([.../^TALK, REPLY = (\d+), (\d+)/m.exec(text)!.slice(1).map(Number), TAKEN.TALK]);
    expect([TAKEN.NOTICE_NUMBER.source, TAKEN.ABOUT.source.replaceAll('\\/', '/').replaceAll('(?:', '(')]).toEqual([pattern('NOTICE_NUMBER'), pattern('ABOUT').replaceAll('\\/', '/').replaceAll('(?:', '(')]);
    const count = (name: string) => Number(new RegExp(`^${name} = (\\d+)`, 'm').exec(text)![1]);
    expect([TAKEN.NOTICES, NOTICES, TAKEN.NOTICE, TAKEN.REASON, TAKEN.SUBJECT, TAKEN.REJECTED, TAKEN.UNWRITTEN, UNWRITTEN]).toEqual(['NOTICES', 'NOTICES', 'NOTICE', 'REASON', 'SUBJECT', 'REJECTED', 'UNWRITTEN', 'UNWRITTEN'].map(count));
    const set = (name: string) => [...new RegExp(`^${name} = \\{(.*)\\}`, 'm').exec(text)![1].matchAll(/"([a-z]+)"/g)].map(m => m[1]).sort();
    expect([[...TAKEN.NOTICE_STATES].sort(), [...TAKEN.ENTRIES].sort()]).toEqual([set('NOTICE_STATES'), set('ENTRIES')]);
    expect(TAKEN.PROGRAM.source).toBe(`^[^${[.../^UNSEEN = \{(.*?)\}/m.exec(text)![1].matchAll(/"(\w+)"/g)].map(m => `\\p{${m[1]}}`).join('')}/]{1,64}$`);
    expect([...TAKEN.SWAP].map(String).sort()).toEqual(/^SWAP = \{(.*)\}$/m.exec(text)![1].replaceAll('"', '').replace('None', 'null').split(', ').sort());
    expect([...TAKEN.STATUSES].sort()).toEqual([.../^SESSION_STATUS = \{(.*)\}$/m.exec(text)![1].matchAll(/"([a-z]+)"/g)].map(m => m[1]).sort());
    expect([[...TAKEN.APP].sort(), [...TAKEN.APP_STATUSES].sort(), TAKEN.QUEUED]).toEqual([...['APPS', 'APP_STATUS'].map(name => [...new RegExp(`^${name} = \\{(.*?)\\}`, 'm').exec(text)![1].matchAll(/"([a-z-]+)"/g)].map(m => m[1]).sort()), count('QUEUED')]);
  });

  it('koine/0.4/A02/T04, row 56: of the Antigravity App what the site would not take is left out or unread, and the rest gets there', async () => {
    let { antigravity } = REPORTS.app;
    const [good] = antigravity.sessions, as = (more: object) => ({ ...good, ...more });
    const s = await at(() => ({ ...SYNC, antigravity })), heard = async () => (await s.launcher().sync({ ...ASK, antigravity: true })).antigravity;
    expect(await heard()).toEqual(antigravity);
    antigravity = {
      app: 'https://x', account: 'a name', accounts: [1, 'x', 10], title: 'x',
      sessions: [as({ status: 'asleep', actual: 'a b', queued: ['x'], late: Array.from({ length: 7 }, (_, i) => `cmd-20270115T083012Z-0000000${i}`), id: 'x' }), as({ session: '/a' }), as({ task: 'x' }), as({ account: 0 }), as({ asked: '' }), 5],
    };
    expect(await heard()).toEqual({ app: 'app-unread', account: null, accounts: [1], sessions: [{ ...good, status: 'unread', actual: null, late: [2, 3, 4, 5, 6].map(i => `cmd-20270115T083012Z-0000000${i}`) }] });
    for (antigravity of [5, 'x', undefined]) expect(await heard()).toBeUndefined();
  });

  it('koine/0.4/A02/T04, case 47: a launcher from before the App is asked again without that alone, and gives what the sessions said all the same; one from before those without them too', async () => {
    const asks = { ...ASK, talk: ['x'], notices: [], antigravity: true as const }, { antigravity: _, ...asks2 } = asks, talk = [{ number: 'cmd-20270115T083012Z-00000001', text: '好' }], refusal = { ok: false, code: 'bad-request', reason: 'sync has no such key' };
    const one = await at(r => ('antigravity' in r ? refusal : { ...SYNC, talk })), two = await at(r => ('antigravity' in r || 'talk' in r ? refusal : SYNC));
    expect([await one.launcher().sync(asks), await two.launcher().sync(asks)]).toEqual([{ ...SYNC, talk }, SYNC]);
    expect([one.asked, two.asked].map(a => a.map(({ op: _, ...r }) => r))).toEqual([[asks, asks2], [asks, asks2, ASK]]);
  });

  it('koine/0.4/A03/T01, design rows 59 and 61: how full a session\'s context is, and the sessions that lead a stage, as they are; of a session what is no such share is left out, and of those that lead one alone of which a part is not of its form', async () => {
    const { leads } = REPORTS.leads, [session] = REPORTS.counted.sessions, [good, other] = leads;
    let said: object = { sessions: [session], leads };
    const s = await at(() => ({ ...SYNC, ...said })), heard = async () => s.launcher().sync({ ...ASK, leads: true });
    expect(await heard()).toEqual({ ...SYNC, sessions: [session], leads });
    for (const context of [0, 100]) {
      said = { sessions: [{ ...session, context }], leads: [{ ...good, context }] };
      expect(await heard()).toEqual({ ...SYNC, ...said });
    }
    const { context: _, ...unread } = session;
    for (const context of [101, -1, 79.5, '80', null]) {
      said = { sessions: [{ ...session, context }], leads: [{ ...good, context }, other] };
      expect(await heard(), String(context)).toEqual({ ...SYNC, sessions: [unread], leads: [other] });
    }
    const odd = [{ session: '/a' }, { stage: 'koine/0.4/A03/T01' }, { stage: 'Koine 0.4' }, { account: 0 }, { status: 'asleep' }, { asked: undefined }, { actual: { ...good.actual, model: 'a b' } }, { handed: null }, { handed: { session: 'x', account: 1 } }, { handed: { session: '0a00000a' } }, { handed: { ...other.handed, at: 'now' } }, { from: null }, { from: 'the app' }, { note: '2027-01-15-project.md' }, { note: null }];
    said = { leads: [...odd.map(more => ({ ...good, ...more })), 5, null, { ...good, title: '标题', link: 'https://x', path: '/a/path', handed: { ...other.handed, name: 'x' } }] };
    expect((await heard()).leads).toEqual([{ ...good, handed: other.handed }]);
    for (const leads of [5, 'x', {}, undefined]) {
      said = { leads };
      expect(await heard()).not.toHaveProperty('leads');
    }
  });

  it('koine/0.4/A03/T01, design row 62: a launcher from before the handing over is asked again without `leads` alone, and gives all else; older ones then without what they do not know', async () => {
    const asks = { ...ASK, talk: ['x'], notices: [], antigravity: true as const, leads: true as const }, { leads: _, ...second } = asks, { antigravity: __, ...third } = second, refusal = { ok: false, code: 'bad-request', reason: 'sync has no such key' };
    const said = { ...SYNC, talk: [{ number: 'cmd-20270115T083012Z-00000001', text: '好' }], antigravity: REPORTS.app.antigravity }, knows = (...no: string[]) => at(r => (no.some(k => k in r) ? refusal : said));
    for (const [no, then] of [[['leads'], [asks, second]], [['leads', 'antigravity'], [asks, second, third]], [['leads', 'antigravity', 'talk', 'notices'], [asks, second, third, ASK]]]) {
      const s = await knows(...(no as string[]));
      expect(await s.launcher().sync(asks)).toEqual(said);
      expect([s.asked.map(({ op: _, ...r }) => r), s.log]).toEqual([then, []]);
    }
  });

  it('koine/0.4/A02/T03: the answers are a request of their own, which one from before them refuses alone, whatever else it knows; and one that has them may lack the other', async () => {
    const asks = { ...ASK, talk: ['x'], notices: [], antigravity: true as const, leads: true as const }, refusal = { ok: false, code: 'bad-request', reason: 'not a request of the launcher\'s' }, answers = { [GIVEN.digest]: { state: 'received', reason: 'opening' } };
    for (const no of [[], ['leads'], ['leads', 'antigravity'], ['leads', 'antigravity', 'talk', 'notices']]) for (const hasAnswers of [true, false]) {
      const s = await at(r => (r.op === 'answers' ? (hasAnswers ? { ok: true, answers } : refusal) : no.some(k => k in r) ? refusal : SYNC)), launcher = s.launcher(), label = `${no.join()} ${hasAnswers}`;
      for (const _ of [1, 2]) expect([await launcher.sync(asks), await launcher.answers([GIVEN])], label).toEqual([SYNC, hasAnswers ? answers : undefined]);
      expect(s.log, label).toEqual([]);
    }
  });

  it('koine/0.4/A02/T02, case 11: of the sessions\' answers one that the site would not take is a word of its own in its place, and the others get there', async () => {
    const talk = [['00000001', '第一条\n\t两行'], ['00000002', 'a\u0007'], ['00000003', '长'.repeat(4001)], ['00000004', ''], ['00000005', 5], ['x', '没有编号'], ['00000006', '长'.repeat(4000)]].map(([n, text]) => ({ number: `cmd-20270115T083012Z-${n}`, text }));
    const s = await at(() => ({ ...SYNC, talk })), { talk: got } = await s.launcher().sync({ ...ASK, talk: [] });
    expect(got!.map(r => [r.number.slice(-1), r.text])).toEqual([['1', '第一条\n\t两行'], ['2', NOT_SHOWN], ['3', NOT_SHOWN], ['4', NOT_SHOWN], ['5', NOT_SHOWN], ['6', '长'.repeat(4000)]]);
    expect(unfit(NOT_SHOWN, TAKEN.REPLY)).toBeUndefined();
  });

  it('koine/0.4/A02/T02: of the notices, what the site would not take is left out or has a word of its own in its place, and the others get there', async () => {
    const good = {
      number: 'notice-20270115T083012Z-00000001', rev: 3, at: '2027-01-15T08:30:12Z', from: { task: 'koine/0.4/A02/T02', account: 1, session: '0a1b2c3d' }, to: { task: 'kalyx/0.3/F06/T01', account: 2, session: '0a1b2c3e' },
      kind: 'criterion', about: 'koine#2248', state: 'delivered', since: '2027-01-15T08:30:13Z', ledger: { is: 'stored', seq: 41 }, ack: { at: '2027-01-15T08:30:14Z', ledger: { is: 'refused', code: 'not-open', reason: '没有开着' } }, text: '第一条\n两行',
    };
    const as = (more: object) => ({ ...good, ...more }), others = { type: 'batch.phase', subject: 'koine/0.4/A02/T01', code: 'phase-order', reason: '长'.repeat(201) };
    let list: unknown[] = [good, as({ number: 'x' }), as({ from: { task: 'x' } }), as({ state: 'sent' }), as({ at: 'now' }), as({ rev: -1 }), 5];
    const s = await at(() => ({ ...SYNC, notices: { list, missed: [{ task: 'koine/0.4/A02/T02', n: 7 }, { task: 'x', n: 1 }, { task: 'koine/0.4/A02/T02' }], unread: true } })), heard = async () => (await s.launcher().sync({ ...ASK, notices: [] })).notices!;
    expect(await heard()).toEqual({ list: [good], missed: [{ task: 'koine/0.4/A02/T02', n: 7 }], unread: true });
    list = [as({ text: 'a\u0007', about: '请看', kind: 'A kind', why: '/a/path', since: 5, more: 'x', rejected: [...Array(6).fill(others), 5] }), as({ text: undefined, ledger: { is: 'refused', code: '/a/path', reason: 'a\u202eb' }, ack: 5, from: { ...good.from, name: 'x', session: '/a', account: 10 } })];
    const { kind: _k, about: _a, since: _s, text: _t, ack: _c, ...least } = good;
    expect((await heard()).list).toEqual([
      { ...least, ack: good.ack, text: NOT_SHOWN, rejected: Array(5).fill({ ...others, reason: '长'.repeat(200) }) },
      { ...good, text: undefined, ack: undefined, from: { task: good.from.task }, ledger: { is: 'refused', code: 'other', reason: NOT_SHOWN } },
    ]);
  });

  it('koine/0.4/A02/T02, cases 46 and 54: of what a session reported and the ledger does not have, what the site would not take is left out, and the rest gets there', async () => {
    const good = [{ batch: 2, phase: 'review', round: 1, edge: 'out', is: 'refused', code: 'batch-not-open' }, { batch: 2, phase: 'fixing', is: 'queued' }], others = [{ type: 'batch.phase', code: 'phase-order', task: 'koine/0.4/A02/T01' }, { type: 'decision.open', code: 'other' }];
    const session: SessionReport = { session: '0a1b2c3d', task: 'koine/0.4/A02/T02', account: 1, status: 'busy', dialog: false, otherVersion: false, oldChannel: false, asked: { model: null, effort: null, ultracode: null }, actual: { model: null, effort: null, ultracode: null } };
    let more: object = { unwritten: good, refused: others };
    const s = await at(() => ({ ...SYNC, sessions: [{ ...session, ...more }] })), heard = async () => (await s.launcher().sync(ASK)).sessions[0];
    expect(await heard()).toEqual({ ...session, ...more });
    const [a, b] = good;
    more = {
      unwritten: [{ ...a, reason: '一句话' }, { ...b, is: 'stored' }, { ...b, is: 'writing' }, { ...b, batch: -1 }, { ...b, phase: '改正中' }, 5, { ...b, round: 1, edge: 'x', code: 'x' }, { ...a, code: 'A sentence.' }],
      refused: [{ type: '/a/path', code: 'A sentence.', task: '请看', reason: '一句话' }, 5],
    };
    expect(await heard()).toEqual({ ...session, unwritten: [a, b, { ...a, code: 'other' }], refused: [{ type: 'other', code: 'other' }] });
    more = { unwritten: Array.from({ length: 9 }, (_, i) => ({ ...b, batch: i })), refused: 'x' };
    expect((await heard()).unwritten!.map(u => u.batch)).toEqual([4, 5, 6, 7, 8]);
  });

  it('koine/0.4/A02/T02: a report with each part at its longest is none that the site refuses for its length', async () => {
    // This keeps the verifier's report shorter than MAX_REPORT of the server, which refuses a longer one: then the site would hear nothing of the sessions. Where it fails, something in
    // the report has become longer. Measure it anew here, and lower ROOM (verifier/carry.ts) by what is missing. What has a new field fails by its type: give it here at its longest.
    type All<T> = Record<keyof T, unknown>;
    const T = `${'a'.repeat(32)}/123.456/A01/T01`, W = 'w'.repeat(32), M = 'm'.repeat(64), AT = '2027-01-15T08:30:12Z', number = 'cmd-20270115T083012Z-00000001', digest = 'f'.repeat(64), { MOST } = TAKEN, pair = [MOST, MOST];
    const size = (x: unknown) => Buffer.byteLength(JSON.stringify(x)), many = (x: unknown, n = 60): any[] => Array(n).fill(x);
    const tuning: All<Tuning> = { model: M, effort: W, ultracode: false }, unwritten: All<Unwritten> = { batch: MOST, phase: W, round: MOST, edge: 'back', is: 'refused', code: W }, refused = { type: W, code: W, task: T };
    const session: All<SessionReport> = {
      session: '0a1b2c3d', task: T, account: 9, archived: AT, record: 'unread', status: 'stopped', context: 100, dialog: false, asked: tuning, actual: tuning, otherVersion: false, oldChannel: false, unwritten: many(unwritten, 9), refused: many(refused, 9),
    }, lead: All<LeadReport> = { session: '0a1b2c3d', stage: `${'a'.repeat(32)}/123.456`, account: 9, status: 'waiting', context: 100, asked: tuning, actual: tuning, from: '0a1b2c3f', handed: { session: '0a1b2c3e', account: 9, at: AT }, note: 'partial' };
    const ofApp: All<AppSession> = { session: '0a1b2c3d', task: T, account: 9, status: 'stopping', asked: M, actual: M, queued: many(number, 9), late: many(number, 9) };
    const app: All<AppReport> = { app: 'app-signed-out', account: 'other', accounts: [1, 2, 3, 4, 5, 6, 7, 8, 9], sessions: many(ofApp) }, notices: All<NoticesReport> = { list: [], missed: many({ task: T, n: MOST }), unread: true };
    const memory: All<Memory> = { swap: 'very-tight', programs: many({ name: '\u{1F600}'.repeat(64), mb: MOST }, 12) }, seats: All<Seats> = { total: pair, accounts: Object.fromEntries([...'123456789'].map(a => [a, pair])) };
    // What the sessions reported is there all the while, and leaves room for what they answered: for so many answers at their longest, and for one that takes all that is left of ROOM.
    const answer = (i: number, text: string) => ({ number: `cmd-20270115T083012Z-${String(i).padStart(8, '0')}`, text }), longest = (i: number) => answer(i, '\u{1F600}'.repeat(TAKEN.REPLY));
    const own = size([many(unwritten, 5), many(refused, 5)]) + 1, leading = size(lead) + 1, free = ROOM - TAKEN.LEADS * leading - TAKEN.SESSIONS * own, times = Math.floor(free / (size(longest(0)) + 1));
    const left = free - times * (size(longest(0)) + 1) - size(answer(0, '')) - 1;
    const said = {
      ...SYNC, sessions: many(session), paused: many(T), memory, seats, notices, antigravity: app, leads: many(lead),
      talk: [...Array.from({ length: times }, (_, i) => longest(i)), answer(90, '\u{1F600}'.repeat(Math.floor(left / 4)) + 'x'.repeat(left % 4)), longest(91)],
    };
    const s = await at(r => (r.op === 'answers' ? { ok: true, answers: { [digest]: { state: 'not-followed', reason: W, detail: W, since: AT, over: true, more: 'x'.repeat(5000) } } } : said)), carrier = new Carrier({ launcher: s.launcher(), now: () => Date.parse(AT), clock: () => 0, log: () => undefined } as unknown as ConstructorParameters<typeof Carrier>[0]);
    await carrier.round({ s: { entries: new Map() }, voidRevoked: async () => undefined, follow: async () => new Set(), tasks: async () => ({}) } as unknown as Parameters<Carrier['round']>[0]);
    // With the launcher silent since then, and all that it said before.
    const { report } = carrier, { sessions, talk = [], leads = [], antigravity } = report, launcher: All<LauncherReport> = { ...report, answers: false, since: AT, seats: report.seats, memory: report.memory, talk, notices: report.notices, antigravity, leads };
    const used = [...leads, ...talk].reduce((n, x) => n + size(x) + 1, sessions.length * own);
    expect([sessions.filter(s => s.unwritten!.length === 5 && s.refused!.length === 5).length, talk.length, used]).toEqual([TAKEN.SESSIONS, times + 1, ROOM]);
    // At least one at its longest: else that one would never get there.
    expect([times > 0, antigravity!.sessions.length, leads.length, size(launcher) > size(report)]).toEqual([true, TAKEN.SESSIONS, TAKEN.LEADS, true]);
    const stage: All<Stage> = { at: W, reason: W, detail: W, over: true, since: AT }, result: All<Report> = { digest, status: W, number, reason: W, answer: `${'a'.repeat(41)}-20270101T000000Z`, of: number, stage };
    const all = { keys: many('k'.repeat(344), 10), halt: null, held: many({ digest, number, status: W }, 100), results: many(result, 100), launcher, wait: 25 };
    // How far an answer is stands in one of the hundred, in words that are cut as a command's are.
    const { state, ...far } = (await s.launcher().answers([GIVEN]))![digest], ofAnswer = { digest, status: 'accepted', number, answer: result.answer, stage: { at: state, ...far } };
    expect([far, size(ofAnswer) <= size(result)]).toEqual([{ reason: W, detail: W, since: AT, over: true }, true]);
    // koine/0.4/A02/T04, batch 3, adds something to each session of the App's: that much is left for it, and a little more for whatever comes next.
    expect(size(all) + 1700 + 1024).toBeLessThanOrEqual(Number(/^MAX_REPORT = (\d+) << 10/m.exec(readFileSync(new URL('../../deploy/atlas_server/commands.py', import.meta.url), 'utf8'))![1]) << 10);
  });

  it('koine/0.4/A02/T02, cases 10 and 57: a launcher that does not know `talk` or `notices` is asked again without them, at once, and a command gets there as ever', async () => {
    const s = await at(r => ('talk' in r || 'notices' in r ? { ok: false, code: 'bad-request', reason: 'sync has no talk' } : r.op === 'sync' ? SYNC : { ok: true, state: 'received' })), launcher = s.launcher();
    expect([await launcher.sync({ ...ASK, talk: ['x'], notices: [] }), await launcher.do(DO)]).toEqual([SYNC, { ok: true, state: 'received' }]);
    expect([s.asked, s.log]).toEqual([[{ op: 'sync', ...ASK, talk: ['x'], notices: [] }, { op: 'sync', ...ASK }, { op: 'do', ...DO }], []]);
  });

  it('reads no answer without an end', async () => {
    const s = await at(() => ({ ...SYNC, more: 'x'.repeat(5 << 20) }));
    await none(s.launcher().sync(ASK));
    expect(s.log).toEqual(['no answer from the launcher: its answer is too long']);
  });

  it('says so when the launcher does not take its user, and not that the launcher is an older one', async () => {
    const s = await at(() => SYNC, 0o750, me + 1);
    await none(s.launcher().sync(ASK));
    expect([s.asked, s.log]).toEqual([[], ['no answer from the launcher: it does not take the user that asks (peer-uid)']]);
    for (const code of ['peer-uid', 'peer-unknown']) {
      const other = await at(() => ({ ok: false, code, reason: 'x' }));
      expect(await other.launcher().do(DO)).toEqual({ ok: false, code: 'late' });
      expect(other.log).toEqual([`no answer from the launcher: it does not take the user that asks (${code})`]);
    }
  });

  it('gives a refusal of either program\'s as one that says that nothing was done', async () => {
    let next: DoAnswer | { ok: false; code: string; reason: string } = { ok: false, code: 'too-large', reason: 'uid 1' };
    const s = await at(() => next);
    expect(await s.launcher().do(DO)).toEqual({ ok: false, code: 'bad-request', reason: 'uid 1' });
    next = { ok: false, code: 'wait', why: 'busy' };
    expect(await s.launcher().do(DO)).toEqual(next);
  });

  it('koine/0.4/A02/T03, case 59: an older launcher does not know the owner\'s answers, which is no fault of it; of what a new one says each answer has its own, and one of which it says nothing that is known is asked after again', async () => {
    const given = ['a', 'b', 'c'].map(d => ({ digest: d.repeat(64), number: 'koine-20270115T083012Z', decision: 'OD-D901', at: '2027-01-15T08:30:12Z', question: 'q', options: ['甲', '乙'], chosen: ['甲'] }));
    // The words of the one that this branch began from.
    const old = await at(r => (r.op === 'answers' ? { ok: false, code: 'bad-request', reason: 'not a request of the launcher\'s' } : SYNC));
    expect([await old.launcher().answers(given), await old.launcher().sync(ASK), old.log]).toEqual([undefined, SYNC, []]);
    const s = await at(() => ({ ok: true, answers: { [given[0].digest]: { state: 'received', reason: 'session-stopped' }, [given[1].digest]: { state: 'finished' }, x: { state: 'done' } } }));
    expect([await s.launcher().answers(given), s.asked]).toEqual([{ [given[0].digest]: { state: 'received', reason: 'session-stopped' } }, [{ op: 'answers', answers: given }]]);
    await none((await at(() => ({ ok: true }))).launcher().answers(given));
  });

  it('that is not there, or closes without a word, is no answer', async () => {
    const s = await at(() => SYNC);
    await none(new LauncherSocket(path.join(s.dir, 'none'), { readPeer }).sync(ASK));
    await none(new LauncherSocket(path.join(s.dir, 'none', 's'), { readPeer }).sync(ASK));
    const dir = tempDir(), socket = path.relative('', path.join(dir, 's'));
    chmodSync(dir, 0o700);
    const mute = net.createServer(c => c.destroy());
    await new Promise<void>(r => mute.listen(socket, () => r()));
    ends.push(() => mute.close());
    await none(new LauncherSocket(socket, { readPeer }).sync(ASK));
  });

  it('is a key of the config like the ledger\'s: an absolute path, or left out', () => {
    expect(parseConfig('{"state":"/s","launcher":"/l/s"}')).toMatchObject({ launcher: '/l/s' });
    expect(() => parseConfig('{"state":"/s","launcher":"l/s"}')).toThrow('launcher is not an absolute path');
    expect(parseConfig('{"state":"/s"}')).not.toHaveProperty('launcher');
  });
});

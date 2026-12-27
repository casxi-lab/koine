// The page 命令 without a browser (koine/0.4/A02/T00 D1, D3, D4): what can be signed and the command it makes
// (src/board/command.ts), on the sample of tests/fixtures/board/task-sample.ts; what is said of each result; and what is
// kept, sent and sent again (src/data/commands.ts), against a server that is an object. "Case n" is a row of
// progress/data/koine-0.4/a02-t00-cases.tsv. The page itself, with a passkey, is e2e/commands-page.spec.ts.

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { commandText, FORMS, readCommand, type Command } from '../../shared/command/command.ts';
import { identify, type Question } from '../../shared/command/digest.ts';
import { REASONS } from '../../shared/command/reasons.ts';
import {
  advanceDraft, advanceSteps, answerDraft, commandOf, commandOfRow, commandTitle, crewSet, DROPS, FINAL, lineNote, pieces, RESENT, rowSaid, sendingSaid, shutOf, stepAbout, underWay, withdrawable, withdrawDraft, type Draft, type Row, type Sending,
} from '../../src/board/command.ts';
import { taskBoard } from '../../src/board/task.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { createCommands, type Between, type Signed } from '../../src/data/commands.ts';
import { event } from '../fixtures/board/sample.ts';
import { taskCore, taskLive } from '../fixtures/board/task-sample.ts';

const HEAD = 'c0ffee'.padEnd(40, '0');
const atlas = buildAtlas({ ...taskCore, repos: taskCore.repos.map(r => ({ ...r, head: HEAD })) });
const live = taskLive();
const NOW = Date.parse('2027-01-15T08:30:12.345Z');
const random = new Uint8Array(16).fill(7);
const signed = (d: Draft, now = NOW) => commandOf(d, now, random);
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const QUESTION: Question = { decision: 'OD-D999', question: '先做哪一半？', options: ['服务端', '页面'], earlier: [] };

describe('what can be signed', () => {
  const steps = advanceSteps(atlas, live);

  it('is each step that the task pages give a full text for, with that text, and its command is one of the format', async () => {
    const ids = atlas.ofKind('task').map(t => t.id);
    const can = ids.filter(id => taskBoard(atlas, live, id)?.next.action);
    const gates = can.filter(id => taskBoard(atlas, live, id)!.next.action === 'gate');
    // A stage's gate once, however many of its tasks say so.
    const stages = [...new Set(gates.map(id => id.split('/').slice(0, 2).join('/')))];
    expect(steps.map(s => s.subject).sort()).toEqual([...can.filter(id => !gates.includes(id)), ...stages].sort());
    expect(new Set(steps.map(s => s.action))).toEqual(new Set(['start', 'open-batch', 'close', 'write-stop', 'gate']));
    for (const s of steps) {
      const { next } = taskBoard(atlas, live, s.target.task ?? gates.find(id => id.startsWith(`${s.subject}/`))!)!;
      expect([s.brief(), s.brief(s.crew), s.button]).toEqual([next.brief, next.brief, next.button]);
      const draft = await advanceDraft(s, s.crew), c = signed(draft);
      expect(readCommand(commandText(c))).toEqual(c);
      expect(c).toMatchObject({ kind: 'advance', at: '2027-01-15T08:30:12Z', target: s.action === 'gate' ? { stage: s.subject } : { task: s.subject }, object: sha(draft.brief!), body: { action: s.action, basis: { seq: live.projection!.seq, commit: HEAD } } });
      expect('agents' in c.body).toBe(s.action === 'start' || s.action === 'open-batch');
      expect(commandTitle(c)).toBe(`${s.button.replace('（预留行）', '')} ${s.subject}`);
    }
  });

  it('has the agents the owner sets, in the text and in the command', async () => {
    const s = steps.find(x => x.action === 'open-batch')!;
    const crew = crewSet(s.crew!, { writers: 2, reviewers: 1, verifiers: 0 }, { ...s.crew!.tiers, writers: '轻' });
    const { brief, command } = await advanceDraft(s, crew);
    expect(brief).toContain(`- 写作 2 名（轻）、复核 1 名（${s.crew!.tiers.reviewers}）、核对 0 名。\n- 人数：负责人签名时定。档位：负责人签名时定。`);
    expect(command.body).toMatchObject({ batch: s.batch, agents: { writers: 2, reviewers: 1, verifiers: 0 }, tiers: { writers: '轻', reviewers: s.crew!.tiers.reviewers } });
    expect(command.body.tiers).not.toHaveProperty('verifiers');
    expect(crewSet(s.crew!, s.crew!.agents, s.crew!.tiers).basis).toEqual(s.crew!.basis);
  });

  it('has another mark after an event of the task, and a text that is made already stays', async () => {
    const s = steps.find(x => x.action === 'open-batch' && x.subject.startsWith('koine/'))!;
    const before = await advanceDraft(s, s.crew);
    const after = (...more: Parameters<typeof event>[]) => advanceSteps(atlas, taskLive({}, more.map(e => event(...e)))).find(x => x.subject === s.subject);
    const paused = after(['task.pause', s.subject, { record: 'x' }], ['task.unpause', s.subject, { record: 'y' }])!;
    expect([paused.button, paused.basis.seq, paused.last]).toEqual([s.button, s.basis.seq + 2, s.basis.seq + 2]);
    expect(after(['batch.open', s.subject, { batch: s.batch, criteria: [] }])).toBeUndefined();
    expect(await advanceDraft(s, s.crew)).toEqual(before);
  });

  it('answers and withdraws', async () => {
    const answer = signed(await answerDraft(QUESTION, { chosen: ['页面', '服务端'], own: ' 先画图 ', note: '' }));
    expect(answer).toMatchObject({ kind: 'answer', target: { decision: 'OD-D999' }, body: { chosen: ['服务端', '页面'], own: '先画图' }, object: sha(JSON.stringify({ decision: 'OD-D999', earlier: [], options: ['服务端', '页面'], question: '先做哪一半？' })) });
    expect(answer.body).not.toHaveProperty('note');
    const { number, digest } = await identify(answer);
    const back = signed(withdrawDraft({ number, digest }));
    expect(readCommand(commandText(back))).toMatchObject({ kind: 'withdraw', target: { command: number }, object: digest, body: {} });
    expect([commandTitle(answer), commandTitle(back)]).toEqual(['回答 OD-D999', `撤销 ${number}`]);
  });

  it('case 45: says of a line, before it is signed, what is wrong with it or will look otherwise', () => {
    expect(lineNote('先画图，见 https://example.org/a')).toBeUndefined();
    expect(lineNote(' 一行\n')).toBeUndefined(); // the ends are cut off
    for (const text of ['一\n二', '一\u2028二', '一\t二']) expect(lineNote(text)).toMatchObject({ wrong: true });
    expect(lineNote('字'.repeat(1000))).toBeUndefined();
    expect(lineNote('字'.repeat(1003))).toEqual({ wrong: true, text: '多了 3 个字，至多 1000 个。' });
    for (const text of ['甲 | 乙', '见[这里](../x.md)']) expect(lineNote(text)).toMatchObject({ wrong: false });
    expect(lineNote('见[这里](https://example.org/)')).toBeUndefined();
  });

  it('shows the characters that do not show', () => {
    expect(pieces('说明\n第二 行　')).toEqual(['说明\n第二 行　']);
    expect(pieces('a\u202eb\u200b\u00a0c\ufe0f\u{e0041}\u3164\r')).toEqual(['a', { code: 'U+202E' }, 'b', { code: 'U+200B' }, { code: 'U+00A0' }, 'c', { code: 'U+FE0F' }, { code: 'U+E0041' }, { code: 'U+3164' }, { code: 'U+000D' }]);
    for (const c of [0x34f, 0x115f, 0x17b4, 0x17b5, 0x180b, 0x180f, 0x2061, 0x2800, 0xfe00, 0xffa0, 0xe0100]) {
      expect(pieces(`a${String.fromCodePoint(c)}b`)).toEqual(['a', { code: `U+${c.toString(16).toUpperCase().padStart(4, '0')}` }, 'b']);
    }
    expect(pieces('')).toEqual([]);
  });
});

describe('case 53: why nothing can be signed', () => {
  const at = { phase: 'live', stale: false, topics: { commands: { open: true, waiting: 0, recent: [] } } } as const;
  const said = (l: object, supported = true, known = false) => shutOf({ ...at, ...l } as never, supported, known, t => `<${t}>`);

  it('says each reason in other words, and none while the interface is open', () => {
    expect(said({})).toBeUndefined();
    const closed = (more: object) => said({ topics: { commands: { open: false, waiting: 0, recent: [], ...more } } });
    const all = [
      said({ phase: 'expired' }), said({ phase: 'retrying' }), said({ stale: true }), said({ topics: {} }), said({}, false), closed({ why: 'unknown' }), closed({ why: 'no-key' }),
      closed({ why: 'unusable' }), closed({ why: 'silent', last: '2027-01-15T08:00:00Z' }),
      ...['write-failed', 'files-damaged', 'files-missing', 'clock'].map(halt => closed({ why: 'halted', halt })),
    ];
    expect(new Set(all.map(s => s!.text)).size).toBe(all.length);
    for (const s of all) expect(s!.text).not.toContain('不能签'); // the page says that after each
    expect(all[8]!.text).toContain('<2027-01-15T08:00:00Z>');
    expect([all[0]!.help, all[2]!.help]).toEqual(['login', 'reload']);
    expect(closed({ why: 'halted', halt: 'new-one' })!.text).toContain('new-one');
  });

  it('OD-D702: but a withdrawal, whatever keeps commands from going out, by a browser that knows the keys', () => {
    const withdraw = (more: object, supported = true, known = true) => said({ topics: { commands: { open: false, waiting: 1, recent: [], ...more } } }, supported, known)!.withdraw;
    for (const why of [{ why: 'silent', last: '2027-01-15T08:00:00Z' }, { why: 'halted', halt: 'clock' }, { why: 'unknown' }, { why: 'unusable' }]) {
      expect([withdraw({ ...why, withdraw: true }), withdraw({ ...why, withdraw: true }, false)]).toEqual(['now', undefined]);
      expect([withdraw(why), withdraw(why, false), withdraw(why, true, false)]).toEqual(['later', undefined, undefined]);
    }
    expect(withdraw({ why: 'no-key' })).toBeUndefined(); // the keys that this browser read count no more
    for (const phase of ['expired', 'retrying']) {
      const cut = (more: object, supported = true, known = true) => said({ phase, ...more }, supported, known)!.withdraw;
      expect([cut({}), cut({}, false), cut({}, true, false), cut({ stale: true })]).toEqual(['later', undefined, undefined, undefined]);
    }
  });
});

describe('what is said of a command', () => {
  const WHAT: Record<string, Partial<Command>> = {
    answer: { target: { decision: 'OD-D999' }, body: { chosen: ['页面'] } },
    advance: { target: { task: 'koine/0.4/A02/T00' }, body: { action: 'close', basis: { seq: 7, commit: HEAD } } },
    withdraw: { target: { command: 'cmd-20270115T083000Z-00000000' }, body: {} },
  };
  const commandWith = (kind: string, more: object = {}) => ({ format: 'atlas-command/1', kind, at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), object: '1'.repeat(64), ...WHAT[kind], ...more }) as Command;
  const rowOf = (command: string, more: Partial<Row> = {}): Row => ({ number: 'cmd-20270115T083012Z-00000000', digest: '0'.repeat(64), received: '2027-01-15T08:30:13Z', command, ...more });
  const row = (kind: string, more: Partial<Row>, command: object = {}): Row => rowOf(commandText(commandWith(kind, command)), more);

  it('every reason has its own words, and what the owner does next', () => {
    const words = REASONS.map(reason => rowSaid(row('advance', { status: 'refused', reason })));
    for (const [i, s] of words.entries()) {
      expect(s, REASONS[i]).toMatchObject({ tone: 'bad', word: expect.stringMatching(/^没有接受：.{4,}$/), next: expect.stringMatching(/。$/) });
      expect(s.word).not.toContain(REASONS[i]);
    }
    expect(new Set(words.map(s => s.word)).size).toBe(REASONS.length);
    expect(rowSaid(row('advance', { status: 'refused', reason: 'new-one' })).word).toContain('new-one');
  });

  it('one signed by a clock that is fast is told how fast, and to set the clock before signing again', () => {
    const early = (received?: string) => rowSaid(row('answer', { status: 'refused', reason: 'early', received }));
    expect(early('2027-01-15T08:28:42Z')).toMatchObject({ word: '没有接受：签它的那台设备，钟快了约 90 秒', next: expect.stringMatching(/^先把那台设备的钟校准.*再重新签一次/) });
    expect(early('2027-01-15T07:30:12Z').word).toContain('约 60 分钟');
    expect(early(undefined).word).toBe('没有接受：签它的那台设备，钟快了');
    expect(rowSaid(row('advance', { status: 'refused', reason: 'expired' })).next).toContain('重新签');
  });

  it('a withdrawal that came to nothing says so, and one that waits here is not said to be done', () => {
    expect(rowSaid(row('withdraw', { status: 'refused', reason: 'answer-stands' })).word).toBe('没有撤成：那条回答已经算数，撤不掉');
    const [w, a] = ['withdraw', 'answer'].map(kind => commandOfRow(row(kind, {})));
    const kept = '关掉这一页不会丢，再打开时接着发。';
    expect(sendingSaid('shut', w)).toEqual({ tone: 'wait', word: '站点这一次没有收：现在不收', next: `还没有撤成，会接着重发。${kept}` });
    // Nor that it is not: nobody knows whether it arrived.
    expect(sendingSaid('lost', w)).toEqual({ tone: 'wait', word: '撤销还没有结果', next: `不知道它送到没有。连上后自己重发，不会变成两条。${kept}` });
    expect([sendingSaid('login', a).next!.endsWith(kept), sendingSaid('login', commandOfRow(row('advance', {}))).next!.endsWith(kept)]).toEqual([true, false]);
    // Of one that the browser did not store it says so.
    expect(sendingSaid('shut', w, false).next).toBe('还没有撤成，会接着重发。撤销没有存下，先不要关这一页。');
    expect(sendingSaid('lost', a, false).next).toMatch(/它没有存下，先不要关这一页。$/);
  });

  it('of none it says that it did not arrive, and what can be taken out of sight may have', () => {
    const all: Sending[] = ['sending', 'lost', 'login', 'shut', 'full', 'disk-full', 'late', 'clash', 'rejected', 'stopped', 'loose'];
    for (const s of all) {
      for (const kind of [...Object.keys(WHAT), undefined]) {
        const { word, next = '' } = sendingSaid(s, kind === undefined ? undefined : commandOfRow(row(kind, {})));
        expect(word + next, s).not.toContain('没有送到');
        expect(next.startsWith('可能已经送到，先看台账'), s).toBe(DROPS.has(s));
      }
    }
    expect(all.filter(s => RESENT.has(s) && (FINAL.has(s) || DROPS.has(s)))).toEqual([]);
  });

  it('what is not a command of the format has no content: anyone who is logged in can have the server list it', () => {
    const wrong: Record<string, unknown> = {};
    for (const kind of Object.keys(WHAT)) {
      for (const key of ['target', 'body', 'at', 'object', 'nonce']) {
        for (const v of [null, [], ['x'], 5, 'x', true, {}, { x: null }]) if (!(key === 'body' && kind === 'withdraw' && JSON.stringify(v) === '{}')) wrong[`${kind}: ${key} ${JSON.stringify(v)}`] = commandWith(kind, { [key]: v });
        wrong[`${kind}: no ${key}`] = commandWith(kind, { [key]: undefined });
      }
      wrong[`${kind}: a key more`] = commandWith(kind, { more: 1 });
    }
    for (const kind of ['toString', '', 5, null, undefined]) wrong[`kind ${String(kind)}`] = commandWith('answer', { kind });
    for (const action of ['toString', 5, null, undefined]) wrong[`action ${String(action)}`] = commandWith('advance', { body: { ...WHAT.advance!.body, action } });
    wrong['a decision that is none'] = commandWith('answer', { target: { decision: 'OD-K990\u202e' } });
    wrong['no command'] = null;
    const texts = [...Object.entries(wrong).map(([what, v]) => [what, JSON.stringify(v)] as const), ['no JSON', '{'], ['other bytes of a good one', ` ${commandText(commandWith('answer'))}`]] as const;
    for (const [what, text] of texts) {
      for (const status of [undefined, 'waiting', 'accepted', 'handed', 'withdrawn', 'voided', 'refused']) {
        for (const reason of status === 'refused' ? REASONS : [undefined]) {
          const r = rowOf(text, { status, reason });
          expect([commandOfRow(r), commandTitle(commandOfRow(r))], what).toEqual([undefined, '命令']);
          expect(rowSaid(r).word, what).toMatch(/./);
          expect(underWay([r], new Set([r.digest])), what).toEqual({ signed: new Set(), unproven: new Set() });
        }
      }
    }
    // And of every kind of the format there is a title.
    for (const { kind, action } of FORMS) expect(commandTitle({ ...commandWith(kind), body: { action } } as Command)).toMatch(/^[^\s]/);
  });

  it('a changed question, another brief and another command are three things', () => {
    const next = ['answer', 'advance', 'withdraw'].map(kind => rowSaid(row(kind, { status: 'refused', reason: 'object-mismatch' })).word);
    expect(new Set(next).size).toBe(3);
  });

  it('what is under way is known by its decision, by its step and task, or by what it takes back', () => {
    const steps = advanceSteps(atlas, live), s = steps.find(x => x.action === 'open-batch')!;
    const agents = { writers: 1, reviewers: 0, verifiers: 0 }, basis = { seq: 7, commit: HEAD };
    const batch = (more: Partial<Row>) => row('advance', more, { target: s.target, body: { action: s.action, batch: s.batch, agents, tiers: { writers: '强' }, basis } });
    const all = (status?: string) => [batch({ status }), row('answer', { status }), row('withdraw', { status })];
    const [step, answer, back] = [stepAbout(s), 'OD-D999', '1'.repeat(64)], none = new Set<string>(), mine = new Set(['0'.repeat(64)]);
    // Signed is what this browser signed, or what the Mac has checked; whatever else the site has may be anybody's.
    expect(underWay(all(), mine)).toEqual({ signed: new Set([step, answer, back]), unproven: none });
    expect(underWay(all(), none)).toEqual({ signed: none, unproven: new Set([step, answer, back]) });
    for (const own of [none, mine]) {
      expect(underWay(all('waiting'), own)).toEqual({ signed: new Set([step, answer, back]), unproven: none });
      for (const status of ['accepted', 'handed']) expect(underWay(all(status), own)).toEqual({ signed: new Set([step, answer]), unproven: none });
      for (const status of ['refused', 'withdrawn', 'voided']) expect(underWay(all(status), own)).toEqual({ signed: none, unproven: none });
    }
    expect(new Set(steps.map(stepAbout)).size).toBe(steps.length);
  });

  it('OD-D702: an answer can be taken back until the Mac has it, an advance until it is handed on', () => {
    const can = (kind: string) => [undefined, 'waiting', 'accepted', 'handed', 'withdrawn', 'voided', 'refused'].filter(status => withdrawable(row(kind, { status })));
    expect([can('answer'), can('advance'), can('withdraw')]).toEqual([[undefined], [undefined, 'waiting', 'accepted'], []]);
    expect(withdrawable({ number: 'x', digest: 'y', status: 'accepted' })).toBe(true); // the Mac's own, of a volume that was lost
    expect(rowSaid(row('answer', { status: 'accepted', answer: 'koine-20270115T083012Z' }))).toEqual({ tone: 'good', word: '已进台账，回答号 koine-20270115T083012Z', next: '已经算数，不能撤。要改，请让会话重新问。' });
    // The server alone has it: it does not say that it is accepted.
    expect(rowSaid(row('answer', {})).word).toBe('站点收到了，等 Mac 来取');
    expect([rowSaid(row('advance', { status: 'accepted' })).word, rowSaid(row('advance', { status: 'withdrawn' })).word]).toEqual(['已接受，排队中', '已撤']);
  });
});

describe('case 35: what was signed is kept until something came of it', () => {
  type Now = 'ok' | 'offline' | 'no answer' | 'login' | number | { why: string };
  type How = Now | Promise<Now>;

  /** The server and the browser around a page: `how` it answers the next requests, what it stores, and the storage. */
  function site() {
    const s = {
      now: NOW, stored: null as string | null, keys: null as string | null, full: false, room: Infinity, rows: [] as Row[], posts: [] as string[], how: [] as How[], tried: [] as string[], refuses: undefined as number | undefined, during: undefined as (() => void | Promise<void>) | undefined,
      /** `refuses`: the answer to each command that `how` does not name one for. What the list says of the interface: */
      is: { open: true, keys: ['AAAA'] } as { open: boolean; why?: string; withdraw?: true; keys: string[] },
      page: (more: Partial<Parameters<typeof createCommands>[0]> = {}) => createCommands({
        url: '/api/commands', now: () => s.now,
        storage: { get: () => s.stored, set: text => (s.full || text.length > s.room ? false : ((s.stored = text), true)) },
        keys: { get: () => s.keys, set: text => ((s.keys = text), true) },
        fetch: async (_, init) => {
          const given = s.how.shift() ?? (init.method === 'POST' ? s.refuses : undefined) ?? 'ok';
          if (init.method === 'POST') s.tried.push((JSON.parse(init.body as string) as Signed).command);
          const how = await given;
          if (how === 'offline') throw new TypeError('Load failed');
          if (how === 'login') return { type: 'opaqueredirect', status: 0, json: async () => ({}) };
          if (typeof how === 'number') return { type: 'basic', status: how, json: async () => ({ error: 'x' }) };
          if (typeof how === 'object') return { type: 'basic', status: 503, json: async () => ({ error: 'x', ...how }) };
          let value: unknown = { ...s.is, questions: [], commands: s.rows.map(r => ({ ...r })) }, status = 200;
          if (init.method === 'POST') {
            const body = JSON.parse(init.body as string) as { command: string; brief?: string; assertion: unknown };
            expect(body.assertion).toEqual(ASSERTION);
            s.posts.push(body.command);
            await s.during?.();
            const digest = sha(body.command);
            let row = s.rows.find(r => r.digest === digest);
            if (!row) s.rows.unshift((row = { number: `cmd-20270115T083012Z-${digest.slice(0, 8)}`, digest, command: body.command, received: '2027-01-15T08:30:13Z' }));
            [value, status] = [{ ...row }, 201];
          }
          if (how === 'no answer') throw new DOMException('timed out', 'TimeoutError');
          return { type: 'basic', status, json: async () => value };
        },
        ...more,
      }),
    };
    return s;
  }
  /**
   * The pages of one browser around such a site: its lock, its channel, and its storage, which tells the others of each change
   * and takes one only from the page that has the lock. A page that is asleep hears nothing until it goes on. Then it is given
   * the lock that it waited for, or the answer that was on its way, before anything else, and learns that it was robbed only once
   * the browser has answered it, as a real one does (its timers run first).
   */
  function browser() {
    interface Page { asleep: boolean; naps: boolean; given: (() => void)[]; heard: (() => void)[]; missed: (() => void)[]; hear: (() => void) | null; page: ReturnType<ReturnType<typeof site>['page']> }
    const s = site(), pages: Page[] = [], queue: { grant(): void }[] = [], soon = () => new Promise<void>(resolve => setTimeout(resolve));
    let held: { by: Page; robbed(e: Error): void } | undefined, robberies = 0;
    const tell = (what: (p: Page) => void, from: Page) => pages.filter(p => p !== from).forEach(p => (p.asleep ? p.heard.push(() => what(p)) : setTimeout(() => what(p))));
    function open() {
      const me: Page = { asleep: false, naps: false, given: [], heard: [], missed: [], hear: null, page: undefined! };
      const between: Between = {
        channel: { postMessage: () => tell(p => p.hear?.(), me), get onmessage() { return me.hear; }, set onmessage(f) { me.hear = f; } },
        locks: {
          query: async () => {
            await soon();
            me.missed.splice(0).forEach(f => f());
            if (me.naps) [me.naps, me.asleep] = [false, true];
            await soon(); // its answer is another task than that news
            if (me.asleep) await new Promise<void>(go => me.given.push(go));
          },
          request: async (_, { ifAvailable, steal, signal }, got) => {
            await soon();
            return new Promise((resolve, reject) => {
              const grant = () => {
                const mine = (held = { by: me, robbed: reject });
                const give = () => void got({})!.then(() => {
                  if (held === mine) held = undefined;
                  if (!held) queue.shift()?.grant();
                  resolve(undefined);
                });
                if (me.asleep) me.given.push(give);
                else give();
              };
              if (steal && held) {
                const { by, robbed } = held;
                robberies++;
                by.missed.push(() => robbed(new DOMException('stolen', 'AbortError')));
                if (!by.asleep) setTimeout(() => by.missed.splice(0).forEach(f => f()));
              }
              if (steal || !held) return grant();
              if (ifAvailable) return resolve(got(null));
              const waits = { grant };
              queue.push(waits);
              signal?.addEventListener('abort', () => queue.includes(waits) && (queue.splice(queue.indexOf(waits), 1), reject(signal.reason as Error)));
            });
          },
        },
      };
      const mayStore = () => expect(held?.by === me, 'only the page that has the lock stores').toBe(true);
      const keys = { get: () => s.keys, set: (text: string) => (mayStore(), (s.keys = text), true) };
      const storage = { get: () => s.stored, set(text: string) {
        mayStore();
        if (s.full || text.length > s.room) return false;
        s.stored = text;
        tell(p => p.page.changed(), me);
        return true;
      } };
      me.page = s.page({ between, storage, keys });
      pages.push(me);
      return Object.assign(me.page, { sleep: () => (me.asleep = true), nap: () => (me.naps = true), asleep: () => me.asleep, wake() {
        me.asleep = false;
        me.given.splice(0).forEach(f => f());
        me.heard.splice(0).forEach(f => setTimeout(f));
      }, manages: () => held?.by === me, stands: () => me.page.get().kept.map(k => k.sending) });
    }
    return { s, open, robberies: () => robberies };
  }
  const ASSERTION = { id: 'AAAA', clientDataJSON: 'BBBB', authenticatorData: 'CCCC', signature: 'DDDD' };
  const backOf = async (of: Signed, random = 7): Promise<Signed> => {
    const { text, number, digest } = await identify(commandOf(withdrawDraft(of), NOW, new Uint8Array(16).fill(random)));
    return { number, digest, command: text, assertion: ASSERTION };
  };
  let n = 0;
  const one = async (kind: 'answer' | 'withdraw' | 'advance'): Promise<Signed> => {
    const object = (++n).toString().padStart(64, '0');
    const draft = kind === 'answer' ? await answerDraft(QUESTION, { chosen: ['页面'], own: `${n}`, note: '' })
      : kind === 'withdraw' ? withdrawDraft({ number: 'cmd-20270115T083000Z-00000000', digest: object })
        : await advanceDraft(advanceSteps(atlas, live).find(s => s.action === 'close')!, undefined);
    const { text, number, digest } = await identify(signed(draft));
    return { number, digest, command: text, assertion: ASSERTION };
  };

  it('kept before it is sent, over a page that is opened again, until its result is read', async () => {
    const s = site();
    const p = s.page(), a = await one('answer');
    const sending = p.send(a);
    expect(JSON.parse(s.stored!)).toEqual([a]);
    expect(p.get()).toMatchObject({ kept: [{ number: a.number, sending: 'sending' }], volatile: false });
    await sending;
    expect(p.get().kept).toMatchObject([{ number: a.number, sending: undefined }]);
    const again = s.page();
    expect(again.get().kept).toMatchObject([{ number: a.number, sending: 'lost' }]);
    await again.refresh();
    expect(again.get()).toMatchObject({ read: 'ok', kept: [{ number: a.number, sending: undefined }], list: { commands: [{ number: a.number }] } });
    s.rows[0].status = 'waiting';
    await again.refresh();
    expect(again.get().kept).toHaveLength(1);
    s.rows[0].status = 'accepted';
    await again.refresh();
    expect([again.get().kept, s.stored, s.posts.length]).toEqual([[], '[]', 1]);
  });

  it('an expired login, no connection and no answer: it says so, and is sent again, never as a second one', async () => {
    for (const [how, said] of [['login', '站点这一次没有收：登录过期了'], ['offline', '不知道送到没有'], ['no answer', '不知道送到没有'], [502, '不知道送到没有'], [503, '站点这一次没有收：现在不收'], [429, '站点这一次没有收：排队的满了'], [507, '站点这一次没有收：站点的盘满了']] as const) {
      const s = site();
      const p = s.page(), a = await one('answer');
      s.how = [how];
      await p.send(a);
      const { sending } = p.get().kept[0];
      expect(sendingSaid(sending!).word).toBe(said);
      s.now += 3_600_000; // an answer has no end
      await p.refresh();
      expect(s.rows).toHaveLength(1);
      expect(p.get().kept[0].sending).toBeUndefined();
      expect(s.posts.length).toBe(1); // of the one that arrived without an answer, the list told
    }
  });

  it('while the list cannot be read either, nothing changes but that the login is gone', async () => {
    const s = site();
    const p = s.page(), a = await one('answer');
    s.how = ['offline', 'offline', 500, 'login'];
    await p.send(a);
    // Of the sending itself it says what it did.
    for (const [read, sending] of [['failed', 'lost'], ['failed', 'lost'], ['login', 'lost']]) {
      await p.refresh();
      expect(p.get()).toMatchObject({ read, kept: [{ sending }] });
    }
    await p.refresh();
    expect(s.rows).toHaveLength(1);
  });

  it('the server\'s volume lost: an answer and a withdrawal are sent again whenever, an advance only while it is good', async () => {
    const s = site();
    const p = s.page(), a = await one('answer'), w = await one('withdraw'), v = await one('advance');
    for (const x of [a, w, v]) await p.send(x);
    s.rows = [];
    s.now += 4 * 60_000;
    await p.refresh();
    const there = () => s.rows.map(r => r.digest).sort();
    expect(there()).toEqual([a.digest, w.digest, v.digest].sort());
    s.rows = [];
    s.now += 61_000;
    await p.refresh();
    expect(there()).toEqual([a.digest, w.digest].sort());
    const late = p.get().kept.find(k => k.digest === v.digest)!;
    expect([late.sending, sendingSaid('late', commandOfRow(v))]).toEqual(['late', { tone: 'bad', word: '签名已经过期，不再发', next: '可能已经送到，先看台账，再决定要不要重签。' }]);
    p.drop(v.digest);
    expect(JSON.parse(s.stored!)).toEqual([w, a]);
  });

  it('one that is sent again cannot be taken out of sight, whatever the site answers and on whatever page', async () => {
    // It is in no list, for the server lost its volume or has taken over from one that is storing it still, or 100 results came after it.
    for (const first of ['ok', 'no answer', 'offline', 502, { why: 'busy' }, 'login', 503] as How[]) {
      for (const [later, sending] of [['login', 'login'], [503, 'shut'], [429, 'full'], [507, 'disk-full'], ['offline', 'lost'], ['closed', first === 'login' || first === 503 ? 'shut' : 'lost']] as const) {
        const s = site(), a = await one('answer');
        let p = s.page();
        s.how = [first];
        await p.send(a);
        for (const again of [false, true]) {
          s.rows = [];
          if (later === 'closed') s.is = { open: false, why: 'unknown', keys: [] };
          else s.how = ['ok', later];
          if (again) p = s.page();
          await p.refresh();
          // A page that has not sent it yet knows nothing of it.
          expect(p.get().kept, `${JSON.stringify(first)}, then ${later}`).toMatchObject([{ digest: a.digest, sending: again && later === 'closed' ? 'lost' : sending }]);
          await p.drop(a.digest);
          expect([p.get().kept.length, JSON.parse(s.stored!)]).toEqual([1, [a]]);
        }
        s.is = { open: true, keys: ['AAAA'] };
        s.how = [];
        await s.page().refresh();
        expect(s.rows.map(r => r.digest)).toEqual([a.digest]);
      }
    }
  });

  it('one that is on its way is left alone by the list that is read meanwhile', async () => {
    const s = site(), p = s.page(), a = await one('answer');
    let arrives = () => {};
    s.during = () => new Promise(resolve => (arrives = resolve));
    const sending = p.send(a);
    s.is = { open: false, why: 'unknown', keys: [] };
    const rows = s.rows;
    s.rows = [];
    await p.refresh();
    expect(p.get().kept).toMatchObject([{ digest: a.digest, sending: 'sending' }]);
    p.drop(a.digest);
    s.rows = rows;
    arrives();
    await sending;
    expect(p.get().kept).toMatchObject([{ digest: a.digest, sending: undefined }]);
  });

  it('one whose result comes with the answer to its sending stays until the list with it is read', async () => {
    const s = site(), p = s.page(), a = await one('answer');
    s.rows = [{ number: a.number, digest: a.digest, command: a.command, status: 'accepted' }];
    await p.send(a);
    expect([p.get().list, p.get().kept.map(k => k.digest)]).toEqual([null, [a.digest]]);
    await p.refresh();
    expect([p.get().list!.commands.length, p.get().kept]).toEqual([1, []]);
  });

  it('they are sent again as they were signed, the withdrawals before all else', async () => {
    const s = site(), p = s.page();
    const all = [await one('answer'), await one('withdraw'), await one('advance'), await one('answer'), await one('withdraw')];
    s.how = Array(7).fill('offline'); // the first withdrawal is tried again before each that is not one
    for (const x of all) await p.send(x);
    await p.refresh();
    expect(s.posts.map(t => all.findIndex(x => x.command === t))).toEqual([1, 4, 0, 2, 3]);
  });

  it('an answer that is signed anew goes after the withdrawal of the first, which had not been delivered: else the first could count', async () => {
    const s = site(), p = s.page(), first = await one('answer'), back = await backOf(first), anew = await one('answer'), more = await one('answer');
    s.how = ['no answer', 'offline'];
    for (const x of [first, back]) await p.send(x);
    await p.send(anew);
    expect(s.posts).toEqual([first.command, back.command, anew.command]);
    // It is there now, so it does not go again.
    await p.send(more);
    expect(s.posts.slice(3)).toEqual([more.command]);
    // Nor does one that the site refuses for good hold up what is signed after it.
    const t = site(), q = t.page();
    t.how = ['no answer', 400];
    for (const x of [first, back, anew]) await q.send(x);
    expect(t.tried).toEqual([first.command, back.command, anew.command]);
  });

  it('knows a command by its whole digest: a result of another with the same number is not its own', async () => {
    const s = site();
    const p = s.page(), a = await one('answer');
    await p.send(a);
    s.rows = [{ number: a.number, digest: a.digest.slice(0, 8).padEnd(64, '0'), status: 'refused', reason: 'no-assertion' }];
    await p.refresh();
    expect(p.get().kept).toMatchObject([{ digest: a.digest }]);
    expect(s.rows.map(r => r.digest)).toContain(a.digest);
  });

  it('what is refused for good is not sent again, and what the server does not take now waits until it does', async () => {
    const s = site();
    const p = s.page();
    for (const [status, sending] of [[409, 'clash'], [400, 'rejected'], [413, 'rejected']] as const) {
      const a = await one('answer');
      s.how = [status];
      await p.send(a);
      await p.refresh();
      expect(p.get().kept[0].sending).toBe(sending);
      p.drop(a.digest);
    }
    expect(s.posts).toEqual([]);
    const a = await one('answer');
    s.is = { open: false, why: 'unknown', keys: [] };
    s.how = [503];
    await p.send(a);
    await p.refresh();
    expect([p.get().kept[0].sending, s.posts.length]).toEqual(['shut', 0]);
    s.is = { open: true, keys: ['AAAA'] };
    await p.refresh();
    expect(s.rows).toHaveLength(1);
  });

  it('a server that could not get to it in time, or whose file failed, does not say whether it has it', async () => {
    for (const why of ['busy', 'unusable']) {
      const s = site(), p = s.page();
      s.how = [{ why }];
      await p.send(await one('answer'));
      expect(p.get().kept[0].sending).toBe('lost');
      await p.refresh();
      expect(s.posts).toHaveLength(1);
    }
  });

  it('a withdrawal signed while the login has expired, the site takes nothing or there is no connection is kept, and goes alone once it can', async () => {
    for (const how of ['login', 503, 'offline'] as const) {
      const s = site(), p = s.page(), a = await one('answer'), w = await backOf(a);
      s.how = [how, how];
      await p.send(a);
      await p.send(w);
      expect(JSON.parse(s.stored!)).toEqual([w, { ...a, stopped: true }]);
      expect(p.get().kept[1]!.sending).toBe('stopped');
      for (const x of [p, s.page()]) await x.refresh();
      expect(s.posts).toEqual([w.command]);
    }
  });

  it('one whose withdrawal is signed while others are being sent does not go out after all, and one on its way is not forgotten', async () => {
    const s = site();
    const p = s.page(), [a, b, c] = [await one('answer'), await one('answer'), await one('answer')], w = await backOf(b);
    s.how = [503, 503, 503];
    for (const x of [a, b, c]) await p.send(x);
    s.during = async () => {
      s.during = undefined;
      await p.send(w);
      expect(p.get().kept.find(k => k.digest === a.digest)!.sending).toBe('sending');
      await p.drop(a.digest);
    };
    await p.refresh();
    expect(s.posts).toEqual([a.command, w.command, c.command]);
    expect(p.get().kept.map(k => k.digest)).toEqual([w, c, b, a].map(k => k.digest));
    // Taken back in another tab.
    const d = await one('answer'), x = await backOf(d);
    s.how = [503];
    await p.send(d);
    await s.page().send(x);
    await p.refresh();
    expect(s.posts.slice(3)).toEqual([x.command]);
  });

  it('one of which nobody knows whether it arrived is not sent again once its withdrawal is signed, and that goes first', async () => {
    const s = site();
    const a = await one('answer'), b = await one('answer');
    const w = await backOf(a);
    let p = s.page();
    s.how = ['offline', 'offline', 'offline', 'offline'];
    for (const x of [a, w, b]) await p.send(x);
    const how = () => Object.fromEntries(p.get().kept.map(k => [k.digest, k.sending]));
    expect(how()).toEqual({ [a.digest]: 'stopped', [w.digest]: 'lost', [b.digest]: 'lost' });
    await p.refresh();
    expect(s.posts).toEqual([w.command, b.command]);
    // Nor after the withdrawal has its result, on a page that is opened again, or after the server's volume was lost.
    s.rows.find(r => r.digest === w.digest)!.status = 'accepted';
    await p.refresh();
    p = s.page();
    expect(how()).toEqual({ [a.digest]: 'stopped', [b.digest]: 'lost' });
    s.rows = [];
    await p.refresh();
    expect(s.posts).toEqual([w.command, b.command, b.command]);
    p.drop(a.digest);
    expect(JSON.parse(s.stored!)).toEqual([b]);

    // It had arrived after all: the list says what became of it, as of any other.
    const t = site();
    p = t.page();
    t.how = ['no answer'];
    await p.send(a);
    await p.send(w);
    await p.refresh();
    expect(how()).toEqual({ [a.digest]: undefined, [w.digest]: undefined });
    Object.assign(t.rows.find(r => r.digest === a.digest)!, { status: 'refused', reason: 'withdrawn' });
    await p.refresh();
    expect([how(), t.posts]).toEqual([{ [w.digest]: undefined }, [a.command, w.command]]);
  });

  it('while the Mac is away or has stopped only a withdrawal is sent again', async () => {
    const s = site();
    const p = s.page(), a = await one('answer'), w = await one('withdraw');
    s.how = ['offline', 'offline', 'offline'];
    await p.send(w);
    await p.send(a);
    s.is = { open: false, why: 'silent', withdraw: true, keys: ['AAAA'] };
    await p.refresh();
    expect(s.posts).toEqual([w.command]);
    expect(p.get().kept).toMatchObject([{ digest: a.digest, sending: 'lost' }, { digest: w.digest, sending: undefined }]);
  });

  it('a server that started anew takes no withdrawal: it waits here, signed with a key this browser has read, until one is taken', async () => {
    const s = site();
    await s.page().refresh();
    s.is = { open: false, why: 'unknown', keys: [] };
    const p = s.page(), w = await one('withdraw');
    await p.refresh();
    expect([p.get().list!.keys, p.get().keys]).toEqual([[], ['AAAA']]);
    s.how = [503];
    await p.send(w);
    await p.refresh();
    expect([p.get().kept[0].sending, s.posts]).toEqual(['shut', []]);
    s.is = { open: false, why: 'halted', withdraw: true, keys: ['AAAA'] };
    await p.refresh();
    expect(s.posts).toEqual([w.command]);
    // The last one was revoked: that is known too.
    s.is = { open: false, why: 'no-key', keys: [] };
    await p.refresh();
    expect([p.get().keys, s.page().get().keys]).toEqual([[], []]);
  });

  it('two tabs do not lose each other\'s, and a browser that stores nothing says so and keeps them while the page is open', async () => {
    const s = site();
    const [p, q] = [s.page(), s.page()];
    const [a, b] = [await one('answer'), await one('answer')];
    s.how = ['offline', 'offline'];
    await p.send(a);
    await q.send(b);
    expect(JSON.parse(s.stored!)).toEqual([b, a]);
    const f = site();
    f.full = true;
    const r = f.page();
    f.how = ['offline', 'offline'];
    await r.send(a);
    await r.send(b);
    expect(r.get()).toMatchObject({ volatile: true, kept: [{ number: b.number }, { number: a.number }] });
    await r.refresh();
    expect(f.rows).toHaveLength(2);
  });

  describe('several pages of one browser: one at a time manages the commands', () => {
    beforeEach(() => {
      const { timeout } = AbortSignal;
      vi.spyOn(AbortSignal, 'timeout').mockImplementation(ms => timeout.call(AbortSignal, ms / 5)); // 200 ms of patience are enough here
    });
    afterEach(() => void vi.restoreAllMocks());

    /** `p` has one that the site did not take, and manages the commands; `q` was opened after that. */
    async function refused(how: How = 503) {
      const { s, open } = browser(), p = open(), a = await one('answer');
      s.how = [how];
      await p.send(a);
      expect([p.manages(), p.stands()]).toEqual([true, [expect.stringMatching(/^(login|shut)$/)]]);
      return { s, open, p, a, q: open() };
    }
    /** What answers when it is told how. */
    function later() {
      let as = (_: Now) => {};
      return { how: new Promise<Now>(resolve => (as = resolve)), as: (how: Now) => as(how) };
    }
    const word = (p: { stands(): (Sending | undefined)[] }) => p.stands().map(s => s && sendingSaid(s).word);

    it('the site wakes them at once: only the one sends', async () => {
      const { s, p, a, q } = await refused();
      await Promise.all([p.refresh(), q.refresh()]);
      expect([s.tried, p.stands(), q.stands()]).toEqual([[a.command, a.command], [undefined], [undefined]]); // refused, and then taken
      Object.assign(s.rows[0]!, { status: 'accepted' });
      await q.refresh();
      expect(JSON.parse(s.stored!)).toEqual([a]); // it is not for this one to forget
      await p.refresh();
      await vi.waitFor(() => expect([p.stands(), q.stands(), s.stored]).toEqual([[], [], '[]']));
    });

    it('one takes over while the other reads the list: what that one hears is not stored', async () => {
      const { s, p, a, q } = await refused(), list = later();
      s.how = [list.how];
      const reading = p.refresh();
      await vi.waitFor(() => expect(s.how).toEqual([]));
      await q.take();
      expect([q.manages(), s.tried.length, q.stands()]).toEqual([true, 2, [undefined]]);
      Object.assign(s.rows[0]!, { status: 'accepted' });
      list.as('ok');
      await reading;
      expect([p.get().list!.commands, JSON.parse(s.stored!)]).toEqual([[expect.objectContaining({ status: 'accepted' })], [a]]);
    });

    it('one that leaves the page lets go, for all that it still reads, and the other goes on without being looked at', async () => {
      const { s, p, a, q } = await refused(), b = await one('answer'), list = later();
      s.how = ['offline'];
      await p.send(b);
      s.how = [list.how];
      const reading = p.refresh();
      void p.refresh(); // and once more after that
      await vi.waitFor(() => expect(s.how).toEqual([]));
      p.open(false);
      s.rows = [{ number: a.number, digest: a.digest, command: a.command, status: 'accepted' }];
      list.as('ok');
      await reading;
      expect([p.manages(), p.get().list!.commands.length, JSON.parse(s.stored!)]).toEqual([false, 1, [b, a]]);
      await q.refresh();
      expect([q.manages(), JSON.parse(s.stored!), s.posts]).toEqual([true, [b], [b.command]]);
      p.open(true);
      await p.take();
      expect(p.manages()).toBe(true);
    });

    it('what is signed is shown at once; that it waits for the lock is said only after a while', async () => {
      vi.restoreAllMocks(); // all of the second
      const { p, q } = await refused(), c = await one('answer'), seen: unknown[] = [];
      p.sleep();
      q.subscribe(() => seen.push([q.get().volatile, q.stands()[0]]));
      const sending = q.send(c), at = Date.now();
      expect(seen).toEqual([[false, 'sending']]);
      await vi.waitFor(() => expect(q.get().volatile).toBe(true), { interval: 5 });
      expect(Date.now() - at).toBeGreaterThan(250);
      await sending;
      expect(q.get()).toMatchObject({ volatile: false, kept: [{ digest: c.digest, unstored: undefined }, {}] });
      // Where nobody sleeps, nothing is said of it, nor that what is taken back is not stored yet.
      const w = await backOf(c);
      seen.length = 0;
      q.subscribe(() => seen.push(q.stands()));
      p.wake();
      await p.take();
      await q.send(w);
      expect(seen.flat(2)).not.toContain(true);
      expect(seen.flat(2)).not.toContain('loose');
    });

    it('what is signed is stored by an answer before the page has the lock for it, and taken back in another while this one sleeps: it is not sent', async () => {
      const { s, p, q } = await refused(), c = await one('answer'), w = await backOf(c), list = later();
      s.how = [list.how];
      const reading = p.refresh();
      let { stored } = s;
      Object.defineProperty(s, 'stored', { get: () => stored, set: text => {
        if (!stored!.includes(c.digest)) p.sleep();
        stored = text;
      } });
      list.as('ok');
      await new Promise(resolve => setTimeout(resolve)); // so the page has asked for its news once already
      const sending = p.send(c);
      await vi.waitFor(() => expect(p.asleep()).toBe(true));
      await q.send(w);
      s.now += 1_600;
      p.wake();
      await Promise.all([reading, sending]);
      expect([s.posts.includes(w.command), s.posts.includes(c.command)]).toEqual([true, false]);
      expect(p.get().kept.find(k => k.digest === c.digest)!.sending).toBe('stopped');
    });

    it.each(['query', 'request'])('the browser refuses its locks (%s): the page goes on as one without, and does not ask for ever', async what => {
      const s = site(), a = await one('answer'), no = async (is: boolean) => { if (is) throw new DOMException('no', 'SecurityError'); };
      let requests = 0;
      const p = s.page({ between: {
        channel: { postMessage() {}, onmessage: null },
        locks: { query: () => no(what === 'query'), request: () => (requests++, no(true)) },
      } });
      s.how = [503];
      await p.send(a);
      expect(JSON.parse(s.stored!)).toEqual([a]);
      await p.take();
      await p.refresh();
      expect([requests, p.get().read, s.posts, p.get().kept.map(k => k.sending)]).toEqual([what === 'query' ? 0 : 1, 'ok', [a.command], [undefined]]);
      Object.assign(s.rows[0]!, { status: 'accepted' });
      await p.refresh();
      expect(s.stored).toBe('[]');
    });

    it.each([['busy', 1_600], ['asleep', 3_600_000]] as const)('that it still has the lock was long on its way, as it was %s meanwhile: it asks once more', async (_, ms) => {
      const { s, p, a, q } = await refused(), w = await backOf(a);
      p.nap();
      const reading = p.refresh();
      await vi.waitFor(() => expect(p.asleep()).toBe(true));
      s.how = ['offline'];
      await q.send(w);
      const { stored } = s;
      s.now += ms;
      p.wake();
      await reading;
      expect([p.manages(), s.stored, s.tried.length]).toEqual([false, stored, 2]);
    });

    it('one takes over while the other sends the withdrawal that goes first: what was signed after it is sent by the one that has the lock', async () => {
      const { s, open } = browser(), p = open(), q = open(), [a, b] = [await one('answer'), await one('answer')], w = await backOf(a), answer = later();
      s.how = ['offline', 'offline', answer.how];
      await p.send(a);
      await p.send(w);
      const sending = p.send(b);
      await vi.waitFor(() => expect(s.tried).toHaveLength(3));
      await q.take();
      expect(s.posts).toEqual([w.command, b.command]);
      answer.as(503);
      await sending;
      expect([s.posts, s.tried.length]).toEqual([[w.command, b.command], 5]);
      expect(JSON.parse(s.stored!)).toEqual([b, w, { ...a, stopped: true }]);
    });

    it.each([503, 'offline'] as const)('one is taken back in the one while the other reads the list: it stays so, and what was taken back is not sent (%s)', async how => {
      const { s, open } = browser(), p = open(), q = open(), a = await one('answer'), w = await backOf(a), list = later();
      s.how = ['offline'];
      await q.send(a);
      s.how = [list.how, how];
      const reading = q.refresh();
      await vi.waitFor(() => expect(s.how).toEqual([how]));
      await p.send(w);
      list.as('ok');
      await reading;
      expect(JSON.parse(s.stored!)).toEqual([w, { ...a, stopped: true }]);
      expect([word(p)[1], word(q)[1]]).toEqual(['不再重发：你签了撤销', '不再重发：你签了撤销']);
      for (const x of [q, p, q]) await x.take();
      expect(s.posts).toEqual([w.command]);
    });

    it('one that sleeps with the lock is robbed of it: it goes on, stores nothing, and sends nothing', async () => {
      const { s, p, a, q } = await refused(), b = await one('answer'), w = await backOf(a), answer = later();
      s.how = ['offline'];
      await p.send(b);
      s.how = ['ok', answer.how];
      const sending = p.refresh();
      await vi.waitFor(() => expect(s.tried).toHaveLength(3));
      p.sleep();
      s.how = ['offline'];
      await q.send(w);
      const stored = s.stored;
      expect(JSON.parse(stored!)).toEqual([w, b, { ...a, stopped: true }]);
      p.wake();
      // Its request has run out of time, which it hears of before it hears that it was robbed; and it has another one to send.
      answer.as('no answer');
      await sending;
      await p.refresh();
      expect([p.manages(), s.stored, s.tried.length]).toEqual([false, stored, 4]);
      expect(p.stands()).toEqual(['lost', 'lost', undefined]); // the last had arrived, as the list says
    });

    it('nor when the first thing it hears is that a button is pressed: it asks for the lock before anything else', async () => {
      const { s, p, a, q } = await refused(), w = await backOf(a);
      p.sleep();
      s.how = ['offline'];
      await q.send(w);
      p.wake();
      const c = await one('answer');
      s.how = ['offline'];
      await p.send(c);
      expect(JSON.parse(s.stored!)).toEqual([c, w, { ...a, stopped: true }]);
    });

    it('nor when it slept while it waited for the lock, had it, and was robbed of it: it asks once more', async () => {
      const { s, open, p, a, q } = await refused(), w = await backOf(a), c = await one('answer'), r = open();
      p.sleep();
      s.how = ['offline', 'offline'];
      const sending = q.send(c);
      await new Promise(resolve => setTimeout(resolve, 20)); // it is in the queue
      q.sleep();
      p.wake(); // and lets go, for the one that sleeps
      await r.send(w);
      expect(JSON.parse(s.stored!)).toEqual([w, { ...a, stopped: true }]);
      q.wake();
      await sending;
      expect(JSON.parse(s.stored!)).toEqual([c, w, { ...a, stopped: true }]);
    });

    it('two ask at once for a lock that is given back later: each has it in turn, and none is robbed', async () => {
      const { s, open, robberies } = browser(), [r, p, q] = [open(), open(), open()], [a, b] = [await one('answer'), await one('answer')];
      await r.take();
      r.sleep();
      const both = Promise.all([p.send(a), q.send(b)]);
      await new Promise(resolve => setTimeout(resolve, 20)); // they have asked, and heard each other
      r.wake();
      await both;
      expect([robberies(), JSON.parse(s.stored!), s.posts]).toEqual([0, [b, a], [a.command, b.command]]);
    });

    it('the others say what they know, and take over when something is pressed there', async () => {
      const { s, p, a, q } = await refused('login'), w = await backOf(a);
      expect([word(p), word(q)]).toEqual([['站点这一次没有收：登录过期了'], ['不知道送到没有']]);
      s.is = { open: false, why: 'halted', keys: ['AAAA'] };
      await q.take();
      expect([p.manages(), q.manages(), s.tried.length]).toEqual([false, true, 1]);
      await p.refresh();
      expect(word(p)).toEqual(['站点这一次没有收：现在不收']);
      s.how = [503];
      await p.send(w);
      expect([p.manages(), word(p)]).toEqual([true, ['站点这一次没有收：现在不收', '不再重发：你签了撤销']]);
      s.is = { open: true, keys: ['AAAA'] };
      await vi.waitFor(() => expect(q.stands()).toEqual(['lost', 'stopped']));
      await q.take();
      expect(s.posts).toEqual([w.command]);
      await p.drop(a.digest);
      expect([p.manages(), JSON.parse(s.stored!)]).toEqual([true, [w]]);
    });

    it('nothing is stored from a timer: a page that wakes runs those before it hears that it was robbed', () => {
      const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'), data = read('src/data/commands.ts');
      // Its own only tells. That a request or the wait for the lock is over is a timer's word too: neither is listened to but as an answer.
      expect(data.match(/(?:\bset(?:Timeout|Interval|Immediate)|request(?:AnimationFrame|IdleCallback)|AbortSignal\.timeout)\([\w *]*|abort['"]|onabort/g)).toEqual(['AbortSignal.timeout(PATIENCE', 'AbortSignal.timeout(TIMEOUT * 1000', 'setTimeout(']);
      expect(data).toMatch(/setTimeout\(\(\) => \{\s+quiet = false;\s+show\(\);\s+\}, MOMENT\);/);
      expect([data.match(/o\.storage\.set\(/g), data.match(/\bstore\(/g)]).toEqual([['o.storage.set('], ['store(', 'store(']]); // both in `keep`
      const views = readdirSync(new URL('../../src/views/commands', import.meta.url)).map(name => read(`src/views/commands/${name}`)).join('\n');
      const timers = [...views.matchAll(/set(?:Timeout|Interval)\((.*)/g)].map(([, what]) => what);
      expect([timers.length > 0, views.match(/AbortSignal|abort['"]|onabort/)]).toEqual([true, null]);
      // Reading the list again waits for its answer.
      expect(timers.flatMap(what => what!.match(/commands\.\w+/g) ?? [])).toEqual(['commands.refresh']);
    });
  });

  it('what is refused for good is sent once by each page, and can be signed anew', async () => {
    for (const [status, sending, why] of [[409, 'clash', '编号与另一条相同'], [400, 'rejected', '不认这条命令']] as const) {
      const s = site(), x = await one('answer'), all = [await backOf(x), await one('answer'), await one('advance')], [w] = all;
      let p = s.page();
      for (const c of [x, ...all]) await p.send(c);
      s.rows = [];
      s.refuses = status;
      const next = ['。还要撤，就在那一条上重新签一次撤销。', '。还要答，就重新回答：先到 Mac 的那条算数。', '，再决定要不要重签。'];
      for (let pages = 1; pages <= 2; pages++) {
        s.tried = [];
        for (let i = 0; i < 20; i++) await p.refresh();
        expect(s.tried).toEqual(all.map(c => c.command));
        for (const [i, c] of all.entries()) {
          const k = p.get().kept.find(o => o.digest === c.digest)!;
          expect([k.sending, sendingSaid(k.sending!, commandOfRow(k))]).toEqual([sending, { tone: 'bad', word: `站点不收：${why}`, next: `可能已经送到，先看台账${next[i]}重开这一页时再试一次。` }]);
        }
        p = s.page();
      }
      // The withdrawal is signed once more, taken, and has its result; the one that was refused can be forgotten.
      await p.refresh();
      s.refuses = undefined;
      const again = await backOf(x, 8);
      await p.send(again);
      Object.assign(s.rows[0]!, { status: 'accepted' });
      await p.refresh();
      p.drop(w!.digest);
      p.drop(x.digest);
      expect(p.get().kept.map(k => k.digest)).toEqual([all[2]!.digest, all[1]!.digest]);
      expect(JSON.parse(s.stored!)).toHaveLength(2);
    }
  });

  it('an advance that is too old stays so, whatever else is sent meanwhile', async () => {
    const s = site(), p = s.page(), v = await one('advance'), a = await one('answer');
    s.how = ['offline'];
    await p.send(v);
    s.now += 6 * 60_000;
    await p.refresh();
    const seen = new Set<string | undefined>();
    p.subscribe(() => seen.add(p.get().kept.find(k => k.digest === v.digest)?.sending));
    await p.send(a);
    await p.refresh();
    p.changed();
    expect(seen).toEqual(new Set(['late']));
    p.drop(v.digest);
    expect(p.get().kept.map(k => k.digest)).toEqual([a.digest]);
  });

  /** An answer of which nobody knows whether it arrived, and then no room for its withdrawal. */
  async function noRoom() {
    const s = site(), p = s.page(), a = await one('answer');
    s.how = ['offline', 'offline'];
    await p.send(a);
    const w = await backOf(a);
    s.room = s.stored!.length;
    return { s, p, a, w, how: () => p.get().kept.map(k => [k.digest, k.sending, k.unstored]) };
  }

  it('no room for a withdrawal: what it takes back is no longer stored, so a page that is opened later does not send it', async () => {
    const { s, p, a, w, how } = await noRoom();
    await p.send(w);
    expect(JSON.parse(s.stored!)).toEqual([]);
    expect(p.get().volatile).toBe(true);
    expect(how()).toEqual([[w.digest, 'lost', true], [a.digest, 'stopped', true]]);
    const later = s.page();
    await later.refresh();
    expect(s.posts).toEqual([]);
    // The page that is open still has the withdrawal, and sends it; once there is room for it, it is stored.
    s.room = Infinity;
    s.how = ['ok', 'offline'];
    await p.refresh();
    expect(how()).toEqual([[w.digest, 'lost', undefined], [a.digest, 'stopped', undefined]]);
    expect(JSON.parse(s.stored!)).toEqual([w, { ...a, stopped: true }]);
    await s.page().refresh();
    expect(s.posts).toEqual([w.command]);
  });

  it('nothing at all can be stored any more: the page says that the answer is sent when it is closed, and not that it is stopped', async () => {
    const { s, p, a, w, how } = await noRoom();
    s.full = true;
    await p.send(w);
    expect(how()).toEqual([[w.digest, 'lost', true], [a.digest, 'loose', true]]);
    expect(sendingSaid('loose', commandOfRow(a))).toEqual({ tone: 'bad', word: '没有存下，关掉这一页会把回答发出去', next: '你签的撤销只在这一页里。先不要关，等它有结果。' });
    p.drop(a.digest);
    s.how = ['ok', 'offline'];
    await p.refresh();
    expect(how()).toHaveLength(2);
    // It is so.
    await s.page().refresh();
    expect(s.posts).toEqual([a.command]);
    Object.assign(s, { full: false, room: Infinity, rows: [], how: ['ok', 'offline'] });
    await p.refresh();
    expect(how()).toEqual([[w.digest, 'lost', undefined], [a.digest, 'stopped', undefined]]);
  });

  it('a tab that could not store its own leaves alone what another has stored', async () => {
    const s = site(), [p, q] = [s.page(), s.page()], [a, b, c] = [await one('answer'), await one('answer'), await one('answer')];
    s.how = [409, 503, 503];
    await q.send(b);
    s.room = s.stored!.length;
    await p.send(a);
    expect([p.get().volatile, JSON.parse(s.stored!)]).toEqual([true, [b]]);
    s.room = Infinity;
    await q.send(c);
    await q.drop(b.digest);
    s.is = { open: false, why: 'silent', keys: ['AAAA'] };
    await p.refresh();
    expect(p.get()).toMatchObject({ volatile: false, kept: [{ digest: a.digest }, { digest: c.digest }] });
    expect(JSON.parse(s.stored!)).toEqual([a, c]);
  });
});

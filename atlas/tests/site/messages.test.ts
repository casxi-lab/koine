// A message to a session, as the pages have it, without a browser (koine/0.4/A02/T02): what is said of it by its stage (the numbers are rows of
// progress/data/koine-0.4/a02-t02-states.tsv), when one can be written, and what its box says. The pages are e2e/launcher.spec.ts's.

import { describe, expect, it } from 'vitest';
import type { SessionReport } from '../../launcher/protocol.ts';
import { commandText } from '../../shared/command/command.ts';
import { HERE } from '../../shared/command/reasons.ts';
import type { Stage } from '../../shared/command/stages.ts';
import { deafText } from '../../src/board/acts.ts';
import { backOf, commandOf, FINAL, messageDraft, messageNote, rowSaid, sendingSaid, standingOf, stopNote, type Row } from '../../src/board/command.ts';
import { canTalk, type LauncherNow } from '../../src/board/launcher.ts';
import type { SessionsView } from '../../src/board/sessions.ts';

const TO = 'a1b2c3d4', message = commandOf(messageDraft(TO, ' 停在哪里？\r\n要多久？\n'), Date.parse('2027-01-15T08:30:12Z'), new Uint8Array(16).fill(7));
const row = (stage?: Stage, more: Partial<Row> = {}): Row => ({ number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', command: commandText(message), ...(stage ? { stage } : {}), ...more });
const word = (...of: Parameters<typeof row>) => rowSaid(row(...of)).word;

describe('what is said of a message', () => {
  it('each of the eleven states has its word, and says whether it can be taken back', () => {
    const of: [n: number, r: Row, word: string, back: string][] = [
      [1, row({ at: 'queued', reason: 'busy' }), '排队中：会话在忙', 'yes'],
      [2, row({ at: 'given' }), '已交给调度程序', 'later'],
      [3, row({ at: 'delivered' }), '送到了，还没有答', 'no'],
      [4, row({ at: 'done', reason: 'replied' }, { reply: '第 3 步' }), '答了，下面是答的话', 'no'],
      [5, row({ at: 'no-report' }), '做完了一轮，没有答', 'no'],
      [5, row({ at: 'no-report', detail: 'busy' }), '送到了，会话一直在忙，没有答', 'no'], // it was no round that ended (OD-D731)
      [6, row({ at: 'done' }), '会话报：做了，没有写答复', 'no'],
      [6, row({ at: 'not-followed', reason: 'stuck' }), '会话报：停住了，没有写答复', 'no'],
      [6, row({ at: 'not-followed', reason: 'declined' }), '会话报：没有做，没有写答复', 'no'],
      [7, row({ at: 'delivered', over: true }), '送到了，会话还有命令在后台跑', 'no'],
      [8, row({ at: 'not-followed', reason: 'session-stopped' }), '送到了，会话没有答就停了', 'no'],
      [8, row({ at: 'not-followed', reason: 'cleared' }), '送到了，会话没有答就清空了', 'no'],
      [9, row({ at: 'merged' }), '并进了别的回合，可能没有看', 'no'],
      [3, row({ at: 'delivered', detail: 'merged' }), '送进去了；会话正忙，最晚这一轮做完以后再送一次', 'no'],
      [10, row({ at: 'not-done', reason: 'old-channel' }), '没有送：这个会话里送消息的程序是旧的一版，答不了消息', 'no'],
      [10, row({ at: 'not-done', reason: 'session-stopped' }), '没有送：会话停了', 'no'],
      [11, row({ at: 'unknown' }), '不知道送没送', 'no'],
    ];
    for (const [n, r, said, back] of of) expect([n, rowSaid(r).word, backOf(r)]).toEqual([n, said, back]);
    expect(rowSaid(row({ at: 'unknown' })).next).toContain('再决定要不要重签');
    expect(rowSaid(row({ at: 'merged' })).next).toBe('要它马上停，用“停止”的按钮。以后才答的，也会到这里。');
  });

  it('while it waits for a session that waits for him, it says what he does', () => {
    const says = (status: SessionReport['status'], session = TO) => rowSaid(row({ at: 'queued', reason: 'busy' }), message, [{ session, task: 'koine/0.4/A02/T02', account: 2, status }]);
    expect([says('waiting').next, says('other').next, says('unread').next]).toEqual([expect.stringContaining('答了它'), expect.stringContaining('“重启”'), '一直这样，就给它签“重启”，重启好了这条就送进去。']);
    for (const said of [says('busy'), says('waiting', 'ffffffff')]) expect(said).toMatchObject({ word: '排队中：会话在忙', next: '它空下来就送进去，不用管。' });
  });

  it('OD-D731: on its way it is said to go in while the session is at work, and nowhere that the session has read it', () => {
    expect(rowSaid(row({ at: 'given' })).next).toBe('正往会话里送，会话在忙也送。送到没有，等它说。');
    // Where the session cannot be read nothing goes in, and he is told what he can do; not that it goes in then, for it may have been sent before.
    const [unread, busy] = (['unread', 'busy'] as const).map(status => rowSaid(row({ at: 'given' }), message, [{ session: TO, task: 'koine/0.4/A02/T02', account: 2, status }]));
    expect([unread, busy.word]).toEqual([{ tone: 'wait', word: '已交给调度程序：读不到会话的状态', next: '一直这样，就给它签“重启”，重启好了再看这一条。' }, '已交给调度程序']);
    for (const stage of [{ at: 'given' }, { at: 'delivered' }, { at: 'delivered', detail: 'merged' }, { at: 'delivered', over: true }, { at: 'no-report', detail: 'busy' }] as Stage[]) expect(JSON.stringify(rowSaid(row(stage)))).not.toMatch(/读了|看过|空下来/);
    expect(stopNote('停')).not.toContain('空下来');
  });

  it('an answer that comes after all is what is said, whatever was said before; and of one that is not here yet, that it was given', () => {
    for (const stage of [{ at: 'no-report' }, { at: 'merged' }, { at: 'done' }, { at: 'not-followed', reason: 'stuck' }] as Stage[]) expect(word(stage, { reply: '好' })).toBe('答了，下面是答的话');
    expect(word({ at: 'done', reason: 'replied' })).toBe('答了，答的话还没有到网站');
    expect(word({ at: 'done', reason: 'replied' }, { status: 'voided', reason: HERE, reply: '好' })).toMatch(/^答了，下面是答的话；/);
  });

  it('the ledger has nothing of it, and nobody is sent there to look', () => {
    for (const how of FINAL) expect(sendingSaid(how, message).next).toContain('先看会话现在怎样');
    for (const at of ['not-done', 'unknown', 'merged'] as const) expect(JSON.stringify(rowSaid(row({ at, ...(at === 'not-done' ? { reason: 'before-launcher' } : {}) })))).not.toContain('台账');
    expect([standingOf({ row: row({ at: 'queued' }), command: message }, false), standingOf({ row: row({ at: 'done' }), command: message }, false)]).toEqual(['going', undefined]);
  });
});

describe('the box', () => {
  it('what is signed is what he wrote, less what is around it; 2,000 characters, of those that a command may have', () => {
    expect(message).toMatchObject({ kind: 'message', target: { session: TO }, body: { text: '停在哪里？\n要多久？' } });
    const note = messageNote;
    expect([note('好'.repeat(2000)), note(`  ${'好'.repeat(2000)}\n`), note('甲\n乙'), note(''), note(' \n')]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect(note('好'.repeat(2003))).toEqual({ wrong: true, text: '多了 3 个字，至多 2000 个。' });
    // So many of the longest there are make a command that is short enough.
    expect(note('\u{1F600}'.repeat(2000))).toBeUndefined();
    for (const text of ['甲\x01乙', '甲\ud83d乙']) expect(note(text)).toEqual({ wrong: true, text: '有命令里不能有的字符，去掉再签。' });
    expect(note('先停\u202e')).toMatchObject({ wrong: false, text: expect.stringContaining('1 个不显示的字符') });
  });

  it('a word to stop and nothing else has the buttons named, and is signed all the same', () => {
    for (const text of ['停', ' 停下。\n', '停止', '先停一下', '快停下来！', '暂停', 'Stop']) expect([stopNote(text), messageNote(text)], text).toEqual([expect.stringContaining('“停止”或“先停一下”'), undefined]);
    for (const text of ['', '你停在哪里？', '停止合并，等我看过', '先停一下，把停在哪里告诉我']) expect(stopNote(text), text).toBeUndefined();
  });

  it('there is one only where the answers come back, and for a session that can answer', () => {
    const tuning = { model: 'large', effort: 'high', ultracode: false };
    const own = (more: Partial<SessionReport> = {}): SessionReport => ({ session: TO, task: 'koine/0.4/A02/T02', account: 2, status: 'idle', dialog: false, asked: tuning, actual: tuning, otherVersion: false, oldChannel: false, ...more });
    const on = (s: SessionReport[], more: object = { talk: true }) => ({ is: 'on', answers: true, sessions: s, paused: [], ...more }) as LauncherNow, view = { yours: [], others: [] } as unknown as SessionsView;
    expect([on([own()]), on([own()], {}), { is: 'removed' } as const, { is: 'none' } as const, { is: 'untold' } as const].map(canTalk)).toEqual([true, false, false, false, false]);
    const deaf = (s: SessionReport[], more?: object) => deafText(on(s, more), view, TO);
    // It waits for a launcher that does not answer, for a session that is busy, and opens one that stands or was put away.
    for (const s of [own(), own({ status: 'busy' }), own({ status: 'stopped' }), own({ status: 'stopped', archived: '2027-01-15T08:30:00Z' })]) expect(deaf([s], { talk: true, answers: false })).toBeUndefined();
    expect([deaf([own({ oldChannel: true })]), deaf([own({ status: 'lost' })]), deaf([]), deaf([own()], {})]).toEqual([
      expect.stringContaining('先重启这个会话'), expect.stringContaining('会话记录没有了'), '没有这个会话了', '没有这个会话了',
    ]);
  });
});

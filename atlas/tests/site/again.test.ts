// What the pages say of 先停一下 and 继续 for a session at work (koine/0.4/A02/T04, DD-626, case 12): before one is signed, and of each stage of one that came into another turn.

import { describe, expect, it } from 'vitest';
import { commandText } from '../../shared/command/command.ts';
import type { Stage } from '../../shared/command/stages.ts';
import { comesOf } from '../../src/board/acts.ts';
import { actDraft, commandOf, type Draft, messageDraft, type Row, rowSaid } from '../../src/board/command.ts';

const KINDS = ['pause', 'resume'] as const;
const said = (draft: Draft, stage: Stage) =>
  rowSaid({ number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', command: commandText(commandOf(draft, Date.parse('2027-01-15T08:30:12Z'), new Uint8Array(16).fill(7))), stage } satisfies Row);
const of = (kind: (typeof KINDS)[number], stage: Stage) => said(actDraft(kind, 'koine/0.4/A02/T04'), stage);

describe('what is said of 先停一下 and 继续', () => {
  it('12: before 先停一下 is signed, that a session at work may stop only after that turn, and what stops it at once', () => {
    expect(comesOf('pause')).toContain('会话正忙时，可能要等它正在做的这一轮做完才停得住；要它马上停，签“停止”。');
  });

  it('12: before 继续 is signed, that a session at work may go on only after that turn', () => {
    expect(comesOf('resume').filter(line => /正忙/.test(line))).toEqual([expect.stringMatching(/可能要等.*这一轮做完/)]);
  });

  it.each(KINDS)('12: of one that is to be said again, the same as of a message (%s)', kind => {
    const stage: Stage = { at: 'delivered', detail: 'merged' };
    expect(of(kind, stage).word).toBe(said(messageDraft('a1b2c3d4', '停在哪里？'), stage).word);
  });

  it.each(KINDS)('12: of one that came into other turns alone, that it may not have been done; and where the session had said 停住了, that too (%s)', kind => {
    const plain = of(kind, { at: 'merged' }), stuck = of(kind, { at: 'merged', reason: 'stuck' });
    expect([plain.word, JSON.stringify(plain).includes('停住了')]).toEqual([expect.stringContaining('可能没有照做'), false]);
    expect(`${stuck.word}${stuck.next}`).toContain('会话报过“停住了”');
  });

  it('12: whether the mark is there is said as before', () => {
    expect([of('pause', { at: 'done' }).next, ...KINDS.map(kind => of(kind, { at: 'not-done', reason: 'session-stopped' }).next!.split('。')[0])])
      .toEqual(['要它接着做，就签“继续”。', '“先停一下”标没标上，看任务页', '“先停一下”去没去掉，看任务页']);
  });
});

// What the card of a session says of its reports that the ledger does not have (src/board/unwritten.ts; koine/0.4/A02/T02, design rows 69
// and 71). The numbers are those of progress/data/koine-0.4/a02-t02-cases.tsv.

import { describe, expect, it } from 'vitest';
import type { SessionReport, Unwritten } from '../../launcher/protocol.ts';
import { PHASES } from '../../shared/ledger/kinds.ts';
import { unwrittenSaid } from '../../src/board/unwritten.ts';

const said = (more: Partial<SessionReport>) => unwrittenSaid(more as SessionReport);

describe('what of a session\'s reports the ledger does not have', () => {
  it('T02, cases 46, 47, 50, 51 and 54: which batch and step in the board\'s words, and why it is not there; nothing of one that has none', () => {
    const of = (is: Unwritten['is'], code?: string, more: Partial<Unwritten> = {}): Unwritten => ({ batch: 2, phase: 'fixing', is, ...(code !== undefined && { code }), ...more });
    expect(said({ unwritten: [of('queued', undefined, { phase: 'review', round: 1, edge: 'back' }), of('refused', 'batch-not-open'), of('failed', 'no-worktree'), of('failed', 'criterion', { phase: 'opened' }), of('failed', 'plan-late', { phase: 'opened' }), of('unknown'), of('refused', 'a-newer-code', { phase: 'a-newer-phase' })] })).toEqual([
      { tone: 'wait', word: '第 2 批 · 第 1 轮审查（收回）：在 Mac 上排着，记进了看板就变' }, { tone: 'bad', word: '第 2 批 · 改正中：台账驳回了，这一批没有开着' }, { tone: 'bad', word: '第 2 批 · 改正中：没有写成，没有目录可用' },
      { tone: 'bad', word: '第 2 批 · 开了批：没有写成，计划里没有它写的判据' }, { tone: 'bad', word: '第 2 批 · 开了批：没有写成，判据没有核成' }, { tone: 'bad', word: '第 2 批 · 改正中：不知道记没记下' }, { tone: 'bad', word: '第 2 批 · 在途：台账驳回了，a-newer-code' },
    ]);
    expect(said({})).toEqual([]);
    // What a session's report is refused for, or not written, has words, as far as it can be met with.
    const codes = ['server-409', 'too-often', 'not-there', 'tier-without-agent', 'no-tier', 'plan-unknown', 'command-voided', 'command-used', 'no-such-command', 'key-not-in-use', 'peer-cwd', 'peer-cwd-timeout', 'not-read-back', 'not-its-own', 'not-the-agent', 'internal', 'unreachable', 'plan-not-set', 'not-in-plan', 'batch-not-next', 'record-unmerged', 'not-in-slot', 'not-as-signed', 'start-not-effective'];
    for (const code of codes) expect(said({ unwritten: [of('refused', code)] })[0].word, code).not.toMatch(/[a-z]/);
    for (const phase of PHASES) expect(said({ unwritten: [of('unknown', undefined, { phase })] })[0].word, phase).not.toMatch(/[a-z]|在途/);
  });

  it('T02, design row 71: what the ledger refused of others is said as theirs', () => {
    expect(said({ refused: [{ type: 'batch.phase', code: 'batch-not-open', task: 'koine/0.4/A02/T01' }, { type: 'decision.open', code: 'phase-order' }] }).map(s => s.word)).toEqual([
      '别处写的也驳回了一件：koine/0.4/A02/T01 的阶段，这一批没有开着', '别处写的也驳回了一件：decision.open，phase-order',
    ]);
  });
});

// What the page says of a command to a session in the Antigravity App (koine/0.4/A02/T04; src/board/stages.ts), row by row as the frozen table
// progress/data/koine-0.4/a02-t04-states.tsv has it. Apart from launcher.test.ts because it reads that table in the checkout (ci/checkout-tests.tsv).

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { SessionReport } from '../../launcher/protocol.ts';
import { commandText } from '../../shared/command/command.ts';
import { AWAY, type StageName } from '../../shared/command/stages.ts';
import { rowSaid, type Row } from '../../src/board/command.ts';

it('koine/0.4/A02/T04: of a session in the Antigravity App each row of its states has the words of the table', () => {
  const table = readFileSync(new URL('../../../progress/data/koine-0.4/a02-t04-states.tsv', import.meta.url), 'utf8').trim().split('\n').slice(1).map(l => l.split('\t'));
  const task = 'koine/0.4/A02/T01', details: Record<string, string> = { elsewhere: 'antigravity-1', 'not-allowed': 'model' };
  const said = (stage: NonNullable<Row['stage']>, roster?: SessionReport[]) => rowSaid({
    number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', stage,
    command: commandText({ format: 'atlas-command/1', kind: 'dispatch', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { task }, object: '1'.repeat(64), account: 1, body: { workspace: 'antigravity' } }),
  }, undefined, roster);
  // Said as ever: 5 and 12. A table of its own for each of four: 16. Of a stop and a restart alone, and known only by the session: 22 and 25.
  for (const [no, at, reason, , page, next] of table.filter(([no]) => !['5', '12', '16', '22', '25'].includes(no))) {
    const is = said({ at: at as StageName, reason, ...(details[reason] && { detail: details[reason] }), ...(no === '10' && { over: true }) });
    expect([no, is.word.replace('这个模型', '这个模型，或这个目录'), is.next], no).toEqual([no, page, `${next}。`]);
  }
  for (const [i, reason] of AWAY.entries()) expect(said({ at: 'not-done', reason })).toEqual({ tone: 'bad', word: table[i][4].replace('排队中', '没有做'), next: '弄好了重新签；开工也可以换一个账号。' });
  // It did not stop, or could not be read, or its account has none such: whether it runs is not known of each.
  expect(said({ at: 'not-followed', reason: 'app-account', detail: 'running' }).word).toBe('没有做完：送的时候 Antigravity 换了登录，会话可能还在跑');
  // Its account 1 is not that of Claude Code, in which the launcher has one.
  const tuning = { model: 'large', effort: 'high', ultracode: false }, own: SessionReport = { session: 'a1b2c3d4', task, account: 1, status: 'idle', dialog: false, asked: tuning, actual: tuning, otherVersion: false, oldChannel: false };
  expect(said({ at: 'not-done', reason: 'elsewhere', detail: '1' }, [own])).toMatchObject({ word: '没有做：Claude Code 1 里已经有它的会话', next: '它是调度程序开的，到那个会话里做；现在还不能换账号。' });
});

// What the page says of a command to a session in the Antigravity App (koine/0.4/A02/T04; src/board/stages.ts), row by row as the frozen table
// progress/data/koine-0.4/a02-t04-states.tsv has it. Apart from launcher.test.ts because it reads that table in the checkout (ci/checkout-tests.tsv).

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { SessionReport } from '../../launcher/protocol.ts';
import { commandText, type Command } from '../../shared/command/command.ts';
import { AWAY, type StageName } from '../../shared/command/stages.ts';
import { rowSaid, type Row } from '../../src/board/command.ts';

it('koine/0.4/A02/T04: of a session in the Antigravity App each row of its states has the words of the table', () => {
  const table = readFileSync(new URL('../../../progress/data/koine-0.4/a02-t04-states.tsv', import.meta.url), 'utf8').trim().split('\n').slice(1).map(l => l.split('\t'));
  const task = 'koine/0.4/A02/T01', details: Record<string, string> = { elsewhere: 'antigravity-1', 'not-allowed': 'model' };
  const said = (stage: NonNullable<Row['stage']>, roster?: Parameters<typeof rowSaid>[2], command?: Command) => rowSaid({
    number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', stage,
    command: commandText(command ?? { format: 'atlas-command/1', kind: 'dispatch', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { task }, object: '1'.repeat(64), account: 1, body: { workspace: 'antigravity' } }),
  }, undefined, roster);
  // Said as ever: 5 and 12. A table of its own for each of four: 16. Of a stop and a restart alone, and known only by the session: 22 and 25.
  for (const [no, at, reason, , page, next] of table.filter(([no]) => !['5', '12', '16', '22', '25'].includes(no))) {
    const is = said({ at: at as StageName, reason, ...(details[reason] && { detail: details[reason] }), ...(no === '10' && { over: true }) });
    // Of 14 the number is the command's own; and of 15 it says besides where else it may be.
    expect([no, is.word.replace('这个模型', '这个模型，或这个目录'), is.next], no).toEqual([no, page, `${next.replace('编号 …', '编号 cmd-1')}。${no === '15' ? '也可能在另一个账号里，换登录看一眼。' : ''}`]);
  }
  for (const [i, reason] of AWAY.entries()) expect(said({ at: 'not-done', reason })).toEqual({ tone: 'bad', word: table[i][4].replace('排队中', '没有做'), next: '弄好了重新签；开工也可以换一个账号。' });
  // It did not stop, or could not be read, or its account has none such: whether it runs is not known of each.
  expect(said({ at: 'not-followed', reason: 'app-account', detail: 'running' }).word).toBe('没有做完：送的时候 Antigravity 换了登录，会话可能还在跑');
  // Its account 1 is not that of Claude Code, in which the launcher has one.
  const tuning = { model: 'large', effort: 'high', ultracode: false }, own: SessionReport = { session: 'a1b2c3d4', task, account: 1, status: 'idle', dialog: false, asked: tuning, actual: tuning, otherVersion: false, oldChannel: false };
  expect(said({ at: 'not-done', reason: 'elsewhere', detail: '1' }, [own])).toMatchObject({ word: '没有做：Claude Code 1 里已经有它的会话', next: '它是调度程序开的，到那个会话里做；现在还不能换账号。' });

  // Of a stop, a restart and a step it is known by the launcher's sessions alone which of the two products they are for.
  const inApp = [{ session: '0a0b0c0d', task, account: 1, status: 'idle', app: true }] as const, other = [{ ...own, session: '0a0b0c0d' }];
  expect(said({ at: 'not-done', reason: 'elsewhere', detail: '1' }, inApp).next).not.toMatch('它是调度程序开的');
  const of = (kind: string): Command => ({ format: 'atlas-command/1', kind, at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { session: '0a0b0c0d' }, body: {} });
  const step: Command = { ...of('advance'), target: { task }, object: '1'.repeat(64), body: { action: 'close', basis: { seq: 1, commit: 'c'.repeat(40) } } };
  const row = (no: string) => table.find(([n]) => n === no)!, words = (no: string, ...commands: Command[]) => {
    const [, at, reason, , page, next] = row(no), stage = { at: at as StageName, ...(reason !== '-' && { reason }) };
    for (const c of commands) expect([said(stage, inApp, c)].map(s => [s.word, s.next]), `${no} ${c.kind}`).toEqual([[page, `${next}。`]]);
    return commands.map(c => said(stage, other, c).next);
  };
  expect(words('12', of('stop'), of('restart'), step)).toEqual(['那时停了。', '会话重启好了，回到原来的对话。', undefined]);
  expect([...words('22', of('stop')), ...words('25', of('restart')), ...words('24', step)]).toEqual(['到 Mac 上看。', '还要它，就再签一次重启。', '先到会话里看它做到哪里，再决定要不要重签。']);
  expect([inApp, other].map(r => said({ at: 'not-done', reason: 'not-opened', detail: 'record' }, r, of('restart')).word)).toEqual(['没有做：App 里没有它的会话了', '没有做：会话没有开成，会话记录没有了，续不起来']);
  // Of one that the site does not hear of nothing tells which it was of, nor whether the launcher has it still: what is said is so of both.
  const gone = [said({ at: 'done' }, [], of('stop')), ...[of('restart'), step].map(c => said({ at: 'not-done', reason: 'not-opened', detail: 'record' }, [], c))].map(s => s.next);
  expect(gone).toEqual(['会话停了，名单里已经没有它。', ...Array(2).fill('名单里已经没有它。还要做，就再开一个新的。')]);
  expect([inApp, other].map(r => said({ at: 'not-done', reason: 'not-opened', detail: 'record' }, r, step).next)).toEqual(['把它从名下去掉', '让出位子'].map(what => `到会话页给它签“停止”，${what}，再开一个新的。`));
});

// Everything that the page 命令 says of a command where no launcher ever was (koine/0.4/A02/T01, case 66): `wordsOf` asks it of a
// version of src/board/command.ts, and tests/fixtures/command/words-without-launcher.json is what the one before there was a launcher answered
// (koine@cbb5172d7), and what is said of `before-recovery`, a reason that came later. tests/site/launcher.test.ts holds this version to it, letter by letter.

import { COMMAND_FORMAT, commandText, type Command } from '../../shared/command/command.ts';
import { HERE, REASONS } from '../../shared/command/reasons.ts';
import type * as Commands from '../../src/board/command.ts';

const basis = { seq: 7, commit: 'c'.repeat(40) }, agents = { writers: 1, reviewers: 0, verifiers: 0 }, tiers = { writers: '强' };
const task = 'koine/0.4/A02/T01', digest = '1'.repeat(64);
const command = (kind: string, more: Partial<Command>): Command => ({ format: COMMAND_FORMAT, kind, at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { task }, body: {}, ...more });
const COMMANDS: Readonly<Record<string, Command | undefined>> = {
  none: undefined,
  start: command('advance', { object: digest, body: { action: 'start', agents, tiers, basis } }),
  'open-batch': command('advance', { object: digest, body: { action: 'open-batch', batch: 3, agents, tiers, basis } }),
  close: command('advance', { object: digest, body: { action: 'close', basis } }),
  'write-stop': command('advance', { object: digest, body: { action: 'write-stop', basis } }),
  gate: command('advance', { object: digest, target: { stage: 'koine/0.4' }, body: { action: 'gate', basis } }),
  answer: command('answer', { object: digest, target: { decision: 'OD-D001' }, body: { chosen: ['一'] } }),
  withdraw: command('withdraw', { object: digest, target: { command: 'cmd-20270115T083012Z-b4768950' } }),
};
const SENDING = ['sending', 'lost', 'login', 'shut', 'full', 'disk-full', 'late', 'clash', 'rejected', 'stopped'] as const;
const STATUS = [undefined, 'waiting', 'tried', 'accepted', 'handed', 'withdrawn', 'voided', 'refused', 'newer'] as const;

/** By what was asked; the same answer to several is written once, under all of them. */
export function wordsOf({ rowSaid, sendingSaid, commandTitle, aboutOf, withdrawable }: Pick<typeof Commands, 'rowSaid' | 'sendingSaid' | 'commandTitle' | 'aboutOf' | 'withdrawable'>): Record<string, string> {
  const out: Record<string, string[]> = {};
  const add = (key: string, { tone, word, next }: Commands.Said) => (out[[tone, word, next].filter(Boolean).join(' | ')] ??= []).push(key);
  for (const [kind, c] of Object.entries(COMMANDS)) {
    (out[`title ${commandTitle(c)}${c ? ` | about ${aboutOf(c)}` : ''}`] ??= []).push(kind);
    // The steps of a task are told apart by their title alone.
    if (['start', 'close', 'write-stop'].includes(kind)) continue;
    const row = { number: 'cmd-1', digest, received: '2027-01-15T08:30:14Z', ...(c ? { command: commandText(c) } : {}) };
    for (const s of SENDING) for (const stored of [true, false]) add(`${kind} ${s}${stored ? '' : ' unstored'}`, sendingSaid(s, c, stored));
    for (const status of STATUS) {
      for (const reason of [undefined, ...(status === 'refused' ? [...REASONS, 'newer'] : ['trial', 'key-revoked', HERE])]) add([kind, status ?? '-', reason].filter(Boolean).join(' '), rowSaid({ ...row, ...(status ? { status } : {}), ...(reason ? { reason } : {}) }));
      (out[`withdrawable ${withdrawable({ ...row, ...(status ? { status } : {}) })}`] ??= []).push(`${kind} ${status ?? '-'}`);
    }
  }
  return Object.fromEntries(Object.entries(out).map(([said, asked]) => [said, asked.join(', ')]));
}

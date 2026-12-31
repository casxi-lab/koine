// How many tasks have a session, and whether one more may (koine/0.4/A02/T01, design rows 70 to 77). Tasks are counted, not sessions:
// of the launcher's own those whose session is in the roster and not put away, stopped or not, and of the other sessions
// in the accounts those that a name of theirs says. A task that the ledger has as closed or cancelled is none; one of which nothing
// was read is one. What a name only looks like, for its plan has no such task, is none either, but for a session of the launcher's own.
// Where the sessions of an account cannot be read there is nothing to count, and nothing is opened either (launcher.ts).

import type { Config } from './config.ts';
import { type Other, tasksOf } from './others.ts';
import type { Seats, TaskFact } from './protocol.ts';
import type { Session } from './roster.ts';

/** `others`: every session of the accounts that is not the roster's. */
export function countSeats({ accounts, seats }: Pick<Config, 'accounts' | 'seats'>, own: readonly Session[], others: readonly Other[], facts: Readonly<Record<string, TaskFact>>): Seats {
  const is = (task: string) => facts[task]?.state ?? 'open';
  const taken = [
    ...own.filter(s => s.archived === undefined && !s.reopened && ['open', 'none'].includes(is(s.task))).map(s => ({ account: s.account, task: s.task })),
    ...others.flatMap(o => tasksOf(o).filter(task => is(task) === 'open').map(task => ({ account: o.account, task }))),
  ];
  const tasks = (of: typeof taken) => new Set(of.map(t => t.task)).size;
  return {
    total: [tasks(taken), seats.total],
    accounts: Object.fromEntries(Object.keys(accounts).map(Number).filter(n => !seats.closed.includes(n)).map(n => [n, [tasks(taken.filter(t => t.account === n)), seats.account]])),
  };
}

/** What is full, for one more task to have a session in this account: all seats together, or the account's. */
export function whatIsFull({ total, accounts }: Seats, account: number): 'total' | 'account' | undefined {
  const isFull = ([taken, most]: [number, number]) => taken >= most;
  return isFull(total) ? 'total' : isFull(accounts[account]) ? 'account' : undefined;
}

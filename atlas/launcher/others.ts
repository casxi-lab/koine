// The sessions of the accounts that the launcher did not open, or not this process of theirs (koine/0.4/A02/T01, design rows 73 and 77; DD-614):
// a task whose session is in the app must not get a second one, nor a conversation that goes on in another process a second process.
// Each account's Claude Code keeps `sessions/<pid>.json` for each of its processes.
// The form is not documented and is as 2.1.358 writes it: of it are read the name, the earlier names, and when the session was
// started. An account of which something cannot be read is said to be so, and never taken for one that has none.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { stageIn, taskIn } from '../shared/session-names.ts';
import { isObj } from '../shared/ledger/validate.ts';

export interface Other {
  account: number;
  pid: number;
  /** The conversation that is in it now. */
  id: string;
  /** Its name, and those it had before. */
  names: string[];
}

export interface Others {
  sessions: Other[];
  /** The accounts of which not everything could be read. */
  unread: number[];
}

/** By then what was being written is there, in milliseconds. */
const WRITTEN = 20;

/** `start`: when a process was started, or that it is not there. `isOurs`: whether the launcher has the session in its roster. */
export function othersIn(accounts: Record<string, string>, start: (pid: number) => string | undefined, isOurs: (pid: number, id: string) => boolean): Others {
  const all: Others = { sessions: [], unread: [] };
  for (const [number, dir] of Object.entries(accounts)) {
    const account = Number(number), unread = () => void (all.unread.includes(account) || all.unread.push(account));
    let pids: number[] = [];
    try {
      pids = pidsIn(dir);
    } catch {
      unread();
    }
    for (const pid of pids) {
      const look = () => {
        const began = start(pid);
        if (began === undefined) return;
        const { id, names, startedAt } = read(path.join(dir, 'sessions', `${pid}.json`));
        // One that was started after the session was has only its pid: the file is of before the Mac was last started.
        if (Number(began) * 1000 <= startedAt && !isOurs(pid, id)) all.sessions.push({ account, pid, id, names });
      };
      try {
        look();
      } catch {
        // Once more: it may have ended between the two, and Claude Code writes the file in its place, so half of it can be there.
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, WRITTEN);
        try {
          look();
        } catch {
          unread();
        }
      }
    }
  }
  return all;
}

/** The tasks it is a session of, by each of its names: that task's own, or one with a word after the number, as 证明. One that leads a project is of none, and one that reviews neither. */
export const tasksOf = (other: Other): string[] => [...new Set(other.names.flatMap(n => taskIn(n) ?? []))];
/** The stages that it leads, in the same way. `prefix`: what this launcher has before its titles. */
export const stagesOf = (other: Other, prefix?: string): string[] => [...new Set(other.names.flatMap(n => stageIn(n, prefix) ?? []))];

function pidsIn(dir: string): number[] {
  if (!statSync(dir).isDirectory()) throw new Error('no directory');
  try {
    return readdirSync(path.join(dir, 'sessions')).flatMap(f => /^([1-9][0-9]*)\.json$/.exec(f)?.[1] ?? []).map(Number);
  } catch (e) {
    // An account in which nobody has opened anything yet.
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
}

function read(file: string): { id: string; names: string[]; startedAt: number } {
  const v: unknown = JSON.parse(readFileSync(file, 'utf8')), former = isObj(v) ? (v.formerNames ?? []) : undefined;
  if (!isObj(v) || typeof v.sessionId !== 'string' || typeof v.startedAt !== 'number' || !Array.isArray(former)) throw new Error('not as it was');
  // One in the background that nobody has named has no such key, and is of no task.
  const nameless = v.kind === 'bg' && !('name' in v);
  const names = [...(nameless ? [] : [v]), ...(former as unknown[])].map(f => {
    if (!isObj(f) || typeof f.name !== 'string') throw new Error('not as it was');
    return f.name;
  });
  return { id: v.sessionId, names, startedAt: v.startedAt };
}

// What the ledger agent and its working-directory helper read of a process by its pid (koine/0.3/A05/T03
// D3; OD-D388): its uids, its start time and whether it has exited unreaped (`info`), and its current
// directory (`cwd`).
// - macOS: the native module (atlas/native/peercred): `procinfo` (sysctl KERN_PROC_PID, no right over
//   the process needed) and `pidcwd` (proc_pidinfo PROC_PIDVNODEPATHINFO, only the process's own user or
//   root).
// - Linux (CI): /proc/<pid>/stat (the start time is field 22, in clock ticks since the boot; the state,
//   field 3, `Z` or `X` for a process that has exited), /proc/<pid>/status (`Uid:` real, effective) and
//   the link /proc/<pid>/cwd (only the process's own user, or one that may trace it).
// The start time is an opaque string compared for equality: the same pid with another start is another
// process. No such process, or one that has exited, is `ProcGone`; any other failure is `ProcError`.

import { readFileSync, readlinkSync } from 'node:fs';

export interface ProcInfo {
  /** The effective uid. */
  uid: number;
  /** The real uid. */
  ruid: number;
  start: string;
  /** Exited and not yet reaped: there, but with no working directory. */
  zombie: boolean;
}

export interface Proc {
  info(pid: number): ProcInfo;
  cwd(pid: number): string;
}

/** What the native module gives on macOS (atlas/native/peercred). */
export interface NativeProc {
  procinfo?(pid: number): ProcInfo;
  pidcwd?(pid: number): string;
  /** What counts against a process, in bytes: for the launcher (launcher/host.ts). */
  footprint?(pid: number): number;
}

export class ProcGone extends Error {}
export class ProcError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
  }
}

const isPid = (pid: unknown): pid is number => typeof pid === 'number' && Number.isInteger(pid) && pid > 0 && pid <= 0x7fffffff;

/** Fields 3 (state) and 22 (start time) of /proc/<pid>/stat; the command (field 2) may hold spaces and parentheses. */
export function parseStat(text: string): { state: string; start: string } {
  const close = text.lastIndexOf(')');
  if (close === -1) throw new ProcError('EPROC', 'the stat line has no command');
  const rest = text.slice(close + 2).trim().split(' ');
  const start = rest[19];
  if (!rest[0] || !start || !/^[0-9]+$/.test(start)) throw new ProcError('EPROC', 'the stat line has no start time');
  return { state: rest[0], start };
}

/** The real and effective uid of /proc/<pid>/status (`Uid:\treal\teffective\tsaved\tfs`). */
export function parseStatusUids(text: string): { ruid: number; uid: number } {
  const m = /^Uid:\s+([0-9]+)\s+([0-9]+)/m.exec(text);
  if (!m) throw new ProcError('EPROC', 'the status has no Uid line');
  return { ruid: Number(m[1]), uid: Number(m[2]) };
}

export interface LinuxFs {
  readFileSync(file: string, enc: 'utf8'): string;
  readlinkSync(file: string): string;
}

const errnoOf = (e: unknown) => (e as NodeJS.ErrnoException).code ?? 'EPROC';

/** A failure to read: no such process is `ProcGone`, anything else `ProcError` with the errno. */
function readFailure(e: unknown, pid: number, what: string): Error {
  if (e instanceof ProcGone || e instanceof ProcError) return e;
  const code = errnoOf(e);
  if (code === 'ENOENT' || code === 'ESRCH') return new ProcGone(`no process ${pid}`);
  return new ProcError(code, `${what} of process ${pid}: ${code}`);
}

/** The reading of processes on this platform; `native` is the loaded module (its macOS functions). */
export function procOf(native: NativeProc, platform: NodeJS.Platform = process.platform, fs: LinuxFs = { readFileSync, readlinkSync }): Proc {
  if (platform === 'darwin') {
    const { procinfo, pidcwd } = native;
    if (!procinfo || !pidcwd) throw new Error('the native module has no procinfo or pidcwd (npm run -s native:build)');
    return {
      info(pid) {
        if (!isPid(pid)) throw new ProcError('EINVAL', `${String(pid)} is not a pid`);
        try {
          return procinfo(pid);
        } catch (e) {
          throw readFailure(e, pid, 'the start time');
        }
      },
      cwd(pid) {
        if (!isPid(pid)) throw new ProcError('EINVAL', `${String(pid)} is not a pid`);
        try {
          return pidcwd(pid);
        } catch (e) {
          throw readFailure(e, pid, 'the working directory');
        }
      },
    };
  }
  if (platform === 'linux') {
    return {
      info(pid) {
        if (!isPid(pid)) throw new ProcError('EINVAL', `${String(pid)} is not a pid`);
        try {
          const { state, start } = parseStat(fs.readFileSync(`/proc/${pid}/stat`, 'utf8'));
          const { uid, ruid } = parseStatusUids(fs.readFileSync(`/proc/${pid}/status`, 'utf8'));
          return { uid, ruid, start, zombie: state === 'Z' || state === 'X' };
        } catch (e) {
          throw readFailure(e, pid, 'the start time');
        }
      },
      cwd(pid) {
        if (!isPid(pid)) throw new ProcError('EINVAL', `${String(pid)} is not a pid`);
        let p: string;
        try {
          p = fs.readlinkSync(`/proc/${pid}/cwd`);
        } catch (e) {
          throw readFailure(e, pid, 'the working directory');
        }
        // A removed directory reads as "<path> (deleted)": no worktree to recognise.
        if (!p.startsWith('/') || p.endsWith(' (deleted)')) throw new ProcError('ENOENT', `process ${pid} has no current directory`);
        return p;
      },
    };
  }
  throw new Error(`no reading of processes on ${platform}`);
}

/** The start time of a process that is there and has not exited; `ProcGone` otherwise. */
export function startOf(proc: Proc, pid: number): string {
  const i = proc.info(pid);
  if (i.zombie) throw new ProcGone(`process ${pid} has exited`);
  return i.start;
}
